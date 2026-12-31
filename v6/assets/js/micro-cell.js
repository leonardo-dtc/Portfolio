'use strict';
/* v6 · micro-cell.js: inside a cell, the heart of the journey through the
   microscope (round eight; Leonardo, 2026-12-28: "where you can interact with all
   of the organelles, look at their processes").

   One whole animal cell, cut open, about 30 micrometers across: a pixel is about
   0.1 micrometer. The nucleus, the mitochondria, the lysosomes and the
   peroxisomes are drawn at that scale; what would be smaller than a pixel is drawn
   too large (the pores, far fewer than there are; the ribosomes, the vesicles, the
   threads, the two layers of the membrane).

   What has to stay true when something is changed here:
   - The rough ER runs on into the outer skin of the nucleus and into the smooth
     ER: one membrane. The Golgi touches neither; it lives on vesicles.
   - The Golgi stands beside the nucleus, next to the centrosome, its cis face
     (darker, humped) toward the ER, its trans face (paler, hollow) toward the edge.
   - Microtubules start in the centrosome's cloud and end at the edge (plus end).
     Kinesin's loads go out along them, dynein's come in.
   - The two centrioles stand at right angles: one seen from the side, one end on.
   - A ribosome's halves leave the nucleus apart, through pores, and meet outside.
   - Calcium goes back into the smooth ER by itself.
   - What a vesicle carries ends up outside, its skin in the membrane.

   HOW IT IS DRAWN. layout() plans the cell for the frame (WIDE, TALL, LOW: shares of
   the free part of it; k: the size of things) and bakes what stands still. tag[]
   holds, for every pixel, which of the still parts shows there: that is what the
   pointer hits. The membrane is the closed curve E, drawn anew every frame a little
   displaced (swell()), so the edge breathes, and can be pushed out.
   What a click does in place is an effect in FX: draw(g, u) with u 0..1, a
   picture for every u and nothing kept between frames. Motion off: the effect
   stands at its `still`, until the next click. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.micro || !V6.micro.art || !V6.micro.me) return;
  const N = V6.micro, A = N.art, { HUE, PART, TONE, INK, CREAM, WHITE, TAU, ramp, noise } = A;
  const { col, bay, hash, clamp, lerp, rng, ease } = V6, P = V6.PAL, SL = P.slate, PL = P.plum, FL = P.flame, LN = P.ladder.night, TP = P.topic;

  /* the plan of the cell: [u, v] shares of the free frame; sizes in px at k = 1.
     mito: [u, v, length, thickness, turn, bend]; the first of a kind is the one its card stands by */
  const WIDE = {
    nucleus: [0.405, 0.52, 41, 35], rough: { lo: [0.27, 0.35, 0.76, 0.84], hi: [1.4, 1.37, 1.32, 1.25], at: 1.0 }, centrosome: [0.572, 0.255], golgi: [0.665, 0.4, -0.18], smooth: [0.3, 0.85, 1],
    mito: [[0.79, 0.745, 36, 14, -0.3, 2], [0.15, 0.26, 30, 12, 2.1, -2], [0.66, 0.905, 40, 12, 0.02, 1], [0.285, 0.165, 32, 12, -0.12, 1.5], [0.905, 0.36, 28, 12, 1.25, 1]], split: 2,
    lysosome: [[0.72, 0.585, 8], [0.36, 0.1, 5], [0.945, 0.57, 5]], peroxisome: [[0.5, 0.905, 6.5], [0.51, 0.08, 4.5], [0.765, 0.13, 5]],
    ribosome: [0.625, 0.735], out: -0.5, filament: [0.56, 0.6], tubule: [0.79, 0.22], actin: 0.42, membrane: 2.92, cytosol: [0.098, 0.55, 14], me: [0.825, 0.5], tubules: 15
  };
  const TALL = {
    nucleus: [0.485, 0.435, 40, 40], rough: { lo: [0.12, 0.2, 0.62, 0.7], hi: [1.3, 1.26, 1.2, 1.14], at: 0.9 }, centrosome: [0.5, 0.262], golgi: [0.755, 0.285, -0.5], smooth: [0.31, 0.685, 1],
    mito: [[0.755, 0.69, 36, 14, 0.5, 2], [0.24, 0.2, 30, 12, 2.3, -2], [0.62, 0.875, 40, 12, -0.15, 1], [0.885, 0.52, 28, 12, 1.4, 1], [0.19, 0.795, 26, 11, 1.1, 1], [0.62, 0.115, 28, 12, 0.2, 1]], split: 2,
    lysosome: [[0.83, 0.6, 8], [0.42, 0.13, 5], [0.72, 0.95, 5]], peroxisome: [[0.37, 0.79, 6.5], [0.91, 0.42, 4.5], [0.13, 0.33, 5]],
    ribosome: [0.36, 0.9], out: -0.95, filament: [0.76, 0.45], tubule: [0.24, 0.13], actin: 0.95, membrane: 3.05, cytosol: [0.6, 0.79, 13], me: [0.575, 0.665], tubules: 15
  };
  /* the free part is a band of some 55 px under the controls: what has a card stands in it, the rest of the cell goes on behind them */
  const LOW = {
    nucleus: [0.43, 0.5, 40, 35], rough: { lo: [0.6, 0.7, 0.78], hi: [1.34, 1.26, 1.2], at: 1.02 }, centrosome: [0.595, 0.17], golgi: [0.7, 0.5, -0.12], smooth: [0.2, 0.84, 0.86],
    mito: [[0.795, 0.92, 32, 14, 0.1, 1], [0.33, -0.34, 30, 13, 0.3, -2], [0.62, -0.42, 32, 13, -0.2, 1], [0.83, -0.28, 26, 12, 0.9, 1]], split: -1,
    lysosome: [[0.835, 0.5, 8], [0.16, -0.24, 6]], peroxisome: [[0.573, 0.9, 7], [0.48, -0.34, 6]],
    ribosome: [0.68, 0.96], out: -0.3, filament: [0.585, 0.55], tubule: [0.47, 0.03], actin: 0.44, membrane: 2.72, cytosol: [0.17, 0.42, 12], me: [0.94, 0.18], tubules: 12
  };
  const ID = { nucleus: 1, nucleolus: 2, rough: 3, smooth: 4, golgi: 5, microtubule: 6, filament: 7 };

  N.place('cell', { up: 'slide', create(api) {
    const him = N.me({ R: 16, facing: -1 }), way = A.way(api, { next: () => S.nucleus }), W0 = api.words.spots;
    let m = null, tag = null, inner = null, outer = null, base = null, still = null, er = null, mob = null, baseKey = '', nuc = [], neo = null, gol = null, cen = null;
    let fx = null, was = V6.motion, last = { mito: 0, lysosome: 0, peroxisome: 0 }, over = { mito: -1, lysosome: -1, peroxisome: -1 }, spotAt = null, click = null, bud = 9, stretch = 0;
    const go = (key, place, o) => api.spot(key, Object.assign({ travel: true, on: () => { fx = null; api.go(place); } }, o));
    const does = (key, o) => api.spot(key, Object.assign({ on: () => begin(key) }, o));
    const S = {
      up: way.S, in: way.I,
      nucleus: go('nucleus', 'nucleus'), nucleolus: does('nucleolus'), rough: go('rough', 'ribosome'), smooth: does('smooth'), ribosome: does('ribosome'), golgi: go('golgi', 'golgi'), vesicle: does('vesicle'),
      lysosome: go('lysosome', 'lysosome'), peroxisome: does('peroxisome'), mito: go('mito', 'mito'), centrosome: go('centrosome', 'division'), microtubule: go('microtubule', 'skeleton'),
      actin: does('actin'), filament: does('filament'), membrane: go('membrane', 'membrane'), cytosol: does('cytosol'),
      me: api.spot('me', { on: shove })
    };

    /* -------------------------------------------------------------- the plan */
    const RN = 720;
    const wrap = a => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
    /** how far the cell's edge is from its middle in the direction a, at rest */
    const rad = a => { const q = ((a / TAU % 1) + 1) % 1 * RN, i = Math.floor(q); return lerp(m.R[i % RN], m.R[(i + 1) % RN], q - i); };
    const edgePt = (a, d) => { const r = rad(a) - (d || 0); return [m.cx + Math.cos(a) * r, m.cy + Math.sin(a) * r]; };
    function layout(l) {
      way.layout(l); him.fit(l);
      const { W, H, top, bot, fh, tall } = l;
      if (m && m.W === W && m.H === H && m.top === top && m.px === l.px) return;
      const low = fh < 110 && !tall, Q = tall ? TALL : low ? LOW : WIDE, k = low ? clamp(fh / 92, 0.55, 0.9) : tall ? clamp(Math.min(W / 196, fh / 330), 0.8, 1.25) : clamp(Math.sqrt(W * fh / 57000), 0.8, 1.25);
      const old = m, at = (u, v) => [Math.round(W * u), Math.round(top + (bot - top) * v)];
      const y0 = tall ? top + 3 : low ? -18 : 4, y1 = H - 3 + (low ? 10 : 0);
      m = { W, H, px: l.px, top, bot, tall, low, k, Q, at, cx: W / 2, cy: (y0 + y1) / 2, a: W / 2 - (low ? 3 : 5), b: (y1 - y0) / 2, R: new Float32Array(RN) };
      const n = tall ? 2.7 : 2.5;
      for (let i = 0; i < RN; i++) {
        const q = i / RN * TAU, c = Math.abs(Math.cos(q)), s = Math.abs(Math.sin(q));
        m.R[i] = (1 / Math.pow(Math.pow(c / m.a, n) + Math.pow(s / m.b, n), 1 / n)) * (1 - 0.012 + 0.008 * Math.sin(q * 5 + 1) + 0.006 * Math.sin(q * 8 + 2.2));
      }
      const pts = []; for (let i = 0; i < 48; i++) { const q = i / 48 * TAU, r = rad(q); pts.push([m.cx + Math.cos(q) * r, m.cy + Math.sin(q) * r]); }
      const E = m.E = A.curve(pts, { closed: true, step: 1 });
      m.D = Object.assign({}, E, { x: new Float32Array(E.n), y: new Float32Array(E.n) });
      m.th = Float32Array.from(E.x, (x, i) => Math.atan2(E.y[i] - m.cy, x - m.cx));
      m.nuc = at(Q.nucleus[0], Q.nucleus[1]).concat(Q.nucleus[2] * k, Q.nucleus[3] * k);
      m.neo = [Math.round(m.nuc[0] + m.nuc[2] * 0.3), Math.round(m.nuc[1] + m.nuc[3] * 0.16), Math.max(5, Math.round(m.nuc[2] * 0.26))];
      m.cen = at(...Q.centrosome); m.gol = at(Q.golgi[0], Q.golgi[1]).concat(Q.golgi[2]);
      m.mito = Q.mito.map((q, i) => { const p = at(q[0], q[1]); return { x: p[0], y: p[1], len: Math.round(q[2] * k), w: Math.max(8, Math.round(q[3] * k)), turn: q[4], bend: q[5], seed: i * 3 + 2, ph: i * 1.9, split: i === Q.split }; });
      const balls = list => list.map((q, i) => { const p = at(q[0], q[1]); return { x: p[0], y: p[1], r: Math.max(3, Math.round(q[2] * k * 2) / 2), ph: i * 2.3 + 1, seed: i + 1 }; });
      m.lys = balls(Q.lysosome); m.per = balls(Q.peroxisome);
      m.rib = at(...Q.ribosome); m.fil = at(...Q.filament); m.cyt = at(Q.cytosol[0], Q.cytosol[1]).concat(Math.max(8, Math.round(Q.cytosol[2] * k)));
      m.memb = E.th; m.mw = low ? 4 : 5;
      bake();
      const p = at(...Q.me); if (!old || him.busy) him.at(p[0], p[1]); else him.at(him.x / old.W * W, him.y / old.H * H);
      for (const [key, x] of [['nucleus', m.nuc[0]], ['rough', m.nuc[0] - 50 * k], ['smooth', 0], ['ribosome', m.rib[0]], ['golgi', m.gol[0]], ['mito', m.mito[0].x], ['lysosome', m.lys[0].x], ['centrosome', m.cen[0]], ['membrane', 0], ['cytosol', 0], ['actin', W], ['vesicle', W], ['filament', m.fil[0]], ['microtubule', W], ['nucleolus', m.neo[0]], ['peroxisome', m.per[0].x]]) S[key].side(tall ? (key === 'membrane' ? 'right' : m.tallSide && m.tallSide[key] || 'top') : x < W / 2 ? 'right' : 'left');
    }

    /* --------------------------------------------------------------- baking */
    const mark = (s, x, y, id) => { const X = Math.round(x) - s.ax, Y = Math.round(y) - s.ay; for (let j = 0; j < s.H; j++) for (let i = 0; i < s.W; i++) if (s.buf[j * s.W + i]) { const a = X + i, b = Y + j; if (a >= 0 && b >= 0 && a < m.W && b < m.H) tag[b * m.W + a] = id; } };
    const DIM = ramp(LN[5], LN[6], TP.rink[0], SL[3], SL[3], SL[4]);
    function bake() {
      const { W, H, k } = m;
      tag = new Uint8Array(W * H); mob = new V6.Surface(W, H); baseKey = ''; m.rims = {};
      inner = A.water(W, H, 'cell', { seed: 7, light: m.tall ? [0.35, 0.25] : [0.34, 0.28], bright: 0.3, crowd: 0 });
      outer = A.water(W, H, 'cell', { seed: 19, light: [0.1, 0], bright: -0.62, crowd: 0.35, only: (x, y) => Math.hypot(x - m.cx, y - m.cy) > rad(Math.atan2(y - m.cy, x - m.cx)) + 3 });
      m.in = new Uint8Array(W * H);                                                 // 0 outside, 1 inside, 2 in the shade of the edge
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = x - m.cx, dy = y - m.cy, d = rad(Math.atan2(dy, dx)) - Math.hypot(dx, dy); m.in[y * W + x] = d < 0 ? 0 : d < 13 * k && (dx * 0.6 + dy < 0 ? 1 : 0.35) * (1 - d / (13 * k)) > bay(x, y) ? 2 : 1; }
      still = new V6.Surface(W, H);
      far(); threads(); reticulum(); nucleus(); golgi(); centrosome();
      const open = (x, y) => { x |= 0; y |= 0; return x > 0 && y > 0 && x < W && y < H && !tag[y * W + x] && Math.hypot(x - m.cx, y - m.cy) < rad(Math.atan2(y - m.cy, x - m.cx)) - 7; };
      m.roughSeat = heart(ID.rough, m.nuc[0] + (m.nuc[2] + 24 * k) * Math.cos(m.roughAt), m.nuc[1] + (m.nuc[3] + 24 * k) * Math.sin(m.roughAt), 10).concat(30 * k, 34 * k);
      const sm = m.at(m.Q.smooth[0], m.Q.smooth[1]); m.smoothSeat = heart(ID.smooth, sm[0], sm[1], 6);
      const tp = m.at(m.Q.tubule[0], m.Q.tubule[1]); m.tubeSeat = heart(ID.microtubule, tp[0], tp[1], 2); m.fil = heart(ID.filament, m.fil[0], m.fil[1], 2);
      /* the vesicle leaves the Golgi's open side as far along the way out as a finger needs between two targets */
      const V = m.track[0], gs = golgiSeat(), need = Math.max(m.low ? 12 : 19, 44 / m.px); let vs = 0, vb = 1e9;
      for (let i = 0; i < V.n; i++) { const d = Math.hypot(V.x[i] - gs[0], V.y[i] - gs[1]); if (d < vb) { vb = d; vs = i; } }
      while (vs < V.n * 0.8 && Math.hypot(V.x[vs] - gs[0], V.y[vs] - gs[1]) < need) vs++;
      m.budS = vs * V.step;
      m.sd = reach(ID.smooth);
      m.crowd = A.crowd({ W, H, n: Math.round(W * H / 170), seed: 11, r: [1, 2.4], ramp: ramp(TP.rink[0], SL[3], SL[4], SL[5]), only: open });
      m.crowd2 = A.crowd({ W, H, n: Math.round(W * H / 900), seed: 23, r: [1.5, 3.2], amp: 2.2, ramp: ramp(TP.music[0], PL[3], TP.music[1], PL[4]), only: open });
      m.pocket = []; const PK = ['ice', 'violet', 'teal', 'bone', 'blue', 'rose', 'ice', 'plum'], n = Math.round(24 * (m.cyt[2] / 14) * (m.cyt[2] / 14));
      for (let i = 0; i < n; i++) { const a = i * 2.39996, r = m.cyt[2] * 0.98 * Math.sqrt((i + 0.4) / n), q = 1.5 + 1.8 * hash(i, 4, 4); m.pocket.push({ x: m.cyt[0] + Math.cos(a) * r, y: m.cyt[1] + Math.sin(a) * r * 1.12, s: A.protein(Math.round(q * 2) / 2, 1 + i % 7, HUE[PK[i % 8]].slice(0, 5)), i }); }
    }
    /** how far every pixel is from a part, px (the calcium's wave goes by it) */
    function reach(id) {
      const { W, H } = m, d = new Float32Array(W * H); for (let i = 0; i < d.length; i++) d[i] = tag[i] === id ? 0 : 999;
      for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; d[i] = Math.min(d[i], d[i - 1] + 1, d[i - W] + 1, d[i - W - 1] + 1.41, d[i - W + 1] + 1.41); }
      for (let y = H - 2; y >= 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; d[i] = Math.min(d[i], d[i + 1] + 1, d[i + W] + 1, d[i + W + 1] + 1.41, d[i + W - 1] + 1.41); }
      return d;
    }
    const golgiSeat = () => [m.gol[0] - Math.cos(m.gol[2]) * 3 * m.gk, m.gol[1] - Math.sin(m.gol[2]) * 3 * m.gk];
    /** the pixel of a part that has most of its own round it (r px), near x, y */
    function heart(id, x, y, r) {
      let best = [Math.round(x), Math.round(y)], bv = -1e9;
      for (let j = -26; j <= 26; j++) for (let i = -26; i <= 26; i++) { const X = Math.round(x + i), Y = Math.round(y + j); if (T(X, Y) !== id) continue; let n = 0; for (let b = -r; b <= r; b += 2) for (let a = -r; a <= r; a += 2) if (T(X + a, Y + b) === id) n++; const v = n - Math.hypot(i, j) * 0.6; if (v > bv) { bv = v; best = [X, Y]; } }
      return best;
    }
    /** what lies deeper, out of reach: the same parts again, nearly the colour of the water */
    function far() {
      const R = rng(77), { W, H, k } = m;
      for (let i = 0, n = Math.round(W * H / 3300); i < n; i++) {
        const a = R() * TAU, q = Math.sqrt(R()) * 0.9, r = rad(a) * q, x = m.cx + Math.cos(a) * r, y = m.cy + Math.sin(a) * r;
        if (i % 3 === 0) A.tube(still, [[x - 22, y + 6 * R()], [x - 6, y - 7 * R()], [x + 9, y + 6 * R()], [x + 25, y - 4]], { w: 4, ramp: DIM });
        else still.spr(A.mito({ len: Math.round((18 + 10 * R()) * k), w: Math.round((9 + 3 * R()) * k), turn: R() * 3, seed: i, ramp: DIM }), x, y);
      }
      const b = still.buf; for (let i = 0; i < b.length; i++) if (b[i] && (!m.in[i] || b[i] === INK || (i % W + (i / W | 0)) & 1)) b[i] = 0;
    }

    /** microtubules out of the centrosome, and the ropes round the nucleus */
    function threads() {
      const { W, H, k, Q } = m, [cx, cy] = m.cen, n = Q.tubules, track = m.track = [];
      const paint = new V6.Surface(W, H);
      for (let i = 0; i < n; i++) {
        const a0 = i / n * TAU + 0.22 * Math.sin(i * 2.4), e = i === 0 ? edgePt(Q.out, 6) : nearestEdge(cx, cy, a0, 6 + (i % 3) * 5);
        const dx = e[0] - cx, dy = e[1] - cy, l = Math.hypot(dx, dy), sway = (hash(i, 3, 9) - 0.5) * 0.24 * l, r0 = 6 * k;
        let mid = [cx + dx * 0.5 - dy / l * sway, cy + dy * 0.5 + dx / l * sway];
        if (i === 0) mid = [m.gol[0] + Math.cos(m.gol[2]) * 17 * k, m.gol[1] + Math.sin(m.gol[2]) * 17 * k];   // past the Golgi's open side: the way out
        track.push(A.curve([[cx + dx / l * r0, cy + dy / l * r0], mid, e]));
      }
      /* the ropes: a cage round the nucleus, some of them let out to the edge */
      const [nx, ny, rx, ry] = m.nuc, R = rng(5); m.ropes = [];
      for (let i = 0; i < (m.low ? 4 : 8); i++) { const a = -1.15 + i * 0.32 + R() * 0.2, w = 1.5 + R() * 0.9, d = (4 + i % 4 * 5) * k, pts = []; for (let q = 0; q <= 6; q++) { const b = a + (q / 6 - 0.3) * w; pts.push([nx + (rx + d + 2.5 * Math.sin(q * 2.1 + i)) * Math.cos(b), ny + (ry + d + 2.5 * Math.sin(q * 2.1 + i)) * Math.sin(b)]); } m.ropes.push(pts); }
      for (let i = 0; i < (m.low ? 3 : 6); i++) { const a = -0.55 + i * 0.36, e = edgePt(a * (m.tall ? 1.4 : 1), 7), s = [nx + (rx + 3) * Math.cos(a), ny + (ry + 3) * Math.sin(a)], dx = e[0] - s[0], dy = e[1] - s[1], pts = []; for (let q = 0; q <= 6; q++) { const v = Math.sin(q / 6 * Math.PI) * (5 * Math.sin(q * 2.4 + i * 1.7)) * k; pts.push([s[0] + dx * q / 6 - dy / Math.hypot(dx, dy) * v, s[1] + dy * q / 6 + dx / Math.hypot(dx, dy) * v]); } m.ropes.push(pts); }
      m.rope = m.ropes.map(p => A.curve(p));
      paint.buf.fill(0); for (const c of m.rope) A.tube(paint, c, { w: 1, ramp: ramp(PL[2], PL[3], PL[4], PL[4], PL[5]), bead: 3 });
      still.blit(paint, 0, 0); grow(paint, ID.filament);
      paint.buf.fill(0); track.forEach((c, i) => A.tube(paint, c, { w: i % 3 ? 1 : 2, ramp: i % 3 ? ramp(SL[3], SL[4], SL[5], SL[6], SL[6]) : ramp(SL[4], SL[5], SL[6], SL[7], SL[8]), bead: 2 }));
      still.blit(paint, 0, 0); grow(paint, ID.microtubule);
    }
    /** a thread is thin: what lands a pixel beside it counts too */
    function grow(s, id) { const { W, H } = m, b = s.buf; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (b[i] || b[i - 1] || b[i + 1] || b[i - W] || b[i + W]) tag[i] = id; } }
    function nearestEdge(x, y, a, d) { let r = 4; const c = Math.cos(a), s = Math.sin(a); while (r < 600) { const X = x + c * r, Y = y + s * r; if (Math.hypot(X - m.cx, Y - m.cy) > rad(Math.atan2(Y - m.cy, X - m.cx)) - d || (m.low && Y < 0)) break; r += 1; } return [x + c * r, y + s * r]; }

    /** the ER: sheets folded back on themselves round the nucleus, dotted with ribosomes, then a net of tubes */
    function reticulum() {
      const { W, H, k, Q, nuc: [nx, ny, rx, ry] } = m, q = Q.rough, w = m.low ? 3 : 4, pitch = (m.low ? 7 : 9) * (m.low ? 1 : Math.min(1.08, k));
      const pt = (d, a) => { const b = Math.max(0, Math.sin(a)); return [nx + (rx + d) * Math.cos(a), ny + (ry + d * (1 - 0.16 * b)) * Math.sin(a)]; };
      const a0 = q.lo[0] * Math.PI, a1 = q.hi[0] * Math.PI, n = q.lo.length, pts = [pt(-1, a1 + 0.2), pt(2, a1 + 0.1)];
      let P1 = null;
      for (let j = 0; j < n; j++) {
        const lo = q.lo[j] * Math.PI, hi = q.hi[j] * Math.PI, d = 6.5 + j * pitch, steps = 12, up = j % 2 === 1;
        for (let i = 0; i <= steps; i++) { const u = up ? i / steps : 1 - i / steps, a = lerp(lo, hi, u); pts.push(pt(d + 1.6 * Math.sin(a * 5 + j * 0.9) * (m.low ? 0.6 : 1), a)); }
        if (j < n - 1) { const e = pt(d + pitch / 2, up ? hi + 0.09 : lo - 0.09); pts.push(e); if (!up || !P1) P1 = e; }
      }
      const [sx, sy] = m.at(Q.smooth[0], Q.smooth[1]), z = k * Q.smooth[2];
      const C = A.curve(pts), rough = new V6.Surface(W, H), RB = PART.rough, h = w / 2;
      const put = (i, v, c) => rough.p(Math.round(C.x[i] + C.nx[i] * v), Math.round(C.y[i] + C.ny[i] * v), c);
      for (let i = 0; i < C.n; i++) { const lit = C.nx[i] * -0.56 + C.ny[i] * -0.62; for (let v = -h; v <= h; v += 0.5) { const e = Math.abs(v) > h - 0.9, f = (v > 0 ? lit : -lit); put(i, v, e ? RB[f > 0.45 ? 4 : f > -0.35 ? 3 : 2] : RB[v * lit > 0.3 ? 2 : 1]); } }
      /* the net: nodes and tubes, one shape */
      const NODE = [[-33, -13], [-20, -8], [-7, -4], [7, -5], [21, -4], [-28, 1], [-14, 5], [0, 7], [13, 6], [28, 5], [-10, 14], [5, 16], [20, 14], [34, 11]].map(p => [sx + p[0] * z, sy + p[1] * z * (m.tall ? 1.15 : 0.92)]);
      const LINK = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [1, 5], [1, 6], [2, 7], [3, 8], [4, 8], [4, 9], [5, 6], [6, 7], [7, 8], [8, 9], [6, 10], [7, 11], [8, 12], [10, 11], [11, 12], [9, 13], [12, 13]].map(l => [NODE[l[0]], NODE[l[1]]]);
      let near = NODE[0]; for (const p of NODE) if (Math.hypot(p[0] - P1[0], p[1] - P1[1]) < Math.hypot(near[0] - P1[0], near[1] - P1[1])) near = p;
      LINK.push([P1, near]); m.net = NODE.filter(p => inCell(p[0], p[1], m.low ? 4 : 9)); const NET = LINK.filter(l => l.every(p => inCell(p[0], p[1], m.low ? 3 : 7)) || l[0] === P1);
      const x0 = Math.floor(Math.min(...NODE.map(p => p[0]), P1[0])) - 5, y0 = Math.floor(Math.min(...NODE.map(p => p[1]), P1[1])) - 5, x1 = Math.max(...NODE.map(p => p[0]), P1[0]) + 5, y1 = Math.max(...NODE.map(p => p[1]), P1[1]) + 5, tr = m.low ? 1.7 : 2.3 * Math.min(1.1, k);
      const net = A.form(Math.ceil(x1 - x0), Math.ceil(y1 - y0), (X, Y) => {
        const x = X + x0, y = Y + y0; let b = -1;
        for (const [p, q2] of NET) { const dx = q2[0] - p[0], dy = q2[1] - p[1], L = Math.hypot(dx, dy) || 1, u = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (L * L), 0, 1), bow = Math.sin(u * 3.14) * (dx * dy > 0 ? 1.7 : -1.7) * z, d = Math.hypot(x - p[0] - dx * u + dy / L * bow, y - p[1] - dy * u - dx / L * bow), r = tr + 1.1 * Math.pow(Math.abs(u - 0.5) * 2, 3); if (d < r) b = Math.max(b, Math.sqrt(r * r - d * d)); }
        return b;
      }, { ramp: PART.smooth, dith: 0.15, ax: -x0, ay: -y0 });
      const edge = V6.outlined(rough, INK); edge.ax = edge.ay = 1; rough.ax = rough.ay = 0;
      er = new V6.Surface(W, H); er.spr(net, 0, 0); mark(net, 0, 0, ID.smooth);
      er.spr(edge, 0, 0); mark(rough, 0, 0, ID.rough);
      /* the ribosomes, on the side of the cytosol */
      m.dots = [];
      const every = m.low ? 7 : 6.5;
      for (let s = 10, i = 0; s < C.len - 4; s += every / 2, i++) { const j = Math.min(C.n - 1, Math.round(s / C.step)), v = (i & 1 ? 1 : -1) * (h + 1.1), x = Math.round(C.x[j] + C.nx[j] * v - 0.5), y = Math.round(C.y[j] + C.ny[j] * v - 0.5); if (Math.hypot((x - nx) / (rx + 2.5), (y - ny) / (ry + 2.5)) < 1) continue; m.dots.push([x, y]); er.r(x, y, 2, 2, PL[5]); er.p(x, y, PL[7]); er.p(x + 1, y + 1, PL[4]); }
      for (const d of m.dots) for (let v = 0; v < 2; v++) for (let u = 0; u < 2; u++) { const x = d[0] + u, y = d[1] + v; if (x >= 0 && y >= 0 && x < W && y < H) tag[y * W + x] = ID.rough; }
      m.exit = pt(8, a0 - 0.12); m.roughAt = q.at * Math.PI;
    }
    const inCell = (x, y, d) => Math.hypot(x - m.cx, y - m.cy) < rad(Math.atan2(y - m.cy, x - m.cx)) - (d || 0);

    /** the nucleus, cut open on its right: the shell with its pores, the two skins, loose DNA inside */
    function nucleus() {
      const [nx, ny, rx, ry] = m.nuc, w = Math.ceil(rx) * 2 + 5, h = Math.ceil(ry) * 2 + 5, cx = w >> 1, cy = h >> 1, V = HUE.violet, gap = m.low ? 11 : 13;
      const round = Math.round(TAU * (rx + ry) / 2 / gap); m.pores = [];
      for (let i = 0; i < round; i++) { const a = i / round * TAU + 0.1; if (Math.cos(a) > -0.35) m.pores.push([nx + Math.cos(a) * (rx - 1), ny + Math.sin(a) * (ry - 1), a]); }
      nuc = [];
      for (let f = 0; f < 6; f++) {
        const s = new V6.Surface(w, h); s.ax = cx; s.ay = cy; const q = f / 6 * TAU, ox = Math.cos(q) * 0.3, oy = Math.sin(q) * 0.3;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const dx = x - cx, dy = y - cy, ex = dx / rx, ey = dy / ry, e = Math.sqrt(ex * ex + ey * ey);
          if (e > 1) continue;
          const d = (1 - e) * e / Math.max(0.0001, Math.hypot(dx / (rx * rx), dy / (ry * ry))), nz = Math.sqrt(1 - e * e), belt = Math.sqrt(Math.max(0, 1 - ey * ey)) * rx;
          const cut = -belt * (0.4 + 0.05 * Math.sin(ey * 5 + 0.7)) + (noise(3, dy / 5 + 40, 99, 8) - 0.5) * 2.2, u = dx - cut; let c;
          const lit = ex * -0.56 + ey * -0.62 + nz * 0.55;
          if (u < 0) {                                                                // what is left of the shell, from outside
            const la = Math.asin(clamp(ey, -1, 1)), lo2 = Math.atan2(ex, nz), row = Math.round(la / 0.3), px = lo2 * Math.cos(la) / 0.32 + (row & 1) * 0.5, pd = Math.hypot((px - Math.round(px)) * 0.32 * rx * nz, (la / 0.3 - row) * 0.3 * ry);
            c = pd < 1.1 && d > 3 ? V[0] : pd < 2.1 && d > 3 ? V[lit > 0.7 ? 5 : lit > 0.15 ? 4 : 3] : V[clamp(Math.floor(1.2 + lit * 3.1 + (bay(x, y) - 0.5) * 0.7), 1, 4)];
          } else if (u < 1) c = V[4]; else if (u < 2) c = V[0]; else if (u < 3) c = V[3]; else if (u < 4) c = V[0];
          else {
            const a = Math.atan2(ey, ex), lip = lit * 0.6 - nz * 0.33 > -0.1 ? 1 : 0;
            let pore = 9; for (const p of m.pores) { const r = Math.abs(wrap(Math.atan2(Math.sin(p[2]) * ry, Math.cos(p[2]) * rx) - Math.atan2(dy, dx))) * Math.hypot(dx, dy); if (r < pore) pore = r; }
            if (d < 4.2 && pore < 1.3) c = d < 3 ? TP.rink[1] : V[2];                                 // through the pore we see the cytosol
            else if (d < 3.2 && pore < 2.4) c = V[4 + lip];                                          // where the two skins meet
            else if (d < 1.1) c = V[3 + lip]; else if (d < 2.1) c = V[0]; else if (d < 3.1) c = V[2 + lip];
            else {
              const n1 = noise(x / 6.5 + ox, y / 6 + oy, 99, 3), n2 = noise(x / 5 - oy, y / 6.5 + ox + 30, 99, 4), n3 = noise(x / 9 + oy + 60, y / 9 - ox, 99, 6), clump = noise(x / 5 + ox * 0.6 + 9, y / 5 + 9, 99, 12);
              c = V[clamp(Math.floor(0.95 + (ex * 0.5 + ey * 0.55) * 0.75 + (bay(x, y) - 0.5) * 0.8), 0, 2) ? 1 : 0];
              if (d < 4 + clump * 7 && clump > 0.42) c = V[0];                                         // packed DNA against the wall
              else if (Math.abs(n1 - 0.5) < 0.035) c = V[3]; else if (Math.abs(n1 - 0.5) < 0.075) c = V[2];
              else if (Math.abs(n2 - 0.5) < 0.04) c = V[2]; else if (Math.abs(n3 - 0.5) < 0.03) c = TP.shared[1];
            }
          }
          s.buf[y * w + x] = col(c);
        }
        nuc.push(V6.outlined(s, INK));
      }
      const r = m.neo[2]; neo = A.memo(['neo', r].join(), () => A.blob({ parts: [[-r * 0.22, -r * 0.1, r * 0.72], [r * 0.35, r * 0.12, r * 0.6], [-r * 0.1, r * 0.35, r * 0.5]], ramp: HUE.rose.slice(0, 4), seed: 4, lump: 0.7, dith: 0.5, outline: HUE.violet[0], pick: (x, y, lv) => { const q = noise(x / 2.4, y / 2.4, 99, 77); return q > 0.74 ? HUE.rose[4] : q > 0.66 ? HUE.rose[3] : undefined; } }));
      mark(nuc[0], nx, ny, ID.nucleus); mark(neo, m.neo[0], m.neo[1], ID.nucleolus);
    }

    /** a stack of flat sacs, humped toward the ER, hollow toward the edge, fatter at their rims */
    function golgi() {
      const k = m.low ? 0.66 : m.k, n = 6, len = [15, 19, 21, 21, 19, 14], c = Math.cos(m.gol[2]), s = Math.sin(m.gol[2]), pitch = 5 * Math.max(0.8, k), B = Math.ceil(30 * k) + 4, W = B * 2 + 1;
      const G = HUE.green, face = [[0, 1, 2, 3], [1, 2, 3, 3], [1, 2, 3, 4], [1, 2, 3, 4], [2, 3, 4, 4], [2, 3, 4, 5]].map(q => q.map(i => G[i]));
      gol = new V6.Surface(W, W); gol.ax = gol.ay = B;
      for (let i = n - 1; i >= 0; i--) {
        const L = len[i] * k, x0 = (i - (n - 1) / 2) * pitch, hump = 0.013 / k, wob = i * 1.7, t0 = 1.35 * Math.max(0.85, k);
        const f = A.form(W, W, (X, Y) => {
          const dx = X - B, dy = Y - B, u = dx * c + dy * s, v = -dx * s + dy * c, q = clamp(v, -L, L), xs = x0 + hump * q * q + 0.7 * Math.sin(q * 0.3 + wob), r = t0 + 1.5 * k * Math.pow(Math.abs(q) / L, 4), d = Math.hypot(u - xs, (v - q));
          return d < r ? Math.sqrt(r * r - d * d) + 0.3 : -1;
        }, { ramp: face[i], dith: 0.1, lo: 0.42 });
        gol.blit(f, -1, -1);
      }
      for (let i = 0; i < 9; i++) {                                                             // what leaves its rims and what comes in
        const side = i % 2 ? 1 : -1, j = i % 6, v = side * (len[j] * k + 4 + (i % 3) * 1.5), u = (j - 2.5) * pitch + 0.013 / k * v * v + 1; gol.spr(A.vesicle(m.low ? 1.5 : 2, { ramp: HUE.green.slice(1) }), B + u * c - v * s, B + u * s + v * c);
      }
      mark(gol, m.gol[0], m.gol[1], ID.golgi);
      m.gk = k;
    }

    /** two barrels at right angles in their cloud: one from the side, its long blades in stripes, one end on, its nine blades in a ring */
    function centrosome() {
      const k = m.low ? 0.8 : Math.max(0.95, m.k), r = Math.round(12 * k), W = r * 2 + 5, c = r + 2, B = PART.centriole; cen = new V6.Surface(W, W); cen.ax = cen.ay = c;
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - c, y - c) / r + (noise(x / 3, y / 3, 99, 5) - 0.5) * 0.5; if (d < 1 && (1 - d) * 1.5 > bay(x, y)) cen.p(x, y, d < 0.62 ? PL[3] : PL[2]); }
      const side = V6.sprite(m.low ? ['.aaaaabb.', 'cccccbdkd', 'bbbbbcdkd', 'cccccbdkd', '.bbbbcdd.'] : ['.aaaaaaaaabb.', 'bbbbbbbbbcddd', 'cccccccccbdkd', 'aaaaaaaaacdkd', 'cccccccccbdkd', 'bbbbbbbbbcddd', '.dddddddddcc.'], { a: B[4], b: B[3], c: B[1], d: B[2], k: PL[1] }, { outline: INK });
      const core = cen.core = new V6.Surface(W, W); core.ax = core.ay = c; core.blit(side, Math.round(c - (m.low ? 9 : 12) * k), Math.round(c + (m.low ? 0 : 1)));
      const q = m.low ? 3.6 : 5.3, ex = c + (m.low ? 3 : 4), ey = c - (m.low ? 3 : 4), end = new V6.Surface(W, W);
      for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y); if (d > q) continue; const f = ((Math.atan2(y, x) - d * 0.12) / TAU * 9 + 18.2) % 1, l = -(x + y) / (d || 1); end.p(ex + x, ey + y, d < q - 2.7 ? (d < 0.5 && !m.low ? B[2] : PL[1]) : f < (m.low ? 0 : 0.34) ? PL[2] : B[l > 0.5 ? 4 : l > -0.7 ? 3 : 1]); }
      core.blit(V6.outlined(end, INK), -1, -1); cen.blit(core, 0, 0);
    }

    /* ------------------------------------------------------------- the edge */
    const push = () => (fx && fx.k === 'actin' ? fx.out : 0);
    /** how far the edge stands out, px, in the direction a */
    function swell(a, t) {
      let d = 0.9 * Math.sin(a * 6 + t * 0.55) + 0.6 * Math.sin(a * 11 - t * 0.8);
      const p = push(); if (p) { const q = Math.abs(wrap(a - m.Q.actin)) * rad(m.Q.actin) / (34 * m.k); if (q < 1) d += p * (1 - q * q) * (1 - q * q) * (1 + 0.13 * Math.sin(q * 9 + 1)); }
      return d;
    }
    function shape(t) { const { E, D, th } = m; for (let i = 0; i < E.n; i++) { const d = swell(th[i], t); D.x[i] = E.x[i] + E.nx[i] * d; D.y[i] = E.y[i] + E.ny[i] * d; } }
    const along = a => { let best = 0, bd = 9; for (let i = 0; i < m.E.n; i += 2) { const d = Math.abs(wrap(m.th[i] - a)); if (d < bd) { bd = d; best = i; } } return best; };
    const MP = [[0.02, 'violet', 3.6], [0.075, 'teal', 3], [0.13, 'rose', 3.4], [0.2, 'green', 3], [0.27, 'violet', 3.2], [0.335, 'teal', 3.6], [0.4, 'rose', 3], [0.455, 'green', 3.4], [0.53, 'violet', 3], [0.6, 'teal', 3.4], [0.665, 'rose', 3.2], [0.73, 'green', 3], [0.8, 'violet', 3.6], [0.87, 'teal', 3], [0.94, 'rose', 3.4]];
    function membrane(g, t) {
      const { D, E, mw } = m, hole = fx && fx.hole ? fx.hole : null, o = { w: mw, ramp: PART.membrane, tail: ramp(LN[3], LN[5], LN[6]), shift: t * 1.5 };
      if (hole) { const s = E.len, a = hole.i - hole.r, b = hole.i + hole.r; if (a < 0) A.sheet(g, D, Object.assign({}, o, { from: b, to: s + a })); else if (b > s) A.sheet(g, D, Object.assign({}, o, { from: b - s, to: a })); else { A.sheet(g, D, Object.assign({}, o, { to: a })); A.sheet(g, D, Object.assign({}, o, { from: b })); } }
      else A.sheet(g, D, o);
      MP.forEach(([u, h, r], j) => {                                                       // what stands in it, and drifts with it
        const i = Math.floor(((u + 0.006 * Math.sin(t * 0.21 + j * 2) + 1) % 1) * E.n) % E.n, x = D.x[i], y = D.y[i], nx = E.nx[i], ny = E.ny[i];
        if (hole && Math.abs(i - hole.i) < hole.r + 5) return;
        for (const [q, c] of [[mw / 2 + 2, HUE.green[3]], [mw / 2 + 3, HUE.green[4]], [mw / 2 + 4, HUE.green[3]]]) g.p(Math.round(x + nx * q), Math.round(y + ny * q), c);
        g.p(Math.round(x + nx * (mw / 2 + 4) - ny), Math.round(y + ny * (mw / 2 + 4) + nx), HUE.green[4]);
        g.spr(A.blob({ key: 1, parts: [[nx * 1.4, ny * 1.4, r * (m.low ? 0.7 : 0.86)], [-nx * 1.6, -ny * 1.6, r * (m.low ? 0.6 : 0.72)]], ramp: HUE[h].slice(1), lump: 0, dith: 0 }), Math.round(x), Math.round(y));
      });
    }
    /** the mesh under it: struts that lean both ways, thicker where the cell pushes */
    function actin(g, t, on) {
      const { D, E, k } = m, a0 = m.Q.actin, low = m.low, C = ramp(HUE.red[2], HUE.red[3], HUE.red[4]), p = push();
      const pt = (i, d) => { i = ((Math.round(i) % E.n) + E.n) % E.n; return [Math.round(D.x[i] - E.nx[i] * d), Math.round(D.y[i] - E.ny[i] * d)]; };
      const step = 5, line = (a, b, c) => g.line(a[0], a[1], b[0], b[1], c), n = Math.floor(E.n / step);
      for (let j = 0; j < n; j++) { const i = j * step, up = j & 1; line(pt(i, up ? 6 : 3), pt(i + step, up ? 3 : 6), C[0]); }      // a thin net all the way round
      /* the front: rows of struts, each branching off the one behind it at some 70 degrees */
      const i0 = along(a0), live = fx && fx.k === 'actin', wide = Math.round((live ? 46 : 34) * k / step), row = low ? 4 : 5, rows = low ? 2 : 4;
      for (let r = rows - 1; r >= 0; r--) for (let j = -wide; j <= wide; j++) {
        const q = Math.abs(j) / wide, grow = 1 + p / (rows * row), top = 3 + r * row * grow, bot = top + row * grow; if (bot - 3 > (rows * row * grow) * (1.05 - q * q)) continue;
        const i = i0 + j * step, up = (j + r) & 1, c = C[clamp((on || live ? 2 : 1) + (r === 0 ? 1 : 0) - (r > 2 ? 1 : 0), 0, 2)]; line(pt(i, up ? bot : top), pt(i + step, up ? top : bot), c);
        if (r === 0 && !up) { const e = pt(i, 3); g.p(e[0], e[1], FL[5]); }                          // where the next piece goes on
      }
      if (on) { const n = Math.round(30 * k); for (let i = i0 - n; i <= i0 + n; i++) { const e = pt(i, -m.mw / 2 - 2); g.p(e[0], e[1], CREAM); } }
    }
    /** the ground, the still parts on it. Made again when the water has moved a pixel */
    function ground(t) {
      const key = Math.floor(t * 3) + ',' + Math.floor(t); if (key === baseKey) return; baseKey = key;
      const { W, H } = m, a = m.wa || (m.wa = new V6.Surface(W, H)), b = m.wb || (m.wb = new V6.Surface(W, H));
      inner.draw(a, t); outer.draw(b, t);
      if (!base || base.W !== W || base.H !== H) base = new V6.Surface(W, H);
      const o = base.buf, s = still.buf, I = m.in, dk = ramp(LN[2], LN[3])[1];
      for (let i = 0; i < o.length; i++) o[i] = s[i] || (I[i] === 0 ? b.buf[i] : I[i] === 2 ? dk : a.buf[i]);
    }
    /** rows that slip a pixel to and fro, never all at once: the ER sways */
    const slip = (y, t) => Math.round(0.62 * Math.sin(y * 0.085 + t * 0.7) + 0.35 * Math.sin(y * 0.21 - t * 0.43));
    function swayed(g, s, t) {
      const W = g.W, gb = g.buf, b = s.buf;
      for (let y = 0; y < s.H; y++) {
        if (y >= g.H) break;
        const d = slip(y, t), r = y * s.W;
        for (let x = 0; x < s.W; x++) { const v = b[r + x]; if (v) { const X = x + d; if (X >= 0 && X < W) gb[y * W + X] = v; } }
      }
    }

    /* ------------------------------------------------------- what moves about */
    const mitoArt = o => A.memo(['mt', o.len, o.w, Math.round(o.turn * 1000), o.bend, o.seed, Math.round((o.pinch || 0) * 100)].join(), () => A.mito(o));
    const slow = (t, ph, a) => a * (Math.sin(t * 0.31 + ph) + 0.5 * Math.sin(t * 0.53 + ph * 2.1));
    /** a mitochondrion's pictures now: one, or the two it has split into */
    function mitoNow(q, t) {
      const x = q.x + slow(t, q.ph, 1.6), y = q.y + slow(t, q.ph + 2, 1.3), turn = q.turn + Math.round(slow(t, q.ph + 4, 0.09) / 0.045) * 0.045, bend = q.bend + Math.round(slow(t, q.ph + 1, 0.8)), o = { len: q.len, w: q.w, turn, bend, seed: q.seed };
      if (!q.split) return [[mitoArt(o), x, y]];
      const u = (t / 17 + 0.12) % 1, S1 = v => v * v * (3 - 2 * v), pin = u < 0.3 ? 0 : u < 0.46 ? S1((u - 0.3) / 0.16) : u < 0.84 ? 1 : 1 - S1((u - 0.84) / 0.16), off = u < 0.46 || u > 0.84 ? 0 : Math.sin((u - 0.46) / 0.38 * Math.PI) * 6;
      if (pin < 1) return [[mitoArt(Object.assign(o, { bend: 0, pinch: Math.round(pin * 9) / 9 * 0.86 })), x, y]];
      const l = q.len / 4 + 0.5 + off, h = Object.assign({}, o, { len: Math.round(q.len / 2 + 1), bend: 0 });
      return [[mitoArt(h), x - Math.cos(turn) * l, y - Math.sin(turn) * l], [mitoArt(Object.assign({}, h, { seed: q.seed + 7, turn: turn + Math.round(off * 0.7) * 0.045 })), x + Math.cos(turn) * l, y + Math.sin(turn) * l]];
    }
    const lysoArt = (r, sd) => A.memo(['ly', r, sd].join(), () => { const n = Math.ceil(r) + 1; return A.form(n * 2 + 1, n * 2 + 1, (x, y) => { const d = r * r + r * 0.5 - (x - n) * (x - n) - (y - n) * (y - n); return d < 0 ? -1 : Math.sqrt(d); }, { ramp: PART.lysosome, dith: 0.3, pick(x, y, lv) { const d = Math.hypot(x - n, y - n), R = HUE.rose; if (d > r - 1.2) return R[clamp(lv + 1, 2, 5)]; const q = noise(x / 1.8 + sd * 9, y / 1.8, 99, 41); return q > 0.72 ? FL[3] : q > 0.6 ? PL[5] : q < 0.26 ? PL[1] : R[lv > 2 ? 1 : 0]; } }); });
    /** a crystal of enzyme in the middle of a pale ball */
    const peroArt = (r, sd) => A.memo(['pe', r, sd].join(), () => { const n = Math.ceil(r) + 1, I = HUE.ice; return A.form(n * 2 + 1, n * 2 + 1, (x, y) => { const d = r * r + r * 0.5 - (x - n) * (x - n) - (y - n) * (y - n); return d < 0 ? -1 : Math.sqrt(d); }, { ramp: PART.peroxisome, dith: 0.25, pick(x, y, lv) { const dx = x - n, dy = y - n, d = Math.hypot(dx, dy), c = r * 0.52; if (d > r - 1.2) return I[clamp(lv + 1, 2, 5)]; const u = Math.abs(dx + dy * 0.4), v = Math.abs(dy - dx * 0.3); if (u + v * 0.5 < c && v < c * 0.95) return (Math.abs(dx + dy) & 1) || r < 5 ? I[5] : TP.rink[2]; return I[clamp(lv - 1, 0, 2)]; } }); });

    /* loads on the microtubules: kinesin's go out, dynein's come back */
    function traffic(g, t) {
      m.track.forEach((C, i) => {
        if (i === 0 && fx && fx.k === 'vesicle') return;
        const n = C.len > 70 ? 2 : 1;
        for (let j = 0; j < n; j++) {
          const out = (i + j) % 3 !== 0, v = (6 + 3 * hash(i, j, 5)) * m.k, L = C.len + 26, s0 = (t * v + hash(i, j, 7) * L) % L; if (s0 > C.len) continue;
          const s = out ? s0 : C.len - s0, p = A.at(C, s), side = out ? 1 : -1, r = m.low ? 1.5 : 1.5 + Math.round(hash(i, j, 8) * 2) / 2, st = Math.floor(s0 / 2) & 1;
          const nx = Math.sin(p[2]), ny = -Math.cos(p[2]), x = p[0] + nx * side * (r + 2), y = p[1] + ny * side * (r + 2);
          if (tag[Math.round(y) * m.W + Math.round(x)] === ID.nucleus || tag[Math.round(y) * m.W + Math.round(x)] === ID.nucleolus || tag[Math.round(p[1]) * m.W + Math.round(p[0])] === ID.golgi) continue;
          g.p(p[0] + nx * side + Math.cos(p[2]) * st, p[1] + ny * side + Math.sin(p[2]) * st, out ? HUE.violet[4] : FL[3]);      // the motor's feet
          g.spr(A.vesicle(r, { ramp: out ? HUE.green.slice(1) : PART.vesicle }), x, y);
        }
      });
      /* from the ER to the Golgi: four at a time, across the gap */
      const e = m.exit, G = m.gol, gx = G[0] - Math.cos(G[2]) * 17 * m.gk, gy = G[1] - Math.sin(G[2]) * 17 * m.gk;
      for (let i = 0; i < 4; i++) { const u = (t * 0.13 + i / 4) % 1, w = ease.inOutSine(clamp(u * 1.15, 0, 1)); if (u > 0.87) continue; const x = lerp(e[0], gx, w) + Math.sin(w * 3.1) * 7 * m.k + slow(t, i, 0.8), y = lerp(e[1], gy, w) + slow(t, i + 3, 0.8); g.spr(A.vesicle(m.low ? 1.5 : 2, { ramp: PART.rough }), x, y); }
    }

    /* --------------------------------------------------- what a click does */
    const FX = {
      /* the two halves of a ribosome leave by different pores and close up outside */
      nucleolus: { d: 3, still: 0.8, draw(g, u) {
        const [nx, ny] = m.nuc, P0 = m.pores.filter(p => Math.cos(p[2]) > 0.3).sort((a, b) => wrap(a[2]) - wrap(b[2]));
        for (let i = 0; i < P0.length - 1; i++) {
          const late = 0.3 * hash(i, 3, 3), v = clamp((u - late) / 0.55, 0, 1), a = P0[i], b = P0[(i + 1) % P0.length], out = (10 + 8 * (i & 1)) * m.k, am = a[2] + wrap(b[2] - a[2]) / 2, Q1 = [nx + (m.nuc[2] + out) * Math.cos(am), ny + (m.nuc[3] + out) * Math.sin(am)];
          if (v <= 0) continue;
          const leg = (p, side) => { const o = 5, pre = [p[0] - Math.cos(p[2]) * o, p[1] - Math.sin(p[2]) * o], post = [p[0] + Math.cos(p[2]) * o, p[1] + Math.sin(p[2]) * o], s0 = [m.neo[0] + side * 3, m.neo[1] + (i % 3 - 1) * 3]; return v < 0.4 ? mix2(s0, pre, ease.inOutSine(v / 0.4)) : v < 0.6 ? mix2(pre, post, (v - 0.4) / 0.2) : mix2(post, [Q1[0], Q1[1] + side * (v < 0.98 ? 3 : 0)], ease.inOutSine((v - 0.6) / 0.4)); };
          if (v < 1) { const L = leg(a, 1), M = leg(b, -1); halves(g, M[0], M[1], L[0], L[1]); }
          else { const w = clamp((u - late - 0.55) / 0.12, 0, 1); g.spr(A.ribosome(7), Q1[0], Q1[1]); if (w < 1) spark(g, Q1[0], Q1[1], 6); }
        }
      } },
      /* calcium runs out of the tubes, spreads, and is pumped back in */
      smooth: { d: 3.2, still: 0.3, front: u => (m.low ? 26 : 44) * m.k * (u < 0.45 ? ease.outQuad(u / 0.45) : 1 - ease.inOutSine((u - 0.45) / 0.55)), under(g, u) {
        const r = FX.smooth.front(u), D = m.sd, W = m.W, a = HUE.teal[3], b = HUE.teal[2], thick = 16 * m.k, faint = u < 0.45 ? 1 : 0.8;
        for (let y = 0, i = 0; y < m.H; y++) for (let x = 0; x < W; x++, i++) { const d = D[i]; if (d < 1 || d > r || !m.in[i]) continue; const q = 1 - (r - d) / thick, v = Math.max(q, 0.1) * faint; if (v > bay(x, y)) g.p(x, y, q > 0.78 ? a : b); }
      }, draw(g, u) {
        const r = FX.smooth.front(u), n = m.low ? 40 : 90; if (r < 2) return;
        for (let i = 0; i < n; i++) { const p = m.net[i % m.net.length], a = hash(i, 1, 6) * TAU, d = (3 + r * 1.1) * (0.35 + 0.65 * Math.sqrt(hash(i, 2, 6))), x = p[0] + Math.cos(a) * d + slow(u * 9, i, 1), y = p[1] + Math.sin(a) * d + slow(u * 9, i + 2, 1); if (inCell(x, y, 6) && T(x, y) !== ID.nucleus) A.mol(g, 'calcium', x, y, 1); }
      } },
      /* a free ribosome runs along its message; the chain grows, comes off and folds */
      ribosome: { d: 3.2, still: 0.68, draw(g, u) { printer(g, u); } },
      vesicle: { d: 3, still: 0.9, draw(g, u) { ship(g, u); } },
      /* a fat goes in; water and small bubbles of oxygen come out */
      peroxisome: { d: 2.2, still: 0.6, draw(g, u) {
        const q = m.per[last.peroxisome] || m.per[0], p = ballAt(q, V6.t), r = q.r;
        if (u < 0.28) A.mol(g, 'fat', p[0] - r - 9 * (1 - u / 0.28) + 2, p[1], 1);
        for (let i = 0; i < 24; i++) { const v = (u - 0.2 - i * 0.02) / 0.34; if (v <= 0 || v >= 1) continue; const a = -Math.PI / 2 + (hash(i, 3, 8) - 0.5) * 2.4, d = r * 0.4 + v * (12 + 9 * hash(i, 4, 8)), x = p[0] + Math.cos(a) * d + Math.sin(v * 9 + i) * 1.2, y = p[1] + Math.sin(a) * d - v * 3; if (i % 3 === 0) A.mol(g, 'water', x, y, 1); else if (v < 0.8) bubble(g, x, y, Math.round(v * 3 + (i % 2) * 0.6)); else if (i % 2) spark(g, x, y, 2); }
      } },
      /* the mesh grows at its tips and pushes the edge out; he rides it */
      actin: { d: 3, still: 0.55, start() { fx.home = [him.x, him.y]; him.hold(() => rideAt(m.Q.actin), 'ride'); }, at(u) { fx.out = (m.low ? 7 : 13) * m.k * (u < 0.2 ? 0 : u < 0.55 ? ease.outCubic((u - 0.2) / 0.35) : u < 0.72 ? 1 : 1 - ease.inOutSine((u - 0.72) / 0.28)); }, end(f) { him.let(); him.goTo(f.home[0], f.home[1]); }, draw() {} },
      /* the whole cell is pulled wide; the ropes go straight and hold it */
      filament: { d: 2.6, still: 0.5, at(u) { stretch = u < 0.3 ? ease.outCubic(u / 0.3) : u < 0.62 ? 1 + 0.06 * Math.sin(u * 60) : 1 - ease.outBack(clamp((u - 0.62) / 0.3, 0, 1)); }, end() { stretch = 0; }, draw(g, u) {
        const w = clamp(stretch, 0, 1); m.ropes.forEach((p, i) => { const a = p[0], b = p[p.length - 1], n = p.length - 1; A.tube(g, p.map((q, j) => (i < (m.low ? 4 : 8) ? q : [lerp(q[0], lerp(a[0], b[0], j / n), w), lerp(q[1], lerp(a[1], b[1], j / n), w)])), { w: 2, ramp: HUE.bone.slice(1), twist: 5, ink: null }); });
      } },
      cytosol: { d: 3.4, still: 0.4, start() { him.push(30, -20); }, at(u) { if (V6.motion && u < 0.85 && Math.floor(u * 22) !== fx.n) { fx.n = Math.floor(u * 22); const a = hash(fx.n, 5, 3) * TAU; him.push(Math.cos(a) * 24, Math.sin(a) * 24); } }, draw(g, u) { jostle(g, u); } }
    };
    const mix2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    const spark = (g, x, y, r) => { x = Math.round(x); y = Math.round(y); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.p(x + a * r, y + b * r, WHITE); };
    const BUB = [['ws'], ['.w.', 'w.s', '.s.'], ['.ww.', 'w..s', 'w..s', '.ss.'], ['.www.', 'w...s', 'w...s', 's...s', '.sss.']].map(r => V6.sprite(r, { w: WHITE, s: SL[7] })), bubble = (g, x, y, r) => g.blit(BUB[clamp(r, 0, 3)], Math.round(x) - r, Math.round(y) - r);
    const ballAt = (q, t) => [q.x + slow(t, q.ph, 1.3), q.y + slow(t, q.ph + 2, 1.3)];
    function rideAt(a) { const r = rad(a) + swell(a, V6.t) - him.R - m.mw / 2 - 3; return [m.cx + Math.cos(a) * r, m.cy + Math.sin(a) * r]; }
    const AA = i => A.molecule('amino', 1, Math.floor(hash(i, 6, 2) * 8));
    /** the free ribosome on its message, u 0..1 through one protein (u < 0: it waits) */
    function printer(g, u) {
      const [x0, y0] = m.rib, half = (m.low ? 11 : 17) * m.k, t = V6.t, wave = x => 2 * Math.sin(x * 0.28 + t * 0.9), run = u < 0 ? 0.12 : lerp(0.12, 0.86, clamp(u / 0.6, 0, 1)), rx = lerp(-half, half, run), sz = m.low ? 7 : 9;
      for (let x = -half; x <= half; x += 0.5) g.p(Math.round(x0 + x), Math.round(y0 + wave(x)), Math.floor(x / 2) & 1 ? TP.shared[2] : TP.shared[3]);
      const n = u < 0 ? 2 : Math.min(10, 2 + Math.floor(clamp(u / 0.6, 0, 1) * 9)), fold = clamp((u - 0.62) / 0.2, 0, 1), R0 = [x0 + rx, y0 + wave(rx)];
      const chain = i => [R0[0] - 1 - i * 2.6 + Math.sin(i * 1.3 + t * 2) * 1.2, R0[1] + 6 + i * 0.6 + Math.sin(i * 0.9 + t * 1.6) * 1.8];
      const ball2 = i => { const a = i * 2.4, r = Math.sqrt(i) * 1.5, c = [R0[0] - 12, R0[1] + 5 - 9 * clamp((u - 0.8) / 0.2, 0, 1)]; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; };
      for (let i = n - 1; i >= 0; i--) { const p = mix2(chain(i), ball2(i), ease.inOutSine(fold)); g.spr(AA(i), p[0], p[1]); }
      const off = clamp((u - 0.84) / 0.16, 0, 1);                                          // done: the halves let go, and two others close on the start
      if (off <= 0) { if (S.ribosome.on) g.ring(A.ribosome(sz), Math.round(R0[0]), Math.round(R0[1]), CREAM); g.spr(A.ribosome(sz), R0[0], R0[1]); }
      else { const X = x0 - half * 0.76, Y = y0 + wave(-half * 0.76), d = 7 * (1 - off); halves(g, R0[0] + off * 3, R0[1] - 2 - off * 5, R0[0] + off * 2, R0[1] + 2 + off * 6); halves(g, X, Y - 2 - d, X, Y + 2 + d); }
      if (fold > 0.95 && u < 0.92) spark(g, ball2(0)[0], ball2(0)[1], 6);
    }
    /** the two parts of a ribosome, small at x, y, large at X, Y */
    const HALF = (k, rows, ay) => A.memo('half' + k, () => V6.sprite(rows, { a: PL[7], b: PL[6], c: PL[4] }, { outline: INK, ax: 2, ay }));
    const small = () => HALF('s', ['.aab', 'abbc'], 1), large = () => HALF('l', ['.aab.', 'aabbc', 'abbbc', '.bcc.'], 2);
    function halves(g, x, y, X, Y) { g.spr(small(), x, y); g.spr(large(), X, Y); }
    /** a load from the Golgi to the edge: it buds, rides, docks, opens */
    const dockAt = () => { const C = m.track[0], i = along(Math.atan2(C.y[C.n - 1] - m.cy, C.x[C.n - 1] - m.cx)); return i; };
    function ship(g, u) {
      const C = m.track[0], r = m.low ? 3.5 : 5, s0 = m.budS, end = C.len - r + 4, i = dockAt(), s = u < 0.18 ? s0 : lerp(s0, end, ease.inOutSine(clamp((u - 0.18) / 0.5, 0, 1))), p = A.at(C, s), side = lerp(u < 0.18 ? r + 1 : r + 2, 0, clamp((u - 0.6) / 0.1, 0, 1)), x = p[0] + Math.sin(p[2]) * side, y = p[1] - Math.cos(p[2]) * side;
      if (u >= 0.18 && u < 0.66) { const st = Math.floor(s / 3) & 1; g.p(p[0] + Math.sin(p[2]) + st, p[1] - Math.cos(p[2]), HUE.violet[4]); g.p(p[0] + Math.sin(p[2]) - 1 + st, p[1] - Math.cos(p[2]), HUE.violet[3]); }
      const E = m.E, D = m.D, ex = D.x[i], ey = D.y[i], nx = E.nx[i], ny = E.ny[i], open = clamp((u - 0.7) / 0.14, 0, 1), flat = clamp((u - 0.84) / 0.12, 0, 1);
      if (fx) fx.hole = u > 0.7 && flat < 1 ? { i, r: Math.round((1.5 + open * (r - 1)) * (1 - flat)) } : null;
      if (u < 0.7) { const q = u < 0.18 ? 0.6 + 0.4 * u / 0.18 : 1; g.spr(A.vesicle(Math.max(2, Math.round(r * q * 2) / 2), { ramp: HUE.green.slice(1), load: HUE.flame }), x, y); }
      else if (flat < 1) {                                                             // an open bowl in the edge, its skin already part of it
        const c = [ex - nx * (r * (1 - flat)), ey - ny * (r * (1 - flat))], R = r;
        for (let a = 0; a < 40; a++) { const q = a / 40 * TAU, vx = Math.cos(q), vy = Math.sin(q), f = vx * nx + vy * ny; if (f > 0.75 - open * 0.7) continue; const X = Math.round(c[0] + vx * R), Y = Math.round(c[1] + vy * R * 1); g.p(X, Y, HUE.green[f < -0.4 ? 3 : 4]); g.p(Math.round(c[0] + vx * (R + 1)), Math.round(c[1] + vy * (R + 1)), INK); }
      }
      if (open > 0) for (let j = 0; j < 9; j++) { const v = clamp((u - 0.72 - j * 0.012) / 0.26, 0, 1); if (v <= 0) continue; const a = (hash(j, 1, 9) - 0.5) * 1.7, d = -r + v * (14 + 8 * hash(j, 2, 9)), cx = nx * Math.cos(a) - ny * Math.sin(a), cy = nx * Math.sin(a) + ny * Math.cos(a); g.spr(AA(j), ex + (v < 0.3 ? nx : cx) * d, ey + (v < 0.3 ? ny : cy) * d); }
    }
    /** closer round him: the proteins he is among, large enough to see them knock */
    function jostle(g, u) {
      const w = u < 0.12 ? u / 0.12 : u > 0.84 ? (1 - u) / 0.16 : 1, hues = ['ice', 'violet', 'teal', 'bone', 'blue', 'rose'], n = m.low ? 22 : 34;
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996 + 0.5 * Math.sin(u * 14 + i * 1.7), d = him.R + 3 + 22 * m.k * Math.sqrt((i + 0.5) / n) + 2.6 * Math.sin(u * 40 + i * 2.1) + 1.8 * Math.sin(u * 63 + i), r = Math.round((2 + 3.2 * hash(i, 1, 4)) * w * 2) / 2; if (r < 1) continue;
        const x = him.x + Math.cos(a) * d, y = him.y + Math.sin(a) * d; if (y < m.top - 4) continue;
        g.spr(A.protein(r, 1 + i % 7, HUE[hues[i % 6]].slice(0, 5)), Math.round(x), Math.round(y));
      }
    }

    function begin(k) {
      if (fx && fx.k === k && V6.motion && fx.t < fx.def.d * 0.35) return;                    // a double click is one click
      const again = !V6.motion && fx && fx.k === k; stop(); if (again) return;                // motion off: one click shows it, the next puts it back
      const def = FX[k]; fx = { k, def, t: 0, u: 0, out: 0, hole: null, n: -1 };
      if (k === 'vesicle') bud = 0;
      if (def.start) def.start();
      api.play('cell.' + k);
      if (!V6.motion) { fx.u = def.still; if (def.at) def.at(fx.u); }
    }
    function stop() { if (!fx) return; const f = fx; fx = null; stretch = 0; if (f.def.end) f.def.end(f); if (f.k === 'vesicle') bud = 0; }
    function shove() { if (fx && fx.k === 'actin') stop(); const a = Math.atan2(m.cy - him.y, m.cx - him.x) + (hash(Math.round(him.x), Math.round(him.y), 3) - 0.5) * 1.6; him.push(Math.cos(a) * 110, Math.sin(a) * 90); if (V6.motion) him.act('cheer', 0.9); api.play('cell.me'); }
    function think(dt) {
      if (was !== V6.motion) { was = V6.motion; stop(); }
      bud += dt;
      if (!fx) return;
      if (!V6.motion) { fx.u = fx.def.still; return; }
      fx.t += dt; fx.u = Math.min(1, fx.t / fx.def.d);
      if (fx.def.at) fx.def.at(fx.u);
      if (fx.t >= fx.def.d) stop();
    }

    /* ------------------------------------------------- what the pointer finds */
    const T = (x, y) => { x = Math.floor(x); y = Math.floor(y); return x >= 0 && y >= 0 && x < m.W && y < m.H ? tag[y * m.W + x] : 0; };
    const among = (list, key, x, y, pad) => { for (let i = 0; i < list.length; i++) { const p = ballAt(list[i], V6.t); if (Math.hypot(x - p[0], y - p[1]) <= list[i].r + (pad || 1)) { last[key] = i; return true; } } return false; };
    const rim2 = (x, y) => { const dx = x - m.cx, dy = y - m.cy, a = Math.atan2(dy, dx); return rad(a) + swell(a, V6.t) - Math.hypot(dx, dy); };
    const budAt = () => { const C = m.track[0], p = A.at(C, m.budS), r = (m.low ? 3.5 : 5) + 1; return [p[0] + Math.sin(p[2]) * r, p[1] - Math.cos(p[2]) * r]; };
    const H = A.shapes(api, [
      { S: S.vesicle, has: (x, y) => { const p = budAt(); return Math.hypot(x - p[0], y - p[1]) < (m.low ? 5 : 7); } },
      { S: S.ribosome, has: (x, y) => Math.abs(x - m.rib[0]) < (m.low ? 13 : 19) * m.k && Math.abs(y - m.rib[1]) < 9 },
      { S: S.centrosome, has: (x, y) => Math.hypot(x - m.cen[0], y - m.cen[1]) < cen.ax - 2 },
      { S: S.lysosome, has: (x, y) => among(m.lys, 'lysosome', x, y) }, { S: S.peroxisome, has: (x, y) => among(m.per, 'peroxisome', x, y) },
      { S: S.mito, has: (x, y) => { for (let i = 0; i < m.mito.length; i++) for (const [s, sx, sy] of mitoNow(m.mito[i], V6.t)) if (A.inside(s, sx, sy, x, y)) { last.mito = i; return true; } return false; } },
      { S: S.golgi, has: (x, y) => T(x, y) === ID.golgi }, { S: S.nucleolus, has: (x, y) => T(x, y) === ID.nucleolus }, { S: S.nucleus, has: (x, y) => T(x, y) === ID.nucleus },
      { S: S.rough, has: (x, y) => T(x, y) === ID.rough || (T(x, y) === 0 && [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(q => T(x + q[0], y + q[1]) === ID.rough).length > 1) },
      { S: S.smooth, has: (x, y) => T(x, y) === ID.smooth || (T(x, y) === 0 && [[3, 0], [-3, 0], [0, 3], [0, -3]].filter(q => T(x + q[0], y + q[1]) === ID.smooth).length > 1) },
      { S: S.actin, has: (x, y) => { const d = rim2(x, y), q = Math.abs(wrap(Math.atan2(y - m.cy, x - m.cx) - m.Q.actin)) * rad(m.Q.actin); return d > m.mw / 2 + 1 && d < (m.low ? 13 : 20) * m.k + push() && q < 30 * m.k; } },
      { S: S.membrane, has: (x, y) => { const d = rim2(x, y); if (d < m.mw / 2 + 1.5 && d > -m.mw / 2 - 3) { spotAt = Math.atan2(y - m.cy, x - m.cx); return true; } return false; } },
      { S: S.cytosol, has: (x, y) => Math.hypot(x - m.cyt[0], y - m.cyt[1]) < m.cyt[2] },
      { S: S.filament, has: (x, y) => T(x, y) === ID.filament }, { S: S.microtubule, has: (x, y) => T(x, y) === ID.microtubule }
    ]);

    /* ------------------------------------------------------------- the frame */
    /** the cream line of a still part, from tag[]: closed over its own small gaps */
    function lineOf(id, close, wide) {
      if (m.rims[id]) return m.rims[id];
      const { W, H } = m, a = new Uint8Array(W * H); for (let i = 0; i < a.length; i++) a[i] = tag[i] === id || (id === ID.nucleus && tag[i] === ID.nucleolus) ? 1 : 0;
      const spread = (b, v, r) => { let q = b; for (let k = 0; k < r; k++) { const n = q.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (q[i] !== v && (q[i - 1] === v || q[i + 1] === v || q[i - W] === v || q[i + W] === v)) n[i] = v; } q = n; } return q; };
      let b = close ? spread(spread(a, 1, close), 0, close) : a; for (let i = 0; i < a.length; i++) if (a[i]) b[i] = 1;
      if (wide) b = spread(b, 1, wide);
      const out = []; for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { const i = y * W + x; if (!b[i] && (b[i - 1] || b[i + 1] || b[i - W] || b[i + W])) out.push(x, y); }
      return (m.rims[id] = out);
    }
    const cream = (g, l, t) => { for (let i = 0; i < l.length; i += 2) g.p(l[i] + slip(l[i + 1], t), l[i + 1], CREAM); };
    const ringed = (g, s, x, y, on) => { x = Math.round(x); y = Math.round(y); if (on) g.ring(s, x, y, CREAM); g.spr(s, x, y); };

    function scene(g, t) {
      const { W, H, k } = m;
      ground(t); shape(t);
      if (g.W === W && g.H === H && !g.ox && !g.oy) g.buf.set(base.buf); else g.blit(base, 0, 0);
      const p = push();
      if (p) { const a0 = m.Q.actin, ex = edgePt(a0), r = Math.round(44 * k), wb = inner; for (let y = Math.max(0, Math.round(ex[1] - r)); y < Math.min(H, ex[1] + r); y++) for (let x = Math.max(0, Math.round(ex[0] - r)); x < Math.min(W, ex[0] + r); x++) if (!m.in[y * W + x] && rim2(x, y) > 0) g.p(x, y, m.wa.buf[y * W + x]); }
      if (fx && fx.def.under) fx.def.under(g, fx.u);
      m.crowd.draw(g, t); m.crowd2.draw(g, t);
      if (S.filament.on && !(fx && fx.k === 'filament')) m.rope.forEach(c => { A.tube(g, c, { w: 1, ramp: [CREAM, CREAM, CREAM], off: 1.6 }); A.tube(g, c, { w: 1, ramp: HUE.bone.slice(1), bead: 3 }); });
      if (S.microtubule.on) m.track.forEach(c => { A.tube(g, c, { w: 3, ramp: [CREAM, CREAM, CREAM] }); A.tube(g, c, { w: 1, ramp: PART.tubule, bead: 2 }); });
      if (fx && fx.k === 'filament') fx.def.draw(g, fx.u);
      if (S.rough.on) cream(g, lineOf(ID.rough, 5, 2), t); if (S.smooth.on) cream(g, lineOf(ID.smooth, 2), t);
      swayed(g, er, t);
      for (let i = 0; i < m.dots.length; i++) if (hash(i, Math.floor(t * 1.5 + hash(i, 1, 2)), 4) > 0.955) g.r(m.dots[i][0] + slip(m.dots[i][1], t), m.dots[i][1], 2, 2, WHITE);   // one more link added
      /* the nucleus */
      const [nx, ny] = m.nuc, f = nuc[Math.floor(t * 1.6) % 6], nb = Math.round(slow(t, 2, 0.5));
      if (S.nucleus.on || way.lit) g.ring(f, nx, ny, CREAM);
      g.spr(f, nx, ny); ringed(g, neo, m.neo[0] + nb, m.neo[1], S.nucleolus.on);
      /* the Golgi, the loads, the rest of them */
      const gy = m.gol[1] + Math.round(slow(t, 5, 0.6)); ringed(g, gol, m.gol[0], gy, S.golgi.on);
      traffic(g, t);
      g.spr(cen, m.cen[0], m.cen[1]); if (S.centrosome.on) ringed(g, cen.core, m.cen[0], m.cen[1], true);
      m.per.forEach((q, i) => { const b = ballAt(q, t), hit = fx && fx.k === 'peroxisome' && i === last.peroxisome; ringed(g, peroArt(q.r, q.seed), b[0] + (hit && V6.motion ? Math.round(Math.sin(fx.t * 50) * 0.6) : 0), b[1], S.peroxisome.on && i === last.peroxisome); });
      m.lys.forEach((q, i) => { const b = ballAt(q, t); ringed(g, lysoArt(q.r, q.seed), b[0], b[1], S.lysosome.on && i === last.lysosome); });
      m.mito.forEach((q, i) => { for (const [s, x, y] of mitoNow(q, t)) ringed(g, s, x, y, S.mito.on && i === last.mito); });
      /* the open pocket of cytosol */
      const jig = q => [Math.round(q.x + 1.1 * Math.sin(t * (1 + 0.3 * (q.i % 4)) + q.i * 2)), Math.round(q.y + 1.1 * Math.sin(t * (1.2 + 0.2 * (q.i % 5)) + q.i * 3.3))];
      if (S.cytosol.on) for (const q of m.pocket) { const p2 = jig(q); g.ring(q.s, p2[0], p2[1], CREAM); }
      for (const q of m.pocket) { const p2 = jig(q); g.spr(q.s, p2[0], p2[1]); }
      if (!(fx && fx.k === 'ribosome')) printer(g, -1);
      if (!(fx && fx.k === 'vesicle')) { const b = budAt(), r = m.low ? 3.5 : 5, q = V6.motion ? clamp(bud / 1.6, 0.4, 1) : 1; ringed(g, A.vesicle(Math.max(2, Math.round(r * q * 2) / 2), { ramp: HUE.green.slice(1), load: HUE.flame }), b[0], b[1] + Math.round(slow(t, 7, 0.6)), S.vesicle.on); }
      actin(g, t, S.actin.on);
      if (fx && fx.k !== 'filament' && fx.k !== 'cytosol') fx.def.draw(g, fx.u);
      membrane(g, t);
      if (S.membrane.on) { const i0 = along(spotAt === null ? m.Q.membrane : spotAt), n = Math.round(26 * k), D = m.D, E = m.E; for (let i = i0 - n; i <= i0 + n; i++) { const j = ((i % E.n) + E.n) % E.n; for (const d of [m.mw / 2 + 2, -m.mw / 2 - 2]) g.p(Math.round(D.x[j] + E.nx[j] * d), Math.round(D.y[j] + E.ny[j] * d), CREAM); } }
    }
    /** pulled wide from its middle: whole columns twice, never a blend */
    function pull(g) {
      const d = stretch * (m.low ? 5 : 8) * m.k; if (Math.abs(d) < 0.5) return;
      const { W, H } = m, b = g.buf, r = mob.buf, mx = m.cx, f = 1 - d / (W / 2); r.set(b);
      const X = new Int16Array(W); for (let x = 0; x < W; x++) X[x] = clamp(Math.round(mx + (x - mx) * f), 0, W - 1);
      for (let y = 0; y < H; y++) for (let x = 0, i = y * W; x < W; x++) b[i + x] = r[i + X[x]];
    }
    /** the nearest place to x, y where his drop fits inside the edge */
    function within(x, y) { const a = Math.atan2(y - m.cy, x - m.cx), r = Math.hypot(x - m.cx, y - m.cy), far = rad(a) - him.R - (m.low ? -5 : 4); return r > far ? [m.cx + Math.cos(a) * far, m.cy + Math.sin(a) * far, true] : [x, y, false]; }
    /** he bumps against the edge from inside: there is no way through it for a drop with a boy in it */
    function wall() { if (fx && fx.k === 'actin') return; const q = within(him.x, him.y); if (!q[2]) return; if (Math.hypot(him.vx, him.vy) > 26) him.wobble(0.7); him.x = q[0]; him.y = q[1]; him.vx *= 0.5; him.vy *= 0.5; }
    function frame(g, t, dt) {
      think(dt); him.update(dt, t); if (dt > 0) wall();
      scene(g, t); pull(g);
      if (fx && fx.k === 'cytosol') fx.def.draw(g, fx.u);
      if (!S.nucleus.on && !way.lit) A.beckon(g, m.nuc[0], m.nuc[1], m.nuc[2], m.nuc[3], t, 2);
      him.draw(g, { outline: S.me.on ? CREAM : null });
      if (click) { click.t += dt; const u = click.t / 0.45; if (u < 1 && V6.motion) for (let a = 0; a < 30; a++) { const q = a / 30 * TAU, x = Math.round(click.x + Math.cos(q) * (3 + u * 7)), y = Math.round(click.y + Math.sin(q) * (3 + u * 7)); if (bay(x, y) > u) g.p(x, y, CREAM); } else click = null; }
      way.draw(g, t);
      seat(t);
      H.frame();
    }
    /** each card stands by its part; where there are several, by the one the pointer is on */
    function seat(t) {
      const box = (s, x, y, w, h) => s.seat(Math.round(x), Math.round(clamp(y, m.top + 4, m.H - 6)), Math.round(w), Math.round(h)), k = m.k;
      const pick = (key, list) => { if (!S[key].on) last[key] = S[key].on ? last[key] : keep[key] ? last[key] : 0; return list[last[key]] || list[0]; };
      box(S.nucleus, m.nuc[0], m.nuc[1], m.nuc[2] * 2, m.nuc[3] * 2); box(S.nucleolus, m.neo[0], m.neo[1], m.neo[2] * 2, m.neo[2] * 1.7);
      box(S.rough, m.roughSeat[0], m.roughSeat[1], m.roughSeat[2], m.roughSeat[3]);
      const sm = m.at(m.Q.smooth[0], m.Q.smooth[1]); box(S.smooth, m.smoothSeat ? m.smoothSeat[0] : sm[0], m.smoothSeat ? m.smoothSeat[1] : sm[1], 44 * k, 26 * k);
      const gs = golgiSeat(); box(S.golgi, gs[0], gs[1], 28 * m.gk, 38 * m.gk); box(S.centrosome, m.cen[0], m.cen[1], cen.W - 4, cen.W - 4); box(S.ribosome, m.rib[0], m.rib[1] + 2, 34 * k, 16);
      const v = budAt(); box(S.vesicle, v[0], v[1], 12, 12);
      const q = pick('mito', m.mito); box(S.mito, q.x, q.y, Math.abs(Math.cos(q.turn)) * q.len + 8, Math.abs(Math.sin(q.turn)) * q.len + 12);
      const l = pick('lysosome', m.lys); box(S.lysosome, l.x, l.y, l.r * 2 + 3, l.r * 2 + 3); const e = pick('peroxisome', m.per); box(S.peroxisome, e.x, e.y, e.r * 2 + 3, e.r * 2 + 3);
      const tb = m.tubeSeat; box(S.microtubule, tb[0], tb[1], 12, 12); box(S.filament, m.fil[0], m.fil[1], 14 * k, 20 * k);
      const a = m.Q.actin, ap = edgePt(a, 11 * k); box(S.actin, ap[0], ap[1], 20 * k, 28 * k);
      const mp = edgePt(S.membrane.on && spotAt !== null ? spotAt : m.Q.membrane, 0); if (!S.membrane.on) spotAt = null; box(S.membrane, mp[0], mp[1], 9, 30 * k);
      box(S.cytosol, m.cyt[0], m.cyt[1], m.cyt[2] * 1.7, m.cyt[2] * 1.7);
      const b = him.box(); S.me.seat(b.x, b.y, b.w, b.h, !him.hidden);
    }
    const keep = {};

    /* ------------------------------------------------------------ the visitor */
    function pointer(e) {
      if (!m || H.pointer(e)) return;
      if (e.type !== 'down' || e.ui || (e.ev && e.ev.button)) return;
      if (!inCell(e.x, e.y, 0)) return;
      click = { x: e.x, y: e.y, t: 0 }; him.look(e.x, e.y); const q = within(e.x, e.y); him.goTo(q[0], q[1], () => him.look(null));
    }
    return {
      layout, frame, pointer,
      key: ev => him.key(ev), keyup: ev => him.keyup(ev),
      enter(info) { fx = null; stretch = 0; bud = 9; was = V6.motion; click = null; for (const k in last) if (info.from !== k) last[k] = 0; const p = m.at(...m.Q.me); him.leave(); him.at(p[0], p[1]); },
      leave() { stop(); H.clear(); him.leave(); click = null; },
      /** for the films: where a part is, or the lens */
      rect(to) {
        if (!m) return null;
        if (to === 'slide' || to === 'lab') return way.rect();
        const R = (x, y, w, h) => ({ x: x - w / 2, y: y - h / 2, w, h }), k = m.k;
        if (to === 'nucleus' || to === 'dna') return R(m.nuc[0], m.nuc[1], m.nuc[2] * 2, m.nuc[3] * 2);
        if (to === 'ribosome') return R(m.roughSeat[0], m.roughSeat[1], 16 * k, 16 * k);
        if (to === 'golgi') return R(m.gol[0], m.gol[1], 40 * m.gk, 44 * m.gk);
        if (to === 'mito') { const q = m.mito[last.mito] || m.mito[0]; return R(q.x, q.y, q.len, q.len * 0.7); }
        if (to === 'lysosome') { const q = m.lys[last.lysosome] || m.lys[0]; return R(q.x, q.y, q.r * 2, q.r * 2); }
        if (to === 'division') return R(m.cen[0], m.cen[1], cen.W, cen.W);
        if (to === 'skeleton') return R(m.tubeSeat[0], m.tubeSeat[1], 18, 12);
        if (to === 'membrane') { const p = edgePt(spotAt === null ? m.Q.membrane : spotAt, 0); return R(p[0], p[1], 16, 24); }
        return R(him.x, him.y, 34, 34);
      },
      _st: () => ({ m, him, fx, S, H, last, tag, ID })
    };
  } });
})();
