'use strict';
/* v6 · night-px-b.js: two of Night Shift's figures as pixel drawings, the Brace and the Resurfacer (night-px.js says how they are called).

   How they are drawn. A figure is painted part by part, from the back to the front, on a sheet of codes (which stuff, how light), and every part gets
   its own dark line one pixel wide. The light then gives the codes their colors, and the finished picture is kept until the next step of its movement,
   ten times a second. Up to about 60 pixels tall both have a shape of their own, made of single pixels, instead of a smaller copy.

   The Brace       'stand' 'floor' 'path' (u: it limps with it) 'door' 'face' 'after'
   The Resurfacer  'rink' (u: a lap) 'roof' (u: the pipe comes out of the tank and over) 'chimney' (u: how far down) 'after'
   V6.night.px.defs.resurfacer.lap(u) -> { x: -1 .. 1, z: 0 (far) .. 1 (near), face }: a lap that fits its wheels. */
(function () {
  const V6 = window.V6 = window.V6 || {}, N = V6.night = V6.night || {}, px = N.px = N.px || {};
  px.defs = px.defs || {}; px.figure = px.figure || function (id, def) { px.defs[id] = def; };
  const P = V6.PAL, col = V6.col, hash = V6.hash, clamp = V6.clamp, lerp = V6.lerp, PI = Math.PI;
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, span = (v, a, b) => clamp((v - a) / (b - a), 0, 1);

  /* ==================================================================== the stuffs, in every light
     five tones: 0 a crease, 1 the side away, 2 the body, 3 the lit side, 4 an edge that catches the light. The same steps as px.light */
  const pl = P.plum, sl = P.slate, fl = P.flame, gr = P.groton, wd = P.wood, sk = P.skin, tp = P.topic, ld = P.ladder.night, DU = P.sky.dusk.sky;
  const NIGHT = [ld[0], ld[0], sl[0], sl[1], sl[2]];
  const STUFF = {
    //        dark                                 moon                                        beam                                        fire                                     cam
    line:  [[ld[0], sl[5], ld[0], sl[1], sl[6]], [ld[0], sl[6], ld[0], sl[1], sl[7]],         [P.deep, P.deep, sl[0], pl[1], pl[4]],       [ld[0], fl[3], ld[0], pl[1], fl[4]],     [pl[0], pl[0], sl[0], pl[1], pl[3]]],
    pale:  [[ld[0], ld[0], sl[0], sl[1], sl[3]], [sl[1], sl[2], sl[4], sl[5], sl[7]],         [sl[3], sl[5], sl[7], sl[8], sl[9]],         [pl[0], pl[1], pl[2], pl[4], DU[4]],     [sl[2], sl[4], sl[6], sl[7], sl[9]]],
    white: [[ld[0], sl[0], sl[1], sl[1], sl[3]], [sl[1], sl[2], sl[4], sl[6], sl[8]],         [pl[2], pl[4], pl[6], pl[7], fl[5]],         [pl[0], pl[1], pl[2], wd[3], DU[4]],     [pl[2], pl[3], pl[5], pl[6], pl[7]]],
    steel: [NIGHT,                               [sl[0], sl[1], sl[2], sl[4], sl[6]],         [sl[1], sl[3], sl[5], sl[7], sl[9]],         [ld[0], pl[0], pl[1], pl[3], fl[3]],     [sl[1], sl[2], sl[4], sl[6], sl[8]]],
    dark:  [NIGHT,                               [ld[0], sl[0], sl[1], sl[2], sl[4]],         [pl[0], pl[1], pl[2], pl[3], pl[4]],         [ld[0], pl[0], pl[0], pl[1], wd[2]],     [pl[0], pl[1], pl[2], pl[3], pl[4]]],
    tin:   [NIGHT,                               [ld[0], pl[0], pl[1], pl[2], pl[4]],         [pl[0], wd[0], wd[1], wd[2], wd[4]],         [ld[0], pl[0], wd[0], wd[1], DU[3]],     [pl[0], wd[0], wd[1], wd[2], wd[4]]],
    pad:   [NIGHT,                               [ld[0], pl[0], pl[1], pl[2], pl[3]],         [wd[0], wd[1], wd[2], wd[3], wd[4]],         [ld[0], pl[0], wd[0], wd[1], wd[3]],     [wd[0], wd[1], wd[2], wd[3], wd[4]]],
    red:   [[ld[0], sl[0], P.flameDeep, P.flameDeep, gr[0]], [pl[0], P.flameDeep, gr[0], gr[1], gr[2]], [gr[0], gr[1], gr[2], gr[3], gr[4]], [pl[0], P.flameDeep, gr[0], gr[2], fl[3]], [gr[0], gr[1], gr[2], gr[3], gr[4]]],
    teal:  [[ld[0], sl[0], tp.research[0], tp.research[0], tp.research[1]], [sl[0], tp.research[0], tp.research[0], tp.research[1], tp.research[2]], [tp.research[0], tp.research[0], tp.research[1], tp.research[2], tp.research[3]], [ld[0], pl[0], tp.research[0], tp.research[1], tp.research[2]], [tp.research[0], tp.research[0], tp.research[1], tp.research[2], tp.research[3]]],
    hull:  [NIGHT,                               [ld[0], sl[1], tp.rink[0], tp.rink[0], tp.rink[1]], [sl[1], tp.rink[0], tp.rink[1], tp.rink[2], tp.rink[3]], [ld[0], pl[0], sl[1], tp.rink[0], fl[3]], [sl[1], tp.rink[0], tp.rink[1], tp.rink[2], tp.rink[3]]],
    ice:   [[ld[0], sl[1], sl[2], sl[4], sl[6]], [sl[1], sl[3], sl[5], sl[7], sl[9]],         [tp.rink[1], tp.rink[2], tp.rink[3], sl[9], P.white], [pl[1], pl[2], pl[4], DU[4], fl[5]],     [tp.rink[1], tp.rink[2], sl[7], sl[8], sl[9]]],
    maw:   [[ld[0], ld[0], ld[1], P.flameDeep, P.flameDeep], [ld[0], pl[0], P.flameDeep, gr[0], gr[1]], [pl[0], P.flameDeep, gr[0], fl[0], fl[1]], [ld[0], pl[0], P.flameDeep, gr[0], fl[1]], [pl[0], P.flameDeep, gr[0], fl[0], fl[1]]],
    tire:  [NIGHT,                               [ld[0], sl[0], sl[1], sl[2], sl[4]],         [sl[0], sl[1], sl[2], sl[3], sl[5]],         [ld[0], sl[0], pl[0], pl[1], wd[3]],     [sl[0], sl[1], sl[2], sl[3], sl[4]]],
    rust:  [NIGHT,                               [ld[0], pl[0], wd[0], wd[1], pl[4]],         [wd[0], wd[1], wd[3], wd[4], sk[2]],         [ld[0], pl[0], wd[1], wd[3], fl[4]],     [wd[0], wd[1], wd[3], wd[4], sk[2]]]
  };
  /* what burns has its own color in every light: from the tin round a bulb to the wire in it */
  const GLOW = [wd[0], wd[1], wd[2], wd[3], sk[1], sk[2], sk[3], fl[5]];
  const NAMES = Object.keys(STUFF), LIGHTS = ['dark', 'moon', 'beam', 'fire', 'cam'], M = {}, LUT = {}, FIRE = 'glow';
  NAMES.forEach((k, i) => { M[k] = (i + 1) << 3; }); M[FIRE] = (NAMES.length + 1) << 3;
  LIGHTS.forEach((l, j) => { const t = LUT[l] = new Uint32Array(256); NAMES.forEach((k, i) => STUFF[k][j].forEach((c, q) => { t[((i + 1) << 3) + q] = col(c); })); GLOW.forEach((c, q) => { t[M[FIRE] + q] = col(c); }); });
  LUT.black = new Uint32Array(256).fill(col(ld[0])); LUT.black[0] = 0;
  /* the same light one step weaker: what stands outside its pool */
  const DIM = {}; for (const l in LUT) { const t = LUT[l], d = DIM[l] = t.slice(); for (let i = 16; i < M[FIRE]; i++) if (i & 7 && (i & 7) < 5) d[i] = t[i - 1]; }
  const LINE = M.line, HOLE = M.line + 2;
  /* where the light comes from: x right, y down, z toward us; then what every side gets anyway */
  const SUN = { dark: [-0.72, -0.62, 0.3, 0], moon: [-0.72, -0.62, 0.3, 0], beam: [-0.3, -0.25, 0.92, -0.05], fire: [-0.93, 0.18, 0.3, -0.06], cam: [-0.5, -0.5, 0.7, 0.12], black: [0, 0, 1, 0] };
  let S = SUN.cam;
  const tone = (x, y, z) => { const d = x * S[0] + y * S[1] + z * S[2] + S[3]; return d < 0.22 ? 1 : d < 0.74 ? 2 : 3; };

  /* ==================================================================== the sheet */
  let LW = 0, LH = 0, C = new Uint8Array(0), K = new Uint16Array(0), id = 0, bx0 = 0, by0 = 0, bx1 = 0, by1 = 0, ux0 = 0, uy0 = 0, ux1 = 0, uy1 = 0;
  function sheet(w, h) {
    LW = w; LH = h; const n = w * h;
    if (C.length < n) { C = new Uint8Array(n); K = new Uint16Array(n); } else { C.fill(0, 0, n); K.fill(0, 0, n); }
    id = 0; ux0 = w; uy0 = h; ux1 = 0; uy1 = 0;
  }
  /* one part: whatever is painted between on() and off() is one shape with one line round it */
  function on() { id++; bx0 = LW; by0 = LH; bx1 = -1; by1 = -1; }
  function row(y, x0, x1, c, only) {                                                                    // the pixels x0 .. x1 - 1
    if (y < 0 || y >= LH) return; if (x0 < 0) x0 = 0; if (x1 > LW) x1 = LW; if (x1 <= x0) return; const r = y * LW;
    if (only) { for (let i = r + x0; i < r + x1; i++) if (K[i] === id) C[i] = c; return; }
    C.fill(c, r + x0, r + x1); K.fill(id, r + x0, r + x1); if (x0 < bx0) bx0 = x0; if (x1 - 1 > bx1) bx1 = x1 - 1; if (y < by0) by0 = y; if (y > by1) by1 = y;
  }
  const dot = (x, y, c, only) => row(Math.floor(y), Math.floor(x), Math.floor(x) + 1, c, only);
  function off(line) {
    if (bx1 < 0) return; const c = line === undefined ? LINE : line, x0 = Math.max(0, bx0 - 1), y0 = Math.max(0, by0 - 1), x1 = Math.min(LW - 1, bx1 + 1), y1 = Math.min(LH - 1, by1 + 1);
    if (c) for (let y = y0; y <= y1; y++) for (let x = x0, i = y * LW + x0; x <= x1; x++, i++) { if (K[i] === id) continue; if ((x > 0 && K[i - 1] === id) || (x < LW - 1 && K[i + 1] === id) || (y > 0 && K[i - LW] === id) || (y < LH - 1 && K[i + LW] === id)) { C[i] = c; K[i] = 0; } }
    if (x0 < ux0) ux0 = x0; if (y0 < uy0) uy0 = y0; if (x1 + 1 > ux1) ux1 = x1 + 1; if (y1 + 1 > uy1) uy1 = y1 + 1;
  }
  /* a filled polygon [x, y, x, y, ...]; only: just where this part is already */
  const XS = new Float64Array(64);
  function poly(p, c, only) {
    const n = p.length; let y0 = 1e9, y1 = -1e9; for (let i = 1; i < n; i += 2) { if (p[i] < y0) y0 = p[i]; if (p[i] > y1) y1 = p[i]; }
    y0 = Math.max(0, Math.ceil(y0 - 0.5)); y1 = Math.min(LH, Math.ceil(y1 - 0.5));
    for (let y = y0; y < y1; y++) {
      const m = y + 0.5; let k = 0, ax = p[n - 2], ay = p[n - 1]; for (let i = 0; i < n; i += 2) { const bx = p[i], by = p[i + 1]; if ((ay <= m) !== (by <= m) && k < 64) XS[k++] = ax + (m - ay) * (bx - ax) / (by - ay); ax = bx; ay = by; }
      for (let i = 1; i < k; i++) { const v = XS[i]; let j = i - 1; while (j >= 0 && XS[j] > v) { XS[j + 1] = XS[j]; j--; } XS[j + 1] = v; }
      for (let i = 0; i + 1 < k; i += 2) row(y, Math.ceil(XS[i] - 0.5), Math.ceil(XS[i + 1] - 0.5), c, only);
    }
  }
  /* a round thing: its middle goes to the nearest half pixel, so it is the same on all sides */
  function disc(cx, cy, rx, ry, c, only) { cx = Math.round(cx * 2) / 2; cy = Math.round(cy * 2) / 2; for (let y = Math.ceil(cy - ry - 0.5); y < cy + ry; y++) { const d = (y + 0.5 - cy) / ry; if (d * d >= 1) continue; const w = rx * Math.sqrt(1 - d * d); row(y, Math.round(cx - w), Math.round(cx + w), c, only); } }
  /* a line n pixels wide, every step of it the same: stands up -> n across, lies down -> n below each other. c(i, n): the color of its i-th thread */
  function brush(ax, ay, bx, by, n, c, only) {
    const dx = bx - ax, dy = by - ay, up = Math.abs(dy) >= Math.abs(dx), l = Math.max(1, Math.round(up ? Math.abs(dy) : Math.abs(dx))), o = n / 2;
    for (let i = 0; i <= l; i++) { const x = ax + dx * i / l, y = ay + dy * i / l; for (let j = 0; j < n; j++) { const k = typeof c === 'function' ? c(j, n) : c; if (up) dot(Math.round(x - o + 0.01) + j, y, k, only); else dot(x, Math.round(y - o + 0.01) + j, k, only); } }
  }
  /* a bar from a to b, lit as if it were round. inside a part */
  function bar(ax, ay, bx, by, wa, wb, m, lift) {
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1; let nx = dy / l, ny = -dx / l; const w = (wa + wb) / 2, q = lift || 0;
    if (w < 4.6) { const n = Math.max(1, Math.round(w)), up = Math.abs(dy) >= Math.abs(dx), sx = up ? 1 : 0, sy = up ? 0 : 1; brush(ax, ay, bx, by, n, (i, k) => { if (k === 1) return m + clamp(3 + q, 0, 4); const s = (i + 0.5) / k * 2 - 1; return m + clamp(tone(sx * s, sy * s, Math.sqrt(1 - s * s)) + q, 0, 4); }); return; }
    const quad = (s, e, c, only) => poly([ax + nx * wa * s, ay + ny * wa * s, bx + nx * wb * s, by + ny * wb * s, bx + nx * wb * e, by + ny * wb * e, ax + nx * wa * e, ay + ny * wa * e], c, only);
    const t = s => clamp(tone(nx * s, ny * s, Math.sqrt(1 - s * s)) + q, 0, 4); quad(-0.5, 0.5, m + t(0)); quad(-0.5, -0.24, m + t(-0.86), true); quad(0.24, 0.5, m + t(0.86), true);
  }
  function limb(a, b, wa, wb, m, lift, line) { on(); bar(a[0], a[1], b[0], b[1], wa, wb, m, lift); off(line); }
  /* the same through many points: cables, rods, fingers. w: at the start and at the end */
  function wire(p, wa, wb, m, lift, line) { on(); const n = p.length - 1; if (wa > 4.6) for (let i = 1; i < n; i++) { const a = lerp(wa, wb, i / n) * 0.48; disc(p[i][0], p[i][1], a, a, m + clamp(tone(0, 0, 1) + (lift || 0), 0, 4)); } for (let i = 0; i < n; i++) bar(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], lerp(wa, wb, i / n), lerp(wa, wb, (i + 1) / n), m, lift); off(line); }
  /* a curved blade: a point at its end, light along its upper edge. p: a few points, th: how thick it is in the middle */
  function fang(p, th, m, slot) {
    const l = curve(p, 6), n = l.length - 1, up = [], lo = [], hi = [], E = l[n], s = (E[1] - l[0][1]) * S[0] - (E[0] - l[0][0]) * S[1] > 0 ? 1 : -1; for (let i = 0; i <= n; i++) { const a = l[Math.max(0, i - 1)], b = l[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dx, dy) || 1, f = i / n, w = th / 2 * Math.min(1, 0.55 + f * 1.6) * (1 - Math.pow(f, 2.4)), nx = dy / q * s, ny = -dx / q * s; up.push(l[i][0] + nx * w, l[i][1] + ny * w); lo.unshift(l[i][0] - nx * w, l[i][1] - ny * w); hi.unshift(l[i][0] + nx * w * 0.35, l[i][1] + ny * w * 0.35); }
    on(); poly(up.concat(lo), m + 2); poly(up.concat(hi), m + 3, true); for (let i = 0; i + 3 < up.length; i += 2) brush(up[i], up[i + 1], up[i + 2], up[i + 3], 1, m + 4, true); if (slot && th > 9) { const e = i => l[Math.round(n * i)]; const a = e(0.3), b = e(0.55); brush(a[0], a[1], b[0], b[1], Math.max(1, Math.round(th * 0.16)), HOLE, true); } off();
  }
  /* a ball: three discs that move toward the light */
  function ball(x, y, r, m, lift) { on(); disc(x, y, r, r, m + 1 + (lift || 0)); if (r > 1.4) disc(x + S[0] * r * 0.24, y + S[1] * r * 0.24, r * 0.82, r * 0.82, m + 2 + (lift || 0), true); if (r > 2.6) disc(x + S[0] * r * 0.42, y + S[1] * r * 0.42, r * 0.44, r * 0.44, m + 3 + (lift || 0), true); off(); }
  const at = (a, b, u, v) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [a[0] + dx * u + dy / l * v, a[1] + dy * u - dx / l * v]; };

  /* is this a piece of a side, and not one step of a line that lies down? */
  const bare = (q, X) => C[q] === LINE && (X === 0 || !C[q - 1]);
  function side(q, X, Y) { return (Y > 0 && (bare(q - LW, X) || (X > 0 && bare(q - LW - 1, X - 1)) || (X < LW - 1 && bare(q - LW + 1, X + 1)))) || (Y < LH - 1 && (bare(q + LW, X) || (X > 0 && bare(q + LW - 1, X - 1)) || (X < LW - 1 && bare(q + LW + 1, X + 1)))); }
  const open = q => q >= 0 && C[q] === LINE && (q < LW || !C[q - LW]);
  function lies(q, X, Y) { return (X > 0 && (open(q - 1) || open(q - 1 - LW) || (Y < LH - 1 && open(q - 1 + LW)))) || (X < LW - 1 && (open(q + 1) || open(q + 1 - LW) || (Y < LH - 1 && open(q + 1 + LW)))); }
  /* on a small one only what is outside catches the light, not the gaps between its limbs */
  function free(q, X, Y, rim) { let l = true, u = rim === 1; for (let i = 1; i < 6; i++) { if (X - i >= 0 && C[q - i]) l = false; if (Y - i >= 0 && C[q - i * LW]) u = false; } return l || (u && X > 0 && !C[q - 1]); }
  /* the finished sheet as a sprite: the codes get their colors, and the line that faces the light becomes the rim. x, y: where the point it stands on is on the sheet */
  function lit(light, x, y, old, pool) {
    const w = Math.max(1, ux1 - ux0), h = Math.max(1, uy1 - uy0), t = LUT[light] || LUT.dark, rim = pool === 0 ? 0 : light === 'dark' || light === 'moon' ? 1 : light === 'fire' ? 2 : 0, far = h < 78;
    let s = old; if (!s || s.room.length < w * h) { s = V6.make(1, 1, () => {}); s.room = new Uint32Array(Math.ceil(w * h * 1.2)); }
    s.W = w; s.H = h; s.buf = s.room.subarray(0, w * h); s.cx1 = w; s.cy1 = h; const b = s.buf, weak = DIM[light] || DIM.dark, px0 = pool ? pool[0] - ux0 : 0, py0 = pool ? pool[1] - uy0 : 0, rx = pool ? 1 / pool[2] : 0, ry = pool ? 1 / pool[3] : 0;
    for (let j = 0; j < h; j++) for (let i = 0, q = (uy0 + j) * LW + ux0, d = j * w; i < w; i++, q++, d++) {
      let c = C[q];
      if (c === LINE && rim) { const X = ux0 + i, Y = uy0 + j, L = X > 0 ? C[q - 1] : 0, U = Y > 0 ? C[q - LW] : 0; if (far ? free(q, X, Y, rim) : (!L && side(q, X, Y)) || (rim === 1 && !U && lies(q, X, Y))) c = LINE + 1; }
      if (c && pool) { const a = (i - px0) * rx, e = (j - py0) * ry, l = Math.sqrt(a * a + e * e); b[d] = (l > 1 + V6.bay(i, j) * 0.09 ? weak : t)[c]; } else b[d] = c ? t[c] : 0;
    }
    s.ax = Math.round(x) - ux0; s.ay = Math.round(y) - uy0; return s;
  }
  /* the pictures that are kept: as many as can be on screen at once, and some more */
  const KEPT = []; let turn = 0;
  function kept(key, make) {
    let o = null; for (const k of KEPT) { if (k.key === key) { k.last = ++turn; return k.s; } if (!o || k.last < o.last) o = k; }
    if (KEPT.length < 14) { o = { s: null }; KEPT.push(o); } o.key = key; o.last = ++turn; o.s = make(o.s); return o.s;
  }

  /* ==================================================================== movement
     drawn ten times a second. A servo stays where it is, then it is somewhere else */
  const FPS = 10, step = t => (V6.motion ? Math.floor(t * FPS + 1e-6) / FPS : 0);                      // with motion off everything holds the pose it has at 0
  function servo(t, seed, rate, quick) { const x = t * rate + hash(seed, 3) * 9, i = Math.floor(x), f = clamp((x - i) / ((quick || 0.2) * rate), 0, 1), v = n => hash(n - (hash(n, seed + 5) > 0.55 ? 1 : 0), seed) * 2 - 1; return lerp(v(i), v(i + 1), smooth(f)); }
  function twitch(t, seed, every, len) { const x = t / every + hash(seed, 1), i = Math.floor(x), f = (x - i) * every - hash(i, seed) * every * 0.5; return f > 0 && f < len ? Math.sin(f / len * PI) : 0; }
  const wave = (t, seed) => Math.sin(t * 2.1 + seed) * 0.6 + Math.sin(t * 3.7 + seed * 2.3) * 0.4;

  /* ============================================================================ THE BRACE
     The knee exoskeleton from his own drawing, which has gone on growing: the same knee at every joint, cuffs for ribs, insoles for palms, and where the
     head of the person in it would be there is a lamp off a building site with one hot wire left in it. One leg came out short.
     A pose is in metres, 2.3 from the floor to the ring over its head, x to the right and y up. a: the side on the left of the picture, with the long leg. b: the short one */
  const TALL = 2.3;
  let ox = 0, oy = 0, sc = 1, fc = 1;                                                                  // where 0, 0 is on the sheet, pixels a metre, which way it looks
  const X = p => ox + p[0] * sc * fc, Y = p => oy - p[1] * sc, Q = p => [X(p), Y(p)], W = m => m * sc;

  /** the lamp from the front. c its middle, r its radius in pixels; look: where the bulb points, -1 .. 1; roll in degrees; on 0 .. 1 */
  const HOT = { hot: 1 }, WIRE = [[-0.24, 0.17, -0.25, -0.03, -0.13, -0.19, -0.02, -0.09, -0.08, 0.03], [0.07, -0.02, 0.17, -0.07, 0.15, 0.08, 0.23, 0.18]];
  function lamp(c, r, look, roll, glow, o) {
    o = o || {}; const a = roll * PI / 180 * fc, ca = Math.cos(a), sa = Math.sin(a), lx = look[0] * fc, ly = look[1];
    const T = (x, y, k) => { const d = k || 0; x *= fc; return [c[0] + (x * ca - y * sa) * r + lx * r * d, c[1] + (x * sa + y * ca) * r + ly * r * d]; }, F = (l, k, d) => { const p = []; for (let i = 0; i < l.length; i += 2) { const q = T(l[i] * k, l[i + 1] * k, d); p.push(q[0], q[1]); } return p; };
    const g = Math.round(glow * 4), G = M.glow, tin = M.tin;
    if (r < 3.2) {                                                                                    // far away: a dark round thing with one bright pixel in it
      on(); disc(c[0], c[1], r, r, tin + 1); off(); if (g > 0) { const q = [c[0] + lx * r * 0.3, c[1] + ly * r * 0.3]; on(); if (r > 1.9) { disc(q[0], q[1], r * 0.62, r * 0.62, G + clamp(g - 1, 0, 3)); } dot(q[0], q[1], G + 2 + g); if (r > 2.5) dot(q[0] - 1, q[1], G + 1 + g); off(0); } return;
    }
    const RIM = [-1, 0.02, -0.93, -0.38, -0.7, -0.72, -0.36, -0.95, 0.02, -1, 0.36, -0.9, 0.56, -0.66, 0.78, -0.56, 0.97, -0.22, 1, 0.12, 0.9, 0.46, 0.64, 0.77, 0.3, 0.95, -0.1, 1, -0.5, 0.88, -0.82, 0.57];
    on(); poly(F(RIM, 1), tin + 2); poly(F(RIM, 0.97, 0), tin + 2, true);                              // the shade's tin edge: light above, dark below
    { const up = F(RIM, 1); for (let i = 0; i < up.length; i += 2) { const j = (i + 2) % up.length, nx = (up[i] + up[j]) / 2 - c[0], ny = (up[i + 1] + up[j + 1]) / 2 - c[1], l = Math.hypot(nx, ny) || 1, t = tone(nx / l, ny / l, 0.2); poly([c[0], c[1], up[i], up[i + 1], up[j], up[j + 1]], tin + (t === 3 ? 4 : t), true); } }
    const e = r > 12 ? 0.86 : 0.8; poly(F(RIM, e, 0.05), HOLE, true); poly(F(RIM, e - 0.07, 0.07), G + (g ? 0 : 0), true);
    if (g > 1 && o.hot) { [[0.84, 1], [0.76, 2], [0.66, 3], [0.55, 4], [0.43, 5]].forEach(([k, q], i) => { if (q <= g + 1) poly(F(RIM, k, 0.05 + i * 0.045), G + q, true); }); }        // it looks straight at you
    else if (g > 0) { poly(F(RIM, 0.7, 0.12), G + Math.min(1, g), true); poly(F(RIM, 0.56, 0.17), G + Math.min(3, g), true); if (r > 5 && g > 2) poly(F(RIM, 0.42, 0.2), G + 4, true); if (g > 3 && r > 7) poly(F(RIM, 0.27, 0.22), G + 5, true); } else poly(F(RIM, 0.5, 0.14), G, true);
    /* the bulb: a glass with a hole in it, and the wire: it has burnt through, one end has sprung up and the other one hangs */
    const B = [-0.2, 0.36, -0.36, 0.14, -0.37, -0.12, -0.2, -0.34, 0.04, -0.38, 0.12, -0.2, 0.2, -0.3, 0.3, -0.1, 0.37, 0.1, 0.24, 0.32];
    if (r > 14) { const b = F(B, 1, 0.2), n = b.length / 2, w = r > 40 ? 2 : 1; for (let i = 0; i < n - 1; i++) { if (i === 8) continue; brush(b[i * 2], b[i * 2 + 1], b[i * 2 + 2], b[i * 2 + 3], w, i < 4 ? G + (g > 1 ? 5 : 2) : G + (g > 1 ? 3 : 1), true); } if (r > 24) { const k = [[0.04, -0.38, -0.08, -0.12], [-0.08, -0.12, -0.24, -0.02], [0.2, -0.3, 0.02, -0.02]]; for (const q of k) { const A = T(q[0], q[1], 0.2), E = T(q[2], q[3], 0.2); brush(A[0], A[1], E[0], E[1], 1, G + (g > 1 ? 4 : 1), true); } } }
    { const w = Math.max(1, Math.round(r * 0.07)), k = r > 9 ? 1 : 1.25; for (const e of [w + 2, w]) { if (e > w && !(g > 2 && r > 9)) continue; for (const f of WIRE) { const b = F(f, k, 0.2); for (let i = 0; i + 3 < b.length; i += 2) brush(b[i], b[i + 1], b[i + 2], b[i + 3], e, e > w ? HOLE : g > 0 ? G + 3 + g : G + 2, true); } } }
    off();
    /* what is left of the cage: two wires that go across, two that go down, and one that has come loose and points at you */
    if (o.cage === false) return; const w = Math.max(1, r * 0.075), s = M.steel, cur = l => { const p = []; for (let i = 0; i < l.length; i += 2) p.push(T(l[i], l[i + 1])); return p; };
    if (r > 6.5) { wire(cur([-0.42, -0.94, -0.42, -0.5, -0.32, 0, -0.44, 0.5, -0.46, 0.93]), w, w, s); if (r > 16) wire(cur([0.52, 0.86, 0.46, 0.5, 0.36, 0.12, 0.52, -0.16]), w, w * 0.8, s); if (r > 12) wire(cur([0.5, -0.74, 0.66, -0.5, 0.84, -0.42]), w, w, s); }
    wire(cur([-1.02, 0.12, -0.7, 0.18, -0.1, 0.38, 0.52, 0.28, 1.02, 0.12]), w, w, s); if (r > 16) wire(cur([-0.72, 0.62, -0.3, 0.74, 0.12, 0.76, 0.56, 0.68]), w, w, s);
  }
  /** a joint: the round housing of the knee with the cap of its motor. teal: the ring in it is green, as on the knee in the lab */
  function joint(c, r, teal) {
    if (r < 1.3) { on(); dot(c[0], c[1], M.steel + 3); off(0); return; }
    if (r < 2.6) { on(); disc(c[0], c[1], r, r, M.steel + 2); dot(c[0] - 1, c[1] - 1, M.steel + 4, true); off(); return; }
    on(); disc(c[0], c[1], r, r, M.dark + 1); disc(c[0] + S[0] * r * 0.22, c[1] + S[1] * r * 0.22, r * 0.84, r * 0.84, M.dark + 3, true); disc(c[0], c[1], r * 0.7, r * 0.7, M.dark + 2, true);
    { const n = r > 8 ? 14 : 8, q = []; for (let i = 0; i <= n; i++) { const a = PI * lerp(0.92, 1.72, i / n), R = r - 0.7; q.push(c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R); } if (S[2] < 1) for (let i = 0; i < n; i++) brush(q[i * 2], q[i * 2 + 1], q[i * 2 + 2], q[i * 2 + 3], 1, M.steel + 4, true); }
    if (r > 4) { if (teal) disc(c[0], c[1], r * 0.5, r * 0.5, M.teal + (r > 7 ? 2 : 3), true); if (teal) disc(c[0], c[1], r * 0.36, r * 0.36, M.dark + 1, true); const q = r * (teal ? 0.24 : 0.36); brush(c[0] - q, c[1] + q * 0.8, c[0] + q, c[1] - q * 0.8, r > 9 ? 2 : 1, HOLE, true); if (r > 9) brush(c[0] - q, c[1] + q * 0.8 + 1, c[0] + q, c[1] - q * 0.8 + 1, 1, M.steel + 2, true); } off();
  }
  /** half a rod: the two rods of a limb, with light between them. a, b its joints; o: how far out the strong one is, i: how far in the thin one is; side -1 | 1 */
  function rods(a, b, o, i, wo, wi, side) { const s = side * fc * (b[1] >= a[1] ? 1 : -1); limb(at(a, b, 0, -i * s), at(a, b, 1, -i * s * 0.8), wi, wi, M.steel, -1); limb(at(a, b, 0, o * s), at(a, b, 1, o * s * 0.9), wo, wo, M.steel); }
  /** a cuff on the bars from a to b, from u0 to u1 of the way: a printed shell with a lip, two long windows, a strap */
  function cuff(a, b, u0, u1, w0, w1, o) {
    o = o || {}; const w = (w0 + w1) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]) * (u1 - u0), m = M.white, of = o.off || 0, R = (u, v) => at(a, b, u0 + (u1 - u0) * u, v * lerp(w0, w1, u) + of), F = l2 => { const p = []; for (let i = 0; i < l2.length; i += 2) { const q = R(l2[i], l2[i + 1]); p.push(q[0], q[1]); } return p; };
    if (w < 4.6) { limb(at(a, b, u0, of), at(a, b, u1, of), Math.max(2, w0), Math.max(1, w1), m, o.lift || 0); return; }
    const d = at(a, b, 0, 1), nx = d[0] - a[0], ny = d[1] - a[1], t = s => clamp(tone(nx * s, ny * s, Math.sqrt(1 - s * s)) + (o.lift || 0), 0, 4), dip = clamp(w / l * 0.2, 0, 0.16); on();
    poly(F([-0.03, -0.5, dip * 0.8, -0.28, dip, 0, dip * 0.8, 0.28, -0.03, 0.5, 0.98, 0.5, 1.04, 0.2, 1.04, -0.2, 0.98, -0.5]), m + t(0)); poly(F([-0.3, -0.6, -0.3, -0.2, 1.3, -0.24, 1.3, -0.6]), m + t(-0.86), true); poly(F([-0.3, 0.2, -0.3, 0.6, 1.3, 0.6, 1.3, 0.24]), m + t(0.86), true);
    if (o.crack && w > 9) poly(F([0.98, 0.1, 0.8, 0.16, 0.86, 0.3, 0.66, 0.36, 0.72, 0.6, 1.2, 0.6, 1.2, 0.05]), HOLE, true);            // a piece has broken out of this one
    if (w > 7) {
      if (!o.plain) for (const v of w > 12 ? [-0.19, 0.15] : [0]) { const k = w > 12 ? 0.095 : 0.13; poly(F([0.3, v - k, 0.24, v, 0.3, v + k, 0.64, v + k * 0.9, 0.7, v, 0.64, v - k * 0.9]), HOLE, true); if (w > 18) { const A = R(0.3, v + k), B = R(0.62, v + k * 0.9); brush(A[0], A[1], B[0], B[1], 1, m + 4, true); } }
      if (o.strap) poly(F([0.79, -0.6, 0.83, 0, 0.79, 0.6, 0.91, 0.6, 0.95, 0, 0.91, -0.6]), M.teal + 2, true);
      const L = [R(-0.03, -0.46), R(dip * 0.8, -0.28), R(dip, 0), R(dip * 0.8, 0.28), R(-0.03, 0.46)]; for (let i = 0; i < 4; i++) brush(L[i][0], L[i][1] + 0.5, L[i + 1][0], L[i + 1][1] + 0.5, 1, m + 4, true);
      if (w > 20) for (const [u, v] of [[0.16, -0.36], [0.16, 0.38], [0.72, -0.36]]) { const q = R(u, v); dot(q[0], q[1], LINE + 3, true); dot(q[0] + 1, q[1], LINE + 3, true); }
    } off();
  }
  /** a hand: the palm is a small insole, then three long fingers and a thumb of spring steel. ang: where they point, degrees, 0 is down, more is outward; side -1 left */
  function hand(p, ang, spread, curl, k, side, o) {
    o = o || {}; const s = sc * k, D = PI / 180, dir = a => [Math.sin(a * D) * side * fc, Math.cos(a * D)], go = (q, a, l) => { const d = dir(a); return [q[0] + d[0] * l * s, q[1] + d[1] * l * s]; }, w = Math.max(1, 0.021 * s), e = go(p, ang, 0.13);
    const len = o.len || 1, tip = w > 2 ? w * 0.4 : 1, F = (r, a, c, l) => { const q = go(r, a, 0.15 * l * len), z = go(q, a - c, 0.17 * l * len); wire([r, q, z], w, tip, M.steel, 0); if (s > 60) { on(); disc(q[0], q[1], w * 0.62, w * 0.62, M.steel + 1); off(); } };
    if (s < 30) { for (const i of [-1, 0, 1]) { const q = go(p, ang + i * spread * 1.1, 0.16 * len), z = go(q, ang + i * spread - curl, 0.14 * len); wire([p, q, z], 1, 1, M.steel, i ? -1 : 0, s < 17 ? 0 : undefined); } return; }
    F(go(p, ang + 40, 0.04), ang + 62 + spread, curl + 30, 0.62); const over = o.front ? [1, 0, -1] : [-1, 0, 1]; for (const i of over) F(go(e, ang + 90, i * 0.03), ang + i * spread, curl + i * 4, 1 - Math.abs(i) * 0.07);
    on(); { const n = s > 200 ? 18 : 9, q = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, c = [Math.sin(a) * 0.05, 0.07 - Math.cos(a) * 0.085], d = dir(ang); q.push(p[0] + (d[0] * c[1] + d[1] * c[0]) * s, p[1] + (d[1] * c[1] - d[0] * c[0]) * s); } poly(q, M.white + 2); if (s > 260) { const d = dir(ang), z = Math.round(s * 0.013); poly(q.map((v, i) => (i % 2 ? p[1] + d[1] * 0.07 * s : p[0] + d[0] * 0.07 * s) * 0.18 + v * 0.82), M.white + 1, true); for (const u of [0.01, 0.045, 0.08, 0.115]) for (const v of [-0.022, 0, 0.022]) { const x = Math.round(p[0] + (d[0] * u + d[1] * v) * s), y = Math.round(p[1] + (d[1] * u - d[0] * v) * s); for (let e = 0; e < z; e++) row(y + e, x, x + z, M.rust + 1, true); } } else if (s > 60) { const d = dir(ang); for (const u of [0.02, 0.06, 0.1]) for (const v of [-0.022, 0.012]) dot(p[0] + (d[0] * u + d[1] * v) * s, p[1] + (d[1] * u - d[0] * v) * s, M.rust + 2, true); } } off();
  }
  /** half a rib. y its height, w how far out, drop: how much lower its point is; z 0 the far half, 1 the near one; wide: how far it stands open */
  function rib(cx, y, w, drop, th, side, near, wide, k) {
    const n = 7, up = [], lo = [], tn = near === 2 ? 1.5 : near ? 1.38 : -PI / 2; let i;
    for (i = 0; i <= n; i++) { const a = i / n * tn, f = i / n, s = Math.sin(a), x = side * (w * Math.cos(a) + wide * s * s * 0.34), yy = y - drop * (near ? s : s * 0.5) + (near ? wide * s * s * 0.1 : 0), h = (near === 2 ? th : near ? lerp(th, th * 0.16, Math.pow(f, 1.6)) : th * 0.7) / 2 * (1 + (near ? wide * f * 0.7 : 0)), p = Q([cx + x, yy]); up.push(p[0], p[1] - h * sc * (k || 1)); lo.push(p[0], p[1] + h * sc * (k || 1)); }
    on(); for (i = 0; i < n; i++) { const a = (i + 0.5) / n * tn, t = near ? tone(side * fc * Math.cos(a) * 0.9, 0.1, Math.sin(a)) : 0; if (th * sc < 2.2) brush(up[i * 2], (up[i * 2 + 1] + lo[i * 2 + 1]) / 2, up[i * 2 + 2], (up[i * 2 + 3] + lo[i * 2 + 3]) / 2, 1, near ? M.white + t : M.steel + 1); else poly([up[i * 2], up[i * 2 + 1], up[i * 2 + 2], up[i * 2 + 3], lo[i * 2 + 2], lo[i * 2 + 3], lo[i * 2], lo[i * 2 + 1]], near ? M.white + t : M.white + 0); }
    if (near && th * sc > 6) { for (i = 0; i < n - 1; i++) brush(up[i * 2], up[i * 2 + 1], up[i * 2 + 2], up[i * 2 + 3], 1, M.white + Math.min(4, tone(side * fc * Math.cos((i + 0.5) / n * tn), -0.4, Math.sin((i + 0.5) / n * tn)) + 1), true); const m = 3; poly([lerp(up[m * 2 - 2], up[m * 2], 0.2), lerp(up[m * 2 - 1], lo[m * 2 - 1], 0.4), up[m * 2 + 2], lerp(up[m * 2 + 3], lo[m * 2 + 3], 0.4), up[m * 2 + 2], lerp(up[m * 2 + 3], lo[m * 2 + 3], 0.68), lerp(up[m * 2 - 2], up[m * 2], 0.2), lerp(up[m * 2 - 1], lo[m * 2 - 1], 0.68)], HOLE, true); } off();
  }
  function ring(c, rx, ry, tilt, from, to, w, m, lift) { const p = [], n = Math.max(6, Math.round(rx * sc / 3)), a = tilt * PI / 180; for (let i = 0; i <= n; i++) { const q = lerp(from, to, i / n), x = Math.cos(q) * rx, y = Math.sin(q) * ry; p.push(Q([c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] - (x * Math.sin(a) + y * Math.cos(a))])); } wire(p, w, w, m, lift); }
  const curve = (p, n) => { const o = [], q = i => p[clamp(i, 0, p.length - 1)]; for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n, a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2), f = k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); o.push([f(0), f(1)]); } o.push(p[p.length - 1]); return o; };
  /* a strap that nobody closed: webbing, and a buckle near its end */
  const strap = (p, l, sway) => { const a = Q(p), w = Math.max(1, 0.017 * sc), b = [a[0] + sway * l * sc, a[1] + l * sc]; limb(a, b, w, w, M.dark, 0); if (sc > 84) { const c = [lerp(a[0], b[0], 0.8), lerp(a[1], b[1], 0.8)], q = Math.round(w * 0.55) + 1, x = Math.round(c[0]), y = Math.round(c[1]); on(); for (let j = -q; j <= q; j++) row(y + j, x - q, x + q + 1, M.steel + (j === -q ? 4 : 3)); for (let j = -q + 1; j < q; j++) row(y + j, x - q + 1, x + q, M.dark + 1, true); off(); } };

  /* ---- its poses, seen from the front. ribs: how far they stand open; head: the lamp's middle; look: where it points */
  const BP = {
    /* off its stand, or out on the path: it leans over its short leg, and the lamp hangs to that side under a ring that is there for somebody else */
    floor: { hip: [0.02, 1.13], waist: [0.08, 1.3], chest: [0.01, 1.58], neck: [-0.04, 1.84], head: [0.09, 1.9], look: [0.02, 0.1], roll: 17, halo: [-0.06, 2.22, -7], sa: [-0.33, 1.86], sb: [0.3, 1.72], ea: [-0.5, 1.33], eb: [0.45, 1.19], wa: [-0.44, 0.84], wb: [0.53, 0.72], ha: [-4, 10, 14], hb: [3, 13, 20], pa: [-0.15, 1.2], pb: [0.2, 1.04], ka: [-0.24, 0.62], kb: [0.33, 0.55], fa: [-0.17, 0.05], fb: [0.25, 0.17], toe: [0, 40], ribs: 0.08 },
    /* hung up on its stand and switched off, its feet off the floor */
    stand: { hip: [0, 1.2], waist: [0.01, 1.37], chest: [0.0, 1.64], neck: [-0.01, 1.86], head: [0.03, 1.76], look: [0, 0.6], roll: 6, halo: [0, 2.22, 2], sa: [-0.29, 1.83], sb: [0.29, 1.83], ea: [-0.37, 1.32], eb: [0.37, 1.32], wa: [-0.34, 0.82], wb: [0.35, 0.83], ha: [-4, 5, 12], hb: [-3, 5, 14], pa: [-0.16, 1.2], pb: [0.16, 1.2], ka: [-0.18, 0.7], kb: [0.18, 0.7], fa: [-0.17, 0.18], fb: [0.17, 0.38], toe: [62, 62], ribs: 0, off: 1 },
    /* at the door, seen from behind: one hand high on the wood, one at the handle, and the lamp laid against it like an ear */
    door: { hip: [0.03, 1.09], waist: [0.07, 1.27], chest: [0.02, 1.55], neck: [-0.02, 1.8], head: [0.16, 1.93], look: [0, 0], roll: 30, halo: [-0.02, 2.17, -9], sa: [-0.31, 1.85], sb: [0.31, 1.68], ea: [-0.56, 1.8], eb: [0.5, 1.24], wa: [-0.43, 2.1], wb: [0.42, 1.04], ha: [170, 17, 8], hb: [-34, 12, 30], pa: [-0.14, 1.17], pb: [0.2, 1.02], ka: [-0.24, 0.61], kb: [0.33, 0.54], fa: [-0.17, 0.05], fb: [0.25, 0.17], toe: [0, 40], ribs: 0 },
    /* beside what is left of the fire */
    after: { hip: [0.04, 1.12], waist: [0.13, 1.28], chest: [0.05, 1.55], neck: [-0.02, 1.8], head: [0.15, 1.84], look: [-0.06, 0.14], roll: 38, halo: [-0.06, 2.19, -11], sa: [-0.3, 1.87], sb: [0.33, 1.66], ea: [-0.57, 1.4], eb: [0.52, 1.16], wa: [-0.56, 0.9], wb: [0.62, 0.7], ha: [6, 17, 22], hb: [8, 17, 26], pa: [-0.12, 1.2], pb: [0.22, 1.03], ka: [-0.23, 0.62], kb: [0.36, 0.54], fa: [-0.15, 0.05], fb: [0.28, 0.17], toe: [0, 42], ribs: 0.28 },
    /* right behind the crack: it has bent down to look through. One hand is on the frame over it, the other one on the edge of the door */
    face: { hip: [0.08, 1.06], waist: [0.13, 1.22], chest: [0.05, 1.46], neck: [-0.02, 1.68], head: [0.0, 1.62], look: [0, 0.02], roll: 20, halo: [-0.06, 2.04, -8], sa: [-0.28, 1.74], sb: [0.32, 1.6], ea: [-0.44, 1.3], eb: [0.5, 1.2], wa: [-0.3, 0.98], wb: [0.4, 1.5], ha: [-12, 15, 26], hb: [186, 19, 16], zb: 1.3, pa: [-0.1, 1.13], pb: [0.25, 0.98], ka: [-0.22, 0.6], kb: [0.37, 0.52], fa: [-0.14, 0.05], fb: [0.28, 0.16], toe: [0, 40], ribs: 0.2, big: 1.24, mass: 1 }
  };
  const mixed = (a, b, t) => { const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, (b[k] || a[k])[i], t)) : typeof a[k] === 'number' && b[k] !== undefined ? lerp(a[k], b[k], t) : a[k]; return o; };

  function braceFront(p, t, glow) {
    const small = sc < 30, st = Math.max(1, W(0.026)), S2 = M.steel, c = p.chest, big = p.big || 1, hr = 0.175 * big, hc = [p.halo[0], p.halo[1]], ht = p.halo[2], rod = Math.max(1, W(0.018));
    /* right in front of you it keeps the light off its own inside: a dark body, so that the pale bars of it stand before something */
    if (p.mass) { const n = p.neck, w = p.waist, l = [w[0] - 0.09, p.hip[1], w[0] - 0.11, w[1], c[0] - 0.25, c[1] - 0.18, c[0] - 0.31, c[1] + 0.02, p.sa[0] - 0.03, p.sa[1] - 0.1, p.sa[0] - 0.01, p.sa[1] + 0.08, n[0] - 0.17, n[1] + 0.12, p.halo[0] - 0.17, p.halo[1] - 0.06, p.halo[0] + 0.17, p.halo[1] - 0.09, n[0] + 0.2, n[1] + 0.08, p.sb[0] + 0.02, p.sb[1] + 0.08, p.sb[0] + 0.03, p.sb[1] - 0.1, c[0] + 0.31, c[1] - 0.02, c[0] + 0.26, c[1] - 0.18, w[0] + 0.11, w[1], w[0] + 0.09, p.hip[1]], q = []; for (let i = 0; i < l.length; i += 2) { const e = Q([l[i], l[i + 1]]); q.push(e[0], e[1]); } on(); poly(q, S === SUN.beam ? LINE + 1 : HOLE); off(0); }
    /* the ring over it: the far half and the rods behind the lamp */
    if (!small) { for (const s of [-1, 1]) wire([Q([c[0] + s * 0.1, c[1] + 0.22]), Q([hc[0] + s * 0.15, hc[1] - 0.12]), Q([hc[0] + s * 0.14, hc[1] + 0.03])], rod * 0.8, rod * 0.8, S2, -2); ring(hc, 0.2, 0.044, ht, PI, 2 * PI, Math.max(1, W(0.02)), S2, -1); }
    /* the box on its back, the far half of the ribs, the pad where a back belongs */
    const lean = (p.neck[0] - p.waist[0]) / (p.neck[1] - p.waist[1]), cx = y => p.waist[0] + (y - p.waist[1]) * lean, RIB = small ? [[0.16, 0.2], [-0.03, 0.18]] : [[0.19, 0.205], [0.075, 0.22], [-0.04, 0.2], [-0.145, 0.155]];
    if (!small) for (const [y, w] of RIB) for (const s of [-1, 1]) rib(cx(c[1] + y), c[1] + y, w, 0.08, 0.06, s, 0, 0);
    if (sc > 11) { const y0 = c[1] + 0.25, y1 = c[1] - 0.12, a = Q([cx(y0), y0]), b = Q([cx(y1), y1]), m = [lerp(a[0], b[0], 0.35), lerp(a[1], b[1], 0.35)], k = small ? 0.8 : 1; on(); poly([a[0] - W(0.06) * k, a[1], a[0] + W(0.06) * k, a[1], m[0] + W(0.085) * k, m[1], b[0] + W(0.035) * k, b[1], b[0] - W(0.035) * k, b[1], m[0] - W(0.085) * k, m[1]], M.pad + 1); if (!small) { poly([a[0] - W(0.06), a[1], a[0] - W(0.01), a[1], m[0] - W(0.03), m[1], b[0] - W(0.01), b[1], b[0] - W(0.035), b[1], m[0] - W(0.085), m[1]], M.pad + 2, true); for (const u of [0.25, 0.5, 0.75]) { const q = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; brush(q[0] - W(0.09), q[1] - W(0.012), q[0], q[1] + W(0.01), 1, M.pad + 0, true); brush(q[0], q[1] + W(0.01), q[0] + W(0.09), q[1] - W(0.012), 1, M.pad + 0, true); } } off(); }
    /* the waist is only the spine: light on both sides of it */
    { const a = Q(p.hip), b = Q(p.waist), d = Q([cx(c[1] - 0.1), c[1] - 0.1]); if (small) wire([a, b, d], Math.max(1, W(0.04)), Math.max(1, W(0.04)), M.white, -1, sc < 15 ? 0 : undefined); else { const n = 7; for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2, q = u < 1 ? [lerp(a[0], b[0], u), lerp(a[1], b[1], u)] : [lerp(b[0], d[0], u - 1), lerp(b[1], d[1], u - 1)], w = i % 2 ? 0.02 : 0.043 - i * 0.002, h = i % 2 ? 0.026 : 0.02; on(); poly([q[0] - W(w), q[1] - W(h), q[0] + W(w), q[1] - W(h), q[0] + W(w * 0.8), q[1] + W(h), q[0] - W(w * 0.8), q[1] + W(h)], i % 2 ? M.dark + 1 : M.white + 1); if (!(i % 2)) poly([q[0] - W(w), q[1] - W(h), q[0] + W(w * 0.1), q[1] - W(h), q[0] - W(w * 0.1), q[1] + W(h), q[0] - W(w), q[1] + W(h)], M.white + tone(-0.7, 0, 0.7), true); off(); } } }
    /* hips */
    wire([Q([p.pa[0], p.pa[1] + 0.01]), Q([p.hip[0] - 0.06, p.hip[1] + 0.045]), Q([p.hip[0] + 0.05, p.hip[1] + 0.035]), Q([p.pb[0], p.pb[1] + 0.01])], Math.max(1, W(0.03)), Math.max(1, W(0.03)), S2);
    /* legs: two rods with nothing between them, a cuff, the knee, a shorter cuff, the insole it stands on */
    for (const s of ['a', 'b']) {
      const h = Q(p['p' + s]), k = Q(p['k' + s]), f = Q(p['f' + s]), side = s === 'a' ? -1 : 1, toe = p.toe[s === 'a' ? 0 : 1], e = side * fc, K0 = [k[0] + e * W(0.052), k[1]];
      if (small) { limb(h, k, st, st, S2, 0, sc < 17 ? 0 : undefined); limb(k, f, st, st, S2, 0, sc < 17 ? 0 : undefined); foot(f, side, toe, true); }
      else { foot(f, side, toe); rods(h, k, W(0.052), W(0.05), st, rod, side); rods(k, f, W(0.05), W(0.045), st, rod, side); limb([k[0] - e * W(0.055), k[1]], K0, rod, rod, S2, -1); }
      cuff(h, k, 0.24, 0.66, W(0.155), W(0.13), { strap: !small, crack: s === 'b' }); cuff(k, f, 0.32, s === 'a' ? 0.66 : 0.74, W(0.125), W(0.095), { lift: small ? -1 : 0 });
      if (s === 'b' && sc > 50) { const a = at(k, f, 0.84, W(0.046) * e), b = at(k, f, 0.95, W(0.046) * e); limb(a, b, st * 1.7, st * 1.7, M.rust, -1); }           // mended once, with tape
      joint(small ? h : [h[0] + e * W(0.04), h[1]], W(0.05)); joint(small ? k : K0, W(0.066), true);
    }
    if (!small) { strap([p.pa[0] + 0.09, p.pa[1] - 0.0], 0.3, wave(t * 0.6, 3) * 0.05); }
    /* shoulders, then the near half of the ribs */
    const NK = Q([cx(c[1] + 0.25), c[1] + 0.25]); for (const s of ['a', 'b']) wire([NK, Q([lerp(cx(c[1] + 0.25), p['s' + s][0], 0.55), Math.max(c[1] + 0.25, p['s' + s][1]) + 0.03]), Q(p['s' + s])], Math.max(1, W(0.028)), Math.max(1, W(0.028)), S2);
    for (let i = RIB.length - 1; i >= 0; i--) for (const s of [-1, 1]) if (p.ribs > 0.55) { const x = cx(c[1] + RIB[i][0]), y = c[1] + RIB[i][0], w = RIB[i][1], o = p.ribs; fang([Q([x + s * 0.05, y - 0.02]), Q([x + s * w * (0.8 + o * 0.3), y - 0.03]), Q([x + s * w * (1.1 + o * 0.6), y + 0.02 + o * 0.03]), Q([x + s * w * (1.0 + o * 0.75), y + 0.1 + o * 0.12 - i * 0.03])], W(0.075), M.white, true); } else rib(cx(c[1] + RIB[i][0]), c[1] + RIB[i][0], RIB[i][1], small ? 0.1 : 0.12 - i * 0.008, small ? 0.05 : 0.058, s, 1, p.ribs * (1 + i * 0.1));
    /* the cable from its back over the shoulder to the elbow: the only red thing on it */
    if (sc > 17) wire(curve([Q([c[0] + 0.1, c[1] + 0.22]), Q([p.sb[0] - 0.08, p.sb[1] + 0.15]), Q([p.sb[0] + 0.08, p.sb[1] + 0.06]), Q([lerp(p.sb[0], p.eb[0], 0.5) + 0.11, lerp(p.sb[1], p.eb[1], 0.5) - 0.02]), Q([p.eb[0] + 0.03, p.eb[1]])], small ? 1 : 4), Math.max(1, W(0.013)), Math.max(1, W(0.013)), M.red, small ? 0 : -1, small ? 0 : undefined);
    /* the arms, the neck, the lamp, and the near half of the ring */
    const H = Q(p.head), arms = () => { for (const s of ['a', 'b']) {
      const a = Q(p['s' + s]), e = Q(p['e' + s]), w = Q(p['w' + s]), side = s === 'a' ? -1 : 1, q = p['h' + s], kk = p['z' + s] || 1; hand(w, q[0], q[1], q[2], kk, side, { len: p.claw || 1.25 });
      if (small) { limb(a, e, st, st, S2, 0, sc < 17 ? 0 : undefined); limb(e, w, st, st, S2, 0, sc < 17 ? 0 : undefined); } else { rods(a, e, W(0.03), W(0.032), st * 0.9, rod * 0.8, side); rods(e, w, W(0.026) * kk, W(0.028) * kk, st * 0.8 * kk, rod * 0.7 * kk, side); }
      cuff(a, e, 0.3, 0.66, W(0.095), W(0.08), { plain: true, lift: small ? -1 : 0 }); cuff(e, w, 0.3, 0.7, W(0.085) * kk, W(0.064) * kk, { plain: true, lift: small ? -1 : 0, crack: s === 'a' }); joint(a, W(0.056)); joint(e, W(0.047) * Math.sqrt(kk));
    } };
    if (!p.reach) arms();
    wire(curve([NK, [lerp(NK[0], H[0], 0.3) - W(0.03) * fc, lerp(NK[1], H[1], 0.5) - W(0.03)], H], 3), Math.max(1, W(0.036)), Math.max(1, W(0.036)), M.dark, 1);
    lamp(H, Math.max(1.5, W(hr)), p.look, p.roll, glow, p.mass ? HOT : undefined);
    if (small) { const a = Q([hc[0] - 0.2, hc[1] + 0.02]), b = Q([hc[0] + 0.2, hc[1] - 0.02]); if (sc > 11) { wire([a, b], 1, 1, S2, 0); if (sc > 15) for (const s of [-1, 1]) wire([Q([hc[0] + s * 0.17, hc[1]]), Q([c[0] + s * 0.14, c[1] + 0.23])], 1, 1, S2, -1, 0); } else { on(); brush(a[0], a[1], b[0], b[1], 1, S2 + 2); off(0); } }
    else { for (const s of [-1, 1]) wire([Q([c[0] + s * 0.15, c[1] + 0.25]), Q([hc[0] + s * 0.225, hc[1] - 0.17]), Q([hc[0] + s * 0.197, hc[1] - 0.01])], rod, rod, S2, 0); ring(hc, 0.2, 0.044, ht, 0, PI, Math.max(1, W(0.022)), S2, 1); for (const s of [-1, 1]) { const a = Q([hc[0] + s * 0.235, hc[1] - s * 0.02]), b = Q([hc[0] + s * 0.12, hc[1] - 0.012 - s * 0.01]); limb(a, b, W(0.02), W(0.01), S2, 1); } }
    if (p.reach) arms();
    if (!small) { strap([c[0] - 0.085, c[1] - 0.03], 0.3, wave(t * 0.5, 7) * 0.05); strap([c[0] + 0.07, c[1] - 0.13], 0.17, wave(t * 0.5, 8) * 0.06); }
  }
  /* an insole under a foot, seen from the front: flat, or on its toes. A strap goes over it */
  function foot(f, side, toe, small) {
    if (small) { const w = Math.max(1, W(0.06)), y = Math.round(f[1] + W(toe > 50 ? 0.12 : 0.04)); on(); row(y, Math.round(f[0] - w), Math.round(f[0] + w) + 1, M.dark + 3); off(sc < 17 ? 0 : undefined); return; }
    const d = toe / 62, a = W(0.07), l = lerp(W(0.022), W(0.17), d), y = f[1] + W(0.012), o = side * fc * W(0.014), x = f[0] + o; if (d < 0.3) limb([x - a * 0.7, y], [x - a * 0.3, y - W(0.05)], W(0.012), W(0.012), M.dark, 0);
    on(); poly([x - a * 0.52, y + l * 0.14, x - a * 0.34, y, x + a * 0.34, y, x + a * 0.52, y + l * 0.14, x + a * 0.5, y + l * 0.42, x + a * 0.84, y + l * 0.7, x + a * 0.78, y + l * 0.92, x + a * 0.5, y + l, x - a * 0.5, y + l, x - a * 0.78, y + l * 0.92, x - a * 0.84, y + l * 0.7, x - a * 0.5, y + l * 0.42], M.dark + 3); poly([x - a * 1.2, y + l * 0.74, x + a * 1.2, y + l * 0.74, x + a * 1.2, y + l + 2, x - a * 1.2, y + l + 2], M.dark + 1, true); if (sc > 70 && d > 0.3) for (const v of [-0.26, 0.2]) for (const q of [0.2, 0.36, 0.56]) dot(x + a * v, y + l * q, M.rust + 2, true); off();
  }

  /* far away it is one shape with one line round it: rods of one pixel, a few bright pieces of shell, and one lit pixel in its head */
  function braceSmall(p, glow, back) {
    const s = sc, S2 = M.steel, w = M.white, c = p.chest, n = m => Math.max(1, Math.round(m * s)), l = (a, b, k, code) => { const A = Q(a), B = Q(b); brush(A[0], A[1], B[0], B[1], k, code); }, mid = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    const lean = (p.neck[0] - p.waist[0]) / (p.neck[1] - p.waist[1]), cx = y => p.waist[0] + (y - p.waist[1]) * lean, shell = (k, up) => (i, m) => w + (m === 1 ? 3 : i === 0 ? 3 : i === m - 1 && m > 2 ? 1 : 2) - (up || 0), D = PI / 180;
    on();
    /* legs and arms */
    for (const q of ['a', 'b']) {
      const h = p['p' + q], k = p['k' + q], f = p['f' + q], sh = p['s' + q], e = p['e' + q], h2 = p['w' + q], H = p['h' + q], side = q === 'a' ? -1 : 1, far = q === 'b' ? 1 : 0;
      l(h, k, 1, S2 + 3); l(k, f, 1, S2 + 3); l(sh, e, 1, S2 + 3); l(e, h2, 1, S2 + 3);
      if (s > 9) for (const i of s > 13 ? [-1, 0, 1] : [-0.6, 0.6]) { const a = (H[0] + i * (s > 20 ? 17 : 22)) * D, b = (H[0] + i * (s > 20 ? 12 : 8) - H[2] * 0.6) * D, m = [h2[0] + Math.sin(a) * side * 0.2, h2[1] - Math.cos(a) * 0.2]; l(h2, m, 1, S2 + 2); l(m, [m[0] + Math.sin(b) * side * 0.18, m[1] - Math.cos(b) * 0.18], 1, S2 + 2); } else l(h2, [h2[0] + side * 0.03, h2[1] - 0.24], 1, S2 + 2);
      l(mid(h, k, 0.2), mid(h, k, 0.68), n(0.15), shell(0, far)); l(mid(k, f, 0.3), mid(k, f, 0.7), n(0.115), shell(0, far)); l(mid(sh, e, 0.24), mid(sh, e, 0.68), n(0.085), shell(0, far)); l(mid(e, h2, 0.28), mid(e, h2, 0.7), n(0.07), shell(0, far));
      { const K0 = Q(k), r = s > 19 ? 1 : 0, x = Math.floor(K0[0]), y = Math.floor(K0[1]); for (let j = -r; j <= r; j++) row(y + j, x - (r && !j ? 1 : 0) - (r ? 0 : 0), x + (r ? (j ? 1 : 2) : 1), M.dark + 3); if (r) dot(x, y, M.teal + 3); }
      { const F = Q(f), y = Math.floor(F[1] + s * (q === 'b' ? 0.13 : 0.03)), x = Math.floor(F[0]), k2 = s > 12 ? 1 : 0; if (q === 'b') dot(x, y - 1, M.dark + 3); row(y, x - k2, x + k2 + 1, M.dark + 3); }
    }
    /* the chest: dark inside, and the points of the ribs in front of it */
    { const y0 = c[1] + 0.26, y1 = c[1] - 0.16, A = Q([cx(y0), y0]), B = Q([cx(y1), y1]), W0 = 0.17 * s, W1 = 0.11 * s; if (s > 9) poly([A[0] - W0, A[1], A[0] + W0, A[1], lerp(A[0], B[0], 0.4) + W0 * 1.2, lerp(A[1], B[1], 0.4), B[0] + W1, B[1], B[0] - W1, B[1], lerp(A[0], B[0], 0.4) - W0 * 1.2, lerp(A[1], B[1], 0.4)], M.dark + 0); else l([cx(y0), y0], [cx(y1), y1], 2, M.dark + 1);
      l(p.hip, [cx(y1), y1 + 0.03], s > 22 ? 2 : 1, w + 2); l(p.pa, p.hip, 1, S2 + 3); l(p.hip, p.pb, 1, S2 + 2); l(p.sa, [cx(y0), y0], 1, S2 + 3); l([cx(y0), y0], p.sb, 1, S2 + 2);
      if (back) { if (s > 9) { const q = Q([cx(c[1] + 0.05), c[1] + 0.05]), a = 0.12 * s, b = 0.14 * s; poly([q[0] - a, q[1] - b, q[0] + a, q[1] - b, q[0] + a, q[1] + b, q[0] - a, q[1] + b], M.dark + 2); row(Math.round(q[1] - b), Math.round(q[0] - a), Math.round(q[0] + a), M.dark + 4); dot(q[0] + a * 0.4, q[1] - b * 0.4, glow > 0.3 ? M.glow + 6 : M.red + 2); } }
      else { const rows = Math.max(1, Math.floor((B[1] - A[1]) / (s > 22 ? 3 : 2))); for (let i = 0; i < rows; i++) { const u = (i + 0.6) / rows, x = lerp(A[0], B[0], u), y = Math.round(lerp(A[1], B[1], u)), o = Math.round(lerp(0.2, 0.14, u) * s * (i === 0 ? 0.9 : 1.05)), t = Math.max(1, Math.round(o * 0.62)), m = Math.floor(x); if (s < 9) { dot(m - 1, y, w + 3); dot(m + 1, y, w + 2); continue; } row(y, m - o, m - o + t, w + 3); row(y + 1, m - o + t, m - o + t + (s > 13 ? 1 : 0), w + 3); row(y, m + o - t + 1, m + o + 1, w + 2); row(y + 1, m + o - t, m + o - t + (s > 13 ? 1 : 0), w + 2); } }
    }
    if (s > 13) { const a = Q([p.sb[0] - 0.05, p.sb[1] + 0.09]), b = Q([lerp(p.sb[0], p.eb[0], 0.5) + 0.1, lerp(p.sb[1], p.eb[1], 0.45)]), e = Q([p.eb[0] + 0.05, p.eb[1]]); brush(a[0], a[1], b[0], b[1], 1, M.red + 2); brush(b[0], b[1], e[0], e[1], 1, M.red + 2); }
    /* the ring */
    { const h = p.halo, a = [h[0] - 0.2, h[1] + 0.03], b = [h[0] + 0.2, h[1] - 0.02]; l(a, b, 1, S2 + 4); if (s > 15) { const A = Q(a), B = Q(b); brush(A[0] + 2, A[1] - 2, B[0] - 2, B[1] - 2, 1, S2 + 2); } if (s > 9) { l(a, [c[0] - 0.13, c[1] + 0.26], 1, S2 + 2); l(b, [c[0] + 0.15, c[1] + 0.24], 1, S2 + 2); } }
    off();
    const H = Q(p.head), r = Math.max(1.5, 0.165 * s), g = Math.round(glow * 4), G = M.glow; if (back && g) { on(); disc(H[0] + fc * r * 0.35, H[1] - r * 0.3, r * 1.45, r * 1.45, G + 2); if (r > 4) disc(H[0] + fc * r * 0.3, H[1] - r * 0.25, r * 1.2, r * 1.2, G + 3, true); off(0); } on(); disc(H[0], H[1], r, r, M.tin + 2); if (r > 2.4) { disc(H[0] + 0.5, H[1] + 0.5, r * 0.8, r * 0.8, back ? M.tin + 1 : HOLE, true); } off();
    if (!back) { const x = Math.floor(H[0] + p.look[0] * r * 0.4), y = Math.floor(H[1] + clamp(p.look[1], 0, 1) * r * 0.5); on(); if (g > 0) { if (r > 2.4) disc(x + 0.5, y + 0.5, r * 0.5, r * 0.5, G + Math.min(2, g)); dot(x, y, G + 3 + g); if (r > 2.2) dot(x - 1, y, G + 3 + g); if (r > 3.6) { dot(x + 1, y - 1, G + 3 + g); dot(x - 2, y - 1, G + 1 + g); } } else dot(x, y, M.tin + 4); off(0); if (r > 3) { const q = Math.round(r); on(); for (let i = -q; i <= q; i++) dot(H[0] + i, y + 2, S2 + 2); off(0); } }
    else { const x = Math.floor(H[0]); on(); dot(x, H[1] - r * 0.2, M.tin + 4); off(0); }
  }

  /* from behind: the box it runs on, the spine under it, the ribs going round, and its light on the wood in front of it */
  function braceBack(p, t, glow) {
    const st = Math.max(1, W(0.026)), rod = Math.max(1, W(0.018)), S2 = M.steel, c = p.chest, hc = p.halo, H = Q(p.head), r = W(0.175);
    if (glow > 0.3) { const q = r * 1.75, G = M.glow; on(); for (let y = -Math.ceil(q); y <= q; y++) for (let x = -Math.ceil(q); x <= q; x++) { const d = Math.sqrt(x * x + y * y * 1.1) / q; if (d < 0.84 + V6.bay(x + 64, y + 64) * 0.16) dot(H[0] + x, H[1] + y, G + (d < 0.78 ? 2 : 1)); } off(0); }
    const lean = (p.neck[0] - p.waist[0]) / (p.neck[1] - p.waist[1]), cx = y => p.waist[0] + (y - p.waist[1]) * lean, NK = Q([cx(c[1] + 0.25), c[1] + 0.25]);
    for (const s of [-1, 1]) wire([Q([c[0] + s * 0.15, c[1] + 0.25]), Q([hc[0] + s * 0.225, hc[1] - 0.17]), Q([hc[0] + s * 0.197, hc[1] + 0.01])], rod * 0.8, rod * 0.8, S2, -2); ring(hc, 0.2, 0.044, hc[2], PI, 2 * PI, Math.max(1, W(0.02)), S2, -1);
    for (const s of ['a', 'b']) {
      const a = Q(p['s' + s]), e = Q(p['e' + s]), w = Q(p['w' + s]), side = s === 'a' ? -1 : 1, q = p['h' + s]; hand(w, q[0], q[1], q[2], 1, side, { len: 1.2 }); rods(e, w, W(0.026), W(0.028), st * 0.8, rod * 0.7, side); rods(a, e, W(0.03), W(0.032), st * 0.9, rod * 0.8, side);
      cuff(e, w, 0.3, 0.7, W(0.085), W(0.064), { plain: true, lift: -1 }); cuff(a, e, 0.3, 0.66, W(0.095), W(0.08), { plain: true, lift: -1 }); joint(e, W(0.047));
    }
    /* the back of the lamp: a tin cone, its cap, and a line of light where it doesn't touch the wood */
    { const a = p.roll * PI / 180 * fc, T = (x, y) => [H[0] + (x * fc * Math.cos(a) - y * Math.sin(a)) * r, H[1] + (x * fc * Math.sin(a) + y * Math.cos(a)) * r], F = l => l.reduce((o, v, i) => (i % 2 ? o : o.concat(T(v, l[i + 1]))), []), C0 = [-1, 0, -0.92, -0.42, -0.66, -0.76, -0.3, -0.96, 0.1, -1, 0.44, -0.88, 0.62, -0.62, 0.84, -0.5, 1, -0.1, 0.94, 0.36, 0.66, 0.76, 0.26, 0.97, -0.16, 1, -0.56, 0.84, -0.86, 0.5];
      on(); poly(F(C0), M.tin + 2); poly(F([-1.1, -1.1, 0.0, -1.1, 0.02, 0, -1.1, 0.42]), M.tin + 3, true); poly(F([0.02, 0, 1.1, -0.1, 1.1, 1.1, -0.3, 1.1]), M.tin + 1, true); { const e = F(C0.map(v => v * 0.52)); for (let i = 0; i < e.length; i += 2) { const j = (i + 2) % e.length; brush(e[i], e[i + 1], e[j], e[j + 1], 1, M.tin + 0, true); } } off();
      ball(H[0], H[1], r * 0.32, M.dark, 1); if (glow > 0.3) { on(); const e = F(C0); for (let i = 16; i < 26; i += 2) brush(e[i], e[i + 1] + 1, e[i + 2], e[i + 3] + 1, 1, M.glow + 5); off(0); } }
    wire(curve([H, [lerp(NK[0], H[0], 0.5) - W(0.05) * fc, lerp(NK[1], H[1], 0.6) - W(0.02)], NK], 3), Math.max(1, W(0.036)), Math.max(1, W(0.036)), M.dark, 1);
    /* ribs, spine, box */
    const RIB = [[0.19, 0.205], [0.075, 0.22], [-0.04, 0.2], [-0.145, 0.155]]; for (const [y, w] of RIB) for (const s of [-1, 1]) rib(cx(c[1] + y), c[1] + y - 0.03, w, -0.05, 0.06, s, 2, 0);
    { const a = Q(p.hip), b = Q(p.waist), d = Q([cx(c[1] + 0.2), c[1] + 0.2]), n = 11; for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2, q = u < 1 ? [lerp(a[0], b[0], u), lerp(a[1], b[1], u)] : [lerp(b[0], d[0], u - 1), lerp(b[1], d[1], u - 1)], w = i % 2 ? 0.022 : 0.045, h = i % 2 ? 0.026 : 0.02; on(); poly([q[0] - W(w), q[1] - W(h), q[0] + W(w), q[1] - W(h), q[0] + W(w * 0.8), q[1] + W(h), q[0] - W(w * 0.8), q[1] + W(h)], i % 2 ? M.dark + 1 : M.white + 2); if (!(i % 2)) poly([q[0] + W(w * 0.2), q[1] - W(h), q[0] + W(w), q[1] - W(h), q[0] + W(w), q[1] + W(h), q[0] + W(w * 0.2), q[1] + W(h)], M.white + 1, true); off(); } }
    for (const s of ['a', 'b']) wire([NK, Q([lerp(cx(c[1] + 0.25), p['s' + s][0], 0.55), Math.max(c[1] + 0.25, p['s' + s][1]) + 0.03]), Q(p['s' + s])], Math.max(1, W(0.028)), Math.max(1, W(0.028)), S2);
    { const q = Q([cx(c[1] + 0.07), c[1] + 0.07]), a = W(0.125), b = W(0.15), k = W(lean * 0.13), R = (x0, y0, x1, y1, code, only) => poly([q[0] + a * x0 - k * y0 * fc, q[1] + b * y0, q[0] + a * x1 - k * y0 * fc, q[1] + b * y0, q[0] + a * x1 - k * y1 * fc, q[1] + b * y1, q[0] + a * x0 - k * y1 * fc, q[1] + b * y1], code, only);
      on(); R(-1, -1, 1, 1, M.dark + 2); R(-1, -1, 1, -0.86, M.dark + 4, true); R(-1, -0.86, -0.84, 1, M.dark + 3, true); R(0.84, -0.86, 1, 1, M.dark + 1, true); R(-0.62, -0.62, 0.1, -0.3, M.white + 1, true); R(-0.54, -0.52, -0.06, -0.44, LINE + 3, true); for (let i = 0; i < 4; i++) R(-0.66, 0.02 + i * 0.22, 0.66, 0.1 + i * 0.22, HOLE, true); off(); const z = Math.max(1, Math.round(W(0.012))); on(); for (let j = 0; j < z; j++) row(Math.round(q[1] - b * 0.5) + j, Math.round(q[0] + a * 0.45), Math.round(q[0] + a * 0.45) + z + 1, glow > 0.3 ? M.glow + 6 : M.red + 1); off(); }
    wire(curve([Q([cx(c[1]) + 0.1, c[1] + 0.02]), Q([p.sb[0] - 0.04, p.sb[1] + 0.06]), Q([p.sb[0] + 0.08, p.sb[1] + 0.04]), Q([lerp(p.sb[0], p.eb[0], 0.5) + 0.1, lerp(p.sb[1], p.eb[1], 0.5) - 0.02]), Q([p.eb[0] + 0.03, p.eb[1]])], 4), Math.max(1, W(0.013)), Math.max(1, W(0.013)), M.red, -1);
    for (const s of ['a', 'b']) joint(Q(p['s' + s]), W(0.056)); ring(hc, 0.2, 0.044, hc[2], 0, PI, Math.max(1, W(0.022)), S2, 1); for (const s of [-1, 1]) { wire([Q([c[0] + s * 0.11, c[1] + 0.24]), Q([hc[0] + s * 0.16, hc[1] - 0.14]), Q([hc[0] + s * 0.15, hc[1] - 0.03])], rod, rod, S2, 0); const a = Q([hc[0] + s * 0.235, hc[1] - s * 0.02]), b = Q([hc[0] + s * 0.12, hc[1] - 0.012 - s * 0.01]); limb(a, b, W(0.02), W(0.01), S2, 1); }
    /* hips and legs: the cuffs stand open behind, so there is nothing in them */
    wire([Q([p.pa[0], p.pa[1] + 0.01]), Q([p.hip[0] - 0.06, p.hip[1] + 0.045]), Q([p.hip[0] + 0.05, p.hip[1] + 0.035]), Q([p.pb[0], p.pb[1] + 0.01])], Math.max(1, W(0.03)), Math.max(1, W(0.03)), S2);
    for (const s of ['a', 'b']) {
      const h = Q(p['p' + s]), k = Q(p['k' + s]), f = Q(p['f' + s]), side = s === 'a' ? -1 : 1, e = side * fc, K0 = [k[0] + e * W(0.052), k[1]]; foot(f, side, p.toe[s === 'a' ? 0 : 1]);
      shell(h, k, 0.24, 0.66, W(0.21), W(0.18), true); shell(k, f, 0.32, 0.68, W(0.17), W(0.14)); rods(h, k, W(0.052), W(0.05), st, rod, side); rods(k, f, W(0.05), W(0.045), st, rod, side); limb([k[0] - e * W(0.055), k[1]], K0, rod, rod, S2, -1); joint([h[0] + e * W(0.04), h[1]], W(0.05)); joint(K0, W(0.066), true);
    }
    strap([p.pa[0] + 0.09, p.pa[1]], 0.3, wave(t * 0.6, 3) * 0.05); strap([c[0] + 0.1, c[1] - 0.1], 0.24, wave(t * 0.5, 7) * 0.05);
  }
  /* a cuff from behind: dark inside, its two edges in front, a strap across that is still done up */
  function shell(a, b, u0, u1, w0, w1, done) {
    const F = l => { const p = []; for (let i = 0; i < l.length; i += 2) { const q = at(a, b, u0 + (u1 - u0) * l[i], lerp(w0, w1, l[i]) * l[i + 1]); p.push(q[0], q[1]); } return p; };
    on(); poly(F([-0.03, -0.5, 0.05, 0, -0.03, 0.5, 0.98, 0.5, 1.04, 0, 0.98, -0.5]), HOLE); poly(F([-0.1, -0.6, -0.1, -0.24, 1.1, -0.3, 1.1, -0.6]), M.white + 2, true); poly(F([-0.1, 0.24, -0.1, 0.6, 1.1, 0.6, 1.1, 0.3]), M.white + 1, true); if (done) poly(F([0.4, -0.6, 0.44, 0.6, 0.56, 0.6, 0.52, -0.6]), M.teal + 1, true); off();
  }
  /* its walk: a long, high step with the good leg, then the short one is dragged after it. ph 0 .. 1 is both steps */
  function limp(ph) {
    const p = mixed(BP.floor, BP.floor, 0), a = ph < 0.42 ? smooth(ph / 0.42) : 1 - (ph - 0.42) / 0.58, b = ph > 0.5 && ph < 0.92 ? smooth((ph - 0.5) / 0.42) : ph >= 0.92 ? 1 - (ph - 0.92) / 0.58 : 1 - (ph + 0.08) / 0.58;      // how far in front each foot is
    const up = ph < 0.42 ? Math.sin(ph / 0.42 * PI) : 0, drag = ph > 0.5 && ph < 0.92 ? Math.sin((ph - 0.5) / 0.42 * PI) : 0, low = Math.max(0, Math.sin((ph + 0.02) / 0.46 * PI)) * (ph < 0.44 ? 1 : 0), all = (dx, dy, l) => { for (const q of l) { p[q][0] += dx; p[q][1] += dy; } };
    p.fa = [-0.17 + up * 0.03, 0.12 - a * 0.1 + up * 0.17]; p.ka = [-0.24 - up * 0.05, 0.63 + up * 0.13 - a * 0.02]; p.toe = [up * 26, 34 + drag * 24]; p.fb = [0.25 + drag * 0.05, 0.22 - b * 0.09 + drag * 0.02]; p.kb = [0.33 + low * 0.05, 0.56 - low * 0.05];
    all(low * 0.07, -low * 0.07, ['hip', 'pa', 'pb']); all(low * 0.09, -low * 0.06, ['waist', 'chest']); all(low * 0.11, -low * 0.06, ['neck', 'sa', 'sb', 'halo']); p.pb[1] -= low * 0.04; p.sb[1] -= low * 0.05; p.sa[1] += low * 0.02; all(low * 0.13, -low * 0.1 + drag * 0.02, ['head']); p.roll += low * 16 - drag * 5; p.halo[2] -= low * 5;
    all(low * 0.1 - up * 0.02, up * 0.05, ['ea']); all(low * 0.05 + up * 0.06, up * 0.1, ['wa']); all(low * 0.14, -low * 0.05 + drag * 0.05, ['eb']); all(low * 0.2 - drag * 0.05, -low * 0.03 + drag * 0.09, ['wb']); p.ribs += low * 0.12; return p;
  }

  function braceIdle(place, t) {
    const p0 = BP[place], still = !V6.motion, p = mixed(p0, p0, 0); if (still) return p; const k = place === 'stand' ? 0.12 : place === 'face' ? 0.5 : 1;
    const n = servo(t, 3, 0.42, 0.16) * k, r = servo(t, 5, 0.33, 0.14) * k, b = Math.sin(t * 1.5) * 0.5 + 0.5; p.roll += r * 13; p.head[0] += n * 0.025; p.look[0] += n * 0.16; p.look[1] += servo(t, 4, 0.5, 0.14) * 0.07 * k;
    const sway = wave(t * 0.35, 8) * 0.012 * k; for (const q of ['chest', 'neck', 'halo', 'sa', 'sb', 'head']) p[q][0] += sway; p.chest[1] += b * 0.008 * k; p.ribs += b * 0.06 * k; for (const q of ['ha', 'hb']) { const s = q === 'ha' ? 11 : 17; p[q][2] += twitch(t, s, 3.4, 0.5) * 34 * (k < 0.2 ? 0.4 : 1); p[q][1] += twitch(t, s + 2, 4.1, 0.6) * 9 * k; } return p;
  }
  /** on the path: u 0 .. 1 is six and a half of its double steps. When u stands still, so does it, in the middle of one */
  function walk(u, t) { const p = limp(Math.floor((u * 6.5 % 1) * 8) / 8), q = V6.motion ? servo(t, 3, 0.42, 0.16) : 0; p.head[0] += q * 0.03; p.roll += q * 9; return p; }
  /* a bad contact: it goes out, and comes on again */
  function contact(t) { if (!V6.motion) return 1; const u = (t + 2.2) % 7.3; return u < 0.1 ? 0.5 : u < 0.6 ? 0 : u < 0.7 ? 0.7 : u < 0.8 ? 0.2 : 1 - twitch(t, 41, 5.3, 0.12) * 0.5; }

  /* k: it leans on the door. The lamp comes down and closer, the elbows go out, and all of it trembles */
  function press(p, k, t) { if (!k) return p; const j = (hash(Math.floor(t * FPS), 91) - 0.5) * 0.03 * k; p.big = (p.big || 1) + 0.16 * k; p.head[1] -= 0.05 * k; p.head[0] += j; p.roll += j * 260; for (const q of ['chest', 'neck', 'halo']) p[q][1] -= 0.025 * k; for (const q of ['sa', 'sb']) p[q][1] += 0.03 * k; p.ea[0] -= 0.05 * k; p.eb[0] += 0.05 * k; p.ribs += 0.2 * k; return p; }
  const hard = o => (V6.motion ? Math.round(clamp(o.k || 0, 0, 1) * 4) / 4 : 0);
  function drawBrace(g, o) {
    const kk = hard(o), t = step(o.t || 0), u = o.u || 0, place = BP[o.place] || o.place === 'path' || o.place === 'door' ? o.place : 'floor', h = o.h, key = 'b' + place + '|' + h.toFixed(1) + '|' + o.light + '|' + (o.face < 0 ? 1 : 0) + '|' + t + '|' + u.toFixed(3) + '|' + kk + '|' + V6.motion;
    const s = kept(key, old => {
      const back = place === 'door'; sc = h / TALL; fc = (o.face < 0 ? -1 : 1) * (back ? -1 : 1); S = SUN[o.light] || SUN.dark; const w = Math.ceil(h * 0.96) + 10, H = Math.ceil(h * (back ? 1.24 : 1.16)) + 12, on = place === 'stand' ? 0.25 : kk ? 1 : place === 'face' ? Math.max(0.75, contact(t)) : contact(t); sheet(w, H); ox = Math.floor(w / 2) + 0.5; oy = H - 6;
      const p = place === 'path' ? walk(u, t) : press(braceIdle(place, t), kk, t); if (sc < 52) braceSmall(p, on, back); else if (back) braceBack(p, t, on); else braceFront(p, t, on);
      const c = Q(p.chest); return lit(o.light, ox, oy, old, h < 120 ? null : o.light === 'beam' ? [c[0], c[1] - h * 0.02, h * 0.3, h * 0.3] : o.light === 'fire' ? [ox - h * 0.25, oy - h * 0.1, h * 0.62, h * 0.55] : null);
    });
    g.spr(s, o.x, o.y);
  }

  /* ---- head and shoulders for the custom night. Asleep it is a shape with the lamp out; the higher the dial, the more it looks at you */
  function face(g, w, h, t, v, paint) {
    const T = step(V6.motion ? t : 0), key = 'p' + paint.name + w + 'x' + h + '|' + T + '|' + v; g.r(0, 0, w, h, ld[1]); { const r = Math.min(w, h * 0.9) * 0.5; if (v) { g.ell(w / 2, h * 0.46, Math.round(r), Math.round(r), ld[3]); g.ell(w / 2, h * 0.46, Math.round(r * 0.82), Math.round(r * 0.82), ld[5]); } else g.ell(w / 2, h * 0.46, Math.round(r), Math.round(r), ld[2]); }
    g.spr(kept(key, old => { fc = 1; S = v ? SUN.beam : SUN.dark; sheet(w, h); paint(w, h, T, v); return lit(v ? 'beam' : 'dark', 0, 0, old, v ? [w * 0.42, h * 0.4, w * 0.62, h * 0.62] : null); }), 0, 0);
  }
  const headBrace = function brace(w, h, t, v) {
    const k = v / 20, p = mixed(BP.after, BP.floor, 0.55); sc = Math.min(h / lerp(0.72, 0.93, span(h, 50, 110)), w / lerp(0.56, 0.74, span(h, 50, 110))); const q = v ? servo(t, 3, 0.42 + k * 0.5, 0.14) : 0, r = v ? servo(t, 5, 0.33 + k * 0.6, 0.12) : 0; p.big = 1.12; p.head = [0.05 + q * 0.012, 1.9]; p.look = v ? [q * 0.2 * (1 - k * 0.7), 0.02 + 0.06 * (1 - k)] : [0.05, 0.7]; p.roll = 14 + r * (5 + k * 12) + (v ? 0 : 16); if (!v) p.head = [0.07, 1.82]; p.ribs = 0.05 + k * 0.45;
    ox = Math.floor(w / 2) + 0.5 - W(0.02); oy = Math.round(h * 0.06 + W(lerp(2.14, 2.24, span(h, 50, 110)))); braceFront(p, t, v ? contact(t) * lerp(0.75, 1, k) : 0);
  };

  /* ==================================================================== the jumpscares: four drawings each, over the dark room
     one sheet as big as the screen, painted again twelve times a second */
  const BIG = { key: '', s: null };
  function whole(g, key, W0, H0, light, pool, paint) { if (BIG.key !== key) { BIG.key = key; fc = 1; S = SUN[light]; sheet(W0, H0); paint(); BIG.s = lit(light, 0, 0, BIG.s, pool); } g.spr(BIG.s, 0, 0); }
  /** one long finger of steel through these points [x, y], w wide at its root: bars that get thinner, a round joint between them, a point */
  function talon(p, w, m, lift) { const n = p.length - 1; for (let i = n - 1; i >= 0; i--) { const a = p[i], b = p[i + 1], wa = w * (1 - i / n * 0.55), wb = i === n - 1 ? 1 : w * (1 - (i + 1) / n * 0.55); on(); bar(a[0], a[1], b[0], b[1], wa, wb, m, lift || 0); off(); if (i) { ball(a[0], a[1], wa * 0.68, M.dark, 1); if (wa > 12) { on(); disc(a[0], a[1], wa * 0.2, wa * 0.2, HOLE); off(0); } } } }
  /** a hand that reaches for you: its palm at p, three fingers and a thumb that hook in toward the middle. s: which side it comes from, L how long its fingers are, off: how far it is turned */
  function claw(p, s, L, off2) {
    const D = PI / 180, dir = a => [-Math.sin(a * D) * s, -Math.cos(a * D)], z = Math.max(1, Math.round(L * 0.032)), go = (q, a, l) => { const d = dir(a); return [q[0] + d[0] * l, q[1] + d[1] * l]; }, f0 = (a, l, r) => { const q = go(p, a, L * r), m = go(q, a - 22, l * L * 0.42), n = go(m, a + 26, l * L * 0.36), e = go(n, a + 78, l * L * 0.4); talon([q, m, n, e], L * 0.115, M.steel, 0); };
    f0(118 + off2 * 60, 0.66, 0.1); f0(-26 + off2 * 90, 0.9, 0.16); f0(44 + off2 * 90, 0.94, 0.16); f0(8 + off2 * 90, 1.05, 0.18);
    on(); const q = []; for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI, u = Math.cos(a) * (Math.cos(a) > 0 ? 0.19 : 0.25), v = Math.sin(a) * (0.17 - Math.cos(a) * -0.03), d = dir(12 + off2 * 90); q.push(p[0] + (d[0] * u - d[1] * v) * L, p[1] + (d[1] * u + d[0] * v) * L); } poly(q, M.white + 1); poly(q.map((v, i) => (i % 2 ? p[1] : p[0]) * 0.2 + v * 0.8), M.white + 0, true);
    for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) { const d = dir(12 + off2 * 90), x = Math.round(p[0] + (d[0] * i * 0.07 - d[1] * j * 0.08) * L), y = Math.round(p[1] + (d[1] * i * 0.07 + d[0] * j * 0.08) * L); for (let e = 0; e < z; e++) row(y + e, x, x + z, HOLE, true); } off();
  }
  /** the lamp when it fills the picture: a dented tin shade, light in hard rings on crumpled tin, a broken bulb, the hot wire, what is left of the cage */
  function lampBig(cx, cy, r, roll, glow, t, o) {
    o = o || {}; const a = roll * PI / 180, ca = Math.cos(a), sa = Math.sin(a), T = (x, y) => [cx + (x * ca - y * sa) * r, cy + (x * sa + y * ca) * r], F = (l, k) => { const p = []; for (const q of l) { const e = T(q[0] * (k || 1), q[1] * (k || 1)); p.push(e[0], e[1]); } return p; }, G = M.glow, g = Math.round(glow * 4);
    const dent = q => 1 - 0.13 * Math.exp(-Math.pow((q + 0.75) / 0.24, 2)) - 0.07 * Math.exp(-Math.pow((q - 2.2) / 0.3, 2)), N0 = 40, loop = (k, wob) => { const l = []; for (let i = 0; i < N0; i++) { const q = i / N0 * 2 * PI - PI, d = lerp(1, dent(q), k > 0.6 ? 1 : 0.4) * k * (1 + (wob ? (hash(i, 9) - 0.5) * wob : 0)); l.push([Math.cos(q) * d, Math.sin(q) * d]); } return l; };
    on(); poly(F(loop(1)), M.tin + 2); { const l = loop(1), n = l.length; for (let i = 0; i < n; i++) { const e = l[i], f = l[(i + 1) % n], x = e[0] * ca - e[1] * sa, y = e[0] * sa + e[1] * ca, q = tone(x, y, 0.1); if (q !== 2) poly(F([[0, 0], [e[0] * 1.1, e[1] * 1.1], [f[0] * 1.1, f[1] * 1.1]]), M.tin + (q === 3 ? 3 : 1), true); if (q === 3) { const A = T(e[0] * 0.975, e[1] * 0.975), B = T(f[0] * 0.975, f[1] * 0.975); brush(A[0], A[1], B[0], B[1], Math.max(1, Math.round(r * 0.014)), M.tin + 4, true); } } for (let i = 0; i < 9; i++) { const q = hash(i, 4) * 6.28, d = 0.93 + hash(i, 5) * 0.03, A = T(Math.cos(q) * d, Math.sin(q) * d), B = T(Math.cos(q + 0.07) * (d - 0.02), Math.sin(q + 0.07) * (d - 0.02)); brush(A[0], A[1], B[0], B[1], 1, M.tin + 1, true); } }
    poly(F(loop(0.9)), HOLE, true); poly(F(loop(0.86)), G + 0, true);
    if (g) { const R = [[0.8, 1], [0.66, 2], [0.53, 3], [0.41, 4], [0.29, 5]], n = 22; for (const [k, q] of R) { if (q > g + 1) continue; poly(F(loop(k, 0.05)), G + q, true); for (let i = 0; i < n; i++) if (hash(i, q) > 0.68) { const e = i / n * 6.283, w = 0.11, i0 = Math.max(0.2, k - 0.15); poly(F([[Math.cos(e) * i0, Math.sin(e) * i0], [Math.cos(e - w) * k * 1.13, Math.sin(e - w) * k * 1.13], [Math.cos(e + w) * k * 1.13, Math.sin(e + w) * k * 1.13]]), G + q, true); } } }
    /* the socket, two posts, the glass that is left */
    poly(F([[-0.15, 0.31], [-0.13, 0.41], [0.13, 0.41], [0.15, 0.31], [0.1, 0.22], [-0.1, 0.22]]), M.tin + 1, true); poly(F([[-0.15, 0.31], [-0.14, 0.34], [0.14, 0.34], [0.15, 0.31]]), M.tin + 3, true); { const w = Math.max(1, Math.round(r * 0.022)); for (const x of [-1, 1]) { const A = T(x * 0.04, 0.24), B = T(x * 0.19, 0.08); brush(A[0], A[1], B[0], B[1], w, HOLE, true); } }
    { const w = Math.max(1, Math.round(r * 0.016)), b = [[-0.13, 0.36], [-0.27, 0.23], [-0.35, 0.05], [-0.34, -0.14], [-0.24, -0.29], [-0.1, -0.36], [-0.02, -0.25], [0.06, -0.38], [0.11, -0.2], [0.22, -0.26], [0.23, -0.1], [0.34, -0.06], [0.35, 0.1], [0.26, 0.25], [0.13, 0.36]]; for (let i = 0; i + 1 < b.length; i++) { const A = T(b[i][0], b[i][1]), B = T(b[i + 1][0], b[i + 1][1]); brush(A[0], A[1], B[0], B[1], w, g ? (i > 4 && i < 11 ? G + 7 : G + 6) : G + 2, true); } for (const q of [[-0.24, -0.29, -0.13, -0.12], [-0.13, -0.12, -0.28, 0.0], [-0.13, -0.12, -0.05, 0.02], [0.34, -0.06, 0.2, 0.02]]) { const A = T(q[0], q[1]), B = T(q[2], q[3]); brush(A[0], A[1], B[0], B[1], 1, G + (g ? 3 : 1), true); } poly(F([[-0.29, 0.1], [-0.29, -0.1], [-0.24, -0.2], [-0.22, -0.18], [-0.25, -0.08], [-0.25, 0.1]]), G + (g ? 6 : 2), true); }
    /* the wire: a coil that was wound by hand and has burnt through. One end stands up, the other one sags. It hardly moves; what jumps is how hot it is */
    { const w = Math.max(1, Math.round(r * 0.024)), n = V6.motion ? Math.floor(t * 10) : 0, j = i => (V6.motion ? (hash(i, n) - 0.5) * 0.008 : 0), arc = u => [lerp(-0.23, 0.23, u) + (u > 0.6 ? 0.02 : 0), 0.12 - 0.27 * Math.sin(Math.pow(u, 0.8) * PI) + (u > 0.6 ? 0.1 * (1 - u) : 0)];
      const run = (u0, u1, turns, seed) => { const p = [], m = turns * 7; for (let i = 0; i <= m; i++) { const v = i / m, c = arc(lerp(u0, u1, v)), a = i / 7 * 2 * PI, e = i < 4 || i > m - 3 ? 0.2 : 1, h2 = (0.05 + 0.028 * hash(Math.floor(i / 7), seed)) * e; p.push(T(c[0] + Math.cos(a) * h2 * 0.62 + j(i + seed * 40), c[1] - Math.sin(a) * h2 + j(i + 20 + seed * 40))); } return p; };
      const runs = [run(0, 0.52, 6, 1), run(0.66, 1, 3, 2)]; for (const e of [w + Math.max(2, Math.round(r * 0.035)), w]) for (const p of runs) for (let i = 0; i + 1 < p.length; i++) { if (e > w && g < 2) continue; brush(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], e, e > w ? HOLE : !g ? G + 3 : hash(i >> 2, n + 60) > 0.24 ? G + 7 : G + 6, true); } }
    off();
    if (o.cage === false) return; const w = r * 0.062, s = M.steel, cur = l => { const p = []; for (let i = 0; i < l.length; i += 2) p.push(T(l[i], l[i + 1])); return curve(p, 3); };
    wire(cur([-0.4, -0.98, -0.46, -0.5, -0.36, 0, -0.44, 0.52, -0.38, 0.98]), w, w, s); wire(cur([0.52, 0.9, 0.45, 0.56, 0.4, 0.3, 0.5, 0.02, 0.62, -0.16]), w, w * 0.6, s); wire(cur([0.42, -0.86, 0.62, -0.62, 0.9, -0.5]), w, w, s); wire(cur([-0.86, 0.5, -0.42, 0.66, 0.08, 0.7, 0.5, 0.62, 0.84, 0.46]), w * 0.9, w * 0.9, s); wire(cur([-1.04, 0.06, -0.72, 0.2, -0.3, 0.29, 0.1, 0.33, 0.6, 0.26, 1.04, 0.04]), w * 1.1, w * 1.1, s);
    for (const [x, y] of [[-0.39, 0.28], [0.41, 0.3], [-0.43, 0.64], [0.48, 0.63]]) { const q = T(x, y); ball(q[0], q[1], w * 0.85, s); }
  }
  /* open: how it takes somebody */
  const LUNGE = { hip: [0, 1.06], waist: [0.03, 1.24], chest: [0, 1.52], neck: [-0.01, 1.78], head: [0.02, 1.84], look: [0, 0], roll: 12, halo: [-0.03, 2.24, -6], sa: [-0.33, 1.8], sb: [0.33, 1.74], ea: [-0.62, 1.46], eb: [0.58, 1.26], wa: [-0.6, 1.8], wb: [0.7, 1.5], ha: [160, 17, -38], hb: [158, 18, -40], za: 1.45, zb: 2.1, pa: [-0.14, 1.12], pb: [0.17, 0.99], ka: [-0.24, 0.6], kb: [0.32, 0.5], fa: [-0.15, 0.05], fb: [0.27, 0.12], toe: [0, 40], ribs: 1, big: 1.3, reach: 1, claw: 1 };
  function scareBrace(g, u, t, W0, H0) {
    const still = !V6.motion, q = still ? 0 : Math.floor(t * 12); if (!still) u = Math.min(1, (q + 0.5) / 12 / 1.1); const tall = W0 < H0 * 0.8, R = Math.min(W0 * (tall ? 0.68 : 0.47), H0 * 0.45), /* a jolt lasts a third of a second: thin bright bars that jump more often than that would flash */ jx = still ? 0 : hash(q >> 2, 1) - 0.5, jy = still ? 0 : hash(q >> 2, 2) - 0.5, key = 'b' + W0 + 'x' + H0 + '|' + q + '|' + u.toFixed(3), X0 = W0 / 2, Y0 = H0 * 0.47;
    if (u < 0.24) whole(g, key, W0, H0, 'dark', null, () => {                                         // it stands there. The lamp looks at something else, then it looks at you
      const p = mixed(BP.after, BP.floor, 0.4), h = Math.min(H0 * 0.86, W0 * 1.5); sc = h / TALL; ox = Math.floor(X0) + 0.5; oy = H0 * 0.97; if (u < 0.12) { p.look = [-0.5, 0.5]; p.roll = -14; p.head = [0.02, 1.84]; } else { p.look = [0, 0]; p.roll = 40; p.head = [0.12, 1.92]; } (sc < 52 ? braceSmall : braceFront)(p, 0, u < 0.12 ? 0.5 : 1);
    });
    else if (u < 0.46) whole(g, key, W0, H0, 'moon', null, () => {                                    // then it comes, and it is open
      const k = Math.pow(span(u, 0.24, 0.46), 1.6), p = mixed(LUNGE, LUNGE, 0); sc = lerp(H0 * 0.5, H0 * 0.98, k) * Math.min(1, W0 / H0 * 1.3); ox = Math.floor(X0 + jx * W0 * 0.012) + 0.5; oy = lerp(H0 * 0.4, H0 * 0.5, k) + sc * 1.84 + jy * H0 * 0.012; p.roll = 12 + jx * 8; p.ribs = 0.6 + k * 0.6; const n = W0 / H0 < 0.8 ? 0.62 : 1; for (const e of ['ea', 'eb', 'wa', 'wb']) p[e][0] *= n;
      const L = Math.min(H0 * 0.46, W0 * 0.42) * lerp(0.75, 1.12, k), P = s => [X0 + s * Math.min(W0 * 0.37, H0 * 0.62) * lerp(1.04, 0.92, k) + jx * 3 * s, H0 * ((s < 0 ? 0.53 : 0.7) + (tall ? 0.09 : 0)) - jy * 2]; for (const s of [-1, 1]) { const q = P(s), e = s < 0 ? 'a' : 'b'; p['w' + e] = [(q[0] - ox) / sc, (oy - q[1] - L * 0.12) / sc]; p['e' + e] = [p['w' + e][0] + s * 0.1, p['w' + e][1] - 0.42]; p['z' + e] = 0.01; } braceFront(p, 0, 1); for (const s of [-1, 1]) claw(P(s), s, L, s < 0 ? 0 : 0.12);
    });
    else if (u < 0.76) whole(g, key, W0, H0, 'beam', [X0, Y0, R * 1.25, R * 1.25], () => {               // its face, with the claws coming round from both sides
      const k = span(u, 0.46, 0.76), r = R * lerp(0.9, 1.12, k), cx = X0 + jx * R * 0.05, cy = Y0 + jy * R * 0.05, wd2 = tall ? W0 * 0.5 : Math.max(W0 * 0.5, R * 1.25), far = Math.max(r * (tall ? 0.62 : 1), wd2 * 0.66);
      for (const s of [-1, 1]) wire([[cx + s * r * 0.5, cy + r * 1.3], [cx + s * r * 1.02, cy + r * 0.5], [cx + s * r * 1.06, cy - r * 0.6], [cx + s * r * 0.9, cy - r * 1.2]], r * 0.06, r * 0.06, M.steel, -1);
      lampBig(cx, cy, r, 14 + jx * 5, 1, t);
      for (let i = 0; i < (tall ? 5 : 3); i++) for (const s of [-1, 1]) { const o = r * ((tall ? -0.12 : 0.2) - k * 0.2), y = cy + r * (0.5 + i * 0.3) + o * 0.5; fang([[cx + s * (r * 2.1 + o), y + r * 1.05], [cx + s * (r * 1.3 + o), y + r * 0.62], [cx + s * (r * 0.72 + o), y + r * 0.16], [cx + s * (r * Math.max(0.3, 0.5 - i * 0.08) + o), y - r * 0.16]], r * 0.17, M.white, true); }
      for (const s of [-1, 1]) for (let i = tall ? -1 : 0; i < 3; i++) { const e = lerp(0, 0.34, k), y = cy + r * (-0.62 + i * 0.5) + (s > 0 ? r * 0.16 : 0), x = cx + s * (wd2 + r * 0.1), z = (j, d) => [x - s * far * (j + e * d), y]; talon([[x, y + r * 0.1], [z(0.34, 1)[0], y - r * 0.18], [z(0.7, 1.3)[0], y - r * 0.02 + i * r * 0.03], [z(0.98, 1.6)[0], y + r * 0.2]], r * 0.13, M.steel); }
    });
    else whole(g, key, W0, H0, 'fire', 0, () => {                                                    // and the last thing: its fingers across your eyes, and the hot wire behind them
      const k = span(u, 0.76, 0.86), r = R * lerp(1.3, 1.5, span(u, 0.76, 1)), cx = X0 + jx * R * 0.03, cy = Y0 + jy * R * 0.03; S = [-0.4, -0.5, 0.2, -0.1];
      on(); poly([0, 0, W0, 0, W0, H0, 0, H0], HOLE); off(0); lampBig(cx, cy, r, 10, u > 0.94 ? 0 : 1, t, { cage: false });
      const F = (s, y0, y1, y2, y3, w, l) => { const x = X0 + s * W0 * 0.56, e = W0 * (lerp(0.5, 0.94, k) + 0.12 * span(u, 0.86, 1)), n = H0 * 0.035 * span(u, 0.8, 1) * (0.5 - y2) * 2; y1 += n / H0; y2 += n / H0; y3 += n / H0; talon([[x, H0 * y0], [x - s * e * 0.34, H0 * y1], [x - s * e * 0.68, H0 * y2], [x - s * e * (l || 0.98), H0 * y3]], w * R, M.steel, -1); };
      F(-1, 0.1, 0.05, 0.16, 0.42, 0.2); F(1, 0.36, 0.2, 0.24, 0.4, 0.2, 0.86); F(-1, 0.44, 0.33, 0.42, 0.62, 0.22, 0.9); F(1, 0.72, 0.58, 0.56, 0.72, 0.22); F(-1, 0.8, 0.72, 0.74, 0.92, 0.21); F(1, 1.04, 0.92, 0.86, 0.98, 0.2, 0.8);
      for (const s of [-1, 1]) { const x = X0 + s * W0 * 0.54, y = H0 * (s < 0 ? 0.5 : 0.76), a = Math.max(W0 * 0.1, R * 0.26); on(); disc(x, y, a, R * 0.52, M.white + 1); disc(x, y, a * 0.8, R * 0.44, M.white + 0, true); for (let i = -3; i <= 3; i++) for (let j = -1; j <= 1; j++) { const z = Math.max(1, Math.round(R * 0.045)), m = Math.round(x + j * a * 0.36), n = Math.round(y + i * R * 0.12); for (let e = 0; e < z; e++) row(n + e, m, m + z, M.rust + 1, true); } off(); }
    });
  }

px.figure('brace', { draw: drawBrace, portrait(g, w, h, t, v) { face(g, w, h, t, v, headBrace); }, scare: { secs: 1.1, frame: scareBrace } });

  /* ============================================================================ THE RESURFACER
     The ice machine from the rink with nobody on it: a snow tank that stands open in front, a seat with the belt done up, two headlights, one of them
     broken and hanging out of its socket. The blade and the auger are under its nose. The pipe that lifts the snow is much longer than the machine is high: it is what
     comes down the chimney, with the auger folded in two at the end of it for jaws, and both lights.
     In metres from the ground under its middle, x to the front, y up. 2.15 to the top of the seat.
     Where it reaches, for whoever places it (h: what draw() is given, face 1): 'rink' from 1.25 h behind the point it stands on to 0.95 h in front of it. 'roof', u 1: its mouth hangs 1.16 h in
     front of that point and h above it, over the chimney, and the pipe's highest place is 1.5 h up. 'chimney', u 1: the points of the jaws are 0.8 h under the edge it comes from, 0.5 h to each side */
  const HIGH = 2.15, xi = x => Math.round(ox + x * sc * fc), yi = y => Math.round(oy - y * sc);
  /** a box from corner to corner, on whole pixels, one pixel at least */
  function box(x0, y0, x1, y1, c, only) { let a = xi(x0), b = xi(x1), e = yi(y1), f = yi(y0); if (a > b) { const q = a; a = b; b = q; } if (b === a) b++; if (f === e) f++; for (let y = e; y < f; y++) row(y, a, b, c, only); }
  const shape = (l, c, only) => { const p = []; for (let i = 0; i < l.length; i += 2) p.push(ox + l[i] * sc * fc, oy - l[i + 1] * sc); poly(p, c, only); };
  /** a headlight: a round housing, and light in it. bad: its glass is broken out of one side, and it only just burns. glow 0 .. 1 */
  function light(cx, cy, r, bad, glow) {
    const G = M.glow, g = Math.round(glow * 4) - (bad ? 1 : 0); if (r < 1.2) { on(); dot(cx, cy, g > 0 ? G + 3 + g - (bad ? 1 : 0) : M.dark + 2); off(0); return; }
    if (r < 3) { on(); disc(cx, cy, r, r, M.dark + 2); disc(cx, cy, r * 0.7, r * 0.7, g > 0 ? G + 1 + g : M.dark + 1, true); if (g > 1) dot(cx, cy, G + 3 + g, true); off(); return; }
    on(); disc(cx, cy, r, r, M.dark + 1); disc(cx + S[0] * r * 0.12, cy + S[1] * r * 0.12, r * 0.92, r * 0.92, M.dark + 3, true); disc(cx, cy, r * 0.8, r * 0.8, HOLE, true); disc(cx, cy, r * 0.72, r * 0.72, G + clamp(g, 0, 2), true); if (g > 0) { disc(cx, cy + r * 0.06, r * 0.54, r * 0.54, G + Math.min(3, g + 1), true); disc(cx, cy + r * 0.12, r * 0.35, r * 0.35, G + Math.min(5, g + 2), true); if (r > 5) disc(cx, cy + r * 0.16, r * 0.18, r * 0.18, G + Math.min(7, g + 3), true); }
    if (r > 6) { const n = Math.max(2, Math.round(r / 5)); for (let i = -n; i <= n; i++) { const x = Math.round(cx + i * r * 0.62 / n), h = r * 0.7 * Math.sqrt(Math.max(0, 1 - Math.pow(i / n * 0.9, 2))); for (let y = Math.round(cy - h); y < cy + h; y += 3) dot(x, y, G + clamp(g - 1 + (Math.abs(x - cx) < r * 0.4 && Math.abs(y - cy) < r * 0.4 ? 2 : 0), 0, 6), true); } }
    if (r > 5) { const q = bad ? [[0.05, -0.1, -0.6, -0.3], [0.05, -0.1, -0.2, 0.62], [0.05, -0.1, 0.55, 0.3]] : [[-0.1, 0.05, -0.55, -0.32], [-0.1, 0.05, 0.3, 0.6]]; for (const l of q) brush(cx + l[0] * r, cy + l[1] * r, cx + l[2] * r, cy + l[3] * r, r > 26 ? 2 : 1, HOLE, true); }
    if (bad) { const p = [[0.05, -0.1], [-0.06, -0.8], [0.4, -0.9], [0.9, -0.4], [0.9, 0.1], [0.5, 0.1], [0.36, -0.16]].reduce((o, e) => o.concat(cx + e[0] * r * 0.86, cy + e[1] * r * 0.86), []); poly(p, HOLE, true); } off();
  }
  /** a screw from a to b: slanted blades that run along it when it turns. w: how wide, at both ends */
  function auger(a, b, wa, wb, turn2, m, lift) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), pitch = Math.max(4, (wa + wb) * 0.42), n = Math.ceil(l / pitch) + 1, L2 = lift || 0, ph = ((turn2 % 1) + 1) % 1, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; on();
    const half = u => lerp(wa, wb, clamp(u, 0, 1)) / 2, pt = (d, v) => { const u = d / l, k = half(u) * v; return [a[0] + dx * d + dy * k, a[1] + dy * d - dx * k]; }, clip2 = d => clamp(d, 0, l);
    bar(a[0], a[1], b[0], b[1], Math.max(1, wa * 0.3), Math.max(1, wb * 0.3), M.dark, 0);
    for (let k = 0; k < 2; k++) for (let i = -1; i <= n; i++) { const d = (i + ph) * pitch + (k ? 0 : pitch / 2), th = pitch * 0.46; if (d + th < 0 || d - pitch * 0.5 > l) continue; const s = k ? 1 : -1, p = [clip2(d), clip2(d + th), clip2(d + th - pitch * 0.5), clip2(d - pitch * 0.5)], A = pt(p[0], s), B = pt(p[1], s), Cc = pt(p[2], -s), D = pt(p[3], -s); poly([A[0], A[1], B[0], B[1], Cc[0], Cc[1], D[0], D[1]], m + clamp((k ? 2 : 0) + L2, 0, 4)); if (k && pitch > 5) { const E = pt(clip2(d + th * 0.45), s), F = pt(clip2(d + th * 0.45 - pitch * 0.5), -s); poly([A[0], A[1], E[0], E[1], F[0], F[1], D[0], D[1]], m + clamp(4 + L2, 0, 4), true); } }
    off();
  }
  /** the pipe along points [x, y], w pixels wide: rings with a dark line between them, a red hose down one side */
  function pipe(p, w, lift) {
    const l = curve(p, 8), step2 = Math.max(2.4, w * 0.3); let d = 0; const Lp = [l[0]]; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], q = Math.hypot(b[0] - a[0], b[1] - a[1]); let e = step2 - d; while (e <= q) { Lp.push([lerp(a[0], b[0], e / q), lerp(a[1], b[1], e / q)]); e += step2; } d = q - (e - step2); }
    for (let i = 0; i + 1 < Lp.length; i++) { const a = Lp[i], b = Lp[i + 1], k = i % 2 ? 1 : 0.86; on(); bar(a[0], a[1], b[0], b[1], w * k, w * k, M.pale, (lift || 0) - (i % 2 ? 0 : 1)); off(w < 9 ? (i % 2 ? undefined : 0) : undefined); }
    if (w > 5) { const h = []; for (let i = 0; i < Lp.length; i += 2) { const a = Lp[Math.max(0, i - 1)], b = Lp[Math.min(Lp.length - 1, i + 1)], q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; h.push([Lp[i][0] + (b[1] - a[1]) / q * w * 0.34, Lp[i][1] - (b[0] - a[0]) / q * w * 0.34]); } if (h.length > 1) wire(h, Math.max(1, w * 0.09), Math.max(1, w * 0.09), M.red, 0, w < 14 ? 0 : undefined); }
    return Lp[Lp.length - 1];
  }
  /** its mouth, looked into: a collar of worn steel, red inside, and a screw without a middle, with teeth where its edge has broken. spin in turns; o.mill: every other turn goes the other way */
  function maw(cx, cy, r, spin, o) {
    o = o || {}; const dm = o.dim || 0, n = r > 60 ? 26 : 16, ringOf = (k, z, tooth, turn2) => { const p = []; for (let i = 0; i < n * (tooth ? 2 : 1); i++) { const m = tooth ? n * 2 : n, q = i / m * 2 * PI + (turn2 || 0) * 2 * PI, d = tooth && i % 2 ? k * lerp(0.62, 0.82, hash(i, 31)) : tooth ? k * lerp(0.95, 1, hash(i, 8)) : k; p.push(cx + Math.cos(q) * d * r, cy + (z || 0) + Math.sin(q) * d * r); } return p; }, hole = (a, b) => a.concat(a[0], a[1], b, b[0], b[1]);
    if (o.collar !== false) { on(); poly(ringOf(1), M.steel + 2 - dm); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, q = tone(Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0.45); if (q !== 2 && (!dm || q === 3)) poly([cx, cy, cx + Math.cos(a) * r * 1.05, cy + Math.sin(a) * r * 1.05, cx + Math.cos(b) * r * 1.05, cy + Math.sin(b) * r * 1.05], M.steel + q - dm, true); } if (r > 9) { poly(ringOf(0.87), M.steel + (dm ? 0 : 1), true); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, q = tone(-Math.cos((a + b) / 2), -Math.sin((a + b) / 2), 0.2); if (q === 3) poly([cx, cy, cx + Math.cos(a) * r * 0.87, cy + Math.sin(a) * r * 0.87, cx + Math.cos(b) * r * 0.87, cy + Math.sin(b) * r * 0.87], M.steel + 4 - dm, true); } } if (r > 30) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.3, z = Math.max(1, Math.round(r * 0.018)); disc(cx + Math.cos(a) * r * 0.935, cy + Math.sin(a) * r * 0.935, z, z, HOLE, true); } }
    else on();
    const R = o.collar === false ? 1.02 : r > 9 ? 0.8 : 0.72; poly(ringOf(R), M.maw + 3 - (dm ? 1 : 0), o.collar !== false); poly(ringOf(R * 0.93), M.maw + 2 - (dm ? 1 : 0), true); poly(ringOf(R * 0.84), M.maw + 1, true);
    if (r < 7) { poly(ringOf(R * 0.55), HOLE, true); const q = spin * 2 * PI; for (let i = 0; i < 3; i++) { const a = q + i * 2.094; dot(cx + Math.cos(a) * r * 0.42, cy + Math.sin(a) * r * 0.42, M.steel + 4, true); } off(); return; }
    /* turn under turn, each smaller and darker */
    poly(ringOf(R * 0.8), HOLE, true); const lv = r > 26 ? 4 : 3; for (let k = lv - 1; k >= 0; k--) { const z = Math.pow(0.7, k), e = R * 0.82 * z, sp = (o.mill ? (k & 1 ? -spin : spin) : spin * (1 + k * 0.12)) + k * 0.19, A = ringOf(e, r * 0.03 * k), B = ringOf(e * (o.bite ? 0.86 : 0.78), r * 0.03 * k, true, sp); poly(hole(A, B), M.steel + clamp(2 - k - dm, 0, 4), true);
      for (let i = 0; i < n; i += 1) { const a = i / n * 2 * PI + sp * 2 * PI, x = Math.cos(a), y = Math.sin(a), q = tone(-x * 0.7, -y * 0.7, 0.62); if ((i + k) % 3 === 0 || q === 1) { const c0 = clamp(q === 1 ? 1 - k : 3 - k - dm, 0, 4), b = (i + 1) / n * 2 * PI + sp * 2 * PI, i0 = B[(i * 2) * 2], i1 = B[(i * 2) * 2 + 1], j0 = B[((i * 2 + 2) % (n * 2)) * 2], j1 = B[((i * 2 + 2) % (n * 2)) * 2 + 1], m0 = B[(i * 2 + 1) * 2], m1 = B[(i * 2 + 1) * 2 + 1], cy2 = cy + r * 0.03 * k; poly([cx + x * e * r, cy2 + y * e * r, cx + Math.cos(b) * e * r, cy2 + Math.sin(b) * e * r, j0, j1, m0, m1, i0, i1], M.steel + c0, true); } } if (r > 24) { for (let i = 0; i < B.length; i += 2) { const j = (i + 2) % B.length; brush(B[i], B[i + 1], B[j], B[j + 1], r > 90 ? 2 : 1, M.steel + clamp(4 - k - dm, 0, 4), true); } }
    } off();
  }
  /* icicles along an edge, the longest where the water came down */
  function icicles(x0, x1, y, n, long, seed, up) { for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + 0.5) / n), h = long * (0.3 + 0.7 * Math.pow(hash(i, seed), 1.6)), w = Math.max(1, sc * 0.05), a = ox + x * sc * fc, b = oy - y * sc, l = Math.max(1, h * sc) * (up ? -1 : 1); if (w < 2.4) { brush(a, b, a, b + l, 1, M.ice + (i % 3 ? 2 : 3)); continue; } poly([a - w * 0.6, b, a + w * 0.6, b, a + w * 0.1, b + l, a - w * 0.1, b + l], M.ice + 2); poly([a - w * 0.6, b, a - w * 0.1, b, a - w * 0.05, b + l * 0.8], M.ice + 4, true); } }

  /* where rust and dirt have run down: broad, then one pixel, then drops */
  function run(x, y, l, c) { const w = l > 26 ? 3 : l > 9 ? 2 : 1; for (let i = 0; i < l; i++) { const f = i / l; if (f > 0.72 && i % 3 === 0) continue; for (let k = 0; k < (f < 0.3 ? w : f < 0.55 ? Math.max(1, w - 1) : 1); k++) dot(x + k, y + i, c, true); } }
  /** the machine from the side, its nose at +x. o.go: how far it has driven (metres), o.lid 0 .. 1 how far the tank stands open, o.glow its lights, o.shake pixels */
  function iceSide(t, o) {
    const s = sc, big = s > 22, mid = s > 12, pa = M.pale, hu = M.hull, go = o.go || 0, L2 = o.lid || 0, stain = (x, y, l, c) => { if (big) run(xi(x), yi(y), l * s, c); };
    /* the cloth it drags, and the box that cuts and washes the ice */
    on(); shape([-2.3, 0.12, -2.62, 0.04, -2.7, 0, -2.2, 0], M.pad + 1); off(); on(); box(-2.36, 0.06, -1.6, 0.62, pa + 2); box(-2.36, 0.52, -1.6, 0.62, pa + 3, true); box(-2.36, 0.06, -1.6, 0.16, pa + 1, true); if (mid) box(-2.36, 0.3, -1.6, 0.36, M.red + 2, true); off(); if (mid) limb([X([-1.9, 0]), Y([0, 0.6])], [X([-1.5, 0]), Y([0, 0.95])], Math.max(1, W(0.05)), Math.max(1, W(0.05)), M.steel, 0);
    /* the seat, with the belt round nobody; the rail behind it; the wheel */
    limb(Q([-1.56, 1.5]), Q([-1.6, 2.0]), Math.max(1, W(0.03)), Math.max(1, W(0.03)), M.steel, 0, big ? undefined : 0); if (mid) limb(Q([-1.6, 2.0]), Q([-1.05, 2.0]), Math.max(1, W(0.03)), Math.max(1, W(0.03)), M.steel, 0, big ? undefined : 0);
    on(); shape([-1.42, 1.62, -1.5, 2.16, -1.36, 2.18, -1.24, 1.74, -0.94, 1.74, -0.94, 1.6], M.dark + 2); shape([-1.42, 1.62, -1.5, 2.16, -1.44, 2.17, -1.34, 1.62], M.dark + 3, true); off(); if (mid) { on(); const a = Q([-1.4, 2.0]), b = Q([-1.05, 1.76]); brush(a[0], a[1], b[0], b[1], big ? 2 : 1, M.red + 2); off(0); }
    { const a = Q([-0.68, 1.6]), b = Q([-0.78, 1.96]), sp = V6.motion ? servo(t, 51, 0.28, 0.5) : 0.2; limb(a, b, Math.max(1, W(0.05)), Math.max(1, W(0.05)), M.dark, 1, mid ? undefined : 0); if (mid) limb(Q([-0.9 - sp * 0.03, 1.88 + sp * 0.04]), Q([-0.64 + sp * 0.03, 2.04 - sp * 0.04]), Math.max(1, W(0.05)), Math.max(1, W(0.05)), M.dark, 2); }
    /* far wheels, then the hull with its arches */
    for (const x of [-0.98, 0.86]) { on(); disc(ox + (x + 0.14) * s * fc, oy - 0.36 * s, 0.33 * s, 0.33 * s, M.tire + 0); off(); }
    on(); box(-1.6, 0.36, 1.46, 1.0, hu + 2); box(-1.6, 0.36, 1.46, 0.52, hu + 1, true); if (mid) for (const [x, y, w, h] of [[-1.58, 0.36, 0.3, 0.14], [-0.44, 0.36, 0.2, 0.1], [0.1, 0.36, 0.26, 0.18], [1.24, 0.4, 0.22, 0.2]]) { box(x, y, x + w, y + h, M.rust + 1, true); box(x + 0.05, y + h, x + w * 0.6, y + h + 0.05, M.rust + 1, true); } box(-1.56, 0.98, -0.82, 1.6, hu + 2); box(-1.56, 1.52, -0.82, 1.6, hu + 3, true); if (mid) { box(-0.92, 0.98, -0.82, 1.6, hu + 1, true); for (const x of [-0.4, 0.3]) box(x, 0.36, x + 0.02, 1.0, hu + 1, true); } for (const [x, y, l] of [[-1.3, 1.0, 0.4], [-0.5, 0.95, 0.3], [0.1, 0.98, 0.5], [0.42, 0.98, 0.3], [1.36, 0.95, 0.4], [-1.1, 1.5, 0.4]]) stain(x, y, l, hu + 1);
    for (const x of [-0.98, 0.86]) disc(ox + x * s * fc, oy - 0.36 * s, 0.44 * s, 0.44 * s, HOLE, true); off();
    /* the snow tank, its stripes, the lid that chews */
    on(); box(-0.46, 0.96, 1.5, 1.72, pa + 2); if (fc * S[0] < 0) box(-0.46, 0.96, -0.3, 1.72, pa + 3, true); else box(1.34, 0.96, 1.5, 1.72, pa + 3, true); box(-0.46, 1.6, 1.5, 1.72, pa + 1, true); box(-1.6, 0.96, 1.5, 1.08, pa + 3); box(-1.6, 0.98, 1.5, 1.02, M.red + 2, true); if (big) box(-1.6, 1.055, 1.5, 1.07, M.red + 2, true); for (const [x, y, l] of [[-0.2, 1.7, 0.4], [0.24, 1.7, 0.55], [0.6, 1.7, 0.3], [1.02, 1.7, 0.6], [1.24, 1.7, 0.3]]) stain(x, y, l, pa + 1); if (big) { box(0.5, 1.1, 0.52, 1.7, pa + 1, true); stain(0.9, 1.3, 0.3, M.rust + 2); } off();
    { const a = -0.44, y = 1.72, up = L2 * 0.62, F = (x, h) => [x - (x - a) * up * 0.16, y + h + (x - a) * up]; const A = F(a, 0), B = F(1.56, -0.06), D = F(1.56, 0.1), E = F(1.3, 0.22), H = F(-0.3, 0.22); if (up > 0.02) { on(); shape([a, y, 1.46, y, B[0], B[1]], M.maw + 1); off(); }
      on(); shape([A[0], A[1], B[0], B[1], D[0], D[1], E[0], E[1], H[0], H[1]], pa + 2); shape([A[0], A[1] + 0.1, D[0], D[1], E[0], E[1], H[0], H[1]], pa + 3, true); if (mid) shape([H[0], H[1] - 0.04, E[0], E[1] - 0.04, E[0], E[1], H[0], H[1]], pa + 4, true); off();
      on(); const n = s < 9 ? 3 : 6; for (let i = 0; i < n; i++) { const x = lerp(0.3, 1.5, (i + 0.5) / n), q = F(x, -0.05), h = 0.12 + 0.36 * Math.pow(hash(i, 12), 1.3), p0 = Q(q); if (s < 24) brush(p0[0], p0[1], p0[0], p0[1] + h * s, 1, M.ice + (i % 2 ? 3 : 2)); else { poly([p0[0] - W(0.035), p0[1], p0[0] + W(0.035), p0[1], p0[0], p0[1] + h * s], M.ice + 2); brush(p0[0] - 1, p0[1], p0[0] - 1, p0[1] + h * s * 0.6, 1, M.ice + 4, true); } } off(big ? undefined : 0); }
    /* near wheels */
    for (const x of [-0.98, 0.86]) { const cx = ox + x * s * fc, cy = oy - 0.36 * s, r = 0.36 * s; on(); disc(cx, cy, r, r, M.tire + 1); if (r > 5) disc(cx + S[0] * r * 0.1, cy + S[1] * r * 0.1, r * 0.86, r * 0.86, M.tire + 3, true); disc(cx, cy, r * 0.62, r * 0.62, M.tire + 1, true); disc(cx, cy, r * 0.52, r * 0.52, pa + 1, true); const q = go / 0.36 * fc; if (r > 4) { for (let i = 0; i < 5; i++) { const a = q + i * 1.2566; dot(cx + Math.cos(a) * r * 0.34, cy + Math.sin(a) * r * 0.34, HOLE, true); } disc(cx, cy, r * 0.14, r * 0.14, HOLE, true); if (r > 9) for (let i = 0; i < 12; i++) { const a = q + i * 0.5236; dot(cx + Math.cos(a) * r * 0.93, cy + Math.sin(a) * r * 0.93, M.steel + 4, true); } } else dot(cx + Math.cos(q) * r * 0.3, cy + Math.sin(q) * r * 0.3, pa + 4, true); off(); }
    /* under its nose: the bumper, the auger, the blade */
    if (!o.bare) { limb(Q([1.36, 0.46]), Q([1.62, 0.34]), Math.max(1, W(0.07)), Math.max(1, W(0.07)), M.steel, 0, mid ? undefined : 0); const a = Q([1.56, 0.26]); if (s > 9) { on(); disc(a[0], a[1], W(0.19), W(0.19), M.steel + 1); if (s > 16) for (let i = 0; i < 3; i++) { const e = go * 3 + t * 2 + i * 2.094; brush(a[0], a[1], a[0] + Math.cos(e) * W(0.16), a[1] + Math.sin(e) * W(0.16), Math.max(1, W(0.05)), M.steel + 3, true); } off(); } on(); shape([1.2, 0.08, 1.28, 0.02, 1.9, 0.02, 2.06, 0.2, 1.86, 0.1, 1.3, 0.1], M.steel + 3); shape([1.2, 0.02, 1.9, 0.02, 1.9, 0.05, 1.2, 0.05], M.steel + 4, true); off(); }
    /* the light: one seen from the side, and a little of it on the ice */
    const g = o.glow === undefined ? 1 : o.glow; if (!o.blind) { const c = Q([1.5, 0.76]), r = Math.max(1, W(0.13)); on(); box(1.42, 0.62, 1.52, 0.9, M.dark + 2); off(); on(); if (r < 1.6) { dot(c[0], c[1], g > 0.2 ? M.glow + 6 : M.dark + 2); dot(c[0], c[1] - 1, g > 0.2 ? M.glow + 4 : M.dark + 2); } else { disc(c[0], c[1], r * 0.6, r, g > 0.2 ? M.glow + 4 : M.dark + 1); disc(c[0] + fc * r * 0.1, c[1] + r * 0.1, r * 0.35, r * 0.6, g > 0.2 ? M.glow + 6 : M.dark + 1, true); } off(big ? undefined : 0);
      if (g > 0.2 && o.spill !== false) { on(); const y = Math.round(oy) - 1; for (const [x0, x1, d, c0] of [[2.15, 2.7, 0, 2], [2.35, 3.2, 1, 1], [2.9, 3.4, 0, 1]]) { const p0 = xi(x0), p1 = xi(x1); row(y + d, Math.min(p0, p1), Math.max(p0, p1), M.glow + c0); } off(0); } }
  }

  /** the machine from the front. o.glow, o.turn the auger, o.lid, o.top: draw what stands behind the tank */
  function iceFront(t, o) {
    const s = sc, big = s > 40, mid = s > 13, pa = M.pale, hu = M.hull, g = o.glow, sh = o.shake || 0, st = (x, y, l, c) => { if (s > 24) run(xi(x), yi(y), l * s, c); };
    /* behind: the rail, the seat, the wheel nobody holds */
    if (o.top !== false) { for (const x of [-0.5, 0.5]) limb(Q([x, 1.8]), Q([x, 2.06]), Math.max(1, W(0.035)), Math.max(1, W(0.035)), M.steel, -1, mid ? undefined : 0); on(); shape([-0.26, 1.8, -0.25, 2.12, -0.18, 2.17, 0.2, 2.19, 0.26, 2.12, 0.25, 1.8], M.dark + 2); shape([-0.26, 1.8, -0.25, 2.12, -0.18, 2.17, -0.1, 2.17, -0.12, 1.8], M.dark + 3, true); if (mid) { const a = Q([-0.24, 2.12]), b = Q([0.22, 1.84]); brush(a[0], a[1], b[0], b[1], Math.max(1, Math.round(W(0.05))), M.red + 2, true); } off(); }
    /* wheels */
    for (const x of [-0.74, 0.74]) { on(); box(x - 0.13, 0.02, x + 0.13, 0.6, M.tire + 2); box(x - 0.13, 0.02, x - 0.05, 0.6, M.tire + 3, true); if (mid) for (let i = 0; i < 6; i++) box(x - 0.13, 0.06 + i * 0.09, x + 0.13, 0.08 + i * 0.09, M.tire + 0, true); off(); }
    /* the tank: a box that stands open, red and dark inside */
    on(); box(-0.82, 0.94, 0.82, 1.74, pa + 2); box(-0.82, 0.94, -0.74, 1.74, pa + 3, true); box(0.74, 0.94, 0.82, 1.74, pa + 1, true); box(-0.75, 1.16, 0.75, 1.76, M.maw + 1, true); shape([-0.75, 1.16, 0.75, 1.16, 0.5, 1.3, -0.5, 1.3], M.maw + 3, true); shape([-0.75, 1.16, -0.5, 1.3, -0.5, 1.8, -0.75, 1.8], M.maw + 2, true); box(-0.5, 1.3, 0.5, 1.8, HOLE, true); if (big) { for (const x of [-0.68, -0.6, 0.63, 0.7]) st(x, 1.7, 0.5, M.maw + (x < 0 ? 1 : 0)); } off();
    /* what waits in it: the pipe, folded up, and the end of it */
if (o.pipe !== false && mid) { const y = 1.47 + (o.peek || 0), q = Q([0.06, y]); wire(curve([Q([-0.42, y + 0.2]), Q([-0.26, y + 0.24]), Q([-0.02, y + 0.08])], 3), W(0.2), W(0.2), M.dark, -1); maw(q[0], q[1], W(0.17), o.turn || 0, { dim: 2 }); }
    on(); icicles(-0.7, 0.7, 1.17, s < 20 ? 5 : 9, 0.16, 5, true); off(big ? undefined : 0);
    /* the band with its stripes, the panel with the grille */
    on(); box(-0.84, 0.94, 0.84, 1.16, pa + 2); box(-0.84, 1.12, 0.84, 1.17, M.rust + 2, true); box(-0.84, 1.03, 0.84, 1.08, M.red + 2, true); if (mid) box(-0.84, 0.965, 0.84, 0.985, M.red + 1, true); st(-0.5, 1.1, 0.12, pa + 1); st(0.36, 1.1, 0.14, pa + 1); off();
    on(); box(-0.82, 0.5, 0.82, 0.94, hu + 2); box(-0.82, 0.88, 0.82, 0.94, hu + 3, true); box(-0.82, 0.5, 0.82, 0.58, hu + 1, true); box(0.74, 0.5, 0.82, 0.94, hu + 1, true); for (const x of [-0.79, -0.42, 0.42, 0.45, 0.78]) st(x, 0.93, 0.36, hu + 1); st(-0.44, 0.93, 0.3, M.rust + 1); st(0.8, 0.9, 0.3, M.rust + 1); box(-0.37, 0.6, 0.37, 0.88, M.dark + 1, true); if (mid) for (let i = 0; i < 4; i++) box(-0.35, 0.625 + i * 0.066, 0.35, 0.655 + i * 0.066, M.steel + (i ? 2 : 3), true); off();
    /* the lid, with the ice that hangs from it */
    { const y = 1.7 + (o.lid || 0) * 0.16; on(); icicles(-0.78, 0.78, y - 0.0, s < 9 ? 5 : s < 20 ? 7 : 13, 0.4, 12); off(big ? undefined : 0); on(); shape([-0.87, y, 0.87, y, 0.87, y + 0.12, 0.66, y + 0.25, -0.66, y + 0.25, -0.87, y + 0.12], pa + 2); shape([-0.87, y + 0.11, 0.87, y + 0.11, 0.66, y + 0.25, -0.66, y + 0.25], pa + 3, true); if (mid) shape([-0.74, y + 0.2, 0.74, y + 0.2, 0.62, y + 0.27, -0.62, y + 0.27], pa + 4, true); if (mid) box(-0.87, y, 0.87, y + 0.03, pa + 1, true); st(-0.6, y + 0.12, 0.12, pa + 1); st(0.1, y + 0.12, 0.12, pa + 1); st(0.52, y + 0.12, 0.12, pa + 1); off(); }
    /* the lights: one in its socket, one that hangs out of it by its cable */
    { const r = Math.max(0.8, W(0.145)), a = Q([0.6, 0.73]), b = Q([-0.62, 0.62]), e = Q([-0.6, 0.76]); on(); box(-0.75, 0.62, -0.45, 0.9, M.dark + 2); disc(e[0], e[1], r * 0.8, r * 0.8, HOLE, true); off(mid ? undefined : 0); on(); box(0.45, 0.58, 0.75, 0.88, M.dark + 2); off(mid ? undefined : 0); if (big) wire([[e[0], e[1]], [e[0] + r * 0.5, e[1] + r * 0.1], [b[0] + r * 0.4, b[1]]], Math.max(1, W(0.025)), Math.max(1, W(0.025)), M.dark, 2); light(a[0], a[1], r, false, g); light(b[0], b[1] + (sh ? 1 : 0), r, true, g); }
    /* the bumper, the auger in two halves that turn against each other, and the blade */
    on(); box(-0.84, 0.4, 0.84, 0.5, M.dark + 2); box(-0.84, 0.47, 0.84, 0.5, M.dark + 4, true); off();
    on(); box(-0.84, 0.1, 0.84, 0.42, HOLE); off(0);
    { const a = Q([-0.86, 0.26]), m = Q([0, 0.26]), b = Q([0.86, 0.26]), w = W(0.27), tu = o.turn || 0; if (s > 11) { auger(a, m, w, w, tu, M.steel, -1); auger(b, m, w, w, tu, M.steel, -1); ball(m[0], m[1], W(0.1), M.dark, 1); } else { on(); box(-0.86, 0.14, 0.86, 0.38, M.steel + 1); off(); }
      on(); shape([-1.04, 0.36, -0.94, 0.1, -0.9, 0.02, 0.9, 0.02, 0.94, 0.1, 1.04, 0.36, 0.84, 0.17, 0.3, 0.13, -0.3, 0.13, -0.84, 0.17], M.steel + 2); shape([-1.04, 0.0, 1.04, 0.0, 1.04, 0.07, 0.3, 0.06, -0.3, 0.06, -1.04, 0.07], M.steel + 4, true); if (s > 24) for (const x of [-0.7, -0.34, 0.12, 0.44, 0.78]) shape([x - 0.03, 0, x + 0.035, 0, x + 0.005, 0.07], HOLE, true); off(); }
  }

  /** the end of the pipe, from the front: it hangs from (x, y), D pixels long. The collar, a jaw on each side with the auger in it, the two lights on their cables.
      o: sway -1 .. 1, open 0 .. 1 how far the jaws are apart, spin, mill: the mouth's own turn, if it isn't spin, glow, neck: points of the pipe, or none */
  function iceHead(x, y, D, o) {
    const q = o.open === undefined ? 0.5 : o.open, sw = o.sway || 0, c = [x + sw * D * 0.05, y + D * 0.46], r = D * 0.185, mir = fc, P2 = (a, b) => [x + a * D * mir, y + b * D], small = D < 60, wd1 = Math.max(1, D * 0.02);
    pipe(o.neck || [[x, y - D * 0.2], [x - sw * D * 0.03, y + D * 0.12], [c[0], c[1] - r * 0.5]], D * 0.2);
    /* lights: the good one looks at you, the other one hangs */
    const a = [x + (0.245 + q * 0.03) * D * mir + sw * D * 0.03, y + (0.3 + sw * 0.015) * D], b = [x - (0.25 + q * 0.03) * D * mir + sw * D * 0.045, y + (0.235 - sw * 0.02) * D], lr = D * 0.078;
    for (const e of [a, b]) wire(curve([[c[0], c[1] - r * 0.4], [lerp(c[0], e[0], 0.6), Math.max(c[1] - r * 0.1, e[1]) + D * 0.03], [e[0], e[1] + lr * 0.6]], 4), wd1, wd1, M.dark, small ? 1 : 2, small ? 0 : undefined);
    light(b[0], b[1], lr, true, o.glow); light(a[0], a[1], lr, false, o.glow);
    /* a jaw: half a hood, blue once, then the screw in the open, then the long shoe of the blade */
    const jaw = (sd, S0, E, T0, ph) => {
      const s0 = P2(sd * S0[0], S0[1]), e = P2(sd * E[0], E[1]), tp0 = P2(sd * T0[0], T0[1]), w = D * 0.15; auger(e, [lerp(e[0], tp0[0], 0.72), lerp(e[1], tp0[1], 0.72)], w * 0.95, w * 0.5, ph, M.steel, 0);
      const bw = [e[0] + sd * mir * D * 0.085, e[1] - D * 0.05]; fang([bw, [lerp(e[0], tp0[0], 0.35) + sd * mir * D * 0.12, lerp(e[1], tp0[1], 0.4)], [lerp(e[0], tp0[0], 0.75) + sd * mir * D * 0.075, lerp(e[1], tp0[1], 0.8)], tp0], Math.max(2, D * 0.085), M.steel, false);
      if (D > 90) { on(); for (let i = 0; i < 5; i++) { const u = 0.3 + i * 0.13, x0 = lerp(e[0], tp0[0], u) + sd * mir * D * (0.095 - u * 0.03), y0 = lerp(e[1], tp0[1], u + 0.02), z = D * (0.045 - u * 0.02); poly([x0, y0 - z * 0.7, x0, y0 + z * 0.7, x0 - sd * mir * z * 1.8, y0 + z * 0.9], M.steel + 3); } off(); }
      on(); bar(s0[0], s0[1], e[0], e[1], w * 0.62, w * 0.9, M.hull, S === SUN.fire ? 0 : -1); if (!small) { const A = (u, v) => [lerp(s0[0], e[0], u) + v * w * 0.4 * (e[1] - s0[1]) / D, lerp(s0[1], e[1], u) + v * w * 0.4]; /* what is left of the paint: rust from the edges in */ for (let i = 0; i < 5; i++) { const u = 0.3 + (i + hash(i, sd + 3) * 0.6) * 0.15, v = i % 2 ? 1 : -1, l = 0.05 + hash(i, sd + 9) * 0.08, a0 = A(u - l, v), a1 = A(u + l, v), a2 = A(u + l * 0.4, v * 0.1), a3 = A(u - l * 0.6, v * 0.35); poly([a0[0], a0[1], a1[0], a1[1], a2[0], a2[1], a3[0], a3[1]], M.rust + (S === SUN.fire ? 2 : 1), true); } } off(); joint(e, D * 0.055); };
    jaw(-1, [0.1, 0.5], [0.3 + q * 0.12, 0.56 + (o.a || 0)], [0.13 + q * 0.16, 0.99 + (o.a || 0) * 0.3], o.spin); jaw(1, [0.1, 0.5], [0.3 + q * 0.12, 0.64 + (o.b || 0)], [0.05 + q * 0.18, 1.04 + (o.b || 0) * 0.2], o.spin + 0.4);
    if (o.mill === undefined) maw(c[0], c[1], r, o.spin); else maw(c[0], c[1], r, o.mill, { mill: 1 });
  }

  /* ---- where it is. The engine shakes it by one pixel, the lid chews */
  const engine = t => (V6.motion ? Math.floor(t * FPS) % 3 === 0 ? 1 : 0 : 0), chew = t => { if (!V6.motion) return 0.1; const c = (t % 5.2) / 5.2; return c < 0.5 ? Math.sin(c * PI) * 0.3 : c < 0.56 ? 0.3 - (c - 0.5) / 0.06 * 0.3 : 0; };
  function lap(u) { const a = ((u % 1) + 1) % 1; const go = a < 0.42 ? [lerp(-1, 1, a / 0.42), 0, 1] : a < 0.5 ? [1, (a - 0.42) / 0.08, a < 0.46 ? 1 : -1] : a < 0.92 ? [lerp(1, -1, (a - 0.5) / 0.42), 1, -1] : [-1, 1 - (a - 0.92) / 0.08, a < 0.96 ? -1 : 1]; return { x: go[0], z: go[1], face: go[2] }; }
  function drawIce(g, o) {
    const kk = hard(o), t = step(o.t || 0), u = o.u || 0, h = o.h, place = o.place === 'rink' || o.place === 'roof' || o.place === 'chimney' ? o.place : 'after', fc0 = o.face < 0 ? -1 : 1, e = engine(t), glow = V6.motion ? clamp(1 - twitch(t, 75, 6.1, 0.12) * 0.6 - twitch(t, 76, 4.3, 0.1) * 0.5, 0, 1) : 1;
    const u2 = place === 'rink' ? Math.round(u * 400) / 400 : Math.round(u * 40) / 40, key = 'r' + place + '|' + h.toFixed(1) + '|' + o.light + '|' + fc0 + '|' + t + '|' + u2 + '|' + kk + '|' + V6.motion;
    const s = kept(key, old => {
      fc = fc0; S = SUN[o.light] || SUN.dark; sc = h / HIGH; const spin = V6.motion ? t * 0.8 : 0.1;
      if (place === 'chimney') { const D = h * 0.8, w = Math.ceil(D * 1.3) + 8, H = Math.ceil(D * 1.08) + 8, a = V6.motion ? servo(t, 65, 0.6, 0.2) * 0.05 : 0.03, b = V6.motion ? servo(t, 66, 0.55, 0.2) * 0.05 : -0.02; sheet(w, H); ox = w / 2; oy = 0; const k = smooth(u2), up = (1 - k) * D * 0.86, q = Math.floor(t * FPS), j = kk * (hash(q, 92) - 0.5) * 2; /* kk: it strikes the stones. The jaws snap, and it jerks */ iceHead(w / 2, -up, D, { sway: (V6.motion ? servo(t, 63, 0.4, 0.2) : 0.3) + j, open: 0.15 + 0.5 * k - (q % 2 ? 0.4 : -0.1) * kk, spin: spin + u2 * 2 + kk * t, glow, a, b: b - 0.02 }); return lit(o.light, w / 2, 0, old); }
      if (place === 'after') { const w = Math.ceil(sc * 2.3) + 10, H = Math.ceil(sc * 2.5) + 10; sheet(w, H); ox = Math.floor(w / 2) + 0.5; oy = H - 5; const y = oy; oy -= e; iceFront(t, { glow, turn: spin, lid: chew(t), shake: e }); return lit(o.light, ox, y, old, h < 120 || o.light !== 'fire' ? null : [ox - sc * 0.7, y - sc * 0.4, sc * 1.7, sc * 1.7]); }
      if (place === 'roof') {                                                                       // the tank is open, and the pipe comes up out of it, over, and down into the chimney
        const w = Math.ceil(sc * 7.2) + 12, H = Math.ceil(sc * 4) + 12, k = smooth(u2); sheet(w, H); ox = Math.floor(w / 2 - fc * sc * 0.7) + 0.5; oy = H - 5; const y = oy; oy -= e; iceSide(t, { go: u2 * 1.2, lid: 0.3 + k * 0.6, glow, bare: true, blind: k > 0.12, spill: false });
        if (k > 0.12) { const all = curve([Q([0.98, 1.84]), Q([1.34, 2.04]), Q([1.52, 2.7]), Q([1.94, 3.1]), Q([2.36, 2.86]), Q([2.5, 2.2])], 8), n = Math.max(3, Math.round(all.length * k)), N1 = all.slice(0, n), end = N1[n - 1], D = sc * lerp(0.7, 1.15, k); iceHead(end[0], end[1] - D * 0.34, D, { neck: N1.filter((q, i) => i % 6 === 0 || i === n - 1), sway: V6.motion ? servo(t, 63, 0.4, 0.2) * 0.6 : 0, open: 0.4 + k * 0.4, spin, glow }); } return lit(o.light, ox, y, old);
      }
      const w = Math.ceil(sc * 6.6) + 10, H = Math.ceil(sc * 2.6) + 8; sheet(w, H); ox = Math.floor(w / 2 - fc * sc * 0.4) + 0.5; oy = H - 5; const y = oy; oy -= e; iceSide(t, { go: u2 * 34, lid: chew(t), glow }); return lit(o.light, ox, y, old);
    });
    g.spr(s, o.x, o.y);
  }
  const headIce = function ice(w, h, t, v) {
    const k = v / 20, e = v ? engine(t * (1 + k)) : 0; sc = Math.max(w / 1.76, h / 2.4); ox = Math.floor(w / 2) + 0.5; oy = Math.round(h * 0.5 + sc * 1.13) - (e && h > 60 ? 1 : 0);
    iceFront(t, { glow: v ? lerp(0.8, 1, k) * (V6.motion ? 1 - twitch(t, 75, 5, 0.12) * 0.7 : 1) : 0, turn: v && V6.motion ? t * (0.4 + k * 1.6) : 0.1, lid: v ? chew(t) * (1 + k) : 0, shake: e });
  };

  /* It hangs in the hearth as it did all along, its lights come up, and then the pipe rears out of the chimney and the mouth comes down on you. Nothing in it may flash: the
     rings of teeth turn slowly, one against the other, a jolt lasts a sixth of a second, and the hurry is in how fast it grows and in the screws of its jaws */
  function scareIce(g, u, t, W0, H0) {
    const still = !V6.motion, q = still ? 0 : Math.floor(t * 12); if (!still) { u = Math.min(1, (q + 0.5) / 12 / 1.2); t = q / 12; } const jx = still ? 0 : (hash(q >> 1, 1) - 0.5) * 2, jy = still ? 0 : (hash(q >> 1, 2) - 0.5) * 2, key = 'r' + W0 + 'x' + H0 + '|' + q + '|' + u.toFixed(3), tall = W0 < H0 * 0.8, X0 = W0 / 2, spin = still ? 0.1 : t, mill = still ? 0.02 : t * 0.08;
    const at0 = px.spot && px.spot() === 'fire' && px.room && px.room.stand ? px.room.stand('resurfacer', 'chimney') : null, hx = at0 ? at0.x : X0, hy = at0 ? at0.y : -H0 * 0.04, D0 = at0 ? at0.h * 0.8 : H0 * 0.6;      // where it hung
    if (u < 0.18) whole(g, key, W0, H0, 'dark', null, () => {                                              // still in the hearth: the lights go up, the jaws open, and it lifts its head
      const k = span(u, 0.05, 0.18), D = D0 * lerp(1, 1.12, k); iceHead(hx + jx * k * 2, hy, D, { sway: lerp(0.5, -0.1, k), open: 0.3 + k * 0.5, spin, mill, glow: u < 0.07 ? 0.5 : 1, a: 0.02 - 0.06 * k, b: -0.02 - 0.05 * k });
      if (at0) { const n = Math.max(0, Math.round(hy)) * LW; C.fill(0, 0, n); K.fill(0, 0, n); }        // what is higher than the opening's edge is up the chimney
    });
    else if (u < 0.44) whole(g, key, W0, H0, u < 0.26 ? 'dark' : 'moon', null, () => {                     // out of it: the pipe goes up in a bow over your head, and the end of it comes down
      const k = span(u, 0.18, 0.44), D = lerp(D0 * 1.2, H0 * 1.12, Math.pow(k, 1.5)), n = Math.min(D, W0 * lerp(0.84, 1.08, k)); fc = 1; const x0 = lerp(hx, X0, k) + jx * W0 * 0.006, y0 = lerp(hy + D0 * 0.02, -H0 * 0.03, k) + jy * H0 * 0.005 + (D - n) * 0.34;
      if (at0) { const a = D0 * 0.2, top = Math.min(-a, y0 - n * 0.3); pipe([[hx, hy + D0 * 0.1], [hx - D0 * 0.3 * k, hy - D0 * 0.12], [hx - D0 * 0.42 * k, hy - D0 * 0.6], [hx - D0 * 0.2 * k, top]], a, -1); }
      iceHead(x0, y0, n, { neck: [[x0 + n * 0.04, Math.min(-n * 0.2, y0 - n * 0.2)], [x0 + n * 0.03, Math.min(y0 * 0.5, y0 - n * 0.05)], [x0, y0 + n * 0.14], [x0 + jx * n * 0.02, y0 + n * 0.37]], sway: jx * 0.4, open: 0.6 + k * 0.7, spin, mill, glow: 1, a: -0.04 - 0.05 * k, b: -0.05 - 0.05 * k });
    });
    else if (u < 0.74) whole(g, key, W0, H0, 'beam', [X0, H0 * 0.5, Math.min(W0, H0 * 1.1) * 0.62, Math.min(W0, H0 * 1.1) * 0.62], () => {      // its mouth, the lights on both sides, the blades coming round
      const k = span(u, 0.44, 0.74), R = Math.min(W0 * (tall ? 0.47 : 0.36), H0 * 0.36) * lerp(0.84, 1.3, k * k * 0.5 + k * 0.5), cx = X0 + jx * R * 0.022, cy = H0 * (tall ? 0.53 : 0.47) + jy * R * 0.022, n = tall ? W0 * 0.42 : Math.min(W0 * 0.5, R * 1.9), up = tall ? R * 0.86 : 0; fc = 1;
      pipe([[cx + R * 0.1, -R * 0.4], [cx + R * 0.04, cy - R * 0.9], [cx, cy - R * 0.3]], R * 1.25, -1); for (const s of [-1, 1]) wire(curve([[cx + s * R * 0.5, cy + R * 0.2], [cx + s * R * 1.25, cy + R * 0.1], [cx + s * n * 0.86, cy - up - R * (s > 0 ? 0.66 : 0.3)]], 5), R * 0.07, R * 0.07, M.dark, 1); light(cx - n * 0.9, cy - up - R * 0.42, R * 0.42, true, 1); light(cx + n * 0.88, cy - up - R * 0.76, R * 0.44, false, 1);
      for (const s of [-1, 1]) { const o0 = R * 0.35 * (1 - k); on(); bar(cx + s * R * 0.5, cy + R * 0.6, cx + s * (R * 1.7 + o0), cy + R * 1.0, R * 0.5, R * 0.7, M.hull, -1); for (let i = 0; i < 5; i++) { const x = cx + s * R * (0.86 + i * 0.2 + hash(i, s + 2) * 0.1), y = cy + R * (0.62 + i * 0.066), v = i % 2 ? 1 : -1, l = R * (0.08 + hash(i, s + 4) * 0.1); poly([x - l, y + v * R * 0.42, x + l, y + v * R * 0.42, x + l * 0.6, y + v * R * 0.12, x - l * 0.5, y + v * R * 0.2], M.rust + 2, true); } off(); auger([cx + s * (R * 1.7 + o0), cy + R * 1.05], [cx + s * (R * 0.75 + o0), cy + R * 1.5], R * 0.62, R * 0.4, spin, M.steel, 0); }
      maw(cx, cy, R, mill, { mill: 1 }); for (const s of [-1, 1]) { const o0 = R * 0.35 * (1 - k); if (tall) fang([[cx + s * (R * 0.95 + o0), cy + R * 3], [cx + s * (R * 1.02 + o0), cy + R * 2.2], [cx + s * (R * 0.9 + o0), cy + R * 1.6], [cx + s * (R * 0.24 + o0), cy + R * (s > 0 ? 1.12 : 0.86)]], R * 0.42, M.steel, true); else fang([[cx + s * (R * 1.9 + o0), cy + R * 1.5], [cx + s * (R * 1.55 + o0), cy + R * 0.72], [cx + s * (R * 1.0 + o0), cy + R * 0.5], [cx + s * (R * 0.42 + o0), cy + R * (s > 0 ? 0.62 : 0.4)]], R * 0.3, M.steel, true); }
    });
    else whole(g, key, W0, H0, 'beam', 0, () => {                                                       // and then you are in it, and on your way down
      const k = span(u, 0.74, 1), R = Math.max(W0, H0) * 0.6 * Math.pow(2, k), cx = X0 + jx * W0 * 0.005, cy = H0 * 0.5 + jy * H0 * 0.006; on(); poly([0, 0, W0, 0, W0, H0, 0, H0], HOLE); off(0); maw(cx, cy, R, mill, { bite: 1, mill: 1 });
      const c = span(u, 0.8, 0.98), n = Math.min(W0, H0 * 1.5); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const x = X0 + s * lerp(n * 0.62, n * 0.24, c), y = H0 * (s > 0 ? 0.1 + i * 0.52 : 0.3 + i * 0.5); fang([[X0 + s * n * 0.95, y - H0 * 0.1], [x + s * n * 0.4, y - H0 * 0.02], [x + s * n * 0.16, y + H0 * 0.05], [x - s * n * 0.14, y + H0 * 0.2]], H0 * 0.13, M.steel, true); }
    });
  }

  px.figure('resurfacer', { draw: drawIce, lap, portrait(g, w, h, t, v) { face(g, w, h, t, v, headIce); }, scare: { secs: 1.2, frame: scareIce } });
})();
