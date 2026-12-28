'use strict';
/* v6 · space-galaxy.js: the Milky Way, from outside. A turning spiral, worked out
   once per layout as a field: per pixel an arm phase, and a frame only looks it
   up, shifted. Two things can be clicked (Leonardo, 2026-12-27): the black hole
   in the middle, and the star cluster, which is the way back to the solar
   system */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.place) return;
  const N = V6.space, A = N.art, { noise, ramp, TAU, RAD } = A;
  const { clamp, lerp, hash, rng, bay, col } = V6, P = V6.PAL, FL = P.flame, TP = P.topic, PL = P.plum, SL = P.slate, LN = P.ladder.night, LD = P.ladder.dusk, LY = P.ladder.day;
  const GN = N._gn = (function () { const a = new Float32Array(128 * 48); for (let y = 0; y < 48; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = noise(x / 4, y / 3, 32, 14) * 0.6 + noise(x / 1.6, y / 1.4, 80, 15) * 0.4; return a; })();
  const ARM = (function () { const a = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = Math.cos(i / 256 * TAU); a[i] = Math.pow((x + 1) / 2, 1.25); } return a; })();
  const SPEED = 0.075;                                     // radians a second

  N.place('galaxy', { up: 'solar', bed: 'amb.space', create(api) {
    let lo = null, gal = null;
    const S = {
      hole: api.spot('hole', { travel: true, on: () => api.go('hole') }),
      cluster: api.spot('cluster', { travel: true, side: 'bottom', on: () => api.go('solar') })
    };
    function layout(l) {
      const gr = l.tall ? 0.62 : 0.44, W = l.W;
      lo = Object.assign({}, l);
      lo.gal = { a: Math.round(Math.min(W * (l.tall ? 0.47 : 0.43), l.fh * 0.5 / gr * 0.94)), ratio: gr, roll: l.tall ? -0.5 : -0.22, x: l.mx, y: l.my + (l.tall ? 0 : 4) };
      const G = lo.gal, c = Math.cos(G.roll), s = Math.sin(G.roll), u = 0.63 * G.a, v = -0.42 * G.a * gr;     // out on an arm, a little over half way
      lo.clu = { x: Math.round(G.x + u * c - v * s), y: Math.round(G.y + u * s + v * c) };
      gal = null;
    }
    const RAMPS = [ramp(LD[1], LD[2], LD[3], LD[4], LD[5], LD[6], FL[5]), ramp(LD[0], LD[1], TP.music[0], TP.music[1], TP.music[2], TP.music[3], PL[7]), ramp(LN[2], LN[4], LN[6], LY[0], LY[1], LY[3], LY[5])];
    function build() {
      const G = lo.gal, a = G.a, cr = Math.cos(G.roll), sr = Math.sin(G.roll), px = [], q = [];
      for (let y = Math.max(0, G.y - a); y < Math.min(lo.H, G.y + a); y++) for (let x = Math.max(0, G.x - a); x < Math.min(lo.W, G.x + a); x++) {
        const dx = x - G.x, dy = y - G.y, u = (dx * cr + dy * sr) / a, v = (-dx * sr + dy * cr) / a / G.ratio, r = Math.sqrt(u * u + v * v);
        if (r > 1) continue;
        const th = Math.atan2(v, u), arm = (th * 2 - Math.log(r + 0.05) * 4.7) / TAU;
        const fall = Math.pow(1 - r, 0.55), core = Math.exp(-r * r * 60) * 6 + Math.exp(-r * 7) * 3.2;
        px.push(y * lo.W + x); q.push(((arm % 1) + 2) % 1, ((th / TAU) + 1) % 1, r, fall, core, r < 0.2 + bay(x, y) * 0.16 ? 0 : r < 0.5 + bay(x, y) * 0.3 ? 1 : 2, bay(x, y));
      }
      const R = rng(9), dots = [];
      for (let i = 0; i < 340; i++) {
        const r = 0.1 + Math.pow(R(), 0.8) * 0.85, arm = R() < 0.5 ? 0 : 1, th = (Math.log(r + 0.05) * 4.7 + (R() - 0.5) * 2.1) / 2 + arm * Math.PI;
        dots.push({ r, th, c: col(R() < 0.22 ? FL[3] : R() < 0.5 ? P.white : LY[3]) });
      }
      const cl = [], C = rng(31);
      for (let i = 0; i < 70; i++) { const r = Math.pow(C(), 1.6) * 11, a2 = C() * TAU; cl.push({ x: Math.round(Math.cos(a2) * r), y: Math.round(Math.sin(a2) * r * 0.9), c: col(r < 4 ? P.white : C() < 0.5 ? LY[3] : FL[4]), p: C() * 9 }); }
      gal = { px: Int32Array.from(px), q: Float32Array.from(q), dots, cl };
    }
    const ARM = (function () { const a = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = Math.cos(i / 256 * TAU); a[i] = Math.pow((x + 1) / 2, 1.25); } return a; })();
    const GN = (function () { const a = new Float32Array(128 * 48); for (let y = 0; y < 48; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = noise(x / 4, y / 3, 32, 14) * 0.6 + noise(x / 1.6, y / 1.4, 80, 15) * 0.4; return a; })();
    function frame(g, t) {
      A.sky(g.W, g.H, { haze: 0.44, key: 'g' }).draw(g, t);
      if (!gal) build();
      const G = lo.gal, turn = (1 - (t * SPEED / TAU) % 1) % 1, q = gal.q, n = gal.px.length, b = g.buf;
      for (let i = 0, j = 0; i < n; i++, j += 7) {
        const r = q[j + 2], arm = ARM[((q[j] - turn * 2 + 4) % 1 * 256) | 0], nz = GN[((r * 47) | 0) * 128 + (((q[j + 1] - turn + 1) % 1 * 128) | 0)];
        const v = q[j + 4] + q[j + 3] * (arm * 5.2 + 0.5) * (0.4 + nz * 1.15) - 0.6 + q[j + 6];
        if (v >= 1) b[gal.px[i]] = RAMPS[q[j + 5]][Math.min(6, (v | 0) - 1)];
      }
      const cr = Math.cos(G.roll), sr = Math.sin(G.roll), w = turn * TAU;
      for (const d of gal.dots) { const u = Math.cos(d.th + w) * d.r * G.a, v = Math.sin(d.th + w) * d.r * G.a * G.ratio; g.p(G.x + u * cr - v * sr, G.y + u * sr + v * cr, d.c); }
      /* the black hole, small: a dark disc in a bright ring */
      const hx = G.x, hy = G.y;
      if (S.hole.on) g.ell(hx, hy, 9, 8, P.cream);
      g.ell(hx, hy, 8, 7, '#070712'); g.ell(hx, hy, 6, 6, FL[3]); g.ell(hx, hy, 5, 5, FL[5]); g.ell(hx, hy, 4, 4, '#070712');
      g.hl(hx - 11, hy + 1, 23, FL[5]); g.hl(hx - 9, hy + 2, 19, FL[3]);
      S.hole.seat(hx, hy, 26, 22);
      /* the cluster, where the Sun is */
      const c = lo.clu;
      for (let y = -13; y <= 13; y++) for (let x = -14; x <= 14; x++) if (Math.hypot(x, y) / 13 < 0.95 - bay(c.x + x, c.y + y) * 0.7) g.p(c.x + x, c.y + y, LN[3]);
      if (S.cluster.on) for (let a = 0; a < 360; a += 4) g.p(Math.round(c.x + Math.cos(a * RAD) * 14), Math.round(c.y + Math.sin(a * RAD) * 14), P.cream);
      for (const d of gal.cl) g.p(c.x + d.x, c.y + d.y, V6.motion && Math.sin(t * 2 + d.p) > 0.93 ? P.cream : d.c);
      for (const [x, y] of [[0, 0], [-5, 3], [4, -4], [5, 5], [-3, -6]]) { g.p(c.x + x, c.y + y, P.white); g.p(c.x + x + 1, c.y + y, LY[3]); g.p(c.x + x - 1, c.y + y, LY[3]); g.p(c.x + x, c.y + y + 1, LY[3]); g.p(c.x + x, c.y + y - 1, LY[3]); }
      S.cluster.seat(c.x, c.y, 28, 28);
    }
    const R = (x, y, w, h) => ({ x: Math.round(x - w / 2), y: Math.round(y - (h || w) / 2), w, h: h || w });
    return { layout, frame, rect: to => (!lo ? null : to === 'hole' || to === 'tesseract' ? R(lo.gal.x, lo.gal.y, 10, 8) : R(lo.clu.x, lo.clu.y, 10)) };
  } });
})();
