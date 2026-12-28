'use strict';
/* v6 · space-mars.js: Mars, the richest landing. A valley two and a bit screens
   wide under a butterscotch sky, and four things to do in it: ride the rover,
   fly the helicopter, step into the dust devil, watch the Sun set in blue.

   How it is drawn. The land is baked in layout() as classes and levels, not
   colours (sand 1, dunes 2, mesas 3, the canyon wall 4, rocks 5; six levels
   from dark to light, then two for what lies in a shadow), one map per layer of
   parallax. A frame picks each pixel's layer, lays shadows into it, and only
   then looks the colour up in the ramps of the hour (LAND), so evening is a walk
   down the ramps, from the ground up, and never a veil. The sky slides down one
   ladder (SKY) with a blue one laid round the Sun (GLOW). What stands on the
   land is drawn as it is by day; later it goes through dusk(), which finds the
   nearest palette colour to what the hour leaves of it.

   Where things are: x in the world (0..WW), y in the frame. ground(x) is the
   row he walks on. cam is the world x of the frame's left edge.

   What he is at (doing): null (his own feet), seat, sit, toRover, on, ride, off,
   wait, whirl, dizzy, board. A click goes through ask(), which keeps it for a
   moment while he is in the air between two things (LOCKED), and take(), which
   ends what he was at. settle() finishes everything at once (motion off). */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.place || !V6.space.astronaut || !V6.space.craft) return;
  const N = V6.space, { noise, ramp } = N.art, { clamp, lerp, hash, col, approach } = V6;
  const P = V6.PAL, SL = P.slate, PL = P.plum, FL = P.flame, SK = P.skin, WD = P.wood, RED = P.groton, TP = P.topic, LN = P.ladder.night, LD = P.ladder.dusk, LY = P.ladder.day;
  const TAU = Math.PI * 2, INK = col(P.ink), CREAM = col(P.cream), B4 = Float32Array.from(V6.BAYER, v => v / 16);

  /* --------------------------------------------------------------- the hours
     five lights: day, late, sunset, dusk, night */
  const LAND = {
    1: [[WD[2], SK[0], WD[4], SK[1], SK[1], SK[2], WD[2], SK[0]],
      [WD[2], WD[3], SK[0], WD[4], SK[1], SK[2], PL[2], WD[2]],
      [WD[1], WD[2], WD[2], WD[3], PL[4], SL[6], PL[1], WD[1]],
      [PL[1], WD[1], PL[2], PL[2], PL[3], SL[5], PL[1], PL[1]],
      [LN[1], LN[2], PL[1], LN[4], SL[2], SL[3], LN[1], LN[2]]],
    2: [[SK[0], WD[4], SK[1], SK[1], LD[5], SK[2], 0, 0],
      [WD[3], SK[0], WD[4], SK[1], SK[1], SK[2], 0, 0],
      [WD[2], WD[3], WD[3], PL[4], PL[5], SL[6], 0, 0],
      [PL[1], PL[2], PL[2], PL[3], PL[4], PL[4], 0, 0],
      [LN[2], LN[3], LN[4], SL[1], SL[2], SL[3], 0, 0]],
    3: [[SK[0], WD[4], PL[5], SK[1], LD[5], SK[2], 0, 0],
      [WD[3], WD[4], PL[5], SK[1], LD[5], SK[2], 0, 0],
      [PL[3], PL[3], PL[4], PL[4], PL[5], SL[7], 0, 0],
      [PL[2], PL[2], PL[3], PL[3], PL[3], PL[4], 0, 0],
      [LN[3], LN[4], LN[4], LN[5], SL[2], SL[2], 0, 0]],
    4: [[PL[5], PL[5], LD[5], PL[6], SK[2], SK[3], 0, 0],
      [PL[4], PL[5], PL[5], LD[5], SK[2], SK[2], 0, 0],
      [PL[4], PL[4], PL[4], PL[5], PL[5], SL[6], 0, 0],
      [PL[3], PL[3], PL[3], PL[3], PL[4], PL[4], 0, 0],
      [LN[4], LN[4], LN[5], LN[5], LN[6], LN[6], 0, 0]],
    5: [[PL[1], WD[1], WD[2], WD[3], WD[4], SK[2], PL[1], WD[1]],
      [PL[1], WD[1], WD[2], WD[3], SK[0], SK[1], PL[1], WD[1]],
      [PL[0], PL[1], WD[1], PL[2], PL[3], SL[6], PL[0], PL[1]],
      [PL[0], PL[0], PL[1], PL[1], PL[2], SL[4], PL[0], PL[0]],
      [LN[0], LN[0], LN[1], LN[2], LN[4], SL[2], LN[0], LN[0]]]
  };
  const LUT = new Uint32Array(5 * 64), SHADE = new Uint8Array(64);
  for (let i = 0; i < 64; i++) SHADE[i] = i >= 8 && i < 16 ? ((i & 7) > 5 ? i : 8 + ((i & 7) < 3 ? 6 : 7)) : i;      // only the sand takes a shadow
  for (const c in LAND) LAND[c].forEach((r, k) => r.forEach((h, l) => { LUT[k * 64 + c * 8 + l] = h ? col(h) : 0; }));
  const SKY = ramp(LN[0], LN[1], LN[2], LN[3], LN[4], LD[1], PL[2], PL[3], WD[3], WD[4], SK[1], SK[2], SK[3], FL[5]);
  const TOP = [9.25, 8.5, 6.7, 3.5, 0.4], LOW = [11.75, 11.2, 9.3, 6.6, 3.6], BLUE = [0, 0.2, 1, 0.86, 0.1];
  /* from the warm sky to the blue: first through rose grey, then slate, each as light as what it stands for */
  const ROSE = ramp(LN[0], LN[1], LN[2], LN[3], LN[4], LN[5], PL[2], PL[3], PL[4], PL[4], PL[5], PL[6], PL[7], PL[7]), SLATE = ramp(LN[0], LN[1], LN[2], LN[3], LN[5], LN[6], SL[3], SL[4], SL[5], SL[5], SL[6], SL[7], SL[8], SL[9]);
  const GLOW = ramp(LN[6], SL[3], LY[0], SL[5], LY[1], LY[2], LY[3], LY[4], LY[5]);
  const DUST = [ramp(SK[0], WD[4], SK[1], SK[2]), ramp(WD[3], SK[0], WD[4], SK[1]), ramp(PL[2], WD[3], PL[4], PL[5]), ramp(PL[2], PL[3], PL[3], PL[4]), ramp(LN[4], SL[2], SL[2], SL[3])];
  const at5 = (a, L) => { const i = Math.min(3, Math.floor(L)); return lerp(a[i], a[i + 1], L - i); };

  /* a light of its own (the ship's window, the rover's eyes): marked in its alpha, and no hour dims it */
  const own = c => (col(c) & 0xffffff | 0xfe000000) >>> 0;
  /* what the hour leaves of a colour that is not the land's */
  const TINT = [null, [0.95, 0.88, 0.88], [0.76, 0.75, 0.84], [0.6, 0.6, 0.73], [0.5, 0.51, 0.66]], MEMO = [null, new Map(), new Map(), new Map(), new Map()];
  let PICK = null;
  function dusk(c, k) {
    let v = MEMO[k].get(c);
    if (v !== undefined) return v;
    if (!PICK) PICK = [[SL, LN, PL, TP.rink, P.hair], [PL, FL, WD, SK, RED, LD]].map(f => [].concat(...f).map(V6.rgbOf));
    const [r, g, b] = V6.rgbOf(c), T = TINT[k], R = r * T[0], G = g * T[1], B = b * T[2];
    let best = null, bd = 1e9;
    if (c === CREAM) best = [r, g, b];                                   // what is pointed at stays lit; warm colours stay warm
    else for (const q of PICK[r > b + 14 ? 1 : 0]) { const dr = q[0] - R, dg = q[1] - G, db = q[2] - B, d = 3 * dr * dr + 4 * dg * dg + 2 * db * db; if (d < bd) { bd = d; best = q; } }
    MEMO[k].set(c, v = V6.pack(best[0], best[1], best[2]));
    return v;
  }

  /* ---------------------------------------------------------- rocks, by hand
     levels 0..5, light from the upper left */
  const ROCK = {
    slab: ['...445555544433...', '.4455544444333322.', '444433333333222221', '333222333222111111', '332221222211111000', '222111111100000000', '.1110000000000000.'],
    big: ['.....4554.......', '...4455443......', '..455544433.....', '.44544443332....', '.4443343332211..', '444333333221111.', '4333322332211100', '3332221322111000', '3322111221110000', '.221100111000000', '..1100000000000.'],
    tall: ['...455...', '..45543..', '..44432..', '.4444321.', '.4334321.', '.33432211', '443322110', '433221100', '322111000', '.21100000'],
    mid: ['...4554..', '.44554432', '444433221', '333322110', '322111000', '.1100000.'],
    low: ['..45543..', '444433221', '332211100', '.1100000.'],
    bit: ['.453.', '44321', '.110.'],
    chip: ['45.', '321']
  };

  /* -------------------------------------------------------------- his poses */
  const SIT = V6.leo._A.sit.frames[0], sat = (d, o) => Object.assign({}, SIT, { d }, o), UP = [[-1, -3], [-1, -7]], OUT = [[-1, -3], [-3, -6]];
  V6.leo.defineAction('ma-ride', { loop: true, blink: true, still: 0, frames: [sat(220, { an: [[2, 1], [7, 0]] }), sat(220, { b: [-5, 5], an: [[2, 1], [7, -1]], fl: 'r2' })] });
  V6.leo.defineAction('ma-hail', { loop: true, still: 0, frames: [sat(150, { an: UP, hn: 'open', mouth: 'smile' }), sat(150, { an: OUT, hn: 'open', mouth: 'smile', fl: 'r1' })] });
  const cheer = (d, o) => Object.assign({ d, hn: 'open', hf: 'open', h: [0, -1], es: [0, -1], mouth: 'open' }, o);
  V6.leo.defineAction('ma-cheer', { loop: true, still: 0, frames: [cheer(170, { an: UP, af: [[1, -3], [1, -7]] }), cheer(170, { an: OUT, af: [[1, -3], [3, -6]], b: [0, 1], fl: 'r1' })] });
  const whirl = (d, o) => Object.assign({ d, fn: 'up', ff: 'up', hn: 'open', hf: 'open', mouth: 'open', ln: [[-2, -12], [-4, -9], [-6, -6]], lf: [[2, -12], [4, -9], [6, -6]] }, o);
  V6.leo.defineAction('ma-whirl', { loop: true, still: 0, frames: [whirl(120, { an: [[-3, -1], [-7, -2]], af: [[3, -1], [7, -2]] }), whirl(120, { an: [[-3, 0], [-7, 1]], af: [[3, 0], [7, 1]], fl: 'r2' })] });
  V6.leo.defineAction('ma-dizzy', { loop: true, still: 0, frames: [
    { d: 190, b: [-1, 0], h: [-1, 0], ey: 'h', an: [[-2, 1], [-4, 3]], af: [[2, 1], [4, 3]] }, { d: 160, b: [0, 1], ey: 'c', an: [[-1, 2], [-3, 4]], af: [[1, 2], [3, 4]], fl: 'r1' },
    { d: 190, b: [1, 0], h: [1, 0], ey: 'h', an: [[-2, 1], [-4, 2]], af: [[2, 1], [4, 2]], fl: 'r2' }, { d: 160, b: [0, 1], ey: 'c', an: [[-1, 2], [-3, 4]], af: [[1, 2], [3, 4]] }] });

  /* ------------------------------------------------------- small art, by hand */
  const PHOBOS = V6.sprite(['.aab..', 'aabbc.', 'abdbbc', '.bbbc.', '..cc..'], { a: SK[3], b: PL[6], c: PL[5], d: PL[4] });

  /** the ink line round what a small surface holds, and a second line in c when it is lit */
  function inked(s, out, c) {
    const W = s.W, b = s.buf, o = out.buf;
    o.set(b);
    for (let y = 1; y < s.H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!b[i] && (b[i - 1] || b[i + 1] || b[i - W] || b[i + W])) o[i] = INK; }
    if (c) { b.set(o); for (let y = 1; y < s.H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!b[i] && (b[i - 1] || b[i + 1] || b[i - W] || b[i + W])) o[i] = c; } }
    return out;
  }

  N.place('mars', { up: 'solar', bed: 'amb.mars', create(api) {
    /* ================================================================ the land */
    let lo = null, W = 0, H = 0, WW = 0, Y = 0, hz = 0, K = 1, BACK = 11, gy = null, shipX = 0;
    let near = null, near0 = null, dune = null, mesa = null, wall = null, cloud = null, stones = [], seats = [], pads = [], bumps = [], stars = [];
    let ix = null, sky = null, skyKey = '', cols = null, ob = null;
    const G = x => gy[clamp(Math.round(x), 0, WW - 1)];
    const layer = p => { const w = p === 1 ? WW : W + Math.ceil((WW - W) * p) + 1; return { p, w, top: new Int16Array(w).fill(H), y0: 0, d: null }; };
    /** a layer's map, from its highest row down */
    function open(l) { let m = H; for (let x = 0; x < l.w; x++) if (l.top[x] < m) m = l.top[x]; l.y0 = Math.max(0, m); l.d = new Uint8Array(l.w * (H - l.y0)); return l; }
    const lvl = (v, x, y) => clamp(Math.floor(v + B4[(x & 3) | ((y & 3) << 2)]), 0, 5);

    function layout(l) {
      const was = WW, wasW = W;
      lo = l; W = l.W; H = l.H;
      WW = Math.max(500, Math.round(W * 2.3));
      K = clamp(l.fh / 172, 0.45, l.tall ? 1.55 : 1.15);
      Y = l.tall ? Math.round(l.top + l.fh * 0.73) : Math.round(l.bot - clamp(l.fh * 0.17, 9, 36));
      BACK = l.tall ? 17 : Math.round(clamp(12 * K, 6, 13));
      hz = Y - BACK - Math.round(13 * K);
      const c0 = Math.round((WW - W) / 2), at = u => Math.round(c0 + u * W);
      shipX = at(l.tall ? 0.8 : 0.67);
      /* where he walks: rolling ground, level under the ship, and bumps to jump */
      bumps = [at(-0.18), at(-0.46), at(1.04), at(1.32)].filter(x => x > 60 && x < WW - 60);
      gy = new Float32Array(WW);
      const roll = x => 3.2 * Math.sin(x / 61 + 1) + 1.7 * Math.sin(x / 27);
      const flat = roll(shipX);
      for (let x = 0; x < WW; x++) {
        let h = roll(x);
        const e = Math.abs(x - shipX);
        if (e < 64) h = lerp(flat, h, clamp((e - 26) / 38, 0, 1));
        for (const b of bumps) { const q = Math.abs(x - b) / 25; if (q < 1) h -= 4.6 * K * (1 + Math.cos(q * Math.PI)); }
        gy[x] = Math.round(Y + h * Math.min(1, K));
      }
      /* things that stand still */
      const front = l.tall ? 34 : Math.round(8 * K);
      pads = [{ x: at(l.tall ? 0.5 : 0.89), d: front }, { x: at(-0.03), d: front }, { x: at(1.18), d: -5 }, { x: at(-0.32), d: front }, { x: at(1.5), d: front }].filter(p => p.x > 30 && p.x < WW - 30);
      seats = [at(l.tall ? 0.52 : 0.36), at(-0.33), at(1.44)].filter(x => x > 40 && x < WW - 60);
      buildWall(); buildMesas(); buildDunes(); buildNear(); buildSky();
      ix = new Uint8Array(W * H); cols = [0, 1, 2, 3].map(() => new Int16Array(W)); ob = new V6.Surface(W, H);
      him.set({ ground: G, min: 14, max: WW - 14 });
      C.x = shipX; C.y = G(shipX) - 4;
      if (was && (was !== WW || wasW !== W)) moved(WW / was);
      park();
    }

    /** the canyon's far wall, in the haze: a long rim, gullies, a wide gap where the Sun sets */
    function buildWall() {
      const l = wall = layer(0.12), h = 25 * K;
      for (let x = 0; x < l.w; x++) {
        const n = noise(x / 46, 1, 999, 11) * 0.7 + noise(x / 13, 2, 999, 12) * 0.3, step = Math.floor(n * 5) / 5;
        const gap = clamp((x - W * (lo.tall ? 0.64 : 0.44)) / 26, 0, 1) + clamp((8 - x) / 14, 0, 1) * 0.7;
        l.top[x] = Math.round(hz - h * (0.14 + 0.1 * noise(x / 9, 5, 999, 14) + clamp(gap, 0, 1) * (0.16 + 0.7 * step)));
      }
      open(l);
      for (let x = 0; x < l.w; x++) for (let y = l.top[x], q = 0; y < H; y++, q++) {
        const rib = noise(x / 3.4 + q * 0.12, q / 26, 999, 15), bed = hash(Math.floor((q + noise(x / 30, 1, 999, 3) * 3) / 2.6), 4, 9);
        const v = q === 0 ? 4 : 0.7 + rib * 1.8 + (bed - 0.5) * 1.1 + q * (0.13 / K);
        l.d[(y - l.y0) * l.w + x] = 32 + lvl(Math.min(v, y >= hz - 3 ? 5 : 4.6), x, y);
      }
    }

    /** mesas and buttes on a plain: caps, beds, buttresses, skirts of fallen rock */
    function buildMesas() {
      const l = mesa = layer(0.3), list = [], unit = W / 100;
      const add = (u, w, h) => list.push({ x: (u / 100) * W + (l.w - W) / 2 * 0.98, w: w * Math.max(0.8, unit / 3.4), h: h * K });
      add(76, 66, 46); add(105, 30, 31); add(47, 26, 23); add(-8, 34, 36); add(-30, 60, 26); add(132, 58, 42); add(57, 9, 17); add(lo.tall ? 16 : 12, 14, 12);
      const prof = (m, x) => {                                                   // height over the plain at x, and how much of it is cliff
        const s = m.h * 0.44, e = Math.abs(x - m.x) - m.w / 2;
        if (e > s * 1.35) return null;
        if (e > 0) return { h: s * Math.pow(1 - e / (s * 1.35), 1.35), cliff: false };
        const in2 = Math.min(1, -e / 5), notch = noise(x / 4.2, m.w, 999, 21) * 3.4 * (1 - in2 * 0.6);
        return { h: m.h * (in2 < 0.35 ? 0.72 : in2 < 0.7 ? 0.9 : 1) - notch * K, cliff: true };
      };
      const base = x => hz - 1.5 * K + Math.sin(x / 37) * 1.4 * K;
      for (let x = 0; x < l.w; x++) { let h = 0; for (const m of list) { const q = prof(m, x); if (q && q.h > h) h = q.h; } l.top[x] = Math.round(base(x) - h); }
      open(l);
      const put = (x, y, v) => { if (y >= l.y0 && y < H && x >= 0 && x < l.w) l.d[(y - l.y0) * l.w + x] = 24 + lvl(v, x, y); };
      for (let x = 0; x < l.w; x++) for (let y = Math.max(l.y0, Math.round(base(x))); y < H; y++) { const q = y - base(x); put(x, y, 3.2 + (noise(x / 24, y / 2.2, 999, 23) - 0.5) * 2.2 - q * 0.03); }
      for (const m of list) for (let x = Math.max(0, Math.floor(m.x - m.w)); x < Math.min(l.w, m.x + m.w * 1.2 + 40); x++) {
        const q = prof(m, x); if (!q) continue;
        const b = Math.round(base(x)), t = Math.round(b - q.h), foot = m.h * 0.42, side = clamp((x - m.x) / (m.w / 2 + 0.01), -1.4, 1.4);
        const rib = noise(x / 3.1, m.x, 999, 24), rib2 = noise((x + 1.4) / 3.1, m.x, 999, 24);       // buttresses, lit on their left
        for (let y = t; y < b + 1; y++) {
          const d = y - t, up = b - y;
          if (q.cliff && up > foot + (rib - 0.5) * 5 * K) {
            const bed = hash(Math.floor((y - b) / 2.4), m.w | 0, 7) - 0.5;
            put(x, y, d === 0 ? 5 : d < 2.5 ? 3.9 - (side > 0.45 ? 1 : 0) : 1.9 + (rib - rib2) * 5.5 + bed * 1.5 - (side > 0.3 ? (side - 0.3) * 2.2 : 0) + (side < -0.75 ? 1 : 0));
          } else put(x, y, 2.7 - side * 1.1 + (noise(x / 2.6 + up * 0.5, up / 5, 999, 26) - 0.5) * 2 + (d === 0 ? 0.8 : 0));
        }
      }
    }

    /** dunes: a lit back, a crest that winds down, a slip face in shade */
    function buildDunes() {
      const l = dune = layer(0.6), list = [], n = Math.ceil(l.w / 58);
      for (let i = -1; i <= n; i++) { const q = hash(i, 3, 41), r = hash(i, 5, 41); list.push({ x: i * 58 + q * 30, h: (5 + r * 11) * K, a: 46 + q * 30, b: 30 + r * 26, s: 5 + q * 7 }); }
      const base = Y - BACK - 1 * K, prof = (d, x) => { const e = x < d.x ? (d.x - x) / d.a : (x - d.x) / d.b; return e >= 1 ? 0 : d.h * (x < d.x ? Math.pow((1 + Math.cos(e * Math.PI)) / 2, 0.9) : Math.pow(1 - e, 1.5)); };
      for (let x = 0; x < l.w; x++) { let h = 0; for (const d of list) h = Math.max(h, prof(d, x)); l.top[x] = Math.round(base - 3 * K - h); }
      open(l);
      for (let x = 0; x < l.w; x++) for (let y = l.top[x]; y < H; y++) l.d[(y - l.y0) * l.w + x] = 16 + lvl(2.5 + (noise(x / 20, y / 3, 999, 44) - 0.5) * 1.6, x, y);
      list.sort((a, b) => b.h - a.h);                                             // the low ones stand in front
      for (const d of list) for (let x = Math.max(0, Math.floor(d.x - d.a)); x < Math.min(l.w, d.x + d.b); x++) {
        const h = prof(d, x), t = Math.round(base - 3 * K - h);
        for (let y = t; y < Math.round(base + 6); y++) {
          const q = y - (base - 3 * K - d.h), crest = d.x + q * 0.55 + d.s * Math.sin(q / (4.5 * K)) * Math.min(1, q / 5), lit = x < crest, e = crest - x;
          const rip = Math.sin((x * 0.16 + y * 1.25 + noise(x / 15, y / 6, 999, 45) * 5)) * 0.55;
          const v = lit ? (e < 1.2 ? 5 : 3.15 + rip - Math.max(0, (e - 12) * 0.02) + (y === t ? 1.2 : 0)) : 0.55 - e * 0.035 + (y === t ? 0.5 : 0);
          if (y >= l.y0 && y < H) l.d[(y - l.y0) * l.w + x] = 16 + lvl(v, x, y);
        }
      }
    }

    /** the ground he walks on: ripples that open toward the front, rocks, a ledge at each end of the valley */
    function buildNear() {
      const l = near = layer(1), end = x => Math.max(clamp((46 - x) / 34, 0, 1), clamp((x - WW + 46) / 34, 0, 1));
      for (let x = 0; x < WW; x++) l.top[x] = Math.round(gy[x] - BACK - noise(x / 21, 3, 999, 51) * 2.4 * K - end(x) * (13 + noise(x / 7, 9, 999, 52) * 6) * K);
      open(l);
      for (let x = 0; x < WW; x++) {
        const s = (gy[Math.max(0, x - 3)] - gy[Math.min(WW - 1, x + 3)]) * 0.28, c = Math.round(gy[x] - BACK - noise(x / 21, 3, 999, 51) * 2.4 * K);
        for (let y = l.top[x]; y < H; y++) {
          const d = y - c, i = (y - l.y0) * WW + x;
          if (d < 0) {                                                             // the ledge: beds of rock
            const bed = Math.floor((y + noise(x / 12, 4, 999, 53) * 2) / 3), rib = noise(x / 4.2, bed, 999, 54);
            l.d[i] = 40 + lvl(y === l.top[x] ? 4.6 : 1.5 + rib * 1.7 + (y + 1) % 3 * 0.25, x, y); continue;
          }
          const ph = Math.log(1 + d * 0.042) / 0.1, wob = noise(x / 41, 1, 999, 55) * 2.6 + noise(x / 13, 2, 999, 56) * 0.7 + noise(x / 60, ph * 0.22, 999, 59) * 1.6;
          const r = Math.sin(TAU * (ph + wob)), m = clamp(noise(x / 44, d / 13, 999, 57) * 2.6 - 0.75, 0, 1);
          const v = 2.45 + (noise(x / 74, d / 26, 999, 58) - 0.5) * 2.1 + (r > 0.45 ? 1.15 : r < -0.35 ? -0.95 : 0) * m + s * Math.exp(-Math.max(0, d - BACK) / 24) - Math.max(0, d - BACK - 10) * (0.012 / K);
          l.d[i] = 8 + (d === 0 ? (s < -0.35 ? 3 : 5) : lvl(v, x, y));
        }
      }
      /* rocks: a seat by each place he can watch from, the rest strewn */
      stones = [];
      const add = (k, x, y) => stones.push({ g: ROCK[k], x, y, w: ROCK[k][0].length, h: ROCK[k].length });
      const clear = (x, w) => Math.abs(x - shipX) > 30 + w && !pads.some(p => Math.abs(p.x - x) < 20 + w) && !seats.some(q => Math.abs(q - x) < 26 + w) && !bumps.some(b => Math.abs(b - x) < 22);
      for (const x of seats) add('slab', x - 1, Math.round(G(x)));
      const kinds = ['big', 'mid', 'tall', 'low', 'low', 'mid', 'bit', 'bit', 'chip', 'chip', 'bit', 'chip'], deep = H - Y;
      const gap = 15 - clamp((deep - 40) / 12, 0, 6);
      for (let i = 0, n = Math.round(WW / gap); i < n; i++) {
        const x = Math.round((i + hash(i, 1, 61)) * gap), k = kinds[Math.floor(hash(i, 2, 61) * kinds.length)], big = ROCK[k][0].length > 7;
        const back = hash(i, 3, 61) < 0.4, y = back ? Math.round(G(x) - BACK * (0.25 + 0.6 * hash(i, 4, 61))) : Math.round(G(x) + 5 + hash(i, 5, 61) * (deep - 4));
        if (!big || (clear(x, 8) && (back || y > G(x) + 13))) add(k, x, y);
      }
      stones.sort((a, b) => a.y - b.y);
      for (const q of stones) q.g.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const y = q.y - q.h + j + 1, x = q.x + i; if (row[i] !== '.' && x >= 0 && x < WW && y >= l.y0 && y < H) l.d[(y - l.y0) * WW + x] = 40 + +row[i]; } });
      near0 = l.d.slice();
    }

    /** thin high cloud (a map that wraps) and the stars */
    function buildSky() {
      const w = 480, h = hz + 8;
      cloud = { w, h, d: new Float32Array(w * h) };
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const band = Math.sin(Math.PI * clamp((y - h * 0.06) / (h * 0.74), 0, 1)), a = noise(x / 40, y / (5 * K), 12, 71), b = noise(x / 15, y / 2.6 + noise(x / 30, 2, 16, 73) * 4, 32, 72);
        cloud.d[y * w + x] = Math.max(0, a * 0.66 + b * 0.5 - 0.62) * 4.4 * band;
      }
      stars = [];
      for (let i = 0, n = Math.round(W * hz / 210); i < n; i++) stars.push({ x: Math.floor(hash(i, 1, 81) * W), y: Math.floor(hash(i, 2, 81) * hz), k: hash(i, 3, 81), p: hash(i, 4, 81) * 9 });
      sky = new Uint32Array(W * h); skyKey = '';
    }

    /* ============================================================== the evening
       ev: seconds into it, or -1 by day. The Sun sinks at the left, night, and it
       comes up at the right and swings back over (he faces north, as in the
       southern half of Mars), so the shadows turn with it. */
    const EV = { set: 5, dark: 8, up: 10.2, full: 11.3, end: 13.6, still: 4 }, E = { x: 0, y: 0, el: 0.9, L: 0, up: true, sx: 0.6, sy: 0.12, sk: 1, blue: 0 };
    let ev = -1;
    function evening(dt) {
      if (ev >= 0 && V6.motion) { ev += dt; if (ev >= EV.end) ev = -1; }
      const xd = Math.round(lo.tall ? W * 0.29 : Math.min(W * 0.29, W / 2 - 80 * V6.stage.T / lo.px - 14)), yd = Math.min(hz - 22, lo.top + (lo.tall ? 92 : Math.round(38 * Math.min(1, K)))), low = hz + 9;
      let x = xd, y = yd, el = 0.9, L = 0;
      if (ev >= 0 && ev < EV.dark) {
        const s = clamp(ev / (EV.set + 0.5), 0, 1), q = s * s * (3 - 2 * s);
        x = lerp(xd, setX(), q); y = lerp(yd, low, q); el = lerp(0.9, -0.06, q);
        L = ev < EV.set ? 2.15 * Math.pow(ev / EV.set, 1.35) : lerp(2.15, 4, (ev - EV.set) / (EV.dark - EV.set));
        if (!V6.motion) y = Math.min(y, hz - 7);                                    // the still: on the horizon, not under it
      } else if (ev >= EV.dark && ev < EV.up) { y = low + 9; el = -0.2; L = 4; }
      else if (ev >= EV.up) {
        const s = (ev - EV.up) / (EV.end - EV.up), n = clamp((ev - EV.up) / (EV.full - EV.up), 0, 1), q = 0.07 * n + 0.93 * V6.ease.inOutSine(clamp((ev - EV.full + 0.35) / (EV.end - EV.full + 0.35), 0, 1)), a = 1 - q;
        x = a * a * W * 0.9 + 2 * a * q * W * 0.74 + q * q * xd; y = a * a * low + 2 * a * q * (yd - (hz - yd) * 0.75) + q * q * yd; el = a * a * -0.06 + 2 * a * q * 1.9 + q * q * 0.9;
        L = s < 1 ? 4 - 1.9 * n - 2.1 * clamp((ev - EV.full) / 1.1, 0, 1) : 0;
      }
      E.x = Math.round(x); E.y = Math.round(y); E.el = el; E.L = L; E.up = y < hz - 1; E.blue = at5(BLUE, L) * clamp(1.5 - el * 1.9, 0, 1);
      const c = Math.max(0.26, Math.sin(Math.max(0, el))), way = clamp((W * 0.62 - x) / (W * 0.3), -1, 1);
      E.sx = way * 0.62 / c; E.sy = 0.12 + 0.12 * (1 - c); E.sk = clamp((el + 0.02) * 9, 0, 1) * clamp(3 - L, 0, 1);
    }
    /** where it goes down: a clear stretch of the far wall, between the rover and him */
    const setX = () => W * (lo.tall ? 0.4 : 0.262);

    /* =============================================================== the picture */
    function paintSky(g, T) {
      const h = cloud.h, w = cloud.w, sh = Math.floor(T * 1.3) % w, L = E.L, key = sh + '|' + L.toFixed(3) + '|' + E.blue.toFixed(2) + '|' + E.x + '|' + E.y;
      if (key !== skyKey) {
        skyKey = key;
        const top = at5(TOP, L), low = at5(LOW, L), blue = E.blue, g0 = at5([5, 5, 4, 1.6, 0], L), hal = at5([2.3, 2.1, 0.7, 0, 0], L), cw = at5([0.95, 1, 1.15, 0.9, 0.35], L);
        const R = Math.max(W * 0.46, 92), R2 = R * R;
        for (let y = 0; y < h; y++) {
          const base = lerp(top, low, Math.pow(y / h, 1.15)), dy = (y - E.y) * 1.3, row = y * w, by = (y & 3) << 2;
          for (let x = 0; x < W; x++) {
            const b = B4[(x & 3) | by], dx = x - E.x, d2 = dx * dx + dy * dy, cl = cloud.d[row + (x + sh) % w];
            let v = base + cl * cw, c = -1, e = 0;
            if (d2 < R2) {
              const q = 1 - Math.sqrt(d2) / R, k = q * q;
              v += hal * k;
              if (blue > 0) { e = blue * (k * 1.15 + cl * q * 0.1) + (b - 0.5) * 0.1; if (e > 0.27) c = GLOW[clamp(Math.floor(g0 + (e - 0.27) * 6.5 + b), 0, 8)]; }
            }
            sky[y * W + x] = c >= 0 ? c : (e > 0.17 ? SLATE : e > 0.08 ? ROSE : SKY)[clamp(Math.floor(v + b * 0.72 + 0.14), 0, 13)];
          }
        }
      }
      g.buf.set(sky);
      if (L > 1.5) {                                                               // stars, more as it darkens
        const k = Math.max(0, L - 1.7) / 2.3;
        for (const s of stars) {
          if (s.k > k * 1.1 || s.y > hz * (0.25 + k)) continue;
          const c = L < 3 ? PL[5] : s.k < 0.14 ? PL[7] : s.k < 0.5 ? SL[6] : PL[4];
          g.p(s.x, s.y, c);
          if (s.k < 0.06 && Math.sin(T * 1.9 + s.p) > 0.3) { g.p(s.x - 1, s.y, PL[4]); g.p(s.x + 1, s.y, PL[4]); g.p(s.x, s.y - 1, PL[4]); g.p(s.x, s.y + 1, PL[4]); }
        }
        const x = Math.round(W * 0.3), y = Math.round(hz - (lo.tall ? 92 : 50) * K), big = L > 2.6 && Math.sin(T * 3.1) > -0.35;      // home: the evening star, and its moon
        g.r(x, y, 2, 2, LY[5]);
        for (let i = 1; i < (big ? 4 : 2); i++) { const c = i === 1 ? LY[4] : i === 2 ? LY[2] : LY[0]; g.p(x - i, y, c); g.p(x + 1 + i, y + 1, c); g.p(x + 1, y - i, c); g.p(x, y + 1 + i, c); }
        if (L > 2.4) g.p(x + 6, y - 3, SL[7]);
      }
      const m = Math.floor(T * 0.55), px = Math.round(((W * 0.8 - m) % (W + 30) + W + 30) % (W + 30)) - 10, py = Math.round(lerp(lo.top, hz, lo.tall ? 0.34 : 0.42));      // Phobos and Deimos
      g.blit(PHOBOS, px, py); g.r(Math.round(W * 0.63), Math.round(lerp(lo.top, hz, lo.tall ? 0.5 : 0.56)), 2, 2, L > 2 ? PL[7] : FL[5]); g.p(Math.round(W * 0.63) + 1, Math.round(lerp(lo.top, hz, lo.tall ? 0.5 : 0.56)) + 1, PL[6]);
      if (E.y < h + 6) disc(g, L);
    }
    /** the Sun, two thirds as wide as it looks from the Earth */
    function disc(g, L) {
      const r = 5, day = L < 1.1;
      if (S.sun.on) { g.ell(E.x, E.y, r + 3, r + 3, P.cream); g.ell(E.x, E.y, r + 2, r + 2, day ? SK[1] : LY[1]); } else g.ell(E.x, E.y, r + 1, r + 1, day ? P.cream : LY[4]);
      g.ell(E.x, E.y, r, r, LY[5]);
    }

    /** every layer into ix, one look per pixel */
    function gather() {
      const L = [wall, mesa, dune, near], off = L.map(l => (l.p === 1 ? cam : Math.round(cam * l.p)));
      let y0 = H;
      for (let k = 0; k < 4; k++) { const c = cols[k], tp = L[k].top, o = off[k]; for (let x = 0; x < W; x++) { const v = tp[x + o]; c[x] = v; if (v < y0) y0 = v; } }
      y0 = Math.max(0, y0);
      ix.fill(0, 0, y0 * W);
      const [c0, c1, c2, c3] = cols, a = wall.d, b = mesa.d, c = dune.d, d = near.d;
      for (let y = y0; y < H; y++) {
        const ra = (y - wall.y0) * wall.w + off[0], rb = (y - mesa.y0) * mesa.w + off[1], rc = (y - dune.y0) * dune.w + off[2], rd = (y - near.y0) * WW + cam;
        for (let x = 0, i = y * W; x < W; x++, i++) ix[i] = y >= c3[x] ? d[rd + x] : y >= c2[x] ? c[rc + x] : y >= c1[x] ? b[rb + x] : y >= c0[x] ? a[ra + x] : 0;
      }
      return y0;
    }
    /** the shadow of something h px tall at (x, y) in the world; half(z): how wide it is z px up */
    function cast(x, y, h, half) {
      if (E.sk <= 0) return;
      const n = Math.ceil(h * E.sy);
      for (let j = 0; j < n; j++) {
        const z0 = j / E.sy, z1 = Math.min(h, (j + 1) / E.sy), w = half((z0 + z1) / 2 / h), a = x - cam + z0 * E.sx, b = x - cam + z1 * E.sx, Yj = Math.round(y) + j;
        if (Yj >= H) return;
        for (let X = Math.max(0, Math.round(Math.min(a, b) - w)), e = Math.min(W - 1, Math.round(Math.max(a, b) + w)); X <= e; X++) { const i = Yj * W + X; if (E.sk > B4[(X & 3) | ((Yj & 3) << 2)]) ix[i] = SHADE[ix[i]]; }
      }
    }
    /** ix to colours, in the light of the hour: the land goes dark from the ground up */
    function develop(g, y0) {
      const L = E.L, b = g.buf;
      if (L <= 0.02) { for (let i = y0 * W, n = W * H; i < n; i++) { const v = ix[i]; if (v) b[i] = LUT[v]; } return; }
      for (let y = y0; y < H; y++) {
        const k = clamp(L + (L > 3.9 ? 0 : clamp((y - hz) / 40, -0.5, 0.5) * 0.7), 0, 4), by = (y & 3) << 2;
        for (let x = 0, i = y * W; x < W; x++, i++) { const v = ix[i]; if (v) b[i] = LUT[Math.min(4, Math.floor(k + B4[(x & 3) | by] * 0.999)) * 64 + v]; }
      }
    }

    /* =================================================================== dust */
    const PN = 130, D = { n: 0, x: new Float32Array(PN), y: new Float32Array(PN), vx: new Float32Array(PN), vy: new Float32Array(PN), t: new Float32Array(PN), T: new Float32Array(PN), r: new Float32Array(PN) };
    let seed = 0;
    const rnd = () => hash(++seed, 7, 93);
    function puff(x, y, vx, vy, T, r) { const i = D.n; D.n = (i + 1) % PN; D.x[i] = x; D.y[i] = y; D.vx[i] = vx; D.vy[i] = vy; D.t[i] = 0; D.T[i] = T; D.r[i] = r; }
    function kick(x, n, k) { if (V6.motion) for (let i = 0; i < n; i++) { const a = rnd() * 2 - 1; puff(x + a * 7, G(x) - rnd() * 2, a * 26 * k, -(3 + rnd() * 11) * k, 0.45 + rnd() * 0.5, 1 + rnd() * 2.2 * k); } }
    function dust(q, dt) {
      const C4 = DUST[Math.round(E.L)];
      for (let i = 0; i < PN; i++) {
        if (D.T[i] <= 0) continue;
        D.t[i] += dt;
        const u = D.t[i] / D.T[i];
        if (u >= 1) { D.T[i] = 0; continue; }
        D.x[i] += D.vx[i] * dt; D.y[i] += D.vy[i] * dt; D.vx[i] *= 1 - 1.6 * dt; D.vy[i] *= 1 - 1.2 * dt;
        const r = D.r[i] * (0.7 + u * 1.3), x = Math.round(D.x[i]), y = Math.round(D.y[i]), R = Math.ceil(r), k = 1.05 - u;
        for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if (a * a + b * b <= r * r + 0.4 && k > V6.bay(x + a - cam, y + b)) q.p(x + a, y + b, C4[a + b < -0.4 ? 3 : 2]);
      }
    }
    /** marks in the sand, kept until he leaves (or the dust devil sweeps them) */
    function mark(x, y, v) { x = Math.round(x); y = Math.round(y); if (x < 0 || x >= WW || y < near.y0 || y >= H) return; const i = (y - near.y0) * WW + x; if (near.d[i] >> 3 === 1) near.d[i] = 8 + v; }
    function sweep(x) { for (let X = Math.max(0, Math.round(x) - 7), e = Math.min(WW - 1, Math.round(x) + 7); X <= e; X++) for (let y = Math.round(gy[X]) - 5; y < Math.min(H, gy[X] + 5); y++) { const i = (y - near.y0) * WW + X; near.d[i] = near0[i]; } }

    /* ==================================================================== him */
    const BASE = 27, LOCKED = { on: 1, off: 1, whirl: 1 };
    const him = api.astronaut({ g: 0.38, gait: 'walk', speed: BASE });
    let doing = null, next = null, held = 0, down = 0, coming = false, seatX = 0, hop = null, spun = null, dz = 0, cam = 0, camF = 0, T = 0, moving = V6.motion, ptr = null, ptrT = 9;
    him.onStep = (x, f) => { mark(x + f, G(x), 0); mark(x + f + 1, G(x), 0); mark(x + f, G(x) + 1, 4); if (rnd() < 0.5) puff(x - f * 3, G(x) - 1, -f * 7, -5, 0.4, 1); };
    him.onLand = x => { kick(x, 7, 0.8); for (let i = -3; i <= 3; i++) if (i) mark(x + i, G(x), Math.abs(i) > 1 ? 0 : 1); };

    /* the ones made first lie under the others */
    const S = { devil: api.spot('devil', { on: () => doDevil() }), sun: api.spot('sun', { on: () => doSun() }) };
    const C = N.craft(api, { kind: 'ship', him, board: inside => ask(() => toShip(inside)) });
    S.ship = C.spot; S.heli = api.spot('heli', { on: () => doHeli() }); S.rover = api.spot('rover', { on: () => doRover() }); S.me = api.spot('me', { on: () => doMe() });
    /* the ship's spot, from the world to the frame; past an edge, to the nose that looks in there */
    const seatShip = S.ship.seat;
    S.ship.seat = (x, y, w, h, show) => {
      if (peek.side) return seatShip(peek.side < 0 ? 11 : W - 11, peek.y, 22, 34, show);
      const a = Math.max(0, x - cam - w / 2), b = Math.min(W, x - cam + w / 2);
      return seatShip((a + b) / 2, y, Math.max(6, b - a), h, show);
    };
    /** seat a spot over something in the world, as much of it as shows */
    function over(s, x, y, w, h, show) {
      const a = Math.max(0, x - cam - w / 2), b = Math.min(W, x - cam + w / 2);
      s.seat((a + b) / 2, y, Math.max(6, b - a), h, show && b - a >= 7);
    }

    /** ask him for something: at once, or when he is back on his feet */
    function ask(fn) {
      if (C.mode === 'close' || C.mode === 'lift' || C.mode === 'gone') return;
      if (C.aboard || (LOCKED[doing] && V6.motion)) { next = fn; return; }
      next = null; fn();
    }
    /** he leaves what he was at */
    function take(what) {
      if (what !== 'board' && C.mode === 'board') C.reset();
      if (devil.state === 'come') devil.state = 'roam';
      rover.then = null; held = 0; dz = 0; coming = false; doing = what;
    }
    /** to x: a walk, or in long leaps when it is far; from a seat he stands up first */
    function send(x, done) {
      const go = () => { const d = Math.abs(x - him.x); him.set(d > 120 ? { gait: 'bound', speed: clamp(d / 4.6, 34, 88) } : { gait: 'walk', speed: d > 60 ? 38 : BASE }); him.goTo(x, done); };
      if (/^sit/.test(him.L.action) && V6.motion) { const was = doing; him.act('stand', { onDone: () => { if (doing === was) go(); } }); } else go();
    }
    function toShip(inside) {
      if (doing === 'ride') {
        if (Math.abs(rover.x - C.x) > 90 && V6.motion) { rover.target = C.x + (rover.x > C.x ? 44 : -44); rover.then = () => { off(); next = () => toShip(inside); }; return; }
        off(); next = () => toShip(inside); return;
      }
      take('board'); send(C.x, inside);
    }
    function doMe() { ask(() => { if (doing === 'ride') { off(); return; } take(null); him.jump(1); }); }
    function walk(x) { ask(() => { if (doing === 'ride') { rover.target = clamp(x, 44, WW - 44); rover.then = null; if (C.mode === 'board') C.reset(); if (!V6.motion) { put(rover.target); rover.target = null; } return; } take(null); send(x); }); }

    /* the hop on and off the rover: an arc between two places */
    function leap(x, y, done) { hop = { t: 0, x0: him.x, y0: him.mode === 'free' ? him.y : G(him.x) - him.z, x, y, done }; him.free(hop.x0, hop.y0); him.act('sp-rise'); api.play('suit.jump'); }
    function doRover() {
      ask(() => {
        if (doing === 'ride') { off(); return; }
        take('toRover'); rover.target = null; rover.hello = 1.6;
        const side = him.x < rover.x ? -1 : 1;
        if (!V6.motion) { ride(); return; }
        send(clamp(rover.x + side * 26, 14, WW - 14), () => { if (doing !== 'toRover') return; doing = 'on'; leap(0, 0, ride); });
      });
    }
    /** the rover's card: a ride, or, on it, the way off */
    let onIt = false;
    function card() { const now = doing === 'ride', w = api.words.spots.rover; if (now !== onIt) { onIt = now; S.rover.tell({ act: now ? w.off : w.act }); } }
    /** he is on: off they go, toward the longer side of the valley, over a bump */
    function ride() {
      doing = 'ride'; him.free(rover.x, G(rover.x)); him.act('ma-ride'); rover.sink = 2; rover.wave = 2.6; api.play('suit.land');
      const right = WW - rover.x > rover.x, ahead = bumps.filter(x => (right ? x > rover.x + 40 : x < rover.x - 40)), last = right ? Math.max(...ahead) : Math.min(...ahead);
      rover.target = clamp(ahead.length ? last + (right ? 58 : -58) : rover.x + (right ? 190 : -190), 44, WW - 44);
      if (!V6.motion) { const x0 = rover.x; put(x0 + (right ? 1 : -1) * Math.round(W * 0.2)); rover.f = right ? 1 : -1; rover.target = null; for (let x = Math.min(x0, rover.x); x < Math.max(x0, rover.x); x++) tracks(x); him.act('ma-hail'); }
    }
    function off() {
      doing = 'off'; rover.then = null; rover.top = 48;
      rover.target = Math.abs(rover.x - C.x) < 58 ? clamp(C.x + rover.f * 64, 44, WW - 44) : null;       // never left in front of the ship's door
      const x = clamp(rover.x - rover.f * 34, 16, WW - 16), done = () => { him.land(x); doing = null; kick(x, 6, 0.7); api.play('suit.land'); };
      if (!V6.motion) { done(); if (rover.target !== null) { put(rover.target); rover.target = null; } return; }
      leap(x, G(x), done);
    }

    /* ================================================================ the rover */
    const RW = 112, RH = 88, RX = 56, RY = 74, rs = new V6.Surface(RW, RH), ro = new V6.Surface(RW, RH), WHEEL = [];
    const rover = { x: 0, f: 1, v: 0, h: 0, vy: 0, air: 0, roll: 0, turn: 0, target: null, then: null, top: 64, sink: 0, hello: 0, wave: 0, idle: 3, tilt: 0, tr: 0, snd: 0, gx: 1, gy: 0 };
    const gf = x => { const a = clamp(x, 0, WW - 1.01), i = Math.floor(a), s = v => (gy[Math.max(0, v - 2)] + gy[Math.max(0, v - 1)] + gy[v] + gy[Math.min(WW - 1, v + 1)] + gy[Math.min(WW - 1, v + 2)]) / 5; return lerp(s(i), s(Math.min(WW - 1, i + 1)), a - i); };
    const bed = x => (gf(x - 19) + gf(x - 1) * 1.4 + gf(x + 18)) / 3.4;
    function wheel(k, far) {
      const id = k + (far ? 6 : 0);
      return WHEEL[id] || (WHEEL[id] = V6.make(13, 13, s => {
        for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
          const d = Math.hypot(x, y), a = Math.atan2(y, x) + k / 6 * (TAU / 12), cleat = Math.cos(a * 12) > 0.1;
          let c = 0;
          if (d < 5.8 && d >= 4.6 && (cleat || d < 5.1)) c = cleat ? (far ? SL[3] : SL[5]) : (far ? SL[1] : SL[3]);
          else if (d < 4.6 && d >= 3.4) c = far ? SL[2] : y < 0 ? SL[7] : SL[5];
          else if (d < 3.4) c = Math.cos(a * 6 / 1) > 0.35 && d > 1.4 ? (far ? SL[2] : SL[6]) : PL[1];
          if (d < 1.5) c = far ? SL[3] : SL[9];
          if (c) s.p(x + 6, y + 6, c);
        }
      }));
    }
    /* its body, from the deck down, facing right: r = -22..20, 12 rows */
    const BODY = V6.make(43, 12, s => {
      for (let x = 0; x < 43; x++) for (let y = 0; y < 12; y++) {
        if ((y > 9 && (x < 3 || x > 39)) || (y === 11 && (x < 5 || x > 37))) continue;
        s.p(x, y, y === 0 ? P.white : y < 8 ? (x > 38 ? SL[6] : y < 2 ? SL[9] : SL[8]) : y < 10 ? SL[6] : SL[4]);
      }
      for (const x of [12, 27]) s.vl(x, 1, 8, SL[6]);
      s.r(14, 3, 11, 5, SK[1]); s.r(14, 3, 11, 1, SK[2]); s.r(14, 3, 1, 4, SK[3]); s.hl(15, 5, 9, SK[0]); s.vl(19, 4, 4, SK[0]); s.p(16, 4, SK[3]); s.p(21, 4, SK[2]);   // foil
      s.r(29, 3, 8, 2, RED[2]); s.hl(29, 3, 8, RED[3]); s.r(4, 3, 5, 4, SL[4]); s.hl(4, 3, 5, SL[5]); for (let i = 0; i < 3; i++) s.p(30 + i * 2, 7, SL[4]);
    });
    function put(x) { rover.x = clamp(x, 44, WW - 44); rover.h = -bed(rover.x); rover.v = rover.vy = rover.air = 0; rover.tilt = clamp((gf(rover.x + 18) - gf(rover.x - 19)) / 37, -0.4, 0.4); }
    function drive(dt) {
      const R = rover, ride = doing === 'ride', edge = clamp(R.x, 44, WW - 44);
      let want = 0;
      R.hello = Math.max(0, R.hello - dt); R.wave = Math.max(0, R.wave - dt); R.sink = approach(R.sink, 0, 9, dt);
      if (ride && held) { want = held * 64; R.target = null; R.then = null; if ((held < 0 && R.x <= 46) || (held > 0 && R.x >= WW - 46)) want = 0; }
      else if (R.target !== null) {
        const d = R.target - R.x;
        if (Math.abs(d) < 1.5) { R.target = null; const f = R.then; R.then = null; if (f) f(); }
        else want = Math.sign(d) * Math.min(ride ? 64 : R.top, 4 + Math.sqrt(150 * Math.abs(d)));
      } else if (!doing && ev < 0 && !C.aboard) {                                  // left alone it pokes about, and comes after him when he is far
        R.idle -= dt;
        if (Math.abs(R.x - C.x) < 58) { R.target = clamp(C.x + (him.x < C.x ? 64 : -64), 44, WW - 44); R.top = 36; }
        else if (Math.abs(him.x - R.x) > Math.max(W * 0.8, 190)) { R.target = clamp(him.x + (him.x > R.x ? -64 : 64), 44, WW - 44); R.top = 36; }
        else if (R.idle < 0) { R.idle = 6 + rnd() * 6; const x = R.x + (rnd() < 0.5 ? -1 : 1) * (14 + rnd() * 12); if (Math.abs(x - C.x) > 58 && Math.abs(x - him.x) > 44) { R.target = clamp(x, 44, WW - 44); R.top = 9; } }
      }
      if (want && want * R.f < 0 && !R.turn && !(R.air > 0)) R.turn = 0.34;
      if (R.turn > 0) { const was = R.turn; R.turn = Math.max(0, R.turn - dt); if (was > 0.17 && R.turn <= 0.17) R.f = -R.f; want = 0; }
      R.v += clamp(want - R.v, -dt * (want ? 105 : 150), dt * (want ? 105 : 150));
      const x0 = R.x, a0 = -bed(x0);
      R.x = clamp(R.x + R.v * dt, 40, WW - 40); if (R.x === 40 || R.x === WW - 40) R.v = 0;
      if (R.x !== edge && Math.floor(x0) !== Math.floor(R.x) && R.air === 0) for (let x = Math.min(Math.floor(x0), Math.floor(R.x)); x < Math.max(Math.floor(x0), Math.floor(R.x)); x++) tracks(x);
      R.roll += R.v * dt / 5.6;
      /* over the ground: thrown as fast as it was rising, it falls no faster than Mars pulls */
      const a1 = -bed(R.x), vs = dt > 0 ? (a1 - a0) / dt : 0;
      R.vy -= 76 * dt; R.h += R.vy * dt;
      if (R.h <= a1 + 0.02) { if (R.air > 0.14) { R.sink = 3; kick(R.x - 18, 6, 1); kick(R.x + 18, 6, 1); api.play('suit.land', { rate: 0.7 }); } R.h = a1; R.vy = clamp(vs, -60, 60); R.air = 0; } else R.air += dt;
      R.tilt = approach(R.tilt, R.air > 0.1 ? R.tilt * 0.6 : clamp((gf(R.x + 18) - gf(R.x - 19)) / 37, -0.4, 0.4), 14, dt);
      const s = Math.abs(R.v);
      R.tr += s * dt;
      if (R.tr > 9 && R.air === 0) { R.tr = 0; if (s > 16) { puff(R.x - R.f * 22, G(R.x - R.f * 20) - 2, -R.v * 0.22, -7 - rnd() * 8, 0.7 + rnd() * 0.5, 1.3 + s / 45); } }
      R.snd -= dt; if (s > 14 && want && R.snd <= 0) { R.loud = true; api.play('mars.rover', { gain: ride ? 1 : 0.35 }); R.snd = 1.5; }
      if (s < 5) { R.snd = Math.min(R.snd, 0); if (R.loud && !want) { R.loud = false; if (V6.sound && V6.sound.hush) V6.sound.hush('mars.rover', 0.4); } }
    }
    /* two rows of tread. The real one's wheels print its laboratory's initials in Morse; so do these */
    const TREAD = '1011101110111000101110111010001011101010000000';
    function tracks(x) {
      const on = TREAD[((x % 46) + 46) % 46] === '1', y = G(x);
      mark(x, y, on ? 0 : 2); mark(x, y + 1, on ? 1 : 4); mark(x, y - 4, on ? 0 : 3);
    }
    const LOOKS = { x: 0, y: 0 };
    /** what holds its attention: the Sun as it sets, the helicopter, the pointer, him */
    function gaze(x, y) {
      let tx = him.x, ty = G(him.x) - 32;
      if (ev >= 0 && ev < EV.dark) { tx = E.x + cam; ty = E.y; } else if (heli.fly > 0.2 && Math.abs(heli.x - rover.x) < W * 0.7) { tx = heli.x; ty = heli.y; } else if (ptr && ptrT < 2.5) { tx = ptr.x + cam; ty = ptr.y; } else if (doing === 'ride' || C.aboard) { tx = x + rover.f * 60; ty = y; }
      LOOKS.x = tx - x; LOOKS.y = ty - y;
    }
    function drawRover(q, dt) {
      const R = rover, s = rs, fw = R.turn > 0 ? 0.42 + 0.58 * Math.abs(R.turn / 0.17 - 1) : 1, m = R.f * fw, by = Math.round(-R.h), sx = Math.round(R.x), X = r => Math.round(RX + r * m), sk = Math.round(R.sink), tl = r => Math.round(r * m * R.tilt * 0.9);
      const hang = R.air > 0.06 ? 2 : 0, hub = (r, up) => { const g0 = Math.round(gf(sx + r * m)) - by; return RY - 6 - (up || 0) + clamp(g0, -9, hang + 3 + tl(r)); }, k = ((Math.floor(R.roll * m / Math.abs(m) / (TAU / 12) * 6) % 6) + 6) % 6;
      const deck = r => RY - 25 + sk + tl(r);
      s.buf.fill(0);
      for (const r of [18, -1, -18]) s.blit(wheel((k + 2) % 6, true), X(r + 3) - 6, hub(r + 3, 3) - 6);
      /* the power source: a finned can, tipped up at the back */
      for (let i = 0; i < 10; i++) s.vl(X(-22 - i), deck(-22) + 2 - Math.round(i * 0.55), 8 - (i > 7 ? 2 : 0), i % 2 ? SL[3] : i === 8 ? SL[8] : SL[6]);
      /* the body, a column at a time, so it leans with the ground */
      const n = Math.round(43 * fw);
      for (let i = 0; i < n; i++) { const c = Math.floor((i + 0.5) / fw), r = c - 22, x = m > 0 ? X(-22) + i : X(-22) - i; for (let j = 0; j < 12; j++) { const v = BODY.buf[j * 43 + c]; if (v) s.p(x, deck(r) + j, v); } }
      /* rocker and bogie, then the near wheels */
      const bar = (r0, y0, r1, y1) => { s.line(X(r0), y0, X(r1), y1, SL[9]); s.line(X(r0), y0 + 1, X(r1), y1 + 1, SL[6]); };
      bar(18, hub(18), 9, deck(9) + 10); bar(9, deck(9) + 10, -6, deck(-6) + 9); bar(-6, deck(-6) + 9, -10, hub(-10) - 6); bar(-10, hub(-10) - 6, -1, hub(-1)); bar(-10, hub(-10) - 6, -19, hub(-19));
      for (const r of [18, -1, -19]) s.blit(wheel(k, false), X(r) - 6, hub(r) - 6);
      s.r(X(1) - 1, deck(1) + 9, 3, 3, SL[4]);
      /* the arm: folded, or up to say hello */
      const hi = R.hello > 0 && V6.motion ? Math.min(1, R.hello * 3, (1.6 - R.hello) * 6) : 0, a1 = lerp(-0.35, -1.15, hi), a2 = lerp(1.9, -0.9 + Math.sin(T * 13) * 0.45, hi), ax = 20 + Math.cos(a1) * 8, ay = deck(20) + 6 + Math.sin(a1) * 8, bx = ax + Math.cos(a2) * 8, bz = ay + Math.sin(a2) * 8;
      s.line(X(20), deck(20) + 6, X(ax), Math.round(ay), SL[8]); s.line(X(20), deck(20) + 7, X(ax), Math.round(ay) + 1, SL[6]); s.line(X(ax), Math.round(ay), X(bx), Math.round(bz), SL[8]); s.line(X(ax) + 1, Math.round(ay), X(bx) + 1, Math.round(bz), SL[6]);
      s.r(X(bx) - 2, Math.round(bz) - 1, 5, 4, SL[4]); s.p(X(bx) - 2, Math.round(bz) - 1, SL[7]); s.p(X(bx), Math.round(bz), RED[3]);
      /* aerials, the mast, and the head with its two eyes */
      s.vl(X(-19), deck(-19) - 5, 5, SL[6]); s.p(X(-19), deck(-19) - 6, RED[3]);
      if (doing !== 'ride' && doing !== 'on') { s.vl(X(-4), deck(-4) - 3, 3, SL[5]); s.r(X(-4) - 3, deck(-4) - 8, 6, 5, SL[8]); s.hl(X(-4) - 3, deck(-4) - 8, 6, P.white); s.box(X(-4) - 2, deck(-4) - 7, 4, 3, SL[6]); }
      s.r(X(12) - 1, deck(12) - 13, 3, 13, SL[8]); s.vl(X(12) + 1, deck(12) - 13, 13, SL[6]); s.r(X(12) - 2, deck(12) - 2, 5, 2, SL[5]); s.hl(X(12) - 1, deck(12) - 7, 3, RED[2]);
      gaze(sx + 12 * m, by - 44);
      const gx = LOOKS.x < -9 ? -1 : LOOKS.x > 9 ? 1 : 0, gyy = LOOKS.y < -20 ? -1 : LOOKS.y > 18 ? 1 : 0;
      R.gx = approach(R.gx, gx, 8, dt); R.gy = approach(R.gy, gyy, 8, dt); if (!V6.motion) { R.gx = gx; R.gy = gyy; }
      const ex = Math.round(R.gx), ey = Math.round(R.gy), lamp = E.L > 1.6 ? own : c => c, hx = X(12) - 7 + ex, hy = deck(12) - 20 + (ey < 0 ? -1 : 0), shut = V6.motion && (T % 4.3 < 0.13 || (T % 4.3 > 0.3 && T % 4.3 < 0.4));
      s.r(hx + 1, hy, 13, 8, SL[9]); s.vl(hx, hy + 1, 6, P.white); s.vl(hx + 14, hy + 1, 6, SL[7]); s.hl(hx + 1, hy + 7, 13, SL[7]); s.r(hx + 6, hy - 2, 3, 2, SL[7]);
      for (let e = 0; e < 2; e++) {
        const x = hx + 1 + e * 7, y = hy + 1;
        s.r(x, y, 6, 6, SL[3]); s.r(x + 1, y + 1, 4, 4, shut ? SL[7] : lamp(TP.rink[3]));
        if (shut) s.hl(x + 1, y + 3, 4, SL[4]); else { s.r(x + 2 + ex, y + 2 + ey, 2, 2, INK); s.p(x + 1, y + 1, lamp(P.white)); }
      }
      q.blit(inked(s, ro, S.rover.on ? CREAM : 0), sx - RX, by - RY);
      R.seat = { x: sx + Math.round(-6 * m), y: by - 25 + 6 + sk + Math.round(-6 * m * R.tilt * 0.9) };
    }

    /* =========================================================== the helicopter */
    const hs = new V6.Surface(60, 48), ho = new V6.Surface(60, 48);
    const heli = { x: 0, y: 0, pad: 0, to: 0, mode: 'down', t: 0, fly: 0, spin: 0, a: 0, a0: 0, turn: 0, turns: 0, vx: 0, front: true, snd: 0 };
    const padY = i => G(pads[i].x) + pads[i].d;
    /** the next place to land: near him, on screen, and not where it stands */
    function nextPad() {
      let best = heli.pad, bd = 1e9;
      pads.forEach((p, i) => { const d = Math.abs(p.x - him.x) + (p.x < cam + 20 || p.x > cam + W - 20 ? 260 : 0); if (i !== heli.pad && Math.abs(p.x - rover.x) > 40 && d < bd) { bd = d; best = i; } });
      return bd > W ? heli.pad : best;
    }
    function doHeli() {
      const L = heli;
      if (!V6.motion) {                                                             // a still: over his head, then down again
        if (L.mode === 'loop') { L.pad = L.to; park1(); if (him.L.action === 'ma-cheer') him.act('idle'); } else { L.to = nextPad(); L.mode = 'loop'; L.fly = 1; const h = him.head(); L.x = h.x + 26; L.y = h.y - 16; if (!doing && !C.aboard) { him.facing = 1; him.act('ma-cheer'); } }
        return;
      }
      if (L.mode === 'loop') { L.turns = Math.min(L.turns + 1, 4); return; }
      if (L.mode === 'home') { L.mode = 'loop'; L.turns = 1; L.a0 = L.a; L.t = 0; return; }
      if (L.mode === 'land') { L.mode = 'up'; L.t = 0.75; return; }
      if (L.mode === 'down') { L.mode = 'up'; L.t = 0; L.to = nextPad(); api.play('mars.heli'); L.snd = 2.2; }
    }
    function park1() { const L = heli; L.mode = 'down'; L.t = 0; L.fly = 0; L.x = pads[L.pad].x; L.y = padY(L.pad); L.vx = 0; L.spin = 0; L.front = pads[L.pad].d > 0; }
    function flyHeli(dt) {
      const L = heli, g0 = padY(L.mode === 'up' ? L.pad : L.to), x0 = L.x;
      if (!V6.motion) return;
      L.t += dt;
      const go = (x, y, k) => { L.x = approach(L.x, x, k, dt); L.y = approach(L.y, y, k, dt); };
      if (L.mode === 'down') { L.spin = Math.max(0, L.spin - dt * 1.1); L.fly = 0; }
      else {
        L.fly = 1; L.spin = Math.min(1, L.spin + dt * 1.3);
        L.snd -= dt; if (L.snd <= 0) { api.play('mars.heli'); L.snd = 2.2; }
        const h = him.head(), hx = C.aboard ? C.x : h.x, hy = C.aboard ? C.y - 72 : h.y;
        if (L.mode === 'up') { if (L.t > 0.7) L.y = approach(L.y, g0 - 26, 2.4, dt); if (L.t > 1.7) { L.mode = 'loop'; L.t = 0; L.turns = 2; L.a = L.a0 = L.x > hx ? 0 : Math.PI; } }
        else if (L.mode === 'loop') {                                               // round and round his head, near side and far side
          L.a += dt * 2.7 * clamp(L.t * 1.6, 0.3, 1);
          const w = Math.min(38, W * 0.17);
          go(clamp(hx, cam + 30, cam + W - 30) + Math.cos(L.a) * w, Math.max(lo.top + 26, hy - 4 + Math.sin(L.a) * 9), 5);
          L.front = Math.sin(L.a) > -0.1;
          if (L.a > L.turns * TAU + L.a0) { L.mode = 'home'; L.t = 0; }
        } else if (L.mode === 'home') { const p = pads[L.to].x; L.front = pads[L.to].d > 0; go(p, g0 - 24, 2.6); if (Math.abs(L.x - p) < 1.5 && L.t > 0.8) { L.mode = 'land'; L.t = 0; } }
        else if (L.mode === 'land') { go(pads[L.to].x, g0 - 24 * (1 - clamp(L.t / 1.1, 0, 1)), 12); if (L.t > 1.25) { L.pad = L.to; const s = L.spin; park1(); L.spin = s; if (V6.sound && V6.sound.hush) V6.sound.hush('mars.heli', 0.9); } }
        if (L.y > G(L.x) - 34 && rnd() < dt * 26 * L.spin) { const a = rnd() < 0.5 ? -1 : 1; puff(L.x + a * (6 + rnd() * 8), g0 - 1, a * (20 + rnd() * 26), -2 - rnd() * 5, 0.5 + rnd() * 0.4, 1 + rnd() * 1.6); }
      }
      L.vx = approach(L.vx, dt > 0 ? (L.x - x0) / dt : 0, 8, dt); if (L.spin > 0) L.turn += dt * (4 + 46 * L.spin);
      /* he follows it with his whole body, arms up */
      const air = L.mode !== 'down' && L.t + (L.mode === 'up' ? -0.6 : 1) > 0;
      if (!doing && !C.aboard && him.mode === 'ground' && him.target === null) {
        if (air && C.mode !== 'board') { if (him.L.action !== 'ma-cheer') him.act('ma-cheer'); if (Math.abs(L.x - him.x) > 7) him.facing = L.x > him.x ? 1 : -1; }
        else if (him.L.action === 'ma-cheer') him.act('idle');
      }
    }
    function drawHeli(q) {
      const L = heli, s = hs, x = Math.round(L.x), y = Math.round(L.y), cx = 30, by = 43, tip = L.mode === 'down' ? 0 : clamp(L.vx / 60, -1, 1) * 0.13, Yx = (dx, yy) => by + yy + Math.round(dx * tip);
      s.buf.fill(0);
      /* four thin legs, the box with its foil and its eye, the mast */
      for (const [a, b, c] of [[-2, -7, SL[4]], [2, 7, SL[4]], [-4, -11, SL[6]], [4, 11, SL[6]]]) { const far = Math.abs(b) < 9 ? -2 : 0; s.line(cx + a, Yx(a, -8), cx + b, Yx(b, far), c); s.hl(cx + b - 1, Yx(b, far), 3, SL[7]); }
      for (let i = -5; i <= 4; i++) for (let j = 0; j < 8; j++) s.p(cx + i, Yx(i, -14 + j), j === 0 ? P.white : i < 0 ? (j < 3 ? SL[9] : (i + j) % 3 ? SK[2] : SK[1]) : j < 3 ? SL[8] : (i + j) % 3 ? SK[1] : SK[0]);
      s.r(cx - 1, Yx(0, -10), 3, 3, SL[1]); s.p(cx - 1, Yx(0, -10), TP.rink[2]);
      s.vl(cx, by - 25, 11, SL[7]); s.vl(cx + 1, by - 25, 11, SL[4]);
      /* two rotors, one over the other, turning against each other: blades, then a blur */
      const a = L.turn, blur = V6.motion ? L.spin > 0.45 : L.mode === 'loop', rotor = (yy, ang, n) => {
        if (blur) { const f = Math.floor(T * 30) + n; for (let i = -23; i <= 23; i++) { const e = Math.abs(i); if (e < 2) continue; const c = (i * 3 + f * 5) % 7 < 2 ? SL[8] : (i + f) % 2 ? SL[5] : SL[3]; if ((i + f) % 4) s.p(cx + i, Yx(i, yy), c); if (e > 12 && (i + f) % 3 === 0) s.p(cx + i, Yx(i, yy - 1), SL[6]); } return; }
        const w = Math.max(3, Math.abs(Math.cos(ang)) * 23); for (let i = -Math.round(w); i <= w; i++) { const e = Math.abs(i) / 23; s.p(cx + i, Yx(i, yy + (e > 0.72 && L.spin < 0.2 ? 1 : 0)), e > 0.86 ? RED[3] : SL[3]); if (e < 0.55 && e > 0.12) s.p(cx + i, Yx(i, yy + 1), SL[2]); }
      };
      rotor(-19, a + 0.35, 0); rotor(-23, -a + 1.05, 1);
      s.r(cx - 1, Yx(0, -20), 3, 2, SL[8]); s.r(cx - 1, Yx(0, -24), 3, 2, SL[8]);
      s.r(cx - 5, Yx(0, -28), 11, 2, LN[6]); s.hl(cx - 5, Yx(0, -29), 11, TP.rink[1]); s.p(cx - 3, Yx(0, -29), TP.rink[3]); s.vl(cx, Yx(0, -27), 3, SL[6]);
      inked(s, ho, S.heli.on ? CREAM : 0);
      for (let j = 10; j < 27; j++) for (let i = 0; i < 60; i++) { const k = j * 60 + i; if (Math.abs(i - cx) > 6 && ho.buf[k] === INK) ho.buf[k] = 0; }      // the blades are lines themselves
      q.blit(ho, x - cx, y - by);
    }

    /* =========================================================== the dust devil
       lane: 0 behind the crest of the near dunes, 1 where he walks */
    const devil = { x: 0, lane: 0.2, v: 0, k: 0, t: 0, state: 'off', dir: 1, wait: 0, life: 0 };
    const devY = () => lerp(Y - BACK - 3, G(devil.x), devil.lane) - (devil.lane < 1 ? lerp(0, 1, devil.lane) : 0), devH = () => (lo.tall ? 128 : clamp(92 * K, 46, 100)) * lerp(0.62, 1, devil.lane);
    function spawn(x, k) { const D2 = devil; D2.dir = x < cam + W / 2 ? 1 : -1; D2.x = x; D2.lane = 0.15; D2.v = D2.dir * 12; D2.k = k || 0; D2.t = 0; D2.life = 26 + rnd() * 10; D2.state = 'roam'; }
    function doDevil() {
      if (devil.state !== 'roam' && devil.state !== 'come') return;
      ask(() => {
        if (!V6.motion) { const x = clamp(him.x + (him.x > WW / 2 ? -1 : 1) * Math.round(W * 0.24), 30, WW - 30); if (doing === 'ride') { rover.target = null; } take('dizzy'); him.land(x); him.act('ma-dizzy'); dz = 4; devil.x = clamp(x + (x > cam + W / 2 ? -1 : 1) * 38, 10, WW - 10); devil.lane = 0.9; return; }
        if (doing === 'ride') { rover.target = null; rover.then = null; held = 0; if (C.mode === 'board') C.reset(); }
        else { take('wait'); if (/^sit/.test(him.L.action)) him.act('stand'); else him.stop(); him.facing = devil.x > him.x ? 1 : -1; }
        devil.state = 'come';
      });
    }
    /** up he goes */
    function lift() {
      if (doing === 'ride') rover.then = null;
      if (C.mode === 'board') C.reset();
      const room = him.x > WW / 2 ? -1 : 1, dir = him.x + devil.dir * W * 0.45 > 40 && him.x + devil.dir * W * 0.45 < WW - 40 ? devil.dir : room;
      spun = { t: 0, x: him.x, y: him.mode === 'free' ? him.y : G(him.x) - him.z, dir, dev: devil.x, a: 0, front: true };
      let to = him.x + dir * Math.min(W * 0.42, 150);
      for (const o of [rover.x, C.x]) if (Math.abs(to - o) < 44) to = o + dir * 46;
      spun.to = clamp(to, 24, WW - 24);
      doing = 'whirl'; held = 0; devil.state = 'carry'; him.free(spun.x, spun.y); him.act('ma-whirl'); api.play('mars.devil');
    }
    const CARRY = 3.5;
    function blow(dt) {
      const V = devil;
      if (!V6.motion) { V.k = 1; if (V.state === 'off') { V.state = 'roam'; } return; }
      V.t += dt;
      if (V.state === 'off') { V.wait -= dt; if (V.wait <= 0) spawn(rnd() < 0.5 ? cam - 16 : cam + W + 16); return; }
      if (V.state === 'come') {                                                      // to him, wherever he is
        const x = him.x, d = x - V.x; V.k = Math.min(1, V.k + dt * 2); V.lane = approach(V.lane, 1, 3, dt);
        V.v = approach(V.v, clamp(d * 3.4, -150, 150), 6, dt); V.x += V.v * dt; if (d) V.dir = d > 0 ? 1 : -1;
        if (doing === 'wait' && Math.abs(d) > 4) him.facing = d > 0 ? -1 : 1;
        if (Math.abs(d) < 7 && !LOCKED[doing] && !C.aboard) lift();
      } else if (V.state === 'carry') { V.k = 1; V.lane = approach(V.lane, 1, 5, dt); }
      else {
        V.life -= dt; V.k = clamp(V.k + (V.life > 0 ? dt * 0.9 : -dt * 0.7), 0, 1);
        V.lane = approach(V.lane, 0.5 + 0.5 * Math.sin(V.t * 0.33 - 1.1), 1.2, dt);
        V.v = approach(V.v, V.dir * (11 + 6 * Math.sin(V.t * 0.8)), 2, dt); V.x += V.v * dt;
        const sx = V.x - cam;
        if (V.dir > 0 ? sx > W + 26 : sx < -26) V.life = -9, V.k = 0; else if (sx < -26 && V.dir > 0 && sx < -60 || sx > W + 60) V.k = 0, V.life = -9;
        if (V.k <= 0 && V.life <= 0) { V.state = 'off'; V.wait = 1.6 + rnd() * 1.5; }
      }
      if (V.lane > 0.72) sweep(V.x);
      if (V.k > 0.5 && rnd() < dt * 9 * V.k) puff(V.x + (rnd() - 0.5) * 16, devY() - rnd() * 3, (rnd() - 0.5) * 50, -4 - rnd() * 10, 0.6 + rnd() * 0.4, 1 + rnd() * 1.5);
    }
    /** him, inside it: round, up, along, and down again on his feet */
    function carry(dt) {
      const Q = spun; Q.t += dt;
      const u = clamp(Q.t / CARRY, 0, 1), up = Math.sin(Math.PI * Math.pow(u, 0.86));
      devil.x = lerp(Q.dev, Q.to, u * u * (3 - 2 * u));
      const o = u * TAU * 3 + (Q.dir > 0 ? 0 : Math.PI), r = 15 * Math.sin(Math.PI * u), settle = clamp(u * 7, 0, 1);
      Q.px = lerp(Q.x, devil.x, settle) + Math.cos(o) * r; Q.py = lerp(Q.y, G(devil.x), settle) - up * (lo.tall ? 74 : clamp(50 * K, 26, 56)); Q.front = Math.sin(o) > 0; Q.face = Math.cos(o + 1.57) > 0 ? 1 : -1;
      Q.a = TAU * 4 * (u * u * (3 - 2 * u)) * Q.dir;
      him.free(Q.px, Q.py);
      if (u >= 1) { him.land(devil.x); him.facing = Q.dir; doing = 'dizzy'; dz = 2.1; him.act('ma-dizzy'); kick(him.x, 8, 0.9); api.play('suit.land'); devil.state = 'roam'; devil.dir = Q.dir; devil.v = Q.dir * 40; devil.t = -1.6; devil.life = 12; spun = null; const f = next; next = null; if (f) f(); }
    }
    function drawDevil(q) {
      const V = devil; if (V.k <= 0) return;
      const by = Math.round(devY()), Hh = Math.round(devH() * (0.35 + 0.65 * V.k)), sc = lerp(0.62, 1, V.lane), lean = clamp(V.v / 60, -1, 1) * -0.2 + 0.03, t = T, C4 = DUST[Math.round(E.L)], lit = S.devil.on ? CREAM : 0;
      for (let j = Hh; j >= 0; j--) {
        const k = j / Hh, y = by - j, foot = Math.max(0, 1 - j / (9 * sc)), cx = V.x + lean * j + (Math.sin(t * 2.3 + k * 5.2) * (1 + 5 * k) + Math.sin(t * 5.1 - k * 9) * 1.2) * sc;
        const w = (3 + 13 * Math.pow(k, 1.15) + foot * foot * 11 + Math.sin(j * 0.5 - t * 11) * (0.7 + k)) * sc, a = V.k * (1.1 - 0.42 * k - (k > 0.78 ? (k - 0.78) * 2.9 : 0) - foot * 0.3);
        const x0 = Math.round(cx - w), x1 = Math.round(cx + w);
        for (let x = x0; x <= x1; x++) {
          const u = (x - cx) / w, b = V6.bay(x - cam, y);
          if (a * (1.14 - 0.75 * u * u) <= b) continue;
          const band = Math.sin(u * 2.4 + t * 9 - j * 0.3 / sc) * (1 - foot * 0.8) + Math.sin(u * 5 + t * 14 - j * 0.71 / sc) * 0.35;
          q.p(x, y, C4[clamp(Math.floor(1.75 + band * 0.95 - u * 1.05 + foot * 0.8 + (b - 0.5) * 0.9), 0, 3)]);
        }
        if (lit && k < 0.92 && j > 8 * sc) { q.p(x0 - 1, y, lit); q.p(x1 + 1, y, lit); }
      }
      for (let i = 0; i < 16; i++) {                                                  // what it picks up, going round its foot
        const a = i * 2.4 + t * (7 + hash(i, 1, 5) * 3), r = (7 + hash(i, 2, 5) * 11) * sc * V.k, y = by - Math.pow(hash(i, 3, 5), 2) * 20 * sc + Math.sin(a) * 2, x = V.x + Math.cos(a) * r;
        if (i < 5) q.p(x, y, i % 2 ? SK[0] : C4[0]); else { q.r(x - 1, y, i % 3 ? 3 : 2, 1, C4[Math.sin(a) > 0 ? 3 : 2]); if (i % 2) q.r(x - 1, y - 1, 2, 1, C4[2]); }
      }
    }

    /* ============================================================ the evening, asked for */
    function doSun() {
      if (!V6.motion) { ev = ev >= 0 ? -1 : EV.still; evening(0); if (ev >= 0) ask(sitDown); else if (doing === 'sit') { doing = null; him.act('idle'); } return; }
      if (ev < 0) { ev = 0; api.play('mars.dusk'); } else if (ev > EV.up) return;
      ask(sitDown);
    }
    /** to the nearest flat rock, and down on it, facing the Sun; on the rover he stays where he is */
    function sitDown() {
      if (doing === 'ride') { rover.target = null; rover.then = null; held = 0; if (C.mode === 'board') C.reset(); return; }
      if (doing === 'sit' || doing === 'seat') return;
      take('seat');
      seatX = seats.reduce((a, b) => (Math.abs(b - him.x) < Math.abs(a - him.x) ? b : a));
      send(seatX, () => { if (doing !== 'seat') return; doing = 'sit'; him.facing = -1; him.act('sitdown'); });
    }

    /* =========================================================== the ship, out of view
       its nose looks in at the edge it is past */
    const peek = { side: 0, k: 0, y: 0 };
    let NOSE = null;
    function lookIn(q, dt) {
      const x = C.x - cam, gone = C.mode === 'lift' || C.mode === 'gone', side = gone ? 0 : x < -13 ? -1 : x > W + 13 ? 1 : 0;
      if (side) peek.side = side;
      peek.k = V6.motion ? approach(peek.k, side ? 1 : 0, 9, dt) : side ? 1 : 0;
      if (!side && peek.k < 0.05) peek.side = 0;
      peek.y = Y - 36;
      if (!peek.side) return;
      if (!NOSE) NOSE = V6.make(44, 44, s => N.ship.draw(s, 22, 4 + N.ship.H));
      const d = -peek.side, k = peek.k + (S.ship.on ? 0.14 : 0) + (V6.motion ? 0.03 * Math.sin(T * 2.6) : 0);
      N.spin(q, NOSE, d > 0 ? lerp(-26, -2, k) : W - lerp(-26, -2, k), peek.y, d * 0.95, { outline: S.ship.on ? P.cream : null });
      if (T % 1.4 < 0.5 || !V6.motion) { const lx = d > 0 ? lerp(-26, -2, k) : W - lerp(-26, -2, k), a = d * 0.95, tx = Math.round(lx + Math.sin(a) * 19), ty = Math.round(peek.y - Math.cos(a) * 19); q.p(tx, ty, P.white); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.p(tx + i, ty + j, FL[3]); }
    }

    /* =================================================================== a frame */
    function park() { put(rover.x); if (heli.mode === 'down') park1(); }
    /** the world got another width: everything keeps its place in it */
    function moved(k) {
      const go = settle();
      for (const o of [him, rover, devil]) o.x *= k;
      him.land(Math.round(him.x)); put(Math.round(rover.x)); rover.target = null; rover.seat = null; doing = null;
      heli.pad = Math.min(heli.pad, pads.length - 1); park1();
      camF = cam = aim(true);
      if (go) C.leave();
    }
    /** nothing half done: motion was switched off, or the stage changed under it */
    function settle() {
      const go = C.mode === 'board';                                                 // he was on his way out: whoever called sends him again
      if (doing === 'whirl') { him.land(clamp(devil.x, 20, WW - 20)); him.act('idle'); }
      else if (doing === 'on') { doing = 'ride'; him.act('ma-ride'); }
      else if (doing === 'off') him.land(hop ? hop.x : him.x);
      if (LOCKED[doing] || /^(wait|toRover|board|dizzy|seat)$/.test(doing || '')) { doing = null; if (him.mode !== 'free') him.land(him.x); }
      spun = null; hop = null; dz = 0; held = 0; next = null; coming = false;
      if (/^(crouch|air|land)$/.test(him.mode)) him.land(him.x);                      // it went off in the middle of a jump
      if (C.mode === 'arrive' || C.mode === 'out' || C.mode === 'board') { const x = C.aboard ? home() : him.x; C.reset(); him.land(x); }
      if (heli.mode !== 'down') { heli.pad = heli.to; park1(); }
      if (devil.state !== 'roam') spawn(cam + W * 0.6, 1);
      rover.target = null; rover.then = null; rover.turn = 0; put(rover.x);
      ev = ev >= 0 && ev < EV.dark ? EV.still : -1;
      if (doing === 'sit' && ev < 0) { doing = null; him.act('idle'); }
      D.T.fill(0);
      return go;
    }
    const c0 = () => Math.round((WW - W) / 2), home = () => c0() + Math.round(W * (lo.tall ? 0.53 : 0.48));
    /** where the camera wants to be: he may move about the middle before it follows; it looks ahead of the rover */
    function aim(snap) {
      if (coming) return c0();
      const x = C.aboard ? C.x : doing === 'whirl' ? devil.x : him.x, a = doing === 'ride' ? 0.5 : 0.38, b = doing === 'ride' ? 0.5 : 0.6, look = doing === 'ride' && !snap ? rover.v * 0.55 : 0;
      return clamp(clamp(camF, x + look - W * b, x + look - W * a), 0, WW - W);
    }
    function step(t, dt) {
      if (moving !== V6.motion) { moving = V6.motion; if (settle()) C.leave(); }
      if (V6.motion) T += dt;
      ptrT += dt;
      if (next && !C.aboard && !LOCKED[doing] && C.mode !== 'arrive') { const f = next; next = null; f(); }
      evening(dt);
      if (dt > 0 || !V6.motion) { if (V6.motion) drive(Math.min(dt, 0.05)); flyHeli(dt); blow(dt); }
      if (doing === 'whirl') carry(dt);
      if (hop) {                                                                     // on, or off
        const h = hop; h.t += dt; const u = Math.min(1, h.t / 0.52), q = doing === 'on' ? rover.seat : h;
        him.free(lerp(h.x0, q.x, u), lerp(h.y0, q.y, u) - 15 * 4 * u * (1 - u)); him.facing = doing === 'on' ? (Math.abs(q.x - h.x0) > 4 && u < 0.7 ? Math.sign(q.x - h.x0) : rover.f) : him.facing;
        if (u > 0.55 && him.L.action !== 'sp-fall') him.act('sp-fall');
        if (u >= 1) { hop = null; h.done(); const f = next; if (f && !LOCKED[doing]) { next = null; f(); } }
      }
      if (doing === 'ride' && rover.seat) { him.free(rover.seat.x, rover.seat.y); him.facing = rover.f; const w = rover.wave > 0 && rover.wave < 2.2 || rover.air > 0.08, a = w ? 'ma-hail' : 'ma-ride'; if (V6.motion && him.L.action !== a) him.act(a); }
      if (doing === 'dizzy') { dz -= dt; if (dz <= 0) { doing = null; him.act('idle'); } }
      if (doing === 'sit' && ev < 0 && V6.motion) { doing = null; him.act('stand'); }
      /* the arrow keys: a step at a time while one is down */
      if (held && V6.motion && !doing && !C.aboard && him.mode === 'ground' && (him.target === null || (him.target - him.x) * held < 14)) { him.set({ gait: 'walk', speed: 38 }); him.goTo(him.x + held * 60); }
      if (!doing && !held && ptr && ptrT < 2.5 && him.target === null && him.mode === 'ground') him.L.lookAt(ptr.x + cam, ptr.y); else if (doing === 'sit') him.L.lookAt(E.x + cam, E.y); else him.L.lookAt(null);
      him.update(dt, t);
      camF = V6.motion ? approach(camF, aim(), doing === 'ride' ? 3 : 4.5, dt) : aim(true);
      cam = Math.round(camF);
    }

    /** the shadows of whatever stands in the sand */
    function shadows() {
      for (const q of stones) if (q.w > 5 && q.x + q.w > cam - 90 && q.x < cam + W + 90) cast(q.x + q.w / 2, q.y - 1, q.h, k => q.w * (0.5 - 0.3 * k));
      if (C.mode !== 'gone') cast(C.x, C.y - 1, N.ship.H * (C.lift ? Math.max(0, 1 - C.lift / 90) : 1), k => (k < 0.3 ? 15 - k * 14 : k < 0.7 ? 11 : 11 * (1 - (k - 0.7) * 3.1)));
      const a = clamp(1 + (rover.h + bed(rover.x)) / 40, 0.5, 1);
      cast(rover.x, G(rover.x), 25 * a, k => 24 - k * 3); cast(rover.x + 12 * rover.f + E.sx * 25, G(rover.x) + 25 * E.sy, 20, k => (k > 0.5 ? 7 : 1));
      if (devil.k > 0.3) cast(devil.x, devY(), devH() * 0.5, k => 3 + 7 * k);
      const g0 = padY(heli.mode === 'down' || heli.mode === 'up' ? heli.pad : heli.to), up = Math.max(0, g0 - heli.y);
      cast(heli.x + up * E.sx * 0.5, g0, 16, k => (k > 0.75 ? 14 : k > 0.4 ? 4 : 7));
      if (!C.aboard && doing !== 'ride' && doing !== 'on') { const lift2 = Math.max(0, G(him.x) - (him.mode === 'free' ? him.y : G(him.x) - him.z)); cast(him.x + lift2 * E.sx * 0.6, G(him.x), doing === 'sit' ? 28 : 38, k => (k > 0.62 ? 7 : 4)); }
      else if (!C.aboard) cast(rover.x - 6 * rover.f + E.sx * 24, G(rover.x) + 24 * E.sy, 30, k => (k > 0.6 ? 7 : 5));
    }
    /** a glint of wind over the sand */
    function wind() {
      if (!V6.motion) return;
      for (let i = 0; i < 7; i++) {
        const v = 26 + hash(i, 1, 33) * 20, s = WW + 120, x = ((hash(i, 2, 33) * s + T * v) % s) - 60 - cam, n = 9 + Math.floor(hash(i, 4, 33) * 16);
        if (x > W || x < -n) continue;
        const wx = clamp(Math.round(x + cam), 0, WW - 1), y = Math.round(gy[wx] + (hash(i, Math.floor((hash(i, 2, 33) * s + T * v) / s), 34) - 0.35) * (H - Y) * 0.9);
        if (y >= H || y < near.top[wx] + 2) continue;
        for (let k = 0; k < n; k++) { const X = Math.round(x) + k, j = y * W + X; if (X >= 0 && X < W && ix[j] >= 8 && ix[j] < 12 && B4[(X & 3) | ((y & 3) << 2)] < 0.75) ix[j]++; }
      }
    }
    function frame(g, t, dt) {
      step(t, dt);
      paintSky(g, T);
      const y0 = gather();
      wind(); shadows(); develop(g, y0);
      const late = E.L > 0.45, q = late ? ob : g;
      if (late) ob.buf.fill(0);
      q.push(-cam, 0);
      if (devil.lane < 0.55) drawDevil(q);
      if (!heli.front) drawHeli(q);
      C.draw(q, t, dt);
      if (E.L > 1.6 && C.mode === 'stand') { const x = C.x, y = C.y - 43; q.ell(x, y, 5, 5, own(FL[3])); q.ell(x - 1, y - 1, 3, 3, own(FL[4])); q.r(x - 2, y - 3, 2, 2, own(FL[5])); }      // he left the light on
      drawRover(q, dt);
      if (devil.lane >= 0.55 && (doing !== 'whirl' || C.aboard)) drawDevil(q);
      if (doing === 'whirl' && !C.aboard) {
        const Q = spun, F = N.figure({ action: 'ma-whirl', frame: Math.floor(T * 8) % 2, facing: Q.face });
        if (!Q.front) N.spin(q, F, Q.px, Q.py - 18, Q.a); drawDevil(q); if (Q.front) N.spin(q, F, Q.px, Q.py - 18, Q.a);
      } else if (!C.aboard) him.draw(q, { shadow: false, outline: S.me.on ? P.cream : undefined });
      if (doing === 'dizzy') stars3(q);
      if (heli.front) drawHeli(q);
      dust(q, dt);
      q.pop();
      lookIn(q, dt);
      if (late) nightfall(g);
      /* what can be clicked, where it is now */
      const free = !C.aboard && doing !== 'whirl' && doing !== 'on' && doing !== 'off';
      if (free) { const b = him.box(); over(S.me, b.x, b.y, 24, 42, C.mode !== 'lift'); } else S.me.seat(0, 0, 6, 6, false);
      card();
      over(S.rover, rover.x, -rover.h - 23, 62, 48, true);
      over(S.heli, heli.x, heli.y - 13, 40, 32, true);
      over(S.devil, devil.x, devY() - devH() * 0.64, 28, Math.round(devH() * 0.66), devil.k > 0.35 && (devil.state === 'roam' || devil.state === 'come'));
      S.sun.seat(E.x, E.y, 18, 18, E.up && (ev < 0 || ev < EV.dark || !V6.motion));
    }
    /** round his helmet, after a whirl */
    function stars3(q) {
      const h = him.head();
      for (let i = 0; i < 4; i++) { const a = T * 5 + i * TAU / 4, x = Math.round(h.x + Math.cos(a) * 15), y = Math.round(h.y - 5 + Math.sin(a) * 4), c = i % 2 ? P.white : FL[4]; q.p(x, y, c); q.p(x - 1, y, c); q.p(x + 1, y, c); q.p(x, y - 1, c); q.p(x, y + 1, c); }
    }
    /** what stands on the land, in what light is left */
    function nightfall(g) {
      const a = ob.buf, b = g.buf, L = Math.min(4, E.L);
      for (let y = 0, i = 0; y < H; y++) { const by = (y & 3) << 2; for (let x = 0; x < W; x++, i++) { const c = a[i]; if (!c) continue; const k = c >>> 24 === 254 ? 0 : Math.min(4, Math.floor(L + B4[(x & 3) | by] * 0.999)); b[i] = k ? dusk(c, k) : (c | 0xff000000) >>> 0; } }
    }

    addEventListener('blur', () => { held = down = 0; });                          // a key let go in another window is never heard
    C.onLift = k => { if (V6.motion && k < 0.8) for (let i = 0; i < 3; i++) { const a = rnd() < 0.5 ? -1 : 1; puff(C.x + a * rnd() * 14, C.y - rnd() * 4, a * (30 + rnd() * 70), -3 - rnd() * 12, 0.5 + rnd() * 0.6, 1.5 + rnd() * 2.4); } };
    /** as it was when he first saw it */
    function reset() {
      if (onIt) { onIt = false; S.rover.tell({ act: api.words.spots.rover.act }, true); }
      C.reset(); him.stop(); him.set({ gait: 'walk', speed: BASE }); him.land(home()); him.facing = -1;
      doing = null; next = null; held = down = 0; coming = false; hop = null; spun = null; dz = 0; ev = -1; ptr = null; T = 0;
      camF = cam = c0();
      Object.assign(rover, { x: c0() + Math.round(W * (lo.tall ? 0.2 : 0.155)), f: 1, v: 0, vy: 0, air: 0, turn: 0, target: null, then: null, sink: 0, hello: 0, wave: 0, idle: 5, tilt: 0, snd: 0, seat: null });
      heli.pad = 0; heli.mode = 'down'; park();
      devil.wait = 0; spawn(cam + W * (lo.tall ? 0.4 : 0.37), 1); devil.dir = -1;
      peek.side = 0; peek.k = 0; D.T.fill(0); near.d.set(near0); skyKey = '';
      evening(0);
    }
    return {
      layout, frame,
      enter: () => { reset(); coming = true; C.arrive(home(), () => { coming = false; }); },
      leave: reset,
      pointer: e => {
        if (e.type === 'leave') { ptr = null; return; }
        ptr = { x: e.x, y: e.y }; ptrT = 0;
        if (e.type === 'down' && !e.ui && e.y > Y - BACK - 12) walk(Math.round(e.x + cam));
      },
      key: e => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) {
          if (!V6.motion) { walk((doing === 'ride' ? rover.x : him.x) + d * 26); return true; }
          down = d;
          if (held !== d) ask(() => { if (doing !== 'ride') take(null); else if (C.mode === 'board') C.reset(); held = down; });
          return true;
        }
        if (e.key === 'ArrowUp') { if (!e.repeat) doMe(); return true; }
        return false;
      },
      keyup: e => { if (!/^Arrow(Left|Right)$/.test(e.key)) return false; down = 0; if (!held) return true; held = 0; if (!doing && him.mode === 'ground') him.stop(); return true; },
      rect: () => { const x = clamp(C.x - cam, 0, W); return { x: Math.round(x - 19), y: Math.round(C.y - N.ship.H), w: 38, h: N.ship.H }; }
    };
  } });
})();
