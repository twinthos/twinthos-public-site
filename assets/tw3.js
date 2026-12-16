/* Twinthos v4 - scroll engine, CSS 3D tunnel, 3D desks ring. No dependencies. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- nav ---------- */
  var nav = document.querySelector(".nav");
  var navBtn = document.querySelector(".nav-toggle");
  if (navBtn) {
    navBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      navBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }
  function onScrollNav() { if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 24); }
  onScrollNav();

  /* ---------- reveal ---------- */
  var rvs = [].slice.call(document.querySelectorAll(".rv"));
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -5% 0px" });
    rvs.forEach(function (el) { io.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- counters ---------- */
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    if (isNaN(target)) return;
    var pad = el.getAttribute("data-pad") === "1", start = null, dur = 1400;
    function step(ts) {
      if (!start) start = ts;
      var p = clamp((ts - start) / dur, 0, 1), eased = 1 - Math.pow(1 - p, 3);
      var val = Math.round(target * eased);
      el.firstChild.nodeValue = pad ? String(val).padStart(2, "0") : String(val);
      if (p < 1) raf(step);
    }
    raf(step);
  }
  var counts = [].slice.call(document.querySelectorAll("[data-count]"));
  if (counts.length && "IntersectionObserver" in window && !reduce) {
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { animateCount(e.target); io2.unobserve(e.target); }
      });
    }, { threshold: 0.5 });
    counts.forEach(function (el) { io2.observe(el); });
  }

  /* ---------- tool tilt ---------- */
  if (!reduce && window.matchMedia("(hover: hover)").matches) {
    [].slice.call(document.querySelectorAll(".tool")).forEach(function (card) {
      var rx = 0, ry = 0, tx = 0, ty = 0, active = false, running = false;
      function loop() {
        rx += (tx - rx) * 0.14; ry += (ty - ry) * 0.14;
        card.style.transform = "perspective(900px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
        if (active || Math.abs(tx - rx) > 0.05 || Math.abs(ty - ry) > 0.05) raf(loop);
        else { rx = ry = 0; card.style.transform = ""; running = false; }
      }
      card.addEventListener("pointermove", function (ev) {
        var r = card.getBoundingClientRect();
        var px = (ev.clientX - r.left) / r.width, py = (ev.clientY - r.top) / r.height;
        card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
        tx = (0.5 - py) * 7; ty = (px - 0.5) * 9; active = true;
        if (!running) { running = true; raf(loop); }
      });
      card.addEventListener("pointerleave", function () { active = false; });
    });
  }

  /* ---------- pinned sections and tunnel ---------- */
  var gatePin = document.querySelector(".gate-pin");
  var gateSteps = [].slice.call(document.querySelectorAll(".gate-step"));
  var desksPin = document.querySelector(".desks-pin");
  var ring = document.querySelector(".ring");
  var deckNow = document.querySelector(".deck-count b");
  var cards = [].slice.call(document.querySelectorAll(".dcard"));
  var hero = document.querySelector(".hero");
  var stage = document.querySelector(".tunnel-stage");

  function progressOf(el) {
    var r = el.getBoundingClientRect(), vh = window.innerHeight || 1, total = r.height - vh;
    return total <= 0 ? 0 : clamp(-r.top / total, 0, 1);
  }

  function frame() {
    var y = window.scrollY || window.pageYOffset || 0;
    onScrollNav();

    if (stage && !reduce && hero) {
      var hp = clamp(y / (window.innerHeight || 1), 0, 1.2);
      stage.style.setProperty("--tz", (hp * 1150).toFixed(1));
      hero.style.setProperty("--hp", hp.toFixed(3));
    }

    if (gatePin && !reduce) {
      var p = progressOf(gatePin);
      gatePin.style.setProperty("--p", p.toFixed(4));
      var cuts = [0.03, 0.34, 0.64, 0.86];
      gateSteps.forEach(function (s, i) { s.classList.toggle("on", p >= cuts[i] && p < (cuts[i + 1] || 1.02)); });
    }

    if (desksPin && ring && !reduce) {
      var dp = progressOf(desksPin);
      var step = 235;
      ring.style.setProperty("--tzc", (dp * (cards.length - 1) * step).toFixed(1));
      var idx = Math.round(dp * (cards.length - 1));
      if (deckNow) deckNow.textContent = String(clamp(idx + 1, 1, cards.length)).padStart(2, "0");
      cards.forEach(function (c, i) {
        c.style.opacity = i === idx ? "1" : (i > idx ? "0.55" : "0");
      });
    }
  }

  if (!reduce) {
    var pend = false;
    var kick = function () {
      if (pend) return;
      pend = true;
      raf(function () { pend = false; frame(); });
    };
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    frame();
  }
})();
