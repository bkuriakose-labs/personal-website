// bakose-labs.com: small, dependency-free motion layer.
// Without JavaScript, or with "reduce motion" on, the page shows everything at once.
(function () {
  "use strict";

  // ---------- 0. Theme switch (works even with reduced motion) ----------
  var root = document.documentElement;
  var toggle = document.querySelector(".theme-toggle");
  function label() {
    if (!toggle) return;
    var light = root.dataset.theme === "light";
    toggle.textContent = light ? "☾" : "☀";
    toggle.setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", light ? "#f7f8fa" : "#0b0f14");
  }
  if (toggle) {
    label();
    toggle.addEventListener("click", function () {
      var next = root.dataset.theme === "light" ? "dark" : "light";
      root.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch (e) { /* private mode */ }
      label();
      document.dispatchEvent(new Event("themechange"));
    });
  }

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) {
    document.documentElement.classList.remove("js");
    return;
  }

  // ---------- 1. Reveal on scroll, staggered among siblings ----------
  var groups = [
    ".hero h1", ".hero .lead", ".hero .btns",
    ".section-title",
    ".card",
    ".posts li",
    ".about p", ".facts li",
    ".xp-intro", ".stats li",
    ".sub", ".sub + .note",
    ".stack-scroll",
    ".path li",
    ".contact-list li"
  ];
  var targets = [];
  groups.forEach(function (sel) {
    document.querySelectorAll(sel).forEach(function (el) {
      var i = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.setProperty("--d", Math.min(i, 8) * 90 + "ms");
      el.classList.add("reveal");
      targets.push(el);
    });
  });
  // table rows slide in from the left, one after another
  document.querySelectorAll(".stack tbody tr").forEach(function (tr, i) {
    tr.style.setProperty("--d", 200 + i * 110 + "ms");
    tr.classList.add("reveal-row");
  });

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      if (e.target.classList.contains("stack-scroll")) {
        e.target.querySelectorAll(".reveal-row").forEach(function (r) { r.classList.add("in"); });
      }
      if (e.target.matches(".stats li")) countUp(e.target.querySelector("b"));
      io.unobserve(e.target);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
  targets.forEach(function (t) { io.observe(t); });

  // ---------- 2. Count-up numbers in the stats strip ----------
  function countUp(el) {
    if (!el || el.dataset.done) return;
    el.dataset.done = "1";
    var text = el.textContent;
    var parts = text.split(/(\d+)/); // keeps numbers and the text between them
    var start = null, dur = 1300;
    function frame(t) {
      if (start === null) start = t;
      var p = Math.min((t - start) / dur, 1);
      var ease = 1 - Math.pow(1 - p, 3);
      el.textContent = parts.map(function (s) {
        return /^\d+$/.test(s) ? String(Math.round(parseInt(s, 10) * ease)) : s;
      }).join("");
      if (p < 1) requestAnimationFrame(frame);
      else el.textContent = text;
    }
    requestAnimationFrame(frame);
    // safety net: browsers pause animation frames in background tabs
    setTimeout(function () { start = -Infinity; el.textContent = text; }, dur + 400);
  }

  // ---------- 3. Typing: hero prompt and the "how I work" terminal ----------
  function type(el, text, speed, done) {
    var i = 0;
    el.textContent = "";
    (function step() {
      el.textContent = text.slice(0, ++i);
      if (i < text.length) setTimeout(step, speed);
      else if (done) done();
    })();
  }

  var cmd = document.querySelector(".hero .cmd");
  if (cmd) {
    var word = cmd.textContent;
    cmd.textContent = "";
    setTimeout(function () { type(cmd, word, 110); }, 350);
  }

  var loop = document.querySelector(".loop");
  if (loop) {
    var items = Array.prototype.slice.call(loop.children);
    items.forEach(function (li) { li.classList.add("pending"); });
    var termObs = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      termObs.disconnect();
      var n = 0;
      (function next() {
        var li = items[n++];
        if (!li) return;
        var code = li.querySelector("code");
        var word = code.textContent;
        li.classList.remove("pending");
        li.classList.add("typing");
        type(code, word, 70, function () {
          li.classList.remove("typing");
          li.classList.add("in");
          setTimeout(next, 320);
        });
      })();
    }, { threshold: 0.35 });
    termObs.observe(loop);
  }

  // ---------- 4. Highlight the nav link of the section in view ----------
  var links = {};
  document.querySelectorAll('.nav a[href^="#"]').forEach(function (a) {
    links[a.getAttribute("href").slice(1)] = a;
  });
  var navObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var a = links[e.target.id];
      if (a) a.classList.toggle("active", e.isIntersecting);
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  Object.keys(links).forEach(function (id) {
    var s = document.getElementById(id);
    if (s) navObs.observe(s);
  });

  // ---------- 5. Hero background: data packets flowing through lanes ----------
  var canvas = document.querySelector(".hero-canvas");
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, lanes = [], packets = [], running = true, col = {};
    function readColors() {
      var cs = getComputedStyle(root);
      col.lane = cs.getPropertyValue("--lane").trim();
      col.packet = cs.getPropertyValue("--packet").trim();
      col.hot = cs.getPropertyValue("--packet-hot").trim();
    }
    readColors();
    document.addEventListener("themechange", readColors);

    function size() {
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lanes = [];
      for (var y = 28; y < H; y += 34) lanes.push(y);
      packets = [];
      var count = Math.round(W / 22);
      for (var i = 0; i < count; i++) packets.push(spawn(Math.random() * W));
    }
    function spawn(x) {
      return {
        x: x,
        lane: lanes[(Math.random() * lanes.length) | 0],
        v: 0.25 + Math.random() * 0.9,
        len: 6 + Math.random() * 26,
        hot: Math.random() < 0.07 // a few green packets: the interesting events
      };
    }
    function draw() {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1;
      ctx.strokeStyle = col.lane;
      lanes.forEach(function (y) {
        ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke();
      });
      packets.forEach(function (p, i) {
        p.x += p.v;
        if (p.x - p.len > W) packets[i] = p = spawn(-30);
        ctx.fillStyle = p.hot ? col.hot : col.packet;
        ctx.fillRect(p.x - p.len, p.lane - 1, p.len, 2);
      });
      requestAnimationFrame(draw);
    }
    size();
    window.addEventListener("resize", size);
    new IntersectionObserver(function (e) {
      var was = running;
      running = e[0].isIntersecting;
      if (running && !was) requestAnimationFrame(draw);
    }).observe(canvas);
    requestAnimationFrame(draw);
  }
})();
