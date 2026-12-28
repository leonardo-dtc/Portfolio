'use strict';
/* v6 · space-venus.js: Venus. No stars and no Sun, only a bright patch in a
   whole sky of cloud; haze that swallows the distance in steps; lava plates,
   pancake domes and a big volcano. The air is 93 times as heavy as ours, and
   that is the joke all over: he leans into it at half his pace, it squeezes him
   as he steps out, the ship's hull dents and pops back, smoke does not get far
   up before it has to go sideways. The hull glows a little redder as time goes.

   The sky is worked out anew each frame from three maps of levels: what stands
   still (base) and two sheets of cloud that slide over each other (sheet), so
   the clouds change shape; a flash of lightning only adds to the levels.

     rain      virga: always falling in one part of the sky, dry well above the
               ground. A click sends a heavier shower over him, down to a hand
               above his helmet (st.pour, seconds left)
     me        the umbrella (st.umb, seconds in; UMB, its times): up, eaten to the
               ribs by the acid, a look through it, a shrug, away it goes
     volcano   an eruption (st.er, seconds in): shaking, a fountain, lava down
               three paths (paths, found in build()), a plume that flattens, five
               bombs, the last one near enough to make him duck and move
   Motion off: a click on the last three leaves the picture at its best moment;
   the next click clears it. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.place || !V6.space.craft) return;
  const N = V6.space, A = N.art, { noise, ramp } = A;
  const { clamp, lerp, hash, bay, col } = V6, P = V6.PAL;
  const SL = P.slate, PL = P.plum, FL = P.flame, SK = P.skin, RED = P.groton, W = P.wood, LD = P.ladder.dusk, INK = P.ink;

  const K = {
    walk: 11, run: 26,         // px a second: against the air, and when a bomb is coming
    sheets: [2.1, -0.9],       // px a second the two sheets of cloud slide
    pour: 4.6,                 // s a shower lasts
    er: 7.4, cool: 13,         // s an eruption lasts; when its lava has gone dark
    slot: 14,                  // s: a flash, a dent in the hull and a squeeze, once in each
    glow: 100                  // s until the hull is as red as it gets
  };
  const UMB = { open: 0.35, eat: 0.9, gone: 4, look: 5, shrug: 6, thrown: 6.3, end: 9.2 };   // s
  const WIDE = 512;                                                          // px after which a sheet of cloud repeats
  const SKY = ramp(W[1], W[2], W[3], W[4], SK[1], SK[2], SK[3], FL[5]);
  const LAND = ramp(PL[0], PL[1], W[1], W[2], W[3], W[4], SK[1], SK[2]);
  const HOT = ramp(P.flameDeep, FL[0], FL[1], FL[2], FL[3], FL[4], FL[5]);
  const mapOf = (...a) => { const m = {}; for (let i = 0; i < a.length; i += 2) m[col(a[i])] = col(a[i + 1]); return m; };
  /* white things in this light, and the hull as it heats */
  const WARM = mapOf(SL[9], P.white, SL[8], PL[6], SL[7], PL[5], SL[6], PL[4], SL[5], PL[4], SL[4], PL[3]);
  const LIT = mapOf(W[1], P.flameDeep, W[2], FL[0], W[3], FL[0], W[4], FL[1], SK[1], FL[2], SK[2], FL[3], SK[3], FL[4]);      // the clouds over an eruption
  const GLOW = mapOf(SL[9], FL[4], SL[8], LD[5], SL[7], FL[3], SL[6], FL[2], SL[5], FL[1], SL[4], FL[0], RED[1], RED[2], RED[2], RED[3], RED[3], RED[4], RED[4], FL[3]);

  /* leaning into the air, the way he walks here, and what else he does */
  V6.leo.defineAction('venus-walk', { loop: true, still: 1, frames: V6.leo._A.walk.frames.map(f => Object.assign({}, f, { lean: 3, h: [1, 1], ey: 'h' })) });
  V6.leo.onFrame((L, action, frame) => { if (L._suit && action === 'venus-walk' && (frame === 0 || frame === 3)) L._suit.step(); });
  const UP = { an: [[4, 1], [11, -1]], hn: 'grip' };
  V6.leo.defineAction('venus-hold', { loop: true, blink: true, still: 0, frames: [Object.assign({ d: 380 }, UP), Object.assign({ d: 380, b: [0, 1], wide: 1 }, UP)] });
  V6.leo.defineAction('venus-peer', { loop: true, still: 0, frames: [Object.assign({ d: 500, h: [-1, -1], ey: 'u' }, UP), Object.assign({ d: 300, h: [-1, 0], ey: 'u', fl: 'r1' }, UP)] });
  V6.leo.defineAction('venus-shrug', { loop: true, loopFrom: 1, still: 1, frames: [
    { d: 110, b: [0, 1], an: UP.an, hn: 'grip', af: [[1, 3], [4, 4]], hf: 'open' }, { d: 700, b: [0, -1], h: [0, 1], an: UP.an, hn: 'grip', af: [[3, 2], [6, -1]], hf: 'open', ey: 'c', mouth: 'smile', wide: 1 }
  ] });
  V6.leo.defineAction('venus-toss', { loop: false, then: 'idle', still: 1, frames: [{ d: 120, b: [-1, 0], lean: -2, an: [[-2, -2], [-4, -6]], hn: 'open' }, { d: 380, lean: 2, an: [[3, -1], [6, 1]], hn: 'open' }, { d: 140, b: [0, 1] }] });
  V6.leo.defineAction('venus-up', { loop: true, still: 0, frames: [{ d: 420, h: [-1, -1], ey: 'u', an: [[-1, 3], [-3, 5]], af: [[1, 3], [3, 5]], hn: 'open', hf: 'open' }, { d: 260, b: [0, 1], h: [-1, 0], ey: 'u', an: [[-1, 3], [-3, 4]], af: [[1, 3], [3, 4]], hn: 'open', hf: 'open', mouth: 'open' }] });
  const DUCK = { hip: 6, lean: 3, an: [[1, -3], [2, -9]], af: [[1, -3], [2, -8]], hn: 'open', hf: 'open', ey: 'c', wide: 1 };
  V6.leo.defineAction('venus-duck', { loop: true, still: 0, frames: [Object.assign({ d: 90, b: [0, 6] }, DUCK), Object.assign({ d: 90, b: [1, 6], mouth: 'open' }, DUCK)] });

  let c1 = 0, c2 = 0, cid = 0;
  /** nearest and second nearest of scattered points, and which one: plates and the cracks between them */
  function cells(x, y, seed) {
    const xi = Math.floor(x), yi = Math.floor(y);
    c1 = 9; c2 = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const dx = xi + i + hash(xi + i, yi + j, seed) - x, dy = yi + j + hash(xi + i, yi + j, seed + 1) - y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < c1) { c2 = c1; c1 = d; cid = hash(xi + i, yi + j, seed + 2); } else if (d < c2) c2 = d;
    }
  }

  N.place('venus', { up: 'solar', bed: 'amb.venus', create(api) {
    let M = null, base = null, sheet = null, land = null, edge = null, side = null, veins = null, paths = [];
    const him = api.astronaut({ g: 0.9, speed: K.walk, shadow: null });
    const st = { pour: 0, px: 0, umb: -1, er: -1, stay: 0, press: 0, held: 0, x0: 0, next: null, flash: 0, slot: -1, ux: 0, uy: 0, uf: 1, ue: 0 };
    const bits = []; let next = 0;
    for (let i = 0; i < 40; i++) bits.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, t: 0, T: 1, r: 1, pale: false });

    const S = {                                                                 // the cards stand where they hide nothing
      volcano: api.spot('volcano', { on: erupt, side: 'bottom' }),
      rain: api.spot('rain', { on: shower, side: 'left' })
    };
    const C = N.craft(api, { kind: 'ship', him });
    S.me = api.spot('me', { on: umbrella });
    C.pace = 18;
    const free = () => !C.aboard && (C.mode === 'stand' || C.mode === 'out');

    /* ------------------------------------------------------------- layout */
    function layout(lo) {
      const { W: w, H, top, bot, fh, tall } = lo, low = fh < 110;
      const Y = Math.round(bot - (tall ? fh * 0.17 : low ? 7 : fh * 0.13)), HZ = Math.round(Y - (tall ? Math.min(92, fh * 0.23) : low ? 30 : fh * 0.25));
      const sky = HZ - top, m = M = { W: w, H, HZ, Y, top, tall, low };
      m.v = { x: Math.round(w * (tall ? 0.36 : 0.31)), h: Math.round(Math.min(sky * (tall ? 0.36 : 0.46), 86)), w: Math.round(w * (tall ? 0.62 : 0.36)) };
      m.v.y = HZ - m.v.h;
      m.rain = { x: Math.round(w * (tall ? 0.76 : 0.6)), w: Math.round(clamp(w * 0.085, 21, 32)), y0: Math.round(top + sky * (tall ? 0.24 : 0.2)), y1: Math.round(HZ - (low ? 14 : Math.max(26, sky * 0.24))) };
      him.set({ y: Y, min: 14, max: w - 14 }); him.x = clamp(him.x, 14, w - 14);
      C.x = Math.round(w * (tall ? 0.74 : 0.8)); C.y = Y - (low ? 2 : 5);
      m.rest = Math.round(C.x - (tall ? 48 : Math.max(42, w * 0.15)));
      build();
      if (him.mode === 'ground' && !C.aboard) { if (C.mode === 'board') { C.reset(); C.leave(); } else him.stop(); }      // on his way to the ship: he goes on, to where it is now
    }
    function build() {
      const { W: w, H, HZ, Y, top, v } = M, deep = Y - HZ, sky = HZ - top;
      base = new Float32Array(w * HZ); edge = new Int16Array(w); side = new Int16Array(w).fill(HZ);
      const Rn = M.rain, px = w * (M.tall ? 0.42 : 0.41), py = top + sky * (M.tall ? 0.5 : 0.5);
      for (let y = 0; y < HZ; y++) for (let x = 0; x < w; x++) {
        const u = clamp((y - top * 0.4) / (HZ - top * 0.4), 0, 1), dx = (x - px) / (w * (M.tall ? 0.42 : 0.24)), dy = (y - py) / (sky * 0.26);
        base[y * w + x] = 1.9 + 3.4 * Math.pow(u, 0.62) + 1.9 * Math.exp(-(dx * dx + dy * dy)) + (u > 0.75 ? (u - 0.75) * 1.6 : 0)
          - 2.6 * Math.exp(-Math.pow((x - Rn.x) / (Rn.w * 1.5), 2) - Math.pow((y - Rn.y0 + 2) / 9, 2));      // a dark lid, a bright patch where the Sun must be, haze at the bottom, the cloud that rains
      }
      sheet = [0, 1].map(k => {
        const d = new Float32Array(WIDE * HZ), a = k ? 16 : 32, b = k ? 5.5 : 9;
        for (let y = 0; y < HZ; y++) for (let x = 0; x < WIDE; x++) {
          const g = 0.75 + y / HZ * 0.6;                                       // flatter and closer toward the horizon
          const n = noise(x / a + noise(x / 32, y / 14 + k * 9, WIDE / 32, 70 + k) * 1.6, y * g / b, WIDE / a, 71 + k) * 0.62 + noise(x / (a / 4), y * g / (b / 2.6), WIDE / (a / 4), 73 + k) * 0.38;
          d[y * WIDE + x] = (k ? 2.2 : 3.6) * (n - 0.5) * (1.15 - y / HZ * 0.55);
        }
        return d;
      });
      /* the land, back to front, each step nearer less hazed: a far range, the volcano, the domes, the plain */
      land = new V6.Surface(w, H + 2);
      const put = (x, y, l) => { if (x >= 0 && x < w && y >= 0 && y < H + 2) land.buf[y * w + x] = LAND[clamp(Math.floor(l + bay(x, y)), 0, 7)]; };
      for (let x = 0; x < w; x++) {
        const h = Math.round((0.05 + 0.13 * noise(x / 37 + 3, 1, 999, 31) + 0.05 * noise(x / 9, 2, 999, 32)) * Math.min(sky, 130));
        for (let y = HZ - h; y < HZ + 1; y++) put(x, y, 5.15 + (y - HZ + h) / h * 0.9);
        edge[x] = HZ - h;
      }
      const rise = x => { const d = Math.abs(x - v.x) / v.w; return d >= 1 ? 0 : v.h * (0.34 * Math.pow(1 - d, 1.15) + 0.66 * Math.pow(1 - d, 3.4)) * (1 + (noise(x / 7, 4, 999, 33) - 0.5) * 0.1); }, mouth = Math.max(4, Math.round(v.w * 0.055));
      const brow = rise(v.x + mouth);
      v.cut = mouth; v.top = Math.round(HZ - brow);
      for (let x = Math.max(0, v.x - v.w); x < Math.min(w, v.x + v.w); x++) {
        const dx = x - v.x, inner = Math.abs(dx) < mouth, h = Math.round(inner ? brow - 2 * Math.sqrt(1 - (dx / mouth) * (dx / mouth)) : rise(x));
        for (let y = HZ - h; y < HZ + 2; y++) {
          const k = (HZ - y) / v.h, a = dx / (v.w * (1.12 - k)), gully = noise(a * 13 + 40, k * 2.2, 999, 34) - noise(a * 13 + 40.5, k * 2.2, 999, 34), old = noise(a * 9 + 70, k * 1.4 + 5, 999, 35);
          put(x, y, 5.1 - Math.pow(k, 0.6) * 2 - clamp(a * 2.2, -0.7, 0.9) * Math.min(1, k * 3) + gully * 2.4 * Math.min(1, 0.4 + k * 2) - (old > 0.62 ? 0.7 : 0));
        }
        if (h > 0) { edge[x] = Math.min(edge[x], HZ - h); side[x] = HZ - h; }
      }
      const dome = (x, y, rx, ry, h, l, p) => {                                   // a pancake: a flat, cracked top on a steep side
        for (let i = -rx; i <= rx; i++) {
          const e = Math.sqrt(1 - i * i / (rx * rx + 0.5)), a = Math.round(e * ry), s = Math.round(h * (1 - Math.pow(1 - e, 2.6)));
          for (let j = 0; j < s; j++) put(x + i, y + a - s + j + 1, l - 0.5 - i / rx * 0.8 - j / Math.max(1, s) * 0.6 + (noise((x + i) / 2.5, 1, 9999, 37) - 0.5) * 1.6);
          for (let j = -a; j <= a; j++) { cells((x + i) / 8, (y + j) / 3, 36); put(x + i, y + j - s, l + 1.7 - (i + rx) / rx * 0.35 - (c2 - c1 < 0.13 && p > 0.2 ? 1.2 : 0)); }
          put(x + i, y + a + 1, l - 2);
        }
      };
      const near = [], n = (w * H) | 0;
      for (let y = HZ; y < H + 2; y++) for (let x = 0; x < w; x++) {
        const p = (y - HZ) / deep, wx = (x - w / 2) / (p + 0.16) + 900, wz = Math.log(p + 0.16) * 7 + 40, e = noise(wx / 9, wz * 1.2, 9999, 38) - 0.5;
        cells(wx / 34 + e * 0.35, wz / 2.1 + e * 0.3, 39);
        const wd = (0.03 + 0.05 * clamp(p * 1.2, 0, 1)) * clamp(p * 7 - 0.7, 0, 1), gap = c2 - c1, haze = 5.5 - 3.1 * Math.pow(clamp(p, 0, 1.4), 0.55);
        let l = haze + (cid - 0.5) * 1.3 + (noise(wx / 13, wz * 1.1, 9999, 40) - 0.5) * 1.3 * clamp(p * 2, 0.2, 1);
        if (gap < wd) { l -= 0.7 + 1.9 * clamp(p * 1.3, 0, 1); if (y < H && Math.abs(x - v.x) < v.w * 1.1 && p < 1.1) near.push(y * w + x); }
        else if (gap < wd * 2.1) l += 0.75 * clamp(p * 1.5, 0, 1);
        put(x, y, l);
      }
      veins = Int32Array.from(near.filter(i => i < n));
      const D = M.tall ? [[0.9, 0.04, 21, 3, 7], [0.58, 0.13, 18, 3, 6], [0.06, 0.32, 27, 5, 9]] : [[0.63, 0.05, 23, 3, 6], [0.97, 0.1, 34, 4, 10], [0.05, 0.3, 36, 6, 11], [0.52, 0.27, 25, 4, 8]];
      for (const [x, p, rx, ry, h] of D) { const q = clamp(w / 320, 0.7, 1.2); dome(Math.round(x * w), Math.round(HZ + 3 + p * deep), Math.round(rx * q), ry, Math.round(M.low ? h * 0.6 : h * q), 4.9 - Math.pow(p, 0.6) * 3.2, p); }
      /* where lava runs: from the rim down the flank, each bend kept */
      paths = [[-0.5, -0.42, 0.9], [0.15, 0.12, 1], [0.9, 0.6, 0.8]].map(([x0, dir, far], k) => {
        const a = [], y0 = v.top, y1 = HZ + Math.round(deep * 0.12); let x = v.x + x0 * mouth;
        for (let y = y0; y < y0 + (y1 - y0) * far; y++) { const u = (y - y0) / (y1 - y0); x += dir * (0.35 + u * 1.9) + (noise(y / 5, k, 999, 41) - 0.5) * 1.5; a.push(Math.round(x), y); }
        return a;
      });
    }

    /* ---------------------------------------------------------------- sky */
    function clouds(g, t) {
      const { W: w, HZ } = M, o1 = (((t * K.sheets[0]) % WIDE) + WIDE) % WIDE | 0, o2 = (((t * K.sheets[1]) % WIDE) + WIDE) % WIDE | 0, f = st.flash, b = g.buf, a1 = sheet[0], a2 = sheet[1];
      for (let y = 0, i = 0; y < HZ; y++) {
        const r = y * WIDE;
        for (let x = 0; x < w; x++, i++) {
          let l = base[i] + a1[r + ((x + o1) & 511)] + a2[r + ((x + o2) & 511)];
          if (f > 0) { const dx = (x - st.lx) / 74, dy = (y - st.ly) / 34, q = 1 - dx * dx - dy * dy; if (q > 0) l += q * f * 2.6; }
          l += bay(x, y);
          b[i] = SKY[l < 0 ? 0 : l > 7 ? 7 : l | 0];
        }
      }
    }
    /** lightning, inside the cloud: a flash that falls off, a second weaker one, and a short bolt in it */
    function lightning(u) {
      if (u < 0 || u > 0.7) { st.flash = 0; return; }
      st.flash = u < 0.12 ? 1 : u < 0.3 ? 0.35 : u < 0.4 ? 0.7 : 0.7 * (1 - (u - 0.4) / 0.3);
    }
    function bolt(g) {
      if (st.flash < 0.65) return;
      let x = st.lx, y = st.ly - 14;
      for (let i = 0; i < 7; i++) { const nx = x + (hash(i, st.slot, 51) - 0.45) * 13, ny = y + 3 + hash(i, st.slot, 52) * 4; g.line(x, y, nx, ny, FL[5]); g.line(x + 1, y, nx + 1, ny, SK[3]); if (i === 3) g.line(nx, ny, nx - 8, ny + 6, SK[3]); x = nx; y = ny; }
    }

    /* --------------------------------------------------------------- rain */
    /** a curtain of rain from y0 that dries up at y1: n drops, k how much of it there is */
    function rain(g, t, cx, w, y0, y1, n, k, lit) {
      if (y1 <= y0 + 4) return;
      const T = V6.motion ? t : 3.3, h = y1 - y0;
      for (let y = Math.max(0, y0 - 6); y < y1; y++) {                         // the grey of it, streaked, thinner as it falls
        const u = clamp((y - y0) / h, 0, 1), half = w * (0.8 + 0.2 * u), sl = Math.round(-u * h * 0.12), thin = (1 - Math.pow(u, 1.7)) * k * clamp((y - y0 + 6) / 16, 0, 1);
        for (let x = Math.max(0, Math.round(cx - half)); x <= Math.min(M.W - 1, cx + half); x++) {
          const e = 1 - Math.abs(x - cx) / half, b = bay(x + sl, y);
          if (Math.min(0.7, 0.12 + (noise(x / 2.3 + 60, y / 30 - T * 0.9 + 400, 9999, 61) - 0.3) * 1.7) * Math.min(1, e * 2) * thin > b) { const c = u * 2.8 + bay(y, x) - 0.5; g.p(x + sl, y, c < 0.6 ? W[2] : c < 1.7 ? W[3] : W[4]); }
        }
      }
      for (let i = 0; i < n * k; i++) {
        const sp = 0.36 + hash(i, 1, 62) * 0.2, c = T * sp + hash(i, 2, 62), f = c - Math.floor(c), q = hash(i, Math.floor(c), 63), end = 0.8 + 0.2 * hash(i, Math.floor(c), 64);
        const x = Math.round(cx + (q * 2 - 1) * w * 0.92 - f * h * 0.12), y = Math.round(y0 + f * h), len = Math.round((h > 60 ? 9 : 6) * (1 - f * 0.45));
        if (f > end) continue;
        if (f > end - 0.05) { g.p(x - 1, y - 1, FL[5]); g.p(x + 1, y - 2, SK[3]); g.p(x, y - 4, SK[3]); g.p(x + 2, y - 5, SK[2]); continue; }       // gone: a wisp of steam
        for (let j = 0; j < len; j++) g.p(x + (j > len / 2 ? 1 : 0), y - j, lit ? (j < 3 ? P.cream : FL[4]) : j < 2 ? FL[5] : j < len * 0.6 ? SK[3] : y < M.HZ - 30 ? W[2] : SK[2]);
      }
    }
    function shower() {
      drop();
      if (!V6.motion) { const was = st.pour > 0; still(); if (!was) { st.pour = K.pour / 2; st.px = him.x; if (free()) him.act('venus-up'); } return; }
      if (st.pour < 0.8) { st.px = free() ? him.x : M.W * 0.45; st.pour = K.pour; } else st.pour = Math.max(st.pour, K.pour * 0.6);
      api.play('venus.hiss');
    }
    /** how hard it pours: in, on, out */
    const pouring = () => (st.pour <= 0 ? 0 : clamp(Math.min(st.pour / 1.1, (K.pour - st.pour) / 0.7 + (V6.motion ? 0.1 : 1)), 0, 1));

    /* ----------------------------------------------------------- umbrella */
    const UR = 19, UH = 14, CAN = new V6.Surface(UR * 2 + 3, UH + 6), eaten = new Float32Array(CAN.W * CAN.H);
    (function () {                                                             // when each spot of the cloth goes: from a few holes outward
      const at = [[-12, -4], [5, -10], [13, -3], [-3, -5], [-7, -11], [8, -2], [1, -13], [-17, -1], [17, 0]];
      for (let y = 0; y < CAN.H; y++) for (let x = 0; x < CAN.W; x++) {
        let e = 9; at.forEach(([a, b], i) => { e = Math.min(e, Math.hypot(x - UR - 1 - a, (y - UH - 1 - b) * 1.2) / 11 + i * 0.075); });
        eaten[y * CAN.W + x] = 0.04 + Math.min(0.94, e * 0.72 + hash(x, y, 65) * 0.1);
      }
    })();
    /** the canopy, k open, e eaten away (1: only the ribs are left) */
    function canopy(k, e) {
      const s = CAN, R = UR * (0.14 + 0.86 * k), h = UH * (1.25 - 0.25 * k);
      s.buf.fill(0);
      for (let y = 0; y < s.H; y++) {
        const up = UH + 1 - y;                                                 // px over the canopy's lower edge
        for (let x = 0; x < s.W; x++) {
          const dx = x - UR - 1, hw = up >= 0 ? R * Math.sqrt(Math.max(0, 1 - (up / h) * (up / h))) : R;
          if (up > h || Math.abs(dx) > hw) continue;
          const a = (Math.asin(clamp(dx / Math.max(1, hw), -1, 1)) / Math.PI + 0.5) * 6, gore = Math.min(5, Math.floor(a)), mid = Math.abs(a - gore - 0.5) * 2;
          if (up < 0 && -up > 2.2 * (1 - mid * mid) * k) continue;                 // each panel's hem hangs a little
          const rib = mid > 1 - 1.5 / Math.max(2, hw * 0.45), i = y * s.W + x, gone = e > eaten[i];
          if (gone && !rib) continue;
          const side = dx < -hw * 0.35 ? 0 : dx < hw * 0.45 ? 1 : 2;
          s.buf[i] = gone ? col(dx < 0 ? SL[8] : SL[6]) : e > eaten[i] - 0.05 ? col(e > eaten[i] - 0.02 ? PL[1] : W[2]) : col(gore % 2 ? [P.white, P.white, PL[6]][side] : [RED[3], RED[2], RED[1]][side]);
        }
      }
      return s;
    }
    /** the cloth, over the hand at (x, y), and then, in front of him, the pole ('held': his hand round it, 'thrown': nobody's) */
    function brolly(g, x, y, k, e, f, pole) {
      const top = y - 33, X = x - UR - 1 - f * 5;
      if (!pole) { const s = canopy(k, e); if (e < 0.7) ringed(g, s, X, top - 1); g.blit(s, X, top - 1); g.vl(x - f * 5, top - 3, 3, SL[3]); return; }
      const Y = top + Math.round(UH * (e > 0.6 ? 0.2 : 0.95));                  // seen under the cloth, or right up to the top once that is gone
      for (let q = Y; q < y + 4; q++) { const u = x - f * Math.round(5 * clamp((y - 6 - q) / 27, 0, 1)); g.p(u - 1, q, INK); g.p(u + 1, q, INK); g.p(u, q, q < y - 14 ? SL[7] : SL[8]); }
      g.r(x - 1, y + 3, 3, 3, INK); g.vl(x, y + 2, 4, W[3]); g.p(x + f, y + 6, W[3]); g.p(x + f * 2, y + 5, W[3]);                                      // the crook of the handle
      if (pole === 'thrown') return;
      const c = V6.leo.colours().skin; g.r(x - 1, y - 1, 3, 3, c[2]); g.hl(x - 1, y - 1, 3, c[3] || c[2]); g.hl(x - 1, y + 1, 3, c[1]);
    }
    function ringed(g, s, x, y) {
      for (let j = 0; j < s.H; j++) for (let i = 0; i < s.W; i++) if (s.buf[j * s.W + i]) {
        if (!(i && s.buf[j * s.W + i - 1])) g.p(x + i - 1, y + j, INK); if (!(i < s.W - 1 && s.buf[j * s.W + i + 1])) g.p(x + i + 1, y + j, INK);
        if (!(j && s.buf[(j - 1) * s.W + i])) g.p(x + i, y + j - 1, INK); if (!(j < s.H - 1 && s.buf[(j + 1) * s.W + i])) g.p(x + i, y + j + 1, INK);
      }
    }
    /** the ribs, thrown: over and over through thick air, down, and eaten too */
    const BONES = new V6.Surface(48, 48);
    function thrown(g, u) {
      const { Y } = M, f = st.uf, k = 1 - Math.exp(-u * 1.5), x = st.ux + f * 44 * k, y = Math.min(Y - 6, st.uy - 20 * Math.sin(Math.min(1, u / 1.1) * Math.PI) + 24 * Math.max(0, u - 0.5) * 1.1), down = y >= Y - 6;
      if (u === 0 || !st.bones) { BONES.buf.fill(0); brolly(BONES, 26, 38, 1, st.ue, 1, ''); brolly(BONES, 26, 38, 1, st.ue, 1, 'thrown'); st.bones = true; }
      if (u > 1.9 && bay(Math.round(u * 20), 0) > 2.9 - u) return;
      N.spin(g, BONES, x, y - (down ? 2 : 0), f * Math.min(u, 1.3) * 3.6, null);
    }
    function umbrella() {
      if (!free() && C.mode !== 'arrive') return;
      if (!V6.motion) { const was = st.umb >= 0; still(); if (!was && free()) { st.umb = UMB.gone + 0.3; st.pour = K.pour / 2; st.px = him.x; him.act('venus-peer'); } return; }
      if (st.umb >= 0 && st.umb < UMB.thrown + 1) return;                      // it is up already
      if (!free() || him.air) return;
      if (him.target !== null) him.stop();
      st.umb = 0; st.bones = false; api.play('umbrella');
    }
    /** something else to do: away with it at once */
    function drop() { if (holding()) { const q = hand(); st.ue = eaten01(st.umb); st.ux = q.x; st.uy = q.y; st.uf = him.facing; st.umb = UMB.thrown; st.pour = Math.min(st.pour, 1); } }
    /** he has it in his hand */
    const holding = () => st.umb >= 0 && st.umb < UMB.thrown;
    /** how far the acid has got with it */
    const eaten01 = u => clamp((u - UMB.eat) / (UMB.gone - UMB.eat), 0, 1) * 1.05;
    /** where his raised hand is */
    function hand() {
      const s = V6.leo.frame('astro', him.L.action === 'venus-peer' ? 'venus-peer' : 'venus-hold', 0, him.facing), h = s.meta && s.meta.hand ? s.meta.hand.n : [4, -24];
      him.box();
      return { x: him.L.x + (him.facing > 0 ? h[0] : -h[0]), y: him.L.y + h[1] };
    }
    function umbStep(dt) {
      if (st.umb < 0) return;
      const was = st.umb; if (V6.motion) st.umb += dt;
      const u = st.umb, L = him.L, on = a => { if (L.action !== a) him.act(a); };
      if (u < UMB.thrown) {
        if (!free()) { drop(); return; }
        if (was < UMB.eat - 0.3 && u >= UMB.eat - 0.3) { st.pour = K.pour + 0.2; st.px = him.x; api.play('venus.hiss'); }
        on(u < UMB.gone ? 'venus-hold' : u < UMB.look ? 'venus-peer' : 'venus-shrug');
        if (V6.motion && u > UMB.eat && u < UMB.gone && Math.floor(u * 9) !== Math.floor(was * 9)) { const q = hand(); puff(q.x + (hash(next, 1, 66) - 0.5) * 34, q.y - 26 - hash(next, 2, 66) * 10, (hash(next, 3, 66) - 0.5) * 5, -9, 0.9, 1, true); }
      } else if (was < UMB.thrown && was > 0) { const q = hand(); st.ue = 1.05; st.ux = q.x; st.uy = q.y; st.uf = him.facing; him.act('venus-toss'); }
      if (u > UMB.end) st.umb = -1;
    }

    /* ------------------------------------------------------------ volcano */
    function erupt() {
      const up = V6.motion && holding() && free(); drop(); if (up) him.act('venus-toss');
      if (!V6.motion) { const was = st.er >= 0; still(); if (!was) { st.er = 3.5; st.bx = near(44); if (free()) { him.facing = M.v.x - him.x; him.act('venus-duck'); } } return; }
      if (st.er >= 0 && st.er < K.er * 0.75) return;                           // it is still at it
      st.er = 0; api.play('venus.erupt');
    }
    const heat = e => (e < 0 ? 0 : e < 0.9 ? e / 0.9 * 0.5 : clamp(1.15 - (e - 0.9) / (K.er - 1.5), 0, 1));
    function glowUp(g, e, t) {                                                  // on the undersides of the clouds over it
      const { v } = M, k = heat(e); if (k <= 0) return;
      const rx = Math.round(v.w * 0.7), ry = Math.round(v.h * 1.15), y0 = Math.max(0, v.top - ry), a = sheet[0], o = (((t * K.sheets[0]) % WIDE) + WIDE) % WIDE | 0, f = 0.92 + 0.08 * Math.sin(e * 9);
      for (let x = Math.max(0, v.x - rx); x < Math.min(M.W, v.x + rx); x++) for (let y = y0; y < edge[x]; y++) {
        const dx = (x - v.x) / rx, dy = (y - v.top) / ry, q = 1 - Math.sqrt(dx * dx + dy * dy); if (q <= 0) continue;
        const n = (q * q * 3.4 + q * 0.5 - a[y * WIDE + ((x + o) & 511)] * 0.5) * k * f + bay(x, y) - 1;
        if (n > 0) { const i = y * M.W + x; g.buf[i] = LIT[g.buf[i]] || g.buf[i]; }
      }
    }
    /** ash: puffs that climb, are stopped by the weight of the air, and spread under it */
    function plume(g, e) {
      const { v, top } = M, lid = Math.max(top + 10, v.top - Math.max(20, v.h * 0.85));
      if (e < 0.8 || e > K.cool - 1) return;
      const out = clamp((e - K.er) / (K.cool - 1 - K.er), 0, 1);
      for (let i = 0; i < 46; i++) {
        const a = e - 0.8 - i * 0.12; if (a < 0) continue;
        const k = 1 - Math.exp(-a * 1.25), y = lerp(v.top, lid + (hash(i, 1, 71) - 0.5) * 7, k), s = Math.max(0, a - 0.9), d = i % 2 ? 1 : -1;
        const x = v.x + (hash(i, 2, 71) - 0.5) * 7 * (0.4 + k) + d * (v.w * 0.62) * (1 - Math.exp(-s * 0.32 * hash(i, 3, 71))), r = Math.round((3 + 6 * k + hash(i, 4, 71) * 3.5) * (M.low ? 0.6 : 1)), ry = Math.max(1, Math.round(r * (1 - 0.42 * clamp(s / 1.6, 0, 1))));
        const lvl = 1 - out * 1.15; if (lvl <= 0) continue;
        g.ell(x, y, r, ry, PL[2], lvl); g.ell(x - 1, y - 1, Math.max(1, r - 2), Math.max(1, ry - 1), W[2], lvl); g.ell(x - 1 - (r >> 2), y - 1 - (ry >> 2), Math.max(1, r >> 1), Math.max(1, ry >> 1), W[3], lvl);
        const under = clamp(1.1 - (v.top - y) / (v.h * 0.6), 0, 1) * heat(e); if (under > 0.15) g.ell(x, y + (ry >> 1), Math.max(1, r - 2), Math.max(1, ry >> 1), under > 0.6 ? FL[2] : FL[0], under * 0.8);
      }
    }
    function fountain(g, e) {
      const { v } = M, s = M.low ? 0.6 : 1;
      if (e < 0.85 || e > 6.4) return;
      const k = e < 4 ? 1 : 1 - (e - 4) / 2.4;
      for (let i = 0; i < 110; i++) {
        const T = 0.9 + hash(i, 1, 72) * 0.7, c = (e - 0.85) / T - hash(i, 2, 72), n = Math.floor(c), a = (c - n) * T;
        if (n < 0 || hash(i, n, 73) > k) continue;
        const vx = (hash(i, n, 74) - 0.5) * 56 * s, vy = (34 + hash(i, n, 75) * 46) * s * k, d = (1 - Math.exp(-a * 1.6)) / 1.6, x = Math.round(v.x + (hash(i, n, 76) - 0.5) * v.cut + vx * d), y = Math.round(v.top - vy * d * 1.5 + 27 * s * a * a);
        if (y > edge[clamp(x, 0, M.W - 1)] + 5) continue;
        const h = clamp(6 - Math.floor(a / T * 5), 1, 6); g.p(x, y, HOT[h]); if (h > 3) { g.p(x + 1, y, HOT[h - 1]); g.p(x, y + 1, HOT[h - 1]); }
      }
      for (let y = 0; y < 5; y++) for (let x = -v.cut + 1; x < v.cut; x++) if (bay(v.x + x, v.top + y) < k * 1.1 - y * 0.12) g.p(v.x + x, v.top - 1 + y, HOT[clamp(6 - y - (Math.abs(x) >> 2), 2, 6)]);
    }
    /** three tongues, each creeping down its path, bright where it is newest */
    function lava(g, e) {
      if (e < 1.1) return;
      const age = clamp((e - K.er + 1) / (K.cool - K.er - 1), 0, 1);
      paths.forEach((a, k) => {
        const n = a.length / 2, f = n * V6.ease.outQuad(clamp((e - 1.1 - k * 0.5) / 5, 0, 1));
        for (let i = 0; i < f; i++) {
          const x = a[i * 2], y = a[i * 2 + 1], q = 1 - (f - i) / 26, w = 1 + Math.round(i / n * 2.2) + (f - i < 5 && f < n ? 1 : 0), pulse = Math.sin(i * 0.5 - e * 5) * 0.6;
          for (let j = -w; j <= w; j++) {
            const X = x + j, b = bay(X, y); if (X < 0 || X >= M.W || b < age * 1.2 - 0.2) continue;
            const l = (Math.abs(j) === w ? 1.6 : 3.6) + Math.max(0, q) * 2 + pulse - age * 4.6 + b;
            g.p(X, y, l < 0 ? W[1] : HOT[clamp(Math.floor(l), 0, 6)]);
          }
        }
      });
    }
    /** the cracks in the plain light up toward it */
    function cracks(g, e) {
      const k = clamp((e - 1) / 1.5, 0, 1) * clamp((K.er + 1.6 - e) / 3, 0, 1); if (k <= 0) return;
      const { W: w, v, HZ, Y } = M;
      for (let i = 0; i < veins.length; i++) {
        const q = veins[i], x = q % w, y = (q / w) | 0, d = 1 - Math.abs(x - v.x) / (v.w * 0.95), l = k * d * 4.2 - (y - HZ) / (Y - HZ) * 1.7 + bay(x, y) - 0.6;
        if (l > 0.4) g.buf[q] = HOT[clamp(Math.floor(l) + 1, 1, 5)];
      }
    }
    /* bombs: when, from the mouth to where (share of the width, rows over his feet); the last one is his */
    const BOMBS = [[1.2, 0.06, 0.55], [1.7, 0.46, 0.75], [2.3, 0.16, 0.3], [3, 0.57, 0.5], [2.7, null, 0.1]], FLY = 2.1;
    const bombX = b => (b[1] === null ? st.bx : b[1] * M.W);
    function bombs(g, e) {
      const { v, HZ, Y } = M;
      for (let i = 0; i < BOMBS.length; i++) {
        const b = BOMBS[i], a = e - b[0]; if (a < 0 || a > FLY + 3) continue;
        const X = bombX(b), Yy = Y - 3 - (Y - HZ) * b[2], u = Math.min(1, a / FLY), at = q => [lerp(v.x, X, 1 - Math.pow(1 - q, 1.4)), lerp(v.top, Yy, q * q) - Math.sin(q * Math.PI) * v.h * 0.72];
        const r = Math.round((0.6 + 2 * u) * (1.35 - b[2] * 0.7));
        if (u < 1) {
          for (let j = 7; j > 0; j--) { const q = u - j * 0.028; if (q > 0) { const [x, y] = at(q), z = j > 4 ? 1 : 2, X = Math.round(x), Z = Math.round(y); if (bay(X, Z) < 1.1 - j * 0.09) g.r(X, Z, z, z, j > 4 ? W[2] : j > 2 ? PL[2] : FL[0]); } }
          const [x, y] = at(u); g.ell(x, y, r + 1, r + 1, INK); g.ell(x, y, r, r, FL[1]); g.ell(x, y, Math.max(0, r - 1), Math.max(0, r - 1), FL[3]); g.p(Math.round(x) - 1, Math.round(y) - 1, FL[5]);
        } else {                                                               // it lies there and goes dark
          const c = (a - FLY) / 3, y = Math.round(Yy), x = Math.round(X); g.ell(x, y + 1, r + 2, 1, PL[1], 0.8); g.ell(x, y, r + 1, r, INK); g.ell(x, y, r, Math.max(1, r - 1), c < 0.25 ? FL[2] : c < 0.5 ? FL[1] : c < 0.75 ? FL[0] : W[1]); if (c < 0.4) g.p(x - 1, y - 1, FL[4]);
        }
      }
    }
    /** a spot d px from him, on the side with more room */
    const near = d => clamp(him.x + (him.x > M.W * 0.5 ? -d : d), 10, M.W - 10);
    function erStep(dt) {
      if (st.er < 0) return;
      const was = st.er; if (V6.motion) st.er += dt;
      const e = st.er, L = him.L, on = free() && him.mode === 'ground' && !holding(), at = q => was < q && e >= q;
      if (at(2.65)) st.bx = near(on && !L.busy ? 4 : 44);
      if (at(0.25) && on) { if (him.target !== null) him.stop(); him.facing = M.v.x - him.x; L.emote('!'); }
      if (at(1.9) || at(3.7)) { st.lx = M.v.x + (at(1.9) ? -16 : 22); st.ly = M.v.top - M.v.h * 0.4; st.t2 = 0; api.play('venus.thunder', { gain: 0.7 }); }
      if (e > 1 && e < 3 && on && him.target === null && !L.busy && L.action !== 'venus-duck') him.act('venus-duck');
      if (at(3) && on) { if (L.action === 'venus-duck') L.set('idle'); if (Math.abs(him.x - st.bx) < 20) { const d = st.bx < M.W * 0.5 ? 1 : him.x > st.bx + 6 && him.x < M.W - 40 ? 1 : -1; him.set({ speed: K.run }); him.goTo(st.bx + d * 34, () => { him.set({ speed: K.walk }); him.facing = -d; if (st.er >= 0 && st.er < 6) him.act('venus-duck'); }); } }
      for (const b of BOMBS) if (at(b[0] + FLY)) { const X = bombX(b), y = M.Y - 3 - (M.Y - M.HZ) * b[2]; for (let i = 0; i < 6; i++) puff(X, y, (i - 2.5) * 6, -5 - hash(i, 1, 77) * 8, 1.5, 2); if (V6.motion) st.jolt = 0.25; }
      if (e >= 6 && L.action === 'venus-duck' && !L.busy) L.set('idle');
      if (e > K.cool) st.er = -1;
    }

    /* ---------------------------------------------------------------- him */
    function puff(x, y, vx, vy, T, r, pale) { const b = bits[next = (next + 1) % bits.length]; b.on = true; b.x = x; b.y = y; b.vx = vx; b.vy = vy; b.t = 0; b.T = T; b.r = r; b.pale = !!pale; }
    him.onStep = (x, f) => { puff(x - f * 3, M.Y - 1, -f * 5, -4, 1.4, 1); };
    him.onLand = x => { for (let i = 0; i < 6; i++) puff(x + (i - 2.5) * 2, M.Y - 1, (i - 2.5) * 6, -5, 1.6, 2); };
    function walk(x) {
      if (C.mode === 'arrive') { st.next = x; return; }                        // he is still inside: as soon as he is out
      if (!free()) return;
      st.held = 0; drop(); if (!V6.motion) { still(); if (Math.abs(x - him.x) > 1) him.facing = x - him.x; }
      him.set({ speed: K.walk }); him.goTo(Math.round(x));
    }
    /** motion off: back to how it was before the last click */
    function still() { st.pour = 0; st.umb = -1; st.er = -1; if (!C.aboard) { him.z = 0; him.L.set('idle'); } }
    function mind() {
      const L = him.L;
      if (L.action === 'walk') L.action = 'venus-walk';                          // the same steps, leaning
      if (holding() || !free() || him.mode !== 'ground') return;
      const quiet = him.target === null && !L.busy;
      if (st.held && quiet && (st.held > 0 ? him.x < him.o.max : him.x > him.o.min)) him.goTo(st.held > 0 ? him.o.max : him.o.min);
      else if (quiet && st.er < 0 && st.pour > 0.6 && st.pour < K.pour - 0.6 && Math.abs(st.px - him.x) < 22) { if (L.action !== 'venus-up') him.act('venus-up'); }
      else if (quiet && L.action === 'venus-up' && (V6.motion || st.pour <= 0)) L.set('idle');
    }

    /* he and the ship are drawn on the side first: this light, and this air, do things to them */
    const box = new V6.Surface(112, 96);
    let hull = null;
    function drawHim(g, dy) {
      const L = him.L; him.box();
      const bx = L.x - 56, by = L.y - 84, e = st.press, kx = 1 - 0.2 * e, ky = 1 + 0.05 * e;
      box.buf.fill(0); box.ox = -bx; box.oy = -by;
      him.draw(box, { shadow: false, outline: S.me.on ? P.cream : null });
      const d = L.drawn; if (d) { d.x += bx; d.y += by; d.ax += bx; d.ay += by; }
      for (let j = 0; j < box.H; j++) {
        const Y = by + j + dy, sj = e ? Math.round(84 - (84 - j) / ky) : j; if (Y < 0 || Y >= g.H || sj < 0 || sj >= box.H) continue;
        for (let i = 0; i < box.W; i++) {
          const si = e ? Math.round(56 + (i - 56) / kx) : i, X = bx + i; if (X < 0 || X >= g.W || si < 0 || si >= box.W) continue;
          const v = box.buf[sj * box.W + si]; if (v) g.buf[Y * g.W + X] = WARM[v] || v;
        }
      }
    }
    /** a dent: px in from the side at (rows down the hull), out again with a pop */
    function dent(u) { return u < 0 || u > 2.1 ? 0 : u < 0.12 ? 2 : u < 0.2 ? 4 : u < 1.7 ? 3 : u < 1.78 ? -1 : 0; }
    function drawShip(g, t, dt, dy) {
      const { H } = M, x0 = C.x - 30, y0 = Math.max(0, C.y - C.lift - 74) | 0, y1 = H;
      if (!hull || hull.H !== H) hull = new V6.Surface(60, H);
      hull.buf.fill(0); hull.ox = -x0;
      C.draw(hull, t, dt);
      const red = clamp(st.stay / K.glow, 0, 1) * 1.1, D = V6.motion ? dent(st.dent) : 0, side = st.slot % 2 ? 1 : -1, yd = C.y - 31;
      for (let y = y0; y < y1; y++) {
        const Y = y + dy; if (Y < 0 || Y >= H) continue;
        const v = clamp((y - (C.y - C.lift - 66)) / 66, 0, 1), s = D && C.mode === 'stand' ? Math.round(D * Math.max(0, 1 - Math.pow((y - yd) / 9, 2))) : 0;
        let a = 0, b = 59; if (s) { while (a < 60 && !hull.buf[y * 60 + a]) a++; while (b > 0 && !hull.buf[y * 60 + b]) b--; }
        for (let i = 0; i < 60; i++) {
          let q = i;
          if (s) { if (side < 0) { if (i < a + s && i >= a - 2) q = i < a + s && s > 0 ? -1 : a; else if (i < a + 13) q = a + Math.floor((i - a - s) * 13 / (13 - s)); } else if (i > b - s && i <= b + 2) q = -1; else if (i > b - 13) q = b - Math.floor((b - i - s) * 13 / (13 - s)); }
          const c = q < 0 || q > 59 ? 0 : hull.buf[y * 60 + q], X = x0 + i; if (!c || X < 0 || X >= g.W) continue;
          g.buf[Y * g.W + X] = (red * (0.35 + v * 0.9) > bay(X, Y) + 0.12 ? GLOW[c] : WARM[c]) || c;
        }
      }
      if (D > 1 && C.mode === 'stand') { const x = C.x + side * 6; for (const [i, j] of [[0, -5], [-1, -3], [0, -1], [-1, 1], [0, 3], [1, 5]]) g.p(x + i * side, yd + j + dy, PL[4]); }
    }
    function shadow(g, x, y, w, k) {                                             // light from everywhere: only a soft dark patch under things
      for (let j = -1; j <= 2; j++) for (let i = -w - 3; i <= w + 3; i++) { const q = 1 - Math.hypot(i / (w + 3), j / 2.6); if (q * 1.8 * k > bay(x + i, y + j) && y + j < M.H && x + i >= 0 && x + i < M.W) g.p(x + i, y + j, q > 0.45 ? PL[0] : PL[1]); }
    }

    /* -------------------------------------------------------------- frame */
    function frame(g, t, dt) {
      const { W: w, H, HZ, Y, v } = M, m = V6.motion;
      if (C.aboard) { him.x = C.x; him.L.x = C.x; }                             // he steps out from where the ship stands
      if (!m && !C.aboard && him.mode !== 'ground' && him.mode !== 'free') him.land(him.x);
      if (st.next !== null && free()) { const x = st.next; st.next = null; walk(x); }
      if (m) { st.stay += dt; if (st.pour > 0) { st.pour = Math.max(0, st.pour - dt); st.px = V6.approach(st.px, him.x, 1.4, dt); } }
      umbStep(dt); erStep(dt); mind();
      weather(dt);

      clouds(g, m ? t : 40);
      bolt(g);
      const e = st.er, jolt = m && ((e > 0 && e < 2.6) || st.jolt > 0), dx = jolt ? Math.round(Math.sin(t * 71)) : 0, dy = jolt ? Math.round(Math.sin(t * 53)) : 0;
      if (st.jolt > 0) st.jolt -= dt;
      glowUp(g, e, m ? t : 40); plume(g, e);
      land1(g, dx, dy);
      if (S.volcano.on) for (let x = Math.max(1, Math.round(v.x - v.w * 0.62)); x < Math.min(w - 1, v.x + v.w * 0.62); x++) { const y = side[x], q = side[x - 1]; g.vl(x, Math.min(y, q) - 1, Math.abs(y - q) + 1, P.cream); }
      if (e >= 0) { cracks(g, e); lava(g, e); fountain(g, e); }
      const R = M.rain, k = pouring();
      rain(g, t, R.x, R.w, R.y0, R.y1, 34, S.rain.on ? 1 : 0.85, S.rain.on);
      if (k > 0) {
        const y1 = low(), h = y1 - Math.max(M.top, 12); rain(g, t * 1.35, st.px + Math.round(h * 0.09), 25, y1 - h, y1, 130, k, false);
        if (m && dt && hash(st.tick = (st.tick || 0) + 1, 5, 84) < k * dt * 18) puff(st.px + (hash(st.tick, 6, 84) - 0.5) * 44, y1 - hash(st.tick, 7, 84) * 6, (hash(st.tick, 8, 84) - 0.5) * 8, -9, 1, 1, true);
      }
      if (e >= 0) bombs(g, e);                                                  // they all come down farther off than he stands
      him.update(dt, t);
      if (C.mode !== 'gone') shadow(g, C.x, C.y, 17, clamp(1 - C.lift / 40, 0, 1));
      drawShip(g, t, dt, dy);
      if (st.umb >= UMB.thrown) thrown(g, st.umb - UMB.thrown);
      if (!C.aboard) {
        shadow(g, him.L.x, Y, 6, clamp(1 - him.z / 20, 0.3, 1));
        const u = st.umb, up = holding(), q = up ? hand() : null, k = u < 0.12 ? 0 : V6.ease.outBack(clamp((u - 0.12) / (UMB.open - 0.1), 0, 1)), eat = eaten01(u);
        if (up) brolly(g, q.x, q.y + dy, k, eat, him.facing, '');
        drawHim(g, dy);
        if (up) brolly(g, q.x, q.y + dy, k, eat, him.facing, 'held');
      }
      if (C.mode === 'lift' && m && dt && C.t < 0.8) for (let i = 0; i < 2; i++) puff(C.x + (hash(next, 1, 78) - 0.5) * 16, C.y - 1, (hash(next, 2, 78) - 0.5) * 70, -3, 1.6, 3);
      air(g, t, dt);
      seat();
    }
    /** where the shower dries up: a hand above his helmet, or on the umbrella */
    function low() { him.box(); const hd = him.head(); return st.umb >= 0 && st.umb < UMB.gone && st.umb > UMB.open ? hd.y - 17 : hd.y - 7; }
    function land1(g, dx, dy) {
      const w = M.W, H = M.H, s = land.buf, b = g.buf, y0 = Math.max(0, M.v.y - 4);
      for (let y = y0; y < H; y++) {
        const r = Math.max(y0, Math.min(H + 1, y - dy)) * w;
        if (y > M.HZ + 1 && !dx) { b.set(s.subarray(r, r + w), y * w); continue; }
        for (let x = 0; x < w; x++) { const c = s[r + clamp(x - dx, 0, w - 1)]; if (c) b[y * w + x] = c; }
      }
    }
    /** once in every slot: a flash in the clouds, a dent in the hull, a squeeze for him */
    function weather(dt) {
      if (!V6.motion) { st.flash = 0; st.press = 0; st.dent = -1; return; }
      st.clock = (st.clock || 0) + dt;
      const n = Math.floor(st.clock / K.slot), u = st.clock - n * K.slot;
      if (n !== st.slot) st.slot = n;
      const at = q => u >= q && u - dt < q && dt > 0;
      if (at(6)) { st.lx = Math.round(M.W * (0.12 + 0.76 * hash(n, 1, 81))); st.ly = Math.round(lerp(M.top + 14, M.HZ * 0.6, hash(n, 2, 81))); st.t2 = 0; api.play('venus.thunder', { gain: 0.5, pan: st.lx / M.W * 1.6 - 0.8 }); }
      if (st.t2 !== undefined && st.t2 >= 0) { lightning(st.t2); st.t2 += dt; if (st.t2 > 0.8) { st.t2 = -1; st.flash = 0; } }
      st.dent = u - 3;
      if (C.mode === 'stand') { if (at(3)) api.play('suit.land', { rate: 0.55, gain: 0.7 }); if (at(4.7)) api.play('suit.land', { rate: 1.5, gain: 0.5 }); }
      if (free() && C.mode === 'out' && C.t < 0.7) st.press = C.t < 0.12 ? C.t / 0.12 : 1;                       // the air closes on him as he steps out
      else { const q = u - 9.5; st.press = st.umb < 0 && st.er < 0 && !him.busy && q > 0 && q < 0.9 ? (q < 0.1 ? 0.6 : q < 0.7 ? 1 : 0.4) : 0; }
    }
    function air(g, t, dt) {
      for (const b of bits) {
        if (!b.on) continue;
        b.t += dt; if (b.t > b.T || !V6.motion) { b.on = false; continue; }
        const u = b.t / b.T, q = Math.exp(-2.2 * dt); b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= q; b.vy = b.vy * q;
        g.ell(Math.round(b.x), Math.round(b.y), b.r + Math.round(u * 2), Math.max(1, b.r - 1 + Math.round(u)), b.pale ? (u < 0.5 ? SK[3] : SK[2]) : u < 0.4 ? W[4] : W[3], 0.95 - u * 0.9);
      }
      for (let i = 0; i < 16; i++) {                                              // motes, in no hurry
        const s = 3 + hash(i, 1, 83) * 4, x = (hash(i, 2, 83) * M.W + t * s) % (M.W + 8) - 4, y = M.HZ + 6 + hash(i, 3, 83) * (M.H - M.HZ - 8) - 18 * hash(i, 4, 83) + Math.sin(t * 0.6 + i) * 3;
        g.p(Math.round(x), Math.round(y), i % 3 ? W[4] : SK[1]); if (i % 4 === 0) g.p(Math.round(x) + 1, Math.round(y), W[3]);
      }
    }
    function seat() {
      const { v, rain: R } = M, x0 = Math.max(0, v.x - v.w * 0.34), x1 = Math.min(R.x - R.w - 2, v.x + v.w * 0.34);
      const k = M.tall ? 0.64 : 0.84, y0 = M.tall && M.W < 240 ? Math.min(R.y1 - 40, Math.max(R.y0, 124)) : R.y0;     // on a tall stage: room for the cards, clear of him and of the site's keys
      S.volcano.seat((x0 + x1) / 2, v.top + v.h * k / 2, Math.round(x1 - x0), Math.round(v.h * k) + 4);
      S.rain.seat(R.x - 2, (y0 + R.y1) / 2, R.w * 2, R.y1 - y0);
      const b = him.box(), up = holding(), yb = b.y + b.h / 2, yt = up ? hand().y - 38 : b.y - b.h / 2;      // the umbrella is his too: his card stands over it
      S.me.seat(b.x, (yt + yb) / 2, up ? 44 : b.w, Math.round(yb - yt), free());
    }

    /* -------------------------------------------------------------- input */
    function pointer(p) {
      if (p.type === 'down' && !p.ui && M && p.y > M.HZ + 2) walk(p.x);
      else if (p.type === 'move' && him.L.action === 'idle') him.L.lookAt(p.x, p.y);
      else if (p.type === 'leave') him.L.lookAt(null);
    }
    function key(ev) {
      const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
      if (ev.key === 'ArrowUp') { if (free() && !ev.repeat) { drop(); him.jump(1); } return true; }
      if (!d) return false;
      if (!free()) return true;
      if (!V6.motion) { walk(him.x + d * 20); return true; }
      if (st.held !== d) { st.x0 = him.x; walk(d > 0 ? him.o.max : him.o.min); st.held = d; }
      return true;
    }
    function keyup(ev) {
      if (!st.held || ev.key !== (st.held > 0 ? 'ArrowRight' : 'ArrowLeft')) return false;
      const d = st.held; st.held = 0;
      if (free() && him.target !== null) { if (Math.abs(him.x - st.x0) < 6) walk(st.x0 + d * 8); else him.stop(); }
      return true;
    }
    /* a key let go in another window, or over the keys at the top, is never heard of */
    addEventListener('blur', () => { if (st.held) keyup({ key: st.held > 0 ? 'ArrowRight' : 'ArrowLeft' }); });
    function reset() {
      Object.assign(st, { pour: 0, umb: -1, er: -1, stay: 0, press: 0, held: 0, next: null, flash: 0, slot: -1, clock: 0, t2: -1, dent: -1, jolt: 0, bones: false, bx: 0, lx: 0, ly: 0 });
      for (const b of bits) b.on = false;
      him.L.emote(null); him.L.lookAt(null);
    }
    return {
      layout, frame, pointer, key, keyup,
      empty: (g, t) => { st.umb = -1; frame(g, t, 0); },       // without him, so without his umbrella
      enter: () => { reset(); C.reset(); him.set({ speed: K.walk }); him.facing = -1; C.arrive(M.rest); },
      leave: () => { reset(); him.stop(); him.land(M.rest); C.reset(); him.set({ speed: K.walk }); },
      rect: () => ({ x: C.x - 19, y: C.y - 66, w: 38, h: 66 }),
      _st: st
    };
  } });
})();
