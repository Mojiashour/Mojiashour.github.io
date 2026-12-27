/* M³ hero · 2D spacetime ribbon. Milieu (gray fabric) shapes a coupled Mind <-> Mood orbit around a walking figure. */
(function () {
  "use strict";
  var cv = document.getElementById("m3c");
  var hero = document.getElementById("m3hero");
  if (!cv || !hero || !cv.getContext) return;
  var ctx = cv.getContext("2d");
  if (!ctx) return;
  var stage = cv.parentNode;

  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgba(c, a) { return "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + Math.max(0, Math.min(1, a)).toFixed(3) + ")"; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(a, b, x) { var u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }
  function wrapA(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
  function spaced(s) { return s.toUpperCase().split("").join("\u2009"); }
  function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rnd(i) { var v = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); }

  /* elements: 0 Tree, 1 Sign, 2 Threshold, 3 Uncertainty */
  var TREE = 0, SIGN = 1, THR = 2, UNC = 3, NK = 4;
  var NAMES = ["Tree", "Sign", "Threshold", "Uncertainty"];
  var GRAY = hex("#8E95A0");
  var COLS = [hex("#3B5278"), hex("#C26D53"), GRAY]; /* Mind, Mood, Milieu */
  var MIL_L = hex("#B5BAC2"), MIL_D = hex("#5C6370"), MIL_XL = hex("#D4D8DE");
  var INK = [36, 40, 48], WHITE = [255, 255, 255];
  var FIG_FILL = "rgba(36, 40, 48, 0.78)";
  var FAM = '"Inter Tight", Inter, system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif';

  /* ---------- camera ---------- */
  var C = { px: 0, py: 0, pz: 0, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1, foc: 0, cx: 0, cy: 0 };
  function lookAt(c, px, py, pz, tx, ty, tz) {
    var fx = tx - px, fy = ty - py, fz = tz - pz, fl = Math.hypot(fx, fy, fz) || 1;
    fx /= fl; fy /= fl; fz /= fl;
    var rx = -fz, rz = fx, rl = Math.hypot(rx, rz) || 1;
    rx /= rl; rz /= rl;
    c.px = px; c.py = py; c.pz = pz; c.rx = rx; c.ry = 0; c.rz = rz;
    c.ux = -rz * fy; c.uy = rz * fx - rx * fz; c.uz = rx * fy;
    c.fx = fx; c.fy = fy; c.fz = fz;
  }
  var PX = 0, PY = 0, PD = 0, PS = 1;
  function proj(c, x, y, z) {
    var dx = x - c.px, dy = y - c.py, dz = z - c.pz;
    var xc = dx * c.rx + dy * c.ry + dz * c.rz, yc = dx * c.ux + dy * c.uy + dz * c.uz, zc = dx * c.fx + dy * c.fy + dz * c.fz;
    PD = zc;
    if (zc < 0.2) return false;
    PS = c.foc / zc; PX = c.cx + xc * PS; PY = c.cy - yc * PS;
    return true;
  }
  function hitZ(c, sx, sy, z0) {
    if (c.foc <= 1) return null;
    var a = (sx - c.cx) / c.foc, b = -(sy - c.cy) / c.foc;
    var r = [c.px, c.py, c.pz, c.fx + c.rx * a + c.ux * b, c.fy + c.ry * a + c.uy * b, c.fz + c.rz * a + c.uz * b];
    if (Math.abs(r[5]) < 1e-4) return null;
    var t = (z0 - r[2]) / r[5];
    if (t <= 0) return null;
    return [r[0] + r[3] * t, r[1] + r[4] * t];
  }

  /* ---------- world ---------- */
  var P = { speed: 1.0, spawn: 10.5, intro: 7, lat0: -1.5, lat1: 0.2, behind: -9 };
  var W = { cues: [], steps: [], S: 0, ph: 0, t: 0, timer: 0 };
  var T = { on: false, x: 0, z: 0, amt: 0, nudge: 0 };
  function grow(c) { var g = clamp((W.t - c.born) / 1.2, 0, 1); return g * g * (3 - 2 * g); }
  function randLat() { return P.lat0 + Math.random() * (P.lat1 - P.lat0); }
  function addCue(k, z, lat) {
    W.cues.push({ k: k, z: z, lat: lat, born: W.t, kicked: false });
    if (W.cues.length > 10) {
      var far = 0;
      for (var i = 1; i < W.cues.length; i++) if (W.cues[i].z > W.cues[far].z) far = i;
      W.cues.splice(far, 1);
    }
  }
  function cueShape(k, dx, dz, t) {
    var r2 = dx * dx + dz * dz;
    if (k === TREE) return 0.42 * Math.exp(-(dx * dx) / 4.5) * Math.exp(-(dz * dz) / 14) - 0.14 * Math.exp(-r2 / 0.3) + 0.04 * Math.sin(dx * 2.2 - t * 0.7) * Math.exp(-r2 / 6);
    if (k === SIGN) return -0.6 * Math.exp(-r2 / 0.35) - 0.12 * Math.exp(-r2 / 2.5);
    if (k === THR) return -0.32 * Math.exp(-(dx * dx) / 0.6) * Math.exp(-(dz * dz) / 18);
    var ax = dx - 0.6, az = dz + 0.7, bx = dx + 0.55, bz = dz - 0.6;
    return 0.5 * Math.exp(-(ax * ax + az * az) / 0.55) - 0.5 * Math.exp(-(bx * bx + bz * bz) / 0.55) + 0.12 * Math.sin(dx * 3.2 - dz * 1.7 + t * 2.4) * Math.exp(-r2 / 3.5) + 0.08 * Math.sin(dz * 4 + t * 1.6) * Math.exp(-(dx * dx) / 1.2);
  }
  function pinchAt(X) {
    var p = 0;
    for (var i = 0; i < W.cues.length; i++) { var c = W.cues[i]; if (c.k !== THR) continue; var dx = X - c.z; p += 0.5 * Math.exp(-(dx * dx) / 3.4) * grow(c); }
    return clamp(p, -0.5, 0.6);
  }
  function uncAt(X) {
    var a = 0;
    for (var i = 0; i < W.cues.length; i++) { var c = W.cues[i]; if (c.k !== UNC) continue; var dx = X - c.z; a += Math.exp(-(dx * dx) / 1.6) * grow(c); }
    return Math.min(1, a);
  }
  function fabricH(X, Z, well) {
    var h = 0, i;
    for (i = 0; i < W.cues.length; i++) {
      var c = W.cues[i], dx = X - c.z;
      if (dx > 7 || dx < -7) continue;
      h += cueShape(c.k, dx, Z - c.lat, W.t) * grow(c);
    }
    h -= well * Math.exp(-(X * X + Z * Z) / 0.45);
    for (i = 0; i < W.steps.length; i++) {
      var s = W.steps[i], age = W.t - s.t;
      if (age > 2.4 || age < 0) continue;
      var fx = s.x - (W.S - s.s), r = Math.hypot(X - fx, Z - s.z), d = r - age * 1.35;
      h -= 0.085 * Math.exp(-age * 1.5) * Math.exp(-d * d * 5) * Math.cos(d * 6);
    }
    if (T.on) { var tx = X - T.x, tz = Z - T.z; h -= 0.4 * T.amt * Math.exp(-(tx * tx + tz * tz) / 0.6); }
    h += 0.028 * Math.sin((X + W.S) * 0.75 - W.t * 0.5) * Math.cos(Z * 0.55 + W.t * 0.2);
    if (IN.on && IN.rip >= 0) { var rd = Math.hypot(X, Z) - IN.rip; h += 0.16 * IN.ripA * Math.exp(-rd * rd * 1.6) * Math.cos(rd * 3.2); }
    return h;
  }

  /* ---------- coupled Mind <-> Mood orbit ---------- */
  var TR = 96;
  function makeBody(r, tilt, om, th, yc, prec) { return { r: r, vr: 0, tilt: tilt, vt: 0, e: 0.08, om: om, th: th, prec: prec, yc: yc, tr: new Float32Array(TR * 4), head: 0, n: 0, pos: [0, yc, r] }; }
  function bodyPos(b, th, t, wob, out) {
    var a = b.r * (1 + wob * (0.6 * Math.sin(t * 2.3 + b.yc * 7) + 0.4 * Math.sin(t * 3.7 + b.yc * 3)));
    var e = clamp(b.e, 0, 0.8), u = a * (Math.cos(th) - e), v = a * Math.sqrt(1 - e * e) * Math.sin(th);
    var y = v * Math.sin(b.tilt), z = v * Math.cos(b.tilt), cp = Math.cos(b.prec), sp = Math.sin(b.prec);
    out[0] = u * cp - z * sp; out[1] = b.yc + y + wob * 0.25 * Math.sin(t * 1.9 + th); out[2] = u * sp + z * cp;
  }
  var O = { m: makeBody(0.58, 0.38, 1.7, 0, 1.74, 0.3), o: makeBody(0.84, -0.28, 1.15, 2.5, 1.3, 0.3), env: [0, 0, 0, 0], K: 1.2, coh: 1, ten: 0, tempo: 1, wob: 0.02 };
  bodyPos(O.m, O.m.th, 0, O.wob, O.m.pos); bodyPos(O.o, O.o.th, 0, O.wob, O.o.pos);
  function pushTrail(b, S) { var i = b.head * 4; b.tr[i] = b.pos[0]; b.tr[i + 1] = b.pos[1]; b.tr[i + 2] = b.pos[2]; b.tr[i + 3] = S; b.head = (b.head + 1) % TR; if (b.n < TR) b.n++; }
  function stepOrbit(dt) {
    var m = O.m, o = O.o, raw = [0, 0, 0, 0], i, k;
    for (i = 0; i < W.cues.length; i++) {
      var c = W.cues[i];
      raw[c.k] += Math.exp(-((c.z - 0.2) * (c.z - 0.2)) / 9.7) * Math.exp(-(c.lat * c.lat) / 12) * grow(c);
      if (!c.kicked && c.z < 1.2) {
        c.kicked = true;
        if (c.k === TREE) m.vr += 0.3;
        else if (c.k === SIGN) m.vt -= 0.8 * Math.sign(m.tilt || 1);
        else if (c.k === THR) m.vr -= 1.2;
        else { m.vr += 0.9; m.vt += 1.4; m.th += 0.4; }
      }
    }
    var ka = Math.min(1, dt * 3);
    for (k = 0; k < NK; k++) O.env[k] += (Math.min(1, raw[k]) - O.env[k]) * ka;
    var R = O.env[TREE], D = Math.min(1, R * 0.35), L = O.env[SIGN], Cc = O.env[THR], A = O.env[UNC];
    o.yc += (1.3 - o.yc) * Math.min(1, dt * 1.5);
    m.yc += (1.74 - m.yc) * Math.min(1, dt * 1.5);
    var rMt = 0.58 * (1 + 0.4 * D - 0.1 * L + 0.25 * A - 0.45 * Cc + 0.32 * R);
    var rOt = 0.84 * (1 + 0.35 * D - 0.02 * L + 0.12 * A - 0.45 * Cc + 0.4 * R);
    var tMt = 0.38 * (1 - 0.6 * D - 0.75 * L - 0.55 * R + 0.25 * Cc) + 0.6 * A;
    var tOt = -0.28 * (1 - 0.5 * D - 0.3 * L - 0.6 * R) - 0.3 * A;
    var eMt = clamp(0.08 + 0.48 * A - 0.08 * L - 0.07 * R - 0.05 * D, 0, 0.7);
    var eOt = clamp(0.1 + 0.22 * A - 0.08 * R - 0.06 * D, 0, 0.6);
    var wMt = 1.7 * (1 - 0.3 * D + 0.05 * L + 0.38 * A + 0.3 * Cc - 0.38 * R);
    var wOt = 1.15 * (1 - 0.25 * D + 0.62 * A + 0.32 * Cc - 0.38 * R);
    var Kt = Math.max(0.08, 1.2 + 0.6 * D + 2.2 * L - 1.5 * A + 0.7 * Cc + 1.6 * R);
    var wobT = Math.max(0, 0.02 + 0.2 * A + 0.03 * Cc - 0.02 * R - 0.01 * D);
    var tempoT = 1 - 0.22 * D + 0.04 * L - 0.12 * A - 0.06 * Cc - 0.24 * R;
    var rho = 1.45, cM = 5.5 * (1 + R), cO = 2.0 * (1 + 1.5 * R + 0.5 * L);
    if (T.nudge > 0) { m.vr -= T.nudge * 3 * dt; m.vt += T.nudge * 4 * dt * (T.z >= 0 ? 1 : -1); }
    var aMr = 11 * (rMt - m.r) + 2.4 * (o.r / rho - m.r) - cM * m.vr;
    var aOr = 3.6 * (rOt - o.r) + 4.8 * (m.r * rho - o.r) - cO * o.vr;
    var aMt = 9 * (tMt - m.tilt) + 1.6 * (-o.tilt / 0.75 - m.tilt) - cM * m.vt;
    var aOt = 3 * (tOt - o.tilt) + 3.8 * (-0.75 * m.tilt - o.tilt) - cO * o.vt;
    m.vr += aMr * dt; o.vr += aOr * dt; m.vt += aMt * dt; o.vt += aOt * dt;
    m.r = clamp(m.r + m.vr * dt, 0.22, 1.6); o.r = clamp(o.r + o.vr * dt, 0.3, 2.0);
    m.tilt = clamp(m.tilt + m.vt * dt, -1.4, 1.4); o.tilt = clamp(o.tilt + o.vt * dt, -1.4, 1.4);
    m.e += (eMt - m.e) * ka;
    o.e += (eOt * 0.6 + m.e * 0.5 - o.e) * Math.min(1, dt * 1.4);
    m.om += (wMt - m.om) * ka;
    o.om += (wOt + 0.35 * (m.om - wMt) - o.om) * Math.min(1, dt * 1.3);
    O.K += (Kt - O.K) * Math.min(1, dt * 2);
    O.wob += (wobT - O.wob) * Math.min(1, dt * 2);
    O.tempo += (tempoT - O.tempo) * Math.min(1, dt * 1.2);
    var d0 = 2.5, noise = A * 0.9 * Math.sin(W.t * 1.7) * Math.sin(W.t * 0.63 + 1);
    var dm = m.om / (1 - clamp(m.e, 0, 0.8) * Math.cos(m.th)) + O.K * 0.5 * Math.sin(o.th - m.th - d0) + noise;
    var dO = o.om / (1 - clamp(o.e, 0, 0.8) * Math.cos(o.th)) + O.K * 0.75 * Math.sin(m.th - o.th + d0) - noise * 0.6;
    m.th += dm * dt; o.th += dO * dt;
    if (m.th > 1000) m.th -= Math.PI * 300;
    if (o.th > 1000) o.th -= Math.PI * 300;
    m.prec += dt * (0.1 + 0.55 * A);
    o.prec += dt * (0.1 - 0.35 * A) + wrapA(m.prec - o.prec) * dt * (0.6 + 0.8 * L + 0.8 * R);
    O.coh += (Math.cos(o.th - m.th - d0) - O.coh) * Math.min(1, dt * 2);
    bodyPos(m, m.th, W.t, O.wob, m.pos); bodyPos(o, o.th, W.t, O.wob, o.pos);
    var dist = Math.hypot(m.pos[0] - o.pos[0], m.pos[1] - o.pos[1], m.pos[2] - o.pos[2]);
    var tt = clamp((Math.abs(dist - 1.42) / 1.42) * 1.3 + 0.6 * Cc + 0.22 * A - 0.15 * R, 0, 1);
    O.ten += (tt - O.ten) * Math.min(1, dt * 4);
    if (IN.on && IN.mind < 0.6) m.n = 0;
    if (IN.on && IN.mood < 0.6) o.n = 0;
    pushTrail(m, W.S); pushTrail(o, W.S);
  }

  /* ---------- walking figure (organic silhouette) ---------- */
  var NJ = 19, J = new Float64Array(NJ * 3), JX = new Float64Array(NJ), JY = new Float64Array(NJ), JS = new Float64Array(NJ);
  function setJ(i, x, y, z) { J[i * 3] = x; J[i * 3 + 1] = y; J[i * 3 + 2] = z; }
  function pose(ph, t) {
    var L1 = 0.47, L2 = 0.46, L3 = 0.29, L4 = 0.27, yawP = 0.07 * Math.sin(ph), sway = 0.018 * Math.sin(ph), leg = [], minY = 0, s;
    for (s = 0; s < 2; s++) {
      var p = ph + s * Math.PI, side = s === 0 ? -1 : 1, a = 0.3 * Math.sin(p), cp = Math.cos(p + Math.PI / 4);
      var kn = 0.06 + 0.6 * (cp > 0 ? cp * cp : 0);
      var hx = -side * 0.085 * Math.sin(yawP), hz = side * 0.085 * Math.cos(yawP) + sway;
      var kx = hx + L1 * Math.sin(a), ky = -L1 * Math.cos(a);
      var ax = kx + L2 * Math.sin(a - kn), ay = ky - L2 * Math.cos(a - kn);
      var tm = Math.max(0, -Math.sin(p - 0.4)), fa = 0.18 * Math.sin(p) - 0.32 * tm * tm;
      var tx = ax + 0.18 * Math.cos(fa), ty = ay + 0.18 * Math.sin(fa) - 0.03;
      leg.push(hx, hz, kx, ky, ax, ay, tx, ty);
      minY = Math.min(minY, ay - 0.05, ty);
    }
    var br = 0.006 * Math.sin(t * 1.25), py = 0.02 - minY;
    setJ(0, 0, py, sway); setJ(1, 0.02, py + 0.27, sway * 0.8);
    var chx = 0.045, chy = py + 0.54 + br, chz = sway * 0.55;
    setJ(2, chx, chy, chz); setJ(3, chx + 0.03, chy + 0.1, chz); setJ(4, chx + 0.055, chy + 0.235 + br * 0.4, chz);
    for (s = 0; s < 2; s++) {
      var b = s * 8, jj = 5 + s * 4;
      setJ(jj, leg[b], py, leg[b + 1]); setJ(jj + 1, leg[b + 2], py + leg[b + 3], leg[b + 1]);
      setJ(jj + 2, leg[b + 4], py + leg[b + 5], leg[b + 1]); setJ(jj + 3, leg[b + 6], py + leg[b + 7], leg[b + 1]);
    }
    var yawS = -0.1 * Math.sin(ph);
    for (s = 0; s < 2; s++) {
      var p2 = ph + s * Math.PI, side2 = s === 0 ? -1 : 1;
      var sx = chx - side2 * 0.16 * Math.sin(yawS), sy = chy - 0.06, sz = chz + side2 * 0.16 * Math.cos(yawS);
      var bb = -0.22 * Math.sin(p2), ex = sx + L3 * Math.sin(bb), ey = sy - L3 * Math.cos(bb), ez = sz + side2 * 0.025;
      var fb = bb + 0.16 + 0.18 * Math.max(0, -Math.sin(p2)), j2 = 13 + s * 3;
      setJ(j2, sx, sy, sz); setJ(j2 + 1, ex, ey, ez); setJ(j2 + 2, ex + L4 * Math.sin(fb), ey - L4 * Math.cos(fb), ez + side2 * 0.01);
    }
  }
  function projectFigure(gy) {
    var chest = 0;
    for (var i = 0; i < NJ; i++) { proj(C, J[i * 3], J[i * 3 + 1] + gy, J[i * 3 + 2]); JX[i] = PX; JY[i] = PY; JS[i] = PS; if (i === 2) chest = PD; }
    return chest;
  }
  function jp(i) { return [JX[i], JY[i], JS[i]]; }
  function jl(i, j, t) { return [JX[i] + (JX[j] - JX[i]) * t, JY[i] + (JY[j] - JY[i]) * t, JS[i] + (JS[j] - JS[i]) * t]; }
  function smoothClosed(p, xs, ys) {
    var n = xs.length, area = 0, i, X = [], Y = [];
    for (i = 0; i < n; i++) { var j = (i + 1) % n; area += xs[i] * ys[j] - xs[j] * ys[i]; }
    for (i = 0; i < n; i++) { var k = area >= 0 ? i : n - 1 - i; X.push(xs[k]); Y.push(ys[k]); }
    p.moveTo((X[n - 1] + X[0]) * 0.5, (Y[n - 1] + Y[0]) * 0.5);
    for (i = 0; i < n; i++) { var j2 = (i + 1) % n; p.quadraticCurveTo(X[i], Y[i], (X[i] + X[j2]) * 0.5, (Y[i] + Y[j2]) * 0.5); }
    p.closePath();
  }
  function tube(p, Pt, Wd, cap0, cap1) {
    var n = Pt.length, lx = [], ly = [], rx = [], ry = [], d0x = 0, d0y = 1, dnx = 0, dny = 1, i;
    for (i = 0; i < n; i++) {
      var a = Pt[Math.max(0, i - 1)], b = Pt[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
      if (L < 1e-6) { dx = 0; dy = 1; } else { dx /= L; dy /= L; }
      if (i === 0) { d0x = dx; d0y = dy; }
      if (i === n - 1) { dnx = dx; dny = dy; }
      var r = Math.max(0.5, Wd[i] * Pt[i][2]);
      lx.push(Pt[i][0] - dy * r); ly.push(Pt[i][1] + dx * r); rx.push(Pt[i][0] + dy * r); ry.push(Pt[i][1] - dx * r);
    }
    var r0 = Math.max(0.5, Wd[0] * Pt[0][2]), rn = Math.max(0.5, Wd[n - 1] * Pt[n - 1][2]);
    var xs = [Pt[0][0] - d0x * r0 * cap0], ys = [Pt[0][1] - d0y * r0 * cap0];
    for (i = 0; i < n; i++) { xs.push(lx[i]); ys.push(ly[i]); }
    xs.push(Pt[n - 1][0] + dnx * rn * cap1); ys.push(Pt[n - 1][1] + dny * rn * cap1);
    for (i = n - 1; i >= 0; i--) { xs.push(rx[i]); ys.push(ry[i]); }
    smoothClosed(p, xs, ys);
  }
  function figurePath() {
    var p = new Path2D(), s;
    for (s = 0; s < 2; s++) { var h = 5 + s * 4; tube(p, [jp(h), jl(h, h + 1, 0.5), jp(h + 1), jl(h + 1, h + 2, 0.35), jp(h + 2), jl(h + 2, h + 3, 0.5), jp(h + 3)], [0.072, 0.06, 0.046, 0.045, 0.027, 0.03, 0.016], 0.8, 1.0); }
    var hem = [JX[0] + (JX[0] - JX[1]) * 0.45, JY[0] + (JY[0] - JY[1]) * 0.45, JS[0]];
    tube(p, [hem, jp(0), jp(1), jl(1, 2, 0.6), jp(2), jp(3)], [0.135, 0.118, 0.098, 0.11, 0.118, 0.045], 0.3, 0.6);
    tube(p, [jp(13), jl(3, 2, 0.35), jp(16)], [0.045, 0.06, 0.045], 1, 1);
    for (s = 0; s < 2; s++) { var a = 13 + s * 3; tube(p, [jp(a), jl(a, a + 1, 0.5), jp(a + 1), jl(a + 1, a + 2, 0.5), jp(a + 2)], [0.042, 0.036, 0.03, 0.026, 0.022], 0.6, 1.3); }
    tube(p, [jp(3), jl(3, 4, 0.6)], [0.04, 0.035], 0.4, 0.4);
    var rx = 0.068 * JS[4], ry = 0.094 * JS[4], hx = [], hy = [];
    for (var i = 0; i < 16; i++) { var an = (i / 16) * Math.PI * 2, egg = 1 + 0.1 * Math.sin(an); hx.push(JX[4] + Math.cos(an) * rx * egg); hy.push(JY[4] + Math.sin(an) * ry); }
    smoothClosed(p, hx, hy);
    return p;
  }
  function footShadow() {
    var lowest = Math.max(JY[7], JY[8], JY[11], JY[12]);
    [8, 12].forEach(function (i) {
      var ax = (JX[i] + JX[i - 1]) * 0.5, ay = Math.max(JY[i], JY[i - 1]);
      var contact = clamp(1 - (lowest - ay) / Math.max(1, 0.12 * JS[i]), 0, 1), R = 0.22 * JS[i];
      ctx.save(); ctx.translate(ax, ay + 1); ctx.scale(1, 0.22);
      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
      g.addColorStop(0, rgba(INK, 0.15 * contact + 0.03)); g.addColorStop(1, rgba(INK, 0));
      ctx.fillStyle = g; ctx.fillRect(-R, -R, R * 2, R * 2); ctx.restore();
    });
  }

  /* ---------- intro choreography (M -> M1 Mind -> M2 Mood -> M3 Milieu) ---------- */
  /* slower, sequential: word appears -> orb falls from under the word -> lands and blooms into its orbit */
  var IB = { b1: 0.7, b2: 2.2, b3: 3.7, end: 5.15,
             mFly0: 1.0, mFly1: 1.8, oFly0: 2.5, oFly1: 3.3,
             mil0: 4.55, mil1: 5.1, unc: 4.55 };
  var IN = { on: false, t: 0, rate: 1, mind: 1, mood: 1, mil: 1, mdy: 0, odx: 0, ody: 0, rip: -1, ripA: 0,
             mOrb: 1, oOrb: 1, mFly: -1, oFly: -1, milSweep: 1, head: 1,
             uncSpawned: false };
  function easeOut(u) { u = clamp(u, 0, 1); return 1 - Math.pow(1 - u, 3); }
  function easeIO(u) { u = clamp(u, 0, 1); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
  function introState(t) {
    var a;
    IN.mdy = 0; IN.odx = 0; IN.ody = 0;
    /* Mind: orb flies on the overlay until mFly1, then the canvas orb takes over and the orbit blooms */
    IN.mFly = (t >= IB.mFly0 && t < IB.mFly1 + 0.14) ? clamp((t - IB.mFly0) / (IB.mFly1 - IB.mFly0), 0, 1) : -1;
    IN.mOrb = t >= IB.mFly1 ? 1 : 0;
    IN.mind = easeIO((t - IB.mFly1) / 0.5);
    /* Mood */
    IN.oFly = (t >= IB.oFly0 && t < IB.oFly1 + 0.14) ? clamp((t - IB.oFly0) / (IB.oFly1 - IB.oFly0), 0, 1) : -1;
    IN.oOrb = t >= IB.oFly1 ? 1 : 0;
    IN.mood = easeIO((t - IB.oFly1) / 0.5);
    /* Milieu: fabric sweeps in from the left, ripple from the figure */
    a = easeIO((t - IB.mil0) / (IB.mil1 - IB.mil0)); IN.mil = a;
    IN.milSweep = t >= IB.mil0 ? easeIO((t - IB.mil0) / (IB.mil1 - IB.mil0 - 0.15)) : 0;
    IN.rip = t >= IB.mil0 ? (t - IB.mil0) * 3.6 : -1;
    IN.ripA = t >= IB.mil0 ? (1 - a) * 0.9 + 0.1 * (1 - smooth(1.25, 1.6, t - IB.mil0)) : 0;
  }

  /* ---------- orbit drawing ---------- */
  var TMP = [0, 0, 0];
  var V = { gy: 0, ring: 0.85, trail: 44, orb: 1 };
  var PLS = { orb: 0, fab: 0 }; /* headline pulses: "inner" -> orbits, "outer" -> fabric */
  function drawOrb(x, y, r, col, a) {
    var hr = r * (4.2 + 3.2 * PLS.orb), ha = (0.3 + 0.34 * PLS.orb) * a;
    var g = ctx.createRadialGradient(x, y, 0, x, y, hr);
    g.addColorStop(0, rgba(col, ha)); g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, hr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rgba(col, a); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = rgba(WHITE, 0.75 * a); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x, y, r + 0.9, 0, Math.PI * 2); ctx.stroke();
  }
  function drawTether(figD, front) {
    var m = O.m.pos, o = O.o.pos;
    if (!proj(C, m[0], m[1] + V.gy, m[2])) return;
    var x1 = PX, y1 = PY, d1 = PD;
    if (!proj(C, o[0], o[1] + V.gy, o[2])) return;
    var x2 = PX, y2 = PY, d2 = PD;
    if (((d1 + d2) * 0.5 < figD) !== front) return;
    if (!proj(C, 0, (m[1] + o[1]) * 0.5 + V.gy, 0)) return;
    var ax = PX, ay = PY, mx = (x1 + x2) * 0.5, my = (y1 + y2) * 0.5, sag = 0.38 * (1 - O.ten);
    var L = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / L, ny = (x2 - x1) / L;
    var vib = Math.sin(W.t * 41) * O.ten * O.ten * 3.2;
    var cx = mx + (ax - mx) * sag + nx * vib, cy = my + (ay - my) * sag + ny * vib;
    var a = (0.32 + 0.5 * O.ten) * (front ? 1 : 0.6) * IN.mind * IN.mood;
    var g = ctx.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, rgba(COLS[0], a)); g.addColorStop(1, rgba(COLS[1], a));
    ctx.strokeStyle = g; ctx.lineWidth = 0.6 + 1.3 * O.ten;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); ctx.stroke();
    var g2 = ctx.createLinearGradient(x1, y1, x2, y2);
    g2.addColorStop(0, rgba(COLS[0], a * 0.35)); g2.addColorStop(1, rgba(COLS[1], a * 0.35));
    ctx.strokeStyle = g2; ctx.lineWidth = 0.5;
    var off = 7 * (1 - O.ten) + 1.5;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx + nx * off, cy + ny * off, x2, y2); ctx.stroke();
  }
  function drawOrbitLayer(figD, front) {
    var bodies = [O.m, O.o], bi;
    ctx.lineCap = "round";
    for (bi = 0; bi < 2; bi++) {
      var b = bodies[bi], col = COLS[bi], i;
      var ba = bi === 0 ? IN.mind : IN.mood;
      if (ba < 0.01) continue;
      var ox = bi === 0 ? 0 : IN.odx, oy = bi === 0 ? IN.mdy : IN.ody;
      var p = new Path2D(), pen = false, lx = 0, ly = 0, ld = 0, lok = false;
      for (i = 0; i <= 84; i++) {
        bodyPos(b, (i / 84) * Math.PI * 2, W.t, O.wob, TMP);
        var sc = 1 + 0.48 * PLS.orb;
        if (PLS.orb > 0) { TMP[0] *= sc; TMP[1] = b.yc + (TMP[1] - b.yc) * sc; TMP[2] *= sc; }
        var ok = proj(C, TMP[0] + ox, TMP[1] + V.gy + oy, TMP[2]);
        if (ok && lok && ((ld + PD) * 0.5 < figD) === front) { if (!pen) { p.moveTo(lx, ly); pen = true; } p.lineTo(PX, PY); } else pen = false;
        lx = PX; ly = PY; ld = PD; lok = ok;
      }
      if (PLS.orb > 0.02) { ctx.strokeStyle = rgba(col, 0.18 * PLS.orb * ba * (front ? 1 : 0.5)); ctx.lineWidth = 5.5 * PLS.orb; ctx.stroke(p); }
      ctx.strokeStyle = rgba(col, Math.min(1, V.ring * ba * (front ? 1 : 0.45) + 0.45 * PLS.orb)); ctx.lineWidth = 0.8 + 1.35 * PLS.orb; ctx.stroke(p);
      var NB = 6, ps = [], q;
      for (q = 0; q < NB; q++) ps.push(new Path2D());
      var n = Math.min(b.n, V.trail);
      lok = false;
      var scT = 1 + 0.48 * PLS.orb;
      for (var s = 0; s < n; s++) {
        var ii = ((b.head - 1 - s + TR * 2) % TR) * 4;
        var txp = b.tr[ii] * scT, typ = b.yc + (b.tr[ii + 1] - b.yc) * scT, tzp = b.tr[ii + 2] * scT;
        var ok2 = proj(C, txp + ox, typ + V.gy + oy, tzp);
        if (ok2 && lok && ((ld + PD) * 0.5 < figD) === front) { q = Math.min(NB - 1, Math.floor((s / n) * NB)); ps[q].moveTo(lx, ly); ps[q].lineTo(PX, PY); }
        lx = PX; ly = PY; ld = PD; lok = ok2;
      }
      for (q = 0; q < NB; q++) { var kk = 1 - q / NB; ctx.strokeStyle = rgba(col, kk * kk * ba * (front ? 0.85 : 0.42)); ctx.lineWidth = (0.4 + kk * 1.7) * V.orb; ctx.stroke(ps[q]); }
    }
    if (IN.mind * IN.mood > 0.01) drawTether(figD, front);
    for (bi = 0; bi < 2; bi++) {
      var bd = bodies[bi];
      var oa = bi === 0 ? IN.mOrb : IN.oOrb;
      if (oa < 0.01) continue;
      var dpx = bd.pos[0], dpy = bd.pos[1], dpz = bd.pos[2];
      if (PLS.orb > 0) { var scD = 1 + 0.48 * PLS.orb; dpx *= scD; dpy = bd.yc + (dpy - bd.yc) * scD; dpz *= scD; }
      if (!proj(C, dpx + (bi === 0 ? 0 : IN.odx), dpy + V.gy + (bi === 0 ? IN.mdy : IN.ody), dpz)) continue;
      if ((PD < figD) !== front) continue;
      drawOrb(PX, PY, clamp(0.055 * PS * V.orb, 2.6, 9) * (1 + 0.55 * PLS.orb), COLS[bi], oa * (front ? 1 : 0.72));
    }
  }

  /* ---------- elements (Milieu, gray) ---------- */
  function yOf(X, Z) { return fabricH(X, Z, 0.2) * 1.0; }
  function place(X, Z, dy) { return proj(C, X, yOf(X, Z) + dy, Z); }
  function drawTree(c, fd) {
    if (!place(c.z, c.lat, -0.02)) return;
    var bx = PX, by = PY, s = PS, sway = Math.sin(W.t * 0.7 + c.born) * 0.04, H = 1.55, i;
    var tx = bx + sway * s * H, ty = by - H * s, cx = tx, cy = ty - 0.25 * s;
    for (i = 0; i < 26; i++) {
      var a = rnd(i * 2 + 1) * Math.PI * 2, rr = Math.sqrt(rnd(i * 2 + 2));
      var px = cx + Math.cos(a) * rr * 0.85 * s + Math.sin(W.t * 0.9 + i) * 0.015 * s, py = cy + Math.sin(a) * rr * 0.55 * s;
      var R = (0.14 + rnd(i + 40) * 0.2) * s;
      ctx.fillStyle = rgba(i % 3 === 0 ? MIL_L : GRAY, 0.075 * fd);
      ctx.beginPath(); ctx.ellipse(px, py, R, R * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = rgba(MIL_D, 0.6 * fd);
    ctx.beginPath(); ctx.moveTo(bx - 0.045 * s, by);
    ctx.quadraticCurveTo(bx - 0.018 * s, by - H * 0.5 * s, tx - 0.01 * s, ty); ctx.lineTo(tx + 0.01 * s, ty);
    ctx.quadraticCurveTo(bx + 0.018 * s, by - H * 0.5 * s, bx + 0.045 * s, by); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(MIL_D, 0.4 * fd); ctx.lineWidth = 0.7; ctx.lineCap = "round";
    for (i = 0; i < 8; i++) {
      var h0 = 0.5 + rnd(i + 3) * 0.45, sx = bx + (tx - bx) * h0, sy = by + (ty - by) * h0;
      var ang = -Math.PI / 2 + (rnd(i) - 0.5) * 2.2, len = (0.3 + rnd(i + 9) * 0.45) * s;
      ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + Math.cos(ang) * len * 0.4, sy + Math.sin(ang) * len * 0.6, sx + Math.cos(ang) * len + sway * s * 0.5, sy + Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.fillStyle = rgba(MIL_D, 0.42 * fd);
    for (i = 0; i < 110; i++) { var a2 = rnd(i + 100) * Math.PI * 2, r2 = Math.sqrt(rnd(i + 300)); ctx.fillRect(cx + Math.cos(a2) * r2 * 0.95 * s, cy + Math.sin(a2) * r2 * 0.62 * s + sway * s * 0.3, 1.1, 1.1); }
  }
  function drawSign(c, fd) {
    if (!place(c.z, c.lat, 0)) return;
    var bx = PX, by = PY, s = PS, H = 1.55;
    ctx.strokeStyle = rgba(MIL_D, 0.5 * fd); ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.ellipse(bx, by, 0.28 * s, 0.07 * s, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = rgba(MIL_D, 0.85 * fd); ctx.lineWidth = Math.max(1, 0.022 * s);
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - H * s); ctx.stroke();
    var px = bx, py = by - H * s, pw = 0.5 * s, ph = 0.18 * s;
    ctx.fillStyle = rgba(MIL_XL, 0.95 * fd);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + pw, py); ctx.lineTo(px + pw + ph * 0.45, py + ph / 2); ctx.lineTo(px + pw, py + ph); ctx.lineTo(px, py + ph); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(MIL_D, 0.8 * fd); ctx.lineWidth = 0.8; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + pw * 0.25, py + ph / 2); ctx.lineTo(px + pw * 0.7, py + ph / 2);
    ctx.moveTo(px + pw * 0.58, py + ph * 0.28); ctx.lineTo(px + pw * 0.7, py + ph / 2); ctx.lineTo(px + pw * 0.58, py + ph * 0.72); ctx.stroke();
  }
  function drawThreshold(c, fd) {
    for (var d = 0; d < 2; d++) {
      var X = c.z + d * 0.22, pts = [], ok = true, sides = [-1.5, 1.5];
      for (var si = 0; si < 2; si++) {
        if (!place(X, c.lat + sides[si], 0)) { ok = false; break; }
        pts.push(PX, PY);
        if (!place(X, c.lat + sides[si], 2.3)) { ok = false; break; }
        pts.push(PX, PY);
      }
      if (!ok) continue;
      ctx.strokeStyle = rgba(MIL_D, (d === 0 ? 0.8 : 0.32) * fd); ctx.lineWidth = d === 0 ? 1.2 : 0.7;
      ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); ctx.lineTo(pts[2], pts[3]); ctx.lineTo(pts[6], pts[7]); ctx.lineTo(pts[4], pts[5]); ctx.stroke();
    }
  }
  function drawUncertainty(c, fd) {
    var sgn, i, pen;
    for (sgn = -1; sgn <= 1; sgn++) {
      ctx.beginPath(); pen = false;
      for (i = 0; i <= 36; i++) {
        var dx = -1.6 + (i / 36) * 3.2, Z = c.lat + sgn * 0.7 * Math.sin(dx * 1.6 + W.t * 1.1 + sgn) * smooth(-1.6, 0, dx);
        if (place(c.z + dx, Z, 0.03)) { if (pen) ctx.lineTo(PX, PY); else ctx.moveTo(PX, PY); pen = true; } else pen = false;
      }
      ctx.setLineDash(sgn === 0 ? [2, 4] : []);
      ctx.strokeStyle = rgba(MIL_D, (sgn === 0 ? 0.35 : 0.55) * fd); ctx.lineWidth = 0.8; ctx.stroke();
    }
    ctx.setLineDash([2, 4]);
    for (var r = 0; r < 2; r++) {
      ctx.beginPath(); pen = false;
      var hy = 1.0 + r * 0.5, ox = r === 0 ? 0.3 : -0.25;
      for (i = 0; i <= 32; i++) {
        var an = (i / 32) * Math.PI * 2 + W.t * (r === 0 ? 0.6 : -0.8);
        if (place(c.z + ox + 0.5 * Math.cos(an), c.lat + 0.5 * Math.sin(an), hy + 0.18 * Math.sin(an + r))) { if (pen) ctx.lineTo(PX, PY); else ctx.moveTo(PX, PY); pen = true; } else pen = false;
      }
      ctx.strokeStyle = rgba(GRAY, 0.45 * fd); ctx.lineWidth = 0.8; ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  var FADE_IN = P.spawn, FADE_OUT = -7;
  function cueFade(c) { return grow(c) * (1 - smooth(FADE_IN * 0.7, FADE_IN, c.z)) * smooth(FADE_OUT, FADE_OUT + 2.5, c.z); }
  function drawCueMarks() {
    for (var i = 0; i < W.cues.length; i++) {
      var c = W.cues[i], fd = cueFade(c);
      if (fd < 0.02) continue;
      if (c.k === TREE) drawTree(c, fd); else if (c.k === SIGN) drawSign(c, fd); else if (c.k === THR) drawThreshold(c, fd); else drawUncertainty(c, fd);
    }
  }
  function drawCueLabels() {
    ctx.font = "500 8.5px " + FAM; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    for (var i = 0; i < W.cues.length; i++) {
      var c = W.cues[i], fd = cueFade(c);
      if (fd < 0.03) continue;
      if (!place(c.z, c.lat, 0.05)) continue;
      var bx = PX, by = PY;
      if (!place(c.z, c.lat, 2.75)) continue;
      var lx = PX, ly = Math.max(PY, wide ? ch * 0.36 : 18);
      if (ly > by - 12) continue;
      ctx.strokeStyle = rgba(INK, 0.16 * fd); ctx.lineWidth = 0.6; ctx.setLineDash([1.5, 3]);
      ctx.beginPath(); ctx.moveTo(lx, ly + 3); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = rgba(INK, 0.55 * fd); ctx.fillText(spaced(NAMES[c.k]), lx, ly);
    }
  }

  /* ---------- the 2D spacetime ribbon ---------- */
  var NL = 17, wide = true;
  function ribbonLines(from, to, w) {
    var fa = wide ? 0.16 : 0, fb = wide ? 0.42 : 0.12;
    for (var k = from; k >= to; k--) {
      var Zk = 1.4 - k * 0.33, p = new Path2D(), pen = false;
      for (var i = 0; i <= 170; i++) {
        var X = -13 + i * 0.19, pin = pinchAt(X), am = uncAt(X);
        var Ze = -0.6 + (Zk + 0.6) * (1 - 0.55 * pin) + (k % 2 === 0 ? 1 : -1) * 0.32 * am * Math.sin(X * 2.2 + W.t * 1.4 + k * 0.7);
        var Yf = yOf(X, Ze);
        if (PLS.fab > 0) { /* elastic swell travelling along the corridor */
          Yf += PLS.fab * 0.16 * Math.sin(X * 0.9 - PLS.fabT * 5.5 + k * 0.35) * (0.6 + 0.4 * Math.cos(Zk * 1.5));
          Ze += PLS.fab * 0.10 * (Zk + 0.6) * Math.sin(X * 0.7 - PLS.fabT * 5.5);
        }
        if (proj(C, X, Yf, Ze)) { if (pen) p.lineTo(PX, PY); else p.moveTo(PX, PY); pen = true; } else pen = false;
      }
      var cen = Math.exp(-((Zk + 0.3) * (Zk + 0.3)) / 3.2), col = mixc(MIL_L, MIL_D, 0.2 + 0.5 * cen), a = (0.3 + 0.55 * cen) * IN.mil;
      if (PLS.fab > 0) { a = Math.min(1, a + 0.32 * PLS.fab); col = mixc(col, MIL_D, 0.45 * PLS.fab); }
      var g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, rgba(col, 0)); g.addColorStop(fa, rgba(col, 0)); g.addColorStop(fb, rgba(col, a));
      g.addColorStop(0.93, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
      ctx.strokeStyle = g; ctx.lineWidth = Math.abs(Zk) < 0.17 ? 1.05 : 0.7; ctx.stroke(p);
    }
  }
  function milieuClip(w, h) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w * IN.milSweep, h); ctx.clip(); }
  function draw(w, h) {
    lookAt(C, 1.3, 1.8, 5.6, 1.3, 0.95, -0.6);
    C.foc = Math.min(h * 1.24, w * 0.66);
    wide = window.matchMedia("(min-width: 861px)").matches;
    if (!wide) C.foc = window.innerWidth > window.innerHeight ? Math.min(h * 0.95, w * 0.85) : Math.min(Math.max(h, w) * 0.95, w * 0.85); /* mobile: portrait scales by width, landscape keeps the original fit */
    C.cx = w * 0.5;
    C.cy = h * 0.55;
    if (!wide) C.cy -= Math.min(64, h * 0.2) - 14; /* mobile: lift the scene to close the empty gap under the headline, keeping labels clear of the top */
    var swept = IN.on && IN.milSweep < 0.999;
    if (swept) milieuClip(w, h); /* Milieu unfolds from the left (the side of the words under M) toward the right */
    if (IN.mil > 0.005) ribbonLines(NL - 1, 4, w);
    if (IN.mil > 0.005) { ctx.save(); ctx.globalAlpha = IN.mil; drawCueMarks(); ctx.restore(); }
    if (swept) ctx.restore();
    V.gy = yOf(0.1, 0) * 0.85;
    pose(W.ph, W.t);
    var figD = projectFigure(V.gy);
    drawOrbitLayer(figD, false);
    footShadow();
    ctx.fillStyle = FIG_FILL; ctx.fill(figurePath());
    if (swept) milieuClip(w, h);
    if (IN.mil > 0.005) ribbonLines(3, 0, w);
    if (swept) ctx.restore();
    drawOrbitLayer(figD, true);
    if (IN.mil > 0.005) { ctx.save(); ctx.globalAlpha = IN.mil; drawCueLabels(); ctx.restore(); }
    if (wide) { /* keep the text column quiet */
      var g = ctx.createLinearGradient(0, 0, w * 0.4, 0);
      g.addColorStop(0, "rgba(255,255,255,0.92)"); g.addColorStop(0.45, "rgba(255,255,255,0.82)"); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w * 0.4, h);
    }
  }

  /* ---------- simulation step ---------- */
  var auto = true, nextAuto = TREE;
  function step(dt) {
    var sp = P.speed * O.tempo, i;
    W.t += dt; W.S += sp * dt;
    for (i = 0; i < W.cues.length; i++) W.cues[i].z -= sp * dt;
    W.cues = W.cues.filter(function (c) { return c.z > P.behind; });
    var prev = W.ph;
    W.ph += dt * Math.PI * 2 * 0.6 * O.tempo;
    if (Math.floor((prev - Math.PI / 2) / Math.PI) !== Math.floor((W.ph - Math.PI / 2) / Math.PI)) {
      var a1 = Math.floor((W.ph - Math.PI / 2) / Math.PI), side = ((a1 % 2) + 2) % 2 === 0 ? -1 : 1;
      W.steps.push({ x: 0.32, z: side * 0.1, s: W.S, t: W.t });
    }
    W.steps = W.steps.filter(function (s) { return W.t - s.t < 2.5; });
    if (auto) { /* Uncertainty and Tree alternate on their own, when the path ahead is clear */
      W.timer += dt;
      if (W.timer > 9) {
        var clear = true;
        for (i = 0; i < W.cues.length; i++) if (W.cues[i].z > 1.5) clear = false;
        if (clear) { W.timer = 0; addCue(nextAuto, P.spawn, randLat()); nextAuto = nextAuto === UNC ? TREE : UNC; }
      }
    }
    stepOrbit(dt);
  }

  /* ---------- sizing, input, loop ---------- */
  var cw = 0, ch = 0, dpr = 1;
  function size() {
    var r = stage.getBoundingClientRect();
    var w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    var d = Math.min(2, window.devicePixelRatio || 1);
    wide = false;
    if (w !== cw || h !== ch || d !== dpr) { cw = w; ch = h; dpr = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  }
  var ptr = { x: 0, y: 0, inside: false, down: false, dx: 0, dy: 0 }, lpx = 0, lpy = 0, spd = 0;
  function render(dt) {
    size();
    if (cw < 10 || ch < 10) return;
    var iv = Math.hypot(ptr.x - lpx, ptr.y - lpy) / Math.max(dt, 0.001);
    lpx = ptr.x; lpy = ptr.y; spd += (iv - spd) * 0.3;
    var hit = null;
    if (ptr.inside && C.foc > 1) { var r = hitZ(C, ptr.x, ptr.y, -0.6); if (r && r[1] > -1.2 && r[1] < 2.2) hit = [r[0], -0.6]; }
    if (hit) { T.x = hit[0]; T.z = hit[1]; }
    T.amt += ((hit ? (ptr.down ? 1.6 : 0.8) : 0) - T.amt) * Math.min(1, dt * 8);
    T.on = T.amt > 0.01;
    var prox = hit ? Math.exp(-(T.x * T.x + T.z * T.z) / 5.1) : 0;
    T.nudge = prox * (0.15 + clamp(spd / 700, 0, 1.5)) * (ptr.down ? 2 : 1);
    introTick(dt);
    typeTick(dt);
    if (!paused) step(dt);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    draw(cw, ch);
    drawOverlay();
  }
  var raf = 0, last = 0, visible = true, paused = false;
  function loop(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    var dt = last ? Math.min(0.05, Math.max(0.001, (now - last) / 1000)) : 0.016;
    last = now;
    render(dt);
    raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } }
  function redraw() { if (!raf) render(0.016); }

  function local(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  var sel = -1;
  var btns = [].slice.call(hero.querySelectorAll("[data-m3k]"));
  var pauseBtn = null;
  var hints = [].slice.call(hero.querySelectorAll(".m3hint"));
  function hint(i) { for (var h = 0; h < hints.length; h++) { hints[h].classList.toggle("on", h === i); hints[h].setAttribute("aria-hidden", String(h !== i)); } }
  function mark(k) { sel = k; btns.forEach(function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-m3k") === k)); }); hint(sel >= 0 ? 1 : 0); }
  function dropAt(x, y) {
    var X = P.spawn * 0.6, r = hitZ(C, x, y, -0.6);
    if (r) X = r[0];
    X = clamp(X, 2.4, P.spawn);
    if (sel < 0) return;
    addCue(sel, X, randLat()); /* keep selected element armed so visitor can keep placing it */
    W.timer = Math.min(W.timer, 4); /* leave a short gap before the next automatic element */
    redraw();
  }
  cv.addEventListener("pointermove", function (e) { var q = local(e); ptr.x = q[0]; ptr.y = q[1]; ptr.inside = true; });
  cv.addEventListener("pointerdown", function (e) { var q = local(e); ptr.x = q[0]; ptr.y = q[1]; ptr.inside = true; ptr.down = true; ptr.dx = q[0]; ptr.dy = q[1]; });
  cv.addEventListener("pointerup", function (e) { var q = local(e); if (ptr.down && Math.hypot(q[0] - ptr.dx, q[1] - ptr.dy) < 6) dropAt(q[0], q[1]); ptr.down = false; });
  cv.addEventListener("pointerleave", function () { ptr.inside = false; ptr.down = false; });
  cv.addEventListener("pointercancel", function () { ptr.inside = false; ptr.down = false; });
  btns.forEach(function (b) {
    b.addEventListener("click", function () { var k = +b.getAttribute("data-m3k"); mark(sel === k ? -1 : k); stage.classList.toggle("m3armed", sel >= 0); });
  });
  function setPaused(p) {
    paused = p;
    if (pauseBtn) { pauseBtn.textContent = p ? "Walk" : "Pause"; pauseBtn.setAttribute("aria-pressed", String(p)); }
  }
  if (pauseBtn) pauseBtn.addEventListener("click", function () { setPaused(!paused); });

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (/[?&]m3still/.test(location.search)) reduce = true;

  /* intro: typography and canvas share one clock (introTick), so they never drift apart */
  var root = document.documentElement;
  var lab = hero.querySelector(".lab"), m3el = lab && lab.querySelector(".m3"), supEl = m3el && m3el.querySelector("sup"), mmmEl = lab && lab.querySelector(".mmm");
  var barEls = [].slice.call(hero.querySelectorAll(".m3key, .m3ctl"));
  var h1El = hero.querySelector("h1");
  var digs = [], parts = [], supHTML = "", mmmHTML = "";
  var wantIntro = !reduce && !!supEl && !!mmmEl && root.classList.contains("m3pre");
  /* overlay canvas: the orbs fall from under the words, across the page, onto the figure */
  var ov = null, octx = null, ow = 0, oh = 0, odpr = 1;
  function overlayOn() {
    ov = document.createElement("canvas"); ov.className = "m3fly"; ov.setAttribute("aria-hidden", "true");
    document.body.appendChild(ov); octx = ov.getContext("2d");
  }
  function overlayOff() { if (ov && ov.parentNode) ov.parentNode.removeChild(ov); ov = null; octx = null; }
  function overlaySize() {
    var d = Math.min(2, window.devicePixelRatio || 1), w = window.innerWidth, h = window.innerHeight;
    if (w !== ow || h !== oh || d !== odpr) { ow = w; oh = h; odpr = d; ov.width = Math.round(w * d); ov.height = Math.round(h * d); }
    octx.setTransform(d, 0, 0, d, 0, 0);
    octx.clearRect(0, 0, w, h);
  }
  function wordAnchor(el) {
    var r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.bottom + 7];
  }
  function bodyScreen(bi) {
    var bd = bi === 0 ? O.m : O.o;
    if (!proj(C, bd.pos[0], bd.pos[1] + V.gy, bd.pos[2])) return null;
    var r = cv.getBoundingClientRect();
    return [r.left + PX, r.top + PY, clamp(0.055 * PS * V.orb, 2.6, 9)];
  }
  function bez(p0, p1, p2, u) { var v = 1 - u; return [v * v * p0[0] + 2 * v * u * p1[0] + u * u * p2[0], v * v * p0[1] + 2 * v * u * p1[1] + u * u * p2[1]]; }
  function drawFlight(bi, f, t, fly1) {
    if (f < 0 || !parts.length) return;
    var word = bi === 0 ? parts[0][0] : parts[1][1];
    var end = bodyScreen(bi);
    if (!end) return;
    var st = wordAnchor(word);
    var dx = end[0] - st[0], dy = end[1] - st[1];
    /* control point: leave the word downward, then curve toward the figure (gravity-like) */
    var cp = [st[0] + dx * 0.18, st[1] + dy * 0.62];
    var u = f * f * (0.35 + 0.65 * f); /* slow release, accelerating fall, easing into the landing */
    u = clamp(u / 1.0, 0, 1);
    var land = f >= 1;
    var fade = land ? 1 - clamp((t - fly1) / 0.14, 0, 1) : 1;
    var appear = clamp(f / 0.08, 0, 1);
    var col = COLS[bi];
    /* delicate fading motion arc behind the orb */
    if (!land) {
      var N = 26, tail = 0.22;
      octx.lineCap = "round";
      for (var i = 0; i < N; i++) {
        var ua = Math.max(0, u - tail + tail * (i / N)), ub = Math.max(0, u - tail + tail * ((i + 1) / N));
        if (ub <= 0) continue;
        var a1 = bez(st, cp, end, ua), b1 = bez(st, cp, end, ub);
        var k = (i + 1) / N;
        octx.strokeStyle = rgba(col, 0.38 * k * k * appear);
        octx.lineWidth = 0.4 + 1.4 * k;
        octx.beginPath(); octx.moveTo(a1[0], a1[1]); octx.lineTo(b1[0], b1[1]); octx.stroke();
      }
    }
    var p = bez(st, cp, end, u);
    var r = end[2] * (0.8 + 0.2 * u);
    octx.save(); octx.globalAlpha = fade * appear;
    drawOrbOn(octx, p[0], p[1], r, col);
    octx.restore();
    /* small release ripple under the word as the orb detaches */
    if (f < 0.3) {
      var q = f / 0.3;
      octx.strokeStyle = rgba(col, 0.35 * (1 - q)); octx.lineWidth = 0.8;
      octx.beginPath(); octx.arc(st[0], st[1], 3 + 9 * q, 0, Math.PI * 2); octx.stroke();
    }
  }
  function drawOrbOn(c, x, y, r, col) {
    var g = c.createRadialGradient(x, y, 0, x, y, r * 4.2);
    g.addColorStop(0, rgba(col, 0.3)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 4.2, 0, Math.PI * 2); c.fill();
    c.fillStyle = rgba(col, 1); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = rgba(WHITE, 0.75); c.lineWidth = 0.8; c.beginPath(); c.arc(x, y, r + 0.9, 0, Math.PI * 2); c.stroke();
  }
  /* Milieu arrival: a slender bundle of neutral-gray elastic threads detaches from under the word "Milieu",
     cascades down a curved flow onto the ground beneath the figure, then fans out along the corridor and
     settles into the spacetime-fabric mesh as it ripples in. */
  var TH = [
    /* depth Z, shade, release delay (s), strand length, wave phase, width */
    { z: 1.25,  c: MIL_L,  d: 0.12, len: 0.30, ph: 0.0, w: 0.75 },
    { z: 0.85,  c: MIL_L,  d: 0.08, len: 0.33, ph: 1.1, w: 0.8 },
    { z: 0.45,  c: GRAY,   d: 0.04, len: 0.36, ph: 2.3, w: 0.95 },
    { z: 0.05,  c: GRAY,   d: 0.00, len: 0.38, ph: 3.4, w: 1.05 },
    { z: -0.35, c: MIL_L,  d: 0.05, len: 0.35, ph: 4.2, w: 0.9 },
    { z: -0.75, c: MIL_L,  d: 0.09, len: 0.32, ph: 5.0, w: 0.85 },
    { z: -1.1,  c: MIL_L,  d: 0.13, len: 0.30, ph: 5.9, w: 0.7 }
  ];
  var TH0 = 3.85, THF = 0.75, THU = 0.5; /* release, fall duration, unfurl duration */
  function groundScreen(X, Z) {
    if (!proj(C, X, yOf(X, Z), Z)) return null;
    var r = cv.getBoundingClientRect();
    return [r.left + PX, r.top + PY];
  }
  function bez3(p0, p1, p2, p3, u) {
    var v = 1 - u;
    return [v*v*v*p0[0] + 3*v*v*u*p1[0] + 3*v*u*u*p2[0] + u*u*u*p3[0],
            v*v*v*p0[1] + 3*v*v*u*p1[1] + 3*v*u*u*p2[1] + u*u*u*p3[1]];
  }
  function drawMilieuCue(t) {
    if (!parts.length || t < TH0 || !IN.on) return;
    var S = wordAnchor(parts[2][1]);
    octx.lineCap = "round"; octx.lineJoin = "round";
    var n = TH.length;
    for (var k = 0; k < n; k++) {
      var th = TH[k], kk = k - (n - 1) / 2;
      var land = groundScreen(-1.2, th.z), far = groundScreen(10.5, th.z);
      if (!land || !far) continue;
      var tau = t - TH0 - th.d;
      if (tau <= 0) continue;
      var fall = clamp(tau / THF, 0, 1);
      var unf = clamp((tau - THF) / THU, 0, 1);
      /* head falls with gentle acceleration; the tail releases from the word and follows */
      var head = fall * fall * (3 - 2 * fall) * 0.35 + Math.pow(fall, 1.6) * 0.65;
      head = clamp(head, 0, 1);
      var rel = clamp((fall - 0.22) / 0.78, 0, 1); rel = rel * rel * (3 - 2 * rel);
      var tail = Math.max(0, Math.min(rel, head - 0.42)); /* tail lets go of the word, then follows the head down */
      var spread0 = kk * 6.5; /* bundle width under the word */
      var s0 = [S[0] + spread0, S[1] + 2];
      var drop = land[1] - s0[1];
      /* drop nearly straight under the word, then sweep right and flatten onto the ground */
      var c1 = [s0[0] + spread0 * 0.8 + 6, s0[1] + drop * 0.50];
      var c2 = [land[0] - (land[0] - s0[0]) * 0.22 + kk * 10, land[1] - drop * 0.10];
      var depth = 1 - Math.abs(th.z) / 1.8;
      var alpha = 0.70 + 0.28 * depth;
      var fadeIn = clamp(tau / 0.14, 0, 1);
      var fadeOut = unf > 0 ? 1 - smooth(0.45, 1, unf) : 1;
      var A = alpha * fadeIn * fadeOut;
      if (A <= 0.005) continue;
      var settle = unf > 0 ? Math.sin(unf * Math.PI * 3 + th.ph * 0.5) * (1 - unf) * (1 - unf) * 7 : 0;
      var pts = [], i, p;
      if (fall < 1) {
        var N = 48;
        for (i = 0; i <= N; i++) {
          var q = tail + (head - tail) * (i / N);
          p = bez3(s0, c1, c2, land, q);
          var sway = Math.sin(q * 6.5 - t * 3.6 + th.ph) * (2.0 + 1.2 * Math.abs(kk) / 3) * Math.sin(Math.PI * q);
          p[0] += sway;
          pts.push(p);
        }
      } else {
        /* landed: trailing end slides down the curve and lays onto the ground while the head runs right */
        var lay = easeIO(clamp(unf / 0.5, 0, 1));
        var backLen = 0.34 * (1 - lay);
        for (i = 14; i >= 1; i--) {
          var qq = 1 - backLen * (i / 14);
          pts.push(bez3(s0, c1, c2, land, qq));
        }
        var reach = easeOut(unf);
        var M = 70;
        for (i = 0; i <= M; i++) {
          var g = i / M;
          var Xw = -1.2 + (10.5 + 1.2) * reach * g;
          var gp = groundScreen(Xw, th.z);
          if (!gp) continue;
          var rip = settle * Math.sin(g * Math.PI * 2.4 - unf * 5) * smooth(0, 0.2, g);
          pts.push([gp[0], gp[1] + rip]);
        }
      }
      if (pts.length < 2) continue;
      octx.strokeStyle = rgba(th.c, A);
      octx.lineWidth = th.w + 0.45;
      octx.beginPath(); octx.moveTo(pts[0][0], pts[0][1]);
      for (var m = 1; m < pts.length; m++) octx.lineTo(pts[m][0], pts[m][1]);
      octx.stroke();
    }
  }
  function drawOverlay() {
    if (!ov || !IN.on) return;
    overlaySize();
    drawFlight(0, IN.mFly, IN.t, IB.mFly1);
    drawFlight(1, IN.oFly, IN.t, IB.oFly1);
    drawMilieuCue(IN.t);
  }

  function introDOM() {
    supHTML = supEl.innerHTML; mmmHTML = mmmEl.innerHTML;
    supEl.innerHTML = '<span class="m3slot" aria-hidden="true"><span>1</span><span>2</span><span>3</span></span>';
    m3el.setAttribute("aria-label", "M³");
    digs = [].slice.call(supEl.querySelectorAll(".m3slot>span"));
    mmmEl.innerHTML = '<span class="m3p">Mind</span><span class="m3p">, </span><span class="m3p">Mood</span><span class="m3p">, </span><em class="m3p">Milieu</em>';
    var ps = mmmEl.querySelectorAll(".m3p");
    parts = [[ps[0]], [ps[1], ps[2]], [ps[3], ps[4]]];
    hero.classList.add("m3intro");
    root.classList.add("m3intro");
    if (h1El2) { h1El2.style.opacity = "0"; typeDOM(); }
    root.classList.add("m3barwait");
    root.classList.remove("m3pre");
    overlayOn();
    introType(0);
  }
  function show(el, a, dy, em) {
    el.style.opacity = a.toFixed(3);
    el.style.transform = "translateY(" + dy.toFixed(3) + em + ")";
  }
  function introType(t) {
    /* superscript: each digit slips up into place; the previous one slips up and out */
    var starts = [IB.b1, IB.b2, IB.b3], D = 0.42, i, u;
    for (i = 0; i < 3; i++) {
      u = easeOut((t - starts[i]) / D);
      var out = i < 2 ? clamp((t - starts[i + 1]) / 0.2, 0, 1) : 0; /* outgoing digit leaves quickly: no lingering ghost */
      show(digs[i], u * (1 - out), 0.32 * (1 - u) - 0.32 * out, "em");
    }
    /* subtitle: Mind, then Mood, then Milieu rise softly into place */
    for (i = 0; i < 3; i++) {
      u = easeOut((t - starts[i] - 0.04) / 0.5);
      for (var j = 0; j < parts[i].length; j++) show(parts[i][j], u, 5 * (1 - u), "px");
    }
  }
  function introFinish() {
    IN.on = false; IN.t = IB.end;
    IN.mind = IN.mood = IN.mil = 1; IN.mdy = IN.odx = IN.ody = 0; IN.rip = -1; IN.ripA = 0;
    IN.mOrb = IN.oOrb = 1; IN.mFly = IN.oFly = -1; IN.milSweep = 1; IN.head = 1;
    overlayOff();
    supEl.innerHTML = supHTML; mmmEl.innerHTML = mmmHTML;
    m3el.removeAttribute("aria-label");
    root.classList.remove("m3intro");
    hero.classList.remove("m3intro");
    typeBegin(skipAll);
    if (!IN.uncSpawned) { addCue(UNC, 5.2, -0.4); IN.uncSpawned = true; }
    W.timer = 0;
  }
  function introTick(dt) {
    if (!IN.on) return;
    IN.t += dt * IN.rate;
    /* as soon as the Milieu fabric ripples in, send the first Uncertainty toward the figure */
    if (!IN.uncSpawned && IN.t >= IB.unc) {
      IN.uncSpawned = true;
      addCue(UNC, 5.2, -0.4);
      nextAuto = TREE; /* the loop continues with Tree afterwards */
      W.timer = 0;
    }
    /* Milieu has rippled in and the first Uncertainty is on its way: finish, and let it continue naturally */
    if (IN.t >= IB.end && IN.uncSpawned) { introFinish(); return; }
    if (IN.t >= IB.end) { introFinish(); return; }
    introState(IN.t);
    introType(IN.t);
  }
  /* invitation: after the intro settles, Tree breathes softly until the visitor interacts (once per session) */
  var treeBtn = hero.querySelector('[data-m3k="0"]'), inviteDone = reduce;
  try { if (sessionStorage.getItem("m3invited")) inviteDone = true; } catch (e) {}
  function inviteStop() {
    inviteDone = true;
    if (treeBtn) treeBtn.classList.remove("m3invite");
    try { sessionStorage.setItem("m3invited", "1"); } catch (e) {}
  }
  function inviteStart() { if (!inviteDone && treeBtn && !IN.on) treeBtn.classList.add("m3invite"); }
  btns.forEach(function (b) { b.addEventListener("click", inviteStop); });
  cv.addEventListener("pointerdown", inviteStop);

  var skipAll = false;
  function introSkip(e) {
    if (e && e.target && e.target.closest && e.target.closest(".m3-word-trigger")) return; /* word clicks handle themselves */
    if (IN.on) { IN.rate = Math.max(IN.rate, 6); skipAll = true; } if (TY.on) typeFinish();
  }

  /* ---------- headline typing, after the intro: "inner" pulses the orbits, "outer" pulses the fabric ---------- */
  var h1El2 = hero.querySelector("h1"), h1HTML = h1El2 ? h1El2.innerHTML : "";
  var TY = { on: false, t: 0, n: 0, hold: 0, chars: [], inner: -1, outer: -1, orbT: -1, fabT: -1, cur: null };
  PLS.fabT = 0;
  var TYPE_DT = 0.11, INNER_PAUSE = 1.0;
  function typeDOM() {
    if (!h1El2) return;
    var text = h1El2.textContent, idx = 0;
    TY.inner = text.indexOf("inner"); TY.outer = text.indexOf("outer");
    function wrap(node) {
      var kids = [].slice.call(node.childNodes);
      kids.forEach(function (nd) {
        if (nd.nodeType === 3) {
          var frag = document.createDocumentFragment();
          for (var c = 0; c < nd.nodeValue.length; c++) {
            var sp = document.createElement("span"); sp.className = "m3ch"; sp.textContent = nd.nodeValue[c];
            sp.style.opacity = "0"; frag.appendChild(sp); TY.chars.push(sp); idx++;
          }
          node.replaceChild(frag, nd);
        } else if (nd.nodeType === 1) wrap(nd);
      });
    }
    wrap(h1El2);
    TY.cur = document.createElement("span"); TY.cur.className = "m3caret"; TY.cur.setAttribute("aria-hidden", "true");
    h1El2.classList.add("m3typing");
    h1El2.style.opacity = "1";
  }
  function caretAt(i) {
    if (!TY.cur) return;
    /* absolutely positioned against the headline box, so the caret never reflows the text */
    if (TY.cur.parentNode !== h1El2) h1El2.appendChild(TY.cur);
    var hr = h1El2.getBoundingClientRect(), r, x, y, hgt;
    if (i < TY.chars.length) { r = TY.chars[i].getBoundingClientRect(); x = r.left; }
    else if (TY.chars.length) { r = TY.chars[TY.chars.length - 1].getBoundingClientRect(); x = r.right; }
    else return;
    hgt = r.height * 0.72;
    y = r.top + (r.height - hgt) * 0.55;
    TY.cur.style.left = (x - hr.left + 1).toFixed(1) + "px";
    TY.cur.style.top = (y - hr.top).toFixed(1) + "px";
    TY.cur.style.height = hgt.toFixed(1) + "px";
  }
  function typeBegin(instant) {
    if (!h1El2 || !TY.chars.length) { if (h1El2) h1El2.style.opacity = ""; root.classList.remove("m3barwait"); inviteStart(); return; }
    TY.on = true; TY.t = 0; TY.n = 0; TY.hold = 0;
    caretAt(0);
    if (instant) typeFinish();
  }
  function typeFinish() {
    if (!TY.chars.length) return;
    for (var i = 0; i < TY.chars.length; i++) TY.chars[i].style.opacity = "";
    TY.on = false;
    if (TY.cur && TY.cur.parentNode) TY.cur.parentNode.removeChild(TY.cur);
    h1El2.classList.remove("m3typing");
    h1El2.innerHTML = h1HTML; h1El2.style.opacity = "";
    if (TY.orbT < 0) PLS.orb = 0; if (TY.fabT < 0) PLS.fab = 0;
    root.classList.remove("m3barwait"); /* bar fades in now that the headline is complete */
    inviteStart();
    if (pendingPulse) { if (pendingPulse === "inner") pulseOrb(); else pulseFab(); pendingPulse = null; }
  }
  function pulseEnv(u, dur) { /* graceful rise, gentle hold, smooth ease-out */
    if (u < 0 || u > dur) return 0;
    var x = u / dur, env;
    if (x < 0.24) env = easeIO(x / 0.24);
    else if (x < 0.46) env = 1;
    else env = 1 - easeIO((x - 0.46) / 0.54);
    return env * (0.9 + 0.1 * Math.cos(x * Math.PI * 3));
  }
  var PULSE_ORB = 1.9, PULSE_FAB = 1.8;
  function pulseOrb() { TY.orbT = 0; }
  function pulseFab() { TY.fabT = 0; PLS.fabT = 0; }
  var pendingPulse = null;
  if (h1El2) h1El2.addEventListener("click", function (e) {
    var w = e.target.closest && e.target.closest(".m3-word-trigger");
    if (!w) return;
    var which = w.getAttribute("data-m3word");
    if (IN.on) { /* still in the intro: fast-forward, pulse once it has settled */
      IN.rate = Math.max(IN.rate, 6); skipAll = true; pendingPulse = which; return;
    }
    if (TY.on) typeFinish();
    if (which === "inner") pulseOrb(); else pulseFab();
  });
  function typeTick(dt) {
    if (TY.orbT >= 0) { TY.orbT += dt; PLS.orb = pulseEnv(TY.orbT, PULSE_ORB); if (TY.orbT > PULSE_ORB) { TY.orbT = -1; PLS.orb = 0; } }
    if (TY.fabT >= 0) { TY.fabT += dt; PLS.fabT += dt; PLS.fab = pulseEnv(TY.fabT, PULSE_FAB); if (TY.fabT > PULSE_FAB) { TY.fabT = -1; PLS.fab = 0; } }
    if (!TY.on) return;
    if (TY.hold > 0) { TY.hold = Math.max(0, TY.hold - dt); caretAt(TY.n); return; }
    TY.t += dt;
    var n = Math.min(TY.chars.length, Math.floor(TY.t / TYPE_DT) + 1);
    while (TY.n < n) {
      TY.chars[TY.n].style.opacity = "1";
      if (TY.n === TY.inner && TY.orbT < 0) TY.orbT = 0;
      if (TY.n === TY.outer && TY.fabT < 0) { TY.fabT = 0; PLS.fabT = 0; }
      TY.n++;
      if (TY.inner >= 0 && TY.n === TY.inner + 5) {
        TY.hold = INNER_PAUSE;
        TY.t = TY.n * TYPE_DT - 0.001;
        break;
      }
    }
    caretAt(TY.n);
    if (TY.n >= TY.chars.length && TY.cur) TY.cur.style.opacity = "0";
    if (TY.n >= TY.chars.length && TY.t > TY.chars.length * TYPE_DT + 0.45) typeFinish();
  }
  if (!wantIntro) inviteStart(); /* no intro: invite straight away (never with reduced motion / ?m3still) */
  if (wantIntro) {
    IN.on = true; introState(0); introDOM();
    document.addEventListener("pointerdown", introSkip, true); /* clicking anywhere fast-forwards */
    hero.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("button")) introSkip(); }, true);
  } else {
    root.classList.remove("m3pre");
  }

  /* start: one Uncertainty approaching gently */
  if (!IN.on) addCue(UNC, 5.2, -0.4);
  if (reduce) { /* settle into a still frame */
    for (var i = 0; i < 150; i++) step(1 / 60);
    setPaused(true);
  }
  if (window.ResizeObserver) new ResizeObserver(function () { redraw(); }).observe(stage);
  else window.addEventListener("resize", redraw);
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) kick(); }, { threshold: 0 }).observe(hero);
  }
  document.addEventListener("visibilitychange", kick);
  window.m3 = { add: function (k) { addCue(k, P.intro, randLat() * 0.6); }, place: function (k, z, lat) { addCue(k, z, lat); }, names: NAMES };
  render(0.016);
  kick();
})();
