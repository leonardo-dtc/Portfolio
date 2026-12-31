'use strict';
/* v6 · micro-slide.js: the first place of the journey through the microscope, what
   you see when you look in (slide), and one cell that becomes two (division).
   Round eight; Leonardo, 2026-12-28, asked for cell division by name.

   slide: the round field of the eyepiece, 2 pixels to a micrometer. Living cells
   lie flat on the glass, dyed so that they glow in the dark: the nuclei blue, the
   actin at their edges red, the tubes of the skeleton green (Leonardo, 2026-12-30:
   no choice of lights, so there is only this picture). Everything that lies still is
   baked once (bake, m.MIX). A frame only shifts the rows and columns a little, so
   that all of it breathes. What moves by itself is drawn on top: the ends of the
   tubes, the ball, the rods, the white blood cell (a skin round a few lumps, all of
   it new each frame).

   division: the whole process is one number, T, from 0 (a cell at rest) to 7 (two
   cells); step i runs it from i to i + 1, and everything in the picture is worked
   out from T alone, so any moment can be shown (_st().set(T)). `zoom` is only for
   starting over: one of the two comes to the middle and grows.

   What has to stay true when something is changed here:
   - Living cells have no color of their own. What glows here are dyes, but the words
     leave that out: nothing on the page speaks of lights or dyes.
   - 8 chromosomes: four lengths, two of each, one violet and one rose (one from
     each parent). Two of a length never stand side by side.
   - Each is two copies, side by side, from prophase until anaphase, and one copy
     after it. Every copy's middle hangs on fibers from its own side only.
   - The middle leads and the arms trail. All of them let go at the same moment.
   - The nucleus is not there while the spindle works. The ring pulls in from the
     outside; nothing grows from the middle out (that is a plant).
   - Each new cell gets one centrosome, half of the mitochondria, half of the rest. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.micro || !V6.micro.art || !V6.micro.me) return;
  const N = V6.micro, A = N.art, { HUE, PART, TONE, INK, CREAM, WHITE, TAU, ramp, noise } = A;
  const { col, bay, hash, clamp, lerp, rng, ease } = V6, P = V6.PAL, SL = P.slate, PL = P.plum, FL = P.flame, LN = P.ladder.night, TP = P.topic, LD = P.ladder.dusk, RED = P.groton;
  const smooth = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u)), part = (T, a, b) => smooth((T - a) / (b - a)), bump = u => (u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI));
  /** a value along T from [t0, v0, t1, v1, ...], easing in and out of every one */
  function keyed(T, k) { if (T <= k[0]) return k[1]; for (let i = 2; i < k.length; i += 2) if (T <= k[i]) return lerp(k[i - 1], k[i + 1], smooth((T - k[i - 2]) / (k[i] - k[i - 2]))); return k[k.length - 1]; }

  /* =================================================================== slide */
  /* a cell that lies flat on glass is held at a few points of its edge, and hangs between them. [angle, px, k]: the points,
     and how far the edge bows between one and the next (under 1 inward, over 1 out: a front that crawls). nuc: x, y, a, b, turn;
     mt: how many tubes its skeleton has */
  const KIND = {
    hero: { v: [[-168, 47, 1.2], [-122, 45, 1.2], [-66, 37, 0.74], [-6, 61, 0.7], [47, 34, 0.8], [101, 38, 0.84], [150, 44, 1.16]], nuc: [5, 1, 14, 10.5, -0.2], mt: 40 },
    spindle: { v: [[180, 38, 0.5], [-92, 10, 0.55], [2, 40, 0.5], [88, 10, 0.55]], nuc: [-2, 0, 9, 5.5, 0.05], mt: 18 },
    star: { v: [[-88, 32, 0.5], [-12, 30, 0.56], [62, 30, 0.5], [142, 34, 0.52], [-152, 23, 0.6]], nuc: [0, 1, 8.5, 7, 0.5], mt: 15 },
    tile: { v: [[-142, 27, 0.96], [-74, 25, 0.96], [-4, 27, 0.95], [70, 25, 0.97], [138, 27, 0.95]], nuc: [-3, 2, 9.5, 7.5, 0.3], mt: 17 },
    fan: { v: [[-68, 25, 1.3], [0, 30, 1.3], [66, 25, 0.78], [178, 24, 0.66]], nuc: [-4, 0, 7.5, 8.5, 0], mt: 14 }
  };
  /* [u, v, kind, turn, size]: shares of the field's radius from its middle; the first is the way in, what comes later lies over what came before */
  const PLAN = {
    wide: { cells: [[-0.1, 0.05, 'hero', 0, 1], [-0.63, -0.42, 'spindle', -0.62, 1.05], [-0.02, -1.0, 'tile', 0.2, 0.95], [0.46, -0.9, 'tile', 1.4, 0.95], [0.82, -0.02, 'star', 0.3, 1.05], [-0.8, 0.12, 'fan', 2.5, 0.95], [0.0, 0.67, 'spindle', 0.16, 1.1], [-0.36, -1.02, 'star', 0, 1], [0.9, 0.42, 'fan', -0.9, 0.85], [-0.62, 0.78, 'star', 0.9, 0.8]], ball: [0.46, -0.4], hunter: [0.43, 0.42], me: [-0.5, 0.5] },
    tall: { cells: [[-0.05, 0.02, 'hero', 0.12, 0.98], [-0.5, -0.5, 'spindle', -0.7, 1], [0.02, -0.82, 'tile', 0.2, 0.95], [0.74, -0.16, 'star', 0.4, 0.95], [-0.72, 0.22, 'fan', 2.3, 0.85], [-0.02, 0.92, 'spindle', 0.1, 1.1], [0.42, -0.98, 'tile', 1, 0.9], [-0.42, -0.95, 'star', 0, 0.9]], ball: [0.38, -0.5], hunter: [0.4, 0.54], me: [-0.42, 0.58] },
    low: { cells: [[-0.02, 0.0, 'hero', 0, 0.92], [-0.45, -0.62, 'spindle', -0.4, 1.05], [0.2, -0.7, 'tile', 0.2, 1], [0.93, -0.1, 'star', 0.3, 0.9], [-0.92, -0.2, 'fan', 2.5, 0.9], [0.1, 0.62, 'spindle', 0.1, 1]], ball: [0.5, -0.22], hunter: [0.62, 0.26], me: [-0.56, 0.12] }
  };
  N.place('slide', { up: 'lab', create(api) {
    const him = N.me({ R: 16, facing: 1 }), way = A.way(api, { next: () => S.cell });
    const S = { up: way.S, in: way.I, cell: api.spot('cell', { travel: true, on: () => api.go('cell') }), dividing: api.spot('dividing', { travel: true, on: () => api.go('division') }), hunter: api.spot('hunter', { on: feed }), me: api.spot('me', { on: swim }) };
    let m = null;
    /* the three dyes */
    const BLUE = ramp(LN[3], TP.rink[0], TP.rink[1], TP.rink[2], TP.rink[3]), REDS = ramp(P.flameDeep, RED[0], RED[1], RED[2], RED[3], RED[4]), GREEN = ramp('#0d2a24', TP.build[0], TP.build[1], TP.build[2], TP.build[3]);

    /* ------------------------------------------------------------ the plan */
    function layout(l) {
      way.layout(l); him.fit(l);
      const { W, H, top, bot, fh, tall } = l, low = fh < 110 && !tall;
      if (m && m.W === W && m.H === H && m.top === top && m.px === l.px) return;
      const r = Math.round(tall ? Math.min(W * 0.7, (fh - 84) / 2) : low ? W * 0.36 : Math.min(W * 0.36, H * 0.6)), Q = tall ? PLAN.tall : low ? PLAN.low : PLAN.wide;
      m = { W, H, px: l.px, top, bot, tall, low, Q, r, k: r / 115, cx: Math.round(tall ? W / 2 : W * 0.5), cy: Math.round(tall ? top + Math.max(46, (fh - 2 * r) * 0.5) + r : low ? top + 26 : (top + bot) / 2 - 1) };
      m.at = (u, v) => [m.cx + u * r, m.cy + v * r];
      m.ball = m.at(...Q.ball).map(Math.round).concat(Math.max(9, Math.round(17 * m.k)));
      m.home = m.at(...Q.me); m.den = m.at(...Q.hunter);
      S.hunter.side(tall ? 'bottom' : 'left'); S.dividing.side(tall ? 'top' : 'left'); S.cell.side(tall ? 'bottom' : 'left');
      bake();
      him.at(...m.home); release();
    }
    /** a cell's edge as a closed line of points a pixel apart, in the frame */
    function edgeOf(c) {
      const K = KIND[c.kind], ca = Math.cos(c.turn), sa = Math.sin(c.turn), z = c.size * m.k, pts = K.v.map(q => { const a = q[0] / 180 * Math.PI, d = q[1] * z * (0.95 + 0.1 * hash(c.seed, q[0], 3)); return [Math.cos(a) * d, Math.sin(a) * d]; }), out = [];
      pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], f = K.v[i][2], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, cx = x * (2 * f - 1), cy = y * (2 * f - 1), n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * 1.3); for (let j = 0; j < n; j++) { const u = j / n, w = 1 - u; out.push([w * w * p[0] + 2 * w * u * cx + u * u * q[0], w * w * p[1] + 2 * w * u * cy + u * u * q[1]]); } });
      /* the corners are round: a running mean over a few pixels */
      const n = out.length, R = Math.max(1, Math.round(2 * z)), E = []; for (let i = 0; i < n; i++) { let x = 0, y = 0; for (let j = -R; j <= R; j++) { const p = out[(i + j + n) % n]; x += p[0]; y += p[1]; } x /= 2 * R + 1; y /= 2 * R + 1; const w = 0.9 * z * Math.sin(i * 0.21 + c.seed); const l = Math.hypot(x, y) || 1; x += x / l * w; y += y / l * w; E.push([c.x + x * ca - y * sa, c.y + x * sa + y * ca]); }
      return E;
    }
    /** everything that lies on the glass: FB, FR, FG how brightly each dye shows, 0 to 5; IDS whose pixel it is; MIX what is seen of all that */
    function bake() {
      const { W, H, k, Q } = m, FB = new Uint8Array(W * H), FR = new Uint8Array(W * H), FG = new Uint8Array(W * H), IDS = m.IDS = new Uint8Array(W * H);
      m.water = A.water(W, H, 'slide', { seed: 21, light: [m.cx / W, m.cy / H], bright: -0.1, crowd: 0, drift: [1.2, 0.5], tones: [LN[0], LN[0], P.deep, LN[1], LN[1], LN[2]] });
      m.cells = Q.cells.map((q, i) => { const p = m.at(q[0], q[1]); return { x: p[0], y: p[1], kind: q[2], turn: q[3], size: q[4], seed: i * 7 + 3, id: i + 1, ways: [] }; });
      for (const c of m.cells.slice(1).concat(m.cells[0])) {
        const E = c.E = edgeOf(c), K = KIND[c.kind], z = c.size * k, ca = Math.cos(c.turn), sa = Math.sin(c.turn); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (const p of E) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
        const nx = c.x + (K.nuc[0] * ca - K.nuc[1] * sa) * z, ny = c.y + (K.nuc[0] * sa + K.nuc[1] * ca) * z, na = K.nuc[2] * z, nb = K.nuc[3] * z, nt = c.turn + K.nuc[4], nc = Math.cos(nt), ns = Math.sin(nt);
        c.nuc = [nx, ny, na, nb];
        const spots = []; for (let i = 0, n = 1 + (c.seed % 3); i < n; i++) spots.push([(hash(i, c.seed, 1) - 0.5) * 1.0, (hash(i, c.seed, 2) - 0.5) * 0.9, 0.2 + 0.1 * hash(i, c.seed, 3)]);
        x0 = Math.max(0, Math.floor(x0) - 5); y0 = Math.max(0, Math.floor(y0) - 5); x1 = Math.min(W - 1, Math.ceil(x1) + 5); y1 = Math.min(H - 1, Math.ceil(y1) + 5);
        const w = x1 - x0 + 1, h = y1 - y0 + 1; if (w < 2 || h < 2) continue;
        const D = c.D = new Float32Array(w * h); c.box = [x0, y0, w, h];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const X = x + x0, Y = y + y0; let b = 1e9, inn = false;
          for (let i = 0, j = E.length - 1; i < E.length; j = i++) { const p = E[i], q = E[j], dx = p[0] - X, dy = p[1] - Y, d = dx * dx + dy * dy; if (d < b) b = d; if ((p[1] > Y) !== (q[1] > Y) && X < (q[0] - p[0]) * (Y - p[1]) / (q[1] - p[1]) + p[0]) inn = !inn; }
          D[y * w + x] = inn ? Math.sqrt(b) : -Math.sqrt(b);
        }
        /* the tubes of its skeleton: out of one point by the nucleus, bent, to the edge */
        const tub = new Uint8Array(w * h), inside = (x, y) => { x = Math.round(x - x0); y = Math.round(y - y0); return x >= 0 && y >= 0 && x < w && y < h ? D[y * w + x] : -9; }, nT = Math.round(K.mt * Math.sqrt(z)), O = [nx, ny];
        { let best = -9; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, x = nx + Math.cos(a) * (na + 1.5), y = ny + Math.sin(a) * (na + 1.5), d = inside(x, y) + (hash(i, c.seed, 8) - 0.5) * 2; if (d > best) { best = d; O[0] = x; O[1] = y; } } }      // that point is where there is most room beside the nucleus
        for (let i = 0; i < nT; i++) {
          let a = i / nT * TAU + hash(i, c.seed, 5) * 0.5, x = O[0], y = O[1]; const bend = (hash(i, c.seed, 6) - 0.5) * 0.05, lv = 2 + Math.floor(hash(i, c.seed, 7) * 2.6), path = []; let near = 0;
          for (let s = 0; s < 120 * z; s += 0.6) {
            const d = inside(x, y); if (d < 1.5 && s > 4) { if (near++ > 14 * z || d < 0) break; }
            path.push([x, y]); const X = Math.round(x - x0), Y = Math.round(y - y0); if (X >= 0 && Y >= 0 && X < w && Y < h) tub[Y * w + X] = Math.max(tub[Y * w + X], s < (c.id === 1 ? 8 : 3.5) * z ? 4 : lv);
            /* where the edge comes near it bends along it */
            if (d < 7 * z) { const gx = inside(x + 2, y) - inside(x - 2, y), gy = inside(x, y + 2) - inside(x, y - 2), to = Math.atan2(gy, gx), df = Math.atan2(Math.sin(to - a), Math.cos(to - a)); a += df * 0.045; }
            a += bend + 0.05 * Math.sin(s * 0.11 + i * 2); x += Math.cos(a) * 0.6; y += Math.sin(a) * 0.6;
          }
          c.ways.push(path);
        }
        const N2 = 1 / na, M2 = 1 / nb;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const d = D[y * w + x], X = x + x0, Y = y + y0, i = Y * W + X, by = bay(X, Y);
          if (d < 0) { if (d > -1.2) FB[i] = FR[i] = FG[i] = IDS[i] = 0; continue; }
          const dx = X - nx, dy = Y - ny, u = (dx * nc + dy * ns) * N2, v = (-dx * ns + dy * nc) * M2, e = Math.sqrt(u * u + v * v), lit = -(dx * 0.56 + dy * 0.62) / (Math.hypot(dx, dy) || 1), n2 = noise(X / 2.2 + 90, Y / 2.2 + 90, 999, c.seed + 1);
          IDS[i] = c.id;
          FB[i] = e < 1 ? clamp(Math.floor(3.1 + (1 - e) * 0.9 + (n2 - 0.5) * 2.4 + (by - 0.5) * 0.6 + lit * e * 0.7), 2, 4) : 0;
          if (e < 1) for (const s of spots) if (Math.hypot(u - s[0], (v - s[1]) * 0.8) / s[2] < 0.9) FB[i] = 1;
          const lx = (X - c.x) * ca + (Y - c.y) * sa, ly = -(X - c.x) * sa + (Y - c.y) * ca, step = 4.4 * Math.max(0.75, z), qv = ly + 4 * z * Math.sin(lx * 0.045 / z + c.seed) + (noise(lx / 16 + 50, ly / 9 + 50, 999, c.seed + 4) - 0.5) * 7 * z, row = Math.floor(qv / step), on = noise(lx / (15 * z) + 70, row * 1.7 + 70, 999, c.seed + 5);
          let r = by < 0.42 ? 1 : 0; if (Math.abs(qv - (row + 0.5) * step) < 0.55 && on > 0.34 && d > 2) r = on > 0.62 ? 4 : 3; else if (d < 1.3) r = 5; else if (d < 2.4) r = by < 0.6 ? 3 : 2; else if (d < 7 * z && n2 > 0.55) r = 2;
          FR[i] = r; FG[i] = tub[y * w + x] || (by < 0.3 && e > 1 ? 1 : 0);
        }
      }
      m.hero = m.cells[0]; const hv = m.HOV = new Uint8Array(W * H), [hx, hy, hw, hh] = m.hero.box, hD = m.hero.D, ruf = [];
      for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) { const d = hD[y * hw + x], i = (y + hy) * W + x + hx; if (d < 0) hv[i] = d > -2.3 ? 1 : d > -3.4 ? 2 : 0; else if (d > 2 && d < 13 * k) { const a = Math.atan2(y + hy - m.hero.y, x + hx - m.hero.x); if (a > 2.3 || a < -1.5) ruf.push(x + hx, y + hy, d, a); } }
      m.ruf = new Float32Array(ruf);
      m.comets = []; for (const c of m.cells) for (let i = 0; i < (c.id === 1 ? 14 : 6); i++) { const p = c.ways[(i * 5 + 2) % c.ways.length]; if (p && p.length > 20) m.comets.push({ p, ph: hash(i, c.id, 16), w: 0.16 + 0.1 * hash(i, c.id, 17) }); }
      mix(FB, FR, FG); rimArt();
    }
    /** the dark round the field, and the inside of the tube it is seen through */
    function rimArt() {
      const { W, H, cx, cy, r } = m, s = m.rim = new V6.Surface(W, H), F = [SL[3], SL[2], SL[1], SL[0]].map(col), soft = Math.max(8, Math.round(r * 0.13)); m.in = new Uint8Array(W * H); m.span = new Int16Array(H * 2); for (let y = 0; y < H; y++) { const w = Math.sqrt(Math.max(0, (r + 1) * (r + 1) - (y - cy) * (y - cy))); m.span[y * 2] = Math.max(0, Math.floor(cx - w)); m.span[y * 2 + 1] = w ? Math.min(W - 1, Math.ceil(cx + w)) : -1; }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const dx = x - cx, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy), i = y * W + x, by = bay(x, y); m.in[i] = d < r + 1 ? 1 : 0;
        if (d < r - soft) continue;
        const v = (d - (r - soft)) / soft * 6 - 0.9 + (by - 0.5) * 1.5;
        if (d < r) { if (v > 2) s.buf[i] = F[Math.min(3, Math.floor(v) - 1)]; continue; }
        const l = (dx + dy) / (d * 1.42), o = d - r; let c = LN[0];
        if (o < 2) c = l > 0.1 ? TP.rink[0] : SL[0]; else if (o < 9) c = (l * 0.5 + 0.35) * (1 - Math.abs(o - 5) / 5) > by ? SL[1] : LN[0]; else if (o > 12 && o < 14) c = l > 0.2 && by < l * 0.7 ? SL[2] : LN[0]; else c = (0.24 - o / 260) > by ? LN[1] : LN[0];
        s.buf[i] = col(c);
      }
    }

    /** all three dyes at once: a nucleus over the tubes, the tubes over the actin */
    function mix(FB, FR, FG) {
      const { W, H, IDS } = m, MIX = m.MIX = new Uint32Array(W * H), body = [col(LN[2]), col(LN[1])];
      for (let i = 0; i < W * H; i++) { if (!IDS[i]) continue; const b = FB[i], t = FG[i], r = FR[i]; MIX[i] = b > 0 ? BLUE[b] : t > 1 ? GREEN[Math.min(4, t)] : r > 0 ? REDS[r] : t > 0 ? GREEN[0] : body[((i % W) + (i / W | 0)) & 1]; }
    }
    /** the glass and the cells on it: every row and column slips by a pixel or two, slowly, so that all of them breathe */
    function field(g, t) {
      const { W, H, MIX } = m, on = S.cell.on || way.lit, buf = g.buf, HOV = m.HOV;
      m.water.draw(g, t);
      const a = 1.25 * m.k, C1 = m.w1 || (m.w1 = new Float32Array(W)), C2 = m.w2 || (m.w2 = new Float32Array(W)); for (let x = 0; x < W; x++) { C1[x] = 0.8 * a * Math.sin(x * 0.06 - t * 0.42); C2[x] = a * Math.sin(x * 0.047 + t * 0.5 + 2); }
      const cream = col(CREAM), under = col(LN[0]), sp = m.span;
      for (let y = 0; y < H; y++) {
        const r1 = a * Math.sin(y * 0.052 + t * 0.55) + 0.5, r2 = 0.8 * a * Math.sin(y * 0.063 - t * 0.38 + 1) + 0.5, row = y * W;
        for (let x = sp[y * 2], xe = sp[y * 2 + 1]; x <= xe; x++) {
          const X = x + Math.floor(r1 + C1[x]), Y = y + Math.floor(r2 + C2[x]); if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
          const j = Y * W + X;
          if (on && HOV[j]) { buf[row + x] = HOV[j] === 1 ? cream : under; continue; }
          const c = MIX[j]; if (c) buf[row + x] = c;
        }
      }
    }
    const slipX = (x, y, t) => Math.floor(1.25 * m.k * Math.sin(y * 0.052 + t * 0.55) + 0.5 + m.k * Math.sin(x * 0.06 - t * 0.42)), slipY = (x, y, t) => Math.floor(m.k * Math.sin(y * 0.063 - t * 0.38 + 1) + 0.5 + 1.25 * m.k * Math.sin(x * 0.047 + t * 0.5 + 2));
    /** the front of the big cell crawls: folds rise at its edge and run back over it, one after the other */
    function ruffles(g, t) {
      const R = m.ruf, k = m.k, W = m.W; const c = REDS[4], c2 = REDS[3];
      for (let i = 0; i < R.length; i += 4) {
        const a = R[i + 3], d = R[i + 2] / k, q = (a + 7) * 2.1, n = Math.floor(q), f = Math.abs(q - n - 0.5) * 2, u = (t * 0.17 + hash(n, 3, 31)) % 1, at = 1.6 + u * 10 + f * f * 2.4, w = d - at; if (f > 0.85 - 0.4 * u || u > 0.93) continue;
        if (w < 0 || w >= 2) continue; const x = R[i], y = R[i + 1], X = Math.round(x - slipX(x, y, t)), Y = Math.round(y - slipY(x, y, t)); if (m.in[Y * W + X]) g.p(X, Y, w < 1 ? c : c2);
      }
    }
    /** the tubes grow at their ends: a spark that runs outward and goes out */
    function comets(g, t) {
      for (const q of m.comets) {
        const s = (t * q.w + q.ph) % 1, i = Math.floor(s * (q.p.length - 6)); for (let j = 0; j < 5; j += 2) { const p = q.p[i + j]; g.p(Math.round(p[0] - slipX(p[0], p[1], t)), Math.round(p[1] - slipY(p[0], p[1], t)), j < 2 ? GREEN[3] : j < 4 ? GREEN[4] : WHITE); }
      }
    }

    /* ------------------------------------------ the one that has let go of the glass */
    function ball(g, t) {
      const [bx, by, r0] = m.ball, r = r0 + (V6.motion ? 0.45 * Math.sin(t * 0.8) : 0), n = r0 + 5, on = S.dividing.on, x0 = Math.round(bx + (V6.motion ? 0.8 * Math.sin(t * 0.37) : 0)), y0 = Math.round(by + (V6.motion ? 0.8 * Math.sin(t * 0.29 + 1) : 0));
      for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + 0.3 * Math.sin(i * 3), l = r + (6 + 7 * hash(i, 1, 41)) * m.k, X = Math.round(x0 + Math.cos(a) * l), Y = Math.round(y0 + Math.sin(a) * l); g.line(Math.round(x0 + Math.cos(a) * r), Math.round(y0 + Math.sin(a) * r), X, Y, REDS[2]); g.p(X, Y, REDS[4]); }      // the threads it still hangs by
      for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) {
        const d = Math.sqrt(x * x + y * y), X = x0 + x, Y = y0 + y; if (d > r + 4) continue;
        if (d > r) { if (on && d < r + 3.3) g.p(X, Y, d < r + 2.2 ? CREAM : LN[0]); continue; }
        g.p(X, Y, r - d < 1.2 ? REDS[5] : r - d < 2.6 ? REDS[3] : bay(X, Y) < 0.35 ? REDS[1] : LN[2]);
      }
      /* as division finds it (T = 0): a whole nucleus full of thread, and two centrosomes side by side on its edge */
      const nr = r0 * 0.56, B2 = Math.round(nr) + 1, up = nr * 1.2, side = Math.max(2, Math.round(r0 * 0.14));
      for (const sd of [-1, 1]) for (let k = 0; k < 5; k++) {      // its tubes, from there round the nucleus
        const to = lerp(nr + 1.6, r - 2.6, k / 4), far = 2.5 - k * 0.42 + 0.3 * Math.sin(k * 5 + sd); let q = 0;
        for (let a = 0.1; a < far; a += 0.8 / r0, q++) { const e = lerp(up, to, smooth(a / 0.7)), b = -Math.PI / 2 + sd * a; g.p(Math.round(x0 + Math.cos(b) * e), Math.round(y0 + Math.sin(b) * e), GREEN[k & 1 ? 1 : a < far * 0.6 ? 3 : 2]); }
      }
      for (let y = -B2; y <= B2; y++) for (let x = -B2; x <= B2; x++) {
        const d = Math.sqrt(x * x + y * y); if (d > nr) continue; const X = x0 + x, Y = y0 + y;
        const n1 = Math.abs(noise(x / 3.1 + 40, y / 3.1 + 40, 999, 61) - 0.5), n2 = Math.abs(noise(x / 2.9 + 70, y / 3.3 + 20, 999, 62) - 0.5), th = n1 < 0.06 || n2 < 0.055, low = (x + y) / nr + (bay(x + 64, y + 64) - 0.5) * 1.3;
        g.p(X, Y, BLUE[th ? 4 : nr - d < 1 || low < -0.2 ? 2 : 1]);
      }
      for (const sd of [-1, 1]) { const X = x0 + sd * side, Y = Math.round(y0 - up); for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) g.p(X + a, Y + b, GREEN[3]); g.r(X - 1, Y - 1, 3, 3, GREEN[4]); g.p(X, Y, WHITE); }
    }

    /* ------------------------------------------------- the white blood cell and its prey */
    let hunt = null, rods = [], ripple = null, still = 0;
    const DEN = () => 27 * m.k + 5;
    function rod(a, d, fresh) { const p = [m.den[0] + Math.cos(a) * d, m.den[1] + Math.sin(a) * d]; return { x: p[0], y: p[1], a: a + 2, w: 0.5 + hash(Math.round(a * 50), 3, 4), ph: a * 7, len: 1, fresh: !!fresh, age: 0, sp: 0 }; }
    function release() {
      const [x, y] = m.den; hunt = { x, y, a: -2.5, v: 0, st: 'roam', t: 0, prey: null, fast: false, wait: 4, N: [], n: 0 }; for (let i = 0; i < 5; i++) hunt.N.push([x + i * 4 * m.k, y + i * 1.5 * m.k]);
      rods = [rod(-1.2, DEN() * 1.15), rod(0.9, DEN()), rod(2.9, DEN() * 1.2)]; ripple = null; still = 0;
    }
    /** nothing that swims or crawls goes over the round cell: how far a point is inside its reach (gap px wide), and the way out */
    const OUT = [0, 0, 0], ballGap = (x, y, gap) => { const dx = x - m.ball[0], dy = y - m.ball[1], d = Math.hypot(dx, dy) || 1; OUT[0] = m.ball[2] + gap - d; OUT[1] = dx / d; OUT[2] = dy / d; return OUT[0] > 0; };
    const turnTo = (a, to, k) => a + Math.atan2(Math.sin(to - a), Math.cos(to - a)) * k;
    function feed() {
      api.play('slide.hunter');
      if (!V6.motion) { still = still ? 0 : 1; pose0(); return; }
      if (rods.filter(q => q.fresh).length > 2) return;
      /* it lands a little ahead, on the side where there is room */
      const h = hunt, to = Math.atan2(m.den[1] - h.y, m.den[0] - h.x), a = Math.hypot(m.den[0] - h.x, m.den[1] - h.y) > 8 * m.k ? to + (hash(h.n, 1, 2) - 0.5) : h.a + (hash(h.n, 1, 2) - 0.5) * 1.6; let x = h.x + Math.cos(a) * 34 * m.k, y = h.y + Math.sin(a) * 34 * m.k; h.n++;
      const dx = x - m.cx, dy = y - m.cy, d = Math.hypot(dx, dy), far = m.r * 0.8; if (d > far) { x = m.cx + dx / d * far; y = m.cy + dy / d * far; } if (ballGap(x, y, 6 * m.k + 5)) { x += OUT[1] * OUT[0]; y += OUT[2] * OUT[0]; } y = clamp(y, m.top + 6, m.bot - 6);
      const q = rod(0, 0, true); q.x = x; q.y = y; q.a = a; rods.push(q); ripple = { x, y, t: 0 };
      if (h.st === 'roam') { h.prey = q; h.fast = true; }
    }
    /** motion off: before, and after */
    function pose0() { const h = hunt, k = m.k; h.x = m.den[0]; h.y = m.den[1]; h.a = -2.5; h.N.forEach((n, i) => { n[0] = h.x + i * 4.4 * k; n[1] = h.y + (i * 2 - (i > 2 ? 2 : 0)) * k; }); h.st = still ? 'eat' : 'roam'; h.t = still ? 0.5 : 0; h.prey = still ? { x: h.x, y: h.y, a: 0.6, len: 1, sp: 0, ph: 0 } : null; }
    function hunting(dt, t) {
      if (!V6.motion) { if (hunt.still !== still) { hunt.still = still; pose0(); } return; }
      if (!(dt > 0)) return; hunt.still = -1; dt = Math.min(dt, 0.1);
      const h = hunt, k = m.k, R = DEN() * 1.3;
      for (const q of rods) {
        if (q === h.prey && h.st !== 'roam') continue;
        q.age += dt; q.w -= dt; if (q.w < 0) { q.w = 0.7 + 1.4 * hash(Math.floor(q.age * 90), q.ph * 9, 6); q.a += (hash(Math.floor(q.age * 70), q.ph * 9, 7) - 0.5) * 3.4; }       // it runs, tumbles, and runs again
        const d = Math.hypot(q.x - h.x, q.y - h.y), out = Math.hypot(q.x - m.den[0], q.y - m.den[1]); if (out > R) q.a = turnTo(q.a, Math.atan2(m.den[1] - q.y, m.den[0] - q.x), Math.min(1, 3 * dt)); if (d < 24 * k) { const o = 0.9 * Math.min(1, out / R); q.a = turnTo(q.a, Math.atan2((q.y - h.y) / (d || 1) + o * (m.den[1] - q.y) / (out || 1), (q.x - h.x) / (d || 1) + o * (m.den[0] - q.x) / (out || 1)), Math.min(1, 5 * dt)); }
        { const ox = q.x - m.cx, oy = q.y - m.cy, od = Math.hypot(ox, oy); if (od > m.r * 0.8) { q.a = turnTo(q.a, Math.atan2(-oy, -ox), Math.min(1, 6 * dt)); q.x -= ox / od * 6 * dt; q.y -= oy / od * 6 * dt; } }
        if (ballGap(q.x, q.y, 6 * k + 5)) { q.a = turnTo(q.a, Math.atan2(OUT[2], OUT[1]), Math.min(1, 8 * dt)); q.x += OUT[1] * Math.min(OUT[0], 14 * dt); q.y += OUT[2] * Math.min(OUT[0], 14 * dt); }
        q.sp += ((q.fresh ? 8 : 5) * (d < 24 * k ? 1.5 : 1) * k * (q.age < 0.35 && q.fresh ? 0 : 1) - q.sp) * Math.min(1, 6 * dt); q.x += Math.cos(q.a) * q.sp * dt; q.y += Math.sin(q.a) * q.sp * dt;
      }
      /* one that is left long enough grows and splits in two */
      if (rods.length < 3 && h.st === 'roam') { const q = rods.find(b => b !== h.prey) || rods[0]; if (q) { q.len += dt * 0.28; if (q.len > 2) { q.len = 1; const c = Object.assign({}, q, { a: q.a + 0.7, ph: q.ph + 3, w: 0.9, fresh: false }); c.x += Math.cos(q.a) * 3 * k; c.y += Math.sin(q.a) * 3 * k; q.x -= Math.cos(q.a) * 3 * k; q.y -= Math.sin(q.a) * 3 * k; rods.push(c); } } else rods.push(rod(t % 6, R)); }
      h.t += dt;
      if (h.st === 'roam') {
        if (!h.prey && (h.wait -= dt) < 0) { let b = 1e9; for (const q of rods) { const d = Math.hypot(q.x - h.x, q.y - h.y); if (d < b) { b = d; h.prey = q; } } h.fast = false; }
        const p = h.prey, tx = p ? p.x : m.den[0] + Math.cos(t * 0.21) * 9 * k, ty = p ? p.y : m.den[1] + Math.sin(t * 0.27) * 7 * k, d = Math.hypot(tx - h.x, ty - h.y), top = p ? (h.fast ? 42 : 11) * k : 3 * k;
        h.a = turnTo(h.a, Math.atan2(ty - h.y, tx - h.x) + 0.25 * Math.sin(t * 2.1), Math.min(1, (p ? 5 : 1.2) * dt)); h.v += (top * (0.75 + 0.25 * Math.sin(t * 4.2)) - h.v) * Math.min(1, 5 * dt);
        if (!p && d < 3) h.v *= 0.9; h.x += Math.cos(h.a) * h.v * dt; h.y += Math.sin(h.a) * h.v * dt;
        if (p && d < 9.5 * k) { h.st = 'cup'; h.t = 0; h.px = p.x; h.py = p.y; }
      } else if (h.st === 'cup') {
        const p = h.prey, u = Math.min(1, h.t / 0.6); h.a = turnTo(h.a, Math.atan2(p.y - h.y, p.x - h.x), Math.min(1, 8 * dt)); p.x += 0.35 * Math.sin(t * 40); h.x += Math.cos(h.a) * 9 * k * dt * u; h.y += Math.sin(h.a) * 9 * k * dt * u;
        if (h.t > 0.6) { h.st = 'eat'; h.t = 0; }
      } else {
        const p = h.prey, u = smooth(h.t / 0.9), c = h.N[1]; h.x += Math.cos(h.a) * 4 * k * dt; h.y += Math.sin(h.a) * 4 * k * dt; p.x = lerp(p.x, lerp(h.x, c[0], u), Math.min(1, 9 * dt)); p.y = lerp(p.y, lerp(h.y, c[1], u), Math.min(1, 9 * dt)); p.a += dt * 0.8;
        if (h.t > 2.3 || (h.t > 1.2 && rods.some(q => q !== p && q.fresh))) { rods = rods.filter(q => q !== p); h.st = 'roam'; h.t = 0; const nx = rods.find(q => q.fresh); h.prey = nx || null; h.fast = !!nx; h.wait = 6; }
      }
      { const ox = h.x - m.cx, oy = h.y - m.cy, od = Math.hypot(ox, oy), far = m.r * 0.72; if (od > far) { h.x = m.cx + ox / od * far; h.y = m.cy + oy / od * far; } h.y = clamp(h.y, m.top + 8, m.bot - 8); }
      if (ballGap(h.x, h.y, 10 * k + 6)) { const c = Math.cos(h.a) * OUT[1] + Math.sin(h.a) * OUT[2]; if (c < 0) h.a = turnTo(h.a, Math.atan2(OUT[2], OUT[1]) + (Math.sin(h.a) * OUT[1] - Math.cos(h.a) * OUT[2] < 0 ? -1.4 : 1.4), Math.min(1, 7 * dt)); h.x += OUT[1] * OUT[0]; h.y += OUT[2] * OUT[0]; }      // round it, not over it
      /* the rest of it is pulled along */
      h.N[0][0] = h.x; h.N[0][1] = h.y; for (let i = 1; i < 5; i++) { const p = h.N[i - 1], n = h.N[i], dx = n[0] - p[0], dy = n[1] - p[1], d = Math.hypot(dx, dy) || 1, w = (i === 4 ? 6 : 4.4) * k; if (d > w) { n[0] = p[0] + dx / d * w; n[1] = p[1] + dy / d * w; } else if (d < w * 0.6) { n[0] = p[0] + dx / d * w * 0.6; n[1] = p[1] + dy / d * w * 0.6; } if (ballGap(n[0], n[1], 8 * k + 5)) { n[0] += OUT[1] * OUT[0]; n[1] += OUT[2] * OUT[0]; } }
    }
    function drawRod(g, q, t) {
      const L = 2.3 * Math.max(0.8, m.k) * q.len, ca = Math.cos(q.a), sa = Math.sin(q.a), x = q.x, y = q.y, C = [BLUE[4], BLUE[3]];
      const wide = Math.abs(ca) > Math.abs(sa) ? [0, 1] : [1, 0], n = Math.ceil(L * 2);
      if (V6.motion && q.sp > 1) for (let i = 1; i < 6; i++) { const w = 1.1 * Math.sin(i * 1.4 - t * 22 + q.ph); g.p(Math.round(x - ca * (L + i) - sa * w), Math.round(y - sa * (L + i) + ca * w), C[1]); }
      for (let i = -n; i <= n; i++) { const X = Math.round(x + ca * i / 2), Y = Math.round(y + sa * i / 2); g.p(X, Y, C[0]); g.p(X + wide[0], Y + wide[1], C[1]); }
      if (q.len > 1.5) g.p(Math.round(x), Math.round(y), BLUE[1]);
    }
    const BX = new Float32Array(14), BY = new Float32Array(14), BR = new Float32Array(14), UX = new Float32Array(14), UY = new Float32Array(14), UU = new Float32Array(14);
    const LOBE = [[1.5, 2.6, 3.1], [2.3, -2.4, 3.3], [3.1, 1.6, 2.8]], LX = [0, 0, 0], LY = [0, 0, 0];      // where along its body, how far to the side, how big
    function hunter(g, t) {
      const h = hunt, k = m.k * 1.12, on = S.hunter.on, mv = V6.motion ? 1 : 0, RR = [5.4, 7.2, 7.4, 5.2, 2.2]; let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      /* a lump from (x, y); with (fx, fy) an arm that reaches from there to it */
      const add = (x, y, r, fx, fy) => { BX[n] = x; BY[n] = y; BR[n] = r; UX[n] = fx === undefined ? 0 : fx - x; UY[n] = fx === undefined ? 0 : fy - y; UU[n] = UX[n] * UX[n] + UY[n] * UY[n]; n++; x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); };
      for (let i = 0; i < 5; i++) add(h.N[i][0], h.N[i][1], RR[i] * k * (1 + 0.05 * Math.sin(t * 1.8 * mv + i * 1.5)));
      const c = h.st === 'cup' ? smooth(h.t / 0.55) : h.st === 'eat' ? 1 - smooth(h.t / 0.5) : 0;
      const o = Math.min(1, c * 2), shut = smooth((c - 0.65) / 0.35);
      for (let i = 0; i < 3; i++) { const s = i - 1, a = h.a + s * lerp(lerp(0.72, 0.66, o), 0.3, shut) + (1 - o) * 0.2 * Math.sin(t * 1.3 * mv + i * 2.2), l = (i === 1 ? lerp(9.5, 2, o) : lerp(8, 12, c)) * k + mv * 2 * k * Math.sin(t * 1.9 + i * 2.1) * (1 - c); add(h.x + Math.cos(a) * l, h.y + Math.sin(a) * l, (i === 1 ? 3 : lerp(2.6, 2.8, c)) * k, h.x - Math.cos(h.a) * 2 * k, h.y - Math.sin(h.a) * 2 * k); }
      if (shut > 0.4) add(h.x + Math.cos(h.a) * 13 * k * c, h.y + Math.sin(h.a) * 13 * k * c, 2.6 * k * shut);
      /* it feels about at its sides too, now on one, now on the other */
      for (let i = 0; i < 3; i++) { const n = h.N[i < 2 ? 1 : 3], u = Math.max(0, Math.sin(t * 0.8 * mv + i * 2.3 + 0.6)), a = h.a + (i % 2 ? -1 : 1) * (i < 2 ? 1.5 : 2.1), l = (4 + 6.5 * u) * k; add(n[0] + Math.cos(a) * l, n[1] + Math.sin(a) * l, 2.3 * k, n[0], n[1]); }
      x0 = Math.floor(x0) - 5; y0 = Math.floor(y0) - 5; x1 = Math.ceil(x1) + 5; y1 = Math.ceil(y1) + 5; const kk = 0.85 / k, fx = Math.cos(h.a), fy = Math.sin(h.a);
      const inside = h.prey && h.st === 'eat', e4 = h.N[4], e3 = h.N[3], back = Math.atan2(e4[1] - e3[1], e4[0] - e3[0]);
      for (const q of [-0.35, 0.3]) g.line(Math.round(e4[0]), Math.round(e4[1]), Math.round(e4[0] + Math.cos(back + q) * 8 * k), Math.round(e4[1] + Math.sin(back + q) * 8 * k), REDS[2]);      // the last threads it lets go of
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        let e = 0; for (let i = 0; i < n; i++) { let dx = x - BX[i], dy = y - BY[i]; if (UU[i]) { const u = clamp((dx * UX[i] + dy * UY[i]) / UU[i], 0, 1); dx -= UX[i] * u; dy -= UY[i] * u; } e += Math.exp(-kk * (Math.sqrt(dx * dx + dy * dy) - BR[i])); } const d = Math.log(e) / kk; if (d < -3) continue;
        if (d < 0) { if (on) g.p(x, y, d > -2 ? CREAM : LN[0]); continue; }
        const fr = (x - h.N[1][0]) * fx + (y - h.N[1][1]) * fy, clearp = fr > 5 * k, by = bay(x, y);
        g.p(x, y, d < 1.1 ? REDS[5] : (clearp ? d < 4 && by < 0.7 : d < 2) ? REDS[clearp ? 4 : 2] : by < 0.35 ? REDS[1] : LN[2]);
      }
      /* one nucleus in three lumps: that is how this kind of cell is told from the rest */
      const C = BLUE;
      {
        for (let i = 0; i < 3; i++) { const u = LOBE[i][0], a = h.N[Math.floor(u)], b = h.N[Math.floor(u) + 1], w = u - Math.floor(u), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; LX[i] = lerp(a[0], b[0], w) - dy / l * LOBE[i][1] * k; LY[i] = lerp(a[1], b[1], w) + dx / l * LOBE[i][1] * k; }
        const X0 = Math.floor(Math.min(LX[0], LX[1], LX[2]) - 5 * k), Y0 = Math.floor(Math.min(LY[0], LY[1], LY[2]) - 5 * k), X1 = Math.ceil(Math.max(LX[0], LX[1], LX[2]) + 5 * k), Y1 = Math.ceil(Math.max(LY[0], LY[1], LY[2]) + 5 * k);
        for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
          let d = -9, lit = 0; for (let i = 0; i < 3; i++) { const dx = x - LX[i], dy = y - LY[i], r = LOBE[i][2] * k, q = r - Math.sqrt(dx * dx + dy * dy); if (q > d) { d = q; lit = -(dx + dy) / r; } }
          for (let i = 0; i < 2; i++) { const ax = LX[i + 1] - LX[i], ay = LY[i + 1] - LY[i], u = clamp(((x - LX[i]) * ax + (y - LY[i]) * ay) / (ax * ax + ay * ay || 1), 0, 1), q = 1.3 * k - Math.hypot(x - LX[i] - ax * u, y - LY[i] - ay * u); if (q > d) { d = q; lit = -0.4; } }      // the thin bridges between the lumps
          if (d > 0) g.p(x, y, d < 0.9 ? C[1] : C[lit > 0.55 ? 4 : lit > -0.35 ? 3 : 2]);
        }
      }
      if (inside) {                                                              // what it swallowed, in a bubble of its own, until there is nothing left of it
        const u = clamp((h.t - 0.5) / 1.6, 0, 1), r = 4.4 * k * (1 - u * 0.55), X = Math.round(h.prey.x), Y = Math.round(h.prey.y), R2 = Math.ceil(r); for (let b = -R2; b <= R2; b++) for (let a = -R2; a <= R2; a++) { const d = Math.hypot(a, b); if (d <= r) g.p(X + a, Y + b, d > r - 1 ? LN[5] : LN[3]); }
        if (u < 0.85) { const q = h.prey; q.len = 1 - u * 0.8; const sp = q.sp; q.sp = 0; const a = q.a, l = 2.2 * k * q.len; const c0 = BLUE[4]; for (let i = -Math.ceil(l); i <= l; i++) { g.p(Math.round(X + Math.cos(a) * i), Math.round(Y + Math.sin(a) * i), c0); g.p(Math.round(X + Math.cos(a) * i), Math.round(Y + Math.sin(a) * i) + 1, c0); } q.sp = sp; }
      }
    }

    /* ------------------------------------------------------------- the frame */
    let click = null, tour = 0;
    /** once round the big cell and back to where he was */
    function swim() {
      api.play('slide.me'); const a0 = Math.atan2(m.home[1] - m.cy, m.home[0] - m.cx), d = m.tall ? 0.6 : m.low ? 0.5 : 0.68, pt = i => { const a = a0 + i * TAU / 6; return [m.cx + Math.cos(a) * m.r * d * (m.tall ? 0.95 : 1), clamp(m.cy + Math.sin(a) * m.r * d, m.top + 20, m.bot - 20)]; };
      if (!V6.motion) { tour = (tour + 1) % 6; him.goTo(...(tour ? pt(tour) : m.home)); return; }
      if (him.busy && him.speed > 60) { him.wobble(0.9); return; }
      him.look(null); him.speed = 92; let i = 0; const go = () => { i++; if (i < 6) him.goTo(...pt(i), go); else him.goTo(...m.home, () => { him.speed = 46; him.act('cheer', 0.9); }); }; go();
    }
    function keep() { const dx = him.x - m.cx, dy = him.y - m.cy, d = Math.hypot(dx, dy), far = m.r - him.R - 4; if (d > far) { if (Math.hypot(him.vx, him.vy) > 26) him.wobble(0.7); him.x = m.cx + dx / d * far; him.y = m.cy + dy / d * far; him.vx *= 0.5; him.vy *= 0.5; } }
    const H = A.shapes(api, [
      { S: S.hunter, has: (x, y) => hunt && hunt.N.some((n, i) => Math.hypot(x - n[0], y - n[1]) < (i > 3 ? 4 : 8.5) * m.k + 1) },
      { S: S.dividing, has: (x, y) => Math.hypot(x - m.ball[0], y - m.ball[1]) < m.ball[2] + 4 },
      { S: S.cell, has: (x, y) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= m.W || y >= m.H) return false; x += slipX(x, y, V6.t); y += slipY(x, y, V6.t); return m.IDS[clamp(y, 0, m.H - 1) * m.W + clamp(x, 0, m.W - 1)] === 1; } }
    ]);
    function frame(g, t, dt) {
      hunting(dt, t); him.update(dt, t); if (dt > 0) keep();
      field(g, t); ruffles(g, t); comets(g, t);
      ball(g, t); for (const q of rods) if (!(q === hunt.prey && hunt.st === 'eat')) drawRod(g, q, t); hunter(g, t);
      if (ripple) { ripple.t += dt; const u = ripple.t / 0.7; if (u < 1) for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, x = Math.round(ripple.x + Math.cos(a) * (3 + u * 11)), y = Math.round(ripple.y + Math.sin(a) * (3 + u * 11)); if (bay(x, y) > u) g.p(x, y, LN[6]); } else ripple = null; }
      g.blit(m.rim, 0, 0);
      if (!S.cell.on && !way.lit) A.beckon(g, m.hero.x, m.hero.y, 0, 0, t, 1, m.hero.E);
      him.draw(g, { outline: S.me.on ? CREAM : null });
      if (click) { click.t += dt; const u = click.t / 0.45; if (u < 1 && V6.motion) for (let a = 0; a < 30; a++) { const q = a / 30 * TAU, x = Math.round(click.x + Math.cos(q) * (3 + u * 7)), y = Math.round(click.y + Math.sin(q) * (3 + u * 7)); if (bay(x, y) > u) g.p(x, y, CREAM); } else click = null; }
      way.draw(g, t);
      const c = m.hero, b = him.box(), n = hunt.N[1]; S.cell.seat(Math.round(c.x + 6 * m.k), Math.round(c.y), Math.round(106 * m.k), Math.round(74 * m.k)); S.dividing.seat(m.ball[0], m.ball[1], m.ball[2] * 2 + 5, m.ball[2] * 2 + 5); S.hunter.seat(n[0], n[1], Math.round(26 * m.k), Math.round(24 * m.k)); S.me.seat(b.x, b.y, b.w, b.h, true);
      H.frame();
    }
    return {
      layout, frame,
      pointer(e) { if (!m || H.pointer(e)) return; if (e.type !== 'down' || e.ui || (e.ev && e.ev.button) || Math.hypot(e.x - m.cx, e.y - m.cy) > m.r - 6) return; click = { x: e.x, y: e.y, t: 0 }; him.speed = 46; him.look(e.x, e.y); him.goTo(e.x, e.y, () => him.look(null)); },
      key: ev => him.key(ev), keyup: ev => him.keyup(ev),
      enter() { click = null; tour = 0; him.leave(); him.speed = 46; him.at(...m.home); release(); },
      leave() { H.clear(); him.leave(); click = ripple = null; },
      rect(to) {
        if (!m) return null; if (to === 'lab') return { x: m.cx - m.r, y: m.cy - m.r, w: m.r * 2, h: m.r * 2 };
        if (to === 'division') return { x: m.ball[0] - m.ball[2], y: m.ball[1] - m.ball[2], w: m.ball[2] * 2, h: m.ball[2] * 2 };
        const c = m.hero; return { x: c.x - 48 * m.k, y: c.y - 34 * m.k, w: 96 * m.k, h: 68 * m.k };
      },
      _st: () => ({ m, him, S, H, hunt, rods, fx: null })
    };
  } });

  /* ================================================================ division */
  N.place('division', { up: 'slide', create(api) {
    const him = N.me({ R: 16, facing: -1 }), way = A.way(api), W0 = api.words.spots;
    const S = { up: way.S, cell: api.spot('cell', { on: next }), me: api.spot('me', { on: grab }) };
    const STEPS = 7, SEC = [3.2, 3.8, 2.8, 3.4, 3, 2.8, 2.6];
    let m = null, again = 0, zoom = 0, T = 0, hung = false;
    const steps = SEC.map((d, i) => ({ d, at(u) { if (i || !again) { T = i + u; zoom = 0; } else if (u < 0.26) { T = 7; zoom = Math.max(0.001, ease.inOutSine(u / 0.26)); } else { zoom = 0; T = (u - 0.26) / 0.74; } } }));
    const R = A.run(steps, { spot: S.cell, words: W0.cell.steps, rest: { title: W0.cell.title, line: W0.cell.line, act: W0.cell.act }, reset(r) { again = r.i === STEPS - 1 ? 1 : 0; steps[0].d = SEC[0] * (again ? 1.35 : 1); if (r.i < 0) { T = 0; zoom = 0; } } });

    /* ---------------------------------------------------------- the actors
       Eight chromosomes: four lengths, two of each, one violet and one rose (one
       from each parent). mid: where the centromere sits. All in shares of the
       round cell's radius. */
    const M = 25, LEN = [0.35, 0.3, 0.25, 0.2], LEN3 = [0.26, 0.225, 0.19, 0.16], MID = [0.5, 0.38, 0.46, 0.32];
    const HV = HUE.violet, HR = HUE.rose, CHR = [];
    /* the line across the middle, from one end to the other: long ones outside, short ones inside, the two colours in turn */
    const PLATE = [], ROW = [0, 3, 6, 5, 2, 7, 4, 1]; { const all = ROW.reduce((a, i) => a + LEN3[i >> 1], 0), lap = (all - 1.38) / 7; let v = -0.69; for (const i of ROW) { const L = LEN3[i >> 1]; PLATE[i] = v + L * MID[i >> 1]; v += L - lap; } }
    const LATE = [0.05, 0.2, 0.12, 0, 0.16, 0.24, 0.62, 0.08];
    for (let i = 0; i < 8; i++) {
      const q = rng(i * 71 + 9), type = i >> 1, a = i * 2.39996 + 0.5, d = i === 0 ? 0.12 : 0.56, tx = Math.cos(a) * d, ty = Math.sin(a) * d;
      /* the loose thread: a walk that turns slowly, kept in its own part of the nucleus */
      const X = [], Y = [], Z = []; let x = tx + (q() - 0.5) * 0.2, y = ty + (q() - 0.5) * 0.2, h = q() * TAU, w = 0;
      for (let j = 0; j < M; j++) {
        X.push(x); Y.push(y); Z.push(Math.sin(j * 0.55 + i * 1.7));
        w = clamp(w + (q() - 0.5) * 1.1, -0.95, 0.95); h += w;
        const dx = tx - x, dy = ty - y, far = Math.hypot(dx, dy), pull = clamp((far - 0.2) * 3, 0, 1); let to = Math.atan2(dy, dx) - h; to = Math.atan2(Math.sin(to), Math.cos(to)); h += to * pull * 0.8;
        const st = 0.15; x += Math.cos(h) * st; y += Math.sin(h) * st; const e = Math.hypot(x, y); if (e > 0.88) { x *= 0.88 / e; y *= 0.88 / e; h += 1.2; }
      }
      const phi = (i === 0 ? 0.7 : a + Math.PI / 2 + (q() - 0.5) * 0.7) % Math.PI;
      CHR.push({ i, type, len: LEN[type], len3: LEN3[type], mid: MID[type], ramp: i & 1 ? HR : HV, X, Y, Z,
        a: [tx * 0.3, ty * 0.3, phi < 0 ? phi + Math.PI : phi], b: [([1, -1, -1, 1, 1, 1, -1, -1][i]) * (0.05 + 0.15 * hash(i, 1, 2)), PLATE[i] * 0.84 + (hash(i, 2, 2) - 0.5) * 0.12, Math.PI / 2 + (hash(i, 3, 2) - 0.5) * 1.1], v: PLATE[i], tilt: (ROW.indexOf(i) & 1 ? 1 : -1) * 0.1,
        cap: 1.26 + 0.055 * ((i * 5) % 8), first: i % 3 === 0 ? -1 : 1, late: LATE[i], off: [(hash(i, 4, 2) - 0.5) * 0.2, (hash(i, 5, 2) - 0.5) * 0.2], bands: 3 + (i * 7) % 5 });
    }
    const ORDER = [0, 1, 3, 2, 5, 4, 7, 6];                                     // what is drawn first is behind

    /* ------------------------------------------------------- the state at T */
    const KC = [0, 0, 3.1, 0.02, 4, 0.42, 5, 0.62, 6, 0.9, 7, 0.95], KR = [3.1, 1, 4, 0.875, 5, 0.825, 6, 0.795], KF = [3, 9, 3.6, 4, 4, 0.95, 4.5, 0.5, 5, 0.3, 6, 0.1], KB = [5.9, 0.045, 6.3, 0.022, 6.42, 0.0];
    const KP = [0.12, 0.07, 1, 0.56, 3.12, 0.57, 4, 0.8, 5, 0.98, 6, 1.24, 7, 0.95], KN = [4.2, 0.24, 5, 0.27, 6, 0.3, 7, 0.334];
    const Q = { c: 0, r: 1, f: 9, h: 9, ut: 0, b: 0, s: 1, o: 0, n: 1 };
    function body() {
      const s = m.R * (zoom ? lerp(1, 1 / 0.795, zoom) : 1);
      Q.s = s; Q.c = keyed(T, KC) * s; Q.r = keyed(T, KR) * s; Q.f = keyed(T, KF) * s; Q.b = T > 5.4 ? keyed(T, KB) * s : 0;
      const q = (Q.r + Q.f) * (Q.r + Q.f) - Q.c * Q.c; Q.h = q > 0 ? Math.sqrt(q) : 0; Q.ut = Q.h ? Q.c * Q.f / (Q.r + Q.f) : 0; Q.n = Math.max(Q.b, Q.h - Q.f);
      Q.o = zoom ? Q.c * zoom : 0;                                              // over again: one of the two comes to the middle and grows
    }
    /** how far inside the cell's edge a point is, px (u along the spindle, v across it) */
    function depth(u, v) {
      const a = Math.abs(u), b = Math.abs(v); let d;
      if (a < Q.ut) d = b > Q.h ? -9 : Math.sqrt(a * a + (b - Q.h) * (b - Q.h)) - Q.f; else d = Q.r - Math.sqrt((a - Q.c) * (a - Q.c) + b * b);
      if (Q.b && a < Q.c) d = Math.max(d, Q.b - b);
      return d;
    }
    const sx = (u, v) => (m.tall ? m.cx + v : m.cx + u + Q.o), sy = (u, v) => (m.tall ? m.cy + u + Q.o : m.cy + v);

    /* ------------------------------------------------------------ the plan */
    function layout(l) {
      way.layout(l); him.fit(l);
      const { W, H, top, bot, fh, tall } = l, low = fh < 110 && !tall;
      if (m && m.W === W && m.H === H && m.top === top && m.px === l.px) return;
      const old = m, y0 = tall ? top + 12 : low ? 22 : top + 2, y1 = tall ? bot - 64 : low ? H + 1 : bot, card = 150 * (V6.stage.T || 2) / l.px + 6, edge = l.lens.x + l.lens.r + 5;
      let Rr = tall ? Math.min(W * 0.43, (y1 - y0) / 3.46) : Math.min((y1 - y0) / 2 - 2, W / 3.6);
      if (!tall && H * l.px < 521) Rr = Math.min(Rr, Math.max(48, (W - card - edge) / 3.12));      // a phone held sideways: no room for the card over them, so the two nuclei have to fit between it and the lens
      m = { W, H, px: l.px, top, bot, tall, low, R: Rr, k: Rr / 78, cx: Math.round(W / 2), cy: Math.round((y0 + y1) / 2) };
      /* two cells are 3.5 of its radius wide: where the card beside them would cover the second one's nucleus, all of it moves toward the lens */
      if (!tall) { const half = 1.75 * Rr; m.cx = Math.round(Math.min(W / 2, Math.max(W - card - half, edge + half))); }
      m.shy = tall ? [Math.round(W * 0.86), Math.round(top + 34)] : low ? [W - 20, top + 6] : [W - 34, Math.round(top + fh * 0.17)];
      S.cell.side(tall ? 'bottom' : 'right'); m.home = tall ? [W * 0.84, bot - 17] : [W - 24, low ? bot - 14 : bot - 24];
      m.water = A.water(W, H, 'division', { seed: 13, light: [0.32, 0.25], bright: -0.72, crowd: 0.35 });
      m.far = neighbors(W, H);
      m.cyt = new Float32Array(128 * 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) m.cyt[y * 128 + x] = noise(x / 16, y / 16, 8, 5, 8) * 0.55 + noise(x / 5.333, y / 5.333, 24, 6, 24) * 0.45 - 0.5;
      him.at(...m.home); if (old && hung) grab(true);
    }

    /* the cells around it, out of focus: the same three dyes, almost gone in the dark */
    function neighbors(W, H) {
      const s = new V6.Surface(W, H), C = ramp(P.deep, PL[1], PL[2]), NU = ramp(LD[0], TP.music[0]), low = m.low, k = m.k, at = m.tall ? [[0.02, 0.2, 50, 34], [1, 0.16, 46, 40], [-0.02, 0.72, 34, 60], [1.02, 0.6, 30, 50], [0.3, 1.0, 60, 30], [1.02, 0.95, 40, 34]] : [[0.02, 0.62, 52, 40], [0.13, 1.04, 60, 34], [0.98, 0.5, 40, 44], [0.72, 1.06, 54, 26], [0.86, 0.05, 62, 32], [0.3, -0.02, 50, 22]];
      at.forEach(([u, v, a, b], i) => {
        const cx = u * W, cy = v * H; a *= Math.max(0.6, k); b *= Math.max(0.6, k); const nx = cx + (u < 0.5 ? 0.25 : -0.25) * a, ny = cy + (v < 0.5 ? 0.2 : -0.2) * b, nr = 0.3 * Math.min(a, b) + 3;
        for (let y = Math.max(0, Math.floor(cy - b * 1.4)); y < Math.min(H, cy + b * 1.4); y++) for (let x = Math.max(0, Math.floor(cx - a * 1.4)); x < Math.min(W, cx + a * 1.4); x++) {
          const dx = (x - cx) / a, dy = (y - cy) / b, q = Math.atan2(dy, dx), e = Math.hypot(dx, dy) / (1 + 0.13 * Math.sin(q * 3 + i * 2) + 0.07 * Math.sin(q * 5 + i)); if (e > 1) continue;
          const n = Math.hypot((x - nx) / nr / 1.15, (y - ny) / nr), z = bay(x, y); let c = (1 - e) * 5 > z ? C[noise(x / 9 + 40, y / 9 + i * 9, 99, 15) * 1.5 + (1 - e) * 0.5 > 0.6 + z * 0.6 ? 1 : 0] : 0;
          if (e > 0.86 && e < 0.97 && z < 0.4) c = col(P.flameDeep);
          const f = Math.abs((Math.atan2(y - ny, x - nx) * 5 + 0.6 * Math.sin(Math.hypot(x - nx, y - ny) / 9) + 20) % 1 - 0.5); if (n > 1.2 && e < 0.85 && f < 0.5 / Math.max(3, Math.hypot(x - nx, y - ny) * 0.3) && z < 0.6) c = col(TP.build[0]);
          if (n < 1) c = NU[(1 - n) * 1.6 + (n > 0.3 ? 0 : -0.4) > z ? 1 : 0];
          if (c) s.p(x, y, c);
        }
      });
      return s;
    }
    /** one of them goes through all of it by itself, small and slow, the whole time. When the two have come apart they fade out dot by dot, and the next round one fades in */
    const SHY = { x: 0, y: 0 };
    function shy(g, t) {
      const u = (t / 24 + 0.3) % 1, r = Math.max(9, Math.round(15 * Math.min(1, m.k))), sp = part(u, 0.42, 0.72), cut = part(u, 0.8, 0.88), apart = part(u, 0.8, 0.92) * r * 0.14, show = Math.min(u / 0.05, (1 - u) / 0.07), X = m.shy[0], Y = m.shy[1], c = sp * r * 0.92 + apart, rr = r * lerp(1, 0.8, sp), V = HUE.violet, tall = m.tall;
      const nk = lerp(1, 0.1, part(u, 0.5, 0.75)) * rr;
      for (let y = -r * 2 - 2; y <= r * 2 + 2; y++) for (let x = -r * 2 - 2; x <= r * 2 + 2; x++) {
        const a = Math.abs(tall ? y : x), b = Math.abs(tall ? x : y); let d = rr - Math.sqrt((a > c ? (a - c) * (a - c) : 0) + b * b); if (sp > 0 && a < c) { const e = a / c; d = Math.min(d, lerp(nk, Math.sqrt(Math.max(0, rr * rr - (a - c) * (a - c))), Math.max(cut, Math.min(1, e * 1.5))) - b - cut * 0.4); }
        if (d < 0 || show < 1 && show <= bay(X + x, Y + y)) continue; g.p(X + x, Y + y, d < 1.4 ? ((x + y) & 1 ? RED[0] : P.flameDeep) : d < 4 && (1 - d / 4) > bay(X + x, Y + y) ? PL[1] : PL[2 - (bay(X + x, Y + y) > 0.45 ? 1 : 0)]);
      }
      const dot = (a, b, w, h, q) => {
        const x = X + (tall ? Math.round(b) - (h >> 1) : Math.round(a) - (w >> 1)), y = Y + (tall ? Math.round(a) - (w >> 1) : Math.round(b) - (h >> 1)), dw = tall ? h : w, dh = tall ? w : h; if (show >= 1) { g.r(x, y, dw, dh, q); return; }
        for (let j = 0; j < dh; j++) for (let i = 0; i < dw; i++) if (show > bay(x + i, y + j)) g.p(x + i, y + j, q);
      };
      const n = Math.max(4, Math.round(r * 0.5)), form = part(u, 0.08, 0.3);
      if (u < 0.42) {
        if (form < 1) for (let i = 0; i < 12; i++) { const a = i * 2.4, d = Math.sqrt(i / 12) * n * (1 - form * 0.3); dot(lerp(Math.cos(a) * d, 0, form), lerp(Math.sin(a) * d, (i - 5.5) * n / 6, form), 2, 2, V[1 + (i & 1)]); }
        else { dot(0, 0, 3, n * 2, V[1]); dot(0, 0, 1, n * 2 - 2, V[2]); }
        if (u > 0.2) for (const sd of [-1, 1]) for (const q of [-1, 0, 1]) for (let i = 2; i < r * 0.62; i += 1) { const w = i / (r * 0.62); if ((i & 3) < 3) dot(sd * i, q * (1 - w * w) * n * 0.9, 1, 1, G1); }
      } else for (const sd of [-1, 1]) {
        const p = sd * (part(u, 0.42, 0.6) * r * 0.62 + sp * r * 0.3 + apart), soft = part(u, 0.66, 0.85);
        if (soft < 0.5) { dot(p, 0, 3, Math.round(n * 1.7), V[1]); dot(p - sd, 0, 1, Math.round(n * 1.4), V[2]); } else for (let i = 0; i < 9; i++) { const a = i * 2.4, d = Math.sqrt(i / 9) * n * 0.8; dot(p + Math.cos(a) * d, Math.sin(a) * d, 2, 2, V[1 + (i & 1)]); }
        if (soft < 0.7) for (const q of [-1, 0, 1]) for (let i = 1; i < Math.abs(p) - 2; i++) if ((i & 3) < 3) dot(sd * i, q * Math.min(nk, n) * 0.6, 1, 1, G1);
      }
    }

    /* --------------------------------------------------------- the picture */
    const BODY = ramp(P.deep, P.deep, PL[1], PL[1], PL[2], PL[2]);
    const FL2 = { key: '', s: null, e: new Float32Array(5 * 9000), n: 0 }, INK32 = col(INK), CREAM32 = col(CREAM);      // the inside is kept as long as nothing moves; the edge is a list of pixels
    function flesh(g, t) {
      const { W, H } = m, L = Q.c + Q.r + 4, V = Math.max(Q.r, 4) + 4, buf = g.buf, tall = m.tall;
      const x0 = Math.max(0, Math.floor(tall ? m.cx - V : m.cx + Q.o - L)), x1 = Math.min(W, Math.ceil(tall ? m.cx + V : m.cx + Q.o + L)), y0 = Math.max(0, Math.floor(tall ? m.cy + Q.o - L : m.cy - V)), y1 = Math.min(H, Math.ceil(tall ? m.cy + Q.o + L : m.cy + V));
      const calm = part(T, 0.2, 1) * (1 - part(T, 6, 7)), am = lerp(1.7, 0.5, calm), on = S.cell.on, D = HUE.day, cx = m.cx, cy = m.cy, o = Q.o, c = Q.c, r = Q.r;
      const lA = col(P.ladder.day[2]), lB = col(P.ladder.day[1]), lC = col(P.ladder.day[0]), lD = col(LN[6]), dk = col(P.deep);
      /* one pixel of it, d inside the edge */
      const skin = (i, d, lit) => { buf[i] = d < 1 ? (lit > 0.42 ? lA : lit > -0.15 ? lB : lC) : d < 2 ? dk : lit > 0.35 ? lB : lit > -0.3 ? lC : lD; };
      const key = [T, zoom, Math.floor(t), Math.floor(t * 1.7), W, H, m.cx, m.cy].join(), still = key === FL2.key, moved = !still; if (!FL2.s || FL2.s.W !== W || FL2.s.H !== H) FL2.s = new V6.Surface(W, H);
      const ib = FL2.s.buf, E = FL2.e; if (moved) { FL2.key = key; ib.fill(0); FL2.n = 0; }
      if (moved) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const u = tall ? y - cy - o : x - cx - o, v = tall ? x - cx : y - cy, d = depth(u, v); if (d < -3.5) continue;
        const du = Math.abs(u) > c ? (Math.abs(u) - c) * (u < 0 ? -1 : 1) : 0, ex = (tall ? v : du) / r, ey = (tall ? du : v) / r, lit = -(ex * 0.56 + ey * 0.66);
        if (d < 5 && FL2.n < E.length - 5) { const n = FL2.n; E[n] = y * W + x; E[n + 1] = u; E[n + 2] = v; E[n + 3] = d; E[n + 4] = lit; FL2.n = n + 5; }
        if (d < 1.5) continue;
        const e = ex * ex + ey * ey, k = 2.75 + lit * 1.9 * e + (1 - e) * 0.25 + m.cyt[((y + Math.floor(t)) & 127) * 128 + ((x + Math.floor(t * 1.7)) & 127)] * 2.4 + (bay(x, y) - 0.5) * 1.1 - (d < 7 ? 0.5 : 0); ib[y * W + x] = BODY[k < 1 ? 1 : k >= 5 ? 5 : k | 0];
      }
      g.blit(FL2.s, 0, 0);
      for (let n = 0; n < FL2.n; n += 5) {                                      // its edge is never still
        const i = E[n], u = E[n + 1], v = E[n + 2], d = E[n + 3] + am * 0.5 * (Math.sin(u * 0.1 + v * 0.06 + t * 0.7) + Math.sin(v * 0.12 - u * 0.045 - t * 0.9));
        if (d < 0) { if (d > -1) buf[i] = INK32; else if (on && d > -2) buf[i] = CREAM32; else if (E[n + 3] > 1.5) buf[i] = dk; } else if (d < 3) skin(i, d, E[n + 4]); else if (!ib[i]) buf[i] = BODY[1];
      }
    }
    /* a fiber: a bend from one point to another, in shares; lit pieces run along it toward the pole it hangs on. `out`: px round
       the middle of each new nucleus that it stays out of */
    function fiber(g, u0, v0, uc, vc, u1, v1, a, b, t, o) {
      const s = Q.s, X0 = sx(u0 * s, v0 * s), Y0 = sy(u0 * s, v0 * s), X1 = sx(uc * s, vc * s), Y1 = sy(uc * s, vc * s), X2 = sx(u1 * s, v1 * s), Y2 = sy(u1 * s, v1 * s), n = Math.ceil((Math.hypot(X1 - X0, Y1 - Y0) + Math.hypot(X2 - X1, Y2 - Y1)) * 1.15) + 1, to = o && o.to !== undefined ? o.to : 1, clip = o && o.clip; let lx = -999, ly = 0;
      for (let i = 0; i <= n * to; i++) {
        const w = i / n, z = 1 - w, x = Math.round(z * z * X0 + 2 * z * w * X1 + w * w * X2), y = Math.round(z * z * Y0 + 2 * z * w * Y1 + w * w * Y2);
        if (x === lx && y === ly) continue; lx = x; ly = y;
        if (clip && depth(m.tall ? y - m.cy - Q.o : x - m.cx - Q.o, m.tall ? x - m.cx : y - m.cy) < clip) { if (o.go) continue; return; }
        if (o && o.out) { const p = Math.abs(m.tall ? y - m.cy - Q.o : x - m.cx - Q.o) - Q.c, q = m.tall ? x - m.cx : y - m.cy; if (p * p + q * q < o.out * o.out) continue; }
        const f = ((i + t * 5) / 7) % 1; g.p(x, y, f < 0.42 ? a : b);
        if (o && o.wide) g.p(m.tall ? x + o.wide : x, m.tall ? y : y + o.wide, b);
      }
    }
    const GF = HUE.green, G1 = GF[1], G2 = GF[2], G3 = GF[3], G4 = GF[4];
    const PO = [[0, 0], [0, 0]];
    /** where a centrosome is, in shares: k 0 left, 1 right */
    function poles() {
      for (let k = 0; k < 2; k++) {
        const side = k ? 1 : -1, p = PO[k]; let u, v;
        if (T <= 1) { const w = part(T, 0.15, 1), a = -Math.PI / 2 + side * lerp(0.14, Math.PI / 2, w), d = lerp(0.52, 0.57, w); u = Math.cos(a) * d; v = Math.sin(a) * d; }
        else if (T < 5.7) { u = side * keyed(T, KP); v = 0; }
        else { const w = part(T, 5.7, 7), cc = keyed(T, KC), a = (side > 0 ? 0 : Math.PI) + (side > 0 ? -1 : 1) * w * Math.PI / 2, d = lerp(keyed(5.7, KP) - keyed(5.7, KC), 0.413, w); u = side * cc + Math.cos(a) * d; v = Math.sin(a) * d; }
        p[0] = u; p[1] = v;
      }
      if (zoom) { const a = [PO[0][0], PO[0][1]], s = lerp(1, 1 / 0.795, zoom); for (let k = 0; k < 2; k++) if (k === 0 || zoom > 0.5) { const w = smooth((zoom - 0.5) * 2); PO[k][0] = a[0] + (k ? 1 : -1) * 0.07 / s * w; PO[k][1] = a[1]; } }
    }
    function asters(g, t) {
      const mit = part(T, 0.4, 1.1) * (1 - part(T, 5, 6.4));
      for (let k = 0; k < 2; k++) {
        const side = k ? 1 : -1, [pu, pv] = PO[k], n = 13;
        for (let j = 0; j < n; j++) {
          const a = (j + 0.5) / n * TAU + 0.16 * Math.sin(j * 5 + k * 2), inn = -Math.cos(a) * side, w = (t * (0.11 + 0.05 * hash(j, k, 5)) + hash(j, k, 6)) % 1, grow = V6.motion ? (w < 0.75 ? 0.55 + 0.6 * w : 1 - (w - 0.75) * 1.8) : 0.85;
          let L = lerp(0.95, inn > 0.25 ? 0.12 : 0.55, mit) * grow; const bend = 0.16 * Math.sin(j * 3.1 + k) * (1 - 0.5 * mit), ca = Math.cos(a), sa = Math.sin(a);
          fiber(g, pu, pv, pu + ca * L * 0.5 - sa * bend * L, pv + sa * L * 0.5 + ca * bend * L, pu + ca * L, pv + sa * L, j % 3 ? G1 : G2, G1, t * (j & 1 ? 1 : 0.7), { clip: 4 });
        }
      }
    }
    /** the fibers that reach past the middle: a barrel; later the bundle the ring closes on */
    function barrel(g, t, front) {
      if (T < 1.02 || T > 6.6) return;
      const on = part(T, 1.02, 1.9), late = part(T, 3.9, 4.9), n = 5, gone = part(T, 6, 6.6), nk = Math.max(0.02, Q.n / Q.s), out = T < 4.2 ? 0 : part(T, 4.2, 4.85) * (nucR() * Q.s + 2);      // as the new walls close, the fibers are left outside
      for (let k = 0; k < 2; k++) {
        const side = k ? 1 : -1, [pu, pv] = PO[k], cc = Q.c / Q.s;
        for (let j = 0; j < n * 2; j++) {
          if ((j & 1) !== front) continue;
          const q = (j + 0.5 + (k ? 0.25 : -0.25)) / (n * 2) * 2 - 1, w = V6.motion ? 0.88 + 0.12 * Math.sin(t * 1.3 + j * 2.3 + k) : 1, reach = on < 1 ? on * (0.75 + 0.25 * Math.sin(t * 5 + j * 2 + k)) : w;
          const wide = q * 0.68, h1 = hash(j, k, 31), vEnd = lerp(wide, q * Math.min(lerp(0.4, 0.2, part(T, 4.3, 5)), nk * 0.55), late), tight = part(T, 5, 6), su = lerp(pu, side * lerp(cc * (0.5 + 0.35 * h1), 0.13 + 0.1 * h1, tight), late), sv = lerp(pv, q * lerp(0.4, Math.min(0.34, nk + 0.06), tight), late);
          const eu = -side * lerp(0.14, 0.03 + 0.07 * hash(j, k, 32), late) * (1 - gone);
          fiber(g, su, sv, lerp(su, eu, 0.5), lerp(vEnd * 1.12, lerp(sv, vEnd, 0.8), late), eu, vEnd, front ? G3 : G2, front ? G2 : G1, t, { to: reach, clip: T > 4.6 ? 1.5 : 0, go: true, out });
        }
      }
    }

    /* ------------------------------------------------ the rest of the cell */
    /** the edge's distance from the middle line at u, px */
    function halfWidth(u) { const a = Math.abs(u); if (a < Q.ut) return Q.h - Math.sqrt(Math.max(0, Q.f * Q.f - a * a)); const d = a - Q.c; return Math.sqrt(Math.max(0, Q.r * Q.r - d * d)); }
    const nucR = () => (T < 3 ? 0.42 : keyed(T, KN)), nucU = () => (T < 3 ? 0 : Q.c / Q.s);
    /* what floats in it goes where the cell goes: p along it, q across it, -1 to 1. They come in pairs, a left one and a
       right one, so that each new cell gets its half, and when it starts over every one of them has split in two */
    const IT = [];
    (function () {
      const r = rng(41), add = (kind, n, o) => { for (let i = 0; i < n; i++) for (const sd of [-1, 1]) { let p, q, e, near, go = 0; do { p = 0.04 + 0.92 * r(); q = r() * 2 - 1; e = Math.hypot(p, q); near = o.gap && IT.some(b => b.kind === kind && Math.hypot(b.p - sd * p, b.y - q) < o.gap); } while ((e > (o.out || 0.93) || e < o.in || near) && go++ < 400); const w = Math.sqrt(1 - p * p); IT.push(Object.assign({ kind, p: sd * p, q: clamp(q / w, -0.93, 0.93), y: q, ph: r() * TAU, i, turn: Math.atan2(q, sd * p) + Math.PI / 2 + (r() - 0.5) * 1.2, z: r() }, o)); } };
      add('grain', 130, { in: 0.42 }); add('mito', 8, { in: 0.6, out: 0.86, gap: 0.27 }); add('sac', 10, { in: 0.5, gap: 0.12 });
    })();
    const POS = [0, 0, 0, 0];
    function where(it, t, mate) {
      let u7 = 0, v7 = 0; if (mate) { where(mate, t, null); u7 = POS[2]; v7 = POS[3]; }
      const s = Q.s, e = keyed(T, [4, 0, 5, 0.1, 6, 0.24]), sd = it.p < 0 ? -1 : 1, a = Math.abs(it.p), j = V6.motion ? 0.9 : 0;
      let u = sd * (e + (1 - e) * a) * (Q.c + Q.r), v = it.q * halfWidth(u) * 0.95;
      if (T > 0.6 && T < 5.2) { const k = part(T, 0.6, 1.4) * (1 - part(T, 4.2, 5.2)), eu = 0.7 * s, ev = 0.68 * s, d = Math.hypot(u / eu, v / ev); if (d < 1) v += (v < 0 ? -1 : 1) * (Math.sqrt(Math.max(0, 1 - u * u / eu / eu)) * ev - Math.abs(v)) * k; }
      const nr = (nucR() + 0.07) * s, nu = u - (T < 3 ? 0 : sd * nucU() * s), nd = Math.hypot(nu, v), nk = T < 3 ? 1 - part(T, 1.1, 1.8) : part(T, 4.4, 5.2); if (nd < nr && nk > 0) { const f = lerp(1, nr / Math.max(1, nd), nk); u += nu * (f - 1); v *= f; }
      POS[2] = u; POS[3] = v;
      if (zoom) {                                                               // starting over: from where it was to where it will be
        if (sd < 0 || mate) { if (!mate) { u7 = u; v7 = v; } const z = smooth(zoom), s2 = Q.r; let U = it.p * s2, V = it.q * Math.sqrt(1 - it.p * it.p) * s2 * 0.95; const d = Math.hypot(U, V), r0 = 0.49 * s2; if (d < r0) { U *= r0 / d; V *= r0 / d; } u = lerp(u7, U - Q.c, z); v = lerp(v7, V, z); }
      }
      const dp = depth(u, v), rm = it.kind === 'mito' ? 9 * m.k : 5; if (dp < rm) { const cc = Math.abs(u) > Q.c ? sd * Q.c : u, h = Math.hypot(u - cc, v) || 1, f = Math.max(0, 1 - (rm - dp) / h); if (u * sd > 0) { u = cc + (u - cc) * f; v *= f; } }
      POS[0] = sx(u + j * Math.sin(t * (0.5 + it.z * 0.6) + it.ph) * 1.4, v); POS[1] = sy(u, v + j * Math.sin(t * (0.4 + it.z * 0.7) + it.ph * 2) * 1.4); return POS;
    }
    const DIMM = ramp(P.flameDeep, TP.shared[0], FL[0], TP.shared[1], FL[1]), DUST = ramp(PL[2], PL[3], PL[3], PL[4]), DUSTB = ramp(TP.music[0], TP.rink[0], PL[3], TP.music[1]);
    function floaters(g, t) {
      const wd = Math.max(4, Math.round(7 * m.k)), small = m.low;
      for (let n = 0; n < IT.length; n++) for (let twin = 0; twin < (zoom && (n & 1) ? 2 : 1); twin++) {
        const it = IT[n]; if (it.kind === 'mito' && small && it.i > 4) continue;
        const o = where(it, t, twin ? IT[n - 1] : null), x = Math.round(o[0]), y = Math.round(o[1]);
        if (it.kind === 'grain') { const c = (it.i % 3 ? DUST : DUSTB)[it.i & 3]; if (it.i % 4 === 0) { g.r(x, y, 2, 2, c); } else g.p(x, y, c); }
        else if (it.kind === 'mito') { const e = it.z * 0.6, w = part(T, 0.2 + e, 0.9 + e) * (1 - part(T, 5.3 + e, 6 + e)); g.spr(mitoArt(Math.max(6, Math.round((19 - 3 * Math.round(w * 2.6)) * m.k)), wd, it), x, y); }      // long while the cell rests, short while it divides
        else g.spr(A.vesicle(m.low ? 1.5 : it.z > 0.5 ? 2.5 : 2, { ramp: it.i % 3 === 0 ? ramp(TP.build[0], '#235a33', TP.build[1], TP.build[1], TP.build[2]) : ramp(TP.music[0], TP.rink[0], TP.rink[1], TP.rink[1], TP.rink[2]) }), x, y);
      }
    }
    const mitoArt = (len, w, it) => A.memo(['dm', len, w, it.i, m.tall].join(), () => A.mito({ len, w, turn: it.turn, seed: it.i * 3 + 1, bend: 0, ramp: DIMM }));

    /* the ER: sheets round the nucleus while it is whole; pushed out to the edge while the spindle works; then round the new ones */
    const NET = []; { const r = rng(77); for (let i = 0; i < 9; i++) for (const sd of [-1, 1]) NET.push({ sd, a: (r() - 0.5) * 2.5, half: 0.28 + 0.4 * r(), j: i % 4, ph: r() * TAU }); }
    function net(g, t) {
      const s = Q.s, a1 = part(T, 0.9, 1.9) * (1 - part(T, 4.3, 5.6)), two = part(T, 3.9, 5.4), late = T < 3 ? 0 : 1, scale = lerp(1, 0.795, two), C0 = ramp(TP.rink[0], LN[6], TP.rink[0], SL[2]);
      for (const n of NET) {
        const uc = late * n.sd * Q.c, spread = lerp(1, 1.9, two), rad = lerp(0.51 + n.j * 0.065, 0.83 + n.j * 0.035, a1) * s * scale, c = C0[n.j], len = n.half * rad * spread;
        for (let q = -len; q <= len; q += 0.8) {
          const a = (n.sd < 0 ? Math.PI : 0) + n.a * spread + q / rad, r = rad + 2.2 * m.k * Math.sin(q * 0.19 / m.k + n.ph + t * 0.5), u = uc + Math.cos(a) * r, v = Math.sin(a) * r; if (depth(u, v) < 5) continue;
          const x = Math.round(sx(u, v)), y = Math.round(sy(u, v)); g.p(x, y, c); if ((Math.round(q) & 7) < 5) g.p(x, y + 1, c);
        }
      }
    }
    /* the nucleus: what is in it is darker; its wall is two skins with pores, and it comes apart along them */
    const ARCS = 16;
    function nucleus(g, t) {
      const hide = T < 3 ? part(T, 1.02, 1.75) : 1 - part(T, 4.3, 4.98); if (hide >= 1) return;
      const s = Q.s, V = HUE.violet, r = nucR() * s;
      for (let k = 0; k < (T < 3 ? 1 : 2); k++) {
        const uc = T < 3 ? 0 : (k ? 1 : -1) * Q.c, X = sx(uc, 0), Y = sy(uc, 0), n = Math.ceil(r), full = 1 - hide * 1.5;
        if (full > 0) for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) {
          const d = Math.sqrt(x * x + y * y); if (d > r - 1) continue; const px = Math.round(X + x), py = Math.round(Y + y); if (full < 1 && full <= bay(px, py)) continue;
          const c = m.cyt[((py * 2) & 127) * 128 + ((px * 2 + Math.floor(t)) & 127)] * 2.6 + (x + y) / r * 0.55 + (bay(px, py) - 0.5) * 0.9; g.p(px, py, V[c > 0.55 ? 1 : 0]);
        }
      }
    }
    function wall(g, t) {
      const hide = T < 3 ? part(T, 1.0, 1.9) : 1 - part(T, 4.2, 4.98); if (hide >= 1) return;
      const s = Q.s, V = HUE.violet, r = nucR() * s, half0 = Math.PI / ARCS - 0.8 / r;
      for (let k = 0; k < (T < 3 ? 1 : 2); k++) {
        const uc = T < 3 ? 0 : (k ? 1 : -1) * Q.c, X = sx(uc, 0), Y = sy(uc, 0);
        if (hide <= 0) {                                                        // whole: two skins with a gap between, and where they meet a pore
          const X0 = Math.round(X), Y0 = Math.round(Y), n = Math.ceil(r) + 2;
          for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) {
            const d = Math.sqrt(x * x + y * y), e = r + 0.5 - d; if (e < -1 || e >= 4 || d < 1) continue;
            if (e < 0) { g.p(X0 + x, Y0 + y, INK); continue; }
            const lit = -(x * 0.56 + y * 0.62) / d, f = Math.abs(((Math.atan2(y, x) + 0.02 * Math.sin(t * 0.5)) / TAU * ARCS + ARCS) % 1 - 0.5) * TAU / ARCS * d;         // f: px from the middle between two pores
            const pore = TAU / ARCS * d / 2 - f; if (pore < 0.7) { g.p(X0 + x, Y0 + y, e < 3 ? PL[1] : V[1]); continue; }
            g.p(X0 + x, Y0 + y, pore < 1.6 ? V[lit > 0 ? 3 : 2] : e < 1 ? V[lit > 0.15 ? 4 : lit > -0.55 ? 3 : 2] : e < 2 ? V[0] : e < 3 ? V[lit > 0.3 ? 3 : 2] : V[0]);
          }
          continue;
        }
        for (let i = 0; i < ARCS; i++) {
          const h1 = hash(i, k, 21), h2 = hash(i, k, 22), late = clamp(hide * 1.35 - h1 * 0.35, 0, 1), a = (i + 0.5) / ARCS * TAU + (h2 - 0.5) * 0.7 * late + 0.02 * Math.sin(t * 0.5), half = half0 * (1 - 0.85 * late), off = (late * late * (0.22 + 0.24 * h1)) * s + (late ? 0 : 0.6 * Math.sin(t * 0.8 + i * 2.1)), ca = Math.cos(a), sa = Math.sin(a), tilt = (h2 - 0.5) * 1.8 * late;
          if (late >= 1) continue;
          const mx = X + ca * (r + off), my = Y + sa * (r + off), N2 = Math.max(1, Math.round(half * r * 2)), dim = late > 0.6 ? 1 : 0;
          for (let q = -N2; q <= N2; q++) {
            const w = q / N2 * half, rx = Math.cos(w) - 1, ry = Math.sin(w), b = a + tilt, x = Math.cos(b) * rx - Math.sin(b) * ry, y = Math.sin(b) * rx + Math.cos(b) * ry, nx = Math.cos(b + w), ny = Math.sin(b + w), lit = -(nx * 0.56 + ny * 0.62), lip = Math.abs(q) >= N2 - 1 ? 1 : 0;
            const px = mx + x * r, py = my + y * r; g.p(Math.round(px + nx), Math.round(py + ny), INK);
            g.p(Math.round(px - nx), Math.round(py - ny), lip ? V[4 - dim] : V[0]); g.p(Math.round(px - nx * 2), Math.round(py - ny * 2), V[2 + (lit < -0.3 ? 1 : 0) - dim]); g.p(Math.round(px), Math.round(py), V[clamp((lit > 0.1 ? 4 : lit > -0.55 ? 3 : 2) - dim, 1, 5)]);
          }
        }
      }
    }
    const NEO = r => A.memo(['dn', r].join(), () => A.blob({ parts: [[-r * 0.22, -r * 0.1, r * 0.72], [r * 0.35, r * 0.12, r * 0.6], [-r * 0.1, r * 0.35, r * 0.5]], ramp: HUE.rose.slice(0, 4), seed: 4, lump: r < 5 ? 0 : 0.7, dith: r < 5 ? 0 : 0.5, outline: r < 3 ? null : HUE.violet[0] }));
    function nucleoli(g, t) {
      const f = T < 3 ? 0.12 * (1 - part(T, 0.15, 0.8)) : 0.095 * part(T, 5.1, 7), r = Math.round(f * Q.s * 2) / 2; if (r < 1.5) return;
      for (let k = 0; k < (T < 3 ? 1 : 2); k++) { const uc = T < 3 ? 0 : (k ? 1 : -1) * Q.c, z = nucR() * Q.s; g.spr(NEO(r), Math.round(sx(uc + 0.2 * z, 0.22 * z)), Math.round(sy(uc + 0.2 * z, 0.22 * z) + (V6.motion ? 0.6 * Math.sin(t * 0.5) : 0))); }
    }
    /* two short barrels at right angles in their cloud, the brightest place a fiber can hang on */
    const CEN = () => A.memo(['dc', m.low].join(), () => {
      const B = PART.centriole, s = V6.sprite(m.low ? ['.aab.', 'ccckb', '.bbc.'] : ['.......abbb.', '......abdbdb', '......bdkkbd', '......dbkkdb', '.aaaaabdbdbd', 'aaaaaacbdbd.', 'ccccccdkd...', 'bbbbbbckd...', 'ccccccdkd...', '.dddddcd....'], { a: B[4], b: B[3], c: B[1], d: B[2], k: PL[1] }, { outline: INK }); s.ax = s.W >> 1; s.ay = s.H >> 1; return s;
    });
    function centrosomes(g, t) {
      const r = Math.max(3, Math.round(8 * m.k)), glow = part(T, 0.5, 1.2) * (1 - part(T, 5, 6.5));
      for (let k = 0; k < 2; k++) {
        const x = Math.round(sx(PO[k][0] * Q.s, PO[k][1] * Q.s)), y = Math.round(sy(PO[k][0] * Q.s, PO[k][1] * Q.s));
        if (zoom && k && zoom < 0.5) continue;
        for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.sqrt(i * i + j * j) / r; if (d < 1 && (1 - d) * (0.8 + glow) > bay(x + i, y + j)) g.p(x + i, y + j, d < 0.6 ? G2 : G1); }
        g.spr(CEN(), x, y);
      }
    }
    /* the ring under the skin of the waist: seen a little from one side, so there is a far half and a near half */
    function ring(g, t, near) {
      const on = part(T, 4.15, 4.8) * (1 - part(T, 6.2, 6.5)); if (on <= 0) return;
      const rv = Math.max(1.5, Q.n - 1), ru = Math.max(1.6, 0.13 * Q.n + 1), E = HUE.red, n = Math.ceil(rv * 5), sl = (1 - Q.n / Q.s) * 40;
      for (let i = 0; i <= n; i++) {
        const a = -Math.PI / 2 + i / n * Math.PI, u = Math.cos(a) * ru * (near ? 1 : -1), v = Math.sin(a) * rv, s = Math.abs(v) + sl, b = Math.floor(s / 2.5); if (hash(b, v < 0 ? 1 : 2, near + 5) > on * 1.2) continue;
        const x = Math.round(sx(u, v)), y = Math.round(sy(u, v)), c = near ? (b & 1 ? E[4] : FL[3]) : b & 1 ? E[1] : E[2];
        if (near) { g.r(x - 1, y - 1, 3, 3, b & 1 ? E[2] : E[3]); g.p(x - 1, y - 1, c); g.p(x, y, c); } else g.r(x, y, 2, 2, c);
      }
    }

    /* ---------------------------------------------------- the chromosomes */
    const PX = new Float32Array(M * 16), PY = new Float32Array(M * 16), KU = new Float32Array(16), KV = new Float32Array(16);
    let TH = 3;
    /** all 16 chromatids: node positions in px on the screen, and where each is held */
    function chromatids(t) {
      const s = Q.s, mv = V6.motion ? 1 : 0, loose = T < 3 ? 1 - part(T, 0.05, 0.86) : part(T, 4.4, 7) * 1, th = Math.max(2, 3.6 * m.k);
      TH = T < 3 ? lerp(1, th, part(T, 0.25, 0.95)) : lerp(th, 1, part(T, 4.6, 5.95));
      for (const c of CHR) for (let k = 0; k < 2; k++) {
        const side = k ? 1 : -1, id = (c.i * 2 + k) * M;
        /* its middle, the way its arms point, its length */
        let u, v, phi, L, fold = 0, sep = 0.5 * (TH + 1.2) / s;
        const cap = part(T, c.cap + 0.1, c.cap + 0.55), cong = part(T, 2.02 + c.late * 0.62, 2.42 + c.late * 0.8);
        if (T <= 3.1) {
          u = lerp(c.a[0], c.b[0], cap) + c.first * 0.15 * bump((T - c.cap) / 0.34); v = lerp(c.a[1], c.b[1], cap); phi = lerp(c.a[2], c.b[2], ease.outBack(cap)); L = lerp(c.len, c.len3, part(T, 1.1, 2.7));
          u = lerp(u, 0, cong); v = lerp(v, c.v, cong); phi = lerp(phi, Math.PI / 2 + c.tilt, cong);
          const tug = part(T, c.cap + 0.3, c.cap + 0.5) * (1 - 0.72 * cong); u += tug * 0.035 * (Math.sin(t * 2.3 * mv + c.i * 2) + 0.6 * Math.sin(t * 3.9 * mv + c.i)) ; phi += tug * 0.12 * Math.sin(t * 1.9 * mv + c.i * 1.3);
          if (T > 2 && T < 3) u += 0.05 * Math.sin((T - 2) * 26 + c.i) * bump(clamp((T - 2) / 0.95, 0, 1)) * (1 - cong * 0.6);
          sep *= part(T, 0.2, 0.9); if (T > 3) sep += 0.01 * part(T, 3, 3.1);
        } else {
          const w = ease.inOutSine(clamp((T - 3.1 - 0.02 * hash(c.i, k, 7)) / 0.72, 0, 1)), go = part(T, 4.2, 4.75), pu = Math.abs(PO[k][0]), cc = Q.c / s;
          const lead = lerp(0, pu - 0.18 - 0.16 * c.v * c.v / 0.3, w); u = side * lerp(lead, cc + 0.06 * (1 - part(T, 5, 7)) + c.off[0], go); v = lerp(lerp(c.v, c.v * 0.7, w), c.off[1] * 1.2, go); phi = Math.PI / 2 + c.tilt * (1 - w); L = c.len3; fold = lerp(0, 1.2, part(T, 3.12, 3.34)) * (1 - 0.35 * go);
          fold = Math.min(fold, Math.asin(Math.min(1, (lead + sep * 0.7) / (L * Math.max(c.mid, 1 - c.mid)))));     // the middles part first, the tips last
          u += side * 0.006 * Math.sin(t * 2 * mv + c.i);
        }
        const ca = Math.cos(phi), sa = Math.sin(phi), nu = sa, nv = -ca, bu = -side;      // nu, nv: across the arms, toward the right pole
        const cu = u + nu * side * sep, cv = v + nv * side * sep, thr = T < 3 ? 0.42 : keyed(T, KN), tc = T < 3 ? 0 : side * (Q.c / s);
        KU[c.i * 2 + k] = cu + side * sep * 0.6; KV[c.i * 2 + k] = cv;
        const coil = 4 * loose * (1 - loose) * 2.3 / s;
        for (let j = 0; j < M; j++) {
          const q = (j / (M - 1) - c.mid) * L, aq = Math.abs(q), f = fold * Math.min(1, aq / 0.05), sg = q < 0 ? -1 : 1, bow = 0.5 * aq * aq / 0.2 * (T < 3 ? 1 : 0), fl = 0.012 * Math.sin(t * 1.7 * mv + c.i * 2 + aq * 14 + k * 0.5) * (aq / 0.1);
          let x = cu + ca * sg * aq * Math.cos(f) + bu * aq * Math.sin(f) + nu * (fl + bow * (c.i % 3 - 1) * 0.5), y = cv + sa * sg * aq * Math.cos(f) + nv * (fl + bow * (c.i % 3 - 1) * 0.5) + (T > 3.1 ? fl : 0);
          const pin = 1 - Math.min(1, aq / 0.035); if (T <= 3.1) { x -= nu * side * sep * 0.42 * pin; y -= nv * side * sep * 0.42 * pin; }
          if (loose > 0) {
            const wx = c.X[j] + 0.03 * Math.sin(t * 0.7 * mv + j * 0.8 + c.i), wy = c.Y[j] + 0.03 * Math.sin(t * 0.6 * mv + j * 0.7 + c.i * 2), z = coil * Math.sin(j * 2.4);
            x = lerp(x, tc + wx * thr, loose) + nu * z; y = lerp(y, wy * thr, loose) + nv * z;
          }
          PX[id + j] = sx(x * s, y * s); PY[id + j] = sy(x * s, y * s);
        }
      }
    }
    /** a round brush along the nodes: w px across, moved by d px toward the light, colour by the place along it */
    function stroke(g, id, w, d, c, cb, bands, z) {
      const r = (w - 1) / 2; c = col(c); cb = col(cb);
      for (let j = 0; j < M - 1; j++) {
        const p0 = id + Math.max(0, j - 1), p1 = id + j, p2 = id + j + 1, p3 = id + Math.min(M - 1, j + 2), n = Math.max(1, Math.ceil(Math.hypot(PX[p2] - PX[p1], PY[p2] - PY[p1]) * (w < 3 ? 1.6 : 1.1))), q = bands && ((j * bands) >> 3) % 3 === 1 ? cb : z && z[j] < -0.1 ? cb : c;
        for (let i = 0; i < n; i++) {
          const u = i / n, u2 = u * u, u3 = u2 * u, x = 0.5 * (2 * PX[p1] + (PX[p2] - PX[p0]) * u + (2 * PX[p0] - 5 * PX[p1] + 4 * PX[p2] - PX[p3]) * u2 + (3 * PX[p1] - PX[p0] - 3 * PX[p2] + PX[p3]) * u3) - d, y = 0.5 * (2 * PY[p1] + (PY[p2] - PY[p0]) * u + (2 * PY[p0] - 5 * PY[p1] + 4 * PY[p2] - PY[p3]) * u2 + (3 * PY[p1] - PY[p0] - 3 * PY[p2] + PY[p3]) * u3) - d;
          if (w < 1.5) { g.p(Math.round(x), Math.round(y), q); continue; }
          const a = Math.round(x - r), b = Math.round(y - r), e = Math.round(w); if (e < 3) g.r(a, b, e, e, q); else { g.r(a + 1, b, e - 2, e, q); g.r(a, b + 1, e, e - 2, q); }
        }
      }
    }
    function chromosomes(g, t) {
      const w = TH, thin = w < 1.6;
      for (const i of ORDER) {
        const c = CHR[i], a = c.i * 2 * M, b = a + M, H = c.ramp, both = T < 3.1, one = T < 0.18;
        for (const id of both ? (one ? [a] : [a, b]) : [a, b]) if (!thin) stroke(g, id, w + 2, 0, INK, INK);
        for (const id of both ? (one ? [a] : [a, b]) : [a, b]) {
          if (thin) { stroke(g, id, 1, 0, H[3], H[2], 0, c.Z); continue; }
          stroke(g, id, w, 0, H[2], H[1], c.bands); if (w >= 2) stroke(g, id, w - 1, 0.4, H[3], H[2], c.bands); stroke(g, id, 1, w * 0.3, H[4], H[3], c.bands);
        }
      }
    }
    /** what holds them: one bundle from its own pole to each copy's middle */
    function holders(g, t) {
      const off = part(T, 4.1, 4.6); if (T < 1.1 || off >= 1) return;
      for (const c of CHR) for (let k = 0; k < 2; k++) {
        const at = c.cap + (((k ? 1 : -1) === c.first) ? 0 : 0.16), g1 = part(T, at - 0.22, at); if (g1 <= 0) continue;
        const [pu, pv] = PO[k], ku = KU[c.i * 2 + k], kv = KV[c.i * 2 + k], to = g1 * (1 - off);
        fiber(g, pu, pv, lerp(pu, ku, 0.42), lerp(pv, kv, 0.98), ku, kv, G4, G3, t, { to });
      }
    }
    /** where a fiber holds, a bright grip; it flashes when it catches, and when the copies let go of each other */
    function grips(g, t) {
      if (T < 1.1 || T > 4.3) return;
      for (const c of CHR) for (let k = 0; k < 2; k++) {
        const at = c.cap + (((k ? 1 : -1) === c.first) ? 0 : 0.16); if (T < at) continue;
        const x = Math.round(sx(KU[c.i * 2 + k] * Q.s, KV[c.i * 2 + k] * Q.s)), y = Math.round(sy(KU[c.i * 2 + k] * Q.s, KV[c.i * 2 + k] * Q.s)); g.r(x - 1, y - 1, 2, 2, FL[4]); g.p(x - 1, y - 1, WHITE);
        const f = Math.max(1 - (T - at) / 0.07, T > 3.1 ? 1 - (T - 3.1) / 0.09 : 0); if (f > 0 && f < 1) { const q = Math.round(5 - f * 3); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.p(x + a * q, y + b * q, WHITE); if (f > 0.5) g.p(x + a * (q - 1), y + b * (q - 1), FL[4]); } }
      }
    }
    function scene(g, t) {
      body(); poles(); chromatids(t);
      m.water.draw(g, t); g.blit(m.far, 0, 0); shy(g, t);
      flesh(g, t);
      net(g, t); asters(g, t); floaters(g, t); nucleus(g, t); nucleoli(g, t);
      ring(g, t, 0); barrel(g, t, 0); barrel(g, t, 1); holders(g, t);
      if (T < 3 || T > 4.4) { chromosomes(g, t); wall(g, t); } else { wall(g, t); chromosomes(g, t); }
      grips(g, t); centrosomes(g, t); ring(g, t, 1);
    }

    /* ------------------------------------------------------------ the visitor */
    function next() { const i = R.on ? -1 : (R.i + 1) % STEPS; R.next(); if (i >= 0) api.play('division.cell', { step: i }); }
    /** where he holds on: beside the right pole, on a fiber that goes past it to the edge */
    const HU = [0, 0.62, 1, 0.7, 3.1, 0.7, 4, 0.92, 5, 1.06, 6, 1.27, 7, 1.3], HVV = [0, -0.4, 1, -0.44, 3.1, -0.44, 5, -0.42, 6, -0.42, 7, -0.36];
    function hold() { body(); poles(); const s = Q.s, z = zoom, far = m.low ? 14 : 0, u = far + lerp(keyed(T, HU) * s, 0.62 * Q.r - Q.c, z), v = lerp(keyed(T, HVV) * s, -0.4 * Q.r, z) - far * 0.6, w = V6.motion ? 1.5 : 0; return [sx(u, v) + w * Math.sin(V6.t * 0.9), sy(u, v) + w * Math.sin(V6.t * 1.2 + 1)]; }
    function rope(g, t) {
      if (!hung || (zoom && zoom < 0.5)) return;
      const s = Q.s, X = sx(PO[1][0] * s, PO[1][1] * s), Y = sy(PO[1][0] * s, PO[1][1] * s), hx = him.x + him.facing * 6, hy = him.y - 3, n = Math.ceil(Math.hypot(hx - X, hy - Y)), dx = (hx - X) / (n || 1), dy = (hy - Y) / (n || 1); if (n > 130 * m.k) return;
      for (let i = 0; i < n + 30; i++) { const x = Math.round(X + dx * i), y = Math.round(Y + dy * i + 2 * Math.sin(Math.min(1, i / n) * Math.PI) * 1.2); if (i > n && depth(m.tall ? y - m.cy - Q.o : x - m.cx - Q.o, m.tall ? x - m.cx : y - m.cy) < 4) break; const f = ((i + t * 5) / 7) % 1; g.p(x, y, f < 0.42 ? G4 : G3); g.p(x, y + 1, f < 0.42 ? G3 : G2); }
    }
    function grab(quiet) { if (hung && !quiet) { hung = false; him.let(); him.goTo(...m.home); } else { hung = true; him.goTo(...hold(), () => { if (hung) { him.facing = m.tall ? 1 : -1; him.hold(hold, 'hold'); } }); } if (quiet !== true) api.play('division.me'); }
    const H = A.shapes(api, [{ S: S.cell, has: (x, y) => depth(m.tall ? y - m.cy - Q.o : x - m.cx - Q.o, m.tall ? x - m.cx : y - m.cy) > -2 }]);
    function frame(g, t, dt) {
      R.update(dt); him.update(dt, t);
      scene(g, t);
      rope(g, t); him.draw(g, { outline: S.me.on ? CREAM : null }); way.draw(g, t);
      const L = Q.c + Q.r; S.cell.seat(m.cx, m.cy, Math.round(m.tall ? Q.r * 2 : L * 2), Math.round(m.tall ? L * 2 : Q.r * 2)); const b = him.box(); S.me.seat(b.x, b.y, b.w, b.h, true);
      H.frame();
    }
    return {
      layout, frame, pointer(e) { if (m) H.pointer(e); }, key: ev => him.key(ev), keyup: ev => him.keyup(ev),
      enter() { again = 0; R.reset(true); him.leave(); him.at(...m.home); hung = false; }, leave() { H.clear(); him.leave(); },
      rect(to) {
        if (!m) return null; if (to === 'slide') return way.rect();
        const w = m.tall ? Q.r : Q.c + Q.r, h = m.tall ? Q.c + Q.r : Q.r; return { x: m.cx - w, y: m.cy - h, w: w * 2, h: h * 2 };
      },
      _st: () => ({ m, him, R, S, Q, T: () => T, set: v => { T = v; zoom = 0; }, fx: null })
    };
  } });
})();
