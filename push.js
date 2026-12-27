// WheelWise browser push.
// Nothing here runs on page load: no permission prompt, no silent subscription.
// A visitor has to press the button. The subscription is stored against the
// account when there is one, and against the browser (its endpoint plus the trim
// it was asked about) when there is not.
(function () {
    var CFG = window.WW_PUSH_CONFIG || {};
    var ANON = (window.WW_CONFIG && window.WW_CONFIG.supabaseAnonKey) || "";
    var FN = ((window.WW_CONFIG && window.WW_CONFIG.supabaseUrl) || "") + "/functions/v1/ww-push";
    var reg = null;

    function supported() {
        return !!(window.isSecureContext && "serviceWorker" in navigator && "PushManager" in window &&
            "Notification" in window && CFG.publicKey);
    }

    function b64u(value) {
        var pad = new Array(((4 - (value.length % 4)) % 4) + 1).join("=");
        var raw = atob((value + pad).replace(/-/g, "+").replace(/_/g, "/"));
        var out = new Uint8Array(raw.length);
        for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
        return out;
    }

    function bearer() {
        try {
            var client = window.WW && window.WW.db ? window.WW.db() : null;
            if (client && client.auth) {
                return client.auth.getSession().then(function (r) {
                    return (r && r.data && r.data.session && r.data.session.access_token) || ANON;
                }, function () { return ANON; });
            }
        } catch (e) { /* not signed in, or the library is still loading */ }
        return Promise.resolve(ANON);
    }

    function worker() {
        if (reg) return Promise.resolve(reg);
        return navigator.serviceWorker.register("/sw.js", { scope: "/" }).then(function () {
            return navigator.serviceWorker.ready;
        }).then(function (r) {
            reg = r;
            return r;
        });
    }

    function post(payload) {
        return bearer().then(function (token) {
            return fetch(FN, {
                method: "POST",
                headers: { "Content-Type": "application/json", apikey: ANON, Authorization: "Bearer " + token },
                body: JSON.stringify(payload)
            });
        }).then(function (res) {
            if (!res.ok) throw new Error("store " + res.status);
            return res.json().catch(function () { return {}; });
        });
    }

    function state() {
        if (!supported()) return Promise.resolve("unsupported");
        if (Notification.permission === "denied") return Promise.resolve("denied");
        return worker().then(function (r) {
            return r.pushManager.getSubscription();
        }).then(function (sub) {
            if (sub) return "on";
            return Notification.permission === "granted" ? "granted" : "off";
        }, function () { return "off"; });
    }

    function enable(carId) {
        if (!supported()) return Promise.reject(new Error("unsupported"));
        // Ask first, straight from the click: a prompt after an await loses the
        // user gesture and Chrome refuses it.
        var ask = Notification.permission === "granted" ? Promise.resolve("granted") : Notification.requestPermission();
        return ask.then(function (perm) {
            if (perm !== "granted") throw new Error("denied");
            return worker();
        }).then(function (r) {
            return r.pushManager.getSubscription().then(function (old) {
                if (old) return old;
                return r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(CFG.publicKey) });
            });
        }).then(function (sub) {
            var json = sub.toJSON();
            return post({
                endpoint: json.endpoint,
                p256dh: json.keys && json.keys.p256dh,
                auth: json.keys && json.keys.auth,
                car_id: carId || null,
                ua: String(navigator.userAgent || "").slice(0, 200)
            });
        });
    }

    function disable() {
        if (!supported()) return Promise.resolve(false);
        return worker().then(function (r) {
            return r.pushManager.getSubscription();
        }).then(function (sub) {
            if (!sub) return false;
            var endpoint = sub.endpoint;
            return sub.unsubscribe().then(function () {
                return post({ action: "remove", endpoint: endpoint });
            }).then(function () { return true; });
        });
    }

    window.WW_PUSH = { supported: supported, state: state, enable: enable, disable: disable };
})();
