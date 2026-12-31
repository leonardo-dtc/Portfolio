'use strict';
/* v6 · micro-nucleus.js: inside the nucleus, and the DNA itself (round eight).
   Two places of the journey through the microscope. The facts are in
   research/cell.md, sections 4 and 11; the words are in micro.js.

   nucleus  RNA polymerase, cut open, rides along a gene from left to right.
            The lower strand is the template (3' at the left), the RNA grows at
            its right end and leaves at the lower left, 5' end first. Its state
            is worked out from the step and the time alone (now()), so any
            moment can be drawn. The gene is a short insulin, real letters: two
            exons, one intron that starts with GT and ends with AG, AATAAA
            before the end. Cap, splicing and the first letters happen while it
            is still writing, as they do.
   dna      one helix, and the fork that copies it. where(i) says where the
            letter i stands, on each of up to four strands; everything else
            (backbones, bases, bonds, targets) is drawn from that. The whole
            DNA lies to the right, the copies to the left; on a tall frame all
            of it is turned a quarter, whole DNA at the top.

   What must stay true: helices are right-handed (never mirror one); A holds T
   by two bonds, G holds C by three; the helicase rides the template of the
   leading strand; the lagging strand is built away from the fork, in pieces,
   the newest nearest to it, each begun with a little RNA; old strands are blue
   and rose, new ones green, in both copies.

   Cheats of scale: the letters are far too big for their polymerase, the
   intron and the pieces far too short, and the polymerase is open only so that
   one can look inside. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.micro || !V6.micro.art || !V6.micro.me) return;
  const N = V6.micro, A = N.art, { HUE, PART, TONE, INK, CREAM, WHITE, TAU, ramp, noise, LETTER } = A;
  const { col, bay, hash, clamp, lerp, rng, ease } = V6, P = V6.PAL, SL = P.slate, PL = P.plum, FL = P.flame, LN = P.ladder.night, LD = P.ladder.dusk, LY = P.ladder.day, TP = P.topic, RK = TP.rink;
  const GROOVE = TAU * 0.36;                                              // as in A.helix: the second backbone follows the first by 12 px of 34
  const mix2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], S01 = v => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v)), part = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
  const slow = (t, ph, a) => a * (Math.sin(t * 0.31 + ph) + 0.5 * Math.sin(t * 0.53 + ph * 2.1));
  const spark = (g, x, y, r, c) => { x = Math.round(x); y = Math.round(y); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.p(x + a * r, y + b * r, c || WHITE); if (r > 2) g.p(x + a * (r - 1), y + b * (r - 1), c || WHITE); } };
  const ringed = (g, s, x, y, on) => { x = Math.round(x); y = Math.round(y); if (on) g.ring(s, x, y, CREAM); g.spr(s, x, y); };

  /** DNA along a curve (A.helix goes straight): right-handed, w px across, or w(s) where s px along it. o = { w, a, b, phase, from, to, letter(i) -> base, ink } */
  function coil(g, C, o) {
    const W = typeof o.w === 'function' ? o.w : () => o.w, n = C.n, i0 = Math.max(0, Math.round((o.from || 0) / C.step)), i1 = Math.min(n, o.to === undefined ? n : Math.round(o.to / C.step)), a = new Float32Array(n), w = new Float32Array(n);
    let k = o.phase || 0; for (let i = i0; i < i1; i++) { w[i] = W(i * C.step); a[i] = k; k += C.step / (w[i] * 1.7) * TAU; }
    const go = (front, ink) => { for (const q of [1, 0]) { const R = q ? o.b : o.a, m = R.length; for (let i = i0; i < i1; i++) { const z = Math.sin(a[i] + q * GROOVE); if ((z > 0) !== front) continue; const v = Math.cos(a[i] + q * GROOVE) * w[i] / 2, t = Math.max(1, Math.round(w[i] / 7)), T = ink ? t + 2 : t, x = Math.round(C.x[i] + C.nx[i] * v - (T - 1) / 2), y = Math.round(C.y[i] + C.ny[i] * v - (T - 1) / 2); g.r(x, y, T, T, ink ? INK : R[z > 0.55 ? m - 1 : z > 0 ? m - 2 : z > -0.6 ? 1 : 0]); } } };
    go(false, false);
    let last = -1; for (let i = i0; i < i1; i++) { const L = Math.floor(a[i] / TAU * 10 + 100); if (L === last || w[i] < 5) { last = L; continue; } last = L; const p = Math.cos(a[i]) * w[i] / 2, q = Math.cos(a[i] + GROOVE) * w[i] / 2, far = Math.sin(a[i]) + Math.sin(a[i] + GROOVE) < 0, ch = o.letter ? o.letter(L) : null, c1 = ch ? LETTER[ch][far ? 0 : 1] : o.a[1], c2 = ch ? LETTER[A.pair(ch)][far ? 0 : 1] : o.b[1], N2 = Math.max(2, Math.ceil(Math.abs(p - q) * 2)); for (let j = 0; j <= N2; j++) { const v = lerp(p, q, j / N2); g.p(Math.round(C.x[i] + C.nx[i] * v), Math.round(C.y[i] + C.ny[i] * v), j * 2 < N2 ? c1 : c2); } }
    if (o.ink !== null) go(true, true); go(true, false);
  }

  /* ================================================================ nucleus */
  /* one gene, coding strand, 5' to 3': the first letters of a real message (human insulin), one short
     part between that is cut out (it starts GT and ends AG, as they do), the sign AATAAA at the end */
  const PRO = 'GGCTATAAAAGGCCAGCTGGGCTAACC', EX1 = 'CTGCCATGGCCCTGTG', INT = 'GTAAGTCTGACTTCAG', EX2 = 'GATGCGCCTCCTGCAATAAA', TER = 'CTGCTGTGTCTGGTGCAG', GENE = PRO + EX1 + INT + EX2 + TER;
  const E1 = EX1.length, I1 = E1 + INT.length, E2 = I1 + EX2.length, LC = GENE.length;
  const dna = i => GENE[(((i + PRO.length) % LC) + LC) % LC], rna = i => { const c = dna(i); return c === 'T' ? 'U' : c; };

  /* the machine at two sizes: letters one can read, and blocks for a low window */
  const BIG = { k: 1, p: 8, sz: 2, x0: 22, yc: 20, bc: 26, yr: -6, br: 1, yt: -18, bt: -25, w: 20, th: 3, hid: 12, pt: 4 };
  const LOWZ = { k: 0.5, p: 4, sz: 1, x0: 11, yc: 9, bc: 13, yr: -3, br: 0.5, yt: -9, bt: -13, w: 10, th: 2, hid: 12, pt: 3 };

  N.place('nucleus', { up: 'cell', create(api) {
    const him = N.me({ R: 16, facing: -1 }), way = A.way(api, { next: () => S.chromatin }), W0 = api.words.spots;
    let m = null, still = null, base = null, inner = null, outer = null, baseKey = '', fx = null, was = V6.motion, click = null, leaving = 0;
    const polyO = { travel: false, on: next };
    const S = {
      up: way.S, in: way.I, me: api.spot('me', { on: over }), polymerase: api.spot('polymerase', polyO), chromatin: api.spot('chromatin', { travel: true, on: unwind }),
      nucleolus: api.spot('nucleolus', { on: () => begin('nucleolus') }), pore: api.spot('pore', { on: () => begin('pore') })
    };

    /* -------------------------------------------------------------- the plan */
    function layout(l) {
      way.layout(l); him.fit(l);
      const { W, H, top, bot, fh, tall } = l;
      if (m && m.W === W && m.H === H && m.top === top && m.px === l.px) return;
      const old = m, low = fh < 110 && !tall, Z = low ? LOWZ : BIG, k = Z.k;
      m = { W, H, px: l.px, top, bot, tall, low, Z, tail: low ? 14 : 20, gap: low ? 7 : 13 };      // tail: how many A's it gets; gap: how far it moves off once it is cut free
      if (tall) {
        /* where there is height for it, so low that the spools (87 px above the middle) are seen under the title and its line (their end in CSS px) */
        const wy = Math.round(bot - Math.max(38, fh * 0.105)), ex = Math.round(W * 0.5), ey = Math.round(Math.max(top + fh * 0.36, Math.min((W * l.px < 480 ? 244 : 190) / l.px + 93, wy - 130)));
        m.E = [ex, ey]; m.pore = [Math.round(W * 0.36), wy]; m.out = [0, 1];
        m.wall = [[W + 24, wy - 26], [W * 0.8, wy - 9], [W * 0.58, wy - 1], [W * 0.36, wy], [W * 0.14, wy - 5], [-24, wy - 20]];
        m.dnaPts = [[ex - 128, ey - 66], [ex - 112, ey - 40], [ex - 96, ey - 12], [ex - 76, ey], [ex - 38, ey], [ex, ey], [ex + 38, ey], [ex + 72, ey], [ex + 92, ey - 12], [ex + 88, ey - 40], [ex + 66, ey - 56]];
        m.neo = [Math.round(W * 0.77), Math.round(ey + (wy - ey) * 0.63), 25]; m.me = [Math.round(W * 0.15), Math.round(ey + Math.max(72, (wy - ey) * 0.36))];      // clear of the hole the copy comes out of
        const e = [ex - 57, ey + 32], y0 = ey + 56, x0 = W * 0.3, x1 = W * 0.86, h = Math.min(17, (wy - ey - 80) / 7);
        m.lane = [e, [e[0] - 4, ey + 44], [W * 0.32, y0], [W * 0.6, y0 + 3], [x1, y0], [W * 0.93, y0 + h * 0.8], [x1 - 6, y0 + h * 1.5], [W * 0.56, y0 + h * 1.4], [W * 0.38, y0 + h * 1.6], [W * 0.32, y0 + h * 2.4], [W * 0.4, y0 + h * 3.1], [W * 0.46, y0 + h * 4], [W * 0.4, wy - 34], [m.pore[0], wy - 22], [m.pore[0], wy], [m.pore[0], wy + 14], [m.pore[0] + 16, wy + 21], [W * 0.62, wy + 18], [W * 0.86, wy + 17], [W + 30, wy + 12], [W + 160, wy + 10]];
        m.rest = m.lane.slice(0, 6).concat([[W * 1.02, y0 + h * 1.6], [W * 1.2, y0 + h * 2]]); m.loopN = -1;
        m.beads = [[0.62, -58], [0.44, -72], [0.3, -57], [0.13, -70]]; m.far = [W * 0.32, top + 34, W * 0.8];
      } else {
        const ex = Math.round(W * (low ? 0.44 : 0.47)), ey = Math.round(low ? top + fh * 0.42 : top + fh * 0.42), wx = Math.round(W - Math.max(low ? 24 : 34, W * 0.105)), py = Math.round(low ? top + fh * 0.66 : top + fh * 0.56);
        m.E = [ex, ey]; m.pore = [wx, py]; m.out = [1, 0];
        const R = low ? 170 : 250, xw = y => wx - (R - Math.sqrt(Math.max(0, R * R - (y - py) * (y - py))));
        m.wall = []; for (let i = -6; i <= 6; i++) { const y = py + i * (H * 0.2); m.wall.push([xw(y), y]); }
        m.dnaPts = [[ex - 117 * k, ey + 36 * k], [ex - 107 * k, ey + 18 * k], [ex - 93 * k, ey + 5 * k], [ex - 74 * k, ey], [ex - 38 * k, ey], [ex, ey], [ex + 38 * k, ey], [ex + 70 * k, ey], [ex + 92 * k, ey - 5 * k], [ex + 108 * k, ey - 20 * k], [ex + 122 * k, ey - 34 * k]];
        m.neo = low ? [Math.round(W * 0.76), Math.round(bot - 6), 13] : [Math.round(wx - 52), Math.round(top + fh * 0.84), 26]; m.me = low ? [Math.round(W * 0.735), Math.round(top + fh * 0.3)] : [Math.round(W * 0.095), Math.round(top + fh * 0.8)];
        const e = [ex - 57 * k, ey + 32 * k], b = bot - (low ? 2 : 19), x0 = ex - 62 * k, x1 = m.neo[0] - m.neo[2] - (low ? 8 : 14), h = Math.max(16, (b - ey - 56 * k) / 2);          // b: the flat part, high enough for the two that splice to hang under it; h: from one bend to the next
        /* where the copy goes. In a low window it bends enough for the longest one to lie inside the wall */
        m.lane = low
          ? [e, [e[0] - 9, ey + 19], [e[0] - 18, b - 7], [e[0] - 15, b - 1], [x0 + 4, b], [ex, b - 3], [ex + 27, b], [ex + 39, b - 8], [ex + 44, py], [ex + 52, py - 1], [ex + 57, py + 6], [wx - 22, py + 6], [wx - 11, py], [wx, py], [wx + 12, py], [wx + 15, py - 12], [wx + 14, py - 40], [wx + 14, py - 120]]
          : [e, [e[0] - 6, ey + 44], [x0 - 6, b - h * 0.9], [x0 + 8, b], [lerp(x0, x1, 0.45), b + 2], [x1 - 6, b - 1], [x1 + 4, b - h * 0.55], [x1 - 10, b - h], [lerp(x0, x1, 0.5), b - h * 1.02], [x0 + 26, b - h], [x0 + 20, b - h * 1.45], [x0 + 46, b - h * 1.78], [lerp(x0, x1, 0.62), b - h * 1.72], [lerp(x1, wx, 0.35), py + 6], [wx - 26, py], [wx, py], [wx + 14, py], [wx + 20, py - 14], [wx + 17, py - 44], [wx + 16, py - 80], [wx + 14, py - 240]];
        m.rest = m.lane.slice(0, low ? 7 : 6).concat(low ? [[ex + 46, b + 5], [ex + 60, b + 16]] : [[x1 + 10, b + 20], [x1 + 14, H + 14]]); m.loopN = 1;
        m.far = low ? null : [W * 0.24, top + 13, W * 0.72];
      }
      m.LN = A.curve(m.lane); m.LR = A.curve(m.rest); m.C = A.curve(m.dnaPts);
      let bi = 0, bd = 1e9; for (let i = 0; i < m.C.n; i++) { const d = Math.hypot(m.C.x[i] - m.E[0], m.C.y[i] - m.E[1]); if (d < bd) { bd = d; bi = i; } } m.iE = bi;
      const n = m.C.n; m.T = { k: new Float32Array(n), o: new Float32Array(n), w: new Float32Array(n), a: new Float32Array(n), b: new Float32Array(n), za: new Float32Array(n), zb: new Float32Array(n) };
      for (let i = 0; i < n; i++) { const d = Math.abs(i - bi) * 0.5 / k; m.T.w[i] = lerp(Z.w, low ? 4 : 6, S01((d - 78) / 44)); }
      bake();
      if (!old || him.busy) him.at(m.me[0], m.me[1]); else him.at(him.x / old.W * W, him.y / old.H * H);
      for (const [key, x] of [['polymerase', m.E[0]], ['chromatin', m.bx], ['nucleolus', m.neo[0]], ['pore', m.pore[0]]]) S[key].side(tall ? 'top' : key === 'polymerase' ? 'right' : x < W / 2 ? 'right' : 'left');
    }

    /* --------------------------------------------------------------- baking */
    const HW = 6;                                                           // the two skins stand this far from the wall's middle
    function bake() {
      const { W, H, low, tall } = m; baseKey = '';
      inner = A.water(W, H, 'nucleus', { seed: 5, light: tall ? [0.4, 0.3] : [0.42, 0.34], bright: 0.06, crowd: 0 });
      outer = A.water(W, H, 'cell', { seed: 7, light: tall ? [0.4, 1] : [1, 0.5], bright: 0.5, crowd: 0 });
      const C = m.W0 = A.curve(m.wall, { step: 1 }); m.lim = new Float32Array(tall ? W : H).fill(tall ? H : W);
      for (let i = 0; i < C.n; i++) { const q = Math.round(tall ? C.x[i] : C.y[i]); if (q >= 0 && q < m.lim.length) m.lim[q] = tall ? C.y[i] : C.x[i]; }
      m.isOut = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) m.isOut[y * W + x] = (tall ? y - m.lim[x] : x - m.lim[y]) > 0 ? 1 : 0;
      let bi = 0, bd = 1e9; for (let i = 0; i < C.n; i++) { const d = Math.hypot(C.x[i] - m.pore[0], C.y[i] - m.pore[1]); if (d < bd) { bd = d; bi = i; } } m.pi = bi;
      still = new V6.Surface(W, H);
      farWall(); chromatin(); wall();
      const { neo } = m; m.nb = A.memo(['nneo', neo[2]].join(), () => nucleolusArt(neo[2]));
      m.pol = body(m.Z.k);
      const only = (x, y) => (tall ? y < m.lim[clamp(x | 0, 0, W - 1)] - 12 : x < m.lim[clamp(y | 0, 0, H - 1)] - 12);
      m.crowd = A.crowd({ W, H, n: Math.round(W * H / 330), seed: 21, r: [1, 2.4], ramp: TONE.nucleus.mote, only });
      m.crowd2 = A.crowd({ W, H, n: Math.round(W * H / 1500), seed: 8, r: [1.5, 3], amp: 2.2, ramp: ramp(TP.shared[0], TP.shared[0], TP.shared[1], TP.shared[1]), only });
      m.crowdO = A.crowd({ W, H, n: Math.round((tall ? W * 34 : H * 26) / 60), seed: 33, r: [1, 2.6], ramp: ramp(TP.rink[0], LN[6], SL[3], SL[4]), only: (x, y) => !only(x, y) && (tall ? y > m.lim[clamp(x | 0, 0, W - 1)] + 9 : x > m.lim[clamp(y | 0, 0, H - 1)] + 9) });
    }
    /** the inside of the nucleus' wall, far behind: its pores seen from the front, eight-sided, dim */
    function farWall() {
      const { W, H, tall } = m, a = col(TP.music[1]), b = col(LD[0]), R = rng(9);
      const RING = ['..aa.aa..', '.abb.bba.', 'ab.....ba', 'ab.ddd.ba', '...ddd...', 'ab.ddd.ba', 'ab.....ba', '.abb.bba.', '..bb.bb..'];
      for (let j = -1; j < 14; j++) for (let i = -1; i < 14; i++) {
        const x = i * 37 + (j & 1) * 18 + (R() - 0.5) * 12, y = j * 31 + (R() - 0.5) * 9 + 4, d = tall ? m.lim[clamp(Math.round(x), 0, W - 1)] - y : m.lim[clamp(Math.round(y), 0, H - 1)] - x;
        if (d < 8 || y > H + 6 || x > W + 6) continue;
        const sq = clamp(d / 110, 0.34, 1), rx = tall ? 4 : 4 * sq, ry = tall ? 4 * sq : 4;                       // rounder the farther the wall is behind us
        for (let v = Math.round(-ry); v <= ry; v++) for (let u = Math.round(-rx); u <= rx; u++) { const c = RING[clamp(Math.round(v / ry * 4) + 4, 0, 8)][clamp(Math.round(u / rx * 4) + 4, 0, 8)]; if (c !== '.') still.p(Math.round(x) + u, Math.round(y) + v, c === 'a' ? a : b); }
      }
      /* loose DNA in between, out of focus */
      const D1 = ramp(LD[0], LD[1], TP.music[0]), D2 = ramp(LD[1], TP.music[0], TP.music[1]), R2 = rng(31);
      for (let i = 0; i < Math.round(W * H / 2600); i++) {
        let x = R2() * W, y = R2() * H, a0 = R2() * TAU; const pts = []; for (let q = 0; q < 7; q++) { pts.push([x, y]); a0 += (R2() - 0.5) * 2.2; x += Math.cos(a0) * 11; y += Math.sin(a0) * 9; }
        const c = A.curve(pts); A.tube(still, c, { w: 1, ramp: i % 3 ? D1 : D2 }); for (let s = 4; s < c.len; s += 9) { const p = A.at(c, s); still.spr(A.memo('fb' + i % 3, () => A.blob({ parts: [[0, 0, 2.3]], ramp: i % 3 ? D1 : D2, lump: 0, outline: null, dith: 0 })), Math.round(p[0]), Math.round(p[1])); }
      }
      for (let i = 0; i < still.buf.length; i++) if (m.isOut[i]) still.buf[i] = 0;
    }
    /** one spool: eight histones, and the thread round them 1.65 times. Its axis up, the thread in front goes down to the right: it is wound to the left */
    const spool = (r, turn, dim) => A.memo(['sp', r, Math.round(turn * 8), dim || 0].join(), () => {
      const n = Math.ceil(r * 1.5) + 2, h = r * 0.62, e = r * 0.36, c = Math.cos(turn), s = Math.sin(turn), B = dim ? ramp(LD[1], TP.music[0], TP.music[1], TP.music[1]) : ramp(PL[2], PL[3], PL[3], PL[4], PL[5]), V = dim ? ramp(TP.music[0], TP.music[1], TP.music[2]) : ramp(TP.music[1], TP.music[2], TP.music[3], TP.music[3], P.white), DK = col(dim ? LD[0] : TP.music[0]);
      const put = (x, y) => {
        const v = (x - n) * c + (y - n) * s, u = -(x - n) * s + (y - n) * c, q = v / r, w = Math.sqrt(Math.max(0, 1 - q * q));
        if (Math.abs(q) <= 1 && (u + h) * (u + h) < e * e * w * w + 0.01) return [1, v, u, w];                    // the top
        const qb = v / (r + 1.4), wb = Math.sqrt(Math.max(0, 1 - qb * qb)), tt = (u - e * wb + h) / (2 * h);
        for (const t0 of [0.24, 0.76]) if (Math.abs(qb) <= 1 && Math.abs(tt - t0 - 0.13 * qb) < 0.17) return [2, v, u, wb, (tt - t0 - 0.13 * qb) / 0.17];
        if (Math.abs(q) <= 1 && tt >= -0.02 && tt <= 1.0) return [3, v, u, w];
        return null;
      };
      return A.form(n * 2 + 1, n * 2 + 1, (x, y) => { const q = put(x, y); return q ? (q[0] === 2 ? 1.4 : 0) + q[3] * r * 0.8 : -1; }, {
        ramp: B, dith: 0, outline: dim ? DK : INK, pick(x, y, lv) {
          const q = put(x, y), l = (q[1] / r) * c * -0.6 - 0.1 * q[2] / r;                                             // lit from the left
          if (q[0] === 1) return B[clamp(3 + (((Math.round(q[1] * 0.7) + (q[2] > -h ? 1 : 0)) & 1) ? 0 : 1), 0, B.length - 1)];
          if (q[0] === 2) return V[clamp(Math.floor(1.9 + l * 2.8 + (q[4] < 0 ? 0.9 : -0.3)), 0, V.length - 1)];
          return B[clamp(Math.floor(1.2 + l * 2), 0, B.length - 1)];
        }
      });
    });
    const THREAD = ramp(TP.music[0], TP.music[1], TP.music[2], TP.music[3], TP.music[3]);
    /** the chain of spools by the machine's upstream end (it can be clicked), and what is packed against the wall */
    function chromatin() {
      const { W, H, low, tall, E, Z } = m, r = low ? 4 : 6, d0 = m.C;
      const p0 = tall ? [d0.x[d0.n - 1], d0.y[d0.n - 1]] : [d0.x[0], d0.y[0]];
      const F = tall ? [[0, 0], [-18, -8], [-36, 1], [-54, -9], [-46, -27], [-27, -31], [-8, -26], [11, -31], [29, -20], [22, -2], [38, 9]]
        : low ? [[0, 0], [-10, 3], [-20, 6], [-31, 5], [-38, -3], [-27, -7], [-16, -6]] : [[0, 1], [-17, 6], [-30, -4], [-21, -19], [-3, -21], [10, -35], [-8, -39], [-26, -36], [-31, -53], [-13, -57], [5, -53], [22, -56], [36, -67]];
      m.chain = F.map((q, i) => ({ x: clamp(p0[0] + q[0], -14, W + 14), y: p0[1] + q[1], r, turn: Math.round(((hash(i, 3, 2) - 0.5) * 1.5) * 4) / 4, i }));
      const on = m.chain.filter(q => q.x > r && q.x < W - r); m.bx = on.reduce((a, q) => a + q.x, 0) / on.length; m.by = on.reduce((a, q) => a + q.y, 0) / on.length;
      m.bw = Math.max(...on.map(q => q.x)) - Math.min(...on.map(q => q.x)) + r * 2; m.bh = Math.max(...on.map(q => q.y)) - Math.min(...on.map(q => q.y)) + r * 2;
      /* packed: small, dim, close together against the inner skin, never in front of a pore */
      const C = m.W0, R = rng(14), items = [], step = low ? 8 : 10;
      m.pores = [m.pi]; for (let q = 1; q < 5; q++) { m.pores.push(m.pi - q * (low ? 44 : tall ? 62 : 58)); m.pores.push(m.pi + q * (low ? 44 : tall ? 62 : 58)); } m.pores = m.pores.filter(i => i > 6 && i < C.n - 6).sort((a, b) => a - b);
      for (let s = 0; s < C.n; s += step) for (let j = 0; j < (low ? 3 : 4); j++) {
        const i = clamp(Math.round(s + (R() - 0.5) * 6), 0, C.n - 1), gap = Math.min(...m.pores.map(p => Math.abs(p - i))), d = (low ? 9 : 14) + j * (low ? 6 : 8) + (R() - 0.5) * 5;
        if (gap < (low ? 11 : 17) + j * 1.5 || R() < j * 0.17) continue;
        items.push([C.x[i] - C.nx[i] * d, C.y[i] - C.ny[i] * d, R() * 3.1, j]);
      }
      const e0 = tall ? 0 : d0.n - 1, ax = d0.x[e0], ay = d0.y[e0];
      items.push(...(low ? [[0, 0], [6, -4], [12, 1], [17, -5]] : tall ? [[0, -2], [9, -8], [-3, -14], [8, -20], [-2, -26]] : [[2, -1], [10, -6], [6, -14], [15, -16], [19, -8], [24, -17], [16, -25]]).map((q, i) => [ax + q[0], ay + q[1], i * 0.9, 0]));
      items.sort((a, b) => b[3] - a[3]);
      const D = ramp(TP.music[0], TP.music[1], TP.music[1]);
      for (let i = 0; i < items.length - 1; i++) { const a = items[i], b = items[i + 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 22) A.tube(still, [[a[0], a[1]], [(a[0] + b[0]) / 2 + 3, (a[1] + b[1]) / 2 - 3], [b[0], b[1]]], { w: 2, ramp: D, ink: LD[0] }); }
      for (const q of items) still.spr(spool(low ? 3 : 4.5, q[2], 1), Math.round(q[0]), Math.round(q[1]));
    }
    /** the envelope, cut through: two skins, the space between them, joined round every pore */
    function wall() {
      const { W, H, low } = m, C = m.W0, d = low ? 4 : HW, hb = low ? 8 : 13, V = HUE.violet, pt = (i, q) => [C.x[i] + C.nx[i] * q, C.y[i] + C.ny[i] * q];
      const ends = [-1].concat(m.pores, [C.n]); m.gate = [];
      for (let j = 0; j < ends.length - 1; j++) {
        const a = j ? ends[j] + hb : 0, b = j < ends.length - 2 ? ends[j + 1] - hb : C.n - 1; if (b - a < 8) continue;
        for (let i = a; i <= b; i++) for (let q = -d + 1; q <= d - 1; q += 0.5) { const p = pt(i, q); still.p(Math.round(p[0]), Math.round(p[1]), V[Math.abs(q) < 1.5 ? 1 : 0]); }
        const L = [], n = Math.max(2, Math.round((b - a) / 9)); for (let q = 0; q <= n; q++) L.push(pt(Math.round(lerp(a, b, q / n)), d)); L.push(pt(b, 0).map((v, z) => v + (z ? -C.nx[b] * -1 : C.ny[b] * -1) * d * 0.9)); for (let q = n; q >= 0; q--) L.push(pt(Math.round(lerp(a, b, q / n)), -d)); L.push(pt(a, 0).map((v, z) => v - (z ? C.nx[a] : -C.ny[a]) * d * 0.9));
        A.sheet(still, L, { closed: true, w: low ? 3 : 5, ramp: V.slice(1), tail: ramp(TP.music[0], TP.music[1], TP.music[1]) });
      }
      /* the lamina: a net that lines the inner skin, and ribosomes on the outer one: it is the rough ER's own skin */
      for (let i = 0; i < C.n; i++) { if (Math.min(...m.pores.map(p => Math.abs(p - i))) < hb + 2) continue; const p = pt(i, -d - (low ? 3 : 4.5) - ((i >> 1) & 1)); if (i % 4 < 3) still.p(Math.round(p[0]), Math.round(p[1]), col(TP.research[2])); if (!low && i % 9 === 4) { const o = pt(i, d + 4); still.spr(A.ribosome(4), Math.round(o[0]), Math.round(o[1])); } }
      for (const i of m.pores) gate(still, i);
    }
    /** a pore's ring cut through: three parts on each side, fingers outside, a basket inside */
    function gate(g, i) {
      const C = m.W0, low = m.low, z = low ? 0.55 : 1, x = C.x[i], y = C.y[i], ox = C.nx[i], oy = C.ny[i], tx = -oy, ty = ox, at = (a, b) => [x + ox * a * z + tx * b * z, y + oy * a * z + ty * b * z], B = PART.nucleus, G = ramp(TP.research[1], TP.research[2], TP.research[3], SL[9]);
      for (const s of [-1, 1]) {
        for (const [b0, b1, c] of [[15, 5, TP.research[2]], [9.5, 1.5, TP.research[1]]]) for (let v = 0; v <= 1; v += 0.03) { const p = at(lerp(-9, -24, v), s * lerp(b0, b1, v * v * (2 - v))); g.p(Math.round(p[0]), Math.round(p[1]), c); }
        for (const [a, b, r] of low ? [[-5, 13, 4.6], [5, 13, 4.6], [0, 12, 5]] : [[-7, 13, 4.2], [7, 13, 4.2], [0, 11.6, 4.6]]) { const p = at(a, b * s); g.spr(A.memo(['np', r].join(), () => A.blob({ parts: [[0, 0, r * z]], ramp: G, lump: 0, dith: 0 })), Math.round(p[0]), Math.round(p[1])); }
      }
      for (let v = -5; v <= 5; v += 0.5) { const p = at(-24, v); g.p(Math.round(p[0]), Math.round(p[1]), col(TP.research[3])); }
      m.gate.push({ i, x, y, ox, oy, tx, ty, z });
    }
    function nucleolusArt(r) {
      return A.blob({ parts: [[-r * 0.3, -r * 0.12, r * 0.68], [r * 0.34, r * 0.06, r * 0.62], [-r * 0.02, r * 0.36, r * 0.52], [r * 0.12, -r * 0.42, r * 0.46]], ramp: ramp(TP.shared[0], TP.shared[1], TP.shared[1], TP.shared[2], TP.shared[2]), seed: 4, lump: 0.9, dith: 0.6, outline: LD[0], pick: (x, y, lv) => {
        for (const [a, b, q] of [[0.62, 0.62, 0.2], [1.3, 0.78, 0.17], [0.95, 1.3, 0.18]]) { const d = Math.hypot(x - a * r, y - b * r) / r; if (d < q * 0.62) return FL[lv > 2 ? 4 : 3]; if (d < q) return TP.shared[0]; }      // where the genes for ribosomes are read
        const n = noise(x / 1.7, y / 1.7, 99, 71); return n > 0.72 ? TP.shared[3] : n > 0.62 ? TP.shared[2] : n < 0.24 ? TP.shared[0] : undefined;
      } });
    }

    /* ---------------------------------------------------------- the machine */
    /** RNA polymerase, cut open so that we see in: behind = the body with its hollow, front = what closes over the DNA */
    const body = k => A.memo(['pol', k].join(), () => {
      /* its twelve chains in three groups, each its own blue: [x, y, r, toward us, group] */
      const SUB = [HUE.blue.slice(0, 5), ramp(LN[3], P.ladder.day[0], P.ladder.day[1], P.ladder.day[2], P.ladder.day[3]), ramp(LN[2], TP.research[0], TP.research[1], TP.rink[2], TP.rink[3])];
      const make = (parts, sd) => {
        const at = (x, y, who) => { let q = 0, sum = 0, top = -1, id = 0; for (const [a, b, r, z, s] of parts) { const dx = x - a * k, dy = y - b * k, d = r * r * k * k - dx * dx - dy * dy; if (d < 0) continue; const h = Math.sqrt(d) + (z || 0) * k + 1, ex = Math.exp(h / 1.5); q += ex * h; sum += ex; if (h > top) { top = h; id = s || 0; } } return who ? id : top < 0 ? -1 : q / sum + 2 + (noise(x / 2.7 + 60, y / 2.7 + 60, 999, sd) - 0.5) * (k < 1 ? 0.6 : 1.7); };
        return at;
      };
      const w = Math.round(156 * k), h = Math.round(110 * k), cx = w >> 1, cy = h >> 1;
      const lit = (F, cut) => A.form(w, h, (X, Y) => (cut && cut(X - cx, Y - cy) < 1 ? -1 : F(X - cx, Y - cy)), { ramp: SUB[0], dith: k < 1 ? 0.15 : 0.35, ax: cx, ay: cy, lo: 0.3, k: 0.62, pick: (X, Y, lv) => SUB[F(X - cx, Y - cy, true)][lv] });
      const hole = (x, y) => Math.pow(Math.abs(x + 2 * k) / (49 * k), 3) + Math.pow(Math.abs(y) / (30.5 * k), 3) + (noise(x / 9 + 30, y / 9 + 30, 99, 4) - 0.5) * 0.24;
      const F = make([[-46, -31, 12, 0, 1], [-33, -37, 13, 2, 1], [-20, -33, 11, 0, 1], [-14, -41, 11, 1, 1], [0, -36, 13, 3, 1], [14, -42, 11, 0, 1], [20, -33, 12, 2, 1], [34, -36, 12, 0, 2], [44, -28, 13, 2, 2], [56, -22, 13, 0, 2], [62, -6, 11, 0, 2], [66, 8, 10, 0, 0], [58, 18, 13, 1, 0], [46, 29, 13, 0, 0], [33, 34, 13, 2, 0], [19, 39, 12, 0, 0], [8, 33, 12, 2, 0], [-6, 40, 12, 1, 0], [-20, 35, 13, 2, 0], [-33, 38, 11, 0, 0], [-44, 30, 13, 1, 0], [-58, 22, 13, 0, 0], [-63, 4, 13, 0, 0], [-57, -14, 13, 1, 1], [-4, -47, 8, -2, 1], [44, 38, 8, -2, 0], [-12, 47, 8, -2, 0]], 5);
      const back = lit(F, hole), inn = new V6.Surface(w, h); inn.ax = cx; inn.ay = cy;
      for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
        const x = X - cx, y = Y - cy, d = hole(x, y); if (d >= 1.12) continue;
        const sh = d - (x + y * 1.6) / (110 * k) * 0.8, v = sh + (bay(X, Y) - 0.5) * 0.24, f = noise(x / (7 * k) + 40, y / (6 * k) + 40, 99, 8);          // the rim's shadow falls in from the upper left; folds at the back
        inn.p(X, Y, v > 0.92 ? LN[1] : v > 0.42 ? LN[f > 0.6 ? 4 : 2] : v > -0.1 ? LN[f > 0.58 ? 6 : 4] : f > 0.55 ? TP.rink[0] : LN[6]);
      }
      const fr = lit(make([[-64, -13, 9, 0, 1], [-55, -9, 10, 1, 1], [-66, 1, 10, 1, 0], [-57, 6, 11, 2, 0], [-67, 15, 9, 0, 0], [-56, 19, 11, 1, 0], [-65, 28, 10, 0, 0], [-54, 32, 12, 2, 0], [-60, 40, 8, 0, 0]], 9)), jaw = [];
      for (const s of [-1, 1]) jaw.push(lit(make(s < 0 ? [[50, -26, 9, 1, 2], [60, -23, 10, 0, 2], [55, -14, 9, 2, 2], [62, -11, 6, 1, 2]] : [[50, 26, 9, 0, 0], [61, 25, 10, 1, 0], [56, 15, 9, 2, 0], [64, 12, 6, 1, 0]], 12)));
      const ex = Math.round(-57 * k) + fr.ax, ey = Math.round(31 * k) + fr.ay; fr.ell(ex, ey, Math.round(5 * k), Math.round(5 * k), INK); fr.ell(ex, ey, Math.round(5 * k) - 1, Math.max(1, Math.round(5 * k) - 1), LN[1]);
      const all = new V6.Surface(back.W, back.H); all.ax = back.ax; all.ay = back.ay; all.spr(inn, all.ax, all.ay); all.spr(back, all.ax, all.ay); all.spr(fr, all.ax, all.ay); for (const j of jaw) all.spr(j, all.ax, all.ay);
      return { back, inn, fr, jaw, all, rim: A.rim(all) };
    });

    /* ------------------------------------------------------- where it stands */
    /* q: how many letters it has written (a fraction: the next one on its way). Letter j stands at k = j - pos,
       counted from where they are joined: 0 is that place, below it the RNA still lies on the DNA, from -hid on it is out */
    const st = { q: 0, kL: -9, kR: 2, off: 0, jaw: 0, first: -1e9, cap: 0, loop: 0, cut: 0, tail: 0, run: 0, gone: false, bob: 0 };
    const REST = 46, SLOW = 0.95, UNW = 0.9;
    const restQ = t => REST + (V6.motion ? t / SLOW : 0.3);
    let r0 = 0;
    function now(t) {
      const i = R.i, u = R.u; Object.assign(st, { kL: -9, kR: 2, off: 0, jaw: 0, first: 0, cap: 0, loop: 0, cut: 0, tail: 0, run: 0, gone: false, bob: 0, stub: 0, clip: 0, eat: 0, free: 0 });
      if (i < 0) { st.q = restQ(t - r0); st.first = -1e9; return st; }
      if (i === 0) {
        const c = S01(part(u, 0.06, 0.26)), o = part(u, 0.5, 0.92), b = Math.floor(o * 11.99) / 11;
        st.first = -1e9; st.q = lerp(st.r, 0.01, ease.inOutCubic(part(u, 0.04, 0.38))); st.off = u * 260; st.gone = u > 0.4;
        st.kL = u < 0.4 ? -9 * (1 - c) : -9 * clamp(b * 1.22 - 0.22, 0, 1); st.kR = u < 0.4 ? 2 * (1 - c) : 2 * clamp(b * 4, 0, 1);
        st.jaw = u < 0.44 ? 4 * S01(part(u, 0.2, 0.32)) : 4 * (1 - ease.outBack(part(u, 0.42, 0.5))); st.bob = u > 0.42 && u < 0.5 ? 1 : 0;
        return st;
      }
      if (i === 1) { st.q = Math.min(31.99, 32 * (0.3 * u + 0.7 * u * u)); return st; }
      if (i === 2) { st.q = 32.3; st.cap = u; return st; }
      st.cap = 1;
      if (i === 3) { st.q = lerp(32.3, 64.3, ease.inOutSine(part(u, 0, 0.42))); st.loop = u; return st; }
      st.loop = 1;
      if (i === 4) { st.q = 64.3 + 4 * part(u, 0.2, 0.5); st.cut = u; st.tail = Math.floor(m.tail * part(u, 0.24, 0.86)); st.free = S01(part(u, 0.87, 1)); st.stub = part(u, 0.5, 0.64); const c = S01(part(u, 0.7, 0.88)); st.kL = -9 * (1 - c); st.kR = 2 * (1 - c); return st; }
      const o = part(u, 0.2, 0.45); st.cut = 1; st.stub = 1; st.tail = m.tail; st.free = 1; st.run = u; st.kL = -9 * o; st.kR = 2 * clamp(o * 3, 0, 1); st.q = 68.3; return st;
    }

    /* ------------------------------------------------------------- the DNA */
    /** every half pixel along its way: which letter is there, how far open, where the two strands are */
    function wind(pos) {
      const { C, T, Z, iE } = m, n = C.n, i0 = clamp(iE + Math.round(Z.x0 * 2), 0, n - 1), kL = st.kL, kR = st.kR, any = kR - kL > 0.3;
      const open = k => (any ? S01((k - kL + 1.3) / 1.5) * S01((kR + 1.3 - k) / 1.5) : 0);
      const set = (i, k) => {
        const o = open(k), w = T.w[i], a = 0.44 + (k > kR ? k - kR : k < kL ? k - kL : 0) * TAU / 10; T.k[i] = k; T.o[i] = o;
        T.a[i] = lerp(Math.cos(a) * w / 2, Z.bc, o); T.b[i] = lerp(Math.cos(a + GROOVE) * w / 2, Z.bt, o); T.za[i] = o > 0.5 ? 1 : Math.sin(a); T.zb[i] = o > 0.5 ? 1 : Math.sin(a + GROOVE);
        return 0.5 / lerp(w * 0.17, Z.p, o);
      };
      let k = 0; for (let i = i0; i < n; i++) k += set(i, k);
      k = 0; for (let i = i0; i >= 0; i--) k -= set(i, k);
    }
    const SA = ramp(TP.music[0], TP.music[1], TP.music[2], TP.music[3], P.white), SB = ramp(LD[1], TP.music[0], TP.music[1], TP.music[2], TP.music[3]);
    const local = (i, v) => [m.C.x[i] + m.C.nx[i] * v, m.C.y[i] + m.C.ny[i] * v];
    function strands(g, front) {
      const { C, T, Z } = m, n = C.n, f2 = Z.th > 2;
      for (const [Y, D, R] of [[T.b, T.zb, SB], [T.a, T.za, SA]]) {
        const pass = ink => { for (let i = 0; i < n; i++) {
          const z = D[i]; if ((z > 0) !== front) continue; const w = T.w[i], th = w > 15 ? 3 : w > 7.5 ? 2 : 1, q = ink ? th + 2 : th, x = Math.round(C.x[i] + C.nx[i] * Y[i] - (q - 1) / 2), y = Math.round(C.y[i] + C.ny[i] * Y[i] - (q - 1) / 2);
          if (ink) { g.r(x, y, q, q, INK); continue; }
          const c = Math.max(0, (z > 0.55 ? 4 : z > 0 ? 3 : z > -0.6 ? 1 : 0) - (w < 9 ? 2 : w < 14 ? 1 : 0)); if (th < 3 || !front) g.r(x, y, th, th, R[c]); else { g.r(x, y + 1, 3, 2, R[c - 1]); g.r(x, y, 3, 1, R[c]); }
        } };
        if (front && f2) pass(true); pass(false);
      }
    }
    /** the letters on the DNA: rungs where it is wound, tiles that hang free where it is open */
    function letters(g, pos) {
      const { C, T, Z } = m, n = C.n; let last = Math.floor(T.k[0] + pos);
      for (let i = 1; i < n; i++) {
        const L = Math.floor(T.k[i] + pos + 1e-6); if (L === last) continue; last = L;
        const o = T.o[i], w = T.w[i], ch = dna(L), c1 = LETTER[ch], c2 = LETTER[A.pair(ch)], ya = T.a[i], yb = T.b[i];
        if (o > 0.86) { const p = local(i, Z.yc), q = local(i, Z.yt); m.at[L] = i; A.letter(g, ch, p[0], p[1], { size: Z.sz }); A.letter(g, A.pair(ch), q[0], q[1], { size: Z.sz, up: true }); continue; }
        if (o > 0.3 && Z.k === 1) { const p = local(i, ya - 5), q = local(i, yb + 5); A.letter(g, ch, p[0], p[1]); A.letter(g, A.pair(ch), q[0], q[1], { up: true }); continue; }        // on its way round
        if (w < 8 && (L & 1)) continue;
        const far = T.za[i] + T.zb[i] < 0, half = (ya - yb) / 2, reach = Math.min(Math.abs(half), lerp(99, 9 * Z.k + 2, S01(o * 3))), e = half > 0 ? 1 : -1, wd = w > 15 ? (o > 0.2 ? 3 : 2) : 1;
        const bar = (y0, dir, c) => { for (let q = 0; q <= reach; q += 0.5) { const p = local(i, y0 + dir * q); g.r(Math.round(p[0]) - (wd >> 1), Math.round(p[1]), wd, 1, w < 9 ? (far ? SB[0] : SB[2]) : c[far ? 0 : o > 0.3 ? 1 : 1]); } };
        bar(ya, -e, c1); bar(yb, e, c2);
      }
    }

    /* ------------------------------------------------------------- the RNA */
    const RB = ramp(TP.shared[1], TP.shared[2], TP.shared[3], P.white), RI = ramp(TP.shared[0], TP.shared[1], TP.shared[2], TP.shared[3]), LET = []; for (let i = 0; i < 160; i++) LET.push({ x: 0, y: 0, nx: 0, ny: 0, ch: 'A', in: false, on: true, s: 0 });
    let nLet = 0;
    const laneAt = (C, s, t, q) => { const i = clamp(Math.round(s / C.step), 0, C.n - 1), a = S01(s / 26) * (C === m.LN ? 1 - S01((s - m.gateS + 60) / 30) : 1), d = V6.motion || t ? a * (1.7 * Math.sin(s * 0.075 - t * 1.1) + 1.1 * Math.sin(s * 0.16 + t * 0.7)) * (m.low ? 0.5 : 1) : 0; q.x = C.x[i] + C.nx[i] * d; q.y = C.y[i] + C.ny[i] * d; q.nx = C.nx[i]; q.ny = C.ny[i]; q.s = s; return q; };
    const put = (ch, kind) => { const q = LET[nLet++]; q.ch = ch; q.in = kind; q.on = true; return q; };
    /** a string of RNA: its back, and a block for every letter on one side of it */
    function string(g, from, to) {
      const w = m.low ? 1 : 2, seg = (a, b, f) => { const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 1.5)); for (let i = 0; i <= n; i++) f(Math.round(lerp(a.x, b.x, i / n)), Math.round(lerp(a.y, b.y, i / n)), a); }, joined = (a, b) => a.on && b.on && Math.hypot(b.x - a.x, b.y - a.y) < m.Z.pt * 3;
      const bl = m.low ? 2 : 3, off = m.low ? 1.5 : 3;
      for (let i = from; i < to; i++) { const a = LET[i], b = LET[i + 1]; if (!a.on) continue; if (i + 1 < to && joined(a, b)) seg(a, b, (x, y) => g.r(x - 1, y - 1, w + 2, w + 2, INK)); g.r(Math.round(a.x + a.nx * off) - (bl >> 1) - 1, Math.round(a.y + a.ny * off) - (bl >> 1) - 1, bl + 2, bl + 2, INK); }
      for (let i = from; i < to; i++) { const a = LET[i]; if (!a.on) continue; const c = LETTER[a.ch], x = Math.round(a.x + a.nx * off) - (bl >> 1), y = Math.round(a.y + a.ny * off) - (bl >> 1); g.r(x, y, bl, bl, c[a.in ? 0 : 1]); g.r(x, y, bl, 1, c[a.in ? 1 : 2]); }
      for (let i = from; i < to - 1; i++) { const a = LET[i], b = LET[i + 1]; if (joined(a, b)) seg(a, b, (x, y) => { g.r(x, y, w, w, (a.in ? RI : RB)[1]); g.p(x, y, (a.in ? RI : RB)[2]); }); }
    }
    const capArt = low => A.memo('cap' + low, () => V6.sprite(low ? ['.a.', 'abb', '.b.'] : ['.aab.', 'aabbc', 'abbbc', 'bbbcc', '.ccc.'], { a: P.white, b: TP.music[3], c: TP.music[2] }, { outline: INK, ax: low ? 1 : 2, ay: low ? 1 : 2 }));
    /** how the loop lies when its two ends are c apart and it is L long: half its angle */
    const LOOP = new Map(), LIFT = {};
    function bow(c, L) { const key = Math.round(c / L * 200); if (LOOP.has(key)) return LOOP.get(key); let a = 0.001, b = Math.PI - 0.001; for (let i = 0; i < 24; i++) { const q = (a + b) / 2; if (Math.sin(q) / q > c / L) a = q; else b = q; } LOOP.set(key, a); return a; }

    /** puts every letter that is out of the machine in its place, and draws them with what works on them */
    function message(g, t) {
      const { Z } = m, n = Math.floor(st.q), f = st.q - n, pos = posOf(st.q); nLet = 0;
      if (R.i <= 0) {                                                                       // at rest: written on and on, out of the frame
        if (st.gone) return; const C = m.LR;
        for (let j = n; j > n - 150 && nLet < 150; j--) { const d = (-(j - pos) - Z.hid) * Z.pt + st.off; if (d < 0) continue; if (d > C.len) break; laneAt(C, d, t, put(rna(j), inGene(j) === 1)); }
        string(g, 0, nLet); return;
      }
      const C = m.LN, u = st.loop, v = S01(part(u, 0.52, 0.74)), Li = (I1 - E1) * Z.pt, cutI = u > 0.78 || st.cut > 0, shift = (st.tail + (st.cut > 0.24 ? 1 : 0)) * Z.pt + st.free * m.gap + S01(st.run) * m.slide;
      const dOf = j => (-(j - Math.min(pos, 64)) - Z.hid) * Z.pt + shift;
      /* the parts: tail, last part, loop, first part. The first letter written goes ahead */
      for (let a = 0; a < st.tail; a++) { const d = shift - a * Z.pt - Z.pt * 0.5; if (d >= 0) laneAt(C, shift - Z.pt - (st.tail - 1 - a) * Z.pt, t, put('A', false)); }
      const top = Math.min(n, st.cut > 0.1 ? E2 - 1 : n);
      const c = (1 - v) * Li; let J = null;
      for (let j = top; j >= 0; j--) {
        const d0 = dOf(j); if (d0 < 0) continue;
        if (j >= I1) { laneAt(C, d0, t, put(rna(j), false)); continue; }
        if (j >= E1) { if (cutI) continue; if (v <= 0) { laneAt(C, d0, t, put(rna(j), u > 0 || j < 99)); continue; } const q = put(rna(j), true); J = J || loopAt(C, dOf(I1), c, Li, t); J(q, (I1 - 0.5 - j) / (I1 - E1)); if (v < 0.2) { const w = S01(v * 5), l = laneAt(C, d0, t, LIFT); q.x = lerp(l.x, q.x, w); q.y = lerp(l.y, q.y, w); } continue; }      // it lifts off from where it lay
        laneAt(C, d0 - (Li - c), t, put(rna(j), false));
      }
      m.head = nLet ? LET[nLet - 1] : null;
      if (u > 0.4 && u < 0.86) spliceosome(g, C, dOf(I1), c, u, t);
      string(g, 0, nLet);
      if (cutI && u < 1 && st.cut === 0) lariat(g, C, dOf(I1), Li, u, t);
      if (st.cut > 0 && st.stub < 1) { const s0 = nLet; for (let j = n; j >= E2; j--) { const d = (-(j - pos) - Z.hid) * Z.pt; if (d < 0) continue; const q = laneAt(C, d, t, put(rna(j), false)); q.on = hash(j, 2, 7) > st.stub; } string(g, s0, nLet); }
      /* what rides on it, once it is whole */
      if (st.cut > 0.6) for (let i = 0; i < 6; i++) { const q = LET[Math.round((i + 0.6) / 6 * (st.tail + E1 + E2 - I1))]; if (q && nLet) { const w = part(st.cut, 0.6 + i * 0.05, 0.75 + i * 0.05); if (w > 0) g.spr(A.protein(m.low ? 1.5 : 3, 3 + i, HUE.plum.slice(1)), Math.round(q.x - q.nx * (3 + 14 * (1 - w))), Math.round(q.y - q.ny * (3 + 14 * (1 - w)))); } }
      if (m.head && R.i >= 1) {
        const h = m.head;
        if (st.cap > 0.5) { g.spr(capArt(m.low), Math.round(h.x), Math.round(h.y)); if (st.cap < 0.7) spark(g, h.x, h.y, 4 + Math.round((st.cap - 0.5) * 20)); }
        if (st.cap > 0 && st.cap < 1) { const a = st.cap < 0.45 ? 1 - ease.outCubic(st.cap / 0.45) : ease.inQuad((st.cap - 0.45) / 0.55), s = worker(1); g.spr(s, Math.round(h.x + 6 * m.Z.k + a * 34), Math.round(h.y + 7 * m.Z.k + a * 26)); }
      }
      if (st.cut > 0 && st.cut < 1) {                                                      // cut free, and the tail goes on
        const p = laneAt(C, 1, t, {}), q = LET[0], w = worker(2), z = st.cut;
        if (z < 0.22) { const a = z < 0.12 ? 1 - ease.outCubic(z / 0.12) : 0; g.spr(w, Math.round(p.x - 6 - a * 30), Math.round(p.y + 4 + a * 8)); if (z > 0.09 && z < 0.2) spark(g, p.x, p.y + 2, 3 + Math.round((z - 0.09) * 50)); }
        else { const a = ease.inQuad(part(z, 0.87, 1)); g.spr(w, Math.round(q.x + q.nx * 2 - a * 26), Math.round(q.y + q.ny * 2 + a * 20)); }
      }
    }
    const inGene = j => { const i = ((j % LC) + LC) % LC; return i >= E1 && i < I1 ? 1 : 0; };
    const worker = i => { const r = m.low ? 4 : 7; return A.memo(['wk', i, r].join(), () => A.blob({ r, n: 5, seed: i * 7 + 2, ramp: i === 1 ? TONE.nucleus.near : HUE.green.slice(1), lump: 0.5 })); };
    /** the middle line of the loop: letters v 0..1 along it, from the machine's side to the far one */
    function loopAt(C, d0, c, L, t) {
      const a = laneAt(C, d0 - m.Z.pt * 0.5, t, {}), b = laneAt(C, d0 - m.Z.pt * 0.5 + Math.max(c, 1), t, {}), M = [(a.x + b.x) / 2, (a.y + b.y) / 2], gap = Math.hypot(b.x - a.x, b.y - a.y), h = bow(Math.max(Math.min(c, gap), 0.5), L), r = L / (2 * h), s = m.loopN || -1; let nx = (a.nx + b.nx) / 2 * s, ny = (a.ny + b.ny) / 2 * s, l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      if (gap > 2) { const px = (b.y - a.y) / gap, py = -(b.x - a.x) / gap, e = px * nx + py * ny < 0 ? -1 : 1, w = Math.min(1, (gap - 2) / 8); nx = lerp(nx, px * e, w); ny = lerp(ny, py * e, w); l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; }      // square to the line between its ends, so that both of them stay joined
      const tx = -ny, ty = nx, sg = (b.x - a.x) * tx + (b.y - a.y) * ty < 0 ? -1 : 1, cx = M[0] - nx * r * Math.cos(h), cy = M[1] - ny * r * Math.cos(h);
      m.loopMid = [cx, cy, r]; m.joint = [a.x, a.y];
      return (q, v) => { const w = lerp(-h, h, v) * sg; const px = nx * Math.cos(w) + tx * Math.sin(w), py = ny * Math.cos(w) + ty * Math.sin(w); q.x = cx + px * r; q.y = cy + py * r; q.nx = px; q.ny = py; return q; };
    }
    /** two parts take hold of the ends, pull them together, cut and join */
    function spliceosome(g, C, d0, c, u, t) {
      const a = laneAt(C, d0 - 2, t, {}), b = laneAt(C, d0 - 2 + c, t, {}), inn = 1 - ease.outCubic(part(u, 0.4, 0.52)), out = ease.inQuad(part(u, 0.8, 0.86)), z = m.low ? 0.55 : 1, off = (inn + out) * 30;
      const s1 = A.memo('sp1' + z, () => A.blob({ parts: [[-5 * z, 0, 8 * z], [5 * z, -3 * z, 7 * z], [1 * z, 6 * z, 6.5 * z], [-1 * z, -6 * z, 5 * z]], ramp: HUE.teal.slice(1), seed: 3, lump: 0.6 })), s2 = A.memo('sp2' + z, () => A.blob({ parts: [[0, 0, 7 * z], [5 * z, 4 * z, 5.5 * z], [-2 * z, 6 * z, 4 * z]], ramp: HUE.ice.slice(0, 5), seed: 6, lump: 0.6 }));
      g.spr(s2, Math.round(b.x + 3 * z + off * 0.5), Math.round(b.y + (m.tall ? -3 : m.low ? 0 : 5) * z + off * 0.8)); g.spr(s1, Math.round(a.x - 2 * z - off * 0.6), Math.round(a.y + (m.tall ? -3 : m.low ? -2 : 4) * z + off));
    }
    /** what was cut out: a loop with a short end. It floats off and is taken apart, letter by letter */
    function lariat(g, C, d0, L, u, t) {
      const w = part(u, 0.78, 1), s0 = nLet, f = loopAt(C, d0, 1, L, t), n = I1 - E1, dx = (m.tall ? -0.5 : 0.35) * 22 * m.Z.k * w, dy = -12 * m.Z.k * w * (m.tall ? -0.6 : 1);
      for (let i = 0; i < n; i++) { const q = put(rna(E1 + i), true); f(q, (n - 0.5 - i) / n); q.x += dx; q.y += dy; q.on = hash(i, 5, 5) > part(w, 0.45, 1); }
      string(g, s0, nLet); nLet = s0; if (w < 0.3) spark(g, m.joint[0], m.joint[1], 3 + Math.round(w * 20));
    }

    /** where the letters stand: it holds, then slips on by one */
    const posOf = q => { const n = Math.floor(q), f = q - n; return n + S01((f - 0.58) / 0.42); };
    /** the RNA inside: tiles on the DNA's own letters, and the next one on its way in */
    function hybrid(g, t) {
      const { Z } = m, n = Math.floor(st.q), f = st.q - n, pos = posOf(st.q); if (st.gone || R.i === 0 && R.u > 0.4) { waiting(g, t); return; }
      if (st.kR - st.kL < 1 || (st.cut > 0 && st.stub >= 1)) return;
      const y = Z.yr, inn = R.i >= 5 ? -1 : 0, first = st.first, shift = st.off * 0.16 + (st.cut > 0 ? 10 * ease.inQuad(st.stub) : 0); let prev = null;
      if (inn) { waiting(g, t); return; }
      const X = k => m.iE + (Z.x0 + k * Z.p) * 2;
      for (let j = Math.max(first, n - 9); j <= n; j++) {
        if (st.cut > 0 && j < E2 && st.cut > 0.1) continue;
        let k = j - pos - shift; if (k < -9.4) continue; const ch = rna(j); let dy = 0, dx = 0, up = j === n ? S01(f / 0.42) : 1;
        if (j === n) { dx = (1 - up) * 15 * Z.k; dy = (1 - up) * 9 * Z.k; if (f < 0.04) continue; }
        const i = clamp(Math.round(X(k)), 0, m.C.n - 1), p = local(i, y + dy); if (k < -8.6) continue;
        if (j < n || up > 0.98) { const q = local(i, Z.br + (Z.k < 1 ? 0 : 0)); g.r(Math.round(q[0]) - (Z.p >> 1), Math.round(q[1]) - 1, Z.p + (j < n ? 0 : -3), Z.k < 1 ? 1 : 3, RB[1]); g.r(Math.round(q[0]) - (Z.p >> 1), Math.round(q[1]) - 1, Z.p + (j < n ? 0 : -3), 1, RB[2]); }
        if (j === n && f > 0.4 && f < 0.56) g.ring(A.letterArt(ch, Z.sz), Math.round(p[0]), Math.round(p[1]), WHITE, { corners: true });                // it is joined on
        A.letter(g, ch, p[0] + dx, p[1], { size: Z.sz });
        if (up >= 1 && Z.k === 1) { const b = local(i, (Z.yr - 4.5 + Z.yt + 4.5) / 2), two = ch === 'A' || ch === 'U'; for (const q of two ? [-1, 1] : [-2, 0, 2]) g.vl(Math.round(b[0]) + q, Math.round(b[1]) - 1, 3, WHITE); }
        
        prev = p;
      }
    }
    /** nothing is being written: a letter comes, looks in, and leaves again */
    function waiting(g, t) { const { Z } = m; if (st.kR < 1.5) return; const p = local(clamp(m.iE + Math.round((Z.x0 + 10 * Z.k + 5 * Z.k * Math.sin(t * 0.9)) * 2), 0, m.C.n - 1), 2 * Z.k + 3 * Z.k * Math.sin(t * 1.3)); A.letter(g, 'C', p[0], p[1], { size: Z.sz }); }

    function machine(g, t) {
      const { E, Z, pol } = m, pos = posOf(st.q), f = st.q - Math.floor(st.q), bx = R.i === 0 ? 0 : f > 0.6 && f < 0.85 ? 1 : 0, x = E[0] + (V6.motion ? bx : 0), y = E[1] + st.bob; m.at = {};
      if (S.polymerase.on) A.drawRim(g, pol.rim, x, y, CREAM);
      g.spr(pol.inn, x, y); g.spr(pol.back, x, y);
      wind(pos); strands(g, false); letters(g, pos); hybrid(g, t); strands(g, true);
      g.spr(pol.fr, x, y); const j = Math.round(st.jaw * Z.k); g.spr(pol.jaw[0], x + j, y - j); g.spr(pol.jaw[1], x + j, y + j);
    }

    /* -------------------------------------------------------- the rest of it */
    /** another gene, far off: six machines on it one behind the other, the longer they have read the longer their copy */
    function farGene(g, t) {
      if (!m.far) return; const [x0, y0, x1] = m.far, L = x1 - x0, Yy = x => y0 + 3 * Math.sin((x - x0) * 0.045 + 1) - (x - x0) * 0.02; 
      for (let x = x0 - 22; x < x1 + 22; x += 0.5) g.p(Math.round(x), Math.round(Yy(x)), Math.floor(x / 2) & 1 ? TP.music[1] : TP.music[2]);
      for (let i = 0; i < 6; i++) {
        const u = ((i + t * 0.035) / 6) % 1, x = x0 + u * L, y = Yy(x), len = u * 30, side = i & 1 ? -1 : 1; let px = x - 2, py = y + side * 2;
        for (let s = 0; s < len; s += 0.7) { px = x - 2 - s * 0.55 + Math.sin(s * 0.42 + t * 1.2 + i * 2) * 1.6 * Math.min(1, s / 6); py = y + side * (2 + s * 0.42 + Math.cos(s * 0.3 + t + i) * 0.8); g.p(Math.round(px), Math.round(py), Math.floor(s / 2) & 1 ? TP.shared[1] : TP.shared[2]); }
        if (len > 8) g.p(Math.round(px) - 1, Math.round(py), TP.shared[3]);
        g.spr(A.memo('fpol', () => A.blob({ parts: [[-1.5, 0, 3], [2, -0.6, 2.8]], ramp: ramp(TP.rink[0], TP.rink[1], TP.rink[1], TP.rink[2]), lump: 0.2, outline: LD[0], dith: 0 })), Math.round(x), Math.round(y));
      }
    }
    /** the invitation (A.beckon's, for a chain): a light runs along it, spool after spool, every 4.6 s. Still: every third one is lit */
    const call = (i, n, t) => { if (!V6.motion) return i % 3 === 1; const p = ((t + 3) % 4.6) / 1.7 * (n + 3); return p - i > 0 && p - i < 3; };
    /** the chain of spools: it sways. Unwinding, the spools drop away and the thread draws out into the helix it is */
    function beads(g, t) {
      const L = m.chain, u = leaving === 0 ? 0 : leaving < 0 ? 1 : 1 - leaving / UNW, r = L[0].r, D = m.C, e = m.tall ? D.n - 1 : 0, n = L.length, on = S.chromatin.on || way.lit;
      const at = q => [q.x + slow(t, q.i * 1.7, 0.9), q.y + slow(t, q.i * 2.3 + 1, 0.9)], free = i => S01(part(u, i / n * 0.35, i / n * 0.35 + 0.4));
      const pts = [[D.x[e], D.y[e]]], z = S01(part(u, 0.15, 0.9));
      L.forEach((q, i) => { const p = at(q), s = q.i & 1 ? 1 : -1, v = (i + 1) / n, bow = m.tall ? [lerp(D.x[e], m.bx - 34, v), lerp(D.y[e], m.by - 8, v) - 26 * Math.sin(v * 3.1)] : [lerp(D.x[e], m.bx + 22, v) - 34 * m.Z.k * Math.sin(v * 3.1), lerp(D.y[e], m.by - 44 * m.Z.k, v)]; if (i) { const o = at(L[i - 1]); pts.push(mix2([(p[0] + o[0]) / 2 + s * 1.5, (p[1] + o[1]) / 2 + s * (m.low ? 2 : 4)], bow, z)); } pts.push(mix2(p, bow, z)); });
      const C = A.curve(pts);
      if (on) A.tube(g, C, { w: m.low ? 4 : 5, ramp: [CREAM, CREAM, CREAM] });
      if (u < 0.3) A.tube(g, C, { w: m.low ? 1 : 2, ramp: THREAD, ink: INK }); else { const w = lerp(5, m.low ? 9 : 17, S01((u - 0.3) / 0.7)); coil(g, C, { w: s => Math.min(w, 5 + s * 0.3), a: SA, b: SB, letter: dna }); }
      L.forEach((q, i) => { const p = at(q), v = free(i), a = i * 2.4; if (v >= 1) return; const x = Math.round(p[0] + Math.cos(a) * 20 * v), y = Math.round(p[1] + Math.sin(a) * 9 * v + 13 * v * v), s = spool(v > 0.75 ? r * 0.6 : r, q.turn); if (on && u === 0 || u === 0 && call(i, n, t)) g.ring(s, x, y, CREAM); g.spr(s, x, y); });
    }
    /** the soft mesh in a pore: threads that waver, and make way for what passes. gap: how wide something is there now, at depth a */
    function mesh(g, G, t, a0, gap) {
      const n = m.low ? 5 : 9, z = G.z;
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
        const a = lerp(-7, 7, (i + (s > 0 ? 0.5 : 0)) / n), near = gap ? Math.max(0, 1 - Math.abs(a - a0) / 9) * gap : 0, len = Math.max(1, 9.5 - near * 1.1); let da = 0;
        for (let q = 0; q < len; q += 0.6 / z) { da = Math.sin(q * 0.8 + i * 2.1 + t * (1 + 0.13 * i) + s) * 1.8 * Math.min(1, q / 3); const A1 = (a + da) * z, B1 = s * (9 - q) * z; g.p(Math.round(G.x + G.ox * A1 + G.tx * B1), Math.round(G.y + G.oy * A1 + G.ty * B1), i % 3 ? TP.research[1] : TP.research[2]); }
      }
      if (!m.low) for (let i = 0; i < 4; i++) for (let q = 0; q < 9; q += 0.7) { const A1 = 11 + q, B1 = (i - 1.5) * 7.4 + Math.sin(q * 0.6 + t * 1.1 + i * 1.9) * 1.3; g.p(Math.round(G.x + G.ox * A1 + G.tx * B1), Math.round(G.y + G.oy * A1 + G.ty * B1), q > 7 ? TP.research[3] : TP.research[1]); }
    }
    const atGate = (G, a, b) => [G.x + (G.ox * a + G.tx * b) * G.z, G.y + (G.oy * a + G.ty * b) * G.z];

    /* --------------------------------------------------- what a click does */
    const HALF = (k, rows, ay) => A.memo('nh' + k, () => V6.sprite(rows, { a: PL[7], b: PL[6], c: PL[4] }, { outline: INK, ax: 3, ay })), small = () => HALF('s', ['.aabb', 'abbbc'], 1), large = () => HALF('l', ['.aabb.', 'aabbbc', 'abbbbc', '.bbcc.'], 2);
    const FX = {
      /* ribosomes' halves are put together, leave through two pores, and only meet outside */
      nucleolus: { d: 3.4, still: 0.72, draw(g, u) {
        const [nx, ny, r] = m.neo, G = m.gate.slice().sort((a, b) => Math.hypot(a.x - nx, a.y - ny) - Math.hypot(b.x - nx, b.y - ny)), g1 = G[0], g2 = G[1] || G[0];
        for (let i = 0; i < 4; i++) {
          const v = part(u, i * 0.11, 0.62 + i * 0.11), a = i & 1 ? g2 : g1, b = i & 1 ? g1 : g2; if (v <= 0) continue;
          const meet = atGate(m.low ? g1 : g1, (m.low ? 20 : 26) , (i - 1.5) * (m.tall ? 19 : 15)), way = (G2, sd) => { const s0 = [nx + sd * 5 + (i - 1.5) * 5, ny - r * 0.2 + sd * 3], p = atGate(G2, -20, 0), q = atGate(G2, 13, 0); return v < 0.12 ? mix2([nx + sd * 2, ny], s0, v / 0.12) : v < 0.45 ? mix2(s0, p, ease.inOutSine((v - 0.12) / 0.33)) : v < 0.68 ? mix2(p, q, (v - 0.45) / 0.23) : mix2(q, [meet[0], meet[1] + sd * (v < 0.97 ? 3 : 0)], ease.inOutSine((v - 0.68) / 0.32)); };
          if (v < 1) { const p = way(a, 1), q = way(b, -1); g.spr(large(), Math.round(p[0]), Math.round(p[1])); g.spr(small(), Math.round(q[0]), Math.round(q[1])); }
          else { g.spr(A.ribosome(m.low ? 7 : 11), Math.round(meet[0]), Math.round(meet[1])); const w = part(u, 0.62 + i * 0.11, 0.74 + i * 0.11); if (w < 1 && w > 0) spark(g, meet[0], meet[1], 5 + Math.round(w * 4)); }
        }
      } },
      /* a large thing without the pass is turned away; the next one has a carrier with it, and is let in */
      pore: { d: 3.8, still: 0.6, gap(u) { const q = FX.pore.at2(u); return [q[0], Math.abs(q[0]) < 14 ? 6 : 0]; }, at2(u) { return u < 0.36 ? [40, 12] : u < 0.5 ? mix2([40, 12], [13, 0], ease.outCubic(part(u, 0.36, 0.5))) : u < 0.76 ? mix2([13, 0], [-24, 0], ease.inOutSine(part(u, 0.5, 0.76))) : mix2([-24, 0], [-40, -9], ease.outCubic(part(u, 0.76, 1))); }, draw(g, u) {
        const G = m.gate.find(q => q.i === m.pi), z = m.low ? 0.6 : 1, load = A.protein(m.low ? 3 : 5, 4, HUE.rose.slice(1)), plain = A.protein(m.low ? 3.5 : 6, 6, HUE.plum.slice(1)), claw = A.memo('claw' + z, () => A.blob({ parts: [[-4 * z, -3.5 * z, 3.4 * z], [-6 * z, 0, 3.4 * z], [-4 * z, 3.5 * z, 3.4 * z]], ramp: HUE.green.slice(1), lump: 0.2, dith: 0.2 }));
        const v = u < 0.17 ? mix2([38, -13], [13, -1], ease.inQuad(u / 0.17)) : mix2([13, -1], [44, -19], ease.outCubic(part(u, 0.17, 0.42))); if (u < 0.42) { const p = atGate(G, v[0], v[1]); g.spr(plain, Math.round(p[0]), Math.round(p[1])); if (u > 0.16 && u < 0.24) spark(g, p[0] - G.ox * 7, p[1] - G.oy * 7, 3); }
        for (let i = 0; i < 9; i++) { const w = (u * 1.7 + i / 9) % 1, dir = i & 1 ? 1 : -1, p = atGate(G, lerp(-26, 26, dir > 0 ? w : 1 - w), Math.sin(w * 7 + i) * 4); A.mol(g, i % 3 ? 'water' : 'potassium', p[0], p[1], i % 3 ? 0 : 0); }      // small things need no pass
        const q = FX.pore.at2(u), p = atGate(G, q[0], q[1]); if (u > 0.3) { const o = part(u, 0.78, 1), c = o > 0 ? atGate(G, lerp(-24, 30, S01(o)), 4 * Math.sin(o * 3)) : p; g.spr(load, Math.round(p[0]), Math.round(p[1])); g.spr(claw, Math.round(c[0] + 1), Math.round(c[1])); if (o > 0 && o < 0.25) spark(g, p[0], p[1], 7); }
      } }
    };
    function begin(k) {
      if (fx && fx.k === k && V6.motion && fx.t < fx.def.d * 0.3) return;
      const again = !V6.motion && fx && fx.k === k; fx = null; if (again) return;
      fx = { k, def: FX[k], t: 0, u: V6.motion ? 0 : FX[k].still }; api.play('nucleus.' + k);
    }
    function unwind() { if (leaving) { leaving = -1; api.go('dna'); return; } if (!V6.motion) { api.go('dna'); return; } leaving = UNW; }
    /** he floats over to the machine and looks in, and back again */
    let there = false;
    function over() {
      api.play('nucleus.me'); there = !there; const Z = m.Z, p = there ? [m.E[0] + 14 * Z.k, m.E[1] - 47 * Z.k - 6] : m.me;
      him.goTo(p[0], p[1], () => { if (there) { him.look(m.E[0], m.E[1] + 20); him.act('look', 3); } else him.look(null); });
    }

    /* ---------------------------------------------------------- the process */
    const R = A.run([
      { d: 2.6, start() { const q = restQ(V6.t - r0); st.r = ((q % LC) + LC) % LC; if (!V6.motion) st.r = 0; } }, { d: 4 }, { d: 2 }, { d: 4.2 }, { d: 3.8 }, { d: 4.4 }
    ], { spot: S.polymerase, words: W0.polymerase.steps, rest: W0.polymerase, reset() { r0 = V6.t; } });
    function next() {
      const last = R.i === R.steps.length - 1, w = W0.polymerase.steps[R.i];
      if (last && !R.on && w && w.to) { api.go(w.to); return; }
      const was = R.i, on = R.on; R.next(); if (!on || R.i !== was) api.play('nucleus.polymerase', { step: R.i });
      polyO.travel = S.polymerase.travel = R.i === R.steps.length - 1 && !R.on;
    }

    /* ------------------------------------------------------------- the frame */
    function ground(t) {
      const key = Math.floor(t * 3) + ',' + Math.floor(t); if (key === baseKey) return; baseKey = key;
      const { W, H } = m, a = m.wa || (m.wa = new V6.Surface(W, H)), b = m.wb || (m.wb = new V6.Surface(W, H)); inner.draw(a, t); outer.draw(b, t);
      if (!base || base.W !== W || base.H !== H) base = new V6.Surface(W, H); const o = base.buf, s = still.buf, I = m.isOut; for (let i = 0; i < o.length; i++) o[i] = s[i] || (I[i] ? b.buf[i] : a.buf[i]);
    }
    function frame(g, t, dt) {
      if (was !== V6.motion) { was = V6.motion; fx = null; leaving = 0; }
      R.update(dt); him.update(dt, t); polyO.travel = S.polymerase.travel = R.i === R.steps.length - 1 && !R.on;
      if (fx && V6.motion) { fx.t += dt; fx.u = Math.min(1, fx.t / fx.def.d); if (fx.t >= fx.def.d) fx = null; }
      if (leaving > 0 && dt > 0) { leaving -= dt; if (leaving <= 0) { leaving = -1; api.go('dna'); } } else if (leaving < 0 && (leaving -= dt) < -3) leaving = 0;              // he is on his way
      now(t); ground(t);
      if (g.W === m.W && g.H === m.H && !g.ox && !g.oy) g.buf.set(base.buf); else g.blit(base, 0, 0);
      m.crowd.draw(g, t); farGene(g, t); m.crowd2.draw(g, t); m.crowdO.draw(g, t); outside(g, t);
      const nb = m.nb, [nx, ny] = m.neo; ringed(g, nb, nx, ny + Math.round(slow(t, 2, 0.5)), S.nucleolus.on); grains(g, t);
      beads(g, t);
      if (S.pore.on) gateLine(g);
      const pg = fx && fx.k === 'pore' ? FX.pore.gap(fx.u) : null, run = st.run > 0 && m.head ? 1 : 0;
      for (const G of m.gate) mesh(g, G, t, G.i === m.pi && pg ? pg[0] : 0, G.i === m.pi ? (pg ? pg[1] : run && m.head.s > m.gateS - 6 ? 4 : 0) : 0);
      machine(g, t); message(g, t);
      if (st.run > 0) reader(g, t);
      if (fx) fx.def.draw(g, fx.u);
      him.draw(g, { outline: S.me.on ? CREAM : null });
      if (click) { click.t += dt; const u = click.t / 0.45; if (u < 1 && V6.motion) for (let a = 0; a < 30; a++) { const q = a / 30 * TAU, x = Math.round(click.x + Math.cos(q) * (3 + u * 7)), y = Math.round(click.y + Math.sin(q) * (3 + u * 7)); if (bay(x, y) > u) g.p(x, y, CREAM); } else click = null; }
      way.draw(g, t); seat(); H.frame();
    }
    /** the cytosol beyond the wall: free ribosomes, and a bubble or two on their way */
    function outside(g, t) {
      const n = m.tall ? 6 : 7, Wd = m.tall ? m.W : m.H;
      for (let i = 0; i < n; i++) { const a = ((i + 0.35 + 0.3 * hash(i, 1, 4)) / n) * Wd + slow(t, i * 2, 2), l = m.lim[clamp(Math.round(a), 0, m.lim.length - 1)] + (m.low ? 13 : 20) + 9 * hash(i, 2, 4) + slow(t, i, 1.5), x = Math.round(m.tall ? a : l), y = Math.round(m.tall ? l : a); if (st.run > 0 && Math.abs((m.tall ? x : y) - (m.tall ? m.pore[0] + 60 : m.pore[1] - 40)) < 62) continue; g.spr(i % 3 === 1 ? A.vesicle(m.low ? 2 : 3.5, { seed: i }) : A.ribosome(m.low ? 4 : 7), x, y); }
    }
    /** outside, a ribosome takes hold of the message's first end */
    function reader(g, t) { const h = m.head; if (!h) return; const u = part(st.run, 0.62, 0.8); if (u <= 0) return; const s = A.ribosome(m.low ? 9 : 15), a = ease.outCubic(u); g.spr(s, Math.round(h.x + m.out[1] * 0 + m.out[0] * 0 + (1 - a) * 24 * (m.tall ? 1 : 0.4)), Math.round(h.y - (m.tall ? 0 : (1 - a) * 26))); if (u > 0.9 && st.run < 0.86) spark(g, h.x, h.y, 10); }
    /** loose grains at the nucleolus' edge: nothing holds them in */
    function grains(g, t) { const [x, y, r] = m.neo; for (let i = 0; i < (m.low ? 12 : 26); i++) { const a = i * 2.4 + 0.15 * Math.sin(t * 0.3 + i), d = r * (0.98 + 0.16 * hash(i, 1, 1)) + slow(t, i, 0.7), X = Math.round(x + Math.cos(a) * d), Y = Math.round(y + Math.sin(a) * d * 0.94); g.r(X, Y, 2, 2, TP.shared[i % 3 ? 1 : 2]); } }
    function gateLine(g) { const G = m.gate.find(q => q.i === m.pi); for (const s of [-1, 1]) for (let a = -10; a <= 10; a += 0.5) { const b = 13 + Math.sqrt(Math.max(0, 1 - a * a / 100)) * 6; const p = atGate(G, a * 1.15, s * b); g.r(Math.round(p[0]), Math.round(p[1]), 2, 2, CREAM); } }
    function seat() {
      const box = (s, x, y, w, h) => s.seat(Math.round(x), Math.round(clamp(y, m.top + 4, m.H - 6)), Math.round(w), Math.round(h)), Z = m.Z;
      box(S.polymerase, m.E[0], m.E[1], 128 * Z.k, 80 * Z.k); box(S.chromatin, m.bx, m.by, m.bw, m.bh); box(S.nucleolus, m.neo[0], m.neo[1], m.neo[2] * 1.9, m.neo[2] * 1.8); box(S.pore, m.pore[0], m.pore[1], (m.tall ? 34 : 30) * (m.low ? 0.7 : 1), (m.tall ? 30 : 34) * (m.low ? 0.7 : 1));
      const b = him.box(); S.me.seat(b.x, b.y, b.w, b.h, !him.hidden);
    }
    const H = A.shapes(api, [
      { S: S.polymerase, has: (x, y) => A.inside(m.pol.all, m.E[0], m.E[1], x, y) },
      { S: S.pore, has: (x, y) => Math.abs(x - m.pore[0]) < (m.low ? 11 : 17) && Math.abs(y - m.pore[1]) < (m.low ? 11 : 19) },
      { S: S.nucleolus, has: (x, y) => A.inside(m.nb, m.neo[0], m.neo[1], x, y) },
      { S: S.chromatin, has: (x, y) => m.chain.some(q => Math.hypot(x - q.x, y - q.y) < q.r * 1.9 + 3) }
    ]);
    function pointer(e) {
      if (!m || H.pointer(e)) return; if (e.type !== 'down' || e.ui || (e.ev && e.ev.button)) return;
      if (m.isOut[clamp(e.y | 0, 0, m.H - 1) * m.W + clamp(e.x | 0, 0, m.W - 1)]) return;
      click = { x: e.x, y: e.y, t: 0 }; there = false; him.look(e.x, e.y); him.goTo(e.x, e.y, () => him.look(null));
    }
    return {
      layout(l) { layout(l); const L = m.LN; let b = 0, bd = 1e9; for (let i = 0; i < L.n; i++) { const d = Math.hypot(L.x[i] - m.pore[0], L.y[i] - m.pore[1]); if (d < bd) { bd = d; b = i; } } m.gateS = b * L.step; m.slide = m.gateS + (m.low ? 50 : m.tall ? 96 : 84) - (m.tail + E1 + E2 - I1) * m.Z.pt - m.gap; },
      frame, pointer, key: ev => him.key(ev), keyup: ev => him.keyup(ev),
      enter() { fx = null; leaving = 0; was = V6.motion; click = null; there = false; R.reset(true); him.leave(); him.at(m.me[0], m.me[1]); },
      leave() { fx = null; leaving = 0; H.clear(); him.leave(); click = null; R.reset(true); },
      rect(to) { if (!m) return null; if (to === 'cell' || to === 'slide' || to === 'lab') return way.rect(); if (to === 'dna' || to === 'atom') return { x: m.bx - 20, y: m.by - 14, w: 40, h: 28 }; if (to === 'ribosome') { const h = m.head; return h && R.i === 5 ? { x: h.x - 10, y: h.y - 10, w: 20, h: 20 } : { x: m.pore[0] - 12, y: m.pore[1] - 12, w: 24, h: 24 }; } return { x: him.x - 17, y: him.y - 17, w: 34, h: 34 }; },
      _st: () => ({ m, him, fx, S, R, H, st })
    };
  } });

  /* ==================================================================== dna */
  /* The axis lies along the frame (s px from its left end) or, on a tall one, stands in it (s from the
     bottom); q is across it, to the left of the way it runs. That is a turn of the picture, never a mirror
     image, so the helix is right-handed both ways. Letters are numbered from the left end.
     Strand a (blue) is the old strand the helicase rides on, 3' at the left: the new strand on it grows
     toward the fork, in one piece. Strand b (rose) runs the other way: its new strand grows away from
     the fork, in pieces. New strands are green.
     At rest the helix only rocks (sway): THE CARBON ATOM (group) is the way on, so it stays in front and
     in one place. choose() picks it first; the two pairs keep clear of it. */
  const SEQ = 'TTTGTGAACCAACACCTGTGCGGCTCACACCTGGTGGAAGCTCTCTACCTAGTGTGCGGGGAACGAGGCTTCTTCTACACACCCAAGACC';     // insulin again, the B chain; strand b reads it 5' to 3' from the left
  const SL2 = SEQ.length, seq = i => A.pair(SEQ[((Math.round(i) % SL2) + SL2) % SL2]);                  // the letter on strand a
  const G5 = { A: ['.x.', 'x.x', 'xxx', 'x.x', 'x.x'], T: ['xxx', '.x.', '.x.', '.x.', '.x.'], G: ['.xx', 'x..', 'x.x', 'x.x', '.xx'], C: ['.xx', 'x..', 'x..', 'x..', '.xx'] };
  const BIGB = { A: 0.56, G: 0.56, T: 0.44, C: 0.44 };                       // A and G have two rings, T and C one
  const DISC = {}; function disc(r) { if (DISC[r]) return DISC[r]; const o = [], n = Math.ceil(r); for (let y = -n; y <= n; y++) { const h = r * r + r * 0.4 - y * y; if (h >= 0) o.push([y, Math.floor(Math.sqrt(h))]); } return (DISC[r] = o); }
  const stamp = (g, x, y, r, c) => { const D = disc(r); for (let i = 0; i < D.length; i++) g.r(x - D[i][1], y + D[i][0], D[i][1] * 2 + 1, 1, c); };

  N.place('dna', { up: 'nucleus', create(api) {
    const him = N.me({ R: 16, facing: -1 }), way = A.way(api, { next: () => S.carbon }), W0 = api.words.spots;
    let m = null, ground = null, fx = null, was = V6.motion, click = null, spin = 0, rest = 0, sway = 0, rate = 1, climb = 0, between = false, last = null, melt = null;
    const S = {
      up: way.S, in: way.I, me: api.spot('me', { on: up }), at: api.spot('at', { on: () => pull('at') }), gc: api.spot('gc', { on: () => pull('gc') }),
      helicase: api.spot('helicase', { on: next }), carbon: api.spot('carbon', { travel: true, on: () => { api.go('atom'); } })
    };
    const OLD_A = HUE.blue, OLD_B = HUE.rose, NEW = HUE.green, PRIME = ramp(TP.shared[1], TP.shared[2], TP.shared[3], P.white, P.white, P.white);

    /* -------------------------------------------------------------- the plan */
    function layout(l) {
      way.layout(l); him.fit(l);
      const { W, H, top, bot, fh, tall } = l; if (m && m.W === W && m.H === H && m.top === top && m.px === l.px) return;
      const old = m, low = fh < 110 && !tall, w = Math.round(low ? fh * 0.46 : tall ? Math.min(W * 0.4, 92) : Math.min(fh * 0.35, 84));
      m = { W, H, px: l.px, top, bot, tall, low, w, w2: Math.round(w * 0.72), rp: w * 0.17, rp2: w * 0.72 * 0.17, cx: tall ? Math.round(W * 0.5) : 0, cy: tall ? H : Math.round(top + fh * 0.5) };
      m.L = tall ? H : W; m.arm = tall ? W * 0.235 : low ? fh * 0.29 : fh * 0.25; m.k = w / 62; m.cr = low ? 6 : clamp(Math.round(9.5 * m.k), 8, 12); m.th = Math.max(1, Math.round(w * 0.045 * 2) / 2);
      m.sub6 = Array.from({ length: 6 }, () => [0, 0, 0]); m.F = (tall ? [0.17, 0.4, 0.5, 0.7, 1.3] : [0.18, 0.5, 0.6, 0.79, 1.3]).map(v => v * m.L); m.i0 = Math.round(m.F[0] / m.rp);
      m.iAt = m.F.map(s => m.i0 + (s - m.F[0]) / m.rp);
      m.p2 = Math.round(m.iAt[2]); m.starts = [m.p2 - 16, m.p2 - 6, m.p2 + 4];
      /* where in the gene we are: so that both kinds of pair face us in every pose the fork is held in, and neither has a long stretch to itself */
      m.off = 0; let most = -1;
      for (let q = 0; q < SL2; q++) { let ok = 0; for (let k = 1; k < 4; k++) { const i1 = Math.ceil(m.iAt[k] + 0.55 * w / m.rp), i2 = Math.floor(m.iAt[k] + ((tall ? H - top - 4 : low ? W * 0.9 - 24 : m.L - 16) - m.F[k]) / m.rp); let at = 0, gc = 0; for (let i = i1; i <= i2; i++) { const a = 0.44 + (i - m.iAt[k]) * TAU / 10; if (Math.sin(a) + Math.sin(a + GROOVE) <= 0.3 || Math.abs(Math.cos(a) - Math.cos(a + GROOVE)) < 0.9) continue; const c = seq(i + q); if (c === 'A' || c === 'T') at++; else gc++; } ok += (Math.min(at, 1) + Math.min(gc, 1)) * (4 - k) * 10; }
        for (let i = Math.ceil(m.i0 + 0.8 * w / m.rp), run = 0; i < m.i0 + (m.L - m.F[0]) / m.rp; i++) { const c = seq(i + q); run = c === 'A' || c === 'T' ? Math.max(1, run + 1) : Math.min(-1, run - 1); ok -= Math.max(0, Math.abs(run) - 2); } if (ok > most) { most = ok; m.off = q; } }
      /* he stands clear of the title and its line: under them where it is tall (they end 186 to 234 CSS px down), under the DNA in a window
         so low that the line is nearly as wide as the picture */
      const wd = W * l.px;
      m.me = tall ? [wd < 760 ? W - 21 : W * 0.875, Math.max(top + fh * 0.15, (wd < 340 ? 234 : wd < 760 ? 210 : 186) / l.px + 21)] : low ? [W * 0.9, top + 18] : [W * 0.9, H * l.px < 530 ? m.cy + w / 2 + 21 : top + fh * 0.145];
      m.mid = tall ? [W * 0.5, Math.max(top + fh * 0.3, m.me[1])] : [W * 0.9, m.cy];
      ground = A.water(W, H, 'dna', { seed: 11, light: tall ? [0.4, 0.25] : [0.36, 0.3], bright: 0.02, crowd: 0.7 });
      backdrop();
      spots();
      if (!old || him.busy) him.at(m.me[0], m.me[1]); else him.at(him.x / old.W * W, him.y / old.H * H);
      S.helicase.side(tall ? 'top' : 'right'); S.at.side(low ? 'top' : tall ? 'right' : 'bottom'); S.gc.side(low ? 'top' : tall ? 'right' : 'bottom'); S.carbon.side(tall ? 'left' : low ? 'top' : 'bottom');
    }
    const XY = (s, q) => (m.tall ? [m.cx - q, m.cy - s] : [s, m.cy - q]);

    /* ------------------------------------------------------- the machines */
    const T = (u, v, r, z) => (m.tall ? [-v, -u, r, z] : [u, -v, r, z]);
    /** one of the helicase's six parts: a small end and a big end. The six stand in a ring round the DNA, two shades in turn, so that it is seen to go round */
    const sub = (odd, near) => art('sub' + (odd ? 1 : 0) + (near ? 1 : 0), () => { const w = m.w, f = (u, v, r, z) => T(u * w, v * w, r * w, z || 0); return A.blob({ parts: [f(-0.16, 0.02, 0.12), f(-0.09, -0.06, 0.1), f(-0.04, 0.06, 0.1), f(0.05, -0.03, 0.14, 1), f(0.12, 0.045, 0.14, 1), f(0.14, -0.06, 0.12)], ramp: near ? (odd ? ramp(TP.music[0], TP.music[1], TP.music[2], TP.music[2], TP.music[3]) : ramp(LD[0], TP.music[0], TP.music[1], TP.music[1], TP.music[2])) : ramp(LD[0], TP.music[0], TP.music[0], TP.music[1]), seed: odd ? 5 : 8, lump: m.low ? 0.2 : 0.9, join: 1.2, dith: m.low ? 0.1 : 0.35, outline: INK }); });
    const art = (name, fn) => A.memo(['dn', name, m.w, m.tall].join(), fn);
    /** what builds a new strand: a hand that closes round the DNA, and the ring that holds it on (toward the finished side) */
    const builder = dir => art('pol' + dir, () => { const k = m.k; return A.blob({ parts: [T(-4 * k * dir, 10 * k, 10 * k), T(7 * k * dir, 12 * k, 9 * k), T(13 * k * dir, 2 * k, 9 * k), T(8 * k * dir, -10 * k, 10 * k), T(-5 * k * dir, -11 * k, 9 * k), T(1 * k * dir, 0, 11 * k, 2)], ramp: HUE.bone.slice(1), seed: 12, lump: m.low ? 0.2 : 0.7, join: 1.3, dith: 0.3 }); });
    /** the ring that holds a builder on: seen a little from the side, one half before the DNA and one behind it */
    const clamp1 = front => art('clamp' + front, () => { const k = m.k, h = m.w2 * 0.6, w = 8 * k, th = Math.max(1.6, 3.2 * k), n = Math.ceil(h + th) + 2; return A.form(n * 2 + 1, n * 2 + 1, (x, y) => { const u = m.tall ? n - y : x - n, v = m.tall ? x - n : y - n; if ((u <= 0) !== front) return -1; const e = Math.hypot(u / w, v / h), d = Math.abs(e - 1) * (e > 0 ? Math.hypot(u, v) / e : 99) * (Math.abs(v) < h * 0.8 ? 0.55 + 0.45 * w / h : 1), q = d / th; return q < 1 ? Math.sqrt(1 - q * q) * th + 0.5 : -1; }, { ramp: front ? HUE.ice.slice(1) : HUE.ice.slice(0, 4), dith: 0.2 }); });
    const ligase = () => art('lig', () => { const k = m.k; return A.blob({ parts: [T(-9 * k, 8 * k, 8 * k), T(-10 * k, -6 * k, 8 * k), T(0, -13 * k, 8 * k), T(10 * k, -6 * k, 8 * k), T(9 * k, 8 * k, 8 * k)], ramp: HUE.flame.slice(1), seed: 5, lump: m.low ? 0.2 : 0.7, join: 1.2, dith: 0.3 }); });
    const ball = (R, r, near, hot) => A.memo(['db', R[2], r, near, hot].join(), () => A.blob({ parts: [[0, 0, r]], ramp: near ? R.slice(1) : R.slice(0, 3), lump: 0, dith: 0, outline: near ? (hot ? CREAM : INK) : null }));

    /* ------------------------------------------------------ where things are */
    const st = { iF: 0, iL: 0, lead: 0, open: false, act: 0, pieces: [], prime: 1, joined: [1, 1], copies: 0, from: 0, ring: 0, psi: 0, psi2: 0, arm: 0, seal: 0 };
    let locked = 0, wound = false;                                          // how far the helix had turned when it was taken hold of
    const NONE = -999;
    function now() {
      const i = R.i, u = R.u, I = m.iAt, off = j => st.iF - (m.F[0] + (st.iF - m.i0) * m.rp + 20) / m.rp2 - 1;
      Object.assign(st, { open: false, act: 0, lead: NONE, joined: [0, 0], copies: 0, from: 0, psi: spin, psi2: 0, arm: m.arm, prime: 1, seal: 0, bot: NONE }); st.pieces.length = 0;
      if (i < 0) { st.iF = st.iL = m.i0; return; }
      st.psi = 0; st.act = 1;
      if (i === 0) {
        const f = wound ? S01(part(u, 0, 0.22)) : 1, z = ease.inOutSine(part(u, 0.26, 1));
        st.from = wound ? 1 - f : 0; st.psi = wound ? 0 : lerp(locked, 0, ease.inOutSine(part(u, 0, 0.2))); st.act = S01(part(u, 0.18, 0.32));
        st.iF = lerp(m.i0, I[1], z); st.iL = m.i0 - 14 * ease.inOutSine(part(u, 0.26, 0.62)); st.open = u > 0.26; if (st.iL < m.i0 - 12) st.iL = NONE; return;
      }
      st.open = true; st.iL = NONE;
      if (i === 1) { st.iF = lerp(I[1], I[2], ease.inOutSine(part(u, 0.3, 1))); const e = st.iF - 3; st.lead = Math.min(e, lerp(off(), e + 2, part(u, 0.05, 0.75))); return; }
      if (i === 2) { st.iF = lerp(I[2], I[3], u); st.lead = st.iF - 3; pieces(u); return; }
      if (i === 3) { st.iF = I[3]; st.lead = st.iF - 3; pieces(1); st.seal = u; st.prime = u; st.joined = [u > 0.32 ? 1 : 0, u > 0.72 ? 1 : 0]; return; }
      const z = ease.inOutSine(part(u, 0, 0.8)); st.iF = lerp(I[3], I[4] + 4, z); st.lead = st.iF - 3; pieces(1); st.joined = [1, 1]; st.prime = 1; st.seal = 1; st.pieces[2].s = Math.max(m.starts[2], st.iF - 5); st.copies = S01(part(u, 0.5, 0.95)); st.psi2 = R.on ? 0 : spin;       // they turn once the step is over, from where they stand
    }
    /** the lagging side: each piece starts near the fork and is built away from it, until it meets the one before */
    function pieces(u) { const I = lerp(m.iAt[2], m.iAt[3], 0.32), ends = [Math.min(m.starts[0] - 12, I - (m.F[0] + (I - m.i0) * m.rp) / m.rp2 - 3), m.starts[0] + 1, m.starts[1] + 1]; m.starts.forEach((s, j) => { const v = part(u, 0.02 + j * 0.31, 0.02 + j * 0.31 + 0.3); if (v <= 0) return; st.pieces.push({ s, e: j === 0 && v >= 1 ? -9e3 : lerp(s, ends[j], ease.inOutSine(v)), v, j }); }); }
    const covered = i => { for (const p of st.pieces) if (i <= p.s + 0.5 && i >= p.e - 0.5) return Math.min(1, (p.s + 0.5 - i) / 1.2 + (p.j < 2 && st.pieces[p.j + 1] && st.pieces[p.j + 1].e <= p.s + 1.6 ? 1 : 0), (i - p.e + 0.5) / 1.2 + (p.j > 0 && p.v >= 1 ? 1 : 0)); return 0; };
    const sF = () => m.F[0] + (st.iF - m.i0) * m.rp;
    /** letter i (a fraction too): s, and for both old strands and both new ones where across and how near */
    const o = { s: 0, th: 0, a: 0, za: 0, b: 0, zb: 0, na: 0, zna: 0, nb: 0, znb: 0, top: 0, bot: 0, par: true };
    const STEP = TAU / 10;
    function where(i) {
      const { w, w2, rp, rp2 } = m, f = sF(), H1 = w / 2, H2 = w2 / 2;
      if (!st.open || i >= st.iF || i <= st.iL) {
        const left = st.open && i <= st.iL, ref = left ? st.iL : st.iF, th = 0.44 + (i - ref) * STEP + st.psi; o.par = true; o.th = th;
        o.s = left ? f - bub(st.iF - st.iL) - (st.iL - i) * rp : f + (i - st.iF) * rp;
        const q0 = st.from * m.arm, h = lerp(H1, H2, st.from); o.a = q0 + Math.cos(th) * h; o.za = Math.sin(th); o.b = q0 + Math.cos(th + GROOVE) * h; o.zb = Math.sin(th + GROOVE); o.top = o.bot = 0; return o;
      }
      const d = bub(st.iF - i); o.par = false; o.s = f - d;
      const near = Math.min(d, st.iL === NONE ? 1e9 : bub(st.iF - st.iL) - d), c = lerp(w * 0.126, lerp(m.arm, m.arm * 1.02, st.copies), S01(near / (w * 0.7)));
      const ct = st.lead === NONE ? 0 : clamp((st.lead + 0.5 - i) / 1.3, 0, 1), t1 = 0.44 + (i - st.lead) * STEP + st.psi2, cb = st.copies > 0 && i < st.pieces[2].s ? 1 : covered(i), t2 = 0.44 + (i - m.starts[0]) * STEP + st.psi2 * 1;
      o.top = ct; o.bot = cb; o.th = ct > 0.99 ? t1 : TAU / 4;
      o.a = c + H2 * lerp(0.9, Math.cos(t1), S01(ct)); o.za = lerp(1, Math.sin(t1), S01(ct)); o.nb = c + H2 * lerp(-0.9, Math.cos(t1 + GROOVE), S01(ct)); o.znb = lerp(1, Math.sin(t1 + GROOVE), S01(ct));
      o.b = -c + H2 * lerp(-0.9, Math.cos(t2 + GROOVE), S01(cb)); o.zb = lerp(1, Math.sin(t2 + GROOVE), S01(cb)); o.na = -c + H2 * lerp(0.9, Math.cos(t2), S01(cb)); o.zna = lerp(1, Math.sin(t2), S01(cb));
      return o;
    }
    const bub = d => m.rp2 * d + (m.rp - m.rp2) * Math.min(d, 1);

    /* ------------------------------------------------------------- drawing */
    const LINES = Array.from({ length: 4 }, () => ({ n: 0, x: new Int16Array(2600), y: new Int16Array(2600), z: new Float32Array(2600) })), IDS = ['a', 'b', 'nb', 'na'];
    /** all the backbones, gathered in one walk along the letters */
    function gather(i0, i1) {
      for (const l of LINES) l.n = 0; const dt = 1.1 / (0.357 * m.w), lead = st.lead !== NONE, lag = st.pieces.length > 0;
      const put = (k, i, q, z) => { const l = LINES[k], n = l.n; if (n >= 2600) return; const v = q + open3(i, IDS[k]), x = Math.round(m.tall ? m.cx - v : o.s), y = Math.round(m.tall ? m.cy - o.s : m.cy - v); if (n && l.x[n - 1] === x && l.y[n - 1] === y) return; l.x[n] = x; l.y[n] = y; l.z[n] = z; l.n++; };
      for (let i = i0; i <= i1; i += dt) { where(i); put(0, i, o.a, o.za); put(1, i, o.b, o.zb); if (o.par) continue; if (lead && i <= st.lead) put(2, i, o.nb, o.znb); if (lag && built(i)) put(3, i, o.na, o.zna); }
    }
    function rope(g, l, RR, front) {
      const line = m.done && S.helicase.on ? CREAM : INK;
      const r = m.th, n = l.n, X = l.x, Y = l.y, Z = l.z, by = r >= 2.5 ? 2 : 1;
      if (!front) { for (let i = 0; i < n; i += by) if (Z[i] <= 0) stamp(g, X[i], Y[i], r, RR[1]); if (r >= 2) for (let i = 0; i < n; i++) if (Z[i] <= 0 && Z[i] > -0.75) stamp(g, X[i], Y[i] - 1, r - 1.5, RR[2]); return; }
      for (let i = 0; i < n; i += by) if (Z[i] > 0) stamp(g, X[i], Y[i], r + 1, line);
      for (let i = 0; i < n; i += by) if (Z[i] > 0) stamp(g, X[i], Y[i], r, RR[2]);
      if (r >= 1.5) for (let i = 0; i < n; i += by) if (Z[i] > 0) stamp(g, X[i], Y[i] - (r > 2 ? 1 : 0), r - 1, RR[Z[i] > 0.35 ? 4 : 3]);
      if (r > 2) for (let i = 0; i < n; i++) if (Z[i] > 0.5) g.p(X[i] - 1, Y[i] - 1, RR[5]);
    }
    /** a base: a bar from its backbone toward the other, with its letter. side: which way it points, +1 or -1 in q */
    function base(g, s, q, len, dir, ch, near, wide, ring) {
      const c = LETTER[ch]; if (len < 1) return; const p0 = XY(s, q), p1 = XY(s, q + dir * len), h = wide >> 1; let x, y, W1, H1;
      if (m.tall) { x = Math.min(Math.round(p0[0]), Math.round(p1[0])); W1 = Math.abs(Math.round(p1[0]) - Math.round(p0[0])) + 1; y = Math.round(p0[1]) - h; H1 = wide; } else { y = Math.min(Math.round(p0[1]), Math.round(p1[1])); H1 = Math.abs(Math.round(p1[1]) - Math.round(p0[1])) + 1; x = Math.round(p0[0]) - h; W1 = wide; }
      if (ring) g.r(x - 2, y - 2, W1 + 4, H1 + 4, CREAM);
      if (near && wide > 3) g.rr(x - 1, y - 1, W1 + 2, H1 + 2, INK);
      g.r(x, y, W1, H1, c[near ? 1 : 0]); if (!near) { if (wide > 4) { g.hl(x, y, W1, c[1]); } return; }
      g.hl(x, y, W1, c[2]); if (wide > 4) { g.vl(x, y, H1, c[2]); g.vl(x + W1 - 1, y + 1, H1 - 1, c[0]); } if (wide > 3) g.hl(x, y + H1 - 1, W1, c[0]);
      if (wide >= 5 && W1 >= 5 && H1 >= 7) { const f = G5[ch], X = x + (W1 >> 1) - 1, Y = y + (H1 >> 1) - 2; for (let b = 0; b < 5; b++) for (let a = 0; a < 3; a++) if (f[b][a] === 'x') g.p(X + a, Y + b, P.deep); }
    }
    /** a pair: two bases that meet, and what holds them: two bonds for A and T, three for G and C */
    function rung(g, s, qa, qb, ch, near, wide, w, stretch, ring) {
      const e = qa > qb ? 1 : -1, x = Math.max(-3, stretch || 0), own = !!fx && fx.cur === true, A1 = qa + e * x, B1 = qb - e * x, back = m.th + (near ? 1 : 0), co = A.pair(ch);
      const full = own ? Math.abs(qa - qb) : Math.abs(A1 - B1), room = Math.max(0, full - 2 * back), gap = Math.max(1, Math.round(Math.abs(qa - qb) * 0.11)) + (own ? 0 : Math.min(4, Math.max(0, x))), L = Math.max(0, room - gap), la = L * BIGB[ch], lb = L - la;    // the pair that is pulled keeps its size; its neighbours still hold on
      base(g, s, A1 - e * back, la, -e, ch, near, wide, ring); base(g, s, B1 + e * back, lb, e, co, near, wide, ring);
      if (!near || room < w * 0.3) return;
      const from = Math.round(A1 - e * (back + la + 1)), to = Math.round(B1 + e * (back + lb + 1)), d = Math.abs(from - to), n = ch === 'A' || ch === 'T' ? 2 : 3, sp = wide >= 7 ? (n === 2 ? 4 : 3) : wide >= 5 ? 2 : 1, torn = own && x > 2 && fx && fx.torn;
      for (let j = 0; j < n; j++) { const u = (j - (n - 1) / 2) * sp; for (let v = 0; v <= d; v++) { if (torn ? v > 2 && v < d - 2 : x > 1 && (v & 1)) continue; const p = XY(s + u, from - e * v); g.p(Math.round(p[0]), Math.round(p[1]), WHITE); } }
    }

    /* pulling a pair apart: how far the strands stand out at letter i, side +1 the upper one */
    function open3(i, id) { if (!fx || !fx.amp) return 0; const d = i - fx.i; if (Math.abs(d) > 4) return 0; const on = fx.which === 'par' ? (id === 'a' ? 1 : id === 'b' ? -1 : 0) : fx.which === 'top' ? (id === 'a' ? 1 : id === 'nb' ? -1 : 0) : (id === 'na' ? 1 : id === 'b' ? -1 : 0); return on ? on * fx.sg * fx.amp * Math.exp(-d * d / 1.5) : 0; }

    const PAIRS = [], SITES = [];
    function helix(g) {
      const { rp, rp2, w, w2, L, low } = m, f = sF(), iA = Math.floor(st.open ? st.iF - (f + 14) / rp2 : st.iF - (f + 14) / rp) - 1, iB = Math.min(Math.ceil(st.iF + (L + 14 - f) / rp) + 1, st.iF > 200 ? 200 : 999);
      const wb = low ? 3 : m.tall ? Math.min(9, Math.round(rp * 0.68)) : Math.min(9, Math.round(rp * 0.68)) | 1, wb2 = low ? 2 : m.tall ? Math.round(rp2 * 0.74) : Math.round(rp2 * 0.7) | 1;
      PAIRS.length = SITES.length = 0;
      const C4 = [OLD_A, OLD_B, NEW, NEW]; gather(iA, iB);
      const cc = target.carbon, bare = (i, id) => cc && id === 'a' && cc.id === 'a' && Math.abs(i - cc.i) < cc.span; const balls = near => { for (let i = Math.ceil(iA); i <= iB; i++) { where(i); if (o.s < -8 || o.s > L + 8) continue; const put = (q, z, C, id) => { if ((z > 0) !== near) return; const p = XY(o.s, q + open3(i, id)), s = ball(C, m.th + (low ? 0.6 : near ? 1.6 : 1), near, near && m.done && S.helicase.on); if (!near || !bare(i, id)) g.spr(s, Math.round(p[0]), Math.round(p[1])); if (near && id === 'a') SITES.push({ i, id, x: p[0], y: p[1], z, z0: Math.sin(o.th - (spin - rest)), s: o.s, q, par: o.par, span: 0 }); }; const par = o.par, n1 = !par && st.lead !== NONE && i <= st.lead, n2 = !par && st.pieces.length && built(i); put(o.a, o.za, OLD_A, 'a'); put(o.b, o.zb, OLD_B, 'b'); if (n1) put(o.nb, o.znb, NEW, 'nb'); if (n2) put(o.na, o.zna, primed(i) ? PRIME : NEW, 'na'); } };
      for (let k = 0; k < 4; k++) rope(g, LINES[k], C4[k], false); balls(false);
      for (const near of [false, true]) for (let i = iA; i <= iB; i++) {
        where(i); if (o.s < -8 || o.s > L + 8) continue; const ch = seq(i + m.off), s = o.s, D = fx ? Math.abs(i - fx.i) : 9;
        if (o.par) { const nz = o.za + o.zb > 0; if (nz !== near) continue; const a = o.a, b = o.b, hot = lit('par', i), h = lerp(w, w2, st.from); PAIRS.push({ i, s, q: (a + b) / 2, len: Math.abs(a - b), max: h * 0.905, ch, which: 'par', near: nz }); rung(g, s, a, b, ch, near, st.from > 0.5 ? wb2 : wb, h, open3(i, 'a') * (a > b ? 1 : -1), hot); continue; }
        const nt = !(o.top > 0.4) || o.za + o.znb > 0, nb = !(o.bot > 0.4) || o.zb + o.zna > 0, len = (w2 * 0.905 - m.th * 2) * 0.87;
        if (nt === near) { if (o.top > 0.4) { const a = o.a, b = o.nb; PAIRS.push({ i, s, q: (a + b) / 2, len: Math.abs(a - b), max: w2 * 0.905, ch, which: 'top', near: nt }); rung(g, s, a, b, ch, near, wb2, w2, open3(i, 'a') * (a > b ? 1 : -1), lit('top', i)); } else base(g, s, o.a - m.th - 1, len * BIGB[ch], -1, ch, true, wb2); }
        where(i); if (nb === near) { const c2 = A.pair(ch); if (o.bot > 0.4) { const a = o.na, b = o.b; PAIRS.push({ i, s, q: (a + b) / 2, len: Math.abs(a - b), max: w2 * 0.905, ch, which: 'bot', near: nb }); rung(g, s, a, b, ch, near, wb2, w2, open3(i, 'na') * (a > b ? 1 : -1), lit('bot', i)); } else base(g, s, o.b + m.th + 1, len * BIGB[c2], 1, c2, true, wb2); }
      }
      for (let k = 0; k < 4; k++) rope(g, LINES[k], C4[k], true); balls(true);
    }
    const lit = (which, i) => { if (fx) fx.cur = fx.i === i && fx.which === which; for (const k of ['at', 'gc']) { const T1 = target[k]; if (T1 && T1.i === i && T1.which === which) return S[k].on ? true : fx && fx.i === i ? false : undefined; } return undefined; };
    /** is there a new letter at i on the lagging side; between two pieces is a nick until it is joined */
    function built(i) { if (st.copies > 0 && i <= st.pieces[2].s && i > m.starts[2]) return true; for (const p of st.pieces) { if (i > p.s + 0.3 || i < p.e - 0.3) continue; const nick = p.j > 0 && !st.joined[p.j - 1] && i < p.e + 0.28; return !nick; } for (let j = 0; j < 2; j++) if (st.joined[j] && i > m.starts[j] && i < m.starts[j] + 1) return true; return false; }
    /** each piece begins with a few letters of RNA; they are taken out before the pieces are joined */
    const primed = i => { for (const p of st.pieces) if (i <= p.s && i > p.s - 2) return R.i === 2 || (R.i === 3 && st.prime < [0.2, 0.6, 0.85][p.j]); return false; };

    /* ------------------------------------------------- what can be clicked */
    const target = { at: null, gc: null, carbon: null };
    function spots() { target.at = target.gc = target.carbon = null; }
    /** is a place on the DNA hidden by a machine, by him (unless he only passes: `past`), or by the lenses */
    function hidden(s, q, past) {
      const f = sF(), p = XY(s, q); if (!past && Math.hypot(p[0] - him.x, p[1] - him.y) < him.R + 5 && !him.hidden) return true; if (!way.clear(p[0], p[1], 8)) return true;
      if (R.i === 4 && st.copies > 0.9) return false; if (R.i < 0) return Math.abs(s - f) < m.w * 0.72; return s > f - m.w * (st.lead !== NONE && q > 0 ? 1.25 : 0.62) && s < f + m.w * 0.5;
    }
    function choose() {
      const home = m.tall ? { at: 0.36, gc: 0.68, carbon: 0.52 } : { at: 0.36, gc: 0.7, carbon: 0.53 }, L = m.L, edge = m.tall ? [m.H - m.bot + 12, m.H - m.top - 2] : [14, L - 14];
      /* the carbon atom first: it is the way on. It keeps its place for as long as it can be seen: the helix only rocks, and at rest one is
         taken that stays in front all the while */
      const c = target.carbon, now2 = c && SITES.find(q => q.i === c.i), busy = R.i >= 0 && R.i < 4;
      if (now2 && now2.z > 0.12 && now2.s > edge[0] && now2.s < edge[1] && !hidden(now2.s, now2.q, true)) { now2.span = c.span; target.carbon = now2; }
      else {
        let best = null, bv = -1e9; for (const q of SITES) { if (q.s < edge[0] || q.s > edge[1] || q.z < 0.3 || hidden(q.s, q.q)) continue; const v = (q.z0 > 0.84 ? 60 : q.z * 30) - Math.abs(q.s - (busy ? 0.3 : home.carbon) * L) * 0.3; if (v > bv) { bv = v; best = q; } }
        target.carbon = best;
      }
      const cb = target.carbon;
      for (const k of ['at', 'gc']) {
        const is = p => (p.ch === 'A' || p.ch === 'T') === (k === 'at'), old = target[k], cur = old && PAIRS.find(p => p.i === old.i && p.which === old.which), oth = target[k === 'at' ? 'gc' : 'at'];
        if (fx && fx.k === k && cur) { target[k] = cur; continue; }
        const flat = p => p.len / p.max; let apart = m.rp < 10 ? 13 : m.rp * 0.9; const ok = p => p.near && is(p) && p.s > edge[0] && p.s < edge[1] && !hidden(p.s, p.q) && !(cb && Math.abs(cb.s - p.s) < m.cr + 5 && Math.abs(cb.q - p.q) < p.len / 2 + m.cr) && !(oth && Math.abs(oth.s - p.s) < apart && Math.abs(oth.q - p.q) < 20);
        if (cur && ok(cur) && flat(cur) > (S[k].on ? 0.3 : 0.55)) { target[k] = cur; continue; }
        let best = null, bv = -1e9; for (let go = 0; go < 2 && !best; go++, apart = 8) for (const p of PAIRS) { if (!ok(p)) continue; const h = st.open && st.iF > m.i0 + 6 && R.i < 4 ? (k === 'at' ? 0.9 : 0.97) : home[k], v = flat(p) * 60 - Math.abs(p.s - h * L) * 0.25 - (p.which === (R.i >= 4 ? (k === 'at' ? 'top' : 'bot') : 'par') ? 0 : 40); if (v > bv) { bv = v; best = p; } }
        target[k] = best; if (!best && k === 'at' && !fx && !S.gc.on) target.gc = null;                          // the other one stands in its way: both look again
      }
    }
    function pull(k) {
      const T1 = target[k]; if (!T1) return; if (fx && fx.k === k && V6.motion && fx.t < 0.8) return;
      if (!V6.motion && fx) { const s = fx.k === k; fx = null; if (s) return; }
      fx = { k, i: T1.i, which: T1.which, d: k === 'at' ? 2.4 : 3, t: 0, u: 0, amp: 0, sg: 1, torn: false }; where(T1.i); const p = T1.which === 'par' ? o.a - o.b : T1.which === 'top' ? o.a - o.nb : o.na - o.b; fx.sg = p > 0 ? 1 : -1;
      api.play('dna.' + k); if (!V6.motion) { fx.u = 0.55; force(); }
    }
    /** two bonds give way soon; three hold, tremble, and give less */
    function force() {
      const u = fx.u, big = (fx.k === 'at' ? 0.3 : 0.22) * (fx.which === 'par' ? m.w : m.w2), br = fx.k === 'at' ? 0.26 : 0.46; let a;
      if (u < 0.1) a = -0.1 * Math.sin(u / 0.1 * Math.PI); else if (u < br) a = 0.34 * ease.outQuad((u - 0.1) / (br - 0.1)) + (V6.motion && fx.k === 'gc' ? 0.06 * Math.sin(u * 190) : 0); else if (u < 0.7) a = 0.34 + 0.66 * ease.outBack(part(u, br, br + 0.12)); else a = 1 - ease.inOutCubic(part(u, 0.7, 0.88)) - 0.1 * Math.sin(part(u, 0.88, 1) * Math.PI);
      fx.amp = a * big; fx.torn = u >= br && u < 0.86;
    }
    /** he takes hold under the helix and goes along it, hand over hand */
    function up() {
      api.play('dna.me'); if (climb) { climb = 0; him.let(); him.goTo(m.me[0], m.me[1], () => him.look(null)); return; }
      const e = m.w / 2 + him.R - (m.low ? 6 : 1), s0 = m.L * (m.tall ? 0.56 : 0.9), at = s => { const p = XY(s, -e); return [p[0], p[1]]; }, a = at(s0);
      him.goTo(a[0], a[1], () => { climb = 0.01; him.hold(() => at(s0 + (m.tall ? 1 : -1) * m.rp * steps(climb * 1.6)), 'hold'); });
    }
    const steps = v => Math.floor(v) + S01((v % 1) / 0.6);

    /* ---------------------------------------------------------- the process */
    const R = A.run([{ d: 3.4, start() { locked = ((spin + Math.PI) % TAU + TAU) % TAU - Math.PI; } }, { d: 3.2 }, { d: 4 }, { d: 3.4 }, { d: 3.6, end() { still(0); rate = 0; } }], { spot: S.helicase, words: W0.helicase.steps, rest: W0.helicase, reset() { wound = R.i === R.steps.length - 1; if (wound) still(0); } });
    function next() { const a = R.i, on = R.on; fx = null; if (a < 0) wound = false; R.next(); if (a === 4 && R.i === 0 && V6.motion && last) { melt = new V6.Surface(m.W, m.H); melt.blit(last, 0, 0); } if (a === 0) wound = false; if (!on || R.i !== a) { api.play('dna.helicase', { step: R.i }); if (R.i === 0 && a === 4 && !climb) him.goTo(m.me[0], m.me[1]); } }

    /* --------------------------------------------------------- the machines */
    function workers(g, t, front) {
      const ring = (x, y) => g.spr(clamp1(front), Math.round(x), Math.round(y)); const w = m.w, wob = V6.motion ? 0.7 * Math.sin(t * 2.1) : 0;
      if (st.lead !== NONE && st.copies < 1) { where(st.lead); const s = o.s, c = (o.a + o.nb) / 2, p = XY(s - 13 * m.k, c), q = XY(s + 3 * m.k + wob, c); if (s < m.L + 40) { ring(p[0], p[1]); if (front) g.spr(builder(1), Math.round(q[0]), Math.round(q[1])); } }
      if (R.i === 2 || (R.i === 3 && R.u < 0.16)) for (const p of st.pieces) {
        const out = R.i === 3 ? R.u / 0.16 : p.j < 2 ? part(R.u, 0.02 + p.j * 0.31 + 0.3, 0.02 + p.j * 0.31 + 0.36) : 0; if (out >= 1) continue; where(p.e); const y = (o.b + o.na) / 2 - ease.inQuad(out) * w * 1.6, s = o.s; if (p.v < 0.12) { const h = XY(s, y - (1 - p.v / 0.12) * w * 0.9); if (front) g.spr(builder(-1), Math.round(h[0]), Math.round(h[1])); continue; }
        const c = XY(s + 13 * m.k, y), h = XY(s - 3 * m.k - wob, y); ring(c[0], c[1]); if (front) g.spr(builder(-1), Math.round(h[0]), Math.round(h[1]));
      }
      if (R.i === 3 && front) {                                                        // ligase: to the first nick, closes it, to the second, closes it
        const u = R.u, at = j => { where(m.starts[j] + 0.5); return [o.s, (o.b + o.na) / 2]; }, a = at(0), b = at(1), off = w * 2; if (u >= 1) return;
        const p = u < 0.24 ? [a[0] - off * 0.4 * (1 - ease.outCubic(u / 0.24)), a[1] - off * (1 - ease.outCubic(u / 0.24))] : u < 0.42 ? a : u < 0.62 ? [lerp(a[0], b[0], ease.inOutSine((u - 0.42) / 0.2)), lerp(a[1], b[1], ease.inOutSine((u - 0.42) / 0.2)) - 10 * m.k * Math.sin((u - 0.42) / 0.2 * Math.PI)] : u < 0.82 ? b : [b[0] + off * 0.3 * ease.inQuad((u - 0.82) / 0.18), b[1] - off * ease.inQuad((u - 0.82) / 0.18)];
        const h = XY(p[0], p[1]); g.spr(ligase(), Math.round(h[0]), Math.round(h[1])); for (const [c, q] of [[0.32, a], [0.72, b]]) if (u > c && u < c + 0.1) { const z = XY(q[0], q[1]); spark(g, z[0], z[1], Math.round((10 + (u - c) * 140) * m.k)); }
      }
    }
    const ringAt = () => { const f = sF(), q = st.act * 0.3 * m.w, L = []; if (R.i < 4 || st.copies < 0.6) { const g0 = (1 - st.act) * m.w * 0.34; L.push([f + g0, q, 1]); if (st.iL !== NONE || !st.open) L.push([(st.open ? f - bub(st.iF - st.iL) : f) - g0, -q, -1]); } return L; };
    const from = () => (st.from > 0 ? -m.w * 1.4 * ease.inQuad(st.from) : 0);
    function rings(g, t, front) {
      const turn = V6.motion ? (R.on && R.i < 3 ? st.iF * 1.1 : t * 0.5) : 0.25, RR = m.w * 0.46, C = ringAt();
      for (const hot of front && S.helicase.on ? [true, false] : [false]) for (const [s, q, d] of C) for (let n = 0; n < 6; n++) {
        const j = (n + 6) % 6, a = (j + (((turn % 6) + 6) % 6)) / 6 * TAU, c = Math.cos(a); m.sub6[j][0] = c; m.sub6[j][1] = a; m.sub6[j][2] = j; if (n < 5) continue;
        m.sub6.sort((u, v) => u[0] - v[0]);
        for (const [c1, a1, j1] of m.sub6) { if ((c1 > -0.12) !== front) continue; const p = XY(s + from() - c1 * d * m.w * 0.13, q + Math.sin(a1) * RR), z = sub(j1 & 1, c1 > -0.12); if (hot) g.ring(z, Math.round(p[0]), Math.round(p[1]), CREAM); else g.spr(z, Math.round(p[0]), Math.round(p[1])); }
      }
    }

    /* ---------------------------------------------------------- behind it all */
    const GHOST = [ramp(LN[6], LN[6], LY[1], LY[1], LY[1], LY[2]), ramp(LN[6], LN[6], LY[1], LY[1], LY[1], LY[2])];
    /** helices far off. A helix that turns looks the same as one that moves along itself, so each is painted once and slid */
    function backdrop() {
      const { W, H, low, tall } = m, z = low ? 0.55 : 1; m.far = [];
      for (const [x0, y0, x1, y1, w0, v] of tall ? [[-W * 0.35, H * 0.86, W * 1.2, H * 0.42, 34, 1], [W * 0.1, H * 0.42, W * 1.1, -H * 0.02, 24, -0.7]] : [[W * 0.02, H + 24, W * 0.62, -30, 34, 1], [W * 0.5, H + 20, W * 1.14, H * 0.1, 24, -0.7]]) {
        const w = Math.round(w0 * z), turn = w * 1.7, len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len, C = [];
        { const cv = A.curve([[x0 - ux * turn, y0 - uy * turn], [(x0 + x1) / 2, (y0 + y1) / 2], [x1 + ux * turn, y1 + uy * turn]]), pad = Math.ceil(turn) + 2, S2 = new V6.Surface(W + pad * 2, H + pad * 2); S2.push(pad, pad); coil(S2, cv, { w, a: GHOST[0], b: GHOST[1], ink: null }); S2.pop(); const dk = col(LN[6]); for (let y = 0; y < S2.H; y++) for (let x = 0; x < S2.W; x++) if (((x + y) & 1) && S2.buf[y * S2.W + x] === dk) S2.buf[y * S2.W + x] = 0; C.push({ S: S2, pad }); }
        m.far.push({ S: C[0].S, pad: C[0].pad, ux, uy, turn, v });
      }
      const k = low ? 0.7 : 1, A5 = ramp(LN[6], RK[1], RK[1], RK[2]), B5 = ramp(TP.shared[0], TP.shared[1], TP.shared[1], TP.shared[2]), N5 = ramp(TP.build[0], TP.build[1], TP.build[1], TP.build[2]), L = Math.round(Math.max(W, 200) * 1.1);
      const strip = (w, turn, a, b) => { const s = new V6.Surface(L + Math.ceil(turn) + 2, Math.ceil(w) + 5); A.helix(s, 0, s.H >> 1, s.W, s.H >> 1, { w, turn, a, b, thick: 1 }); s.turn = turn; return s; };
      m.fork = { L, old: strip(7 * k, 13 * k, A5, B5), one: strip(6 * k, 11 * k, A5, N5), two: strip(6 * k, 11 * k, N5, B5), k };
    }
    function far(g, t) {
      for (const f of m.far) { const d = V6.motion ? (((t * 2.2 * f.v) % f.turn) + f.turn) % f.turn : 0; g.blit(f.S, Math.round(f.ux * d) - f.pad, Math.round(f.uy * d) - f.pad); }
      small(g, t);
    }
    /** another fork, far away, at work all the time */
    function small(g, t) {
      const { W, tall, low, bot, top } = m; if (low) return; const { k, old, one, two } = m.fork, x0 = tall ? -4 : W * 0.3, x1 = tall ? W + 4 : W * 0.86, L = x1 - x0, u = V6.motion ? (t * 0.045 + 0.35) % 1 : 0.55, out = Math.max(S01((u - 0.93) / 0.07), 1 - S01(u / 0.07)), y0 = Math.round(tall ? top + 26 - out * 84 : bot - 11 + Math.max(st.act, out) * 26), f = Math.round(x0 + L * u), d = Math.round(8 * k);
      const lay = (s, a, b, y, slide) => { if (b - a < 1) return; g.push(0, 0, [a, y - 20, b - a, 40]); g.blit(s, Math.round(a - (((slide % s.turn) + s.turn) % s.turn)), y - (s.H >> 1)); g.pop(); };
      lay(old, f, Math.round(x1), y0, u * L * 1.6);
      for (const s of [-1, 1]) { g.line(f, y0 + s * 2, f - 9, y0 + s * d, col(s < 0 ? RK[2] : TP.shared[2])); lay(s < 0 ? one : two, Math.round(x0), f - 9 - (s > 0 ? Math.round((f * 0.5) % 9) : 0), y0 + s * d, 0); }
      g.spr(A.memo('fhel' + k, () => A.blob({ parts: [[-1, -2.4 * k, 2.8 * k], [-1, 2.4 * k, 2.8 * k], [2 * k, 0, 2.6 * k]], ramp: ramp(LD[1], TP.music[0], TP.music[1], TP.music[2]), lump: 0, dith: 0 })), f, y0);
    }
    /** letters on their way, each with its phosphates */
    function loose(g, t) { const n = m.low ? 6 : 13; for (let i = 0; i < n; i++) { const x = hash(i, 1, 9) * m.W + slow(t, i, 6), y = m.top + hash(i, 2, 9) * (m.H - m.top) + slow(t, i + 3, 5), q = m.tall ? Math.abs(x - m.cx) : Math.abs(y - m.cy); if (q < m.w * 0.5 + 8) continue; A.letter(g, 'ATGC'[i & 3], x, y, { size: 1, up: !!(i & 4) }); A.mol(g, 'phosphate', x + 3, y + 1, 0); A.mol(g, 'phosphate', x + 5, y + 2, 0); } }

    /* ------------------------------------------------------------- the frame */
    function frame(g, t, dt) {
      if (was !== V6.motion) { was = V6.motion; fx = null; }
      const hot = S.at.on || S.gc.on || S.carbon.on || way.lit || !!fx; rate += ((hot ? 0 : 1) - rate) * (1 - Math.exp(-5 * dt)); if (V6.motion && (R.i < 0 || (R.i === 4 && !R.on))) { sway += dt * rate; spin = rest + 0.5 * Math.sin(sway * 0.55); }
      R.update(dt); if (climb && V6.motion) { climb += dt; if (climb > 4.2) up(); } him.update(dt, t);
      if (fx && V6.motion) { fx.t += dt; fx.u = Math.min(1, fx.t / fx.d); force(); if (fx.t >= fx.d) fx = null; }
      now(); if (R.i !== 4) between = false; else if (!between && st.copies > 0.35) { between = true; if (!climb) him.goTo(m.mid[0], m.mid[1]); }
      ground.draw(g, t); far(g, t); loose(g, t);
      shade(g); rings(g, t, false); workers(g, t, false); helix(g); rings(g, t, true); workers(g, t, true); choose();
      group(g, t);
      if (melt) { const u = R.i === 0 ? R.u / 0.14 : 1; if (u >= 1 || !V6.motion || melt.W !== m.W) melt = null; else for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) if (bay(x, y) > u) g.p(x, y, melt.buf[y * m.W + x]); }        // starting over: the two copies melt into the one
      last = g;
      him.draw(g, { outline: S.me.on ? CREAM : null });
      if (click) { click.t += dt; const u = click.t / 0.45; if (u < 1 && V6.motion) for (let a = 0; a < 30; a++) { const q = a / 30 * TAU, x = Math.round(click.x + Math.cos(q) * (3 + u * 7)), y = Math.round(click.y + Math.sin(q) * (3 + u * 7)); if (bay(x, y) > u) g.p(x, y, CREAM); } else click = null; }
      way.draw(g, t); seat(); H.frame();
    }
    /** the helix rests at v, and rocks a little to both sides of it */
    function still(v) { rest = spin = v; sway = 0; }
    /* THE CARBON ATOM. Round it the backbone is seen as the atoms it is made of: phosphorus, oxygen, carbon, the one marked C,
       carbon, oxygen, phosphorus. That one has its cloud: points that come and go, as in the place they lead to */
    const SIDE = [['c', 0.62], ['o', 0.56], ['p', 0.78]], KIN = { c: ramp(SL[1], SL[2], SL[3], SL[4], SL[6]), o: HUE.red.slice(0, 5), p: HUE.flame.slice(1) }, far1 = () => m.cr * 2.15;
    const atom = (k, r) => A.memo(['kin', k, r].join(), () => A.blob({ parts: [[0, 0, r]], ramp: KIN[k], lump: 0, dith: 0.2, outline: INK }));
    /** the dark its cloud is seen against, behind the helix */
    function shade(g) {
      const c = target.carbon; if (!c) return; const R1 = far1() + 2, n = Math.ceil(R1), X = Math.round(c.x), Y = Math.round(c.y);
      for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) { const d = Math.hypot(x, y) / R1; if (d < 1 && (1 - d) * 1.9 > bay(X + x, Y + y)) g.p(X + x, Y + y, LN[4]); }
    }
    function group(g, t) {
      const c = target.carbon; if (!c) return; const r = m.cr, on = S.carbon.on || way.lit, X = Math.round(c.x), Y = Math.round(c.y), put = []; c.span = 0.5;
      for (const d of [-1, 1]) {
        let i = c.i, px = c.x, py = c.y, r0 = r;
        for (const [k, f] of SIDE) {
          const r1 = Math.max(2.4, Math.round(r * f * 2) / 2), need = (r0 + r1) * 0.84; let p = null, z = 1, go = 0;
          do { i += d * 0.05; where(i); z = o.za; p = XY(o.s, o.a + open3(i, 'a')); } while (Math.hypot(p[0] - px, p[1] - py) < need && ++go < 80);
          if (z < 0.05 || go >= 80) break; put.push([atom(k, r1), p[0], p[1]]); px = p[0]; py = p[1]; r0 = r1; c.span = Math.max(c.span, Math.abs(i - c.i) + 0.35);
        }
      }
      for (const q of put.reverse()) g.spr(q[0], Math.round(q[1]), Math.round(q[2]));
      const s = A.carbon(r); if (on) g.ring(s, X, Y, CREAM, { corners: true }); g.spr(s, X, Y);
      const R1 = far1(), n = Math.ceil(R1); for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) {
        const d = Math.hypot(x, y); if (d < r + 1.6 || d > R1) continue; const q = hash(x, y, 31), u = 1 - (d - r) / (R1 - r), v = hash(x, y, 40 + Math.floor(t * 2.6 + q * 7)); if (v < u * 0.3) g.p(X + x, Y + y, v < u * 0.06 ? WHITE : v < u * 0.16 ? LY[4] : LY[3]);
      }
      if (!on) A.beckon(g, X, Y, r + 1, r + 1, t, 4);
    }
    function seat() {
      const box = (s, x, y, w, h) => s.seat(Math.round(x), Math.round(clamp(y, m.top + 4, m.H - 6)), Math.round(w), Math.round(h));
      for (const k of ['at', 'gc']) { const q = target[k]; if (q) { const p = XY(q.s, q.q), l = Math.max(14, q.len), d = Math.max(12, m.rp); q.x = p[0]; q.y = p[1]; box(S[k], p[0], p[1], m.tall ? l : d, m.tall ? d : l); } else S[k].seat(0, 0, 12, 12, false); }
      const c = target.carbon; if (c) box(S.carbon, c.x, c.y, m.cr * 2 + 5, m.cr * 2 + 5); else S.carbon.seat(0, 0, 12, 12, false);
      const L = ringAt(), r = L[0]; m.done = !(r && r[0] < m.L - 6);                                       // the ring; when it has gone, the two copies it leaves behind
      const s0 = m.done ? m.L * 0.26 : st.act < 1 && L.length > 1 ? (L[0][0] + L[1][0]) / 2 : r[0], q0 = m.done ? m.arm : r[1], along = m.done ? m.L * 0.3 : m.w * (st.act < 1 ? 1.3 : 0.9), across = m.done ? m.w2 : m.w * 1.3, p = XY(s0 + (m.done ? 0 : from()), q0);
      box(S.helicase, p[0], p[1], m.tall ? across : along, m.tall ? along : across);
      const b = him.box(); S.me.seat(b.x, b.y, b.w, b.h, !him.hidden);
    }
    const inPair = (k, x, y) => { const q = target[k]; if (!q || q.x === undefined) return false; const u = m.tall ? y - q.y : x - q.x, v = m.tall ? x - q.x : y - q.y; return Math.abs(u) <= Math.max(6, m.rp * 0.5) && Math.abs(v) < q.len / 2 + 4; };
    const H = A.shapes(api, [
      { S: S.carbon, has: (x, y) => !!target.carbon && Math.hypot(x - target.carbon.x, y - target.carbon.y) < m.cr + 5 },
      { S: S.at, has: (x, y) => inPair('at', x, y) }, { S: S.gc, has: (x, y) => inPair('gc', x, y) },
      { S: S.helicase, has: (x, y) => {
        const s1 = m.tall ? m.cy - y : x, q1 = m.tall ? m.cx - x : m.cy - y, L = ringAt(); if (m.done) return Math.abs(Math.abs(q1) - m.arm) < m.w2 / 2 + 3;
        return L.some(r => Math.abs(s1 - r[0] - from()) < m.w * 0.36 && Math.abs(q1 - r[1]) < m.w * 0.7);
      } }
    ]);
    function pointer(e) {
      if (!m || H.pointer(e)) return; if (e.type !== 'down' || e.ui || (e.ev && e.ev.button)) return;
      click = { x: e.x, y: e.y, t: 0 }; if (climb) { climb = 0; him.let(); } him.look(e.x, e.y); him.goTo(e.x, e.y, () => him.look(null));
    }
    return {
      layout, frame, pointer, key: ev => { if (climb && /^Arrow/.test(ev.key)) { climb = 0; him.let(); } return him.key(ev); }, keyup: ev => him.keyup(ev),
      enter() { fx = null; melt = null; was = V6.motion; click = null; climb = 0; still(0.4); wound = false; spots(); R.reset(true); him.leave(); him.at(m.me[0], m.me[1]); },
      leave() { fx = null; melt = last = null; climb = 0; H.clear(); him.leave(); click = null; wound = false; R.reset(true); },
      rect(to) { if (!m) return null; if (to === 'atom') { const c = target.carbon; return c ? { x: c.x - m.cr, y: c.y - m.cr, w: m.cr * 2, h: m.cr * 2 } : { x: m.W / 2, y: m.cy, w: 10, h: 10 }; } if (to === 'nucleus' || to === 'cell' || to === 'slide' || to === 'lab') return way.rect(); return { x: him.x - 17, y: him.y - 17, w: 34, h: 34 }; },
      _st: () => ({ m, him, fx, S, R, H, st, target })
    };
  } });
})();
