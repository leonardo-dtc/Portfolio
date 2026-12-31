'use strict';
/* v6 · space-galaxy.js: the Milky Way, from outside. A turning spiral, worked out
   once per layout as a field: per pixel an arm phase, and a frame only looks it
   up, shifted. Two things can be clicked (Leonardo, 2026-12-27): the black hole
   in the middle, and the star cluster, which is the way back to the solar
   system.

   The cluster stands where the Sun is (Leonardo, 2026-12-30: "where our star
   cluster actually is rather than off to the side"): about 26,000 light-years
   from the middle of a disk 100,000 across, so 0.52 of the way out, and not on
   one of the big arms but on the Orion Spur, a short one between two of them.
   It is part of the disk and goes round with it: once round in about 84 s, and
   nearly still while a pointer is near it or something is lit. Without motion
   it stands where the picture opens, to the right of the middle. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.place) return;
  const N = V6.space, A = N.art, { noise, ramp, TAU, RAD } = A;
  const { clamp, lerp, hash, rng, bay, col } = V6, P = V6.PAL, FL = P.flame, TP = P.topic, PL = P.plum, SL = P.slate, LN = P.ladder.night, LD = P.ladder.dusk, LY = P.ladder.day;
  const GN = N._gn = (function () { const a = new Float32Array(128 * 48); for (let y = 0; y < 48; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = noise(x / 4, y / 3, 32, 14) * 0.6 + noise(x / 1.6, y / 1.4, 80, 15) * 0.4; return a; })();
  const ARM = (function () { const a = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = Math.cos(i / 256 * TAU); a[i] = Math.pow((x + 1) / 2, 1.25); } return a; })();
  const SPEED = 0.075;                                     // radians a second
  const WIND = 2.35, wound = r => Math.log(r + 0.05) * WIND;                                  // how an arm winds: its angle at r (1 the rim)
  /* the spur: from r0 to r1, wound as the arms are and half way between them, the Sun on it */
  const SUN = 0.52, SPUR = { r0: 0.4, r1: 0.66, off: r => lerp(1.3, 1.5, (r - 0.4) / 0.26) }, along = r => wound(r) + SPUR.off(r), NR = 128, NA = 256;
  const spurs = (function () {                                                                // how much of it is at r, angle
    const a = new Float32Array(NR * NA);
    for (let i = 0; i < NR; i++) {
      const r = (i + 0.5) / NR; if (r < SPUR.r0 - 0.08 || r > SPUR.r1 + 0.08) continue;
      const m = along(r), end = clamp(Math.min(r - SPUR.r0 + 0.08, SPUR.r1 + 0.08 - r) / 0.14, 0, 1);
      for (let j = 0; j < NA; j++) { const d = Math.abs((((j + 0.5) / NA * TAU - m) % TAU + TAU * 1.5) % TAU - Math.PI) * r * 0.4; a[i * NA + j] = end * (0.62 * Math.exp(-d * d / 0.0018) + 0.16 * Math.exp(-d * d / 0.014)); }      // 0.4: across it, not along the circle; and a thin haze round it
    }
    return a;
  })();

  N.place('galaxy', { up: 'solar', bed: 'amb.space', create(api) {
    let lo = null, gal = null, gone = 0, slow = 1, ptr = null;                                 // gone: how far the disk has turned
    const S = {
      hole: api.spot('hole', { travel: true, on: () => api.go('hole') }),
      cluster: api.spot('cluster', { travel: true, side: 'bottom', className: 'hot--wide', on: () => api.go('solar') })
    };
    function layout(l) {
      const gr = l.tall ? 0.62 : 0.44, W = l.W;
      lo = Object.assign({}, l);
      lo.gal = { a: Math.round(Math.min(W * (l.tall ? 0.47 : 0.43), l.fh * 0.5 / gr * 0.94)), ratio: gr, roll: l.tall ? -0.5 : -0.22, x: l.mx, y: l.my + (l.tall ? 0 : 4) };
      lo.rc = clamp(Math.round(lo.gal.a * 0.05), 6, 9);
      /* where the cluster stands when the picture opens (its angle in the disk): up on the right, the spur in full view; on a low screen
         the name of the place and its line may be over that (they are one or two rows there: journey.css), so lower down, and they are gone by the time it comes up there */
      lo.open = l.tall ? -0.12 : -0.28;
      const c0 = at(SUN, lo.open); if (c0.y - 16 < l.top + (l.H * l.px <= 520 ? 52 : 104) / l.px && c0.x - 16 < l.mx + 216 / l.px) lo.open = 0.85;
      lo.clu = at(SUN, along(SUN) + angle());
      gal = null;
    }
    /** how far round the disk stands now, and a place in it on the screen */
    const angle = () => lo.open - along(SUN) - (V6.motion ? gone : 0);
    function at(r, th) {
      const G = lo.gal, c = Math.cos(G.roll), s = Math.sin(G.roll), u = Math.cos(th) * r * G.a, v = Math.sin(th) * r * G.a * G.ratio;
      return { x: Math.round(G.x + u * c - v * s), y: Math.round(G.y + u * s + v * c) };
    }
    const RAMPS = [ramp(LD[1], LD[2], LD[3], LD[4], LD[5], LD[6], FL[5]), ramp(LD[0], LD[1], TP.music[0], TP.music[1], TP.music[2], TP.music[3], PL[7]), ramp(LN[2], LN[4], LN[6], LY[0], LY[1], LY[3], LY[5])];
    const GLOW = ramp(LN[3], LN[5], LY[0]);
    function build() {
      const G = lo.gal, a = G.a, cr = Math.cos(G.roll), sr = Math.sin(G.roll), px = [], q = [];
      for (let y = Math.max(0, G.y - a); y < Math.min(lo.H, G.y + a); y++) for (let x = Math.max(0, G.x - a); x < Math.min(lo.W, G.x + a); x++) {
        const dx = x - G.x, dy = y - G.y, u = (dx * cr + dy * sr) / a, v = (-dx * sr + dy * cr) / a / G.ratio, r = Math.sqrt(u * u + v * v);
        if (r > 1) continue;
        const th = Math.atan2(v, u), arm = (th - wound(r)) / Math.PI;
        const fall = Math.pow(1 - r, 0.55), core = Math.exp(-r * r * 60) * 6 + Math.exp(-r * 7) * 3.2;
        px.push(y * lo.W + x); q.push(((arm % 1) + 2) % 1, ((th / TAU) + 1) % 1, r, fall, core, r < 0.2 + bay(x, y) * 0.16 ? 0 : r < 0.5 + bay(x, y) * 0.3 ? 1 : 2, bay(x, y));
      }
      const R = rng(9), dots = [];
      for (let i = 0; i < 340; i++) {
        const r = 0.1 + Math.pow(R(), 0.8) * 0.85, arm = R() < 0.5 ? 0 : 1, th = wound(r) + (R() - 0.5) * 1.05 + arm * Math.PI;
        dots.push({ r, th, c: col(R() < 0.22 ? FL[3] : R() < 0.5 ? P.white : LY[3]) });
      }
      for (let i = 0; i < 64; i++) {                                                          // the stars of the spur
        const r = lerp(SPUR.r0, SPUR.r1, R()), e = (R() + R() - 1) * 0.24;
        dots.push({ r, th: along(r) + e, c: col(R() < 0.2 ? FL[3] : R() < 0.45 ? P.white : LY[3]) });
      }
      const cl = [], C = rng(31);
      for (let i = 0; i < 54; i++) { const r = Math.pow(C(), 1.2) * (lo.rc + 2), a2 = C() * TAU; cl.push({ x: Math.round(Math.cos(a2) * r), y: Math.round(Math.sin(a2) * r * 0.9), c: col(r < 4 ? P.white : C() < 0.5 ? LY[3] : FL[4]), p: C() * 9 }); }
      gal = { px: Int32Array.from(px), q: Float32Array.from(q), dots, cl };
    }
    /** does the visitor reach for something here? Then it hardly turns */
    const reached = () => S.hole.on || S.cluster.on || !!(ptr && Math.hypot(ptr.x - lo.clu.x, ptr.y - lo.clu.y) < 40);
    function frame(g, t, dt) {
      const hold = reached(); slow = V6.approach(slow, hold ? 0.05 : 1, hold ? 8 : 2, dt || 0);
      if (V6.motion) gone = (gone + (dt || 0) * SPEED * slow) % TAU;
      A.sky(g.W, g.H, { haze: 0.44, key: 'g' }).draw(g, t);
      if (!gal) build();
      const G = lo.gal, w = angle(), turn = ((w / TAU) % 1 + 1) % 1, q = gal.q, n = gal.px.length, b = g.buf;
      for (let i = 0, j = 0; i < n; i++, j += 7) {
        const r = q[j + 2], th = (q[j + 1] - turn + 1) % 1, arm = Math.max(ARM[((q[j] - turn * 2 + 4) % 1 * 256) | 0], r > 0.32 && r < 0.74 ? spurs[((r * NR) | 0) * NA + ((th * NA) | 0)] : 0), nz = GN[((r * 47) | 0) * 128 + ((th * 128) | 0)];
        const v = q[j + 4] + q[j + 3] * (arm * 5.2 + 0.5) * (0.4 + nz * 1.15) - 0.6 + q[j + 6];
        if (v >= 1) b[gal.px[i]] = RAMPS[q[j + 5]][Math.min(6, (v | 0) - 1)];
      }
      const cr = Math.cos(G.roll), sr = Math.sin(G.roll);
      for (const d of gal.dots) { const u = Math.cos(d.th + w) * d.r * G.a, v = Math.sin(d.th + w) * d.r * G.a * G.ratio; g.p(G.x + u * cr - v * sr, G.y + u * sr + v * cr, d.c); }
      /* the black hole, small: a dark disc in a bright ring */
      const hx = G.x, hy = G.y;
      if (S.hole.on) g.ell(hx, hy, 9, 8, P.cream);
      g.ell(hx, hy, 8, 7, '#070712'); g.ell(hx, hy, 6, 6, FL[3]); g.ell(hx, hy, 5, 5, FL[5]); g.ell(hx, hy, 4, 4, '#070712');
      g.hl(hx - 11, hy + 1, 23, FL[5]); g.hl(hx - 9, hy + 2, 19, FL[3]);
      S.hole.seat(hx, hy, 26, 22);
      /* the cluster, where the Sun is */
      const c = lo.clu = at(SUN, along(SUN) + w), rc = lo.rc;
      for (let y = -rc - 3; y <= rc + 3; y++) for (let x = -rc - 3; x <= rc + 3; x++) { const e = 1 - Math.hypot(x, y) / (rc + 3), k = e * 3.2 + bay(c.x + x, c.y + y) - 0.3; if (k >= 1) g.p(c.x + x, c.y + y, GLOW[Math.min(2, (k | 0) - 1)]); }
      const ping = V6.motion && !S.cluster.on ? t % 4.6 : 9;                                  // now and then a ring goes out from it: here
      if (ping < 1.1) { const k = 1 - Math.pow(1 - ping / 1.1, 2), d = 4 + (rc + 7) * k; for (let i = 0; i < 40; i++) if (i % 5 > (k > 0.6 ? 1 : 0)) g.p(Math.round(c.x + Math.cos(i / 40 * TAU) * d), Math.round(c.y + Math.sin(i / 40 * TAU) * d), k < 0.5 ? LY[3] : k < 0.85 ? LY[1] : LY[0]); }
      if (S.cluster.on) for (let a = 0; a < 360; a += 4) g.p(Math.round(c.x + Math.cos(a * RAD) * 14), Math.round(c.y + Math.sin(a * RAD) * 14), P.cream);
      for (const d of gal.cl) g.p(c.x + d.x, c.y + d.y, V6.motion && Math.sin(t * 2 + d.p) > 0.93 ? P.cream : d.c);
      for (const [x, y] of [[-5, 3], [4, -4], [5, 4], [-3, -6]]) { g.p(c.x + x, c.y + y, P.white); g.p(c.x + x + 1, c.y + y, LY[3]); g.p(c.x + x - 1, c.y + y, LY[3]); g.p(c.x + x, c.y + y + 1, LY[3]); g.p(c.x + x, c.y + y - 1, LY[3]); }
      g.r(c.x - 1, c.y - 1, 3, 3, FL[2]); g.hl(c.x - 1, c.y, 3, FL[5]); g.vl(c.x, c.y - 1, 3, FL[5]); g.p(c.x, c.y, P.white); for (const [x, y] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) g.p(c.x + x, c.y + y, FL[3]);      // and the Sun
      if (!S.cluster.on) S.cluster.side(G.ratio > 0.5 ? (c.y < G.y ? 'top' : 'bottom') : c.x < G.x ? 'left' : 'right');      // its card stands away from the middle
      S.cluster.seat(c.x, c.y, 28, 28);
    }
    const R = (x, y, w, h) => ({ x: Math.round(x - w / 2), y: Math.round(y - (h || w) / 2), w, h: h || w });
    return {
      layout, frame,
      enter: () => { gone = 0; slow = 1; ptr = null; },
      pointer: p => { ptr = p.type === 'leave' || p.type === 'up' && p.ev && p.ev.pointerType !== 'mouse' ? null : { x: p.x, y: p.y }; },
      rect: to => (!lo ? null : to === 'hole' || to === 'tesseract' ? R(lo.gal.x, lo.gal.y, 10, 8) : R(lo.clu.x, lo.clu.y, 10))
    };
  } });
})();
