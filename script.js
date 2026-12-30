/* AIrunsfirms. One gem, moved by the scroll. Scroll sets targets; one loop eases toward them
   and stops when the gem is off screen. */
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); }, lerp = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  var RM = matchMedia("(prefers-reduced-motion: reduce)").matches, root = document.documentElement;
  var G = window.Gem || { ok: false }, live = G.ok && !RM;
  if (live) root.classList.add("live");
  $("#yr").textContent = new Date().getFullYear();

  /* ---------- the visitor's own brief: flags and tools end up in the close ---------- */
  var flags = [], picks = [];
  var words = function (a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; };
  function brief() {
    var b = $("#brief"), t = [];
    if (flags.length) t.push("On the agenda: " + words(flags) + ".");
    if (picks.length) t.push("Built around " + words(picks.length > 4 ? picks.slice(0, 3).concat(picks.length - 3 + " more tools") : picks) + ".");
    b.hidden = !t.length; b.textContent = t.join(" ");
    var body = (flags.length ? "Where we lose time: " + words(flags) + "\n" : "") + (picks.length ? "Tools we run: " + words(picks) + "\n" : "");
    $("#mail").href = "mailto:shivansh@airunsfirms.com" + (body ? "?subject=" + encodeURIComponent("Free audit") + "&body=" + encodeURIComponent(body) : "");
  }
  function toggle(list, v) { var i = list.indexOf(v); i < 0 ? list.push(v) : list.splice(i, 1); brief(); return i < 0; }

  /* ---------- build the controls from the lists ---------- */
  var leaks = $$("#leakList li"), steps = $$("#steps li"), ring = $("#ring"), rail = $("#rail"), title = $("#leaksTitle"), flag = $("#flag");
  var ringB = leaks.map(function (li, i) {
    var b = document.createElement("button"); b.type = "button"; b.textContent = li.dataset.name;
    b.addEventListener("click", function () { jump(M.leak + M.leakLen * beat(i)); }); ring.appendChild(b); return b;
  });
  var bars = steps.map(function (li, i) {
    var b = document.createElement("button"); b.type = "button"; b.innerHTML = "<i></i><u></u>";
    b.appendChild(document.createTextNode(li.querySelector("h3").textContent));
    b.addEventListener("click", function () { jump(M.proc + M.procLen * (i + 0.72) / 5); }); rail.appendChild(b); return b;
  });
  function jump(y) { scrollTo({ top: y, behavior: "smooth" }); }
  var L0 = 0.1, L1 = 0.95; // the eight beats sit between these points of the pinned stretch
  var beat = function (i) { return L0 + (L1 - L0) * (i + 0.5) / 8; };
  flag.addEventListener("click", function () {
    if (leakOn < 0 || leakOn > 7) return;
    var on = toggle(flags, leaks[leakOn].dataset.name);
    ringB[leakOn].classList.toggle("flagged", on); flag.setAttribute("aria-pressed", on);
    pulse = 1; wake();
  });

  /* ---------- measure ---------- */
  var M = {}, vw = 0, vh = 0, small = false, P = {};
  function measure() {
    vw = root.clientWidth; vh = innerHeight; small = vw <= 860;
    var top = function (id) { var n = $(id); return n.getBoundingClientRect().top + scrollY; };
    M.leak = top("#cap"); M.leakLen = $("#cap").offsetHeight - vh;
    M.proc = top("#process"); M.procLen = $("#process").offsetHeight - vh;
    M.work = top("#work"); M.workLen = $("#work").offsetHeight - vh;
    M.stack = top("#stack"); M.cta = top("#cta"); M.ctaH = $("#cta").offsetHeight;
    if (!live) return;
    var A = G.aspect, hh = $("#gemHit").getBoundingClientRect();
    P.hero = { x: hh.left + hh.width / 2, y: hh.top + scrollY + hh.height / 2 - (small ? 14 : 10), h: small ? Math.min(hh.height * 0.86, vw * 0.95) : Math.min(vh * 0.76, hh.width * 0.98) };
    var lh = small ? Math.min(vh * 0.76, vw * 0.96 / A) : Math.min(vh * 0.71, (vw - 420) * 0.8 / A);
    P.leak = { x: vw / 2, y: vh / 2 + (small ? 20 : 26), h: lh };
    P.proc = small ? { x: vw / 2, y: 68 + 38 + (vh - 68) * 0.262, h: Math.min(vh * 0.47, vw * 1.12) } : { x: vw * 0.73, y: vh * 0.49, h: vh * 0.68 };
    P.cta = { x: vw / 2, y: M.cta + M.ctaH / 2, h: Math.min(vh * 1.62, vw * 1.62 / A) };
    var c = $("#cap").style; // set once per resize, not per frame
    c.setProperty("--gy", P.leak.y + "px"); c.setProperty("--tw", (lh * 0.485).toFixed(0) + "px"); c.setProperty("--th", (lh * 0.66).toFixed(0) + "px");
    ringB.forEach(function (b, i) {
      var a = Math.PI / 2 - i * Math.PI / 4, dx = Math.cos(a), dy = -Math.sin(a), f = i % 2 ? 1.17 : 1;
      if (small) { b.style.left = P.leak.x + dx * f * 0.8 * A * lh / 2 + "px"; b.style.top = P.leak.y + dy * f * 0.8 * lh / 2 + "px"; b.style.translate = ""; return; }
      b.style.left = P.leak.x + dx * f * (A * lh / 2 + 44) + "px"; b.style.top = P.leak.y + dy * f * (lh / 2 + 30) + "px";
      b.style.translate = (Math.abs(dx) < 0.1 ? "-50%" : dx > 0 ? "0" : "-100%") + " -50%";
    });
    G.resize();
  }

  /* ---------- scroll to scene ---------- */
  var S = G.state || {}, T = { lit: [], out: [] }, leakOn = -2, stepOn = -1, follow = 0, visible = false, spin = 0, pulse = 0;
  var drag = { on: false, x: 0, v: 0, a: 0 }, lamp = { x: 0, y: 0.2 }, nudge = { x: 0, y: 0 };
  var mix = function (a, b, t) { return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), h: lerp(a.h, b.h, t) }; };

  function setLeak(i) { // -1 title, 0..7 leaks, 8 past the end
    if (i === leakOn) return; leakOn = i;
    title.classList.toggle("on", i === -1); ring.classList.toggle("on", i > -2 && i < 8);
    leaks.forEach(function (li, k) { li.classList.toggle("on", k === i); });
    ringB.forEach(function (b, k) { b.classList.toggle("on", k === i); b.classList.toggle("done", k < i); b.setAttribute("aria-current", k === i ? "step" : "false"); });
    flag.classList.toggle("on", i >= 0 && i < 8);
    if (i >= 0 && i < 8) flag.setAttribute("aria-pressed", flags.indexOf(leaks[i].dataset.name) >= 0);
  }
  function setStep(i) {
    if (i === stepOn) return; stepOn = i;
    steps.forEach(function (li, k) { li.classList.toggle("on", k === i); li.classList.toggle("past", k < i); });
    bars.forEach(function (b, k) { b.classList.toggle("on", k === i); b.setAttribute("aria-current", k === i ? "step" : "false"); });
  }

  function aim(y) {
    var i, p, pose, leakEnd = M.leak + M.leakLen, procEnd = M.proc + M.procLen;
    T.small = 1; T.rough = 0; T.lines = 0.8; T.blow = 0; T.sweep = -2; T.face = 0; T.run = 0;
    for (i = 0; i < 8; i++) { T.lit[i] = 1; T.out[i] = 0; }
    follow = 0;
    if (y < M.leak) {                                   // hero, then the gem crosses to centre stage
      p = ease(small ? M.leak * 0.2 : 0, M.leak * 0.96, y); pose = mix(P.hero, P.leak, p); T.face = p;
      var dark = ease(0.35, 0.95, y / M.leak); T.small = 1 - dark;
      for (i = 0; i < 8; i++) T.lit[i] = 1 - dark;
      setLeak(p > 0.86 ? -1 : -2);
    } else if (y <= leakEnd) {                          // one facet per leak
      p = (y - M.leak) / M.leakLen; pose = P.leak; T.face = 1; T.small = 0;
      var f = (p - L0) / (L1 - L0) * 8, k = f < 0 ? -1 : Math.min(8, Math.floor(f));
      for (i = 0; i < 8; i++) {
        T.lit[i] = f > i ? 1 : 0; T.out[i] = i === k ? 1 : 0;
        if (flags.indexOf(leaks[i].dataset.name) >= 0 && i !== k) T.out[i] = 0.3;
      }
      if (k === 8) T.small = 1;
      setLeak(k === 8 ? 7 : k);
    } else if (y < M.proc) {                            // back to the uncut stone
      p = ease(leakEnd, M.proc, y); pose = mix(P.leak, P.proc, p); T.face = 1 - p;
      T.rough = ease(0.1, 0.6, p); T.lines = 0.8 * (1 - T.rough);
      for (i = 0; i < 8; i++) T.lit[i] = 1 - ease(0.05, 0.5, p);
      follow = 0; setLeak(p < 0.08 ? 7 : 8); setStep(0);
      bars.forEach(function (b) { b.children[1].style.transform = "scaleX(0)"; });
    } else {
      p = clamp((y - M.proc) / M.procLen, 0, 1); var q = p * 5; pose = P.proc;
      setStep(Math.min(4, Math.floor(q)));
      bars.forEach(function (b, n) { b.children[1].style.transform = "scaleX(" + clamp(q - n, 0, 1).toFixed(3) + ")"; });
      T.rough = 1 - ease(2.1, 2.6, q); T.lines = Math.max(ease(1.05, 1.5, q), 0);
      T.blow = Math.sin(ease(2.0, 2.85, q) * Math.PI) * 0.36;
      T.small = ease(3.1, 3.9, q); T.sweep = q > 3 && q < 4 ? lerp(1.15, -1.15, ease(3.05, 3.9, q)) : -2;
      for (i = 0; i < 8; i++) T.lit[i] = i === 1 ? ease(0.1, 0.35, q) : ease(-0.1, 0.05, G.kites[i].c[1] - (q > 3 ? lerp(1.15, -1.25, ease(3.05, 3.9, q)) : 2));
      T.run = ease(4, 4.4, q);
      follow = Math.max(0, y - procEnd);
      if (y > M.stack) {                                 // the close: the table becomes the room
        pose = P.cta; follow = y; T.rough = T.blow = T.run = 0; T.lines = 0.8; T.small = 1; T.sweep = -2; T.face = 1;
        T.blow = 0.9 * (1 - ease(M.cta - vh * 0.75, M.cta - vh * 0.05, y));
        for (i = 0; i < 8; i++) T.lit[i] = 1;
      }
    }
    T.x = pose.x; T.y = pose.y; T.h = pose.h; T.close = y > M.stack;
    if (y < M.leak) follow = y * (1 - ease(small ? M.leak * 0.2 : 0, M.leak * 0.96, y));
    visible = y < M.work + 40 || y > M.cta - vh;
  }

  var raf = 0, last = 0, first = true, intro = 1, slow = 0, q = 1, wasClose = false;
  function frame(now) {
    raf = 0; var gap = now - last, dt = clamp(gap / 16.7, 0.5, 3); last = now;
    if (gap < 200) { slow = slow * 0.95 + gap * 0.05; if (slow > 30 && q > 0.7) { q *= 0.85; slow = 16; G.resize(q); } } // shed pixels, not motion
    var k = 1 - Math.pow(0.86, dt), i, snap = first || wasClose !== T.close; wasClose = T.close;
    var to = function (key, r) { S[key] = snap ? T[key] : lerp(S[key], T[key], r || k); };
    S._x = snap ? T.x : lerp(S._x, T.x, k); S._y = snap ? T.y : lerp(S._y, T.y, k); to("h"); to("small", k * 0.7); to("rough"); to("lines"); to("sweep", 1);
    S._b = snap ? T.blow : lerp(S._b, T.blow, k);
    for (i = 0; i < 8; i++) {
      S.lit[i] = snap ? T.lit[i] : lerp(S.lit[i], T.lit[i], k * 0.9);
      S.out[i] = snap ? T.out[i] : lerp(S.out[i], T.out[i], k);
    }
    intro = Math.max(0, intro - dt * 0.0125); S.blow = S._b + Math.pow(intro, 2.4) * 1.5;
    pulse *= Math.pow(0.9, dt); if (leakOn >= 0 && leakOn < 8) S.out[leakOn] = Math.max(S.out[leakOn], 1) * (T.out[leakOn] ? 1 : 0) + S.out[leakOn] * (T.out[leakOn] ? 0 : 1) + pulse * 0.5;
    S.x = S._x; S.y = S._y - follow;
    // turning: pointer tilt, drag with weight, a slow sway, and a full spin once it runs
    if (!drag.on) { drag.a += drag.v * dt; drag.v *= Math.pow(0.95, dt); if (Math.abs(drag.v) < 0.012) drag.a = lerp(drag.a, Math.round(drag.a / (2 * Math.PI)) * 2 * Math.PI, 0.03 * dt); }
    S._f = snap ? T.face : lerp(S._f, T.face, k); var free = 1 - S._f;
    spin = T.run > 0 ? spin + 0.014 * T.run * dt : lerp(spin, Math.round(spin / (2 * Math.PI)) * 2 * Math.PI, 0.08 * dt);
    nudge.x = lerp(nudge.x, lamp.x, 0.07 * dt); nudge.y = lerp(nudge.y, lamp.y, 0.07 * dt);
    S.ry = Math.sin(now * 0.00055) * lerp(0.05, 0.42, free) + nudge.x * lerp(0.08, 0.35, free) + drag.a * free - 0.5 * S.rough * free + spin;
    S.rx = -nudge.y * lerp(0.06, 0.22, free) + 0.16 * free; S.rz = -0.1 * free;
    S.lx = nudge.x; S.ly = nudge.y; first = false;
    G.draw();
    if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function wake() { if (live && !raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  if (live) {
    addEventListener("pointermove", function (e) {
      if (e.pointerType !== "touch") { lamp.x = e.clientX / vw * 2 - 1; lamp.y = 1 - e.clientY / vh * 2; }
    }, { passive: true });
    var hit = $("#gemHit");
    hit.addEventListener("pointerdown", function (e) { drag.on = true; drag.x = e.clientX; drag.v = 0; hit.setPointerCapture(e.pointerId); $(".hint").classList.add("off"); });
    hit.addEventListener("pointermove", function (e) { if (!drag.on) return; var d = (e.clientX - drag.x) * 0.011; drag.x = e.clientX; drag.a += d; drag.v = lerp(drag.v, d, 0.5); });
    ["pointerup", "pointercancel"].forEach(function (n) { hit.addEventListener(n, function () { drag.on = false; }); });
    document.addEventListener("visibilitychange", wake);
  }

  /* ---------- results: drag, tap or scroll the edge across ---------- */
  var wipe = $("#wipe"), now = $(".now"), grip = $("#grip"), firms = $$("#firms button"), texts = $$(".side p"), edge = -1, touched = false, anim = 0;
  function setEdge(p) {
    p = clamp(p, 0, 1); if (p === edge) return; edge = p;
    var s = vw * 0.07, x = lerp(-s, vw + s, p);
    now.style.clipPath = "polygon(0 0," + (x + s).toFixed(1) + "px 0," + (x - s).toFixed(1) + "px 100%,0 100%)";
    grip.style.transform = "translateX(" + clamp(x - s * 0.16, 38, vw - 38).toFixed(1) + "px)";
    grip.setAttribute("aria-valuenow", Math.round(p * 100)); grip.setAttribute("aria-valuetext", p > 0.5 ? "Now" : "Before");
  }
  function play(from, to, ms, wait) {
    cancelAnimationFrame(anim); setEdge(from); if (RM) { setEdge(to); return; }
    var t0 = performance.now() + (wait || 0);
    (function step(t) { var u = clamp((t - t0) / ms, 0, 1); setEdge(lerp(from, to, u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2)); if (u < 1) anim = requestAnimationFrame(step); })(performance.now());
  }
  function firm(i) { texts.forEach(function (p) { p.classList.toggle("on", +p.dataset.f === i); }); firms.forEach(function (b, k) { b.setAttribute("aria-pressed", k === i); }); }
  firms.forEach(function (b, i) { b.addEventListener("click", function () { touched = true; firm(i); play(0, 1, 1000, 1100); }); });
  firm(0);
  grip.addEventListener("pointerdown", function (e) { touched = true; cancelAnimationFrame(anim); grip.setPointerCapture(e.pointerId); grip._on = true; });
  grip.addEventListener("pointermove", function (e) { if (grip._on) { var s = vw * 0.07; setEdge((e.clientX + s) / (vw + 2 * s)); } });
  ["pointerup", "pointercancel"].forEach(function (n) { grip.addEventListener(n, function () { grip._on = false; }); });
  grip.addEventListener("keydown", function (e) {
    var d = { ArrowRight: 0.1, ArrowUp: 0.1, ArrowLeft: -0.1, ArrowDown: -0.1, Home: -1, End: 1 }[e.key];
    if (d) { e.preventDefault(); touched = true; cancelAnimationFrame(anim); setEdge(edge + d); }
  });

  /* ---------- tools ---------- */
  ["Salesforce", "HubSpot", "Pipedrive", "Microsoft 365", "Google Workspace", "Slack", "Teams", "SharePoint", "Box", "Notion", "Airtable", "Smartsheet", "Snowflake", "BigQuery", "Postgres", "Zapier", "Make", "DocuSign", "Fireflies"].forEach(function (name) {
    var b = document.createElement("button"); b.type = "button"; b.textContent = name; b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", function () {
      b.setAttribute("aria-pressed", toggle(picks, name));
      $("#toolsOut").textContent = picks.length ? "We build inside " + words(picks) + ". Your accounts, your logins." : "If it has an API, it can be part of the system.";
    });
    $("#tools").appendChild(b);
  });

  /* ---------- the founder's photo opens like a facet ---------- */
  var photo = $("#photo"), kite = [50, 0, 50, 0, 96, 50, 96, 50, 50, 100, 50, 100, 4, 50, 4, 50], full = [10, 0, 90, 0, 100, 8, 100, 92, 90, 100, 10, 100, 0, 92, 0, 8];
  var photoSeen = false, photoU = -1;
  if (!RM) new IntersectionObserver(function (e) { photoSeen = e[0].isIntersecting; }).observe(photo);
  function openPhoto() {
    if (!photoSeen) return;
    var r = photo.getBoundingClientRect(), u = ease(vh * 0.95, vh * 0.35, r.top); if (u === photoU) return; photoU = u;
    var s = ""; for (var i = 0; i < 16; i += 2) s += (i ? "," : "") + lerp(kite[i], full[i], u).toFixed(2) + "% " + lerp(kite[i + 1], full[i + 1], u).toFixed(2) + "%";
    photo.style.clipPath = "polygon(" + s + ")";
  }

  /* ---------- nav ---------- */
  var nav = $("#nav"), burger = $("#burger"), links = $$("#links a"), secs = links.map(function (a) { return $(a.getAttribute("href")); });
  function menu(o) { document.body.classList.toggle("menu", o); burger.setAttribute("aria-expanded", o); }
  burger.addEventListener("click", function () { menu(!document.body.classList.contains("menu")); });
  links.forEach(function (a) { a.addEventListener("click", function () { menu(false); }); });
  addEventListener("keydown", function (e) { if (e.key === "Escape") menu(false); });
  var spy = new IntersectionObserver(function (es) { es.forEach(function (e) { var a = links[secs.indexOf(e.target)]; a.classList.toggle("on", e.isIntersecting); }); }, { rootMargin: "-50% 0px -49% 0px" });
  secs.forEach(function (s) { spy.observe(s); });

  /* ---------- run ---------- */
  var tick = 0, solid = null, heroText = $$(".hero-copy, .facts, .hint");
  function onScroll() {
    tick = 0; var y = scrollY;
    var so = y > 24; if (so !== solid) { solid = so; nav.classList.toggle("solid", so); }
    if (live && small && y < vh * 1.2) heroText.forEach(function (n) { n.style.opacity = 1 - ease(vh * 0.12, vh * 0.42, y); });
    if (live) { aim(y); if (visible) wake(); }
    if (!touched) setEdge(live ? ease(0.12, 0.72, (y - M.work) / M.workLen) : 1);
    if (!RM) openPhoto();
  }
  addEventListener("scroll", function () { if (!tick) tick = requestAnimationFrame(onScroll); }, { passive: true });
  var lw = 0, lh = 0;
  function remeasure() { // phones change height as the address bar moves: ignore that
    if (root.clientWidth === lw && Math.abs(innerHeight - lh) < 120 && small) return;
    lw = root.clientWidth; lh = innerHeight; first = true; edge = -1; measure(); onScroll();
  }
  addEventListener("resize", remeasure); measure(); lw = vw; lh = vh; onScroll();
  addEventListener("load", function () { measure(); onScroll(); });
  if (document.fonts) document.fonts.ready.then(function () { measure(); onScroll(); });
  if (window.ResizeObserver) new ResizeObserver(function () { measure(); onScroll(); }).observe($("#qa")); // answers change the page height
  if (scrollY > 200) intro = 0;
})();
