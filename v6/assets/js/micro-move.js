'use strict';
/* v6 · micro-move.js: two places of the journey through the microscope (round
   eight), where things are carried and where they are taken apart.

   LYSOSOME, seen from inside its acid bath, half a micrometer across. A worn-out
   mitochondrion outside is wrapped up, joins, is cut apart, and its pieces go out
   to be used again (`worn`, four clicks). Beside that: the enzymes at their small
   meals (`enzyme`), the proton pump (`pump`), the ways out (`out`), him (`me`).
   What has to stay true:
   - The wrapping grows round the worn-out one as ONE flat bag, open at its lips.
     Closed, it is two skins, one inside the other. The outer one opens into the
     lysosome's wall and becomes part of it; the inner one goes in, and is cut up.
   - Nothing comes in through the wall but by joining. What leaves is small, and
     each kind (amino acids, sugars, fats) has its own way out.
   - The pieces build something new outside, a protein and a bubble, not a new
     mitochondrion.
   - Each enzyme cuts one kind of thing. The lining of sugars on the inside of the
     wall is what keeps them off it.
   - The pump's head is OUTSIDE; it burns ATP there, the ring in the wall turns, and
     protons go IN.
   Not to scale: enzymes, molecules, pump and wall are drawn some 5 to 10 times too
   large beside the mitochondrion, or none of them could be seen at all.

   SKELETON, a pixel being about half a nanometer on the near track. Kinesin walks a
   bubble along a microtubule, and its step is taken apart (`kinesin`, three clicks);
   dynein goes the other way on the track behind (`dynein`); another load (`cargo`);
   a slice of the track turned to face us (`track`); the end that grows and falls
   apart (`tip`); him, riding along (`me`).
   What has to stay true:
   - 13 strands to a track, about half of them to be seen from outside; pairs along
     each strand, alpha and beta, beta toward the plus end. The plus end is at the
     right in every layout, and it is the only end that is shown.
   - Kinesin goes to the plus end, hand over hand: a foot goes 16 nm, past the other
     one, the load 8 nm. One ATP a step. One foot always holds on. Dynein goes to the
     minus end, on shorter and less even steps, sometimes a small one back.
   - Growth adds pairs at the end; falling apart, the strands curl outward like
     horns and drop off, much faster than they grew.
   Not to scale: the load is about half as large as it would be, the legs are a little
   thick; the end grows as fast as the motor walks (really about a third of that), so
   that it stays in the picture; time runs about a hundred times too slowly.

   HOW IT IS DRAWN. layout() plans each place for the frame (WIDE, TALL, LOW) and
   bakes what stands still. The lysosome's wall is a closed curve drawn anew every
   frame (wallNow), so that it can breathe and take the visitor in; stageNow() says
   where the visitor's process stands for any u, nothing of it kept between frames.
   The track is a baked tile of the lattice, sheared column by column (drawTrack).
   What a click does in place is an effect in acts(); the processes with steps go
   through A.run. Motion off: an effect stands at its `still`, until the next click. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.micro || !V6.micro.art || !V6.micro.me) return;
  const N = V6.micro, A = N.art, { HUE, PART, INK, CREAM, WHITE, TAU, ramp, noise } = A;
  const { col, bay, hash, clamp, lerp, rng, ease } = V6, P = V6.PAL, SL = P.slate, PL = P.plum, FL = P.flame, LN = P.ladder.night, LY = P.ladder.day, TP = P.topic;
  const part = (u, a, b) => clamp((u - a) / (b - a), 0, 1), S01 = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, mix2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  const LX = -0.56, LY0 = -0.62, LZ = 0.55;                                       // the light of micro-art.js
  const slow = (t, ph, a) => a * (Math.sin(t * 0.31 + ph) + 0.5 * Math.sin(t * 0.53 + ph * 2.1));

  /* ------------------------------------------------ what a click does in place
     Several can run at once, each on its own clock. def = { d: seconds, still: the u that stands while motion is off,
     start(f), at(u, f), end(f), sound: if it is not place.spot }; f.u is read by the drawing */
  function acts(api, FX) {
    const Q = { on: {}, last: null }; let was = V6.motion;
    Q.u = k => (Q.on[k] ? Q.on[k].u : -1);
    Q.begin = k => {
      const f = Q.on[k], def = FX[k];
      if (f && V6.motion && f.t < def.d * (def.hold || 0.35)) return;                // a double click is one click
      if (f) { Q.stop(k); if (!V6.motion) return; }                                 // motion off: one click shows it, the next puts it back
      const n = Q.on[k] = Q.last = { k, def, t: 0, u: 0 };
      if (def.start) def.start(n);
      api.play(def.sound || api.id + '.' + k);
      if (!V6.motion) { n.u = def.still; if (def.at) def.at(n.u, n); if (def.once) Q.stop(k); }
    };
    Q.stop = k => { const f = Q.on[k]; if (!f) return; delete Q.on[k]; if (f.def.end) f.def.end(f); };
    Q.clear = () => { for (const k in Q.on) Q.stop(k); };
    Q.think = dt => {
      if (was !== V6.motion) { was = V6.motion; Q.clear(); }
      if (!V6.motion) return;
      for (const k in Q.on) { const f = Q.on[k]; f.t += dt; f.u = Math.min(1, f.t / f.def.d); if (f.def.at) f.def.at(f.u, f); if (f.t >= f.def.d) Q.stop(k); }
    };
    return Q;
  }
  const ringed = (g, s, x, y, on) => { x = Math.round(x); y = Math.round(y); if (on) g.ring(s, x, y, CREAM); g.spr(s, x, y); };
  /** something made of many parts, drawn on a sheet of its own first, so that one line can go round all of it */
  function whole(g, sh, x0, y0, on, fn) {
    x0 = Math.round(x0); y0 = Math.round(y0); sh.buf.fill(0); sh.ox = -x0; sh.oy = -y0; fn(sh); sh.ox = sh.oy = 0;
    if (on) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.blit(sh, x0 + a, y0 + b, { col: CREAM });
    g.blit(sh, x0, y0);
  }

  /* ================================================================ lysosome */
  const L_WIDE = {
    wall: [[-0.06, 0.4], [-0.02, 0.17], [0.1, 0.045], [0.27, 0.015], [0.43, 0.025], [0.545, 0.09], [0.597, 0.23], [0.602, 0.4], [0.648, 0.55], [0.672, 0.69], [0.61, 0.79], [0.45, 0.815], [0.25, 0.81], [0.07, 0.775], [-0.04, 0.62]],
    worn: [0.812, 0.3], inside: [0.43, 0.4], enzyme: [0.225, 0.47], pump: [0.37, 0.82], pump2: [0.08, 0.78], out: [0.68, 0.625], fresh: [0.825, 0.47], me: [0.4, 0.262], under: [0.47, 0.62], safe: [[0.4, 0.262], [0.31, 0.665], [0.08, 0.52]]
  };
  const L_TALL = {
    wall: [[-0.06, 0.56], [0.0, 0.43], [0.14, 0.375], [0.36, 0.352], [0.6, 0.355], [0.84, 0.37], [0.99, 0.43], [1.05, 0.58], [1.03, 0.74], [0.93, 0.85], [0.7, 0.892], [0.45, 0.9], [0.2, 0.885], [0.03, 0.81], [-0.05, 0.69]],
    worn: [0.66, 0.232], inside: [0.56, 0.55], enzyme: [0.31, 0.71], pump: [0.6, 0.9], pump2: [0.16, 0.88], out: [0.2, 0.37], fresh: [0.2, 0.235], me: [0.79, 0.73], safe: [[0.79, 0.73], [0.16, 0.5], [0.82, 0.44], [0.5, 0.8]]
  };
  const L_LOW = {
    wall: [[-0.06, 0.2], [-0.02, -0.35], [0.13, -0.6], [0.34, -0.62], [0.52, -0.45], [0.6, -0.05], [0.605, 0.28], [0.585, 0.54], [0.47, 0.655], [0.25, 0.66], [0.05, 0.6], [-0.05, 0.42]],
    worn: [0.82, 0.22], dock: [0.6, -0.1], inside: [0.44, 0.12], enzyme: [0.26, 0.2], pump: [0.36, 0.66], pump2: null, out: [0.59, 0.53], fresh: [0.8, 0.72], me: [0.465, 0.2], safe: [[0.465, 0.2], [0.24, 0.2]]
  };
  N.place('lysosome', { up: 'cell', create(api) {
    const him = N.me({ R: 16, facing: 1 }), way = A.way(api);
    let m = null, base = null, baseKey = '', inner = null, outer = null, again = false, arrive = 9, idle = 0, spin = 0, spinV = 0, heroSeat = [0, 0, 20, 20];
    const enz = [];
    const FX = {
      enzyme: { d: 3.6, still: 0.62, start(f) { f.c = subs.map(s => s.c); }, end(f) { if (!V6.motion) subs.forEach((s, i) => { s.c = f.c[i]; }); }, at(u, f) { subs.forEach((s, i) => { if (!V6.motion) { s.c = 0.63; return; } const to = [0.66, 0.92, 1.12, 0.78][i] + (f.c[i] < 0.4 ? 0 : f.c[i] < 0.9 && i === 2 ? 0 : 1); s.c = lerp(f.c[i], to, u < 0.9 ? S01(u / 0.9) : 1) % 1; }); } },
      pump: { d: 3.4, still: 0.5 },
      out: { d: 3.6, still: 0.5 },
      me: { d: 1.5, still: 1, once: true, start() { if (V6.motion) him.act('gasp', 0.75); else flee(); }, at(u, f) { if (V6.motion && u > 0.42 && !f.went) { f.went = true; him.wobble(0.8); flee(); } } }
    };
    const Q = acts(api, FX);
    const S = {
      up: way.S, worn: api.spot('worn', { on: () => step() }), enzyme: api.spot('enzyme', { on: () => Q.begin('enzyme') }), pump: api.spot('pump', { on: () => Q.begin('pump') }),
      out: api.spot('out', { on: () => Q.begin('out') }), me: api.spot('me', { on: () => { Q.begin('me'); } })
    };
    /* wrapped up, joined, taken apart, used again: the words for each are in micro.js */
    const R = A.run([{ d: 3 }, { d: 3.2, start() { if (Math.hypot(him.x - m.in0[0], him.y - m.in0[1]) < m.rx + 14) flee(); } }, { d: 3.6 }, { d: 3.6 }], { spot: S.worn, words: api.words.spots.worn.steps, rest: Object.assign({}, api.words.spots.worn) });
    function step() { idle = 0; if (R.i === 3 && !R.on) again = true; else if (R.i < 0) again = false; const i = R.i; R.next(); if (R.i !== i || R.on) api.play('lysosome.worn', { step: R.i }); }

    /* ------------------------------------------------------------- the plan */
    const at = (u, v) => [Math.round(m.W * u), Math.round(m.top + (m.bot - m.top) * v)];
    function layout(l) {
      way.layout(l); him.fit(l);
      const { W, H, top, bot, fh, tall } = l;
      if (m && m.W === W && m.H === H && m.top === top && m.px === l.px) return;
      const low = fh < 110 && !tall, q = tall ? L_TALL : low ? L_LOW : L_WIDE, k = low ? 0.66 : tall ? clamp(Math.min(W / 196, fh / 370), 0.8, 1.2) : clamp(Math.sqrt(W * fh / 57000), 0.8, 1.3), old = m;
      m = { W, H, px: l.px, top, bot, tall, low, q, k, th: low ? 7 : k > 1.12 ? 10 : 9 };
      m.w0 = at(...q.worn); m.in0 = at(...q.inside); m.ez = at(...q.enzyme); m.nu = at(...q.fresh); const kh = m.kh = k * (low ? 1 : tall ? 1.12 : 1.15); m.rx = Math.round(46 * kh); m.ry = Math.round(32 * kh); m.gap = Math.max(5, Math.round(7.4 * kh));
      const B = m.B = A.curve(q.wall.map(p => at(p[0], p[1])), { closed: true, step: 1 });
      m.D = Object.assign({}, B, { x: new Float32Array(B.n), y: new Float32Array(B.n) });
      m.pump = near(at(...q.pump)); m.pump2 = q.pump2 ? near(at(...q.pump2)) : -1; const o = near(at(...q.out)), g = Math.round(20 * Math.max(0.8, k)); m.out = [o - g, o, o + g]; m.dock = near(q.dock ? at(...q.dock) : m.w0);      // where the worn-out one joins: clear of the ways out, for the wall opens there
      m.pumpTh = snapTh(m.pump); m.pump2Th = m.pump2 < 0 ? 0 : snapTh(m.pump2);
      bake(); bakeWorn(); makeSubs(); makeEnz();
      const p = m.me = seatFor(l); if (!old || him.busy) him.at(p[0], p[1]); else him.at(him.x / old.W * W, him.y / old.H * H);
      m.side = tall ? ['top', 'bottom'] : low ? ['left', 'right'] : ['bottom', 'top'];      // the visitor's card, while it is outside and while it is in here: never over the place where it joins
      const side = tall ? { enzyme: 'top', pump: 'top', out: 'bottom' } : { enzyme: 'right', pump: 'top', out: 'left' }; for (const key in side) S[key].side(side[key]);
    }
    /** where he arrives: at his place in the picture, or a little lower, clear of the title and its line (two rows, 108 CSS px); where a low, wide window
        has no room for that, down at the right, between the meals and the ways out. The lowest windows have no place clear of it: he keeps his own */
    function seatFor(l) {
      const p = at(...m.q.me), y = Math.ceil(m.top + 108 / l.px + him.R + 2); if (m.tall || m.low || p[1] >= y) return p;
      if (y - p[1] < 9) return [p[0], y];
      const q = at(...m.q.under), w = within(q[0], Math.max(q[1], y) + 3); return [Math.round(w[0]), Math.round(w[1]) - 3];      // 3: he bobs, and does not knock on the wall
    }
    /** the wall's nearest point, an index into m.B */
    function near(p) { const B = m.B; let b = 0, bd = 1e9; for (let i = 0; i < B.n; i++) { const d = (B.x[i] - p[0]) * (B.x[i] - p[0]) + (B.y[i] - p[1]) * (B.y[i] - p[1]); if (d < bd) { bd = d; b = i; } } return b; }
    const snapTh = i => Math.round(Math.atan2(m.B.ny[i], m.B.nx[i]) / (TAU / 32)) * TAU / 32;
    /** px outside the wall (inside: less than 0) */
    function outside(x, y) { const B = m.B, i = near([x, y]); return (x - B.x[i]) * B.nx[i] + (y - B.y[i]) * B.ny[i]; }
    /** where his drop still fits */
    function within(x, y) { const B = m.B, i = near([x, y]), d = (x - B.x[i]) * B.nx[i] + (y - B.y[i]) * B.ny[i], need = -(him.R + m.th / 2 + (m.low ? -4 : 4)); return d > need ? [x + B.nx[i] * (need - d), y + B.ny[i] * (need - d), true] : [x, y, false]; }

    function bake() {
      const { W, H, k } = m, Z = rng(21);
      inner = A.water(W, H, 'lysosome', { seed: 23, light: m.tall ? [0.35, 0.5] : [0.26, 0.28], bright: 0.26, crowd: 0, drift: [2, 1] });
      outer = A.water(W, H, 'cell', { seed: 8, light: [0.9, 0.1], bright: -0.1, crowd: 0, drift: [3, 1] });
      m.wa = new V6.Surface(W, H); m.wb = new V6.Surface(W, H); baseKey = '';
      /* 0 outside, 1 inside, 2 inside and in the shade of the wall */
      const I = m.in = new Uint8Array(W * H), B = m.B, X = [];
      for (let y = 0; y < H; y++) {
        X.length = 0; for (let i = 0; i < B.n; i++) { const j = (i + 1) % B.n, a = B.y[i], b = B.y[j]; if ((a <= y + 0.5) !== (b <= y + 0.5)) X.push(B.x[i] + (y + 0.5 - a) / (b - a) * (B.x[j] - B.x[i])); }
        X.sort((a, b) => a - b); for (let q = 0; q + 1 < X.length; q += 2) for (let x = Math.max(0, Math.round(X[q])); x < Math.min(W, X[q + 1]); x++) I[y * W + x] = 1;
      }
      const deep = 12 * k; for (let i = 0; i < B.n; i += 1) { const lit = B.nx[i] * LX + B.ny[i] * LY0; for (let q = 0; q < deep; q++) { const x = Math.round(B.x[i] - B.nx[i] * q), y = Math.round(B.y[i] - B.ny[i] * q); if (x >= 0 && y >= 0 && x < W && y < H && I[y * W + x] && (lit < 0 ? 0.5 : 1.05) * (1 - q / deep) > bay(x, y)) I[y * W + x] = 2; } }
      /* what is left from meals before: skins rolled up in one another, out of focus, and the wall's own far side */
      const s = m.still = new V6.Surface(W, H), DIM = ramp(PL[2], PL[2], PL[3], PL[3], PL[4]);
      const inn = (x, y) => { x |= 0; y |= 0; return x >= 0 && y >= 0 && x < W && y < H && I[y * W + x]; };
      const blobs = Math.round(W * H / 5200);
      for (let j = 0, tries = 0; j < blobs && tries < 200; tries++) {
        const x = Z() * W, y = Z() * H, r = (6 + 9 * Z()) * k; if (!inn(x, y)) continue; j++;
        const e = 0.65 + 0.35 * Z(), c = Z() * 3; for (let q = r; q > 1.5; q -= 3) for (let a = 0; a < TAU; a += 0.6 / q) { const w = 1 + 0.07 * Math.sin(a * 3 + c + q * 0.3), X1 = Math.round(x + Math.cos(a) * q * w), Y1 = Math.round(y + Math.sin(a) * q * e * w); if (inn(X1, Y1)) s.p(X1, Y1, DIM[Math.cos(a) * LX + Math.sin(a) * LY0 > 0.2 ? 4 : 2]); }
      }
      for (const [u, v, r0] of m.tall ? [[0.2, 0.6, 9], [0.86, 0.68, 7], [0.5, 0.42, 6], [0.56, 0.54, 17]] : m.low ? [[0.18, 0.55, 6]] : [[0.27, 0.68, 9], [0.08, 0.3, 7], [0.5, 0.71, 6], [0.44, 0.43, 17]]) {      // some of them nearer: skins that are slow to go
        const p = at(u, v), r = r0 * k, w = new V6.Surface(48, 48); w.ax = w.ay = 24; for (let q = r; q > 0.8; q -= 2.6) for (let a = 0; a < TAU; a += 0.4 / q) { const z = 1 + 0.08 * Math.sin(a * 2 + u * 9 + q * 0.2); w.p(Math.round(24 + Math.cos(a) * q * z), Math.round(24 + Math.sin(a) * q * 0.86 * z), [PL[4], TP.shared[1], PL[5]][Math.cos(a) * LX + Math.sin(a) * LY0 > 0.3 ? 2 : Math.cos(a) * LX + Math.sin(a) * LY0 > -0.4 ? 0 : 1]); }
        s.ell(p[0], p[1], Math.round(r + 1), Math.round(r * 0.88 + 1), PL[2]); s.spr(w, p[0], p[1]);
      }
      for (let j = 0; j < 5; j++) { const x = Z() * W, y = Z() * H, r = 26 + Z() * 20; const DO = ramp(LN[5], LN[5], LN[6], TP.rink[0], TP.rink[0]); const t = new V6.Surface(W, H); if (j % 2) A.tube(t, [[x - 60, y + 30], [x, y - 8], [x + 70, y - 34]], { w: 4, ramp: DO, bead: 3 }); else t.spr(A.mito({ len: Math.round(r * k), w: Math.round(13 * k), turn: Z() * 3, seed: j, ramp: DO }), x, y); for (let i = 0; i < t.buf.length; i++) if (t.buf[i] && !I[i]) s.buf[i] = t.buf[i] === INK ? col(LN[4]) : t.buf[i]; }
      const far = (list, only) => A.crowd(Object.assign({ W, H, only }, list));
      m.crowd = [far({ n: Math.round(W * H / 420), seed: 31, r: [1, 2.6], ramp: ramp(PL[2], PL[3], PL[4], PL[4]) }, (x, y) => inn(x, y) && outside(x, y) < -9), far({ n: Math.round(W * H / 1500), seed: 33, r: [1.5, 3], amp: 2, ramp: ramp(TP.shared[0], TP.shared[1], PL[4], PL[5]) }, (x, y) => inn(x, y) && outside(x, y) < -10),
        far({ n: Math.round(W * H / 420), seed: 35, r: [1, 2.6], ramp: ramp(LN[6], SL[3], SL[4], SL[4]) }, (x, y) => !inn(x, y) && outside(x, y) > 8), far({ n: Math.round(W * H / 1700), seed: 37, r: [1.5, 3], ramp: ramp(TP.music[0], TP.music[0], TP.music[1], TP.music[1]) }, (x, y) => !inn(x, y) && outside(x, y) > 9)];
      m.ribo = []; for (let j = 0; j < 400 && m.ribo.length < (m.low ? 5 : 14); j++) { const x = Z() * W, y = Z() * H; if (!inn(x, y) && outside(x, y) > 14) m.ribo.push([x, y, Z() * TAU]); }
      m.acid = []; for (let j = 0; j < 900 && m.acid.length < Math.round(W * H / 1150); j++) { const x = Z() * W, y = Z() * H; if (inn(x, y) && outside(x, y) < -11) m.acid.push([x, y, Z() * TAU, 0.5 + Z()]); }
    }
    /** the worn-out mitochondrion, and the pieces it comes apart into */
    const WORN = ramp(PL[2], P.ladder.dusk[2], P.ladder.dusk[3], P.ladder.dusk[4], P.ladder.dusk[5]);
    function bakeWorn() {
      m.tag = null;
      const k = m.kh, s = m.mito = A.mito({ len: Math.round(65 * k), w: Math.round(30 * k), turn: -0.14, bend: Math.round(3 * k), seed: 5, worn: true, ramp: WORN }), Z = rng(4), seeds = [], n = m.low ? 11 : 17;
      for (let j = 0, tries = 0; j < n && tries < 4000; tries++) { const x = Math.floor(Z() * s.W), y = Math.floor(Z() * s.H); if (s.buf[y * s.W + x] && !seeds.some(q => Math.hypot(q[0] - x, q[1] - y) < 9.4 * k)) { seeds.push([x, y]); j++; } }
      m.bits = seeds.map(q => ({ x: q[0] - s.ax, y: q[1] - s.ay, x0: 1e9, y0: 1e9, x1: -1, y1: -1, px: [] }));
      for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) { const v = s.buf[y * s.W + x]; if (!v) continue; let b = 0, bd = 1e9; seeds.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - y) + 1.6 * noise(x / 3, y / 3, 99, i + 3); if (d < bd) { bd = d; b = i; } }); const p = m.bits[b]; p.px.push(x, y, v); p.x0 = Math.min(p.x0, x); p.x1 = Math.max(p.x1, x); p.y0 = Math.min(p.y0, y); p.y1 = Math.max(p.y1, y); }
      m.bits = m.bits.filter(b => b.px.length);
      m.bits.forEach((b, i) => { const c = new V6.Surface(b.x1 - b.x0 + 1, b.y1 - b.y0 + 1); for (let j = 0; j < b.px.length; j += 3) c.buf[(b.px[j + 1] - b.y0) * c.W + b.px[j] - b.x0] = b.px[j + 2]; c.ax = Math.round((b.x0 + b.x1) / 2) - b.x0; c.ay = Math.round((b.y0 + b.y1) / 2) - b.y0; b.raw = c; b.cut = V6.outlined(c, INK); b.x = b.x0 + c.ax - s.ax; b.y = b.y0 + c.ay - s.ay; b.far = Math.hypot(b.x, b.y * 1.6); b.i = i; });
      const order = m.bits.slice().sort((a, b) => b.far - a.far); order.forEach((b, i) => { b.at = 0.06 + 0.5 * i / order.length; });
      /* what it is in the end: amino acids, sugars, fats, three to a piece */
      m.mols = []; m.bits.forEach((b, i) => { for (let j = 0; j < (m.low ? 2 : 3); j++) { const n1 = m.mols.length, kind = ['amino', 'amino', 'sugar', 'amino', 'fat'][n1 % 5], a = n1 * 2.39996, d = Math.sqrt((n1 + 0.5) / (m.bits.length * 3)); m.mols.push({ kind, i: n1 % 8, bit: b, cx: Math.cos(a) * d * m.rx * 0.95, cy: Math.sin(a) * d * m.ry * 1.15, n: n1 }); } });
      const cnt = { amino: 0, sugar: 0, fat: 0 }; for (const q of m.mols) q.o = cnt[q.kind]++; m.cnt = cnt;
    }

    /* ------------------------------------------------------------- the wall */
    const swell = (i, t) => 0.75 * Math.sin(i * 0.021 + t * 0.8) + 0.45 * Math.sin(i * 0.047 - t * 0.57);
    const SKIN = PART.lysosome, INSK = ramp(P.ladder.dusk[1], TP.shared[0], TP.shared[1]);
    /** the wall now, as a curve; J (while the two are joining) = { c: the ball's middle, h: how wide the way between them is, flat: 0 a ball .. 1 the wall again } */
    function wallNow(t, J) {
      const B = m.B, D = m.D;
      if (!J) { for (let i = 0; i < B.n; i++) { const d = swell(i, t); D.x[i] = B.x[i] + B.nx[i] * d; D.y[i] = B.y[i] + B.ny[i] * d; } return D; }
      const h = Math.round(J.h), a = m.dock - h, b = m.dock + h, pts = [], every = 9, n = 30, ph = Math.atan2(-B.ny[m.dock], -B.nx[m.dock]), dl = Math.asin(clamp(h / m.ry, 0.06, 0.97)); J.arc = [];
      for (let j = 0; j < n; j++) { const f = j / (n - 1), q = ph + dl + f * (TAU - 2 * dl), i = ((Math.round(lerp(a, b, f)) % B.n) + B.n) % B.n, e = [J.c[0] + Math.cos(q) * m.rx, J.c[1] + Math.sin(q) * m.ry], p = mix2(e, [B.x[i], B.y[i]], J.flat); pts.push(p); J.arc.push(p); }
      J.len = 0; for (let j = 1; j < n; j++) J.len += Math.hypot(J.arc[j][0] - J.arc[j - 1][0], J.arc[j][1] - J.arc[j - 1][1]);
      for (let j = 0; j <= 8; j++) { const i = ((Math.round(lerp(b, a, j / 8)) % B.n) + B.n) % B.n; J.arc.push([B.x[i] - B.nx[i] * 13 * m.k, B.y[i] - B.ny[i] * 13 * m.k]); }
      const rest = B.n - (b - a), cnt = Math.round(rest / every); for (let j = 1; j < cnt; j++) { const i = ((Math.round(b + rest * j / cnt) % B.n) + B.n) % B.n, d = swell(i, t); pts.push([B.x[i] + B.nx[i] * d, B.y[i] + B.ny[i] * d]); }
      return A.curve(pts, { closed: true, step: 1 });
    }
    function drawWall(g, t, J) {
      const C = wallNow(t, J), h = m.th / 2;
      A.sheet(g, C, { w: m.th, ramp: SKIN, tail: INSK, closed: true });
      if (J && J.mix < 1) A.sheet(g, C, { w: m.th, ramp: PALE, tail: ramp(LN[5], LN[6], SL[4]), from: J.len * J.mix / 2, to: J.len * (1 - J.mix / 2) });
      /* a lining of sugars, on the inside only: it keeps the wall from being cut up as well */
      const B = m.B, gap = 9, n = Math.floor(B.n / gap), D = J ? B : m.D;
      for (let j = 0; j < n; j++) {
        const i = j * gap; if (J && Math.abs(i - m.dock) < J.h + 6 && J.flat < 0.98) continue; if (Math.abs(i - m.pump) < 13 * m.k || Math.abs(i - m.pump2) < 13 * m.k || Math.abs(i - m.out[1]) < 24 * m.k) continue;
        const x = D.x[i], y = D.y[i]; if (x < -8 || y < -8 || x > m.W + 8 || y > m.H + 8) continue;
        const nx = -B.nx[i], ny = -B.ny[i], lean = 0.9 * Math.sin(t * 0.9 + j * 1.3), tall = 4 + 2 * hash(j, 1, 2), put = (o, a, w, c) => g.r(Math.round(x + nx * (h + o) - ny * a), Math.round(y + ny * (h + o) + nx * a), w, w, c);
        for (let o = 1; o < tall; o++) put(o, lean * o / tall, 1, col(PL[4]));
        put(tall, lean, 2, col(PL[6])); put(tall - 2, lean + 2, 2, col(PL[5])); put(tall - 2, lean - 2, 2, col(j % 3 ? PL[5] : TP.shared[2]));
      }
      return C;
    }
    /** the lysosome's water in what has just become part of it; then, up to the middle of the wall as it stands now (C), wherever the outside would still show under it */
    function flood(g, arc, C) {
      let y0 = 1e9, y1 = -1e9; for (const p of arc) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      const X = [], src = m.wa.buf, I = m.in; let n = arc.length;
      for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(m.H - 1, y1); y++) { X.length = 0; for (let i = 0; i < n; i++) { const p = arc[i], q = arc[(i + 1) % n]; if ((p[1] <= y + 0.5) !== (q[1] <= y + 0.5)) X.push(p[0] + (y + 0.5 - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); } X.sort((a, b) => a - b); for (let q = 0; q + 1 < X.length; q += 2) for (let x = Math.max(0, Math.round(X[q])); x < Math.min(m.W, X[q + 1]); x++) g.p(x, y, src[y * m.W + x]); }
      n = C.n; for (let y = Math.max(0, Math.floor(y0 - m.th)); y <= Math.min(m.H - 1, y1 + m.th); y++) { X.length = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = C.y[i], b = C.y[j]; if ((a <= y + 0.5) !== (b <= y + 0.5)) X.push(C.x[i] + (y + 0.5 - a) / (b - a) * (C.x[j] - C.x[i])); } X.sort((a, b) => a - b); for (let q = 0; q + 1 < X.length; q += 2) for (let x = Math.max(0, Math.round(X[q])); x < Math.min(m.W, X[q + 1]); x++) if (!I[y * m.W + x]) g.p(x, y, src[y * m.W + x]); }
    }

    /* -------------------------------------------------- what stands in the wall */
    /** the proton pump: a ring in the wall that turns, an axle, a head outside that burns ATP. th: the way out */
    const PUMP = (th, f) => A.memo(['mlp', Math.round(th * 100), f, m.k].join(), () => {
      const k = m.k, c = Math.cos(th), s = Math.sin(th), P0 = (a, o, r, z) => [(c * o - s * a) * k, (s * o + c * a) * k, r * k, (z || 0) * k], sf = new V6.Surface(Math.round(96 * k), Math.round(96 * k)); sf.ax = sf.ay = sf.W >> 1;
      const put = (parts, R) => sf.spr(A.blob({ parts, ramp: R, lump: 0, dith: 0, join: 0.5 }), sf.ax, sf.ay), I = HUE.ice.slice(1), D5 = HUE.day.slice(1);
      put([P0(-11, 12, 1.7), P0(-11.5, 17, 1.7), P0(-11, 22, 1.7), P0(-9, 27, 1.8)], HUE.teal.slice(0, 5));                       // the struts that hold the head still
      put([P0(12.5, -3, 3.6), P0(13, 3, 3.8), P0(12, 9, 2.8), P0(12, 14, 1.8), P0(11.6, 20, 1.8), P0(9, 27, 1.9)], HUE.teal.slice(1));
      put([P0(0, 9, 3), P0(0, 13, 2.8), P0(f % 2 ? 0.8 : -0.8, 16, 2.6)], HUE.bone.slice(1));                                     // the axle
      for (let i = -3; i <= 3; i++) { const a = (i + f / 6) * 0.52, z = Math.cos(a); if (Math.abs(a) > 1.5) continue; put([P0(Math.sin(a) * 9, -5.6, 2.5, z * 3), P0(Math.sin(a) * 9, -1.6, 2.4, z * 3), P0(Math.sin(a) * 9, 2.4, 2.4, z * 3), P0(Math.sin(a) * 9, 6, 2.4, z * 3)], (((i + 9) % 3) === 0) ? HUE.ice.slice(2).concat(HUE.ice[5]) : I); }
      const hot = f >> 1; [[-7.4, 0], [7.4, 2], [0, 1]].forEach(([a, i]) => put([P0(a, 21, 5.2, a ? 0 : 3), P0(a * 0.86, 26, 4.4, a ? 0 : 3)], i === hot ? ramp(LY[1], LY[2], LY[3], LY[4], LY[5]) : i === 1 ? I : D5));
      return sf;
    });
    /** a way out through the wall, for one kind of piece: open to the inside, or to the outside */
    const GATE = (th, j, st) => A.memo(['mlg', Math.round(th * 100), j, st, m.k].join(), () => {
      const k = Math.max(0.8, m.k), c = Math.cos(th), s = Math.sin(th), P0 = (a, o, r) => [(c * o - s * a) * k, (s * o + c * a) * k, r * k], i = st ? 0.2 : 2.2, o = st ? 2.2 : 0.2;
      return A.blob({ parts: [P0(-3 - i, -6, 2.6), P0(-4.4 - i / 2, -2, 3), P0(-4.4 - o / 2, 2, 3), P0(-3 - o, 6, 2.6), P0(3 + i, -6, 2.6), P0(4.4 + i / 2, -2, 3), P0(4.4 + o / 2, 2, 3), P0(3 + o, 6, 2.6)], ramp: [HUE.teal, HUE.violet, HUE.day][j].slice(1), lump: 0, dith: 0, join: 0.8 });
    });
    const GKIND = ['amino', 'sugar', 'fat'], MO = (kind, i) => A.memo('mlm' + kind + i, () => A.outline(A.molecule(kind, 1, i)));
    /** [x, y] o px out from the wall's middle line at i */
    const by = (i, o, a) => { const B = m.B; i = ((Math.round(i) % B.n) + B.n) % B.n; return [m.D.x[i] + B.nx[i] * o - B.ny[i] * (a || 0), m.D.y[i] + B.ny[i] * o + B.nx[i] * (a || 0)]; };
    function drawPump(g, i, th, t, sp, on) {
      const p = by(i, 0); ringed(g, PUMP(th, Math.floor(((sp * 6) % 6 + 6) % 6)), p[0], p[1], on);
    }
    /** protons in, one after another; ATP to the head, what is left of it away */
    function pumping(g, t) {
      const u = Q.u('pump'), k = m.k, i = m.pump, B = m.B, N1 = 10;
      const ion = (v, j) => { const a = 8 + 3 * hash(j, 1, 7), s = v < 0.4 ? by(i, lerp(30, 4, S01(v / 0.4)) * k, lerp(24, 5, S01(v / 0.4)) * k) : v < 0.6 ? by(i, lerp(4, -8, (v - 0.4) / 0.2) * k, lerp(5, 2, (v - 0.4) / 0.2) * k) : by(i, -8 * k - S01((v - 0.6) / 0.4) * (12 + 20 * hash(j, 2, 7)) * k, (2 + S01((v - 0.6) / 0.4) * (hash(j, 3, 7) - 0.5) * 50) * k); A.mol(g, 'proton', s[0], s[1], 1); return a; };
      if (u >= 0) { for (let j = 0; j < N1; j++) { const v = part(u, 0.05 + j * 0.055, 0.05 + j * 0.055 + 0.36); if (v > 0 && v < 1) ion(v, j); } }
      else if (V6.motion) { const v = (t / 3.2) % 1; ion(v, Math.floor(t / 3.2)); }
      const fuel = (v, j) => {                                                      // v 0..1: it comes, sits, is split, and leaves
        const seat = by(i, 23 * k, (j - 1) * 7.4 * k), from = by(i, 34 * k, (j - 1) * 30 * k + 20 * k), a = v < 0.4 ? mix2(from, seat, S01(v / 0.4)) : seat;
        if (v < 0.55) g.spr(MO('atp', 0), Math.round(a[0]), Math.round(a[1])); else { const w = S01((v - 0.55) / 0.45), e = by(i, 38 * k, (j - 1) * 26 * k - 24 * k), f = by(i, 42 * k, (j - 1) * 20 * k + 10 * k), q = mix2(seat, e, w), r = mix2(seat, f, w); g.spr(MO('adp', 0), Math.round(q[0]), Math.round(q[1])); g.spr(MO('phosphate', 0), Math.round(r[0]), Math.round(r[1])); }
      };
      if (u >= 0) for (let j = 0; j < 3; j++) { const v = part(u, 0.02 + j * 0.2, 0.02 + j * 0.2 + 0.5); if (v > 0 && v < 1) fuel(v, j); }
      else if (V6.motion) { const v = (t / 11) % 1; if (v < 0.36) fuel(v / 0.36, Math.floor(t / 11) % 3); }
      else fuel(0.45, 1);
    }

    /* ----------------------------------------------- small meals, and who cuts them
       four things, each with the enzyme that cuts that and nothing else: a protein, a piece of RNA, sugars in branches, fats */
    const subs = [];
    function makeSubs() { const k = Math.max(0.8, m.k), old = subs.map(s => s.c); subs.length = 0; const P4 = m.low ? [[-17, -9], [17, -10], [-15, 12], [16, 11]] : [[-25, -20], [25, -23], [-24, 22], [26, 18]]; P4.forEach((p, i) => subs.push({ i, x: m.ez[0] + p[0] * k, y: m.ez[1] + p[1] * k, c: old[i] !== undefined ? old[i] : [0.22, 0.34, 0.5, 0.23][i] })); }
    /** the pieces of meal i, whole: [x, y, sprite] round its middle; the cuts fall between the groups g */
    const LIPID = (up, big) => A.memo('mlf' + up + big, () => { const n = big ? 5 : 3, q = new V6.Surface(3, n + 3), y0 = up ? 0 : n; q.r(0, y0, 3, 3, HUE.bone[4]); q.hl(0, y0, 2, HUE.bone[5]); q.p(2, y0 + 2, HUE.bone[3]); q.vl(0, up ? 3 : 0, n, HUE.bone[2]); q.vl(2, up ? 3 : 0, n, HUE.bone[1]); q.ax = 1; q.ay = up ? 1 : n + 1; return A.outline(q); });
    const RNA = (j, big) => A.memo('mlr' + j + big, () => { const n = big ? 5 : 4, q = new V6.Surface(3, n + 2); q.r(0, 0, 3, 2, TP.shared[2]); q.hl(0, 0, 3, TP.shared[3]); q.r(1, 2, 2, n, A.LETTER['AUGC'[j % 4]][1]); q.vl(1, 2, n, A.LETTER['AUGC'[j % 4]][2]); q.ax = 1; q.ay = 2; return A.outline(q); });
    const BIG = (kind, i) => (kind === 'fat' ? LIPID(1, false) : m.low ? MO(kind, i) : A.molecule(kind, 2, i));
    const MEAL = [
      () => { const r = [], n = m.low ? 9 : 10; for (let j = 0; j < n; j++) r.push([(j - (n - 1) / 2) * 3.9, 6.5 * Math.sin(j * 1.02), BIG('amino', j * 3 % 8), Math.floor(j / 2.6), MO('amino', j * 3 % 8)]); return r; },
      () => { const r = []; for (let j = 0; j < 8; j++) r.push([(j - 3.5) * 4.3, 3 * Math.sin(j * 0.8 + 1) - 2, RNA(j, !m.low), Math.floor(j / 2), RNA(j, false)]); return r; },
      () => [[0, 14, 0], [0, 7, 0], [0, 0, 1], [-6, -4.5, 2], [6, -4.5, 3], [-12, -9, 2], [12, -9, 3], [-5, -12, 2], [5, -12, 3]].map(q => [q[0], q[1], BIG('sugar', 0), q[2], MO('sugar', 0)]),
      () => { const r = []; for (let j = 0; j < 12; j++) r.push([((j >> 1) - 2.5) * 4.2, j & 1 ? 6 : -6, LIPID(j & 1 ? 0 : 1, !m.low), Math.floor((j >> 1) / 1.6), MO('fat', 0)]); return r; }
    ];
    /** its life, c: it comes off what is lying in the middle, piece after piece (0 to .2), is cut (.25 to .6) in three places, and the pieces go off to the way out (.66 to 1) */
    function drawSub(g, s, t) {
      const k = m.low ? 0.75 : 1, c = s.c, P1 = A.memo('mls' + s.i + m.low, MEAL[s.i]), x = s.x + slow(t, s.i, 1.4), y = s.y + slow(t, s.i + 2, 1.4), G = [3, 3, 3, 3][s.i];
      P1.forEach((q, j) => {
        const gr = q[3], a = (gr - G / 2) * 0.9 + (s.i > 1 ? gr * 1.7 : 0) + 0.3, e = S01(part(c, 0.27 + gr * 0.08, 0.5 + gr * 0.08)), dx = s.i === 2 ? Math.cos(a) * 6 * e : (gr - G / 2) * 4 * e, dy = Math.sin(a * 2 + s.i) * 5 * e;
        let X = x + q[0] * k + dx, Y = y + q[1] * k + dy + (V6.motion ? 0.8 * Math.sin(t * 1.3 + j * 0.8) : 0);
        const w = part(c, 0.66 + 0.012 * (j % 7), 0.9 + 0.012 * (j % 7)); if (w >= 1) return;
        if (w > 0) { const o = by(m.out[s.i === 2 ? 1 : s.i === 3 ? 2 : 0], -14 * m.k), h = S01(w); X = lerp(X, o[0], h) + Math.sin(h * 3.1 + j) * 5 * (1 - h); Y = lerp(Y, o[1], h) + Math.sin(h * 3.1 + j * 2) * 9 * Math.sin(h * Math.PI); }
        const f = part(c, 0.09 * j / P1.length, 0.11 + 0.09 * j / P1.length); if (f <= 0) return;
        if (f < 1) { const h = S01(f); X = lerp(m.in0[0] + 4 * Math.sin(j), X, h); Y = lerp(m.in0[1] + 3 * Math.cos(j * 2), Y, h) - Math.sin(h * Math.PI) * 6; }
        g.spr(w > 0.12 || f < 0.25 ? q[4] : q[2], Math.round(X), Math.round(Y));
      });
    }
    /* the enzymes: six kinds, each a body of its own shape with a mouth in its forward side. body(u, v) and mouth(u, v, o): px outside them
       (less than 0: in it); u forward, v across, o how far the mouth is open, 0..1 */
    const seg2 = (u, v, a, b, r) => { const x = Math.max(0, Math.abs(u - a) - b); return Math.hypot(x, v) - r; }, wedge = (u, v, tip, w) => Math.abs(v) - Math.max(-1, (u - tip) * w);
    const FORM = [
      { body: (u, v) => Math.min(Math.hypot(u, v) - 7.4, Math.hypot(u + 6.5, v + 2.5) - 4), mouth: (u, v, o) => wedge(u, v, -1.5, 0.2 + 0.62 * o) },
      { body: (u, v) => Math.hypot(u / 0.72, v / 1.25) * 0.86 - 6.6, mouth: (u, v, o) => Math.max(Math.abs(v) - 0.8 - 1.7 * o, -u - 2.5) },
      { body: (u, v) => Math.abs(Math.hypot(u, v) - 6) - 2.7, mouth: (u, v, o) => wedge(u, v, 0, 0.25 + 0.75 * o) },
      { body: (u, v) => Math.min(Math.hypot(u + 3.5, v) - 4.6, seg2(v, u - 3.2 + 0.05 * v * v, 0, 5, 2.9)), mouth: (u, v, o) => Math.hypot(u - 6.8, v) - 2.2 - 2.4 * o },
      { body: (u, v) => Math.min(Math.hypot(Math.max(0, Math.abs(u) - 3.4), Math.max(0, Math.abs(v) - 4.2)) - 3, Math.hypot(u + 7.4, v) - 2.6), mouth: (u, v, o) => Math.max(Math.abs(v) - 0.8 - 1.9 * o, -u - 1.5) },
      { body: (u, v) => Math.min(Math.hypot(u - 1.6, v - 4.6) - 4, Math.hypot(u + 0.6, v + 3.8) - 5.2), mouth: (u, v, o) => wedge(u, v - 1.4, -1, 0.15 + 0.6 * o) }
    ];
    const FCOL = [HUE.green.slice(1), HUE.teal.slice(1), HUE.green.slice(1), HUE.teal.slice(1), HUE.green.slice(1), HUE.teal.slice(1)];
    const ENZ = (kind, dir, jaw) => A.memo(['mle', kind, dir, jaw, m.low].join(), () => {
      const k = m.low ? 0.72 : 1.05, a = dir * TAU / 16, c = Math.cos(a), s = Math.sin(a), n = Math.ceil(12 * k) + 1, F = FORM[kind], o = jaw / 2, R5 = FCOL[kind], near = (x, y) => { const X = (x - n) / k, Y = (y - n) / k; return [X * c + Y * s, -X * s + Y * c]; };
      return A.form(n * 2 + 1, n * 2 + 1, (x, y) => { const [u, v] = near(x, y), d = Math.max(F.body(u, v), -F.mouth(u, v, o)); return d > 0 ? -1 : Math.sqrt(Math.max(0, 30 - (5.4 + Math.max(d, -5.4)) * (5.4 + Math.max(d, -5.4)))) + 0.4; }, { ramp: R5, dith: 0, k: 0.62, lo: 0.34, pick(x, y, lv) { const [u, v] = near(x, y); return F.mouth(u, v, o) < 1.4 && u > -5 ? R5[Math.max(0, lv - 2)] : undefined; } });
    });
    function makeEnz() {
      const k = Math.max(0.8, m.k), H = m.low ? [[0, 0], [1, 1], [2, 2], [3, 3]] : [[0, 0], [1, 1], [3, 2], [5, 3], [2, -1], [4, -1], [0, -1], [3, -1]]; enz.length = 0;
      const free = m.tall ? [[0.86, 0.6], [0.66, 0.46], [0.72, 0.82], [0.42, 0.44]] : [[0.4, 0.62], [0.52, 0.25], [0.46, 0.46], [0.24, 0.15]]; let f = 0;
      H.forEach(([kind, sub], i) => { const h = sub >= 0 ? [subs[sub].x, subs[sub].y] : at(...free[f++]); enz.push({ i, kind, sub, hx: h[0], hy: h[1], x: h[0] + (sub >= 0 ? 0 : 0), y: h[1] - (sub >= 0 ? 13 * k : 0), vx: 0, vy: 0, dir: 4, jaw: 1, a: 1.6 }); });
    }
    /** where enzyme e wants to be, what it faces, and how fast it cuts (0: it waits) */
    function wants(e, t, st) {
      const k = m.k;
      if (Q.on.me && Q.on.me.u < 0.45 && (e.i === chaser[0] || e.i === chaser[1])) { const a = Math.atan2(e.y - him.y, e.x - him.x); return [him.x + Math.cos(a) * (him.R + 7), him.y + Math.sin(a) * (him.R + 7), him.x, him.y, 9, 60]; }
      if (st.cut >= 0 && st.cut < 1 && (m.low || e.i !== 0)) { const n = enz.length, a = e.i / n * TAU + t * 0.5, sh = 1 - 0.45 * st.cut; return [st.x + Math.cos(a) * (m.rx * sh + 1), st.y + Math.sin(a) * (m.ry * sh + 3), st.x, st.y, 7, 26]; }
      if (e.sub >= 0) {
        const s = subs[e.sub], c = s.c, busy = c > 0.22 && c < 0.62, g = clamp(Math.floor((c - 0.25) / 0.12), 0, 2), side = e.sub < 2 ? -1 : 1, x = s.x + slow(t, s.i, 1.4), y = s.y + slow(t, s.i + 2, 1.4);
        if (busy) return e.sub === 2 ? [x + (g - 1) * (m.low ? 12 : 17), y - 4 + (g === 1 ? 14 : 2), x, y - 5, 5, 20] : [x + (g - 1) * 10, y + side * (m.low ? 9 : 14), x + (g - 1) * 10, y, 5, 20];
        return [x + slow(t * 1.6, e.i, 6), y + side * 19 * Math.max(0.8, k) + slow(t * 1.4, e.i + 3, 3), x, y, 0, 6];
      }
      return [e.hx + slow(t * 1.5, e.i * 1.9, 9 * k), e.hy + slow(t * 1.3, e.i * 2.7 + 1, 7 * k), e.hx + slow(t * 0.9, e.i, 40), e.hy + slow(t, e.i + 5, 30), 0, 5];
    }
    let chaser = [0, 1];
    /** as long as its inner skin is whole, no enzyme gets at the visitor */
    function keepOff(e, st) { const a = m.rx + 5, b = m.ry + 5, x = (e.x - st.x) / a, y = (e.y - st.y) / b, d = Math.hypot(x, y) || 1; if (d < 1) { e.x = st.x + x / d * a; e.y = st.y + y / d * b; } }
    function thinkEnz(dt, t, st) {
      for (const e of enz) {
        const w = wants(e, t, st); if (!V6.motion) { e.x = w[0]; e.y = w[1]; if (st.inn && st.cut < 0) keepOff(e, st); e.a = Math.atan2(w[3] - e.y, w[2] - e.x); e.jaw = 2; }
        else if (dt > 0) {
          const sp = w[5]; e.vx += ((w[0] - e.x) * sp - e.vx * Math.sqrt(sp) * 1.7) * dt; e.vy += ((w[1] - e.y) * sp - e.vy * Math.sqrt(sp) * 1.7) * dt; e.x += e.vx * dt; e.y += e.vy * dt;
          let d = Math.atan2(w[3] - e.y, w[2] - e.x) - e.a; d = Math.atan2(Math.sin(d), Math.cos(d)); e.a += d * (1 - Math.exp(-5 * dt));
          /* his drop keeps them off */
          const dx = e.x - him.x, dy = e.y - him.y, q = Math.hypot(dx, dy) || 1, need = him.R + 6; if (q < need) { e.x = him.x + dx / q * need; e.y = him.y + dy / q * need; if (w[4] === 9 && Q.on.me && !Q.on.me.hit) { Q.on.me.hit = true; him.wobble(0.9); } }
          if (st.inn && st.cut < 0) keepOff(e, st);
          const bite = w[4] ? (t * w[4] / 2 + e.i * 0.37) % 1 : (t * 0.16 + e.i * 0.21) % 1; e.jaw = w[4] ? (bite < 0.45 ? 2 : bite < 0.6 ? 1 : 0) : bite < 0.05 ? 0 : bite < 0.1 ? 1 : 2;
        }
        const B = m.B, i = near([e.x, e.y]), d = (e.x - B.x[i]) * B.nx[i] + (e.y - B.y[i]) * B.ny[i] + m.th / 2 + (m.low ? 7 : 10); if (d > 0 && !(st.J && e.x > B.x[m.dock] - m.rx)) { e.x -= B.nx[i] * d; e.y -= B.ny[i] * d; }
        e.dir = ((Math.round(e.a / (TAU / 16)) % 16) + 16) % 16;
      }
    }

    /* --------------------------------------------------- the worn-out one
       where the visitor's process stands: where it is, how far it is wrapped (wrap), joined (J), cut (cut), carried off (out) */
    function stageNow(t) {
      const i = R.i, u = R.on ? R.u : 1, s = { x: m.w0[0] + slow(t, 1, 1.6), y: m.w0[1] + slow(t, 3, 1.4), wrap: 0, body: 1, J: null, cut: -1, out: -1, inn: false, old: 0 }, B = m.B, d = m.dock, nx = B.nx[d], ny = B.ny[d], rad = 1 / Math.sqrt(nx * nx / (m.rx * m.rx) + ny * ny / (m.ry * m.ry));
      const come = i < 0 ? part(arrive, 0, 1.8) : i === 0 && again ? part(u, 0, 0.36) : 1;
      if (come < 1) { const e = 1 - ease.outCubic(come); s.x += e * (m.tall ? 40 : 110) * m.k; s.y -= e * (m.tall ? 130 : 20) * m.k; s.old = 1 - come; }
      if (i === 0) s.wrap = S01(part(u, again ? 0.36 : 0.08, 0.94));
      if (i === 1) {
        s.wrap = 1; const c = [B.x[d] + nx * (rad - 1), B.y[d] + ny * (rad - 1)], a = S01(part(u, 0, 0.3)), p = mix2([s.x, s.y], c, a), op = S01(part(u, 0.32, 0.56)), fl = S01(part(u, 0.58, 0.95)), go = S01(part(u, 0.47, 0.95));
        s.x = p[0]; s.y = p[1];
        if (u > 0.32) { s.J = fl < 1 ? { c, h: 3 + op * (m.ry * 0.94 - 3), flat: fl, mix: S01(part(u, 0.36, 0.7)) } : null; const q = mix2(c, m.in0, go); s.x = q[0]; s.y = q[1]; s.inn = true; }
      }
      if (i >= 2) { s.x = m.in0[0] + slow(t, 1, 1.6); s.y = m.in0[1] + slow(t, 3, 1.4); s.inn = true; s.wrap = 1; }
      if (i === 2) s.cut = u; if (i === 3) { s.cut = 1; s.out = u; }
      if (i === 1 && u >= 1) { s.x = m.in0[0] + slow(t, 1, 1.6); s.y = m.in0[1] + slow(t, 3, 1.4); }
      return s;
    }
    const ring = (x, y, rx, ry, a0, a1, n) => { const r = []; for (let j = 0; j <= n; j++) { const a = lerp(a0, a1, j / n); r.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]); } return r; };
    const PALE = HUE.ice.slice(1), PTAIL = ramp(LN[6], LN[6], SL[3]);
    /** the two skins: one flat bag that grows round it from below, until its lips meet: then it is two, one inside the other */
    function skins(g, s, on) {
      const { rx, ry, gap } = m, w = m.low ? 4 : 5, o = { w, ramp: PALE, tail: PTAIL, closed: true, fill: LN[6] }, pt = (a, r) => [s.x + Math.cos(a) * (rx - r), s.y + Math.sin(a) * (ry - r)];
      if (s.wrap >= 1) { const e = 4 - (s.inn ? gap : 0); if (on) A.tube(g, ring(s.x, s.y, rx + e, ry + e, 0, TAU, 40), { w: 1, ramp: [CREAM, CREAM, CREAM] }); if (!s.inn) A.sheet(g, ring(s.x, s.y, rx, ry, 0, TAU * 27 / 28, 27), o); if (s.cut < 0) A.sheet(g, ring(s.x, s.y, rx - gap, ry - gap, 0, TAU * 27 / 28, 27), o); return; }
      if (s.wrap <= 0.01) return;
      const mid = 2.1, half = Math.max(0.16, s.wrap * Math.PI), a0 = mid - half, a1 = mid + half, n = Math.max(4, Math.round(half * 9)), pts = [], lip = 0.055;
      for (let j = 0; j <= n; j++) pts.push(pt(lerp(a0, a1, j / n), 0)); pts.push(pt(a1 + lip, gap / 2)); for (let j = n; j >= 0; j--) pts.push(pt(lerp(a0, a1, j / n), gap)); pts.push(pt(a0 - lip, gap / 2));
      A.sheet(g, pts, o);
      if (s.wrap < 0.93) for (const [a, sd] of [[a1, 1], [a0, -1]]) for (let j = 0; j < 2; j++) { const v = (V6.t * 0.9 + j * 0.5) % 1, q = pt(a + sd * (0.5 - 0.42 * v), gap / 2 - (1 - v) * 14); g.spr(A.vesicle(2, { ramp: PALE, load: null }), Math.round(q[0]), Math.round(q[1])); }      // small bubbles bring it more skin
    }
    /** the marks on it: this one goes */
    function tags(g, s, t) {
      if (!m.tag) {
        const q = m.mito; m.tag = [];
        for (let j = 0; j < 8; j++) { const a = j / 8 * TAU + 0.35, c = Math.cos(a), n = Math.sin(a); let r = 4; while (r < 90 && A.inside(q, 0, 0, c * r, n * r)) r++; m.tag.push([c * r, n * r, c * 0.35, n < 0 ? -1 : 1]); }
      }
      if (s.wrap > 0.4) return;
      m.tag.forEach((q, j) => { const lit = Math.floor(t * 2.6) % 8 === j; for (let i = 0; i < 3; i++) g.spr(A.memo('mlt' + (lit ? 1 : 0), () => V6.sprite(['ab', 'bc'], lit ? { a: WHITE, b: WHITE, c: TP.research[3] } : { a: TP.research[3], b: TP.research[2], c: TP.research[1] }, { outline: INK })), Math.round(s.x + q[0] + q[2] * i * 3 + 0.7 * Math.sin(t * 1.4 + j + i * 0.5)) - 1, Math.round(s.y + q[1] + q[3] * i * 3) - 1); });
    }
    function drawWorn(g, s, t, on) {
      if (s.cut >= 0) return;
      const x = Math.round(s.x), y = Math.round(s.y);
      if (s.wrap >= 1 || s.wrap > 0.02) { const px = m.fillPts = ring(s.x, s.y, m.rx - (s.inn ? m.gap : 0), m.ry - (s.inn ? m.gap : 0), 0, TAU, 32); if (s.wrap >= 1) shade(g, px); }
      ringed(g, m.mito, x, y, on && s.wrap < 1); if (s.wrap < 0.5 && !s.inn) tags(g, s, t);
      skins(g, s, on);
    }
    /** what is inside the closed skins is cytosol still, a little darker */
    function shade(g, arc) { const X = [], n = arc.length; let y0 = 1e9, y1 = -1e9; for (const p of arc) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } const a = col(LN[4]), b = col(LN[5]); for (let y = Math.floor(y0); y <= y1; y++) { X.length = 0; for (let i = 0; i < n; i++) { const p = arc[i], q = arc[(i + 1) % n]; if ((p[1] <= y + 0.5) !== (q[1] <= y + 0.5)) X.push(p[0] + (y + 0.5 - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); } if (X.length > 1) for (let x = Math.round(Math.min(X[0], X[1])); x < Math.max(X[0], X[1]); x++) g.p(x, y, bay(x, y) < 0.4 ? b : a); } }
    /** cut up: first the inner skin, then piece by piece the rest */
    function coming(g, s, t) {
      const c = s.cut; if (c < 0) return;
      const sk = part(c, 0.02, 0.36);
      if (sk < 1) { const n = 9; for (let j = 0; j < n; j++) { const a = j / n * TAU + 0.3, l = TAU / n * 0.5 * (1 - S01(part(sk, 0.05 + 0.05 * (j % 4), 0.7 + 0.07 * (j % 4)))); if (l < 0.05) continue; const d = sk * 9 * (0.6 + hash(j, 1, 3)); A.sheet(g, ring(s.x, s.y, m.rx - m.gap + d, m.ry - m.gap + d, a - l, a + l, 6), { w: m.low ? 4 : 5, ramp: PALE, tail: PTAIL, fill: LN[6] }); } }
      const k = m.k;
      for (const b of m.bits) {
        const v = part(c, 0.16 + b.at * 0.95, 0.16 + b.at * 0.95 + 0.26); if (v >= 1) continue;
        const e = ease.outQuad(v), dl = Math.hypot(b.x, b.y) || 1; ringed(g, v > 0 ? b.cut : b.raw, Math.round(s.x + b.x + b.x / dl * e * 13 * k), Math.round(s.y + b.y + b.y / dl * e * 11 * k + (v > 0 ? Math.sin(t * 5 + b.i) * 0.7 : 0)), S.worn.on && v > 0);
      }
    }
    /** the small pieces: in a cloud where it was, then out through the wall, and into something new */
    function pieces(g, s, t) {
      if (s.cut < 0 && !(s.old > 0)) return;
      const k = m.k, gone = s.old > 0 ? 1 - s.old : 0, u = s.old > 0 ? 1 : s.out; if (s.old > 0 && !(R.i === 0 && again) && !(R.i < 0 && again)) return;
      const nu = [m.nu[0] + gone * (m.tall ? -90 : 30), m.nu[1] + gone * (m.tall ? 14 : 130)], w = u >= 0 ? S01(part(u, 0.86, 1)) : 0;
      for (const q of m.mols) {
        const b0 = 0.16 + q.bit.at * 0.95 + 0.2, v = s.old > 0 ? 1 : S01(part(s.cut, b0, b0 + 0.2)); if (v <= 0) continue;
        const dl = Math.hypot(q.bit.x, q.bit.y) || 1, home = [s.x + q.bit.x + q.bit.x / dl * 12 * k, s.y + q.bit.y + q.bit.y / dl * 10 * k], cl = [s.x + q.cx + slow(t * 1.6, q.n, 1.6), s.y + q.cy + slow(t * 1.4, q.n + 2, 1.6)];
        let p = mix2(home, cl, v);
        if (u >= 0) {
          const d0 = 0.02 + 0.5 * ((q.n * 7) % m.mols.length) / m.mols.length, z = part(u, d0, d0 + 0.36), j = GKIND.indexOf(q.kind), gi = by(m.out[j], -11 * k), go = by(m.out[j], 12 * k), to = dest(q, nu, t);
          if (z > 0) p = z < 0.45 ? mix2(p, gi, S01(z / 0.45)) : z < 0.62 ? mix2(gi, go, (z - 0.45) / 0.17) : mix2(go, to, S01((z - 0.62) / 0.38));
          if (z >= 1 && w >= 0.5 && q.kind !== 'sugar') continue;
        }
        g.spr(MO(q.kind, q.kind === 'amino' ? q.i : 0), Math.round(p[0]), Math.round(p[1]));
      }
      if (w >= 0.5) {
        const a = made(0, nu, t), b = made(2, nu, t); const on = S.worn.on && u >= 0; ringed(g, A.protein(m.low ? 6 : 11, 3, HUE.violet.slice(1)), a[0], a[1] + (m.low ? 6 : 12), on); ringed(g, A.vesicle(m.low ? 6 : 11, { ramp: PART.vesicle, load: null }), b[0], b[1], on);
        if (w < 1) for (const p of [[a[0], a[1] + (m.low ? 6 : 12)], b]) for (let q = 0; q < 8; q++) { const e = q / 8 * TAU, r = (12 + w * 9) * k; g.r(Math.round(p[0] + Math.cos(e) * r), Math.round(p[1] + Math.sin(e) * r), 2, 2, WHITE); }
      }
      if (u >= 0) { const a = made(0, nu, t), c = 1 - S01(part(u, 0.05, 0.4)), sz = m.low ? 12 : 20; g.spr(A.ribosome(sz), Math.round(a[0] + c * m.W * 0.4), Math.round(a[1] - sz * 0.45 - c * 12)); }      // a ribosome, to string the amino acids together
    }
    const made = (j, nu, t) => [Math.round(nu[0] + [-20, 6, 22][j] * m.k + slow(t, j + 1, 1.4)), Math.round(nu[1] + [-6, 24, -12][j] * m.k + slow(t, j + 4, 1.4))];
    function dest(q, nu, t) {
      const n = m.cnt[q.kind], j = GKIND.indexOf(q.kind), c = made(j, nu, t), f = q.o / n;
      if (q.kind === 'amino') { return [c[0] + 9 * m.k * Math.sin(f * 11) * (0.5 + f * 0.5), c[1] + (2 + f * 25) * m.k]; }
      if (q.kind === 'fat') { const a = f * TAU; return [c[0] + Math.cos(a) * 10 * m.k, c[1] + Math.sin(a) * 10 * m.k]; }
      const a = q.o * 2.4, r = Math.sqrt(q.o + 0.3) * 3.6; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
    }

    /* ------------------------------------------------------- the ways out */
    /** a small heap waits on the inside; a click lets it through, one by one, each kind by its own way */
    function leaving(g, t) {
      const u = Q.u('out'), n = m.low ? 9 : 15, k = m.k;
      for (let j = 0; j < 3; j++) { const i = m.out[j], b = by(i, 0), th = Math.round(Math.atan2(m.B.ny[i], m.B.nx[i]) / (TAU / 32)) * TAU / 32, busy = u >= 0 ? Math.floor(u * 22 + j) & 1 : R.is(3) && R.on ? Math.floor(R.u * 26 + j) & 1 : Math.floor(t * 0.35 + j / 3) & 1; for (let o = -5; o <= 5; o += 0.5) for (let a = -2; a <= 2; a += 0.5) { const q = by(i, o * k, a * k); g.p(Math.round(q[0]), Math.round(q[1]), PL[1]); } ringed(g, GATE(th, j, busy), b[0], b[1], S.out.on); }
      const item = (j, v) => {
        const w = j % 3, i = m.out[w], row = Math.floor(j / 3), h0 = by(i, -(13 + row * 5.5) * k, (hash(j, 1, 4) - 0.5) * 9 * k), h = [h0[0] + slow(t * 1.4, j, 1.1), h0[1] + slow(t * 1.2, j + 3, 1.1)]; let p = h;
        if (v > 0) { const a = by(i, -10 * k), b = by(i, 11 * k), e = by(i, (30 + 26 * hash(j, 2, 4)) * k, (hash(j, 3, 4) - 0.5) * 60 * k); p = v < 0.3 ? mix2(h, a, S01(v / 0.3)) : v < 0.45 ? mix2(a, b, (v - 0.3) / 0.15) : mix2(b, e, ease.outQuad((v - 0.45) / 0.55)); if (v > 0.9 && (1 - v) * 10 < bay(j, 2)) return; }
        else if (v < 0) { const f = by(i, -46 * k, (hash(j, 5, 4) - 0.5) * 40 * k); p = mix2(f, h, S01(1 + v)); if (v < -0.96) return; }
        g.spr(BIG(GKIND[w], w ? 0 : j % 8), Math.round(p[0]), Math.round(p[1]));
      };
      for (let j = 0; j < n; j++) {
        if (u >= 0) { const d = 0.03 + 0.5 * j / n, v = part(u, d, d + 0.3); if (v < 1) item(j, v); else { const q = part(u, 0.62 + 0.2 * j / n, 0.99); item(j, q >= 1 ? 0 : q - 1); } }
        else if (V6.motion && j < 3) { const c = (t / 9 + j / 3) % 1; item(j, c < 0.4 ? c / 0.4 : c < 0.6 ? -1 + (c - 0.4) / 0.2 : 0); }                      // now and then one goes
        else item(j, 0);
      }
    }

    /* ------------------------------------------------------------ him, away */
    function flee() {
      const st = m.st || { x: m.w0[0], y: m.w0[1], inn: false }; let best = null, bv = -1;
      for (const q of m.q.safe) { const p = within(...at(...q)), d = Math.min(st.inn ? Math.hypot(p[0] - st.x, p[1] - st.y) : 200, ...enz.map(e => Math.hypot(p[0] - e.x, p[1] - e.y) * 1.6), Math.hypot(p[0] - him.x, p[1] - him.y) * 1.2 + 10); if (d > bv) { bv = d; best = p; } }
      him.speed = 70; him.goTo(best[0], best[1], () => { him.speed = 46; him.look(m.ez[0], m.ez[1]); if (V6.motion) him.act('look', 2.2); });
    }

    /* ---------------------------------------------------------------- think */
    function think(dt, t) {
      if (dt > 0.1) dt = 0.1;
      const ringMe = Q.on.me; Q.think(dt); R.update(dt); arrive += dt;
      if (ringMe && ringMe.u < 0.1) { const o = enz.map(e => [Math.hypot(e.x - him.x, e.y - him.y), e.i]).sort((a, b) => a[0] - b[0]); chaser = [o[0][1], o[1][1]]; }
      if (R.i >= 0 && !R.on) { idle += dt; if (idle > (R.i === 3 ? 9 : 22) && !S.worn.on && V6.motion) { idle = 0; if (R.i < 3) R.next(); else { again = true; arrive = 0; R.reset(true); } } }
      if (V6.motion && dt > 0) {
        const f = Q.on.pump, v = f ? (f.u < 0.85 ? 1 : 1 - (f.u - 0.85) / 0.15) * 1.5 + 0.12 : 0.12; spinV += (v - spinV) * (1 - Math.exp(-6 * dt)); spin += spinV * dt;
        if (!Q.on.enzyme) for (const s of subs) s.c = (s.c + dt / 30) % 1;
      }
    }

    /* ---------------------------------------------------------------- frame */
    function ground(t) {
      const key = Math.floor(t * 2) + ',' + Math.floor(t); if (key === baseKey) return; baseKey = key;
      const { W, H } = m; inner.draw(m.wa, t); outer.draw(m.wb, t); if (!base || base.W !== W || base.H !== H) base = new V6.Surface(W, H);
      const o = base.buf, I = m.in, s = m.still.buf, a = m.wa.buf, b = m.wb.buf, dk = col(PL[2]); for (let i = 0; i < o.length; i++) o[i] = I[i] === 2 ? dk : s[i] || (I[i] ? a[i] : b[i]);
    }
    function frame(g, t, dt) {
      think(dt, t); const st = m.st = stageNow(t); thinkEnz(dt, t, st); him.update(dt, t);
      if (dt > 0) { const q = within(him.x, him.y); if (q[2]) { if (Math.hypot(him.vx, him.vy) > 26) him.wobble(0.6); him.x = q[0]; him.y = q[1]; him.vx *= 0.5; him.vy *= 0.5; } }
      ground(t); if (g.W === m.W && g.H === m.H && !g.ox && !g.oy) g.buf.set(base.buf); else g.blit(base, 0, 0);
      for (const c of m.crowd) c.draw(g, t);
      for (const [x, y, a] of m.ribo) g.spr(A.ribosome(m.low ? 5 : 7), Math.round(x + slow(t, a, 1.6)), Math.round(y + slow(t, a + 2, 1.6)));
      if (!m.low) { const p = m.tall ? [m.W * 0.98, m.top + (m.bot - m.top) * 0.05] : [m.W * 0.745, m.bot + 2]; g.spr(A.memo(['mlh', m.k].join(), () => A.mito({ len: Math.round(46 * m.k), w: Math.round(20 * m.k), turn: m.tall ? 1.1 : 0.12, bend: 2, seed: 9, ramp: ramp(P.flameDeep, FL[0], FL[0], FL[1], FL[2]) })), Math.round(p[0] + slow(t, 7, 1.5)), Math.round(p[1] + slow(t, 9, 1.2))); }      // a sound one, at work
      for (const p of m.acid) A.mol(g, 'proton', p[0] + slow(t * p[3] * 2, p[2], 4), p[1] + slow(t * p[3] * 1.7, p[2] + 2, 4), 1);
      const J = st.J, C = wallNow(t, J); if (J) flood(g, J.arc, C);
      halo = S.enzyme.on;
      drawWall(g, t, J);
      if (m.pump2 >= 0) drawPump(g, m.pump2, m.pump2Th, t, spin * 0.8 + 2.2, S.pump.on);
      drawPump(g, m.pump, m.pumpTh, t, spin, S.pump.on);
      leaving(g, t); pumping(g, t);
      for (const s of subs) drawSub(g, s, t);
      drawWorn(g, st, t, S.worn.on);
      coming(g, st, t);
      pieces(g, st, t);
      for (const e of enz) ringed(g, ENZ(e.kind, e.dir, e.jaw), e.x, e.y, halo);
      him.draw(g, { outline: S.me.on ? CREAM : null });
      way.draw(g, t);
      seat(st); H.frame();
    }
    let halo = false;
    function seat(st) {
      const k = m.k, box = (s, x, y, w, h, show) => { w = Math.round(w); h = Math.round(h); s.seat(Math.round(clamp(x, w / 2 + 1, m.W - w / 2 - 1)), Math.round(clamp(y, h / 2 + 1, m.H - h / 2 - 1)), w, h, show); };
      const nw = R.i === 3 && (!R.on || R.u > 0.7); S.worn.side(m.side[st.inn && !nw ? 1 : 0]); heroSeat = nw ? [m.nu[0], m.nu[1], 56 * k, 44 * k] : [st.x, st.y, lerp(66 * m.kh, m.rx * 2 - 2, st.wrap), lerp(34 * m.kh, m.ry * 2 - 2, st.wrap)]; box(S.worn, clamp(heroSeat[0], 24, m.W - 24), heroSeat[1], heroSeat[2], heroSeat[3]);
      box(S.enzyme, m.ez[0] + (m.low ? 4 : 0), m.ez[1], (m.low ? 56 : m.tall ? 84 : 72) * Math.max(0.8, k), (m.low ? 40 : 82) * Math.max(0.8, k));
      const p = by(m.pump, 9 * k); box(S.pump, p[0], p[1], 30 * k, 42 * k);
      const o = by(m.out[1], -6 * k), v = Math.abs(m.B.nx[m.out[1]]) > 0.7; box(S.out, o[0], o[1], (v ? 32 : 46) * k, (v ? 46 : 32) * k);
      const b = him.box(); S.me.seat(b.x, b.y, b.w, b.h, !him.hidden);
    }
    const inBox = (s, x, y, p) => x >= s.x - p && y >= s.y - p && x < s.x + s.w + p && y < s.y + s.h + p;
    const H = A.shapes(api, [
      { S: S.worn, has: (x, y) => { const e = (c, w, h) => Math.pow((x - c[0]) / (w / 2 + 4), 2) + Math.pow((y - c[1]) / (h / 2 + 3), 2) <= 1; return e(heroSeat, heroSeat[2], heroSeat[3]) || (R.i === 3 && e(m.in0, m.rx * 1.6, m.ry * 1.6)); } },      // where it was cut up counts too: who clicks on there is not lost
      { S: S.pump, has: (x, y) => { if (inBox(S.pump, x, y, 1)) return true; if (m.pump2 < 0) return false; const p = by(m.pump2, 9 * m.k); return Math.hypot(x - p[0], y - p[1]) < 19 * m.k; } }, { S: S.out, has: (x, y) => inBox(S.out, x, y, 1) }, { S: S.enzyme, has: (x, y) => inBox(S.enzyme, x, y, 1) || enz.some(e => Math.hypot(x - e.x, y - e.y) < (m.low ? 7 : 10)) }
    ]);
    return {
      layout, frame,
      pointer(e) { if (!m || H.pointer(e)) return; if (e.type !== 'down' || e.ui || (e.ev && e.ev.button)) return; const q = within(e.x, e.y); him.speed = 46; him.look(e.x, e.y); him.goTo(q[0], q[1], () => him.look(null)); },
      key: ev => him.key(ev), keyup: ev => him.keyup(ev),
      enter() { Q.clear(); R.reset(true); idle = 0; again = false; arrive = 9; him.leave(); him.speed = 46; him.at(m.me[0], m.me[1]); makeEnz(); },
      leave() { Q.clear(); R.reset(true); H.clear(); him.leave(); },
      rect(to) { if (!m) return null; if (to === 'cell' || to === 'slide' || to === 'lab') return way.rect(); return { x: m.in0[0] - 24, y: m.in0[1] - 18, w: 48, h: 36 }; },
      _st: () => ({ m, him, fx: Q.last, Q, R, S, H, enz, subs, st: m && m.st })
    };
  } });

  /* =================================================================== a track
     A microtubule seen from the side, drawn a column at a time: 13 strands round a hollow, each a row of pairs D px long
     (alpha to the left, beta to the right, toward the plus end), every strand a little further on than the one below it.
     Its slope is a shear, so the pattern stays whole; C is how far along it the frame stands, px */
  const N13 = 13, STR = TAU / N13;
  function track(o) {
    const D = o.D, R = D * 12.5 / 8, n = Math.round(R), rows = n * 2 + 1, L = D * 16, K = { D, R, n, rows, L, front: new Int8Array(rows), back: new Int8Array(rows), off: [], X0: o.X0, Y0: o.Y0, slope: o.slope };
    for (let i = 0; i < N13; i++) K.off[i] = Math.round((3 - i) * 0.115 * D);
    const paint = (alpha, beta, inside) => {
      const b = new Uint32Array(L * rows), RA = ramp(alpha), RB = ramp(beta), m = RA.length, H = D / 2;
      for (let j = 0; j < rows; j++) {
        const v = (j - n) / (n + 0.5), a = Math.asin(v), q = inside ? 6.5 - a / STR : a / STR, i0 = Math.round(q), w = (q - i0) * 2, i = ((i0 + 3) % N13 + N13) % N13;
        if (inside) K.back[j] = i; else K.front[j] = i;
        for (let x = 0; x < L; x++) {
          const p = ((x - K.off[i]) % L + L) % L, k = Math.floor(p / H), e = ((p + 0.5) - k * H) / H * 2 - 1, be = k & 1;
          let nx = e * 0.62, ny = v + w * 0.5 * Math.cos(a), nz = Math.cos(a) + 0.25;
          if (inside) { nx = -e * 0.3; ny = -v * 0.9 + w * 0.3; }
          const l = Math.sqrt(nx * nx + ny * ny + nz * nz), d = (nx * LX + ny * LY0 + nz * LZ) / l;
          let lv = (0.3 + 0.62 * d) * m - 0.5 + (hash(Math.floor(p / D), i, 3) - 0.5) * 0.5;
          if (Math.abs(w) > 0.8 && Math.abs(v) < 0.9) lv -= 1.3; if (e > 1 - 2.2 / H) lv -= be ? 1.7 : 0.8;
          b[j * L + x] = (be ? RB : RA)[clamp(Math.round(lv), 0, m - 1)];
        }
      }
      return b;
    };
    K.outer = paint(o.alpha, o.beta, false); K.inner = paint(o.ina, o.inb, true); K.ink = col(o.ink || INK);
    K.y = x => Math.round(K.Y0 + K.slope * (x - K.X0));
    return K;
  }
  /** ends: how far each strand goes, px along the track (or null: across the whole frame); win: { mid, half, open 0..1 }: a hole in the near wall */
  function drawTrack(g, K, C, ends, win) {
    const { n, rows, L, front, back, outer, inner } = K, W = g.W, H = g.H, b = g.buf, ink = K.ink;
    let far = 1e9; if (ends) { far = -1e9; for (const e of ends) far = Math.max(far, e); }
    for (let x = 0; x < W; x++) {
      const s = x - K.X0 + C; if (s > far + 1) break;
      const y0 = K.y(x) - n, u = ((s % L) + L) % L;
      let hh = -1; if (win && win.open > 0) { const q = Math.abs(s - win.mid) / win.half; if (q < 1) hh = Math.pow(1 - q * q * q, 0.42) * n * 0.7 * win.open; }
      for (let j = -1; j <= rows; j++) {
        const y = y0 + j; if (y < 0 || y >= H) continue;
        let c;
        if (j < 0 || j === rows) { const e = ends ? Math.max(ends[front[j < 0 ? 0 : rows - 1]], ends[back[j < 0 ? 0 : rows - 1]]) : 1e9; if (s >= e) continue; c = ink; }
        else {
          const v = j - n, i = front[j], cut = hh >= 0 ? Math.abs(v) - hh : 9;
          if (cut < 0) c = cut > -1.2 ? ink : inner[j * L + u];
          else if (cut < 2 && hh > 3) c = v < 0 ? col(SL[7]) : col(SL[9]);
          else if (!ends || s < ends[i]) c = outer[j * L + u];
          else if (s < ends[i] + 1) c = ink;
          else if (s < ends[back[j]]) c = inner[j * L + u];
          else if (s < ends[back[j]] + 1) c = ink;
          else continue;
        }
        b[y * W + x] = c;
      }
    }
  }
  /** two beads of tubulin, the piece a track is made of, turned by a */
  const BEAD = (r, be) => A.memo(['mvb', r, be].join(), () => A.blob({ parts: [[0, 0, r]], ramp: be > 1 ? ramp(PL[5], PL[6], PL[7], PL[7], PL[7]) : be ? ramp(LY[0], LY[1], LY[2], LY[3], LY[4]) : ramp(SL[4], SL[5], SL[6], SL[7], SL[8]), lump: 0, dith: 0 }));
  const DARKB = (r, be) => A.memo(['mvd', r, be].join(), () => A.blob({ parts: [[0, 0, r]], ramp: be ? ramp(SL[3], SL[3], LY[0], LY[0], LY[1]) : ramp(SL[3], SL[3], SL[4], SL[5], SL[5]), lump: 0, dith: 0 }));
  function dimer(g, x, y, a, D, dim) { const c = Math.cos(a) * D / 4, s = Math.sin(a) * D / 4, r = D * 0.27, B = dim ? DARKB : BEAD; g.spr(B(r, 0), Math.round(x - c), Math.round(y - s)); g.spr(B(r, 1), Math.round(x + c), Math.round(y + s)); }

  /* ================================================================ skeleton */
  const WIDE = { hero: 0.47, y0: 0.79, slope: -0.1, tip: 0.885, look: 0.165, far: [0.5, 0.345, -0.085], me: [0.8, 0.4], load: 3.4 };
  const TALL = { hero: 0.42, y0: 0.6, slope: -0.16, tip: 0.86, look: 0.17, far: [0.5, 0.9, -0.1], me: [0.84, 0.2], load: 3.9 };
  const LOW = { hero: 0.42, y0: 0.8, slope: -0.08, tip: 0.86, look: 0.235, far: [0.6, 0.12, -0.12], me: [0.64, 0.3], load: 2.3 };
  N.place('skeleton', { up: 'cell', create(api) {
    const him = N.me({ R: 16, facing: 1 }), way = A.way(api);
    let m = null, sea = null, far = null, sh = null, sh2 = null;
    const walk = { w: 0.0, hold: 0 }, load = { x: 0, y: 0, vx: 0, vy: 0, kind: 0, a: 0 }, dyn = []; let cam = 0, camV = 0, camS = 0, lastD = 0, held = 0, riding = false, idle = 0;

    /* ---------------------------------------------------------- the kinesin
       w counts steps: the whole part is the step it is on, the rest how far through it. At w = n the feet stand on the pairs n and
       n + 1. ATP lands on the front one, the back one swings past it to n + 2, then the body and the load come after: n + 0.5 to n + 1.5 */
    const LAND = 0.3, SWING = 0.62;
    function gait(w) {
      const n = Math.floor(w), f = w - n, v = S01(part(f, LAND, SWING)), near = ((n % 2) + 2) % 2 === 0;
      const swing = { s: n + 2 * v, lift: Math.sin(Math.PI * v), v, moves: f > LAND && f < SWING }, stand = { s: n + 1, lift: 0, v: 0, moves: false };
      return { n, f, near: near ? swing : stand, far: near ? stand : swing, swing, stand, body: n + 0.5 + 0.2 * S01(part(f, 0.1, 0.4)) + 0.8 * S01(part(f, 0.58, 0.95)) };
    }
    const TS = 1.15;                                                               // seconds a step, about 115 times slower than in a cell

    const FX = {
      /* the load it has goes off, the next one comes and is caught by the tail */
      cargo: { d: 3, still: 1, once: true, start(f) { f.from = load.kind; f.to = (load.kind + 1) % 3; if (!V6.motion) load.kind = f.to; }, at(u, f) { if (u > 0.3) load.kind = f.to; }, end(f) { load.kind = f.to; } },
      dynein: { d: 2.8, still: 1, once: true, start(f) { f.i = lastD; f.j = V6.motion && openWay(dyn[lastD]) < 0.6 ? nextIn() : -1; if (!V6.motion) sendBack(dyn[lastD]); } },
      track: { d: 4.2, still: 0.5, start(f) { f.mid = at0(m.lookX + (V6.motion ? m.D * 1.7 : 0)) + C(); } },      // the track goes on to the left meanwhile, so it is opened a little further on
      tip: { d: 4.6, still: 0.42 }
    };
    const Q = acts(api, FX);
    const S = {
      up: way.S, kinesin: api.spot('kinesin', { on: () => step() }), cargo: api.spot('cargo', { on: () => Q.begin('cargo') }), dynein: api.spot('dynein', { on: () => Q.begin('dynein') }),
      track: api.spot('track', { on: () => Q.begin('track') }), tip: api.spot('tip', { on: () => Q.begin('tip') }), me: api.spot('me', { on: ride })
    };
    /* one step of it, a third to a click. Whatever step it is in is finished first */
    const third = (a, b) => ({ from: a, to: b });
    const R = A.run([
      Object.assign(third(0, LAND), { d: 1.7, start() { R.w0 = walk.w; R.n = Math.ceil(walk.w - 1e-6); if (walk.w > R.n - 0.02) R.w0 = R.n; }, at(u) { walk.w = u < 0.25 ? lerp(R.w0, R.n, S01(u / 0.25)) : R.n + LAND * (u - 0.25) / 0.75; } }),
      Object.assign(third(LAND, SWING), { d: 1.5, at(u) { walk.w = R.n + lerp(LAND, SWING, u); } }),
      Object.assign(third(SWING, 1), { d: 1.4, start() { R.b0 = gait(R.n + SWING).body; }, at(u) { walk.w = R.n + lerp(SWING, 0.9999, u); } })
    ], { spot: S.kinesin, words: api.words.spots.kinesin.steps, rest: Object.assign({}, api.words.spots.kinesin) });
    function step() { idle = 0; const i = R.i; R.next(); if (R.i !== i || R.on) api.play('skeleton.kinesin', { step: R.i }); }

    /* ------------------------------------------------------------- the plan */
    const C = () => Math.round(cam);
    const at0 = x => x - m.X0;                                                     // a place in the frame, px along the track from him who walks (C = 0)
    function layout(l) {
      way.layout(l); him.fit(l);
      const { W, H, top, bot, fh, tall } = l;
      if (m && m.W === W && m.H === H && m.top === top && m.px === l.px) return;
      const low = fh < 110 && !tall, q = tall ? TALL : low ? LOW : WIDE, D = low ? 8 : tall ? clamp(Math.round(W / 32) * 2, 10, 14) : clamp(Math.round(fh / 30) * 2, 10, 16), k = D / 12, old = m;
      m = { W, H, px: l.px, top, bot, tall, low, q, D, k, X0: Math.round(W * q.hero), Y0: Math.round(top + fh * q.y0), rl: Math.round(D * q.load), tipX: Math.round(W * q.tip), lookX: Math.round(W * q.look) };
      m.K = track({ D, X0: m.X0, Y0: m.Y0, slope: q.slope, alpha: [SL[3], SL[4], SL[5], SL[6], SL[7], SL[8], SL[9]], beta: [SL[3], LY[0], LY[0], LY[1], LY[2], LY[3], LY[4]], ina: [SL[1], SL[2], SL[3], SL[4], SL[5]], inb: [SL[1], SL[1], SL[2], SL[3], SL[4]] });
      const D2 = Math.max(6, Math.round(D * 0.34) * 2);
      m.K2 = track({ D: D2, X0: Math.round(W * q.far[0]), Y0: Math.round(top + fh * q.far[1]), slope: q.far[2], alpha: [SL[1], SL[3], SL[4], SL[4], SL[5], SL[5]], beta: [SL[1], SL[3], SL[3], LY[0], LY[0], LY[1]], ina: [SL[1]], inb: [SL[1]] });
      m.K3 = tall ? track({ D: 6, X0: Math.round(W / 2), Y0: Math.round(top + fh * 0.155), slope: 0.13, alpha: [SL[1], SL[2], SL[3], SL[3], SL[4], SL[4]], beta: [SL[1], SL[2], SL[2], SL[3], LY[0], LY[0]], ina: [SL[1]], inb: [SL[1]] }) : null;
      m.foot = m.K.off[0] + D / 2; m.k2 = D2 / 8;
      m.hN = Math.round(D * 1.35); m.gap = Math.round(D * (low ? 2 : 2.2));
      sea = A.water(W, H, 'skeleton', { seed: 13, light: tall ? [0.3, 0.3] : [0.36, 0.22], bright: 0.12, crowd: 0.9 });
      bakeFar(); m.load = [0, 1, 2].map(bakeLoad);
      const r = m.rl + 24; sh = new V6.Surface(Math.round(80 * k) + 8, Math.round(70 * k) + 8); sh2 = new V6.Surface(Math.round(76 * m.k2) + 10, Math.round(84 * m.k2) + 14); m.r = r;
      /* so close to one another that one of them is always clear of the load, whatever is behind it */
      const n = Math.max(2, Math.ceil((W + 96) / (tall ? 150 : low ? 90 : 140))); m.span = tall ? Math.max(W + 90, n * 130) : n * (low ? 90 : 140); dyn.length = 0;
      for (let i = 0; i < n; i++) dyn.push(newDyn(-30 + (i + (low ? 0.3 : tall ? 0.72 : V6.motion ? 1.15 : 0.83)) * m.span / n - m.K2.X0 + C2(), i));
      settle(); front();
      const p = m.me = [Math.round(W * q.me[0]), Math.round(tall ? Math.max(top + fh * q.me[1], top + 180 / l.px + him.R + 2) : top + fh * q.me[1])], clear = Math.ceil(W / 2 + 180 / l.px + him.R + 2);
      if (!tall && p[1] < top + 108 / l.px + him.R + 2 && clear <= W - him.R - 3) { p[0] = Math.max(p[0], clear); p[1] = Math.min(p[1], m.K.y(p[0]) - m.K.n - him.R - 5); }      // a low window: beside the title's line, not behind it, and off the track
      if (!old || him.busy) him.at(p[0], p[1]); else him.at(him.x / old.W * W, him.y / old.H * H);
      if (riding) mount();
      for (const [key, side] of [['kinesin', tall ? 'bottom' : 'left'], ['cargo', tall ? 'bottom' : 'right'], ['dynein', tall ? 'top' : 'bottom'], ['track', tall ? 'bottom' : 'right'], ['tip', tall ? 'bottom' : 'left']]) S[key].side(side);
    }
    /** what stands still of the picture behind: thin tracks at all angles, the red of actin, a rope. It wraps after m.PW px */
    function bakeFar() {
      const { W, H } = m, PW = m.PW = W + 120, Z = rng(9);
      const paint = (list, draw) => { const s = new V6.Surface(PW, H); for (const p of list) for (const dx of [-2 * PW, -PW, 0, PW, 2 * PW]) { s.ox = dx; draw(s, p); } s.ox = 0; return s; };
      const seg = (x, y, a, l, bend) => { const c = Math.cos(a), s = Math.sin(a), n = 6, r = []; for (let i = 0; i <= n; i++) { const u = i / n - 0.5, v = bend * (0.25 - u * u) * 4; r.push([x + c * u * l - s * v, y + s * u * l + c * v]); } return r; };
      const n = m.tall ? 9 : 7, LN2 = Math.max(W, H); m.fibers = []; for (let i = 0; i < n; i++) m.fibers.push(seg(Z() * PW, (i + 0.5) / n * H, -0.5 + Z() * 0.9 + (i % 3 === 0 ? 1.3 : 0), LN2 * (0.8 + Z() * 0.8), (Z() - 0.5) * 40));
      const DIM = ramp(SL[2], SL[2], SL[3], SL[3], SL[4]), deep = paint(m.fibers, (s, p) => A.tube(s, p, { w: 5, ramp: DIM, bead: 4 }));
      /* what else is back there, out of focus */
      const things = []; for (let i = 0; i < Math.round(PW * H / 9000); i++) { const k = m.k * (0.8 + Z() * 0.5); things.push([i % 3 ? A.mito({ len: Math.round(30 * k), w: Math.round(14 * k), turn: Z() * 3, seed: i, ramp: DIM }) : A.vesicle(Math.round(8 * k), { ramp: DIM, load: ramp(SL[1], SL[2], SL[2], SL[3], SL[3]), seed: i }), Z() * PW, (i + Z()) / Math.round(PW * H / 9000) * H]); }
      const back = paint(things, (s, q) => s.spr(q[0], q[1], q[2])), ik = INK; for (let i = 0; i < back.buf.length; i++) { if (back.buf[i] === ik || back.buf[i] === WHITE) back.buf[i] = col(SL[2]); if (back.buf[i] && (i % PW + (i / PW | 0)) & 1) back.buf[i] = 0; }
      deep.blit(back, 0, 0);
      const actin = [], z0 = Z() * PW; for (let i = 0; i < 3; i++) actin.push(seg(z0 + i * 9, H * 0.5 + i * 6, 0.62 + i * 0.05, LN2 * 1.5, 50 + i * 8));
      const rope = []; for (let i = 0; i < 2; i++) rope.push(seg(z0 + PW * (0.35 + 0.42 * i), H * (0.3 + 0.4 * i), -0.75 + Z() * 0.4, LN2 * 1.5, 60 * (Z() - 0.5)));
      const mid = paint(rope, (s, p) => A.tube(s, p, { w: 4, ramp: ramp(PL[1], PL[2], PL[2], PL[3], PL[4]), twist: 7, ink: SL[1] }));
      const red = paint(actin, (s, p) => A.tube(s, p, { w: 3, ramp: ramp(P.flameDeep, P.flameDeep, P.groton[0], P.groton[1], P.groton[1]), twist: 5, ink: SL[1] }));
      mid.blit(red, 0, 0); far = [deep, mid];
      m.mid = ['violet', 'teal', 'plum', 'rose', 'blue'].map((h, i) => A.crowd({ W: PW, H, n: Math.round(PW * H / 3400), seed: 60 + i, r: [1.5, 4], amp: 2, ramp: h === 'plum' ? ramp(PL[1], PL[2], PL[3], PL[4]) : HUE[h].slice(0, 3) }));
    }
    const wrapped = (g, s, x) => { x = Math.round(x) % s.W; if (x > 0) x -= s.W; g.blit(s, x, 0); if (x + s.W < g.W) g.blit(s, x + s.W, 0); };

    /* ------------------------------------------------------------- the load */
    const KINDS = [
      { skin: ramp(LY[0], LY[1], LY[2], LY[3], LY[4]), in: ramp(LN[5], TP.rink[0], TP.rink[0], TP.rink[1]), of: ['flame', 'rose', 'flame', 'bone'] },
      { skin: HUE.green.slice(1), in: ramp(TP.research[0], TP.build[0], TP.build[0], TP.build[1]), of: ['violet', 'rose', 'violet', 'ice'] },
      { skin: HUE.rose.slice(1), in: ramp(P.ladder.dusk[0], TP.shared[0], TP.shared[0], P.ladder.dusk[2]), of: ['teal', 'day', 'teal', 'bone'] }
    ];
    function bakeLoad(i) {
      const K = KINDS[i], r = m.rl, n = r + 7, w = n * 2 + 1, s = new V6.Surface(w, w), th = m.low ? 6 : 8, ri = r - th; s.ax = s.ay = n;
      const rr = rng(31 + i * 7), pins = Math.round(r * 0.3);
      for (let j = 0; j < pins; j++) {                                               // what stands in its skin
        const a = (j + 0.4 * rr()) / pins * TAU + 0.2; if (Math.abs(a - Math.PI / 2) < 0.42) continue;
        const H = [HUE.violet, HUE.green, HUE.rose, HUE.ice][(j + i) % 4].slice(1), x = n + Math.cos(a) * r, y = n + Math.sin(a) * r;
        s.spr(A.blob({ parts: [[-Math.cos(a) * 3, -Math.sin(a) * 3, 2.6], [Math.cos(a) * 1.4, Math.sin(a) * 1.4, 2.8], [Math.cos(a + 0.09) * 3.6, Math.sin(a + 0.09) * 3.6, 1.8]], ramp: H, lump: 0, dith: 0 }), Math.round(x), Math.round(y));
      }
      for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
        const dx = x - n, dy = y - n, d = Math.sqrt(dx * dx + dy * dy); if (d > ri + 1) continue;
        const q = d / ri, l = (dx * 0.6 + dy * 0.75) / ri;                             // hollow: the light that comes in falls on the far side of it
        s.buf[y * w + x] = K.in[clamp(Math.floor(1.3 + l * 1.7 - (q > 0.86 ? 0.8 : 0) + bay(x, y) - 0.2), 0, 3)];
      }
      const pts = []; for (let j = 0; j < 28; j++) { const a = j / 28 * TAU; pts.push([n + Math.cos(a) * (r - th / 2), n + Math.sin(a) * (r - th / 2)]); }
      A.sheet(s, pts, { w: th, ramp: K.skin, tail: ramp(K.in[0], K.skin[1], K.skin[1]), fill: K.skin[1], closed: true });
      const items = [], cnt = Math.round(ri * ri / 26);
      for (let j = 0, g = 0; j < cnt && g < 900; g++) {
        const a = rr() * TAU, d = Math.sqrt(rr()) * (ri - 5), q = clamp(2 + rr() * 3.6 * (r / 42), 1.5, 5.6), x = Math.cos(a) * d, y = Math.sin(a) * d * 0.98 + 1; if (Math.hypot(x, y) + q > ri - 1) continue;
        if (items.some(o => Math.hypot(o.x - x, o.y - y) < (o.r + q) * 0.72)) continue;
        items.push({ x, y, r: q, s: A.protein(Math.round(q * 2) / 2, 1 + j % 7, HUE[K.of[j % 4]].slice(j % 3 === 0 ? 1 : 0, j % 3 === 0 ? 6 : 5)), dim: A.protein(Math.round(q * 2) / 2, 1 + j % 7, ramp(K.in[0], K.in[1], K.in[1], K.in[2], K.in[3])), a: rr() * TAU }); j++;
      }
      items.sort((a, b) => a.r - b.r);
      return { s, items, ri, r, skin: K.skin, rim: A.rim(s, 1) };
    }
    function drawLoad(g, B, x, y, t, on) {
      x = Math.round(x); y = Math.round(y);
      if (on) A.drawRim(g, B.rim, x, y, CREAM);
      g.spr(B.s, x, y);
      const lx = clamp(-load.vx * 0.05, -2.5, 2.5), ly = clamp(-load.vy * 0.05, -2, 2);
      /* as long as the place's title stands over the bubble (journey.js), what is behind it stays in the dark; then it lights up, piece by piece */
      const since = api.clock - (m.H < 150 ? 3.4 : 6.6); if (m.calm === undefined || api.clock < 0.05) m.calm = (m.tall ? -99 : m.top + 34) - y;
      for (const p of B.items) { const k = 0.5 + p.r * 0.12; g.spr(p.y < m.calm && since < p.a * 0.12 ? p.dim : p.s, Math.round(x + p.x + lx * k + 0.9 * Math.sin(t * 0.8 + p.a)), Math.round(y + p.y + ly * k + 0.9 * Math.sin(t * 0.67 + p.a * 2))); }
      /* the near side of the bubble: only its shine */
      const r = B.ri; for (let a = -2.75; a < -1.95; a += 0.02) for (let d = r * 0.8; d < r * 0.92; d += 0.5) { const e = Math.min(a + 2.75, -1.95 - a) / 0.4, X = Math.round(x + Math.cos(a) * d), Y = Math.round(y + Math.sin(a) * d); if (Math.min(1, e * 1.6) * 0.8 > bay(X, Y)) g.p(X, Y, B.skin[4]); }
    }
    /** where the bubble belongs when nothing pulls at it: over the walker, a little behind */
    const seatOf = b => { const x = m.X0 + b * m.D + m.foot - m.D * 0.3; return [x, m.Y0 + m.K.slope * (x - m.X0 - cam) - m.K.R - m.hN - m.gap - m.rl + 5]; };

    /* ----------------------------------------------------------- the dynein
       two rings on long thin stalks, on the track behind. Its feet take turns only now and then, their steps are long and short,
       and sometimes one goes back: that is how it walks */
    const C2 = () => Math.round(cam * 0.55);
    function newDyn(s, i) { return { s, i, v: 0, feet: [{ s: s - 6 * m.k2, a: 0, b: 0, u: 1, w: 0.3 + i * 0.3 }, { s: s + 8 * m.k2, a: 0, b: 0, u: 1, w: 0.9 }], ph: i * 2.1, n: i * 17 }; }
    /** who has come too near the one ahead waits longer between two steps, who has fallen behind does not: so they stay spread out */
    const pace = d => { const n = dyn.length, g = (((d.s - dyn[(d.i + n - 1) % n].s) % m.span) + m.span) % m.span; return clamp(1 + 2.5 * (1 - g * n / m.span), 0.5, 2.2); };
    const seenAt = d => d.s + m.K2.X0 - C2(), behind = x => !m.tall && Math.abs(x - load.sx) < m.rl + 10;                 // where in the frame it is; and is that behind the load
    /** motion off: it stands where it would have got to, in the open and clear of the others; from the left edge it starts again at the right one */
    function sendBack(d) {
      const D2 = m.K2.D, on = () => { while (behind(seenAt(d)) || dyn.some(o => o !== d && Math.abs(seenAt(o) - seenAt(d)) < 34 * m.k2)) moveDyn(d, -D2); };
      moveDyn(d, -6 * D2); on(); if (seenAt(d) < 16) { moveDyn(d, Math.floor((m.W - 30 - seenAt(d)) / D2) * D2); on(); }
    }
    /** how much of the way a click would send it is open, 0..1: not off the left edge, not behind the load, and nobody in front to tread on */
    function openWay(d) {
      const x = seenAt(d), k = m.k2; let n = 0, stop = 12 * k; for (const o of dyn) { const X = seenAt(o); if (o !== d && X <= x) stop = Math.max(stop, X + 34 * k); }
      for (let j = 0; j < 12; j++) { const X = x - j * 6 * k; if (X > stop && X < m.W - 8 * k && !behind(X)) n++; } return n / 12;
    }
    /** where little is to be seen of that, the next one comes in from the right as well (-1: it would tread on the one before it). It waits just outside the frame, or is put there */
    function nextIn() {
      const D2 = m.K2.D, k = m.k2, e = m.W + 14 * k; let b = -1; dyn.forEach((d, i) => { const x = seenAt(d); if (x > m.W - 12 * k && (b < 0 || x < seenAt(dyn[b]))) b = i; }); if (b < 0) return b;
      const v = Math.min(0, Math.ceil((e - seenAt(dyn[b])) / D2) * D2), x = seenAt(dyn[b]) + v; if (dyn.some((d, i) => i !== b && Math.abs(seenAt(d) - x) < (i === lastD ? 50 : 105) * k)) return -1;
      if (v) moveDyn(dyn[b], v); return b;
    }
    const moveDyn = (d, v) => { d.s += v; for (const f of d.feet) { f.s += v; f.a += v; f.b += v; } };
    function walkDyn(d, dt, fast) {
      const D2 = m.K2.D;
      d.feet.forEach((f, j) => {
        if (f.u < 1) { f.u = Math.min(1, f.u + dt / (fast ? 0.2 : 0.5)); f.s = lerp(f.a, f.b, S01(f.u)); return; }
        f.w -= dt * (fast ? 4 : 1); if (f.w > 0) return;
        const o = d.feet[1 - j], h = hash(d.n++, d.i, 7), gap = o.s - f.s; let q = fast ? (h < 0.55 ? 2 : 1) : h < 0.12 ? -1 : h < 0.45 ? 1 : h < 0.8 ? 2 : 3;
        if (gap > 2.4 * D2) q = Math.min(q, 0) || -1; else if (gap < -2.4 * D2) q = Math.max(q, 2);
        f.a = f.s; f.b = f.s - q * D2; f.u = 0; f.w = (0.5 + 0.9 * hash(d.n, d.i, 8)) * pace(d);
      });
      const b = (d.feet[0].s + d.feet[1].s) / 2; d.v = b - d.s; d.s += (b - d.s) * (1 - Math.exp(-(fast ? 7 : 3) * dt));
    }
    const RING = dim => A.memo(['mvr', m.k2, dim].join(), () => { const p = [], k = m.k2; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.2; p.push([Math.cos(a) * 4.3 * k, Math.sin(a) * 4.3 * k, 2.5 * k]); } return A.blob({ parts: p, ramp: dim ? ramp(P.flameDeep, FL[0], FL[0], FL[1], FL[1]) : HUE.flame.slice(1), lump: 0, dith: 0, join: 0.5 }); });
    const DLOAD = i => A.memo(['mvl', i, m.k2].join(), () => { const k = m.k2; if (i % 3 === 1) return A.mito({ len: Math.round(34 * k), w: Math.round(15 * k), turn: -0.12, bend: 1.5, seed: 4 }); return A.vesicle(clamp(Math.round((i % 3 ? 10 : 12) * k), 4, 14), { ramp: i % 3 ? HUE.teal.slice(1) : PART.lysosome, load: i % 3 ? HUE.violet : HUE.bone, seed: i }); });
    function drawDyn(g, d, t, on) {
      const K = m.K2, k = m.k2, X = s => s + K.X0 - C2(), x = X(d.s), y = K.y(x) - K.n, up = m.k2 * 13;
      if (x < -50 || x > m.W + 50) return;
      const L = DLOAD(d.i), bob = slow(t * 2, d.ph, 0.9), hx = x + 2 * k + clamp(d.v * 0.5, -3, 3), hy = y - up - 9 * k + bob;
      whole(g, sh2, x - sh2.W / 2, y - sh2.H + 8, on, s => {
        const lw = d.i % 3 === 1 ? 9 * k : L.H / 2 - 2, ly = hy - 5 * k - lw;
        s.spr(L, Math.round(hx + 7 * k + slow(t * 1.6, d.ph + 1, 1)), Math.round(ly));
        const leg = (f, j, dim) => {
          const fx = X(f.s), lift = Math.sin(Math.PI * f.u) * 5 * k, fy = K.y(fx) - K.n - lift, rx = hx + (j ? 5 : -5) * k + (fx - hx) * 0.25, ry = hy + (j ? 1 : 0) * k, C5 = dim ? ramp(FL[0], FL[0], FL[0], FL[1], FL[1]) : ramp(FL[0], FL[1], FL[1], FL[2], FL[3]);
          A.tube(s, [[rx, ry + 5 * k], [lerp(rx, fx, 0.45) + 1.2 * k, lerp(ry, fy, 0.55)], [fx, fy - 2]], { w: 2, ramp: C5, ink: INK });
          s.spr(A.memo(['mvf', dim, k].join(), () => A.blob({ parts: [[-1 * k, 0, 1.8 * k], [1 * k, 0, 1.8 * k]], ramp: C5, lump: 0, dith: 0 })), Math.round(fx), Math.round(fy));
          A.tube(s, [[rx, ry - 3 * k], [lerp(rx, hx + 3 * k, 0.5) - 1, ry - 8 * k], [hx + 5 * k, ly + lw - 1]], { w: 2, ramp: C5, ink: INK });
          s.spr(RING(dim), Math.round(rx), Math.round(ry));
        };
        leg(d.feet[1], 1, true); leg(d.feet[0], 0, false);
      });
    }

    /* ------------------------------------------------------- the motor's art */
    const FOOT = (near, tilt, lit) => A.memo(['mvk', near, tilt, lit, m.D].join(), () => {
      const k = m.D / 12, a = tilt * 0.22, c = Math.cos(a), s = Math.sin(a), p = [[0, -4, 3.7], [2.6, -3, 2.7], [-2.5, -2.9, 2.6], [0.4, -6.4, 2.4, 1]].map(q => [(q[0] * c - q[1] * s) * k, (q[0] * s + q[1] * c) * k, q[2] * k, (q[3] || 0) * k]);
      return A.blob({ parts: p, ramp: lit ? ramp(TP.music[2], TP.music[3], P.white, P.white, P.white) : near ? ramp(TP.music[0], TP.music[1], TP.music[2], TP.music[3], P.white) : ramp(TP.music[0], TP.music[0], TP.music[1], TP.music[1], TP.music[2]), lump: 0, dith: 0, join: 1.2 });
    });
    const top0 = x => m.K.y(x) - m.K.n + 3;
    function motor(g, w, o) {
      const G = gait(w), D = m.D, k = m.k, c = C(), X = s => m.X0 + s * D + m.foot - c + (o.dx || 0), bx = X(G.body), sw = G.swing.lift, t = V6.t;
      const jx = bx + 1, jy = top0(bx) - m.hN - sw * 1.5 * k + (o.dy || 0), dim = o.dim, V = dim ? ramp(TP.music[0], TP.music[0], TP.music[0], TP.music[1], TP.music[1]) : ramp(TP.music[0], TP.music[1], TP.music[1], TP.music[2], TP.music[3]);
      const foot = (f, near) => {
        const x = X(f.s), y = top0(x) - f.lift * 9 * k + (o.dy || 0), loose = f === G.swing && G.f > LAND * 0.45 && G.f <= LAND ? -1 : 0, tilt = f.moves ? (f.v < 0.45 ? 2 : f.v < 0.75 ? 0 : -1) : loose ? 1 : 0, lit = !dim && f === G.stand && G.f > 0.16 && G.f < LAND;
        const ty = y - 6 * k, front = f.s > G.body, C1 = near && !dim ? V : ramp(TP.music[0], TP.music[0], TP.music[1], TP.music[1], TP.music[2]);
        A.tube(g, [[x + (front ? 1 : 0) * k, ty], [lerp(x, jx, 0.5) + (front ? 1.5 : -1) * k, lerp(ty, jy, 0.6)], [jx, jy]], { w: m.low ? 2 : 3, ramp: C1, ink: INK });
        g.spr(FOOT(near && !dim, tilt, lit), Math.round(x), Math.round(y) - (loose ? 1 : 0));
        return [x, y];
      };
      const B = [o.tx, o.ty];
      const F = foot(G.far, false);
      /* the stalk: two strands wound round each other, with a bend in it */
      const mx = lerp(jx, B[0], 0.5) - 3 * k, my = lerp(jy, B[1], 0.5);
      A.tube(g, [[jx, jy], [mx, my], [B[0], B[1]]], { w: m.low ? 3 : 4, ramp: V, twist: m.low ? 5 : 6, ink: INK });
      const N1 = foot(G.near, true);
      g.spr(A.memo(['mvh', dim, k].join(), () => A.blob({ parts: [[-2 * k, 0, 2.6 * k], [2 * k, -0.4 * k, 2.6 * k]], ramp: V, lump: 0, dith: 0 })), Math.round(jx), Math.round(jy));
      /* the hands that hold the bubble */
      g.spr(A.memo(['mva', dim, k].join(), () => A.blob({ parts: [[-4.4 * k, -0.6 * k, 2.7 * k], [0, 1 * k, 3.1 * k], [4.4 * k, -0.6 * k, 2.7 * k]], ramp: dim ? ramp(TP.research[0], TP.research[0], TP.research[1], TP.research[1], TP.research[1]) : HUE.teal.slice(1), lump: 0, dith: 0, join: 0.6 })), Math.round(B[0]), Math.round(B[1]));
      return { G, near: N1, far: F, joint: [jx, jy] };
    }
    /** what goes on at the feet: ATP comes to the front one, a phosphate leaves the back one, the spent ADP goes when a foot lands */
    function fuel(g, w) {
      const G = gait(w), D = m.D, k = m.k, X = s => m.X0 + s * D + m.foot - C(), put = (kind, x, y, sz) => g.spr(A.memo('mvm' + kind + sz, () => A.outline(A.molecule(kind, sz))), Math.round(x), Math.round(y)), f = G.f, big = 1, off = m.low ? 4 : 0;      // off: small as the feet are in a low window, what sits on them stands beside them
      const xs = X(G.stand.s), ys = top0(xs) - 5 * k, xw = X(G.swing.s), yw = top0(xw) - 5 * k - G.swing.lift * 9 * k;
      if (f < 0.2) { const u = S01(f / 0.17); put('atp', lerp(xs + 36 * k, xs + 7 * k + off, u), lerp(ys - 22 * k, ys - 1, u) + Math.sin(u * 5) * 2, big); }
      else if (f < 0.72) put('atp', xs + 7 * k + off, ys - 1, big);
      else { const u = part(f, 0.72, 1); put('adp', xs - 6 * k - off, ys - 1, big); put('phosphate', xs - 8 * k - u * 18 * k, ys - 4 * k - u * 13 * k, 1); }
      if (f < LAND) put('adp', xw - 6 * k - off, yw - 1, big); else if (f > SWING && f < 0.98) { const u = part(f, SWING, 0.98); put('adp', xw + 8 * k + u * 26 * k, yw - u * 15 * k, big); }
      if (f > 0.13 && f < 0.27 && V6.motion) { const u = part(f, 0.13, 0.27), r = Math.round(5 + u * 7 * k); for (let a = 0; a < 8; a++) { const q = a / 8 * TAU; g.p(Math.round(xs + Math.cos(q) * r), Math.round(ys + Math.sin(q) * r), WHITE); } }
      if (R.i === 1 || (R.i === 2 && R.on && R.u < 0.4)) {                              // the way the foot went: two pairs, 16 nanometers
        const a = X(G.n), v = R.i === 1 && R.on ? S01(part(f, LAND, SWING)) : 1, n = 14;
        for (let i = 0; i <= n * v; i++) { const u = i / n, x = a + 2 * D * u, y = top0(x) - 7 * k - Math.sin(Math.PI * u) * 15 * k; if (i % 2 === 0) g.r(Math.round(x), Math.round(y), m.low ? 1 : 2, m.low ? 1 : 2, WHITE); }
      }
      if (R.i === 2) {                                                                 // where the load was: one pair back, 8 nanometers
        const x0 = load.sx - (gait(w).body - R.b0) * D, r = m.rl + 1; if (load.sx - x0 > 2) for (let a = 0; a < 40; a++) { const q = Math.PI * (0.62 + 0.76 * a / 39); if (a % 2 === 0) g.r(Math.round(x0 + Math.cos(q) * r), Math.round(load.sy + Math.sin(q) * r), 1, 2, WHITE); }
      }
    }

    /* ---------------------------------------------------------- the free end */
    const ends = new Float64Array(N13), jag = [0.3, 0.9, 0.2, -0.5, -0.9, -0.1, 0.8, 1.9, 2.6, 3, 2.7, 2.1, 1.1];           // the far wall reaches a little further out than the near one, so we look into it
    /** 0 (whole) .. 1 (as short as it gets) and how much the strands curl */
    function fall() {
      const u = Q.u('tip'); if (u < 0) return [0, 0, 0];
      const back = u < 0.1 ? 0 : u < 0.44 ? Math.pow((u - 0.1) / 0.34, 1.35) : u < 0.56 ? 1 : 1 - S01((u - 0.56) / 0.42);
      return [back, u < 0.44 ? S01(part(u, 0.03, 0.16)) : 1 - S01(part(u, 0.46, 0.6)), u];
    }
    function tipNow(t) {
      const [b, curl, u] = fall(), D = m.D, room = Math.max(3 * D, m.tipX - m.X0 - D * 3.2);
      const at = at0(m.tipX) + cam + (V6.motion ? D * 0.9 * Math.sin(t * 0.37) : 0) - b * room;
      for (let i = 0; i < N13; i++) ends[i] = D * Math.floor((at + D * jag[i] * (1 - 0.5 * curl)) / D) + m.K.off[i];
      return { at, b, curl, u };
    }
    function pieces(g, t, Z) {
      const { K, D, k } = m, c = C(), scr = s => s + K.X0 - c;
      const yOf = i => Math.round((K.n + 0.5) * Math.sin((i - 3) * STR));
      /* the next piece of every strand, on its way in */
      if (Z.curl < 0.2) for (const i of [8, 9, 10, 11, 0, 1, 2, 3, 4, 5, 6]) {
        const fr = ((Z.at + D * jag[i]) / D) % 1, v = part((fr + 1) % 1, 0.35, 1); if (v <= 0) continue;
        const e = ease.inOutSine(v), x = scr(ends[i] + D / 2), y = K.y(x) + yOf(i), a = (hash(i, 2, 5) - 0.5) * 1.8, d = (1 - e) * (24 + 22 * hash(i, 3, 5)) * k;
        dimer(g, x + Math.cos(a) * d + 1, y + Math.sin(a) * d + Math.sin(t * 2 + i) * (1 - e) * 2, (1 - e) * 2.4 * (hash(i, 4, 5) - 0.5) * 2, D, i > 6);
      }
      if (Z.curl > 0.02) {
        /* it frays: each strand bends outward like a horn, and its end breaks off */
        for (const i of [9, 8, 10, 7, 11, 12, 0, 6, 1, 5, 2, 4, 3]) {
          const a = (i - 3) * STR, sn = Math.sin(a), dim = Math.cos(a) < 0, len = Math.round((2.2 + 2 * hash(i, Math.floor(Z.at / D / 1.4), 6)) * Z.curl * 2), rho = D * (1.9 + 0.5 * hash(i, 1, 6)), x0 = scr(ends[i]), y0 = K.y(x0);
          for (let j = len - 1; j >= 0; j--) { const th = (j + 0.6) * (D / 2) / rho * (0.5 + 0.8 * Z.curl), out = K.n + rho * (1 - Math.cos(th)); g.spr((dim ? DARKB : BEAD)(D * 0.27, j & 1), Math.round(x0 + rho * Math.sin(th)), Math.round(y0 + out * sn)); }
        }
      }
      if (Z.u > 0.1 && Z.u < 0.95) for (let j = 0; j < 26; j++) {                        // what has come off
        const b = 0.12 + 0.32 * (j / 26), v = part(Z.u, b, b + 0.4); if (v <= 0 || v >= 1) continue;
        const room = Math.max(3 * D, m.tipX - m.X0 - D * 3.2), s0 = m.tipX - Math.pow((b - 0.1) / 0.34, 1.35) * room, sd = hash(j, 1, 9) < 0.5 ? -1 : 1, h = hash(j, 2, 9), e = ease.outQuad(v), x = s0 + D + (10 + 46 * h) * e * k, y = K.y(s0) + sd * (K.n + (8 + 50 * hash(j, 3, 9)) * e * k);
        if (v > 0.75 && (1 - v) * 4 < bay(j, 1)) continue;
        dimer(g, x, y, v * 5 * sd + j, D, j % 3 === 0);
      }
    }

    /** one round of the tube comes out, turns its open side to us, and goes back: 13 strands, and nothing in the middle.
        from: where in the frame it was cut out. That goes on to the left with the track; the round itself stays where it can be counted, clear of the lens and of the card */
    function slice(g, u, from) {
      const { K, k, D } = m, out = u < 0.5 ? ease.inOutCubic(part(u, 0.1, 0.34)) : 1 - ease.inOutCubic(part(u, 0.72, 0.92)), turn = u < 0.5 ? S01(part(u, 0.24, 0.42)) : 1 - S01(part(u, 0.66, 0.8)); if (out <= 0) return;
      const x = lerp(from, m.lookX + (m.tall ? 3 : m.low ? -7 : 0), out), y = K.y(x) - out * (K.n * 2 + (m.low ? 3 : 12 * k)) + slow(V6.t * 2, 1, 0.8) * turn, r = K.n - D * 0.3, lit = u > 0.42 && u < 0.68 ? Math.floor((u - 0.42) / 0.24 * N13) : -1, list = [];
      for (let i = 0; i < N13; i++) { const a = i * STR - Math.PI / 2; list.push([Math.cos(a), Math.sin(a), i]); }
      list.sort((p, q) => q[0] - p[0]);                                             // edge on, the ones that are deeper first
      for (const [c, s, i] of list) for (const z of turn > 0.92 ? [0] : [-1, 1]) {      // two beads deep, one behind the other once it faces us
        const X = Math.round(x + c * r * Math.sin(turn * Math.PI / 2) + z * D / 4 * Math.cos(turn * Math.PI / 2)), Y = Math.round(y + s * r), b = z > 0 || turn > 0.92 ? 1 : 0;
        g.spr(i === lit ? BEAD(D * 0.34, 2) : c > 0.2 && turn < 0.5 ? DARKB(D * 0.34, b) : BEAD(D * 0.34, b), X, Y);
      }
    }

    /* ------------------------------------------------------------ him, moving */
    const rideAt = () => { const r = m.rl + him.R - 2, a = Math.asin(clamp((m.top + him.R + 3 - load.sy) / r, m.low ? -0.2 : -0.95, m.low ? 0.5 : -0.3)); return [load.sx + Math.cos(a) * r, load.sy + Math.sin(a) * r]; };
    function mount() { riding = true; him.hold(rideAt, 'ride'); }
    function ride() {
      api.play('skeleton.me');
      if (riding) { riding = false; him.let(); him.push(m.tall ? 40 : 90, 40); if (V6.motion) him.act('cheer', 0.8); return; }
      const p = rideAt(); him.look(load.sx, load.sy);
      if (!V6.motion) { him.look(null); mount(); return; }
      him.speed = 84; him.goTo(p[0], p[1] - 3, () => { him.speed = 46; him.look(null); mount(); load.vy += 26; });
    }

    /* ---------------------------------------------------------------- think */
    function settle() { const b = gait(walk.w).body; cam = b * m.D; const p = seatOf(b); load.x = p[0]; load.y = p[1]; load.vx = load.vy = 0; load.sx = load.x - C(); load.sy = load.y; }
    function think(dt) {
      if (dt > 0.1) dt = 0.1;
      Q.think(dt); R.update(dt);
      const paused = R.i >= 0; if (paused) { idle += dt; if (!R.on && idle > (R.i === 2 ? 7 : 24) && !S.kinesin.on) R.reset(true); }
      if (V6.motion && !paused) walk.w += dt / TS;
      const b = gait(walk.w).body;
      if (!V6.motion) { cam = b * m.D; const p = seatOf(b); load.x = p[0]; load.y = p[1]; load.vx = load.vy = 0; return; }
      if (dt > 0) {
        cam += (b * m.D - cam) * (1 - Math.exp(-(paused ? 0.9 : 1.5) * dt));
        /* the bubble hangs on its stalk like a balloon: pulled, late, and it swings */
        const p = seatOf(b), n = 2, h = dt / n; for (let i = 0; i < n; i++) { load.vx += ((p[0] - load.x) * 34 - load.vx * 4.2) * h; load.vy += ((p[1] - load.y) * 40 - load.vy * 4.6) * h; load.x += load.vx * h; load.y += load.vy * h; }
        dyn.forEach((d, i) => { const f = Q.on.dynein; walkDyn(d, dt, f && (f.i === i || f.j === i) && f.u < 0.85); if (seenAt(d) < -48) moveDyn(d, m.span); });
      }
    }
    /** in the frame, with what the swing and the swap add */
    function loadNow(t) {
      const c = C(); load.sx = load.x - c + slow(t * 1.7, 1, 1.1); load.sy = load.y + slow(t * 1.9, 3, 0.9);
      const u = Q.u('cargo'); load.old = load.next = null;
      if (u >= 0 && V6.motion) {
        const a = S01(part(u, 0.02, 0.42)), b = ease.outCubic(part(u, 0.3, 0.86)), f = Q.on.cargo, set = u > 0.86 ? Math.sin((u - 0.86) / 0.14 * Math.PI) * 2.5 : 0;
        load.old = u < 0.42 ? [f.from, load.sx + a * a * (m.W * 0.55), load.sy - a * (m.rl * 1.4 + 40)] : null;
        load.next = [f.to, load.sx - (1 - b) * (m.X0 + m.rl * 1.6), load.sy - Math.sin(b * Math.PI) * 12 - (1 - b) * 14 + set];
      }
      return load;
    }

    /* ---------------------------------------------------------------- frame */
    let near = null;
    function front() { near = A.crowd({ W: m.W + 40, H: m.H, n: m.low ? 4 : m.tall ? 9 : 7, seed: 51, r: [5, 10], amp: 2.4, ramp: ramp(SL[0], SL[0], SL[1], SL[1], SL[2]), only: (x, y) => y > m.K.y(x - 20) + m.K.n + (m.tall ? 90 : 16) }); }
    function frame(g, t, dt) {
      think(dt); loadNow(t); him.update(dt, t);
      const c = cam, { K, K2, k } = m;
      sea.draw(g, t, c * 0.25, 0);
      wrapped(g, far[0], -c * 0.22); wrapped(g, far[1], -c * 0.36); for (const q of m.mid) q.draw(g, t, c * 0.45, 0);
      if (m.K3) {                                                                      // farther off, where the tall frame has room for it
        const K3 = m.K3, c3 = Math.round(c * 0.36); drawTrack(g, K3, c3, null, null);
        for (let i = 0; i < 2; i++) { const L = m.W + 60, s = V6.motion ? t * 11 : 40, x = ((s - c3 + i * L * 0.55 + 90) % L + L) % L - 30, y = K3.y(x) - K3.n, st = Math.floor(t * 2.2 + i) & 1, V = ramp(LN[3], TP.music[0], TP.music[0], TP.music[1], TP.music[1]); A.tube(g, [[x, y - 7], [x - 2 + st * 4, y]], { w: 2, ramp: V, ink: INK }); A.tube(g, [[x, y - 7], [x + 2 - st * 4, y]], { w: 2, ramp: V, ink: INK }); g.spr(A.vesicle(9, { ramp: i ? ramp(TP.build[0], TP.build[0], TP.build[1], TP.build[1], TP.build[2]) : ramp(TP.rink[0], TP.rink[0], LY[0], LY[0], LY[1]), load: ramp(FL[0], FL[0], FL[1], FL[1], FL[2]), seed: i }), Math.round(x), Math.round(y - 15 + slow(t * 2, i, 0.8))); }
      }
      /* the track behind, and who walks on it */
      drawTrack(g, K2, C2(), null, null);
      dyn.forEach((d, i) => drawDyn(g, d, t, S.dynein.on && i === lastD));
      /* the motor on the far side of the load, half a step off */
      const B = m.load, L = load, lx = L.sx, ly = L.sy, hook = [lx - 2 * k, ly + m.rl + 1];
      if (!m.low) motor(g, walk.w + 0.5, { dim: true, dx: Math.round(m.D * 2.1), dy: -3, tx: lx + m.rl * 0.48, ty: ly + m.rl * 0.86 });
      if (L.old) drawLoad(g, B[L.old[0]], L.old[1], L.old[2], t, false);
      if (L.next) drawLoad(g, B[L.next[0]], L.next[1], L.next[2], t, S.cargo.on); else drawLoad(g, B[L.kind], lx, ly, t, S.cargo.on);
      /* the great track, its free end */
      const Z = tipNow(t), f = Q.on.track, u = f ? f.u : -1, open = u < 0 ? 0 : u < 0.2 ? S01(u / 0.2) : u > 0.84 ? 1 - S01((u - 0.84) / 0.16) : 1;
      if (S.track.on || S.tip.on) glow(g, Z);
      drawTrack(g, K, C(), ends, f ? { mid: f.mid, half: m.D * 2.2, open } : null);
      if (f) slice(g, u, f.mid + K.X0 - C());
      pieces(g, t, Z);
      whole(g, sh, m.X0 - sh.W / 2 + 2, m.Y0 - K.n - sh.H + 12, S.kinesin.on, s => { m.last = motor(s, walk.w, { tx: hook[0], ty: hook[1] }); });
      fuel(g, walk.w);
      near.draw(g, t, c * 1.25, 0);
      him.draw(g, { outline: S.me.on ? CREAM : null });
      way.draw(g, t);
      seat(Z);
      H.frame();
    }
    /** the cream line of the track, or of its end only */
    function glow(g, Z) { const { K, W } = m, e = K.X0 - C() + Z.at + m.D * 3; for (let x = S.track.on ? 0 : Math.round(e - m.D * 6); x < Math.min(W, e); x++) for (const s of [-1, 1]) g.p(x, K.y(x) + s * (K.n + 2), CREAM); }
    function seat(Z) {
      const { K, k, D } = m, box = (s, x, y, w, h, show) => { w = Math.round(w); h = Math.round(h); s.seat(Math.round(clamp(x, w / 2 + 1, m.W - w / 2 - 1)), Math.round(clamp(y, h / 2 + 1, m.H - h / 2 - 1)), w, h, show); };
      const j = m.last.joint, y0 = load.sy + m.rl; box(S.kinesin, j[0], (y0 + K.y(j[0]) - K.n) / 2 + 2, 32 * k, K.y(j[0]) - K.n - y0 + 6);
      box(S.cargo, load.sx, Math.max(load.sy, m.top + 8), m.rl * 1.5, m.rl * 1.4);
      box(S.track, m.lookX, K.y(m.lookX), 54 * k, K.n * 2 + 4);
      const e = K.X0 - C() + Z.at; box(S.tip, e + 2, K.y(e), 40 * k, K.n * 2 + 8);
      /* the button is on the one whose way back shows best. The one under the pointer or a finger keeps it; the one that only has the focus or the card, as long as its way is open */
      if (held > 0) held--;
      if (!Q.on.dynein && !held && !(S.dynein.on && openWay(dyn[lastD]) > 0.5)) { let best = -1; dyn.forEach((d, i) => { const v = openWay(d) + (i === lastD ? 0.1 : 0); if (v > best) { best = v; lastD = i; } }); }
      const d = dyn[lastD], x = d.s + m.K2.X0 - C2(); box(S.dynein, clamp(x + 3, 14, m.W - 14), m.K2.y(x) - m.K2.n - 16 * m.k2, 30 * m.k2, 40 * m.k2);
      const b = him.box(); S.me.seat(b.x, b.y, b.w, b.h, !him.hidden);
    }
    const inBox = (s, x, y, p) => x >= s.x - p && y >= s.y - p && x < s.x + s.w + p && y < s.y + s.h + p;
    const H = A.shapes(api, [
      { S: S.kinesin, has: (x, y) => inBox(S.kinesin, x, y, 0) && y > load.sy + m.rl - 2 },
      { S: S.cargo, has: (x, y) => Math.hypot(x - load.sx, y - load.sy) <= m.rl + 1 },
      { S: S.tip, has: (x, y) => x > S.tip.x - 4 && x < S.tip.x + S.tip.w + 10 && Math.abs(y - m.K.y(x)) < m.K.n + 5 },
      { S: S.track, has: (x, y) => x <= S.tip.x && Math.abs(y - m.K.y(x)) <= m.K.n + 1 },
      { S: S.dynein, has: (x, y) => { for (let i = 0; i < dyn.length; i++) { const X = dyn[i].s + m.K2.X0 - C2(), Y = m.K2.y(X) - m.K2.n; if (Math.abs(x - X - 3) < 18 * m.k2 && y < Y + 4 && y > Y - 44 * m.k2) { if (!Q.on.dynein) { lastD = i; held = 10; } return true; } } return false; } }
    ]);
    return {
      layout, frame,
      pointer(e) { if (!m || H.pointer(e)) return; if (e.type !== 'down' || e.ui || (e.ev && e.ev.button)) return; if (riding) { riding = false; him.let(); } him.look(e.x, e.y); him.goTo(e.x, e.y, () => him.look(null)); },
      key(ev) { const r = him.key(ev); if (r && riding) riding = false; return r; }, keyup: ev => him.keyup(ev),
      enter() { Q.clear(); R.reset(true); idle = 0; riding = false; him.leave(); him.at(m.me[0], m.me[1]); settle(); },
      leave() { Q.clear(); R.reset(true); H.clear(); riding = false; him.leave(); },
      rect(to) { if (!m) return null; if (to === 'cell' || to === 'slide' || to === 'lab') return way.rect(); return { x: m.X0 - 20, y: m.Y0 - 20, w: 40, h: 40 }; },
      _st: () => ({ m, him, fx: Q.last, Q, R, S, H, walk, load, dyn, cam })
    };
  } });
})();
