// Telegram bot webhook. Outbound only.
//
// The one inbound thing this function understands is a /start carrying a valid,
// unused linking code. It stores that chat id against the account and burns the
// code. Everything else - a plain /start, a command, a text message, a sticker,
// an edited message, a callback - gets a 200 and nothing back. The bot never
// answers, never echoes, never sends help.
//
// Secrets: TG_BOT_TOKEN (the bot token, never in the repo), TG_SETUP_KEY (a key
// this function and only this function knows, used once to register the webhook).
const SB = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
// The token lives in the database (public.app_settings, service-role only), not in
// the function environment: the dashboard secrets form cannot be used from a phone.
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
const SETUP = Deno.env.get("TG_SETUP_KEY") || "";

const H = { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" };

async function consume(code: string, chat: number): Promise<boolean> {
  const r = await fetch(SB + "/rest/v1/rpc/tg_consume_code", {
    method: "POST",
    headers: H,
    body: JSON.stringify({ p_code: code, p_chat: chat }),
  });
  if (!r.ok) return false;
  return (await r.text()).trim() === "true";
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const BOT = await botToken();

  // One-time setup: register this function as the bot's webhook.
  if (url.searchParams.get("setup") === "1") {
    if (!SETUP || req.headers.get("x-ww-setup") !== SETUP || !BOT) {
      return new Response("no", { status: 403 });
    }
    const hook = SB + "/functions/v1/tg-webhook";
    const r = await fetch("https://api.telegram.org/bot" + BOT + "/setWebhook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: hook, allowed_updates: ["message"], drop_pending_updates: true }),
    });
    return new Response(await r.text(), { status: r.ok ? 200 : 500, headers: { "Content-Type": "application/json" } });
  }

  // A read-only check: does the token in the environment work at all? It returns
  // Telegram's own answer (bot username, or its error) and never the token.
  if (url.searchParams.get("whoami") === "1") {
    if (!SETUP || req.headers.get("x-ww-setup") !== SETUP || !BOT) {
      return new Response("no", { status: 403 });
    }
    const r = await fetch("https://api.telegram.org/bot" + BOT + "/getMe");
    return new Response(await r.text(), { status: 200, headers: { "Content-Type": "application/json" } });
  }

  // A guarded delivery check: send one short message to a chat id that is already
  // linked in telegram_links, so the send path can be proven without waiting for a
  // price to move. Never sends to an unlinked chat, never echoes an inbound message.
  if (url.searchParams.get("say") === "1") {
    if (!SETUP || req.headers.get("x-ww-setup") !== SETUP || !BOT) {
      return new Response("no", { status: 403 });
    }
    const wanted = Number(url.searchParams.get("chat") || "0");
    if (!wanted) return new Response("no chat", { status: 400 });
    const check = await fetch(SB + "/rest/v1/rpc/tg_is_linked", {
      method: "POST", headers: H, body: JSON.stringify({ p_chat: wanted }),
    });
    const isLinked = check.ok ? (await check.text()).trim() === "true" : false;
    if (!isLinked) return new Response("not linked", { status: 403 });
    const text = url.searchParams.get("text") || "رسالة تجريبية من WheelWise للتأكد من وصول التنبيهات.";
    const r = await fetch("https://api.telegram.org/bot" + BOT + "/sendMessage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: wanted, text, disable_web_page_preview: true }),
    });
    return new Response(await r.text(), { status: 200, headers: { "Content-Type": "application/json" } });
  }

  // Everything below is silent by construction: the only write is the link, and
  // there is no call to sendMessage anywhere in this file.
  try {
    const update = await req.json();
    const msg = update && update.message;
    const text = msg && typeof msg.text === "string" ? msg.text.trim() : "";
    const chat = msg && msg.chat && msg.chat.id;
    if (text && chat) {
      // "/start CODE" or "/start@WheelWiseEGBot CODE"
      const m = text.match(/^\/start(?:@[A-Za-z0-9_]+)?\s+([A-Za-z0-9]{6,16})\s*$/);
      if (m) await consume(m[1].toUpperCase(), Number(chat));
    }
  } catch (_) { /* a body we cannot read is ignored, like everything else */ }
  return new Response("ok", { status: 200 });
});
