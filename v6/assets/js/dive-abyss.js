'use strict';
/* v6 · dive-abyss.js: the animals from 4,000 to 6,000 m (round eight). No day comes
   down here: what there is to see is what the lamp finds, and what glows.

     casper    4,290 m   a ghost-white octopus on the left sill. It looks at him; he makes a
                         face, and it makes a better one
     tripod    4,650 m   the tripod fish on its three long fin rays, on the right sill; tipped
                         over, it drifts off with its stilts gone soft, and sets itself down again
     bigfin    5,200 m   the bigfin squid: arms held out like elbows, and then threads, down and
                         down out of the frame. They are strings (a wave runs along them); touch
                         one, and it touches back
     cucumber  5,900 m   the swimming sea cucumber: a wine-red veil that rows; touched, it lights
                         up and slips out of its own glowing skin
     seapig    6,000 m   a herd of sea pigs on the lip of the trench, all facing the current;
                         turned, they turn one after another, and the last one the wrong way round

   What an animal is: dive-scene.js, "An animal". All of these are drawn by hand from numbers
   (chains, round forms, strings) on a pad, outlined, and stamped; sizes follow the frame a little.
   A thing that lies on the pad faces right and is turned round when it is stamped.
   Facts: REFERENCES.md, "Round eight: the ocean". Colours: palette.js only. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.dive || !V6.dive.water || !V6.dive.animal) return;
  const N = V6.dive, WA = N.water, { col, clamp, lerp, hash, approach } = V6, P = V6.PAL, TAU = Math.PI * 2, DEG = Math.PI / 180;
  const SL = P.slate, PL = P.plum, FL = P.flame, TP = P.topic, LY = P.ladder.day;
  const ramp = (...a) => Uint32Array.from(a.map(c => col(c))), INK = col(P.ink), DEEP = col(P.deep), WHITE = col(P.white), GLINT = col(LY[5]);
  const B16 = Float32Array.from(V6.BAYER, v => v / 16), bay = (x, y) => B16[(x & 3) | ((y & 3) << 2)];
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  /** toward a value; at once when motion is off */
  const to = (cur, want, rate, dt) => (V6.motion ? approach(cur, want, rate, dt) : want);
  /** a track of an act: time, value, time, value ... eased between */
  function track(K, a) { if (a <= K[0]) return K[1]; for (let i = 2; i < K.length; i += 2) if (a < K[i]) { const k = (a - K[i - 2]) / (K[i] - K[i - 2]); return lerp(K[i - 1], K[i + 1], k * k * (3 - 2 * k)); } return K[K.length - 1]; }

  /* --------------------------------------------------------------- the pad */
  const PW = 220, PH = 190, OX = 110, OY = 120, B = new Uint32Array(PW * PH);
  let ux0 = PW, uy0 = PH, ux1 = -1, uy1 = -1;
  function wipe() { for (let y = uy0; y <= uy1; y++) B.fill(0, y * PW + ux0, y * PW + ux1 + 1); ux0 = PW; uy0 = PH; ux1 = -1; uy1 = -1; }
  function dot(x, y, c) {
    x = Math.round(x) + OX; y = Math.round(y) + OY; if (x < 1 || y < 1 || x > PW - 2 || y > PH - 2) return;
    B[y * PW + x] = c; if (x < ux0) ux0 = x; if (x > ux1) ux1 = x; if (y < uy0) uy0 = y; if (y > uy1) uy1 = y;
  }
  const on = (x, y) => B[(Math.round(y) + OY) * PW + Math.round(x) + OX];
  function disc(x, y, r, c) {
    if (r < 0.6) { dot(x, y, c); return; }
    for (let j = Math.ceil(y - r); j <= y + r; j++) { const h = Math.sqrt(Math.max(0, r * r - (j - y) * (j - y))); for (let i = Math.ceil(x - h); i <= x + h; i++) dot(i, j, c); }
  }
  /** what is on the pad, onto g at (x, y), with a line of ink round it. f -1: turned round */
  function stamp(g, x, y, f, ink) {
    ink = ink === undefined ? INK : ink; x = Math.round(x); y = Math.round(y);
    for (let j = uy0 - 1; j <= uy1 + 1; j++) for (let i = ux0 - 1, o = j * PW + i; i <= ux1 + 1; i++, o++) {
      const c = B[o]; if (c) g.p(x + f * (i - OX), y + j - OY, c);
      else if (ink && (B[o - 1] || B[o + 1] || B[o - PW] || B[o + PW])) g.p(x + f * (i - OX), y + j - OY, ink);
    }
  }
  /* a chain: points and half widths, shared by whoever draws one next */
  const CX = new Float32Array(400), CY = new Float32Array(400), CR = new Float32Array(400);
  /** a round, lit limb along the chain; C: shade, body, light, shine (or fewer); edge: a line round it where it lies over something */
  function limb(n, C, lx, edge) {
    const m = C.length;
    if (edge) for (let i = 0; i < n; i++) { const r = CR[i] + 1; for (let j = Math.ceil(-r); j <= r; j++) for (let q = Math.ceil(-r); q <= r; q++) if (q * q + j * j <= r * r && on(CX[i] + q, CY[i] + j)) dot(CX[i] + q, CY[i] + j, edge); }
    for (let q = 0; q < m; q++) {
      const k = q * 0.62;
      for (let i = 0; i < n; i++) { const r = CR[i] - k; if (q && r < 0.45) continue; disc(CX[i] + (lx || 0) * k * 0.5, CY[i] - k * 0.62, r, C[q]); }
    }
  }
  /** a line one pixel wide through the chain, without doubled corners: fn(x, y, i) puts each pixel */
  function wire(n, fn) {
    let ax = 1e6, ay = 0, bx = 1e6, by = 0, bi = 0;
    for (let i = 1; i < n; i++) {
      const dx = CX[i] - CX[i - 1], dy = CY[i] - CY[i - 1], s = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 1.5));
      for (let q = i === 1 ? 0 : 1; q <= s; q++) {
        const x = Math.round(CX[i - 1] + dx * q / s), y = Math.round(CY[i - 1] + dy * q / s);
        if (x === bx && y === by) continue;
        if (bx < 1e6) { if (ax < 1e6 && Math.abs(x - ax) === 1 && Math.abs(y - ay) === 1) { bx = x; by = y; bi = i; continue; } fn(bx, by, bi); }
        ax = bx; ay = by; bx = x; by = y; bi = i;
      }
    }
    if (bx < 1e6) fn(bx, by, n - 1);
  }
  /* round forms that run into each other: x, y, z, half width, half height, half depth, turned by */
  const Q = new Float32Array(16 * 7), LIT = { x: 0.34, y: -0.74, z: 0.58 };
  const part = (i, x, y, z, rx, ry, rz, a) => { i *= 7; Q[i] = x; Q[i + 1] = y; Q[i + 2] = z; Q[i + 3] = rx; Q[i + 4] = ry; Q[i + 5] = rz; Q[i + 6] = a || 0; };
  /** n of them as one body in the colours C: base + gain x light; thin: how much lighter its edge is (see-through skin) */
  function clay(n, C, base, gain, thin, soft) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const top = C.length - 1;
    for (let i = 0; i < n * 7; i += 7) { const r = Q[i + 6] ? Math.max(Q[i + 3], Q[i + 4]) : 0, w = r || Q[i + 3], h = r || Q[i + 4]; x0 = Math.min(x0, Q[i] - w); x1 = Math.max(x1, Q[i] + w); y0 = Math.min(y0, Q[i + 1] - h); y1 = Math.max(y1, Q[i + 1] + h); }
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
      let nx = 0, ny = 0, nz = 0, sum = 0;
      for (let i = 0; i < n * 7; i += 7) {
        let dx = x - Q[i], dy = y - Q[i + 1]; const a = Q[i + 6];
        let c = 1, s = 0; if (a) { c = Math.cos(a); s = Math.sin(a); const q = dx * c + dy * s; dy = dy * c - dx * s; dx = q; }
        const u = dx / Q[i + 3], v = dy / Q[i + 4], q = 1 - u * u - v * v; if (q <= 0) continue;
        const z = Math.sqrt(q), w = Math.exp((z * Q[i + 5] + Q[i + 2]) * (soft || 0.5)) * Math.min(1, z * 4), ex = u / Q[i + 3], ey = v / Q[i + 4], ez = z / Q[i + 5], l = w / Math.sqrt(ex * ex + ey * ey + ez * ez);
        nx += (ex * c - ey * s) * l; ny += (ex * s + ey * c) * l; nz += ez * l; sum += w;
      }
      if (!sum) continue;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, e = nz / l;
      const v = base + gain * (nx * LIT.x + ny * LIT.y + nz * LIT.z) / l + (thin || 0) * Math.pow(1 - e, 1.4) + (bay(x + 64, y + 64) - 0.5) * 0.34;
      dot(x, y, C[v < 0 ? 0 : v > top ? top : v | 0]);
    }
  }
  /** the lamp's light, scattered: a thing beside the submarine is seen whole; from afar it stays a shape in the dark */
  const seen = (api, near, x, y, r, k) => { if (near > 0.02) api.lit(x, y, r, k * smooth(0, 0.75, near)); };
  /** the second drawing, for the cream line, is on an empty surface */
  const second = (g, x, y) => !g.get(clamp(x, 0, g.W - 1), clamp(y, 0, g.H - 1));
  /** is any of it in the frame? up and down: how far it reaches from its home */
  const inside = (g, y, up, down) => y + down > 0 && y - up < g.H;
  /** a puff of fine mud: u 0..1 of its life */
  const MUD = ramp(PL[3], PL[4], PL[5], PL[6]), SILT = ramp(PL[0], PL[1], PL[2], PL[3], PL[4], PL[5]);
  function puff(g, x, y, u, r, seed) {
    if (u <= 0 || u >= 1) return;
    const R = r * (0.35 + 0.65 * Math.sqrt(u)), k = (1 - u) * 1.1;
    for (let j = -Math.ceil(R); j <= 1; j++) for (let i = -Math.ceil(R * 1.3); i <= R * 1.3; i++) {
      const d = Math.sqrt(i * i / 1.7 + j * j) / R, n = WA.vn((x + i) / 3 + seed * 7, (y + j) / 2.6 + u * 2); if (d >= 1) continue;
      if ((1 - d) * 1.3 * k + (n - 0.5) * 0.7 > bay(x + i, y + j) * 0.9 + 0.1) g.p(x + i, y + j, MUD[clamp(Math.floor(n * 2 + (1 - d) * 1.6 + (j < -R * 0.4 ? 0.6 : 0)), 0, 3)]);
    }
  }

  /** a long body along the chain (n points, head first): CU half width toward its back, CR toward its belly. tone(s, v): a colour
      for s 0..1 along it and v -1 (back) .. 1 (belly) */
  const CU = new Float32Array(400);
  function flank(n, tone) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < n; i++) { const r = Math.max(CU[i], CR[i]) + 1; x0 = Math.min(x0, CX[i] - r); x1 = Math.max(x1, CX[i] + r); y0 = Math.min(y0, CY[i] - r); y1 = Math.max(y1, CY[i] + r); }
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
      let bd = 1e9, bs = 0, bv = 0;
      for (let i = 0; i < n - 1; i++) {
        const ex = CX[i + 1] - CX[i], ey = CY[i + 1] - CY[i], l = ex * ex + ey * ey || 1, q = clamp(((x - CX[i]) * ex + (y - CY[i]) * ey) / l, 0, 1), dx = x - CX[i] - ex * q, dy = y - CY[i] - ey * q, d = dx * dx + dy * dy;
        if (d < bd) { bd = d; bs = i + q; bv = ex * dy - ey * dx; }
      }
      const i = Math.min(n - 2, bs | 0), q = bs - i, d = Math.sqrt(bd), back = bv > 0, w = back ? lerp(CU[i], CU[i + 1], q) : lerp(CR[i], CR[i + 1], q);
      if (d <= w) dot(x, y, tone(bs / (n - 1), (back ? -1 : 1) * d / w));
    }
  }
  /** a fin: a fan of rays from the line a-b, turning from angle r0 to r1 (radians, up is positive), len(k) long at k 0..1 */
  function fin(ax, ay, bx, by, r0, r1, len, skin, ray, rays) {
    const m = 40;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i <= m; i++) {
      const k = i / m; if (pass && i % Math.round(m / rays)) continue;
      const r = lerp(r0, r1, k), c = Math.cos(r), q = -Math.sin(r), l = len(k), x = lerp(ax, bx, k), y = lerp(ay, by, k);
      for (let d = 0; d <= l; d += 0.6) dot(x + c * d, y + q * d, pass ? ray : skin);
    }
  }

  const EYE = ramp(SL[5], SL[7], SL[8]);

  /* =========================================================== casper, 4,290 m */
  const GHOST = ramp(TP.music[1], TP.music[2], TP.music[3], P.white, LY[5]), GHOSTB = ramp(TP.music[0], TP.music[1], TP.music[2], TP.music[3]), GHOSTA = ramp(TP.music[1], TP.music[2], TP.music[3], P.white);
  /* the face it makes: a squeeze, up with the arms, one eye huge, then the other */
  const CF = { d: 3, sq: [0, 0, 0.12, 0, 0.42, 1, 0.56, 1, 0.72, -0.2, 0.9, 0, 2.1, 0, 2.35, 0.5, 2.7, 0], up: [0.5, 0, 0.74, 1.15, 0.9, 1, 2.05, 1, 2.4, 0], tilt: [0.5, 0, 0.8, 1, 1.25, 1, 1.45, -1, 1.95, -1, 2.3, 0],
    l: [0, 1, 0.08, 1.25, 0.2, 1.2, 0.42, 0.3, 0.56, 0.3, 0.72, 1.6, 1.25, 1.6, 1.4, 0.12, 1.95, 0.12, 2.15, 0, 2.3, 0, 2.5, 1], r: [0, 1, 0.08, 1.25, 0.2, 1.2, 0.42, 0.3, 0.56, 0.3, 0.72, 0.12, 1.25, 0.12, 1.4, 1.6, 1.95, 1.6, 2.15, 0, 2.3, 0, 2.5, 1], blow: [0.7, 0, 0.8, 1, 1.9, 1, 2.05, 0] };
  /* arms: side, root x, root y, how steep it starts, length, half width, how far it curls, in front */
  const CARMS = [[-1, -9, -5, -30, 33, 2.7, 300, 0], [1, 9, -5, -26, 31, 2.7, 290, 0], [-1, -3, -4, -50, 24, 2.8, 330, 0], [1, -1, -4, -60, 22, 2.8, 340, 1], [-1, -4, -4, -40, 21, 2.9, 360, 1], [1, 7, -4, -34, 21, 2.9, 330, 1]];
  N.animal('casper', { from: 3900, to: 4700, at: 4290, len: 60, lane: 'floor', on: 'sillL', x: 0.74, make(api) {
    let near = 0, a = -1, held = false, gx = 1, gy = 0, wide = 0, blinkT = 2, lid = 0, clock = 0;
    const p = { sq: 0, up: 0, tilt: 0, l: 1, r: 1, blow: 0 }, fit = clamp((api.lane.x1 - api.lane.x0) / 78, 0.74, 1), ox = Math.round(Math.min(0, (api.lane.x1 - api.lane.x0) * 0.26 + 2 - 27 * fit));      // no arm over the edge
    function arm(A, t, i) {
      const [s, bx, by, st, len, r0, curl] = A, up = i < 2 ? clamp(p.up * 1.2 - i * 0.12, 0, 1.05) : 0, n = Math.round(len * fit + up * 6), wob = Math.sin(t * 0.8 + i * 2.1);
      let x = bx * (1 + p.sq * 0.12) + s * up * 5, y = by - p.up * 3;
      for (let k = 0; k <= n; k++) {
        const u = k / n, c = Math.max(0, (u - 0.46) / 0.54);
        const lie = lerp(st, 4, smooth(0, 0.4, u)) + Math.sin(t * 1.1 - u * 4 + i * 1.7) * 7 * u + (curl + wob * 60) * Math.pow(c, 1.5);
        const rise = lerp(8, 92 - i * 5, smooth(0.16, 0.5, u)) - 260 * Math.pow(Math.max(0, (u - 0.66) / 0.34), 1.3) + Math.sin(t * 10 - u * 5 + i * 1.4) * 15 * u;
        const h = lerp(lie, rise, up) * DEG; CR[k] = lerp(r0, 0.7, Math.pow(u, 0.8));
        if (k) { x += Math.cos(h) * s; y -= Math.sin(h); }
        if (y > -CR[k] + 0.4) y = -CR[k] + 0.4;
        CX[k] = x; CY[k] = y;
      }
      return n + 1;
    }
    function eye(x, y, w, k, far) {
      const h = Math.round(clamp(6 * k, 1, 9)), W = Math.round(w * (k > 1.2 ? 1.25 : 1)), rx = W / 2, ry = h / 2, C = GHOST;
      if (k < 0.22) { for (let i = 0; i < W; i++) dot(x - rx + 0.5 + i, y + (i === 0 || i === W - 1 ? 0 : 1), DEEP); return; }
      for (let j = -1; j <= h; j++) for (let i = -1; i <= W; i++) {
        const u = (i + 0.5 - rx) / (rx + 0.1), v = (j + 0.5 - ry) / (ry + 0.1), d = u * u + v * v, X = x - rx + i + 0.5, Y = y - ry + j + 0.5;
        if (d <= 1) dot(X, Y, DEEP); else if (d < 2.1 && on(X, Y)) dot(X, Y, j < ry ? C[2] : C[1]);
      }
      /* the light in it is what looks: it goes where he goes */
      if (h > 3) { const q = clamp(gx * 1.4, -1, 1), lx = Math.round(x + q * (rx - 1.8)), ly = Math.round(y - ry + 1.4 + (gy > 0.3 ? 1.4 : 0)); dot(lx, ly, GLINT); if (!far || k > 1.2) dot(lx + 1, ly, GLINT); if (h > 4) dot(lx, ly + 1, GLINT); if (k > 1.2) dot(lx + 1, ly + 1, GLINT); dot(x - q * (rx - 1.6), y + ry - 1.6, col(TP.music[1])); }
    }
    return {
      update(dt, t, close) {
        near = close;
        clock += dt;
        const d = Math.hypot(api.sub.x, api.sub.y) || 1; gx = to(gx, api.sub.x / d, 5, dt); gy = to(gy, (api.sub.y + 14) / d, 5, dt); wide = to(wide, near > 0.5 ? 1 : 0, 3, dt);
        if (a >= 0) { a += dt; if (a > CF.d || !V6.motion) a = -1; }
        if (V6.motion) held = false;
        const q = held ? 1.1 : a < 0 ? 9 : a;
        for (const k in p) p[k] = to(p[k], track(CF[k], q), 22, dt);
        blinkT -= dt; if (blinkT < 0) blinkT = 2.6 + hash(Math.floor(clock), 4, 1) * 3.4; lid = a < 0 && blinkT < 0.16 ? 1 : 0;
      },
      draw(g, x, y, t) {
        if (!inside(g, y, 60, 12)) return;
        seen(api, near, ox + 2, -20, 70, 0.68); x += ox;
        const f = api.dir, br = Math.sin(t * 1.5) * 0.7, k = 0.9 + fit * 0.1, sq = p.sq, up = p.up, tl = p.tilt, hx = 4 + tl * 2.2, hy = -13 - up * 4 + sq * 3.4;
        wipe();
        for (let i = 0; i < 3; i++) limb(arm(CARMS[i], t, i), i < 2 && up > 0.4 ? GHOSTA : GHOSTB, 0.4);
        part(0, (-8 + tl * 3 + up * 2) * k, -21 - up * 6 + sq * 5 - br * 0.6, 0, 12.6 + sq * 1.6 - up + br * 0.6, 12 - sq * 3 + up * 2 + br, 10, -0.35 - tl * 0.12);
        part(1, hx, hy, 3, 10.4 + sq, 8.6 - sq * 1.6 + up, 8, 0);
        part(2, 0, -4.6 - up * 1.5, 0, 12.5 * k + sq, 5 + up * 1.5, 6, 0);
        clay(3, GHOST, 1.75, 2.1, 0.5, 0.32);
        for (let i = 3; i < 6; i++) { const n = arm(CARMS[i], t, i); limb(n, GHOSTA, 0.4, GHOST[0]); for (let q = Math.round(n * 0.42); q < n - 2; q += 3) dot(CX[q], CY[q] + (q < n * 0.6 ? 0.6 : 0), GHOST[1]); }
        const e = 1 + wide * 0.12, L = lid ? 0 : p.l * e, R = lid ? 0 : p.r * e;
        eye(hx - 3, hy - 1.5, 6, L, false); eye(hx + 6.5, hy - 2, 5, R, true);
        /* the funnel it breathes through: good for a rude noise */
        const b = p.blow, sx = hx + 4, sy = hy + 6;
        if (b > 0.05) { const w = Math.sin(t * 34) > 0 ? 0.7 : 0, n = Math.round(4 + b * 4); for (let q = 0; q <= n; q++) { CX[q] = sx + q; CY[q] = sy - q * 0.1; CR[q] = q < n - 2 ? 1.9 : 2.5 + w; } limb(n + 1, GHOSTA, 0.4, GHOST[0]); disc(sx + n, sy - 0.6, 1.2 + w * 0.6, DEEP); }
        stamp(g, x, y, f);
        if (b > 0.3) for (let i = 0; i < 9; i++) { const u = ((t * 2.1 + i / 9) % 1), X = x + f * (sx + 11 + u * 24), Y = y + sy + Math.sin(i * 2.4 + t * 9) * u * 6 - u * 2; if (u < 0.85) g.p(X, Y, MUD[u < 0.4 ? 3 : 2]); if (u < 0.5) g.p(X + f, Y, MUD[2]); }
      },
      box: () => ({ x: ox, y: -16 - p.up * 5, w: Math.round(54 * fit), h: 34 + Math.round(p.up * 12) }),
      act() { api.play('animal.casper'); if (V6.motion) a = a > 0.5 && a < 2 ? 0.3 : 0; else held = !held; }
    };
  } });

  /* ====================================================== the tripod fish, 4,650 m */
  const TF = ramp(P.deep, SL[0], SL[1], SL[2], SL[3], SL[4], SL[6]), RAY = ramp(SL[4], SL[5], SL[6], SL[7], SL[8]);
  const TU = [1.4, 3.1, 4.4, 5.2, 5.5, 5.2, 4.6, 3.9, 3.2, 2.6, 2.1, 1.8, 1.7], TB = [1.6, 3.2, 4.2, 4.7, 4.7, 4.3, 3.7, 3.1, 2.6, 2.1, 1.8, 1.6, 1.6];
  /* tipped: it rocks on its stilts, more each time; goes; its stilts turn to string; round it comes, feels for the mud, stands */
  const TT = { d: 3.5, tilt: [0, 0, 0.12, 0.17, 0.38, -0.2, 0.66, 0.27, 0.98, -0.42, 1.3, -0.9, 1.5, -0.9, 2, 0], free: [0.98, 0, 1.3, 1, 2.5, 1, 2.92, 0], soft: [1.02, 0, 1.3, 1, 2.5, 1, 2.84, 0],
    x: [1, 8, 1.5, 24, 2, 22, 2.5, 4, 2.9, 0], y: [1, 4, 1.4, 8, 1.95, -14, 2.5, -9, 2.9, 0], turn: [1, -0.5, 1.4, -0.75, 1.9, 0.5, 2.3, 0.25, 2.8, 0], swim: [1.1, 0, 1.4, 1, 2.4, 1, 2.8, 0], dip: [2.86, 0, 2.98, 3.4, 3.12, -1.4, 3.26, 1, 3.4, 0] };
  N.animal('tripod', { from: 4250, to: 5050, at: 4650, len: 70, lane: 'floor', on: 'sillR', x: 0.3, make(api) {
    let near = 0, a = -1, held = false, feel = 0;
    const tall = clamp(api.lo.fh * 0.36, 23, 36), LEN = Math.round(clamp((api.lane.x1 - api.lane.x0) * 0.68, 38, 46)), F = [15, 5, -27].map(x => Math.round(x * LEN / 46)), FX = new Float32Array(3), FY = new Float32Array(3), AX = new Float32Array(3), AY = new Float32Array(3), M = 13, SX = new Float32Array(M), SY = new Float32Array(M), p = { x: 0, y: 0 };
    F.forEach((x, i) => { FX[i] = x; });
    const SI = N.sill ? N.sill.make(api, 'sillR', 0.3, SILT) : null, UP = SI ? N.sill.UP : 0;                 // it stands higher than its ledge, over the red mark of his depth
    /** the body's line for this moment, and the three places the stilts grow from */
    function pose(t) {
      const q = held ? 0.98 : a, still = q < 0, tilt = still ? Math.sin(t * 0.8) * 0.03 : track(TT.tilt, q), free = still ? 0 : track(TT.free, q), dip = still ? Math.sin(t * 0.8 + 1) * 0.6 : track(TT.dip, q), c = Math.cos(tilt), s = Math.sin(tilt);
      /* standing: it turns about its feet; free: it goes where it likes */
      const px = -4, x0 = px + 4 * c - tall * s, y0 = -4 * s - tall * c, x = lerp(x0, still ? 0 : track(TT.x, q), free), y = lerp(y0 + dip, -tall + (still ? 0 : track(TT.y, q)), free);
      const th = lerp(-tilt * 0.9, still ? 0 : track(TT.turn, q), free), sw = still ? 0 : track(TT.swim, q), C = Math.cos(th), S = Math.sin(th);
      p.x = x; p.y = y;
      for (let i = 0; i < M; i++) { const u = i / (M - 1), lx = LEN * (0.5 - u), ly = Math.sin(u * 5 - t * 11) * sw * (0.6 + u * 2.6) + (1 - sw) * (Math.sin(t * 0.7 - u * 3) * 0.7 * u - 1.4 * Math.sin(u * 3.1)); SX[i] = x + lx * C + ly * S; SY[i] = y - lx * S + ly * C; }
      AX[0] = SX[5]; AY[0] = SY[5] + 3; AX[1] = SX[5] + 2; AY[1] = SY[5] + 2; AX[2] = SX[M - 1] - 1; AY[2] = SY[M - 1] + 2;
      return q;
    }
    const soft = () => (held || a < 0 ? 0 : track(TT.soft, a));
    return {
      update(dt, t, close) {
        near = close;
        if (a >= 0) { a += dt; if (a > TT.d || !V6.motion) a = -1; }
        if (V6.motion) held = false;
        feel = to(feel, near, 2.5, dt);
        pose(t);
        const w = soft();
        for (let i = 0; i < 3; i++) {
          /* a foot that stands, stands; one that trails follows late */
          const tx = lerp(F[i], AX[i] - 12 - i * 3, w), ty = lerp(0, Math.min(-1, AY[i] + 24 - i * 3), w);
          FX[i] = to(FX[i], tx, w > 0.02 ? 6 : 26, dt); FY[i] = to(FY[i], ty, w > 0.02 ? 6 : 26, dt);
        }
      },
      draw(g, x, y, t) {
        const f = api.dir, q = pose(t), w = soft(), put = (C, n) => (X, Y, i) => g.p(x + f * X, y + Y, C[Math.min(C.length - 1, (i / n * C.length) | 0)]);
        if (!inside(g, y, 97, 14)) return;
        if (SI && !second(g, x, y - tall - 30)) g.blit(SI.s, x + SI.x, y + SI.y);
        y -= UP; seen(api, near, f * 2, -tall - 2 - UP, 78, 0.72);
        const stilt = i => {
          const n = 14, bow = i === 2 ? -3 : 3;
          for (let k = 0; k <= n; k++) { const u = k / n; CX[k] = lerp(AX[i], FX[i], u) + Math.sin(u * Math.PI) * bow * (1 - w) + Math.sin(u * 7 - t * 9 + i) * 2.4 * u * w; CY[k] = lerp(AY[i], FY[i], Math.pow(u, 1 - 0.12 * (1 - w))) + Math.sin(u * Math.PI) * 6 * w; }
          for (const d of [-1, 1]) wire(n + 1, (X, Y) => g.p(x + f * (X + d), y + Y, INK));
          wire(n + 1, put(i === 1 ? [RAY[0], RAY[1], RAY[1], RAY[2]] : [RAY[1], RAY[2], RAY[3], RAY[4]], n + 1));
          const X = Math.round(FX[i]), Y = Math.round(FY[i]); if (w < 0.5) { g.p(x + f * (X - 1), y + Y, RAY[2]); g.p(x + f * (X + 1), y + Y, RAY[2]); g.p(x + f * X, y + Y - 1, RAY[4]); }
        };
        stilt(1);
        wipe();
        const at = (s, v) => { const i = clamp(s * (M - 1), 0, M - 1.01), k = i | 0, r = i - k, dx = SX[k + 1] - SX[k], dy = SY[k + 1] - SY[k], l = Math.hypot(dx, dy) || 1, h = v < 0 ? lerp(TU[k], TU[k + 1], r) : lerp(TB[k], TB[k + 1], r); return [lerp(SX[k], SX[k + 1], r) - dy / l * h * v, lerp(SY[k], SY[k + 1], r) + dx / l * h * v * -1]; };
        const back = (s0, s1) => Math.atan2(-(SY[s1] - SY[s0]), SX[s1] - SX[s0]);
        /* fins behind: tail, back, belly */
        const e = back(M - 3, M - 1), fl = Math.sin(t * (w > 0.1 ? 11 : 1.4) - 5) * (0.06 + w * 0.3), X9 = SX[M - 1], Y9 = SY[M - 1];
        fin(X9, Y9 - 1.4, X9, Y9 + 1.4, e - 0.72 + fl, e + 0.72 + fl, k => 10.5 - 5 * Math.sin(k * Math.PI), TF[3], TF[5], 8);
        const m = back(5, 7);
        { const A = at(0.44, -0.8), Z = at(0.58, -0.8); fin(A[0], A[1], Z[0], Z[1], m - 1.25, m - 0.62, k => 10 - k * 5, TF[3], TF[5], 5); }
        { const A = at(0.66, 0.8), Z = at(0.78, 0.8); fin(A[0], A[1], Z[0], Z[1], m + 1.0, m + 0.5, k => 6.5 - k * 3, TF[3], TF[5], 4); }
        for (let i = 0; i < M; i++) { CX[i] = SX[i]; CY[i] = SY[i]; CU[i] = TU[i]; CR[i] = TB[i]; }
        flank(M, (s, v) => (v < -0.7 ? TF[s < 0.05 ? 4 : 6] : v < -0.38 ? TF[4] : v < 0.12 ? TF[3] : v < 0.6 ? TF[2] : v < 0.84 ? TF[1] : TF[3]));
        /* its face: a long mouth, the jaw a little in front, an eye it hardly uses, the gill */
        const gape = q > 0 && w > 0.1 ? 1 : 0;
        for (let s = 0; s < 0.17; s += 0.012) { const A = at(s, 0.18 + s * 1.6); dot(A[0], A[1], TF[0]); if (gape && s < 0.09) dot(A[0], A[1] + 1, TF[0]); }
        { const A = at(0, 0.6); dot(A[0] + 1, A[1], TF[6]); dot(A[0] + 1, A[1] + 1, TF[5]); const I = at(0.15, -0.36), X = Math.round(I[0]), Y = Math.round(I[1]); disc(X + 0.5, Y - 0.5, 1.9, RAY[2]); for (const [i, j] of [[0, 0], [1, 0], [0, -1]]) dot(X + i, Y + j, DEEP); dot(X + 1, Y - 1, RAY[4]); }
        for (let v = -0.55; v < 0.7; v += 0.1) { const A = at(0.265 - v * v * 0.03, v); dot(A[0], A[1], TF[1]); dot(A[0] - 1, A[1], TF[v < 0 ? 5 : 4]); }
        for (let s = 0.32; s < 0.95; s += 0.03) { const A = at(s, -0.12); dot(A[0], A[1], TF[(s * 33 | 0) % 2 ? 4 : 3]); }
        stamp(g, x, y, f);
        stilt(0); stilt(2);
        /* the feelers: the fins behind its head, held up in the current like hands */
        const R = at(0.29, -0.45), hd = back(4, 2), fret = q < 0 ? 0 : smooth(0.05, 0.9, q) * (1 - smooth(2.6, 3, q));
        for (let i = 0; i < 7; i++) {
          const n = 12, l = 24 - Math.abs(i - 2.5) * 1.5, r0 = hd + (128 - i * 17 - feel * 20 + w * 34) * DEG; let X = R[0] - i * 0.3, Y = R[1];
          for (let k = 0; k <= n; k++) { const u = k / n, r = r0 + (Math.sin(t * 1.3 - u * 2.2 - i * 0.55) * 9 + feel * Math.sin(t * 5 - u * 3 - i) * 5) * DEG * u - u * u * 0.35 + fret * Math.sin(t * 13 - u * 4 - i * 0.9) * 0.34; CX[k] = X; CY[k] = Y; X += Math.cos(r) * l / n; Y -= Math.sin(r) * l / n; }
          wire(n + 1, put(i % 2 ? [RAY[1], RAY[2], RAY[3], RAY[4]] : [RAY[0], RAY[1], RAY[2], RAY[3]], n + 1));
        }
        if (a > 2.86) for (let i = 0; i < 3; i++) puff(g, x + f * F[i], y, (a - 2.86 - i * 0.03) / 0.62, 7, i + 3);
      },
      box: () => ({ x: api.dir * p.x, y: p.y + 12 - UP, w: LEN + 12, h: tall + 28 }),
      act() { api.play('animal.tripod'); if (V6.motion) a = a > 0.1 && a < 2.9 ? a : 0; else held = !held; }
    };
  } });

  /* ====================================================== the bigfin squid, 5,200 m
     Every thread is a string: hung from an elbow, loose at its end, one length of px between
     two points. What moves above comes down it late, a touch runs along it. */
  const BF = ramp(TP.shared[0], TP.shared[1], TP.shared[2], TP.shared[3], FL[5]), BFIN = ramp(P.flameDeep, TP.shared[0], TP.shared[1], TP.shared[2], TP.shared[3]), THR = ramp(TP.shared[3], TP.shared[3], TP.shared[2], TP.shared[2], TP.shared[1]), THB = ramp(TP.shared[2], TP.shared[1], TP.shared[1], TP.shared[0], TP.shared[0]);
  /* touched: the thread is plucked, the wave runs up, all of them shoot in; it stares; then one comes out and taps the glass */
  const BT = { d: 4.2, cut: [0.42, 1, 0.78, 0.3, 1.5, 0.3, 3.6, 1], lift: [0.4, 0, 0.8, -9, 1.6, -7, 3.4, 0], flap: [0.35, 0, 0.6, 1, 1.1, 1, 1.6, 0], eye: [0.1, 1, 0.3, 1.45, 1.5, 1.45, 1.62, 0, 1.72, 1.2, 3, 1], spread: [0.4, 0, 0.75, -0.28, 1.5, -0.25, 2.4, 0], reach: [1.55, 0, 2.15, 1, 2.75, 1, 3.4, 0] };
  N.animal('bigfin', { from: 4500, to: 6200, at: 5200, len: 260, lane: 'left', x: 0.5, big: true, side: 'top', make(api) {
    const DY = 5, wide = api.lane.x1 - api.lane.x0, rx = clamp(wide * 0.33, 24, 48), HOME = (api.lane.x0 + api.lane.x1) / 2, ledge = -api.W / 2 + 84 * clamp(api.W / 320, 0.5, 1.55) + 13, K = wide > 90 ? 10 : 8;
    let near = 0, a = -1, held = false, eye = 1, gx = 1, gy = 0, stare = 0, blink = 3, clock = 0, pluck = 0, tense = 0;
    const S = []; for (let i = 0; i < K; i++) {
      const w = (i + 0.5 + (api.rand() - 0.5) * 0.35) / K * TAU, far = Math.sin(w) < 0, ex = Math.cos(w) * rx, x = HOME + ex, room = x < ledge ? 1858 - N.y(5200) : 236;             // over the bank they end above the herd
      const len = Math.round(Math.min(room, 236) * (0.8 + 0.2 * api.rand())), n = Math.ceil(len / DY) + 1;
      S.push({ w, far, len, n, ex, X: new Float32Array(n).fill(ex), V: new Float32Array(n), ey: 0, tone: api.rand() });
    }
    const near1 = S.reduce((b, s) => (!s.far && s.ex > b.ex ? s : b), { ex: -1e9 });
    /** where an arm's elbow is: held out level, a little up, and never quite still */
    function elbow(s, t) {
      const q = 1 + 0.035 * Math.sin(t * 0.7 + s.w * 2) + (a < 0 && !held ? 0 : track(BT.spread, held ? 1 : a)); s.ex = Math.cos(s.w) * rx * q; s.ey = 1 + Math.sin(s.w) * 7 + Math.sin(t * 0.9 + s.w * 3) * 1.6 - (1 - Math.abs(Math.cos(s.w))) * 3;
    }
    function step(dt, t) {
      for (const s of S) {
        const X = s.X, V = s.V, n = s.n, c2 = Math.pow(lerp(58, 150, tense) / DY, 2), top = s.ex;
        for (let k = 1; k < n; k++) {
          const b = k < n - 1 ? X[k + 1] : X[k], T = 1.1 - 0.6 * k / n, y = s.ey + k * DY;
          let f = (X[k - 1] - 2 * X[k] + b) * c2 * T - V[k] * 1.5 + (WA.vn(y / 44 - t * 0.3, 3 + s.w * 0.4) - 0.5) * 58 * Math.min(1, k / 9);
          /* where he passes, they lean toward him */
          const d = (y - api.sub.y) / 30; if (d > -1 && d < 1 && Math.abs(api.sub.x) < 130) f += (1 - d * d) * (near1 === s ? 34 : 15) * stare;
          V[k] += f * dt;
        }
        X[0] = top; for (let k = 1; k < n; k++) X[k] += V[k] * dt;
      }
    }
    for (const s of S) { elbow(s, 0); for (let k = 0; k < s.n; k++) s.X[k] = s.ex + Math.sin(k * 0.13 + s.w * 0.7) * 9 * Math.min(1, k / 12) - Math.sin(s.w * 0.7) * 3 * Math.min(1, k / 12) + Math.sin(k * 0.31 + s.w) * 1.4; }
    const down = () => clamp(api.sub.y, -20, 190);
    return {
      update(dt, t, close) {
        near = close;
        clock += dt; if (a >= 0) { a += dt; if (a > BT.d || !V6.motion) a = -1; }
        if (V6.motion) held = false;
        const dx = api.sub.x, dy = api.sub.y, d = Math.hypot(dx, dy) || 1; gx = to(gx, dx / d, 4, dt); gy = to(gy, dy / d, 4, dt); stare = to(stare, d < 190 ? 1 : 0, 1.5, dt);
        blink -= dt; if (blink < 0) blink = 5 + hash(Math.floor(clock), 9, 1) * 5;
        eye = to(eye, held ? 1.45 : a >= 0 ? track(BT.eye, a) : blink < 0.22 ? 0 : 1, 26, dt);
        tense = to(tense, a >= 0 && a < 1.5 ? 1 : 0, a >= 0 ? 12 : 1, dt);
        for (const s of S) elbow(s, t);
        if (dt > 0) {
          if (pluck > 0) { pluck -= dt; const k = clamp(Math.round((dy - near1.ey) / DY), 3, near1.n - 3); for (let q = -2; q <= 2; q++) near1.V[k + q] += 900 * dt * (3 - Math.abs(q)); }
          const h = Math.min(dt, 0.05) / 4; for (let q = 0; q < 4; q++) step(h, t);
        }
      },
      draw(g, x, y, t) {
        const q = held ? 1.2 : a, act = q >= 0, cut = act ? track(BT.cut, q) : 1, lift = act ? track(BT.lift, q) : 0, flap = act ? track(BT.flap, q) : 0, reach = act && !held ? track(BT.reach, q) : 0;
        const bob = Math.round(Math.sin(t * 0.55) * 1.6 + lift), Y0 = y + bob, sy = api.sub.y;
        if (!inside(g, y, 70, 260)) return;
        seen(api, near, 4, -20, 84, 0.74); if (sy > 40 && sy < 330) api.lit(api.sub.x * 0.55, sy, 66, 0.5 * smooth(40, 90, sy));
        const thread = s => {
          const n = Math.max(3, Math.round(s.n * cut)), C = s.far ? THB : THR; let touch = reach > 0 && s === near1 ? reach : 0;
          CX[0] = s.ex; CY[0] = s.ey;
          for (let k = 1; k < n; k++) { const u = k / (n - 1), curl = (1 - cut) * Math.sin(k * 1.25 - t * 6 + s.w * 3) * 5 * Math.min(1, u * 3); CX[k] = s.X[k] + curl; CY[k] = s.ey + k * DY * (cut < 1 ? lerp(0.8, 1, cut) : 1);
            if (touch) { const gxx = api.sub.x - 15, gyy = sy - 8 - bob, tap = Math.max(0, Math.sin((q - 2.1) * 10)) * (q > 2.1 && q < 2.75 ? 5 : 0), v = u * u * (3 - 2 * u), tx = lerp(s.ex, gxx - tap, v), ty = lerp(s.ey, gyy, v) + Math.sin(u * Math.PI) * 26; CX[k] = lerp(CX[k], tx, touch); CY[k] = lerp(CY[k], ty, touch); } }
          const end = n - 1;
          wire(n, (X, Y, i) => {
            const u = i / end; if (!touch && u > 0.55 && cut > 0.9 && ((Y + 400) % (u > 0.82 ? 3 : 2) === 0) && u > 0.68) return;                                   // it thins out until there is nothing left of it
            g.p(x + X, Y0 + Y, C[Math.min(4, (u * 4.6) | 0)]);
          });
          if (touch > 0.5) { g.p(x + CX[end], Y0 + CY[end], GLINT); }
        };
        const armOf = s => {
          const n = 16, sx = Math.cos(s.w) * 4, sy0 = 6 + Math.sin(s.w) * 2;
          for (let k = 0; k <= n; k++) { const u = k / n, c = 1 - u; CX[k] = c * c * sx + 2 * c * u * (s.ex * 0.62) + u * u * s.ex; CY[k] = c * c * sy0 + 2 * c * u * (s.ey - 7) + u * u * s.ey; CR[k] = lerp(1.7, 0.9, u); }
          if (Math.abs(s.ex) < 8) for (let k = 0; k <= n; k++) CR[k] = lerp(1.6, 0.6, k / n);
          limb(n + 1, s.far ? [BF[0], BF[1]] : [BF[1], BF[2], BF[3]], 0, s.far ? 0 : BF[0]);
          disc(CX[n], CY[n], 1.2, s.far ? BF[1] : BF[2]); dot(CX[n], CY[n] - 1, s.far ? BF[2] : BF[3]);
        };
        const line = second(g, x, y);                                                                     // the cream line goes round the animal, not down its threads
        if (!line) for (const s of S) if (s.far) thread(s);
        wipe();
        for (const s of S) if (s.far) armOf(s);
        /* the two fins, like a heart; a wave goes down them */
        for (let j = 0; j < 38; j++) {
          const v = j / 37, Y = -50 + j; let x0 = 0, x1;
          if (v < 0.2) { const h = Math.sqrt(1 - Math.pow((0.2 - v) / 0.2, 2)); x0 = Math.max(0, 10.5 - 11 * h); x1 = 10.5 + 11.5 * h; } else { const k = (v - 0.2) / 0.8; x1 = 22 * Math.pow(Math.max(0, 1 - Math.pow(k, 1.7)), 0.8) + 2.5; }
          for (const d of [-1, 1]) {
            const w = t * 1.7 + flap * q * 9 - v * 3.4 + (d > 0 ? 0.35 : 0), sw = 0.84 + 0.16 * Math.sin(w) - flap * 0.18 * (1 + Math.sin(w)), e = x1 * sw, dip = -Math.cos(w) * 1.7;
            for (let i = Math.round(x0 * sw); i <= e; i++) {
              const u = i / x1, rim = e - i, fold = Math.sin(w - u * 2.2), rib = (i * 2 + j) % 7 === 0 ? -0.6 : 0;
              const c = BFIN[clamp(Math.floor(2.15 + fold * 0.95 + (rim < 1.3 ? 1.3 : 0) + (v < 0.12 ? 0.6 : 0) - (u < 0.3 ? 0.7 : 0) + rib + (bay(i, j) - 0.5) * 0.3), 0, 4)], z = Y + Math.round(dip * u); dot(d * i, z, c); if (j < 37) dot(d * i, z + 1, c);
            }
          }
        }
        /* the body, with what is inside showing; the head */
        part(0, 0, -27, 2, 6.2, 19, 5, 0); part(1, 0, -5, 3, 7.4, 8, 6, 0); part(2, 0, 4, 1, 5.4, 4, 4, 0);
        clay(3, BF, 1.55, 1.9, 0.9, 0.5);
        for (let j = -38; j < -14; j++) { const w = 2.6 * Math.sqrt(1 - Math.pow((j + 26) / 13, 2) || 0); for (let i = -Math.round(w); i <= w; i++) dot(i, j, i < 0 || j < -35 ? BF[1] : BF[0]); }
        dot(-1, -42, BF[4]); dot(-2, -41, BF[4]); dot(-3, -34, BF[4]);
        for (const s of S) if (!s.far) armOf(s);
        /* it has two eyes, and both of them are for him */
        for (const d of [-1, 1]) {
          const ex = d * 6, ey = -5, o = eye, h = 3.4 * Math.min(1.25, o);
          disc(ex, ey, 4.3, BF[1]);
          if (o < 0.25) { for (let i = -3; i <= 3; i++) dot(ex + i, ey + (Math.abs(i) < 2 ? 1 : 0), BF[0]); continue; }
          /* as it is, all pupil; startled, the white of it shows */
          const big = smooth(1.12, 1.35, o);
          for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const m = i * i / 12.5 + j * j / (h * h); if (m <= 1.02) dot(ex + i, ey + j, m > 0.66 ? EYE[j > 0 ? 1 : 0] : big > 0.4 ? EYE[2] : DEEP); }
          const lx = Math.round(gx * 1.4), ly = Math.round(gy * 1.2); if (big > 0.4) disc(ex + lx, ey + ly, 1.1, DEEP); dot(ex + lx, ey + ly - 1, GLINT); if (big <= 0.4) { dot(ex + lx + 1, ey + ly - 1, GLINT); dot(ex + lx, ey + ly, EYE[2]); dot(ex - lx, ey + 2, EYE[0]); }
        }
        stamp(g, x, Y0, 1);
        if (!line) for (const s of S) if (!s.far) thread(s);
      },
      box() { const h = clamp(api.lo.fh * 0.62, 60, 120), s = down(); return { x: 0, y: clamp(s + 8, h / 2 - 52, 150 - h / 2), w: Math.round(rx * 2 + 8), h: Math.round(h) }; },
      act() { api.play('animal.bigfin'); if (!V6.motion) { held = !held; return; } pluck = 0.07; a = a > 0.42 && a < 3.2 ? 0.42 : a >= 0 && a <= 0.42 ? a : 0; }
    };
  } });

  /* ============================================== the swimming sea cucumber, 5,900 m
     A see-through bag with its gut on show, feelers at the mouth, and a sail: webbed fingers that
     row it upward, a quick stroke and a slow way back, the tips late. Its light is in its skin. */
  const WINE = ramp(P.flameDeep, TP.shared[0], FL[0], TP.shared[1], TP.shared[2], TP.shared[3]), LV = new Map([[WINE[0], 1], [WINE[1], 1], [WINE[2], 2], [WINE[3], 3], [WINE[4], 4], [WINE[5], 5], [col(FL[5]), 5]]);
  const COLD = ramp(TP.rink[0], TP.rink[1], TP.rink[2], TP.rink[3], LY[5]);
  const GUT = [7, -11, 4, -4, 2, 4, -1, 12, -6, 15, -9, 9, -7, 1, -3, -4, 1, -1, 3, 7, 3, 14, 0, 20, -5, 23];
  const KT = { d: 5, dx: [1.3, 0, 2, 12, 2.7, 13, 4.6, 0], dy: [0.05, 0, 0.3, 3, 1.25, 2, 2.1, -44, 2.7, -48, 4.8, 0], fast: [0, 1, 0.2, 1.4, 1.3, 1.6, 1.45, 3.2, 2.5, 2.6, 3.2, 1], tuck: [0, 0, 0.14, 1, 0.8, 0.35, 1.2, 1, 1.42, -0.3, 1.9, 0], hot: [0, 0, 0.02, 1, 1.34, 1, 1.75, 0] };
  N.animal('cucumber', { from: 5300, to: 6700, at: 5900, len: 100, lane: 'right', x: 0.5, get side() { return V6.screen && V6.screen.H > V6.screen.W ? 'top' : 'bottom'; }, make(api) {
    const R = 11, M = 12, RX = new Float32Array(R * (M + 1)), RY = new Float32Array(R * (M + 1)), small = api.W < 240, ox = !small ? 0 : api.lo.tall ? -3 : -6, oy = !small ? -12 : api.lo.tall ? -29 : -20, high = Math.min(1, api.lo.fh / 150);
    const SK = [0, 1].map(() => ({ u: -1, x: 0, y: 0, f: 1, x0: 0, y0: 0, x1: -1, y1: -1, b: new Uint8Array(PW * PH) })); let sk = 0;
    let near = 0, a = -1, held = false, ph = 0.1, shy = 0, px = 0, py = 0, rise = 0, away = 0, hotT = 0;
    /* the stroke: -1 forward and down, 1 up and back; quick one way, slow the other */
    const cyc = u => { u -= Math.floor(u); return u < 0.3 ? 1 - 2 * smooth(0, 0.3, u) : -1 + 2 * smooth(0.36, 1, u); };
    function shape(t) {
      const q = held ? 1.7 : a, tuck = q < 0 ? 0 : track(KT.tuck, q), lean = 0.16 + shy * -0.14 + 0.05 * Math.sin(t * 0.9);
      wipe();
      /* the sail */
      for (let i = 0; i < R; i++) {
        const k = i / (R - 1), base = lerp(2, 158, k), len = (17 + 13 * Math.sin(Math.PI * (0.16 + 0.72 * k))) * (1 - 0.24 * Math.max(0, tuck)), w = lerp(10, 165, k) * DEG;
        let x = 2 + Math.cos(w) * 9 + lean * 14, y = -7 - Math.sin(w) * 7;
        for (let j = 0; j <= M; j++) {
          const u = j / M, r = (base + cyc(ph - u * 0.17 - k * 0.05) * (22 + 20 * u) - 4 + Math.sin(t * 2.2 - u * 3 + i * 0.9) * 5 * u - tuck * 24 * (k - 0.5) * 2) * DEG;
          RX[i * (M + 1) + j] = x; RY[i * (M + 1) + j] = y; x += Math.cos(r) * len / M; y -= Math.sin(r) * len / M;
        }
      }
      const N1 = M + 1, cell = (i, u, v) => { const j = Math.min(M - 0.001, u * M), n = j | 0, f = j - n, A = i * N1 + n, C = A + N1; CELL[0] = lerp(lerp(RX[A], RX[A + 1], f), lerp(RX[C], RX[C + 1], f), v); CELL[1] = lerp(lerp(RY[A], RY[A + 1], f), lerp(RY[C], RY[C + 1], f), v); };
      for (let i = 0; i < R - 1; i++) for (let v = 0; v < 1; v += 0.085) {
        const end = 1 - 0.17 * Math.sin(Math.PI * v), z = Math.sin(ph * TAU - i * 0.75 - v * 0.75);
        for (let u = 0; u <= end; u += 0.032) { cell(i, u, v); dot(CELL[0], CELL[1], WINE[clamp(Math.floor(1.75 + z * 0.85 - (u < 0.3 ? 0.6 : 0) + (end - u < 0.05 ? 2.4 : end - u < 0.13 ? 0.8 : 0) + (bay(Math.round(CELL[0]), Math.round(CELL[1])) - 0.5) * 0.3), 0, 5)]); }
      }
      for (let i = 0; i < R; i++) { for (let j = 0; j <= M; j++) { CX[j] = RX[i * N1 + j]; CY[j] = RY[i * N1 + j]; } wire(N1, (X, Y, j) => dot(X, Y, WINE[j > M - 2 ? 5 : j > 4 ? 4 : 3])); }
      /* the small web behind, and the feet down its front */
      for (let i = 0; i < 6; i++) { const r = (206 + i * 15 + cyc(ph - 0.3) * 9) * DEG, x = -7 + i * 1.7, y = 15 + i * 1.1, l = 9 - Math.abs(i - 2); for (let d = 0; d < l; d += 0.7) { dot(x + Math.cos(r) * d, y - Math.sin(r) * d, WINE[d > l - 1.6 ? 5 : 3]); if (d < l - 2) dot(x + 1 + Math.cos(r) * d, y - Math.sin(r) * d, WINE[2]); } }
      for (let i = 0; i < 5; i++) { const x = 13 - i * i * 0.45 + lean * (8 - i * 4), y = 0 + i * 4.6, w = Math.sin(t * 2 - i) * 0.7; disc(x, y, 1.6, WINE[3]); disc(x + 2, y + 0.8 + w, 1.1, WINE[4]); dot(x + 3, y + 0.6 + w, WINE[5]); }
      /* the bag */
      const br = Math.sin(t * 1.7) * 0.5, sq = tuck * 1.6;
      part(0, lean * 6, -4 + sq * 0.6, 0, 11 + br, 11 - sq * 0.4, 9, 0); part(1, 1, 5, 1, 12.6 + br + sq * 0.5, 14 - sq, 9, 0.1); part(2, -1.5, 15, 0, 8.4, 8.6, 8, 0.3);
      clay(3, WINE, 1.15, 1.5, 3.4, 0.4);
      /* the gut, one long loop */
      const n = 110, m = GUT.length / 2 - 1;
      for (let i = 0; i <= n; i++) { const k = Math.min(m - 0.001, i / n * m), j = k | 0, f = k - j, c = (q0, q1, q2, q3) => 0.5 * (2 * q1 + (q2 - q0) * f + (2 * q0 - 5 * q1 + 4 * q2 - q3) * f * f + (3 * q1 - q0 - 3 * q2 + q3) * f * f * f), G = (z, o) => GUT[clamp(z, 0, m) * 2 + o]; CX[i] = c(G(j - 1, 0), G(j, 0), G(j + 1, 0), G(j + 2, 0)) * 0.92 + lean * 3; CY[i] = c(G(j - 1, 1), G(j, 1), G(j + 1, 1), G(j + 2, 1)) * 0.9 + Math.sin(t * 1.3 - i * 0.11) * 0.5; CR[i] = 2; }
      limb(n + 1, [WINE[0], WINE[2], WINE[4]], 0.3);
      for (const [i, j] of [[-7, -6], [-8, -5], [-9, -3], [-5, -9], [-9, 2]]) dot(i + lean * 5, j, WINE[5]);
      /* feelers round the mouth */
      for (let i = 0; i < 5; i++) { const r = (50 - i * 27 + Math.sin(t * 2.6 + i * 1.8) * 9 + tuck * 14) * DEG, l = 8 + (i % 2) * 1.4 - tuck * 3, m = 7; for (let d = 0; d <= m; d++) { CX[d] = 10 + lean * 9 + Math.cos(r) * l * d / m; CY[d] = -6 + i * 2.1 - Math.sin(r) * l * d / m; CR[d] = d > m - 2 ? 1.6 : 1.1; } limb(m + 1, [WINE[4], WINE[5]], 0.3, WINE[1]); }
    }
    const CELL = [0, 0];
    /** it slips out: what the pad shows now stays behind, as light */
    function leave(t) {
      shape(t); const S = SK[sk]; sk ^= 1; S.b.fill(0); S.u = 0; S.x = px; S.y = py; S.f = api.dir; S.x0 = ux0; S.x1 = ux1; S.y0 = uy0; S.y1 = uy1;
      for (let j = uy0; j <= uy1; j++) for (let i = ux0; i <= ux1; i++) { const o = j * PW + i, c = B[o]; if (!c) continue; const rim = !B[o - 1] || !B[o + 1] || !B[o - PW] || !B[o + PW], l = LV.get(c) || 1; S.b[o] = rim ? 5 : l >= 4 ? 4 : l === 3 ? 3 : bay(i, j) > 0.4 ? 2 : 1; }
    }
    return {
      update(dt, t, close) {
        near = close;
        const q = a;
        if (a >= 0) { a += dt; if (a > KT.d || !V6.motion) a = -1; }
        if (V6.motion && held) { held = false; SK[0].u = SK[1].u = -1; }
        ph += dt / 2.9 * (a < 0 ? 1 + near * 0.15 : track(KT.fast, a)); shy = to(shy, near, 2, dt); hotT += dt;
        const k = held ? 2.5 : a, w = Math.sin((ph - 0.36) * TAU);
        if (a >= 0 && q < 1.36 && a >= 1.36) leave(t);
        const over = smooth(4, 26, api.sub.y);                                       // he is below it: it keeps its distance
        px = ox + (shy * 5 + over * 11 + (k < 0 ? 0 : track(KT.dx, k))) * -api.dir + Math.sin(t * 0.31) * 3; rise = k < 0 ? 0 : track(KT.dy, k) * (k > 1.3 ? high : 1); py = oy - w * 3 - over * 28 * high + rise;
        away = k < 1.3 ? 0 : -Math.min(0, rise);                                    // how far it is above the skin it left: the box holds the two of them
        for (const S of SK) if (S.u >= 0 && dt > 0) { S.u += dt / 3.6; if (S.u >= 1) S.u = -1; }
      },
      draw(g, x, y, t) {
        if (!inside(g, y, 110, 60)) return;
        seen(api, near, px, py - 12, 82, 0.8);
        shape(t); stamp(g, x + px, y + py, api.dir);
      },
      lights(g, x, y, t) {
        /* skins left behind: they hang, ripple, sink a little and come apart */
        for (const S of SK) {
          if (S.u < 0) continue;
          const u = S.u, X = Math.round(x + S.x), Y = Math.round(y + S.y + u * u * 16), T = 1.16 - u * 1.25;
          for (let j = S.y0; j <= S.y1; j++) { const sh = Math.round(Math.sin(j * 0.17 - t * 2.4) * u * 4.5), o = j * PW; for (let i = S.x0; i <= S.x1; i++) {
            const l = S.b[o + i]; if (!l) continue; const n = WA.vn(i / 5 + 3, j / 5 + S.x0) * 0.75 + hash(i, j, 6) * 0.25; if (n > T) continue;
            const v = l - 1 + 0.9 * Math.sin(t * 5 - j * 0.2) - u * 2.4 + (n > T - 0.1 ? 1.5 : 0); if (v < 0.4 && bay(i, j) > 0.5) continue;
            g.p(X + S.f * (i - OX) + sh, Y + j - OY + (n > T - 0.06 ? Math.round(u * 3) : 0), COLD[clamp(Math.floor(v), 0, 4)]);
          } }
        }
        const hot = held ? 0 : a < 0 ? 0 : track(KT.hot, a);
        if (hot > 0.02) {
          /* the light runs out from where it was touched, over all of it */
          shape(t); const R0 = a * 58, f = api.dir, X = Math.round(x + px), Y = Math.round(y + py);
          for (let j = uy0; j <= uy1; j++) for (let i = ux0; i <= ux1; i++) {
            const c = B[j * PW + i]; if (!c) continue; const dx = i - OX - 14, dy = j - OY - 5, d = Math.sqrt(dx * dx + dy * dy), w = (d - R0) / 5; if (w > 1) continue;
            const l = LV.get(c) || 1, v = (l - 1.2 + (w > -1.6 ? 2.6 * (1 - Math.abs(w + 0.3) / 1.3) : 0) + 0.8 * Math.sin(d * 0.35 - t * 9)) * (0.4 + 0.6 * hot) + bay(i, j) * 0.8; if (v < 1.1 - hot * 0.4) continue;
            g.p(X + f * (i - OX), Y + j - OY, COLD[clamp(Math.floor(v), 0, 4)]);
          }
          if (a < 0.7) api.glow(g, X + f * 14, Y + 5, 9 + a * 10, 'blue', 1.2 - a * 1.4);
        } else if (V6.motion) {
          /* left alone: a flake of snow lands on it, and that spot lights up */
          const n = Math.floor(hotT / 1.3), u = hotT / 1.3 - n, i = Math.floor(hash(n, 3, 5) * (R - 1)), j = 4 + Math.floor(hash(n, 4, 5) * (M - 4)), k = Math.sin(Math.min(1, u * 1.4) * Math.PI);
          if (k > 0.05) api.glow(g, x + px + api.dir * RX[i * (M + 1) + j], y + py + RY[i * (M + 1) + j], 4, 'blue', k * 0.95);
        }
      },
      box: () => ({ x: px + api.dir * (small ? -1 : 1), y: py - (small ? 5 : 9) + away / 2, w: 54, h: Math.min(small ? 74 : 68, Math.round(api.lo.fh * 0.95)) + away }),
      act() {
        api.play('animal.cucumber');
        if (!V6.motion) { if (!held) { leave(V6.t); SK[sk ^ 1].u = 0.06; } else SK[0].u = SK[1].u = -1; held = !held; return; }
        a = a > 0.3 && a < 1.3 ? 1.33 : a >= 0 && a <= 0.3 ? a : 0;
      },
      _st: () => ({ a, px, py })
    };
  } });

  /* ============================================================ the sea pigs, 6,000 m
     Small solids: a plump body of five round forms, six pairs of tube feet, two pairs of horns on
     the back, feelers round the mouth; no eyes, they have none. So they can turn round, which is
     what they do: all of them face the current. */
  const PIG = ramp(TP.shared[1], TP.shared[2], P.ladder.dusk[5], TP.shared[3], FL[5]), PIGL = ramp(TP.shared[2], P.ladder.dusk[5], FL[5]), PIGF = PIG.subarray(0, 2), CRAB = [['.#...#.', '#.ooo.#', '.#ooo#.', '#.#.#.#'], ['#.....#', '.#ooo#.', '#.ooo.#', '.#.#.#.']], CRABC = { '#': col(FL[0]), o: col(FL[1]) };
  const GT = 9.5;                                                  // seconds from one push of the current to the next
  /* the last one's turn: it looks out at him, starts the wrong way, sees the others, and hurries */
  const LAST = [0.7, 0, 1.15, 0.5, 1.55, 0.5, 1.85, 0.12, 2.1, 0.12, 2.55, 1.06, 2.75, 1];
  N.animal('seapig', { from: 5500, to: 6700, at: 6000, len: 110, lane: 'floor', on: 'plainL', x: 0.5, make(api) {
    const HX = (api.lane.x0 + api.lane.x1) / 2, HY = Math.round(N.y(6000)), W = api.W, edge = Math.round(api.lane.x1 - HX), left = Math.round(-W / 2 - HX), span = edge - left, G = new Int16Array(span + 1);
    /* the ground under them: where the bank begins, column by column */
    for (let i = 0; i <= span; i++) { const d = clamp(i + 0.5, 0, span - 2); let r = HY - 24; while (r < HY && W / 2 - WA.face(-1, r, W) <= d) r++; G[i] = r - HY; }
    const ground = x => G[clamp(Math.round(x) - left, 0, span)];
    const H = [], front = clamp(Math.floor((span + 6) / 28), 2, 4), rear = clamp(Math.floor(span / 19), 2, 5);
    for (let i = 0; i < rear; i++) H.push({ x: edge - 21 - i * 19 - api.rand() * 4, s: 0.7 + api.rand() * 0.08, z: 1 });
    for (let i = 0; i < front; i++) H.push({ x: edge - 12 - i * 28 - (i ? api.rand() * 4 : 0), s: 0.94 + api.rand() * 0.1, z: 0 });
    /* all of them can be clicked, up the bank to the frame's edge */
    const long = Math.min(span, front * 28 + 4), top = ground(edge - long + 14) - 28, HERD = { x: edge + 3 - long / 2, y: (top + ground(edge - 12) + 3) / 2, w: long + 8, h: ground(edge - 12) + 3 - top };
    const lastOne = H.length - front, host = H.length - front + Math.min(1, front - 1);
    let q = 0; H.forEach((p, i) => { p.r = api.rand(); p.yaw = 0; p.ph = p.r; p.go = 0; p.late = i === lastOne ? 0 : 0.05 + q++ * 0.11; p.hop = 0; p.bend = 0; p.up = 0; });
    let near = 0, a = -1, way = 0, look = 0;
    const leg = new Float32Array(3);
    /** one of them, its feet at (0, 0) of the pad; yaw 0 faces right, 1 left, half way it faces him */
    function pig(p, t) {
      const s = p.s, w = p.yaw * Math.PI, c = Math.cos(w), n = Math.sin(w), put = (d, e, h) => { leg[0] = (d * c - e * n) * s; leg[2] = (d * n + e * c) * s; leg[1] = -h * s + leg[2] * 0.14; };
      const sq = p.hop < 0 ? -p.hop : 0, high = p.up * 3.2;
      wipe();
      const legs = far => { for (let i = 0; i < 5; i++) for (const e of [-1, 1]) {
        const d = -8.6 + i * 4.3; put(d, e * 4, 0); if ((leg[2] < -0.6) !== far || (n > 0.7 && i % 4 && !far)) continue;                      // seen from the front, the first pair hides the rest
        const u = p.ph - i * 0.17 + (e < 0 ? 0.5 : 0), k = u - Math.floor(u), air = k < 0.4 ? Math.sin(k / 0.4 * Math.PI) : 0, step = (k < 0.4 ? -1 + 2 * smooth(0, 0.4, k) : 1 - 2 * (k - 0.4) / 0.6) * 1.5, lift = Math.max(0, p.hop) * 5 + (i > 2 ? high * 0.45 * (i - 2) : 0);
        put(d * 0.96, e * 3.2, 7.4 + lift); const x0 = leg[0], y0 = leg[1]; put(d + step, e * (5 + 1.4 * Math.max(0, n)), air * 2 + lift); const x1 = leg[0], y1 = leg[1];
        for (let m = 0; m <= 6; m++) { const v = m / 6; CX[m] = lerp(x0, x1, v); CY[m] = Math.min(lerp(y0, y1, v) - 1.2, -0.6); CR[m] = (lerp(1.75, 1.1, v) + (m === 6 ? 0.45 : 0) + air * 0.3) * (0.4 + 0.6 * s); }
        limb(7, far ? PIGF : PIGL, 0.3, far ? 0 : PIG[0]);
      } };
      const horns = far => { for (const [d, len, tilt] of [[5.5, 11, 0.45], [-4, 9, -0.55]]) for (const e of [-1, 1]) {
        put(d, e * 3, 16 + (d > 0 ? high * 1.4 : 0) - sq * 2); if ((leg[2] < 0) !== far) continue;
        for (let m = 0; m <= 8; m++) { const v = m / 8; put(d + tilt * len * v * v - p.bend * 6 * v * v + Math.sin(t * 1.4 - v * 2 + p.r * 9 + d) * 0.9 * v, e * (3 + v * 2.4), 15.5 + (d > 0 ? high * 1.4 : 0) - sq * 2 + len * v * (1 - 0.12 * v) - p.bend * 2.4 * v); CX[m] = leg[0]; CY[m] = leg[1]; CR[m] = lerp(1.5, 0.7, v) * (0.5 + 0.5 * s); }
        limb(9, far ? [PIG[0], PIG[1]] : [PIG[1], PIG[3]], 0.2, far ? 0 : PIG[n > 0.6 ? 1 : 0]); dot(CX[8], CY[8], PIG[far ? 2 : 4]);
      } };
      const mouth = () => {
        const h = 9 + high * 1.6 - sq + 5 * Math.pow(Math.max(0, n), 3);
        for (let i = 0; i < 8; i++) {
          const w2 = (i < 4 ? i * 2 : 7 - (i - 4) * 2) * 45 * DEG + 0.4, k = Math.sin(t * 2.4 + i * 2.1 + p.r * 20);          // round the mouth, the ones behind first
          for (let m = 0; m <= 4; m++) { const v = m / 4, r = 1 + v * (3 + k * 0.5) * (1 - 0.18 * Math.max(0, n)); put(11.8 + v * 2.8 - v * v * k * 0.8, Math.cos(w2) * r, h + Math.sin(w2) * r - v * (1.2 + k * 0.6)); CX[m] = leg[0]; CY[m] = Math.min(-0.6, leg[1]); CR[m] = (m === 4 ? 1.45 : 1) * (0.45 + 0.55 * s); }
          limb(5, [PIG[2], PIG[4]], 0.2, PIG[n > 0.6 ? 1 : 0]);
        }
        if (n > 0.5) { put(13, 0, h - 0.6); disc(leg[0], leg[1], 1.5 * s, PIG[0]); }
      };
      const face = n > -0.2;
      legs(true); horns(true); if (!face) mouth();
      for (let i = 0; i < 5; i++) { const d = (i - 2) * 4.5, r = [5.2, 6.5, 7, 6.6, 5.4][i] * s; put(d, 0, 12.4 + Math.sin(i / 4 * Math.PI) * 1.4 + (i > 2 ? high * (i - 2) * 0.55 : 0) - sq * 2 + Math.max(0, p.hop) * 5 + Math.sin(t * 1.6 + p.r * 9 - i * 0.6) * 0.3); part(i, leg[0], leg[1], leg[2], r + sq * 0.7, r * 0.94 - sq * 0.8, r); }
      clay(5, PIG, 2.1, 2.2, 0.3, 0.45);
      /* what it ate, seen through its side */
      if (Math.abs(c) > 0.5) for (let i = -7; i < 6; i++) { put(i, 0, 10.6 + Math.sin(i * 1.1) * 0.9); if (i % 4) dot(leg[0], leg[1], PIG[1]); }
      legs(false); horns(false); if (face) mouth();
    }
    /** the soft mud they walk on, up to where the ones behind stand */
    const OOZE = ramp(PL[3], PL[4], PL[5], PL[6]);
    function mud(g, x, y) {
      for (let i = 0; i < span; i++) { const X = left + i, h = 10 * Math.min(1, (span - i) / 18) + (WA.vn(X / 9 + 5, 2) - 0.5) * 2.4, gy = G[i]; for (let j = 0; j < h; j++) { const v = 2.7 - j / h * 2 + (WA.vn(X / 7, j / 1.6 + 7) - 0.5) * 1.9; if (h - j < 1.6 && bay(X, j) > 0.55) continue; g.p(x + X, y + gy - j, OOZE[clamp(Math.floor(v + (bay(X, j) - 0.5) * 0.4), 0, 3)]); } }
    }
    const show = (g, x, y, p, t) => { pig(p, t); stamp(g, x + p.x + p.go, y + ground(p.x + p.go) + 1 - (p.z ? 8 : 0), 1); };
    return {
      update(dt, t, close) {
        near = close;
        if (a >= 0) { a += dt; if (a > 3.2 || !V6.motion) a = -1; }
        look = to(look, near > 0.6 ? 1 : 0, 2.4, dt);
        H.forEach((p, i) => {
          const sgn = way ? -1 : 1; let turn = 1, hop = 0;
          if (a >= 0) {
            if (i === lastOne) { turn = track(LAST, a); hop = a > 2.05 && a < 2.2 ? -1 : a >= 2.2 && a < 2.6 ? Math.sin((a - 2.2) / 0.4 * Math.PI) : a > 0.45 && a < 0.7 ? -0.6 : 0; }
            else { const u = a - p.late; turn = smooth(0.14, 0.74, u); hop = u > 0 && u < 0.16 ? -1 : u >= 0.2 && u < 0.7 ? 0.45 * Math.abs(Math.sin((u - 0.2) / 0.25 * Math.PI)) : u >= 0.7 && u < 0.84 ? -0.5 : 0; }
          }
          p.yaw = to(p.yaw, way ? turn : 1 - turn, 30, dt); p.hop = to(p.hop, hop, 26, dt);
          /* they walk into it, a pixel a second; now and then it pushes them back */
          const u = t / GT - p.x * 0.004 * sgn, k = u - Math.floor(u), was = p.go, go = V6.motion ? sgn * (k < 0.86 ? -2.6 + 5.2 * k / 0.86 : 2.6 - 5.2 * smooth(0.86, 1, k)) : 0;
          p.go = to(p.go, go, 6, dt); p.ph += dt > 0 ? (0.42 + (a >= 0 ? 1.5 : 0) + (k > 0.86 ? 0.9 : 0)) * dt : 0;
          p.bend = to(p.bend, V6.motion && k > 0.86 && a < 0 ? 1 : 0, 5, dt);
          p.up = to(p.up, i === H.length - front ? look * (a < 0 ? 0.8 + 0.2 * Math.sin(t * 1.1) : 0) : 0, 4, dt);
        });
      },
      draw(g, x, y, t) {
        if (!inside(g, y, 60, 16)) return;
        const line = second(g, x + edge - 30, y - 40); if (!line) mud(g, x, y);                                   // the line round them is for them, not for the mud
        seen(api, near, edge - 34, -12, 92, 0.95);
        for (const p of H) if (p.z) show(g, x, y, p, t);
        for (let i = H.length - 1; i >= 0; i--) if (!H[i].z) show(g, x, y, H[i], t);
        /* one of them has a lodger, that would like to stay under it */
        const p = H[host], u = a < 0 ? 0 : track([0.3, 0, 0.6, 15, 1.1, 15, 1.7, 0], a), cx = Math.round(p.x + p.go + u + Math.sin(t * 0.5) * 2), s = CRAB[(u > 0.3 ? Math.floor(t * 14) : Math.floor(t * 1.2)) & 1];
        for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) if (s[j][i] !== '.') g.p(x + cx - 3 + i, y + ground(cx) - 3 + j, CRABC[s[j][i]]);
      },
      box: () => HERD,
      act() { api.play('animal.seapig'); way ^= 1; if (V6.motion) a = 0; }
    };
  } });
})();
