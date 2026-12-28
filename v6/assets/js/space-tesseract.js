'use strict';
/* v6 · space-tesseract.js: inside the black hole. Leonardo, 2026-12-27: "Make
   going into the black hole an Interstellar moment, with the Tesseract with a
   light at the end leading back home." An homage in spirit, drawn from nothing:
   a corridor of shelves without an end, every opening a moment at the pond, him
   afloat in the middle of it, and a warm light far down that leads home.

   THE CORRIDOR is worked out, not drawn: for every pixel the ray's hit on one of
   four walls (depth z = 1 at the picture's edge, a wall's half size / z on
   screen), then where on that wall's plan it landed (plan(), below): a rib, a
   board, a book, a small window, one of the big openings, and how deep inside it.
   That is kept (mat, lev, aux) until the camera moves; a frame only looks up its
   light: dimmer with distance from the light, a slow wave of it running toward
   us, everything through the Bayer matrix.

   THE MOMENTS (night, dusk, day) are Surfaces painted by hand, alive: he skates
   with a puck, sits by the lantern, shoots. They are seen THROUGH the openings,
   straight on, so the pixels stay whole. A knock: he floats over, raps on the
   glass, dust and a book come off the shelf, and the one inside stops, looks at
   the book, then up at us, tilts his head and waves or shrugs.

   THE STRINGS hang in the second rib like a viola's: C G D A (tess.strand, rate
   1, 1.498, 2.245, 3.364). One spot, one Tab stop: it sits on the string nearest
   the pointer. Click, brush across, keys 1 to 4; Enter plays them in turn.

   THE LIGHT breathes, and grows for as long as one stays. rect() is its core,
   for the film home.

   Motion off: the settled corridor; a knock shows the one inside looking up, a
   string its curve. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.place || !V6.leo) return;
  const N = V6.space, { noise, ramp, TAU } = N.art;
  const { clamp, lerp, hash, rng, bay, col, approach, ease } = V6, P = V6.PAL;
  const FL = P.flame, SK = P.skin, PL = P.plum, WD = P.wood, SL = P.slate, TP = P.topic, RED = P.groton, LN = P.ladder.night, LD = P.ladder.dusk, LY = P.ladder.day, INK = P.ink;

  const K = {
    period: 2, z0: 0.96,                       // the plan repeats every 2 depths; its first rib stands at the picture's edge
    rib: 0.07, open: 1, rib2: 1.09, mid: 1.52, midW: 0.045,   // rib, big opening up to `open`, rib, bay, upright, bay
    row: 0.62, row2: 0.21, board: 0.022,    // where the boards run, as shares of a wall's half height
    deep: 0.13,                             // how deep the shelves are
    grow: 50,                               // s until the light has grown by two thirds
    arrive: 3.4,                            // s of gliding in
    from: -9                                // depths he glides through on arrival
  };
  const RATE = [1, 1.498, 2.245, 3.364], HZ = [6.4, 7.7, 9.2, 11], AMP = [5.5, 4.6, 3.8, 3.2], LAST = [2.6, 2.3, 2, 1.7];

  /* ---------------------------------------------------- what things are made of
     Ten steps each, dark to light: a thing's own colours, then the light's. */
  const R10 = a => ramp(...a);
  const MATS = [
    R10([PL[0], PL[1], WD[0], WD[1], WD[2], WD[3], WD[4], SK[1], SK[2], SK[3]]),                          // 0 wood
    R10([PL[1], P.flameDeep, FL[0], FL[1], FL[2], FL[3], SK[2], SK[3], FL[5], FL[5]]),                    // 1 an edge that catches the light
    R10([LN[0], LN[0], LN[1], LN[2], LN[3], LN[5], LD[1], FL[0], FL[1], FL[3]]),                          // 2 the cool depth of a shelf
    R10([PL[0], PL[1], PL[2], PL[2], PL[3], PL[4], WD[4], SK[1], SK[2], SK[3]]),                          // 3 books: plum
    R10([PL[0], P.flameDeep, RED[0], RED[1], RED[1], RED[2], FL[1], FL[2], FL[3], FL[4]]),                // 4 books: Groton Red
    R10([LN[1], LN[4], LN[6], TP.rink[0], TP.rink[0], SL[4], PL[4], SK[1], SK[2], SK[3]]),                // 5 books: blue
    R10([PL[0], WD[0], WD[1], WD[2], WD[3], WD[4], SK[0], SK[1], SK[2], SK[3]]),                          // 6 books: leather
    R10([LN[2], LN[4], LN[6], LY[0], LY[0], LY[1], LY[1], LY[2], LY[2], LY[3]]),                          // 7 a jamb in the night's light
    R10([LD[1], LD[2], LD[2], LD[3], LD[3], LD[4], LD[4], LD[5], LD[5], LD[6]]),                          // 8 in the dusk's
    R10([LN[6], LY[0], LY[0], LY[1], LY[1], LY[2], LY[2], LY[3], LY[3], LY[4]])                           // 9 in the day's
  ];
  const RAMPS = new Uint32Array(MATS.length * 10); MATS.forEach((m, i) => RAMPS.set(m, i * 10));
  const CORE = ramp(FL[2], FL[3], SK[2], SK[3], FL[5], LY[5]);
  const EDGE = 60, SRC = 100;               // mat: EDGE + k an opening's rim (cream when lit), SRC + k a pixel of moment k

  /* the small shelves: b books, n d y a small window (night, dusk, day), . nothing.
     Per wall (left, right, ceiling, floor), 5 bays from near to far of 5 rows each;
     the first 3 bays are beside the opening, so only their outer rows count. First
     the nearest stretch, then every other one. */
  const WHAT = Uint8Array.from([
    'd...b b...b b...n b...b .b.b.', 'b...n b...b d...b bdbyb .bnb.', 'b...b ....b b.... b...b .b.b.', 'b...b b...b b...b b...b .b.b.',
    'b...b ....b b.... bnb.b .bdb.', '....b b...b b.... b.byb .bnb.', 'b.... ....b b.... b...b .b.b.', '....b b...b b.... b...b ..b..'
  ].join(' ').replace(/ /g, ''), c => '.bndy'.indexOf(c));
  const ROW = Float64Array.of(-1, -K.row, -K.row2, K.row2, K.row, 1);
  const BOOKH = Float32Array.from({ length: 1024 }, (_, i) => (hash(i, 1, 3) < 0.12 ? 0 : 0.56 + hash(i, 1, 4) * 0.36)), BOOKC = Uint8Array.from({ length: 1024 }, (_, i) => 3 + Math.floor(hash(i, 1, 5) * 4));

  /* -------------------------------------------------------- him, for this place */
  const LEGS = { ln: [[-2, -12], [-2, -8], [-5, -6]], lf: [[2, -12], [3, -9], [1, -6]], fn: 'up', ff: 'up', up: 2 };
  const act = (name, frames, o) => V6.leo.defineAction(name, Object.assign({ loop: true, still: 0, frames }, o));
  const fr = (d, o, legs) => Object.assign({ d }, legs === false ? {} : LEGS, o);
  act('ts-float', [fr(500, { an: [[-2, 2], [-5, 3]], af: [[2, 2], [5, 2]], hn: 'open', hf: 'open' }), fr(500, { an: [[-2, 1], [-5, 1]], af: [[2, 1], [5, 0]], hn: 'open', hf: 'open', fl: 'r1' })]);
  act('ts-reach', [fr(400, { an: [[2, 3], [5, 4]], af: [[4, 0], [8, -1]], hf: 'open', lean: 1 }), fr(400, { an: [[2, -2], [4, -5]], af: [[4, -3], [7, -7]], hf: 'open', es: [0, -1], h: [0, -1] }), fr(400, { an: [[2, 3], [4, 6]], af: [[4, 3], [7, 7]], hf: 'open', lean: 2, es: [0, 1] })]);
  act('ts-knock', [fr(90, { an: [[1, 3], [4, 4]], af: [[3, 1], [5, -1]], lean: 1 }), fr(90, { an: [[1, 3], [4, 4]], af: [[4, 0], [9, -2]], lean: 2 })]);
  act('ts-wave', [fr(160, { an: [[1, 2], [3, 4]], af: [[2, -3], [4, -7]], hf: 'open', mouth: 'smile' }), fr(160, { an: [[1, 2], [3, 4]], af: [[3, -3], [7, -6]], hf: 'open', mouth: 'smile' })]);
  /* and the one inside: skating with a stick, a shot, and what he does when we knock */
  const G0 = V6.leo._A.glide.frames, still = o => fr(300, o, false);
  act('ts-skate', G0.map(f => Object.assign({}, f, { props: null, an: [[2, 3], [5, 4]], af: [[2, 2], [6, 2]] })), { skates: true });
  act('ts-shoot', [
    still({ b: [0, 1], lean: 1, an: [[2, 3], [5, 4]], af: [[2, 2], [6, 2]] }),
    still({ b: [-1, 1], lean: -1, an: [[-3, 1], [-6, -1]], af: [[-1, 2], [-3, 2]], es: [1, 0] }),
    still({ b: [1, 2], lean: 2, hip: 2, an: [[2, 3], [5, 5]], af: [[3, 3], [7, 4]] }),
    still({ b: [1, 1], lean: 2, an: [[3, 1], [7, -1]], af: [[3, 0], [8, -3]], fl: 'r2' })
  ], { skates: true });
  act('ts-inside', [
    still({ h: [0, 1], es: [1, 1], an: [[0, 3], [1, 6]] }),                                              // 0 what was that?
    still({ h: [0, -1], es: [0, -1], lean: 0 }),                                                         // 1 up at us
    still({ h: [-1, 0], es: [0, -1], lean: -1, fl: 'r2' }),                                              // 2 his head tilted
    still({ b: [0, 1], h: [0, 0], es: [0, -1], wide: 1, an: [[-3, 1], [-6, -1]], af: [[3, 1], [6, -1]], hn: 'open', hf: 'open' }),   // 3 a shrug
    still({ h: [0, -1], es: [0, -1], an: [[-2, -3], [-3, -9]], hn: 'open', mouth: 'smile' }),             // 4, 5 a wave
    still({ h: [0, -1], es: [0, -1], an: [[-3, -2], [-7, -7]], hn: 'open', mouth: 'smile' }),
    still({ up: 3, h: [0, -1], an: [[-2, 0], [-4, -2]], af: [[2, 0], [4, -2]], hn: 'open', hf: 'open', mouth: 'open' })   // 6 startled
  ], { skates: true });

  /* ------------------------------------------------------------ the moments
     One place seen three times: the lodge on the far bank, pines, the ice. (c, f)
     is where he stands: the middle column and the row under his skates. */
  const TIMES = {
    night: { sky: [LN[0], LN[1], LN[2], LN[3], LN[4], LN[5], LN[6]], far: [SL[2], SL[1]], tree: [PL[0], SL[1], SL[3]], snow: [SL[5], SL[6], SL[7]], ice: [SL[2], SL[3], SL[4], SL[5]], wall: [WD[0], WD[1], WD[2]], lit: [FL[3], FL[4]], flake: SL[7], smoke: SL[4] },
    dusk: { sky: [LD[1], LD[2], LD[2], LD[3], LD[3], LD[4], LD[5]], far: [PL[3], PL[2]], tree: [PL[0], LD[0], PL[2]], snow: [PL[4], PL[5], PL[6]], ice: [PL[2], PL[3], PL[4], PL[5]], wall: [PL[1], WD[1], WD[2]], lit: [FL[4], FL[5]], flake: PL[6], smoke: PL[4] },
    day: { sky: [LY[0], LY[0], LY[1], LY[1], LY[2], LY[2], LY[3]], far: [SL[6], SL[5]], tree: [P.sky.day.tree[0], TP.build[0], TP.research[1]], snow: [SL[6], SL[7], SL[8]], ice: [LY[0], LY[1], LY[2], LY[3]], wall: [WD[1], WD[2], WD[3]], lit: [SL[4], SL[6]], flake: SL[8], smoke: SL[7] }
  };
  function pine(g, x, y, h, C) {
    const n = Math.max(2, Math.round(h / 7));
    for (let r = 0; r < h - 2; r++) {
      const u = r / (h - 2), tier = u * n % 1, w = Math.round(h * 0.23 * (0.25 + 0.75 * u) * (0.45 + 0.55 * tier) + 0.3);
      for (let i = -w; i <= w; i++) g.p(x + i, y - h + r, i === -w ? C.tree[2] : i < 0 ? C.tree[1] : C.tree[0]);
      if (tier < 1.05 * n / (h - 2) && r > 1) for (let i = -w; i <= Math.round(w * 0.2); i++) if (hash(i, r, x) < 0.8) g.p(x + i, y - h + r, i < -w * 0.3 ? C.snow[2] : C.snow[1]);
    }
    g.vl(x, y - 2, 2, WD[0]);
  }
  /** the lodge, w px wide, its door's step on row y */
  function lodge(g, x, y, w, C, big) {
    if (!big) {                                                              // far off: its gable to us, a door of light under it
      const hw = w >> 1, h = Math.round(w * 0.4);
      g.r(x - hw + 1, y - h, hw * 2 - 1, h, C.wall[1]); g.vl(x - hw + 1, y - h, h, C.wall[2]); g.vl(x + hw - 2, y - h - Math.round(hw * 0.7), 4, WD[3]);
      for (let r = 0; r <= hw; r++) { const yy = y - h - hw + r + 1; g.hl(x - r + 1, yy, r * 2 - 1, C.wall[1]); g.r(x - r, yy, 2, 1, C.snow[2]); g.r(x + r - 1, yy, 2, 1, C.snow[1]); }
      g.r(x - 1, y - 4, 3, 4, C.lit[0]); g.hl(x - 1, y - 4, 3, C.lit[1]); g.r(x - 1, y - h - 2, 3, 2, C.lit[0]);
      return;
    }
    const h = Math.round(w * 0.42), rf = Math.round(w * 0.32), x0 = x - (w >> 1);
    g.r(x0 + 1, y - h, w - 2, h, C.wall[1]);
    for (let i = 2; i < h; i += 3) g.hl(x0 + 1, y - i, w - 2, C.wall[0]);
    g.vl(x0 + 1, y - h, h, C.wall[2]);
    const px = x0 + Math.round(w * 0.74);
    g.r(px, y - h - rf - 3, 4, rf, C.wall[2]); g.vl(px, y - h - rf - 3, rf, WD[3]); g.hl(px - 1, y - h - rf - 4, 6, C.snow[2]);
    for (let r = 0; r < rf; r++) { const in0 = Math.round((rf - 1 - r) * 0.9) - 1; for (let i = x0 + in0; i < x0 + w - in0; i++) g.p(i, y - h - rf + r, r > rf - 2 ? C.snow[0] : i > x0 + w - in0 - 3 ? C.snow[0] : r < 2 || i < x0 + in0 + 2 ? C.snow[2] : C.snow[1]); }
    const win = (a, ww, hh) => { g.r(a - 1, y - h + 3, ww + 2, hh + 2, WD[0]); g.r(a, y - h + 4, ww, hh, C.lit[0]); g.r(a, y - h + 4, ww, 1, C.lit[1]); g.vl(a + (ww >> 1), y - h + 4, hh, WD[0]); };
    win(x0 + 5, 5, 5); win(x0 + w - 11, 5, 5); g.r(x - 2, y - h + 5, 6, h - 5, WD[0]); g.r(x - 1, y - h + 6, 4, h - 6, C.wall[2]); g.p(x + 1, y - 4, SL[6]);
  }
  /** the net, seen a little from the side, nw px wide, its posts on row y */
  function net(g, x, y, nw, C) {
    const nh = Math.round(nw * 0.68), mesh = C === TIMES.day ? SL[9] : C === TIMES.dusk ? PL[6] : SL[6];
    for (let r = 1; r < nh; r++) for (let i = 1; i < nw - 1; i++) if ((r + i) % 2 === 0) g.p(x + i, y - nh + r, mesh);
    g.hl(x, y - nh, nw, FL[3]); g.vl(x, y - nh, nh, FL[2]); g.vl(x + nw - 1, y - nh, nh, FL[1]); g.hl(x, y - nh - 1, nw, C.snow[2]);
  }
  function paint(kind, w, h, f, big, air) {
    const C = TIMES[kind === 'sky' ? 'night' : kind], c = w >> 1, q = big ? 1 : 0.42, bank = f - Math.round(12 * q) - (big ? 0 : 1), top = bank - Math.round(5 * q) - 1, tq = clamp((air || 60) / (big ? 46 : 21), 0.42, 1);
    return V6.make(w, h, g => {
      const n = C.sky.length, span = Math.max(20, Math.min(top, Math.round((air ? Math.min(90, air * 1.7) : 90) * q)));
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const u = kind === 'sky' ? y / h * 0.9 : 1 - (top - y) / span;
        g.p(x, y, C.sky[clamp(Math.floor(u * n - 0.5 + bay(x, y)), 0, n - 1)]);
      }
      const R = rng(kind.length * 7 + w);
      if (kind !== 'day') for (let i = 0; i < w * h / 90; i++) { const x = Math.floor(R() * w), y = Math.floor(R() * (kind === 'sky' ? h : top - 8)); g.p(x, y, kind === 'dusk' ? LD[4] : R() < 0.3 ? PL[6] : R() < 0.5 ? SL[5] : PL[3]); }
      if (kind === 'sky') { moon(g, w < 70 ? c : Math.round(c - w * (w > 160 ? 0.29 : 0.14)), Math.round(h * (w < 70 ? 0.42 : 0.4)), 7, 'night'); return; }          // to the left of his caption
      const mr = big ? 5 : 2;
      if (kind !== 'day') moon(g, c + Math.round((w < 64 ? 9 : 21) * q), Math.max(mr + 2, top - Math.round(52 * q)), mr, kind);
      /* the far trees, the near ones, the lodge between them */
      for (let x = -2; x < w + 4; x += big ? 4 : 2) { const th = Math.round((11 + hash(x, 3, 9) * 8) * q * tq); for (let r = 0; r < th; r++) { const k = Math.round(r / th * 2.4 * (big ? 1 : 0.6)); g.hl(x - k, top - th + r + 1, k * 2 + 1, C.far[big && r > th * 0.6 ? 1 : 0]); } }
      const T = big ? [[-62, 40], [-50, 31], [-41, 37], [8, 24], [16, 33], [29, 42], [40, 29], [50, 38], [62, 33], [74, 41], [-74, 34], [-88, 41], [88, 36]] : [[-24, 15], [-18, 12], [3, 11], [9, 15], [16, 12], [23, 16], [-30, 13], [30, 13]];
      for (const [x, th] of T) pine(g, c + x, top + 2, Math.round(th * tq), C);
      const lw = Math.round((big ? 34 : 15) * Math.max(big ? 0.5 : 0.6, tq)); lodge(g, c - Math.round((big ? 16 + (1 - tq) * 30 : 20) * q), top + 2, lw, C, lw > 26);
      /* the bank, its lip, then the ice with the trees and the windows in it */
      for (let y = top + 1; y <= bank; y++) for (let x = 0; x < w; x++) g.p(x, y, y === bank ? C.snow[2] : C.snow[(y - top) / (bank - top) + bay(x, y) * 0.5 > 0.8 ? 0 : 1]);
      for (let y = bank + 1; y < h; y++) for (let x = 0; x < w; x++) {
        const m = g.buf[clamp(2 * top - Math.round((y - bank) * 1.25) + 6, 0, h - 1) * w + clamp(x + ((y >> 1) & 1), 0, w - 1)], dark = m === col(C.tree[0]) || m === col(C.tree[1]) || m === col(C.wall[1]) || m === col(C.wall[0]), glow = m === col(C.lit[0]) || m === col(C.lit[1]);
        const d = y - bank, deep2 = d > 26 * q ? 0.5 : 0;
        g.p(x, y, d === 1 ? C.ice[0] : glow && kind !== 'day' && y % 2 ? C.lit[0] : C.ice[clamp(Math.floor((dark ? 0.6 : 1.7) + deep2 + bay(x, y) * 0.8), 0, 3)]);
      }
      for (let i = 0; i < w * (h - bank) / (big ? 170 : 90); i++) { const y = bank + 4 + Math.floor(R() * (h - bank)), x = Math.floor(R() * w); g.hl(x, y, 3 + Math.floor(R() * (big ? 9 : 4)), C.ice[3]); }
      if (kind === 'day') net(g, c + (big ? 13 : 5), bank + (big ? 8 : 4), big ? 22 : 9, C);
      if (big && kind === 'dusk') {                                           // the bench, and the lantern on its post
        g.r(c - 17, f - 15, 26, 2, WD[3]); g.hl(c - 17, f - 15, 26, C.snow[2]); g.r(c - 17, f - 11, 26, 2, WD[2]);
        g.r(c - 18, f - 6, 28, 2, WD[3]); g.hl(c - 18, f - 6, 28, WD[4]); g.hl(c - 18, f - 4, 28, INK);
        for (const x of [-16, 6]) { g.r(c + x, f - 15, 2, 15, WD[1]); g.vl(c + x, f - 15, 14, WD[2]); }
        g.r(c + 19, f - 29, 2, 29, WD[1]); g.vl(c + 19, f - 29, 29, WD[3]); g.hl(c + 14, f - 29, 7, WD[2]); g.hl(c + 14, f - 30, 7, C.snow[2]);
      }
    });
  }
  /** the same moment from far away: sky, a line of trees, ice; he is drawn on it each frame */
  function glimpse(kind, w, h, f, him) {
    const C = TIMES[kind], n = C.sky.length, bank = f - Math.round(him * 0.4), th = him * 0.7;
    return V6.make(w, h, g => {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (y < bank - 1) g.p(x, y, C.sky[clamp(Math.floor((1 - (bank - y) / (him * 3)) * n - 0.6 + bay(x, y)), 0, n - 1)]);
        else g.p(x, y, y < bank + 1 ? C.snow[y === bank ? 2 : 1] : C.ice[bay(x, y) < 0.3 ? 1 : 2]);
      }
      if (kind === 'night') for (let i = 0; i < w * bank / 60; i++) g.p(Math.floor(hash(i, 1, 8) * w), Math.floor(hash(i, 2, 8) * (bank - th)), i % 3 ? PL[4] : PL[6]);
      for (let x = 1, i = 0; x < w; i++) { const k = th * (0.7 + hash(i, 3, 8) * 0.7); for (let r = 0; r < k; r++) g.hl(x - Math.round(r * 0.3), bank - Math.round(k) + r, Math.round(r * 0.3) * 2 + 1, r === 1 ? C.snow[1] : C.tree[r < 2 ? 2 : 1]); x += Math.round(him * 0.35) + Math.floor(hash(i, 4, 8) * 3); }
    });
  }
  function moon(g, x, y, r, kind) {
    const M = kind === 'night' ? [SL[6], SL[7], SL[5]] : [LD[5], LD[6], LD[4]];                    // never as bright as the light
    g.ell(x, y, r, r, M[1]);
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) { if (i + j > r * 0.75) g.p(x + i, y + j, M[2]); else if (noise((i + 9) / 2.4, (j + 9) / 2.4, 99, 5) > 0.62) g.p(x + i, y + j, M[0]); }
  }

  /* him at 13 px, for the windows farther off: hair, skin, scarf, coat, trousers, skates */
  const SMALL = {
    skate: ['..hhhh..', '.hhhhhh.', '.hhhSsS.', '.hhsesS.', '...sss..', '..rrrr..', '.rcccss.', '..ccc...', '..ttt...', '.tt.tt..', 'kt...t..', 'k...kkk.'],
    glide: ['..hhhh..', '.hhhhhh.', '.hhhSsS.', '.hhsesS.', '...sss..', 'r.rrrr..', '.rcccss.', '..ccc...', '..ttt...', '..ttt...', '..t.t...', '.kk.kkk.'],
    look: ['..hhhh..', '.hhhses.', '.hhsssS.', '.hhhsss.', '..rrrr..', '.rccccs.', '.rccccs.', '..ccc...', '..ttt...', '..t.t...', '..t.t...', '..kkkk..'],
    wave: ['..hhhh.s', '.hhhsesc', '.hhsssSc', '.hhhsscc', '..rrrrc.', '.rcccc..', '.rcccc..', '..ccc...', '..ttt...', '..t.t...', '..t.t...', '..kkkk..'],
    sit: ['..hhhh..', '.hhhhhh.', '.hhhSsS.', '.hhsesS.', '...sss..', '..rrrr..', '.rccccs.', '..cctttt', '..tttttt', '......t.', '......kk', '........']
  };
  /* and at 7 px, for the farthest */
  const TINY = { skate: ['.hhh.', '.hss.', '.rr..', 'cccs.', '.tt..', 't..t.', 'k..k.'], glide: ['.hhh.', '.hss.', '.rr..', '.ccs.', '.tt..', '.tt..', '.kk..'], sit: ['.hhh.', '.hss.', '.rr..', '.ccc.', '.cttt', '...t.', '...k.'] };
  let small = {};
  function smallHim(k, tiny) {
    const id = k + (tiny ? '.' : '');
    if (!small[id]) { const c = V6.leo.colours(); small[id] = V6.sprite((tiny ? TINY : SMALL)[k], { h: c.hair[1], S: c.skin[1], s: c.skin[2], e: INK, r: FL[2], c: c.top[2], t: SL[3], k: SL[8] }, { outline: INK, ax: tiny ? 2 : 4, ay: tiny ? 6 : 11 }); }
    return small[id];
  }
  V6.on('look', () => { small = {}; turned.clear(); });

  /* him turned, kept: he hangs still far more often than he turns */
  const turned = new Map();
  function turnedHim(action, frame, facing, step) {
    const key = [action, frame, facing, step, V6.leo.code].join();
    let s = turned.get(key);
    if (!s) { if (turned.size > 90) turned.clear(); s = new V6.Surface(80, 80); N.spin(s, N.figure({ action, frame, facing, helmet: false }), 40, 40, step * TAU / 48); s.ax = s.ay = 40; turned.set(key, s);
      const h = V6.leo.frame('astro', action, frame, facing).meta.head, a = step * TAU / 48, x = facing > 0 ? h[0] : -h[0], y = 17 + h[1] - 1 + 8;     // his bubble is round whichever way he hangs
      N.helmet(s, 40 + x * Math.cos(a) - y * Math.sin(a), 40 + x * Math.sin(a) + y * Math.cos(a) - 8, facing); }
    return s;
  }

  /* ================================================================ place */
  N.place('tesseract', { up: 'pond', bed: 'amb.tesseract', create(api) {
    let lo = null, V = null, G = null, moments = {}, ready = false;
    const st = { cam: { x: 0, y: 0, z: 0 }, want: { x: 0, y: 0 }, at: '', p: { x: 0, y: 0, on: false, t: -9 }, age: 0, near: 0, turn: 0 };
    const him = { x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, f: 1, mode: 'home', key: null, t: 0, raps: 0 };
    const strings = RATE.map((r, i) => ({ i, x: 0, t: 9, p: 0.5, k: 0, dir: 1 }));
    const dust = Array.from({ length: 34 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, t: 9, life: 1, c: 0 }));
    let dustN = 0;

    const S = {};
    for (const k of ['night', 'dusk', 'day']) S[k] = api.spot(k, { on: () => knock(k) });
    S.strand = api.spot('strand', { side: 'bottom', on: ev => { const i = ev && ev.detail > 0 ? st.near : st.turn; pluck(i, 0.38, 1); st.near = i; st.turn = (i + 1) % 4; } });
    S.light = api.spot('light', { travel: true, side: 'bottom', on: () => { api.play('tess.light'); api.home(); } });
    S.light.el.style.zIndex = 4;                // over the strings, even the lit one: the way home is never covered

    /* ----------------------------------------------------------- the layout */
    function layout(l) {
      lo = l;
      const { W, H, top, bot, tall } = l, low = l.fh < 100;
      const vy = Math.round(tall ? lerp(top, bot, 0.49) : low ? lerp(top, bot, 0.47) : H * 0.49);
      V = { x: Math.round(W / 2), y: vy, w: W / 2 - 1, h: Math.max(vy - (low ? 4 : 0), bot - vy) + (tall ? 2 : 1), W, H };
      const n = W * H;
      G = { mat: new Uint8Array(n), lev: new Float32Array(n), zq: new Uint8Array(n), aux: new Int32Array(n), dq: new Uint8Array(n), rq: new Uint8Array(n), bay: new Float32Array(16) };
      for (let i = 0; i < 16; i++) G.bay[i] = bay(i & 3, i >> 2);
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
        const dx = x - V.x + 0.5, dy = y - V.y + 0.5;
        G.dq[i] = Math.min(255, Math.sqrt(dx * dx + dy * dy)); G.rq[i] = Math.floor((Math.atan2(dy, dx) / TAU + 1) % 1 * 256) & 255;
      }
      st.at = '';
      /* which wall holds which moment. The sky alone is overhead, where the caption stands */
      V.on = tall ? ['dusk', 'night', 'sky', 'day'] : ['night', 'day', 'sky', 'dusk'];
      moments = {};
      V.on.forEach((k, wall) => { moments[k] = moment(k, wall); });
      V.id = Int32Array.from(V.on, k => ['night', 'dusk', 'day', 'sky'].indexOf(k));
      V.src = [];
      for (const k of ['night', 'dusk', 'day', 'sky']) V.src.push(moments[k].s);
      for (const k of ['night', 'dusk', 'day']) V.src.push(farMoment(k, tall ? 80 : 150, tall ? 100 : 64, 12), farMoment(k, tall ? 40 : 60, tall ? 64 : 40, 6));
      V.sw = Int32Array.from(V.src, q => q.W); V.sh = Int32Array.from(V.src, q => q.H);
      V.mw = Int32Array.from(V.on, k => moments[k].w); V.mh = Int32Array.from(V.on, k => moments[k].h); V.mx = new Int32Array(4); V.my = new Int32Array(4);
      /* the strings, in the second rib */
      const sc = 1 / (K.z0 + K.rib2 - 0.03), hx = V.w * sc, gap = Math.min(30, hx * 0.55);
      V.gap = gap; V.y0 = Math.round(V.y - V.h * sc) + 1; V.y1 = Math.round(V.y + V.h * sc) - 1;
      strings.forEach((q, i) => { q.xt = V.x + (i - 1.5) * gap * 0.86; q.xb = V.x + (i - 1.5) * gap * 1.12; });
      V.home = tall ? { x: V.x - Math.round(V.w * 0.2), y: Math.round(V.y + V.h * 0.3) } : { x: Math.round(V.x - Math.max(30, hx * 0.8)), y: V.y + Math.round(V.h * 0.07) };
      if (!ready) { him.x = V.home.x; him.y = V.home.y; ready = true; }
      if (him.mode === 'home') { him.x = V.home.x; him.y = V.home.y; }
    }
    /** the opening of a wall on screen, nearest stretch, camera at rest: { x0, x1, y0, y1, cx, cy } */
    function opening(wall) {
      const s0 = 1 / (K.z0 + K.rib), s1 = 1 / (K.z0 + K.open), r = K.row - K.board;
      if (wall < 2) { const q = wall ? 1 : -1, a = V.x + q * V.w * s0, b = V.x + q * V.w * s1; return { x0: Math.min(a, b), x1: Math.max(a, b), y0: V.y - V.h * s0 * r, y1: V.y + V.h * s0 * r, small: V.h * s1 * r * 2, in: b, side: q }; }
      const q = wall === 3 ? 1 : -1, a = V.y + q * V.h * s0, b = V.y + q * V.h * s1;
      return { x0: V.x - V.w * s0 * r, x1: V.x + V.w * s0 * r, y0: Math.min(a, b), y1: Math.max(a, b), small: Math.abs(a - b), in: b, side: q };
    }
    function moment(k, wall) {
      const o = opening(wall), w = Math.ceil(o.x1 - o.x0) + 16, h = Math.ceil(Math.min(o.y1, V.H + 8) - Math.max(o.y0, -8)) + 16;
      const cx = (o.x0 + o.x1) / 2 + (wall < 2 ? o.side * Math.min(5, (o.x1 - o.x0) * 0.08) : 0), cy = wall < 2 ? V.y : (Math.max(o.y0, wall === 2 && !lo.tall ? 0 : o.y0) + Math.min(o.y1, V.H)) / 2;
      const room = wall < 2 ? o.small : Math.min(o.y1, V.H) - Math.max(o.y0, 0), big = room > 38;
      const feet = Math.round(h / 2 + (big ? Math.min(22, room / 2 - 5) : Math.min(7, room / 2 - 3)));
      const air = wall < 2 ? 60 : feet - (big ? 20 : 12);          // room over the far bank, for the trees
      const m = { k, wall, w, h, big, air, feet, c: w >> 1, bg: paint(k, w, h, feet, big, air), s: new V6.Surface(w, h), cx, cy, o, q: k === 'day' ? 0.6 : k === 'night' ? 1.2 : 0, r: -1, n: 0, x: 0, f: 1, flash: 0 };
      if (moments[k]) Object.assign(m, { r: moments[k].r, n: moments[k].n });
      m.s.buf.set(m.bg.buf);
      return m;
    }
    function farMoment(k, w, h, size) {
      const f = Math.round(h * 0.62 + size / 2), s = new V6.Surface(w, h);
      return Object.assign(s, { bg: glimpse(k, w, h, f, size), kind: k, f, tiny: size < 10 });
    }

    /* -------------------------------------------------- the corridor's plan
       For each pixel: what it is, how light that is by itself, how far, and for a
       pixel of a moment which one of its pixels. Runs only when the camera moved. */
    function plan() {
      const { mat, lev, zq, aux } = G, W = V.W, H = V.H, hw = V.w, hh = V.h, vx = V.x, vy = V.y, cx = st.cam.x, cy = st.cam.y, cz = st.cam.z;
      const P2 = K.period, D = K.deep, rowE = K.row - K.board, tb = K.board, rb = (K.rib2 + K.open) / 2, half = (K.row + K.row2) / 2, b3 = (K.open - K.rib) / 3;
      const { sw, sh, mx, my, mw, mh, id } = V;
      let last = -1, ox = 0, oy = 0, who = 0;
      for (let y = 0, i = 0; y < H; y++) {
        const dy = y - vy + 0.5, ady = dy < 0 ? -dy : dy, zy = dy > 0 ? (hh - cy) / dy : (-hh - cy) / dy;
        for (let x = 0; x < W; x++, i++) {
          const dx = x - vx + 0.5, adx = dx < 0 ? -dx : dx, zx = dx > 0 ? (hw - cx) / dx : (-hw - cx) / dx, side = zx < zy, z = side ? zx : zy, wall = side ? (dx > 0 ? 1 : 0) : (dy > 0 ? 3 : 2);
          const v = side ? (dy * z + cy) / hh : (dx * z + cx) / hw, av = v < 0 ? -v : v, s = 1 / z;
          const pz = z / (side ? adx : ady), pv = z / (side ? hh : hw);                              // one pixel, in depth and along the wall
          const Z = z + cz - K.z0, kk = Math.floor(Z / P2), zz = Z - kk * P2, dim = s > 0.6 ? (s - 0.6) * 1.7 : 0;
          zq[i] = s > 1.27 ? 255 : s * 200;
          if (pz > 0.9) { mat[i] = 2; lev[i] = 2.6; continue; }                                      // too far to tell apart: a haze of light
          /* the ribs, and the corners the four walls meet in */
          const w2 = Math.max(K.rib / 2, pz * 0.5), e1 = (zz > P2 - 0.3 ? zz - P2 : zz) - K.rib / 2, e2 = zz - rb, r1 = e1 < w2 && e1 > -w2;
          if (r1 || (e2 < w2 && e2 > -w2 && pz < 0.25)) {
            const e = r1 ? e1 : e2;
            if (e > w2 - pz * 1.01) { mat[i] = 1; lev[i] = 2.2 - dim; } else { mat[i] = 0; lev[i] = e < -w2 + pz && w2 > pz * 1.6 ? 0.2 : 2.7 - dim - (av > 0.97 ? 1 : 0); }
            continue;
          }
          if (av > 1 - Math.max(0.012, pv * 0.6)) { mat[i] = 1; lev[i] = 1.4 - dim; continue; }
          /* the boards: two all the way, two more past the opening */
          const first = zz < rb, tw = Math.max(tb, pv * 0.5), e = av - (first || av > half ? K.row : K.row2);
          if (e < tw && e > -tw && (pz < 0.3 && (first || av > half || pz < 0.16))) { if (e < -tw + pv) { mat[i] = 1; lev[i] = 1.6 - dim; } else { mat[i] = 0; lev[i] = e > tw - pv && tw > pv * 1.6 ? 0.2 : 2.3 - dim; } continue; }
          if (pz > 0.3) { mat[i] = 2; lev[i] = 1.6; continue; }                                       // only the frames are left, one in another
          /* a big opening */
          if (first && av < K.row) {
            const a1 = zz - K.rib, a2 = K.open - zz, ez = (a1 < a2 ? a1 : a2) / pz, ev = (rowE - av) / pv, m = id[wall];
            if (ez < 1 || ev < 1) { mat[i] = kk === 0 ? EDGE + m : 1; lev[i] = 1.4 - dim; continue; }
            const j1 = a2 / z, j2 = av > 0.001 ? rowE / av - 1 : 9, j = j1 < j2 ? j1 : j2;
            if (j < D * 0.8 && s > 0.12) { mat[i] = m === 3 ? 2 : 7 + m; lev[i] = (j1 < j2 ? 1.2 : 2.1) + (j / D) * 2.4; continue; }
            if (kk === 0) {
              let u = x - mx[wall], q = y - my[wall]; const w = mw[wall], h = mh[wall];
              u = u < 0 ? 0 : u >= w ? w - 1 : u; q = q < 0 ? 0 : q >= h ? h - 1 : q;
              mat[i] = SRC + m; aux[i] = q * w + u; continue;
            }
            const key = wall * 64 + (kk & 31) + 8192;
            if (key !== last) { last = key; seatFar(wall, K.z0 + kk * P2 + K.rib - cz, K.z0 + kk * P2 + K.open - cz, 0, OPEN, m); ox = far.x; oy = far.y; who = far.who; }
          } else {
            /* a small shelf: its bay and its row */
            let z0, z1, bayN, row;
            if (first) { bayN = Math.min(2, Math.floor((zz - K.rib) / b3)); z0 = K.rib + bayN * b3; z1 = z0 + b3; row = v < 0 ? 0 : 4; }
            else { bayN = zz < K.mid ? 3 : 4; z0 = bayN === 3 ? K.rib2 : K.mid + K.midW; z1 = bayN === 3 ? K.mid : P2; row = v < -K.row ? 0 : v < -K.row2 ? 1 : v < K.row2 ? 2 : v < K.row ? 3 : 4; }
            const v0 = ROW[row], v1 = ROW[row + 1], tz = Math.max(0.012, pz * 0.5);
            if (pz < 0.16 && (zz > z1 - tz || (first && bayN && zz < z0 + tz * 0.6))) { mat[i] = 0; lev[i] = 1.8 - dim; continue; }
            const what = WHAT[(kk === 0 ? 0 : 100) + wall * 25 + bayN * 5 + row], j1 = (z1 - zz) / z, j2 = v > 0 ? v1 / v - 1 : v0 / v - 1, j = j1 < j2 ? j1 : j2;
            if (what === 1) {
              const a = side ? (zz - z0) / (z1 - z0) : (v - v0) / (v1 - v0), up = side ? (v1 - v) / (v1 - v0) : wall === 3 ? (zz - z0) / (z1 - z0) : (z1 - zz) / (z1 - z0);
              const n = first ? 7 : 9, q = a * n, bi = q | 0, bk = ((wall * 97 + (kk & 15) * 13 + bayN * 7 + row) * 9 + bi) & 1023, pa = (side ? pz / (z1 - z0) : pv / (v1 - v0)) * n, tl = BOOKH[bk];
              if (up < tl) {
                const f0 = q - bi, b1 = up - tl * 0.8, b2 = up - tl * 0.22, band = pa < 0.25 && ((b1 < 0.035 && b1 > -0.035) || (b2 < 0.03 && b2 > -0.03));
                mat[i] = BOOKC[bk];
                lev[i] = (pa > 0.6 ? 1.2 : (f0 < pa && pa < 0.4 ? 0.1 : f0 > 1 - pa && pa < 0.3 ? 2.7 : 1.6) + (band ? 0.9 : 0) - (tl - up < pa * 0.4 ? 0.8 : 0)) - dim;
                continue;
              }
            }
            if (j < (what > 1 ? D * 0.35 : D) && pz < 0.12) { mat[i] = 0; lev[i] = (j1 < j2 ? 0.5 : 1.2) - dim; continue; }     // the end board, or the shelf itself
            if (what < 2) { mat[i] = 2; lev[i] = 1.1; continue; }
            const key = wall * 512 + (kk & 31) * 16 + bayN * 5 + row;
            if (key !== last) { last = key; seatFar(wall, K.z0 + kk * P2 + z0 - cz, K.z0 + kk * P2 + z1 - cz, (v0 + v1) / 2, v1 - v0, what - 2); ox = far.x; oy = far.y; who = far.who; }
          }
          const w = sw[who], h = sh[who]; let u = x - ox, q = y - oy;
          u = u < 0 ? 0 : u >= w ? w - 1 : u; q = q < 0 ? 0 : q >= h ? h - 1 : q;
          mat[i] = SRC + who; aux[i] = q * w + u;
        }
      }
    }
    /** which small painting a far opening shows, and where: straight on, he in the
        middle of what is in view of it (some slide past us on arrival) */
    const far = { x: 0, y: 0, who: 0 }, OPEN = K.row * 2 - 0.04;
    function seatFar(wall, za, zb, vc, vh, m) {
      const a = 1 / Math.max(1, za), b = 1 / Math.max(1, zb), q = (a + b) / 2, side = wall < 2, d = wall === 1 || wall === 3 ? 1 : -1;
      const len = (side ? V.w : V.h) * (a - b), room = Math.min(len, (side ? V.h : V.w) * vh * q);
      far.who = m === 3 || (vh === OPEN && room > 34) ? m : 4 + m * 2 + (room < 13 ? 1 : 0);
      far.x = Math.round(V.x + (side ? d * V.w * q : vc * V.w * q)) - (V.sw[far.who] >> 1);
      far.y = Math.round(V.y + (side ? vc * V.h * q : d * V.h * q)) - Math.round(V.sh[far.who] * (far.who < 3 ? 0.5 : m === 3 ? 0.42 : 0.62));
    }

    /* ------------------------------------------------------------ the light */
    const GLOW = new Float32Array(256), HALO = new Float32Array(256), RAYS = new Float32Array(256), SHAFT = new Float32Array(256);
    const strength = () => (V6.motion ? 1 - Math.exp(-Math.max(0, st.age) / K.grow) : 0.4);
    const coreR = t => { const R = clamp(Math.min(V.w, V.h) * 0.055, 4, 7) * (1 + 1.1 * strength()); return R * (1 + 0.07 * Math.sin(t * 0.9)) + (S.light.on ? 1.5 : 0); };
    function light(g, t) {
      const L = strength(), R = coreR(t), b = g.buf, { mat, lev, zq, aux, dq, rq } = G, n = mat.length, W = V.W, B = G.bay, src = V.src.map(s => s.buf);
      const beat = V6.motion ? (t * 0.17) % 1 : 2, zw = beat < 1 ? 9 * Math.pow(1 - beat, 1.6) + 0.7 : 99, breath = 0.18 * Math.sin(t * 0.9);
      for (let i = 0; i < 256; i++) {
        const s = Math.max(0.02, i / 200), z = 1 / s, w = (z - zw) / (0.1 + 0.16 * z);
        GLOW[i] = (2 + 2.6 * L + breath) * Math.exp(-s * 2.9) + 0.25 + 1.5 * Math.exp(-w * w) * Math.min(1, beat * 5);
        HALO[i] = i < R ? 9 : (4.7 + 1.6 * L + breath) * Math.exp(-(i - R) / (R * (0.95 + 1.1 * L)));
        const a = i / 256 * TAU, q = Math.sin(a * 5 + t * 0.05) * Math.sin(a * 7 - t * 0.037 + 1); RAYS[i] = q > 0.3 ? (q - 0.3) * (1.6 + 2.2 * L) : 0; SHAFT[i] = i < R ? 0 : Math.min(1, (i - R) / 22) * Math.exp(-(i - R) / 75);
      }
      const rim = [S.night.on, S.dusk.on, S.day.on, false].map((on, k) => (on ? col(P.cream) : 0)), flash = ['night', 'dusk', 'day', 'sky'].map(k => moments[k].flash);
      for (let i = 0, y = 0; y < V.H; y++) for (let x = 0, by = (y & 3) << 2; x < W; x++, i++) {
        const m = mat[i], ray = RAYS[rq[i]] * SHAFT[dq[i]], h = HALO[dq[i]] + ray * 0.6, bb = B[by | (x & 3)];
        if (h > 4.2) { const c = Math.floor((h - 4.2) * 1.5 + bb); b[i] = CORE[dq[i] < R - 1.5 ? 5 : c > 4 ? 4 : c]; continue; }
        if (m >= SRC) { b[i] = h < 1.6 ? src[m - SRC][aux[i]] : RAMPS[20 + Math.min(9, (2.2 + h * 0.9 + bb) | 0)]; continue; }
        if (m >= EDGE) {
          if (rim[m - EDGE]) { b[i] = rim[m - EDGE]; continue; }
          const v = lev[i] + GLOW[zq[i]] + flash[m - EDGE] + bb; b[i] = RAMPS[10 + (v > 9 ? 9 : v | 0)]; continue;
        }
        const g1 = GLOW[zq[i]], v = lev[i] + (m === 1 ? g1 * 1.1 + ray : m === 2 ? g1 * 0.5 : m > 6 ? 0 : g1) + h * (m === 2 ? 0.8 : 1) + (m > 2 && m < 7 ? 0.3 + bb * 0.4 : bb);     // a spine is one flat colour, hardly dithered
        b[i] = RAMPS[m * 10 + (v > 9 ? 9 : v < 0 ? 0 : v | 0)];
      }
    }

    /* ---------------------------------------------------------- the moments */
    function tick(m, dt) {
      m.flash = approach(m.flash, 0, 7, dt);
      if (!V6.motion) return;
      if (m.r >= 0) { m.r += dt; if (m.r > 8.6) m.r = -1; }
      if (m.r < 0 || m.r > 5.4) m.q += dt;
    }
    /** him in there: big, on the ice of moment m */
    function inside(g, m, t) {
      const f = m.feet, c = m.c, r = m.r, busy = r >= 0 && r <= 5.4, C = TIMES[m.k];
      const him2 = (a, k, x, fc, up) => { g.hl(x - 5, f, 11, C.ice[0]); g.hl(x - 3, f + 1, 7, C.ice[0]); return V6.leo.pose(g, x, f - (up || 0), { outfit: 'base', action: a, frame: k, facing: fc, skates: true }); };
      /* his stick, from his hands to the blade at (bx, by) from his feet */
      const stick = (s, x, fc, bx, by) => { const h = s.meta.hand.f, hx = x + fc * h[0], hy = f + h[1] - 1, ex = x + fc * bx, ey = f + by; const sx = hx - Math.sign(ex - hx) * 3, sy = hy - Math.sign(ey - hy) * 4; g.line(sx, sy + 1, ex, ey + 1, INK); g.line(sx, sy, ex, ey, WD[4]); g.r(fc > 0 ? ex : ex - 4, ey - 1, 5, 2, INK); g.hl(fc > 0 ? ex : ex - 4, ey - 1, 4, SL[8]); };
      const puck = (x, y) => { g.r(x - 1, y - 1, 3, 2, INK); g.p(x - 1, y - 2, SL[4]); };
      if (busy) {                                                            // somebody knocked
        const rise = m.k === 'dusk' ? 0.35 : 0;
        let a = 'ts-inside', k = 1, up = 0;
        if (rise && r < rise) { a = 'stand'; k = Math.min(2, Math.floor(r / 0.12)); } else if (rise && r > 5.05) { a = 'sitdown'; k = Math.min(2, Math.floor((r - 5.05) / 0.12)); }
        else if (r < 0.75) k = 1; else if (r < 0.95) k = 6; else if (r < 1.75) k = 0; else if (r < 2.6) k = 1; else if (r < 3.3) k = 2;
        else if (r < 4.9) k = m.n % 2 ? (Math.floor(r * 5) % 2 ? 5 : 4) : 3; else k = 1;
        if (m.k !== 'dusk') { g.line(c + m.x - m.f * 12, f - 1, c + m.x - m.f * 25, f, INK); g.line(c + m.x - m.f * 12, f - 2, c + m.x - m.f * 25, f - 1, WD[4]); }   // the stick, let go
        him2(a, k, c + m.x, m.f, up);
      } else if (m.k === 'night') {
        const u = m.q / 7.5 * TAU, x = Math.round(-Math.cos(u) * (m.w < 70 ? 7 : 15)), v = Math.sin(u), fc = v >= 0 ? 1 : -1, slow = Math.abs(v) < 0.45, k = slow ? 1 : Math.floor(m.q * 5) % 4;
        m.x = x; m.f = fc;
        stick(him2('ts-skate', k, c + x, fc), c + x, fc, 14, 0); puck(c + x + fc * (17 + (Math.floor(m.q * 3) & 1)), f);
      } else if (m.k === 'day') {
        const u = m.q % 5.6, x = -8, k = u < 1.9 ? 0 : u < 2.5 ? 1 : u < 2.62 ? 2 : u < 3.5 ? 3 : 0;
        m.x = x; m.f = 1;
        const s = him2('ts-shoot', k, c + x, 1), dr = Math.round(Math.sin(m.q * 6) * 2);
        stick(s, c + x, 1, k === 1 ? -15 : k === 2 ? 11 : k === 3 ? 23 : 12 + (u < 1.9 ? dr : 0), k === 1 ? -25 : k === 3 ? -20 : 0);
        const nx = c + 24, ny = f - 9;
        if (u < 2.56) puck(c + x + 17 + (u < 1.9 ? dr : 0), f); else if (u < 2.85) { const e = (u - 2.56) / 0.29; puck(Math.round(lerp(c + x + 16, nx, e)), Math.round(lerp(f, ny - 4, e))); } else if (u < 4.6) { puck(nx + 1, ny + 3); }
        else puck(Math.round(lerp(c - 60, c + x + 17, ease.outQuad(Math.min(1, (u - 4.6) / 0.9)))), f);
        if (u > 2.85 && u < 3.05) g.r(nx - 4, ny - 7, 9, 7, SL[9]);
      } else {
        const u = m.q % 11, lace = u > 6; m.x = -3; m.f = 1;
        him2(lace ? 'lace' : 'sit', lace ? Math.floor(m.q * 7) % 9 : Math.floor(m.q * 3) % 4, c - 3, 1);
      }
      /* the book that came off our shelf */
      if (r > 0.1) {
        const bx = c + m.x + m.f * 15, e = clamp((r - 0.1) / 0.62, 0, 1), by = Math.round(lerp(-6, f - 1, e * e)), gone = r > 6.6 ? (r - 6.6) / 1.9 : 0;
        if (e < 1) { const w = [7, 5, 3, 5][Math.floor(r * 16) % 4]; g.r(bx - (w >> 1) - 1, by - 4, w + 2, 7, INK); g.r(bx - (w >> 1), by - 3, w, 5, RED[2]); g.vl(bx + (w >> 1), by - 3, 5, P.white); }
        else for (let j = -4; j <= 0; j++) for (let i = -5; i <= 5; i++) if (bay(i + 8, j + 8) >= gone) { const lid = j === -3 || j === -2 && Math.abs(i) > 2; if (j === 0 || Math.abs(i) === 5 && j > -4) g.p(bx + i, by + j, INK); else if (j > -4) g.p(bx + i, by + j, j === -1 ? RED[2] : i === 0 ? SL[7] : lid ? P.white : SL[8]); }
        const pf = r - 0.72;
        if (pf > 0 && pf < 0.5) for (let i = 0; i < 12; i++) { const a = (i - 5.5) / 6; g.p(bx + Math.round(a * (6 + pf * 26)), by - Math.round((1 - Math.abs(a)) * pf * 22 * (1 - pf) + hash(i, 1, 2) * 2), C.snow[2]); }
      }
    }
    function drawMoment(m, t) {
      const g = m.s, C = TIMES[m.k === 'sky' ? 'night' : m.k], f = m.feet, c = m.c;
      g.buf.set(m.bg.buf);
      if (m.k !== 'sky') {
        /* smoke from the lodge, light on the ice, him */
        const q = m.big ? 1 : 0.42, tq = m.big ? clamp(m.air / 46, 0.42, 1) : 1, sx = m.big && tq < 0.8 ? c - Math.round(16 + (1 - tq) * 30) + 7 : c - Math.round(16 * q) + (m.big ? 10 : -2), sy = f - Math.round((m.big ? 15 + 31 * tq : 36) * q);
        for (let i = 0; i < (m.big ? 9 : 3); i++) { const u = ((t * 0.16 + i / 9) % 1), y = sy - u * 26 * q, x = sx + Math.sin(u * 5 + t * 0.4) * 2.5 * u + u * 5; const w = Math.round((1 + u * 3) * q); for (let j = -w; j <= w; j++) for (let k = -w; k <= w; k++) if (j * j + k * k <= w * w + 1 && bay(x + k, y + j) > u * 0.9) g.p(x + k, y + j, C.smoke); }
        if (m.big && m.k === 'dusk') {
          const on = Math.floor(t * 9) % 7 ? 1 : 0;
          g.soft(c + 16, f, 21, 5, LD[5], 0.8, 0.8); g.soft(c + 16, f, 12, 3, LD[6], 0.8, 0.9);
          g.r(c + 13, f - 26, 5, 7, INK); g.r(c + 14, f - 25, 3, 5, FL[3 + on]); g.p(c + 15, f - 23, FL[5]); g.hl(c + 13, f - 27, 5, WD[3]);
        }
        if (m.big) inside(g, m, t);
        else { const r = m.r, busy = r >= 0 && r < 5.4, u = m.q / 6 * TAU, x = m.k === 'dusk' ? -2 : Math.round(-Math.cos(u) * 11), v = Math.sin(u); if (!busy) { m.x = x; m.f = m.k === 'dusk' || v >= 0 ? 1 : -1; } if (m.k === 'dusk') { g.r(c - 8, f - 3, 11, 1, WD[3]); g.vl(c - 7, f - 2, 3, WD[1]); g.vl(c + 1, f - 2, 3, WD[1]); } g.spr(smallHim(busy ? (r > 3.3 && r < 4.9 && Math.floor(r * 5) % 2 ? 'wave' : 'look') : m.k === 'dusk' ? 'sit' : Math.floor(m.q * 3) % 2 ? 'skate' : 'glide'), c + m.x, f, { flip: m.f < 0 }); }
      }
      for (let i = 0, n = m.big ? 16 : 6; i < n; i++) { const sp = 5 + hash(i, 2, 4) * 6, y = (hash(i, 3, 4) * m.h + t * sp) % m.h, x = (hash(i, 4, 4) * m.w + Math.sin(t * 0.7 + i) * 3 + m.w) % m.w; g.p(x, y, C.flake); }
      /* the glass: two faint streaks */
      if (m.k !== 'sky' && m.big) for (let i = 0; i < 26; i++) { const x = c + 12 + (i >> 1), y = Math.round(m.h / 2 - 8 - i); if ((i & 1) && y > 0) { g.p(x, y, C.snow[1]); if (i % 4 === 1) g.p(x + 4, y, C.snow[1]); } }
    }
    function drawFar(s, t) {
      const sit = s.kind === 'dusk', u = t * 0.9 + s.W, x = sit ? 0 : Math.round(-Math.cos(u) * (s.tiny ? 1 : 2));
      s.buf.set(s.bg.buf);
      s.spr(smallHim(sit ? 'sit' : Math.floor(t * 3) % 2 ? 'skate' : 'glide', s.tiny), (s.W >> 1) + x, s.f, { flip: !sit && Math.sin(u) < 0 });
    }

    /* ------------------------------------------------------------ the knock */
    /** where he floats to knock on moment m: beside the opening's inner edge, turned to it */
    function post(m) {
      const o = m.o;
      if (m.wall < 2) return { x: Math.round(o.in + o.side * (m.w < 70 ? -5 : 5)), y: V.y + Math.round(V.h * 0.04), f: o.side, a: 0 };
      const x = V.x - Math.min(44, V.w * 0.36);
      return m.wall === 3 ? { x, y: Math.round(o.in) - 5, f: 1, a: 0.95 } : { x, y: Math.round(o.in) + 9, f: 1, a: -0.95 };
    }
    function knock(k) {
      const m = moments[k];
      if (!m) return;
      if (!V6.motion) {
        for (const j in moments) moments[j].r = -1;
        m.r = 2.1; m.n++; m.f = -post(m).f; Object.assign(him, { mode: 'stay', key: k, t: 0 }); api.play('tess.knock');
        const q = post(m); him.x = q.x; him.y = q.y; him.a = q.a; him.f = q.f;
        return;
      }
      if (him.mode === 'rap' && him.key === k) return;
      him.key = k; him.t = 0; him.mode = him.mode === 'stay' && Math.hypot(him.x - post(m).x, him.y - post(m).y) < 12 ? 'rap' : 'go'; him.raps = 0;
    }
    function rap(m) {
      const o = m.o, q = post(m);
      if (him.raps === 1) { api.play('tess.knock'); if (m.r < 0 || m.r > 3.3) { m.r = 0; m.n++; m.f = -q.f; } }
      m.flash = 3;
      const y0 = m.wall < 2 ? V.y - V.h * (K.row) / (K.z0 + 0.55) : Math.max(o.y0, 4);
      for (let i = 0; i < 9; i++) {
        const d = dust[dustN = (dustN + 1) % dust.length], u = hash(dustN, him.raps, 7);
        d.x = lerp(o.x0 + 6, o.x1 - 6, u); d.y = m.wall < 2 ? V.y - V.h * (K.row + 0.02) * Math.abs(d.x - V.x) / V.w : y0; d.vx = (hash(dustN, 2, 7) - 0.5) * 5; d.vy = 6 + hash(dustN, 3, 7) * 14; d.t = 0; d.life = 1.3 + hash(dustN, 4, 7) * 1.4; d.c = Math.floor(hash(dustN, 5, 7) * 3);
      }
      him.ring = { x: q.x + (m.wall < 2 ? q.f * 14 : 10), y: q.y + (m.wall === 3 ? 10 : m.wall === 2 ? -12 : -4), t: 0 };
    }

    /* ------------------------------------------------------------------ him */
    function stepHim(dt, t) {
      const q = him, m = q.key && moments[q.key];
      q.t += dt;
      let tx = V.home.x + Math.sin(t * 0.31) * 6, ty = V.home.y + Math.sin(t * 0.47 + 1) * 5, ta = Math.sin(t * 0.23) * 0.3, k = 2.2;
      if (m && q.mode !== 'home') {
        const w = post(m); tx = w.x; ty = w.y + (q.mode === 'stay' ? Math.sin(t * 1.1) * 1.5 : 0); ta = w.a; k = 7; q.f = w.f;
        if (q.mode === 'go' && Math.hypot(tx - q.x, ty - q.y) < 3.5) { q.mode = 'rap'; q.t = 0; q.raps = 0; }
        if (q.mode === 'rap') { const n = Math.floor((q.t + 0.02) / 0.2); if (n > q.raps && q.raps < 3) { q.raps++; rap(m); } if (q.t > 0.85) { q.mode = 'stay'; q.t = 0; } }
        if (q.mode === 'stay' && (q.t > 5 || m.r < 0)) { q.mode = 'home'; q.key = null; q.t = 0; }
      } else if (st.p.on) {                                                  // the pointer draws him a little
        const dx = st.p.x - q.x, dy = st.p.y - q.y, d = Math.hypot(dx, dy) || 1;
        tx += dx / d * Math.min(9, d / 8); ty += dy / d * Math.min(7, d / 10);
        if (Math.abs(dx) > 9) q.f = dx < 0 ? -1 : 1;
        if (d < 80) ta = clamp(dy / d, -0.5, 0.5) * q.f * 0.5;
      }
      if (st.age < K.arrive) { k = 1.6; q.a += q.va * dt; q.va *= Math.exp(-1.1 * dt); if (Math.abs(q.va) > 0.5) ta = null; else q.a = ((q.a + Math.PI) % TAU + TAU) % TAU - Math.PI; }
      /* a spring without a bounce, so he arrives softly */
      const w = k, e = Math.exp(-w * dt), ax = q.x - tx, ay = q.y - ty, bx = q.vx + w * ax, by = q.vy + w * ay;
      q.x = tx + (ax + bx * dt) * e; q.vx = (q.vx - w * bx * dt) * e; q.y = ty + (ay + by * dt) * e; q.vy = (q.vy - w * by * dt) * e;
      if (ta !== null) q.a = approach(q.a, ta, k, dt);
    }
    function drawHim(g, t) {
      const q = him, moving = Math.hypot(q.vx, q.vy) > 26, d = Math.hypot(st.p.x - q.x, st.p.y - q.y);
      let a = 'ts-float', f = Math.floor(t * 1.4) % 2;
      if (q.mode === 'rap' || (q.mode === 'stay' && !V6.motion)) { a = 'ts-knock'; f = q.mode === 'stay' || (q.t % 0.2) < 0.1 ? 1 : 0; }
      else if (q.mode === 'stay') { const m = moments[q.key]; if (m && m.r > 3.5 && m.r < 5.2) { a = 'ts-wave'; f = Math.floor(t * 6) % 2; } else { a = 'ts-reach'; f = 0; } }
      else if (q.mode === 'go') { a = 'ts-reach'; f = 0; }
      else if (st.p.on && d < 78 && d > 10 && !moving && st.age > K.arrive) { a = 'ts-reach'; const dy = (st.p.y - q.y) / d; f = dy < -0.55 ? 1 : dy > 0.55 ? 2 : 0; }
      q.pose = a; q.fr = f;
      g.spr(turnedHim(a, f, q.f, ((Math.round(q.a / TAU * 48) % 48) + 48) % 48), Math.round(q.x), Math.round(q.y));
      if (q.ring && q.ring.t < 0.28) { const r = 3 + q.ring.t * 26; for (let i = 0; i < 28; i++) if (i % 3) g.p(Math.round(q.ring.x + Math.cos(i / 28 * TAU) * r * 0.6), Math.round(q.ring.y + Math.sin(i / 28 * TAU) * r), q.ring.t < 0.14 ? P.cream : FL[4]); }
    }

    /* -------------------------------------------------------------- strings */
    const STR = [[FL[2], FL[3], FL[5]], [FL[3], FL[4], FL[5]], [SK[1], SK[2], FL[5]], [SK[2], SK[3], FL[5]]].map(a => a.map(col)), GAP = col(PL[0]);
    function pluck(i, at, how) {
      const q = strings[i];
      q.p = clamp(at, 0.06, 0.94); q.k = clamp(how, 0.35, 1); q.t = 0; q.n = (q.n || 0) + 1; q.dir = q.dir > 0 ? -1 : 1;
      api.play('tess.strand', { rate: RATE[i], gain: 0.55 + 0.45 * q.k });
    }
    const stringX = (q, y) => lerp(q.xt, q.xb, (y - V.y0) / (V.y1 - V.y0));
    function drawStrings(g, t) {
      const n = V.y1 - V.y0, lit = S.strand.on ? st.near : -1;
      for (const q of strings) {
        const shown = V6.motion ? clamp((st.age - K.arrive * 0.62 - q.i * 0.16) / 0.3, 0, 1) : 1;           // on arrival each is drawn down in its turn, and sounds
        if (shown === 0) continue;
        if (q.hush && shown > 0.2) { q.hush = false; pluck(q.i, 0.3, 0.45); }
        const live = Math.exp(-q.t / (LAST[q.i] * 0.42)) * q.k, A = V6.motion ? AMP[q.i] * live : q.t < 1.6 ? AMP[q.i] * q.k : 0, C = STR[q.i];
        const w = TAU * HZ[q.i] * q.t, run = q.t * 150;
        /* the plucked shape as its first partials: each swings at its own rate and dies at its own */
        const a1 = Math.sin(Math.PI * q.p), a2 = Math.sin(TAU * q.p) / 2.6, a3 = Math.sin(3 * Math.PI * q.p) / 5;
        const c1 = V6.motion ? Math.cos(w) : 1, c2 = V6.motion ? Math.cos(w * 1.94) * Math.exp(-q.t * 1.6) : 1, c3 = V6.motion ? Math.cos(w * 2.8) * Math.exp(-q.t * 3) : 1;
        for (let j = 0, end = Math.round(n * shown); j <= end; j++) {
          const u = j / n, y = V.y0 + j, x0 = lerp(q.xt, q.xb, u), s1 = Math.sin(Math.PI * u);
          const off = A > 0.25 ? q.dir * A * (a1 * s1 * c1 + a2 * Math.sin(TAU * u) * c2 + a3 * Math.sin(3 * Math.PI * u) * c3) : 0, x = Math.round(x0 + off);
          if (A > 0.9) { const e = A * s1 * a1; if ((y & 1) === 0) { g.p(Math.round(x0 + e), y, C[0]); g.p(Math.round(x0 - e), y, C[0]); } }          // where it has just been
          const dl = Math.abs(j - q.p * n), wave = live > 0.04 && V6.motion && Math.abs(dl - run) < 5 + run * 0.05, idle = V6.motion && ((j + t * (22 + q.i * 5) + q.i * 57) % 190) < 7;
          const c = q.i === lit ? col(P.cream) : wave || live > 0.5 ? C[2] : idle ? C[2] : live > 0.12 ? C[1] : q.i < 2 && (y >> 1) & 1 ? C[0] : C[1];
          const wide = q.i === 0 || (q.i === 1 && (y & 3) < 2) ? 1 : 0;
          g.p(x - 1, y, GAP); g.p(x + 1 + wide, y, GAP); g.p(x, y, c);                                    // a dark edge each side, so it stands clear of the shelves
          if (wide) g.p(x + 1, y, q.i === lit ? c : C[0]);                                                      // the wound ones are thicker
        }
        for (const [y, x] of [[V.y0, q.xt], [V.y0 + Math.round(n * shown), q.xb]]) { g.r(Math.round(x) - 1, y - 1, 4, 3, INK); g.r(Math.round(x) - 1, y - 1, 3, 2, C[1]); }   // its pegs
      }
    }

    /* -------------------------------------------- threads of light, and dust */
    const THREADS = Array.from({ length: 16 }, (_, i) => { const a = 0.68 + hash(i, 1, 21) * 0.27, b = 0.68 + hash(i, 2, 21) * 0.27; return { x: i & 1 ? a : -a, y: i & 2 ? b : -b, v: 0.5 + hash(i, 3, 21) * 0.6, p: hash(i, 4, 21) * 5 }; });
    const TH = ramp(P.flameDeep, FL[0], FL[1], FL[3], FL[5]);
    function drawThreads(g, t) {
      const r0 = coreR(t) * 2.2;
      for (const q of THREADS) {
        const X = q.x * V.w - st.cam.x, Y = q.y * V.h - st.cam.y, len = Math.hypot(X, Y), ux = X / len, uy = Y / len;
        for (let r = r0; r < len * 1.2; r++) {
          const z = len / r, ph = ((z + t * q.v + q.p) % 2.6 + 2.6) % 2.6, x = V.x + ux * r, y = V.y + uy * r;
          if (x < 0 || y < 0 || x >= V.W || y >= V.H) break;
          if (ph < 0.3) { const c = ph < 0.05 ? 4 : ph < 0.12 ? 3 : 2; if (c > 2 || bay(x, y) > (ph - 0.12) * 5.5) g.p(x, y, TH[c]); }
        }
      }
    }
    function drawDust(g, dt, t) {
      for (const d of dust) {
        if (d.t >= d.life) continue;
        d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy = approach(d.vy, 11, 1.5, dt);
        if (d.t / d.life < 0.75 || Math.floor(d.t * 14) % 2) g.p(Math.round(d.x), Math.round(d.y), [SK[2], PL[5], SK[1]][d.c]);
      }
      for (let i = 0; i < 12; i++) { const z = 1 + ((hash(i, 6, 3) * 4 - t * 0.1) % 4 + 4) % 4, a = hash(i, 7, 3) * TAU; g.p(V.x + Math.cos(a) * V.w * 0.7 / z, V.y + Math.sin(a) * V.h * 0.7 / z, z > 3 ? FL[3] : z > 2 ? SK[1] : PL[4]); }
    }

    /* ---------------------------------------------------------------- frame */
    function frame(g, t, dt) {
      const m0 = V6.motion;
      if (st.moving !== m0) { st.moving = m0; if (!m0) settle(); }
      st.age += dt;
      if (!m0 && st.age < K.arrive) st.age = K.arrive;
      /* the camera: the glide in, a slow breath forward and back, the pointer */
      const e = clamp(st.age / K.arrive, 0, 1);
      const gx = m0 && st.p.on ? clamp((st.p.x - V.x) / V.w, -1, 1) * 6 : 0, gy = m0 && st.p.on ? clamp((st.p.y - V.y) / V.h, -1, 1) * 5 : 0;
      st.want.x = approach(st.want.x, gx, 2.6, dt); st.want.y = approach(st.want.y, gy, 2.6, dt);
      const cam = st.cam; cam.x = Math.round(st.want.x); cam.y = Math.round(st.want.y);
      cam.z = e < 1 ? K.from * Math.pow(1 - e, 2.6) : 0;
      if (m0 && e === 1) cam.z = Math.round(0.03 * (1 - Math.cos((st.age - K.arrive) * 0.35)) * 160) / 160;
      const key = cam.x + ',' + cam.y + ',' + cam.z;
      if (key !== st.at) {
        st.at = key;
        for (const k in moments) { const m = moments[k]; let sx = 0, sy = 0;
          if (e < 1) { const mean = z => (1 / Math.max(0.4, K.z0 + K.rib - z) + 1 / Math.max(0.4, K.z0 + K.open - z)) / 2, d = (mean(cam.z) - mean(0)) * (m.wall & 1 ? 1 : -1); if (m.wall < 2) sx = d * V.w; else sy = d * V.h; }     // on arrival it comes with its opening
          V.mx[m.wall] = Math.round(m.cx + sx - cam.x * 0.25) - (m.w >> 1); V.my[m.wall] = Math.round(m.cy + sy - cam.y * 0.25) - (m.h >> 1); }
        plan();
      }
      for (const k in moments) { tick(moments[k], dt); drawMoment(moments[k], t); }
      for (let i = 4; i < V.src.length; i++) drawFar(V.src[i], t);
      light(g, t);
      drawThreads(g, t);
      if (S.light.on) { const r = coreR(t) + 4; for (let i = 0; i < 72; i++) if (i % 6 < 4) g.p(Math.round(V.x - 0.5 + Math.cos(i / 72 * TAU) * r), Math.round(V.y - 0.5 + Math.sin(i / 72 * TAU) * r), P.cream); }
      for (const q of strings) q.t += dt;
      drawStrings(g, t);
      if (dt > 0 && m0) stepHim(dt, t);
      if (him.ring) him.ring.t += dt;
      drawHim(g, t);
      drawDust(g, dt, t);
      seats(t);
    }
    /** motion went off in the middle of something: how it ends */
    function settle() {
      const m = him.key && moments[him.key], w = m ? post(m) : Object.assign({ a: 0, f: 1 }, V.home);
      Object.assign(him, { x: w.x, y: w.y, a: w.a, f: w.f, vx: 0, vy: 0, va: 0, ring: null, mode: m ? 'stay' : 'home' });
      for (const k in moments) { const q = moments[k]; q.r = q === m ? 2.1 : -1; if (q === m) q.f = -w.f; }
      for (const q of strings) q.hush = false;
      for (const d of dust) d.t = d.life;
    }
    const seatStrand = () => { const q = strings[st.near]; S.strand.seat(Math.round((q.xt + q.xb) / 2), (V.y0 + V.y1) / 2, Math.round(V.gap * 1.3), V.y1 - V.y0, st.age > K.arrive * 0.55); };
    function seats(t) {
      const set = st.age > K.arrive * 0.55;
      for (const k of ['night', 'dusk', 'day']) { const m = moments[k], o = m.o, x0 = Math.max(0, o.x0), x1 = Math.min(V.W, o.x1), y0 = Math.max(0, m.wall < 2 ? V.y - (V.y - o.y0) * 0.8 : o.y0), y1 = Math.min(V.H, m.wall < 2 ? V.y + (o.y1 - V.y) * 0.8 : o.y1); S[k].seat((x0 + x1) / 2, (y0 + y1) / 2, Math.round(x1 - x0), Math.round(y1 - y0), set); }
      /* he knocks on the floor right where its card stands */
      for (const k of ['night', 'dusk', 'day']) { const p = S[k].el._plate, v = V6.motion && moments[k].wall === 3 && him.key === k ? 'hidden' : ''; if (p && p.style.visibility !== v) p.style.visibility = v; }
      seatStrand();
      const R = Math.max(11, Math.round(coreR(t) + 4)); S.light.seat(V.x, V.y, R * 2, R * 2, st.age >= K.arrive);          // not before: whoever fell in at the middle has the pointer there
    }

    /* ---------------------------------------------------------------- input */
    function pointer(p) {
      const o = st.p, was = o.on, x = o.x, y = o.y;
      if (p.type === 'leave') { o.on = false; return; }
      if (p.type === 'up' && p.ev && p.ev.pointerType === 'touch') { o.on = false; return; }
      o.on = true; o.x = p.x; o.y = p.y;
      if (!V) return;
      let b0 = 1e9; for (const q of strings) { const d = Math.abs(p.x - stringX(q, clamp(p.y, V.y0, V.y1))); if (d < b0) { b0 = d; st.near = q.i; } }
      if (p.type === 'down') seatStrand();                                   // a finger lands with no hover before it: the target moves under it now, so the click finds it
      if (p.type === 'move' && was && Math.abs(p.x - x) > 0.4) for (const q of strings) {        // brushed on the way
        const a = x - stringX(q, y), b = p.x - stringX(q, p.y);
        if (a * b < 0 && p.y > V.y0 && p.y < V.y1 && q.t > 0.12 && !q.hush) pluck(q.i, (p.y - V.y0) / (V.y1 - V.y0), 0.35 + Math.abs(p.x - x) / 26);
      }
    }
    function key(ev) {
      if (!(ev.key >= '1' && ev.key <= '4')) return false;
      if (!ev.repeat) { st.near = ev.key - 1; st.turn = (st.near + 1) % 4; if (!strings[st.near].hush) pluck(st.near, 0.38, 1); }
      return true;
    }

    return {
      layout, frame, pointer, key,
      enter: () => {
        st.age = V6.motion ? 0 : K.arrive; st.p.on = false; st.want.x = st.want.y = 0; st.near = st.turn = 0; st.at = '';
        for (const q of strings) { q.t = 9; q.hush = V6.motion; }
        for (const d of dust) d.t = d.life;
        for (const k in moments) Object.assign(moments[k], { r: -1, flash: 0 });
        Object.assign(him, { mode: 'home', key: null, t: 0, vx: 0, vy: 0, ring: null, f: 1, x: V6.motion ? V.x - V.w * 0.72 : V.home.x, y: V6.motion ? V.y - V.h * 0.5 : V.home.y, a: V6.motion ? -2.4 : 0, va: V6.motion ? 4.2 : 0 });
      },
      leave: () => { st.p.on = false; },
      /** how he is right now, for the film that takes him home (space-warp.js) */
      him: () => (him.pose ? { x: Math.round(him.x), y: Math.round(him.y), a: ((Math.round(him.a / TAU * 48) % 48) + 48) % 48 * TAU / 48, pose: him.pose, frame: him.fr, facing: him.f } : null),
      rect: () => { if (!V) return null; const R = Math.round(coreR(V6.t)); return { x: V.x - R, y: V.y - R, w: R * 2, h: R * 2 }; }
    };
  } });
})();
