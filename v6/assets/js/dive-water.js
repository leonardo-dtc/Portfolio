'use strict';
/* v6 · dive-water.js: the water, from the underside of the ice to the floor of
   the trench (round eight). It paints everything that stands still or drifts by
   itself: the light, the ice, the walls, what lies on their ledges, the snow. The
   place that uses it, the submarine and the camera are dive-scene.js's.

   One column of rows (dive.js: y(m), m(row)); row 0 is the underside of the ice,
   y(FLOOR) the floor, x = 0 the middle of the frame. A frame, in this order:

     const w = V6.dive.water
     w.draw(g, v)     the background and what lies on the ledges, for a camera
                        v = { top     the world row at the frame's top (whole)
                              W, H, t, dt, vy (rows a second, for the snow's streaks)
                              lamp    { x, y (frame px), r (its reach), a (radians, 0 right,
                                        down is positive), w (half its width), on 0..1 },
                              lights  [{ x, y, r, k }], this frame's own (see lit) }
       ... now draw things (animals) in their true colours, straight on g ...
     w.dark(g, v)     whatever was drawn since draw() loses its light to the depth: the
                      reds go first, then all but blue, then it is a dim shape; where
                      the lamp or a light in v.lights falls it keeps its colours
       ... now draw what shines by itself ...
     w.front(g, v)    the snow near the glass

     w.light(row)     how much of the day is left, 1..0         w.level(row)  0 (black) .. 9.4
     w.glow(g, x, y, r, hue, k)   a halo and a spark at its middle, k 0..1; hue: 'blue' (most of
                      them), 'green', 'rose', 'violet'. After dark(), never before it
     w.lit(v, x, y, r, k)   the dark opens here in this frame's dark() (call it before)
     w.face(side, row, W)   px between the middle of the frame and the wall at that row
                      (side -1 left, 1 right): the free water on that side; W / 2 or more: no wall
     w.stand(name, W) -> { x, y, w, side }   something to stand on: the middle of a ledge's
                      top, in world px, and how wide it is. STANDS lists them with their meters:
                      kelp, shelf (his lost pucks, a drowned spruce), coral, seep, vent, whale,
                      sillL, sillR, plainL, plainR, step1, step3, step2 (bare terraces in the
                      trench), floor
     w.warm(ms)       paint some of the walls ahead of time     w.HOLE  { w } its width

   V6.dive.animal(id, def) is here too, for the files that come before the scene;
   what def is: dive-scene.js, "An animal".

   How it is painted. The water's colour is a number, 0 to 9.4, along one ladder
   of blues (LADDER), a function of the row alone, dithered with the world and not
   with the frame, so nothing crawls when the camera moves. Shafts and the lamp add
   to the number. Behind are two layers of shapes, seen at .35 and .6 of the
   camera's way (their rows are world rows times that), and the near walls at 1; all
   three are baked row by row, as classes, the first time a row is seen, and
   coloured by the light when they are drawn. Colours: palette.js only. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.dive || !V6.Surface) return;
  const N = V6.dive, { col, clamp, lerp, hash, rng } = V6, P = V6.PAL, TAU = Math.PI * 2;
  const SL = P.slate, PL = P.plum, WD = P.wood, FL = P.flame, TP = P.topic, LN = P.ladder.night, LD = P.ladder.dusk, LY = P.ladder.day, INK = P.ink;
  const B16 = Float32Array.from(V6.BAYER, v => v / 16);
  const ramp = (...a) => Uint32Array.from(a.map(c => col(c)));

  N.ANIMALS = N.ANIMALS || {};
  N.animal = (id, def) => { N.ANIMALS[id] = def; };

  /* ------------------------------------------------------------- the light */
  const LADDER = ramp(LN[0], LN[1], LN[2], LN[3], LN[4], LN[5], LN[6], TP.rink[0], TP.rink[1], TP.rink[2], TP.rink[3], LY[4], LY[5]), TOP = LADDER.length - 1;
  /* right under the ice the light is wider than blue: green to teal (dithered in, gone by 50 m) */
  const TEAL = ramp(LN[0], LN[1], LN[2], LN[3], LN[4], LN[5], LN[6], TP.research[0], TP.research[1], TP.research[2], TP.research[3], LY[4], LY[5]);
  /* half of the light is gone in the first 10 m, all of it by 1,000; the eye sees that as this */
  const LEVEL = [[-200, 9.4], [0, 9.3], [14, 9.0], [60, 8.45], [130, 7.95], [240, 7.05], [330, 6.5], [480, 5.1], [640, 3.4], [760, 2.1], [860, 1.2], [1460, 0.95], [1700, 0.6], [1880, 0.3], [2700, 0.12]];
  const curve = (C, x) => { let i = 1; while (i < C.length - 1 && x > C[i][0]) i++; const a = C[i - 1], b = C[i], k = clamp((x - a[0]) / (b[0] - a[0]), 0, 1); return a[1] + (b[1] - a[1]) * k; };
  const BOTTOM = Math.round(N.y(N.FLOOR)), R0 = -160, R1 = BOTTOM + 320, LV = new Float32Array(R1 - R0);
  for (let r = R0; r < R1; r++) LV[r - R0] = curve(LEVEL, r);
  const level = r => LV[clamp(Math.round(r) - R0, 0, R1 - R0 - 1)];
  const light = r => clamp((level(r) - 1) / 8.3, 0, 1);
  /* how far a thing's own colours are gone, 0 (none) .. 5 (a dim shape) */
  const LOSS = [[0, 0], [12, 0.4], [50, 1.3], [120, 2], [240, 2.6], [480, 3.4], [760, 4.6], [900, 5]];

  /* ------------------------------------------------------------- noise */
  const LAT = new Float32Array(4096); for (let i = 0; i < 4096; i++) LAT[i] = hash(i & 63, i >> 6, 88);
  /** smooth noise 0..1 (it repeats every 64) */
  function vn(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = xi & 63, b = (xi + 1) & 63, c = (yi & 63) << 6, d = ((yi + 1) & 63) << 6, p = LAT[c | a], q = LAT[d | a], m = p + (LAT[c | b] - p) * sx;
    return m + (q + (LAT[d | b] - q) * sx - m) * sy;
  }

  /* ---------------------------------------------- colours that the deep takes
     For any colour, what is left of it at each step of LOSS: the palette's own
     colour nearest to it dimmed and turned toward blue. */
  const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  function lab(c) {
    const [R, G, B] = V6.rgbOf(c), r = lin(R), g = lin(G), b = lin(B);
    const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
    return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
  }
  const COOL = [...LN, ...SL, ...TP.rink, ...LY], ALL = [...COOL, ...PL, ...TP.music, ...TP.research, ...TP.build, ...TP.shared, ...LD, ...P.groton, ...FL];
  const POOL = [ALL, COOL, [...LN, TP.rink[0], TP.rink[1], LY[0], SL[1], SL[2]], [...LN, TP.rink[0]]].map(a => a.map(c => ({ c: col(c), q: lab(c) })));
  const near = (pool, L, a, b) => { let best = 0, bd = 9; for (const e of pool) { const x = (e.q[0] - L) * 1.5, y = e.q[1] - a, z = e.q[2] - b, d = x * x + y * y + z * z; if (d < bd) { bd = d; best = e.c; } } return best; };
  const GONE = new Map();
  function gone(c) {
    let T = GONE.get(c);
    if (T) return T;
    const [L, a, b] = lab(c);
    T = Uint32Array.of(c,
      near(POOL[0], L * 0.92, a * 0.45 - 0.008, b * 0.8 - 0.02),
      near(POOL[1], L * 0.8, a * 0.1 - 0.02, b * 0.3 - 0.05),
      near(POOL[2], 0.08 + L * 0.5, -0.012, -0.055),
      near(POOL[3], 0.1 + L * 0.3, 0.005, -0.055),
      near(POOL[3], 0.1 + L * 0.235, 0.008, -0.05), 0);
    T[6] = T[5];
    GONE.set(c, T);
    return T;
  }

  /* ------------------------------------------------- what there is to stand on
     out: how far a ledge reaches into the frame (a 320 px one), from the edge */
  const row = m => Math.round(N.y(m));
  const STANDS = {
    kelp: { m: 38, side: 1, out: 62, deep: 26 }, shelf: { m: 142, side: -1, out: 104, deep: 40 }, coral: { m: 560, side: 1, out: 76, deep: 34 },
    seep: { m: 1030, side: 1, out: 84, deep: 32 }, vent: { m: 2500, side: 1, out: 122, deep: 48 }, whale: { m: 3240, side: -1, out: 128, deep: 40 },
    sillL: { m: 4290, side: -1, out: 86, deep: 34 }, sillR: { m: 4650, side: 1, out: 92, deep: 34 },
    plainL: { m: 6000, side: -1, out: 78, deep: 60 }, plainR: { m: 6000, side: 1, out: 72, deep: 60 },
    step1: { m: 7600, side: -1, out: 104, deep: 30 }, step3: { m: 8074, side: 1, out: 100, deep: 28 }, step2: { m: 9137, side: 1, out: 108, deep: 30 }, floor: { m: N.FLOOR, side: 0 }
  };
  /* the walls' own way down: px from the frame's edge (320 wide) at a world row; under 0: open water */
  const WAY = {
    '-1': [[-160, 84], [-10, 74], [30, 52], [90, 40], [168, 44], [210, 40], [236, 26], [270, 6], [300, -14], [420, -20], [600, 6], [690, 12], [760, -8], [980, -14], [1240, 6], [1300, 12], [1380, -16], [1880, -20], [1898, 60], [1960, 58], [2060, 66], [2240, 72], [2400, 84], [2540, 92], [BOTTOM - 26, 84], [BOTTOM, 104], [BOTTOM + 320, 130]],
    '1': [[-160, 46], [-10, 36], [30, 22], [70, 30], [110, 10], [150, -10], [430, -12], [480, 20], [560, 12], [640, -14], [1060, -12], [1090, 18], [1170, 26], [1240, -10], [1880, -20], [1898, 56], [1980, 62], [2100, 60], [2260, 78], [2380, 78], [2520, 96], [BOTTOM - 26, 88], [BOTTOM, 100], [BOTTOM + 320, 130]]
  };
  const HOLE = { w: 34 };

  /* ---------------------------------------------------- a frame's own numbers */
  let M = null;
  function measure(W, H) {
    if (M && M.W === W && M.H === H) return M;
    const k = clamp(W / 320, 0.5, 1.55), rows = R1 - R0;
    M = { W, H, k, face: { '-1': new Int16Array(rows), 1: new Int16Array(rows) }, wide: 0 };
    for (const side of [-1, 1]) {
      const F = M.face[side], L = Object.keys(STANDS).filter(n => STANDS[n].side === side).map(n => { const s = STANDS[n]; return { r: row(s.m), out: Math.min(s.out * k, W / 2 - 40), deep: s.deep, flat: 1 }; });      // never as far as the submarine
      /* small steps in the trench's walls, a few in the bank */
      const R = rng(side < 0 ? 71 : 72);
      for (let r = 1960 + R() * 40; r < BOTTOM - 90; r += 44 + R() * 70) L.push({ r: Math.round(r), out: (curve(WAY[side], r) + 8 + R() * 12) * k, deep: 14 + R() * 14 });
      for (let i = 0; i < rows; i++) {
        const r = i + R0, rough = r > 1880 && r < BOTTOM - 4 ? 1 : 0.8;
        let v = Math.min(curve(WAY[side], r) * k, W / 2 - 38) + (vn(r / 27 + side * 9, 3) - 0.5) * 16 * rough + (vn(r / 8.5, 7 + side) - 0.5) * 7 * rough;
        for (const e of L) if (r >= e.r && r < e.r + e.deep) { const q = (r - e.r) / e.deep, o = e.out * (1 - 0.34 * q - 0.4 * q * q) + (vn(r / 5, e.r) - 0.5) * 6 * Math.min(1, q * 6); if (o > v || (e.flat && q < 0.3)) v = o; }
        if (r >= BOTTOM) v = W;                                      // the floor
        F[i] = Math.max(-1, Math.round(v));
        if (F[i] > M.wide && F[i] < W) M.wide = F[i];
      }
    }
    M.wide = Math.min(M.wide + 2, W);
    M.cls = { '-1': new Uint8Array(M.wide * rows), 1: new Uint8Array(M.wide * rows) };
    M.done = new Uint8Array(rows);
    M.back = [layer(0.6, W, H, 5), layer(0.35, W, H, 6)];
    M.ice = null; M.floor = null; M.shaft = new Float32Array(W * 3 + 900); M.at = 0; M.save = null; M.fr = null;
    M.things = null;
    return M;
  }

  /* ---------------------------------------------------------- the near walls
     Rock in blocks that lie along the strata: each has its own tone, a lit upper left
     edge and a crack below. Classes: 1..7 dark to light, 8 9 algae, 10 11 silt */
  const BW = 15, BH = 8;
  function block(x, y) {
    const gy = Math.floor(y / BH), O = [0, 0, 0];
    let b1 = 1e9, b2 = 1e9;
    for (let j = gy - 1; j <= gy + 1; j++) {
      const sh = hash(j, 5, 31) * BW, gx = Math.floor((x + sh) / BW);
      for (let i = gx - 1; i <= gx + 1; i++) {
        const cx = (i + 0.15 + 0.7 * hash(i, j, 32)) * BW - sh, cy = (j + 0.2 + 0.6 * hash(i, j, 33)) * BH, dx = (x - cx) / 2.1, dy = y - cy, d = dx * dx + dy * dy;
        if (d < b1) { b2 = b1; b1 = d; O[0] = hash(i, j, 34); O[1] = (x - cx) / BW; O[2] = (y - cy) / BH; } else if (d < b2) b2 = d;
      }
    }
    O.push(Math.sqrt(b2) - Math.sqrt(b1));
    return O;
  }
  function wallRow(i) {
    const r = i + R0, w = M.wide;
    M.done[i] = 1;
    if (r >= BOTTOM) return;
    for (const side of [-1, 1]) {
      const F = M.face[side], out = F[i], C = M.cls[side], o = i * w;
      if (out <= 0) continue;
      const deep = r > 1880, soil = r < 34;
      for (let d = 0; d < out && d < w; d++) {
        const e = out - d, X = side < 0 ? d : 900 - d, dip = X * (side < 0 ? 0.16 : -0.12);
        const y = r + dip + (vn(X / 21, r / 26) - 0.5) * 9, [tone, bx, by, gap] = block(X, y);
        /* strata: broad bands, some pale */
        const band = vn(3.3, y / 17), pale = deep ? (band - 0.5) * 5.4 - (vn(8.1, y / 3.6) > 0.7 ? 1.1 : 0) : (band - 0.5) * 1.6;
        let v = 3.4 + (tone - 0.5) * 1.9 + pale - (bx + by * 1.3) * 1.2;
        if (gap < 0.62) v -= 1.7; else if (gap < 1.2) v -= 0.4;
        if (soil) v = lerp(v, 3.4 + (vn(X / 7, r / 4) - 0.5) * 4, clamp((34 - r) / 24, 0, 1));
        v += e < 2.2 ? 1.5 : e < 5 ? 0.7 : -Math.min(1.6, e / 34);
        /* what looks up is lit, what hangs over is not */
        let up = 9; for (let q = 1; q < 6; q++) if (F[i - q] <= d) { up = q; break; }
        let dn = 9; for (let q = 1; q < 6; q++) if (F[i + q] <= d) { dn = q; break; }
        let c;
        if (up < 6 && r > 20) {
          const silt = r > 150 ? 3 : 2;
          if (up <= silt) c = up === 1 ? 11 : 10; else v += 0.4;
          if (r < 200 && up <= 2 + vn(X / 5, r) * 3) c = up === 1 ? 9 : 8;
        }
        if (dn < 5) v -= 1.5 - dn * 0.2;
        if (!c) {
          c = clamp(Math.floor(v + B16[(X & 3) | ((r & 3) << 2)] * 0.55), 1, 7);
          if (r < 190 && r > -4 && e < 7 && vn(X / 6 + 40, r / 9) > 0.63) c = c > 4 ? 9 : 8;               // algae where there is light
        }
        C[o + d] = c;
      }
    }
  }
  /* class to a step up or down the ladder of the water behind it, and to its own colours in a light */
  const STEP = [0, -2.0, -1.45, -0.95, -0.45, 0.05, 0.6, 1.3, -0.7, 0.2, 0.5, 1.5];
  const TW = new Float32Array(12), NEARDARK = [0, 0, 0.1, 0.35, 0.7, 1.3, 2.3, 3.6, 0.3, 0.9, 2.4, 4.2], NEARLOW = [0, 0.1, 0.6, 1.3, 2.1, 3.0, 4.0, 5.2, 0.6, 1.4, 4.0, 5.6];
  const OWN = {
    bank: ramp(PL[0], PL[0], WD[0], WD[1], WD[2], WD[3], WD[4], PL[5], TP.build[0], TP.build[1], WD[2], WD[3]),
    rock: ramp(SL[0], SL[0], SL[1], SL[2], SL[3], SL[4], SL[5], SL[6], TP.research[0], TP.research[1], PL[4], PL[5]),
    deep: ramp(PL[0], PL[0], PL[1], PL[2], PL[3], PL[4], PL[5], PL[6], PL[3], PL[5], PL[5], PL[6])
  };

  /* -------------------------------------------------- the layers far behind
     f of the camera's way. Classes: 1 the shape, 2 what looks up, 3 pale (ice, ooze), 4 its shade, 5 lit, 6 ooze in shade */
  function layer(f, W, H, seed) {
    const rows = Math.ceil((R1 - R0) * f) + H, r0 = Math.floor(R0 * f) - (H >> 1);
    return { f, W, seed, rows, r0, c: new Uint8Array(W * rows), any: new Uint8Array(rows) };         // any: 0 not painted, 1 empty, 2 something in it
  }
  const BACK = {
    '-1': [[0, 60], [120, 46], [240, 58], [330, 84], [470, 60], [600, 78], [760, 40], [960, 58], [1140, 44], [1380, 20], [1500, -30], [1880, -30], [1940, 78], [2300, 112], [2700, 132], [2960, 236]],
    '1': [[0, 40], [140, 56], [260, 74], [380, 50], [520, 82], [700, 58], [840, 72], [1000, 40], [1240, 60], [1400, 14], [1500, -30], [1880, -30], [1950, 80], [2300, 108], [2700, 140], [2960, 250]]
  };
  function backRow(L, i) {
    const { f, W, seed, c } = L, lr = i + L.r0, r = lr / f, o = i * W, mid = W >> 1;
    let any = 1;
    const put = (x, k) => { if (x >= 0 && x < W) { c[o + x] = k; any = 2; } };
    /* the ice goes on behind, lumpy, thinner at each step away */
    if (lr < 14) for (let x = 0; x < W; x++) {
      const u = (x - mid) / M.k, keel = 13 * Math.pow(Math.max(0, vn(u / 42 + seed * 7, seed) - 0.42) / 0.58, 1.4), e = -1 + keel + (vn(u / 9, seed + 3) - 0.5) * 4 - lr;
      if (e > 0) put(x, e < 2 && vn(x / 6, seed + 11) > 0.42 ? 3 : 1);
    }
    /* the slopes on both sides, closing the picture in; far below, the plain with its hills and the notch of the trench */
    for (const side of [-1, 1]) {
      let v = curve(BACK[side], r) * M.k * (f < 0.5 ? 0.62 : 0.86) + (vn(lr / 24 + side * 5, seed) - 0.5) * 26 + (vn(lr / 7, seed + side) - 0.5) * 8;
      if (r > 1868 && r < 1916) continue;
      if (v <= 0) continue;
      const up = curve(BACK[side], (lr - 2) / f) * M.k * (f < 0.5 ? 0.62 : 0.86) + (vn((lr - 2) / 24 + side * 5, seed) - 0.5) * 26 + (vn((lr - 2) / 7, seed + side) - 0.5) * 8;
      for (let d = 0; d < Math.min(v, mid); d++) {
        const n = vn(d / 9 + side * 40, lr / 4.5) + (vn(d / 3.4, lr / 2.2 + side * 9) - 0.5) * 0.35;
        put(side < 0 ? d : W - 1 - d, d > up ? 2 : n > 0.66 ? (v - d < 9 ? 5 : 1) : n < 0.36 ? 4 : 1);
      }
    }
    /* the plain: low hills, the pale ooze to its lip, and the cliff that goes down from there into the dark */
    if (r > 1800 && r < 2080) {
      const lip = 1906 * f, sea = 1872 * f;
      for (let x = 0; x < W; x++) {
        const h = sea - 20 * M.k * f * Math.pow(vn(x / (46 * M.k) + seed * 3, 2), 2.2) * 2 - (vn(x / 7, 9) - 0.5) * 2, l = lip + (vn(x / 13 + seed, 21) - 0.5) * 5;
        if (lr < h) continue;
        if (lr < sea) put(x, lr < h + 1.3 ? 2 : vn(x / 9, lr / 3) > 0.6 ? 5 : 1);
        else if (lr < l) put(x, lr > l - 1.3 ? 2 : vn(x / (6 + (lr - sea)), lr / 1.4 + 9) > 0.6 ? 6 : 3);
        else if ((lr - l) / (170 * f) < 1 - B16[(x & 3) | ((i & 3) << 2)] - (vn(x / 6, 30) - 0.5) * 0.5) put(x, vn(x / 4, lr / 14) > 0.55 ? 5 : 4);
      }
    }
    /* rock needles and drowned trees standing in the light */
    if (r > 40 && r < 520) for (let k = 0; k < 5; k++) {
      const x0 = Math.round(mid + (hash(k, seed, 3) - 0.5) * W * 0.9), foot = (300 + 90 * hash(k, seed, 4)) * f, top = foot - (70 + 60 * hash(k, seed, 5)) * f;
      if (Math.abs(x0 - mid) < 26 * M.k || lr < top) continue;
      const w = 1.5 + Math.min(foot - top, lr - top) * 0.13 + (vn(lr / 5, k + seed) - 0.5) * 4;
      for (let x = Math.floor(x0 - w); x <= x0 + w; x++) if (r < 380 || B16[(x & 3) | ((i & 3) << 2)] > (r - 380) / 140) put(x, x < x0 - w + 1.5 && r < 420 ? 2 : 1);
    }
    L.any[i] = any;
  }

  /** paint rows ahead, nearest to the camera first, for about ms milliseconds */
  function warm(ms, top) {
    if (!M) return;
    const end = performance.now() + (ms || 2), rows = R1 - R0;
    if (top !== undefined) M.at = clamp(Math.round(top) - R0, 0, rows - 1);
    for (let n = 0; n < rows && performance.now() < end; n += 16) for (let j = 0; j < 16; j++) {
      const i = M.at; M.at = (M.at + 1) % rows;
      if (!M.done[i]) wallRow(i);
      for (const L of M.back) { const k = Math.round((i + R0) * L.f) - L.r0; if (k >= 0 && k < L.rows && !L.any[k]) backRow(L, k); }
    }
  }

  /* --------------------------------------------------------------- the ice */
  const ICE0 = -236, ICE1 = 46;
  /* the light that comes down the hole is the pond's own sky */
  const SKY = {
    night: ramp(TP.rink[1], TP.rink[2], TP.rink[3], LY[4], LY[5]), dusk: ramp(LD[3], LD[4], LD[5], LD[6], FL[5]), day: ramp(TP.rink[2], TP.rink[3], LY[4], LY[5], LY[5])
  };
  const ICE = ramp(LN[3], LN[5], TP.rink[0], TP.rink[1], LY[1], TP.rink[2], LY[3], TP.rink[3], LY[4], LY[5]);
  const half = r => HOLE.w / 2 + (r > -14 ? (r + 14) * 0.35 : 0) + (r < -40 ? -2 : 0);
  /** the row where the ice ends at x (from the middle) */
  function under(x) {
    const k = M.k, a = Math.abs(x);
    const hump = (c, w, h) => { const q = (x - c) / w; return q > -1 && q < 1 ? h * Math.pow(1 - q * q, 0.8) : 0; };
    let u = -5 + (vn(x / 19 + 11, 1) - 0.5) * 9 + (vn(x / 6.5, 2) - 0.5) * 4;
    u += Math.max(hump(-98 * k, 34 * k, 22), hump(-134 * k, 30 * k, 28), hump(84 * k, 20 * k, 9), hump(126 * k, 34 * k, 17), hump(-62 * k, 13 * k, 7));
    return u - 12 * Math.exp(-a * a / 900);
  }
  function bakeIce() {
    const W = M.W, s = new V6.Surface(W, ICE1 - ICE0), mid = W >> 1, U = new Float32Array(W), b = s.buf;
    for (let x = 0; x < W; x++) U[x] = under(x - mid);
    M.under = U;
    const hf = (x, y) => vn(x / 15 + 30, y / 8) * 1.0 + vn(x / 6.2 + 9, y / 4.2) * 0.45;
    for (let x = 0; x < W; x++) {
      const X = x - mid, a = Math.abs(X);
      for (let r = ICE0; r < U[x]; r++) {
        const jag = (vn(r / 6, X < 0 ? 51 : 52) - 0.5) * 7 + (vn(r / 2.4, X < 0 ? 53 : 54) - 0.5) * 2.4, h = half(r) + jag;
        if (a < h) continue;
        const e = U[x] - r, near0 = Math.exp(-Math.pow(a / (74 * M.k), 1.5));
        /* bright where the light gets in, dark where the snow lies on it */
        let v = 1.6 + 3.6 * near0 + (hf(X - 1, r - 1) - hf(X + 0.6, r + 0.6)) * -5.2;
        v += e < 1.2 ? 3.4 : e < 3 ? 1.9 : e < 8 ? 1.0 : 0.3 - Math.min(2.4, (e - 8) / 17) * (1 - near0 * 0.5);
        v += a < h + 2 ? 2.6 : a < h + 5 ? 1.2 : 0;
        b[(r - ICE0) * W + x] = ICE[clamp(Math.floor(v + B16[(x & 3) | ((r & 3) << 2)] * 0.8), 0, 9)];
      }
    }
    const R = rng(9), dot = (x, r, c) => { x = Math.round(x + mid); r = Math.round(r); if (x >= 0 && x < W && r >= ICE0 && r < ICE1 && b[(r - ICE0) * W + x]) b[(r - ICE0) * W + x] = col(c); };
    /* cracks: a pale line, its shade beside it */
    for (let i = 0; i < 7; i++) {
      let x = (i % 2 ? 1 : -1) * (26 + R() * 110) * M.k, r = -8 - R() * 20, dx = (x < 0 ? 1 : -1) * (0.3 + R() * 0.9) * (i < 4 ? 1 : -1);
      for (let n = 0; n < 24 + R() * 30; n++) { dot(x, r, n % 9 < 7 ? LY[4] : TP.rink[3]); dot(x + 1, r + 1, TP.rink[1]); x += dx * 0.8; r -= 0.7; if (R() < 0.18) dx += (R() - 0.5) * 1.3; }
    }
    /* breath of the pond, frozen on its way up: stacks of flat bubbles */
    for (let i = 0; i < Math.round(15 * M.k) + 4; i++) {
      const x = (R() - 0.5) * W * 0.96; if (Math.abs(x) < 25) continue;
      let r = under(x) - 5 - R() * 6, w = 1.5 + R() * 3.5;
      for (let n = 0; n < 3 + R() * 4; n++) {
        const q = Math.max(0.6, w * (0.6 + R() * 0.7)), c = x + (R() - 0.5) * 3;
        for (let d = -Math.round(q); d <= Math.round(q); d++) { dot(c + d, r, d < q * 0.3 ? LY[5] : LY[4]); if (q > 1.6 && Math.abs(d) < q - 0.6) dot(c + d, r + 1, TP.rink[2]); }
        r -= 3 + R() * 4; w *= 0.8 + R() * 0.3;
      }
    }
    /* the loose plates that froze under it, at every angle; and what grows there, scraped clean in places */
    for (let i = 0; i < 74 * M.k; i++) {
      const x = (R() - 0.5) * W, a = -0.5 + R() * 4.2, l = 3 + R() * 5, u = under(x);
      if (Math.abs(x) < half(u) + 3) continue;
      for (let d = 0; d < l; d++) { const X = Math.round(x + Math.cos(a) * d + mid), r = Math.round(u - 1 + Math.abs(Math.sin(a)) * d); if (X >= 0 && X < W && r < ICE1) b[(r - ICE0) * W + X] = col(d < 1 ? LY[5] : a > 1.5 ? TP.rink[2] : TP.rink[3]); }
    }
    for (let x = 0; x < W; x++) {
      const X = x - mid, g = vn(X / 13 + 70, 4) + (vn(X / 3, 5) - 0.5) * 0.5;
      if (g < 0.62 || Math.abs(X) < 34) continue;
      const u = Math.floor(U[x]), l = Math.round((g - 0.58) * 14);
      for (let r = u - 2; r < u + l * (hash(x, 3, 7) > 0.55 ? 1 : 0.3); r++) if (r < ICE1) b[(r - ICE0) * W + x] = col(r < u ? TP.research[2] : r < u + 2 ? TP.build[1] : TP.research[1]);
    }
    /* a brinicle: cold salt water on its way down, freezing the sea round it */
    const bx = Math.round(mid + 52 * M.k), bt = Math.floor(under(52 * M.k)) - 2;
    for (let j = 0; j < 27; j++) { const w = Math.max(0, 2.2 - j * 0.075) + (vn(j / 2, 8) - 0.5), x0 = bx + Math.round(Math.sin(j / 7) * 1.3); for (let x = Math.round(-w); x <= Math.round(w); x++) if (bt + j < ICE1) b[(bt + j - ICE0) * W + x0 + x] = col(x <= -w + 0.6 ? LY[5] : x >= w - 0.4 ? TP.rink[2] : TP.rink[3]); }
    M.ice = s;
  }
  /** the row where the water ends in a hole through the ice, X px from the middle: it rocks a little */
  const surface = (X, t) => -52 + Math.round(Math.sin(X * 0.21 + t * 0.9) * 0.9 + Math.sin(X * 0.47 - t * 0.6) * 0.8), SURF = new Int8Array(80);
  function hole(g, v) {
    const W = M.W, mid = W >> 1, b = g.buf, C = SKY[V6.sky] || SKY.night, y1 = Math.min(M.H, 30 - v.top), y0 = Math.max(0, ICE0 - v.top);
    for (let i = 0; i < 80; i++) SURF[i] = surface(i - 40, v.t);
    for (let y = y0; y < y1; y++) {
      const r = y + v.top, h = Math.ceil(half(r) + 5);
      for (let x = Math.max(0, mid - h); x < Math.min(W, mid + h); x++) {
        if (r > ICE0 && r < ICE1 && M.ice.buf[(r - ICE0) * W + x]) continue;
        const X = x - mid, q = X / (half(r) + 2), d = r - SURF[X + 40];                                                        // d: how far under the water's surface
        let k = 4.4 - q * q * 1.5 + (r + 26) * -0.028 + Math.sin(X * 0.42 + r * 0.16 - v.t * 1.1) * 0.4 + Math.sin(X * 0.19 - r * 0.1 + v.t * 0.7) * 0.4;
        if (r > -16) k -= (r + 16) * 0.115;
        if (d < 0) k = Math.max(0.5, 1.4 + Math.sin(X * 0.3 + v.t * 0.8) * 0.4 + d * 0.03);                                   // past the surface: the sky over the pond
        else if (d < 1) k = Math.sin(X * 0.62 + v.t * 0.9) + Math.sin(X * 0.23 - v.t * 0.5) > -0.7 ? 4.9 : 2.6;                  // the surface: a bright line, broken where a wave turns away
        else if (d < 16) k = Math.min(k, 1.7 + d * 0.21 + (k - 5) * 0.5);                                                       // and under it the light only gathers
        const i = Math.floor(k + B16[(x & 3) | ((r & 3) << 2)]); if (i < 1 && r > -30) continue;
        b[y * W + x] = ((r + 34) / 36 > B16[((x + 2) & 3) | ((r & 3) << 2)] ? SKY.night : C)[clamp(i, 0, 4)];       // the water makes it blue at once, whatever the sky
      }
    }
  }

  /* ---------------------------------------------------- what lies on the ledges
     Drawn once each, in true colours, with an ink line; dark() takes their light. */
  const line = (s, x0, y0, x1, y1, c) => s.line(x0, y0, x1, y1, c);
  const ink = s => V6.outlined(s, INK);
  /** a spruce from the pond's shore that went down long ago: bare, its boughs hanging, silt on them */
  function spruce(h, seed) {
    const w = Math.round(h * 0.56) | 1, m = w >> 1, R = rng(seed);
    return ink(V6.make(w, h, s => {
      for (let y = 3; y < h - 4; y += 4 + (R() * 2 | 0)) for (const d of [-1, 1]) {
        const l = Math.round((y / h) * (m - 1) * (0.6 + 0.4 * R())); if (l < 2 || R() < 0.12) continue;
        for (let i = 0; i <= l; i++) { const yy = y + Math.round(i * 0.42 + (i / l) * (i / l) * 2.5); s.p(m + d * i, yy, i > l * 0.75 ? WD[2] : d < 0 ? WD[2] : WD[1]); if (i > 1 && i < l && hash(i, y, seed) > 0.42) { s.p(m + d * i, yy + 1, SL[2]); if (hash(i, y, 3) > 0.6) s.p(m + d * i, yy + 2, SL[2]); } if (d < 0 && i % 3 && i < l - 1) s.p(m + d * i, yy - 1, SL[6]); }
      }
      for (let y = 0; y < h; y++) { const q = y > h * 0.7 ? 1 : 0; s.p(m, y, WD[3]); if (y > h * 0.25) s.p(m + 1, y, WD[1]); if (q) s.p(m - 1, y, WD[3]); }
      s.hl(m - 3, h - 1, 7, WD[1]); s.hl(m - 2, h - 2, 5, WD[2]);
    }));
  }
  /** ribs and spine of a whale on its back, the head toward the wall */
  function bones(w, h) {
    return ink(V6.make(w, h, s => {
      const base = h - 6, B = [PL[7], PL[6], PL[5], PL[4]];
      /* the spine, a row of drums that sinks toward the tail */
      for (let x = Math.round(w * 0.27); x < w - 2; x += 5) { const q = x / w, y = base - 2 + Math.round(q * 3), z = q > 0.8 ? 2 : 4; s.r(x, y, 4, z, B[1]); s.hl(x, y, 3, B[0]); s.hl(x, y + z - 1, 4, B[3]); if (q > 0.62) s.vl(x + 1, y - 2, 2, B[2]); }
      /* ribs, standing up and curving over, tallest in the middle */
      for (let i = 0; i < 10; i++) {
        const x = Math.round(w * 0.3 + i * w * 0.045), l = Math.round((h - 9) * Math.sin((i + 2.2) / 12.5 * Math.PI)), back = i % 2;
        for (let j = 0; j < l; j++) { const q = j / l, X = Math.round(x + 7 * Math.sin(q * 2.3) - (back ? 3 : 0) * q); s.p(X, base - 2 - j, back ? B[3] : q > 0.86 ? B[1] : B[0]); if (!back) s.p(X + 1, base - 2 - j, B[2]); }
      }
      /* the skull: a long wedge, the jaws like two bows beside it */
      const sk = Math.round(w * 0.27);
      for (let x = 0; x < sk; x++) { const q = x / sk, t = Math.round(2 + 9 * Math.pow(q, 1.6)), y = base + 1 - t; s.vl(x, y, t, B[1]); s.p(x, y, B[0]); s.p(x, y + t - 1, B[3]); if (x > sk - 7 && x < sk - 3) s.r(x, y + 3, 1, 3, PL[1]); }
      for (let x = 2; x < sk + 2; x++) { const q = x / sk, y = base - 6 - Math.round(9 * Math.sin(q * Math.PI * 0.86)); s.p(x, y, B[0]); s.p(x, y + 1, B[2]); }
      /* what has come to eat: a red fringe along the bones, a pale mat round them */
      for (let x = 4; x < w - 3; x++) for (let y = 1; y < base; y++) if (s.get(x, y) && !s.get(x, y - 1) && hash(x, y, 61) > 0.62) s.p(x, y - 1, hash(x, y, 62) > 0.5 ? FL[1] : FL[2]);
      for (let x = 0; x < w; x++) if (hash(x >> 1, 3, 63) > 0.35) { s.p(x, h - 2, SL[6]); if (hash(x, 4, 63) > 0.5) s.p(x, h - 1, SL[5]); }
    }));
  }
  /** a black smoker: crooked, knobbly towers, crusted pale, worms at the foot */
  function smoker(w, h) {
    return ink(V6.make(w, h, s => {
      const tower = (cx, top, r0, seed) => {
        for (let y = top; y < h; y++) {
          const q = (y - top) / (h - top), c = cx + Math.round((vn(y / 11, seed) - 0.5) * 7 * (1 - q)), r = r0 + q * r0 * 1.1 + (vn(y / 4.2, seed + 5) - 0.5) * 4;
          for (let x = Math.round(c - r); x <= Math.round(c + r); x++) { const u = (x - c) / r, k = 2.6 - u * 1.6 + (vn(x / 2.6, y / 2.2 + seed) - 0.5) * 2.4; s.p(x, y, [SL[0], SL[1], SL[2], SL[3], SL[4]][clamp(Math.floor(k), 0, 4)]); if (vn(x / 3.4 + 20, y / 5 + seed) > 0.7 && u < 0.35) s.p(x, y, u < -0.3 ? SL[7] : SL[6]); }
        }
        s.hl(cx + Math.round((vn(top / 11, seed) - 0.5) * 7) - 1, top, 3, SL[7]);
      };
      tower(Math.round(w * 0.72), Math.round(h * 0.42), 3.4, 21); tower(Math.round(w * 0.2), Math.round(h * 0.56), 3, 33); tower(Math.round(w * 0.45), 0, 4.2, 12);
      const R = rng(8);
      for (let i = 0; i < 15; i++) { const x = Math.round(1 + R() * (w - 3)), l = 5 + Math.round(R() * 9), b = Math.round((R() - 0.5) * 3); for (let j = 0; j < l; j++) s.p(x + Math.round(b * j / l), h - 1 - j, j > l - 4 ? (j > l - 2 ? FL[4] : FL[2]) : SL[8]); s.p(x + b + 1, h - l + 1, FL[1]); }
    }));
  }
  const FAN = V6.outlined(V6.sprite(['...R...R.....', '.R.rR.R..R.R.', '..RrR.rRr.R..', 'R..rr.r.r.r.R', '.Rr.rrr.rr.r.', '..r.rrrrr.rr.', '...rr.r.rr...', '....rrrr.....', '.....rr......', '.....rr......', '.....rr......'], { R: TP.shared[2], r: TP.shared[1] }), INK);
  const SPONGE = V6.outlined(V6.sprite(['.WWW....', 'WkkwW...', 'WWwwW.WW', '.Www.Wkw', '.Wwww.Ww', '.WwwwwWw', '..Wwwww.', '..Wwww..', '...Ww...'], { W: PL[6], w: PL[5], k: PL[2] }), INK);
  const PUCK = V6.outlined(V6.sprite(['.kkkkk.', 'kSkkkkk', 'dkkkkkd', '.ddddd.'], { k: SL[1], S: SL[4], d: SL[0] }), INK);
  const STICK = V6.outlined(V6.sprite(['................................rrw', '............................rrrr...', '........................wwww.......', '....................wwww...........', '................wwww...............', '............wwww...................', '........wwww.......................', '.kkkwwwww..........................', 'kkkkkk.............................'], { w: WD[4], r: P.groton[2], k: SL[1] }), INK);
  const SKATE = V6.outlined(V6.sprite(['..ww......', '..wkw.....', '..wkkw....', '..wkkkww..', '..kkkkkkk.', '...s...s..', '.ssssssss.'], { k: SL[2], w: SL[7], s: SL[6] }), INK);
  const WEIGHT = V6.outlined(V6.sprite(['..ss...', '.s..s..', '.kkkkk.', 'kKkkkkd', 'kKkkkkd', '.kkkdd.'], { s: SL[6], k: SL[3], K: SL[5], d: SL[1] }), INK);
  const STONES = [V6.sprite(['..444...', '.45433..', '44433322', '43332211', '.322111.'], { 5: SL[5], 4: SL[4], 3: SL[3], 2: SL[2], 1: SL[1] }), V6.sprite(['.44..', '45432', '33211'], { 5: SL[5], 4: SL[4], 3: SL[3], 2: SL[2], 1: SL[1] }), V6.sprite(['45.', '321'], { 5: SL[5], 4: SL[4], 3: SL[3], 2: SL[2], 1: SL[1] })].map(s => V6.outlined(s, INK));

  function stand(name, W) {
    const s = STANDS[name]; if (!s) return null;
    measure(W || (M ? M.W : 320), M ? M.H : 200);
    const y = row(s.m);
    if (!s.side) { const l = M.face[-1][y - 3 - R0], r = M.face[1][y - 3 - R0]; return { x: (l - r) / 2, y, w: M.W - l - r, side: 0 }; }
    const out = M.face[s.side][y + 1 - R0], from = Math.max(0, M.face[s.side][y - 2 - R0]);
    return { x: s.side * (M.W / 2 - (out + from) / 2), y, w: out - from, side: s.side };
  }
  /** everything that lies somewhere: { s: a Surface, x, y (world, its middle and its foot) } */
  function things() {
    const L = [], W = M.W, k = M.k, at = (n, u) => { const q = stand(n, W); return { x: q.x + (u - 0.5) * q.w, y: q.y + 1 }; }, put = (s, p, dy) => L.push({ s, x: Math.round(p.x - s.W / 2), y: Math.round(p.y - s.H + (dy || 0)) });
    put(spruce(Math.round(58 * Math.min(1, 0.55 + k * 0.45)), 5), at('shelf', 0.2), 2);
    if (k > 0.8) put(spruce(37, 6), at('shelf', -0.06), 2);
    put(STICK, at('shelf', 0.56), 1); put(PUCK, at('shelf', 0.75), 2); put(PUCK, at('shelf', 0.77), -2); put(SKATE, at('shelf', 0.94), 2);
    put(FAN, at('coral', 0.36), 2); put(SPONGE, at('coral', 0.68), 2); if (k > 0.7) put(FAN, at('coral', 0.86), 3);
    M.vent = at('vent', 0.27); put(smoker(40, 56), M.vent, 3); M.vent.y -= 56;
    put(bones(Math.round(Math.min(136, stand('whale', W).w + 14)), 42), at('whale', 0.44), 3);
    for (let i = 0; i < 9; i++) { const n = i % 2 ? 'plainL' : 'plainR', h = hash(i, 4, 44); put(STONES[h > 0.8 ? 1 : 2], at(n, 0.05 + 0.9 * hash(i, 5, 44)), 3 + (i % 3)); }
    put(STONES[0], at('step1', 0.3), 2); put(STONES[1], at('step2', 0.7), 2);
    const F = at('floor', 0.5), w = stand('floor', W).w;
    put(PUCK, { x: F.x - w * 0.17, y: F.y + 5 }); put(WEIGHT, { x: F.x + w * 0.27, y: F.y + 4 });
    put(STONES[0], { x: F.x - w * 0.42, y: F.y + 3 }); put(STONES[1], { x: F.x + w * 0.42, y: F.y + 6 }); put(STONES[1], { x: F.x - w * 0.3, y: F.y + 12 }); put(STONES[2], { x: F.x + w * 0.12, y: F.y + 15 });
    M.things = L;
  }

  /* kelp, from its ledge up to the ice: a stalk, and long blades that stream up from it to both sides */
  const KELP = [TP.build[0], TP.build[1], TP.build[2], P.sky.day.tree[2]].map(c => col(c)), INKC = col(INK), KPX = [];
  function kelp(g, v, x, y, h, seed) {
    KPX.length = 0;
    const t = v.t, bend = j => Math.sin(t * 0.7 + seed * 2 - j * 0.09) * 5 * (j / h) * (j / h) + Math.sin(t * 0.33 + seed) * 3 * (j / h) + Math.sin(seed * 3 + j * 0.13) * 1.4, put = (X, Y, c) => KPX.push(Math.round(X), Math.round(Y), c);
    if (y - h - 14 > M.H || y < -4) return;
    for (let j = 0; j < h; j++) put(x + bend(j), y - j, j % 7 < 2 ? 3 : 2);
    for (let j = 5 + (seed % 3), n = seed; j < h; j += 5, n++) {
      const d = n % 2 ? 1 : -1, X = x + bend(j), l = 10 + ((n * 7) % 5), w = t * 0.9 + n * 1.7;
      for (let i = 1; i <= l; i++) {
        const q = i / l, X1 = X + d * (1 + 5.2 * Math.sin(q * 1.9) + Math.sin(w - q * 3) * q * 1.5), Y1 = y - j - i * 0.86;
        put(X1, Y1, d < 0 ? 3 : 2); if (q > 0.14 && q < 0.8) put(X1 + 1, Y1, d < 0 ? 2 : 1); if (q > 0.3 && q < 0.6 && n % 3) put(X1 + 2, Y1, 1);
      }
    }
    for (let i = 0; i < KPX.length; i += 3) { const X = KPX[i], Y = KPX[i + 1]; g.p(X - 1, Y, INKC); g.p(X + 1, Y, INKC); g.p(X, Y - 1, INKC); g.p(X, Y + 1, INKC); }
    for (let i = 0; i < KPX.length; i += 3) g.p(KPX[i], KPX[i + 1], KELP[KPX[i + 2]]);
  }
  /** what the vent blows out: a tight, quick column that spreads and slows */
  const SMOKE = ramp(PL[1], PL[2], PL[3], PL[2]);
  function smoke(g, v, x, y) {
    for (let i = 0; i < 46; i++) {
      const u = ((i / 46 + v.t * (0.16)) % 1), a = Math.pow(u, 0.72), r = 1.2 + u * 8.5, X = x + Math.sin(u * 7 + i * 2.4) * u * 7 + u * u * 16, Y = y - a * 74;
      if (Y < -12 || Y > M.H + 12) continue;
      const thin = u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45, C = SMOKE[i & 3];
      for (let j = Math.floor(-r); j <= r; j++) for (let q = Math.floor(-r); q <= r; q++) if (q * q + j * j <= r * r) { const xx = Math.round(X + q), yy = Math.round(Y + j); if (B16[(xx & 3) | (((yy + v.top) & 3) << 2)] < thin * 0.8) g.p(xx, yy, q + j < -r * 0.7 ? SMOKE[2] : C); }
    }
  }

  /* ----------------------------------------------------------- the floor */
  const MUD = ramp(PL[1], PL[2], PL[3], PL[4], PL[5], PL[6]);
  function floor(g, v) {
    const y0 = BOTTOM - v.top, W = M.W, b = g.buf, L = v.lamp, mid = W >> 1;
    for (let y = Math.max(0, y0); y < M.H; y++) {
      const r = y - y0, far = Math.min(1, r / 34);
      for (let x = 0; x < W; x++) {
        const n = vn(x / (9 + r * 0.7), r / 3.2 + 9), d = Math.abs(x - mid) / W;
        let q = 0.7 + n * 1.5 - far * 1.2 - d * 1.3;
        if (L && L.on) { const dx = (x - L.x) / (L.r * 1.05), dy = (y - L.y) / (L.r * 0.7); q += Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy)) * 5.4 * L.on; }
        if (r === 0) q += 0.8;
        const pit = hash(x >> 1, r, 77) > 0.985 ? 1.4 : 0;
        b[y * W + x] = MUD[clamp(Math.floor(q - pit + B16[(x & 3) | ((r & 3) << 2)] * 0.9), 0, 5)];
      }
    }
  }

  /* ----------------------------------------------- the lights that are alive */
  const HUE = {
    blue: ramp(TP.rink[0], TP.rink[1], TP.rink[2], TP.rink[3], LY[5]), green: ramp(TP.research[0], TP.research[1], TP.research[2], TP.research[3], LY[5]),
    rose: ramp(TP.shared[0], TP.shared[1], TP.shared[2], TP.shared[3], FL[5]), violet: ramp(TP.music[0], TP.music[1], TP.music[2], TP.music[3], LY[5])
  };
  const lum = c => (c & 255) * 0.3 + ((c >>> 8) & 255) * 0.5 + ((c >>> 16) & 255) * 0.2;
  function glow(g, x, y, r, hue, k) {
    const C = HUE[hue] || HUE.blue; k = k === undefined ? 1 : k; x = Math.round(x); y = Math.round(y); r = Math.round(r);
    if (k <= 0.02) return;
    const b = g.buf, W = g.W, H = g.H;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const X = x + i + g.ox, Y = y + j + g.oy; if (X < g.cx0 || Y < g.cy0 || X >= g.cx1 || Y >= g.cy1 || X >= W || Y >= H) continue;
      const d = Math.sqrt(i * i + j * j) / (r + 0.3); if (d >= 1) continue;
      const q = Math.floor((1 - d) * (1 - d) * 3.4 * k + B16[(X & 3) | ((Y & 3) << 2)] * 0.95); if (q < 1) continue;
      const c = C[Math.min(3, q) - 1], p = Y * W + X; if (lum(c) > lum(b[p])) b[p] = c;
    }
    g.p(x, y, C[k > 0.75 ? 4 : k > 0.4 ? 3 : 2]);
  }
  /** far off, somebody always answers somebody: single sparks, strings, slow rings */
  function sparks(g, v) {
    const mid = v.top + (M.H >> 1), W = M.W;
    for (const [f, seed, cell] of [[0.3, 1, 46], [0.55, 2, 62]]) {
      const top = Math.floor(mid * f - (M.H >> 1));
      for (let j = Math.floor(top / cell) - 1; j <= Math.floor((top + M.H) / cell) + 1; j++) for (let i = -1; i <= Math.ceil(W / cell); i++) {
        const h = hash(i, j, seed * 10), wr = ((j + 0.5) * cell) / f, dens = curve([[330, 0], [560, 0.3], [900, 0.62], [1500, 0.55], [1900, 0.3], [2600, 0.18]], wr);
        if (h > dens) continue;
        const a = hash(i, j, seed * 10 + 1), b = hash(i, j, seed * 10 + 2), T = 2.6 + a * 5, u = ((v.t / T + b * 7) % 1 + 1) % 1, on = u < 0.3 ? Math.sin(u / 0.3 * Math.PI) : 0;
        const x = Math.round((i + a) * cell + Math.sin(v.t * 0.17 + b * 9) * 5), y = Math.round((j + b) * cell - top + Math.sin(v.t * 0.23 + a * 9) * 3), hue = b < 0.66 ? 'blue' : b < 0.86 ? 'green' : a < 0.5 ? 'violet' : 'rose', C = HUE[hue];
        if (h < dens * 0.13) { const n = 6 + Math.round(a * 6), m = v.t * 2.4 + b * 9; for (let q = 0; q < n; q++) { const z = 0.5 + 0.5 * Math.sin(m - q * 0.8); g.p(x + q * 2, y + Math.round(Math.sin(q * 0.6 + v.t * 0.5 + a * 6) * 2.2), C[z > 0.75 ? 3 : z > 0.4 ? 2 : 1]); } continue; }
        if (h < dens * 0.2 && f > 0.5) { const z = ((v.t / 5 + a) % 1 + 1) % 1; if (z < 0.3) { const r = Math.round(2 + z * 34); for (let q = 0; q < 40; q++) { const w = q / 40 * TAU; if (q % 2) g.p(x + Math.round(Math.cos(w) * r), y + Math.round(Math.sin(w) * r * 0.7), C[z < 0.12 ? 2 : 1]); } } continue; }
        if (on <= 0.05) { if (a > 0.5) g.p(x, y, C[0]); continue; }
        if (on > 0.7 && f > 0.5) { g.p(x - 1, y, C[1]); g.p(x + 1, y, C[1]); g.p(x, y - 1, C[1]); g.p(x, y + 1, C[1]); }
        g.p(x, y, C[on > 0.7 ? 3 : on > 0.35 ? 2 : 1]);
      }
    }
  }

  /* --------------------------------------------------------- marine snow */
  const FLAKE = [[0.42, 40, 2.2, 7], [0.8, 26, 3.6, 8], [1.25, 13, 6, 9]];              // its share of the camera's way, how many (per 64,000 px), px a second, seed
  const luma = c => ((c & 255) * 3 + (c >> 8 & 255) * 6 + (c >> 16 & 255)) / 10;
  function snow(g, v, only) {
    const W = M.W, H = M.H, L = v.lamp, R = L && L.on ? L.r * 1.05 : 0;
    for (let n = 0; n < 3; n++) {
      if ((n === 2) !== only) continue;
      const [f, many, fall, seed] = FLAKE[n], cnt = Math.round(many * W * H / 64000), sp = H + 24, run = clamp(Math.round(Math.abs(v.vy || 0) * f / 55), 0, 9);
      for (let i = 0; i < cnt; i++) {
        const a = hash(i, seed, 1), b = hash(i, seed, 2), s = hash(i, seed, 3), y0 = b * sp * 5 + v.t * fall * (0.7 + s * 0.6) - v.top * f, lap = Math.floor(y0 / sp);
        const y = Math.floor(y0 - lap * sp) - 12, r = v.top + y;
        const x = Math.floor((hash(i, lap, seed) * W + Math.sin(v.t * 0.4 + a * 20) * 3 + W) % W);
        if (hash(i, lap, seed + 5) > curve([[0, 0.1], [160, 0.35], [330, 0.8], [900, 1]], r) || r < 6 || r > BOTTOM - 1) continue;
        /* dim by itself, white in the lamp */
        let q = level(r) * 0.92 + [0.9, 1.35, 2.1][n];
        if (R) { const k = beam(x, y); q += k * 7.5; }
        const c = LADDER[clamp(Math.floor(q), 1, 11)];
        if (only && luma(g.buf[y * W + x] || 0) > luma(V6.col(c)) + 40) continue;               // before a pale animal in the lamp a dark flake is a scratch
        if (run > 1) { for (let j = 0; j < run; j++) g.p(x, y - j, c); continue; }
        g.p(x, y, c);
        if (n > 0 && s > 0.55) g.p(x + 1, y, c);
        if (n > 0 && s > 0.8) { g.p(x, y + 1, c); if (n > 1) g.p(x - 1, y + 1, c); }
        if (n > 1 && s > 0.9) g.p(x + 2, y - 1, c);
      }
    }
  }

  /** how much of the lamp falls on each frame px: a pool round it, and the cone it throws. Cast once a frame into
      M.beam, row by row between M.b0 and M.b1, and only looked up after that */
  function cast(L) {
    const W = M.W, H = M.H;
    if (!M.beam || M.beam.length !== W * H) { M.beam = new Float32Array(W * H); M.b0 = new Int16Array(H).fill(W); M.b1 = new Int16Array(H).fill(-1); }
    const B = M.beam, c = Math.cos(L ? L.a || 0 : 0), s = Math.sin(L ? L.a || 0 : 0), w = Math.tan(L ? L.w || 0.34 : 0.34), R = L ? L.r : 0, pool = R * 0.42, far = R * 1.25;
    for (let y = 0; y < H; y++) {
      if (M.b1[y] >= M.b0[y]) B.fill(0, y * W + M.b0[y], y * W + M.b1[y] + 1);
      M.b0[y] = W; M.b1[y] = -1;
      if (!L) continue;
      const dy = y - L.y; let x0 = 1e9, x1 = -1e9;
      if (Math.abs(dy) < pool) { const q = Math.sqrt(pool * pool - dy * dy); x0 = -q; x1 = q; }
      if (Math.abs(dy) < far) {                                     // where the row cuts the cone: |along * w + .03 R| > |across|, along between 0 and far
        let a = -far, b = far; const cut = (k, m) => { if (Math.abs(k) < 1e-6) { if (m < 0) b = a - 1; } else if (k > 0) a = Math.max(a, -m / k); else b = Math.min(b, -m / k); };
        cut(c, dy * s); cut(-c, far - dy * s); cut(c * w + s, dy * s * w + 0.03 * R - dy * c); cut(c * w - s, dy * s * w + 0.03 * R + dy * c);
        if (b >= a) { x0 = Math.min(x0, a); x1 = Math.max(x1, b); }
      }
      x0 = Math.max(0, Math.floor(L.x + x0)); x1 = Math.min(W - 1, Math.ceil(L.x + x1)); if (x1 < x0) continue;
      M.b0[y] = x0; M.b1[y] = x1;
      for (let x = x0; x <= x1; x++) {
        const dx = x - L.x, d = Math.sqrt(dx * dx + dy * dy) / R, f = (dx * c + dy * s) / R;
        let k = d < 0.42 ? (0.42 - d) * 1.5 : 0;
        if (f > 0 && f < 1.25) { const q = 1 - Math.abs(-dx * s + dy * c) / R / (0.03 + f * w); if (q > 0) k = Math.max(k, Math.min(1, q * 2.4) * (1.25 - f) * 0.86); }
        B[y * W + x] = k * L.on;
      }
    }
  }
  const beam = (x, y) => (x < 0 || y < 0 || x >= M.W || y >= M.H || !M.beam ? 0 : M.beam[(y | 0) * M.W + (x | 0)]);

  /* --------------------------------------------------------------- draw */
  const FISH = 34;
  /* the far shapes: steps down from the water in the light; in the dark, levels of their own (open sea, then the plain and the trench) */
  const TN = new Float32Array(8), SHAPE = [0, 1, 0.4, 0, 1.4, 0.75, 0.3];
  const FARDARK = [0, 0.55, 1.5, 1.2, 0.2, 0.8, 0.9], MIDDARK = [0, 0.35, 1.9, 1.4, 0, 0.75, 0.9], FARLOW = [0, 1.0, 2.4, 2.7, 0.55, 1.5, 2.2], MIDLOW = [0, 1.15, 3.3, 3.3, 0.6, 2.0, 2.6];
  const DUSK = [[380, 0], [470, 0.75], [600, 1], [760, 0.7], [980, 0]];                              // how much of the light is only left overhead
  function draw(g, v) {
    const W = v.W || g.W, H = v.H || g.H, top = v.top | 0, b = g.buf, L = v.lamp && v.lamp.on > 0.01 ? v.lamp : null;
    measure(W, H);
    if (!M.ice) bakeIce();
    if (!M.things) things();
    cast(L);
    const t = v.t, mid = W >> 1, sky = V6.sky;

    /* 1. the water: its level by the row, shafts from the ice added */
    const Q = M.shaft, off = W;
    const bright = top < 380;
    if (bright) for (let i = 0; i < Q.length; i++) {
      const s = i - off - mid;                                            // px from the hole, along the slant
      let q = 0;
      const a = s / (13 + 1.5 * Math.sin(t * 0.31)), hs = Math.exp(-a * a * a * a) * 1.9;
      q += hs;
      const n = Math.sin(s * 0.052 + Math.sin(t * 0.11) * 1.2) + Math.sin(s * 0.083 - t * 0.13 + 2) + Math.sin(s * 0.021 + t * 0.05 + 4);
      q += Math.max(0, n - 0.75) * 0.72;
      Q[i] = q;
    }
    for (let y = 0; y < H; y++) {
      const r = top + y, q = level(r), o = y * W, ry = (r & 3) << 2;
      if (r < 380) {
        const fade = r < 0 ? 1 : 1 - r / 380, slant = r * 0.3, teal = clamp(0.8 - r / 62, 0, 0.8), wide = 1 + Math.max(0, r) / 150;
        const amp = fade * fade * 1.25, base = q - 0.35 * fade, tx = (r * 5) & 3;
        for (let x = 0; x < W; x++) {
          const i = ((x - mid - slant) / wide + off + mid) | 0, k = (base + Q[i < 0 ? 0 : i] * amp + B16[(x & 3) | ry]) | 0;
          b[o + x] = (teal > B16[((x + tx) & 3) | (((r >> 1) & 3) << 2)] ? TEAL : LADDER)[k > TOP ? TOP : k];
        }
      } else if (r < 980) {
        const dim = curve(DUSK, r), a = q + dim * (1.5 * (0.45 - y / H)), e = dim * 1.5, n = 1 / (W * 0.52);
        for (let x = 0; x < W; x++) { const u = (x - mid) * n; let k = a + e * (1 - u * u * 1.6) + B16[(x & 3) | ry]; b[o + x] = LADDER[k < 0 ? 0 : k > TOP ? TOP : k | 0]; }
      } else {
        const c = q | 0, f = q - c;
        for (let x = 0; x < 4; x++) b[o + x] = LADDER[f + B16[x | ry] >= 1 ? c + 1 : c];
        b.copyWithin(o + 4, o, o + 4); b.copyWithin(o + 8, o, o + 8); b.copyWithin(o + 16, o, o + 16); b.copyWithin(o + 32, o, o + 32); b.copyWithin(o + 64, o, o + 64);
        for (let x = 128; x < W; x += 128) b.copyWithin(o + x, o, o + Math.min(128, W - x));
      }
    }

    /* 2. far shapes, lighter the farther they are */
    const cm = top + (H >> 1);
    for (let z = 1; z >= 0; z--) {
      const K = M.back[z], base = Math.round(cm * K.f) - (H >> 1) - K.r0;
      for (let y = 0; y < H; y++) {
        const i = base + y; if (i < 0 || i >= K.rows) continue;
        if (!K.any[i]) backRow(K, i);
        if (K.any[i] < 2) continue;
        const wr = (i + K.r0) / K.f, r = top + y, q = level(r), low = wr > 1700 ? 1 : 0, o = y * W, s = i * W, ry = (r & 3) << 2;
        const d = z ? 0.62 : 1.05, n = clamp((q - 1.4) / 1.6, 0, 1);
        for (let c = 1; c < 7; c++) TN[c] = lerp((low ? (z ? FARLOW : MIDLOW) : z ? FARDARK : MIDDARK)[c], q - d * SHAPE[c] + (c === 3 && wr < 60 ? 0.35 : 0), n);
        const a0 = r < 380 ? (r < 0 ? 1 : (1 - r / 380) * (1 - r / 380)) * 1.15 : 0, slant = r * 0.3, wide = 1 + Math.max(0, r) / 150;
        for (let x = 0; x < W; x++) {
          const c = K.c[s + x]; if (!c) continue;
          let k = TN[c] + B16[(x & 3) | ry]; if (a0) k += Q[Math.max(0, ((x - mid - slant) / wide + off + mid) | 0)] * a0;
          b[o + x] = LADDER[k < 0 ? 0 : k > TOP ? TOP : k | 0];
        }
      }
      if (z) { school(g, v); sparks(g, v); }
    }

    /* 3. what the lamp does to the water */
    if (L) {
      for (let y = 0; y < H; y++) for (let x = M.b0[y], x1 = M.b1[y], o = y * W, r = top + y, q = level(r), ry = (r & 3) << 2; x <= x1; x++) {
        const k = M.beam[o + x]; if (k < 0.03) continue;
        const n = Math.floor(q + k * (8.6 - q * 0.6) + B16[(x & 3) | ry] - 0.15);
        if (n > q + 0.5) b[o + x] = LADDER[n > 9 ? 9 : n];
      }
    }
    snow(g, v, false);

    /* 4. the near walls */
    const i0 = top - R0, w = M.wide;
    for (let y = 0; y < H; y++) {
      const i = i0 + y; if (i < 0 || i >= M.done.length || i + R0 >= BOTTOM) continue;
      if (!M.done[i]) wallRow(i);
      const r = i + R0, q = level(r), o = y * W, ry = (r & 3) << 2, own = r < 60 ? OWN.bank : r < 1870 ? OWN.rock : OWN.deep;
      const day = clamp(0.62 - r / 130, 0, 0.62), n0 = clamp((q - 1.3) / 2, 0, 1), ND = r > 1870 ? NEARLOW : NEARDARK;
      for (let c = 1; c < 12; c++) TW[c] = lerp(ND[c], q * 0.66 + STEP[c] * 0.95, n0);
      for (const side of [-1, 1]) {
        const C = M.cls[side], out = Math.min(M.face[side][i], w, W), s = i * w;
        for (let d = 0; d < out; d++) {
          const c = C[s + d]; if (!c) continue;
          const x = side < 0 ? d : W - 1 - d, B = B16[(x & 3) | ry];
          if (L && x >= M.b0[y] && x <= M.b1[y]) {
            const k = M.beam[o + x];
            if (k > 0.05) { const n = c > 7 ? (k * 1.7 > B ? c : 0) : Math.floor(c - (1 - Math.min(1, k * 1.5)) * 4.4 + (B - 0.5) * 0.9); if (n > 0) { b[o + x] = own[n]; continue; } }
          }
          if (day > B) { b[o + x] = own[c]; continue; }
          const n = Math.floor(TW[c] + B * 0.8);
          b[o + x] = LADDER[n < 0 ? 0 : n > TOP ? TOP : n];
        }
      }
    }
    if (top + H > BOTTOM) floor(g, v);

    /* 5. the ice */
    if (top < ICE1) {
      hole(g, v);
      const y0 = Math.max(0, ICE0 - top), s0 = Math.max(0, top - ICE0), I = M.ice.buf;
      for (let y = y0; y < H && y - y0 + s0 < ICE1 - ICE0; y++) { const s = (y - y0 + s0) * W, o = y * W; for (let x = 0; x < W; x++) { const c = I[s + x]; if (c) b[o + x] = c; } }
      if (top < ICE0) for (let y = 0; y < Math.min(H, y0); y++) b.fill(ICE[0], y * W, y * W + W);
    }

    /* 6. from here on, what is drawn is a thing: dark() finds it by what has changed */
    if (!M.save || M.save.length !== b.length) M.save = new Uint32Array(b.length);
    M.save.set(b);
    M.top = top;
    const ks = stand('kelp', W), ky = ks.y - top + 1;
    if (ky > -4 && ky < H + 60) for (let i = 0, n = M.k > 0.8 ? 3 : 2; i < n; i++) kelp(g, v, Math.round(mid + ks.x + (i / n - 0.3) * ks.w * 0.9), ky, 27 + (i * 9) % 13, i + 1);
    for (const T of M.things) { const y = T.y - top; if (y < H && y + T.s.H > 0) g.blit(T.s, mid + T.x, y); }
    const vy = M.vent.y - top; if (vy > -20 && vy < H + 90) smoke(g, v, mid + Math.round(M.vent.x) - 1, vy + 2);
  }
  /** a school, far off: one body of small fish that turns and flashes */
  function school(g, v) {
    const y0 = (118 - (v.top + (M.H >> 1))) * 0.5 + (M.H >> 1); if (y0 < -40 || y0 > M.H + 40) return;
    const t = v.t, W = M.W, dir = Math.cos(t * 0.09) > 0 ? 1 : -1, cx = W * 0.5 + Math.sin(t * 0.09) * W * 0.36, cy = y0 + Math.sin(t * 0.21) * 10, q = level(v.top + y0);
    for (let i = 0; i < FISH; i++) {
      const a = hash(i, 1, 14), b = hash(i, 2, 14), w = i * 2.4, x = Math.round(cx + Math.cos(w + t * 0.3) * (10 + a * 26) * M.k), y = Math.round(cy + Math.sin(w * 1.3 + t * 0.4) * (4 + b * 11));
      const fl = Math.sin(t * 1.4 + x * 0.11 + y * 0.2) > 0.72, c = LADDER[clamp(Math.floor(fl ? q + 1.6 : q - 1), 0, TOP)];
      g.p(x, y, c); g.p(x - dir, y, c); g.p(x + dir, y, c); g.p(x - dir * 2, y - (Math.floor(t * 5 + i) & 1), c);
    }
  }

  /** the depth takes the light of whatever was drawn since draw() */
  function dark(g, v) {
    const b = g.buf, S = M.save, W = M.W, H = M.H, L = v.lamp && v.lamp.on > 0.01 ? v.lamp : null, X = v.lights && v.lights.length ? v.lights : null;
    let lc = 0, lt = null;
    for (let y = 0, i = 0; y < H; y++) {
      const loss = curve(LOSS, v.top + y), ry = ((v.top + y) & 3) << 2;
      if (loss <= 0) { i += W; continue; }
      for (let x = 0; x < W; x++, i++) {
        const c = b[i]; if (c === S[i]) continue;
        let q = loss;
        if (L) q -= M.beam[i] * 9.5;
        if (X && q > 0) for (const e of X) { const dx = x - e.x, dy = y - e.y, d = dx * dx + dy * dy; if (d < e.r * e.r) q -= (1 - Math.sqrt(d) / e.r) * 7 * (e.k === undefined ? 1 : e.k); }
        if (q <= 0) continue;
        if (c !== lc) { lc = c; lt = gone(c); }
        b[i] = lt[Math.floor(Math.min(5, q) + B16[(x & 3) | ry] * 0.9)];
      }
    }
  }
  const front = (g, v) => snow(g, v, true);

  N.water = {
    draw, dark, front, glow, light, level, warm, stand, STANDS, HOLE, LADDER, HUE, FLOOR: BOTTOM, vn, gone, beam, SKY,
    lit: (v, x, y, r, k) => { (v.lights = v.lights || []).push({ x, y, r, k: k === undefined ? 1 : k }); },
    face: (side, r, W) => { measure(W || M.W, M ? M.H : 200); return M.W / 2 - Math.max(0, M.face[side][clamp(Math.round(r) - R0, 0, R1 - R0 - 1)]); },
    under: x => { if (!M.under) bakeIce(); return M.under[clamp(Math.round(x) + (M.W >> 1), 0, M.W - 1)]; },
    _m: () => M
  };
})();
