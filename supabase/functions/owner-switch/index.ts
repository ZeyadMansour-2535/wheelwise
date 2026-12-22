// Owner account switch: mints a real session for the other owner account.
// Only the two owner ids may call it, and only to switch to the other one of the two.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const OWNERS = [
  "66a55214-0c7c-4b92-9383-6959918b6480",
  "209126f5-fa1a-44d2-9f2d-2d22a398fe33",
];

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  const auth = req.headers.get("Authorization") || "";
  if (!auth.toLowerCase().startsWith("bearer ")) return json({ error: "not signed in" }, 401);

  const asUser = createClient(url, anon, { global: { headers: { Authorization: auth } } });
  const { data: userData, error: userErr } = await asUser.auth.getUser();
  const caller = userData?.user;
  if (userErr || !caller) return json({ error: "not signed in" }, 401);
  if (!OWNERS.includes(caller.id)) return json({ error: "not allowed" }, 403);

  let payload: { target?: string } = {};
  try { payload = await req.json(); } catch { /* empty body */ }
  const target = String(payload.target || "");
  if (!OWNERS.includes(target)) return json({ error: "not allowed" }, 403);
  if (target === caller.id) return json({ error: "already on that account" }, 400);

  const admin = createClient(url, service, { auth: { persistSession: false } });

  const { data: targetUser, error: getErr } = await admin.auth.admin.getUserById(target);
  if (getErr || !targetUser?.user?.email) return json({ error: "target account not found" }, 404);
  const targetEmail = targetUser.user.email;

  const { data: link, error: linkErr } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: targetEmail,
  });
  const hashed = (link as any)?.properties?.hashed_token;
  if (linkErr || !hashed) return json({ error: "could not mint a session" }, 500);

  await admin.from("action_log").insert({
    actor_id: caller.id,
    actor_email: caller.email ?? null,
    action: "switch_account",
    target_id: target,
    target_email: targetEmail,
    reason: "owner account switch",
    detail: { from: caller.email ?? null, to: targetEmail },
  });

  return json({ ok: true, email: targetEmail, token_hash: hashed, type: "magiclink" });
});
