'use strict';
/* v6 · night-px-cams.js: what the five cameras of Night Shift see, drawn by hand (rounds eleven to thirteen). V6.night.px.cams

   px.cams.draw(id, g, x, y, w, h, v)     one picture into the rectangle, in full color, clipped to it. Any size from about 110 x 70 to 480 x 300; made for 1.5 to 1.7 : 1,
                                          a square one (a phone held upright) shows more sky and floor, and a little less at the sides. night-px.js turns it into the tablet's slate tones afterwards
   px.cams.names                          { pond: 'Pond', path: 'Path', lab: 'Lab', roof: 'Roof', cabin: 'Cabin' }
   px.cams.free(id, w, h)                 { x, y, w, h }: the part of the picture where nothing happens. On 'cabin' it is the corner for the "Wind" button, over the near end of the couch
   px.cams.rest()                         lets go of the paintings it keeps

   What each picture has to say within half a second, and how it says it:
     pond    the Backup is a big pale shape in the goal, on the ice, or right in front of the camera; if it isn't there, the net is empty and its tracks say which way it went
     path    a pale lane between black firs, and the Brace a black shape on it: the larger, the nearer. At the door it stands in the light of the lantern there, with its back to us
     lab     the stand in the light from the window: with the Brace on it, or empty. If the Brace is nowhere in the lab, its door is open and wet steps lead out
     roof    the chimney with thick smoke (the fire is well up), a thread of it, or none; the Resurfacer on the snow, and its ruts.
             While it is in the chimney it stands beside it with its pipe down the hole (px.figs.resurfacer.place says so), and no smoke comes out
     cabin   from the corner: the bench with the viola case, or its empty place, and the metronome; the door, which hangs open into the room unless he holds it; the fire, himself, and the couch. Nobody who isn't in there

   The Case, when it's loose: beside the net, up the fir on the left, behind the stand, behind the chimney, from the rafters before the bench. Always lit enough to be found.

   How it is made: each place is laid out in metres and seen through a small lens (lens(): high up, a little crooked, wide, bent at the edges), but everything on it is drawn: flat
   planes of three or four tones, seams, nails, and prints one by one. What stands still is painted once for each size (scene()) and laid down in one go; what moves is
   drawn over it (LIVE). The figures are px.draw's; this file only knows where they stand. v is what night-px.js gives every painting. */
(function () {
  const V6 = window.V6 = window.V6 || {}, NIGHT = V6.night = V6.night || {}, px = NIGHT.px = NIGHT.px || {};
  if (!px.curve) return;                                                                                 // night-px.js isn't there: nothing to draw with
  const P = V6.PAL, col = V6.col, hash = V6.hash, bay = V6.bay, RAD = Math.PI / 180;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const cols = a => a.map(col);
  const SL = cols(P.slate), PL = cols(P.plum), WD = cols(P.wood), FL = cols(P.flame), GR = cols(P.groton), NI = cols(P.ladder.night), DU = cols(P.ladder.dusk), HR = cols(P.hair), SK = cols(P.skin), TE = cols(P.topic.research), RK = cols(P.topic.rink);
  const DEEP = col(P.deep), INK = col(P.ink), FD = col(P.flameDeep);
  const HUE = { research: TE, music: cols(P.topic.music), build: cols(P.topic.build), shared: cols(P.topic.shared) };
  const names = { pond: 'Pond', path: 'Path', lab: 'Lab', roof: 'Roof', cabin: 'Cabin' };

  /* ==================================================================== the lens
     o: at, to (metres: x right, y up, z away), fov (degrees, over the height of a 1.5 : 1 picture), roll (degrees), bend (how much the edges curve), wide (a narrower
     picture than this shape loses its sides rather than its size; 1.5) */
  function lens(o, w, h) {
    const hi = Math.min(h, w / (o.wide || 1.5)), F = hi / 2 / Math.tan(o.fov / 2 * RAD), b = o.bend === undefined ? 0.1 : o.bend, A = o.at, cx = w / 2, cy = h / 2;
    let f = [o.to[0] - A[0], o.to[1] - A[1], o.to[2] - A[2]]; const l = Math.hypot(f[0], f[1], f[2]); f = [f[0] / l, f[1] / l, f[2] / l];
    const m = Math.hypot(f[0], f[2]), r0 = [f[2] / m, 0, -f[0] / m], u0 = [f[1] * r0[2], f[2] * r0[0] - f[0] * r0[2], -f[1] * r0[0]], c = Math.cos((o.roll || 0) * RAD), s = Math.sin((o.roll || 0) * RAD);
    const r = [0, 1, 2].map(i => r0[i] * c + u0[i] * s), u = [0, 1, 2].map(i => u0[i] * c - r0[i] * s), NEAR = 0.12;
    const V = { w, h, F, S: hi / 100, big: h >= 128 };
    const eye = p => { const x = p[0] - A[0], y = p[1] - A[1], z = p[2] - A[2]; return [x * r[0] + y * r[1] + z * r[2], x * u[0] + y * u[1] + z * u[2], x * f[0] + y * f[1] + z * f[2]]; };
    const flat = e => { const X = e[0] / e[2], Y = e[1] / e[2], k = 2 / (1 + Math.sqrt(1 + 4 * b * (X * X + Y * Y))); return [cx + X * k * F, cy - Y * k * F]; };
    /** the point in the picture (may be outside of it); points behind the camera are pulled in front of it */
    V.at = (x, y, z) => { const e = eye([x, y, z]); if (e[2] < NEAR) e[2] = NEAR; return flat(e); };
    /** art px of one metre there */
    V.k = (x, y, z) => F / Math.max(NEAR, eye([x, y, z])[2]);
    /** where somebody m metres tall stands, and how many art px that is */
    V.man = (x, y, z, tall) => { const a = V.at(x, y, z), b2 = V.at(x, y + tall, z); return { x: Math.round(a[0]), y: Math.round(a[1]), h: Math.max(14, Math.round(Math.hypot(a[0] - b2[0], a[1] - b2[1]))) }; };
    /** a face: points in metres -> a flat list of art px, cut off in front of the camera, its edges bent */
    V.face = pts => {
      const e = pts.map(eye), c2 = [], out = [];
      for (let i = 0; i < e.length; i++) { const a = e[i], d = e[(i + 1) % e.length]; if (a[2] >= NEAR) c2.push(a); if ((a[2] >= NEAR) !== (d[2] >= NEAR)) { const t = (NEAR - a[2]) / (d[2] - a[2]); c2.push([lerp(a[0], d[0], t), lerp(a[1], d[1], t), NEAR]); } }
      for (let i = 0; i < c2.length; i++) { const a = c2[i], d = c2[(i + 1) % c2.length], A2 = flat(a), D = flat(d), n = clamp(Math.ceil(Math.hypot(A2[0] - D[0], A2[1] - D[1]) / 14), 1, 12); for (let k = 0; k < n; k++) { const t = k / n, q = k ? flat([lerp(a[0], d[0], t), lerp(a[1], d[1], t), lerp(a[2], d[2], t)]) : A2; out.push(q[0], q[1]); } }
      return out;
    };
    V.fill = (s, pts, c3, o2) => { const q = V.face(pts); if (q.length > 5) px.poly(s, q, c3, o2); return q; };
    /** a line one px wide from a to b */
    V.seg = (s, a, d, c3) => {
      let p = eye(a), q = eye(d); if (p[2] < NEAR && q[2] < NEAR) return; if (p[2] < NEAR) { const t = (NEAR - p[2]) / (q[2] - p[2]); p = [lerp(p[0], q[0], t), lerp(p[1], q[1], t), NEAR]; } if (q[2] < NEAR) { const t = (NEAR - q[2]) / (p[2] - q[2]); q = [lerp(q[0], p[0], t), lerp(q[1], p[1], t), NEAR]; }
      let A2 = flat(p); const D = flat(q), n = clamp(Math.ceil(Math.hypot(A2[0] - D[0], A2[1] - D[1]) / 14), 1, 16); if (Math.max(Math.abs(A2[0]), Math.abs(A2[1]), Math.abs(D[0]), Math.abs(D[1])) > 6000) return;
      for (let k = 1; k <= n; k++) { const t = k / n, B = flat([lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)]); s.line(A2[0], A2[1], B[0], B[1], c3); A2 = B; }
    };
    return V;
  }
  /** a wall, a floor, a roof: from o, along a and b (metres). at(u, v), fill, seg in its own two directions */
  function plane(V, o, a, b) {
    const at = (u, v) => [o[0] + a[0] * u + b[0] * v, o[1] + a[1] * u + b[1] * v, o[2] + a[2] * u + b[2] * v];
    return { at, px: (u, v) => { const p = at(u, v); return V.at(p[0], p[1], p[2]); }, fill: (s, pts, c, o2) => V.fill(s, pts.map(p => at(p[0], p[1])), c, o2), rect: (s, u, v, w, h, c, o2) => V.fill(s, [at(u, v), at(u + w, v), at(u + w, v + h), at(u, v + h)], c, o2), seg: (s, u0, v0, u1, v1, c) => V.seg(s, at(u0, v0), at(u1, v1), c) };
  }

  /* ==================================================================== drawn marks */
  /** a mark that only sticks to the colors it is given: flecks on snow don't run over a post */
  function dash(s, x, y, n, c, on) { x = Math.round(x); y = Math.round(y); for (let i = 0; i < n; i++) if (on.indexOf(s.get(x + i, y)) >= 0) s.p(x + i, y, c); }
  const near = (n, k) => Math.max(1, Math.round(n * k));
  /** a line of ground points -> a ribbon of width w(i) lying on y = 0 */
  function ribbon(pts, wide) {
    const L = [], R = []; const n = pts.length;
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, k = wide(i / (n - 1)) / 2; L.push([pts[i][0] - dz / l * k, 0, pts[i][1] + dx / l * k]); R.push([pts[i][0] + dz / l * k, 0, pts[i][1] - dx / l * k]); }
    return L.concat(R.reverse());
  }
  const smooth = (pts, n) => { const q = px.curve([].concat(...pts), { n: n || 6 }), o = []; for (let i = 0; i < q.length; i += 2) o.push([q[i], q[i + 1]]); return o; };
  const along = (pts, u) => { const f = clamp(u, 0, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), t = f - i; return [lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t)]; };

  /** a fir with its foot at x, y: tiers of dark branches, a lit left side, snow on them. T = [shade, body, rim, snow shade, snow, snow light] */
  function fir(s, x, y, h, seed, T) {
    x = Math.round(x); y = Math.round(y); h = Math.max(6, Math.round(h)); const r = V6.rng(seed * 97 + 5), n = clamp(Math.round(3 + h / 13), 3, 11), trunk = Math.max(1, Math.round(h * 0.03)), body = h - trunk, tiers = [];
    let sum = 0; for (let i = 0; i < n; i++) { const k = 0.6 + i * 0.13 + r() * 0.25; tiers.push(k); sum += k; } const fat = 0.23 + r() * 0.05, R = tiers.map(k => Math.max(2, Math.round(body * k / sum))), lap2 = R.map((q, i) => (i < n - 1 ? Math.min(2, q >> 3) : 0)), all = R.reduce((a, q, i) => a + q - lap2[i], 0), y1 = y - trunk - all; let y0 = y1, foot = 0;
    s.r(x - Math.max(0, h >> 6), y - trunk, 1 + 2 * (h >> 6), trunk + 1, T[0]);
    tiers.forEach((_, i) => {
      const rows = R[i], u = (y0 + rows - y1) / all, a = i ? foot * 0.45 : 0, b = Math.max(1, h * fat * Math.pow(u, 0.86) * (0.9 + r() * 0.2)), snow = clamp(Math.round(rows * 0.3), 1, 9), lean = (r() - 0.5) * h * 0.012;
      for (let q = 0; q < rows; q++) {
        const v = q / Math.max(1, rows - 1), yy = y0 + q, e = a + (b - a) * Math.pow(v, 0.72), jl = h > 40 ? hash(q >> 1, i, seed) * e * 0.18 : 0, jr = h > 40 ? hash(q >> 1, i + 40, seed) * e * 0.18 : 0, xl = Math.round(x - e + jl + lean), xr = Math.round(x + e - jr + lean), last = q === rows - 1 && i > 0;
        const teeth = Math.min(rows >> 1, h >> 5), left = rows - 1 - q; if (teeth && left < teeth) { for (let X = xl; X <= xr; X++) if (hash(X >> 1, i, seed + 21) * (teeth + 1) > teeth - 1 - left) s.p(X, yy, left < 1 || X >= x ? T[0] : T[1]); } else { s.r(xl, yy, xr - xl + 1, 1, T[1]); s.r(x, yy, xr - x + 1, 1, T[0]); if (last) s.r(xl + 1, yy, xr - xl, 1, T[0]); else s.p(xl, yy, T[2]); }
        /* snow lies on the upper rows of a tier, more on the left, and hangs down in teeth */
        if (i > 0 || h > 30) for (let X = xl; X <= x + (xr - x) * 0.55; X++) { const c = snow * (1 - 0.55 * (X - xl) / Math.max(1, xr - xl)) - hash(X, i, seed + 3) * snow * 0.7; if (q < c - 0.35 && hash(X >> 1, i, seed + 9) < 0.84) s.p(X, yy, X > x ? T[3] : q < c * 0.45 ? T[5] : T[4]); }
      }
      y0 += rows - lap2[i]; foot = b;
    });
  }
  const NIGHTFIR = [NI[0], SL[0], SL[1], SL[3], SL[5], SL[6]], FARFIR = [NI[1], NI[1], SL[1], SL[2], SL[3], SL[4]], BACKFIR = [NI[0], NI[0], NI[2], SL[1], SL[2], SL[3]];

  /** the edges of the glass: darker toward the corners, one tone down in ordered dither */
  const DOWN = {}; [SL, PL, WD, FL, GR, NI, DU, TE, RK].forEach(r => r.forEach((c, i) => { if (DOWN[c] === undefined) DOWN[c] = i ? r[i - 1] : NI[0]; }));
  function vignette(s, k) { const w = s.W, h = s.H, b = s.buf; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = (x + 0.5) / w * 2 - 1, Y = (y + 0.5) / h * 2 - 1, d = (X * X * 0.8 + Y * Y * 0.75 - 0.72) * (k || 1.1), t = bay(x, y); if (d > t) { let c = DOWN[b[y * w + x]]; if (c !== undefined && d > t + 0.62 && DOWN[c] !== undefined) c = DOWN[c]; if (c !== undefined) b[y * w + x] = c; } } }

  /** light as a shape: everything in the polygon one tone up, the marks on it stay. lvl: only that share of it, in ordered dither (the rim of a light) */
  const UP = {}; for (const [a, b] of [[NI[0], NI[0]], [DEEP, WD[0]], [WD[0], WD[1]], [WD[1], WD[2]], [WD[2], WD[3]], [WD[3], WD[4]], [SL[0], SL[1]], [SL[1], SL[2]], [SL[2], SL[3]], [SL[3], SL[4]], [SL[4], SL[5]], [NI[2], WD[0]]]) UP[a] = b;
  function lift(s, q, lvl, steps) { const w = s.W, m = px.scratch(w, s.H); px.poly(m, q, 1, lvl === undefined ? undefined : { lvl }); for (let i = 0; i < m.buf.length; i++) if (m.buf[i]) { let c = s.buf[i]; for (let n = steps || 1; n > 0; n--) c = UP[c] || c; s.buf[i] = c; } px.free(m); }

  /** the sky: bands that meet in dither, and stars */
  function sky(s, w, y1, dawn, seed) {
    const L = dawn > 1 ? [DU[0], DU[1], DU[2], DU[3], DU[4], DU[5]] : dawn ? [NI[2], NI[4], NI[6], DU[1], DU[2], DU[3]] : [NI[1], NI[2], NI[3], NI[4], NI[5], NI[6]], n = L.length;
    for (let y = 0; y < y1; y++) { const f = y / y1 * n * 0.999, i = Math.floor(f), t = clamp((f - i - 0.6) / 0.4, 0, 1); for (let x = 0; x < w; x++) s.p(x, y, L[Math.min(n - 1, i + (t > bay(x, y) ? 1 : 0))]); }
    if (dawn < 2) { const r = V6.rng(seed), m = Math.round(w * y1 / 260); for (let i = 0; i < m; i++) { const x = Math.floor(r() * w), y = Math.floor(r() * y1 * 0.9), k = r(); s.p(x, y, k > 0.8 ? SL[8] : k > 0.45 ? SL[5] : SL[3]); } }
  }
  /** snow in the air. Steps of a tenth of a second; storm: more of it, and it flies sideways */
  function flakes(g, w, h, t, storm, seed, top) {
    const T = px.at(t, 10), n = Math.round(w * h / 1500 * (1 + storm * 2.6)), fast = 0.13 + storm * 0.3; for (let i = 0; i < n; i++) {
      const a = hash(i, 1, seed), b = hash(i, 2, seed), z = 0.5 + hash(i, 3, seed), y = ((b + T * fast * z) % 1) * h, x = (((a + Math.sin(T * 0.8 + i) * 0.012 - T * (0.02 + storm * 0.55) * z) % 1) + 1) % 1 * w; if (top && y < top) continue;
      if (storm > 0.4 && i % 3) g.r(x, y, near(3 * z, w / 200), 1, z > 1 ? SL[7] : SL[5]); else g.p(x, y, z > 1 ? SL[8] : SL[6]);
    }
  }
  const has = (figs, id, place) => { for (const f of figs) if (f.id === id && (!place || f.place === place)) return f; return null; };
  /** where somebody is who is in no picture (the glass, the chimney): the core's own list, if it is there */
  const whereIs = id => { const f = px.figs && px.figs[id]; return f && !f.hide ? f.place : null; };
  const O = { place: '', x: 0, y: 0, h: 0, t: 0, u: 0, light: 'cam', face: 1, k: 0 };
  function put(g, f, q, v, light, face) { O.place = f.place; O.x = q.x; O.y = q.y; O.h = q.h; O.t = f.t === undefined ? v.t : f.t; O.u = f.u || 0; O.light = light || f.light || 'cam'; O.face = face || f.face || 1; O.k = f.k || 0; px.draw(f.id, g, O); }

  /* ==================================================================== what stands still, painted once for each size and kind of night */
  const kept = new Map();
  function scene(id, w, h, key) {
    const k = id + ' ' + w + ' ' + h + ' ' + key; let s = kept.get(k); if (s) { if (s !== scene.last) { kept.delete(k); kept.set(k, s); scene.last = s; } return s; }
    s = { V: lens(LENS[id], w, h), w, h }; s.back = V6.make(w, h, g => PAINT[id](g, s.V, s, key)); kept.set(k, s); while (kept.size > 12) kept.delete(kept.keys().next().value); return s;
  }
  /** an opaque painting laid down in rows */
  function lay(g, s) { const x0 = Math.max(0, g.cx0 - g.ox), y0 = Math.max(0, g.cy0 - g.oy), x1 = Math.min(s.W, g.cx1 - g.ox), y1 = Math.min(s.H, g.cy1 - g.oy); if (x1 <= x0) return; for (let y = y0; y < y1; y++) g.buf.set(s.buf.subarray(y * s.W + x0, y * s.W + x1), (y + g.oy) * g.W + g.ox + x0); }
  /** a piece of a picture that somebody can stand behind: its own surface, as large as the picture's part it covers */
  function piece(w, h, box, fn) { const x0 = clamp(Math.floor(box[0]), 0, w), y0 = clamp(Math.floor(box[1]), 0, h), x1 = clamp(Math.ceil(box[2]), x0 + 1, w + 1), y1 = clamp(Math.ceil(box[3]), y0 + 1, h + 1), s = V6.make(x1 - x0, y1 - y0, g => { g.push(-x0, -y0); fn(g); g.pop(); }); s.px = x0; s.py = y0; return s; }
  const over = (g, s) => g.blit(s, s.px, s.py);

  const LENS = {}, PAINT = {}, LIVE = {}, KEY = {};

  /* ==================================================================== POND */
  LENS.pond = { at: [-0.5, 3.6, 0], to: [0.55, 1.0, 8.2], fov: 62, roll: -2.5, wide: 1.42 };
  const ICE = { x: 0.7, z: 12.3, rx: 9.6, rz: 7 }, GOAL = { x: 1.2, z: 7.55, w: 2.6, h: 1.55, d: 0.95 }, LAP = { x: 1.35, z: 11.5, rx: 5.3, rz: 4.9 };
  const POND = { net: [GOAL.x - 0.05, GOAL.z + 0.15], ice: [-0.95, 5.75], snow: [-1.05, 3.72], case: [-1.55, 9.6] };
  /** one lap round the net: the figure's own file knows the way that fits its wheels */
  const lap = u => { const d = px.defs && px.defs.resurfacer, l = d && d.lap && d.lap(((u % 1) + 1) % 1); if (l) return [LAP.x + l.x * LAP.rx, LAP.z + (0.5 - l.z) * 2 * LAP.rz]; const a = (u - 0.25) * Math.PI * 2; return [LAP.x + Math.cos(a) * LAP.rx, LAP.z + Math.sin(a) * LAP.rz]; };
  KEY.pond = v => Math.round(v.dawn * 2);
  PAINT.pond = (s, V, S, dawn) => {
    const w = V.w, h = V.h, k = V.S, r = V6.rng(11); s.clear(SL[4]);
    const hz = x => V.at(-40 + x / w * 80, 0, 46)[1], hy = Math.round((hz(0) + hz(w)) / 2); sky(s, w, hy + 6 * k, +dawn, 5);
    /* the far wood: a black edge, then single firs before it */
    const edge = [0, hy + 9 * k]; for (let x = 0; x <= w + 4; x += Math.max(2, Math.round(2.4 * k))) edge.push(x, hz(x) - (2.5 + 5.5 * hash(Math.round(x / k), 4, 7) + 2 * Math.sin(x / k * 0.09)) * k); edge.push(w + 4, hy + 9 * k); px.poly(s, edge, +dawn ? NI[3] : NI[1]);
    /* the snow all round, and the pond in it */
    V.fill(s, [[-60, 0, 46], [60, 0, 46], [40, 0, 2.2], [-40, 0, 2.2]], SL[4]); const oval = (kx, kz, dz) => { const o = []; for (let i = 0; i < 56; i++) { const a = i / 56 * Math.PI * 2, q = 1 + 0.035 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 7); o.push([ICE.x + Math.cos(a) * ICE.rx * kx * q, 0, ICE.z + (dz || 0) + Math.sin(a) * ICE.rz * kz * q]); } return o; };
    V.fill(s, oval(1.18, 1.14), SL[5]); V.fill(s, oval(1.07, 1.05, 0.1), SL[6]); V.fill(s, oval(1.005, 1.0, 0.1), SL[1]); V.fill(s, oval(1, 0.985), SL[3]);
    /* what lies in the ice: the wood upside down, a pale streak of light, old scratches */
    for (let x = 0; x < w; x += Math.max(1, Math.round(k))) { const y0 = V.at(-40 + x / w * 80, 0, 19)[1], n = (4 + 13 * hash(Math.round(x / k) >> 1, 8, 3)) * k; for (let y = y0; y < y0 + n; y++) if (((y + x) | 0) % 3 && s.get(x, y) === SL[3]) s.p(x, y, SL[2]); }
    for (let i = 0; i < 70; i++) { const z = 6 + i * 0.185, q = V.at(4.3 + (z - 6) * 0.42 + (r() - 0.5) * 0.7, 0, z), n = near(2 + r() * 7, V.k(4, 0, z) / 40); dash(s, q[0] - n / 2, q[1], n, r() > 0.45 ? SL[6] : SL[8], [SL[3], SL[2]]); }
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, x = ICE.x + (r() - 0.5) * 13, z = 6.4 + r() * 10; let q = V.at(x, 0, z); const c = r() > 0.5 ? SL[4] : SL[2]; for (let j = 1; j < 9; j++) { const t = V.at(x + Math.cos(a + j * 0.16) * j * 0.22, 0, z + Math.sin(a + j * 0.16) * j * 0.3); if (s.get(q[0], q[1]) === SL[3]) s.line(q[0], q[1], t[0], t[1], c); q = t; } }
    /* the wet lane that the Resurfacer lays down, lap after lap */
    for (let i = 0; i < 150; i++) { const a = lap(i / 150), b = lap((i + 1) / 150); for (const [o, c] of [[-0.62, SL[4]], [0.62, SL[4]]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * o, nz = (b[0] - a[0]) / l * o; if (i % 5 !== 4) V.seg(s, [a[0] + nx, 0, a[1] + nz], [b[0] + nx, 0, b[1] + nz], c); } }
    /* snow drifted by the wind, near and far */
    for (let i = 0; i < 90; i++) { const x = -14 + r() * 28, z = 3.2 + Math.pow(r(), 1.6) * 22, q = V.at(x, 0, z), m = V.k(x, 0, z); dash(s, q[0], q[1], near(3 + r() * 9, m / 60), r() > 0.4 ? SL[6] : SL[3], [SL[4]]); dash(s, q[0] + 2, q[1] + 1, near(2 + r() * 6, m / 60), SL[7], [SL[6]]); dash(s, q[0], q[1], near(3 + r() * 5, m / 60), SL[4], [SL[5]]); }
    /* the shore in front: a bright bank with its shade toward the ice */
    V.fill(s, [[-9, 0, 4.9], [-5, 0, 5.05], [-2.4, 0, 4.85], [0.2, 0, 4.55], [2.6, 0, 4.6], [5, 0, 4.9], [9, 0, 5.4], [9, 0, 2], [-9, 0, 2]], SL[5]); V.fill(s, [[-9, 0, 4.55], [-4, 0, 4.7], [-1.9, 0, 4.4], [0.6, 0, 4.05], [2.6, 0, 4.15], [9, 0, 4.7], [9, 0, 2], [-9, 0, 2]], SL[6]); V.fill(s, [[-9, 0, 3.7], [-3, 0, 3.75], [-0.6, 0, 3.35], [1.4, 0, 3.2], [4, 0, 3.3], [9, 0, 3.2], [9, 0, 1], [-9, 0, 1]], SL[5]);
    for (let i = 0; i < 40; i++) { const x = -5 + r() * 10, z = 2.9 + r() * 2, q = V.at(x, 0, z); dash(s, q[0], q[1], near(3 + r() * 9, k), SL[7], [SL[6]]); dash(s, q[0], q[1], near(3 + r() * 8, k), SL[4], [SL[5]]); }
    /* firs: the far row small, two near ones as a frame */
    const row = []; for (let i = 0; i < 30; i++) row.push([-19 + i * 1.36 + r() * 0.9, 20.6 + r() * 5, 2.4 + r() * 2.8, 20 + i]); row.push([-11.6, 13.5, 5, 3], [-9.4, 16.2, 4.2, 4], [13.4, 14.6, 4.6, 5], [12.2, 18.2, 3.8, 6], [-6.9, 8.7, 5.4, 9], [11.2, 11, 5.2, 8]); row.sort((a, b) => b[1] - a[1]);
    for (const [x, z, t, n] of row) { const q = V.at(x, 0, z), m = V.k(x, 0, z); if (q[0] < -60 || q[0] > w + 60) continue; dash(s, q[0] - m * t * 0.2, q[1] + 1, near(m * t * 0.42, 1), SL[2], [SL[4], SL[5], SL[6]]); fir(s, q[0], q[1], t * m, n, z > 19 ? FARFIR : NIGHTFIR); }
    { const q = V.at(-4.1, 0, 5.1); fir(s, q[0], q[1], 88 * k, 17, NIGHTFIR); }
    /* the bench at the shore, under snow */
    { const B = plane(V, [2.35, 0, 4.3], [0.96, 0, 0.28], [0, 1, 0]), D = plane(V, [2.35, 0.42, 4.3], [0.96, 0, 0.28], [-0.12, 0, 0.42]); for (const u of [0.12, 1.32]) { B.rect(s, u, 0, 0.1, 0.42, DEEP); } D.rect(s, 0, 0, 1.6, 1, WD[1]); D.rect(s, 0, 0.12, 1.6, 0.8, SL[7]); B.rect(s, 0, 0.32, 1.6, 0.1, WD[2]); const E = plane(V, [2.24, 0.5, 4.74], [0.96, 0, 0.28], [0, 1, 0]); E.rect(s, 0, 0, 1.6, 0.42, WD[1]); E.rect(s, 0, 0.2, 1.6, 0.05, DEEP); E.rect(s, 0, 0.4, 1.6, 0.1, SL[8]); }
    vignette(s);
    /* the goal: its back net and the dark in it, then what stands before somebody in it */
    const G = GOAL, x0 = G.x - G.w / 2, x1 = G.x + G.w / 2, a = [x0, 0, G.z], b = [x1, 0, G.z], a1 = [x0, G.h, G.z], b1 = [x1, G.h, G.z], c = [x0 + 0.22, 0, G.z + G.d], d = [x1 - 0.1, 0, G.z + G.d], c1 = [x0 + 0.14, G.h * 0.9, G.z + 0.42], d1 = [x1 - 0.1, G.h * 0.9, G.z + 0.42];
    const A = [a, b, a1, b1, c, d, c1, d1].map(p => V.at(p[0], p[1], p[2])), box = [Math.min(...A.map(p => p[0])) - 4, Math.min(...A.map(p => p[1])) - 5, Math.max(...A.map(p => p[0])) + 5, Math.max(...A.map(p => p[1])) + 5], step = V.big ? 4 : 3;
    const mesh = (g, pts, c2) => { const q = V.face(pts), m = px.scratch(w, h); px.poly(m, q, 1); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m.buf[y * w + x] && ((x + y) % step === 0 || (x - y + 9999 * step) % step === 0)) g.p(x, y, c2); px.free(m); };
    S.cage = piece(w, h, box, g => { V.fill(g, [a, b, d, d1, c1, c], SL[1]); V.fill(g, [a, b, d, c], SL[2]); mesh(g, [c, d, d1, c1], SL[5]); mesh(g, [a, a1, c1, c], SL[5]); mesh(g, [b, b1, d1, d], SL[5]); mesh(g, [a1, b1, d1, c1], SL[6]); V.seg(g, c, d, SL[7]); V.seg(g, a, c, SL[6]); V.seg(g, b, d, SL[6]); });
    S.front = piece(w, h, box, g => { const n = Math.max(1, Math.round(k * 1.5)), bar = (p, q, c2, c3) => { for (let i = 0; i < n + 2; i++) { const o = i - 1; g.push(o, 0); V.seg(g, p, q, i === 0 || i === n + 1 ? INK : i === 1 ? c3 : c2); g.pop(); } }; bar(a, a1, FL[2], FL[4]); bar(b, b1, FL[2], FL[4]); const p = V.at(...a1), q = V.at(...b1); for (let i = -1; i <= n + 1; i++) g.line(p[0] - 1, p[1] + i - 1, q[0] + n, q[1] + i - 1, i === -1 ? SL[9] : i === n + 1 ? INK : i === 0 ? FL[4] : FL[2]); });
  };
  const NB = { id: 'case', place: 'stand', t: 0 };                          // behind the goal and clear of its post, on its four legs, with the dark ice behind its teeth
  LIVE.pond = (g, S, v, figs) => {
    const V = S.V, w = V.w, h = V.h, T = px.at(v.t, 8), k = V.S, back = has(figs, 'backup'), list = [];
    /* the pale streak glitters */
    for (let i = 0; i < 12; i++) if (hash(i, Math.floor(T * 2), 5) > 0.55) { const z = 6.4 + i, q = V.at(4.3 + (z - 6) * 0.42 + (hash(i, 3, 3) - 0.5) * 0.5, 0, z); if ([SL[3], SL[6], SL[2]].indexOf(g.get(q[0], q[1])) >= 0) g.r(q[0], q[1], near(2, V.k(4, 0, z) / 50), 1, SL[9]); }
    /* its tracks: scratches over the ice, holes in the snow, from the net to where it is now (or on to the window) */
    if (!back || back.place !== 'net') { const to = !back ? [-1, 2.6] : POND[back.place] || POND.snow, a = [GOAL.x - 0.5, 7.7], way = smooth([a, [0.1, 6.6], POND.ice, [-1.15, 4.8], POND.snow, [-1.0, 2.6]], 5); for (let i = 1; i < way.length; i++) { if (way[i][1] < to[1] + 0.05) break; const s = i & 1 ? 0.17 : -0.17, dx = way[i][0] - way[i - 1][0], dz = way[i][1] - way[i - 1][1], l = Math.hypot(dx, dz) || 1, x = way[i][0] - dz / l * s, z = way[i][1] + dx / l * s, q = V.at(x, 0, z), m = V.k(x, 0, z), snow = z < 4.95; g.r(q[0] - m * 0.09, q[1] - m * 0.03, near(m * 0.2, 1), near(m * (snow ? 0.09 : 0.03), 1), snow ? SL[2] : SL[6]); if (snow) g.r(q[0] - m * 0.09, q[1] + near(m * 0.07, 1), near(m * 0.2, 1), 1, SL[8]); } }
    for (const f of figs) {
      if (f.id === 'resurfacer') { const u = f.u || 0, p = lap(u), n = lap(u + 0.01), q = V.man(p[0], 0, p[1], 2.25), e = V.at(n[0], 0, n[1]); list.push([p[1], () => { /* fresh water behind it, still shining */ for (let i = 1; i < 16; i++) { const o = lap(u - 0.012 * i - 0.035), z = V.at(o[0], 0, o[1]), m = V.k(o[0], 0, o[1]); if (hash(i, Math.floor(T * 3), 9) > 0.25 + i * 0.03) g.r(z[0] - m * 0.5, z[1], near(m * (1 - i * 0.05), 1), 1, i < 6 ? SL[7] : SL[5]); } put(g, f, q, v, 'cam', e[0] < q.x ? -1 : 1); }]); }
      else if (f.id === 'case') { const [x, z] = POND.case, q = V.man(x, 0, z, 2.5); NB.t = f.t; list.push([z, () => { const m = V.k(x, 0, z); g.ell(q.x + m * 0.12, q.y, near(m * 0.95, 1), near(m * 0.13, 1), SL[2]); put(g, NB, q, v, 'cam', 1); }]); }
      else { const p = POND[f.place] || POND.snow, q = V.man(p[0], 0, p[1], f.place === 'net' ? 1.85 : 1.95); list.push([f.place === 'net' ? GOAL.z + 0.02 : p[1], () => { if (f.place !== 'net') { const m = V.k(p[0], 0, p[1]); g.ell(q.x + Math.round(m * 0.25), q.y, near(m * 0.5, 1), near(m * 0.09, 1), SL[2]); } put(g, f, q, v, 'cam'); }]); }
    }
    list.push([GOAL.z + 0.5, () => over(g, S.cage)], [GOAL.z - 0.02, () => over(g, S.front)]); list.sort((a, b) => b[0] - a[0]); for (const i of list) i[1]();
    flakes(g, w, h, v.t, v.storm, 21);
  };

  /* ==================================================================== PATH */
  LENS.path = { at: [0, 3.5, 0], to: [0.75, 0.95, 5.6], fov: 60, roll: 3, wide: 1.36 };
  const LANE = [[2.35, 3.75], [1.2, 4.05], [0.05, 4.9], [-0.7, 6.4], [-0.95, 8.2], [-1.05, 10.4], [-1.5, 14], [-2.4, 20], [-3.5, 28]], WALK = smooth([[-1.05, 10.2], [-0.98, 8.4], [-0.72, 6.4], [0.1, 4.85], [0.95, 4.2]], 5);
  const HUT = { a: [4.6, 1.9], d: [-0.69, 0.724], door: 2.55, len: 5.2 }, TREE = [-3.0, 6.0];
  KEY.path = v => Math.round(v.dawn * 2);
  PAINT.path = (s, V, S, dawn) => {
    const w = V.w, h = V.h, k = V.S, r = V6.rng(29); s.clear(SL[3]); sky(s, w, Math.max(4, V.at(-14, 0, 40)[1], V.at(14, 0, 40)[1]) + 4 * k, +dawn, 8);
    V.fill(s, [[-60, 0, 40], [60, 0, 40], [40, 0, 1.5], [-40, 0, 1.5]], SL[3]);
    for (let i = 0; i < 130; i++) { const x = -9 + r() * 16, z = 2.6 + Math.pow(r(), 1.5) * 16, q = V.at(x, 0, z), m = V.k(x, 0, z); dash(s, q[0], q[1], near(4 + r() * 10, m / 60), r() > 0.45 ? SL[4] : SL[2], [SL[3]]); dash(s, q[0] + 1, q[1] + 1, near(2 + r() * 5, m / 60), SL[5], [SL[4]]); }
    for (const [x, z, a, b] of [[-3.4, 4.3, 1.9, 0.5], [-1.2, 3.1, 1.7, 0.34], [0.4, 2.75, 1.2, 0.2], [-6, 6.3, 2.2, 0.8], [2, 6.6, 1.6, 0.6]]) { const o = []; for (let i = 0; i < 20; i++) { const t = i / 20 * Math.PI * 2, n = 1 + 0.12 * Math.sin(t * 3 + x); o.push([x + Math.cos(t) * a * n, 0, z + Math.sin(t) * b * n]); } V.fill(s, o, SL[4]); V.fill(s, o.map(p => [x + (p[0] - x) * 0.8 - 0.1, 0, z + (p[2] - z) * 0.55 + b * 0.3]), SL[5]); }
    /* the lane: trodden snow, a bank on each side */
    const way = smooth(LANE, 5), wide = t => 1.15 + 0.25 * Math.sin(t * 9); V.fill(s, [[-1.9, 0, 9.5], [-0.6, 0, 9.5], [0.2, 0, 15], [-0.6, 0, 24], [-1.5, 0, 34], [-6.5, 0, 34], [-4.8, 0, 22], [-3.2, 0, 14]], SL[5]); V.fill(s, ribbon(way, t => wide(t) + 0.75), SL[5]); V.fill(s, ribbon(way, t => wide(t) + 0.45), SL[7]); V.fill(s, ribbon(way, wide), SL[6]);
    { const F2 = [HUT.a[0] + HUT.d[0] * HUT.door - 0.724 * 0.95, HUT.a[1] + HUT.d[1] * HUT.door - 0.69 * 0.95], pool = (kx) => { const o = []; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; const n = kx * (1 + 0.07 * Math.sin(a * 3 + 0.6) + 0.04 * Math.sin(a * 5)); o.push([F2[0] + Math.cos(a) * 1.15 * n, 0, F2[1] + Math.sin(a) * 0.95 * n]); } return o; }; V.fill(s, pool(1.05), PL[4], { lvl: 0.4 }); V.fill(s, pool(0.92), PL[5], { lvl: 0.8 }); V.fill(s, pool(0.72), PL[5]); V.fill(s, pool(0.5), PL[6]); V.fill(s, pool(0.27), FL[4]);
      /* snow that somebody has walked through */ for (let i = 0; i < 26; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * 0.95, q = V.at(F2[0] + Math.cos(a) * d * 1.1, 0, F2[1] + Math.sin(a) * d * 0.9), n = near(2 + r() * 4, k); dash(s, q[0], q[1], n, PL[4], [PL[5], PL[6], FL[4]]); dash(s, q[0], q[1] + 1, n, PL[7], [PL[5], PL[6]]); } }
    for (let i = 0; i < way.length * 3; i++) { const p = along(way, i / way.length / 3 + 0.02), sd = i & 1 ? 0.16 : -0.16, z = V.at(p[0] + sd + (r() - 0.5) * 0.2, 0, p[1] + (r() - 0.5) * 0.15), m = V.k(p[0], 0, p[1]); dash(s, z[0], z[1], near(m * 0.11, 1), SL[4], [SL[6], PL[6]]); if (m * 0.05 > 1) dash(s, z[0], z[1] + 1, near(m * 0.1, 1), SL[8], [SL[6]]); }
    /* the wood on both sides: black shapes with snow on them, blue shade at their feet */
    const T = [[-10, 20, 7, 1], [-7.6, 21, 7.5, 2], [-7.6, 27, 8, 3], [-1.6, 36, 8, 4], [0.6, 24, 7.4, 21], [2.4, 20, 7, 5], [4.6, 18, 7.4, 6], [7, 17, 7, 7], [-6.4, 15, 6.6, 8], [-5, 18, 6.8, 9], [0.7, 17, 6.4, 10], [2.6, 14, 6.6, 11], [5.4, 12.4, 6.6, 12], [-4.7, 12, 6, 13], [-3.5, 14.6, 5.6, 14], [0.9, 12.4, 5.6, 15], [3, 10.4, 6, 16], [-6.4, 8.6, 6, 18], [1.4, 9, 4.6, 24], [-4, 8.6, 5.6, 19]].sort((a, b) => b[1] - a[1]);
    for (const [x, z, t, n] of T) { const q = V.at(x, 0, z), m = V.k(x, 0, z); if (q[0] < -70 || q[0] > w + 70) continue; const e = V.at(x, t, z), H = Math.hypot(q[0] - e[0], q[1] - e[1]); s.ell(q[0] + m * 0.15, q[1], near(H * 0.24, 1), near(H * 0.05, 1), SL[1]); fir(s, q[0], q[1], H, n + 60, z > 13 ? BACKFIR : NIGHTFIR); }
    /* a chopping block with his axe in it, under snow */
    { const q = V.at(-1.5, 0, 3.45), m = V.k(-1.5, 0, 3.45) * 0.62, x = Math.round(q[0]), y = Math.round(q[1]), R2 = near(m * 0.3, 2), H = near(m * 0.42, 2), e = near(m * 0.12, 1); s.ell(x + e, y + 1, near(R2 * 1.5, 1), near(R2 * 0.5, 1), SL[1]); px.outline(s, NI[0], g => { g.r(x - R2, y - H, R2 * 2 + 1, H, WD[1]); g.r(x - R2, y - H, near(R2 * 0.5, 1), H, WD[2]); g.ell(x, y, R2, near(e, 1), WD[1]); g.ell(x, y - H, R2, e + 1, SL[7]); px.stroke(g, [x + R2 * 0.2, y - H - e, x + R2 * 1.7, y - H * 1.95], Math.max(1, m * 0.055), WD[4]); px.poly(g, [x - R2 * 0.3, y - H - e * 0.4, x + R2 * 0.1, y - H - e * 2.6, x + R2 * 0.62, y - H - e * 2, x + R2 * 0.3, y - H + e * 0.4], SL[8]); }, { box: [x - R2 * 2, y - H * 2.4, R2 * 5, H * 3] }); }
    /* the cabin: boards, the plank door with its Z, the light under it, a lantern on a hook, snow on the eave */
    const D = HUT.d, W = plane(V, [HUT.a[0], 0, HUT.a[1]], [D[0], 0, D[1]], [0, 1, 0]), out = [-D[1], D[0]], top = 2.45, u0 = HUT.door - 0.55;
    W.rect(s, -2, 0, HUT.len + 2, top, WD[1]); for (let i = -6; i < 16; i++) { const u = i * 0.36; if (u > HUT.len) break; if (hash(i, 1, 4) > 0.55) W.rect(s, u, 0, 0.36, top, WD[0]); W.seg(s, u, 0, u, top, DEEP); if (V.big) { const y = 0.3 + hash(i, 2, 4) * 1.8; W.seg(s, u + 0.03, y, u + 0.33, y, DEEP); W.seg(s, u + 0.12, y + 0.2, u + 0.12, y + 0.7, WD[0]); } }
    W.rect(s, HUT.len - 0.14, 0, 0.14, top, WD[2]); { const c = u0 - 0.42; W.fill(s, [[c - 0.62, 0], [c + 0.62, 0], [c + 0.74, 1.3], [c + 0.4, 2.1], [c - 0.4, 2.1], [c - 0.74, 1.3]], WD[2], { lvl: 0.5 }); W.fill(s, [[c - 0.46, 0], [c + 0.46, 0], [c + 0.54, 1.3], [c + 0.28, 1.95], [c - 0.28, 1.95], [c - 0.54, 1.3]], WD[2]); W.fill(s, [[c - 0.24, 0.5], [c + 0.24, 0.5], [c + 0.32, 1.3], [c + 0.16, 1.75], [c - 0.16, 1.75], [c - 0.32, 1.3]], WD[3]); for (let i = 1; i < 6; i++) W.seg(s, i * 0.36, 0, i * 0.36, top, DEEP); } W.rect(s, -2, 0, HUT.len + 2, 0.12, SL[5]);
    W.rect(s, u0 - 0.12, 0, 1.34, 2.16, DEEP); W.rect(s, u0 - 0.07, 0, 1.24, 2.1, WD[2]); W.rect(s, u0, 0.03, 1.1, 2, WD[3]); for (let i = 1; i < 4; i++) W.seg(s, u0 + i * 0.275, 0.05, u0 + i * 0.275, 2, WD[1]); for (const y of [0.3, 1.6]) { W.rect(s, u0, y, 1.1, 0.17, WD[4]); W.seg(s, u0, y, u0 + 1.1, y, WD[1]); } W.fill(s, [[u0 + 0.06, 0.47], [u0 + 0.26, 0.47], [u0 + 1.04, 1.6], [u0 + 0.84, 1.6]], WD[4]); W.seg(s, u0 + 0.26, 0.47, u0 + 1.04, 1.6, WD[1]); W.rect(s, u0, 0, 1.1, 0.07, FL[3]); W.rect(s, u0 + 0.12, 0.95, 0.07, 0.16, SL[7]);
    { const q = W.px(u0 - 0.42, 1.55); S.lamp = [Math.round(q[0]), Math.round(q[1])]; }
    { const R = plane(V, [HUT.a[0] + out[0] * 0.5, top - 0.12, HUT.a[1] + out[1] * 0.5], [D[0], 0, D[1]], [-out[0] * 0.86, 0.5, -out[1] * 0.86]); R.rect(s, -2, 0, HUT.len + 2.3, 3.4, SL[4]); R.fill(s, [[-2, 0], [5.5, 0], [5.5, 2.1], [4.4, 1.75], [3.1, 2.2], [1.8, 1.7], [0.4, 2.1], [-2, 1.6]], SL[5]); R.fill(s, [[-2, 0], [5.5, 0], [5.5, 0.55], [4.2, 0.75], [3, 0.45], [1.7, 0.7], [0.4, 0.42], [-1, 0.66], [-2, 0.5]], SL[6]); for (let i = 0; i < 26; i++) { const q = R.px(-1.6 + r() * 7, 0.7 + r() * 2.4); dash(s, q[0], q[1], near(3 + r() * 9, k), r() > 0.5 ? SL[6] : SL[4], [SL[5]]); dash(s, q[0] + 3, q[1] - 4 * k, near(3 + r() * 9, k), SL[5], [SL[4]]); } const E = plane(V, [HUT.a[0] + out[0] * 0.5, top - 0.12, HUT.a[1] + out[1] * 0.5], [D[0], 0, D[1]], [0, -1, 0]); E.rect(s, -2, -0.02, HUT.len + 2.3, 0.15, SL[8]); E.rect(s, -2, 0.13, HUT.len + 2.3, 0.1, DEEP); for (let i = 0; i < 24; i++) { const u = -1.6 + i * 0.29 + r() * 0.1, l = 0.1 + r() * 0.28; if (u > HUT.len + 0.2) break; E.fill(s, [[u, 0.12], [u + 0.07, 0.12], [u + 0.035, 0.12 + l]], SL[8]); } }
    vignette(s);
    /* the fir beside the lane that something can sit in, and the branches it hides behind */
    const q = V.at(TREE[0], 0, TREE[1]), e = V.at(TREE[0], 5.6, TREE[1]), H = Math.hypot(q[0] - e[0], q[1] - e[1]); S.fir = piece(w, h, [q[0] - H * 0.34, q[1] - H - 2, q[0] + H * 0.34, q[1] + H * 0.05 + 2], g => { g.ell(q[0] + 2 * k, q[1], near(H * 0.2, 1), near(H * 0.035, 1), SL[1]); fir(g, q[0], q[1], H, 91, NIGHTFIR); });
    S.perch = { x: Math.round(q[0] + H * 0.035), y: Math.round(q[1] - H * 0.36), h: Math.round(H * 0.32) }; const P2 = S.perch; S.twigs = piece(w, h, [P2.x - H * 0.2, P2.y - H * 0.12, P2.x + H * 0.24, P2.y + H * 0.12], g => { const n = 7; for (let i = 0; i < n; i++) { const x = P2.x - H * 0.13 + i * H * 0.043, y = P2.y + H * 0.012 + (i % 3) * H * 0.02, l = H * 0.055; px.poly(g, [x - l * 0.6, y, x + l * 0.6, y - 1, x + l * 0.9, y + l * 0.7, x, y + l * 1.2, x - l * 0.9, y + l * 0.8], i & 1 ? NI[0] : SL[0]); g.hl(x - l * 0.5, y, near(l, 1), SL[5]); g.p(x - l * 0.5, y - 1, SL[6]); } });
  };
  LIVE.path = (g, S, v, figs) => {
    const V = S.V, w = V.w, h = V.h, k = V.S, cs = has(figs, 'case'), br = has(figs, 'brace'), T = px.at(v.t, 8);
    const brace = () => {
      const door = br.place === 'door', p = door ? [HUT.a[0] + HUT.d[0] * (HUT.door - 0.12) - 0.724 * 0.34, HUT.a[1] + HUT.d[1] * (HUT.door - 0.12) - 0.69 * 0.34] : along(WALK, br.u || 0), q = V.man(p[0], 0, p[1], door ? 2.05 : 2.1), m = V.k(p[0], 0, p[1]);
      if (door) px.poly(g, [q.x - m * 0.2, q.y - 1, q.x + m * 0.2, q.y - 1, q.x - m * 0.2, q.y + m * 0.75, q.x - m * 0.95, q.y + m * 0.62], SL[1]); else px.poly(g, [q.x - m * 0.2, q.y - 1, q.x + m * 0.2, q.y - 1, q.x + m * 1.05, q.y + m * 0.3, q.x + m * 0.7, q.y + m * 0.42], SL[2]);
      put(g, br, q, v, br.light === 'beam' ? 'beam' : 'dark', door ? 1 : -1);
    };
    /* the lantern by the door */
    { const [x, y] = S.lamp, n = Math.max(1, Math.round(k * 1.7)), hh = Math.round(n * 3.2), f = V6.motion && hash(Math.floor(T * 8), 1, 2) > 0.8 ? 1 : 0; g.vl(x, y - hh - n, n, DEEP); g.r(x - n - 1, y - hh, n * 2 + 3, hh + 2, DEEP); g.r(x - n, y - hh + 1, n * 2 + 1, hh, f ? FL[2] : FL[3]); g.r(x - n + (n > 1 ? 1 : 0), y - hh + near(n * 0.7, 1), Math.max(1, n * 2 - 1), hh - near(n * 1.2, 1), f ? FL[4] : FL[5]); g.r(x - n - 1, y - hh, n * 2 + 3, near(n * 0.6, 1), GR[1]); }
    const far = br && br.place === 'path' && along(WALK, br.u || 0)[1] > TREE[1]; if (far) brace(); over(g, S.fir); if (cs) { put(g, cs, S.perch, v, 'moon'); over(g, S.twigs); } if (br && !far) brace();
    flakes(g, w, h, v.t, v.storm, 33);
  };

  /* ==================================================================== LAB */
  LENS.lab = { at: [0.35, 2.66, 0.4], to: [2.62, 0.95, 2.85], fov: 60, roll: -3, bend: 0.14, wide: 1.25 };
  const LAB = { X: 5, Z: 4.7, H: 3, stand: [2.5, 2.5], floor: [1.3, 2.08] };
  KEY.lab = (v, figs) => (has(figs, 'brace') ? 'in' : 'out') + Math.round(v.dawn * 2);
  PAINT.lab = (s, V, S, key) => {
    const w = V.w, h = V.h, k = V.S, gone = key[0] === 'o', dawn = +key.slice(-1), r = V6.rng(7); s.clear(NI[1]);
    const L = plane(V, [0, 0, LAB.Z], [1, 0, 0], [0, 1, 0]), R = plane(V, [LAB.X, 0, LAB.Z], [0, 0, -1], [0, 1, 0]), Fl = plane(V, [0, 0, 0], [1, 0, 0], [0, 0, 1]), C = plane(V, [0, LAB.H, 0], [1, 0, 0], [0, 0, 1]);
    /* the ceiling's panels, two slate walls with their teal band and tiles, the floor */
    C.rect(s, -3, -3, LAB.X + 3, LAB.Z + 3, SL[0]); for (let i = 1; i < 6; i++) { C.seg(s, i * 0.84, 0, i * 0.84, LAB.Z, SL[1]); C.seg(s, 0, i * 0.8, LAB.X, i * 0.8, SL[1]); }
    L.rect(s, -3, 0, LAB.X + 3, LAB.H, SL[2]); R.rect(s, 0, 0, LAB.Z + 3, LAB.H, SL[1]); L.rect(s, -3, 0, LAB.X + 3, 0.95, SL[1]); R.rect(s, 0, 0, LAB.Z + 3, 0.95, NI[2]);
    for (let j = 0; j < 5; j++) { L.seg(s, -3, j * 0.19, LAB.X, j * 0.19, SL[0]); R.seg(s, 0, j * 0.19, LAB.Z + 3, j * 0.19, SL[0]); if (V.big) for (let i = 0; i < 24; i++) { const o = (j & 1) * 0.16; if (i * 0.33 + o - 2.9 < LAB.X) L.seg(s, i * 0.33 + o - 2.9, j * 0.19, i * 0.33 + o - 2.9, j * 0.19 + 0.19, SL[0]); R.seg(s, i * 0.33 + o, j * 0.19, i * 0.33 + o, j * 0.19 + 0.19, SL[0]); } }
    L.rect(s, -3, 0.95, LAB.X + 3, 0.06, TE[1]); R.rect(s, 0, 0.95, LAB.Z + 3, 0.06, TE[0]);
    Fl.rect(s, -3, -3, LAB.X + 3, LAB.Z + 3, SL[1]); for (let i = -4; i < 10; i++) for (let j = -4; j < 10; j++) if (hash(i, j, 3) > 0.72) Fl.rect(s, i * 0.5, j * 0.47, 0.5, 0.47, NI[3]); for (let i = -5; i <= 10; i++) { Fl.seg(s, i * 0.5, -2, i * 0.5, LAB.Z, SL[0]); Fl.seg(s, -2, i * 0.47, LAB.X, i * 0.47, SL[0]); }
    L.seg(s, -3, 0.02, LAB.X, 0.02, SL[0]); R.seg(s, 0, 0.02, LAB.Z, 0.02, SL[0]); { const a = L.at(LAB.X, 0), b = L.at(LAB.X, LAB.H); V.seg(s, a, b, NI[0]); L.seg(s, -3, LAB.H - 0.02, LAB.X, LAB.H - 0.02, SL[3]); }
    /* the window; the light from it falls across the floor onto the stand */
    const wx = 2.2, wy = 1.3, ww = 1.3, wh = 1.1; L.rect(s, wx - 0.09, wy - 0.09, ww + 0.18, wh + 0.18, INK); L.rect(s, wx - 0.05, wy - 0.05, ww + 0.1, wh + 0.1, SL[7]); L.rect(s, wx, wy, ww, wh, dawn ? DU[2] : NI[5]); L.rect(s, wx, wy, ww, wh * 0.34, SL[5]); L.fill(s, [[wx, wy + wh * 0.34], [wx + 0.1, wy + 0.56], [wx + 0.22, wy + 0.42], [wx + 0.36, wy + 0.62], [wx + 0.52, wy + 0.44], [wx + 0.7, wy + 0.6], [wx + 0.86, wy + 0.42], [wx + 1.04, wy + 0.58], [wx + 1.2, wy + 0.44], [wx + ww, wy + 0.5], [wx + ww, wy + wh * 0.34]], NI[0]); { const q = L.px(wx + ww * 0.72, wy + wh * 0.76); if (dawn < 2) s.ell(q[0], q[1], near(2.1, k), near(2.1, k), SL[9]); }
    L.rect(s, wx + ww / 2 - 0.03, wy, 0.06, wh, SL[7]); L.rect(s, wx, wy + wh * 0.5, ww, 0.05, SL[7]); L.rect(s, wx - 0.16, wy - 0.16, ww + 0.32, 0.08, SL[8]);
    const beam = (g, x, z, c, o, kx) => { for (const i of [0, 1]) for (const j of [0, 1]) { const e = c === SL[5] ? 0.05 : 0, z0 = z - j * 0.98 - e, z1 = z0 - 0.9 + e; Fl.fill(g, [[x + i * 0.62 * kx - (z - z0) * 0.3, z0], [x + (i * 0.62 + 0.54) * kx - (z - z0) * 0.3, z0], [x + (i * 0.62 + 0.54) * kx - (z - z1) * 0.3, z1], [x + i * 0.62 * kx - (z - z1) * 0.3, z1]], c, o); } };
    beam(s, 1.98, 3.72, SL[3], null, 1.62); beam(s, 2.06, 3.62, SL[5], null, 1.5); for (let i = 3; i < 9; i++) { const a = Fl.px(i * 0.5, 1.9), b = Fl.px(i * 0.5, 3.7), n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1])); for (let j = 0; j <= n; j++) { const x = lerp(a[0], b[0], j / n), y = lerp(a[1], b[1], j / n), c = s.get(x, y); if (c === SL[5] || c === SL[4]) s.p(x, y, SL[3]); } } for (let i = 4; i < 9; i++) { const a = Fl.px(1.7, i * 0.47), b = Fl.px(4.4, i * 0.47), n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1])); for (let j = 0; j <= n; j++) { const x = lerp(a[0], b[0], j / n), y = lerp(a[1], b[1], j / n), c = s.get(x, y); if (c === SL[5] || c === SL[4]) s.p(x, y, SL[3]); } }
    /* the radiator under the window, the school clock */
    L.rect(s, wx - 0.05, 0.14, 1.45, 0.62, NI[0]); for (let i = 0; i < 9; i++) { L.rect(s, wx + i * 0.155, 0.18, 0.1, 0.54, SL[3]); L.seg(s, wx + i * 0.155, 0.2, wx + i * 0.155, 0.7, SL[4]); } { const q = L.px(1.98, 2.42), n = near(4.2, k); s.ell(q[0], q[1], n, n, INK); s.ell(q[0], q[1], n - 1, n - 1, SL[7]); s.line(q[0], q[1], q[0], q[1] - n + 2, INK); s.line(q[0], q[1], q[0] + n * 0.5, q[1] + 1, INK); }
    /* the door out of the lab: shut, or open to the snow when the Brace has gone out */
    const dx = 0.78, dw = 0.98, dh = 2.15; L.rect(s, dx - 0.1, 0, dw + 0.2, dh + 0.1, INK); L.rect(s, dx - 0.06, 0, dw + 0.12, dh + 0.06, SL[3]);
    if (gone) {
      L.rect(s, dx, 0, dw, dh, dawn ? DU[2] : NI[5]); L.rect(s, dx, 0, dw, dh * 0.42, SL[7]); L.fill(s, [[dx, dh * 0.42], [dx + 0.12, dh * 0.62], [dx + 0.27, dh * 0.45], [dx + 0.46, dh * 0.72], [dx + 0.66, dh * 0.47], [dx + 0.84, dh * 0.63], [dx + dw, dh * 0.48], [dx + dw, dh * 0.42]], NI[0]); L.fill(s, [[dx + 0.3, 0], [dx + 0.7, 0], [dx + 0.56, dh * 0.42], [dx + 0.46, dh * 0.42]], SL[8]);
      V.fill(s, [[dx, 0, LAB.Z], [dx, dh, LAB.Z], [dx - 0.55, dh, LAB.Z - 0.75], [dx - 0.55, 0, LAB.Z - 0.75]], SL[4]); V.seg(s, [dx - 0.55, 0, LAB.Z - 0.75], [dx - 0.55, dh, LAB.Z - 0.75], SL[6]);
      Fl.fill(s, [[dx + 0.02, LAB.Z], [dx + dw, LAB.Z], [dx + dw + 0.85, LAB.Z - 1.75], [dx + 0.42, LAB.Z - 1.75]], SL[4], { lvl: 0.5 }); Fl.fill(s, [[dx + 0.06, LAB.Z], [dx + dw - 0.04, LAB.Z], [dx + dw + 0.4, LAB.Z - 1.15], [dx + 0.32, LAB.Z - 1.15]], SL[6]);
      /* wet steps from the stand to the door */
      const way = smooth([[2.6, 2.4], [2.1, 2.45], [1.7, 3.0], [1.42, 3.7], [1.3, 4.6]], 3); for (let i = 1; i < way.length; i++) { const a = way[i - 1], b = way[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), sd = i & 1 ? 0.11 : -0.11, q = Fl.at(b[0] - (b[1] - a[1]) / l * sd, b[1] + (b[0] - a[0]) / l * sd), z = V.at(...q), m = V.k(...q); const c = s.get(z[0], z[1]) === SL[6] || s.get(z[0], z[1]) === SL[4] ? SL[2] : SL[6]; s.r(z[0] - m * 0.05, z[1] - m * 0.03, near(m * 0.1, 1), near(m * 0.05, 1), c); }
    } else { L.rect(s, dx, 0, dw, dh, SL[3]); L.rect(s, dx + 0.12, dh * 0.56, dw - 0.24, dh * 0.34, SL[2]); L.rect(s, dx + 0.12, dh * 0.12, dw - 0.24, dh * 0.34, SL[2]); L.rect(s, dx + dw - 0.12, dh * 0.47, 0.07, 0.07, SL[8]); L.seg(s, dx, dh, dx + dw, dh, SL[5]); }
    /* the bench along the right wall: cabinets, a dark top, what he works with; the round picture on the wall is dark now */
    const bz = 0.7, bl = LAB.Z - bz, bh = 0.88, bd = 0.62, B = plane(V, [LAB.X - bd, 0, LAB.Z], [0, 0, -1], [0, 1, 0]), Tp = plane(V, [LAB.X - bd, bh, LAB.Z], [0, 0, -1], [1, 0, 0]); B.rect(s, 0, 0, bl, bh, WD[1]); for (let i = 0; i < 7; i++) { const u = i * bl / 7; B.rect(s, u + 0.03, 0.12, bl / 7 - 0.06, bh - 0.24, WD[2]); B.seg(s, u + 0.05, bh - 0.13, u + bl / 7 - 0.05, bh - 0.13, WD[3]); B.rect(s, u + bl / 7 - 0.18, bh - 0.26, 0.1, 0.04, SL[7]); B.seg(s, u, 0, u, bh, DEEP); } B.rect(s, 0, 0, bl, 0.09, DEEP); Tp.rect(s, -0.0, -0.05, bl + 0.05, bd + 0.05, SL[2]); Tp.seg(s, 0, -0.05, bl, -0.05, SL[6]); B.rect(s, 0, bh - 0.06, bl, 0.05, INK);
    { const q = R.px(2.05, 1.95), n = near(13, k); s.ell(q[0], q[1], Math.round(n * 0.82), n, INK); s.ell(q[0], q[1], Math.round(n * 0.82) - 1, n - 1, SL[3]); s.ell(q[0], q[1], Math.round(n * 0.82) - Math.max(2, near(2, k)), n - Math.max(2, near(2, k)), NI[1]); s.ell(q[0] - n * 0.3, q[1] - n * 0.4, near(1.6, k), near(1.2, k), SL[2]); }
    for (const y of [1.62, 2.1]) { const E = plane(V, [LAB.X - 0.26, y, 1.85], [0, 0, -1], [1, 0, 0]); E.rect(s, 0, 0, 1.6, 0.26, WD[2]); E.seg(s, 0, 0, 1.6, 0, WD[4]); const Q = plane(V, [LAB.X - 0.16, y, 1.85], [0, 0, -1], [0, 1, 0]); for (let i = 0; i < 7; i++) { const c = y > 2 ? [WD[3], SL[6], TE[2], WD[3], SL[7], WD[2], TE[1]][i] : [PL[4], TE[1], GR[2], SL[5], PL[4], SL[7], TE[2]][i], t = 0.2 + hash(i, y > 2 ? 1 : 0, 5) * 0.16; Q.rect(s, 0.08 + i * 0.21, 0, 0.15, t, c); if (y > 2) Q.rect(s, 0.12 + i * 0.21, t, 0.07, 0.05, INK); } }
    { const Q = plane(V, [LAB.X - 0.34, bh, 2.75], [0.25, 0, -1], [0, 1, 0]); Q.rect(s, 0, 0.1, 0.82, 0.62, INK); Q.rect(s, 0.3, 0, 0.2, 0.12, INK); Q.rect(s, 0.06, 0.16, 0.7, 0.5, TE[0]); S.monitor = Q; }
    { const Q = plane(V, [LAB.X - 0.34, bh, 3.75], [0.1, 0, -1], [0, 1, 0]); Q.rect(s, 0, 0, 0.42, 0.06, SL[7]); Q.rect(s, 0.3, 0, 0.08, 0.42, SL[6]); Q.fill(s, [[0.02, 0.52], [0.12, 0.58], [0.4, 0.38], [0.32, 0.3]], SL[7]); Q.rect(s, 0.02, 0.2, 0.3, 0.05, SL[5]); const M = plane(V, [LAB.X - 0.38, bh, 1.6], [0, 0, -1], [0, 1, 0]); M.fill(s, [[0, 0], [0.34, 0], [0.2, 0.3], [0.2, 0.44], [0.13, 0.44], [0.13, 0.3]], SL[6]); M.rect(s, 0.05, 0.02, 0.24, 0.1, TE[2]); M.rect(s, 0.46, 0, 0.16, 0.24, SL[7]); }
    /* the lamp hanging from the ceiling, off */
    { const Q = plane(V, [3.3, 2.62, 3.4], [0.7, 0, -0.7], [0, 1, 0]); V.seg(s, [3.45, LAB.H, 3.25], [3.45, 2.7, 3.25], SL[3]); V.seg(s, [4, LAB.H, 2.7], [4, 2.7, 2.7], SL[3]); Q.rect(s, -0.05, 0, 1.3, 0.11, INK); Q.rect(s, 0, 0.03, 1.2, 0.06, SL[6]); }
    vignette(s);
    /* the stand: a heavy foot in a taped square, a mast, a crossbar with two hooks and a harness, a cable to the wall */
    const [x, z] = LAB.stand, M = plane(V, [x, 0, z], [0.72, 0, -0.69], [0, 1, 0]), at = [x, 0, z], q = V.at(...at), m = V.k(...at);
    { const c = PL[6]; Fl.seg(s, x - 0.62, z - 0.62, x + 0.62, z - 0.62, c); Fl.seg(s, x + 0.62, z - 0.62, x + 0.62, z + 0.62, c); Fl.seg(s, x + 0.62, z + 0.62, x - 0.62, z + 0.62, c); Fl.seg(s, x - 0.62, z + 0.62, x - 0.62, z - 0.62, c); }
    Fl.fill(s, [[x - 0.05, z - 0.05], [x + 0.05, z + 0.05], [x - 0.95, z - 1.5], [x - 1.1, z - 1.4]], SL[1]);
    S.stand = piece(w, h, [q[0] - m * 1.05, q[1] - m * 2.7, q[0] + m * 1.05, q[1] + m * 0.5], g => px.outline(g, NI[0], g2 => {
      Fl.fill(g2, [[x - 0.42, z - 0.3], [x + 0.3, z - 0.42], [x + 0.42, z + 0.3], [x - 0.3, z + 0.42]], SL[5]); Fl.fill(g2, [[x - 0.34, z - 0.24], [x + 0.24, z - 0.34], [x + 0.34, z + 0.24], [x - 0.24, z + 0.34]], SL[4]);
      M.rect(g2, -0.06, 0, 0.12, 2.42, SL[6]); M.rect(g2, 0.02, 0, 0.05, 2.42, SL[4]); M.rect(g2, -0.44, 2.32, 0.88, 0.1, SL[7]); M.rect(g2, -0.44, 2.32, 0.88, 0.035, SL[4]); for (const u of [-0.4, 0.32]) { M.rect(g2, u, 2.06, 0.05, 0.28, SL[7]); M.rect(g2, u, 2.04, 0.15, 0.05, SL[7]); } M.rect(g2, -0.2, 1.12, 0.4, 0.09, SL[5]); M.rect(g2, -0.13, 1.42, 0.26, 0.24, SL[2]);
    }));
    S.led = M.px(0, 1.54); S.hook = [M.px(-0.28, 2.04), M.px(0.4, 2.04)]; S.empty = gone;
  };
  LIVE.lab = (g, S, v, figs) => {
    const V = S.V, k = V.S, T = px.at(v.t, 8), br = has(figs, 'brace'), cs = has(figs, 'case'), [x, z] = LAB.stand;
    /* the monitor is the only thing that is on */
    for (let i = 0; i < 5; i++) S.monitor.rect(g, 0.14 + i * 0.12, 0.2, 0.07, 0.1 + 0.3 * [0.4, 0.8, 0.5, 1, 0.7][i] - (hash(i, Math.floor(T * 1.5), 2) > 0.7 ? 0.05 : 0), TE[3]);
    if (cs) { const d = br && br.place === 'stand' ? 0.8 : 1 /* it looks out from behind whatever hangs there; clear of the straps when nothing does */, q = V.man(x + 0.5 + 0.73 * d, 0, z + 0.55 - 0.68 * d, 1.95); put(g, cs, q, v, 'cam', -1); }
    over(g, S.stand);
    /* a harness and a loose cable hang from it, and they still swing if nobody is in them */
    if (!br || br.place !== 'stand') { const sw = V6.motion ? Math.round(Math.sin(T * 1.7) * k * 1.1) : 0, [a, b] = S.hook, l = 21 * k; g.line(a[0], a[1], a[0] + sw, a[1] + l, SL[7]); g.line(b[0], b[1], b[0] + sw, b[1] + l * 0.7, SL[7]); g.line(a[0] + sw, a[1] + l, b[0] + sw, b[1] + l * 0.7, SL[7]); g.r(a[0] + sw - 1, a[1] + l, 2 + (k > 1.5 ? 1 : 0), 2, SL[9]); }
    { const on = !V6.motion || T % 1.5 < 0.8, q = S.led, n = near(1, k * 0.8); if (br && br.place === 'stand') g.r(q[0], q[1], n, n, TE[3]); else if (on) g.r(q[0] - 1, q[1], n + 1, n + 1, FL[3]); }
    if (br) { const s = br.place === 'stand', p = s ? [x - 0.1, z - 0.13] : LAB.floor, q = V.man(p[0], s ? 0.16 : 0, p[1], s ? 1.95 : 2.05), m = V.k(p[0], 0, p[1]); if (!s) g.ell(q.x + m * 0.06, q.y, near(m * 0.42, 1), near(m * 0.11, 1), NI[0]); put(g, br, q, v, br.light || 'cam', s ? 1 : -1); }
  };

  /* ==================================================================== ROOF */
  LENS.roof = { at: [-2.3, 3.7, -6.2], to: [0.5, 0.75, -0.6], fov: 58, roll: -4, wide: 1.3 };
  const RF = { x0: -3.5, x1: 3.7, z: -3.3, y: -1.95, cx: 1.05, cz: -0.85, cw: 1.35, cd: 1.15, top: 1.75 };
  const roofY = z => (z <= 0 ? RF.y * (z / RF.z) : -z * 0.6);
  KEY.roof = v => (v.fire > 0.02 ? 1 : 0) + ' ' + Math.round(v.dawn * 2);
  PAINT.roof = (s, V, S, key) => {
    const w = V.w, h = V.h, k = V.S, r = V6.rng(13), lit = key[0] === '1'; s.clear(SL[0]); const G0 = -4.7, dawn = +key.slice(-1); if (dawn) sky(s, w, Math.max(4, Math.min(V.at(-20, G0, 30)[1], V.at(30, G0, 30)[1])) + 8 * k, dawn, 9);
    /* far below: the snow between the firs, the wood seen from above */
    V.fill(s, [[-34, G0, 30], [46, G0, 30], [40, G0, -8], [-8, G0, -5], [-34, G0, 0]], SL[2]); V.fill(s, [[3.6, G0, 14], [6.2, G0, 13], [7.4, G0, 6], [6.6, G0, 1], [7.6, G0, -8], [4.4, G0, -8], [4.6, G0, 0], [5, G0, 6]], SL[3]); for (let i = 0; i < 90; i++) { const q = V.at(-12 + r() * 28, G0, -7 + r() * 24); dash(s, q[0], q[1], near(4 + r() * 9, k), r() > 0.5 ? SL[3] : SL[1], [SL[2]]); }
    const T = []; for (let i = 0; i < 60; i++) T.push([-24 + i * 1.05 + r() * 0.8, 17 + r() * 7, 5.4 + r() * 2.6, i + 70]); for (let i = 0; i < 46; i++) T.push([-13 + r() * 27, 2.6 + r() * 16, 4 + r() * 3.4, i]); T.push([-5.4, 0.6, 4.6, 50], [-6.6, -1.2, 4.2, 51], [5.9, 1.2, 5.4, 52], [7, -0.9, 5, 53], [5.2, 3, 5.6, 54]); T.sort((a, b) => b[1] - a[1]); const mid = V.at(RF.cx + 0.4, RF.top, RF.cz)[0];
    /* (none right behind the chimney: whoever stands there is black on the snow) */
    for (const [x, z, t, n] of T) { const q = V.at(x, G0, z), e = V.at(x, G0 + t, z), H = Math.hypot(q[0] - e[0], q[1] - e[1]); if (q[0] > -50 && q[0] < w + 50 && (z > 16 || q[0] < mid - 34 * k || q[0] > mid + 16 * k)) fir(s, q[0], q[1], Math.max(H, 16 * k), n + 5, z > 16 ? FARFIR : z > 8 ? BACKFIR : NIGHTFIR); }
    /* the wall under the eave, then the roof: snow with the wind's ripples in it */
    const N = plane(V, [RF.x0, 0, 0], [1, 0, 0], [0, RF.y / Math.hypot(RF.y, RF.z), RF.z / Math.hypot(RF.y, RF.z)]), len = Math.hypot(RF.y, RF.z), W = RF.x1 - RF.x0, up = 0.2;
    V.fill(s, [[RF.x0 + 0.3, G0, RF.z + 0.5], [RF.x1 - 0.3, G0, RF.z + 0.5], [RF.x1 - 0.3, RF.y, RF.z + 0.5], [RF.x0 + 0.3, RF.y, RF.z + 0.5]], WD[0]); for (let i = 0; i < 20; i++) V.seg(s, [RF.x0 + 0.3 + i * 0.36, G0, RF.z + 0.5], [RF.x0 + 0.3 + i * 0.36, RF.y, RF.z + 0.5], DEEP);
    V.fill(s, [[RF.x0, 0, 0], [RF.x0, RF.y, RF.z], [RF.x0, RF.y - up, RF.z], [RF.x0, -up, 0]], WD[1]);
    const edge = [[0, 0], [W, 0], [W, len], [0, len]]; N.fill(s, edge, SL[5]); N.fill(s, [[0, 0], [W, 0], [W, 0.42], [W * 0.8, 0.55], [W * 0.5, 0.38], [W * 0.2, 0.6], [0, 0.4]], SL[7]); N.fill(s, [[0.0, len * 0.56], [1.2, len * 0.5], [2.6, len * 0.6], [4, len * 0.5], [5.4, len * 0.62], [W, len * 0.55], [W, len * 0.8], [5, len * 0.9], [3, len * 0.8], [1.4, len * 0.88], [0, len * 0.8]], SL[6]);
    for (let i = 0; i < 120; i++) { const u = r() * W, vv = r() * len, q = N.px(u, vv), c = s.get(q[0], q[1]); dash(s, q[0], q[1], near(3 + r() * 9, k), c === SL[5] ? (r() > 0.5 ? SL[4] : SL[6]) : c === SL[6] ? SL[7] : SL[8], [SL[5], SL[6], SL[7]]); }
    { const E = plane(V, [RF.x0, RF.y, RF.z], [1, 0, 0], [0, -1, 0]); E.rect(s, 0, -0.05, W, 0.24, SL[8]); E.rect(s, 0, 0.19, W, 0.1, DEEP); for (let i = 0; i < 26; i++) { const u = 0.1 + i * 0.28 + r() * 0.1, l = 0.12 + r() * 0.42; if (u < W - 0.1) E.fill(s, [[u, 0.16], [u + 0.09, 0.16], [u + 0.045, 0.16 + l]], SL[8]); } } V.seg(s, [RF.x0, 0, 0], [RF.x1, 0, 0], SL[9]); V.seg(s, [RF.x0, 0, 0], [RF.x0, RF.y, RF.z], SL[8]);
    /* the chimney's shade on the snow, away from the light */
    { const x = RF.cx, z = RF.cz; V.fill(s, [[x, roofY(z) + 0.01, z], [x + RF.cw, roofY(z) + 0.01, z], [x + RF.cw + 1.5, roofY(z - 1.5) + 0.01, z - 1.5], [x + 0.55 + RF.cw * 0.25, roofY(z - 1.5) + 0.01, z - 1.5]], SL[3]); }
    vignette(s);
    /* the chimney: rough stones, a snowy rim, and the hole */
    const x = RF.cx, z = RF.cz, X = x + RF.cw, Z = z + RF.cd, t = RF.top, all = [[x, roofY(z), z], [X, t, z], [x, t, Z], [X, t, Z], [X, roofY(z), z]].map(p => V.at(...p)), box = [Math.min(...all.map(p => p[0])) - 5 * k, Math.min(...all.map(p => p[1])) - 6 * k, Math.max(...all.map(p => p[0])) + 5 * k, Math.max(...all.map(p => p[1])) + 4 * k];
    S.chimney = piece(w, h, box, g => {
      const A = plane(V, [x, 0, z], [1, 0, 0], [0, 1, 0]), B = plane(V, [x, 0, z], [0, 0, 1], [0, 1, 0]), stones = (Q, wide, lo, tone, sd) => { Q.fill(g, [[0, lo(0)], [wide, lo(wide)], [wide, t], [0, t]], NI[0]); const rows = 8; for (let j = 0; j < rows; j++) { const y0 = -0.62 + j * (t + 0.62) / rows, y1 = y0 + (t + 0.62) / rows - 0.045; let u = 0; const q = V6.rng(sd + j); while (u < wide - 0.05) { let l = 0.24 + q() * 0.26; if (wide - u - l < 0.18) l = wide - u; const b0 = Math.max(y0, lo(u + l / 2)); if (y1 > b0 + 0.04) { const c = tone[Math.floor(q() * tone.length)]; Q.rect(g, u + 0.02, b0, l - 0.05, y1 - b0, c); Q.seg(g, u + 0.04, y1, u + l - 0.06, y1, DOWN[c] === undefined ? c : SL[Math.min(7, SL.indexOf(c) + 1)] || c); } u += l; } } };
      stones(B, RF.cd, u => roofY(z + u), [SL[4], SL[5], SL[4], SL[3]], 40); stones(A, RF.cw, () => roofY(z), [SL[1], SL[2], SL[2], SL[1]], 20);
      const Q = plane(V, [x - 0.1, t, z - 0.1], [1, 0, 0], [0, 0, 1]), cw = RF.cw + 0.2, cd = RF.cd + 0.2; V.fill(g, [[x - 0.1, t - 0.14, z - 0.1], [X + 0.1, t - 0.14, z - 0.1], [X + 0.1, t, z - 0.1], [x - 0.1, t, z - 0.1]], SL[3]); V.fill(g, [[x - 0.1, t - 0.14, z - 0.1], [x - 0.1, t - 0.14, Z + 0.1], [x - 0.1, t, Z + 0.1], [x - 0.1, t, z - 0.1]], SL[6]);
      V.seg(g, [x - 0.1, t - 0.16, z - 0.1], [X + 0.1, t - 0.16, z - 0.1], NI[0]); V.seg(g, [x - 0.1, t - 0.16, z - 0.1], [x - 0.1, t - 0.16, Z + 0.1], NI[0]); Q.rect(g, 0, 0, cw, cd, SL[8]); Q.rect(g, 0.2, 0.2, cw - 0.4, cd - 0.4, NI[0]); Q.fill(g, [[0.2, cd - 0.2], [cw - 0.2, cd - 0.2], [cw - 0.32, cd - 0.36], [0.32, cd - 0.36]], lit ? FL[1] : SL[1]); Q.fill(g, [[cw - 0.2, cd - 0.2], [cw - 0.2, 0.2], [cw - 0.33, 0.3], [cw - 0.33, cd - 0.36]], lit ? FL[0] : SL[0]);
      for (let i = 0; i < 6; i++) { const u = 0.1 + i * cw / 6; Q.rect(g, u, -0.02, cw / 9, 0.09, SL[9]); }
    });
    /* only what is in front of the hole: the two walls and the near lip */
    { const c = S.chimney, a = V.at(x - 0.1, t, Z + 0.1), b = V.at(x - 0.1, t, z - 0.1), d = V.at(X + 0.1, t, z - 0.1), i = V.at(x + 0.1, t, Z - 0.1), j = V.at(x + 0.1, t, z + 0.1), e = V.at(X - 0.1, t, z + 0.1), keep = V6.make(c.W, c.H, m => { m.push(-c.px, -c.py); px.poly(m, [a[0] - 1, a[1], i[0], i[1], j[0], j[1], e[0], e[1], d[0] + 1, d[1], d[0] + 9, h + 9, a[0] - 9, h + 9], 1); m.pop(); }); S.front = V6.make(c.W, c.H, m => m.blit(c, 0, 0)); for (let n = 0; n < keep.buf.length; n++) if (!keep.buf[n]) S.front.buf[n] = 0; S.front.px = c.px; S.front.py = c.py; }
    S.mouth = V.at((x + X) / 2, t, (z + Z) / 2); S.mk = V.k((x + X) / 2, t, (z + Z) / 2);
  };
  /** smoke out of the chimney: one thick body of it while the fire is well up, a thread when it's low, none when it's out */
  function smoke(g, S, v, k) {
    const fire = v.fire, T = px.at(v.t, 8), w = 1 + v.storm, fall = 1 - v.storm * 0.45, [mx, my] = S.mouth; if (fire <= 0.02) return;
    if (fire < LOW) { let x0 = mx, y0 = my; const n = 14, W = near(k * 1.5, 1); for (let i = 1; i <= n; i++) { const a = i / n, x1 = mx + (Math.pow(a, 1.5) * 30 * w + Math.sin(a * 9 - T * 1.5) * 4.5 * a) * k, y1 = my - a * 50 * k * fall, lvl = a > 0.8 ? 0.4 : a > 0.55 ? 0.7 : 1; for (let y = Math.round(y0); y > y1; y--) { const u = (y0 - y) / Math.max(1, y0 - y1), l = a > 0.6 ? W + 1 : W; for (let d = 0; d < l; d++) { const X = Math.round(lerp(x0, x1, u)) + d; if (lvl === 1 || V6.bay(X, y) < lvl) g.p(X, y, d ? SL[4] : SL[6]); } } x0 = x1; y0 = y1; } return; }
    const n = 15, m = S.mk, off = T * 0.5;
    for (let pass = 0; pass < 3; pass++) for (let i = n - 1; i >= 0; i--) {
      const id = i - Math.floor(off), a = (i + off % 1) / n, z = hash(id, 5, 6), e = hash(id, 6, 6), R = m * (0.3 + a * 0.62) * (0.82 + z * 0.4), lvl = a > 0.86 ? 0.35 : a > 0.7 ? 0.7 : 1;
      const x = mx + (Math.pow(a, 1.35) * 40 * w + Math.sin(a * 6 + 1) * 3 * a) * k + (e - 0.5) * R * 0.7, y = my - a * 66 * k * fall + m * 0.1;
      if (pass === 0) g.ell(x + R * 0.12, y + R * 0.14, near(R, 1), near(R * 0.9, 1), SL[3], lvl); else if (pass === 1) g.ell(x - R * 0.12, y - R * 0.1, near(R * 0.78, 1), near(R * 0.68, 1), SL[5], lvl); else if (z > 0.3) g.ell(x - R * 0.34, y - R * 0.3, near(R * 0.42, 1), near(R * 0.34, 1), SL[7], lvl);
    }
  }
  const DOWNIT = { id: 'resurfacer', place: 'roof', u: 1, light: 'cam' }, UPTO = [-0.75, -0.5], FROM = [-2.35, -2.1];
  LIVE.roof = (g, S, v, figs) => {
    const V = S.V, k = V.S, w = V.w, h = V.h, T = px.at(v.t, 8), cs = has(figs, 'case'), inside = whereIs('resurfacer') === 'chimney', rs = has(figs, 'resurfacer') || (inside ? DOWNIT : null);
    const where = u => { u = Math.min(1, u / 0.7); return [lerp(FROM[0], UPTO[0], u), lerp(FROM[1], UPTO[1], u)]; };
    if (cs) { const z = RF.cz + RF.cd + (rs ? 0 : 0.25), q = V.man(RF.cx + (rs ? 3.45 : -0.4), roofY(z), z, 2.75); put(g, cs, q, v, 'cam', 1); }
    /* its ruts: up from the eave to where it is */
    if (rs) { const u = inside ? 1 : rs.u || 0, e = where(u), a = [FROM[0] - 0.75, FROM[1] - 0.72], dx = e[0] - a[0], dz = e[1] - a[1], l = Math.hypot(dx, dz) || 1; for (const o of [-0.4, 0.4]) { const p = (d, q) => { const X = a[0] + dx * d - dz / l * (o + q), Z = Math.max(RF.z, a[1] + dz * d + dx / l * (o + q)); return [X, roofY(Z) + 0.02, Z]; }; V.fill(g, [p(0, -0.12), p(1, -0.12), p(1, 0.12), p(0, 0.12)], SL[3]); V.seg(g, p(0, 0.14), p(1, 0.14), SL[8]); for (let i = 0, n = Math.round(l * 5); i < n; i++) V.seg(g, p(i / n, -0.07), p(i / n, 0.06), SL[2]); } }
    over(g, S.chimney); if (!inside) smoke(g, S, v, k);
    /* beside the chimney it lets its pipe down into it: the front of the chimney hides the end */
    if (rs) {
      const u = inside ? 1 : rs.u || 0, p = where(u), q = V.man(p[0], roofY(p[1]), p[1], 1.9), m = V.k(p[0], roofY(p[1]), p[1]), e = V.man(UPTO[0], roofY(UPTO[1]), UPTO[1], 1.9), up = Math.min(1, u / 0.7), one = e.h / 2.15; q.x += (S.mouth[0] - 2.36 * one - e.x) * up; q.y += (S.mouth[1] + 2.5 * one - e.y) * up; g.ell(q.x + m * 0.2, q.y, near(m * 1.25, 1), near(m * 0.16, 1), SL[2]); DOWNIT.u = 1; put(g, inside ? DOWNIT : rs, q, v, 'cam', 1); if (u > 0.75) over(g, S.front);
      if (V6.motion) for (let i = 0; i < 5; i++) { const n = Math.floor(T * 6), a = hash(i, n, 3); g.r(q.x - m * (0.9 + a * 0.8), q.y - m * hash(i, n, 4) * 0.5, near(k, 1), near(k, 1), SL[8]); }
    }
    flakes(g, w, h, v.t, v.storm, 45);
  };

  /* ==================================================================== CABIN */
  /* From the corner behind him, high up: the door's wall across from it, with the bench under it, the fire at the right of the middle, the couch at the edge. It is the room
     of night-px-room.js, the same things in the same places, and it only shows what is so: who isn't in here isn't in the picture */
  LENS.cabin = { at: [2.34, 2.5, -1.15], to: [-0.86, 0.62, 1.5], fov: 59, roll: 1.5, bend: 0.1, wide: 1.42 };
  const CB = { X: 2.6, Z: 4.3, H: 2.75, me: [0.06, 2.26], bench: { z0: -0.98, z1: 1.34, x: -2.1, y: 0.47 }, caseAt: [-2.34, 0.46], met: [-2.3, -0.5], beam: [-1.42, 1.2] };
  const LOW = 0.45, heat = v => (v.fire <= 0.02 ? 0 : v.fire < LOW ? 1 : 2);
  KEY.cabin = v => heat(v) + ' ' + (v.loose ? 1 : 0) + ' ' + (v.lamp > 0.3 ? 1 : 0) + ' ' + ((v.shutters || 0) > 0.5 ? 1 : 0) + ' ' + ((v.shut || 0) > 0.5 ? 1 : 0);
  /* the viola case from above, half its width along its length */
  const PROF = e => (e < 0.16 ? 0.12 + 0.44 * e : e < 0.34 ? 0.19 : e < 0.46 ? 0.19 - 0.44 * (e - 0.34) : e < 0.62 ? 0.137 + 0.26 * (e - 0.46) : 0.18 - 0.25 * (e - 0.62)), caseLine = (grow, n) => { const o = []; for (const d of [1, -1]) for (let i = 0; i <= n; i++) { const e = d > 0 ? i / n : 1 - i / n; o.push([d * (PROF(e) + grow), (e - 0.5) * (1.2 + grow * 2)]); } return o; };
  PAINT.cabin = (s, V, S, key) => {
    const w = V.w, h = V.h, k = V.S, hot = +key[0], loose = key[2] === '1', lamp = key[4] === '1', closed = key[6] === '1', held = key[8] === '1', r = V6.rng(19); s.clear(NI[0]);
    const X = CB.X, Z = CB.Z, H = CB.H, dark = NI[0], WA = hot ? [DEEP, WD[0]] : [SL[0], SL[1]];
    const Bk = plane(V, [-X, 0, Z], [1, 0, 0], [0, 1, 0]), Lw = plane(V, [-X, 0, 0], [0, 0, 1], [0, 1, 0]), Rw = plane(V, [X, 0, 0], [0, 0, 1], [0, 1, 0]), Fl = plane(V, [0, 0, 0], [1, 0, 0], [0, 0, 1]);
    const box = (x0, x1, y0, y1, z0, z1, t) => { V.fill(s, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], t[1]); V.fill(s, [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], t[0]); V.fill(s, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], t[2]); for (const [a, b] of [[[x0, y1, z0], [x1, y1, z0]], [[x1, y1, z0], [x1, y1, z1]], [[x1, y0, z0], [x1, y1, z0]], [[x0, y1, z1], [x1, y1, z1]], [[x0, y0, z0], [x1, y0, z0]], [[x1, y0, z0], [x1, y0, z1]], [[x0, y0, z0], [x0, y1, z0]], [[x1, y0, z1], [x1, y1, z1]], [[x0, y1, z0], [x0, y1, z1]]]) V.seg(s, a, b, dark); };
    /* boards: three walls and the floor */
    const boards = (Q, a, b, sd) => { Q.rect(s, a, 0, b - a, H + 0.6, WA[0]); for (let i = 0, u = a; u < b; i++, u += 0.3) { const l = Math.min(0.3, b - u); if (hash(i, sd, 2) > 0.5) Q.rect(s, u, 0, l, H + 0.6, WA[1]); Q.seg(s, u, 0, u, H + 0.6, dark); if (hash(i, sd, 5) > 0.5) { const y = 0.4 + hash(i, sd, 6) * 2; Q.seg(s, u, y, u + l, y, dark); } } Q.rect(s, a, 0, b - a, 0.1, WA[1]); Q.seg(s, a, 0.1, b, 0.1, dark); Q.seg(s, a, 0, b, 0, dark); };
    { const Up = plane(V, [-X, H + 0.6, 0], [1, 0, 0], [0, 0, 1]); Up.rect(s, 0, -2, 2 * X, Z + 2, WA[0]); for (let i = 0; i < 18; i++) Up.seg(s, 0, -1.9 + i * 0.36, 2 * X, -1.9 + i * 0.36, dark); }
    boards(Bk, 0, 2 * X, 1); boards(Lw, -2, Z, 2); boards(Rw, -2, Z, 3); boards(plane(V, [-X, 0, -2], [1, 0, 0], [0, 1, 0]), 0, 3.4, 4); Lw.seg(s, -2, 0, -2, H + 0.6, dark);
    Fl.rect(s, -X, -2, 2 * X, Z + 2, WA[0]); for (let i = 0; i < 25; i++) { const x = -X + i * 0.21; if (hash(i, 4, 4) > 0.5) Fl.rect(s, x, -2, 0.21, Z + 2, WA[1]); Fl.seg(s, x, -2, x, Z, dark); for (let j = 0; j < 3; j++) { const z = -1.4 + 2 * j + 1.7 * hash(i, j, 8); Fl.seg(s, x, z, x + 0.21, z, dark); } }
    Lw.seg(s, Z, 0, Z, H, dark); V.fill(s, [[-X, 0, Z], [-X + 0.1, 0, Z - 0.02], [-X + 0.1, H, Z - 0.02], [-X, H, Z]], WA[1]);

    /* ---- marks that both walls wear */
    const PAPER = hot ? [PL[5], PL[6], PL[4], PL[3]] : [SL[5], SL[6], SL[4], SL[3]], BOOKS = [GR[1], HUE.research[1], SL[3], WD[4], RK[1], HUE.build[1], GR[2], HUE.music[1], WD[3], HUE.shared[1], PL[6], RK[0], HUE.research[0], GR[1]];
    const sheet = (Q, a, b, turn, n, g) => { const c = Math.cos(turn), d = Math.sin(turn), pt = (x, y) => [a + x * c - y * d, b + x * d + y * c]; Q.fill(g || s, [pt(-0.125, -0.165), pt(0.125, -0.165), pt(0.125, 0.165), pt(-0.125, 0.165)], dark); Q.fill(g || s, [pt(-0.105, -0.145), pt(0.105, -0.145), pt(0.105, 0.145), pt(-0.105, 0.145)], PAPER[hash(n, 1, 94) < 0.4 ? 1 : 0]); for (const y of k > 1.3 ? [-0.09, -0.03, 0.03, 0.09] : [-0.06, 0.05]) { const p = pt(-0.075, y), q = pt(0.075, y); Q.seg(g || s, p[0], p[1], q[0], q[1], PAPER[2]); } };
    const shelf = (Q, a0, a1, b, seed) => { Q.rect(s, a0, b - 0.1, a1 - a0, 0.06, dark); let a = a0 + 0.04, i = 0; while (a < a1 - 0.06) { const q = 0.045 + 0.04 * hash(i, 1, seed), t = 0.15 + 0.11 * hash(i, 2, seed); if (hash(i, 3, seed) < 0.12) { a += q; i++; continue; } Q.rect(s, a, b, q, t, BOOKS[Math.floor(hash(i, 4, seed) * BOOKS.length)]); Q.seg(s, a, b, a, b + t, dark); Q.seg(s, a, b + t, a + q, b + t, dark); a += q; i++; } Q.rect(s, a0, b - 0.045, a1 - a0, 0.045, hot ? WD[3] : SL[3]); };
    const pic = (Q, a, b, x, y, c) => { Q.rect(s, a - x / 2 - 0.02, b - y / 2 - 0.02, x + 0.04, y + 0.04, dark); Q.rect(s, a - x / 2, b - y / 2, x, y, hot ? WD[4] : SL[4]); Q.rect(s, a - x / 2 + 0.035, b - y / 2 + 0.035, x - 0.07, y - 0.07, c); };

    /* Every sheet, shelf, and picture stands where night-px-room.js has it (onWalls, bench, onTheFloor), with the same number, so that it is the same one. bx: metres across the fire's
       wall there -> here (this room is a little wider). On the door's wall `a` runs the other way, from the door to the back: here it is zw - a */
    const bx = x => X + (x < 0 ? -1.12 + (x + 1.1) * 1.2 : 1.12 + (x - 1.1) * 1.2), zw = 1.39;
    /* ---- the fire's wall, left of the chimney: a shelf of books, music, two pictures */
    shelf(Bk, bx(-2.14), bx(-1.4), 1.62, 71); pic(Bk, bx(-1.96), 2.08, 0.3, 0.24, HUE.research[1]); pic(Bk, bx(-1.6), 2.1, 0.21, 0.26, WD[4]); for (const [a, b, t, n] of [[-1.98, 1.32, 0.08, 1], [-1.74, 1.2, -0.1, 2], [-1.52, 1.36, 0.05, 3], [-2.0, 0.94, -0.06, 4], [-1.76, 0.82, 0.12, 5]]) sheet(Bk, bx(a), b, t, n);
    pic(Bk, bx(1.62), 2.02, 0.32, 0.25, RK[1]); pic(Bk, bx(1.97), 1.94, 0.22, 0.27, HUE.research[1]); pic(Bk, bx(1.96), 1.58, 0.24, 0.21, WD[4]); sheet(Bk, bx(1.68), 1.62, 0.06, 6); shelf(Bk, bx(1.72), bx(2.16), 1.18, 78); sheet(Bk, bx(1.96), 0.84, -0.09, 7);

    /** the door's leaf, hung at the side nearer to the camera. open: degrees into the room. What was its outside looks at the camera then */
    const leafOf = open => { const a = 1.66, d = 1.0, y = 2.0, F = hot ? [WD[2], WD[3], WD[1], WD[4]] : [SL[3], SL[4], SL[2], SL[5]], c = Math.cos(open * RAD), n = Math.sin(open * RAD), L = (q, b) => [-X + 0.02 + d * n * q, b, a + d * c * q], f = (q0, q1, b0, b1, t) => V.fill(s, [L(q0, b0), L(q1, b0), L(q1, b1), L(q0, b1)], t), g = (q0, b0, q1, b1, t) => V.seg(s, L(q0, b0), L(q1, b1), t);
      if (open) Fl.fill(s, [[-X, a], [-X + d * n, a + d * c], [-X + d * n - 0.1, a + d * c - 0.3], [-X, a - 0.25]], dark);
      f(0, 1, 0.02, y, F[2]); for (let i = 1; i < 5; i++) g(i / 5, 0.02, i / 5, y, dark);
      if (open) { for (const b of [0.34, 1.6]) { f(0, 0.62, b - 0.035, b + 0.035, SL[4]); g(0, b - 0.045, 0.62, b - 0.045, dark); } for (let i = 0; i < 12; i++) f(i / 12, (i + 1) / 12, 0.02, 0.06 + 0.13 * hash(i, 3, 67), SL[6]); }
      else { V.fill(s, [L(0.06, 0.46), L(0.24, 0.46), L(0.94, 1.5), L(0.76, 1.5)], F[0]); for (const b of [0.28, 1.5]) { f(0.03, 0.97, b, b + 0.18, F[0]); g(0.03, b, 0.97, b, dark); g(0.03, b + 0.18, 0.97, b + 0.18, F[1]); } }
      f(0.84, 0.9, 0.78, 1.0, SL[7]); g(0, y, 1, y, dark); g(1, 0.02, 1, y, F[3]); g(0, 0.02, 0, y, dark); if (open) { const e = [[-X + 0.02 + d * n, 0.02, a + d * c], [-X + 0.02 + d * n, y, a + d * c]]; V.seg(s, e[0], e[1], F[3]); } };
    /* ---- the door's wall. From the corner: the coat, the door, the bench with what hangs over it */
    { const c = 3.26; Lw.rect(s, c - 0.36, 1.68, 0.72, 0.07, hot ? WD[3] : SL[3]); Lw.fill(s, [[c - 0.07, 1.62], [c + 0.07, 1.62], [c + 0.19, 1.46], [c + 0.25, 0.94], [c + 0.16, 0.74], [c - 0.17, 0.74], [c - 0.25, 0.94], [c - 0.19, 1.46]], dark); Lw.fill(s, [[c - 0.05, 1.6], [c + 0.05, 1.6], [c + 0.16, 1.45], [c + 0.22, 0.96], [c + 0.14, 0.77], [c - 0.15, 0.77], [c - 0.22, 0.96], [c - 0.16, 1.45]], hot ? PL[2] : SL[2]); Lw.fill(s, [[c - 0.1, 1.55], [c - 0.03, 1.55], [c - 0.04, 1.0], [c - 0.1, 1.0]], GR[2]); Lw.fill(s, [[c + 0.03, 1.55], [c + 0.09, 1.55], [c + 0.1, 1.12], [c + 0.04, 1.12]], GR[2]); }
    { const a = 1.66, d = 1.0, y = 2.02, F = hot ? [WD[2], WD[3]] : [SL[3], SL[4]]; Lw.rect(s, a - 0.15, 0, d + 0.3, y + 0.16, dark); Lw.rect(s, a - 0.12, 0, d + 0.24, y + 0.13, F[0]); Lw.rect(s, a - 0.12, y, d + 0.24, 0.13, F[1]); Lw.rect(s, a, 0, d, y, dark);
      if (held) leafOf(0); else { Lw.rect(s, a + 0.04, 0.03, d - 0.08, 0.5, hot ? SL[1] : SL[0]); for (const [q, t] of [[0.34, 0.2], [0.52, 0.3], [0.72, 0.16], [0.88, 0.34]]) Lw.fill(s, [[a + q - 0.13, 0.5], [a + q + 0.13, 0.5], [a + q, 0.95 + t]], SL[1]); } }
    shelf(Lw, -1.1, zw - 0.06, 1.66, 74); { const T = [[zw - 0.12, 2.28], [zw - 0.12, 2.0], [zw - 0.74, 2.1]]; Lw.fill(s, T, GR[2]); Lw.fill(s, [[zw - 0.12, 2.28], [zw - 0.12, 2.0], [zw - 0.19, 2.02], [zw - 0.19, 2.26]], PL[6]); } pic(Lw, zw - 1.0, 2.1, 0.32, 0.26, RK[1]); pic(Lw, -0.16, 2.1, 0.22, 0.28, GR[1]); pic(Lw, -0.6, 2.16, 0.3, 0.24, HUE.music[1]);
    for (let i = 0, a = 0.16; a < 2.5; i++, a += 0.2 + 0.06 * hash(i, 1, 97)) for (const b of [1.3, 0.98]) { const n = i * 3 + (b > 1 ? 0 : 1); if (hash(n, 2, 97) < 0.12) continue; sheet(Lw, zw - a - 0.05 * hash(n, 3, 97), b + 0.09 * (hash(n, 4, 97) - 0.5), -0.34 * (hash(n, 5, 97) - 0.5), 20 + n); }

    /* ---- the far end of the door's wall, which only this camera sees: a stack of wood, his skates and a calendar over it, a shelf with jars and a cup, and sticks in a barrel */
    const corner = () => {
      /* a short shelf: a cup he won, three jars */
      { const y = 2.06; for (const [z, c, h] of [[-1.86, HUE.build[1], 0.15], [-1.72, GR[2], 0.19], [-1.58, RK[1], 0.13]]) { Lw.rect(s, z - 0.06, y, 0.12, h + 0.02, dark); Lw.rect(s, z - 0.045, y, 0.09, h - 0.03, c); Lw.rect(s, z - 0.045, y + h - 0.03, 0.09, 0.035, hot ? WD[4] : SL[4]); }
        Lw.fill(s, [[-1.47, y], [-1.33, y], [-1.37, y + 0.05], [-1.37, y + 0.1], [-1.3, y + 0.24], [-1.5, y + 0.24], [-1.43, y + 0.1], [-1.43, y + 0.05]], FL[4]); Lw.rect(s, -1.95, y - 0.06, 0.72, 0.06, hot ? WD[3] : SL[3]); Lw.seg(s, -1.95, y - 0.06, -1.23, y - 0.06, dark); }
      /* on the door's wall, past the bench: his skates on a nail, and a calendar */
      { const z = -1.32; Lw.rect(s, z - 0.14, 1.5, 0.3, 0.4, dark); Lw.rect(s, z - 0.12, 1.52, 0.26, 0.36, PAPER[1]); Lw.rect(s, z - 0.12, 1.74, 0.26, 0.14, GR[2]); for (const y of [1.58, 1.65]) Lw.seg(s, z - 0.09, y, z + 0.11, y, PAPER[3]); }
      for (const [z, y] of [[-1.78, 1.1], [-1.58, 1.2]]) { Lw.seg(s, -1.68, 1.72, z, y + 0.3, PAPER[1]); Lw.fill(s, [[z - 0.1, y], [z + 0.13, y], [z + 0.13, y + 0.1], [z + 0.02, y + 0.14], [z + 0.02, y + 0.3], [z - 0.1, y + 0.3]], dark); Lw.fill(s, [[z - 0.08, y + 0.02], [z + 0.11, y + 0.02], [z + 0.11, y + 0.09], [z, y + 0.12], [z, y + 0.28], [z - 0.08, y + 0.28]], PL[6]); Lw.seg(s, z - 0.12, y - 0.05, z + 0.16, y - 0.05, SL[8]); }
      /* split wood along the wall, its cut ends toward the room */
      { const x1 = -2.16; V.fill(s, [[-X, 0, -1.92], [x1 + 0.05, 0, -1.92], [x1 + 0.05, 0, -1.06], [-X, 0, -1.06]], dark); box(-X, x1, 0, 0.78, -1.9, -1.1, hot ? [WD[1], WD[0], WD[2]] : [SL[1], SL[0], SL[2]]); const e = plane(V, [x1 + 0.01, 0, 0], [0, 0, 1], [0, 1, 0]), rr = near(0.075 * V.k(x1, 0.4, -1.5), 1);
        for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const q = e.px(-1.82 + 0.16 * i + (j & 1 ? 0.07 : 0), 0.08 + 0.155 * j), c = hot ? [WD[3], WD[4], SK[1], FL[4]][Math.floor(hash(i, j, 84) * 4)] : [SL[4], SL[5]][i & 1]; s.ell(q[0], q[1], rr, rr, dark); s.ell(q[0], q[1], Math.max(1, rr - 1), Math.max(1, rr - 1), c); s.p(q[0], q[1], hot ? WD[2] : SL[2]); } }
      /* a barrel with sticks, before the wall behind */
      { const x = -1.72, z = -1.66, t = V.at(x, 0.62, z), b = V.at(x, 0, z), rw = near(0.19 * V.k(x, 0.3, z), 1); for (const [q, c, y] of [[-0.14, WD[4], 1.72], [0.02, hot ? WD[3] : SL[4], 1.6], [0.13, WD[4], 1.5]]) { const e = V.at(x + q * 2, y, z - 0.18); s.line(t[0] + q * rw * 3, t[1], e[0], e[1], dark); s.line(t[0] + q * rw * 3 + 1, t[1], e[0] + 1, e[1], c); s.line(e[0], e[1], e[0] + 4, e[1] + 2, PL[6]); }
        s.ell(b[0], b[1], rw, near(rw * 0.4, 1), dark); s.r(t[0] - rw - 1, t[1], rw * 2 + 3, b[1] - t[1], dark); s.r(t[0] - rw, t[1], rw * 2 + 1, b[1] - t[1], hot ? WD[2] : SL[2]); s.r(t[0] - rw, t[1], near(rw * 0.7, 1), b[1] - t[1], hot ? WD[1] : SL[1]); for (const q of [0.18, 0.72]) s.r(t[0] - rw, t[1] + (b[1] - t[1]) * q, rw * 2 + 1, near(1.2, k), SL[5]); s.ell(t[0], t[1], rw, near(rw * 0.35, 1), dark); }
    };
    /* ---- the chimney: its side, its front, the mantel with everything on it */
    const c0 = -1.12, c1 = 1.12, zf = Z - 0.46, F0 = plane(V, [0, 0, zf], [1, 0, 0], [0, 1, 0]), Sd = plane(V, [c1, 0, zf], [0, 0, 1], [0, 1, 0]); Sd.rect(s, 0, 0, 0.46, H + 0.5, hot ? PL[1] : SL[1]); F0.rect(s, c0, 0, c1 - c0, H + 0.5, dark);
    for (let j = 0; j < 14; j++) { let u = c0; const q = V6.rng(70 + j), y = j * 0.225; Sd.seg(s, 0, y, 0.46, y, dark); while (u < c1 - 0.05) { let l = 0.2 + q() * 0.26; if (c1 - u - l < 0.16) l = c1 - u; F0.rect(s, u + 0.012, y + 0.012, l - 0.03, 0.195, hot ? (y < 1.1 ? [PL[4], PL[3], PL[4]] : [PL[2], SL[3], PL[3]])[Math.floor(q() * 3)] : [SL[1], SL[2], SL[2]][Math.floor(q() * 3)]); u += l; } }
    F0.rect(s, -0.64, 0.07, 1.28, 0.9, dark); if (hot) { V.fill(s, [[-0.62, 0.08, zf], [0.62, 0.08, zf], [0.5, 0.08, Z - 0.05], [-0.5, 0.08, Z - 0.05]], FL[0]); V.fill(s, [[-0.62, 0.08, zf], [-0.5, 0.08, Z - 0.05], [-0.5, 0.86, Z - 0.05], [-0.62, 0.95, zf]], GR[1]); }
    box(-1.24, 1.24, 0, 0.07, zf - 0.5, zf, hot ? [PL[2], PL[2], PL[4]] : [SL[1], SL[1], SL[3]]);
    { const p = F0.px(0, 1.98), n = near(4.4, k); for (const sd of [-1, 1]) { const a = F0.px(sd * 0.66, 2.44), b = F0.px(-sd * 0.62, 1.56); s.line(a[0], a[1] + 1, b[0], b[1] + 1, dark); s.line(a[0], a[1], b[0], b[1], hot ? WD[4] : SL[4]); } s.ell(p[0], p[1], n, Math.round(n * 1.25), dark); s.ell(p[0], p[1], n - 1, Math.round(n * 1.25) - 1, PL[6]); s.r(p[0] - n + 2, p[1] - 1, n * 2 - 3, near(2, k), INK); s.r(p[0] - n + 2, p[1] - Math.round(n * 0.9), n * 2 - 3, near(1.4, k), GR[2]); }
    const mt = 1.33, mz = zf - 0.24; box(-1.34, 1.34, mt - 0.13, mt, mz, zf, hot ? [WD[2], WD[3], WD[4]] : [SL[2], SL[3], SL[4]]);
    { const on = (x, n) => { const p = V.at(x, mt, mz + 0.1); return [Math.round(p[0]), Math.round(p[1]), near(n, k)]; };      // the plush toys, the mug, the candle: the clock between them is live
      for (const [x, c, d, e] of [[0.94, GR[2], GR[1], 'fox'], [0.58, FL[4], WD[4], 'hen'], [-0.58, WD[3], WD[1], 'bear'], [-0.94, RK[2], RK[1], 'bun']]) { const [a, b, n] = on(x, 3.1); const m = Math.max(2, n); s.ell(a, b - m, m, m, dark); s.ell(a, b - m * 2.7, m, m, dark); s.ell(a, b - m, m - 1, m - 1, d); s.ell(a, b - m * 2.7, m - 1, m - 1, c); if (e === 'bun') for (const q of [-1, 1]) s.r(a + q * Math.max(1, m >> 1) - (q > 0 ? 0 : 1), b - m * 5, near(0.9, k), m * 1.8, c); else if (e !== 'hen') for (const q of [-1, 1]) s.r(a + q * (m - 1) - (q > 0 ? 0 : 1), b - m * 3.9, near(1, k), near(1, k), c); if (m > 3) { s.p(a - 1, b - Math.round(m * 2.8), dark); s.p(a + 1, b - Math.round(m * 2.8), dark); } }
      const [a, b, n] = on(-1.22, 2.2); s.r(a - n / 2, b - n * 1.3, n, n * 1.3, PL[6]); s.r(a - n / 2, b - n * 0.8, n, near(0.8, k), GR[2]); S.clock = V.at(0, mt, mz + 0.08); }
    S.hearth = [F0.px(-0.6, 0.1), F0.px(0.6, 0.1), F0.px(0, 0.94)];

    /* ---- the fire's light, as shapes: on the boards, and low on the two walls beside it */
    if (hot) { const a = hot > 1 ? 1 : 0.62, O2 = zf - 0.1, spot = (n, o) => lift(s, V.face([[-1.0 * n, 0, O2], [1.0 * n, 0, O2], [1.95 * a * n, 0, O2 - 1.1 * a * n], [1.5 * a * n, 0, O2 - 2.5 * a * n], [0, 0, O2 - 2.9 * a * n], [-1.5 * a * n, 0, O2 - 2.5 * a * n], [-1.95 * a * n, 0, O2 - 1.1 * a * n]]), o); spot(1.24, 0.5); spot(1.08); spot(0.8); spot(0.5); for (const [e, o] of [[1.1, 0.5], [0.85]]) { lift(s, V.face([[-1.14, 0, Z], [-X, 0, Z], [-X, 1.5 * a * e, Z], [-1.14, 2.2 * a * e, Z]]), o); lift(s, V.face([[-X, 0, Z], [-X, 0, Z - 2.2 * a * e], [-X, 0.7 * e, Z - 1.9 * a * e], [-X, 1.5 * a * e, Z]]), o); } }

    /* ---- the rug; music on the floor; boots, a pile of books, the basket of logs, a cushion */
    { const rz0 = 1.35, rz1 = 3.0, rw = 1.16; Fl.rect(s, -rw - 0.05, rz0 - 0.05, rw * 2 + 0.1, rz1 - rz0 + 0.1, dark); Fl.rect(s, -rw, rz0, rw * 2, rz1 - rz0, hot ? GR[1] : GR[0]); Fl.rect(s, -rw + 0.1, rz0 + 0.1, rw * 2 - 0.2, rz1 - rz0 - 0.2, hot ? PL[5] : SL[4]); Fl.rect(s, -rw + 0.15, rz0 + 0.15, rw * 2 - 0.3, rz1 - rz0 - 0.3, hot ? GR[1] : GR[0]); for (let i = 0; i < 4; i++) for (const [n, c] of [[1, hot ? PL[5] : SL[4]], [0.62, FD], [0.3, hot ? PL[5] : SL[4]]]) { const x = -0.78 + 0.52 * i, z = (rz0 + rz1) / 2; Fl.fill(s, [[x, z - 0.5 * n], [x + 0.22 * n, z], [x, z + 0.5 * n], [x - 0.22 * n, z]], c); } for (let i = 0; i < 20; i++) for (const x of [-rw, rw]) Fl.seg(s, x, rz0 + 0.04 + i * 0.083, x + (x > 0 ? 0.07 : -0.07), rz0 + 0.04 + i * 0.083, PAPER[2]); }
    for (const [x, z, t, n] of [[-1.52, 1.72, 0.4, 60], [-1.3, 1.5, -0.7, 61], [-1.72, 1.42, 1.1, 62], [-1.24, 1.22, 0.2, 63], [-1.62, 1.2, -0.3, 64], [1.34, 1.62, 0.9, 65], [1.2, 1.3, -0.4, 66]]) sheet(Fl, x - (x < 0 ? 0.08 : 0), 1.72 + (z - 1.2) * 1.9, t, n); for (const [x, z, t, n] of [[-0.6, -0.3, 0.9, 67], [-1.1, -0.75, -0.5, 68], [-0.1, -0.9, 0.2, 69]]) sheet(Fl, x, z, t, n);      // between the door and the rug, as he sees them; the last three lie behind him
    { let y = 0; for (let i = 0; i < 6; i++) { const t = 0.045 + 0.02 * hash(i, 1, 99), a = 0.03 * (hash(i, 2, 99) - 0.5), q = [RK, [WD[2], WD[3], WD[4]], GR, HUE.research, [PL[4], PL[5], PL[6]], HUE.music][i]; box(-2.3 + a, -1.98 + a, y, y + t, 3.66, 3.88, hot ? [q[0], q[1], q[2]] : [SL[1], SL[2], SL[3]]); y += t; } box(-2.19, -2.1, y, y + 0.11, 3.72, 3.81, hot ? [RK[0], RK[1], RK[2]] : [SL[3], SL[4], SL[5]]); }
    { const q = V.k(-1.52, 0.1, 3.62); box(-1.74, -1.3, 0, 0.3, 3.44, 3.82, hot ? [WD[2], WD[3], WD[2]] : [SL[1], SL[2], SL[1]]); for (const [x, z] of [[-1.64, 3.7], [-1.42, 3.72], [-1.53, 3.56], [-1.38, 3.54], [-1.66, 3.54]]) { const p = V.at(x, 0.35, z), n = Math.max(1, Math.round(q * 0.07)); s.ell(p[0], p[1], n + 1, n + 1, dark); s.ell(p[0], p[1], n, n, WD[4]); s.p(p[0], p[1], WD[2]); } }
    corner();
    if (!held) leafOf(97);
    /* ---- the window, seen along its wall, and the couch under it */
    { const a = 1.62, d = 1.1, y = 1.02, b = 0.94, c = hot ? WD[3] : SL[3]; Rw.rect(s, a - 0.1, y - 0.1, d + 0.2, b + 0.2, c); Rw.rect(s, a, y, d, b, dark); Rw.rect(s, a + d / 2 - 0.03, y, 0.06, b, c); Rw.rect(s, a, y + b / 2, d, 0.05, c); if (closed) { Rw.rect(s, a - 0.04, y - 0.04, d + 0.08, b + 0.08, hot ? WD[2] : SL[2]); Rw.seg(s, a + d / 2, y, a + d / 2, y + b, dark); } else for (const q of [a - 0.6, a + d + 0.1]) { Rw.rect(s, q, y - 0.05, 0.5, b + 0.1, hot ? WD[2] : SL[2]); Rw.seg(s, q + 0.25, y, q + 0.25, y + b, dark); } Rw.rect(s, a - 0.16, y + b + 0.02, d + 0.32, 0.17, GR[2]); }
    { const on = hot ? [GR[1], GR[2], GR[3]] : [GR[0], GR[1], GR[2]], far = [GR[0], GR[1], GR[2]], z0 = 1.3, z1 = 3.2; const B = (x0, x1, y0, y1, a, b, t) => { V.fill(s, [[x0, y0, a], [x1, y0, a], [x1, y1, a], [x0, y1, a]], t[1]); V.fill(s, [[x0, y1, a], [x1, y1, a], [x1, y1, b], [x0, y1, b]], t[2]); V.fill(s, [[x0, y0, a], [x0, y0, b], [x0, y1, b], [x0, y1, a]], t[0]); for (const [p, q] of [[[x0, y1, a], [x1, y1, a]], [[x0, y1, a], [x0, y1, b]], [[x0, y0, a], [x0, y1, a]], [[x0, y0, a], [x1, y0, a]], [[x0, y0, a], [x0, y0, b]], [[x0, y1, b], [x1, y1, b]], [[x1, y1, a], [x1, y1, b]]]) V.seg(s, p, q, INK); };
      V.fill(s, [[1.48, 0, z0 - 0.05], [2.6, 0, z0 - 0.05], [2.6, 0, z1], [1.48, 0, z1]], dark); B(1.56, 2.55, 0, 0.64, z1 - 0.28, z1, far); B(2.24, 2.58, 0, 0.9, z0, z1, on); B(1.58, 2.26, 0, 0.45, z0 + 0.24, z1 - 0.26, on); V.seg(s, [1.58, 0.45, (z0 + z1) / 2], [2.26, 0.45, (z0 + z1) / 2], INK); V.fill(s, [[1.57, 0.46, 2.5], [2.26, 0.46, 2.5], [2.26, 0.46, 2.84], [1.57, 0.46, 2.84]], hot ? PL[5] : SL[4]); for (let i = 1; i < 5; i++) V.seg(s, [1.57 + 0.14 * i, 0.46, 2.5], [1.57 + 0.14 * i, 0.46, 2.84], GR[1]); V.seg(s, [1.57, 0.46, 2.67], [2.26, 0.46, 2.67], GR[1]); B(1.56, 2.55, 0, 0.64, z0, z0 + 0.26, on); }

    /* ---- the bench: what is under it, its top, its front, the music on it and over its edge */
    { const B = CB.bench, x1 = B.x, top = plane(V, [0, B.y, 0], [1, 0, 0], [0, 0, 1]), fr = plane(V, [x1, 0, 0], [0, 0, 1], [0, 1, 0]), in_ = plane(V, [x1 - 0.2, 0, 0], [0, 0, 1], [0, 1, 0]), W3 = hot ? [WD[1], WD[2], WD[3], WD[4]] : [SL[1], SL[2], SL[3], SL[5]];
      Fl.rect(s, -X, B.z0 - 0.05, x1 + X + 0.1, B.z1 - B.z0 + 0.1, dark); fr.rect(s, B.z0, 0, B.z1 - B.z0, B.y, dark);
      shelf(in_, 0.36, 0.8, 0.0, 79); for (let i = 0; i < 5; i++) in_.rect(s, 0.84 - 0.03 * hash(i, 1, 98), 0.055 * i, 0.3, 0.045, BOOKS[[4, 3, 0, 1, 7][i]]); shelf(in_, -0.66, -0.1, 0.0, 80);
      for (const z of [B.z0 + 0.06, 0.02, B.z1 - 0.14]) { fr.rect(s, z - 0.015, 0, 0.11, B.y, dark); fr.rect(s, z, 0, 0.08, B.y, W3[1]); }
      top.rect(s, -X, B.z0, x1 + X, B.z1 - B.z0, W3[2]); top.seg(s, -X + 0.25, B.z0, -X + 0.25, B.z1, W3[1]); fr.rect(s, B.z0, B.y - 0.08, B.z1 - B.z0, 0.08, W3[1]); fr.seg(s, B.z0, B.y, B.z1, B.y, W3[3]); fr.seg(s, B.z0, B.y - 0.08, B.z1, B.y - 0.08, dark); top.seg(s, -X, B.z1, x1, B.z1, dark); top.seg(s, -X, B.z0, x1, B.z0, dark);
      for (const [a, d, t, n] of [[0.1, 0.3, 0.5, 30], [0.26, 0.72, -0.3, 31], [0.6, 0.25, 0.2, 32], [1.0, 0.8, 0.7, 33], [1.3, 0.3, -0.5, 34], [1.95, 0.5, 0.3, 37], [2.1, 0.66, -0.5, 39]]) sheet(top, -X + 0.5 * d, B.z1 - a, t - Math.PI / 2, n); for (const [a, n] of [[0.2, 35], [0.84, 36], [1.7, 38]]) sheet(fr, B.z1 - a, B.y - 0.13, n & 1 ? -0.1 : 0.1, n);
      const at = (o, q) => o.map(p => [CB.caseAt[0] + p[0], CB.caseAt[1] + p[1]]); if (loose) { /* the empty place: its shape in the dust, strings that have sprung, scratches to the edge */ top.fill(s, at(caseLine(0.02, 14)), W3[3]); top.fill(s, at(caseLine(-0.025, 14)), dark); for (let i = 0; i < 6; i++) fr.seg(s, CB.caseAt[1] - 0.3 + i * 0.09, B.y - 0.02, CB.caseAt[1] - 0.36 + i * 0.1, B.y - 0.3, PL[6]); for (let i = 0; i < 4; i++) V.seg(s, [CB.caseAt[0], B.y, CB.caseAt[1] - 0.3 + 0.2 * i], [CB.caseAt[0] + 0.1, B.y + 0.24, CB.caseAt[1] - 0.22 + 0.2 * i], SL[8]); } }
    /* the lid's red plush, torn out, on the floor */
    if (loose) { const c = [-1.3, 1.42], q = [[-0.42, 0.06], [-0.2, 0.3], [0.05, 0.2], [0.26, 0.34], [0.46, 0.1], [0.36, -0.12], [0.1, -0.06], [-0.1, -0.24], [-0.34, -0.14]]; V.fill(s, q.map(p => [c[0] + p[0] * 1.15, 0, c[1] + p[1] * 1.25 - 0.03]), dark); V.fill(s, q.map(p => [c[0] + p[0], 0.02, c[1] + p[1]]), FL[2]); V.fill(s, q.map(p => [c[0] + p[0] * 0.6 - 0.06, 0.03, c[1] + p[1] * 0.6 + 0.05]), FL[3]); }

    /* the tablet shows it darker than it is */
    lift(s, [0, 0, w, 0, w, h, 0, h], undefined, (hot ? 1 : 0) + (lamp ? 1 : 0)); vignette(s, 0.8);
    { const B = CB.bench, m = V.at(CB.met[0], B.y, CB.met[1]), a = V.at(CB.met[0], B.y + 0.94, CB.met[1]), H1 = Math.max(24, Math.round(m[1] - a[1])); S.met = { x: Math.round(Math.max(H1 * 0.42, m[0])), y: Math.round(m[1]), H: H1, W: Math.round(H1 * 0.66) }; }
    /* ---- the rafters: one beam, right over the boards before the bench */
    { const bz = CB.beam[1], by = 2.5; S.beam = piece(w, h, [0, 0, w, h * 0.6], g => { V.fill(g, [[-X, by, bz - 0.1], [X, by, bz - 0.1], [X, by + 0.2, bz - 0.1], [-X, by + 0.2, bz - 0.1]], hot ? WD[1] : SL[0]); V.fill(g, [[-X, by + 0.2, bz - 0.1], [X, by + 0.2, bz - 0.1], [X, by + 0.2, bz + 0.1], [-X, by + 0.2, bz + 0.1]], hot ? WD[2] : SL[1]); for (const [y, z] of [[by, bz - 0.1], [by + 0.2, bz - 0.1], [by + 0.2, bz + 0.1]]) V.seg(g, [-X, y, z], [X, y, z], dark); });
      const q = V.at(CB.beam[0], by, bz), e = V.at(CB.beam[0], by - 1.3, bz); S.hang = { x: Math.round(q[0]), y: Math.round(q[1]), h: Math.round(Math.hypot(q[0] - e[0], q[1] - e[1])) }; }
    S.bulbs = []; for (let i = 0; i < 9; i++) { const z = Z - 0.3 - i * 0.56, p = V.at(-X + 0.04, 2.44 - (i & 1) * 0.07, z); S.bulbs.push([Math.round(p[0]), Math.round(p[1])]); }
  };
  /** the metronome on its winding motor, H art px tall with it. How far its spring is wound is on the tablet's Wind button; here it shows in how fast the rod goes */
  function metronome(g, S, v) {
    const { x, y, H } = S.met, u = H / 41, T = px.at(v.t, 8), W = Math.round(27 * u), B = Math.max(5, Math.round(9 * u)), x0 = x - (W >> 1), top = y - H, low = v.wound < 0.34, jump = v.kick > 0.3 && V6.motion ? 1 : 0, Y = y - jump;
    /* the box, and a small lamp in it that blinks when the spring is nearly done */
    g.r(x0 - 1, Y - B - 1, W + 2, B + 2, NI[0]); g.r(x0, Y - B, W, B, WD[3]); g.r(x0, Y - B, W, 1, FL[4]); g.r(x0, Y - 1, W, 1, WD[1]); { const n = near(1.6 * u, 1), on = !low || !V6.motion || Math.floor(T * 4) & 1; g.r(x0 + 2, Y - B + 2, n + 1, n, on ? (low ? FL[5] : SL[7]) : NI[0]); }
    /* the winding key at its side */
    { const kx = x0 + W, ky = Y - Math.round(B * 0.5), r = Math.max(2, Math.round(3.2 * u)), f = v.wind && V6.motion ? Math.floor(px.at(v.t, 12) * 12) % 4 : 0, L = [[0, r], [Math.round(r * 0.7), Math.round(r * 0.7)], [r, 0], [Math.round(r * 0.7), -Math.round(r * 0.7)]][f], q = kx + Math.round(2 * u); g.r(kx, ky, Math.max(1, Math.round(2 * u)), 1, SL[7]); g.line(q - (L[0] >> 1), ky - L[1], q + (L[0] >> 1), ky + L[1], SL[9]); }
    /* the body: a tall wedge, open in front */
    const b0 = Y - B, hb = b0 - top, wa = Math.round(21 * u), wb = Math.round(8 * u); px.poly(g, [x - wa / 2 - 1, b0, x + wa / 2 + 1, b0, x + wb / 2 + 1, top - 1, x - wb / 2 - 1, top - 1], NI[0]); px.poly(g, [x - wa / 2, b0, x + wa / 2, b0, x + wb / 2, top, x - wb / 2, top], WD[2]); px.poly(g, [x - wa / 2, b0, x - wa / 2 + Math.max(1, 2 * u), b0, x - wb / 2 + Math.max(1, 1.6 * u), top, x - wb / 2, top], WD[4]); px.poly(g, [x - wa / 2 + 3 * u, b0 - 2 * u, x + wa / 2 - 3 * u, b0 - 2 * u, x + wb / 2 - 1.6 * u, top + 3 * u, x - wb / 2 + 1.6 * u, top + 3 * u], NI[1]); g.r(x - wb / 2, top, wb, Math.max(1, u), PL[6]);
    if (H > 40) for (let i = 1; i < 7; i++) g.r(x - (i & 1 ? 1 : 2), b0 - 2 * u - i * hb * 0.11, i & 1 ? 2 : 4, 1, PL[3]);
    /* the rod: it swings while there is any spring left, and leans when it has stopped */
    const a = (v.swing === null || v.swing === undefined ? 0.5 : v.swing) * 27 * RAD, l = hb * 0.93, px0 = x, py0 = b0 - 3 * u, ex = px0 + Math.sin(a) * l, ey = py0 - Math.cos(a) * l * 0.98, mx = px0 + Math.sin(a) * l * 0.6, my = py0 - Math.cos(a) * l * 0.6, wn = Math.max(3, Math.round(4.4 * u)); if (u > 1.4) { px.stroke(g, [px0, py0, ex, ey], 2.2, NI[0]); } g.line(px0, py0, ex, ey, SL[9]); if (u > 1.4) g.line(px0 + 1, py0, ex + 1, ey, SL[7]); g.r(mx - wn / 2 - 1, my - wn / 2, wn + 2, wn, NI[0]); g.r(mx - wn / 2, my - wn / 2, wn, Math.max(2, wn - 1), PL[7]); g.r(mx - wn / 2, my + wn / 2 - 2, wn, 1, PL[5]);
  }
  /** himself from behind, bent over the tablet: hair, the red headphones, the dark jacket, the fire on his edges and the tablet's light past his arms */
  function himself(g, S, v) {
    const V = S.V, q = V.man(CB.me[0], 0, CB.me[1], 1.74), h = q.h, u = h / 62, T = px.at(v.t, 6), br = V6.motion && Math.sin(T * 1.6) > 0.2 ? 1 : 0, x = q.x, y = q.y, hot = heat(v) > 0, up = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push(x + a[i] * u, y - br * (a[i + 1] > 24 ? 1 : 0) - a[i + 1] * u); return o; }, arc = a => px.curve(up(a), { close: true, n: 4 });
    g.ell(x, y, near(12 * u, 1), near(3 * u, 1), NI[0]);
    px.outline(g, NI[0], s => {
      px.poly(s, up([-6.4, 0, -7, 12, -6.2, 26, 6.2, 26, 7.4, 13, 7, 0, 2.6, 0, 1.4, 12, 0.4, 20, -1, 12, -1.8, 0]), PL[1]); px.poly(s, up([-6.4, 0, -7, 12, -6.2, 26, -3, 26, -4, 12, -3.8, 0]), HR[1]); s.r(x - 7.4 * u, y - 1.6 * u, 6 * u, near(2 * u, 1), DEEP); s.r(x + 2.4 * u, y - 1.6 * u, 5.4 * u, near(2 * u, 1), DEEP);
      px.stroke(s, up([9.4, 42, 12.6, 34.5, 9.6, 28.6]), [4.8 * u, 4 * u], PL[2]); px.stroke(s, up([-9.4, 42, -12.8, 34, -9.4, 28.4]), [4.8 * u, 4 * u], PL[4]);
      px.poly(s, arc([-7.6, 23, -8.8, 31, -10.4, 39, -7.6, 45, -3, 47.4, 3.4, 47.4, 8, 44.8, 10.4, 39, 9, 31, 8, 23]), PL[3]); px.poly(s, arc([0.6, 23, 1.6, 34, 2.8, 47, 8, 44.8, 10.4, 39, 9, 31, 8, 23]), PL[2]); px.stroke(s, up([-7.4, 24, 7.8, 24]), Math.max(1, 1.6 * u), DEEP);
      px.poly(s, arc([-6, 43, -6.4, 46.6, -3, 48.6, 3, 48.6, 6.6, 46.4, 6, 43, 0, 40.4]), GR[1]); px.poly(s, arc([-6, 43.4, -6.2, 46.6, -3, 48.4, 0, 47.4, -1.6, 43.6, -1.6, 41.2]), GR[2]); s.r(x - 2.6 * u, y - br - 49.4 * u, near(5 * u, 1), near(2 * u, 1), SK[0]);
      px.poly(s, up([-6.4, 56, -8.6, 61, -4.4, 59.6, -3.6, 64.4, 0, 61.4, 2.8, 65.4, 4.4, 60.6, 8.4, 61.6, 7.4, 55]), HR[1]); px.poly(s, arc([-5.6, 48.6, -7.4, 53, -6.8, 58, -3, 61.4, 1.6, 61.8, 5.4, 60, 7.4, 56, 7, 51.4, 5.2, 48.4, 0, 47.4]), HR[1]); px.poly(s, up([-6.6, 53, -6, 58, -3, 61, 0.4, 61.4, -2.4, 57.6, -4, 54.4, -4.6, 50]), HR[2]); px.poly(s, up([1, 48, 2.6, 53, 2, 57, 4.4, 54, 5.4, 49]), HR[0]);
      px.stroke(s, px.curve(up([-7.8, 53, -7, 58.6, -3.4, 62.4, 1, 63.2, 5, 61.6, 7.8, 57.6, 8, 53]), { n: 3 }), Math.max(1, 1.3 * u), FL[2]); px.poly(s, up([-5, 60, -7.4, 63.4, -2.6, 62.6, -1.6, 66, 1.4, 62.8, 5, 65.6, 4.6, 61, 1, 60]), HR[1]); for (const d of [-1, 1]) { const X = x + d * 8 * u, Y = y - br - 52 * u; s.ell(X, Y, near(1.9 * u, 1), near(3.2 * u, 1), d < 0 ? FL[2] : GR[3]); if (u > 1) s.ell(X + d * u * 0.7, Y, 0, near(1.8 * u, 1), d < 0 ? FL[4] : FL[2]); }
    }, { box: [x - 18 * u, y - 70 * u, 36 * u, 72 * u] });
    /* the tablet's two corners and its light on his sleeves; the fire on his shoulder and leg */
    const Y = y - br, n = near(1.2 * u, 1); g.r(x - 14.6 * u - n, Y - 33.4 * u, n + near(1.6 * u, 1), near(6.4 * u, 1), SL[8]); g.r(x + 14 * u, Y - 33.6 * u, near(1.4 * u, 1), near(6.2 * u, 1), SL[7]);
    if (hot) { px.stroke(g, [x + 10.8 * u, Y - 42 * u, x + 14.6 * u, Y - 35 * u], Math.max(1, 0.8 * u), FL[3]); px.stroke(g, [x + 4 * u, Y - 46.6 * u, x + 8.6 * u, Y - 44.6 * u], Math.max(1, 0.8 * u), FL[3]); g.vl(x + 7.2 * u, y - 22 * u, near(18 * u, 1), WD[4]); }
  }
  /** the fire at the far wall: three tongues in steps, as high as it is */
  function hearth(g, S, v) {
    const [a, b, c] = S.hearth, f = clamp(v.fire, 0, 1), w = b[0] - a[0], T = Math.floor(px.at(v.t, 9) * 9), mid = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, H = (y - c[1]) * (0.12 + 0.98 * f); g.r(a[0], y - 1, w, near(S.V.S * 1.4, 1), f > 0.02 ? FL[1] : SL[1]); if (f <= 0.02) return;
    for (const [dx, k, s, i] of [[-0.2, 0.7, 0.2, 1], [0.2, 0.62, 0.2, 2], [0, 1, 0.27, 3]]) for (const [q, col2] of [[1, FL[1]], [0.74, FL[3]], [0.42, FL[5]]]) { const n = V6.motion ? hash(T, i, 4) - 0.5 : 0, x = mid + dx * w, W = w * s * q, h = H * k * q * (1 + n * 0.22); px.poly(g, [x - W, y, x - W * 0.9, y - h * 0.38, x - W * 0.3 + n * w * 0.05, y - h * 0.62, x + n * w * 0.16, y - h, x + W * 0.45, y - h * 0.58, x + W * 0.92, y - h * 0.34, x + W, y], col2); }
  }
  /** the viola case on the bench, shut: seen from the corner, lying along the wall */
  function shutCase(g, S, v, kick) {
    const V = S.V, B = CB.bench, up = kick && V6.motion ? 0.07 : 0, t = 0.17, at = (o, y) => o.map(p => [CB.caseAt[0] + p[0], B.y + y + up, CB.caseAt[1] + p[1]]), n = 14, L = caseLine(0, n), side = L.slice(0, n + 1), end = [L[0], L[2 * n + 1]], skin = heat(v) ? [PL[1], PL[2], PL[4], PL[5]] : [SL[1], SL[2], SL[4], SL[5]];
    V.fill(g, at(caseLine(0.05, n), 0.002 - up), NI[0]); V.fill(g, at(end, 0).concat(at(end, t).reverse()), skin[0]); V.fill(g, at(side, 0).concat(at(side, t).reverse()), skin[1]); V.fill(g, at(L, t), skin[2]); V.fill(g, at(caseLine(-0.05, n), t + 0.01), skin[3]);
    const edge = (o, y) => { const q = at(o, y); for (let i = 0; i < q.length - 1; i++) V.seg(g, q[i], q[i + 1], NI[0]); }; edge(side, 0); edge(side, t); edge(side, t * 0.55); edge(L, t); edge([L[0], L[2 * n + 1]], t); for (const q of [[side[0]], [side[n]], [L[2 * n + 1]]]) V.seg(g, at(q, 0)[0], at(q, t)[0], NI[0]);
    for (const i of [3, 10]) { const p = at([side[i]], t * 0.55)[0], q = V.at(p[0], p[1], p[2]), m = near(1.3, V.S); g.r(q[0] - m, q[1] - m, m * 2, m * 2, FL[4]); } { const a = at([side[6]], t * 0.4)[0], b = at([side[8]], t * 0.4)[0]; V.seg(g, a, b, WD[4]); }
  }
  LIVE.cabin = (g, S, v, figs) => {
    const V = S.V, k = V.S, T = px.at(v.t, 8), cs = has(figs, 'case'), B = CB.bench; hearth(g, S, v);
    /* the clock, as bright as it is in the room, and the bulbs on their string */
    { const n = near(3, k), x = Math.round(S.clock[0]), y = Math.round(S.clock[1]), on = !v.ring || Math.floor(T * 5) & 1; g.r(x - n * 2 - 1, y - n * 2 - 1, n * 4 + 2, n * 2 + 1, NI[0]); g.r(x - n * 2, y - n * 2, n * 4, n * 2, PL[3]); if (on) { g.r(x - n * 2 + 2, y - n * 2 + 1, near(1, k), Math.max(1, n * 2 - 2), FL[4]); g.r(x - n * 2 + 4 + near(1, k), y - n * 2 + 1, n + 1, Math.max(1, n * 2 - 2), FL[4]); } }
    for (let i = 0; i < S.bulbs.length; i++) { const b = S.bulbs[i], a = S.bulbs[i + 1]; if (a) g.line(b[0], b[1] - 1, a[0], a[1] - 1, NI[0]); g.r(b[0], b[1], near(1, k), near(1, k), v.lamp > 0.3 ? FL[5] : GR[1]); }
    if (cs && cs.place === 'shut') shutCase(g, S, v, Math.max(cs.k, v.kick) > 0.25); else if (cs && cs.place === 'out') put(g, cs, V.man(CB.caseAt[0] + 0.1, B.y, CB.caseAt[1], 1.9), v, 'cam', 1);
    metronome(g, S, v); himself(g, S, v); if (cs && cs.place === 'beam') put(g, cs, S.hang, v, 'cam', 1); over(g, S.beam);
    if (v.kick > 0.3 && V6.motion) { const q = V.at(CB.caseAt[0], B.y + 0.2, CB.caseAt[1]); for (let i = 0; i < 6; i++) g.p(q[0] + (hash(i, Math.floor(T * 8), 3) - 0.5) * 50 * k, q[1] - hash(i, Math.floor(T * 8), 4) * 14 * k, SL[8]); }
  };

  /* ==================================================================== what the others call */
  const NONE = [];
  px.cams = {
    names,
    draw(id, g, x, y, w, h, v) {
      if (!PAINT[id]) id = 'pond'; w = Math.floor(w); h = Math.floor(h); if (w < 8 || h < 8) return; const figs = v.figs || NONE, S = scene(id, w, h, String(KEY[id](v, figs)));
      g.push(x, y, [0, 0, w, h]); lay(g, S.back); LIVE[id](g, S, v, figs); g.pop();
    },
    free(id, w, h) { return id === 'cabin' ? { x: Math.round(w * 0.76), y: Math.round(h * 0.8), w: Math.round(w * 0.24) - 2, h: Math.round(h * 0.2) - 2 } : { x: Math.round(w * 0.38), y: Math.round(h * 0.88), w: Math.round(w * 0.24), h: Math.round(h * 0.1) }; },
    rest() { kept.clear(); }
  };
})();
