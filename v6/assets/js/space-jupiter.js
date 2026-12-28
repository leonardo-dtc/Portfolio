'use strict';
/* v6 · space-jupiter.js: inside the clouds of Jupiter. There is no ground, so
   he rides a hot-air balloon (white and Groton Red gores, a wicker basket, a
   burner on a cord; a hot hydrogen balloon is what would work there). The
   world is five bands of cloud, one over the other, each blowing the other way
   from its neighbours:

     0  the cloud tops: haze, the sky, a small Sun, Io and Europa going by
     1  the rust belt he arrives in, with white ovals and ammonia towers
     2  a cream zone         3  a dark belt         4  the last clouds over the deep

     up, down     the edges of his band: a pull on the burner, or on the vent.
                  At the edge the shear tosses the basket and the other wind
                  takes him. ArrowUp and ArrowDown, or a click past the edge
     storm        the Great Red Spot, between bands 1 and 2: once round it
     cloud        an anvil cloud (one under band 1, one in band 3): a strike forks to it
     ship         hovers by the balloon and follows it from band to band; Escape,
                  too, takes him over to it before it leaves

   How it is drawn. A band is a wrapped picture, TW px wide, of steps of its
   own ramp (0: see through), baked in layout() for the band's height: stripes
   and noise, pulled round rows of small whirls so that the edges curl. The
   clouds that stand in it are heaps of lit balls, baked the same way. Every
   frame copies them through a table of colours, so a flash is only another
   table. The storm is a table of angle and distance, turned.
   Heights in the world run down from the middle of band 0, BH px a band; `cam`
   is the one in the middle of the stage. x is always the stage's. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.place || !V6.leo) return;
  const N = V6.space, A = N.art, { ball, ramp, norm, TAU } = A;
  const { col, clamp, lerp, hash, rng, bay, approach, ease } = V6;
  const P = V6.PAL, SL = P.slate, PL = P.plum, FL = P.flame, SK = P.skin, RED = P.groton, WD = P.wood, LN = P.ladder.night, LD = P.ladder.dusk, MU = P.topic.music, INK = P.ink;

  const TW = 512, OV = 26;                                  // a picture's width; how far it reaches past its band
  const WIND = [1, -1, 1, -1, 1];                           // which way each band blows
  const RAMP = [
    ramp(LD[3], LD[4], SK[1], LD[5], SK[2], LD[6], SK[3], P.white),
    ramp(WD[1], WD[2], SK[0], WD[4], SK[1], SK[2], SK[3]),
    ramp(SK[0], WD[4], SK[1], LD[5], SK[2], SK[3], P.white),
    ramp(P.flameDeep, WD[1], WD[2], WD[3], SK[0], SK[1]),
    ramp(PL[0], INK, P.flameDeep, WD[1], WD[2], WD[3])
  ];
  const SHADE = ramp(WD[1], WD[1], WD[2], P.flameDeep, PL[0]);
  const HEAP = [
    ramp(PL[4], PL[5], LD[5], LD[6], SK[3], P.white),
    ramp(PL[3], PL[4], PL[5], SK[2], SK[3], P.white),
    ramp(WD[4], SK[1], LD[5], SK[2], SK[3], P.white),
    ramp(P.flameDeep, WD[1], WD[2], WD[3], SK[0], SK[1]),
    ramp(PL[0], INK, P.flameDeep, WD[1], WD[2], WD[3])
  ];
  const next = (R, k) => R.map((c, i) => R[Math.min(R.length - 1, i + k)]);
  /* how light a band is, from its upper edge (0) to its lower one (1) */
  const STRIPE = [
    [0.4, 0.62, 0.55, 0.98, 0.68, 0.8, 0.82, 0.62, 0.92, 0.7, 1, 0.42],
    [0, 0.3, 0.16, 0.62, 0.3, 0.34, 0.44, 0.2, 0.58, 0.5, 0.72, 0.24, 0.86, 0.52, 1, 0.3],
    [0, 0.6, 0.12, 0.98, 0.28, 0.66, 0.4, 0.86, 0.52, 0.55, 0.68, 0.8, 0.84, 0.6, 1, 0.34],
    [0, 0.24, 0.2, 0.6, 0.36, 0.3, 0.5, 0.72, 0.62, 0.34, 0.8, 0.5, 1, 0.2],
    [0, 0.5, 0.16, 0.8, 0.3, 0.4, 0.46, 0.6, 0.62, 0.3, 0.8, 0.42, 1, 0.14]
  ];
  const OVER = [[1, 1], [0, 0], [1, 1], [0, 1], [0, 1]];    // which of its edges lie, curling, over the next band
  const ORDER = [4, 3, 1, 2, 0];                            // back to front

  /* ----------------------------------------------------------------- noise */
  const smooth = u => u * u * (3 - 2 * u);
  /** a row of smooth noise, w px long, `per` cells, wrapping: v[] is added to out, k strong */
  function noiseRow(out, at, w, per, y, seed, k) {
    const yi = Math.floor(y), fy = smooth(y - yi), step = w / per;
    for (let c = 0; c < per; c++) {
      const a = lerp(hash(c, yi, seed), hash(c, yi + 1, seed), fy), b = lerp(hash((c + 1) % per, yi, seed), hash((c + 1) % per, yi + 1, seed), fy);
      for (let i = 0; i < step; i++) out[at + c * step + i] += (a + (b - a) * smooth(i / step) - 0.5) * k;
    }
  }
  function curve(pts, u) {
    for (let i = 2; i < pts.length; i += 2) if (u <= pts[i]) return lerp(pts[i - 1], pts[i + 1], smooth(clamp((u - pts[i - 2]) / (pts[i] - pts[i - 2]), 0, 1)));
    return pts[pts.length - 1];
  }

  /* ------------------------------------------------------------- the bands */
  function bakeBand(b, BH) {
    const H = BH + 2 * OV, size = TW * H, d = new Uint8Array(size), X = new Float32Array(size), Y = new Float32Array(size), F = new Float32Array(size);
    const R = rng(90 + b), whirls = [], n = RAMP[b].length, w = WIND[b];
    const row = (y, step, r0, r1, turn) => { for (let x = R() * step; x < TW - step * 0.4; x += step * (0.7 + R() * 0.7)) whirls.push([x, y + (R() - 0.5) * 5, lerp(r0, r1, R()), turn * (3.4 + R() * 2.4)]); };
    row(BH * 0.36, 90, 9, 17, w * 0.7); row(BH * 0.62, 100, 9, 18, -w * 0.7); row(BH * 0.5, 64, 6, 10, w * 0.6);
    row(b ? 0 : BH * 0.5, 46, 11, 21, w); row(BH, 46, 11, 21, -w);
    for (let y = 0; y < H; y++) {
      const base = curve(STRIPE[b], clamp((y - OV) / BH, 0, 1));
      for (let x = 0; x < TW; x++) { X[y * TW + x] = x; Y[y * TW + x] = y; F[y * TW + x] = base; }
      noiseRow(F, y * TW, TW, 8, y / 7, 1 + b * 9, 0.36); noiseRow(F, y * TW, TW, 16, y / 2.6, 2 + b * 9, 0.3); noiseRow(F, y * TW, TW, 64, y / 2, 3 + b * 9, 0.13);
    }
    const E0 = new Float32Array(TW), E1 = new Float32Array(TW);                             // how its two edges run
    for (const [E, s] of [[E0, 11], [E1, 21]]) { noiseRow(E, 0, TW, 8, 0, s + b, 13); noiseRow(E, 0, TW, 32, 0, s + b + 40, 5); }
    for (const [cx, y0, r, turn] of whirls) {
      const cy = y0 + OV;
      for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(H, cy + r); y++) for (let q = -Math.ceil(r * 1.6); q <= r * 1.6; q++) {
        const i = y * TW + ((Math.floor(cx + q) + TW) % TW);
        let dx = X[i] - cx; const dy = Y[i] - cy;
        if (dx > TW / 2) dx -= TW; else if (dx < -TW / 2) dx += TW;
        const k = 1 - Math.sqrt(dx * dx / 2.56 + dy * dy) / r;
        if (k <= 0) continue;
        const a = turn * k * k, c = Math.cos(a), s = Math.sin(a);
        X[i] = cx + dx * c - dy * s * 1.6; Y[i] = cy + dx * s / 1.6 + dy * c;
      }
    }
    const ovals = [];                                       // the "string of pearls", and the brown barges lower down
    if (b === 1) for (let x = 20; x < TW - 20; x += 34 + R() * 90) ovals.push([x, BH * (0.7 + 0.08 * R()), 6 + R() * 8, 3 + R() * 3]);
    if (b === 3) for (let x = 40; x < TW - 30; x += 90 + R() * 90) ovals.push([x, BH * (0.34 + 0.08 * R()), 11 + R() * 9, 2.5 + R() * 2.2]);
    const up = OVER[b][0], down = OVER[b][1], y0 = OV + (b ? 0 : BH * 0.5), y1 = OV + BH;
    for (let y = 0; y < H; y++) for (let x = 0; x < TW; x++) {
      const i = y * TW + x, px = ((Math.round(X[i]) % TW) + TW) % TW, py = Y[i], e0 = py - y0 - E0[px], e1 = y1 - py + E1[px];
      if (up && e0 < 0) continue;
      if (down && e1 < 0) { if (e1 > -9 && bay(x, y) < 0.72 + e1 * 0.085) d[i] = n + 1; continue; }      // its shadow on the band below
      let v = F[clamp(Math.round(py), 0, H - 1) * TW + px];
      if (up && e0 < 3.2) v += 0.22;
      if (down && e1 < 7) v -= (7 - e1) * 0.045;
      for (const o of ovals) {
        const dx = x - o[0], dy = y - OV - o[1], q = Math.sqrt(dx * dx / (o[2] * o[2]) + dy * dy / (o[3] * o[3]));
        if (q < 1.5) v = b === 1 ? (q < 0.8 ? 1 - q * 0.22 - (dy > 0 ? 0.1 : 0) : q < 1.05 ? 0.14 : lerp(0.3, v, (q - 1.05) / 0.45)) : (q < 1 ? 0.02 + q * 0.12 : lerp(0.7, v, (q - 1) * 2));
      }
      d[i] = 1 + clamp(Math.floor(v * (n - 1) + bay(x, y) * 0.86), 0, n - 1);
    }
    const lut = k => Uint32Array.from([0].concat(Array.from(next(RAMP[b], k)), [col(SHADE[b])]));
    return { d, w: TW, H, lut: lut(0), hot: lut(1), hotter: lut(2), up: up ? rim(d, TW, H, n, 0, H >> 1) : null, down: down ? rim(d, TW, H, n, Math.round(H * 0.7), H) : null };
  }
  /** the outline of what is drawn in the rows from y0 to y1, x and y by turns: it lights up under the pointer */
  function rim(d, w, H, n, y0, y1, open) {
    const out = [], on = (x, y) => { if (y < 0 || y >= H || (open && (x < 0 || x >= w))) return false; const v = d[y * w + (x + w) % w]; return v > 0 && v <= n; };
    for (let y = open ? -1 : y0; y < y1 + (open ? 1 : 0); y++) for (let x = open ? -1 : 0; x < w + (open ? 1 : 0); x++) if (!on(x, y) && (on(x, y - 1) || on(x, y + 1) || on(x - 1, y) || on(x + 1, y))) out.push(x, y);
    return Int16Array.from(out);
  }

  /* ------------------------------------------------- clouds, as heaps of balls
     puffs: [x, y, r, z] in the picture. The balls melt into billows (their
     heights are smoothed), then the light from the upper left falls on that.
     o.lean: how far the tops are blown over; the last `fade` rows dissolve,
     lighter too when o.melt is set (into a pale band).
     Steps 1..6; wrapped in x when o.wrap is set. */
  function heap(w, H, puffs, o) {
    const foot = x => 2.5 + 5 * Math.sin(x * TAU / 512 * 13 + 1) + 2 * Math.sin(x * TAU / 512 * 37);
    const NO = -60, Z = new Float32Array(w * H).fill(NO), T = new Float32Array(w * H), d = new Uint8Array(w * H), M = new Float32Array(w * H);
    for (const [px, cy, r, cz, mass] of puffs) {
      const cx = px + (o.lean || 0) * Math.pow(1 - cy / H, 2);
      for (let y = Math.max(0, Math.ceil(cy - r)); y < Math.min(H, cy + r); y++) for (let x = Math.ceil(cx - r); x < cx + r; x++) {
        const X = o.wrap ? (x + w) % w : x;
        if (X < 0 || X >= w) continue;
        const q = r * r - (x - cx) * (x - cx) - (y - cy) * (y - cy), i = y * w + X;
        if (q > 0 && cz + Math.sqrt(q) > Z[i]) { Z[i] = cz + Math.sqrt(q); M[i] = mass || 0; }
      }
    }
    const at = (B, x, y) => (y < 0 || y >= H ? NO : o.wrap ? B[y * w + (x + w) % w] : x < 0 || x >= w ? NO : B[y * w + x]);
    let from = Z, to = T;
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (Z[i] === NO) { to[i] = NO; continue; }
        let sum = from[i] * 2, n = 2;
        for (let k = 0; k < 4; k++) { const v = at(from, x + (k < 2 ? k * 2 - 1 : 0), y + (k > 1 ? k * 2 - 5 : 0)); if (v > NO) { sum += v; n++; } }
        to[i] = sum / n;
      }
      from = to; to = pass ? T : new Float32Array(w * H);
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, z = from[i];
      const left = H - y - Math.max(0, foot(x));
      if (Z[i] === NO || (o.fade && left < o.fade && bay(x, y) > left / o.fade)) continue;
      const l = at(from, x - 1, y), r = at(from, x + 1, y), u = at(from, x, y - 1), b = at(from, x, y + 1);
      const dx = clamp((l === NO ? 2 : z - l) - (r === NO ? 2 : z - r), -5, 5) / 2, dy = clamp((u === NO ? 2 : z - u) - (b === NO ? 2 : z - b), -5, 5) / 2;
      const len = Math.sqrt(dx * dx + dy * dy + 1), L = (-0.5 * -dx + -0.66 * -dy + 0.56) / len;
      const v = 0.3 + L * 0.5 + M[i] - (y / H) * (o.dark || 0.14) + (o.melt && left < 18 ? (1 - left / 18) * 0.42 : 0);
      d[i] = 1 + clamp(Math.floor(v * 5.4 + bay(x, y) * 0.7), 0, 5);
    }
    return d;
  }
  /** a billowing tower's balls: w wide, h high, its foot in the middle of row y0 */
  function tower(puffs, R, x0, y0, w, h, S, flat) {
    for (let i = 0, m = Math.round(w * h / 60 / S) + 5; i < m; i++) {
      const u = R() * 2 - 1, k = Math.pow(R(), 0.8), top = h * Math.pow(1 - u * u, flat || 0.5);
      puffs.push([x0 + u * w / 2, y0 - k * top, (10 - 4.5 * k) * S * (0.6 + R() * 0.75), (1 - Math.abs(u)) * 9 + R() * 5, 0.12 - u * 0.17 - (1 - k) * 0.06]);
    }
    /* small ones down its sides, or the sides are walls */
    for (let i = 0, m = Math.round(h / 4 / S); i < m; i++) { const k = R(), e = (i & 1 ? 1 : -1) * Math.pow(1 - Math.pow(k, 1 / (flat || 0.5)), 0.5); puffs.push([x0 + e * w / 2 + (R() - 0.3) * 7 * S * Math.sign(e), y0 - k * h, (2.6 + R() * 3.6) * S, 5, 0.1 - e * 0.15]); }
  }
  /** the towers that stand along the lower edge of a band, blown over by its wind */
  function bakeHeaps(b, BH) {
    const H = Math.round(BH * 0.7), R = rng(300 + b * 7), puffs = [], S = clamp(BH / 130, 0.55, 1.3);
    for (const [x, w, h] of [[60, 40, 0.3], [96, 58, 0.5], [214, 54, 0.62], [252, 74, 0.86], [300, 50, 0.42], [420, 70, 0.5], [462, 44, 0.3]]) {
      const x0 = (x + b * 131) % TW, W = w * S * (0.85 + R() * 0.3);
      tower(puffs, R, x0, H - 5, W, H * h * (0.85 + R() * 0.16), S);
      for (let i = 0; i < 5; i++) puffs.push([x0 + (i / 4 - 0.5) * W * 1.5, H - 3, (4 + R() * 4) * S, 9, -0.05]);
    }
    const d = heap(TW, H, puffs, { wrap: true, fade: OVER[b][1] ? 6 : 10, lean: WIND[b] * H * 0.3, melt: OVER[b][1] && b < 3 }), lut = k => Uint32Array.from([0].concat(Array.from(next(HEAP[b], k))));
    return { d, w: TW, H, lut: lut(0), hot: lut(1), hotter: lut(2) };
  }

  /* ----------------------------------------------------- the Great Red Spot
     Per pixel, at its largest: the angle (0..255) and the distance from the
     middle (0..63), and how the light falls into it. SPOT holds the storm
     unrolled, angle by distance, its arms already wound. */
  const GRS = ramp(P.flameDeep, RED[0], RED[1], RED[2], FL[1], RED[3], SK[1], FL[3], SK[2], SK[3]);
  const SPOT = (function () {
    const d = new Float32Array(256 * 64);
    for (let r = 0; r < 64; r++) {
      const u = r / 63, wind = Math.round(150 * Math.pow(1 - u, 1.35)), F = new Float32Array(256);
      noiseRow(F, 0, 256, 4, r / 9, 71, 0.44); noiseRow(F, 0, 256, 16, r / 3.4, 72, 0.4); noiseRow(F, 0, 256, 32, r / 1.8, 73, 0.2);
      const base = curve([0, 0.05, 0.12, 0.2, 0.3, 0.42, 0.5, 0.34, 0.66, 0.52, 0.76, 0.3, 0.83, 0.62, 0.9, 0.94, 1, 0.8], u);
      for (let a = 0; a < 256; a++) d[r * 256 + a] = base + F[(a + wind) & 255] * (u > 0.84 ? 0.5 : 1);
    }
    return d;
  })();
  function bakeStorm(rx, ry) {
    const w = rx * 2 + 1, h = ry * 2 + 1, ang = new Uint8Array(w * h), dist = new Uint8Array(w * h), lit = new Int8Array(w * h);
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
      const i = (y + ry) * w + x + rx, nx = x / rx, ny = y / ry, q = Math.sqrt(nx * nx + ny * ny);
      dist[i] = q >= 1 ? 255 : Math.round(q * 63);
      ang[i] = Math.round(Math.atan2(ny, nx) / TAU * 256) & 255;
      /* a bowl: the far wall is in shade, the near one catches the light from the upper left */
      lit[i] = Math.round(clamp((nx * 0.36 + ny * 0.62) * Math.sin(Math.min(1, q / 0.86) * Math.PI) * 0.42, -1, 1) * 127);
    }
    return { rx, ry, w, h, ang, dist, lit };
  }
  /** k: its size as a share of the table's; turn: 0..256 */
  function drawStorm(g, T, cx, cy, k, turn, outline, lit) {
    const W = g.W, H = g.H, b = g.buf, X = Math.ceil(T.rx * k), Yh = Math.ceil(T.ry * k), n = GRS.length;
    cx = Math.round(cx); cy = Math.round(cy);
    for (let y = Math.max(0, cy - Yh); y <= Math.min(H - 1, cy + Yh); y++) {
      const v = Math.round((y - cy) / k) + T.ry;
      if (v < 0 || v >= T.h) continue;
      for (let x = Math.max(0, cx - X); x <= Math.min(W - 1, cx + X); x++) {
        const u = Math.round((x - cx) / k) + T.rx;
        if (u < 0 || u >= T.w) continue;
        const i = v * T.w + u, r = T.dist[i];
        if (r > 63 || (r > 58 && (r - 58) / 6 > bay(x, y))) continue;
        const l = SPOT[r * 256 + ((T.ang[i] + turn) & 255)] + T.lit[i] / 127;
        let q = Math.floor((lit ? l + Math.max(0, 1 - Math.hypot(x - lit.x, y - lit.y) / lit.r) * 0.4 * lit.k : l) * (n - 1) + bay(x, y) * 0.8);
        q = q < 0 ? 0 : q >= n ? n - 1 : q;
        b[y * W + x] = GRS[q];
      }
    }
    if (outline) for (let a = 0; a < 720; a++) { const c = Math.cos(a / 720 * TAU), s = Math.sin(a / 720 * TAU); g.p(Math.round(cx + c * (X + 1)), Math.round(cy + s * (Yh + 1)), outline); }
  }

  /* ------------------------------------------------------- the anvil cloud
     A dark tower with a flat, wide top; `hot` is the same cloud with a light
     on inside it. Its middle is x, its top edge the picture's row 0. */
  const ANVIL = ramp(PL[2], PL[2], PL[3], PL[4], LD[3], LD[4], LD[5], SK[3]);
  function bakeAnvil(w, h, seed, melt) {
    const R = rng(seed), puffs = [], S = w / 105 * 1.25, cx = w / 2, F = new Float32Array(512 * h);
    const base = Math.round(h * 0.8);                       // where the cloud ends; rain hangs under it
    tower(puffs, R, cx - w * 0.03, base - 6, w * 0.46, h * 0.64, S, 0.24); tower(puffs, R, cx - w * 0.24, base - 6, w * 0.36, h * 0.42, S * 0.9); tower(puffs, R, cx + w * 0.23, base - 6, w * 0.38, h * 0.36, S * 0.9);
    for (let i = 0; i < 9; i++) { const u = i / 4 - 1; puffs.push([cx + u * w * 0.37, base - (9 + 5 * (1 - u * u)) * S, (8 + R() * 3) * S, (1 - u * u) * 9, -0.06]); }      // no holes in its foot
    for (let i = 0; i < 22; i++) { const u = R() * 2 - 1; puffs.push([cx + u * w * 0.35, h * (0.27 - 0.05 * Math.abs(u) + 0.05 * R()), (5 + R() * 4) * S * (1 - 0.4 * Math.abs(u)), (1 - Math.abs(u)) * 14 + 2, -0.02 - u * 0.12]); }
    const d = new Uint8Array(w * h), H = new Uint8Array(w * h);
    d.set(heap(w, base, puffs, { fade: 7, dark: 0.26 }));
    for (let x = Math.round(w * 0.2); x < w * 0.84; x++) {
      const n = Math.round((h - base + 8) * (0.35 + 0.65 * hash(x, seed, 57)) * Math.min(1, Math.min(x - w * 0.14, w * 0.9 - x) / (w * 0.16)));
      if (hash(x, seed, 58) < 0.36) continue;
      for (let j = 0; j < n; j++) { const X = x - Math.round(j * 0.4), y = base - 8 + j; if (y < h && !d[y * w + X] && j % 5 !== x % 5 && (1 - j / n) * 1.6 > bay(x, y)) d[y * w + X] = (melt ? 4 : 2) + (hash(x, 2, 59) > 0.6 ? 1 : 0); }
    }
    /* the anvil: ice blown flat, bright on top, dark under its lip, combed out at both ends; the updraft bulges through it */
    for (let y = 0; y < h * 0.34; y++) {
      noiseRow(F, y * 512, 512, 16, y / 3 + seed, seed, 1.5); noiseRow(F, y * 512, 512, 64, y / 1.4 + seed, seed + 1, 0.9);
      for (let x = 0; x < w; x++) {
        const u = (x - cx) / (w / 2), a = Math.abs(u), n = F[y * 512 + x], top = h * (0.09 + 0.05 * a * a) - Math.max(0, 1 - Math.pow((u + 0.06) / 0.3, 2)) * h * 0.075 - (F[x % 512] + 1) * 0.8;
        const thick = h * 0.19 * Math.pow(1 - a, 0.6) + 3, v = y - top;
        if (v < 0 || v > thick + n * 1.8 || (1 - a) * 3 + n * 1.1 < bay(x, y)) continue;
        d[y * w + x] = 1 + clamp(Math.floor(6.7 - v / thick * 4.2 + n * 1.2 - u * 1.3 + bay(x, y) * 0.8), 1, 7);
      }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, dx = (x - cx) / (w * 0.4), dy = (y - h * 0.42) / (h * 0.46), k = 1 - Math.sqrt(dx * dx + dy * dy);
      if (d[i]) H[i] = clamp(d[i] + Math.max(0, Math.floor(k * 4.6 + bay(x, y))), 1, 8);
    }
    return { d, h: H, w, H: h, lut: Uint32Array.from([0].concat(Array.from(ANVIL))), rim: rim(d, w, h, 8, 0, h, true) };
  }
  /** a picture of steps, see-through where 0, its corner at (x0, y0) */
  function stamp(g, T, d, x0, y0) {
    const W = g.W, b = g.buf, L = T.lut;
    for (let y = Math.max(0, -y0); y < T.H && y + y0 < g.H; y++) for (let x = Math.max(0, -x0); x < T.w && x + x0 < W; x++) { const v = d[y * T.w + x]; if (v) b[(y + y0) * W + x + x0] = L[v]; }
  }
  /** a wrapped picture, moved off px, its row 0 on row y0 of the frame; lit: { x, y, r, k } a flash on it */
  function wrap(g, T, off, y0, lit) {
    const W = g.W, b = g.buf, d = T.d, L = T.lut;
    const from = Math.max(0, y0), to = Math.min(g.H, y0 + T.H), o = ((Math.round(-off) % TW) + TW) % TW;
    for (let y = from; y < to; y++) {
      const r = (y - y0) * TW, row = y * W, dy = lit ? (y - lit.y) / lit.r : 2;
      if (dy > -1 && dy < 1) for (let x = 0; x < W; x++) {
        const v = d[r + ((x + o) & 511)];
        if (v) { const dx = (x - lit.x) / lit.r, k = (1 - dx * dx - dy * dy) * 2.1 * lit.k - bay(x, y); b[row + x] = (k > 1 ? T.hotter : k > 0 ? T.hot : L)[v]; }
      } else for (let x = 0; x < W; x++) { const v = d[r + ((x + o) & 511)]; if (v) b[row + x] = L[v]; }
    }
  }
  /** part of a band's edge, in cream */
  function glow(g, T, list, off, y0, cx, half, way) {
    const c = col(P.cream), o = Math.round(off);
    for (let i = 0; i < list.length; i += 2) {
      let x = (((list[i] + o - cx) % TW) + TW) % TW; if (x > TW / 2) x -= TW;
      const k = 1 - Math.abs(x) / half;
      if (k <= 0 || k * 3 <= bay(x + cx, list[i + 1])) continue;
      g.p(x + cx, y0 + list[i + 1], c); g.p(x + cx, y0 + list[i + 1] + way, c); g.p(x + cx, y0 + list[i + 1] + way * 2, INK);
    }
  }

  /* --------------------------------------------------------------- the sky */
  const SKY = ramp(LN[0], LN[1], LN[3], LD[0], LD[1], LD[2], LD[3], LD[4], LD[5], LD[6]);
  /** over the cloud tops: from black to a rose haze; row H is where the clouds start */
  function bakeSky(W, H) {
    const s = new V6.Surface(W, H), R = rng(41);
    for (let y = 0; y < H; y++) {
      const u = Math.pow(clamp(1 - (H - y) / 118, 0, 1), 1.25) * 9.2;
      for (let x = 0; x < W; x++) s.buf[y * W + x] = SKY[clamp(Math.floor(u + (A.noise(x / 40, y / 5, 999, 8) - 0.5) * u * 0.22 + bay(x, y)), 0, 9)];
    }
    for (let i = 0; i < W * H / 240; i++) { const x = Math.floor(R() * W), y = Math.floor(R() * H), k = R(); if (H - y > 52 + k * 40) s.p(x, y, k < 0.6 ? PL[3] : k < 0.88 ? SL[5] : PL[6]); }
    return s;
  }

  const DEEP = ramp(PL[0], INK, P.flameDeep, RED[0], FL[0]);
  /** under the last band: nothing to stand on, only a dull red glow a long way down */
  function bakeDeep(W, H) {
    const s = new V6.Surface(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = A.noise(x / 46, y / 13, 999, 31) * 0.65 + A.noise(x / 17, y / 5, 999, 32) * 0.35;
      s.buf[y * W + x] = DEEP[clamp(Math.floor((n - 0.42) * 7 + Math.min(1.5, y / 70) + bay(x, y) * 0.9), 0, 4)];
    }
    return s;
  }

  /* ----------------------------------------------------------- the balloon */
  const WHITE = ramp(SL[4], SL[5], SL[6], SL[7], SL[8], SL[9], P.white), ROSSO = ramp(RED[0], RED[1], RED[2], RED[2], RED[3], RED[3], RED[4]);
  const WARM = [ramp(FL[3], FL[4], FL[5]), ramp(FL[1], FL[2], FL[3])];
  const GORES = 14;
  /** the envelope for a half-width of R: a ball that narrows to its mouth. Per pixel its angle round, its light, its height */
  function bakeEnvelope(R) {
    const H = Math.round(R * 2.24), w = R * 2 + 1, half = [], px = [], edge = [], on = new Uint8Array((w + 2) * (H + 2));
    for (let y = 0; y < H; y++) { const c = y + 0.5; half.push(c < R * 1.6 ? Math.sqrt(Math.max(0, R * R - (c - R) * (c - R))) : Math.max(R * 0.24, R * 0.8 - (c - R * 1.6) * 0.87)); }
    for (let y = 0; y < H; y++) {
      const h = half[y], slope = ((half[y + 1] || h) - (half[y - 1] || h - 2)) / 2, q = 1 / Math.sqrt(1 + slope * slope);
      for (let x = -Math.round(h); x <= Math.round(h); x++) {
        const u = clamp(x / (h + 0.4), -1, 1), nx = u * q, ny = -slope * q, nz = Math.sqrt(1 - u * u) * q;
        px.push(x, y, Math.asin(u) / TAU * GORES + 40, 3.1 + (nx * -0.5 + ny * -0.56 + nz * 0.5) * 3.7, y / H, Math.abs(u));
        on[(y + 1) * (w + 2) + x + R + 1] = 1;
      }
    }
    for (let y = 0; y < H + 2; y++) for (let x = 0; x < w + 2; x++) { const i = y * (w + 2) + x; if (!on[i] && ((x && on[i - 1]) || on[i + 1] || (y && on[i - w - 2]) || on[i + w + 2])) edge.push(x - R - 1, y - 1); }
    return { R, H, mouth: Math.round(half[H - 1]), px: Float32Array.from(px), edge: Int16Array.from(edge) };
  }
  const BASKET = (function () {
    const s = V6.make(30, 14, q => {
      for (let y = 3; y < 13; y++) for (let x = 1 + (y > 10 ? 1 : 0); x < 29 - (y > 10 ? 1 : 0); x++) {
        const over = ((x >> 1) + (y >> 1)) & 1, k = (x < 7 ? 3 : x < 19 ? 2 : 1) + over;
        q.p(x, y, [WD[2], WD[3], WD[4], SK[1], SK[2]][k]);
      }
      q.r(0, 0, 30, 3, RED[2]); q.hl(1, 0, 20, RED[4]); q.hl(0, 2, 30, RED[1]); q.r(24, 0, 6, 2, RED[1]);      // the padded rim
      q.vl(9, 3, 10, WD[2]); q.vl(20, 3, 10, WD[1]); q.hl(3, 13, 24, WD[1]);
    });
    return V6.outlined(s, INK);
  })();
  const BAG = V6.sprite(['.x.', 'yYx', 'yYy', 'yYy', 'xyx'], { x: WD[2], y: WD[4], Y: SK[2] }, { outline: INK, ax: 1, ay: 0 });
  /* his goalie stick came too: standing in the corner of the basket, blade up */
  const STICK = V6.outlined(V6.make(11, 30, q => {
    q.r(1, 7, 2, 23, SL[8]); q.vl(2, 7, 23, SL[6]); q.r(1, 5, 2, 6, RED[2]); q.vl(1, 5, 6, RED[3]); q.r(1, 1, 3, 5, SL[9]); q.vl(3, 3, 3, SL[7]);
    q.hl(2, 0, 7, SL[9]); q.hl(3, 1, 7, SL[8]); q.hl(5, 0, 3, SL[5]); q.hl(5, 1, 4, SL[4]);
  }), INK);
  const PUFF = ramp(P.white, SK[3], LD[6]);

  /* what he does up there (leo.js's poses, from the waist up is what shows) */
  const pose = (d, o) => Object.assign({ d }, o);
  V6.leo.defineAction('jup-pull', { loop: true, still: 0, frames: [pose(160, { an: [[-3, -3], [-5, -7]], af: [[2, 2], [4, 1]], h: [0, -1], es: [0, -1] }), pose(160, { an: [[-3, -2], [-5, -5]], af: [[2, 2], [4, 1]], h: [0, 0], es: [0, -1], fl: 'r1' })] });
  V6.leo.defineAction('jup-hold', { loop: true, still: 0, frames: [pose(140, { an: [[-3, 1], [-5, 4]], af: [[3, 1], [6, 4]], hn: 'open', hf: 'open', mouth: 'open', wide: 1 }), pose(140, { an: [[-3, 0], [-5, 4]], af: [[3, 0], [6, 4]], hn: 'open', hf: 'open', mouth: 'open', wide: 1, fl: 'r2' })] });
  V6.leo.defineAction('jup-zap', { loop: true, still: 0, frames: [pose(90, { an: [[-3, -1], [-6, -2]], af: [[3, -1], [6, -2]], hn: 'open', hf: 'open', mouth: 'open', wide: 1, b: [0, -1] }), pose(90, { an: [[-3, 0], [-6, 1]], af: [[3, 0], [6, 1]], hn: 'open', hf: 'open', mouth: 'open', wide: 1 })] });

  /** a flame up from (x, y), n rows tall */
  const FIRE = ramp(FL[5], FL[4], FL[3], FL[2], FL[1], FL[0]);
  function fire(g, x, y, n, t) {
    for (let j = 0; j < n; j++) {
      const u = j / n, half = 3.6 * (1 - u) * (0.75 + 0.4 * Math.sin(u * 8 - t * 26)) + 0.6 * (1 - u), sway = Math.round(Math.sin(u * 5 - t * 17) * u * 1.6);
      for (let i = -Math.ceil(half); i <= Math.ceil(half); i++) { const q = Math.abs(i) / Math.max(0.6, half); if (q <= 1.05) g.p(x + i + sway, y - j, FIRE[clamp(Math.floor(u * 3 + q * 2 + bay(x + i, y - j) - 0.3), 0, 5)]); }
    }
  }

  /** the balloon, its basket's floor at (x, y).
      o: t, phase (how far it has turned), lean, swing (px), burn, vent 0..1,
         wind -1..1, him, inside (draw him between the basket's back and front),
         spark (his hair stands up) */
  const RIG = 54;                                           // from the basket's floor up to the mouth
  function balloon(g, E, x, y, o) {
    const mouth = y - RIG, top = mouth - E.H, bx = x + Math.round(o.swing), t = o.t, b = g.buf, W = g.W, H = g.H;
    const cap = Math.round(o.lean), flap = Math.round(3 * o.vent);
    /* a streamer at the crown shows the wind */
    const px = x + cap, dir = o.wind < 0 ? -1 : 1, len = Math.round(6 + 9 * Math.abs(o.wind));
    g.vl(px, top - 7, 7, INK);
    for (let i = 0; i < len; i++) { const q = Math.round(top - 6 + Math.sin(i * 0.62 - t * 8) * (0.4 + i * 0.13)); g.vl(px + dir * (i + 1), q - 1, i > len - 3 ? 3 : 4, INK); g.vl(px + dir * (i + 1), q, i > len - 4 ? 1 : 2, i % 5 < 2 ? RED[3] : i > len - 4 ? SL[9] : RED[2]); }
    /* the envelope */
    for (let i = 0; i < E.edge.length; i += 2) { const q = E.edge[i + 1]; g.p(x + E.edge[i] + Math.round(cap * (1 - q / E.H)), top + q, INK); }
    const glowing = o.burn > 0.02 ? 0.35 + 0.65 * o.burn * (0.86 + 0.14 * Math.sin(t * 31)) : 0, D = E.px;
    for (let i = 0; i < D.length; i += 6) {
      const Y = top + D[i + 1], X = x + D[i] + Math.round(cap * (1 - D[i + 4]));
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const a = D[i + 2] + o.phase, k = Math.floor(a), f = a - k, white = k & 1, n = bay(X, Y);
      let c;
      const w = glowing ? (D[i + 4] - 0.95 + glowing * 0.62) * 3.4 - D[i + 5] * 0.9 : -1;
      if (w + n * 0.8 > 0.5) c = WARM[white ? 0 : 1][w + n > 1.7 ? 2 : w + n > 1 ? 1 : 0];
      else { let q = Math.floor(D[i + 3] + n * 0.7 - (f < 0.07 ? 1 : 0)); q = q < 0 ? 0 : q > 6 ? 6 : q; c = white ? WHITE[q] : ROSSO[q]; }
      if (D[i + 4] < 0.045 || (D[i + 4] > 0.93 && !(w > 0))) c = ROSSO[clamp(Math.floor(D[i + 3]), 0, 6)];
      b[Y * W + X] = c;
    }
    if (flap > 0) { g.ell(px, top + 3 + flap, 5 + flap, flap, RED[0]); g.ell(px, top + 3 + flap, 3 + flap, Math.max(0, flap - 1), INK); }
    for (let i = 0; o.vent > 0.05 && i < 7; i++) { const u = (t * 0.9 + i / 7) % 1, q = Math.round(4 - 3 * u); g.ell(px + Math.round(o.wind * u * u * 26 + Math.sin(i * 5) * 5), Math.round(top + 2 - u * 24), q, q, PUFF[i % 3], (1 - u) * 1.1 * o.vent); }
    /* lines, burner, cord */
    const rim = y - 11, hang = (x0, x1, c) => g.line(x0, mouth, x1, rim, c);
    hang(x - E.mouth + 2, bx - 9, PL[2]); hang(x + E.mouth - 2, bx + 9, PL[2]);
    g.r(x - 4, mouth + 8, 9, 3, INK); g.r(x - 3, mouth + 8, 7, 2, SL[6]); g.hl(x - 3, mouth + 8, 4, SL[8]); g.p(x, mouth + 7, SL[7]);
    g.line(x - 4, mouth + 9, x - E.mouth, mouth, SL[4]); g.line(x + 4, mouth + 9, x + E.mouth, mouth, SL[4]);
    const f = Math.round(o.burn > 0.02 ? 7 + 9 * o.burn : 2);
    fire(g, x, mouth + 6, f, t);
    /* the basket, and him in it */
    g.r(bx - 13, rim - 2, 27, 5, INK); g.r(bx - 12, rim - 1, 25, 4, WD[1]);
    g.blit(STICK, bx + 9, y - 38);
    if (o.inside && o.him) {
      o.him.free(bx - 1, y - 1);
      o.him.draw(g, { outline: o.lit ? P.cream : undefined });
      if (o.spark) hair(g, o.him, t);
      const pull = o.him.L.action === 'jup-pull';
      g.line(x - 3, mouth + 10, pull ? bx - 10 : bx - 8, pull ? y - 27 : mouth + 19, PL[4]); g.p(pull ? bx - 10 : bx - 8, pull ? y - 26 : mouth + 20, RED[3]);
    }
    hang(x - E.mouth, bx - 13, PL[1]); hang(x + E.mouth, bx + 13, PL[1]);
    g.blit(BASKET, bx - 16, rim - 1);
    g.spr(BAG, bx - 15, rim + 3); g.spr(BAG, bx + 15, rim + 4);
  }
  /** his hair on end, as far as the glass lets it, and a few sparks */
  function hair(g, him, t) {
    const h = him.head(), c = V6.leo.colours().hair, j = Math.floor(t * 14);
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * (0.94 + i / 12 * 1.12), n = (i + j) & 1 ? 11 : 10;
      for (let r = 6; r < n; r++) g.p(Math.round(h.x + Math.cos(a) * r), Math.round(h.y + 8 + Math.sin(a) * r), c[r > 8 ? 2 : 1]);
    }
    for (let i = 0; i < 3; i++) { const a = hash(i, j, 61) * TAU; g.p(Math.round(h.x + Math.cos(a) * 13), Math.round(h.y + 8 + Math.sin(a) * 13), i ? MU[3] : P.white); }
  }
  /** a picture turned and sized, its point (ax, ay) on (cx, cy) */
  function turned(g, s, ax, ay, cx, cy, ang, k) {
    const c = Math.cos(ang) / k, q = Math.sin(ang) / k, R = Math.ceil(Math.hypot(Math.max(ax, s.W - ax), Math.max(ay, s.H - ay)) * k), W = g.W, b = g.buf;
    cx = Math.round(cx); cy = Math.round(cy);
    for (let y = Math.max(0, cy - R); y < Math.min(g.H, cy + R); y++) for (let x = Math.max(0, cx - R); x < Math.min(W, cx + R); x++) {
      const dx = x - cx, dy = y - cy, u = Math.floor(ax + dx * c + dy * q + 0.5), v = Math.floor(ay - dx * q + dy * c + 0.5);
      if (u >= 0 && v >= 0 && u < s.W && v < s.H) { const p = s.buf[v * s.W + u]; if (p) b[y * W + x] = p; }
    }
  }

  /* a step lighter, for a wisp in front of a cloud */
  const LIFT = (function () { const m = new Map(); for (const R of RAMP.concat(HEAP, [GRS])) for (let i = 0; i < R.length - 1; i++) if (!m.has(R[i])) m.set(R[i], R[i + 1]); return m; })();
  /* a step darker, for what flies down there with him */
  const DIM = (function () {
    const m = new Map(), add = R => { for (let i = 1; i < R.length; i++) m.set(col(R[i]), col(R[i - 1])); };
    [SL, PL, WD, RED].forEach(add); m.set(col(SK[1]), col(SK[0])); m.set(col(SK[3]), col(SK[2]));
    return m;
  })();

  /* ============================================================== the place */
  N.place('jupiter', { up: 'solar', bed: 'amb.jupiter', create(api) {
    const him = api.astronaut({ quiet: true, shadow: null });
    const C = N.craft(api, { kind: 'ship', him, board: done => { st.board = done; } });
    const K = { ride: 6.2, hop: 1, zap: 1.7, body: 13, heap: 23 };
    C.bob = () => Math.sin(st.clock * 0.9 + 1) * 2;
    let lo = null, BH = 0, T = [], M = [], sky = null, deep = null, env = null, spot = null, anvils = [], o = null;
    let rig = null, air = null;                             // offscreen: the balloon for the ride, and what flies in the dark
    const st = { b: 1, y: 0, vy: 0, wind: -1, cam: 0, cx: 0, sy: 0, x: 0, phase: 0, lean: 0, swing: 0, sv: 0, burn: 0, vent: 0, clock: 0,
      in: false, hop: null, board: null, ride: null, zap: null, want: 0, still: null, rattle: 0, gx: 0, back: false };

    const S = {
      storm: api.spot('storm', { on: () => ride() }),
      up: api.spot('up', { on: () => rise(-1) }),
      down: api.spot('down', { side: 'bottom', on: () => rise(1) }),
      cloud: api.spot('cloud', { on: () => strike() }),
      me: api.spot('me', { side: 'right', on: () => { if (V6.motion) him.act('wave'); else { calm(); st.still = 'wave'; } } })
    };

    const on = Sp => Sp.on && !Sp.el.hidden;                // hidden under the pointer, a spot is never told it was left

    /* --------------------------------------------------------------- layout */
    function layout(l) {
      lo = l;
      S.me.side(l.tall ? 'bottom' : 'right');                  // on a phone the ship stands beside him
      const { W, H, top, bot, tall } = l, R = Math.round(clamp(Math.min((bot - top) * 0.17, W * 0.17), 17, tall ? 32 : 36));
      const e0 = top + (tall ? 92 : H < 130 ? 6 : 26), e1 = bot - (tall ? 100 : H < 130 ? 8 : 26);
      const h = Math.round(clamp(e1 - e0, 64, 190) / 4) * 4;
      if (h !== BH) { st.y = st.y / (BH || h) * h; st.sy = st.y; BH = h; T = []; M = []; anvils = []; }
      if (!env || env.R !== R) env = bakeEnvelope(R);
      if (!sky || sky.W !== W) { sky = bakeSky(W, 240); deep = bakeDeep(W, 200); }
      o = { mid: Math.round((e0 + e1) / 2), W, H };
      o.up = o.mid - BH / 2; o.down = o.mid + BH / 2;
      o.foot = Math.round(Math.min(bot - 14, o.mid + (RIG + env.H) / 2 + 4));      // the basket's floor
      o.x = Math.round(tall ? W * 0.62 : W * 0.41);
      C.x = tall ? Math.round(W * 0.17) : o.x - R - 32;
      const rx = tall ? W * 0.36 : Math.min(W * 0.25, 92), ry = Math.min(rx * 0.66, BH * 0.42);
      o.storm = { x: Math.round(tall ? W * 0.4 : W - rx * 0.86), y: 1.5 * BH + ry * (tall ? 0.62 : -0.86), rx, ry };
      spot = bakeStorm(Math.round(rx * 1.4), Math.round(ry * 1.4));
      const aw = Math.round(clamp(W * (tall ? 0.42 : 0.31), 60, 116)), ah = Math.round(aw * 0.74);
      if (!anvils.length || anvils[0].w !== aw) anvils = [
        Object.assign(bakeAnvil(aw, ah, 17, true), { x: Math.round(tall ? W * 0.74 : W * 0.84), y: 1.5 * BH + (tall ? BH * 0.24 : -26) }),
        Object.assign(bakeAnvil(aw, ah, 23), { x: Math.round(tall ? W * 0.3 : W * 0.76), y: 3 * BH - ah * 0.5 })
      ];
      rig = new V6.Surface(R * 2 + 60, RIG + env.H + 30); air = new V6.Surface(W, H);
    }
    /** the two pictures of a band, made when it first comes near */
    const band = b => T[b] || (T[b] = bakeBand(b, BH)), towers = b => M[b] || (M[b] = bakeHeaps(b, BH));

    /* ----------------------------------------------------------- what he does */
    const flying = () => st.in && !st.hop && !st.ride && !st.board;
    function calm() { st.still = null; }
    function rise(d) {
      const b = clamp(st.b + d, 0, 4);
      calm();
      if (!flying()) { if (st.ride || st.hop) st.want = d; return; }
      if (b === st.b) return;
      st.b = b;
      if (!V6.motion) { settle(); return; }
      api.play('jupiter.burner', d < 0 ? undefined : { rate: 0.55, gain: 0.6 });
    }
    function ride() {
      if (!V6.motion) { st.still = st.still === 'ride' ? null : 'ride'; api.play('jupiter.swirl'); return; }
      if (!flying()) return;
      st.ride = { t: 0, fast: 1, keys: document.activeElement === S.storm.el && S.storm.el.matches(':focus-visible') };
      api.play('jupiter.swirl');
    }
    const near = () => { let best = null, bd = 1e9; for (const a of anvils) { const d = Math.abs(sy(a.y + a.H * 0.4) - o.mid); if (d < bd) { bd = d; best = a; } } return best; };
    function strike() {
      calm();
      if (st.zap && st.zap.t < 0.95) return;                // never more than two flashes a second
      st.zap = { t: 0, a: near(), seed: Math.floor(st.clock * 10) + 1 };
      if (!V6.motion) st.still = 'zap';
      api.play('jupiter.thunder');
    }
    /** everything where it comes to rest (motion off, a new start) */
    function settle() {
      Object.assign(st, { y: st.b * BH, sy: st.b * BH, vy: 0, wind: WIND[st.b], cx: WIND[st.b] * 24, x: WIND[st.b] * 6, lean: WIND[st.b] * 3, swing: 0, sv: 0, burn: 0, vent: 0, rattle: 0 });
      if (st.ride) st.ride = null;
      if (st.hop) { const h = st.hop; st.hop = null; land(h.out); }
    }
    function land(out) {
      if (out) { st.in = false; const d = st.board; st.board = null; if (d) d(); }
      else { st.in = true; st.sv += 26; him.act('idle'); him.facing = 1; }
    }

    function step(dt) {
      st.clock += dt;
      const go = st.b * BH - st.y, was = Math.round(st.y / BH);
      st.vy = approach(st.vy, clamp(go * 1.8, -66, 66), 2.3, dt);
      st.y += st.vy * dt;
      if (Math.abs(go) < 0.5 && Math.abs(st.vy) < 1) { st.y = st.b * BH; st.vy = 0; }
      const at = Math.round(st.y / BH), w = WIND[clamp(at, 0, 4)];
      if (at !== was) { st.sv += w * 74; st.rattle = 0.6; api.play('jupiter.swirl', { gain: 0.3, rate: 1.7 }); }      // the shear
      st.wind = approach(st.wind, w, 1.5, dt);
      st.cx = approach(st.cx, w * 24, 0.8, dt);
      st.x = approach(st.x, w * 6 + Math.sin(st.clock * 0.37) * 3, 1, dt);
      st.lean = approach(st.lean, st.wind * 4 + Math.sin(st.clock * 0.9) * 1.2, 1.8, dt);
      st.sv += (-st.swing * 11 - st.sv * 0.9 + Math.sin(st.clock * 1.3) * 5) * dt; st.swing = clamp(st.swing + st.sv * dt, -11, 11);
      if (st.rattle > 0) st.rattle -= dt;
      const up = go < -6, down = go > 6, idle = st.clock % 9 > 8.2 && flying() && !up && !down;      // a short pull now and then keeps it up
      st.burn = approach(st.burn, up ? 1 : idle ? 0.7 : on(S.up) ? 0.3 : 0, 9, dt); st.vent = approach(st.vent, down ? 1 : on(S.down) ? 0.34 : 0, 6, dt);
      st.phase += dt * (0.1 + 0.02 * st.sv * st.wind);
      st.sy = approach(st.sy, st.y, 2.3, dt);
      if (st.zap) { st.zap.t += dt; if (st.zap.t > K.zap) st.zap = null; }
      if (st.ride) { st.ride.t += dt * st.ride.fast; if (st.board) st.ride.fast = 2.6; if (st.ride.t >= K.ride) { st.back = st.ride.keys; st.ride = null; st.sv = -70; } }
      if (st.board && !st.ride && !st.hop && st.in) st.hop = { t: 0, out: true };
      if (st.hop) { st.hop.t += dt / K.hop; if (st.hop.t >= 1) { const h = st.hop; st.hop = null; land(h.out); } }
      if (st.want && flying()) { const d = st.want; st.want = 0; rise(d); }
      if (st.in && !st.hop) {
        const a = st.ride ? 'jup-hold' : st.zap && st.zap.t < 1.3 ? 'jup-zap' : up || idle ? 'jup-pull' : 'idle';
        if (him.L.action !== a && !(a === 'idle' && him.L.action === 'turn') && !((a === 'idle' || a === 'jup-pull') && him.L.action === 'wave')) him.act(a);
      }
    }

    /* ----------------------------------------------------------------- frame */
    const sy = y => Math.round(y - st.cam) + o.mid;
    function frame(g, t, dt) {
      const m = V6.motion;
      if (m) { st.still = null; step(dt); }
      else { if (st.ride || st.hop || st.y !== st.b * BH) settle(); if (st.zap && st.still !== 'zap') st.zap = null; { const a = st.still === 'wave' ? 'wave' : 'idle'; if (him.L.action !== a && st.in) him.act(a); } }
      him.update(dt, t);
      const R = m ? st.ride && st.ride.t : st.still === 'ride' ? 2.35 : null, q = R === null || R === false ? null : swirl(R);
      const pan = q ? q.pan : 0;
      st.cam = st.y + (m ? Math.sin(st.clock * 0.6) * 2 : 0);
      const flash = st.zap ? spark(m ? st.zap.t : 0.05) : 0, a = st.zap && st.zap.a;
      const lit = flash > 0 ? { x: a.x + pan, y: sy(a.y + a.H * 0.4), r: 92, k: flash } : null;

      /* the sky, the Sun and two moons over the cloud tops */
      const h0 = sy(0) + 6;
      if (h0 > 0) heavens(g, h0, t);
      const low = sy(4.5 * BH) - OV;
      for (let y = Math.max(0, low); y < g.H; y++) { const k = Math.min(deep.H - 1, y - low) * g.W; g.buf.set(deep.buf.subarray(k, k + g.W), y * g.W); }
      /* the bands, and what stands in them */
      const off = (b, k) => (WIND[b] * k * st.clock + st.cx * k / K.heap + b * 97 + pan) % TW;
      for (const b of ORDER) {
        const y0 = sy(b * BH - BH / 2) - OV;
        if (y0 >= g.H || y0 + BH + 2 * OV <= 0) continue;
        wrap(g, band(b), off(b, K.body), y0, lit);
        if (b === 4) faraway(g, y0 + OV);
        if (b === 3) anvil(g, anvils[1], pan, flash && a === anvils[1] ? flash : 0, t);
        if (b === 2) {
          const s = o.storm, k = q ? q.k : 1; drawStorm(g, spot, s.x + pan, sy(s.y), k / 1.4, Math.round(st.clock * 17) & 255, on(S.storm) ? P.cream : null, lit);
          anvil(g, anvils[0], pan, flash && a === anvils[0] ? flash : 0, t);
        }
        const h = towers(b); wrap(g, h, off(b, K.heap), sy(b * BH + BH / 2) + (OVER[b][1] ? -11 : 5) - h.H, lit);
      }
      for (let b = 0, one = m; one && b < 5; b++) if (!T[b] || !M[b]) { band(b); towers(b); one = false; }      // the rest, one a frame
      if (on(S.up) && st.b > 0) edge(g, st.b - 1, off, 0);
      if (on(S.down) && st.b < 4) edge(g, st.b, off, beside());
      if (st.zap) bolt(g, a, pan, m ? st.zap.t : 0.05);
      gusts(g, m ? dt : 0);

      /* the ship, the balloon, him; a step darker further down */
      const dim = clamp((st.y / BH - 2.3) / 0.4, 0, 1) + clamp((st.y / BH - 3.3) / 0.4, 0, 1), s = dim > 0 ? air.clear() : g;
      const cx = C.x; C.x += pan; C.y = o.foot + 13 + Math.round(st.sy - st.y);
      const high = C.mode === 'lift' && C.lift > 50;      // far up it comes last: with its last frame the place is left, and the film starts from what is drawn by then
      if (!high) C.draw(s, t, dt);
      C.x = cx;
      const kick = st.rattle > 0 || (st.zap && m && st.zap.t < 0.6) ? Math.floor(t * 22) % 2 : 0;
      const bx = o.x + Math.round(st.x), by = o.foot + (m ? Math.round(Math.sin(st.clock * 0.8) * 2) : 0) + kick;
      const d = { t, phase: st.phase, lean: st.lean, swing: st.swing, burn: st.burn, vent: st.vent, wind: st.wind, him, inside: st.in, lit: on(S.me), spark: st.zap && st.zap.t < 1.3 };
      if (!q) {
        const hop = st.hop, u = hop ? (hop.out ? 1 - hop.t : hop.t) : 1;      // u: 0 at the ship, 1 in the basket
        if (hop) d.inside = false;
        const put = p => { const e = ease.inOutSine(u); him.free(lerp(C.x + 1, bx + st.swing - 1, e), lerp(C.y - 21, by - 1, e) - Math.sin(u * Math.PI) * 24); him.facing = hop.out ? -1 : 1; const v = u < 0.5 === !hop.out ? 'sp-rise' : 'sp-fall'; if (him.L.action !== v) him.act(v); him.draw(p); };
        if (hop && u > 0.72) { s.push(0, 0, [0, 0, g.W, by - 9]); put(s); s.pop(); balloon(s, env, bx, by, d); }
        else { balloon(s, env, bx, by, d); if (hop) put(s); }
      } else small(s, q, t);
      if (dim > 0) { const B = air.buf, G = g.buf, W = g.W; for (let i = 0; i < B.length; i++) { const c = B[i]; if (c) { const y = (i / W) | 0, k = dim - bay(i - y * W, y), e = k > 0 ? DIM.get(c) || c : c; G[i] = k > 1 ? DIM.get(e) || e : e; } } }
      seats(q, pan);
      if (high) C.draw(g, t, dt);
    }
    /** the ride round the storm at R s: where the balloon is, how big, how tilted; pan: how far the view has turned to it */
    function swirl(R) {
      const s = o.storm, into = ease.inOutSine(clamp(R / 1.5, 0, 1)), out = ease.inOutCubic(clamp((R - 4.7) / 1.5, 0, 1)), k = into * (1 - out);
      const pan = Math.round((o.W * (lo.tall ? 0.5 : 0.6) - s.x) * k), z = 1 + 0.36 * k;
      const e = clamp((R - 0.5) / 4.6, 0, 1), ang = Math.PI * 1.02 - TAU * (e + 0.09 * Math.sin(e * TAU)), near = Math.sin(ang);
      /* its middle runs inside the wall: small and high at the back, large and low in front, the basket always in the frame */
      const X = s.x + pan + Math.cos(ang) * Math.min(s.rx * z * 0.84, o.W / 2 - env.R - (lo.tall ? 14 : 0)), back = sy(s.y) - s.ry * z * 0.62, front = Math.min(sy(s.y) + s.ry * z * 0.5, lo.bot - (RIG + env.H) * 0.56);
      const hx = o.x + st.x, hy = o.foot - (RIG + env.H) / 2, fling = Math.sin(clamp((R - 5) / 1.2, 0, 1) * Math.PI) * -Math.min(26, o.W * 0.08), big = 0.76 + 0.34 * near;
      return { pan, k: z, x: lerp(hx, X, k) + fling, y: lerp(hy, lerp(back, front, (near + 1) / 2), k), size: lerp(1, big, k), ang: k * (0.42 * Math.cos(ang) + 0.16 * near) + fling * 0.012, a: ang };
    }
    /** the balloon on the ride: drawn upright aside, then turned and sized */
    function small(g, q, t) {
      const x = rig.W >> 1, y = rig.H - 8, h = Math.round((RIG + env.H) / 2);
      rig.clear();
      balloon(rig, env, x, y, { t, phase: st.phase + q.a * 0.6, lean: st.lean, swing: Math.sin(q.a) * 5, burn: 0, vent: 0, wind: Math.sin(q.a) < 0 ? 1 : -1, him, inside: st.in });
      turned(g, rig, x, y - h, q.x, q.y, q.ang, q.size);
      const L = him.L.drawn; if (L) { L.x += Math.round(q.x) - x; L.y += Math.round(q.y) - y + h; L.ax += Math.round(q.x) - x; L.ay += Math.round(q.y) - y + h; }
      him.free(q.x, q.y + h * q.size);
    }
    function edge(g, b, off, dx) { const own = b === 1 ? 2 : b, e = band(own); glow(g, e, own === b ? e.down : e.up, off(own, K.body), sy(own * BH - BH / 2) - OV, o.x + Math.round(st.x) + dx, 52, own === b ? 1 : -1); }
    /** the way down lies to the right of him on a wide stage, where its card does not cover his face */
    const beside = () => (lo.tall ? 0 : 24 + (reach() >> 1)), reach = () => Math.round(Math.min(96, o.W * 0.36));

    function heavens(g, h0, t) {
      const W = g.W, b = g.buf, H = sky.H;
      for (let y = 0; y < Math.min(g.H, h0 + 40); y++) b.set(sky.buf.subarray(clamp(H - h0 + y - 6, 0, H - 1) * W, (clamp(H - h0 + y - 6, 0, H - 1) + 1) * W), y * W);
      const y = k => h0 - Math.round(BH * k), wide = W + 90, ride = k => ((st.clock * k + 0) % wide), light = norm([-0.7, 0.3, 0.5]);
      A.sun(g, Math.round(W * 0.2), y(0.62), 4, t);
      ball(g, Math.round((W * 0.62 + ride(2.6)) % wide) - 30, y(0.72), 6, IO, 40 + st.clock * 3, { light });
      ball(g, Math.round((W * 0.84 + ride(1.5)) % wide) - 30, y(0.5), 4, EUROPA, 10, { light });
    }
    /** now and then a flash far below, too deep to hear */
    function faraway(g, y0) {
      const n = Math.floor(st.clock / 4.7), u = (st.clock / 4.7 - n) * 4.7;
      if (!V6.motion || u > 0.22) return;
      const x = Math.round((0.1 + 0.8 * hash(n, 1, 9)) * g.W), y = y0 + Math.round(BH * (0.55 + 0.4 * hash(n, 2, 9)));
      g.soft(x, y, 34, 11, MU[0], 1, 0.7 - u * 2); g.soft(x + 3, y, 15, 6, MU[1], 1, 0.8 - u * 3);
    }
    /** wisps of thin cloud: they stream the way his band blows */
    function gusts(g, dt) {
      const W = g.W, wide = W + 160, k0 = Math.abs(st.wind);
      st.gx += st.wind * 150 * dt;
      for (let i = 0; i < 7; i++) {
        const y = lo.top + 12 + Math.round(hash(i, 3, 77) * (lo.bot - lo.top - 20)), n = Math.round((34 + hash(i, 4, 77) * 44) * k0), k = 0.7 + hash(i, 5, 77) * 0.8;
        const x = Math.round((((hash(i, 6, 77) * wide + st.gx * k) % wide) + wide) % wide) - 80;
        for (let j = 0; j < n; j++) for (let r = 0; r < 3; r++) {
          const X = x + j, Y = y + r - Math.round(Math.sin(j * 0.09 + i) * 1.2), e = Math.min(j, n - j) / n * 2.4 - (r === 1 ? 0 : 0.42);
          if (X < 0 || X >= W || Y < 0 || Y >= g.H || e <= bay(X, Y)) continue;
          const q = Y * W + X, c = LIFT.get(g.buf[q]); if (c) g.buf[q] = c;
        }
      }
    }
    /** how bright the strike is, 0..1: once, then once more, fainter */
    const spark = u => (u < 0.1 ? 1 : u < 0.26 ? 0.55 : u > 0.52 && u < 0.6 ? 0.7 : u >= 0.6 && u < 0.78 ? 0.3 : 0);
    const BOLT = ramp(MU[2], MU[3], P.white);
    function anvil(g, a, pan, k, t) {
      const x = a.x + pan - (a.w >> 1), y = sy(a.y), slow = V6.motion ? (st.clock + a.w * (a === anvils[0] ? 0 : 0.03)) % 5.2 : 9;
      if (y >= g.H || y + a.H < 0) return;
      const flare = k > 0.5 || (on(S.cloud) && near() === a && V6.motion && st.clock % 1.3 < 0.14) || (slow > 3 && slow < 3.12);      // it flickers by itself
      stamp(g, a, flare ? a.h : a.d, x, y);
      if (on(S.cloud) && near() === a) { const L = a.rim, c = col(P.cream); for (let i = 0; i < L.length; i += 2) if (L[i + 1] < a.H * 0.9) g.p(x + L[i], y + L[i + 1], c); }
    }
    /** a forked line of light, from the clouds above down into the anvil */
    function bolt(g, a, pan, u) {
      if (!(u < 0.16 || (u > 0.52 && u < 0.6))) return;
      const R = rng(st.zap.seed * 7 + (u > 0.5 ? 3 : 0)), x1 = a.x + pan, y1 = sy(a.y) + Math.round(a.H * 0.3), x0 = x1 + Math.round((R() - 0.7) * 90), y0 = Math.max(lo.top - 6, Math.min(y1 - 60, sy(a === anvils[0] ? BH / 2 : 2.5 * BH) - 4));
      const fork = (x, y, X, Y, n, w) => {
        for (let i = 0; i < n; i++) {
          const k = (i + 1) / n, nx = Math.round(lerp(x, X, 1 / (n - i)) + (i < n - 1 ? (R() - 0.5) * 15 : 0)), ny = Math.round(lerp(y, Y, 1 / (n - i)));
          if (w) { g.line(x - 1, y, nx - 1, ny, BOLT[0]); g.line(x + 1, y, nx + 1, ny, BOLT[1]); }
          g.line(x, y, nx, ny, w ? BOLT[2] : BOLT[1]);
          if (w && R() < 0.42) fork(nx, ny, nx + (R() - 0.5) * 60, ny + 14 + R() * 16, 3, 0);
          x = nx; y = ny; if (k >= 1) break;
        }
      };
      fork(x0, y0, x1, y1, 8, 1);
    }

    /* ----------------------------------------------------------------- spots */
    function seats(q, pan) {
      const free = !q || !V6.motion, w = reach(), x = o.x + Math.round(st.x) + pan, put = (S, x0, y0, x1, y1, show) => {
        x0 = Math.max(2, x0); x1 = Math.min(o.W - 2, x1); y0 = Math.max(lo.top - 4, y0); y1 = Math.min(o.H - 2, y1);
        const ok = show && x1 - x0 >= 14 && y1 - y0 >= 10;
        S.seat((x0 + x1) / 2, (y0 + y1) / 2, Math.max(10, x1 - x0), Math.max(10, y1 - y0), ok);
      };
      const u = sy(st.b * BH - BH / 2), d = sy(st.b * BH + BH / 2);
      const x0 = Math.max(C.x + pan + 22, x - w / 2);              // clear of the ship
      /* at the top and at the bottom one of the two goes: the keyboard moves on to the other */
      const doc = document.activeElement, gone = st.b === 0 ? S.up : st.b === 4 ? S.down : null, hand = gone && doc === gone.el && doc.matches(':focus-visible');
      put(S.up, x0, u - 11, x + w / 2, u + 7, free && st.b > 0);
      put(S.down, Math.max(x0, x + beside() - w / 2), d - 7, x + beside() + w / 2, d + 13, free && st.b < 4);
      if (hand) (gone === S.up ? S.down : S.up).el.focus();
      const s = o.storm, Y = sy(s.y);
      put(S.storm, s.x + pan - s.rx * 0.86, Y - s.ry * 0.86, s.x + pan + s.rx * 0.86, Y + s.ry * 0.86, free && Y > 0 && Y < o.H);      // its card would hide the ride
      const me = him.L.drawn;                                       // his upper half: the basket has the rest
      if (me) S.me.seat(me.x + me.w / 2, me.y + me.h * 0.3, 24, 24, free && st.in && !st.hop && !C.aboard); else S.me.seat(0, 0, 1, 1, false);
      if (free && st.back) { st.back = false; S.storm.el.focus(); }
      const a = near(), ay = sy(a.y);
      put(S.cloud, a.x + pan - a.w * 0.44, ay + 2, a.x + pan + a.w * 0.44, ay + a.H * 0.8, free && ay < o.H - 12 && ay + a.H * 0.6 > lo.top);
    }

    function pointer(p) {
      if (p.type === 'move') him.L.lookAt(p.x, p.y); else if (p.type === 'leave') him.L.lookAt(null);
      if (p.type !== 'down' || p.ui) return;
      if (!V6.motion && st.still) { calm(); return; }
      if (p.y < sy(st.b * BH - BH / 2) - 4) rise(-1); else if (p.y > sy(st.b * BH + BH / 2) + 4) rise(1);
    }
    function key(ev) {
      const d = ev.key === 'ArrowUp' ? -1 : ev.key === 'ArrowDown' ? 1 : 0;
      if (d) rise(d);
      return !!d;
    }
    return {
      layout, frame, pointer, key,
      enter() {
        Object.assign(st, { b: 1, in: false, hop: null, board: null, ride: null, zap: null, want: 0, still: null, clock: 0, phase: 0 });
        settle(); C.reset();
        him.free(C.x, o.foot - 8); him.act('idle');
        C.arrive(o.x, () => { if (V6.motion) st.hop = { t: 0, out: false }; else st.in = true; });
      },
      /* Escape: he steps over to the ship first, or the film would find him in the basket and in the ship; a second one goes at once */
      esc() { if (!V6.motion || C.aboard || C.mode !== 'stand') return false; C.leave(); return true; },
      leave() { C.reset(); him.L.lookAt(null); Object.assign(st, { hop: null, board: null, ride: null, zap: null, back: false }); },
      /** the picture with nobody in the basket or in the air (space-travel.js) */
      empty(g, t) { const was = { in: st.in, hop: st.hop }; st.in = false; st.hop = null; frame(g, t, 0); Object.assign(st, was); },
      rect: () => ({ x: C.x - 19, y: C.y - 66, w: 38, h: 66 })
    };
  } });

  /* its two near moons: Io, cream with rust spots, and Europa, white and cracked */
  const IO = A.paint(48, 24, [ramp(PL[2], SK[0], SK[2], SK[3]), ramp(PL[1], WD[2], SK[1], LD[4])], (x, y) => (A.noise(x / 3, y / 3, 16, 95) > 0.66 ? 1 : 0));
  const EUROPA = A.paint(48, 24, [ramp(PL[2], PL[4], SL[8], P.white), ramp(PL[2], PL[3], PL[5], PL[6])], (x, y) => (Math.abs(A.noise(x / 6, y / 4, 8, 96) - 0.5) < 0.05 ? 1 : 0));
})();
