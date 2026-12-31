// Price alerts: every account hears about every price change, on every channel it linked.
//
// The recipient is an account, not a per-car subscription. Every row in auth.users is a
// recipient: its own address for mail (auth.users.email, never an address copied off a
// session) and its linked Telegram chat (telegram_links) when it has one. A signup is a
// recipient from the moment its row exists, with nothing for the person to do.
//
// Volume: one message per account per run, never one per change. A run that moves one car
// sends that car; a run that moves several sends one digest listing them. Nine separate
// emails and nine Telegram messages per account is how people turn alerts off, and the
// promise is that no change goes unreported, not that each change is its own message.
//
// Once only: price_notify_log holds one row per (account, change), unique. That row is the
// claim and the delivery record: a change is only sent to an account whose row this run
// created, and a row that reached 'sent' is never picked up again, so a retry, a second
// worker or a later run over the same change sends nothing. A row that failed every
// channel stays 'failed' and is re-offered on the next run, up to six attempts.
//
// Off switch: price_alert_prefs.email_on / .tg_on, both true by default. The footer of
// every mail carries the account's unsub token, which unsubscribe_account_alerts() turns
// both off.
//
// Secrets: SMTP_USER, SMTP_PASS, WW_RUN_SECRET. Nothing secret is stored here.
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

type Account = {
  user_id: string;
  email: string | null;
  chat_id: number | string | null;
  unsub_token: string;
  email_on: boolean;
  tg_on: boolean;
};

// Every account, its own address, its linked chat and its switches. The RPC is the only
// way to read auth.users from here, and it creates the prefs row of a new account on the
// way, so a signup needs no setup to start receiving.
async function accounts(): Promise<Account[]> {
  const rows = await rest("rpc/alert_accounts", { method: "POST", body: "{}" });
  return (Array.isArray(rows) ? rows : []).map((r: any) => ({
    user_id: r.user_id,
    email: r.email || null,
    chat_id: r.chat_id === null || r.chat_id === undefined ? null : r.chat_id,
    unsub_token: r.unsub_token,
    email_on: r.email_on !== false,
    tg_on: r.tg_on !== false,
  })).filter((a: Account) => !!a.user_id);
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

// One browser notification per changed trim per run. Every account's browser hears it,
// and a browser with no account is told once about the trim it asked about and remembers
// the change it was told about, so it is never told twice.
async function pushForChange(c: any, shown: any, prev: number | null, changeId: string) {
  const ids: string[] = [];
  const anonIds: string[] = [];
  const subs = await rest("push_subscriptions?select=id&user_id=not.is.null&limit=5000");
  (subs || []).forEach((s: any) => ids.push(s.id));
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

const esc = (s: any) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const carName = (c: any) => [c.make, c.model, c.model_year, c.trim].filter(Boolean).join(" ");

// One change or a run's worth of them, in the same message.
type Item = { car: any; oldPrice: number | null; newPrice: number; changeId: string };

function mailHtml(a: Account, items: Item[]): { subject: string; html: string } {
  const unsub = SITE + "/alerts.html?unsub=" + a.unsub_token;
  const one = items.length === 1;
  const subject = one
    ? "تغيّر سعر " + carName(items[0].car) + " - WheelWise"
    : "تغيّرت أسعار " + items.length + " طراز - WheelWise";
  const lines = items.map((it) => {
    const c = it.car;
    const from = it.oldPrice == null ? "" : " من " + egp(it.oldPrice) + " جنيه";
    return '<li style="margin:0 0 10px"><a href="' + SITE + "/car-" + c.slug + '.html" style="color:#0b6;text-decoration:none"><strong>' +
      esc(carName(c)) + "</strong></a><br>السعر الآن " + egp(it.newPrice) + " جنيه" + from +
      (one ? '<br><span style="color:#555">قراءة السعر: ' + esc(c.price_checked_on || "") + " · المصدر: " + esc(c.price_source_name || "") + "</span>" : "") +
      "</li>";
  }).join("");
  const html = '<div dir="rtl" style="font-family:Arial,Helvetica,sans-serif;line-height:1.8;color:#111">' +
    '<h2 style="margin:0 0 8px">' + (one ? "تغيّر سعر " + esc(carName(items[0].car)) : "تغيّرت أسعار " + items.length + " طراز") + "</h2>" +
    (one ? "" : "<p>هذه كل التغييرات في آخر قراءة للأسعار، ولكل طراز رابط صفحته.</p>") +
    '<ul style="padding:0 18px 0 0;margin:0 0 12px;list-style:disc">' + lines + "</ul>" +
    '<p style="font-size:13px;color:#555">رسالة واحدة في كل مرة تتغير فيها الأسعار، مهما كان عدد الطرازات. لإيقاف التنبيهات: <a href="' + unsub + '">أوقف تنبيهات الأسعار</a>.</p>' +
    '<p style="font-size:13px;color:#555" lang="en" dir="ltr">One message per run, however many cars moved. To stop: <a href="' + unsub + '">turn price alerts off</a>.</p></div>';
  return { subject, html };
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
    return await run(req);
  } catch (e) {
    return Response.json({ ok: false, error: String(e && (e.stack || e.message || e)) }, { status: 500 });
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
function tgTextFor(items: Item[]): string {
  if (items.length === 1) {
    const it = items[0];
    const from = it.oldPrice == null ? "" : " من " + egp(it.oldPrice) + " جنيه";
    return "تغيّر سعر " + [it.car.make, it.car.model, it.car.model_year].filter(Boolean).join(" ") + from +
      " إلى " + egp(it.newPrice) + " جنيه.\n" + SITE + "/car-" + it.car.slug + ".html";
  }
  const lines = items.map((it) => {
    const c = it.car;
    const from = it.oldPrice == null ? "" : " (" + egp(it.oldPrice) + " ← " + egp(it.newPrice) + ")";
    return "• " + [c.make, c.model, c.model_year].filter(Boolean).join(" ") + ": " + egp(it.newPrice) + " جنيه" + from;
  });
  const head = "تغيّرت أسعار " + items.length + " طراز:\n";
  let out = head + lines.join("\n") + "\n" + SITE + "/cars.html";
  if (out.length > 3800) {
    const keep: string[] = [];
    for (const l of lines) {
      if ((head + keep.join("\n") + l).length > 3500) break;
      keep.push(l);
    }
    out = head + keep.join("\n") + "\nو" + (items.length - keep.length) + " طراز آخر.\n" + SITE + "/cars.html";
  }
  return out;
}
const MAX_ATTEMPTS = 6;

// Every row of one account's batch gets the same delivery result: the ledger is per
// (account, change), so a change the account was told about is never offered again.
async function mark(rows: any[], patch: any, attempts: number) {
  const ids = rows.map((r) => r.id).filter(Boolean);
  if (!ids.length) return;
  const body: any = { ...patch, updated_at: new Date().toISOString() };
  if (attempts > 0) body.attempts = attempts;
  try {
    await rest("price_notify_log?id=in.(" + ids.join(",") + ")", {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify(body),
    });
  } catch (_) { /* the message is out; a ledger note that fails must not fail the run */ }
}

async function run(req: Request) {
  let payload: any = {};
  try { payload = await req.json(); } catch (_) { payload = {}; }
  const day = (payload && payload.day) || new Date().toISOString().slice(0, 10);
  const raw = Array.isArray(payload && payload.changes) ? payload.changes : [];
  const changes = raw.map((c: any) => ({
    carId: String((c && (c.carId || c.car_id)) || ""),
    oldPrice: c && (c.oldPrice ?? c.old_price) != null ? Number(c.oldPrice ?? c.old_price) : null,
    newPrice: Number(c && (c.newPrice ?? c.new_price)),
  })).filter((c: any) => c.carId && isFinite(c.newPrice) && c.newPrice > 0);

  const list = await accounts();
  if (!list.length) {
    return Response.json({ ok: true, accounts: 0, changes: changes.length, sent: 0, skipped: 0, failed: 0 });
  }

  // 1. Record this run's changes against every account. Unique (user_id, change_id) is the
  // gate: a change this account was already told about, or is being told about right now,
  // is not inserted. The rows that come back are the ones this worker owns.
  const mine: any[] = [];
  if (changes.length) {
    const rows: any[] = [];
    for (const c of changes) {
      const changeId = c.carId + ":" + day + ":" + c.newPrice;
      for (const a of list) {
        rows.push({
          user_id: a.user_id, car_id: c.carId, change_id: changeId,
          old_price: c.oldPrice, new_price: c.newPrice, status: "pending",
        });
      }
    }
    for (let i = 0; i < rows.length; i += 400) {
      const inserted = await rest("price_notify_log?on_conflict=user_id,change_id", {
        method: "POST",
        headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
        body: JSON.stringify(rows.slice(i, i + 400)),
      });
      (inserted || []).forEach((r: any) => mine.push(r));
    }
  }

  // 2. What is still owed to somebody: this run's rows, plus anything an earlier run could
  // not deliver. A 'failed' row is re-offered; a 'pending' row older than fifteen minutes
  // was left by a worker that died, and is safe to take because a live run takes seconds.
  const retry: any[] = [];
  try {
    const failed = await rest("price_notify_log?select=*&status=eq.failed&attempts=lt." + MAX_ATTEMPTS +
      "&order=created_at.asc&limit=2000");
    (failed || []).forEach((r: any) => retry.push(r));
    const stale = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const pending = await rest("price_notify_log?select=*&status=eq.pending&updated_at=lt." +
      encodeURIComponent(stale) + "&attempts=lt." + MAX_ATTEMPTS + "&order=created_at.asc&limit=2000");
    (pending || []).forEach((r: any) => retry.push(r));
  } catch (_) { /* this run's own rows are what matters; a failed retry read must not stop them */ }

  const byUser = new Map<string, any[]>();
  const seen = new Set<string>();
  for (const r of [...mine, ...retry]) {
    if (!r || !r.user_id || !r.change_id) continue;
    const k = r.user_id + "|" + r.change_id;
    if (seen.has(k)) continue;
    seen.add(k);
    const arr = byUser.get(r.user_id) || [];
    arr.push(r);
    byUser.set(r.user_id, arr);
  }
  if (!byUser.size) {
    return Response.json({ ok: true, accounts: list.length, changes: changes.length, sent: 0, skipped: 0, failed: 0 });
  }

  const carIds = [...new Set([...byUser.values()].flat().map((r: any) => r.car_id))];
  const cars = await rest("cars?select=id,slug,make,model,model_year,trim,price_egp,price_checked_on,price_source_name&id=in.(" +
    carIds.join(",") + ")");
  const carById: Record<string, any> = {};
  (cars || []).forEach((c: any) => { carById[c.id] = c; });

  const acctById = new Map<string, Account>(list.map((a) => [a.user_id, a]));
  const chatSent = new Set<string>();
  const pushed = new Set<string>();
  const errors: string[] = [];
  let sentAccounts = 0, skippedAccounts = 0, failedAccounts = 0, delivered = 0;

  for (const [userId, rows] of byUser) {
    const a = acctById.get(userId);
    const attempts = Math.max(...rows.map((r: any) => Number(r.attempts) || 0)) + 1;
    if (!a) {
      await mark(rows, { status: "skipped", error: "no account row" }, attempts);
      skippedAccounts++;
      continue;
    }
    const items: Item[] = [];
    for (const r of rows) {
      const car = carById[r.car_id];
      if (!car) continue;
      items.push({
        car,
        oldPrice: r.old_price == null ? null : Number(r.old_price),
        newPrice: Number(r.new_price),
        changeId: r.change_id,
      });
    }
    if (!items.length) {
      await mark(rows, { status: "skipped", error: "car row missing" }, attempts);
      skippedAccounts++;
      continue;
    }

    const chat = a.chat_id === null ? null : Number(a.chat_id);
    const chatKey = chat === null || isNaN(chat) ? null : String(chat);
    // Two accounts can share one Telegram chat; the chat hears it once.
    const mailOn = !!a.email && a.email_on;
    const tgOn = chatKey !== null && a.tg_on && !chatSent.has(chatKey as string);
    if (!mailOn && !tgOn) {
      const why = !a.email ? "no address"
        : !a.email_on ? "account turned alerts off"
        : !a.tg_on ? "account turned Telegram off"
        : "same Telegram chat as another account";
      await mark(rows, { status: "skipped", error: why }, attempts);
      skippedAccounts++;
      continue;
    }

    let mailOk = false;
    let mailNote = mailOn ? "" : (a.email ? "off" : "no address");
    if (mailOn) {
      const msgId = "<alert." +
        (items.length === 1 ? items[0].changeId : (userId.slice(0, 8) + ":" + day)) +
        "@wheelwise.weblet.tech>";
      try {
        const mail = mailHtml(a, items);
        const accepted = await smtpSend(a.email as string, mail.subject, mail.html, msgId);
        mailOk = true;
        mailNote = "sent " + msgId + " | " + accepted;
      } catch (e) {
        mailNote = "failed: " + String((e && (e as any).message) || e).slice(0, 160);
        errors.push("mail " + a.email + ": " + mailNote);
      }
    }

    let tgOk = false;
    let tgNote = tgOn ? "" : (chatKey === null ? "no chat linked" : (!a.tg_on ? "off" : "same chat as another account"));
    if (tgOn && chatKey !== null) {
      try {
        const r = await tgSend(Number(chatKey), tgTextFor(items));
        tgOk = r.ok;
        tgNote = r.ok ? "sent:" + (r.messageId || "") : "failed " + r.status + " " + r.body;
        if (r.ok) chatSent.add(chatKey);
        if (!r.ok) errors.push("telegram " + chatKey + ": " + tgNote);
      } catch (e) {
        tgNote = "failed: " + String(e).slice(0, 160);
        errors.push("telegram " + chatKey + ": " + tgNote);
      }
    }

    const anyOk = mailOk || tgOk;
    const channelErr = [mailOn && !mailOk ? "mail " + mailNote : "", tgOn && !tgOk ? "telegram " + tgNote : ""]
      .filter(Boolean).join(" | ");
    await mark(rows, {
      status: anyOk ? "sent" : "failed",
      email_status: mailNote || null,
      tg_status: tgNote || null,
      sent_at: anyOk ? new Date().toISOString() : null,
      error: anyOk ? (channelErr || null) : (channelErr || "no channel delivered").slice(0, 400),
    }, attempts);
    if (anyOk) { sentAccounts++; delivered += rows.length; } else failedAccounts++;

    // Push last, once per changed trim, and never allowed to undo a message already out.
    for (const it of items) {
      if (pushed.has(it.changeId)) continue;
      pushed.add(it.changeId);
      try {
        const p = await pushForChange(it.car, { price_egp: it.newPrice }, it.oldPrice, it.changeId);
        await rest("price_notify_log?change_id=eq." + encodeURIComponent(it.changeId), {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ push_status: pushStatus(p) }),
        });
      } catch (_) { /* mail and Telegram already went out */ }
    }
  }

  return Response.json({
    ok: errors.length === 0,
    accounts: list.length,
    changes: changes.length,
    sent: sentAccounts,
    skipped: skippedAccounts,
    failed: failedAccounts,
    delivered,
    errors: errors.slice(0, 8),
  });
}
