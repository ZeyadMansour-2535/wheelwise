// WheelWise – shared behaviour: chrome, language, data, accounts, saved cars, compare.
(function () {
    "use strict";

    var LANG_KEY = "ww-lang";
    var THEME_KEY = "ww-theme";
    var CARS_KEY = "ww-cars-cache-v4";
    var CARS_TTL = 30 * 60 * 1000;

    /* ---------------- language ---------------- */

    function detectLang() {
        try {
            var saved = localStorage.getItem(LANG_KEY);
            if (saved === "en" || saved === "ar") return saved;
        } catch (e) { }
        // A first visit opens in English. The owner asked for this explicitly: the site's own
        // switch is the only thing that changes the language, never the browser or the timezone.
        return "en";
    }

    var lang = detectLang();

    function t(key, vars) {
        var dict = (window.WW_I18N && (window.WW_I18N[lang] || window.WW_I18N.en)) || {};
        var s = dict[key];
        if (s === undefined) s = (window.WW_I18N && window.WW_I18N.en[key]) || key;
        if (vars) {
            Object.keys(vars).forEach(function (k) {
                s = s.replace(new RegExp("\\{" + k + "\\}", "g"), vars[k]);
            });
        }
        return s;
    }

    function applyDirection() {
        var html = document.documentElement;
        html.setAttribute("lang", lang);
        html.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    }

    function applyI18n(root) {
        root = root || document;
        var nodes = root.querySelectorAll("[data-i18n]");
        for (var i = 0; i < nodes.length; i++) {
            nodes[i].textContent = t(nodes[i].getAttribute("data-i18n"));
        }
        var ph = root.querySelectorAll("[data-i18n-ph]");
        for (var j = 0; j < ph.length; j++) {
            ph[j].setAttribute("placeholder", t(ph[j].getAttribute("data-i18n-ph")));
        }
        var aria = root.querySelectorAll("[data-i18n-aria]");
        for (var k = 0; k < aria.length; k++) {
            aria[k].setAttribute("aria-label", t(aria[k].getAttribute("data-i18n-aria")));
        }
        var blocks = document.querySelectorAll("[data-lang]");
        for (var b = 0; b < blocks.length; b++) {
            blocks[b].style.display = blocks[b].getAttribute("data-lang") === lang ? "" : "none";
        }
    }

    var langListeners = [];

    function setLang(next) {
        lang = next === "ar" ? "ar" : "en";
        try { localStorage.setItem(LANG_KEY, lang); } catch (e) { }
        applyDirection();
        renderChrome();
        applyI18n(document);
        langListeners.forEach(function (fn) { try { fn(lang); } catch (e) { console.error(e); } });
        document.dispatchEvent(new CustomEvent("ww:lang"));
    }

    function onLang(fn) { langListeners.push(fn); }

    /* ---------------- formatting ---------------- */

    var AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
    var EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    function fmtEGP(v) {
        if (v === null || v === undefined || v === "") return t("na");
        var s = Number(v).toLocaleString("en-US") + " EGP";
        // In Arabic the number must stay on the left of "EGP": isolate it as LTR.
        return lang === "ar" ? "\u2066" + s + "\u2069" : s;
    }

    function fmtNum(v) {
        if (v === null || v === undefined || v === "") return t("na");
        return Number(v).toLocaleString("en-US");
    }

    function fmtDate(iso) {
        if (!iso) return "";
        var p = String(iso).slice(0, 10).split("-");
        if (p.length !== 3) return iso;
        var months = lang === "ar" ? AR_MONTHS : EN_MONTHS;
        return Number(p[2]) + " " + months[Number(p[1]) - 1] + " " + p[0];
    }

    // Arabic plurals for counted nouns: 1, 2, 3-10, 11+.
    function plural(n, one, two, few, many) {
        if (lang !== "ar") return n === 1 ? one : few;
        if (n === 1) return one;
        if (n === 2) return two;
        if (n >= 3 && n <= 10) return few;
        return many;
    }

    function carsWord(n) {
        if (lang === "ar") return n + " " + plural(n, "سيارة", "سيارتان", "سيارات", "سيارة");
        return n + (n === 1 ? " car" : " cars");
    }

    function trimsWord(n) {
        if (lang === "ar") return n + " " + plural(n, "فئة", "فئتين", "فئات", "فئة");
        return n + (n === 1 ? " trim" : " trims");
    }

    function modelsWord(n) {
        if (lang === "ar") return n + " " + plural(n, "موديل", "موديلين", "موديلات", "موديل");
        return n + (n === 1 ? " model" : " models");
    }

    function escapeHtml(v) {
        return String(v === null || v === undefined ? "" : v)
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function metaLine(parts) {
        return parts.filter(function (p) { return p !== null && p !== undefined && p !== ""; }).join(" · ");
    }

    /* ---------------- theme ---------------- */

    function currentTheme() { return document.documentElement.getAttribute("data-theme") || "dark"; }

    // No stored choice means the device decides: dark device, dark site.
    function storedTheme() {
        try { var v = localStorage.getItem(THEME_KEY); return (v === "light" || v === "dark") ? v : null; } catch (e) { return null; }
    }

    function systemTheme() {
        try { return (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) ? "light" : "dark"; }
        catch (e) { return "dark"; }
    }

    function applySystemTheme() {
        if (storedTheme()) return;               // an explicit choice wins
        var next = systemTheme();
        if (document.documentElement.getAttribute("data-theme") === next) return;
        document.documentElement.setAttribute("data-theme", next);
        renderChrome();
    }

    var schemeQuery = null;
    try { schemeQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null; } catch (e) { }
    if (schemeQuery) {
        if (schemeQuery.addEventListener) schemeQuery.addEventListener("change", applySystemTheme);
        else if (schemeQuery.addListener) schemeQuery.addListener(applySystemTheme);
    }

    function toggleTheme() {
        var next = currentTheme() === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        try { localStorage.setItem(THEME_KEY, next); } catch (e) { }
        renderChrome();
    }

    /* ---------------- chrome (header + footer) ---------------- */

    function navItems() {
        return [
            { href: "./", key: "nav_home", id: "home" },
            { href: "cars", key: "nav_cars", id: "cars" },
            { href: "quiz", key: "nav_quiz", id: "quiz" },
            { href: "compare", key: "nav_compare", id: "compare" },
            { href: "account", key: "nav_account", id: "account" }
        ];
    }

    function currentPage() {
        var f = (location.pathname.split("/").pop() || "index.html").toLowerCase();
        if (f === "" || f === "index.html" || f === "11.html" || f === "11") return "home";
        if (f.indexOf("cars") === 0 || f === "51.html" || f === "51") return "cars";
        if (f.indexOf("quiz") === 0 || f === "21.html" || f === "21") return "quiz";
        if (f.indexOf("compare") === 0) return "compare";
        if (f.indexOf("account") === 0 || f.indexOf("signin") === 0) return "account";
        if (f.indexOf("car") === 0) return "cars";
        return "";
    }

    function accountLabel() {
        if (state.user && state.user.email) return state.user.email.split("@")[0];
        return t("nav_signin");
    }


    /* ---------------- first-visit prompt ---------------- */
    var WELCOME_KEY = "ww-welcome-dismissed";
    function welcomeWanted() {
        try { if (sessionStorage.getItem(WELCOME_KEY) === "1") return false; } catch (e) { return false; }
        try { if (localStorage.getItem(WELCOME_KEY) === "1") return false; } catch (e) { }
        return true;
    }
    function showWelcome() {
        if (!welcomeWanted()) return;
        if (document.getElementById("wwWelcome")) return;
        if (location.pathname.indexOf("signin") >= 0 || location.pathname.indexOf("signup") >= 0) return;
        var box = document.createElement("aside");
        box.id = "wwWelcome";
        box.className = "welcome";
        box.setAttribute("role", "dialog");
        box.setAttribute("aria-labelledby", "welcomeTitle");
        box.innerHTML =
            '<button type="button" class="welcome-x" aria-label="' + t("welcome_dismiss") + '">\u2715</button>' +
            '<h2 id="welcomeTitle">' + t("welcome_title") + '</h2>' +
            '<p>' + t("welcome_lead") + '</p>' +
            '<ul class="welcome-list">' +
              '<li>' + t("welcome_point_save") + '</li>' +
              '<li>' + t("welcome_point_quiz") + '</li>' +
              '<li>' + t("welcome_point_compare") + '</li>' +
            '</ul>' +
            '<div class="welcome-actions">' +
              '<a class="btn btn-primary" href="signup">' + t("auth_signup_cta") + '</a>' +
              '<a class="btn btn-ghost" href="signin">' + t("auth_signin_cta") + '</a>' +
              '<button type="button" class="link-btn welcome-later">' + t("welcome_later") + '</button>' +
            '</div>';
        document.body.appendChild(box);
        // Give the page room to scroll past the sheet instead of ending underneath it, so the
        // last row on a phone - the results buttons, the quiz options - can still be reached
        // without dismissing it first.
        document.body.style.paddingBottom = (box.offsetHeight + 24) + "px";
        function close() {
            try { sessionStorage.setItem(WELCOME_KEY, "1"); localStorage.setItem(WELCOME_KEY, "1"); } catch (e) { }
            document.body.style.paddingBottom = "";
            box.remove();
        }
        box.querySelector(".welcome-x").addEventListener("click", close);
        box.querySelector(".welcome-later").addEventListener("click", close);
    }

    function applyThemeColor() {
        var m = document.querySelector('meta[name="theme-color"]');
        if (m) m.setAttribute("content", currentTheme() === "light" ? "#F3EFE8" : "#15171A");
    }

    /* ---------------- build check ---------------- */
    // Every page and asset is served with "max-age=0, must-revalidate", so a navigation always
    // gets the current build. What a navigation cannot fix is a tab left open across a push.
    // The server's own ETag for this page changes whenever its content changes, so the stamp is
    // read from the server instead of a constant someone has to remember to bump: remember it,
    // ask again every few minutes while the tab is visible, and reload once when it moves.
    var BUILD = "20270102-001";
    var STAMP_KEY = "ww-page-stamp";
    var STAMP_POLL_MS = 5 * 60 * 1000;
    function pageStamp() {
        return fetch(location.pathname, { method: "HEAD", cache: "no-store" })
            .then(function (r) {
                if (!r || !r.ok) return null;
                return r.headers.get("etag") || r.headers.get("last-modified") || null;
            }, function () { return null; });
    }
    function readStamp() { try { return localStorage.getItem(STAMP_KEY); } catch (e) { return null; } }
    function writeStamp(v) { try { localStorage.setItem(STAMP_KEY, v); } catch (e) { } }
    // Never pull the page out from under someone who is part-way through the quiz.
    function safeToReload() {
        if (location.pathname.indexOf("quiz") < 0) return true;
        return !document.querySelector('input[type="radio"]:checked');
    }
    function checkBuild() {
        pageStamp().then(function (stamp) { if (stamp) writeStamp(stamp); });
        setInterval(function () {
            if (document.visibilityState !== "visible") return;
            pageStamp().then(function (stamp) {
                if (!stamp) return;
                var seen = readStamp();
                if (!seen || seen === stamp) { writeStamp(stamp); return; }
                if (!safeToReload()) return;
                try {
                    if (sessionStorage.getItem("ww-reloaded") === "1") return;
                    sessionStorage.setItem("ww-reloaded", "1");
                } catch (e) { }
                writeStamp(stamp);
                location.reload();
            });
        }, STAMP_POLL_MS);
    }

    /* ---------------- visitor counter ---------------- */
    // One row per browser per day, written by the site itself: no third-party script,
    // no personal data. The random id lives only in this browser.
    var VID_KEY = "ww-vid";
    function visitorId() {
        try {
            var v = localStorage.getItem(VID_KEY);
            if (!v || v.length < 8 || v.length > 60) {
                v = "v" + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
                localStorage.setItem(VID_KEY, v);
            }
            return v;
        } catch (e) { return null; }
    }
    function countVisit() {
        // The visit row is not part of the page, so it goes out after the page has loaded and
        // the first screen has had the connection to itself. Its preflight and its round trip
        // used to sit in the middle of the first paint.
        var run = function () {
            var v = visitorId();
            if (!v) return;
            // One small POST to the same function the library would call, so counting a visit no
            // longer costs 223KB of library on a page nobody signed in to.
            try {
                fetch(window.WW_CONFIG.supabaseUrl + "/rest/v1/rpc/record_visit", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        apikey: window.WW_CONFIG.supabaseAnonKey,
                        Authorization: "Bearer " + window.WW_CONFIG.supabaseAnonKey
                    },
                    body: JSON.stringify({ p_visitor: v }),
                    keepalive: true
                }).then(function () { }, function () { });
            } catch (e) { }
        };
        var idle = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 1); })(run, { timeout: 2000 }); };
        if (document.readyState === "complete") idle();
        else window.addEventListener("load", idle);
    }

    /* ---------------- site feedback ---------------- */
    var FB_KEY = "ww-fb-sent-at";
    var fbTimer = null;
    function fbSentRecently() {
        try {
            var v = Number(localStorage.getItem(FB_KEY) || 0);
            return v && (Date.now() - v) < 30 * 60 * 1000;
        } catch (e) { return false; }
    }
    function buildFeedback() {
        if (document.getElementById("fbBox")) return;
        var box = document.createElement("div");
        box.id = "fbBox";
        box.className = "fb-box";
        box.setAttribute("role", "dialog");
        box.setAttribute("aria-label", t("fb_title"));
        box.innerHTML =
            '<button type="button" class="fb-close" id="fbClose" aria-label="' + t("fb_close") + '">×</button>' +
            '<p class="fb-title">' + t("fb_title") + '</p>' +
            '<p class="fb-lead">' + t("fb_lead") + '</p>' +
            '<input type="text" id="fbName" maxlength="80" placeholder="' + t("fb_name") + '" autocomplete="name">' +
            '<textarea id="fbText" rows="3" maxlength="2000" placeholder="' + t("fb_ph") + '"></textarea>' +
            '<div class="fb-row"><button type="button" class="fb-send" id="fbSend">' + t("fb_send") + '</button>' +
            '<span class="fb-msg" id="fbMsg"></span></div>';
        document.body.appendChild(box);
        if (state.user) {
            var nm = document.getElementById("fbName");
            if (nm) { try { nm.value = displayNameOf(state.user) || ""; } catch (e) { } }
        }
        document.getElementById("fbClose").addEventListener("click", function () { box.remove(); });
        document.getElementById("fbSend").addEventListener("click", sendFeedback);
    }
    function showFeedback() {
        if (state.user) return;          // the existing accounts never get the prompt
        if (fbSentRecently()) return;
        if (document.getElementById("fbBox")) return;
        buildFeedback();
    }
    function sendFeedback() {
        var box = document.getElementById("fbBox");
        if (!box) return;
        var el = document.getElementById("fbText");
        var msg = document.getElementById("fbMsg");
        var text = String(el.value || "").trim();
        var nameEl = document.getElementById("fbName");
        var who = String((nameEl && nameEl.value) || "").trim();
        if (!who) { msg.textContent = t("fb_name_empty"); if (nameEl) nameEl.focus(); return; }
        if (!text) { msg.textContent = t("fb_empty"); return; }
        var u = state.user;
        var row = {
            name: who.slice(0, 80),
            message: text.slice(0, 2000),
            page: location.pathname + location.search,
            email: (u && u.email) || null,
            user_id: (u && u.id) || null,
            ua: String(navigator.userAgent || "").slice(0, 200)
        };
        document.getElementById("fbSend").disabled = true;
        // The function stores the review and mails it to the owner in one step.
        fetch(window.WW_CONFIG.supabaseUrl + "/functions/v1/ww-feedback", {
            method: "POST",
            headers: { "Content-Type": "application/json", apikey: window.WW_CONFIG.supabaseAnonKey, Authorization: "Bearer " + window.WW_CONFIG.supabaseAnonKey },
            body: JSON.stringify(row)
        }).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); }).then(function () {
            try { localStorage.setItem(FB_KEY, String(Date.now())); } catch (e) { }
            msg.textContent = t("fb_thanks");
            el.value = "";
            setTimeout(function () { if (box.parentNode) box.remove(); }, 2200);
        }, function () { msg.textContent = t("fb_fail"); document.getElementById("fbSend").disabled = false; });
    }
    function startFeedbackLoop() {
        if (state.user) return;
        if (fbTimer) return;
        setTimeout(showFeedback, 12000);
        fbTimer = setInterval(showFeedback, 60000);
    }
    function stopFeedbackLoop() {
        if (fbTimer) { clearInterval(fbTimer); fbTimer = null; }
        var b = document.getElementById("fbBox");
        if (b) b.remove();
    }

    // The WheelWise mark: rim, W, copper hub. One geometry for the site, the favicon,
    // the app icon and the profile image, so the wheel is the same wheel everywhere.
    var MARK_PATHS = '<circle cx="50" cy="50" r="39" fill="none" stroke="currentColor" stroke-width="9"/>' +
        '<path d="M21 27 L38 66 L50 51 L62 66 L79 27" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="50" cy="50" r="8.4" fill="var(--copper)"/>';
    function markSvg(size) {
        return '<svg class="mark" width="' + size + '" height="' + size + '" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' + MARK_PATHS + '</svg>';
    }

    function renderChrome() {
        applyThemeColor();
        var top = document.getElementById("chrome-top");
        var bottom = document.getElementById("chrome-bottom");
        var dark = currentTheme() === "dark";
        var page = currentPage();
        var cmp = compareCount();
        if (top) {
            top.innerHTML =
                '<header class="nav">' +
                '<div class="wrap nav-inner">' +
                '<a class="brand" href="./" aria-label="WheelWise">' +
                markSvg(28) +
                '<span class="wordmark">WheelWise</span>' +
                '</a>' +
                '<button class="menu-btn" type="button" id="menuBtn" aria-expanded="false" aria-controls="navLinks" aria-label="' + t("menu") + '">' +
                '<span></span><span></span><span></span></button>' +
                '<nav class="nav-links" id="navLinks">' +
                navItems().map(function (n) {
                    var badge = (n.id === "compare" && cmp) ? '<span class="nav-badge">' + cmp + "</span>" : "";
                    return '<a href="' + n.href + '"' + (page === n.id ? ' class="active"' : "") + ">" + t(n.key) + badge + "</a>";
                }).join("") +
                "</nav>" +
                '<div class="nav-actions">' +
                '<button class="lang-btn" type="button" id="langBtn" aria-label="' + t("switch_lang") + '">' + (lang === "ar" ? "EN" : "العربية") + "</button>" +
                '<button class="icon-btn" type="button" id="themeBtn" aria-label="' + t(dark ? "to_light" : "to_dark") + '">' + (dark ? "\u263E" : "\u2600") + "</button>" +
                "</div></div></header>";
            var btn = document.getElementById("menuBtn");
            var links = document.getElementById("navLinks");
            if (btn && links) {
                btn.addEventListener("click", function () {
                    var open = links.classList.toggle("open");
                    btn.setAttribute("aria-expanded", open ? "true" : "false");
                });
            }
            var lb = document.getElementById("langBtn");
            if (lb) lb.addEventListener("click", function () { setLang(lang === "ar" ? "en" : "ar"); });
            var tb = document.getElementById("themeBtn");
            if (tb) tb.addEventListener("click", function () { toggleTheme(); });
        }
        if (bottom) {
            bottom.innerHTML =
                '<footer class="footer"><div class="wrap">' +
                '<div class="footer-grid">' +
                '<div class="footer-brand">' +
                '<div class="brand">' + markSvg(26) + '<span class="wordmark">WheelWise</span></div>' +
                "<p>" + t("footer_blurb") + "</p></div>" +
                "<div><h4>" + t("footer_explore") + "</h4><ul>" +
                navItems().slice(0, 4).map(function (n) { return '<li><a href="' + n.href + '">' + t(n.key) + "</a></li>"; }).join("") +
                "</ul></div>" +
                "<div><h4>" + t("footer_data") + "</h4><ul>" +
                "<li>" + t("footer_prices_from") + "</li>" +
                "<li>" + t("footer_read") + "</li>" +
                "<li>" + t("footer_currency") + "</li>" +
                "<li>" + t("footer_source") + "</li></ul></div>" +
                "<div><h4>" + t("footer_legal") + "</h4><ul>" +
                '<li><a href="privacy">' + t("privacy") + "</a></li>" +
                '<li><a href="terms">' + t("terms") + "</a></li>" +
                '<li><a href="cookies">' + t("cookies") + "</a></li>" +
                '<li><a href="about">' + t("about_site") + "</a></li>" +
                '<li><a href="mailto:wheelwise.eg@gmail.com">' + t("contact_us") + "</a></li>" +
                "</ul></div></div>" +
                '<div class="footer-bottom"><span>' + t("footer_copy") + "</span>" +
                '<span class="legal">' + t("footer_built") + "</span></div>" +
                "</div></footer>";
        }
    }

    /* ---------------- database ---------------- */

    var client = null;
    var state = { user: null, ready: null, authDone: false };

    // The Supabase library is 223KB and only a signed-in visitor needs it. It used to load on
    // every page, including a car page someone reads and leaves. Now it loads when the page
    // finds a stored session, or on the visitor's first interaction, never before.
    var sbLoading = null;
    function loadSupabase() {
        if (window.supabase && window.supabase.createClient) return Promise.resolve();
        if (sbLoading) return sbLoading;
        sbLoading = new Promise(function (resolve, reject) {
            var el = document.createElement("script");
            var giveUp = setTimeout(function () { sbLoading = null; reject(new Error("Supabase library timed out.")); }, 8000);
            el.src = "vendor/supabase-js.js?v=" + BUILD;
            el.async = true;
            el.onload = function () {
                clearTimeout(giveUp);
                var queued = pendingAuthCbs.slice();
                pendingAuthCbs.length = 0;
                queued.forEach(function (cb) { try { attachAuth(cb); } catch (e) { } });
                resolve();
            };
            el.onerror = function () { clearTimeout(giveUp); sbLoading = null; reject(new Error("Supabase library failed to load.")); };
            document.head.appendChild(el);
        });
        return sbLoading;
    }

    // A Supabase session in localStorage means this browser is very likely signed in.
    // Read it synchronously so the account chrome never flashes signed-out first;
    // authReady() then confirms or corrects it.
    var LIKELY_SIGNED_IN = (function () {
        try {
            for (var i = 0; i < localStorage.length; i++) {
                var k = localStorage.key(i);
                if (k && /^sb-.*-auth-token$/.test(k)) return true;
            }
        } catch (e) { }
        return false;
    })();

    function db() {
        if (!client) {
            if (!window.supabase || !window.supabase.createClient) throw new Error("Supabase library failed to load.");
            client = window.supabase.createClient(window.WW_CONFIG.supabaseUrl, window.WW_CONFIG.supabaseAnonKey);
        }
        return client;
    }

    // A page that draws data before any interaction still needs the library, and it used to
    // throw while the SDK was still arriving, leaving a first-time visitor on "loading".
    // Every data call now waits for it first.
    function withDb(fn) {
        return loadSupabase().then(function () { return fn(db()); });
    }

    // Nothing on the way to the first screen may wait forever. A request that never answers
    // (a stalled connection, a dropped mobile session) used to leave the page on its loading
    // mark with no error and no way out; every wait below now gives up and takes the next path.
    function withTimeout(p, ms, label) {
        return new Promise(function (resolve, reject) {
            var done = false;
            var t = setTimeout(function () {
                if (done) return;
                done = true;
                reject(new Error((label || "request") + " timed out"));
            }, ms);
            p.then(function (v) { if (!done) { done = true; clearTimeout(t); resolve(v); } },
                   function (e) { if (!done) { done = true; clearTimeout(t); reject(e); } });
        });
    }

    // Only the columns a list view needs: the table carries long text fields we do not use here.
    var LIST_COLS = "id,slug,make,model,model_year,trim,price_egp,price_official_egp,price_market_egp,body_type,fuel_type,transmission,seats,image_path,use_cases,tech_level,budget_band,power_hp,summary,price_listing_status,price_source_name";

    function cachedCars() {
        try {
            var raw = sessionStorage.getItem(CARS_KEY);
            if (!raw) return null;
            var box = JSON.parse(raw);
            if (!box || !box.at || (Date.now() - box.at) > CARS_TTL) return null;
            return box.rows;
        } catch (e) { return null; }
    }

    // A page can ask for the list more than once while the first answer is still on its way:
    // the page script, the first paint after auth, and the auth change each call it. They all
    // share one download now instead of fetching the same file three times in parallel.
    var carsInFlight = null;
    function fetchCars() {
        var hit = cachedCars();
        if (hit) return Promise.resolve(hit);
        if (carsInFlight) return carsInFlight;
        // The build writes the same rows to data/cars-list.json, so the page can render from
        // one cached file instead of a database query plus a dozen photo lookups. If that
        // file is missing or stale, the database path below still works exactly as before.
        // Revalidate rather than trust the browser copy: the file name never changes between
        // builds, so force-cache would pin whatever list a visitor first downloaded, prices and all.
        carsInFlight = withTimeout(fetch("data/cars-list.json?v=" + BUILD, { cache: "no-cache" })
            .then(function (r) { if (!r.ok) throw new Error("no static list"); return r.json(); })
            .then(function (rows) {
                if (!rows || !rows.length) throw new Error("empty static list");
                try { sessionStorage.setItem(CARS_KEY, JSON.stringify({ at: Date.now(), rows: rows })); } catch (e) { }
                return rows;
            }), 8000, "car list")
            .then(null, function () { return withTimeout(fetchCarsFromDb(), 10000, "car list from database"); });
        carsInFlight = carsInFlight.then(function (rows) { carsInFlight = null; return rows; },
            function (err) { carsInFlight = null; throw err; });
        return carsInFlight;
    }

    function fetchCarsFromDb() {
        return withDb(function (c) {
            return c.from("cars").select(LIST_COLS).order("price_egp", { ascending: true })
                .then(function (res) {
                    if (res.error) throw new Error(res.error.message);
                    var rows = res.data || [];
                    return attachHeroes(rows).then(function (withHeroes) {
                        try { sessionStorage.setItem(CARS_KEY, JSON.stringify({ at: Date.now(), rows: withHeroes })); } catch (e) { }
                        return withHeroes;
                    });
                });
        });
    }

    // The importer stores each car's photos in car_images (position 1 is the source's hero shot).
    // One extra query fills the cards that have no image_path of their own.
    // True when the photo lookup itself failed. Cards must then say the photos could not
    // be loaded, never that the cars have no photo.
    var photosUnavailable = false;

    // The photo for a car does not change between two renders of the same page, so the first
    // lookup is kept and the next pass costs nothing.
    var heroCache = {};
    function attachHeroes(rows) {
        var all = (rows || []).filter(function (r) { return r.id; }).map(function (r) { return r.id; });
        if (!all.length) return Promise.resolve(rows);
        var need = all.filter(function (id) { return !(id in heroCache); });
        if (!need.length) {
            rows.forEach(function (r) {
                var h = heroCache[r.id];
                if (h && h.url) r.hero_url = h.url;
                if (h) r.photo_count = h.count;
            });
            return Promise.resolve(rows);
        }
        // Ask in small batches: a single in(...) with every car id makes too long a URL.
        var batches = [];
        for (var i = 0; i < need.length; i += 80) batches.push(need.slice(i, i + 80));
        function one(batch, tries) {
            return db().from("car_images").select("car_id,public_url,storage_path,position").eq("hidden", false).in("car_id", batch).order("position", { ascending: true })
                .then(function (res) {
                    if (res.error && tries > 0) return one(batch, tries - 1);
                    if (res.error) throw new Error(res.error.message || "photo lookup failed");
                    return res.data || [];
                });
        }
        return Promise.all(batches.map(function (batch) {
            return one(batch, 1).then(null, function () { photosUnavailable = true; return []; });
        })).then(function (lists) {
            var map = {}, count = {};
            lists.forEach(function (data) {
                data.forEach(function (r) {
                    var u = r.public_url || r.storage_path;
                    if (!u) return;
                    if (!map[r.car_id]) map[r.car_id] = u;   // lowest visible position wins
                    count[r.car_id] = (count[r.car_id] || 0) + 1;
                });
            });
            need.forEach(function (id) { heroCache[id] = { url: map[id] || null, count: count[id] || 0 }; });
            rows.forEach(function (r) {
                var h = heroCache[r.id];
                if (h && h.url) r.hero_url = h.url;
                if (h) r.photo_count = h.count;
            });
            return rows;
        });
    }


    function fetchImages(carId) {
        if (!carId) return Promise.resolve([]);
        return withDb(function (c) { return c.from("car_images").select("public_url,storage_path,position,width,height,credit_text,credit_license,credit_license_url,source_url").eq("car_id", carId).eq("hidden", false).order("position", { ascending: true })
            .then(function (res) {
                if (res.error) return [];
                return (res.data || []).filter(function (r) { return r.public_url || r.storage_path; })
                    .map(function (r) {
                        return {
                            url: r.public_url || r.storage_path,
                            credit: r.credit_text || "",
                            license: r.credit_license || "",
                            licenseUrl: r.credit_license_url || "",
                            sourceUrl: r.source_url || ""
                        };
                    });
            }).catch(function () { return []; }); });
    }

    function sourceUrl(car) {
        return car.contactcars_model_url || car.price_source_url || "https://www.contactcars.com/en/new-cars";
    }

    function fetchCar(slug) {
        return withDb(function (c) {
            return c.from("cars").select("*").eq("slug", slug).limit(1)
                .then(function (res) {
                    if (res.error) throw new Error(res.error.message);
                    return (res.data && res.data[0]) || null;
                });
        });
    }

    // The car page used to ask for the car, wait for the answer, then ask for its photos: two
    // round trips in a row before anything was drawn. PostgREST can return the photos with the
    // car in the same answer, so the page draws after one. If the embed is ever refused, the
    // old two-step path runs instead and the page looks exactly the same.
    function carImageFrom(r) {
        return {
            url: r.public_url || r.storage_path,
            credit: r.credit_text || "",
            license: r.credit_license || "",
            licenseUrl: r.credit_license_url || "",
            sourceUrl: r.source_url || ""
        };
    }
    function fetchCarWithImages(slug) {
        var embedded = "*,car_images(public_url,storage_path,position,width,height,credit_text,credit_license,credit_license_url,source_url,hidden)";
        return withTimeout(withDb(function (c) {
            return c.from("cars").select(embedded).eq("slug", slug).limit(1)
                .then(function (res) {
                    if (res.error) throw new Error(res.error.message);
                    var car = (res.data && res.data[0]) || null;
                    if (!car) return { car: null, images: [] };
                    var rows = (car.car_images || []).filter(function (r) { return r.hidden === false && (r.public_url || r.storage_path); });
                    rows.sort(function (a, b) { return (Number(a.position) || 0) - (Number(b.position) || 0); });
                    var images = rows.map(carImageFrom);
                    delete car.car_images;
                    return { car: car, images: images };
                });
        }), 8000, "car detail").then(null, function (err) {
            // A refused embed is worth retrying the old way. A stall is not: the retry would
            // open the same two queries on the same stuck connection and only add another wait.
            if (/timed out/.test(String(err && err.message))) throw err;
            return withTimeout(fetchCar(slug), 8000, "car row").then(function (car) {
                if (!car) return { car: null, images: [] };
                return withTimeout(fetchImages(car.id), 8000, "car photos").then(function (list) { return { car: car, images: list }; });
            });
        });
    }

    // Same idea for the compare page: it renders on load, on auth and on an auth change, and
    // each pass used to repeat the same two queries for the same cars.
    var slugInFlight = {};
    function fetchCarsBySlugs(slugs) {
        if (!slugs.length) return Promise.resolve([]);
        var key = slugs.slice().sort().join("|");
        if (slugInFlight[key]) return slugInFlight[key];
        var p = withTimeout(fetchCarsBySlugsOnce(slugs), 10000, "compare cars");
        slugInFlight[key] = p.then(function (rows) { delete slugInFlight[key]; return rows; },
            function (err) { delete slugInFlight[key]; throw err; });
        return slugInFlight[key];
    }
    function fetchCarsBySlugsOnce(slugs) {
        return withDb(function (c) {
            return c.from("cars").select(LIST_COLS).in("slug", slugs)
                .then(function (res) {
                    if (res.error) throw new Error(res.error.message);
                    var rows = res.data || [];
                    return slugs.map(function (s) { return rows.filter(function (r) { return r.slug === s; })[0]; }).filter(Boolean);
                })
                // The compare table shows a photo per car, so it needs the same storage link
                // the browse list gets. Without this every compared car showed "no photo".
                .then(function (rows) { return attachHeroes(rows); });
        });
    }

    // Load the Supabase library only when there is a reason to: a stored session, a page whose
    // whole job is signing in (WW_NEEDS_AUTH), or the visitor's first interaction (a tap on save,
    // alert or account). A reader who lands, reads a car page and leaves never fetches it.
    // This runs at script load, not inside mount(), because the sign-in pages never call mount.
    (function () {
        if (LIKELY_SIGNED_IN || window.WW_NEEDS_AUTH) {
            loadSupabase().then(null, function () { });
            return;
        }
        ["pointerdown", "keydown", "touchstart"].forEach(function (ev) {
            window.addEventListener(ev, function () { loadSupabase().then(null, function () { }); },
                { once: true, passive: true });
        });
    })();

    /* ---------------- accounts ---------------- */

    function authReady() {
        if (state.ready) return state.ready;
        if (!LIKELY_SIGNED_IN && !(window.supabase && window.supabase.createClient)) {
            // No stored session and no library: this is an anonymous visitor. Nothing to check,
            // and nothing to download to find that out.
            state.authDone = true;
            state.ready = Promise.resolve(null);
            return state.ready;
        }
        state.ready = loadSupabase().then(function () { return db().auth.getSession(); }).then(function (res) {
            state.user = (res.data && res.data.session && res.data.session.user) || null;
            state.authDone = true;
            return state.user;
        }).catch(function () { state.authDone = true; return null; });
        return state.ready;
    }

    var pendingAuthCbs = [];
    function attachAuth(cb) {
        db().auth.onAuthStateChange(function (_event, session) {
            state.user = (session && session.user) || null;
            renderChrome();
            cb(state.user);
        });
    }
    function onAuth(cb) {
        // An anonymous visitor has no session to watch, so watching one must not download the
        // library. The callback is attached if and when the library is loaded for a real reason.
        if (window.supabase && window.supabase.createClient) return attachAuth(cb);
        pendingAuthCbs.push(cb);
    }

    // Egyptians type 01xxxxxxxxx, +201xxxxxxxxx or 00201xxxxxxxxx. Store E.164 (+20...).
    function normalizePhone(raw) {
        var s = String(raw || "").replace(/[\s\-().]/g, "");
        if (!s) return "";
        if (s.indexOf("+") === 0) s = s.slice(1);
        if (s.indexOf("00") === 0) s = s.slice(2);
        if (s.indexOf("20") === 0) return "+" + s;
        if (s.indexOf("0") === 0) return "+20" + s.slice(1);
        return "+20" + s;
    }

    function signUp(email, password, displayName, phone, names) {
        var redirect = location.origin + location.pathname.replace(/[^/]*$/, "") + "account";
        var meta = {};
        var name = String(displayName || "").trim();
        if (names && names.username) meta.username = String(names.username).trim().toLowerCase();
        if (names && (names.first || names.family)) {
            meta.first_name = String(names.first || "").trim();
            meta.middle_name = String(names.middle || "").trim();
            meta.family_name = String(names.family || "").trim();
            name = [meta.first_name, meta.middle_name, meta.family_name].filter(Boolean).join(" ");
        }
        if (!name) name = String(email || "").split("@")[0];
        if (name) meta.display_name = name;
        var tel = normalizePhone(phone);
        if (tel) meta.phone = tel;
        return db().auth.signUp({ email: email, password: password, options: { emailRedirectTo: redirect, data: meta } });
    }

    function resetPassword(email) {
        var redirect = location.origin + location.pathname.replace(/[^/]*$/, "") + "signin?reset=1";
        return db().auth.resetPasswordForEmail(email, { redirectTo: redirect });
    }

    function googleEnabled() {
        return !!(window.WW_CONFIG && window.WW_CONFIG.googleEnabled);
    }

    function signInWithGoogle() {
        var redirect = location.origin + location.pathname.replace(/[^/]*$/, "") + "account";
        return db().auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirect } });
    }

    // The name is stored as three parts. Old accounts keep a single display_name.
    function nameParts(user) {
        var meta = (user && user.user_metadata) || {};
        var first = String(meta.first_name || "").trim();
        var middle = String(meta.middle_name || "").trim();
        var family = String(meta.family_name || "").trim();
        if (first || middle || family) return { first: first, middle: middle, family: family };
        var whole = String(meta.display_name || meta.full_name || meta.name || "").trim();
        if (!whole) return { first: "", middle: "", family: "" };
        var bits = whole.split(/\s+/);
        if (bits.length === 1) return { first: bits[0], middle: "", family: "" };
        return { first: bits[0], middle: bits.slice(1, -1).join(" "), family: bits[bits.length - 1] };
    }

    function displayNameOf(user) {
        if (!user) return "";
        var p = nameParts(user);
        var whole = [p.first, p.middle, p.family].filter(Boolean).join(" ").trim();
        if (whole) return whole;
        var meta = user.user_metadata || {};
        return meta.display_name || meta.full_name || meta.name || String(user.email || "").split("@")[0];
    }

    function avatarOf(user) {
        var meta = (user && user.user_metadata) || {};
        return String(meta.avatar_url || "").trim();
    }

    function updateProfile(data) {
        return db().auth.updateUser({ data: data });
    }

    // Uploads to the avatars bucket under the user's own folder, then stores the public URL.
    function uploadAvatar(file) {
        var user = state.user;
        if (!user) return Promise.reject(new Error("not signed in"));
        var ext = (file.type === "image/png") ? "png" : (file.type === "image/webp" ? "webp" : "jpg");
        var path = user.id + "/avatar-" + Date.now() + "." + ext;
        return db().storage.from("avatars").upload(path, file, { cacheControl: "3600", upsert: true, contentType: file.type })
            .then(function (res) {
                if (res.error) throw res.error;
                var pub = db().storage.from("avatars").getPublicUrl(path);
                var url = pub && pub.data && pub.data.publicUrl;
                if (!url) throw new Error("no public url");
                return updateProfile({ avatar_url: url }).then(function () { return url; });
            });
    }

    // Checking the current password means signing in again with it.
    function verifyPassword(email, password) {
        return db().auth.signInWithPassword({ email: email, password: password });
    }

    function updatePassword(password) {
        return db().auth.updateUser({ password: password });
    }

    function sendResetCode(email) {
        var redirect = location.origin + location.pathname.replace(/[^/]*$/, "") + "reset";
        return db().auth.resetPasswordForEmail(email, { redirectTo: redirect });
    }

    function verifyResetCode(email, token) {
        return db().auth.verifyOtp({ email: email, token: token, type: "recovery" });
    }
    // A username or phone is resolved to the account email on the server, never guessed here.
    function loginEndpoint() {
        return (window.WW_CONFIG && window.WW_CONFIG.loginEndpoint) || "";
    }

    function loginLookup(payload) {
        var url = loginEndpoint();
        if (url) {
            return fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json", apikey: window.WW_CONFIG.supabaseAnonKey, Authorization: "Bearer " + window.WW_CONFIG.supabaseAnonKey },
                body: JSON.stringify(payload)
            }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
              .then(function (out) { if (out && out.ok) return out; return loginLookupDirect(payload); });
        }
        return loginLookupDirect(payload);
    }

    // Username availability only: a boolean, never an address.
    function loginLookupDirect(payload) {
        return db().rpc("login_available", { ident: String(payload.identifier || "").toLowerCase() }).then(function (r) {
            if (r && r.error) return { ok: false, error: "db" };
            return { ok: true, available: !!r.data };
        }).catch(function () { return { ok: false, error: "db" }; });
    }

    // Signs in with a username or phone without the address ever reaching the browser.
    // The database resolves the identifier and performs the password grant through GoTrue,
    // so the page only ever receives a session or a bare failure.
    function signInWithIdentifier(identifier, password) {
        var ident = String(identifier || "").trim();
        var pass = String(password || "");
        if (!ident || !pass) return Promise.resolve({ error: { message: "invalid" } });
        return db().rpc("login_start", { ident: ident, pass: pass }).then(function (r) {
            var ticket = r && !r.error ? r.data : 0;
            if (!ticket) return { error: { message: "invalid" } };
            var waited = 0;
            function poll() {
                return db().rpc("login_result", { ticket: ticket }).then(function (res) {
                    var out = res && !res.error ? res.data : null;
                    if (out && out.ok && out.session && out.session.access_token) {
                        return db().auth.setSession({
                            access_token: out.session.access_token,
                            refresh_token: out.session.refresh_token
                        }).then(function (sr) {
                            if (sr && sr.error) return { error: sr.error };
                            state.user = (sr.data && sr.data.session && sr.data.session.user) || null;
                            return { data: sr.data };
                        });
                    }
                    if (out && out.pending) {
                        waited += 250;
                        if (waited > 8000) return { error: { message: "invalid" } };
                        return new Promise(function (done) { setTimeout(function () { done(poll()); }, 250); });
                    }
                    return { error: { message: "invalid" } };
                });
            }
            return poll();
        }).catch(function () { return { error: { message: "network" } }; });
    }

    function verifyPassword(email, password) {
        return db().auth.signInWithPassword({ email: email, password: password });
    }

    function updatePassword(password) {
        return db().auth.updateUser({ password: password });
    }

    function sendResetCode(email) {
        var redirect = location.origin + location.pathname.replace(/[^/]*$/, "") + "reset";
        return db().auth.resetPasswordForEmail(email, { redirectTo: redirect });
    }

    function verifyResetCode(email, token) {
        return db().auth.verifyOtp({ email: email, token: token, type: "recovery" });
    }
    function signIn(email, password) {
        return db().auth.signInWithPassword({ email: email, password: password });
    }

    function signOut() { return db().auth.signOut(); }

    function requireAccount() { return !!(window.WW_CONFIG && window.WW_CONFIG.requireAccount); }

    /* ---------------- saved cars and compare (local + account) ---------------- */

    function readList(key) {
        try {
            var raw = localStorage.getItem(key);
            var arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch (e) { return []; }
    }

    function writeList(key, arr) {
        try { localStorage.setItem(key, JSON.stringify(arr)); } catch (e) { }
    }

    var COMPARE_KEY = "ww-compare";
    var SAVED_KEY = "ww-saved";

    function compareList() { return readList(COMPARE_KEY); }
    function compareCount() { return compareList().length; }
    function compareHas(slug) { return compareList().indexOf(slug) >= 0; }

    // The browser's list is the truth for the compare; the account copy is a mirror of it.
    // Every change bumps cmpRev, so a sync that read the list before the change can tell it
    // is stale and never write its old copy back over the new one.
    var cmpRev = 0;

    // Every compare write goes through one queue, so a clear always runs after an insert
    // that was already on its way instead of racing it.
    var cmpQueue = Promise.resolve();
    function cmpWrite(fn) { cmpQueue = cmpQueue.then(fn, fn); return cmpQueue; }

    // A clear has to survive a refresh even when the account delete is slow, lost or
    // refused. The marker is the epoch of a clear whose delete is not confirmed yet: while
    // it is set the account copy is never written back into this browser, and it is dropped
    // only when a select proves the account really is empty.
    var CMP_CLEARED = "ww-cmp-cleared";
    function cmpMarker() {
        try { return Number(localStorage.getItem(CMP_CLEARED) || 0) || 0; } catch (e) { return 0; }
    }
    function setCmpMarker(v) {
        try { if (v) localStorage.setItem(CMP_CLEARED, String(v)); else localStorage.removeItem(CMP_CLEARED); } catch (e) { }
    }

    function compareToggle(slug) {
        var list = compareList();
        var i = list.indexOf(slug);
        var add = i < 0;
        if (!add) list.splice(i, 1);
        else {
            if (list.length >= 3) return { ok: false, full: true };
            list.push(slug);
        }
        cmpRev++;
        writeList(COMPARE_KEY, list);
        renderChrome();
        if (state.user) {
            var uid = state.user.id;
            cmpWrite(function () {
                if (add) return db().from("compare_items").insert({ user_id: uid, car_slug: slug }).then(function () { }, function () { });
                return db().from("compare_items").delete().eq("user_id", uid).eq("car_slug", slug).then(function () { }, function () { });
            });
        }
        return { ok: true, added: add, count: list.length };
    }

    function compareClear() {
        cmpRev++;
        writeList(COMPARE_KEY, []);
        setCmpMarker(Date.now());
        renderChrome();
        if (!state.user) return Promise.resolve();
        var uid = state.user.id;
        return cmpWrite(function () {
            function empty() { return db().from("compare_items").select("car_slug").eq("user_id", uid); }
            return db().from("compare_items").delete().eq("user_id", uid).then(empty, function () { return null; })
                .then(function (res) {
                    if (!res || res.error) return;                       // delete failed: keep the marker for the next load
                    if (!((res.data || []).length)) { setCmpMarker(0); return; }
                    // Something put a row back after the delete (an insert that was in flight).
                    // Delete once more and confirm, rather than trusting the first answer.
                    return db().from("compare_items").delete().eq("user_id", uid).then(empty, function () { return null; })
                        .then(function (again) {
                            if (again && !again.error && !((again.data || []).length)) setCmpMarker(0);
                        });
                });
        });
    }

    function savedList() { return readList(SAVED_KEY); }
    function savedHas(slug) { return savedList().indexOf(slug) >= 0; }

    function savedToggle(slug) {
        var list = savedList();
        var i = list.indexOf(slug);
        if (i >= 0) {
            list.splice(i, 1);
            if (state.user) db().from("saved_cars").delete().eq("user_id", state.user.id).eq("car_slug", slug).then(function () { });
        } else {
            list.push(slug);
            if (state.user) db().from("saved_cars").insert({ user_id: state.user.id, car_slug: slug }).then(function () { });
        }
        writeList(SAVED_KEY, list);
        return { saved: i < 0, count: list.length };
    }

    // Pages that draw saved/compare state register here so they can redraw once the account copy is loaded.
    var syncHooks = [];
    function onSync(cb) { if (typeof cb === "function") syncHooks.push(cb); }

    // Mirror this browser's list into the account, then keep the account copy - except where
    // a clear is unconfirmed or the browser changed while the sync was in flight. In those two
    // cases the browser's list wins, because it is the newer truth.
    function syncAccount() {
        if (!state.user) return Promise.resolve();
        var uid = state.user.id;
        var rev = cmpRev;
        var localCmp = compareList(), localSaved = savedList();
        var cleared = cmpMarker() > 0;

        var work = [];
        // Compare first and in order: when a clear left the account copy in doubt, the account
        // rows go before the local list is mirrored in, so an old car cannot slip back between
        // the two.
        work.push(cmpWrite(function () {
            var chain = cleared
                ? db().from("compare_items").delete().eq("user_id", uid).then(function () { }, function () { })
                : Promise.resolve();
            return chain.then(function () {
                if (rev !== cmpRev) return null;                       // the browser changed while we queued
                return Promise.all(localCmp.map(function (s) {
                    return db().from("compare_items").insert({ user_id: uid, car_slug: s }).then(function () { }, function () { });
                }));
            }).then(function () {
                return db().from("compare_items").select("car_slug").eq("user_id", uid);
            });
        }));
        localSaved.forEach(function (s) { work.push(db().from("saved_cars").insert({ user_id: uid, car_slug: s }).then(function () { }, function () { })); });
        work.push(db().from("saved_cars").select("car_slug").eq("user_id", uid));

        return Promise.all(work).catch(function () { }).then(function (res) {
            var cmpRes = res[0], savedRes = res[res.length - 1];
            if (cmpRes && !cmpRes.error && rev === cmpRev) {
                var fromAccount = [];
                (cmpRes.data || []).forEach(function (r) {
                    if (r && r.car_slug && fromAccount.indexOf(r.car_slug) < 0 && fromAccount.length < 3) fromAccount.push(r.car_slug);
                });
                var same = fromAccount.length === localCmp.length && localCmp.every(function (s) { return fromAccount.indexOf(s) >= 0; });
                if (same || !cmpMarker()) writeList(COMPARE_KEY, fromAccount);
                // The account copy is now known: empty means the clear is done; equal means it
                // is just a mirror. Either way the marker has nothing left to guard.
                if (same) setCmpMarker(0);
            }
            if (savedRes && !savedRes.error) writeList(SAVED_KEY, (savedRes.data || []).map(function (r) { return r.car_slug; }));
            renderChrome();
            for (var i = 0; i < syncHooks.length; i++) { try { syncHooks[i](); } catch (e) { } }
        }).catch(function () { });
    }

    /* ---------------- car helpers ---------------- */

    function title(car) {
        return car.make + " " + car.model + " " + car.model_year + (car.trim ? " " + car.trim : "");
    }

    function shortTitle(car) { return car.make + " " + car.model + " " + car.model_year; }

    function num(v) {
        if (v === null || v === undefined || v === "") return null;
        var n = Number(v);
        return isFinite(n) ? n : null;
    }

    // Body-type silhouettes for cars with no photo, so an empty card reads as deliberate.
    var SIL_PATHS = {
        sedan: "M3 27v-4c0-3 2-4 6-5l18-3 11-6c2-1 5-2 9-2h9c4 0 7 1 10 3l9 6 13 3c3 1 5 2 5 5v3z",
        suv: "M3 27v-5c0-3 2-4 6-5l14-2 9-8c2-2 4-2 7-2h16c3 0 5 1 7 3l8 7 15 2c3 1 5 2 5 5v5z",
        hatchback: "M3 27v-4c0-3 2-4 6-5l16-3 10-6c2-1 5-2 8-2h8c4 0 7 1 10 3l10 7 12 3c3 1 5 2 5 5v2z",
        pickup: "M3 27v-5c0-3 2-4 6-4h20l8-7c2-2 4-2 7-2h14c3 0 5 1 7 3l7 6h6v9z",
        van: "M3 27v-7c0-3 2-5 6-5h14l8-8c2-2 4-2 7-2h20c3 0 5 1 7 3l10 10 14 2c3 1 5 2 5 5v2z",
        coupe: "M3 27v-4c0-3 2-4 6-5l20-3 12-6c2-1 5-2 8-2h6c4 0 7 1 10 3l12 7 14 3c3 1 5 2 5 5v2z"
    };
    var SIL_WHEELS = '<circle cx="22" cy="29" r="6"/><circle cx="78" cy="29" r="6"/>';
    function silhouette(body) {
        var d = SIL_PATHS[body] || SIL_PATHS.sedan;
        return '<svg viewBox="0 0 100 38" aria-hidden="true" focusable="false"><path d="' + d + '"/>' + SIL_WHEELS + "</svg>";
    }

    // Local photo files were collected by the same early scrape as the listing photos,
    // so their rights are unverified too. One flag turns them back on.
    var USE_LOCAL_PHOTOS = false;

    function photo(car, opts) {
        opts = opts || {};
        var src = (USE_LOCAL_PHOTOS && car.image_path) || car.hero_url;
        if (src) {
            // A photo that fails to load is not the same as a car with no photo: say which.
            // The one photo above the fold is fetched first and decoded off the main thread;
            // every other card stays lazy so a long page never pulls photos it never shows.
            return '<img src="' + escapeHtml(src) + '" alt="' + escapeHtml(title(car)) + '" ' +
                (opts.eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"') +
                ' decoding="async" data-sil="' + escapeHtml(silhouette(car.body_type)) + '" onerror="WW.photoFailed(this)">';
        }
        var note = photosUnavailable ? t("photo_unavailable") : t("no_photo");
        var aria = photosUnavailable ? note : t("no_photo_aria", { car: shortTitle(car) });
        return '<div class="photo-empty' + (opts.small ? " small" : "") + (photosUnavailable ? " photo-failed" : "") + '" role="img" aria-label="' + escapeHtml(aria) + '">' +
            '<span class="pe-sil" aria-hidden="true">' + silhouette(car.body_type) + "</span>" +
            '<span class="pe-model">' + escapeHtml(car.model) + "</span>" +
            '<span class="pe-note">' + note + "</span></div>";
    }

    // A photo that fails to load keeps the silhouette but says the photo did not load.
    // Only a record with no photo at all may say there is no photo.
    function photoFailed(img) {
        if (!img || !img.parentNode) return;
        // One retry as a plain image: no lazy loading, no stored attributes to inherit.
        if (!img.getAttribute("data-retried") && img.getAttribute("src")) {
            var again = document.createElement("img");
            again.setAttribute("data-retried", "1");
            again.setAttribute("alt", img.getAttribute("alt") || "");
            again.setAttribute("data-sil", img.getAttribute("data-sil") || "");
            again.onerror = function () { photoFailed(again); };
            again.src = img.getAttribute("src");
            img.parentNode.replaceChild(again, img);
            return;
        }
        var sil = img.getAttribute("data-sil") || "";
        var box = document.createElement("div");
        box.className = "photo-empty photo-failed";
        box.setAttribute("role", "img");
        box.setAttribute("aria-label", t("photo_failed"));
        box.innerHTML = '<span class="pe-sil" aria-hidden="true">' + sil + "</span>" +
            '<span class="pe-note">' + t("photo_failed") + "</span>";
        img.parentNode.replaceChild(box, img);
    }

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
            var prices = g.trims.map(function (x) { return num(x.price_egp); }).filter(function (v) { return v !== null; });
            g.minPrice = prices.length ? Math.min.apply(null, prices) : null;
            g.maxPrice = prices.length ? Math.max.apply(null, prices) : null;
            var off = g.trims.map(function (x) { return num(x.price_official_egp); }).filter(function (v) { return v !== null; });
            g.officialMin = off.length ? Math.min.apply(null, off) : null;
            g.officialMax = off.length ? Math.max.apply(null, off) : null;
            g.trimCount = g.trims.length;
            // The photo a visitor sees is hero_url (the storage link). image_path is the
            // local scrape and is off; picking the representative by it left the home
            // page's cards without any photo at all.
            g.rep = g.trims.filter(function (x) { return x.hero_url; })[0] ||
                g.trims.filter(function (x) { return x.image_path; })[0] || g.trims[0];
            g.body_type = firstOf(g.trims, "body_type");
            g.fuel_type = firstOf(g.trims, "fuel_type");
            g.transmission = firstOf(g.trims, "transmission");
            g.seats = firstOf(g.trims, "seats");
            g.slug = g.rep.slug;
            g.image_path = g.rep.image_path;
            g.hero_url = g.rep.hero_url;
            g.price_egp = g.minPrice;
            return g;
        });
    }

    function firstOf(rows, field) {
        for (var i = 0; i < rows.length; i++) { if (rows[i][field]) return rows[i][field]; }
        return null;
    }

    function priceRange(g) {
        if (g.minPrice === null) return t("price_on_request");
        if (g.maxPrice === null || g.maxPrice === g.minPrice) return fmtEGP(g.minPrice);
        return fmtEGP(g.minPrice) + " – " + fmtEGP(g.maxPrice);
    }

    function listPriceLine(g) {
        if (g.officialMin === null || g.officialMin === undefined) return null;
        if (g.officialMin === g.minPrice && (g.officialMax === null || g.officialMax === g.maxPrice)) return null;
        var text = (g.officialMax && g.officialMax !== g.officialMin)
            ? fmtEGP(g.officialMin) + " – " + fmtEGP(g.officialMax)
            : fmtEGP(g.officialMin);
        return t("official_list_price") + " " + text;
    }

    function bandLabel(band) {
        if (!band) return null;
        var key = "band_" + String(band).toLowerCase();
        var v = t(key);
        return v === key ? band : v;
    }


    // Derived classification: the price guide stores every high-riding car as "suv",
    // so crossovers are matched by model name. This is ours, not the source's.
    var CROSSOVER_MODELS = [
        "tiggo 4", "tiggo 4 pro", "seltos", "venue", "jolion", "x70", "cityray", "coolray",
        "kicks", "magnite", "juke", "urban cruiser", "kardian", "duster", "2008", "cs35",
        "js4", "500x", "captiva", "emzoom", "t5 evo", "zs", "ev3", "c5 aircross", "puma", "t-roc",
        "408"
    ];
    function isCrossover(car) {
        if (!car) return false;
        var m = (String(car.model || "") + " " + String(car.trim || "")).toLowerCase();
        for (var i = 0; i < CROSSOVER_MODELS.length; i++) {
            if (m.indexOf(CROSSOVER_MODELS[i]) >= 0) return true;
        }
        return false;
    }

    function bodyLabel(v) {
        if (!v) return null;
        var key = "body_" + v;
        var s = t(key);
        return s === key ? v : s;
    }

    function fuelLabel(v) {
        if (!v) return null;
        var key = "fuel_" + v;
        var s = t(key);
        return s === key ? v : s;
    }

    function gearboxLabel(v) {
        if (!v) return null;
        var key = "gb_" + v;
        var s = t(key);
        return s === key ? v : s;
    }

    function usesLabel(list) {
        if (!list || !list.length) return null;
        return list.map(function (u) { var s = t("use_" + u); return s === "use_" + u ? u : s; }).join(" · ");
    }

    /* ---------------- page boot ---------------- */

    function mount(opts) {
        applySystemTheme();
        countVisit();
        checkBuild();
        try { authReady().then(function (u) { if (!u) setTimeout(showWelcome, 1200); }); } catch (e) { }
        opts = opts || {};
        applyDirection();
        renderChrome();
        applyI18n(document);
        authReady().then(function (user) {
            renderChrome();
            if (user) return syncAccount();
        }).then(function () {
            if (opts.render) opts.render();
        }).catch(function () {
            if (opts.render) opts.render();
        });
        onAuth(function () {
            if (state.user) stopFeedbackLoop(); else startFeedbackLoop();
            if (opts.render) opts.render();
        });
        authReady().then(function (u) { if (!u) startFeedbackLoop(); });
        // Every page re-renders its own text when the language changes, otherwise JS-built
        // strings (counts, badges, meta lines) stay in the language the page was loaded in.
        onLang(function () {
            if (opts.lang) { try { opts.lang(); } catch (e) { } }
            if (opts.render) { try { opts.render(); } catch (e) { } }
        });
    }

    window.WW = {
        t: t, setLang: setLang, onLang: onLang, applyI18n: applyI18n, mount: mount,
        lang: function () { return lang; }, applySystemTheme: applySystemTheme, systemTheme: systemTheme,
        fmtEGP: fmtEGP, fmtNum: fmtNum, fmtDate: fmtDate, escapeHtml: escapeHtml, metaLine: metaLine,
        carsWord: carsWord, trimsWord: trimsWord, modelsWord: modelsWord,
        title: title, shortTitle: shortTitle, photo: photo, photoFailed: photoFailed, silhouette: silhouette, groupModels: groupModels,
        priceRange: priceRange, listPriceLine: listPriceLine, bandLabel: bandLabel,
        bodyLabel: bodyLabel, isCrossover: isCrossover, fuelLabel: fuelLabel, gearboxLabel: gearboxLabel, usesLabel: usesLabel,
        db: db, fetchCars: fetchCars, fetchCar: fetchCar, fetchCarWithImages: fetchCarWithImages, fetchCarsBySlugs: fetchCarsBySlugs, fetchImages: fetchImages, sourceUrl: sourceUrl,
        authReady: authReady, signUp: signUp, signIn: signIn, signOut: signOut, resetPassword: resetPassword,
        normalizePhone: normalizePhone, googleEnabled: googleEnabled, signInWithGoogle: signInWithGoogle, displayNameOf: displayNameOf,
        nameParts: nameParts, avatarOf: avatarOf, updateProfile: updateProfile, uploadAvatar: uploadAvatar,
        verifyPassword: verifyPassword, updatePassword: updatePassword, sendResetCode: sendResetCode, verifyResetCode: verifyResetCode, loginLookup: loginLookup, signInWithIdentifier: signInWithIdentifier,
        user: function () { return state.user; }, requireAccount: requireAccount,
        compareList: compareList, compareCount: compareCount, compareHas: compareHas,
        compareToggle: compareToggle, compareClear: compareClear,
        showWelcome: showWelcome, savedList: savedList, savedHas: savedHas, savedToggle: savedToggle, onSync: onSync,
        num: num, renderChrome: renderChrome
    };

    // Backwards-compatible aliases for pages that still use the old names.
    window.WW.formatEGP = window.WW.fmtEGP;
    window.WW.queryParam = function (n) { return new URLSearchParams(location.search).get(n); };
    window.WW.PRICE_NOTE = "\u062f\u0644\u064a\u0644 \u0623\u0633\u0639\u0627\u0631 contactcars \u2014 \u062f\u064a\u0633\u0645\u0628\u0631 2026";
    window.WW.trimCountLabel = window.WW.trimsWord;
    window.WW.matchCars = function (c, a) { return window.WWQ ? window.WWQ.matchCars(c, a) : null; };
    window.WW.scoreCars = function (c, a) { return window.WWQ ? window.WWQ.scoreCars(c, a) : []; };
    window.WW.readAnswers = function () { return window.WWQ ? window.WWQ.readAnswers() : null; };
    window.WW.raiseBudget = function (b) { return window.WWQ ? window.WWQ.raiseBudget(b) : false; };
    window.WW.resetBudget = function () { return window.WWQ ? window.WWQ.resetBudget() : false; };
    window.WW.budgetPicked = function () { return window.WWQ ? window.WWQ.budgetPicked() : null; };
    window.WW.BUDGET_LABEL = { b1: "700,000 EGP", b2: "1,000,000 EGP", b3: "1,400,000 EGP", b4: "2,000,000 EGP", b5: "3,000,000 EGP", b6: "no ceiling" };
    window.WW.toggleTheme = toggleTheme;
})();
/* ---------------- preview gate, activity log, price alerts, WhatsApp share ---------------- */
(function () {
    var W = window.WW;
    if (!W) return;
    var PREVIEW = /(^|[?&])preview=1(&|$)/.test(location.search);
    window.WW_PREVIEW = PREVIEW;
    var DOT = "\u2022";

    function reveal() {
        var nodes = document.querySelectorAll("[data-pv]");
        for (var i = 0; i < nodes.length; i++) { nodes[i].hidden = false; nodes[i].removeAttribute("data-pv"); }
    }
    if (PREVIEW) document.addEventListener("DOMContentLoaded", reveal);

    function digits(p) { return String(p || "").replace(/[^0-9]/g, ""); }
    function phoneOf(u) { var m = (u && u.user_metadata) || {}; return String(m.phone || m.phone_number || ""); }
    function maskedPhone(p) {
        var d = digits(p);
        if (!d) return "";
        var tail = d.slice(-9), cc = d.slice(0, d.length - 9);
        return (cc ? "+" + cc + " " : "") + tail.slice(0, 1) + DOT + DOT + DOT + " " + DOT + DOT + DOT + " " + DOT + DOT + DOT;
    }
    // Egypt: country code 20 plus a 10-digit mobile starting 10, 11, 12 or 15.
    function validEg(p) {
        var d = digits(p);
        if (d.indexOf("0020") === 0) d = d.slice(4);
        else if (d.indexOf("20") === 0) d = d.slice(2);
        else if (d.indexOf("0") === 0) d = d.slice(1);
        return /^1[0125][0-9]{8}$/.test(d);
    }
    function waNumber(p) {
        var d = digits(p);
        if (d.indexOf("00") === 0) d = d.slice(2);
        if (d.indexOf("20") !== 0) d = "20" + d.replace(/^0+/, "");
        return d;
    }
    window.WW_MASK_PHONE = maskedPhone;
    window.WW_VALID_EG = validEg;

    /* activity rows: the raw material for the account page's "نشاطي" section */
    function logActivity(kind, data) {
        var u = W.user(); if (!u) return;
        var row = { user_id: u.id, kind: kind };
        if (data && data.slug) row.slug = String(data.slug);
        if (data && data.query) row.query = String(data.query).slice(0, 80);
        if (data && typeof data.results === "number") row.results = data.results;
        try { W.db().from("activity").insert(row).then(function () { }, function () { }); } catch (e) { }
    }
    window.WW_LOG_ACTIVITY = logActivity;

    var lastQ = null, qTimer = null;
    function watchSearch() {
        var q = document.getElementById("q");
        if (!q || q.className.indexOf("cmp-search") < 0) return;
        q.addEventListener("input", function () {
            clearTimeout(qTimer);
            qTimer = setTimeout(function () {
                var v = String(q.value || "").trim();
                if (v.length < 2 || v === lastQ) return;
                lastQ = v;
                logActivity("search", { query: v, results: (typeof window.WW_LAST_RESULTS === "number" ? window.WW_LAST_RESULTS : null) });
            }, 1200);
        });
    }

    function paintShare(u) {
        var a = document.getElementById("waShare");
        if (!a) return;
        var span = document.getElementById("waNum"), msgEl = document.getElementById("waMsg");
        var num = phoneOf(u);
        if (!num) return;
        if (!validEg(num)) {
            a.addEventListener("click", function (e) {
                e.preventDefault();
                if (msgEl) { msgEl.textContent = W.t("wa_bad_number"); msgEl.hidden = false; }
            });
            if (span) { span.hidden = false; span.textContent = W.t("wa_bad_number"); }
            return;
        }
        var text = a.getAttribute("data-msg") || document.title;
        a.href = "https://wa.me/" + waNumber(num) + "?text=" + encodeURIComponent(text);
        if (span) { span.hidden = false; span.textContent = W.t("wa_own_number", { n: maskedPhone(num) }); }
    }

    function paintAlert(u) {
        var b = document.getElementById("alertBtn");
        if (!b || !window.WW_CAR || !window.WW_CAR.id) return;
        var msg = document.getElementById("alertMsg");
        function setState(on) {
            b.textContent = on ? W.t("alert_on") : W.t("alert_add");
            b.setAttribute("aria-pressed", on ? "true" : "false");
        }
        if (!u) {
            setState(false);
            b.addEventListener("click", function () { location.href = "signin?next=" + encodeURIComponent(location.pathname); });
            return;
        }
        W.db().from("price_alerts").select("id,active").eq("user_id", u.id).eq("car_id", window.WW_CAR.id).limit(1)
            .then(function (res) {
                var row = (res.data || [])[0] || null;
                setState(!!(row && row.active));
                b.disabled = false;
                b.addEventListener("click", function () {
                    b.disabled = true;
                    var on = b.getAttribute("aria-pressed") === "true";
                    var op;
                    if (!row) {
                        op = W.db().from("price_alerts").insert({ user_id: u.id, car_id: window.WW_CAR.id, email: u.email, active: true })
                            .select("id,active").then(function (r) { row = (r.data || [])[0] || null; });
                    } else {
                        op = W.db().from("price_alerts").update({ active: !on }).eq("id", row.id).then(function () { row.active = !on; });
                    }
                    op.then(function () {
                        setState(!on);
                        if (msg) { msg.textContent = !on ? W.t("alert_saved") : W.t("alert_removed"); msg.hidden = false; }
                    }, function () {
                        if (msg) { msg.textContent = W.t("alert_fail"); msg.hidden = false; }
                    }).then(function () { b.disabled = false; });
                });
            }, function () { b.disabled = false; });
    }

    function carTile(c, extra) {
        var sil = '<span class="act-sil" aria-hidden="true">' + (W.silhouette ? W.silhouette(c.body_type) : "") + "</span>";
        var thumb = c.hero_url
            ? '<img src="' + W.escapeHtml(c.thumb_url || c.hero_url) + '" alt="" loading="lazy" decoding="async">'
            : sil;
        return '<a class="act-car" href="car?slug=' + encodeURIComponent(c.slug) + '">' +
            '<span class="act-thumb" data-sil="' + W.escapeHtml(sil) + '">' + thumb + "</span>" +
            '<span class="act-car-text"><strong>' + W.escapeHtml(W.shortTitle(c)) + "</strong>" +
            '<span class="act-car-meta">' + W.escapeHtml(W.metaLine([W.bodyLabel(c.body_type), W.fuelLabel(c.fuel_type)])) + "</span>" +
            '<span class="act-car-price">' + W.fmtEGP(c.price_egp) + "</span></span></a>" + (extra || "");
    }

    // Same rule for the small tiles: never claim a car has no photo when the load failed.
    function fixThumbs(root) {
        if (!root) return;
        root.querySelectorAll(".act-thumb img, .lc-photo img, .photo img").forEach(function (img) {
            function fallback() { if (window.WW && window.WW.photoFailed) window.WW.photoFailed(img); }
            if (img.complete && img.naturalWidth === 0) fallback();
            else img.addEventListener("error", fallback);
        });
    }

    // Clearing quiz history: scoped to the signed-in user's own rows through their
    // session, never an id from the page. One confirmation step, nothing else touched.
    function wireQuizClear(u) {
        var btn = document.getElementById("quizClear");
        if (!btn) return;
        var box = document.getElementById("quizConfirm");
        var txt = document.getElementById("quizConfirmText");
        var yes = document.getElementById("quizClearYes");
        var no = document.getElementById("quizClearNo");
        btn.addEventListener("click", function () {
            W.db().from("quiz_results").select("id", { count: "exact", head: true }).eq("user_id", u.id)
                .then(function (res) {
                    var n = res.count || 0;
                    txt.textContent = n ? W.t("acct_quiz_clear_confirm", { n: n }) : W.t("acct_quiz_clear_none");
                    box.hidden = false;
                    yes.hidden = !n;
                    btn.hidden = true;
                }, function () { });
        });
        no.addEventListener("click", function () { box.hidden = true; btn.hidden = false; });
        yes.addEventListener("click", function () {
            yes.disabled = true;
            W.db().from("quiz_results").delete().eq("user_id", u.id)
                .then(function () {
                    return W.db().from("activity").delete().eq("user_id", u.id).eq("kind", "quiz");
                })
                .then(function () {
                    box.hidden = true; btn.hidden = false; yes.disabled = false; yes.hidden = false;
                    var list = document.getElementById("quizList");
                    if (list) list.innerHTML = '<p class="muted">' + W.t("acct_quizzes_empty") + "</p>";
                    var qb = document.getElementById("actQuiz");
                    if (qb) qb.innerHTML = '<p class="muted">' + W.t("act_quiz_empty") + "</p>";
                }, function () {
                    yes.disabled = false;
                    txt.textContent = W.t("acct_quiz_clear_fail");
                });
        });
    }

    function renderAlerts(u) {
        var box = document.getElementById("alertList");
        if (!box) return;
        W.db().from("price_alerts").select("id,car_id,active,created_at").eq("user_id", u.id).eq("active", true).order("created_at", { ascending: false }).limit(20)
            .then(function (res) {
                var rows = res.data || [];
                if (res.error || !rows.length) { box.innerHTML = '<p class="muted">' + W.t("alerts_empty") + "</p>"; return; }
                W.fetchCars().then(function (cars) {
                    var by = {}; cars.forEach(function (c) { by[c.id] = c; });
                    box.innerHTML = '<div class="act-cars">' + rows.map(function (r) {
                        var c = by[r.car_id];
                        if (!c) return "";
                        return carTile(c, '<button class="pill-btn act-x" type="button" data-unalert="' + W.escapeHtml(r.id) + '">' + W.t("alerts_stop") + "</button>");
                    }).join("") + "</div>";
                    fixThumbs(box);
                    box.querySelectorAll("[data-unalert]").forEach(function (btn) {
                        btn.addEventListener("click", function () {
                            var id = btn.getAttribute("data-unalert");
                            btn.disabled = true;
                            W.db().from("price_alerts").update({ active: false }).eq("id", id).then(function () { renderAlerts(u); }, function () { btn.disabled = false; });
                        });
                    });
                });
            }, function () { box.innerHTML = '<p class="muted">' + W.t("alerts_empty") + "</p>"; });
    }

    function renderActivity(u) {
        var viewsBox = document.getElementById("actViews");
        var searchBox = document.getElementById("actSearches");
        var quizBox = document.getElementById("actQuiz");
        if (!viewsBox && !searchBox && !quizBox) return;
        W.db().from("activity").select("kind,slug,query,created_at").eq("user_id", u.id).order("created_at", { ascending: false }).limit(40)
            .then(function (res) {
                var rows = res.data || [], seenV = {}, seenS = {}, views = [], searches = [];
                rows.forEach(function (r) {
                    if (r.kind === "viewed" && r.slug && !seenV[r.slug] && views.length < 3) { seenV[r.slug] = 1; views.push(r); }
                    if (r.kind === "search" && r.query && !seenS[r.query] && searches.length < 3) { seenS[r.query] = 1; searches.push(r); }
                });
                if (searchBox) {
                    searchBox.innerHTML = searches.length
                        ? searches.map(function (s) {
                            return '<a class="act-chip" href="cars?q=' + encodeURIComponent(s.query) + '">' +
                                '<span class="act-chip-q">' + W.escapeHtml(s.query) + "</span>" +
                                '<span class="act-chip-d">' + W.fmtDate(String(s.created_at).slice(0, 10)) + "</span></a>";
                        }).join("")
                        : '<p class="muted">' + W.t("act_searches_empty") + "</p>";
                }
                if (viewsBox) {
                    if (!views.length) { viewsBox.innerHTML = '<p class="muted">' + W.t("act_views_empty") + "</p>"; }
                    else {
                        W.fetchCars().then(function (cars) {
                            var by = {}; cars.forEach(function (c) { by[c.slug] = c; });
                            viewsBox.innerHTML = '<div class="act-cars">' + views.map(function (v) {
                                return by[v.slug] ? carTile(by[v.slug]) : "";
                            }).join("") + "</div>";
                            fixThumbs(viewsBox);
                        }, function () { viewsBox.innerHTML = '<p class="muted">' + W.t("act_views_empty") + "</p>"; });
                    }
                }
                if (quizBox) {
                    W.db().from("quiz_results").select("created_at,top_car_slug").eq("user_id", u.id).order("created_at", { ascending: false }).limit(1)
                        .then(function (q) {
                            var r = (q.data || [])[0];
                            if (!r) { quizBox.innerHTML = '<p class="muted">' + W.t("act_quiz_empty") + "</p>"; return; }
                            quizBox.innerHTML = '<div class="act-quiz"><span class="act-quiz-date">' + W.fmtDate(String(r.created_at).slice(0, 10)) + "</span>" +
                                '<span class="act-quiz-top" id="actQuizTop">' + W.t("act_quiz_top") + " " + (r.top_car_slug ? W.escapeHtml(r.top_car_slug) : W.t("na")) + "</span></div>";
                            if (r.top_car_slug) {
                                W.fetchCarsBySlugs([r.top_car_slug]).then(function (cars) {
                                    var c = cars && cars[0];
                                    if (!c) return;
                                    var el = document.getElementById("actQuizTop");
                                    if (el) el.innerHTML = W.t("act_quiz_top") + ' <a href="car?slug=' + encodeURIComponent(c.slug) + '">' + W.escapeHtml(W.shortTitle(c)) + "</a>";
                                });
                            }
                        }, function () { quizBox.innerHTML = '<p class="muted">' + W.t("act_quiz_empty") + "</p>"; });
                }
            }, function () { });
    }

    // Browser push: offered on the trim page, next to the price alert. Only a press
    // asks the browser for permission, and a visitor with no account is stored as
    // the browser plus this one trim.
    function wirePush() {
        var block = document.querySelector(".price-alert");
        if (!block || document.getElementById("pushOpt")) return;
        if (!window.WW_PUSH || !window.WW_PUSH.supported()) return;
        var wrap = document.createElement("div");
        wrap.className = "push-opt";
        wrap.id = "pushOpt";
        wrap.innerHTML = '<button class="pill-btn" type="button" id="pushBtn" aria-pressed="false"></button>' +
            '<p class="form-msg" id="pushMsg" role="status" hidden></p>' +
            '<p class="pa-note" id="pushNote"></p>';
        var note = block.querySelector(".pa-note");
        if (note) block.insertBefore(wrap, note); else block.appendChild(wrap);
        var btn = document.getElementById("pushBtn");
        var msg = document.getElementById("pushMsg");
        var noteEl = document.getElementById("pushNote");
        function labels(st) {
            // "granted" is permission without a subscription: the button still has to
            // offer to turn notifications on, not claim they already are.
            var on = st === "on";
            btn.textContent = on ? W.t("push_on") : W.t("push_btn");
            btn.setAttribute("aria-pressed", on ? "true" : "false");
            noteEl.textContent = W.t("push_note");
            if (st === "denied") {
                btn.disabled = true;
                if (msg) { msg.textContent = W.t("push_blocked"); msg.hidden = false; }
            }
        }
        W.onLang(function () { labels(btn.getAttribute("aria-pressed") === "true" ? "on" : "off"); });
        window.WW_PUSH.state().then(labels, function () { });
        btn.addEventListener("click", function () {
            var on = btn.getAttribute("aria-pressed") === "true";
            btn.disabled = true;
            var op = on ? window.WW_PUSH.disable() : window.WW_PUSH.enable(window.WW_CAR && window.WW_CAR.id);
            op.then(function () {
                if (msg) { msg.textContent = on ? W.t("push_off_msg") : W.t("push_on_msg"); msg.hidden = false; }
                return window.WW_PUSH.state();
            }).then(function (st) {
                btn.disabled = false;
                labels(st);
            }, function (err) {
                btn.disabled = false;
                var denied = String(err && err.message) === "denied";
                if (msg) { msg.textContent = denied ? W.t("push_blocked") : W.t("push_fail"); msg.hidden = false; }
                window.WW_PUSH.state().then(labels, function () { });
            });
        });
    }

    // Loaded only where the push offer lives, and only when the browser can do it.
    function loadPush() {
        if (window.WW_PUSH) return;
        // The trim page can fill its alert block after this runs, so keep asking
        // for a few seconds instead of giving up on the first look.
        if (!document.querySelector(".price-alert")) {
            loadPush.tries = (loadPush.tries || 0) + 1;
            if (loadPush.tries < 20) setTimeout(loadPush, 400);
            return;
        }
        if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return;
        // The version comes from this script's own tag, so the two files always
        // carry the same cache key as app.js itself.
        var tag = document.querySelector('script[src*="app.js"]');
        var stamp = /[?&]v=([^&]+)/.exec((tag && tag.src) || "");
        var ver = stamp ? "?v=" + stamp[1] : "";
        var first = document.createElement("script");
        first.src = "/push-config.js" + ver;
        first.onload = function () {
            var second = document.createElement("script");
            second.src = "/push.js" + ver;
            second.onload = wirePush;
            second.onerror = function () { };
            document.head.appendChild(second);
        };
        first.onerror = function () { };
        document.head.appendChild(first);
    }

    function init() {
        watchSearch();
        loadPush();
        // Registering the worker is what makes the site installable on a phone. sw.js caches
        // nothing, so this changes no page's behaviour beyond the install offer.
        try {
            if ("serviceWorker" in navigator && window.isSecureContext) {
                navigator.serviceWorker.register("/sw.js").catch(function () { });
            }
        } catch (e) { }
        W.authReady().then(function (u) {
            if (!u) return;
            if (window.WW_CAR && window.WW_CAR.slug) logActivity("viewed", { slug: window.WW_CAR.slug });
            paintShare(u);
            paintAlert(u);
            if (document.getElementById("alertList")) renderAlerts(u);
            if (document.getElementById("quizClear")) wireQuizClear(u);
            if (document.getElementById("actViews")) renderActivity(u);
        }).catch(function () { });
    }
    // A page restored from the back/forward cache is already interactive when this
    // script runs, and DOMContentLoaded never fires again for it.
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
})();
