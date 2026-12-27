// Stores a browser push subscription.
// Signed in: the row belongs to the account (user_id) and covers every alert on
// that account. Signed out: the row belongs to the browser, remembered with the
// trim the visitor asked about, and only that trim is ever pushed to it.
// The anon key is public, so nothing here trusts a JWT for writes: the row is
// written with the service role after the caller's token is resolved.
const SB = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY") || "";
const H = { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" };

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

async function userIdFrom(auth: string): Promise<string | null> {
  const token = auth.replace(/^Bearer\s+/i, "").trim();
  if (!token || token === ANON) return null;
  try {
    const r = await fetch(SB + "/auth/v1/user", { headers: { apikey: KEY, Authorization: "Bearer " + token } });
    if (!r.ok) return null;
    const u = await r.json();
    return u && u.id ? String(u.id) : null;
  } catch (_) {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, error: "POST only" }, 405);
  let body: any;
  try {
    body = await req.json();
  } catch (_) {
    return json({ ok: false, error: "bad json" }, 400);
  }

  if (body.action === "remove") {
    const endpoint = String(body.endpoint || "");
    if (!endpoint) return json({ ok: false, error: "endpoint required" }, 400);
    await rest("push_subscriptions?endpoint=eq." + encodeURIComponent(endpoint), {
      method: "DELETE",
      headers: { Prefer: "return=minimal" },
    });
    return json({ ok: true, removed: true });
  }

  const endpoint = String(body.endpoint || "");
  const p256dh = String(body.p256dh || "");
  const auth = String(body.auth || "");
  if (!/^https:\/\//.test(endpoint) || endpoint.length > 800 || p256dh.length < 40 || auth.length < 10) {
    return json({ ok: false, error: "not a push subscription" }, 400);
  }

  const userId = await userIdFrom(req.headers.get("authorization") || "");
  const row: Record<string, unknown> = {
    endpoint,
    p256dh,
    auth,
    ua: String(body.ua || "").slice(0, 200),
    fail_count: 0,
  };
  if (userId) {
    row.user_id = userId;
    row.car_id = null; // an account row covers the account's alerts, not one trim
  } else if (body.car_id) {
    row.car_id = String(body.car_id).slice(0, 64);
  } else {
    return json({ ok: false, error: "sign in or send a car_id" }, 400);
  }

  try {
    await rest("push_subscriptions?on_conflict=endpoint", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(row),
    });
  } catch (e) {
    return json({ ok: false, error: String(e && (e as Error).message || e) }, 500);
  }
  return json({ ok: true, account: !!userId, trim: row.car_id || null });
});
