// WheelWise – shared behaviour: theme, database access, quiz scoring.
(function () {
    "use strict";

    /* ---------- theme (persisted in localStorage, applied before paint) ---------- */

    var THEME_KEY = "ww-theme";

    function currentTheme() {
        return document.documentElement.getAttribute("data-theme") || "dark";
    }

    function syncThemeButtons() {
        var dark = currentTheme() === "dark";
        var buttons = document.querySelectorAll("[data-theme-toggle]");
        for (var i = 0; i < buttons.length; i++) {
            buttons[i].textContent = dark ? "\u263E" : "\u2600";
            buttons[i].setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
        }
    }

    function toggleTheme() {
        var next = currentTheme() === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        try { localStorage.setItem(THEME_KEY, next); } catch (e) { }
        syncThemeButtons();
    }

    document.addEventListener("DOMContentLoaded", function () {
        syncThemeButtons();
        var buttons = document.querySelectorAll("[data-theme-toggle]");
        for (var i = 0; i < buttons.length; i++) {
            buttons[i].addEventListener("click", function (event) {
                event.preventDefault();
                toggleTheme();
            });
        }
    });

    /* ---------- database ---------- */

    var client = null;

    function db() {
        if (!client) {
            if (!window.supabase || !window.supabase.createClient) {
                throw new Error("Supabase library failed to load.");
            }
            client = window.supabase.createClient(
                window.WW_CONFIG.supabaseUrl,
                window.WW_CONFIG.supabaseAnonKey
            );
        }
        return client;
    }

    function fetchCars() {
        return db()
            .from("cars")
            .select("*")
            .order("price_egp", { ascending: true })
            .then(function (res) {
                if (res.error) throw new Error(res.error.message);
                return res.data || [];
            });
    }

    function fetchCar(slug) {
        return db()
            .from("cars")
            .select("*")
            .eq("slug", slug)
            .limit(1)
            .then(function (res) {
                if (res.error) throw new Error(res.error.message);
                return (res.data && res.data[0]) || null;
            });
    }

    function saveQuizResult(answers, ranked) {
        var scores = ranked.map(function (row) {
            return { slug: row.car.slug, score: Math.round(row.score * 10) / 10 };
        });
        return db()
            .from("quiz_results")
            .insert({
                answers: answers,
                top_car_slug: ranked.length ? ranked[0].car.slug : null,
                scores: scores
            })
            .then(function (res) {
                // A failed insert must not break the user's result page.
                if (res.error) console.warn("quiz_results insert failed:", res.error.message);
                return !res.error;
            });
    }

    /* ---------- formatting ---------- */

    var PRICE_NOTE = "دليل أسعار contactcars — ديسمبر 2026";

    function formatEGP(value) {
        if (value === null || value === undefined) return "—";
        return Number(value).toLocaleString("en-US") + " EGP";
    }

    function formatDate(iso) {
        if (!iso) return "";
        var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        var parts = String(iso).slice(0, 10).split("-");
        if (parts.length !== 3) return iso;
        return Number(parts[2]) + " " + months[Number(parts[1]) - 1] + " " + parts[0];
    }

    function title(car) {
        return car.make + " " + car.model + " " + car.model_year + (car.trim ? " " + car.trim : "");
    }

    function shortTitle(car) {
        return car.make + " " + car.model + " " + car.model_year;
    }

    function escapeHtml(value) {
        return String(value === null || value === undefined ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    /* ---------- quiz scoring ---------- */

    var BAND_ORDER = ["economy", "mid", "premium", "luxury"];

    var QUESTION_TEXT = {
        q1: "Budget",
        q2: "Car type",
        q3: "Fuel",
        q4: "New or used",
        q5: "Brand style",
        q6: "Main use",
        q7: "Space",
        q8: "Transmission",
        q9: "Colour",
        q10: "Tech features"
    };

    function bandLabel(band) {
        return { economy: "economy", mid: "mid-range", premium: "premium", luxury: "luxury" }[band] || band;
    }

    function scoreCars(cars, answers) {
        var colourDataExists = cars.some(function (car) {
            return car.colour_options && car.colour_options.length;
        });

        var ranked = cars.map(function (car) {
            var score = 0;
            var max = 0;
            var reasons = [];
            var caveats = [];

            function award(points, possible, reason, caveat) {
                max += possible;
                score += points;
                if (points > 0 && reason) reasons.push(reason);
                if (caveat && points < possible) caveats.push(caveat);
            }

            /* q1 – budget */
            (function () {
                var answer = answers.q1;
                var possible = 30;
                var points = 0;
                if (answer === "high") {
                    if (car.budget_band === "premium" || car.budget_band === "luxury") points = 30;
                    else if (car.budget_band === "mid") points = 12;
                } else {
                    var wanted = answer === "low" ? "economy" : answer === "medium" ? "mid" : null;
                    var distance = Math.abs(BAND_ORDER.indexOf(car.budget_band) - BAND_ORDER.indexOf(wanted));
                    points = distance === 0 ? 30 : distance === 1 ? 14 : 0;
                }
                var reason = points === 30
                    ? "Price fits your " + bandLabel(car.budget_band) + " budget (" + formatEGP(car.price_egp) + ")"
                    : null;
                var carBand = BAND_ORDER.indexOf(car.budget_band);
                var wantedBand = answer === "high" ? BAND_ORDER.indexOf("premium") : BAND_ORDER.indexOf(answer === "low" ? "economy" : "mid");
                var caveat = null;
                if (points === 0) {
                    caveat = "Price sits outside the budget you picked (" + formatEGP(car.price_egp) + ")";
                } else if (points < 20) {
                    caveat = (carBand > wantedBand ? "A step above" : "A step below") +
                        " the budget you picked (" + formatEGP(car.price_egp) + ")";
                }
                award(points, possible, reason, caveat);
            })();

            /* q1b – how comfortably the price sits inside the budget you chose.
               Continuous, so two cars that both fit the band still separate. */
            (function () {
                var ranges = { low: [500000, 1200000], medium: [1200000, 2200000], high: [2200000, 8000000] };
                var r = ranges[answers.q1] || ranges.medium;
                var span = r[1] - r[0];
                var p = Number(car.price_egp);
                var points;
                if (p >= r[0] && p <= r[1]) {
                    // inside the band: the cheaper end scores higher, so equal-fitting cars separate
                    points = 4 + 4 * (1 - (p - r[0]) / span);
                } else {
                    var distance = p < r[0] ? r[0] - p : p - r[1];
                    points = Math.max(0, 3 * (1 - distance / span));
                }
                award(points, 8, points >= 7.5 ? "Sits comfortably inside your budget (" + formatEGP(car.price_egp) + ")" : null, null);
            })();

            /* q2 – body type */
            (function () {
                var answer = answers.q2;
                var possible = 15;
                var points = 0;
                if (answer === "sports") {
                    if (car.body_type === "coupe") points = 15;
                    else if (car.brand_style === "sporty") points = 8;
                } else if (car.body_type === answer) {
                    points = 15;
                } else if (car.body_type === "hatchback" && (answer === "sedan" || answer === "suv")) {
                    points = answer === "sedan" ? 6 : 4;
                }
                award(points, possible, points === 15 ? "Body style matches: " + car.body_type : null, null);
            })();

            /* q3 – fuel */
            (function () {
                var map = { gasoline: "petrol", electric: "electric", hybrid: "hybrid" };
                var answer = map[answers.q3];
                var possible = 12;
                var points = 0;
                if (car.fuel_type === answer) points = 12;
                else if (answers.q3 === "gasoline" && car.fuel_type === "hybrid") points = 7;
                else if (answers.q3 === "hybrid" && car.fuel_type === "petrol") points = 5;
                award(points, possible, points === 12 ? "Runs on " + car.fuel_type + ", as you asked" : null,
                    points === 0 ? "Fuel type is " + car.fuel_type + ", not " + answer : null);
                // A fuel answer is a hard preference: a car on the wrong fuel should not
                // out-rank a matching one just because it scores well elsewhere.
                if (answers.q3 === "electric" && car.fuel_type !== "electric") score -= 18;
                if (answers.q3 === "hybrid" && car.fuel_type === "electric") score -= 6;
            })();

            /* q4 – new or used (the catalogue is all new cars) */
            (function () {
                var possible = 5;
                var points;
                if (answers.q4 === "new") {
                    points = 5;
                } else {
                    points = car.price_egp <= 1400000 ? 5 : 2;
                }
                award(points, possible, answers.q4 === "new" ? "Brand new, as you asked" : null,
                    answers.q4 === "used" ? "Our catalogue is new cars only; this is one of the cheaper ways in" : null);
            })();

            /* q5 – brand style */
            (function () {
                var possible = 10;
                var points = 0;
                if (car.brand_style === answers.q5) points = 10;
                else if ((answers.q5 === "luxury" && car.brand_style === "sporty") ||
                    (answers.q5 === "sporty" && car.brand_style === "luxury")) points = 4;
                award(points, possible, points === 10 ? car.brand_style + " brand style, as you asked" : null, null);
            })();

            /* q6 – main use */
            (function () {
                var uses = car.use_cases || [];
                var points = uses.indexOf(answers.q6) >= 0 ? 12 : 0;
                var label = { city: "city driving", offroad: "rough roads", longdrive: "long drives" }[answers.q6] || answers.q6;
                award(points, 12, points ? "Built for " + label : null, null);
            })();

            /* q7 – space */
            (function () {
                var possible = 8;
                var points = 0;
                if (car.seats === null || car.seats === undefined) {
                    points = 0;
                } else if (answers.q7 === "yes") {
                    points = car.seats >= 5 ? 8 : 2;
                } else {
                    points = car.seats <= 4 ? 8 : 3;
                }
                award(points, possible,
                    points === 8 ? (answers.q7 === "yes" ? "Room for five" : "Compact, as you wanted") : null,
                    (car.seats === null || car.seats === undefined) ? "Seat count is not published for this model" : null);
            })();

            /* q8 – transmission */
            (function () {
                var autos = ["automatic", "cvt", "dct", "single-speed"];
                var possible = 5;
                var points = 0;
                if (answers.q8 === "automatic" && autos.indexOf(car.transmission) >= 0) points = 5;
                award(points, possible, points ? car.transmission + " gearbox, as you asked" : null,
                    answers.q8 === "manual" ? "None of our models is sold with a manual gearbox" : null);
            })();

            /* q9 – colour (only counts when the catalogue publishes colours) */
            (function () {
                var possible = colourDataExists ? 3 : 0;
                var points = 0;
                var colours = (car.colour_options || []).map(function (c) { return String(c).toLowerCase(); });
                if (possible && answers.q9 === "any") points = 3;
                else if (possible && answers.q9 === "dark" && colours.some(function (c) { return /black|grey|gray|navy|blue|dark|brown/.test(c); })) points = 3;
                else if (possible && answers.q9 === "light" && colours.some(function (c) { return /white|silver|beige|light|grey|gray/.test(c); })) points = 3;
                award(points, possible, points && answers.q9 !== "any" ? "Comes in colours you like" : null,
                    (answers.q9 !== "any" && !colourDataExists) ? "Colour options are not published for these models, so this answer was not scored" : null);
            })();

            /* q10 – tech */
            (function () {
                var possible = 10;
                var level = car.tech_level;
                var points = 0;
                if (level !== null && level !== undefined) {
                    if (answers.q10 === "yes") points = level >= 4 ? 10 : Math.max(0, level * 2);
                    else points = level <= 2 ? 10 : Math.max(0, 10 - (level - 2) * 3);
                }
                award(points, possible, points === 10 ? "Tech level " + level + "/5 for the features you wanted" : null, null);
            })();

            return {
                car: car,
                score: score,
                max: max,
                percent: max ? Math.max(0, Math.round((score / max) * 1000) / 10) : 0,
                reasons: reasons.slice(0, 4),
                caveats: caveats.slice(0, 2)
            };
        });

        ranked.sort(function (a, b) {
            if (b.score !== a.score) return b.score - a.score;
            return a.car.price_egp - b.car.price_egp;
        });

        // The top three often match the same answers. Give each one a line that says
        // what it has that the others do not, so the reasons are not identical.
        var top = ranked.slice(0, 3);
        if (top.length > 1) {
            var minPrice = Math.min.apply(null, top.map(function (r) { return Number(r.car.price_egp); }));
            var maxPower = Math.max.apply(null, top.map(function (r) { return r.car.power_hp || 0; }));
            var maxTech = Math.max.apply(null, top.map(function (r) { return r.car.tech_level || 0; }));
            var maxSeats = Math.max.apply(null, top.map(function (r) { return r.car.seats || 0; }));
            var used = {};

            function claim(key, text) {
                if (used[key]) return null;
                used[key] = true;
                return text;
            }

            top.forEach(function (row, index) {
                var c = row.car;
                var line = null;
                if (Number(c.price_egp) === minPrice) {
                    line = claim("cheap", "Cheapest of your top three (" + formatEGP(c.price_egp) + ")");
                }
                if (!line && maxPower && c.power_hp === maxPower) {
                    line = claim("power", "Most power of your top three (" + c.power_hp + " hp)");
                }
                if (!line && maxTech && c.tech_level === maxTech) {
                    line = claim("tech", "Highest tech level of your top three (" + c.tech_level + "/5)");
                }
                if (!line && maxSeats >= 7 && c.seats === maxSeats) {
                    line = claim("seats", "Most seats of your top three (" + c.seats + ")");
                }
                if (!line && c.fuel_type === "electric") {
                    line = claim("ev", "The electric option among your top three");
                }
                if (!line && c.fuel_type === "hybrid") {
                    line = claim("hybrid", "The hybrid option among your top three");
                }
                if (!line) {
                    line = index === 0 ? "Closest overall fit to your answers" : "Close alternative to the best match";
                }
                row.reasons.push(line);
            });
        }

        return ranked;
    }

    /* ---------- misc ---------- */

    function queryParam(name) {
        var params = new URLSearchParams(window.location.search);
        return params.get(name);
    }

    function readAnswers() {
        try {
            var raw = localStorage.getItem("quizAnswers");
            if (!raw) return null;
            var parsed = JSON.parse(raw);
            for (var i = 1; i <= 10; i++) {
                if (!parsed["q" + i]) return null;
            }
            return parsed;
        } catch (e) {
            return null;
        }
    }

    window.WW = {
        db: db,
        fetchCars: fetchCars,
        fetchCar: fetchCar,
        saveQuizResult: saveQuizResult,
        scoreCars: scoreCars,
        formatEGP: formatEGP,
        formatDate: formatDate,
        title: title,
        shortTitle: shortTitle,
        escapeHtml: escapeHtml,
        queryParam: queryParam,
        readAnswers: readAnswers,
        toggleTheme: toggleTheme,
        PRICE_NOTE: PRICE_NOTE,
        QUESTION_TEXT: QUESTION_TEXT
    };
})();
