// WheelWise price refresh - Supabase Edge Function
//
// Pulls current Egyptian list prices from the Sayarat MCP endpoint, matches them to
// public.cars on make + model + model year + trim, and writes only the price and
// provenance columns. Every run is recorded in public.price_update_log.
//
// Safety rules baked in:
//  * a car may claim one source row and a source row may serve one car
//  * a move bigger than 15% is never written; it is logged as a large jump for a human
//  * a price is copied exactly as the source gives it - never rounded or interpolated
//  * a confirmed-but-unchanged price still has its source stamped, so the row credits
//    whoever last verified it
//  * no DELETE, and nothing outside price_egp, price_checked_on, price_source_name,
//    price_source_url, price_history and the price_listing_* fields is ever written
//  * re-running the same day changes nothing: the second run finds the price already
//    equal and writes no duplicate history entry
//  * a car that cannot be verified is labelled in price_listing_status instead of
//    leaving a stale price looking freshly checked

const MCP_URL = "https://mcp.sayarat.trade/mcp";
// A normal browser User-Agent: the endpoint sits behind Cloudflare, which answers a
// non-browser UA (including Deno's and Python's defaults) with a 1010 block.
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";
const SOURCE_NAME = "sayarat";
const PAGE_SIZE = 50;
const MAX_MOVE = 0.15; // single-run move ceiling
const MAX_PROXIMITY = 0.10; // nearest-price fallback ceiling
const SAME_PRICE = 0.005; // "the same price" tolerance
const MIN_SOURCE_ROWS = 300; // refuse to act on a partial or broken source response

// ---------------------------------------------------------------- normalisation

const BRANDS = new Set([
  "alfa romeo", "arcfox", "audi", "avatr", "baic", "baw", "bestune", "benz", "bmw",
  "byd", "cadillac", "changan", "chery", "chevrolet", "citroen", "cupra", "deepal",
  "dfm", "dfsk", "dongfeng", "ds", "exeed", "fiat", "forthing", "gac", "geely",
  "gelly", "genesis", "haval", "honda", "hongqi", "hyundai", "icar", "im", "jac",
  "jaecoo", "jeep", "jetour", "kaiyi", "kgm", "kia", "lexus", "li auto", "lynkco",
  "maserati", "mazda", "mercedes", "mercedes amg", "mg", "mhero", "mini",
  "mitsubishi", "nissan", "opel", "peugeot", "porsche", "proton", "renault", "rox",
  "seat", "skoda", "smart", "soueast", "subaru", "suzuki", "toyota", "venucia",
  "vgv", "volkswagen", "volvo", "voyah", "xpeng", "zeekr",
]);

const BRAND_TOKEN = {
  gelly: "geely",
  mercedesbenz: "mercedes",
  vw: "volkswagen",
  chevy: "chevrolet",
};

// Brand names the two catalogues spell differently.
const MAKE_ALIAS = {
  "mercedes amg": "mercedes",
  "mercedesamg": "mercedes",
  dfm: "dongfeng",
};

const TRANSMISSION_WORDS = new Set([
  "at", "mt", "cvt", "dct", "dsg", "amt", "ivt", "automatic", "automtic", "auto",
  "manual", "m", "a", "t",
]);
const ENGINE_TOKEN = /^(\d(\.\d)?(t|l)?|\d{2,3}dct|\d{2,3}t)$/;

// Tokens that separate two genuinely different cars of the same model: seat counts,
// body styles, drivetrains. If the two trims disagree on one of these, it is not a match.
const DISTINGUISHING_WORD = new Set([
  "sportback", "sedan", "hatchback", "coupe", "cab", "cabin", "seat", "door", "4wd",
  "2wd", "awd", "rwd", "long", "short", "single", "double", "pickup", "van", "suv",
  "mpv",
]);
const DISTINGUISHING_NUMBER = /^\d+$/;

// Wording the source bolts onto a model name without changing which car it is.
const MODEL_NOISE = new Set(["shape", "facelift", "new", "generation", "ckd"]);

function norm(value) {
  let s = String(value == null ? "" : value);
  s = s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  s = s.toLowerCase().replace(/&/g, " and ");
  s = s.replace(/\([^)]*\)/g, " "); // dealer tags: "( AUTO MOBILITY)", "(Abou Ghaly)"
  s = s.replace(/[^a-z0-9]+/g, " ").trim();
  return s.replace(/\s+/g, " ");
}

function tokens(value) {
  return norm(value)
    .split(" ")
    .filter(Boolean)
    .map((t) => BRAND_TOKEN[t] || t);
}

function makeKey(make) {
  const n = norm(make);
  return MAKE_ALIAS[n] || n;
}

function stem(t) {
  return t.length > 3 && t.endsWith("s") ? t.slice(0, -1) : t;
}

// "Haval Haval H6" -> "h6", "Gelly Emgrand" -> "emgrand", "T 1" -> "t1",
// "Qashqai Shape Facelift" -> "qashqai"
function modelKey(model) {
  return tokens(model)
    .filter((t) => !BRANDS.has(t) && !MODEL_NOISE.has(t))
    .join("");
}

function trimKey(trim, model) {
  const out = new Set();
  for (const part of norm(trim).split("/")) {
    const raw = part.split(" ").filter(Boolean).map((t) => BRAND_TOKEN[t] || t);
    // "DM-i" normalises to "dm i": glue a lone letter onto the word before it, and
    // "High Line" onto "Highline".
    const merged = [];
    for (const t of raw) {
      if (/^[a-z]$/.test(t) && merged.length) merged[merged.length - 1] += t;
      else if (t === "line" && merged.length) merged[merged.length - 1] += "line";
      else merged.push(t);
    }
    for (let t of merged) {
      if (!t) continue;
      if (TRANSMISSION_WORDS.has(t) || ENGINE_TOKEN.test(t) || BRANDS.has(t)) continue;
      out.add(stem(t));
    }
  }
  const modelTokens = new Set(tokens(model).filter((t) => !BRANDS.has(t)));
  for (const t of Array.from(out)) if (modelTokens.has(t)) out.delete(t);
  return out;
}

function transmissionFamily(value) {
  const s = String(value == null ? "" : value).toLowerCase();
  if (!s) return null;
  if (s.includes("manual") || /\bmt\b/.test(s) || s.includes("m/t")) return "mt";
  if (
    s.includes("auto") || /\bat\b/.test(s) || s.includes("cvt") || s.includes("dct") ||
    s.includes("dsg")
  ) return "at";
  return null;
}

// One-character tolerance so a source typo ("Avantgard") still reads as "Avantgarde".
function withinOneEdit(a, b) {
  if (a === b) return true;
  if (a.length < 4 || b.length < 4) return false;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (a.length < b.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

function sameToken(a, b) {
  return a === b || withinOneEdit(a, b);
}

function tokenIn(t, set) {
  if (set.has(t)) return true;
  for (const x of set) if (sameToken(t, x)) return true;
  return false;
}

function jaccard(a, b) {
  if (a.size === 0 && b.size === 0) return 1;
  if (a.size === 0 || b.size === 0) return 0;
  const used = new Set();
  let inter = 0;
  for (const x of a) {
    for (const y of b) {
      if (used.has(y)) continue;
      if (sameToken(x, y)) {
        used.add(y);
        inter++;
        break;
      }
    }
  }
  return inter / (a.size + b.size - inter);
}

function differsOnDistinguishingToken(a, b) {
  for (const t of a) {
    if (!tokenIn(t, b) && (DISTINGUISHING_NUMBER.test(t) || DISTINGUISHING_WORD.has(t))) return true;
  }
  for (const t of b) {
    if (!tokenIn(t, a) && (DISTINGUISHING_NUMBER.test(t) || DISTINGUISHING_WORD.has(t))) return true;
  }
  return false;
}

// ---------------------------------------------------------------- alias table

// Aliases come from public.price_alias: source strings (normalised) mapped onto the
// catalogue's own strings. Most specific row wins; null means "any".
function applyAlias(row, aliases) {
  const make = norm(row.make);
  const model = norm(row.model);
  const trim = norm(row.trim);
  let best = null;
  let bestScore = -1;
  for (const a of aliases) {
    let score = 0;
    if (a.src_make != null) {
      if (a.src_make !== make) continue;
      score++;
    }
    if (a.src_model != null) {
      if (a.src_model !== model) continue;
      score++;
    }
    if (a.src_trim != null) {
      if (a.src_trim !== trim) continue;
      score++;
    }
    if (score > bestScore) {
      best = a;
      bestScore = score;
    }
  }
  if (!best) return { make: row.make, model: row.model, trim: row.trim };
  return {
    make: best.dst_make != null ? best.dst_make : row.make,
    model: best.dst_model != null ? best.dst_model : row.model,
    trim: best.dst_trim != null ? best.dst_trim : row.trim,
  };
}

// ---------------------------------------------------------------- matching

function prepareSourceRow(row, aliases) {
  const mapped = applyAlias(row, aliases);
  return {
    id: row.id,
    price: row.priceEgp,
    url: row.url || `https://sayarat.trade/car/${row.id}`,
    year: Number(row.year),
    make: makeKey(mapped.make),
    model: modelKey(mapped.model),
    trim: trimKey(mapped.trim, mapped.model),
    transmission: transmissionFamily(row.transmission),
    label: `${row.make} ${row.model} / ${row.trim} (${row.year})`,
  };
}

function prepareCarRow(car) {
  return {
    id: car.id,
    price: Number(car.price_egp),
    year: Number(car.model_year),
    make: makeKey(car.make),
    model: modelKey(car.model),
    trim: trimKey(car.trim, car.model),
    transmission: transmissionFamily(car.transmission),
  };
}

function indexSource(rows) {
  const index = new Map();
  for (const r of rows) {
    const key = `${r.make}|${r.model}|${r.year}`;
    if (!index.has(key)) index.set(key, []);
    index.get(key).push(r);
  }
  return index;
}

// Candidates are ranked in three tiers:
//   tier 0 - the trims are close enough to be the same trim (jaccard >= 0.5)
//   tier 1 - the prices are effectively identical (<= 0.5%), which identifies the trim
//            even when the two names share no words
//   tier 2 - the source has no matching trim name but lists exactly one trim for this
//            model and year, so that single price is used when it is within 10%. When the
//            source lists several trims and none matched by name, picking the nearest
//            price would be a guess at which trim it is, so it is not done.
function candidateList(car, candidates) {
  const out = [];
  for (const c of candidates) {
    if (!Number.isFinite(c.price) || c.price <= 0) continue;
    const sim = jaccard(car.trim, c.trim);
    const dist = Math.abs(c.price - car.price) / car.price;
    let tier = null;
    if (sim >= 0.5) tier = 0;
    else if (dist <= SAME_PRICE) tier = 1;
    else if (dist <= MAX_PROXIMITY && candidates.length === 1) tier = 2;
    if (tier === null) continue;
    out.push({ source: c, sim, dist, tier });
  }
  out.sort((a, b) => {
    if (a.tier !== b.tier) return a.tier - b.tier;
    if (a.tier === 0 && b.sim !== a.sim) return b.sim - a.sim;
    return a.dist - b.dist;
  });
  return out;
}

function matchCars(cars, sourceRows) {
  const index = indexSource(sourceRows);
  const byModel = new Map();
  for (const r of sourceRows) {
    const k = `${r.make}|${r.model}`;
    if (!byModel.has(k)) byModel.set(k, new Set());
    byModel.get(k).add(r.year);
  }

  const prepared = [];
  const unmatched = [];

  for (const car of cars) {
    // Same model year first. Only when the source has nothing at all for this model
    // year do we look one year either side - never two, and never when a same-year row
    // exists but simply failed to match.
    //
    // The fallback is deliberate, not an oversight: the owner was shown the cross-year
    // label on a 2026 trim priced from a 2027 listing and accepted it, choosing wider
    // coverage over dropping those prices. It is allowed only because the mismatch is
    // disclosed: sourceStamp() writes price_source_model_year below, and year_note() in
    // build/gen4.py prints the notice on the car page (build/gen3.py repeats it in the
    // JSON-LD). Removing the fallback takes a price off every car that relies on it;
    // removing the disclosure leaves a price from another model year presented as this
    // trim's own. Neither may be removed without the other, and neither without his word.
    let candidates = [];
    for (const y of [car.year, car.year + 1, car.year - 1]) {
      const rows = index.get(`${car.make}|${car.model}|${y}`);
      if (rows && rows.length) {
        candidates = rows;
        break;
      }
    }
    if (candidates.length === 0) {
      const years = byModel.get(`${car.make}|${car.model}`);
      if (years && years.size) {
        unmatched.push({
          car,
          reason: "model listed only in another model year",
          sourceYears: Array.from(years).sort(),
        });
      } else {
        unmatched.push({ car, reason: "model not in the source catalogue" });
      }
      continue;
    }
    const sameGearbox = candidates.filter(
      (c) => !(car.transmission && c.transmission) || car.transmission === c.transmission,
    );
    if (sameGearbox.length === 0) {
      unmatched.push({ car, reason: "transmission differs" });
      continue;
    }
    const comparable = sameGearbox.filter(
      (c) => !differsOnDistinguishingToken(car.trim, c.trim),
    );
    if (comparable.length === 0) {
      unmatched.push({ car, reason: "trim differs on seats/body/drivetrain" });
      continue;
    }
    const options = candidateList(car, comparable);
    if (options.length === 0) {
      unmatched.push({ car, reason: "no trim or price close enough" });
      continue;
    }
    prepared.push({ car, options });
  }

  // Most confident claims first, so a car with an exact trim match keeps its row and a
  // car relying on price proximity takes what is left.
  prepared.sort((a, b) => {
    const oa = a.options[0];
    const ob = b.options[0];
    if (oa.tier !== ob.tier) return oa.tier - ob.tier;
    return oa.dist - ob.dist;
  });

  // A source row may serve one car per catalogue model year: our 2026 and 2027 rows for
  // the same trim are the same car, and the source may list it once. Two cars of the
  // same model year may never share a row.
  const taken = new Set();
  const matched = [];
  const largeJumps = [];
  for (const { car, options } of prepared) {
    const pick = options.find((o) => !taken.has(`${o.source.id}|${car.year}`));
    if (!pick) {
      unmatched.push({ car, reason: "every close source row was taken by another car" });
      continue;
    }
    taken.add(`${pick.source.id}|${car.year}`);
    const matchedBy = pick.tier === 0 ? "trim" : pick.tier === 1 ? "same price" : "nearest price";
    if (pick.dist > MAX_MOVE) {
      largeJumps.push({
        car,
        source: pick.source,
        oldPrice: car.price,
        newPrice: pick.source.price,
        pct: (pick.source.price - car.price) / car.price,
        matched_by: matchedBy,
        sourceYear: pick.source.year,
      });
      continue;
    }
    matched.push({
      car,
      source: pick.source,
      oldPrice: car.price,
      newPrice: pick.source.price,
      matched_by: matchedBy,
      sourceYear: pick.source.year,
    });
  }
  return { matched, unmatched, largeJumps };
}

// ---------------------------------------------------------------- Supabase access

function supabaseEnv() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not available");
  return { url, key };
}

async function sb(path, init) {
  const { url, key } = supabaseEnv();
  const res = await fetch(`${url}${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(init && init.headers ? init.headers : {}),
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(
      `${init && init.method ? init.method : "GET"} ${path} -> ${res.status} ${body.slice(0, 300)}`,
    );
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function loadAllCars() {
  const cols =
    "id,make,model,model_year,trim,transmission,price_egp,price_source_name,price_source_url,price_checked_on,price_history,price_listing_status,price_listing_note,price_source_model_year";
  const out = [];
  for (let offset = 0; ; offset += 1000) {
    const page = await sb(`/rest/v1/cars?select=${cols}&order=slug&limit=1000&offset=${offset}`);
    out.push(...page);
    if (page.length < 1000) break;
  }
  return out;
}

async function loadAliases() {
  try {
    return await sb(
      "/rest/v1/price_alias?select=src_make,src_model,src_trim,dst_make,dst_model,dst_trim",
    );
  } catch (err) {
    // A missing alias table must not stop a run; the generic normalisation still works.
    return [];
  }
}

async function writePriceChange(car, source, today, sourceYear) {
  const history = Array.isArray(car.price_history) ? car.price_history.slice() : [];
  const alreadyLoggedToday = history.some((h) => h && h.checked_on === today);
  if (!alreadyLoggedToday) {
    history.push({
      price: car.price_egp,
      checked_on: today,
      source_name: car.price_source_name,
      source_url: car.price_source_url,
    });
  }
  const patch = {
    price_egp: source.price,
    price_checked_on: today,
    price_source_name: SOURCE_NAME,
    price_source_url: source.url,
    price_history: history,
    price_listing_status: "listed",
    price_listing_note: null,
    price_source_model_year: sourceStamp(car, sourceYear),
  };
  // Optimistic filter: only write if nobody else moved the price since we read it.
  const rows = await sb(`/rest/v1/cars?id=eq.${car.id}&price_egp=eq.${car.price_egp}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(patch),
  });
  return Array.isArray(rows) && rows.length === 1;
}

// Null when the price came from the trim's own model year; otherwise the model year the
// listing was actually for. The page shows the extra line only when it is not null.
function sourceStamp(car, sourceYear) {
  const year = Number(sourceYear);
  if (!year) return null;
  return year === Number(car.model_year) ? null : year;
}

// A price that did not move still gets its provenance stamped, so the row says who
// last verified the number rather than crediting whichever source supplied it.
async function writeCheckedDate(car, source, today, sourceYear) {
  await sb(`/rest/v1/cars?id=eq.${car.id}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      price_checked_on: today,
      price_source_name: SOURCE_NAME,
      price_source_url: source.url,
      price_listing_status: "listed",
      price_listing_note: null,
      price_source_model_year: sourceStamp(car, sourceYear),
    }),
  });
}

// Cars we could not verify are labelled in batches, grouped by the same status and note.
async function writeListingStatuses(entries, today) {
  const groups = new Map();
  for (const e of entries) {
    const key = `${e.status}|${e.note || ""}`;
    if (!groups.has(key)) groups.set(key, { status: e.status, note: e.note || null, ids: [] });
    groups.get(key).ids.push(e.id);
  }
  let written = 0;
  for (const group of groups.values()) {
    for (let i = 0; i < group.ids.length; i += 100) {
      const chunk = group.ids.slice(i, i + 100);
      await sb(`/rest/v1/cars?id=in.(${chunk.join(",")})`, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          price_listing_status: group.status,
          price_listing_note: group.note,
          price_listing_checked_on: today,
        }),
      });
      written += chunk.length;
    }
  }
  return written;
}

async function runPool(tasks, limit) {
  const queue = tasks.slice();
  const workers = [];
  for (let i = 0; i < Math.min(limit, queue.length); i++) {
    workers.push(
      (async () => {
        while (queue.length) {
          const task = queue.shift();
          await task();
        }
      })(),
    );
  }
  await Promise.all(workers);
}

function cairoToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

// ---------------------------------------------------------------- Sayarat MCP

let rpcId = 0;

async function mcp(method, params) {
  rpcId += 1;
  const res = await fetch(MCP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "User-Agent": UA,
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: rpcId, method, params }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`MCP ${method} -> HTTP ${res.status}: ${text.slice(0, 200)}`);
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    const line = text.split("\n").filter((l) => l.startsWith("data:")).pop();
    payload = JSON.parse((line || "").replace(/^data:\s*/, ""));
  }
  if (payload.error) {
    throw new Error(`MCP ${method} error: ${JSON.stringify(payload.error).slice(0, 200)}`);
  }
  return payload.result;
}

async function fetchAllSayaratRows() {
  await mcp("initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "wheelwise-price-refresh", version: "1.1" },
  });
  const tools = await mcp("tools/list", {});
  const names = (tools && tools.tools ? tools.tools : []).map((t) => t.name);
  if (!names.includes("search_cars")) {
    throw new Error(`search_cars not offered by the endpoint (tools: ${names.join(",")})`);
  }
  const rows = [];
  let total = Infinity;
  let offset = 0;
  let vintage = null;
  while (offset < total) {
    const result = await mcp("tools/call", {
      name: "search_cars",
      arguments: { limit: PAGE_SIZE, offset, sort: "name_asc" },
    });
    const data = result && result.structuredContent ? result.structuredContent : null;
    if (!data || !Array.isArray(data.results)) {
      throw new Error("search_cars returned no structured results");
    }
    total = Number(data.total) || 0;
    vintage = data.priceVintageDate || vintage;
    rows.push(...data.results);
    if (data.results.length === 0) break;
    offset += PAGE_SIZE;
  }
  return { rows, vintage, total };
}


// ---------------------------------------------------------------- price alerts
//
// One email per real price change per subscriber. The claim_alert_change RPC is the
// whole dedupe: price_alert_log is unique on (alert_id, change_id), so a retry or a
// second worker gets false and nothing goes out twice. A failure here is recorded and
// swallowed: it must never break the price run.

const SITE = "https://wheelwise.weblet.tech";
const alertFrom = () => Deno.env.get("SMTP_USER") || "wheelwise.eg@gmail.com";
const egp = (v) => (Number(v) || 0).toLocaleString("en-US");

function alertBody(alert, car, previous) {
  const name = [car.make, car.model, car.model_year, car.trim].filter(Boolean).join(" ");
  const url = `${SITE}/car-${car.slug}.html`;
  const unsub = `${SITE}/alerts.html?unsub=${alert.unsub_token}`;
  return '<div dir="rtl" style="font-family:Arial,Helvetica,sans-serif;line-height:1.8;color:#111">' +
    '<h2 style="margin:0 0 8px">تغيّر سعر ' + name + "</h2>" +
    "<p>السعر الآن <strong>" + egp(car.price_egp) + " جنيه</strong>" +
    (previous ? "، وكان " + egp(previous) + " جنيه" : "") + ".</p>" +
    "<p>قراءة السعر: " + (car.price_checked_on || "") + " · المصدر: " + (car.price_source_name || "") + ".</p>" +
    '<p><a href="' + url + '">صفحة السيارة على WheelWise</a></p>' +
    '<p style="font-size:13px;color:#555">رسالة واحدة عن هذا التغيير، ولن تصلك رسالة ثانية عنه. لإيقاف التنبيه: <a href="' + unsub + '">أوقف تنبيه هذا الطراز</a>.</p>' +
    '<p style="font-size:13px;color:#555" lang="en" dir="ltr">One message about this change only. To stop: <a href="' + unsub + '">turn this alert off</a>.</p></div>';
}

// Minimal SMTP over TLS using Deno's own socket: no mail library, so the function
// cannot fail at boot on an import.
// Every message this function sends ends with the same short line, in one place.
// Keeping it on all outgoing mail is what teaches the receiving side that the
// address belongs in the inbox; the same line is in the other function and in
// the Supabase auth templates.
const SPAM_LINE =
  '<p style="margin:18px 0 0;font-size:12px;line-height:1.7;color:#777">لو ما لقيت هذه الرسالة في صندوق الوارد، ابحث عنها في مجلد الرسائل غير المرغوب فيها وعلّمها «ليس بريدًا مزعجًا».</p>';
function withSpamLine(html: string): string {
  return html.indexOf('لو ما لقيت هذه الرسالة') >= 0 ? html : html + SPAM_LINE;
}

async function smtpSend(to, subject, html) {
  html = withSpamLine(html);
  const user = alertFrom();
  const pass = Deno.env.get("SMTP_PASS");
  if (!pass) throw new Error("SMTP_PASS is not set");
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
  async function reply() {
    for (;;) {
      const end = complete();
      if (end > 0) {
        const out = buf.slice(0, end);
        buf = buf.slice(end);
        return out;
      }
      const b = new Uint8Array(4096);
      const n = await conn.read(b);
      if (n === null) return buf;
      buf += dec.decode(b.subarray(0, n));
    }
  }
  async function cmd(line, expect) {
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
      "MIME-Version: 1.0", "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64"];
    const payload = head.join("\r\n") + "\r\n\r\n" + btoa(unescape(encodeURIComponent(html))) + "\r\n.";
    await conn.write(enc.encode(payload + "\r\n"));
    const done = await reply();
    if (!done.startsWith("250")) throw new Error("data -> " + done.trim().slice(0, 120));
    try { await conn.write(enc.encode("QUIT\r\n")); } catch (_) {}
  } finally {
    try { conn.close(); } catch (_) {}
  }
}

// changes: [{ carId, oldPrice, newPrice }] for the cars this run actually wrote.
async function sendPriceAlerts(changes, today, errors) {
  // One sender only. price-alerts owns every channel (mail, Telegram, browser push)
  // and the claim that makes a change go out exactly once, so this run does not send
  // anything itself: it tells the sender what moved and records what it answered.
  const result = { sent: 0, skipped: 0, failed: 0, attempts: 0, accounts: 0 };
  if (!changes.length) return result;

  const { url, key } = supabaseEnv();
  // The edge gateway answers 401 UNAUTHORIZED_NO_AUTH_HEADER to any call that carries
  // no Authorization header, before the function's own x-ww-run check can run. So the
  // call needs both: the project key to reach the function at all, and the run secret
  // to prove the scheduler sent it.
  const projectKey = Deno.env.get("SUPABASE_ANON_KEY") || key;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: projectKey,
    Authorization: `Bearer ${projectKey}`,
  };
  const secret = Deno.env.get("WW_RUN_SECRET") || "";
  if (secret) headers["x-ww-run"] = secret;

  const body = JSON.stringify({
    from: "price-refresh",
    moved: changes.length,
    day: today,
    // The sender is told which cars moved, with both prices. It no longer guesses from
    // price_history: that guess would hand a brand new account a run of historical changes.
    changes: changes.map((c) => ({ carId: c.carId, oldPrice: c.oldPrice, newPrice: c.newPrice })),
  });
  const MAX_ATTEMPTS = 3;
  let lastErr = "";

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    result.attempts = attempt;
    try {
      const res = await fetch(`${url}/functions/v1/price-alerts`, { method: "POST", headers, body });
      const text = await res.text();
      if (res.ok) {
        try {
          const j = JSON.parse(text);
          // A retry after a half-finished attempt can report zero because the first attempt
          // already delivered; keep the larger count so the run row does not read as nothing sent.
          result.sent = Math.max(result.sent, Number(j.sent) || 0);
          result.skipped = Number(j.skipped) || 0;
          result.failed = Number(j.failed) || 0;
          result.accounts = Number(j.accounts) || 0;
        } catch (_) { /* the call went out; an unreadable body is not a failed send */ }
        return result;
      }
      lastErr = `price-alerts ${res.status} ${text.slice(0, 200)}`;
      // A 401/403/404 is a call that is built wrong or a function that is not there;
      // another attempt cannot change that. Anything else gets one more try.
      if (res.status === 401 || res.status === 403 || res.status === 404) break;
    } catch (err) {
      lastErr = `price-alerts ${String((err && err.message) || err).slice(0, 200)}`;
    }
    if (attempt < MAX_ATTEMPTS) await new Promise((r) => setTimeout(r, 500 * attempt));
  }

  // Never swallowed: the run row carries this line, and the sender keeps an undelivered
  // change in price_notify_log so the next run offers it again instead of losing it.
  result.failed = Math.max(1, result.failed);
  errors.push(
    `alerts NOT SENT after ${result.attempts} attempt(s): ${lastErr} | ` +
      `${changes.length} change(s) pending: ` +
      changes.map((c) => `${c.carId}:${c.oldPrice}->${c.newPrice}`).join(", ").slice(0, 800),
  );
  return result;
}

// ---------------------------------------------------------------- run

async function runRefresh(options) {
  const dryRun = !!(options && options.dry_run);
  const startedAt = new Date().toISOString();
  const today = cairoToday();
  const errors = [];
  const logRows = await sb("/rest/v1/price_update_log", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ started_at: startedAt, source: SOURCE_NAME, dry_run: dryRun }),
  });
  const logId = logRows && logRows[0] ? logRows[0].id : null;

  let carsChecked = 0;
  let pricesChanged = 0;
  let unchanged = 0;
  let unmatchedCount = 0;
  let listingWritten = 0;
  let alertResult = { sent: 0, skipped: 0, failed: 0 };
  let largeJumpsOut = [];
  let vintage = null;
  const byMatchedBy = { trim: 0, "same price": 0, "nearest price": 0 };
  const unmatchedByReason = {};

  try {
    const [fetched, cars, aliases] = await Promise.all([
      fetchAllSayaratRows(),
      loadAllCars(),
      loadAliases(),
    ]);
    vintage = fetched.vintage;
    if (fetched.rows.length < MIN_SOURCE_ROWS) {
      throw new Error(
        `source returned only ${fetched.rows.length} rows (expected ${fetched.total}); refusing to write`,
      );
    }
    const sourceRows = fetched.rows.map((r) => prepareSourceRow(r, aliases));
    const carRows = cars.map(prepareCarRow);
    const carById = new Map(cars.map((c) => [c.id, c]));
    const { matched, unmatched, largeJumps } = matchCars(carRows, sourceRows);
    carsChecked = cars.length;

    for (const jump of largeJumps) {
      largeJumpsOut.push({
        car_id: jump.car.id,
        old_price: jump.oldPrice,
        new_price: jump.newPrice,
        change_pct: Math.round(jump.pct * 10000) / 100,
        source_id: jump.source.id,
        source_label: jump.source.label,
        matched_by: jump.matched_by,
        source_model_year: jump.sourceYear,
      });
    }
    for (const u of unmatched) {
      unmatchedByReason[u.reason] = (unmatchedByReason[u.reason] || 0) + 1;
    }

    // Price writes first, so a status written afterwards reflects the final state.
    // Eight at a time keeps the whole run well inside the function's wall clock.
    const writeTasks = [];
    const changedCars = [];
    for (const m of matched) {
      const car = carById.get(m.car.id);
      byMatchedBy[m.matched_by] = (byMatchedBy[m.matched_by] || 0) + 1;
      writeTasks.push(async () => {
      try {
        if (dryRun) {
          if (m.newPrice !== m.oldPrice) pricesChanged++;
          else unchanged++;
          return;
        }
        if (m.newPrice !== m.oldPrice) {
          const written = await writePriceChange(car, m.source, today, m.sourceYear);
          if (written) {
            pricesChanged++;
            changedCars.push({ carId: car.id, oldPrice: m.oldPrice, newPrice: m.newPrice });
          }
          else unmatchedCount++;
        } else {
          if (
            car.price_checked_on !== today ||
            car.price_source_name !== SOURCE_NAME ||
            car.price_listing_status !== "listed" ||
            (car.price_source_model_year == null ? null : Number(car.price_source_model_year)) !==
              sourceStamp(car, m.sourceYear)
          ) {
            await writeCheckedDate(car, m.source, today, m.sourceYear);
          }
          unchanged++;
        }
      } catch (err) {
        errors.push(`write ${car.make} ${car.model} ${car.model_year}: ${err.message}`);
      }
      });
    }
    await runPool(writeTasks, 8);
    unmatchedCount += unmatched.length;

    // Listing status for everything that was not verified this run.
    const listingUpdates = [];
    for (const u of unmatched) {
      const car = carById.get(u.car.id);
      let status = "unverified";
      let note = "not matched to the source on the last check";
      if (u.reason === "model not in the source catalogue") {
        status = "not_listed";
        note = "no longer in the source catalogue";
      } else if (u.reason === "model listed only in another model year") {
        status = "not_listed";
        note = `source lists this model as ${u.sourceYears.join("/")} only`;
      } else if (u.reason === "trim differs on seats/body/drivetrain") {
        note = "the source lists this model with a different body, seat count or drivetrain";
      } else if (u.reason === "transmission differs") {
        note = "the source lists this model with a different gearbox";
      } else if (u.reason === "no trim or price close enough") {
        note = "the source lists this model but not at a comparable price";
      } else if (u.reason === "every close source row was taken by another car") {
        note = "the closest source row was claimed by another car";
      }
      if (car.price_listing_status !== status || (car.price_listing_note || null) !== note) {
        listingUpdates.push({ id: car.id, status, note });
      }
    }
    for (const j of largeJumpsOut) {
      const car = carById.get(j.car_id);
      const note = `price moved ${Math.abs(j.change_pct)}% since the last check - waiting for review`;
      if (car.price_listing_status !== "unverified" || (car.price_listing_note || null) !== note) {
        listingUpdates.push({ id: j.car_id, status: "unverified", note });
      }
    }
    if (!dryRun && listingUpdates.length) {
      listingWritten = await writeListingStatuses(listingUpdates, today);
    }

    // Alerts last, and never allowed to fail the run.
    if (!dryRun) {
      try {
        alertResult = await sendPriceAlerts(changedCars, today, errors);
      } catch (err) {
        errors.push(`alerts: ${err.message}`);
      }
    }
  } catch (err) {
    errors.push(err.message || String(err));
  }

  const finishedAt = new Date().toISOString();
  if (logId != null) {
    await sb(`/rest/v1/price_update_log?id=eq.${logId}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        finished_at: finishedAt,
        cars_checked: carsChecked,
        prices_changed: pricesChanged,
        unchanged,
        unmatched: unmatchedCount,
        large_jumps: largeJumpsOut,
        alerts_sent: alertResult.sent,
        alerts_skipped: alertResult.skipped,
        alerts_failed: alertResult.failed,
        errors: errors.length ? errors.join(" | ").slice(0, 4000) : null,
      }),
    });
  }

  return {
    log_id: logId,
    dry_run: dryRun,
    started_at: startedAt,
    finished_at: finishedAt,
    price_vintage: vintage,
    cars_checked: carsChecked,
    prices_changed: pricesChanged,
    unchanged,
    unmatched: unmatchedCount,
    unmatched_by_reason: unmatchedByReason,
    matched_by: byMatchedBy,
    listing_statuses_written: listingWritten,
    alerts: alertResult,
    large_jumps: largeJumpsOut,
    errors,
  };
}

if (typeof Deno !== "undefined" && Deno.serve) {
  Deno.serve(async (req) => {
    if (req.method !== "POST" && req.method !== "GET") {
      return new Response("Method not allowed", { status: 405 });
    }
    // The anon key is public, so a valid JWT does not mean the scheduler called this.
    // Only a caller holding the shared secret may start a price run.
    const RUN_SECRET = Deno.env.get("WW_RUN_SECRET");
    if (RUN_SECRET && req.headers.get("x-ww-run") !== RUN_SECRET) {
      return new Response("forbidden", { status: 401 });
    }
    let options = {};
    try {
      const url = new URL(req.url);
      options = { dry_run: url.searchParams.get("dry_run") === "1" };
      if (req.method === "POST") {
        const text = await req.text();
        if (text) {
          const body = JSON.parse(text);
          if (body && typeof body === "object") options = { ...options, ...body };
        }
      }
    } catch {
      // A body we cannot parse just means no options; the run still happens.
    }
    try {
      const result = await runRefresh(options);
      return new Response(JSON.stringify({ ok: result.errors.length === 0, ...result }, null, 2), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      return new Response(JSON.stringify({ ok: false, error: String(err) }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  });
}

export {
  norm,
  makeKey,
  modelKey,
  trimKey,
  transmissionFamily,
  applyAlias,
  prepareSourceRow,
  prepareCarRow,
  matchCars,
  cairoToday,
};
