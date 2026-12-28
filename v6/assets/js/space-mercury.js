'use strict';
/* v6 · space-mercury.js: Mercury. He lands on the terminator, the line between
   day and night, and the whole picture is that line: a huge Sun low in a black
   sky (no air, so the sky is black by day) over bleached, cracked ground on the
   left, frost in the crater floors under the stars on the right, a long scarp
   along the horizon.

   How warm he is depends on one thing, where he stands (heat(x), -1 to 1), so
   the same happens however he got there: a click on the ground, the arrow keys,
   or the two craters (the spots 'day' and 'night').
     day     the suit warms up, he sweats, fans himself, his boots smoke, he hops
             from foot to foot, and after K.wait seconds he runs back
     night   his helmet lamp comes on and shows what is there, his visor frosts
             over, icicles grow on the pack, he shivers, and he runs back
   The thermometer on his pack has the metal in it: by day mercury boils (it
   does, at 357 degrees C), by night it freezes solid (at -39).

   The ground is light, not paint: each pixel keeps how bright it is by day and
   by night and where the line passes it (day, nite, pos), and light() turns that
   into colours again whenever the line has crept on by a pixel. What has to be
   lit or shaded on top of it (shadows, his lamp) works from the same levels. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.place || !V6.space.craft) return;
  const N = V6.space, A = N.art, { noise, ramp } = A;
  const { clamp, lerp, hash, rng, bay, col } = V6, P = V6.PAL;
  const SL = P.slate, PL = P.plum, FL = P.flame, SK = P.skin, RED = P.groton, TP = P.topic, LN = P.ladder.night, LD = P.ladder.dusk, INK = P.ink;

  const K = {
    walk: 26, run: 46,         // px a second: there, and back again in a hurry
    warm: 1.5,                 // how fast his body follows the ground's temperature (1/s)
    on: 0.42,                  // |heat| at which it gets to him
    wait: 3,                   // s he stands it
    span: 58,                  // px over which day turns into night
    creep: 0.12, far: 12,      // px a second the line moves into the night, and how far it gets
    sunN: 10, sunFps: 5,       // frames of the Sun's loop
    flare: 2.8, strike: 8      // s a flare lasts; s between two small impacts on the night side
  };
  /* night to day, by lightness */
  const GR = ramp(LN[0], LN[1], LN[2], LN[4], LN[6], PL[2], PL[3], PL[4], PL[5], PL[6], PL[7], FL[5]);
  const LAMP = ramp(LN[2], LN[5], SL[2], SL[3], SL[5], SL[6], SL[7], SL[8], SL[9]);
  const SUN = ramp(P.flameDeep, FL[0], FL[1], FL[2], FL[3], FL[4], FL[5]);
  const FROST = ramp(LN[6], TP.rink[0], SL[4], SL[6], SL[8]);
  const mapOf = (...a) => { const m = {}; for (let i = 0; i < a.length; i += 2) m[col(a[i])] = col(a[i + 1]); return m; };
  /* the suit in the heat (two steps) and in the dark */
  const HOT1 = mapOf(SL[9], FL[5], SL[8], P.white, SL[7], PL[6], SL[6], PL[5], SL[5], PL[4]);
  const HOT2 = mapOf(SL[9], FL[5], SL[8], FL[4], SL[7], LD[5], SL[6], LD[4], SL[5], LD[3]);
  const COLD = mapOf(SL[9], SL[7], SL[8], SL[6], SL[7], SL[5], SL[6], SL[4], SL[5], SL[3], RED[3], RED[2], RED[2], RED[1], TP.rink[2], TP.rink[1]);

  /* his two moods */
  const fan = (o, y) => Object.assign({ an: [[4, 0], [8, -6 + y]], af: [[-2, 1], [-5, 3 - y]], hn: 'open', hf: 'open', mouth: 'open', ey: 'h' }, o);
  const UPN = { ln: [[-2, -12], [0, -9], [-2, -8]], fn: 'up' }, UPF = { lf: [[2, -12], [4, -9], [2, -8]], ff: 'up' };
  V6.leo.defineAction('mercury-hot', { loop: true, still: 0, frames: [
    Object.assign({ d: 120 }, fan(UPN, 0)), Object.assign({ d: 80, up: 4 }, fan(Object.assign({}, UPN, UPF), 3)),
    Object.assign({ d: 120, fl: 'r1' }, fan(UPF, 5)), Object.assign({ d: 80, up: 4, fl: 'r2' }, fan(Object.assign({}, UPN, UPF), 2))
  ] });
  const hug = o => Object.assign({ b: [0, 1], h: [0, 1], an: [[1, 3], [5, 1]], af: [[-1, 3], [-4, 1]], wide: 1, ey: 'c', mouth: 'open' }, o);
  V6.leo.defineAction('mercury-cold', { loop: true, still: 0, frames: [
    hug({ d: 70 }), hug({ d: 70, b: [1, 1], mouth: null }), hug({ d: 70, fl: 'r1' }), hug({ d: 70, b: [-1, 1], mouth: null }), hug({ d: 70, ey: 'h' }), hug({ d: 70, b: [1, 1], mouth: null, ey: 'h' })
  ] });
  V6.leo.defineAction('mercury-phew', { loop: false, then: 'idle', still: 1, frames: [
    { d: 140, b: [0, 1], an: [[2, 0], [4, -5]] }, { d: 260, an: [[2, -3], [5, -8]], h: [0, 1], ey: 'c' }, { d: 260, an: [[1, -3], [2, -8]], h: [0, 1], ey: 'c' },
    { d: 300, b: [0, 2], an: [[1, 3], [3, 6]], hn: 'open', ey: 'c', mouth: 'open', wide: 1 }, { d: 160, b: [0, 1] }
  ] });

  /* the nearest and second nearest of scattered points: cracks run where they are equally far */
  let c1 = 0, c2 = 0;
  function cells(x, y, seed) {
    const xi = Math.floor(x), yi = Math.floor(y);
    c1 = 9; c2 = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const dx = xi + i + hash(xi + i, yi + j, seed) - x, dy = yi + j + hash(xi + i, yi + j, seed + 1) - y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < c1) { c2 = c1; c1 = d; } else if (d < c2) c2 = d;
    }
  }

  N.place('mercury', { up: 'solar', bed: 'amb.mercury', create(api) {
    let M = null, term = 0, lit = -1e9;
    let sky = null, land = null, day = null, nite = null, pos = null, lev = null, ice = null, crest = null, glints = [], suns = [];
    const him = api.astronaut({ g: 0.38, speed: K.walk, shadow: null });
    const st = { body: 0, frost: 0, wait: 0, home: false, held: 0, x0: 0, flare: -1, visor: 0, lamp: 0, creep: 0, sweat: 0, smoke: 0, side: 0, next: null, was: 0 };
    const bits = [], steps = [];                       // sweat, smoke, sparks; his footprints
    for (let i = 0; i < 48; i++) bits.push({ k: 0, x: 0, y: 0, vx: 0, vy: 0, t: 0, T: 1, f: 0, c: 0 });
    let next = 0, prints = 0;
    for (let i = 0; i < 90; i++) steps.push({ x: 0, y: 0, f: 1 });

    const S = {
      sun: api.spot('sun', { on: flare }),
      day: api.spot('day', { on: () => walk(M.hotX) }),
      night: api.spot('night', { on: () => walk(M.coldX) })
    };
    const C = N.craft(api, { kind: 'ship', him });
    S.me = api.spot('me', { on: () => { if (free()) { st.home = false; him.jump(1); } } });
    C.pace = 24;
    const free = () => !C.aboard && (C.mode === 'stand' || C.mode === 'out');
    /** how warm the ground is where he stands: 1 noon, -1 midnight */
    const heat = x => clamp((term - x) / M.reach, -1, 1);

    /* ------------------------------------------------------------- layout */
    function layout(lo) {
      const { W, H, top, bot, fh, tall } = lo, low = fh < 110;
      const Y = Math.round(bot - (tall ? fh * 0.17 : low ? 7 : fh * 0.13));
      const HZ = Math.round(Y - (tall ? Math.min(104, fh * 0.26) : low ? 36 : fh * 0.29));
      const r = Math.round(tall ? W * 0.23 : low ? 22 : clamp(W * 0.115, 26, 46));
      const m = { W, H, HZ, Y, top, tall, low, r, sx: Math.round(W * (tall ? 0.23 : 0.175)), sy: Math.round(HZ - r * 0.5), line: Math.round(W * 0.55), reach: W * 0.34 };
      m.hotX = Math.round(W * 0.2); m.coldX = Math.round(W * (tall ? 0.77 : 0.76)); m.rest = Math.round(W * (tall ? 0.42 : 0.46));
      const cy = Y - Math.round((Y - HZ) * (tall ? 0.36 : 0.44)), rx = Math.round(W * (tall ? 0.15 : 0.1));
      m.pits = {
        day: { x: Math.round(W * (tall ? 0.23 : 0.25)), y: cy, rx, ry: Math.max(5, Math.round(rx * 0.27)) },
        night: { x: Math.round(W * (tall ? 0.83 : 0.82)), y: cy, rx: Math.round(rx * 1.1), ry: Math.max(5, Math.round(rx * 0.3)), ice: true }
      };
      M = m;
      him.set({ y: Y, min: 13, max: W - 13 });
      him.x = clamp(him.x, 13, W - 13);
      C.x = Math.round(W * (tall ? 0.64 : 0.575)); C.y = Y - (low ? 2 : 5);
      build(); lit = -1e9; prints = 0;
      if (him.mode === 'ground' && !C.aboard) { if (C.mode === 'board') { C.reset(); C.leave(); } else him.stop(); }      // on his way to the ship: he goes on, to where it is now
    }
    /** where the Sun's light goes on the ground at (x, y): away from the point under it */
    function away(x, y, out) { const dx = x - M.sx, dy = y - M.HZ + 9, l = Math.hypot(dx, dy) || 1; out[0] = dx / l; out[1] = dy / l; return out; }

    /** what stands still: the sky, and what each pixel of the ground is by day and by night */
    function build() {
      const { W, H, HZ, Y, sx, r } = M, n = W * H, R = rng(19), mx = W / 2, deep = Y - HZ;
      const q = A.sky(W, H, { seed: 31, haze: 0.42, stars: 170, key: 'mercury', cols: [LN[0], LN[0], LN[1], LN[2]] });
      sky = q.buf.slice(); suns = [];
      const MW = ramp(LN[2], LD[0], TP.music[0], LN[6]), ca = Math.cos(-0.62), sa = Math.sin(-0.62), ox = W * (M.tall ? 0.7 : 0.78), oy = M.top + (HZ - M.top) * 0.42;
      for (let y = 0; y < HZ; y++) for (let x = 0; x < W; x++) {          // the Milky Way, over the night side
        const dx = x - ox, dy = y - oy, u = dx * ca - dy * sa, v = dx * sa + dy * ca, e = Math.abs(v) / (15 + noise(u / 17 + 40, 2, 999, 8) * 12);
        if (e > 1) continue;
        const k = (1 - e) * 2.4 + (noise(u / 10 + 60, v / 4 + 60, 999, 9) - 0.55) * 3.4 - Math.abs(u) / (W * 0.4) - clamp((sx + r * 2.8 - x) / 14, 0, 9) + bay(x, y) - 0.2;
        if (k >= 1) sky[y * W + x] = MW[Math.min(3, Math.floor(k) - 1)];
        else if (k > -1 && hash(x, y, 77) > 0.985) sky[y * W + x] = col(PL[4]);
      }
      day = new Float32Array(n); nite = new Float32Array(n); pos = new Float32Array(n); lev = new Uint8Array(n); ice = new Uint8Array(n); crest = new Int16Array(W); glints = [];
      land = new V6.Surface(W, H);

      /* the horizon: low hills under the Sun; the scarp, a wall that comes toward us on the right */
      const s0 = W * 0.4, foot = new Int16Array(W), tallest = M.low ? 11 : M.tall ? 27 : 24;
      for (let x = 0; x < W; x++) {
        const s = clamp((x - s0) / (W - s0), 0, 1), lobe = noise(x / 23 + 7, 3, 999, 14);
        const wall = s > 0 ? Math.pow(s, 0.8) * tallest * (0.78 + lobe * 0.34) + noise(x / 4, 5, 999, 15) * 2 * s : 0;
        const hill = 1.5 + noise(x / 26 + 3, 1, 999, 12) * 5 + noise(x / 6, 2, 999, 13) * 1.6;
        crest[x] = Math.round(HZ - Math.max(hill * (1 - s * 0.6), wall)); foot[x] = Math.round(HZ + s * s * deep * 0.2);
      }
      for (let x = 0; x < W; x++) for (let y = Math.max(0, crest[x]); y < H; y++) {
        const i = y * W + x, near = Math.exp(-Math.hypot((x - sx) / (r * 1.7), (y - HZ) / (r * 0.8)));
        if (y < foot[x]) {                                                  // the wall's face: buttresses, each with a lit and a dark side
          const h = foot[x] - crest[x], v = (y - crest[x]) / Math.max(1, h), a = noise((x + v * 5) / 7 + 9, 1 + v * 0.8, 999, 16) - noise((x + v * 5 + 3) / 7 + 9, 1 + v * 0.8, 999, 16);
          day[i] = 6.4 - a * 9 - v * 1.6; nite[i] = 1.9 - a * 3 - v * 1.1; pos[i] = 30 - a * 44 - v * 12;
          if (y === crest[x]) { day[i] = 10; nite[i] = 3.4; pos[i] = 54; }     // its edge keeps the light longest
          continue;
        }
        /* the plain: marks as large as their distance allows, so none is finer than a pixel */
        const p = (y - HZ) / deep, wx = (x - mx) / (p + 0.16) + 900, wz = Math.log(p + 0.16) * 7 + 40, f = clamp(p * 1.6 - 0.1, 0, 1);
        const n0 = noise(wx / 34, wz / 1.5, 9999, 3), b = noise((wx + 3) / 15, wz / 1.1, 9999, 4) - noise((wx - 3) / 15, wz / 1.1, 9999, 4);
        day[i] = 8.3 + b * 4.6 * f + (n0 - 0.5) * 2.4 + near * 4.5;
        nite[i] = 1.25 + b * 1.7 * f + (n0 - 0.5) * 1.5;
        pos[i] = (Y - y) * 0.45 + b * 44 * f + (n0 - 0.5) * 30;
        if (y === crest[x]) { day[i] += 1.4; pos[i] += 10; }
        const e = noise(wx / 8, wz * 1.4, 9999, 6) - 0.5;                       // sun-baked cracks: none far off, none where dust has settled
        cells(wx / 27 + e * 0.5, wz / 1.7 + e * 0.35, 5);
        const w = 0.075 * clamp((p - 0.34) * 2.6, 0, 1) * clamp((noise(wx / 50, wz / 2.6, 9999, 7) - 0.3) * 5, 0, 1);
        if (c2 - c1 < w) { day[i] -= 4.4 * clamp(p, 0.5, 1); if (y + 1 < H) day[i + W] += 1.2; }
      }
      /* pits, many small and two large ones he walks to */
      const small = Math.round(W / 15);
      for (let i = 0; i < small; i++) {
        const v = 0.1 + 0.9 * R() * R() + (i % 4 === 0 ? 0.5 : 0), y = HZ + 3 + v * deep, x = R() * W, rx = (2.5 + R() * 8) * (0.35 + v * 0.8);
        if (Object.values(M.pits).some(c => Math.abs(c.x - x) < c.rx + rx + 5 && Math.abs(c.y - y) < c.ry + rx * 0.3 + 4) || y > H + 4 || rx < (Math.abs(x - M.line) < 30 ? 10 : 5)) continue;       // a tiny one on the terminator is only a smudge
        pit({ x: Math.round(x), y: Math.round(y), rx, ry: Math.max(1, rx * 0.28), ice: x > W * 0.66 });
      }
      pit(M.pits.day); pit(M.pits.night);
      /* stones, with hard long shadows */
      for (let i = 0; i < W / 16; i++) { const v = 0.36 + R() * 0.95, y = Math.round(HZ + v * deep), x = Math.round(R() * W), h = Math.max(4, Math.round((3 + R() * R() * 7) * (0.35 + v * 0.7))); if (Math.abs(y - Y) > 4 && y < H - 1 && !Object.values(M.pits).some(c => Math.hypot((x - c.x) / (c.rx + 6), (y - c.y) / (c.ry + 5)) < 1.1)) stone(x, y, h); }
      M.eyes = { x: Math.min(W - 8, M.coldX + (M.tall ? 30 : 44)), y: Y - 5 };
      stone(M.eyes.x, M.eyes.y, 7);
    }
    function pit(c) {
      const { W, H } = M, { x, y, rx, ry } = c;
      for (let j = Math.floor(y - ry * 1.5); j <= y + ry * 1.5; j++) for (let i = Math.floor(x - rx * 1.4); i <= x + rx * 1.4; i++) {
        if (i < 0 || j < 0 || i >= W || j >= H || j < M.HZ + 2) continue;
        const k = j * W + i, nx = (i - x) / rx, ny = (j - y) / ry, q = Math.sqrt(nx * nx + ny * ny), iny = (j - y - ry * 0.16) / (ry * 0.72), inq = Math.sqrt(nx * nx / 0.6 + iny * iny);
        if (q > 1.35) continue;
        if (q > 1) { const e = (1.35 - q) / 0.35; day[k] += (0.5 - nx * 1.3) * e; nite[k] += 0.8 * e; pos[k] -= nx * 26 * e; continue; }       // the bank thrown up around it
        const sh = nx - 0.62, dark = sh * sh + ny * ny > 1.02;                // the wall toward the Sun throws a crescent of shadow in
        if (inq < 1) { day[k] = dark ? 3.2 : 7.6 + nx * 1.5 + ny * 0.7; nite[k] = c.ice ? 1.8 : 0.5; pos[k] = pos[k] * 0.3 + (dark ? -26 : nx * 12 - 4); if (c.ice) ice[k] = noise(i / 5 + 40, j / 1.6 + 40, 9999, 23) > 0.42 ? 1 : 0; }
        else { day[k] = dark ? 3.6 : 9.4 + nx * 1.8; nite[k] = ny < 0 ? 0.8 : 2.5; pos[k] += nx * 34 + (ny > 0 ? 6 : 0); }
      }
      if (c.ice && rx > 5) for (let i = 0; i < rx * 0.7; i++) { const a = hash(i, x, 5) * 6.28, d = Math.sqrt(hash(i, x, 6)) * 0.62; glints.push({ x: Math.round(x + Math.cos(a) * rx * d), y: Math.round(y + ry * 0.16 + Math.sin(a) * ry * d), p: hash(i, x, 7) * 9 }); }
    }
    function stone(x, y, h) {
      const { W, H } = M, d = away(x, y, [0, 0]), w = Math.max(2, Math.round(h * 0.85));
      const put = (i, j, a, b, c) => { if (i < 0 || j < M.HZ || i >= W || j >= H) return; const k = j * W + i; day[k] = a; nite[k] = b; pos[k] = c; ice[k] = 0; };
      for (let s = 0; s < h * 4; s += 0.5) { const X = Math.round(x + d[0] * s), Yy = Math.round(y + d[1] * s), t = Math.max(0, Math.round(w * (1 - s / (h * 4)) * 0.85 - 0.4)); for (let i = -t; i <= t; i++) if (X + i >= 0 && X + i < W && Yy < H) { const k = Yy * W + X + i; day[k] = Math.min(day[k], 3.1); } }
      for (let j = 0; j < h; j++) { const u = j / h, t = Math.max(0, Math.round(w * Math.sqrt(1 - u * u) + hash(x, j, 2) * 0.8 - 0.4)); for (let i = -t; i <= t; i++) put(x + i, y - j, i > t * 0.45 ? 4 : i < -t * 0.2 - u * 0.4 ? 10.4 : 7, i < 0 ? 2.8 : 1.2, i < t * 0.3 ? 30 : -20); }
    }

    /* ------------------------------------------------------------- light */
    function light() {
      const { W, H } = M, b = land.buf;
      for (let x = 0; x < W; x++) for (let y = Math.max(0, crest[x]), i = y * W + x; y < H; y++, i += W) {
        const u = clamp((term - x + pos[i]) / K.span + 0.5, 0, 1), e = u * u * (3 - 2 * u);
        let v = Math.floor(nite[i] + (day[i] - nite[i]) * e + bay(x, y));
        v = v < 0 ? 0 : v > 11 ? 11 : v;
        lev[i] = v;
        b[i] = ice[i] && v < 5 ? FROST[clamp(v + (hash(x, y, 8) > 0.6 ? 1 : 0) - 1, 0, 2)] : GR[v];
      }
      lit = Math.round(term);
    }
    const DIR = [0, 0];
    /** a hard shadow on the ground from something h px high at (x, y); half(k) its half width at height k, up px it hangs over the ground */
    function shade(g, x, y, h, half, up) {
      const { W, H } = M, d = away(x, y, DIR), L = 1.45, st1 = Math.min(1, 1 / (d[1] * L));
      for (let k = 0; k < h; k += st1) {
        const cx = Math.round(x + d[0] * (k + up) * L), j = Math.round(y + d[1] * (k + up) * L), w = half(k);
        if (j >= H) break;
        if (w < 0 || j < M.HZ) continue;
        for (let i = Math.max(0, cx - w), e = Math.min(W - 1, cx + w); i <= e; i++) { const q = j * W + i, v = lev[q]; if (v > 4) g.buf[q] = GR[v > 9 && bay(i, j) > 0.8 ? 5 : bay(i, j) > 0.45 ? 4 : 3]; }
      }
    }
    const shipHalf = k => Math.round(k < 9 ? 17 : k < 28 ? 19 - (k - 9) * 0.45 : k < 44 ? 11 : 11 - (k - 44) * (k - 44) * 0.022);
    const hisHalf = k => (k < 10 ? 3 : k < 17 ? 6 : Math.round(Math.sqrt(Math.max(0, 144 - (k - 28) * (k - 28)))));

    /* the Sun, one of K.sunN frames of its loop, drawn when it is first shown */
    function sunFrame(i) {
      if (suns[i]) return suns[i];
      const { W, HZ, sx, sy, r } = M, R = Math.round(r * 2.45), x0 = Math.max(0, sx - R), x1 = Math.min(W, sx + R + 1), y0 = Math.max(0, sy - R), f = i / K.sunN * A.TAU;
      const s = suns[i] = new V6.Surface(x1 - x0, HZ - y0 + 6);
      s.x0 = x0; s.y0 = y0;
      const gx = Math.cos(f) * 0.7 + 60, gy = Math.sin(f) * 0.7 + 60;
      for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) {
        const dx = x + x0 - sx, dy = y + y0 - sy, d = Math.sqrt(dx * dx + dy * dy) / r;
        let v = -1;
        if (d <= 1.02) {
          const c = noise(dx / 3.4 + gx, dy / 2.6 + gy, 9999, 21) * 0.6 + noise(dx / 1.9 + gy, dy / 1.7 + gx, 9999, 22) * 0.4;
          v = 6.7 - Math.pow(d, 6) * 2.3 - Math.max(0, c - 0.5) * (1.6 + d * 2) + bay(x + x0, y + y0) * 0.6;
        } else {
          const a = Math.atan2(dy, dx), ray = 0.09 * Math.sin(a * 11 + f) + 0.07 * Math.sin(a * 19 - f) + 0.07 * Math.sin(a * 5 + 1);
          v = Math.pow(Math.max(0, 1 - (d - 1) / (1.3 + ray)), 1.3) * 5.3 - 0.96 + bay(x + x0, y + y0);
          if (v < 0) continue;
        }
        s.buf[y * s.W + x] = SUN[clamp(Math.floor(v), 0, d > 1.02 ? 4 : 6)];
      }
      return s;
    }
    function flare() {
      st.flare = 0; st.visor = V6.motion ? 0.001 : 0.2; api.play('sun.flare');
    }
    /** loops of the Sun let go: three strands up out of the limb, over, thinner, and away */
    function loopOut(g) {
      const { sx, sy, r } = M, u = V6.motion ? clamp(st.flare / K.flare, 0, 1) : 0.42, a0 = -0.72, fade = clamp((u - 0.5) / 0.5, 0, 1), up = V6.ease.outCubic(Math.min(1, u * 1.6));
      for (let s = 0; s < 3; s++) {
        const h = r * (0.12 + (0.5 + s * 0.34) * up) * (1 + fade * 0.25), wide = 0.26 + s * 0.09 + u * 0.16;
        for (let i = 0; i <= 220; i++) {
          const k = i / 220, m = Math.sin(k * Math.PI), a = a0 - Math.cos(k * Math.PI) * wide * (1 + 0.35 * m), q = r * 0.96 + h * Math.sqrt(m) + Math.sin(k * 17 + s * 2 - (V6.motion ? st.flare * 7 : 0)) * 1.1 * m;
          for (let j = -5; j <= 5; j++) {
            const x = Math.round(sx + Math.cos(a) * (q + j)), y = Math.round(sy + Math.sin(a) * (q + j)), e = 1 - Math.abs(j) / (2.6 - fade - m * 0.5);
            if (y >= M.HZ - 1 || bay(x, y) < fade * 1.1 - (1 - m) * 0.3) continue;
            if (e <= 0) { if (bay(x, y) > 0.72 + fade * 0.3 && g.get(x, y) !== SUN[6]) g.p(x, y, SUN[2]); continue; }
            g.p(x, y, SUN[clamp(Math.floor(3 + e * 2.6 - m * (0.6 + s * 0.5) + bay(x, y) * 1.2), 1, 6)]);
          }
        }
      }
      if (V6.motion) for (let i = 0; i < 26; i++) {                         // what gets away
        const s = u * 1.5 - hash(i, 3, 41) * 0.5; if (s < 0 || s > 1) continue;
        const a = a0 + (hash(i, 1, 41) - 0.5) * 0.9, q = r * 1.6 + s * r * 2.4, x = Math.round(sx + Math.cos(a) * q), y = Math.round(sy + Math.sin(a) * q);
        if (y < M.HZ - 2 && bay(x, y) > s - 0.2) g.p(x, y, SUN[s < 0.4 ? 5 : s < 0.7 ? 3 : 2]);
      }
    }

    /* ------------------------------------------------------------- him */
    function walk(x) {
      if (C.mode === 'arrive') { st.next = x; return; }                         // he is still inside: as soon as he is out
      if (!free()) return;
      st.home = false; st.wait = 0; st.held = 0; him.set({ speed: K.walk }); him.L.lookAt(null);
      if (!V6.motion && Math.abs(x - him.x) > 1) him.facing = x - him.x;
      him.goTo(Math.round(x));
    }
    function bit(k, x, y, vx, vy, T, c) { const b = bits[next = (next + 1) % bits.length]; b.k = k; b.x = x; b.y = y; b.vx = vx; b.vy = vy; b.t = 0; b.T = T; b.c = c; b.f = b.f + 1; }
    him.onStep = (x, f) => { const s = steps[prints++ % steps.length]; st.side ^= 1; s.x = x + f * 2; s.y = M.Y + 1 + st.side; s.f = f; };
    him.onLand = x => { for (let i = 0; i < 8; i++) bit(3, x + (i - 3.5) * 1.6, M.Y, (i - 3.5) * 7, -14 - hash(i, x, 1) * 16, 1, 0); };

    function mood(dt) {
      const T = heat(him.x), on = free() && him.mode === 'ground' && !him.z, B = st.body = V6.motion ? V6.approach(st.body, T, K.warm, dt) : T;
      const hot = B > K.on, cold = B < -K.on, L = him.L, mine = /^mercury-(hot|cold)/.test(L.action);
      if ((hot || cold) && st.was !== (hot ? 1 : -1)) { st.was = hot ? 1 : -1; if (free()) api.play(hot ? 'mercury.sizzle' : 'mercury.frost'); }
      else if (Math.abs(B) < K.on * 0.7) st.was = 0;
      const still = on && him.target === null && !L.busy;
      if (still && (hot || cold) && Math.abs(T) > K.on) {
        const a = hot ? 'mercury-hot' : 'mercury-cold';
        if (L.action !== a) him.act(a);
        if (V6.motion && !st.held) { st.wait += dt; if (st.wait > K.wait) back(); }
      } else if (mine && still) L.set('idle');
      st.frost = V6.motion ? V6.approach(st.frost, clamp((-B - 0.3) * 1.6, 0, 1), 1.6, dt) : clamp((-B - 0.3) * 1.6, 0, 1);
      him.frost = st.frost > 0.08 ? Math.round(st.frost * 12) / 8 : 0;
      him.glass = T > -0.1 ? DAYGLASS : null;
      const dark = free() && T < -0.28;
      st.lamp = V6.motion ? clamp(st.lamp + (dark ? dt : -dt) * 4, 0, 1) : dark ? 1 : 0;
      if (st.held && still && him.x !== (st.held > 0 ? him.o.max : him.o.min)) him.goTo(st.held > 0 ? him.o.max : him.o.min);
      if (!V6.motion || dt <= 0 || C.aboard) return;
      const hd = him.head();
      if (B > K.on && (st.sweat -= dt) < 0) { st.sweat = 0.36 - B * 0.24; const d = hash(prints, next, 3) > 0.5 ? 1 : -1; bit(1, hd.x + d * (4 + hash(next, 1, 4) * 3), hd.y + 5, d * (12 + hash(next, 2, 4) * 14), -22 - hash(next, 3, 4) * 12, 1.1, 0); }
      if (B > 0.5 && (st.smoke -= dt) < 0) { st.smoke = 0.17; const d = next % 2 ? 1 : -1; bit(2, him.L.x + d * (5 + hash(next, 1, 5) * 3), M.Y - 2 - him.z, d * (3 + hash(next, 2, 5) * 4), -13, 1.3, 0); }
    }
    /** enough: back to the line at a run */
    function back() { st.home = true; st.wait = 0; him.set({ speed: K.run }); him.goTo(M.rest, () => { st.home = false; him.set({ speed: K.walk }); if (free()) him.act('mercury-phew'); }); }

    const box = new V6.Surface(112, 96);                                     // he is drawn here first, so the light can change his suit
    function drawHim(g, t) {
      const L = him.L; him.box();
      const x0 = L.x - 56, y0 = L.y - 84, B = st.body;
      box.buf.fill(0); box.ox = -x0; box.oy = -y0;
      him.draw(box, { shadow: false, outline: S.me.on ? P.cream : null });
      const hd = him.head(), f = L.facing;
      if (st.visor > 0) visor(box, hd.x, hd.y, f);
      if (st.frost > 0.3) for (let i = 0; i < 4; i++) { const n = Math.round((st.frost - 0.3) * (3 + hash(i, 2, 9) * 5)), x = hd.x - f * (6 + i * 1.7); for (let j = 0; j < n; j++) box.p(x, hd.y + 27 + j, j > n - 2 ? TP.rink[3] : P.ladder.day[5]); }
      const d = L.drawn; if (d) { d.x += x0; d.y += y0; d.ax += x0; d.ay += y0; }
      const heatK = clamp((B - 0.3) * 1.8, 0, 1) * 2, dark = clamp((him.x - term) / K.span + 0.25, 0, 1);
      for (let j = 0; j < box.H; j++) {
        const y = y0 + j; if (y < 0 || y >= g.H) continue;
        for (let i = 0; i < box.W; i++) {
          let v = box.buf[j * box.W + i]; const x = x0 + i, q = j * box.W + i;
          if (x < 0 || x >= g.W) continue;
          if (!v) { if (S.me.on && (box.buf[q + 1] === CREAM || box.buf[q - 1] === CREAM || box.buf[q + box.W] === CREAM || box.buf[q - box.W] === CREAM)) g.buf[y * g.W + x] = DEEP; continue; }
          const b = bay(x, y);
          if (heatK > 0) { const m = heatK - 1 > b ? HOT2 : heatK > b ? HOT1 : null; if (m && m[v]) v = m[v]; }
          else if (dark > b && COLD[v] && (v !== WHITE || st.frost < 0.1)) v = COLD[v];
          g.buf[y * g.W + x] = v;
        }
      }
      if (st.lamp > 0) { const x = hd.x + f * 9, y = hd.y - 1; g.r(x - 1, y - 1, 3, 3, INK); g.r(f > 0 ? x : x - 1, y, 2, 1, st.lamp > 0.5 ? P.cream : SL[5]); }
    }
    const WHITE = col(SL[9]), CREAM = col(P.cream), DEEP = col(P.deep), DAYGLASS = [PL[3], PL[4], TP.rink[1]];       // a darker rim, so his helmet shows on bright ground
    /** the gold visor, down over his face, the Sun in it */
    function visor(g, hx, hy, f) {
      const cy = hy + 8, k = Math.min(1, st.visor * 5), C1 = [SK[3], SK[2], SK[1], SK[0], P.wood[2]];
      for (let y = -9; y <= 9; y++) for (let x = -10; x <= 10; x++) {
        if (x * x + y * y > 104 || x * f < -5 || (y + 9) / 18 > k) continue;
        g.p(hx + x, cy + y, C1[clamp(Math.floor((x + y * 1.5 + 14) / 8 + bay(x + 40, y + 40) * 0.8), 0, 4)]);
      }
      if (k >= 1) { const x = hx - 4 + (f > 0 ? 2 : -2), y = cy - 3; g.r(x - 1, y - 1, 3, 3, FL[5]); g.p(x - 3, y, FL[5]); g.p(x + 3, y, FL[5]); g.p(x, y - 3, FL[5]); g.p(x, y + 3, FL[5]); }
    }
    /** the thermometer on his pack, and the metal in it */
    function gauge(g, t) {
      const hd = him.head(), f = him.L.facing, x = hd.x - f * 16, y = hd.y + 24, B = st.body, top = 21, lit2 = him.x < term;
      const h = Math.round(clamp((B + 0.75) / 1.6, 0, 1) * (top - 3)), glass = lit2 ? P.white : SL[6];
      g.r(x - 2, y - top - 1, 5, top + 2, INK); g.r(x - 3, y - 1, 7, 6, INK); g.r(x - 2, y + 5, 5, 1, INK); g.hl(x - 1, y - top - 2, 3, INK);
      g.r(x - 1, y - top, 3, top, LN[4]); g.vl(x - 1, y - top, top, glass); g.hl(x - 1, y - top - 1, 3, glass);
      g.r(x - 2, y, 5, 4, SL[7]); g.r(x - 1, y - 1, 3, 6, SL[7]); g.r(x - 1, y, 2, 2, SL[9]); g.p(x + 1, y + 3, SL[5]); g.p(x + 2, y + 2, SL[5]);
      g.r(x, y - h, 2, h, SL[7]); g.vl(x, y - h, h, SL[9]);
      for (let j = 4; j < top; j += 4) g.p(x + 1, y - j, j <= h ? SL[4] : SL[5]);
      if (B > 0.72) {                                                        // it boils over
        const n = V6.motion ? Math.floor(t * 9) : 2;
        g.hl(x - 1, y - top - 1, 3, LN[4]); g.r(x, y - top - 1, 2, 2, SL[9]);
        for (let i = 0; i < 3; i++) { const k = ((n + i * 3) % 9) / 9, a = (hash(i + Math.floor((n + i * 3) / 9), 3, 6) - 0.5) * 12; g.p(x + Math.round(a * k), y - top - 2 - Math.round(Math.sin(k * 2.6) * 7), i ? SL[8] : SL[9]); if (!i) g.p(x + 1 + Math.round(a * k), y - top - 2 - Math.round(Math.sin(k * 2.6) * 7), SL[7]); }
      }
      if (B < -0.6) { const I = P.ladder.day; g.p(x - 3, y, I[4]); g.p(x - 2, y - 1, I[5]); g.p(x + 3, y + 1, I[4]); g.p(x - 1, y + 5, I[5]); g.p(x - 1, y + 6, I[4]); g.p(x + 1, y + 5, I[4]); g.r(x - 1, y + 1, 1, 2, I[5]); g.p(x + 1, y - 3, I[5]); g.p(x - 1, y - 6, I[4]); }   // frozen solid
    }
    /** his lamp: a pool of light on the ground ahead, and what lies in it */
    function lamp(g, t) {
      const { W, H, HZ, Y } = M, hd = him.head(), f = him.L.facing, k = st.lamp, fx = hd.x + f * 9, fy = hd.y;
      if (V6.motion && k < 1 && Math.floor(t * 24) % 3 === 0) return;          // it flickers on
      const cx = hd.x + f * 50, cy = Y - 9, rx = 42, ry = Math.min(17, Math.round((Y - HZ) * 0.34));
      for (let y = Math.max(HZ, cy - ry); y <= Math.min(H - 1, cy + ry); y++) for (let x = Math.max(0, cx - rx); x <= Math.min(W - 1, cx + rx); x++) {
        const u = (x - cx) * f / rx, w = 0.62 + 0.38 * u, dy = (y - cy) / (ry * Math.max(0.25, w)), q = Math.sqrt(u * u + dy * dy), i = y * W + x;    // narrow at his feet, wide ahead
        if (q > 1 || lev[i] > 6) continue;
        const v = 2.6 + (nite[i] - 1.25) * 1.9 + (ice[i] ? 2 : 0) + clamp((1 - q) * 3.4, 0, 1.7) - u * 0.5 + bay(x, y) * 1.1;
        if (v < 2 || (q > 0.8 && bay(x, y) < (q - 0.8) * 5)) continue;
        g.buf[i] = LAMP[clamp(Math.floor(v), 1, 8)];
      }
      for (let y = fy; y < cy; y++) {                                          // the beam itself, thin: there is only his own frost to catch it
        const s = (y - fy) / (cy - fy), a = fx + (cx - f * rx * 0.8 - fx) * s, b = fx + (cx + f * rx * 0.9 - fx) * Math.min(1, s * 1.6);
        for (let x = Math.round(Math.min(a, b)); x <= Math.max(a, b); x++) if (x >= 0 && x < W && bay(x, y) < 0.2 - s * 0.1 && (y >= M.H || lev[y * W + x] < 5)) g.p(x, y, LN[6]);
      }
    }
    /** two glints in the dark that look back at him; his lamp shows a stone with ice on it */
    function eyes(g, t) {
      const e = M.eyes, f = him.L.facing, lampOn = st.lamp >= 1 && Math.abs(him.L.x + f * 46 - e.x) < 30;
      if (e.x < term + 20) return;
      if (lampOn) { for (const d of [-3, 2]) { g.vl(e.x + d, e.y - 9, 4, SL[9]); g.vl(e.x + d + 1, e.y - 7, 3, TP.rink[3]); g.p(e.x + d - 1, e.y - 7, TP.rink[2]); } return; }
      if (V6.motion && t % 4.3 < 0.16) return;
      g.p(e.x - 3, e.y - 6, SL[8]); g.p(e.x + 2, e.y - 6, SL[8]);
    }

    /* ------------------------------------------------------------- frame */
    function frame(g, t, dt) {
      const { W, H, HZ } = M;
      if (C.aboard) { him.x = C.x; him.L.x = C.x; }                             // he steps out from where the ship stands
      if (V6.motion) st.creep = Math.min(K.far, st.creep + dt * K.creep);
      term = M.line + st.creep;
      if (Math.round(term) !== lit) light();
      if (!V6.motion && !C.aboard && him.mode !== 'ground' && him.mode !== 'free') him.land(him.x);
      if (st.flare >= 0) { st.flare += dt; if (st.flare > K.flare + (V6.motion ? 0 : 3)) st.flare = -1; }
      if (st.visor > 0) { st.visor += dt; if (st.visor > K.flare + 1) st.visor = 0; }

      g.buf.set(sky);
      planets(g);
      const s = sunFrame(V6.motion ? Math.floor(t * K.sunFps) % K.sunN : 0);
      if (S.sun.on) ringSun(g);
      g.blit(s, s.x0, s.y0);
      if (S.sun.on) ringSun(g);
      if (st.flare >= 0) loopOut(g);
      const cut = (HZ + Math.ceil((M.Y - HZ) * 0.2) + 1) * W;                  // below this row it is all ground
      for (let i = Math.max(0, HZ - 40) * W; i < cut; i++) if (land.buf[i]) g.buf[i] = land.buf[i];
      g.buf.set(land.buf.subarray(cut), cut);
      for (const k of ['day', 'night']) if (S[k].on) rim(g, M.pits[k]);
      for (let i = Math.max(0, prints - steps.length); i < prints; i++) { const p = steps[i % steps.length], q = p.y * W + Math.round(p.x); if (p.x > 1 && p.x < W - 2 && p.y < H) { g.buf[q] = GR[Math.max(0, lev[q] - 3)]; g.buf[q + p.f] = GR[Math.max(0, lev[q + p.f] - 3)]; } }
      for (const q of glints) { const v = lev[q.y * W + q.x]; if (v > 4) continue; const w = V6.motion ? Math.sin(t * 1.1 + q.p) : Math.sin(q.p * 3); if (w > 0.2) g.p(q.x, q.y, w > 0.93 ? SL[9] : w > 0.6 ? TP.rink[2] : TP.rink[1]); }
      impact(g, t);
      if (st.lamp > 0 && !C.aboard) lamp(g, t);
      eyes(g, t);
      if (C.mode !== 'gone') shade(g, C.x, C.y, 66, shipHalf, C.lift);
      if (st.next !== null && free()) { const x = st.next; st.next = null; walk(x); }
      mood(dt);
      him.update(dt, t);
      if (!C.aboard) shade(g, him.L.x, M.Y, 39, hisHalf, him.z);
      C.draw(g, t, dt);
      if (!C.aboard) { him.box(); gauge(g, t); drawHim(g, t); }
      if (C.mode === 'lift' && C.t < 0.7 && V6.motion && dt) for (let i = 0; i < 2; i++) bit(3, C.x + (hash(next, 1, 8) - 0.5) * 12, C.y, (hash(next, 2, 8) - 0.5) * 130, -8 - hash(next, 3, 8) * 26, 1, 0);
      draw(g, dt);
      seat();
    }
    function planets(g) {                                                        // the Earth and the Moon beside it, and Venus: points from here
      const x = Math.round(M.W * (M.tall ? 0.62 : 0.6)), y = Math.round(M.top + (M.HZ - M.top) * 0.5), E = TP.rink;
      g.p(x, y, SL[9]); g.p(x + 1, y, E[3]); g.p(x, y + 1, E[3]); g.p(x + 1, y + 1, E[2]); g.p(x - 1, y, E[1]); g.p(x, y - 1, E[1]); g.p(x + 2, y + 1, E[1]); g.p(x + 1, y + 2, E[1]); g.p(x + 5, y - 2, PL[6]);
      const u = Math.round(M.W * 0.9), v = Math.round(M.top + (M.HZ - M.top) * 0.62); g.r(u, v, 2, 2, SK[3]); g.p(u - 1, v, SK[1]); g.p(u + 2, v + 1, SK[1]); g.p(u, v - 1, SK[1]); g.p(u + 1, v + 2, SK[1]);
    }
    function ringSun(g) { const { sx, sy, r } = M; for (let a = -180; a < 180; a += 0.8) { const x = Math.round(sx + Math.cos(a * A.RAD) * (r + 2)), y = Math.round(sy + Math.sin(a * A.RAD) * (r + 2)); if (y < M.HZ) g.p(x, y, P.cream); } }
    /** a lit crater: cream, with a dark line round it for the bright ground */
    function rim(g, c) { for (const [k, q] of [[3, P.deep], [2, P.cream]]) for (let a = 0; a < 360; a += 1) g.p(Math.round(c.x + Math.cos(a * A.RAD) * (c.rx + k)), Math.round(c.y + Math.sin(a * A.RAD) * (c.ry + k - 1)), q); }
    /** now and then something small hits the night side: no trail, there is no air to burn in, only the flash */
    function impact(g, t) {
      if (!V6.motion) return;
      const n = Math.floor(t / K.strike), u = t - n * K.strike - 1 - hash(n, 1, 61) * 4;
      if (u < 0 || u > 1.1) return;
      const x = Math.round(lerp(term + 40, M.W - 6, hash(n, 2, 61))), y = Math.round(M.HZ + 5 + hash(n, 3, 61) * (M.Y - M.HZ) * 0.3);
      if (u < 0.1) { g.ell(x, y, 3, 1, FL[5]); g.vl(x, y - 3, 3, FL[4]); } else if (u < 0.24) { g.ell(x, y, 5, 1, SL[5]); g.p(x, y, SL[9]); } else if (u < 0.5) g.ell(x, y, 6, 1, LN[6], 0.5);
      if (u > 0.05) for (let i = 0; i < 9; i++) { const v = u - 0.05, a = (i - 4) * 5 + hash(i, n, 7) * 4, e = 15 + hash(i, n, 8) * 13, py = y - e * v + 28 * v * v; if (py < y) g.p(Math.round(x + a * v), Math.round(py), v < 0.35 ? SL[8] : v < 0.7 ? SL[5] : SL[3]); }
    }
    /** drops, smoke and dust */
    function draw(g, dt) {
      const W = M.W;
      for (const b of bits) {
        if (!b.k) continue;
        b.t += dt;
        if (b.t > b.T || !V6.motion) { b.k = 0; continue; }
        const u = b.t / b.T;
        b.x += b.vx * dt; b.y += b.vy * dt;
        const x = Math.round(b.x), y = Math.round(b.y);
        if (b.k === 1) { b.vy += 76 * dt; if (b.y > M.Y) { b.k = 0; bit(2, b.x, M.Y - 1, 0, -10, 0.6, 1); continue; } g.p(x, y - 1, TP.rink[2]); g.r(x, y, 2, 2, TP.rink[2]); g.p(x, y, TP.rink[3]); g.p(x + 1, y + 1, TP.rink[1]); }
        else if (b.k === 2) { const r = b.c || u < 0.2 ? 1 : u < 0.65 ? 2 : 3; g.ell(x, y, r, r, u < 0.35 ? SL[3] : u < 0.7 ? SL[4] : PL[4], 1.05 - u * 0.8); }
        else { b.vy += 76 * dt; if (b.y > M.Y + 6) { b.k = 0; continue; } const i = clamp(y, 0, M.H - 1) * W + clamp(x, 0, W - 1); g.p(x, y, GR[clamp((lev[i] || 4) + 1, 3, 10)]); }
      }
    }
    function seat() {
      const { sx, sy, r, HZ } = M, x0 = Math.max(0, sx - r), y0 = sy - r;
      S.sun.seat((x0 + sx + r) / 2, (y0 + HZ - 2) / 2, sx + r - x0, HZ - 2 - y0);
      for (const k of ['day', 'night']) { const c = M.pits[k]; S[k].seat(c.x, c.y, c.rx * 2 + 4, c.ry * 2 + 6); }
      const b = him.box(); S.me.seat(b.x, b.y, b.w, b.h, free());
    }

    /* ------------------------------------------------------------- input */
    function pointer(p) {
      if (p.type === 'down' && !p.ui && M && p.y > M.HZ + 2) walk(p.x);
      else if (p.type === 'move' && him.L.action === 'idle') him.L.lookAt(p.x, p.y);
      else if (p.type === 'leave') him.L.lookAt(null);
    }
    function key(ev) {
      const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
      if (ev.key === 'ArrowUp') { if (free() && !ev.repeat) { st.home = false; him.jump(1); } return true; }
      if (!d) return false;
      if (!free()) return true;
      if (!V6.motion) { walk(him.x + d * 20); return true; }
      if (st.held !== d) { st.x0 = him.x; walk(d > 0 ? him.o.max : him.o.min); st.held = d; }
      return true;
    }
    function keyup(ev) {
      if (!st.held || ev.key !== (st.held > 0 ? 'ArrowRight' : 'ArrowLeft')) return false;
      const d = st.held; st.held = 0;
      if (free() && him.target !== null) { if (Math.abs(him.x - st.x0) < 8) walk(st.x0 + d * 10); else him.stop(); }
      return true;
    }
    /* a key let go in another window, or over the keys at the top, is never heard of */
    addEventListener('blur', () => { if (st.held) keyup({ key: st.held > 0 ? 'ArrowRight' : 'ArrowLeft' }); });
    function reset() {
      Object.assign(st, { body: 0, frost: 0, wait: 0, home: false, held: 0, flare: -1, visor: 0, lamp: 0, creep: 0, sweat: 0, smoke: 0, next: null, was: 0 });
      for (const b of bits) b.k = 0;
      prints = 0; him.frost = 0; him.L.emote(null); him.L.lookAt(null);
    }
    return {
      layout, frame, pointer, key, keyup,
      crest: () => crest,                                       // the row its ground begins at, in each column: a film cannot tell the night side from the sky
      enter: () => { reset(); C.reset(); him.set({ speed: K.walk }); him.facing = -1; C.arrive(M.rest); },
      leave: () => { reset(); him.stop(); him.land(M.rest); C.reset(); him.set({ speed: K.walk }); },
      rect: () => ({ x: C.x - 19, y: C.y - 66, w: 38, h: 66 }),
      _st: st
    };
  } });
})();
