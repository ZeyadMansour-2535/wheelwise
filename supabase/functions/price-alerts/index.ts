// Price alerts: one message per real price change, per recipient, on every channel
// that recipient has linked.
//
// This is the only sender. price-refresh calls it after a run that moved prices; it
// does not send anything itself. That is deliberate: two senders was how one price
// change could reach the same person twice.
//
// Who gets it: the account that asked for the alert, not an address copied off the
// session at the time. The address is read from the account row (auth.users) and the
// Telegram chat from telegram_links, so an account with only one of the two linked
// gets only that one, and nothing is pinned to a fixed mailbox.
//
// Once only: claim_alert_change is the gate. It records (alert, change) in
// price_alert_log, unique, and refuses a price the alert has already been told about,
// so a retry, a second worker or a later run that re-reads the same move all send
// nothing.
//
// Secrets: SMTP_USER, SMTP_PASS. Nothing secret is stored here.
const SB = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const FROM = Deno.env.get("SMTP_USER") || "wheelwise.eg@gmail.com";
const SITE = "https://wheelwise.weblet.tech";
const H = { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" };

async function rest(p: string, init: RequestInit = {}) {
  const r = await fetch(SB + "/rest/v1/" + p, { ...init, headers: { ...H, ...(init.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(p + " " + r.status + " " + t.slice(0, 200));
  return t ? JSON.parse(t) : null;
}
const egp = (v: number) => (v || 0).toLocaleString("en-US");

type Recipient = {
  alert_id: string;
  user_id: string | null;
  email: string | null;
  chat_id: number | string | null;
  car_id: string;
  unsub_token: string;
};

// Every active alert with the account's own address and its linked chat.
// The RPC is the source of truth; the table read is only a fallback for a database
// that has not had the migration that adds it.
async function recipients(): Promise<Recipient[]> {
  try {
    const rows = await rest("rpc/alert_recipients", { method: "POST", body: "{}" });
    if (Array.isArray(rows)) {
      return rows.map((r: any) => ({
        alert_id: r.alert_id,
        user_id: r.user_id || null,
        email: r.email || null,
        chat_id: r.chat_id ?? null,
        car_id: r.car_id,
        unsub_token: r.unsub_token,
      }));
    }
  } catch (_) { /* fall through to the plain table read */ }
  const rows = await rest("price_alerts?select=id,email,unsub_token,car_id,user_id&active=eq.true&limit=2000");
  return (rows || []).map((a: any) => ({
    alert_id: a.id,
    user_id: a.user_id || null,
    email: a.email || null,
    chat_id: null,
    car_id: a.car_id,
    unsub_token: a.unsub_token,
  }));
}

// Third channel: a browser notification, sent after the mail and the Telegram
// message. send-push holds the VAPID keys; this function never sees the private
// one, only the service role key that lets it call.
async function sendPush(payload: any) {
  const r = await fetch(SB + "/functions/v1/send-push", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + KEY, apikey: KEY },
    body: JSON.stringify(payload),
  });
  const t = await r.text();
  try { return JSON.parse(t); } catch (_) { return { ok: false, error: r.status + " " + t.slice(0, 120) }; }
}

function pushStatus(p: any): string {
  if (!p) return "none";
  if (p.error) return "error: " + String(p.error).slice(0, 80);
  const bits = ["sent:" + (p.sent || 0)];
  if (p.pruned) bits.push("pruned:" + p.pruned);
  if (p.failed) bits.push("failed:" + p.failed);
  if (p.note) bits.push(String(p.note));
  return bits.join(" ");
}

// One browser notification per changed trim per run. An account subscription covers
// every alert on that account; a browser with no account is told once about the trim
// it asked about, and remembers the change it was told about so it is never told twice.
async function pushForChange(c: any, shown: any, prev: number | null, changeId: string) {
  const ids: string[] = [];
  const anonIds: string[] = [];
  const users = await rest("price_alerts?select=user_id&car_id=eq." + c.id + "&active=eq.true&user_id=not.is.null");
  const uids = [...new Set((users || []).map((u: any) => u.user_id).filter(Boolean))];
  if (uids.length) {
    const subs = await rest("push_subscriptions?select=id&user_id=in.(" + uids.join(",") + ")");
    (subs || []).forEach((s: any) => ids.push(s.id));
  }
  const anon = await rest("push_subscriptions?select=id,last_change_id&user_id=is.null&car_id=eq." + encodeURIComponent(c.id));
  (anon || []).forEach((s: any) => {
    if (s.last_change_id !== changeId) { ids.push(s.id); anonIds.push(s.id); }
  });
  if (!ids.length) return { sent: 0, note: "no subscriptions" };
  const name = [c.make, c.model, c.model_year].filter(Boolean).join(" ");
  const from = prev === null ? "" : " من " + egp(prev) + " جنيه";
  const r = await sendPush({
    subscription_ids: ids,
    title: "تغيّر سعر " + name,
    body: "السعر الآن " + egp(shown.price_egp) + " جنيه" + from + ".",
    url: SITE + "/car-" + c.slug,
    tag: changeId,
  });
  if (anonIds.length) {
    try {
      await rest("push_subscriptions?id=in.(" + anonIds.join(",") + ")", {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ last_change_id: changeId }),
      });
    } catch (_) { /* the push is out; the marker can lag */ }
  }
  return r;
}

function body(a: Recipient, c: any, prev: number | null) {
  const name = [c.make, c.model, c.model_year, c.trim].filter(Boolean).join(" ");
  const url = SITE + "/car-" + c.slug + ".html";
  const unsub = SITE + "/alerts.html?unsub=" + a.unsub_token;
  return '<div dir="rtl" style="font-family:Arial,Helvetica,sans-serif;line-height:1.8;color:#111">' +
    '<h2 style="margin:0 0 8px">تغيّر سعر ' + name + "</h2>" +
    "<p>السعر الآن <strong>" + egp(c.price_egp) + " جنيه</strong>" + (prev ? "، وكان " + egp(prev) + " جنيه" : "") + ".</p>" +
    "<p>قراءة السعر: " + (c.price_checked_on || "") + " · المصدر: " + (c.price_source_name || "") + ".</p>" +
    '<p><a href="' + url + '">صفحة السيارة على WheelWise</a></p>' +
    '<p style="font-size:13px;color:#555">رسالة واحدة عن هذا التغيير، ولن تصلك رسالة ثانية عنه. لإيقاف التنبيه: <a href="' + unsub + '">أوقف تنبيه هذا الطراز</a>.</p>' +
    '<p style="font-size:13px;color:#555" lang="en" dir="ltr">One message about this change only. To stop: <a href="' + unsub + '">turn this alert off</a>.</p></div>';
}

// Only the scheduler may run this. The anon key is public, so a JWT alone proves
// nothing: the caller must also send the shared secret. If the secret is not
// configured yet the function keeps working, so deploying this can never stop the
// alerts by itself.
const RUN_SECRET = Deno.env.get("WW_RUN_SECRET");

Deno.serve(async (req) => {
  if (RUN_SECRET && req.headers.get("x-ww-run") !== RUN_SECRET) {
    return new Response("forbidden", { status: 401 });
  }
  try {
    return await run();
  } catch (e) {
    return Response.json({ ok: false, error: String(e && (e.stack || e.message || e)) }, { status: 200 });
  }
});

// Minimal SMTP over TLS using Deno's own socket, so the function depends on no
// external mail library and cannot fail at boot on an import.
// Every message this function sends ends with the same short line, in one place.
// Keeping it on all outgoing mail is what teaches the receiving side that the
// address belongs in the inbox; the same line is in the other function and in
// the Supabase auth templates.
const SPAM_LINE =
  '<p style="margin:18px 0 0;font-size:12px;line-height:1.7;color:#777">لو ما لقيت هذه الرسالة في صندوق الوارد، ابحث عنها في مجلد الرسائل غير المرغوب فيها وعلّمها «ليس بريدًا مزعجًا».</p>';
function withSpamLine(html: string): string {
  return html.indexOf('لو ما لقيت هذه الرسالة') >= 0 ? html : html + SPAM_LINE;
}

async function smtpSend(to: string, subject: string, html: string, messageId: string): Promise<string> {
  html = withSpamLine(html);
  const user = FROM;
  const pass = Deno.env.get("SMTP_PASS")!;
  const conn = await Deno.connectTls({ hostname: "smtp.gmail.com", port: 465 });
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  let buf = "";
  const complete = () => {
    const lines = buf.split("\r\n");
    for (let i = 0; i < lines.length - 1; i++) {
      if (/^\d{3} /.test(lines[i])) return lines.slice(0, i + 1).join("\r\n").length + 2;
    }
    return -1;
  };
  async function reply(): Promise<string> {
    for (;;) {
      const end = complete();
      if (end > 0) { const out = buf.slice(0, end); buf = buf.slice(end); return out; }
      const b = new Uint8Array(4096);
      const n = await conn.read(b);
      if (n === null) return buf;
      buf += dec.decode(b.subarray(0, n));
    }
  }
  async function cmd(line: string, expect: string) {
    await conn.write(enc.encode(line + "\r\n"));
    const r = await reply();
    if (!r.startsWith(expect)) throw new Error(line.split(" ")[0] + " -> " + r.trim().slice(0, 120));
    return r;
  }
  try {
    const greet = await reply();
    if (!greet.startsWith("220")) throw new Error("greeting -> " + greet.trim().slice(0, 120));
    await cmd("EHLO wheelwise", "250");
    await cmd("AUTH LOGIN", "334");
    await cmd(btoa(user), "334");
    await cmd(btoa(pass), "235");
    await cmd("MAIL FROM:<" + user + ">", "250");
    await cmd("RCPT TO:<" + to + ">", "250");
    await cmd("DATA", "354");
    const subj = "=?UTF-8?B?" + btoa(unescape(encodeURIComponent(subject))) + "?=";
    const head = ["From: WheelWise <" + user + ">", "To: " + to, "Subject: " + subj,
      "Message-ID: " + messageId, "Date: " + new Date().toUTCString(),
      "MIME-Version: 1.0", "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64"];
    const payload = head.join("\r\n") + "\r\n\r\n" + btoa(unescape(encodeURIComponent(html))) + "\r\n.";
    await conn.write(enc.encode(payload + "\r\n"));
    const done = await reply();
    if (!done.startsWith("250")) throw new Error("data -> " + done.trim().slice(0, 120));
    try { await conn.write(enc.encode("QUIT\r\n")); } catch (_) {}
    return done.trim().slice(0, 200);
  } finally {
    try { conn.close(); } catch (_) {}
  }
}

// Telegram: the same alert, for accounts that linked the bot. Email and Telegram are
// two channels of one notification, not two notifications: each recipient gets the
// ones they linked, once each.
async function botToken(): Promise<string> {
  // The database is the source of truth; the environment is only a fallback, so a
  // stale secret can never shadow the row that is actually maintained.
  try {
    const r = await fetch(SB + "/rest/v1/rpc/tg_bot_token", { method: "POST", headers: H, body: "{}" });
    if (r.ok) {
      const v = await r.json();
      const t = typeof v === "string" ? v.trim() : "";
      if (t) return t;
    }
  } catch (_) { /* fall through to the environment */ }
  return (Deno.env.get("TG_BOT_TOKEN") || "").trim();
}
type TgResult = { ok: boolean; status: number; body: string; messageId: string | null; tokenLen: number };
async function tgSend(chat: number, text: string): Promise<TgResult> {
  const BOT = await botToken();
  if (!BOT) return { ok: false, status: 0, body: "no bot token (database row and TG_BOT_TOKEN both empty)", messageId: null, tokenLen: 0 };
  try {
    const r = await fetch("https://api.telegram.org/bot" + BOT + "/sendMessage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
    });
    const raw = await r.text();
    let messageId: string | null = null;
    try { const j = JSON.parse(raw); if (j && j.result && j.result.message_id) messageId = String(j.result.message_id); } catch (_) { }
    // The token is a secret: never let it reach the database through an error body.
    return { ok: r.ok, status: r.status, body: raw.split(BOT).join("[token]").slice(0, 400), messageId, tokenLen: BOT.length };
  } catch (e) {
    return { ok: false, status: -1, body: String(e && (e.message || e)).split(BOT).join("[token]").slice(0, 400), messageId: null, tokenLen: BOT.length };
  }
}
function tgText(c: any, prev: number | null): string {
  const name = [c.make, c.model, c.model_year].filter(Boolean).join(" ");
  const from = prev === null ? "" : " من " + egp(prev) + " جنيه";
  return "تغيّر سعر " + name + from + " إلى " + egp(c.price_egp) + " جنيه.\n" +
         SITE + "/car-" + c.slug + ".html";
}

async function run() {
  const list = await recipients();
  if (!list.length) return Response.json({ ok: true, sent: 0, checked: 0 });
  const ids = [...new Set(list.map((a) => a.car_id))];
  const cars = await rest("cars?select=id,slug,make,model,model_year,trim,price_egp,price_checked_on,price_history,price_source_name&id=in.(" + ids.join(",") + ")");
  const by: Record<string, any> = {};
  (cars || []).forEach((c: any) => { by[c.id] = c; });
  let sent = 0, skipped = 0, failed = 0, noChannel = 0, lastErr = "";
  const pushed = new Set<string>();
  const today = new Date().toISOString().slice(0, 10);

  for (const a of list) {
    const c = by[a.car_id];
    if (!c) { skipped++; continue; }
    // price_history holds the prices the car has LEFT, newest last: price-refresh
    // appends the price it is replacing before it writes the new one. So the current
    // price is the car's own column and the previous price is the last history entry.
    const hist = Array.isArray(c.price_history) ? c.price_history : [];
    if (!hist.length) { skipped++; continue; }
    const prev = Number(hist[hist.length - 1].price);
    const cur = Number(c.price_egp);
    if (!prev || prev === cur) { skipped++; continue; }
    const shown = { ...c, price_egp: cur };
    const changeId = c.id + ":" + (c.price_checked_on || today) + ":" + cur;

    // Nothing goes out for a recipient with no channel to send on.
    const chat = a.chat_id === null || a.chat_id === undefined ? null : Number(a.chat_id);
    if (!a.email && !chat) { noChannel++; continue; }

    // The gate: one row per (alert, change), and never the same price twice for the
    // same alert. Everything below only runs for the caller that won the claim.
    let claimed = false;
    try {
      claimed = (await rest("rpc/claim_alert_change", {
        method: "POST",
        body: JSON.stringify({ p_alert_id: a.alert_id, p_change_id: changeId, p_price: cur }),
      })) === true;
    } catch (_) { failed++; continue; }
    if (!claimed) { skipped++; continue; }

    const msgId = "<alert." + changeId.replace(/[^A-Za-z0-9]+/g, "-") + "@wheelwise.weblet.tech>";
    let mailOk = false;
    if (a.email) {
      try {
        const accepted = await smtpSend(
          a.email,
          "تغيّر سعر " + [c.make, c.model, c.model_year].filter(Boolean).join(" ") + " - WheelWise",
          body(a, shown, prev),
          msgId,
        );
        mailOk = true;
        try {
          await rest("price_alert_log?alert_id=eq." + a.alert_id + "&change_id=eq." + encodeURIComponent(changeId), {
            method: "PATCH",
            headers: { Prefer: "return=minimal" },
            body: JSON.stringify({ smtp_id: msgId + " | " + accepted }),
          });
        } catch (_) { /* the mail is out; a failed note must not fail the send */ }
      } catch (e) { failed++; lastErr = "mail: " + String(e && (e.message || e)).slice(0, 160); }
    }

    let tg: TgResult = { ok: false, status: 0, body: chat ? "" : "no telegram linked on this account", messageId: null, tokenLen: 0 };
    if (chat) {
      try { tg = await tgSend(chat, tgText(shown, prev)); } catch (e) { tg = { ok: false, status: -1, body: String(e).slice(0, 200), messageId: null, tokenLen: 0 }; }
    }
    try {
      await rest("price_alert_log?alert_id=eq." + a.alert_id + "&change_id=eq." + encodeURIComponent(changeId), {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ tg_status: tg.status, tg_body: tg.body, tg_message_id: tg.messageId }),
      });
    } catch (_) { /* the mail is out; a failed note must not fail the send */ }

    if (mailOk || tg.ok) sent++;

    // Push last, once per trim. A browser that is gone is pruned inside send-push; a
    // failure here must not undo the mail that is already out.
    if (!pushed.has(c.id)) {
      pushed.add(c.id);
      try {
        const p = await pushForChange(c, shown, prev, changeId);
        await rest("price_alert_log?change_id=eq." + encodeURIComponent(changeId), {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ push_status: pushStatus(p), push_message_id: changeId }),
        });
      } catch (_) { /* mail and Telegram already went out */ }
    }
  }

  // A browser with no account watches a trim nobody may have an account alert on.
  // Those trims are checked here, so the promise made on the page still holds.
  try {
    const extra = await rest("push_subscriptions?select=car_id&user_id=is.null&car_id=not.is.null&limit=5000");
    const extraIds = [...new Set((extra || []).map((s: any) => s.car_id))].filter((id: string) => !pushed.has(id));
    if (extraIds.length) {
      const extraCars = await rest("cars?select=id,slug,make,model,model_year,price_egp,price_checked_on,price_history&id=in.(" + extraIds.join(",") + ")");
      for (const c of extraCars || []) {
        const hist = Array.isArray(c.price_history) ? c.price_history : [];
        if (!hist.length) continue;
        const prev = Number(hist[hist.length - 1].price);
        const now = Number(c.price_egp);
        if (!prev || prev === now) continue;
        const changeId = c.id + ":" + (c.price_checked_on || today) + ":" + now;
        const p = await pushForChange({ ...c, price_egp: now }, { price_egp: now }, prev, changeId);
        try {
          await rest("price_alert_log?change_id=eq." + encodeURIComponent(changeId), {
            method: "PATCH",
            headers: { Prefer: "return=minimal" },
            body: JSON.stringify({ push_status: pushStatus(p), push_message_id: changeId }),
          });
        } catch (_) { /* no log row when nobody has an account alert */ }
      }
    }
  } catch (_) { /* an extra pass must never fail the run */ }

  return Response.json({ ok: true, sent, skipped, failed, noChannel, lastErr });
}
