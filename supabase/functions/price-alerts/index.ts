// Price alerts: one message per real price change, never two for the same change.
// Secrets: SMTP_USER, SMTP_PASS. Nothing secret is stored here.
import nodemailer from "npm:nodemailer@6.9.13";
const SB = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const FROM = Deno.env.get("SMTP_USER") || "wheelwise.eg@gmail.com";
const SITE = "https://zeyadmansour-2535.github.io/wheelwise";
const H = { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" };
async function rest(p: string, init: RequestInit = {}) {
  const r = await fetch(SB + "/rest/v1/" + p, { ...init, headers: { ...H, ...(init.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(p + " " + r.status + " " + t);
  return t ? JSON.parse(t) : null;
}
const egp = (v: number) => (v || 0).toLocaleString("en-US");
function body(a: any, c: any, prev: number | null) {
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
Deno.serve(async () => {
  try {
    return await run();
  } catch (e) {
    return Response.json({ ok: false, error: String(e && (e.stack || e.message || e)) }, { status: 200 });
  }
});

async function run() {
  const alerts = await rest("price_alerts?select=id,email,unsub_token,car_id&active=eq.true&limit=2000");
  if (!alerts || !alerts.length) return Response.json({ ok: true, sent: 0, checked: 0 });
  const ids = [...new Set(alerts.map((a: any) => a.car_id))];
  const cars = await rest("cars?select=id,slug,make,model,model_year,trim,price_egp,price_checked_on,price_history,price_source_name&id=in.(" + ids.join(",") + ")");
  const by: Record<string, any> = {};
  (cars || []).forEach((c: any) => { by[c.id] = c; });
  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com", port: 465, secure: true,
    auth: { user: FROM, pass: Deno.env.get("SMTP_PASS")! },
  });
  let sent = 0, skipped = 0, failed = 0, lastErr = "";
  for (const a of alerts) {
    const c = by[a.car_id];
    if (!c) { skipped++; continue; }
    const hist = Array.isArray(c.price_history) ? c.price_history : [];
    if (!hist.length) { skipped++; continue; }
    const last = hist[hist.length - 1];
    const prev = hist.length > 1 ? Number(hist[hist.length - 2].price) : null;
    if (prev !== null && Number(last.price) === prev) { skipped++; continue; }
    const changeId = c.id + ":" + last.checked_on + ":" + last.price;
    let claimed = false;
    try { claimed = (await rest("rpc/claim_alert_change", { method: "POST", body: JSON.stringify({ p_alert_id: a.id, p_change_id: changeId }) })) === true; } catch (_) { failed++; continue; }
    if (!claimed) { skipped++; continue; }
    try {
      await transport.sendMail({ from: "WheelWise <" + FROM + ">", to: a.email,
        subject: "\u062a\u063a\u064a\u0651\u0631 \u0633\u0639\u0631 " + [c.make, c.model, c.model_year].filter(Boolean).join(" ") + " - WheelWise",
        html: body(a, c, prev) });
      sent++;
    } catch (e) { failed++; lastErr = String(e && (e.message || e)); }
  }
  return Response.json({ ok: true, sent, skipped, failed, lastErr });
}
