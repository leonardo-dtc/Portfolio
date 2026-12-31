'use strict';
/* v6 · space-creatures.js: what the stars on the Earth turn into
   (space-earth.js holds the contract, V6.space.creature, and the star itself,
   V6.space.star).

     beijing   a small red dragon uncurls out of the star, chases its last spark
               once round, catches it and coils up again
     ontario   a maple leaf that turns over as it comes down, and a goose behind
               it with one thing to say
     florida   an alligator in a ripple the size of the star, which it eats, and
               thinks better of

   Leonardo, 2026-12-30: "a fun micro interaction around the cursor/location
   (maybe morphed shortly from the icon)". So each one stays inside a circle of
   14 px round the star's place, lasts about 2 s at 12 pictures a second, and
   begins and ends as the star. Everything is drawn by hand; x and y below count
   from the middle of the star, y down.

   The dragon is a ribbon in a small depth buffer (cel): a pixel keeps the
   nearest thing put there, and the ink outline is found at the end, where
   something ends or passes in front of something else. space-voyager.js builds
   its probe in the same buffer: V6.space.cel. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.creature) return;
  const N = V6.space, { clamp, lerp, col } = V6, P = V6.PAL, TAU = Math.PI * 2;
  const SK = P.skin, GR = P.groton, FL = P.flame, PL = P.plum, SL = P.slate, RK = P.topic.rink, GN = P.topic.build, INK = col(P.deep);
  const FAR = -1e6;                                                      // in the depth buffer: nothing here
  const FPS = 12;

  /* ------------------------------------------------------ the depth buffer */
  const cel = (function () {
    let W = 0, H = 0, C = null, Z = null, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    function open(g) {
      if (g.W !== W || g.H !== H) { W = g.W; H = g.H; C = new Uint32Array(W * H); Z = new Float32Array(W * H).fill(FAR); }
      else for (let y = y0; y <= y1; y++) Z.fill(FAR, y * W + x0, y * W + x1 + 1);
      x0 = y0 = 1e9; x1 = y1 = -1;
    }
    function put(x, y, z, c) {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      const k = y * W + x;
      if (z <= Z[k]) return;
      Z[k] = z; C[k] = c;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    /** a round-ended stroke, r0 to r1 thick */
    function limb(ax, ay, az, bx, by, bz, r0, r1, c) {
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 1.6));
      for (let i = 0; i <= n; i++) {
        const k = i / n, x = ax + (bx - ax) * k, y = ay + (by - ay) * k, z = az + (bz - az) * k, r = r0 + (r1 - r0) * k;
        if (r < 0.8) { put(x, y, z, c); continue; }
        for (let v = -r; v <= r; v += 0.7) for (let u = -r; u <= r; u += 0.7) if (u * u + v * v <= r * r + 0.2) put(x + u, y + v, z, c);
      }
    }
    /** on to the picture. step: how much nearer a part must be to be outlined where it passes in front of another; line: that outline's colour */
    function close(g, o, q) {
      if (x1 < 0) return;
      const b = g.buf, step = q.step || 2.2, line = q.line || INK;
      const X0 = Math.max(0, x0 - 1), X1 = Math.min(W - 1, x1 + 1), Y0 = Math.max(0, y0 - 1), Y1 = Math.min(H - 1, y1 + 1);
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        const k = y * W + x, z = Z[k];
        let n = FAR;
        if (x > 0 && Z[k - 1] > n) n = Z[k - 1]; if (x < W - 1 && Z[k + 1] > n) n = Z[k + 1];
        if (y > 0 && Z[k - W] > n) n = Z[k - W]; if (y < H - 1 && Z[k + W] > n) n = Z[k + W];
        const edge = n > z + step;
        if (!edge && z === FAR) continue;
        b[k] = edge ? (z === FAR ? INK : line) : C[k];
      }
    }
    return { open, put, limb, close };
  })();
  N.cel = cel;

  /* ----------------------------------------------------------------- shared */
  /** sprites by hand: { name: rows }, one palette, inked, their middle (or the given point) on the place */
  function set(shapes, pal, at) {
    const S = {};
    for (const k in shapes) { const r = shapes[k], a = at && at[k] || [Math.floor(r[0].length / 2), Math.floor(r.length / 2)]; S[k] = V6.sprite(r, pal, { outline: P.deep, ax: a[0], ay: a[1] }); }
    return S;
  }
  /** single pixels thrown out from (x, y): u 0..1 */
  function burst(g, x, y, u, r, n, off, c0, c1) {
    for (let i = 0; i < n; i++) { const a = off + i / n * TAU, k = r * (1 - (1 - u) * (1 - u)); g.p(Math.round(x + Math.cos(a) * k), Math.round(y + Math.sin(a) * k), u < 0.6 ? c0 : c1); }
  }
  /** a creature. n: how many pictures; cues: [at which picture, a sound, how], how a number: the sound fades out over that many s;
      pic(g, x, y, F) picture F of it, the star's middle at (x, y); still(g, x, y) the one for motion off */
  function play(key, n, cues, pic, still) {
    const SAY = cues.concat([[n - 4, 'space.pick', { gain: 0.35, rate: 1.5 }]]);                 // the star is back
    N.creature(key, () => {
      let c = 0, said = 0;
      return {
        start() { c = 0; said = 0; },
        stop() { while (said) V6.sound.hush(SAY[--said][1], 0.12); },
        draw(g, t, dt, o) {
          if (o.still) { still(g, o.x, o.y); return true; }
          const F = Math.floor(c * FPS + 1e-6);
          if (F >= n) { said = 0; return false; }
          for (; said < SAY.length && F >= SAY[said][0]; said++) { const [, name, how] = SAY[said]; if (typeof how === 'number') V6.sound.hush(name, how); else V6.sound.play(name, how); }
          pic(g, o.x, o.y, F);
          c += dt;
          return true;
        }
      };
    });
  }
  /** how every one of them begins (F 0..3) and ends (the last five pictures): the star squashes, turns and is a seed; and back */
  function fold(g, x, y, F) { N.star(g, ['squash', 'thin', 'small', 'seed'][F], x, y - [0, 2, 1, 0][F]); }
  function unfold(g, x, y, i) {
    N.star(g, ['small', 'thin', 'big', 'squash', 'star'][i], x, y - [0, 2, 1, 0, 0][i]);
    if (i > 1 && i < 4) burst(g, x, y, (i - 1) / 2, 11, 5, -TAU / 4, FL[5], FL[3]);
  }

  /* ---------------------------------------------------------------- Beijing */
  /* its head, drawn twice: level, and nose down by an eighth of a turn. The other six ways are those two, turned a quarter at a time */
  const DP = { Y: SK[3], y: SK[2], F: FL[3], f: FL[2], L: GR[4], R: GR[3], r: GR[2], d: GR[1], W: P.white, K: P.deep, M: P.flameDeep };
  const HEADS = {
    shut: [[
      '.Y..Y.....',
      '..Y.YY....',
      'F.LLLL.LL.',
      '.FLWKRLRRL',
      'FFRRRRRRRR',
      '.FFRRrYrY.',
      '..F.rrr...'], [
      '...YY..Y..',
      '.F...Y.Y..',
      '..FLLLL...',
      'FFFLWKRL..',
      '.FRRKRRRL.',
      'FFRRRRRLRL',
      '..FrRRRRRR',
      '...FrrYRR.',
      '....rr..Y.']],
    open: [[
      '.Y..Y..LL.',
      '..Y.YLLRRL',
      'F.LLLRRRRR',
      '.FLWKRYMY.',
      'FFRRRMMM..',
      '.FFRRrMY..',
      '..F.rrrrr.'], [
      '...YY..Y..',
      '.F...Y.LL.',
      '..FLLLRRRL',
      'FFFLWKRRRR',
      '.FRRKRMYRY',
      'FFRRRMMM..',
      '..FrRRMY..',
      '...FrrRM..',
      '....rrrr..']]
  };
  const NECK = [3, 4], WHISKERS = [[[[7, 1], [8, 2], [8, 3], [7, 4]], [[6, -3], [7, -4], [8, -4]]], [[[4, 5], [4, 6], [3, 7], [2, 7]], [[7, 0], [8, -1], [8, -2]]]];
  function whiskers(g, x, y, dir) {
    dir = ((dir % 8) + 8) % 8;
    const q = dir >> 1;
    for (const w of WHISKERS[dir & 1]) for (const [u, v] of w) g.p(x + (q === 0 ? u : q === 1 ? -v : q === 2 ? -u : v), y + (q === 0 ? v : q === 1 ? u : q === 2 ? -v : -u), SK[3]);
  }
  function head(x, y, dir, mouth) {
    dir = ((dir % 8) + 8) % 8;
    const rows = HEADS[mouth][dir & 1], n = NECK, q = dir >> 1;
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
      const ch = rows[j][i];
      if (ch === '.') continue;
      const u = i - n[0], v = j - n[1];
      cel.put(x + (q === 0 ? u : q === 1 ? -v : q === 2 ? -u : v), y + (q === 0 ? v : q === 1 ? u : q === 2 ? -v : -u), 50, col(DP[ch]));
    }
  }
  const RING = 8, LEN = 32, OUT = 5.4, A0 = -TAU * 0.2;                       // px round; px long; rad it takes to uncurl; the angle it catches the spark at
  const START = A0 - TAU - OUT, S1 = OUT * RING * 0.5, S2 = S1 + TAU * RING;
  /** the way: a spiral out of the middle and once round. s px along it -> angle and distance */
  function way(s) {
    if (s < S1) { const k = Math.sqrt(Math.max(0, s) / S1); return [START + OUT * k, RING * k]; }
    return [A0 - TAU + (s - S1) / RING, RING];
  }
  function dragon(g, x, y, h, k, o) {
    const len = o.len || LEN, at = s => { const w = way(s), r = w[1] * k + (s < h - 5 ? Math.sin(s * 0.62 + h * 0.3) * 0.7 * k : 0); return [x + Math.cos(w[0]) * r, y + Math.sin(w[0]) * r, w[0]]; };
    cel.open(g);
    for (let d = len; d >= 0; d -= 0.5) {
      const s = h - d;
      if (s < 0) continue;
      const q = at(s), u = d / len, r = u < 0.5 ? 1.45 : lerp(1.45, 0.4, (u - 0.5) * 2), cx = Math.cos(q[2]), cy = Math.sin(q[2]), glow = o.glow !== undefined && Math.abs(d - o.glow) < 3;
      for (let v = -r; v <= r; v += 0.5) cel.put(q[0] + cx * v, q[1] + cy * v, -d * 0.3, col(glow ? FL[5] : v < -0.6 ? SK[2] : v > 0.7 ? GR[3] : (Math.round(s) % 4) ? GR[2] : GR[1]));
      if (u < 0.86 && Math.round(s * 2) % 8 < 2) cel.put(q[0] + cx * (r + 1), q[1] + cy * (r + 1), -d * 0.3, col(SK[3]));      // the crest
      if (d > len - 4) for (const v of [-1, 0, 1]) cel.put(q[0] + cx * v * (1 + (d - len + 4) * 0.4), q[1] + cy * v * (1 + (d - len + 4) * 0.4), -d * 0.3, col(v ? FL[3] : FL[4]));   // the tuft of its tail
    }
    const q = at(h), dir = Math.round((q[2] + TAU / 4) / (TAU / 8));
    if (k > 0.5) head(Math.round(q[0]), Math.round(q[1]), dir, o.mouth || 'shut');
    cel.close(g, null, { step: 2, line: col(GR[0]) });
    if (k > 0.8 && h > 12) whiskers(g, Math.round(q[0]), Math.round(q[1]), dir);
    return q;
  }
  function pearl(g, x, y, F) {                                             // the last spark of the star
    const a = F & 1;
    for (const [i, j] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) g.p(x + i, y + j, a ? FL[4] : INK);
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) g.p(x + i, y + j, i && j ? (a ? INK : FL[3]) : FL[5]);
    g.p(x, y, P.white);
  }
  const HEADWAY = [2, 7, 13, 19, 25, 31, 37, 43, 49, 55, 60, 64, 66, 67];     // how far along its nose is, a picture at a time
  play('beijing', 28, [[0, 'pin.dragon', { gain: 0.6 }], [22, 'pin.dragon', 0.4]], (g, x, y, F) => {
    if (F < 4) return fold(g, x, y, F);
    F -= 4;
    if (F < 14) {
      const h = HEADWAY[F], lead = [3, 8, 11, 13, 14, 14, 14, 14, 14, 13, 11, 10, 9, 9][F], w = way(h + lead), r = w[1] + (F > 10 ? 1 : 0);
      dragon(g, x, y, h, 1, { mouth: F > 11 ? 'open' : 'shut' });
      return pearl(g, Math.round(x + Math.cos(w[0]) * r), Math.round(y + Math.sin(w[0]) * r), F);
    }
    F -= 14;
    if (F < 2) burst(g, x + 7, y - 6, (F + 1) / 2, 7, 7, 0.3, FL[5], FL[4]);
    if (F < 6) return dragon(g, x, y, [S2 + 5, S2 + 6, S2 + 14, S2 + 24, S2 + 34, S2 + 42][F], [1, 1, 0.9, 0.66, 0.42, 0.25][F], { glow: F * 7, len: [32, 32, 30, 26, 18, 10][F] });
    unfold(g, x, y, F - 6 + 1);
  }, (g, x, y) => { dragon(g, x, y, S2 - 4, 1.2, {}); N.star(g, 'star', x, y); });

  /* ---------------------------------------------------------------- Ontario */
  const LEAF = set({
    front: ['.....l.....', '....lll....', '.l..lrr..r.', '.ll.lrr.rr.', '..lllrrrr..', 'lllllrrrrrr', '.lllrrrrrr.', '...lrrrr...', '..lrrrrrr..', '.....y.....', '.....y.....'],
    turned: ['...l...', '...l...', '.l.lr.r', '.l.lr.r', '.lllrr.', 'lllrrrr', '.llrrr.', '..lrr..', '.lrrrr.', '...y...', '..y....'],
    edge: ['.l.', '.l.', '.l.', '.l.', '.l.', '.r.', '.r.', '.r.', '.r.', '.y.', '.y.'],
    away: ['...d...', '...d...', 'd.dR.d.', 'd.dR.d.', '.ddRdd.', 'dddRddd', '.ddRdd.', '..dRd..', '.ddddD.', '...y...', '....y..'],
    back: ['.....d.....', '....ddd....', '.d..dRd..d.', '.dd.dRd.dd.', '..dddRddd..', 'dddddRddddd', '.ddRdRdRdd.', '...ddRdd...', '..ddddddD..', '.....y.....', '.....y.....'],
    bud: ['..l..', '.lrr.', 'llrrr', '.lrr.', '..y..']
  }, { l: GR[4], r: GR[3], d: GR[2], D: GR[1], R: GR[1], y: SK[1] });
  /* a Canada goose behind it, facing left, away from the star next door: black, with a white strap under the chin */
  const GOOSE = set({
    peek: ['..hkkk..', '.hkKwkk.', 'bbkkkkk.', '..kkkkk.', '...kkkk.'],
    up: ['...hkkk..', '..hkKwkk.', 'bbbkkkkk.', '...kkwwk.', '....kwwk.', '.....hkk.', '.....hkk.', '.....hkk.', '....hkkk.', '....hkkk.', '....hkkk.', '....hkkk.'],
    back: ['...hhkk..', '..hkkkkk.', 'bbbkKKkk.', '...kkwwk.', '....kwwkk', '.....hkkk', '......hkk', '......hkk', '.....hkkk', '.....hkkk', '.....hkkk'],
    honk: ['.bbhkkk....', 'bbhkKwkk...', '..mkkkkk...', 'bmkkkwwk...', '.bb.kwwk...', '.....hkkk..', '......hkk..', '......hkk..', '......hkk..', '.....hkkk..', '.....hkkk..', '.....hkkk..', '.....hkkk..']
  }, { k: SL[1], h: SL[3], K: P.deep, w: P.white, b: SL[4], m: FL[2] }, { peek: [4, 2], up: [6, 11], back: [6, 10], honk: [7, 12] });
  const HONK = [['..w', '...', 'ww.', '...', '..w'], ['w...', '.w..', '....', 'www.', '....', '.w..', 'w...'], ['w....', '.....', '.....', 'w....', '.....', '.....', 'w....']].map(r => V6.sprite(r, { w: P.white }, { outline: P.deep, ax: r[0].length, ay: r.length >> 1 }));
  const FALL = [['bud', 0, -2], ['front', 0, -5], ['front', 1, -5], ['turned', 3, -4], ['edge', 4, -2], ['away', 2, -1], ['back', -1, 0], ['edge', -3, 2], ['turned', -2, 3]];
  const POPS = [['peek', 3], ['peek', -2], ['peek', -2], ['peek', 0], ['up', 1], ['up', 2], ['back', 3], ['honk', 1], ['honk', 1], ['honk', 2], ['up', 3], ['peek', 1]];      // two eyes over the leaf; up; a breath; HONK; and gone
  const goose = (g, x, y, n, dy) => g.spr(GOOSE[n], x + 1, y + dy), leaf = (g, x, y, n, dx, dy) => g.spr(LEAF[n], x + dx, y + dy);
  play('ontario', 28, [[13, 'pin.geese', { gain: 1.3, rate: 1.2 }], [23, 'pin.geese', 0.15]], (g, x, y, F) => {          // the first of its seven honks, .45 s in, and no more
    if (F < 3) return fold(g, x, y, F);
    F -= 3;
    if (F < 9) return leaf(g, x, y, ...FALL[F]);
    F -= 9;
    if (F < 12) {
      goose(g, x, y, ...POPS[F]);
      leaf(g, x, y, F ? 'front' : 'turned', F === 7 || F === 9 ? 1 : 0, 4 + (F === 1 || F === 4 ? 1 : 0));
      if (F > 6 && F < 10) g.spr(HONK[F - 7], x - 8, y - 9);
      return;
    }
    unfold(g, x, y, F - 12 + 1);
  }, (g, x, y) => { goose(g, x, y, 'honk', 0); g.spr(HONK[1], x - 8, y - 10); N.star(g, 'star', x, y); leaf(g, x, y, 'turned', -8, 6); });

  /* ---------------------------------------------------------------- Florida */
  const GATOR = set({
    eyes: ['.lgg........', 'lgKgg......l', 'ggggg.....lg'],
    shut: [
      '..lg...............',
      '.lKwg.........lg...',
      '.lgggllll..lllggg..',
      'lggggggggggggggggg.',
      'gggggwgwgwgwgwgwgg.',
      'gggcccccccccccccc..',
      '.gccccccccccccccc..'],
    calm: [
      '...................',
      '.lggg.........lg...',
      '.lKKgllll..lllggg..',
      'lggggggggggggggggg.',
      'gggggwgwgwgwgwgwgg.',
      'gggcccccccccccccc..',
      '.gccccccccccccccc..'],
    chew: [
      '..lg...............',
      '.lKwg.........lg...',
      '.lgggllll..lllggg..',
      'lggggggggggggggggg.',
      'gggggwgwgwgwgwgwgg.',
      'ggggeeseseeseese...',
      'gggcwcwcwcwcwcwcc..',
      '.gccccccccccccccc..'],
    half: [
      '...........lg....',
      '..lg...lllggg....',
      '.lKwglllgggggg...',
      '.lgggggggggwgw...',
      'lgggggggwgw......',
      'ggggggmm.........',
      'gggggmmm.....w...',
      'ggggcwcwcwcwcwcc.',
      '.ggccccccccccccc.',
      '..cccccccccccc...'],
    open: [
      '........lg.....',
      '.......lggg....',
      '......lgggg....',
      '..lg.lggggw....',
      '.lKwglggg......',
      '.lgggggggw.....',
      '.gggggggm......',
      'ggggggggmw.....',
      'gggggmmmm......',
      'gggggmmmmw.w.w.',
      'ggggcwcwcwcwcwcc',
      '.ggcccccccccccccc',
      '..ccccccccccccc.']
  }, { l: GN[3], g: GN[2], d: GN[1], c: SK[2], w: P.white, K: P.deep, m: GR[2], e: FL[5], s: FL[4] }, { eyes: [8, 2], shut: [11, 6], calm: [11, 6], chew: [11, 7], half: [11, 9], open: [11, 12] });
  /** a pool no wider than the star's own circle: w px to a side, its rim running outward */
  function pool(g, x, y, w, F) {
    if (w < 1) return;
    const h = w > 8 ? 3 : w > 4 ? 2 : 1;
    g.ell(x, y, w, h, RK[2]); g.ell(x, y, w - 1, h - 1, RK[1]);
    for (let i = -w; i <= w; i++) if ((i + F * 2) % 7 && Math.abs(i) < w - 1) g.p(x + i, y - Math.round(h * Math.sqrt(1 - i * i / (w * w + 1))), RK[3]);
  }
  /*   the star:         shape, x, y        the alligator: shape, how far under     pool */
  const DO = [
    ['squash', 0, 0], ['thin', 1, -3, , , 2], ['small', 2, -8, , , 5], ['thin', 3, -10, 'eyes', 2, 8], ['star', 4, -10, 'eyes', 1, 10], ['thin', 4, -10, 'eyes', 0, 11], ['small', 4, -10, 'eyes', 1, 11],      // it hops, and something looks up;
    ['star', 4, -10, 'shut', 2, 11], ['thin', 4, -10, 'half', 0, 11], ['small', 4, -8, 'open', 0, 11], ['small', 4, 0, 'open', 0, 11],                                          // up, and open;
    [, , , 'shut', 1, 11], [, , , 'shut', 0, 11], [, , , 'chew', 0, 11], [, , , 'calm', 0, 11], [, , , 'chew', 0, 11], [, , , 'calm', 0, 11], [, , , 'calm', 1, 11],               // SNAP, and a chew;
    ['seed', 4, 0, 'open', 0, 11], ['small', 4, -8, 'half', 0, 11], ['thin', 3, -10, 'shut', 1, 10], ['small', 2, -9, 'eyes', 0, 9], ['thin', 1, -5, 'eyes', 2, 7],               // and out it comes
    ['big', 0, -1, , , 5], ['squash', 0, 0, , , 3], ['star', 0, 0]];
  const drops = (g, x, y, F, n, r) => { for (let i = 0; i < n; i++) { const a = -Math.PI * (0.12 + 0.76 * i / (n - 1)), k = r * (F + 1); g.p(Math.round(x + Math.cos(a) * k * 1.5), Math.round(y + Math.sin(a) * k + F * F), F ? RK[2] : RK[3]); } };
  function gator(g, x, y, shape, down, F) {
    g.push(0, 0, [x - 20, y - 24, 40, 24 + 9]); g.spr(GATOR[shape], x, y + 8 + down); g.pop();
    for (let i = -11; i < 7; i++) if (shape !== 'eyes' && (i + F) % 3) g.p(x + i, y + 8, (i + F) % 4 ? RK[3] : P.white);                                        // the water at its chin
  }
  play('florida', DO.length, [[2, 'lab.bubble', { gain: 0.5, rate: 0.8 }], [5, 'lab.bubble', { gain: 0.4, rate: 1.1 }], [11, 'puck.hit', { gain: 0.8, rate: 0.7 }],
    [13, 'puck.hit', { gain: 0.3, rate: 0.5 }], [15, 'puck.hit', { gain: 0.3, rate: 0.5 }], [18, 'lab.bubble', { gain: 0.8, rate: 1.5 }]], (g, x, y, F) => {
    const [star, sx, sy, shape, down, w] = DO[F];
    pool(g, x - 1, y + 8, w || 0, F);
    if (star) N.star(g, star, x + sx, y + sy);
    if (shape) gator(g, x, y, shape, down, F);
    if (F === 11 || F === 12) drops(g, x - 1, y + 6, F - 11, 7, 5);
    if (F === 18 || F === 19) drops(g, x + 4, y, F - 18, 4, 3);
    if (F === 23 || F === 24) burst(g, x, y, (F - 22) / 2, 11, 5, -TAU / 4, FL[5], FL[3]);
  }, (g, x, y) => { pool(g, x - 4, y + 8, 10, 0); gator(g, x - 3, y, 'open', 0, 0); N.star(g, 'star', x, y); });
})();
