'use strict';
/* v6 · micro-bang.js: one molecule of water, one proton, and what happens when he
   tries to split it (round ten; Leonardo, 2026-12-30: "I think it would be funny if
   you could cause a nuclear explosion to go off (splitting a hydrogen atom, maybe in
   the H2O in the mitochondria)").

     mito > water > proton > (it goes off) > lab, with soot on his face

   WATER. One molecule and four neighbors, balls in three dimensions, `k` px to an
   angstrom. What has to stay true: O to H 0.96, the angle 104.5 degrees, O to O 2.8; each
   hydrogen points at the oxygen next door; a hydrogen bond lets go, its molecule swings
   away, and they find each other again. The plus and the minus are where the charge is.

   PROTON. The nucleus of one of its hydrogens in a drop hammer, and a button. The
   press is a script of its own (COUNT); while it runs nothing else can be clicked, and
   any click, tap or key goes straight to the end of it all.

   THE BANG. A film ('proton>lab', but only for the press: Back and an address take the
   ordinary one). BEAT has every time in it, in seconds after the flash. There is one
   flash, and nothing blinks after it. The cloud keeps its size on the screen while the
   world shrinks behind it, one place after another; then the lab, a moment of nothing,
   and it comes out of the microscope.

   THE CLOUD. Some 180 balls (and their lumps) in a depth buffer: a cap that rolls
   outward and in again below (a ring that turns about its own core, as the real ones do),
   a stem that is drawn up into it, a skirt of dust, a thin ring of mist. Every pixel is a
   step of a ramp: how hot it is picks fire or smoke, how the light falls picks the step.
   About 2 ms a frame at 360 x 225.

   THE SOOT. room-lab.js is not touched: its own drawing of him (L.draw) goes through
   here from the first bang on, and what is added is on him only while SOOT.on. It is
   washed off when he leaves the lab.

   Motion off: no film. Three stills, 1.6 s each or until a click or a key: the cloud in
   here, the cloud in the lab, and him. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.micro || !V6.micro.place || !V6.micro.art || !V6.micro.me) return;
  const N = V6.micro, A = N.art, { HUE, INK, CREAM, WHITE, TAU, ramp } = A;
  const { clamp, lerp, hash, rng, col, ease } = V6, P = V6.PAL, PI = Math.PI;
  const SL = P.slate, PL = P.plum, FL = P.flame, LN = P.ladder.night, LY = P.ladder.day, RED = P.groton, TP = P.topic;
  const B16 = Float32Array.from(V6.BAYER, v => v / 16), at4 = (x, y) => B16[(x & 3) | ((y & 3) << 2)];
  const seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1), soft = k => k * k * (3 - 2 * k), out = (k, p) => 1 - Math.pow(1 - k, p || 3);

  /* ================================================== balls, with a depth
     Z: how near, K: which step of which ramp (slot * 8 + step). Everything round in
     here goes through these two and comes out in finish(), with its edges and its
     shadows where one ball meets another. */
  const LUT = new Uint32Array(64);
  const SLOT = { fire: 0, smoke: 1, dust: 2, mist: 3, oxy: 4, hyd: 5, oxyFar: 6, hydFar: 7 };
  [ramp(P.flameDeep, FL[0], FL[1], FL[2], FL[3], FL[4], FL[5], P.white),
    ramp(PL[1], PL[1], PL[2], PL[3], PL[4], PL[5], PL[6], PL[7]),
    ramp(PL[1], SL[2], SL[3], SL[4], SL[5], SL[6], SL[7], SL[8]),
    ramp(PL[3], PL[4], SL[6], SL[7], SL[8], SL[9], PL[7], PL[7]),
    ramp(PL[1], P.flameDeep, RED[0], RED[1], RED[2], RED[3], RED[4], FL[4]),
    ramp(PL[1], SL[3], SL[5], SL[6], SL[7], SL[8], SL[9], P.white),
    ramp(LN[2], PL[1], P.flameDeep, RED[0], RED[0], RED[1], RED[1], RED[2]),
    ramp(LN[2], LN[5], SL[2], SL[3], SL[4], SL[5], SL[6], SL[7])
  ].forEach((r, k) => r.forEach((c, i) => { LUT[k * 8 + i] = c; }));
  const LX = -0.52, LY0 = -0.6, LZ = 0.61, FAR = -1e9;                       // where the light comes from
  let Z = null, K = null, zw = 0, zh = 0, x0 = 0, x1 = 0, y0 = 0, y1 = 0;
  function fresh(g) {
    if (!Z || zw !== g.W || zh !== g.H) { zw = g.W; zh = g.H; Z = new Float32Array(zw * zh).fill(FAR); K = new Uint8Array(zw * zh); }
    x0 = zw; x1 = 0; y0 = zh; y1 = 0;
  }
  function grow(cx, cy, r, a, b) { if (a < y0) y0 = a; if (b > y1) y1 = b; if (cx - r < x0) x0 = Math.max(0, Math.floor(cx - r)); if (cx + r > x1) x1 = Math.min(zw - 1, Math.ceil(cx + r)); }
  /** a ball of smoke. heat 0..1.4: above 0.3 it glows; form: how the light falls on the whole cloud there, so that it is one mass and not a bunch of grapes */
  function puff(cx, cy, cz, r, heat, slot, form) {
    const W = zw, a = Math.max(0, Math.ceil(cy - r)), b = Math.min(zh - 1, Math.floor(cy + r)), ir = 1 / r, rr = r * r;
    if (b < a || cx + r < 0 || cx - r > W - 1) return;
    grow(cx, cy, r, a, b);
    for (let y = a; y <= b; y++) {
      const dy = y - cy, hw = Math.sqrt(rr - dy * dy), p = Math.max(0, Math.ceil(cx - hw)), q = Math.min(W - 1, Math.floor(cx + hw)), ny = dy * ir, o = y * W;
      for (let x = p; x <= q; x++) {
        const dx = x - cx, dz = Math.sqrt(rr - dx * dx - dy * dy), z = cz + dz; if (z <= Z[o + x]) continue;
        Z[o + x] = z;
        const nz = dz * ir, d = dx * ir * LX + ny * LY0 + nz * LZ, bay = B16[(x & 3) | ((y & 3) << 2)] - 0.47, e = heat + (heat > 0.1 ? ny * 0.12 : 0) + nz * 0.16 - 0.1;
        if (e > 0.3) { const i = (e * 6.6 + d * 0.8 + form * 0.5 + bay * 0.42) | 0; K[o + x] = i > 7 ? 7 : i; continue; }
        const l = 1.9 + d * 2.5 + form * 2.5 + bay * 0.5, i = l < 0 ? 0 : l > 7 ? 7 : l | 0;
        K[o + x] = e > 0.02 && i < 3 && ny * 0.6 + e * 2 > 0.35 ? (e > 0.2 ? 2 : 1) : slot * 8 + i;       // smoke, but lit from the fire below it
      }
    }
  }
  /** a ball with a skin: an atom, a proton */
  function orb(cx, cy, cz, r, slot, lift) {
    const W = zw, a = Math.max(0, Math.ceil(cy - r)), b = Math.min(zh - 1, Math.floor(cy + r)), ir = 1 / r, rr = r * r, up = 1.3 + (lift || 0);
    if (b < a || cx + r < 0 || cx - r > W - 1) return;
    grow(cx, cy, r, a, b);
    for (let y = a; y <= b; y++) {
      const dy = y - cy, hw = Math.sqrt(rr - dy * dy), p = Math.max(0, Math.ceil(cx - hw)), q = Math.min(W - 1, Math.floor(cx + hw)), ny = dy * ir, o = y * W;
      for (let x = p; x <= q; x++) {
        const dx = x - cx, dz = Math.sqrt(rr - dx * dx - dy * dy), z = cz + dz; if (z <= Z[o + x]) continue;
        Z[o + x] = z;
        const nx = dx * ir, nz = dz * ir, d = nx * LX + ny * LY0 + nz * LZ, back = nx * 0.62 + ny * 0.66 - nz * 0.1;
        const l = up + d * 4.3 + (d > 0.955 ? 2 : 0) + (back > 0.62 ? 1.3 : 0) + (B16[(x & 3) | ((y & 3) << 2)] - 0.47) * 0.7;     // back: the light that comes round from the water
        K[o + x] = slot * 8 + (l < 0 ? 0 : l > 7 ? 7 : l | 0);
      }
    }
  }
  /** all of it onto g. D: how much deeper a pixel lies than its neighbors before it counts as a crack; glow: how much fire shows in the cracks of the smoke;
      gone: 0..1, how much of it has cleared, in patches */
  function finish(g, D, glow, s, gone) {
    const mist = gone > 0 ? N.travel.mist : null, W = zw, b = g.buf, ax = Math.max(2, x0), bx = Math.min(W - 3, x1), ay = Math.max(2, y0), by = Math.min(zh - 2, y1), hot = glow > 0 ? 14 * glow / s : 0;
    for (let y = y0; y <= y1; y++) for (let x = x0, i = y * W + x0; x <= x1; x++, i++) {
      const z = Z[i]; if (z === FAR || mist && mist(x, y) < gone) continue;
      let k = K[i];
      if (x >= ax && x <= bx && y >= ay && y <= by) {
        const cav = Math.max(Z[i - 2], Z[i + 2], Z[i - 2 * W]) - z;
        if (Z[i - 1] === FAR || Z[i + 1] === FAR || Z[i - W] === FAR || Z[i + W] === FAR) k = k < 8 ? Math.max(1, k - 2) : (k & 56) + Math.max(0, (k & 7) - 2);
        else if (cav > D) {
          const deep = cav > D * 2.5 ? 2 : 1;
          if (k < 8) k = Math.max(1, k - deep);
          else { const n = k >> 3 === 1 ? cav * hot : 0; k = n > 0.32 + at4(x, y) * 0.5 ? (n > 0.9 ? 3 : 2) : (k & 56) + Math.max(0, (k & 7) - deep); }
        }
      }
      b[i] = LUT[k];
    }
    for (let y = y0; y <= y1; y++) Z.fill(FAR, y * W + x0, y * W + x1 + 1);
  }

  /* ============================================================= the cloud
     Its own units: 1 is how tall it gets. T: seconds since it went off. */
  function cloud(seed) {
    const R = rng(seed), cap = [], core = [], stem = [], dust = [], mist = [];
    const lumps = (n, k) => Array.from({ length: n }, () => { const a = R() * TAU, z = R() * 1.3 - 0.3, q = Math.sqrt(Math.max(0, 1 - z * z)) * 0.74; return [Math.cos(a) * q, Math.sin(a) * q, z * 0.74, k * (0.75 + R() * 0.5)]; });
    for (let i = 0; i < 13; i++) for (let j = 0; j < 5; j++) cap.push({ f: (i + (R() - 0.5) * 0.6 + (j & 1) * 0.5) / 13 * TAU, th: (j + (R() - 0.5) * 0.6) / 5 * TAU, r: 0.068 + R() * R() * 0.062, k: lumps(7, 0.42), h: R() });
    for (let i = 0; i < 9; i++) core.push({ f: i * 2.4, q: Math.sqrt(i / 9), r: 0.1 + R() * 0.03, k: lumps(6, 0.42), h: R() });
    for (let i = 0; i < 44; i++) stem.push({ v: (i + R() * 0.6) / 44, f: i * 2.4 + R(), r: 0.042 + R() * 0.018, k: lumps(4, 0.5), h: R() });
    for (let i = 0; i < 46; i++) { const d = i < 26 ? 0.62 + R() * 0.42 : 0.2 + R() * 0.45; dust.push({ f: (i * 0.618034 + R() * 0.02) * TAU, r: (0.03 + R() * 0.03) * (1.25 - d * 0.5), d, k: lumps(4, 0.5), h: R() }); }
    for (let i = 0; i < 90; i++) mist.push({ f: i / 90 * TAU, r: 0.008 + R() * 0.004, h: R() });
    return { cap, core, stem, dust, mist };
  }
  const PER = 0.34, CAM = 0.3;                                                // how much nearer things grow, and how high the eye is
  /** cx, by: its foot; s: px to one; o = { thin: 0..1 it comes apart, wide: how far the dust runs, low: no dust } */
  function boom(g, C, T, cx, by, s, o) {
    o = o || {}; const thin = o.thin || 0, wide = o.wide || 1; fresh(g);
    const put = (x, y, z, r, heat, slot, nx, ny, nz, kd, cool, h) => {
      if (thin > 0) { r *= 1 - thin * 0.4 * h; y += thin * 0.09 * (1 + h); x += (h - 0.5) * thin * 0.12; }
      const p = 1 + z * PER, X = cx + x * p * s, Y = by - (CAM + (y - CAM) * p) * s, q = r * p * s, form = nx * LX + ny * LY0 + nz * LZ; if (q < 0.7) return;
      puff(X, Y, z * s, q, heat, slot, form);
      if (kd && q > 5) for (const k of kd) puff(X + k[0] * q, Y + k[1] * q, z * s + k[2] * q, q * k[3], heat - cool, slot, form);
    };
    const wide1 = out(seg(T, 0, 2.2), 1.7), hc = lerp(0.1, 0.74, out(seg(T, 0, 2.6), 2.2)), R0 = lerp(0.03, 0.235, wide1), r0 = lerp(0.07, 0.125, wide1), roll = -T * 2.1 - 1.4 * out(seg(T, 0, 1.5)), hot = Math.exp(-T / 1.3), pop = out(seg(T, 0, 0.16), 2), skin = 0.16 + 0.24 * seg(T, 0.1, 0.8);
    for (const q of C.cap) {
      const th = q.th + roll, c = Math.cos(th), sn = Math.sin(th), d = R0 + r0 * c * 1.12, inn = 0.5 - 0.5 * c, cf = Math.cos(q.f), sf = Math.sin(q.f);
      put(cf * d, hc + r0 * sn * (sn > 0 ? 1.05 : 0.62), sf * d, q.r * lerp(0.62, 1, wide1) * pop, hot * (1.05 + inn * 0.35 - (sn > 0 ? 0.18 * sn : 0)) + (inn * 0.42 - 0.12) * Math.exp(-T / 3.4) + (q.h - 0.5) * 0.16, 1, cf * c, -sn, sf * c, q.k, skin, q.h);
    }
    for (const q of C.core) { const d = q.q * R0 * 0.9, cf = Math.cos(q.f), sf = Math.sin(q.f); put(cf * d, hc + r0 * (0.72 - q.q * 0.25), sf * d, q.r * lerp(0.7, 1, wide1) * pop, hot * 1.02 + (q.h - 0.5) * 0.14, 1, cf * q.q * 0.6, -0.8, sf * q.q * 0.6 + 0.3, q.k, skin, q.h); }
    if (T > 0.1) for (const q of C.stem) {
      const v = (q.v + T * 0.3) % 1, a = q.f + v * 2.2, w = 0.024 + 0.06 * Math.pow(1 - v, 4) + 0.03 * Math.pow(v, 5);
      put(Math.cos(a) * w + Math.sin(v * 7 - T * 2) * 0.008, v * (hc - r0 * 0.3), Math.sin(a) * w, q.r * (0.8 + 0.5 * Math.pow(1 - v, 3)) * seg(T, 0.1, 0.5), Math.exp(-T / 1.7) * (0.5 + 0.55 * v) + 0.16 * v * Math.exp(-T / 4) + (q.h - 0.5) * 0.16 - 0.06, v < 0.22 ? 2 : 1, Math.cos(a), 0, Math.sin(a), q.k, 0.2, q.h);
    }
    const run = out(seg(T, 0.05, 2.8), 2.4);
    if (T > 0.05 && !o.low) for (const q of C.dust) { const d = lerp(0.04, 0.5 * wide, run) * q.d, cf = Math.cos(q.f), sf = Math.sin(q.f); put(cf * d, q.r * 0.5 * (0.6 + run * 0.4), sf * d, q.r * lerp(0.5, 1, run) * (1 - 0.35 * seg(T, 2.4, 5)), 1.1 * Math.exp(-T / 0.5) - 0.02, 2, cf * 0.6, -0.45, sf * 0.6, q.k, 0.2, q.h); }
    const cl = seg(T, 0.6, 1), cg = 1 - seg(T, 2.4, 3.6);
    if (cl > 0 && cg > 0 && !thin) for (const q of C.mist) { if (q.h > cg * 1.2) continue; const d = lerp(0.05, 0.34, out(seg(T, 0.6, 3.4), 2)), cf = Math.cos(q.f), sf = Math.sin(q.f); put(cf * d, hc * 0.62 + (q.h - 0.5) * 0.008, sf * d, q.r * cl * cg, -1, 3, cf * 0.5, -0.6, sf * 0.5, null, 0, 0); }
    finish(g, Math.max(2, s / 55), 0.55 * Math.exp(-T / 2.2), s, thin);
  }
  const CLOUD = cloud(5);
  /** its light on what is round it, in rings of ever darker fire */
  function glare(g, cx, cy, r, k) {
    if (k <= 0) return; const W = g.W, b = g.buf, ir = 1 / r;
    for (let y = Math.max(0, Math.floor(cy - r)), ye = Math.min(g.H - 1, cy + r); y <= ye; y++) for (let x = Math.max(0, Math.floor(cx - r)), xe = Math.min(W - 1, cx + r), o = y * W; x <= xe; x++) {
      const dx = (x - cx) * ir, dy = (y - cy) * ir, l = (1 - Math.sqrt(dx * dx + dy * dy)) * k * 3.4; if (l <= 0) continue;
      const i = (l + at4(x, y)) | 0; if (i > 0) b[o + x] = LUT[i > 3 ? 3 : i - 1];
    }
  }
  /** src onto b, moved by (mx, my), and pushed outward where a ring R px round (cx, cy), w px wide, runs through it */
  function shove(b, src, W, H, mx, my, cx, cy, R, w, amt) {
    const lo2 = Math.max(0, R - w) * Math.max(0, R - w), hi2 = (R + w) * (R + w), on = R > 0 && amt > 0;
    for (let y = 0; y < H; y++) {
      const sy = clamp(y - my, 0, H - 1), o = y * W, dy = y - cy, dy2 = dy * dy;
      if (!mx && !my) b.set(src.subarray(o, o + W), o); else for (let x = 0; x < W; x++) b[o + x] = src[sy * W + clamp(x - mx, 0, W - 1)];
      if (!on || dy2 > hi2) continue;
      for (let x = 0; x < W; x++) {
        const dx = x - cx, d2 = dx * dx + dy2; if (d2 < lo2 || d2 > hi2) continue;
        const d = Math.sqrt(d2) || 1, q = amt * (1 - Math.abs(d - R) / w); b[o + x] = src[clamp(Math.round(y - my - dy / d * q), 0, H - 1) * W + clamp(Math.round(x - mx - dx / d * q), 0, W - 1)];
      }
    }
  }
  /** the front of it: a thin bright line that goes out dot by dot */
  function front(g, cx, cy, rx, ry, k, C) {
    if (k <= 0) return; const n = Math.min(2400, Math.ceil(TAU * Math.max(rx, ry) * 1.2));
    for (let i = 0; i < n; i++) { const a = i / n * TAU, x = Math.round(cx + Math.cos(a) * rx), y = Math.round(cy + Math.sin(a) * ry); if (at4(x, y) < k) g.p(x, y, C); if (at4(x + 1, y + 2) < k - 0.4) g.p(x, y - 1, C); }
  }

  /* ============================================================== water */
  const BOND = 0.96, HALF = 104.5 / 2 * PI / 180, RO = 0.78, RH = 0.5;
  const unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  /* the four next to it, angstroms from its oxygen (y down, z toward us), 2.8 away each. to: which hydrogen of ours
     points at them; from: one of theirs points at us */
  const NEXT = [
    { at: [-2.19, 1.72, 0.25], to: 0, a: 0.5, seed: 1 }, { at: [2.19, 1.72, -0.3], to: 1, a: 2.4, seed: 2 },
    { at: [2.06, -1.64, 1.0], from: true, a: 0.7, seed: 3 }, { at: [-2.1, -1.5, -1.1], from: true, a: 2.2, seed: 4 }
  ];
  const PLUS = [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [0, -2], [0, -1], [0, 1], [0, 2]], MINUS = PLUS.slice(0, 5);
  /** a small delta: only a part of a charge, and the sign stands at its shoulder */
  const DELTA = ['.##.', '#...', '.#..', '.##.', '#..#', '#..#', '.##.'].flatMap((q, y) => [...q].map((c, x) => (c === '#' ? [x, y] : null))).filter(Boolean);

  N.place('water', { up: 'mito', create(api) {
    const him = N.me({ R: 16, facing: -1 }), way = A.way(api);
    let m = null, ground = null, fx = null, was = V6.motion, yaw = 0, loose = 0, rides = 0;
    const S = {
      up: way.S, me: api.spot('me', { on: () => begin('me') }), oxygen: api.spot('oxygen', { on: () => begin('oxygen') }),
      h1: api.spot('h1', { travel: true, on: () => enter('h1') }), h2: api.spot('h2', { travel: true, on: () => enter('h2') }), bond: api.spot('bond', { on: () => begin('bond') })
    };
    let gate = 'h2';
    function enter(k) { gate = k; api.go('proton'); }

    function layout(l) {
      way.layout(l); him.fit(l);
      const { W, H, top, bot, fh, tall } = l, low = fh < 170 && !tall;
      if (m && m.W === W && m.H === H && m.top === top) return;
      const old = m;
      m = { W, H, top, bot, tall, low, k: tall ? Math.min(W / 6.7, fh / 8) : Math.min(W / 8.4, fh / 4.9), cx: Math.round(W * (low ? 0.47 : 0.5)), cy: Math.round(top + fh * (tall ? 0.46 : 0.535)) };
      m.home = tall ? [W * 0.8, top + fh * 0.83] : low ? [W * 0.09, top + fh * 0.86] : [W * 0.9, top + fh * 0.8];      // low: the card of the bond has to fit on the right
      ground = A.water(W, H, 'water', { seed: 31, light: [0.4, 0.4], bright: 0, crowd: 0, drift: [5, 2] });
      m.far = []; const R = rng(17);                                                     // the rest of the water, too far off to be more than specks that jostle
      for (let i = 0; i < W * H / 1500; i++) m.far.push({ x: R() * W, y: R() * H, a: R() * 6.3, s: 0.7 + R() * 0.6, k: R() < 0.4 ? 1 : 0 });
      if (!old || him.busy) him.at(m.home[0], m.home[1]); else him.at(him.x / old.W * W, him.y / old.H * H);
      S.oxygen.side(tall ? 'top' : 'right'); S.h1.side(tall ? 'bottom' : 'left'); S.h2.side(tall ? 'bottom' : 'right'); S.bond.side(tall ? 'bottom' : 'right'); S.me.side('left');
    }

    api.keep(k => { if (!m || (k !== 'h1' && k !== 'h2' && k !== 'bond')) return null; const r = RO * m.k * 0.8; return [{ x: spot.o[0] - r, y: spot.o[1] - r, w: r * 2, h: r * 2 }]; });      // what the words are about stays in sight: the oxygen they hang on

    /* ----------------------------------------------- where everything is, now */
    const M = { o: [0, 0, 0], h: [[0, 0, 0], [0, 0, 0]] }, near = NEXT.map(() => ({ o: [0, 0, 0], h: [[0, 0, 0], [0, 0, 0]], held: 1 }));
    const px = (p, q) => { const f = 1 + p[2] * 0.05; q[0] = m.cx + p[0] * m.k * f; q[1] = m.cy + (p[1] - 0.12) * m.k * f; q[2] = p[2] * m.k; q[3] = f; return q; };
    /** one molecule: its oxygen at o, b the way its two arms lean, s the way across, both unit; quiver is how it trembles */
    function arms(q, o, b, s, t, seed) {
      const w = V6.motion ? 1 : 0, half = HALF + w * 0.045 * Math.sin(t * 9.3 + seed * 2), c = Math.cos(half), n = Math.sin(half);
      q.o = o;
      for (let i = 0; i < 2; i++) { const l = BOND * (1 + w * 0.035 * Math.sin(t * 13.7 + seed + i * 1.9)), e = i ? 1 : -1; for (let j = 0; j < 3; j++) q.h[i][j] = o[j] + (b[j] * c + s[j] * n * e) * l; }
    }
    const sway = (t, a, b, c) => (V6.motion ? Math.sin(t * a + c) * 0.7 + Math.sin(t * b + c * 2.3) * 0.3 : Math.sin(c) * 0.4);
    function pose(t) {
      const y = yaw + 0.34 * sway(t, 0.71, 1.93, 0.4), z = 0.15 * sway(t, 0.53, 2.31, 1.1), x = 0.2 * sway(t, 0.41, 1.57, 2);
      const cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z), cx = Math.cos(x), sx = Math.sin(x);
      const turn = v => { const a = v[0] * cy + v[2] * sy, b = -v[0] * sy + v[2] * cy, c = v[1] * cx - b * sx, d = v[1] * sx + b * cx; return [a * cz - c * sz, a * sz + c * cz, d]; };
      const j = V6.motion ? 0.035 : 0, o = [j * Math.sin(t * 6.1), j * Math.sin(t * 7.3 + 1), 0];
      arms(M, o, turn([0, 1, 0]), turn([1, 0, 0]), t, 0);
      NEXT.forEach((q, i) => {
        const n = near[i], pull = fx && fx.k === 'bond' && i === 1 ? soft(seg(fx.u, 0, 0.22)) * (1 - soft(seg(fx.u, 0.62, 0.9))) * 1.25 : i === 1 ? loose : 0;
        const slip = V6.motion ? clamp((Math.sin(t * (0.37 + i * 0.05) + i * 1.9) + 0.35 * Math.sin(t * 1.13 + i) - 0.88) * 3.2, 0, 1) : 0, off = Math.max(pull, slip);        // now and then one lets go by itself
        n.held = 1 - off;
        const d = unit([q.at[0] + 0.1 * sway(t, 0.63, 1.7, i), q.at[1] + 0.1 * sway(t, 0.57, 1.9, i + 2), q.at[2]]), far = 2.8 * (1 + off * 0.17), at = [d[0] * far, d[1] * far, d[2] * far];
        const a = q.a + 0.5 * sway(t, 0.47, 1.3, i * 2) + off * 1.5, u = unit(cross(d, [0.2, 0.3, 1])), v = cross(d, u), s = u.map((e, k) => e * Math.cos(a) + v[k] * Math.sin(a));
        if (!q.from) arms(n, at, d, s, t, q.seed);
        else { const c = Math.cos(HALF), w = Math.sin(HALF); arms(n, at, d.map((e, k) => -e * c + s[k] * w), d.map((e, k) => e * w + s[k] * c), t, q.seed); }   // its first hydrogen lies on the line to us
      });
    }
    const P0 = [0, 0, 0, 1], P1 = [0, 0, 0, 1], spot = { o: [0, 0, 0, 1], h: [[0, 0, 0, 1], [0, 0, 0, 1]], bond: [0, 0] };
    function pearls(g, a, ra, b, rb, k, t) {                                             // a hydrogen bond: dots between the two, and they run toward the oxygen
      px(a, P0); px(b, P1); const dx = P1[0] - P0[0], dy = P1[1] - P0[1], l = Math.hypot(dx, dy) || 1, s0 = ra * m.k * P0[3] + 1, s1 = l - rb * m.k * P1[3] - 1, step = 5, run = V6.motion ? (t * 7) % step : 2;
      for (let s = s0 + run; s < s1; s += step) { if (hash(Math.round((s - run) / step), 3, 5) > k) continue; const x = Math.round(P0[0] + dx / l * s), y = Math.round(P0[1] + dy / l * s); g.r(x - 1, y - 1, 3, 3, INK); g.r(x - 1, y - 1, 2, 2, HUE.ice[5]); }
      return [P0[0] + dx / l * (s0 + s1) / 2, P0[1] + dy / l * (s0 + s1) / 2];
    }
    /** the charge: a soft tint in the water round it, red by the oxygen, blue by the two hydrogens */
    const RT = ramp(P.flameDeep, RED[0], RED[1]), BT = ramp(TP.rink[0], TP.rink[1], TP.rink[1]);
    function tint(g) {
      const o = spot.o, h = spot.h, ro = RO * m.k * o[3], rh = RH * m.k, w = m.k * 0.62, x0 = Math.max(0, Math.floor(Math.min(o[0] - ro, h[0][0], h[1][0]) - w - rh)), x1 = Math.min(m.W - 1, Math.ceil(Math.max(o[0] + ro, h[0][0], h[1][0]) + w + rh)), y0 = Math.max(0, Math.floor(Math.min(o[1] - ro, h[0][1], h[1][1]) - w - rh)), y1 = Math.min(m.H - 1, Math.ceil(Math.max(o[1] + ro, h[0][1], h[1][1]) + w + rh)), b = g.buf;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const a = 1 - (Math.hypot(x - o[0], y - o[1]) - ro) / w, c = 1 - (Math.min(Math.hypot(x - h[0][0], y - h[0][1]) - rh * h[0][3], Math.hypot(x - h[1][0], y - h[1][1]) - rh * h[1][3])) / w, l = Math.max(a, c); if (l <= 0) continue;
        const i = (l * 2.7 + at4(x, y) - 0.3) | 0; if (i > 0) b[y * m.W + x] = (a - c > (at4(x + 2, y + 1) - 0.47) * 0.7 ? RT : BT)[i > 3 ? 2 : i - 1];
      }
    }
    const sign = (g, p, r, list, c, k) => {
      if (k <= 0.2) return; const s = r > 17 ? 2 : 1, X = Math.round(p[0] - r * 0.06 - s * 4.5), Y = Math.round(p[1] - r * 0.02 - s * 2.5);
      for (const [x, y] of DELTA) g.r(X + x * s, Y + y * s, s, s, c); for (const [x, y] of list) g.r(X + (x + 7) * s, Y + y * s, s, s, c);
    };

    /* ------------------------------------------------------ what a click does */
    const FX = {
      oxygen: { d: 1.9, still: 1, start() { fx.y0 = yaw; }, at(u) { yaw = fx.y0 + (V6.motion ? TAU * ease.inOutCubic(u) : 0.75); }, end(f) { if (V6.motion) yaw = f.y0; } },
      bond: { d: 3.2, still: 0.4, end() { loose = 0; } },
      me: { d: 6, still: 0.4, start() { S.me.tell({ act: '' }, true); him.hold(() => (m ? [spot.o[0] + 0.42 * RO * m.k, spot.o[1] - RO * m.k * 0.86 - him.R * 0.8] : null), 'hold'); him.facing = -1; }, end() { S.me.tell({ act: api.words.spots.me.act }, true); him.let(); if (!V6.motion) him.act('float', 0.1); him.goTo(m.home[0], m.home[1]); } }
    };
    function begin(k) {
      if (fx && fx.k === k && V6.motion && (k === 'me' || fx.t < fx.def.d * 0.3)) return;      // he sits there already
      const again = !V6.motion && fx && fx.k === k; stop(); if (again) return;
      fx = { k, def: FX[k], t: 0, u: 0 }; if (fx.def.start) fx.def.start();
      api.play('water.' + k);
      if (!V6.motion) { fx.u = fx.def.still; if (fx.def.at) fx.def.at(fx.u); }
    }
    function stop() { if (!fx) return; const f = fx; fx = null; if (!V6.motion && f.k === 'oxygen') yaw = 0; if (f.def.end) f.def.end(f); }
    function think(dt) {
      if (was !== V6.motion) { was = V6.motion; stop(); yaw = 0; }
      if (!fx || !V6.motion) return;
      fx.t += dt; fx.u = Math.min(1, fx.t / fx.def.d); if (fx.def.at) fx.def.at(fx.u); if (fx.t >= fx.def.d) stop();
    }
    const at = (p, r, x, y) => Math.hypot(x - p[0], y - p[1]) <= r + 1;
    const H = A.shapes(api, [
      { S: S.h1, has: (x, y) => at(spot.h[0], RH * m.k * spot.h[0][3], x, y) && !(spot.o[2] > spot.h[0][2] + 4 && at(spot.o, RO * m.k * 0.9, x, y)) },
      { S: S.h2, has: (x, y) => at(spot.h[1], RH * m.k * spot.h[1][3], x, y) && !(spot.o[2] > spot.h[1][2] + 4 && at(spot.o, RO * m.k * 0.9, x, y)) },
      { S: S.oxygen, has: (x, y) => at(spot.o, RO * m.k * spot.o[3], x, y) },
      { S: S.bond, has: (x, y) => at(spot.bond, 11, x, y) }
    ]);
    function balls(g, q, a, b) { for (const [p, r, s] of [[q.o, RO, a], [q.h[0], RH, b], [q.h[1], RH, b]]) { px(p, P0); orb(P0[0], P0[1], P0[2], r * m.k * P0[3], s, p[2] * 0.25); } }
    function frame(g, t, dt) {
      think(dt); him.update(dt, t);
      ground.draw(g, t);
      for (const q of m.far) { const x = Math.round(q.x + (V6.motion ? Math.sin(t * 1.7 * q.s + q.a) * 2 + Math.sin(t * 5.1 * q.s + q.a * 2) : 0)), y = Math.round(q.y + (V6.motion ? Math.sin(t * 1.4 * q.s + q.a * 3) * 2 + Math.sin(t * 4.7 * q.s) : 0)); if (q.k) { g.r(x, y, 3, 3, RED[0]); g.p(x - 1, y + 3, SL[4]); g.p(x + 3, y + 3, SL[4]); } else { g.r(x, y, 2, 2, RED[0]); g.p(x + 2, y + 2, SL[3]); } }
      pose(t);
      px(M.o, spot.o); px(M.h[0], spot.h[0]); px(M.h[1], spot.h[1]);
      tint(g);
      NEXT.forEach((q, i) => {
        const n = near[i], e = q.from ? pearls(g, n.h[0], RH, M.o, RO, n.held * 1.15 - 0.1, t) : pearls(g, M.h[q.to], RH, n.o, RO, n.held * 1.15 - 0.1, t); if (i === 1) spot.bond = e;
        if (i === 1 && S.bond.on) g.ellRing ? g.ellRing(e[0], e[1], 11, 11, CREAM) : ringOf(g, e[0], e[1], 11);
      });
      fresh(g); for (const n of near) balls(g, n, SLOT.oxyFar, SLOT.hydFar); finish(g, 3, 0, 1);
      if (S.oxygen.on) lit(g, spot.o, RO); if (S.h1.on) lit(g, spot.h[0], RH); if (S.h2.on) lit(g, spot.h[1], RH);
      fresh(g); balls(g, M, SLOT.oxy, SLOT.hyd); finish(g, 3, 0, 1);
      P1[0] = spot.o[0]; P1[1] = spot.o[1] - RO * m.k * 0.2; sign(g, P1, RO * m.k, MINUS, CREAM, 1); for (const h of spot.h) sign(g, h, RH * m.k, PLUS, INK, h[2] > spot.o[2] - m.k * 0.55 ? 1 : 0);
      if (!(fx && fx.k === 'oxygen')) for (let i = 0; i < 2; i++) A.beckon(g, spot.h[i][0], spot.h[i][1], RH * m.k, RH * m.k, t, i * 2.3);
      him.draw(g, { outline: S.me.on ? CREAM : null });
      way.draw(g, t); seat(); H.frame();
    }
    const lit = (g, p, r) => { const q = r * m.k * p[3] + 1; g.ell(Math.round(p[0]), Math.round(p[1]), Math.round(q), Math.round(q), CREAM); };
    function ringOf(g, x, y, r) { for (let i = 0; i < 72; i++) g.p(Math.round(x + Math.cos(i / 72 * TAU) * r), Math.round(y + Math.sin(i / 72 * TAU) * r), CREAM); }
    function seat() {
      const box = (s, p, r) => s.seat(Math.round(p[0]), Math.round(p[1]), Math.round(r * 2), Math.round(r * 2));
      box(S.oxygen, spot.o, RO * m.k); box(S.h1, spot.h[0], RH * m.k); box(S.h2, spot.h[1], RH * m.k); box(S.bond, spot.bond, 11);
      const b = him.box(); S.me.seat(b.x, b.y, b.w, b.h, !him.hidden);
    }
    function pointer(e) {
      if (!m || H.pointer(e)) return;
      if (e.type !== 'down' || e.ui || (e.ev && e.ev.button) || (fx && fx.k === 'me')) return;
      him.look(e.x, e.y); him.goTo(e.x, e.y, () => him.look(null));
    }
    return {
      layout, frame, pointer, key: ev => { if (fx && fx.k === 'me' && /^Arrow/.test(ev.key)) stop(); return him.key(ev); }, keyup: ev => him.keyup(ev),
      enter() { fx = null; was = V6.motion; yaw = 0; him.leave(); him.at(m.home[0], m.home[1]); },
      leave() { stop(); H.clear(); him.leave(); },
      rect(to) { if (!m) return null; if (to === 'mito') return way.rect(); if (to !== 'proton') return { x: m.cx - m.k * 1.3, y: m.cy - m.k, w: m.k * 2.6, h: m.k * 2 }; const p = spot.h[gate === 'h1' ? 0 : 1], r = RH * m.k; return { x: p[0] - r, y: p[1] - r, w: r * 2, h: r * 2 }; },
      _st: () => ({ m, him, fx, S, spot, near, H, M })
    };
  } });

  /* ============================================================= proton
     A stand in the middle of nothing: a drop hammer, a cold chisel, one proton in
     its clamp, and a button. */
  const COUNT = { hop: 0.34, nine: 0.78, one: 1.02, let: 1.18, hit: 1.34, lean: 1.56, gasp: 1.9, end: 2.05 };      // s after the press
  const STEEL = ramp(SL[3], SL[5], SL[6], SL[8]), IRON = ramp(SL[1], SL[2], SL[3], SL[5]), HAZ = [col(FL[2]), INK];
  function slab(s, x, y, w, h, C) { s.r(x - 1, y - 1, w + 2, h + 2, INK); s.r(x, y, w, h, C[1]); s.hl(x, y + h - 1, w, C[0]); s.vl(x + w - 1, y, h, C[0]); s.vl(x, y, h, C[2]); s.hl(x, y, w, C[3]); }
  const hazard = (s, x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s.p(x + i, y + j, HAZ[((i + j) >> 2) & 1]); };
  const SEVEN = { 0: 0b1111110, 1: 0b0110000, 9: 0b1111011 }, SEGS = [[1, 0, 5, 2], [5, 1, 2, 5], [5, 7, 2, 5], [1, 11, 5, 2], [0, 7, 2, 5], [0, 1, 2, 5], [1, 5, 5, 2]];
  const DOME = () => A.memo('bang-dome', () => {                                           // the button, much too large
    const s = new V6.Surface(43, 19), R = ramp(RED[0], RED[1], RED[2], RED[3], RED[4], FL[5]); s.ax = 21; s.ay = 17;
    for (let y = -16; y <= 0; y++) for (let x = -20; x <= 20; x++) { const q = x * x / 400 + y * y / 256; if (q > 1) continue; const nz = Math.sqrt(1 - q), l = 0.5 + (-0.45 * x / 20 - 0.66 * y / 16 + 0.6 * nz) * 4 + (at4(x + 21, y + 17) - 0.5) * 0.7; s.p(x + 21, y + 17, R[clamp(l | 0, 0, 4)]); }
    s.r(10, 5, 6, 2, R[5]); s.r(8, 7, 3, 2, R[5]);
    const o = V6.outlined(s, INK); return o;
  });
  const HAMMER = () => A.memo('bang-hammer', () => { const s = new V6.Surface(46, 24); slab(s, 1, 1, 44, 21, STEEL); s.r(3, 14, 40, 5, INK); hazard(s, 3, 15, 40, 3); for (const x of [4, 39]) { s.r(x, 4, 3, 3, STEEL[0]); s.p(x, 4, STEEL[3]); } s.r(20, 3, 6, 6, INK); s.r(21, 4, 4, 4, STEEL[2]); s.ax = 23; s.ay = 0; return s; });
  const CHISEL = () => A.memo('bang-chisel', () => { const s = new V6.Surface(13, 26), C = STEEL; for (let y = 0; y < 26; y++) { const w = y < 2 ? 5 : y < 4 ? 4 : y < 16 ? 3 : Math.max(0, Math.round(3 - (y - 16) * 0.34)); s.r(6 - w, y, w * 2 + 1, 1, C[1]); s.p(6 - w, y, C[3]); s.p(6 + w, y, C[0]); if (y < 2) s.hl(6 - w, y, w * 2, C[3 - y]); } const o = V6.outlined(s, INK); o.ax = 7; o.ay = 26; return o; });
  /* what lies about afterwards, and flies while it does */
  const BITS = (function () { const R = rng(41); return Array.from({ length: 34 }, (_, i) => ({ a: -PI * (0.06 + 0.88 * R()), v: 130 + R() * 210, w: 2 + (R() * 3 | 0), h: 1 + (R() * 3 | 0), c: i % 5 === 0 ? RED[3] : i % 3 === 0 ? FL[3] : SL[4 + (R() * 4 | 0)], t: R() * 0.1 })); })();

  let HOLD = null;                                                                      // the press: where it stands, for the film
  N.place('proton', { up: 'water', create(api) {
    const him = N.me({ R: 16, facing: -1 }), way = A.way(api);
    let m = null, ground = null, back = null, fore = null, floor = null, fx = null, go = null, was = V6.motion, wreck = false, ready = 0;
    const S = { up: way.S, me: api.spot('me', { on: () => begin('me') }), proton: api.spot('proton', { on: () => begin('proton') }), button: api.spot('button', { travel: true, on: press }) };

    function layout(l) {
      way.layout(l); him.fit(l);
      const { W, H, top, bot, fh, tall } = l;
      if (m && m.W === W && m.H === H && m.top === top) return;
      const old = m, low = fh < 170 && !tall, y0 = Math.round(top + fh * (tall ? 0.72 : low ? 0.9 : 0.84)), rx = Math.round(tall ? W * 0.31 : low ? clamp(W * 0.41, 100, 173) : W * 0.41), bx = Math.round(tall ? W * 0.79 : rx + 92), PR = 14;
      m = { W, H, top, bot, tall, low, px: l.px, y0, rx, bx, PR, RH: Math.round(Math.min(tall ? 168 : 132, y0 - top - 10)), py: y0 - 16 - PR + 1, dx: Math.round((rx + 34 + bx - 25) / 2), x0: tall ? 5 : rx - 58, x1: tall ? W - 6 : bx + 76 };
      m.home = tall ? [bx - 4, y0 - 104] : [bx + 48, y0 - 19]; m.s = Math.min((y0 - top) * 1.08, W * 1.2);
      ground = A.water(W, H, 'proton', { seed: 47, light: [rx / W, m.py / H], bright: 0.06, crowd: 0, drift: [1, 0] });
      bake();
      if (!old || him.busy) him.at(m.home[0], m.home[1]); else him.at(him.x / old.W * W, him.y / old.H * H);
      S.proton.side(tall ? 'bottom' : 'left'); S.button.side(tall || low ? 'top' : 'right'); S.me.side(tall ? 'left' : 'top'); PICS.key = ''; ready = 0; if (!api.layer.hidden) heading();
    }
    /** a low window: the name of the place stands beside the hammer, not over it */
    function heading(off) { const c = api.layer.parentNode && api.layer.parentNode.querySelector('.trip-cap'); if (c) c.style.paddingLeft = !off && m && m.low ? (m.rx + 60) * m.px + 'px' : ''; }
    api.keep(k => (m && k === 'button' ? [{ x: m.dx - 15, y: m.y0 - 68, w: 30, h: 68 }, { x: m.rx - 34, y: m.y0 - m.RH, w: 72, h: m.RH }] : null));      // the count and the hammer: what it is about
    function bake() {
      const { W, H, y0, rx, bx, RH, py, PR, dx, x0, x1 } = m, w = x1 - x0;
      floor = new V6.Surface(W, H); back = new V6.Surface(W, H); fore = new V6.Surface(W, H);
      for (const x of [x0 + 14, x1 - 24]) for (let y = y0 + 8; y < H; y++) { floor.r(x - 1, y, 12, 1, INK); const k = (y - y0) / (H - y0 + 30); for (let i = 0; i < 10; i++) floor.p(x + i, y, k * 1.6 > at4(x + i, y) + 0.5 ? IRON[0] : IRON[i < 2 ? 2 : i > 7 ? 0 : 1]); }
      slab(floor, x0, y0, w, 11, IRON); floor.hl(x0, y0, w, STEEL[3]); floor.hl(x0, y0 + 1, w, STEEL[2]); hazard(floor, x0 + 1, y0 + 4, w - 2, 4); floor.hl(x0 + 1, y0 + 3, w - 2, INK); floor.hl(x0 + 1, y0 + 8, w - 2, INK);
      /* the frame of the hammer: two rails, a beam, a wheel for its rope */
      for (const x of [rx - 28, rx + 25]) { slab(back, x, y0 - RH, 4, RH, STEEL); slab(back, x - 6, y0 - 5, 16, 5, STEEL); }
      slab(back, rx - 34, y0 - RH - 1, 69, 7, IRON); for (let i = 0; i < 5; i++) back.r(rx - 30 + i * 15, y0 - RH + 1, 2, 2, STEEL[2]);
      back.ell(rx, y0 - RH - 5, 7, 7, INK); back.ell(rx, y0 - RH - 5, 6, 6, STEEL[1]); back.ell(rx, y0 - RH - 5, 4, 4, STEEL[0]); back.r(rx - 1, y0 - RH - 6, 2, 2, STEEL[3]);
      for (let y = y0 - RH - 5; y < y0 - 34; y++) back.p(rx + 33, y, PL[(y >> 1) & 1 ? 5 : 4]); back.line(rx + 6, y0 - RH - 9, rx + 33, y0 - RH - 5, PL[5]); slab(back, rx + 30, y0 - 36, 7, 4, STEEL);       // the rope, made fast on the right
      slab(back, rx - 24, py - PR - 17, 49, 4, IRON);
      /* the block it stands on, and the two arms that hold it */
      for (let j = 0; j < 16; j++) { const q = Math.round(j < 5 ? 21 : j < 11 ? 14 : 14 + (j - 10) * 2); fore.r(rx - q - 1, y0 - 16 + j, q * 2 + 3, 1, INK); fore.r(rx - q, y0 - 16 + j, q * 2 + 1, 1, STEEL[j < 1 ? 3 : j < 5 ? 1 : j < 11 ? 0 : 1]); if (j) { fore.r(rx - q, y0 - 16 + j, 2, 1, STEEL[2]); fore.p(rx + q, y0 - 16 + j, STEEL[0]); } } fore.hl(rx - 21, y0 - 17, 43, INK);
      for (const s of [-1, 1]) { const a = s < 0 ? rx - 24 : rx + PR + 1, l = 24 - PR; slab(fore, a, py - 2, l, 4, STEEL); slab(fore, s < 0 ? rx - PR - 3 : rx + PR, py - 6, 3, 12, IRON); }
      /* the count, on a pole; the box the button sits on */
      back.r(dx - 2, y0 - 46, 5, 46, INK); back.r(dx - 1, y0 - 46, 3, 46, STEEL[1]); back.vl(dx - 1, y0 - 46, 46, STEEL[3]); slab(back, dx - 6, y0 - 4, 13, 4, STEEL); slab(back, dx - 13, y0 - 66, 27, 21, IRON); back.r(dx - 11, y0 - 64, 23, 17, P.deep);
      slab(back, bx - 25, y0 - 25, 51, 25, IRON); hazard(back, bx - 24, y0 - 22, 49, 6); back.hl(bx - 24, y0 - 23, 49, INK); back.hl(bx - 24, y0 - 16, 49, INK); for (const x of [bx - 22, bx + 20]) for (const y of [y0 - 13, y0 - 5]) back.r(x, y, 2, 2, STEEL[1]);
      back.r(bx - 9, y0 - 12, 19, 2, INK); back.r(bx - 9, y0 - 8, 19, 2, INK);
      back.ell(bx, y0 - 27, 25, 5, INK); back.ell(bx, y0 - 27, 24, 4, STEEL[1]); back.ell(bx, y0 - 28, 23, 3, STEEL[2]); back.ell(bx, y0 - 27, 21, 3, INK);
      /* the light of the proton on the steel round it */
      for (let y = py - 34; y < y0; y++) for (const [x, o] of [[rx - 25, 1], [rx + 25, -1]]) if (Math.abs(y - py) / 34 < 1 - at4(x, y) * 0.8) back.p(x, y, Math.abs(y - py) < 12 ? FL[2] : FL[1]);
    }

    /* ------------------------------------------------------------ the haze
       its one electron: hardly ever here, and anywhere else */
    const EL = ramp(LN[6], TP.music[0], TP.music[1], TP.music[2]);
    function haze(g, t) {
      const n = Math.round(m.W * m.H / 260), f = Math.hypot(m.W, m.H) * 0.2;
      for (let i = 0; i < n; i++) { const q = (V6.motion ? t * 0.32 : 0.5) + hash(i, 1, 9), w = Math.floor(q), u = q - w, a = hash(i, w, 10) * TAU, r = -Math.log(1 - hash(i, w, 11) * 0.96) * f * 0.6 + 26, x = Math.round(m.rx + Math.cos(a) * r), y = Math.round(m.py + Math.sin(a) * r * 0.8), k = Math.sin(u * PI); if (k < 0.25) continue; const c = EL[k > 0.8 ? 3 : k > 0.55 ? 2 : 1]; if (i % 6 === 0) g.r(x, y, 2, 2, c); else g.p(x, y, c); }
    }

    /* ------------------------------------------------------ what a click does */
    const FX = {
      proton: { d: 1.5, still: 0.12 },
      me: { d: 1.8, still: 0.5, start() { him.act('look', 1.8); him.wobble(0.7); him.look(m.rx, m.py); }, end() { him.look(null); } }
    };
    function begin(k) {
      if (go || (fx && fx.k === k && V6.motion && fx.t < 0.4)) return;
      const again = !V6.motion && fx && fx.k === k; stop(); if (again) return;
      fx = { k, def: FX[k], t: 0, u: 0 }; if (fx.def.start) fx.def.start();
      api.play('proton.' + k); if (!V6.motion) fx.u = fx.def.still;
    }
    function stop() { if (!fx) return; const f = fx; fx = null; if (f.def.end) f.def.end(f); }
    /** the press. From here on there is only one way this ends */
    function press() {
      if (go) return; stop(); api.caption(null);
      go = { t: 0, from: [him.x, him.y], at: performance.now() }; him.hold(() => null, 'cheer'); him.facing = -1;
      if (!V6.motion) { api.play('micro.bang.still'); go.timer = setTimeout(() => away(false), STILL_MS); return; }
      api.play('proton.button');
    }
    /** to the lab. quick: somebody did not want to wait */
    function away(quick) {
      if (!go || go.done) return; go.done = true; clearTimeout(go.timer);
      setTimeout(() => { if (api.layer.hidden) return; blow(quick, { x: m.rx, y: m.y0, s: m.s, him: [him.x, him.y] }); }, 0);                 // not from inside a frame
    }
    /** a click or a key while it counts */
    const skip = () => { if (go && !go.done && performance.now() - go.at > 400) away(true); return true; };
    function think(dt) {
      if (wreck) return;
      if (was !== V6.motion) { was = V6.motion; stop(); if (go && !go.done) away(true); }
      if (fx && V6.motion) { fx.t += dt; fx.u = Math.min(1, fx.t / fx.def.d); if (fx.t >= fx.def.d) stop(); }
      if (!go && api.clock > 0.6 && ready < WAY.length && (api.clock > 0.6 + ready * 0.3 || !V6.motion)) { prepare(ready); ready++; }     // the pictures the film goes back through, one at a time, while nothing moves much
      if (!go || !V6.motion || go.done) return;
      const a = go.t; go.t += dt; const t = go.t, over = k => a < COUNT[k] && t >= COUNT[k];
      if (over('hop')) { him.wobble(1); him.act('look', 9); him.facing = -1; }
      if (over('hit')) him.wobble(0.5);
      if (over('lean')) him.act('hold', 9);
      if (over('gasp')) him.act('gasp', 9);
      if (t >= COUNT.end) { while (ready < WAY.length) prepare(ready++); away(false); }
    }
    const down = () => (go && V6.motion ? (go.t < COUNT.hop ? 0 : go.t < COUNT.hop + 0.06 ? 4 : go.t < COUNT.hop + 0.3 ? 7 : 6) : 0);
    function perch() {                                                                       // up, over, and onto it with everything he has
      const u = Math.min(1, go.t / COUNT.hop), x = lerp(go.from[0], m.bx, ease.inOutSine(u)), y1 = m.y0 - 43 - him.R + 3; if (u < 1) { him.x = x; him.y = lerp(go.from[1], y1, u * u) - Math.sin(u * PI) * 30; } else { him.x = m.bx + (go.t > COUNT.lean && go.t < COUNT.gasp ? -2 : 0); him.y = y1 + down(); }
      him.vx = him.vy = 0;
    }

    const H = A.shapes(api, [
      { S: S.button, has: (x, y) => (Math.abs(x - m.bx) < 27 && y > m.y0 - 26 && y < m.y0) || Math.hypot((x - m.bx) / 22, (y - m.y0 + 28) / 18) < 1 },
      { S: S.proton, has: (x, y) => Math.hypot(x - m.rx, y - m.py) < m.PR + 3 }
    ]);

    /* ------------------------------------------------------------ the frame */
    function count(g, t) {
      const c = go && V6.motion ? go.t : -1, n = c < 0 || c < COUNT.nine ? '10' : c < COUNT.one ? ' 9' : ' 1', x = m.dx - 9, y = m.y0 - 62;
      for (let i = 0; i < 2; i++) { const bits = SEVEN[n[i]] || 0; SEGS.forEach((s, k) => g.r(x + i * 11 + s[0], y + s[1], s[2], s[3], bits >> (6 - k) & 1 ? (c >= 0 ? FL[3] : RED[3]) : PL[1])); }
      void t;
    }
    function frame(g, t, dt) {
      think(dt); him.update(dt, t); if (go && V6.motion) perch();
      const { rx, bx, py, y0, PR } = m, c = go && V6.motion ? go.t : -1;
      ground.draw(g, t); haze(g, t);
      if (go && !V6.motion) { still(g); him.x = m.home[0]; him.y = m.home[1]; hide(); return; }
      if (wreck) { g.blit(floor, 0, 0); return; }
      glare(g, rx, py, 58 + (V6.motion ? 2 * Math.sin(t * 1.9) : 0) + (c > COUNT.hop ? 10 * seg(c, COUNT.hop, COUNT.let) : 0), 0.62);
      g.blit(floor, 0, 0); g.blit(back, 0, 0); count(g, t);
      /* the hammer waits, falls, and hops once */
      const top = y0 - m.RH + 14, rest = py - PR - 26 - 22, f = c < COUNT.let ? 0 : c < COUNT.hit ? Math.pow(seg(c, COUNT.let, COUNT.hit), 2) : 1, hop = c >= COUNT.hit ? Math.abs(Math.sin(seg(c, COUNT.hit, COUNT.hit + 0.24) * PI)) * 6 * (1 - seg(c, COUNT.hit, COUNT.hit + 0.24) * 0.5) : 0, hy = Math.round(lerp(top, rest, f) - hop);
      if (c < COUNT.let) for (let y = y0 - m.RH + 6; y < hy + 3; y++) g.p(rx, y, PL[(y >> 1) & 1 ? 5 : 4]);
      g.spr(CHISEL(), rx, py - PR - 1); g.r(rx - 6, py - PR - 17, 13, 5, INK); g.r(rx - 5, py - PR - 16, 11, 3, STEEL[1]); g.hl(rx - 5, py - PR - 16, 11, STEEL[3]);
      g.spr(HAMMER(), rx, hy);
      /* the proton does not mind */
      const poke = fx && fx.k === 'proton' ? fx.u : c > COUNT.hit ? seg(c, COUNT.hit, COUNT.hit + 0.5) : 1, q = (V6.motion ? Math.sin(poke * 19) : 1) * (1 - poke) * 2.2;
      if (S.proton.on) g.ell(rx, py, PR + 1, PR + 1, CREAM);
      fresh(g); orb(rx, py, 0, PR + q * 0.5, SLOT.fire, 1.5 + (V6.motion ? 0.25 * Math.sin(t * 2.3) : 0)); finish(g, 9, 0, 1);
      for (const [x, y] of PLUS) g.r(rx - 1 + x * 2, py - 1 + y * 2, 2, 2, RED[0]);
      if (fx && fx.k === 'proton') { const r = PR + 3 + 22 * out(fx.u, 2); for (let i = 0; i < 90; i++) { const x = Math.round(rx + Math.cos(i / 90 * TAU) * r), y = Math.round(py + Math.sin(i / 90 * TAU) * r); if (at4(x, y) > fx.u) g.p(x, y, FL[4]); } }
      g.blit(fore, 0, 0);
      if (c > COUNT.hit && c < COUNT.hit + 0.13) for (let i = 0; i < 9; i++) { const a = -PI * (0.05 + i / 9 * 0.95), r = 5 + (c - COUNT.hit) * 130 * (0.6 + hash(i, 1, 1) * 0.6); g.r(Math.round(rx + Math.cos(a) * r), Math.round(rest + 22 + Math.sin(a) * r * 0.6), 2, 1, i & 1 ? FL[5] : FL[3]); }
      /* the button, pushed down into its collar */
      const d = down(), s = DOME(), y = y0 - 27; if (S.button.on && !go) { g.ring(s, bx, y, CREAM); g.box(bx - 27, y0 - 27, 55, 28, CREAM, true); }
      g.push(0, 0, [0, 0, m.W, y + 2]); g.spr(s, bx, y + d); g.pop(); g.hl(bx - 20, y + 2, 41, STEEL[1]); g.hl(bx - 18, y + 3, 37, STEEL[2]);
      if (!go && V6.motion && t % 3.4 < 0.5) { const k = Math.floor((t % 3.4) / 0.1); g.r(bx - 13 + k * 5, y - 11 + (k > 2 ? k - 2 : 0), 2, 3, FL[5]); }                       // a glint runs over it
      him.draw(g, { outline: S.me.on ? CREAM : null });
      way.draw(g, t); if (go) hide(); else { seat(); H.frame(); }
    }
    /** motion off, after the press: the first of three pictures */
    function still(g) { glare(g, m.rx, m.y0 - m.s * 0.5, m.s * 0.95, 1); g.blit(floor, 0, 0); boom(g, CLOUD, 1.7, m.rx, m.y0, m.s); }
    const hide = () => { for (const k in S) S[k].seat(0, 0, 1, 1, false); };
    function seat() {
      S.proton.seat(m.rx, m.py, m.PR * 2 + 4, m.PR * 2 + 4); S.button.seat(m.bx, m.y0 - 22, 52, 44);
      const b = him.box(); S.me.seat(b.x, b.y, b.w, b.h, !him.hidden);
    }
    function pointer(e) {
      if (!m) return;
      if (go) { if (e.type === 'down') skip(); return; }
      if (H.pointer(e)) return;
      if (e.type !== 'down' || e.ui || (e.ev && e.ev.button)) return;
      him.look(e.x, e.y); him.goTo(e.x, e.y, () => him.look(null));
    }
    HOLD = { picture() { wreck = true; const p = N.travel.still('proton'); wreck = false; return p; } };
    return {
      layout, frame, pointer, esc: () => (go ? skip() : false), key: ev => (go ? skip() : him.key(ev)), keyup: ev => him.keyup(ev),
      enter() { fx = go = null; was = V6.motion; heading(); him.leave(); him.at(m.home[0], m.home[1]); him.facing = -1; },
      leave() { if (go) clearTimeout(go.timer); go = null; stop(); heading(true); H.clear(); him.leave(); },
      rect(to) { if (!m) return null; if (to === 'water') return way.rect(); return { x: m.rx - m.PR, y: m.py - m.PR, w: m.PR * 2, h: m.PR * 2 }; },
      _st: () => ({ m, him, fx, go, S, H, press, ready })
    };
  } });

  /* ==================================================== the way out, as pictures
     The film goes back through every place at once, so it needs a picture of each.
     N.travel.still() draws one (micro-travel.js), and builds a place nobody has seen. */
  const WAY = [['proton', null], ['water', 'proton'], ['mito', 'water'], ['cell', 'mito'], ['slide', 'cell']];
  const PICS = { key: '', at: [] }, STILL_MS = 1600;
  function prepare(i) {
    const key = V6.stage.W + 'x' + V6.stage.H; if (PICS.key !== key) { PICS.key = key; PICS.at = []; }
    if (PICS.at[i]) return PICS.at[i];
    const [id, to] = WAY[i], p = i ? N.travel && N.travel.still(id) : HOLD && HOLD.picture(); if (!p) return null;
    const r = to && p.rect(to); return (PICS.at[i] = { buf: p.buf, x: r ? r.x + r.w / 2 : 0, y: r ? r.y + r.h / 2 : 0, w: r ? Math.max(r.w, 8) : 0 });
  }

  /* ========================================================= the film
     seconds after the flash */
  const BEAT = { white: 0.1, clear: 0.42, back: 1.12, step: 0.42, close: 2.8, lab: 3.12, burst: 3.55, thin: 4.2, near: 4.35, bare: 4.9, lift: 5.25, blink: 6.1, cough: 6.6, far: 7.05, end: 7.4 };      // from lift + 0.24 to blink his clean face just stands there: that is the joke
  let pending = null;
  const NOWHERE = new V6.Surface(8, 8), PADS = {}, pad = (n, W, H) => (PADS[n] && PADS[n].W === W && PADS[n].H === H ? PADS[n] : (PADS[n] = new V6.Surface(W, H)));
  const lab = () => (V6.instance ? V6.instance('lab') : null);
  const jolt = (T, k) => (k <= 0 ? 0 : Math.round(k * (hash(Math.floor(T * 22), 1, 7) * 2 - 1)));

  const BANG = { ms: BEAT.end * 1000, open: 2, sound: 'micro.bang', draw(g, u, F) {
    const { W, H, S } = F, T = u * BEAT.end, b = g.buf, X = N.travel;
    if (!S.on) {
      S.on = true; if (X.alone) X.alone();
      S.p = WAY.map((_, i) => prepare(i)); const o = pending && pending.from || { x: W / 2, y: H * 0.8, s: H * 0.7, him: [W * 0.8, H * 0.6] }; S.s = o.s; S.him = o.him;
      S.at = [{ x: o.x, y: o.y - o.s * 0.45 }]; for (let i = 1; i < WAY.length; i++) S.at.push(S.p[i] ? { x: S.p[i].x, y: S.p[i].y } : { x: W / 2, y: H / 2 });
      S.far = Math.hypot(W, H) / 2 + 2; S.big = Math.min(H * 0.66, W * 0.98);
    }
    const age = T < BEAT.back ? T * 1.25 : BEAT.back * 1.25 + (T - BEAT.back) * 0.5;                      // the cloud's own clock: it is in no hurry once we go
    if (T < BEAT.lab) {
      const n = clamp((T - BEAT.back) / BEAT.step, 0, 3.999), i = T < BEAT.back ? 0 : 1 + (n | 0), k = T < BEAT.back ? 1 : seg(n - (n | 0), 0, 1), e = i ? mixAt(S.at[i - 1], S.at[i], soft(k)) : S.at[0];
      const s = i ? lerp(S.s, S.big, soft(Math.min(1, n))) : S.s, shut = seg(T, BEAT.close, BEAT.lab);
      const D = shut > 0 ? pad(1, W, H) : g, P1 = S.p[i], sh = T < BEAT.back ? 3.4 * (1 - T / BEAT.back) : 1.2, mx = jolt(T, sh), my = jolt(T + 5, sh);
      if (!i) { if (P1) shove(D.buf, P1.buf, W, H, mx, my, e.x, S.at[0].y + s * 0.45, T * 330, 16, 9 * (1 - T / 1.6)); else D.buf.fill(col(LN[0])); }
      else {
        /* the larger place comes down to its size round the smaller one, which goes into the cloud */
        const z0 = P1 ? clamp(W / P1.w, 3, 9) : 1, z = Math.pow(z0, 1 - k), q = z > 5 ? 4 : z > 3 ? 3 : z > 1.8 ? 2 : 1;
        if (P1) X.look(D.buf, P1.buf, W, H, z, P1.x, P1.y, X.hold(e.x, P1.x, z, W), X.hold(e.y, P1.y, z, H), q); else D.buf.fill(col(LN[0]));
        const O = S.p[i - 1], zo = z / z0; if (O && zo > 0.13) { const pd = pad(2, W, H); X.look(pd.buf, O.buf, W, H, zo, S.at[i - 1].x, i === 1 ? S.at[0].y : S.at[i - 1].y, e.x, e.y, 1, 0); melt(D, pd, e.x + (W / 2 - S.at[i - 1].x) * zo, e.y + (H / 2 - (i === 1 ? S.at[0].y : S.at[i - 1].y)) * zo, W * zo * lerp(0.95, 0.5, seg(k, 0, 0.13)), H * zo * lerp(0.95, 0.5, seg(k, 0, 0.13)), 1 - seg(k, 0.66, 0.96)); }
        const w = n - (n | 0); if (T < BEAT.close) front(D, e.x, e.y + s * 0.3, w * W * 0.75, w * W * 0.3, 1.1 - w, col(FL[4]));
      }
      const by = Math.min(H + s * 0.12, e.y + s * 0.45);
      if (shut <= 0) {
        glare(D, e.x, by - s * (T < 0.5 ? 0.25 : 0.55), s * lerp(1.5, 0.9, seg(T, 0, 1.4)), i ? 0.7 - 0.35 * seg(T, 1.2, 2.6) : 1.6 - 0.8 * seg(T, 0.3, 1.12));
        if (!i && P1) keep(D, P1.buf, W, H, mx, my, Math.round(S.at[0].y + s * 0.45));
        boom(D, CLOUD, age, e.x, by, s);
      }
      if (T < BEAT.back) { bits(g, S, T); tumble(g, S, T); if (T < 0.7) front(g, e.x, by, T * W * 1.5, T * W * 0.34, 1.25 - T * 1.7, WHITE); }
      if (T < BEAT.clear) { const k2 = seg(T, BEAT.white, BEAT.clear), w = LUT[7]; for (let y = 0, j = 0; y < H; y++) for (let x = 0; x < W; x++, j++) if (k2 <= 0 || X.mist(x, y) >= k2) b[j] = w; }      // the one flash
      if (shut <= 0) return;
      /* and all of that is in the round glass on the wall of the lab, and gets smaller */
      const d = F.dest || { x: W / 2 - 12, y: H / 2 - 12, w: 24, h: 24 }, p = { x: d.x + d.w / 2, y: d.y + d.h / 2 }, r0 = d.w / 2, kk = 1 - Math.pow(1 - shut, 2.2), r = S.far * Math.pow(r0 / S.far, kk), c = mixAt({ x: W / 2, y: H / 2 }, p, soft(Math.min(1, kk * 1.2))), half = Math.min(W, H) / 2, z = Math.min(1, r / half);      // z: the slide keeps its size until the glass is as small as it is, so there is always picture enough to fill the glass
      X.look(b, F.live(), W, H, r / r0, p.x, p.y, X.hold(c.x, p.x, r / r0, W), X.hold(c.y, p.y, r / r0, H), 1);
      const at = S.at[WAY.length - 1], gx = X.hold(c.x, p.x, r / r0, W), gy = X.hold(c.y, p.y, r / r0, H), s1 = S.big * z * Math.pow(1.62 * half / S.big, kk);
      glass(g, D.buf, 1 - seg(shut, 0.72, 1), gx, gy, r, age, s1, (at.x - W / 2) * z * (1 - kk), (at.y - H / 2) * z * (1 - kk) + s1 * 0.03 * (1 - kk));
      return;
    }

    /* ---------------------------------------------------------- in the lab */
    const I = lab(), Lo = I && I._lo && I._lo(), L = I && I._leo, cup = Lo ? { x: Lo.cup[0], y: Lo.cup[1] } : { x: W / 2, y: H * 0.6 }, tb = T - BEAT.burst, d = F.dest;
    if (tb > 0 && !S.lit) { S.lit = true; SOOT.start(); if (L) L.set('bang-sit'); }
    if (T > BEAT.lift && !S.up) { S.up = true; if (L) L.set('bang-lift'); }
    if (T > BEAT.lift + 0.24) SOOT.down = false;
    if (T > BEAT.blink && !S.wink) { S.wink = true; if (L) L.set('bang-blink'); }
    if (T > BEAT.cough && !S.hem) { S.hem = true; SOOT.cough(); if (L) L.set('bang-cough'); }
    if (V6.hot && V6.hot.arrow) V6.hot.arrow(NOWHERE, 0, 0, V6.t);                          // the things of the lab do not glint while he stands there: hot.js holds them back round a marker, so it is told of one
    const live = F.live(), A1 = pad(1, W, H);
    if (tb < 0) {                                                                             // nothing at all; and then the glass on the wall begins to tremble
      const q = seg(T, BEAT.burst - 0.16, BEAT.burst), mx = jolt(T, q * 1.3); shove(b, live, W, H, mx, 0, 0, 0, 0, 1, 0);
      if (d) glass(g, live, 0, d.x + d.w / 2 + mx, d.y + d.h / 2, d.w / 2, age, d.w / 2 * 1.62);
      return;
    }
    const sh = 5 * Math.exp(-tb * 2.6), near = soft(seg(T, BEAT.near, BEAT.bare)) * (1 - soft(seg(T, BEAT.far, BEAT.end - 0.02)));
    shove(A1.buf, live, W, H, jolt(T, sh), jolt(T + 3, sh), cup.x, cup.y, tb * 560, 18, 9 * Math.exp(-tb * 1.5));
    if (tb < 0.62) glare(A1, cup.x, cup.y - 30, 150 + 200 * tb, 1.5 * (1 - tb / 0.62));
    const thin = seg(T, BEAT.thin, BEAT.bare);
    if (thin < 1) {
      const ca = 0.12 + 1.35 * out(seg(tb, 0, 0.62), 1.7) + tb * 0.25;                          // up at once, and then it stands: all of it in the room, from the bench to the ceiling
      bank(A1, tb, thin, cup, W, H, 0);
      boom(A1, CLOUD, ca, cup.x, cup.y + 6, tall(cup), { wide: 0.8, thin });
      bank(A1, tb, thin, cup, W, H, 1);
      if (tb < 0.5) front(A1, cup.x, cup.y + 4, tb * W * 1.6, tb * W * 0.5, 1.2 - tb * 2.2, col(FL[5]));
    }
    if (near <= 0) { b.set(A1.buf); return; }
    /* closer: twice as large, his face in the middle of it */
    const z = Math.pow(2, near), hd = L ? L.head() : cup, fx = hd.x + 6, fy = hd.y + 13, tx = X.hold(lerp(fx, W * 0.46, near), fx, z, W), ty = X.hold(lerp(fy, H * 0.45, near), fy, z, H);
    X.look(b, A1.buf, W, H, z, fx, fy, tx, ty, 1);
  } };
  /** how tall it is in the lab: its cap stays under the keys at the top */
  const tall = cup => Math.max(76, (cup.y + 6 - (V6.ui.safe ? V6.ui.safe().top : 16)) * 1.06);
  const mixAt = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) });
  /** o, a small picture, in a soft round hole of g: k of it is still there */
  function melt(g, o, cx, cy, rx, ry, k) {
    const W = g.W, b = g.buf, s = o.buf;
    for (let y = Math.max(0, Math.floor(cy - ry)), ye = Math.min(g.H - 1, cy + ry); y <= ye; y++) for (let x = Math.max(0, Math.floor(cx - rx)), xe = Math.min(W - 1, cx + rx), j = y * W, dy = (y - cy) / ry; x <= xe; x++) { const c = s[j + x]; if (!c) continue; const dx = (x - cx) / rx, d = Math.sqrt(dx * dx + dy * dy); if (Math.min(1, (1 - d) * 2.8) * k > at4(x, y)) b[j + x] = c; }
  }
  /** what stands on the floor of the last place stays in front of the light: its rows from y0 down */
  function keep(g, src, W, H, mx, my, y0) { for (let y = Math.max(0, y0 + my); y < H; y++) for (let x = 0; x < W; x++) { const c = src[clamp(y - my, 0, H - 1) * W + clamp(x - mx, 0, W - 1)]; if (IRONS.has(c)) g.buf[y * W + x] = c; } }
  const IRONS = new Set([...IRON, ...STEEL, ...HAZ]);
  /** the round glass of the lab, with the slide in it (e of it: the lab has a picture of its own in there) and a very small cloud */
  function glass(g, src, e, x, y, r, age, s, ox, oy) {
    const W = g.W, H = g.H, b = g.buf, k = Math.max(1, Math.min(W, H) / 2 / r), dark = col(LN[0]);
    if (e > 0) {
      for (let j = Math.max(0, Math.ceil(y - r)), je = Math.min(H - 1, y + r); j <= je; j++) for (let i = Math.max(0, Math.ceil(x - r)), ie = Math.min(W - 1, x + r); i <= ie; i++) if ((i - x) * (i - x) + (j - y) * (j - y) <= r * r + r * 0.5 && at4(i, j) < e) { const Y = Math.round(H / 2 + (j - y) * k), X = Math.round(W / 2 + (i - x) * k); b[j * W + i] = Y < 0 || X < 0 || Y >= H || X >= W ? dark : src[Y * W + X]; }      // past the slide it is dark, as in any eyepiece
    }
    boom(g, CLOUD, age, x + (ox || 0), y + (oy || 0) + s * 0.42, s);
  }
  /** what flies: the hammer, the rails, the box; and the button, last seen going up */
  function bits(g, S, T) {
    const o = S.at[0], y0 = o.y + S.s * 0.45;
    for (const q of BITS) { const t = T - 0.12 - q.t; if (t <= 0) continue; const x = Math.round(o.x + Math.cos(q.a) * q.v * t * 1.3), y = Math.round(y0 - 16 + Math.sin(q.a) * q.v * t * 1.2 + 190 * t * t), f = Math.floor(t * 14 + q.t * 90) & 1; g.r(x, y, f ? q.w : q.h, f ? q.h : q.w, col(q.c)); }
    const t = T - 0.16; if (t > 0 && t < 0.95) { const k = 1 + t * 1.5, s = DOME(), x = o.x + 60 + t * 40, y = y0 - 30 - 330 * t + 210 * t * t; if (N.travel.stamp) N.travel.stamp(g, s, x, y, k); else g.spr(s, Math.round(x), Math.round(y)); }
  }
  let ME = null;
  /** and he, head over heels in his drop, out of the picture */
  function tumble(g, S, T) {
    const t = T - 0.2; if (t <= 0 || !S.him) return; if (!ME) ME = N.me({ R: 16 }); const L = ME.L, side = S.him[0] > g.W / 2 ? 1 : -1;
    ME.x = S.him[0] + side * t * 120; ME.y = S.him[1] - 290 * t + 60 * t * t; ME.vx = side * 60; ME.vy = -60; ME.facing = Math.floor(t * 9) & 1 ? 1 : -1; ME.hidden = false; if (L.action !== 'mi-gasp') L.set('mi-gasp'); L.update(0.033, V6.t); if (ME.y > -30) ME.draw(g);
  }
  /** the smoke that runs out along the bench and the floor: low, in soft rolls, and it thins. In two halves, `near` in front of the stem and the rest behind it */
  const ROLL = (function () { const R = rng(77), n = 34; return Array.from({ length: n }, (_, i) => ({ side: i & 1 ? 1 : -1, d: ((i >> 1) + 0.3 + R() * 0.6) / (n / 2), near: i % 4 < 2 ? 1 : 0, r: 0.55 + R() * R() * 0.95, h: R(), k: Array.from({ length: 7 }, () => { const a = -PI * (0.05 + 0.9 * R()), z = 0.35 + R() * 0.5; return [Math.cos(a) * 0.78, Math.sin(a) * 0.5, z, 0.42 + R() * 0.24]; }) })); })();
  function bank(g, tb, thin, cup, W, H, near) {
    fresh(g); const run = out(seg(tb, 0.04, 0.85), 2.2), rx = Math.min(W * 0.72, 215), big = Math.min(H * 0.1, W * 0.08, 21); if (run <= 0) return;
    for (const q of ROLL) {
      if (q.near !== near) continue;
      const d = q.d * run, low = 1 - q.d * 0.45, r = big * q.r * low * lerp(0.45, 1, run) * (1 - thin * 0.3 * q.h), x = cup.x + q.side * d * rx + Math.sin(tb * 1.6 + q.h * 6) * 2, y = cup.y + (near ? 6 + (8 + q.h * 20) * run : 6 - q.h * 5) - r * 0.35 - thin * 16 * (0.4 + q.h), hot = 1.2 * Math.exp(-tb / 0.2) + 0.5 * Math.exp(-tb / 0.8) * (1 - q.d) - 0.06, z = q.h * 6, form = 0.5 - q.d * 0.2 + (near ? 0.1 : -0.1);
      puff(x, y, z, r, hot, 1, form); for (const k of q.k) puff(x + k[0] * r, y + k[1] * r, z + k[2] * r * 0.6, r * k[3], hot - 0.1, 1, form);
    }
    finish(g, Math.max(6, big * 0.5), 0.6 * Math.exp(-tb / 0.8), 200, thin);
  }
  /** for somebody who would not wait: the smoke of it, and it is over */
  /* THE ROOM HOLDS ITS WINDOWS BACK. The Variations and the topic's panel (on a phone a sheet over half the lab) would lie over the
     cloud and over him. From the flash on they are there but not to be seen, until it is over; a sheet waits until the note about the
     new item has gone too, or until somebody touches or presses something */
  const page = document.documentElement; let veil = 0;
  { const s = document.createElement('style'); s.textContent = 'html[data-bang] #vars, html[data-bang] #panel { opacity: 0 !important; pointer-events: none !important; }'; document.head.appendChild(s); }
  function veiled(on) { clearInterval(veil); veil = 0; if (on) page.dataset.bang = ''; else if (page.dataset.bang !== undefined) { delete page.dataset.bang; const p = document.getElementById('panel'); if (p && !p.hidden && V6.motion) { p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); } } }
  const unveil = () => { removeEventListener('pointerdown', unveil, true); removeEventListener('keydown', unveil, true); veiled(false); };
  function unveilSoon() {
    const p = V6.ui.panel; if (!V6.motion || !(p && p.sheet && p.sheet()) || !(V6.secrets && V6.secrets._note)) { unveil(); return; }
    let n = 0, seen = false; addEventListener('pointerdown', unveil, true); addEventListener('keydown', unveil, true);
    clearInterval(veil); veil = setInterval(() => { n++; const up = V6.secrets._note(); if (up) seen = true; if (seen ? !up : n > 14 || n > 80) unveil(); }, 100);
  }
  const HASTE = { ms: 420, open: 2, sound: 'micro.bang.short', draw(g, u, F) { const b = g.buf, k = seg(u, 0.1, 1); for (let y = 0, i = 0; y < F.H; y++) for (let x = 0; x < F.W; x++, i++) if (N.travel.mist(x, y) >= k) b[i] = F.old[i]; } };

  /** it goes off */
  function blow(quick, from) {
    pending = { from }; veiled(true);
    if (V6.motion) N.film('proton>lab', quick ? HASTE : BANG);
    try { V6.go(Object.assign({ place: null }, V6.journeyOut.lab)); } finally { delete N._films['proton>lab']; }
    if (V6.motion && V6.ui.transitioning && V6.ui.transitioning()) return;
    pending = null; if (V6.state && V6.state.view === 'topics') SOOT.stills(); else unveil();
  }
  V6.on('transition', e => { if (pending && e.phase === 'end') { pending = null; SOOT.settle(); } });

  /* ==================================================== what is left of him */
  const SOOT = { on: false, t0: 0, down: false, hem: -9, still: null };
  const told = () => { if (V6.secrets && V6.secrets.find) V6.secrets.find('bang'); const w = N.words.proton && N.words.proton.after; if (w && V6.ui.say) V6.ui.say(w); };
  SOOT.start = () => { wrap(); SOOT.on = true; SOOT.t0 = V6.t; SOOT.down = true; SOOT.hem = -9; };
  SOOT.cough = () => { SOOT.hem = V6.t; };
  /** the film is over, or somebody ended it */
  SOOT.settle = () => { if (!V6.state || V6.state.view !== 'topics') { SOOT.on = false; unveil(); return; } if (!SOOT.on) { SOOT.start(); SOOT.t0 = V6.t - 1.2; } SOOT.down = false; told(); unveilSoon(); };
  /** motion off: the cloud in the lab for a moment, then he. */
  SOOT.stills = () => {
    SOOT.start(); SOOT.down = false; const I = lab(), st = I && I._st, had = st && st.inset; if (st) st.inset = false;
    const done = () => { if (!SOOT.still) return; clearTimeout(SOOT.still); SOOT.still = null; removeEventListener('pointerdown', done, true); removeEventListener('keydown', done, true); if (st && had !== undefined) st.inset = true; told(); unveil(); };
    SOOT.still = setTimeout(done, STILL_MS); setTimeout(() => { if (SOOT.still) { addEventListener('pointerdown', done, true); addEventListener('keydown', done, true); } }, 50);
  };
  V6.on('route', s => { if (SOOT.on && !(s && s.view === 'topics' && s.topic === 'research')) { if (SOOT.still) { clearTimeout(SOOT.still); SOOT.still = null; } SOOT.on = false; unveil(); } });

  /* his poses for it: room-lab.js has him on the same stool, the same numbers */
  if (V6.leo.defineAction) {
    const LEGS = { ln: [[-1, -8], [4, -8], [4, -5]], lf: [[1, -8], [6, -8], [6, -5]], thighs: 1, sit: 1 }, BASE = Object.assign({ b: [0, 4], hip: 4, lean: 0, h: [-1, -1], an: [[2, 3], [6, 3]], af: [[1, 3], [4, 3]] }, LEGS), q = (d, o) => Object.assign({ d }, BASE, o);
    V6.leo.defineAction('bang-sit', { loop: true, still: 0, frames: [q(4000, {})] });
    V6.leo.defineAction('bang-lift', { loop: false, then: 'bang-sit', still: 0, frames: [q(90, { af: [[4, 1], [6, -3]] }), q(130, { af: [[5, -1], [4, -6]] }), q(180, { af: [[5, -2], [4, -9]] }), q(110, { af: [[4, 1], [6, -3]] }), q(200, {})] });
    V6.leo.defineAction('bang-blink', { loop: false, then: 'bang-sit', still: 0, frames: [q(90, { ey: 'c' }), q(150, {}), q(90, { ey: 'c' }), q(500, {})] });
    V6.leo.defineAction('bang-cough', { loop: false, then: 'bang-sit', still: 0, frames: [q(80, { h: [-1, 0], ey: 'h' }), q(150, { lean: 1, h: [0, 1], ey: 'c', mouth: 'open' }), q(90, { h: [-1, 0], ey: 'h' }), q(130, { lean: 1, h: [0, 1], ey: 'c', mouth: 'open' }), q(400, {})] });
  }

  /* ---- his face and hair, over the drawing of him that the lab makes itself */
  const SKIN_TO = ramp(INK, SL[0], SL[1], SL[2]), COAT = new Set(ramp(SL[6], SL[7], SL[8], SL[9], P.white)), SMUTS = [[-4, 20, 2.3], [1, 23, 1.6], [-5, 26, 1.8], [2, 28, 2.4], [-1, 31, 1.5]], GOGC = new Set(ramp(...TP.research, P.white)), GOG = V6.sprite(['ttttt.ttt.', 'tLlltttLlt', 'tll..tl..t', '.ttt..ttt.'], { t: TP.research[1], L: P.white, l: LY[3] });
  const TUFTS = [[-7, 7, -6, -4, 4], [-6, 4, -4, -8, 4], [-2, 2, -3, -9, 4], [1, 2, 1, -11, 4], [4, 3, 4, -9, 4], [6, 5, 6, -6, 4], [7, 8, 6, -1, 3]];
  function tufts() {
    const C = ramp(V6.leo.colours().hair), s = new V6.Surface(38, 26), ox = 19, oy = 15; s.ax = ox; s.ay = oy;
    for (const [bx, by, dx, dy, w] of TUFTS) for (let k = 0; k <= 1; k += 0.04) { const n = Math.max(1, Math.round(w * (1 - k))), x = Math.round(ox + bx + dx * k * k * 0.7 + dx * k * 0.3 - n / 2), y = Math.round(oy + by + dy * k); s.r(x, y, n, 1, C[1]); s.p(x, y, C[2]); if (n > 2) s.p(x + n - 1, y, C[0]); }
    return V6.outlined(s, INK);
  }
  const tuft = () => A.memo('bang-tufts' + V6.leo.code, tufts);
  function wrap() {
    const I = lab(), L = I && I._leo; if (!L || L.sooty) return; L.sooty = true;
    const draw = L.draw; L.draw = function (g, o) { if (SOOT.on) sheets(g, false); draw.call(L, g, o); if (SOOT.on) grime(g, L); };
  }
  function grime(g, L) {
    const D = L.drawn, h = L.head(), f = L.facing > 0 ? 1 : -1, t = V6.t - SOOT.t0, W = g.W, b = g.buf; if (!D || !D.spr) return;
    const skin = ramp(V6.leo.colours().skin), hair = col(V6.leo.colours().hair[1]), ox = Math.round(h.x), oy = Math.round(h.y), gx = ox - (f > 0 ? 3 : 6), gy = oy + 7, s = D.spr.buf, w = D.spr.W;
    for (let j = 0; j < D.spr.H; j++) for (let i = 0; i < w; i++) {
      const c = s[j * w + i]; if (!c) continue; const x = D.x + i, y = D.y + j; if (x < 0 || y < 0 || x >= W || y >= g.H) continue;
      const k = skin.indexOf(c >>> 0), face = y < oy + 19;
      if (k >= 0) {
        const u = f > 0 ? x - gx : 9 - (x - gx), v = y - gy, lens = v >= 0 && v < 4 && (u >= 0 && u < 5 && !(u === 0 && (v === 0 || v === 3)) || u === 5 && v === 1 || u > 5 && u < 10 && !(u === 9 && (v === 0 || v === 3)));
        if (face && !SOOT.down && lens) continue;                                                        // where the goggles were he is still clean
        if (face || hash(x - ox, y - oy, 3) > 0.35) b[y * W + x] = SKIN_TO[k];
      }
      else if (face && GOGC.has(c >>> 0) && y < gy + 1 && SOOT.down) b[y * W + x] = hair;
      else if (!face && COAT.has(c >>> 0)) { let q = 0; for (const e of SMUTS) q = Math.max(q, 1.5 - Math.hypot(x - ox - e[0] * f, y - oy - e[1]) / e[2]); if (q > at4(x, y)) b[y * W + x] = col(q > 1.05 ? SL[2] : SL[4]); }                             // and his coat
    }
    g.spr(tuft(), ox, oy, { flip: f < 0 });
    if (SOOT.down) g.blit(GOG, gx, gy, { flip: f < 0 });
    /* a wisp or two off the top of him, for as long as anybody would believe it */
    if (V6.motion && t > 0.9 && t < 26) for (let i = 0; i < 2; i++) {
      const a = t * 0.3 + i * 0.5, u = a % 1, life = clamp(1 - (t - 9) / 16, 0, 1); if (hash(i, Math.floor(a), 4) > life) continue;
      const x0 = ox + [1, -5][i], y0 = oy - 12, top = Math.min(1, u * 2.2) * 30, tail = Math.max(0, u * 2.2 - 1) * 26;           // one thin line that curls, lets go of him, and is gone
      for (let v = tail; v < top; v++) { const k = v / 30, x = Math.round(x0 + Math.sin(v * 0.27 - t * 2.4 + i * 2) * (0.6 + k * 3.4) + k * 3), y = Math.round(y0 - v), w = k < 0.35 ? 1 : 2; if ((1.25 - k * 0.9) * (1.35 - u * 0.75) > at4(x, y)) { g.p(x, y, col(SL[6])); if (w > 1) g.p(x + 1, y, col(SL[5])); } }
    }
    const hem = V6.t - SOOT.hem; if (hem >= 0.08 && hem < 1.3) for (let i = 0; i < 14; i++) {
      const late = i % 2 ? 0.24 : 0, k = (hem - 0.08 - late) / 0.75, h1 = hash(i, 1, 8), h2 = hash(i, 2, 8); if (k < 0 || k > 1) continue;
      const go = 1 - (1 - k) * (1 - k), r = (1.6 + h2 * 2.2) * Math.sin(Math.min(1, k * 1.4 + 0.25) * PI * 0.62), x = ox + f * (8 + go * 25 * (0.35 + h1 * 0.65)), y = oy + 14 + (h2 - 0.5) * 15 * go - k * 7;
      for (let v = -4; v <= 4; v++) for (let q = -4; q <= 4; q++) if (q * q + v * v <= r * r && 1.35 - k * 1.3 > at4(Math.round(x) + q, Math.round(y) + v)) g.p(Math.round(x) + q, Math.round(y) + v, col(v < -r * 0.3 ? SL[2] : SL[1]));
    }
    sheets(g, true);
    if (SOOT.still) { const I = lab(), Lo = I && I._lo(); if (Lo) { glare(g, Lo.cup[0], Lo.cup[1] - 50, 120, 0.9); boom(g, CLOUD, 1.5, Lo.cup[0], Lo.cup[1] + 6, tall({ y: Lo.cup[1] }), { wide: 0.8 }); } }
  }

  /* ---- paper: his notes, up with the smoke and slowly down again. Some stay on the floor */
  const PAPER = [0, 1, 2, 3, 4].map(k => () => A.memo('bang-paper' + k, () => {
    const s = new V6.Surface(12, 12), h = [7, 5, 2, 4, 6][k], sk = [0, 1, 2, -2, -1][k]; for (let y = 0; y < h; y++) { const x = 3 + Math.round(sk * (y / h - 0.5) * 1.6); s.r(x, 3 + y, 6, 1, k === 2 ? SL[8] : y < h / 2 ? SL[9] : SL[8]); if (y > 0 && y < h - 1 && y & 1 && k !== 2) s.hl(x + 1, 3 + y, y & 2 ? 3 : 4, SL[6]); }
    s.ax = 6; s.ay = 6; return V6.outlined(s, SL[2]);
  }));
  const SHEETS = (function () { const R = rng(19); return Array.from({ length: 13 }, (_, i) => ({ x: (i + R()) / 13, y: ((i * 5) % 13 + R()) / 13, v: 15 + R() * 9, a: R() * 6.3, w: 1.5 + R() * 0.8, far: i % 3 === 1 })); })();
  function sheets(g, front2) {
    const I = lab(), Lo = I && I._lo(), L = I && I._leo; if (!Lo || !L) return; const t = V6.motion ? V6.t - SOOT.t0 : 99, floorY = L.y + 9, deep = Math.min(26, g.H - floorY - 6), wide = Math.min(g.W, 300), xm = clamp(Lo.cup[0], wide * 0.4, g.W);
    if (t < 0.7) return;
    for (const q of SHEETS) {
      if (q.far === front2) continue; const y0 = lerp(-46, floorY * 0.62, q.y), end = floorY + (front2 ? 0.35 + q.a / 9.7 : q.a / 14) * deep, y = Math.min(end, y0 + (t - 0.7) * q.v), rest = y >= end, u = Math.min(t, (end - y0) / q.v + 0.7), x = xm + (q.x - 0.42) * wide + Math.sin(u * q.w + q.a) * 11; if (y < -8 || x < -8 || x > g.W + 8) continue;
      if (rest && q.v > 20) continue;
      g.spr(PAPER[rest ? 2 : [0, 1, 2, 3, 4, 3, 2, 1][Math.floor((u * q.w + q.a) / TAU * 8 + 80) & 7]](), Math.round(x), Math.round(y));
    }
  }
  N.bang = { cloud: boom, CLOUD, BEAT, COUNT, SOOT, prepare, film: BANG, haste: HASTE };
})();
