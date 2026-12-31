'use strict';
/* v6 · space-voyager.js: Voyager 1 and 2, out past Neptune (space-solar.js
   holds the contract, V6.space.voyagers). Two specks with a glint now and then;
   finding them is the reward.

     voyager1   a signal: rings of radio from the Earth to the probe, and a
                blink back
     voyager2   its golden record: the probe comes up close in front of the
                dimmed solar system, the cover comes off its side, turns to face
                us, and the record slides out of it and plays. It goes back by
                itself after RUN seconds, or on a click, or Esc.

   Up close the probe is a small model in the round (the dish of the real one,
   3.7 m across, is the unit), put together in the creatures' depth buffer
   (V6.space.cel), so it can come nearer and turn without being redrawn. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.voyagers || !V6.space.cel) return;
  const N = V6.space, cel = N.cel, { clamp, lerp, hash, bay, col, ease } = V6, P = V6.PAL, TAU = Math.PI * 2;
  const SK = P.skin.map(col), SL = P.slate.map(col), PL = P.plum.map(col), FL = P.flame.map(col), WD = P.wood.map(col), LN = P.ladder.night.map(col), RK = P.topic.rink.map(col);
  const INK = col(P.deep), WHITE = col(P.white), CREAM = col(P.cream);
  const RUN = 7.2, IN = 0.95, BACK = 0.5, STILL = 4.6;                    // s up close; coming near; going back; the moment shown with motion off
  const HALF = 30;                                                        // the record's radius, px

  /* ---------------------------------------------------- far away, by hand */
  const FAR = { w: SL[9], W: WHITE, s: SL[7], d: SL[5], k: SL[2], b: SL[4], g: SK[1], a: PL[4], A: PL[5], r: PL[3], R: SL[5] };
  const ONE = ['A..................', '.a.................', '..A................', '...a....www........', '....A..wWWWs.......', '.....abWWsWWs......', '......bWskdWs......', '.....rbWWdgWs......', '....r.dsWWWWs......', '...R...dsWWs.......', '..RR....dss........', '..R................'];
  const TWO = ['..w................', '.wWs...............', '.wWWs..............', 'wWWWWsb............', 'wWsWWsbb...........', 'gkdsWsbbaA.........', 'wWsWsdbb..aA.......', 'wWWWsdr.....aA.....', '.wWs..r.......aA...', '.ws..RR.........a..', '......R............'];
  const small = (rows, ax, ay) => [P.deep, P.cream].map(c => V6.sprite(rows, FAR, { outline: c, ax, ay }));
  const PROBE = { voyager1: small(ONE, 9, 6), voyager2: small(TWO, 4, 5) };

  /* ------------------------------------------------------- the two faces
     the cover's etching, after the real one: how to play the record (above,
     left), the picture signal and the first picture (right), where the Sun is
     among 14 pulsars (below), and a hydrogen atom, the unit of time */
  const COVER = V6.make(HALF * 2 + 1, HALF * 2 + 1, g => {
    const c = HALF, E = WD[2], ring = (x, y, r, n) => { for (let i = 0; i < (n || r * 8); i++) { const a = i / (n || r * 8) * TAU; g.p(Math.round(c + x + Math.cos(a) * r), Math.round(c + y + Math.sin(a) * r), E); } };
    const ln = (x0, y0, x1, y1) => g.line(c + x0, c + y0, c + x1, c + y1, E);
    ring(-11, -12, 8); ring(-11, -12, 2); ring(-11, -12, 5, 11); ln(-2, -18, -5, -15); ln(-2, -18, -1, -20);
    ln(-20, 0, -3, 0); ln(-16, 2, -7, 2);
    for (const [x, h] of [[4, 4], [7, 2], [10, 5], [13, 3]]) { ln(x, -20, x, -20 + h); ln(x, -20, x + 2, -20); ln(x + 2, -20, x + 2, -20 + h); }
    g.box(c + 4, c - 12, 15, 9, E); for (let i = 6; i < 18; i += 2) ln(i, -11 + (i & 3), i, -5); g.box(c + 7, c - 1, 13, 9, E); ring(13, 3, 3);
    const R = V6.rng(1977); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + (R() - 0.5) * 0.2, l = 5 + R() * 8; ln(-9, 13, Math.round(-9 + Math.cos(a) * l), Math.round(13 + Math.sin(a) * l * 0.85)); }
    ln(-9, 13, 12, 13);
    ring(6, 21, 2, 12); ring(13, 21, 2, 12); ln(8, 21, 11, 21); g.p(c + 9, c + 19, E);
  });
  const N2 = HALF * 2 + 1, ANG = new Float32Array(N2 * N2), RAD = new Float32Array(N2 * N2);
  for (let y = 0; y < N2; y++) for (let x = 0; x < N2; x++) { ANG[y * N2 + x] = Math.atan2(y - HALF, x - HALF); RAD[y * N2 + x] = Math.hypot(x - HALF, y - HALF); }
  const wrap = a => Math.abs(((a % TAU) + TAU * 1.5) % TAU - Math.PI);     // how far an angle is from half a turn, 0..PI

  /** a disc of radius r: face 'cover' or 'record', turned (thin, -1..1), with the light at angle a */
  function disc(g, cx, cy, r, face, thin, a, spin) {
    cx = Math.round(cx); cy = Math.round(cy);
    const w = Math.max(0.06, Math.abs(thin)), rx = Math.max(1, Math.round(r * w)), ry = Math.max(1, Math.round(r));
    for (let y = -ry - 1; y <= ry + 1; y++) for (let x = -rx - 1; x <= rx + 1; x++) {
      const e = (x * x) / ((rx + 0.4) * (rx + 0.4)) + (y * y) / ((ry + 0.4) * (ry + 0.4));
      if (e > 1) { if ((x * x) / ((rx + 1.4) * (rx + 1.4)) + (y * y) / ((ry + 1.4) * (ry + 1.4)) <= 1) g.p(cx + x, cy + y, INK); continue; }
      const u = Math.round(clamp(x / rx * HALF, -HALF, HALF)) + HALF, v = Math.round(clamp(y / ry * HALF, -HALF, HALF)) + HALF, k = v * N2 + u, q = RAD[k], b = bay(cx + x, cy + y);
      let c;
      if (face === 'cover' && thin > 0) {
        const s = Math.abs((u + v * 0.6 - a * 40) % 96 - 48) / 48;                          // a sheen crosses it
        c = q > HALF - 1.6 ? (ANG[k] < -0.4 && ANG[k] > -2.8 ? SK[3] : SK[0]) : COVER.buf[k] && r > 14 ? COVER.buf[k] : s < 0.16 ? (b < 0.6 ? SK[3] : SK[2]) : s < 0.42 ? SK[2] : (v + u * 0.5) / N2 - 0.55 > b * 0.9 ? SK[1] : SK[2];
      } else if (q > HALF - 1.2) c = SK[0];
      else if (q < 8.6) {                                                                    // the label, turning
        const m = ANG[k] - spin;
        c = q < 1.6 ? INK : q > 7.6 ? WD[2] : q > 3.4 && q < 6.4 && wrap(m) < 0.9 ? WD[3] : q > 4 && q < 5.4 && wrap(m + 3) < 0.6 ? WD[3] : SK[3];
      } else {
        const l = Math.min(wrap(ANG[k] - a), wrap(ANG[k] - a + Math.PI)), groove = Math.round(q) % 3 === 0, gap = Math.round(q) === 17 || Math.round(q) === 23;
        const n = 2.7 - l * 2.1 + b * 0.9 - (groove ? 0.9 : 0) - (gap ? 1.2 : 0);
        c = n > 2.2 ? SK[3] : n > 1.2 ? SK[2] : n > 0.1 ? SK[1] : SK[0];
      }
      g.p(cx + x, cy + y, c);
    }
  }

  /* what comes off the record: notes, and a few of its pictures */
  const NP = { n: P.cream, m: P.flame[4], p: P.flame[3] };
  const NOTES = [['.nnnn', '.n..n', '.m..m', 'pm.pm', 'pp.pp'], ['.n..', '.nn.', '.m.n', '.m..', 'pm..', 'pp..'], ['..n', '..n', '..m', '.pm', 'ppm', 'pp.']].map(r => V6.sprite(r, NP, { outline: P.deep, ax: 2, ay: 3 }));
  const FP = { o: P.white, k: P.slate[2], b: P.topic.rink[1], c: P.topic.rink[3], w: P.white, g: P.topic.build[1], G: P.topic.build[2], s: P.skin[1], d: P.plum[2], r: P.groton[3], v: P.topic.music[2], n: P.ladder.night[2] };
  const FRAMES = [
    ['oooooooooooo', 'occcccccccco', 'occcwwcccrco', 'occwwwwcccco', 'occcccwwccco', 'ogggcccGGggo', 'oGGgggGGGGgo', 'oooooooooooo'],
    ['oooooooooooo', 'onnnnnnnnnno', 'onvnnrnnvnno', 'onnvnrnvnnro', 'onnnvnvnnrno', 'onnvnrnvnrno', 'onvnnrnnvnno', 'oooooooooooo'],
    ['oooooooooooo', 'obbbbbssbbbo', 'obsbbbssbbbo', 'obsbrrrrrsbo', 'obbrbrrrbbso', 'obbbbrrrbbbo', 'obbbbkbkbbbo', 'oooooooooooo']
  ].map(r => V6.sprite(r, FP, { outline: P.deep, ax: 6, ay: 4 }));

  /* ------------------------------------------------------ close up, a model */
  const LIGHT = (() => { const v = [-0.55, 0.62, 0.56], l = Math.hypot(...v); return v.map(x => x / l); })();
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const DISH = [SL[4], SL[5], SL[6], SL[7], SL[8], SL[9], WHITE], METAL = [SL[1], SL[2], SL[3], SL[5], SL[7], SL[9]], FOIL = [WD[1], SK[0], SK[0], SK[1], SK[2], SK[3]], BLACK = [PL[0], PL[0], PL[1], PL[2], PL[3], PL[4]];
  const V0 = [0, 0, 0], V1 = [0, 0, 0], V2 = [0, 0, 0], into = (v, x, y, z) => { v[0] = x; v[1] = y; v[2] = z; return v; };      // scratch, for the loops that run once a pixel
  const REC = { x: 0, y: 0 };                                              // where its record sits, on the picture
  /** the probe with its dish (radius R px) at (cx, cy), yaw turned */
  function probe(g, cx, cy, R, yaw, bare) {
    const cw = Math.cos(yaw), sw = Math.sin(yaw), turn = v => [v[0] * cw + v[2] * sw, v[1], -v[0] * sw + v[2] * cw];
    const A = unit(turn([-0.4, 0.8, 0.46])), U = unit(turn([0.9, 0.42, 0.08])), B = unit(cross(A, U)), S = unit(cross(B, A));    // the dish's axis; its booms' side; the third way
    const at = (s, b, a) => [s * S[0] + b * B[0] + a * A[0], s * S[1] + b * B[1] + a * A[1], s * S[2] + b * B[2] + a * A[2]];
    const here = (s, b, a) => into(V0, s * S[0] + b * B[0] + a * A[0], s * S[1] + b * B[1] + a * A[1], s * S[2] + b * B[2] + a * A[2]);
    const put = (q, c) => cel.put(cx + q[0] * R, cy - q[1] * R, q[2] * R, c);
    const lit = (n, C, k) => C[clamp(Math.floor((n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) * (k || 3.4) + 1.9), 0, C.length - 1)];
    const st = 0.62 / R;
    cel.open(g);
    /* the dish: a bowl, white inside, ribbed behind */
    for (let r = 0; r <= 1.0001; r += st) for (let t = 0; t < TAU; t += st / Math.max(r, st)) {
      const c = Math.cos(t), s = Math.sin(t), q = here(r * c, r * s, 0.3 * r * r), nx = A[0] - 0.6 * r * (S[0] * c + B[0] * s), ny = A[1] - 0.6 * r * (S[1] * c + B[1] * s), nz = A[2] - 0.6 * r * (S[2] * c + B[2] * s);
      if (nz > 0) {
        const k = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / Math.hypot(nx, ny, nz) * 7 - 0.9 + bay(Math.round(cx + q[0] * R), Math.round(cy - q[1] * R)) * 0.9;
        put(q, r > 0.955 ? WHITE : Math.abs(r - 0.56) < st ? SL[7] : DISH[clamp(Math.floor(k), 1, 6)]);
      } else put(q, (t * 12 / TAU) % 1 < 0.14 || r > 0.94 ? SL[5] : SL[3]);
    }
    const rod = (p, q, c, w) => cel.limb(cx + p[0] * R, cy - p[1] * R, p[2] * R + 2.6, cx + q[0] * R, cy - q[1] * R, q[2] * R + 2.6, w || 0.5, w || 0.5, c);
    /** a drum along d from p, radius w */
    const drum = (p, d, len, w, C, band) => {
      const e = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), f = cross(d, e);
      for (let l = 0; l <= len; l += st) for (let t = 0; t < TAU; t += st / w) {
        const u = Math.cos(t), v = Math.sin(t), n = into(V1, e[0] * u + f[0] * v, e[1] * u + f[1] * v, e[2] * u + f[2] * v);
        if (n[2] < -0.1) continue;
        put(into(V0, p[0] + d[0] * l + n[0] * w, p[1] + d[1] * l + n[1] * w, p[2] + d[2] * l + n[2] * w), band && (l / band) % 1 < 0.35 ? C[1] : lit(n, C));
      }
      const end = d[2] > 0 ? len : 0, cap = lit(d[2] > 0 ? d : [-d[0], -d[1], -d[2]], C);
      for (let r = 0; r <= w; r += st) for (let t = 0; t < TAU; t += st / Math.max(r, st)) { const u = Math.cos(t) * r, v = Math.sin(t) * r; put(into(V0, p[0] + d[0] * end + e[0] * u + f[0] * v, p[1] + d[1] * end + e[1] * u + f[1] * v, p[2] + d[2] * end + e[2] * u + f[2] * v + 0.01), cap); }
    };
    /** a box: middle, half sizes along s, b, a */
    const box = (s0, b0, a0, hs, hb, ha, C, tx) => {
      for (const [ax, sg] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
        const n = [[S, B, A][ax][0] * sg, [S, B, A][ax][1] * sg, [S, B, A][ax][2] * sg];
        if (n[2] <= 0) continue;
        const h = [hs, hb, ha], i = (ax + 1) % 3, j = (ax + 2) % 3;
        for (let u = -h[i]; u <= h[i]; u += st) for (let v = -h[j]; v <= h[j]; v += st) { const d = V2; d[ax] = h[ax] * sg; d[i] = u; d[j] = v; put(here(s0 + d[0], b0 + d[1], a0 + d[2]), tx && tx(u / h[i], v / h[j]) || lit(n, C)); }
      }
    };
    /* the feed: a horn in the middle, the little mirror on three struts */
    const top = at(0, 0, 0.74);
    drum(at(0, 0, 0.02), A, 0.3, 0.1, FOIL); drum(top, A, 0.07, 0.15, DISH);
    /* the bus, ten sided, in black blankets and foil, and the record on the side we see */
    const h0 = -0.62, h1 = -0.16;
    let best = -2, bt = 0;
    for (let i = 0; i < 10; i++) { const t = (i + 0.5) / 10 * TAU, z = S[2] * Math.cos(t) + B[2] * Math.sin(t); if (z > best) { best = z; bt = t; } }
    for (let i = 0; i < 10; i++) {
      const t = (i + 0.5) / 10 * TAU, n = [S[0] * Math.cos(t) + B[0] * Math.sin(t), S[1] * Math.cos(t) + B[1] * Math.sin(t), S[2] * Math.cos(t) + B[2] * Math.sin(t)];
      if (n[2] <= 0) continue;
      const hw = 0.56 * Math.tan(Math.PI / 10), C = i % 3 === 0 ? FOIL : i % 3 === 1 ? BLACK : METAL;
      for (let u = -hw; u <= hw; u += st) for (let a = h0; a <= h1; a += st) {
        const s = 0.56 * Math.cos(t) - u * Math.sin(t), b = 0.56 * Math.sin(t) + u * Math.cos(t), f = (a - h0) / (h1 - h0);
        put(here(s, b, a), u < -hw + st * 1.4 ? PL[0] : f > 0.86 || f < 0.12 ? lit(n, FOIL) : C === METAL ? (f * 6 % 1 < 0.4 ? SL[3] : lit(n, METAL)) : C === FOIL && hash(Math.floor(u * 22), Math.floor(a * 22), 4) > 0.7 ? SK[3] : lit(n, C));
      }
    }
    drum(at(0, 0, h1), A, 0.2, 0.3, METAL);
    const m = at(0.6 * Math.cos(bt), 0.6 * Math.sin(bt), (h0 + h1) / 2);
    REC.x = cx + m[0] * R; REC.y = cy - m[1] * R;
    const n = [S[0] * Math.cos(bt) + B[0] * Math.sin(bt), S[1] * Math.cos(bt) + B[1] * Math.sin(bt), S[2] * Math.cos(bt) + B[2] * Math.sin(bt)], e = unit(cross(n, A)), rr = 0.2;
    for (let r = 0; r <= rr; r += st) for (let t = 0; t < TAU; t += st / Math.max(r, st)) {
      const u = Math.cos(t) * r, v = Math.sin(t) * r;
      put(into(V0, m[0] + e[0] * u + A[0] * v, m[1] + e[1] * u + A[1] * v, m[2] + e[2] * u + A[2] * v + 0.12), bare ? (r > rr - st * 1.5 ? SL[5] : PL[1]) : r > rr - st * 1.5 ? SK[1] : r < st * 1.4 ? SK[0] : t > 1 && t < 2.6 ? SK[3] : SK[2]);
    }
    /* three generators on their arm; the other arm with the cameras at its end */
    rod(at(-0.5, 0, -0.42), at(-1.05, 0.05, -0.62), SL[6], 0.9);
    const gd = unit(at(-1, 0.06, -0.3)); let gp = at(-1.02, 0.05, -0.6);
    for (let i = 0; i < 3; i++) { drum(gp, gd, 0.3, 0.14, METAL, 0.15); rod(gp, [gp[0] + gd[0] * 0.42, gp[1] + gd[1] * 0.42, gp[2] + gd[2] * 0.42], SL[5], 0.9); gp = [gp[0] + gd[0] * 0.42, gp[1] + gd[1] * 0.42, gp[2] + gd[2] * 0.42]; }
    const truss = (p, q, w, c0, c1) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), k = Math.round(L / (w * 1.7)); for (const o of [-1, 1]) rod([p[0] + A[0] * w * o / 2, p[1] + A[1] * w * o / 2, p[2]], [q[0] + A[0] * w * o / 2, q[1] + A[1] * w * o / 2, q[2]], c0); for (let i = 0; i < k; i++) { const o = i & 1 ? 1 : -1, u = i / k, v = (i + 1) / k; rod([lerp(p[0], q[0], u) + A[0] * w * o / 2, lerp(p[1], q[1], u) + A[1] * w * o / 2, lerp(p[2], q[2], u)], [lerp(p[0], q[0], v) - A[0] * w * o / 2, lerp(p[1], q[1], v) - A[1] * w * o / 2, lerp(p[2], q[2], v)], c1); } };
    truss(at(0.5, 0, -0.4), at(1.5, 0.1, -0.5), 0.13, SL[6], SL[4]);
    box(0.95, 0.1, -0.44, 0.1, 0.12, 0.12, FOIL); box(1.56, 0.1, -0.56, 0.13, 0.16, 0.17, BLACK);
    drum(at(1.5, 0.28, -0.44), unit(at(-0.2, 1, 0.1)), 0.24, 0.085, DISH); drum(at(1.62, 0.28, -0.66), unit(at(-0.2, 1, 0.1)), 0.18, 0.065, METAL);
    /* the long thin boom of the magnetometer, and two whip antennas */
    truss(at(0.24, 0.3, -0.62), at(1.85, 0.6, -2.35), 0.09, SK[1], WD[3]);
    box(1.05, 0.45, -1.5, 0.05, 0.05, 0.07, METAL); box(1.87, 0.6, -2.38, 0.06, 0.06, 0.08, METAL);
    rod(at(-0.2, 0.3, -0.62), at(-1.15, 0.5, -1.7), SL[5]); rod(at(-0.2, 0.3, -0.62), at(0.1, 0.5, -2.05), SL[5]);
    cel.close(g, null, { step: 2.4, line: INK });
    for (let i = 0; i < 3 && R > 10; i++) { const t = i / 3 * TAU + 0.6, q = at(0.62 * Math.cos(t), 0.62 * Math.sin(t), 0.12); g.line(cx + q[0] * R, cy - q[1] * R, cx + top[0] * R, cy - top[1] * R + 1, SL[4]); }
  }

  N.voyagers(function make(api) {
    const words = api.words, S1 = api.spot('voyager1', { side: 'bottom', on: signal }), S2 = api.spot('voyager2', { side: 'top', on: record });
    const pos = { voyager1: { x: 0, y: 0 }, voyager2: { x: 0, y: 0 } };
    let lo = null, So = null, sig = -1, clock = 0, c = -1, back = -1, still = false, view = null;
    /* while the close-up is open a click anywhere closes it */
    const veil = document.createElement('div');
    veil.setAttribute('aria-hidden', 'true'); veil.hidden = true;
    veil.style.cssText = 'position:absolute;inset:0;cursor:pointer';
    veil.addEventListener('click', close);
    api.layer.appendChild(veil);

    /* ------------------------------------------------------ where they are
       the place with the most room round it: outside Neptune's orbit, inside
       the frame, clear of the caption, the keys and the Milky Way */
    function layout(l, S) {
      lo = l; So = S;
      const T = V6.stage.T / V6.stage.px || 0.5, cw = Math.min(l.W / 2, 130 * T), cap = l.top + (l.tall ? 92 : 58) * T + 8, box = (x, y, x0, y0, x1, y1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));
      const room = (x, y) => {
        const dx = x - S.x, dy = y - S.y, u = dx * S.cr + dy * S.sr, v = -dx * S.sr + dy * S.cr, q = Math.hypot(u, v / S.ratio), k = Math.hypot(dx, dy);
        const orbit = k * (1 - S.A / q);                                                    // px past the orbit, along the line to the Sun
        const gal = l.tall ? box(x, y, 0, l.bot - 44, 70, l.H) : box(x, y, 0, l.bot - 40, l.W * 0.24, l.H);
        return Math.min(orbit - 13, x - 13, l.W - 13 - x, y - l.top - 8, l.bot - 9 - y, box(x, y, l.mx - cw, 0, l.mx + cw, cap) - 8, gal - 8);
      };
      for (const k in pos) {
        const one = k === 'voyager1'; let best = -1e9;
        for (let y = l.top; y < l.bot; y += 2) for (let x = one ? 0 : l.mx; x < (one ? l.mx : l.W); x += 2) {
          if (one === y > l.my) continue;
          const q = Math.min(room(x, y), 14) - Math.abs(y - l.my) * 0.004;
          if (q > best) { best = q; pos[k].x = x; pos[k].y = y; }
        }
      }
      if (view) frameUp();
    }
    const at = k => { const q = pos[k], one = k === 'voyager1' ? 0 : 2; return { x: Math.round(q.x + Math.sin(clock * 0.21 + one) * 2), y: Math.round(q.y + Math.sin(clock * 0.16 + one * 2) * 2) }; };

    /* ------------------------------------------------------------ the signal */
    function signal() { sig = 0; card('hidden'); api.play('voyager.ping'); api.caption(words.spots.voyager1.title, words.signal); }
    function quiet() { sig = -1; card(''); }
    /** its card steps aside while the rings run: on a phone it lies right across them */
    function card(v) { if (S1.el._plate) S1.el._plate.style.visibility = v; }
    /** where the Earth is just now, from the place itself; else the Sun */
    function earth() { const s = V6.instance && V6.instance('space'), r = s && s.zoomRect && s.zoomRect('earth'); return r ? { x: r.x + r.w / 2, y: r.y + r.h / 2 } : { x: So.x, y: So.y }; }
    function radio(g, q, dt) {
      const E = earth(), D = Math.hypot(q.x - E.x, q.y - E.y), dir = Math.atan2(q.y - E.y, q.x - E.x), WAY = 1.7, stop = !V6.motion;
      sig += dt;
      if (sig > (stop ? 6.5 : 3.4)) { quiet(); return; }
      for (let n = 0; n < (stop ? 9 : 5); n++) {
        const r = stop ? D * (n + 0.6) / 9 : D * sig / WAY - n * 10;
        if (r < 3 || r > D - 7) continue;
        const w = Math.max(0.3, Math.PI * (1 - r / 34)), m = Math.ceil(r * w * 1.3), C = r < D * 0.45 ? RK[3] : r < D * 0.75 || n === 0 ? RK[2] : RK[1];
        for (let i = -m; i <= m; i++) { const a = i / m, x = Math.round(E.x + Math.cos(dir + a * w) * r), y = Math.round(E.y + Math.sin(dir + a * w) * r); if (w > 3 || bay(x, y) < 1.35 - Math.abs(a) * 1.3) g.p(x, y, C); }
      }
      /* it hears: a blink, and a small ring back */
      const u = stop ? 0.25 : (sig - WAY) / 1.4;
      if (u > 0 && u < 1) {
        if (stop || (u * 6) % 1.4 < 0.8) star(g, q.x, q.y, stop ? 6 : Math.round(7 - u * 4));
        if (!stop) for (let n = 0; n < 2; n++) { const r = u * 26 - n * 6; if (r > 6) for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, x = Math.round(q.x + Math.cos(a) * r), y = Math.round(q.y + Math.sin(a) * r); if (bay(x, y) < 1.1 - u) g.p(x, y, FL[4]); } }
      }
    }
    function star(g, x, y, r) { for (let i = 1; i <= r; i++) { const C = i < r * 0.6 ? WHITE : SL[6]; g.p(x - i, y, C); g.p(x + i, y, C); g.p(x, y - i, C); g.p(x, y + i, C); } g.r(x - 1, y - 1, 3, 3, WHITE); }

    /* ------------------------------------------------------------- the record */
    function record() {
      if (c >= 0 && back < 0) { close(); return; }
      c = 0; back = -1; still = !V6.motion; quiet();
      veil.hidden = false; others(true);
      S2.el.dispatchEvent(new Event('pointerleave'));
      S2.el.style.opacity = 0;                                             // its card and its focus ring wait too
      api.play('voyager.record'); api.caption(words.recordTitle, words.record);
      if (V6.secrets) V6.secrets.find('record');                           // a copy of it on the shelf in the cabin
      frameUp();
    }
    /** back out to where it was (at once with motion off) */
    function close() {
      if (c < 0 || back >= 0) return;
      if (V6.sound && V6.sound.hush) V6.sound.hush('voyager.record', 0.4);
      veil.hidden = true; api.caption(null);
      if (V6.motion) back = 0; else shut();
    }
    function shut() { c = back = -1; veil.hidden = true; S2.el.style.opacity = ''; others(false); }
    /** the planets are behind the dark: the Tab key passes them by */
    function others(v) { for (const e of api.layer.querySelectorAll('.hot')) if (e !== S2.el) e.inert = v; }
    /** where things stand up close: under the caption, side by side, or one over the other on a phone */
    function frameUp() {
      const cap = api.layer.parentNode && api.layer.parentNode.querySelector('.trip-cap'), y0 = Math.max(lo.top + 40, cap ? Math.ceil(cap.getBoundingClientRect().bottom / V6.stage.px) : 0), h = lo.bot - y0;
      if (lo.tall) { const R = Math.min(26, lo.W / 7.2), r = Math.min(HALF, h * 0.15); view = { R, x: lo.mx - 4, y: y0 + h * 0.27, r, cx: lo.mx - r * 0.55, cy: y0 + h * 0.74 }; }
      else { const R = clamp(Math.min(lo.W * 0.078, h * 0.2), 12, 32), r = Math.min(HALF, h * 0.27); view = { R, x: lo.W * 0.31, y: y0 + h * 0.36, r, cx: lo.W * 0.64, cy: y0 + h * 0.55 }; }
    }
    /** the picture behind goes dark, from the probe outward */
    const DIM = [LN[0], LN[0], LN[1], LN[2], LN[3], LN[4], LN[5], LN[6]];
    function dim(g, x, y, k) {
      const R = k * Math.hypot(Math.max(x, g.W - x), Math.max(y, g.H - y)) * 1.12, b = g.buf, W = g.W;
      for (let j = 0; j < g.H; j++) for (let i = 0; i < W; i++) {
        if (k < 1) { const d = Math.hypot(i - x, j - y); if (d > R || (R - d) / 30 < bay(i, j)) continue; }
        const v = b[j * W + i], l = ((v & 255) * 3 + ((v >>> 8) & 255) * 5 + ((v >>> 16) & 255) * 2) / 10;
        b[j * W + i] = DIM[Math.min(7, Math.floor(l / 40 + bay(i, j)))];
      }
    }
    function closeUp(g, t, dt, q) {
      if (!V6.motion) { still = true; c = STILL; if (back >= 0) { shut(); return; } } else if (still) still = false;
      if (back >= 0) { back += dt; if (back >= BACK) { shut(); return; } } else { c += dt; if (c > RUN) close(); }
      const E = ease.inOutCubic, near = still ? 1 : back >= 0 ? 1 - ease.inOutQuad(back / BACK) : E(clamp(c / IN, 0, 1));
      const span = (a, b) => (back >= 0 ? near : 1) * E(clamp((c - a) / (b - a), 0, 1));
      dim(g, q.x, q.y, near);
      const v = view, sway = still ? 0 : Math.sin(c * 0.9) * 2 * near, px = lerp(q.x, v.x, near), py = lerp(q.y, v.y, near) - Math.sin(near * Math.PI) * 14 + sway, R = lerp(4, v.R, near);
      const off = span(1.15, 2.2);
      probe(g, px, py, R, (1 - near) * 1.5 + (still ? 0 : Math.sin(c * 0.55) * 0.12), off > 0.01);
      if (off <= 0) return;
      /* the cover comes off, turning; then the record slides out from behind it */
      const cx = lerp(REC.x, v.cx, off), cy = lerp(REC.y, v.cy, off) + Math.sin(off * Math.PI) * 10 + (still ? 0 : Math.sin(c * 1.1 + 1) * 1.5 * off), r = lerp(0.2 * R, v.r, off), slid = span(2.35, 3.05), a = c * 1.9;
      if (slid > 0) disc(g, cx + slid * v.r * 1.12, cy, r - 1, 'record', 1, a, c * 3.6);
      disc(g, cx, cy, r, 'cover', Math.cos((1 - off) * Math.PI * 2), c * 0.55, 0);
      if (slid > 0.6) floats(g, cx + slid * v.r * 1.5, cy, v.r);
    }
    /** notes and pictures drifting off it */
    function floats(g, x, y, r) {
      const lift = Math.min(1.5, (y - lo.top - 52) / r) * r;
      for (let n = 0; n < 11; n++) {
        const pic = n % 4 === 1, u = still ? 0.2 + (n * 0.37) % 0.62 : (c - 2.9 - n * 0.33) / (pic ? 2.6 : 2);
        if (u <= 0 || u >= 1 || (u > 0.85 && Math.floor(u * 60) & 1)) continue;
        const s = pic ? FRAMES[(n >> 2) % 3] : NOTES[n % 3], side = hash(n, 1, 77) - 0.42;
        g.spr(s, clamp(Math.round(x + side * r * 1.9 * Math.sqrt(u) + r * 0.3 + Math.sin(u * 8 + n) * 3), 9, lo.W - 9), Math.round(y - r * 0.35 - u * lift));
      }
    }

    /* ------------------------------------------------------------- every frame */
    function frame(g, t, dt, S) {
      So = S; if (V6.motion) clock += dt;
      const q1 = at('voyager1'), q2 = at('voyager2');
      tiny(g, 'voyager1', q1, S1.on); if (c < 0) tiny(g, 'voyager2', q2, S2.on);
      if (sig >= 0) radio(g, q1, dt);
      S1.seat(q1.x, q1.y, 24, 18); S2.seat(q2.x + 3, q2.y, 26, 18);
      if (c >= 0) closeUp(g, t, dt, q2);
    }
    function tiny(g, k, q, lit) {
      if (lit) {                                                                            // the way it came: out from the Sun
        const dx = So.x - q.x, dy = So.y - q.y, d = Math.hypot(dx, dy);
        for (let i = 13; i < d - So.sun * 1.9; i += 4) g.p(Math.round(q.x + dx / d * i), Math.round(q.y + dy / d * i), i < d * 0.6 ? LN[6] : RK[0]);
      }
      g.spr(PROBE[k][lit ? 1 : 0], q.x, q.y);
      const u = ((clock + (k === 'voyager1' ? 1.5 : 5)) % 7.5) / 0.7;
      if (u < 1 && V6.motion) { const r = Math.round(Math.sin(u * Math.PI) * 4), x = q.x + (k === 'voyager1' ? 0 : -2), y = q.y - 3; for (let i = 1; i <= r; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.p(x + a * i, y + b * i, i < 3 ? WHITE : SL[6]); g.p(x, y, CREAM); }
    }
    return {
      layout, frame,
      enter() { quiet(); shut(); },
      leave() { quiet(); shut(); },
      esc() { if (c < 0 || back >= 0) return false; close(); return true; }
    };
  });
})();
