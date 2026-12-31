'use strict';
/* v6 · micro-energy.js: where the cell's energy is made and where it is spent
   (round eight): 'mito', between the folds of a mitochondrion, and 'membrane', the
   cell's own skin. Facts: REFERENCES.md, "Round eight: the cell".

   MITO. About 0.25 nanometers a pixel at the membrane. The crowded side (the space inside
   a fold, open to the space between the two skins) is above, the matrix below,
   and that never changes. What has to stay true:
   - The chain runs I, III, IV. Each pumps from the matrix up into the crowded side:
     4, 4 and 2 protons for two electrons. There is no complex II here, which pumps none.
   - The small carriers: one goes inside the membrane from I to III; cytochrome c goes along
     the crowded side from III to IV, with one electron at a time.
   - Two electrons make one water; an oxygen molecule needs four for its two. So IV keeps
     the other half until the next two come (half). The water goes off into the matrix, to the
     large one that waits there: the way on to 'water' (micro-bang.js).
   - ATP synthase sits on the sharp edge of the fold, in pairs that lean apart, their
     arms (the peripheral stalks) between them. Its head is in the matrix.
     The ring has 8 parts, and the ring and the bent stalk turn. Head and arm do not.
   - Protons get on from the crowded side, ride almost all the way round and get off
     into the matrix. Seen from the side with the head down, the near face goes from
     right to left. A turn: 8 protons in, 3 ATP out.
   - The loop of DNA has 37 rungs, one for each gene.
   Everything in the synthase goes by one number, ph (turns): protons on their way in and
   out, the pockets, the ATP that has left. So it can be fast, slow or still and is
   never wrong. The front one of the head's six parts is cut away, to show the stalk.

   MEMBRANE. The cut edge of a sheet of lipids, and its upper face going back to a
   horizon. Outside the cell is above (lighter), inside is below (darker). The pump and the
   channel are drawn far too large beside the pit; the ions far too large beside both.
   - 3 sodium go out, 2 potassium come in, one ATP is split on the inside. The pump is never
     open to both sides at once.
   - Sodium comes in through the channel: down its slope, nobody pays for it.
   - Clathrin is on the inside, sugar chains are on the outside. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.micro || !V6.micro.art || !V6.micro.me) return;
  const N = V6.micro, A = N.art, { HUE, PART, TONE, INK, CREAM, WHITE, TAU, ramp, noise } = A;
  const { col, bay, hash, clamp, lerp, rng, ease } = V6, P = V6.PAL, SL = P.slate, PL = P.plum, FL = P.flame, LN = P.ladder.night, LD = P.ladder.dusk, TP = P.topic;

  /* ------------------------------------------------- what both places share */
  const S1 = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  const part = (u, a, b) => clamp((u - a) / (b - a), 0, 1);                       // how far through the stretch a..b
  const mix = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  const near = a => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
  /** he lets go. With motion off the kit leaves him in the pose he was held in, so he is told to float */
  const free = him => { him.let(); if (!V6.motion) him.act('float', 0.1); };
  const slow = (t, ph, a) => a * (Math.sin(t * 0.31 + ph) + 0.5 * Math.sin(t * 0.53 + ph * 2.1));
  /** a thing with a front: its middle x, y, its turn a (0: its v axis points down the screen) */
  function spotAt(x, y, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return { x, y, a, c, s, at: (u, v) => [x + u * c - v * s, y + u * s + v * c], back: (X, Y) => [(X - x) * c + (Y - y) * s, -(X - x) * s + (Y - y) * c] };
  }
  /** a lumpy shape from parts [u, v, r, z] in a thing's own axes, sized k, turned a */
  function lumps(key, parts, k, a, R, o) {
    a = Math.round(a * 100) / 100; k = Math.round(k * 100) / 100;
    return A.memo(['en', key, k, a].join(), () => { const c = Math.cos(a), s = Math.sin(a); return A.blob(Object.assign({ parts: parts.map(p => [(p[0] * c - p[1] * s) * k, (p[0] * s + p[1] * c) * k, p[2] * k, (p[3] || 0) * k]), ramp: R, lump: 0.35, join: 1.4 * k, dith: k < 0.7 ? 0 : 0.3, seed: 3 }, o)); });
  }
  /** a Surface cut down to what is on it, its middle kept */
  function trim(s) {
    let x0 = s.W, y0 = s.H, x1 = -1, y1 = -1;
    for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) if (s.buf[y * s.W + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
    const o = new V6.Surface(Math.max(1, x1 - x0 + 1), Math.max(1, y1 - y0 + 1)); o.blit(s, -x0, -y0); o.ax = s.ax - x0; o.ay = s.ay - y0; return o;
  }
  const spark = (g, x, y, r, c) => { x = Math.round(x); y = Math.round(y); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.p(x + a * r, y + b * r, c || WHITE); };
  /** every lipid of a membrane by itself: a round head and two tails that are never quite straight.
      o = { w, d: a head's px, sp: px between two, ramp, tail: [gap, dark, light], t, from, to, tint(i, side) -> ramp or null, move(i, side) -> px along or 0 } */
  const HEADS = new Map(), BALL = { 2: ['ab', 'bc'], 3: ['.a.', 'abc', '.c.'], 4: ['.ab.', 'abbc', 'bbce', '.ce.'], 5: ['.aab.', 'aabbc', 'abbbc', 'bbbce', '.cee.'], 6: ['..aa..', '.aabb.', 'aabbbc', 'abbbcc', '.bbcc.', '..ce..'] };
  function head(d, R) {
    const k = d + ':' + R[0] + ':' + R[R.length - 1]; let s = HEADS.get(k); if (s) return s;
    const m = R.length - 1;
    s = V6.sprite(BALL[d], { a: R[m], b: R[Math.max(0, m - 1)], c: R[Math.max(0, m - 2)], e: R[Math.max(0, m - 3)] });
    s.ax = d >> 1; s.ay = d >> 1; HEADS.set(k, s); return s;
  }
  function band(g, C, w, d, T, a, b) {
    const h = w / 2 - d * 0.6;
    for (let i = a; i < b; i++) { const X = C.x[i], Y = C.y[i], nx = C.nx[i], ny = C.ny[i]; for (let q = -h; q <= h; q += 0.5) g.p(X + nx * q + 0.5, Y + ny * q + 0.5, T); }
  }
  function bilayer(g, C, o) {
    const w = o.w, d = o.d, sp = o.sp, h = w / 2, T = o.tail, t = o.t || 0, a = clamp(Math.floor((o.from || 0) / C.step), 0, C.n - 1), b = o.to === undefined ? C.n : clamp(Math.floor(o.to / C.step), 0, C.n), n0 = Math.ceil((a * C.step) / sp - 0.5), n1 = Math.floor((b * C.step) / sp - 0.5);
    if (o.fill !== false) band(g, C, w, d, T[0], a, b);
    const deep = h - d * 0.8;
    for (const side of [-1, 1]) for (let i = n0; i <= n1; i++) {
      const s = (i + 0.5) * sp + (o.move ? o.move(i, side) : 0), j = clamp(Math.round(s / C.step), 0, C.n - 1), X = C.x[j], Y = C.y[j], nx = C.nx[j], ny = C.ny[j], ph = hash(i, side, 7) * 6.3, hot = o.hot && o.tint(i, side) === o.hot ? o.hot : null, c = hot ? hot[3] : hash(i, side, 9) > 0.5 ? T[2] : T[1], c2 = hot ? hot[2] : T[1];
      for (const f of [-1, 1]) for (let z = 0; z < deep - 0.6; z += 0.8) { const q = side * (deep - z), v = f * Math.min(1.2, d * 0.28) + 0.8 * Math.sin(z * 0.8 + ph + f + t * 1.3) * (z / deep); g.p(X + nx * q - ny * v + 0.5, Y + ny * q + nx * v + 0.5, f < 0 ? c : c2); }
    }
    for (const pass of o.hot ? [0, 1] : [0]) for (const side of [-1, 1]) for (let i = n0; i <= n1; i++) {
      const hot = o.hot && o.tint(i, side) === o.hot; if (!hot !== !pass) continue;                       // the marked one last, in front of those it passes
      const m = o.move ? o.move(i, side) : 0, s = (i + 0.5) * sp + m, j = clamp(Math.round(s / C.step), 0, C.n - 1), q = side * (h - d / 2 + 0.5 * Math.sin(t * 1.1 + hash(i, side, 7) * 6.3) + (m ? (hot ? 2 : -0.6) : 0)), X = Math.round(C.x[j] + C.nx[j] * q), Y = Math.round(C.y[j] + C.ny[j] * q), R = (o.tint && o.tint(i, side)) || o.ramp;
      if (o.ink) { g.r(X - (d >> 1), Y - (d >> 1) + 1, d, d - 1, o.ink); g.r(X - (d >> 1) + 1, Y - (d >> 1), d - 1, d + 1, o.ink); }
      g.spr(head(d, R), X, Y);
    }
  }
  /* ATP between the kit's two sizes: its base and sugar, and its phosphates in a row */
  const BASE = ramp(HUE.teal[2], HUE.teal[3], HUE.teal[4]), PHO = ramp(FL[1], FL[3], FL[4]);
  const atpArt = n => A.memo('en-atp' + n, () => {
    const s = new V6.Surface(5 + n * 4, 6), put = (x, y, c) => { V6.sprite(['.ab.', 'abbc', 'bbbc', '.cc.'], { a: c[2], b: c[1], c: c[0] }).buf.forEach((v, i) => { if (v) s.p(x + i % 4, y + (i >> 2), v); }); };
    for (let i = n - 1; i >= 0; i--) put(5 + i * 4, 1, PHO); s.r(1, 0, 4, 6, BASE[1]); s.r(0, 1, 6, 4, BASE[1]); s.hl(1, 0, 3, BASE[2]); s.vl(0, 1, 3, BASE[2]); s.p(1, 1, BASE[2]); s.hl(2, 5, 3, BASE[0]); s.vl(5, 2, 3, BASE[0]);
    const q = V6.outlined(s, INK); q.ax = q.W >> 1; q.ay = q.H >> 1; return q;
  });
  const phosArt = () => A.memo('en-pi', () => { const q = V6.sprite(['.ab.', 'abbc', 'bbbc', '.cc.'], { a: PHO[2], b: PHO[1], c: PHO[0] }, { outline: INK }); q.ax = q.ay = 3; return q; });

  /* ====================================================================== mito
     plans, in shares of the frame: skin: the membrane [u, v] of the free part;
     where along it (its u) each complex stands; k: the size of the synthase,
     kc: of the chain */
  const M_WIDE = {
    skin: [[-0.05, 0.3], [0.1, 0.33], [0.24, 0.375], [0.4, 0.38], [0.52, 0.425], [0.625, 0.465], [0.72, 0.44], [0.8, 0.33], [0.85, 0.13], [0.875, -0.12], [0.885, -0.3]],
    hero: 0.625, k: 1, chain: [0.135, 0.315, 0.455], kc: 1, twin: [0.79, -0.98], dna: [0.15, 0.835, 25, 15], oxygen: [0.455, 0.7], protons: [0.6, 0.17], me: [0.9, 0.83], big: 13, water: [0.295, 0.69]
  };
  const M_TALL = {
    skin: [[-0.08, 0.21], [0.1, 0.27], [0.3, 0.36], [0.46, 0.435], [0.6, 0.465], [0.74, 0.43], [0.84, 0.33], [0.88, 0.2], [0.9, 0.05], [0.91, -0.15]],
    hero: 0.61, k: 1.3, chain: [0.13, 0.295, 0.415], kc: 0.86, twin: [0.86, -1.15], dna: [0.3, 0.9, 34, 21], oxygen: [0.2, 0.6], protons: [0.58, 0.27], me: [0.2, 0.745], big: 17, water: [0.385, 0.705]
  };
  const M_LOW = {
    skin: [[-0.05, 0.02], [0.15, 0.04], [0.35, 0.08], [0.52, 0.13], [0.66, 0.16], [0.76, 0.12], [0.85, -0.1], [0.9, -0.4], [0.92, -0.8]],
    hero: 0.66, k: 0.54, chain: [0.26, 0.42, 0.53], kc: 0.62, twin: null, dna: [0.115, 0.83, 14, 7], oxygen: [0.47, 0.83], protons: [0.62, -0.24], me: [0.89, 0.55], big: 6, water: [0.33, 0.77]
  };

  N.place('mito', { up: 'cell', create(api) {
    const him = N.me({ R: 16, facing: -1 }), way = A.way(api), W0 = api.words.spots, BL = HUE.blue, VI = HUE.violet, TE = HUE.teal;
    let m = null, ground = null, wet = null, dry = null, over = null, key = '', ph = 0.3, fx = null, was = V6.motion, half = 0, idle = 0, spin = 0, turnD = 0;
    const S = {
      up: way.S, me: api.spot('me', { on: () => begin('me') }), chain: api.spot('chain', { on: () => { const ran = R.on; calm(); R.next(); if (!ran) api.play('mito.chain', { step: R.i }); } }),
      protons: api.spot('protons', { on: () => begin('protons') }), synthase: api.spot('synthase', { on: () => begin('synthase') }), oxygen: api.spot('oxygen', { on: () => begin('oxygen') }), dna: api.spot('dna', { on: () => begin('dna') }),
      water: api.spot('water', { travel: true, on: () => api.go('water') })
    };

    /* -------------------------------------------------------------- the plan */
    function layout(l) {
      way.layout(l); him.fit(l);
      const { W, H, top, bot, fh, tall } = l;
      if (m && m.W === W && m.H === H && m.top === top && m.px === l.px) return;
      const low = fh < 110 && !tall, Q = tall ? M_TALL : low ? M_LOW : M_WIDE, k = (low ? clamp(fh / 55, 0.9, 1.3) : tall ? clamp(Math.min(W / 195, fh / 379), 0.8, 1.2) : clamp(Math.min(fh / 178, W / 300), 0.8, 1.35)), old = m;
      const at = (u, v) => [Math.round(W * u), Math.round(top + (bot - top) * v)];
      m = { W, H, px: l.px, top, bot, tall, low, Q, at, k: Q.k * k, kc: Q.kc * k, s: k };
      const C = m.C = A.curve(Q.skin.map(q => [W * q[0], top + (bot - top) * q[1]]));
      m.w = low ? 11 : Math.round(16 * Math.min(1.15, k)); m.d = low ? 3 : 4; m.sp = low ? 3 : 4;
      m.edge = new Float32Array(W + 1).fill(-99); for (let i = 0; i < C.n; i++) { const x = Math.round(C.x[i]); if (x >= 0 && x <= W) m.edge[x] = Math.max(m.edge[x], C.y[i]); }
      m.on = u => { const x = u * W; for (let i = 0; i < C.n; i++) if (C.x[i] >= x) return i; return C.n - 1; };
      const z = (u, turn) => { const i = m.on(u), a = turn === undefined ? Math.atan2(C.nx[i], -C.ny[i]) : turn, q = spotAt(Math.round(C.x[i]), Math.round(C.y[i]), a); q.arc = i * C.step; return q; };
      m.hero = z(Q.hero, 0); m.twin = Q.twin && z(Q.twin[0], Q.twin[1]); m.I = z(Q.chain[0]); m.III = z(Q.chain[1]); m.IV = z(Q.chain[2]);
      m.ox = at(...Q.oxygen); m.pro = at(...Q.protons); m.wat = at(...Q.water); m.dna = at(Q.dna[0], Q.dna[1]).concat(Q.dna[2] * k, Q.dna[3] * k);
      bake();
      const p = at(...Q.me); if (!old || him.busy) him.at(p[0], p[1]); else him.at(him.x / old.W * W, him.y / old.H * H);
      S.chain.side(tall ? 'bottom' : 'right'); S.synthase.side(tall ? 'top' : 'left'); S.protons.side(tall ? 'bottom' : low ? 'left' : 'left'); S.oxygen.side(tall ? 'bottom' : 'right'); S.dna.side(tall ? 'top' : 'right'); S.water.side(tall ? 'right' : low ? 'top' : 'left');
    }
    const crowded = (x, y) => { x = clamp(Math.round(x), 0, m.W); return y < m.edge[x]; };            // on the side where the protons are

    function bake() {
      const { W, H, C, k, kc } = m;
      dry = A.water(W, H, 'mito', { seed: 9, light: m.tall ? [0.3, 0.55] : [0.42, 0.62], bright: 0.12, crowd: 0 });
      wet = A.water(W, H, 'mito', { seed: 23, light: [0.45, 0.3], bright: 0.1, crowd: 0, tones: [P.deep, PL[1], P.flameDeep, P.flameDeep, P.flameDeep, TP.shared[0]] });
      ground = new V6.Surface(W, H); over = new V6.Surface(W, H); key = '';
      far(); crowdOf(); skin();
      m.sI = lumps('I', PARTS.I, kc, m.I.a, VI.slice(0, 5), { seed: 4 }); m.sIII = lumps('III', PARTS.III, kc, m.III.a, VI.slice(0, 5), { seed: 7 }); m.sIV = lumps('IV', PARTS.IV, kc, m.IV.a, VI.slice(0, 5), { seed: 11 });
      for (const q of ['I', 'III', 'IV']) { m['r' + q] = A.rim(m['s' + q], 1); m['l' + q] = lumps(q + '+', PARTS[q], kc, m[q].a, VI.slice(1), { seed: { I: 4, III: 7, IV: 11 }[q] }); }
      m.M = machine(m.hero, k, 0); m.T = m.twin && machine(m.twin, k * 0.94, 1);
    }

    /* the crowd of the matrix, and folds of the same skin farther off */
    const DIMP = ramp(FL[0], FL[1]);
    const HAZE = ramp(P.flameDeep, TP.shared[0], FL[0], TP.shared[1], TP.shared[1], FL[1]);
    function fold(s, pts, w) {
      const C = A.curve(pts), n = w * 0.5;
      const ring = []; for (let i = 0; i < C.n; i += 6) ring.push([C.x[i] + C.nx[i] * n, C.y[i] + C.ny[i] * n]);
      const e = C.n - 1, a = Math.atan2(C.ny[e], C.nx[e]); for (let j = 1; j < 6; j++) { const b = a + j / 6 * Math.PI; ring.push([C.x[e] + Math.cos(b) * n, C.y[e] + Math.sin(b) * n]); }
      for (let i = C.n - 1; i >= 0; i -= 6) ring.push([C.x[i] - C.nx[i] * n, C.y[i] - C.ny[i] * n]);
      for (let i = 0; i < C.n; i++) for (let q = -n; q <= n; q += 0.5) s.p(C.x[i] + C.nx[i] * q, C.y[i] + C.ny[i] * q, HAZE[0]);
      s.ell(Math.round(C.x[e]), Math.round(C.y[e]), Math.round(n), Math.round(n), HAZE[0]);
      const E = A.curve(ring); A.sheet(s, E, { w: 5, ramp: HAZE.slice(1, 5), tail: [HAZE[0], HAZE[1], HAZE[1]], ink: HAZE[0] });
      /* the pairs on its edge, and along it, too far away to be more than heads on stalks */
      const mid = E.n >> 1;
      for (const o of [-9, 9]) { const i = mid + Math.round(o / E.step), nx = -E.nx[i], ny = -E.ny[i], x = E.x[i], y = E.y[i], f = (E.x[i] - C.x[e]) * nx + (E.y[i] - C.y[e]) * ny > 0 ? 1 : -1; for (let q = 2; q < 9; q++) s.p(x + nx * f * q, y + ny * f * q, HAZE[4]); s.spr(A.blob({ parts: [[0, 0, 4]], ramp: HAZE.slice(1), lump: 0, dith: 0, outline: HAZE[0] }), Math.round(x + nx * f * 11), Math.round(y + ny * f * 11)); }
          }
    function far() {
      const { W, H, tall, low } = m, s = m.far = new V6.Surface(W, H), F = (list, w) => list.forEach(p => fold(s, p.map(q => m.at(q[0], q[1])), w));
      if (tall) F([[[0.52, 1.1], [0.62, 0.98], [0.8, 0.87], [0.93, 0.8]], [[-0.1, 0.56], [0.02, 0.6], [0.1, 0.67]], [[1.12, 0.62], [0.98, 0.64], [0.9, 0.69]]], 13);
      else if (low) F([[[0.33, 1.4], [0.31, 1], [0.3, 0.72]], [[1.05, 1.25], [0.94, 1.1], [0.84, 0.96]]], 10);
      else F([[[0.33, 1.25], [0.31, 1.0], [0.36, 0.83], [0.34, 0.7]], [[0.86, 1.2], [0.8, 1.02], [0.765, 0.84]], [[1.1, 0.55], [1.0, 0.6], [0.95, 0.63]]], 13);
      const b = s.buf; for (let i = 0; i < b.length; i++) if (b[i] && crowded(i % W, (i / W) | 0)) b[i] = 0;
      /* the other wall of our fold, behind the crowd: the same machines again, seen from the side of the ring. The synthases in pairs, in a row */
      const w2 = m.wall = new V6.Surface(W, H), k = m.s * (low ? 0.6 : 1), D = ramp(P.flameDeep, TP.shared[0], TP.shared[0], FL[0]);
      const rose = (x, y, r, f) => { w2.ell(Math.round(x), Math.round(y), Math.round(r + 1.6), Math.round(r + 1.6), D[0]); for (let j = -r - 2; j <= r + 2; j++) for (let i = -r - 2; i <= r + 2; i++) { const d = Math.hypot(i, j), a = (Math.atan2(j, i) + f) / TAU * 8, q = Math.abs(a - Math.round(a)); if (d > r * 0.42 && d < r * (1.02 - q * 0.5)) w2.p(x + i, y + j, q > 0.4 ? D[0] : -(i + j) > r * 0.5 ? D[3] : D[2]); } };
      const n = tall ? 7 : 8; for (let i = 0; i < n; i++) { const p = tall ? [lerp(0.2, 0.86, (i % 4) / 3) * W, m.at(0, i < 4 ? 0.05 + i * 0.018 : 0.2)[1]] : [lerp(0.13, 0.84, i / (n - 1)) * W, m.at(0, low ? -0.45 : 0.02)[1] + 7 * Math.sin(i * 1.1) * k]; rose(Math.round(p[0] - 8 * k), Math.round(p[1]), Math.round(6 * k), i); rose(Math.round(p[0] + 7 * k), Math.round(p[1] + 7 * k), Math.round(6 * k), i * 2.2); }
      const r2 = rng(8); for (let i = 0; i < (tall ? 12 : 9); i++) { const x = r2() * W, y = m.at(0, low ? -0.25 : 0.13)[1] + (r2() - 0.2) * (tall ? 60 : 26) * k; w2.spr(A.blob({ r: 6 * k, n: 5, seed: i + 3, ramp: ramp(D[1], D[2], D[2], D[3]), lump: 0.4, dith: 0, outline: D[0] }), Math.round(x), Math.round(y)); }
    }
    function crowdOf() {
      const { W, H, w, s: sc, low, kc } = m, clear = (x, y, d) => { const q = m.hero; return Math.abs(x - q.x) > 30 * m.k + d || y < q.y; };
      const out = (x, y) => !crowded(x, y - w * 0.5 - 6) && clear(x, y, 0);
      m.dots = A.crowd({ W, H, n: Math.round(W * H / 330), seed: 5, r: [1, 2.6], ramp: ramp(TP.shared[0], TP.shared[1], FL[1], LD[3]), only: out });
      m.dots2 = A.crowd({ W, H, n: Math.round(W * H / 2600), seed: 15, r: [5, 7.5], amp: 1.2, ramp: ramp(TP.shared[0], LD[2], TP.shared[1], LD[3]), only: out });
      /* protons, three deep: dim ones far back, small ones, and near ones with their plus. The nearer to the skin, the closer they stand */
      const R = rng(31), far3 = m.dim = [], small = m.small = [], near2 = m.near = [], big = m.big = [], apart = (list, x, y, d) => list.every(p => Math.hypot(p.x - x, p.y - y) > d);
      const fill = (list, n, d, y0, pad, pull) => { for (let i = 0; i < n * 30 && list.length < n; i++) { const x = R() * W, e = m.edge[Math.round(x)] - w * 0.5 - pad, y = lerp(y0, e, Math.pow(R(), pull)); if (e < y0 + 4 || (pad > 2 && [[m.I, 27], [m.III, 21], [m.IV, 15]].some(q => Math.abs(x - q[0].x) < q[1] * kc && y > q[0].y - (q[0] === m.III ? 46 : 38) * kc)) || !apart(list, x, y, d * (1.5 - 0.6 * clamp(y / e, 0, 1)))) continue; list.push({ x, y, a: R() * 6, b: R() * 6, u: 0.8 + R() * 0.7 }); } };
      const area = m.edge.reduce((a, e) => a + Math.max(0, e), 0);
      fill(far3, Math.round(area / 85), 5, -2, 2, 0.8); fill(small, Math.round(area / 130), 6, -2, 3, 0.7);
      const [px, py] = m.pro, [bw, bh] = [low ? 62 : 104, low ? 24 : 50];
      for (let i = 0; i < 6000 && big.length < m.Q.big; i++) { const x = px + (R() - 0.5) * bw * sc, y = py + (R() - 0.5) * bh * sc; if (!crowded(x, y + w * 0.5 + 8) || y < m.top - (low ? 26 : -6) || !apart(big, x, y, low ? 7 : 11)) continue; big.push({ x, y, a: R() * 6, b: R() * 6, u: 0.7 + R() * 0.6 }); }
      if (!low) { const all = []; fill(all, Math.round(area / 620), 15, m.top - 14, 7, 0.55); for (const p of all) if (apart(big, p.x, p.y, 12)) near2.push(p); }
    }
    /** the skin itself, once: it hardly moves in here (its heads do: see frame) */
    function skin() { m.lip = { w: m.w, d: m.d, sp: m.sp, ramp: ramp(FL[0], FL[1], FL[2], FL[3], FL[4]), tail: ramp(P.flameDeep, FL[0], FL[1]), ink: INK, tint: (i, s) => (hash(i, s, 3) > 0.9 ? HUE.rose.slice(1) : hash(i, s, 4) > 0.93 ? LILAC : null) }; }
    const LILAC = VI.slice(1);

    /* --------------------------------------------- the pictures of the chain
       parts [along the membrane, into the matrix, radius]. I is an L: its long arm
       is out in the matrix, at the end nearer to III; III is two of the same side by side; IV is the smallest */
    const PARTS = {
      I: [[-21, -4, 6.5], [-21, 4, 6.5], [-12, -4, 7], [-12, 5, 6.5], [-3, -5, 6.5], [-3, 5, 7], [7, -4, 7], [8, 5, 7.5], [13, 13, 7.5], [16, 21, 8], [18, 30, 7.5], [22, 37, 7], [13, 32, 5.5]],
      III: [[-7, -12, 4.5], [8, -13, 4.5], [-5, -5, 5.5], [5, -5, 5.5], [-6, 3, 6], [6, 3, 6], [-9, 13, 8], [8, 14, 7.5], [-6, 23, 7], [7, 22, 7.5], [0, 17, 7, -2]],
      IV: [[-7, -11, 5], [3, -9, 6.5], [-5, -1, 7], [6, 0, 7.5], [-2, 9, 7], [8, 9, 5.5]]
    };
    const FES = [[21, 38], [18, 31], [16, 24], [14, 17], [12, 9], [10, 2]];                          // the way of the electrons through I's arm
    const LIFT = [-20, -11, -2, 7];                                                                     // its four pumps

    /* ------------------------------------------------ ATP synthase
       axes: u across, v from the middle of the membrane into the matrix */
    function machine(z, k, dim) {
      const R0 = dim ? [BL.slice(0, 4), BL.slice(1, 5)] : [BL.slice(0, 5), BL.slice(1, 6)], o = { lump: 0.25, dith: k < 0.7 ? 0 : 0.35 };
      const lobe = (n, list, sg, R, q) => lumps('F' + n + dim, list.map(p => [p[0] * sg, p[1], p[2], q]), k, z.a, R, o);
      const NEAR = [[10.5, -13, 7.2], [14.5, -5, 9.4], [15.4, 4, 9.8], [12, 13, 8.6], [6.5, 19, 5.6]], SIDE = [[9, -17, 6.5], [18.5, -8, 7], [20, 3, 7.4], [16, 13, 7]], BACK = [[0, -12, 9], [0, 0, 11], [0, 12, 9], [0, 19, 6]];
      const Mx = { z, k, dim, sg: dim ? -1 : 1, back: lobe('b', BACK, 1, R0[0].slice(0, 4), 0), sides: [lobe('l', SIDE, -1, R0[0].slice(0, 4), 0), lobe('r', SIDE, 1, R0[0].slice(0, 4), 0)], front: [lobe('L', NEAR, -1, R0[1], 4), lobe('R', NEAR, 1, R0[1], 4)] };
      const T = dim ? TE.slice(0, 5) : TE.slice(1, 6), sg = Mx.sg;                                  // the far one of the pair is turned half round, so its arm is on the side of ours
      const ARM = [[30, 6], [35, 20], [36.5, 40], [33, 57], [24, 66]].map(p => [p[0] * sg, p[1]]);
      Mx.a = lumps('a' + dim, [[23, -7, 6.5], [24, 1, 7], [27, 8, 6], [30, -3, 5]].map(p => [p[0] * sg, p[1], p[2]]), k, z.a, T, o);
      Mx.cap = lumps('cap' + dim, [[3, 1, 4.4], [10, -1, 5], [17, -5, 5], [22, -10, 4]].map(p => [p[0] * sg, p[1], p[2]]), k, z.a, T, o);
      Mx.head = [0, 48]; Mx.R = 17 * k; Mx.hh = 12.5 * k;
      /* what never turns, in two pieces: behind the stalk, and in front of the ring */
      const still = list => { const n = Math.ceil(96 * k), s = new V6.Surface(n * 2, n * 2); s.ax = s.ay = n; const q = spotAt(n, n, z.a); for (const [p, u, v] of list) { if (typeof p === 'function') p(s, q); else { const e = q.at(u * k, v * k); s.spr(p, Math.round(e[0]), Math.round(e[1])); } } return trim(s); };
      Mx.rear = still([[Mx.back, 0, 48], [Mx.sides[0], 0, 48], [Mx.sides[1], 0, 48]]);
      const slots = (s, q) => { if (!dim) for (const [c, v0, v1] of [[GATE_IN, -13, 1], [GATE_OUT, 1, 14]]) for (let v = v0 * k; v <= v1 * k; v++) { const e = q.at(c[0] * k, v); s.r(Math.round(e[0]) - 1, Math.round(e[1]), k < 0.7 ? 1 : 3, 1, TE[0]); } };
      const arm = (s, q) => A.tube(s, A.curve(ARM.map(p => q.at(p[0] * k, p[1] * k))), { w: Math.max(2, Math.round(4 * k)), ramp: dim ? TE.slice(0, 4) : TE.slice(1, 6), ink: INK, twist: 6 * k });
      Mx.fore = still([[Mx.a, 0, 0], [slots], [arm], [Mx.cap, 0, 74]]);
      Mx.px = pixels(z, Mx.R, Mx.hh, k);
      /* its whole shape, for the line round it */
      const B = Math.ceil(92 * k), s = new V6.Surface(B * 2, B * 2), q = spotAt(B, B, z.a), put = (p, u, v) => { const e = q.at(u * k, v * k); s.spr(p, Math.round(e[0]), Math.round(e[1])); };
      for (const p of Mx.sides.concat(Mx.front, [Mx.back])) put(p, 0, Mx.head[1]);
      put(Mx.a, 0, 0); put(Mx.cap, 0, 74); for (let v = -13; v < 30; v += 0.5) for (let u = -17; u < 17; u += 0.5) if (v < 15 || Math.abs(u) < 6) { const e = q.at(u * k, v * k); s.p(e[0], e[1], INK); }
      A.tube(s, A.curve(ARM.map(p => q.at(p[0] * k, p[1] * k))), { w: 5, ramp: [INK, INK, INK], ink: INK });
      s.ax = s.ay = B; Mx.all = s; Mx.rim = A.rim(s, 1);
      return Mx;
    }
    const RB = [BL.slice(1, 6), VI.slice(1, 6)], RD = [BL.slice(0, 5), VI.slice(0, 5)];
    /** the pixels of the ring and of the stalk's stretch, in the machine's own axes: worked out once */
    function pixels(z, R, hh, k) {
      const B = Math.ceil(Math.hypot(R, hh + 4 * k)), L = Math.ceil(66 * k), r = [], s = [];
      for (let y = -B; y <= B; y++) for (let x = -B; x <= B; x++) { const u = x * z.c + y * z.s, v = -x * z.s + y * z.c; if (Math.abs(u) > R || Math.abs(v) > hh + 4 * k) continue; const f = Math.asin(clamp(u / R, -1, 1)); r.push(x, y, v, f, Math.cos(f)); }
      for (let y = -L; y <= L; y++) for (let x = -L; x <= L; x++) { const u = x * z.c + y * z.s, v = -x * z.s + y * z.c; if (v < 11 * k || v > 62 * k || Math.abs(u) > 13 * k + 1) continue; s.push(x, y, v / k, u); }
      return { r: Float32Array.from(r), s: Float32Array.from(s) };
    }
    /** the ring of eight, seen a little from above: x across, near parts lower. f0: where part 0 is (0: nearest to us, + to the right) */
    function ring(g, M, f0) {
      const { z, hh, k } = M, st = TAU / 8, pal = M.dim ? RD : RB, drop = 2.2 * k, a = M.px.r;
      for (let j = 0; j < a.length; j += 5) {
        const X = z.x + a[j], Y = z.y + a[j + 1], v = a[j + 2], f = a[j + 3], cf = a[j + 4], q = (f - f0) / st, i = Math.round(q), d = q - i, ad = Math.abs(d) * 2, b = 1 - ad * ad * ad, t = -hh + drop * cf + (1 - b) * 2.6 * k, e = hh + drop * cf - (1 - b) * 2.6 * k;
        if (v >= t && v <= e) {
          const C = pal[i & 7 ? 0 : 1];
          if (ad > 0.88) { g.p(X, Y, b < 0.2 ? INK : C[0]); continue; }
          const n = 1.7 - Math.sin(f) * 0.9 + cf * 0.7 - d * 1.9 + (v < t + 2 * k ? 1 : 0) - (v > e - 2.5 * k ? 1 : 0);
          g.p(X, Y, C[clamp(Math.floor(n + (bay(X, Y) - 0.5) * 0.5), 0, 4)]);
        } else if (v < t) {                                                               // behind: only the tops show over the near ones
          const q2 = (Math.PI - f - f0) / st, i2 = Math.round(q2), d2 = Math.abs(q2 - i2) * 2, t2 = -hh - drop * cf + d2 * d2 * d2 * 2.2 * k;
          if (v >= t2) g.p(X, Y, d2 > 0.84 ? INK : pal[i2 & 7 ? 0 : 1][v < t2 + 1.2 * k ? 2 : 1]);
        }
      }
    }
    /** the bent stalk, two strands wound round each other, and its foot on the ring */
    function stalk(g, M, f0) {
      const { z, k } = M, C = M.dim ? HUE.ice.slice(0, 5) : HUE.ice.slice(1, 6), hw = 4.4 * k, a = M.px.s, sn = Math.sin(f0) * k;
      for (let j = 0; j < a.length; j += 4) {
        const q = a[j + 2], bend = q > 26 ? S1((q - 26) / 12) * 2.6 * sn : 0, foot = q < 21 ? S1((21 - q) / 3) : 0, w = hw * (q > 54 ? 1 - (q - 54) / 11 : 1) + foot * 5 * k, u = a[j + 3] - bend, au = Math.abs(u);
        if (au > w + 1) continue;
        if (au > w) { g.p(z.x + a[j], z.y + a[j + 1], INK); continue; }
        const r = u / w, f = Math.asin(r), s = Math.cos(2 * (f - f0) - q * 0.42), lit = 2.5 - r * 1.5 + (foot > 0.4 ? (Math.abs(near(f - f0)) < 0.75 ? 1.1 : -0.9) : s > 0 ? 0.7 : -0.9);
        g.p(z.x + a[j], z.y + a[j + 1], C[clamp(Math.floor(lit), 0, 4)]);
      }
    }
    /** eased from one eighth to the next: it goes in steps, as something that waits for the next proton */
    const steps8 = p => { const x = p * 8, i = Math.floor(x); return (i + S1((x - i) * 1.25)) / 8; };
    const GATE_IN = [20, -13], GATE_OUT = [26, 14];
    /** the protons on the ring, by the number of turns: each gets on at the front of the arm's side, rides seven eighths of the way round, and gets off just before it is back */
    function riders(g, M, p) {
      const { z, k, R } = M, x = p * 8, spr = A.molecule('proton', k < 0.7 ? 0 : 1), put = (u, v) => { const e = z.at(u, v); g.spr(spr, Math.round(e[0]), Math.round(e[1])); }, drop = 2.2 * k;
      const hot = fx && fx.k === 'protons' && !M.dim, lit = (u, v) => { const e = z.at(u, v), X = Math.round(e[0]), Y = Math.round(e[1]); if (k >= 0.7) g.r(X - 2, Y - 1, 4, 2, P.flameDeep), g.r(X - 1, Y - 2, 2, 4, P.flameDeep); g.spr(spr, X, Y); }, big = (g, z, u, v) => { const e = z.at(u, v); if (hot) fresh(g, e[0], e[1]); else g.spr(A.molecule('proton', m.low ? 1 : 2), Math.round(e[0]), Math.round(e[1])); };
      for (let i = 0; i < 8; i++) { const f = near((i - x) * TAU / 8); if (Math.cos(f) < 0.25) continue; lit(Math.sin(f) * R * 0.94, drop * Math.cos(f)); }
      for (let n = Math.floor(x) - 9; n <= Math.floor(x) + 8; n++) {
        const on = x - (n - 1.55), off = x - (n + 5.55), h = hash(n, 5, 2);
        if (on < 0 && on > -5) {                                                         // on its way: out of the crowd, down the first half channel
          const u = (on + 5) / 5, e = z.at(GATE_IN[0] * k, GATE_IN[1] * k - 2), q = z.back(e[0], e[1]);
          if (u < 0.86) { const w = ease.inOutSine(u / 0.86), a = [q[0] + (h - 0.62) * 70 * k, q[1] - (22 + 26 * hash(n, 6, 2)) * k]; const c = mix(a, q, w); big(g, z, c[0] + Math.sin(u * 7 + n) * 3 * (1 - w) * k, c[1]); }
          else { const w = (u - 0.86) / 0.14; lit(lerp(GATE_IN[0], 15.5, w * w) * k, lerp(GATE_IN[1], 0.8, w) * k); }
        }
        if (off > 0 && off < 4 ) {                                              // off: down the second one, away into the matrix
          if (off < 0.5) lit(GATE_OUT[0] * k, lerp(1, GATE_OUT[1], off / 0.5) * k);
          else { const w = (off - 0.5) / 3.5, v = GATE_OUT[1] + 4 + 26 * ease.outQuad(w), u = GATE_OUT[0] + 16 * ease.outQuad(w) + Math.sin(w * 6 + n) * 2 + (h - 0.3) * 14 * w; if (w < 0.55) big(g, z, u * k, v * k); else if (w < 0.9) put(u * k, v * k); }
        }
      }
    }

    const POCKET = [[21, 2], [-21, 2]];
    /** the whole of it at p turns. mid: called between what is behind the axis and what is in front */
    function synthase(g, M, p, mid) {
      const { z, k, dim } = M, e = steps8(p), f0 = -e * TAU, put = (s, u, v, o) => { const q = z.at(u * k, v * k); g.spr(s, Math.round(q[0]), Math.round(q[1]), o); }, hv = M.head[1];
      g.spr(M.rear, z.x, z.y);
      if (mid) mid();
      stalk(g, M, f0 + 1);
      for (const j of [1, 0]) {                                                              // the two near parts of the head that hold ATP
        const cam = 1 - Math.min(1, Math.abs(near(f0 - (j ? 1.05 : -1.05))) / 0.9), o = Math.round(1.6 * S1(cam)) * (j ? 1 : -1);
        put(M.front[j], o / k, hv);
        if (!dim) pocket(g, M, j, p, o);
      }
      ring(g, M, f0);
      g.spr(M.fore, z.x, z.y);
    }
    /** what is in a pocket: empty, then ADP and a phosphate, then ATP; it lets go when the stalk comes by (j 1: at p = 0, j 0: at 1/3) */
    function pocket(g, M, j, p, o) {
      const { z, k } = M, q = ((p - (j ? 0 : 1 / 3)) % 1 + 1) % 1, c = z.at(POCKET[j ? 0 : 1][0] * k + o, (M.head[1] + POCKET[0][1]) * k), x = Math.round(c[0]), y = Math.round(c[1]), w = Math.max(2, Math.round(3 * k)), open = q < 0.16 || q > 0.94;
      g.r(x - w, y - w + 1, w * 2 + 1, w * 2 - 1, open ? BL[0] : BL[1]); g.r(x - w + 1, y - w, w * 2 - 1, w * 2 + 1, open ? BL[0] : BL[1]);
      if (k < 0.7) { if (q > 0.3) g.r(x - 1, y, 2, 1, TE[4]); if (q > 0.36) g.r(x + 1, y, 1, 1, FL[4]); return; }
      if (q > 0.3) { g.r(x - 2, y - 1, 2, 3, TE[3]); g.p(x - 2, y - 1, TE[5]); g.r(x + 1, y - 2, 2, 2, FL[3]); }
      if (q > 0.42) { g.r(x + 1, y + 1, 2, 2, q > 0.7 ? FL[4] : FL[2]); }
    }
    /** the ATP that has left, and what comes for the next one. All of it by p */
    function yields(g, M, p) {
      const { z, k } = M, hv = M.head[1] * k, n0 = Math.floor(p * 3), low = m.low;
      for (let n = n0; n > n0 - 7; n--) {
        const u = (p - n / 3) / 2.1; if (u <= 0 || u >= 1) continue;
        const j = ((n % 3) + 3) % 3, w = ease.outCubic(u), h = hash(n, 8, 1), dir = j === 0 ? [0.86, 0.36 + 0.3 * h] : j === 1 ? [-0.8, 0.5 + 0.4 * h] : [-0.25 + 0.4 * h, 0.95], from = j === 2 ? [0, hv + 16 * k] : [(j ? -1 : 1) * 17 * k, hv + 2 * k], far2 = (j === 2 ? 40 : 88) * k;
        const e = z.at(from[0] + dir[0] * far2 * w + Math.sin(u * 9 + n) * 2.5, from[1] + dir[1] * far2 * w + Math.sin(u * 7 + n * 2) * 2);
        if (crowded(e[0], e[1] + 2)) continue;
        if (low || u > 0.8) A.mol(g, 'atp', e[0], e[1], u > 0.92 ? 0 : 1); else g.spr(atpArt(3), Math.round(e[0]), Math.round(e[1]));
        if (u < 0.05 && V6.motion) spark(g, e[0], e[1], 8);
      }
      if (low) return;
      for (let n = n0 + 1; n < n0 + 3; n++) {                                               // ADP and a phosphate on their way in
        const j = ((n % 3) + 3) % 3, d = p - (n / 3 - 0.68); if (j === 2 || d < -0.5 || d > 0) continue;
        const w = ease.inOutSine((d + 0.5) / 0.5), sg = j ? -1 : 1, a = [sg * (62 - 14 * hash(n, 2, 2)) * k, hv + (28 + 18 * hash(n, 3, 2)) * k], b = [sg * 21 * k, hv + 3 * k], c = mix(a, b, w), e = z.at(c[0], c[1]), f = z.at(c[0] + sg * 9 * (1 - w * 0.6), c[1] - 9 * (1 - w * 0.5));
        g.spr(atpArt(2), Math.round(e[0]), Math.round(e[1])); g.spr(phosArt(), Math.round(f[0]), Math.round(f[1]));
      }
    }

    /* ------------------------------------------- the electron transport chain */
    const oily = () => A.memo('en-q' + m.low, () => { const s = V6.sprite(m.low ? ['.aab.', 'abbbc', 'abbbc', '.bcc.'] : ['..aaa..', '.aabbb.', 'aabbbbc', 'abbbbcc', '.bbccc.', '..bcc..'], { a: HUE.green[5], b: HUE.green[4], c: HUE.green[2] }, { outline: INK }); s.ax = s.W >> 1; s.ay = s.H >> 1; return s; });
    const cytc = () => A.memo('en-c' + (m.low ? 1 : 0), () => A.blob({ parts: [[0, 0, m.low ? 2.6 : 5]], ramp: HUE.red.slice(1), lump: 0, dith: 0 }));
    const nadh = () => A.memo('en-n', () => { const s = V6.sprite(['.aab..aab', 'abbbcabbc', 'abbbbbbbc', '.bcc..bcc'], { a: HUE.green[4], b: HUE.green[3], c: HUE.green[1] }, { outline: INK }); s.ax = 5; s.ay = 3; return s; });
    const along = (s, q) => { const j = clamp(Math.round(s / m.C.step), 0, m.C.n - 1); return [m.C.x[j] + m.C.nx[j] * q, m.C.y[j] + m.C.ny[j] * q]; };
    function electron(g, x, y, t, tail) {
      if (tail) { g.p(Math.round(tail[0]), Math.round(tail[1]), HUE.day[3]); g.p(Math.round((tail[0] + x) / 2), Math.round((tail[1] + y) / 2), HUE.day[4]); }
      A.mol(g, 'electron', x, y, m.low ? 1 : 2); if (V6.motion && Math.sin(t * 9 + x) > 0.2 && !m.low) spark(g, x, y, 3, HUE.day[5]);
    }
    /** a point part of the way u along a list of points in z's axes */
    const route = (z, list, u) => { const q = clamp(u, 0, 1) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(q)), p = mix(list[i], list[i + 1], q - i); return z.at(p[0] * m.kc, p[1] * m.kc); };
    /** a proton that something is happening to: with a light round it, so that it is told from the crowd */
    function fresh(g, x, y) { const s = A.molecule('proton', m.low ? 1 : 2); x = Math.round(x); y = Math.round(y); g.ring(s, x, y, FL[3]); g.spr(s, x, y); }
    /** protons lifted through a complex, each by its own way (a slit that opens for it), a little after one another. They stay together above it, so that they can be counted, until gone (0..1) has them in the crowd */
    function lift(g, z, us, rest, u, gone, deep, top, t) {
      const kc = m.kc, n = us.length, low = m.low;
      if (u <= 0 || gone >= 1) return;
      if (!low && u < 1) us.forEach((x, i) => { const w = part(u, i * 0.1, 0.62 + i * 0.1); if (w > 0.06 && w < 0.74) for (let v = top; v <= deep; v += 0.5) { const e = z.at(x * kc, v * kc); const X = Math.round(e[0]) - 2, Y = Math.round(e[1]); g.r(X, Y, 4, 1, VI[2]); g.r(X, Y, 1, 1, VI[1]); } });
      us.forEach((x, i) => {
        const w = part(u, i * 0.1, 0.62 + i * 0.1); if (w <= 0) return;
        const r = w < 0.62 ? 0 : ease.outQuad((w - 0.62) / 0.38), v = w < 0.18 ? lerp(deep + 14, deep, w / 0.18) : w < 0.62 ? lerp(deep, top, S1((w - 0.18) / 0.44)) : lerp(top, rest[i][1], r), e = z.at(lerp(x, rest[i][0], r) * kc, (v - gone * 26 * (0.6 + 0.5 * hash(i, n, 3))) * kc);
        if (gone > 0.6) A.mol(g, 'proton', e[0], e[1], 1); else fresh(g, e[0] + (r === 1 ? slow(t * 3, i, 0.7) : 0), e[1] + (r === 1 ? slow(t * 3, i + 3, 0.7) : 0));
      });
    }
    /** the chain at c: 0..1 what complex I does, 1..2 III, 2..3 IV. c <= 0: before; c >= 3: after.  n: which pair of electrons this is (the second one empties the oxygen) */
    function chain(g, c, t, n) {
      const { I, III, IV, kc } = m, sQ = 14 * kc, top = m.w / 2 + 4 * kc;
      const qHome = I.arc + sQ, qEnd = III.arc - 11 * kc, cHome = III.arc + 5 * kc, cEnd = IV.arc - 5 * kc, off = top + (m.low ? 1 : 4);
      /* I: the electrons come on their carrier from food, run down the arm; four protons go up */
      if (c < 1) {
        const u = c, dock = I.at(FES[0][0] * kc + 6 * kc, FES[0][1] * kc + 4 * kc), from = [dock[0] - 6 + 34 * kc, dock[1] + 30 * kc], in1 = part(u, 0, 0.2), out = part(u, 0.3, 0.62), p = in1 < 1 ? mix(from, dock, ease.outCubic(in1)) : mix(dock, [dock[0] + 44 * kc, dock[1] + 18 * kc], ease.inQuad(out));
        if (u > 0 && out < 1) g.spr(nadh(), Math.round(p[0]), Math.round(p[1]));
        for (const j of [0, 1]) { const w = part(u, 0.22 + j * 0.07, 0.6 + j * 0.07); if (u <= 0) continue; const e = w <= 0 ? [p[0] - 2 + j * 5, p[1]] : route(I, FES, w), b = w > 0 && w < 1 ? route(I, FES, w - 0.1) : null; if (w < 1) electron(g, e[0], e[1], t, b); }
      }
      lift(g, I, LIFT, [[-24, -23], [-13, -30], [-1, -23], [11, -30]], part(c, 0.42, 1), part(c, 1.2, 1.7), 12, -13, t);
      /* Q takes both along the inside of the membrane */
      const qs = c < 1 ? qHome : c < 1.5 ? lerp(qHome, qEnd, ease.inOutSine(part(c, 1, 1.42))) : lerp(qEnd, qHome, ease.inOutSine(part(c, 1.6, 2.3))), q = along(qs + (c >= 1 && c < 1.42 ? 0 : slow(t, 3, 0.8)), (c > 1.6 && c < 2.3 ? 0 : 0));
      const full = c > 0.62 && c < 1.44; g.spr(oily(), Math.round(q[0]), Math.round(q[1]));
      if (full) for (const j of [0, 1]) if (c > 0.67 + j * 0.07) electron(g, q[0] - 2 + j * 5, q[1] - (m.low ? 3 : 4), t);
      lift(g, III, [-10, -3, 4, 11], [[-19, -33], [-7, -39], [6, -33], [18, -39]], part(c, 1.46, 2), part(c, 2.2, 2.7), 26, -17, t);
      for (const j of [0, 1]) if (c >= 1.44 + j * 0.05 && c < 1.62 + j * 0.05) { const e = route(III, [[-9, 0], [-4, -6], [4, -12], [5, -17]], part(c, 1.44 + j * 0.05, 1.62 + j * 0.05)); electron(g, e[0], e[1], t); }
      /* two of cytochrome c, one electron each */
      for (const j of [0, 1]) {
        const go = part(c, 2.02 + j * 0.16, 2.24 + j * 0.16), back = part(c, 2.36 + j * 0.16, 2.8 + j * 0.1), s0 = cHome - j * 13 * kc, s = lerp(lerp(s0, cEnd, ease.inOutSine(go)), s0, ease.inOutSine(back)), hop = Math.sin(go * Math.PI) * 5 + Math.sin(back * Math.PI) * (9 + 5 * j), p = along(s, off + j * 1.5 + hop + (V6.motion ? Math.sin(t * 1.4 + j * 2) * 0.8 : 0));
        g.spr(cytc(), Math.round(p[0]), Math.round(p[1]));
        if (c >= 1.62 + j * 0.05 && go < 1) electron(g, p[0], p[1] - 1, t); 
        const w = part(c, 2.24 + j * 0.16, 2.42 + j * 0.16); if (w > 0 && w < 1) { const e = route(IV, [[-5, -14], [-3, -5], [0, 4]], w); electron(g, e[0], e[1], t); }
      }
      lift(g, IV, [-6, 7], [[-8, -30], [8, -34]], part(c, 2.45, 3), R.i < 0 ? part(c, 3.05, 3.35) : 0, 13, -16, t);
      /* the oxygen that waits in IV: one half of it goes with each pair */
      const site = IV.at(1 * kc, 9 * kc), w = part(c, 2.5, 2.74), left = c < 2.5 ? 2 - n : 1 - n, sway = [slow(t, 1, 0.5), 0];
      const more = n === 1 && c >= 3 ? S1(R.i < 0 ? part(c, 3.05, 3.5) : R.t - 0.4) : 0;                  // both halves gone: the next one comes up
      if (more > 0) atoms(g, site[0], site[1] + (1 - more) * 34 * kc, 2); else if (left > 0) atoms(g, site[0] + sway[0], site[1], left);
      if (c > 2.3 && w < 1) for (const j of [0, 1]) { const u = part(c, 2.3 + j * 0.06, 2.62 + j * 0.06), a = IV.at((16 - j * 26) * kc, 34 * kc), e = mix(a, site, ease.inOutSine(u)); if (u > 0 && u < 1) A.mol(g, 'proton', e[0], e[1], m.low ? 1 : 2); }
      if (w > 0) drop(g, site, w, n, t, c < 3 || !V6.motion ? 0 : R.i < 0 ? part(c, 3.02, 3.48) : part(R.t, 1.6, 3.4));      // it stays a while, as the protons above do, and goes off into the matrix
    }
    /** O2: two atoms joined, the kit's colours, rounder than its largest one so that the two can be told apart */
    const oxy = () => (m.low ? A.molecule('oxygen', 1) : A.memo('en-o2', () => { const at = () => A.blob({ parts: [[0, 0, 4.2]], ramp: HUE.red.slice(1), lump: 0, dith: 0 }), s = new V6.Surface(19, 14); s.spr(at(), 13, 6); s.spr(at(), 6, 7); s.ax = 9; s.ay = 7; return s; }));
    /** one or two atoms of oxygen, held in place */
    function atoms(g, x, y, n) { if (n <= 0) return; if (n > 1) { g.spr(oxy(), Math.round(x), Math.round(y)); return; } g.spr(A.memo('en-half' + (m.low ? 1 : 2), () => A.blob({ parts: [[0, 0, m.low ? 1.6 : 4.2]], ramp: HUE.red.slice(1), lump: 0, dith: 0, outline: m.low ? null : INK })), Math.round(x), Math.round(y)); }
    /** water: one oxygen, as red as it was in the pair it came from, with its two hydrogens */
    const wet2 = () => A.memo('en-w', () => { const ball = (r, R) => A.blob({ parts: [[0, 0, r]], ramp: R, lump: 0, dith: 0 }), s = new V6.Surface(17, 14), h = ball(2, HUE.ice.slice(2)); s.spr(h, 4, 9); s.spr(h, 12, 9); s.spr(ball(4.2, HUE.red.slice(1)), 8, 6); s.ax = 8; s.ay = 7; return s; });
    const wet1 = () => A.memo('en-w1', () => { const s = V6.sprite(['..aab..', '.aabbb.', '.abbbc.', 'wwbbcwv', 'wv...vv'], { a: HUE.red[4], b: HUE.red[3], c: HUE.red[1], w: SL[8], v: SL[6] }); s.ax = 3; s.ay = 2; return s; });
    /** gone: 0 all of it .. 1 nothing left */
    function water(g, x, y, gone) {
      const s = m.low ? wet1() : wet2(), X = Math.round(x), Y = Math.round(y); if (!(gone > 0)) { g.spr(s, X, Y); return; }
      for (let j = 0, i = 0; j < s.H; j++) for (let q = 0; q < s.W; q++, i++) if (s.buf[i] && bay(q, j) >= gone) g.p(X - s.ax + q, Y - s.ay + j, s.buf[i]);
    }
    /** the way every one of them goes, off into the matrix: to the large one that can be clicked */
    const watAt = t => [m.wat[0] + slow(t, 5, 2.2), m.wat[1] + slow(t, 6.3, 1.8)], WAT = 11;
    const wet3 = () => A.memo('en-w3', () => { const ball = (r, R) => A.blob({ parts: [[0, 0, r]], ramp: R, lump: 0, dith: 0.25 }), s = new V6.Surface(27, 23), h = ball(3.6, HUE.ice.slice(2)); s.spr(h, 6, 15); s.spr(h, 20, 15); s.spr(ball(6.8, HUE.red.slice(1)), 13, 9); s.r(10, 5, 3, 2, HUE.red[5]); s.ax = 13; s.ay = 11; return s; });
    /** it comes out of IV and off to the side n, above the oxygen that waits below: beside that it would read as three atoms in a row; and then it goes the way of the others */
    function drop(g, a, w, n, t, gone) { if (gone >= 1) return; const go = ease.inOutSine(clamp(gone, 0, 1)), z = watAt(t), e = mix([a[0] + (n ? -21 : m.low ? 9 : m.tall ? 16 : 19) * ease.outQuad(w) * m.kc + Math.sin(t * 1.8 + n) * w, a[1] + 25 * ease.outQuad(w) * m.kc], [z[0] + 12, z[1] - 10], go); water(g, e[0], e[1], part(gone, 0.72, 1)); if (w < 0.25 && V6.motion) spark(g, a[0], a[1], 7); }

    const R = A.run([
      { d: 2.4, at: u => { cc = u; } },
      { d: 2.1, at: u => { cc = 1 + u; } },
      { d: 2.6, at: u => { cc = 2 + u; }, end: () => { half = 1 - half; } }
    ], { spot: S.chain, words: W0.chain.steps, rest: { title: W0.chain.title, line: W0.chain.line, act: W0.chain.act }, reset: () => { cc = 0; } });
    let cc = 0, ambient = 0;

    /* ------------------------------------------------------------- its own DNA */
    const GENES = 37;
    function loop(g, t, on) {
      const [x, y, rx, ry] = m.dna, low = m.low, u = fx && fx.k === 'dna' ? fx.u : -1, spin = turnD + (u >= 0 ? ease.inOutCubic(u) * TAU : 0) + (V6.motion ? t * 0.05 : 0), pts = [];
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, q = 1 + 0.09 * Math.sin(a * 3 + spin * 1 + 0.6) + 0.07 * Math.sin(a * 2 - spin + t * 0.3); pts.push([x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]); }
      const C = A.curve(pts, { closed: true }), w = low ? 5 : Math.round(8.5 * clamp(m.s, 0.9, 1.3)), n = low ? 5 : 7, D = { w, turn: C.len / n, phase: spin * n }, AA = HUE.blue.slice(1), BB = HUE.rose.slice(1), rg = C.len / GENES, th = low ? 1 : 2;
      const pt = (s, q) => { const j = ((Math.round(s / C.step) % C.n) + C.n) % C.n; return [C.x[j] + C.nx[j] * q, C.y[j] + C.ny[j] * q]; };
      if (on || INK) for (let s = 0; s < C.len; s += 0.5) { const q = A.strands(D, s); for (const v of q) { const e = pt(s, v[0]), r = on ? 2 : 1; g.r(Math.round(e[0]) - r, Math.round(e[1]) - r, th + r * 2, th + r * 2, on ? CREAM : INK); } }
      if (on) for (let s = 0; s < C.len; s += 0.5) { const q = A.strands(D, s); for (const v of q) { const e = pt(s, v[0]); g.r(Math.round(e[0]) - 1, Math.round(e[1]) - 1, th + 2, th + 2, INK); } }
      const strand = front => { for (const k of [0, 1]) for (let s = 0; s < C.len; s += 0.5) { const q = A.strands(D, s)[k]; if ((q[1] > 0) !== front) continue; const e = pt(s, q[0]), c = (k ? BB : AA)[q[1] > 0.55 ? 4 : q[1] > 0 ? 3 : q[1] > -0.6 ? 1 : 0]; if (th > 1) g.r(Math.round(e[0]), Math.round(e[1]), 2, 2, c); else g.p(Math.round(e[0]), Math.round(e[1]), c); } };
      strand(false);
      const gone = u >= 0 ? u * (GENES + 5) : -9;
      for (let i = 0; i < GENES; i++) {                                                       // a rung for each gene
        const s = (i + 0.5) * rg, q = A.strands(D, s), a = pt(s, q[0][0]), b = pt(s, q[1][0]), hit = i < gone && i > gone - 6, c = hit ? WHITE : hash(i, 2, 2) > 0.64 ? HUE.green[3] : hash(i, 2, 2) > 0.3 ? VI[4] : HUE.flame[4];
        g.line(Math.round(a[0]), Math.round(a[1]), Math.round(b[0]), Math.round(b[1]), c); if (hit) g.line(Math.round(a[0]) + 1, Math.round(a[1]), Math.round(b[0]) + 1, Math.round(b[1]), c);
      }
      strand(true);
      if (u >= 0) { const i = clamp(Math.floor(gone), 0, GENES - 1), e = pt((i + 0.5) * rg, w / 2 + 5); if (u < 0.9) spark(g, e[0], e[1], 2); }
    }

    /* ------------------------------------------------------ what a click does */
    const FX = {
      /* eight protons, one after another: one whole turn */
      protons: { d: 3.6, still: 0.5, turns: 1, start() { fx.p0 = Math.ceil(ph * 3 - 0.02) / 3 - 0.02; }, at(u) { ph = fx.p0 + ease.inOutSine(part(u, 0.04, 0.96)) * 1.06; } },
      synthase: { d: 3.4, still: 0.5, at(u) { ph = fx.p0 + ease.inOutSine(u) * 3; }, start() { fx.p0 = ph; } },
      oxygen: { d: 3.8, still: 0.86, draw(g, u, t) { breathe(g, u, t); } },
      dna: { d: 3.4, still: 0.45 },
      me: { d: 5, still: 0.36, start() { fx.p0 = ph; fx.home = [him.x, him.y]; him.hold(() => null, 'ride'); }, at(u) { ph = fx.p0 + ease.inOutSine(part(u, 0.1, 0.95)) * 2.5; aboard(u); }, end(f) { free(him); him.goTo(f.home[0], f.home[1]); } }
    };
    /** he goes round with the stalk: from the right over the front to the left, and back behind it */
    function aboard(u) {
      const z = m.hero, k = m.k, a = 0.9 - (ph - fx.p0) * TAU, rx = Math.max(33 * k, him.R + 13), c = [z.x + Math.sin(a) * rx, z.y + (m.low ? 22 : 25) * k + 5 * Math.cos(a) * k + 2], w = S1(u / 0.13); fx.z = Math.cos(a);
      const p = u < 0.13 ? mix(fx.home, c, w) : c; him.x = p[0]; him.y = p[1]; him.facing = Math.cos(a) > 0 ? -1 : 1; fx.behind = u > 0.12 && fx.z < 0;
    }
    /** what an oxygen does: goes into complex IV, takes four electrons and four protons, leaves as two waters */
    function breathe(g, u, t) {
      const z = m.IV, kc = m.kc, site = z.at(1 * kc, 9 * kc), a = oxAt(0, t), w = part(u, 0, 0.2);
      if (u < 0.66) { const p = mix(a, site, ease.inOutSine(w)); atoms(g, p[0], p[1], 2); }
      for (let j = 0; j < 4; j++) { const q = part(u, 0.2 + j * 0.08, 0.4 + j * 0.08); if (q > 0 && q < 1) { const e = route(z, [[-14, -22], [-6, -14], [-3, -4], [0, 6]], q); electron(g, e[0], e[1], t, q > 0.15 ? route(z, [[-14, -22], [-6, -14], [-3, -4], [0, 6]], q - 0.14) : null); } }
      for (let j = 0; j < 4; j++) { const q = part(u, 0.3 + j * 0.07, 0.58 + j * 0.03); if (q > 0 && q < 1) { const b = z.at((j - 1.5) * 17 * kc, (36 + 5 * (j & 1)) * kc), e = mix(b, site, ease.inOutSine(q)); A.mol(g, 'proton', e[0], e[1], m.low ? 1 : 2); } }
      for (const j of [0, 1]) { const q = part(u, 0.64 + j * 0.06, 1 + j * 0.02); if (q > 0) drop(g, site, q, j, t, part(u, 0.9, 1)); }
    }
    const oxAt = (i, t) => { const k = m.low ? m.s : Math.max(1, m.s); return [m.ox[0] + [0, -24, 14][i] * k + slow(t, i * 2, 2), m.ox[1] + [0, 9, 17][i] * k * (m.low ? 0.5 : 1) + slow(t, i * 2 + 1, 2)]; };      // far enough apart that no two of them touch

    /** the chain goes back to rest when something else is asked for */
    function calm() { if (fx) stop(); }
    function begin(k) {
      if (fx && fx.k === k && V6.motion && fx.t < fx.def.d * 0.3) return;                    // a double click is one click
      const again = !V6.motion && fx && fx.k === k; stop(); if (again) return;
      if (R.i >= 0) R.reset();
      const def = FX[k]; fx = { k, def, t: 0, u: 0, p0: ph };
      if (def.start) def.start();
      api.play('mito.' + k);
      if (!V6.motion) { fx.u = def.still; if (def.at) def.at(fx.u); }
    }
    function stop() { if (!fx) return; const f = fx; fx = null; if (f.def.end) f.def.end(f); }
    function think(dt) {
      if (was !== V6.motion) { was = V6.motion; stop(); }
      R.update(dt);
      if (R.i >= 0 && !R.on && !S.chain.on && R.t > (R.i === 2 ? 7 : 45)) R.reset();
      if (V6.motion && !(fx && (fx.k === 'protons' || fx.k === 'synthase' || fx.k === 'me'))) ph += dt * 0.115;
      if (V6.motion && R.i < 0 && dt > 0) { ambient += dt / 3.6; if (ambient >= 3.5) { ambient = -0.2; half = 1 - half; } }
      if (!fx) return;
      if (!V6.motion) { fx.u = fx.def.still; return; }
      fx.t += dt; fx.u = Math.min(1, fx.t / fx.def.d);
      if (fx.def.at) fx.def.at(fx.u);
      if (fx.t >= fx.def.d) stop();
    }

    /* ------------------------------------------------- what the pointer finds */
    const isIn = (s, z, x, y) => A.inside(s, z.x, z.y, x, y);
    const H = A.shapes(api, [
      { S: S.water, has: (x, y) => { const p = watAt(V6.t); return Math.hypot(x - p[0], y - p[1]) < WAT + 1; } },
      { S: S.synthase, has: (x, y) => isIn(m.M.all, m.hero, x, y) },
      { S: S.chain, has: (x, y) => isIn(m.sI, m.I, x, y) || isIn(m.sIII, m.III, x, y) || isIn(m.sIV, m.IV, x, y) },
      { S: S.oxygen, has: (x, y) => [0, 1, 2].some(i => { const p = oxAt(i, V6.t); return Math.hypot(x - p[0], y - p[1]) < 9; }) },
      { S: S.dna, has: (x, y) => { const q = Math.hypot((x - m.dna[0]) / (m.dna[2] + 6), (y - m.dna[1]) / (m.dna[3] + 6)); return q < 1; } },
      { S: S.protons, has: (x, y) => Math.abs(x - m.pro[0]) < 50 * m.s && Math.abs(y - m.pro[1]) < (m.low ? 16 : 26) * m.s && crowded(x, y + m.w * 0.6) }
    ]);

    /* ------------------------------------------------------------- the frame */
    function base(t) {
      const k2 = Math.floor(t * 6); if (k2 === key) return; key = k2;
      const { W, H } = m, a = m.wa || (m.wa = new V6.Surface(W, H)), b = m.wb || (m.wb = new V6.Surface(W, H)); if (a.W !== W || a.H !== H) { m.wa = m.wb = null; key = ''; return base(t); }
      dry.draw(a, t); wet.draw(b, t * 1.6);
      const o = ground.buf, F = m.far.buf, V = m.wall.buf, E = m.edge, sh = m.w * 0.5 + 9;
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const d = y - E[x]; o[i] = d < 0 ? (V[i] || b.buf[i]) : d < sh && (1 - d / sh) * 0.9 > bay(x, y) ? HAZE[1] : (F[i] && ((x + y) & 1 || F[i] === HAZE[0]) ? F[i] : a.buf[i]); }
      m.lip.t = t; bilayer(ground, m.C, m.lip);                                       // the skin's heads tremble a few times a second: that much is baked in with the ground
    }
    function frame(g, t, dt) {
      think(dt); him.update(dt, t); if (fx && fx.k === 'me') aboard(fx.u);
      base(t);
      const W = m.W; if (g.W === W && g.H === m.H && !g.ox && !g.oy) g.buf.set(ground.buf); else g.blit(ground, 0, 0);
      m.dots.draw(g, t); m.dots2.draw(g, t);
      /* the crowd above */
      const jig = p => [Math.round(p.x + 1.7 * Math.sin(t * 1.9 * p.u + p.a) + Math.sin(t * 4.3 * p.u + p.b)), Math.round(p.y + 1.7 * Math.sin(t * 1.6 * p.u + p.b) + Math.sin(t * 3.7 * p.u + p.a))], sm = A.molecule('proton', 1), bg = A.molecule('proton', m.low ? 1 : 2);
      for (const p of m.dim) { const q = jig(p); g.r(q[0], q[1], 2, 2, DIMP[0]); g.p(q[0], q[1], DIMP[1]); }
      for (const p of m.small) { const q = jig(p); g.spr(sm, q[0], q[1]); }
      for (const p of m.near) { const q = jig(p); g.spr(bg, q[0], q[1]); }
      if (S.protons.on) for (const p of m.big) { const q = jig(p); g.ring(bg, q[0], q[1], CREAM); }
      for (const p of m.big) { const q = jig(p); g.spr(bg, q[0], q[1]); }
      loop(g, t, S.dna.on);
      /* the machines: the far one of the pair, the skin, the chain, the near one */
      if (m.T) synthase(g, m.T, ph * 0.93 + 0.41);
      if (S.chain.on) for (const q of ['I', 'III', 'IV']) A.drawRim(g, m['r' + q], m[q].x, m[q].y, CREAM);
      const c = fx && fx.k === 'oxygen' ? 0 : R.i >= 0 ? cc : V6.motion ? clamp(ambient, 0, 3.5) : 0, act = R.i >= 0 ? R.i : c > 0 && c < 3 ? Math.floor(c) : -1;
      ['I', 'III', 'IV'].forEach((q, i) => { const shake = act === i && V6.motion && (c - i) > 0.45 && c - i < 0.95 ? Math.round(Math.sin(t * 24) * 0.6) : 0; g.spr(m[(act === i && (R.i >= 0 || (c - i > 0.2 && c - i < 0.98)) ? 'l' : 's') + q], m[q].x, m[q].y + shake); });
      clusters(g, c, t);
      chain(g, c, t, fx && fx.k === 'oxygen' ? 2 : R.i >= 0 && R.done(2) ? 1 - half : half);
      const ride = fx && fx.k === 'me';
      if (S.synthase.on) A.drawRim(g, m.M.rim, m.hero.x, m.hero.y, CREAM);
      if (ride && fx.behind) him.draw(g, { outline: S.me.on ? CREAM : null });
      synthase(g, m.M, ph); riders(g, m.M, steps8(ph)); yields(g, m.M, ph);
      for (let i = 0; i < 3; i++) { if (!i && fx && fx.k === 'oxygen') continue; const p = oxAt(i, t), s = oxy(); if (S.oxygen.on) g.ring(s, Math.round(p[0]), Math.round(p[1]), CREAM); g.spr(s, Math.round(p[0]), Math.round(p[1])); }
      { const p = watAt(t), X = Math.round(p[0]), Y = Math.round(p[1]); if (S.water.on) { g.ring(wet3(), X, Y, CREAM); } g.spr(wet3(), X, Y); A.beckon(g, X, Y, WAT + 1, WAT, t, 1.4); }
      if (fx && fx.def.draw) fx.def.draw(g, fx.u, t);
      if (!(ride && fx.behind)) him.draw(g, { outline: S.me.on ? CREAM : null });
      way.draw(g, t);
      seat(); H.frame();
    }
    /** the clusters of iron and sulfur in I that the electrons step along */
    function clusters(g, c, t) { const u = c > 0 && c < 1 ? part(c, 0.22, 0.67) * 6 : -1; FES.forEach((p, i) => { const e = m.I.at(p[0] * m.kc, p[1] * m.kc), x = Math.round(e[0]), y = Math.round(e[1]); if (m.low) { g.p(x, y, u > i ? WHITE : VI[1]); return; } g.r(x - 1, y - 1, 2, 2, VI[u > i && u < i + 2.4 ? 5 : 1]); }); void t; }
    function seat() {
      const box = (s, x, y, w, h) => s.seat(Math.round(x), Math.round(clamp(y, m.top + 4, m.H - 6)), Math.round(w), Math.round(h)), k = m.k, z = m.hero, n = R.i < 0 ? 1 : R.i, q = [m.I, m.III, m.IV][n], e = q.at([4, 0, 0][n] * m.kc, [16, 6, 0][n] * m.kc);
      box(S.synthase, z.x, z.y + 44 * k, 52 * k, 74 * k); box(S.chain, e[0], e[1], [54, 32, 26][n] * m.kc, [50, 44, 36][n] * m.kc);
      if (m.low) box(S.protons, m.W * 0.805, m.top, 24, 12); else box(S.protons, m.pro[0], m.pro[1], 84 * m.s, 36 * m.s); const o = oxAt(0, V6.t); box(S.oxygen, o[0], o[1] + 3, 20, 16); box(S.dna, m.dna[0], m.dna[1], m.dna[2] * 2 + 8, m.dna[3] * 2 + 8); const w = watAt(V6.t); box(S.water, w[0], w[1], WAT * 2 + 4, WAT * 2 + 1);
      const b = him.box(); S.me.seat(b.x, b.y, b.w, b.h, !him.hidden);
    }
    function pointer(e) {
      if (!m || H.pointer(e)) return;
      if (e.type !== 'down' || e.ui || (e.ev && e.ev.button)) return;
      if (fx && fx.k === 'me') return;
      him.look(e.x, e.y); him.goTo(e.x, e.y, () => him.look(null));
    }
    return {
      layout, frame, pointer, key: ev => { if (fx && fx.k === 'me' && /^Arrow/.test(ev.key)) stop(); return him.key(ev); }, keyup: ev => him.keyup(ev),
      enter() { fx = null; was = V6.motion; R.reset(); ambient = 0; half = 0; const p = m.at(...m.Q.me); him.leave(); him.at(p[0], p[1]); },
      leave() { stop(); R.reset(); H.clear(); him.leave(); },
      rect(to) { if (!m) return null; if (to === 'cell') return way.rect(); if (to === 'water') { const p = watAt(V6.t); return { x: p[0] - 13, y: p[1] - 11, w: 27, h: 23 }; } return { x: m.hero.x - 26 * m.k, y: m.hero.y, w: 52 * m.k, h: 80 * m.k }; },
      _st: () => ({ m, him, fx, S, R, H, ph, cc, ambient, set: v => { ph = v; } })
    };
  } });

  /* ================================================================== membrane
     y: the middle of the sheet in the free part; the rest: where along it things
     stand; k: their size; back: how far up the frame its upper face goes, px; aside:
     where he waits when the place's title leaves no room between itself and the sheet */
  const S_WIDE = { y: 0.455, k: 1, back: 38, pump: 0.405, channel: 0.15, lipid: 0.6, pit: 0.805, me: [0.6, 0.2], aside: [0.95, 0.18], away: [0.655, 0.78] };
  const S_TALL = { y: 0.455, k: 0.9, back: 66, pump: 0.35, channel: 0.105, lipid: 0.578, pit: 0.775, me: [0.55, 0.15], aside: [0.1, 0.22], away: [0.72, 0.8] };
  const S_LOW = { y: 0.25, k: 0.56, back: 15, pump: 0.41, channel: 0.232, lipid: 0.565, pit: 0.715, me: [0.918, 0.2], away: [0.64, 0.72] };

  N.place('membrane', { up: 'cell', create(api) {
    const him = N.me({ R: 16, facing: -1 }), way = A.way(api), W0 = api.words.spots, DAY = HUE.day, VI = HUE.violet, TE = HUE.teal, RO = HUE.rose, BO = HUE.bone, RK = TP.rink;
    let m = null, outer = null, inner = null, wa = null, wb = null, keyA = -1, keyB = -1, fx = null, was = V6.motion, ambient = 0, wave = null, vel = null, H0 = null, swaps = [], nextSwap = 0, wander = 1, mark = 0, headed = 1, hop = null, gone = null;
    let pc = 0, kc = 0;                                                                         // how far the pump is (0..3), and what the receptors catch (0..3)
    const S = {
      up: way.S, me: api.spot('me', { on: () => begin('me') }), channel: api.spot('channel', { on: () => begin('channel') }), lipid: api.spot('lipid', { on: () => begin('lipid') }),
      pump: api.spot('pump', { on: () => step(RP, 'pump') }), catch: api.spot('catch', { on: () => step(RC, 'catch') })
    };
    /** the next step; a click while one runs only finishes it, and says nothing */
    function step(R, k) { const ran = R.on; R.next(); if (!ran) api.play('membrane.' + k, { step: R.i }); }
    const words = k => ({ spot: S[k], words: W0[k].steps, rest: { title: W0[k].title, line: W0[k].line, act: W0[k].act } });
    const RP = A.run([{ d: 2.6, at: u => { pc = u; } }, { d: 2.6, at: u => { pc = 1 + u; } }, { d: 2.2, at: u => { pc = 2 + u; } }], Object.assign(words('pump'), { reset: () => { pc = 0; } }));
    const RC = A.run([{ d: 2.4, at: u => { kc = u; } }, { d: 2.2, at: u => { kc = 1 + u; } }, { d: 3, at: u => { if (u > 0.09 && kc < PINCH && V6.motion) poke(m.xp, 9); kc = 2 + u; } }], Object.assign(words('catch'), { reset: () => { gone = kc >= 3 ? { t: 0 } : null; kc = 0; } }));

    /* -------------------------------------------------------------- the plan */
    function layout(l) {
      way.layout(l); him.fit(l);
      const { W, H, top, bot, fh, tall } = l;
      if (m && m.W === W && m.H === H && m.top === top && m.px === l.px) return;
      const low = fh < 110 && !tall, Q = tall ? S_TALL : low ? S_LOW : S_WIDE, k = low ? clamp(fh / 55, 0.9, 1.3) : tall ? clamp(Math.min(W / 195, fh / 379), 0.8, 1.2) : clamp(Math.min(fh / 178, W / 300), 0.8, 1.35), old = m;
      const at = (u, v) => [Math.round(W * u), Math.round(top + (bot - top) * v)];
      m = { W, H, px: l.px, top, bot, tall, low, Q, at, s: k, k: Q.k * k, ym: at(0, Q.y)[1], w: low ? 11 : Math.round(20 * Math.min(1.15, k)), d: low ? 3 : 5, sp: low ? 3 : 5, back: Math.round(Q.back * k) };
      m.xpump = Math.round(W * Q.pump); m.xch = Math.round(W * Q.channel); m.xl = Math.round(W * Q.lipid); m.xp = Math.round(W * Q.pit); m.Rf = (low ? 18 : 28) * m.k; m.f = (low ? 8 : 12) * m.k; m.skip = low ? 1 : 0; m.away = at(...Q.away);
      /* under the place's title and line (two and three rows on a phone, one and one or two in a wide window), and over the sheet. Where both do not fit he waits beside them */
      m.me = at(...Q.me); const under = top + (tall ? 180 : W * l.px < 600 ? 108 : 84) / l.px + him.R + 2, over = m.ym - m.w / 2 - him.R;
      if (Q.aside) { if (under - over > 5) m.me = at(...Q.aside); else m.me[1] = Math.round(Math.min(Math.max(m.me[1], under), over)); }
      wave = new Float32Array((W >> 1) + 2); vel = new Float32Array(wave.length); H0 = new Float32Array(W + 140);
      m.front = new Float32Array(W); swaps = [];
      const n = Math.ceil((W + 40) / m.sp) + 40; m.id = { 1: new Uint8Array(n), '-1': new Uint8Array(n) }; m.mv = { 1: new Float32Array(n), '-1': new Float32Array(n) };
      for (const s of [1, -1]) for (let i = 0; i < n; i++) { const h = hash(i, s, 21); m.id[s][i] = h > 0.93 ? 1 : h > 0.87 ? 2 : h > 0.8 ? 3 : 0; }
      mark = m.home = Math.round((m.xl + 14) / m.sp) + 14 - 4; headed = 1; for (let i = mark - 3; i < mark + 12; i++) m.id[1][i] = 0; m.id[1][mark] = 4;
      bake();
      const p = m.me; if (!old || him.busy) him.at(p[0], p[1]); else him.at(him.x / old.W * W, him.y / old.H * H);
      S.pump.side(tall ? 'bottom' : 'right'); S.channel.side(tall ? 'top' : 'right'); S.lipid.side(tall ? 'top' : 'left'); S.catch.side(tall ? 'top' : 'left');                                       // on a phone the card stays off what goes on below
    }
    /* light, middle and shade of its upper face, near and far */
    const LY = P.ladder.day, FACE = [ramp(LY[0], LY[1], LY[2], LY[3], LY[4], LY[5], P.white), ramp(RK[1], LY[0], LY[1], LY[2], LY[3], LY[4], LY[5]), ramp(RK[1], LY[0], LY[1], LY[1], LY[2], LY[2], LY[3])];
    const TINT = [null, RO.slice(1), TE.slice(1), BO.slice(1), HUE.flame.slice(1)];
    function bake() {
      const { W, H, k, low, tall } = m;
      outer = A.water(W, H, 'membrane', { seed: 5, light: tall ? [0.3, 0.05] : [0.32, -0.12], bright: 0.22, crowd: 0.5, only: (x, y) => y < m.ym - 6 });
      inner = A.water(W, H, 'membrane', { seed: 12, light: [0.4, tall ? 0.6 : 0.75], bright: 0.1, crowd: 0, tones: TONE.membrane.under });
      wa = new V6.Surface(W, H); wb = new V6.Surface(W, H); keyA = keyB = -1;
      /* its upper face: rows of heads, smaller and dimmer the farther back; three times, for light and shade of the waves that go over it */
      const B = m.back, tw = m.tw = W + 80, n = Math.round(B / 3.1) + 2, s = j => 1 / (1 + j * (low ? 0.24 : 0.15)), sn = s(n);
      m.face = [-1, 0, 1].map(lv => {
        const g = new V6.Surface(tw, B + 6);
        for (let j = n; j >= 1; j--) {
          const q = s(j), y = B + 5 - B * (1 - q) / (1 - sn), far = j / n, F = FACE[far < 0.34 ? 0 : far < 0.68 ? 1 : 2], R = F.slice(clamp(1 + lv, 0, 2), clamp(1 + lv, 0, 2) + 5), d = Math.max(1, Math.round(m.d * q)), sp = Math.max(1.6, m.sp * q * 1.02);
          g.r(0, Math.round(y), tw, Math.max(2, d), R[0]);
          for (let i = 0; i * sp < tw; i++) { const x = Math.round((i + (j & 1) * 0.5) * sp), c = hash(i, j, 33), T = far < 0.6 && c > 0.95 ? RO : far < 0.6 && c > 0.91 ? TE : null, C = T ? T.slice(clamp(1 + lv - (far > 0.34 ? 1 : 0), 0, 1), 6) : R; if (d < 2) { if (hash(i, j, 3) > 0.35) g.p(x, Math.round(y), C[2]); } else g.spr(head(d, C.slice(0, 5)), x, Math.round(y)); }
        }
        return g;
      });
      m.zr = Float32Array.from({ length: B + 6 }, (_, r) => clamp(1 - (r - 1) / B, 0, 1));
      deepOut(); deepIn(); ions();
      /* what stands in the sheet farther back: [x share, how far back 0..1, kind] */
      const list = tall ? [[0.1, 0.72, 0], [0.33, 0.5, 1], [0.5, 0.8, 2], [0.68, 0.56, 0], [0.9, 0.75, 1], [0.93, 0.38, 3], [0.2, 0.36, 3]] : [[0.045, 0.52, 0], [0.275, 0.6, 2], [0.33, 0.36, 3], [0.52, 0.66, 1], [0.69, 0.48, 0], [0.93, 0.62, 1], [0.58, 0.34, 3], [0.84, 0.76, 2]];
      m.farP = list.map(([u, z, kind], i) => { const f = (1 - z * 0.62) * k * 0.9, R = kind === 0 ? [VI, TE, RO, null][0] : kind === 1 ? TE : RO; return { x: W * u, z, kind, f, i, s: kind === 3 ? null : A.blob({ parts: [[-6 * f, 0, 6 * f], [5 * f, -1 * f, 6.5 * f], [0, -5 * f, 5 * f], [1 * f, 3 * f, 6 * f]], ramp: ramp(R[0], R[1], R[1], R[2], z > 0.6 ? R[2] : R[3]), lump: 0.3, seed: i + 2, dith: 0.2, outline: RK[0] }) }; });
    }
    /** light from above, and far off a neighbour's skin */
    function deepOut() {
      const { W, H, tall, low } = m, s = m.dOut = new V6.Surface(W, H), D = ramp(RK[0], LY[1], RK[2]);
      const x0 = W * 0.2, y1 = m.ym - m.back - 4;
      for (const [a, w, e] of [[-0.1, 0.05, 0.5], [0.12, 0.09, 0.62], [0.38, 0.05, 0.42], [0.6, 0.075, 0.4]]) for (let y = 0; y < y1; y++) { const cx = x0 + W * a + y * 0.42, hw = W * w * (0.55 + 0.5 * y / Math.max(1, y1)); for (let x = Math.round(cx - hw); x < cx + hw; x++) { const q = (1 - Math.abs(x - cx) / hw) * e * (1 - y / y1 * 0.7); if (q > bay(x, y)) s.p(x, y, D[1]); if (q - 0.42 > bay(x + 2, y + 1)) s.p(x, y, D[2]); } }
      if (tall) {
        const C = A.curve([[-10, m.top + 40], [W * 0.3, m.top + 62], [W * 0.62, m.top + 50], [W + 12, m.top + 4]]);
        A.sheet(s, C, { w: 6, ramp: ramp(RK[0], RK[1], RK[1], RK[2]), tail: [col(RK[0]), col(RK[0]), col(RK[1])], ink: null });
        for (let i = 0; i < 9; i++) { const p = A.at(C, 14 + i * 23); s.spr(A.blob({ r: 3.6, n: 4, seed: i + 1, ramp: ramp(RK[0], RK[1], RK[1], RK[2]), lump: 0.2, dith: 0, outline: null }), Math.round(p[0]), Math.round(p[1])); }
      }
      /* antibodies and other large proteins that drift by, dim */
      if (!low) for (const [u, v, a, i] of tall ? [[0.8, 0.27, 1.2, 1], [0.2, 0.3, 2.2, 2]] : [[0.875, 0.16, 1.1, 1], [0.33, 0.1, 2.3, 2]]) { const p = m.at(u, v), parts = []; for (const r of [a, a + 2.2, a - 2.2]) for (const q of [2, 6, 10]) parts.push([Math.cos(r) * q, Math.sin(r) * q, q > 9 ? 3.4 : 2.8]); s.spr(A.blob({ parts, ramp: ramp(RK[0], LY[0], LY[1], LY[1]), lump: 0.2, dith: 0, seed: i, outline: RK[0] }), p[0], p[1]); }
    }
    /** inside: the mesh of actin right under the sheet, and dim shapes deeper down */
    function deepIn() {
      const { W, H, tall, low, s: k } = m, s = m.dIn = new V6.Surface(W, H), D = ramp(LN[2], LN[4], LN[5], LN[6], RK[0]), y0 = m.ym + m.w / 2;
      const R = rng(17), tube = (a, b, c) => A.tube(s, [a, b, c], { w: 5, ramp: [D[1], D[2], D[2], D[3]], bead: 4, ink: LN[2] });
      if (tall) { tube([-8, H * 0.86], [W * 0.5, H * 0.8], [W + 8, H * 0.68]); tube([W * 0.12, H + 6], [W * 0.3, H * 0.86], [W * 0.42, H * 0.6]); } else if (!low) { tube([-8, H * 0.8], [W * 0.3, H * 0.88], [W * 0.62, H + 8]); tube([W * 0.52, H * 0.7], [W * 0.7, H * 0.86], [W * 0.78, H + 8]); }
      for (let i = 0; i < (tall ? 16 : 11); i++) { const x = R() * W, y = lerp(y0 + 26 * k, H + 4, R()), r = 5 + R() * 7; s.spr(i % 3 === 0 ? A.vesicle(Math.round(Math.min(r, 9) * 2) / 2, { ramp: [D[0], D[1], D[2], D[3], D[4]], load: null }) : A.blob({ r: r * k, n: 6, seed: i + 2, ramp: [D[1], D[2], D[2], D[3]], lump: 0.4, dith: 0.2, outline: LN[2] }), Math.round(x), Math.round(y)); }
      m.cortex = []; const step = low ? 9 : 13; for (let x = -step; x < W + step * 2; x += step) for (let r = 0; r < (low ? 1 : 2); r++) m.cortex.push([x + (R() - 0.5) * 6, y0 + (r * 11 + 3 + R() * 3) * (low ? 0.6 : 1), x + step * (R() > 0.5 ? 1.5 : -1.1) + (R() - 0.5) * 8, y0 + (r * 11 + 15 + R() * 5) * (low ? 0.6 : 1), r]);
      m.mid = A.crowd({ W, H, n: Math.round(W * (H - m.ym) / 1500), seed: 9, r: [2.5, 6], amp: 1.4, ramp: ramp(LN[3], RK[0], TP.music[0], TP.music[1], PL[4]), only: (x, y) => y > y0 + 16 * k });
      m.fine = A.crowd({ W, H, n: Math.round(W * (H - m.ym) / 420), seed: 19, r: [1, 2], amp: 1.8, ramp: ramp(LN[6], RK[0], RK[0], PL[3]), only: (x, y) => y > y0 + 6 });
    }
    /** many sodium outside and few inside; with potassium it is the other way round */
    function ions() {
      const { W, H, low, tall } = m, R = rng(41), put = (kind, n, y0, y1, big, d) => { const l = []; for (let i = 0; i < n * 40 && l.length < n; i++) { const x = R() * W, y = lerp(y0, y1, R()); if (l.some(p => Math.hypot(p.x - x, p.y - y) < d) || Math.hypot(x - 20, y - m.top - 18) < 20) continue; l.push({ kind, x, y, a: R() * 6, b: R() * 6, u: 0.7 + R() * 0.7, big: l.length < big ? 2 : 1 }); } return l; };
      const yo = m.ym - m.w / 2 - 8, yi = m.ym + m.w / 2 + 12, a = W * (yo - 4), b = W * (H - yi);
      m.outs = put('sodium', Math.round(a / (tall ? 620 : 470)), 4, yo, low ? 0 : 7, 11).concat(put('potassium', low ? 1 : 3, 10, yo - 8, 0, 20)); m.ins = put('potassium', Math.round(b / (tall ? 1050 : 620)), yi, H - 2, low ? 0 : 6, 13).concat(put('sodium', low ? 1 : 3, yi, H, 0, 20));
      if (!low) for (let i = 0; i < 4; i++) m.ins.push({ kind: 'atp', x: W * (0.12 + 0.25 * i), y: lerp(yi + 26, H - 8, hash(i, 4, 4)), a: i, b: i * 2, u: 0.6, big: 3 });
    }

    /* ------------------------------------------------------- how the sheet lies */
    const swell = (x, t) => m.s * (m.low ? 0.6 : 1) * (2.3 * Math.sin(x * 0.052 - t * 0.62) + 1.4 * Math.sin(x * 0.097 + t * 0.47 + 1));
    const rest = x => m.ym + H0[clamp(Math.round(x), 0, m.W + 100)];
    /** the height of its middle at x now */
    const mid = x => { const i = clamp(x / 2, 0, wave.length - 2), j = Math.floor(i); return rest(x) + lerp(wave[j], wave[j + 1], i - j); };
    const poke = (x, v) => { const c = x / 2; for (let i = Math.max(0, Math.floor(c - 12)); i < Math.min(vel.length, c + 12); i++) { const q = (i - c) / 6; vel[i] += v * 12 * Math.exp(-q * q); } };
    /** a sheet that rings when it is struck: a wave that runs out both ways and dies down */
    function ripple(dt) {
      if (!V6.motion) { wave.fill(0); vel.fill(0); return; }
      const n = 3, h = Math.min(dt, 0.05) / n, L = wave.length;
      for (let k = 0; k < n; k++) {
        for (let i = 0; i < L; i++) { const a = wave[Math.max(0, i - 1)], b = wave[Math.min(L - 1, i + 1)]; vel[i] += ((a + b - 2 * wave[i]) * 2600 - wave[i] * 42 - vel[i] * 3.2) * h; }
        for (let i = 0; i < L; i++) wave[i] = clamp(wave[i] + vel[i] * h, -30, 40);
      }
    }
    /* the pit: a patch of the sheet that is part of a ball, and a rounded lip where the flat sheet bends into it.
       b: the angle from its lowest point to where the lip begins, 0 flat .. NECK a ball that hangs by a neck .. TIGHT pinched */
    const NECK = 2.46, TIGHT = 2.7, PINCH = 2.09;                                                                // PINCH: when in `kc` it comes off
    function pitAt(b) { const q = Math.min(b, NECK), R = lerp(60, 2 * NECK * m.Rf / m.k, q / NECK) * m.k / (2 * q), f = m.f, y0 = mid(m.xp); return { b, R, f, y0, X: (R + f) * Math.sin(b), y: y0 + f - (R + f) * Math.cos(b) }; }
    function line(b) {
      const { W, xp } = m, pts = [], q = b > 0.06 ? pitAt(b) : null;
      if (!q) { for (let x = -14; x <= W + 14; x += 7) pts.push([x, mid(x)]); return A.curve(pts); }
      const xl = xp - q.X, xr = xp + q.X, n = Math.max(1, Math.round(b * 3)), u = Math.max(4, Math.round(b * 7));
      for (let x = -14; x < xl - 4; x += 7) pts.push([x, mid(x)]);
      for (let i = 0; i < n; i++) { const a = b * i / n; pts.push([xl + q.f * Math.sin(a), lerp(mid(xl), q.y0, i / n) + q.f - q.f * Math.cos(a)]); }
      for (let i = 0; i <= u; i++) { const a = -b + 2 * b * i / u; pts.push([xp + Math.sin(a) * q.R, q.y + Math.cos(a) * q.R]); }
      for (let i = n - 1; i >= 0; i--) { const a = b * i / n; pts.push([xr - q.f * Math.sin(a), lerp(mid(xr), q.y0, i / n) + q.f - q.f * Math.cos(a)]); }
      for (let x = Math.ceil((xr + 4 + 14) / 7) * 7 - 14; x <= W + 14; x += 7) pts.push([x, mid(x)]);
      return A.curve(pts);
    }
    /** half as wide as the pit is at height y, along the middle of the sheet */
    const wide = (q, y) => { const yt = q.y + q.R * Math.cos(q.b); if (y >= yt) return Math.sqrt(Math.max(0, q.R * q.R - (y - q.y) * (y - q.y))); const d = y - q.y0 - q.f; return q.X - Math.sqrt(Math.max(0, q.f * q.f - d * d)); };
    const nearest = (C, x) => { let best = 0, bd = 1e9; for (let i = 0; i < C.n; i++) { const d = Math.abs(C.x[i] - x); if (d < bd) { bd = d; best = i; } } return best; };

    /* ------------------------------------------------------------ the pump
       axes: u across, v from the middle of the sheet down into the cell.
       o: -1 open to the inside, 0 shut on both sides, 1 open to the outside. Its two halves part below or above, never both */
    /** a helix that goes through the sheet, as a row of balls: from pt to pt, r thick, z in front */
    const rod = (pts, r, z) => { const out = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let j = i > 1 ? 1 : 0; j <= n; j++) out.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n), r, z]); } return out; };
    const HALF = rod([[23, -15], [26, 0], [23, 15]], 4.6, -2.5).concat(rod([[17, -20], [21, 0], [18, 19]], 5, 0), rod([[8.5, -21], [13.5, -2], [9, 21]], 5, 2.5)), LEFT = [[16, 30, 10.5], [14, 41, 9], [24, 35, 8]], RIGHT = [[15, 30, 10], [21, 41, 11.5], [29, 32, 8.5], [15, 50, 8]];
    const wallArt = () => lumps('Pw', [[-8, -14, 9, -4], [8, -14, 9, -4], [-9, -3, 9, -4], [9, -3, 9, -4], [0, -8, 9, -4], [-9, 8, 9, -4], [9, 8, 9, -4], [0, 4, 9, -4], [-7, 19, 9, -4], [7, 19, 9, -4], [0, 14, 9, -4]], m.k, 0, ramp(LN[2], VI[0], VI[0], VI[1]), { lump: 0.5, seed: 9 });
    /** how far out a half stands at v. An end that is not open is shut: there the two halves lean in until they touch */
    const give = (v, o) => (o < 0 ? -o * clamp((v + 3) * 0.46, 0, 10.5) : o * clamp((5 - v) * 0.46, 0, 9.5)) - 3.4 * S1((-6 - v) / 13) * (1 - clamp(o, 0, 1)) - (3.9 * S1((v - 6) / 13) + (v > 22 ? 1.2 : 0)) * (1 - clamp(-o, 0, 1));
    function pumpArt(side, o) {
      o = Math.round(o * 8) / 8; const sg = side ? 1 : -1, k = m.k, list = HALF.concat(side ? RIGHT : LEFT).map(p => [sg * (p[0] + give(p[1], o)), p[1], p[2], p[3] === undefined ? 2 : p[3]]);
      if (side) list.push([17 + give(-24, o), -27, 6, 1], [21 + give(-24, o), -33, 4.4, 1]);
      return lumps('P' + side + o, list, k, 0, VI.slice(0, 5), { lump: 0, dith: 0, join: 0.5, lo: 0.3, k: 0.7 });
    }
    const SEAT3 = [[0, -3], [-4.5, 5], [4.5, 5]], SEAT2 = [[0, -5], [0, 6]], big2 = kind => A.molecule(kind, m.k < 0.7 ? 1 : 2);
    function pump(g, c, t, on) {
      const k = m.k, z = spotAt(m.xpump, Math.round(mid(m.xpump)), 0), put = (s, u, v) => { const e = z.at(u * k, v * k); g.spr(s, Math.round(e[0]), Math.round(e[1])); };
      const o = c < 0.8 ? -1 : c < 1 ? -1 + S1((c - 0.8) / 0.2) : c < 1.03 ? 0 : c < 1.27 ? ease.outBack(part(c, 1.03, 1.27)) : c < 2.06 ? 1 : c < 2.22 ? 1 - S1(part(c, 2.06, 2.22)) : c < 2.3 ? 0 : c < 2.52 ? -ease.outBack(part(c, 2.3, 2.52)) : -1;
      m.po = o;
      const L = pumpArt(0, o), Rr = pumpArt(1, o);
      if (on) { g.ring(L, z.x, z.y, CREAM); g.ring(Rr, z.x, z.y, CREAM); }
      /* the wall behind its cavity */
      g.spr(wallArt(), z.x, z.y);
      const Na = big2('sodium'), Ka = big2('potassium'), ions2 = [];
      /* three sodium: up out of the cell, in, and away on the other side */
      const from3 = [[-14, 74], [6, 82], [22, 72]], to3 = [[-25, -49], [2, -60], [27, -52]], from2 = [[-22, -58], [20, -64]], to2 = [[-13, 72], [15, 78]];
      if (c > 0 && c < 2.4) SEAT3.forEach((s, i) => {
        const a = part(c, 0.02 + i * 0.12, 0.3 + i * 0.12), b = part(c, 1.2 + i * 0.05, 1.46 + i * 0.05), out = part(c, 2.05, 2.4); if (a <= 0) return;
        const mouth = [s[0] * 0.4, 30], p = b <= 0 ? (a < 0.65 ? mix(from3[i], mouth, ease.inOutSine(a / 0.65)) : mix(mouth, s, ease.outCubic((a - 0.65) / 0.35))) : (b < 0.35 ? mix(s, [s[0] * 0.5, -24], ease.inQuad(b / 0.35)) : mix([s[0] * 0.5, -24], to3[i], ease.outCubic((b - 0.35) / 0.65)));
        ions2.push([Na, p[0], p[1] - out * 40 + (b === 1 ? slow(t * 3, i, 1) : 0), out, b >= 1]);
      });
      if (c > 1.4) SEAT2.forEach((s, i) => {
        const a = part(c, 1.5 + i * 0.12, 1.8 + i * 0.12), b = part(c, 2.42 + i * 0.1, 2.8 + i * 0.1); if (a <= 0) return;
        const mouth = [0, -24], p = b <= 0 ? (a < 0.65 ? mix(from2[i], mouth, ease.inOutSine(a / 0.65)) : mix(mouth, s, ease.outCubic((a - 0.65) / 0.35))) : (b < 0.35 ? mix(s, [0, 30], ease.inQuad(b / 0.35)) : mix([0, 30], to2[i], ease.outCubic((b - 0.35) / 0.65)));
        ions2.push([Ka, p[0], p[1] + (b === 1 ? slow(t * 3, i, 1) : 0), 0, b >= 1]);
      });
      const inside = ions2.filter(q => Math.abs(q[2]) < 34), away = ions2.filter(q => Math.abs(q[2]) >= 34);
      for (const q of inside) put(q[0], q[1], q[2]);
      g.spr(L, z.x, z.y); g.spr(Rr, z.x, z.y);
      for (const q of away) if (q[3] < 1) { const e = z.at(q[1] * k, q[2] * k); if (q[3] === 0) g.ring(q[0], Math.round(e[0]), Math.round(e[1]), WHITE); g.spr(q[0], Math.round(e[0]), Math.round(e[1])); }
      /* one ATP: it lands on the right lobe, its last phosphate stays on the pump, the rest leaves; the phosphate comes off as the pump turns back */
      const n = part(c, 0.36, 0.58), cut = c >= 0.66, dock = [30, 43], ph1 = [12.5 + give(28, o), 25];
      if (c > 0.34 && c < 0.66) { const e = mix([66, 72], dock, ease.outCubic(n)); m.low ? A.mol(g, 'atp', z.x + e[0] * k, z.y + e[1] * k, 1) : put(atpArt(3), e[0], e[1]); }
      if (cut && c < 1.05) { const w = part(c, 0.68, 1.02), e = mix(dock, [70, 66], ease.inOutSine(w)); if (w < 1) m.low ? A.mol(g, 'adp', z.x + e[0] * k, z.y + e[1] * k, 1) : put(atpArt(2), e[0], e[1]); }
      if (cut && c < 2.5) { const a = part(c, 0.66, 0.76), b = part(c, 2, 2.42), e = b > 0 ? mix(ph1, [-20, 72], ease.inOutSine(b)) : mix(dock, ph1, ease.inOutSine(a)); if (b < 1) put(m.low ? A.molecule('phosphate', 1) : phosArt(), e[0], e[1]); }
      if (c > 0.64 && c < 0.74 && V6.motion) { const e = z.at(dock[0] * k, dock[1] * k); spark(g, e[0], e[1], 5 + Math.round((c - 0.64) * 60)); }
      /* its sugar chain, outside */
      const e = z.at((21 + give(-24, o)) * k, -36 * k); sugars(g, e[0], e[1], k, t, 3);
    }
    /** a branched chain of sugars: only ever on the outside */
    function sugars(g, x, y, k, t, n) {
      const C = HUE.green, w = 0.9 * Math.sin(t * 0.9 + x * 0.1), s = k < 0.7 ? 2 : 3; let px = x, py = y;
      const bead = (a, b, c) => { a = Math.round(a); b = Math.round(b); g.r(a - 1, b - 1, s, s, c); g.p(a - 1, b - 1, C[5]); };
      for (let i = 1; i <= n; i++) { px = x + w * i * 0.5; py = y - i * 3 * Math.max(0.7, k); bead(px, py, C[3]); }
      for (const sg of [-1, 1]) for (let i = 1; i <= 2; i++) bead(px + sg * i * 2.6 * Math.max(0.7, k) + w, py - i * 2.4 * Math.max(0.7, k), C[i === 2 ? 4 : 3]);
    }

    /* ---------------------------------------------------------- the channel */
    const GATE = rod([[18, -16], [17, 16]], 4.4, -2.5).concat(rod([[13.5, -20], [12.5, 0], [12, 20]], 4.6, 0), rod([[9, -15], [7.5, -4], [7.4, 4], [4.1, 11], [4.1, 17], [4.6, 22]], 4.2, 2.5));     // shut: its two inner rods touch from the middle down
    const cwall = () => lumps('Cw', [[0, -14, 9, -4], [0, -5, 8, -4], [0, 5, 9, -4], [0, 14, 8, -4]], m.k, 0, ramp(LN[3], TE[0], TE[1]), { lump: 0.5, seed: 9 });
    function channel(g, o, t, on) {
      const k = m.k, z = spotAt(m.xch, Math.round(mid(m.xch)), 0), q = Math.round(o * 6) / 6, half = sg => lumps('C' + sg + q, GATE.map(p => [sg * (p[0] + (p[1] > 4 ? q * Math.min(6, (p[1] - 4) * 0.5) : 0)), p[1], p[2], p[3]]), k, 0, TE.slice(0, 5), { lump: 0, dith: 0, join: 0.5, lo: 0.3, k: 0.7 });
      const a = half(-1), b = half(1); if (on) { g.ring(a, z.x, z.y, CREAM); g.ring(b, z.x, z.y, CREAM); }
      g.spr(cwall(), z.x, z.y);
      if (o > 0.02) rush(g, z, t);
      g.spr(a, z.x, z.y); g.spr(b, z.x, z.y);
      if (o > 0.4) rush(g, z, t, true);
      sugars(g, z.x - 11 * k, z.y - 21 * k, k, t + 2, 2);
    }
    /** sodium, down its slope: gathers at the mouth, goes through in single file, spreads. r: seconds since the gate opened, long: how long it is open */
    function rush(g, z, t, front) {
      const f = fx && fx.k === 'channel', r = f ? fx.t - 0.02 : blink.r, long = f ? 1.36 : 0.22, k = m.k, s = head(m.low ? 3 : 5, HUE.blue.slice(1)), n = Math.round(long * 34);
      const time = V6.motion ? r : 1;
      for (let i = 0; i < n; i++) {
        const q = time - i / 34 + 0.22; if (q < 0 || q > 1.25) continue;                                      // its own clock: 0 far out, 0.22 at the mouth, 0.42 through
        const a = hash(i, 3, 7) - 0.5, b = hash(i, 5, 7) - 0.5; let u, v;
        if (q < 0.22) { const w = q / 0.22; u = a * 46 * (1 - w) * (1 - w); v = lerp(-44 + 10 * b, -15, w * w); } else if (q < 0.42) { u = (q > 0.3 ? a * 3 : 0); v = lerp(-15, 22, (q - 0.22) / 0.2); } else { const w = (q - 0.42) / 0.83, e = ease.outCubic(w); u = a * 74 * e; v = 22 + (44 + 34 * b) * e; if (w > 0.8 && (i & 1)) continue; }
        const thin = q > 0.22 && q < 0.42; if (front ? !thin : thin) continue;
        const e = z.at(u * k, v * k); g.spr(s, Math.round(e[0]), Math.round(e[1]));
      }
    }
    const GO = 7;                                                                                                    // so many places the marked lipid is pushed
    const blink = { r: 9 };                                                                                          // when nobody clicks it opens now and then, for a moment

    /* ------------------------------------------- what the receptors catch */
    const NR = 7, SPREAD = [-46, -33, -19, -5, 12, 28, 43];                                                       // in a low window the outer two are left out (skip): the pit is smaller there
    const headArt = a => lumps('R', [[0, 7, 2.6], [0, 3.5, 2], [0, 0.5, 2.4], [0, -2.6, 2], [-3.2, -5.2, 2.1], [3.2, -5.2, 2.1]], m.k, Math.round(a * 10) / 10, RO.slice(0, 5), { lump: 0, dith: 0, join: 0.8 });
    /** one receptor: its head and two arms outside, one thin stem through the whole sheet, and its end on the inside, where the cage builds up */
    const recArt = a => { a = Math.round(a * 10) / 10; return A.memo(['en-rec', m.k, m.w, a].join(), () => {
      const k = m.k, end = m.w / k + 4.5, n = Math.ceil(end * k) + 5, s = new V6.Surface(n * 2 + 1, n * 2 + 1), at = v => [n - Math.sin(a) * v * k, n + Math.cos(a) * v * k], p = at(5), q = at(end);
      if (m.low) s.line(Math.round(p[0]), Math.round(p[1]), Math.round(q[0]), Math.round(q[1]), RO[2]); else thick(s, [p[0] - 0.5, p[1] - 0.5], [q[0] - 0.5, q[1] - 0.5], RO[2]);
      if (m.low) s.r(Math.round(q[0]), Math.round(q[1]), 2, 2, RO[3]); else s.spr(lumps('Re', [[0, 0, 2.4]], k, 0, RO.slice(0, 5), { lump: 0, dith: 0 }), Math.round(q[0]), Math.round(q[1]));
      s.spr(headArt(a), n, n); s.ax = s.ay = n; return s;
    }); };
    const load = () => (m.low ? A.protein(2, 2, HUE.flame.slice(1)) : A.memo('en-load', () => A.blob({ parts: [[0, 0, 3.4]], ramp: HUE.flame.slice(1), lump: 0, dith: 0 })));
    /** a stroke two px thick: the legs of clathrin are thick rods */
    const thick = (g, a, b, c) => { const n = Math.max(1, Math.round(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])))); for (let i = 0; i <= n; i++) g.r(Math.round(lerp(a[0], b[0], i / n)), Math.round(lerp(a[1], b[1], i / n)), 2, 2, c); };
    const edge = (g, a, b) => { const n = Math.max(1, Math.round(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])))); for (let i = 0; i <= n; i++) g.r(Math.round(lerp(a[0], b[0], i / n)) - 1, Math.round(lerp(a[1], b[1], i / n)) - 1, 4, 4, INK); };
    /** a clathrin piece: three bent legs */
    function legs(g, x, y, a, k) { for (const pass of [0, 1]) for (let j = 0; j < 3; j++) { const b = a + j / 3 * TAU, p = [x + Math.cos(b) * 5 * k, y + Math.sin(b) * 5 * k], q = [p[0] + Math.cos(b + 0.9) * 4.4 * k, p[1] + Math.sin(b + 0.9) * 4.4 * k]; if (!pass) { edge(g, [x, y], p); edge(g, p, q); } else { thick(g, p, q, BO[3]); thick(g, [x, y], p, BO[4]); } } g.r(Math.round(x), Math.round(y), 2, 2, BO[5]); }
    /** the cage, cut like the sheet it holds: always on the inside of the cell. Its near row of six-sided holes, and behind it, dim, the next one.
        n: how much of it is there, 0..1, from its middle out */
    function coat(g, C, mid0, reach2, n, closed) {
      const k = m.k, st = (closed ? C.len / Math.round(C.len / (9 * k) / 2) / 2 : 9 * k), N2 = Math.floor(reach2 / st), low2 = m.w / 2 + 3 * k;
      for (const row of [1, 0]) {
        const at2 = (s, q) => { let j = Math.round((mid0 + s) / C.step); j = closed ? ((j % C.n) + C.n) % C.n : clamp(j, 0, C.n - 1); const f = -(m.w / 2 + q * k); return [C.x[j] + C.nx[j] * f, C.y[j] + C.ny[j] * f]; }, list = [];
        for (let i = -N2; i <= (closed ? N2 : N2); i++) { if (Math.abs(i) > n * N2 + 0.01) continue; const o = ((i + row) & 1), p = at2(i * st, (o ? 2 : 7.5) + row * 4.5), up = clamp(p[0], 0, m.W - 1); if (!closed && p[1] < mid(up) + low2) { list.push(null); continue; } list.push([p, o ? null : at2(i * st, 12)]); }
        for (const pass of row ? [1] : [0, 1]) for (let i = 0; i < list.length; i++) {
          const a = list[i], b = list[i + 1]; if (!a) continue;
          if (b) { if (!pass) edge(g, a[0], b[0]); else thick(g, a[0], b[0], row ? BO[1] : BO[4]); }
          if (a[1] && !row) { if (!pass) edge(g, a[0], a[1]); else thick(g, a[0], a[1], BO[3]); }
          if (pass && !row) g.r(Math.round(a[0][0]), Math.round(a[0][1]), 2, 2, BO[5]);
        }
      }
    }
    /** c: 0..1 they gather, 1..2 it folds in, 2..3 it comes loose */
    const bend = c => (c < 0.5 ? 0 : c < 1 ? 0.42 * S1((c - 0.5) / 0.5) : c < 2 ? 0.42 + (NECK - 0.42) * ease.inOutSine(part(c, 1.02, 1.9)) : c < PINCH ? NECK + (TIGHT - NECK) * S1((c - 2) / 0.09) : 0);
    function catching(g, C, c, t, stage) {
      const k = m.k, b = bend(c), whole = c >= PINCH, i0 = whole || b < 0.06 ? nearest(C, m.xp) : 0, L = lerp(60, 2 * NECK * m.Rf / k, Math.min(1, b / NECK)) * k;
      const sm = i0 ? i0 * C.step : middle(C, b), near2 = S1(c / 0.62);
      if (!stage) return;
      /* the receptors: from where they stood to one place, each with what it caught */
      const list = []; if (!whole) for (let i = m.skip; i < NR - m.skip; i++) {
        const s0 = SPREAD[i] * (m.tall ? 0.72 : 1) * k + slow(t, i * 2, 2.4 * (1 - near2)), s1 = (i - 3) * (b > 0.42 ? lerp(8, 17.5, Math.min(1, (b - 0.42) / (NECK - 0.42))) : 8) * k, s = sm + lerp(s0, s1, near2), j = clamp(Math.round(s / C.step), 0, C.n - 1);
        list.push([i, C.x[j], C.y[j], Math.atan2(C.nx[j], -C.ny[j])]);
      }
      if (c > 0.3 && !whole) coat(g, C, sm, L / 2 - 2, part(c, 0.34, 1), false);
      if (S.catch.on) for (const [, x, y, a] of list) { const e = spotAt(x, y, a).at(0, -m.w / 2 - 2 * k); g.ring(headArt(a), Math.round(e[0]), Math.round(e[1]), CREAM); }      // all of them first: one line round a group
      for (const [i, x, y, a] of list) {
        const s = spotAt(x, y, a), w = m.w / 2, e = s.at(0, -w - 2 * k), r = recArt(a);
        g.spr(r, Math.round(e[0]), Math.round(e[1]));
        const got = part(c, 0.02 + i * 0.05, 0.3 + i * 0.05), h = s.at(0, -w - 9.6 * k);
        if (got > 0) { const p = mix([m.xp + (i - 3) * 23 * k + 8, y - (62 + 14 * hash(i, 2, 8)) * k], h, ease.inOutSine(got)); g.spr(load(), Math.round(p[0]), Math.round(p[1])); if (got > 0.93 && got < 1 && V6.motion) spark(g, p[0], p[1], 6); }
        else if (!V6.motion ? i % 3 === 1 : (t * 0.12 + i * 0.37) % 1 < 0.45) g.spr(load(), Math.round(h[0]), Math.round(h[1]));                    // idle: one comes, stays a while, goes
      }
      /* the collar that will pinch the neck */
      if (c > 1.72 && !whole) { const w = part(c, 1.72, 1.92), q = pitAt(b), y = q.y0 + q.f + 3 * k; for (const sg of [-1, 1]) for (let j = 0; j < 3; j++) { if (w < j / 3) continue; const x = m.xp + sg * (q.X - q.f + m.w / 2 + (2 + Math.abs(j - 1) * 1.4) * k); g.spr(lumps('D', [[0, 0, 3.2]], k, 0, TE.slice(1), { lump: 0, dith: 0 }), Math.round(x), Math.round(y + (j - 1) * 4.6 * k)); } }
      if (whole) bubble(g, c, t);
    }
    /** px along C to the lowest point of the pit */
    function middle(C, b) { if (b < 0.06) return nearest(C, m.xp) * C.step; let best = 0, by = -1; for (let i = 0; i < C.n; i++) if (Math.abs(C.x[i] - m.xp) < 3 && C.y[i] > by) { by = C.y[i]; best = i; } return best * C.step; }
    /** the bubble on its own, cut open: a bit of the outside, now inside. The cage falls apart at once */
    function bubble(g, c, t, off) {
      const k = m.k, u = part(c, PINCH, 3), R = m.Rf, w = ease.inOutSine(part(u, 0.12, 1)), y0 = mid(m.xp) + m.f - (R + m.f) * Math.cos(TIGHT), tx = m.away[0], floor = m.H - R - m.w / 2 - 3, ty = Math.min(Math.max(m.away[1], y0 + 14), floor), x = lerp(m.xp, tx, w) + slow(t, 2, 1.5) + (off || 0) * 60, y = lerp(Math.min(y0 + 5 * k * S1(u / 0.12), floor), ty, w) + slow(t, 5, 1.5) + (off || 0) * 70;
      const ring2 = []; for (let i = 0; i < 26; i++) { const a = -i / 26 * TAU + 0.6; ring2.push([x + Math.cos(a) * R * (1 + 0.03 * Math.sin(a * 2 + t * 2)), y + Math.sin(a) * R * (1 - 0.03 * Math.sin(a * 2 + t * 2))]); }
      const D = A.curve(ring2.reverse(), { closed: true }), up = 0.5 * m.w;
      lumen(g, x, y, R);
      sheetOf(g, D, t, true);
      const nr = NR - 2 * m.skip; for (let i = 0; i < nr; i++) { const j = Math.round(((i + 0.5) / nr) * D.n) % D.n, a = Math.atan2(D.nx[j], -D.ny[j]), s = spotAt(D.x[j], D.y[j], a), e = s.at(0, up + 2 * k), r = recArt(a + Math.PI); g.spr(r, Math.round(e[0]), Math.round(e[1])); const h = s.at(0, up + 9.6 * k); g.spr(load(), Math.round(h[0]), Math.round(h[1])); }
      const burst = part(u, 0.03, 0.42);
      if (burst < 0.02) { const E = Object.assign({}, D, { nx: D.nx.map(v => -v), ny: D.ny.map(v => -v) }); coat(g, E, 0, D.len / 2, 1, true); }
      else if (u < 0.97) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3, d = (R + m.w / 2 + 5 * k) + ease.outCubic(burst) * (16 + 18 * hash(i, 1, 6)) * k + u * 8, px = lerp(m.xp, x, 0.5) + Math.cos(a) * d, py = lerp(y0, y, 0.5) + Math.sin(a) * d * 0.92 + u * 10; if (py < mid(clamp(px, 0, m.W - 1)) + m.w / 2 + 7) continue; if (u > 0.75 && i % 2) continue; legs(g, px, py, a + burst * 4 + i, Math.max(0.7, k)); }
    }
    /** the hollow of the pit and of the bubble: the water of the outside, and the far wall in it */
    function lumen(g, x, y, R) {
      const n = Math.ceil(R); for (let j = -n; j <= n; j++) { const w = Math.sqrt(Math.max(0, R * R - j * j)); for (let i = Math.ceil(-w); i <= w; i++) { const X = Math.round(x + i), Y = Math.round(y + j), q = (i + j) / (R * 1.4); g.p(X, Y, q > 0.15 + bay(X, Y) * 0.5 ? RK[1] : RK[0]); } }
    }

    /* ------------------------------------------------------------ the lipids */
    const lipOpt = { ink: INK, tail: ramp(PL[2], PL[4], PL[6]), ramp: ramp(P.ladder.day[1], P.ladder.day[2], P.ladder.day[3], P.ladder.day[4], P.ladder.day[5]) };
    const idAt = (i, s) => { const a = m.id[s]; return a[((i + 14) % a.length + a.length) % a.length]; };
    function sheetOf(g, C, t, own) { Object.assign(lipOpt, { hot: own ? null : TINT[4], w: m.w, d: m.d, sp: m.sp, t, tint: own ? (i, s) => TINT[hash(i, s, 5) > 0.9 ? 1 + (i & 1) : 0] : (i, s) => TINT[idAt(i, s)], move: own ? null : (i, s) => m.mv[s][(i + 14) % m.mv[s].length] || 0 }); bilayer(g, C, lipOpt); }
    /** two neighbours change places */
    function trade(i, s, d) { if (swaps.some(q => q.s === s && Math.abs(q.i - i) < 2)) return false; swaps.push({ i, s, t: 0, d: d || 0.5 }); return true; }
    function drift(dt) {
      for (const s of [1, -1]) m.mv[s].fill(0);
      for (let j = swaps.length - 1; j >= 0; j--) {
        const q = swaps[j], a = m.id[q.s]; q.t += dt; const e = S1(q.t / q.d);
        if (e >= 1) { const v = a[q.i]; a[q.i] = a[q.i + 1]; a[q.i + 1] = v; swaps.splice(j, 1); continue; }
        m.mv[q.s][q.i] = e * m.sp; m.mv[q.s][q.i + 1] = -e * m.sp;
      }
      if (!V6.motion) return;
      if ((nextSwap -= dt) < 0) { nextSwap = 0.16; const s = Math.random() < 0.5 ? 1 : -1, i = 4 + Math.floor(Math.random() * (m.W / m.sp + 14)); if (s < 0 || (i !== mark && i + 1 !== mark)) trade(i, s, 0.7); }
      if (!(fx && fx.k === 'lipid') && (wander -= dt) < 0) { wander = 1.1 + Math.random(); const d = mark < m.home ? 1 : mark > m.home + GO ? -1 : Math.random() < 0.5 ? 1 : -1; if (trade(d > 0 ? mark : mark - 1, 1, 0.6)) mark += d; }
      if (fx && fx.k === 'lipid' && fx.left > 0 && !swaps.some(q => q.own)) { const i = headed > 0 ? mark : mark - 1; for (let j = swaps.length - 1; j >= 0; j--) if (swaps[j].s === 1 && Math.abs(swaps[j].i - i) < 2) swaps.splice(j, 1); if (trade(i, 1, 0.17 + 0.03 * (GO - fx.left))) { swaps[swaps.length - 1].own = true; mark += headed; fx.left--; } }
    }

    /* ------------------------------------------------------ what a click does */
    const FX = {
      channel: { d: 3, still: 0.4, at(u) { fx.open = u < 0.02 ? 0 : u < 0.08 ? ease.outBack((u - 0.02) / 0.06) : u < 0.51 ? 1 : 1 - S1((u - 0.51) / 0.06); } },
      lipid: { d: 2.4, still: 1, start() { fx.left = GO; poke(m.xl, 4); if (!V6.motion) { const a = m.id[1]; for (let j = 0; j < GO; j++) { const i = headed > 0 ? mark : mark - 1, v = a[i]; a[i] = a[i + 1]; a[i + 1] = v; mark += headed; } headed = -headed; fx.left = 0; } }, end(f) { if (V6.motion || f.left > 0) headed = -headed; } },
      me: { d: 4.8, still: 0.3, start() { fx.home = [him.x, him.y]; hop = { x: him.x, y: him.y, v: -125, n: 0, hit: false }; him.hold(() => null, 'cheer'); if (!V6.motion) { him.x = m.xl; him.y = mid(m.xl) - m.w / 2 - him.R - 1; } }, end(f) { hop = null; if (!V6.motion) wave.fill(0); free(him); him.goTo(f.home[0], f.home[1]); } }
    };
    /** he falls on it, it gives, and it throws him back up; three times and a little */
    function bounce(dt) {
      if (!hop || !V6.motion || !(dt > 0)) return;
      const n = 4, h = Math.min(dt, 0.05) / n, foot = him.R + m.w / 2 + 1;
      for (let i = 0; i < n; i++) {
        hop.x += (m.xl - hop.x) * 3.4 * h; hop.v += 420 * h; hop.y += hop.v * h;
        const c = Math.round(hop.x / 2), deep = hop.y + foot - rest(hop.x);
        if (deep > 0) {
          if (!hop.hit) { hop.hit = true; hop.n++; him.wobble(0.9); }
          hop.v += (-deep * 150 - hop.v * (hop.n > 3 ? 9 : 0.9)) * h;
          for (let j = -14; j <= 14; j++) { const q = c + j, j2 = Math.min(j * j * 4, him.R * him.R); if (q < 0 || q >= wave.length) continue; const y = hop.y + foot - (him.R - Math.sqrt(him.R * him.R - j2)) - rest(q * 2); if (y > wave[q]) { wave[q] = y; vel[q] = hop.v * 0.7; } }
        } else if (hop.hit && deep < -2) hop.hit = false;
      }
      hop.y = Math.max(hop.y, m.top - 10 + (m.low ? -14 : 0)); him.x = hop.x; him.y = hop.y; him.vx = 0; him.vy = clamp(hop.v * 0.3, -40, 40); if (him.L.action !== (hop.hit ? 'mi-ride' : 'mi-cheer')) him.act(hop.hit ? 'ride' : 'cheer', 1e9);
    }
    function begin(k) {
      if (fx && fx.k === k && V6.motion && fx.t < fx.def.d * 0.3) return;
      const again = !V6.motion && fx && fx.k === k && k !== 'lipid'; stop(); if (again) return;
      const def = FX[k]; fx = { k, def, t: 0, u: 0, open: 0 };
      if (def.start) def.start();
      api.play('membrane.' + k);
      if (!V6.motion) { fx.u = def.still; if (def.at) def.at(fx.u); }
    }
    function stop() { if (!fx) return; const f = fx; fx = null; if (f.def.end) f.def.end(f); }
    function think(dt) {
      if (was !== V6.motion) { was = V6.motion; stop(); wave.fill(0); vel.fill(0); }
      RP.update(dt); RC.update(dt);
      for (const r of [RP, RC]) if (r.i >= 0 && !r.on && !r.o && r.t > (r.i === 2 ? 9 : 45) && !S[r === RP ? 'pump' : 'catch'].on) r.reset();
      if (V6.motion && dt > 0) {
        ambient = (ambient + dt / 4.2) % 3.5; blink.r = blink.r > 6.5 ? 0 : blink.r + dt; if (gone && (gone.t += dt) > 1.6) gone = null;
        ripple(dt);
      }
      drift(dt);
      if (!fx) return;
      if (!V6.motion) { fx.u = fx.def.still; return; }
      fx.t += dt; fx.u = Math.min(1, fx.t / fx.def.d);
      if (fx.def.at) fx.def.at(fx.u);
      if (fx.t >= fx.def.d) stop();
    }

    /* ------------------------------------------------- what the pointer finds */
    const zone = (x, y, X, w, a, b) => Math.abs(x - X) < w * m.k && y > mid(X) - a * m.k && y < mid(X) + b * m.k;
    const HI = A.shapes(api, [
      { S: S.pump, has: (x, y) => zone(x, y, m.xpump, 32, 38, 56) }, { S: S.channel, has: (x, y) => zone(x, y, m.xch, 17, 27, 26) },
      { S: S.catch, has: (x, y) => { const c = kc, b = bend(c); if (c >= 2.3) return Math.hypot(x - lerp(m.xp, m.away[0], part(c, 2.3, 3)), y - lerp(mid(m.xp) + 44 * m.k, m.away[1], part(c, 2.3, 3))) < m.Rf + 9; return Math.abs(x - m.xp) < 50 * m.k * (m.tall ? 0.78 : 1) && y > mid(m.xp) - m.w / 2 - 20 * m.k && y < mid(m.xp) + m.w / 2 + (b > 0.5 ? 58 : 14) * m.k; } },
      { S: S.lipid, has: (x, y) => Math.abs(x - m.xl) < Math.max(8, (m.tall ? 13 : 22) * m.k) && Math.abs(y - mid(m.xl)) < m.w / 2 + 6 }
    ]);

    /* ------------------------------------------------------------- the frame */
    function ground(g, t) {
      const { W, H } = m, a = Math.floor(t * 3), F = m.front;
      if (a !== keyA) { keyA = a; outer.draw(wa, t); const s = m.dOut.buf, b = wa.buf; for (let i = 0; i < b.length; i++) if (s[i]) b[i] = s[i]; }
      if (a !== keyB) { keyB = a; inner.draw(wb, t + 0.16); const s = m.dIn.buf, b = wb.buf; for (let i = 0; i < b.length; i++) if (s[i]) b[i] = s[i]; }
      let lo2 = H, hi = 0; for (let x = 0; x < W; x++) { const y = F[x] = mid(x); if (y < lo2) lo2 = y; if (y > hi) hi = y; }
      lo2 = clamp(Math.floor(lo2), 0, H); hi = clamp(Math.ceil(hi), 0, H);
      const o = g.buf, A1 = wa.buf, B1 = wb.buf, n = lo2 * W, e = hi * W;
      o.set(A1.subarray(0, n), 0); o.set(B1.subarray(e), e);
      for (let y = lo2; y < hi; y++) for (let x = 0, i = y * W; x < W; x++, i++) o[i] = y < F[x] ? A1[i] : B1[i];
    }
    /** its upper face, bent by the waves; lit where it leans to the light */
    function face(g) {
      const { W, H, back, zr, tw, face: T3 } = m, n = back + 6, o = g.buf, h2 = m.w / 2;
      for (let r = 0; r < n; r++) {
        const z = zr[r], off = Math.round(z * 46), f = 1 - 0.5 * z, p = (1 - z) * (1 - z), row = r * tw;
        for (let x = 0; x < W; x++) {
          const i = x >> 1, d = H0[x + off] * f + wave[i] * p, d2 = H0[x + off + 3] * f + wave[Math.min(wave.length - 1, i + 2)] * p, sl = d2 - d, b = (bay(x, r) - 0.5) * 0.36, lv = sl < -0.24 + b ? 2 : sl > 0.3 + b ? 0 : 1, c = T3[lv].buf[row + x + off]; if (!c) continue;
          const y = Math.round(m.ym - h2 - n + 1 + r + d); if (y < 0 || y >= H - 1) continue;
          if (r < 5 && (r + 1) / 6 < bay(x, y)) continue;
          o[y * W + x] = c; o[(y + 1) * W + x] = c;
        }
      }
    }
    const backAt = (x, z) => { const r = (1 - z) * m.back, d = H0[Math.round(clamp(x + z * 46, 0, m.W + 90))] * (1 - 0.5 * z) + wave[clamp(Math.round(x / 2), 0, wave.length - 1)] * (1 - z) * (1 - z); return m.ym - m.w / 2 - m.back - 5 + r + d; };
    function frame(g, t, dt) {
      const W = m.W;
      think(dt); him.update(dt, t);
      for (let x = 0; x < H0.length; x++) H0[x] = swell(x, t);
      bounce(dt); if (fx && fx.k === 'me' && !V6.motion) { him.x = m.xl; const y = him.R * 0.55; for (let i = 0; i < wave.length; i++) { const q = (i * 2 - m.xl) / 17; wave[i] = y * Math.exp(-q * q); } him.y = mid(m.xl) - m.w / 2 - him.R; }
      ground(g, t);
      const jig = p => [Math.round(p.x + 1.8 * Math.sin(t * 1.5 * p.u + p.a) + Math.sin(t * 3.9 * p.u + p.b)), Math.round(p.y + 1.8 * Math.sin(t * 1.3 * p.u + p.b) + Math.sin(t * 3.3 * p.u + p.a))];
      const float = list => { for (const p of list) { const q = jig(p); if (p.kind === 'atp') g.spr(atpArt(3), q[0], q[1]); else g.spr(A.molecule(p.kind, p.big), q[0], q[1]); } };
      float(m.outs);
      face(g);
      for (const p of m.farP) { const y = Math.round(backAt(p.x, p.z)); if (p.s) { g.spr(p.s, Math.round(p.x), y); if (p.kind !== 1) sugars(g, p.x + 3 * p.f, y - 8 * p.f, p.f * 0.8, t, 2); } else sugars(g, p.x, y, p.f, t, 3); }
      /* under it: the mesh, the crowd */
      m.fine.draw(g, t); m.mid.draw(g, t);
      for (const q of m.cortex) { const a = mid(clamp(q[0], 0, W - 1)) - m.ym, b = mid(clamp(q[2], 0, W - 1)) - m.ym; g.line(Math.round(q[0]), Math.round(q[1] + a), Math.round(q[2]), Math.round(q[3] + b * 0.6), HUE.red[q[4] ? 1 : 2]); }
      float(m.ins);
      const c = RC.i >= 0 ? kc : 0, b = bend(c), C = line(b);
      if (b > 0.06) {                                                                       // the hollow, and its mouth in the upper face
        const q = pitAt(b), top = q.y0 - m.w / 2, shut = 1 - S1((b - NECK) / (TIGHT - NECK)), rx = Math.max(2, (b < 1.57 ? q.X : lerp(q.X, q.X - q.f * 0.4, S1((b - 1.57) / 0.9))) * lerp(0.45, 1, shut)), ry = rx * 0.34 * S1(b / 0.9);
        for (let y = Math.floor(top); y < q.y + q.R; y++) { const e = q.y0 + q.f - y, w = y < q.y0 + q.f - 2 ? q.X - Math.sqrt(Math.max(0, (q.f + m.w / 2 - 2) * (q.f + m.w / 2 - 2) - e * e)) : wide(q, y); for (let x = Math.ceil(m.xp - w); x <= m.xp + w; x++) g.p(x, y, (x - m.xp + y - q.y) / (q.R * 1.4) > 0.2 + bay(x, y) * 0.5 ? RK[1] : RK[0]); }
        for (let j = 0; j <= ry; j++) { const w = rx * Math.sqrt(1 - (j / (ry + 0.5)) * (j / (ry + 0.5))); g.r(Math.round(m.xp - w), Math.round(top - j), Math.round(w * 2), 1, RK[0]); }
        if (ry > 1.5) { const n = Math.round(rx * 0.8); for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; g.spr(head(m.d < 4 ? 2 : 3, lipOpt.ramp), Math.round(m.xp - Math.cos(a) * rx), Math.round(top - Math.sin(a) * ry)); } }
      }
      if (gone) bubble(g, 3, t, ease.inQuad(gone.t / 1.6));
      sheetOf(g, C, t);
      if (S.lipid.on) outline(g, C);
      catching(g, C, c, t, 1);
      const f = fx && fx.k === 'channel', op = f ? fx.open : V6.motion && blink.r < 0.8 ? S1(blink.r / 0.12) * (1 - S1((blink.r - 0.45) / 0.2)) : 0;
      channel(g, op, t, S.channel.on);
      pump(g, RP.i >= 0 ? pc : V6.motion ? clamp(ambient, 0, 3) : 0, t, S.pump.on);
      him.draw(g, { outline: S.me.on ? CREAM : null });
      way.draw(g, t);
      seat(); HI.frame();
    }
    /** a cream line round the few lipids that a push would start with */
    function outline(g, C) { const i0 = nearest(C, m.xl), n = Math.round((m.tall ? 14 : 20) * Math.max(0.6, m.k) / C.step); for (let i = i0 - n; i <= i0 + n; i++) for (const q of [m.w / 2 + 1.6, -m.w / 2 - 1.6]) g.p(Math.round(C.x[i] + C.nx[i] * q), Math.round(C.y[i] + C.ny[i] * q), CREAM); for (const i of [i0 - n, i0 + n]) for (let q = -m.w / 2 - 1; q <= m.w / 2 + 1; q += 0.5) g.p(Math.round(C.x[i] + C.nx[i] * q), Math.round(C.y[i] + C.ny[i] * q), CREAM); }
    function seat() {
      const box = (s, x, y, w, h) => s.seat(Math.round(x), Math.round(clamp(y, m.top + 4, m.H - 6)), Math.round(w), Math.round(h)), k = m.k, c = RC.i >= 0 ? kc : 0, w = part(c, 2.3, 3);
      if (m.tall) box(S.pump, m.xpump, mid(m.xpump) + 24 * k, 54 * k, 114 * k); else box(S.pump, m.xpump, mid(m.xpump) + 10 * k, 60 * k, 86 * k); box(S.channel, m.xch, mid(m.xch), 32 * k, 46 * k); box(S.lipid, m.xl, mid(m.xl), Math.max(13, (m.tall ? 19 : 28) * k), m.w + 4);
      const b = bend(c); if (c < 2.3) box(S.catch, m.xp, mid(m.xp) + (b > 0.5 ? 14 : -6) * k, (m.low ? 74 : m.tall ? 62 : 84) * k, (b > 0.5 ? 74 : 36) * k); else box(S.catch, lerp(m.xp, m.away[0], w), lerp(mid(m.xp) + 44 * m.k, m.away[1], w), 60 * k, 60 * k);
      const q = him.box(); S.me.seat(q.x, q.y, q.w, q.h, !him.hidden);
    }
    function pointer(e) {
      if (!m || HI.pointer(e)) return;
      if (e.type !== 'down' || e.ui || (e.ev && e.ev.button)) return;
      if (V6.motion && Math.abs(e.y - mid(e.x)) < m.w / 2 + 4) { poke(e.x, 9); return; }                  // the sheet itself, anywhere: it rings
      if (fx && fx.k === 'me') return;
      him.look(e.x, e.y); him.goTo(e.x, e.y, () => him.look(null));
    }
    return {
      layout, frame, pointer, key: ev => { if (fx && fx.k === 'me' && /^Arrow/.test(ev.key)) stop(); return him.key(ev); }, keyup: ev => him.keyup(ev),
      enter() { fx = null; hop = null; gone = null; was = V6.motion; RP.reset(); RC.reset(); gone = null; ambient = 0; wave.fill(0); vel.fill(0); him.leave(); him.at(m.me[0], m.me[1]); him.facing = m.me[0] < m.W / 2 ? 1 : -1; },
      leave() { stop(); RP.reset(); RC.reset(); gone = null; HI.clear(); him.leave(); },
      rect(to) { if (!m) return null; if (to === 'cell') return way.rect(); return { x: m.xpump - 30 * m.k, y: m.ym - 30 * m.k, w: 60 * m.k, h: 60 * m.k }; },
      _st: () => ({ m, him, fx, S, RP, RC, pc, kc, wave, hop, swaps, mark })
    };
  } });
})();
