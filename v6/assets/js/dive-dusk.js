'use strict';
/* v6 · dive-dusk.js: the animals of the twilight, 200 to 1,000 m (round eight),
   where the last of the light goes.

     firefly 290 m left     hatchet 390 m right     strawberry 480 m left
     barreleye 600 m left   comb 720 m right        vampire 850 m left

   What an animal is, and what it is given: dive-scene.js, "An animal". What each one
   looks like and does is from the research notes (REFERENCES.md, "Round eight: the ocean").

   How they are drawn. Soft bodies are small solids: a grid of points in space (a
   cloak, a bell, a mantle) or a bent tube (an arm), cast into PAD, a plate of
   PW x PH px with the depth, the light and the place on the skin of every pixel;
   then each pixel gets a colour from a ramp, dithered with the plate and not with
   the frame, so nothing crawls when the animal drifts; lines go where one part
   passes in front of another; then ink goes round it all. The fish and the small
   squid are baked, a set of poses each. A body is made anew 15 times a second; its
   place in the water changes in whole pixels. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.dive || !V6.dive.water || !V6.dive.animal) return;
  const N = V6.dive, WA = N.water, { col, clamp, lerp, hash, approach } = V6, P = V6.PAL, TAU = Math.PI * 2, PI = Math.PI;
  const SL = P.slate, PL = P.plum, FL = P.flame, GR = P.groton, TP = P.topic, LY = P.ladder.day, INK = col(P.ink);
  const { sin, cos, abs, min, max, floor, round, sqrt, hypot } = Math;
  const BAY = Float32Array.from(V6.BAYER, v => v / 16);
  const ramp = (...a) => Uint32Array.from(a.map(c => col(c)));
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
  /** up from 0 between a and b, down again between c and d */
  const hump = (u, a, b, c, d) => smooth(a, b, u) * (1 - smooth(c, d, u));

  /* =============================================================== the plate */
  const PW = 120, PH = 120, PN = PW * PH, CX = 60, CY = 60;
  const PAD = new V6.Surface(PW, PH), PB = PAD.buf;
  const Z = new Float32Array(PN), PU = new Float32Array(PN), PV = new Float32Array(PN), PS = new Float32Array(PN), PR = new Float32Array(PN);
  const ID = new Uint8Array(PN);                                       // whose pixel it is, 0: nobody's
  const GLASS = 1;                                                     // a pixel inside the body that shows the water behind it
  function begin() { PB.fill(0); Z.fill(-1e6); ID.fill(0); }

  /* a grid of points, nu by nv: x, y (px from the plate's middle), z toward us */
  const MAXV = 1400, GX = new Float32Array(MAXV), GY = new Float32Array(MAXV), GZ = new Float32Array(MAXV), GS = new Float32Array(MAXV), GR_ = new Float32Array(MAXV);
  const LX = -0.38, LY_ = -0.8, LZ = 0.46;                             // where the light is: above, a little left, a little in front
  /** cast the grid. wrap: the last column meets the first; its front gets id, its back id + 1 (two) or nothing;
      flip: which way round is the outside; u runs 0..uMax, v 0..1 */
  function weave(nu, nv, wrap, id, o) {
    const cols = nu, two = o && o.two, sgn = o && o.flip ? -1 : 1, uMax = (o && o.u) || 1;
    for (let i = 0; i < cols; i++) for (let j = 0; j < nv; j++) {
      const k = i * nv + j, a = (wrap ? (i + 1) % cols : min(i + 1, cols - 1)) * nv + j, b = (wrap ? (i + cols - 1) % cols : max(i - 1, 0)) * nv + j, c = i * nv + min(j + 1, nv - 1), d = i * nv + max(j - 1, 0);
      const ax = GX[a] - GX[b], ay = GY[a] - GY[b], az = GZ[a] - GZ[b], bx = GX[c] - GX[d], by = GY[c] - GY[d], bz = GZ[c] - GZ[d];
      let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = (sgn / (sqrt(x * x + y * y + z * z) || 1));
      x *= l; y *= l; z *= l; GS[k] = x * LX + y * LY_ + z * LZ; GR_[k] = z;
    }
    const n = wrap ? cols : cols - 1;
    for (let i = 0; i < n; i++) { const i2 = (i + 1) % cols, u0 = i / n * uMax, u1 = (i + 1) / n * uMax; for (let j = 0; j < nv - 1; j++) {
      const a = i * nv + j, b = i2 * nv + j, v0 = j / (nv - 1), v1 = (j + 1) / (nv - 1);
      tri(a, b, a + 1, u0, v0, u1, v0, u0, v1, id, two, sgn); tri(b, b + 1, a + 1, u1, v0, u1, v1, u0, v1, id, two, sgn);
    } }
  }
  function tri(a, b, c, ua, va, ub, vb, uc, vc, id, two, sgn) {
    const ax = GX[a] + CX, ay = GY[a] + CY, bx = GX[b] + CX, by = GY[b] + CY, cx = GX[c] + CX, cy = GY[c] + CY, area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (abs(area) < 1e-4) return;
    const front = area * sgn > 0; if (!front && !two) return;
    const who = front ? id : id + 1, s = front ? 1 : -1, w = 1 / area;
    const x0 = max(0, Math.ceil(min(ax, bx, cx) - 0.01)), x1 = min(PW - 1, floor(max(ax, bx, cx) + 0.01)), y0 = max(0, Math.ceil(min(ay, by, cy) - 0.01)), y1 = min(PH - 1, floor(max(ay, by, cy) + 0.01));
    if (x1 < x0 || y1 < y0) return;
    const px = (by - cy) * w, qx = (cy - ay) * w, za = GZ[a], zb = GZ[b], zc = GZ[c], sa = GS[a], sb = GS[b], sc = GS[c], ra = GR_[a], rb = GR_[b], rc = GR_[c];
    for (let y = y0; y <= y1; y++) {
      let p = ((bx - x0) * (cy - y) - (by - y) * (cx - x0)) * w, q = ((cx - x0) * (ay - y) - (cy - y) * (ax - x0)) * w;
      for (let x = x0, k = y * PW + x0; x <= x1; x++, k++, p += px, q += qx) {
        const r = 1 - p - q; if (p < -0.02 || q < -0.02 || r < -0.02) continue;
        const z = p * za + q * zb + r * zc; if (z <= Z[k]) continue;
        Z[k] = z; ID[k] = who; PU[k] = p * ua + q * ub + r * uc; PV[k] = p * va + q * vb + r * vc; PS[k] = (p * sa + q * sb + r * sc) * s; PR[k] = (p * ra + q * rb + r * rc) * s;
      }
    }
  }

  /* a tube along points TX, TY, TZ with radii TR (n of them): an arm, a tentacle. u: -1..1 across, v: 0..1 along */
  const TX = new Float32Array(64), TY = new Float32Array(64), TZ = new Float32Array(64), TR = new Float32Array(64);
  function tube(n, id) {
    for (let i = 0; i < n - 1; i++) {
      const ax = TX[i] + CX, ay = TY[i] + CY, bx = TX[i + 1] + CX, by = TY[i + 1] + CY, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-6, l = sqrt(l2), ra = TR[i], rb = TR[i + 1], R = max(ra, rb, 0.5) + 0.5;
      const x0 = max(0, floor(min(ax, bx) - R)), x1 = min(PW - 1, Math.ceil(max(ax, bx) + R)), y0 = max(0, floor(min(ay, by) - R)), y1 = min(PH - 1, Math.ceil(max(ay, by) + R));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const q = clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1), ex = x - ax - dx * q, ey = y - ay - dy * q, d = sqrt(ex * ex + ey * ey), r = max(0.5, ra + (rb - ra) * q); if (d > r) continue;
        const h = sqrt(max(0, 1 - d * d / (r * r))), z = TZ[i] + (TZ[i + 1] - TZ[i]) * q + r * h, k = y * PW + x; if (z <= Z[k]) continue;
        Z[k] = z; ID[k] = id; PU[k] = (ex * -dy + ey * dx) / l / r; PV[k] = (i + q) / (n - 1); PS[k] = ex / r * LX + ey / r * LY_ + h * LZ; PR[k] = h;
      }
    }
  }
  /** a ball, squashed and turned */
  function ball(cx, cy, cz, rx, ry, a, id) {
    const c = cos(a || 0), s = sin(a || 0), R = max(rx, ry) + 1; cx += CX; cy += CY;
    for (let y = max(0, floor(cy - R)); y <= min(PH - 1, cy + R); y++) for (let x = max(0, floor(cx - R)); x <= min(PW - 1, cx + R); x++) {
      const dx = x - cx, dy = y - cy, u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry, d = u * u + v * v; if (d > 1) continue;
      const h = sqrt(1 - d), z = cz + h * min(rx, ry), k = y * PW + x; if (z <= Z[k]) continue;
      Z[k] = z; ID[k] = id; PU[k] = u; PV[k] = v; PS[k] = (u * c - v * s) * LX + (u * s + v * c) * LY_ + h * LZ; PR[k] = h;
    }
  }
  /** is this pixel at the edge of a part that another part passes in front of */
  function under(k, gap) {
    const z = Z[k] + gap, i = ID[k];
    return (ID[k - 1] !== i && Z[k - 1] > z) || (ID[k + 1] !== i && Z[k + 1] > z) || (ID[k - PW] !== i && Z[k - PW] > z) || (ID[k + PW] !== i && Z[k + PW] > z);
  }
  /** a dot on the plate, only where there is body (over) */
  function dot(x, y, c) { x = round(x + CX); y = round(y + CY); if (x < 0 || y < 0 || x >= PW || y >= PH) return; PB[y * PW + x] = c; }
  function dotOn(x, y, c) { x = round(x + CX); y = round(y + CY); if (x < 0 || y < 0 || x >= PW || y >= PH) return; const k = y * PW + x; if (PB[k] > 1) PB[k] = c; }
  const zAt = (x, y) => { x = round(x + CX); y = round(y + CY); return x < 0 || y < 0 || x >= PW || y >= PH ? -1e6 : Z[y * PW + x]; };

  /* a finished body: its pixels, ink round them, its middle at (cx, cy) */
  function Body(w, h) { return { s: new V6.Surface(w, h), w, h, cx: w >> 1, cy: h >> 1 }; }
  /** take what is on the plate into a body, with its ink */
  function take(B, dy) {
    const s = B.s.buf, w = B.w, h = B.h, x0 = CX - B.cx, y0 = CY - B.cy + (dy || 0);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const X = x0 + i, Y = y0 + j; let c = 0;
      if (X > 0 && Y > 0 && X < PW - 1 && Y < PH - 1) { const k = Y * PW + X; c = PB[k]; if (!c && (PB[k - 1] || PB[k + 1] || PB[k - PW] || PB[k + PW])) c = INK; }
      s[j * w + i] = c;
    }
  }
  /** the second drawing, for the cream line round it: nothing is behind it */
  const ghost = g => !g.buf[0];
  function put(g, B, x, y) {
    const s = B.s.buf, w = B.w, h = B.h, b = g.buf, W = g.W, gh = ghost(g), x0 = round(x) - B.cx + g.ox, y0 = round(y) - B.cy + g.oy;
    for (let j = max(0, g.cy0 - y0); j < min(h, g.cy1 - y0); j++) for (let i = max(0, g.cx0 - x0); i < min(w, g.cx1 - x0); i++) {
      const c = s[j * w + i]; if (!c) continue;
      if (c === GLASS) { if (gh) b[(y0 + j) * W + x0 + i] = INK; continue; }
      b[(y0 + j) * W + x0 + i] = c;
    }
  }
  /** how far from its home an animal of width w hangs, so that it is in open water: between the submarine and the
      keys, or the wall. x: 0 beside the submarine, 1 at the far side */
  function berth(api, w, x) {
    const L = api.lane, left = L.x1 <= 0, keys = api.W < 260 ? 23 : 27, a = left ? max(L.x0, -api.W / 2 + keys) : L.x0, b = left ? L.x1 : min(L.x1, api.W / 2 - 24), n = left ? b - 3 : a + 3;
    const f = left ? a + w / 2 : b - w / 2, m = left ? n - w / 2 : n + w / 2;       // against the far side, against the near one
    return ((left ? f >= m : f <= m) ? m : lerp(m, f, x === undefined ? 0.5 : x)) + api.sub.x;
  }
  /** nothing of it is in the frame: it is not posed and not drawn */
  const off = (g, y, h) => y + h < 0 || y - h > g.H;
  const POSES = 15;                                                    // a body's own frames a second

  /** a deed: u runs 0..1 over d seconds, -1 when there is none. A click late in one asks for the next; motion off: it is held, and let go */
  function Deed(d) { return { d, u: -1, held: false, again: false }; }
  function begins(D) {
    if (!V6.motion) { D.held = !D.held; D.u = -1; return D.held; }
    D.held = false; if (D.u >= 0) { if (D.u > 0.6) D.again = true; return false; }
    D.u = 0; return true;
  }
  /** the click: the deed and its sound */
  function clicked(api, D, name) { if (begins(D)) api.play('animal.' + name); }
  /** true when a deed asked for during the last one begins by itself */
  function runs(D, dt) {
    if (V6.motion) D.held = false;
    if (D.u < 0) return false;
    D.u += dt / D.d; if (D.u < 1) return false;
    D.u = -1; if (!D.again) return false;
    D.again = false; D.u = 0; return true;
  }

  /* ============================================================ vampire squid
     A dark red bell with two ears for fins and eight arms in one cloak. The cloak is a
     grid: eight arms round, each a line that starts at the head and bends by the angle
     `fall` along its way (0: straight down, PI: straight up), the web between them
     shorter at the hem. Startled, every arm bends over the head and the inside is out. */
  const VR = ramp(P.flameDeep, GR[0], GR[1], GR[2], GR[3], GR[4]), VIN = ramp(PL[1], PL[2], PL[3], PL[4], PL[5], PL[6]), VEYE = ramp(TP.rink[0], TP.rink[1], TP.rink[2], TP.rink[3], LY[5]);
  const VAMP = Body(92, 92), VTIP = new Float32Array(8 * 4);
  const SAG = [0, 0.17, 0.25, 0.17];
  /** o = { k size, lean, yaw, open 0..1, inv 0..1, peek 0..1, flap (the ears' turn, radians), lx, ly (where it looks, -1..1), lid 0..1, wide 0..1 } */
  function vampire(o) {
    begin();
    const k = o.k, cl = cos(o.lean), sl = sin(o.lean), PIT = 0.24, cp = cos(PIT), sp = sin(PIT), inv = o.inv, L = lerp(36, 45, inv), tuck = inv * 7;
    const at = (i, x, y, z) => { const y1 = y * cp - z * sp, z1 = z * cp + y * sp; GX[i] = (x * cl - y1 * sl) * k; GY[i] = (x * sl + y1 * cl) * k; GZ[i] = z1 * k; };
    /* the cloak */
    const nu = 32, nv = 10;
    for (let i = 0; i < nu; i++) {
      const th = i / nu * TAU + o.yaw, c = cos(th), s = sin(th), len = L * (1 - SAG[i & 3] * (1 - inv * 0.35)), wob = sin(o.t * 1.7 + (i >> 2) * 2.1) * 0.05;
      const pk = o.peek ? 0.62 * o.peek * Math.exp(-((th - 1.05) % TAU) * ((th - 1.05) % TAU) * 2.2) : 0, q = max(0, inv - pk);
      let r = lerp(8.6, 2.5, inv), y = lerp(4.5, 9.5, inv); const ds = len / (nv - 1);
      for (let j = 0; j < nv; j++) {
        const v = j / (nv - 1), down = lerp(1.25, 0.02, smooth(0, 0.6, v)) + o.open * 0.5 * v + wob * v * 2 + v * v * v * 0.3, up = 1.35 + 3.05 * Math.pow(v, 0.95) + wob;
        const late = smooth(v * 0.35, 0.65 + v * 0.35, q), fall = lerp(down, up, late);
        at(i * nv + j, r * c, y, r * s);
        if ((i & 3) === 0 && j === nv - 1) { const a = i >> 2, m = i * nv + j; VTIP[a * 4] = GX[m]; VTIP[a * 4 + 1] = GY[m]; VTIP[a * 4 + 2] = GZ[m]; }
        if ((i & 3) === 0) SPA[(i >> 2) * nv + j] = fall;
        r += sin(fall) * ds; y += cos(fall) * ds;
      }
    }
    weave(nu, nv, true, 1, OUTIN);
    /* the soft points inside it */
    let n = 0;
    for (let a = 0; a < 8; a++) for (let j = 2; j < nv; j++) {
      const m = a * 4 * nv + j, th = a / 8 * TAU + o.yaw, f = SPA[a * nv + j], nr = -cos(f), x = nr * cos(th), y = sin(f), z = nr * sin(th), y1 = y * cp - z * sp, z1 = z * cp + y * sp;
      if (z1 < -0.3) continue;
      SPK[n++] = GX[m]; SPK[n++] = GY[m]; SPK[n++] = GZ[m]; SPK[n++] = x * cl - y1 * sl; SPK[n++] = x * sl + y1 * cl; SPK[n++] = z1;
    }
    /* the mantle, tucked in when it hides */
    const mu = 18, mv = 9, tall = lerp(27, 17, inv);
    for (let i = 0; i < mu; i++) { const th = i / mu * TAU, c = cos(th), s = sin(th); for (let j = 0; j < mv; j++) { const v = j / (mv - 1), r = lerp(9.4, 10.8, smooth(0, 0.4, v)) * sqrt(max(0, 1 - Math.pow(v, 2.8))); at(i * mv + j, r * c, 5 - tuck * 0.4 - v * tall, r * s * 0.9); } }
    weave(mu, mv, true, 3, { flip: true });
    /* the ears */
    for (const d of [-1, 1]) {
      const fu = 8, fv = 5, b = 0.32 + 0.62 * sin(o.flap) - inv * 0.9, g = 0.25 + 0.75 * cos(o.flap - 0.5), dx = cos(b) * d, dy = -sin(b), cx = -dy * d, cy = dx * d;
      for (let i = 0; i < fu; i++) { const e = i / (fu - 1), w = 5.4 * Math.pow(sin(PI * (0.16 + 0.8 * e)), 0.8), l = 1 + e * lerp(12.5, 7, inv), bend = e * e * sin(o.flap - 1.2) * 2.6; for (let j = 0; j < fv; j++) { const q = (j / (fv - 1) - 0.5) * 2 * w, cg = cos(g * 0.9), sg = sin(g * 0.9); at(i * fv + j, d * 7.2 + dx * l + cx * (q * cg + bend), 5 - tall * 0.72 + dy * l + cy * (q * cg + bend), q * sg + 1.5); } }
      weave(fu, fv, false, 5, { two: true });
    }
    /* the eyes: one on each side of the head */
    const ex = [], R = lerp(4.7, 5.1, o.wide);
    for (const d of [-1, 1]) { at(1390, d * (8.7 - inv * 1.5) + o.lx * 0.9, 1.2 - tuck, 6.5 - inv * 2); ball(GX[1390], GY[1390], GZ[1390], R * k + 0.4, R * k + 0.4, 0, d < 0 ? 7 : 8); EYE[d < 0 ? 0 : 1].x = GX[1390]; EYE[d < 0 ? 0 : 1].y = GY[1390]; EYE[d < 0 ? 0 : 1].z = GZ[1390]; }

    /* its colours */
    for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) {
      const p = y * PW + x, id = ID[p]; if (!id) continue;
      const s = PS[p], v = PV[p], d8 = (BAY[(x & 3) | ((y & 3) << 2)] - 0.47) * 0.6; let q;
      if (id === 1) { const a = PU[p] * 8, f = abs(a - round(a)); q = 2.1 + s * 1.7 - v * 0.25 + (f < 0.075 ? 1 : f > 0.36 ? -0.55 : 0) + d8; PB[p] = under(p, 2.5) ? VR[0] : VR[clamp(floor(q), 0, 5)]; }
      else if (id === 2) { const a = PU[p] * 8, f = abs(a - round(a)); q = 0.7 + max(-0.2, s) * (1.2 + inv * 1.5) + v * (1.1 + inv * 0.3) + (f < 0.085 ? 1.1 : f > 0.34 ? -0.5 : 0) + d8; PB[p] = under(p, 2.5) ? VIN[0] : VIN[clamp(floor(q), 0, 4)]; }
      else if (id === 3) { q = 2.0 + s * 2.3 + d8; PB[p] = under(p, 1) ? VR[0] : VR[clamp(floor(q), 0, 5)]; }
      else if (id < 7) { q = 2.5 + abs(s) * 1.6 + (PU[p] > 0.8 ? 0.6 : 0) + (abs(PV[p] * 4 - round(PV[p] * 4)) < 0.14 && PU[p] > 0.2 ? -0.9 : 0) + d8 * 0.6; PB[p] = under(p, 0.6) ? VR[0] : VR[clamp(floor(q), 1, 5)]; }
      else {
        /* an eye: a dark rim of skin, blue, a wide pupil that looks at things */
        const u = PU[p] * (R + 0.4), w = PV[p] * (R + 0.4), r = hypot(PU[p], PV[p]), a = hypot(u - o.lx * 1.5, w - o.ly * 1.3), pr = lerp(2.35, 1.5, o.wide);
        const lid = -1.05 + o.lid * 2.2;
        if (r > 0.86) PB[p] = VR[PV[p] < -0.2 ? 3 : 1]; else if (PV[p] < lid) PB[p] = VR[PV[p] > lid - 0.3 ? 1 : 3];
        else if (a < pr) PB[p] = DEEP; else PB[p] = VEYE[clamp(floor(2.5 - PV[p] * 1.2 + (a < pr + 1 ? 0.6 : 0) + d8), 1, 3)];
      }
    }
    /* a glint in each eye */
    if (o.lid < 0.4) for (const e of EYE) { const X = e.x - 1.4 * k, Y = e.y - 1.7 * k, m = round(Y + CY) * PW + round(X + CX); if (ID[m] >= 7) { dot(X, Y, WHITE); dot(X + 1, Y, VEYE[3]); } }
    /* the soft points, over what they stand on; past the hem they stick out */
    for (let i = 0; i < n; i += 6) {
      const x = SPK[i], y = SPK[i + 1], z = SPK[i + 2], len = (1.6 + inv * 2.6) * k;
      for (let q = 0; q <= len; q++) { const X = x + SPK[i + 3] * q, Y = y + SPK[i + 4] * q, zz = z + SPK[i + 5] * q + 1.4; if (zAt(X, Y) > zz) break; dot(X, Y, VIN[q > len - 1 ? 5 : 4]); }
    }
    take(VAMP);
  }
  const SPK = new Float32Array(8 * 10 * 6), SPA = new Float32Array(8 * 10), OUTIN = { two: true, flip: true }, EYE = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }], DEEP = col(P.deep), WHITE = col(P.white);

  N.animal('vampire', {
    from: 760, to: 950, at: 850, len: 80, lane: 'left', x: 0.5,
    make(api) {
      const D = Deed(3.4), o = { k: 1, lean: 0, yaw: 0, open: 0, inv: 0, peek: 0, flap: 0.6, lx: 0.5, ly: 0, lid: 0, wide: 0, t: 0 };
      let X = 0, Y = 0, lx = 0.6, ly = 0, shy = 0, last = -1, seen = 0, lit = 0;
      /* two threads that trail out of the cloak and catch what falls */
      const TH = [0, 1];
      function pose(t) {
        const u = D.held ? 0.45 : D.u, w = t * 3.3;
        o.k = api.H < 150 ? 0.78 : api.W < 260 ? 0.88 : 1; o.t = t;
        o.flap = w + 0.55 * sin(w); o.open = 0.22 + 0.22 * sin(t * 1.1) - shy * 0.25; o.yaw = 0.2 + 0.35 * sin(t * 0.31); o.lean = 0.07 * sin(t * 0.52) - shy * 0.08;
        const b = (t + 1.3) % 4.3; o.lid = b < 0.24 ? 1 - abs(b / 0.12 - 1) : 0; o.wide = 0; o.inv = 0; o.peek = 0;
        if (u >= 0) {
          const back = seg(u, 0.74, 0.97);
          o.inv = smooth(0.07, 0.23, u) * (1 - smooth(0, 1, back) * (1 + 0.12 * sin(back * PI)));
          o.open += -0.5 * hump(u, 0, 0.05, 0.08, 0.16) + 0.9 * hump(u, 0.84, 0.93, 0.95, 1);
          o.wide = hump(u, 0, 0.03, 0.2, 0.3) + hump(u, 0.88, 0.92, 0.95, 1) * 0.5; o.lid = u > 0.9 && u < 0.95 ? 1 : 0;
          o.peek = hump(u, 0.52, 0.58, 0.67, 0.7); o.lean += sin(u * 70) * 0.05 * hump(u, 0.18, 0.24, 0.3, 0.4);
        }
        o.lx = lx; o.ly = ly;
      }
      return {
        update(dt, t, near) {
          if (runs(D, dt)) api.play('animal.vampire');
          seen = near; shy = V6.motion ? approach(shy, near, 1.4, dt) : near;
          const dx = clamp((api.sub.x - X) / 60, -1, 1), dy = clamp((api.sub.y - Y) / 50, -1, 1); lx = V6.motion ? approach(lx, dx, 5, dt) : dx; ly = V6.motion ? approach(ly, dy, 5, dt) : dy;
          X = round(berth(api, 54 * o.k, 0.3 + shy * 0.15) + (V6.motion ? sin(t * 0.37) * 3 : 0));
          Y = round((V6.motion ? -1.8 * cos(t * 3.3 - 0.9) + sin(t * 0.6) * (api.H < 150 ? 1 : 2.5) : 0)) - (api.H < 150 ? 9 : 4);
          const u = D.held ? 0.3 : D.u; lit = u < 0 ? 0 : hump(u, 0.12, 0.2, 0.68, 0.9);
        },
        draw(g, x, y, t) {
          if (off(g, y + Y, 56)) return;
          const q = V6.motion ? floor(t * POSES) : -2 - (D.held ? 1 : 0); if (q !== last || !V6.motion) { last = q; pose(t); vampire(o); }
          x += X; y += Y;
          if (seen > 0) api.lit(X, Y + 2, 74 * o.k, seen * 0.74); if (lit > 0) api.lit(X, Y, 44, lit * 0.6);
          if (!ghost(g) && o.inv < 0.5) for (const d of TH) thread(g, x + (d ? 9 : -7) * o.k, y + 24 * o.k, t, d);
          put(g, VAMP, x, y);
        },
        lights(g, x, y, t) {
          if (off(g, y + Y, 56)) return;
          x += X; y += Y; const u = D.held ? 0.36 : D.u;
          for (let a = 0; a < 8; a++) {
            const i = a * 4, tx = x + VTIP[i], ty = y + VTIP[i + 1]; if (VTIP[i + 2] < zAt(VTIP[i], VTIP[i + 1]) - 3) continue;
            const wave = 0.5 + 0.5 * sin(t * 9 - a * 0.8), k = u >= 0 ? lit * (0.55 + 0.45 * wave) : 0;
            if (k > 0.05) WA.glow(g, tx, ty, 4 + 5 * k, 'blue', k); else if (sin(t * 1.4 + a * 1.9) > 0.35) g.p(round(tx), round(ty), VEYE[2]);
          }
          if (u >= 0) cloud(g, x, y, u, t);
        },
        act() { clicked(api, D, 'vampire'); },
        box: () => ({ x: X, y: Y + 4, w: 46 * o.k, h: 62 * o.k })
      };
    }
  });
  /** a thread of the vampire squid, out to one side, with what has stuck to it */
  const TCOL = [col(PL[4]), col(PL[5]), col(SL[8])];
  function thread(g, x, y, t, d) {
    const n = 44; let px = 0, py = 0;
    for (let i = 0; i < n; i++) { const v = i / n, X = round(x + (d ? 1 : -1) * (i * 0.42 + sin(v * 5 + t * 0.7 + d) * 3 * v)), Y = round(y + i * 0.55 + sin(v * 7 - t * 1.1 + d * 2) * 2.4 * v); if (i && (X !== px || Y !== py)) g.p(X, Y, TCOL[v > 0.55 ? 0 : 1]); if (i % 13 === 9) { g.p(X, Y + 1, TCOL[2]); g.p(X + 1, Y + 1, TCOL[2]); } px = X; py = Y; }
  }
  /** what it lets out: a glowing cloud that hangs, turns and goes out */
  function cloud(g, x, y, u, t) {
    const s = seg(u, 0.2, 0.92); if (s <= 0 || s >= 1) return;
    for (let i = 0; i < 46; i++) {
      const a = hash(i, 3, 61) * TAU, b = hash(i, 4, 61), life = 0.45 + 0.55 * hash(i, 5, 61), v = s / life; if (v >= 1) continue;
      const r = (14 + 30 * b) * (1 - Math.exp(-4.2 * v)) + 6, X = round(x + cos(a + v * 0.5) * r * 1.1), Y = round(y - 2 + sin(a + v * 0.5) * r * 0.85 - v * 4 + sin(t * 2 + i) * 1.2), k = (1 - v) * (0.7 + 0.3 * sin(t * 11 + i * 2.2));
      if (k > 0.62) { g.p(X - 1, Y, VEYE[1]); g.p(X + 1, Y, VEYE[1]); g.p(X, Y - 1, VEYE[1]); g.p(X, Y + 1, VEYE[1]); }
      g.p(X, Y, VEYE[k > 0.6 ? 4 : k > 0.35 ? 3 : k > 0.15 ? 2 : 1]);
    }
  }

  /* ========================================================== strawberry squid
     It hangs aslant, tail up, arms down. The eye on the upper side is twice as wide as the
     one on the lower: that one looks up for shadows, this one down for flashes. All over it
     are small lights, set like seeds (JEW: where they are now, and whether they can be seen). */
  const SQ = ramp(GR[0], FL[0], FL[1], FL[2], FL[3], FL[4]), SQF = ramp(FL[0], FL[1], FL[2], TP.shared[2], TP.shared[3], FL[5]), SEYE = ramp(TP.research[0], TP.research[1], TP.research[2], TP.research[3], TP.build[3], LY[5]);
  const STRAW = Body(96, 96), JEW = new Float32Array(4 * 150), JW = { n: 0 }, SE = { bx: 0, by: 0, sx: 0, sy: 0 };
  const JLIT = ramp(FL[4], TP.research[3], FL[5]);
  /** o = { k, lean, t, gx, gy (the big eye, -1..1), hx, hy (the small one), wide 0..1, lid, lid2 0..1, puff 0..1 (its breath), lit 0..1, reach 0..1 (the arms, together) } */
  function strawberry(o) {
    begin();
    const k = o.k, cl = cos(o.lean), sl = sin(o.lean), PIT = 0.22, cp = cos(PIT), sp = sin(PIT), t = o.t;
    let qx = 0, qy = 0, qz = 0;
    const tf = (x, y, z) => { const y1 = y * cp - z * sp; qz = (z * cp + y * sp) * k; qx = (x * cl - y1 * sl) * k; qy = (x * sl + y1 * cl) * k; };
    const at = (i, x, y, z) => { tf(x, y, z); GX[i] = qx; GY[i] = qy; GZ[i] = qz; };
    const fat = 1 + o.puff * 0.07, rad = v => (v < 0.3 ? lerp(8.6, 10.4, smooth(0, 0.3, v)) : 10.4 * sqrt(max(0, 1 - Math.pow((v - 0.3) / 0.7, 2.5)))) * fat, LEN = 32, Y0 = -5;
    /* the arms: eight, and two longer ones that hang between them */
    for (let a = 0; a < 10; a++) {
      const long = a >= 8, th = long ? (a === 8 ? 0.9 : 2.2) : (a + 0.5) / 8 * TAU, c = cos(th), s = sin(th), n = 13, len = long ? 37 : 25 + 4 * hash(a, 1, 5);
      let r = long ? 2.5 : 4.4, y = 7, tw = 0; const ds = len / (n - 1);
      for (let i = 0; i < n; i++) {
        const v = i / (n - 1), w = t * 1.5 + a * 1.9, curl = long ? 0.12 : 0.75 * smooth(0.45, 1, v) * (1 - o.reach) + 0.12, f = 0.5 * (1 - smooth(0, 0.4, v)) * (1 - o.reach * 0.6) + curl * (1 + 0.35 * sin(w * 0.6)) * v * 1.25 + 0.2 * sin(w - v * 4) * v;
        tw += 0.16 * sin(w * 0.8 - v * 3) * v;
        tf(r * c + tw * 6 * s, y, r * s - tw * 6 * c); TX[i] = qx; TY[i] = qy; TZ[i] = qz; TR[i] = (long ? lerp(1.2, v > 0.8 ? 1.7 : 0.7, smooth(0, 0.3, v)) : lerp(2.7, 0.7, v)) * k;
        r += sin(f) * ds; y += cos(f) * ds;
      }
      tube(n, 20 + a);
    }
    /* the mantle */
    const mu = 20, mv = 11;
    for (let i = 0; i < mu; i++) { const th = i / mu * TAU, c = cos(th), s = sin(th); for (let j = 0; j < mv; j++) { const v = j / (mv - 1), r = rad(v); at(i * mv + j, r * c, Y0 - v * LEN, r * s); } }
    weave(mu, mv, true, 3, { flip: true });
    /* its two fins, one round leaf at the tail */
    for (const d of [-1, 1]) {
      const fu = 9, fv = 5;
      for (let i = 0; i < fu; i++) { const e = i / (fu - 1), v = 0.5 + e * 0.54, w = 9.5 * Math.pow(sin(PI * clamp(0.06 + e * 0.9, 0, 1)), 0.75); for (let j = 0; j < fv; j++) { const q = j / (fv - 1); at(i * fv + j, d * (rad(min(1, v)) * 0.55 + q * (w + 3)), Y0 - v * LEN + q * q * 1.5, -1 + q * 3.4 * sin(t * 4.2 - e * 4.6 + (d > 0 ? 0.5 : 0))); } }
      weave(fu, fv, false, 5, { two: true });
    }
    /* the head, and the eyes on its two sides */
    tf(0, 1.5, 0); ball(qx, qy, qz, 8.2 * k, 8.4 * k, 0, 7);
    const RB = lerp(8.2, 9.2, o.wide) * k, RS = 3.9 * k;
    tf(8.2, 0.6, 5); ball(qx, qy, qz, RB, RB, 0, 9); SE.bx = qx; SE.by = qy; const eb = RB / k;
    tf(-7.6, 2.8, 5); ball(qx, qy, qz, RS, RS, 0, 10); SE.sx = qx; SE.sy = qy;

    for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) {
      const p = y * PW + x, id = ID[p]; if (!id) continue;
      const s = PS[p], v = PV[p], d8 = (BAY[(x & 3) | ((y & 3) << 2)] - 0.47) * 0.55; let q;
      if (id === 3) { q = 1.9 + s * 2.2 - (v < 0.06 ? 1.2 : 0) + d8; PB[p] = under(p, 1) ? SQ[0] : SQ[clamp(floor(q), 0, 4)]; }
      else if (id === 5 || id === 6) { q = 2.6 + s * 0.9 + PU[p] * 0.3 + v * 1.1 - (abs(PU[p] * 6 - round(PU[p] * 6)) < 0.13 && v > 0.25 ? 0.9 : 0) + d8; PB[p] = under(p, 0.6) ? SQ[1] : SQF[clamp(floor(q), 1, 4)]; }
      else if (id === 7) { q = 1.8 + s * 2 + d8; PB[p] = under(p, 1) ? SQ[0] : SQ[clamp(floor(q), 0, 4)]; }
      else if (id >= 20) { q = (id >= 28 ? 2.6 : 2) + s * 1.7 - (Z[p] < -3 ? 0.8 : 0) + d8; PB[p] = under(p, 0.9) ? SQ[0] : SQ[clamp(floor(q), 0, 4)]; }
      else {
        const big = id === 9, R = big ? eb : 3.9, u = PU[p] * R, w = v * R, r = hypot(PU[p], v), lx = big ? o.gx * 2.6 : o.hx * 1.2, ly = big ? o.gy * 2.8 : o.hy * 1.3, a = hypot(u - lx, w - ly), lid = -1.08 + (big ? o.lid : o.lid2) * 2.2, pr = big ? lerp(3.1, 4.5, o.wide) : 1.7;
        if (r > (big ? 0.87 : 0.78)) PB[p] = SQ[v < -0.3 ? 3 : v > 0.45 ? 0 : 1]; else if (v < lid) PB[p] = SQ[v > lid - 0.16 ? 1 : v > lid - 0.5 ? 2 : 3];
        else if (a < pr) PB[p] = DEEP;
        else if (big) PB[p] = SEYE[clamp(floor(2.7 - v * 1.3 + (a < pr + 1.2 ? 0.9 : 0) + d8), 1, 4)]; else PB[p] = VEYE[v < 0.1 ? 3 : 2];
      }
    }
    /* what shines in the big eye */
    if (o.lid < 0.4) { const X = SE.bx - 3.2 * k, Y = SE.by - 3.6 * k; dot(X, Y, WHITE); dot(X + 1, Y, WHITE); dot(X, Y + 1, WHITE); }
    if (o.lid2 < 0.4) dot(SE.sx - 1, SE.sy - 1.6, WHITE);
    /* the seeds: rows round the mantle, a few on the head, one line down each arm */
    let n = 0;
    const seed = (x, y, z, v) => { tf(x, y, z); const X = round(qx + CX), Y = round(qy + CY); if (n >= JEW.length || X < 1 || Y < 1 || X >= PW - 1 || Y >= PH - 1) return; const m = Y * PW + X, id = ID[m]; if ((id !== 3 && id !== 7 && id < 20) || Z[m] > qz + 2.2 * k || PR[m] < 0.25) return; JEW[n] = qx; JEW[n + 1] = qy; JEW[n + 2] = v; JEW[n + 3] = (n >> 2) % 3; n += 4; PB[m] = JLIT[(n >> 2) % 3 === 1 ? 1 : 0]; const b = m + PW; if (ID[b] === id && PB[b] !== JLIT[0] && PB[b] !== JLIT[1]) PB[b] = SQ[0]; };
    for (let j = 0; j < 7; j++) for (let a = 0; a < 9; a++) { const v = 0.1 + j * 0.13, th = (a + (j & 1) * 0.5) / 9 * TAU + 0.2, r = rad(v); seed(r * cos(th), Y0 - v * LEN, r * sin(th), 0.55 - v * 0.55); }
    for (let i = 0; i < 5; i++) seed(-4 + i * 2, 4.6 + (i & 1) * 1.6, 7.6, 0.6);
    for (let a = 0; a < 8; a++) {
      const th = (a + 0.5) / 8 * TAU, c = cos(th), s = sin(th), len = 25 + 4 * hash(a, 1, 5), ds = len / 12; let r = 4.4, y = 7, tw = 0; if (s < -0.5) continue;
      for (let i = 0; i < 12; i++) { const v = i / 12, w = t * 1.5 + a * 1.9, f = 0.5 * (1 - smooth(0, 0.4, v)) * (1 - o.reach * 0.6) + (0.75 * smooth(0.45, 1, v) * (1 - o.reach) + 0.12) * (1 + 0.35 * sin(w * 0.6)) * v * 1.25 + 0.2 * sin(w - v * 4) * v; tw += 0.16 * sin(w * 0.8 - v * 3) * v; if (i % 3 === 2) seed(r * c + tw * 6 * s, y, r * s - tw * 6 * c + 2, 0.62 + v * 0.38); r += sin(f) * ds; y += cos(f) * ds; }
    }
    JW.n = n;
    take(STRAW);
  }

  N.animal('strawberry', {
    from: 400, to: 575, at: 480, len: 80, lane: 'left', x: 0.5,
    make(api) {
      const D = Deed(3.2), o = { k: 1, lean: -0.6, t: 0, gx: 0.2, gy: -1, hx: -0.3, hy: 1, wide: 0, lid: 0, lid2: 0, puff: 0, reach: 0 };
      let X = 0, Y = 0, last = -1, seen = 0, gx = 0.2, gy = -1, hx = -0.3, hy = 1, u = -1;
      const to = (a, b, k, dt) => (V6.motion ? approach(a, b, k, dt) : b);
      return {
        update(dt, t, near) {
          if (runs(D, dt)) api.play('animal.strawberry');
          u = D.held ? 0.4 : D.u; seen = near;
          const dx = clamp((api.sub.x - X - SE.bx) / 60, -1, 1), dy = clamp((api.sub.y - Y - SE.by) / 44, -1, 1);
          /* on its own it looks up for a shadow; now and then the big eye drops to him, and goes back up */
          const peek = near > 0.3 && u < 0 ? hump(t % 6.5, 3.2, 3.4, 4.7, 5) : 0;
          let wx = lerp(0.25 + 0.35 * sin(t * 0.5), dx, peek), wy = lerp(-1, dy, peek), wide = peek * 0.45;
          let vx = -0.35 + 0.4 * sin(t * 0.8 + 1), vy = 1;
          if (u >= 0) {
            const on = hump(u, 0.08, 0.17, 0.8, 0.92), scan = u < 0.3 ? 0 : -1.1 * hump(u, 0.28, 0.36, 0.4, 0.5) + 1.2 * hump(u, 0.42, 0.52, 0.56, 0.66);
            wx = lerp(wx, dx, on); wy = lerp(wy, clamp(dy + scan, -1, 1), on); wide = max(wide, on);
            /* the small eye has its own business: the krill */
            const kx = clamp((api.krill.x - X - SE.sx) / 40, -1, 1), ky = clamp((api.krill.y - Y - SE.sy) / 40, -1, 1); vx = lerp(vx, kx, on); vy = lerp(vy, ky, on);
          }
          gx = to(gx, wx, 9, dt); gy = to(gy, wy, 9, dt); hx = to(hx, vx, 9, dt); hy = to(hy, vy, 9, dt); o.wide = to(o.wide, wide, 7, dt);
          const lean = u >= 0 ? 5 * hump(u, 0.12, 0.24, 0.78, 0.94) - 3 * hump(u, 0, 0.05, 0.07, 0.14) : near * 1.5;
          X = round(berth(api, 58 * o.k, 0.42) + (V6.motion ? sin(t * 0.29) * 3 : 0) + lean);
          Y = (V6.motion ? round(sin(t * 0.55) * (api.H < 150 ? 1 : 3)) : 0) - (api.H < 150 ? 5 : 0);
        },
        draw(g, x, y, t) {
          if (off(g, y + Y, 52)) return;
          const q = V6.motion ? floor(t * POSES) : -2 - (D.held ? 1 : 0);
          if (q !== last || !V6.motion) {
            last = q; o.k = api.H < 150 ? 0.76 : api.W < 260 ? 0.92 : 1; o.t = t; o.gx = gx; o.gy = gy; o.hx = hx; o.hy = hy;
            const b = (t + 2) % 5.1, b2 = (t + 0.4) % 3.7; o.lid = b < 0.26 ? 1 - abs(b / 0.13 - 1) : 0; o.lid2 = b2 < 0.2 ? 1 - abs(b2 / 0.1 - 1) : 0;
            o.puff = sin(t * 1.9); o.reach = 0; o.lean = -0.6 + 0.06 * sin(t * 0.43);
            if (u >= 0) { o.lid = max(0.52 * hump(u, 0, 0.04, 0.07, 0.12), D.held ? 0 : 1 - abs(clamp((u - 0.7) / 0.035, -1, 1))); o.reach = 0.7 * hump(u, 0.1, 0.25, 0.75, 0.95); o.lean += 0.13 * hump(u, 0.12, 0.24, 0.78, 0.94) - 0.08 * hump(u, 0, 0.05, 0.08, 0.14); }
            strawberry(o);
          }
          if (seen > 0) api.lit(X, Y, 74 * o.k, seen * 0.62);
          put(g, STRAW, x + X, y + Y);
        },
        lights(g, x, y, t) {
          if (off(g, y + Y, 52)) return;
          x += X; y += Y; const J = JEW, on = u >= 0 ? hump(u, 0.14, 0.24, 0.84, 0.99) : 0;
          for (let i = 0; i < JW.n; i += 4) {
            /* waves of light from the head to both ends, and all of them once it has made up its mind */
            const d = abs(J[i + 2] - 0.55), w = 0.5 + 0.5 * sin(t * 8 - d * 14), k = max(on * w, u >= 0 ? hump(u, 0.74, 0.77, 0.82, 0.96) : 0), X1 = round(x + J[i]), Y1 = round(y + J[i + 1]), hue = J[i + 3];
            if (k > 0.45) { if (k > 0.72) { const c = WA.HUE[hue === 1 ? 'green' : 'rose'][k > 0.9 ? 2 : 1]; g.p(X1 - 1, Y1, c); g.p(X1 + 1, Y1, c); g.p(X1, Y1 - 1, c); g.p(X1, Y1 + 1, c); } g.p(X1, Y1, k > 0.72 ? JLIT[2] : JLIT[hue === 1 ? 1 : 0]); }
            else if (sin(t * 1.1 + i * 1.7) > 0.93) g.p(X1, Y1, WA.HUE[hue === 1 ? 'green' : 'rose'][2]);
          }
        },
        act() { clicked(api, D, 'strawberry'); },
        box: () => ({ x: X, y: Y, w: 54 * o.k, h: 70 * o.k })
      };
    }
  });

  /* =================================================== bloody-belly comb jelly
     A bell pepper of dark red glass, mouth down between two lobes. It never pulses: eight
     rows of tiny combs beat, and split whatever light falls on them. So the colours that
     run down the rows are painted with the body, under the dark: no lamp, no rainbow. */
  const CJ = ramp(P.flameDeep, GR[0], GR[1], GR[2], GR[3], GR[4], TP.shared[3]), CJIN = ramp(PL[0], P.flameDeep, GR[0], GR[1], GR[2]);
  const SPLIT = ramp(TP.shared[2], TP.shared[3], TP.music[3], TP.music[2], TP.rink[2], TP.rink[3], TP.research[3], TP.research[2], TP.build[3]), REST = ramp(FL[0], TP.shared[1]);
  const SHINE = [-18, -3, 5, -17, -4, 5, -18, -5, 6, -17, -6, 6, -17, -7, 6, -16, -8, 6, -16, -9, 6, -16, -10, 6, -15, -11, 6, -15, -12, 6, -14, -13, 6, -13, -14, 6, -12, -15, 5, -16, -5, 5, -15, -8, 5, -14, -11, 5, 16, 9, 4, 17, 7, 4, 17, 6, 5, 17, 5, 5, 18, 4, 5, 18, 3, 4];
  const COMB = Body(84, 84), MOUTH = [0, 0], GUT = [0, 0];
  /** o = { k, lean, yaw, t, open 0..1 (the lobes), swell 0..1, run (the rows' way, in combs), fast 0..1 (how much of a row is lit) } */
  function comb(o) {
    begin();
    const k = o.k, cl = cos(o.lean), sl = sin(o.lean), PIT = -0.2, cp = cos(PIT), sp = sin(PIT);
    let qx = 0, qy = 0, qz = 0;
    const tf = (x, y, z) => { const y1 = y * cp - z * sp; qz = (z * cp + y * sp) * k; qx = (x * cl - y1 * sl) * k; qy = (x * sl + y1 * cl) * k; };
    /* a point of the skin: th round it, v from the top (0) to the lobes' hem (1) */
    const skin = (th, v) => {
      const c2 = cos(2 * (th - o.turn)), two = c2 < 0 ? -Math.pow(-c2, 0.7) : Math.pow(c2, 0.55), rib = cos(8 * (th - o.yaw)), low = smooth(0.5, 0.95, v), hem = smooth(0.72, 1, v), op = clamp(o.open, -0.3, 1.2);
      let r = 21.5 * Math.pow(sin(PI * min(1, 0.001 + v * 0.74)), 0.5) * (1 - 0.14 * low) + low * op * 8 * (0.7 + 0.3 * two) - hem * hem * (10 - op * 9) + o.swell * 3 * sin(PI * v);
      r *= 1 - 0.08 * rib * sin(PI * min(1, v * 0.95)) + 0.06 * two;
      const y = -26 + v * 50 + 10 * Math.exp(-v * v * 70) - 1.6 * rib * (1 - smooth(0.1, 0.4, v)) * smooth(0, 0.1, v) - 3.4 * c2 * smooth(0, 0.26, v) * (1 - smooth(0.3, 0.62, v)) + low * two * (3 + v) - op * low * 3 + sin(th * 3 + o.t * 1.3) * 0.8 * low;
      tf(r * cos(th), y, r * sin(th));
    };
    const nu = 48, nv = 15;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { skin(i / nu * TAU, j / (nv - 1)); const m = i * nv + j; GX[m] = qx; GY[m] = qy; GZ[m] = qz; }
    weave(nu, nv, true, 1, OUTIN);
    tf(0, 17, 0); MOUTH[0] = qx; MOUTH[1] = qy; tf(0, -4, 4); GUT[0] = qx; GUT[1] = qy;
    for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) {
      const p = y * PW + x, id = ID[p]; if (!id) continue;
      const s = PS[p], v = PV[p], z = PR[p], d8 = (BAY[(x & 3) | ((y & 3) << 2)] - 0.47) * 0.6;
      if (id === 2) { PB[p] = under(p, 2) ? CJIN[0] : CJIN[clamp(floor(0.6 + v * 2.2 + d8), 0, 4)]; continue; }
      /* glass: thin and light at the rim, dark where one looks into it; the stomach darkest */
      const u = PU[p] * 8 - o.yaw / TAU * 8, f = abs(u - round(u)), rim = 1 - z;
      let q = 1.25 + max(0, s) * 1.5 + rim * rim * 3.1 + (v > 0.9 ? 1 : 0) + (f - 0.25) * 1.5 + d8;
      const gx = (x - CX - GUT[0]) / (10 * k), gy = (y - CY - GUT[1]) / (16 * k); if (gx * gx + gy * gy < 1) q -= 1.5 * (1 - (gx * gx + gy * gy) * 0.6);
      PB[p] = CJ[clamp(floor(q), 0, 5)];
    }
    /* the light on the glass */
    for (let i = 0; i < SHINE.length; i += 3) { tf(SHINE[i], SHINE[i + 1], 0); dotOn(qx, qy, CJ[SHINE[i + 2]]); }
    /* the eight rows */
    const M = 15;
    for (let r = 0; r < 8; r++) {
      const th = r / 8 * TAU + o.yaw; if (sin(th) < -0.12) continue;
      for (let i = 0; i < M; i++) {
        const v = 0.07 + i / (M - 1) * 0.74; skin(th, v); if (zAt(qx, qy) > qz + 1.6 * k) continue;
        const X = qx, Y = qy; skin(th + 0.12, v); const w = clamp(hypot(qx - X, qy - Y) * 1.25, 0.4, 2.4), dx = w > 0.6 ? (qx - X) / (w || 1) : 0;
        const a = i - o.run + r * 2.3, n = ((floor(a) % 9) + 9) % 9, wave = sin(a * 0.42 + r) * 0.5 + 0.5, on = wave > 0.62 - o.fast * 0.6, c = on ? SPLIT[n] : REST[wave > 0.3 ? 1 : 0];
        if (w < 1) { dotOn(X, Y, c); continue; }
        const h = min(1.3, abs(dx) * 1.3), x1 = round(X + h); for (let q = round(X - h); q <= x1; q++) dotOn(q, Y, c);
      }
    }
    take(COMB);
  }
  N.animal('comb', {
    from: 640, to: 810, at: 720, len: 70, lane: 'right', x: 0.5,
    make(api) {
      const D = Deed(3.6), o = { k: 1, lean: 0, yaw: 0, turn: 0, t: 0, open: 0, swell: 0, run: 0, fast: 0 };
      let X = 0, Y = 0, last = -1, seen = 0, run = 0, u = -1;
      /** where the bright thing is, from the jelly's middle: it comes from his side, and is drawn in */
      const BR = { x: 0, y: 0, k: 0, in: false };
      function bright(t) {
        const a = smooth(0, 0.3, u), b = Math.pow(seg(u, 0.3, 0.4), 1.6), c = smooth(0.42, 0.62, u);
        BR.x = lerp(lerp(-34 * o.k, MOUTH[0] - 3, a), MOUTH[0], b); BR.y = lerp(lerp(20 * o.k, MOUTH[1] + 17 * o.k, a) + sin(t * 9) * 1.5 * (1 - b), MOUTH[1], b);
        BR.x = lerp(BR.x, GUT[0], c); BR.y = lerp(BR.y, GUT[1], c); BR.in = u > 0.385; BR.k = u < 0.385 ? smooth(0, 0.05, u) : (1 - smooth(0.46, 0.6, u)) * 0.95 + 0.9 * hump(u, 0.695, 0.7, 0.715, 0.735);
      }
      return {
        update(dt, t, near) {
          if (runs(D, dt)) api.play('animal.comb');
          u = D.held ? 0.3 : D.u; seen = near; const f = u >= 0 ? hump(u, 0.72, 0.8, 0.93, 1) : 0;
          run += dt * (5.5 + near * 3 + f * 16); if (u >= 0) bright(t);
          X = round(berth(api, 50 * o.k, 0.35) + (V6.motion ? sin(t * 0.23) * 4 : 0) - (u >= 0 ? 4 * hump(u, 0.08, 0.28, 0.42, 0.6) : 0)); Y = (V6.motion ? round(sin(t * 0.36 + 1) * (api.H < 150 ? 2 : 5) + (u >= 0 ? 3 * hump(u, 0.3, 0.36, 0.42, 0.5) : 0)) : 0) - (api.H < 150 ? 4 : 0);
          o.fast = max(near * 0.45, f);
        },
        draw(g, x, y, t) {
          if (off(g, y + Y, 50)) return;
          const q = V6.motion ? floor(t * POSES) : -2 - (D.held ? 1 : 0);
          if (q !== last || !V6.motion) {
            last = q; o.k = api.H < 150 ? 0.8 : api.W < 260 ? 0.88 : 1; o.t = t; o.yaw = 0.2 + t * 0.13; o.turn = 0.45 * sin(t * 0.17); o.lean = 0.09 * sin(t * 0.41); o.run = V6.motion ? run : 4; o.open = 0.1 + 0.08 * sin(t * 0.7); o.swell = 0;
            if (u >= 0) { o.open += -0.25 * hump(u, 0, 0.05, 0.08, 0.16) + 1.05 * hump(u, 0.12, 0.28, 0.36, 0.42) - 0.35 * hump(u, 0.4, 0.44, 0.5, 0.6) - 0.3 * hump(u, 0.7, 0.74, 0.76, 0.84); o.swell = 0.8 * hump(u, 0.4, 0.46, 0.5, 0.62) + 1 * hump(u, 0.685, 0.705, 0.715, 0.76); o.lean += 0.16 * hump(u, 0.06, 0.25, 0.4, 0.55); }
            comb(o);
          }
          if (seen > 0) api.lit(X, Y + 4, 74 * o.k, seen * 0.74); if (u >= 0 && !BR.in) api.lit(X + BR.x, Y + BR.y, 30, BR.k * 0.7);
          put(g, COMB, x + X, y + Y);
        },
        lights(g, x, y, t) {
          if (off(g, y + Y, 50)) return;
          if (u < 0 || BR.k <= 0.03) return;
          x = round(x + X + BR.x); y = round(y + Y + BR.y);
          if (BR.in) { WA.glow(g, x, y, 13, u > 0.5 || BR.k < 0.6 ? 'rose' : 'blue', BR.k); return; }
          WA.glow(g, x, y, 12, 'blue', BR.k * (0.85 + 0.15 * sin(t * 13)));
          /* a copepod, seen by its own light */
          const l = floor(t * 12) & 1; for (const [i, j, c] of [[-1, 0, 4], [0, 0, 5], [1, 0, 4], [2, 0, 3], [0, -1, 4], [1, -1, 3], [0, 1, 3], [-2, l ? -2 : -1, 3], [-2, l ? 2 : 1, 3], [-3, l ? -3 : -2, 2], [-3, l ? 3 : 2, 2], [3, l ? 1 : 0, 2]]) g.p(x + i, y + j, c === 5 ? WHITE : VEYE[c]);
        },
        act() { clicked(api, D, 'comb'); },
        box: () => ({ x: X, y: Y, w: 50 * o.k, h: 58 * o.k })
      };
    }
  });

  /* ================================================================ barreleye
     Every pixel asks where it is on the fish (facing right, its middle at 0, 0), so the fish
     can tip and bend and stay whole. The dome is GLASS: what is behind it shows through. */
  const BB = ramp(PL[0], PL[1], P.wood[0], PL[2], P.wood[2], PL[3], PL[4]), BF = ramp(PL[2], PL[3], PL[4], PL[5]), BG = ramp(TP.research[0], TP.research[1], TP.research[2], TP.research[3], TP.build[3], LY[5]);
  const DOME = ramp(TP.rink[1], TP.rink[2], TP.rink[3], LY[5]), TAILC = ramp(SL[4], SL[5], SL[6], SL[7]);
  const BARREL = Body(96, 92), BTOP = [[-24, -2.6], [-17, -4.4], [-9, -8.6], [-3, -11.4], [2, -12.2], [7, -5], [12, 1.5], [18, 4], [24, 5.2], [28, 8]], BBOT = [[-24, 2.8], [-17, 4.4], [-9, 8], [-1, 11], [7, 12.6], [14, 13], [20, 12.4], [25, 11.2], [28, 9]];
  const TOPS = new Float32Array(57), BOTS = new Float32Array(57);
  const along = (C, x) => { let i = 1; while (i < C.length - 1 && x > C[i][0]) i++; const a = C[i - 1], b = C[i], k = clamp((x - a[0]) / (b[0] - a[0]), 0, 1); return a[1] + (b[1] - a[1]) * (k * k * (3 - 2 * k) * 0.5 + k * 0.5); };
  for (let i = 0; i < 57; i++) { TOPS[i] = along(BTOP, i - 28); BOTS[i] = along(BBOT, i - 28); }
  const at1 = (A, x) => { const q = clamp(x + 28, 0, 55.99), i = floor(q); return A[i] + (A[i + 1] - A[i]) * (q - i); };
  /** a fin: how far a point is into a fan of rays from (ox, oy), turned by a, half as wide as w, r long; < 0: not in it. The ray's own place in FAN */
  const FAN = [0, 0];
  function fan(x, y, ox, oy, a, w, r) { const dx = x - ox, dy = y - oy, d = sqrt(dx * dx + dy * dy); if (d > r || d < 1) return -1; let q = Math.atan2(dy, dx) - a; if (q > PI) q -= TAU; if (q < -PI) q += TAU; if (abs(q) > w || d > r * (1 - 0.18 * abs(q / w)) ) return -1; FAN[0] = (q / w + 1) / 2; FAN[1] = d / r; return 1; }
  /** o = { k, tilt (nose up: less than 0), eye (where the tubes point: -PI / 2 up, 0 forward), eye2 the far one, t, mouth 0..1, fin (radians), bend } */
  function barreleye(o) {
    begin();
    const k = 1 / o.k, c = cos(o.tilt), s = sin(o.tilt), R = 46;
    const ex = 12.5 + 1.5 * cos(o.eye), ey = 0.5 - 1.5 * cos(o.eye), ec = cos(o.eye), es = sin(o.eye), fc = cos(o.eye2), fs = sin(o.eye2);
    /* its rear end sways (how far, back px behind its middle); the tail fin does not bend with it, it turns as a whole round its root */
    const sway = back => sin(o.t * 2.1 + back * 0.13) * back * back * 0.0048 * o.bend, root = sway(-24), turn = clamp((sway(-22) - root) * 0.5, -0.2, 0.2), tc = cos(turn), ts = sin(turn);
    for (let y = max(1, CY - R); y < min(PH - 1, CY + R); y++) for (let x = max(1, CX - R); x < min(PW - 1, CX + R); x++) {
      const px = (x - CX) * k, py = (y - CY) * k, X = px * c + py * s, back = min(0, X - 2), Y0 = -px * s + py * c, Y = Y0 - (back ? sway(back) : 0), p = y * PW + x, by = BAY[(x & 3) | ((y & 3) << 2)], d8 = (by - 0.47) * 0.6;
      if (X < -44 || X > 31 || Y < -26 || Y > 28) continue;
      let col0 = 0;
      const top = at1(TOPS, X), bot = at1(BOTS, X) + (X > 17 ? o.mouth * 1.6 * (X - 17) / 11 : 0), body = X > -24 && X < 28 && Y > top && Y < bot;
      /* the fins behind the body */
      if (!body) {
        if (X < -22) {
          const l = -(X + 22) * tc - (Y0 - root) * ts, a = abs((Y0 - root) * tc - (X + 22) * ts), spread = 2.6 + l * 0.86; if (l < 17 && a < spread && l < 9 + a * 0.75) { const ray = abs(a / spread * 4 - round(a / spread * 4)) < 0.2; col0 = ray || l < 2 || a > spread - 1.1 ? TAILC[l < 3 ? 1 : 2] : by < 0.4 ? TAILC[0] : GLASS; }
        }
        if (!col0 && fan(X, Y, -9, -7, -2.25 + o.fin * 0.1, 0.62, 12) > 0) col0 = BF[abs(FAN[0] * 5 - round(FAN[0] * 5)) < 0.17 ? 2 : FAN[1] > 0.55 ? 1 : 0];
        if (!col0 && fan(X, Y, -14, 3, 2.05 - o.fin * 0.1, 0.55, 11) > 0) col0 = BF[abs(FAN[0] * 4 - round(FAN[0] * 4)) < 0.17 ? 2 : FAN[1] > 0.55 ? 1 : 0];
        if (!col0 && fan(X, Y, -3, 8, 1.95 - o.fin * 0.35, 0.52, 14) > 0) col0 = BF[abs(FAN[0] * 5 - round(FAN[0] * 5)) < 0.17 ? 3 : FAN[1] > 0.5 ? 1 : 0];
      }
      if (body) {
        /* dark brown, big scales, a little light along the back */
        const v = (Y - top) / (bot - top), a1 = (X + Y) / 5.6, a2 = (X - Y) / 5.6, edge = abs(a1 - round(a1)) < 0.12 || abs(a2 - round(a2)) < 0.12, scale = X < 4 && X > -21;
        let q = 3.1 - v * 2.3 + (Y - top < 1.6 ? 1.6 : 0) + d8 + (scale && edge ? 1.1 : 0) - (X > 5 ? 0.4 : 0) + (X > 4 && X < 5.6 && Y > -6 ? -1.6 : 0);
        col0 = BB[clamp(floor(q), 0, 6)];
        if (X > 20) { const m = abs(Y - (9.6 + o.mouth * 0.6 - (X - 28) * 0.16)), w = 0.5 + o.mouth * 1.6; if (m < w) col0 = DEEP; else if (m < w + 1.1) col0 = BB[5]; }      // the small mouth
        const n = (X - 22.6) * (X - 22.6) + (Y - 6.9) * (Y - 6.9); if (n < 1) col0 = DEEP; else if (n < 4.4) col0 = BB[6];                                  // it looks like an eye; it is a nostril
      }
      /* the dome, and the two green tubes in it */
      const dx = (X - 14) / 15, dy = (Y + 0.5) / 17, dm = sqrt(dx * dx + dy * dy);
      if (dm < 1 && !body && Y < 8) {
        col0 = dm > 0.928 ? DOME[dy < -0.5 && dx < 0.35 && dx > -0.75 ? 3 : 2] : GLASS;
        if (col0 === GLASS) {
          /* the far tube, then the near one: a dark barrel, and a green lens like half a ball on its end */
          for (let e = 0; e < 2; e++) {
            const near = e === 1, cx = near ? ex - 0.6 : ex + 6.6, cy = near ? ey : ey - 2.2, ca = near ? ec : fc, sa = near ? es : fs, tx = X - cx, ty = Y - cy, l = tx * ca + ty * sa, w = -tx * sa + ty * ca, wide = near ? 3.8 : 3.1, z = w, far = near ? 0 : 0.8;
            const cap = (l - 5.5) / 4.6, q = w / (wide + 0.7), rim = l > 5.5 ? sqrt(cap * cap + q * q) < 1.24 : l > 3.4 ? abs(w) < wide + 2 : l > -7 && abs(w) < wide + 1;
            if (near && rim) col0 = DEEP;
            if (l > 5.5 && cap * cap + q * q < 1) { const g1 = (l - 7.6) * (l - 7.6) + (z + 1.6) * (z + 1.6); col0 = l > 8.4 && abs(w) < 1.5 ? (near ? DEEP : BG[0]) : near && g1 < 0.9 ? DOME[3] : BG[clamp(floor(3.8 - z * 0.34 - far + d8), 2, 4)]; }
            else if (l > 4 && l <= 5.5 && abs(w) < wide + 1) col0 = BG[near ? 1 : 0];
            else if (l > -6 && l <= 4 && abs(w) < wide) col0 = BG[clamp(floor(1.7 - z * 0.36 - far + d8), 0, 2)];
          }
          if (col0 === GLASS && dm > 0.76 && dm < 0.86 && dx < -0.2 && dx > -0.62 && dy < 0) col0 = DOME[3];
          else if (col0 === GLASS && by < 0.1) col0 = DOME[1];
        }
      }
      /* the wide fin at its side, over all */
      if (fan(X, Y, 5, 5.5, 2.5 - o.fin * 0.5, 0.5, 17 - abs(o.fin) * 2) > 0) col0 = BF[abs(FAN[0] * 6 - round(FAN[0] * 6)) < 0.16 ? 3 : FAN[1] < 0.18 ? 0 : FAN[1] > 0.6 ? 2 : 1];
      if (col0) PB[p] = col0;
    }
    take(BARREL);
  }

  N.animal('barreleye', {
    from: 520, to: 690, at: 600, len: 70, lane: 'left', x: 0.5,
    make(api) {
      const D = Deed(3.4), UP = -PI / 2, o = { k: 1, tilt: 0, eye: UP, eye2: UP, t: 0, mouth: 0, fin: 0, bend: 0.5 };
      let X = 0, Y = 0, last = -1, seen = 0, u = -1, e1 = UP, e2 = UP;
      const C = { x: 0, y: 0, on: false };                                    // the copepod that comes down past it
      /** where something is, seen from its eyes: the angle on the fish, however the fish is turned */
      const see = (x, y) => clamp(Math.atan2(y + 3 * o.k, x - 13 * o.k) - o.tilt, UP - 0.25, 0.12);
      return {
        update(dt, t, near) {
          if (runs(D, dt)) api.play('animal.barreleye');
          u = D.held ? 0.36 : D.u; seen = near; C.on = false;
          const m = V6.motion ? t : 1.1, sx = api.sub.x - X, sy = api.sub.y - Y;
          o.fin = sin(m * 1.7) * 0.8; o.bend = 0.45 + 0.25 * sin(m * 0.4); o.mouth = 0.12 + 0.12 * sin(m * 2.3); o.tilt = 0.05 * sin(m * 0.6);
          let a = UP + 0.09 * sin(m * 0.9), b = UP + 0.09 * sin(m * 0.9 - 0.5), quick = 7;
          /* he is not food: one look, one eye after the other, and up again */
          if (near > 0.3 && u < 0) { const l = hump(t % 8, 4.6, 4.8, 5.9, 6.2), f = see(sx, sy); a = lerp(a, f, l); b = lerp(b, f, hump(t % 8, 4.9, 5.1, 5.8, 6.1)); }
          if (u >= 0) {
            const fall = smooth(0.02, 0.4, u), wait = smooth(0.4, 0.58, u); C.on = u < 0.612;
            C.x = lerp(22, 38, fall) * o.k - wait * 1 + sin(t * 5) * 1.2; C.y = lerp(-46, 1, fall) * o.k - wait * 11 * o.k;
            o.tilt = -0.42 * hump(u, 0.42, 0.56, 0.66, 0.84); o.bend = 0.5 + 1.1 * hump(u, 0.4, 0.5, 0.6, 0.72);
            const f = u < 0.63 ? see(C.x, C.y) : see(sx, sy) * hump(u, 0.62, 0.68, 0.88, 0.9) + UP * (1 - hump(u, 0.62, 0.68, 0.88, 0.9));
            const go = smooth(0.03, 0.08, u); a = lerp(a, f, go); b = lerp(b, f, smooth(0.08, 0.14, u)); quick = 16;
            o.mouth = max(hump(u, 0.52, 0.575, 0.595, 0.615), u > 0.64 && u < 0.82 ? 0.3 + 0.3 * sin(u * 150) : 0); o.fin += 0.7 * hump(u, 0.4, 0.5, 0.58, 0.7);
          }
          if (V6.motion) { e1 = approach(e1, a, quick, dt); e2 = approach(e2, b, quick, dt); } else { e1 = a; e2 = b; }
          const snap = u >= 0 ? hump(u, 0.55, 0.6, 0.62, 0.78) : 0;
          X = round(berth(api, 68 * o.k, 0.9) + (api.W < 260 ? -2 : 5) + (V6.motion ? sin(t * 0.26) * 3 : 0) + snap * 6 - (u >= 0 ? 2 * hump(u, 0.46, 0.54, 0.55, 0.58) : 0)); Y = (V6.motion ? round(sin(t * 0.5) * 2) : 0) - round(snap * 3) + (api.W >= 260 ? 0 : !V6.motion ? -11 : api.H < 150 ? 5 : 9);      // where it is narrow it leaves the krill some room, over its dome or (motion off) under it
        },
        draw(g, x, y, t) {
          if (off(g, y + Y, 46)) return;
          const q = V6.motion ? floor(t * POSES) : -2 - (D.held ? 1 : 0);
          if (q !== last || !V6.motion) { last = q; o.k = api.H < 150 ? 0.78 : api.W < 190 ? 0.8 : api.W < 260 ? 0.9 : 1; o.t = t; o.eye = e1; o.eye2 = e2; barreleye(o); }
          if (seen > 0) api.lit(X + 4, Y, 74 * o.k, seen * 0.72);
          put(g, BARREL, x + X, y + Y);
          if (C.on && !ghost(g)) pod(g, round(x + X + C.x), round(y + Y + C.y), t);
        },
        act() { clicked(api, D, 'barreleye'); },
        box: () => { const low = 36 * o.k * sin(max(0, -o.tilt)); return { x: X - 5 * o.k, y: Y - 1 + low / 2, w: 68 * o.k, h: 40 * o.k + low }; }      // nose up, its tail hangs lower
      };
    }
  });
  /** a copepod: a grain with two long feelers, that sinks and hops */
  const PODC = [col(PL[6]), col(PL[7]), col(TP.shared[2])];
  function pod(g, x, y, t) {
    const l = floor(t * 8) % 3 === 0 ? 1 : 0;
    g.r(x - 2, y - 1, 5, 4, INK); g.p(x - 2, y - 2 + l, INK);
    g.r(x - 1, y, 3, 2, PODC[1]); g.p(x + 1, y + 1, PODC[0]); g.p(x, y + 1, PODC[2]); g.p(x, y + 3, PODC[0]);
    for (const d of [-1, 1]) { g.p(x + d * 2, y - 1, PODC[0]); g.p(x + d * 3, y - 2 + l, PODC[0]); g.p(x + d * 4, y - 2 + l * 2, PODC[0]); }
  }

  /* ============================================================== hatchetfish
     Thin silver fish, deep as they are long, all facing one way. Baked in three sizes, eight
     beats of the tail each. KEY says of every pixel when it goes: the belly first, where the
     lights are. What is gone is not drawn, so the water behind it shows, lamp and all. */
  const HTOP = [[0, 0.46], [0.05, 0.3], [0.13, 0.17], [0.26, 0.1], [0.38, 0.0], [0.5, 0.1], [0.62, 0.27], [0.72, 0.36], [1, 0.38]], HBOT = [[0, 0.5], [0.04, 0.62], [0.12, 0.82], [0.24, 0.97], [0.4, 1], [0.52, 0.93], [0.6, 0.7], [0.68, 0.54], [0.76, 0.5], [1, 0.5]];
  const lin1 = (C, x) => { let i = 1; while (i < C.length - 1 && x > C[i][0]) i++; const a = C[i - 1], b = C[i], k = clamp((x - a[0]) / (b[0] - a[0]), 0, 1); return a[1] + (b[1] - a[1]) * k; };
  const HS = ramp(SL[2], SL[4], SL[5], SL[6], SL[7], SL[8], SL[9]), HFIN = ramp(SL[3], SL[5], SL[6]), HATS = [];
  /** L px long: { s: [8 Surfaces], key, dots: [x, y ...], ex, ey, er, w, h }; it faces left, its middle is the Surface's */
  function hatchetfish(L) {
    const H = round(L * 0.88), W = L + 4, HH = H + 6, out = { s: [], key: new Float32Array(W * HH), dots: [], ex: 0, ey: 0, er: max(1, round(L * 0.115)), w: W, h: HH };
    out.ex = 2 + round(L * 0.17); out.ey = 3 + round(H * 0.31);
    for (let f = 0; f < 8; f++) {
      const s = new V6.Surface(W, HH), beat = cos(f / 8 * TAU), tl = 0.8 + 0.2 * beat;            // seen from the side, a tail that beats gets shorter and longer
      for (let i = 0; i < L; i++) {
        let x = (i + 0.5) / L; if (x > 0.66) x = 0.66 + (x - 0.66) / tl; if (x > 1) continue;
        const t0 = lin1(HTOP, x) * H, b0 = lin1(HBOT, x) * H, tail = x > 0.8;
        for (let j = 0; j < H + 2; j++) {
          const y = j + 0.5; let c = 0;
          if (tail) { const m = 0.44 * H, a = abs(y - m), l = (x - 0.8) / 0.2, sp = (0.05 + l * 0.2) * H; if (a < sp && l < 0.55 + a / (0.25 * H) * 0.55) c = HFIN[abs(a / sp * 3 - round(a / sp * 3)) < 0.22 || l < 0.2 ? 2 : 1]; }
          else if (y > t0 && y < b0) {
            const v = (y - t0) / (b0 - t0), pl = L > 18 && x > 0.3 && x < 0.62 && i % 4 === 0 ? 0.8 : 0;
            /* dark along the back, then a mirror: bright, a darker band, bright again at the keel */
            const q = v < 0.13 ? 0.4 + v * 6 : v < 0.3 ? 2.2 + v * 6 : v < 0.62 ? 5.6 - abs(v - 0.42) * 5 : 4.2 - (v - 0.62) * 3.4;
            c = HS[clamp(floor(q - pl + (x < 0.28 ? 0.3 : 0) - (x > 0.6 ? 0.7 : 0) + (BAY[(i & 3) | ((j & 3) << 2)] - 0.47) * 0.5), 0, 6)];
            if (L > 14 && abs(x - 0.31 - 0.07 * sin(v * 3)) < 0.55 / L * 1.4 && v > 0.3 && v < 0.8) c = HS[1];                  // the gill cover
            if (x < 0.1 && abs((y / H - 0.5) - x * 1.6) < 0.6 / H * 1.2 + 0.012) c = HS[0];                                     // a mouth that turns down
          } else if (x > 0.44 && x < 0.62 && y > t0 - 0.13 * H && y <= t0) c = HFIN[i & 1 ? 1 : 0];
          else if (x > 0.55 && x < 0.72 && y >= b0 && y < b0 + 0.09 * H) c = HFIN[i & 1 ? 1 : 0];
          if (c) s.buf[(j + 3) * W + i + 2] = c;
        }
      }
      out.s.push(s);
    }
    /* the lights along the keel, standing in their dark frames, and three at the root of the tail */
    const n = L > 28 ? 7 : L > 18 ? 5 : 4;
    for (let i = 0; i < n; i++) { const x = lerp(0.13, 0.52, i / (n - 1)); out.dots.push(2 + round(x * L), 3 + round(lin1(HBOT, x) * H) - (L > 18 ? 4 : 2), L > 18 ? 1 : 0); }
    if (L > 18) for (let i = 0; i < 3; i++) { const x = 0.63 + i * 0.05; out.dots.push(2 + round(x * L), 3 + round(lin1(HBOT, x) * H) - 2, 0); }
    for (let f = 0; f < 8; f++) {
      const s = out.s[f], p = (x, y, c) => { if (s.buf[y * W + x]) s.buf[y * W + x] = c; };
      for (let i = 0; i < out.dots.length; i += 3) { const x = out.dots[i], y = out.dots[i + 1]; if (out.dots[i + 2]) { p(x, y - 1, HS[0]); p(x, y, HLIT[1]); p(x, y + 1, HLIT[2]); p(x + 1, y, HS[0]); p(x + 1, y + 1, HS[0]); p(x, y + 2, HS[1]); } else p(x, y, HLIT[1]); }
      out.s[f] = V6.outlined(s, INK);
    }
    out.w += 2; out.h += 2; out.ex++; out.ey++; for (let i = 0; i < out.dots.length; i += 3) { out.dots[i]++; out.dots[i + 1]++; }
    out.key = new Float32Array(out.w * out.h);
    for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) out.key[y * out.w + x] = 0.06 + 0.62 * (1 - y / out.h) + 0.3 * BAY[(x & 3) | ((y & 3) << 2)];
    return out;
  }
  const HLIT = ramp(TP.rink[1], TP.rink[2], TP.rink[3], LY[5]);
  const HSIZE = [34, 24, 15], hat = n => HATS[n] || (HATS[n] = hatchetfish(HSIZE[n]));
  /** one fish: gone 0..1, eye 0 shut .. 1 open, (lx, ly) where it looks */
  function putHat(g, F, x, y, f, flip, gone, eye, lx, ly) {
    const s = F.s[f].buf, w = F.w, h = F.h, W = g.W, b = g.buf, x0 = x - (w >> 1), y0 = y - (h >> 1);
    if (gone < 1) for (let j = max(0, g.cy0 - y0); j < min(h, g.cy1 - y0); j++) for (let i = max(0, g.cx0 - x0); i < min(w, g.cx1 - x0); i++) { const q = flip ? w - 1 - i : i, k = j * w + q, c = s[k]; if (c && F.key[k] >= gone) b[(y0 + j) * W + x0 + i] = c; }
    if (eye <= 0.05) return;
    const ex = x0 + (flip ? w - 1 - F.ex : F.ex), ey = y0 + F.ey, r = F.er, R = r + 1;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const d = sqrt(i * i + j * j); if (d > R + 0.3) continue;
      const open = abs(j) <= (r + 0.4) * eye; if (gone > 0.75 && !open && !(eye < 0.6 && j === 0)) continue;
      const px = i - lx * r * 0.42, py = j - ly * r * 0.42;
      g.p(ex + i, ey + j, d > r + 0.35 ? INK : !open ? HS[1] : px * px + py * py < r * r * 0.36 + 0.3 ? DEEP : j < 0 ? HLIT[3] : HLIT[2]);
    }
    if (r > 2 && eye > 0.7) g.p(ex - 1, ey - 2, WHITE);
  }
  const SCHOOL = [[2, 18, 37], [2, 10, -31], [2, 40, -24], [2, 40, 30], [2, -36, -22], [2, -4, 31], [1, 18, -10], [1, 20, 15], [1, -12, -22], [0, -17, 7]], SHOAL = [[2, 13, -4], [2, -14, 45], [2, 12, 48], [2, -13, -32], [1, 5, -20], [1, 6, 29], [0, -1, 5]];
  N.animal('hatchet', {
    from: 310, to: 470, at: 390, len: 80, lane: 'right', x: 0.5,
    make(api) {
      const D = Deed(4), wide = api.W >= 260, LIST = wide ? SCHOOL : api.H < 150 ? SHOAL.filter(s => abs(s[2]) < 36) : SHOAL, n = LIST.length, BW = wide ? 96 : 40, BH = wide ? 80 : api.H < 150 ? 66 : 100;
      const F = LIST.map((s, i) => ({ F: hat(s[0]), sx: s[1], sy: s[2], p: hash(i, 1, 90) * TAU, at: hash(i, 2, 90), x: 0, y: 0, gone: 0, glow: 0, eye: 1, lx: 0, ly: -1 })), LAST = F[n - 1];      // the biggest one is late
      let X = 0, Y = 0, u = -1, seen = 0, shy = 0;
      return {
        update(dt, t, near) {
          if (runs(D, dt)) api.play('animal.hatchet');
          u = D.held ? 0.42 : D.u; seen = near; shy = V6.motion ? approach(shy, near, 1.2, dt) : near; const m = V6.motion;
          X = round(berth(api, BW, 0.35 + shy * 0.15) + (m ? sin(t * 0.21) * 4 : 0)); Y = m ? round(sin(t * 0.33) * 4) : 0;
          for (const f of F) {
            const jump = u >= 0 ? hump(u, 0, 0.015, 0.02, 0.09) * 2 : 0, late = f === LAST, pull = 1 - shy * 0.07;
            f.x = round(X + f.sx * pull + (m ? sin(t * 0.7 + f.p) * 1.8 : 0) + jump); f.y = round(Y + f.sy * pull + (m ? sin(t * 0.9 + f.p * 1.7) * 2 : 0));
            const blink = (t + f.p * 2) % 4.7; f.eye = m && blink < 0.16 ? 0 : 1; f.lx = -0.4; f.ly = -0.9; f.gone = 0; f.glow = 0.25 + 0.2 * sin(t * 1.3 + f.p);
            if (u < 0) { if (near > 0.4) { f.lx = lerp(-0.4, -1, near); f.ly = lerp(-0.9, clamp((api.sub.y - f.y) / 40, -1, 1), near); } continue; }
            /* the lights come up one after another and the silver goes; the biggest is still there, and everybody looks */
            const a = 0.05 + f.at * 0.12, z = 0.84 + (1 - f.at) * 0.08, g0 = late ? 0.5 : a + 0.06, g1 = late ? 0.545 : a + 0.17;
            f.gone = smooth(g0, g1, u) * (1 - smooth(z, z + 0.07, u)); f.glow = late ? (u < 0.47 ? 0.2 + 0.5 * (sin(u * 210) > 0.2 ? 1 : 0) * hump(u, 0.2, 0.22, 0.4, 0.44) : hump(u, 0.47, 0.49, 0.52, 0.56)) : hump(u, a, a + 0.05, a + 0.12, a + 0.2);
            if (D.held) { f.gone = 1; f.glow = 0; }
            const to = late ? 0 : hump(u, 0.29, 0.32, 0.54, 0.57), dx = LAST.x - f.x, dy = LAST.y - f.y, l = hypot(dx, dy) || 1; f.lx = lerp(-0.4, dx / l, to); f.ly = lerp(-0.9, dy / l, to);
            if (late) { const w = hump(u, 0.33, 0.35, 0.48, 0.5); f.lx = lerp(-0.4, sin(u * 90), w); f.ly = lerp(-0.9, 0.2, w); }
            const b = abs(u - 0.6 - f.at * 0.01); f.eye = b < 0.012 ? 0 : 1; const shut = 0.655 + f.at * 0.035; if (u > shut && u < z) f.eye = 1 - smooth(shut, shut + 0.02, u); if (u >= z) f.eye = smooth(z, z + 0.02, u); if (D.held) f.eye = 1;
          }
        },
        draw(g, x, y, t) {
          if (off(g, y + Y, 66)) return;
          if (seen > 0) api.lit(X, Y, 70, seen * 0.5);
          const gh = ghost(g);                                                        // the pointer is on them when they are clicked: the cream line has to vanish with the fish
          for (const f of F) putHat(g, f.F, x + f.x, y + f.y, V6.motion ? floor(t * 9 + f.p * 3) & 7 : 0, false, gh ? (f.gone < 0.5 ? 0 : 1) : f.gone, f.eye, f.lx, f.ly);
        },
        lights(g, x, y) {
          if (off(g, y + Y, 66)) return;
          for (const f of F) {
            if (f.glow < 0.1) continue; const d = f.F.dots, x0 = x + f.x - (f.F.w >> 1), y0 = y + f.y - (f.F.h >> 1);
            for (let i = 0; i < d.length; i += 3) { const big = d[i + 2]; if (f.glow > 0.5) WA.glow(g, x0 + d[i], y0 + d[i + 1], big ? 5 : 3, 'blue', f.glow); else g.p(x0 + d[i], y0 + d[i + 1], HLIT[f.glow > 0.3 ? 2 : 1]); if (big) g.p(x0 + d[i], y0 + d[i + 1] + 1, HLIT[f.glow > 0.6 ? 3 : 1]); }
          }
        },
        act() { clicked(api, D, 'hatchet'); },
        box: () => ({ x: X, y: Y, w: BW, h: BH })
      };
    }
  });

  /* ============================================================= firefly squid
     A loose group, tails up and heads toward him, each with its own small jets: the mantle
     squeezes, it shoots back, it sinks again. A squid is baked once for each size, angle
     (32 round) and beat (8); DOTS are its lights: the three at the tip of each long arm,
     the ring round the eye, the seeds all over. */
  const FS = ramp(PL[2], TP.shared[0], TP.shared[1], TP.shared[2], TP.shared[3], FL[5]), FLYS = new Map(), FANG = 32, FBEAT = 8, FLEN = [44, 32, 22];
  function firefly(size, a, f) {
    const key = size * 1000 + a * 10 + f; let F = FLYS.get(key); if (F) return F;
    begin();
    const L = FLEN[size], k = L / 40, th = a / FANG * TAU, c = cos(th), s = sin(th), ph = f / FBEAT;      // th: where its tail points
    const sq = hump(ph, 0, 0.12, 0.2, 0.6), w = ph * TAU, dots = [];
    const tf = (l, m) => [(l * c - m * s) * k, (l * s + m * c) * k];                                         // l toward the tail, m to its side
    /* the arms, then the two long ones with their lights */
    for (let e = 0; e < 7; e++) {
      const far = e >= 5, m0 = far ? (e === 5 ? -1.1 : 1.1) : (e - 2) * 1.25, len = far ? 17 : 11 - abs(e - 2) * 0.8, n = 8, fanout = (far ? 0.7 : (e - 2) * 1.5) * (1 - sq * 0.8);
      for (let i = 0; i < n; i++) { const v = i / (n - 1), p = tf(-7 - v * len, m0 + fanout * v * v * (far ? (e === 5 ? -3.6 : 3.6) : 1.6) + sin(w - v * 3.4 + e) * v * 1.3); TX[i] = p[0]; TY[i] = p[1]; TZ[i] = -2 + (e === 2 ? 1 : 0); TR[i] = max(0.5, (far ? lerp(0.9, 0.75, v) : lerp(1.5, 0.5, v)) * k); }
      tube(n, far ? 5 : 4);
      if (far) for (let q = 0; q < 3; q++) { const i = 7 - q * (size === 2 ? 1 : 1.35), j = max(0, floor(i)), z = i - j; dots.push(TX[j] + ((TX[j + 1] === undefined || j > 6 ? TX[j] : TX[j + 1]) - TX[j]) * z, TY[j] + ((j > 6 ? TY[j] : TY[j + 1]) - TY[j]) * z, 2, 0); }
      else if (size < 2 || !(e & 1)) { dots.push(TX[7], TY[7], 0, 0.08); if (size < 2) dots.push(TX[4], TY[4], 0, 0.13); if (size < 1) dots.push(TX[2], TY[2], 0, 0.16); }
    }
    /* the fins at the tail: a diamond that ripples */
    for (const d of [-1, 1]) { for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { const e = i / 6, wd = (e < 0.55 ? e / 0.55 : (1 - e) / 0.45) * 8.5 * (1 - sq * 0.35) + 0.4, p = tf(5.5 + e * 13, d * (1.5 + j / 3 * wd * (1 + 0.16 * sin(w * 2 - e * 4)))); GX[i * 4 + j] = p[0]; GY[i * 4 + j] = p[1]; GZ[i * 4 + j] = -1 + j * 0.2; } weave(7, 4, false, 6, FLAT); }
    /* the mantle, squeezed when it jets, and the head */
    for (let i = 0; i < 9; i++) { const v = i / 8, p = tf(-3 + v * 21.5, 0); TX[i] = p[0]; TY[i] = p[1]; TZ[i] = 1; TR[i] = max(0.6, (4.6 - sq * 1.3) * (v < 0.55 ? 0.92 + 0.14 * sin(v / 0.55 * PI) : 1 - Math.pow((v - 0.55) / 0.45, 1.5) * 0.94) * k); }
    tube(9, 1);
    const h = tf(-5.4, 0); ball(h[0], h[1], 1.5, 3.5 * k, 3.2 * k, th, 2);
    for (let p = 0; p < PN; p++) {
      const id = ID[p]; if (!id) continue; const x = p % PW, y = (p / PW) | 0, d8 = (BAY[(x & 3) | ((y & 3) << 2)] - 0.47) * 0.5, q = PS[p];
      PB[p] = id === 1 ? (under(p, 0.4) ? FS[1] : FS[clamp(floor(2.2 + q * 2.1 + d8), 1, 5)]) : id === 2 ? FS[clamp(floor(2 + q * 1.9 + d8), 1, 4)] : id >= 6 ? (under(p, 0.4) ? FS[1] : FS[clamp(floor(3.1 - PV[p] * 0.4 + d8), 2, 4)]) : FS[clamp(floor((id === 5 ? 2.8 : 2.2) + q * 1.2 + d8), 1, 4)];
    }
    /* freckles, and the eye on the side that is seen */
    const eye = tf(-5.4, c < 0 ? 1.1 : -1.1), er = size === 0 ? 2 : size === 1 ? 1.2 : 0.6;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j <= er * er + 0.4) dotOn(eye[0] + i, eye[1] + j, i * i + j * j > er * er - 1.2 && size < 2 ? VEYE[3] : DEEP);
    if (size === 0) dotOn(eye[0] - 1, eye[1] - 1, WHITE);
    const rows = size === 0 ? [-2.7, 0, 2.7] : size === 1 ? [-2.2, 1.6] : [0], step = [3.1, 3.6, 5][size];
    rows.forEach((m0, r) => { for (let l = -0.5 + (r & 1) * step / 2, n = 0; l < 17; l += step, n++) { const p = tf(l, m0 * (l > 9 ? 1 - (l - 9) / 11 : 1)); dots.push(p[0], p[1], 0, 0.25 + (l + 1) / 18 * 0.75); if (size < 2) dotOn(p[0], p[1], FS[1]); } });
    if (size < 2) for (const d of [-1, 1]) for (const [e, q] of size ? [[0.55, 0.85]] : [[0.3, 0.8], [0.55, 0.85], [0.75, 0.75]]) { const wd = (e < 0.55 ? e / 0.55 : (1 - e) / 0.45) * 8.5, p = tf(5.5 + e * 13, d * (1.5 + q * wd)); dots.push(p[0], p[1], 0, 0.6 + e * 0.4); }
    for (let i = 0; i < (size === 0 ? 6 : size === 1 ? 4 : 1); i++) { const q = i / 6 * TAU + 0.4, R = er + 1.4; dots.push(eye[0] + cos(q) * R, eye[1] + sin(q) * R, 1, 0.18); }
    const S = size === 0 ? 78 : size === 1 ? 60 : 46; F = Body(S, S); take(F); F.dots = Float32Array.from(dots); F.far = null;
    FLYS.set(key, F); return F;
  }
  const FLAT = { two: true };
  /** how far each empty pixel is from the body, 1 .. n - 1 px (0: further, or in it) */
  function away(F, n) {
    const w = F.w, h = F.h, s = F.s.buf, A = new Uint8Array(w * h);
    for (let d = 1; d < n; d++) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const k = y * w + x; if (s[k] || A[k]) continue; if (d === 1 ? s[k - 1] || s[k + 1] || s[k - w] || s[k + w] : A[k - 1] === d - 1 || A[k + 1] === d - 1 || A[k - w] === d - 1 || A[k + w] === d - 1 || (d % 2 && (A[k - w - 1] === d - 1 || A[k - w + 1] === d - 1 || A[k + w - 1] === d - 1 || A[k + w + 1] === d - 1))) A[k] = d; }
    return A;
  }
  /** light round the shape of a body, and the body dark against it */
  const lum = c => (c & 255) * 0.3 + ((c >>> 8) & 255) * 0.5 + ((c >>> 16) & 255) * 0.2;
  function aura(g, F, x, y, k) {
    const A = F.far || (F.far = away(F, 9)), w = F.w, h = F.h, W = g.W, b = g.buf, x0 = x - F.cx, y0 = y - F.cy, C = WA.HUE.blue;
    for (let j = max(0, g.cy0 - y0); j < min(h, g.cy1 - y0); j++) for (let i = max(0, g.cx0 - x0); i < min(w, g.cx1 - x0); i++) {
      const d = A[j * w + i]; if (!d) continue;
      const q = floor((1 - d / 9) * (1 - d / 9) * 3.55 * k + BAY[((x0 + i) & 3) | (((y0 + j) & 3) << 2)] * 0.95); if (q < 1) continue;
      const c = C[min(3, q)], p = (y0 + j) * W + x0 + i; if (lum(c) > lum(b[p])) b[p] = c;
    }
  }
  const FLOCK = [[2, -45, 5], [2, -8, -35], [2, 32, 30], [2, -42, -30], [2, 32, -36], [2, 4, 38], [1, 15, -18], [1, -20, 25], [1, -23, -12], [0, 13, 9]], FEW = [[2, -12, -39], [2, 14, 45], [2, 17, -30], [1, -9, -18], [1, -8, 28], [0, 3, 6]], LOW = [[2, -12, -31], [2, 12, 33], [1, 9, -17], [1, -9, 21], [0, 2, 3]];
  /* when they are about to flash the colour goes out of them, and every light stands on the dark */
  const NIGHT = {}; [[FS[0], P.ladder.night[1]], [FS[1], P.ladder.night[1]], [FS[2], P.ladder.night[2]], [FS[3], P.ladder.night[3]], [FS[4], P.ladder.night[5]], [FS[5], TP.rink[0]], [VEYE[3], TP.rink[1]], [WHITE, TP.rink[2]]].forEach(q => { NIGHT[q[0]] = col(q[1]); });
  function putNight(g, B, x, y, k) {
    const s = B.s.buf, w = B.w, h = B.h, b = g.buf, W = g.W, x0 = x - B.cx, y0 = y - B.cy;
    for (let j = max(0, g.cy0 - y0); j < min(h, g.cy1 - y0); j++) for (let i = max(0, g.cx0 - x0); i < min(w, g.cx1 - x0); i++) { const c = s[j * w + i]; if (c) b[(y0 + j) * W + x0 + i] = BAY[(i & 3) | ((j & 3) << 2)] < k ? NIGHT[c] || c : c; }
  }
  N.animal('firefly', {
    from: 215, to: 375, at: 290, len: 90, lane: 'left', x: 0.5,
    make(api) {
      const D = Deed(3.6), wide = api.W >= 260, LIST = wide ? FLOCK : api.H < 150 ? LOW : FEW, BW = wide ? 104 : 52, BH = wide ? 84 : api.H < 150 ? 74 : 108;
      const S = LIST.map((s, i) => ({ n: s[0], sx: s[1], sy: s[2], p: hash(i, 1, 70), T: 1.5 + hash(i, 2, 70) * 0.9 + (s[0] === 0 ? 0.5 : 0), a: 0, f: 0, x: 0, y: 0, B: null }));
      let X = 0, Y = 0, u = -1, seen = 0, bold = 0, turnOf = 0;
      /** how bright a light is now, 0..1: v its place on the squid (0 the arm tips), q the squid's place in the group */
      function shine(s, i, v, t) {
        if (u < 0) return 0;
        const first = i === LIST.length - 1 ? hump(u, 0.09, 0.105, 0.115, 0.135) * (v < 0.05 ? 1 : 0) : 0;
        const all = hump(u, 0.15 + v * 0.035, 0.175 + v * 0.035, 0.32, 0.38);
        const w = (s.sx + BW / 2) / BW, turn = hump(u, 0.35, 0.39, 0.63, 0.67) * Math.pow(max(0, sin((u * 26 - w * 4.4 - v * 1.2))), 1.4);
        const two = max(hump(u, 0.68, 0.69, 0.71, 0.745), hump(u, 0.75, 0.76, 0.79, 0.99) * (u < 0.8 ? 1 : 0.75 + 0.25 * sin(t * 16 + v * 9 + i)));
        return max(first, all, turn, two);
      }
      return {
        update(dt, t, near) {
          if (runs(D, dt)) api.play('animal.firefly');
          u = D.held ? 0.25 : D.u; seen = near; bold = V6.motion ? approach(bold, near, 1, dt) : near; const m = V6.motion;
          X = round(berth(api, BW, 0.3) + (m ? sin(t * 0.19) * 4 : 0)); Y = 5 + (m ? round(sin(t * 0.3) * 4) : 0);
          const hush = u >= 0 ? hump(u, 0, 0.04, 0.1, 0.16) : 0; let late = -1;
          for (let i = 0; i < S.length; i++) {
            const s = S[i], q = m ? (t / s.T + s.p) : s.p, c = q % 1, go = Math.floor(q);
            /* a jet: away in a fifth of the beat, then it sinks back and turns a little */
            const far = (0.6 + 0.8 * hash(go, i, 71)) * (s.n === 0 ? 7 : s.n === 1 ? 6 : 4.5) * (1 - hush), kick = m ? smooth(0, 0.26, c) * (1 - smooth(0.26, 1, c)) * far : 0;
            const th = 3.42 + (hash(i, 3, 70) - 0.5) * 0.5 + (m ? 0.13 * sin(t * 0.6 + s.p * 9) : 0) + (s.sy > 0 ? -0.2 : 0.12); s.a = ((round(th / TAU * FANG) % FANG) + FANG) % FANG; s.f = m ? floor(c * FBEAT) : 4;
            const come = s.n === 0 ? bold * 5 : 0;
            /* a pose costs about a millisecond to bake: one new one a frame, the others keep the last they had */
            if (!s.B || FLYS.has(s.n * 1000 + s.a * 10 + s.f)) s.B = firefly(s.n, s.a, s.f); else if (late < 0 || (i + turnOf) % S.length < (late + turnOf) % S.length) late = i;
            s.x = round(X + s.sx + cos(th) * kick + come); s.y = round(Y + s.sy + sin(th) * kick + (m ? sin(t * 0.8 + s.p * 7) * 1.4 : 0));
          }
          turnOf++; if (late >= 0) { const s = S[late]; s.B = firefly(s.n, s.a, s.f); }
        },
        draw(g, x, y, t) {
          if (off(g, y + Y, 74)) return;
          if (seen > 0) api.lit(X, Y, 78, seen * 0.4);
          if (u >= 0) for (let i = 0; i < S.length; i++) { const k = shine(S[i], i, 0.3, t); if (k > 0.05) api.lit(S[i].x, S[i].y, FLEN[S[i].n] * 1.3, k * 0.8); }
          const dim = u < 0 ? 0 : hump(u, 0.01, 0.09, 0.8, 0.98), gh = ghost(g);
          for (const s of S) { const B = s.B; if (dim > 0 && !gh) putNight(g, B, x + s.x, y + s.y, dim); else put(g, B, x + s.x, y + s.y); }
        },
        lights(g, x, y, t) {
          if (off(g, y + Y, 74)) return;
          /* the snow round them catches the flash */
          if (u > 0.15 && u < 0.99) for (let i = 0; i < 70; i++) {
            const a = hash(i, 1, 72) * TAU, r0 = 0.25 + 0.75 * sqrt(hash(i, 2, 72)), k = max(hump(u, 0.15 + r0 * 0.05, 0.18 + r0 * 0.05, 0.24 + r0 * 0.05, 0.36), hump(u, 0.68, 0.69, 0.71, 0.75), hump(u, 0.75, 0.76, 0.79, 0.95)) * (1.15 - r0 * 0.75); if (k < 0.2) continue;
            const X1 = round(x + X + cos(a) * r0 * BW * 0.72 + sin(t * 0.8 + i) * 2), Y1 = round(y + Y + sin(a) * r0 * BH * 0.8 + t * 2 % 3); g.p(X1, Y1, VEYE[k > 0.7 ? 3 : k > 0.42 ? 2 : 1]); if (hash(i, 3, 72) > 0.6) g.p(X1 + 1, Y1, VEYE[k > 0.7 ? 2 : 1]);
          }
          for (let i = 0; i < S.length; i++) {
            const s = S[i], d = s.B.dots, x0 = x + s.x, y0 = y + s.y, body = shine(s, i, 0.5, t);
            if (body > 0.1) aura(g, s.B, x0, y0, body);
            for (let j = 0; j < d.length; j += 4) {
              const kind = d[j + 2], v = d[j + 3], k = shine(s, i, v, t), X1 = round(x0 + d[j]), Y1 = round(y0 + d[j + 1]);
              if (kind === 2 && k > 0.08) { WA.glow(g, X1, Y1, s.n === 0 ? 7 : s.n === 1 ? 5 : 4, 'blue', k); continue; }
              if (k > 0.12) { if (k > 0.55 && s.n < 2 && kind === 0) { g.p(X1 + 1, Y1, VEYE[1]); g.p(X1 - 1, Y1, VEYE[1]); g.p(X1, Y1 + 1, VEYE[1]); g.p(X1, Y1 - 1, VEYE[1]); } g.p(X1, Y1, VEYE[k > 0.7 ? 4 : k > 0.35 ? 3 : 2]); continue; }
              if (u >= 0 && u < 0.14) continue;                                       // they all go dark first
              if (kind === 2 ? sin(t * 2.2 + s.p * 9) > -0.4 : sin(t * 1.6 + j * 1.3 + i * 2.1) > 0.9) g.p(X1, Y1, VEYE[kind === 2 ? 3 : 2]);
            }
          }
        },
        act() { clicked(api, D, 'firefly'); },
        box: () => ({ x: X, y: Y, w: BW, h: BH })
      };
    }
  });

})();
