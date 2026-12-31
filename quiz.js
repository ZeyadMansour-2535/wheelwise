// WheelWise – quiz scoring. Ranks the catalogue against fourteen answers.
(function () {
    "use strict";
    var W = window.WW;

    var CEILING = { b1: 700000, b2: 1000000, b3: 1400000, b4: 2000000, b5: 3000000 };
    var BUDGET_ORDER = ["b1", "b2", "b3", "b4", "b5", "b6"];

    function budgetLabel(key) {
        if (key === "b6") return W.t("no_ceiling");
        var v = CEILING[key];
        return v ? W.fmtEGP(v) : "";
    }

    function num(v) { return W.num(v); }

    // Only two answers are gates: the budget he set and seven seats, which is a need rather than
    // a taste. Body, fuel and gearbox are preferences and are scored instead of enforced - asking
    // for a sedan and seven seats at once used to leave nothing at all on the page.
    function breaks(car, a) {
        var out = [];
        var ceiling = CEILING[a.q1];
        var price = num(car.price_egp);
        if (ceiling && (price === null || price > ceiling)) out.push("budget");
        if (a.q2 === "s7" && Number(car.seats || 0) < 7) out.push("seats");
        return out;
    }

    function bodyOk(car, a) { return !a.q3 || a.q3 === "any" || car.body_type === a.q3; }
    function fuelOk(car, a) {
        if (a.q4 === "ev") return car.fuel_type === "electric";
        if (a.q4 === "petrol") return car.fuel_type === "petrol" || car.fuel_type === "hybrid";
        return true;
    }
    function gearboxOk(car, a) {
        if (a.q5 === "manual") return car.transmission === "manual";
        if (a.q5 === "auto") return car.transmission === "automatic" || car.transmission === "dct" || car.transmission === "cvt";
        return true;
    }

    function breakText(car, key, a) {
        var price = num(car.price_egp);
        if (key === "budget") return W.t("brk_budget", { price: W.fmtEGP(price), ceiling: budgetLabel(a.q1) });
        if (key === "seats") return W.t("brk_seats", { seats: car.seats || 5 });
        if (key === "body") return W.t("brk_body", { body: W.bodyLabel(car.body_type), wanted: W.bodyLabel(a.q3) });
        if (key === "fuel") return a.q4 === "ev" ? W.t("brk_fuel_ev", { fuel: W.fuelLabel(car.fuel_type) }) : W.t("brk_fuel_petrol");
        if (key === "gearbox") return W.t("brk_gearbox", { gb: W.gearboxLabel(car.transmission), wanted: a.q5 === "manual" ? W.t("gb_manual") : W.t("gb_auto") });
        return key;
    }

    function mustsText(a) {
        var parts = [];
        if (CEILING[a.q1]) parts.push(W.t("must_under", { ceiling: budgetLabel(a.q1) }));
        if (a.q2 === "s7") parts.push(W.t("must_seven"));
        return parts.join(W.lang() === "ar" ? "\u060c " : ", ");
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
        var city = known && uc.indexOf("city") >= 0;
        var longDrive = known && uc.indexOf("longdrive") >= 0;
        var offroad = known && uc.indexOf("offroad") >= 0;
        var power = num(car.power_hp);
        var tech = num(car.tech_level);
        var seats = Number(car.seats || 0);

        if (ceiling) {
            var share = price / ceiling;
            var pts = Math.round(16 * Math.min(1, Math.max(0.35, (share - 0.1) / 0.85)));
            award(pts, 16,
                ceiling > price
                    ? W.t("rs_budget_under", { price: W.fmtEGP(price), left: W.fmtEGP(ceiling - price), ceiling: budgetLabel(a.q1) })
                    : W.t("rs_budget_at", { price: W.fmtEGP(price), ceiling: budgetLabel(a.q1) }),
                share < 0.3 ? W.t("cv_well_under", { price: W.fmtEGP(price) }) : null);
        } else {
            award(11, 16, W.t("rs_budget_band", { price: W.fmtEGP(price) }), null);
        }

        // Body, fuel and gearbox rank a car and explain themselves when they disagree with him,
        // rather than removing it from the list.
        if (a.q3 && a.q3 !== "any") {
            var okBody = bodyOk(car, a);
            award(okBody ? 14 : 0, 14, null, okBody ? null : W.t("brk_body", { body: W.bodyLabel(car.body_type), wanted: W.bodyLabel(a.q3) }));
        }
        if (a.q4 === "ev" || a.q4 === "petrol") {
            var okFuel = fuelOk(car, a);
            award(okFuel ? 12 : 0, 12, null, okFuel ? null : W.t(a.q4 === "ev" ? "brk_fuel_ev" : "brk_fuel_petrol", { fuel: W.fuelLabel(car.fuel_type) }));
        }
        if (a.q5 === "auto" || a.q5 === "manual") {
            var okGb = gearboxOk(car, a);
            award(okGb ? 10 : 0, 10, null, okGb ? null : W.t("brk_gearbox", { gb: W.gearboxLabel(car.transmission), wanted: a.q5 === "manual" ? W.t("gb_manual") : W.t("gb_auto") }));
        }

        var usePts;
        if (a.q6 === "city") usePts = city ? 16 : (longDrive ? 6 : 3);
        else if (a.q6 === "highway") usePts = longDrive ? 16 : (city ? 6 : 3);
        else usePts = (city && longDrive) ? 16 : ((city || longDrive) ? 10 : 4);
        if (!known) award(0, 16, null, null);
        else award(usePts, 16,
            usePts >= 14 ? (a.q6 === "city" ? W.t("rs_city") : a.q6 === "highway" ? W.t("rs_highway") : W.t("rs_mixed")) : null,
            usePts <= 6 ? (a.q6 === "highway" ? W.t("cv_not_highway") : W.t("cv_not_city")) : null);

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
            (a.q8 === "cost" && costPts >= costWeight * 0.75)
                ? (car.fuel_type === "electric" ? W.t("rs_electric") : car.fuel_type === "hybrid" ? W.t("rs_hybrid") : W.t("rs_low_cost"))
                : null,
            (a.q8 === "cost" && costPts <= costWeight * 0.45) ? W.t("cv_running_high") : null);

        var techWeight = a.q9 === "high" ? 18 : (a.q9 === "mid" ? 11 : 6);
        var techPts = tech === null ? 0 : Math.round(techWeight * (tech / 5));
        award(techPts, techWeight,
            (tech !== null && a.q9 === "high" && tech >= 4) ? W.t("rs_tech_ahead", { tech: tech }) : null,
            (tech !== null && a.q9 === "high" && tech <= 2) ? W.t("cv_tech_below", { tech: tech }) : null);

        var brandWeight = (a.q10 && a.q10 !== "any") ? 14 : 6;
        var brandPts = 0, brandReason = null, brandCaveat = null;
        if (a.q10 && a.q10 !== "any" && car.brand_style) {
            if (car.brand_style === a.q10) { brandPts = 14; brandReason = W.t("rs_brand", { style: W.t("style_" + a.q10) }); }
            else { brandPts = 2; brandCaveat = W.t("cv_brand", { style: W.t("style_" + car.brand_style), wanted: W.t("style_" + a.q10) }); }
        }
        award(brandPts, brandWeight, brandReason, brandCaveat);

        var offPts = a.q11 === "often" ? (offroad ? 6 : 0) : (a.q11 === "sometimes" ? (offroad ? 5 : 2) : (offroad ? 2 : 6));
        award(offPts, 6,
            (a.q11 === "often" && offroad) ? W.t("rs_offroad") : null,
            (a.q11 === "often" && !offroad) ? W.t("cv_no_offroad") : null);

        var spacePts, spaceReason = null, spaceCaveat = null;
        if (!car.body_type) spacePts = 0;
        else if (a.q12 === "large") {
            spacePts = seats >= 7 ? 10 : ((car.body_type === "suv" || car.body_type === "van") ? 7 : 3);
            if (seats >= 7) spaceReason = W.t("rs_seven_room");
            if (seats < 7 && car.body_type === "sedan") spaceCaveat = W.t("cv_sedan_room");
        } else if (a.q12 === "small") {
            spacePts = car.body_type === "hatchback" ? 10 : (car.body_type === "suv" ? 4 : 7);
            if (car.body_type === "hatchback") spaceReason = W.t("rs_compact");
        } else {
            spacePts = car.body_type === "hatchback" ? 7 : 10;
        }
        award(spacePts, 10, spaceReason, spaceCaveat);

        var tight = a.q13 === "tight";
        var sizePts = !car.body_type ? 0 : (tight ? (car.body_type === "hatchback" ? 6 : (car.body_type === "suv" ? 2 : 4)) : 4);
        award(sizePts, 6,
            (tight && car.body_type === "hatchback") ? W.t("rs_parking") : null,
            (tight && car.body_type === "suv") ? W.t("cv_suv_parking") : null);

        var latest = String(car.model_year) === "2027";
        var freshPts = a.q14 === "latest" ? (latest ? 4 : 1) : 2;
        award(freshPts, 4,
            (a.q14 === "latest" && latest) ? W.t("rs_latest") : null,
            (a.q14 === "latest" && !latest) ? W.t("cv_year", { year: car.model_year }) : null);

        var musts = mustsText(a);
        if (musts && reasons.length < 3) reasons.push(W.t("rs_musts", { musts: musts }));

        return {
            car: car, score: score, max: max,
            percent: max ? Math.round((score / max) * 1000) / 10 : 0,
            reasons: reasons.slice(0, 4), caveats: caveats.slice(0, 2)
        };
    }

    function scoreCars(cars, answers) {
        var a = answers || {};
        var scored = cars.filter(function (c) { return breaks(c, a).length === 0; })
            .map(function (c) { return scoreOne(c, a); })
            .sort(function (x, y) {
                if (y.score !== x.score) return y.score - x.score;
                return (num(x.car.price_egp) || 0) - (num(y.car.price_egp) || 0);
            });
        var seen = {}, perModel = [];
        scored.forEach(function (row) {
            var key = (row.car.make + " " + row.car.model).toLowerCase();
            if (seen[key]) return;
            seen[key] = true;
            perModel.push(row);
        });
        return perModel;
    }

    function distinguish(top) {
        if (top.length < 2) return top;
        var cheapest = Math.min.apply(null, top.map(function (r) { return num(r.car.price_egp) || 0; }));
        var powers = top.map(function (r) { return num(r.car.power_hp); });
        var maxPower = Math.max.apply(null, powers.map(function (p) { return p === null ? -1 : p; }));
        var maxTech = Math.max.apply(null, top.map(function (r) { return num(r.car.tech_level) || 0; }));
        var maxSeats = Math.max.apply(null, top.map(function (r) { return Number(r.car.seats || 0); }));
        var used = {};
        function claim(k) { if (used[k]) return false; used[k] = true; return true; }
        top.forEach(function (row, i) {
            var line = null;
            if ((num(row.car.price_egp) || 0) === cheapest && claim("cheap")) line = W.t("dist_cheapest", { price: W.fmtEGP(row.car.price_egp) });
            if (!line && maxPower > 0 && num(row.car.power_hp) === maxPower && claim("power")) line = W.t("dist_power", { hp: row.car.power_hp });
            if (!line && maxTech > 0 && (num(row.car.tech_level) || 0) === maxTech && claim("tech")) line = W.t("dist_tech", { tech: row.car.tech_level });
            if (!line && maxSeats >= 7 && Number(row.car.seats || 0) === maxSeats && claim("seats")) line = W.t("dist_seats");
            if (!line) line = i === 0 ? W.t("dist_closest") : W.t("dist_close");
            row.reasons.push(line);
            if (i > 0 && Math.abs(row.percent - top[i - 1].percent) < 0.05) row.reasons.push(W.t("dist_level", { n: i }));
        });
        return top;
    }

    function unknownCandidates(cars, a) {
        a = a || {};
        var ceiling = CEILING[a.q1];
        return cars.filter(function (car) {
            var price = num(car.price_egp);
            if (ceiling && (price === null || price > ceiling)) return false;
            var missing = !car.body_type || !car.fuel_type || !car.transmission || car.seats === null || car.seats === undefined;
            if (!missing) return false;
            if (a.q2 === "s7" && car.seats !== null && car.seats !== undefined && Number(car.seats) < 7) return false;
            return true;
        }).length;
    }

    function matchCars(cars, answers) {
        var a = answers || {};
        var fitting = scoreCars(cars, a);
        if (fitting.length) {
            return { fits: true, all: fitting, top: distinguish(fitting.slice(0, 3), a), total: fitting.length, nearest: [] };
        }
        var tally = {}, labels = { budget: "blk_budget", seats: "blk_seats", body: "blk_body", fuel: "blk_fuel", gearbox: "blk_gearbox" };
        cars.forEach(function (car) { breaks(car, a).forEach(function (k) { tally[k] = (tally[k] || 0) + 1; }); });
        var blockers = Object.keys(tally).map(function (k) {
            return { key: k, label: W.t(labels[k] || k), count: tally[k] };
        }).sort(function (x, y) { return y.count - x.count; });

        var nearest = cars.map(function (car) {
            var broken = breaks(car, a);
            return { car: car, broken: broken, count: broken.length };
        }).sort(function (x, y) {
            if (x.count !== y.count) return x.count - y.count;
            return (num(x.car.price_egp) || 0) - (num(y.car.price_egp) || 0);
        });
        var seen = {}, models = [];
        nearest.forEach(function (row) {
            var key = (row.car.make + " " + row.car.model).toLowerCase();
            if (seen[key]) return;
            seen[key] = true;
            models.push(row);
        });
        var nearestTop = models.slice(0, 3).map(function (row) {
            row.notes = row.broken.map(function (k) { return breakText(row.car, k, a); });
            return row;
        });
        var shape = cars.filter(function (car) { return breaks(car, Object.assign({}, a, { q1: "b6" })).length === 0; })
            .sort(function (x, y) { return (num(x.price_egp) || 0) - (num(y.price_egp) || 0); });
        var floor = shape.length ? { car: shape[0], price: num(shape[0].price_egp), count: shape.length } : null;
        var nextBand = null;
        for (var i = BUDGET_ORDER.indexOf(a.q1) + 1; i < BUDGET_ORDER.length; i++) {
            var band = BUDGET_ORDER[i];
            var probe = Object.assign({}, a, { q1: band });
            var fits = cars.filter(function (car) { return breaks(car, probe).length === 0; });
            if (fits.length) {
                nextBand = {
                    key: band, label: budgetLabel(band), cars: fits.length,
                    models: Object.keys(fits.reduce(function (acc, c) { acc[(c.make + " " + c.model).toLowerCase()] = 1; return acc; }, {})).length
                };
                break;
            }
        }
        return { fits: false, all: [], top: [], total: cars.length, nearest: nearestTop, blockers: blockers, floor: floor, nextBand: nextBand };
    }

    function readAnswers() {
        try {
            var raw = localStorage.getItem("quizAnswers");
            if (!raw) return null;
            var parsed = JSON.parse(raw);
            for (var i = 1; i <= 14; i++) { if (!parsed["q" + i]) return null; }
            return parsed;
        } catch (e) { return null; }
    }

    function raiseBudget(band) {
        try {
            var raw = localStorage.getItem("quizAnswers");
            if (!raw) return false;
            var parsed = JSON.parse(raw);
            if (!parsed.q1 || !budgetLabel(band)) return false;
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

    window.WWQ = {
        CEILING: CEILING, budgetLabel: budgetLabel, breaks: breaks, scoreCars: scoreCars,
        matchCars: matchCars, unknownCandidates: unknownCandidates, readAnswers: readAnswers,
        raiseBudget: raiseBudget, resetBudget: resetBudget, mustsText: mustsText,
        budgetPicked: function () { try { return localStorage.getItem("quizBudgetPicked"); } catch (e) { return null; } }
    };
})();
