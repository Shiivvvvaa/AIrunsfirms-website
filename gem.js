/* gem.js — the AIrunsfirms gem as a live WebGL2 object. No dependencies.
   A cushion brilliant cut: one table, eight kites (the eight leaks), stars and girdle facets.
   window.Gem = { ok, state, draw(), size() }. script.js writes `state`; draw() paints it.
   Kept cheap on purpose: the canvas is only as big as the gem, shaders compile off the main thread,
   and a browser with no real GPU gets no context at all (the page then uses its still version). */
(function () {
  "use strict";
  var cv = document.getElementById("gem");
  var gl = cv && cv.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
  if (gl) { // some browsers hand out a context drawn by the processor: that is the slow case, so refuse it
    var info = gl.getExtension("WEBGL_debug_renderer_info");
    if (info && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))) gl = null;
  }
  var S = {
    x: 0, y: 0, h: 600,            // centre (css px from the canvas' top left) and gem height
    rx: 0, ry: 0, rz: 0,           // rotation
    lit: [1, 1, 1, 1, 1, 1, 1, 1], // gold in each kite
    out: [0, 0, 0, 0, 0, 0, 0, 0], // how far each kite has popped forward
    small: 1,                      // gold in the smaller facets
    rough: 0, lines: 1, blow: 0,   // uncut stone, cut lines, plates flying apart
    sweep: -2,                     // height of the test light
    lx: 0, ly: 0                   // the lamp (follows the pointer)
  };
  if (!gl) { window.Gem = { ok: false, state: S }; return; }

  /* ---------- geometry ---------- */
  var SX = 0.77, PI = Math.PI;
  function pt(i, r, z) { // i in eighths of a turn, clockwise from the top
    var a = PI / 2 - i * PI / 4, c = Math.cos(a), s = Math.sin(a), n = 2.7;
    var f = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), -1 / n);
    return [c * f * r * SX, s * f * r, z];
  }
  var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; };
  var add = function (a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; };
  var cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; };
  var len = function (a) { return Math.hypot(a[0], a[1], a[2]) || 1; };
  var norm = function (a) { var l = len(a); return [a[0] / l, a[1] / l, a[2] / l]; };
  function centre(p) { var c = [0, 0, 0]; p.forEach(function (v) { c = add(c, v, 1 / p.length); }); return c; }
  function normal(p, c) {
    var n = [0, 0, 0];
    for (var i = 0; i < p.length; i++) n = add(n, cross(sub(p[i], c), sub(p[(i + 1) % p.length], c)), 1);
    n = norm(n);
    return n[0] * c[0] + n[1] * c[1] + n[2] * c[2] < 0 ? [-n[0], -n[1], -n[2]] : n;
  }
  function rough(p) { // a lumpy stone; the same point always lands in the same place
    var d = norm([p[0] / SX, p[1], p[2] * 1.4]);
    var k = 0.93 + 0.055 * Math.sin(d[0] * 3.1 + d[1] * 2.3 + 0.6) + 0.045 * Math.sin(d[1] * 5.2 - d[2] * 3.1 + 1.3)
      + 0.022 * Math.sin(d[0] * 9 + d[2] * 7 + d[1] * 6) + 0.012 * Math.sin(d[0] * 21 - d[1] * 17 + d[2] * 13);
    return [d[0] * k * 0.84, d[1] * k * 0.98, d[2] * k * 0.68];
  }
  var data = [], n = 0, seed = 7;
  var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // kind: 0 small facet, 1 kite, 2 table, 3 kite wall, 4 glowing bed under a kite
  // Each facet is subdivided so the uncut stone can be lumpy; a cut facet stays perfectly flat.
  function face(p, kind, group, gold, from) {
    var c = centre(p), nn = normal(p, c), sd = rnd(), home = from || c;
    var put = function (v) {
      var q = v[0], r = rough(q);
      data.push(q[0], q[1], q[2], nn[0], nn[1], nn[2], r[0], r[1], r[2], home[0], home[1], home[2], v[1], group, kind, gold, sd); n++;
    };
    var half = function (u, v) { return [centre([u[0], v[0]]), (u[1] + v[1]) / 2]; };
    var tri = function (x, y, z, k) {
      if (!k) { put(x); put(y); put(z); return; }
      var a = half(x, y), b = half(y, z), d = half(z, x);
      tri(x, a, d, k - 1); tri(a, y, b, k - 1); tri(d, b, z, k - 1); tri(a, b, d, k - 1);
    };
    for (var i = 0; i < p.length; i++) {
      var a = p[i], b = p[(i + 1) % p.length], ab = sub(b, a), h = len(cross(ab, sub(c, a))) / len(ab);
      tri([c, h], [a, 0], [b, 0], kind === 2 ? 2 : kind < 2 && c[2] > 0 ? 2 : kind < 2 ? 1 : 0);
    }
  }
  var T = [], K = [], G = [], M = [], L = [], N = [], i, j;
  for (i = 0; i < 8; i++) {
    T.push(pt(i, 0.62, 0.36)); K.push(pt(i + 0.5, 0.79, 0.24)); G.push(pt(i, 1, 0.0)); M.push(pt(i + 0.5, 1, 0.0));
    L.push(pt(i + 0.5, 0.42, -0.52)); N.push(0);
  }
  var kites = [];
  face(T, 2, 8, 0);
  for (i = 0; i < 8; i++) {
    j = (i + 1) % 8; var pv = (i + 7) % 8;
    var kite = [T[i], K[pv], G[i], K[i]], kc = centre(kite), kn = normal(kite, kc);
    kites.push({ c: kc, n: kn });
    face(kite, 1, i, 1);
    // walls and bed so a popped kite is a solid shard over a lit socket
    var back = kite.map(function (v) { return add(add(kc, sub(v, kc), 0.9), kn, -0.16); });
    for (var q = 0; q < 4; q++) face([kite[q], kite[(q + 1) % 4], back[(q + 1) % 4], back[q]], 3, i, 1, kc);
    face(kite.map(function (v) { return add(v, kn, -0.17); }), 4, i, 1);
    face([T[i], K[i], T[j]], 0, 8, i % 4 === 1 ? 1 : 0);
    face([K[i], G[i], M[i]], 0, 8, i % 2 ? 0 : 1);
    face([K[i], M[i], G[j]], 0, 8, i % 4 === 3 ? 1 : 0);
  }
  for (i = 0; i < 8; i++) { // the back goes last: the depth test then skips whatever the front hides
    var cu = [0, 0, -0.86];
    face([cu, L[(i + 7) % 8], G[i], L[i]], 0, 8, i % 2);
    face([L[i], G[i], M[i]], 0, 8, 0);
    face([L[i], M[i], G[(i + 1) % 8]], 0, 8, i % 2);
  }

  /* ---------- shaders ---------- */
  var VS = `#version 300 es
  layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aRP;
  layout(location=3) in vec3 aC; layout(location=4) in vec4 aI; layout(location=5) in float aS;
  uniform mat3 uR; uniform vec2 uC, uK; uniform float uRough, uBlow, uLit[9], uOut[9];
  out vec3 vN, vW, vO; out float vE; flat out float vKind, vGold, vLit, vSeed, vCy;
  const float D = 5.2;
  void main(){
    int g = int(aI.y + .5); float kind = aI.z;
    vec3 p = mix(aP, aRP, uRough), nn = aN;
    float o = kind == 1. || kind == 3. ? uOut[g] : 0.;
    if (kind >= 3.) p = mix(p, aC * .55, step(.5, uRough));      // no sockets in an uncut stone
    // the popped kite moves along its own normal
    p += vec3(aC.xy * vec2(1.3, 1.) * .16, .3) * o;
    // plates flying apart and spinning home
    float b = uBlow * (.55 + aS * .9);
    if (b > .001 && kind < 3.) {
      vec3 q = p - aC; float a = b * (aS * 5. - 2.5), ca = cos(a), sa = sin(a);
      q = vec3(q.x*ca + q.z*sa, q.y, -q.x*sa + q.z*ca); nn = vec3(nn.x*ca + nn.z*sa, nn.y, -nn.x*sa + nn.z*ca);
      p = aC + q * (1. - .25*min(b,1.)) + normalize(aC + vec3(0,0,.15)) * b * 1.5;
    }
    if (kind >= 3. && uBlow > .02) p = vec3(0.);
    vec3 w = uR * p; float iw = (D - w.z) / D;
    vN = uR * nn; vW = w; vO = p; vE = aI.x; vKind = kind; vGold = aI.w; vLit = uLit[g]; vSeed = aS; vCy = aC.y;
    gl_Position = vec4(uC * iw + w.xy * uK, -w.z * .2 * iw, iw);
  }`;
  var FS = `#version 300 es
  precision highp float;
  in vec3 vN, vW, vO; in float vE; flat in float vKind, vGold, vLit, vSeed, vCy;
  uniform float uRough, uLines, uSmall, uSweep, uOut[9]; uniform vec2 uL; uniform sampler2D uN; 
  out vec4 o;
  float side; // front and side projections blended, so the grain never smears round the edge
  vec4 nz(vec3 p){ return mix(texture(uN, p.xy * .062), texture(uN, p.zy * .062 + .37), side); }
  // a dark studio: two softboxes, a rim strip and the visitor's lamp
  float studio(vec3 r){
    vec3 lamp = normalize(vec3(uL.x * 1.5, uL.y * 1.3 + .25, 1.));
    float a = smoothstep(.35, 1., dot(r, normalize(vec3(-.7, .75, .35))));
    float b = smoothstep(.55, 1., dot(r, normalize(vec3(.85, -.25, .4)))) * .75;
    float c = smoothstep(.72, .98, dot(r, normalize(vec3(.1, -.95, .3)))) * .55;
    float d = pow(max(dot(r, lamp), 0.), 7.) * .9;
    return a + b + c + d;
  }
  vec3 gold(float t){
    vec3 c = mix(vec3(.075,.045,.016), vec3(.40,.255,.10), smoothstep(0.,.32,t));
    c = mix(c, vec3(.85,.607,.235), smoothstep(.22,.62,t));
    c = mix(c, vec3(.953,.773,.431), smoothstep(.6,.95,t));
    return mix(c, vec3(1.,.95,.82), smoothstep(.95,1.7,t));
  }
  void main(){
    vec3 V = normalize(vec3(0.,0.,5.2) - vW), N = normalize(vN);
    if (dot(N, V) < 0.) N = -N;
    vec3 Nc = normalize(N + vW * vec3(.34,.34,0.));               // a hint of curve, so light rolls across a facet
    // the far side of the stone, seen through this facet: crisp folded planes, as in a real cut gem
    vec3 rf = refract(-V, N, .62); vec2 q2 = vO.xy + rf.xy * .85;
    float an = atan(q2.y, q2.x * 1.3), sg = floor(an * 2.546 + .5), rr = length(q2 * vec2(1.3, 1.));
    float fold = abs(fract(an * 1.273 + .25) - .5) * 2., cell = sin(sg * 2.7 + floor(rr * 2.6 + fold * .9) * 4.1);
    vec3 Ni = normalize(vec3(cos(sg * .393) * .55, sin(sg * .393) * .55, .75) + vec3(cell * .3, -cell * .2, 0.));
    float inner = studio(reflect(rf, Ni)) * .7 + cell * .13;
    float s = studio(reflect(-V, Nc)) * .8 + inner * .55 + pow(1. - max(dot(N, V), 0.), 3.) * .35;
    float isT = step(1.5, vKind) * step(vKind, 2.5);
    float g = vKind == 0. ? vGold * uSmall : (vKind == 2. ? 0. : vLit);
    float swept = smoothstep(.12, 0., abs(vO.y - uSweep));
    vec3 au = gold(s * .92 + .2 + (vSeed - .5) * .14);
    vec3 onyx = vec3(.020,.018,.020) + vec3(.55,.40,.20) * pow(s, 1.6) * mix(.26, .035, isT);
    vec3 col = mix(onyx, au, clamp(g, 0., 1.));
    if (vKind == 3.) col *= .55;
    if (vKind == 4.) col = vec3(.95,.62,.2) * .55 * vLit;
    // uncut stone
    if (uRough > .001) {
      side = smoothstep(.5, .85, abs(vO.x) / (length(vO * vec3(1., .35, 1.4)) + .001));
      vec3 q = vO * 5.; vec4 n1 = nz(q), n2 = nz(q * 2.3 + 3.), n3 = nz(q * 6.);
      float a = n1.r * .5 + n2.r * .3 + n3.r * .2, b = n3.g;
      vec3 fl = normalize(cross(dFdx(vW), dFdy(vW))); if (dot(fl, V) < 0.) fl = -fl;
      vec3 bump = normalize(fl + (n2.gba - .5) * .8 + (vec3(n3.rb, .5) - .5) * .4);
      float df = max(dot(bump, normalize(vec3(-.55, .65, .55))), 0.), sp = pow(max(dot(reflect(-V, bump), normalize(vec3(-.4, .6, .6))), 0.), 18.);
      float lp = pow(max(dot(bump, normalize(vec3(uL.x*1.5, uL.y*1.3, 1.))), 0.), 4.) * .3;
      vec3 st = mix(vec3(.11,.095,.085), vec3(.47,.40,.33), smoothstep(.25,.75,a)) * (.10 + df * 1.05 + lp) + vec3(.9,.7,.42) * sp * smoothstep(.55,.8,b) * .5;
      au = mix(au, gold(.85 + s * .3), .75);
      float window = (vKind == 1. ? clamp(vLit, 0., 1.) : 0.);     // the pilot: one polished window
      col = mix(col, mix(st, au, window), uRough);
    }
    // cut lines, one device pixel or so whatever the zoom
    float w = fwidth(vE), ln = 1. - smoothstep(w * .5, w * 1.6, vE);
    if (vKind < 3.) col = mix(col, mix(vec3(.62,.44,.18), vec3(.98,.80,.47), swept + uRough*.6), ln * uLines * (.75 + uRough * .25));
    col += (vec3(1.,.82,.5) * .55 + col) * swept;
    o = vec4(pow(col, vec3(.94)), 1.);
  }`;
  function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var U = {}, ready = false, buf = new Float32Array(data); data = null;
  var par = gl.getExtension("KHR_parallel_shader_compile");
  var api = { ok: true, state: S, draw: draw, size: size, canvas: cv, kites: kites, aspect: SX, onready: null, onfail: null, get ready() { return ready; } };

  function noise() { // 64px of smooth, tiling noise in four channels
    var N = 64, C = 16, px = new Uint8Array(N * N * 4), grid = [], k, x, y;
    for (k = 0; k < C * C * 4; k++) grid.push(rnd());
    var at = function (x, y, c) { return grid[((y % C) * C + (x % C)) * 4 + c]; };
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var u = x * C / N, v = y * C / N, xi = u | 0, yi = v | 0, a = u - xi, b = v - yi; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
      for (k = 0; k < 4; k++) px[(y * N + x) * 4 + k] = 255 * ((at(xi, yi, k) * (1 - a) + at(xi + 1, yi, k) * a) * (1 - b) + (at(xi, yi + 1, k) * (1 - a) + at(xi + 1, yi + 1, k) * a) * b);
    }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  function build() {
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    (function poll() { // never ask for the result before the driver has it: asking early is what blocks the page
      if (par && !gl.isContextLost() && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) return void setTimeout(poll, 30);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn("Gem off:", gl.getProgramInfoLog(pr)); if (api.onfail) api.onfail(); return; }
      gl.useProgram(pr);
      ["uR", "uC", "uK", "uRough", "uBlow", "uLit", "uOut", "uLines", "uSmall", "uSweep", "uL"].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
      noise();
      gl.bindVertexArray(gl.createVertexArray());
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
      var off = 0;
      [3, 3, 3, 3, 4, 1].forEach(function (sz, k) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, sz, gl.FLOAT, false, 68, off); off += sz * 4; });
      gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); ready = true; if (api.onready) api.onready();
    })();
  }
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); ready = false; });
  cv.addEventListener("webglcontextrestored", build);

  // The canvas is a window of w x h css px that travels with the gem. Reallocates only when it must.
  var W = 1, H = 1, VW = 1, VH = 1;
  function size(w, h, vw, vh, dpr) {
    w = Math.ceil(Math.min(w, vw)); h = Math.ceil(Math.min(h, vh)); VW = vw; VH = vh;
    var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (w !== W || h !== H) { W = w; H = h; cv.style.width = w + "px"; cv.style.height = h + "px"; }
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; gl.viewport(0, 0, pw, ph); }
  }
  var lit = new Float32Array(9), out = new Float32Array(9), R = new Float32Array(9), at = "";
  function draw() {
    if (!ready) return;
    var ox = W >= VW ? 0 : S.x - W / 2, oy = H >= VH ? 0 : S.y - H / 2;
    var pos = "translate3d(" + ox.toFixed(1) + "px," + oy.toFixed(1) + "px,0)";
    if (pos !== at) { at = pos; cv.style.transform = pos; }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (S.y + S.h < 0 || S.y - S.h > VH) return;
    var a = Math.cos(S.rx), b = Math.sin(S.rx), c = Math.cos(S.ry), d = Math.sin(S.ry), e = Math.cos(S.rz), f = Math.sin(S.rz);
    // R = Rx * Ry * Rz, column major
    R[0] = c * e; R[1] = b * d * e + a * f; R[2] = -a * d * e + b * f;
    R[3] = -c * f; R[4] = -b * d * f + a * e; R[5] = a * d * f + b * e;
    R[6] = d; R[7] = -b * c; R[8] = a * c;
    for (var i = 0; i < 8; i++) { lit[i] = S.lit[i]; out[i] = S.out[i]; }
    gl.uniformMatrix3fv(U.uR, false, R);
    gl.uniform2f(U.uC, (S.x - ox) / W * 2 - 1, 1 - (S.y - oy) / H * 2);
    gl.uniform2f(U.uK, S.h / W, S.h / H);
    gl.uniform1f(U.uRough, S.rough); gl.uniform1f(U.uBlow, S.blow); gl.uniform1f(U.uLines, S.lines);
    gl.uniform1f(U.uSmall, S.small); gl.uniform1f(U.uSweep, S.sweep); gl.uniform2f(U.uL, S.lx, S.ly);
    gl.uniform1fv(U.uLit, lit); gl.uniform1fv(U.uOut, out);
    gl.drawArrays(gl.TRIANGLES, 0, n);
  }
  window.Gem = api; setTimeout(build, 0);
})();
