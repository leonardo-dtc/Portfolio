'use strict';
/* v6 · night-figures-a.js: two of Night Shift's four figures, the Backup and the Case. Built on night-gl.js (its header is the
   contract). Seen in dev/figures.html. Nothing here draws or runs by itself.

   THE BACKUP (id 'backup'), his goalie gear with nobody in it. Where to stand it:
     net   in the crease, low, both gloves out          ice    down on one pad, half butterfly (clip: shuffle)
     path  far off, upright, as if it hung on a hook     glass  at the window: the PANE is the plane z = +0.50 in front of it; clips: drag, knock
     peek  only the mask leans round an edge, on its own RIGHT: stand it 0.3 m past the opening's edge and 0.5 m behind the pane (the set's 'edge')
     back  the beam has it: it hides the cage            couch  sits: its feet are at 0, 0, 0, the seat behind them (0.5 m high, z -0.1 to -0.8)
     asleep  the morning: slumped on the ground against something at z = -0.30      lunge  the jumpscare
     clips: walk (upright, 1.1 s for 0.42 m), shuffle (1.5 s for 0.60 m), drag, knock
   THE CASE (id 'case'), a viola case. On the TABLE: shut, ajar, listen, open (it lies 1.0 m long in x, 0.5 m deep in z, what it stands on is y = 0,
     its front to the player). On the FLOOR, on end on four bows: stand, lean, gape (open), lunge (the jumpscare's).
     Clips: walk (1.0 s for 0.36 m), gnaw (on the table, the lid working at the latches).
     Where it hides (night-set.js, 3): climb (on end on the table, its legs going up to the rafters) · beam (flat under a beam, y = 0 is its underside) ·
     behind (on the floor, drawn up small behind something thin) · tree (hung in the branches of a fir) · chimney (round the edge of one, on a roof) · net (low, behind a goal).
   V6.night.maskMesh(): the mask alone, a Mesh, its middle at 0, 0, 0 and its front to +z. For the window's edge, a shelf, a hook. */
(function () {
  if (!window.V6 || !window.V6.night || !window.V6.night.gl) return;      // the engine didn't come: there is no 3D picture this time
  const V6 = window.V6, N = V6.night, G = N.gl, RAD = Math.PI / 180, DEG = 180 / Math.PI, { sin, cos, abs, min, max, floor, hypot, PI, sign } = Math;
  const clamp = G.clamp, lerp = G.lerp, smooth = x => x * x * (3 - 2 * x), SIDES = [['L', 1], ['R', -1]];

  /* ---------------------------------------------------------------- poses with the feet on the ground
     bake() turns "this foot stands there, that glove faces so" into plain joint angles, once, when the file loads.
     A pose may say   put: { footL: [[x, y, z], pole, keep] }        the two joints above it bend until it is there
                      aim: { handL: [rx, ry, rz] }                    how a joint is turned in the figure's space, whatever is above it
                      drag: [x, z, the way the blade points]          the stick's heel on the ground, in that direction from the hand */
  const mat = (rx, ry, rz) => { const a = rx * RAD, b = ry * RAD, c = rz * RAD, sx = sin(a), cx = cos(a), sy = sin(b), cy = cos(b), sz = sin(c), cz = cos(c); return [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz, -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz, sy * cx, -sx, cy * cx]; };   // columns, turned z, then x, then y
  const mm = (a, b) => { const o = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push(a[r] * b[c * 3] + a[r + 3] * b[c * 3 + 1] + a[r + 6] * b[c * 3 + 2]); return o; };
  const tr = a => [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]], mv = (a, v) => [a[0] * v[0] + a[3] * v[1] + a[6] * v[2], a[1] * v[0] + a[4] * v[1] + a[7] * v[2], a[2] * v[0] + a[5] * v[1] + a[8] * v[2]];
  const angles = m => { const s = clamp(-m[7], -1, 1); return abs(s) > 0.9999 ? [Math.asin(s) * DEG, Math.atan2(-m[2], m[0]) * DEG, 0] : [Math.asin(s) * DEG, Math.atan2(m[6], m[8]) * DEG, Math.atan2(m[1], m[4]) * DEG]; };
  const unit = v => { const l = hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function bake(table, poses, stickLength) {
    const m = G.rig(table).model({ poses }), names = m.rig.names, par = m.rig.par, rest = m.rig.restT, r3 = w => [w[0], w[1], w[2], w[4], w[5], w[6], w[8], w[9], w[10]];
    for (const k in poses) {
      const p = poses[k], put = p.put || {}, aim = p.aim || {}, was = { hidden: p.hidden }; delete p.put; delete p.aim; const drag = p.drag; delete p.drag;
      m.set(k); for (const e in put) m.reach(e, put[e][0], { pole: put[e][1], keep: !!put[e][2], secs: 0 }); m.step(0); for (const e in put) m.reach(e, null, { secs: 0 });
      const W = [], O = [], out = {};
      names.forEach((n, i) => {
        const w = m.W[i], q = par[i], pw = q >= 0 ? r3(m.W[q]) : null, d = pw ? mv(tr(pw), [w[12] - m.W[q][12], w[13] - m.W[q][13], w[14] - m.W[q][14]]) : [w[12], w[13], w[14]];
        let L = pw ? mm(tr(pw), r3(w)) : r3(w); O[i] = pw ? mv(W[q], d).map((v, j) => v + O[q][j]) : d;
        if (aim[n]) L = pw ? mm(tr(W[q]), mat(...aim[n])) : mat(...aim[n]);
        if (n === 'stick' && drag) { const h = O[i][1] - 0.03, l = Math.sqrt(max(0, stickLength * stickLength - h * h)), a = unit([drag[0], 0, drag[1]]), y = unit([-a[0] * l, h, -a[2] * l]), f = [sin(drag[2] * RAD), 0, cos(drag[2] * RAD)], x = unit(cross(y, f)), z = cross(x, y); L = mm(tr(W[q]), [...x, ...y, ...z]); }
        W[i] = pw ? mm(W[q], L) : L; const e = angles(L), t = d.map((v, j) => v - rest[i][j]); if (e.concat(t).some(v => abs(v) > 1e-4)) out[n] = e.concat(t).map(v => Math.round(v * 1e4) / 1e4);
      });
      poses[k] = was.hidden ? Object.assign(out, { hidden: true }) : out;
    }
    return poses;
  }
  /** a value that stands still, and then is suddenly somewhere else: nothing that lives moves like this */
  const tick = (t, every, seed, quick) => { const s = t / every, i = floor(s), late = G.hash(i, seed + 5) * 0.5, k = clamp((s - i - late) * every / (quick || 0.07), 0, 1); return lerp(G.hash(i - 1, seed), G.hash(i, seed), k * k * (3 - 2 * k)) * 2 - 1; };
  /** a skin over rows of points, bottom row first, each row going round to the right; skip(row, column) leaves a cell out */
  const skin = (rows, round, skip) => { const m = G.mesh(), n = rows[0].length; for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < (round ? n : n - 1); i++) { const k = (i + 1) % n; if (skip && skip(j, i)) continue; m.add(G.quad(rows[j][i], rows[j][k], rows[j + 1][k], rows[j + 1][i])); } return m; };

  /* =========================================================== THE BACKUP */
  /* marks of pucks and posts: short black strokes, most of them across, thick where most shots land */
  const scuffs = (t, ink, r, n, x, y, sx, sy, a, len) => { for (let i = 0; i < n; i++) { const X = x + (r() + r() + r() - 1.5) * sx, Y = y + (r() + r() + r() - 1.5) * sy, g = (a + (r() - 0.5) * 70) * RAD, l = 1 + r() * r() * (len || 9), k = r(); t.line(X, Y, X + cos(g) * l, Y + sin(g) * l, k < 0.42 ? ink('dark', 1.5) : ink(null, k < 0.75 ? 0.36 : 0.58)); } };
  const smudge = (t, ink, r, n, x, y, sx, sy) => { for (let i = 0; i < n; i++) { const X = floor(x + (r() - 0.5) * sx), Y = floor(y + (r() - 0.5) * sy), w = 2 + r() * 5, h = 1 + r() * 2; for (let b = -h; b <= h; b++) for (let c = -w; c <= w; c++) if ((c + b) % 2 === 0 && c * c / w / w + b * b / h / h < 1 && r() < 0.8) t.p(X + c, Y + b, ink(null, 0.62)); } };
  const dashes = (t, x0, y0, x1, y1, c) => { const n = max(abs(x1 - x0), abs(y1 - y0)); for (let i = 0; i <= n; i++) if (i % 4 < 3) t.p(Math.round(lerp(x0, x1, i / n)), Math.round(lerp(y0, y1, i / n)), c); };
  function padFace(name, seed, out) {              // 128 texels a metre; the middle at x 32, the knee joint at y 54. out: which side is the outer one
    G.tex(name, 64, 128, (t, ink) => {
      const r = V6.rng(seed), X = x => (out > 0 ? x : 64 - x), line = ink(null, 0.55), low = ink(null, 0.78);
      for (let y = 88; y < 128; y++) for (let x = 0; x < 64; x++) if (r() < (y - 84) / 70) t.p(x, y, low);                                              // wet and grey at the foot
      smudge(t, ink, r, 16, 32, 62, 30, 80);
      dashes(t, 17, 6, 17, 118, line); dashes(t, 47, 6, 47, 118, line);                                                                                 // the seams
      dashes(t, X(18), 12, X(46), 34, line); dashes(t, X(46), 34, X(18), 52, line); dashes(t, X(18), 52, X(46), 76, line); dashes(t, X(46), 76, X(18), 92, line); dashes(t, X(30), 9, X(30), 40, line);
      t.hl(14, 98, 37, ink(null, 0.42)); t.hl(14, 99, 37, ink(null, 1.2)); t.hl(14, 47, 37, low); dashes(t, 20, 112, 44, 112, line); dashes(t, 20, 106, 44, 106, line);
      scuffs(t, ink, r, 74, 31, 64, 15, 40, -62 * out, 8); scuffs(t, ink, r, 22, 36, 34, 13, 26, -40 * out, 6); scuffs(t, ink, r, 20, 32, 104, 16, 14, 10, 6);
      t.r(X(45) - 1, 60, 3, 26, ink('dark', 1.2)); for (let y = 61; y < 86; y += 5) t.r(X(45), y, 1, 3, ink(null, 0.5));                                // a dark strip where a word would be
    });
  }
  padFace('bk-padL', 31, 1); padFace('bk-padR', 57, -1);
  G.tex('bk-white', 64, 64, (t, ink) => { const r = V6.rng(8); smudge(t, ink, r, 12, 32, 32, 60, 60); scuffs(t, ink, r, 40, 32, 32, 34, 34, -50, 7); dashes(t, 0, 20, 63, 20, ink(null, 0.6)); dashes(t, 0, 52, 63, 52, ink(null, 0.6)); });
  G.tex('bk-board', 64, 64, (t, ink) => {           // the blocker, 128 a metre, its middle at 32, 26
    const r = V6.rng(23), l = ink(null, 0.5); smudge(t, ink, r, 10, 32, 28, 26, 44); dashes(t, 20, 4, 44, 48, l); dashes(t, 44, 6, 20, 40, l); dashes(t, 20, 26, 45, 22, l); dashes(t, 20, 2, 20, 52, l); dashes(t, 44, 2, 44, 52, l);
    scuffs(t, ink, r, 58, 32, 26, 14, 26, -48, 9); t.ell(24, 40, 3, 3, ink('dark', 1.2)); t.ell(24, 40, 1, 1, ink(null, 1)); });
  G.tex('bk-mitt', 64, 64, (t, ink) => { const r = V6.rng(77), l = ink(null, 0.46); for (const x of [18, 24, 30, 36]) dashes(t, x, 10, x + 1, 46, l); dashes(t, 12, 16, 52, 12, l); scuffs(t, ink, r, 46, 32, 28, 22, 24, -30, 7); smudge(t, ink, r, 9, 32, 30, 50, 40); });
  G.tex('bk-net', 16, 16, (t, ink) => { t.r(0, 0, 16, 16, G.hole); for (let i = -16; i < 16; i += 5) { t.line(i, 0, i + 15, 15, ink('dark', 1.7)); t.line(i + 15, 0, i, 15, ink('dark', 1.7)); } });
  G.tex('bk-black', 64, 64, (t, ink) => { const r = V6.rng(3); for (let i = 0; i < 13; i++) { const x = r() * 64, y = r() * 64, l = 8 + r() * 20, d = (r() - 0.5) * 9; t.line(x, y, x + d, y + l, ink(null, 1.75)); t.line(x + 1, y + 1, x + d + 1, y + l, ink(null, 0.4)); } for (let i = 0; i < 9; i++) t.p(r() * 64, r() * 64, ink('bone', 0.16)); });
  /* the jersey's front, 96 a metre, its middle at 64, y 0.70 at 100: folds, and the holes and thread where the crest was picked off */
  G.tex('bk-front', 128, 128, (t, ink) => {
    const r = V6.rng(14), th = ink('bone', 0.62), old = ink(null, 0.45);
    for (const [x, y, d, l] of [[40, 24, 9, 44], [88, 24, -9, 40], [52, 60, -4, 38], [78, 58, 5, 40], [34, 62, 3, 34], [96, 66, -3, 32], [64, 74, 1, 26]]) { t.line(x, y, x + d, y + l, ink(null, 1.9)); t.line(x + 1, y + 2, x + d + 1, y + l + 2, old); }
    const S = [[50, 40], [78, 40], [78, 58], [73, 68], [64, 74], [55, 68], [50, 58]]; for (let y = 41; y < 72; y++) { const w = y < 58 ? 14 : 14 - (y - 58) * 0.9; t.hl(64 - w, y, w * 2, old); }
    S.forEach((p, i) => { const q = S[(i + 1) % S.length], n = max(abs(q[0] - p[0]), abs(q[1] - p[1])); for (let k = 0; k <= n; k++) if (k % 3 && r() < 0.82) t.p(Math.round(lerp(p[0], q[0], k / n)), Math.round(lerp(p[1], q[1], k / n)), th); });
    t.line(72, 66, 75, 77, th); t.line(75, 77, 73, 83, th); t.line(54, 66, 52, 72, th); });
  G.tex('bk-behind', 128, 128, (t, ink) => { for (const [x, y, d, l] of [[36, 24, 8, 46], [92, 26, -9, 40], [44, 70, -3, 30], [86, 72, 4, 28]]) { t.line(x, y, x + d, y + l, ink(null, 1.9)); t.line(x + 1, y + 2, x + d + 1, y + l + 2, ink(null, 0.45)); }
    const n = ink('bone', 0.95), e = ink('groton', 1.15); for (const [x, y, w, h] of [[57, 32, 13, 42], [69, 36, 8, 8], [49, 68, 29, 8]]) t.r(x - 1, y - 1, w + 2, h + 2, e); for (const [x, y, w, h] of [[58, 33, 11, 40], [68, 37, 8, 6], [50, 69, 27, 6]]) t.r(x, y, w, h, n); const r = V6.rng(6); for (let i = 0; i < 7; i++) { const x = 56 + r() * 12, y = 34 + r() * 38; t.line(x, y, x + 2 + r() * 4, y + 1 + r() * 2, ink(null, 1.4)); } });
  /* the mask, 256 a metre: from the front the middle is at 64, 64; from the side the middle is at 64, too */
  const rub = (t, ink, x, y, w, h) => { const r = V6.rng(x * 7 + y); t.rr(x, y, w, h, ink('tape', 1.05)); for (let i = 2; i < w - 1; i += 3) t.vl(x + i, y + 1, h - 2, ink('tape', 0.8)); for (let i = 0; i < w; i++) { if (r() < 0.5) t.p(x + i, y + h - 1, ink('tape', 0.6)); if (r() < 0.3) t.p(x + i, y, ink('tape', 0.6)); } };
  G.tex('bk-mask', 128, 128, (t, ink) => {
    const r = V6.rng(41), hole = ink('ink', 1), g = ink(null, 0.62); scuffs(t, ink, r, 26, 64, 38, 50, 40, -35, 9); smudge(t, ink, r, 6, 64, 40, 80, 50);
    for (const x of [-1, 1]) { t.ell(64 + x * 12, 23, 2, 2, hole); t.r(64 + x * 12 - 2, 22, 5, 3, hole); t.ell(64 + x * 30, 34, 1, 2, hole); t.r(64 + x * 30 - 1, 33, 3, 3, hole); }                    // four of the six holes in the dome
    rub(t, ink, 55, 2, 17, 9); t.hl(30, 46, 68, ink(null, 0.7)); for (const x of [52, 76]) { t.r(x - 2, 43, 5, 6, ink('steel', 1.1)); t.p(x, 45, ink('ink', 1)); }                 // tape on the crown; two clips hold the cage
    t.line(82, 6, 86, 18, g); t.line(86, 18, 83, 26, g); t.line(86, 18, 91, 22, g); t.line(83, 26, 85, 33, ink('ink', 1));                                                         // a crack
    for (let i = 0; i < 30; i++) t.p(40 + r() * 48, 88 + r() * 14, ink(null, 0.55)); });
  G.tex('bk-side', 128, 128, (t, ink) => { const r = V6.rng(19); scuffs(t, ink, r, 24, 60, 50, 60, 50, 20, 9); smudge(t, ink, r, 5, 64, 56, 70, 50); rub(t, ink, 66, 22, 22, 10); t.ell(60, 24, 3, 2, ink('ink', 1)); t.ell(76, 62, 3, 3, ink('ink', 1)); t.ell(52, 66, 2, 2, ink('ink', 1)); t.r(86, 60, 5, 5, ink('steel', 1.1)); t.p(88, 62, ink('ink', 1)); });

  /* the shell: rows of points round the head. y at the front, the side, and the back; half as wide; how far forward, how far back; pull: a pointed chin */
  const AZ = [-180, -155, -130, -102, -78, -59, -40, -20, 0, 20, 40, 59, 78, 102, 130, 155], SHELL = [
    [-0.138, -0.062, -0.030, 0.108, 0.120, 0.112, 1.5], [-0.100, -0.036, -0.008, 0.120, 0.143, 0.134, 1.28], [-0.046, 0.002, 0.030, 0.131, 0.146, 0.147, 1.06], [0.006, 0.034, 0.062, 0.136, 0.150, 0.152, 1], [0.052, 0.066, 0.092, 0.139, 0.158, 0.154, 1],
    [0.070, 0.086, 0.110, 0.141, 0.166, 0.154, 1], [0.122, 0.132, 0.144, 0.133, 0.152, 0.144, 1], [0.170, 0.174, 0.178, 0.114, 0.124, 0.122, 1], [0.206, 0.207, 0.208, 0.082, 0.086, 0.088, 1], [0.227, 0.227, 0.227, 0.043, 0.044, 0.047, 1], [0.233, 0.233, 0.233, 0.0005, 0.0005, 0.0005, 1]];
  const shellAt = (r, a, off) => { const s = sin(a * RAD), c = cos(a * RAD), q = s * s; return [sign(s) * Math.pow(abs(s), r[6]) * max(0, r[3] - off), (c > 0 ? lerp(r[0], r[1], q) : lerp(r[2], r[1], q)) - (r[3] < 0.05 ? off : 0), c * max(0, (c > 0 ? r[4] : r[5]) - off)]; };
  const OPEN = (j, i) => (j >= 1 && j <= 3 && i >= 5 && i <= 10) || (j === 2 && (i === 2 || i === 13));                    // the face, and the two slots behind the ears
  const BACKLOW = (j, i) => j === 0 && (i < 3 || i > 12);
  function mask() {
    const rows = o => SHELL.map(r => AZ.map(a => shellAt(r, a, o))), A = rows(0), B = rows(0.011), out = G.mesh(), skip = (j, i) => OPEN(j, i) || BACKLOW(j, i);
    out.add(skin(A, true, skip).smooth(42).paint('bone', 1.06, { gloss: 0.32 }));
    out.tex('bk-mask', { map: 'z', px: 256, at: [64, 64], only: (x, y, z, nx, ny, nz) => nz > 0.45 || (ny > 0.55 && z > -0.05) }).tex('bk-side', { map: 'x', px: 256, at: [64, 64], only: (x, y, z, nx, ny, nz) => !(nz > 0.45 || (ny > 0.55 && z > -0.05)) });
    out.tint((x, y, z) => (y < -0.06 ? 0.86 : 1) * (z < -0.06 ? 0.88 : 1));
    out.add(skin(B, true, skip).inside().paint('ink', 1, { edge: false }));
    const rim = (a, b, c, d) => out.add(G.quad(a, b, c, d).paint('bone', 0.8));                                              // the edge of the opening has thickness, and it is what the light finds
    for (let i = 5; i <= 10; i++) { rim(A[1][i], A[1][i + 1], B[1][i + 1], B[1][i]); rim(B[4][i], B[4][i + 1], A[4][i + 1], A[4][i]); } for (let j = 1; j <= 3; j++) { rim(A[j][5], B[j][5], B[j + 1][5], A[j + 1][5]); rim(B[j][11], A[j][11], A[j + 1][11], B[j + 1][11]); }
    out.add(skin([1, 2, 3, 4].map(j => [5, 6, 7, 8, 9, 10, 11].map(i => { const p = shellAt(SHELL[j], AZ[i], 0.034); return [p[0] * (i === 5 || i === 11 ? 1.2 : 1), p[1] + (j === 4 ? 0.03 : j === 1 ? -0.02 : 0), p[2]]; }))).paint('ink', 1, { edge: false }));      // nothing: it is black in any light
    /* the cage: a frame, bars across, bars down. Two of them have been pushed apart, from the inside */
    const Z = (x, y) => 0.176 - 6.2 * x * x - 2.2 * (y + 0.01) * (y + 0.01), at = (x, y, d) => [x, y, Z(x, y) + (d || 0)], C = G.mesh(), bar = (p, r, o) => C.add(G.tube(p, r || 0.0044, 4, Object.assign({ open: true, flat: true }, o)));
    bar([at(-0.122, 0.052), at(-0.07, 0.06), at(0, 0.064), at(0.07, 0.06), at(0.122, 0.052), at(0.121, 0.0), at(0.104, -0.05), at(0.07, -0.088), at(0, -0.112), at(-0.07, -0.088), at(-0.104, -0.05), at(-0.121, 0.0)], 0.0056, { closed: true });
    for (const [y, w] of [[0.020, 0.121], [-0.022, 0.114], [-0.064, 0.094]]) bar([-1, -0.5, 0, 0.5, 1].map(k => at(k * w, y, 0.003)));
    for (const [x, top, low, push, d] of [[-0.086, 0.058, -0.070, 0, 0], [-0.044, 0.062, -0.098, -0.020, 0.012], [0.004, 0.064, -0.111, 0.017, 0.016], [0.046, 0.062, -0.097, 0, 0], [0.086, 0.058, -0.070, 0, 0]]) bar([0, 0.28, 0.5, 0.74, 1].map((k, i) => at(x + push * [0, 0.8, 1, 0.5, 0][i], lerp(top, low, k), d * [0, 0.8, 1, 0.4, 0][i])));
    out.add(C.paint('steel', 1.35, { gloss: 0.7 }));
    for (const s of [-1, 1]) out.add(G.strap([[s * 0.137, 0.03, -0.02], [s * 0.132, 0.022, -0.07], [s * 0.1, 0.014, -0.118]], 0.022, 0.006, [s, 0, 0]).paint('dark', 1.6));      // the strap over the slot
    return out;
  }
  N.maskMesh = () => mask();

  const BACKUP = {
    hips: [null, 0, 0.98, 0], spine: ['hips', 0, 0.12, 0], chest: ['spine', 0, 0.18, 0], neck: ['chest', 0, 0.2, 0.02], head: ['neck', 0, 0.105, 0.115], throat: ['head', 0, -0.112, 0.128], lace: ['throat', 0.022, -0.132, 0.004],
    armL: ['chest', 0.31, 0.13, 0], foreL: ['armL', 0, -0.39, 0], handL: ['foreL', 0, -0.39, 0], thumbL: ['handL', 0.03, -0.09, 0], armR: ['chest', -0.31, 0.13, 0], foreR: ['armR', 0, -0.39, 0], handR: ['foreR', 0, -0.39, 0], stick: ['handR', 0, -0.1, -0.045],
    legL: ['hips', 0.125, -0.02, 0], shinL: ['legL', 0, -0.42, 0], footL: ['shinL', 0, -0.42, 0], legR: ['hips', -0.125, -0.02, 0], shinR: ['legR', 0, -0.42, 0], footR: ['shinR', 0, -0.42, 0]
  };
  function buildBackup() {
    const R = G.rig(BACKUP), body = 'dark';
    R.on('head', mask());
    /* the guard that hangs from the chin, and its two laces */
    R.on('throat', G.extrude([[-0.056, 0.012], [-0.056, -0.05], [-0.047, -0.1], [-0.024, -0.137], [0.024, -0.137], [0.047, -0.1], [0.056, -0.05], [0.056, 0.012]], 0.009, { bevel: 0.003 }).warp((x, y, z) => [x, y, z - 9 * x * x + 0.01]).paint('bone', 0.98, { gloss: 0.2 }).tex('bk-white', { px: 200, map: 'z' }));
    for (const [x, s] of [[0, 0], [0.012, 1]]) R.on('lace', G.tube([[x, 0.01, 0], [x + 0.006, -0.07, 0.006], [x + 0.024 + s * 0.01, -0.15, 0.004], [x + 0.03 + s * 0.02, -0.215 - s * 0.05, 0]], 0.0042, 3, { flat: true }).paint('bone', 1));

    /* the jersey: wide, square, and hung on nothing. The dark is what you see up inside it */
    const hem = [[0.70, 0.70, 0.45], [0.72, 0.71, 0.46], [0.86, 0.66, 0.42], [0.98, 0.63, 0.40], [1.10, 0.62, 0.40]], top = [[1.10, 0.62, 0.40], [1.24, 0.67, 0.42], [1.36, 0.72, 0.42], [1.44, 0.66, 0.37], [1.50, 0.44, 0.29], [1.525, 0.27, 0.24]], ring = q => q.map(([y, w, d]) => ({ at: [0, y, -0.01], w, d, round: 0.72 }));
    const coat = m => m.paint(body, 1.15).tex('bk-black', { px: 64 }).tex('bk-front', { map: 'z', px: 96, at: [64, 167.2], only: (x, y, z, nx, ny, nz) => nz > 0.35 }).tex('bk-behind', { map: 'z', px: 96, at: [64, 167.2], only: (x, y, z, nx, ny, nz) => nz < -0.35 });
    R.bend(coat(G.loft(ring(hem), 12, { caps: false })), 'hips', 'spine', (x, y) => (y - 0.9) / 0.2); R.bend(coat(G.loft(ring(top), 12, { caps: false })), 'spine', 'chest', (x, y) => (y - 1.12) / 0.14);
    R.on('hips', G.loft([{ at: [0, -0.275, -0.01], w: 0.68, d: 0.43, round: 0.72 }, { at: [0, -0.1, -0.01], w: 0.58, d: 0.35, round: 0.72 }, { at: [0, -0.09, -0.01], w: 0.01, d: 0.01 }], 10, { caps: false }).inside().paint('ink', 1, { edge: false }));
    R.on('chest', G.tube([0, 1, 2, 3, 4, 5, 6, 7].map(i => [sin(i * PI / 4) * 0.13, 0.245 - (cos(i * PI / 4) > 0 ? 0.02 : 0), cos(i * PI / 4) * 0.115 - 0.01]), 0.016, 4, { closed: true }).paint(body, 1.7), G.cyl(0.125, 0.02, 8, { flat: true }).move(0, 0.225, -0.01).paint('ink', 1, { edge: false }));

    for (const [s, k] of SIDES) {
      /* sleeve: two red stripes above the glove, and the end of it is empty */
      const a = R.rest('arm' + s), q = [[0.1, 0.03, 0.04], [0.085, 0.13, 0.16], [0.055, 0.215, 0.235], [-0.04, 0.245, 0.255], [-0.18, 0.225, 0.235], [-0.33, 0.205, 0.225], [-0.43, 0.205, 0.22], [-0.48, 0.205, 0.215], [-0.525, 0.202, 0.212], [-0.575, 0.2, 0.21], [-0.70, 0.205, 0.21]];
      const sleeve = G.loft(q.slice().reverse().map(([y, w, d]) => ({ at: [a[0] + (y > 0.05 ? -k * 0.03 : 0), a[1] + y, 0], w, d, round: 0.85 })), 8, { caps: false }), rel = y => y - a[1];
      sleeve.paint(body, 1.15).tex('bk-black', { px: 64 }); for (const [lo, hi] of [[-0.48, -0.43], [-0.575, -0.525]]) sleeve.paint('groton', 1.35, { only: (x, y) => rel(y) > lo && rel(y) < hi }).tex(null, { only: (x, y) => rel(y) > lo && rel(y) < hi });
      R.bend(sleeve, 'arm' + s, 'fore' + s, (x, y) => (-rel(y) - 0.32) / 0.14); R.on('fore' + s, G.loft([{ at: [0, -0.31, 0], w: 0.196, d: 0.2 }, { at: [0, -0.22, 0], w: 0.12, d: 0.12 }, { at: [0, -0.21, 0], w: 0.01, d: 0.01 }], 8, { caps: false }).inside().paint('ink', 1, { edge: false }));

      /* pants to the knee, open below; then nothing but the straps of the pads, done up round no leg */
      R.on('leg' + s, G.loft([{ at: [0, -0.34, 0], w: 0.25, d: 0.27, round: 0.7 }, { at: [0, -0.2, 0], w: 0.27, d: 0.28, round: 0.7 }, { at: [0, 0.03, 0], w: 0.24, d: 0.26 }], 8, { caps: false }).paint(body, 0.95).tex('bk-black', { px: 64 }), G.loft([{ at: [0, -0.34, 0], w: 0.24, d: 0.26, round: 0.7 }, { at: [0, -0.2, 0], w: 0.01, d: 0.01 }], 8, { caps: false }).inside().paint('ink', 1, { edge: false }));
      const pad = G.loft([[-0.505, 0.17, 0.05, 0.195], [-0.475, 0.235, 0.085, 0.175], [-0.40, 0.272, 0.095, 0.135], [-0.335, 0.28, 0.085, 0.11], [-0.15, 0.288, 0.085, 0.1], [0.02, 0.292, 0.09, 0.105], [0.07, 0.29, 0.08, 0.108], [0.27, 0.284, 0.075, 0.12], [0.345, 0.262, 0.065, 0.122], [0.372, 0.2, 0.04, 0.118]].map(([y, w, d, z]) => ({ at: [0, y, z], w, d, round: 0.22, turn: [y > 0.3 ? 0 : 0, 0, y > 0.3 ? -k * 8 : 0] })), 8).paint('bone', 1.04);
      pad.tex('bk-white', { px: 96 }).tex(s === 'L' ? 'bk-padL' : 'bk-padR', { map: 'z', px: 128, at: [32, 54], only: (x, y, z, nx, ny, nz) => nz > 0.5 }).tint((x, y, z, nx, ny, nz) => (nz < -0.3 ? 0.62 : 1));
      R.on('shin' + s, pad, G.box(0.03, 0.34, 0.13, 0.008).move(-k * 0.128, -0.17, 0.02).paint('bone', 0.8).tex('bk-white', { px: 96 }), G.box(0.026, 0.3, 0.09, 0.008).move(k * 0.128, -0.19, 0.03).paint('bone', 0.72).tex('bk-white', { px: 96 }));
      for (const [y, d] of [[-0.06, 0.115], [-0.27, 0.1]]) R.on('shin' + s, G.strap([[0.125, y, 0.03], [0.1, y - 0.008, -d * 0.75], [0, y - 0.014, -d], [-0.1, y - 0.008, -d * 0.75], [-0.125, y, 0.03]], 0.026, 0.006, [0, 1, 0]).turn(0, 0, 0).paint(body, 1.9));
      R.on('shin' + s, G.strap([[k * 0.12, 0.05, 0.05], [k * 0.15, 0.0, -0.03], [k * 0.145, -0.1, -0.05], [k * 0.15, -0.19, -0.04]], 0.026, 0.005, [1, 0, 0]).paint(body, 1.7));                                   // one of them has come undone
      /* the skate: a boot with its mouth open, a white holder, the steel */
      R.on('foot' + s, G.loft([{ at: [0, -0.05, 0.05], w: 0.085, d: 0.27, round: 0.7 }, { at: [0, 0.0, 0.03], w: 0.095, d: 0.24, round: 0.8 }, { at: [0, 0.05, -0.02], w: 0.095, d: 0.14 }, { at: [0, 0.115, -0.03], w: 0.105, d: 0.145 }], 8, { caps: false }).paint(body, 1.5, { gloss: 0.3 }), G.cyl(0.046, 0.01, 6, { flat: true }).scale(1, 1, 1.35).move(0, 0.1, -0.03).paint('ink', 1, { edge: false }),
        G.box(0.05, 0.035, 0.27, 0.008).move(0, -0.068, 0.05).paint('bone', 0.8), G.box(0.012, 0.036, 0.29).move(0, -0.1, 0.05).paint('steel', 1.4, { gloss: 0.9 }));
    }

    /* the catching glove. Its palm looks to +z: a cuff, the fingers' half, the thumb's half on a hinge, the net between them, and the dark of the pocket */
    const cup = (x, y, z) => [x, y, z + 2.6 * (x - 0.03) * (x - 0.03) + 1.4 * (y + 0.2) * (y + 0.2) - 0.02], half = (p, d, ram) => G.extrude(p, d, { bevel: 0.01 }).warp(cup).paint('bone', 1.02).tex('bk-mitt', { map: 'z', px: 128, at: [36, 4] }).paint('bone', 0.62, { only: (x, y, z, nx, ny, nz) => nz > 0.6 });
    const F = [[0.028, -0.05], [-0.07, -0.05], [-0.118, -0.13], [-0.142, -0.235], [-0.128, -0.315], [-0.098, -0.372], [-0.058, -0.392], [-0.014, -0.372], [0.012, -0.3], [0.026, -0.2]], T = [[0.03, -0.05], [0.034, -0.2], [0.058, -0.285], [0.098, -0.322], [0.138, -0.3], [0.152, -0.225], [0.138, -0.13], [0.098, -0.055]];
    R.on('handL', G.loft([{ at: [0, -0.1, 0.0], w: 0.2, d: 0.13, round: 0.5 }, { at: [0, -0.01, 0], w: 0.165, d: 0.15, round: 0.6 }, { at: [0, 0.06, 0], w: 0.2, d: 0.2, round: 0.7 }], 8, { caps: false }).paint('bone', 0.98).tex('bk-white', { px: 110 }), G.cyl(0.085, 0.01, 6, { flat: true }).move(0, 0.045, 0).paint('ink', 1, { edge: false }), half(F, 0.045));
    R.on('thumbL', half(T, 0.05).move(-0.03, 0.09, 0));
    const h = R.rest('handL'), web = skin([[[0.022, -0.2, -0.026], [0.03, -0.2, -0.032], [0.04, -0.2, -0.026]], [[0.008, -0.3, -0.03], [0.034, -0.29, -0.07], [0.062, -0.285, -0.028]], [[-0.02, -0.37, 0.006], [0.036, -0.375, -0.04], [0.095, -0.32, 0.004]], [[-0.05, -0.39, 0.03], [0.034, -0.4, 0.0], [0.115, -0.32, 0.03]]].reverse().map(r => r.map(p => [p[0] + h[0], p[1] + h[1], p[2] + h[2]]))).paint('dark', 1.6).tex('bk-net', { map: 'z', px: 150 }).twoSided();
    R.bend(web, 'handL', 'thumbL', x => (x - h[0] - 0.02) / 0.05);
    /* the palm: a dark hole with a stitched lip */
    R.on('handL', G.extrude([[0.02, -0.12], [-0.05, -0.12], [-0.088, -0.17], [-0.105, -0.24], [-0.09, -0.31], [-0.05, -0.345], [-0.012, -0.33], [0.012, -0.25]], 0.004).warp(cup).move(0, 0, 0.027).paint('ink', 1, { edge: false }));

    /* the blocker: a board on the back of the hand, and four stiff fingers round the stick behind it */
    R.on('handR', G.extrude([[-0.095, -0.27], [0.075, -0.285], [0.1, -0.26], [0.104, 0.07], [0.082, 0.098], [-0.07, 0.112], [-0.1, 0.088], [-0.106, -0.24]].map(([x, y]) => [x, y]), 0.036, { bevel: 0.011 }).warp((x, y, z) => [x, y, z + 0.075 - (y > 0.04 ? (y - 0.04) * 0.5 : 0) - 1.6 * x * x]).paint('bone', 1.04).tex('bk-white', { px: 110 }).tex('bk-board', { map: 'z', px: 128, at: [32, 14.5], only: (x, y, z, nx, ny, nz) => nz > 0.6 }));
    R.on('handR', G.loft([{ at: [0, -0.1, 0.01], w: 0.1, d: 0.08, round: 0.5 }, { at: [0, 0.0, 0], w: 0.11, d: 0.1 }, { at: [0, 0.07, 0], w: 0.17, d: 0.17 }], 8, { caps: false }).paint('bone', 0.8).tex('bk-white', { px: 110 }), G.cyl(0.07, 0.01, 6, { flat: true }).move(0, 0.055, 0).paint('ink', 1, { edge: false }));
    for (let i = 0; i < 4; i++) R.on('handR', G.tube([[0.045 - i * 0.03, -0.09, 0.03], [0.05 - i * 0.031, -0.14, 0.0], [0.05 - i * 0.031, -0.135, -0.06], [0.046 - i * 0.03, -0.085, -0.075]], 0.0145, 4).paint(body, 2).tint((x, y, z) => (z < -0.05 ? 0.8 : 1)));

    /* the stick: held where the shaft gets wide; the shaft goes up, the wide part down, the blade forward */
    R.on('stick', G.box(0.02, 0.66, 0.031, 0.004).move(0, 0.33, 0).paint('bone', 0.98).tex('bk-white', { px: 80 }), G.box(0.028, 0.13, 0.04, 0.008).move(0, 0.63, 0).paint('tape', 0.62), G.box(0.026, 0.5, 0.088, 0.006).move(0, -0.29, 0.012).paint('bone', 1).tex('bk-white', { px: 90 }), G.box(0.028, 0.08, 0.05, 0.006).move(0, -0.01, 0).paint('dark', 1.4), G.box(0.029, 0.5, 0.006).move(0, -0.29, -0.034).paint('dark', 1.3), G.box(0.029, 0.5, 0.006).move(0, -0.29, 0.058).paint('dark', 1.3));
    R.on('stick', G.extrude([[-0.03, -0.60], [-0.03, -0.655], [0.05, -0.675], [0.36, -0.585], [0.375, -0.5], [0.34, -0.488], [0.07, -0.53]], 0.024, { bevel: 0.005 }).turn(0, -90, 0).paint('dark', 1.55).tex('bk-black', { px: 90 }));
    return R.model();
  }

  /* where everything is, place by place. The feet and the gloves are put; the rest is the bend of the back */
  const IN = [-0.75, 0, 1], INR = [0.75, 0, 1], UP = [180, 180, 0];                                      // knees point forward and in; UP: fingers up, palm to the front
  const BP = {
    stand: { hips: [0, 0, 2, 0.01, -0.052, -0.02], spine: [12, 0, 2], chest: [15, -3, 3], neck: [12, 0, 0], head: [-48, -6, 13], throat: [14, 0, -9], lace: [6, 0, 0], armL: [-14, 0, 7], foreL: [-16, 0, -3], armR: [-6, 0, -9], foreR: [-20, 0, 2], thumbL: [0, 20, 6], put: { footL: [[0.26, 0.12, 0.02], IN, true], footR: [[-0.25, 0.12, -0.04], INR, true] }, aim: { handL: [-14, 34, 4], handR: [-10, -14, -3] }, drag: [0.12, -1, 190] },
    net: { hips: [0, 0, 0, 0, -0.33, -0.16], spine: [26, 0, 0], chest: [22, 0, 0], neck: [-14, 0, 0], head: [-26, 0, 0], throat: [16, 0, 0], lace: [20, 0, 0], thumbL: [0, 34, 10], put: { footL: [[0.44, 0.12, 0.02], [-0.6, 0.1, 1], true], footR: [[-0.44, 0.12, 0.02], [0.6, 0.1, 1], true], handL: [[0.47, 0.72, 0.36], [0.8, -0.5, -0.6]], handR: [[-0.44, 0.66, 0.4], [-0.8, -0.4, -0.6]] }, aim: { handL: [160, 168, -14], handR: [-26, 8, 10] }, drag: [0.32, 0.5, 78] },
    ice: { hips: [6, 0, 9, 0.0, -0.5, -0.05], spine: [24, 0, -6], chest: [26, 8, -6], neck: [-14, 0, 0], head: [-26, 6, 20], throat: [18, 0, 8], lace: [24, 0, 0], thumbL: [0, 26, 8], put: { footL: [[0.4, 0.12, 0.1], [-0.35, 0.6, 1], true], footR: [[-0.62, 0.13, -0.3], [0.2, -0.5, 1]], handL: [[0.34, 0.33, 0.62], [1, 0.4, -0.4]], handR: [[-0.42, 0.42, 0.42], [-1, 0.5, -0.3]] }, aim: { handL: [-52, 14, 6], handR: [-46, 10, 6], legR: [-26, 0, -16], shinR: [6, 12, -86], footR: [0, 20, -80] }, drag: [-0.6, 0.6, 60] },
    path: { hips: [0, 0, 0, 0, -0.045, 0], spine: [3, 0, 0], chest: [5, 0, 0], neck: [14, 0, 0], head: [-32, 4, 22], throat: [4, 0, 6], armL: [3, 0, 3], foreL: [-3, 0, 0], armR: [3, 0, -3], foreR: [-3, 0, 0], thumbL: [0, 4, 0], put: { footL: [[0.16, 0.12, 0.0], IN, true], footR: [[-0.17, 0.12, 0.0], INR, true] }, aim: { handL: [6, 60, 0], handR: [4, -20, 0] }, drag: [0.1, -1, 190] },
    lit: { like: 'path', hips: [0, 0, 0, 0, -0.06, 0], spine: [8, 0, 0], chest: [10, 0, 0], neck: [12, 0, 0], head: [-46, 0, 10], armL: [0, 0, 13], armR: [0, 0, -13], foreL: [-12, 0, 0], foreR: [-12, 0, 0], thumbL: [0, 30, 6] },
    glass: { hips: [0, 0, 6, -0.12, -0.03, 0.05], spine: [9, 0, 3], chest: [8, 0, 2], neck: [8, 0, 0], head: [-33, 0, 19], throat: [10, 0, 5], lace: [16, 0, 0], thumbL: [0, 4, 14], put: { footL: [[0.18, 0.12, 0.04], IN, true], footR: [[-0.33, 0.12, -0.02], INR, true], handL: [[0.33, 1.41, 0.43], [0.9, -0.6, -0.2]], handR: [[-0.48, 0.9, 0.32], [-1, -0.2, -0.5]] }, aim: { handL: [176, 180, 8], handR: [-34, 6, 6] }, drag: [-0.5, 0.2, 100] },
    knock: { like: 'glass', put: { handR: [[-0.3, 1.18, 0.34], [-1, -0.6, -0.2]] }, aim: { handR: [-112, 0, 4], stick: [-120, 0, 30] }, hidden: true },
    dragA: { like: 'glass', chest: [8, 0, 0], head: [-33, 4, 23], put: { handL: [[0.27, 1.5, 0.43], [0.9, -0.5, -0.2]] }, aim: { handL: [176, 180, 14] }, hidden: true },
    dragB: { like: 'glass', chest: [9, 0, 6], head: [-35, -4, 13], thumbL: [0, -8, 8], put: { handL: [[0.42, 1.14, 0.43], [0.9, -0.9, -0.2]] }, aim: { handL: [174, 180, -6] }, hidden: true },
    peek: { hips: [0, 0, 4, 0.0, -0.03, 0.0], spine: [2, 0, 8], chest: [5, 0, 10], neck: [8, 0, 8], head: [-28, -4, 0], throat: [4, 0, -24], lace: [0, 0, -12], thumbL: [0, 6, 14], put: { footL: [[0.2, 0.12, 0.02], IN, true], footR: [[-0.2, 0.12, 0], INR, true], }, armL: [-4, 0, 6], foreL: [-6, 0, 0], armR: [6, 0, -4], foreR: [-10, 0, 0], aim: { handL: [-6, 30, 0], handR: [-10, 0, 0] }, drag: [0.1, -1, 200] },
    back: { hips: [-6, -22, 6, -0.03, -0.17, -0.1], spine: [2, -10, 4], chest: [6, -14, 6], neck: [14, 0, 0], head: [16, -26, 12], throat: [-4, 0, 0], lace: [-6, 0, 0], thumbL: [0, -4, 0], put: { footL: [[0.3, 0.12, 0.08], IN, true], footR: [[-0.3, 0.12, -0.24], INR, true], handL: [[-0.16, 1.3, 0.36], [1, -0.5, 0.3]], handR: [[-0.52, 0.82, -0.02], [-1, 0, -0.6]] }, aim: { handL: [186, -24, 24], handR: [-6, -30, -14] }, drag: [-0.6, -0.8, 230] },
    couch: { hips: [-4, 0, 0, 0, -0.38, -0.46], spine: [4, 0, 0], chest: [6, 0, 0], neck: [8, 0, 0], head: [-4, 0, 0], throat: [6, 0, 0], lace: [4, 0, 0], thumbL: [0, 2, 0], put: { footL: [[0.36, 0.12, 0.08], [0.6, 1, 0.6], true], footR: [[-0.36, 0.12, 0.08], [-0.6, 1, 0.6], true], handL: [[0.25, 0.72, -0.08], [1, 0.2, -0.5]], handR: [[-0.25, 0.72, -0.08], [-1, 0.2, -0.5]] }, aim: { handL: [-34, 160, 0], handR: [-34, 14, 0] }, drag: [0.35, 0.5, 60] },
    asleep: { hips: [-26, 0, 3, 0, -0.80, -0.14], spine: [12, 0, 5], chest: [10, 0, 6], neck: [14, 0, 6], head: [22, 8, 24], throat: [-6, 0, 0], lace: [-6, 0, 0], thumbL: [0, 26, 8], put: { footL: [[0.40, 0.13, 0.70], [0.3, 1, 0]], footR: [[-0.34, 0.13, 0.72], [-0.3, 1, 0]], handL: [[0.60, 0.10, 0.16], [1, 0.4, -0.4]], handR: [[-0.58, 0.10, 0.10], [-1, 0.4, -0.4]] }, aim: { handL: [-78, 180, 20], handR: [-84, 0, 14], shinL: [-82, 18, 0], shinR: [-82, -14, 0], footL: [0, 30, 0], footR: [0, -30, 0], stick: [-88, 0, -40] } },
    rise: { like: 'stand', spine: [6, 0, 0], chest: [4, 0, 0], neck: [-10, 0, 0], head: [-14, 0, -4], thumbL: [0, 40, 10], hidden: true },
    lunge: { hips: [14, 0, 0, 0, -0.16, 0.06], spine: [20, 0, 0], chest: [16, 0, -4], neck: [-20, 0, 0], head: [-34, 0, -16], throat: [34, 0, -8], lace: [40, 0, 0], thumbL: [0, 44, 14], put: { footL: [[0.3, 0.12, 0.34], IN, true], footR: [[-0.26, 0.2, -0.34], INR], handL: [[0.47, 1.5, 0.66], [1, -0.4, -0.3]], handR: [[-0.46, 1.36, 0.62], [-1, -0.4, -0.3]] }, aim: { handL: [158, 172, -20], handR: [-128, 0, 22], stick: [-160, 0, 60] } },
    grab: { like: 'lunge', chest: [18, 0, 5], head: [-32, 0, 9], throat: [40, 0, 6], thumbL: [0, 62, 18], put: { footL: [[0.3, 0.12, 0.34], IN, true], footR: [[-0.26, 0.2, -0.34], INR], handL: [[0.27, 1.32, 0.66], [1, -0.3, -0.2]], handR: [[-0.35, 1.25, 0.62], [-1, -0.3, -0.2]] }, aim: { handL: [166, 158, -12], handR: [-146, -14, 14], stick: [-170, 0, 70] }, hidden: true },
    stepA: { like: 'stand', hips: [0, 6, 7, -0.05, -0.11, 0.02], chest: [15, -8, -2], head: [4, -4, 4], armL: [2, 0, 6], armR: [-14, 0, -8], put: { footL: [[0.24, 0.12, 0.2], IN, true], footR: [[-0.25, 0.12, -0.21], INR, true] }, aim: { handR: [-16, -14, -3] }, drag: [0.12, -1, 190], hidden: true },
    stepB: { like: 'stand', hips: [0, -6, -7, 0.06, -0.11, 0.02], chest: [15, 6, 8], head: [4, -4, 20], armL: [-22, 0, 8], armR: [2, 0, -8], put: { footL: [[0.25, 0.12, -0.21], IN, true], footR: [[-0.24, 0.12, 0.2], INR, true] }, aim: { handR: [-4, -14, -3] }, drag: [0.12, -1, 190], hidden: true },
    iceB: { like: 'ice', hips: [14, 0, -2, 0.03, -0.46, 0.1], chest: [20, -8, -4], head: [-20, -8, 4], put: { footL: [[0.4, 0.12, -0.2], [-0.35, 0.6, 1], true], footR: [[-0.62, 0.13, -0.3], [0.2, -0.5, 1]], handL: [[0.34, 0.33, 0.32], [1, 0.4, -0.4]], handR: [[-0.42, 0.42, 0.6], [-1, 0.5, -0.3]] }, aim: { handL: [-34, 14, 6], handR: [-52, 10, 6], legR: [-8, 0, -12], shinR: [10, 4, -88], footR: [0, 10, -80] }, drag: [-0.6, 0.6, 60], hidden: true }
  };
  bake(BACKUP, BP, 0.655);

  /** the figure is moved until its face is dist metres before the eye (x to the right, y up): so the last thing seen is what was meant to be */
  function face(cx, dist, x, y) { const m = cx.model; m.step(0); const f = cx.face(), e = cx.eye, d = cx.dir; m.at[0] += e[0] + d[0] * dist - d[2] * x - f[0]; m.at[1] += e[1] + y - f[1]; m.at[2] += e[2] + d[2] * dist + d[0] * x - f[2]; }

  N.figure('backup', {
    name: 'The Backup', line: 'My goalie gear, standing up with nobody in it.',
    build: buildBackup, poses: BP, rest: 'stand', tall: 1.78, wide: 1.05, face: ['head', [0, -0.02, 0.15]], scream: ['night.scream.backup', { secs: 1.15 }],
    names: { stand: 'Standing', net: 'In the net', ice: 'On the ice', path: 'On the path', glass: 'At the glass', peek: 'Round the edge', lit: 'In the beam', back: 'Hiding from the light', couch: 'On the couch', asleep: 'In the morning', lunge: 'Lunge', walk: 'Walk', shuffle: 'Half butterfly', drag: 'Glove on the glass', knock: 'Knocking' },
    clips: {
      walk: { len: 1.1, loop: true, keys: [[0, 'stepA', 'outQuart'], [0.55, 'stepB', 'outQuart']] }, shuffle: { len: 1.5, loop: true, keys: [[0, 'ice', 'inOutQuart'], [0.5, 'iceB', 'inOutSine']] },
      drag: { len: 5.2, loop: true, keys: [[0, 'dragA', 'inOutSine'], [3.4, 'dragB', 'inOutQuart']] }, knock: { len: 1.4, loop: true, keys: [[0, 'glass', 'inCubic'], [0.16, 'knock', 'outQuart'], [0.3, 'glass', 'inCubic'], [0.42, 'knock', 'outQuart'], [0.58, 'glass', 'inCubic'], [0.72, 'knock', 'outQuart'], [0.95, 'glass']] }
    },
    /* nobody breathes in there. It hangs still, and then the head is somewhere else */
    idle(m, t) {
      const n = m.name, dead = n === 'asleep', k = dead ? 0.12 : n === 'lit' ? 0.12 : n === 'couch' || n === 'path' ? 0.35 : n === 'net' ? 0.6 : 1;
      m.add('head', tick(t, 2.9, 1) * 5 * k, tick(t, 3.7, 2) * 12 * k, tick(t, 2.9, 3) * 13 * k);
      m.add('chest', G.wave(t * 0.35, 4) * 1.6 * k, G.wave(t * 0.27, 5) * 2 * k, G.wave(t * 0.3, 6) * 1.4 * k); m.add('hips', 0, 0, G.wave(t * 0.3, 7) * 0.8 * k);
      m.add('throat', G.wave(t * 0.9, 8) * 5, 0, G.wave(t * 0.8, 9) * 6); m.add('lace', G.wave(t * 1.1, 10) * 12, 0, G.wave(t * 0.9, 11) * 14);
      const g = max(0, sin(t * 0.9)) * 16 + max(0, tick(t, 1.7, 12)) * 10; m.add('thumbL', 0, g * (dead ? 0.1 : 1), 0); m.add('foreR', 0, tick(t, 4.3, 13) * 4 * k, 0);
    },
    /* it stands there with its head down; the head comes up; it is on you, gloves first; it takes hold and pulls itself closer; and
       then the cage goes past your eyes and there is still nobody in it */
    scareSecs: 1.15, scareStill: 0.72,
    scare(cx) {
      const T = cx.u * cx.secs, m = cx.model, c = cx.clamp, far = c(cx.far, 1.9, 2.3), go = c((T - 0.32) / 0.17, 0, 1), HIT = 0.49, HOLD = 0.68, two = smooth(c((T - HOLD) / 0.13, 0, 1)), deep = c((T - 0.92) / 0.19, 0, 1);
      if (T < 0.19) { if (m.name !== 'stand') m.set('stand'); } else if (T < 0.32) { if (m.name !== 'rise') m.to('rise', 0.06, { ease: 'outQuart' }); } else if (T < HOLD) { if (m.name !== 'lunge') m.to('lunge', 0.15, { ease: 'outQuart', lag: { throat: 0.05, lace: 0.07 } }); } else if (m.name !== 'grab') m.to('grab', 0.09, { ease: 'outQuart', lag: { throat: 0.03, lace: 0.04 } });
      m.idling = 0; const e = cx.eye, d = cx.dir, w = (s, a) => (cx.still ? 0 : G.wave(T * s, a)), k = go * go, y0 = cx.floor;
      cx.place(far, 0, 0); m.rot[2] = m.rot[0] = 0;
      if (go > 0) {
        m.rot[2] = lerp(lerp(0, -8, k), 13, two) + (T > HIT ? w(2.3, 3) * 4 : 0);
        const near = lerp(lerp(far, 0.33, k * go), 0.235 - c((T - HOLD) / 0.24, 0, 1) * 0.035, two), y = lerp(-0.1, lerp(-0.02, 0.0, two), k); face(cx, lerp(near, 0.02, deep * deep), (T > HIT ? w(2.1, 5) * 0.016 : 0) * (1 - deep), y + (T > HIT ? w(2.4, 7) * 0.012 : 0) * (1 - deep)); if (go < 1) m.at[1] = lerp(y0, m.at[1], k);
      }
      cx.cam.yaw = Math.atan2(d[0], -d[2]) * DEG; cx.cam.pitch = lerp(-11, 0, k); cx.cam.lens = lerp(52, 64, k); cx.cam.roll = 4 * cx.jolt(T - HIT) - 3 * cx.jolt(T - HOLD);
      const L = cx.light; L.warm = 0.12; L.flick = 0.2; L.reach = go < 1 ? 9 : 0.82; L.at[0] = e[0] + d[0] * lerp(far - 0.9, 0.04, k) - d[2] * lerp(0.6, 0.16, k); L.at[1] = lerp(y0 + 0.3, e[1] - 0.26, k); L.at[2] = e[2] + d[2] * lerp(far - 0.9, 0.04, k) + d[0] * lerp(0.6, 0.16, k);
      L.power = (go <= 0 ? lerp(0.12, 0.42, c(T / 0.24, 0, 1)) : lerp(0.42, 0.6, k)) * (1 - deep * 0.6);
      if (!cx.still && T > HIT) cx.shake(0.12, 0.2); cx.look.vignette = lerp(0.3, 0.1, k);      // it only trembles: a pale cage that is thrown to and fro would flash
    }
  });

  /* ============================================================= THE CASE
     Built on end: its foot at y 0, its top at 0.98, the lid's front to +z, the hinge on its right (-x). Lying down is a turn of the body. */
  const LINE = [[0, 0.085], [0.016, 0.126], [0.055, 0.157], [0.13, 0.170], [0.21, 0.166], [0.30, 0.147], [0.39, 0.129], [0.47, 0.131], [0.55, 0.139], [0.625, 0.129], [0.70, 0.102], [0.77, 0.082], [0.85, 0.077], [0.91, 0.074], [0.955, 0.060], [0.98, 0.034]];
  const VIOLA = [[0.075, 0.03], [0.085, 0.075], [0.12, 0.112], [0.18, 0.122], [0.245, 0.112], [0.30, 0.078], [0.355, 0.068], [0.405, 0.080], [0.455, 0.096], [0.505, 0.092], [0.545, 0.062], [0.562, 0.020], [0.80, 0.015], [0.815, 0.026], [0.86, 0.032], [0.90, 0.026], [0.915, 0.010]];
  const wideAt = (y, L) => { L = L || LINE; for (let i = 1; i < L.length; i++) if (y <= L[i][0]) return lerp(L[i - 1][1], L[i][1], (y - L[i - 1][0]) / (L[i][0] - L[i - 1][0])); return L[L.length - 1][1]; };
  const round2 = (inset, z, L) => { const R = (L || LINE).map(([y, w]) => [max(0.006, w - inset), 0.49 + (y - 0.49) * (1 - inset / 0.49), z]); return R.concat(R.slice().reverse().map(p => [-p[0], p[1], p[2]])); };    // up the right side, down the left
  const plate = (ring, back) => { const m = G.mesh(), n = ring.length / 2; for (let k = 0; k + 1 < n; k++) { const r0 = ring[k], r1 = ring[k + 1], l0 = ring[2 * n - 1 - k], l1 = ring[2 * n - 2 - k]; m.add(back ? G.quad(r0, l0, l1, r1) : G.quad(l0, r0, r1, l1)); } return m; };
  G.tex('cs-hide', 64, 64, (t, ink) => { const r = V6.rng(17); for (let i = 0; i < 16; i++) { const x = r() * 64, y = r() * 64, a = r() * PI, l = 4 + r() * 13; t.line(x, y, x + cos(a) * l, y + sin(a) * l, ink(null, r() < 0.5 ? 1.7 : 0.45)); } for (let i = 0; i < 70; i++) t.p(r() * 64, r() * 64, ink(null, r() < 0.5 ? 1.5 : 0.6)); for (let i = 0; i < 5; i++) { const x = r() * 60, y = r() * 60, a = r() * PI, l = 3 + r() * 6; t.line(x, y, x + cos(a) * l, y + sin(a) * l, ink('wood', 0.8)); } });
  /* plush, 128 a metre, its middle at 32: buttons and folds, worn where the viola lay */
  G.tex('cs-plush', 64, 128, (t, ink) => { const r = V6.rng(29), lo = ink(null, 0.5), hi = ink(null, 1.5); for (let y = -64; y < 192; y += 16) for (let x = -64; x < 128; x++) { const a = y + (x >> 0), b = y - x; if (x % 3) { t.p(x, a, lo); t.p(x, b, lo); } } for (let y = 0; y < 128; y += 8) for (let x = (y % 16 ? 8 : 0); x < 64; x += 16) { t.p(x, y, ink('brass', 1)); t.p(x, y + 1, ink(null, 0.25)); } for (let i = 0; i < 90; i++) { const x = r() * 64, y = r() * 128; t.vl(x, y, 2 + r() * 3, r() < 0.5 ? hi : lo); } });
  const BOWS = [['A', 1, 1], ['B', -1, 1], ['C', 1, -1], ['D', -1, -1]], LEG = 0.44, STRINGS = [-0.036, -0.012, 0.012, 0.036];
  const CASE = { body: [null, 0, 0.66, 0], lid: ['body', -0.15, 0, 0], latchA: ['lid', 0.312, 0.22, 0.02], latchB: ['lid', 0.242, 0.71, 0.02], backB: ['body', 0, 0, 0], backL: ['lid', 0, 0, 0] };      // backB, backL: the short teeth along the hinge. Wide open it draws them in, or they'd look like a second mouth in the first
  for (const [k, x, z] of BOWS) { CASE['leg' + k] = ['body', x * 0.085, 0.012, -0.055 + z * 0.03]; CASE['knee' + k] = ['leg' + k, 0, -LEG, 0]; CASE['tip' + k] = ['knee' + k, 0, -LEG, 0]; }
  STRINGS.forEach((x, i) => { CASE['up' + i] = ['body', x * 0.62, 0.86, -0.02]; CASE['upB' + i] = ['up' + i, x * 0.12, -0.19, 0]; CASE['low' + i] = ['body', x, 0.13, -0.02]; CASE['lowB' + i] = ['low' + i, -x * 0.12, 0.17, 0]; });
  [[1, 0.80], [-1, 0.835], [1, 0.87], [-1, 0.905]].forEach(([x, y], i) => { CASE['peg' + i] = ['body', x * 0.07, y, -0.055]; });

  /* a tooth is a tuning peg with its thin end out: boxwood, a dark collar */
  const fang = (l, r) => G.lathe([[r, 0], [r * 0.84, l * 0.22], [r * 0.32, l]], 5, { flat: true }).add(G.lathe([[r * 0.32, l], [0, l]], 5, { flat: true })).paint('tape', 1.22, { gloss: 0.4 }).paint('dark', 1.6, { only: (x, y) => y < l * 0.2 });
  function buildCase() {
    const R = G.rig(CASE), hide = m => m.paint('dark', 1.35, { gloss: 0.3 }).tex('cs-hide', { px: 90 }), worn = m => m.paint('wood', 0.8, { gloss: 0.2 }).tex('cs-hide', { px: 90 }), red = (m, s) => m.paint('plush', s || 1.15), rim = m => m.tint(x => (x < -0.03 ? 0.3 : 1)), B = G.mesh(), L = G.mesh(), rows = (...r) => skin(r, true);
    /* the lower half */
    B.add(worn(rows(round2(0.022, -0.118), round2(0.004, -0.106))), hide(plate(round2(0.022, -0.118), true)), hide(rows(round2(0.004, -0.106), round2(0, -0.012))), worn(rows(round2(0, -0.012), round2(0.002, 0))), rim(rows(round2(0.002, 0), round2(0.015, 0)).paint('varnish', 1.2, { gloss: 0.4 })));
    B.add(red(rows(round2(0.015, 0), round2(0.028, -0.05), round2(0.048, -0.074)), 1).tint((x, y, z) => 0.55 + (z + 0.074) * 7), red(plate(round2(0.048, -0.074))).tex('cs-plush', { map: 'z', px: 128, at: [32, 126] }));
    /* the place where the viola lay. There is no viola, and there is no bottom */
    B.add(red(plate(VIOLA.map(([y, w]) => [w + 0.009, y, -0.0725]).concat(VIOLA.slice().reverse().map(([y, w]) => [-w - 0.009, y, -0.0725]))), 0.42).paint(null, 0.42, { edge: false }), plate(VIOLA.map(([y, w]) => [w, y, -0.071]).concat(VIOLA.slice().reverse().map(([y, w]) => [-w, y, -0.071]))).paint('ink', 1, { edge: false }));
    B.add(G.box(0.085, 0.05, 0.05, 0.006).move(0, 0.115, -0.045).paint('dark', 1.6, { gloss: 0.5 }), G.box(0.06, 0.035, 0.05, 0.005).move(0, 0.878, -0.045).paint('dark', 1.6, { gloss: 0.5 }));                       // what the strings are tied to
    const fr = V6.rng(12), tooth = (y, side, up, l) => fang(l * (0.72 + fr() * 0.4), 0.0125).turn((up ? 90 : -90) + (fr() - 0.5) * 26, 0, 0).turn(0, (up ? -1 : 1) * side * (26 + fr() * 16), 0).move(side * (wideAt(y) - 0.013), y, up ? -0.006 : 0.006);
    for (const y of [0.115, 0.19, 0.275, 0.35, 0.435, 0.51, 0.595, 0.665, 0.74]) B.add(tooth(y, 1, true, 0.078));
    for (const y of [0.16, 0.25, 0.335, 0.42, 0.505, 0.585, 0.66]) R.on('backB', tooth(y, -1, true, 0.058));
    for (const y of [0.22, 0.71]) B.add(G.box(0.012, 0.036, 0.024, 0.003).move(wideAt(y) + 0.004, y, -0.026).paint('brass', 1.1, { gloss: 0.7 }));
    B.add(G.tube([[0.132, 0.40, -0.055], [0.165, 0.405, -0.055], [0.183, 0.44, -0.055], [0.183, 0.52, -0.055], [0.163, 0.555, -0.055], [0.13, 0.56, -0.055]], 0.0105, 5).paint('dark', 1.9, { gloss: 0.4 })); for (const y of [0.402, 0.558]) B.add(G.box(0.02, 0.026, 0.026, 0.004).move(0.142, y, -0.055).paint('brass', 1, { gloss: 0.7 }));
    for (const y of [0.12, 0.44, 0.63]) B.add(G.cyl(0.0085, 0.05, 5).move(-0.156 + (y > 0.6 ? 0.03 : y > 0.4 ? 0.012 : -0.016), y, 0.0).paint('brass', 0.8, { gloss: 0.6 }));
    R.on('body', B);
    /* the lid: a shallow dome, plush inside, two straps that held the bows */
    L.add(rim(rows(round2(0.015, 0), round2(0.002, 0)).paint('varnish', 1.2, { gloss: 0.4 })), worn(rows(round2(0.002, 0), round2(0, 0.012))), hide(rows(round2(0, 0.012), round2(0.006, 0.048), round2(0.03, 0.068), round2(0.066, 0.078)).smooth(60)), hide(plate(round2(0.066, 0.078))));
    L.add(red(rows(round2(0.04, 0.056), round2(0.026, 0.04), round2(0.015, 0)), 1).tint((x, y, z) => 1.05 - z * 9), red(plate(round2(0.04, 0.056), true)).tex('cs-plush', { map: 'z', px: 128, at: [40, 122] }));
    for (const y of [0.3, 0.62]) L.add(G.strap([[-0.1, y, 0.054], [-0.05, y + 0.004, 0.04], [0.04, y + 0.002, 0.038], [0.09, y, 0.054]], 0.03, 0.006, [0, 0, -1]).paint('varnish', 0.9));
    for (const y of [0.15, 0.232, 0.312, 0.393, 0.472, 0.553, 0.63, 0.703]) L.add(tooth(y, 1, false, 0.078)); for (const y of [0.205, 0.29, 0.46, 0.545]) R.on('backL', tooth(y, -1, false, 0.05).move(0.15, 0, 0));
    R.on('lid', L.move(0.15, 0, 0));
    for (const [k, y] of [['latchA', 0.22], ['latchB', 0.71]]) { const x = wideAt(y) + 0.15 - CASE[k][1]; R.on(k, G.box(0.007, 0.03, 0.058, 0.002).move(x + 0.004, 0, -0.026).paint('brass', 1.25, { gloss: 0.8 }), G.box(0.012, 0.016, 0.012, 0.003).move(x + 0.008, 0, -0.05).paint('brass', 1.4, { gloss: 0.8 })); }
    /* the legs: a bow each, broken in the middle, the hair still hanging on */
    BOWS.forEach(([k, x, z], n) => {
      const r = V6.rng(40 + n), g = 0.027;
      R.on('leg' + k, G.tube([[0, 0, 0], [0, -0.2, -0.006], [0, -LEG + 0.012, 0]], t => 0.0125 - t * 0.0015, 5).paint('varnish', 1.25, { gloss: 0.5 }), G.cyl(0.0145, 0.032, 5).move(0, 0.012, 0).paint('brass', 1.1, { gloss: 0.7 }), G.cyl(0.0145, 0.075, 5).move(0, -0.115, -0.003).paint('steel', 1.1, { gloss: 0.6 }), G.cyl(0.0155, 0.03, 5).move(0, -0.168, -0.004).paint('dark', 1.6));
      R.on('leg' + k, G.extrude([[0.008, -0.012], [0.04, -0.016], [0.041, -0.066], [0.03, -0.078], [0.018, -0.072], [0.008, -0.08]], 0.019).turn(0, -90, 0).paint('dark', 1.35, { gloss: 0.4 }), G.cyl(0.0085, 0.022, 6, { flat: true }).turn(0, 0, 90).move(0, -0.042, 0.026).paint('bone', 1.15, { gloss: 0.8 }), G.strap([[0, -0.07, g + 0.006], [0, -0.24, g - 0.004], [0, -LEG + 0.03, g + 0.004]], 0.014, 0.004, [0, 0, 1]).paint('bone', 0.98));
      R.on('knee' + k, G.cyl(0.0175, 0.042, 5).move(0, 0, 0).paint('steel', 0.85, { gloss: 0.4 }), G.cone(0.007, 0.06, 4, { flat: true }).move(0, 0.03, 0).turn(-16, 0, 9).move(0, 0.0, -0.004).paint('tape', 0.95), G.cone(0.005, 0.045, 3, { flat: true }).move(0, 0.022, 0).turn(-30, 0, -20).paint('tape', 0.85));
      R.on('knee' + k, G.tube([[0, 0, 0], [0, -0.2, -0.012], [0, -LEG + 0.02, 0]], t => 0.0108 - t * 0.0035, 5).paint('varnish', 1.15, { gloss: 0.5 }), G.extrude([[-0.008, -LEG + 0.05], [0.004, -LEG + 0.046], [0.028, -LEG + 0.014], [0.03, -LEG], [0.0, -LEG - 0.006], [-0.008, -LEG + 0.012]], 0.013).turn(0, -90, 0).paint('varnish', 1), G.box(0.014, 0.006, 0.034).move(0, -LEG - 0.003, 0.011).paint('bone', 1.2));
      R.on('knee' + k, G.strap([[0, -LEG + 0.012, 0.024], [0, -0.22, 0.022], [0, -0.04, 0.026]], 0.012, 0.004, [0, 0, 1]).paint('bone', 0.95)); for (let i = 0; i < 3; i++) { const a = (r() - 0.5) * 0.12, l = 0.12 + r() * 0.16; R.on('knee' + k, G.tube([[0, 0.02, 0.022], [a * 0.4, -l * 0.4, 0.05 + r() * 0.03], [a, -l, 0.045 + r() * 0.05]], 0.0026, 3, { flat: true, open: true }).paint('bone', 0.95)); }
    });
    /* four strings, each in two halves that meet in the middle until they don't */
    STRINGS.forEach((x, i) => {
      const w = [0.0045, 0.0038, 0.0034, 0.003][i], c = i < 2 ? 'steel' : 'brass', thread = (n, a, b, s) => { const p = R.rest(n), q = R.rest(b), e = [q[0] + (q[0] - p[0]), lerp(R.rest('up' + i)[1], R.rest('low' + i)[1], 0.5), q[2]]; R.bend(G.tube([p, [lerp(p[0], q[0], 0.6), lerp(p[1], q[1], 0.6), p[2]], q, [lerp(q[0], e[0], 0.5), lerp(q[1], e[1], 0.5), q[2]], e], w, 3, { flat: true }).paint(c, 1.7, { gloss: 1 }), a, b, (X, Y) => clamp((Y - p[1]) / (q[1] - p[1]) - 0.5, 0, 1)); };
      thread('up' + i, 'up' + i, 'upB' + i); thread('low' + i, 'low' + i, 'lowB' + i);
    });
    /* four pegs that come out at the narrow end when it wakes, and turn */
    [1, -1, 1, -1].forEach((x, i) => R.on('peg' + i, G.cyl(0.0085, 0.07, 5).turn(0, 0, 90).move(x * 0.02, 0, 0).paint('dark', 1.5), G.ball(0.03, 7, 4).scale(1, 0.86, 0.42).move(x * 0.075, 0, 0).paint('dark', 1.8, { gloss: 0.7 }), G.ball(0.0075, 4, 3).move(x * 0.107, 0, 0).paint('bone', 1.1)));
    return R.model();
  }

  /* the poses. Lying: the lid looks up, the hinge is at the back, the front of the case is the player's side */
  const pegs = d => { const o = {}; for (let i = 0; i < 4; i++) o['peg' + i] = [0, 0, 0, (i % 2 ? 1 : -1) * (d ? 0.075 : 0), 0, 0]; return o; }, OUT = [[0.8, 1, 0.5], [-0.8, 1, 0.5], [0.8, 1, -0.5], [-0.8, 1, -0.5]];
  const four = (a, b, c, d, pole) => { const o = {}; [a, b, c, d].forEach((p, i) => { if (p) o['tip' + 'ABCD'[i]] = [p, (pole && pole[i]) || OUT[i]]; }); return o; };
  const at = (rx, ry, rz, x, y, z) => [rx, ry, rz, x, y - 0.66, z];
  const flat = { legA: [0, 0, 0, 0.115, 0.01, -0.076], legC: [0, 0, 0, 0.16, 0.0, -0.014], legB: [0, 0, 0, -0.115, 0.01, -0.076], legD: [0, 0, 0, -0.16, 0.0, -0.014] }, X0 = -0.49;
  const loose = (k, s) => { const o = {}, r = V6.rng(s); for (let i = 0; i < 4; i++) { const a = r() - 0.5, b = r(); o['up' + i] = [(-62 - b * 46) * k, a * 60 * k, (i - 1.5) * 20 * k + a * 30 * k]; o['upB' + i] = [(-40 - r() * 60) * k, 0, a * 70 * k]; o['low' + i] = [(58 + r() * 40) * k, 0, -(i - 1.5) * 22 * k]; o['lowB' + i] = [(46 + b * 60) * k, 0, -a * 60 * k]; } return o; };
  /* on its legs it is never quite shut: a dark slit down the front with the teeth in it, and one string hangs out of it */
  const hang = k => ({ latchA: [0, 100, 0], latchB: [0, 62, 0], up3: [-34, 0, 34 + k], upB3: [-70, 0, 26 + k], up1: [-20, 0, 12] });
  const CP = {
    shut: Object.assign({ body: at(-90, 0, -90, X0, 0.118, 0), put: four([0.60, 0.016, 0.215], [0.60, 0.016, -0.215], [0.60, 0.016, 0.262], [0.60, 0.016, -0.262]) }, flat, pegs(true)),
    ajar: Object.assign({ body: at(-90, 0, -90, X0, 0.118, 0), lid: [0, -13, 0], latchA: [0, 78, 0], latchB: [0, 60, 0], put: four([0.34, 0.012, 0.25], [0.60, 0.016, -0.215], [0.16, 0.012, 0.31], [0.60, 0.016, -0.262], [[-0.2, 1, 0.5], null, [-0.4, 1, 0.6], null]) }, flat, pegs(true)),
    listen: Object.assign({ body: at(-90, 0, -90, X0, 0.118, 0), lid: [0, -34, 0], latchA: [0, 96, 0], latchB: [0, 84, 0], put: four([0.12, 0.012, 0.31], [0.2, 0.012, -0.27], [-0.88, 0.012, 0.29], [-0.86, 0.012, -0.25], [[0.1, 1, 0.5], [0, 1, -0.4], [-0.1, 1, 0.5], [-0.1, 1, -0.5]]) }, flat, pegs(false)),
    open: Object.assign({ body: at(-46, 0, -90, X0 + 0.02, 0.33, -0.10), lid: [0, -98, 0], latchA: [0, 110, 0], latchB: [0, 96, 0], put: four([0.24, 0.012, 0.31], [0.26, 0.012, -0.27], [-0.84, 0.012, 0.29], [-0.82, 0.012, -0.25], [[0.6, 1, 0.3], [0.4, 1, -0.6], [-1, 0.8, 0.3], [-1, 0.8, -0.4]]) }, pegs(false)),
    stand: Object.assign({ body: at(7, -34, 5, 0.02, 0.59, 0.02), lid: [0, -24, 0], put: four([0.36, 0.006, 0.30], [-0.40, 0.006, 0.36], [0.44, 0.006, -0.28], [-0.26, 0.006, -0.36], [[1, 1.5, 0.3], [-1.3, 0.5, 0.5], [0.8, 1, -0.5], [-0.5, 1.6, -0.5]]) }, hang(0), pegs(false)),
    lean: Object.assign({ body: at(15, 16, 13, 0.03, 0.55, 0.04), lid: [0, -30, 0], latchA: [0, 96, 0], latchB: [0, 84, 0], put: four([0.36, 0.006, 0.36], [-0.36, 0.2, 0.44], [0.42, 0.006, -0.28], [-0.36, 0.006, -0.34]) }, pegs(false)),
    lunge: Object.assign({ body: at(-34, 0, -90, -0.44, 1.22, 0.42), lid: [0, -114, 0], backB: [0, 0, 0, 0, 0, -0.07], backL: [0, 0, 0, 0, 0, 0.07], latchA: [0, 110, 0], latchB: [0, 100, 0], put: four([0.16, 0.86, 0.95], [-0.02, 1.86, 0.72], [-0.60, 0.42, 0.62], [-0.86, 1.5, 0.5], [[-0.6, -1, 0.6], [-0.8, 1, 0.4], [-1, -0.4, 0.3], [-1, 1, 0]]) }, pegs(false)),
    gape: Object.assign({ body: at(-13, 0, 0, 0, 0.64, 0), lid: [0, -116, 0], latchA: [0, 110, 0], latchB: [0, 100, 0], put: four([0.42, 1.24, 0.66], [-0.46, 1.14, 0.66], [0.40, 0.006, -0.36], [-0.40, 0.006, -0.36], [[1, 0.5, 0.1], [-1, 0.5, 0.1], [1, 1, -0.2], [-1, 1, -0.2]]) }, pegs(false)),
    /* on the cameras, and in the jumpscare: up on its hind legs, its lid a hand wide open; then it lies across the whole picture, wide open, and its strings go */
    rear: Object.assign({ body: at(-6, -20, -8, 0.0, 0.70, 0.05), lid: [0, -52, 0], latchA: [0, 110, 0], latchB: [0, 100, 0], put: four([0.52, 1.02, 0.52], [-0.56, 0.92, 0.50], [0.36, 0.006, -0.28], [-0.32, 0.006, -0.30], [[1, 1.4, 0.2], [-1, 1.4, 0.2], [1, 1, -0.3], [-1, 1, -0.3]]) }, hang(0), pegs(false)),
    snap: Object.assign({ like: 'lunge', body: at(-44, 0, -90, -0.44, 1.22, 0.42), lid: [0, -128, 0], hidden: true }, loose(1, 5)),
    /* loose. 'climb': on the table, its two front feet on the beam already. Then where it hides: 'beam' in the cabin, across the underside of a beam (0, 0, 0; it runs along z), its lid
       down, and 'rear' in the other four places */
    climb: Object.assign({ body: at(6, -14, -8, 0.0, 0.72, 0.0), lid: [0, -30, 0], put: four([0.12, 1.68, 0.02], [-0.10, 1.70, 0.10], [0.36, 0.02, -0.18], [-0.30, 0.10, -0.24], [[1.4, 0.4, 0.5], [-1.4, 0.5, 0.4], [0.9, 0.6, -0.4], [-0.9, 1, -0.4]]) }, hang(6), pegs(false)),
    beam: Object.assign({ body: at(90, 0, 90, 0.50, -0.20, 0.0), lid: [0, -32, 0], latchA: [0, 100, 0], latchB: [0, 80, 0], put: four([0.085, 0.13, 0.16], [0.085, 0.13, -0.14], [-0.085, 0.12, 0.30], [-0.085, 0.12, -0.28], [[0.7, 0.1, 1], [0.7, 0.1, -1], [0.1, -0.4, 1], [0.1, -0.4, -1]]) }, hang(-20), pegs(false)),
    stepA: Object.assign({ body: at(9, -28, 10, 0.03, 0.59, 0.02), lid: [0, -30, 0], put: four([0.34, 0.006, 0.50], [-0.40, 0.006, 0.18], [0.42, 0.006, -0.40], [-0.32, 0.006, -0.20], [[1, 1.5, 0.3], [-1.3, 0.5, 0.5], [0.8, 1, -0.5], [-0.5, 1.6, -0.5]]), hidden: true }, hang(14), pegs(false)),
    stepB: Object.assign({ body: at(6, -38, -5, -0.03, 0.59, 0.02), lid: [0, -17, 0], put: four([0.34, 0.006, 0.20], [-0.40, 0.006, 0.44], [0.42, 0.006, -0.16], [-0.32, 0.006, -0.46], [[1, 1.5, 0.3], [-1.3, 0.5, 0.5], [0.8, 1, -0.5], [-0.5, 1.6, -0.5]]), hidden: true }, hang(-12), pegs(false)),
    liftA: Object.assign({ body: at(9, -36, 5, 0.0, 0.61, 0.03), lid: [0, -34, 0], put: four([0.35, 0.13, 0.36], [-0.40, 0.006, 0.30], [0.42, 0.006, -0.28], [-0.33, 0.11, -0.34], [[1, 1.5, 0.3], [-1.3, 0.5, 0.5], [0.8, 1, -0.5], [-0.5, 1.6, -0.5]]), hidden: true }, hang(4), pegs(false)),
    liftB: Object.assign({ body: at(9, -30, 4, 0.0, 0.61, 0.03), lid: [0, -28, 0], put: four([0.34, 0.006, 0.36], [-0.41, 0.13, 0.30], [0.43, 0.11, -0.28], [-0.32, 0.006, -0.34], [[1, 1.5, 0.3], [-1.3, 0.5, 0.5], [0.8, 1, -0.5], [-0.5, 1.6, -0.5]]), hidden: true }, hang(-4), pegs(false))
  };
  bake(CASE, CP);

  N.figure('case', {
    name: 'The Case', line: 'My viola case, up on four broken bows, and the viola isn’t in it.',
    build: buildCase, poses: CP, rest: 'stand', tall: 1.62, wide: 1.0, face: ['body', [0, 0.46, 0]], scream: ['night.scream.case', { secs: 1.15 }], fps: 12,
    names: { shut: 'On the table', ajar: 'The latches are off', listen: 'Feeling its way out', open: 'Open', stand: 'On end', lean: 'Leaning in', gape: 'Open, on end', lunge: 'Lunge', climb: 'Up into the rafters', beam: 'Under a beam', rear: 'Up on its hind legs', walk: 'Walk', gnaw: 'Lid working' },
    clips: { walk: { len: 1, loop: true, keys: [[0, 'stepA', 'outQuart'], [0.25, 'liftB', 'inCubic'], [0.5, 'stepB', 'outQuart'], [0.75, 'liftA', 'inCubic']] }, gnaw: { len: 1.9, loop: true, keys: [[0, 'ajar', 'inOutQuart'], [0.8, 'listen', 'inCubic'], [1.0, 'ajar', 'inOutSine'], [1.5, 'listen', 'inCubic'], [1.62, 'ajar']] } },
    /* the pegs turn by themselves, the lid tries the latches, a foot feels for the ground */
    idle(m, t) {
      const n = m.name, still = n === 'shut', up = n === 'stand' || n === 'lean' || n === 'gape' || n === 'lunge' || n === 'climb' || n === 'rear', hid = n === 'beam';
      if (!still) m.add('lid', 0, -max(0, tick(t, 1.3, 3)) * 7 - max(0, sin(t * 2.1)) * 2.2, 0); else m.add('lid', 0, -max(0, tick(t, 5.1, 3) - 0.55) * 5, 0);
      for (let i = 0; i < 4; i++) { m.add('peg' + i, tick(t, 1.9 + i * 0.37, 20 + i, 0.4) * 80, 0, 0); const a = sin(t * 61 + i * 2) * max(0, tick(t, 1.5, 30 + i)) * 0.9; m.add('up' + i, a, 0, a); m.add('low' + i, -a, 0, a); }
      if (up) { m.add('body', G.wave(t * 0.6, 1) * 1.6, G.wave(t * 0.5, 2) * 3, G.wave(t * 0.55, 4) * 1.8); m.add('kneeA', tick(t, 2.3, 8) * 3, 0, 0); m.add('kneeB', tick(t, 2.9, 9) * 3, 0, 0); }
      if (hid) { m.add('body', 0, G.wave(t * 0.4, 5) * 2.2, G.wave(t * 0.35, 6) * 1.6); m.add('kneeA', max(0, tick(t, 2.7, 8)) * 7, 0, 0); }      // it hangs there and hardly moves; now and then one foot takes hold again
      if (n === 'open' || n === 'listen' || n === 'ajar') { m.add('kneeA', max(0, tick(t, 1.1, 8)) * 9, 0, 0); m.add('kneeC', max(0, tick(t, 1.4, 9)) * 9, 0, 0); }
    },
    /* It stands before you, all of it, on its four bows, and one light is on it that doesn't go out again. It rears, its lid comes open, and it falls on you sideways, so that
       what gets to you is one mouth as wide as the room; the strings go, and it opens further and comes closer until its teeth are behind you */
    scareSecs: 1.15, scareStill: 0.5,
    scare(cx) {
      const T = cx.u * cx.secs, m = cx.model, c = cx.clamp, HIT = 0.4, go = c((T - 0.2) / 0.2, 0, 1), k = go * go, open = c((T - HIT) / 0.62, 0, 1), end = c((T - 1.0) / 0.13, 0, 1), far = 1.5; m.fps = 0; m.idling = 0;
      const e = cx.eye, d = cx.dir, up = lerp(6, 14, k) / DEG, cu = Math.cos(up), su = sin(up);
      if (cx.still) { if (m.name !== 'snap') m.set('snap'); } else if (T < 0.13) { if (m.name !== 'stand') m.set('stand'); } else if (T < 0.24) { if (m.name !== 'rear') m.to('rear', 0.11, { ease: 'outQuad' }); } else if (T < 0.47) { if (m.name !== 'lunge') m.to('lunge', 0.17, { ease: 'inOutQuad' }); } else if (m.name !== 'snap') m.to('snap', 0.16, { ease: 'outQuart', lag: { up1: 0.02, up3: 0.05, low2: 0.03, low0: 0.06 } });
      cx.place(far, 0, 0); m.rot[0] = up * DEG * k; m.rot[2] = lerp(0, 3, open);
      /* measured from the middle of the hinge, the back of the mouth: D metres along his look, X to the right, Y up in the picture. Once it is here it doesn't sway: a row of pale
         teeth on black that goes to and fro is a flash for each of them. It is close enough for them to stand at the edges, and as it grows they are the first to go */
      m.step(0); const h = m.where('lid', [0, 0.43, 0]), D = lerp(lerp(far, 0.5, k * go), 0.31, open * open), X = lerp(-0.13, 0, k), Y = lerp(-0.02, 0.02, k), F = D * cu - Y * su, R = D * su + Y * cu;
      m.at[0] += e[0] + d[0] * F - d[2] * X - h[0]; m.at[1] += e[1] + R - h[1]; m.at[2] += e[2] + d[2] * F + d[0] * X - h[2];
      cx.turn(T / 0.1, Math.atan2(d[0], -d[2]) * DEG, up * DEG); cx.cam.lens = lerp(54, 70, k); cx.cam.roll = -5 * cx.jolt(T - HIT) + 3 * cx.jolt(T - 0.62);
      /* the light: low, a little to one side, as far before it as it takes to see all of it; it only gets closer */
      const L = cx.light, l = lerp(0.5, 0.04, k), q = lerp(-0.42, -0.06, k), f = l * cu - q * su, r = l * su + q * cu, s = lerp(0.3, 0.05, k); L.warm = 0.95; L.flick = 0; L.reach = lerp(1.7, 0.75, k); L.at[0] = e[0] + d[0] * f - d[2] * s; L.at[1] = e[1] + r; L.at[2] = e[2] + d[2] * f + d[0] * s;
      L.power = (cx.still ? 1 : c(T / 0.05, 0, 1)) * lerp(1.5, 0.62, k) * lerp(1, 0.75, open) * (1 - end * 0.97);
      if (!cx.still && T > HIT) cx.shake(0.12, 0.2); cx.look.vignette = lerp(0.3, 0.1, k);
    }
  });
})();
