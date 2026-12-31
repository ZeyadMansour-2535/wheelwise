import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const BASE = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
const LOOKUP_KEY = "K7q2Wm9Zt4Rb8Yx3Lp6Nv1Hd5Jc0Sg2A";
const LIMIT_PER_HOUR = 60;
const FLOOR_MS = 1500;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

function normPhone(raw: string): string {
  let s = String(raw || "").replace(/[\s\-().]/g, "");
  if (!s) return "";
  if (s.startsWith("+")) s = s.slice(1);
  if (s.startsWith("00")) s = s.slice(2);
  if (s.startsWith("20")) return "+" + s;
  if (s.startsWith("0")) return "+20" + s.slice(1);
  return "+20" + s;
}

function classify(id: string) {
  const raw = String(id || "").trim();
  if (!raw) return { kind: "none", value: "" };
  if (raw.includes("@")) return { kind: "email", value: raw.toLowerCase() };
  if (/^[+0-9][0-9\s\-().]{5,}$/.test(raw)) return { kind: "phone", value: normPhone(raw) };
  return { kind: "username", value: raw.toLowerCase().replace(/^@/, "") };
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

Deno.serve(async (req) => {
  const started = Date.now();
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false }, 405);

  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  const db = createClient(BASE, ANON, { auth: { persistSession: false } });

  const { data: hits } = await db.rpc("login_hit", { ip });
  if ((hits ?? 0) > LIMIT_PER_HOUR) return json({ ok: false }, 429);

  let body: any = {};
  try { body = await req.json(); } catch { return json({ ok: false }, 400); }

  const { kind, value } = classify(body.identifier);
  const password = String(body.password || "");
  if (kind === "none" || !password) return json({ ok: false, error: "invalid" }, 401);

  const { data: email } = await db.rpc("login_email", { ident: value, key: LOOKUP_KEY });

  const target = email || "no-such-account@invalid.local";
  let session: any = null;
  try {
    const res = await fetch(BASE + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: { apikey: ANON, "Content-Type": "application/json" },
      body: JSON.stringify({ email: target, password }),
    });
    const out: any = await res.json().catch(() => ({}));
    if (email && res.ok && out.access_token) {
      session = {
        access_token: out.access_token,
        refresh_token: out.refresh_token,
        expires_in: out.expires_in,
        token_type: out.token_type,
      };
    }
  } catch (_e) {
    session = null;
  }

  const elapsed = Date.now() - started;
  if (elapsed < FLOOR_MS) await sleep(FLOOR_MS - elapsed);

  if (!session) return json({ ok: false, error: "invalid" }, 401);
  return json({ ok: true, session });
});
