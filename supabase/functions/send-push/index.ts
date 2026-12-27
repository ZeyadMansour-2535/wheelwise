// Sends one browser notification to a list of stored subscriptions.
// Called by the price-alert function with the service role key; a visitor's key
// is refused. A subscription the push service no longer knows (404/410) is
// removed, and any other failure is counted on the row instead of deleted.
import webpush from "npm:web-push@3.6.7";

const SB = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const PUB = Deno.env.get("VAPID_PUBLIC_KEY") || "";
const PRIV = Deno.env.get("VAPID_PRIVATE_KEY") || "";
const SUBJECT = Deno.env.get("VAPID_SUBJECT") || "mailto:wheelwise.eg@gmail.com";
const H = { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" };

if (PUB && PRIV) {
  try {
    webpush.setVapidDetails(SUBJECT, PUB, PRIV);
  } catch (e) {
    console.error("vapid setup failed", String(e));
  }
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

async function rest(path: string, init: RequestInit = {}) {
  const r = await fetch(SB + "/rest/v1/" + path, { ...init, headers: { ...H, ...(init.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(path + " " + r.status + " " + t.slice(0, 200));
  return t ? JSON.parse(t) : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, error: "POST only" }, 405);
  if (!PUB || !PRIV) return json({ ok: false, error: "VAPID keys are not set on this function" }, 500);
  if ((req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "") !== KEY) {
    return json({ ok: false, error: "forbidden" }, 403);
  }

  let body: any;
  try {
    body = await req.json();
  } catch (_) {
    return json({ ok: false, error: "bad json" }, 400);
  }
  const ids: string[] = Array.isArray(body.subscription_ids)
    ? body.subscription_ids.filter((x: unknown) => typeof x === "string" && /^[0-9a-f-]{36}$/i.test(x)).slice(0, 500)
    : [];
  if (!ids.length) return json({ ok: true, sent: 0, pruned: 0, failed: 0, note: "no subscriptions" });

  const subs = await rest(
    "push_subscriptions?select=id,endpoint,p256dh,auth,fail_count&id=in.(" + ids.join(",") + ")",
  );
  const payload = JSON.stringify({
    title: String(body.title || "WheelWise"),
    body: String(body.body || ""),
    url: String(body.url || "/"),
    tag: String(body.tag || "wheelwise-price"),
    lang: String(body.lang || "ar"),
    dir: String(body.dir || "rtl"),
  });

  let sent = 0;
  let pruned = 0;
  const failed: Array<{ id: string; status: number; note: string }> = [];
  for (const s of subs || []) {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        payload,
        { TTL: 86400, urgency: "normal" },
      );
      sent++;
      try {
        await rest("push_subscriptions?id=eq." + s.id, {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ last_ok_at: new Date().toISOString(), fail_count: 0 }),
        });
      } catch (_) { /* delivered; the note can fail on its own */ }
    } catch (e) {
      const err = e as any;
      const status = Number(err && (err.statusCode || err.status)) || 0;
      if (status === 404 || status === 410) {
        try {
          await rest("push_subscriptions?id=eq." + s.id, { method: "DELETE", headers: { Prefer: "return=minimal" } });
          pruned++;
        } catch (_) { /* it is gone either way */ }
      } else {
        failed.push({ id: s.id, status, note: String(err && (err.body || err.message || err)).slice(0, 160) });
        try {
          await rest("push_subscriptions?id=eq." + s.id, {
            method: "PATCH",
            headers: { Prefer: "return=minimal" },
            body: JSON.stringify({ fail_count: (Number(s.fail_count) || 0) + 1 }),
          });
        } catch (_) { /* the count is a nicety */ }
      }
    }
  }
  return json({ ok: true, sent, pruned, failed: failed.length, errors: failed.slice(0, 3), found: (subs || []).length });
});
