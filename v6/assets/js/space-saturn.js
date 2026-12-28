'use strict';
/* v6 · space-saturn.js: in the rings of Saturn. He stands, on his skates, on a
   slab of ice in the sheet of ice that goes round the planet: house-size
   pieces near him, then gravel, then lines of light that bend away round the
   globe, which stands over the horizon with its shadow across them.

     ice       the slabs to his right and left (a second spot, 'ice2', with
               the same words): he skates to the edge, crouches, floats over in
               a long arc and slides to the middle; the slab dips, turns and
               chips. There is always a next one: they are made from their
               number, without end. ArrowLeft, ArrowRight, or a click on one
     his slab  a click skates him there; the lines he cuts stay in the ice and
               turn with it. ArrowUp: a jump, and there is hardly anything to
               bring him down
     me        a spin. Nothing stops it but his other foot (or 9 s, or a click);
               the slab turns the other way the while, as it must
     rings     plucked like a string: a wave runs out along the lines
     ship      hovers beside the sheet, always in the picture; Escape, too, takes
               him over to it before it leaves

   How it is drawn. The rings are the real ones seen from a point just over the
   sheet, D planet radii from its centre: every pixel under the horizon is a
   place on that plane, so the lines, the gaps and the shadow fall by
   themselves (bakeSheet). What drifts over it is rows of grain, each at its
   own speed, then chunks: solids of flat faces, turned in space and kept as
   sprites. The slabs are drawn face by face each frame, as they turn.
   x of him and of the slabs is the world's; st.cam is the frame's left edge. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.place || !V6.leo) return;
  const N = V6.space, A = N.art, { ramp, norm, noise, TAU } = A;
  const { col, clamp, lerp, hash, rng, bay, approach, ease } = V6;
  const P = V6.PAL, SL = P.slate, PL = P.plum, SK = P.skin, RED = P.groton, WD = P.wood, LN = P.ladder.night, LD = P.ladder.dusk, TP = P.topic, INK = P.ink;

  /* ------------------------------------------------------------ the planet */
  const D = 2.1, FOV = 1 / Math.sqrt(D * D - 1);          // how far off its centre is, in its radii; its size at a focal length of 1
  const LIGHT = norm([-0.82, 0.5, 0.26]);                  // on the globe: x right, y up, z to us
  const SUN = norm([-0.84, 0.36, 0.56]);                    // on the sheet: x right, y up, z away from us: the shadow comes our way
  const UP = 0.11;                                         // our height over the sheet, in its radii
  /** how bright the sheet is, 0..1, r planet radii out: C, B, the Cassini gap, A with its thin one, F */
  const RINGS = (function () {
    const a = new Float32Array(600);
    for (let i = 0; i < 600; i++) {
      const r = 1.2 + i / 500, fine = hash(i >> 2, 3, 21) * 0.5 + hash(Math.floor(i / 11), 4, 21) * 0.5;
      a[i] = r < 1.24 ? 0 : r < 1.525 ? 0.2 + 0.22 * fine + (hash(i >> 2, 5, 21) > 0.86 ? 0.3 : 0) : r < 1.95 ? (r < 1.55 ? 0.8 : 0.3) + 0.66 * fine * fine + (hash(Math.floor(i / 7), 6, 21) > 0.7 ? 0.24 : 0) : r < 2.03 ? 0.05 + 0.1 * fine : r < 2.214 ? 0.46 + 0.26 * fine : r < 2.226 ? 0 : r < 2.27 ? 0.5 : r > 2.33 && r < 2.336 ? 0.4 : 0;
    }
    return a;
  })();
  const SHEET = ramp(PL[2], PL[3], PL[4], PL[5], PL[6], SL[9], P.white), DARK = ramp(LN[1], LN[3]);
  /* cream, rose and pale: night to noon */
  const TINT = [ramp(LN[1], INK, PL[2], SK[0], SK[1], SK[2], SK[3], P.white), ramp(LN[1], INK, PL[2], PL[3], LD[4], LD[5], LD[6], SK[3]), ramp(LN[1], INK, PL[2], WD[3], SK[0], SK[1], SK[2], SK[3])];
  /* the bands from the pole (0) to the equator (1): tint, brightness, up to */
  const BANDS = [[2, -0.5, 0.07], [1, -0.1, 0.15], [2, 0.1, 0.22], [0, 0, 0.3], [1, 0, 0.36], [0, 0.35, 0.47], [2, 0.1, 0.53], [0, 0.2, 0.6], [1, 0.1, 0.65], [0, 0.55, 0.79], [2, 0.2, 0.84], [1, 0.25, 0.89], [0, 0.7, 1.01]];
  const GLOBE = (function () {                              // the cloud tops unrolled: 512 round, 128 from pole to equator; tint * 64 + brightness
    const d = new Uint8Array(512 * 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 512; x++) {
      const wob = (noise(x / 32, y / 12, 16, 3) - 0.5) * 3.4 + (noise(x / 8, y / 5, 64, 4) - 0.5) * 1.6, u = clamp((y + wob) / 128, 0, 1);
      let k = 0; while (BANDS[k][2] < u) k++;
      const v = BANDS[k][1] + (noise(x / 64, y / 2.2, 8, 5) - 0.5) * 0.9 + (noise(x / 16, y / 1.3, 32, 6) - 0.5) * 0.5;
      d[y * 512 + x] = BANDS[k][0] * 64 + clamp(Math.round(22 + v * 14), 0, 63);
    }
    const spot = (cx, cy, rx, ry) => { for (let y = -ry * 2; y <= ry * 2; y++) for (let x = -rx * 2; x <= rx * 2; x++) { const q = Math.hypot(x / rx, y / ry), i = (cy + y) * 512 + ((cx + x + 512) % 512); if (q < 1) d[i] = 50 - Math.round(q * 8); else if (q < 1.5) d[i] = 2 * 64 + 14; } };
    spot(90, 54, 13, 3); spot(128, 57, 7, 2); spot(300, 86, 9, 3); spot(410, 40, 10, 3);
    for (let i = 0; i < 90; i++) for (let j = -2; j <= 2; j++) if (hash(i, j, 9) > i / 90) d[(55 + j) * 512 + ((136 + i) % 512)] = 44;      // a storm with a long tail
    return d;
  })();
  function bakeGlobe(R) {
    const X = [], Y = [], I = [], L = [];
    for (let y = -R; y <= R * 0.62; y++) for (let x = -R; x <= R; x++) {
      const q = 1 - (x * x + y * y) / (R + 0.3) / (R + 0.3);
      if (q < 0) continue;
      const nx = x / R, ny = -y / R, nz = Math.sqrt(q), l = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
      X.push(x); Y.push(y);
      I.push(Math.min(127, Math.floor((1 - Math.asin(clamp(Math.abs(ny), 0, 1)) / (Math.PI / 2)) * 128)) * 512 + (Math.round(Math.atan2(nx, nz) / TAU * 512) & 511));
      /* under the equator the rings stand between it and the Sun: their shadow, line by line */
      let v = l < 0.02 ? 0.75 + (1 - Math.abs(ny)) * 0.7 + nx * 0.5 : 1.5 + Math.pow(l, 0.62) * 4.7;
      if (ny < 0 && l > 0) { const k = -ny / LIGHT[1], ex = nx + LIGHT[0] * k, ez = nz + LIGHT[2] * k, i = Math.floor((Math.sqrt(ex * ex + ez * ez) - 1.2) * 500); v -= i >= 0 && i < 600 ? RINGS[i] * 3.4 : 0; }
      L.push(Math.round(clamp(v, 0, 7) * 32 + (nz < 0.3 && l > 0 ? 14 : 0)));
    }
    return { R, n: X.length, X: Int16Array.from(X), Y: Int16Array.from(Y), I: Int32Array.from(I), L: Uint8Array.from(L) };
  }
  function drawGlobe(g, T, cx, cy, turn, lit) {
    const W = g.W, H = g.H, b = g.buf;
    for (let i = 0; i < T.n; i++) {
      const x = cx + T.X[i], y = cy + T.Y[i];
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const at = T.I[i], v = GLOBE[(at & ~511) | ((at + turn) & 511)], s = T.L[i];
      const q = (s + ((v & 63) - 22) * (s > 70 ? 1 : 0.8) + bay(x, y) * 26) >> 5;
      b[y * W + x] = TINT[v >> 6][q < 0 ? 0 : q > 7 ? 7 : q];
    }
    for (let a = 0; a < 720; a++) {                         // the limb: a thin bright line on the Sun's side
      const c = Math.cos(a / 720 * Math.PI), s = Math.sin(a / 720 * Math.PI), l = c * LIGHT[0] + s * LIGHT[1], x = Math.round(cx + c * (T.R + 1)), y = Math.round(cy - s * (T.R + 1));
      if (lit) g.p(x, y, P.cream); else if (l > 0 && l + 0.35 > bay(x, y)) g.p(x, y, l > 0.45 ? P.white : LD[6]);
    }
  }

  /* ------------------------------------------------------------- the rings */
  /** the rings on the rows under the horizon: 0 nothing, else 1 + brightness (0..127); +128 where the planet's shadow lies */
  function bakeSheet(W, rows, cx, R) {
    const d = new Uint8Array(W * rows), f = R / FOV;
    for (let y = 0; y < rows; y++) for (let x = 0; x < W; x++) {
      const z = f * UP / (y + 0.6), X = (x - cx) * z / f, Z = z - D, r = Math.sqrt(X * X + Z * Z), i = Math.floor((r - 1.2) * 500);
      if (i < 0 || i >= 600 || !RINGS[i]) continue;
      if (Z > 0 && Math.hypot(x - cx, y) < R) continue;    // behind the globe
      /* is the globe between this place and the Sun? */
      const along = -(X * SUN[0] + Z * SUN[2]), px = X + along * SUN[0], py = along * SUN[1], pz = Z + along * SUN[2], off = Math.sqrt(px * px + py * py + pz * pz);
      const dark = along > 0 && off < 1 + (bay(x, y) - 0.5) * 0.06;
      d[y * W + x] = (dark ? 128 : 0) + 1 + Math.round(RINGS[i] * 126);
    }
    return d;
  }

  /* ----------------------------------------------------------------- chunks
     Solids: a hull round a few points, its faces flat, turned round an axis
     of its own in TURNS steps; each size and step is drawn once and kept. */
  const TURNS = 20;
  const ICE = [ramp(SL[2], SL[4], SL[5], SL[6], SL[7], SL[8], SL[9], P.white), ramp(PL[1], PL[2], PL[3], PL[4], PL[5], PL[6], SK[3], P.white), ramp(SL[0], SL[1], SL[1], SL[2], SL[2], SL[3], SL[4], SL[5])];
  const HULLS = (function () {
    const out = [];
    for (let s = 0; s < 7; s++) {
      const R = rng(500 + s), v = [], n = 9 + (s % 3) * 2, F = [];
      for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, q = Math.sqrt(1 - y * y), a = i * 2.4 + R() * 0.9, k = 0.78 + R() * 0.3; v.push([Math.cos(a) * q * k, y * k * (0.66 + 0.1 * (s % 4)), Math.sin(a) * q * k]); }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
        const a = v[i], b = v[j], c = v[k], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
        let m = norm([uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]), d = m[0] * a[0] + m[1] * a[1] + m[2] * a[2];
        if (d < 0) { m = [-m[0], -m[1], -m[2]]; d = -d; }
        if (v.every(p => p[0] * m[0] + p[1] * m[1] + p[2] * m[2] <= d + 1e-6)) F.push([i, j, k, m]);
      }
      out.push({ v, F, ax: norm([R() - 0.5, R() * 0.8 + 0.2, R() - 0.5]) });
    }
    return out;
  })();
  function spinPoint(p, k, c, s) {
    const d = (p[0] * k[0] + p[1] * k[1] + p[2] * k[2]) * (1 - c);
    return [p[0] * c + (k[1] * p[2] - k[2] * p[1]) * s + k[0] * d, p[1] * c + (k[2] * p[0] - k[0] * p[2]) * s + k[1] * d, p[2] * c + (k[0] * p[1] - k[1] * p[0]) * s + k[2] * d];
  }
  const KEPT = new Map(), LAMP = norm([-0.62, 0.66, 0.42]);
  /** chunk `shape`, r px from its middle, at a step of its turn; dress: 0 ice, 1 dusty, 2 in the shadow */
  function chunk(shape, r, step, dress) {
    const key = shape + r * 8 + step * 512 + dress * 16384;
    let s = KEPT.get(key);
    if (s) return s;
    const T = HULLS[shape], a = step / TURNS * TAU, c = Math.cos(a), q = Math.sin(a), w = r * 2 + 3, m = r + 1, C = ICE[dress];
    s = new V6.Surface(w, w);
    const pts = T.v.map(p => spinPoint(p, T.ax, c, q));
    for (const [i, j, k, n0] of T.F) {
      const n = spinPoint(n0, T.ax, c, q);
      if (n[2] <= 0) continue;
      const l = 0.32 + 0.68 * Math.max(-0.4, n[0] * LAMP[0] + n[1] * LAMP[1] + n[2] * LAMP[2]);
      fill(s, [[m + pts[i][0] * r, m - pts[i][1] * r], [m + pts[j][0] * r, m - pts[j][1] * r], [m + pts[k][0] * r, m - pts[k][1] * r]], (x, y) => C[clamp(Math.floor(l * 7.4 + bay(x, y) * 0.6), 0, 7)]);
    }
    if (r > 4) s = V6.outlined(s, dress === 2 ? LN[0] : INK);
    s.ax = s.W >> 1; s.ay = s.H >> 1;
    if (KEPT.size > 2600) KEPT.clear();
    KEPT.set(key, s);
    return s;
  }
  /** a convex shape, row by row, moved by (dx, dy); pts: [[x, y], ..]; paint: a packed colour, or (x, y) => one */
  function fill(g, pts, paint, dx, dy) {
    let y0 = 1e9, y1 = -1e9;
    dx = dx || 0; dy = dy || 0;
    for (const p of pts) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    const fn = typeof paint === 'function', n = pts.length;
    y0 = Math.max(0, Math.round(y0) + dy); y1 = Math.min(g.H - 1, Math.round(y1) + dy);
    for (let y = y0; y <= y1; y++) {
      let a = 1e9, b = -1e9;
      for (let i = 0; i < n; i++) {
        const p = pts[i], q = pts[i + 1 < n ? i + 1 : 0], v = y - dy;
        if (v < Math.round(Math.min(p[1], q[1])) || v > Math.round(Math.max(p[1], q[1]))) continue;
        const h = q[1] - p[1], x = Math.abs(h) < 0.01 ? p[0] : p[0] + (q[0] - p[0]) * clamp((v - p[1]) / h, 0, 1);
        if (x < a) a = x; if (x > b) b = x;
        if (Math.abs(h) < 0.01) { if (q[0] < a) a = q[0]; if (q[0] > b) b = q[0]; }
      }
      a = Math.max(0, Math.round(a) + dx); b = Math.min(g.W - 1, Math.round(b) + dx);
      if (b < a) continue;
      if (fn) for (let x = a; x <= b; x++) g.buf[y * g.W + x] = paint(x, y); else g.buf.fill(paint, y * g.W + a, y * g.W + b + 1);
    }
  }

  /* ------------------------------------------------------------- the grain
     Rows of small ice from the gravel to the near pieces: each row is one
     strip that wraps, slid along at its own speed. */
  const TW = 512, ROWS = 9;
  function bakeRow(k, far, near) {                         // k 0 (far) .. 1 (near); r: how big its pieces are
    const r = lerp(far, near, Math.pow(k, 1.5)), h = Math.ceil(r * 3 + 6 + k * 7), s = new V6.Surface(TW, h), R = rng(900 + Math.round(k * 100));
    const n = Math.round(TW * lerp(0.6, 0.2, Math.sqrt(k))), put = [];
    for (let i = 0; i < n; i++) put.push([R() * TW, r + 1 + R() * (h - 2 * r - 3), r * (0.35 + R() * R() * 0.9), R(), R()]);
    put.sort((a, b) => a[1] - b[1]);
    for (const [x, y, q, a, b] of put) {
      if (q < 1.5) {
        const C = ICE[a < 0.7 ? 0 : 1], X = Math.round(x), Y = Math.round(y);
        s.p(X, Y, C[a > 0.4 ? 6 : 7]); if (q > 0.8) { s.p((X + 1) % TW, Y, C[4]); s.p(X, Y + 1, C[2]); s.p((X + 1) % TW, Y + 1, C[1]); }
        continue;
      }
      const c = chunk(Math.floor(b * 7), Math.round(q), Math.floor(a * TURNS), b < 0.16 ? 2 : a < 0.7 ? 0 : 1);
      for (const w of [0, -TW, TW]) s.spr(c, Math.round(x) + w, Math.round(y));
    }
    return s;
  }
  function slide(g, s, off, y0, wave) {
    const W = g.W, b = g.buf, d = s.buf;
    off = ((Math.round(off) % TW) + TW) % TW;
    for (let x = 0; x < W; x++) {
      const u = (x + off) & (TW - 1), up = wave ? wave[x] : 0;
      for (let y = 0; y < s.H; y++) { const c = d[y * TW + u], Y = y0 + y - up; if (c && Y >= 0 && Y < g.H) b[Y * W + x] = c; }
    }
  }

  /* ------------------------------------------------------------- the slabs
     A flat piece of ice: a ring of corners on top, one a little wider just
     under it, one much narrower below. Everything on it is kept in the slab's
     own measure (u, v; it lies in perspective, FLAT) and turns with it. */
  const FLAT = 0.31, FACE = 96;
  const TOP = ramp(SL[5], SL[6], SL[7], SL[8], SL[9], P.white);
  const FROST = (function () {                              // the top's own marks: cloudy patches, cracks, frost; 0..4
    const d = new Uint8Array(FACE * FACE), R = rng(77);
    for (let y = 0; y < FACE; y++) for (let x = 0; x < FACE; x++) d[y * FACE + x] = clamp(Math.round((noise(x / 15, y / 15, 99, 61) * 0.7 + noise(x / 5, y / 5, 99, 62) * 0.3) * 9 - 1.4), 1, 4) * 4;
    for (let i = 0; i < 9; i++) {
      let x = R() * FACE, y = R() * FACE, a = R() * TAU;
      for (let j = 0; j < 18 + R() * 30; j++) { x += Math.cos(a); y += Math.sin(a); a += (R() - 0.5) * 0.5; const X = Math.round(x), Y = Math.round(y); if (X < 1 || Y < 1 || X >= FACE || Y >= FACE - 1) break; d[Y * FACE + X] = 0; d[(Y + 1) * FACE + X] = 20; }
    }
    for (let i = 0; i < 90; i++) d[Math.floor(R() * FACE) * FACE + Math.floor(R() * FACE)] = 20;
    return d;
  })();
  const MARKS = 420;                                        // how many points of his lines a slab keeps
  function makeSlab(i, R) {
    const n = 11, pts = [];
    for (let j = 0; j < n; j++) pts.push([(j + (hash(i, j, 41) - 0.5) * 0.55) / n * TAU, R * (0.86 + hash(i, j, 42) * 0.2)]);
    const ring = () => pts.map(() => [0, 0]);
    return { i, R, pts, a: hash(i, 1, 43) * TAU, av: 0, dip: 0, dv: 0, tilt: 0, tv: 0, top: ring(), mid: ring(), low: ring(), quad: [0, 0, 0, 0], thick: Math.round(R * (0.36 + hash(i, 2, 43) * 0.12)), marks: new Float32Array(MARKS * 3), n: 0, at: 0 };
  }
  /** it turns, and springs back from what lands on it */
  function moveSlab(s, dt) {
    s.a += s.av * dt; s.av = approach(s.av, 0.03 * (s.i & 1 ? -1 : 1), 0.35, dt);
    s.dv += (-s.dip * 13 - s.dv * 2.1) * dt; s.dip += s.dv * dt;
    s.tv += (-s.tilt * 9 - s.tv * 1.5) * dt; s.tilt += s.tv * dt;
  }
  function drawSlab(g, s, X, Y, outline) {
    const n = s.pts.length, ca = Math.cos(s.a), sa = Math.sin(s.a);
    for (let j = 0; j < n; j++) {
      const p = s.pts[j], c = Math.cos(p[0] + s.a), q = Math.sin(p[0] + s.a), x = c * p[1], y = q * p[1];
      s.top[j][0] = X + x; s.top[j][1] = Y + y * FLAT + s.dip + s.tilt * x;
      s.mid[j][0] = X + x * 1.05; s.mid[j][1] = Y + y * 1.05 * FLAT + s.dip + s.tilt * x + 5;
      s.low[j][0] = X + x * 0.76; s.low[j][1] = Y + y * 0.76 * FLAT + s.dip + s.tilt * x * 0.76 + s.thick;
    }
    const line = col(outline || INK);
    for (let k = 0; k < 4; k++) { const dx = k === 0 ? -1 : k === 1 ? 1 : 0, dy = k === 2 ? -1 : k === 3 ? 1 : 0; sides(g, s, line, dx, dy); fill(g, s.top, line, dx, dy); }
    sides(g, s, null, 0, 0);
    const d = FACE / (2.16 * s.R), h = FACE / 2;
    fill(g, s.top, (x, y) => {
      const gx = x - X, gy = (y - Y - s.dip - s.tilt * gx) / FLAT, u = (gx * ca + gy * sa) * d + h, v = (-gx * sa + gy * ca) * d + h;
      const q = (FROST[clamp(v | 0, 0, FACE - 1) * FACE + clamp(u | 0, 0, FACE - 1)] + 2.4 + bay(x, y) * 4 - (gx - gy * 0.6) / s.R * 3) / 4;
      return TOP[q < 0 ? 0 : q > 5 ? 5 : q | 0];
    });
    /* the near edge catches the light */
    for (let j = 0; j < n; j++) { const p = s.top[j], q = s.top[(j + 1) % n]; if (q[0] < p[0]) g.line(Math.round(p[0]), Math.round(p[1]), Math.round(q[0]), Math.round(q[1]), P.white); }
    /* his lines */
    let px = 0, py = 0, on = false;
    for (let k = Math.max(0, s.n - MARKS); k < s.n; k++) {
      const i = (k % MARKS) * 3, u = s.marks[i], v = s.marks[i + 1], gx = u * ca - v * sa, gy = u * sa + v * ca, x = Math.round(X + gx), y = Math.round(Y + gy * FLAT + s.dip + s.tilt * gx);
      if (on && s.marks[i + 2]) { g.line(px, py + 1, x, y + 1, P.white); g.line(px, py, x, y, SL[5]); }
      px = x; py = y; on = true;
    }
  }
  /** the faces under the top that look our way; c: one colour for all (its outline) */
  function sides(g, s, c, dx, dy) {
    const n = s.pts.length, Q = s.quad;
    for (let low = 1; low >= 0; low--) for (let j = 0; j < n; j++) {
      const k = (j + 1) % n, A = low ? s.mid : s.top, B = low ? s.low : s.mid;
      if (A[k][0] >= A[j][0]) continue;                    // it faces away
      Q[0] = A[j]; Q[1] = A[k]; Q[2] = B[k]; Q[3] = B[j];
      if (c) { fill(g, Q, c, dx, dy); continue; }
      const nx = (A[k][1] - A[j][1]) / FLAT, nz = A[j][0] - A[k][0], m = Math.hypot(nx, nz) || 1, l = low ? 3.1 - nx / m * 2.2 : 5.3 - nx / m * 1.7, y0 = A[j][1];
      fill(g, Q, (x, y) => ICE[0][clamp(Math.floor(l + bay(x, y) * 0.8 - (low ? (y - y0) * 0.13 : 0)), 0, 7)]);
    }
  }

  /* ----------------------------------------------------------- his poses */
  const GLIDE = V6.leo._A.glide.frames.map(f => Object.assign({}, f, { props: [] })), pose = (d, o) => Object.assign({ d }, o);
  V6.leo.defineAction('sat-glide', { loop: true, still: 1, skates: true, frames: GLIDE });
  /* over the gap: arms and legs wide, he lets himself be carried */
  V6.leo.defineAction('sat-float', { loop: true, still: 0, skates: true, frames: [
    pose(420, { an: [[-3, 0], [-6, -2]], af: [[3, 0], [6, -2]], hn: 'open', hf: 'open', wide: 1, ln: [[-2, -10], [-4, -7], [-6, -5]], lf: [[2, -10], [4, -8], [5, -5]], fn: 'toe', ff: 'up', fl: 'r2', mouth: 'open' }),
    pose(420, { an: [[-3, -1], [-6, -4]], af: [[3, -1], [6, -4]], hn: 'open', hf: 'open', wide: 1, ln: [[-2, -10], [-4, -7], [-6, -6]], lf: [[2, -10], [4, -8], [6, -6]], fn: 'toe', ff: 'up', fl: 'r1', mouth: 'open' })] });
  V6.leo.defineAction('sat-wide', { loop: true, still: 0, skates: true, frames: [pose(200, { an: [[-3, 1], [-7, 1]], af: [[3, 1], [7, 1]], hn: 'open', hf: 'open', ln: [[-1, -10], [-1, -7], [-1, -5]], lf: [[2, -10], [5, -9], [7, -7]], ff: 'toe' })] });
  V6.leo.defineAction('sat-tuck', { loop: true, still: 0, skates: true, frames: [pose(200, { an: [[1, 3], [4, 2]], af: [[0, 3], [-3, 3]], ln: [[-1, -10], [0, -7], [0, -5]], lf: [[1, -10], [0, -7], [0, -5]] })] });
  V6.leo.defineAction('sat-stop', { loop: true, still: 0, skates: true, frames: [pose(200, { b: [-1, 2], hip: 2, lean: -2, an: [[-3, 1], [-6, 2]], af: [[3, 1], [6, 0]], hn: 'open', hf: 'open', ln: [[-1, -10], [1, -7], [1, -5]], lf: [[2, -10], [4, -7], [4, -5]], fl: 'r2' })] });

  /* small moons: Mimas with its one great crater, and a bright one */
  const MIMAS = A.paint(48, 24, [ramp(SL[1], SL[4], SL[7], SL[9]), ramp(SL[0], SL[2], SL[4], SL[5]), ramp(SL[1], SL[5], SL[8], P.white)], (x, y) => { const q = Math.hypot(x - 21, (y - 10) * 1.1); return q < 0.9 ? 2 : q < 3.2 ? 1 : q < 4.1 ? 2 : noise(x / 2, y / 2, 24, 71) > 0.72 ? 1 : 0; });
  const ENCEL = A.paint(32, 16, [ramp(SL[2], SL[6], SL[9], P.white)], () => 0);

  /* ============================================================== the place */
  N.place('saturn', { up: 'solar', bed: 'amb.saturn', create(api) {
    const him = api.astronaut({ quiet: true, shadow: null, skates: true });
    const C = N.craft(api, { kind: 'ship', him, board: done => { st.board = done; if (st.mode === 'spin') st.spin.t = Math.max(st.spin.t, K.spin - 0.5); } });
    C.bob = () => Math.sin(st.clock * 0.8 + 2) * 2;
    const K = { spin: 9, leap: 2.1, board: 1.5, crouch: 0.26, land: 0.24, jump: 2.4 }, SILL = 21;      // the ship's door is that high
    const LUT = [new Uint32Array(256 * 8), new Uint32Array(256 * 8)];
    for (let v = 1; v < 256; v++) for (let n = 0; n < 8; n++) for (let lit = 0; lit < 2; lit++) {
      const b = ((v & 127) - 1) / 126, q = (n + 0.5) / 8;
      LUT[lit][v * 8 + n] = b * (lit ? 2.4 : 1.5) < q ? 0 : v & 128 ? (b * 1.7 + q > 1.3 ? DARK[1] : DARK[0]) : SHEET[clamp(Math.floor(b * 6.4 + q - 0.3 + lit * 1.4), 0, 6)];
    }
    let lo = null, o = null, sky = null, globe = null, sheet = null, planes = null, wave = null, rows = [], drift = [], slabs = new Map();
    const st = { mode: 'in', t: 0, clock: 0, i: 0, x: 0, y: 0, z: 0, vx: 0, tx: 0, ty: 0, dir: 1, cam: 0, camy: 0, lag: 0, fly: null, spin: { t: 0, a: 0 }, board: null, next: 0, pluck: null, cut: 0, px: 0, py: 0, to: 0, slip: 0, then: null, leaving: false, still: null };
    /* chips and ice dust: x, y, z over the sheet, and their speeds, life, size */
    const BITS = 180, bit = new Float32Array(BITS * 8);
    let bitAt = 0;

    const S = {
      rings: api.spot('rings', { on: () => pluck(S.rings.x) }),
      saturn: api.spot('saturn', {}),
      ice: api.spot('ice', { on: () => leap(st.dir) }),
      ice2: api.spot('ice2', { words: api.words.spots.ice, on: () => leap(-st.dir) }),
      me: api.spot('me', { on: () => twirl() })
    };
    S.saturn.el.style.cursor = 'var(--cur-arrow, default)';      // it only says what it is

    /* --------------------------------------------------------------- layout */
    function layout(l) {
      const { W, H, top, bot, tall } = l, h = bot - top, was = o && o.R;
      lo = l;
      const R = Math.round(tall ? W * 0.52 : clamp(Math.min(W * 0.33, h * 0.62), 40, 130)), low = H < 130;
      o = { W, H, hy: Math.round(top + h * (tall ? 0.45 : low ? 0.3 : 0.42)), gx: Math.round(W * (tall ? 0.42 : 0.35)), gr: R, R: Math.round(clamp(W * (tall ? 0.18 : 0.165), 32, 62)) };
      o.sy = Math.round(tall ? lerp(o.hy, bot, 0.6) : low ? bot - 18 : bot - 35);           // the middle of the slab he stands on
      o.sx = Math.round(W * (tall ? 0.5 : 0.48));
      o.gap = Math.round(o.R * (tall ? 2.18 : 2.42)); o.step = tall ? 30 : low ? 0 : 7;
      C.x = Math.round(W * (tall ? 0.16 : 0.125)); o.cy = Math.round(tall ? o.hy + (o.sy - o.hy) * 0.55 : low ? bot - 20 : o.hy + h * 0.24);
      sky = A.sky(W, H, { haze: 0.44, seed: 8 });
      globe = bakeGlobe(R); sheet = bakeSheet(W, H - o.hy, o.gx, R); wave = new Int8Array(W); o.solid = Math.round(R / FOV * UP / (D - 1.525));      // where the bright ring begins
      planes = [bakePlane(0), bakePlane(1)];
      rows = [];
      const y0 = o.hy + o.solid - 3, deep = clamp((H - o.hy) / 107, 0.6, 1.7), big = 5 * deep, many = Math.round(ROWS * Math.max(1, deep * 0.9));
      for (let k = 0; k < many; k++) { const u = (k + 0.35) / many; rows.push({ y: Math.round(lerp(y0, H, Math.pow(u, 1.25))) - 4, s: bakeRow(u, 0.6, big), v: lerp(1.2, 6, u), k: lerp(0.22, 0.95, u) }); }
      for (const r of rows) r.key = r.y + r.s.H * 0.6;
      drift = [];
      const n = Math.round(clamp(W * (H - y0) / 1900, 7, 22));
      for (let j = 0; j < n; j++) { const u = (j + hash(j, 1, 51)) / n; drift.push({ x: hash(j, 2, 51), u, y: Math.round(lerp(y0 + 3, H + 5, Math.pow(u, 1.1))), r: Math.max(2, Math.round(lerp(2.4, 13, u * u) * clamp(deep, 0.8, 1.25) * (0.6 + hash(j, 3, 51) * 0.7))), shape: Math.floor(hash(j, 4, 51) * 7), dress: hash(j, 5, 51) < 0.2 ? 2 : hash(j, 5, 51) < 0.5 ? 1 : 0, w: (0.18 + hash(j, 6, 51) * 0.5) * (hash(j, 7, 51) < 0.5 ? -1 : 1) }); }
      /* two as big as a house, a long way off */
      for (const [x, u, r, shape] of [[0.86, 0.02, 11, 4], [0.3, 0.2, 7, 2]]) drift.push({ x, u, y: o.hy + Math.round(o.solid * (0.86 + u * 2)), r: Math.round(r * clamp(W / 300, 0.7, 1.4)), shape, dress: 0, w: 0.09 });
      drift.sort((a, b) => a.y - b.y);
      if (was && was !== o.R) { slabs = new Map(); const k = o.R / was; st.x *= k; st.y *= k; st.tx *= k; st.ty *= k; st.fly = null; if (st.mode !== 'in' && st.mode !== 'out') { st.mode = 'stand'; st.z = 0; } }
      st.cam = camAt(st.i); st.camy = worldY(st.i);
    }
    const worldX = i => i * o.gap + (hash(i, 3, 44) - 0.5) * o.R * 0.16, worldY = i => (i & 1 ? -o.step : 0) - (i % 3 === 0 ? 0 : 2);
    const camAt = i => worldX(i) - o.sx;
    const slab = i => { let s = slabs.get(i); if (!s) { s = makeSlab(i, o.R * (0.94 + hash(i, 4, 44) * 0.1)); slabs.set(i, s); } return s; };
    const SX = i => worldX(i) - st.cam, SY = i => o.sy + worldY(i) - st.camy;
    /** the ice under a point of slab s, from its middle */
    const onIce = (s, gx, gy) => gy * FLAT + s.dip + s.tilt * gx;

    /* ---------------------------------------------------------- bits of ice */
    function toss(x, y, z, vx, vy, vz, life, big) { const i = bitAt * 8; bitAt = (bitAt + 1) % BITS; bit[i] = x; bit[i + 1] = y; bit[i + 2] = z; bit[i + 3] = vx; bit[i + 4] = vy; bit[i + 5] = vz; bit[i + 6] = life; bit[i + 7] = big; }
    /** a fan of ice from his blades; dir: the way it flies */
    function spray(dir, n) { for (let i = 0; i < n; i++) { const a = hash(i, st.clock * 50 | 0, 71), b = hash(i, st.clock * 50 | 0, 72); toss(worldX(st.i) + st.x + dir * 4, worldY(st.i) + onIce(slab(st.i), st.x, st.y), 1 + b * 2, dir * (16 + a * 46), (b - 0.5) * 12, 8 + b * 26 * a, 0.7 + a * 1.1, 0); } }
    function chips(s, x) { for (let i = 0; i < 14; i++) { const a = hash(i, s.n + i, 73) * TAU, q = hash(i, 2, 74); toss(worldX(s.i) + Math.cos(a) * s.R * 0.95, worldY(s.i) + Math.sin(a) * s.R * FLAT * 0.95, 0, Math.cos(a) * (7 + q * 16) + x * 0.1, Math.sin(a) * 5, 4 + q * 16, 2.4 + q * 2.2, i % 3 ? 1 : 2); } }

    /* ----------------------------------------------------------- what he does */
    const free = () => st.mode === 'stand' || st.mode === 'skate';
    function cut(s, on) { const c = Math.cos(-s.a), q = Math.sin(-s.a), i = (s.n % MARKS) * 3; s.marks[i] = st.x * c - st.y * q; s.marks[i + 1] = st.x * q + st.y * c; s.marks[i + 2] = on ? 1 : 0; s.n++; }
    function go(x, y, then) {
      const s = slab(st.i), r = Math.hypot(x, y), most = s.R * 0.74;
      if (r > most) { x *= most / r; y *= most / r; }
      st.tx = x; st.ty = y; st.then = then || null;
      if (Math.hypot(x - st.x, y - st.y) < 4) { st.mode = 'stand'; arrived(); return; }
      if (st.mode !== 'skate') { st.mode = 'skate'; st.t = 0; st.vx = 0; cut(s, false); him.act('sat-glide'); if (!then) api.play('saturn.skate'); }
      if (Math.abs(x - st.x) > 3) him.facing = x > st.x ? 1 : -1;
    }
    function arrived() { const f = st.then; st.then = null; if (f) f(); }
    /** to the slab on that side */
    function leap(d) {
      if (!V6.motion) { place(st.i + d); st.dir = d; st.still = null; bit.fill(0); chips(slab(st.i), 0); api.play('saturn.ice'); return; }
      if (st.board) return;
      if (st.mode === 'spin') { st.spin.t = Math.max(st.spin.t, K.spin); st.next = d; return; }
      if (!free()) { st.next = d; return; }
      if (st.leaving) return;
      st.next = 0; st.dir = d; st.leaving = true;
      him.facing = d;
      go(d * slab(st.i).R * 0.7, 2, () => push(d));
    }
    /** crouch, then off: d the side, or 0 straight up, or 'ship' */
    function push(d) { st.leaving = true; st.mode = 'crouch'; st.t = 0; st.to = d; him.act('sp-crouch'); }
    function off() {
      const d = st.to, x0 = worldX(st.i) + st.x, y0 = worldY(st.i) + onIce(slab(st.i), st.x, st.y), s = slab(st.i);
      st.mode = 'fly'; st.t = 0; him.act('sp-rise');
      s.dv += 16; s.av -= (d === 0 ? 0 : d === 'ship' ? 0.3 : d * 0.5); s.tv += (st.x / s.R) * 0.5;
      api.play('suit.jump', { rate: 0.8 });
      if (d === 0) st.fly = { x0, y0, x1: x0, y1: y0, h: jumpH(), T: K.jump, i: st.i };
      else if (d === 'ship') st.fly = { ship: true, x0, y0, h: 10, T: K.board, i: st.i };
      else { const n = st.i + d; st.fly = { x0, y0, x1: worldX(n) - d * slab(n).R * 0.5, y1: worldY(n) + onIce(slab(n), -d * slab(n).R * 0.5, 0), h: Math.min(44, jumpH()), T: K.leap, i: n, d }; }
    }
    const jumpH = () => clamp(o.sy - 40 - lo.top, 12, 46);
    function land() {
      const f = st.fly;
      st.fly = null; st.z = 0;
      if (f.ship) { st.mode = 'out'; const d = st.board; st.board = null; st.leaving = false; if (d) d(); return; }
      const s = slab(f.i);
      if (f.i !== st.i || f.first) { st.i = f.i; st.x = f.x1 - worldX(f.i); st.y = 0; prune(); }
      s.dv += 36; s.tv += clamp(st.x / s.R, -1, 1) * 1.1; s.av += (f.d || 1) * 0.55;
      api.play('suit.land', { gain: 0.6 }); api.play('saturn.ice'); chips(s, f.d ? f.d * 20 : 0);
      st.mode = 'land'; st.t = 0; st.slip = f.d || 0; st.leaving = false; him.act('sp-land');
    }
    function prune() { for (const k of slabs.keys()) if (Math.abs(k - st.i) > 3) slabs.delete(k); }
    /** he stands on slab i, at rest */
    function place(i) {
      Object.assign(st, { i, x: 0, y: 0, z: 0, vx: 0, mode: 'stand', fly: null, then: null, leaving: false, next: 0, cam: camAt(i), camy: worldY(i), lag: 0 });
      const s = slab(i); s.dip = s.dv = s.tilt = s.tv = 0; him.act('idle'); prune();
    }
    function twirl() {
      if (!V6.motion) { st.still = st.still === 'spin' ? null : 'spin'; api.play('saturn.skate'); return; }
      if (st.mode === 'spin') { st.spin.t = Math.max(st.spin.t, K.spin); return; }
      if (st.mode === 'skate' && !st.leaving) { st.then = null; st.mode = 'stand'; }
      if (st.board) return;
      if (st.mode !== 'stand') { st.next = 'spin'; return; }
      st.mode = 'spin'; st.next = 0; st.spin.t = 0; st.spin.a = 0; st.cut = 0; cut(slab(st.i), false); him.act('sat-wide'); api.play('saturn.skate', { rate: 1.2 });
    }
    function pluck(x) { st.pluck = { x, t: V6.motion ? 0 : 0.55 }; st.still = V6.motion ? null : 'pluck'; api.play('saturn.chime'); }

    function step(dt) {
      st.clock += dt; st.t += dt;
      for (const s of slabs.values()) moveSlab(s, dt);
      const s = slab(st.i);
      if (st.mode !== 'skate' && st.mode !== 'fly') { const c = Math.cos(s.av * dt), q = Math.sin(s.av * dt), x = st.x; st.x = x * c - st.y * q; st.y = x * q + st.y * c; }      // it carries him round
      if (st.mode === 'stand') {
        if (st.board) go(clamp(C.x - SX(st.i), -s.R * 0.6, 0), -s.R * 0.3, () => push('ship'));
        else if (st.next) { const d = st.next; st.next = 0; if (d === 'spin') twirl(); else leap(d); }
      } else if (st.mode === 'skate') {
        if (st.board && !st.leaving) { st.leaving = true; go(clamp(C.x - SX(st.i), -s.R * 0.6, 0), -s.R * 0.3, () => push('ship')); }
        const dx = st.tx - st.x, dy = st.ty - st.y, d = Math.hypot(dx, dy), v = Math.min(st.leaving ? 62 : 46, 10 + d * 2.1), was = st.vx;
        st.vx = approach(st.vx, v, 4, dt);
        const m = Math.min(d, st.vx * dt), weave = Math.cos(st.t * 7.5) * 9 * dt * clamp(d / 20, 0, 1);
        if (d > 0.01) { st.x += dx / d * m - dy / d * weave; st.y += dy / d * m + dx / d * weave; }
        st.cut += m; if (st.cut > 1.6) { st.cut = 0; cut(s, true); }
        s.tilt += (st.x / s.R * 0.035 - s.tilt) * Math.min(1, dt * 1.5);
        if (d < 2 || (was > 8 && st.vx < 1)) {
          cut(s, true); st.mode = 'stand'; st.vx = 0;
          if (st.then) arrived();
          else { st.mode = 'stop'; st.t = 0; him.act('sat-stop'); spray(him.facing, 16); s.av += him.facing * 0.12; }
        }
      } else if (st.mode === 'stop') { if (st.t > 0.45) { st.mode = 'stand'; him.act('idle'); arrived(); } }
      else if (st.mode === 'crouch') { if (st.t > K.crouch) off(); }
      else if (st.mode === 'fly') {
        const f = st.fly, u = f.T ? Math.min(1, st.t / f.T) : 1, a = u < 0.2 ? 'sp-rise' : u > 0.82 ? 'sp-fall' : 'sat-float';
        if (him.L.action !== a) him.act(a);
        if (f.d || f.ship) { const e = f.ship ? 0 : ease.inOutSine(clamp((u - 0.05) / 0.9, 0, 1)); if (!f.ship) { st.cam = lerp(camAt(f.i - f.d), camAt(f.i), e); st.camy = lerp(worldY(f.i - f.d), worldY(f.i), e); st.lag = -f.d * Math.sin(u * Math.PI) * o.W * 0.05; } }
        if (u >= 1) land();
      } else if (st.mode === 'land') {
        if (st.t > K.land) { st.mode = 'stand'; if (st.slip) { st.vx = 30; go(st.slip * s.R * 0.06, 0, () => { him.act('idle'); }); } else him.act('idle'); }
      } else if (st.mode === 'spin') spinning(dt, s);
      for (let i = 0; i < bit.length; i += 8) if (bit[i + 6] > 0) { bit[i] += bit[i + 3] * dt; bit[i + 1] += bit[i + 4] * dt; bit[i + 2] += bit[i + 5] * dt; bit[i + 5] -= 13 * dt; bit[i + 6] -= dt; if (bit[i + 7] === 0 && bit[i + 2] < 0) { bit[i + 2] = 0; bit[i + 5] = 0; bit[i + 3] *= 0.9; bit[i + 4] *= 0.9; } }
      if (st.pluck) { st.pluck.t += dt; if (st.pluck.t > 4.2) st.pluck = null; }
    }
    /** arms out, then in, and in go the turns, faster; the slab goes the other way */
    function spinning(dt, s) {
      const p = st.spin, u = p.t;
      p.t += dt;
      const w = u > K.spin ? 7 : 7 + 9 * ease.inOutQuad(clamp((u - 1.2) / 2.2, 0, 1));
      p.a += w * dt; s.av = approach(s.av, -0.09 * w, 0.8, dt);
      const a = u < 1.4 || u > K.spin ? 'sat-wide' : 'sat-tuck';
      if (him.L.action !== a) him.act(a);
      st.cut += dt; if (st.cut > 0.035 && u < K.spin) { st.cut = 0; const q = p.a * 1.7, r = 3 + 4 * ((u * 0.7) % 1), x = st.x, y = st.y; st.x += Math.cos(q) * r; st.y += Math.sin(q) * r; cut(s, true); st.x = x; st.y = y; }
      if (u > K.spin + 0.45) { st.mode = 'stop'; st.t = 0; him.facing = 1; him.act('sat-stop'); spray(1, 12); spray(-1, 8); api.play('saturn.skate'); }
    }

    /* ----------------------------------------------------------------- frame */
    /** the lines of the rings as they lie; near us they come apart into the ice itself */
    function bakePlane(lit) {
      const W = o.W, n0 = o.H - o.hy, L = LUT[lit], p = new V6.Surface(W, n0), solid = o.solid + 6, far = Math.max(34, (n0 - o.solid) * 0.62);
      for (let y = 0; y < n0; y++) {
        const thin = clamp((y - solid) / far, 0, 1);
        for (let x = 0; x < W; x++) {
          const v = sheet[y * W + x], n = bay(x, y + o.hy);
          if (!v || (thin && noise(x / 13, y / 1.7, 999, 31) * 0.75 + noise(x / 3, y, 999, 32) * 0.25 + n * 0.12 < thin * 0.95)) continue;
          p.buf[y * W + x] = L[(v & 128) + Math.max(1, (v & 127) - Math.round(thin * 70)) << 3 | (n * 8 | 0)];
        }
      }
      return p;
    }
    /** the same, bent where the wave runs along them */
    function plane(g) {
      const W = g.W, G = g.buf, q = st.pluck, B = planes[on(S.rings) ? 1 : 0].buf, n = B.length, at = o.hy * W;
      if (!q) { for (let i = 0; i < n; i++) { const c = B[i]; if (c) G[at + i] = c; } return; }
      for (let x = 0; x < W; x++) { const d = Math.abs(x - q.x), f = q.t * 130, e = Math.exp(-Math.pow((d - f) / 46, 2)) + (d < f ? 0.28 : 0) * Math.exp(-q.t * 1.1); wave[x] = Math.round(Math.sin(d * 0.13 - q.t * 15) * e * 7 * Math.exp(-q.t * 0.55)); }
      for (let i = 0; i < n; i++) {
        const x = i % W, k = i / W / 26, y = Math.round(wave[x] * (k < 1 ? k : 1)), c = B[i];
        if (c && i - y * W >= 0) G[at + i - y * W] = c;
      }
    }
    function frame(g, t, dt) {
      const m = V6.motion;
      if (m) { if (st.still === 'spin') him.act('idle'); st.still = null; step(dt); }
      else {
        if (st.mode !== 'stand' && st.mode !== 'in' && st.mode !== 'out') { const d = st.board; st.board = null; place(st.fly && !st.fly.ship ? st.fly.i : st.i); if (d) d(); }
        if (st.still !== 'pluck') st.pluck = null;
        if (st.still !== 'spin' && him.L.action !== 'idle') him.act('idle');
      }
      him.update(dt, t);
      const wv = st.pluck ? wave : null;
      sky.draw(g, t);
      A.ball(g, Math.round(o.W * (lo.tall ? 0.86 : 0.8) + Math.sin(st.clock * 0.013) * 14), o.hy - Math.round(o.gr * (lo.tall ? 0.88 : 0.4)), lo.H < 130 ? 4 : 6, MIMAS, st.clock * 2, { light: LAMP });
      A.ball(g, Math.round((o.W * 0.93 + st.clock * 0.8) % (o.W + 20)), o.hy - Math.round(o.gr * 0.13), 2, ENCEL, 0, { light: LAMP });
      drawGlobe(g, globe, o.gx, o.hy, Math.round(st.clock * 3) & 511, on(S.saturn));
      plane(g);
      /* the ship over the ice, far off; then from the back to the front: rows of grain, pieces that tumble, slabs, him */
      const off = st.fly && st.fly.ship, edge = i => SY(i) + o.R * (FLAT + 0.44);      // a slab's lowest row
      let r = 0, d = 0;
      const upto = y => {
        for (;;) {
          const a = r < rows.length ? rows[r].key : 1e9, b = d < drift.length ? drift[d].y : 1e9;
          if (Math.min(a, b) >= y) return;
          if (b < a) tumble(g, drift[d++], wv); else { const R = rows[r++]; slide(g, R.s, R.v * st.clock + st.cam * R.k, R.y, wv); }
        }
      };
      upto(o.cy);
      const cx = C.x, high = C.mode === 'lift' && C.lift > 50;      // far up it comes last: with its last frame the place is left, and the film starts from what is drawn by then
      C.y = o.cy; if (!high) { C.x += Math.round(st.lag); C.draw(g, t, dt); C.x = cx; }
      if (st.mode === 'in' && C.aboard) him.free(C.x, C.y - SILL);
      const near = [st.i - 2, st.i - 1, st.i, st.i + 1, st.i + 2].sort((a, b) => worldY(a) - worldY(b) || a - b), his = st.fly && !off ? Math.max(edge(st.i), edge(st.fly.i)) : edge(st.i);
      let there = C.aboard;
      if (!there && off) { upto(o.cy + 1); person(g, t); there = true; }
      for (const i of near) {
        const X = SX(i); if (X < -o.R * 1.3 || X > o.W + o.R * 1.3) continue;
        if (!there && edge(i) > his) { person(g, t); there = true; }
        upto(edge(i));
        const at = st.fly ? st.fly.i : st.i, lit = (on(S.ice) && i === at + st.dir) || (on(S.ice2) && i === at - st.dir);
        drawSlab(g, slab(i), X, SY(i), lit ? P.cream : null);
        if (Math.abs(i - st.i) === 1) glint(g, i, X, SY(i));
      }
      if (!there) person(g, t);
      bits(g);
      upto(1e9);
      seats();
      if (high) C.draw(g, t, dt);
    }
    /** one piece of ice, turning, on its way */
    function tumble(g, d, wv) {
      const wide = o.W + 60, x = ((((d.x * wide - st.clock * lerp(1.4, 7, d.u) - st.cam * lerp(0.24, 1.05, d.u)) % wide) + wide) % wide) - 30, X = Math.round(x);
      const c = chunk(d.shape, d.r, ((Math.floor(d.w * st.clock * 2.2) % TURNS) + TURNS) % TURNS, d.dress);
      g.spr(c, X, d.y - (wv && X >= 0 && X < o.W ? wv[X] : 0));
    }
    /** the next slabs catch the Sun now and then */
    function glint(g, i, X, Y) {
      const u = (st.clock + (i & 1) * 1.3) % 2.6; if (V6.motion && u > 0.5) return;
      const x = Math.round(X - o.R * 0.45), y = Math.round(Y - o.R * FLAT * 0.45), n = V6.motion ? Math.round(3 * Math.sin(u / 0.5 * Math.PI)) : 2;
      g.hl(x - n, y, n * 2 + 1, P.white); g.vl(x, y - n, n * 2 + 1, P.white);
    }
    const on = Sp => Sp.on && !Sp.el.hidden;                // hidden under the pointer, a spot is never told it was left
    function person(g, t) {
      const f = st.fly, s = slab(st.i);
      let x = SX(st.i) + st.x, y = SY(st.i) + onIce(s, st.x, st.y), z = 0;
      if (f) {
        const u = Math.min(1, st.t / f.T), e = f.ship || f.first ? ease.inOutSine(u) : u;
        const x0 = f.first ? C.x + 1 : f.x0 - st.cam, y0 = f.first ? C.y - SILL : f.y0 - st.camy + o.sy, x1 = f.ship ? C.x + 1 : f.x1 - st.cam, y1 = f.ship ? C.y - SILL : f.y1 - st.camy + o.sy;
        x = lerp(x0, x1, e); y = lerp(y0, y1, e); z = f.h * 4 * u * (1 - u);
      } else if (!V6.motion || st.mode !== 'in') { g.ell(Math.round(x) + 3, Math.round(y), 9, 2, SL[5], 0.8); }
      if (f && !f.ship && !f.first && f.i === st.i) g.ell(Math.round(x) + 3, Math.round(y), Math.round(9 - z / 9), 2, SL[5], 0.7);
      st.px = Math.round(x); st.py = Math.round(y - z);
      if (st.mode === 'spin' || st.still === 'spin') { whirl(g, x, y); return; }
      him.free(x, y - z);
      him.draw(g, { outline: on(S.me) ? P.cream : undefined });
    }
    /** the spin: right side, back, left side, front, and round again; the ice he grinds off runs round him in streaks */
    function whirl(g, x, y) {
      const still = !V6.motion, a = still ? 0.4 : st.spin.a, k = Math.floor(a / TAU * 4) & 3, u = still ? 4 : st.spin.t, k0 = clamp((u - 0.4) / 3.2, 0, 1), r = 13 + 11 * k0;
      const dust = front => {
        for (let j = 0; j < 9; j++) {
          const w = j / 9 * TAU + a * (0.42 + 0.05 * (j % 3)), n = Math.round((5 + 15 * hash(j, 1, 81)) * k0), q = r * (0.82 + 0.4 * hash(j, 2, 81)), up = 4 + hash(j, 3, 81) * 13;
          for (let i = n; i >= 0; i--) {
            const c = Math.cos(w - i * 0.055), s = Math.sin(w - i * 0.055);
            if ((s > 0) !== front) continue;
            const X = Math.round(x + c * q), Y = Math.round(y - up + s * q * FLAT);
            g.p(X, Y + 1, SL[i < n * 0.6 ? 4 : 5]); g.p(X, Y, i < n * 0.45 ? P.white : i < n * 0.75 ? SL[8] : TP.rink[2]);
          }
        }
      };
      dust(false);
      him.facing = k > 1 ? -1 : 1;
      if (still && him.L.action !== 'sat-tuck') him.act('sat-tuck');
      him.free(x, y);
      him.set({ pack: !(k & 1) });                         // from the front and from behind it is not at his side
      him.draw(g, { outline: on(S.me) ? P.cream : undefined });
      him.set({ pack: true });
      if (k === 1) back(g);
      dust(true);
    }
    /** from behind: hair instead of a face, the pack in the middle of his back */
    function back(g) {
      const h = him.head(), c = V6.leo.colours().hair, x = Math.round(h.x), y = Math.round(h.y);
      g.ell(x, y + 7, 6, 6, c[1]); g.hl(x - 4, y + 4, 6, c[2]); g.hl(x - 5, y + 6, 4, c[2]); g.hl(x - 3, y + 13, 7, c[0]);
      g.r(x - 5, y + 15, 10, 13, INK); g.r(x - 4, y + 16, 8, 11, SL[7]); g.r(x - 4, y + 16, 8, 2, SL[9]); g.vl(x - 4, y + 18, 9, SL[8]); g.r(x - 2, y + 20, 4, 2, RED[2]); g.hl(x - 3, y + 24, 6, SL[5]);
    }
    function bits(g) {
      for (let i = 0; i < bit.length; i += 8) {
        if (bit[i + 6] <= 0) continue;
        const x = Math.round(bit[i] - st.cam), y = Math.round(bit[i + 1] - st.camy + o.sy - bit[i + 2]), big = bit[i + 7];
        if (bit[i + 6] < 0.5 && hash(i, 1, 5) > bit[i + 6] * 2) continue;
        if (big) g.spr(chunk(i / 8 % 7, big + 1, Math.floor(bit[i + 6] * 11) % TURNS, 0), x, y);
        else { g.p(x, y + 1, SL[6]); g.p(x, y, P.white); }
      }
    }

    /* ----------------------------------------------------------------- spots */
    function seats() {
      const put = (Sp, x0, y0, x1, y1, show) => { x0 = Math.max(2, x0); x1 = Math.min(o.W - 2, x1); y1 = Math.min(o.H - 2, y1); const ok = show && x1 - x0 >= 10 && y1 - y0 >= 6; Sp.seat((x0 + x1) / 2, (y0 + y1) / 2, Math.max(8, x1 - x0), Math.max(8, y1 - y0), ok); };
      const here = st.mode !== 'in' && st.mode !== 'out' && !C.aboard, x = st.px, y = st.py;
      put(S.me, x - 12, y - 39, x + 12, y + 1, here);
      /* in the air the next slabs are those round the one he comes down on. Their cards would hide him, so they go, but not from under the keyboard */
      const i = st.fly ? st.fly.i : st.i, wing = o.R * 0.8, keys = Sp => document.activeElement === Sp.el && Sp.el.matches(':focus-visible');
      for (const [Sp, d] of [[S.ice, st.dir], [S.ice2, -st.dir]]) { const X = clamp(SX(i + d), -wing * 0.4, o.W + wing * 0.4), Y = SY(i + d); put(Sp, X - wing, Math.abs(X - C.x) < o.R ? Math.max(Y - o.R * FLAT, o.cy + 2) : Y - o.R * FLAT, X + wing, Y + 11, here && (!st.fly || keys(Sp))); }
      const top = Math.max(lo.top + 2, o.hy - o.gr + 6);
      put(S.saturn, Math.max(o.gx - o.gr * 0.66, C.x + 21), top, o.gx + o.gr * 0.66, Math.min(o.hy - 2, o.sy - 46 > top + 24 ? o.sy - 46 : o.hy - 2), true);
      put(S.rings, lo.tall ? o.W * 0.3 : Math.max(o.W * 0.6, o.sx + 28), o.hy + 2, o.W - 4, Math.min(o.hy + (lo.tall ? 44 : 38), o.sy - o.step - o.R * FLAT - 2), true);
    }

    function pointer(p) {
      if (p.type === 'move') him.L.lookAt(p.x, p.y); else if (p.type === 'leave') him.L.lookAt(null);
      if (p.type !== 'down' || p.ui) return;
      if (!V6.motion && st.still) { st.still = null; return; }
      if (p.y < o.hy) return;
      const at = st.fly ? st.fly.i : st.i;
      for (const d of [0, 1, -1]) {
        const X = SX(at + d), Y = SY(at + d);
        if (Math.hypot(p.x - X, (p.y - Y) / FLAT) > o.R * 1.12) continue;
        if (d) leap(d); else skate(p.x - X, (p.y - Y) / FLAT);
        return;
      }
      if (p.y < o.sy - o.R * FLAT - 6) pluck(p.x); else skate(p.x - SX(st.i), 0);
    }
    function skate(x, y) {
      if (!V6.motion) { const s = slab(st.i), k = Math.min(1, s.R * 0.74 / Math.max(1, Math.hypot(x, y))); st.still = null; cut(s, false); if (Math.abs(x - st.x) > 3) him.facing = x > st.x ? 1 : -1; st.x = x * k; st.y = y * k; cut(s, true); api.play('saturn.skate'); return; }
      if (st.board || st.leaving) return;
      if (st.mode === 'spin') { st.spin.t = Math.max(st.spin.t, K.spin); return; }
      if (free()) go(x, y);
    }
    function key(ev) {
      const d = ev.key === 'ArrowLeft' ? -1 : ev.key === 'ArrowRight' ? 1 : 0;
      if (d) { leap(d); return true; }
      if (ev.key !== 'ArrowUp') return false;
      if (V6.motion && !st.board && !st.leaving && free()) { st.then = null; push(0); }
      return true;
    }
    return {
      layout, frame, pointer, key,
      enter() {
        slabs.clear(); bit.fill(0);
        Object.assign(st, { mode: 'in', t: 0, clock: 0, dir: 1, board: null, pluck: null, still: null, leaving: false, next: 0, fly: null });
        place(0); st.mode = 'in'; C.reset();
        him.facing = 1; him.free(C.x, o.cy - 34);
        C.arrive(o.sx, () => { if (!V6.motion) { place(0); return; } st.mode = 'fly'; st.t = 0; st.fly = { first: true, x1: worldX(0) - o.R * 0.3, y1: worldY(0), h: 14, T: 1.7, i: 0 }; });
      },
      /* Escape: he goes to the ship first, as with a click on it; a second one goes at once */
      esc() { if (!V6.motion || C.aboard || C.mode !== 'stand') return false; C.leave(); return true; },
      leave() { C.reset(); him.L.lookAt(null); Object.assign(st, { mode: 'in', fly: null, board: null, pluck: null, still: null, leaving: false, then: null, next: 0 }); },
      rect: () => ({ x: C.x - 19, y: o.cy - 66, w: 38, h: 66 })
    };
  } });
})();
