'use strict';
/* v6 · space-warp.js: the far ways of space, one film each: the hyperdrive
   between the solar system and the galaxy, the way in and out of its middle,
   the fall into the black hole, and the light that leads home (round seven:
   "a cool hyperdrive type of animation", "make going into the black hole an
   Interstellar moment, with the Tesseract with a light at the end leading back
   home").

     solar>galaxy    the ship turns its nose to the Milky Way, a held breath, the
                     jump, the tunnel, the drop; and the galaxy lies there
     galaxy>solar    back by the same drive: at the drop a point swells into the
                     Sun, and the orbits ring outward from it
     galaxy>hole     in along the arms, which wind up until they are the disc
     hole>galaxy     out again, unwinding
     hole>tesseract  the fall: the edge of the dark comes up, lies flat, and
                     closes overhead; a breath of nothing; a thread, a square, a
                     cube, one axis more; and we are in it
     tesseract>pond  the light home: it takes everything in, and thins into snow

   A film (main.js, filmPlan) is a pure function of u and F: draw(g, u, F) once a
   frame, g cleared, a pixel left at 0 shows the new scene. Each begins as the
   very picture that was there (F.old) and ends as the one that comes, so its
   last frames leave everything at 0. What the scenes keep to themselves is asked
   of them (zoomRect) or read off the picture (shipIn, seek), with a guess for an
   answer that does not come.

   The kit:
     rocket    his ship, turned any way in space, at any size
     ray, lines, wall, halo    light: a line of it, a tunnel, a ring
     smear, small    a picture drawn out, and a picture far off
     spiral    everything between the galaxy and the hole, at any depth
     brink     the edge of the dark, from a ball below to a sky that shuts
     unfold    a cube with one axis more
     run, snow   down the corridor; and white that turns to flakes */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.film || !V6.space.ship) return;
  const N = V6.space, A = N.art, SH = N.ship, { ramp, TAU } = A;
  const { clamp, lerp, hash, col } = V6, P = V6.PAL, PI = Math.PI;
  const SL = P.slate, PL = P.plum, FL = P.flame, RED = P.groton, TP = P.topic, LN = P.ladder.night, LD = P.ladder.dusk, LY = P.ladder.day, INK = col(P.ink);
  const B16 = Float32Array.from(V6.BAYER, v => v / 16);

  /* --------------------------------------------------------------- timing */
  const seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
  const soft = k => k * k * (3 - 2 * k);
  const out = (k, p) => 1 - Math.pow(1 - k, p || 3);
  const expo = (a, b, k) => a * Math.pow(b / a, k);
  const turnTo = (a, b, k) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return a + d * k; };
  const mid = (r, x, y) => (r ? { x: r.x + r.w / 2, y: r.y + r.h / 2 } : { x, y });
  /** where something is in the place that shows now (space.js) */
  function rectOf(to) { const s = V6.instance ? V6.instance('space') : null; return s && s.zoomRect ? s.zoomRect(to) : null; }

  /* ---------------------------------------------------------------- tables */
  /** atan2(y, x) in turns, near enough */
  function turn(y, x) {
    const ax = x < 0 ? -x : x, ay = y < 0 ? -y : y, big = ax > ay, q = big ? ay / (ax || 1e-9) : ax / (ay || 1e-9);
    let a = q * (0.125 + 0.04345 * (1 - q));
    if (!big) a = 0.25 - a;
    if (x < 0) a = 0.5 - a;
    return y < 0 ? -a : a;
  }
  /** how light a colour is, 0..255 */
  const lum = c => (c & 255) * 0.3 + ((c >>> 8) & 255) * 0.59 + ((c >>> 16) & 255) * 0.11;
  const LOG = new Float32Array(4096); for (let i = 0; i < 4096; i++) LOG[i] = Math.log2(i / 4 + 2);      // log2(d + 2), by d * 4
  /** smooth noise 0..1 that repeats both ways: cx by cy cells on w by h */
  function cloth(w, h, cx, cy, seed) {
    const a = new Float32Array(w * h), q = Float32Array.from({ length: cx * cy }, (_, i) => hash(i % cx, (i / cx) | 0, seed));
    for (let y = 0; y < h; y++) {
      const v = y / h * cy, yi = v | 0, sy = soft(v - yi), r0 = yi * cx, r1 = (yi + 1) % cy * cx;
      for (let x = 0; x < w; x++) {
        const u = x / w * cx, xi = u | 0, sx = soft(u - xi), x1 = (xi + 1) % cx, p = q[r0 + xi], m = q[r1 + xi], e = p + (q[r0 + x1] - p) * sx;
        a[y * w + x] = e + (m + (q[r1 + x1] - m) * sx - e) * sy;
      }
    }
    return a;
  }
  let TEX = null;
  /** clouds of light and long fibres, 256 round by 128 deep: made once, on the first long way */
  function stuff() {
    if (TEX) return TEX;
    const a = cloth(256, 128, 8, 8, 3), b = cloth(256, 128, 20, 16, 4), f = cloth(256, 128, 128, 6, 5), f2 = cloth(256, 128, 64, 4, 6);
    TEX = { cloud: a.map((v, i) => v * 0.65 + b[i] * 0.35), fibre: f.map((v, i) => v * 0.6 + f2[i] * 0.4) };
    return TEX;
  }

  /* --------------------------------------------------------------- his ship
     Turned any way in space: the rocket of space-ship.js is round, so here it is
     63 slices along its axis, the far ones drawn first, and four fins. (x, y) its
     middle, s its size (1: as on the ground), (ax, ay, az) where its nose points,
     z away from us; o = { flame 0..1, t, roll, long (drawn out along its axis), dim
     0..1 (how much of it the dark has), face (a surface for the porthole) } */
  const HALF = Float32Array.from({ length: 62 }, (_, y) => (y < 24 ? 11 * Math.sin(Math.min(1, (y + 1.5) / 25) * PI / 2) : y < 44 ? 11 : y < 56 ? 11 - (y - 44) * 0.36 : y < 59 ? 5.4 : 4.6));
  const HULL = ramp(SL[9], SL[8], SL[7], SL[5]), NOSE = ramp(RED[4], RED[3], RED[2], RED[1]), BAND = ramp(RED[3], RED[2], RED[2], RED[1]), BELL = ramp(SL[5], SL[4], SL[3], SL[2]), FIRE = ramp(FL[0], FL[1], FL[2], FL[3], FL[4], FL[5]);
  const FIN = ramp(RED[3], RED[2], RED[1]), PANE = ramp(SL[4], LN[4], TP.rink[2], SL[9]), BOX = new V6.Surface(120, 120), DIM = ramp(LN[0], LN[1], LN[2], LN[4], LN[6], TP.rink[0], SL[4], SL[5], SL[6], SL[8]);
  /** a colour with only the far blue stars to light it: k 0..1 how dark it has got there */
  const dimmed = (v, k, by) => (k * 3.4 - 0.2 < by ? v : DIM[Math.min(9, (lum(v) / 26 * (1.12 - k) + by) | 0)]);
  function rocket(g, x, y, s, ax, ay, az, o) {
    const b = BOX.buf, S = 120, C = 60, m = Math.hypot(ax, ay) || 1e-6, n = Math.hypot(m, az);
    ax /= n; ay /= n; az /= n;
    const lx = ax / (m / n), ly = ay / (m / n), e1x = -ly, e1y = lx, e2x = -az * e1y, e2y = az * e1x, e2z = ax * e1y - ay * e1x;      // along it in the picture; across it: e1 in the picture, e2 = axis x e1
    const flat = Math.abs(az), t = o.t || 0;
    b.fill(0);
    const px = (i, j, c) => { i |= 0; j |= 0; if (i >= 0 && j >= 0 && i < S && j < S) b[j * S + i] = c; };
    const long = o.long || 1, far = i => s / (1 + az * (31 - i) * s * 0.007);                                       // the end that is farther off is smaller
    const at = (i, q) => [C + ax * (31 - i) * q * long, C + ay * (31 - i) * q * long];
    const fine = s * long > 0.7 ? 0.5 : 1;
    const slice = f => {
      const i = f | 0, q = far(f), w = Math.max(0.5, HALF[i] * q), [cx, cy] = at(f, q), R = Math.ceil(w), T = i < 13 ? NOSE : i >= 56 ? BELL : i >= 45 && i < 48 ? BAND : HULL;
      for (let j = -R; j <= R; j++) for (let k = -R; k <= R; k++) {
        const u = k * e1x + j * e1y, v = (k * lx + j * ly) / Math.max(flat, 0.9 / w);
        if (u * u + v * v > w * w + 0.4) continue;
        const h = (k * 0.82 + j * 0.57) / w;
        px(cx + k + 0.5, cy + j + 0.5, i === 61 && az > 0.15 && u * u + v * v < w * w * 0.5 ? BELL[3] : T[h < -0.62 ? 1 : h < -0.1 ? 0 : h < 0.42 ? 1 : h < 0.8 ? 2 : 3]);
      }
    };
    const fin = (nx, ny, wide) => {
      const c = FIN[nx * 0.82 + ny * 0.57 < -0.2 ? 0 : nx * 0.82 + ny * 0.57 < 0.5 ? 1 : 2], step = Math.min(1, 0.7 / s);
      for (let i = 37; i < 66; i += step) {
        const q = far(i), [cx, cy] = at(i, q), r1 = 7 + (i < 56 ? (i - 36) * 0.52 : 10.5 - (i - 56) * 0.1);
        for (let r = 6; r <= r1; r += step) for (let e = -wide; e <= wide; e += step) px(cx + (nx * r + e1x * e) * q + 0.5, cy + (ny * r + e1y * e) * q + 0.5, i > 63.4 && r > 13 ? BELL[0] : wide ? FIN[e < -wide * 0.5 ? 0 : e > wide * 0.5 ? 2 : 1] : c);
      }
    };
    const fins = front => { for (let k = 0; k < 4; k++) { const a = (o.roll || 0) + k * PI / 2, c = Math.cos(a), d = Math.sin(a); if ((d * e2z < 0.04) === front) fin(c * e1x + d * e2x, c * e1y + d * e2y, Math.abs(d * e2z) * 2); } };
    const burn = () => {                                                                      // the exhaust, on along the axis
      if (!(o.flame > 0)) return;
      const len = (6 + 20 * o.flame) * (0.86 + 0.14 * Math.sin(t * 41));
      for (let q0 = 0; q0 < len; q0 += Math.min(1, 0.8 / s)) {
        const i = 62 + q0, k = q0 / len, q = far(i), w = Math.max(0.6, (4.6 * (1 - k * k) * (0.85 + 0.3 * Math.sin(k * 9 - t * 30))) * q), [cx, cy] = at(i, q), R = Math.ceil(w);
        for (let j = -R; j <= R; j++) for (let e = -R; e <= R; e++) {
          const u = e * e1x + j * e1y, v = (e * lx + j * ly) / Math.max(flat, 0.9 / w), d = Math.sqrt(u * u + v * v) / w;
          if (d > 1.05) continue;
          const h = 5.6 - k * 3.6 - d * 1.5 - B16[((cx + e) & 3) | (((cy + j) & 3) << 2)] * 1.2;
          if (h > 0) px(cx + e + 0.5, cy + j + 0.5, FIRE[Math.min(5, h | 0)]);
        }
      }
    };
    if (az < 0) burn();
    fins(false);
    if (az >= 0) for (let i = 0; i < 62; i += fine) slice(i); else for (let i = 61; i >= 0; i -= fine) slice(i);
    const see = Math.sqrt(1 - az * az);                                                       // the porthole, on the side turned to us
    if (see > 0.3) {
      const q = far(23), [cx, cy] = at(23, q), up = az * 10.2 * q, r = 6 * q, X = cx + lx * up, Y = cy + ly * up;
      for (let j = -8; j <= 8; j++) for (let k = -8; k <= 8; k++) {
        const u = k * e1x + j * e1y, v = (k * lx + j * ly) / see, d = Math.sqrt(u * u + v * v);
        if (d <= r + 0.3) px(X + k + 0.5, Y + j + 0.5, d > r - 1 ? PANE[0] : u - v < -r * 0.75 ? PANE[3] : k + j < -r * 0.2 ? PANE[2] : PANE[1]);
      }
    }
    fins(true);
    if (az >= 0) burn();
    if (o.face) { const q = far(23), [cx, cy] = at(23, q); for (let j = -6; j <= 6; j++) for (let k = -6; k <= 6; k++) if (j * j + k * k < 40) px(cx + k + 0.5, cy + j + 0.5, o.face.buf[(j + 6) * 13 + k + 6]); }
    x = Math.round(x) - C; y = Math.round(y) - C;
    for (let j = 1; j < S - 1; j++) for (let i = 1; i < S - 1; i++) {
      const k = j * S + i, v = b[k];
      if (v) g.p(x + i, y + j, o.dim > 0 ? dimmed(v, o.dim, B16[(i & 3) | ((j & 3) << 2)]) : v); else if ((b[k - 1] || b[k + 1] || b[k - S] || b[k + S]) && !(o.dim > 0.6)) g.p(x + i, y + j, INK);
    }
  }

  /* ------------------------------------------------------------- hyperdrive
     A tunnel in perspective: a thing at tunnel radius q and depth z stands REACH *
     q / z px from the vanishing point. How far we have come, D, moves both the
     lines of light and the wall behind them, so the two stay one place. */
  const COOL = ramp(LN[3], LN[6], TP.rink[0], LY[0], TP.rink[1], LY[1], TP.rink[2], LY[3], LY[5]), ROSE = ramp(LN[3], LD[0], LD[1], FL[0], FL[1], FL[2], FL[3], FL[4], FL[5]), VIOLET = ramp(LN[3], LN[5], TP.music[0], LN[6], TP.music[1], TP.music[2], TP.music[2], TP.music[3], P.white);
  const WALLC = ramp(LN[0], LN[1], LN[2], LN[4], LN[6], TP.rink[0], LY[0], LY[1]), WALLR = ramp(LN[0], LN[1], LD[0], TP.music[0], LD[1], LD[2], FL[1], FL[2]);
  const COREC = ramp(TP.rink[0], TP.rink[1], LY[1], TP.rink[2], LY[4], LY[5]);
  const RINGC = ramp(TP.rink[0], TP.rink[1], LY[1], TP.rink[2], LY[3], LY[5]), RINGR = ramp(TP.music[0], TP.music[1], TP.shared[1], TP.shared[2], FL[4], FL[5]);
  const REACH = 13, SKY0 = col(LN[0]);

  /** a line of light from r0 to r1 along (c, s): palest at its head, r1; lv 0..8 how bright; two px wide from
      `fat` on; curl: how far it winds, radians for each doubling of its radius */
  function ray(g, cx, cy, c, s, r0, r1, C, lv, fat, curl) {
    const W = g.W, H = g.H, b = g.buf, m = Math.max(Math.abs(c), Math.abs(s)), step = 1 / m, tall = Math.abs(s) > Math.abs(c), len = r1 - r0;
    if (len < 0) return;
    for (let r = r1; r >= r0; r -= step) {
      if (curl) { const e = curl * step / Math.max(2, r), q = c - s * e; s += c * e; c = q; }
      const x = Math.round(cx + c * r), y = Math.round(cy + s * r);
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const f = len > 0.5 ? (r - r0) / len : 1, v = lv * (0.12 + 0.88 * Math.sqrt(f)) * Math.min(1, r / 34 + 0.25) | 0;
      if (v < 1) continue;
      const k = y * W + x, w = C[v > 8 ? 8 : v];
      b[k] = w;
      if (r > fat && f > 0.25) { if (tall) { if (x + 1 < W) b[k + 1] = v > 3 ? C[v > 9 ? 7 : v - 2] : w; } else if (y + 1 < H) b[k + W] = v > 3 ? C[v > 9 ? 7 : v - 2] : w; }
    }
  }
  /** the lines: n of them, D how far we have come, L how long each is (in depth), k 0..1 how many burn, tw the turn of it all,
      tint(h, e, r) the colours of one (two numbers of its own, and its radius) */
  function lines(g, cx, cy, n, D, L, k, tw, tint, curl) {
    const far = Math.hypot(g.W, g.H) * 0.62 / REACH;
    for (let i = 0; i < n; i++) {
      const p = hash(i, 1, 21) + D * (0.75 + 0.5 * hash(i, 2, 21)), run = Math.floor(p), z = 1 - (p - run);
      if (hash(i, run, 22) > k) continue;
      /* they come in sheaves, with gaps between: the angle is drawn toward one of nine */
      const h = hash(i, run, 23), s0 = Math.floor(h * 9), a = (s0 / 9 + (Math.pow(h * 9 - s0, 1.4)) / 9 * 0.86 + 0.02 * hash(i, run, 24) + tw) * TAU, q = 0.55 + hash(i, run, 25) * 0.95;
      const r1 = Math.min(far * REACH * 1.2, REACH * q / Math.max(0.02, z)), r0 = REACH * q / (z + L);
      const e = hash(i, run, 26), lv = (e < 0.2 ? 9.4 : e < 0.55 ? 7 : 5) * Math.min(1, (1 - z) * 4 + 0.3);
      ray(g, cx, cy, Math.cos(a), Math.sin(a), r0, r1, tint(h, e, r1), lv, e < 0.35 ? 46 : 110, curl);
    }
  }
  /** the wall: soft light on it, turning; o = { D, tw, k 0..1 how lit, warm 0..1, core px, coreC } */
  function wall(g, cx, cy, o) {
    const W = g.W, H = g.H, b = g.buf, { cloud, fibre } = stuff(), k = o.k, R = Math.hypot(W, H) / 2, warm = o.warm, core = o.core || 0, CC = o.coreC;
    const T1 = (o.tw * 256 + 4096) % 256, J = -o.D * 40, J2 = -o.D * 13, TW = o.twist === undefined ? 10 : o.twist, h0 = o.tw * 2 + 40;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const dx = x - cx, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy);
      const by = B16[(x & 3) | ((y & 3) << 2)], l = LOG[(d * 4) | 0], a = turn(dy, dx);
      if (d < core * 3) { const q = 1 - d / (core * 3); const v = q * q * 6.5 + by - 0.5; if (v >= 1) { b[i] = CC[v > 6 ? 5 : (v | 0) - 1]; continue; } }
      const u = a * 256 + T1 + l * TW + 512, c = cloud[((((l * 34 + J) | 0) & 127) << 8) | (u & 255)], f = fibre[((((l * 17 + J2) | 0) & 127) << 8) | (u & 255)];
      let w = (a + l * TW / 256) * 2 - h0; w -= Math.floor(w); w = w < 0.5 ? w * 2 : 2 - w * 2;                    // two broad beams, slowly turning
      let p = 24 / (d + 1) + o.D * 0.8; p -= Math.floor(p);
      const gate = d > 14 ? Math.max(0, 1 - p * 9, p * 11 - 10) * Math.max(0, f + c * 0.6 - 0.62) * (d > R ? 5 : 8) : 0;                  // and ragged rings of it, rushing by
      const e = d / R, v = k * (gate * (0.35 + e) + (c - 0.36) * 4.4 + (f - 0.42) * 8 + w * w * 3 - 0.7) * (0.3 + e * 1.1) + by;
      const n = v < 0 ? 0 : v > 6 ? 6 + (by > 0.7 ? 1 : 0) : v | 0;
      b[i] = (warm * (0.2 + e * 1.1) + (c - 0.5) * 0.9 > by * 0.7 + 0.25 ? WALLR : WALLC)[n];
    }
  }
  /** a soft ring of light at radius r, w px deep, k 0..1 how strong; C dark to pale; rag 0..1: broken into rays */
  function halo(g, cx, cy, r, w, k, C, flat, rag) {
    const W = g.W, H = g.H, b = g.buf, R = r + w, f = flat || 1, y0 = Math.max(0, Math.floor(cy - R * f)), y1 = Math.min(H, Math.ceil(cy + R * f)), x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(W, Math.ceil(cx + R)), n = C.length;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const dx = x - cx, dy = (y - cy) / f, d = Math.sqrt(dx * dx + dy * dy), q = d > r ? (d - r) / w * 2.4 : (r - d) / w;       // sharp outside, trailing light inside
      if (q >= 1) continue;
      const e = rag ? 1 - rag * LANE[lane(dx, dy, d * d)] : 1, v = (1 - q) * (1 - q) * k * e * n + B16[(x & 3) | ((y & 3) << 2)] - 0.35;
      if (v >= 1) b[y * W + x] = C[v > n ? n - 1 : (v | 0) - 1];
    }
  }
  const LANE = Float32Array.from({ length: 1024 }, (_, i) => hash(i, 7, 31));
  /** which of the 1024 lines of sight a pixel lies on: fewer near the middle, so none is thinner than a pixel */
  const lane = (dx, dy, d2) => ((turn(dy, dx) * 1024 + 1024) & 1023 & (d2 < 1600 ? 1016 : d2 < 6400 ? 1020 : d2 < 25600 ? 1022 : 1023));
  /** a picture drawn out from the vanishing point: src seen z times as large, (sx, sy) in it at (cx, cy) here; j: every
      line of sight by a different amount, up to 1 + j; fade 0..1: how much of it is gone, the parts far out first */
  function smear(g, src, sx, sy, cx, cy, z, j, fade) {
    const W = g.W, H = g.H, b = g.buf;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const dx = x - cx, dy = y - cy, n = j > 0 ? lane(dx, dy, dx * dx + dy * dy) : 0;
      if (fade > 0 && LANE[n ^ 341] < fade) continue;
      const q = j > 0 ? 1 / (z * (1 + j * LANE[n])) : 1 / z;
      const X = Math.round(sx + dx * q), Y = Math.round(sy + dy * q);
      b[i] = X >= 0 && Y >= 0 && X < W && Y < H ? src[Y * W + X] : SKY0;
    }
  }
  /** the stars of a picture: single bright pixels, [x, y, colour]; skip(x, y) leaves some out */
  function stars(buf, W, H, max, skip) {
    const a = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const k = y * W + x, v = lum(buf[k]);
      if (v < 70 || Math.max(lum(buf[k - 1]), lum(buf[k + 1]), lum(buf[k - W]), lum(buf[k + W])) > 34 || (skip && skip(x, y))) continue;
      a.push([x, y, v]);
    }
    const s = Math.max(1, a.length / max), o = [];
    for (let i = 0; i < a.length; i += s) o.push(a[Math.floor(i)]);
    return o;
  }

  const at2 = (p, q, k) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k) });
  /** light on its way into the engine at (x, y): k 0..1 how far the breath is in */
  function gather(g, x, y, k, t, r) {
    for (let i = 0; i < 34; i++) {
      const q = (hash(i, 1, 41) + t * (1.5 + hash(i, 2, 41))) % 1, d = r * (1 - q * q) * (0.5 + hash(i, 3, 41) * 0.5), a = hash(i, 4, 41) * TAU + q * 1.2;
      if (hash(i, 5, 41) > k * 1.2) continue;
      const c = Math.cos(a), s = Math.sin(a);
      ray(g, x, y, c, s, d, d + 1 + 5 * q * k, i & 1 ? COOL : ROSE, 6 + 3 * q, 999);
    }
  }
  /** a line of light from p to q, palest at q */
  function trail(g, p, q, C, lv, wide) {
    const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < 1) return;
    const c = (q.x - p.x) / d, s = (q.y - p.y) / d;
    for (let i = -wide; i <= wide; i++) ray(g, p.x - s * i, p.y + c * i, c, s, 0, d - Math.abs(i) * 4, C, lv - Math.abs(i) * 2.4, 999);
  }

  /** the drive itself, up to the drop: o = { from (what it leaves, and at first the vanishing point), to (where that comes to stand), home and
      rest (his ship before the jump), seat [x, y] (its place in the tunnel, in shares of the frame, from the vanishing point), near (its size
      before the jump), at0 (its size at home), side 1 | -1 (which way it all turns), curl, warm(u) } */
  const JUMP = 0.2, DROP = 0.8;
  function drive(g, u, F, o) {
    const { W, H, S, t } = F, tall = H > W, sd = o.side;
    const pull = soft(seg(u, 0.08, 0.19)) * (u < JUMP ? 1 : 0), go = seg(u, JUMP, 0.33), run = seg(u, JUMP, DROP), D = 6 * (run * run * 0.45 + run * 0.55), tw = sd * (0.03 + D * 0.03);
    const k = soft(seg(u, JUMP + 0.005, 0.37)), sway = soft(seg(u, 0.36, 0.46)) * (1 - soft(seg(u, 0.68, 0.79)));
    const vx = lerp(o.from.x, o.to.x, k) + sd * Math.sin(t * 2.6) * W * 0.045 * sway, vy = lerp(o.from.y, o.to.y, k) + Math.sin(t * 3.7 + 1) * H * 0.05 * sway, late = seg(u, 0.64, DROP);
    if (u < DROP) {
      if (u > JUMP) wall(g, vx, vy, { D, tw, k: seg(u, JUMP, 0.3), warm: o.warm(u), core: (2 + 6 * seg(u, 0.25, 0.5)) * (1 - 0.75 * seg(late, 0.2, 0.7)), coreC: COREC, twist: 10 * sd });
      if (u < 0.33) smear(g, F.old, o.from.x, o.from.y, vx, vy, u < JUMP ? 1 - pull * 0.016 : expo(1, 22, go * go), u < JUMP ? (Math.floor(t * 30) & 1) * pull * 0.006 : 1.5 * seg(u, JUMP, JUMP + 0.04), seg(u, 0.245, 0.33));
      if ((pull > 0.03 || u > JUMP) && u < JUMP + 0.06) for (const q of S.stars) {                                       // every star draws out
        const dx = q[0] - o.from.x, dy = q[1] - o.from.y, d = Math.hypot(dx, dy) || 1, r = u < JUMP ? d : d * expo(1, 5, seg(u, JUMP, JUMP + 0.06));
        ray(g, vx, vy, dx / d, dy / d, r - (u < JUMP ? pull * pull * d * 0.07 : r * 0.55 * seg(u, JUMP - 0.02, JUMP + 0.03)), r, q[2] > 170 ? COOL : VIOLET, q[2] / 26, 90);
      }
      if (u > JUMP) lines(g, vx, vy, tall ? 230 : 300, D, 0.04 + 0.34 * soft(seg(u, JUMP, 0.36)) + 0.4 * late * late, seg(u, JUMP, 0.31), tw, (h, e, r) => (h > 0.62 && h < 0.8 ? VIOLET : r > (tall ? 150 : 120) && e > 0.3 || h < 0.16 ? ROSE : COOL), o.curl);
      if (u > JUMP && u < 0.4) halo(g, vx, vy, out(seg(u, JUMP, 0.4), 1.6) * W * 0.9, 34 + 60 * go, 0.95 * (1 - seg(u, 0.24, 0.4)), RINGC, 1, 0.95);
      if (late > 0.3) o.ahead(vx, vy, seg(late, 0.3, 1));
    }
    /* his ship: out from home, a breath, gone; then we are behind it */
    const v = o.view, buzz = Math.floor(t * 30), big = Math.min(1, 0.35 + H / 260);                 // smaller on a very low stage
    if (u < JUMP + 0.035) {
      const a = out(seg(u, 0, 0.13), 2.2), p = at2(o.home, o.rest, a), n = seg(u, JUMP - 0.006, JUMP + 0.035), lean = pull * 5;
      p.y -= Math.sin(a * PI) * H * 0.08;
      const dx = o.from.x - p.x, dy = o.from.y - p.y, m = Math.hypot(dx, dy) || 1;
      p.x -= dx / m * lean; p.y -= dy / m * lean;                                             // it leans back first
      const e = at2(p, o.from, n * n);
      if (pull > 0) gather(g, e.x - dx / m * 20, e.y - dy / m * 20, pull, t, 40);
      if (n > 0) trail(g, p, e, ROSE, 9, 2);
      const q = out(seg(u, 0.02, 0.13), 2);
      rocket(g, e.x + (pull > 0.4 ? buzz & 1 : 0), e.y, lerp(lerp(o.at0, o.near * big, a), 0.1, n), lerp(o.nose[0], dx / m, q), lerp(o.nose[1], dy / m, q), lerp(o.nose[2], 0.62, q), { flame: 0.2 + 0.3 * a + pull * 0.5, t, roll: q * 1.2 });
    } else {
      const n = seg(u, 0.29, 0.42), on = out(n, 2.4), off = seg(u, 0.86, 0.975), q = off * off, C = o.away;
      if (n > 0 && off < 1) {
        const hx = sd * Math.sin(t * 2.6 + 0.7) * 5 * sway, x = lerp(lerp(vx, vx + W * o.seat[0] + hx, on), C.x, q), y = lerp(lerp(vy, vy + H * o.seat[1], on), C.y, q), sh = sway > 0.2 && hash(buzz, 1, 6) > 0.55 ? 1 : 0;
        const s = lerp(0.08, 0.72 * big, on) * (1 + 0.16 * soft(seg(u, DROP - 0.02, 0.86)));
        if (q < 0.6) rocket(g, x, y + sh, s * (1 - q * 1.4), v[0] - hx * 0.02, v[1], v[2], { flame: u < DROP ? 1 : 0.5, t, roll: 0.78 + hx * 0.03 });
        else SH.mini(g, x, y, Math.atan2(v[1], v[0]), { flame: 0.4, t });
      }
      if (off > 0.86) twinkle(g, C.x, C.y, 1 - Math.abs(off - 0.94) / 0.08);
    }
  }
  /** the first part of a drop: nothing of the new place shows but what `show` 0..1 lets through */
  function dark(g, show) {
    if (show >= 1) return;
    const { W, H, buf } = g;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (show <= B16[(x & 3) | ((y & 3) << 2)]) buf[i] = SKY0;
  }
  /** every line runs into its star: q 1..0 how much of it is left */
  function settle(g, list, C, q) {
    if (q > 0.004) for (const p of list) { const dx = p[0] - C.x, dy = p[1] - C.y, d = Math.hypot(dx, dy) || 1; ray(g, C.x, C.y, dx / d, dy / d, d * (1 - q), d, p[0] * 7 % 5 < 1 ? ROSE : p[0] % 3 ? COOL : VIOLET, 3 + p[2] / 40 + q * 2, 120); }
  }

  /* out: the ship leaves the Earth's side, and the galaxy lies there at the end; the ship goes in where we came from, the star cluster */
  N.film('solar>galaxy', { ms: 2800, open: DROP, sound: 'film.hyper', draw(g, u, F) {
    const { W, H, S } = F, tall = H > W;
    if (!S.stars) { S.from = mid(F.rect, W * 0.1, H * 0.88); S.home = mid(rectOf('earth'), W * 0.58, H * 0.6); S.stars = stars(F.old, W, H, 300); }
    const C = mid(F.dest && rectOf('hole'), W / 2, H / 2), reach = W * 0.46;
    if (u >= DROP) {
      const z = 0.14 + 0.86 * out(seg(u, DROP, 0.905), 2.6), show = seg(u, 0.86, 0.93);
      if (!S.live) S.live = stars(F.live(), W, H, 420, (x, y) => Math.hypot(x - C.x, y - C.y) < Math.min(W, H) * 0.42);
      dark(g, show);
      if (show < 1) small(g, F.live(), C, C.x, C.y, z > 0.985 ? 1 : z, reach);
      settle(g, S.live, C, 1 - out(seg(u, DROP - 0.012, 0.9), 2.4));
      if (u < 0.95) halo(g, C.x, C.y, out(seg(u, DROP, 0.95), 1.8) * W * 0.62, 26 + 30 * seg(u, DROP, 0.95), 1.05 * (1 - seg(u, 0.82, 0.95)), RINGR, tall ? 0.62 : 0.44, 0.5);
    }
    drive(g, u, F, {
      from: S.from, to: C, away: mid(F.dest && rectOf('solar'), C.x, C.y), home: S.home, at0: 0.12, rest: { x: W * 0.62, y: H * (tall ? 0.6 : 0.64) }, near: 0.66, nose: [0.7, -0.6, -0.4],
      seat: [0.11, tall ? 0.12 : 0.2], view: [-0.42, -0.56, 0.72], side: 1, curl: 0, warm: q => 0.3 + 0.6 * seg(q, 0.4, 0.78),
      ahead: (x, y, k) => small(g, F.live(), C, x, y, 0.07 + 0.09 * k * k, reach)
    });
  } });
  /* and back: it comes in past us and turns to the star cluster; the way winds the other way, from rose
     to blue; at the end there is a point, and the point is the Sun */
  N.film('galaxy>solar', { ms: 2800, open: DROP, sound: 'film.hyper', draw(g, u, F) {
    const { W, H, S } = F, tall = H > W;
    if (!S.stars) { S.from = mid(F.rect, W * 0.72, H * 0.3); S.stars = stars(F.old, W, H, 300); }
    const r = F.dest && rectOf('sun'), C = mid(r, W / 2, H / 2), R = r ? r.w / 2 : 10;
    if (u >= DROP) {
      if (!S.live) S.live = stars(A.sky(W, H).buf, W, H, 420);
      rise(g, F, C, seg(u, DROP, 0.965), S);
      settle(g, S.live, C, 1 - out(seg(u, DROP - 0.012, 0.9), 2.4));
      const k = seg(u, DROP, 0.93), s = k < 1 ? R * (0.2 + 0.8 * out(k, 3)) * (1 + 0.34 * Math.sin(Math.min(1, k * 1.15) * PI)) : 0;
      if (s) A.sun(g, C.x, C.y, s, V6.t);
    }
    drive(g, u, F, {
      from: S.from, to: C, away: tall ? { x: W * 0.9, y: H * 0.12 } : { x: W * 0.97, y: H * 0.2 }, home: { x: W * 0.02, y: H * 1.12 }, at0: 1, rest: { x: W * 0.33, y: H * (tall ? 0.62 : 0.68) }, near: 0.66, nose: [0.4, -0.7, 0.3],
      seat: [-0.14, tall ? 0.1 : 0.17], view: [0.5, -0.46, 0.73], side: -1, curl: -0.2, warm: q => 1 - 0.9 * seg(q, 0.3, 0.7),
      ahead: (x, y, k) => A.sun(g, x, y, 1 + 2.4 * k * k, V6.t)
    });
  } });
  const ORBIT = ramp(TP.rink[0], TP.rink[1]);
  /** the solar system comes out of the Sun: an ellipse of light runs outward, k 0..1, each orbit rings as it passes, and
      behind it the place is there. The orbits lie as space-solar.js lays them */
  function rise(g, F, C, k, S) {
    const { W, H } = g, b = g.buf, sky = A.sky(W, H).buf, L = F.live(), s = V6.instance ? V6.instance('space') : null, lo = s && s._lo && s._lo(), tall = lo ? lo.tall : H > W * 0.95;
    const roll = tall ? -1.02 : -0.13, ratio = tall ? 0.5 : 0.44, cr = Math.cos(roll), sr = Math.sin(roll), far = Math.hypot(W, H) * (tall ? 0.95 : 1.05), f = far * (0.02 + 0.98 * Math.pow(k, 1.35)), w = 10 + 46 * k;
    if (k >= 1) return;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const dx = x - C.x, dy = y - C.y, u = dx * cr + dy * sr, v = (dy * cr - dx * sr) / ratio, e = Math.sqrt(u * u + v * v), by = B16[(x & 3) | ((y & 3) << 2)];
      if (e > f) { b[i] = e - f < 4 && LANE[lane(dx, dy, 1e6)] < 1.1 - k ? RINGC[Math.max(0, 4 - ((e - f) | 0))] : sky[i]; continue; }
      const q = 1 - (f - e) / w;
      if (q <= 0) continue;
      if (L[i] === ORBIT[0] || L[i] === ORBIT[1]) b[i] = RINGC[Math.min(5, 1 + (q * 5 + by * 0.8 | 0))];
      else if (q * q * 2.6 + by - 0.9 > 0.6) b[i] = RINGC[Math.min(2, (q * q * 2.6 + by - 0.9) | 0)];
    }
  }
  /** a star of four points, k 0..1 */
  function twinkle(g, x, y, k) {
    const n = Math.round(clamp(k, 0, 1) * 6); if (n < 1) return;
    for (let i = 0; i <= n; i++) { const c = i < n * 0.4 ? P.white : i < n * 0.75 ? FL[4] : FL[2]; g.p(x + i, y, c); g.p(x - i, y, c); g.p(x, y + i, c); g.p(x, y - i, c); }
  }
  /** src round its point c, z times as large, at (cx, cy) here, out to `reach` px of it, its rim dissolved */
  function small(g, src, c, cx, cy, z, reach) {
    const W = g.W, H = g.H, b = g.buf, R = reach * z;
    for (let y = Math.max(0, Math.ceil(cy - R)), y1 = Math.min(H - 1, cy + R); y <= y1; y++) for (let x = Math.max(0, Math.ceil(cx - R)), x1 = Math.min(W - 1, cx + R); x <= x1; x++) {
      const dx = (x - cx) / z, dy = (y - cy) / z, e = (dx * dx + dy * dy) / (reach * reach);
      if (e > 1 || e > 0.6 && (1 - e) * 2.5 < B16[(x & 3) | ((y & 3) << 2)]) continue;
      const X = Math.round(c.x + dx), Y = Math.round(c.y + dy);
      if (X >= 0 && Y >= 0 && X < W && Y < H) { const v = src[Y * W + X]; if (z > 0.6 || lum(v) > 22) b[y * W + x] = v; }
    }
  }

  /* ------------------------------------------------------------- the spiral
     Between the galaxy and the hole in its middle there is one picture: its arms,
     nearer and nearer, wound tighter, their light bent round the shadow, until
     what is left of them is the disc. spiral() draws it at k (0 the galaxy's own
     frame, 1 the hole's); going in, k runs up, coming out it runs back.

     The arms are worked out anew at every size (after space-galaxy.js), so they
     stay sharp: log-spirals look the same however near one is. */
  const ARMS = [ramp(LD[1], LD[2], LD[3], LD[4], LD[5], LD[6], FL[5]), ramp(LD[0], LD[1], TP.music[0], TP.music[1], TP.music[2], TP.music[3], PL[7]), ramp(LN[2], LN[4], LN[6], LY[0], LY[1], LY[3], LY[5])];
  const HOT = ramp(P.flameDeep, FL[0], FL[1], FL[2], FL[3], FL[4], FL[5]), BLACK = col('#070712');
  const CORE0 = new Float32Array(512), FALL0 = new Float32Array(512), NEAR0 = new Float32Array(512), LOGR = Float32Array.from({ length: 4096 }, (_, i) => Math.log2(i / 1024 + 0.05));
  const isHot = c => c === HOT[0] || c === HOT[1] || c === HOT[2] || c === HOT[3] || c === HOT[4] || c === HOT[5] || c === HOT[6];
  /** the galaxy as space-galaxy.js lays it out: half its width, how flat, how far it leans */
  function lie(W, H) { const s = V6.instance ? V6.instance('space') : null, lo = s && s._lo && s._lo(), tall = lo ? lo.tall : H > W, fh = lo ? lo.fh : H - 20, flat = tall ? 0.62 : 0.44; return { a: Math.min(W * (tall ? 0.47 : 0.43), fh * 0.5 / flat * 0.94), flat, lean: tall ? -0.5 : -0.22 }; }
  /** his little ship in a picture of the hole { x, y, a }: about the middle of what is red on it, turned as it fits
      best; it is left drawn in SHIP */
  const SHIP = new V6.Surface(33, 33);
  let ways = null;                                                                          // it, 16 ways: [x, y, colour] of every pixel, 3 numbers each
  function shipIn(buf, W, H) {
    const r0 = col(RED[2]), r1 = col(RED[3]); let n = 0, x = 0, y = 0, best = null;
    for (let i = 0; i < W * H; i++) if (buf[i] === r0 || buf[i] === r1) { n++; x += i % W; y += (i / W) | 0; }
    if (n < 4) return null;
    if (!ways) ways = Array.from({ length: 16 }, (_, e) => {
      const a = []; SHIP.buf.fill(0); SH.mini(SHIP, 16, 16, e * PI / 8, { flame: 0.25, t: 0.039 });      // t: its flame at the longest
      for (let k = 0; k < 1089; k++) if (SHIP.buf[k]) a.push(k % 33 - 16, ((k / 33) | 0) - 16, SHIP.buf[k]);
      return a;
    });
    x = Math.round(x / n); y = Math.round(y / n);
    for (let e = 0; e < 16; e++) for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) {
      const q = ways[e]; let m = 0;
      for (let k = 0; k < q.length; k += 3) { const X = x + u + q[k], Y = y + v + q[k + 1]; if (X >= 0 && Y >= 0 && X < W && Y < H && buf[Y * W + X] === q[k + 2]) m++; }
      if (!best || m > best.m) best = { m, x: x + u, y: y + v, a: e * PI / 8 };
    }
    const q = ways[Math.round(best.a * 8 / PI)]; SHIP.buf.fill(0); for (let k = 0; k < q.length; k += 3) SHIP.buf[(q[k + 1] + 16) * 33 + q[k] + 16] = q[k + 2];
    return best;
  }
  /** q = { near, far (the two pictures), hole { x, y, r } in near, mid { x, y } in far, G (lie) }; k 0..1; go: how fast k moves, for the stars' trails */
  function spiral(g, k, q, go, t) {
    const W = g.W, H = g.H, b = g.buf, { fibre, cloud } = stuff(), { near, far, hole, G } = q, r = expo(5, hole.r, k), Z = r / 5, cx = lerp(q.mid.x, hole.x, soft(k)), cy = lerp(q.mid.y, hole.y, soft(k));
    const flat = lerp(G.flat, 0.3, soft(k)), lean = lerp(G.lean, -0.16, soft(k)), cr = Math.cos(lean), sr = Math.sin(lean), E = r * 1.75 * soft(seg(k, 0.12, 0.6)), E2 = E * E, sc = hole.r / r;
    const drawn = seg(k, 0.07, 0.17), open = soft(seg(k, 0.12, 0.55)), wind = 4.7 + 5 * soft(seg(k, 0.1, 0.9)), spin = 40 - k * 2.6, gone = 1 - soft(seg(k, 0.76, 0.97)), show = seg(k, 0.8, 0.98), ia = 1 / (G.a * Z), hx = hole.x + 0.5, hy = hole.y + 0.5, lz = Math.log2(Z);
    for (let i = 0; i < 512; i++) { const R = i / 512; CORE0[i] = (Math.exp(-R * R * 60) * 6 + Math.exp(-R * 7) * 3.2) * (1 - open); FALL0[i] = Math.sqrt(1 - R) * (1 - open); NEAR0[i] = 1.25 * Math.exp(-Math.max(0, i / 24 - 1.2) / 2.4) * open; }
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const dx = x - cx, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy) || 0.5, by = B16[(x & 3) | ((y & 3) << 2)], s = d / r;
      /* the hole itself, as it will be, at the size it has now */
      if (k > 0.04 && s < 3.7) {
        const X = (hx + dx * sc) | 0, Y = (hy + dy * sc) | 0;
        if (X >= 0 && Y >= 0 && X < W && Y < H) { const c = near[Y * W + X]; if (s < 1 || isHot(c)) { b[i] = c; continue; } }
      }
      if (show > by) { const X = (hx + dx * sc) | 0, Y = (hy + dy * sc) | 0; if (X >= 0 && Y >= 0 && X < W && Y < H) { b[i] = near[Y * W + X]; continue; } }
      /* a light seen at d stood at m: the lens */
      const m = (d - E2 / d) / d, px = dx * m, py = dy * m;
      if (drawn <= by) { const X = Math.round(q.mid.x + px / Z), Y = Math.round(q.mid.y + py / Z); b[i] = X >= 0 && Y >= 0 && X < W && Y < H ? far[Y * W + X] : SKY0; continue; }
      const u = (px * cr + py * sr) * ia, v = (py * cr - px * sr) * ia / flat, R = Math.sqrt(u * u + v * v);
      let e = 0;
      if (R < 1 && gone > 0) {
        const a = turn(v, u), l = LOGR[Math.min(4095, (R * Z * 1024) | 0)] - lz, ri = (R * 512) | 0;
        let p = a * 2 - l * wind * 0.1103 - spin * 0.22; p -= Math.floor(p); p = 1 - Math.abs(p * 2 - 1); p = p * p * (3 - 2 * p);      // how near the middle of an arm
        const f = fibre[((((a + 1) * 128 - spin * 9) & 127) << 8) | ((l * 46 + a * wind * 5 + 4096) & 255)], c = cloud[((((l + 20) * 22) | 0) & 127) << 8 | (((a + 1) * 256 - spin * 20) & 255)], n = f * 0.6 + c * 0.4;
        e = (CORE0[ri] + (FALL0[ri] + NEAR0[Math.min(511, (s * 24) | 0)]) * (p * 5.4 + 0.4) * (0.2 + n * 1.5) - 0.6) * gone + by;
      }
      if (e < 1) { b[i] = SKY0; continue; }
      b[i] = ARMS[R < 0.2 + by * 0.16 ? 0 : R < 0.5 + by * 0.3 ? 1 : 2][e > 7 ? 6 : (e | 0) - 1];
    }
    /* the stars go by in curves */
    const n = 120, top = Math.log(Math.hypot(W, H) * 0.72 / 6), tail = clamp(go, -1, 1) * 0.1, N1 = 14, clear = Math.max(r * 2.6, G.a * Z * 0.36 * (1 - open));      // not over the hole, nor over the bright core
    if (Math.abs(tail) > 0.004) for (let i = 0; i < n; i++) {
      const p = hash(i, 1, 51) + k * 1.7 * (0.7 + 0.6 * hash(i, 2, 51)), f = p - Math.floor(p), a0 = hash(i, Math.floor(p), 52) * TAU + k * 3, C = i % 5 < 2 ? COOL : i % 5 < 4 ? VIOLET : ROSE, lv = 5 + 4 * hash(i, 3, 51);
      let ox = 0, oy = 0;
      for (let j = 0; j <= N1; j++) {
        const h = f - tail * j / N1; if (h < 0.3 || h > 1) break;
        const rr = 6 * Math.exp(top * h), aa = a0 + (1 - h) * 9, u = Math.cos(aa) * rr, v = Math.sin(aa) * rr * lerp(flat, 0.85, h * h), X = cx + u * cr - v * sr, Y = cy + u * sr + v * cr;
        if (j && rr > clear) g.line(ox, oy, X, Y, C[clamp(Math.round((lv - j * 0.55) * Math.min(1, (h - 0.25) * 2.6)), 1, 8)]);
        ox = X; oy = Y;
      }
    }
  }
  /** the picture (into o) without the ship that shipIn found, p: what lies nearest to each pixel of it closes over it */
  function without(buf, W, H, p, o) {
    o = o || new Uint32Array(W * H); o.set(buf); if (!p) return o;
    const ship = (i, j) => i > 0 && j > 0 && i < 32 && j < 32 && (SHIP.buf[j * 33 + i] || SHIP.buf[j * 33 + i - 1] || SHIP.buf[j * 33 + i + 1] || SHIP.buf[j * 33 + i - 33] || SHIP.buf[j * 33 + i + 33]);      // and a pixel round it, for its flame flickers
    for (let j = 0; j < 33; j++) for (let i = 0; i < 33; i++) if (ship(i, j)) {
      const X = p.x + i - 16, Y = p.y + j - 16; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      for (let d = 1; d < 33; d++) {
        const x = !ship(i - d, j) && X >= d ? X - d : !ship(i + d, j) && X + d < W ? X + d : -1, y = x >= 0 ? Y : !ship(i, j - d) && Y >= d ? Y - d : !ship(i, j + d) && Y + d < H ? Y + d : -1;
        if (y >= 0) { o[Y * W + X] = buf[y * W + (x < 0 ? X : x)]; break; }
      }
    }
    return o;
  }

  N.film('galaxy>hole', { ms: 2200, open: 0.88, sound: 'film.spiral', draw(g, u, F) {
    const { W, H, S, t } = F, tall = H > W;
    if (!S.G) { S.G = lie(W, H); S.mid = mid(F.rect, W / 2, H / 2 + 6); stuff(); }
    const r = F.dest, hole = r ? { x: r.x + r.w / 2, y: r.y + r.h / 2, r: r.w / 2 } : { x: W / 2, y: H / 2, r: Math.min(H * 0.2, W * 0.13) };
    const at = q => { const e = seg(q, 0.05, 0.9); return e * e * (3 - 2 * e) * 0.75 + 0.25 * e; }, k = at(u), go = (at(u) - at(u - 0.02)) / 0.02 / 1.5, L = F.live();
    /* round and in, and into step with the ship that goes round when we are there: until then that one is left out */
    const there = F.dest && shipIn(L, W, H); if (there) S.end = there;
    if (k < 1) spiral(g, k, { near: S.near = without(L, W, H, there, S.near), far: F.old, hole, mid: S.mid, G: S.G }, go * (1 - seg(u, 0.8, 0.9)), t);
    const E = S.end || { x: hole.x - hole.r * 2, y: hole.y + hole.r * 0.5 }, e = out(seg(u, 0, 0.88), 1.5), x = lerp(S.mid.x, hole.x, k), y = lerp(S.mid.y, hole.y, k), sq = 0.6, p0 = -0.25, r0 = Math.min(W * (tall ? 0.72 : 0.6), H * 0.4 / sq);
    let p1 = Math.atan2((E.y - hole.y) / sq, E.x - hole.x); while (p1 < 4.4) p1 += TAU;
    const r1 = Math.hypot(E.x - hole.x, (E.y - hole.y) / sq), pos = q => { const a = lerp(p0, p1, q), d = expo(r0, r1, q) + W * 0.45 * Math.pow(1 - Math.min(1, q * 2.4), 3); return [x + Math.cos(a) * d, y + Math.sin(a) * d * sq]; };
    if (k < 1) {
      const p = pos(e), n = pos(e + 0.02), dx = n[0] - p[0], dy = n[1] - p[1], s = expo(0.9, 0.17, Math.pow(e, 0.8));
      if (s > 0.24) rocket(g, p[0], p[1], s, dx, dy, Math.hypot(dx, dy) * (tall ? 0.3 : 0.4), { flame: 0.7, t, roll: e * 4 });
      else SH.mini(g, p[0], p[1], Math.atan2(dy, dx), { flame: 0.4, t });
    }
  } });

  N.film('hole>galaxy', { ms: 1500, open: 0.86, sound: 'film.pull', draw(g, u, F) {
    const { W, H, S, t } = F, r = F.rect;
    if (!S.G) { S.G = lie(W, H); S.hole = r ? { x: r.x + r.w / 2, y: r.y + r.h / 2, r: r.w / 2 } : { x: W / 2, y: H / 2, r: Math.min(H * 0.2, W * 0.13) }; S.ship = shipIn(F.old, W, H); S.near = without(F.old, W, H, S.ship); S.ship = S.ship || { x: W * 0.3, y: H * 0.6, a: 0.4 }; S.t = V6.t; stuff(); }
    const at = q => { const e = seg(q, 0.04, 0.9); return 1 - (1 - Math.pow(1 - e, 2.2)) * (0.35 + 0.65 * Math.min(1, e * 2.4)); }, k = at(u), go = (at(u) - at(u - 0.03)) / 0.03 / 1.6;
    if (u < 0.9) spiral(g, k, { near: S.near, far: F.live(), hole: S.hole, mid: mid(F.dest, W / 2, H / 2 + 6), G: S.G }, go * (1 - seg(u, 0.74, 0.86)), t);
    /* it climbs out with us, and past us */
    const e = seg(u, 0, 0.8), q = e * e * (1.6 - 0.6 * e), x = lerp(S.ship.x, W * 0.86, q) - Math.sin(q * PI) * W * 0.3, y = lerp(S.ship.y, H * 1.3, q) + Math.sin(q * PI) * H * 0.02, s = expo(0.17, 1.15, q);
    const a = turnTo(S.ship.a, 0.9 - 0.2 * q, soft(seg(e, 0, 0.4)));
    if (e < 1) { if (s < 0.24) SH.mini(g, x, y, a, { flame: 0.25 + e, t: S.t + t }); else rocket(g, x, y, s, Math.cos(a) * 0.95, Math.sin(a) * 0.95, -0.5 * seg(e, 0.2, 0.6), { flame: 0.9, t, roll: 1 + e * 3 }); }
  } });

  /* --------------------------------------------------------------- the fall
     The edge of the dark is one curve all the way down: a ball below us (bend 1 /
     its radius), then a plain without an end (0), then all round us, the sky a
     shrinking disc in it (below 0). At a point its height over that curve, d, and
     how far along it, are worked out from the bend alone, so nothing jumps. */
  const RIM = ramp(P.flameDeep, FL[0], FL[1], FL[2], FL[3], FL[4], FL[5], P.white), RIMB = ramp(LN[2], TP.rink[0], TP.rink[1], LY[1], TP.rink[2], LY[3], LY[4], LY[5]), NIGHT = ramp(LN[0], LN[1], LD[0], TP.music[0]);
  const CR = Math.cos(-0.16), SR = Math.sin(-0.16);
  /** q = { x, y (the curve's near point), bend, h (how deep the light on it is, px), race (how far it has run), blue 0..1, glow 0..1, disc 0..1 } */
  function brink(g, q) {
    const W = g.W, H = g.H, b = g.buf, { fibre, cloud } = stuff(), k = q.bend, h = q.h, R = k > 0.0006 ? 1 / k : 0, cy = q.y + R, ring = Math.max(1.2, Math.min(3, h * 0.05));
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const X = x - q.x, Y = q.y - y, by = B16[(x & 3) | ((y & 3) << 2)], f = Y + k / 2 * (X * X + Y * Y), m = Math.max(0, 1 + 2 * k * f), d = 2 * f / (Math.sqrt(m) + 1);
      let c = BLACK;
      if (d > 0) {
        const n = cloud[(((y >> 1) & 127) << 8) | (((x >> 1) + 60) & 255)];
        c = NIGHT[Math.max(0, Math.min(3, ((n - 0.5) * 6 + by) | 0))];
        if (d < ring) c = q.blue > by ? RIMB[7] : RIM[7];
        else if (d < h) {
          const a = Math.abs(k) < 1e-4 ? X : turn(k * X, 1 + k * Y) * TAU / k, e = 1 - d / h;
          const v = e * Math.sqrt(e) * 7 * q.glow * (0.3 + 1.15 * fibre[(((Math.abs(a) * 0.2 - q.race + 8192) & 127) << 8) | ((d * 3.2 + 20) & 255)]) * (1 + 0.25 * X / (Math.abs(X) + 60)) + by - 0.4;
          if (v >= 1) c = (q.blue * 1.4 - e * 0.4 > by ? RIMB : RIM)[Math.min(6, v | 0) - (v < 1 ? 0 : 1)];
        }
      }
      if (R && q.disc > by) {                                                // what crosses before it, as long as it is a ball
        const Z = y - cy, u = (X * CR + Z * SR) / R, v = (Z * CR - X * SR) / R / 0.19, e = Math.sqrt(u * u + v * v);
        if (e > 1.4 && e < 3.5 && (v > 0 || d > R * 0.05)) {
          const p = (e - 1.4) / 2.1, I = Math.min(1, p * 9) * Math.pow(1 - p, 1.25) * 7 * (0.3 + 1.1 * fibre[(((turn(v, u) + 1) * 128 - q.race * 0.6 + 8192) & 127) << 8 | ((p * 220) & 255)]) * (1 + 0.3 * u / Math.max(1, Math.abs(u) + 0.5)) + by - 0.4;
          if (I >= 1) c = HOT[Math.min(7, I | 0) - 1];
        }
      }
      b[i] = c;
    }
  }
  /** where a point stands that is d over the curve and a along it */
  function over(q, a, d) {
    const k = q.bend; if (Math.abs(k) < 1e-4) return [q.x + a, q.y - d];
    const r = 1 / k + d, w = a * k; return [q.x + Math.sin(w) * r, q.y - (Math.cos(w) * r - 1 / k)];
  }
  const FACE = new V6.Surface(13, 13);
  /** his face in the porthole, as space-ship.js draws it */
  function look() { const s = new V6.Surface(60, 80); SH.draw(s, 30, 72, { face: true }); FACE.buf.fill(0); FACE.blit(s, -24, -23); }
  /** him in his suit, turned by a, as the Tesseract draws him; o = { dark 0..1 how much of him the dark has, lit 0..1 the
      light, size, pose, frame, facing } */
  const HIM = new V6.Surface(84, 84);
  function dress(a, o) {
    const pose = o.pose || 'ts-float', f = o.frame || 0, d = o.facing || 1, h = V6.leo.frame('astro', pose, f, d).meta.head, X = d * h[0], Y = 24 + h[1], c = Math.cos(a), s = Math.sin(a);
    HIM.buf.fill(0); N.spin(HIM, N.figure({ action: pose, frame: f, facing: d, helmet: false }), 42, 42, a);
    const at = [X * c - Y * s, X * s + Y * c - 8]; N.helmet(HIM, 42 + at[0], 42 + at[1], d);
    return at;
  }
  function afloat(g, x, y, a, o) {
    const z = o.size || 1, R = Math.ceil(42 * z), dark = o.dark || 0, lit = o.lit || 0;
    dress(a, o); x = Math.round(x); y = Math.round(y);
    for (let j = -R; j < R; j++) for (let i = -R; i < R; i++) {
      const v = HIM.buf[((42 + j / z) | 0) * 84 + ((42 + i / z) | 0)], by = B16[(i & 3) | ((j & 3) << 2)];
      if (v) g.p(x + i, y + j, lit * 4 > by ? GLOW[Math.min(6, (1 + lit * 5 + by) | 0)] : dark > 0 ? dimmed(v, dark, by) : v);
    }
  }
  /** where he hangs in a picture of the corridor, near (x, y) or anywhere: his bubble is looked for, then how he holds
      himself, the likeliest first. Null if it is not there */
  const BUB = new V6.Surface(40, 40);
  const HOLDS = [[['ts-float'], [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5]], [['ts-reach', 'ts-knock', 'ts-wave'], [0, 7, -7, -1, 1, 6, -6, 8, -8, 2, -2, 3, -3, 4, -4, 5, -5]], [['ts-float'], Array.from({ length: 37 }, (_, i) => i + 6)]];      // the ways, and the turns, of 48
  function seek(buf, W, H, x, y) {
    BUB.buf.fill(0); N.helmet(BUB, 20, 20, 1);
    const pts = []; for (let i = 0; i < 1600; i++) if (BUB.buf[i]) pts.push(i % 40 - 20, ((i / 40) | 0) - 20, BUB.buf[i]);
    const all = pts.length / 3, spare = all * 0.2; let at = null, best = null;
    const scan = (x0, y0, x1, y1) => {
      for (let Y = y0; Y < y1; Y++) for (let X = x0; X < x1; X++) {
        let n = 0, i = 0;
        for (; i < all && i - n <= spare; i++) { const a = X + pts[i * 3], b = Y + pts[i * 3 + 1]; if (a >= 0 && b >= 0 && a < W && b < H && buf[b * W + a] === pts[i * 3 + 2]) n++; }
        if (i === all && (!at || n > at.n)) at = { n, X, Y };
      }
    };
    scan(Math.round(x) - 26, Math.round(y) - 34, Math.round(x) + 26, Math.round(y) + 26);
    if (!at) scan(0, -8, W, H);
    if (!at) return null;
    for (const [poses, turns] of HOLDS) for (const pose of poses) for (const e of turns) for (let k = 0; k < (pose === 'ts-reach' ? 6 : 4); k++) {
      const a = e * TAU / 48, frame = k >> 1, facing = k & 1 ? -1 : 1, h = dress(a, { pose, frame, facing }), cx = at.X + 42 - Math.round(42 + h[0]), cy = at.Y + 42 - Math.round(42 + h[1]); let n = 0, m = 0;
      for (let j = 0; j < 84; j += 2) for (let i = 0; i < 84; i++) { const v = HIM.buf[j * 84 + i], X = cx + i - 42, Y = cy + j - 42; if (v) { m++; if (X >= 0 && Y >= 0 && X < W && Y < H && buf[Y * W + X] === v) n++; } }
      if (!best || n / m > best.n) best = { n: n / m, a, x: cx, y: cy, pose, frame, facing };
      if (best.n > 0.96) return best;
    }
    return best;
  }
  /** the corridor of the Tesseract: its middle and half its size (space-tesseract.js) */
  function hall(F, W, H) { const c = mid(F.dest, W / 2, H * 0.49); return { x: c.x, y: c.y, w: W / 2 - 1, h: Math.max(c.y, H - 4 - c.y) + 1 }; }

  const THREAD = ramp(FL[0], FL[1], FL[2], FL[3], FL[4], FL[5]);
  /** one line of the lattice, k 0..1 how near */
  function wire(g, x0, y0, x1, y1, k) {
    if (Math.max(Math.abs(x0), Math.abs(x1), Math.abs(y0), Math.abs(y1)) > 4000) return;
    const c = THREAD[clamp(Math.round(k * 5.4), 0, 5)];
    g.line(x0, y0, x1, y1, c);
    if (k > 0.72) { if (Math.abs(x1 - x0) > Math.abs(y1 - y0)) g.line(x0, y0 + 1, x1, y1 + 1, THREAD[3]); else g.line(x0 + 1, y0, x1 + 1, y1, THREAD[3]); }
  }
  /** a cube with one axis more: grown from a point along x, y, z and then w (e[0..3], 0..1), turned by a in the new
      direction and by yaw in ours, s px in size; wide: how wide for its height */
  function unfold(g, x, y, s, e, a, yaw, wide) {
    const V = [], ca = Math.cos(a), sa = Math.sin(a), cy = Math.cos(yaw), sy = Math.sin(yaw);
    for (let i = 0; i < 16; i++) {
      let X = (i & 1 ? 1 : -1) * e[0], Y = (i & 2 ? 1 : -1) * e[1], Z = (i & 4 ? 1 : -1) * e[2], w = (i & 8 ? 1 : -1) * e[3];
      const z4 = Z * ca - w * sa; w = Z * sa + w * ca; Z = z4;
      const p = 1.9 / (2.5 - w); X *= p; Y *= p; Z *= p;
      const x3 = X * cy + Z * sy, z3 = Z * cy - X * sy, y3 = Y * Math.cos(yaw * 0.6) - z3 * Math.sin(yaw * 0.6), z = z3 * Math.cos(yaw * 0.6) + Y * Math.sin(yaw * 0.6), q = 2.6 / (2.9 - z);
      V.push([x + x3 * q * s * wide, y + y3 * q * s, z]);
    }
    for (let i = 0; i < 16; i++) for (const k of [1, 2, 4, 8]) if (!(i & k) && (e[k === 1 ? 0 : k === 2 ? 1 : k === 4 ? 2 : 3] > 0.01)) {
      const p = V[i], q = V[i | k]; wire(g, p[0], p[1], q[0], q[1], clamp(0.55 + (p[2] + q[2]) * 0.24, 0.15, 1));
    }
  }

  /** the first light in there, u 0.632 .. 0.95: a thread, another; out of a line a square, a cube, and one step more, which
      opens round us and is the corridor V */
  function lattice(g, u, V) {
    if (u <= 0.632 || u >= 0.95) return;
    const { W, H } = g, fade = seg(u, 0.84, 0.95), old = 1 - seg(u, 0.71, 0.78);                  // old: how much is left of the two threads
    if (u > 0.69) for (let i = 0; i < 44; i++) {                                              // out from the middle in every direction
      const at = 0.69 + hash(i, 1, 81) * 0.05, w = seg(u, at, at + 0.08); if (w <= 0 || w >= 1) continue;
      const e = Math.round(hash(i, 2, 81) * 7) / 4 - 0.875, side = i & 3, sign = side & 1 ? 1 : -1, X = side < 2 ? sign * V.w : e * V.w * 1.1, Y = side < 2 ? e * V.h * 1.1 : sign * V.h;
      const m = Math.hypot(X, Y), r = out(w, 1.4) * m * 1.15;
      ray(g, V.x, V.y, X / m, Y / m, r * w * w, r, ROSE, 8 - 3 * w, 999);
    }
    if (old > 0) {
      const down = H * out(seg(u, 0.632, 0.67), 2), side = V.w * out(seg(u, 0.655, 0.695), 2), c = THREAD[old > 0.6 ? 4 : 2];
      for (let y = 0; y < down; y++) {
        if (old > B16[((y & 3) << 2) | 1]) g.p(V.x, y, down < H && y > down - 14 ? P.white : c);
        if (down < H && y > down - 5) { g.p(V.x - 1, y, FL[3]); g.p(V.x + 1, y, FL[3]); }
      }
      if (side > 0) for (let x = Math.round(-side); x <= side; x++) if (old > B16[(x & 3) | 4]) g.p(V.x + x, V.y, side < V.w && Math.abs(x) > side - 12 ? P.white : c);
    }
    if (u > 0.668) {
      const e = [out(seg(u, 0.668, 0.7), 2), out(seg(u, 0.685, 0.715), 2), out(seg(u, 0.7, 0.735), 2), out(seg(u, 0.72, 0.76), 2)], k = seg(u, 0.77, 0.9);
      unfold(g, V.x, V.y, Math.min(W, H) * 0.24 * expo(1, 14, k * k), e, soft(seg(u, 0.725, 0.86)) * PI, 0.62 * (1 - soft(seg(u, 0.74, 0.84))), lerp(1, V.w / V.h, soft(seg(u, 0.74, 0.86))));
    }
    const ribs = (1 - fade) * seg(u, 0.76, 0.8);
    for (let i = 0; i < 9; i++) if (hash(i, 1, 82) < ribs) {                                  // its ribs go by
      const w = (i / 9 + u * 5) % 1, k = 1 / lerp(9, 0.7, w * w), x0 = V.x - V.w * k, x1 = V.x + V.w * k, y0 = V.y - V.h * k, y1 = V.y + V.h * k;
      wire(g, x0, y0, x1, y0, k * 0.6); wire(g, x0, y1, x1, y1, k * 0.6); wire(g, x0, y0, x0, y1, k * 0.6); wire(g, x1, y0, x1, y1, k * 0.6);
    }
  }

  N.film('hole>tesseract', { ms: 3200, open: 0.8, sound: 'film.fall', draw(g, u, F) {
    const { W, H, S, t } = F, tall = H > W, b = g.buf;
    if (!S.hole) {
      const r = F.rect; S.hole = r ? { x: r.x + r.w / 2, y: r.y + r.h / 2, r: r.w / 2 } : { x: W / 2, y: H / 2, r: Math.min(H * 0.2, W * 0.13) };
      S.ship = shipIn(F.old, W, H); S.old = without(F.old, W, H, S.ship); S.ship = S.ship || { x: W * 0.3, y: H * 0.6, a: 0.4 }; S.t = V6.t; stuff(); look();
    }
    const Q = S.hole, V = hall(F, W, H), end = { x: V.x - V.w * 0.72, y: V.y - V.h * 0.5 };
    /* toward it: it swells, lies down below us, and closes overhead */
    const p = seg(u, 0.02, 0.42), shut = seg(u, 0.4, 0.555), rho = Math.min(W, H) * 0.44, eye = H * 0.36, fall = p * p * (1.7 - 0.7 * p);
    const q = { x: lerp(Q.x, W / 2, p), bend: shut > 0 ? -1 / Math.max(0.5, rho * (1 - shut * shut * (3 - 2 * shut))) : p < 0.72 ? 1 / Q.r / Math.pow(1 + 3 * fall, 1.6) * (1 - soft(seg(p, 0.35, 0.72))) : -soft(seg(p, 0.72, 1)) / rho, race: t * 26 + 90 * p * p, blue: soft(seg(u, 0.26, 0.5)), glow: 1 - 0.3 * shut, disc: 1 - seg(p, 0.5, 0.7) };
    q.y = shut > 0 ? eye + rho * (1 - soft(shut)) : lerp(lerp(Q.y - Q.r, H * 0.5, soft(seg(p, 0, 0.7))), eye + rho, soft(seg(p, 0.62, 1)));
    q.h = shut > 0 ? lerp(30, 6, shut) : lerp(Q.r * 0.82, 30, soft(p));
    if (u < 0.555) {
      const raw = 1 - seg(u, 0.05, 0.12);
      if (raw < 1) {
        brink(g, q);
        /* the stars of the world behind, bluer and closer */
        const reach = q.bend < -1e-4 ? -PI / q.bend : 1e4, deep = q.bend < -1e-4 ? -1 / q.bend : 1e4;
        for (let i = 0; i < 230; i++) {
          const a = Math.min(reach, W * 0.62) * (hash(i, 1, 61) * 2 - 1), d = q.h * 0.4 + (Math.min(deep, H * 0.95) - q.h * 0.4) * hash(i, 2, 61), e = hash(i, 3, 61), w = over(q, a, d), n = Math.round((1 - d / Math.min(deep, H)) * 3 * (1 - shut) * p);
          const c = e < 0.4 && q.blue < 0.8 ? PL[3] : q.blue > hash(i, 4, 61) ? (e > 0.7 ? LY[5] : TP.rink[2]) : e > 0.8 ? PL[7] : SL[5];
          for (let j = -n; j <= n; j++) { const v = over(q, a + j, d); g.p(v[0], v[1], j ? TP.rink[1] : c); }
          if (e > 0.93 && q.blue > 0.5) { g.p(w[0] - 1, w[1], TP.rink[2]); g.p(w[0] + 1, w[1], TP.rink[2]); g.p(w[0], w[1] - 1, TP.rink[2]); g.p(w[0], w[1] + 1, TP.rink[2]); }
        }
      }
      if (raw > 0) {                                                                       // at first it is the picture that was there, swelling
        const z = 1 / q.bend / Q.r, cy = q.y + 1 / q.bend;
        for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (raw > B16[(x & 3) | ((y & 3) << 2)]) {
          const X = Math.round(Q.x + (x - q.x) / z), Y = Math.round(Q.y + (y - cy) / z);
          b[i] = X >= 0 && Y >= 0 && X < W && Y < H ? S.old[Y * W + X] : SKY0;
        }
      }
    } else if (u < 0.93) b.fill(BLACK);

    /* his ship comes by, close, drawn out by the pull, and he falls out of it */
    const near = out(seg(u, 0.02, 0.17), 2), OUT = 0.43, sx = lerp(S.ship.x, W * 0.46, near), sy = lerp(S.ship.y, H * 0.42, near) - Math.sin(near * PI) * H * 0.1, gone = seg(u, OUT, 0.53), dive = Math.pow(gone, 1.4);
    const way = turnTo(S.ship.a, 1.125 - Math.sin(t * 2.1) * 0.12, soft(near)), dx = Math.cos(way), dy = Math.sin(way), buzz = Math.floor(t * 30), shake = p > 0.4 && gone === 0 ? buzz % 3 - 1 : 0;
    if (u < 0.55) {
      const s = expo(0.17, Math.min(0.95, 0.2 + H / 260), near) * (1 - 0.86 * dive), x = lerp(sx, q.x + 6, dive) + shake, y = lerp(sy, Math.min(H * 0.9, q.y + 26), dive) + (shake ? buzz & 1 : 0), long = 1 + 0.55 * soft(seg(u, 0.16, 0.42)) + dive * 1.2;
      if (s < 0.22 && u < 0.2) SH.mini(g, x, y, way, { flame: 0.25 + near, t: S.t + t });
      else rocket(g, x, y, s, dx, dy, 0.18 * near, { flame: 0.55 * (1 - gone), t, roll: 0.5 + p * 1.6, long, dim: seg(u, 0.36, 0.53), face: s > 0.86 && u < OUT ? FACE : null });
      if (p > 0.32 && gone < 0.5) for (let i = 0; i < 30; i++) {                      // what flies up strikes the hull, and glances off
        const w = t * (2.6 + hash(i, 1, 71)) + hash(i, 2, 71), m = Math.floor(w), f = w - m, o = (hash(i, m, 72) * 2 - 1) * 30 * s * long, sd = hash(i, m, 73) < 0.5 ? -1 : 1, m0 = Math.hypot(dx, dy), ux = dx / m0, uy = dy / m0;
        if (hash(i, m, 74) > seg(p, 0.32, 0.7)) continue;
        const X = x + ux * o + sd * -uy * 9 * s, Y = y + uy * o + sd * ux * 9 * s, vx = -ux * 40 + sd * -uy * 30 * (0.4 + hash(i, m, 75)), vy = -uy * 40 + sd * ux * 30 * (0.4 + hash(i, m, 75)), a = f * 0.42, C = f < 0.25 ? P.white : f < 0.55 ? FL[4] : FL[2];
        g.line(X + vx * a, Y + vy * a, X + vx * (a + 0.05 * (1 - f)), Y + vy * (a + 0.05 * (1 - f)), C);
        if (f < 0.12) { g.p(X - 1, Y, FL[5]); g.p(X + 1, Y, FL[5]); g.p(X, Y - 1, FL[5]); g.p(X, Y + 1, FL[5]); }
      }
    }
    lattice(g, u, V);
    /* him, falling free */
    if (u >= OUT && u < 0.8) {
      const w = seg(u, OUT, 0.8), x0 = W * 0.46 - 2, y0 = H * 0.42 - 2, x = lerp(x0, end.x, soft(w)), y = lerp(y0, end.y, soft(w)) - Math.sin(Math.min(1, w * 2.4) * PI) * 8;
      afloat(g, x, y, -2.4 - TAU * 1.5 * (1 - w) * (1 - w * 0.2), { dark: seg(u, 0.45, 0.55) * 0.72 * (1 - seg(u, 0.645, 0.72)), size: lerp(0.4, 1, out(seg(u, OUT, 0.54), 2)) });
    }
    /* and the walls are there, one shelf after another, those near him first */
    if (u >= 0.8 && u < 0.93) {
      const w = seg(u, 0.8, 0.92) * 1.25, far = Math.hypot(W, H) * 0.7;
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
        const X = (x - V.x) / V.w, Y = (y - V.y) / V.h, ax = Math.abs(X), ay = Math.abs(Y), side = ax > ay, m = side ? ax : ay, d = Math.hypot(x - end.x, y - end.y);
        const shelf = hash((LOG[Math.min(4095, (4 / (m + 0.004)) | 0)] * 5) | 0, ((side ? Y : X) / (m + 0.004) * 2.5 + 9) | 0, side ? (X > 0 ? 1 : 2) : Y > 0 ? 3 : 4);
        if ((w - shelf * 0.45 - d / far * 0.5) * 5 > B16[(x & 3) | ((y & 3) << 2)] || d < 30 && (30 - d) / 12 > B16[(x & 3) | ((y & 3) << 2)]) { if (b[i] === BLACK || d < 30) b[i] = 0; }
      }
    }
  } });

  /* --------------------------------------------------------- the light home
     The corridor repeats every 2 depths (space-tesseract.js), so going down it is a
     look at the picture he leaves, that much farther in. The light takes it all
     in, and is still; then it is snow, and under the snow the pond. */
  const GLOW = ramp(FL[1], FL[2], FL[3], FL[4], FL[5], P.white, P.white), WHITE = col(P.white), FLAKE = ramp(P.white, SL[9], SL[8]);
  function run(g, src, V, D, fast, rc, soften) {
    const W = g.W, H = g.H, b = g.buf, f = D % 2, R2 = Math.max(0, rc) + soften * 1.3;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const dx = x - V.x + 0.5, dy = y - V.y + 0.5, d = Math.sqrt(dx * dx + dy * dy), by = B16[(x & 3) | ((y & 3) << 2)], l = LANE[lane(dx, dy, d * d)];
      if (d < R2) {
        const v = (rc + soften * l * 0.9 - d) / soften * 6 + by;
        if (v >= 1) { b[i] = GLOW[v > 6 ? 6 : (v | 0) - 1]; continue; }
      }
      const m = Math.max(Math.abs(dx) / V.w, Math.abs(dy) / V.h, 0.01), z = 1 / m, q = z / (z + f + fast * l), X = Math.round(V.x - 0.5 + dx * q), Y = Math.round(V.y - 0.5 + dy * q);
      b[i] = X >= 0 && Y >= 0 && X < W && Y < H ? src[Y * W + X] : BLACK;
    }
  }
  const COVER = ramp(RED[1], RED[2], LN[6], P.wood[1], P.wood[2], TP.rink[0], PL[2]);
  /** a book off the shelf: a slab r px across, turned by a, thin by k */
  function book(g, x, y, r, a, k, c, e) {
    const cx = Math.cos(a), sy = Math.sin(a), h = r * 0.7 * Math.abs(k) + 0.6, n = Math.ceil(r * 1.3);
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const u = i * cx + j * sy, v = j * cx - i * sy; if (Math.abs(u) > r || Math.abs(v) > h) continue;
      g.p(x + i, y + j, v < -h + 1.2 ? e : u > r - 1.2 || v > h - 1 ? INK : c);
    }
  }
  /** a flake, r px: round and a little lumpy, its lower side in shade; the small ones a cross, a dot */
  function flake(g, x, y, r, i) {
    x = Math.round(x); y = Math.round(y);
    if (r < 0.9) { g.p(x, y, FLAKE[i % 3 ? 0 : 1]); return; }
    if (r < 1.7) { g.hl(x - 1, y, 3, FLAKE[0]); g.vl(x, y - 1, 3, FLAKE[0]); g.p(x, y + 1, FLAKE[1]); return; }
    const n = Math.ceil(r);
    for (let j = -n; j <= n; j++) {
      const w = Math.sqrt(Math.max(0, r * r - j * j)) + (hash(i, j, 91) - 0.5) * Math.min(2.4, r * 0.35); if (w < 0.5) continue;
      const a = Math.round(x - w), e = Math.round(w * 2);
      g.hl(a, y + j, e, FLAKE[0]);
      if (r < 17) {                                                                          // its shade: what a lamp up on the left leaves out
        const v = j + r * 0.34, s0 = v < r ? Math.round(x - r * 0.3 + Math.sqrt(r * r - v * v)) : a, s1 = a + e - Math.max(a, s0);
        if (s1 > 0) g.hl(a + e - s1, y + j, s1, j > r * 0.74 ? FLAKE[2] : FLAKE[1]);
      }
    }
  }
  /** three depths of snow, q 0 (nothing but white) .. 1 (the last flake down) */
  function snow(g, q, t) {
    const { W, H } = g;
    for (let n = 2; n >= 0; n--) {                                                         // the far ones first
      const c = [25, 15, 9][n], v = [66, 46, 30][n], cols = Math.ceil(W / c) + 2, rows = Math.ceil(H / c) + 3, high = rows * c, thin = [1.5, 1.25, 1][n], small0 = [5.2, 2.6, 1.1][n];
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const id = j * 64 + i + n * 4096, h = hash(id, 1, 92), k = clamp(q * thin * 1.75 - h * 0.3, 0, 1), stay = hash(id, 2, 92);
        const y = (j * c + (hash(id, 3, 92) - 0.5) * c * 0.5 + t * v) % high - c * 1.5, x = (i - 0.5) * c + (hash(id, 4, 92) - 0.5) * c * 0.5 + (j & 1) * c * 0.5 + Math.sin(t * 1.3 + h * 9) * (3 + c * 0.1) * k;
        if (q > 0.25 && stay < seg(q, 0.25, [0.62, 0.84, 1][n]) * 1.01) continue;           // fewer and fewer
        if (q > 0.5 && y > H * (0.6 + 0.38 * stay)) continue;                                 // each lands where it lands
        const r = lerp(c * 1.3, small0 * (0.6 + 0.8 * h), out(k, 2.2)); flake(g, x, y, r, id);
      }
    }
  }

  N.film('tesseract>pond', { ms: 2400, open: 0.6, sound: 'film.light', draw(g, u, F) {
    const { W, H, S, t } = F, b = g.buf, HOLD = 0.42, THIN = 0.49;
    if (!S.V) {
      const c = mid(F.rect, W / 2, H * 0.49), tall = H > W, V = S.V = { x: c.x, y: c.y, w: W / 2 - 1, h: Math.max(c.y, H - 4 - c.y) + 1, r: F.rect ? F.rect.w / 2 : 8 }, hx = V.w / 2.02, v = V6.t;
      const x0 = (tall ? V.x - V.w * 0.2 : V.x - Math.max(30, hx * 0.8)) + Math.sin(v * 0.31) * 6, y0 = V.y + V.h * (tall ? 0.3 : 0.07) + Math.sin(v * 0.47 + 1) * 5;
      const sp = V6.instance('space'), tess = sp && sp._insts && sp._insts.tesseract, now = tess && tess.inst.him ? tess.inst.him() : null;     // he says how he is; without that, he is looked for in the picture
      S.him = now || seek(F.old, W, H, x0, y0) || { x: x0, y: y0, a: Math.sin(v * 0.23) * 0.3 };
      /* the corridor without him: what is on its other side stands in */
      S.old = Uint32Array.from(F.old);
      dress(S.him.a, S.him);
      for (let j = 0; j < 84; j++) for (let i = 0; i < 84; i++) {
        const x = Math.round(S.him.x) + i - 42, y = Math.round(S.him.y) + j - 42, Y = tall ? Math.round(V.y * 2 - y) : y, X = Math.round(V.x * 2 - x);
        if (x >= 0 && y >= 0 && x < W && y < H && X >= 0 && X < W && Y >= 0 && Y < H && HIM.buf[j * 84 + i]) S.old[y * W + x] = F.old[Y * W + X];
      }
    }
    const V = S.V, far = Math.hypot(Math.max(V.x, W - V.x), Math.max(V.y, H - V.y));
    if (u < HOLD) {
      const p = seg(u, 0.02, HOLD), D = 15 * Math.pow(p, 2.1), grow = seg(u, 0.03, HOLD), rc = V.r * (1 - grow) + far * 1.05 * (0.25 * grow + 0.75 * grow * grow);
      run(g, S.old, V, D, 1.1 * Math.pow(seg(p, 0.4, 1), 1.5), u < 0.01 ? -99 : rc, 6 + far * 0.34 * soft(grow));
      /* books and boards come loose, and stream past */
      for (let i = 0; i < 46; i++) {
        const q = hash(i, 1, 95) * 0.7 + 0.12, f = (p - q) / 0.24; if (f <= 0 || f >= 1) continue;
        const side = i & 3, e = hash(i, 2, 95) * 1.7 - 0.85, X = side < 2 ? (side ? 1 : -1) : e, Y = side < 2 ? e : side === 2 ? 1 : -1, z = lerp(6, 0.55, Math.pow(f, 0.7)), r = Math.min(15, (2.2 + 3.4 * hash(i, 3, 95)) / z * 2.2);
        const bx = X * V.w * 0.94 / z, by = Y * V.h * 0.94 / z; if (Math.hypot(bx, by) > rc * 0.92 + r) book(g, V.x + bx, V.y + by, r, hash(i, 4, 95) * 6 + f * 5, Math.cos(f * 9 + i), COVER[i % 7], FL[4]);
      }
      /* he goes to it */
      const k = seg(u, 0.03, HOLD - 0.01), e = k * k * (1.5 - 0.5 * k);
      if (k < 1) afloat(g, lerp(S.him.x, V.x, e), lerp(S.him.y, V.y, e) + Math.sin(k * PI) * 6, S.him.a + k * k * 1.6, { pose: S.him.pose, frame: S.him.frame, facing: S.him.facing, size: expo(1, 0.3, e), lit: seg(k, 0.76, 1) });
    } else {
      if (u < THIN) {
        const w = seg(u, HOLD, THIN);
        for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) b[i] = WHITE;
        if (w < 0.6) halo(g, V.x, V.y, far * (0.9 + w), far * 0.5, 0.5 * (1 - w), ramp(P.cream, FL[5]));
      } else {
        snow(g, seg(u, THIN, 0.95), t);
      }
    }
  } });

})();
