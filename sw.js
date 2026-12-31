// WheelWise service worker: shows a price-alert notification and opens the trim
// page when it is tapped. It caches nothing and intercepts no requests.
self.addEventListener("install", function () {
    self.skipWaiting();
});

self.addEventListener("activate", function (event) {
    event.waitUntil(self.clients.claim());
});

// A browser will not offer to install a site whose worker has no fetch handler, so this one
// exists - and does nothing at all. It never calls respondWith, so every request still goes
// to the network exactly as it would without a worker: no page, no car list and no price can
// ever be served from a cache here. Caching would be a product decision, not a side effect of
// being installable, and a stale price is the one thing this site must never show.
self.addEventListener("fetch", function () {
    return;
});

self.addEventListener("push", function (event) {
    var data = {};
    try {
        data = event.data ? event.data.json() : {};
    } catch (e) {
        data = { body: event.data ? event.data.text() : "" };
    }
    var title = data.title || "WheelWise";
    var options = {
        body: data.body || "",
        lang: data.lang || "ar",
        dir: data.dir || "rtl",
        tag: data.tag || "wheelwise-price",
        renotify: false,
        requireInteraction: false,
        data: { url: data.url || "/" }
    };
    event.waitUntil(
        self.registration.showNotification(title, options).then(function () {
            // Tell any open tab what arrived, so the page can show it happened.
            return self.clients.matchAll({ type: "window", includeUncontrolled: true });
        }).then(function (list) {
            (list || []).forEach(function (c) {
                try {
                    c.postMessage({ type: "ww-push", title: title, body: options.body, url: options.data.url, tag: options.tag, at: new Date().toISOString() });
                } catch (e) { /* a tab that went away is not an error */ }
            });
        })
    );
});

self.addEventListener("notificationclick", function (event) {
    event.notification.close();
    var url = (event.notification.data && event.notification.data.url) || "/";
    event.waitUntil(
        self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
            var i, c;
            for (i = 0; i < list.length; i++) {
                c = list[i];
                if (c.url === url) return c.focus();
            }
            for (i = 0; i < list.length; i++) {
                c = list[i];
                if (c.url.indexOf(self.location.origin) === 0) {
                    if ("navigate" in c) {
                        return c.navigate(url).then(function (client) {
                            return client && client.focus ? client.focus() : client;
                        });
                    }
                    return c.focus();
                }
            }
            return self.clients.openWindow(url);
        })
    );
});
