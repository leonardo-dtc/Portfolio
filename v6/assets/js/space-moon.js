'use strict';
/* v6 · space-moon.js: on the Moon, the first landing a visitor sees.

   Round seven (Leonardo, 2026-12-27): "Clicking on the moon should bring user
   to surface, where avatar plants a flag and jumps around, and the way to
   leave is by clicking the lunar lander."

   He drops from the hatch, bounds across the plain and plants his flag: the
   school's red with his number, hung from a rod along the top as the real ones
   were. Then one great leap, and after that he keeps himself busy. The puck
   goes into orbit and comes round again.

   What makes it the Moon, and has to stay true when something is changed here:
   - One light, low and from the left, and no air. Every shadow runs right, long
     and pure ink, thrown from the thing's own picture (cast()); in a jump his
     leaves his feet. The stars do not twinkle, nothing in the distance pales.
   - Everything falls at G, the suit's own gravity: him, the dust (a grain is a
     parabola and nothing else), the puck.
   - What he does to the ground stays for the visit: his prints (marks), the
     flag (fl.up). He plants it once. If he is sent elsewhere first, he carries
     it on his back and does it when he is left alone.

   Who decides what he does: a job is something he is in the middle of (JOBS:
   planting, shooting, looking at the Earth, a moonwalk). A visitor's wish goes
   through ask(): done at once, or, while a job must not be broken off, as soon
   as it is over (the last wish wins). With no wishes, life() finds him
   something to do every 5 to 9 s. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.place || !V6.space.craft) return;
  const N = V6.space, A = N.art, { ball, tex, noise, norm } = A;
  const { col, bay, hash, clamp, lerp, rng, ease } = V6, P = V6.PAL, SL = P.slate, SK = P.skin, RED = P.groton, WD = P.wood;
  const INK = P.deep, SHADE = col(INK), CREAM = col(P.cream);
  const G = 200 / 6, HIGH = 47;                       // px/s2, and how high his best jump goes (space-suit.js)
  const SUN = norm([-0.8, 0.4, 0.44]), LONG = 1.2, LOW = 0.27;   // the light, and where it throws a shadow: right and down for each px of height
  const TONE = [INK, SL[1], SL[2], SL[3], SL[4], SL[5], SL[6], SL[7], SL[8], SL[9]].map(c => col(c));   // the regolith, dark to light

  /* ------------------------------------------------------------- the ground
     Rocks: a digit for each tone, lit on the left and the top, ink where the
     Sun is not. */
  const ROCKS = [
    ['.76', '651'],
    ['.77..', '7761.', '76511', '.511.'],
    ['...887....', '..8777611.', '.777766111', '7777665111', '7766651111', '.665551111'],
    ['.......8888888......', '.....88888888855....', '....7788888885551...', '...777788888555511..', '...7777788855555111.', '..77777775555555111.', '..777777665555551111', '.7777776665555651111', '.7777766665555511111', '77777666665555511111', '77776666655655111111', '77766666555551111111', '.7666665555511111111', '..66655555511111111.']
  ].map(rows => V6.sprite(rows, { 1: TONE[0], 5: TONE[5], 6: TONE[6], 7: TONE[7], 8: TONE[9] }));

  /** the plain and the hills on the horizon, with nothing (0) above them */
  function bakeLand(m, cast) {
    const { W, H } = m, s = new V6.Surface(W, H), v = new Float32Array(W * H).fill(-1);
    /* the hills: low domes, lit like spheres, one behind the other */
    for (const h of m.hills) {
      const cx = h.x * W, rx = h.w * W, foot = m.edge(cx) + 4, ry = Math.min(h.h * m.k, rx * 0.42);
      for (let x = Math.max(0, Math.ceil(cx - rx)); x <= Math.min(W - 1, cx + rx); x++) {
        const nx = (x - cx) / rx, top = Math.sqrt(1 - nx * nx) * ry * (1 + 0.1 * Math.sin(x / 7 + h.x * 40) * (1 - Math.abs(nx)));
        for (let y = Math.max(0, Math.floor(foot - top)); y <= foot; y++) {
          const ny = (foot - y) / ry, lump = (noise(x / 9, y / 5, 999, 14) - 0.5) * 0.5, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
          const d = (nx + lump) * SUN[0] + ny * SUN[1] + nz * SUN[2];
          v[y * W + x] = d < 0.2 ? 0 : clamp(3 + d * 4.4 - h.dim, 0.6, 7.4);
        }
      }
    }
    /* the plain: paler far off, darker near, in slow swells */
    for (let x = 0; x < W; x++) for (let e = m.edge(x), y = Math.max(0, e); y < H; y++) {
      const q = (y - e) / (H - e), z = 1 / (q + 0.12), wx = (x - W / 2) * z;
      const swell = noise(wx / 60 + 40, z * 3.1, 999, 21) - noise((wx + 14) / 60 + 40, z * 3.1, 999, 21);
      v[y * W + x] = 6.2 - 1.6 * q + swell * 5 + (noise(wx / 13 + 90, z * 11, 999, 22) - 0.5) * 0.8 + (y < e + 2 ? 0.6 : 0);
    }
    for (const c of m.craters) crater(v, W, H, c);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = v[y * W + x];
      if (k >= 0) s.buf[y * W + x] = TONE[clamp(Math.floor(k) + (ease.inOutQuad(k - Math.floor(k)) > bay(x, y) ? 1 : 0), 0, 9)];
    }
    /* pebbles, more of them and larger toward us */
    const R = rng(91);
    for (let i = 0, n = Math.round(W * (H - m.edge(W / 2)) / 105); i < n; i++) {
      const x = Math.floor(R() * W), e = m.edge(x), y = Math.floor(e + 3 + Math.pow(R(), 0.8) * (H - e - 3)), big = R() < (y - e) / (H - e) * 0.4;
      if (y >= H || v[y * W + x] < 2) continue;
      if (big) { s.p(x, y - 1, TONE[8]); s.p(x + 1, y - 1, TONE[6]); s.p(x, y, TONE[6]); s.p(x + 1, y, SHADE); s.p(x + 2, y, SHADE); }
      else { s.p(x, y, TONE[8]); s.p(x + 1, y, TONE[1]); }
    }
    for (const r of m.rocks) {
      const q = ROCKS[r.k], x = Math.round(r.x), y = Math.round(r.y);
      cast(s, q, 0, q.H - 1, x, y, 0);
      s.blit(q, x, y - q.H + 1);
    }
    return s;
  }
  /** black, and stars that hold still: a band of faint ones, a few large; only faint ones behind the title and the name, where a star reads as a comma */
  function bakeSky({ W, H, top, tall }) {
    const s = new V6.Surface(W, H), R = rng(8);
    s.buf.set(A.sky(W, H, { haze: 0.04, stars: 210, seed: 31 }).buf);
    for (let i = 0, n = W * H / 34; i < n; i++) {
      const x = Math.floor(R() * W), y = Math.floor(R() * H), off = Math.abs((y - H * 0.02) - (W - x) * 0.55 - (noise(x / 30, 3, 999, 9) - 0.5) * 34) / 46;
      if (R() > Math.exp(-off * off * 2.2) * 0.85) continue;
      const k = R(); s.p(x, y, k < 0.6 ? P.ladder.night[6] : k < 0.86 ? P.plum[2] : k < 0.97 ? P.plum[3] : SL[5]);
    }
    for (let i = 0; i < 7; i++) { const x = Math.floor(W * (i + R()) / 7), y = Math.floor(R() * H * 0.7), c = i % 3 ? P.plum[4] : SL[5]; s.p(x - 1, y, c); s.p(x + 1, y, c); s.p(x, y - 1, c); s.p(x, y + 1, c); s.p(x, y, P.white); }
    const cy = top + (tall ? 35 : 18), rx = tall ? 76 : 62, ry = tall ? 31 : 21, loud = c => (c & 255) + (c >> 8 & 255) + (c >> 16 & 255) > 190;
    for (let y = 0; y < Math.min(H, cy + ry); y++) for (let x = 1, q = s.buf[y * W]; x < W; x++) {
      const i = y * W + x, words = Math.pow((x - W / 2) / rx, 4) + Math.pow((y - cy) / ry, 4) < 1 || (y < top && x < 110);
      if (!loud(s.buf[i])) q = s.buf[i]; else if (words && !loud(q)) s.buf[i] = q;
    }
    return s;
  }
  /** a bowl: its near-Sun wall and half the floor in ink, the far wall and rim lit */
  function crater(v, W, H, c) {
    const { x: cx, y: cy, r: rx } = c, ry = c.ry;
    for (let y = Math.max(0, Math.floor(cy - ry * 1.5)); y <= Math.min(H - 1, cy + ry * 1.5); y++) for (let x = Math.max(0, Math.floor(cx - rx * 1.5)); x <= Math.min(W - 1, cx + rx * 1.5); x++) {
      const i = y * W + x, ex = (x - cx) / rx, ey = (y - cy) / ry;
      if (v[i] < 0) continue;
      const a = Math.atan2(ey, ex), rim = 1 + 0.025 * Math.sin(a * 4 + cx) + 0.02 * Math.sin(a * 7 + cy), e = Math.hypot(ex, ey) / rim;
      if (e < 1) v[i] = Math.hypot(ex - 0.58, ey * 0.96) / rim > 1 ? 0 : clamp(4.3 + Math.pow(e, 2.4) * ex * 4.4 - Math.max(0, ey) * 0.7, 2, 9);
      else if (e < 1.42) { const f = 1 - (e - 1) / 0.42; v[i] = clamp(v[i] - ex * f * 2.8, ex > 0.75 && e < 1.16 ? 1 : 2.4, 8.4); }
    }
  }

  /* --------------------------------------------------------------- the flag
     Drawn on a picture of its own, its pole's foot at (FL.x, FL.y). The
     cloth is worked out column by column along the rod: how far the rod has
     swung up, how much is unrolled, how it still shakes. */
  const FL = { W: 42, H: 68, x: 36, y: 65, tall: 49, w: 29, h: 19 };
  const ONE = ['...WW..', '..WWW..', '.WWWW..', 'WWWWW..', '..WWW..', '..WWW..', '..WWW..', '..WWW..', '..WWW..', '..WWW..', 'WWWWWWW', 'WWWWWWW'];
  const CLOTH = [RED[0], RED[1], RED[2], RED[3], RED[4]].map(c => col(c)), LINEN = [SL[6], SL[8], P.white, P.white, P.white].map(c => col(c));
  /** o = { lift: px the pole is off the ground, open 0..1 (null: still rolled up), shake 0..1, t, set: which creases it came to rest in } */
  function drawFlag(s, raw, o) {
    raw.buf.fill(0);
    const px = FL.x, top = FL.y - FL.tall - o.lift, open = o.open === null ? 0 : o.open;
    raw.vl(px, top, FL.tall + 1, SL[9]); raw.vl(px + 1, top + 1, FL.tall, SL[6]);
    raw.r(px, top - 2, 2, 2, SK[2]); raw.p(px + 1, top - 1, SK[1]);
    if (o.open === null) {                                     // rolled round the pole, tied twice
      for (let j = 0; j < 23; j++) { const w = j < 1 || j > 21 ? 3 : 5; raw.hl(px - (w >> 1), top + 2 + j, w, RED[2]); raw.p(px - (w >> 1), top + 2 + j, RED[3]); raw.p(px + (w >> 1), top + 2 + j, RED[1]); }
      raw.hl(px - 2, top + 7, 5, SL[8]); raw.hl(px - 2, top + 18, 5, SL[8]);
    } else {
      const up = ease.outBack(clamp(open / 0.45, 0, 1)), a = (1 - up) * 1.45, out = lerp(0.35, 1, ease.outCubic(clamp((open - 0.2) / 0.8, 0, 1)));
      const turn = Math.cos(o.shake * 0.62 * Math.sin(o.t * 3.1)), len = FL.w * out;
      const cx = Math.cos(a) * turn, cy = Math.sin(a);
      for (let q = 0; q <= len * 2; q++) {
        const i = q / 2, u = i / FL.w, x = Math.round(px - 1 - i * cx), y0 = top + 1 + i * cy;
        const wave = i * 0.6 + 0.9 + o.set * 1.9 + o.shake * 2.6 * Math.sin(o.t * 6.5 - i * 0.3);
        const hem = FL.h * lerp(0.62, 1, up) + Math.sin(i * 0.33 + 0.4 + o.set * 1.9 + o.shake * 2 * Math.sin(o.t * 6.5 - i * 0.2)) * (0.8 + o.shake * 1.1) + (u > 0.94 ? -1 : 0);
        for (let j = 0; j <= hem; j++) {
          const f = Math.sin(wave + j * 0.09) * (0.55 + 0.45 * j / FL.h), k = clamp(2 + (f > 0.62 ? 1 : f < -0.6 ? -1 : 0) - (f < -0.93 ? 1 : 0) + (j < 1 ? 1 : 0), 0, 4);
          const n = ONE[j - 4] && out > 0.6 ? ONE[j - 4][Math.floor(18 - i)] : null;
          raw.p(x, Math.round(y0 + j), n === 'W' ? LINEN[k] : CLOTH[k]);
        }
        if (q <= FL.w * 2) raw.p(x, Math.round(y0 - 1), SL[8]);
      }
    }
    outline(raw, s, SHADE);
  }
  /** raw with a line round it, into s (as large) */
  function outline(raw, s, c) {
    const { W, H, buf: b } = raw, o = s.buf;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      o[i] = b[i] || ((x > 0 && b[i - 1]) || (x < W - 1 && b[i + 1]) || (y > 0 && b[i - W]) || (y < H - 1 && b[i + W]) ? c : 0);
    }
  }

  /* --------------------------------------------------- the stick and the puck */
  /** his goalie stick from its knob T to its heel B, the blade off along (u, v);
      the anchor is the ground between his feet, as in leo.js */
  function stickArt(T, B, u, v) {
    const s = new V6.Surface(64, 60), X = 32, Y = 52, flat = Math.abs(B[0] - T[0]) > Math.abs(B[1] - T[1]), M = [lerp(T[0], B[0], 0.52), lerp(T[1], B[1], 0.52)];
    const bar = (a, b, w, c) => { for (let k = 0; k < w; k++) { const d = k - (w >> 1); s.line(X + Math.round(a[0]) + (flat ? 0 : d), Y + Math.round(a[1]) + (flat ? d : 0), X + Math.round(b[0]) + (flat ? 0 : d), Y + Math.round(b[1]) + (flat ? d : 0), c[Math.min(k, c.length - 1)]); } };
    bar(T, B, 2, [SL[9], SL[7]]);
    bar(M, B, 4, [P.white, SL[9], SL[8], SL[6]]);                    // the paddle
    const R0 = [lerp(T[0], B[0], 0.6), lerp(T[1], B[1], 0.6)], R1 = [lerp(T[0], B[0], 0.7), lerp(T[1], B[1], 0.7)];
    bar(R0, R1, 4, [RED[3], RED[2], RED[2], RED[1]]);
    for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) {          // the blade, black tape round its middle
      const x = X + Math.round(B[0] + u * i - v * (k - 1)), y = Y + Math.round(B[1] + v * i + u * (k - 1));
      s.p(x, y, i > 2 && i < 8 ? (k ? P.plum[1] : SL[2]) : k < 2 ? SL[9] : SL[7]);
    }
    s.p(X + T[0], Y + T[1], P.plum[1]);
    const o = V6.outlined(s, INK); o.ax = X + 1; o.ay = Y + 1;
    return o;
  }
  const LEAN = stickArt([0, -30], [-9, -3], -1, 0);                  // against the rock, on its sunny side
  const PUCK = V6.sprite(['.65555.', '6555554', '4111111', '.11111.'], { 6: SL[6], 5: SL[3], 4: SL[2], 1: P.plum[0] });
  const PALM = V6.sprite(['.7777.', '755554', '755554', '755554', '755554', '.4444.'], { 7: SL[7], 5: SL[1], 4: SL[3] }, { outline: INK });   // in his hand, its face to us
  /* in flight it tumbles: flat, tipped, its face, tipped back; smaller as it goes */
  const FLY = [
    [['.7777.', '755554', '111111'], ['..777.', '.75554', '755541', '.4411.'], ['.777.', '75555', '75554', '75544', '.544.'], ['.777..', '45557.', '145557', '.1144.']],
    [['777', '541'], ['.77', '754', '41.'], ['77.', '755', '.54'], ['77.', '457', '.14']],
    [['75', '41'], ['77', '54'], ['57', '14'], ['77', '45']]
  ].map(size => size.map(rows => V6.sprite(rows, { 7: SL[8], 5: SL[5], 4: SL[3], 1: SL[2] }, { outline: null })));

  /* ---------------------------------------------------------------- his poses
     Joints as in leo.js (its header, "the rig"). The pole of the flag stands
     8 px in front of him; the stick is drawn over him, his hands over it. */
  const pose = (name, o) => V6.leo.defineAction(name, { loop: true, still: 0, frames: [Object.assign({ d: 400 }, o)] });
  pose('mo-hold', { lean: 1, anAt: [8, -22], afAt: [8, -17], hn: 'grip', hf: 'grip' });
  pose('mo-lift', { b: [0, -1], lean: 1, h: [0, -1], anAt: [8, -28], afAt: [8, -23], hn: 'grip', hf: 'grip', fn: 'toe', ff: 'toe', ey: 'u' });
  pose('mo-push', { b: [1, 4], hip: 4, lean: 3, h: [0, 1], wide: 1, anAt: [8, -15], afAt: [8, -10], hn: 'grip', hf: 'grip', ey: 'd', fl: 'r2' });
  pose('mo-salute', { h: [0, -1], es: [0, -1], an: [[6, 1], [11, -8]], hn: 'open', mouth: 'smile' });
  pose('mo-gaze', { h: [0, -1], es: [0, -1], ey: 'u', b: [0, 1], wide: 1 });
  pose('mo-glove', { b: [0, 3], hip: 3, lean: 1, wide: 1, anAt: [11, -20], af: [[2, 2], [4, 4]], hn: 'open', es: [1, 0] });
  pose('mo-caught', { b: [-1, 1], hip: 1, anAt: [10, -21], af: [[1, 3], [3, 4]], mouth: 'smile', ey: 'c', fl: 'r2' });
  pose('mo-drop', { h: [0, 1], lean: 1, anAt: [11, -16], hn: 'open', ey: 'd' });
  pose('mo-tuck', { b: [0, 1], h: [1, 2], wide: 1, ln: [[-1, -11], [4, -12], [1, -8]], lf: [[2, -11], [7, -12], [4, -8]], fn: 'up', ff: 'up', an: [[2, 3], [6, 6]], af: [[3, 3], [7, 6]] });
  const HELD = {};                                                  // pose -> the stick in his hands, and where they are
  const swing = (name, T, B, u, v, o) => {
    const on = k => [Math.round(lerp(T[0], B[0], k)), Math.round(lerp(T[1], B[1], k))];
    HELD[name] = { art: stickArt(T, B, u, v), hands: [on(0.14), on(0.46)], behind: !!o.behind };
    pose(name, Object.assign({ anAt: on(0.14), afAt: on(0.46), hn: 'grip', hf: 'grip' }, o));
  };
  swing('mo-set', [3, -20], [13, -3], 1, 0, { b: [0, 2], lean: 2, ey: 'd' });
  swing('mo-wind', [4, -17], [-15, -31], -0.96, 0.28, { behind: true, b: [-1, 1], hip: 1, lean: -1, es: [1, 1] });
  swing('mo-hit', [4, -18], [17, -3], 1, 0, { b: [2, 3], hip: 3, lean: 3, ey: 'd', fl: 'r2' });
  swing('mo-thru', [8, -19], [23, -31], -0.2, -0.98, { b: [1, 0], lean: 2, fn: 'toe', fl: 'r1' });
  swing('mo-watch', [10, -27], [10, -3], 1, 0, { h: [0, -1], es: [0, -1], ey: 'u' });

  N.place('moon', { up: 'earth', bed: 'amb.moon', create(api) {
    let m = null, land = null, bare = null, sky = null, was = V6.motion;
    const him = api.astronaut({ g: 1 / 6, gait: 'bound', speed: 26, facing: -1 });
    let hatch = null;                                            // on his way back in: { done: call it at the hatch, up: in the last hop }
    const act = (fn, name) => (V6.motion ? ask(fn) : pictured(name));
    /* the lander asks to leave in the middle of a frame; the film starts from the picture as it is then, so it waits until that is whole */
    let away = false;
    const C = N.craft(Object.create(api, { up: { value: () => { away = true; } } }), { kind: 'lander', him, board: done => { hatch = { done, up: false }; } });
    const S = {
      earth: api.spot('earth', { side: 'right', on: () => { ping = 0; api.play('space.pick', { rate: 0.7 }); act(gaze, 'gaze'); } }),
      prints: api.spot('prints', { side: 'bottom', on: () => { glint = 0; api.play('space.pick', { rate: 1.2 }); } }),
      flag: api.spot('flag', { side: 'right', on: () => { shake(1); fl.set = (fl.set + 1) % 3; api.play('space.pick'); } }),
      puck: api.spot('puck', { on: () => act(shoot, 'shot') }),
      me: api.spot('me', { on: () => act(leap, 'jump') })
    };

    /* ------------------------------------------------------------- layout */
    function layout(l) {
      const { W, H, top, bot, fh, tall } = l;
      if (m && m.W === W && m.H === H && m.top === top) return;
      const old = m, low = fh < 110, D = tall ? Math.round(fh * 0.3) : Math.round(clamp(fh * 0.27, 20, 62)), Y = bot - D, hz = Math.round(clamp(fh * (tall ? 0.085 : 0.125), 9, 34)), k = clamp(fh / 200, 0.5, 1.5);
      m = { W, H, Y, k, tall, top, bot };
      const bow = x => Math.pow((x - W / 2) / W, 2);              // a small world: the horizon falls away on both sides
      m.edge = x => Math.round(Y - hz + bow(x) * 26 * k);
      m.flag = Math.round(W * (tall ? 0.215 : 0.27)); m.puck = Math.round(W * (tall ? 0.555 : low ? 0.57 : 0.5)); m.ship = Math.round(tall ? W - 36 : W * 0.8); m.rock = m.puck - 36;
      m.ground = x => Math.round(Y + 1.7 * Math.sin(x / 41 + 0.6) + 0.9 * Math.sin(x / 19) + bow(x) * 10 * k);
      m.high = clamp((Y - 40 - top - (tall ? 70 : 6)) / HIGH, 0.12, 1);          // how hard he may jump without leaving the picture
      m.hills = [{ x: 0.98, w: 0.2, h: 20, dim: 0.6 }, { x: 0.06, w: 0.26, h: 26, dim: 0.4 }, { x: 0.33, w: 0.17, h: 13, dim: 0.9 }, { x: 0.62, w: 0.2, h: 17, dim: 0.5 }, { x: 0.48, w: 0.1, h: 8, dim: 0.2 }];
      m.craters = tall
        ? [{ x: W * 0.7, y: Y + D * 0.6, r: 56, ry: 20 }, { x: W * 0.17, y: Y + D * 0.4, r: 21, ry: 7 }, { x: W * 0.12, y: Y + D * 0.95, r: 34, ry: 13 }, { x: W * 0.92, y: Y + D * 0.2, r: 12, ry: 3.6 }, { x: W * 0.4, y: Y + D * 0.22, r: 8, ry: 2.6 }, { x: W * 0.44, y: Y - hz * 0.5, r: 13, ry: 2.6 }, { x: W * 0.12, y: Y - hz * 0.62, r: 9, ry: 1.7 }]
        : [{ x: W * 0.12, y: Y + D * 0.76, r: W * 0.14, ry: D * 0.3 }, { x: W * 0.62, y: Y + D * 0.6, r: W * 0.066, ry: D * 0.15 }, { x: W * 0.41, y: Y + D * 0.86, r: W * 0.045, ry: D * 0.12 }, { x: W * 0.9, y: Y + D * 0.82, r: W * 0.085, ry: D * 0.2 }, { x: W * 0.345, y: Y + D * 0.42, r: 9, ry: 2.8 }, { x: W * 0.39, y: Y - hz * 0.55, r: W * 0.04, ry: 2.8 }, { x: W * 0.66, y: Y - hz * 0.62, r: W * 0.03, ry: 2 }, { x: W * 0.13, y: Y - hz * 0.5, r: W * 0.034, ry: 2.2 }];
      m.rocks = [{ k: 0, x: W * 0.18, y: Y - 9 }, { k: 1, x: W * 0.58, y: Y - 10 }, { k: 3, x: m.rock - 9, y: m.ground(m.rock) }, { k: 2, x: W * 0.27, y: Y + D * 0.72 }, { k: 1, x: W * 0.515, y: Y + D * 0.5 }, { k: 1, x: W * 0.74, y: Y + D * 0.88 }];
      m.E = tall ? { x: Math.round(W * 0.3), y: Math.round(top + fh * 0.33), r: 21 } : { x: Math.round(W * (low ? 0.44 : 0.2)), y: Math.round(top + fh * 0.24), r: Math.round(clamp(fh * 0.1, 11, 20)) };
      m.apex = Math.min(Y - m.E.y + (tall ? 6 : -2), Y - top - 8);               // how high the puck's orbit goes
      sky = bakeSky(m);
      bare = bakeLand(m, cast); land = new V6.Surface(W, H); stamp();
      him.set({ ground: m.ground, min: 14, max: W - 14 });
      C.x = m.ship; C.y = m.ground(m.ship);
      if (old && !C.aboard) { drop(); him.land(him.x / old.W * W); }              // the window changed: he stands where he was
    }
    const lit = (x, y) => y > m.edge(x);
    /** a thing's shadow on the ground, from its picture q, whose foot (ax, ay) is at (fx, fy) and z px up */
    function cast(g, q, ax, ay, fx, fy, z) {
      const { W, H } = m, b = q.buf, w = q.W;
      for (let j = 0; j < q.H; j++) {
        const h = ay - j + z, y = Math.round(fy + h * LOW), x0 = Math.round(fx - ax + h * LONG);
        if (h < 0 || y >= H) continue;
        for (let i = 0; i < w; i++) if (b[j * w + i]) { const x = x0 + i; if (x >= 0 && x < W && lit(x, y)) g.buf[y * W + x] = SHADE; }
      }
    }

    /* -------------------------------------------------------- what he leaves */
    const marks = [];                                             // his prints: { u: x as a share of the width, d: px under his feet }
    let glint = -1, trail = null;
    function print(x, d) {
      const u = x / m.W;
      if (marks.some(q => q.d === d && Math.abs(q.u - u) * m.W < 3.5)) return;
      marks.push({ u, d });
      if (marks.length > 360) { marks.splice(0, 60); stamp(); } else boot(land, marks[marks.length - 1]);
      if (!S.prints.on) trail = busiest();
    }
    const feet = () => { print(him.x - 3, 1); print(him.x + 2, 3); };
    const at = q => ({ x: Math.round(q.u * m.W), y: m.ground(q.u * m.W) + q.d });
    function boot(g, q, lit) {
      const p = at(q), c = lit ? CREAM : TONE[8];
      g.hl(p.x - 2, p.y, 4, SHADE); g.p(p.x - 1, p.y + 1, SHADE); g.p(p.x, p.y + 1, TONE[4]); g.p(p.x + 1, p.y + 1, SHADE); g.p(p.x + 2, p.y, c);
      if (lit) { g.p(p.x + 2, p.y + 1, c); g.hl(p.x - 1, p.y + 2, 3, c); }
    }
    function stamp() { land.buf.set(bare.buf); for (const q of marks) boot(land, q); trail = busiest(); }
    /** where most prints are; rather in the open than by a thing that stands about */
    function busiest() {
      const near = (x, a, w) => Math.abs(x - a) < w;
      let best = null, most = 2;
      for (let x = 20; x < m.W - 20; x += 6) {
        let n = near(x, m.flag, 18) || near(x, m.puck - 24, 34) || near(x, m.ship, 30) ? 0 : 3;
        const lone = n; for (const q of marks) if (near(q.u * m.W, x, 13)) n++;
        if (n > most && n - lone > 2) { most = n; best = x; }
      }
      return best;
    }
    /* dust: no air, so every grain keeps to its parabola */
    const DN = 420, dx = new Float32Array(DN), dy = new Float32Array(DN), du = new Float32Array(DN), dv = new Float32Array(DN), df = new Float32Array(DN).fill(-1e4), dc = new Uint32Array(DN);
    let di = 0, seed = 1;
    const FOIL = [SK[3], SK[2], SK[1]].map(c => col(c));
    function grain(x, y, u, v, floor, c) { dx[di] = x; dy[di] = y; du[di] = u; dv[di] = v; df[di] = floor; dc[di] = c; di = (di + 1) % DN; }
    /** n grains off the ground at x, v px/s, leaning toward dir (0: both ways) */
    function kick(x, n, v, dir) {
      const y = m.ground(x);
      for (let i = 0; i < n; i++) {
        const th = 0.3 + 0.95 * hash(i, seed, 5), q = v * (0.6 + 0.4 * hash(i, seed, 6)), s = dir || (i % 2 ? 1 : -1);
        grain(x + s * (4 + 4 * hash(i, seed, 7)), y, s * Math.cos(th) * q, -Math.sin(th) * q, y + Math.floor(4 * hash(i, seed, 8)), i % 4 ? TONE[9] : TONE[7]);
      }
      seed++;
    }
    function dust(g, dt) {
      for (let i = 0; i < DN; i++) {
        if (df[i] < -9e3) continue;
        dv[i] += G * dt; dx[i] += du[i] * dt; dy[i] += dv[i] * dt;
        if (dy[i] > df[i]) { df[i] = -1e4; continue; }
        const x = Math.round(dx[i]), y = Math.round(dy[i]), z = df[i] - dy[i], sx = Math.round(dx[i] + z * LONG), sy = Math.round(df[i] + z * LOW);
        if (z > 2 && sx >= 0 && sx < m.W && sy < m.H && lit(sx, sy)) g.p(sx, sy, TONE[2]);      // even a grain has its shadow
        g.p(x, y, dc[i]);
        if (Math.abs(du[i]) > 34) g.p(x - Math.sign(du[i]), y, dc[i]);
      }
    }
    him.onStep = (x, f) => { print(x + f * 2, marks.length % 2 ? 1 : 3); };
    him.onLand = (x, v) => { feet(); kick(x, Math.round(8 + v / 2.4), 12 + v * 0.42, 0); };

    /* -------------------------------------------------------------- the flag */
    const fl = { up: false, t: 0, shake: 0, set: 0, lift: 0, key: '' }, pic = new V6.Surface(FL.W, FL.H), raw = new V6.Surface(FL.W, FL.H);
    const shake = k => { if (V6.motion) fl.shake = Math.max(fl.shake, k); };
    /** it stands (or he is holding it up): its shadow with 'cast', else itself */
    function flag(g, casting) {
      const held = job && job.k === 'plant' && !fl.up;
      if (!fl.up && !held) return;
      const x = m.flag, y = m.ground(x) - 1, open = fl.up ? clamp((fl.t - 0.45) / 1.1, 0, 1) : null, moving = open === null || open < 1 || fl.shake > 0.02;
      const key = moving ? '' : 'still' + fl.set;
      if (casting && (moving || key !== fl.key)) { drawFlag(pic, raw, { lift: fl.lift, open: fl.up && fl.t > 0.45 ? open : null, shake: fl.shake > 0.02 ? fl.shake : 0, t: fl.t, set: fl.set }); fl.key = key; }
      if (casting) { cast(g, pic, FL.x, FL.y, x, y, 0); return; }
      if (S.flag.on) ring(g, pic, x - FL.x, y - FL.y);
      g.blit(pic, x - FL.x, y - FL.y);
      if (fl.up) { g.hl(x - 2, y, 6, TONE[7]); g.hl(x - 3, y + 1, 8, TONE[5]); }     // the regolith he packed round its foot
    }
    /** a cream line round a picture */
    function ring(g, s, x, y) { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.blit(s, x + a, y + b, { col: CREAM }); }

    /* -------------------------------------------------------------- the puck
       One orbit: up to the right, small and gone at the top of its arc; a while
       later down from the left at the same height. If he still stands where he
       shot from, it comes at him chest high and he catches it (he is a goalie);
       if not, it takes two low bounces home. */
    const pk = { on: false, t: 0, n: 0, hand: null, drop: -1 };      // n: how often it has touched down; hand: where he holds it; drop: s since he let go
    const FALL = () => Math.sqrt(2 * m.apex / G), GONE = 1.5, CHEST = 21, from = () => m.puck - 15;
    const share = () => Math.sqrt(1 - CHEST / m.apex);             // how far down its arc it is chest high
    /** where it is, or null: { x, y, s (0 near .. 2 far), rest, n } */
    function puckAt() {
      const T = FALL(), y0 = m.ground(m.puck) - 1, t = pk.t;
      if (!pk.on) return { x: m.puck, y: y0, rest: true };
      if (pk.hand) return { x: him.L.x + pk.hand[0] * him.facing, y: him.L.y + pk.hand[1], s: 0, hand: true };
      if (pk.drop >= 0) { const y = him.L.y - 13 + G * pk.drop * pk.drop / 2; return y < y0 ? { x: Math.min(m.puck, him.L.x + 12 + pk.drop * 4), y, s: 0 } : { x: m.puck, y: y0, rest: true, n: 3 }; }
      if (t < T) { const u = t / T; return { x: m.puck + u * (m.W + 5 - m.puck), y: y0 - 2 - m.apex * u * (2 - u), s: u < 0.4 ? 0 : u < 0.72 ? 1 : 2 }; }
      if (t < T + GONE) return null;
      const q = t - T - GONE, x1 = (from() - 7) / share() - 5;
      if (q < T) { const u = q / T; return { x: -5 + u * (x1 + 5), y: y0 - 2 - m.apex * (1 - u * u), s: u < 0.22 ? 2 : u < 0.5 ? 1 : 0, u }; }
      let b = q - T, x = x1;
      for (const [h, w, n] of [[7, 0.75, 1], [1.5, 0.25, 2]]) { const d = 2 * Math.sqrt(2 * h / G), go = (m.puck - x1) * w; if (b < d) { const u = b / d; return { x: x + u * go, y: y0 - 4 * h * u * (1 - u), s: 0, n }; } b -= d; x += go; }
      return { x: m.puck, y: y0, rest: true, n: 3 };
    }
    const TAIL = [SL[7], SL[6], SL[5], SL[4], SL[3], SL[2]];
    function puck(g, p, t) {
      if (!p) return;
      if (p.rest) { const x = Math.round(p.x) - 3, y = p.y - 3; if (S.puck.on) ring(g, PUCK, x, y); g.blit(PUCK, x, y); return; }
      if (p.hand) { g.blit(PALM, Math.round(p.x) - 4, Math.round(p.y) - 6); return; }
      const f = FLY[p.s][Math.floor(t * 9) & 3], x = Math.round(p.x - f.W / 2), y = Math.round(p.y - f.H);
      if (pk.drop < 0 && V6.motion) {                      // the way it came, as the eye keeps it
        const now = pk.t;
        for (let i = 6; i > 0; i--) { pk.t = now - i * 0.055; const q = pk.t > 0.02 && puckAt(); if (q && !q.rest) g.p(Math.round(q.x), Math.round(q.y - 2), TAIL[i - 1]); }
        pk.t = now;
      }
      g.blit(f, x, y);
      if (Math.sin(t * 7.5) > 0.8) { const c = P.white, cx = x + 1; g.p(cx, y, c); g.p(cx - 1, y, c); g.p(cx + 1, y, c); g.p(cx, y - 1, c); g.p(cx, y + 1, c); if (Math.sin(t * 7.5) > 0.93) { g.p(cx - 2, y, SL[7]); g.p(cx + 2, y, SL[7]); g.p(cx, y - 2, SL[7]); g.p(cx, y + 2, SL[7]); } }
    }

    /* ---------------------------------------------------------- what he does */
    let job = null, wish = null, calm = 5, turns = 0, stride = null, flip = null, held = 0, heldT = 0, heldFor = 0, ping = -1, click = null, still = 0, pushed = false, again = false;
    const out = () => !C.aboard && (C.mode === 'stand' || C.mode === 'out');
    const firm = () => !!(job && job.firm);
    /** what the visitor wants of him: fn() -> true once it is done (or under way),
        false to be asked again next frame. The last wish wins. */
    function ask(fn) {
      if (C.mode !== 'stand' && C.mode !== 'out' && C.mode !== 'arrive') return;    // he is on his way out
      wish = fn; calm = fl.up ? 5 : 1.8;
      serve();
    }
    function serve() {
      if (!wish || !out() || firm()) return;
      if (job) drop();
      if (wish()) wish = null;
    }
    /** break off what he is doing: the puck flies on, the flag stays as it is */
    function drop() { job = null; if (him.mode === 'ground') { him.stop(); him.land(); } }
    /** he has stopped and stands; if he is on his way somewhere, he stops where he comes down */
    function stopped() {
      if (him.mode === 'ground') { him.stop(); return true; }
      if (him.mode !== 'crouch') { him.target = null; him.done = null; }
      return false;
    }
    function begin(k) { job = { k, t: -1e-6, dt: 0, firm: k !== 'gaze' && k !== 'moonwalk' }; }
    /** he goes to x: on foot if it is near, else in bounds (hop: in one, however near) */
    function go(x, fn, hop) {
      x = clamp(x, him.o.min, him.o.max); stride = null;
      const stands = him.mode === 'ground';
      if (stands) him.stop();
      him.set(stands && !hop && Math.abs(x - him.x) < 30 ? { gait: 'walk', speed: C.mode === 'board' ? 32 : 21 } : { gait: 'bound' });
      him.goTo(x, fn);
      return true;
    }
    function leap() {
      if (him.air) return tumble();
      if (him.mode === 'crouch') return him.target === null;       // he is about to jump as it is
      return him.jump(m.high);
    }
    /** a slow somersault in what is left of the jump; false if there is no time for one */
    function tumble() {
      if (flip) return true;
      const left = (him.vz + Math.sqrt(him.vz * him.vz + 2 * G * him.z)) / G;
      if (left < 1) return false;
      flip = { t: 0, d: Math.min(1.9, left - 0.12) };
      api.play('suit.jump', { rate: 1.4 });
      return true;
    }
    const post = () => m.flag + 9;                                 // where he stands to plant it
    const plant = () => { if (!fl.up) begin('plant'); };
    const shoot = () => pk.on || go(from(), () => { if (!pk.on) { again = S.puck.el.matches(':focus-visible'); begin('shot'); } });
    const gaze = () => { if (!stopped()) return false; begin('gaze'); return true; };

    /* each runs every frame with job.t; passed(s): once, when job.t goes by s */
    const passed = s => job.t >= s && job.t - job.dt < s;
    const JOBS = {
      plant() {
        const t = job.t, down = s => clamp((t - s) / 0.1, 0, 1);
        him.facing = -1;
        if (passed(0)) { him.L.set('mo-hold'); api.play('suit.step'); }
        if (passed(0.5)) him.L.set('mo-lift');
        if (passed(0.85)) { him.L.set('mo-push'); api.play('flag.plant'); }
        if (passed(0.94) || passed(1.74)) kick(m.flag, 9, 17, 0);
        if (passed(1.3)) him.L.set('mo-lift');
        if (passed(1.65)) him.L.set('mo-push');
        fl.lift = t < 0.5 ? 6 : t < 0.85 ? 6 + 5 * clamp((t - 0.5) / 0.2, 0, 1) : t < 1.65 ? 11 - 6 * down(0.85) : 5 - 5 * down(1.65);
        if (passed(1.76)) { fl.up = true; fl.t = 0; fl.lift = 0; fl.shake = 1; }
        if (passed(2.15)) him.L.set('mo-hold');
        if (passed(2.5)) { him.L.set('idle'); job.firm = false; }
        if (passed(3.3)) him.L.set('mo-salute');
        if (t > 4.6) { job = null; him.L.set('idle'); great(); }
      },
      shot() {
        him.facing = 1;
        if (passed(0)) { him.L.set('mo-set'); api.play('suit.step'); }
        if (passed(0.4)) him.L.set('mo-wind');
        if (passed(0.86)) { him.L.set('mo-hit'); pk.on = true; pk.t = 0; pk.n = 0; pk.hand = null; pk.drop = -1; api.play('puck.space'); kick(m.puck, 14, 30, 1); }
        if (passed(1.02)) him.L.set('mo-thru');
        if (passed(1.5)) job.firm = false;
        if (passed(1.9)) him.L.set('mo-watch');
        if (job.t > 3.7) { job = null; him.L.set('idle'); }
      },
      gaze() {
        him.facing = m.E.x > him.x ? 1 : -1;
        if (passed(0)) him.L.set('mo-gaze');
        if (passed(1.5)) him.L.set('wave');
        if (job.t > 2.9) { job = null; him.L.set('idle'); }
      },
      /* the puck is back: glove up, got it, turn round, let it fall where it lay */
      catch() {
        const t = job.t;
        if (passed(0)) { him.facing = -1; him.L.set('mo-glove'); }
        if (!job.got && t > job.due) { job.got = t; pk.hand = [11, -18]; him.L.set('mo-caught'); api.play('suit.land', { rate: 1.6 }); }
        if (!job.got) return;
        if (passed(job.got + 0.9)) { him.facing = 1; pk.hand = [12, -13]; him.L.set('mo-drop'); }
        if (passed(job.got + 1.5)) { pk.hand = null; pk.drop = 0; job.firm = false; }
        if (t > job.got + 2.1) { job = null; him.L.set('idle'); }
      },
      /* backward, on the Moon, at last */
      moonwalk() {
        if (passed(0)) { him.L.set('walk'); job.x = him.x; }
        him.x = job.x - him.facing * Math.min(38, job.t * 15);
        if (job.t > 2.6) { job = null; him.L.set('idle'); }
      }
    };
    /** the great leap, over the rock: after the flag, and on every later visit the first thing he does */
    function great() { go((m.puck + m.ship - 27) / 2, null, true); stride = m.high; }
    /** left alone: a hop, a look at the Earth, a few bounds, a moonwalk, a somersault */
    function life(dt) {
      if (pk.on || him.busy || (calm -= dt) > 0) return;
      const n = turns++, r = hash(n, 3, 17), lo = m.flag + 12, hi = m.ship - 34, act = n % 5;
      calm = 5 + 4 * hash(n, 5, 17);
      if (!fl.up) go(post(), plant);
      else if (act === 0) him.jump(m.high * (0.3 + 0.25 * r));
      else if (act === 1) begin('gaze');
      else if (act === 2) {
        const x = lerp(him.x, him.x < (lo + hi) / 2 ? hi : lo, 0.5 + 0.4 * r);
        go(x > m.rock - 20 && x < m.puck + 10 ? (him.x < m.puck ? m.puck + 14 : lo + 2) : x);      // not to stand in front of the rock and the stick
      }
      else if (act === 3) { if ((him.facing > 0 ? him.x - lo : hi - him.x) < 40) him.facing = -him.facing; begin('moonwalk'); }
      else { him.jump(m.high); wish = () => him.mode === 'ground' || (him.air && tumble()); }
    }
    /** how far and how high each bound goes (space-suit.js would go higher than a long way needs) */
    function pace() {
      if (him.mode === 'air') stride = null;
      if (him.mode !== 'crouch' || him.target === null) return;
      const d = Math.abs(him.target - him.x), hurry = C.mode === 'board', most = stride ? 1e4 : hurry ? 120 : 92, step = d / Math.ceil(d / most);
      him.k = stride || Math.min(m.high, hurry ? 0.2 : 0.12 + step / 92 * 0.2);
      him.set({ speed: step / (2 * 56 * Math.sqrt(him.k) / G) / 1.7 + 0.01 });
    }
    /** out of the hatch: down past the ladder, slowly */
    function stepOut() { him.x = C.x - 5; him.z = 21; him.vz = 0; him.vx = -13; him.mode = 'air'; him.facing = -1; him.L.set('sp-fall'); }
    /** back in: to the foot of the ladder, then one hop up to the hatch */
    function climb() {
      const foot = C.x - 19;
      if (hatch.up) {
        if (him.mode === 'air' && him.vz <= 6) { const f = hatch.done; hatch = null; him.land(); f(); }
      } else if (him.mode !== 'ground') { him.set({ gait: 'bound' }); him.target = foot; him.done = null; }
      else if (Math.abs(him.x - foot) > 2) { if (him.target !== foot) go(foot); }
      else { go(C.x - 5, null, true); stride = 0.46; hatch.up = true; }
    }

    function think(dt) {
      if (was !== V6.motion) settle();
      if (!V6.motion) { if (still > 0 && (still -= dt) <= 0) { pk.on = false; him.L.set('idle'); } }
      else if (out()) {
        if (heldT > 0 && (heldT -= dt) <= 0) held = 0;             // a key let go while the window was away
        serve();
        if (held) heldFor += dt;
        if (held && (heldFor > 0.35 || !him.busy) && !wish && !firm() && him.mode === 'ground') { calm = 5; if (job) drop(); go(him.x + held * 56); }
        if (!job && !wish) life(dt);
      } else if (!C.aboard || C.mode !== 'arrive') {
        if (job && job.k === 'plant' && job.t > 1.65) fl.up = true;
        if (job && job.k === 'catch') pk.on = false;
        job = wish = null; held = 0;
        if (hatch) climb();
      }
      if (job) { job.dt = dt; job.t += dt; if (dt > 0) JOBS[job.k](); }
      if (him.mode === 'air' && pushed) print(him.x + 6 * him.facing, 2);         // the toe he pushed off with
      pushed = him.mode === 'crouch';
      pace();
      if (flip && ((flip.t += dt) >= flip.d || !him.air)) flip = null;
      if (fl.up) { fl.t += dt; fl.shake = fl.shake < 0.02 ? 0 : fl.shake * Math.exp(-0.75 * dt); }
      if (ping >= 0 && (ping += dt) > 1.6) ping = -1;
      if (glint >= 0 && (glint += dt) > 1.7) glint = -1;
      if (click && (click.t += dt) > 0.5) click = null;
      if (pk.on && V6.motion) {
        pk.t += dt; if (pk.drop >= 0) pk.drop += dt;
        const p = puckAt(), due = (share() - (p && p.u || 0)) * FALL();       // s until it is chest high
        if (p && p.n > pk.n) { pk.n = p.n; kick(p.x, [9, 5, 3][p.n - 1], [17, 10, 7][p.n - 1], 0); api.play('suit.step', { rate: 1.5 }); }
        if (p && p.rest) { pk.on = false; him.L.lookAt(null); }
        else if (p && p.u && due < 0.7 && due > 0 && !job && !wish && !him.busy && Math.abs(him.x - from()) < 4) { him.L.lookAt(null); begin('catch'); job.due = due; }
        else if (p && !job && him.mode === 'ground') him.L.lookAt(p.x, p.y);
      }
    }
    /** motion was switched: finish everything at once and stand still, or carry on from there */
    function settle() {
      was = V6.motion; still = 0;
      if (him.mode === 'free') him.land();
      him.L.set('idle');
      if (V6.motion) { pk.on = false; return; }
      if (hatch || C.mode === 'close' || C.mode === 'lift') { away = true; return; }
      job = wish = flip = stride = click = null; held = 0; pk.on = false; fl.shake = 0; df.fill(-1e4);
      if (!C.aboard) { him.stop(); him.land(); }
      stand();
    }
    /** the picture with motion off: the flag up, the way he came in the dust */
    function stand() {
      fl.up = true; fl.t = 9; fl.lift = 0;
      if (marks.length < 6) for (let x = m.ship - 20, i = 0; x > post(); x -= 9, i++) print(x, i % 2 ? 1 : 3);
      if (!C.aboard) feet();
    }
    /** motion off: what a click comes to, as a picture (it stays: the next one changes it) */
    function pictured(what) {
      if (C.aboard) return;
      const up = him.mode === 'free';
      him.stop(); him.land(); pk.on = false; still = 0;
      if (what === 'jump' && !up) { him.free(him.x, m.ground(him.x) - Math.round(m.high * HIGH * 0.9)); him.L.set('sp-rise'); }
      if (what === 'gaze') { him.facing = m.E.x > him.x ? 1 : -1; him.L.set('mo-gaze'); }
      if (what === 'shot') { him.land(from()); him.facing = 1; him.L.set('mo-thru'); pk.on = true; pk.hand = null; pk.drop = -1; pk.t = FALL() * 0.35; still = 4; feet(); }
      if (what > 0) { him.goTo(what); feet(); }
    }

    /* -------------------------------------------------------------- the frame */
    const fig = new V6.Surface(104, 104), disc = V6.make(25, 25, s => s.ell(12, 12, 12, 12, SHADE)), bag = V6.make(8, 13, s => s.r(0, 0, 8, 13, SHADE));
    const shape = {};
    ['all', 'base', 'up'].forEach(part => { shape[part] = V6.make(60, 56, s => N.lander.draw(s, 30, 53, { part })); });
    function shadows(g) {
      const gx = C.x, gy = C.y;
      if (C.mode === 'lift' || C.mode === 'gone') { cast(g, shape.base, 30, 53, gx, gy, 0); if (C.mode === 'lift') cast(g, shape.up, 30, 53, gx, gy, C.lift); }
      else cast(g, shape.all, 30, 53, gx, gy, 0);
      flag(g, true);
      const s = HELD[him.L.action];
      if (!s) cast(g, LEAN, LEAN.ax, LEAN.ay, m.rock - 2, m.ground(m.rock) + 1, 0);
      if (C.aboard) return;
      const x = Math.round(him.x), fy = m.ground(him.x), z = him.mode === 'free' ? fy - him.y : him.z, d = him.L.drawn;
      if (flip) { cast(g, fig, 52, 69, x, fy, z); return; }
      const f = d && d.spr ? d.spr : V6.leo.frame('astro', 'idle', 0, him.facing), h = him.head();
      cast(g, f, f.ax, f.ay, x, fy, z);
      cast(g, disc, 12 - (h.x - him.L.x), him.L.y - h.y + 4, x, fy, z);
      if (s) cast(g, s.art, s.art.ax, s.art.ay, x, fy, z);
      cast(g, bag, him.facing > 0 ? 13 - (h.x - him.L.x) : -5 - (h.x - him.L.x), him.L.y - h.y - 15, x, fy, z);
    }
    /** the flag on its way: rolled up, slung over his shoulder */
    function pack(g) {
      const f = him.facing, x = him.L.x, y = him.L.y, x0 = x + f * 5, y0 = y - 4, x1 = x - f * 15, y1 = y - 46;
      g.line(x0 - 1, y0, x1 - 1, y1, INK); g.line(x0 + 2, y0, x1 + 2, y1, INK); g.line(x0, y0, x1, y1, SL[9]); g.line(x0 + 1, y0, x1 + 1, y1, SL[6]);
      for (let i = 0; i < 20; i++) { const u = 0.5 + i / 42, a = Math.round(lerp(x0, x1, u)), b = Math.round(lerp(y0, y1, u)); g.hl(a - 3, b, 7, INK); }
      for (let i = 1; i < 19; i++) { const u = 0.5 + i / 42, a = Math.round(lerp(x0, x1, u)), b = Math.round(lerp(y0, y1, u)); g.hl(a - 2, b, 5, i === 4 || i === 14 ? SL[8] : RED[2]); if (i !== 4 && i !== 14) { g.p(a - 2, b, RED[3]); g.p(a + 2, b, RED[1]); } }
    }
    function drawHim(g) {
      const o = S.me.on ? P.cream : null;
      if (!fl.up && !(job && job.k === 'plant')) { him.head(); pack(g); }
      if (!flip) {
        const s = HELD[him.L.action], { x, y } = him.L;
        if (s && s.behind) g.spr(s.art, x, y);
        him.draw(g, { outline: o, shadow: false });
        if (!s || s.behind) return;
        g.spr(s.art, x, y);
        const c = V6.leo.colours().skin;
        for (const [a, b] of s.hands) { g.r(x + a - 1, y + b - 1, 3, 3, INK); g.r(x + a - 1, y + b - 1, 2, 2, c[2]); g.p(x + a, y + b, c[1]); }
        return;
      }
      const u = clamp(flip.t / flip.d, 0, 1);
      fig.buf.fill(0);
      him.head();
      N.spin(fig, N.figure({ action: 'mo-tuck', facing: him.facing }), 52, 52, him.facing * Math.PI * 2 * ease.inOutSine(u), { outline: o });
      g.blit(fig, him.L.x - 52, him.L.y - 17 - 52);
      if (him.L.drawn) him.L.drawn.n = V6.frameCount;             // egg.js still finds him there
    }
    function drawEarth(g, t) {
      const E = m.E;
      if (S.earth.on) { g.ell(E.x, E.y, E.r + 3, E.r + 3, CREAM); g.ell(E.x, E.y, E.r + 2, E.r + 2, SHADE); }
      ball(g, E.x, E.y, E.r, tex('earth'), -40 - t * 3, { tilt: 0.3, roll: -0.35, light: norm([-0.92, 0.2, 0.22]), clouds: tex('clouds'), cloudLon: -40 - t * 3.6, air: true });
      if (ping < 0) return;
      for (let k = 0; k < 2; k++) {                                 // the light he sends comes back
        const u = V6.motion ? ping / 1.2 - k * 0.28 : 0.4 + k * 0.3, r = E.r + 2 + u * 16;
        if (u > 0 && u < 1) for (let a = 0; a < 200; a++) { const q = a / 200 * A.TAU, x = Math.round(E.x + Math.cos(q) * r), y = Math.round(E.y + Math.sin(q) * r); if (bay(x, y) > u * 1.1 - 0.1) g.p(x, y, u < 0.4 ? CREAM : TONE[7]); }
      }
    }
    function frame(g, t, dt) {
      think(dt);
      him.update(dt * (C.mode === 'board' ? 1.3 : 1), t);
      g.buf.set(sky.buf);
      drawEarth(g, t);
      g.blit(land, 0, 0);
      if (click) for (let a = 0; a < 40; a++) { const q = a / 40 * A.TAU, r = 3 + click.t * 14, x = Math.round(click.x + Math.cos(q) * r), y = Math.round(m.ground(click.x) + 1 + Math.sin(q) * r * 0.3); if (bay(x, y) > click.t * 1.8 - 0.2) g.p(x, y, CREAM); }
      shadows(g);
      if (S.prints.on || glint >= 0) for (const q of marks) {
        const x = q.u * m.W, near = S.prints.on && trail !== null && Math.abs(x - trail) < 15;
        if (near || (glint >= 0 && (!V6.motion || Math.abs(x - lerp(m.ship, m.flag, glint / 1.2)) < 9))) boot(g, q, true);
      }
      if (C.aboard || !HELD[him.L.action]) { const x = m.rock - 2, y = m.ground(m.rock) + 1; if (S.puck.on) g.ring(LEAN, x, y, CREAM); g.spr(LEAN, x, y); }
      const p = puckAt();
      if (!p || !p.hand) puck(g, p, t);
      const inside = C.aboard;
      C.draw(g, t, dt);
      if (C.mode === 'gone') N.lander.draw(g, C.x, C.y, { part: 'base' });      // it stays behind, as the real one did
      if (inside && !C.aboard && C.mode === 'out') stepOut();
      flag(g, false);
      if (!C.aboard) drawHim(g);
      if (p && p.hand) puck(g, p, t);
      dust(g, dt);
      seat(p);
      if (away) { away = false; api.up(); }
    }
    function seat(p) {
      const b = him.box(), E = m.E;
      S.me.seat(b.x, flip ? him.L.y - 17 : b.y, b.w, b.h, out());
      S.earth.seat(E.x, E.y, E.r * 2 + 2, E.r * 2 + 2);
      S.flag.seat(m.flag - 13, m.ground(m.flag) - 26, 34, 52, fl.up && fl.t > 1.4);
      S.puck.seat(m.puck - 26, m.ground(m.puck) - 15, 66, 32, !!(p && p.rest) && !HELD[him.L.action]);
      S.prints.seat(trail || 0, m.ground(trail || 0) + 8, 34, 12, trail !== null);
      if (again && !job && !S.puck.el.hidden) { again = false; if (document.activeElement === document.body) S.puck.el.focus({ preventScroll: true }); }   // whoever plays by keyboard need not look for it again
    }

    /* the cabin leaves: its exhaust strikes the base and sprays out flat, foil and dust with it */
    C.onLift = k => {
      if (k < 0.22) return;
      shake(0.9);
      const y = C.y - 23, far = clamp(1.3 - k, 0.3, 1);
      for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, a = hash(i, seed, 31), foil = k < 0.5 && i < 2; grain(C.x + s * 14, y + 3 * a, s * (30 + 80 * a) * far, (foil ? -34 : -16) * hash(i, seed, 32), C.y + 6 * a - 1, foil ? FOIL[(seed + i) % 3] : TONE[i % 3 ? 9 : 7]); }
      kick(C.x - 24, 3, 62 * far, -1); kick(C.x + 24, 3, 62 * far, 1);
    };

    /* ------------------------------------------------------------ the visitor */
    function pointer(e) {
      if (e.type !== 'down' || e.ui || !m) return;
      if (e.y < m.edge(e.x) - 2) return;
      const x = clamp(e.x, him.o.min, him.o.max);
      if (!V6.motion) { pictured(x); return; }
      click = { x, t: 0 };
      ask(() => go(x));
    }
    function key(ev) {
      const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
      if (ev.key === 'ArrowUp') { if (!ev.repeat) act(leap, 'jump'); return true; }
      if (!d) return false;
      if (!V6.motion) { pictured(clamp(him.x + d * 24, him.o.min, him.o.max)); return true; }
      if (held !== d) ask(() => him.mode !== 'ground' || go(him.x + d * 24));      // in the air there is nothing to push against
      if (held !== d) heldFor = 0;
      held = d; heldT = ev.repeat ? 0.3 : 0.9;
      return true;
    }
    function keyup(ev) { if ((ev.key === 'ArrowRight' && held > 0) || (ev.key === 'ArrowLeft' && held < 0)) { held = 0; return true; } return false; }

    /** as it was before he came, but for the flag and his prints */
    function reset() {
      if (job && job.k === 'plant' && job.t > 1.65) fl.up = true;
      job = wish = stride = flip = click = hatch = null; held = still = 0; again = away = false; ping = glint = -1; calm = 5; fl.shake = fl.lift = 0; if (fl.up) fl.t = 9;
      pk.on = false; df.fill(-1e4); him.stop(); him.L.lookAt(null); was = V6.motion;
      C.reset(); him.land(C.x);
    }
    /** he has come as far as the flag's place, or a few steps short of it */
    function arrived() { if (!V6.motion) stand(); else if (out()) { if (fl.up) great(); else go(post(), plant); } }
    return {
      layout, frame, pointer, key, keyup,
      enter() { reset(); C.arrive(post() + (V6.motion && !fl.up ? 26 : 6), arrived); },
      leave: reset,
      rect: () => (m ? { x: C.x - 27, y: C.y - 50, w: 54, h: 50 } : null),
      _st: () => ({ him, C, job, fl, pk, marks, wish: !!wish, flip: !!flip, m })
    };
  } });
})();
