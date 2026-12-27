// WheelWise chat: grounded answers from the catalogue, web answers clearly labelled.
// v19: the question is parsed into real filters (body, fuel, seats, budget) before the
// catalogue query. v18 only text-matched make/model/trim, so "SUV under 1.2 million"
// matched the word SUV inside a trim name, returned the dearest Mercedes trims, and the
// model told visitors there were no SUVs at that price.
const MODELS = ["gemini-3.5-flash-lite"];
const MAX_TOKENS = 260;
const MAX_ROWS = 12;
const RATE_PER_HOUR = 5;
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const BUILD = 19;
function json(body: any, status = 200) {
  return new Response(JSON.stringify({ v: BUILD, ...body }), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

async function hashIp(ip: string) {
  const data = new TextEncoder().encode("ww:" + ip);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function usedLastHour(ipHash: string): Promise<{ used: number; diag: string }> {
  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const since = new Date(Date.now() - 3600_000).toISOString();
  const r = await fetch(`${url}/rest/v1/chat_usage?ip_hash=eq.${ipHash}&created_at=gte.${since}&select=id`, {
    headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: "count=exact", Range: "0-0" },
  });
  const range = r.headers.get("content-range") || "";
  let used = 0;
  if (range.includes("/")) used = Number(range.split("/")[1] || 0);
  if (!used) {
    const rows = await r.json().catch(() => []);
    if (Array.isArray(rows)) used = rows.length;
  }
  return { used, diag: `count ${r.status} range=${range || "none"}` };
}

async function recordUse(ipHash: string): Promise<string> {
  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const r = await fetch(`${url}/rest/v1/chat_usage`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ ip_hash: ipHash }),
  });
  return `insert ${r.status} ${r.ok ? "" : (await r.text()).slice(0, 160)}`;
}

// ---------------------------------------------------------------- question parsing
const DIGITS: Record<string, string> = {
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
};

const BODY_WORDS: Record<string, string> = {
  suv: "suv", "s.u.v": "suv", "sport utility": "suv", "دفع رباعي": "suv", "جيب": "suv", "اس يو في": "suv",
  sedan: "sedan", سيدان: "sedan", صالون: "sedan", سيدانة: "sedan",
  hatchback: "hatchback", هاتشباك: "hatchback",
  coupe: "coupe", كوبيه: "coupe",
  van: "van", فان: "van", ميكروباص: "van", "فان صغير": "van",
  pickup: "pickup", بيكاب: "pickup", "بيك اب": "pickup", "نصف نقل": "pickup",
  crossover: "suv", كروس: "suv", "كروس اوفر": "suv",
};

const FUEL_WORDS: Record<string, string> = {
  electric: "electric", ev: "electric", كهرباء: "electric", كهربائي: "electric", كهربية: "electric", كهربا: "electric",
  hybrid: "hybrid", هايبرد: "hybrid", هجين: "hybrid",
  petrol: "petrol", gasoline: "petrol", بنزين: "petrol", بترول: "petrol",
  diesel: "diesel", ديزل: "diesel", سولار: "diesel",
};

const STOP = new Set([
  "the", "and", "for", "with", "under", "below", "less", "than", "over", "above", "more", "million", "thousand",
  "egp", "pound", "pounds", "le", "budget", "max", "maximum", "min", "minimum", "about", "around", "upto", "up",
  "to", "car", "cars", "vehicle", "vehicles", "new", "used", "good", "best", "family", "cheap", "cheapest", "price",
  "prices", "seats", "seat", "seat", "please", "want", "need", "looking", "show", "give", "tell", "which", "what",
  "some", "any", "between", "from", "that", "this", "you", "have", "has", "are", "was", "one", "two", "three",
  "four", "five", "six", "seven", "eight", "nine", "ten", "people", "person", "passenger", "passengers",
  "من", "في", "على", "عن", "الى", "إلى", "تحت", "أقل", "اقل", "فوق", "أكثر", "اكثر", "مليون", "ألف", "الف",
  "جنيه", "عايز", "عاوز", "محتاج", "عربية", "عربيات", "سيارة", "سيارات", "ميزانية", "ميزانيتي", "حدود",
  "حوالى", "حوالي", "كمان", "بس", "يكون", "بتاع", "بتاعة", "اللي", "التي", "الذي", "مع", "او", "أو", "و",
  "مقاعد", "مقعد", "راكب", "أفراد", "افراد", "جديد", "جديدة", "مستعمل", "سعر", "أسعار", "اسعار", "كام",
  "اتنين", "تلاتة", "تلات", "أربعة", "اربع", "اربعين", "خمسة", "ستة", "سبعة", "سبع", "تمانية", "تسعة", "عشرة",
  "فرد", "أشخاص", "اشخاص", "ناس",
  "automatic", "auto", "manual", "transmission", "gearbox", "اوتوماتيك", "أوتوماتيك", "مانيوال", "مانوال", "فتيس",
]);

type Parsed = {
  bodies: string[];
  fuels: string[];
  transmission: string | null;
  seatsMin: number | null;
  maxPrice: number | null;
  minPrice: number | null;
  words: string[];
};

// "ev" must not match inside "seven", and "van" must not match inside a trim name.
function hasWord(haystack: string, word: string): boolean {
  const esc = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp("(^|[^a-z0-9\\u0600-\\u06FF])" + esc + "($|[^a-z0-9\\u0600-\\u06FF])").test(haystack);
}

function parseQuestion(question: string): Parsed {
  let q = question.toLowerCase();
  q = q.replace(/[٠-٩]/g, (d) => DIGITS[d] || d);
  q = q.replace(/(\d),(?=\d{3}\b)/g, "$1");
  const parsed: Parsed = { bodies: [], fuels: [], transmission: null, seatsMin: null, maxPrice: null, minPrice: null, words: [] };

  // budget: "1.2 million", "1200000", "1.2 مليون", "900 الف", "مليون"
  const num = "([0-9]+(?:\\.[0-9]+)?)";
  const million = new RegExp(num + "\\s*(million|m\\b|مليون)", "g");
  const thousand = new RegExp(num + "\\s*(thousand|k\\b|ألف|الف)", "g");
  let m: RegExpExecArray | null;
  let budget: number | null = null;
  while ((m = million.exec(q))) {
    const v = Number(m[1]) * 1_000_000;
    if (v >= 100_000) budget = budget === null ? v : Math.max(budget, v);
  }
  while ((m = thousand.exec(q))) {
    const v = Number(m[1]) * 1_000;
    if (v >= 100_000) budget = budget === null ? v : Math.max(budget, v);
  }
  if (budget === null) {
    const big = q.match(/\b([0-9]{6,9})\b/);
    if (big) budget = Number(big[1]);
  }
  if (budget === null && /(مليون|million)/.test(q)) budget = 1_000_000;

  // a range says which end is the ceiling
  const isLowerBound = /(over|above|more than|at least|starting|فوق|أكثر من|اكثر من|فوق ال)/.test(q);
  if (budget !== null) {
    if (isLowerBound) parsed.minPrice = budget;
    else parsed.maxPrice = budget;
  }

  for (const [word, body] of Object.entries(BODY_WORDS)) {
    if (hasWord(q, word) && !parsed.bodies.includes(body)) parsed.bodies.push(body);
  }
  for (const [word, fuel] of Object.entries(FUEL_WORDS)) {
    if (hasWord(q, word) && !parsed.fuels.includes(fuel)) parsed.fuels.push(fuel);
  }
  if (hasWord(q, "automatic") || hasWord(q, "auto") || q.includes("اوتوماتيك") || q.includes("أوتوماتيك")) parsed.transmission = "automatic";
  else if (hasWord(q, "manual") || q.includes("مانيوال") || q.includes("مانوال")) parsed.transmission = "manual";

  const seatMatch = q.match(/([2-9])\s*(seats?|مقاعد|مقعد|راكب|افراد|أفراد)/) || q.match(/(seven|six|five|eight)\s*(seats?|مقاعد)/);
  if (seatMatch) {
    const map: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
    const n = Number(seatMatch[1]) || map[seatMatch[1]] || null;
    if (n && n >= 5) parsed.seatsMin = n;
  }
  if (/(seven seats|7 seats|سبع|سبعة|7 راكب|سبعة افراد)/.test(q) && parsed.seatsMin === null) parsed.seatsMin = 7;

  // whatever is left that looks like a make or model name
  const leftover = q
    .replace(/[^a-z0-9\u0600-\u06FF\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w) && !/^[0-9]+$/.test(w));
  const seen = new Set<string>();
  for (const w of leftover) {
    if (parsed.bodies.some((b) => BODY_WORDS[w] === b || w === b)) continue;
    if (FUEL_WORDS[w]) continue;
    if (seen.has(w)) continue;
    seen.add(w);
    parsed.words.push(w);
  }
  parsed.words = parsed.words.slice(0, 5);
  return parsed;
}

function describe(p: Parsed): string {
  const bits: string[] = [];
  if (p.bodies.length) bits.push("body=" + p.bodies.join("/"));
  if (p.fuels.length) bits.push("fuel=" + p.fuels.join("/"));
  if (p.seatsMin) bits.push("seats>=" + p.seatsMin);
  if (p.transmission) bits.push("transmission=" + p.transmission);
  if (p.maxPrice) bits.push("price<=" + p.maxPrice);
  if (p.minPrice) bits.push("price>=" + p.minPrice);
  if (p.words.length) bits.push("text=" + p.words.join(" "));
  return bits.length ? bits.join(" ") : "no filters recognised";
}

async function query(p: Parsed, opts: { keepPrice: boolean }): Promise<any[]> {
  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const cols = "slug,make,model,model_year,trim,price_egp,body_type,fuel_type,transmission,seats,power_hp,tech_level,price_checked_on";
  let qs = `select=${cols}&price_egp=not.is.null`;
  if (opts.keepPrice && p.maxPrice) qs += `&price_egp=lte.${p.maxPrice}`;
  if (opts.keepPrice && p.minPrice) qs += `&price_egp=gte.${p.minPrice}`;
  if (p.bodies.length) qs += `&body_type=in.(${p.bodies.join(",")})`;
  if (p.fuels.length) qs += `&fuel_type=in.(${p.fuels.join(",")})`;
  if (p.seatsMin) qs += `&seats=gte.${p.seatsMin}`;
  if (p.transmission) qs += `&transmission=ilike.%${p.transmission}%`;
  if (p.words.length) {
    const filters = p.words.map((w) => `make.ilike.%${w}%,model.ilike.%${w}%`).join(",");
    qs += `&or=(${filters})`;
  }
  qs += `&order=price_egp.asc&limit=${MAX_ROWS}`;
  const res = await fetch(`${url}/rest/v1/cars?${qs}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  if (!res.ok) return [];
  const got = await res.json();
  return Array.isArray(got) ? got : [];
}

async function countMatching(p: Parsed): Promise<number | null> {
  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  let qs = "select=slug&price_egp=not.is.null";
  if (p.maxPrice) qs += `&price_egp=lte.${p.maxPrice}`;
  if (p.minPrice) qs += `&price_egp=gte.${p.minPrice}`;
  if (p.bodies.length) qs += `&body_type=in.(${p.bodies.join(",")})`;
  if (p.fuels.length) qs += `&fuel_type=in.(${p.fuels.join(",")})`;
  if (p.seatsMin) qs += `&seats=gte.${p.seatsMin}`;
  if (p.transmission) qs += `&transmission=ilike.%${p.transmission}%`;
  if (p.words.length) {
    const filters = p.words.map((w) => `make.ilike.%${w}%,model.ilike.%${w}%`).join(",");
    qs += `&or=(${filters})`;
  }
  const res = await fetch(`${url}/rest/v1/cars?${qs}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: "count=exact", Range: "0-0" },
  });
  const range = res.headers.get("content-range") || "";
  if (!range.includes("/")) return null;
  const total = Number(range.split("/")[1]);
  return Number.isFinite(total) ? total : null;
}

type Result = { rows: any[]; total: number | null; note: string };

async function catalogue(question: string): Promise<Result> {
  const parsed = parseQuestion(question);
  const withBudget = await query(parsed, { keepPrice: true });
  const total = await countMatching(parsed).catch(() => null);
  if (withBudget.length) {
    return { rows: withBudget, total, note: `filters: ${describe(parsed)}` };
  }
  // A word the catalogue does not know must not turn a real question into "nothing".
  // Retry without the free text, then without the budget, before saying nothing matches.
  if (parsed.words.length) {
    const noWords = await query({ ...parsed, words: [] }, { keepPrice: true });
    if (noWords.length) {
      const cheapest = noWords[0];
      return {
        rows: noWords,
        total: null,
        note: `filters: ${describe({ ...parsed, words: [] })} | the text "${parsed.words.join(" ")}" matched no make or model, so it was ignored | the cheapest that matches is ${cheapest.make} ${cheapest.model} ${cheapest.model_year} at ${cheapest.price_egp} EGP`,
      };
    }
  }
  if (parsed.maxPrice || parsed.minPrice) {
    const withoutPrice = await query({ ...parsed, words: [] }, { keepPrice: false });
    if (withoutPrice.length) {
      const cheapest = withoutPrice[0];
      return {
        rows: withoutPrice,
        total: null,
        note: `filters: ${describe({ ...parsed, words: [] })} | nothing inside the budget; the cheapest that matches is ${cheapest.make} ${cheapest.model} ${cheapest.model_year} at ${cheapest.price_egp} EGP`,
      };
    }
  }
  return { rows: [], total: null, note: `filters: ${describe(parsed)} | nothing in the catalogue matches` };
}

function rowText(c: any) {
  return `${c.make} ${c.model} ${c.model_year}${c.trim ? " " + c.trim : ""} | ${c.price_egp} EGP | ${c.body_type || "?"} | ${c.fuel_type || "?"} | ${c.transmission || "?"} | ${c.seats || "?"} seats | read ${c.price_checked_on}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  let body: any = {};
  try { body = await req.json(); } catch { return json({ error: "bad json" }, 400); }
  const question = String(body.question || "").slice(0, 400);
  // A question typed in Arabic gets an Arabic answer, whatever language the page is in.
  const lang = /[\u0600-\u06FF]/.test(question) ? "ar" : (body.lang === "ar" ? "ar" : "en");
  if (!question.trim()) return json({ error: "empty question" }, 400);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const ipHash = await hashIp(ip);
  let limitDiag = "";
  try {
    const { used, diag } = await usedLastHour(ipHash);
    limitDiag = diag + ` used=${used}`;
    if (used >= RATE_PER_HOUR) {
      return json({ answer: "", source: "rate_limited", fallback: true, detail: undefined }, 429);
    }
  } catch (e) { limitDiag = "count threw " + String(e).slice(0, 120); }
  try { limitDiag += " | " + (await recordUse(ipHash)); } catch (e) { limitDiag += " | insert threw " + String(e).slice(0, 120); }

  const apiKey = Deno.env.get("GEMINI_API_KEY");
  const { rows, total, note } = await catalogue(question);
  if (!apiKey) return json({ answer: "", source: "no_key", fallback: true }, 200);

  const countLine = total === null ? "" : `\nMATCHES IN CATALOGUE: ${total} trims.`;
  const catalogueText = rows.length ? rows.map(rowText).join("\n") : "(nothing in the catalogue matches this question)";
  const system = lang === "ar"
    ? "إنت مساعد WheelWise لاختيار العربيات في مصر. جاوب في جملتين أو تلاتة بالعامية المصرية. الكتالوج اللي تحت هو مصدرك الوحيد: استخدم صفوفه واسرد السعر وتاريخ القراءة زي ما هما بالظبط، ومتألفش سعر ولا مواصفة ولا تقول إن السوق مفيهوش حاجة. ابدأ دايماً بأرخص صف (الصف الأول) وقول سعره. لو مفيش صفوف مطابقة قول إن الكتالوج مفيهوش حاجة بالمواصفات دي. لو الصفوف أغلى من الميزانية قول كده بالظبط. لو السؤال مش عن عربية ابدأ بـ «إجابة عامة (مش من الكتالوج):»."
    : "You are WheelWise's assistant for the Egyptian car market. Answer in two or three short sentences. The CATALOGUE rows below are your only source: quote their prices and read dates exactly, never invent a price or a spec, and never claim what the wider market does or does not have. Always lead with the cheapest row (the first one) and its price. If no rows match, say the catalogue has nothing with those requirements. If the rows are above the budget, say so plainly. If the question is not about a car, start with 'General answer (not from the catalogue):'.";
  const prompt = `${system}\n\nQUERY UNDERSTOOD AS: ${note}${countLine}\n\nCATALOGUE (prices read December 2026):\n${catalogueText}\n\nQUESTION: ${question}`;

  const errs: string[] = [];
  const callModel = async (MODEL: string, prompt: string, maxTokens: number) => {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey! },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: maxTokens, temperature: 0.2 } }),
        signal: AbortSignal.timeout(15000) },
    );
    if (!res.ok) throw new Error(MODEL + " " + res.status + " " + (await res.text()).slice(0, 160));
    const data = await res.json();
    const cand = data?.candidates?.[0];
    const text = (cand?.content?.parts || []).map((p: any) => p.text || "").join("").trim();
    if (!text) throw new Error(MODEL + " empty");
    return text;
  };

  for (const MODEL of MODELS) {
    try {
      const text = await callModel(MODEL, prompt, MAX_TOKENS);
      const marker = /^(General answer|From the web|إجابة عامة|من الويب)/i.test(text);
      const fromWeb = marker && rows.length === 0;
      const clean = (!fromWeb && marker) ? text.replace(/^(General answer \(not from the catalogue\)|From the web|إجابة عامة \(مش من الكتالوج\)|من الويب)\s*[:：]?\s*/i, "") : text;
      return json({
        answer: clean.slice(0, 700),
        source: fromWeb ? "general" : "catalogue",
        cars: rows.slice(0, 3).map((c: any) => ({ slug: c.slug, make: c.make, model: c.model, model_year: c.model_year, price_egp: c.price_egp })),
        matched: total,
        model: MODEL,
      });
    } catch (e) {
      errs.push(String(e).slice(0, 120));
    }
  }
  return json({ answer: "", source: "error", fallback: true, detail: errs.join(" || ") }, 200);
});
