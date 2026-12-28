'use strict';
/* v6 · space-uranus.js: in the haze over Uranus. The planet lies on its side,
   so the whole place does: the cloud deck is a wall at the right, the haze
   stands in upright bands, the thin dark rings and the moons on them run up and
   down the sky, and he and his ship hang with their feet toward the wall.

   It is drawn the right way up, into a frame of its own (V, as wide as the
   screen is high), and laid over at the very end: column for row, so down is to
   the right and the light still comes from the upper left. Everything below is
   in V's px unless it says "screen"; api.spot is wrapped to match (turned).

   The sky and the clouds are kept as steps of one ramp (RAMP), not as colours,
   so the long winter can walk every pixel down it (NIGHT), dithered.

   What he does, one thing at a time (st.act, st.at: its clock):
     'cloud'   a puff comes up, he opens the visor, and regrets it
     'winter'  the Sun goes behind the planet for 21 years. The dark, the ice,
               the beard and the tally each follow their own goal, so a click can
               end it at any moment and all of them find their way back
     'roll'    he turns right way up, looks at us, and the world rolls him back
   Motion off: st.still holds the best moment of one of them, until the next click. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.place || !V6.space.craft || !V6.space.figure) return;
  const N = V6.space, A = N.art, { clamp, lerp, hash, rng, bay, col, ease } = V6, RAD = Math.PI / 180, TAU = Math.PI * 2;
  const P = V6.PAL, SL = P.slate, FL = P.flame, TP = P.topic, LN = P.ladder.night, LY = P.ladder.day;

  /* ------------------------------------------------------------ the colours */
  const RAMP = [LN[1], LN[3], LN[5], TP.rink[0], TP.rink[1], TP.rink[2], TP.rink[3], LY[4], LY[5], TP.research[3], TP.research[2], LY[2]].map(col);
  const NIGHT = [                                           // where each step goes as it gets dark
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    [0, 0, 1, 2, 3, 4, 5, 6, 6, 5, 4, 4],
    [0, 0, 0, 1, 2, 3, 4, 5, 5, 4, 3, 3],
    [0, 0, 0, 0, 1, 2, 2, 3, 4, 2, 2, 2],
    [0, 0, 0, 0, 0, 1, 1, 2, 3, 1, 1, 1]
  ];
  /** things in the dark: every colour of the palette, k steps down its own ramp.
      The day's blues are left out on purpose: they are the ice, and ice keeps its light */
  const DIM = [null, new Map(), new Map(), new Map()];
  (function () {
    const all = [P.slate, P.plum, P.flame, P.skin, P.hair, P.groton, P.wood, P.cloth, TP.rink, TP.research, TP.build, TP.music, TP.shared, P.ladder.dusk];
    const L = P.leo && P.leo.ramps;
    if (L) for (const k in L) for (const q in L[k]) if (Array.isArray(L[k][q])) all.push(k === 'legs' ? L[k][q].slice().reverse() : L[k][q]);
    for (let k = 1; k < 4; k++) for (const r of all) r.forEach((c, i) => { if (!DIM[k].has(col(c))) DIM[k].set(col(c), col(r[Math.max(0, i - k)])); });
  })();

  /* ------------------------------------------------------------ his poses
     leo.js frames, drifting: the legs trail, the hands are open */
  const AIR = { ln: [[-2, -12], [-1, -8], [-3, -5]], lf: [[2, -12], [3, -8], [2, -5]], fn: 'up', ff: 'up' };
  const F = (d, o) => Object.assign({ d }, AIR, o), def = (k, frames) => V6.leo.defineAction(k, { loop: true, still: 0, frames });
  const LOOSE = { an: [[-2, 2], [-4, 4]], af: [[2, 2], [4, 4]], hn: 'open', hf: 'open' };
  def('ur-float', [F(500, Object.assign({ mouth: 'smile' }, LOOSE)), F(500, Object.assign({ mouth: 'smile', fl: 'r1', ln: [[-2, -12], [-1, -8], [-2, -5]] }, LOOSE, { an: [[-2, 1], [-4, 3]] })), F(500, Object.assign({ fl: 'r2', lf: [[2, -12], [3, -8], [3, -5]] }, LOOSE, { af: [[2, 1], [4, 2]] }))]);
  def('ur-reach', [F(200, { an: [[-2, 2], [-3, 5]], afAt: [9, -27], hf: 'open', es: [0, 0] }), F(200, { an: [[-2, 2], [-3, 5]], afAt: [6, -33], hf: 'open', es: [0, -1] })]);
  def('ur-sniff', [F(200, { b: [0, 1], h: [1, 0], ey: 'c', an: [[-1, 3], [-3, 5]], af: [[1, 3], [2, 6]] }), F(200, { b: [0, -1], h: [2, -1], fc: [0, -1], ey: 'c', wide: 1, an: [[-2, 2], [-4, 4]], af: [[1, 2], [2, 5]] })]);
  def('ur-stun', [F(200, { an: [[-2, 2], [-4, 3]], af: [[2, 2], [4, 3]], hn: 'open', hf: 'open', h: [-1, 0] })]);
  def('ur-pooh', [F(90, { afAt: [10, -27], hf: 'open', ey: 'c', mouth: 'open', h: [-2, 0], lean: -1, an: [[-2, 2], [-4, 3]] }), F(90, { afAt: [8, -22], hf: 'open', ey: 'c', mouth: 'open', h: [-2, 0], lean: -1, an: [[-2, 1], [-4, 2]] })]);
  def('ur-flail', [F(90, { an: [[-2, -3], [-4, -6]], af: [[2, -3], [5, -5]], hn: 'open', hf: 'open', ey: 'c', mouth: 'open' }), F(90, { an: [[-3, -1], [-6, -2]], af: [[2, 0], [6, 0]], hn: 'open', hf: 'open', ey: 'c', mouth: 'open', ln: [[-2, -12], [-3, -8], [-5, -6]], lf: [[2, -12], [4, -9], [6, -7]] })]);
  const HUG = { an: [[-1, 4], [4, 3]], af: [[2, 3], [-1, 5]], ln: [[-2, -12], [0, -9], [-2, -6]], lf: [[2, -12], [4, -9], [2, -6]] };
  def('ur-shiver', [F(60, Object.assign({}, HUG, { ey: 'h' })), F(60, Object.assign({}, HUG, { b: [1, 0], ey: 'h', ln: [[-1, -12], [1, -9], [-1, -6]] }))]);
  def('ur-sleep', [F(900, Object.assign({}, HUG, { h: [1, 2], ey: 'c', fl: 'r2' })), F(900, Object.assign({}, HUG, { b: [0, 1], h: [1, 2], ey: 'c' }))]);
  def('ur-wake', [F(200, { an: [[-2, 1], [-5, 1]], af: [[2, 1], [5, 1]], hn: 'open', hf: 'open', fl: 'r1' })]);
  def('ur-shake', [F(70, { b: [-1, 0], h: [-1, 0], fc: [-1, 0], ey: 'c', an: [[-3, 1], [-6, 1]], af: [[2, 1], [4, 3]], hn: 'open', hf: 'open' }), F(70, { b: [1, 0], h: [1, 0], fc: [1, 0], ey: 'c', an: [[-2, 1], [-4, 3]], af: [[3, 1], [6, 1]], hn: 'open', hf: 'open' })]);
  const HI = { af: [[2, 2], [4, 4]], hf: 'open', hn: 'open', mouth: 'smile' };
  def('ur-hello', [F(140, Object.assign({ an: [[-1, -3], [-2, -7]] }, HI)), F(140, Object.assign({ an: [[-2, -3], [-4, -6]] }, HI))]);

  /** him as one 72 x 72 picture, facing f (-1: up the screen), his middle in its
      middle. Laying the frame over mirrors it, so he is drawn the other way
      round and flipped first: his part and his hands come out on their own sides. */
  const FIG = new Map(), GLASS = [SL[5], SL[9], TP.rink[1]];          // the bubble, dark enough for a pale sky
  V6.on('look', () => FIG.clear());
  function figure(action, frame, f, open, green) {
    const key = action + frame + (f > 0) + open + green;
    if (FIG.has(key)) return FIG.get(key);
    const raw = N.figure({ action, frame, facing: -f, helmet: false }), s = new V6.Surface(72, 72);
    for (let y = 0; y < 72; y++) for (let x = 1; x < 72; x++) s.buf[y * 72 + x] = raw.buf[y * 72 + 72 - x];
    const h = V6.leo.frame('astro', action, frame, -f).meta.head;
    s.hx = 36 + f * h[0]; s.hy = 53 + h[1] - 1;
    if (green) {                                              // the colour of regret, from the chin up
      const k = V6.leo.colours().skin, m = new Map([[col(k[0]), col(TP.build[0])], [col(k[1]), col(TP.build[1])], [col(k[2]), col(TP.build[2])], [col(k[3]), col(TP.build[3])], [col(FL[3]), col(TP.build[1])]]);
      for (let y = s.hy + 15 - green * 4; y < s.hy + 15; y++) for (let x = s.hx - 8; x < s.hx + 9; x++) { const v = m.get(s.buf[y * 72 + x]); if (v) s.buf[y * 72 + x] = v; }
    }
    N.helmet(s, s.hx, s.hy, f, { open: open > 0, glass: GLASS });
    if (open) {                                               // the visor, swung up over the top
      const cx = s.hx, cy = s.hy + 8, r = open > 1 ? 14 : 13, a0 = open > 1 ? -150 : -100;
      for (let a = a0; a <= a0 + 78; a += 3) { const x = Math.round(cx + f * Math.cos(a * RAD) * r), y = Math.round(cy + Math.sin(a * RAD) * r); s.p(x, y, SL[9]); s.p(x, y - 1, SL[6]); }
      s.p(cx - f * 1, cy - 13, SL[5]);
    }
    if (FIG.size > 90) FIG.clear();
    FIG.set(key, s);
    return s;
  }

  /* ------------------------------------------------------------ the clouds
     A bank is rows of round billows, small and flat at the back, big in front,
     each lit from the upper left and melting into mist at its foot. They are
     steps of RAMP (255: nothing), painted back to front; a bank wraps. */
  function bank(w, h, o) {
    const d = new Uint8Array(w * h).fill(255), R = rng(o.seed), tones = o.tones, last = tones.length - 1;
    for (let r = 0; r < o.rows; r++) {
      const f = r / Math.max(1, o.rows - 1), rx = lerp(o.r[0], o.r[1], f), n = Math.max(3, Math.round(w / (rx * 1.15))), y0 = o.pad + r * o.step, at = [];
      for (let i = 0; i < n; i++) { const a = rx * (0.62 + R() * 0.85); at.push({ x: (i + R() * 0.7) * w / n, y: y0 + (R() - 0.3) * o.step * 0.7, a, b: a * o.flat * (0.85 + R() * 0.3) }); }
      at.sort((p, q) => p.y - p.b * 0.5 - q.y + q.b * 0.5);
      for (const c of at) for (let y = Math.max(0, Math.ceil(c.y - c.b)); y < Math.min(h, c.y + c.b * 1.6 + o.step); y++) {
        const v = (y - c.y) / c.b, half = v < 0 ? Math.sqrt(1 - v * v) : 1;
        for (let x = Math.ceil(c.x - c.a * half); x <= c.x + c.a * half; x++) {
          const u = (x - c.x) / c.a, z = Math.sqrt(Math.max(0, 1 - u * u - (v < 0 ? v * v : v * v * 0.2))), lit = -u * 0.5 - v * (v < 0 ? 0.62 : 0.4) + z * 0.42;
          if (v > 0 && Math.abs(u) > 1 - v * 0.22 + (bay(x, y) - 0.5) * 0.3) continue;
          const X = ((x % w) + w) % w;
          d[y * w + X] = tones[clamp(Math.floor(o.base + (0.8 - lit) * o.k + f * o.deep + bay(X, y)), 0, last)];
        }
      }
    }
    for (let x = 0; x < w; x++) { let y = h - 1; while (y > 0 && d[y * w + x] === 255) y--; for (let j = y + 1; j < h; j++) d[j * w + x] = d[y * w + x]; }
    return { w, h, d };
  }

  /* the cloud that smells: a puff of its own, greener than the deck. The one
     that floats there, the bit of it that comes up to him, and the last of that */
  const PUFFS = [[
    '...........ooooo................',
    '.........oohhhhhoo....oooo......',
    '........ohhhhhllllo.oohhhloo....',
    '.......ohhhhllllllmohhhhllllo...',
    '..oooo.ohhhlllllllmshhhllllmo...',
    '.ohhhhoohhlllllllmmshhlllllmmo..',
    'ohhhhlllohlllllllmslllllllmmso..',
    'ohhhllllmsllllllmsslllllllmmsoo.',
    'ohhlllllmmsmllmmsslllllllmmsohho',
    'ohllllllllmsssssmlllllllmmsshllo',
    'olllllllllllllllllmllllmmssllllo',
    '.omllllllllllllllllmmmmmsllllmo.',
    '.osmmlllllmmlllllllllllllllmmso.',
    '..ossmmmmssommmlllllmmoommmsso..',
    '....oosssoo.osssmmmsso..osoo....',
    '......ooo....oossssoo....o......',
    '...............oooo.............'], [
    '.....oooo.......',
    '...oohhhloooo...',
    '..ohhhlllohhlo..',
    '.oohhlllmshlmso.',
    'ohhollllmsllmmso',
    'ohlllllmsllllmso',
    'ollllllllllllmso',
    '.osmmsllllmmsso.',
    '..ooo.osssso.o..',
    '.......oooo.....'], [
    '..ooo...',
    '.ohhloo.',
    'ohlllhlo',
    'olllllso',
    '.osslso.',
    '..ooooo.']].map(r => V6.sprite(r, { o: TP.build[1], h: SL[9], l: TP.build[3], m: TP.research[3], s: TP.build[2] }));
  const puff = k => PUFFS[k > 0.8 ? 0 : k > 0.45 ? 1 : 2];

  /* ------------------------------------------------------------- the winter's
     timing: s into it. The Sun sets, 21 years go by, faster and faster, it rises */
  const YEAR0 = 1.5, SPAN = 4.7, DAWN = 6.6, SHAKE = 7.5, OVER = 8.6;
  const yearAt = i => YEAR0 + SPAN * Math.pow(i / 21, 0.72);

  N.place('uranus', { up: 'solar', bed: 'amb.uranus', create(api) {
    let lo = null, V = null, T = null, B = null, moved = V6.motion;
    const st = { act: '', at: 0, still: '', x: 0, y: 0, face: -1, ang: 0, fly: null, sunK: 0, dark: 0, ice: 0, beard: 0, tally: 0, world: 0, shake: -1, refocus: false, clock: 0 };
    const LUT = new Uint32Array(256), one = new V6.Surface(72, 72);

    /* the spots, in V's px */
    const turned = Object.assign({}, api, { up: () => api.up(), play: (n, o) => api.play(n, o), spot: (k, o) => { const S = api.spot(k, o); return { get on() { return S.on; }, get el() { return S.el; }, seat: (x, y, w, h, show) => S.seat(y, x, h, w, show) }; } });
    const him = api.astronaut({ quiet: true }), C = N.craft(turned, { kind: 'ship', him, board });
    const S = { me: turned.spot('me', { on: () => start('roll') }), cloud: turned.spot('cloud', { side: 'right', on: () => start('cloud') }), sun: turned.spot('sun', { side: 'right', on: () => start('winter') }) };
    C.bob = t => Math.sin(t * 0.8) * 2;

    /* ------------------------------------------------------------- layout */
    function layout(l) {
      lo = l;
      const w = l.H, h = l.W, wall = Math.round(clamp(h * 0.31, 50, 132)), hz = h - wall, U = l.bot - l.top;
      V = new V6.Surface(w, h); T = new V6.Surface(w, h);
      B = { w, h, wall, hz, drop: new Int16Array(w) };
      for (let x = 0; x < w; x++) { const u = (x - w * 0.52) / (w / 2); B.drop[x] = Math.round(u * u * (l.tall ? 26 : h * 0.045)); }
      B.ship = { x: Math.round(l.top + U * (l.tall ? 0.4 : 0.37)), y: hz - Math.round(clamp(h * 0.05, 8, 18)) };
      B.him = { x: Math.round(l.top + U * (l.tall ? 0.6 : 0.68)), y: hz - Math.round(clamp(h * 0.16, 28, 58)) };
      B.sun = { x: Math.round(l.tall ? l.top + 82 : clamp(l.H * 0.31, l.top + 16, 74)), y: Math.round(h * (l.tall ? 0.17 : 0.13)) };
      B.k = w < 130 ? 0.62 : 1;
      B.puff = { x: Math.round(l.top + U * (l.tall ? 0.715 : 0.9)), y: hz - Math.round(l.tall ? 14 : 16 * B.k) };
      C.x = B.ship.x; C.y = B.ship.y;
      const el = S.cloud.el; if (el._plate && !el._plate.dataset.side) el._plate.dataset.side = 'right';      // its card keeps off him, whatever the shape of the screen
      el._side = l.tall ? 'bottom' : 'right';
      sky(); decks(); stars(); frost();
      if (!st.fly) { st.x = B.him.x; st.y = B.him.y; }
    }
    /** the haze over the deck, palest at its edge, and the rings across it */
    function sky() {
      const { w, h, hz, drop } = B, d = B.sky = new Uint8Array(w * h);
      const K = [[0, 8.2], [0.05, 7.2], [0.17, 6.35], [0.4, 5.5], [0.62, 4.75], [0.8, 3.9], [0.95, 2.9], [1.2, 1.4]];
      const HAZE = [[0.2, 0.05, 0.9], [0.33, 0.045, 0.7], [0.47, 0.05, 0.75], [0.6, 0.035, 0.5]];      // detached layers: how high, how deep, how pale
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const u = (hz + drop[x] * 0.8 - y) / hz;
        let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++;
        let v = u <= 0 ? K[0][1] : lerp(K[i][1], K[i + 1][1], clamp((u - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1));
        for (const [at, dp, k] of HAZE) { const q = (u - at) / dp; if (q > 0 && q < 1) v += k * Math.min(1, q * 7) * (1 - q); }
        const n = clamp(Math.floor(v + bay(x, y) - 0.03), 0, 8);
        d[y * w + x] = n === 6 && u > 0.2 && u < 0.44 && bay(x + 2, y + 1) < 1.1 - Math.abs(u - 0.31) * 8 ? 9 : n;      // a breath of mint
      }
      /* the rings: lines one px thin and a step or two darker, the outermost the plainest */
      B.arc = x => { const u = (x - w * 0.46) / (w / 2); return Math.round(u * u * w * (lo.tall ? 0.05 : 0.085)); };
      B.ring = hz - Math.round(hz * (lo.tall ? 0.655 : 0.56));
      const DARK = [0, 0, 1, 2, 3, 4, 4, 5, 6, 4, 4, 4], S1 = lo.tall || h < 260 ? 0.75 : 1;
      for (const [off, dk] of [[0, 1], [6, 1], [9, 1], [17, 1], [24, 1], [36, 2], [37, 2]]) for (let x = 0; x < w; x++) {
        const y = B.ring + B.arc(x) - Math.round(off * S1), i = y * w + x;
        if (y < 0 || y >= h) continue;
        const base = d[Math.min(h - 1, y + 1) * w + x] === 9 ? 5 : Math.max(d[i], d[Math.max(0, i - w)] === 9 ? 5 : 0);
        d[i] = dk > 1 ? DARK[DARK[base]] : DARK[base];
      }
    }
    function decks() {
      const { w, wall } = B, lw = Math.max(300, w + 70), k = clamp(wall / 100, 0.6, 1.2);
      B.decks = [
        { dy: 0, v: 0.7, pad: 9, s: bank(lw, Math.round(40 * k) + 9, { seed: 31, pad: 9, rows: 3, step: 9 * k, r: [6, 11], flat: 0.5, tones: [8, 7, 6], base: -0.2, k: 1.5, deep: 0.2 }) },
        { dy: 0.27 * wall, v: 1.7, pad: 14, s: bank(lw, Math.round(52 * k) + 14, { seed: 32, pad: 14, rows: 3, step: 13 * k, r: [13, 21], flat: 0.58, tones: [8, 7, 6, 9], base: -0.3, k: 1.8, deep: 0.3 }) },
        { dy: 0.64 * wall, v: 3.6, pad: 20, s: bank(lw, Math.round(wall * 0.36) + 46, { seed: 33, pad: 20, rows: 3, step: 18 * k, r: [22, 34], flat: 0.6, tones: [8, 7, 6, 9, 5], base: -0.3, k: 2.2, deep: 0.5 }) }
      ];
    }
    function stars() {
      const R = rng(207), n = Math.round(B.w * B.hz / 190); B.stars = [];
      for (let i = 0; i < n; i++) B.stars.push({ x: R() * B.w * 1.2, y: R() * B.hz * 0.98, k: R(), v: 0.6 + R() * 0.8 });
    }
    /** frost for the edges of the picture itself: ferns, each pixel with the
        moment it freezes (0..1). Screen px, kept as offset, moment, colour */
    function frost() {
      const { W, H } = lo, R = rng(41), m = new Float32Array(W * H).fill(9), c = new Uint8Array(W * H), size = clamp(Math.min(W, H) * 0.2, 16, 40);
      const put = (x, y, v, k) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H && v < m[y * W + x]) { m[y * W + x] = v; c[y * W + x] = k; } };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const e = Math.min(x, W - 1 - x, y, H - 1 - y), corner = Math.min(x, W - 1 - x) + Math.min(y, H - 1 - y), q = Math.min(e / (size * 0.22), corner / (size * 1.25)) + A.noise(x / 9, y / 9, 999, 44) * 0.7;
        if (q < 0.85 && bay(x, y) > q * 1.1 - 0.2) put(x, y, 0.25 + q * 0.7, q < 0.45 ? 1 : 0);
      }
      const mine = (x, y) => y < lo.top + 3 && x < W * (lo.tall ? 0.62 : 0.3) && x > 2 && y > 1;            // his name stays readable
      const fern = (x, y, a, len, v0, deep) => { for (let i = 0; i < len && !mine(x, y); i++) { const f = i / len; x += Math.cos(a); y += Math.sin(a); a += (R() - 0.5) * 0.09; put(x, y, v0 + f * (1 - v0) * 0.9, deep ? 1 : 2); if (!deep && i % 4 === 2) for (const d of [-1, 1]) fern(x, y, a + d * 1.02, (len - i) * 0.42, v0 + f * (1 - v0) * 0.9, true); } };
      for (let i = 0, n = Math.round((W + H) / 13); i < n; i++) {
        let q = R() * 2 * (W + H), x, y, a;
        if (q < W) { x = q; y = 0; a = 90; } else if (q < W + H) { x = W - 1; y = q - W; a = 180; } else if (q < 2 * W + H) { x = q - W - H; y = H - 1; a = -90; } else { x = 0; y = q - 2 * W - H; a = 0; }
        const near = 1 - Math.min(1, (Math.min(x, W - 1 - x) + Math.min(y, H - 1 - y)) / (Math.min(W, H) * 0.6));
        fern(x, y, a * RAD + (R() - 0.5) * 1.1, size * (0.4 + near * 1.1 + R() * 0.3), 0.05 + R() * 0.3, false);
      }
      /* a thick patch of it at the foot of the picture, to scratch the years in */
      const tw = 64, tx = Math.round(W / 2 - tw / 2), ty = Math.min(lo.bot, H - 2) - 13;
      B.tally = { x: tx, y: ty };
      for (let y = ty - 9; y < H; y++) for (let x = tx - 18; x < tx + tw + 18; x++) {
        const e = Math.min((x - tx + 14) / 12, (tx + tw + 13 - x) / 12, (y - ty + 7) / 7) + (A.noise(x / 5, y / 4, 999, 46) - 0.5) * 0.9;
        if (e > bay(x, y) * 0.8) put(x, y, 0.1 + 0.16 * (1 - clamp(e, 0, 1)), e > 0.8 && A.noise(x / 7 + y / 3, y / 5 - x / 9, 999, 47) > 0.36 + bay(x, y) * 0.3 ? 2 : 1);
      }
      const at = [], mo = [], co = [];
      for (let i = 0; i < m.length; i++) if (m[i] < 1.2) { at.push(i); mo.push(m[i]); co.push(c[i]); }
      B.frost = { at: Uint32Array.from(at), mo: Float32Array.from(mo), co: Uint8Array.from(co) };
    }

    /* ---------------------------------------------------------- what he does */
    const away = () => C.mode === 'board' || C.mode === 'close' || C.mode === 'lift' || C.mode === 'gone' || C.aboard;
    function start(k) {
      if (away()) return;
      if (k === 'winter') st.refocus = document.activeElement === S.sun.el;            // the Sun goes, and takes the focus with it
      if (!V6.motion) { st.still = st.still === k ? '' : k; api.play(k === 'cloud' ? 'uranus.whiff' : k === 'winter' ? 'uranus.winter' : 'space.pick'); return; }
      if (st.act === 'winter') { dawn(); return; }                                    // any click ends it early
      if (st.act === 'cloud' && k === 'cloud') return;                                // he is on it
      if (st.act === 'roll' && k === 'roll') { if (st.at > 0.5) st.at = 0.5; return; }  // up he stays, or up he goes again
      st.act = k; st.at = 0;
      if (k === 'winter') api.play('uranus.winter');
      if (k === 'roll') api.play('space.pick', { rate: 0.8 });
    }
    function dawn() { if (st.act === 'winter' && st.at < DAWN) { st.at = DAWN; if (V6.sound && V6.sound.hush) V6.sound.hush('uranus.winter', 0.5); } }
    function rest() { Object.assign(st, { act: '', at: 0, still: '', face: -1, ang: 0, fly: null, sunK: 0, dark: 0, ice: 0, beard: 0, tally: 0, world: 0, shake: -1 }); if (B) { st.x = B.him.x; st.y = B.him.y; } }
    const door = () => ({ x: C.x + 2, y: C.y - 7 });
    function fly(x, y, T2, done) { st.fly = { x0: st.x, y0: st.y, x, y, t: 0, T: T2, done: done || null }; }
    function board(done) { if (st.act === 'winter') dawn(); else st.act = ''; const d = door(); fly(d.x, d.y, 0.95, done); }

    function step(dt, t) {
      if (V6.motion !== moved) { moved = V6.motion; if (!away() || !moved) { const f = st.fly; rest(); if (f && f.done) f.done(); } }      // on his way to the door: he is there
      if (V6.motion) st.clock += dt;
      if (st.fly) {
        const f = st.fly; f.t += dt;
        const u = V6.motion ? Math.min(1, f.t / f.T) : 1, e = ease.inOutSine(u);
        st.x = lerp(f.x0, f.x, e); st.y = lerp(f.y0, f.y, e) - Math.sin(u * Math.PI) * 6;
        if (u >= 1) { st.fly = null; if (f.done) f.done(); }
      }
      if (!V6.motion) {                                       // a picture of one moment
        const w = st.still === 'winter' ? 1 : 0;
        st.sunK = st.dark = st.ice = st.beard = w; st.tally = w * 21; st.act = ''; st.world = 0; st.shake = -1;
        st.ang = st.still === 'roll' ? -Math.PI / 2 : 0;
        return;
      }
      const was = st.at; st.at += dt;
      const hit = s => was < s && st.at >= s, W2 = st.act === 'winter', night = W2 && st.at < DAWN;
      if (st.act === 'cloud') {
        if (hit(0.95)) api.play('uranus.visor');
        if (hit(1.4)) api.play('uranus.whiff');
        if (hit(3.5)) api.play('uranus.visor', { rate: 1.25 });
        if (st.at > 5.1) { st.act = ''; st.face = -1; }
      } else if (W2) {
        if (night) { while (st.tally < 21 && st.at >= yearAt(st.tally)) st.tally++; } else if (st.ice < 0.35) st.tally = 0;
        if (hit(SHAKE)) st.shake = 0;
        if (st.at > OVER) st.act = '';
      } else if (st.act === 'roll' && st.at > 3.1) st.act = '';
      /* each thing finds its own way, there or back */
      const go = (v, to, up, down) => (v < to ? Math.min(to, v + dt * up) : Math.max(to, v - dt * down));
      st.sunK = go(st.sunK, night ? 1 : 0, 0.75, 1.1);
      st.dark = go(st.dark, night && st.sunK > 0.45 ? 1 : 0, 0.8, 1.5);
      st.ice = go(st.ice, night && st.at > YEAR0 ? 1 : W2 && st.at < SHAKE ? st.ice : 0, 0.24, 6);
      st.beard = go(st.beard, night && st.at > 2.7 ? 1 : W2 && st.at < SHAKE + 0.12 ? st.beard : 0, 0.29, 9);
      if (st.shake >= 0) { st.shake += dt; if (st.shake > 1.5) st.shake = -1; }
      /* the roll: up in half a second, a look at us, and the world heaves him back */
      const up = st.act === 'roll' && st.at < 1.95, a = -Math.PI / 2;
      st.ang = st.act === 'roll' ? (up ? a * ease.outBack(clamp(st.at / 0.6, 0, 1)) : a * (1 - ease.outBack(clamp((st.at - 1.95) / 0.75, 0, 1))) + Math.sin((st.at - 1.95) * 9) * 0.12 * clamp(3.1 - st.at, 0, 1)) : 0;
      const w = st.act === 'roll' ? (st.at - 1.75) / 1.1 : -1;
      st.world = w > 0 && w < 1 ? Math.sin(w * Math.PI) * Math.sin(w * TAU * 0.86 + 0.35) * 0.13 : 0;
    }

    /* ------------------------------------------------------------- the picture */
    function backdrop(t) {
      const { w, h, hz, drop } = B, b = V.buf, d = clamp(st.dark, 0, 1) * 4, c = st.clock;
      for (let i = 0; i < 16; i++) { const lv = NIGHT[Math.min(4, Math.floor(d + V6.BAYER[i] / 16.01))]; for (let k = 0; k < 12; k++) LUT[(i << 4) | k] = RAMP[lv[k]]; }
      const s = B.sky, end = Math.min(h, hz + 40);
      for (let y = 0; y < end; y++) { const by = (y & 3) << 6, r = y * w; for (let x = 0; x < w; x++) b[r + x] = LUT[by | ((x & 3) << 4) | s[r + x]]; }
      if (st.dark > 0.3) { night(t); aurora(t); }
      sun(t); moons(t);
      for (const L of B.decks) {
        const q = L.s, off = Math.floor(c * L.v), top = Math.round(hz + L.dy - L.pad);
        for (let x = 0; x < w; x++) {
          const sx = (x + off) % q.w; let y = top + drop[x], i = y * w + x;
          for (let j = sx, e = q.d.length; j < e && y < h; j += q.w, y++, i += w) { const v = q.d[j]; if (v !== 255) b[i] = LUT[((y & 3) << 6) | ((x & 3) << 4) | v]; }
        }
      }
    }
    /** the stars of the long night; the years wheel them over */
    function night(t) {
      const { w, hz, drop } = B, k = (st.dark - 0.3) / 0.7, turn = st.act === 'winter' ? clamp(st.at - YEAR0, 0, SPAN) : 0, run = turn > 0 && turn < SPAN && st.act === 'winter' && st.at < DAWN;
      for (let i = 0; i < B.stars.length; i++) {
        const q = B.stars[i];
        if (q.k > k * 1.1) continue;
        const W2 = w * 1.2, x = ((q.x + turn * 46 * q.v) % W2) | 0, y = q.y | 0;
        if (x >= w || y > hz + drop[x] - 6) continue;
        const c = q.k < 0.12 ? SL[9] : q.k < 0.45 ? SL[7] : q.k < 0.75 ? SL[5] : P.plum[4];
        V.p(x, y, c);
        if (run) { V.p(x - 1, y, SL[4]); if (q.k < 0.45) V.hl(x - 4, y, 3, LN[6]); }
        else if (q.k < 0.12 && Math.sin(t * 1.7 + i) > 0.3) { V.p(x - 1, y, SL[4]); V.p(x + 1, y, SL[4]); V.p(x, y - 1, SL[4]); V.p(x, y + 1, SL[4]); }
      }
    }
    const AUR = [TP.research[0], TP.research[1], TP.research[2], TP.music[0], TP.music[1]].map(col);
    /** a faint curtain of light, hung in folds along the wall */
    function aurora(t) {
      const { w, hz, drop } = B, b = V.buf, k = clamp((st.dark - 0.5) * 2, 0, 1), tall = Math.min(96, hz * 0.42), q = V6.motion ? t * (st.act === 'winter' ? 0.8 : 0.35) : 3;
      if (k <= 0) return;
      for (let x = 0; x < w; x++) {
        const fold = 0.5 + 0.5 * Math.sin(x / 11 + q * 0.9 + Math.sin(x / 29 - q * 0.6) * 2.2), wide = 0.5 + 0.5 * Math.sin(x / 47 - q * 0.45 + 1.1), amp = k * (0.24 + 0.76 * wide) * (0.34 + 0.5 * fold + 0.3 * (hash(x, 4, 61) - 0.5));
        const foot = Math.round(hz + drop[x] - 12 - 7 * Math.sin(x / 23 + q * 0.7) - 9 * wide), H2 = Math.round(tall * (0.4 + 0.6 * amp));
        for (let j = 0; j < H2; j++) {
          const y = foot - j; if (y < 0) break;
          const v = j / H2, lv = amp * (v < 0.12 ? v * 8.3 : (1 - v) * 1.14);
          if (lv > bay(x, y) * 0.92 + 0.05) b[y * w + x] = AUR[v < 0.16 && lv > 0.62 ? 2 : v < 0.42 ? (lv > 0.36 ? 1 : 0) : v < 0.62 ? 0 : lv > 0.2 ? 4 : 3];
        }
      }
    }
    const sunAt = () => { const k = ease.inOutSine(clamp(st.sunK, 0, 1)); return { x: B.sun.x - Math.round(k * 10), y: Math.round(lerp(B.sun.y, B.hz + B.drop[B.sun.x] + 26, k)) }; };
    const GLOW = [FL[3], FL[4], FL[5]].map(col);
    function sun(t) {
      const q = sunAt(), r = 2.4, pulse = V6.motion ? Math.sin(t * 1.6) * 0.5 : 0, big = 8.5 + pulse + (S.sun.on ? 2 : 0), b = V.buf;
      for (let y = q.y - 16; y <= q.y + 16; y++) for (let x = q.x - 16; x <= q.x + 16; x++) {
        if (x < 0 || y < 0 || x >= B.w || y >= B.h) continue;
        const dx = x - q.x, dy = y - q.y, d = Math.sqrt(dx * dx + dy * dy), ray = (dx === 0 || dy === 0) ? 4 : 0;
        if (d <= r) { b[y * B.w + x] = d > r - 0.6 ? GLOW[2] : col(P.white); continue; }
        const v = (1 - (d - r) / (big - r + ray)) * 1.9 - bay(x, y);
        if (v > 0) b[y * B.w + x] = GLOW[Math.min(2, Math.floor(v * 1.7))];
      }
      if (S.sun.on) for (let a = 0; a < 360; a += 4) V.p(Math.round(q.x + Math.cos(a * RAD) * 7), Math.round(q.y + Math.sin(a * RAD) * 7), P.cream);
    }
    const MOONS = [{ r: 6, up: 46, v: 3.1, at: 0.2, tex: 'moon', lon: 30 }, { r: 3, up: 40, v: 5.2, at: 0.72, tex: 'mercury', lon: 90 }, { r: 4, up: 66, v: 1.9, at: 0.55, tex: 'mercury', lon: 200 }], MOONLIGHT = A.norm([-0.62, 0.5, 0.6]);
    function moons() {
      const span = B.w + 60, S1 = lo.tall || B.h < 260 ? 0.7 : 1, fast = st.act === 'winter' && st.at < DAWN ? clamp(st.at - YEAR0, 0, SPAN) : 0;
      for (const m of MOONS) {
        const x = ((m.at * span + st.clock * m.v + fast * m.v * 26) % span) - 30, y = B.ring + B.arc(x) - Math.round(m.up * S1);
        A.ball(V, x, y, m.r, A.tex(m.tex), m.lon + st.clock * 3, { light: MOONLIGHT });
      }
    }

    /* things: drawn on their own sheet, so the dark and the ice can reach them */
    function things(g, t, dt) {
      T.buf.fill(0);
      C.draw(T, V6.motion ? t : 0, dt);
      if (st.ice > 0.02 && !away()) ice(T, C.x - 21, C.y - 72, C.x + 21, C.y + 3, st.ice, C.x, 9);
      lay();
      T.buf.fill(0);
      const p = B.puff, on = st.act === 'cloud' || st.still === 'cloud', bob = V6.motion ? Math.round(Math.sin(t * 0.7) * 2) : 0, s = puff(B.k);
      if (S.cloud.on) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) T.blit(s, p.x - s.W / 2 + i, p.y + bob - s.H / 2 + j, { col: P.cream });
      T.blit(s, p.x - s.W / 2, p.y + bob - s.H / 2);
      if (!on) stink(T, p.x, p.y + bob - s.H / 2 - 1, t, 3, Math.round(9 * B.k));
      S.cloud.seat(p.x, p.y + bob, s.W, s.H + 4, !away());
      if (!C.aboard) he(T, t); else S.me.seat(0, 0, 10, 10, false);
      lay();
    }
    /** the sheet, laid on the picture, as dark as it is */
    function lay() {
      const a = T.buf, b = V.buf, k = Math.round(st.dark * 2.4), m = k > 0 ? DIM[Math.min(3, k)] : null;
      if (!m) { for (let i = 0; i < a.length; i++) if (a[i]) b[i] = a[i]; return; }
      for (let i = 0; i < a.length; i++) if (a[i]) { const v = m.get(a[i]); b[i] = v === undefined ? a[i] : v; }
    }
    /** ice on whatever is drawn in this box: a white cap on every top edge, icicles under */
    function ice(s, x0, y0, x1, y1, k, ox, gap) {
      for (let x = x0; x <= x1; x++) {
        if (x < 0 || x >= s.W) continue;
        let a = Math.max(0, y0); while (a <= y1 && a < s.H && !s.buf[a * s.W + x]) a++;
        if (a > y1 || a >= s.H) continue;
        let e = Math.min(y1, s.H - 1); while (e > a && !s.buf[e * s.W + x]) e--;
        const n = Math.round(k * (1.1 + hash((x - ox) >> 1, 3, 9) * 1.9)), q = hash(x - ox, 5, 9), drop2 = Math.round(k * k * (q > 0.62 ? 3 + q * 7 : q > 0.4 ? 2 : 0));
        for (let j = -n; j < 2; j++) s.p(x, a + j, j < 0 ? LY[5] : j ? LY[3] : LY[4]);
        if (Math.abs(x - ox) >= gap) for (let j = 1; j <= drop2; j++) s.p(x, e + j, j === drop2 ? LY[2] : j < 3 ? LY[5] : LY[4]);
      }
    }
    /** wavy lines of a bad smell, rising from (x, y) */
    function stink(g, x, y, t, n, len) {
      const rise = V6.motion ? Math.floor(t * 8) % 8 : 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < len; j++) {
        const px = Math.round(x + (i - (n - 1) / 2) * 7 + Math.sin((j + rise + i * 3) * Math.PI / 4) * 1.6), py = Math.round(y - 1 - j - (i & 1) * 2);
        g.p(px, py, j < len - 3 ? TP.build[0] : TP.build[1]); g.p(px + 1, py, j < len - 2 ? TP.build[2] : TP.build[3]);
      }
    }

    const Q = { a: '', f: 0, open: 0, green: 0, face: -1, dx: 0, dy: 0, ang: 0, beard: false };
    function pose(t) {
      const c = st.at, k = st.act || st.still, still = !V6.motion;
      Q.a = 'ur-float'; Q.f = still ? 0 : Math.floor(t * 1.7) % 3; Q.open = 0; Q.green = 0; Q.face = st.face; Q.dx = 0; Q.dy = 0; Q.ang = st.ang; Q.beard = false;
      if (st.fly) { Q.a = 'ur-float'; Q.f = 1; Q.face = st.fly.x < st.fly.x0 ? -1 : 1; Q.ang = Q.face * 0.22 * Math.sin(clamp(st.fly.t / st.fly.T, 0, 1) * Math.PI); }
      if (k === 'cloud' && !st.fly) {
        Q.face = 1;
        if (still) { Q.a = 'ur-pooh'; Q.open = 2; Q.green = 4; }
        else if (c < 0.75) { Q.a = 'ur-float'; Q.f = 0; }
        else if (c < 1.12) { Q.a = 'ur-reach'; Q.f = c < 0.95 ? 0 : 1; Q.open = c < 0.95 ? 0 : c < 1.03 ? 1 : 2; }
        else if (c < 1.4) { Q.a = 'ur-float'; Q.f = 1; Q.open = 2; Q.dx = 1; }
        else if (c < 2.15) { const s = ((c - 1.4) / 0.375) % 1; Q.a = 'ur-sniff'; Q.f = s < 0.45 ? 0 : 1; Q.open = 2; Q.dx = s < 0.45 ? 1 : 2; }
        else if (c < 2.75) { Q.a = 'ur-stun'; Q.f = 0; Q.open = 2; Q.green = clamp(Math.floor((c - 2.25) * 11), 0, 4); }
        else if (c < 3.5) { Q.a = 'ur-pooh'; Q.f = Math.floor(c * 11) % 2; Q.open = 2; Q.green = 4; Q.dx = -1; }
        else if (c < 3.7) { Q.a = 'ur-reach'; Q.f = 0; Q.green = 4; Q.dy = 1; }
        else if (c < 4.75) { const u = (c - 3.7) / 1.05; Q.a = 'ur-flail'; Q.f = Math.floor(c * 9) % 2; Q.green = u < 0.7 ? 4 : 2; Q.ang = -TAU * ease.outCubic(u); Q.dx = -Math.sin(u * Math.PI) * 13; Q.dy = -Math.sin(u * Math.PI) * 10; }
        else { Q.a = 'ur-stun'; Q.f = 0; Q.green = c < 4.95 ? 1 : 0; }
      } else if (k === 'roll' && !st.fly) { const up = still || (c > 0.45 && c < 1.95); Q.a = up ? 'ur-hello' : 'ur-flail'; Q.f = still ? 0 : Math.floor(c * (up ? 6 : 9)) % 2; if (!still && c > 2.5) { Q.a = 'ur-wake'; Q.f = 0; } }
      else if (k === 'winter' && !st.fly) {
        if (still) { Q.a = 'ur-sleep'; Q.f = 0; }
        else if (c < 1.3) { Q.a = 'ur-float'; Q.f = 0; }
        else if (c < 2.8) { Q.a = 'ur-shiver'; Q.f = Math.floor(c * 15) % 2; }
        else if (c < DAWN + 0.45) { Q.a = 'ur-sleep'; Q.f = Math.floor(c * 1.1) % 2; }
        else if (c < SHAKE) { Q.a = 'ur-wake'; Q.f = 0; }
        else if (c < SHAKE + 0.6) { Q.a = 'ur-shake'; Q.f = Math.floor(c * 14) % 2; }
        else { Q.a = 'ur-float'; Q.f = 0; }
      }
      Q.beard = st.beard > 0.02;
      return Q;
    }
    function he(g, t) {
      const q = pose(t), bob = V6.motion && !st.fly && st.act !== 'winter' ? Math.sin(t * 0.9 + 1) * 3 : 0;
      const x = Math.round(st.x + q.dx), y = Math.round(st.y + q.dy + bob);
      let s = figure(q.a, q.f, q.face, q.open, q.green);
      if (q.beard || st.ice > 0.02) { one.buf.set(s.buf); one.hx = s.hx; one.hy = s.hy; old(one, q); s = one; }
      N.spin(g, s, x, y, q.ang, { outline: S.me.on ? P.cream : null });
      if (st.act === 'cloud' || st.still === 'cloud') whiff(g, x, y, t, s);
      if (st.act === 'winter' && st.at > 3 && st.at < DAWN + 0.4 || st.still === 'winter') bubble(g, x - 36 + s.hx + q.face * 9, y - 36 + s.hy + 11, t);
      if (st.shake >= 0) shards(g, x, y);
      S.me.seat(x, y, 26, 42, !st.fly || !st.fly.done);
    }
    /** what 21 years do to him: ice on the suit, frost on his brows, a beard to his boots */
    function old(s, q) {
      const f = q.face, k = st.ice, hx = s.hx, hy = s.hy;
      ice(s, 14, 8, 58, 56, k * 0.8, 36, 3);
      if (st.beard <= 0.02) return;
      /* it starts at his ears, falls in locks, and ends in a point past his boots */
      const n = Math.round(3 + st.beard * 29), x0 = hx + f * 2, y0 = hy + 9, half = j => (j < 6 ? 4.6 : 5.2 - (j - 6) * 0.17) * clamp((n - j) / 5, 0, 1);
      for (let j = 0; j < n; j++) {
        const w = Math.round(half(j)), X = x0 + Math.round(Math.sin(j * 0.2) * 1.5 * f);
        for (let i = -w - 1; i <= w + 1; i++) {
          if (j < 3 && Math.abs(i) < 3 && i * f > -3) continue;                    // his mouth stays clear
          const lock = (i + Math.round(Math.sin(j * 0.45) * 1.2) + 20) % 3;
          s.p(X + i, y0 + j, Math.abs(i) > w ? LN[6] : lock === 0 ? LY[3] : i < w * 0.3 ? LY[5] : LY[4]);
        }
      }
      for (const [i, j] of [[0, 1], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 1]]) s.p(hx + f * i, hy + 10 + j, LY[5]);     // the moustache
      if (st.beard > 0.3) for (const i of [-1, 0, 1, 3, 4, 5]) s.p(hx + f * i, hy + 5 - (i === 0 || i === 4 ? 1 : 0), LY[5]);   // and the brows
    }
    /** asleep: the bubble at his nose, in and out */
    function bubble(g, x, y, t) {
      const r = V6.motion ? 1.2 + (1 + Math.sin(t * 3.4)) * 1.3 : 3;
      for (let a = 0; a < 360; a += 20) g.p(Math.round(x + Math.cos(a * RAD) * r), Math.round(y + Math.sin(a * RAD) * r), TP.rink[3]);
      g.p(Math.round(x - r * 0.4), Math.round(y - r * 0.4), P.white);
    }
    /** the puff on its way to his nose, and what is left of it round his head */
    function whiff(g, x, y, t, s) {
      const c = V6.motion ? st.at : 3, hx = x - 36 + s.hx, hy = y - 36 + s.hy + 9, small = puff(0.5), p = B.puff;
      if (c < 2.15) {
        const u = ease.inOutSine(clamp(c / 0.8, 0, 1)), X = lerp(p.x, hx + 24, u), Y = lerp(p.y - 6, hy + 2, u) - Math.sin(u * Math.PI) * 6;
        if (c < 1.45) { g.blit(small, X - small.W / 2, Y - small.H / 2); stink(g, X, Y - small.H / 2, t, 2, 7); }
        else {                                                // in it goes, in two sniffs
          const k = clamp((c - 1.45) / 0.65, 0, 1), e = k < 0.5 ? ease.inOutSine(k * 2) * 0.5 : 0.5 + ease.inOutSine(k * 2 - 1) * 0.5, z = e < 0.3 ? small : puff(e < 0.75 ? 0.35 : 0.2);
          if (e < 0.97) g.blit(z, lerp(hx + 24, hx + 9, e) - z.W / 2, hy + 2 - z.H / 2);
          for (let i = 0; i < 16; i++) { const v = clamp(k * 1.8 - hash(i, 1, 8) * 0.8, 0, 1); if (v > 0 && v < 1) { const x1 = Math.round(lerp(hx + 22, hx + 5, v * v)), y1 = Math.round(hy + 2 + (hash(i, 3, 8) - 0.5) * 13 * (1 - v)); g.hl(x1, y1, 2, i % 3 ? TP.build[2] : TP.build[1]); } }
        }
      } else if (c < 3.8) { stink(g, hx + 17, hy + 3, t, 2, 9); stink(g, hx, hy - 17, t, 3, 9); }
      if (c > 3.5 && c < 3.72 && V6.motion) for (let a = -60; a <= 60; a += 30) { const r = 15 + (c - 3.5) * 30; g.p(Math.round(hx + Math.cos(a * RAD) * r), Math.round(hy - 1 + Math.sin(a * RAD) * r), P.white); g.p(Math.round(hx + Math.cos(a * RAD) * (r + 1)), Math.round(hy - 1 + Math.sin(a * RAD) * (r + 1)), SL[6]); }
    }
    /** the ice, off him and off the ship */
    function shards(g, x, y) {
      const q = st.shake;
      for (let i = 0; i < 54; i++) {
        const mine = i < 30, a = hash(i, 1, 77) * TAU, v = 24 + hash(i, 2, 77) * 46, X = (mine ? x : C.x) + Math.cos(a) * ((mine ? 9 : 13) + v * q), Y = (mine ? y : C.y - 34) + Math.sin(a) * ((mine ? 15 : 26) + v * q) + q * q * 34;
        if (hash(i, 3, 77) < q / 1.5) continue;
        g.p(Math.round(X), Math.round(Y), LY[5]); g.p(Math.round(X) + 1, Math.round(Y) + (i & 1), TP.rink[1]); g.p(Math.round(X), Math.round(Y) + 1, i % 3 ? TP.rink[2] : LY[5]);
      }
    }
    /** methane snow, sinking toward the wall, and now and then a glint */
    function crystals(t) {
      const { w, hz, drop } = B, n = Math.round(w * hz / 1700), q = st.clock;
      for (let i = 0; i < n; i++) {
        const v = 1.5 + hash(i, 1, 5) * 3, x = Math.floor(hash(i, 2, 5) * w + Math.sin(q * 0.3 + i) * 4), y = Math.floor((hash(i, 3, 5) * hz + q * v) % hz), g = Math.sin(q * (0.8 + hash(i, 4, 5)) + i * 1.9);
        if (x < 0 || x >= w || y > hz + drop[x] - 8) continue;
        const lit = g > 0.9 || (!V6.motion && i % 5 === 0);
        V.p(x, y, lit ? P.white : LY[4]);
        if (lit) { V.p(x - 1, y, LY[4]); V.p(x + 1, y, LY[4]); V.p(x, y - 1, LY[4]); V.p(x, y + 1, LY[4]); if (g > 0.975) { V.p(x - 2, y, TP.rink[3]); V.p(x + 2, y, TP.rink[3]); V.p(x, y - 2, TP.rink[3]); V.p(x, y + 2, TP.rink[3]); } }
        else if (i % 3 === 0) V.p(x, y + 1, TP.rink[3]);
      }
    }

    /** and over it goes: V's rows are the screen's columns. While the world
        heaves (st.world, radians) it is read at an angle, folded at the edges */
    function turn(g) {
      const { w, h } = B, a = V.buf, b = g.buf, W = g.W, H = g.H;
      if (Math.abs(st.world) < 0.004) { for (let y = 0; y < H; y++) for (let x = 0, i = y * W, j = y; x < W; x++, i++, j += w) b[i] = a[j]; return; }
      const c = Math.cos(st.world), s = Math.sin(st.world), mx = W / 2, my = H / 2;
      for (let y = 0; y < H; y++) for (let x = 0, i = y * W, dy = y - my; x < W; x++, i++) {
        let vy = (mx + (x - mx) * c - dy * s) | 0, vx = (my + (x - mx) * s + dy * c) | 0;
        if (vy < 0) vy = -vy; else if (vy >= h) vy = 2 * h - 2 - vy;
        if (vx < 0) vx = -vx; else if (vx >= w) vx = 2 * w - 2 - vx;
        b[i] = a[vy * w + vx];
      }
    }
    const RIME = [SL[5], SL[7], SL[9]].map(col);
    /** ice on the window we look through, and the years, scratched in it by fives */
    function pane(g) {
      const f = B.frost, k = st.ice, b = g.buf;
      for (let i = 0; i < f.at.length; i++) if (f.mo[i] < k) b[f.at[i]] = RIME[f.co[i]];
      const { x, y } = B.tally;
      for (let i = 0; i < st.tally; i++) {
        const q = Math.floor(i / 5) * 15, n = i % 5;
        if (n < 4) for (let j = 0; j < 9; j++) g.p(x + q + n * 3 + (hash(i, 1, 3) > 0.5 && j > 4 ? 1 : 0), y + j, LN[1]);
        else for (let j = 0; j < 14; j++) g.p(x + q - 2 + j, y + 7 - Math.round(j * 0.42), LN[1]);
      }
    }

    function frame(g, t, dt) {
      if (g.W !== B.h || g.H !== B.w) return;
      step(dt, t);
      backdrop(t);
      crystals(t);
      things(g, t, dt);
      turn(g);
      if (st.ice > 0.05) pane(g);
      const q = sunAt(), up = st.sunK < 0.35 && !away();
      S.sun.seat(q.x, q.y, 24, 24, up);
      if (up && st.refocus && !st.act) { st.refocus = false; if (document.activeElement === document.body) S.sun.el.focus({ preventScroll: true }); }
    }

    return {
      layout, frame,
      enter() {
        rest(); st.clock = 40; C.reset(); him.free(0, 0);
        C.arrive(0, () => { if (!V6.motion) return; const d = door(); st.x = d.x; st.y = d.y; fly(B.him.x, B.him.y, 1.5); });
      },
      leave() { C.reset(); rest(); st.refocus = false; },
      pointer(p) { if (p.type === 'down' && !p.ui) { dawn(); st.still = ''; } },
      key(ev) { if ((ev.key === 'Enter' || ev.key === ' ') && (st.act === 'winter' || st.still === 'winter') && !(ev.target && ev.target.closest && ev.target.closest('button'))) { dawn(); st.still = ''; return true; } return false; },
      rect: () => (B ? { x: C.y - N.ship.H, y: C.x - 19, w: N.ship.H, h: N.ship.W } : null)
    };
  } });
})();
