'use strict';
/* v6 · micro-protein.js: a protein being made, and being sent off: the places
   ribosome and golgi of the journey through the microscope (round eight).

   RIBOSOME. One ribosome cut open, on the edge of the rough ER. What has to stay true:
   - The message runs 5' (left) to 3' (right) and slides to the left, three letters
     at a time. The sites read E, P, A from left to right. A transfer RNA comes in
     from the right at A, moves to P, leaves from E to the left.
   - The letters are real: human insulin's message (NM_000207.3: 110 amino acids,
     then UAG). An anticodon pairs letter under letter, so it runs the other way.
   - The first transfer RNA is the only one that starts in P. It and the message are held by
     the small half alone until AUG is found; the large half comes last.
   - The whole chain goes over to the new amino acid, never the other way.
   - Large half on the membrane, small half on the cell's side; the chain leaves
     by the tunnel, through a channel, into the ER. A ribosome is not fixed there:
     it starts free, and the first stretch of the chain brings it down to the membrane.
   Cheats of scale: the letters are some eight times too large, the tunnel holds 4
   links and not 30 to 40, and the long middle of the message is left out where it
   runs too fast to read (see JUMP).

   GOLGI. One stack cut open, seen at an angle. What has to stay true:
   - Bubbles from the ER come to the cis face (dark, humped); the trans face (pale,
     hollow) looks to the cell's edge. The Golgi touches the ER nowhere.
   - Enzymes for a lysosome carry a tag, and leave in a bubble with a coat.
   - A bubble that joins the membrane opens outward; its skin stays in the membrane.
   - Sacs move along and change, and small bubbles take their enzymes back: one of two
     pictures people argue about, so nothing on screen says it is settled.

   HOW THEY ARE DRAWN. What stands still is baked in layout(). What a click does in
   place is an effect in FX: draw(g, u) with u 0..1, a picture for every u. Motion off:
   the effect stands at its `still`, until the next click. The ribosome's steps go
   through A.run; each only says how the machine stands (the pose Z), one function draws it.
   The Golgi's sacs are small solids of revolution, lit and cut once for each place in the
   stack (sac(q)) and kept. Its four ways are belts that never stop: at a whole number a
   load waits at its place, a click sends one through (B, send, belts). */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.micro || !V6.micro.art || !V6.micro.me) return;
  const N = V6.micro, A = N.art, { HUE, PART, TONE, INK, CREAM, WHITE, TAU, ramp, noise } = A;
  const { col, bay, hash, clamp, lerp, rng, ease } = V6, P = V6.PAL, SL = P.slate, PL = P.plum, FL = P.flame, LN = P.ladder.night, TP = P.topic, RK = TP.rink;

  const part = (u, a, b) => clamp((u - a) / (b - a), 0, 1), io = u => u * u * (3 - 2 * u), mix = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  const slow = (t, ph, a) => a * (Math.sin(t * 0.31 + ph) + 0.5 * Math.sin(t * 0.53 + ph * 2.1));
  const spark = (g, x, y, r, c) => { x = Math.round(x); y = Math.round(y); c = c || WHITE; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.p(x + a * r, y + b * r, c); if (r > 3) g.p(x + a * (r - 1), y + b * (r - 1), c); } };
  const ringed = (g, s, x, y, on) => { x = Math.round(x); y = Math.round(y); if (on) g.ring(s, x, y, CREAM); g.spr(s, x, y); };
  /** the smaller of two, rounded off over z where they meet */
  const both = (a, b, z) => { const h = Math.max(z - Math.abs(a - b), 0) / z; return Math.min(a, b) - h * h * z / 4; };
  /** the row where the place's name and its line end, where they run wide across the middle of a low or narrow window (journey.css): 28 T of name, then a row
      of 12 T, or two if it does not fit in one. 0: a large window, where they are short and in nobody's way */
  const nameEnd = l => (l.W * l.px > 900 && l.H * l.px > 520 ? 0 : l.top + 1 + (l.W * l.px < 760 ? 52 : 40) * (V6.stage.T || 2) / l.px);
  /** a lit shape from capsules [x0, y0, x1, y1, r, z] that melt together; pick(x, y, level) in the shape's own px */
  function caps(list, o) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const c of list) { const r = c[4] + 1; x0 = Math.min(x0, c[0] - r, c[2] - r); x1 = Math.max(x1, c[0] + r, c[2] + r); y0 = Math.min(y0, c[1] - r, c[3] - r); y1 = Math.max(y1, c[1] + r, c[3] + r); }
    x0 = Math.floor(x0); y0 = Math.floor(y0);
    const w = Math.ceil(x1) - x0 + 1, h = Math.ceil(y1) - y0 + 1, e = o.join || 1.2, L = list.map(c => { const dx = c[2] - c[0], dy = c[3] - c[1]; return [c[0], c[1], dx, dy, dx * dx + dy * dy || 1, c[4], c[5] || 0]; }), rough = o.lump || 0, pick = o.pick;
    return A.form(w, h, (px, py) => {
      const x = px + x0, y = py + y0; let m = 0, sum = 0, top = -1;
      for (const c of L) { const u = clamp(((x - c[0]) * c[2] + (y - c[1]) * c[3]) / c[4], 0, 1), dx = x - c[0] - c[2] * u, dy = y - c[1] - c[3] * u, d = c[5] * c[5] - dx * dx - dy * dy; if (d < 0) continue; const z = Math.sqrt(d) + c[6] + 1, q = Math.exp(z / e); m += q * z; sum += q; top = Math.max(top, z); }
      return top < 0 ? -1 : m / sum + 2 + (rough ? (noise(x / 3 + 50, y / 3 + 50, 999, o.seed || 1) - 0.5) * rough : 0);
    }, Object.assign({}, o, { ax: -x0, ay: -y0, pick: pick ? (px, py, lv, z) => pick(px + x0, py + y0, lv, z) : null }));
  }

  /* ----------------------------------------------------------- the message */
  /* human insulin, NM_000207.3: what comes before the start, the 110 codons and the stop, what follows */
  const LEAD = 'CAAGCAGAUCACUGUCCUUCUGCC', TAIL = 'ACGCAGCCCGCAGGCAGCCCCACACCCGCC';
  const CODE = 'AUGGCCCUGUGGAUGCGCCUCCUGCCCCUGCUGGCGCUGCUGGCCCUCUGGGGACCUGACCCAGCCGCAGCCUUUGUGAACCAACACCUGUGCGGCUCACACCUGGUGGAAGCUCUCUACCUAGUGUGCGGGGAACGAGGCUUCUUCUACACACCCAAGACCCGCCGGGAGGCAGAGGACCUGCAGGUGGGGCAGGUGGAGCUGGGCGGGGGCCCUGGUGCAGGCAGCCUGCAGCCCUUGGCCCUGGAGGGGUCCCUGCAGAAGCGUGGCAUUGUGGAACAAUGCUGUACCAGCAUCUGCUCCCUCUACCAGCUGGAGAACUACUGCAACUAG';
  const LAST = CODE.length / 3 - 1, JUMP = 14, OVER = LAST - 25;                       // the stop's number (110); from codon 14 on, `read to the end` goes on 85 codons later
  const FAMILY = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG', ORDER = 'UCAG';
  const amino = c => FAMILY[ORDER.indexOf(c[0]) * 16 + ORDER.indexOf(c[1]) * 4 + ORDER.indexOf(c[2])];
  const LOOK = { M: 0, A: 7, L: 5, W: 3, R: 1, P: 6, G: 4, D: 0, E: 0, K: 1, H: 1, S: 2, T: 7, N: 4, Q: 2, V: 7, I: 2, F: 3, Y: 3, C: 6 };       // which of the kit's eight amino acids stands for each
  const codonAt = j => CODE.slice(j * 3, j * 3 + 3), beadOf = j => LOOK[amino(codonAt(((j % LAST) + LAST) % LAST))];
  const letterAt = i => (i < 0 ? (i < -LEAD.length ? LEAD[((i % 24) + 24) % 24] : LEAD[LEAD.length + i]) : i < CODE.length ? CODE[i] : TAIL[(i - CODE.length) % TAIL.length]);
  const CP = 26;                                                                         // px from one codon to the next; its letters stand 8 apart

  /** a transfer RNA with its letters' row at y = 0: a loop that holds three letters, a stem, the elbow, the arm with the amino acid's end. L: how long it is */
  const trnaArt = L => A.memo('trna' + L, () => {
    const G = ramp(PART.golgi), DK = HUE.green[1], k = L / 24, Y = v => 5 + v * k, thin = k < 0.7;
    const STEM = thin ? [0, 6, 1, 9.5, 3.4] : [0, Y(4), 0.5, Y(12), 4.2], BOW = thin ? [1, 9.5, 5, 10.5, 3.6] : [0.5, Y(12), 7, Y(15), 5], ARM = thin ? [5, 10.5, -1, 14, 2.9] : [7, Y(15), -1.5, Y(22.5), 4];
    const S = [STEM, BOW, ARM].map(s => { const dx = s[2] - s[0], dy = s[3] - s[1], l = Math.hypot(dx, dy); return { s, dx: dx / l, dy: dy / l, l }; });
    return caps([[-10.5, 3.2, -6, 5.4, 2.1], [-6, 5.4, 6, 5.4, 2.3], [6, 5.4, 10.5, 3.2, 2.1], STEM, BOW, ARM, [-1.5, thin ? 14 : Y(22.5), -3, thin ? 16 : Y(25.5), 1.5]], {
      ramp: G, dith: 0, join: 0.7, lo: 0.42, pick(x, y, lv) {                                     // one strand folded back on itself: we see it at the edges, and the pairs between
        if (y < 7) return undefined;
        let deep = -9, u = 0; for (const q of S) { const a = clamp((x - q.s[0]) * q.dx + (y - q.s[1]) * q.dy, 0, q.l), d = q.s[4] - Math.hypot(x - q.s[0] - q.dx * a, y - q.s[1] - q.dy * a); if (d > deep) { deep = d; u = (x - q.s[0]) * q.dx + (y - q.s[1]) * q.dy; } }
        if (deep < (thin ? 1.5 : 1.9)) return undefined;
        return ((Math.round(u) % 3) + 3) % 3 === 0 ? G[clamp(lv, 2, 3)] : DK;
      }
    });
  });


  N.place('ribosome', { up: 'cell', create(api) {
    const him = N.me({ R: 16, facing: 1 }), way = A.way(api), W0 = api.words.spots;
    let m = null, fx = null, was = V6.motion, cyc = 27, haste = 1, idleT = 0, wake = null, swap = 0;
    const does = (key, o) => api.spot(key, Object.assign({ on: () => begin(key) }, o));
    const S = {
      up: way.S,
      ribosome: api.spot('ribosome', { on: () => { if (fx && fx.k !== 'me') stop(); wake = null; swap = 0; if (R.i < 0) keep(); R.next(); idleT = 0; api.play('ribosome.ribosome', { step: R.i }); } }),
      mrna: does('mrna'), trna: does('trna'), chain: does('chain'),
      golgi: api.spot('golgi', { travel: true, on: () => { stop(); api.go('golgi'); } }),
      me: api.spot('me', { on: () => begin('me') })
    };

    /* -------------------------------------------------------------- layout */
    function layout(l) {
      way.layout(l); him.fit(l);
      const { W, H, top, bot, fh, tall } = l;
      if (m && m.W === W && m.H === H && m.top === top && m.px === l.px) return;
      const old = m, low = fh < 110 && !tall, big = tall && fh > 300;
      let L = low ? 11 : big ? 28 : 24, tun = low ? 10 : big ? 27 : 22;                       // how long a transfer RNA is, and the tunnel
      let y0 = low ? 40 : tall ? Math.round(top + clamp(fh * 0.28, 62, 108)) : Math.round(top + 52 + clamp((fh - 178) * 0.5, -13, 26));             // clear of the place's name
      if (!low && !tall && y0 < nameEnd(l) + 10) for (const [a, b, room] of [[24, 22, 36], [20, 16, 36], [19, 12, 26]]) { const y = Math.round(nameEnd(l) + 11); if (y + 35 + a + b > H - room) continue; y0 = y; L = a; tun = b; break; }      // a low window: the letters stand under the line, in a ribosome that is less tall if it has to be, as long as the chain has room to fold
      const x0 = tall ? Math.round(W / 2) - 5 : Math.round(low ? 98 : W * 0.475);
      m = { W, H, px: l.px, top, bot, tall, low, big, L, tun, x0, y0, tip: 17 + L + 7, mw: low ? 7 : 12, up: low ? 3 : 7 };
      m.foot = m.tip + tun;                                                              // the large half's lowest row, from the letters' row
      m.ym = y0 + m.foot + Math.floor(m.mw / 2) - 1;                                         // the membrane's middle
      m.yl = m.ym + Math.ceil(m.mw / 2);
      m.tx = 10;                                                                         // the tunnel's mouth, between P and A
      m.yb = tall ? Math.round(m.yl + clamp(fh * 0.25, 60, 110)) : H + 14;                     // the ER is a flat sac: a phone shows its other wall too
      const r = low ? 9 : big ? 18 : 15;                                                    // the bubble that leaves for the Golgi
      m.bud = tall ? { x: Math.round(W * 0.72), y: Math.round(Math.min(m.yb + 22 + r, bot - r - 6)), r, side: 1 } : { x: low ? W - 14 : Math.round(W * 0.885), y: m.ym - (low ? 11 : 20) - r, r, side: -1 };
      m.wait = tall ? [Math.min(W - 16, x0 + 82), y0 + 14] : low ? [170, y0 - 1] : [Math.round(lerp(x0 + 58, m.bud.x - r, 0.46)), y0 + Math.min(17, tun - 5)];
      m.G = low ? [x0 + 48, H + 1] : tall ? [x0 + 16, Math.round(lerp(m.yl, m.yb - 7, 0.58))] : [x0 + 34, Math.min(m.yl + 40, H - (tun < 16 ? 16 : 21))];
      m.gy = low ? 5 : 9;                                                                // from the end of the loose stretch down to the fold's middle. Low: only the top of the fold is in the picture, all of it under the membrane
      m.ll = Math.round(Math.hypot(m.G[0] - 7 - x0 - m.tx, m.G[1] - m.gy - m.yl) * 1.12) + 3;                 // how long the loose stretch is
      m.yc = tall ? Math.max(m.yb + r * 2 + 56, bot - 26) : 9999;                            // and the next sac below
      strand(); bake();
      const p = seatOfHim(); if (!old || him.busy) him.at(p[0], p[1]); else him.at(him.x / old.W * W, him.y / old.H * H);
      S.ribosome.side(tall ? 'bottom' : 'left'); S.mrna.side(tall ? 'top' : 'right'); S.trna.side(tall ? 'bottom' : 'left'); S.chain.side(tall ? 'bottom' : 'left'); S.golgi.side(tall ? 'top' : 'left'); S.me.side(tall ? 'top' : 'right');
    }
    const seatOfHim = () => (m.low ? [24, 81] : m.tall ? [m.W * 0.25, Math.min(m.yb + 48, m.bot - 20)] : [Math.max(24, m.x0 - 100), Math.min(m.y0 + 48, m.ym - 24)]);

    /* the message's way through the picture: straight where its letters can be read, then away into the distance on both sides */
    const flat = [0, 0];
    let ends = null;
    function strand() {
      const { W, x0, y0, tall, low } = m, R0 = x0 + (low ? W : tall ? 66 : Math.min(98, W * 0.3)), L1 = x0 - (low ? W : tall ? 66 : Math.min(88, W * 0.28)), wx = W - R0, lx = L1;
      flat[0] = L1; flat[1] = R0;
      ends = low ? null : [
        A.curve([[L1, y0 - 7], [L1 - lx * 0.32, y0 - 5], [L1 - lx * 0.66, y0 + 6], [L1 - lx * 0.95, y0 + 22], [-12, y0 + 30]]),
        A.curve([[R0, y0 - 7], [R0 + wx * 0.3, y0 - 10], [R0 + wx * 0.62, y0 - 22], [R0 + wx * 0.92, y0 - 38], [W + 14, y0 - 46]])
      ].map(C => Object.assign(C, { D: Object.assign({}, C, { x: C.x.slice(), y: C.y.slice() }) }));
    }

    /* --------------------------------------------------------------- baking */
    let halfUp = null, halfLow = null, land = null, waterA = null, waterB = null, base = null, baseKey = '', zone = null, skinTop = null, skinLow = null, skinNext = null, floor = [], bubble = null;
    /** the membrane's middle, by column: flat under the ribosome, a hill where the bubble buds */
    const myAt = x => { const d = Math.abs(x - m.x0), k = clamp((d - 60) / 50, 0, 1), b = m.bud, q = (x - b.x) / (b.r * 0.95); return m.ym + k * (m.low ? 1 : 2.4) * Math.sin(x * 0.045 + 2) - (m.tall ? 0 : (m.low ? 5 : 9) * Math.exp(-q * q)); };
    const ybAt = x => { const b = m.bud, q = (x - b.x) / (b.r * 0.95); return m.tall ? m.yb + 2.5 * Math.sin(x * 0.05) + 10 * Math.exp(-q * q) : m.yb - (m.low ? 0 : 34 * Math.exp(-x * x / 5200) + 22 * Math.exp(-(m.W - x) * (m.W - x) / 3000)); };
    const ycAt = x => m.yc + 3 * Math.sin(x * 0.04 + 1.5);
    const DIMB = ramp(LN[4], LN[6], RK[0], RK[0], RK[1]);
    function bake() {
      const { W, H, tall, low } = m;
      baseKey = ''; base = new V6.Surface(W, H);
      waterA = A.water(W, H, 'ribosome', { seed: 13, light: [0.62, 0.1], bright: 0.02, crowd: 0 });
      waterB = A.water(W, H, 'ribosome', { seed: 21, light: [0.45, tall ? 0.6 : 0.8], bright: 0.12, crowd: 0, tones: [LN[1], LN[2], LN[4], LN[5], LN[6], RK[0]] });
      m.wa = new V6.Surface(W, H); m.wb = new V6.Surface(W, H);
      zone = new Uint8Array(W * H);
      for (let x = 0; x < W; x++) { const a = Math.round(myAt(x)), b = Math.round(ybAt(x)); for (let y = Math.max(0, a); y < H && y < b; y++) zone[y * W + x] = 1; for (let y = Math.round(ycAt(x)); y < H; y++) zone[y * W + x] = 1; }
      const line = f => { const p = []; for (let x = -12; x <= W + 12; x += 6) p.push([x, f(x)]); return A.curve(p, { sharp: false }); };
      skinTop = line(myAt); skinLow = low ? null : line(ybAt); skinNext = m.yc < H + 8 ? line(ycAt) : null;
      scenery(); halves(); bubble = bubbleArt(m.bud.r);
      const free = (x, y) => zone[(y | 0) * W + (x | 0)] === 0 && Math.abs(x - m.x0) > 40;
      m.crowdA = A.crowd({ W, H, n: Math.round(W * H / 520), seed: 9, r: [1, 2.4], ramp: TONE.ribosome.mote, only: (x, y) => free(x, y) && y < horizon(x) - 2 || (y > m.yb + 10 && zone[(y | 0) * W + (x | 0)] === 0) });
      m.pals = []; const R = rng(41), inLum = (x, y, q) => y > myAt(x) + m.mw / 2 + q + 3 && y < ybAt(x) - m.mw / 2 - q - 2;
      for (let i = 0; i < 400 && m.pals.length < (low ? 3 : W * H / 6500); i++) { const x = R() * W, y = R() * H, q = 4 + R() * 5; if (!inLum(x, y, q) || Math.hypot(x - m.G[0], y - m.G[1]) < 30 + q || Math.abs(x - m.x0 - 14) < 18 + q || m.pals.some(b => Math.hypot(b.x - x, b.y - y) < b.q + q + 9)) continue; const n = m.pals.length; m.pals.push({ x, y, q, ph: n * 2.1, s: A.memo(['pal', n % 5, Math.round(q)].join(), () => A.blob({ r: Math.round(q), n: 4, join: 0.8, seed: 3 + n % 5, ramp: [ramp(LN[4], LN[6], TP.music[0], PL[3], TP.music[1]), ramp(LN[4], LN[6], RK[0], RK[0], RK[1]), ramp(LN[4], TP.research[0], RK[0], TP.research[1], TP.research[1])][n % 3], outline: LN[3], lump: 0.5, dith: 0.4 })) }); }      // the ones that help it fold, and others that have
      m.crowdB = A.crowd({ W, H, n: Math.round(W * H / 620), seed: 29, r: [1, 3], amp: 1.3, ramp: ramp(LN[5], LN[6], RK[0], RK[0], SL[4]), only: (x, y) => zone[(y | 0) * W + (x | 0)] === 1 && y > myAt(x) + m.mw / 2 + 4 && y < ybAt(x) - 11 && Math.hypot(x - m.G[0], y - m.G[1]) > 26 });
    }

    /** the ER's outer face, seen from a little above: it runs back to a horizon, set with other ribosomes that read messages of their own */
    const deepOf = () => (m.low ? 17 : m.big ? 46 : 38);
    const horizon = x => { const q = (x - m.x0) / m.W; return m.ym - m.mw / 2 - deepOf() + 22 * q * q + 1.6 * Math.sin(x * 0.03); };
    const backRibo = (s, k) => { const R = [ramp(PL[2], PL[3], PL[4], PL[5], PL[6]), ramp(PL[1], PL[2], PL[3], PL[4], PL[5]), ramp(LN[5], PL[2], PL[3], PL[3], PL[4])][k]; return A.memo(['br', s, k].join(), () => { const r = s / 2; return A.blob({ parts: [[-r * 0.32, r * 0.22, r * 0.56], [r * 0.34, r * 0.2, r * 0.54], [0, r * 0.4, r * 0.56], [-r * 0.36, -r * 0.62, r * 0.4], [r * 0.1, -r * 0.7, r * 0.42], [r * 0.46, -r * 0.56, r * 0.34]], ramp: R, seed: 4 + s, lump: s > 11 ? 0.5 : 0, join: 0.7, dith: s > 11 ? 0.4 : 0, outline: k > 1 ? LN[3] : k ? PL[0] : INK, pick: (x, y, lv) => (Math.abs(y - Math.ceil(r * 1.12) + r * 0.22) < 0.8 ? R[0] : undefined) }); }); };
    function scenery() {
      const { W, H, low, x0, tall } = m; land = new V6.Surface(W, H);
      /* more of the ER, out of reach */
      const far = (pts, w) => { A.tube(land, pts, { w: w + 2, ramp: [LN[3], LN[3], LN[3]] }); A.tube(land, pts, { w, ramp: DIMB }); const C = A.curve(pts); for (let i = 6; i < C.n; i += 13) for (const s of [-1, 1]) { const q = s * (w / 2 + 1.5) + (i % 2); land.r(Math.round(C.x[i] + C.nx[i] * q), Math.round(C.y[i] + C.ny[i] * q), 2, 2, PL[3]); } };
      if (!low) {
        const T = m.top - 16, Y = -12, w = m.tall ? 5 : 4;
        far([[W * 0.56, Y], [W * 0.7, T + 8], [W * 0.86, T + 2], [W + 12, T + 14]], w); far([[W * 0.62, Y], [W * 0.74, T + 20], [W * 0.88, T + 14], [W + 12, T + 28]], w);
      }
      /* the face: lipid heads in rows that close up toward the horizon */
      const D = deepOf(), FACE = ramp(LN[5], LN[6], RK[0], RK[0], RK[1]);
      for (let x = 0; x < W; x++) {
        const h = horizon(x), y1 = myAt(x) - m.mw / 2;
        for (let y = Math.max(0, Math.round(h)); y < y1; y++) { const v = (y - h) / (y1 - h); land.p(x, y, FACE[clamp(Math.floor(0.9 + v * 3 + (bay(x, y) - 0.5) + (noise(x / 26, y / 9, 99, 6) - 0.5) * 1.8), 0, 4)]); }
        land.p(x, Math.round(h) - 1, LN[3]); land.p(x, Math.round(h), RK[1]); if ((x & 3) < 2) land.p(x, Math.round(h) + 1, RK[1]);
      }
      for (let y = Math.round(myAt(x0) - m.mw / 2) - 3, gap = 5.2, r = 0; gap > 1.6; r++, y -= gap, gap *= 0.86) {
        const f = gap / 5.2, sp = 3 + 4 * f, big = f > 0.62;
        for (let i = -Math.ceil(x0 / sp) - 1; i * sp < W - x0 + 9; i++) { const x = Math.round(x0 + (i + (r & 1) / 2) * sp), h = horizon(x), Y = Math.round(y + (myAt(x) - myAt(x0)) * f + (h - horizon(x0)) * (1 - f)); if (Y < h + 1) continue; land.r(x, Y, big ? 3 : 2, big ? 2 : 1, RK[1]); land.hl(x, Y, big ? 2 : 1, big ? RK[2] : f > 0.4 ? RK[2] : RK[1]); if (big) land.hl(x, Y + 2, 3, LN[6]); }
      }
      /* rings of ribosomes, each on one message */
      floor = [];
      const sets = low ? [[0.13, 0.42, 26, 4, 2.6], [0.87, 0.3, 22, 4, 0.4]] : m.tall ? [[0.09, 0.5, 34, 5, 2.2], [0.93, 0.36, 26, 5, 0.6], [0.4, 0.1, 40, 4, 3.4]] : [[0.05, 0.46, 34, 5, 2.4], [0.27, 0.16, 30, 5, 2.9], [0.74, 0.2, 34, 6, 0.2], [0.99, 0.42, 28, 4, 3.2]];
      sets.forEach(([u, v, rad, n, a0], q) => {
        const pts = [];
        for (let i = 0; i < n; i++) { const a = a0 + i * (4.4 / n), vv = clamp(v + Math.sin(a) * rad / (D * 2.6), 0.04, 0.72), k = 0.5 + vv * 0.75, x = u * W + Math.cos(a) * rad * (0.7 + vv * 0.6), h = horizon(x), y = lerp(h, myAt(x) - m.mw / 2, vv), s = Math.round((low ? 10 : 13) * k + 1); pts.push([x, y - s * 0.44]); floor.push({ x, y: y - s * 0.3, s, k: vv > 0.4 ? 0 : vv > 0.2 ? 1 : 2, ph: q * 3 + i }); }
        const e = pts[0], z = pts[n - 1]; A.tube(land, [[e[0] - 7, e[1] + 3]].concat(pts, [[z[0] + 6, z[1] - 3]]), { w: 1, ramp: ramp(TP.shared[0], TP.shared[1], TP.shared[1], TP.shared[1]) });
      });
      floor = floor.filter(q => q.down !== undefined || (Math.hypot(q.x - m.wait[0], (q.y - m.wait[1] - m.tip * 0.6) * 0.7) > 20 && Math.hypot(q.x - m.bud.x, q.y - m.bud.y) > m.bud.r + 8));
      floor.sort((a, b) => a.y + a.s * 0.4 - b.y - b.s * 0.4);
      if (m.tall) for (let i = 0; i < 6; i++) { const x = (i + 0.4) / 6 * W; if (Math.abs(x - m.bud.x) < m.bud.r + 9) continue; floor.push({ x, y: ybAt(x) + m.mw / 2 + 6, s: 13, k: 0, ph: 40 + i, down: true }); }
      if (m.yc < H) for (let i = 0; i < 5; i++) { const x = (i + 0.3) / 5 * W; floor.push({ x, y: ycAt(x) - m.mw / 2 - 5, s: 14, k: 0, ph: 60 + i, down: null }); }
    }

    /** the bubble, its wall cut so that the finished protein shows */
    function bubbleArt(r) {
      const n = Math.ceil(r) + 1, B = PART.rough;
      const s = A.form(n * 2 + 1, n * 2 + 1, (x, y) => { const d = r * r + r * 0.6 - (x - n) * (x - n) - (y - n) * (y - n); return d < 0 ? -1 : Math.sqrt(d); }, { ramp: B, dith: 0.4, pick(x, y, lv) {
        const d = Math.hypot(x - n, y - n), a = Math.atan2(y - n, x - n), R = ramp(B);
        if (d > r - 1.2) return Math.floor((a + 9) * r / 2.4) & 1 ? R[clamp(lv + 1, 2, 4)] : R[clamp(lv, 1, 3)]; if (d > r - 2.3) return LN[4]; if (d > r - 3.4) return R[clamp(lv, 1, 3)];
        return [LN[3], LN[5], LN[6], RK[0], RK[0]][clamp(lv, 0, 4)];
      } });
      const c = new V6.Surface(s.W + 6, s.H + 6); c.ax = s.ax + 3; c.ay = s.ay + 3;
      const k = Math.round(TAU * (r + 2) / 3.6 / 2) * 2; for (let i = 0; i < k; i++) { const a = i / k * TAU + 0.05, d = r + 1.9 + (i & 1) * 0.4, x = Math.round(c.ax + Math.cos(a) * d - 0.5), y = Math.round(c.ay + Math.sin(a) * d - 0.5), l = Math.cos(a + 2.36) > 0 ? 1 : 0; c.r(x, y, 2, 2, HUE.bone[(i & 1 ? 2 : 3) + l]); }      // the coat it buds in
      c.blit(s, 3, 3);
      const q = r < 12 ? 7 : r < 17 ? 8 : 12; for (let i = q - 1; i >= 0; i--) { const a = i * 2.39996 + 1, d = i ? (r - 6.2) * Math.sqrt((i + 1.5) / (q + 0.5)) : 0; c.spr(A.molecule('amino', r < 12 ? 1 : 2, [0, 1, 4, 5, 3, 2, 0, 6][i % 8]), Math.round(c.ax + Math.cos(a) * d), Math.round(c.ay + Math.sin(a) * d)); }
      for (const [x, y] of [[-0.55, -0.55], [-0.62, -0.42], [-0.42, -0.65]]) c.p(Math.round(c.ax + x * r), Math.round(c.ay + y * r), WHITE);
      return c;
    }

    /* the two halves, cut open. Own px: 0, 0 is the middle letter of the codon in P */
    const LIP = 6, ROOF = -12;                                                             // the row where the large half's walls begin, and the one under the small half's cut face
    /** draws a half from its row y0 to its row y1, with ink where it is cut off */
    const rows = (g, s, x, y, y0, y1) => { for (let j = Math.max(0, y0 + s.ay); j < s.H && j <= y1 + s.ay; j++) for (let i = 0, ink = j === y0 + s.ay || j === y1 + s.ay; i < s.W; i++) { const v = s.buf[j * s.W + i]; if (v) g.p(x - s.ax + i, y - s.ay + j, ink ? DARK : v); } };
    const DARK = col(INK);
    const bend = d => 1.6 * Math.sin(clamp(d / m.tun, 0, 1) * Math.PI);
    function halves() {
      const { tip, foot, low } = m, B = PART.ribosome, k = low ? 0.62 : 1;
      /* how far a point is inside the rooms: the one for the three transfer RNAs, the groove of the message, the tunnel. Less than 0: in the wall */
      const box = (x, y, x0, y0, x1, y1, r) => { const dx = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r, dy = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r; return r - Math.min(Math.max(dx, dy), 0) - Math.hypot(Math.max(dx, 0), Math.max(dy, 0)); };
      const inA = (x, y) => box(x, y, -41, -13, 41, tip + (low ? 3 : 6) - 3 * k * (1 - Math.abs(Math.sin((x + 13) / CP * Math.PI))), 9);
      const inG = (x, y) => box(x, y, -90, -13, 90, 7, 2), inT = (x, y) => (y > tip - 4 ? 5.4 - Math.abs(x - m.tx - bend(y - tip)) : -99);
      const skin = sh => (x, y, lv) => {
        const t = inT(x, y), d = Math.max(inA(x, y), inG(x, y), t);
        if (sh < 40 && y < -10 && Math.abs(x) < 44) return PL[1];
        if (d > 0) {
          if (t > 0 && y > tip + 5) return x < m.tx + bend(y - tip) && t < 1.7 ? PL[0] : PL[1];
          if (inA(x, y) < 0) return PL[1];
          const slot = Math.abs(((x + 13) % CP + CP) % CP - 13);                              // the three places, a little lighter than what is between them
          if (y < 7 || y > tip + 3 || slot > 10.5) return PL[d < 1.7 && x < 0 ? 0 : 1];
          return bay(x + 64, y + 64) < 0.1 + (y - 6) / tip * 0.75 ? PL[2] : PL[1];
        }
        if (d > -1.2) return PL[7]; if (d > -3.2) return PL[bay(x + 64, y + 64) > 0.55 ? 6 : 5];      // the cut
        const q = noise(x / 5.5 + 40, y / 5 + 40, 99, sh), q2 = noise(x / 7 + 10, y / 6 + 70, 99, sh + 3), R = ramp(sh > 40 ? B.slice(1).concat(B[4]) : B);
        if (Math.abs(q - 0.5) < 0.05) return R[clamp(lv - 1, 0, 4)]; if (Math.abs(q2 - 0.5) < 0.035) return R[clamp(lv + 1, 0, 4)];      // its RNA, folded over the surface
        return undefined;
      };
      const y = v => v * foot / 70, z = foot / 70;
      halfLow = caps([
        [-32, y(32), -24, y(44), 21 * z + 3], [32, y(32), 24, y(44), 21 * z + 3], [-14, y(49), 15, y(49), foot - y(49)], [-10, y(24), 10, y(24), 24 * z + 3],
        [-45, y(20), -49, y(8), 8, -2], [-39, -1, 39, -1, 13.5], [-49, y(8), -53, y(1), 6, -1], [45, y(20), 49, y(9), 8, -2], [50, y(8), 55, y(4), 5, -1], [-46, y(33), -46, y(40), 11 * z, -2], [46, y(33), 46, y(40), 11 * z, -2]
      ], { ramp: B, lump: 2.4, seed: 5, dith: 0.5, join: 2, lo: 0.42, pick: skin(31) });
      halfUp = caps([
        [-34, -17, -24, -19, 10.5], [-20, -22, -6, -24, 11, 1], [6, -20, 24, -20, 12], [27, -19, 38, -15, 9.5], [-41, -12, -46, -10, 6, -1], [43, -12, 48, -10, 5.5, -1]
      ], { ramp: B.slice(1).concat(B[4]), lump: 2.4, seed: 8, dith: 0.5, join: 2, lo: 0.36, pick: skin(57) });
      for (let y = -14; y < -8; y++) for (let x = -40; x <= 40; x++) halfUp.buf[(y + halfUp.ay) * halfUp.W + x + halfUp.ax] = col(PL[y < -12 ? 7 : 1]);      // its cut face is one straight edge, also where two of its lumps meet
      /* each half by itself: without the dark of the groove, which is only there between the two */
      const alone = (s, y0, y1) => { const c = new V6.Surface(s.W, s.H); c.ax = s.ax; c.ay = s.ay; rows(c, s, s.ax, s.ay, y0, y1); return c; };
      m.rimLow = A.rim(halfLow, 1); m.rimUp = A.rim(halfUp, 1).filter((v, i, a) => { const j = i & ~1; return a[j + 1] < -13 || Math.abs(a[j]) > 47; }); m.rimCup = A.rim(alone(halfLow, LIP, 999), 1); m.rimCap = A.rim(alone(halfUp, -999, ROOF), 1);
    }

    /* --------------------------------------------------------- the machine
       How it stands. c: how many codons have gone by. tr: the transfer RNAs in it, [codon, dx, dy,
       loaded, paired, other letters]. h: the newest link of the chain, on the transfer RNA of codon h;
       pass: how far the chain has gone over to the next one; free: 1, it has been let go. up: how high
       above the membrane it stands, 0..1; low: the same for the large half alone; open: 0..1.
       off: 0..1, how far the large half alone has drifted off to the left, out of the picture.
       rf: where the release protein is, or null. srp: 0..1, the one that brings it down. old: what goes away.
       w: the one that waits its turn at the right, [its three letters' codon, how far it has come 0..1] */
    const Z = { c: 0, tr: [], h: 0, pass: 0, free: 0, up: 0, low: 0, open: 0, off: 0, rf: null, srp: 0, old: null, far: false, head: null, w: ['CUG', 1] };
    const show = (j, far) => (far && j >= JUMP ? j + OVER : j);
    const set = o => Object.assign(Z, { c: 0, h: 0, pass: 0, free: 0, up: 0, low: 0, open: 0, off: 0, rf: null, srp: 0, old: null, far: false, head: null, w: ['CUG', 1] }, o);
    /** one round, p 0..1: a match comes in at A, the chain goes over, three letters on, the empty one leaves */
    function round(n, p) {
      const inn = part(p, 0, 0.4), step = ease.inOutCubic(part(p, 0.64, 0.8)), out = part(p, 0.84, 1);
      Z.c = n + step; Z.h = n; Z.pass = io(part(p, 0.46, 0.6));
      Z.tr = [[n, ...leave(out), false, out <= 0], [n + 1, ...arrive(inn), true, inn >= 0.98]];
      Z.w = [queue(n + 2), part(p, 0.05, 0.34)];
    }
    const queue = j => { j = show(j, Z.far); return j < LAST ? codonAt(j) : 'CUG'; };
    /** left alone: free at first, and from the eighth link on at the membrane */
    function idle(v) { set({}); const n = Math.floor(v), d = 1 - io(part(v, 7, 7.4)); Z.up = Z.low = d; Z.srp = part(v, 5.2, 6) * (1 - part(v, 7.5, 8)); round(n, v < 7.4 && v >= 7 ? 0 : v >= 7.4 && v < 8 ? (v - 7.4) / 0.6 : v - n); }
    /* the next one goes from its waiting place to A; another takes its place. far: from outside the picture */
    const arrive = (u, far) => { const v = 1 - ease.inOutSine(Math.sqrt(u)), w = waitAt(V6.t); return [v * (far ? m.W + 20 - m.x0 - CP : w[0] - m.x0 - CP), v * (w[1] - m.y0 + Z.up * m.up) + Math.sin(u * Math.PI) * 6]; };
    const waitAt = t => [m.wait[0] + slow(t, 6, 1.3), m.wait[1] + slow(t, 2, 1.6)];
    const leave = u => { const v = u * u; return [-v * (m.tall ? 84 : m.x0 + 10), v * 20 * (m.low ? 0.4 : 1) + Math.sin(u * Math.PI) * 6]; };

    function trna(g, c, x, y, load, paired, on, bare) {
      const s = trnaArt(m.L); x = Math.round(x); y = Math.round(y);
      const ball = load >= 0 ? A.molecule('amino', 2, load) : null;
      if (on) { g.ring(s, x, y + 13, CREAM); for (let i = 0; i < 3; i++) g.ring(A.letterArt('A', 2, true), x + (i - 1) * 8, y + 13, CREAM); if (ball) g.ring(ball, x - 3, y + m.tip - 1, CREAM); }
      if (ball) g.spr(ball, x - 3, y + m.tip - 1);
      g.spr(s, x, y + 13);
      for (let i = 0; i < 3; i++) g.spr(A.letterArt(A.rna(c[i]), 2, true), x + (i - 1) * 8, y + 13);
      if (paired) for (let i = 0; i < 3; i++) { const n = c[i] === 'G' || c[i] === 'C' ? 3 : 2, X = x + (i - 1) * 8; for (let b = 0; b < n; b++) g.p(X + (n === 3 ? (b - 1) * 2 : b * 4 - 2), y + 6, WHITE); }      // two hydrogen bonds or three
    }

    /* ----------------------------------------------------------- the chain */
    const L0 = 2.4, LINK = 6, BOND = [col(PL[4]), col(PL[6])];
    /** where a link is that has `age` links in front of it; ax, ay: where the newest one hangs */
    function link(age, ax, ay, id, out) {
      const Tx = m.x0 + m.tx, Ty = m.y0 - Z.low * m.up + m.tip + 5;
      if (age < L0) { const s = Math.max(0, age / L0), cx = lerp(ax, Tx, 0.75), cy = ay + 2, a = (1 - s) * (1 - s), b = 2 * s * (1 - s), c = s * s; out[0] = a * ax + b * cx + c * Tx; out[1] = a * ay + b * cy + c * Ty; return out; }
      const d = (age - L0) * LINK, Lt = m.yl - (m.y0 + m.tip + 5) + 2;
      if (Z.low > 0.02 && d > m.tun - 2) { const q = d - m.tun + 2, w = Math.min(1, Z.low * 1.2); loose(Math.max(0, d - Lt), id, out); const fx2 = Tx + bend(9) + 2 + q * 0.95, fy = Ty + m.tun - 1 + Math.min(4, q * 0.3) + 1.5 * Math.sin(q * 0.35 + V6.t * 2); if (d < Lt) { out[0] = Tx; out[1] = Ty + d; } out[0] = lerp(out[0], fx2, w); out[1] = lerp(out[1], fy, w); return out; }      // not at the membrane yet: it comes out between the two
      if (d < Lt) { out[0] = Tx + bend(d + 5); out[1] = Ty + d; return out; }
      return loose(d - Lt, id, out);
    }
    /** in the ER: a loose stretch, then it folds up, each link in its own place */
    let knot = 0;                                                                         // how far the link asked for last is in the fold, 0..1
    function loose(q, id, out) {
      const t = V6.t, X0 = m.x0 + m.tx, Y0 = m.yl + 2, n = m.ll, u = Math.min(1, q / n), G = m.G, f = fx && fx.k === 'chain' ? fx.fold : 1;
      const bx = lerp(X0, G[0] - 7, io(u)) + Math.sin(u * 5.2 + t * 0.8) * 5 * Math.sin(u * Math.PI) + (m.low ? 0 : 8 * Math.sin(u * Math.PI)), by = lerp(Y0, G[1] - m.gy, u) + Math.sin(u * 7 - t * 0.7) * (m.low ? 0.7 : 2) * Math.min(1, u * 1.6);
      if (q <= n) { out[0] = bx; out[1] = by; knot = 0; return out; }
      const v = io(part(q, n, n + 16)), k = ((id % 20) + 20) % 20, a = k * 2.39996 + 0.12 * Math.sin(t * 0.6), r = 3.15 * Math.sqrt(k + 0.2);
      let gx = Math.cos(a) * r, gy = Math.sin(a) * r * (m.low ? 0.45 : 0.92);
      knot = v * f;
      if (f < 1) {                                                                        // pulled out: along, round a bend and back, its links as far from each other as anywhere else
        const w = q - n, b = 7, e = m.low ? 34 : 24, L1 = e + 7, L2 = L1 + Math.PI * b, a = (w - L1) / b, wx = w < L1 ? w - 7 : w < L2 ? e + b * Math.sin(a) : e - (w - L2), wy = -m.gy + (w < L1 ? 0 : w < L2 ? b * (1 - Math.cos(a)) : b * 2) + (m.low ? 0.8 : 2.4) * Math.sin(w * 0.11 - t * 2.4) * Math.min(1, w / 20);
        gx = lerp(wx, gx, f); gy = lerp(wy, gy, f);
      }
      out[0] = lerp(bx, G[0] + slow(t, 3, 1.6) + gx, v); out[1] = lerp(by, G[1] + slow(t, 5, 1.2) + gy, v); return out;
    }
    const pa = [0, 0], pb = [0, 0], CX = new Int16Array(48), CY = new Int16Array(48), KNOT = new Float32Array(48);
    function chain(g, q, ox, oy) {
      const y = m.y0 - q.up * m.up + m.tip - 1, xOf = j => m.x0 + (j - q.c) * CP - 3, h = q.h, p = q.pass, n = Math.min(h + 1, 46), more = q.free * 21;
      const low = Z.low; Z.low = q.low;
      const folded = clamp(h + more - (L0 * LINK + m.yl - m.y0 - m.tip - 3 + m.ll + 12) / LINK, 0, 20), f0 = fx && fx.k === 'chain' ? fx.fold : 1;
      if (folded > 3 && f0 > 0.9 && q.low < 0.5) { const r = Math.round(3.15 * Math.sqrt(folded)) - 1; g.ell(Math.round(m.G[0] + slow(V6.t, 3, 1.6) + (ox || 0)), Math.round(m.G[1] + slow(V6.t, 5, 1.2)), r, Math.round(r * (m.low ? 0.45 : 0.92)), PL[1]); }
      for (let i = n - 1; i >= 0; i--) {
        const id = h - i; knot = 0; link(i + more, xOf(h), y, id, pa);
        if (p > 0) { link(i + 1 + more, xOf(h + 1), y, id, pb); pa[0] = lerp(pa[0], pb[0], p); pa[1] = lerp(pa[1], pb[1], p) - (i < 2 && !more ? Math.sin(p * Math.PI) * (4 - i * 2) : 0); }
        CX[i] = Math.round(pa[0] + (ox || 0)); CY[i] = Math.round(pa[1] + (oy || 0)); KNOT[i] = knot;
      }
      const art = i => A.molecule('amino', 2, beadOf(show(h - i, q.far)));
      if (S.chain.on && !ox) for (let i = n - 1; i >= 0; i--) g.ring(art(i), CX[i], CY[i], CREAM);
      for (let i = n - 1; i > 0; i--) if (KNOT[i] < 0.94 && Math.abs(CX[i] - CX[i - 1]) + Math.abs(CY[i] - CY[i - 1]) > 6) for (const d of [1, 0]) g.line(CX[i], CY[i] + d, CX[i - 1], CY[i - 1] + d, d ? BOND[0] : BOND[1]);      // what holds them together, where it shows
      for (let i = n - 1; i >= 0; i--) g.spr(art(i), CX[i], CY[i]);
      Z.low = low;
    }

    /* --------------------------------------------------------- the message */
    const midTile = ch => A.memo('mt' + ch, () => V6.outlined(A.letterArt(ch, 1), INK));
    const bob = (x, t) => { const d = Math.abs(x - m.x0); return d < 62 ? 0 : Math.round((1 - Math.exp(-(d - 62) / 30)) * 1.7 * Math.sin(x * 0.05 - t * 1.1) + whip(x, t)); };
    const whip = (x, t) => (fx && fx.k === 'me' && x < m.x0 ? fx.whip * clamp((m.x0 - 62 - x) / 24, 0, 1) * Math.sin(x * 0.07 + fx.t * 9) : 0);
    /** the row of the message at column x of its left part */
    const strandY = x => { const y = m.y0 - Z.up * m.up; if (x >= flat[0] || !ends) return y + bob(Math.round(x), V6.t); const D = ends[0].D; for (let i = 0; i < D.n; i++) if (D.x[i] <= x) return D.y[i] + 7; return y; };
    /** its letters from px xa to xb of the straight part, and on along the ends; c: where it stands; first: no letters before this one */
    function message(g, c, far, t, xa, xb, first, near) {
      const { x0 } = m, y = m.y0 - Z.up * m.up, on = S.mrna.on, w3 = (x, v) => { g.p(x, y - 8 + v, HUE.rose[4]); g.p(x, y - 7 + v, HUE.rose[3]); g.p(x, y - 6 + v, HUE.rose[2]); };
      const F0 = Math.max(flat[0], xa), F1 = Math.min(flat[1], xb);
      for (let e = 0; e < 2 && ends && !near; e++) {                                                  // far off: smaller, and behind everything
        const C = ends[e], D = C.D, sg = e ? 1 : -1; if (e ? xb < flat[1] : xa > flat[0]) continue;
        for (let i = 0; i < C.n; i++) { const d = Math.min(1, i / 30), q = d * 1.8 * Math.sin(i * 0.035 - t * 1.1 * sg) + (e ? 0 : whip(flat[0], t) * (1 - i / C.n)); D.x[i] = C.x[i] + C.nx[i] * q; D.y[i] = C.y[i] + C.ny[i] * q - Z.up * m.up * (1 - i / C.n) + (i < 1 ? bob(flat[e], t) : 0); }
        const M = Math.min(C.len, 44); A.tube(g, D, { w: 1, from: M, ramp: HUE.rose.slice(0, 4) }); A.tube(g, D, { w: 2, to: M + 1, ramp: HUE.rose.slice(0, 5), ink: INK });
        const edge = (flat[e] - x0) / CP + c, n0 = e ? Math.ceil(edge * 3 + 1) : Math.floor(edge * 3 + 1);
        for (let k = 0; k < 90; k++) {
          const i = n0 + k * sg, j = Math.floor(i / 3), X = x0 + (j - c) * CP + (i - j * 3 - 1) * 8, q = (X - flat[e]) * sg; if (q < 0) continue; if (first !== undefined && i < first) break;
          const s = q * 0.62 < M ? q * 0.62 : M + (q - M / 0.62) * 0.4; if (s > C.len - 1) break;
          const ch = letterAt(show(j, far) * 3 + i - j * 3), a = Math.round(s / D.step), px = Math.round(D.x[a]), py = Math.round(D.y[a]);
          if (s < M) g.spr(midTile(ch), px, py + 5); else g.spr(A.letterArt(ch, 1), px, py + 3);
        }
      }
      if (!near) return;
      if (on) for (let x = Math.max(0, F0); x < Math.min(m.W, F1); x++) { const v = bob(x, t); g.p(x, y - 10 + v, CREAM); if (Math.abs(x - x0) > 50) g.p(x, y + 6 + v, CREAM); }
      for (let x = Math.max(0, Math.round(F0)); x < Math.min(m.W, F1); x++) { const v = bob(x, t); g.p(x, y - 9 + v, INK); w3(x, v); }
      const i0 = Math.floor((c + (F0 - x0) / CP) * 3) - 1, i1 = Math.ceil((c + (F1 - x0) / CP) * 3) + 3;
      for (let i = i0; i <= i1; i++) { const j = Math.floor(i / 3), x = Math.round(x0 + (j - c) * CP + (i - j * 3 - 1) * 8); if (x < F0 - 2 || x > F1 + 2 || (first !== undefined && i < first)) continue; g.spr(A.letterArt(letterAt(show(j, far) * 3 + i - j * 3), 2, false), x, y + bob(x, t)); }
    }

    /* ----------------------------------------------------------- the steps */
    let Z0 = null;
    const keep = () => { Z0 = Object.assign({}, Z, { tr: Z.tr.map(q => q.slice()), old: null }); };
    /* what was here goes, the large half too; the small half alone takes the new message and the first transfer RNA, and finds AUG; then a large half comes and closes */
    const begins = (u, next) => {
      const o = Z0, go = part(u, 0, 0.36), slide = ease.inOutCubic(part(u, 0.12, 0.66)), n = 8 + (m.W + 26 - m.x0) / CP;
      const shut = part(u, 0.83, 0.88), kick = Math.sin(part(u, 0.88, 1) * Math.PI) * 0.16;
      set({ c: -n * (1 - slide), h: 0, up: lerp(o ? o.up : 0, 1, io(part(u, 0, 0.2))), low: u < 0.6 ? (o ? o.low : 0) * (1 - io(part(u, 0, 0.2))) : ease.inQuad(shut), open: (o ? o.open : 0) * (1 - io(part(u, 0, 0.12))) + kick, off: u < 0.6 ? lerp(o ? o.off : 0, 1, ease.inQuad(part(u, 0.14, 0.4))) : 1 - ease.inOutSine(part(u, 0.6, 0.82)) });
      const inn = part(u, 0.36, 0.64); Z.head = [inn > 0 ? 1 : 0, lerp(-m.x0 - 18, 0, ease.outCubic(inn)), lerp(m.low ? 10 : 34, 0, ease.outCubic(inn))];
      const w = part(u, 0.02, 0.3); Z.w = w < 1 && o ? [o.w[0], o.w[1] * (1 - ease.inQuad(w))] : [codonAt(next), ease.outCubic(part(u, 0.4, 0.75))];
      Z.tr = Z.head[0] ? [[Z.c, Z.head[1], Z.head[2], true, u > 0.67, codonAt(0)]] : [];
      if (o && slide < 1) Z.old = Object.assign({}, o, { go, slide, c: o.c + slide * n, c0: o.c });
    };
    const STEPS = [
      { d: 3, start() { idleT = 0; }, at: u => begins(u, V6.motion ? 3 : 1), end() { Z0 = null; if (V6.motion) him.wobble(0.5); } },
      { d: 2.8, at(u) {                                                                      // the one that waited does not match: it is let go, out of the picture. Then the right one comes in, by the same way, so they never meet
        set({ up: 1, low: 1 }); const a = part(u, 0, 0.2), b = part(u, 0.3, 0.47), c = part(u, 0.47, 0.87), q = b ? arrive(1 - b, true) : arrive(a);
        Z.tr = [[0, 0, 0, false, true]];
        if (b < 1) Z.tr.push([1, q[0] + (u > 0.2 && u < 0.3 ? Math.sin(u * 200) * 1.3 : 0), q[1] + 5 * a, true, false, codonAt(3)]);
        if (c > 0) Z.tr.push([1, ...arrive(c, true), true, c >= 0.99]);
        Z.w = [codonAt(2), ease.outCubic(part(u, 0.62, 0.9))];
      } },
      { d: 1.8, at(u) { set({ up: 1, low: 1, pass: ease.inOutCubic(part(u, 0.24, 0.72)) }); Z.tr = [[0, u < 0.24 ? Math.round(Math.sin(u * 90) * 0.6) : 0, 0, false, true], [1, 0, 0, true, true]]; Z.w = [codonAt(2), 1]; } },
      { d: 2.2, at(u) { const s = ease.inOutCubic(part(u, 0.14, 0.5)), o = part(u, 0.6, 1); set({ up: 1, low: 1, c: s, pass: 1, open: u < 0.14 ? 0.12 * Math.sin(part(u, 0, 0.14) * Math.PI) : 0 }); Z.tr = [[0, ...leave(o), false, o <= 0], [1, 0, 0, true, true]]; if (o >= 1) { Z.tr.shift(); set({ up: 1, low: 1, c: 1, h: 1, tr: Z.tr }); } Z.w = [codonAt(2), 1]; } },
      { d: 5.4, at(u) {
        const v = u < 0.24 ? 1 + 6 * (part(u, 0, 0.24) * 0.5 + 0.5 * io(part(u, 0, 0.24))) : u < 0.33 ? 7 : 7 + 17 * io(part(u, 0.33, 0.7)), n = Math.min(24, Math.floor(v)), end = part(u, 0.7, 1), d = 1 - io(part(u, 0.24, 0.32));
        set({ far: true }); round(n, Math.min(0.999, v - n)); Z.far = true; Z.up = Z.low = d; Z.srp = part(u, 0.16, 0.22) * (1 - part(u, 0.33, 0.39));
        if (end <= 0) return;
        const rf = part(end, 0, 0.3), a = arrive(rf, true), go = part(end, 0.4, 0.85), off = io(part(end, 0.72, 0.95));
        Z.tr = [[24, 0, 0, false, true]]; Z.rf = [CP + a[0], a[1]]; Z.free = ease.inOutCubic(go); Z.open = off * 0.8;
      } }
    ];
    const R = A.run(STEPS, { spot: S.ribosome, words: W0.ribosome.steps, rest: { title: W0.ribosome.title, line: W0.ribosome.line, act: W0.ribosome.act }, reset() { keep(); } });

    /* ------------------------------------------------------------- effects */
    const FX = {
      /* it is read: each codon in turn, and what it stands for */
      mrna: { d: 3.6, still: 0.6, draw(g, u) {
        const a = Math.ceil((Math.max(14, flat[0]) - m.x0) / CP + Z.c), b = Math.floor((Math.min(m.W - 14, flat[1]) - m.x0) / CP + Z.c), n = b - a + 1, y = m.y0 - Z.up * m.up;
        for (let j = a; j <= b; j++) {
          const q = part(u, 0.04 + (j - a) / n * 0.62, 0.12 + (j - a) / n * 0.62), off = part(u, 0.86, 1), x = Math.round(m.x0 + (j - Z.c) * CP), v = bob(x, V6.t); if (q <= 0) continue;
          const c = [0, 1, 2].map(i => letterAt(show(j, Z.far) * 3 + i)).join(''), aa = j < 0 || show(j, Z.far) >= LAST ? null : amino(c), h = Math.round((m.low ? 8 : 13) * ease.outBack(q) * (1 - off * off));
          if (q < 1 || (j === b && u < 0.8)) { g.box(x - 13, y - 5 + v, 27, 12, WHITE, true); }
          if (!aa || off >= 1) continue;
          for (let i = 5; i < h; i += 2) g.p(x, y - 9 + v - i + 4, WHITE);
          g.spr(A.molecule('amino', 2, LOOK[aa]), x, y - 10 + v - h);
        }
      } },
      /* an empty one comes, is held by its enzyme, and gets the amino acid that goes with its letters */
      trna: { d: 3.4, still: 0.66, draw() {} },
      /* let loose, then it folds up again, tighter */
      chain: { d: 3, still: 0.8, start() { fx.fold = 1; }, at(u) { fx.fold = u < 0.24 ? 1 - ease.inOutSine(u / 0.24) : u < 0.4 ? 0 : ease.outBack(part(u, 0.4, 0.78)); }, draw(g, u) { const q = part(u, 0.72, 0.9); if (q > 0 && q < 1) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4, r = 18 + q * 9; spark(g, m.G[0] + Math.cos(a) * r, m.G[1] + Math.sin(a) * r * (m.low ? 0.4 : 1), 1); } } },
      /* he takes hold of the message and is pulled along by it */
      me: { d: 4, still: 0.6, start() {
        fx.whip = 0; fx.home = [him.x, him.y]; fx.x = m.low ? 48 : m.x0 - 70; fx.on = false; const x = fx.x, y = m.y0 + 15; him.speed = Math.max(46, Math.hypot(x - him.x, y - him.y) / 0.8);
        him.goTo(x, y, () => { if (!fx || fx.k !== 'me') return; fx.on = true; fx.c = Z.c; him.hold(() => { const q = Math.max(m.low ? 46 : 20, x - (V6.motion ? Math.max(0, Z.c - fx.c) * CP : 0)); return [q, strandY(q) + 15]; }, 'hold'); });
      }, at() { haste = fx.on && R.i < 0 ? 3 : 1; fx.whip += ((fx.on ? 3 : 0) - fx.whip) * 0.08; }, end(f) { haste = 1; him.let(); him.goTo(f.home[0], f.home[1], () => { him.speed = 46; }); if (V6.motion && f.on) him.act('cheer', 0.8); }, draw() {} }
    };
    function begin(k) {
      if (fx && fx.k === k && V6.motion && fx.t < fx.def.d * 0.35) return;                       // a double click is one click
      const again = !V6.motion && fx && fx.k === k; stop(); if (again) return;                   // motion off: one click shows it, the next puts it back
      swap = 0; if (k === 'trna' && R.i < 0 && Z.w[1] < 1) cyc = Math.floor(cyc) + Math.max(cyc % 1, 0.34);
      const def = FX[k]; fx = { k, def, t: 0, u: 0, fold: 1, whip: 0 };
      if (def.start) def.start();
      api.play('ribosome.' + k);
      if (!V6.motion) { fx.u = def.still; if (def.at) def.at(fx.u); }
    }
    function stop() { if (!fx) return; const f = fx; fx = null; if (f.def.end) f.def.end(f); }
    function think(dt) {
      if (was !== V6.motion) { was = V6.motion; stop(); wake = null; }
      R.update(dt);
      /* nobody clicks: it goes on reading by itself, from where it stands */
      if (R.i >= 0 && !R.on && V6.motion) { idleT = S.ribosome.on ? 0 : idleT + dt; if (idleT > 14) { const i = R.i; R.reset(); if (i === 4) wake = { t: 0 }; else { cyc = [0, 0.42, 0.61, 1][i]; swap = i ? 0 : 1; } } }
      if (wake) { wake.t += dt; begins(Math.min(1, wake.t / 3), 1); if (wake.t >= 3) { wake = null; Z0 = null; cyc = 0; } }
      else if (R.i < 0) { if (V6.motion && !swap) { const c = cyc + dt / 5 * haste; cyc = fx && fx.k !== 'me' ? Math.max(cyc, Math.min(c, Math.floor(cyc) + 0.98)) : c; } if (cyc >= LAST - 1) { keep(); wake = { t: 0 }; } else idle(V6.motion ? cyc : 27.46);
        if (swap && Z.w) { swap = V6.motion ? Math.max(0, swap - dt / 1.4) : 0; Z.tr.length = 1; Z.w = swap > 0.5 ? [codonAt(3), 1 - ease.inQuad(2 - swap * 2)] : [codonAt(1), 1 - swap * 2]; } }      // the one that would not match goes, the right one takes its place
      if (!fx) return;
      if (!V6.motion) { fx.u = fx.def.still; return; }
      fx.t += dt; fx.u = Math.min(1, fx.t / fx.def.d);
      if (fx.def.at) fx.def.at(fx.u);
      if (fx.t >= fx.def.d) stop();
    }

    /* ------------------------------------------------------------- the frame */
    function ground(t) {
      const key = Math.floor(t * 3) + ',' + Math.floor(t); if (key === baseKey) return; baseKey = key;
      waterA.draw(m.wa, t); waterB.draw(m.wb, t * 0.6);
      const o = base.buf, a = m.wa.buf, b = m.wb.buf, l = land.buf; for (let i = 0; i < o.length; i++) o[i] = zone[i] ? b[i] : l[i] || a[i];
    }
    const mates = [[0.07, 'violet', 5], [0.2, 'teal', 4.4], [0.33, 'rose', 5], [0.67, 'green', 4.6], [0.77, 'violet', 5], [0.97, 'teal', 5]];
    function skins(g, t) {
      const o = { w: m.mw, ramp: PART.rough, tail: ramp(RK[0], LN[5], LN[4]), shift: t * 1.5 }, ch = m.x0 + m.tx + 12;
      A.sheet(g, skinTop, o); if (skinLow) A.sheet(g, skinLow, Object.assign({}, o, { shift: -t * 1.2 })); if (skinNext) A.sheet(g, skinNext, o);
      mates.forEach(([u, h, r], i) => { const x = u * m.W + slow(t, i * 2, 2), k = m.low ? 0.7 : 1; if (Math.abs(x - m.bud.x) < m.bud.r + 4 && !m.tall) return; const s = A.memo(['mate', h, r * k].join(), () => caps([[0, -5 * k, 0, 5 * k, r * k * 0.8], [-1, -7 * k, 2, -7 * k, r * k * 0.72, 1], [0, 7 * k, 0, 8 * k, r * k * 0.6]], { ramp: HUE[h].slice(0, 5), lump: 1, dith: 0.2, seed: i + 2 })); g.spr(s, Math.round(x), Math.round(myAt(x))); if (m.tall && Math.abs(m.W - x - m.bud.x) > m.bud.r + 8) g.spr(s, Math.round(m.W - x), Math.round(ybAt(m.W - x))); });
      /* the channel the chain goes through */
      const s = A.memo('sec' + m.mw, () => { const k = m.mw / 13; return caps([[-7.5, -6 * k, -7.5, 6 * k, 4.4], [7.5, -6 * k, 7.5, 6 * k, 4.4], [-8, 7 * k, -6, 8 * k, 3], [8, 7 * k, 6, 8 * k, 3]], { ramp: HUE.violet.slice(1), lump: 1, dith: 0.3, seed: 3, pick: x => (Math.abs(x) < 4 ? PL[1] : undefined) }); });
      g.r(ch - 14, m.ym - (m.mw >> 1), 9, m.mw, PL[1]); g.spr(s, ch - 10, m.ym);
    }
    const halfY = up => m.y0 - (up ? Z.up + Z.open * (m.low ? 6 : 9) / m.up : Z.low) * m.up;
    /** how far the two are from each other, 0..1: the dark between them goes as they part, so that neither carries it away */
    const apart = () => part((halfY(false) - halfY(true)) / m.up, 0.34, 0.9);
    function halvesAt(g, up) {
      const y = Math.round(halfY(up)), s = up ? halfUp : halfLow, x = up ? m.x0 : lowX(), k = apart(), lift = up ? part(Z.open, 0.2, 0.5) : k;      // the small one keeps the message in its own, unless it lifts off that too
      if (!up && S.ribosome.on) A.drawRim(g, Z.open > 0.5 ? m.rimCap : m.rimUp, m.x0, halfY(true), CREAM);            // before both of them, so that it does not show in the groove
      if (x < -70) return;
      if (!up && S.ribosome.on) A.drawRim(g, k ? m.rimCup : m.rimLow, x, y, CREAM);
      if (!lift) g.spr(s, x, y); else if (up) rows(g, s, x, y, -999, Math.round(lerp(-7, ROOF, lift))); else rows(g, s, x, y, Math.round(lerp(-16, LIP, lift)), 999);
    }
    const lowX = () => Math.round(m.x0 - Z.off * (m.x0 + 72));                                 // the large half's middle
    const helper = () => A.memo('rf' + m.L, () => { const k = m.L / 24; return caps([[-6, 13, 6, 13, 5], [0, 16, 2, 14 + 14 * k, 5.5], [6, 14 + 14 * k, 4, 13 + 20 * k, 6], [2, 14 + 21 * k, -2, 14 + 26 * k, 3.6], [-8, 16, -8, 17, 3.5]], { ramp: HUE.blue.slice(1), lump: 1.2, seed: 6, dith: 0.3 }); });
    const guide = () => A.memo('srp', () => caps([[-12, -4, -2, -1, 4], [0, -1, 9, 3, 5], [10, 4, 13, 9, 4]], { ramp: HUE.teal.slice(1), lump: 1.6, seed: 9, dith: 0.4 }));
    function scene(g, t) {
      const { x0, y0 } = m, yS = y0 - Z.up * m.up, old = Z.old;
      ground(t); g.buf.set(base.buf);
      m.crowdA.draw(g, t); m.crowdB.draw(g, t); for (const q of m.pals) g.spr(q.s, Math.round(q.x + slow(t, q.ph, 1.8)), Math.round(q.y + slow(t, q.ph + 2, 1.3)));
      for (const q of floor) { const s = backRibo(q.s, q.k), x = Math.round(q.x + slow(t, q.ph, 0.9)), y = Math.round(q.y); if (q.down) { for (let j = 0; j < s.H; j++) for (let i = 0; i < s.W; i++) { const v = s.buf[(s.H - 1 - j) * s.W + i]; if (v) g.p(x - s.ax + i, y - s.ay + j, v); } } else g.spr(s, x, y); }
      const letters = near => { if (old && old.slide < 1) message(g, old.c, old.far, t, -99, x0 + (-8 - Z.c) * CP - 20, undefined, near); message(g, Z.c, Z.far, t, old ? x0 + (-8 - Z.c) * CP - 14 : -99, 9999, old ? -24 : undefined, near); };
      letters(false);
      skins(g, t);
      halvesAt(g, false); halvesAt(g, true);
      letters(true);
      const wide = m.tall ? 1.4 : 1;                                                      // so that they are out of the picture when they are gone
      if (old && old.go < 1) for (const q of old.tr) { const l = leave(old.go), s = q[0] - old.c0 > 0.5 ? -1 : 1; trna(g, q[5] || codonAt(show(q[0], old.far) % LAST), x0 + (q[0] - old.c0) * CP + q[1] + l[0] * s * wide, y0 - old.up * m.up + q[2] + l[1] + old.go * 12, q[3] && !old.free ? beadOf(show(q[0], old.far)) : -1, false); }
      for (const q of Z.tr) { const c = q[5] || codonAt(show(q[0], Z.far)); trna(g, c, x0 + (q[0] - Z.c) * CP + q[1], yS + q[2], q[3] ? LOOK[amino(c)] : -1, q[4]); }
      if (old && old.go < 1 && old.rf) { const l = leave(old.go); g.spr(helper(), Math.round(x0 + old.rf[0] - l[0] * wide), Math.round(y0 - old.up * m.up + old.rf[1] + l[1])); }
      if (Z.rf) g.spr(helper(), Math.round(x0 + Z.rf[0]), Math.round(yS + Z.rf[1]));
      if (old && old.go < 1) { const f = old.go; chain(g, Object.assign({}, old, { free: Math.max(old.free, ease.inOutSine(Math.min(1, f * 2.2))) }), (m.W - m.G[0] + 30) * ease.inQuad(part(f, 0.35, 1)) + 0.01, 0); }
      if (!old || Z.head) if (!(Z.head && !Z.head[0])) { if (Z.head && (Z.head[1] || Z.head[2])) g.spr(A.molecule('amino', 2, beadOf(0)), Math.round(x0 + Z.head[1] - 3), Math.round(yS + Z.head[2] + m.tip - 1)); else chain(g, Z); }
      if (Z.srp > 0) g.spr(guide(), Math.round(x0 - 16 - 60 * (1 - ease.outCubic(Z.srp))), Math.round(m.ym - m.mw / 2 - Z.low * m.up * 0.5 - 2 - 16 * (1 - Z.srp)));
    }
    function budAt(t) { return [m.bud.x + Math.round(slow(t, 1, 0.9)), m.bud.y + Math.round(slow(t, 4, 0.8))]; }
    function leaving(g, t) {
      const b = budAt(t), r = m.bud.r, s = m.bud.side, y1 = s < 0 ? myAt(b[0]) - m.mw / 2 : ybAt(b[0]) + m.mw / 2;
      for (let y = Math.round(b[1] - s * r); s < 0 ? y <= y1 : y >= y1; y -= s) { const w = 3; g.r(b[0] - w - 1, y, w * 2 + 3, 1, INK); g.p(b[0] - w, y, PART.rough[3]); g.p(b[0] + w, y, PART.rough[2]); g.r(b[0] - w + 1, y, w * 2 - 1, 1, LN[5]); }      // the neck it still hangs by
      ringed(g, bubble, b[0], b[1], S.golgi.on);
    }
    function waiting(g, t) {
      const w = waitAt(t), q = Z.w, f = fx && fx.k === 'trna' ? fx.u : -1, v = 1 - ease.outCubic(q[1]), x = w[0] + v * (m.W + 20 - m.wait[0]), y = w[1] + v * 8;
      if (f < 0) { if (q[1] > 0) trna(g, q[0], x, y, LOOK[amino(q[0])], false, S.trna.on); return; }
      const out = part(f, 0, 0.2), inn = ease.outCubic(part(f, 0.16, 0.42)), come = ease.inOutCubic(part(f, 0.4, 0.62)), off = ease.inQuad(part(f, 0.76, 1)), far = m.W + 24 - w[0], kick = f > 0.62 && f < 0.7 ? 1 : 0;
      if (out < 1 && q[1] > 0) trna(g, q[0], x + out * out * far, y - out * 10, LOOK[amino(q[0])], false, false);
      if (inn <= 0) return;
      const X = w[0] + (1 - inn) * far, Y = w[1] + (1 - inn) * 10 + kick, tip = [X - 3, Y + m.tip - 1], full = f >= 0.62, c = Z.w[0];
      if (off < 1) g.spr(enzyme(), Math.round(X + off * far), Math.round(Y + m.tip - 8 + off * 14));
      if (!full) { const a = [lerp(m.W + 12, tip[0] + 1, come), lerp(tip[1] + 2, tip[1], come) - Math.sin(come * Math.PI) * 5]; A.mol(g, 'amino', a[0], a[1], 2, { i: LOOK[amino(c)] }); }
      trna(g, c, X, Y, full ? LOOK[amino(c)] : -1, false, S.trna.on);
      const ph = part(f, 0.62, 0.8); A.mol(g, ph > 0 ? 'adp' : 'atp', X + 15 + (1 - inn) * 9 + ph * 20, Y + m.tip + 4 - ph * 10, 1); if (ph > 0 && ph < 1) { A.mol(g, 'phosphate', X + 10 + ph * 9, Y + m.tip + 8 + ph * 6, 1); spark(g, tip[0], tip[1], 6 + Math.round(ph * 4)); }      // paid for with ATP
    }
    /** what loads them: one kind for each amino acid */
    const enzyme = () => A.memo('syn' + m.low, () => { const k = m.low ? 0.6 : 1; return caps([[4 * k, -9 * k, 11 * k, -4 * k, 7 * k], [12 * k, 2 * k, 10 * k, 6 * k, 8 * k], [-1 * k, 9 * k, 6 * k, 10 * k, 6 * k], [-9 * k, 6 * k, -7 * k, 9 * k, 4.5 * k]], { ramp: HUE.violet.slice(0, 5), lump: 2, seed: 12, dith: 0.4 }); });

    function frame(g, t, dt) {
      think(dt); him.update(dt, t);
      scene(g, t);
      leaving(g, t); waiting(g, t);
      if (fx) fx.def.draw(g, fx.u);
      him.draw(g, { outline: S.me.on ? CREAM : null });
      way.draw(g, t);
      seat(t); H.frame();
    }
    function seat(t) {
      const { x0, y0 } = m, w = waitAt(t), b = budAt(t);
      S.ribosome.seat(x0, y0 + Math.round((m.foot - 30) / 2), 104, m.foot + 22);
      const fx1 = m.low ? m.W - 34 : Math.round((x0 + 62 + flat[1]) / 2); S.mrna.seat(fx1, y0 - 2 + bob(fx1, t), 30, 16);
      S.trna.seat(Math.round(w[0]), Math.round(w[1] + 8 + (m.tip) / 2), 28, m.tip - 2);
      S.chain.seat(m.G[0], Math.min(m.G[1], m.H - 8), m.low ? 34 : 36, m.low ? 13 : 34);
      S.golgi.seat(b[0], b[1], m.bud.r * 2 + 5, m.bud.r * 2 + 5);
      const q = him.box(); S.me.seat(q.x, q.y, q.w, q.h, !him.hidden);
    }
    const H = A.shapes(api, [
      { S: S.golgi, has: (x, y) => { const b = budAt(V6.t); return Math.hypot(x - b[0], y - b[1]) <= m.bud.r + 3; } },
      { S: S.trna, has: (x, y) => { const w = m.wait; return Math.abs(x - w[0]) < 14 && y > w[1] + 6 && y < w[1] + m.tip + 5; } },
      { S: S.mrna, has: (x, y) => { if (Math.abs(x - m.x0) < 60) return false; if (x >= flat[0] && x <= flat[1]) return Math.abs(y - (m.y0 - Z.up * m.up) + 2) < 9; if (!ends) return false; const C = ends[x > flat[1] ? 1 : 0]; for (let i = 0; i < C.n; i += 4) if (Math.hypot(C.D.x[i] - x, C.D.y[i] + 3 - y) < 7) return true; return false; } },
      { S: S.chain, has: (x, y) => (y > m.yl && (Math.hypot(x - m.G[0], (y - m.G[1]) * (m.low ? 2 : 1)) < 21 || Math.abs(x - lerp(m.x0 + m.tx + 8, m.G[0], clamp((y - m.yl) / (m.G[1] - m.yl), 0, 1))) < 9 && y < m.G[1])) || (Math.abs(x - m.x0 - m.tx - 1) < 5 && y > m.y0 + m.tip + 6 && y <= m.yl) },
      { S: S.ribosome, has: (x, y) => A.inside(halfLow, lowX(), m.y0 - Z.low * m.up, x, y) || A.inside(halfUp, m.x0, m.y0 - Z.up * m.up, x, y) || (Math.abs(x - m.x0) < 52 && Math.abs(y - m.y0) < 14) }
    ]);
    function pointer(e) {
      if (!m || H.pointer(e)) return;
      if (e.type !== 'down' || e.ui || (e.ev && e.ev.button)) return;
      him.look(e.x, e.y); him.goTo(e.x, e.y, () => him.look(null));
    }
    return {
      layout, frame, pointer, key: ev => him.key(ev), keyup: ev => him.keyup(ev),
      enter() { fx = null; wake = null; swap = 0; haste = 1; was = V6.motion; R.reset(); Z0 = null; cyc = 27; idle(cyc); him.leave(); const p = seatOfHim(); him.at(p[0], p[1]); },
      leave() { stop(); H.clear(); him.leave(); },
      rect(to) { if (!m) return null; if (to === 'golgi') return { x: m.bud.x - m.bud.r, y: m.bud.y - m.bud.r, w: m.bud.r * 2, h: m.bud.r * 2 }; if (to === 'nucleus') return { x: m.W - 24, y: m.y0 - 40, w: 20, h: 14 }; return way.rect(); },
      _st: () => ({ m, him, fx, S, H, R, Z, cyc, set: v => { cyc = v; } })
    };
  } });

  /* ============================================================== the Golgi */
  /** what is in the bubbles and the sacs. kind 0: to be sent out; 1: an enzyme for a lysosome; 2: to be kept until it is called for.
      stage 0..5: how far through the stack it is, by the sugars on it. The enzyme's tag goes on early and stays */
  const KIND = [HUE.flame, HUE.violet, HUE.blue], CORE = [['.aa.', 'aabb', 'abbc', '.cc.'], ['aaa.', 'abb.', 'abbb', '.ccc'], ['.a..', 'aab.', 'abbc', '.bc.']];
  const cargoArt = (kind, stage) => A.memo(['cg', kind, stage].join(), () => {
    const s = new V6.Surface(6, 9), H = KIND[kind], C = { a: col(H[4]), b: col(H[3]), c: col(H[2]) }, SG = ramp(P.skin[2]), WH = col(SL[9]), VI = HUE.violet[4];
    CORE[kind].forEach((r, y) => { for (let x = 0; x < 4; x++) if (C[r[x]]) s.p(x + 1, y + 4, C[r[x]]); });
    if (stage < 2) { s.vl(2, 2, 2, SG[0]); s.p(1, 2, SG[0]); s.p(3, 2, SG[0]); s.p(3, 1, SG[0]); } else if (stage < 4) { s.vl(2, 2, 2, SG[0]); s.p(3, 2, WH); s.p(1, 2, WH); } else { s.vl(2, 2, 2, SG[0]); s.p(3, 2, WH); s.p(1, 2, WH); s.p(4, 1, VI); s.p(0, 1, VI); }
    if (kind === 1 && stage > 0) { s.r(1, 0, 2, 2, FL[4]); s.p(2, 2, SG[0]); s.p(3, 1, 0); s.p(1, 2, 0); }
    s.ax = 3; s.ay = 6;
    return V6.outlined(s, INK);
  });
  /** a bubble cut open: its wall, and up to three things in it */
  const bagArt = (r, skin, kind, stage, n, coat) => A.memo(['bag', r, skin, kind, stage, n, !!coat].join(), () => {
    const B = ramp(skin === 'er' ? PART.rough : skin === 'out' ? PART.membrane : HUE.green.slice(1)), q = Math.ceil(r) + 1, DK = skin === 'er' ? [LN[4], LN[6], RK[0]] : [HUE.green[0], HUE.green[0], HUE.green[1]];
    const s = A.form(q * 2 + 1, q * 2 + 1, (x, y) => { const d = r * r + r * 0.6 - (x - q) * (x - q) - (y - q) * (y - q); return d < 0 ? -1 : Math.sqrt(d); }, { ramp: B, dith: 0, pick(x, y, lv) { const d = Math.hypot(x - q, y - q); return d > r - 1.2 ? B[clamp(lv + 1, 2, 4)] : d > r - 2.2 && r > 5 ? B[clamp(lv - 1, 1, 2)] : DK[clamp(lv - 1, 0, 2)]; } });
    if (r < 4) { if (kind !== null) s.r(s.ax - 1, s.ay - 1, 2, 2, KIND[kind][3]); return s; }
    const c = new V6.Surface(s.W + 6, s.H + 6); c.ax = s.ax + 3; c.ay = s.ay + 3;
    if (coat) { const k = Math.round(TAU * (r + 2) / 3.4 / 2) * 2; for (let i = 0; i < k; i++) { const a = i / k * TAU, d = r + 1.9; c.r(Math.round(c.ax + Math.cos(a) * d - 0.5), Math.round(c.ay + Math.sin(a) * d - 0.5), 2, 2, HUE.bone[(i & 1 ? 2 : 3) + (Math.cos(a + 2.36) > 0 ? 1 : 0)]); } }
    c.blit(s, 3, 3);
    if (kind !== null) { const at = n < 2 ? [[0, 1]] : n < 3 ? [[-2.4, 0], [2.4, 2]] : [[-3, -1], [3, 0], [0, 3.4]]; for (const p of at) if (r < 6) { const x = Math.round(c.ax + p[0] * 0.8) - 1, y = Math.round(c.ay + p[1] * 0.8) - 1; c.r(x, y, 2, 2, KIND[kind][4]); c.p(x + 1, y + 1, KIND[kind][3]); } else c.spr(cargoArt(kind, stage), Math.round(c.ax + p[0]), Math.round(c.ay + p[1])); }
    c.p(c.ax - Math.round(r * 0.6), c.ay - Math.round(r * 0.5), WHITE); c.p(c.ax - Math.round(r * 0.5), c.ay - Math.round(r * 0.6), WHITE);
    return c;
  });

  N.place('golgi', { up: 'cell', create(api) {
    const him = N.me({ R: 16, facing: -1 }), way = A.way(api);
    let m = null, fx = null, was = V6.motion;
    const does = (key, o) => api.spot(key, Object.assign({ on: () => begin(key) }, o));
    const S = { up: way.S, arrive: does('arrive'), stack: does('stack'), ship: does('ship'), acid: does('acid'), me: does('me') };

    /* the stack in space: u along it, from the ER's side to the edge's; v along a sac; w away from us. It is cut at w = 0 */
    const COUNT = 6;
    function layout(l) {
      way.layout(l); him.fit(l);
      const { W, H, top, bot, fh, tall } = l;
      if (m && m.W === W && m.H === H && m.top === top && m.px === l.px) return;
      const old = m, low = fh < 110 && !tall, y = v => Math.round(top + fh * v);
      m = { W, H, px: l.px, top, bot, tall, low };
      if (tall) {
        const R = Math.round(clamp(Math.min(W * 0.36, fh * 0.2), 48, 92));
        Object.assign(m, { R, C: [Math.round(W * 0.49), y(0.565)], turn: -Math.PI / 2 + 0.16, D: [0.1, -0.42], pitch: R * 0.225, t: R * 0.062, k: R / 62 });
      } else if (low) Object.assign(m, { R: 33, C: [92, 58], turn: -0.14, D: [0.42, -0.16], pitch: 8.6, t: 2.5, k: 0.56 });
      else { const R = Math.round(clamp(fh * 0.338, 47, 84)); Object.assign(m, { R, C: [Math.round(W * 0.415), Math.round(y(0.555))], turn: -0.26, D: [0.42, -0.2], pitch: R * 0.225, t: R * 0.062, k: R / 62 }); }
      const c = Math.cos(m.turn), s = Math.sin(m.turn); m.U = [c, s]; m.V = tall ? [-s, c] : [-s, c];
      bake();
      if (!old || him.busy) him.at(m.me[0], m.me[1]); else him.at(him.x / old.W * W, him.y / old.H * H);
    }
    const HUMP = 0.27, sizeOf = q => { const c = clamp(q, 0, 5); return m.R * (1 - 0.034 * (c - 2.6) * (c - 2.6)) * (q < 0 ? 1 - 0.75 * q * q : q > 5 ? 1 - 0.16 * (q - 5) : 1); };
    /** a point of the cut on the picture: sac q, v px along it, off px from its middle toward the edge's side, w px behind */
    const spotOf = (q, v, off, w) => { const r2 = (v * v + (w || 0) * (w || 0)) / (m.R * m.R), u = (q - (COUNT - 1) / 2) * m.pitch + HUMP * m.R * (r2 - 0.36) + (off || 0); return [m.C[0] + u * m.U[0] + v * m.V[0] + (w || 0) * m.D[0], m.C[1] + u * m.U[1] + v * m.V[1] + (w || 0) * m.D[1]]; };

    const thick = (r, R) => m.t * (1 + 0.62 * io(clamp((r / R - 0.66) / 0.3, 0, 1)));      // half as thick as a sac is, r from its middle: it swells at the rim
    /** a point of a sac's skin on the cut, and which way is out: s 1 on the side of the cell's edge, -1 on the ER's */
    const skinAt = (q, v, s) => { const p = spotOf(q, v, s * (thick(Math.abs(v), sizeOf(q)) + 1.4)), a = 2 * HUMP * v / m.R, l = Math.hypot(1, a) * s, nu = 1 / l, nv = -a / l; return { x: p[0], y: p[1], nx: nu * m.U[0] + nv * m.V[0], ny: nu * m.U[1] + nv * m.V[1], wall: 4 }; };
    const away = (c, d) => [c.x + c.nx * d, c.y + c.ny * d];

    /* --------------------------------------------------------------- baking */
    const TINT = [[0, 1, 2, 2, 3], [0, 1, 2, 3, 3], [1, 2, 2, 3, 4], [1, 2, 3, 3, 4], [1, 2, 3, 4, 4], [1, 2, 3, 4, 4]].map(r => r.map(i => HUE.green[i]));
    /* the last sac goes to pieces, one round each protein in it, and each piece is a bubble in the end: place(i, R) is where the i-th protein
       is along a sac, LEAVES when its bubble comes off (sixteenths of the way to the next place, because sac() keeps a picture for each) */
    const LEAVES = [[0.625, 0.5, 0.6875, 0.5625, 0.75], [0.6875, 0.5, 0.625]], leaves = i => LEAVES[m.low ? 1 : 0][i], many = () => (m.low ? 3 : 5);
    const place = (i, R) => ((i + 0.5) / many() * 2 - 1) * R * 0.86;
    /* and behind the cut, between its holes: where along it and how far back (in parts of R), and when that one comes off */
    const FAR = [[0.36, 0.42, 0.625], [-0.62, 0.5, 0.5625], [-0.14, 0.46, 0.6875], [0.36, 0.86, 0.4375], [-0.5, 0.82, 0.5], [0.82, 0.35, 0.5]], fars = () => (m.low ? 3 : 6), farR = () => Math.max(3, m.rb - 1);
    let sacs = new Map(), waterA = null, waterB = null, base = null, baseKey = '', zone = null, land = null, still = null, todo = [];
    /** the last sac on its way out: seen from above it is what is left of its half circle where round pieces cover it. They start wide enough to
        cover all of it and draw together into balls, so its outline stays round everywhere and its holes become the gaps between them */
    let sn = new Float32Array(0), tn = sn;
    function pieces(q, R, gone, bits, nets, dot) {
      const tr = thick(R, R), E = R + tr + 1, dv = 0.6, dw = 0.9, nv = Math.ceil(E * 2 / dv) + 2, nw = Math.ceil(E / dw) + 2, deep = part(gone, 0, 0.3), lip = lerp(6, 1, deep), melt = lerp(5 * m.k, 1, part(gone, 0.05, 0.4)), rf = farR(), L = [];
      for (const b of bits) { const hl = (b[1] - b[0]) / 2, ext = lerp(R * 0.62, m.rb, b[3]), c = Math.min(hl, ext); L.push([(b[0] + b[1]) / 2, 0, hl - c, ext - c, c, m.rb, b[3]]); }
      for (let i = 0; i < fars(); i++) { const F = FAR[i]; if (gone >= F[2]) continue; const g2 = io(part(gone, 0.03, Math.min(0.44, F[2] - 0.02))); L.push([F[0] * R, F[1] * R, 0, 0, lerp(R * 0.6, rf, g2), rf, g2]); }
      if (sn.length < nv * nw) { sn = new Float32Array(nv * nw); tn = new Float32Array(nv * nw); }
      for (let j = 0; j < nw; j++) for (let i = 0; i < nv; i++) {                            // sn: how far it is in from the edge there, tn: half as thick as it is, at most
        const v = i * dv - E, w = j * dw, r = Math.hypot(v, w), k = j * nv + i; if (r > E) { sn[k] = -9; tn[k] = 1; continue; }
        let sum = 0, th = 0, near = -12; const t0 = thick(Math.min(r, R), R);
        for (const p of L) { const a = Math.max(0, Math.abs(v - p[0]) - p[2]), b = Math.max(0, (p[1] ? Math.abs(w - p[1]) : w) - p[3]), d = p[4] - Math.sqrt(a * a + b * b); if (d < near - 6 * melt) continue; near = Math.max(near, d); const e = Math.exp(d / melt); sum += e; th += e * lerp(t0, p[5], p[6]); }
        let d = sum ? melt * Math.log(sum) : -9; th = sum ? th / sum : 1;
        d = both(d, E - 1 - r, 4 * m.k); for (const n of nets) d = Math.min(d, (Math.hypot(v - n[0], w - n[1]) - n[2]) * lip);
        sn[k] = d; tn[k] = th;
      }
      for (let j = 0; j < nw; j++) for (let i = 1; i < nv - 1; i++) {
        const k = j * nv + i, d = sn[k]; if (d <= 0) continue;
        const v = i * dv - E, w = j * dw, th = tn[k], c = Math.max(0, 1 - d / th), h = th * Math.sqrt(1 - c * c), hump = HUMP * (v * v + w * w) / m.R, a = 2 * HUMP / m.R;
        if (!c) { dot(v, w, hump + h, 1, -a * v, -a * w); continue; }
        let gv = sn[k - 1] - sn[k + 1], gw = j && j < nw - 1 ? (sn[k - nv] - sn[k + nv]) * dv / dw : 0; const l = Math.hypot(gv, gw) || 1; gv /= l; gw /= l;
        for (let o = h, z = h * (1 - 2 * deep) - 0.3; o > z; o -= 0.6) { const s = Math.max(o, -h) / th, e = Math.sqrt(1 - s * s); dot(v, w, hump + s * th, s, e * gv - a * v * s, e * gw - a * w * s); }
      }
    }
    /** one sac at the place q of the stack (0 at the ER's side, 5 at the edge's), as it looks there. Before 0 it grows, after 5 it goes to pieces */
    function sac(q) {
      const key = q < 0 ? Math.round(q * 8) * 10 : q > 5 ? Math.round(q * 16) * 5 : Math.round(q * 4) * 20; if (sacs.has(key)) return sacs.get(key);
      q = key / 80;
      const R = sizeOf(q), { U, V, D, C } = m, B = Math.ceil(m.R * 1.55) + 14, W = B * 2 + 1, s = new V6.Surface(W, W), zb = new Float32Array(W * W).fill(1e9), lv = new Uint8Array(W * W), T = clamp(q, 0, 5), lo = TINT[Math.floor(T)], hi = TINT[Math.min(5, Math.floor(T) + 1)], fr = T - Math.floor(T);
      const dot = (v, w, du, nu, nv, nw) => {                                                // one point of its skin, and the light on it
        const x = Math.round(B + du * U[0] + v * V[0] + w * D[0]), y = Math.round(B + du * U[1] + v * V[1] + w * D[1]);
        if (x < 1 || y < 1 || x >= W - 1 || y >= W - 1) return; const i = y * W + x; if (zb[i] <= w) return;
        const l = 1 / (Math.sqrt(nu * nu + nv * nv + nw * nw) || 1), X = (nu * U[0] + nv * V[0]) * l, Y = (nu * U[1] + nv * V[1]) * l, Z = -nw * l;
        zb[i] = w; lv[i] = 1 + clamp(Math.round((0.5 + 0.55 * (X * (m.tall ? -0.66 : -0.5) + Y * (m.tall ? -0.3 : -0.62) + Z * (m.tall ? 0.42 : 0.62))) * 40), 0, 40);
      };
      const put = (r, ph, off, nu, nr) => dot(r * Math.cos(ph), r * Math.sin(ph), HUMP * r * r / m.R + off, nu, nr * Math.cos(ph), nr * Math.sin(ph));
      const gone = clamp(q - 5, 0, 1), nets = []; if (q > 3.4 && !m.low) for (let i = 0; i < 6; i++) { const a = 0.34 + i * 0.49, b = R * (i & 1 ? 0.82 : 0.66); nets.push([b * Math.cos(a), b * Math.sin(a), Math.min(1, q - 3.2) * (i & 1 ? 4.4 : 5.4) * m.k]); }
      const bits = [], tr = thick(R, R);
      if (gone) for (let i = 0, n = many(), g2 = io(part(gone, 0.04, 0.44)); i < n; i++) if (gone < leaves(i)) { const v = place(i, R), h = R * 0.86 / n, th = thick(Math.abs(v), R); bits.push([lerp(i ? v - h - th : -R - tr, v - m.rb, g2), lerp(i < n - 1 ? v + h + th : R + tr, v + m.rb, g2), lerp(th, m.rb, g2), g2]); }
      if (!gone) {                                                                          // whole. The last ones are a net at their edges
        const hole = (v, w) => { for (const n of nets) if ((v - n[0]) * (v - n[0]) + (w - n[1]) * (w - n[1]) < n[2] * n[2]) return true; return false; };
        for (let r = 0; r < R; r += 0.55) { const n = Math.max(1, Math.ceil(r * Math.PI / 0.6)), t0 = thick(r, R), dt = thick(r + 0.5, R) - thick(r - 0.5, R); for (let i = 0; i <= n; i++) { const ph = i / n * Math.PI; if (!hole(r * Math.cos(ph), r * Math.sin(ph))) put(r, ph, t0, 1, -(2 * HUMP * r / m.R + dt)); } }
        for (let i = 0, n = Math.ceil(R * Math.PI / 0.5); i <= n; i++) { const ph = i / n * Math.PI; for (let a = -1.57; a <= 1.58; a += 0.5 / tr) put(R + tr * Math.cos(a), ph, tr * Math.sin(a), Math.sin(a), Math.cos(a)); }
      } else pieces(q, R, gone, bits, nets, dot);
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!lv[i]) continue; const g = (lv[i] - 1) / 40, k = clamp(Math.floor(g * 5 + (bay(x, y) - 0.5) * 0.9), 0, 4); s.buf[i] = (fr > bay(x + 1, y + 2) ? hi : lo)[k]; }
      /* the cut: its wall, and the room inside */
      const G = HUE.green, pale = clamp(Math.round(3 + T * 0.34), 3, 5), room = T > 3.4 ? G[1] : G[0];
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
        const dx = x - B, dy = y - B, u = dx * U[0] + dy * U[1], v = dx * V[0] + dy * V[1], a = Math.abs(v), r = Math.min(a, R), uc = u - HUMP * r * r / m.R, th = thick(r, R), sl = Math.sqrt(1 + Math.pow(2 * HUMP * r / m.R, 2)), e = Math.abs(uc) / sl; let d = -1; if (!gone) d = a > R ? th - Math.hypot(a - R, uc) : th - e; else for (const b of bits) { const q2 = lerp(Math.min(th, b[2]), b[2], clamp((R - a) / 4, 0, 1)); d = Math.max(d, q2 - Math.hypot(Math.max(0, b[0] + q2 - v, v - b[1] + q2), a > R ? uc : e)); }
        if (d < -0.35) continue; const lit = (uc > 0 ? U[0] * -0.5 + U[1] * -0.62 : U[0] * 0.5 + U[1] * 0.62) > 0;
        s.buf[y * W + x] = d < 0.9 ? G[Math.min(5, pale + (lit ? 1 : 0))] : d < 1.7 && m.t > 3 ? G[2] : room;
      }
      let x0 = W, y0 = W, x1 = 0, y1 = 0; for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (s.buf[y * W + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const c = new V6.Surface(Math.max(1, x1 - x0 + 3), Math.max(1, y1 - y0 + 3)); c.blit(s, 1 - x0, 1 - y0); c.ax = B + 1 - x0; c.ay = B + 1 - y0;
      const e = V6.outlined(c, INK); sacs.set(key, e);
      return e;
    }

    function bake() {
      const { W, H, tall, low, R, k } = m;
      sacs = new Map(); baseKey = ''; base = new V6.Surface(W, H); m.wa = new V6.Surface(W, H); m.wb = new V6.Surface(W, H);
      /* the cell's edge and what is outside; the ER; the lysosome; the ways between them */
      const edge = m.edge = tall ? x => m.top + clamp((m.H - m.top) * 0.19, 46, 74) + 5 * Math.sin(x * 0.028 + 0.6) : y => W - (low ? 22 : clamp(W * 0.125, 30, 54)) - 0.0009 * (y - H * 0.5) * (y - H * 0.5) + 2.4 * Math.sin(y * 0.05);
      const er = m.er = tall ? x => H - (m.H - m.top > 330 ? 48 : 30) - 5 * Math.sin(x * 0.045 + 1) + 0.0016 * (x - W * 0.35) * (x - W * 0.35) : y => (low ? 13 : clamp(W * 0.1, 26, 44)) + 5 * Math.sin(y * 0.034 + 0.4) - 0.0011 * (y - H * 0.62) * (y - H * 0.62);
      const isOut = (x, y) => (tall ? y < edge(x) : x > edge(y)), isEr = (x, y) => (tall ? y > er(x) : x < er(y));
      zone = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) zone[y * W + x] = isOut(x, y) ? 1 : isEr(x, y) ? 2 : 0;
      const line = f => { const p = []; if (tall) for (let x = -12; x <= W + 12; x += 6) p.push([x, f(x)]); else for (let y = -12; y <= H + 12; y += 6) p.push([f(y), y]); return A.curve(p); };
      m.E = line(edge); m.F = line(er);
      const r = m.r = low ? 5 : clamp(Math.round(8 * k), 6, 10); m.rb = low ? 4 : r - 1;
      m.lys = tall ? [Math.round(W * 0.25), Math.round(edge(W * 0.25) + 34 * k), Math.round(17 * k)] : low ? [161, 82, 11] : [Math.round(edge(H * 0.8) - 32 * k), Math.round(m.top + (m.bot - m.top) * 0.82), Math.round(18 * k)];
      const dock = m.dock = tall ? [Math.round(W * 0.73), edge(W * 0.73)] : low ? [edge(50), 50] : [edge(H * 0.47), Math.round(H * 0.47)];
      const s0 = tall ? spotOf(5, R * 0.42, m.t + r + 5) : spotOf(5, low ? -4 : -R * 0.12, m.t + r + 6);
      m.track = A.curve(tall ? [s0, [lerp(s0[0], dock[0], 0.5) + 6, lerp(s0[1], dock[1], 0.5)], dock] : [s0, [lerp(s0[0], dock[0], 0.5), lerp(s0[1], dock[1], 0.5) + (low ? 2 : 7)], dock]);
      m.home = m.track.len * (tall ? 0.36 : 0.46);                                        // where the next load stands on it
      /* where a bubble comes off or goes in: a point of the skin, which way is out, how thick it is there */
      const flat = (C, x, y, s, h) => { let b = 0, bd = 1e9; for (let i = 0; i < C.n; i++) { const d = Math.hypot(C.x[i] - x, C.y[i] - y); if (d < bd) { bd = d; b = i; } } let nx = C.nx[b], ny = C.ny[b]; if (nx * s[0] + ny * s[1] < 0) { nx = -nx; ny = -ny; } return { x: C.x[b] + nx * h, y: C.y[b] + ny * h, nx, ny, wall: h * 2 + 1 }; };
      m.hE = low ? 3 : 4.5; m.hF = low ? 2.5 : 3.5;
      m.erC = tall ? flat(m.F, W * 0.38, er(W * 0.38), [0, -1], m.hF) : flat(m.F, er(H * (low ? 0.33 : 0.6)), H * (low ? 0.33 : 0.6), [1, 0], m.hF);      // low: above the way back and above him
      m.edC = flat(m.E, dock[0], dock[1], tall ? [0, 1] : [-1, 0], m.hE);
      m.gate = skinAt(5, tall ? -R * 0.5 : R * (low ? 0.6 : 0.6), 1); m.bud = skinAt(5, tall ? R * 0.4 : -R * 0.1, 1);
      { const a = Math.atan2(m.gate.y + m.gate.ny * r * 2 - m.lys[1], m.gate.x + m.gate.nx * r * 2 - m.lys[0]), L = m.lys; m.lyC = { x: L[0] + Math.cos(a) * (L[2] + 0.5), y: L[1] + Math.sin(a) * (L[2] + 0.5), nx: Math.cos(a), ny: Math.sin(a), wall: 5, side: (x, y) => Math.hypot(x - L[0], y - L[1]) > L[2] }; }
      m.vin = low ? -R * 0.4 : 0; const c0 = skinAt(0, m.vin, -1); m.wait = [lerp(m.erC.x, c0.x, 0.5), lerp(m.erC.y, c0.y, 0.5)];
      { const a = away(m.gate, r + 4), b = away(m.lyC, r + 3); m.tagged = [lerp(a[0], b[0], low ? 0.4 : 0.35), lerp(a[1], b[1], low ? 0.4 : 0.35)]; }
      m.me = tall ? [W * 0.76, lerp(c0.y + R * 0.3, er(W * 0.76), 0.5)] : low ? [36, 81] : [lerp(m.bud.x + R * 0.5, edge(m.top + 50), 0.56), Math.min(m.top + 30 * k + 14, A.at(m.track, m.home)[1] - r * 2 - 24)];
      if (!tall && !low && m.me[1] - 17 < nameEnd(m)) m.me = [m.wait[0], Math.min(m.bot - 18, m.wait[1] + r + 34)];      // a low window: the name lies there, so he is on the other side, below what comes in
      him.facing = tall || m.me[0] > m.C[0] ? -1 : 1;
      m.kept = (tall ? [0.5, 0.93] : low ? [] : [0.15, 0.645]).map(f => (tall ? [W * f, edge(W * f) + m.hE + r + 5] : [edge(H * f) - m.hE - r - 5, H * f]));      // these wait until they are called for
      waterA = A.water(W, H, 'golgi', { seed: 17, light: tall ? [0.5, 0.3] : [0.62, 0.3], bright: 0.02, crowd: 0 });
      waterB = A.water(W, H, 'membrane', { seed: 5, light: tall ? [0.6, 0] : [1, 0.2], bright: 0.1, crowd: 0 });
      scenery();
      still = new V6.Surface(W, H); for (let q = 0; q < COUNT; q++) { const o = spotOf(q, 0, 0); still.spr(sac(q), Math.round(o[0]), Math.round(o[1])); } still.ax = W >> 1; still.ay = H >> 1; m.rim = A.rim(still, 1);
      const free = (x, y) => zone[(y | 0) * W + (x | 0)] === 0 && ![[-7, 0], [7, 0], [0, -7], [0, 7]].some(d => { const X = clamp((x + d[0]) | 0, 0, W - 1), Y = clamp((y + d[1]) | 0, 0, H - 1); return still.buf[Y * W + X] !== 0; });
      m.crowdA = A.crowd({ W, H, n: Math.round(W * H / 380), seed: 9, r: [1, 2.6], ramp: TONE.golgi.mote, only: free });
      m.crowdB = A.crowd({ W, H, n: Math.round(W * H / 300), seed: 15, r: [1, 2.4], ramp: TONE.membrane.mote, only: (x, y) => zone[(y | 0) * W + (x | 0)] === 1 && (tall ? y < edge(x) - 9 : x > edge(y) + 9) });
      todo = []; for (let i = 0; i <= 20; i++) todo.push(i / 4); for (let i = 1; i < 7; i++) todo.push(i / 8 - 1); for (let i = 1; i < 14; i++) todo.push(5 + i / 16);
      const lx = m.lys[0] < W / 2 ? 'right' : 'left';
      S.arrive.side(tall ? 'top' : 'right'); S.stack.side(tall ? 'bottom' : 'right'); S.ship.side(tall ? 'bottom' : 'left'); S.acid.side(tall ? 'bottom' : lx); S.me.side(tall ? 'top' : m.me[0] > m.C[0] ? 'left' : 'right');
    }
    /** other stacks of the same ribbon, out of reach, and the inside of the ER */
    function scenery() {
      const { W, H, tall, low } = m; land = new V6.Surface(W, H);
      const DIM = ramp(TP.research[0], HUE.green[1], TREEN, HUE.green[2]);
      const stack = (cx, cy, turn, R, n, p) => { const c = Math.cos(turn), s = Math.sin(turn); for (let i = 0; i < n; i++) { const pts = []; for (let j = -4; j <= 4; j++) { const v = j / 4 * R * (1 - 0.05 * (i - n / 2) * (i - n / 2)), u = (i - n / 2) * p + 0.3 * v * v / R; pts.push([cx + u * c - v * s, cy + u * s + v * c]); } A.tube(land, pts, { w: 5, ramp: [HUE.green[0], HUE.green[0], HUE.green[0]] }); A.tube(land, pts, { w: 3, ramp: DIM }); } };
      if (!low) { if (tall) { stack(W * 1.02, m.C[1] + 26, m.turn + 0.3, 34, 5, 8); stack(-6, m.C[1] - 34, m.turn - 0.3, 30, 5, 8); } else { stack(W * 0.44, m.top - 14, m.turn + 0.5, 34, 5, 8); stack(W * 0.35, H + 4, m.turn - 0.4, 30, 5, 8); stack(W * 0.72, H + 6, m.turn + 0.3, 24, 4, 8); } }
      /* what the bubbles travel on, and others on their way, too far off to matter */
      if (!low) for (const p of tall ? [[[-8, H * 0.8], [W * 0.3, H * 0.55], [W * 0.42, m.top]], [[W + 8, H * 0.86], [W * 0.8, H * 0.5], [W * 0.95, m.top]]] : [[[W * 0.06, m.bot + 6], [W * 0.3, H * 0.62], [W * 0.62, m.top - 20]], [[W * 0.4, H + 6], [W * 0.7, H * 0.6], [W * 0.95, H * 0.2]], [[W * 0.1, m.top + 20], [W * 0.4, H * 0.3], [W * 0.9, H * 0.12]]]) A.tube(land, p, { w: 3, ramp: [HUE.green[0], HUE.green[0], TREEN], bead: 3, ink: null });
      for (let i = 0, n = low ? 8 : 26; i < n; i++) { const x = hash(i, 1, 71) * W, y = lerp(m.top, H, hash(i, 2, 71)), r = 2 + Math.floor(hash(i, 3, 71) * 3); if (zone[(y | 0) * W + (x | 0)] !== 0) continue; land.ell(Math.round(x), Math.round(y), r + 1, r + 1, col(HUE.green[0])); land.ell(Math.round(x), Math.round(y), r, r, col(HUE.green[2])); land.ell(Math.round(x), Math.round(y), r - 1, r - 1, col(TREEN)); }
      /* the ER's ribosomes: on this side of its edge, never where a bubble leaves */
      { const F = m.F, b = m.erC; for (let i = 14, j = 0; i < F.n; i += low ? 26 : 30, j++) { const x = F.x[i], y = F.y[i], s = low ? 5 : 7; if (Math.hypot(x - b.x, y - b.y) < m.r + 10) continue; const o = A.memo('gorb' + s + (j % 2), () => A.ribosome(s + (j % 2), { ramp: HUE.bone.slice(0, 5) })); land.spr(o, Math.round(x + (tall ? 0 : m.hF + s * 0.4)), Math.round(y - (tall ? m.hF + s * 0.45 : 0))); } }
      /* the ER's own sheets go on behind its edge */
      const F = m.F; for (const d of low ? [9] : [15, 29]) { const p = []; for (let i = 0; i < F.n; i += 16) { const s = tall ? 1 : -1; p.push(tall ? [F.x[i], F.y[i] + d + 2 * Math.sin(i * 0.02 + d)] : [F.x[i] + s * d + 2 * Math.sin(i * 0.02 + d), F.y[i]]); } A.tube(land, p, { w: 5, ramp: [LN[3], LN[3], LN[3]] }); A.tube(land, p, { w: 3, ramp: ramp(LN[5], RK[0], RK[1], RK[1]) }); }
      for (let i = 0; i < land.buf.length; i++) if (zone[i] === 1) land.buf[i] = 0;
    }
    const TREEN = P.sky.day.tree[2];
    const lysoArt = r => A.memo('lyg' + r, () => { const n = Math.ceil(r) + 1, R = HUE.rose; return A.form(n * 2 + 1, n * 2 + 1, (x, y) => { const d = r * r + r * 0.5 - (x - n) * (x - n) - (y - n) * (y - n); return d < 0 ? -1 : Math.sqrt(d); }, { ramp: PART.lysosome, dith: 0.3, pick(x, y, lv) { const d = Math.hypot(x - n, y - n); if (d > r - 1.3) return R[clamp(lv + 1, 2, 5)]; if (d > r - 2.6) return R[0]; if (d > r - 3.8) return R[clamp(lv, 2, 4)]; const q = noise(x / 3 + 9, y / 3, 99, 41); return q > 0.74 ? FL[2] : q > 0.66 ? PL[5] : q < 0.24 ? PL[1] : R[bay(x, y) < 0.3 ? 1 : 0]; } }); });

    /* ------------------------------------------------- what goes on in here */
    /* four belts. p goes up by one for each load: at a whole number one waits at its place; from there it goes on and in, while the next
       one comes off and takes its place. By itself a belt goes at `slow` loads a second; a click sends one through in d seconds */
    const belt = (d, slow, p) => ({ p: p || 0, want: 0, d, slow });
    let B = null, mv = 0, gen = 0, guests = [], tick = 0;
    const fresh = () => { B = { arrive: belt(3, 1 / 17), stack: belt(3.8, 0), ship: belt(3.4, 1 / 21), acid: belt(3.2, 1 / 26) }; mv = 0; gen = 0; guests = []; };
    const fr = b => b.p - Math.floor(b.p + 1e-6), HOLD = { arrive: 0.55, stack: 0.5, ship: 0.7, acid: 0.62 };
    const send = b => { const f = fr(b); b.want = Math.max(b.want, Math.floor(b.p + 1e-6) + (f < 0.3 ? 1 : 2)); };
    function belts(dt) {
      for (const k in B) {
        const b = B[k], n = Math.floor(b.p + 1e-6);
        if (b.p < b.want) b.p = Math.min(b.want, b.p + dt / b.d); else if (!(fx && fx.k === 'me' && k === 'ship' && fr(b) < 0.02)) b.p += dt * (S[k].on && (fr(b) < 0.28 || fr(b) > 0.68) ? 0 : b.slow);      // it holds still under a pointer
        if (Math.floor(b.p + 1e-6) > n && k === 'stack') { gen++; guests = guests.filter(q => q.j + gen < COUNT); }
        if (k === 'arrive') { const f = fr(b); if (f > 0.5 && b.last !== n) { b.last = n; for (const s of [-1, 1]) guests.push({ j: (mv < 0.5 ? 0 : -1) - gen, v: s * (0.16 + 0.17 * (((n % 4) + 4) % 4)) * m.R, kind: loadOf(n), n }); if (guests.length > 8) guests.splice(0, 2); } }
      }
      mv = ease.inOutSine(fr(B.stack));
    }
    const loadOf = n => ((n % 3) + 3) % 3;                                                  // which kind the n-th bubble from the ER brings

    /** draws s with its middle at x, y, but only where ok(x, y) */
    function some(g, s, x, y, ok) { x = Math.round(x) - s.ax; y = Math.round(y) - s.ay; for (let j = 0; j < s.H; j++) for (let i = 0; i < s.W; i++) { const v = s.buf[j * s.W + i]; if (v && ok(x + i, y + j)) g.p(x + i, y + j, v); } }
    /** a bubble in the act: its middle d px out from the skin at c, r to -r. It opens into what is behind; within(x, y) is the colour there */
    function joined(g, c, d, r, skin, coat, within) {
      const p = away(c, d), ok = c.side || ((x, y) => (x - c.x) * c.nx + (y - c.y) * c.ny > -0.6), h = Math.abs(d) < r ? Math.sqrt(r * r - d * d) - 1.3 : 0;
      some(g, bagArt(r, skin, null, 0, 0, coat), p[0], p[1], ok);
      if (h > 0.4) for (let b = -c.wall; b <= 1.6; b += 0.5) for (let a = -h; a <= h; a += 0.5) { const x = Math.round(c.x + c.nx * b - c.ny * a), y = Math.round(c.y + c.ny * b + c.nx * a); g.p(x, y, within(x, y)); }
      if (h > 0.4) { const R = skin === 'er' ? PART.rough : HUE.green; for (const e of [-1, 1]) for (let b = -c.wall + 2; b <= 0.5; b += 0.5) { const x = c.x + c.nx * b, y = c.y + c.ny * b, a = e * (h + 0.6); g.p(Math.round(x - c.ny * a), Math.round(y + c.nx * a), R[3]); } }      // one skin now, all round the mouth
      return p;
    }
    /** the coat comes off once the bubble is free: u 0..1 */
    const shed = (g, x, y, r, u) => { if (u <= 0 || u >= 1) return; for (let i = 0; i < 9; i++) { if (hash(i, 3, 5) < u * u) continue; const a = i / 9 * TAU + 0.3, d = r + 2 + u * (7 + 6 * hash(i, 1, 5)); g.r(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), 2, 2, HUE.bone[i & 1 ? 2 : 3]); } };
    const load = (g, kind, st, x, y, n) => { if (m.low) { g.r(Math.round(x) - 1, Math.round(y) - 1, 2, 2, KIND[kind][4]); return; } g.spr(cargoArt(kind, st), Math.round(x), Math.round(y + 1)); };
    const bobOf = (t, i, a) => [slow(t * 1.5, i, a || 1), slow(t * 1.5, i + 2, a || 1)];

    /* ----------------------------------------------------------- the frame */
    const E1 = ramp(LN[3], LN[4], LN[5], LN[6]), ROOM = col(HUE.green[0]), ROOM2 = col(HUE.green[1]);
    function ground(t) {
      const key = Math.floor(t * 3) + ',' + (mv > 0 ? 1 : 0); if (key === baseKey) return; baseKey = key;
      waterA.draw(m.wa, t); waterB.draw(m.wb, t * 0.7);
      const o = base.buf, a = m.wa.buf, b = m.wb.buf, l = land.buf, W = m.W;
      for (let i = 0; i < o.length; i++) o[i] = l[i] || (zone[i] === 1 ? b[i] : zone[i] === 2 ? E1[clamp(Math.floor(1.6 + noise((i % W) / 14, (i / W | 0) / 14, 99, 8) * 2 + (bay(i % W, i / W | 0) - 0.5)), 0, 3)] : a[i]);
      A.tube(base, m.track, { w: 3, ramp: PART.tubule, bead: 3, ink: INK });
      if (!mv) base.blit(still, 0, 0);
    }
    const kindOf = (i, j) => Math.floor(hash(i, j + 40, 9) * 3), nearest = v => { let b = 0; for (let i = 1; i < many(); i++) if (Math.abs(place(i, m.R) - v) < Math.abs(place(b, m.R) - v)) b = i; return b; };
    /** what is in a sac goes with it: q, its place in the stack; j, which one it is. In the last one each stays until its bubble takes it along */
    function contents(g, q, j, t) {
      const R = sizeOf(q), n = many(), last = io(part(q, 5.04, 5.4)), st = clamp(Math.round(q), 0, 5), new0 = q < 0 ? 1 + q : 1, new1 = mv > 0.5 && mv < 0.62 && q >= 0 && q <= 5;
      if (new0 < 0.6) return;
      const one = (v, kind, i) => { const p = spotOf(q, v, 0); load(g, kind, st, p[0], p[1]); if (new1 && !m.low) spark(g, p[0], p[1] - 4, 3 + Math.round((mv - 0.5) * 16)); };
      for (let i = 0; i < n; i++) if (q - 5 < leaves(i) - 0.03) one(place(i, R) + slow(t * 1.6, i * 2 + j * 3, 2.4) * (1 - last), kindOf(i, j), i);
      for (const h of guests) if (h.j === j && !(h.n === B.arrive.last && fr(B.arrive) < 0.9 && Math.floor(B.arrive.p) === h.n)) { const i = nearest(h.v); if (q - 5 < leaves(i) - 0.03) one(lerp(h.v + slow(t * 1.6, h.n * 2 + h.v, 2), place(i, R) + beside(h, i), last), h.kind, h.n); }
    }
    const beside = (h, i) => (h.v < place(i, m.R) ? -1 : 1) * (m.low ? 2 : 4);
    /** the small ones that go from sac to sac, back toward the ER */
    function back(g, t) {
      if (m.low) return;
      for (let i = 0; i < 6; i++) {
        const u = V6.motion ? (t / (5.5 + i * 0.7) + i * 0.37) % 1 : 0.2 + 0.05 * i, s = u / 0.55; if (s >= 1) continue;
        const e = i & 1 ? 1 : -1, q = [3, 1, 4, 2, 0, 3][i] + mv, f = Q => { const c = Math.min(5, Q); return spotOf(c, e * (sizeOf(c) + m.t * 1.6), 0); }, a = f(q + 1), b = f(q), p = mix(a, b, io(s)), o = (1 + 7 * Math.sin(s * Math.PI)) * e;
        some(g, bagArt(3, 'gol', null, 0, 0), p[0] + m.V[0] * o, p[1] + m.V[1] * o, (x, y) => x >= 0 && y >= 0 && x < m.W && y < m.H && (mv > 0 || still.buf[y * m.W + x] === 0));
      }
    }
    /** it all moves one place on: a new sac comes together at the ER's side, the last one goes to pieces */
    function moving(g, t) {
      for (let q = COUNT - 1; q >= -1; q--) if (S.stack.on && q + mv >= -0.6 && q + mv < 5.7) { const o = spotOf(q + mv, 0, 0); g.ring(sac(q + mv), Math.round(o[0]), Math.round(o[1]), CREAM); }
      for (let i = 0; i < 6; i++) { const u = part(mv, i * 0.03, 0.34 + i * 0.03); if (mv > 0.46) break; const a = [m.wait[0] + (hash(i, 1, 3) - 0.5) * 24, m.wait[1] + (hash(i, 2, 3) - 0.5) * m.R * 1.4], b = spotOf(-0.6, (i - 2.5) / 5 * m.R * 0.7, 0), p = mix(a, b, ease.inOutSine(u)), r = Math.max(3, Math.round(m.r * 0.6 * Math.min(1, 0.4 + u * 2))); if (mv > 0.02) g.spr(bagArt(r, 'er', null, 0, 0), Math.round(p[0]), Math.round(p[1])); }
      for (let q = -1; q < COUNT; q++) { const Q = q + mv; if (Q < -0.7 || Q > 5.8) continue; const o = spotOf(Q, 0, 0); g.spr(sac(Q), Math.round(o[0]), Math.round(o[1])); }
      for (let q = -1; q < COUNT; q++) contents(g, q + mv, q - gen, t);
      if (mv < 0.42) return;
      /* off they go, each with what is in it: enzymes to the lysosome, the others to the edge. More come from the sac's far side: whole until then, now cut open as well */
      const n = many(), inside = (x, y) => x >= 0 && y >= 0 && x < m.W && y < m.H && zone[y * m.W + x] === 0;
      for (let i = n + fars() - 1; i >= 0; i--) {
        const own = i < n, F = own ? null : FAR[i - n], s = (own ? leaves(i) : F[2]) - 0.03, u = part(mv, s, Math.min(1, s + 0.38)); if (u <= 0 || u >= 1) continue;
        const kind = own ? kindOf(i, COUNT - 1 - gen) : (i + gen) % 3, R = sizeOf(5 + s), p0 = own ? spotOf(5 + s, place(i, R), 0) : spotOf(5 + s, F[0] * R, 0, F[1] * R);
        const f = own ? place(i, 1) * 0.5 + 0.5 : (i - n) / (fars() - 1), to = kind === 1 ? m.lys : m.tall ? [m.W * (0.36 + 0.5 * f), m.edge(m.W * 0.5) - 8] : [m.W + 6, m.H * (0.24 + 0.5 * f)], p = mix(p0, to, ease.inQuad(u) * 0.98), x = p[0], y = p[1] + (Math.sin(u * 5 + i) - Math.sin(i)) * 3;
        const r = own ? m.rb : farR(), open = own ? 99 : u * 5 * r, seen = open > r ? inside : (X, Y) => inside(X, Y) && Math.hypot(X - x, Y - y) < open;
        if (open <= r) some(g, ballArt(r), x, y, inside);
        some(g, bagArt(r, 'gol', null, 0, 0), x, y, seen); packed(g, kind, x, y, seen);
        if (own) for (const h of guests) if (h.j + gen === COUNT - 1 && nearest(h.v) === i) packed(g, h.kind, x + m.V[0] * beside(h, i), y + m.V[1] * beside(h, i), inside);
      }
    }
    const ballArt = r => A.memo('gball' + r, () => caps([[0, 0, 0, 0, r]], { ramp: TINT[5], dith: 0.4 }));
    const packed = (g, kind, x, y, ok) => { if (!m.low) some(g, cargoArt(kind, 5), x, y + 1, ok); else if (ok(Math.round(x), Math.round(y))) load(g, kind, 5, x, y); };

    /* --- in: from the ER */
    /** the ER's edge swells into a bubble at c, u 0..1: a low bow first, which rises, rounds off and closes behind. Its two faces are two outlines, each the
        edge's own line melted together with a ball and with the neck between them, so there is no corner anywhere, and what lies between them is skin */
    function budding(g, c, u, r, kind) {
      const top = ease.inOutSine(u) * (r * 2 - 0.5), R = lerp(r * 0.6, r, part(top, 0, r)), d = top - R, thin = part(top, 0, r * 1.3), wall = m.hF * 2, w = lerp(wall, 2.4, thin), rim = lerp(1, 1.5, thin), Ri = lerp(r * 0.5, r - 2.2, part(top, 0, r)), di = top - w - Ri, RP = ramp(PART.rough), T = col(LN[4]);
      const neck = d > 0 ? Math.sqrt(Math.max(0, R * R - d * d)) : 0, melt = lerp(5, 0.5, part(u, 0.72, 1)), lit = (nx, ny) => { const q = nx * 0.5 + ny * 0.62; return q < -0.25 ? 2 : q < 0.28 ? 1 : 0; };
      const high = (x, y) => (m.tall ? m.er(x) - y : x - m.er(y)) - m.hF, along = (x, y) => (y - c.y) * c.nx - (x - c.x) * c.ny;
      const face = (a, b, k) => { const e = k ? di : d, n = k ? (d > 0 ? Math.min(Ri, neck - 1.4) : Ri) : neck, q = both(b + (k ? wall : 0), Math.hypot(a, b - e) - (k ? Ri : R + 0.3), melt); return n > 0 ? both(q, Math.max(Math.abs(a) - n, b - e), melt) : q; };      // less than 0 inside. k: the one on the room's side
      const X = Math.round(c.x + c.nx * d), Y = Math.round(c.y + c.ny * d), z = Math.ceil(r + wall + 6);
      for (let y = Y - z; y <= Y + z; y++) for (let x = X - z; x <= X + z; x++) {
        const a = along(x, y), b = high(x, y); if (b < -wall - 1) continue; const o = face(a, b, 0); if (o >= 1) continue; const i = face(a, b, 1);
        if (o > b - 0.4 && i > b + wall - 0.4) continue;                                    // the edge as it always is
        if (o >= 0) { g.p(x, y, INK); continue; }
        if (i < 0) { g.p(x, y, E1[1 + (bay(x, y) > 0.6 ? 1 : 0)]); continue; }
        if (o < -rim && i >= 1) { g.p(x, y, T); continue; }
        const k = o < -rim ? 1 : 0, ga = face(a + 0.5, b, k) - face(a - 0.5, b, k), gb = face(a, b + 0.5, k) - face(a, b - 0.5, k), nx = gb * c.nx - ga * c.ny, ny = gb * c.ny + ga * c.nx;
        g.p(x, y, RP[k ? clamp(2 + lit(-nx, -ny) - Math.round(thin), 1, thin < 0.5 ? 4 : 2) : 2 + lit(nx, ny)]);
      }
      const n = Math.round(TAU * (r + 2) / 3.4 / 2) * 2; for (let i = 0; i < n; i++) { const a = i / n * TAU, q = R + 1.9, x = X + Math.cos(a) * q, y = Y + Math.sin(a) * q; if (high(x, y) > 1 && face(along(x, y), high(x, y), 0) > 0.8) g.r(Math.round(x - 0.5), Math.round(y - 0.5), 2, 2, HUE.bone[(i & 1 ? 2 : 3) + (Math.cos(a + 2.36) > 0 ? 1 : 0)]); }      // the coat that bends it, as bagArt() has it
      /* what goes along comes up from the room behind */
      const deep = lerp(-wall - 4, d, ease.inOutSine(part(u, 0.1, 0.6))), p = away(c, deep), seen = part(u, 0, 0.2) * 1.1, ok = (x, y) => bay(x, y) < seen && face(along(x, y), high(x, y), 1) < 0;
      for (const e of [-1, 1]) if (!m.low) some(g, cargoArt(kind, 0), p[0] + e * 2.4, p[1] + 2, ok); else if (ok(Math.round(p[0] + e * 2.4), Math.round(p[1] + 1))) load(g, kind, 0, p[0] + e * 2.4, p[1] + 1);
    }
    const nearSac = () => skinAt(mv < 0.5 ? mv : mv - 1, m.vin, -1);
    function arrive(g, t) {
      const b = B.arrive, f = fr(b), n = Math.floor(b.p + 1e-6), r = m.r, on = S.arrive.on, w = bobOf(t, 1), rest = [m.wait[0] + w[0], m.wait[1] + w[1]], c = nearSac(), at = away(c, r + 0.5);
      const e0 = m.erC, fuse = part(f, 0.38, 0.72);
      if (f < 0.38) { const p = mix(rest, at, ease.inOutSine(part(f, 0, 0.36))); m.pa = p; ringed(g, bagArt(r, 'er', loadOf(n), 0, 2), p[0], p[1], on); }
      else {
        const d = r * (1 - 2 * ease.inOutSine(fuse)); if (fuse < 1) { const p = joined(g, c, d, r, 'er', false, () => ROOM); if (f < 0.5) m.pa = p; }
        const v = part(f, 0.5, 0.9); if (f < 0.9) for (const s of [-1, 1]) { const from = away(c, Math.max(d, -m.t)), go = guests.find(q => q.n === n && Math.sign(q.v) === s), q0 = go ? go.j + gen + mv : 0, to = go ? spotOf(q0, go.v * ease.outCubic(v), 0) : from, k = part(v, 0, 0.25), p = mix([from[0] + m.V[0] * s * 3, from[1] + m.V[1] * s * 3], to, k); load(g, loadOf(n), 0, p[0], p[1]); }
      }
      const up = part(f, 0.3, 0.6); if (up > 0) {
        if (up < 1) budding(g, e0, up, r, loadOf(n + 1));
        else { const u = part(f, 0.6, 1), p = mix(away(e0, r - 0.5), rest, ease.inOutSine(u)); m.pa = p; ringed(g, bagArt(r, 'er', loadOf(n + 1), 0, 2, u < 0.12), p[0], p[1], on); shed(g, p[0], p[1], r, part(u, 0.12, 0.8)); }
      }
    }
    /* --- out: over the edge */
    const THREE = [[-3, -1], [3, 0], [0, 3.4]];
    const alongTrack = (s, t) => { const p = A.at(m.track, s), h = m.r + 3; return m.tall ? [p[0] - Math.cos(p[2] + Math.PI / 2) * h * -1, p[1], p] : [p[0] + Math.sin(p[2]) * h, p[1] - Math.cos(p[2]) * h, p]; };
    function motor(g, s, x, y) {                                                            // it walks the bubble along: two feet, one after the other
      const st = Math.floor(s / 2) & 1, a = A.at(m.track, s + (st ? 3 : 0) - 1), b = A.at(m.track, s + (st ? 0 : 3) - 1), V = HUE.violet, w = m.tall ? [1, 0] : [0, -1];
      g.line(Math.round(a[0] + w[0] * 2), Math.round(a[1] + w[1] * 2), Math.round((x + a[0]) / 2), Math.round((y + a[1]) / 2 + 1), col(V[3]));
      g.r(Math.round(a[0] + w[0]) - 1, Math.round(a[1] + w[1]) - 1, 2, 2, V[4]); g.r(Math.round(b[0] + w[0]) - 1, Math.round(b[1] + w[1]) - 1, 2, 2, V[3]);
    }
    function loadA(f, t) {                                                                  // where the bubble on the track is while it goes to the edge
      const s = lerp(m.home, m.track.len - m.r - 2, ease.inOutSine(part(f, 0, 0.4))), a = alongTrack(s, t), c = away(m.edC, m.r + 0.5), k = ease.inOutSine(part(f, 0.3, 0.46)), p = mix(a, c, k); return [p[0], p[1], s, k];
    }
    function ship(g, t) {
      const b = B.ship, f = fr(b), n = Math.floor(b.p + 1e-6), r = m.r, on = S.ship.on, c = m.edC, wb = m.wb.buf, W = m.W, out = (x, y) => (x >= 0 && y >= 0 && x < W && y < m.H ? wb[y * W + x] : 0);
      if (f < 0.5) { const p = loadA(f, t), y = p[1] + (f ? 0 : 0); m.ps = [p[0], p[1]]; if (p[3] < 0.5) motor(g, p[2], p[0], p[1]); ringed(g, bagArt(r, 'gol', 0, 5, 3), p[0], y, on); }
      else {
        const d = r * (1 - 2 * ease.inOutSine(part(f, 0.5, 0.86))); if (f < 0.86) {
          const p = joined(g, c, d, r, 'gol', false, out), wide = part(f, 0.54, 0.62);           // its inside is the outside now
          if (wide > 0) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (Math.hypot(x, y) < r - 1.6) { const X = Math.round(p[0]) + x, Y = Math.round(p[1]) + y; if ((X - c.x) * c.nx + (Y - c.y) * c.ny > -1 && bay(X, Y) < wide * 1.2) g.p(X, Y, out(X, Y)); }
          if (f < 0.6) m.ps = p;
        }
      }
      /* what has been let out drifts off */
      for (let k = n; k > n - 4; k--) { const age = Math.max(0, b.p - k - 0.55), dd = k === n ? Math.max(-r, r * (1 - 2 * ease.inOutSine(part(f, 0.5, 0.86)))) : 0; if (b.p - k < 0.5) continue; for (let i = 0; i < 3; i++) { const u = clamp(age * 3.2 - i * 0.12, 0, 1), far = age * 13 + 10 * hash(i, k, 2), a = (i - 1) * 0.85 + (hash(i, k, 7) - 0.5) * 0.7, tx = -c.ny, ty = c.nx, q = -(ease.outCubic(u) * (12 + far)), z = Math.sin(a) * (ease.outCubic(u) * 15 + age * 9), in0 = [c.x + c.nx * dd + THREE[i][0], c.y + c.ny * dd + THREE[i][1]], p = mix(in0, [c.x + c.nx * q + tx * z, c.y + c.ny * q + ty * z], Math.min(1, u * 1.6)), w = bobOf(t, i * 3 + k, 1.4); if (p[0] < -4 || p[1] < m.top - 20 || p[0] > W + 4) continue; load(g, 0, 5, p[0] + w[0] * u, p[1] + w[1] * u); } }
      const up = part(f, 0.36, 0.66); if (up > 0) {
        if (up < 1) { const d = r * (2 * ease.inOutSine(up) - 1) - 0.5, p = joined(g, m.bud, d, r, 'gol', false, () => ROOM2); if (d > -1) for (const q of THREE) load(g, 0, 5, p[0] + q[0], p[1] + q[1]); }
        else { const u = part(f, 0.66, 1), p = mix(away(m.bud, r - 0.5), alongTrack(m.home, t), ease.inOutSine(u)); m.ps = p; if (u > 0.8) motor(g, m.home, p[0], p[1]); ringed(g, bagArt(r, 'gol', 0, 5, 3), p[0], p[1], on); }
      }
    }
    /* --- out: to a lysosome */
    function acid(g, t) {
      const b = B.acid, f = fr(b), n = Math.floor(b.p + 1e-6), r = m.r, on = S.acid.on, L = m.lys, c = m.lyC, w = bobOf(t, 5, 0.8), rest = [m.tagged[0] + w[0], m.tagged[1] + w[1]], art = lysoArt(L[2]);
      if (on) g.ring(art, L[0], L[1], CREAM);
      g.spr(art, L[0], L[1]);
      for (let i = 0; i < 4; i++) { const a = i * 1.9 + n * 0.7 + t * 0.12, d = L[2] * (0.28 + 0.12 * (i % 3)); load(g, 1, 5, L[0] + Math.cos(a) * d, L[1] + Math.sin(a) * d); }
      const fuse = part(f, 0.44, 0.76);
      if (f < 0.44) { const p = mix(rest, away(c, r + 0.5), ease.inOutSine(part(f, 0.06, 0.42))); m.pt = p; ringed(g, bagArt(r, 'gol', 1, 5, 2, f < 0.05), p[0], p[1], on); shed(g, p[0], p[1], r, part(f, 0.05, 0.3)); }
      else {
        const d = r * (1 - 2 * ease.inOutSine(fuse)); if (fuse < 1) { const p = joined(g, c, d, r, 'gol', false, () => ROSE1); if (f < 0.55) m.pt = p; }
        const v = part(f, 0.54, 0.94); if (f < 0.94) for (const s of [-1, 1]) { const from = away(c, Math.max(d, -5)), a = (s + 1) * 0.95 + (n + 1) * 0.7 + t * 0.12, q = L[2] * (s < 0 ? 0.28 : 0.4), p = mix([from[0] - c.ny * s * 2.4, from[1] + c.nx * s * 2.4], [L[0] + Math.cos(a) * q, L[1] + Math.sin(a) * q], ease.inOutSine(v)); load(g, 1, 5, p[0], p[1]); }
        if (v > 0.2 && v < 0.75) for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.6, d2 = L[2] * 0.62; spark(g, L[0] + Math.cos(a) * d2, L[1] + Math.sin(a) * d2, Math.round(1 + 3 * Math.sin((v - 0.2) / 0.55 * Math.PI)), col(FL[5])); }
      }
      const up = part(f, 0.34, 0.66); if (up > 0) {
        if (up < 1) { const d = r * (2 * ease.inOutSine(up) - 1) - 0.5, p = joined(g, m.gate, d, r, 'gol', true, () => ROOM2); if (d > -1) for (const s of [-1, 1]) load(g, 1, 5, p[0] + s * 2.4, p[1] + 1); }
        else { const p = mix(away(m.gate, r - 0.5), rest, ease.inOutSine(part(f, 0.66, 1))); m.pt = p; ringed(g, bagArt(r, 'gol', 1, 5, 2, true), p[0], p[1], on); }
      }
    }
    const ROSE1 = col(HUE.rose[1]);

    const pores = [[0.1, 'teal'], [0.3, 'violet'], [0.6, 'ice'], [0.7, 'green'], [0.9, 'violet']];
    function scene(g, t) {
      ground(t); g.buf.set(base.buf); m.crowdA.draw(g, t); m.crowdB.draw(g, t);
      A.sheet(g, m.F, { w: m.low ? 5 : 7, ramp: PART.rough, tail: ramp(RK[0], LN[5], LN[4]), shift: t });
      A.sheet(g, m.E, { w: m.low ? 6 : 9, ramp: PART.membrane, tail: ramp(LN[3], LN[5], LN[6]), shift: t * 1.5 });
      pores.forEach(([f, h], i) => { const u = f * (m.tall ? m.W : m.H) + slow(t, i * 2, 2), x = m.tall ? u : m.edge(u), y = m.tall ? m.edge(u) : u, k = m.low ? 0.6 : 0.9; if (Math.hypot(x - m.edC.x, y - m.edC.y) < m.r * 2 + 6) return; const v = m.tall ? [0, 1] : [1, 0], s = A.memo(['pore', h, k, m.tall].join(), () => caps([[-5 * v[0] * k, -5 * v[1] * k, 5 * v[0] * k, 5 * v[1] * k, 4 * k], [6 * v[0] * k + v[1], 6 * v[1] * k + v[0], 7 * v[0] * k - v[1], 7 * v[1] * k - v[0], 3.6 * k, 1]], { ramp: HUE[h].slice(0, 5), lump: 1, dith: 0.2, seed: i + 3 })); g.spr(s, Math.round(x), Math.round(y)); });
      back(g, t);
      if (mv > 0) moving(g, t); else { if (S.stack.on) A.drawRim(g, m.rim, m.W >> 1, m.H >> 1, CREAM); for (let q = 0; q < COUNT; q++) contents(g, q, q - gen, t); }
      m.kept.forEach((p, i) => { const w = bobOf(t, 7 + i, 0.9); g.spr(bagArt(m.r, 'gol', 2, 5, 3), Math.round(p[0] + w[0]), Math.round(p[1] + w[1])); });
      acid(g, t); arrive(g, t); ship(g, t);
    }

    /* ------------------------------------------------------- what a click does */
    const FX = { arrive: { d: 3 }, stack: { d: 3.8 }, ship: { d: 3.4 }, acid: { d: 3.2 }, me: {
      d: 5, start() { const p = seatOn(alongTrack(m.home, V6.t)); fx.home = [him.x, him.y]; fx.on = false; him.speed = Math.max(46, Math.hypot(p[0] - him.x, p[1] - him.y) / 0.8); if (fr(B.ship) > 0.02) B.ship.want = Math.floor(B.ship.p) + 1; him.goTo(p[0], p[1], aboard); },
      at() { const b = B.ship; if (!fx.on && fx.t > 1.3) aboard(); if (fx.on && !fx.off && fx.go === undefined && fr(b) < 0.02) { fx.go = Math.floor(b.p + 1e-6); b.want = fx.go + 1; } if (fx.go !== undefined && !fx.off && b.p > fx.go + 0.52) { fx.off = true; him.let(); him.wobble(1); him.act('cheer', 1); him.push(m.tall ? 0 : -26, m.tall ? 26 : -8); } if (fx.off && b.p > fx.go + 0.86) fx.t = 99; },
      end(f) { him.let(); him.goTo(f.home[0], f.home[1], () => { him.speed = 46; }); }
    } };
    const aboard = () => { if (!fx || fx.k !== 'me' || fx.on) return; fx.on = true; him.hold(() => seatOn(m.ps), RIDE()); };
    /** he sits on top of it; where there is no room above, he hangs on below */
    const seatOn = p => [p[0], p[1] + (m.r + him.R - 3) * (m.tall || m.low ? 1 : -1)], RIDE = () => (m.tall || m.low ? 'hold' : 'ride');
    function begin(k) {
      const again = !V6.motion && fx && fx.k === k; if (fx && fx.k === k && V6.motion && fx.t < fx.def.d * 0.35) return;      // a double click is one click
      stop(); if (again) return;                                                            // motion off: one click shows it, the next puts it back
      const def = FX[k]; fx = { k, def, t: 0, u: 0 };
      api.play('golgi.' + k);
      if (!V6.motion) { if (k === 'me') { B.ship.p = Math.floor(B.ship.p + 1e-6) + 0.24; fx.home = [him.x, him.y]; const p = seatOn(loadA(0.24, V6.t)); him.at(p[0], p[1]); him.hold(() => p, RIDE()); } else { B[k].p = Math.floor(B[k].p + 1e-6); belts(0); B[k].p += HOLD[k]; belts(0); } return; }
      if (def.start) def.start(); else send(B[k]);
    }
    function stop() {
      if (!fx) return; const f = fx; fx = null;
      if (!V6.motion) { rest(); if (f.k === 'me') { him.let(); him.at(f.home[0], f.home[1]); } } else if (f.def.end) f.def.end(f);
    }
    /** every belt with one waiting at its place */
    function rest() { for (const k in B) { const b = B[k]; b.p = b.want = Math.floor(b.p + 1e-6); } mv = 0; }
    function think(dt) {
      if (was !== V6.motion) { const f = fx; fx = null; was = V6.motion; if (f && f.k === 'me') { him.let(); him.at(f.home[0], f.home[1]); } rest(); }
      if (!V6.motion) return;
      belts(dt);
      if (todo.length && mv === 0 && ++tick % 3 === 0) sac(todo.shift());                    // the shapes between two places, one now and then, so that no click has to wait for them
      if (!fx) return;
      fx.t += dt; fx.u = Math.min(1, fx.t / fx.def.d); if (fx.def.at) fx.def.at(fx.u);
      if (fx && fx.t >= fx.def.d) stop();
    }
    function frame(g, t, dt) {
      think(dt); him.update(dt, t); scene(g, t);
      him.draw(g, { outline: S.me.on ? CREAM : null }); way.draw(g, t);
      const k = m.r * 2 + 5, b = m.C, L = m.lys;
      S.arrive.seat(Math.round(m.pa[0]), Math.round(m.pa[1]), k, k); S.ship.seat(Math.round(m.ps[0]), Math.round(m.ps[1]), k, k); S.acid.seat(L[0], L[1], L[2] * 2 + 3, L[2] * 2 + 3);
      S.stack.seat(b[0], b[1], Math.round(m.R * (m.tall ? 2 : 1.7)), Math.round(m.R * (m.tall ? 1.7 : 2)));
      const q = him.box(); S.me.seat(q.x, q.y, q.w, q.h, !him.hidden); H.frame();
    }
    const near = (p, x, y) => p && Math.hypot(x - p[0], y - p[1]) <= m.r + 3;
    const H = A.shapes(api, [
      { S: S.ship, has: (x, y) => near(m.ps, x, y) }, { S: S.arrive, has: (x, y) => near(m.pa, x, y) },
      { S: S.acid, has: (x, y) => near(m.pt, x, y) || Math.hypot(x - m.lys[0], y - m.lys[1]) <= m.lys[2] + 1 },
      { S: S.stack, has: (x, y) => { x |= 0; y |= 0; return x >= 0 && y >= 0 && x < m.W && y < m.H && still.buf[y * m.W + x] !== 0; } }
    ]);
    function pointer(e) {
      if (!m || H.pointer(e)) return;
      if (e.type !== 'down' || e.ui || (e.ev && e.ev.button)) return;
      him.look(e.x, e.y); him.goTo(e.x, e.y, () => him.look(null));
    }
    fresh();
    return {
      layout, frame, pointer, key: ev => him.key(ev), keyup: ev => him.keyup(ev),
      enter() { fx = null; was = V6.motion; fresh(); him.leave(); him.at(m.me[0], m.me[1]); },
      leave() { stop(); H.clear(); him.leave(); },
      rect(to) { if (!m) return null; if (to === 'ribosome') return { x: m.wait[0] - m.r, y: m.wait[1] - m.r, w: m.r * 2, h: m.r * 2 }; return way.rect(); },
      _st: () => ({ m, him, fx, S, H, B, guests })
    };
  } });
})();
