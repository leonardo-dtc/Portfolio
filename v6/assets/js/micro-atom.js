'use strict';
/* v6 · micro-atom.js: one carbon atom, the last place on the way in (round eight;
   made anew in round ten, 2026-12-30: "remove the pond in the atom, and make the
   carbon atom electron clouds accurate to the MO theory with the 3d xyz orbitals").

   What has to stay true when something is changed here:
   - THE ORBITALS ARE COMPUTED. Slater's functions with Clementi and Raimondi's
     exponents for carbon (1s 5.6727, 2s 1.6083, 2p 1.5679: effective charges 5.67,
     3.22 and 3.14), all of them normalized. The 2s is made orthogonal to the 1s, so it has its
     node, 0.36 bohr out. 2px, 2py and 2pz lie on true axes: x to the right, y up, z
     toward us. N.orbitals has all of it, for a check.
   - NO TRACKS. A point is a place where an electron could be found, drawn by lot
     from |psi|^2. It lights up, fades, and the next one is somewhere else.
   - 1s2 2s2 2px1 2py1. The 2pz is empty (Hund): among the others only a dashed outline
     of it shows, and chosen by itself it is half there (every other pixel).
   - THE SOLID SHAPES are surfaces of one |psi| (ISO), the one inside which a 2p electron
     is SHARE of the time. The card of 2px says "about 60%" of it: change both.
   - ONE SCALE for all of them: the 1s is six times nearer the nucleus than the rest.
     One cheat: how many points each orbital gets (MANY) is not its number of electrons.
   - Rose and blue are the two signs of a wave function. While ALL are shown each orbital
     needs a color of its own, or two crossed dumbbells are one ball, half red and half
     blue: there the 2p along x is violet (light and dark for its signs), as the sigma is
     that it turns into, the 2p along y keeps rose and blue, and the s are gray dots. The
     shapes are also cut tighter there (ISO1): they hold SHARE1 of an electron, not SHARE.
   - ONE CHOSEN is alone. Only round the 1s a few gray dots stay, to show how far out the
     rest is. It eases to where its axis lies across our line of sight (POSE), and stays
     about there until somebody turns it.

   BONDED. Another carbon comes in along x, from the left (the diagram stands at the right), to 134 pm, as far as the two atoms of a C=C
   are apart in the letters of DNA. The orbitals are psi A plus or minus psi B at every
   distance on the way, each divided by the square root of 2 (1 + S) or 2 (1 - S), S
   being the overlap at that distance (Mulliken's formulas for two 2p of the same
   exponent, sigmaS and piS). Head-on the two 2px make sigma and sigma*, side by side
   the two 2py make pi and pi*. Each atom brings one electron in each, so sigma and pi
   have two, and the antibonding ones none. Their order in the diagram (sigma, pi, pi*,
   sigma*) and that the antibonding one goes up by more than the bonding one goes down
   are right, the distances are not to scale. In a molecule the sigma has some 2s in it.
   (LibreTexts, General Chemistry 8.4, "Molecular Orbital Theory".)

   The nucleus is a stand-in: at this scale (about 2 pm a pixel) it is 0.002 px wide. To
   look at it the picture is made 20 000 times larger at one steady rate, so the
   clouds fly apart, then there is nothing for a while, and then it comes: 6 protons and
   6 neutrons.

   HOW IT IS DRAWN. V is the view: its rows are what is right, up and toward us in the
   atom's own axes. It turns by itself, by a drag, and by the arrow keys. glow(): rays go
   through the orbitals on a grid of 2 px, from the front to the back, and what is in
   front hides some of what is behind; then it is dithered. solids(): the surfaces, a ray a
   pixel, lit by their true slope; the glow leaves out what they hide, which
   keeps a bond within its time. points(): each is a function of t alone,
   nearer ones brighter, those inside a shape dimmer. outline(): the 2pz's silhouette.
   The diagram at the side is the choice of orbitals too: one box, one button. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.micro || !V6.micro.art || !V6.micro.me) return;
  const N = V6.micro, A = N.art, { HUE, INK, CREAM, WHITE, TAU, ramp } = A;
  const { col, bay, hash, clamp, lerp, rng, ease } = V6, P = V6.PAL, SL = P.slate, PL = P.plum, FL = P.flame, LN = P.ladder.night, LD = P.ladder.dusk, LY = P.ladder.day, RK = P.topic.rink, MU = P.topic.music, RO = P.topic.shared;
  const { sqrt, exp, PI, cos, sin, abs, floor, round, min, max, hypot } = Math;

  /* ------------------------------------------------------ the wave functions
     Lengths in bohr (52.9 pm). r2p is 2p over its own coordinate: psi = x r2p(r). */
  const Z1 = 5.6727, Z2 = 1.6083, ZP = 1.5679, R0 = 134 / 52.918, FAR = 12;
  const N1 = sqrt(Z1 ** 3 / PI), N2 = sqrt(Z2 ** 5 / (3 * PI)), NP = sqrt(ZP ** 5 / PI);
  const S12 = N1 * N2 * 24 * PI / (Z1 + Z2) ** 4, K2 = 1 / sqrt(1 - S12 * S12);
  const r1s = r => N1 * exp(-Z1 * r), r2s = r => K2 * (N2 * r * exp(-Z2 * r) - S12 * r1s(r)), r2p = r => NP * exp(-ZP * r);
  const sigmaS = R => { const p = ZP * R; return exp(-p) * (-1 - p - p * p / 5 + 2 * p ** 3 / 15 + p ** 4 / 15); };      // the lobes that face each other have one sign
  const piS = R => { const p = ZP * R; return exp(-p) * (1 + p + 2 * p * p / 5 + p ** 3 / 15); };
  const NODE = (() => { let a = 0.1, b = 1; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (r2s(c) < 0) a = c; else b = c; } return a; })();
  /* the same by r squared, for the rays and the points */
  const LQ = 128, LMAX = 72 * LQ, TP = new Float32Array(LMAX + 2), TS = new Float32Array(LMAX + 2);
  for (let i = 0; i <= LMAX; i++) { const r = sqrt((i + 0.5) / LQ); TP[i] = r2p(r); TS[i] = r2s(r); }

  const ORB = ['s1', 's2', 'px', 'py', 'pz', 'sigma', 'sigmaAnti', 'pi', 'piAnti'], NO = ORB.length, IS = {}; ORB.forEach((k, i) => { IS[k] = i; });
  const ELEC = [2, 2, 1, 1, 0, 2, 0, 2, 0];                                         // how many electrons are in each
  const LONE = [0, 1, 2, 3, 4], PAIR = [5, 6, 7, 8], pair = o => o > 4;

  /* M places drawn from 1s, from 2s and from a 2p along x: x, y, z, and psi there as a share of the largest it gets (for the
     2s: of the largest it gets outside its node). Drawn in layers: the radius, the angle to the axis and the turn round it are
     each cut into M slices that are equally likely, every slice is used once, and the three are shuffled apart. A plain draw of
     this size is off by a percent or two here and there, and everybody would see the same error */
  const M = 8192, PMAX = r2p(1 / ZP) / ZP, SMAX = (() => { let m = 0; for (let r = NODE; r < 4; r += 0.01) m = max(m, r2s(r)); return m; })();
  const DRAW = [0, 1, 2].map(() => new Float32Array(M * 4));
  (function () {
    const R = rng(1212), dr = 0.004, n = 3000;
    const slices = () => { const a = Float64Array.from({ length: M }, (_, i) => (i + R()) / M); for (let i = M - 1; i > 0; i--) { const j = floor(R() * (i + 1)), q = a[i]; a[i] = a[j]; a[j] = q; } return a; };
    [r1s, r2s, r => r * r2p(r)].forEach((f, o) => {
      const cum = new Float64Array(n + 1); for (let i = 0; i < n; i++) cum[i + 1] = cum[i] + ((i + 0.5) * dr * f((i + 0.5) * dr)) ** 2;      // how likely it is to be within r
      const A = slices(), B = slices(), C = slices(), D = DRAW[o];
      for (let i = 0, j = 0; i < M; i++, j += 4) {
        const u = A[i] * cum[n]; let a = 0, b = n; while (b - a > 1) { const h = (a + b) >> 1; if (cum[h] > u) b = h; else a = h; }
        const r = (a + (u - cum[a]) / (cum[b] - cum[a] || 1)) * dr, k = 2 * B[i] - 1, c = o === 2 ? Math.cbrt(k) : k, q = sqrt(1 - c * c), t = C[i] * TAU;      // a 2p: cos squared round its axis
        D[j] = r * c; D[j + 1] = r * q * cos(t); D[j + 2] = r * q * sin(t);
        D[j + 3] = o === 0 ? r1s(r) / N1 : o === 1 ? clamp(r2s(r) / SMAX, -1, 1) : r * c * r2p(r) / PMAX;
      }
    });
  })();
  /** ISO: |psi| on the surface that holds this share of a 2p electron (the outline of the empty one) */
  const SHARE = 0.62, SHARE1 = 0.46, [ISO, ISO1] = (() => { const a = Float32Array.from({ length: M }, (_, i) => abs(DRAW[2][i * 4 + 3])).sort(); return [SHARE, SHARE1].map(q => a[floor(M * (1 - q))] * PMAX); })();

  /* one of an orbital's places: q which draw, h and w by lot. It is in (X, Y, Z), V is psi as a share of the largest a 2p
     gets, with its sign; false: the lot fell where the two atoms cancel out, and nobody is there. xa, xb: the two nuclei, ours and the other one */
  const at = { X: 0, Y: 0, Z: 0, V: 0, xa: 0, xb: -FAR, ks: 0, kt: 0, ps: 0, pt: 0 };
  function apart(xa, xb) { at.xa = xa; at.xb = xb; const R = xa - xb, s = sigmaS(R), p = piS(R); at.ks = 1 / sqrt(2 * (1 + s)); at.kt = 1 / sqrt(2 * (1 - s)); at.ps = 1 / sqrt(2 * (1 + p)); at.pt = 1 / sqrt(2 * (1 - p)); }
  const T = r2 => { const i = (r2 * LQ) | 0; return i < LMAX ? TP[i] : 0; };
  /** psi of one of the four that the two atoms make, at x, y, z */
  function both(o, x, y, z) {
    const s = y * y + z * z, u = x - at.xa, v = x - at.xb, a = T(u * u + s), b = T(v * v + s);
    return o === 5 ? (v * b - u * a) * at.ks : o === 6 ? (u * a + v * b) * at.kt : o === 7 ? y * (a + b) * at.ps : y * (a - b) * at.pt;
  }
  function place(o, q, h, w) {
    const D = DRAW[o < 2 ? o : 2], u = D[q], v = D[q + 1], z = D[q + 2];
    if (o < 2) { at.X = u + (o === 0 && h < 0.5 && at.xb > -FAR ? at.xb : at.xa); at.Y = v; at.Z = z; at.V = D[q + 3]; return true; }
    if (o < 5) { at.X = (o === 2 ? u : v) + at.xa; at.Y = o === 2 ? v : o === 3 ? u : z; at.Z = o === 4 ? u : z; at.V = D[q + 3]; return true; }
    /* by lot from psi A squared plus psi B squared, and then kept with the chance (A +- B) squared over twice that */
    const c = h < 0.5 ? at.xa : at.xb, x = c + (o < 7 ? u : v), y = o < 7 ? v : u, s = y * y + z * z, e = x - at.xa, f = x - at.xb, a = T(e * e + s) * (o < 7 ? e : y), b = T(f * f + s) * (o < 7 ? f : y), p = o === 5 ? b - a : o === 8 ? a - b : a + b;
    if (p * p < w * 2 * (a * a + b * b)) return false;
    at.X = x; at.Y = y; at.Z = z; at.V = p * (o === 5 ? at.ks : o === 6 ? at.kt : o === 7 ? at.ps : at.pt) / PMAX; return true;
  }
  N.orbitals = { Z1, Z2, ZP, R0, NODE, ISO, ISO1, SHARE, SHARE1, S12, M, DRAW, ORB, at, apart, both, place, r1s, r2s, r2p, sigmaS, piS };

  /* ---------------------------------------------------------------- colours */
  const DOT = [                                                                     // the points, dim to bright: plus, minus; among the others the 2p along x and the sigma, an s; and what is left round a chosen 1s
    ramp(RO[0], FL[0], RO[1], FL[1], FL[2], FL[3], FL[4]),
    ramp(RK[0], LY[0], RK[1], LY[1], RK[2], LY[2], RK[3]),
    ramp(LN[6], MU[0], MU[0], MU[1], MU[2], MU[3], P.white),
    ramp(LN[4], SL[2], SL[3], SL[4], SL[5], SL[6], SL[8]),
    ramp(LN[3], LN[5], SL[2], SL[2], SL[3], SL[3], SL[4])
  ];
  const GLOW = [ramp(LD[0], P.flameDeep, P.flameDeep, RO[0], FL[0], FL[0], RO[1]), ramp(LN[2], LN[4], LN[6], RK[0], RK[0], RK[1], RK[1]), ramp(LN[1], LN[3], LN[4], LN[5], LN[6], MU[0], MU[0])];
  const SOLID = [ramp(LD[0], P.flameDeep, RO[0], FL[0], RO[1], FL[1]), ramp(LN[3], LN[5], RK[0], LY[0], RK[1], LY[1]), ramp(LN[2], LN[4], MU[0], MU[0], MU[1], MU[1]), ramp(LN[4], MU[0], MU[0], MU[1], MU[1], MU[2]), ramp(LN[1], LN[2], LN[3], LN[5], MU[0], MU[0])];      // the lit surfaces: plus, minus; among the others the sigma, and the 2p along x, plus and minus
  const RIM = ramp(FL[2], RK[2], MU[2], MU[2], MU[1]);
  const LINE = ramp(SL[4], SL[7]);                                                  // the outline of the empty one, among the others: behind, in front
  const AX = ramp(SL[1], SL[2], SL[3], SL[5], SL[7]), BLACK = col(LN[0]), B16 = Uint8Array.from({ length: 16 }, (_, i) => round(bay(i & 3, i >> 2) * 16));

  /* small letters for the diagram and the axes, 5 rows, and 7 where an art pixel is small */
  const FACE = {
    5: { 1: ['.x', 'xx', '.x', '.x', '.x'], 2: ['xx.', '..x', '.x.', 'x..', 'xxx'], s: ['...', '.xx', 'x..', '.xx', 'xx.'], p: ['...', 'xx.', 'x.x', 'xx.', 'x..'], x: ['...', 'x.x', '.x.', '.x.', 'x.x'], y: ['...', 'x.x', 'x.x', '.xx', 'xx.'], z: ['...', 'xxx', '.x.', 'x..', 'xxx'], S: ['....', '.xxx', 'x.x.', 'x.x.', '.x..'], P: ['....', 'xxxx', '.x.x', '.x.x', '.x.x'], '*': ['..x..', 'x.x.x', '.xxx.', 'x.x.x', '..x..'] },
    7: { 1: ['..x', '.xx', '..x', '..x', '..x', '..x', '..x'], 2: ['.xx.', 'x..x', '...x', '..x.', '.x..', 'x...', 'xxxx'], s: ['....', '....', '.xxx', 'x...', '.xx.', '...x', 'xxx.'], p: ['....', '....', 'xxx.', 'x..x', 'x..x', 'xxx.', 'x...'], x: ['.....', '.....', 'x...x', '.x.x.', '..x..', '.x.x.', 'x...x'], y: ['....', '....', 'x..x', 'x..x', '.xxx', '...x', 'xxx.'], z: ['....', '....', 'xxxx', '..x.', '.x..', 'x...', 'xxxx'], S: ['.....', '.....', '.xxxx', 'x..x.', 'x..x.', 'x..x.', '.xx..'], P: ['.....', '.....', 'xxxxx', '.x.x.', '.x.x.', '.x.x.', '.x..x'], '*': ['..x..', 'x.x.x', '.xxx.', 'x.x.x', '..x..', '.....', '.....'] }
  };
  function wide(str, n) { let w = -1; for (const c of str) w += FACE[n][c][0].length + 1; return w; }
  /** a word of those letters, its left end and its top row, dark round it (so it reads over a cloud) */
  function write(g, str, x, y, c, n, halo) {
    x = round(x); y = round(y);
    for (const ch of str) {
      const f = FACE[n][ch], w = f[0].length;
      if (halo) for (let j = -1; j <= f.length; j++) for (let i = -1; i <= w; i++) { let on = false; for (let b = -1; b <= 1 && !on; b++) for (let a = -1; a <= 1; a++) if (f[j + b] && f[j + b][i + a] === 'x') { on = true; break; } if (on) g.p(x + i, y + j, BLACK); }
      for (let j = 0; j < f.length; j++) for (let i = 0; i < w; i++) if (f[j][i] === 'x') g.p(x + i, y + j, c);
      x += w + 1;
    }
  }

  /* ---------------------------------------------------------- the nucleus */
  const DEEP = Math.log(20000);                                                    // how far in one has to go
  const ball = (kind, r) => A.memo(['nucleon', kind, r].join(), () => {
    const s = A.blob({ parts: [[0, 0, r, 0]], ramp: kind ? HUE.ice.slice(1) : HUE.flame.slice(1), lump: 0, dith: r < 6 ? 0 : 0.4, outline: r < 2 ? null : INK });
    if (r >= 5) { const k = round(r * 0.42); s.r(s.ax - k, s.ay - k + 1, 2, 1, WHITE); s.p(s.ax - k, s.ay - k + 2, WHITE); }
    if (!kind && r >= 6) { const k = r >= 8 ? 2 : 1; s.r(s.ax - k + 1, s.ay + 1, k * 2 + 1, 1, FL[5]); s.r(s.ax + 1, s.ay + 1 - k, 1, k * 2 + 1, FL[5]); }
    return s;
  });

  /* the empty one's surface, cut along its axis: a along it, p out from it, and which way is out there */
  const SKIN = (() => {
    const L = [], f = r => ISO1 * exp(ZP * r) / (NP * r); let lo = 1 / ZP, hi = 1 / ZP;
    while (f(lo) < 1) lo -= 0.002; while (f(hi) < 1) hi += 0.002; lo += 0.002; hi -= 0.002;
    for (let i = 0; i <= 90; i++) { const r = lerp(hi, lo, 0.5 - 0.5 * cos(i / 90 * PI)), c = min(1, f(r)); L.push([r * c, r * sqrt(1 - c * c)]); }
    return L.map(([a, p], i) => { const b = L[max(0, i - 1)], c = L[min(90, i + 1)], x = c[0] - b[0], y = c[1] - b[1], l = hypot(x, y) || 1; return [a, p, y / l, -x / l]; });
  })();

  N.place('atom', { up: 'dna', create(api) {
    const W1 = api.words, him = N.me({ R: 16, facing: 1 }), way = A.way(api, {});
    let m = null, dark = null, lum = null, who = null, deepAt = null, coat = null, mouse = null, was = V6.motion;
    const V = new Float32Array(9), eye = { yaw: -0.55, tilt: 0.36, vy: 0, vt: 0, base: -0.42, lean: 0.3, rest: 0, go: 0 };      // base, lean: the angle it sways about, and go: s left of the way there
    const HOLD = [null, null], NONE = [];
    let sel = null, bonded = false, bk = 0, w = new Float32Array(NO), frac = new Float32Array(NO), skin = new Float32Array(NO), slab = 0, tight = 1;      // what is chosen; how near the other atom is; how much of each orbital shows
    let hunt = null, deep = null, count = 0, wake = 0, tick = null, fallen = null, drag = null, card = 0, mute = null, finger = false;
    const key = (k, on) => { const label = W1.spots[k].title, s = api.spot(k, { side: 'left', label, on }), b = document.createElement('span'); b.className = 'opt'; b.style.cssText = 'display:block;width:max-content'; b.setAttribute('aria-hidden', 'true'); b.textContent = label; s.el.appendChild(b); s.cap = b; return s; };
    const S = { up: way.S };
    S.alone = key('alone', () => join(false)); S.bonded = key('bonded', () => join(true)); S.all = key('all', () => choose(null));
    for (const k of ORB) S[k] = api.spot(k, { side: 'left', on: ev => { if (ev && ev.type !== 'click') api.play('ui.toggle'); choose(k, true); } });
    S.nucleus = api.spot('nucleus', { side: 'left', on: closer });
    S.electrons = api.spot('electrons', { side: 'left', on: () => grab() });
    S.me = api.spot('me', { side: 'top', on: fall });
    const word = document.createElement('span'); word.textContent = W1.energy; word.setAttribute('aria-hidden', 'true'); word.className = 'at'; word.style.cssText = 'width:max-content;height:auto;color:var(--sub);line-height:1;pointer-events:none'; api.layer.appendChild(word);      // what goes up in the diagram
    const WORDS = {}; for (const k of ORB.concat('alone', 'bonded', 'all')) WORDS[k] = Object.assign({}, W1.spots[k]);

    /* ------------------------------------------------------- what is shown */
    const list = () => (bonded ? PAIR : LONE), peek = () => { for (const o of list()) if (S[ORB[o]].on && ORB[o] !== mute) return ORB[o]; return null; }, shown = () => peek() || sel;
    function press() {
      for (const [s, on] of [[S.alone, !bonded], [S.bonded, bonded], [S.all, !sel]]) { s.cap.setAttribute('aria-pressed', on); s.el.setAttribute('aria-pressed', on); }
      for (const k of ORB) { const on = sel === k; S[k].el.setAttribute('aria-pressed', on); S[k].tell({ act: on ? W1.back : WORDS[k].act }, true); }
      for (const [k, there] of [['alone', !bonded], ['bonded', bonded], ['all', !sel]]) { S[k].tell({ act: there ? '' : WORDS[k].act }, true); const p = S[k].el._plate; if (p) p.style.display = there ? 'none' : ''; }      // where one is already there is no card
    }
    function choose(k, own) {
      if (k && pair(IS[k]) !== bonded) join(pair(IS[k]), true);
      const undo = sel === k; sel = undo ? null : k; hunt = null; if (deep) leaveDeep(); press();
      mute = null; if (undo && k && own) { mute = k; if (finger) S[k].el.dispatchEvent(new Event('pointerleave')); }        // "see all of them again", and so they are, though the pointer is still on it. After a finger the card goes too
      if (sel) toward(sel); else if (!V6.motion && !bonded) { eye.yaw = -0.55; eye.tilt = 0.36; }
      if (!V6.motion) settle();
    }
    /** POSE: turn to where k can be recognized, its axis 68 degrees off our line of sight, the shortest way there. An s looks the same from everywhere */
    function toward(k) {
      const o = IS[k]; if (o < 2) return; eye.lean = o === 3 && eye.tilt < 0 ? -0.36 : 0.34; const c = cos(68 * PI / 180) / cos(eye.lean), from = eye.yaw; let best = from;
      if (o !== 3) { best = 1e9; const a = o === 4 ? Math.acos(c) : Math.asin(c); for (const q of o === 4 ? [a, -a, PI - a, a - PI] : pair(o) ? [-a] : [a, -a, PI - a, a - PI]) { const y = q + TAU * round((from - q) / TAU); if (abs(y - from) < abs(best - from)) best = y; } }
      eye.base = best; eye.go = 2.2; eye.rest = 5; eye.vy = eye.vt = 0; if (!V6.motion) { eye.yaw = best; eye.tilt = eye.lean; }
    }
    function join(on, quiet) {
      if (deep) leaveDeep(); hunt = null;
      if (bonded === on) return;
      bonded = on; sel = mute = null; eye.rest = 0;
      if (on) { eye.base = -0.42 + TAU * round((eye.yaw + 0.42) / TAU); eye.lean = 0.3; if (!V6.motion) { eye.yaw = eye.base; eye.tilt = 0.3; } }
      if (!quiet) { api.play(on ? 'atom.me' : 'micro.pick'); const q = on ? W1.pair : W1; api.caption(q.title, q.line); }
      press(); if (!V6.motion) settle();
    }
    /** how much of each orbital there should be: the points (f) and the glow (g) */
    function aim(o) {
      const k = shown(), one = k ? IS[k] : -1;
      if (pair(o) !== bonded) return o === 0 ? [0.12, 0] : [0, 0];                     // of the rest only the two cores
      if (one < 0) return o === 4 ? [0, 0] : [[0.3, 0], [0.34, 0], [0.62, 1], [0.62, 1], [0, 0], [0.8, 1], [0, 0], [0.8, 1], [0, 0]][o];
      if (o === one) return ELEC[o] ? [1, 1] : o === 4 ? [0.3, 0.3] : [0.6, 0.6];               // an empty one is dimmer
      return one === 0 && o < 4 ? [0.09, 0] : [0, 0];                                  // round the 1s, how far out the others are
    }
    /** has it a surface now (0 or 1): the 2p and the four of a bond have one, the empty 2pz only its outline */
    const body = o => { const k = shown(); return pair(o) !== bonded || o < 2 ? 0 : k ? (IS[k] === o ? 1 : 0) : ELEC[o] ? 1 : 0; };
    function settle() { bk = bonded ? 1 : 0; for (let o = 0; o < NO; o++) { const q = aim(o); frac[o] = q[0]; w[o] = q[1]; skin[o] = body(o); } slab = shown() === 's2' ? 1 : 0; tight = shown() ? 0 : 1; eye.vy = eye.vt = 0; apartNow(); }
    function apartNow() {                                                             // it comes in from the left, fast, and stops softly; the picture's middle goes halfway along
      const e = bk <= 0 ? 0 : bk >= 1 ? 1 : 1 - (1 - bk) ** 2.6, R = lerp(FAR, R0, e), xa = R0 / 2 * ease.inOutQuad(clamp(bk * 1.25, 0, 1));
      apart(xa, bk <= 0 ? -1e3 : xa - R);
    }

    /* -------------------------------------------------------------- layout */
    function layout(l) {
      way.layout(l); him.fit(l);
      const { W, H, top, bot, fh, tall, px } = l;
      if (m && m.W === W && m.H === H && m.top === top && m.px === px) return;
      const low = fh < 122 && !tall, flat = !tall && fh * px < 430, old = m, n = px * 5 < 12 ? 7 : 5;                 // n: the size of its letters, so that they are never under 12 CSS px
      const b = px >= 3.5 ? 11 : tall ? 17 : 13;                                     // a box
      const a = tall ? min(W * 0.104, fh * 0.056) : flat ? fh * 0.096 : min(fh * 0.112, W * 0.064);
      m = { W, H, top, bot, tall, low, flat, px, a, n, b };
      const K = [S.alone, S.bonded, S.all]; K.forEach(s => { const h = s.el.hidden; s.el.hidden = false; s.kw = Math.ceil((s.cap.offsetWidth || 76) / px); s.kh = Math.ceil((s.cap.offsetHeight || 28) / px); s.el.hidden = h; });
      const gap = max(2, round(6 / px)), kw = K.reduce((q, s) => q + s.kw, 0) + gap * 2 + 5;
      m.pc = tall ? round(W / 2) : W - 6 - round(max(kw, b * 3 + 34) / 2);              // the middle of the column at the side
      m.cx = tall ? round(W / 2) : round((m.pc - kw / 2 + (flat ? -104 / px : 30)) / 2); m.cy = round(tall ? top + fh * 0.44 : flat ? top + fh * 0.64 : top + fh * 0.555);
      const room = Math.ceil(214 / px), foot = b * 2 + 16 + (b >> 1);                  // room: for a card (its longest words); foot: how far the diagram goes down from its middle
      m.dy = tall ? round(bot - 62) : low ? round(top + fh * 0.54) + 7 : flat ? round(top + fh * 0.555) + 6 : max(top + 74, min(round(top + fh * 0.555) + 2, H - 7 - room - foot));      // the middle of the diagram: a card fits under it
      m.ky = m.dy - (low ? 41 : tall ? 81 : flat ? 70 : 66); let x = m.pc - round(kw / 2);
      for (const s of K) { s.kx = x + s.kw / 2; x += s.kw + gap + (s === S.bonded ? 5 : 0); }
      const step = low ? 13 : b + 5, wideP = b + 3;
      m.box = {}; const put = (k, X, Y) => { m.box[k] = { x: round(X - b / 2), y: round(Y - b / 2), w: b, h: b }; };
      m.left = m.pc - round((b * 3 + 6) / 2) - (n === 7 ? 20 : 14);                    // where the energy line stands
      const cx = m.pc + (n === 7 ? 6 : 4), up = low ? 21 : b * 2 + 11;
      put('px', cx - wideP, m.dy - up); put('py', cx, m.dy - up); put('pz', cx + wideP, m.dy - up); put('s2', cx, m.dy - (low ? 1 : 2)); put('s1', cx, m.dy + (low ? 22 : b * 2 + 15));
      put('sigmaAnti', cx, m.dy - step * 2.1); put('piAnti', cx, m.dy - step * 1.05); put('pi', cx, m.dy + step * 0.95); put('sigma', cx, m.dy + step * 1.9);
      m.word = [m.left - 3, m.dy - up - (b >> 1) - (low ? 5 : 6) - Math.ceil(10 * (V6.stage.T || 2) / px)];
      V6.place(word, m.word[0], m.word[1]); word.hidden = low;                          // no room for it there
      /* where a card stands: off the diagram and off the shapes, so that one can go from one orbital to the next. On a phone where the
         title was, else under the diagram, or beside it when the window is too low */
      const x0 = min(m.left - 4, m.pc - round(kw / 2)), y0 = m.ky - 9, y1 = m.dy + (low ? 30 : foot) + 2; m.col = { x: x0, y: y0, w: W - 3 - x0, h: y1 - y0 }; m.keys = { x: m.pc - round(kw / 2), y: y0, w: kw, h: 18 };
      if (flat) m.cx = max(Math.ceil(l.lens ? l.lens.x + l.lens.r + 6 + a * 2.2 : 0), min(m.cx, round(x0 - 312 / px - a * 2.7 - 4)));
      const lid = min(top + room, round(m.cy - a * 2.1)), x2 = l.lens ? l.lens.x + l.lens.r + 3 : 0; m.under = { x: x2, y: lid, w: W - x2 - 3, h: H - lid }; m.ball = { x: round(m.cx - a * 2.6), y: round(m.cy - a * 2.4), w: round(a * 5.2), h: round(a * 4.8) };
      heading();
      m.count = round(clamp(a * a * 9, 1500, 5200));
      m.pts = new Float32Array(m.count * 3); for (let i = 0; i < m.count; i++) { m.pts[i * 3] = 1 / (2.4 + 3.2 * hash(i, 2, 60)); m.pts[i * 3 + 1] = hash(i, 3, 60); m.pts[i * 3 + 2] = hash(i, 4, 60) ** 3 * 1.8; }
      dark = new Uint32Array(W * H).fill(BLACK); lum = new Uint8Array(W * H); who = new Uint8Array(W * H); deepAt = new Float32Array(W * H); coat = new Uint32Array(W * H);
      m.start = tall ? [W - 24, m.ky - 26] : low ? [44, bot - 12] : [round(W * 0.105), round(top + fh * 0.8)];
      if (!old) him.at(m.start[0], m.start[1]); else { fallen = null; him.at(him.x / old.W * W, him.y / old.H * H); }
      for (const k of ORB) side(S[k], tall ? 'top' : flat ? 'left' : 'bottom'); for (const k of ['alone', 'bonded', 'all']) side(S[k], tall ? 'top' : 'left'); for (const k of ['electrons', 'nucleus']) side(S[k], tall ? 'top' : flat ? 'right' : 'left');
    }
    api.keep(k => {
      if (!m) return NONE; HOLD[0] = m.tall ? (k === 'me' || k === 'up' ? null : m.under) : S[k].cap ? m.keys : IS[k] !== undefined ? m.col : k === 'nucleus' ? m.ball : null; HOLD[1] = k === 'nucleus' && !m.tall ? m.col : null;
      const wide = bonded ? 8 : 5.2; m.ball.x = round(m.cx - m.a * wide / 2); m.ball.w = round(m.a * wide); return HOLD;
    });
    /** on a phone on its side the title and its line stand beside the diagram, not across the top of it */
    function heading(off) { const c = api.layer.parentNode && api.layer.parentNode.querySelector('.trip-cap'); if (c) c.style.paddingRight = !off && m && m.flat ? (m.W - m.col.x + 4) * m.px + 'px' : ''; }
    /** where a card stands. The one it was made with is noted first, or its tail stays there */
    function side(s, where) { const p = s.el._plate; if (p && !p.dataset.side) p.dataset.side = s.el._side; s.side(where); }

    /* ---------------------------------------------------------- the view */
    function view() {
      const cy = cos(eye.yaw), sy = sin(eye.yaw), ct = cos(eye.tilt), st = sin(eye.tilt);
      V[0] = cy; V[1] = 0; V[2] = sy; V[3] = st * sy; V[4] = ct; V[5] = -st * cy; V[6] = -ct * sy; V[7] = st; V[8] = ct * cy;
    }
    function turning(dt, t) {
      if (V6.motion && dt > 0) {
        eye.rest = drag ? 0 : eye.rest + dt; const free = clamp((eye.rest - 2.5) / 2, 0, 1);
        if (!drag) { eye.yaw += eye.vy * dt; eye.tilt += eye.vt * dt; const k = exp(-3.2 * dt); eye.vy *= k; eye.vt *= k; }
        if (drag) eye.go = 0;
        else if (bonded || sel && IS[sel] > 1) {                                       // it sways about one angle: where it was turned to, or where somebody left it
          const go = eye.go > 0 || bonded && bk < 1, to = eye.base + (bonded && !sel ? 0.26 : 0.16) * sin(t * 0.32); eye.go -= dt;
          eye.yaw += (to - eye.yaw) * (1 - exp(-dt * (go ? 2.6 : 0.7 * free))); if (go) eye.tilt += (eye.lean - eye.tilt) * (1 - exp(-2.4 * dt));
        } else eye.yaw += 0.13 * (eye.touched ? free : 1) * dt;
      }
      eye.tilt = clamp(eye.tilt, -1.35, 1.35); if (eye.yaw > 40) eye.yaw -= TAU * 6; view();
    }
    /** px a bohr now */
    const scale = () => (deep ? m.a * exp(DEEP * deep.k) : m.a), focus = () => (deep ? at.xa * min(1, deep.k * 8) : 0);

    /* ------------------------------------------------------------ the glow */
    const GS = 2, STEP = 0.5, DEPTH = 3.5, TONE = new Uint8Array(1024), EMAX = 1.7; let GP = null, GM = null, GV = null;
    for (let i = 0; i < 1024; i++) TONE[i] = clamp(round(((i / 1023 * EMAX) ** 0.85 * 6.6 - 0.4) * 16), 0, 126);
    /** what a ray through the thickest part of a 2p gathers: the measure of all the others */
    const UNIT = (() => { let b = 0; for (let x = 0.3; x < 2; x += 0.05) { let s = 0; for (let z = -DEPTH; z <= DEPTH; z += STEP) s += (x * r2p(hypot(x, z))) ** 2; b = max(b, s); } return 1 / b; })();
    function glow(g, dim) {
      const { W, H, cx, cy } = m, s = scale(), z0 = s / m.a, k = dim * z0 ** -1.4, bond = bk > 0;
      dark.fill(BLACK);
      if (k > 0.04) {
        const fx = focus(), half = bond ? max(abs(at.xa - fx), min(abs(at.xb - fx), 9)) : 0, rx = min(W, (3.7 + half * abs(V[0]) + half * 0.1) * s), ry = min(H, (3.7 + half * abs(V[3])) * s), gx0 = max(0, floor((cx - rx) / GS)), gx1 = min(Math.ceil(W / GS), Math.ceil((cx + rx) / GS)), gy0 = max(0, floor((cy - ry) / GS)), gy1 = min(Math.ceil(H / GS), Math.ceil((cy + ry) / GS)), gw = gx1 - gx0 + 1, gh = gy1 - gy0 + 1;
        if (!GP || GP.length < gw * gh) { GP = new Float32Array(gw * gh); GM = new Float32Array(gw * gh); GV = new Float32Array(gw * gh); }
        const w2 = w[1], wx = w[2], wy = w[3], wz = w[4] * 0.4, m5 = w[5] * at.ks * at.ks, m6 = w[6] * at.kt * at.kt, m7 = w[7] * at.ps * at.ps, m8 = w[8] * at.pt * at.pt, U = UNIT * k, xa = at.xa - fx, xb = at.xb - fx, thin = 1 / s, cut = 3.7 * 3.7, alone = w2 + wx + wy + wz > 0.004, pairs = m5 + m6 + m7 + m8 > 0.004, own = shown() === 's2' ? 1 : 0, k0 = shown(), empties = k0 && !ELEC[IS[k0]] ? IS[k0] * 2 + 1 : 0, rest = !shown(), loose1 = 1 - tight, Q = 1 / (PMAX * PMAX), hard = c => { const q = c * Q; return loose1 + tight * (q > 0.34 ? 1 : q < 0.14 ? 0 : (q - 0.14) * 5); };
        for (let j = 0, i = 0; j < gh; j++) {
          const up = (cy - (gy0 + j) * GS - 0.5) * thin;
          for (let q = 0; q < gw; q++, i++) {
            const ri = ((gx0 + q) * GS + 0.5 - cx) * thin; let x = V[0] * ri + V[3] * up + V[6] * DEPTH, y = V[4] * up + V[7] * DEPTH, z = V[2] * ri + V[5] * up + V[8] * DEPTH, open = 1, p = 0, n = 0, v = 0;
            const dx = V[6] * STEP, dy = V[7] * STEP, dz = V[8] * STEP;
            /* is there anything along it? */
            const ya = up - V[3] * xa, xs = ri - V[0] * xa, yb = up - V[3] * xb, xt = ri - V[0] * xb, PX = (gx0 + q) * GS, at0 = min(H - 1, (gy0 + j) * GS) * W + min(W - 1, PX), hid = who[at0] && who[at0 + GS] && who[at0 - GS] && who[at0 + GS * W] && who[at0 - GS * W] && !(empties && (who[at0] === empties || who[at0] === empties + 1)), near = !hid && (xs * xs + ya * ya < cut || bond && xt * xt + yb * yb < cut);
            if (near) for (let d = DEPTH; d >= -DEPTH; d -= STEP, x -= dx, y -= dy, z -= dz) {
              const s2 = y * y + z * z, u = x - xa, ia = ((u * u + s2) * LQ) | 0; let e = 0;
              if (alone && ia < LMAX) {
                const a = TP[ia], a2 = a * a;
                if (wx) { const c0 = u * u * a2, c = c0 * wx * hard(c0); e += c; if (rest) v += c * open * U; else if (u > 0) p += c * open * U; else n += c * open * U; }
                if (wy) { const c0 = y * y * a2, c = c0 * wy * hard(c0); e += c; if (y > 0) p += c * open * U; else n += c * open * U; }
                if (wz) { const c = z * z * a2 * wz; e += c; if (z > 0) p += c * open * U; else n += c * open * U; }
                if (w2) { const f = TS[ia], c = f * f * w2 * (slab ? 1 - slab + slab * 3.4 * exp(-d * d * 7) : 1); e += c * 0.4; if (!own) v += c * open * U; else if (f > 0) p += c * open * U; else n += min(c, 0.02) * open * U; }
              }
              if (pairs) {
                const o = x - xb, ib = ((o * o + s2) * LQ) | 0, a = ia < LMAX ? TP[ia] : 0, b = ib < LMAX ? TP[ib] : 0;
                if (m5) { const f = o * b - u * a, c = f * f * m5; e += c; if (rest) v += c * open * U; else if (f > 0) p += c * open * U; else n += c * open * U; }
                if (m6) { const f = u * a + o * b, c = f * f * m6; e += c; if (f > 0) p += c * open * U; else n += c * open * U; }
                if (m7) { const f = y * (a + b), c0 = f * f * at.ps * at.ps, c = f * f * m7 * hard(c0); e += c; if (f > 0) p += c * open * U; else n += c * open * U; }
                if (m8) { const f = y * (a - b), c = f * f * m8; e += c; if (f > 0) p += c * open * U; else n += c * open * U; }
              }
              open *= 1 - min(0.8, e * UNIT * 1.15);
            }
            GP[i] = p; GM[i] = n; GV[i] = v;
          }
        }
        /* from the grid to the pixels: smooth between four of its points, then dithered; which colour, by lot too */
        const G0 = GLOW[0], G1 = GLOW[1], G2 = GLOW[2], K = 1023 / EMAX, x1 = min(W, (gx1 - 1) * GS), y1 = min(H, (gy1 - 1) * GS);
        for (let y = gy0 * GS; y < y1; y++) {
          const j = ((y / GS) | 0) - gy0, fy = (y % GS) / GS, o = y * W, r = j * gw, ry4 = (y & 3) << 2, rz4 = ((y + 2) & 3) << 2;
          for (let x = gx0 * GS; x < x1; x++) {
            const i = r + ((x / GS) | 0) - gx0, f = (x % GS) / GS, a = (1 - f) * (1 - fy), b = f * (1 - fy), c = (1 - f) * fy, d = f * fy;
            const p = GP[i] * a + GP[i + 1] * b + GP[i + gw] * c + GP[i + gw + 1] * d, n = GM[i] * a + GM[i + 1] * b + GM[i + gw] * c + GM[i + gw + 1] * d, v = GV[i] * a + GV[i + 1] * b + GV[i + gw] * c + GV[i + gw + 1] * d, all = p + n + v;
            if (all < 0.004) continue; let l = (all * K) | 0; if (l > 1023) l = 1023;
            const e = (TONE[l] + B16[(x & 3) | ry4]) >> 4; if (!e) continue;
            const h = (B16[((x + 1) & 3) | rz4] + 0.5) * 0.0625 * all; dark[o + x] = (h < p ? G0 : h < p + n ? G1 : G2)[e > 7 ? 6 : e - 1];
          }
        }
      }
      if (g.buf.length === dark.length && !g.ox && !g.oy) g.buf.set(dark); else for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g.p(x, y, dark[y * W + x]);
    }

    /* -------------------------------------------------------- the surfaces
       Where |psi| is ISO, lit from the upper left: one ray a pixel, from the front to the back, and the first surface it meets. A
       surface that comes or goes has a higher ISO, so it swells and shrinks. The two atoms' lobes meet by themselves: it is their sum */
    const RS = 2.5, SS = 0.38, L0 = [-0.52, 0.6, 0.61];
    let area = null;
    function solids() {
      const { W, H, cx, cy } = m, s = scale(), one = 1 / s, gone = deep ? max(0, 1 - deep.k * 14) : 1, on = []; who.fill(0); area = null;
      for (const o of [2, 3, 4, 5, 6, 7, 8]) if (skin[o] * gone > 0.06) on.push(o); if (!on.length) return;
      const lx = V[0] * L0[0] + V[3] * L0[1] + V[6] * L0[2], ly = V[4] * L0[1] + V[7] * L0[2], lz = V[2] * L0[0] + V[5] * L0[1] + V[8] * L0[2];
      const cut = lerp(ISO, ISO1, tight), iso = o => (o < 5 ? cut : ISO) / min(1, skin[o] * gone), i2 = skin[2] * gone > 0.06 ? iso(2) : 9, i3 = skin[3] * gone > 0.06 ? iso(3) : 9, i4 = skin[4] * gone > 0.06 ? iso(4) : 9, i5 = skin[5] * gone > 0.06 ? iso(5) / at.ks : 99, i6 = skin[6] * gone > 0.06 ? iso(6) / at.kt : 99, i7 = skin[7] * gone > 0.06 ? iso(7) / at.ps : 99, i8 = skin[8] * gone > 0.06 ? iso(8) / at.pt : 99, two = bk > 0, ones = i2 < 9 || i3 < 9 || i4 < 9, pairs = i5 < 99 || i6 < 99 || i7 < 99 || i8 < 99, rest = !shown(), tone = (o, h) => (rest && o === 5 ? 2 : (rest && o === 2 ? 3 : 0) + (h & 1 ? 0 : 1));
      const xa = at.xa, xb = at.xb, ax = V[0] * xa, ay = V[3] * xa, az = V[6] * xa, bx = V[0] * xb, by = V[3] * xb, bz = V[6] * xb, R2 = RS * RS, wide1 = two && xb > -10;
      const X0 = max(1, floor(cx + (min(ax, wide1 ? bx : ax) - RS) * s)), X1 = min(W - 2, Math.ceil(cx + (max(ax, wide1 ? bx : ax) + RS) * s)), Y0 = max(1, floor(cy - (max(ay, wide1 ? by : ay) + RS) * s)), Y1 = min(H - 2, Math.ceil(cy - (min(ay, wide1 ? by : ay) - RS) * s));
      const b = coat; area = [X0, Y0, X1, Y1];
      for (let Y = Y0; Y <= Y1; Y++) {
        const up = (cy - Y) * one, o0 = Y * W;
        for (let X = X0; X <= X1; X++) {
          const ri = (X - cx) * one, qa = R2 - (ri - ax) * (ri - ax) - (up - ay) * (up - ay), qb = wide1 ? R2 - (ri - bx) * (ri - bx) - (up - by) * (up - by) : -1; if (qa <= 0 && qb <= 0) continue;
          let z1 = -99, z0 = 99; if (qa > 0) { const h = sqrt(qa); z1 = az + h; z0 = az - h; } if (qb > 0) { const h = sqrt(qb); z1 = max(z1, bz + h); z0 = min(z0, bz - h); }
          const px = V[0] * ri + V[3] * up, py = V[4] * up, pz = V[2] * ri + V[5] * up; let hit = 0, d = z1, x = 0, y = 0, z = 0, a = 0, c = 0, u = 0, v = 0;
          for (let turns = 0, fine = 0; d >= z0 || fine; ) {                          // forward in steps, then halve the step that went in
            x = px + V[6] * d; y = py + V[7] * d; z = pz + V[8] * d; const yz = y * y + z * z; u = x - xa; v = x - xb;
            const ia = ((u * u + yz) * LQ) | 0; a = ia < LMAX ? TP[ia] : 0; let h = 0;
            if (ones) { if (abs(u) * a > i2) h = u > 0 ? 5 : 6; else if (abs(y) * a > i3) h = y > 0 ? 7 : 8; else if (abs(z) * a > i4) h = z > 0 ? 9 : 10; }
            if (pairs && !h) {
              const ib = ((v * v + yz) * LQ) | 0; c = ib < LMAX ? TP[ib] : 0; const e = u * a, f = v * c;
              if (i5 < 99 && abs(e - f) > i5) h = f > e ? 11 : 12; else if (i7 < 99 && abs(y) * (a + c) > i7) h = y > 0 ? 15 : 16; else if (i6 < 99 && abs(e + f) > i6) h = e + f > 0 ? 13 : 14; else if (i8 < 99 && abs(y * (a - c)) > i8) h = y * (a - c) > 0 ? 17 : 18;
            }
            if (h) { hit = h; if (++turns > 4) break; if (!fine) fine = SS; fine /= 2; d += fine; } else if (fine) { if (++turns > 4) break; fine /= 2; d -= fine; } else d -= SS;
          }
          if (!hit) continue;
          /* which way it faces: psi falls off across it, and that is known in one line (the slope of e^-zr is -z times itself) */
          const o = (hit - 1) >> 1, sg = hit & 1 ? 1 : -1, ra = sqrt(u * u + y * y + z * z) || 1, rb = sqrt(v * v + y * y + z * z) || 1; let nx, ny, nz;
          if (o === 2 || o === 5 || o === 6) { const p = ZP * u * a / ra, q = o === 2 ? 0 : (o === 5 ? -1 : 1) * ZP * v * c / rb; nx = a + (o === 2 ? 0 : o === 5 ? -c : c) - p * u - q * v; ny = -(p + q) * y; nz = -(p + q) * z; }
          else if (o === 4) { const p = ZP * z * a / ra; nx = -p * u; ny = -p * y; nz = a - p * z; }
          else { const q0 = o === 3 ? 0 : o === 7 ? c : -c, p = ZP * y * a / ra, q = ZP * y * q0 / rb; nx = -p * u - q * v; ny = a + q0 - (p + q) * y; nz = -(p + q) * z; }
          const n = (o === 5 ? sg : -sg) / (sqrt(nx * nx + ny * ny + nz * nz) || 1), lit = (nx * lx + ny * ly + nz * lz) * n, face = (nx * V[6] + ny * V[7] + nz * V[8]) * n;
          const i = o0 + X; who[i] = hit; deepAt[i] = d;
          const empty = !ELEC[o], t = lit * 2.7 + face * 1.1 + 0.9 + (bay(X, Y) - 0.5) * 1.1, C = SOLID[tone(o, hit)];
          b[i] = empty && (X + Y) & 1 ? 0 : C[t < 0 ? 0 : t > 5 ? 5 : t | 0];
        }
      }
      /* its edge: where the next pixel is nobody's, or another one's further back */
      for (let Y = Y0; Y <= Y1; Y++) for (let X = X0, i = Y * W + X0; X <= X1; X++, i++) {
        const h = who[i]; if (!h) continue; const d = deepAt[i] - 0.3; let e = false;
        for (let k = 0; k < 4 && !e; k++) { const j = i + (k === 0 ? 1 : k === 1 ? -1 : k === 2 ? W : -W), q = who[j]; e = q !== h && (!q || deepAt[j] < d); }
        if (e && (ELEC[(h - 1) >> 1] || (X + Y) % 5 < 3)) b[i] = RIM[tone((h - 1) >> 1, h)];
        else if (rest && !e && h < 11) for (const j of [i + 1, i + W]) { const q = who[j]; if (q && q < 11 && (q - 1) >> 1 !== (h - 1) >> 1) { b[i] = BLACK; break; } }       // a dark seam where two orbitals go through each other
      }
    }

    /** onto the glow, which left out what they hide */
    function dress(g) { if (!area) return; const [X0, Y0, X1, Y1] = area, W = m.W, b = g.buf; for (let Y = Y0; Y <= Y1; Y++) for (let i = Y * W + X0, e = Y * W + X1; i <= e; i++) if (who[i] && coat[i]) b[i] = coat[i]; }

    /* ---------------------------------------------------------- the points */
    /** one color for all the points of an orbital, or null: rose and blue */
    const shade = (o, k1) => (k1 ? (IS[k1] === o ? null : DOT[4]) : o < 2 ? DOT[3] : o === 2 || o === 5 ? DOT[2] : null);
    const front = []; let nf = 0;
    function points(g, t, dim) {
      const { W, H, cx, cy, count: n, pts } = m, b = g.buf, s = scale(), fx = focus(), hx = him.x, hy = him.y, near = him.hidden ? 0 : him.R * him.R, low = (1 - dim) * 4, k1 = shown();
      lum.fill(0); nf = 0;
      for (let o = 0; o < NO; o++) {
        const many = round(n * frac[o] * (o === 0 ? 0.5 : 1)); if (!many) continue;
        const own = hunt && hunt.o === o, cutS = o === 1 && slab > 0 ? slab : 0, quiet = k1 && IS[k1] !== o && o ? 1.4 : 0, D0 = DOT[0], D1 = DOT[1], sOnly = shade(o, k1), hard = o === 2 || o === 3 || o === 7 ? tight * 7 : 0;
        for (let i = 0, j = 0; i < many; i++, j += 3) {
          const a = t * pts[j] + pts[j + 1], k = floor(a), f = a - k, q = ((i * 7 + o * 911 + k * 1777) & (M - 1)) * 4;
          if (!place(o, q, hash(i, k, 21), o > 4 ? hash(i, k, 22) : 0)) continue;
          const u = at.X - fx, v = at.Y, z = at.Z, depth = V[6] * u + V[7] * v + V[8] * z, thick = at.V < 0 ? -at.V : at.V;
          let l = (f < 0.14 ? f / 0.14 : f < 0.34 ? 1 : (1 - f) / 0.66) * (0.5 + thick * 3.3) + thick * 1.3 + pts[j + 2] * 0.5 + 0.15 + clamp(depth * 0.62, -1.5, 1.5) - low - quiet; if (hard && thick < 0.5) l -= hard * (0.5 - thick); if (cutS) l += cutS * (1.4 - depth * depth * 3.2);
          let X = cx + (V[0] * u + V[2] * z) * s, Y = cy - (V[3] * u + V[4] * v + V[5] * z) * s;
          if (own) { const c = clamp(hunt.c * 1.7 - 0.7 * hash(i, 8, 1), 0, 1); if (c >= 1) continue; X = lerp(X, hunt.x, c); Y = lerp(Y, hunt.y, c); l += low + c * 1.2; }
          if (l < -0.5) continue;
          X = floor(X + 0.5); Y = floor(Y + 0.5); if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
          const p = Y * W + X, dx = X - hx, dy = Y - hy, dd = dx * dx + dy * dy;
          if (wake > 0 && dd < 1500) l += 2 * wake * (1 - dd / 1500);
          const h = who[p];
          if (h) {                                                                    // on a shape: among the others only its own points lie on it, and of the s none, or nobody could tell the shapes apart
            if (depth < deepAt[p]) l -= 1.5;                                           // inside: seen through its skin
            if (!k1 && (h - 1) >> 1 !== o) { if (o < 2 && frac[1] > 0.05) continue; l -= 2; }
          }
          if (l < 0) continue; l = l > 6 ? 6 : l | 0; if (lum[p] > l) continue;
          const c = (sOnly || (at.V > 0 ? D0 : D1))[l]; lum[p] = l + 1; b[p] = c;
          if (dd < near && depth > 0.35 && l >= 2) { front[nf++] = X; front[nf++] = Y; front[nf++] = c; }
        }
      }
    }
    /** the electrons: where each was found last. It shows for a moment, then it is anywhere again */
    const LONERS = [0, 0, 1, 1, 2, 3], SHARED = [5, 5, 7, 7];
    function found(g, t, dim) {
      if (dim < 0.6 || deep) return; const s = scale(), of = bonded ? SHARED : LONERS, k1 = shown();
      for (let e = 0; e < of.length; e++) {
        const o = of[e]; if (k1 && IS[k1] !== o || frac[o] < 0.2) continue;
        const a = t / (2.1 + e * 0.37) + e * 0.41, k = floor(a), f = a - k; if (f > 0.42) continue;
        let ok = false; for (let i = 0; i < 12 && !ok; i++) ok = place(o, floor(hash(e, k, 77 + i) * M) * 4, hash(e, k, 101 + i), hash(e, k, 131 + i)); if (!ok) continue;
        const X = round(m.cx + (V[0] * at.X + V[2] * at.Z) * s), Y = round(m.cy - (V[3] * at.X + V[4] * at.Y + V[5] * at.Z) * s), C = shade(o, k1) || (at.V > 0 ? DOT[0] : DOT[1]);
        if (f > 0.03 && f < 0.17) for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.p(X + i, Y + j, C[5]);
        g.p(X, Y, f < 0.3 ? WHITE : C[5]);
      }
    }

    /* ------------------------------------------- the axes, and the empty one */
    const xy = (x, y, z, s) => [m.cx + (V[0] * x + V[2] * z) * s, m.cy - (V[3] * x + V[4] * y + V[5] * z) * s];
    const LET = { x: null, y: null, z: null };
    function axis(g, k, x0, x1, lit) {                                                 // back: what is behind the middle, or in front of it
      const s = scale(), i = 'xyz'.indexOf(k), P0 = [0, 0, 0], P1 = [0, 0, 0]; P0[i] = x0; P1[i] = x1; const a = xy(...P0, s), b = xy(...P1, s), n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1])), toward = V[6 + i];
      for (let j = 0; j <= n; j++) { const u = j / (n || 1), d = lerp(x0, x1, u) * toward, X = round(lerp(a[0], b[0], u)), Y = round(lerp(a[1], b[1], u)); if ((j & 1) && d < -0.4) continue; g.p(X, Y, lit ? CREAM : AX[clamp(floor(2 + d * 0.7 + (d > 0 ? 0.6 : 0)), 1, 3)]); }
      const L = hypot(b[0] - a[0], b[1] - a[1]) || 1, e = 6; LET[k] = [b[0] + (n > 5 ? (b[0] - a[0]) / L * e : 0), b[1] + (n > 5 ? (b[1] - a[1]) / L * e : -e)];
    }
    function letters(g) { const n = m.n; for (const k in LET) { const q = LET[k]; if (q) write(g, k, q[0] - wide(k, n) / 2, q[1] - n / 2, litAxis() === k ? CREAM : SL[7], n, true); } }
    const litAxis = () => { const k = shown(); return k === 'px' ? 'x' : k === 'py' ? 'y' : k === 'pz' ? 'z' : null; };
    function lines(g) {
      LET.x = LET.y = LET.z = null; if (deep && deep.k > 0.02) return; const l = litAxis(), L = m.flat ? 2.7 : m.tall ? 2.7 : 3.45;
      if (bk > 0) axis(g, 'x', max(at.xb, -FAR) - 3.6, at.xa + (m.tall ? 2.5 : 3.6), false); else for (const k of ['x', 'y', 'z']) axis(g, k, -L, L, l === k);
    }
    /** the silhouette of the empty 2pz among the others: the points of its surface that we see edge-on, dashed, hidden by what is in front of them */
    function outline(g, k) {
      if (k <= 0.02) return; const s = scale(), W = m.W, H = m.H, en = V[8], ep = sqrt(max(1e-6, 1 - en * en)), ux = V[2], uy = V[5], ul = hypot(ux, uy) || 1, ax = ux / ul, ay = uy / ul, n = 180;      // on the screen its axis runs along (ax, ay), foreshortened by ep
      for (let d = -1; d <= 1; d += 2) {
        const e = en * d;
        for (let i = 0; i < n; i++) {
          if (i % 6 > 2 || hash(i, d, 7) >= k) continue;
          const f = (i + 0.5) / n * TAU, cf = cos(f), sf = sin(f); let p = SKIN[0], v = p[2] * e + p[3] * ep * cf;
          for (let j = 1; j < SKIN.length; j++) {
            const q = SKIN[j], r = q[2] * e + q[3] * ep * cf;
            if (v > 0 !== r > 0) {                                                     // cf counts toward us, so across the axis on the screen it is the rest of it
              const h = v / (v - r), a = lerp(p[0], q[0], h), b = lerp(p[1], q[1], h), along = a * ep - b * cf * e, over = b * sf, z = a * e + b * cf * ep;
              const X = round(m.cx + (ax * along * d - ay * over) * s), Y = round(m.cy - (ay * along * d + ax * over) * s);
              if (X >= 0 && Y >= 0 && X < W && Y < H && !(who[Y * W + X] && deepAt[Y * W + X] > z)) g.p(X, Y, LINE[z > 0 ? 1 : 0]);
            }
            p = q; v = r;
          }
        }
      }
    }

    /* --------------------------------------------------------- catching one */
    const WHO = [2, 1, 3, 1, 0, 2, 3, 0], WHO2 = [5, 7, 5, 7];
    function grab() {
      if (hunt && V6.motion && hunt.t < 0.5) return;                                 // a double click is one click
      if (deep) leaveDeep();
      const k1 = sel && ELEC[IS[sel]] ? IS[sel] : -1, who = bonded ? WHO2 : WHO; let o = k1 >= 0 ? k1 : who[count % who.length], x = m.cx, y = m.cy; const s = m.a; count++;
      for (let i = 0; i < 90; i++) {                                                  // by lot, but where it can be seen
        if (!place(o, floor(hash(count, i, 91) * M) * 4, hash(count, i, 92), hash(count, i, 93))) continue;
        const q = xy(at.X, at.Y, at.Z, s); x = round(q[0]); y = round(q[1]);
        if (x > 8 && x < m.W - 8 && y > m.top + 6 && y < m.H - 8 && hypot(x - him.x, y - him.y) > him.R + 6 && hypot(x - xy(at.xa, 0, 0, s)[0], y - m.cy) > m.a * (o ? 0.4 : 0.1) && way.clear(x, y, 6)) break;
      }
      hunt = { o, x, y, t: 0, c: 0, dim: 1, plus: at.V > 0 };
      him.look(x, y); if (!fallen) him.act('gasp', 1.2);
      api.play('atom.electrons');
      if (!V6.motion) { hunt.c = 1; hunt.dim = 0.3; }
    }
    const HUNT = [0.32, 1.35, 3.1];                                                  // s: together, held, spread again
    function hunting(dt) {
      if (!hunt) return;
      hunt.t += dt; const h = hunt.t;
      if (!V6.motion) { if (h > 6) { hunt = null; him.look(null); } return; }
      if (h < HUNT[0]) { hunt.c = ease.inQuad(h / HUNT[0]); hunt.dim = 1 - 0.7 * hunt.c; }
      else if (h < HUNT[1]) { hunt.c = 1; hunt.dim = 0.3; }
      else if (h < HUNT[2]) { const u = (h - HUNT[1]) / (HUNT[2] - HUNT[1]); hunt.c = 1 - ease.inOutQuad(u); hunt.dim = lerp(0.3, 1, u); }
      else { hunt = null; him.look(null); }
    }
    function caught(g) {
      if (!hunt || hunt.c < 0.55) return;
      const { x, y, t: h } = hunt, k = V6.motion ? clamp((h - HUNT[0]) / (HUNT[1] - HUNT[0]), 0, 1) : 0.45, live = h < HUNT[1] || !V6.motion;
      if (live) for (const o of [0, 0.36]) { const u = k * 1.3 - o; if (u <= 0 || u >= 1) continue; const r = 4 + 20 * ease.outCubic(u), n = Math.ceil(r * 7); for (let i = 0; i < n; i++) { const a = i / n * TAU, X = round(x + cos(a) * r), Y = round(y + sin(a) * r); if (bay(X, Y) > u * 1.05 - 0.1) g.p(X, Y, u < 0.4 ? LY[3] : u < 0.7 ? LY[1] : LY[0]); } }
      const w = live ? (k < 0.12 ? 5 : k < 0.6 ? 3 : 2) : 1;
      for (let i = 1; i <= w; i++) { const c = i === 1 ? LY[5] : i < 4 ? LY[3] : LY[1]; g.p(x - i, y, c); g.p(x + i, y, c); g.p(x, y - i, c); g.p(x, y + i, c); }
      if (live) for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.p(x + i, y + j, LY[3]);
      g.p(x, y, WHITE);
    }

    /* --------------------------------------------------------- the nucleus */
    const NUC = (() => {                                                             // twelve, packed: pushed apart, pulled together, until they lie still
      const R = rng(66), b = []; for (let i = 0; i < 12; i++) b.push({ kind: [0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0][i], x: (R() - 0.5) * 3, y: (R() - 0.5) * 3, z: (R() - 0.5) * 3, vx: 0, vy: 0, vz: 0 });
      return b;
    })();
    function pack(dt, noise) {
      const n = max(1, round(dt * 60)), h = dt / n;
      for (let s = 0; s < n; s++) {
        for (const p of NUC) { p.fx = -p.x * 60; p.fy = -p.y * 60; p.fz = -p.z * 90; }
        for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) { const p = NUC[i], q = NUC[j], dx = p.x - q.x, dy = p.y - q.y, dz = p.z - q.z, d = sqrt(dx * dx + dy * dy + dz * dz) || 0.01; if (d < 1.72) { const f = (1.72 - d) * 420 / d; p.fx += dx * f; p.fy += dy * f; p.fz += dz * f; q.fx -= dx * f; q.fy -= dy * f; q.fz -= dz * f; } }
        for (const p of NUC) { const e = exp(-7 * h); p.vx = (p.vx + (p.fx + (Math.random() - 0.5) * noise) * h) * e; p.vy = (p.vy + (p.fy + (Math.random() - 0.5) * noise) * h) * e; p.vz = (p.vz + (p.fz + (Math.random() - 0.5) * noise) * h) * e; p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h; }
      }
    }
    for (let i = 0; i < 160; i++) pack(1 / 60, 0);
    const DIVE = [2.7, 5.2, 2.0];                                                     // s: in, there, out
    function closer() {
      if (deep && !V6.motion) { deep = null; return; }
      api.play('atom.nucleus', { step: deep && deep.phase === 1 ? 1 : 0 });
      if (deep && deep.phase === 1) { deep.t = 0; knock(16); return; }
      if (deep && deep.phase === 0) return;
      if (deep) { deep.phase = 0; deep.t = DIVE[0] * inv(deep.k); return; }
      hunt = null; deep = { phase: 0, t: 0, k: 0, met: false };
      const need = m.low ? 40 : 52, d = hypot(him.x - m.cx, him.y - m.cy); loose();
      if (d < need) { const a = d < 1 ? PI : Math.atan2(him.y - m.cy, him.x - m.cx); him.goTo(m.cx + cos(a) * need * 1.15, m.cy + sin(a) * need); }
      him.look(m.cx, m.cy);
      if (!V6.motion) { deep.phase = 1; deep.k = 1; }
    }
    const inv = k => { let a = 0, b = 1; for (let i = 0; i < 20; i++) { const c = (a + b) / 2; if (ease.inOutSine(c) < k) a = c; else b = c; } return a; };
    function knock(v) { for (const p of NUC) { const d = hypot(p.x, p.y, p.z) || 1; p.vx += p.x / d * v; p.vy += p.y / d * v; p.vz += p.z / d * v * 0.4; } }
    function leaveDeep() { if (!deep) return; if (!V6.motion) { deep = null; return; } if (deep.phase !== 2) { deep.t = DIVE[2] * inv(1 - deep.k); deep.phase = 2; } }
    function diving(dt) {
      if (!deep) return;
      deep.t += dt;
      if (!V6.motion) { if (deep.t > 8) { deep = null; him.look(null); } return; }
      if (deep.phase === 0) {
        deep.k = ease.inOutSine(clamp(deep.t / DIVE[0], 0, 1));
        if (!deep.met && deep.k > 0.9) { deep.met = true; knock(9); if (!fallen) him.act('gasp', 1.4); }
        if (deep.t >= DIVE[0]) { deep.phase = 1; deep.t = 0; }
      } else if (deep.phase === 1) { if (deep.t > DIVE[1] && !S.nucleus.on || deep.t > 14) leaveDeep(); }
      else { deep.k = 1 - ease.inOutSine(clamp(deep.t / DIVE[2], 0, 1)); if (deep.t >= DIVE[2]) { deep = null; him.look(null); } }
      if (deep && deep.k > 0.6 && dt > 0) pack(min(dt, 0.05), 260);
    }
    /** where the nucleus of the first atom is on the screen, and the second one's */
    const core = b => xy((b ? at.xb : at.xa) - focus(), 0, 0, scale());
    function nucleus(g, t) {
      const rb = (m.low ? 7 : 10) * exp(DEEP * ((deep ? deep.k : 0) - 1)), on = S.nucleus.on;
      if (rb < 1) {
        const n = V6.motion ? 0.5 + 0.5 * sin(t * 1.9) : 0.7;
        for (let i = 0; i < (bk > 0 ? 2 : 1); i++) {
          const q = core(i), x = round(q[0]), y = round(q[1]); if (x < -4 || x > m.W + 4) continue;
          for (let j = 1; j <= (n > 0.55 ? 2 : 1); j++) { const c = j === 1 ? LY[5] : LY[3]; g.p(x - j, y, c); g.p(x + j, y, c); g.p(x, y - j, c); g.p(x, y + j, c); } g.p(x, y, WHITE);
          if (on && !i) ring(g, x, y, 7);
        }
        return;
      }
      const [cx, cy] = core(0), r = max(1, round(rb * 2) / 2), R = rb * 2.9, L = [LN[2], LN[3], LN[4], LN[5], LY[0]];
      g.light(round(cx), round(cy), round(R * 2.3), round(R * 2.1), L, { pow: 1.2, k: 0.95 });
      const o = NUC.map((p, i) => i).sort((a, b) => NUC[a].z - NUC[b].z), pos = p => [round(cx + p.x * rb), round(cy + p.y * rb)];
      if (on) for (const i of o) { const q = pos(NUC[i]); g.ring(ball(NUC[i].kind, r), q[0], q[1], CREAM); }
      for (const i of o) { const q = pos(NUC[i]); g.spr(ball(NUC[i].kind, r), q[0], q[1]); }
    }
    function ring(g, x, y, r) { const n = Math.ceil(r * 8); for (let i = 0; i < n; i++) { const a = i / n * TAU; g.p(round(x + cos(a) * r), round(y + sin(a) * r), CREAM); } }

    /* --------------------------------------------------------- the diagram
       Energy goes up. A box is an orbital, an arrow in it an electron, up and down its two spins */
    const EDGE = col(SL[4]), FILL = col(LN[3]), TXT = col(SL[8]), DIM = col(SL[3]), ARROW = [col(LY[4]), col(P.deep)];
    function arrow(g, x, y, h, up, c) { g.vl(x, y, h, c); const e = up ? y + 1 : y + h - 2; g.p(x - 1, e, c); g.p(x + 1, e, c); if (h > 8) { const f = up ? y + 2 : y + h - 3; g.p(x - 2, f, c); g.p(x + 2, f, c); } }
    function boxAt(g, o) {
      const q = m.box[ORB[o]], s = S[ORB[o]], on = sel === ORB[o], n = ELEC[o], h = q.h - 4, y = q.y + 2, mid = q.x + (q.w >> 1), d = q.w > 12 ? 3 : 2, c = ARROW[on ? 1 : 0];
      if (s.on) g.box(q.x - 2, q.y - 2, q.w + 4, q.h + 4, CREAM, 1);
      g.r(q.x, q.y, q.w, q.h, on ? CREAM : EDGE); g.r(q.x + 1, q.y + 1, q.w - 2, q.h - 2, on ? CREAM : FILL);
      if (n === 1) arrow(g, mid, y, h, true, c); else if (n) { arrow(g, mid - d, y, h, true, c); arrow(g, mid + d, y, h, false, c); }
    }
    function dots(g, x0, y0, x1, y1, c) { const n = max(abs(x1 - x0), abs(y1 - y0)); for (let i = 1; i < n; i += 2) g.p(round(lerp(x0, x1, i / n)), round(lerp(y0, y1, i / n)), c); }
    function diagram(g) {
      const B = m.box, n = m.n, b = m.b, x = m.left, half = b >> 1, y0 = (bonded ? B.sigmaAnti : B.px).y - 3, y1 = (bonded ? B.sigma : B.s1).y + b + 1;
      g.vl(x, y0, y1 - y0, DIM); g.hl(x - 1, y0 + 1, 3, DIM); g.hl(x - 2, y0 + 2, 5, DIM);
      if (bonded) {
        const y = m.dy, w = b - 3, cx = B.pi.x + half, xl = cx - half - 8 - w, xr = cx + half + 9;      // the two atoms' own 2p on both sides, and which goes where
        for (const o of PAIR) { const q = B[ORB[o]], yq = q.y + half; dots(g, xl + w, y, q.x - 1, yq, DIM); dots(g, xr - 1, y, q.x + b, yq, DIM); }
        for (const X of [xl, xr]) { g.hl(X, y, w, EDGE); write(g, '2p', X + ((w - wide('2p', n)) >> 1), y - n - 2, TXT, n); }
        for (const o of PAIR) boxAt(g, o);
        for (const [k, s] of [['sigmaAnti', 'S*'], ['piAnti', 'P*'], ['pi', 'P'], ['sigma', 'S']]) write(g, s, B[k].x + b + 4, B[k].y + round((b - n) / 2), S[k].on || sel === k ? CREAM : TXT, n, true);
        return;
      }
      const yb = round((B.s2.y + b + B.s1.y) / 2); for (const j of [-2, 2]) for (let i = -2; i <= 2; i++) g.p(x + i, yb + j - (i >> 1), DIM); g.r(x, yb - 1, 1, 3, BLACK);      // the 1s is much further down than there is room for
      for (const o of LONE) boxAt(g, o);
      const lab = (s, k) => write(g, s, x + 4, B[k].y + round((b - n) / 2), TXT, n); lab('2p', 'px'); lab('2s', 's2'); lab('1s', 's1');
      for (const [k, s] of [['px', 'x'], ['py', 'y'], ['pz', 'z']]) write(g, s, B[k].x + half - (wide(s, n) >> 1), B[k].y + b + 1, S[k].on || sel === k ? CREAM : TXT, n);
    }

    /* ----------------------------------------------------------------- him */
    function loose() { fallen = null; him.let(); }
    function fall() {
      if (V6.motion && fallen && fallen.t < 0.4) return;                             // a double click is one click
      if (deep) leaveDeep(); api.play('atom.me');
      if (!V6.motion) { const there = hypot(him.x - m.start[0], him.y - m.start[1]) < 8; him.at(there ? m.cx - m.a * 2.6 : m.start[0], there ? m.cy + m.a * 2 : m.start[1]); return; }
      fallen = { t: 0, u: 0, from: [him.x, him.y], top: [m.cx - m.a * 0.55, -20], asked: true };
      him.hold(() => { if (!fallen) return null; fallen.asked = true; return falling(); }, 'gasp');
    }
    /** out at the bottom, in at the top, through the middle, slowest there, and back to where he was */
    function falling() {
      const F = fallen, u = F.u, e = m.start;
      if (u < 0.3) { const v = u / 0.3; return [F.from[0], F.from[1] - sin(min(1, v * 2.4) * PI) * 4 + v * v * (m.H + 24 - F.from[1])]; }
      const v = (u - 0.3) / 0.7, w = v < 0.5 ? 0.5 - 0.5 * (1 - v * 2) ** 1.5 : 0.5 + 0.5 * (v * 2 - 1) ** 1.5, mx = m.cx + m.a * 0.1;
      return [v < 0.5 ? lerp(F.top[0], mx, ease.inOutSine(v * 2)) : lerp(mx, e[0], ease.inOutSine(v * 2 - 1)), w < 0.5 ? lerp(F.top[1], m.cy, w * 2) : lerp(m.cy, e[1], ease.outQuad(w * 2 - 1))];
    }
    function think(dt, t) {
      if (was !== V6.motion) { was = V6.motion; hunt = deep = null; loose(); him.look(null); if (!was) settle(); }
      if (card > 0 && (card -= dt) <= 0 && !S.electrons.el.matches(':focus-visible')) S.electrons.el.dispatchEvent(new Event('pointerleave'));
      if (mute && !S[mute].on) mute = null;
      hunting(dt); diving(dt); turning(dt, t);
      if (!V6.motion) { wake = 0; settle(); return; }
      if (dt > 0) {
        if (bonded ? bk < 1 : bk > 0) { bk = clamp(bk + (bonded ? dt / 2.3 : -dt / 1.3), 0, 1); }
        apartNow();
        for (let o = 0; o < NO; o++) { const q = aim(o); frac[o] = V6.approach(frac[o], q[0], 7, dt); w[o] = V6.approach(w[o], q[1], 7, dt); if (w[o] < 0.004) w[o] = 0; if (frac[o] < 0.004) frac[o] = 0; skin[o] = V6.approach(skin[o], body(o), 8, dt); }
        slab = V6.approach(slab, shown() === 's2' ? 1 : 0, 7, dt); if (slab < 0.01) slab = 0; tight = V6.approach(tight, shown() ? 0 : 1, 7, dt);
      }
      if (fallen) {
        fallen.t += dt; fallen.u += dt / 4.2; fallen.asked = false;
        if (!fallen.jumped && fallen.u >= 0.3) { fallen.jumped = true; him.x = fallen.top[0]; him.y = fallen.top[1]; him.vx = him.vy = 0; }
        if (fallen.u > 0.42 && !fallen.wow) { fallen.wow = true; him.act('cheer', 1e9); }
        if (fallen.u >= 1) { loose(); him.act('float', 0.4); }
      }
      wake = V6.approach(wake, fallen && fallen.u > 0.3 ? 1 : 0, 5, dt);
    }

    /* --------------------------------------------------------------- frame */
    function frame(g, t, dt) {
      if (!m) return;
      think(dt, t); him.update(dt, t);
      if (fallen && fallen.asked === false && dt > 0 && V6.motion) fallen = null;         // he was pushed: he goes his own way
      const dim = hunt ? hunt.dim : 1;
      solids(); glow(g, 0.35 + 0.65 * dim); dress(g); lines(g);
      points(g, t, dim);
      if (!deep || deep.k < 0.02) outline(g, shown() ? 0 : bonded ? 1 - bk * 6 : dim * (1 - skin[4]));
      found(g, t, dim);
      letters(g);
      nucleus(g, t); caught(g);
      him.draw(g, { outline: S.me.on ? CREAM : null });
      for (let i = 0; i < nf; i += 3) g.p(front[i], front[i + 1], front[i + 2]);
      if (tick) { tick.t += dt; const u = tick.t / 0.45; if (u < 1 && V6.motion) for (let a = 0; a < 30; a++) { const q = a / 30 * TAU, x = round(tick.x + cos(q) * (3 + u * 7)), y = round(tick.y + sin(q) * (3 + u * 7)); if (bay(x, y) > u) g.p(x, y, CREAM); } else tick = null; }
      diagram(g); way.draw(g, t);
      seat();
      H.frame();
    }
    function seat() {
      const big = deep && deep.k > 0.9, q = core(0), on = list();
      for (const s of [S.alone, S.bonded, S.all]) s.seat(s.kx, m.ky, s.kw, s.kh);
      for (let o = 0; o < NO; o++) { const b = m.box[ORB[o]]; S[ORB[o]].seat(b.x + b.w / 2, b.y + b.h / 2, b.w, b.h, on.indexOf(o) >= 0); }
      S.nucleus.seat(q[0], q[1], big ? (m.low ? 40 : 56) : 12, big ? (m.low ? 40 : 56) : 12);
      const r = round(m.a * (bonded ? 3.4 : 2.7)), h = round(m.a * 2.6); S.electrons.seat(m.cx, m.cy, r * 2, h * 2, !deep);
      const b = him.box(); S.me.seat(b.x, b.y, b.w, b.h, !him.hidden && b.y > -10 && b.y < m.H + 10);
    }
    const inBox = (k, x, y) => { const b = m.box[k]; return x >= b.x - 1 && x <= b.x + b.w && y >= b.y - 1 && y <= b.y + b.h; };
    const onAxis = (k, x, y) => { const q = !bonded && LET[k]; return !!q && abs(x - q[0]) < 6 && abs(y - q[1]) < 6; };
    const cloud = (x, y) => { const u = (x - m.cx) / (m.a * (bonded ? 4.4 : 3.3)), v = (y - m.cy) / (m.a * 3.3); return u * u + v * v < 1 && y > m.top; };
    const H = A.shapes(api, [
      { S: S.up, has: way.has },
      ...ORB.map(k => ({ S: S[k], has: (x, y) => inBox(k, x, y) || k === 'px' && onAxis('x', x, y) || k === 'py' && onAxis('y', x, y) || k === 'pz' && onAxis('z', x, y) })),
      { S: S.me, has: (x, y) => him.has(x, y) },
      { S: S.nucleus, has: (x, y) => { const q = core(0); return hypot(x - q[0], y - q[1]) < (deep && deep.k > 0.9 ? (m.low ? 21 : 29) : 6); } },
      { S: S.electrons, has: () => false }                                             // the cloud has a click (below), not a hover: its card would lie over what one looks at
    ]);

    /* ------------------------------------------------------------ the visitor */
    function pointer(e) {
      if (!m) return;
      const ev = e.ev || {}; finger = ev.pointerType === 'touch' || ev.pointerType === 'pen';
      mouse = e.type === 'leave' || e.ui || finger ? null : [e.x, e.y];
      if (drag) {
        if (e.type === 'move') {
          const dx = e.x - drag.x, dy = e.y - drag.y; if (!drag.on && hypot(e.x - drag.x0, e.y - drag.y0) * m.px < 5) return;
          const k = 1 / (m.a * 2.2), now = performance.now(), s = max(0.008, (now - drag.t) / 1000); drag.on = true; eye.touched = true;
          eye.yaw += dx * k; eye.tilt += dy * k; eye.vy = lerp(eye.vy, dx * k / s, 0.35); eye.vt = lerp(eye.vt, dy * k / s, 0.35); drag.x = e.x; drag.y = e.y; drag.t = now; eye.base = eye.yaw; return;
        }
        const d = drag; drag = null; cursor('');
        if (d.on) { if (performance.now() - d.t > 80) eye.vy = eye.vt = 0; eye.vy = clamp(eye.vy, -4, 4); eye.vt = clamp(eye.vt, -3, 3); eye.base = eye.yaw; eye.rest = 0; if (!V6.motion) eye.vy = eye.vt = 0; return; }
        if (e.type === 'up') tap(d.x0, d.y0);
        return;
      }
      if (H.pointer(e)) return;
      if (e.type !== 'down' || e.ui || ev.button) return;
      drag = { x: e.x, y: e.y, x0: e.x, y0: e.y, t: performance.now(), on: false }; eye.vy = eye.vt = 0; cursor('grabbing');
    }
    function cursor(c) { const s = document.getElementById('stage'); if (s) s.style.cursor = c; }
    /** a click that did not turn it: on the cloud it catches one, beside it he swims there */
    function tap(x, y) {
      loose(); if (deep) { leaveDeep(); return; }
      if (cloud(x, y)) { grab(); S.electrons.el.dispatchEvent(new Event('pointerenter')); card = 5; return; }
      tick = { x, y, t: 0 }; him.look(x, y); him.goTo(x, y, () => him.look(null));
    }
    const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    function key2(ev) {
      finger = false;
      if (document.activeElement === S.me.el) { const r = him.key(ev); if (r) fallen = null; return r; }        // on him they push his drop, as everywhere; else they turn the atom
      const k = ARROWS[ev.key]; if (!k) return false;
      eye.touched = true; eye.rest = 0;
      if (V6.motion) { eye.vy = clamp(eye.vy + k[0] * 0.9, -2.4, 2.4); eye.vt = clamp(eye.vt + k[1] * 0.7, -1.8, 1.8); } else { eye.yaw += k[0] * 0.26; eye.tilt += k[1] * 0.2; }
      eye.base = eye.yaw + k[0] * 0.3; return true;
    }
    function start() { hunt = deep = fallen = tick = drag = null; mouse = null; card = 0; sel = mute = null; bonded = false; was = V6.motion; eye.touched = false; eye.yaw = -0.55; eye.tilt = 0.36; eye.base = -0.42; eye.go = 0; settle(); press(); }
    start();
    return {
      layout, frame, pointer, key: key2, keyup: ev => him.keyup(ev),
      esc() { if (deep && deep.phase !== 2) { leaveDeep(); return true; } return false; },
      enter() { start(); heading(); him.leave(); him.at(m.start[0], m.start[1]); },
      leave() { hunt = deep = fallen = tick = drag = null; mouse = null; card = 0; cursor(''); heading(true); H.clear(); him.leave(); },
      /** for the films: the lens */
      rect: () => (m ? way.rect() : null),
      _st: () => ({ m, him, S, H, hunt, deep, fallen, NUC, V, eye, w, frac, get sel() { return sel; }, get bonded() { return bonded; }, get bk() { return bk; }, set: o => { Object.assign(eye, o); view(); } })
    };
  } });
})();
