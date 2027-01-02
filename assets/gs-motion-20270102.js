/* gs-motion-20270102: gacha reveal bounce + pause offscreen/hidden-tab animations (draft) */
(function () {
  if (window.__gsMotion20270102) return;
  window.__gsMotion20270102 = 1;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. gacha result reveal: bounce once when a result replaces the placeholder */
  function watchGacha() {
    var side = document.querySelector(".gacha-side");
    if (!side || side.__gsmWatched) return;
    side.__gsmWatched = 1;
    var last = "";
    new MutationObserver(function () {
      var res = side.querySelector(".result");
      if (!res) return;
      var h = res.querySelector("h3");
      var title = h ? h.textContent.trim() : "";
      if (!title || title === last) return;
      if (!res.querySelector(".bot-actions")) return;
      last = title;
      if (reduce) return;
      res.classList.remove("gsm-gacha-reveal");
      void res.offsetWidth;
      res.classList.add("gsm-gacha-reveal");
    }).observe(side, { childList: true, subtree: true, characterData: true });
  }

  /* 2. pause looping CSS animations while offscreen */
  function looping(el) {
    var cs = getComputedStyle(el);
    if (!cs.animationName || cs.animationName === "none") return false;
    return cs.animationIterationCount.split(",").some(function (v) { return v.trim() === "infinite"; });
  }
  var io = null;
  function hasLivePause() {
    return !!(window.__gsNvPerf || document.getElementById("gs-nv-perf"));
  }
  function watchLoops() {
    document.documentElement.classList.toggle("gsm-live-pause", hasLivePause());
    if (!("IntersectionObserver" in window)) return;
    if (!io) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          en.target.classList.toggle("gsm-offscreen", !en.isIntersecting);
        });
      }, { rootMargin: "80px" });
    }
    var all = document.body ? document.body.querySelectorAll("*") : [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.__gsmLoop) continue;
      if (hasLivePause() && el.matches(".cloud, .ceye")) continue;
      if (looping(el)) { el.__gsmLoop = 1; io.observe(el); }
    }
  }

  /* touch press feedback; scrolling cancels it */
  var pressSelector = ".btn, .chip, .feed-btn, .knob, .menu-btn, .nav .lang, .header .nav a, .bot-card, .prompt-tile, .way, .week-big, .action, #gs-s13b .nav a, #gs-s13b .mbtn, #gs-s13b .lang, button.shr, button.copy, button.tcopy, button.dl, button.share, button.btn, a.btn, button.chip, button.btn-ghost, button.act-open, button.star, a.tool, a.vc, a.arc, a.pillar, .tcard, .cp-btn";
  var pressed = null, pressId = null, pressX = 0, pressY = 0;
  function clearPress() {
    if (pressed) pressed.classList.remove("gsm-pressed");
    pressed = null;
    pressId = null;
  }
  var pressOpts = { capture: true, passive: true };
  document.addEventListener("pointerdown", function (e) {
    clearPress();
    if (e.pointerType !== "touch" || !e.isPrimary) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var target = e.target && e.target.closest ? e.target.closest(pressSelector) : null;
    if (!target || target.disabled || target.getAttribute("aria-disabled") === "true") return;
    pressed = target;
    pressId = e.pointerId;
    pressX = e.clientX;
    pressY = e.clientY;
    pressed.classList.add("gsm-pressed");
  }, pressOpts);
  document.addEventListener("pointermove", function (e) {
    if (pressed && e.pointerId === pressId && Math.abs(e.clientX - pressX) + Math.abs(e.clientY - pressY) > 10) clearPress();
  }, pressOpts);
  ["pointerup", "pointercancel"].forEach(function (name) {
    document.addEventListener(name, function (e) {
      if (e.pointerId === pressId) clearPress();
    }, pressOpts);
  });
  window.addEventListener("blur", clearPress);

  /* 3. pause CSS animations while the tab is hidden */
  function onVis() {
    document.documentElement.classList.toggle("gsm-tab-hidden", document.hidden);
  }
  document.addEventListener("visibilitychange", onVis);

  function start() {
    watchGacha();
    watchLoops();
    onVis();
    var t = 0;
    new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(function () { watchGacha(); watchLoops(); }, 300);
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
