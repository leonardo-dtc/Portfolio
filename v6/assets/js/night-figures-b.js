'use strict';
/* v6 · night-figures-b.js: two of Night Shift's four figures, the Brace and the Resurfacer (night-gl.js is the contract). */
(function () {
  if (!window.V6 || !window.V6.night || !window.V6.night.gl) return;      // the engine didn't come: there is no 3D picture this time
  const V6 = window.V6, N = V6.night, G = N.gl, RAD = Math.PI / 180, DEG = 180 / Math.PI, { clamp, lerp, hash, wave } = G;

  /* ------------------------------------------------------------------ tools */
  /** a flat band along points: widths in the direction W (up, if it isn't given), thick across it; tapers with w(0..1). sides: [top, inner, bottom, outer], which of them there are (and no ends) */
  function band(pts, w, thick, W, sides) {
    const n = pts.length, R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], T = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), U0 = W || [0, 1, 0], d = U0[0] * T[0] + U0[1] * T[1] + U0[2] * T[2], U = unit([U0[0] - T[0] * d, U0[1] - T[1] * d, U0[2] - T[2] * d]), S = [T[1] * U[2] - T[2] * U[1], T[2] * U[0] - T[0] * U[2], T[0] * U[1] - T[1] * U[0]];
      const h = (typeof w === 'function' ? w(i / (n - 1)) : w) / 2, t = thick / 2, p = pts[i]; R.push([[h, t], [h, -t], [-h, -t], [-h, t]].map(q => [0, 1, 2].map(k => p[k] + U[k] * q[0] + S[k] * q[1])));
    }
    const m = G.mesh(); for (let j = 0; j < n - 1; j++) for (let i = 0; i < 4; i++) { if (sides && !sides[i]) continue; const k = (i + 1) % 4; m.add(G.quad(R[j][k], R[j][i], R[j + 1][i], R[j + 1][k])); }
    if (!sides) m.add(G.quad(R[0][0], R[0][1], R[0][2], R[0][3]), G.quad(R[n - 1][3], R[n - 1][2], R[n - 1][1], R[n - 1][0])); return m.smooth(38);
  }
  function unit(v) { const l = 1 / (Math.hypot(v[0], v[1], v[2]) || 1); return [v[0] * l, v[1] * l, v[2] * l]; }
  /* a turn as the engine makes it (z, then x, then y), of a point, and back */
  function turned(p, r) { const cx = Math.cos(r[0] * RAD), sx = Math.sin(r[0] * RAD), cy = Math.cos(r[1] * RAD), sy = Math.sin(r[1] * RAD), cz = Math.cos(r[2] * RAD), sz = Math.sin(r[2] * RAD); const x = p[0] * cz - p[1] * sz, y = p[0] * sz + p[1] * cz, z = p[2], Y = y * cx - z * sx, Z = y * sx + z * cx; return [x * cy + Z * sy, Y, -x * sy + Z * cy]; }
  function unturned(p, r) { const cx = Math.cos(r[0] * RAD), sx = Math.sin(r[0] * RAD), cy = Math.cos(r[1] * RAD), sy = Math.sin(r[1] * RAD), cz = Math.cos(r[2] * RAD), sz = Math.sin(r[2] * RAD); const x = p[0] * cy - p[2] * sy, z = p[0] * sy + p[2] * cy, Y = p[1] * cx + z * sx, Z = -p[1] * sx + z * cx; return [x * cz + Y * sz, -x * sz + Y * cz, Z]; }
  /** two bones of a and b metres that hang down, from here to v: [rx, rz of the first, rx of the second]. way 1: a knee, -1: an elbow */
  function bones(a, b, v, way) {
    const d = clamp(Math.hypot(v[0], v[1], v[2]), Math.abs(a - b) + 0.004, a + b - 0.002), k = way * Math.acos(clamp((d * d - a * a - b * b) / (2 * a * b), -1, 1)), l = a + b * Math.cos(k), rz = Math.asin(clamp(v[0] / l, -1, 1)), y1 = -l * Math.cos(rz), z1 = -b * Math.sin(k); let rx = Math.atan2(v[2], v[1]) - Math.atan2(z1, y1); if (rx > Math.PI) rx -= 2 * Math.PI; if (rx < -Math.PI) rx += 2 * Math.PI; return [rx * DEG, rz * DEG, k * DEG];
  }
  /** the same with the middle joint pushed towards pole: [turn of the first], [turn of the second] */
  function byPole(a, b, v, pole) {
    const hang = u => [Math.atan2(-u[2], -u[1]) * DEG, 0, Math.asin(clamp(u[0], -1, 1)) * DEG], l = Math.hypot(v[0], v[1], v[2]), d = clamp(l, Math.abs(a - b) + 0.004, a + b - 0.002), D = unit(v), q = pole[0] * D[0] + pole[1] * D[1] + pole[2] * D[2], N1 = unit([pole[0] - D[0] * q, pole[1] - D[1] * q, pole[2] - D[2] * q]), x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x));
    const e = [0, 1, 2].map(k => D[k] * x + N1[k] * h), A = hang(unit(e)); return [A, hang(unit(unturned([0, 1, 2].map(k => D[k] * d - e[k]), A)))];
  }
  /* a servo: it stays where it is, then it is somewhere else. -1 .. 1 */
  function servo(t, seed, rate, quick) { const x = t * rate + hash(seed, 3) * 9, i = Math.floor(x), f = clamp((x - i) / (quick * rate), 0, 1), v = n => hash(n - (hash(n, seed + 5) > 0.55 ? 1 : 0), seed) * 2 - 1; return lerp(v(i), v(i + 1), f * f * (3 - 2 * f)); }
  /* one short pulse now and then: 0, then up and down within `len` seconds */
  function tick(t, seed, every, len) { const x = t / every + hash(seed, 1), i = Math.floor(x), f = (x - i) * every - hash(i, seed) * every * 0.5; return f > 0 && f < len ? Math.sin(f / len * Math.PI) : 0; }
  /* things that hang: each is a joint whose +z points down at rest. They swing by themselves when the figure moves */
  const P3 = [0, 0, 0];
  function dangle(m, list, t) {
    const S = m._hang || (m._hang = { t, l: list.map(([j, len]) => { m.look(j, [0, 0, 0], { room: true, most: 175, rate: 40 }); return { j, len, p: null, v: [0, 0, 0] }; }) }), dt = Math.min(0.05, Math.max(0, t - S.t)); S.t = t;
    for (const s of S.l) {
      m.where(s.j, null, P3); const p = s.p || (s.p = [P3[0], P3[1] - s.len, P3[2]]), v = s.v; if (!dt || Math.hypot(p[0] - P3[0], p[1] - P3[1], p[2] - P3[2]) > s.len + 0.6) { p[0] = P3[0]; p[1] = P3[1] - s.len; p[2] = P3[2]; v[0] = v[1] = v[2] = 0; }
      else {
        const ox = p[0], oy = p[1], oz = p[2], q = Math.exp(-dt * 2.2); p[0] += v[0] * q * dt; p[1] += (v[1] * q - 9.8 * dt) * dt; p[2] += v[2] * q * dt; const dx = p[0] - P3[0], dy = p[1] - P3[1], dz = p[2] - P3[2], l = s.len / (Math.hypot(dx, dy, dz) || 1); p[0] = P3[0] + dx * l; p[1] = P3[1] + dy * l; p[2] = P3[2] + dz * l; v[0] = (p[0] - ox) / dt; v[1] = (p[1] - oy) / dt; v[2] = (p[2] - oz) / dt;
      }
      const e = m.eyes[s.j].p; e[0] = p[0]; e[1] = p[1]; e[2] = p[2];
    }
  }

  /* ============================================================== THE BRACE
     The knee exoskeleton from his own drawing (thigh cuff, knee housing with its spring and hard stop, shank cuff, battery, pressure
     insole), which has gone on growing: the same knee at every joint, cuffs for ribs, insoles for palms. Where the head of the person
     in it would be there is a ring lamp. Its left leg came out 9 cm short. */
  const THIGH = 0.52, SHIN = { R: 0.53, L: 0.44 }, UPPER = 0.42, FORE = 0.44, ANKLE = 0.07, side = s => (s === 'L' ? 1 : -1);
  const BRIG = {
    hips: [null, 0, 1.16, 0], spine: ['hips', 0, 0.1, -0.07], chest: ['spine', 0, 0.26, 0], neck: ['chest', 0, 0.36, 0], neck2: ['neck', 0, 0.1, 0.03], head: ['neck2', 0, 0.1, 0.1], lamp: ['head', 0, 0, 0]
  };
  for (const s of ['L', 'R']) {
    const x = side(s);
    Object.assign(BRIG, { ['ribA' + s]: ['chest', x * 0.025, 0.2, -0.075], ['ribB' + s]: ['chest', x * 0.025, -0.02, -0.075], ['arm' + s]: ['chest', x * 0.27, 0.29, -0.01], ['fore' + s]: ['arm' + s, 0, -UPPER, 0], ['hand' + s]: ['fore' + s, 0, -FORE, 0] });
    for (const i of [1, 2, 3]) { BRIG['f' + i + s] = ['hand' + s, 0, -0.125, (i - 2) * 0.036]; BRIG['g' + i + s] = ['f' + i + s, 0, -0.115, 0]; } BRIG['th' + s] = ['hand' + s, 0, -0.05, 0.045];
    Object.assign(BRIG, { ['leg' + s]: ['hips', x * 0.135, -0.04, 0], ['shin' + s]: ['leg' + s, 0, -THIGH, 0], ['foot' + s]: ['shin' + s, 0, -SHIN[s], 0] });
  }
  /* straps that hang open: [joint, parent, place, length] */
  const STRAPS = [['s1', 'ribAL', [0.045, -0.065, 0.285], 0.26], ['s2', 'ribAR', [-0.05, -0.065, 0.28], 0.17], ['s3', 'ribBL', [0.05, -0.06, 0.25], 0.15], ['s4', 'ribBR', [-0.05, -0.06, 0.25], 0.3], ['s5', 'legR', [0.05, -0.2, 0.07], 0.2], ['s6', 'legL', [-0.05, -0.24, 0.07], 0.24], ['s7', 'hips', [0.12, 0.03, 0.12], 0.3], ['s8', 'foreL', [-0.02, -0.2, 0.055], 0.16]];
  for (const [k, p, at] of STRAPS) BRIG[k] = [p, at[0], at[1], at[2], 90, 0, 0];

  G.tex('brace-shell', 64, 64, (t, ink) => {                                                       // printed in layers, 1 cm a pixel, worn at the edges
    const r = V6.rng(21); for (let y = 0; y < 64; y += 2) t.hl(0, y, 64, ink(null, 0.9)); for (let i = 0; i < 70; i++) t.p(r() * 64, r() * 64, ink(null, r() > 0.4 ? 0.68 : 1.12)); for (let i = 0; i < 9; i++) { const x = r() * 60, y = r() * 60; t.line(x, y, x + 3 + r() * 5, y + r() * 3 - 1, ink(null, 0.6)); }
    for (let i = 0; i < 6; i++) { const x = Math.floor(r() * 60), y = Math.floor(r() * 60); t.r(x, y, 2, 1, ink('rust', 0.8)); }
  });
  G.tex('brace-cuff', 64, 32, (t, ink) => {                                                        // one cuff rolled out: a lip above and below, long windows, slots for the straps, screws
    const r = V6.rng(8); for (let y = 0; y < 32; y += 2) t.hl(0, y, 64, ink(null, 0.88)); for (const y of [1, 30]) { t.hl(0, y, 64, ink(null, 1.3)); } for (const y of [2, 29]) t.hl(0, y, 64, ink(null, 0.55));
    for (const x of [13, 22, 38, 47]) { t.r(x, 9, 4, 14, G.hole); t.hl(x + 1, 8, 2, G.hole); t.hl(x + 1, 23, 2, G.hole); t.vl(x + 4, 9, 14, ink(null, 1.35)); t.vl(x - 1, 9, 14, ink(null, 0.5)); }
    for (const x of [3, 58]) for (const y of [6, 22]) { t.r(x, y, 3, 5, ink('ink', 1)); t.vl(x + 3, y, 5, ink(null, 1.3)); } for (const [x, y] of [[32, 5], [32, 26], [9, 15], [54, 15]]) { t.r(x - 1, y - 1, 3, 3, ink('steel', 0.7)); t.p(x, y, ink('ink', 1)); }
    for (let i = 0; i < 26; i++) t.p(r() * 64, r() * 32, ink(null, 0.6)); t.line(27, 17, 35, 20, ink(null, 0.55)); t.line(28, 19, 34, 21, ink(null, 1.3)); t.r(31, 27, 2, 2, ink('rust', 0.8));
  });
  G.tex('brace-rib', 32, 16, (t, ink) => { for (let y = 0; y < 16; y += 2) t.hl(0, y, 32, ink(null, 0.9)); t.hl(0, 0, 32, ink(null, 1.25)); t.hl(0, 15, 32, ink(null, 0.55)); t.r(10, 6, 12, 4, ink('ink', 1)); t.hl(10, 10, 12, ink(null, 1.3)); t.p(4, 8, ink('ink', 1)); t.p(27, 8, ink('ink', 1)); });
  G.tex('brace-web', 8, 8, (t, ink) => { for (let y = 0; y < 8; y += 2) for (let x = (y / 2) % 2; x < 8; x += 2) t.p(x, y, ink(null, 0.7)); t.vl(0, 0, 8, ink(null, 1.3)); t.vl(7, 0, 8, ink(null, 1.3)); });
  G.tex('brace-spring', 16, 16, (t, ink) => { t.r(0, 0, 16, 16, ink('ink', 1)); for (let x = -16; x < 16; x += 4) for (const o of [0, 1]) t.line(x + o, 15, x + 5 + o, 0, ink('steel', o ? 1.1 : 1.7)); });
  G.tex('brace-cap', 16, 16, (t, ink) => { t.ell(8, 8, 7, 7, ink(null, 1.5)); t.ell(8, 8, 5, 5, ink(null, 0.9)); t.ell(8, 8, 3, 3, ink('research', 1.5)); t.ell(8, 8, 2, 2, ink('ink', 1)); for (const [x, y] of [[8, 2], [13, 8], [8, 13], [2, 8]]) t.p(x, y, ink('ink', 1)); });
  G.tex('brace-sole', 16, 32, (t, ink) => { for (let y = 2; y < 31; y += 4) for (let x = 2; x < 15; x += 4) t.r(x, y, 2, 2, ink('brass', 0.9)); });
  G.tex('brace-pad', 32, 32, (t, ink) => { for (let i = -32; i < 64; i += 8) { t.line(i, 0, i + 32, 32, ink(null, 0.55)); t.line(i + 32, 0, i, 32, ink(null, 0.55)); } t.ell(16, 13, 8, 9, ink(null, 0.62)); t.ell(15, 25, 5, 4, ink(null, 0.5)); });
  G.tex('brace-batt', 16, 16, (t, ink) => { t.r(2, 2, 12, 5, ink('bone', 0.8)); t.hl(3, 4, 8, ink('ink', 1)); t.r(2, 10, 5, 3, ink('groton', 1.2)); t.p(12, 12, ink('research', 1.4, { glow: 0.55 })); });
  G.tex('brace-goose', 8, 16, (t, ink) => { for (let y = 0; y < 16; y += 4) { t.r(0, y, 8, 2, ink('steel', 0.9)); t.hl(0, y + 2, 8, ink('ink', 1)); } });
  G.tex('brace-pack', 32, 32, (t, ink) => { t.r(2, 2, 28, 7, ink(null, 1.25)); t.r(4, 4, 11, 3, ink('bone', 0.7)); for (let y = 14; y < 27; y += 3) t.hl(5, y, 22, ink('ink', 1)); t.r(24, 4, 3, 2, ink('flame', 1, { glow: 0.62 })); for (const [x, y] of [[1, 1], [30, 1], [1, 30], [30, 30]]) t.p(x, y, ink('ink', 1)); });
  G.tex('brace-glass', 32, 32, (t, ink) => { t.r(0, 0, 32, 32, G.hole); const c = ink('steel', 1.4, { glow: 0.4 }), d = ink('steel', 1, { glow: 0.2 }); for (const [x0, y0, x1, y1] of [[19, 13, 27, 6], [19, 13, 30, 17], [19, 13, 16, 3], [19, 13, 10, 24], [23, 9, 21, 3], [25, 15, 28, 23], [15, 18, 4, 16]]) t.line(x0, y0, x1, y1, d); t.r(6, 8, 2, 5, c); t.r(8, 6, 2, 2, c); t.p(24, 25, c); t.p(23, 26, d); t.p(19, 13, c); });

  /** a cuff: a tapering shell round y that stands open at the back. from, to: degrees round it, 0 is the front */
  function cuff(top, foot, h, o) {
    o = o || {}; const t = 0.01, f = o.from === undefined ? -130 : o.from, e = o.to === undefined ? 130 : o.to, m = G.lathe([[foot - t, -h / 2], [foot, -h / 2], [top, h / 2], [top - t, h / 2], [foot - t, -h / 2]].slice(1), o.seg || 6, { from: f, to: e, smooth: 44 });
    for (const a of [f, e]) { const s = Math.sin(a * RAD), c = Math.cos(a * RAD), A = [s * (foot - t), -h / 2, c * (foot - t)], B = [s * foot, -h / 2, c * foot], C = [s * top, h / 2, c * top], D = [s * (top - t), h / 2, c * (top - t)]; m.add(a === f ? G.quad(B, A, D, C) : G.quad(A, B, C, D)); }
    return m.scale(1, 1, 1.12).paint('bone', o.shade || 0.62).tint((x, y, z, nx, ny, nz) => (nx * x + nz * z < -0.02 ? 0.28 : 1)).tex(o.plain ? 'brace-shell' : 'brace-cuff', o.plain ? { px: 100, at: [o.seed || 0, (o.seed || 0) * 7] } : { map: 'fit', n: [1, 3], at: [0, 0] });
  }
  /** a drum lying across, x its axis, closed on the outside only: a motor with its cap */
  function motor(r, h, x, cap) { const m = G.lathe(cap === false ? [[r, -h / 2], [r, h / 2], [0, h / 2]] : [[r, -h / 2], [r, h / 2 - 0.008], [r * 0.84, h / 2], [0, h / 2]], cap === false ? 7 : 8, { smooth: 30 }).turn(0, 0, -90).paint('dark', 1.6, { gloss: 0.5 }); if (cap !== false) m.tex('brace-cap', { map: 'x', px: 8 / r, at: [8, 8], only: (X, Y, Z, nx) => nx > 0.7 }); return x < 0 ? m.mirror('x') : m; }
  /** the knee from the drawing: a round housing that narrows to the front, the motor on it, the spring in its window, the hard stop */
  function knee(x, k) {
    const out = []; for (let a = 48; a <= 312; a += 44) out.push([Math.cos(a * RAD) * 0.08, Math.sin(a * RAD) * 0.08]); out.push([0.1, -0.046], [0.182, -0.04], [0.182, 0.04], [0.1, 0.046]);
    const h = G.extrude(out, 0.046).turn(0, 90, 0).mirror('z').paint('steel', 0.72, { gloss: 0.25 }).tex('brace-shell', { px: 100 });                      // its nose points forward, to +z
    h.add(G.quad([0, -0.028, 0.17], [0, -0.028, 0.076], [0, 0.028, 0.076], [0, 0.028, 0.17]).move(0.0245, 0, 0).paint('steel', 1).tex('brace-spring', { map: 'fit' }), motor(0.058, 0.055, 1).move(0.05, 0, 0), strut([0, 0, 0.18], [0, 0, 0.212], 0.013, 0.017, 'rust', 1.2));
    if (k) h.scale(k); return x < 0 ? h.mirror('x') : h;
  }
  /** a square bar from a to b, a and b half its width; no ends unless asked */
  function strut(a, b, w, d, ramp, shade, ends) { const m = G.tube([a, b], 1, 4, { open: !ends, flat: true }), T = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), U0 = Math.abs(T[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1], q = U0[0] * T[0] + U0[1] * T[1] + U0[2] * T[2], U = unit([U0[0] - T[0] * q, U0[1] - T[1] * q, U0[2] - T[2] * q]), S = [T[1] * U[2] - T[2] * U[1], T[2] * U[0] - T[0] * U[2], T[0] * U[1] - T[1] * U[0]];
    m.warp((x, y, z) => { const e = [x - a[0], y - a[1], z - a[2]], l = e[0] * T[0] + e[1] * T[1] + e[2] * T[2], u = e[0] * U[0] + e[1] * U[1] + e[2] * U[2], s = e[0] * S[0] + e[1] * S[1] + e[2] * S[2], c = Math.hypot(u, s) < 0.5; const uu = c ? 0 : Math.sign(Math.round(u * 3) + Math.round(s * 3) || 1) * d, ss = c ? 0 : Math.sign(Math.round(s * 3) - Math.round(u * 3) || 1) * w; return [0, 1, 2].map(k => a[k] + T[k] * l + U[k] * uu + S[k] * ss); }, 0); return m.paint(ramp || 'steel', shade || 0.8, { gloss: 0.3 }); }
  function rib(x, w, d, drop, h0, h1, gap) {                                                       // a half hoop from the spine round to the front, and the point it ends in
    const p = []; for (let i = 0; i <= 5; i++) { const a = i / 5 * (180 - gap), s = Math.sin(a * RAD), c = Math.cos(a * RAD); p.push([x * s * w, -drop * Math.sin(i / 5 * Math.PI * 0.62), d * 0.5 * (1 - c)]); }
    return band(p, t => lerp(h0, h1, Math.pow(t, 1.3)) * (t > 0.99 ? 0.4 : 1), 0.012, null, [1, 1, 0, 1]).paint('bone', 0.78).tint((X, Y, Z, nx, ny, nz) => { const c = (Z - d * 0.5) / d * 2; return nx * X * 4 + nz * c < 0 ? 0.26 : lerp(0.72, 1.05, clamp(Z / d, 0, 1)); }).tex('brace-rib', { map: 'fit' });
  }

  function buildBrace() {
    const R = G.rig(BRIG), tube = (p, r, n, o) => G.tube(p, r, n, Object.assign({ open: true }, o));
    /* pelvis: a bent tube behind, a drum on each side, a belt that nobody closed */
    R.on('hips', tube([[0.2, 0, 0.01], [0.17, 0.05, -0.12], [0, 0.07, -0.155], [-0.17, 0.05, -0.12], [-0.2, 0, 0.01]], 0.02, 5).paint('steel', 0.75, { gloss: 0.3 }), G.box(0.17, 0.12, 0.05).move(0, 0.05, -0.15).paint('dark', 1.6));
    for (const x of [1, -1]) R.on('hips', band([[x * 0.06, 0.05, -0.135], [x * 0.175, 0.04, -0.06], [x * 0.18, 0.033, 0.03], [x * 0.115, 0.025, 0.125]], 0.06, 0.012).paint('dark', 1.6).tex('brace-web', { px: 90 }));
    /* spine: a stack of printed blocks */
    const spine = (n, y0, h, z) => { const m = G.mesh(); for (let i = 0; i < n; i++) { const y = y0 + i * h, k = h * (i % 2 ? 0.26 : 0.43); m.add(strut([0, y - k, z], [0, y + k, z], i % 2 ? 0.026 : 0.046, i % 2 ? 0.024 : 0.034, i % 2 ? 'dark' : 'bone', i % 2 ? 1.6 : 0.55)); } return m; };
    R.on('spine', spine(5, -0.02, 0.055, -0.02)); R.on('chest', spine(3, 0, 0.055, -0.075));
    /* the pad where a back belongs, the box behind it */
    R.on('chest', G.loft([{ at: [0, -0.09, -0.02], w: 0.17, d: 0.035, round: 0.3 }, { at: [0, 0.08, -0.028], w: 0.26, d: 0.045, round: 0.3 }, { at: [0, 0.27, -0.035], w: 0.21, d: 0.03, round: 0.3 }], 8).paint('tape', 0.42).tex('brace-pad', { map: 'z', px: 100, at: [16, 26], only: (x, y, z, nx, ny, nz) => nz > 0.3 }));
    R.on('chest', G.box(0.24, 0.27, 0.085, 0.02).move(0, 0.12, -0.135).paint('dark', 1.7, { gloss: 0.15 }).tex('brace-pack', { map: 'z', px: 118, at: [16, 30], only: (x, y, z, nx, ny, nz) => nz < -0.7 }));
    for (const s of ['L', 'R']) {
      const x = side(s), out = x > 0 ? [-40, 200] : [-200, 40];
      /* ribs: cuffs that went on growing round */
      R.on('ribA' + s, rib(x, 0.205, 0.31, 0.075, 0.084, 0.05, 14), rib(x, 0.222, 0.325, 0.085, 0.078, 0.045, 17).move(0, -0.1, 0)); R.on('ribB' + s, rib(x, 0.2, 0.29, 0.08, 0.072, 0.04, 22).move(0, 0.018, 0), rib(x, 0.165, 0.235, 0.06, 0.06, 0.035, 30).move(0, -0.078, 0));
      /* collar bone, shoulder drum, arm */
      R.on('chest', tube([[x * 0.03, 0.27, -0.08], [x * 0.12, 0.318, -0.05], [x * 0.23, 0.3, -0.01]], 0.019, 5).paint('steel', 0.8, { gloss: 0.3 }));
      R.on('arm' + s, motor(0.07, 0.07, x).move(x * 0.012, 0, 0), strut([0, -0.05, 0], [0, -UPPER + 0.04, 0], 0.011, 0.018), cuff(0.066, 0.054, 0.18, { from: out[0], to: out[1], seed: 3 + x, seg: 4, plain: true }).move(-x * 0.046, -0.21, 0));
      R.on('fore' + s, knee(x, 0.72).turn(14, 0, 0), strut([0, -0.03, 0], [0, -FORE + 0.02, 0], 0.01, 0.016), cuff(0.06, 0.044, 0.2, { from: out[0], to: out[1], seed: 9 + x, seg: 4, plain: true }).move(-x * 0.042, -0.2, 0));
      /* the palm is a small insole; three long fingers and a thumb of spring steel */
      const palm = []; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; palm.push([Math.sin(a) * (0.052 - 0.008 * Math.cos(a)), Math.cos(a) * 0.078]); }
      R.on('hand' + s, G.extrude(palm, 0.016).turn(0, 90, 0).move(0, -0.07, 0).paint('bone', 0.7).tex('brace-sole', { map: 'x', px: 130, at: [8, 0], only: (X, Y, Z, nx) => nx * x < -0.6 }), motor(0.024, 0.045, x, false));
      for (const i of [1, 2, 3]) { R.on('f' + i + s, tube([[0, 0, 0], [0, -0.115, 0]], 0.0095, 4).paint('steel', 0.95, { gloss: 0.4 })); R.on('g' + i + s, tube([[0, 0, 0], [-x * 0.003, -0.06, 0], [-x * 0.03, -0.125, 0]], t => lerp(0.0095, 0.003, t), 4).paint('steel', 1, { gloss: 0.4 })); }
      R.on('th' + s, tube([[0, 0, 0], [0, -0.045, 0.034], [-x * 0.014, -0.1, 0.05]], t => lerp(0.0095, 0.003, t), 4).paint('steel', 0.95, { gloss: 0.4 }));
      /* legs */
      const w = x * 0.088, S = SHIN[s];
      R.on('leg' + s, motor(0.082, 0.085, x).move(x * 0.105, 0, 0), strut([w, -0.06, 0], [w, -THIGH + 0.05, 0], 0.013, 0.022), cuff(0.106, 0.085, 0.24, { seed: 1 + x }).move(0, -0.225, 0), tube([[-w * 0.95, -0.32, -0.03], [-w * 0.7, -THIGH, 0]], 0.009, 4).paint('steel', 0.7));
      R.on('shin' + s, knee(x, 1.06).move(w, 0, 0), tube([[-0.08, 0, 0], [0.08, 0, 0]], 0.018, 5).paint('steel', 0.7), strut([w, -0.06, 0], [w * 0.86, -S + 0.02, 0], 0.012, 0.02), cuff(0.082, 0.058, s === 'L' ? 0.17 : 0.22, { seed: 5 + x }).move(0, s === 'L' ? -0.18 : -0.21, 0));
      const sole = []; for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); sole.push([sn * (0.053 + 0.013 * c) + 0.006 * x * c * c, c * 0.16]); }                    // seen from above, toes up
      R.on('foot' + s, G.extrude(sole, 0.022).turn(90, 0, 0).mirror('y').move(0, -ANKLE + 0.012, 0.055).paint('dark', 1.9).tex('brace-sole', { map: 'y', px: 110, at: [8, 0], only: (X, Y, Z, nx, ny) => ny > 0.6 }), motor(0.028, 0.04, x, false).move(w * 0.86, 0, 0), strut([w * 0.86, 0, 0], [w * 0.62, -ANKLE + 0.02, -0.01], 0.011, 0.026), band([[-0.058, -ANKLE + 0.02, 0.1], [-0.036, -ANKLE + 0.066, 0.095], [0.036, -ANKLE + 0.066, 0.095], [0.064, -ANKLE + 0.02, 0.1]], 0.04, 0.008, [0, 0, 1]).paint('dark', 1.5).tex('brace-web', { px: 90 }));
      /* a cable from the box on its back over the shoulder to the elbow */
      const A = R.rest('arm' + s), B = R.rest('fore' + s); R.bend(tube([[A[0] - x * 0.17, A[1] - 0.06, -0.2], [A[0] - x * 0.08, A[1] + 0.12, -0.17], [A[0] + x * 0.05, A[1] + 0.06, -0.09], [A[0] + x * 0.045, A[1] - 0.2, -0.085], [B[0] + x * 0.01, B[1] + 0.02, -0.045]], 0.009, 3).paint(x > 0 ? 'groton' : 'dark', x > 0 ? 1.1 : 1.6), 'chest', 'arm' + s, (X, Y) => (Math.abs(X) > 0.25 ? 1 : Math.abs(X) > 0.2 ? 0.5 : 0));
    }
    /* the short leg was mended once, with tape. The battery sits on the other one */
    R.on('shinL', G.cyl(0.028, 0.075, 6, { open: true }).move(0.078, -0.33, 0).paint('tape', 0.9));
    R.on('legR', G.box(0.05, 0.14, 0.09).move(-0.128, -0.23, -0.04).paint('dark', 1.6).tex('brace-batt', { map: 'x', px: 150, at: [8, -26], only: (x, y, z, nx) => nx < -0.7 }), tube([[-0.13, -0.29, -0.03], [-0.15, -0.4, -0.05], [-0.13, -0.5, -0.03]], 0.008, 3).paint('groton', 1.2));
    /* the halo: four rods and a ring with screws, for a head that isn't there */
    const H = 0.63, hoop = []; for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2; hoop.push([Math.sin(a) * 0.172, H - Math.cos(a) * 0.012, Math.cos(a) * 0.15 - 0.03]); } R.on('chest', G.tube(hoop, 0.012, 3, { closed: true }).paint('steel', 0.95, { gloss: 0.5 }));
    for (const x of [1, -1]) for (const z of [1, -1]) { const a = z > 0 ? 60 : 120, X = Math.sin(a * RAD) * 0.172 * x, Z = Math.cos(a * RAD) * 0.15 - 0.03; R.on('chest', tube([[x * (z > 0 ? 0.14 : 0.11), 0.3, z > 0 ? 0.0 : -0.09], [X * 1.02, 0.42, Z], [X, H, Z]], 0.0085, 3).paint('steel', 0.75), strut([X * 1.16, H + 0.004, Z * 1.16], [X * 0.62, H - 0.004, Z * 0.62], 0.0065, 0.0065, 'steel', 1.2)); }
    /* neck: a gooseneck, a yoke, and the lamp */
    R.on('neck', tube([[0, -0.08, -0.03], [0, 0.05, -0.012], [0, 0.115, 0.02]], 0.019, 6).paint('dark', 1.8).tex('brace-goose', { map: 'fit', n: [1, 1] })); R.on('neck2', tube([[0, -0.01, -0.01], [0, 0.05, 0.02], [0, 0.1, 0.05]], 0.018, 6).paint('dark', 1.8).tex('brace-goose', { map: 'fit' }));
    /* the lamp off a building site: a dented tin shade, a bulb with a hole in it, one hot wire that is still on, and what is left of the cage round it */
    const L = (prof, o) => G.lathe(prof, 13, o || { smooth: 24 }).turn(90, 0, 0), dent = (x, y, z) => { const a = Math.atan2(y, x), r = Math.hypot(x, y), k = clamp((r - 0.05) / 0.1, 0, 1), d = k * (0.16 * Math.exp(-Math.pow((a - 0.9) / 0.42, 2)) + 0.1 * Math.exp(-Math.pow((a + 2.3) / 0.3, 2))); return [x * (1 - d), y * (1 - d * 1.2), z + k * 0.02 * Math.sin(a * 2 + 1) - d * 0.09]; };
    R.on('head', L([[0, -0.115], [0.034, -0.112], [0.042, -0.075], [0.062, -0.052], [0.142, 0.024], [0.15, 0.036]]).warp(dent).paint('rust', 0.8, { gloss: 0.3 }).tex('brace-shell', { px: 70 }), L([[0.15, 0.036], [0.141, 0.036], [0.114, 0.012], [0.088, -0.014], [0.062, -0.038], [0.036, -0.042], [0, -0.044]]).warp(dent).paint('brass', 0.12, { edge: false }).glow((x, y) => 0.88 * Math.pow(clamp(1 - Math.hypot(x + 0.006, y - 0.014) / 0.155, 0, 1), 1.25)));
    R.on('head', G.cyl(0.021, 0.03, 7).turn(90, 0, 0).move(0, 0.006, -0.032).paint('brass', 0.7), G.ball(0.06, 9, 6).scale(1, 1, 1.12).move(0, 0.008, 0.026).paint('ice', 1, { edge: false }).tex('brace-glass', { map: 'z', px: 270, at: [16, 18] }));
    R.on('head', tube([[-0.017, -0.012, -0.012], [-0.021, 0.012, 0.018], [-0.026, 0.03, 0.022], [-0.012, 0.011, 0.028], [-0.004, 0.035, 0.026], [0.005, 0.012, 0.03], [0.014, 0.031, 0.024], [0.02, 0.006, 0.014], [0.017, -0.012, -0.012]], 0.0052, 4).paint('flame', 1.2, { edge: false }).glow(1));
    { const w = (p, r) => R.on('head', tube(p, r || 0.0068, 4).paint('steel', 0.95, { gloss: 0.4 })); w([[-0.146, 0.012, 0.035], [-0.112, 0.022, 0.098], [-0.02, 0.05, 0.128], [0.078, 0.02, 0.112], [0.145, 0.0, 0.035]]); w([[-0.05, 0.13, 0.03], [-0.046, 0.075, 0.098], [-0.03, -0.012, 0.126], [-0.056, -0.09, 0.09], [-0.058, -0.138, 0.032]]); w([[0.075, -0.125, 0.034], [0.058, -0.082, 0.092], [0.042, -0.012, 0.128], [0.05, 0.034, 0.16]]);      // this one has come loose, and points at you
      w([[0.072, 0.118, 0.028], [0.09, 0.098, 0.076], [0.12, 0.084, 0.088]]); w([[-0.1, 0.075, 0.07], [-0.12, 0.0, 0.082], [-0.09, -0.07, 0.076], [-0.005, -0.106, 0.084], [0.07, -0.078, 0.082]], 0.0055); }
    R.on('neck2', tube([[0.156, 0.1, 0.1], [0.13, -0.01, 0.05], [0, -0.05, 0.01], [-0.13, -0.01, 0.05], [-0.156, 0.1, 0.1]], 0.0095, 4).paint('steel', 0.8, { gloss: 0.3 }));
    R.bend(tube([[0.03, 2.08, -0.03], [0.1, 1.98, -0.14], [0.05, 1.74, -0.19]], 0.008, 3).paint('dark', 1.6), 'chest', 'head', (x, y) => clamp((y - 1.86) / 0.2, 0, 1));
    /* straps, each on a joint of its own: webbing and a buckle */
    for (const [k, , , l] of STRAPS) R.on(k, band([[0, 0, 0], [0, 0.006, l * 0.5], [0, 0, l]], 0.034, 0.006, [1, 0, 0], [0, 1, 0, 1]).paint('dark', 0.85).tex('brace-web', { px: 90 }), strut([0, 0, l * 0.8], [0, 0, l * 0.95], 0.022, 0.008, 'steel', 0.9).paint('steel', 1.1, { gloss: 0.6 }));
    const m = R.model(); m.warm = 0; return m;
  }

  /* ---- its poses. Feet and hands are put where they belong, and the two bones above follow */
  function stance(o) {                                                                             // hips: [rx, ry, rz, x, y, z]; L, R: [x, z, heel up, toes down (degrees), turned out]; aL, aR: the wrist [x, y, z] from the figure's own middle; up: the elbows bend the wrong way, like the knees they are; elbow: which way they point (of the left one)
    const h = o.hips, P = { hips: h }, sp = o.spine || [0, 0, 0], ch = o.chest || [0, 0, 0];
    for (const s of ['L', 'R']) {
      const f = o[s]; if (!f) continue; const x = side(s), hip = turned([x * 0.135, -0.04, 0], h), v = unturned([f[0] - h[3] - hip[0], ANKLE + f[2] - (1.16 + h[4]) - hip[1], f[1] - h[5] - hip[2]], h), b = bones(THIGH, SHIN[s], v, 1); P['leg' + s] = [b[0], 0, b[1]]; P['shin' + s] = [b[2], 0, 0]; P['foot' + s] = [(f[3] || 0) - b[0] - b[2] - h[0], f[4] || 0, -b[1] - h[2]];
    }
    for (const s of ['L', 'R']) {
      const a = o['a' + s]; if (!a) continue; const x = side(s); let p = turned([x * 0.27, 0.29, -0.01], ch); p = turned([p[0], p[1] + 0.26, p[2]], sp); p = turned([p[0], p[1] + 0.1, p[2] - 0.07], h); let v = [a[0] - p[0] - h[3], a[1] - p[1] - 1.16 - h[4], a[2] - p[2] - h[5]]; v = unturned(unturned(unturned(v, h), sp), ch); if (o.elbow) { const q = byPole(UPPER, FORE, v, unturned(unturned(unturned([o.elbow[0] * x, o.elbow[1], o.elbow[2]], h), sp), ch)); P['arm' + s] = q[0]; P['fore' + s] = q[1]; continue; } const b = bones(UPPER, FORE, v, o.up ? 1 : -1); P['arm' + s] = [b[0], 0, b[1]]; P['fore' + s] = [b[2], 0, 0];
    }
    P.spine = sp; P.chest = ch; for (const k in o) if (!/^(hips|spine|chest|L|R|aL|aR|up|elbow)$/.test(k)) P[k] = o[k]; return P;
  }
  const fingers = (s, a, b, th, spread) => { const P = {}, x = side(s); for (const i of [1, 2, 3]) { P['f' + i + s] = [(i - 2) * -(spread === undefined ? 7 : spread), 0, -x * (a + (i - 2) * 4)]; P['g' + i + s] = [0, 0, -x * (b - (i - 2) * 5)]; } P['th' + s] = [-(th || 0), 0, -x * 14]; return P; };
  const ribs = (a, b) => ({ ribAL: [0, a, 0], ribAR: [0, -a, 0], ribBL: [0, b, 0], ribBR: [0, -b, 0] });
  const BP = {
    /* off its stand: it leans on the short leg, and the lamp hangs to one side */
    stand: Object.assign(stance({ hips: [3, 0, -10, 0.03, -0.075, 0], spine: [6, 0, 9], chest: [12, 5, 8], neck: [14, 0, 6], neck2: [-4, 0, 4], head: [-8, -5, 16], L: [0.19, 0.04, 0.02, 16, 12], R: [-0.17, -0.02, 0, 0, -8], aL: [0.44, 1.0, 0.1], aR: [-0.42, 0.92, 0.08], handL: [-8, 12, 6], handR: [-14, -10, -4], lamp: [0, 0, 0, 0, 0, 0] }), fingers('L', 10, 22, 14, 10), fingers('R', 3, 12, 22, 13), ribs(4, 7)),
    /* hung on its stand, switched off: only the ring still glows a little */
    lab: Object.assign(stance({ hips: [6, 0, 0, 0, 0.11, 0], spine: [12, 0, -3], chest: [24, 0, -4], neck: [34, 0, -5], neck2: [22, 0, 0], head: [16, 6, -12], aL: [0.3, 0.86, 0.3], aR: [-0.29, 0.86, 0.27], handL: [-6, 0, 0], handR: [4, 0, 0], legL: [2, 0, 2], shinL: [6, 0, 0], footL: [34, 6, 0], legR: [-4, 0, -2], shinR: [12, 0, 0], footR: [30, -4, 0], lamp: [0, 0, 0, -0.62, 0, 0] }), fingers('L', 14, 26, 10, 3), fingers('R', 12, 22, 10, 3), ribs(-5, -8)),
    /* out on the path: it has stopped because it was seen */
    path: Object.assign(stance({ hips: [2, -6, -8, 0.02, -0.07, 0.02], spine: [2, 4, 7], chest: [4, 6, 6], neck: [6, 0, 6], neck2: [0, 0, 8], head: [2, -4, 22], L: [0.2, 0.2, 0.05, 30, 10], R: [-0.17, -0.14, 0, 0, -10], aL: [0.52, 0.98, 0.16], aR: [-0.47, 0.96, -0.02], handL: [-14, 20, 12], handR: [4, -16, -8] }), fingers('L', -4, 26, 26, 16), fingers('R', -2, 24, 26, 15), ribs(9, 12)),
    /* against the door, 0.55 m in front of it: the lamp on the wood like an ear, one hand high, one on the handle */
    door: Object.assign(stance({ hips: [18, 0, -7, 0.03, -0.16, -0.14], spine: [16, 6, 6], chest: [20, 8, 8], neck: [10, 0, 6], neck2: [-14, 0, 6], head: [-42, 34, 24], L: [0.24, -0.02, 0.05, 28, 14], R: [-0.2, -0.3, 0, 0, -12], aL: [0.36, 1.74, 0.45], aR: [-0.3, 1.18, 0.42], handL: [0, 90, 34], handR: [0, -84, -52] }), fingers('L', -6, 10, 34, 15), fingers('R', 22, 44, 30, 6), ribs(16, 20)),
    /* right behind the crack, bent down to it, its face in yours. One hand is on the frame already, the other on the door. It only looks */
    face: Object.assign(stance({ hips: [16, 0, -4, 0.03, -0.24, -0.16], spine: [12, 0, 4], chest: [16, 0, 5], neck: [20, 0, 6], neck2: [16, 0, 6], head: [-74, 4, 22], L: [0.23, 0.04, 0.05, 28, 14], R: [-0.2, -0.32, 0, 0, -12], elbow: [1, 0.2, -0.6], aL: [0.235, 1.66, 0.30], aR: [-0.34, 1.30, 0.36], handL: [-14, 70, 26], handR: [0, -88, -24] }), fingers('L', 24, 46, 30, 14), fingers('R', 6, 34, 30, 14), ribs(14, 18)),
    /* past the edge of something: only the lamp and one hand */
    peek: Object.assign(stance({ hips: [6, 0, -12, 0.1, -0.12, 0], spine: [8, 0, -20], chest: [10, 10, -24], neck: [8, 0, -10], neck2: [0, 0, -8], head: [4, -14, 6], L: [0.28, 0.02, 0, 0, 12], R: [-0.12, -0.04, 0.06, 30, -8], aL: [0.66, 1.42, 0.24], aR: [-0.1, 0.92, 0.18], handL: [0, 84, 16], handR: [-10, 0, 0] }), fingers('L', 8, 50, 22, 15), fingers('R', 8, 18, 14), ribs(8, 10)),
    /* the light on it: it folds up behind its hands */
    recoil: Object.assign(stance({ hips: [-8, 26, -6, 0.03, -0.24, -0.14], spine: [10, 16, 10], chest: [24, 20, 12], neck: [26, 12, 10], neck2: [18, 10, 4], head: [14, 24, 18], L: [0.22, 0.2, 0, 0, 20], R: [-0.2, -0.32, 0.07, 34, 0], aL: [0.2, 1.62, 0.52], aR: [-0.16, 1.5, 0.5], handL: [-10, 70, 26], handR: [-14, -74, -22], lamp: [0, 0, 0, -0.35, 0, 0] }), fingers('L', -10, 14, 30, 15), fingers('R', -8, 16, 30, 15), ribs(-6, -9)),
    /* open: this is how it takes somebody */
    lunge: Object.assign(stance({ hips: [16, 0, -4, 0, -0.1, 0], spine: [8, 0, 2], chest: [4, 0, 3], neck: [6, 0, 4], neck2: [10, 0, 4], head: [-26, 0, 16], L: [0.22, 0.26, 0, 0, 10], R: [-0.2, -0.36, 0.1, 42, -6], aL: [0.62, 1.96, 0.5], aR: [-0.64, 1.86, 0.5], handL: [0, 60, 4], handR: [0, -60, -4] }), fingers('L', 4, 46, 26, 20), fingers('R', 4, 46, 26, 20), ribs(52, 58)),
    /* and shut again, with the hands at the sides of the face it has found */
    shut: Object.assign(stance({ hips: [18, 0, -4, 0, -0.1, 0], spine: [12, 0, 2], chest: [8, 0, 3], neck: [14, 0, 2], neck2: [14, 0, 2], head: [-44, 0, 10], L: [0.22, 0.26, 0, 0, 10], R: [-0.2, -0.36, 0.1, 42, -6], elbow: [1, 0.9, -0.3], aL: [0.3, 1.85, 0.53], aR: [-0.32, 1.78, 0.54], handL: [0, 200, 0], handR: [0, -200, 0] }), fingers('L', 18, 40, 24, 18), fingers('R', 18, 40, 24, 18), ribs(-6, -4))
  };
  /* the hands meet in front of the eye: the fingers come across the picture from both sides */
  BP.grip = Object.assign({}, stance({ hips: [18, 0, -4, 0, -0.1, 0], spine: [12, 0, 2], chest: [8, 0, 3], neck: [14, 0, 2], neck2: [14, 0, 2], head: [-44, 0, 10], L: [0.22, 0.26, 0, 0, 10], R: [-0.2, -0.36, 0.1, 42, -6], elbow: [1, -0.1, -0.3], aL: [0.2, 1.75, 0.69], aR: [-0.2, 1.6, 0.68], handL: [0, 0, 0], handR: [0, 0, 0] }), fingers('L', -4, 20, 34, 19), fingers('R', -4, 20, 34, 19), ribs(-6, -4), { hidden: true });
  BP.away = Object.assign({}, BP.path, { neck: [4, 26, 0], head: [0, 58, 0], hidden: true }); BP.seen = Object.assign({}, BP.path, { neck: [10, 0, 34], neck2: [4, 0, 26], head: [-10, 0, -8], hidden: true });
  /* its walk: a long, high step with the good leg, then it drags the short one after it. 0.92 m in 1.9 s */
  const STEP = { len: 1.9, far: 0.92 }, limp = (() => {
    const K = [], n = 14, sm = x => x * x * (3 - 2 * x);
    for (let i = 0; i < n; i++) {
      const u = i / n, foot = (off, on, z0, z1) => { const p = (u + off) % 1; if (p < on) return [lerp(z0, z1, p / on), 0]; const q = (p - on) / (1 - on); return [lerp(z1, z0, sm(q)), q]; };
      const r = foot(0, 0.64, 0.34, 0.34 - 0.64 * STEP.far), l = foot(0.46, 0.44, 0.12, 0.12 - 0.44 * STEP.far), onL = Math.max(0, Math.sin(((u + 0.46) % 1) / 0.44 * Math.PI)) * ((u + 0.46) % 1 < 0.44 ? 1 : 0), up = Math.sin(r[1] * Math.PI), drag = l[1] ? Math.sin(l[1] * Math.PI) : 0;
      K.push([u * STEP.len, Object.assign(stance({
        hips: [6 + onL * 6, up * -7, -5 - onL * 9, onL * 0.07 - 0.02, -0.06 - onL * 0.075, 0.02 + Math.sin(u * Math.PI * 2) * 0.03], spine: [6, up * 5, 5 + onL * 10], chest: [8, up * 7 - drag * 6, 4 + onL * 7], neck: [8, 0, 2], neck2: [0, 0, 2], head: [-8 - onL * 6, 0, 8 + onL * 14],
        L: [0.19, l[0], 0.03 + drag * 0.015, 18 + drag * 26, 14], R: [-0.17, r[0], up * 0.17, Math.sin(clamp(r[1] * 1.4, 0, 1) * Math.PI) * 34 - (r[1] > 0.7 ? 14 : 0), -8], aL: [0.46 + onL * 0.1, 0.99 + onL * 0.05, 0.08 - up * 0.1 + onL * 0.2], aR: [-0.42, 0.93, 0.08 + up * 0.18 - drag * 0.12], handL: [-8, 14, 8], handR: [-12, -12, -6]
      }), fingers('L', 4, 24, 20, 13), fingers('R', 3, 18, 22, 13), ribs(5 + onL * 7, 8 + onL * 9)), 'linear']);
    }
    return K;
  })();
  N.figure('brace', {
    name: 'The Brace', line: 'My knee exoskeleton, grown into a whole body that walks.', build: buildBrace, poses: BP, rest: 'stand', tall: 2.3, wide: 1, face: ['head', [0, 0, 0.03]],
    names: { stand: 'Off its stand', lab: 'On its stand', path: 'On the path', door: 'At the door', face: 'In the crack', peek: 'Past the edge', recoil: 'In the light', lunge: 'Open', shut: 'Shut', limp: 'Its walk' },
    clips: { limp: { len: STEP.len, loop: true, keys: limp } }, stride: STEP.far, scare: takeBrace, scareSecs: 1.1, scareStill: 0.62, scream: ['night.scream.brace', { secs: 1.1 }],
    idle(m, t) {
      const off = m.name === 'lab' || m.t < (m.held || 0), busy = m.name === 'limp' ? 0.4 : m.name === 'door' ? 0.35 : m.name === 'face' ? 0.12 : 1, k = off ? 0 : busy;
      /* servos: long still, then all at once somewhere else, and the lamp a little later than the neck */
      m.add('neck', servo(t, 2, 0.5, 0.09) * 4 * k, servo(t, 3, 0.42, 0.08) * 12 * k, 0); m.add('head', servo(t - 0.12, 4, 0.5, 0.07) * 5 * k, servo(t - 0.1, 3, 0.42, 0.07) * 9 * k, servo(t, 5, 0.33, 0.07) * 13 * k); m.add('chest', wave(t * 0.4, 6) * 1.2 * k, servo(t, 7, 0.21, 0.12) * 5 * k, 0); m.add('hips', 0, 0, wave(t * 0.35, 8) * 1.4 * k);
      /* it breathes, though there is nothing in it to breathe for: in, a catch, and a long way out */
      const b = (t % 4.3) / 4.3, a = (b < 0.3 ? b / 0.3 * 0.7 : b < 0.42 ? 0.7 : b < 0.5 ? 0.7 + (b - 0.42) / 0.08 * 0.3 : 1 - Math.pow((b - 0.5) / 0.5, 0.6)) * (off ? 0.25 : 1); m.add('ribAL', 0, a * 7, 0); m.add('ribAR', 0, -a * 7, 0); m.add('ribBL', 0, a * 11, 0); m.add('ribBR', 0, -a * 11, 0);
      /* the spring ticks; one foot taps; the fingers count, one after another */
      const s = tick(t, 11, 1.7, 0.07); m.add('shinR', s * 2.4 * k, 0, 0); m.add('hips', 0, 0, 0, 0, -s * 0.004 * k, 0); m.add('footL', -tick(t, 12, 2.9, 0.16) * 13 * (busy === 1 ? k : 0), 0, 0);
      for (const q of ['L', 'R']) { const x = side(q); for (let i = 1; i <= 3; i++) { const c = tick(t - i * 0.13 - (x > 0 ? 0 : 1.7), 20, 3.4, 0.22) * (off ? (i === 2 && x > 0 ? 0.5 : 0) : 1); m.add('f' + i + q, 0, 0, -x * c * 20); m.add('g' + i + q, 0, 0, -x * c * 34); } m.add('fore' + q, servo(t, x > 0 ? 31 : 32, 0.3, 0.1) * 5 * k, 0, 0); }
      /* the lamp: a bad contact */
      { const u = (t + 2.2) % 7.3, out = u < 0.05 ? 0.4 : u < 0.13 ? 1 : u < 0.17 ? 0.35 : u < 0.62 ? 0.94 : u < 0.67 ? 0.3 : u < 0.8 ? 0.85 : u < 0.84 ? 0.1 : 0; m.glowing = m.t < (m.held || 0) ? m.lamp : clamp((1 + m.T[m.rig.no.lamp][0]) * (0.93 + 0.07 * wave(t * 9, 43)) * (1 - (V6.motion ? out : 0)) * (1 - tick(t, 41, 5.3, 0.09) * 0.45), 0, 1); } dangle(m, STRAPS_L, t);      // it goes out, and comes on again
    }
  });
  /** puts the middle of the figure's face there: metres before the eye, to the right, up. The feet may leave the floor: nobody sees them */
  function faceAt(cx, far, right, up) { const m = cx.model, e = cx.eye, d = cx.dir, f = cx.face(P3); m.at[0] += e[0] + d[0] * far - d[2] * right - f[0]; m.at[1] += e[1] + up - f[1]; m.at[2] += e[2] + d[2] * far + d[0] * right - f[2]; }
  function pose(m, name, secs, o) { if (m.name !== name) { if (V6.motion) m.to(name, secs, o); else m.set(name); } }
  /* You have left the door, and it has come in behind you: you turn round to that side, and there it stands, with the open door and the moon at its back, crooked, all
     edges; the lamp looks somewhere else, then at you. Then it is on you, open; the claws
     come round from both sides, and the last thing is its fingers across your eyes with the hot wire behind them */
  function takeBrace(cx) {
    const m = cx.model, still = cx.still, t = still ? cx.u * cx.secs : cx.t, e = cx.eye, d = cx.dir, A = 0.27, B = 0.42, C = 0.56, D = 0.74, k = clamp((t - A) / (B - A), 0, 1), z = clamp((t - C) / 0.3, 0, 1), yaw = Math.atan2(d[0], -d[2]) / RAD, g = clamp((t - D) / 0.14, 0, 1), end = clamp((t - 0.98) / 0.1, 0, 1), far = Math.min(Math.max(1.5, cx.far - 1.4), 1.95), back = Math.min(far + 1, Math.max(far + 0.35, cx.far - 0.87)), L = cx.light;      // back: just before the wall with the door in it
    if (!cx.mist) cx.mist = cx.prop(G.plane(2.2, 2.8, 6).move(0, 1.4, 0).paint('slate', 0, { edge: false }).glow((x, y) => 0.68 * clamp(1.3 - y / 4.2, 0, 1) * clamp(1.5 - Math.abs(x) * 1.25, 0, 1)), back);      // the snow blowing past outside, with the moon in it
    if (t < 0.13) pose(m, 'away', 0); else if (t < A) pose(m, 'seen', 0.05); else if (t < C - 0.06) pose(m, 'lunge', 0.11, { ease: 'outQuart' }); else if (t < D - 0.03) pose(m, 'shut', 0.11, { ease: 'inCubic' }); else pose(m, 'grip', 0.13, { ease: 'inCubic' });
    m.held = m.t + 0.1; m.lamp = t < A ? 0.95 : 1 - end; m.rot[2] = k < 1 || still ? 0 : wave(t * 2.3, 4) * 5 * (1 - z * 0.7); L.flick = 0;
    if (t < A) { cx.place(far, 0, 0); m.step(0); const f = cx.face(P3), up = still ? 1 : clamp((t - 0.02) / 0.16, 0, 1); cx.mist.glowing = up; cx.cam.lookAt([f[0], f[1] - 0.12, f[2]]); cx.turn(t / 0.2, yaw, cx.cam.pitch); cx.cam.roll = 0; cx.cam.lens = 52; L.at[0] = e[0] + d[0] * (back - 0.25) - d[2] * 0.55; L.at[1] = 1.9; L.at[2] = e[2] + d[2] * (back - 0.25) + d[0] * 0.55; L.power = 1.6 * up; L.reach = 2.6; L.warm = 0; return; }
    cx.mist.glowing = 1 - clamp((t - A) / 0.14, 0, 1); if (cx.mist.glowing <= 0) cx.mist.hide = true; cx.place(1, 0, 0); m.step(0); const q = k * k * k, w = still ? 0 : 1; faceAt(cx, lerp(far, lerp(0.56, 0.46, z), q), (wave(t * 2.2, 3) * 0.03 * w) * (1 - z) * q, lerp(0.42, 0.0, q) + wave(t * 2.4, 9) * 0.02 * w * q * (1 - z * 0.6));
    const f = cx.face(P3); cx.cam.lookAt([lerp(f[0], e[0] + d[0], 0.4 * (1 - z)), f[1] - 0.05 * (1 - z), lerp(f[2], e[2] + d[2], 0.4 * (1 - z))]); cx.cam.roll = -9 * q * (1 - z) + 4 * cx.jolt(t - B);
    /* the light: under your chin as it comes, then between its lamp and its hands, so that the fingers are black against it */
    const at = lerp(0.05, 0.3, g); L.at[0] = e[0] + d[0] * at; L.at[1] = e[1] - lerp(0.5, 0.1, g); L.at[2] = e[2] + d[2] * at; L.warm = lerp(0.1, 0.8, g); L.reach = 5; L.power = lerp(lerp(0.6, 0.62, q), 0.14, g) * (1 - end);
    if (k >= 1) cx.shake(0.12);
  }
  const STRAPS_L = STRAPS.map(s => [s[0], s[3]]);

  /* ============================================================== THE RESURFACER
     The ice machine: a snow tank that opens at the front, a sled with an auger and a blade under it, a seat at the back with the belt
     done up round nobody. The auger feeds a pipe that lifts the snow into the tank. That pipe is much longer than the machine is
     high: it is what comes down the chimney, with the auger folded in two at the end of it, and both lights. */
  const NECK = 5, RRIG = { body: [null, 0, 0, 0], lid: ['body', 0, 1.74, -0.42], seat: ['body', 0, 1.58, -1.18], helm: ['body', 0, 2.02, -0.66], rag: ['body', 0, 0.36, -2.3, 90, 0, 0],
    wheelFL: ['body', 0.72, 0.36, 0.86], wheelFR: ['body', -0.72, 0.36, 0.86], wheelBL: ['body', 0.72, 0.36, -0.98], wheelBR: ['body', -0.72, 0.36, -0.98], run: ['body', 0, 0, 0] };
  for (let i = 0; i < NECK; i++) RRIG['n' + i] = [i ? 'n' + (i - 1) : null, 0, i ? 0 : 0.6, i ? 0.36 : 0];
  Object.assign(RRIG, { head: ['n' + (NECK - 1), 0, 0, 0.36], gullet: ['head', 0, 0, 0] });
  for (const s of ['L', 'R']) { const x = side(s); Object.assign(RRIG, { ['a' + s]: ['head', x * 0.1, -0.02, 0.17], ['b' + s]: ['a' + s, x * 0.41, 0, 0], ['p' + s]: ['a' + s, 0, 0, 0], ['q' + s]: ['b' + s, 0, 0, 0], ['lamp' + s]: ['head', x * 0.2, 0.2, 0.05] }); }
  const HULL = ['body', 'lid', 'seat', 'helm', 'rag', 'wheelFL', 'wheelFR', 'wheelBL', 'wheelBR'];

  { const S = V6.PAL.slate, H = V6.PAL.hair, K = V6.PAL.ladder.night[0]; G.ramp('hull', { cool: [K, S[0], S[1], V6.PAL.topic.rink[0], V6.PAL.topic.rink[1], '#5680af', '#71a5ca'], warm: [K, V6.PAL.deep, V6.PAL.plum[1], H[2], H[3], S[5], S[6]], albedo: 0.3 }); }      // the old blue paint, which goes grey by the fire
  G.tex('ice-side', 128, 64, (t, ink) => {                                                         // 32 pixels a metre; y 0 is the bottom row
    const r = V6.rng(31), Y = y => 63 - Math.round(y * 32); for (let i = 0; i < 260; i++) t.p(r() * 128, r() * 64, ink(null, 0.84 + r() * 0.1)); for (const x of [20, 52, 84, 112]) { t.vl(x, 0, 64, ink(null, 0.55)); t.vl(x + 1, 0, 64, ink(null, 1.15)); for (let y = 4; y < 60; y += 7) t.p(x - 2, y, ink(null, 0.5)); }
    t.r(0, Y(1.02), 128, 3, ink('groton', 0.9)); t.hl(0, Y(1.02) + 5, 128, ink('groton', 0.8)); for (let i = 0; i < 34; i++) t.r(r() * 128, Y(1.02) + r() * 6, 2 + r() * 5, 1 + r() * 2, ink(null, 0.8));
    for (let i = 0; i < 46; i++) { const x = Math.floor(r() * 128), y = Y(1.06) + r() * 3, n = 4 + r() * r() * 30, q = 0.42 + r() * 0.3; for (let k = 0; k < n; k++) if ((x + k & 1) || r() > k / n) t.p(x, y + k, ink(null, q)); } for (let i = 0; i < 40; i++) { const x = Math.floor(r() * 128), n = 4 + r() * 16; for (let k = 0; k < n; k++) if (r() > k / n * 0.8) t.p(x, k, ink(null, 0.5)); }
    for (let i = 0; i < 22; i++) { const x = Math.floor(r() * 128), y = Math.floor(r() * 40); for (let k = 0, n = 6 + r() * 18; k < n; k++) if (r() > k / n * 0.7) t.p(x, y + k, ink('rust', 1.1 - k / n * 0.4)); }
    for (let x = 0; x < 128; x += 1) if (r() > 0.35) t.vl(x, Y(0.5) + r() * 5, 14, ink('dark', 1.1 + r() * 0.6)); t.line(30, 24, 47, 29, ink(null, 0.45)); t.line(31, 26, 44, 30, ink(null, 1.3)); t.line(90, 12, 99, 25, ink(null, 0.5));
  });
  G.tex('ice-maw', 32, 32, (t, ink) => { const r = V6.rng(7); for (let i = 0; i < 26; i++) { const x = Math.floor(r() * 32), y = r() * 26; t.vl(x, y, 3 + r() * 9, ink(null, r() > 0.5 ? 0.6 : 1.3)); } for (let i = 0; i < 9; i++) t.r(r() * 30, r() * 30, 2, 1, ink('rust', 0.9)); });
  G.tex('ice-tire', 32, 8, (t, ink) => { for (let x = 0; x < 32; x += 4) { t.vl(x, 0, 8, ink('ink', 1)); t.p(x + 2, 1, ink('steel', 1.6)); t.p(x + 2, 6, ink('steel', 1.6)); } });
  G.tex('ice-rim', 32, 32, (t, ink) => { t.ell(16, 16, 15, 15, ink('dark', 1.3)); t.ell(16, 16, 9, 9, ink('bone', 0.62)); t.ell(16, 16, 7, 7, ink('rust', 0.7)); t.ell(16, 16, 6, 6, ink('bone', 0.5)); t.ell(16, 16, 2, 2, ink('ink', 1)); for (let i = 0; i < 6; i++) t.p(16 + Math.cos(i * 1.047) * 4.5, 16 + Math.sin(i * 1.047) * 4.5, ink('ink', 1)); });
  G.tex('ice-lamp', 32, 32, (t, ink) => { const g = v => ink('tape', 1, { glow: v }); t.r(0, 0, 32, 32, g(0.58)); t.ell(16, 16, 13, 13, g(0.68)); t.ell(16, 17, 9, 9, g(0.8)); t.ell(16, 18, 5, 5, g(1)); for (let x = 2; x < 32; x += 4) for (let y = 0; y < 32; y += 2) t.p(x, y, g(0.62)); for (const [a, b, c, d] of [[6, 8, 13, 15], [13, 15, 11, 25], [13, 15, 22, 12]]) t.line(a, b, c, d, g(0.3)); });
  /* the other one: its glass is broken out of one side, and it only just burns */
  G.tex('ice-lampR', 32, 32, (t, ink) => { const g = v => ink('tape', 0.8, { glow: v }); t.r(0, 0, 32, 32, g(0.24)); t.ell(16, 16, 13, 13, g(0.33)); t.ell(15, 18, 8, 7, g(0.46)); t.ell(15, 20, 3, 3, g(0.8)); for (let x = 2; x < 32; x += 4) for (let y = 0; y < 32; y += 2) t.p(x, y, g(0.28)); for (const [x, y, w, h] of [[18, 1, 13, 7], [22, 7, 9, 5], [25, 12, 6, 4]]) t.r(x, y, w, h, ink('ink', 1)); for (const [a, b, c, d] of [[20, 9, 12, 17], [12, 17, 3, 15], [12, 17, 14, 30], [14, 24, 23, 28], [24, 15, 17, 21]]) t.line(a, b, c, d, ink('ink', 1)); });
  G.tex('ice-hose', 16, 16, (t, ink) => { for (let y = 0; y < 16; y += 4) { t.hl(0, y, 16, ink('ink', 1)); t.hl(0, y + 1, 16, ink(null, 1.3)); t.hl(0, y + 3, 16, ink(null, 0.6)); } for (const [x, y, w] of [[2, 5, 3], [9, 9, 4], [13, 2, 2], [6, 13, 3]]) { t.r(x, y, w, 2, ink('dark', 1.2)); t.p(x + 1, y + 2, ink('rust', 0.9)); } });
  G.tex('ice-screw', 16, 16, (t, ink) => { const r = V6.rng(4); t.hl(0, 0, 16, ink(null, 1.7)); t.hl(0, 1, 16, ink(null, 1.3)); for (let i = 0; i < 16; i++) t.p(r() * 16, 3 + r() * 13, ink('rust', 0.7 + r() * 0.5)); for (let i = 0; i < 8; i++) t.p(r() * 16, 3 + r() * 13, ink(null, 0.6)); });
  G.tex('ice-grille', 32, 16, (t, ink) => { for (let y = 1; y < 16; y += 3) { t.hl(1, y, 30, ink('ink', 1)); t.hl(1, y + 1, 30, ink(null, 1.3)); } t.vl(0, 0, 16, ink(null, 0.5)); t.vl(31, 0, 16, ink(null, 0.5)); });
  G.tex('ice-rag', 32, 32, (t, ink) => { for (let x = 0; x < 32; x += 3) t.vl(x, 0, 32, ink(null, 0.72)); for (let y = 0; y < 32; y += 8) t.hl(0, y, 32, ink(null, 0.8)); const r = V6.rng(2); for (let x = 0; x < 32; x++) t.vl(x, 27 + r() * 5, 6, r() > 0.55 ? G.hole : ink(null, 0.5)); t.ell(20, 14, 5, 4, ink(null, 0.6)); });
  G.tex('ice-seat', 16, 16, (t, ink) => { t.vl(5, 0, 16, ink(null, 0.55)); t.vl(10, 0, 16, ink(null, 0.55)); t.line(2, 3, 4, 9, ink('tape', 0.9)); t.line(3, 3, 5, 9, ink('tape', 0.7)); t.p(12, 12, ink(null, 0.4)); });

  /** a screw blade round x, from 0 to len: turns of it, r at its edge. The edge is chipped */
  function screw(len, r, turns, hand, n) {
    const m = G.mesh(), at = i => { const a = i / n * turns * Math.PI * 2 * hand, R = r * (i % 3 === 1 ? 0.9 : 1), X = i / n * len; return [[X, Math.cos(a) * 0.03, Math.sin(a) * 0.03], [X, Math.cos(a) * R, Math.sin(a) * R]]; };
    for (let i = 0; i < n; i++) { const A = at(i), B = at(i + 1); m.add(hand > 0 ? G.quad(A[0], B[0], B[1], A[1]) : G.quad(B[0], A[0], A[1], B[1])); } return m.smooth(75).twoSided().paint('steel', 0.8, { gloss: 0.9 }).tex('ice-screw', { map: 'fit' });
  }
  const icicle = (x, y, z, l) => G.lathe([[0, -l], [0.016 + l * 0.05, 0]], 3, { flat: true }).move(x, y, z).paint('ice', 1.05, { gloss: 0.8 });

  function buildResurfacer() {
    const R = G.rig(RRIG), body = (...m) => R.on('body', ...m), both = m => m.both('x');
    /* the hull seen from the side, with its wheel arches, 1.56 m across */
    const arch = z => [[z - 0.44, 0.36], [z - 0.36, 0.62], [z - 0.15, 0.78], [z + 0.15, 0.78], [z + 0.36, 0.62], [z + 0.44, 0.36]], hull = [[-1.6, 0.36], ...arch(-0.98), ...arch(0.86), [1.42, 0.36], [1.46, 0.98], [-0.46, 0.98], [-0.5, 1.12], [-1.1, 1.12], [-1.12, 0.98], [-1.6, 0.92]];
    body(G.extrude(hull, 1.56).turn(0, 90, 0).mirror('z').paint('hull', 0.62, { gloss: 0.3 }).tex('ice-side', { px: 32, at: [64, 64] }));
    /* the snow tank: outside, and red inside, open at the front */
    const T = [[0.82, 0.96, 1.5], [0.82, 1.7, 1.36], [0.82, 1.7, -0.44], [0.82, 0.96, -0.44]], m = p => [-p[0], p[1], p[2]], back = p => [p[0], p[1], -0.4], q = (a, b, c, d) => G.quad(a, b, c, d);
    body(both(q(T[0], T[3], T[2], T[1])).add(q(T[3], m(T[3]), m(T[2]), T[2])).paint('bone', 0.5, { gloss: 0.25 }).tex('ice-side', { px: 32, at: [64, 64] }));
    const I = [[0.76, 1.16, 1.462], [0.76, 1.7, 1.36]], J = [[0.7, 1.05, -0.2], [0.7, 1.7, -0.2]]; body(both(q(J[0], I[0], I[1], J[1])).add(q(m(J[0]), J[0], J[1], m(J[1])), q(m(I[0]), I[0], J[0], m(J[0]))).paint('plush', 1.25).tint((x, y, z) => { const a = clamp((z + 0.1) / 1.55, 0.01, 1); return a * a; }).tex('ice-maw', { px: 24 }));
    body(q([-0.82, 0.96, 1.5], [0.82, 0.96, 1.5], [0.82, 1.16, 1.462], [-0.82, 1.16, 1.462]).paint('bone', 0.5).tex('ice-side', { map: 'x', px: 32 }), both(q([0.76, 1.16, 1.462], [0.82, 1.16, 1.462], [0.82, 1.7, 1.36], [0.76, 1.7, 1.36])).paint('bone', 0.6), G.box(1.72, 0.07, 0.05, 0.012).move(0, 1.15, 1.475).paint('rust', 1.1), both(G.box(0.05, 0.08, 1.95).move(0.83, 0.98, 0.52).paint('rust', 0.9)));
    /* the lid: hinged at the back, deep in front, with ice along its edge */
    const lid = G.loft([{ at: [0, -0.26, 0.98], w: 1.74, d: 1.94, round: 0 }, { at: [0, 0.02, 0.93], w: 1.74, d: 1.9, round: 0 }, { at: [0, 0.17, 0.86], w: 1.34, d: 1.5, round: 0 }], 4, { flat: true, caps: false }).warp((x, y, z) => (z < 0.5 && y < 0 ? [x, 0, z] : [x, y, z]), 0); R.on('lid', lid.paint('bone', 0.54, { gloss: 0.25 }).tex('ice-side', { px: 32, at: [64, 40] }), G.floor(1.34, 1.5).move(0, 0.17, 0.86).paint('snow', 0.7).tint((x, y, z) => (z > 0.8 ? 1.1 : 0.8)), lid.clone().scale(0.97, 1, 0.985).inside().paint('plush', 0.5).tex(null));
    { const r = V6.rng(12); for (let i = 0; i < 15; i++) { const X = -0.8 + i * 0.1145 + r() * 0.03; R.on('lid', icicle(X, -0.24, 1.94, 0.07 + r() * r() * 0.36)); } for (let i = 0; i < 8; i++) body(icicle(-0.72 + i * 0.2 + r() * 0.05, 1.13, 1.49, 0.05 + r() * 0.16)); for (let i = 0; i < 9; i++) body(G.lathe([[0.022, 0], [0, 0.05 + r() * 0.13]], 3, { flat: true }).move(-0.72 + i * 0.18 + r() * 0.05, 1.18, 1.46).paint('ice', 0.9, { gloss: 0.8 })); }
    /* the sockets the lights came out of, the plate between them */
    const disc = (r, n) => G.lathe([[r, 0], [0, 0]], n, { flat: true }).turn(90, 0, 0), block = (w, h, d, x, y, z, ramp, shade, o) => G.box(w, h, d).move(x, y, z).paint(ramp, shade, o);
    body(both(block(0.27, 0.27, 0.06, 0.6, 0.74, 1.46, 'dark', 1.5, { gloss: 0.3 }).add(disc(0.105, 10).move(0.6, 0.74, 1.492).paint('ink', 1))), block(0.76, 0.24, 0.05, 0, 0.74, 1.45, 'dark', 1.5).tex('ice-grille', { map: 'z', px: 42, at: [16, 40] }), G.box(1.62, 0.12, 0.14, 0.03).move(0, 0.46, 1.5).paint('dark', 1.6));
    /* the tower of the pipe, the desk, the stack, the bumper */
    body(block(0.36, 1.16, 0.3, -0.36, 1.46, -0.6, 'bone', 0.6).tex('ice-side', { px: 32 }), G.box(0.44, 0.1, 0.38, 0.03).move(-0.36, 2.05, -0.58).paint('dark', 1.6), G.tube([[0.62, 1.1, -0.62], [0.62, 1.95, -0.62], [0.62, 2.03, -0.7]], 0.045, 6, { open: true }).paint('rust', 1), G.box(0.86, 0.34, 0.2, 0.04).move(0.12, 1.27, -0.62).paint('dark', 1.5), strut([0.1, 1.34, -0.56], [0.0, 2.0, -0.66], 0.026, 0.02, 'steel', 0.8), block(1.4, 0.16, 0.2, 0, 0.42, -1.62, 'dark', 1.6), block(0.8, 0.3, 0.04, 0.16, 0.71, -1.61, 'dark', 1.4).tex('ice-grille', { map: 'z', px: 40, at: [16, 40] }), both(block(0.09, 0.09, 0.05, 0.66, 0.78, -1.61, 'plush', 1.2)));
    for (let i = 0; i < 3; i++) body(strut([0.36 + i * 0.07, 1.42, -0.66], [0.36 + i * 0.07, 1.6, -0.72 - i * 0.02], 0.008, 0.008, 'steel', 0.9), block(0.03, 0.04, 0.03, 0.36 + i * 0.07, 1.61, -0.725 - i * 0.02, 'groton', 1));
    /* the driver sits high at the back, above the tank, on a step with his plate of bolts; under the tail is the box that cuts and washes the ice, as wide as the machine and lower than anything else */
    body(block(1.1, 0.52, 0.72, 0, 1.33, -1.2, 'hull', 0.62).tex('ice-side', { px: 32, at: [30, 30] }), both(strut([0.5, 1.6, -1.5], [0.5, 1.98, -1.52], 0.018, 0.018, 'steel', 0.9).add(strut([0.5, 1.98, -1.52], [0.5, 1.98, -0.98], 0.018, 0.018, 'steel', 0.9))),
      G.extrude([[-2.36, 0.06], [-1.62, 0.06], [-1.62, 0.62], [-2.2, 0.62], [-2.36, 0.46]], 1.86).turn(0, 90, 0).mirror('z').paint('bone', 0.46, { gloss: 0.25 }).tex('ice-side', { px: 32, at: [64, 40] }), block(1.9, 0.05, 0.1, 0, 0.6, -2.2, 'rust', 1), both(strut([0.6, 0.62, -1.9], [0.6, 1.0, -1.5], 0.035, 0.03, 'steel', 0.8)));
    /* the seat, and a belt that goes round somebody */
    R.on('seat', G.box(0.5, 0.12, 0.46, 0.04).move(0, 0.12, 0).paint('dark', 1.7).tex('ice-seat', { px: 30 }), G.box(0.48, 0.6, 0.11, 0.04).turn(-9, 0, 0).move(0, 0.46, -0.25).paint('dark', 1.7).tex('ice-seat', { px: 30 }), G.box(0.12, 0.14, 0.12).move(0, 0, 0).paint('steel', 0.6));
    R.on('seat', band([[-0.25, 0.72, -0.24], [-0.17, 0.7, -0.02], [-0.02, 0.5, 0.11], [0.16, 0.3, 0.1], [0.25, 0.17, -0.06]], 0.05, 0.008, null, [0, 1, 0, 1]).paint('groton', 0.9).tex('brace-web', { px: 90 }), band([[-0.26, 0.15, -0.1], [-0.19, 0.25, 0.12], [0, 0.27, 0.2], [0.19, 0.25, 0.12], [0.26, 0.15, -0.1]], 0.05, 0.008, null, [0, 1, 0, 1]).paint('groton', 0.9).tex('brace-web', { px: 90 }), G.box(0.06, 0.05, 0.03).move(0.12, 0.26, 0.18).paint('steel', 1.2, { gloss: 0.6 }));
    R.on('helm', G.ring(0.19, 0.017, 11, 3).turn(-58, 0, 0).paint('dark', 1.9, { gloss: 0.3 }), strut([-0.18, 0, 0], [0.18, 0, 0], 0.012, 0.012, 'steel', 0.8), block(0.045, 0.06, 0.045, 0.13, 0.08, 0.1, 'dark', 1.9));
    /* wheels with studs; the cloth it drags behind it */
    for (const k of ['wheelFL', 'wheelFR', 'wheelBL', 'wheelBR']) { const w = G.lathe([[0.36, -0.12], [0.36, 0.09], [0.33, 0.12], [0.19, 0.115]], 12, { smooth: 40 }).turn(0, 0, -90).paint('dark', 0.95).tex('ice-tire', { map: 'fit', n: [2, 1], only: (X, y, z, nx) => Math.abs(nx) < 0.4 }).add(G.lathe([[0.2, 0], [0, -0.03]], 12, { flat: true }).turn(0, 0, -90).move(0.105, 0, 0).paint('bone', 0.5).tex('ice-rim', { map: 'x', px: 74, at: [16, 16] })); R.on(k, k[6] === 'L' ? w : w.mirror('x')); }
    R.on('rag', G.plane(1.44, 0.8, 6, 4).turn(90, 0, 0).move(0, 0, 0.4).warp((x, y, z) => [x * (1 - z * 0.06), Math.sin(x * 8) * 0.03 * Math.min(1, z * 4) - Math.max(0, z - 0.4) * 1.1, Math.min(z, 0.4) * 0.86 - (z > 0.4 ? Math.sin((z - 0.4) * 9 + x * 5) * 0.012 : 0)], 60).twoSided().paint('tape', 0.36).tex('ice-rag', { map: 'fit' }));

    /* the pipe, in rings, one skin over all its joints; two hoses along it */
    for (let i = 0; i < NECK; i++) {
      const z0 = R.rest('n' + i), l = 0.36, b = 'n' + (i + 1), p = []; for (let k = 0; k <= 4; k++) p.push([k % 2 ? 0.172 : 0.148, k / 4 * l]);
      const w = (x, y, z) => clamp((z - z0[2]) / l, 0, 1), to = i === NECK - 1 ? 'head' : b; R.bend(G.lathe(p, 8, { smooth: 50 }).turn(90, 0, 0).move(z0[0], z0[1], z0[2]).paint('bone', 0.52, { gloss: 0.3 }).tex('ice-hose', { map: 'fit', n: [3, 1] }), 'n' + i, to, w);
      for (const [x, y, c] of [[0.13, 0.15, 'groton'], [-0.16, 0.12, 'dark']]) R.bend(G.tube([[x, z0[1] + y, z0[2]], [x, z0[1] + y, z0[2] + l]], 0.02, 3, { open: true }).paint(c, c === 'dark' ? 1.8 : 1, { gloss: 0.5 }), 'n' + i, to, w);
    }
    /* its mouth: the collar, and the screw going up inside it */
    R.on('head', G.lathe([[0.16, -0.06], [0.2, -0.03], [0.21, 0.07], [0.19, 0.1], [0.155, 0.09], [0.14, -0.04]], 11, { smooth: 34 }).turn(90, 0, 0).paint('steel', 0.7, { gloss: 0.4 }).tex('ice-screw', { map: 'fit', n: [4, 1] }), G.lathe([[0.146, 0.09], [0.135, 0.02], [0.125, -0.3], [0, -0.31]], 10).turn(90, 0, 0).paint('plush', 0.9).tint((x, y, z) => clamp((z + 0.22) / 0.27, 0, 1)).paint('ink', 1, { only: (x, y, z) => z < -0.22 }));
    { /* the screw has no middle, and the pieces broken out of its edge point inward: you look down through all its turns */
      const g = G.mesh(), n = 34, at = i => { const a = i / n * 2.4 * Math.PI * 2, z = 0.075 - i / n * 0.34, h = hash(i, 77), r0 = i % 2 ? 0.034 + h * 0.034 : 0.082 + h * 0.014, r1 = 0.118; return [[Math.sin(a) * r0, Math.cos(a) * r0, z + (i % 2 ? 0.02 : 0)], [Math.sin(a) * r1, Math.cos(a) * r1, z]]; };
      for (let i = 0; i < n; i++) { const A = at(i), B = at(i + 1); g.add(G.quad(A[0], A[1], B[1], B[0])); } R.on('gullet', g.paint('steel', 1, { gloss: 0.7 }).tex('ice-screw', { map: 'fit' }).tint((x, y, z) => clamp((z + 0.24) / 0.3, 0.03, 1)));
    }
    /* two halves of an auger under two halves of a hood, with the blade below */
    for (const s of ['L', 'R']) {
      const x = side(s), edge = len => block(len, 0.012, 0.12, 0, 0, 0, 'steel', 1.25, { gloss: 1 }).turn(24, 0, 0).move(len / 2, -0.158, 0.03), hood = G.lathe([[0.17, 0], [0.17, 0.41]], 4, { from: 150, to: 285, smooth: 40 }).turn(0, 0, -90).twoSided().paint('hull', 0.7, { gloss: 0.2 }).tex('ice-side', { px: 32 });
      const shoe = G.extrude([[-0.15, -0.19], [0.1, -0.2], [0.24, -0.12], [0.34, 0.05], [0.19, -0.05], [0.07, -0.05], [0.04, 0.08], [-0.05, 0.15], [-0.15, 0.1]], 0.026).turn(0, 90, 0).mirror('z').move(0.42, 0, 0).paint('steel', 0.75, { gloss: 0.4 }).tex('ice-screw', { px: 60 });
      const put = (j, g) => R.on(j + s, x > 0 ? g : g.mirror('x')); put('a', hood.add(edge(0.41))); put('b', edge(0.41).add(shoe, strut([0, 0.13, -0.1], [0.42, 0.13, -0.1], 0.016, 0.016, 'steel', 0.6))); put('p', screw(0.41, 0.15, 1.25, 1, 12).add(G.tube([[0, 0, 0], [0.41, 0, 0]], 0.032, 5, { open: true }).paint('steel', 0.7))); put('q', screw(0.5, 0.145, 1.5, 1, 13).add(strut([0, 0, 0], [0.6, 0, 0], 0.036, 0.004, 'steel', 0.9)));
      /* a light: a round housing, a cracked glass, and its cable back to the pipe */
      R.on('lamp' + s, G.lathe([[0, -0.09], [0.07, -0.07], [0.106, 0.0], [0.103, 0.04], [0.09, 0.03]], 11, { smooth: 40 }).turn(90, 0, 0).paint('dark', 1.6, { gloss: 0.5 }), G.lathe([[0.091, 0.03], [0, 0.042]], 11).turn(90, 0, 0).paint('tape', 0.5, { edge: false }).tex(x > 0 ? 'ice-lamp' : 'ice-lampR', { map: 'z', px: 32 / 0.19, at: [16, 16] }));
      const L = R.rest('lamp' + s), H = R.rest('head'), way = [[x * 0.16, 0.0, 0], [x * 0.3, -0.07, -0.03], [x * 0.36, 0.08, -0.07], [x * 0.22, 0.2, -0.03]].map(p => p.map((v, i) => v + H[i])), of = [0, 0.12, 0.66, 1];
      R.bend(G.tube(way, 0.017, 4, { open: true }).paint('dark', 1.8, { gloss: 0.4 }), 'head', 'lamp' + s, (X, Y, Z) => of[way.map(p => Math.hypot(p[0] - X, p[1] - Y, p[2] - Z)).reduce((b, v, i, l) => (v < l[b] ? i : b), 0)]);
    }
    const mo = R.model(), step = mo.step; mo.turns = 0; mo.rolled = 0; mo.lamp = 1;
    /* in the chimney there is only the pipe: the rest shrinks to nothing */
    mo.step = function (dt) { step.call(this, dt); const k = clamp(1 - this.T[this.rig.no.run][2], 0, 1); if (k < 1) for (const j of HULL) { const w = this.W[this.rig.no[j]], o = this.W[this.rig.no.n0]; for (let i = 0; i < 11; i++) if (i % 4 < 3) w[i] *= k; for (let i = 12; i < 15; i++) w[i] = lerp(o[i], w[i], k); } return this; };
    return mo;
  }

  /* ---- poses: where a joint is in the figure's space, and how it is turned there; the ones between follow */
  const mat = r => { const a = turned([1, 0, 0], r), b = turned([0, 1, 0], r), c = turned([0, 0, 1], r); return [a, b, c]; }, along = (M, v) => [0, 1, 2].map(k => M[0][k] * v[0] + M[1][k] * v[1] + M[2][k] * v[2]), into = (M, v) => M.map(c => c[0] * v[0] + c[1] * v[1] + c[2] * v[2]);
  const angles = M => [Math.asin(clamp(-M[2][1], -1, 1)) * DEG, Math.atan2(M[2][0], M[2][2]) * DEG, Math.atan2(M[0][1], M[1][1]) * DEG];
  function settle(want) {                                                                         // want: { joint: [x, y, z, rx, ry, rz] in the figure's space }, or joint_: [as in a pose]
    const at = {}, P = {};
    for (const k in RRIG) {
      const d = RRIG[k], p = at[d[0]] || { M: mat([0, 0, 0]), t: [0, 0, 0] }, rest = [d[1], d[2], d[3]], turn = mat([d[4] || 0, d[5] || 0, d[6] || 0]); let own = want[k + '_'] || null;
      if (want[k]) { const w = typeof want[k] === 'function' ? want[k](at) : want[k], M = w.M || (w.length > 3 ? mat([w[3], w[4], w[5]]) : p.M), l = into(p.M, [w[0] - p.t[0], w[1] - p.t[1], w[2] - p.t[2]]); own = angles(M.map(c => into(turn, into(p.M, c)))).concat(l.map((v, i) => v - rest[i])); }
      if (own) P[k] = own; const a = own || [0, 0, 0], M0 = mat(a), o = along(p.M, [rest[0] + (a[3] || 0), rest[1] + (a[4] || 0), rest[2] + (a[5] || 0)]); at[k] = { M: M0.map(c => along(p.M, along(turn, c))), t: [p.t[0] + o[0], p.t[1] + o[1], p.t[2] + o[2]] };
    }
    return P;
  }
  /** the pipe along a curve through four points, its joints evenly on it, each looking at the next */
  function pipe(a, b, c, d) {
    const at = t => { const u = 1 - t; return [0, 1, 2].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); }, P = {};
    for (let i = 0; i <= NECK; i++) { const p = at(i / NECK), e = at(Math.min(1, i / NECK + 0.02)), g = at(Math.max(0, i / NECK - 0.02)), v = unit([e[0] - g[0], e[1] - g[1], e[2] - g[2]]); const X = unit([1 - v[0] * v[0], -v[0] * v[1], -v[0] * v[2]]), o = [p[0], p[1], p[2]]; o.M = [X, [v[1] * X[2] - v[2] * X[1], v[2] * X[0] - v[0] * X[2], v[0] * X[1] - v[1] * X[0]], v]; P[i === NECK ? 'head' : 'n' + i] = o; }
    return P;
  }
  /** a turn after a twist round the joint's own x: which way an arm shows its open side */
  const twist = (r, a) => { const M = mat(r), c = Math.cos(a * RAD), q = Math.sin(a * RAD); return angles([M[0], [0, 1, 2].map(k => M[1][k] * c + M[2][k] * q), [0, 1, 2].map(k => M[2][k] * c - M[1][k] * q)]); };
  const tucked = {}; for (let i = 0; i < NECK; i++) tucked['n' + i] = [0, 0.6, 0.35 + i * 0.12, 0, 0, 0];
  /** an arm of the auger: its elbow and its tip go toward these points; its open side, with the screw, looks along `open`. off: how far its root has slid out of the way, [outward, forward] */
  const reach = (s, elbow, tip, open, off) => { const x = side(s), one = (from, off, to, o) => at => { const p = at[from], q = along(p.M, off), a = p.t.map((v, i) => v + q[i]), X = unit(to.map((v, i) => (v - a[i]) * x)), d = o[0] * X[0] + o[1] * X[1] + o[2] * X[2], Z = unit(o.map((v, i) => v - X[i] * d)), w = a.slice(); w.M = [X, [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]], Z]; return w; }; return { ['a' + s]: one('head', [x * (0.1 + (off ? off[0] : 0)), -0.02, 0.17 + (off ? off[1] : 0)], elbow, open), ['b' + s]: one('a' + s, [x * 0.41, 0, 0], tip, open) }; };
  const all = (...o) => settle(Object.assign({}, ...o)), run = (v, a, only) => ({ run_: [0, 0, 0, v, a, only] });
  const down = x => { const F = x > 0 ? 'L' : 'R', B = x > 0 ? 'R' : 'L'; return all(pipe([0, 3.2, -0.05], [0, 2.1, -0.1], [0.02 * x, 1.35, -0.5], [0.03 * x, 1.0, 0.1]), run(0, 1.2, 1), reach(F, [0.52 * x, 0.62, 0.5], [0.44 * x, 0.1, 0.95], [-0.7 * x, 0.3, 1]), reach(B, [-0.45 * x, 1.05, 0.5], [-0.3 * x, 0.6, 0.85], [0.6 * x, -0.3, 1]), { ['lamp' + F]: [0.3 * x, 1.17, 0.12, 8, 10 * x, 0], ['lamp' + B]: [-0.24 * x, 1.24, 0.18, 12, -5 * x, 0] }); };
  const parked = { lampL: [0.6, 0.74, 1.5, 0, 0, 0], lampR: [-0.63, 0.6, 1.56, 26, -8, 14] };
  const RP = {
    /* on the ice, its engine running. run is [metres a second, turns of the auger a second, 1: only the pipe is there] */
    rink: all(tucked, parked, run(0, 0.35, 0), { head: [0, 0.27, 1.56, 0, 0, 0], lid_: [-3, 0, 0] }),
    drive: all(tucked, parked, run(1.6, 1.6, 0), { head: [0, 0.25, 1.56, 0, 0, 0], body_: [-1.2, 0, 0], lid_: [-6, 0, 0] }),
    /* on the roof, beside the chimney, whose mouth is at -0.25, 2.98, 2.17 here: the pipe comes up out of the open tank and over the edge, the auger holds on to the rim, the lights have left their sockets and look down it */
    roof: all(tucked, pipe([0, 1.3, 0.35], [0, 1.5, 2.0], [0.75, 4.6, 1.5], [-0.03, 3.42, 2.1]), run(0, 0.7, 0), reach('L', [0.34, 3.1, 2.2], [0.5, 2.5, 2.2], [0.485, 0.875, 0]), reach('R', [-0.46, 3.74, 1.95], [-0.96, 3.36, 1.7], [0.485, 0.875, 0]), { lampL: [0.33, 3.5, 1.85, 60, 20, 0], lampR: [-0.22, 3.84, 1.8, 66, -30, 0], lid_: [-24, 0, 0], seat_: [0, 0, 0, 0, -0.05, 0] }),
    /* down the chimney, in the fire: the pipe comes down, bends back, and looks out at you. One arm has reached the hearth */
    chimney: down(1), chimneyB: Object.assign(down(-1), { hidden: true }),
    /* and back up it: only two lights under the stones, and the ends of the auger */
    lintel: all(pipe([0, 3.4, -0.05], [0, 2.6, -0.1], [0, 2.1, -0.3], [0, 1.72, -0.1]), run(0, 0.5, 1), reach('L', [0.22, 1.3, 0.1], [0.12, 0.8, 0.2], [-1, 0, 0.6]), reach('R', [-0.22, 1.3, 0.1], [-0.12, 0.85, 0.2], [1, 0, 0.6]), { lampL: [0.17, 1.42, 0.12, 24, 0, 0], lampR: [-0.17, 1.44, 0.12, 24, 0, 0] }),
    recoil: all(pipe([0, 3.4, -0.05], [0, 2.4, -0.1], [-0.05, 1.7, -0.6], [-0.08, 1.45, -0.1]), run(0, -1.6, 1), reach('L', [0.4, 1.45, 0.3], [0.2, 1.3, 0.65], [0, -1, 0.4]), reach('R', [-0.5, 1.35, 0.25], [-0.25, 1.1, 0.6], [0, -1, 0.4]), { lampL: [0.16, 1.7, -0.05, -20, 30, 0], lampR: [-0.28, 1.62, -0.02, -14, -34, 0] }),
    /* open, in your face */
    lunge: all(pipe([0, 3.2, -1.6], [0, 2.9, -0.9], [0, 2.1, -0.9], [0, 1.62, 0]), run(0, 0.22, 1), reach('L', [0.4, 1.34, 0.36], [0.2, 1.02, 0.66], [-0.9, 0.35, 0.3], [0.06, -0.06]), reach('R', [-0.38, 1.26, 0.38], [-0.1, 1.06, 0.72], [0.9, 0.35, 0.3], [0.06, -0.06]), { lampL: [0.24, 1.99, 0.1, 10, 4, 0], lampR: [-0.36, 1.68, 0.18, 4, -8, 14] })
  };
  /* for the jumpscare: it hangs there between its two lights; then all of it comes round your face */
  RP.hang = Object.assign(all(pipe([0, 3.4, -1.1], [0, 3.0, -0.4], [0, 2.5, 0.0], [0, 1.9, 0]), run(0, 0.22, 1), reach('L', [0.34, 1.6, 0.16], [0.36, 1.12, 0.1], [-1, 0, 0.5], [0.06, -0.06]), reach('R', [-0.3, 1.52, 0.2], [-0.42, 1.08, 0.3], [1, 0, 0.5], [0.06, -0.06]), { lampL: [0.26, 2.1, 0.12, 6, 4, 0], lampR: [-0.34, 1.74, 0.2, 4, -8, 14] }), { hidden: true });
  RP.bite = Object.assign(all(pipe([0, 2.6, -2], [0, 2.4, -1.4], [0, 2.0, -0.9], [0, 1.62, 0]), run(0, 0.22, 1), reach('L', [0.6, 1.74, 0.3], [0.5, 1.68, 0.8], [-1, -0.3, 0.1], [0.12, -0.14]), reach('R', [-0.6, 1.5, 0.3], [-0.5, 1.56, 0.8], [1, 0.3, 0.1], [0.12, -0.14]), { lampL: [0.42, 2.02, 0.3, 0, -20, 0], lampR: [-0.5, 1.4, 0.35, 0, 20, 0] }), { hidden: true });

  const SPIN = ['pL', 'qL', 'pR', 'qR'], WHEELS = ['wheelFL', 'wheelFR', 'wheelBL', 'wheelBR'];
  N.figure('resurfacer', {
    name: 'The Resurfacer', line: 'The ice machine from the rink, with nobody driving it.', build: buildResurfacer, poses: RP, rest: 'rink', tall: 2.15, wide: 4, face: ['head', [0, 0, 0.1]],
    names: { rink: 'On the ice', drive: 'Driving', roof: 'On the roof', chimney: 'In the chimney', lintel: 'Under the stones', recoil: 'Backing out', lunge: 'Open', crawl: 'Climbing down' },
    /* crawl: one arm holds, the other lets go and falls on the next stone */
    clips: { crawl: { len: 2.6, loop: true, keys: [[0, 'chimney'], [0.8, 'chimney'], [1.12, 'chimneyB', 'inOutQuad'], [2.1, 'chimneyB'], [2.42, 'chimney', 'inOutQuad']] } },
    scare: takeIce, scareSecs: 1.2, scareDark: 0.15, scareStill: 0.58, scream: ['night.scream.resurfacer', { secs: 1.2 }],
    idle(m, t) {
      const dt = clamp(t - (m.last === undefined ? t : m.last), 0, 0.1), no = m.rig.no, r = m.T[no.run], only = r[2] > 0.5, held = m.t < (m.held || 0), k = held ? 0 : 1; m.last = t;
      /* its wheels turn as fast as it really moves; without a road, as fast as the pose says */
      const a = m.rot[1] * RAD, go = m.was ? (m.at[0] - m.was[0]) * Math.sin(a) + (m.at[2] - m.was[2]) * Math.cos(a) : 0, far = m.was ? Math.abs(m.at[0] - m.was[0]) + Math.abs(m.at[2] - m.was[2]) : 9; if (!m.was) m.was = [0, 0, 0]; m.was[0] = m.at[0]; m.was[2] = m.at[2];
      const v = dt > 0 && far < 0.4 && Math.abs(go) > 1e-5 ? go / dt : r[0]; m.pace = (m.pace || 0) + (clamp(Math.abs(v) / 1.6, 0, 1) - (m.pace || 0)) * Math.min(1, dt * 3);
      m.rolled = (m.rolled + dt * v / 0.36 * DEG) % 360; m.turns = (m.turns + dt * (r[1] + m.pace * 1.2) * 360) % 360;
      for (const j of SPIN) m.add(j, m.turns, 0, 0); m.add('gullet', 0, 0, m.turns * 2); if (!only) for (const j of WHEELS) m.add(j, m.rolled, 0, 0);
      if (!only) {
        /* the engine shakes it; the lid chews, slowly; the wheel turns by itself, stops, and turns back; the seat gives a little, as if somebody sat up */
        const e = wave(t * 9, 3) * 0.35 + wave(t * 21, 5) * 0.2, c = (t % 5.2) / 5.2, bite = c < 0.5 ? Math.sin(c * Math.PI) : c < 0.56 ? 1 - (c - 0.5) / 0.06 * 1.25 : c < 0.62 ? -0.25 + (c - 0.56) / 0.06 * 0.25 : 0;
        m.add('body', e * 0.5, 0, e, 0, wave(t * 23, 6) * 0.003, 0); m.add('lid', -bite * 6 + e, 0, 0); m.add('helm', 0, 0, servo(t, 51, 0.28, 0.5) * 70 + e * 3); m.add('seat', servo(t, 52, 0.2, 0.3) * 3, servo(t, 53, 0.22, 0.35) * 14, 0, 0, -tick(t, 54, 4.1, 0.5) * 0.035, 0); m.add('rag', wave(t * 1.3, 9) * 3 - m.pace * 10, 0, 0);
      }
      /* the pipe is never still, and what is at its end is always a little behind */
      const n = only ? 1 : m.name === 'roof' ? 0.5 : 0; if (n * k) { for (let i = 0; i < NECK; i++) m.add('n' + i, wave(t * 0.5 - i * 0.35, 60) * 2.6 * n, wave(t * 0.42 - i * 0.4, 61) * 3 * n, 0); m.add('head', servo(t, 62, 0.45, 0.12) * 7 * n, servo(t, 63, 0.4, 0.12) * 12 * n, servo(t, 64, 0.3, 0.12) * 9 * n); }
      if (n * k) for (const q of ['L', 'R']) { const x = side(q), g = tick(t, x > 0 ? 65 : 66, 2.3, 0.3); m.add('a' + q, 0, wave(t * 0.7, x > 0 ? 67 : 68) * 4 * n, x * g * 7 * n); m.add('b' + q, 0, -x * (wave(t * 0.6, x > 0 ? 69 : 70) * 6 + g * 16) * n, 0); m.add('lamp' + q, servo(t - x * 0.1, 71, 0.5, 0.1) * 10 * n, servo(t - x * 0.12, 72, 0.45, 0.1) * 16 * n, 0, 0, wave(t * 0.8, x > 0 ? 73 : 74) * 0.03 * n, 0); }
      m.glowing = held ? m.lamp : clamp((only ? 1 : 0.78 + m.pace * 0.22) * (1 - tick(t, 75, 6.1, 0.1) * 0.5 - tick(t, 76, 4.3, 0.05) * 0.4), 0, 1);
    }
  });
  /* Two lights come on in the dark, both at once, and they light what is between them from below: the end of the pipe, and its arms. It is on its way already. It turns up, and
     there are the teeth; what is left is the throat, with the screw turning in it */
  function takeIce(cx) {
    const m = cx.model, still = cx.still, t = still ? cx.u * cx.secs : cx.t, e = cx.eye, d = cx.dir, B = 0.36, C = 0.8, k = clamp((t - 0.03) / (B - 0.03), 0, 1), z = clamp((t - C) / 0.36, 0, 1), far = clamp(cx.far, 1.9, 2.2), w = still ? 0 : 1, q = k * k * (1.4 - 0.4 * k), lit = still ? 1 : clamp(t / 0.05, 0, 1);
    if (t < 0.17) pose(m, 'hang', 0); else if (t < C - 0.02) pose(m, 'lunge', 0.2, { ease: 'inOutQuad' }); else pose(m, 'bite', 0.14, { ease: 'inCubic' });
    m.held = m.t + 0.1; m.lamp = lit * (1 - z * 0.3); m.rot[2] = still ? 0 : wave(t * 2.2, 4) * 6 * q * (1 - z);
    const a = Math.max(0, t - B); cx.place(1, 0, 0); m.step(0); faceAt(cx, lerp(far, lerp(0.74 - a * 0.5, 0.025, z * z * (3 - 2 * z)), q), wave(t * 2.3, 3) * 0.03 * w * (1 - z) * q, lerp(0.02, -0.08 * (1 - z), q) + wave(t * 2.1, 9) * 0.025 * w * q * (1 - z));
    const f = cx.face(P3), L = cx.light; cx.cam.lookAt([lerp(f[0], e[0] + d[0], 0.35 * (1 - z)), f[1] + 0.05 * (1 - z), lerp(f[2], e[2] + d[2], 0.35 * (1 - z))]); cx.cam.roll = 11 * q * (1 - z) + 4 * cx.jolt(t - B);
    /* the light is theirs until it is here: before its mouth, and lower. Then it is where your chin is */
    const near = lerp(0.62, 0.06, q), D = Math.max(0.06, (f[0] - e[0]) * d[0] + (f[2] - e[2]) * d[2] - near); L.flick = 0; L.reach = lerp(1.5, 1.1, q); L.warm = 0.55; L.at[0] = e[0] + d[0] * lerp(D, 0.06, q); L.at[1] = lerp(f[1] - 0.5, e[1] - 0.42 * (1 - z * 0.8), q); L.at[2] = e[2] + d[2] * lerp(D, 0.06, q); L.power = lit * lerp(0.62, 0.5, q) * (1 - z * 0.8);
    if (k >= 1) cx.shake(0.12);
  }
})();
