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


    // One card per model on the home grid: trims collapse to a price range and a count.
    function groupModels(cars) {
        var order = [], map = {};
        cars.forEach(function (car) {
            var key = (car.make + " " + car.model + " " + car.model_year).toLowerCase();
            if (!map[key]) {
                map[key] = { key: key, make: car.make, model: car.model, model_year: car.model_year, trims: [] };
                order.push(key);
            }
            map[key].trims.push(car);
        });
        return order.map(function (k) {
            var g = map[k];
            g.trims.sort(function (a, b) { return (num(a.price_egp) || 0) - (num(b.price_egp) || 0); });
            var prices = g.trims.map(function (t) { return num(t.price_egp); }).filter(function (v) { return v !== null; });
            g.minPrice = prices.length ? Math.min.apply(null, prices) : null;
            g.maxPrice = prices.length ? Math.max.apply(null, prices) : null;
            var official = g.trims.map(function (t) { return num(t.price_official_egp); }).filter(function (v) { return v !== null; });
            g.officialMin = official.length ? Math.min.apply(null, official) : null;
            g.officialMax = official.length ? Math.max.apply(null, official) : null;
            g.trimCount = g.trims.length;
            g.rep = g.trims.filter(function (t) { return t.image_path; })[0] || g.trims[0];
            g.body_type = firstOf(g.trims, "body_type");
            g.fuel_type = firstOf(g.trims, "fuel_type");
            g.transmission = firstOf(g.trims, "transmission");
            g.slug = g.rep.slug;
            g.image_path = g.rep.image_path;
            g.price_egp = g.minPrice;
            return g;
        });
    }

    function firstOf(rows, field) {
        for (var i = 0; i < rows.length; i++) {
            if (rows[i][field]) return rows[i][field];
        }
        return null;
    }

    function priceRange(group) {
        if (group.minPrice === null) return "Price on request";
        if (group.maxPrice === null || group.maxPrice === group.minPrice) return formatEGP(group.minPrice);
        return formatEGP(group.minPrice) + " – " + formatEGP(group.maxPrice);
    }

    // Join only the parts we actually know, so an unknown spec leaves no empty separator.
    function metaLine(parts) {
        return parts.filter(function (p) { return p !== null && p !== undefined && p !== ""; }).join(" · ");
    }


    // The official list price, shown beside the market price only when the two differ.
    function listPriceLine(group) {
        if (group.officialMin === null || group.officialMin === undefined) return null;
        if (group.officialMin === group.minPrice && (group.officialMax === null || group.officialMax === group.maxPrice)) return null;
        var text = group.officialMax && group.officialMax !== group.officialMin
            ? formatEGP(group.officialMin) + " – " + formatEGP(group.officialMax)
            : formatEGP(group.officialMin);
        return "List price " + text;
    }

    function trimCountLabel(group) {
        if (group.trimCount <= 1) return "1 trim";
        return group.trimCount + " trims";
    }

    function photo(car) {
        if (car.image_path) {
            return '<img src="' + escapeHtml(car.image_path) + '" alt="' + escapeHtml(title(car)) + '" loading="lazy">';
        }
        return '<div class="photo-empty" role="img" aria-label="No photo yet for ' + escapeHtml(shortTitle(car)) + '">' +
            '<span>' + escapeHtml(car.make) + '</span><span class="photo-empty-model">' + escapeHtml(car.model) + '</span>' +
            '<span class="photo-empty-note">Photo not published yet</span></div>';
    }

    function escapeHtml(value) {
        return String(value === null || value === undefined ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    /* ---------- quiz scoring ---------- */

    // A question stays only if a different answer can move the top three.
    var CEILING = { b1: 700000, b2: 1000000, b3: 1400000, b4: 2000000, b5: 3000000 };
    var BUDGET_LABEL = {
        b1: "700,000 EGP", b2: "1,000,000 EGP", b3: "1,400,000 EGP",
        b4: "2,000,000 EGP", b5: "3,000,000 EGP", b6: "no ceiling"
    };

    var QUESTION_TEXT = {
        q1: "Budget ceiling", q2: "Seats", q3: "Body style", q4: "Fuel", q5: "Gearbox",
        q6: "Main use", q7: "Annual distance", q8: "Running cost vs performance",
        q9: "Tech and safety", q10: "Brand character", q11: "Off-road", q12: "Space",
        q13: "Parking", q14: "Model year"
    };

    function num(value) {
        if (value === null || value === undefined || value === "") return null;
        var n = Number(value);
        return isFinite(n) ? n : null;
    }

    // Hard constraints: a car that breaks one is out, not just marked down.
    function breaks(car, a) {
        var out = [];
        var ceiling = CEILING[a.q1];
        var price = num(car.price_egp);
        if (ceiling && (price === null || price > ceiling)) out.push("budget");
        if (a.q2 === "s7" && Number(car.seats || 0) < 7) out.push("seats");
        if (a.q3 && a.q3 !== "any" && car.body_type !== a.q3) out.push("body");
        if (a.q4 === "ev" && car.fuel_type !== "electric") out.push("fuel");
        if (a.q4 === "petrol" && (car.fuel_type !== "petrol" && car.fuel_type !== "hybrid")) out.push("fuel");
        if (a.q5 === "manual" && car.transmission !== "manual") out.push("gearbox");
        if (a.q5 === "auto" && !(car.transmission === "automatic" || car.transmission === "dct" || car.transmission === "cvt")) out.push("gearbox");
        return out;
    }

    function bodyLabel(value) {
        if (value === "suv") return "SUV";
        return value || "unknown body style";
    }

    // "an SUV", "a sedan", "a hatchback": the phrase is used inside sentences.
    function bodyArticle(value) {
        if (value === "suv") return "an SUV";
        if (value === "hatchback") return "a hatchback";
        if (value === "sedan") return "a sedan";
        return "that shape";
    }

    function breakText(car, key, a) {
        var price = num(car.price_egp);
        if (key === "budget") return "Costs " + formatEGP(price) + ", over your " + BUDGET_LABEL[a.q1] + " ceiling";
        if (key === "seats") return "Only " + (car.seats || 5) + " seats; you need seven";
        if (key === "body") return "It is a " + bodyLabel(car.body_type) + "; you asked for " + bodyArticle(a.q3);
        if (key === "fuel") return a.q4 === "ev" ? ("Runs on " + car.fuel_type + ", not electric") : "It is electric; you asked for petrol or hybrid";
        if (key === "gearbox") return "It is " + car.transmission + "; you asked for " + (a.q5 === "manual" ? "manual" : "automatic");
        return key;
    }

    function scoreOne(car, a) {
        var reasons = [], caveats = [], score = 0, max = 0;
        function award(points, possible, reason, caveat) {
            max += possible;
            score += Math.max(0, Math.min(possible, points));
            if (reason) reasons.push(reason);
            if (caveat) caveats.push(caveat);
        }

        var price = num(car.price_egp) || 0;
        var ceiling = CEILING[a.q1] || null;
        var uc = car.use_cases || [];
        var known = uc.length > 0;
        var city = known && uc.indexOf("city") >= 0, longDrive = known && uc.indexOf("longdrive") >= 0, offroad = known && uc.indexOf("offroad") >= 0;
        var power = num(car.power_hp);
        var tech = num(car.tech_level);
        var seats = Number(car.seats || 0);

        // 1. Budget: how well the price uses the ceiling the buyer set.
        if (ceiling) {
            var share = price / ceiling;
            var pts = Math.round(16 * Math.min(1, Math.max(0.35, (share - 0.1) / 0.85)));
            award(pts, 16,
                formatEGP(price) + (ceiling > price ? " leaves " + formatEGP(ceiling - price) + " under your " + BUDGET_LABEL[a.q1] + " ceiling" : " sits right at your " + BUDGET_LABEL[a.q1] + " ceiling"),
                share < 0.3 ? "Comes in well under your ceiling at " + formatEGP(price) : null);
        } else {
            award(11, 16, formatEGP(price) + ", inside the catalogue's top band", null);
        }

        // 2. Main use, from the price guide's own city / long-drive ratings.
        var usePts;
        if (a.q6 === "city") usePts = city ? 16 : (longDrive ? 6 : 3);
        else if (a.q6 === "highway") usePts = longDrive ? 16 : (city ? 6 : 3);
        else usePts = (city && longDrive) ? 16 : ((city || longDrive) ? 10 : 4);
        if (!known) {
            award(0, 16, null, null);
        } else {
            award(usePts, 16,
                usePts >= 14 ? (a.q6 === "city" ? "Rated for city driving, your main use" : a.q6 === "highway" ? "Rated for long highway runs, your main use" : "Rated for city and highway, your mix") : null,
                usePts <= 6 ? ("Not rated for " + (a.q6 === "highway" ? "highway" : "city") + " driving") : null);
        }

        // 3. Running cost, weighted by how much the buyer cares.
        var costWeight = (a.q8 === "cost" ? 18 : a.q8 === "performance" ? 6 : 12) + (a.q7 === "high" ? 4 : (a.q7 === "low" ? -2 : 0));
        var costRaw = 0;
        if (car.fuel_type === "electric") costRaw += 10;
        else if (car.fuel_type === "hybrid") costRaw += 8;
        else if (car.fuel_type === "petrol") costRaw += 4;
        if (price <= 1000000) costRaw += 5;
        else if (price <= 1600000) costRaw += 3;
        else costRaw += 1;
        if (power === null) costRaw += 2;
        else costRaw += power <= 120 ? 3 : (power <= 200 ? 2 : 0);
        var costPts = Math.round(costWeight * (costRaw / 18));
        award(costPts, costWeight,
            (a.q8 === "cost" && costPts >= costWeight * 0.75) ? (car.fuel_type === "electric" ? "Electric, the cheapest fuel to run here" : car.fuel_type === "hybrid" ? "Hybrid, cheap to run" : "Low running costs for the price") : null,
            (a.q8 === "cost" && costPts <= costWeight * 0.45) ? "Running costs run high for what you asked" : null);

        // 5. Tech and safety priority.
        var techWeight = a.q9 === "high" ? 18 : (a.q9 === "mid" ? 11 : 6);
        var techPts = tech === null ? 0 : Math.round(techWeight * (tech / 5));
        award(techPts, techWeight,
            (tech !== null && a.q9 === "high" && tech >= 4) ? ("Tech level " + tech + "/5, ahead of what you asked for") : null,
            (tech !== null && a.q9 === "high" && tech <= 2) ? ("Tech level " + tech + "/5 is below the tech and safety you asked for") : null);

        // 6. Brand character.
        var brandWeight = (a.q10 && a.q10 !== "any") ? 14 : 6;
        var brandPts = 0, brandReason = null, brandCaveat = null;
        if (a.q10 && a.q10 !== "any" && car.brand_style) {
            if (car.brand_style === a.q10) { brandPts = 14; brandReason = "A " + a.q10 + " brand, as you asked"; }
            else { brandPts = 2; brandCaveat = "A " + car.brand_style + " brand, not " + a.q10; }
        }
        award(brandPts, brandWeight, brandReason, brandCaveat);

        // 7. Off-road use.
        var offPts = a.q11 === "often" ? (offroad ? 6 : 0) : (a.q11 === "sometimes" ? (offroad ? 5 : 2) : (offroad ? 2 : 6));
        award(offPts, 6,
            (a.q11 === "often" && offroad) ? "Off-road rated, as you need" : null,
            (a.q11 === "often" && !offroad) ? "Not off-road rated" : null);

        // 8. Space.
        var spacePts, spaceReason = null, spaceCaveat = null;
        if (!car.body_type) {
            spacePts = 0;
        } else if (a.q12 === "large") {
            spacePts = seats >= 7 ? 10 : ((car.body_type === "suv" || car.body_type === "van") ? 7 : 3);
            if (seats >= 7) spaceReason = "Seven seats, the room you asked for";
            if (seats < 7 && car.body_type === "sedan") spaceCaveat = "A sedan may be tight for the room you want";
        } else if (a.q12 === "small") {
            spacePts = car.body_type === "hatchback" ? 10 : (car.body_type === "suv" ? 4 : 7);
            if (car.body_type === "hatchback") spaceReason = "A compact hatchback, the small footprint you wanted";
        } else {
            spacePts = car.body_type === "hatchback" ? 7 : 10;
        }
        award(spacePts, 10, spaceReason, spaceCaveat);

        // 9. Parking in tight streets.
        var tight = a.q13 === "tight";
        var sizePts = !car.body_type ? 0 : (tight ? (car.body_type === "hatchback" ? 6 : (car.body_type === "suv" ? 2 : 4)) : 4);
        award(sizePts, 6,
            (tight && car.body_type === "hatchback") ? "Small enough for tight city parking" : null,
            (tight && car.body_type === "suv") ? "An SUV is a handful in narrow streets" : null);

        // 10. Model-year freshness.
        var latest = String(car.model_year) === "2027";
        var freshPts = a.q14 === "latest" ? (latest ? 4 : 1) : 2;
        award(freshPts, 4,
            (a.q14 === "latest" && latest) ? "A 2027 model, the newest year in the catalogue" : null,
            (a.q14 === "latest" && !latest) ? ("A " + car.model_year + " model, not the latest year") : null);

        var musts = mustsText(a);
        if (musts && reasons.length < 3) reasons.push("Meets your must-haves: " + musts);

        return {
            car: car,
            score: score,
            max: max,
            percent: max ? Math.round((score / max) * 1000) / 10 : 0,
            reasons: reasons.slice(0, 4),
            caveats: caveats.slice(0, 2)
        };
    }


    // Cars whose specs we do not have, that could still have satisfied the answers.
    // They are invisible to the hard constraints, so a no-fit result has to say so.
    function unknownCandidates(cars, a) {
        a = a || {};
        var ceiling = CEILING[a.q1];
        return cars.filter(function (car) {
            var price = num(car.price_egp);
            if (ceiling && (price === null || price > ceiling)) return false;
            var missing = !car.body_type || !car.fuel_type || !car.transmission || car.seats === null || car.seats === undefined;
            if (!missing) return false;
            if (a.q3 && a.q3 !== "any" && car.body_type && car.body_type !== a.q3) return false;
            if (a.q4 === "ev" && car.fuel_type && car.fuel_type !== "electric") return false;
            if (a.q4 === "petrol" && car.fuel_type && car.fuel_type !== "petrol" && car.fuel_type !== "hybrid") return false;
            if (a.q5 === "manual" && car.transmission && car.transmission !== "manual") return false;
            if (a.q5 === "auto" && car.transmission && car.transmission !== "automatic" && car.transmission !== "dct" && car.transmission !== "cvt") return false;
            if (a.q2 === "s7" && car.seats !== null && car.seats !== undefined && Number(car.seats) < 7) return false;
            return true;
        }).length;
    }

    function mustsText(a) {
        var parts = [];
        if (CEILING[a.q1]) parts.push("under " + BUDGET_LABEL[a.q1]);
        if (a.q2 === "s7") parts.push("seven seats");
        if (a.q3 && a.q3 !== "any") parts.push("a " + a.q3);
        if (a.q4 === "ev") parts.push("electric only");
        if (a.q4 === "petrol") parts.push("petrol or hybrid");
        if (a.q5 === "manual") parts.push("manual gearbox");
        if (a.q5 === "auto") parts.push("an automatic");
        return parts.join(", ");
    }

    // Give the top three one line each that says what that car has and the other two do not.
    function distinguish(top, a) {
        if (top.length < 2) return top;
        var cheapest = Math.min.apply(null, top.map(function (r) { return num(r.car.price_egp) || 0; }));
        var powers = top.map(function (r) { return num(r.car.power_hp); });
        var maxPower = Math.max.apply(null, powers.map(function (p) { return p === null ? -1 : p; }));
        var maxTech = Math.max.apply(null, top.map(function (r) { return num(r.car.tech_level) || 0; }));
        var maxSeats = Math.max.apply(null, top.map(function (r) { return Number(r.car.seats || 0); }));
        var used = {};
        function claim(key) { if (used[key]) return false; used[key] = true; return true; }
        top.forEach(function (row, index) {
            var line = null;
            if ((num(row.car.price_egp) || 0) === cheapest && claim("cheap")) {
                line = "Cheapest of your top three at " + formatEGP(row.car.price_egp);
            }
            if (!line && maxPower > 0 && num(row.car.power_hp) === maxPower && claim("power")) {
                line = "Most power of your top three (" + row.car.power_hp + " hp)";
            }
            if (!line && maxTech > 0 && (num(row.car.tech_level) || 0) === maxTech && claim("tech")) {
                line = "Highest tech level of your top three (" + row.car.tech_level + "/5)";
            }
            if (!line && maxSeats >= 7 && Number(row.car.seats || 0) === maxSeats && claim("seats")) {
                line = "The seven-seater among your top three";
            }
            if (!line) line = index === 0 ? "Closest overall fit to your answers" : "Close alternative to the best match";
            row.reasons.push(line);
            if (index > 0 && Math.abs(row.percent - top[index - 1].percent) < 0.05) {
                row.reasons.push("Level with #" + index + " on score; ranked after it on the lower price");
            }
        });
        return top;
    }

    function scoreCars(cars, answers) {
        var a = answers || {};
        var scored = cars.filter(function (car) { return breaks(car, a).length === 0; })
            .map(function (car) { return scoreOne(car, a); })
            .sort(function (x, y) {
                if (y.score !== x.score) return y.score - x.score;
                return (num(x.car.price_egp) || 0) - (num(y.car.price_egp) || 0);
            });
        // One row per trim in the catalogue, but the quiz ranks cars: keep the best
        // fitting trim of each model so a single model cannot fill the top three.
        var seenModel = {}, perModel = [];
        scored.forEach(function (row) {
            var key = (row.car.make + " " + row.car.model).toLowerCase();
            if (seenModel[key]) return;
            seenModel[key] = true;
            perModel.push(row);
        });
        return perModel;
    }

    // What the results page uses: the top three when something fits, otherwise the
    // closest cars and exactly which requirement each one breaks.
    function matchCars(cars, answers) {
        var a = answers || {};
        var fitting = scoreCars(cars, a);
        if (fitting.length) {
            return { fits: true, top: distinguish(fitting.slice(0, 3), a), total: fitting.length, nearest: [] };
        }
        var tally = {}, labels = {
            budget: "budget ceiling", seats: "seven seats", body: "body style",
            fuel: "fuel requirement", gearbox: "gearbox"
        };
        cars.forEach(function (car) {
            breaks(car, a).forEach(function (k) { tally[k] = (tally[k] || 0) + 1; });
        });
        var blockers = Object.keys(tally).map(function (k) {
            return { key: k, label: labels[k] || k, count: tally[k] };
        }).sort(function (x, y) { return y.count - x.count; });

        var nearest = cars.map(function (car) {
            var broken = breaks(car, a);
            return { car: car, broken: broken, count: broken.length };
        }).sort(function (x, y) {
            if (x.count !== y.count) return x.count - y.count;
            return (num(x.car.price_egp) || 0) - (num(y.car.price_egp) || 0);
        });
        var seenNearest = {}, nearestModels = [];
        nearest.forEach(function (row) {
            var key = (row.car.make + " " + row.car.model).toLowerCase();
            if (seenNearest[key]) return;
            seenNearest[key] = true;
            nearestModels.push(row);
        });
        var nearest = nearestModels.slice(0, 3).map(function (row) {
            row.notes = row.broken.map(function (k) { return breakText(row.car, k, a); });
            return row;
        });
        // The price floor for what they asked for: the cheapest car that meets every
        // requirement except the ceiling. Turns "nothing fits" into a real number.
        var shape = cars.filter(function (car) {
            return breaks(car, Object.assign({}, a, { q1: "b6" })).length === 0;
        }).sort(function (x, y) { return (num(x.price_egp) || 0) - (num(y.price_egp) || 0); });
        var floor = shape.length ? { car: shape[0], price: num(shape[0].price_egp), count: shape.length } : null;

        // The next ceiling that actually changes the answer, not a fixed jump.
        var order = ["b1", "b2", "b3", "b4", "b5", "b6"];
        var nextBand = null;
        for (var bi = order.indexOf(a.q1) + 1; bi < order.length; bi++) {
            var band = order[bi];
            var probe = Object.assign({}, a, { q1: band });
            var fits = cars.filter(function (car) { return breaks(car, probe).length === 0; });
            if (fits.length) {
                nextBand = {
                    key: band,
                    label: BUDGET_LABEL[band],
                    cars: fits.length,
                    models: Object.keys(fits.reduce(function (acc, c) { acc[(c.make + " " + c.model).toLowerCase()] = 1; return acc; }, {})).length
                };
                break;
            }
        }
        return { fits: false, top: [], total: cars.length, nearest: nearest, blockers: blockers, floor: floor, nextBand: nextBand };
    }


    // From the no-fit page: re-run the same answers with a higher ceiling, and keep
    // the ceiling they originally picked so the results page can say it changed.
    function raiseBudget(band) {
        try {
            var raw = localStorage.getItem("quizAnswers");
            if (!raw) return false;
            var parsed = JSON.parse(raw);
            if (!parsed.q1 || !BUDGET_LABEL[band]) return false;
            if (!localStorage.getItem("quizBudgetPicked")) localStorage.setItem("quizBudgetPicked", parsed.q1);
            parsed.q1 = band;
            localStorage.setItem("quizAnswers", JSON.stringify(parsed));
            return true;
        } catch (e) { return false; }
    }

    function resetBudget() {
        try {
            var picked = localStorage.getItem("quizBudgetPicked");
            var raw = localStorage.getItem("quizAnswers");
            if (!picked || !raw) return false;
            var parsed = JSON.parse(raw);
            parsed.q1 = picked;
            localStorage.setItem("quizAnswers", JSON.stringify(parsed));
            localStorage.removeItem("quizBudgetPicked");
            return true;
        } catch (e) { return false; }
    }

    function budgetPicked() {
        try { return localStorage.getItem("quizBudgetPicked"); } catch (e) { return null; }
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
            for (var i = 1; i <= 14; i++) {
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
        matchCars: matchCars,
        formatEGP: formatEGP,
        formatDate: formatDate,
        title: title,
        shortTitle: shortTitle,
        escapeHtml: escapeHtml,
        photo: photo,
        unknownCandidates: unknownCandidates,
        groupModels: groupModels,
        priceRange: priceRange,
        listPriceLine: listPriceLine,
        metaLine: metaLine,
        trimCountLabel: trimCountLabel,
        queryParam: queryParam,
        readAnswers: readAnswers,
        raiseBudget: raiseBudget,
        resetBudget: resetBudget,
        budgetPicked: budgetPicked,
        BUDGET_LABEL: BUDGET_LABEL,
        toggleTheme: toggleTheme,
        PRICE_NOTE: PRICE_NOTE,
        QUESTION_TEXT: QUESTION_TEXT,
        CEILING: CEILING
    };
})();
