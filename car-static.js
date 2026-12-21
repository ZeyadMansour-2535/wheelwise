// Wires the buttons and the photo strip on the static car pages.
document.addEventListener("DOMContentLoaded", function () {
  var W = window.WW, c = window.WW_CAR;
  if (!W || !c) return;
  // The shared chrome (nav and footer) is rendered by mount, as on every other page.
  if (typeof W.mount === "function") W.mount({ render: function () { } });

  var s = document.getElementById("saveBtn");
  function paintSave() {
    if (!s) return;
    var on = W.savedHas(c.slug);
    s.textContent = on ? W.t("car_saved") : W.t("car_save");
    s.setAttribute("aria-pressed", on ? "true" : "false");
  }
  if (s) {
    paintSave();
    s.addEventListener("click", function () { W.savedToggle(c.slug); paintSave(); });
  }

  var m = document.getElementById("cmpBtn");
  function paintCmp() {
    if (!m) return;
    var on = W.compareHas(c.slug);
    m.textContent = on ? W.t("cars_in_compare") : W.t("car_compare");
    m.setAttribute("aria-pressed", on ? "true" : "false");
  }
  if (m) {
    paintCmp();
    m.addEventListener("click", function () {
      var r = W.compareToggle(c.slug);
      if (!r.ok && r.full) { alert(W.t("cmp_full")); return; }
      paintCmp();
    });
  }

  // Signed-in lists arrive after the session is read, so repaint then.
  if (typeof W.authReady === "function") {
    W.authReady().then(function () { paintSave(); paintCmp(); }).catch(function () { });
  }

  var imgs = (c.images || []), main = document.getElementById("galleryImg");
  var count = document.querySelector(".gallery-count");
  var thumbs = document.querySelectorAll(".gallery-thumbs button");
  function show(i) {
    if (!main || !imgs[i]) return;
    main.src = imgs[i];
    if (count) count.textContent = (i + 1) + " / " + imgs.length;
    for (var k = 0; k < thumbs.length; k++) thumbs[k].classList.toggle("on", k === i);
  }
  for (var i = 0; i < thumbs.length; i++) {
    (function (k) { thumbs[k].addEventListener("click", function () { show(k); }); })(i);
  }
});
