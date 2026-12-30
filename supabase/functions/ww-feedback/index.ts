// Trial feedback: stores the review and mails it to the owner.
// Secrets: SMTP_USER, SMTP_PASS (same Gmail account the price alerts use).
const SB = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const FROM = Deno.env.get("SMTP_USER") || "wheelwise.eg@gmail.com";
const TO_FALLBACK = "wheelwise.eg@gmail.com";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

async function smtpSend(to: string, subject: string, text: string) {
  const user = FROM;
  const pass = Deno.env.get("SMTP_PASS");
  if (!pass) return "no smtp password";
  const conn = await Deno.connectTls({ hostname: "smtp.gmail.com", port: 465 });
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  let buf = "";
  const read = async (): Promise<string> => {
    for (;;) {
      const lines = buf.split("\r\n");
      for (let i = 0; i < lines.length - 1; i++) {
        if (/^\d{3} /.test(lines[i])) {
          const out = lines.slice(0, i + 1).join("\r\n");
          buf = lines.slice(i + 1).join("\r\n");
          return out;
        }
      }
      const b = new Uint8Array(4096);
      const n = await conn.read(b);
      if (n === null) return buf;
      buf += dec.decode(b.subarray(0, n));
    }
  };
  const say = async (line: string) => { await conn.write(enc.encode(line + "\r\n")); return await read(); };
  await read();
  await say("EHLO wheelwise");
  await say("AUTH LOGIN");
  await say(btoa(user));
  const auth = await say(btoa(pass));
  if (!/^235/.test(auth)) { try { conn.close(); } catch (_) { } return "auth failed: " + auth.slice(0, 60); }
  await say("MAIL FROM:<" + user + ">");
  await say("RCPT TO:<" + to + ">");
  await say("DATA");
  const body = [
    "From: WheelWise <" + user + ">",
    "To: " + to,
    "Subject: =?UTF-8?B?" + btoa(unescape(encodeURIComponent(subject))) + "?=",
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    text.replace(/\n\./g, "\n.."),
    ".",
  ].join("\r\n");
  const done = await say(body);
  await say("QUIT");
  try { conn.close(); } catch (_) { }
  return /^250/.test(done) ? "ok" : "send failed: " + done.slice(0, 60);
}

// Who hears about a review: the site owner, on the channels that account linked.
// The address comes from the account row, never from a fixed mailbox, so the review
// does not sit in an inbox nobody reads.
async function ownerTargets(): Promise<{ email: string; chat: number | null }> {
  try {
    const r = await fetch(SB + "/rest/v1/rpc/owner_recipient", {
      method: "POST",
      headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" },
      body: "{}",
    });
    if (r.ok) {
      const rows = await r.json();
      const row = Array.isArray(rows) ? rows[0] : rows;
      if (row && row.email) return { email: String(row.email), chat: row.chat_id ? Number(row.chat_id) : null };
    }
  } catch (_) { /* fall through to the site inbox */ }
  return { email: TO_FALLBACK, chat: null };
}

// The same review on Telegram, for an owner who linked the bot. A failure here never
// stops the mail, and the mail never stops this.
async function tgNotify(chat: number, text: string): Promise<string> {
  try {
    const tr = await fetch(SB + "/rest/v1/rpc/tg_bot_token", {
      method: "POST",
      headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" },
      body: "{}",
    });
    const BOT = tr.ok ? String(await tr.json()).trim() : "";
    if (!BOT) return "no bot token";
    const r = await fetch("https://api.telegram.org/bot" + BOT + "/sendMessage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
    });
    const raw = await r.text();
    return (r.ok ? "ok " : "failed ") + raw.split(BOT).join("[token]").slice(0, 120);
  } catch (e) { return "error: " + String(e).slice(0, 80); }
}

// Trial feedback is open to anyone, so it needs a brake: a short per-IP window and a
// global cap that holds even when the traffic comes from many addresses. Both are
// deliberately generous; a real person writing one review never meets them.
const HITS = new Map<string, number[]>();
const IP_WINDOW_MS = 10 * 60 * 1000;
const IP_MAX = 3;
const GLOBAL_WINDOW_MS = 10 * 60 * 1000;
const GLOBAL_MAX = 10;

function clientIp(req: Request): string {
  const h = req.headers;
  return (h.get("cf-connecting-ip") || h.get("x-real-ip") || (h.get("x-forwarded-for") || "").split(",")[0] || "").trim();
}

function overIpLimit(ip: string): boolean {
  if (!ip) return false;
  const now = Date.now();
  const seen = (HITS.get(ip) || []).filter(function (t) { return now - t < IP_WINDOW_MS; });
  if (seen.length >= IP_MAX) { HITS.set(ip, seen); return true; }
  seen.push(now);
  HITS.set(ip, seen);
  if (HITS.size > 5000) HITS.clear();
  return false;
}

async function recentFeedback(): Promise<number> {
  const since = new Date(Date.now() - GLOBAL_WINDOW_MS).toISOString();
  const r = await fetch(SB + "/rest/v1/feedback?select=id&created_at=gte." + encodeURIComponent(since) + "&limit=1", {
    headers: { apikey: KEY, Authorization: "Bearer " + KEY, Prefer: "count=exact", Range: "0-0" },
  });
  const cr = r.headers.get("content-range") || "";
  const n = parseInt((cr.split("/")[1] || "").trim(), 10);
  return isNaN(n) ? 0 : n;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  const ip = clientIp(req);
  if (overIpLimit(ip)) return json({ error: "too many reviews from this connection, try again later" }, 429);
  try {
    if ((await recentFeedback()) >= GLOBAL_MAX) {
      return json({ error: "the review box is busy right now, please try again in a little while" }, 429);
    }
  } catch (_) { /* a failed count must never block a real review */ }
  let p: any = {};
  try { p = await req.json(); } catch { }
  const message = String(p.message || "").trim().slice(0, 2000);
  const name = String(p.name || "").trim().slice(0, 80);
  if (!name || !message) return json({ error: "name and message are required" }, 400);

  const row = {
    name,
    message,
    page: String(p.page || "").slice(0, 300),
    email: p.email ? String(p.email).slice(0, 200) : null,
    user_id: p.user_id || null,
    ua: String(p.ua || "").slice(0, 200),
  };

  const ins = await fetch(SB + "/rest/v1/feedback", {
    method: "POST",
    headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify(row),
  });
  if (!ins.ok) return json({ error: "could not store the review" }, 500);

  const text = "Name: " + name + "\nEmail: " + (row.email || "-") + "\nPage: " + row.page + "\nWhen: " + new Date().toISOString() + "\n\n" + message;
  const owner = await ownerTargets();
  let mail = "skipped";
  try { mail = await smtpSend(owner.email, "WheelWise review from " + name, text); } catch (e) { mail = "error: " + String(e).slice(0, 80); }
  let tg = "skipped";
  if (owner.chat) tg = await tgNotify(owner.chat, "تقييم جديد على WheelWise\n" + name + (row.email ? " · " + row.email : "") + "\n" + row.page + "\n\n" + message.slice(0, 900));
  return json({ ok: true, mail, tg });
});
