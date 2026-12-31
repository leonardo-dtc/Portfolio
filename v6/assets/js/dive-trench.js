'use strict';
/* v6 · dive-trench.js: the animals of the trench, 6,000 m to the bottom (round eight),
   where nothing grows and everything waits for what falls.

     snailfish 7,600 m left     elpidia 8,074 m ledge, right     giant 8,600 m left
     lily 9,137 m ledge, right     xeno, crumbs 10,935 m the floor

   What an animal is, and what it is given: dive-scene.js, "An animal". What each one looks
   like and does is from the research notes (research/ocean.md). Made up: the light that runs
   up the xenophyophore and the thread it waves with, and that the giant looks in at him.

   How they are drawn. Each on a plate of its own (pad), then on the picture with its ink line
   (inked). The snailfish is a chain of slices that bends as it swims and turns in space, so it
   can look at us; the giant is fourteen rings on a curve, straight or rolled up; the sea
   cucumbers are a baked loaf on legs that walk; the lilies are stalks and arms, one by one.
   Two ledges get more room to stand on than the wall gives them (terrace).

   The floor. He lands, the swarm is gone in a flick, the dust hangs, and for two seconds and a
   half nothing moves. Then one of them comes back to see what it was, and others after it.
   The small lumps on the mud are xenophyophores too: they have no card. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.dive || !V6.dive.water) return;
  const N = V6.dive, WA = N.water, { col, clamp, lerp, hash, approach } = V6, P = V6.PAL, TAU = Math.PI * 2;
  const SL = P.slate, PL = P.plum, FL = P.flame, WD = P.wood, TP = P.topic, INK = col(P.ink);
  const B16 = Float32Array.from(V6.BAYER, v => v / 16), bay = (x, y) => B16[(x & 3) | ((y & 3) << 2)];
  const ramp = (...a) => Uint32Array.from(a.map(c => col(c)));
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const curve = (C, x) => { let i = 1; while (i < C.length - 1 && x > C[i][0]) i++; const a = C[i - 1], b = C[i]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };
  const table = (C, n) => Float32Array.from({ length: n }, (_, i) => curve(C, i / (n - 1)));

  /* ------------------------------------------------------------ the bench */
  /** a plate: a Surface an animal is drawn on before it gets its ink line. U and V: which place of the body a pixel shows */
  function pad(w, h) {
    const s = new V6.Surface(w, h), b = s.buf;
    s.p = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < w && y < h) b[y * w + x] = typeof c === 'number' ? c : col(c); };       // no camera, no clip: quicker
    return { w, h, s, b, U: new Float32Array(w * h), V: new Float32Array(w * h) };
  }
  /** one slice of a body, across it at (cx, cy) along (nx, ny): ru up and rd down (bu, bd: where the body ends and a fin
      begins), wd half as wide when it is seen from the front. u: how far along the body, kept with v, -1 the back .. 1 the belly */
  function slice(p, u, cx, cy, nx, ny, ru, rd, bu, bd, wd, id) {
    const { w, h, b, U, V } = p;
    for (let q = -ru; q <= rd + 0.01; q += 0.7) {
      const y = Math.round(cy + ny * q); if (y < 0 || y >= h) continue;
      const v = q < 0 ? q / bu : q / bd, k = q < 0 ? q / (ru + 0.01) : q / (rd + 0.01), hw = wd > 0.3 ? 0.55 + wd * Math.sqrt(Math.max(0, 1 - k * k)) : 0.55, c = cx + nx * q;
      for (let x = Math.max(0, Math.round(c - hw)), x1 = Math.min(w - 1, Math.round(c + hw)), i = y * w + x; x <= x1; x++, i++) { b[i] = id; U[i] = u; V[i] = v; }
    }
  }
  /** the plate onto the picture, with its ink line */
  function inked(g, p, x, y, flip) {
    const { w, h, b } = p, B = g.buf, W = g.W;
    x += g.ox; y += g.oy;
    const j0 = Math.max(0, g.cy0 - y), j1 = Math.min(h, g.cy1 - y);
    let above, here;
    const some = j => { if (j < 0 || j >= h) return false; for (let i = j * w, e = i + w; i < e; i++) if (b[i]) return true; return false; };
    here = some(j0 - 1); let below = some(j0);
    for (let j = j0; j < j1; j++) {
      above = here; here = below; below = some(j + 1);
      if (!above && !here && !below) continue;
      for (let q = 0, i = j * w, o = (y + j) * W; q < w; q++, i++) {
        const X = x + (flip ? w - 1 - q : q); if (X < g.cx0 || X >= g.cx1) continue;
        const c = b[i]; if (c) B[o + X] = c;
        else if ((q && b[i - 1]) || (q < w - 1 && b[i + 1]) || (j && b[i - w]) || (j < h - 1 && b[i + w])) B[o + X] = INK;
      }
    }
  }
  /** nothing of it is in the frame: from up px over y to down px under it */
  const out = (g, y, up, down) => y + down < 0 || y - up >= g.H;
  /** in place, and nearly in order already: what lies farther off first */
  function sorted(A, k) { for (let i = 1; i < A.length; i++) { const a = A[i]; let j = i - 1; while (j >= 0 && A[j][k] > a[k]) { A[j + 1] = A[j]; j--; } A[j + 1] = a; } return A; }
  /** the second drawing, for the cream line: only what can be clicked belongs in it, not the ground it stands on */
  const ghost = (g, x, y) => !g.get(clamp(x, 0, g.W - 1), clamp(y, 0, g.H - 1));

  /** a ledge with room on it: its top seen a little from above, as the trench's floor is. Silt, from the lip back to the
      wall's foot and on into the dark; under the lip the rock goes back in. Baked once. x, y: where it goes from the
      home; tip, end: its lip and the frame's edge, from the home too */
  const MUD = ramp(PL[0], PL[1], PL[2], PL[3], PL[4], PL[5], PL[6]), UNDER = 13;
  function terrace(api, name, rows, up, low) {
    const st = WA.stand(name, api.W), dy = low || 0, q = { x: st.x, y: st.y + dy }, sd = st.side, half = api.W / 2, wall = half - WA.face(sd, q.y - 3, api.W), own = Math.min(half - 42, half - WA.face(sd, q.y + 1, api.W) + (api.W > 340 ? 28 : 18)), out = [];
    for (let j = 0; j < rows + UNDER; j++) { const u = (j - rows) / UNDER; out[j] = Math.round(j < rows ? own - 4 + 4 * Math.sin(clamp((j + 2) / (rows + 1), 0, 1) * Math.PI * 0.78) + (WA.vn(j / 2.6, q.y) - 0.5) * 2 : own * (1 - 0.62 * Math.pow(u, 1.25)) - 2 + (WA.vn(j / 2.2, q.y + 7) - 0.5) * 6); }
    const far = Math.max(...out), s = new V6.Surface(far, rows + up + UNDER);
    for (let d = 0; d < far; d++) {
      /* heaped against the wall, unevenly, and thinning out toward the frame's edge */
      const x = sd < 0 ? d : far - 1 - d, in0 = wall - d, heap = in0 > 0 ? Math.round(clamp(in0 / 5, 0, 1) * up * (0.35 + 0.65 * WA.vn(d / 7 + 3, q.y))) : 0, dim = clamp((in0 + 6) / 34, 0, 1), last = rows - Math.round(WA.vn(d / 8 + 11, q.y + 3) * 5 * clamp((in0 + 10) / 24, 0, 1));
      for (let j = -heap; j < rows + UNDER; j++) {
        const e = out[Math.max(0, j)] - d; if (e <= 0 || (j > last && in0 > -4 && half - WA.face(sd, q.y + j, api.W) > d)) continue;
        let v;
        if (j < rows) v = 3.9 + WA.vn(d / 12 + 5, j / 2.2 + 30 + q.y) * 1.9 + (WA.vn(d / 3.2, j + 9) - 0.5) * 0.9 - (j <= -heap ? 0.6 : 0) - dim * 2 + (j >= last - 1 ? (in0 > -4 && j === last ? -2.2 : 0.9) : 0) + (e < 3 ? 0.6 : 0) - (j < 0 ? 0.7 : 0) - (hash(d >> 1, j, 77) > 0.975 ? 1.6 : 0);
        else { if (half - WA.face(sd, q.y + j, api.W) > d) continue; v = 1.9 - (j - rows) / UNDER * 1.3 + (WA.vn(d / 5, j / 2.4) - 0.5) * 2.4 + (e < 2.5 ? 0.9 : 0) - (j === rows ? 1 : 0); }
        s.buf[(j + up) * far + x] = MUD[clamp(Math.floor(v + bay(d, j + 8) * 0.6), 0, 6)];
      }
    }
    return { s, x: (sd < 0 ? -half : half - far) - q.x, y: dy - up, dy, tip: sd * (half - own) - q.x, end: sd * half - q.x, side: sd, rows };
  }

  /* the small amphipod of the trench: food for the snailfish, and a swarm on the floor. Two poses of the body, legs in four */
  const SP = { W: P.white, w: SL[8], s: SL[6], r: TP.shared[3], a: TP.shared[2], e: FL[0], l: PL[5] };
  const SHRIMP = [
    ['...WWWW.....', '.WWwWwWWW..a', 'WwWwWwWwWWa.', 'wW..wwwwwer.', '.w..l.l.wrra', '..r.l.l.l...'],
    ['...WWWW.....', '.WWwWwWWW...', 'WwWwWwWwWWaa', 'wW..wwwwwer.', 'w...ll.lwrr.', '.r.l..l.l.a.'],
    ['...WWWW.....', '.WWwWwWWW...', 'WwWwWwWwWWa.', 'wW..wwwwwera', '.w.l.l.lwrr.', '..r.l.l..l.a'],
    ['...WWWW.....', '.WWwWwWWW..a', 'WwWwWwWwWWa.', 'wW..wwwwwer.', '.w..l.llwrra', 'r..l.l..l...']
  ].map(r => V6.outlined(V6.sprite(r, SP), P.ink));
  const CURL = V6.outlined(V6.sprite(['..WWWW..', '.WwWwWW.', 'WwW..WeW', 'Ww.r.rra', '.WwrWrr.', '..WWw...'], SP), P.ink);
  const shrimp = (g, x, y, f, k, o) => { const s = k < 0 ? CURL : SHRIMP[k & 3]; g.blit(s, Math.round(x) - (s.W >> 1), Math.round(y) - (s.H >> 1), Object.assign({ flip: f < 0 }, o)); };

  /* =============================================== the Mariana snailfish */
  const FU = [[0, 1.6], [0.025, 4.2], [0.07, 6.6], [0.15, 8], [0.25, 7.7], [0.36, 5.6], [0.48, 3.9], [0.65, 2.6], [0.8, 1.7], [0.93, 1], [1, 0.4]];
  const FD = [[0, 1.6], [0.025, 4], [0.07, 6], [0.15, 7.6], [0.24, 9.2], [0.32, 8.4], [0.4, 5.4], [0.48, 3.9], [0.65, 2.6], [0.8, 1.7], [0.93, 1], [1, 0.4]];
  const FDF = [[0, 0], [0.22, 0], [0.3, 1.8], [0.5, 3], [0.8, 2.6], [0.97, 1.2], [1, 0.4]], FAF = [[0, 0], [0.4, 0], [0.46, 2], [0.62, 2.8], [0.85, 2.4], [1, 0.4]];
  const SKIN = ramp(PL[5], TP.shared[3], TP.shared[3], FL[5], FL[5], P.white), NF = 60;
  const SPINE = col(FL[4]), FIN = col(PL[5]), WEB = col(TP.shared[3]), LIVER = col(FL[3]), PALE = col(FL[5]), LINE = col(TP.shared[1]);
  const fpad = pad(120, 96), FX = 60, FY = 48;
  const TU = table(FU, NF), TD = table(FD, NF), TF = table(FDF, NF), TA = table(FAF, NF);
  const cX = new Float32Array(NF), cY = new Float32Array(NF), cZ = new Float32Array(NF), cW = new Float32Array(NF);
  function snailfish(g, x, y, f, t) {
    const L = f.L, k = L / 58, ds = L / (NF - 1), p = fpad, { w, h, b, U, V } = p;
    b.fill(0);
    let X = 0, Z = 0, W = 0;
    for (let i = 0; i < NF; i++) {
      const s = i / (NF - 1), j = Math.min(6.999, s * 7), a = Math.floor(j), yaw = lerp(f.Y[a], f.Y[a + 1], j - a) + (0.08 + 0.95 * Math.pow(s, 1.4)) * f.amp * Math.sin(f.ph - s * 5.2), pt = f.pitch * (1 - s * 0.7) - 0.1 * s;
      cX[i] = X; cY[i] = W; cZ[i] = Z; cW[i] = yaw;
      X -= Math.cos(yaw) * Math.cos(pt) * ds; Z -= Math.sin(yaw) * Math.cos(pt) * ds; W += Math.sin(pt) * ds;
    }
    const m = Math.round(NF * 0.32), ox = FX - cX[m], oy = FY - cY[m] - cZ[m] * 0.34;
    for (let i = 0; i < NF; i++) { cX[i] += ox; cY[i] += oy + cZ[i] * 0.34; }
    const back = cZ[0] >= cZ[NF - 1];
    for (let n = 0; n < NF; n++) {
      const i = back ? NF - 1 - n : n, s = i / (NF - 1), sn = Math.abs(Math.sin(cW[i])), q = Math.min(NF - 1, i + 1), r = Math.max(0, i - 1);
      let tx = cX[r] - cX[q], ty = cY[r] - cY[q]; const l = Math.hypot(tx, ty), up = Math.max(0, 1 - l / (1.2 * ds)), nx0 = l > 0.01 ? -ty / l : 0, ny0 = l > 0.01 ? tx / l : 1, sg = ny0 < 0 ? -1 : 1;
      let nx = nx0 * sg * (1 - up), ny = lerp(ny0 * sg, 1, up);
      const ru = TU[i] * k, rd = TD[i] * k;
      slice(p, s, cX[i], cY[i], nx, ny, ru + TF[i] * k, rd + TA[i] * k, ru, rd, sn * ru * 0.8, 1);
    }
    for (let j = 0, i = 0; j < h; j++) for (let q = 0; q < w; q++, i++) if (b[i]) {
      const u = U[i], v = V[i], a = u * 58;
      if (v < -1.02 || v > 1.02) { b[i] = ((a / 1.6) | 0) % 2 ? FIN : WEB; continue; }
      let n = 2.6 - v * 1.5 + (bay(q, j) - 0.5) * 0.5;
      if (u < 0.05) n += 0.6;
      const by = (u - 0.27) / 0.11, bv = (v - 0.2) / 0.66, bl = by * by + bv * bv;
      if (bl < 1 && f.food > 0) { b[i] = bl > 0.72 ? PALE : WEB; continue; }
      if (bl < 1) { const lv = (u - 0.235) / 0.05, lw = (v - 0.1) / 0.36; b[i] = lv * lv + lw * lw < 1 ? LIVER : bl > 0.72 ? PALE : SPINE; continue; }
      if (u > 0.37 && u < 0.86 && Math.abs(v + 0.05) < Math.max(0.13, 0.5 / (TU[Math.round(u * (NF - 1))] * k)) && (a | 0) % 3) { b[i] = SPINE; continue; }
      b[i] = SKIN[clamp(Math.floor(n), 0, 5)];
    }
    /* where the head passes in front of the tail, a line between them */
    for (let i = p.w; i < b.length; i++) if (b[i] && b[i - w] && Math.abs(U[i] - U[i - w]) > 0.2) b[U[i] < U[i - w] ? i - w : i] = LINE;
    /* the head's features sit on its round sides: a place on the plan of the body, turned with it */
    const at = (s, v, side, fwd) => { const i = Math.round(s * (NF - 1)), r = v < 0 ? TU[i] * k : TD[i] * k, T = TU[i] * k * 0.86 * side, F = fwd * k, c = Math.cos(cW[i]), n = Math.sin(cW[i]); return [cX[i] - T * n + F * c, cY[i] + v * r + (T * c + F * n) * 0.12, T * c + F * n, n]; };
    /* the mouth: a wide, soft line that turns up at its ends */
    if (!f.open) for (let q = -11; q <= 11; q++) {
      const a = q / 11 * 1.5, i = 5, c = Math.cos(cW[i]), n = Math.sin(cW[i]), T = TU[i] * k * 0.9 * Math.sin(a), Fw = 5.4 * k * Math.cos(a), z = T * c + Fw * n; if (z < -1) continue;
      const X = Math.round(cX[i] - T * n + Fw * c - 0.5 * c), Y = Math.round(cY[i] + (3.1 - 2.2 * Math.pow(Math.abs(a) / 1.5, 3)) * k); if (p.s.get(X, Y)) p.s.p(X, Y, TP.shared[1]);
    }
    for (const side of [-1, 1]) {
      const [ex, ey, ez, sn] = at(0.13, -0.2, side, 2.2); if (ez < -0.5) continue;
      const X = Math.round(ex), Y = Math.round(ey), q = k > 0.8 ? 1 : 0;
      if (q) { p.s.r(X - 1, Y - 2, 3, 5, TP.shared[2]); p.s.r(X - 2, Y - 1, 5, 3, TP.shared[2]); }
      p.s.r(X - 1, Y - 1, 2 + q, 2 + q, P.deep); p.s.p(X + (f.lx > 0 ? q : -1), Y + (f.ly > 0 ? q : -1), SL[9]);
    }
    for (const side of [-1, 1]) {
      const [ex, ey, ez] = at(0.21, 0.28, side, 0); if (ez < -1.5) continue;
      const d = Math.cos(cW[12]) >= 0 ? -1 : 1, fl = Math.sin(t * 2.1 + f.seed + side) * 0.2, front = Math.abs(Math.cos(cW[12])) < 0.5, dd = front ? side * (Math.sin(cW[12]) > 0 ? -1 : 1) : d;
      const a0 = -0.05 + fl, a1 = 1.45 + fl * 0.4;
      for (let pass = 0; pass < 2; pass++) for (let an = a0; an <= a1; an += 0.05) {
        const u = (an - a0) / (a1 - a0), ln = (12.5 - 6.5 * u + (u > 0.8 ? 2.5 : 0)) * k + (Math.floor(u * 5.99) % 2 ? 0 : -1);
        const cs = Math.cos(an) * dd, si = Math.sin(an);
        if (!pass) { p.s.p(Math.round(ex + cs * (ln + 1)), Math.round(ey + si * (ln + 1)), TP.shared[2]); continue; }
        for (let e = 0; e <= ln; e += 0.7) p.s.p(Math.round(ex + cs * e), Math.round(ey + si * e), Math.floor(u * 5.99) % 2 && e > 2 ? TP.shared[3] : FL[5]);
      }
    }
    /* what it has eaten shows through its side, and kicks */
    if (f.food > 0) { const [ex, ey] = at(lerp(0.09, 0.275, f.down), lerp(0, 0.12, f.down), Math.cos(cW[12]) >= 0 ? 1 : -1, 0), s = f.kick > 0 && ((f.kick * 14) | 0) % 2 ? CURL : SHRIMP[0]; blob(p.s, s, ex, ey - (f.kick > 0 ? 1 : 0), f.dir, k); }
    if (f.open > 0.05) {
      const o = f.open, c = Math.cos(cW[3]), n = Math.abs(Math.sin(cW[3])), X = cX[2] + c * o * 2.5 * k, Y = cY[2] + 1.5 * k, ry = (1.4 + 4.6 * o) * k, rx = lerp(1 + 1.4 * o, 5 * o, n) * k;
      p.s.ell(X, Y, Math.round(rx + 1), Math.round(ry + 1), FL[5]); p.s.ell(X, Y, Math.round(rx), Math.round(ry), PL[1]); if (o > 0.5) p.s.ell(X - c, Y, Math.max(0, Math.round(rx - 1)), Math.round(ry - 2), PL[0]);
    }
    inked(g, p, Math.round(x) - FX, Math.round(y) - FY);
  }
  /** a sprite as a dim shape inside the fish: only where there is fish */
  const INSIDE = [col(TP.shared[1]), col(TP.shared[2])];
  function blob(p, s, x, y, dir, k) {
    const w = s.W - 2, h = s.H - 2; x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < h * k; j++) for (let i = 0; i < w * k * 0.9; i++) {
      const sx = Math.floor(i / k / 0.9) + 1, c = s.buf[(Math.floor(j / k) + 1) * s.W + (dir < 0 ? s.W - 1 - sx : sx)]; if (!c || c === INK) continue;
      const X = x + i - Math.round(w * k * 0.45), Y = y + j - Math.round(h * k / 2); if (p.get(X, Y)) p.p(X, Y, INSIDE[c === col(SP.s) || c === col(SP.w) ? 1 : 0]);
    }
  }
  N.animal('snailfish', { from: 7300, to: 7900, at: 7600, len: 110, lane: 'floor', on: 'step1', side: 'top',
    make(api) {
      const W = api.W, H = api.H, lo = api.lo, R = api.rand, hx = (api.lane.x0 + api.lane.x1) / 2, low = lo.fh < 110;
      /* the free water, from the home: from the frame's edge to the submarine */
      const x0 = -W / 2 - hx, x1 = -27 - hx, room = x1 - x0, big = clamp(room * 0.7, 46, 60);
      const fish = (L, x, y, a, b, c, d) => ({ L, x: x0 + room * x, y, ax: x0 + room * a, bx: x0 + room * b, ay: c, by: d, vx: 0, vy: 0, tx: x0 + room * x, ty: y, wait: 1 + R() * 3, dir: 1, Y: new Float32Array(8), ph: R() * 6, amp: 0.8, pitch: 0, lx: 1, ly: 0, seed: R() * 7, open: 0, food: 0, down: 0, kick: 0, snack: null, graze: 0 });
      const F = [low ? fish(big, 1 - big * 0.42 / room, 1, 0.45, 1 - big * 0.4 / room, -4, 5) : fish(big, 1 - big * 0.42 / room, -19, 0.4, 1 - big * 0.4 / room, -28, -13)];
      if (low) F.push(fish(27, 0.2, -23, 0.16, 0.3, -26, -20));
      else F.push(fish(big * 0.68, 0.38, -50, 0.25, 0.8, -62, -42), fish(big * 0.5, 0.66, 33, 0.3, 0.8, 24, 42));
      const M = F[0], PUFF = [];
      let gaze = 7, close = 0;
      /** he is with others now: she leaves the lamp to them, and swims back to the wall */
      const passed = () => Math.abs(api.sub.y) > 48;
      /** one takes the snack: it drops from the submarine, she draws back, strikes, swallows; and it kicks */
      function eat(f, dt) {
        const s = f.snack, was = s.t; s.t += dt; const u = s.t, d = s.d, px = f.x + d * (f.L * 0.33 + 17), py = f.y + 3;
        f.dir = d; f.tx = s.hx - d * 3 * smooth(0.5, 0.95, u) * (1 - smooth(0.95, 1.05, u)) + d * 10 * smooth(0.98, 1.1, u) * (1 - smooth(1.35, 2, u)); f.ty = s.hy;
        if (u < 1.04) { const k = clamp(u / 0.95, 0, 1); s.x = lerp(s.x0, px, 1 - Math.pow(1 - k, 1.7)); s.y = lerp(s.y0, py, k * k * 0.6 + k * 0.4) - Math.sin(k * Math.PI) * 9; }
        else { const k = smooth(1.04, 1.16, u); s.x = lerp(s.x, f.x + d * f.L * 0.33, k); s.y = lerp(s.y, f.y + 2, k); if (u > 1.16) s.in = true; }
        f.open = smooth(0.6, 0.95, u) * 0.25 + smooth(0.97, 1.06, u) * 0.75 - smooth(1.18, 1.34, u);
        if (s.in) { f.food = 9; f.down = smooth(1.2, 1.75, u); }
        for (const k of [2.0, 2.3, 2.75]) if (was < k && u >= k) { f.kick = 0.16; f.vy -= 9; }
        if (u > 3.2) { f.snack = null; f.open = 0; f.wait = 0.8; }
        if (was < 1.04 && u >= 1.04) f.x += d * 4;
      }
      function swim(f, dt, t, near) {
        const sx = api.sub.x - f.x, sy = api.sub.y - f.y;
        f.wait -= dt; f.kick = Math.max(0, f.kick - dt); if (!f.snack) f.food = Math.max(0, f.food - dt);
        if (f.snack) eat(f, dt);
        else if (f === M && near > 0.5 && gaze > 0) { f.tx = f.bx; f.ty = clamp(api.sub.y - (low ? 0 : 14), f.ay, f.by); f.wait = 0; if (Math.abs(f.vx) < 3) f.dir = sx > 0 ? 1 : -1; f.graze = 0; }
        else if (f === M && near > 0 && passed()) { f.tx = lerp(f.ax, f.bx, 0.1); f.ty = f.ay; f.wait = 1; f.graze = 0; }
        else if (f.wait <= 0) { f.wait = 4 + R() * 5; f.tx = lerp(f.ax, f.bx, R()); f.ty = lerp(f.ay, f.by, R()); f.graze = f === M && R() < 0.5 ? 1 : 0; if (f.graze) f.ty = f.by + 1; }
        const top = f.snack ? 60 : f === M ? (near > 0 && passed() ? 20 : 11) : 8, wx = clamp((f.tx - f.x) * (f.snack ? 7 : 0.7), -top, top), wy = clamp((f.ty - f.y) * 0.8, -7, 7);
        f.vx = approach(f.vx, wx, f.snack ? 9 : 1.3, dt); f.vy = approach(f.vy, wy, 1.6, dt);
        f.x += f.vx * dt; f.y += f.vy * dt;
        if (!f.snack && Math.abs(f.vx) > 3) f.dir = f.vx > 0 ? 1 : -1;
        /* the head turns first, toward us, and the rest of it follows round */
        const aim = (f.dir > 0 ? 0 : Math.PI) + 0.22 * Math.sin(t * 0.4 + f.seed) * f.dir + (f.snack ? 0 : 0.12 * f.dir), v = approach(f.Y[0], aim, 3.4, dt) - f.Y[0];
        f.Y[0] += clamp(v, -4.6 * dt, 4.6 * dt); for (let i = 1; i < 8; i++) f.Y[i] = approach(f.Y[i], f.Y[i - 1], 9, dt);
        const speed = Math.abs(f.vx), still = f.graze && Math.abs(f.tx - f.x) < 6;
        f.pitch = approach(f.pitch, clamp(-f.vy / 16, -0.35, 0.35) - (still ? 0.42 : 0) + (f.snack && f.snack.t > 1.3 && f.snack.t < 1.9 ? 0.25 : 0), 2.4, dt);
        f.amp = approach(f.amp, 0.6 + Math.min(0.5, speed * 0.05), 3, dt); f.ph += dt * (2.8 + speed * 0.32);
        if (still && R() < dt * 1.2) PUFF.push({ x: f.x + f.dir * f.L * 0.32, y: 0, t: 0, d: f.dir });
        /* the eye: on the snack, on him, or on its own stomach */
        let ex = f.dir, ey = 1; const s = f.snack;
        if (s) { if (!s.in) { ex = s.x - f.x; ey = s.y - f.y - 4; } else if (s.t > 1.95 && s.t < 3) { ex = -f.dir; ey = 1; } else { ex = sx; ey = sy; } } else if (near > 0.2) { ex = sx; ey = sy; }
        f.lx = ex; f.ly = ey > 2 ? 1 : -1;
      }
      function pose(f, d) { f.dir = d; f.Y.fill(d > 0 ? 0.12 : Math.PI - 0.12); f.lx = d; f.ly = -1; }
      for (const f of F) pose(f, f === M ? 1 : f.L > 34 ? 1 : -1);
      let held = 0;
      return {
        update(dt, t, near) {
          if (!V6.motion) { pose(M, api.sub.x > M.x ? 1 : -1); M.snack = null; M.open = 0; M.food = held ? 9 : 0; M.down = 1; M.x = M.tx = lerp(M.ax, M.bx, passed() ? 0.1 : 0.96); M.y = low ? 1 : -19; M.amp = 0.7; M.pitch = 0; M.ly = held ? 1 : -1; if (held) M.lx = -M.dir; return; }
          gaze = near > 0.5 ? gaze - dt < -5 ? 8 : gaze - dt : 8;
          for (const f of F) swim(f, dt, t, near);
          for (let i = PUFF.length - 1; i >= 0; i--) if ((PUFF[i].t += dt) > 1.6) PUFF.splice(i, 1);
        },
        draw(g, x, y, t) {
          if (out(g, y, 90, 70)) return;
          const only = ghost(g, x, y);
          if (!only) {
            for (const p of PUFF) { const u = p.t / 1.6, r = 1 + u * 4; for (let j = -4; j <= 0; j++) for (let i = -5; i <= 5; i++) if (i * i + j * j * 2 < r * r && bay(i + 8, j + 8) < 0.9 - u) g.p(x + Math.round(p.x + p.d * u * 3) + i, y + 2 + j - Math.round(u * 3), PL[5]); }
          }
          for (let i = F.length - 1; i >= 0; i--) if (!only || !i) {
            const f = F[i], s = f.snack; snailfish(g, x + f.x, y + f.y + (V6.motion ? Math.sin(t * 0.9 + f.seed) * 1.2 : 0), f, t);
            if (s && !s.in) shrimp(g, x + s.x, y + s.y, -s.d, Math.floor(s.t * 14));
          }
          if (!only) api.lit(M.x + M.dir * M.L * 0.12, M.y, M.L * (V6.motion ? 0.62 : 0.8), (V6.motion ? 0.8 : 1.15) * close);
        },
        box: () => { close = clamp(1 - Math.abs(api.sub.y - M.y) / 95, 0, 1); return { x: M.x - M.dir * M.L * 0.1, y: M.y, w: M.L * 0.96, h: M.L * 0.36 }; },
        act() {
          api.play('animal.snailfish');
          if (!V6.motion) { held = held ? 0 : 1; return; }
          const f = F.find(q => !q.snack && (q === M || q.y < 10)); if (!f) return;
          const d = api.sub.x > f.x ? 1 : -1; f.snack = { t: 0, d, x0: api.sub.x - d * 19, y0: clamp(api.sub.y + 2, f.y - 70, f.y + 70), x: 0, y: 0, hx: clamp(f.x, f.ax, f.bx), hy: f.y, in: false }; f.snack.x = f.snack.x0; f.snack.y = f.snack.y0; f.graze = 0; f.food = 0; f.down = 0;
        },
        _st: () => ({ F })
      };
    } });

  /* ============================================= the supergiant amphipod
     Fourteen rings on a curve: the head, seven with legs and side plates, three
     with paddles, three small ones with the spikes it kicks off with */
  const RING = [7.5, 5, 5, 5.4, 5.6, 5.6, 5.6, 5.4, 6.4, 6.4, 6, 4, 3.4, 3], RUP = [5, 6, 6.8, 7.4, 7.8, 8, 7.9, 7.6, 7.4, 6.9, 6.1, 4, 2.9, 1.8], RDN = [4.6, 4.6, 4.8, 5, 5, 5, 4.8, 4.6, 4.8, 4.6, 4.2, 2.6, 1.9, 1.2];
  const COX = [0, 6, 7, 8, 10, 8, 5, 4, 5, 5.5, 5, 0, 0, 0], GN = RING.length, GPAD = pad(150, 130), GX0 = 75, GY0 = 65;
  const rx = new Float32Array(GN + 1), ry = new Float32Array(GN + 1), ra = new Float32Array(GN + 1), mX = new Float32Array(GN), mY = new Float32Array(GN), vX = new Float32Array(GN), vY = new Float32Array(GN);
  const SHELL = ramp(SL[5], SL[6], SL[7], SL[8], SL[9], P.white, P.white), FAR = [col(SL[4]), col(SL[5])], NEAR = [col(SL[7]), col(SL[9])], KNEE = col(TP.shared[3]);
  /** o = { k size, d 1 | -1, curl, rot, ph the paddles, row 0..1 how hard they beat, tuck 0..1 the legs, feel: where the feelers point, lx } */
  function giant(g, x, y, o, t) {
    const p = GPAD, { w, h, b, U, V } = p, S = p.s, k = o.k;
    b.fill(0);
    /* the curve, from the head back; then its middle goes to the middle of the pad */
    let X = 0, Y = 0, L = 0; for (const r of RING) L += r;
    let z = 0; rx[0] = ry[0] = 0;
    for (let i = 0; i < GN; i++) { const u = (z + RING[i] / 2) / L, a = o.rot + o.curl * (u - 0.4); ra[i] = a; X -= Math.cos(a) * RING[i] * k; Y += Math.sin(a) * RING[i] * k; rx[i + 1] = X; ry[i + 1] = Y; z += RING[i]; }
    const mx = GX0 - (rx[5] + rx[6]) / 2, my = GY0 - (ry[5] + ry[6]) / 2;
    for (let i = 0; i <= GN; i++) { rx[i] += mx; ry[i] += my; }
    for (let i = 0; i < GN; i++) { mX[i] = (rx[i] + rx[i + 1]) / 2; mY[i] = (ry[i] + ry[i + 1]) / 2; vX[i] = Math.sin(ra[i]); vY[i] = Math.cos(ra[i]); }         // the middle of each ring, and which way its belly is
    /* a leg: joints as angles from "straight down from the belly", + is toward the tail */
    const limb = (i, angs, lens, cols, wide, off) => {
      let X = mX[i], Y = mY[i]; const vx = vX[i], vy = vY[i]; X += vx * (RDN[i] - 1 + (off || 0)) * k; Y += vy * (RDN[i] - 1 + (off || 0)) * k;
      let a = ra[i];
      for (let j = 0; j < angs.length; j++) {
        a += angs[j]; const l = lens[j] * k, nx = Math.sin(a) * -1, ny = Math.cos(a), dx = nx, dy = ny;
        const wd = wide && !j ? 1 : 0;
        for (let q = 0; q <= l; q += 0.6) { const PX = X + dx * q, PY = Y + dy * q; const RX = Math.round(PX), RY = Math.round(PY); if (cols === NEAR && !wd && S.get(RX - 1, RY)) S.p(RX - 1, RY, SHELL[1]); S.p(RX, RY, j === angs.length - 1 && q > l - 2 ? KNEE : cols[1]); if (wd) { S.p(Math.round(PX + dy * 2), Math.round(PY - dx * 2), cols[0]); S.p(Math.round(PX - dy), Math.round(PY + dx), cols[1]); S.p(Math.round(PX + dy), Math.round(PY - dx), cols[1]); } }
        X += dx * l; Y += dy * l; if (j < angs.length - 1) S.p(Math.round(X), Math.round(Y), cols[0]);
      }
    };
    const swing = (i, far) => Math.sin(o.ph * 0.5 + i * 0.9 + far * 0.8) * (0.1 + 0.25 * o.row), T = o.tuck;
    const legs = (far, C) => {
      for (const i of [3, 4]) limb(i, [-0.5 + swing(i, far) - far * 0.22, 0.75 + T * 1.0, -0.95 - T * 1.2], [6, 7, 6], C, 0, 3);
      for (const i of [7, 6, 5]) limb(i, [0.5 + (i - 5) * 0.42 + swing(i, far) + far * 0.24 - T * 0.9, 0.5 - T * 0.6, -1.25 - T * 1.0, -0.35], [8, 6.5 + (i - 5) * 1.6, 8 + (i - 5) * 1.4, 4], C, 1, 0);
    };
    /* the feelers: two pairs, from the brow */
    const feeler = (dy, len, bend, cols, ph) => {
      const a0 = ra[0], hx = rx[0] + Math.cos(a0) * 1, hy = ry[0] - Math.sin(a0) * 1 + dy * k; let a = -a0 * 0.7 + o.feel + bend, X = hx, Y = hy;
      for (let q = 0; q < len * k; q += 0.7) { const u = q / (len * k); a += (0.014 + Math.sin(t * 1.7 + ph - u * 3) * 0.02) * (1 - T); if (T > 0) a += T * 0.12; X += Math.cos(a) * 0.7; Y += Math.sin(a) * 0.7; S.p(Math.round(X), Math.round(Y), u < 0.3 ? cols[1] : u < 0.8 ? cols[0] : KNEE); if (u < 0.28) S.p(Math.round(X), Math.round(Y) + 1, cols[0]); }
    };
    feeler(-2, 17, -0.5, FAR, 2); feeler(1, 24, 0.1, FAR, 3);
    legs(1, FAR);
    /* the paddles, one after the other, feathered at the end */
    for (let far = 1; far >= 0; far--) for (const i of [8, 9, 10]) {
      const q = o.ph + (i - 8) * -0.9 - far * 0.5, a = lerp(0.35, 0.35 + Math.sin(q) * 0.85, 0.35 + 0.65 * o.row) - T * 0.6, cx = mX[i], cy = mY[i], vx = vX[i], vy = vY[i], aa = ra[i] + a, dx = -Math.sin(aa), dy = Math.cos(aa), l = 14 * k;
      for (let e = 0; e <= l; e += 0.6) { const u = e / l, w2 = u < 0.3 ? 0.8 : 2.1 * (1 - Math.abs(u - 0.62)); for (let m = -w2; m <= w2; m += 0.7) S.p(Math.round(cx + vx * RDN[i] * k + dx * e - dy * m), Math.round(cy + vy * RDN[i] * k + dy * e + dx * m), far ? FAR[1] : u > 0.8 ? KNEE : m > 0 ? NEAR[0] : NEAR[1]); }
    }
    /* the spikes at the end */
    for (const [i, l, a] of [[11, 8, 0.5], [12, 7, 0.25], [13, 6, 0]]) { const cx = rx[i + 1], cy = ry[i + 1], aa = ra[i] + a * (1 - T * 0.5); for (let e = 0; e < l * k; e += 0.6) S.p(Math.round(cx - Math.cos(aa) * e), Math.round(cy + Math.sin(aa) * e), e > l * k - 2 ? KNEE : NEAR[0]); }
    /* the body, ring by ring */
    let id = 0;
    for (let i = GN - 1; i >= 0; i--) {
      const l = RING[i] * k, n = Math.ceil(l * 1.6);
      for (let q = n; q >= 0; q--) { const u = q / n, cx = lerp(rx[i], rx[i + 1], u), cy = lerp(ry[i], ry[i + 1], u), j = Math.min(GN - 1, i + 1), f0 = i ? 1 : curve([[0, 0.45], [0.3, 0.85], [0.7, 1], [1, 1]], u), sa = lerp(ra[i], ra[j], Math.max(0, u - 0.5)), r1 = lerp(RUP[i], RUP[j], u * 0.6) * f0 * k + (u > 0.75 ? 0.5 : 0), r2 = lerp(RDN[i], RDN[j], u * 0.6) * f0 * k; slice(p, i + u * 0.999, cx, cy, Math.sin(sa), Math.cos(sa), r1, r2, r1, r2, 0, 1); }
    }
    for (let i = 0; i < b.length; i++) if (b[i] === 1) {
      const r = Math.floor(U[i]), u = U[i] - r, v = V[i], qx = i % w, qy = (i / w) | 0;
      let n = 4.2 - v * 1.6 - (u > 0.8 && r ? 2.2 : u > 0.62 && r ? 0.8 : 0) + (u < 0.25 ? 0.5 : 0) + (bay(qx, qy) - 0.5) * 0.4;
      b[i] = SHELL[clamp(Math.floor(n), 0, 6)];
    }
    /* the plates at its side: each a rounded shield over the next */
    for (let i = 10; i > 0; i--) {
      if (!COX[i]) continue;
      const cx = mX[i], cy = mY[i], vx = vX[i], vy = vY[i], tx = Math.cos(ra[i]), ty = -Math.sin(ra[i]), hw = RING[i] * 0.62 * k + 0.4, top = 1.2 * k, len = (RDN[i] + COX[i]) * k, tail = i > 7;
      for (let e = top; e <= len; e += 0.55) { const u = (e - top) / (len - top), hh = hw * Math.pow(Math.max(0, 1 - Math.pow(u, 4)), 0.5) + 0.2; for (let m = -hh; m <= hh; m += 0.55) {
        const sh = tail ? -u * 2 : 0, edge = u > 0.86 || m < -hh + 0.9, n = edge ? 1 : 4.4 - u * 1.7 + m / hw * 0.7; S.p(Math.round(cx + vx * e + tx * (m + sh)), Math.round(cy + vy * e + ty * (m + sh)), SHELL[clamp(Math.floor(n), 0, 6)]);
      } }
    }
    legs(0, NEAR);
    /* the two small claws it eats with, and the mouth between them */
    for (const [i, q] of [[1, 0], [2, 1]]) limb(i, [-0.5 + Math.sin(t * 3 + q * 2) * 0.12, -0.9, 0.9], [4, 4, 2.5], NEAR, 0, 3);
    feeler(-2, 19, -0.35, NEAR, 0); feeler(1.5, 27, 0.22, NEAR, 1);
    { const a = ra[0], c = Math.cos(a), q = Math.sin(a), ex = lerp(rx[0], rx[1], 0.42), ey = lerp(ry[0], ry[1], 0.42), X = Math.round(ex - q * 1.4 * k), Y = Math.round(ey - c * 1.4 * k);
      S.r(X - 1, Y - 1, 3, 4, SL[6]); S.r(X, Y - 1, 2, 3, P.deep); S.p(X + (o.lx > 0 ? 1 : 0), Y - 1, TP.shared[3]); }
    inked(g, p, Math.round(x) - GX0, Math.round(y) - GY0, o.d < 0);
  }
  N.animal('giant', { from: 8200, to: 9000, at: 8600, len: 110, lane: 'left', x: 0.8, side: 'top',
    make(api) {
      const R = api.rand, room = api.W / 2 - 27, k = clamp(room / 100, 0.78, 1), low = api.lo.fh < 110, d = api.dir;
      const o = { k, d, curl: 1.45, rot: -0.08, ph: 0, row: 0.3, tuck: 0, feel: 0.1, lx: 1 }, REST = 1.45;
      let x = 0, y = 0, leap = null, stroke = 0, wait = 3, held = false, snap = 0, sx = 0, sy = 0; const TRAIL = [];
      const pal = () => !low && Math.abs(api.sub.y) < 60, dome = () => ({ x: api.sub.x + d * 1, y: api.sub.y - 19 - 14 * k });
      /** curl up, let go: over it flies, onto the glass; a knock, a look inside, and back */
      const T1 = 0.46, T2 = 1.0, T3 = 2.45, T4 = 2.68, T5 = 3.3;
      function jump(dt, t) {
        const was = leap.t; leap.t += dt; const u = leap.t, D = leap.up ? dome() : { x: leap.x, y: leap.y };
        o.row = 0.2; o.tuck = 0;
        if (u < T1) { const q = smooth(0, T1 * 0.8, u); o.curl = lerp(REST, 5.2, q); o.rot = lerp(-0.08, 0.5, q); o.tuck = q; x = leap.x + (u > T1 * 0.75 ? Math.round(Math.sin(t * 70)) : 0); y = leap.y + q * 4; return; }
        if (was < T1) { snap = 0.22; sx = x; sy = y; api.scare(); }
        if (u < T2) { const q = (u - T1) / (T2 - T1), e = 1 - Math.pow(1 - q, 1.35); x = lerp(leap.x, D.x, e) + (leap.up ? 0 : Math.sin(e * TAU) * 14 * -d); y = lerp(leap.y + 4, D.y, e) - (leap.up ? 15 : low ? 11 : 30) * 4 * e * (1 - e); o.curl = q < 0.22 ? lerp(5.2, 0.1, q / 0.22) : lerp(0.1, 4.4, smooth(0.2, 0.5, q)) + (REST + 0.4 - 4.4) * smooth(0.7, 1, q); o.rot = 0.5 - (0.5 + TAU + 0.1) * smooth(0, 1, q); o.tuck = smooth(0.2, 0.5, q) * (1 - smooth(0.7, 1, q)); o.row = 1; }
        else if (!leap.up) { const q = u - T2; x = leap.x; y = leap.y + Math.sin(q * 11) * 5 * Math.exp(-q * 4); o.rot = -0.08 + Math.sin(q * 9) * 0.25 * Math.exp(-q * 3); o.curl = REST + Math.sin(q * 12) * 0.5 * Math.exp(-q * 4); if (q > 1) { leap = null; o.rot = -0.08; } }
        else if (u < T4) {
          const q = u - T2, b = Math.exp(-q * 7) * Math.sin(q * 22), look = smooth(0.35, 0.65, q) * (1 - smooth(T3 - T2 - 0.1, T3 - T2 + 0.1, q)), knock = Math.max(0, Math.sin((q - 0.7) * 19)) * (q > 0.7 && q < 1.2 ? 1 : 0), c = smooth(T3, T4, u);
          x = D.x - look * 3 * d; y = D.y + b * 3 + c * 3 + knock; o.curl = REST + 0.45 + b * 0.6 + look * 0.5 + c * 2.2; o.rot = -0.18 - look * 0.42 + knock * 0.05 + c * 0.7; o.tuck = c * 0.8; o.feel = 0.5 + look * 0.5;
        } else {
          if (was < T4) { snap = 0.22; sx = x; sy = y; leap.bx = x; leap.by = y; }
          const q = clamp((u - T4) / (T5 - T4), 0, 1), e = smooth(0, 1, q) * 0.4 + (1 - Math.pow(1 - q, 1.6)) * 0.6; x = lerp(leap.bx, leap.x, e); y = lerp(leap.by, leap.y, e) - 18 * 4 * e * (1 - e); o.curl = q < 0.2 ? lerp(4, 0.2, q / 0.2) : lerp(0.2, REST, smooth(0.6, 1, q)); o.rot = 0.5 + (TAU - 0.58) * smooth(0, 1, q); o.row = 1; o.tuck = 0;
          if (q >= 1) { leap = null; o.rot = -0.08; o.curl = REST; }
        }
      }
      return {
        update(dt, t, near) {
          if (!V6.motion) { leap = null; if (held && pal()) { const D = dome(); x = D.x - d * 3; y = D.y; o.rot = -0.6; o.curl = REST + 0.9; o.feel = 0.9; } else if (held) { x = y = 0; o.curl = 5.2; o.rot = 0.5; o.tuck = 1; return; } else { x = y = 0; o.rot = -0.08; o.curl = REST; o.feel = 0.1; } o.tuck = 0; o.ph = 1; return; }
          snap = Math.max(0, snap - dt); o.ph += dt * (4 + o.row * 14);
          for (let i = TRAIL.length - 1; i >= 0; i--) if ((TRAIL[i].t += dt) > 0.3) TRAIL.splice(i, 1);
          if (leap) { jump(dt, t); if (leap && ((leap.t > T1 && leap.t < T2) || leap.t > T4) && TRAIL.length < 30) TRAIL.push({ x, y, t: 0 }); return; }
          /* it hangs there and rows now and then, and is in no hurry */
          wait -= dt; if (wait < 0) { wait = 5 + R() * 5; stroke = 1.6; }
          stroke = Math.max(0, stroke - dt); const s = stroke > 0 ? Math.sin((1.6 - stroke) / 1.6 * Math.PI) : 0;
          o.row = approach(o.row, 0.22 + s * 0.78, 5, dt);
          x = approach(x, Math.sin(t * 0.37) * 4 + s * 7 * d, 1.6, dt); y = approach(y, Math.sin(t * 0.71) * 2.4 - s * 3, 1.6, dt);
          o.curl = approach(o.curl, REST + Math.sin(t * 0.9) * 0.1 - s * 0.35, 4, dt); o.rot = approach(o.rot, -0.08 + s * 0.12, 3, dt);
          /* its feelers come round to him; the rest of it is not impressed */
          const a = near > 0.15 ? clamp(Math.atan2(api.sub.y - y, Math.abs(api.sub.x - x)), -0.9, 0.7) * 0.7 - 0.12 : 0.15; o.feel = approach(o.feel, a + Math.sin(t * 0.8) * 0.1, 2.2, dt); o.lx = 1;
        },
        draw(g, X, Y, t) {
          if (out(g, Y, 80, 50)) return;
          const only = ghost(g, X, Y);
          if (!only) {
            for (const q of TRAIL) { const h = hash(Math.round(q.x), 3, 5); if (q.t < 0.24) for (const e of [-1, 0, 1]) if (h > 0.2 + Math.abs(e) * 0.2) g.p(X + Math.round(q.x + (h - 0.5) * 6), Y + Math.round(q.y + e * 9), SL[8]); }
            if (snap > 0) { const r = 10 + (0.22 - snap) * 90; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; for (let e = 0; e < 4 * snap / 0.22; e++) g.p(X + Math.round(sx + Math.cos(a) * (r + e)), Y + Math.round(sy + Math.sin(a) * (r + e) * 0.8), i % 2 ? SL[8] : SL[6]); } }
            api.lit(x, y - 2, (leap ? 52 : 44) * k, (leap ? 0.95 : 0.6) * clamp(1 - (Math.abs(api.sub.y - y) - 20) / 70, 0, 1));
          }
          giant(g, X + x, Y + y, o, t);
        },
        box: () => { const c = clamp((o.curl - 2) / 3, 0, 1); return { x: x + d * 4 * (1 - c), y: y + 1, w: lerp(78, 38, c) * k, h: lerp(34, 38, c) * k }; },
        act() { api.play('animal.giant'); if (!V6.motion) { held = !held; return; } if (leap && leap.t < T5 - 0.25) return; leap = { t: 0, x: 0, y: 0, up: pal() }; wait = 3; },
        _st: () => ({ x, y, leap, o })
      };
    } });

  /* ======================================= the trench's small sea cucumbers
     A see-through loaf on fingers of water: the mud it has eaten shows. No eyes, no hurry */
  const EPAD = pad(38, 28), LOAF = V6.sprite([
    '.....wwwwwww......',
    '...wWWWWWWWWWww...',
    '..wWWWWWWWWWWWWw..',
    '.wWWWggWWWWggWWWw.',
    'wWWgggWgggggWgWWWw',
    'swWWWWWWgWWWWWWwws',
    '.sswwwwwwwwwwwsss.',
    '...dddddddddddd...'], { W: PL[7], w: PL[6], s: PL[5], g: PL[4], d: PL[4] }), FARLEG = col(PL[4]), LEG = [col(PL[6]), col(PL[7]), col(PL[5])];
  /** e = { yaw 0 (right) .. PI, step: the legs' phase, go 0..1 how fast, eat: the phase of its mouth, lift 0..1 } */
  function loaf(g, x, y, e, t) {
    const p = EPAD, S = p.s, b = p.b, c = Math.cos(e.yaw), fx = c >= 0 ? 1 : -1, sq = Math.max(0.55, Math.abs(c)), X0 = 19, Y0 = 24;
    b.fill(0);
    const bob = Math.round(e.go * Math.abs(Math.sin(e.step)) * 1.3), breath = Math.sin(t * 1.1 + e.seed) > 0.3 ? 1 : 0, top = Y0 - 10 - bob, at = u => Math.round(X0 + fx * u * sq), rise = u => Math.round(-e.lift * Math.max(0, u + 1) * 0.5);
    const leg = (u, ph, far) => {
      const fwd = Math.sin(e.step + ph) * 2.2 * e.go, up = Math.round(Math.max(0, Math.cos(e.step + ph)) * 2 * e.go), x0 = at(u), y0 = top + 6 + rise(u), x1 = at(u + fwd + (u > 0 ? 1.4 : -1.4)), y1 = Y0 - (far ? 1 : 0) - up + rise(u);
      for (let j = y0; j <= y1; j++) { const q = (j - y0) / Math.max(1, y1 - y0), xx = Math.round(lerp(x0, x1, q)); S.p(xx, j, far ? FARLEG : LEG[q > 0.7 ? 0 : 1]); if (q < 0.6) S.p(xx - fx, j, far ? FARLEG : LEG[2]); }
    };
    for (const [u, ph] of [[-3.6, 1.5], [0.4, 3.6], [3.6, 5.7]]) leg(u, ph, true);
    const wd = Math.round(18 * sq);
    for (let i = 0; i < wd; i++) { const sx = clamp(Math.floor((i + 0.5) / wd * 18), 0, 17), u = sx - 8.5; for (let j = 0; j < 8; j++) { const v = LOAF.buf[j * 18 + sx]; if (v) S.p(X0 + (fx > 0 ? i - (wd >> 1) : (wd >> 1) - i), top + j + rise(u) - (breath && j < 1 ? 1 : 0), v); } if (breath && sx > 4 && sx < 12) S.p(X0 + (fx > 0 ? i - (wd >> 1) : (wd >> 1) - i), top + rise(u), LEG[1]); }
    for (const [u, ph] of [[-6.4, 0], [-2.2, 2.1], [2.2, 4.2], [6, 6.3]]) leg(u, ph, false);
    /* two long feelers on its back, and the fingers round its mouth that rake the mud in */
    for (const [u, l] of [[3, 5], [6, 5]]) { const sw = Math.sin(t * 1.3 + e.seed + u) * 1.2 - e.go * 2.4; for (let i = 0; i <= l; i++) { const q = i / l; S.p(at(u + q * q * sw + q * 1.2), top + rise(u) - i, q > 0.7 ? FL[4] : LEG[0]); } }
    for (let i = 0; i < 3; i++) { const q = Math.sin(e.eat + i * 2.1), l = 3 + Math.round(q); for (let j = 0; j <= l; j++) S.p(at(8 + i * 0.9 + (j > 1 ? q * 0.8 : 0)), top + 5 + rise(8) + j, j >= l - 1 ? FL[4] : TP.shared[3]); }
    inked(g, p, Math.round(x) - X0, Math.round(y) - Y0);
  }
  N.animal('elpidia', { from: 7900, to: 8300, at: 8074, len: 90, lane: 'floor', on: 'step3', side: 'top',
    make(api) {
      const R = api.rand, wide = api.W >= 260, T = terrace(api, 'step3', 15, 5, wide ? 0 : api.lo.fh < 100 ? -26 : 13), sd = T.side;      // on a narrow frame lower than the red mark of his depth; in a low window over it, for there it is a whole sign
      /* where they walk: from the lip in, but not on under the ruler if there is room */
      const a = Math.min(T.tip + sd * 11, T.end - sd * (wide ? 46 : 12)), z = Math.max(T.tip + sd * 11, T.end - sd * (wide ? 46 : 12)), E = [];
      for (const [x, r, f] of wide ? [[0.06, 6, 0], [0.55, 4, 1], [0.34, 13, 0], [0.96, 12, 1]] : [[0.1, 5, 0], [0.9, 6, 1], [0.45, 13, 0]]) E.push({ i: E.length, x: lerp(a, z, x), r, yaw: f * Math.PI, step: R() * 6, go: 0, eat: R() * 6, lift: 0, seed: R() * 9, path: null, trail: null, age: 0 });
      const LEN = 7 * 18, T0 = 0.3, T1 = 2.35, FADE = 11;
      let run = null;
      /** a way of seven of its own lengths, over the ledge and back: it turns where the ledge ends */
      function plan(e, n) {
        const w = [e.x, e.r], in0 = (n % 8) * 2.5; let x = e.x, r = e.r, h = n % 2 ? Math.PI - e.yaw : e.yaw, turn = 0;
        for (let i = 0; i < LEN; i++) {
          const c = Math.cos(h);
          if (!turn && ((c > 0 && x > z - 7 - in0) || (c < 0 && x < a + 7 + in0))) turn = (r < T.rows / 2 + 1 ? 1 : -1) * Math.sign(c);
          if (turn) { h += turn * 0.21; if (Math.abs(Math.sin(h)) < 0.12 && ((Math.cos(h) > 0) !== (x > (a + z) / 2))) { h = Math.cos(h) > 0 ? 0 : Math.PI; turn = 0; } }
          x += Math.cos(h); r = clamp(r + Math.sin(h) * 0.42 + Math.sin(i * 0.13 + e.seed) * 0.05, 3, T.rows - 2); w.push(x, r);
        }
        return w;
      }
      /** where they end up, they do not stand on each other */
      function plans() {
        const ends = [];
        for (const e of E) {
          let best = null, d = -1;
          for (let n = 0; n < 16; n++) { const w = plan(e, n), x = w[w.length - 2], r = w[w.length - 1], q = ends.reduce((m, [X, R]) => Math.min(m, Math.hypot(x - X, (r - R) * 1.1)), 99) - n * 0.25; if (q > d) { d = q; best = w; } }
          e.path = best; ends.push([best[best.length - 2], best[best.length - 1]]);
        }
      }
      /** off slowly, on at a run, and slowly to a stop */
      const pace = q => (q < 0.15 ? q * q / 0.3 : q < 0.8 ? q - 0.075 : 0.825 - (1 - q) * (1 - q) / 0.4) / 0.825;
      const go = (e, i) => { const n = (e.path.length >> 1) - 1, k = clamp(i, 0, n), q = Math.min(n - 1, Math.floor(k)), f = k - q; e.at = k; const p = e.path; e.x = lerp(p[q * 2], p[q * 2 + 2], f); e.r = lerp(p[q * 2 + 1], p[q * 2 + 3], f); const dx = p[q * 2 + 2] - p[q * 2]; e.yaw = Math.acos(clamp(dx, -1, 1)); };
      return {
        update(dt, t) {
          for (const e of E) { e.eat += dt * 2.6; if (e.path && !run && (e.age += dt) > FADE) e.path = null; }
          if (!run) return;
          const u = run.t += dt;
          for (const e of E) { const i = e.i;
            /* up go the feelers; the hour; and on with lunch */
            const q = clamp((u - T0 - i * 0.07) / (T1 - T0 - i * 0.05), 0, 1), was = e.at || 0;
            go(e, LEN * pace(q));
            const v = dt > 0 ? (e.at - was) / dt : 0; e.go = approach(e.go, clamp(v / 40, 0, 1), 14, dt); e.step += (e.at - was) * 0.62;
            e.lift = smooth(0.02, 0.16, u - i * 0.03) * (1 - smooth(T0 - 0.02, T0 + 0.12, u)) + (q >= 1 ? Math.max(0, Math.sin((u - T1) * 12) * Math.exp(-(u - T1) * 7)) * 0.7 : 0);
          }
          if (u > T1 + 0.5) { run = null; for (const e of E) { e.go = 0; e.lift = 0; e.age = 0; } }
        },
        draw(g, X, Y, t) {
          if (out(g, Y, 30, 50)) return;
          if (!ghost(g, X, Y)) {
            g.blit(T.s, X + T.x, Y + T.y);
            for (const e of E) if (e.path) for (let i = 0, n = Math.floor(e.at || 0) - 5, old = e.age / FADE; i < n; i++) {
              if (i % 2 || (old > 0 && hash(i, 3, Math.round(e.seed * 99)) < old * 1.1)) continue;
              /* the feet of one side, then of the other; between them the mud is raked */
              const m = i % 6, x = Math.round(e.path[i * 2]), y = Math.round(e.path[i * 2 + 1]) + (m === 0 ? 1 : m === 4 ? -1 : 0); if (!T.s.get(x - Math.round(T.x), y + T.dy - T.y) || y >= T.rows - 1) continue;
              if (m === 2) { g.p(X + x, Y + T.dy + y, PL[6]); continue; }
              g.p(X + x, Y + T.dy + y, PL[1]); g.p(X + x + 1, Y + T.dy + y, PL[1]);
            }
            /* the snow of an hour, in two seconds */
            if (run && V6.motion) { const k = smooth(0.1, 0.5, run.t) * (1 - smooth(T1 - 0.3, T1 + 0.2, run.t)); for (let i = 0; i < 26 * k; i++) { const h = hash(i, 1, 8), v = 150 + hash(i, 2, 8) * 120, s = run.t * v + h * 700, x = lerp(T.tip - sd * 14, T.end - sd * 34, hash(i, Math.floor(s / 90), 9)), y = (s % 90) - 90 + 10 * hash(i, 5, 5); for (let j = 0; j < 5; j++) if (y - j < 9) g.p(X + Math.round(x), Y + T.dy + Math.round(y) - j, j ? SL[6] : SL[8]); } }
            api.lit((a + z) / 2, 2 + T.dy, Math.abs(z - a) * 0.62 + 12, (!V6.motion ? 1.3 : run ? 0.85 : 0.5) * clamp(1 - (Math.abs(api.sub.y) - 20) / 70, 0, 1));
          }
          sorted(E, 'r'); for (const e of E) loaf(g, X + e.x, Y + T.dy + e.r, e, t);
        },
        box() { let x0 = 1e9, x1 = -1e9; for (const e of E) { x0 = Math.min(x0, e.x); x1 = Math.max(x1, e.x); } return { x: (x0 + x1) / 2, y: 2 + T.dy, w: x1 - x0 + 22, h: 25 }; },
        act() {
          if (run && run.t < T1) return;
          api.play('animal.elpidia');
          plans(); for (const e of E) { e.at = 0; e.age = 0; }
          if (V6.motion) run = { t: 0 }; else for (const e of E) go(e, LEN);
        },
        _st: () => ({ E, run, a, z })
      };
    } });

  /* ================================================== a meadow of sea lilies
     Animals on stalks: ten feathered arms round a mouth, held out as a dish that looks down the current */
  const LP = pad(60, 66), LX0 = 30, LY0 = 60, VI = TP.music;
  const TINT = [[P.white, VI[3], VI[2], PL[6]], [VI[3], VI[2], VI[1], PL[5]], [VI[2], VI[1], VI[0], PL[4]]].map(a => a.map(c => col(c))), CUP = col(FL[4]);
  /** l = { h its height, R the length of its arms, tier 0 (front) .. 2, seed }, lean (radians), fold 0..1, tilt; crown: without its stalk */
  function lily(g, x, y, l, lean, fold, tilt, t, crown) {
    const p = LP, S = p.s, C = TINT[l.tier]; p.b.fill(0);
    let X = LX0, Y = LY0, a = 0; const n = Math.round(l.h);
    for (let i = 0; i <= n; i++) { const s = i / n; a = lean * (0.25 + 1.0 * s) + Math.sin(s * 3 + l.seed) * 0.07; if (!crown) S.p(Math.round(X), Math.round(Y), i % 5 === 4 ? C[2] : C[3]); X += Math.sin(a); Y -= Math.cos(a); }
    /* it holds on with a small root */
    if (!crown) { S.p(LX0 - 1, LY0, C[2]); S.p(LX0 + 1, LY0, C[2]); }
    /* the arms rise from a cup and bend outward, each with a fringe; those of the far side stand between those of the near one */
    const th = a + tilt * (1 - fold * 0.85), ax = Math.sin(th), ay = -Math.cos(th), px = -ay, py = ax, len = l.R * 1.45, n1 = Math.ceil(len * 1.5), near = l.tier > 1 ? 5 : 7;
    for (let pass = 0; pass < 2; pass++) {
      const m = pass ? near : near - 1;
      for (let k = 0; k < m; k++) {
        const g0 = pass ? k / (m - 1) * 2 - 1 : (k + 0.5) / m * 2 - 1, w = Math.sin(t * 1.25 + l.seed * 3 + k * 1.9 + pass) * 0.07, sp = lerp(g0 * (1 + w), g0 * 0.2, clamp(fold, 0, 1)), up = len * (1 - 0.3 * g0 * g0) * (pass ? 1 : 0.94) * lerp(1, 0.96, fold), fringe = 1 - fold > 0.4 && l.tier < 2;
        for (let i = 0; i <= n1; i++) {
          const u = i / n1, r = l.R * sp * (0.35 * u + 0.75 * u * u) * 1.05, A = up * (1.18 * u - 0.18 * u * u - 0.32 * Math.abs(sp) * u * u * u), xx = Math.round(X + ax * (A + 1) + px * r), yy = Math.round(Y + ay * (A + 1) + py * r + (pass ? 0 : -1));
          S.p(xx, yy, pass ? (u > 0.82 ? C[1] : C[0]) : C[2]);
          if (fringe && pass && i % 3 === 1 && u > 0.3) { const sd = g0 < 0 ? -1 : 1; if (!S.get(xx + sd, yy)) S.p(xx + sd, yy, C[2]); }
        }
      }
    }
    S.p(Math.round(X), Math.round(Y), CUP); S.p(Math.round(X + px), Math.round(Y + py), C[1]); S.p(Math.round(X - px), Math.round(Y - py), C[1]);
    inked(g, p, Math.round(x) - LX0, Math.round(y) - LY0);
  }
  N.animal('lily', { from: 8900, to: 9400, at: 9137, len: 100, lane: 'floor', on: 'step2', side: 'top',
    make(api) {
      /* in a low window the red sign of his depth hangs on this side, level with the ledge: there the meadow is short and stands over it */
      const R = api.rand, flat = api.lo.fh < 100, T = terrace(api, 'step2', 14, 5, flat ? -18 : 0), sd = T.side, room = Math.abs(T.end - T.tip), wide = room > 90, L = [];
      const row = (n, tier, r, h, dh, arm, a, b) => { for (let i = 0; i < n; i++) L.push({ tier, x: T.tip + sd * (lerp(a, b, (i + 0.5) / n) + (R() - 0.5) * (b - a) / n * 0.5), y: r + Math.round((R() - 0.5) * 2), h: (h + R() * dh) * (flat ? 0.5 : 1), R: arm + R() * 1.5, seed: R() * 6.28, fold: 0, l: 0, v: 0, late: R(), hit: -1 }); };
      const end = wide ? Math.min(room - 6, 104) : room;
      row(wide ? 9 : 6, 2, 1, 10, 7, 5, 16, end); row(wide ? 5 : 3, 1, 6, 14, 8, 6.2, 6, end); row(wide ? 4 : 3, 0, 12, 19, 7, 8.6, 9, wide ? end - 16 : end - 4);
      L.filter(l => !l.tier).sort((p, q) => Math.abs(p.x - T.tip) - Math.abs(q.x - T.tip))[0].shy = true;
      let puff = null, held = false, was = null, wash = 0;
      const D = l => Math.abs(l.x - T.tip);
      return {
        update(dt, t, near) {
          if (!V6.motion) { for (const l of L) { l.fold = held ? 1 : 0; l.l = held ? 0.3 * sd : 0.06 * -sd; } return; }
          /* he goes by: the water he moves leans on them */
          const vy = was === null || dt <= 0 ? 0 : (api.sub.y - was) / dt; was = api.sub.y; wash = approach(wash, near > 0.25 ? clamp((Math.abs(vy) - 14) / 90, 0, 1) : 0, 5, dt);
          if (puff) { puff.t += dt; if (puff.t > 4.2) puff = null; }
          for (const l of L) {
            let want = wash * clamp(1.25 - D(l) / 80, 0, 1), push = wash * 0.5;
            if (puff) {
              const u = puff.t - 0.12 - D(l) / 150; if (u > 0 && l.hit !== puff.n) { l.hit = puff.n; l.v += 7.5 * sd * (1 - D(l) / 260); }
              /* shut at once; open again one by one; and one of them only looks, first */
              const open = 1.15 + l.late * 1.0, shy = l.shy ? smooth(1.0, 1.2, u) * 0.55 * (1 - smooth(1.5, 1.62, u)) : 0;
              if (u > 0) want = Math.max(want, smooth(0, 0.16, u) * (1 - smooth(l.shy ? 2.5 : open, (l.shy ? 2.5 : open) + 0.9, u)) - shy);
            }
            l.fold = approach(l.fold, want, want > l.fold ? 13 : 5, dt);
            const rest = -sd * 0.05 + 0.13 * Math.sin(t * 0.85 - l.x * 0.055 * sd) + push * sd;
            l.v += ((rest - l.l) * 34 - l.v * 4.2) * dt; l.l += l.v * dt;
          }
        },
        draw(g, X, Y, t) {
          if (out(g, Y, 48, 34)) return;
          const only = ghost(g, X, Y);
          if (!only) {
            g.blit(T.s, X + T.x, Y + T.y);
            api.lit(T.tip + sd * end * 0.4, -17 + T.dy, end * 0.62 + 32, 0.9 * clamp(1 - (Math.abs(api.sub.y + 8) - 20) / 70, 0, 1));
          }
          Y += T.dy;
          for (const l of L) lily(g, X + l.x, Y + l.y, l, l.l, l.fold, -sd * 0.42, t, only);                    // the cream line goes round the crowns; round every stalk it is a fence
          /* what the water carries over them */
          if (!only && puff && puff.t < 1) for (let i = 0; i < 16; i++) { const h = hash(i, 2, 5), u = puff.t * 1.5 - h * 0.35; if (u <= 0 || u > 1) continue; const e = 1 - Math.pow(1 - u, 2), x = T.tip + sd * lerp(-22, end + 8, e), y = -6 - hash(i, 3, 5) * 26 + Math.sin(u * 5 + i) * 3; for (let j = 0; j < 5 * (1 - u) + 1; j++) g.p(X + Math.round(x) - sd * j, Y + Math.round(y), j < 2 ? SL[8] : SL[6]); }
        },
        box: () => ({ x: T.tip + sd * (end * 0.5 - 2), y: -9 + T.dy, w: end + 6, h: 42 }),
        act() { api.play('animal.lily'); if (!V6.motion) { held = !held; return; } if (puff && puff.t < 1.2) return; puff = { t: 0, n: R() }; },
        _st: () => ({ L, puff })
      };
    } });

  /* =============================================================== the floor */
  /** how far below the wall's foot a thing lies: k 0 there, 1 at the frame's lower edge (where the camera stands down here: dive-scene.js, topFor) */
  function mud(api, k) { const lo = api.lo, H = api.H, aim = Math.round(lo.top + lo.fh * (lo.tall ? 0.42 : lo.fh < 100 ? 0.6 : 0.5)); return Math.round((H - Math.max(aim + 15, Math.round(H * (lo.tall ? 0.8 : 0.74)))) * k); }

  /* ======================================================= the xenophyophore
     One cell that builds itself a house of mud: sheet behind sheet, their edges ruffled. Nothing
     about it moves, or so it seems. TONE and RAD are made once: how light a place is, and how far out it lies */
  function ruffles(w, h, seed, sheets) {
    const T = new Float32Array(w * h).fill(-1), D = new Float32Array(w * h), cx = w / 2 - 0.5, cy = h * 0.97, many = n => 4 + n * 0.9;
    /* a sheet's edge is a row of round lobes with a tuck between them */
    const lobe = (a, n) => Math.sqrt(Math.abs(Math.sin(a * many(n) / 2 + n * 1.9 + seed + Math.sin(a * 2 + n + seed) * 0.5)));
    const out = (a, n) => ((n - 0.25) / (sheets - 0.25)) * (0.76 + 0.24 * lobe(a, n) + (WA.vn(a * 2 + 9, n * 3 + seed) - 0.5) * 0.24);
    for (let n = sheets; n > 0; n--) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (x - cx) / (w * 0.5), dy = (y - cy) / (h * 0.97), r = Math.hypot(dx, dy); if (y > cy - 1.5 + WA.vn(x / 3.1, seed + 4) * 2.4) continue;
      const a = Math.atan2(dy, dx), R = out(a, n); if (r > R) continue;
      const e = (R - r) * h * 0.97, i = y * w + x, L = lobe(a, n);
      T[i] = e < 1.1 ? 4.7 - Math.max(0, dx) * 1.1 : 2.9 + (L - 0.75) * 2.6 - Math.min(1.9, e / 4.2) - dx * 0.9; D[i] = R;
    }
    return { w, h, T, D };
  }
  const HOUSE = ramp(PL[1], PL[2], PL[3], PL[4], PL[5], PL[6], PL[7]), CELL = pad(76, 70);
  /** glow(d): how much lighter it is there, by how far out; tall: rows it has grown */
  function xeno(g, x, y, X, tall, light, base) {
    const { w, h, T, D } = X, p = CELL, H = h + tall; p.b.fill(0);
    for (let j = 0; j < H; j++) { const sy = Math.min(h - 1, Math.floor(j * h / H)); for (let i = 0; i < w; i++) { const q = sy * w + i, v = T[q]; if (v < 0 && D[q] === 0) continue; const n = v + base + light(D[q], i) + (bay(i, j) - 0.5) * 0.5; p.b[(j + 20) * p.w + i + 6] = HOUSE[clamp(Math.floor(n), 0, 6)]; } }
    inked(g, p, Math.round(x - w / 2) - 6, Math.round(y) - H - 20 + 1);
  }
  N.animal('xeno', { from: 10500, to: 10935, at: 10935, len: 90, lane: 'floor', on: 'floor', side: 'top',
    make(api) {
      const W = api.W, H = api.H, lo = api.lo, k = lo.fh < 100 ? 0.72 : W < 260 ? 0.86 : 1, hx = (api.lane.x0 + api.lane.x1) / 2, x = Math.round(-W * (W < 260 ? 0.285 : 0.272)) - hx, y = mud(api, lo.tall ? 0.42 : lo.fh < 100 ? 0.5 : 0.34);
      const X = ruffles(Math.round(54 * k), Math.round(36 * k), 3, 5), FIELD = [], R = api.rand;
      /* more of them, small, out on the mud where the light ends: [x, how near, size] */
      for (const [q, d, z] of W < 260 ? [[-0.12, 0.2, 0.26], [0.36, 0.1, 0.3], [-0.38, 0.86, 0.42], [0.1, 0.92, 0.3], [0.45, 0.34, 0.24]] : [[-0.46, 0.05, 0.34], [-0.13, 0.86, 0.46], [0.13, 0.07, 0.26], [0.33, 0.05, 0.32], [-0.4, 0.8, 0.36], [0.455, 0.42, 0.4], [-0.07, 0.36, 0.2]]) FIELD.push({ x: Math.round(q * W) - hx, y: mud(api, d) + 1, X: ruffles(Math.round(54 * k * z), Math.round(33 * k * z), FIELD.length * 7 + 1, 3) });
      let hi = null, held = false, slow = 0;
      const none = () => 0;
      /** a thread of itself, put out to wave with: u 0..1 how far, a: where it leans */
      function thread(g, X0, Y0, len, a, t) {
        const p = CELL, S = p.s; p.b.fill(0); let xx = 20, yy = 66, h = a * 0.15;
        for (let i = 0; i < len; i++) { const s = i / len; h += (a - h) * 0.12; S.p(Math.round(xx), Math.round(yy), i % 4 === 3 ? FL[4] : PL[7]); if (s < 0.3) S.p(Math.round(xx) + 1, Math.round(yy), PL[6]); xx += Math.sin(h); yy -= Math.cos(h); }
        if (len > 9) for (const d of [-0.9, -0.3, 0.3, 0.9]) for (let i = 0; i < 3.6; i += 0.7) S.p(Math.round(xx + Math.sin(h + d) * i), Math.round(yy - Math.cos(h + d) * i), i > 2.6 ? FL[4] : PL[7]);
        inked(g, p, Math.round(X0) - 20, Math.round(Y0) - 66);
      }
      return {
        update(dt) { slow += dt; if (hi && (hi.t += dt) > 4) hi = null; },
        draw(g, X0, Y0, t) {
          if (out(g, Y0, 64, 200)) return;
          const only = ghost(g, X0, Y0);
          if (!only) { for (const f of FIELD) { xeno(g, X0 + f.x, Y0 + f.y, f.X, 0, none, -0.5); api.lit(f.x, f.y - 5, 26, 0.75 * clamp(1.25 - Math.abs(f.x - api.sub.x) / (W * 0.42), 0, 1)); } api.lit(x + 4, y - 12 * k, 48 * k, 1.1 * clamp(1 - (Math.abs(api.sub.y) - 20) / 60, 0, 1)); }
          const u = hi ? hi.t : held ? 9 : -1, side = api.sub.x > x ? 1 : -1;
          /* the light climbs through it, sheet by sheet; it stands a little taller; and something comes up to say hello back */
          const grow = held ? 1 : u < 0 ? 0 : smooth(0.1, 1, u) * (1 - smooth(3.1, 3.9, u)), front = u * 1.25;
          const pulse = u >= 0 && !held ? d => 2.2 * Math.max(0, 1 - Math.abs(front - d) / 0.3) + grow * 0.5 : held ? () => 0.9 : d => 0.7 * Math.max(0, 1 - Math.abs((slow / 7 % 1) * 2 - d) / 0.25);
          const len = held ? 21 * k : u < 0 ? 0 : 21 * k * smooth(0.75, 1.25, u) * (1 - smooth(3, 3.45, u));
          if (!only) for (let i = -X.w / 2 + 3; i < X.w / 2 + 3; i++) if (bay(i + 90, 1) < 0.8) { g.p(X0 + x + Math.round(i), Y0 + y, PL[1]); if (Math.abs(i) < X.w * 0.4 && bay(i + 90, 2) < 0.5) g.p(X0 + x + Math.round(i), Y0 + y + 1, PL[2]); }
          if (len > 1 && !only) api.lit(x + side * 9 * k, y - X.h - 6, 20, 1);
          if (len > 1) thread(g, X0 + x + side * 7 * k, Y0 + y - X.h * 0.62, Math.round(len), side * (0.3 + (held ? 0.35 : 0.62 * Math.sin((u - 1.25) * 9.4) * smooth(1.2, 1.4, u) * (1 - smooth(2.85, 3.05, u)))), t);
          xeno(g, X0 + x, Y0 + y, X, Math.round(grow * 2), pulse, 0.35);
        },
        box: () => ({ x, y: y - X.h / 2 - (hi || held ? 4 : 0), w: X.w, h: X.h + (hi || held ? 12 : 0) }),
        act() { api.play('animal.xeno'); if (!V6.motion) { held = !held; return; } if (hi && hi.t < 3) return; hi = { t: 0 }; },
        _st: () => ({ hi, x, y })
      };
    } });

  /* ==================================================== the swarm at the bottom
     Small amphipods that are nowhere until something falls. When he lands they are gone; it is
     quiet; and then one comes back to see what it was, and others after it */
  const CRUMB = V6.sprite(['....WWWw....', '..WWwwWwww..', '.WWwwwwwwwd.', 'WwwwWWwwwwdd', 'WwWwwwwwWwwd', 'wwwwwwdwwwdd', '.wwdwwwwwdd.', '..dddwwddd..', '....dddd....'], { W: PL[6], w: WD[4], d: WD[2] });
  N.animal('crumbs', { from: 10500, to: 10935, at: 10935, len: 90, lane: 'floor', on: 'floor', side: 'top',
    make(api) {
      const W = api.W, lo = api.lo, R = api.rand, hx = (api.lane.x0 + api.lane.x1) / 2, F = mud(api, 1), narrow = W < 260, cx = Math.round(W * (lo.fh < 100 ? 0.2 : narrow ? 0.24 : 0.25)) - hx, cy = mud(api, lo.tall ? 0.62 : lo.fh < 100 ? 0.72 : 0.6);
      const x0 = -W / 2 - hx, x1 = W / 2 - hx, rx = lo.fh < 100 ? 24 : narrow ? 34 : 46, ry = Math.min(9, F * 0.18), ALL = 26, HOME = narrow ? 6 : 8;
      /* A = one of them: where it is, z how high over the mud, where to, what it is up to */
      const A = []; for (let i = 0; i < ALL; i++) { const h = q => hash(i, q, 31), at = i / HOME * TAU + 0.5; A.push({ i, x: cx + Math.cos(at) * rx * (0.45 + 0.5 * h(1)), y: cy + Math.sin(at) * ry, z: 0, f: h(2) > 0.5 ? 1 : -1, k: i < HOME ? 'idle' : 'off', t: 0, wait: h(3) * 4, leg: h(4) * 4, big: h(5), sx: 0, sy: 0, tx: 0, ty: 0, T: 1, up: 0, curl: 0 }); }
      let feast = null, landed = 0, down = api.depth() >= N.FLOOR - 1, held = false;
      /** off it goes: an arc from here to there */
      const hop = (a, x, y, T, up, k) => { a.sx = a.x; a.sy = a.y; a.sz = a.z; a.tx = x; a.ty = y; a.T = T; a.up = up; a.t = 0; a.k = k; if (Math.abs(x - a.x) > 1) a.f = x > a.x ? 1 : -1; };
      const spot = me => {
        let best = null, d = -1;
        for (let n = 0; n < 5; n++) { const a = R() * TAU, r = 0.3 + 0.7 * R(), x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r; let q = 99; for (const b of A) if (b !== me && b.i < HOME && b.k !== 'off') { const X = b.k === 'hop' ? b.tx : b.x, Y = b.k === 'hop' ? b.ty : b.y; q = Math.min(q, Math.hypot(x - X, (y - Y) * 2)); } if (q > d) { d = q; best = [x, y]; } }
        return best;
      };
      const away = i => { const h = hash(i, 9, 31); return h < 0.4 ? [x1 + 14, cy - 30 + hash(i, 8, 31) * 50] : h < 0.62 ? [x0 - 14, cy + 4 + hash(i, 8, 31) * F * 0.3] : [cx + (hash(i, 7, 31) - 0.4) * W * 0.7, cy + F * 0.5 + 16]; };
      const HEAP = i => { const a = i * 2.4, r = 0.5 + 0.5 * ((i * 0.618) % 1), c = Math.cos(a), q = Math.sin(a); return [cx + c * r * 21, cy + q * r * 6.5, Math.max(0, (0.9 - r) * 9)]; };
      const FALL = 0.62, IN = 0.75, GONE = 2.7, END = 4.1;
      function eat(dt) {
        const was = feast.t, u = feast.t += dt;
        for (const a of A) {
          const come = IN + (a.i / ALL) * 0.85, last = a.i === HOME;
          if (last) { if (was < GONE + 0.12 && u >= GONE + 0.12) { a.x = x1 + 12; a.y = cy + 3; a.z = 6; hop(a, cx + 5, cy, 0.42, 9, 'late'); } continue; }
          if (was < come && u >= come) { const [x, y] = HEAP(a.i); if (a.k === 'off') { [a.x, a.y] = away(a.i); a.z = 8 + a.big * 26; } hop(a, x, y, 0.34 + a.big * 0.3, 8 + a.big * 16, 'come'); a.spin = a.big > 0.45 ? 1 : 0; }
          if (was < GONE && u >= GONE) { a.k = 'done'; a.x -= (a.x - cx) * 0.386; a.y -= (a.y - cy) * 0.386; }
          if (a.k === 'done' && u >= GONE + 0.2 + a.big * 0.22) { const [x, y] = a.i < HOME ? spot(a) : away(a.i); hop(a, x, y, 0.4 + a.big * 0.35, 10 + a.big * 14, a.i < HOME ? 'hop' : 'leave'); }
        }
        if (u > END) { feast = null; }
      }
      return {
        update(dt, t) {
          if (!V6.motion) { feast = null; for (const a of A) { a.z = 0; if (held) { const [x, y, z] = HEAP(a.i); a.x = x; a.y = y; a.z = z; a.k = 'eat'; a.f = x > cx ? -1 : 1; } else { const at = a.i / HOME * TAU + 0.5; a.x = cx + Math.cos(at) * rx * (0.5 + 0.45 * hash(a.i, 1, 31)); a.y = cy + Math.sin(at) * ry; a.k = a.i < HOME ? 'idle' : 'off'; } } return; }
          /* the submarine sets down: a flick of tails, and nobody is there */
          const on = api.depth() >= N.FLOOR - 1; if (on && !down) { landed = 0; for (const a of A) if (a.k !== 'off' && !feast) { const s = a.x > cx - 10 ? 1 : -1; hop(a, s > 0 ? x1 + 16 : x0 - 16, a.y - 10, 0.5 + a.big * 0.3, 20, 'leave'); } } down = on; landed += dt;
          if (feast) eat(dt);
          for (const a of A) {
            a.t += dt; a.curl = Math.max(0, a.curl - dt);
            if (/^(hop|come|leave|late)$/.test(a.k)) {
              const q = clamp(a.t / a.T, 0, 1), e = a.k === 'leave' ? q * q * 0.5 + q * 0.5 : 1 - Math.pow(1 - q, 1.7); a.leg += dt * 26;
              a.x = lerp(a.sx, a.tx, e) + (a.spin && a.k === 'come' ? Math.sin(q * TAU) * 9 * (1 - q) : 0); a.y = lerp(a.sy, a.ty, e); a.z = lerp(a.sz || 0, a.k === 'come' ? HEAP(a.i)[2] : 0, e) + a.up * 4 * q * (1 - q);
              if (q >= 1) { a.t = 0; a.k = a.k === 'come' ? 'eat' : a.k === 'leave' ? 'off' : a.k === 'late' ? 'look' : 'idle'; a.wait = 1.2 + R() * 4.5; a.spin = 0; }
            } else if (a.k === 'eat') { a.leg += dt * 18; a.f = a.x > cx ? -1 : 1; }
            else if (a.k === 'look') { a.leg += dt * 3; const n = Math.floor(a.t / 0.24); a.f = n % 2 ? 1 : -1; if (a.t > 0.96) { const [x, y] = away(a.i); hop(a, x, y, 0.7, 12, 'leave'); } }
            else if (a.k === 'idle' && !feast) {
              a.leg += dt * (Math.sin(t * 0.7 + a.i * 2) > 0.5 ? 7 : 0.8); a.wait -= dt;
              if (a.wait < 0) { const [x, y] = spot(a); hop(a, x, y, 0.45 + R() * 0.3, 4 + R() * 9, 'hop'); a.curl = 0.09; }
            }
          }
          /* life after all */
          if (!feast) { let n = 0; for (const a of A) if (a.i < HOME && a.k !== 'off') n++; const due = down ? (landed < 2.6 ? 0 : landed < 4.2 ? 1 : landed < 6 ? 3 : HOME) : HOME; if (n < due) { const a = A.find(q => q.i < HOME && q.k === 'off'); if (a) { const s = n ? spot(a) : [cx - rx * 0.55, cy - 1]; a.x = n % 3 === 1 ? cx + 10 : x1 + 12; a.y = n % 3 === 1 ? cy + F * 0.45 + 14 : cy; a.z = 4; hop(a, s[0], s[1], n ? 0.7 : 1.1, 10, 'hop'); } } }
        },
        draw(g, X, Y, t) {
          if (out(g, Y, 60, 200)) return;
          const only = ghost(g, X, Y);
          if (!only) api.lit(cx, cy - 4, rx + 40, 1.25 * clamp(1 - (Math.abs(api.sub.y) - 20) / 60, 0, 1));
          const u = feast ? feast.t : held ? 2 : -1;
          if (!only) for (const a of A) if (a.k !== 'off' && a.z < 14) { const w = a.z < 5 ? 4 : 2; g.hl(X + Math.round(a.x) - (w >> 1), Y + Math.round(a.y) + 1, w + 1, PL[2]); }
          sorted(A, 'y');
          /* how much there is left of it; as it shrinks, the ring round it does */
          const left = held || u < 0 ? 1 : 1 - 0.92 * Math.pow(clamp((u - 1.15) / (GONE - 1.15), 0, 1), 1.7), pull = feast && u < GONE ? 0.42 * (1 - left) : 0;
          let crumbed = u < 0 || u > GONE;
          const crumb = () => {
            crumbed = true; const q = clamp(u / FALL, 0, 1), sx = api.sub.x + 14, sy = api.sub.y + 6, x = lerp(sx, cx, 1 - (1 - q) * (1 - q)), y = lerp(sy, cy - 3, q * q * 0.7 + q * 0.3) - Math.sin(q * Math.PI) * 14;
            const p = CELL, w = CRUMB.W, h = CRUMB.H; p.b.fill(0); if (!only) api.lit(x, y, 18, 0.9);
            /* it goes in bites, from outside in */
            for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = CRUMB.buf[j * w + i], d = Math.hypot((i - w / 2 + 0.5) / 6, (j - h + 0.5) / 9); if (c && d + hash(i >> 1, j >> 1, 6) * 0.3 < left * 1.7) p.b[(j + 20) * p.w + i + 20] = c; }
            inked(g, p, X + Math.round(x) - 26, Y + Math.round(y) - 25);
          };
          for (const a of A) {
            if (a.k === 'off') continue;
            if (!crumbed && a.y > cy - 2) crumb();
            const jit = a.k === 'eat' && V6.motion ? Math.round(Math.sin(t * 21 + a.i * 2)) : 0, k = a.curl > 0 || (/^(come|leave)$/.test(a.k) && a.big > 0.6 && a.t < 0.12) ? -1 : Math.floor(a.leg) & 3;
            const near = a.k === 'eat' ? pull : 0;
            shrimp(g, X + a.x + jit - (a.x - cx) * near, Y + a.y - a.z - 3 - (a.y - cy) * near, a.f, k);
          }
          if (!crumbed) crumb();
          if (!only && feast && u > FALL && u < FALL + 0.7) { const q = (u - FALL) / 0.7; for (let i = -9; i <= 9; i++) for (let j = 0; j < 4; j++) if (Math.abs(i) < 3 + q * 7 && bay(i + 20, j + (q * 6 | 0)) < (1 - q) * 0.8) g.p(X + cx + i, Y + cy - j - Math.round(q * 2), PL[5]); }
        },
        box: () => ({ x: cx, y: cy - 5, w: feast || held ? 52 : rx * 2, h: feast || held ? 24 : ry * 2 + 12 }),
        act() { api.play('animal.crumbs'); if (!V6.motion) { held = !held; return; } if (feast && feast.t < END - 0.6) return; feast = { t: 0 }; },
        _st: () => ({ A, feast, landed, cx, cy })
      };
    } });
})();
