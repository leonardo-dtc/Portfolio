'use strict';
/* v6 · space-neptune.js: in the wind of Neptune. Everything streams to the
   right and leans with it (SLOPE): the bands, the cirrus at three depths, the
   torn cloud tops, round the Great Dark Spot in the distance. His ship holds its
   place, nose into the wind, engine burning, and he flies behind it like a kite:
   on a line, flat out, with a tail of Groton Red bows, his goalie glove on.

   The ship stands upright in space-ship.js, so it is drawn into a frame of its
   own (V) and laid over column for row: down there is right here. api.spot is
   wrapped to match for V6.space.craft (turned).

   Where he is comes from three numbers, each easing to its goal, so he is never
   in two places whatever is clicked:
     st.reel   0 at the ship's door, 1 out where he flies (arriving, boarding)
     st.y      how high he flies: ArrowUp and ArrowDown, a drag or a click
     st.out    0 there, 1 at the end of the line, far off and small (the gust)
   The line and the tail are chains of points (verlet) pulled by the wind.

   What he does (st.act, st.at: its clock):
     'gust'   the line runs out, snaps tight, and he hauls himself in again
     'catch'  the diamonds turning in the eddy come at him one by one: glove
              saves, and one off the helmet. Fly him yourself and they come from
              everywhere: what he can reach, he saves
   Motion off: st.still holds the best moment of one of them, until the next click. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.place || !V6.space.craft || !V6.space.figure) return;
  const N = V6.space, A = N.art, { clamp, lerp, hash, rng, bay, col, ease, approach } = V6, RAD = Math.PI / 180, TAU = Math.PI * 2;
  const P = V6.PAL, SL = P.slate, FL = P.flame, RED = P.groton, TP = P.topic, LN = P.ladder.night, LY = P.ladder.day, INK = P.ink;
  const NAVY = P.leo.ramps.top.navy, SLOPE = 0.085, LINKS = 16, TAIL = 11, NSHOT = 7, HEADER = 3;      // HEADER: the one that finds his helmet

  /* ------------------------------------------------------------ his poses
     leo.js frames, lying on the wind: legs fluttering, the far arm left out
     (the glove's arm is drawn apart, so it can reach) */
  const F = (d, o) => Object.assign({ d, fn: 'toe', ff: 'toe', af: [[0, 0], [0, 0]], hf: 'none', hn: 'open' }, o), def = (k, frames) => V6.leo.defineAction(k, { loop: true, still: 0, frames });
  const L1 = { ln: [[-2, -12], [-3, -8], [-4, -4]], lf: [[2, -12], [2, -8], [1, -4]] }, L2 = { ln: [[-2, -12], [-2, -8], [-2, -4]], lf: [[2, -12], [3, -8], [4, -5]] }, L3 = { ln: [[-2, -12], [-1, -8], [-2, -4]], lf: [[2, -12], [1, -8], [0, -4]] };
  def('np-fly', [F(90, Object.assign({ an: [[-3, 1], [-6, 3]], mouth: 'smile', fl: 'r1' }, L1)), F(90, Object.assign({ an: [[-3, 0], [-7, 1]], mouth: 'smile', fl: 'r2' }, L2)), F(90, Object.assign({ an: [[-3, 2], [-6, 5]], mouth: 'smile', fl: 'r1' }, L3))]);
  def('np-whoa', [F(80, Object.assign({ an: [[-3, -2], [-6, -4]], mouth: 'open', fl: 'r2' }, L2)), F(80, Object.assign({ an: [[-3, 1], [-7, 1]], mouth: 'open', fl: 'r1' }, L1))]);
  def('np-pull', [F(150, Object.assign({ an: [[3, 1], [8, 1]], hn: 'fist', ey: 'h' }, L3)), F(150, Object.assign({ an: [[2, 3], [4, 4]], hn: 'fist', ey: 'c' }, L2))]);
  def('np-eye', [F(90, Object.assign({ an: [[-3, 1], [-6, 3]], h: [1, 0] }, L1)), F(90, Object.assign({ an: [[-3, 0], [-6, 1]], h: [1, 0] }, L2))]);
  def('np-bonk', [F(90, Object.assign({ an: [[-3, -2], [-6, -5]], h: [-2, 0], ey: 'c', mouth: 'open', fl: 'r2' }, L2))]);
  def('np-peek', [F(140, Object.assign({ an: [[-2, 2], [-4, 5]], h: [1, 1], es: [0, 1], mouth: 'smile' }, L1)), F(140, Object.assign({ an: [[-2, 2], [-4, 4]], h: [1, 1], es: [0, 1], mouth: 'smile' }, L3))]);

  def('np-none', [F(140, Object.assign({ an: [[-2, 2], [-4, 5]], h: [1, 1], es: [0, 1], ey: 'h' }, L1))]);

  /* ------------------------------------------------------------ small things */
  const O = { o: INK, W: SL[9], w: SL[7], R: RED[2], r: RED[1], L: RED[3], s: SL[2], n: SL[5] };
  const GLOVE = [V6.sprite([
    '....oooooo.....',
    '..ooLLRRRRoo...',
    '.oLLssssssRRo..',
    '.oLsnsnsnsRWWo.',
    'oLLnsnsnssRWWo.',
    'oLRsnsnsnsRWWwo',
    'oLRnsnsnssRWWwo',
    'oLRssssssRRWWwo',
    '.oRRsssRRRWWWwo',
    '.oWWRRRRWWWWwo.',
    '..oWWWWWWWWRRo.',
    '...ooWWWwwRRrro',
    '.....oooooRrrro',
    '..........oooo.'], O), V6.sprite([
    '...............',
    '...ooooooo.....',
    '..oLLLRRRRoo...',
    '.oWWWWWWWWWWo..',
    'oWWWWWWWWWWWWo.',
    'oLLLRRRRRRWWwo.',
    'oRRRRRRRRRWWwwo',
    'oWWWWWWWWWWWwwo',
    'oWWWWWWWWWWwwwo',
    '.oLLRRRRRRWwwo.',
    '..oWWWWWWwwRRo.',
    '...oowwwwwRRrro',
    '.....oooooRrrro',
    '..........oooo.'], O)];
  const G0 = { o: INK, W: P.white, a: LY[5], b: TP.rink[3], c: TP.rink[2], d: TP.rink[1], e: TP.rink[0] };
  const GEM = [['..ooooooo..', '.oWaWbbbco.', 'oaWWabbWbco', 'odcWcddcddo', '.oaWbbccdo.', '..oWbccdo..', '...oabdo...', '....obo....', '.....o.....'], ['...ooooo...', '..oWabco...', '.oaWabbco..', '.odWcddco..', '..oWabcdo..', '..oaWbcdo..', '...oabdo...', '....obo....', '.....o.....'], ['....ooo....', '...oWbo....', '...oWbco...', '...oWcdo...', '...oWbco...', '...oabdo...', '...oabdo...', '....obo....', '.....o.....']].map(r => V6.sprite(r, G0, { ax: 5, ay: 4 }));
  const NUGGET = V6.sprite(['.ooooo.', 'oWaWbco', 'oaWbcdo', '.oabdo.', '..oao..', '...o...'], G0, { ax: 3, ay: 5 });
  const gem = (i, t) => GEM[[0, 1, 2, 1][Math.floor(t * 9 + i * 1.7) & 3]];
  const BOW = V6.sprite(['LLRRr', '.LRr.', '..W..', '.LRr.', 'LLRRr'], O, { ax: 2, ay: 2 }), BOWLET = V6.sprite(['LR', 'rr', 'LR'], O, { ax: 0, ay: 1 });
  /** him at the end of the line, small: flat on the wind, arms and legs going */
  const FO = { o: INK, W: SL[9], w: SL[7], g: LY[4], n: P.hair[1], S: P.skin[3], R: RED[2], b: SL[2] };
  const FAR = [['..ooooo............', '.oggWWgo..oo.......', 'ognnnnngooWo.......', 'ognnnSSWoWWo.......', 'ognnSbSWWWWWooooo..', 'ognnSSSWRWWWWWWwbbo', '.ogSSbWWWWwwoWwobbo', '..oggWWowwo..owwoo.', '...oooWWoo....obbo.', '.....oWo.......oo..', '.....oo............'], ['..ooooo............', '.oggWWgo...........', 'ognnnnngo......oo..', 'ognnnSSWooo..oobbo.', 'ognnSbSWWWWooWWwbo.', 'ognnSSSWRWWWWWwoo..', '.ogSSbWWWWwwWWwoo..', '.ooggWoowwo.oowwbo.', 'oWWooo..oWo...obbo.', '.oo.....oWo....oo..', '.........o.........']].map(r => V6.sprite(r, FO, { ax: 9, ay: 5 }));

  /** a surface turned by ang and made k times its size about its middle */
  function spin(g, s, cx, cy, ang, k, ring) {
    const c = Math.cos(ang) / k, q = Math.sin(ang) / k, w = s.W, h = s.H, b = s.buf, mx = w / 2, my = h / 2, R = Math.ceil(Math.hypot(w, h) * 0.36 * k), line = ring ? col(ring) : 0;
    const at = (x, y) => { const u = Math.floor(x * c + y * q + mx), v = Math.floor(-x * q + y * c + my); return u >= 0 && v >= 0 && u < w && v < h ? b[v * w + u] : 0; };
    cx = Math.round(cx); cy = Math.round(cy);
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const p = at(x, y);
      if (p) g.p(cx + x, cy + y, p);
      else if (line && (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1))) g.p(cx + x, cy + y, line);
    }
  }

  /** one long wisp of cirrus: fibres that taper at both ends, leaning with the wind */
  function wisp(len, th, seed, cols, dens) {
    const drop = Math.round(len * SLOPE), h = th * 2 + drop + 4, C = cols.map(col);
    const s = new V6.Surface(len, h);
    for (let x = 0; x < len; x++) {
      const u = x / len, e = Math.pow(Math.sin(Math.PI * Math.pow(u, 1.5)), 0.8), mid = 2 + th + x * SLOPE + (A.noise(x / 34, 1, 999, seed) - 0.5) * th * 0.9;
      for (let j = -th; j <= th; j++) {
        const y = Math.round(mid + j), k = e * (1 - Math.abs(j) / (th + 0.5)), f = A.noise(x / 30, y * 0.8 - x * SLOPE * 0.8 + 50, 999, seed + 1), v = k * (0.35 + f * 1.25) * dens;
        if (v > 0.22 + bay(x, y) * 0.62) s.p(x, y, C[clamp(Math.floor(v * C.length * 0.95), 0, C.length - 1)]);
      }
    }
    return s;
  }

  N.place('neptune', { up: 'solar', bed: 'amb.neptune', create(api) {
    let lo = null, V = null, B = null, moved = V6.motion;
    const st = { act: '', at: 0, still: '', reel: 0, y: 0, vy: 0, goal: 0, out: 0, pull: 0, snap: -1, tilt: 0, hit: -9, steer: 0, dir: 0, drag: false, blow: 1, wind: 0, queue: '', board: null, got: 0, next: 0, flash: -1, glint: -1, eddy: 1, x: 0, py: 0, k: 1, ang: 0, bonk: -1, lap: 0, refocus: false };
    const line = { x: new Float32Array(LINKS), y: new Float32Array(LINKS), ox: new Float32Array(LINKS), oy: new Float32Array(LINKS), live: false };
    const tail = { x: new Float32Array(TAIL), y: new Float32Array(TAIL), ox: new Float32Array(TAIL), oy: new Float32Array(TAIL) };
    const shots = []; for (let i = 0; i < NSHOT; i++) shots.push({ on: false, t: 0, T: 1, x0: 0, y0: 0, x1: 0, y1: 0, x: 0, y: 0, dx: 0, dy: 0, i });
    const hand = { x: 0, y: 0, shut: 0, open: 0 };

    const turned = Object.assign({}, api, { up: () => api.up(), play: (n, o) => api.play(n, o), spot: (k, o) => { const S = api.spot(k, o); return { get on() { return S.on; }, get el() { return S.el; }, seat: (x, y, w, h, show) => S.seat(y, x, h, w, show) }; } });
    const him = api.astronaut({ quiet: true }), C = N.craft(turned, { kind: 'ship', him, board });
    const S = { me: api.spot('me', { on: () => start('gust') }), diamond: api.spot('diamond', { on: () => start('catch') }), sun: api.spot('sun', { side: 'right', on: () => { if (V6.motion) st.glint = 0; else st.still = st.still === 'sun' ? '' : 'sun'; api.play('space.pick', { rate: 1.3 }); } }) };
    C.bob = t => Math.sin(t * 5.3) * 0.7 + Math.sin(t * 1.9) * 1.6 + (st.snap >= 0 && st.snap < 0.3 ? 4 * (1 - st.snap / 0.3) : 0);

    /* ------------------------------------------------------------- layout */
    function layout(l) {
      lo = l;
      const { W, H } = l, U = l.bot - l.top, low = H < 130;
      V = new V6.Surface(H, W);
      B = { W, H, low, ship: { x: Math.round(l.tall ? 47 : W * 0.225), y: Math.round(l.top + U * (l.tall ? 0.71 : low ? 0.7 : 0.68)) } };
      B.kite = { x: Math.round(W * (l.tall ? 0.66 : 0.67)), y: Math.round(l.top + U * (l.tall ? 0.45 : low ? 0.5 : 0.46)), a: Math.round(l.top + (l.tall ? 62 : low ? 17 : 28)), b: Math.round(l.bot - (l.tall ? 74 : low ? 15 : 24)) };
      B.eddy = { x: Math.round(W * (l.tall ? 0.27 : low ? 0.225 : 0.33)), y: Math.round(l.top + U * (l.tall ? 0.34 : low ? 0.27 : 0.3)), rx: low ? 13 : 19, ry: low ? 6 : 10 };
      if (!l.tall && !low && (B.eddy.y - B.eddy.ry) * l.px < 190) B.eddy.x = Math.min(B.eddy.x, Math.round(W / 2 - 146 / l.px - B.eddy.rx * 1.3));      // clear of the caption (280 px of the screen)
      B.sun = { x: Math.round(l.tall ? W * 0.16 : W * 0.085), y: Math.round(l.top + (l.tall ? 78 : low ? 13 : 44)) };
      B.spot = l.tall ? { x: Math.round(W * 0.6), y: Math.round(l.top + U * 0.43), a: Math.round(W * 0.42), b: Math.round(H * 0.075) } : { x: Math.round(W * 0.66), y: Math.round(l.top + U * 0.43), a: Math.round(W * 0.2), b: Math.round(H * 0.14) };
      C.x = B.ship.y; C.y = B.ship.x + 33;
      bands(); storm(); wisps(); crests();
      if (!st.y || st.y < B.kite.a || st.y > B.kite.b) { st.y = st.goal = B.kite.y; st.vy = 0; }
      place(0); settle();
    }
    const DEEP = [LN[1], LN[3], NAVY[1], NAVY[2], NAVY[3], LY[1], LY[2], LY[3]].map(col);
    /** the bands: one tile that wraps, each row blown along at its own speed */
    function bands() {
      const { W, H } = B, tw = 480, th = H + Math.ceil(W * SLOPE) + 4, d = new Uint32Array(tw * th), v = B.speed = new Float32Array(th);
      for (let y = 0; y < th; y++) {
        const u = (y - W * SLOPE * 0.5) / H, base = lerp(1.35, 3.5, clamp(u * 1.7, 0, 1)) + 0.7 * Math.sin(u * 17 + 0.6) * clamp(u * 3, 0, 1);
        v[y] = 9 + 16 * (0.5 + 0.5 * Math.sin(y / 7.3)) + 10 * clamp(u, 0, 1);
        for (let x = 0; x < tw; x++) {
          const a = A.noise(x / 40, y / 5, 12, 21), b = A.noise(x / 24, y / 1.7, 20, 22), c = A.noise(x / 60, y / 1.15, 8, 23);
          d[y * tw + x] = DEEP[clamp(Math.floor(base + (a - 0.5) * 1.5 + (b - 0.5) * 1.1 + (c > 0.74 ? (c - 0.74) * 6 : 0) + bay(x, y) - 0.5), 0, 6)];
        }
      }
      B.tile = { w: tw, h: th, d };
    }
    /** the Great Dark Spot: a hole in the blue, turning, white cloud along its foot */
    function storm() {
      const { W, H } = B, q = B.spot, at = [], co = [], put = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) { at.push(y * W + x); co.push(c); } };
      const ca = Math.cos(SLOPE * 1.4), sa = Math.sin(SLOPE * 1.4), R2 = Math.ceil(q.a * 1.4);
      for (let y = q.y - R2; y <= q.y + R2; y++) for (let x = q.x - R2; x <= q.x + R2; x++) {
        const dx = x - q.x, dy = y - q.y, u = (dx * ca + dy * sa) / q.a, v = (-dx * sa + dy * ca) / q.b, r = Math.sqrt(u * u + v * v);
        if (r > 1.32) continue;
        const a = Math.atan2(v, u), arm = A.noise(((a / TAU + 1.5 + r * 0.42) % 1) * 18, r * 7, 18, 27);
        if (r < 1) { const k = r * 2.1 + (arm - 0.5) * 1.9 * (0.4 + r * 0.6) + (v > 0.2 ? 0.4 : 0); if (r < 0.9 + (bay(x, y) - 0.5) * 0.2) put(x, y, DEEP[clamp(Math.floor(k + bay(x, y) - 0.5), 0, 3)]); }
        else if (Math.abs(1.15 - r) < 0.13 && arm > 0.4 + bay(x, y) * 0.45) put(x, y, DEEP[v > 0 ? 5 : 4]);
      }
      B.eye = { at: Uint32Array.from(at), co: Uint32Array.from(co) };
    }
    /** the cirrus: far and dim, nearer and brighter, and a few right in front of us */
    function wisps() {
      const R = rng(88), { W, H } = B, big = W < 240 ? 0.7 : 1; B.wisps = [];
      const add = (n, z, len, th, cols, dens, v) => { for (let i = 0; i < n; i++) B.wisps.push({ z, s: wisp(Math.round(lerp(len[0], len[1], R()) * big), Math.round(lerp(th[0], th[1], R())), 100 + B.wisps.length * 7, cols, dens), y: (i + 0.15 + R() * 0.7) / n, at: R(), v: lerp(v[0], v[1], R()) }); };
      const f = H * W / 64000;
      add(Math.round(9 * f), 0, [60, 130], [2, 4], [LY[0], LY[1], LY[1]], 1, [70, 110]);
      add(Math.round(7 * f), 1, [80, 170], [2, 5], [LY[1], LY[2], LY[3], LY[4]], 1, [170, 250]);
      add(4, 2, [150, 240], [3, 6], [LY[3], LY[4], LY[5], P.white], 0.86, [430, 560]);
    }
    /** the clouds below: long drops, blunt end to the wind, their tops lit and
        their tails torn into threads. Strips that wrap, painted back to front */
    function crests() {
      const { W, H } = B, u = clamp(H / 200, 0.55, 1.15), R = rng(64); B.crests = [];
      const strip = (h, seed, tones, v, y, rows, a, b2) => {
        const w = 460, d = new Uint32Array(w * h), T = tones.map(col), last = T.length - 1;
        for (let r = 0; r < rows; r++) {
          const f = r / Math.max(1, rows - 1), n = Math.round(w / lerp(a[0], a[1], f) * 1.7), at = [];
          for (let i = 0; i < n; i++) at.push([(i + R() * 0.8) * w / n, 14 + f * (h - 24) * 0.7 + R() * 7, lerp(a[0], a[1], f) * (0.6 + R() * 0.8), lerp(b2[0], b2[1], f) * (0.6 + R() * 0.8)]);
          at.sort((p, q) => p[1] - q[1]);
          for (const [cx, cy, la, lb] of at) for (let x = Math.floor(cx - la * 0.4); x <= cx + la * 1.6; x++) {
            const k = (x - cx) / (x < cx ? la * 0.4 : la * 1.6), half = lb * (x < cx ? Math.sqrt(Math.max(0, 1 - k * k)) : Math.pow(1 - k, 1.6)), X = ((x % w) + w) % w, top = cy + (x - cx) * SLOPE - half, deep = half + lb * 0.9;
            for (let j = Math.max(0, Math.floor(top - 3)); j < Math.min(h, top + deep + 3); j++) {
              const g = (j - top) / lb, torn = A.noise(x / 17, (j - x * SLOPE) / 1.15, 999, seed + 9), edge = 0.32 + Math.max(0, k) * 0.45;
              if (g < (torn - 0.55) * 2 * edge || (j > top + deep * 0.75 && torn < 0.5)) continue;
              const str = A.noise(x / 28, (j - x * SLOPE) / 1.5, 999, seed + r);
              d[j * w + X] = T[clamp(Math.floor(g * 1.9 + (str - 0.5) * 2 + Math.abs(k) * 0.9 + f * 0.3 + bay(X, j) - 0.4), 0, last)];
            }
          }
        }
        for (let x = 0; x < w; x++) { let j = h - 1; while (j > 0 && !d[j * w + x]) d[j-- * w + x] = T[last]; }
        B.crests.push({ w, h, d, v, y });
      };
      strip(Math.round(48 * u) + 14, 51, [LY[2], LY[1], NAVY[3], NAVY[3], NAVY[2], NAVY[1]], 58, H - Math.round(38 * u), 3, [44, 70], [8 * u, 12 * u]);
      strip(Math.round(30 * u) + 14, 71, [LY[4], LY[3], LY[2], LY[1], NAVY[3], NAVY[2], NAVY[1]], 150, H - Math.round(13 * u), 2, [80, 130], [11 * u, 15 * u]);
    }

    /* ---------------------------------------------------------- what he does */
    const away = () => C.mode === 'board' || C.mode === 'close' || C.mode === 'lift' || C.mode === 'gone' || C.aboard;
    function start(k) {
      if (away() || st.reel < 0.6) return;
      if (!V6.motion) { st.still = st.still === k ? '' : k; api.play(k === 'gust' ? 'neptune.gust' : 'neptune.catch'); place(0); settle(); return; }
      if (k === 'gust') {
        if (st.act === 'gust' && st.at < 2.2) return;            // he is on his way out
        st.act = 'gust'; st.at = st.out > 0.05 ? 0.35 : 0; st.pull = 0; st.queue = '';
        api.play('neptune.gust'); if (st.at) api.play('neptune.line');
      } else if (st.act === 'gust') st.queue = 'catch';          // first he has to come back
      else if (st.act !== 'catch') { st.act = 'catch'; st.at = 0; st.got = 0; st.next = 0; st.refocus = document.activeElement === S.diamond.el; for (const s of shots) s.on = false; }
    }
    function board(done) { st.board = done; if (st.act) { st.act = ''; st.queue = ''; } }
    function rest() {
      Object.assign(st, { act: '', at: 0, still: '', reel: 1, vy: 0, out: 0, pull: 0, snap: -1, tilt: 0, hit: -9, steer: 0, dir: 0, drag: false, blow: 1, queue: '', board: null, got: 0, next: 0, flash: -1, glint: -1, eddy: 1, bonk: -1 });
      if (B) st.y = st.goal = B.kite.y;
      for (const s of shots) s.on = false;
      line.live = false; hand.shut = 0;
    }
    const door = () => ({ x: C.y - 26, y: C.x }), hook = () => ({ x: C.y - 6, y: C.x - 18 });

    /** where he is, from the numbers above; dt only leans him into his climb */
    function place(t) {
      const d = door(), k = B.kite, wide = B.W, e = V6.motion ? ease.outBack(clamp(st.reel, 0, 1)) : 1, gone = V6.motion ? st.out : st.still === 'gust' ? 1 : 0;
      const sway = V6.motion ? Math.sin(t * 1.3) * 3 + Math.sin(t * 2.9 + 1) * 1.5 : 0, kick = clamp(1 - (st.at - st.hit) * 4, 0, 1);
      let x = k.x + sway + kick * 5, y = st.y + (V6.motion ? Math.sin(t * 1.7) * 2.5 + Math.sin(t * 4.1) * 0.8 : 0);
      if (e < 1 || st.reel < 1) { x = lerp(d.x, x, e); y = lerp(d.y, y, e) - Math.sin(clamp(st.reel, 0, 1) * Math.PI) * 14; }
      const o = clamp(gone, 0, 1.08);
      st.x = lerp(x, wide * 0.93, o); st.py = lerp(y, lerp(y, lo.top + (B.H - lo.top) * 0.3, 0.75), o) + Math.sin(o * Math.PI) * 9;
      st.k = lerp(1, 0.4, Math.pow(o, 0.75));
    }
    function step(dt, t) {
      if (V6.motion !== moved) { moved = V6.motion; if (!away() || !moved) { const y = st.y, f = st.board; rest(); st.y = st.goal = y; if (f) { st.reel = 0; f(); } place(t); settle(); } }
      const m = V6.motion, was = st.at, hit = s => was < s && st.at >= s;
      st.at += dt;
      if (st.steer > 0) st.steer -= dt;
      if (st.glint >= 0) { st.glint += dt; if (st.glint > 1.1) st.glint = -1; }
      /* in and out of the door */
      if (st.board) {
        st.out = Math.max(0, st.out - dt * 2.4); if (st.out <= 0.02) st.reel = Math.max(0, st.reel - dt * 1.25);
        if (!m || st.reel <= 0) { const f = st.board; st.board = null; st.reel = 0; f(); }
      } else if (!C.aboard && st.reel < 1) { st.reel = m ? Math.min(1, st.reel + dt * 1.15) : 1; if (st.reel === 1) st.snap = 0; }
      if (!m) { st.act = ''; place(0); return; }
      if (st.snap >= 0) { st.snap += dt; if (st.snap > 0.5) st.snap = -1; }
      if (st.flash >= 0) { st.flash += dt; if (st.flash > 0.32) st.flash = -1; }
      if (st.bonk >= 0) { st.bonk += dt; if (st.bonk > 0.7) st.bonk = -1; }

      if (st.act === 'gust') {
        if (hit(0.35)) api.play('neptune.line');
        if (st.at < 0.35) st.out = -0.09 * Math.sin(st.at / 0.35 * Math.PI);      // a slack moment first
        else if (st.at < 2.2) { if (st.out < 1) { st.out = Math.min(1, st.out + dt * (0.6 + st.out * 1.6)); if (st.out >= 1) st.snap = 0; } }
        else {                                                                   // hand over hand
          if (hit(2.2)) api.play('neptune.line', { rate: 0.8 });
          st.pull += dt * 2.9; const f = st.pull % 1;
          st.out = Math.max(0, st.out - dt * 0.44 * (f < 0.6 ? 1.66 : 0));
          if (st.out <= 0) { st.act = ''; st.pull = 0; if (st.queue) { const k = st.queue; st.queue = ''; start(k); } }
        }
      } else if (st.act === 'catch') game();
      else if (st.out !== 0 && !st.board) st.out = approach(st.out, 0, 5, dt);
      st.blow = approach(st.blow, st.act === 'gust' && st.at < 2 ? 2.5 : st.act === 'catch' ? 1.25 : 1, 5, dt);
      st.wind += dt * st.blow;
      st.eddy = st.act === 'catch' ? st.eddy : Math.min(1, st.eddy + dt * 0.9);

      /* up and down, on a spring */
      if (st.dir) { st.goal = clamp(st.goal + st.dir * 95 * dt, B.kite.a, B.kite.b); st.steer = 2.5; }
      st.vy += ((st.goal - st.y) * 34 - st.vy * 8.5) * dt; st.y = clamp(st.y + st.vy * dt, B.kite.a - 4, B.kite.b + 4);
      st.tilt = approach(st.tilt, clamp(st.vy * -0.005, -0.32, 0.36), 8, dt);
      place(t);
      const n = Math.max(1, Math.ceil(dt / 0.018)); for (let i = 0; i < n && dt > 0; i++) chains(dt / n, t);
      flight(dt);
    }

    /* ----------------------------------------------------------- the diamonds */
    const PLAN = [-19, 17, -7, 0, 21, -23, 8], PILE = [[6, 3], [0, 1], [12, 1]], LOOK = 0.45 + NSHOT * 0.86 + 0.75;      // LOOK: when the last one is in
    const REACH = 27, HEAD = -5;                                    // px up and down he can get the glove to; where his helmet is
    function game() {
      const free = st.steer > 0;
      while (st.next < NSHOT && st.at > 0.45 + st.next * 0.86) {
        const i = st.next++, s = shots[i], q = spot7(i, st.wind);
        const y = free ? lerp(B.kite.a, B.kite.b, hash(i, st.lap, 7)) : i === HEADER ? st.goal + HEAD : clamp(st.goal + PLAN[i], B.kite.a - 16, B.kite.b + 16);
        Object.assign(s, { on: true, state: 'in', t: 0, T: 0.62, x0: q.x, y0: q.y, y1: y });
        s.x = q.x; s.y = q.y;
        if (!free && i !== HEADER) st.goal = clamp(B.kite.y + PLAN[i] * 0.9, B.kite.a, B.kite.b);      // left to himself he moves to it
      }
      st.eddy = 1 - st.next / NSHOT;
      if (st.at > LOOK && st.steer <= 0) st.goal = B.kite.y;
      if (st.at > LOOK + 2.6) { st.act = ''; st.eddy = 0; st.lap++; }
    }
    function flight(dt) {
      for (const s of shots) {
        if (!s.on) continue;
        s.t += dt;
        if (s.state === 'in') {
          const u = clamp(s.t / s.T, 0, 1), e = u * u * (1.6 - 0.6 * u), x1 = st.x - (s.i === HEADER && st.steer <= 0 ? 17 : 21);
          s.x = lerp(s.x0, x1, e); s.y = lerp(s.y0, s.y1, e) - Math.sin(u * Math.PI) * 6;
          if (u < 1) continue;
          const rel = s.y1 - st.py;
          if (s.i === HEADER && Math.abs(rel - HEAD) < 11 && st.steer <= 0) { s.state = 'off'; s.dx = -46; s.dy = -92; st.bonk = 0; st.hit = st.at; api.play('neptune.catch', { rate: 0.55 }); }
          else if (Math.abs(rel) <= REACH && st.act === 'catch') { s.on = false; st.got++; st.flash = 0; st.hit = st.at; hand.shut = 0.4; api.play('neptune.catch', { rate: 1 + st.got * 0.05 }); }
          else { s.state = 'by'; s.dx = 330; s.dy = 26; }
        } else {
          if (s.state === 'off') s.dx += 420 * dt, s.dy += 170 * dt;
          s.x += s.dx * dt; s.y += s.dy * dt;
          if (s.x > B.W + 12 || s.y < -12) s.on = false;
        }
      }
    }
    /** the i-th diamond of the eddy, turning in the lee of nothing at all */
    function spot7(i, t) { const q = B.eddy, a = i / NSHOT * TAU + t * 1.15, r = 0.62 + 0.38 * hash(i, 2, 6); Q7.x = q.x + Math.cos(a) * q.rx * r; Q7.y = q.y + Math.sin(a) * q.ry * r + Math.sin(t * 2.3 + i) * 1.5; Q7.z = Math.sin(a); return Q7; }
    const Q7 = { x: 0, y: 0, z: 0 };

    /* -------------------------------------------------------- line and tail */
    const RAD0 = -64 * RAD;
    /** the turn he is drawn at, and a point of him (from his middle, upright) on the screen */
    function lean(t) {
      if (!V6.motion) return st.still === 'gust' ? -1.25 : RAD0;
      const flap = Math.sin(t * 8.3) * 0.045 + Math.sin(t * 3.1) * 0.05;
      if (st.act === 'gust') { if (st.at < 0.35) return RAD0 + st.at * 0.8; if (st.at < 2.2 && st.out < 1) return RAD0 - st.out * TAU * 1.5 + flap; if (st.at < 2.2) return RAD0 + 0.25 + Math.sin(t * 13) * 0.2; return RAD0 + 0.3 + ((st.pull % 1) < 0.6 ? 0.12 : -0.06); }
      if (st.reel < 1) return RAD0 * (0.4 + 0.6 * st.reel) + flap;
      return RAD0 + st.tilt + flap + (st.bonk >= 0 ? 0.35 * Math.sin(st.bonk * 14) * (1 - st.bonk / 0.7) : 0) + clamp(1 - (st.at - st.hit) * 5, 0, 1) * 0.16;
    }
    const PT = { x: 0, y: 0 };
    function on(u, v) { const c = Math.cos(st.ang) * st.k, q = Math.sin(st.ang) * st.k; PT.x = st.x + u * c - v * q; PT.y = st.py + u * q + v * c; return PT; }
    /** the gust: long straight streaks across everything, thick for a moment */
    function squall(g, t) {
      if (st.act !== 'gust' || st.at > 2.3) return;
      const n = Math.round(Math.sin(clamp(st.at / 2.3, 0, 1) * Math.PI) * B.H / 11);
      for (let i = 0; i < n; i++) {
        const v = 620 + hash(i, 1, 41) * 420, len = Math.round(50 + hash(i, 2, 41) * 80), span = B.W + len + 80, u = st.at * v + hash(i, 3, 41) * span, x0 = Math.round(u % span) - len, y0 = ((hash(i, 4, 41) + Math.floor(u / span) * 0.37) % 1) * B.H;
        for (let k = 0; k < len; k++) { const x = x0 + k, y = Math.round(y0 + x * SLOPE), f = k / len; if (f > bay(x, y) * 0.8) g.p(x, y, f > 0.8 ? P.white : f > 0.45 ? LY[4] : LY[2]); }
      }
    }
    /** a chain's points where they would hang, with nothing moving */
    function settle() {
      st.ang = lean(0);
      const h = hook(), e = on(-4, 3), ex = e.x, ey = e.y, sag = Math.hypot(ex - h.x, ey - h.y) * (st.still === 'gust' ? 0.012 : 0.13);
      for (let i = 0; i < LINKS; i++) { const u = i / (LINKS - 1); line.x[i] = line.ox[i] = lerp(h.x, ex, u); line.y[i] = line.oy[i] = lerp(h.y, ey, u) + sag * 4 * u * (1 - u); }
      const f = on(1, 17), fx = f.x, fy = f.y;
      for (let i = 0; i < TAIL; i++) { const d = i * 4.6 * st.k; tail.x[i] = tail.ox[i] = fx + d; tail.y[i] = tail.oy[i] = fy + d * 0.12 + Math.sin(i * 0.8) * 2.2 * st.k; }
      line.live = true;
    }
    function chains(dt, t) {
      if (!line.live) settle();
      st.ang = lean(t);
      const h = hook(), e = on(-4, 3), ex = e.x, ey = e.y, D = Math.hypot(ex - h.x, ey - h.y), taut = st.act === 'gust' && st.at > 0.35 && st.at < 2.3;
      const seg = D * (taut ? 1.004 : st.act === 'gust' && st.at < 0.35 ? 1.12 : 1.035) / (LINKS - 1), d2 = dt * dt, amp = st.blow;
      const { x, y, ox, oy } = line;
      for (let i = 1; i < LINKS - 1; i++) {
        const u = i / (LINKS - 1), vx = (x[i] - ox[i]) * 0.965, vy = (y[i] - oy[i]) * 0.965; ox[i] = x[i]; oy[i] = y[i];
        x[i] += vx + 60 * amp * d2; y[i] += vy + (95 + Math.sin(t * 11 - u * 9) * 300 * amp) * d2;
      }
      x[0] = h.x; y[0] = h.y; x[LINKS - 1] = ex; y[LINKS - 1] = ey;
      for (let r = 0; r < 7; r++) for (let i = 0; i < LINKS - 1; i++) pin(x, y, i, seg, i === 0, i === LINKS - 2);
      for (let i = 1; i < LINKS - 1; i++) { x[i] += ((x[i - 1] + x[i + 1]) / 2 - x[i]) * 0.22; y[i] += ((y[i - 1] + y[i + 1]) / 2 - y[i]) * 0.22; }      // a cord, it does not fold
      const tight = st.act === 'gust' ? clamp((st.out - 0.72) * 3.5, 0, 1) * 0.45 : 0, hum = st.snap >= 0 ? 9 * (1 - st.snap / 0.5) * Math.sin(st.snap * 75) : 0;
      if (tight) for (let i = 1; i < LINKS - 1; i++) { const u = i / (LINKS - 1); x[i] = lerp(x[i], lerp(h.x, ex, u), tight); y[i] = lerp(y[i], lerp(h.y, ey, u) + Math.sin(u * Math.PI) * 4 + Math.sin(u * TAU) * hum, tight); }
      const T = tail, f = on(1, 17), fx = f.x, fy = f.y;
      for (let i = 1; i < TAIL; i++) {
        const vx = (T.x[i] - T.ox[i]) * 0.93, vy = (T.y[i] - T.oy[i]) * 0.93; T.ox[i] = T.x[i]; T.oy[i] = T.y[i];
        T.x[i] += vx + 900 * amp * d2; T.y[i] += vy + (110 + Math.sin(t * 12.5 - i * 0.85) * 1100 * (0.4 + i / TAIL)) * d2;
      }
      T.x[0] = fx; T.y[0] = fy;
      for (let r = 0; r < 4; r++) for (let i = 0; i < TAIL - 1; i++) pin(T.x, T.y, i, 4.6 * st.k, i === 0, false);
    }
    /** keep two neighbours seg apart; an end that is held does not move */
    function pin(x, y, i, seg, a, b) {
      const dx = x[i + 1] - x[i], dy = y[i + 1] - y[i], d = Math.sqrt(dx * dx + dy * dy) || 0.01, k = (d - seg) / d, p = a ? 0 : b ? 1 : 0.5;
      x[i] += dx * k * p; y[i] += dy * k * p; x[i + 1] -= dx * k * (1 - p); y[i + 1] -= dy * k * (1 - p);
    }

    /* ------------------------------------------------------------- the picture */
    function sky(g, t) {
      const { W, H } = B, T = B.tile, b = g.buf, w = st.wind, tw = T.w, d = T.d, lean0 = Math.ceil(W * SLOPE);
      for (let y = 0; y < H; y++) {
        for (let k = 0, x = 0; x < W; k++) {                    // a run of the row, until the lean steps down one
          const end = Math.min(W, Math.ceil((k + 1) / SLOPE)), row = y - k + lean0, src = row * tw, off = tw * 4096 - Math.floor(w * B.speed[row]);
          for (let i = y * W + x, sx = (x + off) % tw; x < end; x++, i++) { b[i] = d[src + sx]; if (++sx === tw) sx = 0; }
        }
      }
      const e = B.eye; for (let i = 0; i < e.at.length; i++) b[e.at[i]] = e.co[i];
      swirl(g, w);
    }
    /** white cloud running round the storm, brightest under it */
    function swirl(g, w) {
      const q = B.spot, ca = Math.cos(SLOPE * 1.4), sa = Math.sin(SLOPE * 1.4);
      for (let j = 0; j < 15; j++) {
        const r = 0.5 + hash(j, 1, 31) * 0.72, len = 0.35 + hash(j, 2, 31) * 0.8, v = 0.5 / (0.35 + r), a0 = hash(j, 3, 31) * TAU - w * v, th = r > 0.95 ? 2 : 1, n = Math.round(len * r * q.a);
        for (let i = 0; i < n; i++) {
          const a = a0 + i / n * len, u = Math.cos(a) * r * q.a, z = Math.sin(a) * r * q.b, f = Math.sin(i / n * Math.PI), low = Math.sin(a);
          const x = Math.round(q.x + u * ca - z * sa), y = Math.round(q.y + u * sa + z * ca);
          if (f * (0.75 + low * 0.55) < bay(x, y) * 0.9) continue;
          const c = r < 0.95 ? DEEP[low > 0.3 ? 4 : 3] : DEEP[low > 0.35 ? 7 : low > -0.3 ? 5 : 4];
          g.p(x, y, c); if (th > 1 && low > 0.2 && f > 0.5) g.p(x, y + 1, DEEP[6]);
        }
      }
    }
    function sun(g, t) {
      const q = B.sun, k = !V6.motion ? (st.still === 'sun' ? 0.9 : 0) : st.glint >= 0 ? Math.sin(clamp(st.glint / 1.1, 0, 1) * Math.PI) : 0;
      const n = Math.round(7 + (S.sun.on ? 3 : 0) + (V6.motion ? Math.sin(t * 2.1) * 1.2 : 0) + k * (lo.tall ? 26 : 34)), C2 = [P.white, FL[5], FL[4], LY[3], LY[1]];
      for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const d = Math.sqrt(x * x + y * y), v = (1 - d / (5.5 + k * 3)) * 1.5 - bay(q.x + x, q.y + y); if (v > 0) g.p(q.x + x, q.y + y, v > 0.6 ? FL[4] : LY[1]); }
      for (let i = 1; i <= n; i++) { const c = C2[Math.min(4, Math.floor(i / n * 5))]; g.p(q.x + i, q.y, c); g.p(q.x - i, q.y, c); g.p(q.x, q.y + i, c); g.p(q.x, q.y - i, c); if (i <= n * 0.4) { const e = C2[Math.min(4, 1 + Math.floor(i / n * 9))]; g.p(q.x + i, q.y + i, e); g.p(q.x - i, q.y - i, e); g.p(q.x + i, q.y - i, e); g.p(q.x - i, q.y + i, e); } }
      g.r(q.x - 1, q.y - 1, 3, 3, P.white); if (k > 0.3) g.ell(q.x, q.y, 2, 2, P.white);
      if (k > 0.2) for (const [f, r] of [[0.32, 2], [0.5, 4], [0.72, 1]]) { const x = lerp(q.x, B.W * 0.62, f), y = lerp(q.y, B.H * 0.7, f); for (let a = 0; a < 360; a += 24) g.p(Math.round(x + Math.cos(a * RAD) * r * (1 + k)), Math.round(y + Math.sin(a * RAD) * r * (1 + k)), r > 2 ? LY[2] : FL[4]); }
    }
    function cirrus(g, z) {
      const { W, H } = B;
      for (const w of B.wisps) {
        if (w.z !== z) continue;
        const span = W + w.s.W + (z === 2 ? 620 : 60), x = Math.floor((w.at * span + st.wind * w.v) % span) - w.s.W;
        const lap = Math.floor((w.at * span + st.wind * w.v) / span), y = Math.floor(((w.y + hash(lap, w.v | 0, 3) * 0.13) % 1) * (H + 30)) - 24 + x * SLOPE;
        g.blit(w.s, x, y);
      }
    }
    function deck(g, i) {
      const { W, H } = B, q = B.crests[i], b = g.buf, off = q.w * 4096 - Math.floor(st.wind * q.v);
      for (let j = 0; j < q.h; j++) {
        const y0 = q.y - 12 + j; if (y0 >= H) break;
        let sx = off % q.w; for (let x = 0, r = y0 * W, s = j * q.w; x < W; x++) { const c = q.d[s + sx]; if (c && y0 >= 0) b[r + x] = c; if (++sx === q.w) sx = 0; }
      }
      const last = q.y - 12 + q.h; if (last < H) g.r(0, last, W, H - last, DEEP[2]);
    }

    /** the ship, upright in V, laid over sideways: its nose to the left, into the wind */
    function ship(g, t, dt) {
      const buf = m => (V6.motion ? m : 0);
      C.x = B.ship.y + Math.round(buf(Math.sin(t * 1.1) * 1.6 + Math.sin(t * 6.7) * 0.5));
      V.buf.fill(0);
      if (C.mode !== 'gone') { const up = Math.round(C.lift); if (C.mode !== 'lift') N.ship.flame(V, C.x, C.y - 5 - up + Math.round(C.bob(V6.motion ? t : 0)), 1.1 + 0.4 * (st.blow - 1), V6.motion ? t : 0.4, 9); }
      C.draw(V, V6.motion ? t : 0.4, dt);
      const { W, H } = B, a = V.buf, b = g.buf;
      for (let x = 0; x < W; x++) for (let y = 0, i = x * H; y < H; y++, i++) if (a[i]) b[y * W + x] = a[i];
      /* sparks off the engine, gone in a moment */
      if (V6.motion && C.mode !== 'gone') for (let i = 0; i < 9; i++) { const u = (t * (1.6 + hash(i, 1, 9)) + hash(i, 2, 9)) % 1; g.p(Math.round(C.y + 14 - C.lift + u * 60), Math.round(C.x + (hash(i, 3, 9) - 0.5) * 8 + u * 8), u < 0.3 ? FL[4] : u < 0.6 ? FL[2] : FL[0]); }
    }
    /** more of them, far off, glittering down across the wind */
    function glitter(g) {
      const { W, H } = B, n = Math.round(W * H / 4200);
      for (let i = 0; i < n; i++) {
        const v = 0.5 + hash(i, 1, 61), w = st.wind * v, x = Math.floor((hash(i, 2, 61) * (W + 40) + w * 74) % (W + 40)) - 20, y = Math.floor((hash(i, 3, 61) * H + w * 30) % H), k = (w * 2.3 + hash(i, 4, 61)) % 1;
        g.p(x, y, k < 0.16 ? P.white : LY[3]); g.p(x, y + 1, LY[2]);
        if (k < 0.1) { g.p(x - 1, y, LY[4]); g.p(x + 1, y, LY[4]); g.p(x, y - 1, LY[4]); }
      }
    }
    function eddy(g, t) {
      const q = B.eddy, n = V6.motion ? Math.round(st.eddy * NSHOT) : st.still === 'catch' ? 4 : NSHOT, w = V6.motion ? st.wind : 1.2, lit = S.diamond.on;
      for (let k = 0; k < 26; k++) {                              // the air that holds them, going round
        const a = k / 26 * TAU + w * 1.6, r = 1.25 + 0.2 * Math.sin(k * 2.1), x = Math.round(q.x + Math.cos(a) * q.rx * r), y = Math.round(q.y + Math.sin(a) * q.ry * r);
        if (k % 13 < 8 && n) g.p(x, y, k % 13 < 3 ? LY[2] : LY[1]);
      }
      for (const back of [true, false]) for (let i = NSHOT - n; i < NSHOT; i++) {
        const p = spot7(i, w); if ((p.z < 0) !== back) continue;
        const s = gem(i, V6.motion ? t * 0.5 : i * 0.1); if (lit) g.ring(s, Math.round(p.x), Math.round(p.y), P.cream);
        g.spr(s, Math.round(p.x), Math.round(p.y)); twinkle(g, p.x - 2, p.y - 2, t * 1.3 + i * 0.77, 2);
      }
      const show = st.act !== 'catch' && !away() && (n > 4 || !V6.motion);
      S.diamond.seat(q.x, q.y, q.rx * 2 + 12, q.ry * 2 + 12, show);
      if (show && st.refocus) { st.refocus = false; if (document.activeElement === document.body) S.diamond.el.focus({ preventScroll: true }); }      // hidden under the keyboard: the focus comes back with it
    }
    /** a four-pointed glint, for a moment now and then */
    function twinkle(g, x, y, t, r) {
      const u = V6.motion ? t % 1.9 : 0.1; if (u > 0.24) return;
      const n = u < 0.08 || u > 0.17 ? 1 : r; x = Math.round(x); y = Math.round(y);
      g.p(x, y, P.white); for (let i = 1; i <= n; i++) { const c = i === n ? LY[4] : P.white; g.p(x + i, y, c); g.p(x - i, y, c); g.p(x, y + i, c); g.p(x, y - i, c); }
    }
    function volley(g, t) {
      if (!V6.motion) { if (st.still === 'catch') { const q = [[-58, -14], [-92, 9], [-124, -22]]; q.forEach((o, i) => { const x = Math.round(st.x + o[0]), y = Math.round(st.py + o[1]); g.hl(x - 14, y - 1, 9, LY[3]); g.spr(GEM[i % 3], x, y); }); } return; }
      for (const s of shots) {
        if (!s.on) continue;
        const x = Math.round(s.x), y = Math.round(s.y);
        if (s.t > 0.12 && s.state === 'in') for (let i = 0; i < 3; i++) g.hl(x - 15 - i * 5, y - 2 + i * 2, 9 - i * 2, i ? LY[2] : LY[4]);
        g.spr(gem(s.i, t * 1.6), x, y); twinkle(g, x - 1, y - 2, t * 3 + s.i, 3);
      }
    }
    function rope(g) {
      if (st.reel < 0.12 || C.aboard) return;
      const { x, y } = line;
      for (let i = 0; i < LINKS - 1; i++) { const a = Math.round(x[i]), b = Math.round(y[i]), c = Math.round(x[i + 1]), d = Math.round(y[i + 1]); g.line(a, b + 1, c, d + 1, LN[2]); }
      for (let i = 0; i < LINKS - 1; i++) g.line(Math.round(x[i]), Math.round(y[i]), Math.round(x[i + 1]), Math.round(y[i + 1]), i % 2 ? SL[8] : SL[9]);
      const h = hook(); g.r(h.x - 1, h.y - 1, 3, 3, INK); g.p(h.x, h.y, SL[8]);
    }
    function bows(g) {
      const T = tail, small = st.k < 0.7;
      for (let i = 0; i < TAIL - 1; i++) g.line(Math.round(T.x[i]), Math.round(T.y[i]), Math.round(T.x[i + 1]), Math.round(T.y[i + 1]), SL[7]);
      for (let i = 2; i < TAIL; i += 2) { const s = small ? BOWLET : BOW, X = Math.round(T.x[i]), Y = Math.round(T.y[i]); if (!small) g.ring(s, X, Y, INK); g.spr(s, X, Y); }
    }

    const Q = { a: '', f: 0 };
    function pose(t) {
      Q.a = 'np-fly'; Q.f = V6.motion ? Math.floor(t * 10) % 3 : 0;
      if (!V6.motion) { if (st.still === 'gust') Q.a = 'np-whoa'; else if (st.still === 'catch') Q.a = 'np-eye'; Q.f = 0; return Q; }
      const two = Math.floor(t * 11) % 2;
      if (st.reel < 1) { Q.a = 'np-whoa'; Q.f = two; }
      else if (st.act === 'gust') { if (st.at < 2.2) { Q.a = 'np-whoa'; Q.f = two; } else { Q.a = 'np-pull'; Q.f = (st.pull % 1) < 0.6 ? 1 : 0; } }
      else if (st.bonk >= 0) { Q.a = 'np-bonk'; Q.f = 0; }
      else if (st.act === 'catch') { Q.a = !looking() ? 'np-eye' : st.got ? 'np-peek' : 'np-none'; Q.f = st.got || !looking() ? two : 0; }
      return Q;
    }
    const looking = () => st.act === 'catch' && st.at > LOOK;
    /** where the glove goes: to the next one, to his face to look inside, or along for the ride */
    function reach(dt, t) {
      let x = -13, y = 13, rate = 7;
      if (!V6.motion) { if (st.still === 'catch') { x = -19; y = -15; } hand.x = x; hand.y = y; return; }
      if (st.act === 'gust') { x = -6 + Math.sin(t * 13) * 5; y = 15 + Math.cos(t * 11) * 4; if (st.at > 2.2) { const f = st.pull % 1; x = f < 0.6 ? -12 : -19; y = f < 0.6 ? 12 : 8; } rate = 18; }
      else if (looking()) { x = -17; y = 7; rate = 6; }
      else if (st.act === 'catch') {
        let best = null; for (const s of shots) if (s.on && s.state === 'in' && (!best || s.t > best.t)) best = s;
        if (best) { const r = clamp(best.y1 - st.py, -REACH, REACH), late = best.i === HEADER && st.steer <= 0; x = late ? -15 : -21 + Math.abs(r) * 0.12; y = late ? 20 : r; rate = best.t > 0.2 ? 15 : 4; }
        else if (hand.shut > 0) { x = hand.x; y = hand.y; }
      } else { x += Math.sin(t * 5.1) * 1.5; y += Math.sin(t * 7.3) * 2; }
      hand.x = approach(hand.x, x, rate, dt); hand.y = approach(hand.y, y, rate, dt);
      if (hand.shut > 0) hand.shut -= dt;
    }
    function he(g, t, dt) {
      if (C.aboard) { S.me.seat(0, 0, 10, 10, false); return; }
      const q = pose(t), ring = S.me.on ? P.cream : null, x = Math.round(st.x), y = Math.round(st.py);
      reach(dt, t);
      bows(g); rope(g);
      if (st.k < 0.62) { const s = FAR[V6.motion ? Math.floor(t * 9) & 1 : 0]; if (ring) g.ring(s, x, y, ring); g.spr(s, x, y); S.me.seat(x + 2, y, 26, 20, true); return; }
      const a = on(-2, -1), ax = a.x, ay = a.y, hx = x + hand.x * st.k, hy = y + hand.y * st.k, past = hand.y < 9;      // past his face: the arm goes behind it
      if (past) arm(g, ax, ay, hx, hy);
      spin(g, N.figure({ action: q.a, frame: q.f, facing: -1 }), x, y, st.ang, st.k, ring);
      if (!past) arm(g, ax, ay, hx, hy);
      glove(g, hx, hy);
      if (st.bonk >= 0 && st.bonk < 0.35) burst(g, x - 17, y - 6, st.bonk / 0.35, FL[4]);
      if (st.flash >= 0) burst(g, x + hand.x, y + hand.y, st.flash / 0.32, P.white);
      if (!V6.motion && st.still === 'catch') burst(g, x + hand.x - 1, y + hand.y, 0.3, P.white);
      S.me.seat(x + 2, y, 48, 34, st.reel > 0.6);
    }
    /** the glove's arm: a sleeve like the suit's, bent a little */
    function arm(g, x0, y0, x1, y1) {
      const mx = (x0 + x1) / 2 + (y1 - y0) * 0.12, my = (y0 + y1) / 2 + 3, seg = (c, w) => { for (const [a, b, d, e] of [[x0, y0, mx, my], [mx, my, x1 + 2, y1 + 1]]) { const n = Math.ceil(Math.hypot(d - a, e - b)); for (let i = 0; i <= n; i++) { const X = Math.round(lerp(a, d, i / n)), Y = Math.round(lerp(b, e, i / n)); if (w > 3) { g.r(X - 2, Y - 1, 5, 3, c); g.r(X - 1, Y - 2, 3, 5, c); } else g.r(X - 1, Y - 1, 3, 3, c); } } };
      seg(INK, 5); seg(SL[8], 3);
      for (let i = 0; i <= 8; i++) g.p(Math.round(lerp(mx, x1 + 2, i / 8)), Math.round(lerp(my, y1 + 1, i / 8)) - 1, SL[9]);
    }
    function glove(g, x1, y1) {
      const s = GLOVE[hand.shut > 0 || st.act === 'gust' ? 1 : 0], X = Math.round(x1) - 8, Y = Math.round(y1) - 7;
      g.blit(s, X, Y);
      if (looking() && st.got) {                                 // what he caught, until the wind has it back
        const u = st.at - LOOK, go = Math.max(0, u - 1.75), n = Math.min(3, st.got);
        for (let i = n - 1; i >= 0; i--) { const q = PILE[i], f = Math.max(0, go * 1.6 - i * 0.12), nx = X + q[0] + f * f * 260, ny = Y + q[1] - Math.sin(Math.min(1, f * 2) * Math.PI / 2) * 9; g.spr(i ? NUGGET : GEM[0], Math.round(nx), Math.round(ny)); }
        if (go) return;
        for (let i = 0; i < 7; i++) { const v = (st.at * 1.3 + i * 0.29) % 1, a = (-165 + i * 25) * RAD, r = 9 + v * 11; if (v < 0.8) g.p(Math.round(X + 6 + Math.cos(a) * r), Math.round(Y + 2 + Math.sin(a) * r), v < 0.45 ? P.white : LY[4]); }
        twinkle(g, X + 1 + (Math.floor(u * 3) % 3) * 5, Y + (Math.floor(u * 3) % 2) * 3 - 2, u * 5.7 % 1.9 < 0.9 ? u % 0.33 * 0.7 : 1, 4);
      }
    }
    function burst(g, x, y, u, c) {
      x = Math.round(x); y = Math.round(y); const r = 6 + u * 12;
      for (let a = 0; a < 8; a++) { const q = a * 45 * RAD, k = a & 1 ? 0.62 : 1; for (let d = r * k * (0.35 + u * 0.4); d < r * k; d++) g.p(Math.round(x + Math.cos(q) * d), Math.round(y + Math.sin(q) * d), a & 1 ? LY[4] : c); }
      if (u < 0.4) g.ell(x, y, 3, 3, c, 0.9);
    }

    function frame(g, t, dt) {
      if (g.W !== B.W || g.H !== B.H) return;
      const T = V6.motion ? t : 0;
      step(dt, T);
      sky(g, T);
      cirrus(g, 0); sun(g, T); deck(g, 0); glitter(g); cirrus(g, 1);
      eddy(g, T);
      const far = st.k < 0.62;
      if (far) he(g, T, dt);
      ship(g, T, dt);
      volley(g, T);
      if (!far) he(g, T, dt);
      deck(g, 1); cirrus(g, 2); squall(g, T);
      S.sun.seat(B.sun.x, B.sun.y, 22, 22);
    }
    /* ------------------------------------------------------------- the visitor */
    function fly(y) { st.goal = clamp(y, B.kite.a, B.kite.b); st.steer = 2.5; if (!V6.motion) { st.y = st.goal; place(0); settle(); } }
    function pointer(p) {
      if (!B) return;
      if (p.type === 'down' && !p.ui) { st.dir = 0; st.drag = true; st.still = ''; fly(p.y); }
      else if (p.type === 'move' && (st.drag || (st.act === 'catch' && !looking() && p.ev && p.ev.pointerType === 'mouse'))) fly(p.y);
      else if (p.type === 'up' || p.type === 'leave') st.drag = false;
    }
    function key(ev) {
      const d = ev.key === 'ArrowUp' ? -1 : ev.key === 'ArrowDown' ? 1 : 0;
      if (!d) return false;
      if (V6.motion) st.dir = d; else fly(st.goal + d * 14);
      return true;
    }
    function keyup(ev) { if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return false; st.dir = 0; return true; }
    addEventListener('blur', () => { st.dir = 0; st.drag = false; });        // a key let go in another window is never heard of

    return {
      layout, frame, pointer, key, keyup,
      enter() { rest(); C.reset(); him.free(0, 0); C.arrive(0, () => { st.reel = V6.motion ? 0 : 1; place(0); settle(); }); },
      leave() { C.reset(); rest(); st.refocus = false; },
      rect: () => (B ? { x: B.ship.x - 33, y: B.ship.y - 19, w: N.ship.H, h: N.ship.W } : null)
    };
  } });
})();
