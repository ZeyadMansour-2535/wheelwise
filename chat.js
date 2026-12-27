// WheelWise – grounded assistant. Answers only from the catalogue unless a model endpoint is set.
(function () {
    "use strict";
    var W = window.WW;

    var BRAND_AR = {
        "arcfox": "أركفوكس", "audi": "أودي", "avatr": "أفتر", "baic": "بايك", "baw": "باو",
        "bmw": "بي إم دبليو", "byd": "بي واي دي", "cadillac": "كاديلاك", "changan": "تشانجان",
        "chery": "شيري", "chevrolet": "شيفروليه", "dongfeng": "دونج فينج", "exeed": "إكسيد",
        "fiat": "فيات", "forthing": "فورثينج", "gac": "جي إيه سي", "geely": "جيلي", "haval": "هافال",
        "hongqi": "هونجتشي", "hyundai": "هيونداي", "jac": "جاك", "jetour": "جيتور", "kia": "كيا",
        "mercedes": "مرسيدس", "mercedes-amg": "مرسيدس AMG", "mg": "إم جي", "mitsubishi": "ميتسوبيشي",
        "nissan": "نيسان", "opel": "أوبل", "peugeot": "بيجو", "renault": "رينو", "seat": "سيات",
        "shineray": "شينراي", "skoda": "سكودا", "soueast": "سويست", "suzuki": "سوزوكي",
        "toyota": "تويوتا", "volkswagen": "فولكس فاجن", "volvo": "فولفو"
    };

    var BODY_WORDS = {
        suv: ["suv", "sport utility", "عربية عالية", "دفع رباعي", "suvs"],
        sedan: ["sedan", "saloon", "سيدان", "صالون"],
        hatchback: ["hatchback", "هاتشباك"],
        van: ["van", "mpv", "ميني فان", "فان"],
        pickup: ["pickup", "بيك اب"],
        coupe: ["coupe", "كوبيه"]
    };
    var FUEL_WORDS = {
        electric: ["electric", "ev", "كهرباء", "كهربائية", "كهربي"],
        hybrid: ["hybrid", "هايبرد", "هجين"],
        petrol: ["petrol", "gasoline", "بنزين"],
        diesel: ["diesel", "ديزل", "سولار"]
    };
    var GB_WORDS = { automatic: ["automatic", "auto", "اوتوماتيك", "أوتوماتيك"], manual: ["manual", "مانيوال", "عادي"] };

    function norm(s) {
        return String(s || "")
            .replace(/[٠-٩]/g, function (d) { return String("٠١٢٣٤٥٦٧٨٩".indexOf(d)); })
            .toLowerCase();
    }

    function hasAny(text, words) {
        for (var i = 0; i < words.length; i++) { if (text.indexOf(words[i]) >= 0) return true; }
        return false;
    }

    function parseBudget(text) {
        var m = text.match(/(\d[\d,\.]*)\s*(million|mio|m|مليون|k|thousand|alf|الف|ألف)?/);
        if (!m) return null;
        var v = Number(m[1].replace(/,/g, ""));
        if (!isFinite(v)) return null;
        var unit = m[2] || "";
        if (/million|mio|^m$|مليون/.test(unit)) v = v * 1000000;
        else if (unit) v = v * 1000;
        else if (v < 10000) v = v * 1000; // "600" means 600k in this market
        if (v < 100000) return null;
        var under = /under|below|less than|max|cheaper|أقل من|تحت|في حدود|بحد أقصى/.test(text);
        var around = /around|about|حوالي|حدود|تقريبا|تقريبًا/.test(text);
        if (under) return { max: v };
        if (around) return { min: Math.round(v * 0.85), max: Math.round(v * 1.15) };
        return { min: Math.round(v * 0.9), max: Math.round(v * 1.1) };
    }

    function parse(q) {
        var text = norm(q);
        var p = { text: text };
        p.budget = parseBudget(text);
        if (/\b7\b|seven|سبع|٧/.test(text)) p.seats = 7;
        Object.keys(BODY_WORDS).forEach(function (k) { if (hasAny(text, BODY_WORDS[k])) p.body = k; });
        Object.keys(FUEL_WORDS).forEach(function (k) { if (hasAny(text, FUEL_WORDS[k])) p.fuel = k; });
        Object.keys(GB_WORDS).forEach(function (k) { if (hasAny(text, GB_WORDS[k])) p.gearbox = k; });
        var makes = {};
        Object.keys(BRAND_AR).forEach(function (k) {
            if (text.indexOf(k) >= 0) makes[k] = true;
            if (text.indexOf(BRAND_AR[k]) >= 0) makes[k] = true;
        });
        if (Object.keys(makes).length) p.makes = Object.keys(makes);
        var yr = text.match(/20(2\d)/);
        if (yr) p.year = 2000 + Number(yr[1]);
        return p;
    }

    function matches(car, p) {
        var price = Number(car.price_egp);
        if (p.budget) {
            if (p.budget.max && !(price <= p.budget.max)) return false;
            if (p.budget.min && !(price >= p.budget.min)) return false;
        }
        if (p.seats && Number(car.seats || 0) < p.seats) return false;
        if (p.body && car.body_type !== p.body) return false;
        if (p.fuel === "electric" && car.fuel_type !== "electric") return false;
        if (p.fuel === "hybrid" && car.fuel_type !== "hybrid") return false;
        if (p.fuel === "petrol" && car.fuel_type !== "petrol" && car.fuel_type !== "hybrid") return false;
        if (p.fuel === "diesel" && car.fuel_type !== "diesel") return false;
        if (p.gearbox === "automatic" && ["automatic", "cvt", "dct"].indexOf(car.transmission) < 0) return false;
        if (p.gearbox === "manual" && car.transmission !== "manual") return false;
        if (p.makes && p.makes.indexOf(String(car.make).toLowerCase()) < 0) return false;
        if (p.year && Number(car.model_year) !== p.year) return false;
        return true;
    }

    function localAnswer(question, cars) {
        var p = parse(question);
        var constrained = p.budget || p.seats || p.body || p.fuel || p.gearbox || p.makes || p.year;
        if (!constrained) {
            return { kind: "none", text: W.t("chat_need_detail"), cars: [] };
        }
        var hits = cars.filter(function (c) { return matches(c, p); });
        var seen = {}, models = [];
        hits.sort(function (a, b) { return (Number(a.price_egp) || 0) - (Number(b.price_egp) || 0); });
        hits.forEach(function (c) {
            var k = (c.make + " " + c.model).toLowerCase();
            if (seen[k]) return;
            seen[k] = true;
            models.push(c);
        });
        if (!models.length) {
            var relaxed = cars.filter(function (c) {
                if (p.budget && p.budget.max && Number(c.price_egp) > p.budget.max) return false;
                if (p.makes && p.makes.indexOf(String(c.make).toLowerCase()) < 0) return false;
                return true;
            }).sort(function (a, b) { return (Number(a.price_egp) || 0) - (Number(b.price_egp) || 0); });
            return { kind: "none", text: W.t("chat_no_match"), cars: relaxed.slice(0, 3), relaxed: true };
        }
        var modelsText = W.modelsWord(models.length);
        var text = models.length <= 3 ? W.t("chat_found_all", { models: modelsText }) : W.t("chat_found", { models: modelsText });
        return { kind: "catalogue", text: text, cars: models.slice(0, 3), total: models.length };
    }

    function ask(question, cars) {
        // A model endpoint, when configured, answers first and falls back to the catalogue.
        var endpoint = window.WW_CHAT_ENDPOINT || (window.WW_CONFIG && window.WW_CONFIG.chatEndpoint);
        var anonKey = window.WW_CONFIG && window.WW_CONFIG.supabaseAnonKey;
        if (endpoint) {
            return fetch(endpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + (anonKey || ""),
                    "apikey": anonKey || ""
                },
                body: JSON.stringify({ question: question, lang: W.lang() })
            }).then(function (r) {
                if (!r.ok) throw new Error("chat " + r.status);
                return r.json();
            }).then(function (data) {
                if (!data || !data.answer) throw new Error("empty answer");
                return { kind: (data.source === "general" || data.source === "web") ? "general" : "catalogue", text: data.answer, cars: (data.cars || []), remote: true };
            }).catch(function () { return localAnswer(question, cars); });
        }
        return Promise.resolve(localAnswer(question, cars));
    }

    window.WWChat = { ask: ask, parse: parse, localAnswer: localAnswer };
})();

// Binds the chat box on any page that has one.
(function () {
    "use strict";
    function esc(s) { return window.WW.escapeHtml(s); }
    function mount() {
        var form = document.getElementById("chatForm");
        if (!form || !window.WWChat) return;
        var log = document.getElementById("chatLog");
        var input = document.getElementById("chatInput");
        var cars = [];
        window.WW.fetchCars().then(function (rows) { cars = rows; }).catch(function () { });
        function bubble(html, cls) {
            var d = document.createElement("div");
            d.className = "chat-msg " + cls;
            d.innerHTML = html;
            log.appendChild(d);
            log.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
        function answer(q) {
            var W = window.WW;
            bubble(esc(q), "user");
            window.WWChat.ask(q, cars).then(function (res) {
                var tag = res.kind === "web" ? W.t("chat_from_web") : (res.kind === "general" ? W.t("chat_from_general") : W.t("chat_from_site"));
                var carsHtml = "";
                if (res.cars && res.cars.length) {
                    carsHtml = '<div class="chat-cars">' + res.cars.map(function (c) {
                        return '<div class="chat-car"><a href="car.html?slug=' + encodeURIComponent(c.slug) + '">' + esc(W.title(c)) + "</a><span class=\"p\">" + W.fmtEGP(c.price_egp) + "</span></div>";
                    }).join("") + "</div>";
                }
                bubble('<span class="chat-tag">' + esc(tag) + "</span>" + esc(res.text) + carsHtml, "bot");
            });
        }
        form.addEventListener("submit", function (e) {
            e.preventDefault();
            var q = input.value.trim();
            if (!q) return;
            input.value = "";
            answer(q);
        });
        var hints = document.getElementById("chatHints");
        if (hints) {
            hints.addEventListener("click", function (e) {
                var b = e.target.closest("button");
                if (!b) return;
                answer(b.textContent);
            });
        }
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
    else mount();
})();
