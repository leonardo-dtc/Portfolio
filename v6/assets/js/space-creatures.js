'use strict';
/* v6 · space-creatures.js: what the pins on the Earth wake (space-earth.js
   holds the contract, V6.space.creature).

     beijing   a red dragon pours out of the pin, swims round the globe after
               its pearl, loops once and dives back in
     ontario   a skein of Canada geese, and two maple leaves
     florida   an alligator, a puck, and a flamingo that would rather not

   All three are drawn into one small depth buffer (cel): a pixel keeps the
   nearest thing put there, the globe hides what is behind it, and the ink
   outline is found at the end, where something ends or passes in front of
   something else. So a body can cross itself, and turn any way, and still has
   a clean 1 px line round it. The dragon's and the geese's places are in units
   of the globe's radius: x right, y up, z toward us, (0, 0, 0) its middle.
   space-voyager.js builds its probe in the same buffer: V6.space.cel. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.creature) return;
  const N = V6.space, { clamp, lerp, hash, bay, col, ease } = V6, P = V6.PAL, TAU = Math.PI * 2;
  const SK = P.skin.map(col), GR = P.groton.map(col), FL = P.flame.map(col), PL = P.plum.map(col), SL = P.slate.map(col), RK = P.topic.rink.map(col), GN = P.topic.build.map(col), WD = P.wood.map(col);
  const INK = col(P.deep), WHITE = col(P.white), CREAM = col(P.cream), DARK = col(P.flameDeep), NIGHT = col(P.ladder.night[0]);
  const SUN = [0.7, 0.42, 0.58];                                         // the light on the globe (space-earth.js)
  const FAR = -1e6;                                                      // in the depth buffer: nothing here
  const READY = 0.55;                                                    // s the globe has to bring the pin round
  /* with motion off a creature is a still, and the next press anywhere puts it away */
  let presses = 0;
  V6.on('pointer', e => { if (e.type === 'down') presses++; });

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
    /** how near the globe's face is at a pixel (FAR beside it) */
    const face = (o, x, y) => { if (!o) return FAR; const dx = x - o.ex, dy = y - o.ey, d = o.R * o.R - dx * dx - dy * dy; return d > 0 ? Math.sqrt(d) : FAR; };
    /** on to the picture. shade: it throws a shadow on the globe; line: the colour where a part passes in front of another */
    function close(g, o, q) {
      if (x1 < 0) return;
      const b = g.buf, step = q.step || 2.2, line = q.line || INK;
      if (q.shade) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const z = Z[y * W + x];
        if (z === FAR) continue;
        const h = z - face(o, x, y) * (Math.hypot(x - o.ex, y - o.ey) < o.R ? 1 : 0);
        if (h < 1) continue;
        const X = x - Math.round(h * 0.42), Y = y + Math.round(h * 0.26);
        if (((X + Y) & 1) || X < 0 || Y >= H || Math.hypot(X - o.ex, Y - o.ey) > o.R) continue;
        b[Y * W + X] = NIGHT;
      }
      const X0 = Math.max(0, x0 - 1), X1 = Math.min(W - 1, x1 + 1), Y0 = Math.max(0, y0 - 1), Y1 = Math.min(H - 1, y1 + 1);
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        const k = y * W + x, z = Z[k];
        let n = FAR;
        if (x > 0 && Z[k - 1] > n) n = Z[k - 1]; if (x < W - 1 && Z[k + 1] > n) n = Z[k + 1];
        if (y > 0 && Z[k - W] > n) n = Z[k - W]; if (y < H - 1 && Z[k + W] > n) n = Z[k + W];
        const edge = n > z + step, top = edge ? n : z;
        if (top === FAR || top < face(o, x, y)) continue;
        b[k] = edge ? (z === FAR ? INK : line) : C[k];
      }
    }
    const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && Z[y * W + x] !== FAR;
    return { open, put, limb, close, face, at };
  })();
  N.cel = cel;

  /* ------------------------------------------- a sprite, turned and scaled
     Drawn by hand at 1x, enlarged eight times with rounded steps (Scale2x,
     three times), then read back at any angle: the pixels stay whole. */
  function turning(rows, pal, ax, ay) {
    let w = Math.max(...rows.map(r => r.length)), h = rows.length, d = new Uint32Array(w * h);
    const C = {}; for (const k in pal) C[k] = col(pal[k]);
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) d[y * w + x] = C[r[x]] || 0; });
    for (let n = 0; n < 3; n++) {
      const e = new Uint32Array(w * h * 4), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const c = at(x, y), a = at(x, y - 1), b = at(x + 1, y), l = at(x - 1, y), u = at(x, y + 1), k = y * 2 * w * 2 + x * 2, W2 = w * 2;
        e[k] = l === a && l !== u && a !== b ? a : c; e[k + 1] = a === b && a !== l && b !== u ? b : c;
        e[k + W2] = u === l && u !== b && l !== a ? l : c; e[k + W2 + 1] = b === u && b !== a && u !== l ? u : c;
      }
      d = e; w *= 2; h *= 2;
    }
    const reach = Math.ceil(Math.max(ax, w / 8 - ax, ay, h / 8 - ay) * 1.45);
    /** x, y: where its anchor stands; ang: clockwise; k: scale; flip: mirrored top to bottom; thin: 0..1, turned edge on */
    return function (x, y, z, ang, k, flip, thin) {
      const c = Math.cos(ang) / k, s = Math.sin(ang) / k, r = Math.ceil(reach * k), n = Math.max(0.12, thin === undefined ? 1 : Math.abs(thin)), X = Math.round(x), Y = Math.round(y), f = flip ? -1 : 1;
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        const u = Math.floor(((i * c + j * s) / n + ax + 0.5) * 8), v = Math.floor(((-i * s + j * c) * f + ay + 0.5) * 8);
        if (u < 0 || v < 0 || u >= w || v >= h) continue;
        const q = d[v * w + u];
        if (q) cel.put(X + i, Y + j, z, q);
      }
    };
  }

  /* ------------------------------------------------------ a way through the air
     pts: [x, y, z, speed, grip] in globe radii; the first and the last are the
     pin and move with it. Tabled once a px: places, the up side (which turns
     with the way, and back toward the sky as fast as grip says), and the time
     each is reached. */
  function way(o, pts, secs) {
    const X = [], Y = [], Z = [], V = [], G = [], R = o.R, n = pts.length;
    const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < n - 1; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n - 1, i + 2)], m = Math.max(2, Math.ceil(Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]) * R * 2));
      for (let k = 0; k < m; k++) {
        const t = k / m, x = cr(a[0], b[0], c[0], d[0], t) * R, y = cr(a[1], b[1], c[1], d[1], t) * R, z = cr(a[2], b[2], c[2], d[2], t) * R, l = X.length - 1;
        if (l >= 0 && Math.hypot(x - X[l], y - Y[l], z - Z[l]) < 1) continue;
        X.push(x); Y.push(y); Z.push(z); V.push(lerp(b[3], c[3], t)); G.push(lerp(b[4], c[4], t));
      }
    }
    const L = X.length, T = new Float32Array(L), ux = new Float32Array(L), uy = new Float32Array(L), uz = new Float32Array(L);
    let sum = 0, a = 0, b = 1, c = 0;
    for (let i = 0; i < L; i++) {
      const j = Math.max(0, i - 2), k = Math.min(L - 1, i + 2);
      let tx = X[k] - X[j], ty = Y[k] - Y[j], tz = Z[k] - Z[j]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      const g = i ? G[i] * 0.09 : 1;
      b += g;                                                              // toward the sky,
      const d = a * tx + b * ty + c * tz; a -= d * tx; b -= d * ty; c -= d * tz;   // and square to the way
      const q = Math.hypot(a, b, c) || 1; a /= q; b /= q; c /= q;
      ux[i] = a; uy[i] = b; uz[i] = c;
      if (i) sum += 1 / V[i];
      T[i] = sum;
    }
    for (let i = 0; i < L; i++) T[i] *= secs / sum;
    /** how far along it is after t seconds, in px */
    const at = t => { if (t <= 0) return 0; if (t >= secs) return L - 1 + (t - secs) * (L - 1 - Math.max(0, L - 12)) / Math.max(0.01, T[L - 1] - T[Math.max(0, L - 12)]); let i = 0, j = L - 1; while (j - i > 1) { const m = (i + j) >> 1; if (T[m] <= t) i = m; else j = m; } return i + (t - T[i]) / Math.max(1e-6, T[j] - T[i]); };
    return { X: Float32Array.from(X), Y: Float32Array.from(Y), Z: Float32Array.from(Z), ux, uy, uz, T, L, at, sx: o.x, sy: o.y, R, ex: o.ex, ey: o.ey, W: o.W, H: o.H };
  }
  const fits = (w, o) => w && w.R === o.R && w.ex === o.ex && w.ey === o.ey && w.W === o.W && w.H === o.H;

  /* ---------------------------------------------------------------- Beijing */
  const DPAL = { R: P.groton[2], r: P.groton[1], d: P.groton[0], L: P.groton[3], H: P.groton[4], g: P.skin[1], G: P.skin[2], Y: P.skin[3], y: P.skin[0], W: P.white, K: P.deep, f: P.flame[2], F: P.flame[3], M: P.flameDeep, T: P.flame[3] };
  const HEAD = turning([
    '..Y.....Y.................',
    '..YY...YY..Y..............',
    '...GY.GY..YY..............',
    '....GGG..GY...............',
    '.F...gGgGG.....HH.........',
    '.FF.F.gggG....HLLHH.......',
    '..FfFfLLLgYY..LRRLLL......',
    'F..fFfLHHLYYYYLRRRKRL.....',
    '.FFfFfLRWWWYLLRRRRRRL.....',
    '..fFffRRWKKWRRRRRRRRr.....',
    'FFffFfRRWKKWRRRRRRrrr.....',
    '.fFFfrRRRWWRRRrWrrWr.W....',
    '..ffFfrRRRRRrMMWMMWMM.....',
    'FFfFffrrRRRrMTTTMMMM......',
    '..FFfFfrRRRrMTTTTTTMT.....',
    '.F..fFfrrRRRWMMWTTT.......',
    '....FfGgrrRRRRRWRR........',
    '...FF.GGgrrrrrRRr.........',
    '......G.GgGrGgr...........',
    '.......G..GG.Gg...........',
    '.........G..G.............'], DPAL, 9, 13);
  /* its thickness along its length: neck, chest, and a long tail */
  const girth = u => (u < 0.2 ? lerp(0.74, 1, ease.inOutSine(u / 0.2)) : u < 0.5 ? 1 : lerp(1, 0.2, Math.pow((u - 0.5) / 0.5, 0.9)));
  /** a burst of light at a pin, u 0..1: rays, a ring, and sparks that fly off */
  function spark(g, x, y, u, big) {
    x = Math.round(x); y = Math.round(y) - 1;
    const r = big * ease.outCubic(u), C = u < 0.35 ? WHITE : u < 0.6 ? FL[4] : FL[2], n = Math.ceil(r * 5);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU, q = i & 1 ? 0.5 : 1;
      for (let k = r * q * u * 1.1; k <= r * q; k++) { const X = Math.round(x + Math.cos(a) * k), Y = Math.round(y + Math.sin(a) * k); g.p(X, Y, C); if (!(i & 1) && k < r * 0.6) g.p(i % 4 ? X + 1 : X, i % 4 ? Y : Y + 1, FL[3]); }
    }
    if (big > 10) {
      for (let i = 0; i < n; i++) { const a = i / n * TAU, X = Math.round(x + Math.cos(a) * r * 0.8), Y = Math.round(y + Math.sin(a) * r * 0.8); if (bay(X, Y) < 1 - u) g.p(X, Y, FL[4]); }
      for (let i = 0; i < 9; i++) { const a = hash(i, 2, 3) * TAU, k = r * (0.9 + hash(i, 3, 3) * 0.8); twinkle(g, x + Math.cos(a) * k, y + Math.sin(a) * k + u * u * 8, u, SK[3], SK[2]); }
    }
    const w = Math.round((0.45 - u) * 9); if (w > 0) g.ell(x, y, w, w, WHITE);
  }
  /** a small star that opens and closes, u 0..1 */
  function twinkle(g, x, y, u, c0, c1) {
    x = Math.round(x); y = Math.round(y);
    if (u > 0.15 && u < 0.6) { g.p(x - 1, y, c1); g.p(x + 1, y, c1); g.p(x, y - 1, c1); g.p(x, y + 1, c1); }
    g.p(x, y, u < 0.7 ? c0 : c1);
  }
  const near = z => 1 / (1 - clamp(z, -1.6, 1.9) * 0.2);                  // size by distance

  V6.space.creature('beijing', () => {
    const SECS = 4.6, GIRTH = 4.1, LONG = 2.25, LEAD = 0.17, W = {}, Q = {};                          // s for its head to go round; s the pearl is ahead of it at the start
    let c = -1, wait = 0, end = 0, path = null, seen = 0;
    const route = o => {
      const p = [(o.x - o.ex) / o.R, (o.ey - o.y) / o.R, Math.max(0.2, o.z)];
      if (o.tall) return [[...p, 0.7, 1], [p[0] - 0.14, p[1] + 0.2, 1.3, 0.8, 1], [-0.5, 0.75, 1.4, 1, 1], [-1, 0.6, 1, 1.1, 1], [-1.2, 0.12, 0.2, 1.3, 1], [-0.95, -0.2, -0.7, 1.9, 1], [0, -0.1, -1.35, 2.2, 1], [0.9, 0.25, -0.9, 1.9, 1],
        [1.2, 0.08, 0, 1.2, 1], [1.1, -0.5, 0.8, 1, 1], [0.5, -1.02, 1.2, 1, 1], [-0.3, -1.24, 1.3, 1, 1], [-0.9, -1.55, 1.3, 1, 0.6], [-0.35, -1.95, 1.3, 1, 0.2], [0.55, -1.7, 1.3, 1, 0], [0.98, -1.05, 1.35, 1, 0], [0.5, -0.45, 1.4, 1, 0], [-0.05, -0.7, 1.45, 1, 0], [0.12, -1.18, 1.5, 1, 0], [0.62, -0.95, 1.6, 1, 0], [0.42, -0.2, 1.7, 1.1, 0.3], [p[0] + 0.08, p[1] + 0.12, 1.4, 1.2, 1], [...p, 1.3, 1]];
      return [[...p, 0.7, 1], [p[0] - 0.14, p[1] + 0.2, 1.3, 0.8, 1], [-0.55, 0.62, 1.45, 1, 1], [-1.05, 0.3, 1.25, 1.1, 1], [-1.3, -0.18, 0.5, 1.3, 1], [-1.0, -0.42, -0.6, 1.9, 1], [-0.2, -0.3, -1.35, 2.2, 1], [0.75, 0.05, -1.15, 1.9, 1],
        [1.35, 0.2, -0.3, 1.2, 1], [1.4, -0.28, 0.6, 1, 1], [0.95, -0.62, 1.15, 0.95, 1], [0.42, -0.46, 1.4, 0.95, 1], [0, 0.02, 1.45, 0.95, 0.6], [-0.42, 0.1, 1.45, 1, 0], [-0.88, -0.24, 1.45, 1, 0], [-0.58, -0.66, 1.5, 1, 0], [-0.16, -0.3, 1.6, 1.05, 0], [p[0] - 0.2, p[1] + 0.12, 1.75, 1.1, 0.4], [p[0] - 0.02, p[1] + 0.1, 1.4, 1.2, 1], [...p, 1.3, 1]];
    };
    function pose(i, o, s) {
      const w = path, L = w.L - 1, k = clamp(i, 0, L), q = Math.floor(k), f = k - q, n = Math.min(L, q + 1), a = Math.max(0, q - 3), b = Math.min(L, q + 4);
      const e = Math.max(Math.exp(-k / (o.R * 0.3)), Math.exp(-(L - k) / (o.R * 0.3)));      // the ends follow the pin
      s.x = o.ex + lerp(w.X[q], w.X[n], f) + (o.x - w.sx) * e; s.y = o.ey - lerp(w.Y[q], w.Y[n], f) + (o.y - w.sy) * e; s.z = lerp(w.Z[q], w.Z[n], f);
      let x = w.X[b] - w.X[a], y = w.Y[b] - w.Y[a], z = w.Z[b] - w.Z[a]; const l = Math.hypot(x, y, z) || 1;
      s.tx = x / l; s.ty = y / l; s.tz = z / l; s.ux = w.ux[q]; s.uy = w.uy[q]; s.uz = w.uz[q];
      const m = Math.hypot(s.tx, s.ty) || 1e-3;
      s.bx = s.ty / m; s.by = -s.tx / m;                                                    // across it, on the picture
      s.fx = s.by * s.tz; s.fy = -s.bx * s.tz; s.fz = m;                                    // toward us, square to it
      s.k = near(s.z / o.R) * lerp(0.3, 1, ease.outQuad(clamp(Math.min(k, L - k) / (o.R * 0.55), 0, 1))) * o.R / 74;
      return s;
    }
    function body(o, h, LEN) {
      for (let d = LEN; d >= 0; d -= 0.5) {
        const i = h - d;
        if (i < 0 || i > path.L - 1) continue;
        const s = pose(i, o, W), u = d / LEN, r = Math.max(0.6, GIRTH * s.k * girth(u)), sway = Math.sin(d * 0.1 - c * 8) * 4.2 * s.k * clamp((d - 6) / 36, 0, 1);
        const cx = s.x + s.bx * sway, cy = s.y - s.by * sway, z = s.z - d * 0.04;
        const bu = s.bx * s.ux + s.by * s.uy, fu = s.fx * s.ux + s.fy * s.uy + s.fz * s.uz, bl = s.bx * SUN[0] + s.by * SUN[1], fl = s.fx * SUN[0] + s.fy * SUN[1] + s.fz * SUN[2];
        for (let v = -1; v <= 1.001; v += 0.55 / r) {
          const w = Math.sqrt(Math.max(0, 1 - v * v)), up = v * bu + w * fu, li = v * bl + w * fl;
          let q;
          if (up < -0.3) q = (d % 3) < 1 ? SK[1] : li > 0.25 ? SK[3] : SK[2];                // the belly's plates
          else {
            const row = Math.floor((up + 0.3) * 3.2), scale = ((d + (row & 1) * 2) % 4) < 1.1;
            const lv = (li > 0.93 ? 4 : li > 0.34 ? 3 : li > -0.05 ? 2 : 1) - (scale ? 1 : 0);
            q = GR[lv];
          }
          cel.put(cx + s.bx * v * r, cy - s.by * v * r, z, q);
        }
        /* the crest */
        const t = (d % 6) / 6, hgt = u < 0.97 ? (0.6 + 2.6 * (1 - t)) * s.k * (0.5 + 0.5 * girth(u)) : 0;
        for (let k = 0; k <= hgt; k += 0.5) cel.put(cx + s.ux * (r + k), cy - s.uy * (r + k), z + s.uz * (r + k) - 0.3, k > hgt - 1 ? SK[3] : FL[3]);
      }
      tuft(o, h - LEN);
    }
    /** the end of its tail: a flame of hair */
    function tuft(o, i) {
      if (i < 0 || i > path.L - 1) return;
      const s = pose(i, o, W), sway = Math.sin(LONG * o.R * 0.1 - c * 8) * 4.2 * s.k, x = s.x + s.bx * sway, y = s.y - s.by * sway, a0 = Math.atan2(s.ty, -s.tx);
      for (let n = 0; n < 5; n++) {
        const a = a0 + (n - 2) * 0.36 + Math.sin(c * 8 + n * 0.5) * 0.2, l = (n === 2 ? 12 : n & 1 ? 9 : 6) * s.k;
        cel.limb(x, y, s.z - 6, x + Math.cos(a) * l, y + Math.sin(a) * l, s.z - 7, 1.5 * s.k, 0.3, n === 2 ? SK[3] : n & 1 ? FL[3] : SK[2]);
      }
    }
    function legs(o, h, LEN) {
      for (let n = 0; n < 4; n++) {
        const back = n > 1, side = n & 1 ? 1 : -1, d = LEN * (back ? 0.56 : 0.19), i = h - d;
        if (i < 0 || i > path.L - 1) continue;
        const s = pose(i, o, W), r = GIRTH * s.k, sx = s.ty * s.uz - s.tz * s.uy, sy = s.tz * s.ux - s.tx * s.uz, sz = s.tx * s.uy - s.ty * s.ux;
        const a = Math.sin(c * 9 + n * 1.7 + (back ? 1.4 : 0)), nearSide = sz * side > 0;
        const at = (t, u, w) => ({ x: s.x + (s.tx * t + s.ux * u + sx * w * side) * s.k, y: s.y - (s.ty * t + s.uy * u + sy * w * side) * s.k, z: s.z + (s.tz * t + s.uz * u + sz * w * side) * s.k + (nearSide ? 4 : -5) });
        const hip = at(0, -2, 2.5), knee = at(back ? -3 + a * 2 : 2 + a * 2, -6, 4), foot = at(back ? 1 + a * 3.5 : -1 + a * 4, -10, 4.5);
        cel.limb(hip.x, hip.y, hip.z, knee.x, knee.y, knee.z, r * 0.52, r * 0.36, nearSide ? GR[2] : GR[1]);
        cel.limb(knee.x, knee.y, knee.z, foot.x, foot.y, foot.z, r * 0.34, r * 0.24, nearSide ? GR[3] : GR[1]);
        for (const [t, u] of [[3.4, -0.6], [2.4, -2.6], [-1.6, -1.4]]) cel.limb(foot.x, foot.y, foot.z, foot.x + (s.tx * t + s.ux * u) * s.k, foot.y - (s.ty * t + s.uy * u) * s.k, foot.z, 0.5, 0.4, nearSide ? SK[3] : SK[1]);
      }
    }
    const WHISK = [[11, -6, 20, -13, 5, -13, -12, -21], [11, -3, 20, 3, 6, 9, -10, 17]];
    const HP = { x: 0, y: 0, z: 0, ang: 0, k: 0, f: 1 };
    function head(o, h) {
      const s = pose(h, o, W), a = Math.atan2(-s.ty, s.tx), st = Math.PI / 16;
      HP.x = s.x; HP.y = s.y; HP.z = s.z; HP.ang = Math.round(a / st) * st; HP.f = s.tx * s.uy - s.ty * s.ux < 0 ? -1 : 1;
      HP.k = s.k > 0.9 && s.k < 1.14 ? 1 : Math.round(s.k * 10) / 10;
      if (HP.k > 0.15) HEAD(s.x, s.y, s.z + 4, HP.ang, HP.k, HP.f < 0);
    }
    /** two long whiskers from the end of its nose, blown back; over everything, so they carry their own dark edge */
    function whiskers(g, o) {
      const ca = Math.cos(HP.ang), sa = Math.sin(HP.ang), k = HP.k;
      for (let pass = 0; pass < 2; pass++) for (let n = 0; n < 2; n++) for (let j = 0; j <= 44; j++) {
        const u = j / 44, v = 1 - u, w = Math.sin(u * 6 - c * 9 + n * 1.5) * 3.4 * u, B = WHISK[n];
        const X = (v * v * v * B[0] + 3 * v * v * u * B[2] + 3 * v * u * u * B[4] + u * u * u * B[6]) * k, Y = (v * v * v * B[1] + 3 * v * v * u * B[3] + 3 * v * u * u * B[5] + u * u * u * B[7] + w) * k * HP.f;
        const x = Math.round(HP.x + X * ca - Y * sa), y = Math.round(HP.y + X * sa + Y * ca);
        if (HP.z + 4 < cel.face(o, x, y)) continue;
        if (pass) g.p(x, y, u > 0.6 ? SK[2] : SK[3]); else g.p(x, y + 1, INK);
      }
    }
    /** the pearl it is after: a small light in a flame of its own */
    function pearl(g, o, i) {
      if (i < 0 || i > path.L - 1) return;
      const s = pose(i, o, Q), bob = Math.sin(c * 6) * 3 * s.k, x = Math.round(s.x + s.bx * bob), y = Math.round(s.y - s.by * bob), z = s.z + 5, r = Math.max(1, Math.round(2.4 * s.k));
      if (z < cel.face(o, x, y)) return;
      g.soft(x, y, r * 3 + 1, r * 3 + 1, FL[2], 1, 0.4); g.soft(x, y, r * 2 + 1, r * 2 + 1, FL[4], 0.9, 0.55);
      for (let n = 0; n < 3; n++) { const w = Math.sin(c * 11 + n * 2) * 1.5; for (let q = 0; q < 4 + n; q++) g.p(Math.round(x - s.tx * (r + q) + s.bx * (w * q / 4 + n - 1)), Math.round(y + s.ty * (r + q) - s.by * (w * q / 4 + n - 1)), q > 2 ? FL[2] : FL[3]); }
      g.ell(x, y, r + 1, r + 1, INK); g.ell(x, y, r, r, SK[2]); g.ell(x, y, r - 1, r - 1, SK[3]); g.p(x, y, WHITE); g.p(x + 1, y - 1, WHITE); g.p(x, y - 1, WHITE);
    }
    /** what it leaves in the air */
    function trail(g, o, h) {
      for (let i = 10; i < path.L - 10; i += 14) {
        const u = (c - path.T[i] - 0.15) / 0.9;
        if (u <= 0 || u >= 1 || i > h) continue;
        const s = pose(i, o, Q), x = s.x + s.bx * (hash(i, 1, 9) - 0.5) * 26, y = s.y - s.by * (hash(i, 1, 9) - 0.5) * 26 + u * 5;
        if (s.z > cel.face(o, x, y)) twinkle(g, x, y, u, SK[3], SK[2]);
      }
    }
    return {
      start() { c = -1; wait = 0; path = null; seen = presses; V6.sound.play('pin.dragon'); },
      stop() { c = -1; path = null; },
      draw(g, t, dt, o) {
        const LEN = LONG * o.R;
        if (o.still) { if (seen !== presses) return false; c = 3.72; }
        if (c < 0) { wait += dt; if (o.z < 0.25 || wait < READY) { if (o.z > 0.1) spark(g, o.x, o.y, wait % 0.5, 9); return true; } c = 0; }
        else c += o.still ? 0 : dt;
        if (!fits(path, o)) path = way(o, route(o), SECS);
        const h = path.at(c - LEAD), i = path.at(c), over = h - LEN - path.L;
        if (over > 0) { end += dt; if (o.z < 0 || end > 0.6) return false; spark(g, o.x, o.y, end / 0.6, 22 * o.R / 74); return true; }
        end = 0;
        if (!o.still) trail(g, o, h);
        cel.open(g);
        body(o, h, LEN); legs(o, h, LEN); if (h < path.L) head(o, h);
        cel.close(g, o, { shade: true, line: GR[0] });
        if (h < path.L) whiskers(g, o);
        pearl(g, o, i + 14 * near(1) * Math.min(1, c / 0.4));
        return true;
      }
    };
  });

  /* ---------------------------------------------------------------- Ontario
     A goose is a small body in the round: a brown boat, a dark neck with the
     white strap under the chin, a white rump, and two wings in two halves, the
     outer one always a little late. */
  const LEAF = turning([
    '....R....',
    '...rRr...',
    '.R.RLR.R.',
    '.RRRLRRR.',
    'RRLRLRLRR',
    '.RRLLLRR.',
    '..RRLRR..',
    '.rrrLrrr.',
    '....y....',
    '....y....'], { R: P.groton[3], r: P.groton[2], L: P.groton[4], y: P.skin[1] }, 4, 5);

  V6.space.creature('ontario', () => {
    const SECS = 4.3, NUM = 7, W = {}, G = {};
    const SLOT = [[0, 0], [1, 1], [-1, 1], [2, 2], [-2, 2], [3, 3], [-3, 3]];       // side, row: the V
    let c = -1, wait = 0, path = null, seen = 0;
    const route = o => {
      const p = [(o.x - o.ex) / o.R, (o.ey - o.y) / o.R, Math.max(0.2, o.z)];
      const low = clamp((o.bot - o.ey) / o.R - 0.9, 1.1, 1.7);                             // how far under the globe there is room
      if (o.tall) return [[...p, 0.8, 1], [p[0] - 0.2, p[1] + 0.3, 1.2, 1, 1], [-0.3, 0.86, 1.2, 1, 1], [-0.46, 0.4, 1.2, 1, 1], [-0.42, -0.5, 1.25, 1, 1], [-0.2, 0.35 - low, 1.3, 1, 1], [0.2, -low, 1.3, 1, 1], [0.5, 0.6 - low, 1.25, 1, 1], [0.44, -0.1, 1.2, 1, 1], [p[0] + 0.12, p[1] + 0.1, 1.05, 1, 1], [...p, 0.8, 1]];
      return [[...p, 0.8, 1], [p[0] - 0.3, p[1] + 0.16, 1.15, 1, 1], [-1.05, 0.42, 1.2, 1, 1], [-1.6, 0.05, 1.35, 1, 1], [-1.35, -0.42, 1.55, 1, 1], [-0.6, -0.42, 1.65, 1, 1], [0.4, -0.2, 1.6, 1, 1], [1.25, -0.02, 1.35, 1, 1], [1.72, 0.34, 1.1, 1, 1], [1.4, 0.68, 1, 1, 1], [0.8, 0.6, 1, 1, 1], [p[0] + 0.2, p[1] + 0.1, 1.05, 1, 1], [...p, 0.8, 1]];
    };
    /** where a bird at i on the way is, and how it is turned: seen from above, leaning into the curves */
    function pose(i, o, s) {
      const w = path, L = w.L - 1, k = clamp(i, 0, L), q = Math.floor(k), f = k - q, n = Math.min(L, q + 1), m = Math.round(o.R * 0.16), a = Math.max(0, q - m), b = Math.min(L, q + m), e = Math.max(Math.exp(-k / (o.R * 0.3)), Math.exp(-(L - k) / (o.R * 0.3)));
      s.x = o.ex + lerp(w.X[q], w.X[n], f) + (o.x - w.sx) * e; s.y = o.ey - lerp(w.Y[q], w.Y[n], f) + (o.y - w.sy) * e; s.z = lerp(w.Z[q], w.Z[n], f);
      const x0 = w.X[q] - w.X[a], y0 = w.Y[q] - w.Y[a], x1 = w.X[b] - w.X[q], y1 = w.Y[b] - w.Y[q], l0 = Math.hypot(x0, y0) || 1, l1 = Math.hypot(x1, y1) || 1;
      let x = w.X[b] - w.X[a], y = w.Y[b] - w.Y[a]; const l = Math.hypot(x, y) || 1; x /= l; y /= l;
      let ux = clamp((x1 / l1 - x0 / l0) * 1.1, -0.7, 0.7), uy = 0.34 + clamp((y1 / l1 - y0 / l0) * 1.1, -0.7, 0.7), uz = 1; const d = ux * x + uy * y;
      ux -= d * x; uy -= d * y; const h = Math.hypot(ux, uy, uz);
      s.tx = x; s.ty = y; s.tz = 0; s.ux = ux / h; s.uy = uy / h; s.uz = uz / h;
      s.sx = s.ty * s.uz; s.sy = -s.tx * s.uz; s.sz = s.tx * s.uy - s.ty * s.ux;
      s.open = ease.inOutSine(clamp(Math.min(k, L - k) / (o.R * 0.6), 0, 1));                    // out of the pin in single file
      s.k = near(s.z / o.R) * lerp(0.25, 1, s.open) * o.R / 74 * 0.72;
      return s;
    }
    function goose(o, n, side, row, i, lead, beat) {
      if (i < 0 || i > path.L - 1) return;
      const s = pose(i, o, W), k = s.k, step = near(s.z / o.R) * o.R / 74, bob = Math.sin(c * 2.6 + n * 1.3);
      /* in file near the pin, in the leader's V away from it */
      const V = pose(lead, o, G), q = Math.min(s.open, V.open), a = side * (o.tall ? 9.8 : 12.5) * step, r = -row * 11 * step;
      const X = lerp(s.x, V.x + V.sx * a + V.tx * r, q) + bob, Y = lerp(s.y, V.y - V.sy * a - V.ty * r, q) + Math.cos(c * 2.2 + n), Z = lerp(s.z, V.z, q) + n * 0.7;
      const dot = (t, u, w, C) => cel.put(X + (s.tx * t + s.ux * u + s.sx * w) * k, Y - (s.ty * t + s.uy * u + s.sy * w) * k, Z + (s.uz * u + s.sz * w) * k, C);
      const st = 0.6 / Math.max(0.35, k);
      /* wings: in two halves, the outer one late */
      const f1 = Math.sin(beat) * 0.75 + 0.1, f2 = f1 + Math.sin(beat - 1) * 0.6, c1 = Math.cos(f1), s1 = Math.sin(f1), c2 = Math.cos(f2), s2 = Math.sin(f2);
      for (const e of [1, -1]) for (let v = 0; v <= 1; v += st / 16) {
        const v1 = Math.min(v, 0.45) * 16, v2 = Math.max(0, v - 0.45) * 16, w = 1.6 + v1 * c1 + v2 * c2, u = 0.6 + v1 * s1 + v2 * s2, fore = 3.4 + Math.min(v, 0.45) * 3 - v2 * 0.5, ch = v < 0.5 ? 6.4 : lerp(6.4, 2, (v - 0.5) * 2);
        const over = s.uz * (v < 0.45 ? c1 : c2) - s.sz * e * (v < 0.45 ? s1 : s2) > 0;             // its upper face, or the pale one under it
        for (let t = 0; t <= ch; t += st) dot(fore - t, u, e * w, over ? (v > 0.66 ? (t < 1.2 ? WD[2] : PL[1]) : t < 1.5 ? WD[4] : t < 4.4 ? WD[3] : PL[2]) : v > 0.66 ? PL[2] : PL[5]);
      }
      /* the body over them */
      for (let t = -9; t <= 17; t += st) {
        const neck = t > 4, r2 = neck ? (t > 12.6 ? (t > 15.4 ? 0.7 : 1.9) : 1.3) : t < -6 ? 1.9 : 3 * Math.sqrt(Math.max(0.1, 1 - Math.pow((t + 1) / 7.4, 2)));
        for (let w = -r2; w <= r2 + 0.01; w += Math.min(st, r2)) {
          const x = w / r2, li = x * (s.sx * SUN[0] + s.sy * SUN[1]);
          dot(t, neck ? 2 : 1.6, w, t > 15.4 ? PL[0] : neck ? (t > 12.4 && t < 14.6 && Math.abs(x) > 0.55 ? WHITE : li > 0.2 ? PL[3] : PL[2]) : t < -6.8 ? PL[1] : t < -4.8 ? WHITE : t > 2.4 ? PL[6] : Math.abs(x) > 0.75 ? WD[4] : (t + 9) % 2.4 < 0.8 ? WD[2] : li > 0.1 ? WD[4] : WD[3]);
        }
      }
    }
    function leaves(o) {
      for (let n = 0; n < 2; n++) {
        const u = (c - 1.4 - n * 0.7) / 2.8;
        if (u <= 0 || u >= 1) continue;
        const k = o.R / 74, x = o.ex + (n ? 0.3 : -0.55) * o.R + Math.sin(u * 7 + n * 2) * 13 * k + u * 10, y = o.ey + (n ? 0.2 : 0.4) * o.R + u * o.R * 0.9;
        LEAF(x, y, 1.75 * o.R, Math.sin(u * 7 + n * 2 + 1.2) * 0.9 + u * 3, k * Math.min(1, u * 8, (1 - u) * 5), false, Math.cos(u * 15 + n));
      }
    }
    return {
      start() { c = -1; wait = 0; path = null; seen = presses; V6.sound.play('pin.geese'); },
      stop() { c = -1; path = null; },
      draw(g, t, dt, o) {
        if (o.still) { if (seen !== presses) return false; c = o.tall ? 3.05 : 2.66; }
        else if (c < 0) { wait += dt; if (o.z < 0.25 || wait < READY) { if (o.z > 0.1) spark(g, o.x, o.y, wait % 0.5, 9); return true; } c = 0; }
        else c += dt;
        if (!fits(path, o)) path = way(o, route(o), SECS);
        const h = path.at(c), gap = 11 * o.R / 74, swap = o.still ? 1 : ease.inOutSine(clamp((c - 1.9) / 1.1, 0, 1));
        if (h - gap * 3 > path.L + 14) return false;
        cel.open(g);
        leaves(o);
        for (let n = 0; n < NUM; n++) {
          /* the lead bird drops to the end of its arm, and the arm moves up one */
          const from = SLOT[n], to = n === 0 ? SLOT[5] : n === 1 ? SLOT[0] : n === 3 ? SLOT[1] : n === 5 ? SLOT[3] : from;
          const out = n === 0 ? Math.sin(swap * Math.PI) * 1.4 : 0, side = lerp(from[0], to[0], swap) + out, row = lerp(from[1], to[1], swap);
          const late = n === 6 ? 3.4 * (1 - ease.inOutSine(clamp((c - 0.9) / 1.4, 0, 1))) : 0;     // one is always late, and flaps harder
          goose(o, n, side, row + late, h - (row + late) * gap, h, c * (late > 0.1 ? 19 : 12) + n * 1.9);
        }
        cel.close(g, o, { shade: true, line: PL[0], step: 3 });
        return true;
      }
    };
  });

  /* ---------------------------------------------------------------- Florida
     The alligator is cut from curves: an upper and a lower outline for each
     part, filled by a small function of the place in it. Its px are those of a
     globe 74 px in radius; x runs to its nose, y up, (0, 0) is the hinge of its
     jaws, on the water. */
  function curve(pts) {
    const x0 = pts[0][0], n = Math.round((pts[pts.length - 1][0] - x0) * 2) + 1, T = new Float32Array(n);
    for (let i = 0, j = 0; i < n; i++) {
      const x = x0 + i / 2;
      while (j < pts.length - 2 && x > pts[j + 1][0]) j++;
      T[i] = lerp(pts[j][1], pts[j + 1][1], ease.inOutSine(clamp((x - pts[j][0]) / (pts[j + 1][0] - pts[j][0]), 0, 1)));
    }
    return x => { const i = Math.round((x - x0) * 2); return i < 0 || i >= n ? -99 : T[i]; };
  }
  const FLAMINGO = (function () {
    const pal = { F: P.flame[3], H: P.flame[4], f: P.flame[2], d: P.flame[1], w: P.white, K: P.deep, r: P.flame[2] }, o = { outline: P.deep, ax: 8, ay: 24 };
    const top = ['..FFF..........', '.FFKFF.........', 'wwFFFF.........', 'KK..FF.........', 'K...FF.........', '....FF.........', '...FFf.........', '...FF..........', '..FFf...HHH....', '..FF..HHHHFF...', '..FFFHHHFFFFF..', '...FFFFFFfffFf.', '....FFFFffdffff', '.....FFffddff.f'];
    const duck = ['...............', '...............', '...............', '...............', '...............', '...............', '...............', '...............', '..FFF...HHH....', '.FFKFF.HHHFFF..', 'wwFFFFHHHFFFFF.', 'KK..FFFFFfffFff', 'K....FFFffdffff', '.....FFffddff.f'];
    const wild = ['..FFF..........', '.FKKFF.........', 'wwFFFF.......H.', 'KK..FF......HH.', 'K...FF.....HHF.', '....FF....HHFF.', '...FFf...HHFFd.', '...FF...HHFFdd.', '..FFf..HHFFfdK.', '..FF..HHFFfdK..', '..FFFHHFFFfFF..', '...FFFFFFfffFf.', '....FFFFffdffff', '.....FFffddff.f'];
    const one = ['.......rrr.....', '.......r..r....', '.......rrr.....', '.......r.......', '.......r.......', '.......r.......', '.......r.......', '.......r.......', '......rr.......'];
    const s1 = ['.......rr......', '......r..r.....', '.....r....r....', '.....r....r....', '.....r.....r...', '....r......r...', '....r.......r..', '....r.......r..', '...rr......rr..'];
    const s2 = ['.......rr......', '.......rr......', '.......rr......', '.......r.r.....', '......r..r.....', '......r..r.....', '......r..rr....', '......r........', '.....rr........'];
    const S = (a, b) => V6.sprite(a.concat(b), pal, o);
    return { stand: S(top, one), duck: S(duck, one), run: [S(wild, s1), S(wild, s2)] };
  })();

  V6.space.creature('florida', () => {
    const END = 5.1, SNAP = 2.62, CATCH = [31, 9];                         // when the jaws shut, and where the puck is by then
    const jawTop = curve([[-14, 6], [-8, 11], [2, 12], [14, 10], [22, 8.2], [36, 7], [41, 8.6], [45, 7], [48, 2]]), jawLip = curve([[-14, -4], [-2, 0.5], [8, -1.6], [18, 0.6], [30, -1.4], [40, 0], [48, 1.5]]);
    const chinTop = curve([[-10, 0], [0, 0.6], [10, -1], [22, 0.4], [34, -1], [45, 0]]), chinLow = curve([[-10, -9], [4, -9], [24, -7], [38, -5], [45, -1.5]]);
    const backTop = curve([[-86, -1], [-70, 2], [-52, 8], [-34, 13], [-18, 13], [-6, 10], [0, 8]]);
    let c = -1, wait = 0, seen = 0, away = 0;                               // away: 0..1, it goes under when the globe is turned from under it
    /** one part: turned by a about (hx, hy), nothing under the water line wy */
    function part(hx, hy, a, k, z, x0, x1, y0, y1, wy, fill) {
      const ca = Math.cos(a), sa = Math.sin(a), rx = Math.ceil(Math.max(Math.abs(x0), Math.abs(x1)) * k + 4), up = Math.ceil((Math.abs(x1 * sa) + y1 + 4) * k);
      for (let y = Math.floor(hy - up); y <= Math.min(wy, Math.ceil(hy - y0 * k + 2)); y++) for (let x = Math.floor(hx - rx); x <= hx + rx; x++) {
        const dx = (x - hx) / k, dy = (hy - y) / k, u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
        if (u < x0 || u > x1 || v < y0 || v > y1) continue;
        const q = fill(u, v);
        if (q) cel.put(x, y, z, q);
      }
    }
    /** the knobs of its hide, in staggered rows, some left out */
    const knob = (u, v, s, w) => { const r = Math.floor(v / 3), x = u + (r & 1) * w / 2, n = Math.floor(x / w), a = x - n * w - w / 2, b = v - r * 3 - 1.5; return a * a / (w * w * 0.09) + b * b < 1 && hash(n, r, s) > 0.3; };
    /** a row of teeth: how far one reaches at u, 0..1 */
    const tooth = (u, step, off) => { const q = (((u + off) % step) + step) % step; return Math.max(0, 1 - Math.abs(q - step / 2) / 1.7); };
    const upper = (u, v) => {
      const t = jawTop(u), l = jawLip(u);
      if (v > t) return 0;
      if (v < l) return u > 5 && u < 46 && l - v < tooth(u, 5.4, 1) * 3.6 ? WHITE : 0;
      if (u > 41 && u < 43.5 && v > t - 2.2 && v < t - 0.6) return INK;                   // a nostril
      if (v < l + 1.5 && u > -3) return GN[3];
      const q = (t - v) / (t - l);
      return q < 0.16 ? GN[2] : q < 0.62 ? (knob(u, v, 3, 5) ? GN[2] : GN[1]) : knob(u, v, 4, 5) ? GN[1] : GN[0];
    };
    const lower = (u, v) => {
      const t = chinTop(u), l = chinLow(u);
      if (v < l) return 0;
      if (v > t) return u > 9 && u < 45 && v - t < tooth(u, 5.4, 3.7) * 3 ? WHITE : 0;
      return v > t - 1.4 ? GN[2] : v < l + 2.6 ? SK[2] : (t - v) / (t - l) > 0.55 ? SK[3] : GN[1];
    };
    const trunk = wag => (u, v) => {
      const sway = u < -50 ? Math.sin(wag + u * 0.07) * (-50 - u) * 0.12 + (-50 - u) * 0.3 : 0, t = backTop(u) + sway;
      const scute = u < -10 ? Math.max(0, 1 - Math.abs((((u % 6) + 6) % 6) - 2) / 2.4) * lerp(3.4, 2, clamp((-u - 10) / 70, 0, 1)) : 0;
      if (v > t + scute || (u < -44 && v < t - lerp(13, 1.5, Math.pow(clamp((-u - 44) / 42, 0, 1), 0.6)))) return 0;
      if (v > t) return GN[2];
      const d = t - v;
      return d < 1.2 ? GN[2] : d < 6.4 + Math.sin(u * 0.5) ? (knob(u, v, 7, 6) ? GN[2] : GN[1]) : knob(u, v, 8, 6) ? GN[1] : GN[0];
    };
    /** an eye on its hill. shut: 0..1; look: where the slit is, or 'us' */
    function eye(hx, hy, a, k, z, wy, ex, ey, shut, look) {
      part(hx, hy, a, k, z, ex - 6, ex + 6, ey - 5, ey + 6, wy, (u, v) => {
        const x = u - ex, y = v - ey, d = Math.hypot(x, y * 1.05);
        if (d > 5.2) return y < 0 && Math.abs(x) < 5.4 - y * 0.1 ? GN[1] : 0;
        if (d > 3.7 || y > 3.6 - shut * 5.4) return y > 1.4 || x < -3 ? GN[2] : GN[1];
        if (shut > 0.9) return GN[0];
        const px = look === 'us' ? 0.4 : look * 2, w = look === 'us' ? 1.35 : 0.8;
        if (Math.abs(x - px) < w && Math.abs(y) < 2.7) return INK;
        return x < px && y > 0.8 ? WHITE : SK[2];
      });
    }
    /** the water it comes out of: k 0..1 how far it has opened */
    function pool(g, o, x, y, k, s) {
      const rx = 64 * k * s, ry = 15 * k * s;
      if (rx < 1) return;
      for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -Math.ceil(rx); i <= rx; i++) {
        const X = Math.round(x) + i, Y = Math.round(y) + j, d = Math.sqrt((i * i) / (rx * rx) + (j * j) / (ry * ry));
        if (d > 1 || cel.face(o, X, Y) < 0) continue;
        const w = Math.sin(d * 15 - c * 7) * 0.5 + 0.5, b = bay(X, Y);
        g.p(X, Y, d > 0.94 ? (w > 0.35 ? RK[3] : RK[2]) : w > 0.86 ? (b < 0.7 ? RK[2] : RK[1]) : w * 0.55 + 0.1 > b ? RK[1] : RK[0]);
      }
    }
    /** a ring running out over the sea */
    function ring(g, o, x, y, u, r) {
      const n = Math.ceil(r * 7);
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU, X = Math.round(x + Math.cos(a) * r), Y = Math.round(y + Math.sin(a) * r * 0.24);
        if (cel.face(o, X, Y) > 0 && bay(X, Y) < 1.1 - u) g.p(X, Y, u < 0.5 ? RK[3] : RK[2]);
      }
    }
    function splash(g, x, y, u, s, n, seed) {
      for (let i = 0; i < n; i++) {
        const a = (hash(i, 1, seed) - 0.5) * 2, v = 0.6 + hash(i, 2, seed), X = Math.round(x + a * 34 * s * u + a * 14 * s), Y = Math.round(y - (v * 34 * u - 44 * u * u) * s);
        if (Y > y + 2) continue;
        g.p(X, Y, i % 3 ? RK[3] : WHITE); if (i % 4 === 0 && u < 0.5) { g.p(X, Y + 1, RK[2]); g.p(X + 1, Y, RK[3]); }
      }
    }
    function puck(g, x, y, a, s) {
      const rx = Math.max(3, Math.round(5 * s)), h = 2, ca = Math.abs(Math.cos(a)), ry = Math.max(1, Math.round(2.4 * ca * s));
      x = Math.round(x); y = Math.round(y);
      g.ell(x, y + h, rx + 1, ry + 1, INK); g.ell(x, y, rx + 1, ry + 1, INK);
      g.ell(x, y + h, rx, ry, SL[1]); g.r(x - rx, y, rx * 2 + 1, h, SL[1]);
      g.ell(x, y, rx, ry, SL[3]); g.hl(x - rx + 2, y - ry, rx, SL[5]);
    }
    return {
      start() { c = -1; wait = away = 0; seen = presses; V6.sound.play('pin.gator'); },
      stop() { c = -1; },
      draw(g, t, dt, o) {
        if (o.still) { if (seen !== presses) return false; c = 3.3; }
        else if (c < 0) { wait += dt; if (o.z < 0.7 || wait < READY - 0.1) { if (o.z > 0.1) for (let n = 0; n < 2; n++) { const u = (wait * 1.6 + n * 0.5) % 1; ring(g, o, o.x, o.y + 2, u, 2 + u * 14); } return true; } c = 0; }
        else c += dt;
        away = V6.approach(away, o.z < 0.7 && !o.still ? 1.05 : 0, 6, dt);
        if (c > END || away > 1) return false;
        const E = ease.inOutSine, span = (a, b) => E(clamp((c - a) / (b - a), 0, 1)), s = o.R / 74;
        const open = span(0, 0.7) * (1 - span(END - 0.55, END)) * (1 - away), x = o.x - 2 * s, y = o.y + 6 * s, wy = Math.round(y + 2 * s);
        for (let n = 0; n < 7; n++) { const u = (c - (n < 3 ? n * 0.22 : n === 3 ? SNAP : n === 4 ? SNAP + 0.16 : 4.15 + (n - 5) * 0.2)) / 1.1; if (u > 0 && u < 1) ring(g, o, x, y, u, (14 + u * 82) * s); }
        pool(g, o, x, y, open, s);
        /* up a little, eyes first; then out; at the end down again */
        const peek = span(0.35, 0.85), out = span(1.35, 1.95), sink = span(3.95, 4.55), hit = c > SNAP ? Math.max(0, 1 - (c - SNAP) / 0.4) : 0;
        const gape = c < SNAP ? span(1.95, 2.4) : 0.06 * clamp((SNAP + 0.07 - c) / 0.07, 0, 1) + (c < 3.95 ? 0.08 : 0), up = gape * 0.68 + out * 0.05 * (1 - sink), down = -gape * 0.16;
        const rise = -26 + peek * 17 + out * 13.5 + gape * 4 - sink * 31 - away * 44, shake = Math.round(Math.sin((c - SNAP) * 50) * 2.4 * hit);
        const hx = x + (2 + out * 6 - sink * 4) * s + shake, hy = y - rise * s;
        const look = c > 3.1 && c < 4.3 ? 'us' : c < 1.35 ? Math.sin(c * 5) : 0.9, blink = c > 3.42 && c < 3.56 || c > 3.7 && c < 3.8 || c > 1.0 && c < 1.12, shut = blink ? 1 : c > SNAP - 0.05 && c < SNAP + 0.22 ? 0.75 : c > 3.1 ? 0.3 : 0.12;
        const z = o.R * 2;
        /* the flamingo was here first */
        const ran = span(0.75, 1.35), fx = x + lerp(26, 62, ran) * s, fy = y - (2 + 2 * ran) * s, moving = c > 0.75 && c < 1.35, gone = Math.max(away, span(END - 0.5, END - 0.2));
        const bird = moving ? FLAMINGO.run[Math.floor(c * 12) & 1] : c > 2.28 && c < 3 ? FLAMINGO.duck : FLAMINGO.stand, pop = span(0.15, 0.4);
        if (pop > 0 && gone < 1) { const n = Math.round(bird.H * (1 - pop + gone)); g.blit(bird, fx - bird.ax, fy - bird.ay + n, { sh: bird.H - n }); g.hl(fx - 3, fy + 1, 6, RK[3]); }
        cel.open(g);
        if (rise > -25) {
          part(hx, hy, 0, s, z - 12, -86, 0, -14, 34, wy, trunk(c * 3));
          eye(hx, hy, up, s, z - 5, wy, 13, 13.5, shut, look);
          if (gape > 0.02) part(hx, hy, (up + down) / 2, s, z - 8, -4, 20, -12, 12, wy, (u, v) => (Math.abs(v) < 2 + u * Math.tan((up - down) / 2) && u < 12 + 4 * Math.cos(v * 0.4) ? (u < 6 ? DARK : FL[0]) : 0));   // its throat
          if (gape > 0.02) part(hx, hy, down, s, z - 5, 2, 34, -2, 7, wy, (u, v) => { const h = 3.4 * Math.sqrt(Math.max(0, 1 - Math.pow((u - 17) / 16, 2))) + 0.6; return v > h ? 0 : v > h - 1.3 ? FL[4] : FL[3]; });
          part(hx, hy, down, s, z - 4, -10, 46, -10, 5, wy, lower);
          part(hx, hy, up, s, z, -14, 48, -6, 14, wy, upper);
          eye(hx, hy, up, s, z + 5, wy, 5, 13, shut, look);
        }
        if (rise > -6) {                                                                     // a hand on the edge of the pool, while its shoulder is out
          const q = E(clamp((rise + 6) / 8, 0, 1)), ex = hx + (-27 + 2 * q) * s, ey = hy - (6 - 5 * q) * s, bx = hx + (-24 + 9 * q) * s, by = wy + (-4 + 7 * q) * s;
          cel.limb(hx - 19 * s, hy - 6 * s, z + 6, ex, ey, z + 6, 3.6 * s, 3 * s, GN[1]); cel.limb(ex, ey, z + 6.5, bx, by, z + 6.5, 2.7 * s, 2 * s, GN[1]);
          cel.limb(ex - 1 * s, ey - 2 * s, z + 7, bx - 1 * s, by - 2 * s, z + 7, 0.6, 0.5, GN[2]);
          for (const [u, v] of [[7.5, -0.4], [6.5, 1.8], [3.6, 3.2]]) { cel.limb(bx, by, z + 7, bx + u * s, by + v * s, z + 7, 1.6 * s, 0.9, GN[2]); cel.put(bx + (u + 1.4) * s, by + (v + 0.4) * s, z + 8, WHITE); }
        }
        cel.close(g, o, { line: INK });
        /* the water round what stands in it */
        if (rise > -25) for (let i = -76; i < 50; i++) { const X = Math.round(x + i * s), Y = wy + 1; if (cel.at(X, wy) && (i + Math.floor(c * 6)) % 5) { g.p(X, Y, RK[3]); if (i & 1) g.p(X, Y + 1, RK[2]); } }
        /* the puck: in from the right, over the flamingo */
        const pu = clamp((c - 1.75) / (SNAP - 1.75), 0, 1), mx = hx + (CATCH[0] * Math.cos(up * 0.3) + 6) * s, my = hy - CATCH[1] * s;
        if (c > 1.75 && pu < 1) puck(g, lerp(o.ex + o.R * 2.1, mx, pu), lerp(o.ey - o.R * 0.5, my, pu) - Math.sin(pu * Math.PI) * o.R * 0.5, c * 13, s);
        else if (c >= SNAP && sink < 0.55 && away < 0.2) { const q = Math.round(4 * s); g.ell(hx + 48 * s, hy - 1 * s, q + 1, 3, INK); g.ell(hx + 48 * s, hy - 1 * s, q, 2, SL[2]); g.hl(Math.round(hx + 47 * s), Math.round(hy - 1 * s) - 2, q, SL[5]); }
        else if (sink >= 0.55 && c < END - 0.1 && away < 0.2) puck(g, hx + 42 * s, wy - Math.abs(Math.sin((c - 4.3) * 5)) * 5 * s, 0, s);
        if (c > SNAP && c < SNAP + 0.7) splash(g, hx + 30 * s, wy, (c - SNAP) / 0.7, s, 26, 5);
        if (c > 1.4 && c < 2) splash(g, hx, wy, (c - 1.4) / 0.6, s, 18, 9);
        if (c > 3.5 && c < 3.95) twinkle(g, hx + 26 * s, hy - 1 * s, (c - 3.5) / 0.45, WHITE, CREAM);
        return true;
      }
    };
  });
})();
