'use strict';
/* v6 · night-px-a.js: two of the four figures of the pixel picture of Night Shift, the Backup and the Case.
   They register on V6.night.px (night-px.js is the core and the contract). Seen in dev/px-a.html. Nothing here runs by itself.

     px.defs.backup | px.defs.case = { draw(g, o), portrait(g, w, h, t, v), scare: { secs, frame(g, u, t, W, H) } }

   o = { place, x, y, h, t, u, light, face, k, from }. h: how tall it would be standing up, 14 to 400 px, whatever it does. t: the same t twice and it
   stands still. from: -1 | 1, the side a fire is on (left out: the side it faces). x, y is the middle of its feet, but for these:
     glass     the middle of the window sill. It ends there: paint nothing over it but the frame. k: how hard it knocks
     edge      x: the middle of its mask, y: the sill. The rest of it is to the right of x (face 1) or to the left (face -1): cut it off at the frame
     beam      the point it hangs from.   tree: its lowest point, head down.   chimney, net: paint the chimney and the goal after it
     shut      the middle of the bottom of the case; k: how hard it kicks.   out: the same, u 0 .. 1: the lid, the legs, up, and gone through the roof
   A picture is drawn once for each of its poses and kept, so a figure costs one blit a frame. */
(function () {
  const V6 = window.V6 = window.V6 || {}, N = V6.night = V6.night || {}, px = N.px = N.px || {};
  const { PAL, col } = V6, { sin, cos, abs, min, max, floor, ceil, round, hypot, PI, sqrt } = Math;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, span = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
  const soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, RAD = PI / 180;

  /* ==================================================================== 1. COLOR
     A figure is drawn once as stuff and tone, and the light decides at the end what color that is. Tones: 0 a crease, 1 the side away,
     2 the body, 3 the lit side, 4 a glint. LINE is the outline, RIM the edge the light finds. */
  const M = { bone: 1, cloth: 2, red: 3, steel: 4, wood: 5, shell: 6, plush: 7, tooth: 8, hair: 9, dark: 10, brass: 11 }, VOID = 12 << 3, LINE = 5, RIM = 6;
  const S = PAL.slate, P = PAL.plum, F = PAL.flame, R = PAL.groton, W = PAL.wood, K = PAL.skin, NI = PAL.ladder.night, FD = PAL.flameDeep;
  const LOOK = {      // stuff: [five tones, its line, its rim]
    dark: { bone: [NI[0], NI[1], NI[2], S[1], S[2], NI[0], S[6]], cloth: [NI[0], NI[0], NI[0], NI[1], S[0], NI[0], S[4]], red: [NI[0], NI[0], P[0], FD, FD, NI[0], S[4]], steel: [NI[0], NI[0], S[1], S[2], S[3], NI[0], S[5]], wood: [NI[0], NI[0], NI[1], P[0], P[1], NI[0], S[5]],
      shell: [NI[0], NI[0], NI[0], NI[1], S[0], NI[0], S[4]], plush: [NI[0], P[0], FD, FD, R[0], NI[0], R[0]], tooth: [NI[0], S[1], S[2], S[3], S[4], NI[0], S[5]], hair: [NI[1], S[1], S[2], S[3], S[4], NI[0], S[4]], dark: [NI[0], NI[0], NI[0], NI[0], NI[1], NI[0], S[2]], brass: [NI[0], NI[0], S[0], S[1], S[2], NI[0], S[4]] },
    moon: { bone: [S[1], S[3], S[5], S[7], S[8], NI[0], S[8]], cloth: [NI[0], S[0], S[1], S[2], S[3], NI[0], S[4]], red: [FD, R[0], R[1], R[2], R[3], NI[0], R[3]], steel: [S[1], S[3], S[5], S[7], S[9], NI[0], S[7]], wood: [P[0], W[0], P[2], P[3], P[4], NI[0], P[5]],
      shell: [NI[0], S[0], S[1], S[2], S[3], NI[0], S[5]], plush: [NI[0], FD, R[0], R[1], R[2], NI[0], R[2]], tooth: [S[2], S[4], S[6], S[8], S[9], NI[0], S[8]], hair: [S[3], S[4], S[6], S[7], S[8], NI[0], S[6]], dark: [NI[0], NI[0], NI[1], S[0], S[1], NI[0], S[3]], brass: [S[0], S[2], S[4], S[5], S[7], NI[0], S[6]] },
    beam: { bone: [P[2], P[4], P[6], P[7], F[5], P[0], F[5]], cloth: [NI[0], P[0], P[1], P[2], P[3], P[0], P[4]], red: [R[0], R[1], R[2], R[3], R[4], P[0], R[4]], steel: [S[1], S[3], S[5], S[7], S[9], P[0], S[8]], wood: [W[0], W[1], W[3], W[4], K[1], P[0], K[1]],
      shell: [P[0], P[1], P[2], P[3], P[4], P[0], P[5]], plush: [FD, R[0], F[0], R[2], R[3], P[0], R[3]], tooth: [P[3], K[0], K[2], K[3], F[5], P[0], K[3]], hair: [P[4], P[5], P[6], P[7], F[5], P[0], P[6]], dark: [NI[0], P[0], P[0], P[1], P[2], P[0], P[2]], brass: [W[1], W[3], K[1], K[2], K[3], P[0], K[2]] },
    fire: { bone: [NI[0], P[0], W[1], W[4], F[4], NI[0], F[5]], cloth: [NI[0], NI[0], P[0], W[0], W[1], NI[0], K[0]], red: [P[0], FD, R[0], R[2], F[2], NI[0], F[3]], steel: [NI[0], P[0], W[1], K[1], F[4], NI[0], F[4]], wood: [NI[0], P[0], W[0], W[2], W[4], NI[0], K[1]],
      shell: [NI[0], NI[0], P[0], W[0], W[2], NI[0], K[1]], plush: [NI[0], FD, R[0], F[0], F[1], NI[0], F[2]], tooth: [P[0], W[1], K[0], K[2], F[5], NI[0], F[5]], hair: [P[0], P[0], P[1], W[1], W[3], NI[0], W[1]], dark: [NI[0], NI[0], NI[0], P[0], P[1], NI[0], F[1]], brass: [P[0], P[1], W[3], K[1], K[2], NI[0], F[3]] },
    cam: { bone: [S[3], S[5], S[7], S[8], S[9], NI[0], S[9]], cloth: [NI[0], S[0], S[1], S[2], S[3], NI[0], S[3]], red: [R[0], R[1], R[2], R[3], R[4], NI[0], R[3]], steel: [S[2], S[4], S[6], S[8], S[9], NI[0], S[8]], wood: [P[1], P[2], P[4], P[5], P[6], NI[0], P[6]],
      shell: [NI[0], P[0], P[1], P[2], P[3], NI[0], P[4]], plush: [NI[0], FD, R[0], R[1], R[2], NI[0], R[2]], tooth: [S[3], S[5], S[8], S[9], S[9], NI[0], S[9]], hair: [S[3], S[4], S[6], S[7], S[8], NI[0], S[7]], dark: [NI[0], NI[0], S[0], S[1], S[2], NI[0], S[2]], brass: [S[2], S[3], S[5], S[6], S[8], NI[0], S[7]] },
    /* only for the jumpscares: hard and cold, and the reds stay red */
    flash: { bone: [S[2], S[4], S[7], S[8], S[9], NI[0], S[9]], cloth: [NI[0], NI[1], S[1], S[2], S[3], NI[0], S[4]], red: [R[0], R[1], R[2], R[3], R[4], NI[0], R[4]], steel: [S[2], S[3], S[6], S[8], F[5], NI[0], S[9]], wood: [P[0], W[1], W[2], W[4], K[1], NI[0], K[1]],
      shell: [NI[0], P[0], P[1], P[2], P[3], NI[0], P[4]], plush: [NI[0], FD, R[0], R[1], R[2], NI[0], R[2]], tooth: [P[3], K[0], K[2], K[3], F[5], NI[0], F[5]], hair: [S[4], S[5], S[7], S[8], S[9], NI[0], S[8]], dark: [NI[0], NI[0], NI[1], S[0], S[2], NI[0], S[2]], brass: [W[1], W[2], W[4], K[1], K[2], NI[0], K[2]] }
  };
  const LUT = {};
  for (const l in LOOK) { const t = LUT[l] = new Uint32Array(128); for (const m in M) { const c = LOOK[l][m]; for (let i = 0; i < 8; i++) t[M[m] << 3 | i] = col(c[min(i, 6)]); } t.fill(col(NI[0]), VOID); }
  LUT.black = new Uint32Array(128).fill(col(NI[0]));
  /* where the light comes from: x, y toward it, how wide its band and the shadow's are, how the edge catches it */
  const FROM = { dark: [-0.7, -0.7, 0.6, 1], moon: [-0.64, -0.77, 0.8, 1], beam: [0, 0, 1, 1], fire: [-1, -0.2, 2.4, 1.6], cam: [-0.5, -0.86, 0.7, 0.8], flash: [-0.5, -0.86, 0.7, 1], black: [-0.7, -0.7, 0, 0] };

  /* ==================================================================== 2. THE PEN
     A sheet of codes (stuff << 3 | tone) and a stamp for the piece that is being drawn. A piece: add shapes, seal it (it gets its line, its
     fill, and its planes of light), then mark, tint, or fill inside it. */
  let gen = 0, sw = 0, sh = 0, code = new Uint8Array(1), stamp = new Uint16Array(1), id = 0, bx0 = 0, by0 = 0, bx1 = 0, by1 = 0, light = 'moon', lx = -0.7, ly = -0.7, khi = 1, klo = 1, front = false, bleed = false;        // bleed: the picture goes on past the sheet's edge
  function open(w, h, l, side, over) {
    if (R0.length < h) { R0 = new Int32Array(h).fill(1e6); R1 = new Int32Array(h); by0 = by1 = 0; }
    gen++; bleed = !!over; sw = w; sh = h; const n = w * h; if (code.length < n) { code = new Uint8Array(n); stamp = new Uint16Array(n); id = 0; } else { code.fill(0, 0, n); }
    stamp.fill(0); id = 0; light = LOOK[l] || l === 'black' ? l : 'moon'; const f = FROM[light]; lx = f[0]; ly = f[1]; khi = f[2]; klo = f[3]; front = light === 'beam'; if (light === 'fire' && side > 0) lx = -lx;
    fresh();
  }
  let R0 = new Int32Array(1024).fill(1e6), R1 = new Int32Array(1024);        // the piece's first and last pixel in each row
  const fresh = () => { for (let y = by0; y < by1; y++) { R0[y] = 1e6; R1[y] = 0; } id++; bx0 = sw; by0 = sh; bx1 = 0; by1 = 0; };

  /* a frame: where a piece's own coordinates (u right, v up) are on the sheet */
  const root = (x, y, k, face) => ({ x, y, a: k * face, b: 0, c: 0, d: -k });
  function at(f, u, v, rot, k, flip) {
    const r = (rot || 0) * RAD, q = k || 1, c = cos(r) * q, s = sin(r) * q, e = flip ? -1 : 1;
    return { x: f.x + f.a * u + f.b * v, y: f.y + f.c * u + f.d * v, a: (f.a * c + f.b * s) * e, b: -f.a * s + f.b * c, c: (f.c * c + f.d * s) * e, d: -f.c * s + f.d * c };
  }
  const size = f => hypot(f.b, f.d), X = (f, u, v) => f.x + f.a * u + f.b * v, Y = (f, u, v) => f.y + f.c * u + f.d * v;

  /* polygons to spans */
  const TP = new Float64Array(1200), XS = new Float64Array(200); let SY = new Int32Array(4096), SA = new Int32Array(4096), SB = new Int32Array(4096), sn = 0;
  function scan(f, p) {
    const n = p.length; let y0 = 1e9, y1 = -1e9; sn = 0;
    for (let i = 0; i < n; i += 2) { const x = f ? X(f, p[i], p[i + 1]) : p[i], y = f ? Y(f, p[i], p[i + 1]) : p[i + 1]; TP[i] = x; TP[i + 1] = y; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const a = max(0, ceil(y0 - 0.5)), b = min(sh, ceil(y1 - 0.5));
    for (let y = a; y < b; y++) {
      const m = y + 0.5; let k = 0, qx = TP[n - 2], qy = TP[n - 1];
      for (let i = 0; i < n; i += 2) { const x = TP[i], w = TP[i + 1]; if ((qy <= m) !== (w <= m) && k < 200) XS[k++] = qx + (m - qy) * (x - qx) / (w - qy); qx = x; qy = w; }
      for (let i = 1; i < k; i++) { const v = XS[i]; let j = i - 1; while (j >= 0 && XS[j] > v) { XS[j + 1] = XS[j]; j--; } XS[j + 1] = v; }
      for (let i = 0; i + 1 < k; i += 2) {
        const c = max(0, ceil(XS[i] - 0.5)), d = min(sw, ceil(XS[i + 1] - 0.5)); if (d <= c) continue;
        if (sn >= SY.length) { const g = q => { const o = new Int32Array(q.length * 2); o.set(q); return o; }; SY = g(SY); SA = g(SA); SB = g(SB); }
        SY[sn] = y; SA[sn] = c; SB[sn++] = d;
      }
    }
  }
  function add(f, p) {
    scan(f, p);
    for (let i = 0; i < sn; i++) { const y = SY[i], a = SA[i], b = SB[i], o = y * sw; stamp.fill(id, o + a, o + b); if (a < R0[y]) R0[y] = a; if (b > R1[y]) R1[y] = b; if (a < bx0) bx0 = a; if (b > bx1) bx1 = b; if (y < by0) by0 = y; if (y >= by1) by1 = y + 1; }
  }
  const DOT = []; for (let i = 0; i < 16; i++) DOT.push(cos(i / 8 * PI), sin(i / 8 * PI));
  const DP = new Array(32);
  function disc(f, u, v, r, r2) { for (let i = 0; i < 32; i += 2) { DP[i] = u + DOT[i] * r; DP[i + 1] = v + DOT[i + 1] * (r2 || r); } add(f, DP); }
  function put(x, y) { if (x < 0 || y < 0 || x >= sw || y >= sh) return; stamp[y * sw + x] = id; if (x < R0[y]) R0[y] = x; if (x >= R1[y]) R1[y] = x + 1; if (x < bx0) bx0 = x; if (x >= bx1) bx1 = x + 1; if (y < by0) by0 = y; if (y >= by1) by1 = y + 1; }
  /** a line of whole pixels, w wide (1 or 2): fn(x, y) for each */
  function walk(x0, y0, x1, y1, w, fn) {
    x0 = floor(x0); y0 = floor(y0); x1 = floor(x1); y1 = floor(y1); const dx = abs(x1 - x0), dy = -abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, wide = dx > -dy; let e = dx + dy;
    for (let i = 0; i < 4000; i++) { fn(x0, y0); if (w > 1) wide ? fn(x0, y0 + 1) : fn(x0 + 1, y0); if (x0 === x1 && y0 === y1) break; const q = 2 * e; if (q >= dy) { e += dy; x0 += sx; } if (q <= dx) { e += dx; y0 += sy; } }
  }
  const BAR = new Array(8);
  /** a straight piece from one point to another, w0 wide at the start and w1 at the end. Never thinner than a pixel */
  function bar(f, u0, v0, u1, v1, w0, w1) {
    const k = size(f), w = max(w0, w1) * k;
    if (w < 2.6) { walk(X(f, u0, v0), Y(f, u0, v0), X(f, u1, v1), Y(f, u1, v1), w < 1.7 ? 1 : 2, put); return; }
    const du = u1 - u0, dv = v1 - v0, l = hypot(du, dv) || 1, nu = -dv / l / 2, nv = du / l / 2;
    BAR[0] = u0 + nu * w0; BAR[1] = v0 + nv * w0; BAR[2] = u1 + nu * w1; BAR[3] = v1 + nv * w1; BAR[4] = u1 - nu * w1; BAR[5] = v1 - nv * w1; BAR[6] = u0 - nu * w0; BAR[7] = v0 - nv * w0; add(f, BAR);
  }
  const inn = (x, y) => x >= 0 && y >= 0 && x < sw && y < sh && stamp[y * sw + x] === id;
  /** finish the piece. hi, lo: how wide the lit plane and the shaded one are (in px; 0 none). o.line false: it grows out of what is under it */
  function seal(mat, tone, hi, lo, line) {
    const m = mat << 3, ln = m | LINE, n = id, t0 = clamp(tone, 0, 4), t1 = min(4, tone + 1), t2 = max(0, tone - 1); hi = (hi || 0) * khi; lo = (lo || 0) * klo;
    const hx = round(lx * hi), hy = round(ly * hi), ox = round(-lx * lo), oy = round(-ly * lo), H = max(1, round(hi)), L = max(1, round(lo)), lit = hi > 0 && (front || hx || hy), dim = lo > 0 && (front || ox || oy);
    const y0 = max(0, by0 - 1), y1 = min(sh, by1 + 1), Hs = H * sw, hs = hy * sw, os = oy * sw, W1 = sw - 1;
    for (let y = y0; y < y1; y++) {
      const a = min(R0[y] - 1, y > 0 ? R0[y - 1] : 1e6, y < sh - 1 ? R0[y + 1] : 1e6), b = max(R1[y] + 1, y > 0 ? R1[y - 1] : 0, y < sh - 1 ? R1[y + 1] : 0), x0 = max(0, a), x1 = min(sw, b);
      const hiy = y + hy >= 0 && y + hy < sh, loy = y + oy >= 0 && y + oy < sh, yh = clamp(y + hy, 0, sh - 1) * sw, yl = clamp(y + oy, 0, sh - 1) * sw;        // past the sheet's edge: as it is at the edge
      for (let x = x0, i = y * sw + x0; x < x1; x++, i++) {
        if (stamp[i] === n) {
          let t = t0;
          if (front) { if (lit && (x >= H ? stamp[i - H] === n : bleed) && (x + H < sw ? stamp[i + H] === n : bleed) && (y >= H ? stamp[i - Hs] === n : bleed) && (y + H < sh ? stamp[i + Hs] === n : bleed)) t = t1; else if (dim && !((x + L < sw ? stamp[i + L] === n : bleed) && (y + L < sh ? stamp[i + L * sw] === n : bleed))) t = t2; }
          else if (lit && !(hiy && x + hx >= 0 && x + hx < sw ? stamp[i + hs + hx] === n : bleed && stamp[yh + clamp(x + hx, 0, W1)] === n)) t = t1; else if (dim && !(loy && x + ox >= 0 && x + ox < sw ? stamp[i + os + ox] === n : bleed && stamp[yl + clamp(x + ox, 0, W1)] === n)) t = t2;
          code[i] = m | t;
        } else if (line !== false && ((x > 0 && stamp[i - 1] === n) || (x < W1 && stamp[i + 1] === n) || (y > 0 && stamp[i - sw] === n) || (y < sh - 1 && stamp[i + sw] === n))) code[i] = ln;
      }
    }
  }
  /* inside the piece that was sealed last (or anywhere on it: free) */
  function fill(f, p, c, free) { scan(f, p); for (let i = 0; i < sn; i++) for (let j = SY[i] * sw + SA[i], e = SY[i] * sw + SB[i]; j < e; j++) if (free || stamp[j] === id) code[j] = c; }
  function tint(f, p, mat) { scan(f, p); for (let i = 0; i < sn; i++) for (let j = SY[i] * sw + SA[i], e = SY[i] * sw + SB[i]; j < e; j++) if (stamp[j] === id && (code[j] & 7) !== LINE) code[j] = mat << 3 | (code[j] & 7); }
  function shift(f, p, d) { scan(f, p); for (let i = 0; i < sn; i++) for (let j = SY[i] * sw + SA[i], e = SY[i] * sw + SB[i]; j < e; j++) if (stamp[j] === id && code[j] < VOID) { const t = code[j] & 7; if (t < 5) code[j] = (code[j] & ~7) | clamp(t + d, 0, 4); } }
  let mc = 0, mf = false; const dab = (x, y) => { if (x < 0 || y < 0 || x >= sw || y >= sh) return; const i = y * sw + x; if (mf || stamp[i] === id) code[i] = mc; };
  function mark(f, u0, v0, u1, v1, c, w, free) {
    mc = c; mf = !!free; const k = (w || 0) * size(f);
    if (k < 2.6) { walk(X(f, u0, v0), Y(f, u0, v0), X(f, u1, v1), Y(f, u1, v1), k < 1.7 ? 1 : 2, dab); return; }
    const du = u1 - u0, dv = v1 - v0, l = hypot(du, dv) || 1, nu = -dv / l / 2 * w, nv = du / l / 2 * w; BAR[0] = u0 + nu; BAR[1] = v0 + nv; BAR[2] = u1 + nu; BAR[3] = v1 + nv; BAR[4] = u1 - nu; BAR[5] = v1 - nv; BAR[6] = u0 - nu; BAR[7] = v0 - nv; fill(f, BAR, c, free);
  }
  const C = (m, t) => m << 3 | t;
  /** a closed curve through the points; both: the right half is given and mirrored */
  function curve(p, o) {
    o = o || {}; if (o.both) { const q = p.slice(); for (let i = p.length - 2; i >= 0; i -= 2) if (abs(p[i]) > 0.001) q.push(-p[i], p[i + 1]); p = q; }
    const n = p.length >> 1, s = o.n || 4, out = [], q = (i, k) => p[((i + n) % n) * 2 + k];
    for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) { const t = j / s, t2 = t * t, t3 = t2 * t; for (let k = 0; k < 2; k++) out.push(0.5 * (2 * q(i, k) + (q(i + 1, k) - q(i - 1, k)) * t + (2 * q(i - 1, k) - 5 * q(i, k) + 4 * q(i + 1, k) - q(i + 2, k)) * t2 + (3 * q(i, k) - q(i - 1, k) - 3 * q(i + 1, k) + q(i + 2, k)) * t3)); }
    return out;
  }
  /** the edge of the whole figure that looks toward the light */
  function rim() {
    const dx = lx < -0.3 ? -1 : lx > 0.3 ? 1 : 0, dy = ly < -0.3 ? -1 : 0;
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const i = y * sw + x, c = code[i]; if (!c || (c & 7) === LINE && light !== 'dark' || c >= VOID) continue;
      const e = (dx && (x + dx < 0 || x + dx >= sw || !solid(i + dx))) || (dy && (y + dy < 0 || !solid(i + dy * sw)));
      if (e) code[i] = (c & ~7) | RIM;
    }
  }
  const solid = i => { const c = code[i]; return c && (light === 'dark' || (c & 7) !== LINE); };
  /** the sheet as a sprite */
  function print(out) { const n = sw * sh, t = LUT[light], b = out.buf; for (let i = 0; i < n; i++) { const c = code[i]; b[i] = c ? t[c] : 0; } return out; }

  /* ==================================================================== 3. THE BACKUP
     His goalie gear, and nobody in it. All lengths are in hundredths of its standing height, y up from the ice.
     Its right hand (on the left of the picture) has the blocker and the stick, its left one the glove. */

  /* --- the mask. A frame whose unit is the mask's height, its middle in the middle. yaw: it turns to the right of the picture; pitch: it looks down */
  const SHELL = curve([0, 0.52, 0.2, 0.49, 0.335, 0.38, 0.405, 0.2, 0.41, 0, 0.36, -0.2, 0.265, -0.38, 0.13, -0.49, 0, -0.51], { both: true });
  const HOLE = [-54, 8, -45, 19, -22, 24, 0, 25, 22, 24, 45, 19, 54, 8, 55, -8, 46, -26, 28, -42, 0, -48, -28, -42, -46, -26, -55, -8];
  const LIP = [-60, 10, -49, 25, -23, 31, 0, 32, 23, 31, 49, 25, 60, 10, 61, -9, 51, -30, 31, -48, 0, -55, -31, -48, -51, -30, -61, -9];
  const HOLE2 = curve(HOLE, { n: 5 }), LIP2 = curve(LIP, { n: 5 });        // the same, round, for close to
  let ys = 0, yc = 1, ps = 0, pc = 1, bu = 0, bv = 0, bz = 0;
  const turn = (yaw, pitch) => { ys = sin(yaw * RAD); yc = cos(yaw * RAD); ps = sin(pitch * RAD); pc = cos(pitch * RAD); };
  function ball(az, el, r) { const a = az * RAD, e = el * RAD, x = 0.4 * r * cos(e) * sin(a), y = 0.52 * r * sin(e), z = 0.46 * r * cos(e) * cos(a), z1 = y * ps + z * pc; bv = y * pc - z * ps; bu = x * yc + z1 * ys; bz = -x * ys + z1 * yc; }
  const RINGS = {};
  function onball(p, r) { const RING = RINGS[p.length] || (RINGS[p.length] = new Array(p.length)); for (let i = 0; i < p.length; i += 2) { ball(p[i], p[i + 1], r); if (bz < 0.02) { const k = hypot(bu / 0.41, bv / 0.52) || 1; bu /= k; bv /= k; } RING[i] = bu; RING[i + 1] = bv; } return RING; }
  const HOLES = [-70, 44, -62, 52, 70, 44, 62, 52, -24, 58, -14, 60, 24, 58, 14, 60, -84, 6, -84, -6, 84, 6, 84, -6];
  const CHIPS = [[-30, 47, -22, 41, -25, 36], [38, 62, 46, 52, 41, 45, 47, 40], [8, 74, -2, 66], [-66, 30, -58, 26]];
  const BARS_V = [-37, -19, 0, 19, 37], BARS_H = [11, -5, -21, -36], ENDS = [[21, -31], [24, -43], [25, -48], [24, -43], [21, -31]], REACH = [52, 54, 48, 34];
  const WEAR = [[-52, 34, -44, 30, 1, 0.012], [-46, 38, -40, 35, 1, 0.012], [20, 44, 32, 39, 1, 0.014], [16, 50, 25, 47, 1, 0.01], [-12, 38, 4, 40, 1, 0.006], [54, -30, 47, -40, 1, 0.012], [58, -24, 53, -32, 1, 0.01], [-52, -30, -44, -42, 0, 0.005], [-10, -60, 6, -62, 1, 0.012], [60, 22, 64, 32, 0, 0.005]];
  const CAGE_H = [0, 5, 7, 15], CAGE_V = [0, 14, 31, 31];        // which bars are drawn at which size
  /** one bar of the cage from (az0, el0) to (az1, el1), bent over the ball. Big ones are pieces of steel with a line of their own */
  function wire(f, a0, e0, a1, e1, w, big, r, lv, push) {
    const n = big ? 7 : 4; let u0 = 0, v0 = 0, on = false; const tone = C(M.steel, lv ? 2 : 1); if (big) fresh();
    for (let i = 0; i <= n; i++) {
      const t = i / n; ball(lerp(a0, a1, t) + (push ? push * sin(t * PI) : 0), lerp(e0, e1, t), r * (1 + 0.05 * sin(t * PI))); const ok = bz > 0.03;
      if (i && ok && on) { if (big) { bar(f, u0, v0, bu, bv, w, w); disc(f, bu, bv, w / 2); } else mark(f, u0, v0, bu, bv, tone, w, true); }
      u0 = bu; v0 = bv; on = ok;
    }
    if (big) seal(M.steel, 2, w * size(f) * 0.3, w * size(f) * 0.3);
  }
  function mask(f, yaw, pitch, o) {
    o = o || {}; const hp = size(f), big = hp > 74; turn(yaw, pitch);
    fresh(); add(f, SHELL); seal(M.bone, 2, hp * (hp > 150 ? 0.07 : 0.11), hp * 0.12);
    if (hp >= 15) {
      /* planes: the brow stands out over the cage, the cheek away from the light is dark */
      const lip = onball(hp > 60 ? LIP2 : LIP, 1); fill(f, lip, C(M.bone, 3)); if (hp > 26) { ball(-56, 13, 1.01); const a = bu, b = bv; ball(-20, 32, 1.01); mark(f, a, b, bu, bv, C(M.bone, 4)); }
      if (hp > 22) for (let i = 0; i < HOLES.length; i += 2) { ball(HOLES[i], HOLES[i + 1], 1); if (bz > 0.05) { if (hp > 60) { DP.length = 32; const r = 0.016; mc = 0; for (let j = 0; j < 32; j += 2) { DP[j] = bu + DOT[j] * r; DP[j + 1] = bv + DOT[j + 1] * r; } fill(f, DP, C(M.dark, 1)); } else mark(f, bu, bv, bu, bv, C(M.dark, 2)); } }
      if (hp > 34) for (const p of CHIPS) for (let i = 0; i + 3 < p.length; i += 2) { ball(p[i], p[i + 1], 1); const a = bu, b = bv, z = bz; ball(p[i + 2], p[i + 3], 1); if (z > 0.04 && bz > 0.04) mark(f, a, b, bu, bv, C(M.bone, 0), hp > 150 ? 0.007 : 0); }
    }
    fill(f, onball(hp > 60 ? HOLE2 : HOLE, 1), VOID);
    if (hp > 150) {        /* close to: the lining, far at the back of it, and nothing in front of that */
      fill(f, [-0.27, -0.02, -0.2, 0.07, -0.13, 0.06, -0.16, -0.06, -0.2, -0.16, -0.27, -0.12], C(M.dark, 2)); fill(f, [0.27, -0.02, 0.2, 0.07, 0.13, 0.06, 0.16, -0.06, 0.2, -0.16, 0.27, -0.12], C(M.dark, 2)); fill(f, [-0.1, 0.14, 0.1, 0.14, 0.08, 0.05, -0.08, 0.05], C(M.dark, 2));
      for (const q of WEAR) { ball(q[0], q[1], 1); const a = bu, b = bv, z = bz; ball(q[2], q[3], 1); if (z > 0.04 && bz > 0.04) mark(f, a, b, bu, bv, C(M.bone, q[4]), q[5]); }
      for (const s of [-1, 1]) for (const e of [10, -12]) { ball(s * 63, e, 1.01); if (bz < 0.03) continue; fresh(); disc(f, bu, bv, 0.021); seal(M.steel, 2, hp * 0.008, hp * 0.008); mark(f, bu - 0.011, bv - 0.006, bu + 0.011, bv + 0.006, C(M.steel, 0), 0.005); fresh(); add(f, SHELL); }
    }
    if (hp >= 11) {
      const w = clamp(0.032, 1 / hp, 1), lv = hp < 19 ? 0 : hp < 36 ? 1 : hp < 60 ? 2 : 3;
      for (let i = 0; i < 4; i++) if (CAGE_H[lv] >> i & 1) wire(f, -REACH[i], BARS_H[i], REACH[i], BARS_H[i], w, big, 1.04, lv);
      for (let i = 0; i < 5; i++) if (CAGE_V[lv] >> i & 1) { const b = lv === 1 || lv === 2 ? (i - 2) * 26 / 1 * (lv === 1 ? 0.75 : 0.62) : BARS_V[i], push = o.bent && lv === 3 && (i === 1 || i === 2) ? (i === 1 ? -7 : 9) : 0; wire(f, b, ENDS[i][0], b * 0.86, ENDS[i][1], w, big, 1.07, lv, push); }
    }
  }
  /* --- the guard that hangs from its chin, and the laces. sway: which way they hang */
  const GUARD = curve([-0.17, 0.02, -0.175, -0.2, -0.13, -0.38, -0.05, -0.47, 0.05, -0.47, 0.13, -0.38, 0.175, -0.2, 0.17, 0.02], { n: 3 });
  function guard(f, sway) {
    const hp = size(f); if (hp < 9) return; const g = at(f, 0, 0, sway);
    if (hp > 20) for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, d = sin(sway * RAD) * 0.5; mark(g, s * 0.03, -0.44, s * 0.05 + 0.02 + d * 0.3, -0.66, C(M.bone, 3), hp > 100 ? 0.016 : 0, true); mark(g, s * 0.05 + 0.02 + d * 0.3, -0.66, s * 0.03 + 0.06 + d, -0.9 - i * 0.08, C(M.bone, 2), hp > 100 ? 0.016 : 0, true); }
    fresh(); add(g, GUARD); seal(M.bone, 2, hp * 0.07, hp * 0.08);
    if (hp > 26) { mark(g, -0.1, -0.3, 0.1, -0.3, C(M.bone, 1)); mark(g, -0.02, -0.4, 0.02, -0.4, C(M.dark, 2)); }
  }

  /* --- the jersey */
  /** a sleeve with nothing in it: shoulder, elbow, wrist; how wide it is there; two red bands and a pale one on the forearm */
  function sleeve(f, s, e, h, ws, we, wh, o) {
    o = o || {}; const k = size(f);
    fresh(); disc(f, s[0], s[1], ws / 2); bar(f, s[0], s[1], e[0], e[1], ws, we); disc(f, e[0], e[1], we / 2); bar(f, e[0], e[1], h[0], h[1], we, wh);
    seal(M.cloth, o.tone === undefined ? 2 : o.tone, we * k * 0.24, we * k * 0.3);
    const dx = h[0] - e[0], dy = h[1] - e[1], l = hypot(dx, dy) || 1, a = Math.atan2(dy, dx) / RAD + 90, w = max(we, wh), b = (t0, t1, m) => { const g = at(f, e[0], e[1], a); tint(g, [-w, -l * t0, w, -l * t0, w, -l * t1, -w, -l * t1], m); };
    if (l * k > 13) { b(0.26, 0.42, M.red); b(0.55, 0.71, M.red); if (l * k > 26) b(0.455, 0.515, M.bone); } else if (l * k > 5) b(0.3, 0.3 + max(0.25, 1.4 / (l * k)), M.red);
    if (we * k > 9) { const g = at(f, e[0], e[1], a); mark(g, -we * 0.42, l * 0.1, we * 0.05, 0, C(M.cloth, 0)); mark(g, -we * 0.42, -l * 0.02, -we * 0.06, -l * 0.05, C(M.cloth, 0)); }
  }

  /* --- a leg pad: a slab from the ice to over the knee. f's unit is one hundredth; from its foot (x, y) to its top */
  const PAD = [-0.36, 0, 0.36, 0, 0.47, 0.03, 0.5, 0.09, 0.49, 0.5, 0.5, 0.84, 0.44, 0.93, 0.27, 0.99, -0.27, 0.99, -0.44, 0.93, -0.5, 0.84, -0.49, 0.5, -0.5, 0.09, -0.47, 0.03], PADP = new Array(PAD.length);
  const PUCKS = [-0.2, 0.13, 0.05, 0.16, 0.1, 0.24, 0.16, 0.21, -0.3, 0.33, -0.12, 0.3, -0.05, 0.42, 0.02, 0.46, 0.12, 0.38, 0.2, 0.4, -0.26, 0.5, -0.2, 0.53, -0.1, 0.74, 0.1, 0.71, -0.3, 0.8, -0.22, 0.84, 0.08, 0.86, 0.16, 0.83, -0.02, 0.62, 0.05, 0.64];
  function pad(f, x, y, X1, Y1, w, side, o) {
    o = o || {}; const l = hypot(X1 - x, Y1 - y), g = at(f, x, y, Math.atan2(Y1 - y, X1 - x) / RAD - 90), k = size(f), wp = w * k;
    for (let i = 0; i < PAD.length; i += 2) { PADP[i] = PAD[i] * w * (PAD[i + 1] < 0.4 ? 0.92 : 1); PADP[i + 1] = PAD[i + 1] * l; }
    fresh(); add(g, PADP); seal(M.bone, o.tone === undefined ? 2 : o.tone, wp * 0.16, wp * 0.16);
    if (wp > 5) { const s = side; shift(g, [s * 0.3 * w, 0, s * 0.6 * w, 0, s * 0.6 * w, l, s * 0.3 * w, l], -1); mark(g, s * 0.29 * w, l * 0.05, s * 0.29 * w, l * 0.93, C(M.bone, 0)); }
    if (wp > 7) { mark(g, -w * 0.5, l * 0.57, w * 0.5, l * 0.57, C(M.bone, 0)); mark(g, -w * 0.5, l * 0.67, w * 0.5, l * 0.67, C(M.bone, 0)); if (wp > 16) { mark(g, -w * 0.5, l * 0.57 - 1.3 / k, w * 0.5, l * 0.57 - 1.3 / k, C(M.bone, 3)); mark(g, -w * 0.46, l * 0.1, w * 0.46, l * 0.1, C(M.bone, 1)); } }
    if (wp > 9) { const n = wp > 26 ? PUCKS.length : wp > 14 ? 24 : 12; for (let i = 0; i < n; i += 4) mark(g, PUCKS[i] * w * side, PUCKS[i + 1] * l, PUCKS[i + 2] * w * side, PUCKS[i + 3] * l, C(M.bone, i % 8 ? 0 : 1), wp > 60 ? 0.02 * w : 0); }
  }
  /** the boot under it, and its blade */
  function skate(f, x, y, s) { fresh(); add(f, [x - 3.4, y + 6, x + 3.4, y + 6, x + 3.8 + s, y + 1.8, x - 3.8 + s, y + 1.8]); seal(M.dark, 2, 1, 1); if (size(f) > 0.34) mark(f, x - 3 + s, y + 0.7, x + 3 + s, y + 0.7, C(M.steel, 1), 0.7, true); }

  /* --- the hands. A frame whose unit is the hand's length, its wrist at 0, 0, the fingers up */
  const BOARD = [-0.3, 0.1, 0.3, 0.1, 0.34, 0.16, 0.34, 1, 0.28, 1.06, -0.28, 1.06, -0.34, 1, -0.34, 0.16];
  function blocker(f, side) {
    const k = size(f); fresh(); bar(f, 0, -0.06, 0, 0.3, 0.4, 0.44); seal(M.cloth, 2, 1, 1);
    fresh(); add(f, BOARD); seal(M.bone, 2, k * 0.09, k * 0.1);
    if (k > 11) { shift(f, [side * 0.18, 0, side * 0.5, 0, side * 0.5, 1.1, side * 0.18, 1.1], -1); mark(f, side * 0.18, 0.16, side * 0.18, 1, C(M.bone, 0)); mark(f, -0.3, 0.3, 0.3, 0.3, C(M.bone, 1)); }
    if (k > 16) { mark(f, -0.16, 0.56, 0.02, 0.66, C(M.bone, 0)); mark(f, -0.2, 0.84, -0.08, 0.78, C(M.bone, 1)); mark(f, 0.02, 0.42, 0.1, 0.46, C(M.bone, 0)); }
  }
  const MITT = curve([-0.2, 0.18, -0.3, 0.34, -0.36, 0.62, -0.3, 0.88, -0.12, 1, 0.1, 1, 0.27, 0.86, 0.33, 0.6, 0.3, 0.34, 0.2, 0.18]);
  /** the glove as it hangs, seen from its back */
  function glove(f, side) {
    const k = size(f);
    fresh(); add(f, MITT); seal(M.bone, 2, k * 0.1, k * 0.12);
    if (k > 11) { shift(f, [side * -0.5, 0.1, side * -0.12, 0.1, side * -0.06, 1.1, side * -0.5, 1.1], -1); mark(f, side * -0.13, 0.3, side * -0.06, 0.94, C(M.bone, 0)); mark(f, side * 0.08, 0.5, side * 0.12, 0.92, C(M.bone, 0)); if (k > 18) mark(f, side * 0.2, 0.48, side * 0.24, 0.84, C(M.bone, 1)); }
    fresh(); add(f, [-0.27, 0, 0.27, 0, 0.29, 0.26, -0.29, 0.26]); seal(M.bone, 3, k * 0.06, k * 0.08); if (k > 14) mark(f, -0.28, 0.14, 0.28, 0.14, C(M.bone, 1));
  }
  /* the glove's open side: fingers, thumb, the net between them, and the pocket, which is as black as the face */
  const FING = curve([-0.03, 0.2, 0.0, 0.5, -0.02, 0.8, 0.06, 1.0, 0.24, 1.06, 0.4, 0.94, 0.45, 0.68, 0.4, 0.4, 0.25, 0.18], { n: 4 }), THMB = curve([-0.24, 0.16, -0.42, 0.36, -0.52, 0.6, -0.46, 0.8, -0.32, 0.86, -0.2, 0.74, -0.12, 0.5, -0.04, 0.2], { n: 4 });
  const WEB = [-0.4, 0.78, -0.24, 0.98, 0.04, 1.04, 0.14, 0.9, 0.04, 0.42, -0.12, 0.36, -0.22, 0.6], POCK = curve([-0.1, 0.24, -0.17, 0.4, -0.13, 0.62, 0, 0.7, 0.13, 0.6, 0.16, 0.42, 0.08, 0.26], { n: 4 });
  function palm(f) {
    const k = size(f);
    fresh(); add(f, WEB); seal(M.cloth, 1, 0, 0); if (k > 14) { for (let i = 0; i < 6; i++) { const t = i / 5; mark(f, lerp(-0.4, 0.02, t), lerp(0.78, 1.06, t), lerp(-0.14, 0.14, t), lerp(0.4, 0.66, t), C(M.wood, 2)); mark(f, lerp(-0.4, -0.1, t), lerp(0.8, 0.44, t), lerp(-0.1, 0.16, t), lerp(1.06, 0.8, t), C(M.wood, 2)); } }
    fresh(); add(f, THMB); seal(M.bone, 2, k * 0.07, k * 0.08); if (k > 26) { mark(f, -0.36, 0.44, -0.3, 0.76, C(M.bone, 1)); mark(f, -0.27, 0.34, -0.22, 0.6, C(M.bone, 0)); }
    fresh(); add(f, FING); seal(M.bone, 2, k * 0.08, k * 0.09); if (k > 18) { mark(f, 0.16, 0.6, 0.12, 0.98, C(M.bone, 0)); mark(f, 0.28, 0.56, 0.3, 0.98, C(M.bone, 0)); if (k > 34) { mark(f, 0.02, 0.72, 0.4, 0.66, C(M.bone, 1)); mark(f, 0.24, 0.3, 0.36, 0.42, C(M.bone, 0)); } }
    fill(f, POCK, VOID, true);
    fresh(); add(f, [-0.27, -0.02, 0.27, -0.02, 0.31, 0.24, -0.31, 0.24]); seal(M.bone, 3, k * 0.06, k * 0.08); if (k > 14) mark(f, -0.3, 0.12, 0.3, 0.12, C(M.bone, 1)); if (k > 40) { mark(f, -0.12, 0.02, -0.04, 0.08, C(M.bone, 0)); mark(f, 0.1, 0.18, 0.2, 0.16, C(M.bone, 0)); }
  }
  /** the stick, from its knob to the blade. A frame at the hand, in hundredths: the shaft goes down along -v, up is how much of it stands over the hand */
  function stick(f, down, up, toe, flat) {
    const k = size(f), w = max(1.5, 1.2 / k), pd = max(2.7, 2.2 / k), t = toe || 1;
    fresh(); bar(f, 0, up, 0, -down * 0.42, w, w); seal(M.wood, 3, 0, w * k * 0.3); tint(f, [-3, up + 1, 3, up + 1, 3, up - 6, -3, up - 6], M.bone);
    fresh(); add(f, [-pd / 2, -down * 0.4, pd / 2, -down * 0.4, pd / 2, -down * 0.98, -pd / 2, -down * 0.98]); seal(M.wood, 3, 0, pd * k * 0.3); mark(f, -pd, -down * 0.62, pd, -down * 0.62, C(M.wood, 1)); if (pd * k > 5) mark(f, -pd, -down * 0.8, pd, -down * 0.8, C(M.wood, 1));
    /* the blade: at a right angle to the shaft, or (flat) along the ice whatever the shaft does */
    const hb = flat ? { x: X(f, 0, -down * 0.95), y: Y(f, 0, -down * 0.95), a: k * (f.a * f.d - f.b * f.c < 0 ? 1 : -1), b: 0, c: 0, d: -k } : at(f, 0, -down * 0.95);
    fresh(); bar(hb, 0, 0, t * 11, flat ? -0.6 : -down * 0.02 - 1.2, pd * 1.15, pd * 0.95); seal(M.bone, 2, 1, 1); if (k * pd > 3) for (let i = 1; i < 5; i++) mark(hb, t * i * 2.3, 2, t * i * 2.3, -3.4, C(M.bone, 0));
  }

  /* --- the body of it: shoulders, a torn crest, a hem that hangs open. c: how the piece lies, given by its poses */
  const CREST = [-6.6, 72, 6.2, 72.6, 7, 64, 4.6, 57, -0.6, 53, -5.6, 57.6, -7.2, 65];
  function jersey(f, p, o) {
    o = o || {}; const k = size(f); fresh(); add(f, p); seal(M.cloth, 2, k * 2.2, k * 2.6);
    if (k > 0.75) { /* it hangs from its shoulders: folds */ for (const q of o.folds || []) mark(f, q[0], q[1], q[2], q[3], C(M.cloth, q[4] === undefined ? 0 : q[4])); }
    if (k > 1.15 && o.crest) { const g = at(f, o.crest[0], o.crest[1] - 63, o.crest[2] || 0); shift(g, CREST, -1); const n = CREST.length; for (let i = 0; i < n; i += 2) { const x0 = CREST[i], y0 = CREST[i + 1], x1 = CREST[(i + 2) % n], y1 = CREST[(i + 3) % n], m = max(2, round(hypot(x1 - x0, y1 - y0) / max(1.5, 4.6 / k))); for (let j = 0; j < m; j++) { const a = (j + 0.15) / m, b = (j + 0.6) / m; mark(g, lerp(x0, x1, a), lerp(y0, y1, a), lerp(x0, x1, b), lerp(y0, y1, b), C(M.bone, 1)); } } }
  }

  /* ---- the poses. sway: -1 .. 1, it hangs and swings a little; the numbers are where its joints are ---- */
  const POSE = {};
  const thighs = (f, p) => { fresh(); add(f, p); seal(M.dark, 1, 0, 0); };
  const head = (f, x, y, s, tilt, yaw, pitch, sway) => { const m = at(f, x, y, tilt, s); guard(at(m, 0.02 + yaw * 0.002, -0.4), -tilt * 0.7 + sway * 5); mask(m, yaw, pitch, { bent: true }); };
  /** standing: as if it hung on a hook. o.sway, o.look [tilt, yaw, pitch], o.lift: the glove comes up */
  function hung(f, o) {
    const s = o.sway, L = o.look, q = o.lift || 0;
    skate(f, -11, 0, -1); skate(f, 9.4, 0, 1);
    thighs(f, [-8, 52, 8, 52, 8, 32, 0.6, 42, -7, 32]);
    pad(f, 8.8, 3.4, 5.4, 46, 10.4, 1); pad(f, -10.4, 3, -5, 47, 10.4, -1);
    const A = [-24 + s * 0.4, 62], a = [-20.6 + s, 34], B = [25 + s * 0.4 + q * 4, 60 + q * 2], b = [21 + s + q * 13, 31 + q * 26];
    stick(at(f, a[0] + 0.4, a[1] - 9, -12), 25, 20, -1);
    jersey(f, [-4, 95, -8, 91, -16, 89.4, -21.6, 85, -21, 78, -14.6, 70, -9.6, 60, -8.8, 53, -11.6, 41, -8, 44, -4.6, 39, -0.6, 43, 3.4, 38, 7, 43.4, 11.6, 40, 8.6, 53, 9.8, 60, 15, 69, 21.4, 77, 22.4, 84, 17, 88.6, 9, 91, 5, 95], { folds: [[-10, 86, -8, 62], [-15, 85, -12.6, 72], [10, 86, 8, 60], [15.4, 84, 13.4, 71], [-3, 54, -3.6, 42], [3.4, 55, 4.6, 41], [-1, 60, -1.4, 50]], crest: [0, 66, 0] });
    sleeve(f, [-19.4, 82.4], A, a, 7.4, 5.6, 5); if (!q) sleeve(f, [20, 81.6], B, b, 7.4, 5.6, 5);
    blocker(at(f, a[0], a[1] + 1.4, 180 + s * 2, 17.5), 1); if (!q) glove(at(f, b[0], b[1] + 1.4, 180 + s * 2, 19), 1);
    fill(f, [-7, 91.6, -3.6, 94, 4.4, 94, 7.6, 91.6, 6, 80, 0, 76, -5.4, 80], VOID, true);       // the collar, and the dark in it
    head(f, L[3] + s * 0.3, L[4], 18.4, L[0] + s * 1.5, L[1], L[2], s);
    if (q) { sleeve(f, [20, 81.6], B, b, 7.4, 5.8, 5.2); palm(at(f, b[0], b[1], -14 + s * 2, 21)); }
  }
  POSE.snow = (f, o) => hung(f, { sway: o.sway, look: [-17, 12, 14, 1.4, 81.6] });
  POSE.after = (f, o) => hung(f, { sway: o.sway, look: [21, -8, 2, -1.6, 82.4], lift: 1 });
  /** in the crease: folded low, the elbows higher than the shoulders, the glove open */
  POSE.net = (f, o) => {
    const s = o.sway;
    skate(f, -23, 0, -1); skate(f, 23, 0, 1); thighs(f, [-16, 40, 16, 40, 18, 28, 0, 34, -18, 28]);
    pad(f, 22.6, 3, 11.6, 36, 11.4, 1); pad(f, -22.6, 3, -11.6, 36, 11.4, -1);
    jersey(f, [-6, 63, -15, 65, -21, 61, -20, 52, -13, 42, -14.6, 31, -9, 34, -4, 30.6, 1, 34, 6, 30, 10, 34, 14.6, 31, 13, 42, 20, 52, 21, 61, 15, 65, 6, 63], { folds: [[-14, 62, -10, 44], [14, 62, 10, 44], [-3, 42, -4, 32], [4, 42, 5, 33]], crest: [0, 44, 0] });
    sleeve(f, [-19, 59.6], [-35, 63], [-34 + s * 0.5, 36], 7.4, 5.8, 5); sleeve(f, [19, 59.6], [35.4, 65], [38 + s * 0.5, 41], 7.4, 5.8, 5);
    stick(at(f, -33, 26, 34), 27, 18, 1, 1); blocker(at(f, -34 + s * 0.5, 37, 176, 17), 1); palm(at(f, 38 + s * 0.5, 41, -20 + s * 2, 19));
    fill(f, [-8, 64, 8, 64, 6, 52, -6, 52], VOID, true);
    head(f, 0, 53, 18.6, 9 + s, 0, 2, s);
  };
  /** on the ice: one pad has gone out from under it and it pulls itself along by its hand. sway -1 .. 1: from one pull to the next */
  POSE.ice = (f, o) => {
    const s = o.sway, r = -s * 2;
    pad(f, 47, 6.4, 7, 9, 12, 1); skate(at(f, 48, 6, 90), 0, -3, 0);
    thighs(f, [-14, 36, 8, 32, 14, 10, -2, 6, -14, 24]); skate(f, -13.6, 0, -1); pad(f, -13, 3, -13.6, 40, 11.4, -1);
    jersey(f, [-16, 71, -24, 68, -29, 62, -27, 54, -18, 44, -10, 34, -7, 24, -2, 28, 3, 22, 7, 27, 12, 24, 8, 38, 4, 50, 5, 60, 0, 68, -7, 72], { folds: [[-21, 65, -12, 46], [-3, 67, 0, 44], [-13, 58, -7, 40], [1, 34, 3, 25]], crest: [-9, 50, 16] });
    sleeve(f, [1, 64], [18, 57], [21, 33 - s], 7.4, 5.8, 5); glove(at(f, 21, 34 - s, 176, 18), 1);
    stick(at(f, -44 + r, 9, 72), 12, 46, 1);
    sleeve(f, [-26, 62.6], [-45 + r * 0.6, 50], [-47 + r, 17], 7.6, 6, 5); blocker(at(f, -47 + r, 19, 174, 17), 1);
    fill(f, [-22, 70, -10, 71, -8, 58, -22, 56], VOID, true);
    head(f, -17 + r * 0.2, 60, 18.6, 27 + s * 2, 4, -4, s);
  };
  /** at the window: y is the sill. The mask leans on the glass, the glove lies open on it, and k is a blow with the other hand */
  const NECK = curve([-15, 36, -8, 37.4, 1, 36.6, 5, 34, 4.4, 26, -1, 20, -9, 20, -14, 27], { n: 3 });
  POSE.glass = (f, o) => {
    const s = o.sway, k = o.k, e = k > 0.5 ? 1 : 0, dr = o.drag;
    stick(at(f, -36 + e * 2, 12, -5), 36, 23 + e * 3, 1);
    jersey(f, [-14, 37, -22, 35, -28.6, 30, -28, 20, -21, 4, -18, -16, 20, -16, 18.6, 2, 21.4, 16, 22, 28, 16, 33.4, 6, 36], { folds: [[-22, 31, -18, 6], [15, 30, 13, 4], [-6, 14, -7, -6], [6, 12, 7, -6]], crest: [-3, 9, 0] });
    sleeve(f, [-25.6, 29], [-36, -8], [-35.4 + e, 11 + e * 4], 8, 7, 5.8); blocker(at(f, -35 + e, 10 + e * 4, 6 - e * 7, 18 + e * 2.6), -1);
    sleeve(f, [19.4, 28], [34, -6], [30, 18 - dr], 8, 7, 6); palm(at(f, 30, 17 - dr, -7 - s * 2, 26));
    fill(f, NECK, VOID, true);
    /* its head lies on its shoulder: beside its own collar, and clear of the bar in the middle of the window */
    head(f, -14.2 + e * 0.6, 32.6 - dr * 0.3 + e, 23 + e * 0.8, 13 + s * 2 - e * 4, 4, 5, s);
  };
  /** round the window's frame. x is the middle of its mask, y the sill. Its body and its arm are to the right (face 1), behind the wall: the painting cuts
      it off at the frame, about a tenth of its height from x */
  POSE.edge = (f0, o) => {
    const s = o.sway, f = at(f0, 9.6, 0, 0, 1, true);
    jersey(f, [-34, 44, -12, 40, 0, 31, 2.4, 22, 1, 13, -2, 8, -2, -16, -34, -16], { folds: [[-3, 31, -5, 8]] });
    head(f, 5 + s * 0.8, 34, 22, -31 + s * 2, 26, 3, s);
    const g = at(f, -7, 7.8, -84, 17); fresh(); add(g, FING); add(g, [0, 0, 0.36, 0, 0.4, 0.5, 0, 0.5]); seal(M.bone, 2, size(g) * 0.07, size(g) * 0.08); if (size(g) > 14) { mark(g, 0.16, 0.4, 0.12, 1, C(M.bone, 0)); mark(g, 0.28, 0.4, 0.3, 1, C(M.bone, 0)); }
  };
  /** it sits on the couch and looks at the camera */
  POSE.couch = (f, o) => {
    const s = o.sway;
    jersey(f, [-5, 74, -15, 72.6, -20.6, 68, -20, 60, -13, 50, -11, 36, -13, 26, 13, 26, 11, 36, 13, 50, 20, 60, 20.6, 68, 15, 72.6, 5, 74], { folds: [[-13, 70, -9, 48], [13, 70, 9, 48], [-3, 40, -4, 30], [4, 40, 5, 30]], crest: [0, 51, 0] });
    skate(f, -9.6, 0, -1); skate(f, 9.6, 0, 1); pad(f, -9.4, 3, -8.4, 36, 11.6, -1); pad(f, 9.4, 3, 8.4, 36, 11.6, 1);
    sleeve(f, [-18.4, 66], [-27, 46], [-13, 41], 7.4, 6, 5); sleeve(f, [18.4, 66], [27, 46], [13, 41], 7.4, 6, 5);
    blocker(at(f, -14, 42, 196, 15), 1); glove(at(f, 14, 42, 164, 17), 1);
    fill(f, [-6.4, 74, 6.4, 74, 7.6, 71, 7, 66, 3.6, 61, -3.6, 61, -7, 66, -7.6, 71], VOID, true);
    head(f, 1, 69.4, 18.4, 19 + s, -16, 3, s);
  };
  /** in the morning: slumped by the wall, as if somebody had dropped it there */
  POSE.asleep = f => {
    stick(at(f, -30, 4.4, 86), 26, 26, -1);
    jersey(f, [-8, 43, -17, 41, -22, 34, -19, 24, -15, 10, 15, 8, 17, 20, 18, 29, 14, 36, 5, 41], { folds: [[-15, 37, -10, 18], [10, 34, 9, 16], [-3, 24, -4, 10]], crest: [-1, 21, -6] });
    sleeve(f, [-19, 34], [-25, 20], [-31, 9], 7.4, 6, 5); sleeve(f, [15.6, 30], [23, 18], [31, 7], 7.4, 6, 5);
    pad(f, -27, 3.4, -5, 15, 12, -1); pad(f, 29, 2, 6, 14, 12, 1);
    blocker(at(f, -31, 9.6, 118, 15), 1); glove(at(f, 31, 7.6, -112, 16), -1);
    fill(f, [-12, 43, 6, 42, 4, 32, -11, 32], VOID, true);
    head(f, -5, 33, 18.6, -28, 6, 46, 0);
  };

  /** one pose on the sheet: h px tall, standing at x, y */
  function backup(place, x, y, h, face, o) { const f = root(x, y, h / 100, face); (POSE[place] || POSE.snow)(f, o); }
  /* ==================================================================== 4. THE CASE
     His viola case, standing on its end on four bows, with a mouth all the way up its side: the lid is one jaw, the box the other, and the pegs
     are the teeth. Lengths in hundredths of its standing height; the box itself is 60 long. Its own frame: the tail at 0, 0, the thin end at v = 1. */
  const LIDP = curve([0, 0, -0.07, 0.004, -0.135, 0.035, -0.172, 0.1, -0.18, 0.18, -0.166, 0.27, -0.143, 0.35, -0.142, 0.42, -0.152, 0.5, -0.14, 0.6, -0.108, 0.71, -0.086, 0.82, -0.078, 0.92, -0.05, 0.985, 0, 1, 0.004, 0.75, 0.006, 0.5, 0.004, 0.25], { n: 3 });
  const BOXP = curve([0, 0, 0.05, 0.004, 0.095, 0.035, 0.118, 0.1, 0.124, 0.18, 0.115, 0.27, 0.1, 0.35, 0.1, 0.42, 0.106, 0.5, 0.098, 0.6, 0.078, 0.71, 0.064, 0.82, 0.058, 0.92, 0.036, 0.985, 0, 1, -0.004, 0.75, -0.006, 0.5, -0.004, 0.25], { n: 3 });
  const FANG = [0.95, 0.7, 1.1, 0.8, 1.2, 0.75, 1, 1.15, 0.7, 0.9];                    // how long each tooth is
  /** one tooth: a peg, its head in the rim. dir -1 | 1: which way it points */
  function tooth(g, v, dir, l, w) {
    const k = size(g), p = max(w, 1.2 / k); if (l * k < 2.6) { mark(g, 0, v, dir * l, v, C(M.tooth, 3), 0, true); return; }
    fresh(); add(g, [-dir * p * 0.2, v - p / 2, dir * l * 0.5, v - p * 0.34, dir * l, v - p * 0.05, dir * l, v + p * 0.05, dir * l * 0.5, v + p * 0.34, -dir * p * 0.2, v + p / 2]); seal(M.tooth, 3, 0, p * k * 0.4);
    if (p * k > 3) fill(g, [-dir * p * 0.4, v - p, dir * p * 0.42, v - p, dir * p * 0.42, v + p, -dir * p * 0.4, v + p], C(M.steel, 1));
  }
  /** the whole thing, seen into its mouth. gape: degrees between the jaws; strings: they hang between them */
  function chest(f, u, v, rot, len, gape, o) {
    o = o || {}; const b = at(f, u, v, rot, len), k = size(b), gl = gape * 0.56, gr = -gape * 0.44, L = at(b, 0, 0.015, gl), B = at(b, 0, 0.015, gr), n = k > 120 ? 9 : k > 64 ? 7 : k > 44 ? 5 : 0;
    /* what is inside it: red, and black where it is deep */
    if (gape > 1) {
      const a = gl * RAD, c = gr * RAD, P2 = (r, q) => [-sin(q) * r, cos(q) * r + 0.015], m = (a + c) / 2, dip = 0.97 - 0.42 * soft((gape - 6) / 30), q = [0, 0.02, ...P2(0.5, a), ...P2(0.985, a), ...P2(lerp(0.96, dip, 0.62), lerp(a, m, 0.42)), ...P2(dip, lerp(a, m, 0.84)), ...P2(dip, lerp(c, m, 0.84)), ...P2(lerp(0.96, dip, 0.62), lerp(c, m, 0.42)), ...P2(0.985, c), ...P2(0.5, c)];
      fresh(); add(b, q); seal(M.plush, 2, k * 0.012, k * 0.02);
      const wide = (a - c) * 0.27; if (k > 44) { const h = [0, 0.05, ...P2(0.4, m + wide), ...P2(dip * 0.93, m + wide * 0.72), ...P2(dip * 0.97, m), ...P2(dip * 0.93, m - wide * 0.72), ...P2(0.4, m - wide)]; if (k > 200 && gape > 20) { fill(b, curve([0, 0.03, ...P2(0.42, m + wide * 1.3), ...P2(dip * 0.97, m + wide * 0.85), ...P2(dip * 0.93, m), ...P2(dip * 0.97, m - wide * 0.85), ...P2(0.42, m - wide * 1.3)]), C(M.plush, 1)); fill(b, curve(h), VOID); } else fill(b, h, VOID); }
      if (k > 70) for (let i = 1; i < 12; i++) for (const [ang, s] of [[a, 1], [c, -1]]) { const r = i / 12.4 * lerp(1, dip, 0.4), p = P2(r, ang), e = P2(r + 0.045, ang + s * -0.16), h = P2(r - 0.045, ang + s * -0.16); mark(b, p[0], p[1], e[0], e[1], C(M.plush, 1)); if (i & 1) mark(b, p[0], p[1], h[0], h[1], C(M.plush, 3)); }
      if (k > 40 && gape > 7) { const r = o.t || 0; for (let i = 0; i < 4; i++) { const v0 = 0.3 + i * 0.15, p = P2(v0, a), e = P2(v0 + 0.07 - i * 0.03, c), mx = (p[0] + e[0]) / 2, my = min(p[1], e[1]) - 0.035 - (i & 1) * 0.02 - r * 0.01; mark(b, p[0], p[1], mx, my, C(M.hair, 1)); if (i !== 2) mark(b, mx, my, e[0], e[1], C(M.hair, 1)); } }
    }
    /* the box: the handle, the pegs of the viola that stick out of it, two latches */
    if (k > 26) { fresh(); for (const v0 of [0.83, 0.9]) bar(B, 0.04, v0, 0.112, v0 + 0.012, 0.014, 0.014); seal(M.steel, 2, 0, 1); if (k > 60) { fresh(); for (const v0 of [0.83, 0.9]) disc(B, 0.12, v0 + 0.013, 0.021, 0.016); seal(M.steel, 2, 1, 1); } }
    if (k > 40) { fresh(); bar(B, 0.09, 0.38, 0.146, 0.4, 0.016, 0.016); bar(B, 0.146, 0.4, 0.146, 0.52, 0.018, 0.018); bar(B, 0.146, 0.52, 0.09, 0.54, 0.016, 0.016); seal(M.dark, 3, 1, 0); }
    fresh(); add(B, BOXP); seal(M.shell, o.dim ? 1 : 2, k * 0.028, k * 0.034); if (k > 60) { mark(B, 0.06, 0.1, 0.07, 0.24, C(M.shell, 1)); mark(B, 0.05, 0.46, 0.046, 0.66, C(M.shell, 1)); mark(B, 0.036, 0.74, 0.03, 0.8, C(M.shell, 3)); }
    if (k > 34) for (const v0 of [0.26, 0.7]) { const e = max(0.028, 2.4 / k); fresh(); add(B, [0.012, v0 - e / 2, 0.012 + e, v0 - e / 2, 0.012 + e, v0 + e, 0.012, v0 + e]); seal(M.brass, 2, 1, 1); }
    /* the lid */
    fresh(); add(L, LIDP); seal(M.shell, o.dim ? 2 : 3, k * 0.03, k * 0.05); if (k > 60) { mark(L, -0.12, 0.12, -0.132, 0.24, C(M.shell, 4)); mark(L, -0.112, 0.42, -0.11, 0.56, C(M.shell, 4)); mark(L, -0.07, 0.3, -0.05, 0.4, C(M.shell, 1)); mark(L, -0.06, 0.66, -0.046, 0.78, C(M.shell, 1)); mark(L, -0.09, 0.08, -0.05, 0.05, C(M.shell, 1)); }
    /* the two rims, and the teeth in them */
    if (k > 30) for (const [g, s] of [[L, -1], [B, 1]]) mark(g, s * 0.006, 0.03, s * 0.006, 0.97, C(M.brass, s < 0 ? 2 : 1), 0.014);
    const lt = o.bite === undefined ? 0.062 + 0.036 * soft((gape - 4) / 14) : o.bite; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; tooth(B, 0.09 + t * 0.83, -1, lt * FANG[(i + 3) % 10], 0.028); tooth(L, 0.05 + t * 0.85, 1, lt * FANG[i % 10] * 1.15, 0.032); }
    if (!n && k > 8) {        // small: the mouth is a red line with teeth in it, one on each side in turn
      const a = gl * RAD, c = gr * RAD, l = clamp(lt * 1.1, 1.6 / k, 1), steps = floor(k * 0.86 / 1.5), m = (a + c) / 2; if (gape < 9) mark(b, -sin(m) * 0.1, 0.1, -sin(m) * 0.94, 0.94, C(M.plush, 3), gape > 3 && k > 24 ? 2 / k : 0, true);
      for (let i = 0; i < steps; i++) { const r = 0.1 + (i + 0.5) / steps * 0.84, s = i & 1 ? 1 : -1, q = s < 0 ? a : c, x = -sin(q) * r - s * 0.6 / k, y = cos(q) * r + 0.015; if (gape >= 9 && i % 4 > 1) continue; mark(b, x, y, x - s * (gape < 9 ? 0.5 / k : l), y, C(M.tooth, 3), 0, true); }
    }
  }
  /** one leg: two bows. From where it leaves the box to its knee, and from there to the ground. t: how light; the hair hangs under the stick */
  function bow(f, a, b, c, t, sag) {
    const k = size(f), w = max(1.5, 1.1 / k), n = t === undefined ? 3 : t, hair = (p, q, s) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = hypot(dx, dy) || 1, ox = -dy / l * s, oy = dx / l * s; mark(f, lerp(p[0], q[0], 0.08) + ox, lerp(p[1], q[1], 0.08) + oy, lerp(p[0], q[0], 0.94) + ox * 0.7, lerp(p[1], q[1], 0.94) + oy * 0.7, C(M.hair, n - 1), 0, true); };
    const s = c[0] > a[0] ? -1 : 1; if (k > 0.62) { hair(a, b, s * 2.3); hair(b, c, s * 2.3); }
    fresh(); bar(f, b[0], b[1], c[0], c[1], w * 1.1, max(w * 0.55, 1 / k)); seal(M.wood, n, 0, k * 0.5);
    fresh(); bar(f, a[0], a[1], b[0], b[1], w * 1.2, w); seal(M.wood, n, 0, k * 0.5);
    if (k > 0.8) { /* the frog at the knee, its eye, the tip at the foot, and hairs that came loose */
      const g = at(f, b[0], b[1], Math.atan2(c[1] - b[1], c[0] - b[0]) / RAD + 90); fresh(); add(g, [-1.5, 1.4, 1.5, 1.4, 1.5, -4, -1.5, -4]); seal(M.dark, 3, 1, 0); if (k > 1.6) mark(g, 0, -1.4, 0, -1.4, C(M.hair, 3), 0.9);
      const q = at(f, c[0], c[1], Math.atan2(c[1] - b[1], c[0] - b[0]) / RAD + 90); fresh(); add(q, [-0.9, 3.4, 0.9, 3.4, 0.5, -0.4, -0.5, -0.4]); seal(M.hair, 3, 0, 0);
      if (sag !== 0) for (let i = 0; i < 3; i++) { const e = (i - 1) * 1.5 - s * 1.6; mark(f, b[0] - s * -0.8, b[1] - 1, b[0] + e, b[1] - 8 - i * 3, C(M.hair, n - 2 + (i & 1)), 0, true); }
    }
  }
  /** four of them: [[hip, knee, foot] ...], the two at the back first */
  const legs = (f, l, i0, i1) => { for (let i = i0; i < i1; i++) { const q = l[i]; bow(f, q[0], q[1], q[2], q[3] === undefined ? (i < 2 ? 2 : 3) : q[3]); } };

  /* --- shut, on the table, seen from a little above: x is its middle, y the board it lies on. In lengths of the box */
  const NEAR = [-0.5, 0.165, -0.47, 0.125, -0.38, 0.1, -0.27, 0.102, -0.14, 0.124, -0.02, 0.12, 0.09, 0.118, 0.2, 0.136, 0.33, 0.155, 0.45, 0.165, 0.497, 0.185], FAR = [0.5, 0.205, 0.44, 0.224, 0.32, 0.232, 0.2, 0.25, 0.09, 0.268, -0.02, 0.262, -0.12, 0.258, -0.25, 0.285, -0.38, 0.285, -0.465, 0.255, -0.505, 0.21];
  const strip = (d0, d1) => { const p = []; for (let i = 0; i < NEAR.length; i += 2) p.push(NEAR[i], NEAR[i + 1] - d0); for (let i = NEAR.length - 2; i >= 0; i -= 2) p.push(NEAR[i], max(d1 > 0.09 ? 0 : -1, NEAR[i + 1] - d1)); return p; };
  const TOPP = NEAR.concat(FAR), LIDW = strip(-0.004, 0.05), BOXW = strip(0.05, 0.128), GAPW = strip(-0.03, 0.06);
  function shut(f, up, claws) {
    const g = at(f, 0, 0, 0, 60), k = size(g);
    if (up > 0.01) { fresh(); add(at(g, 0, up * 0.5), GAPW); add(g, GAPW); add(at(g, 0, up), GAPW); seal(M.plush, 1, 0, 0); }
    fresh(); add(g, BOXW); seal(M.shell, 1, k * 0.012, k * 0.02);
    if (k > 26) for (const x of [-0.27, 0.27]) { const y = x < 0 ? 0.052 : 0.098, e = max(0.02, 1.4 / k); fresh(); add(g, [x - e, y - e, x + e, y - e, x + e, y + e * 1.1, x - e, y + e * 1.1]); seal(M.brass, 2, 1, 1); }
    if (k > 40) { fresh(); bar(g, -0.08, 0.05, -0.06, 0.028, 0.014, 0.014); bar(g, -0.06, 0.028, 0.07, 0.026, 0.018, 0.018); bar(g, 0.07, 0.026, 0.09, 0.05, 0.014, 0.014); seal(M.dark, 3, 1, 0); }
    const q = at(g, 0, up); if (up > 0.02 && k > 14) { const n = k > 90 ? 11 : k > 40 ? 8 : 5; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, j = t * (NEAR.length / 2 - 1), a = floor(j), r = j - a, x = lerp(NEAR[a * 2], NEAR[a * 2 + 2], r), y = lerp(NEAR[a * 2 + 1], NEAR[a * 2 + 3], r), l = min(up * 0.9, 0.075) * FANG[i % 10]; if (l * k < 2.4) mark(q, x, y - 0.052, x, y - 0.05 - l, C(M.tooth, 3), 0, true); else { fresh(); add(q, [x - 0.013, y - 0.045, x + 0.013, y - 0.045, x + 0.004, y - 0.05 - l, x - 0.004, y - 0.05 - l]); seal(M.tooth, 3, 0, 1); } } }
    if (claws) for (const [x, l, s] of claws) { bow(f, [x, 7 + up * 40], [x + s * 5, 14 + l * 8], [x + s * (9 + l * 5), -2], 3, 0); }
    fresh(); add(q, LIDW); seal(M.shell, 2, 0, k * 0.012); if (k > 30) for (let i = 0; i + 3 < NEAR.length; i += 2) mark(q, NEAR[i], NEAR[i + 1] - 0.047, NEAR[i + 2], NEAR[i + 3] - 0.047, C(M.brass, 1));
    fresh(); add(q, TOPP); seal(M.shell, 3, k * 0.016, k * 0.02, true);
    if (k > 40) { mark(q, -0.42, 0.2, -0.36, 0.255, C(M.shell, 4)); mark(q, -0.36, 0.255, -0.26, 0.262, C(M.shell, 4)); mark(q, -0.03, 0.235, 0.1, 0.242, C(M.shell, 4)); mark(q, 0.2, 0.2, 0.36, 0.206, C(M.shell, 1)); mark(q, -0.24, 0.16, -0.12, 0.172, C(M.shell, 1)); mark(q, 0.3, 0.185, 0.35, 0.19, C(M.shell, 1)); }
  }

  /* ---- where it is */
  const CPOSE = {};
  const STAND = s => [[[-2, 44], [-13 + s * 0.4, 63], [-17, 5]], [[3, 44], [14 + s * 0.4, 61], [18, 6]], [[-4, 42], [-24 + s * 0.6, 58], [-30, 0]], [[4, 42], [25 + s * 0.6, 56], [31, 0.6]]];
  function stand(f, s, gape, tilt) { const l = STAND(s); legs(f, l, 0, 2); chest(f, s * 0.5, 39, (tilt || 0) + s * 1.4, 60, gape, { t: s }); legs(f, l, 2, 4); }
  CPOSE.shut = (f, o) => { const k = o.k > 0.66 ? 1 : o.k > 0.2 ? 0.5 : 0; shut(k ? at(f, 0, k * 1.6, k > 0.6 ? 2 : -1.5) : f, k * 0.075); };
  CPOSE.out = (f, o) => {
    const u = o.u;
    if (u < 0.12) return shut(f, u < 0.05 ? 0.05 : 0.09); if (u < 0.27) return shut(f, u < 0.19 ? 0.13 : 0.19, u < 0.19 ? [[-14, 0.1, -1]] : [[-15, 0.6, -1], [9, 0.3, 1]]);
    if (u < 0.42) { const l = [[[-26, 14], [-36, 34], [-42, 0]], [[-22, 16], [-10, 40], [-6, 2]], [[-27, 12], [-46, 24], [-50, -1]], [[-20, 10], [2, 30], [10, -2]]]; legs(f, l, 0, 2); chest(f, -27, 13, -72, 60, 30, {}); legs(f, l, 2, 4); return; }
    if (u < 0.56) { const l = [[[-13, 26], [-26, 48], [-32, 2]], [[-9, 27], [6, 50], [12, 2]], [[-14, 24], [-36, 40], [-42, -1]], [[-8, 23], [16, 42], [24, -2]]]; legs(f, l, 0, 2); chest(f, -12, 24, -36, 60, 38, {}); legs(f, l, 2, 4); return; }
    if (u < 0.72) { stand(f, 0, 30, 4); return; }
    /* and up: it takes hold of something over the picture and is gone */
    const e = (u - 0.72) / 0.28, y = floor(e * 6) / 6 * 1.5 * 100 + (u < 0.76 ? 0 : 6), p = floor(e * 6) & 1 ? 1 : -1, g = at(f, 0, y), l = [[[-3, 44], [-15, 24], [-10 - p * 3, -4]], [[3, 44], [16, 26], [11 - p * 3, -10]], [[-5, 48], [-27, 74 + p * 5], [-15, 126 + p * 7]], [[5, 48], [28, 76 - p * 5], [16, 126 - p * 7]]];
    legs(g, l, 0, 2); chest(g, 0, 39, p * 3, 60, 14, {}); legs(g, l, 2, 4);
  };
  /** from the rafters: x, y is the point on the beam. It hangs by its feet, its mouth to the room */
  CPOSE.beam = (f, o) => {
    const s = o.sway, l = [[[-2, -9], [-12, 13], [-6, 0.5]], [[2, -9], [13, 12], [8, 0.5]], [[-4, -11], [-25, 7], [-18, 0]], [[4, -11], [26, 6], [21, 0]]];
    legs(f, l, 0, 2); chest(f, 0, -7, 180 + 4 + s * 3, 60, 13 + s * 2, { t: s }); legs(f, l, 2, 4);
  };
  /** up a tree: x is the trunk, y the lowest point of it. Head down, round the trunk */
  CPOSE.tree = (f, o) => {
    const s = o.sway, l = [[[-3, 61], [-17, 79], [-3, 73]], [[3, 61], [18, 78], [4, 69]], [[-4, 57], [-29, 41 + s], [-6, 15]], [[4, 57], [30, 37 - s], [7, 6]]];
    legs(f, l, 0, 2); chest(f, 0, 61, 178 + s * 1.6, 60, 15 + s * 2, { t: s }); legs(f, l, 2, 4);
  };
  /** behind the chimney: its knees stand out on both sides of it and it looks over the top */
  CPOSE.chimney = (f, o) => {
    const s = o.sway, l = [[[-3, 46], [-20, 78], [-24, 30]], [[3, 46], [21, 76], [25, 30]], [[-4, 44], [-36, 70 + s], [-40, 0]], [[4, 44], [37, 68 - s], [42, 0]]];
    legs(f, l, 0, 4); chest(f, 0, 41, 7 + s * 2, 60, 15 + s * 2, { t: s });
  };
  /** behind the goal: flat, its knees over its back, the long mouth along the ice */
  CPOSE.net = (f, o) => {
    const s = o.sway, l = [[[-24, 20], [-31, 46], [-37, 4]], [[-10, 22], [10, 48], [16, 4]], [[-27, 16], [-44, 38], [-51, 0]], [[-8, 18], [26, 40], [36, 0]]];
    legs(f, l, 0, 2); chest(f, -26, 15, -82 + s, 60, 17 + s * 2, { t: s }); legs(f, l, 2, 4);
  };
  /** in the lab: it stands very straight and thin, as if it were one of the machines */
  CPOSE.lab = (f, o) => { const s = o.sway, l = [[[-2, 44], [-6, 60], [-5, 3]], [[2, 44], [6.6, 59], [6, 3]], [[-3, 42], [-11, 57], [-10, 0]], [[3, 42], [12, 55], [11, 0]]]; legs(f, l, 0, 2); chest(f, 0, 39, -3, 60, 5 + s, { t: s }); legs(f, l, 2, 4); };
  CPOSE.after = (f, o) => { const s = o.sway, l = STAND(s); l[3] = [[5, 46], [27, 62 + s], [38, 92 + s * 3]]; legs(f, l, 0, 2); chest(f, s * 0.5, 39, -7 + s * 1.5, 60, 22, { t: s }); legs(f, l, 2, 4); };
  CPOSE.stand = (f, o) => stand(f, o.sway, o.gape === undefined ? 12 : o.gape, -3);
  function figCase(place, x, y, h, face, o) { const f = root(x, y, h / 100, face); (CPOSE[place] || CPOSE.stand)(f, o); }
  /* ==================================================================== 5. SMALL ONES
     Under 28 px no polygon helps: these are put down pixel by pixel. [the column it stands on, the row it stands on, rows]. The line round them is
     added. W w s bone · L K k cloth · R red · d D bows and stick, near and far · b B lid and box · p red lining · T tooth · h hair, tips, pegs · e latch · o nothing at all */
  const INK = { W: C(M.bone, 3), w: C(M.bone, 2), s: C(M.bone, 1), L: C(M.cloth, 3), K: C(M.cloth, 2), k: C(M.cloth, 1), R: C(M.red, 3), d: C(M.wood, 3), D: C(M.wood, 2), b: C(M.shell, 3), B: C(M.shell, 2), p: C(M.plush, 3), T: C(M.tooth, 3), h: C(M.hair, 2), e: C(M.brass, 2), o: VOID, '#': C(M.cloth, LINE) };
  const TINY = {
    backup: {
      snow: [[7, 20, ['......LLK......', '....LLoooKK....', '...LKoWWwoKK...', '..LKKWWwwKKKk..', '..LKoWooowKkk..', '..L.KsoooKK.k..', '..L.KKswKKk.k..', '..L..KwsKk..k..', '..L..KKKKk..k..', '..R..KKKk...R..', '..L...KKk...k..', '..R..KKKkk..R..', '..k.KkKKkKk.k..', '.WW.wW..wW..WW.', '.Ws.wW..wW.WWws', '.Ws.wWs.wW..wws', '..D.wWs.wWs.ws.', '..D.wWs.wWs....', '..D.wWs.wWs....', 'WWD.wws.wws....']],
        [5, 13, ['....LKK....', '..LKWWwKk..', '.LKoWooKKk.', '.L.KsooKk.k', '.L.KKwKk..k', '.R..KKk..R.', '.L..KKk..k.', '.R.KKKkk.R.', 'WW.wW.wW.WW', 'Ws.wW.wW.Ws', '.D.wW.wW...', '.D.wW.wW...', 'WD.ws.ws...']]],
      net: [[11, 16, ['..LLLLK........LLLLK....', '.LKKKKKLLLoooLLKKKKKk...', '.LK..kKKKoWWwoKKk..kk...', '.R....kKKWWwwwKk...WW.WW', '.L.....KKWooowK....WwoWw', '.R.....kKsooowk....wwoww', '.k......KKswsKk.....WWWs', 'WWW.....KKwsKKk......WW.', 'Wws....kKKKKKKKk........', 'Wws...wW.kKkKk.wW.......', 'Wws..wWws......wWws.....', '..D..wWs.......wWwws....', '..DDwWws........wWws....', '...DwWs..........wWws...', '...DDws..........wWws...', '...DWWWWs.........wws...']],
        [8, 11, ['.LLLLL...LLLLK...', '.L.kKKoWwoKKk.k..', '.R...KWoowKk.W.Ww', '.L...KsoowKk.WoWw', 'WW....KKwKk...WW.', 'Ws...KKKKKKk.....', 'Ws..wW.kK.wW.....', '.D.wWs.....wWs...', '.DDwW......wWw...', '..DwW.......wWs..', '..WWWw......wws..']]],
      ice: [[11, 15, ['......LLKK.............', '....oWWwoKKKk..........', '...LKWWwwKKKKKk........', '.LLKKWooowKKkKKk.......', 'LKK..sooosKKk..kk......', 'LK....swsKKKk..kk......', 'R.....wsKKKKk...R......', 'L.......KKKKKk..k......', 'R.....wW.KKKKk..R......', 'k.....wW.kKKKk.WW......', 'WWW...wWw.KkKk.Wws.....', 'Wws...wWw.ooookWws.....', 'Wws...wWw.ooWWWWWWWWs..', 'WwsWW.wWw.oowwwwwwwwsoo', '.DDDW.wWs...wwwwwwwssoo']],
        [8, 10, ['....LLKK.........', '..LKWWwKKk.......', '.LKKWooKKKKk.....', '.L..sooKKk.kk....', '.R...wKKKk..R....', '.L....KKKKk.k....', 'WW..wW.KKKkWW....', 'Ws..wW.oookWs....', 'WsW.wW.oWWWWWWs..', '.DW.wW..wwwwwwso.']]],
      couch: [[8, 16, ['......WWWw.......', '...LLoWWwwoKK....', '..LKKoWooowKKk...', '..LKKKsoooKKKk...', '.LK.KKKswsKk.kk..', '.LK.KKKKwKKk..k..', '.LK..KKKKKk...k..', '.LKR.KKKKKk.Rkk..', '..WWR.KKKk.RWW...', '..Wws.KKKk.Wws...', '...wWws..wWws....', '...wWws..wWws....', '...wWws..wWws....', '...wWws..wWws....', '...wWws..wWws....', '...wwss..wwss....']],
        [5, 11, ['....WWw....', '..LKWooKk..', '.LKKsooKKk.', '.L.KKwKk.k.', '.L..KKk..k.', '..WRKKkRW..', '..Ws.K.Ws..', '..wW...wW..', '..wWs.wWs..', '..wWs.wWs..', '..wss.wss..']]]
    },
    case: {
      stand: [[11, 22, ['.........b..B..........', '........bbppBBh........', '........bbTpBB.........', '........bbpTBBh........', '........bbToBB.........', '........bbpTBB.........', '........bbTpBB.........', '........bboTBB.........', '....d...bbTpBB...d.....', '...dhd..bbpTBB..dhd....', '...d..d.bbToBB.d..d....', '..dh.D.dbbpTBBd.D.hd...', '..dh.D..dbTpBd..D..d...', '..dh.D...bbBB...D..d...', '..d..D..........D...d..', '..d..D..........D...d..', '.d...D..........D...d..', '.d...D..........D...d..', '.d...D..........D...d..', '.d...h..........h....d.', '.d...................d.', '.h...................h.']],
        [7, 14, ['.....b..B......', '.....bpTB......', '.....bTpB......', '.....bpTB......', '.....bTpB......', '..d..bpTB..d...', '.d.ddbTpBdd.d..', '.d..DbbBBD..d..', '.d.D......D.d..', '.d.D......D.d..', 'd..D......D..d.', 'd..h......h..d.', 'd............d.', 'h............h.']]],
      lab: [[6, 22, ['.....b.B.....', '....bbTB.....', '....bbpBh....', '....bbTB.....', '....bbpBh....', '....bbTB.....', '....bbpB.....', '....bbTB.....', '..D.bbpB.D...', '..dDbbTBDd...', '..d.dbBd.d...', '..d..bB..d...', '..dD....Dd...', '..dD....Dd...', '..dD....Dd...', '..dD....Dd...', '..dD....Dd...', '..dD....Dd...', '..dD....Dd...', '..dh....hd...', '..d......d...', '..h......h...']],
        [4, 14, ['...bTB...', '...bpB...', '...bTB...', '...bpB...', '...bTB...', '.d.bpB.d.', '.ddbTBdd.', '.d.dBd.d.', '.d.....d.', '.d.....d.', '.d.....d.', '.d.....d.', '.d.....d.', '.h.....h.']]],
      beam: [[9, 3, ['......D....D.......', '..d..D.D..D.D..d...', '.d.d.D.D..D.D.d.d..', 'h...dh..DD..hd...h.', '.....d..DD..d......', '......dBBbbd.......', '.......BBTbb.......', '.......BBpbb.......', '.......BBTbb.......', '.......BBpTbb......', '.......BBTpbb......', '.......BBpTbb......', '.......BBTpbb......', '......hBBoTbb......', '.......BBTpbb......', '......hBBpTb.......', '.......BBppb.......', '........B..b.......']],
        [6, 2, ['..d..D.D..d..', '.d.d.D.D.d.d.', 'h...dD.Dd...h', '.....dBd.....', '....BBTb.....', '....BBpb.....', '....BBTbb....', '....BpTb.....', '....BTpb.....', '....BpTb.....', '....BTpb.....', '....B..b.....']]],
      tree: [[9, 17, ['.....D......D......', '....D.D....D.D.....', '.....h.D..D.h......', '.......D..D........', '.......BBbb........', '.....ddBBbbdd......', '...dd..BBTbb.dd....', '..d....BBpbb...d...', '..d....BBTbb...d...', '...d...BBpTbb..d...', '....d..BBTpbb.d....', '.....d.BBpTbb.d....', '......dBBTpbbd.....', '.......hBoTbh......', '.......BBTpbb......', '.......BBpTb.......', '........B..b.......']],
        [6, 11, ['...D....D....', '....D..D.....', '....BBbb.....', '..ddBBbbdd...', '.d..BTpb..d..', '.d..BpTb..d..', '..d.BTpb.d...', '...dBpTbd....', '....hTph.....', '....BpTb.....', '....B..b.....']]],
      chimney: [[12, 22, ['..........b..B...........', '..........bbpTBB.........', '..........bbTpBB.........', '..........bbpTBB.........', '......D...bbToBB...D.....', '..d...DD..bbpTBB..DD...d.', '..dd..D.D.bbTpBB.D.D..dd.', '..d.d.D..DbbpTBBD..D.d.d.', '..d..dD...bbTpBB...Dd..d.', '..d...dd..bbpTBB..dd...d.', '..d...h.d.bbTBB..d.h...d.', '..d......ddbbBBdd......d.', '..d....................d.', '..d....................d.', '..d....................d.', '..d....................d.', '..d....................d.', '.d......................d', '.d......................d', '.d......................d', '.d......................d', '.h......................h']],
        [8, 14, ['......b..B.......', '......bpTB.......', '......bTpB.......', '..d...bpTB...d...', '..dd..bTpB..dd...', '..d.d.bpTB.d.d...', '..d..dbTpBd..d...', '..d...bbBB...d...', '..d..........d...', '..d..........d...', '..d..........d...', '.d............d..', '.d............d..', '.h............h..']]],
      net: [[12, 10, ['.....D.........D.........', '..d.D.D.......D.D....d...', '.d.dD..D..bbbb..D.ddd.d..', '.d..d..bbbbbbbbbbdb...d..', '.d..Dd.bbpTpTpTpTpb...d..', 'd...D.dBTpToopToppT...d..', 'd...D..BBBBBTpTBBBBB...d.', 'd...D....BBBBBBBBD.h...d.', 'd...D...........D......d.', 'h...h...........h......h.']],
        [8, 7, ['...d.......d.....', '.dd.d.bbb.d.dd...', '.d..dbbbbbbbb.d..', 'd...dpTpTpTpTb.d.', 'd...BBTpTpTBBB.d.', 'd....BBBBBB.d..d.', 'h...h.......h..h.']]],
      shut: [[7, 5, ['..bbbb.........', '.bbbbbbbbbbb...', 'bbbbbbbbbbbbbb.', 'BBBBBBBBBBBBBB.', '.BBeBBBBBeBBB..']], [4, 3, ['.bbbbb...', 'bbbbbbbbb', 'BBeBBBeBB']]]
    }
  };
  TINY.backup.after = TINY.backup.snow; TINY.case.after = TINY.case.stand;
  function tiny(t, x, y, face) {
    const [ax, ay, rows] = t; fresh();
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const c = INK[rows[j][i]]; if (c === undefined) continue; const X0 = x + (i - ax) * face, Y0 = y + j - ay; if (X0 < 0 || Y0 < 0 || X0 >= sw || Y0 >= sh) continue; put(X0, Y0); code[Y0 * sw + X0] = c; }
    const ln = C(M.cloth, LINE); for (let Y1 = max(0, by0 - 1); Y1 < min(sh, by1 + 1); Y1++) for (let X1 = max(0, bx0 - 1); X1 < min(sw, bx1 + 1); X1++) if (!code[Y1 * sw + X1] && (inn(X1 - 1, Y1) || inn(X1 + 1, Y1) || inn(X1, Y1 - 1) || inn(X1, Y1 + 1))) code[Y1 * sw + X1] = ln;
  }

  /* ==================================================================== 6. DRAWING ONE
     o = { place, x, y, h, t, u, light, face, k, from }. from: -1 | 1, the side the fire is on (left out: the side it faces). A picture is drawn once
     and kept, so standing still costs one blit. It moves in steps, eight a second at most. Give it the same t and it stands still. */
  const KEEP = new Map(); let kept = 0; const ROOM = 5e6;                    // packed pixels it may keep
  const step5 = v => round(v * 2) / 2, wave = (t, secs, ph) => step5(sin(floor(t * 8) / 8 / secs * 2 * PI + (ph || 0)) * 0.99);
  /** how much there is of it round the point it stands on, in hundredths of its height: left, up, right, down */
  const REACHES = { backup: [66, 104, 66, 6], case: [58, 104, 58, 6], beam: [36, 22, 36, 82], glass: [52, 66, 58, 0], edge: [24, 54, 48, 18], out: [58, 112, 58, 6] };
  function draw1(who, g, o) {
    const h = max(6, round(o.h)), face = o.face < 0 ? -1 : 1, t = o.t || 0, L = o.light || 'dark', p = o.place, side = o.from || face, A = who === 'backup', still = p === 'shut' || p === 'asleep' || p === 'out';
    const sway = still ? 0 : A ? wave(t, p === 'ice' ? 3.2 : p === 'net' ? 7 : 5.2, p === 'ice' ? 0 : 0.0) : wave(t, 3.7, 0), k = p === 'glass' || p === 'shut' ? (o.k > 0.66 ? 1 : o.k > 0.2 ? 0.5 : 0) : 0, u = p === 'out' ? clamp(floor((o.u || 0) * 24) / 24, 0, 1) : 0;
    const drag = p === 'glass' && t > 0 ? min(7, floor((t % 6.5) * 2.2)) : 0, key = who + p + '|' + h + L + face + side + '|' + sway + '|' + k + '|' + u + '|' + drag;
    let s = KEEP.get(key);
    if (s) { KEEP.delete(key); KEEP.set(key, s); }
    else {
      const r = REACHES[p] || REACHES[who], e = 14, l = ceil(r[face > 0 ? 0 : 2] * h / 100) + e, up = ceil(r[1] * h / 100) + e, w = l + ceil(r[face > 0 ? 2 : 0] * h / 100) + e, tall = up + ceil(r[3] * h / 100) + (r[3] ? e : 0);
      open(w, tall, L, side);
      let small = h < 28 && TINY[who][p === 'out' ? (u < 0.27 ? 'shut' : u < 0.56 ? 'net' : 'stand') : p];
      if (small) tiny(small[h < 19 ? 1 : 0], l, up - (p === 'beam' || u < 0.72 ? 0 : round((u - 0.72) * 5.4 * h)) + (p === 'glass' ? 0 : 0) - (k ? 1 : 0) - 0, face); else (A ? backup : figCase)(p, l, up, h, face, { sway, k, u, drag });
      if (light === 'dark' || light === 'fire' || (!A && h < 100 && (light === 'cam' || light === 'moon'))) rim();        // small, the black case needs an edge
      s = crop(l, up); while (kept > ROOM && KEEP.size) { const f = KEEP.keys().next().value; kept -= KEEP.get(f).buf.length; KEEP.delete(f); }
      KEEP.set(key, s); kept += s.buf.length;
    }
    g.spr(s, round(o.x), round(o.y));
  }
  /** the part of the sheet that has something on it, as a sprite that stands on ax, ay */
  function crop(ax, ay) {
    let x0 = sw, y0 = sh, x1 = 0, y1 = 0; for (let y = 0; y < sh; y++) for (let i = y * sw, x = 0; x < sw; x++, i++) if (code[i]) { if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; if (y < y0) y0 = y; y1 = y + 1; }
    if (x1 <= x0) return V6.make(1, 1, () => {});
    const s = V6.make(x1 - x0, y1 - y0, () => {}), t = LUT[light]; for (let y = y0, j = 0; y < y1; y++) for (let x = x0, i = y * sw + x0; x < x1; x++, i++, j++) { const c = code[i]; if (c) s.buf[j] = t[c]; }
    s.ax = ax - x0; s.ay = ay - y0; return s;
  }

  /* ==================================================================== 7. THE PORTRAITS
     Close, and it looks back. v 0: asleep, only a shape. The harder it tries, the nearer it is, and the less it keeps still. */
  function sheet(g, x, y) {
    const t = LUT[light], X0 = x + g.ox, a = max(0, g.cx0 - X0), b = min(sw, g.cx1 - X0), buf = g.buf;
    for (let j = 0; j < sh; j++) { const Y0 = y + j + g.oy; if (Y0 < g.cy0 || Y0 >= g.cy1) continue; const o = Y0 * g.W + X0, r = j * sw; for (let i = a; i < b; i++) { const c = code[r + i]; if (c) buf[o + i] = t[c]; } }
  }
  /** boards behind it, and the light on them. The two dark tones go into each other by dots, never by half */
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function wall(w, h, v) {
    const s = V6.make(w, h, () => {}), b = max(9, round(w / 6)), r = min(w, h) * (0.5 + v * 0.008), cx = w * 0.46, cy = h * 0.4, base = col(v ? NI[0] : NI[2]), seam = col(v ? NI[0] : NI[1]), l0 = col(P[0]), l1 = col(P[1]);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      if (x >= 5 && (x - 5) % b === 0) { s.buf[i] = seam; continue; } if (!v) { s.buf[i] = base; continue; }
      const dx = (x - cx) / r, dy = (y - cy) / (r * 0.88), d = Math.sqrt(dx * dx + dy * dy), q = (BAY[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
      s.buf[i] = d < 0.72 + q * 0.2 ? l1 : d < 0.95 + q * 0.3 ? l0 : base;
    }
    return s;
  }
  /** a portrait changes nine times a second at most; between two steps it is the same picture again */
  const FRAME = { a: null, c: null }, frameOf = (who, fn) => (g, w, h, t, v) => {
    const q = clamp(v || 0, 0, 20), n = q ? floor(t * 9) : 0, key = w + '|' + h + '|' + q + '|' + n; let f = FRAME[who];
    if (!f || f.key !== key) { const same = f && f.w === w && f.h === h && f.v === q; f = FRAME[who] = { key, w, h, v: q, wall: same ? f.wall : wall(w, h, q), pic: same ? f.pic : V6.make(w, h, () => {}) }; f.pic.buf.set(f.wall.buf); fn(f.pic, w, h, n / 9 + 0.01, q); }
    g.blit(f.pic, 0, 0);
  };
  const twitch = (t, v) => { const s = floor(t * 9), a = V6.hash(s, 3, 7); return v > 0 && a < 0.02 + v * 0.011 ? (V6.hash(s, 5, 1) - 0.5) * 2 : 0; };
  const COLLAR = curve([-8, 90.6, -5, 93, 0, 94, 5.4, 93, 8.4, 90.6, 8, 80, 0, 72, -7.6, 80], { n: 3 });
  function portraitA(g, w, h, t, v) {
    const q = v / 20, s = v ? wave(t, 5 - q * 2) : 0, z = twitch(t, v), m = min(w * 1.12, h), k = m * lerp(0.0205, 0.0335, q); open(w, h, v ? 'beam' : 'dark', 1, true);
    const f = root(w * 0.5, h * lerp(0.44, 0.5, q) + 82 * k, k, 1);
    jersey(f, [-4, 95.4, -7.6, 94, -10, 91.4, -16, 89.4, -22.6, 85, -24, 78, -22, 60, -20, 40, 20, 40, 22, 60, 24, 78, 23.4, 84, 17, 88.6, 10.6, 91, 8, 94, 4.6, 95.4], { folds: [[-10, 86, -8, 62], [-15, 85, -12.6, 62], [10, 86, 8, 60], [15.4, 84, 13.4, 61]], crest: [0, 62, 0] });
    if (q < 0.3) { sleeve(f, [-21.6, 81], [-28, 60], [-27, 34], 8, 6.6, 6); sleeve(f, [22.4, 80], [29, 60], [28, 34], 8, 6.6, 6); }
    fill(f, COLLAR, VOID, true);
    if (v) head(f, 0.4 + z, 81.6, 19, -13 + s * 2 + z * 9 + q * 4, 6 - q * 6 + z * 10, 12 - q * 12, s); else head(f, 1.6, 78, 18.6, -20, 10, 46, 0);
    if (q > 0.6) palm(at(f, 13.6 + z, 56 + (q - 0.6) * 12, -16 + s * 3 + z * 8, 17));
    if (!v) rim(); sheet(g, 0, 0);
  }
  function portraitC(g, w, h, t, v) {
    const q = v / 20, s = v ? wave(t, 3.7 - q) : 0, z = twitch(t, v), m = min(w * 1.05, h), k = m * lerp(0.0142, 0.0205, q); open(w, h, v ? 'beam' : 'dark', 1, true);
    const f = root(w * 0.5, h * 0.52 + 70 * k, k, 1), a = (v ? lerp(7, 30, q) : 0) + abs(z) * 8 + s * 1.5, l = [[[-2, 44], [-17, 66], [-24, 5]], [[3, 44], [19, 64], [26, 6]], [[-4, 42], [-30 + s, 57], [-40, 0]], [[4, 42], [31 + s, 55], [40, 0]]];
    if (q > 0.45) { l[2] = [[-4, 42], [-29, 58 + s], [-31 - z * 2, 88]]; l[3] = [[4, 42], [30, 56 - s], [33 + z * 2, 86]]; }
    if (v) legs(f, l, 0, 2); chest(f, 0, 39, -4 + s * 1.5 + z * 5, 60, a, { t: s }); if (v) legs(f, l, 2, 4);
    if (!v) rim(); sheet(g, 0, 0);
  }

  /* ==================================================================== 8. THE JUMPSCARES
     The whole screen, over the dark room. Each one is four drawings, about fourteen pictures a second: it stands there, it comes, it is all you see,
     and then you are inside it. */
  const SECS = 1.1, RATE = 14; let last = '', lastGen = -1;
  const jerk = (n, a) => [(V6.hash(n, 11, 3) - 0.5) * 2 * a, (V6.hash(n, 17, 9) - 0.5) * 2 * a];
  /** which drawing it is; the ones between two steps are the last one again */
  const scare = (who, fn) => (g, u, t, W0, H0) => {
    const mv = V6.motion !== false, n = mv ? floor(clamp(u, 0, 0.999) * SECS * RATE + 1e-6) : 0, key = who + n + '|' + (mv ? 1 : u) + '|' + W0 + '|' + H0;
    if (key !== last || gen !== lastGen) { open(W0, H0, 'flash', 1, true); fn(mv ? n / (SECS * RATE) : u, n, mv ? (n & 1 ? 1 : -1) : 1, W0, H0, mv); last = key; lastGen = gen; }
    sheet(g, 0, 0);
  };
  function scareA(u, n, odd, W0, H0, mv) {
    /* as soon as the cage fills the picture a jolt lasts three drawings: bars that jump back and forth fourteen times a second would flash. It keeps growing in between */
    const near = u >= 0.2, m3 = near ? min(4, floor(n / 3)) : n, big = min(H0, W0 * 1.22), j = mv ? jerk(m3, big * (near ? 0.011 : 0.016)) : [0, 0]; if (near && mv) odd = m3 & 1 ? 1 : -1;
    if (u < 0.2) {        // at the window, both arms up
      const e = u * 5, k = big * (0.0068 + e * 0.0012), f = root(W0 / 2 + j[0], H0 * 0.5 + 66 * k + j[1] * 0.5, k, 1);
      skate(f, -13, 0, -1); skate(f, 13, 0, 1); thighs(f, [-8, 50, 8, 50, 8, 32, 0.6, 42, -7, 32]); pad(f, 12.6, 3, 5.6, 45, 10.8, 1); pad(f, -12.6, 3, -5.6, 45, 10.8, -1);
      stick(at(f, -37, 108, 118 + odd * 2), 44, 22, 1);
      jersey(f, [-5, 92, -14, 93, -22, 90, -21, 80, -14.6, 70, -9.6, 60, -9, 53, -12, 41, -8, 44, -4.6, 39, -0.6, 43, 3.4, 38, 7, 43.4, 12, 40, 8.6, 53, 9.8, 60, 15, 69, 21.4, 79, 22.4, 89, 14, 93, 5, 92], { folds: [[-12, 88, -8, 62], [12, 88, 8, 60], [-3, 54, -3.6, 42], [3.4, 55, 4.6, 41]], crest: [0, 64, 0] });
      sleeve(f, [-19.4, 87], [-34, 82], [-37, 104], 8, 6.6, 5.6); sleeve(f, [20, 87], [35, 80], [37, 102], 8, 6.6, 5.6); blocker(at(f, -37, 102, 8, 19), -1); palm(at(f, 37, 101, -10 + odd * 2, 25));
      fill(f, [-6.6, 90.6, 6.6, 90.6, 7.4, 87, 6, 78, -6, 78, -7.4, 87], VOID, true); head(f, 0.5, 84, 19.6, -12 + odd, 4, 2, odd);
    } else if (u < 0.42) {        // over you, the glove first
      const e = (u - 0.2) / 0.22, k = big * lerp(0.0152, 0.0205, e), f = root(W0 / 2 + j[0], H0 * 0.47 + 78 * k + j[1], k, 1);
      jersey(f, [-6, 95, -20, 96, -31, 90, -32, 74, -24, 52, -22, -30, 22, -30, 24, 52, 32, 74, 31, 90, 20, 96, 6, 95], { folds: [[-20, 90, -14, 56], [20, 90, 14, 56], [-6, 58, -8, 36], [6, 58, 8, 36]], crest: [0, 52, 0] });
      sleeve(f, [-28, 86], [-44, 66], [-34, 48], 12, 11, 10); blocker(at(f, -34, 50, 24 + odd * 2, 27), -1);
      fill(f, [-10, 94, 10, 94, 11.4, 90, 10.4, 79, 6, 72, -6, 72, -10.4, 79, -11.4, 90], VOID, true); head(f, -1, 80, 24, 12 + odd * 2, 0, -4, odd);
      sleeve(f, [28, 86], [42, 64], [32, 58], 12, 12, 11); palm(at(f, 31, 56, 8 + odd * 3, lerp(36, 46, e)));
    } else if (u < 0.76) {        // its face
      const e = (u - 0.42) / 0.34, m = min(H0, W0 * 1.5) * lerp(1.14, 1.36, e), f = at(root(W0 / 2 + j[0], H0 * 0.47 + j[1], 1, 1), 0, 0, (odd > 0 ? -9 : -4) + (mv ? 0 : -2), m), c = root(W0 / 2 + j[0] * 0.5, H0 * 0.5 + big * 0.62, big * 0.012, 1);
      jersey(c, [-20, 74, -48, 70, -76, 56, -90, -20, 90, -20, 76, 56, 48, 70, 20, 74], { folds: [[-40, 66, -34, 10], [40, 66, 34, 10], [-58, 60, -56, 10], [58, 60, 56, 10]] });
      guard(at(f, 0.01, -0.4), 6 + odd * 5); mask(f, odd * 2, odd > 0 ? 1 : 5, { bent: true });
      palm(at(c, 66 + odd, -4, 20 + odd * 3, 60)); blocker(at(c, -66 - odd, -6, -24 + odd * 2, 56), -1);
    } else {        // through the bars: there is nothing in there
      const e = (u - 0.76) / 0.24, m = max(min(H0, W0 * 1.4), W0 * 0.6) * lerp(1.72, 2.7, e), f = at(root(W0 / 2 + j[0] * 1.6, H0 * 0.5 + j[1] * 1.6 + m * -0.03, 1, 1), 0, 0, 10 + odd * 4, m); code.fill(VOID, 0, sw * sh);
      mask(f, odd * 1.5, -3, { bent: true });
    }
  }
  /** the mouth from the front. gap 0 .. 1: how far it is open; tilt in degrees. [where a tooth stands -1 .. 1, how long it is] */
  const TW = [[-0.96, 0.8], [-0.82, 1.1], [-0.69, 0.6], [-0.53, 1.35], [-0.38, 0.8], [-0.25, 1.5], [-0.1, 0.7], [0.05, 1.2], [0.17, 0.65], [0.32, 1.55], [0.46, 0.75], [0.6, 1.2], [0.75, 0.7], [0.88, 1.3], [1, 0.8]];
  function jaws(W0, H0, gap, n, j, tilt) {
    const f = at(root(W0 / 2 + j[0], H0 / 2 + j[1], 1, 1), 0, 0, tilt), a = W0 * 0.6, hh = H0 / 2, T = clamp(hh * 0.06, 4, 24), odd = n & 1 ? 1 : -1, tall = H0 > W0 * 1.2;
    const up = x => hh * (0.05 + 0.8 * gap) * (1 - 0.42 * pow4(x)) + hh * 0.05 * sin(x * 5 + 1) * gap, dn = x => -hh * (0.05 + 0.84 * gap) * (1 - 0.34 * pow4(x + 0.06)) + hh * 0.04 * sin(x * 4) * gap;
    const band = (fn, d0, d1) => { const p = []; for (let i = 0; i <= 26; i++) { const x = (i - 13) / 10; p.push(x * a, fn(clamp(x, -1.05, 1.05)) + d0); } for (let i = 26; i >= 0; i--) { const x = (i - 13) / 10; p.push(x * a, fn(clamp(x, -1.05, 1.05)) + d1); } return p; };
    const deep = (k, dx) => { const p = []; for (let i = 0; i < 32; i++) { const q = i / 16 * PI, x = cos(q), y = sin(q), w = 1 + 0.035 * sin(q * 5 + 1); p.push((x * k * w + dx) * a, (y > 0 ? up(x * 0.8) * y : -dn(x * 0.8) * y) * k * w); } return p; };
    /* the lining: it is quilted, and it goes back until there is no light */
    fresh(); add(f, [-W0, H0, W0, H0, W0, -H0, -W0, -H0]); seal(M.plush, 4, 0, 0, false); fill(f, deep(0.9, 0), C(M.plush, 3)); fill(f, deep(0.74, 0.01), C(M.plush, 2));
    const q = max(12, round(hh * 0.13)); for (let i = -16; i <= 16; i++) { mark(f, i * q * 1.4 - H0, -H0, i * q * 1.4 + H0, H0, C(M.plush, 1)); mark(f, i * q * 1.4 - H0, H0, i * q * 1.4 + H0, -H0, C(M.plush, 1)); }
    fill(f, deep(0.58, 0.02), C(M.plush, 1)); for (const s of [-1, 1]) { const x = s * a * 0.4; fill(f, [x * 1.16 - T, hh * 1.2, x * 1.16 + T, hh * 1.2, x * 0.8 + T * 0.6, 0, x * 0.8 - T * 0.6, 0], C(M.shell, 1)); }
    fill(f, deep(0.46, 0.03), VOID);
    /* what is left of the four strings */
    const w = T * 0.07 > 1 ? 2 : 1, S4 = [[-0.17, 0.5, 14], [-0.06, 2, 0], [0.06, 0.8, -18], [0.18, 0.34, 20]];
    for (const [x, l, c] of S4) { const x0 = x * a, y0 = up(x), y1 = dn(x), y = max(y1, y0 - l * hh * gap); mark(f, x0, y0, x0 + odd * c * 0.1, y, C(M.hair, 3), w); if (y > y1) { const d = odd * T * 0.4 + c * hh * 0.004; mark(f, x0 + odd * c * 0.1, y, x0 + d, y - T, C(M.hair, 2), w); mark(f, x0 + d, y - T, x0 + d * 2.6, y - T * 0.6, C(M.hair, 2), w); mark(f, x0, y1, x0 - d, y1 + T * 3, C(M.hair, 1), w); mark(f, x0 - d, y1 + T * 3, x0 - d * 2.4, y1 + T * 3.4, C(M.hair, 1), w); } }
    /* the teeth, and over them the two jaws: when it shuts, each row goes behind the other rim */
    const teeth = (fn, d) => { for (let i = 0; i < TW.length; i++) { const t = TW[d > 0 ? TW.length - 1 - i : i], x = tall ? t[0] * 1.5 : t[0] + (d > 0 ? 0.035 : 0); if (abs(x) > 1) continue; const y = fn(x) - d * T * 0.3, l = min(hh * 0.4, a * 0.4) * t[1], p = T * (0.8 + 0.5 * t[1]), c = at(f, x * a, y, (V6.hash(i, d > 0 ? 1 : 2, 5) - 0.5) * 17, 1); if (d < 0) c.d = -c.d, c.b = -c.b;
      fresh(); add(c, [-p / 2, 0, p / 2, 0, p * 0.36, l * 0.45, p * 0.1, l, -p * 0.02, l, -p * 0.34, l * 0.4]); seal(M.tooth, 3, p * 0.2, p * 0.4); if (l > 40) mark(c, p * 0.1, l * 0.2, p * 0.04, l * 0.5, C(M.tooth, 1));
      fresh(); add(c, [-p * 0.66, -T * 0.3, p * 0.66, -T * 0.3, p * 0.58, T * 0.75, -p * 0.58, T * 0.75]); seal(M.steel, 1, p * 0.2, p * 0.3); } };
    teeth(dn, 1); teeth(up, -1);
    fresh(); add(f, band(up, 0, H0 * 1.3)); seal(M.shell, 2, 0, T * 1.6); if (T > 8) { mark(f, -a * 0.5, up(-0.5) + T * 2.6, -a * 0.2, up(-0.2) + T * 2.2, C(M.shell, 3)); mark(f, a * 0.2, up(0.2) + T * 2, a * 0.34, up(0.34) + T * 2.3, C(M.shell, 0)); }
    fresh(); add(f, band(dn, 0, -H0 * 1.3)); seal(M.shell, 1, T * 0.6, 0);
    for (const x of [-0.5, 0.36]) { const c = at(f, x * a, dn(x) - T * 2.2); fresh(); add(c, [-T * 1.5, T, T * 1.5, T, T * 1.5, -T, -T * 1.5, -T]); seal(M.brass, 2, T * 0.3, T * 0.3); mark(c, -T * 0.7, 0, T * 0.7, 0, C(M.brass, 0), T * 0.2); }
    fresh(); add(f, band(up, 0, T)); seal(M.brass, 2, T * 0.25, T * 0.35); fresh(); add(f, band(dn, 0, -T)); seal(M.brass, 3, T * 0.25, T * 0.35);
  }
  const pow4 = x => { x *= x; return x * x; };
  function scareC(u, n, odd, W0, H0, mv) {
    const big = min(H0, W0 * 1.25), j = mv ? jerk(n, big * 0.016) : [0, 0];
    if (u < 0.2) {        // it stands up and opens
      const e = u / 0.2, k = big * lerp(0.0086, 0.0102, e), f = root(W0 / 2 + j[0], H0 * 0.5 + 50 * k + j[1], k, 1), l = [[[-2, 44], [-17, 58], [-22, 3]], [[3, 44], [18, 57], [23, 4]], [[-5, 43], [-31, 62 + odd], [-47, 98 - odd * 3]], [[5, 43], [32, 60 - odd], [49, 96 + odd * 3]]];
      legs(f, l, 0, 2); chest(f, 0, 39, odd, 60, lerp(12, 46, e), { t: odd }); legs(f, l, 2, 4);
    } else if (u < 0.42) {        // it throws itself: one long jaw over you, one under
      const e = (u - 0.2) / 0.22, k = big * lerp(0.0165, 0.024, e), wide = W0 > H0, f = root(W0 * (wide ? 0.33 : 0.5) + j[0], H0 * (wide ? 0.55 : 0.78) + j[1], k, 1), r = wide ? -84 + odd * 2 : -14 + odd * 2, l = wide ? [[[5, 6], [-13, 28], [-30, -8]], [[9, 8], [17, 40], [40, 46]], [[4, -4], [-16, -20], [-10, -46]], [[12, -5], [26, -25], [48, -27]]] : [[[-3, 6], [-22, 22], [-26, -20]], [[4, 6], [22, 20], [28, -18]], [[-4, 4], [-26, 6], [-22, 36]], [[4, 4], [27, 4], [24, 40]]];
      legs(f, l, 0, 2); chest(f, 0, 0, r, lerp(58, 64, e), 58, { t: odd }); legs(f, l, 2, 4);
    } else {        // the mouth, and then it shuts
      const gap = u < 0.76 ? lerp(0.7, 1, (u - 0.42) / 0.34) : clamp(1 - (u - 0.76) / 0.17, 0, 1); jaws(W0, H0, gap, n, j, mv ? odd * 2.6 - 4 : -4);
      if (u < 0.76) { const f = root(W0 / 2 + j[0], H0 / 2 + j[1], big * 0.01, 1), r = W0 / big * 50; bow(f, [-r * 1.3, 54], [-r * 0.84, 8 + odd * 2], [-r * 0.6, -50], 3); bow(f, [r * 1.34, 40], [r * 0.9, -2 - odd * 2], [r * 0.68, -56], 3); }
    }
  }

  /* ==================================================================== 9. TO THE CORE */
  const defs = {
    backup: { draw: (g, o) => draw1('backup', g, o), portrait: frameOf('a', portraitA), scare: { secs: SECS, frame: scare('a', scareA) } },
    case: { draw: (g, o) => draw1('case', g, o), portrait: frameOf('c', portraitC), scare: { secs: SECS, frame: scare('c', scareC) } }
  };
  for (const k in defs) if (px.figure) px.figure(k, defs[k]); else (px.defs = px.defs || {})[k] = defs[k];
})();
