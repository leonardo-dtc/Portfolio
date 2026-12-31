'use strict';
/* v6 · dive-deep.js: the animals of the midnight zone, 1,000 to 4,000 m (round
   eight). Each is a V6.dive.animal (the contract: dive-scene.js, "An animal"):
     yeti      1,030 m  a crowd of yeti crabs on the seep's ledge, dancing
     crown     1,200 m  the crown jelly Atolla and its alarm
     gulper    1,400 m  the gulper eel
     beaked    2,000 m  Cuvier's beaked whale, longer than the frame is high
     vent      2,500 m  the black smoker, its smoke, and what crawls on it
     tubeworm  2,500 m  the thicket of giant tubeworms beside it
     bones     3,240 m  a whale's skeleton and who lives on it
     pearl     3,240 m  a pearl octopus on her eggs, in a corner of it
     dumbo     3,800 m  the dumbo octopus

   How they are made. Each is drawn into a Pad in its true colours, without lines;
   ink() puts the line round it, and only then it goes on the frame. A pad is
   painted again when its pose has changed and not before (key), so the second
   drawing for the cream line costs nothing. Long bodies are a chain of points
   with a wave going down it, and sweep() lays a skin over the chain.

   What the ledges at 2,500 and 3,240 m carry while nobody lives there (the
   smoker, its smoke, the bones: dive-water.js) would stand behind ours: take()
   puts it away while ours are there, and gives it back.

   Facts and proportions: research/ocean.md of round eight; REFERENCES.md. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.dive || !V6.dive.water || !V6.dive.animal) return;
  const N = V6.dive, WA = N.water, { col, clamp, lerp, hash, rng, approach } = V6, P = V6.PAL, TAU = Math.PI * 2;
  const SL = P.slate, PL = P.plum, FL = P.flame, RED = P.groton, TP = P.topic, LY = P.ladder.day, INK = col(P.ink), WHITE = col(P.white), DEEP = col(P.deep);
  const B16 = Float32Array.from(V6.BAYER, v => v / 16), bay = (x, y) => B16[(x & 3) | ((y & 3) << 2)];
  const ramp = (...a) => Uint32Array.from(a.map(c => col(c)));
  const seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1), ease = k => k * k * (3 - 2 * k), smooth = (u, a, b) => ease(seg(u, a, b));
  const back = k => { const c = k - 1; return 1 + 2.4 * c * c * c + 1.4 * c * c; };                       // goes a little too far, and settles
  /** up between a and b, stays, down between c and d */
  const hold = (u, a, b, c, d) => smooth(u, a, b) * (1 - smooth(u, c, d));
  const mod = (a, n) => ((a % n) + n) % n, vn = WA.vn;

  /* ----------------------------------------------------------------- the kit */
  /** something to paint on: s; ax, ay is where the animal's middle is */
  function Pad(w, h, ax, ay) { const s = new V6.Surface(w, h); return { s, w, h, ax, ay, tmp: new Uint32Array(w * h), key: null }; }
  /** true when it has to be painted again (then it is empty) */
  function fresh(p, key) { if (p.key === key) return false; p.key = key; p.s.buf.fill(0); return true; }
  /** a line of ink round all that is on it */
  function ink(p, c) {
    const b = p.s.buf, o = p.tmp, w = p.w, h = p.h; c = c === undefined ? INK : c; o.set(b);
    for (let y = 1; y < h - 1; y++) for (let i = y * w + 1, e = y * w + w - 1; i < e; i++) if (!b[i] && (b[i - 1] || b[i + 1] || b[i - w] || b[i + w])) o[i] = c;
    b.set(o);
  }
  const FLIP = { flip: true }, SAME = {};
  /** the pad onto the frame, its middle at (x, y) */
  const put = (g, p, x, y, flip) => g.blit(p.s, flip ? x - (p.w - 1 - p.ax) : x - p.ax, y - p.ay, flip ? FLIP : SAME);

  /** a skin over a chain of n points (head first): U and D are how thick it is toward its back and
      toward its belly; side 1 when the head is at the right, -1 at the left. shade(u, v, h, x, y) -> a
      colour or 0: u along the chain (in points), v -1 at the back .. 1 at the belly, h the same in px */
  const TX = new Float32Array(256), TY = new Float32Array(256);
  function sweep(s, n, X, Y, U, D, side, shade) {
    const b = s.buf, W = s.W, H = s.H;
    for (let k = 0; k < n; k++) { const i = Math.max(0, k - 1), j = Math.min(n - 1, k + 1), dx = X[j] - X[i], dy = Y[j] - Y[i], l = Math.hypot(dx, dy) || 1; TX[k] = dx / l; TY[k] = dy / l; }
    for (let k = 0; k < n - 1; k++) {
      const x0 = X[k], y0 = Y[k], dx = X[k + 1] - x0, dy = Y[k + 1] - y0, ax = TX[k], ay = TY[k], ex = TX[k + 1] - ax, ey = TY[k + 1] - ay;
      const r0 = Math.max(U[k], D[k]) + 1, r1 = Math.max(U[k + 1], D[k + 1]) + 1, bx = Math.abs(ay) * r0, by = Math.abs(ax) * r0, cx = Math.abs(TY[k + 1]) * r1, cy = Math.abs(TX[k + 1]) * r1;
      const xa = Math.max(0, Math.floor(Math.min(x0 - bx, X[k + 1] - cx))), xb = Math.min(W - 1, Math.ceil(Math.max(x0 + bx, X[k + 1] + cx)));
      const ya = Math.max(0, Math.floor(Math.min(y0 - by, Y[k + 1] - cy))), yb = Math.min(H - 1, Math.ceil(Math.max(y0 + by, Y[k + 1] + cy)));
      const dT = dx * ex + dy * ey, dA = dx * ax + dy * ay, first = k === 0, end = k === n - 2;
      for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
        const qx = x - x0, qy = y - y0, C = qx * ax + qy * ay, B = qx * ex + qy * ey - dA; if (Math.abs(B) < 1e-6) continue;
        let t = -C / B; t = -(C - dT * t * t) / B; t = -(C - dT * t * t) / B;
        if (!(t >= 0 || (first && t > -0.6)) || !(t < 1 || (end && t < 1.6))) continue;
        t = clamp(t, 0, 1);
        const nx = -(ay + ey * t) * side, ny = (ax + ex * t) * side, h = (qx - t * dx) * nx + (qy - t * dy) * ny, w = h >= 0 ? U[k] + (U[k + 1] - U[k]) * t : D[k] + (D[k + 1] - D[k]) * t;
        if (Math.abs(h) > w) continue;
        const c = shade(k + t, -h / (w || 1), -h, x, y); if (c) b[y * W + x] = c;
      }
    }
  }
  /** where (u, h) of a swept body is: into O */
  const O = { x: 0, y: 0 };
  function on(n, X, Y, side, u, h) {
    const k = clamp(Math.floor(u), 0, n - 2), t = u - k, i = Math.max(0, k - 1), j = Math.min(n - 1, k + 2), dx = X[j] - X[i], dy = Y[j] - Y[i], l = Math.hypot(dx, dy) || 1;
    O.x = lerp(X[k], X[k + 1], t) - (dy / l) * side * h; O.y = lerp(Y[k], Y[k + 1], t) + (dx / l) * side * h; return O;
  }
  /** a thread one px thin: start it with wn = 0, lead it with to(x, y), then thread() draws it, without gaps
      or corners, in c from its root and in c2 from the share `half` of its way on; only: on what is painted */
  const WX = new Int16Array(4096), WY = new Int16Array(4096); let wn = 0;
  function wire(x, y) {
    x = Math.round(x); y = Math.round(y);
    if (!wn) { WX[0] = x; WY[0] = y; wn = 1; return; }
    const x0 = WX[wn - 1], y0 = WY[wn - 1], m = Math.min(400, Math.max(Math.abs(x - x0), Math.abs(y - y0)));
    for (let i = 1; i <= m && wn < 4095; i++) {
      const X = Math.round(x0 + (x - x0) * i / m), Y = Math.round(y0 + (y - y0) * i / m);
      if (wn > 1 && Math.abs(X - WX[wn - 2]) === 1 && Math.abs(Y - WY[wn - 2]) === 1) wn--;
      WX[wn] = X; WY[wn++] = Y;
    }
  }
  function thread(s, c, c2, half, only) { for (let i = 0; i < wn; i++) if (!only || s.get(WX[i], WY[i])) s.p(WX[i], WY[i], c2 !== undefined && i >= wn * half ? c2 : c); wn = 0; }
  /** a limb: a round stroke through the points of LB (x, y, x, y ...), r0 thick at its root and r1 at its end; c its
      colour, hi its lit side, lo its shaded one; line: with ink round it, to stand out from what is behind */
  const LB = []; function limb(s, r0, r1, c, hi, lo, line) {
    for (let pass = line ? 0 : 1; pass < 4; pass++) for (let i = 0; i < LB.length - 2; i += 2) {
      const dx = LB[i + 2] - LB[i], dy = LB[i + 3] - LB[i + 1], m = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 1.5));
      for (let k = 0; k <= m; k++) {
        const f = (i / 2 + k / m) / (LB.length / 2 - 1), r = lerp(r0, r1, f), x = LB[i] + dx * k / m, y = LB[i + 1] + dy * k / m;
        const R = pass === 0 ? r + 1 : pass === 1 ? r : pass === 2 ? r * 0.8 : r * 0.5, ox = pass === 2 ? -r * 0.25 : pass === 3 ? -r * 0.35 : 0, oy = pass === 2 ? -r * 0.25 : pass === 3 ? -r * 0.55 : 0, C = pass === 0 ? INK : pass === 1 ? lo : pass === 2 ? c : hi, q = Math.ceil(R);
        for (let j = -q; j <= q; j++) for (let e = -q; e <= q; e++) if (e * e + j * j <= R * R + 0.2) s.p(Math.round(x + ox) + e, Math.round(y + oy) + j, C);
      }
    }
    LB.length = 0;
  }
  /** a table [u, a, b ...] read at u, with rounded corners: column c */
  function table(T, u, c) {
    let i = 1; while (i < T.length - 1 && u > T[i][0]) i++;
    const a = T[i - 1], b = T[i], z = T[Math.max(0, i - 2)], d = T[Math.min(T.length - 1, i + 1)], l = b[0] - a[0] || 1, k = clamp((u - a[0]) / l, 0, 1), k2 = k * k, k3 = k2 * k;
    const m0 = (b[c] - z[c]) / ((b[0] - z[0]) || 1) * l, m1 = (d[c] - a[c]) / ((d[0] - a[0]) || 1) * l;
    return (2 * k3 - 3 * k2 + 1) * a[c] + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * b[c] + (k3 - k2) * m1;
  }
  /** the clock of a deed: go() starts it, unless it has just begun; at() is 0..1, or -1 when nothing is on.
      With motion off a click holds the pose at `still`, and the next one lets go */
  function deed(secs, still, wait) {
    const d = { t: -1, held: false, secs };
    d.go = () => { if (!V6.motion) { d.held = !d.held; d.t = -1; return d.held; } if (d.t >= 0 && d.t < secs * (wait === undefined ? 0.6 : wait)) return false; d.t = 0; return true; };
    d.run = dt => { if (d.held && V6.motion) d.held = false; if (d.t >= 0 && (d.t += dt) >= secs) d.t = -1; };
    d.at = () => (d.held ? still : d.t < 0 ? -1 : d.t / secs);
    return d;
  }
  /** what the submarine's own light shows of what is beside it, over all of it and not only in the lamp's cone */
  const shine = (api, x, y, r, near, k) => { if (near > 0.05) api.lit(x, y, r, near * k); };
  /** it is made before it comes into the frame: nothing to paint while all of it, a above its home (minus) to b below, is outside */
  const away = (api, y, a, b) => y + b < 0 || y + a > api.H;
  /** true in the second drawing, the one the cream line is taken from: there is no water in that one */
  const lined = g => !g.get(0, 0);
  /** how far to move over in a narrow frame, so that it is not behind the submarine: need, px from its middle */
  const aside = (api, need) => Math.max(0, need - Math.abs(api.sub.x));
  const NOWHERE = { x: 0, y: 9999, w: 20, h: 20 };
  /** its box without the part that lies on the submarine: he can be clicked too */
  function clear(api, b) {
    const X = api.sub.x, l = b.x - b.w / 2, r = b.x + b.w / 2; if (Math.abs(b.y - api.sub.y) >= b.h / 2 + 18) return b;
    const L = b.x > X ? Math.max(l, X + 24) : l, R = b.x < X ? Math.min(r, X - 24) : r; return R - L < 12 ? b : { x: (L + R) / 2, y: b.y, w: R - L, h: b.h };
  }
  /** when an eye is shut: now and then, for a moment */
  const blink = (t, seed, every) => mod(t + seed * 1.7, every || 4.3) < 0.13;

  /* ============================================================ beaked: 2,000 m
     Cuvier's beaked whale: a stout cigar, a small head with no step between the
     beak and the brow, a mouth that curves up, two teeth at the tip of the lower
     jaw (a male), a pale head and nape, a dark patch round the eye, scars all
     over, a small fin far back. LEN px long; it follows the way its head took. */
  const BW = {
    LEN: 228, n: 30,
    /* from the tip of the beak, in hundredths of its length: toward the back, toward the belly */
    form: [[0, 0.5, 0.6], [2, 1.05, 1.35], [4, 1.5, 1.9], [6, 2.5, 2.5], [8, 3.9, 3.1], [11, 5.3, 4.1], [15, 6.5, 5.3], [22, 7.9, 7.4], [32, 9.0, 9.4], [42, 9.3, 10.2], [54, 8.7, 9.4], [65, 7.2, 7.4], [75, 5.3, 5.2], [84, 3.4, 3.2], [91, 2.0, 2.0], [96, 1.5, 1.5]],
    skin: ramp(PL[1], PL[2], PL[3], PL[4], PL[5], PL[6], PL[7]),
    /* scars: long rakes of other males' teeth, in pairs: [u, v, u, v], in hundredths and -1..1 */
    rakes: [[20, -0.72, 33, -0.2], [21.4, -0.76, 34.4, -0.26], [27, 0.1, 41, -0.62], [44, -0.86, 52, 0.06], [45.4, -0.86, 53.4, 0.02], [36, 0.32, 50, 0.16], [57, -0.2, 68, -0.8], [16, 0.2, 25, 0.5], [60, 0.3, 72, -0.1], [73, -0.6, 81, 0.2], [38, -0.5, 47, -0.3]],
    bites: [[30, 0.42], [39, 0.55], [48, 0.52], [56, 0.44], [35, -0.05], [63, 0.02], [70, 0.42], [51, -0.42]]
  };
  N.animal('beaked', {
    from: 1700, to: 2330, at: 2000, len: BW.LEN, lane: 'cross', speed: 24, big: true, side: 'top',
    make(api) {
      const L = BW.LEN, n = BW.n, W = api.W, H = api.H, pad = Pad(W, H, 0, 0), X = new Float32Array(n), Y = new Float32Array(n), AX = new Float32Array(n), AY = new Float32Array(n), U = new Float32Array(n), D = new Float32Array(n), F = new Float32Array(n);
      for (let k = 0; k < n; k++) { F[k] = 96 * Math.pow(k / (n - 1), 1.12); U[k] = table(BW.form, F[k], 1) * L / 100; D[k] = table(BW.form, F[k], 2) * L / 100; }
      const uOf = f => { let k = 0; while (k < n - 2 && F[k + 1] < f) k++; return k + (f - F[k]) / (F[k + 1] - F[k]); };
      const C = BW.skin, E = uOf(9.6), HI = -26;                       // it goes by over his head
      /* the way the head took, a point a px: a ring of them */
      const Q = 1024, QX = new Float32Array(Q), QY = new Float32Array(Q); let q = 0, hx = 0, hy = HI, lastX = 0;
      const act = deed(3.1, 0.42, 0.95), wake = []; let mode = 'cruise', came = -9, wait = 0, dir = api.dir, path = null, w = 0, amp = 0.5, eye = 0, look = 0, tuck = 0, jaw = 0;
      const homeX = () => -api.sub.x;
      function straight(x, y) { for (let i = 0; i < Q; i++) { QX[mod(q - i, Q)] = x - dir * i; QY[mod(q - i, Q)] = y; } hx = x; hy = y; rest = 0; }
      function to(x, y) {                                               // the head goes there; the way is kept
        const d = Math.hypot(x - hx, y - hy), m = Math.floor(rest + d);
        for (let i = 1; i <= m; i++) { const k = clamp((i - rest) / (d || 1), 0, 1); q = (q + 1) % Q; QX[q] = lerp(hx, x, k); QY[q] = lerp(hy, y, k); }
        rest += d - m; hx = x; hy = y;
      }
      let rest = 0;
      function behind(s, k) { if (s <= rest) { X[k] = lerp(hx, QX[q], rest ? s / rest : 0); Y[k] = lerp(hy, QY[q], rest ? s / rest : 0); return; } s -= rest; const i = Math.floor(s), f = s - i, a = mod(q - i, Q), b = mod(q - i - 1, Q); X[k] = lerp(QX[a], QX[b], f); Y[k] = lerp(QY[a], QY[b], f); }
      /** a way for the head: it starts at (x, y), and turns as turn(i) says (0 straight on, + down), a px at a time */
      function way(len, turn) { const p = { x: new Float32Array(len), y: new Float32Array(len), len }; let x = 0, y = 0; for (let i = 0; i < len; i++) { p.x[i] = x; p.y[i] = y; const a = turn(i); x += Math.cos(a) * dir; y += Math.sin(a); } return p; }
      const DOWN = i => -0.34 * Math.sin(Math.PI * seg(i, 0, 46)) + 1.42 * smooth(i, 26, 128);
      const lane = t => HI + Math.sin(t * 0.5) * 3 * smooth(t - came, 0, 4);
      const still = () => { dir = api.dir; straight(homeX() + dir * L * 0.5, HI); if (act.held) { const p = way(140, DOWN), ox = dir * Math.min(W / 2 - 24, 96) - p.x[139]; q = 0; straight(ox, HI); for (let i = 1; i < 140; i++) to(ox + p.x[i], HI + p.y[i]); } };
      straight(homeX() + dir * L * 0.5, HI);
      function chain(t) {
        for (let k = 0; k < n; k++) behind(F[k] / 100 * L, k);
        /* the stroke: up and down, growing toward the tail */
        for (let k = n - 1; k >= 0; k--) {
          const i = Math.max(0, k - 1), j = Math.min(n - 1, k + 1), dx = X[j] - X[i], dy = Y[j] - Y[i], l = Math.hypot(dx, dy) || 1, f = F[k] / 96, a = (0.4 + 10.5 * Math.pow(f, 2.3)) * amp * Math.sin(w - f * 3.5);
          TX[k] = -dy / l * a; TY[k] = dx / l * a;
        }
        for (let k = 0; k < n; k++) { AX[k] = X[k] += TX[k]; AY[k] = Y[k] += TY[k]; }
      }
      const fin = (a, b, h0, h1, tip, c, c2) => {                        // on its back or belly, from a to b (hundredths), leaning back by tip
        const s = pad.s; for (let i = 0; i <= 40; i++) { const f = i / 40, u = lerp(a, b, f); on(n, X, Y, dir, uOf(u), h0); const x0 = O.x, y0 = O.y; on(n, X, Y, dir, uOf(lerp(tip, b, f * f)), h1 * Math.pow(1 - f, 0.8) + h0 * (1 - Math.pow(1 - f, 0.8))); s.line(Math.round(x0), Math.round(y0), Math.round(O.x), Math.round(O.y), i < 9 ? c2 : c); }
      };
      function paint(x0, y0) {
        const s = pad.s, a = x0 - homeX(), b = y0; for (let k = 0; k < n; k++) { X[k] = AX[k] + a; Y[k] = AY[k] + b; }
        /* flukes: two lobes, the near one below, seen a little from the side; they lag behind the stroke */
        const e = n - 1, tx = X[e] - X[e - 2], ty = Y[e] - Y[e - 2], l = Math.hypot(tx, ty) || 1, ux = tx / l, uy = ty / l, px = -uy * dir, py = ux * dir, beat = Math.cos(w - 3.9) * amp;
        for (const [side, far] of [[-1, 1], [1, 0]]) {
          const span = (far ? 9 : 15) + side * beat * 5, sweepB = 13 - Math.abs(beat) * 2;
          for (let i = 0; i <= 30; i++) { const f = i / 30, r = f * span * side, lead = 2 + sweepB * Math.pow(f, 1.35), trail = lead + (7.5 + 3 * Math.sin(f * 2.4)) * Math.pow(1 - f, 0.75); s.line(Math.round(X[e] + ux * (lead - 3) - px * r), Math.round(Y[e] + uy * (lead - 3) - py * r), Math.round(X[e] + ux * (trail - 3) - px * r), Math.round(Y[e] + uy * (trail - 3) - py * r), far ? C[1] : f > 0.85 ? C[3] : C[2]); }
        }
        fin(64, 71.5, 13, 24, 73.5, C[2], C[3]);
        const mouth = f => 0.42 - 0.62 * Math.pow(clamp(f / 7.4, 0, 1), 2.6), bw = Math.round;
        sweep(s, n, X, Y, U, D, dir, (u, v, h) => {
          const k = Math.min(n - 2, u | 0), f = F[k] + (F[k + 1] - F[k]) * (u - k), m = vn(f * 0.21, v * 1.3 + 20) * 0.7 + vn(f * 0.6 + 9, v * 2.6 + 40) * 0.3 - 0.5;
          /* dark above and below the lit side; the head and the nape pale, fading back along the spine */
          let q = 3.35 - Math.pow(Math.abs(v + 0.28), 1.7) * 1.9 + m * 0.9 * (1 - v * v) + (v < -0.8 ? 0.6 : 0);
          const pale = clamp(1.25 - (f + v * 5 + m * 9) / 21, 0, 1) + (v < 0 ? clamp(0.75 - Math.abs(f - 22) / 26 - (v + 1) * 0.55 + m * 0.3, 0, 0.7) : 0);
          q += Math.min(1, pale) * 2.5;
          const ex = (f - 9.7) / 2.4, ey = (h - 1.5) / 4.4, d = ex * ex + ey * ey; if (d < 1) q -= (1 - d) * 3.6;
          return C[clamp(bw(q), 1, 6)];
        });
        /* its scars, as lines, so that they stay whole while it bends */
        for (const r of BW.rakes) { wn = 0; for (let i = 0; i <= 26; i++) { const f = i / 26, u = uOf(lerp(r[0], r[2], f)), v = lerp(r[1], r[3], f) + Math.sin(f * 3) * 0.05, k = u | 0; on(n, X, Y, dir, u, -v * (v < 0 ? U[k] : D[k])); wire(O.x, O.y); } thread(s, C[5], C[4], 0.9, true); }
        for (const r of BW.bites) { const u = uOf(r[0]), k = u | 0; on(n, X, Y, dir, u, -r[1] * (r[1] < 0 ? U[k] : D[k])); const x = bw(O.x), y = bw(O.y); s.hl(x - 1, y - 1, 3, C[5]); s.hl(x - 1, y + 1, 3, C[4]); s.p(x - 2, y, C[5]); s.p(x + 2, y, C[4]); s.hl(x - 1, y, 3, C[3]); }
        /* the flipper: small, and flat in its pocket when it goes down in earnest */
        const fu = uOf(23), fl = 15, fa = lerp(0.85 + Math.sin(w * 0.5) * 0.14, 0.06, tuck); on(n, X, Y, dir, fu, -9); const fx = O.x, fy = O.y; on(n, X, Y, dir, fu, -10); const dx = O.x - fx, dy = O.y - fy;
        const ax = dy * dir * Math.cos(fa) + dx * Math.sin(fa), ay = -dx * dir * Math.cos(fa) + dy * Math.sin(fa);      // along the body to the tail, and away from it by fa
        for (let i = 0; i <= fl * 2; i++) { const f = i / (fl * 2), r = 2.9 * Math.sin(Math.PI * (0.2 + f * 0.72)) + 0.3, x = fx + ax * i / 2, y = fy + ay * i / 2; for (let j = -r; j <= r; j += 0.5) s.p(bw(x - ay * j), bw(y + ax * j), Math.abs(j) > r - 0.8 ? C[1] : f > 0.7 ? C[2] : C[3]); }
        /* the mouth, a smile that ends below the eye; the two teeth; the eye */
        wn = 0; for (let i = 0; i <= 30; i++) { const f = i / 30 * 7.6, u = uOf(f), k = u | 0, v = mouth(f), r = v < 0 ? U[k] : D[k]; on(n, X, Y, dir, u, -v * r); wire(O.x, O.y); if (jaw > 0.3 && f < 6) { on(n, X, Y, dir, u, -v * r - 1.2); s.p(bw(O.x), bw(O.y), DEEP); } }
        thread(s, C[1]);
        on(n, X, Y, dir, uOf(0.9), -0.4); s.p(bw(O.x), bw(O.y), WHITE);
        on(n, X, Y, dir, E, -1.2); const x = bw(O.x), y = bw(O.y);
        if (eye > 0.5) { s.hl(x - 1, y, 3, C[1]); s.p(x, y + 1, C[2]); } else { s.r(x - 1, y - 1, 3, 3, DEEP); s.p(x + (look > 0 ? 1 : look < 0 ? -1 : 0), y - 1, WHITE); s.p(x - 2, y, C[4]); s.p(x + 2, y, C[4]); }
      }
      const box = { x: 0, y: 0, w: 60, h: 40 };
      return {
        update(dt, t, near) {
          if (dt <= 0 && !V6.motion) { still(); act.run(0); w = 0.9; amp = 0.55; eye = 0; look = Math.sign(-homeX()) || 1; tuck = act.held ? 1 : 0; chain(t); seen(); return; }
          act.run(dt);
          const fast = mode === 'dive';
          const go = smooth(mod(t, 11), 0, 1.6) * (1 - smooth(mod(t, 11), 6.2, 8.4));               // some strokes, then it glides
          amp = approach(amp, fast ? (path.t < 0.45 ? 0.25 : 1.25) : mode === 'back' ? 0.95 : 0.3 + 0.6 * go, 3, dt); w += dt * (fast ? 11 : mode === 'back' ? 4.2 : 2.3);
          tuck = approach(tuck, fast ? 1 : 0, 4, dt); eye = blink(t, 2, 5.2) ? 1 : 0; look = Math.sign(-hx); jaw = near > 0.4 && Math.abs(hx) < 60 && mod(t, 3) < 0.5 ? 1 : 0;
          const x = homeX() + api.dir * L * 0.5;
          if (mode === 'cruise') {
            if (api.dir !== dir || Math.abs(x - lastX) > 30) { dir = api.dir; straight(x, lane(t)); } else to(x, lane(t));
          } else if (mode === 'dive') {
            const T = path.t += dt, i = Math.min(path.len - 1, Math.floor(16 * T + 0.5 * 205 * Math.pow(Math.max(0, T - 0.2), 2) + path.v * T));
            to(path.ox + path.x[i], path.oy + path.y[i]);
            if (T > 0.6 || path.v) for (let k = 0; k < 2; k++) if (wake.length < 90) { const m = (Math.random() * (n - 4)) | 0; on(n, AX, AY, dir, m, (Math.random() < 0.5 ? U[m] : -D[m]) * 1.05); wake.push({ x: O.x, y: O.y, t: 0, T: 0.7 + Math.random() * 1.1, r: Math.random() < 0.25 ? 4 : 2, vx: (Math.random() - 0.5) * 9, vy: (Math.random() - 0.3) * 14 }); }
            const tail = Q - 1 > L ? mod(q - L, Q) : q;
            /* it was half gone already: round it comes, and straight down past him */
            if (path.off && QX[tail] * dir > W / 2 + 14) { path = way(1400, () => Math.PI / 2 - 0.03); path.t = 0; path.v = 330; path.ox = dir * Math.min(74, W / 2 - 34); path.oy = api.sub.y - H * 0.62; QX.fill(path.ox); for (let k = 0; k < Q; k++) QY[mod(q - k, Q)] = path.oy - k; hx = path.ox; hy = path.oy; rest = 0; amp = 1.1; }
            else if (!path.off && QY[tail] > H * 0.62 + api.sub.y) { mode = 'gone'; wait = 1.6; }
          } else if (mode === 'gone') {
            wait -= dt;
            /* back to its lane from below, if there is time before it would have left the frame anyway; else on its next way through */
            dir = api.dir;
            if (wait < 0) {
              const T = Math.min(6.4, (W / 2 + L * 0.3 - x * dir) / 24);
              if (T > 2.6) { path = way(900, i => 1.05 * smooth(i, 10, 190)); path.T = T; path.t = 0; path.a = (H * 0.6 + 330 - 24 * T) / (T * T); path.ex = x + dir * 24 * T; mode = 'back'; from(T); }
            }
          } else {
            path.t += dt; const left = Math.max(0, path.T - path.t), i = Math.min(899, Math.floor(24 * left + path.a * left * left));
            to(path.ex - path.x[i], HI + path.y[i]);
            if (left <= 0) { mode = 'cruise'; came = t; }
          }
          lastX = x;
          for (let i = wake.length - 1; i >= 0; i--) { const k = wake[i]; k.t += dt; k.x += k.vx * dt; k.y += k.vy * dt; if (k.t > k.T) wake.splice(i, 1); }
          chain(t); seen();
        },
        draw(g, x, y, t) {
          if (mode === 'gone') return;
          let y0 = 1e9, y1 = -1e9; for (let k = 0; k < n; k++) { if (AY[k] < y0) y0 = AY[k]; if (AY[k] > y1) y1 = AY[k]; } if (away(api, y, y0 - 34, y1 + 34)) return;
          /* the submarine's own light reaches a little of so much whale */
          const h0 = homeX(), sy = api.sub.y; for (let k = 1; k < n; k += 4) { const q = 1 - Math.hypot(AX[k], AY[k] - sy) / 175; if (q > 0) api.lit(AX[k] - h0, AY[k], 34, 0.62 * Math.sqrt(q)); }
          if (fresh(pad, t + ':' + x + ':' + y + ':' + act.held)) { paint(x, y); ink(pad); }
          g.blit(pad.s, 0, 0);
        },
        /* small lives light up where it brushes past them */
        lights(g, x, y) { const a = x - homeX(); for (const k of wake) api.glow(g, a + k.x, y + k.y, k.r, 'blue', Math.sin(Math.PI * Math.pow(k.t / k.T, 0.6)) * 0.95); },
        box: () => box,
        act() {
          if (!act.go()) return;
          api.play('animal.beaked');
          if (!V6.motion) return;
          if (mode === 'gone' || mode === 'dive') return;
          mode = 'dive'; const off = hx * dir > W / 2 - 46; path = way(1400, off ? () => 0 : DOWN); path.off = off; path.v = off ? 130 : 0; path.t = 0; path.ox = hx; path.oy = hy;
        },
        _st: () => ({ mode, hx, hy, act: act.t })
      };
      /** all of it on the way back up, T seconds before it is in its lane again */
      function from(T) { const j = Math.floor(24 * T + path.a * T * T); for (let i = 0; i < Q; i++) { const k = Math.min(899, j + i); QX[mod(q - i, Q)] = path.ex - path.x[k]; QY[mod(q - i, Q)] = HI + path.y[k] + (j + i - k); } hx = QX[q]; hy = QY[q]; rest = 0; }
      /** what of it is in the frame, so that its card stands by it */
      function seen() {
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const h = homeX(), m = W / 2 - 4;
        for (let k = 0; k < n; k++) { const x = clamp(AX[k], -m, m); if (Math.abs(AX[k]) > m + 12) continue; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, AY[k] - U[k]); y1 = Math.max(y1, AY[k] + D[k]); }
        /* he and the way up stay free: beside him only what is above him, else the longer half, before or behind him */
        const sy = api.sub.y; if (H < 120 && x0 < 23 && x1 > -62 && x1 < 40) x1 = -62; if (x0 < 23 && x1 > -23) { if (H >= 120 && y0 > sy - 62 && y0 < sy - 34) y1 = Math.min(y1, sy - 21); else if (x1 > -x0 || H < 120) x0 = 23; else x1 = -23; }        // in a low frame the way up is on his left
        if (x0 > x1 || mode === 'gone') { box.x = 0; box.y = 9999; box.w = 20; box.h = 20; return; }
        box.x = (x0 + x1) / 2 - h; box.y = (y0 + y1) / 2; box.w = Math.max(16, x1 - x0); box.h = clamp(y1 - y0, 16, H);
      }
    }
  });

  /* ============================================================= crown: 1,200 m
     The crown jelly Atolla, seen a little from above: a deep red disc with a dome
     in its middle, a groove round that, a furrowed rim of lobes, short tentacles
     all round and one very long one. The bell is painted once for each step of its
     pulse; the tentacles hang on it and follow late. The alarm runs round the rim. */
  const CJ = { n: 22, R: ramp(P.flameDeep, RED[0], RED[1], RED[2], RED[3], RED[4], TP.shared[3]), poses: [], steps: 13, tilt: 0.42 };
  /** the bell's side, at squeeze c: how far from the axis and how high, for rho 0 (the top) .. 1 (the rim): into O */
  function bell(c, rho) {
    if (rho < 0.5) { const k = rho / 0.5; O.x = (10.6 - c) * Math.sin(k * 1.5); O.y = (8 + 2.5 * c) * Math.cos(k * 1.5) + 1; return O; }
    const l = (rho - 0.5) / 0.5 * 13.5, th = 0.1 + 1.12 * c, bend = l / 13.5; O.x = 10.6 - c + l * Math.cos(th * (0.45 + 0.55 * bend)) * (1 - 0.1 * c); O.y = 1 + 2 * Math.sin(Math.min(1, bend * 3) * Math.PI) - l * Math.sin(th * (0.45 + 0.55 * bend)); return O;
  }
  /** the bell at step i of the squeeze, painted when it is first needed: all of them at once would hold a frame up as he sinks past */
  function crownPose(i) {
    if (!CJ.poses[i]) {
      const C = CJ.R;
      const p = Pad(60, 52, 30, 24), s = p.s, c = i / (CJ.steps - 1);
      const dot = (a, rho) => {
        bell(c, rho); const x = O.x * Math.cos(a), y = -O.y * 0.92 + O.x * Math.sin(a) * CJ.tilt, lit = -Math.cos(a) * 0.55 - Math.sin(a) * 0.35, fur = Math.cos(a * CJ.n);
        let q;
        if (rho < 0.5) { const k = rho / 0.5; q = 4.3 - k * k * 1.7 + lit * k * 1.7 + (k > 0.55 && Math.cos(a * 11) > 0.72 ? -0.8 : 0); if (k < 0.62 && k > 0.22 && lit > 0.38) q = 5.4; }
        else if (rho < 0.56) q = 0.4;
        else { const k = (rho - 0.56) / 0.44; q = 3.1 + lit * 1.1 - (fur < -0.45 ? 1.5 : 0) + (k < 0.3 ? 0.7 : 0) - c * 0.6 * k; if (k > 0.72) q = fur > -0.3 ? 4.6 + lit * 0.6 : 0.8; }
        s.p(30 + Math.round(x), 24 + Math.round(y), C[clamp(Math.round(q), 0, 6)]);
      };
      const rim = a => 1 - 0.085 * (0.5 - 0.5 * Math.cos(a * CJ.n));                      // the lobes
      for (let j = 0; j < 360; j++) { const a = Math.PI + j / 360 * Math.PI, e = rim(a); for (let k = 0; k <= 60; k++) { const r = 1 - k / 60; if (r <= e) dot(a, r); } }
      for (let k = 0; k <= 60; k++) { const r = k / 60; for (let j = 0; j < 360; j++) { const a = j / 360 * Math.PI; if (r <= rim(a)) dot(a, r); } }
      ink(p); CJ.poses[i] = p;
    }
    return CJ.poses[i];
  }
  /** the pulse: a quick squeeze, a slow opening, a rest; h in cycles */
  const pulse = h => { const u = mod(h, 1); return u < 0.17 ? ease(u / 0.17) : u < 0.8 ? 1 - ease((u - 0.17) / 0.63) : 0; };
  N.animal('crown', {
    from: 1080, to: 1330, at: 1200, len: 100, lane: 'left', x: 0.45, side: 'bottom',
    make(api) {
      const n = CJ.n, C = CJ.R, back0 = Pad(104, 150, 52, 34), act = deed(3.4, 0.4, 0.8), T0 = api.rand() * 9, box = { x: 0, y: 4, w: 56, h: api.H < 120 ? 44 : 50 };
      let h = T0, y0 = 0, x0 = 0, lean = 0, quick = 0, close = 0;
      const deep = api.H < 120 ? 6 : 18, LONG = 44, LX = new Float32Array(LONG), LY = new Float32Array(LONG);
      const yOf = u => { const m = mod(u, 1); return deep - 5 * smooth(m, 0.03, 0.34) + 5 * smooth(m, 0.34, 1); };           // up with the squeeze, sinking slowly after it
      const glide = t => { x0 = Math.sin(t * 0.23 + T0) * 5 - aside(api, 62); };
      /** one tentacle: its root is on the rim at angle a */
      function tentacle(s, a, len, i, t, col1, col2) {
        const ca = Math.cos(a), sa = Math.sin(a); wn = 0;
        for (let k = 0; k <= 16; k++) {
          const u = k / 16, c = pulse(h - 0.015 - u * 0.17), dy = yOf(h - u * 0.22) - yOf(h); bell(c, 0.93);
          const out = len * u * (0.72 - 0.62 * c), dn = len * u * (0.42 + 0.5 * c) + u * u * 5 + Math.sin(t * 1.1 + i * 2.1 + u * 3) * u * 1.6, r = O.x + out;
          wire(52 + r * ca + Math.sin(t * 0.8 + i + u * 3.4) * u * 1.8 - lean * u * 6, 34 - O.y * 0.92 + r * sa * CJ.tilt + dn + dy);
        }
        thread(s, col1, col2, 0.5);
      }
      return {
        update(dt, t, near) {
          act.run(dt); close = near; const u = act.at(), on = u >= 0;
          quick = approach(quick, on && u < 0.65 ? 1 : near * 0.25, 3, dt);
          h += dt * (0.36 + quick * 0.42); if (!V6.motion) h = T0 - mod(T0, 1) + 0.1; glide(t);
          lean = Math.cos(t * 0.23 + T0) * 0.6; y0 = yOf(h); box.x = x0; box.y = y0 + 6;
          if (V6.motion && u > 0.3 && u - dt / act.secs <= 0.3) api.scare();
        },
        draw(g, x, y, t) { if (away(api, y, -90, 175)) return;
          const u = act.at(), a = u < 0 ? 0 : hold(u, 0.02, 0.08, 0.6, 0.72), c = pulse(h), e = eyeAt(u);
          if (a > 0) api.lit(x0, y0, 46, a * (0.85 + 0.15 * Math.sin(u * 60))); else shine(api, x0, y0 + 4, 52, close, 0.55);
          if (e > 0) shadow(g, x, y, e, t);
          if (fresh(back0, t + ':' + h)) {
            const s = back0.s, root = 1.9;
            /* the long one, from the front of the rim: it hangs far down and swings late */
            bell(pulse(h - 0.03), 0.9); const rx = O.x * Math.cos(root), ry = -O.y * 0.92 + O.x * Math.sin(root) * CJ.tilt;
            for (let k = 0; k < LONG; k++) { const q = k / (LONG - 1), d = q * 104; LX[k] = 52 + rx + Math.sin(t * 0.55 - q * 4.2 + T0) * q * 13 + Math.sin(t * 0.23 + T0 - q * 1.5) * 9 * q; LY[k] = 34 + ry + d + (yOf(h - q * 0.8) - yOf(h)) * Math.min(1, q * 5); }
            for (let i = 0; i < n; i++) { const w = Math.PI + (i + 0.5) / n * TAU; if (Math.sin(w) < 0) tentacle(s, w, 19 + 6 * hash(i, 1, 5), i, t, C[2], C[3]); }
            wn = 0; for (let k = 0; k < LONG; k++) wire(LX[k], LY[k]); thread(s, C[4], C[5], 0.5);
            for (let k = 0; k < 14; k++) s.p(Math.round(LX[k]) + 1, Math.round(LY[k]), C[3]);
            for (let i = 0; i < n; i++) { const w = Math.PI + (i + 0.5) / n * TAU; if (Math.sin(w) >= 0) tentacle(s, w, 19 + 6 * hash(i, 1, 5), i, t, C[3], C[4]); }
            ink(back0);
          }
          put(g, back0, x + Math.round(x0), y + Math.round(y0));
          put(g, crownPose(Math.round(c * (CJ.steps - 1))), x + Math.round(x0), y + Math.round(y0));
        },
        lights(g, x, y, t) {
          const u = act.at(); if (u < 0) return;
          const c = pulse(h), on = V6.motion ? hold(u, 0.02, 0.07, 0.56, 0.68) : 1, head = V6.motion ? 0.25 + 3.1 * Math.pow(seg(u, 0.02, 0.66), 1.25) : 0.3;
          bell(c, 0.9); const r = O.x, z = O.y;
          if (on > 0) for (let i = 0; i < n; i++) {
            const a = Math.PI + (i + 0.5) / n * TAU, f = mod(head - i / n, 1 / 2) * 2, k = Math.pow(1 - f, 2.2) * on;              // two of them, one after the other
            if (k > 0.05) api.glow(g, x + Math.round(x0 + r * Math.cos(a)), y + Math.round(y0 - z * 0.92 + r * Math.sin(a) * CJ.tilt), k > 0.45 ? 7 : 4, 'blue', Math.min(1, k * 1.25));
          }
          const e = eyeAt(u); if (e > 0) eye(g, x, y, e, u);
        },
        box: () => (api.H < 120 && api.sub.y > 24 ? NOWHERE : clear(api, box)),          // in a low frame it would lie on the way up
        act() { if (act.go()) api.play('animal.crown'); },
        _st: () => ({ h, act: act.t })
      };
      /* what the alarm calls in: something very big, that only opens one eye */
      function eyeAt(u) { return u < 0 ? 0 : V6.motion ? hold(u, 0.42, 0.54, 0.86, 0.97) : 1; }
      function eyeXY(x, y) { const W = api.W; O.x = clamp(x - 44, 17, W - 20); O.y = Math.max(y - 46, api.lo.top + 26); return O; }
      function shadow(g, x, y, e, t) {
        eyeXY(x, y); const X = O.x, Y = O.y, c = PL[4], C2 = PL[3];
        for (let j = -34; j <= 24; j++) { const q = (j + 5) / 29, w = 30 * Math.sqrt(Math.max(0, 1 - q * q)) + (j < -10 ? (-10 - j) * 0.4 : 0); for (let i = -Math.round(w); i <= w; i++) if ((1 - Math.hypot(i / 34, (j + 5) / 32)) * 1.7 * e > bay(X + i, Y + j) + 0.1) g.p(X + i, Y + j, i + j < -8 ? c : C2); }
      }
      function eye(g, x, y, e, u) {
        eyeXY(x, y); const X = Math.round(O.x), Y = Math.round(O.y), R = 13, shut = V6.motion ? hold(u, 0.7, 0.72, 0.735, 0.76) : 0, open = e * (1 - shut), E = WA.HUE.blue;
        for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
          const d = Math.hypot(i, j), lid = open * Math.sqrt(Math.max(0, R * R + 8 - i * i)) + 0.5, sag = Math.round((1 - open) * 3.4 * (1 - i * i / (R * R))), v = Math.abs(j - sag); if (d > R + 0.3 || v > lid) continue; if (open < 0.95 && v > lid - 1) { g.p(X + i, Y + j, E[1]); continue; }       // the lids are round, too
          const px = Math.hypot(i - 2, j - 2) * 0.8;
          g.p(X + i, Y + j, px < 5.4 ? DEEP : px < 6.6 ? E[1] : d > R - 1.2 ? (i + j < 0 ? E[1] : E[0]) : i - j * 0.4 + bay(i + 16, j + 16) * 5 > 3 ? E[2] : E[1]);
        }
        if (open > 0.7) { g.r(X - 2, Y - 4, 3, 3, E[4]); g.r(X + 5, Y + 5, 2, 1, E[2]); }
      }
    }
  });

  /* ============================================================ gulper: 1,400 m
     The gulper eel: a small head at the very front of enormous jaws, a loose black
     pouch under them, a whip of a body with a light at its end. Painted facing
     right. gape: how far the jaws are apart; bag: how full of water the pouch is. */
  const GU = { G: ramp(PL[0], SL[1], PL[2], PL[3], PL[4], PL[5]), IN: ramp(P.flameDeep, TP.shared[0], RED[0], TP.shared[1]), n: 26 };
  const SHRIMP = V6.outlined(V6.sprite(['a...pp..', '.aKppPp.', 'aaPpPpPp', '..l.l.pp'], { a: TP.shared[2], K: P.ink, p: TP.shared[2], P: TP.shared[3], l: TP.shared[1] }), P.ink);
  N.animal('gulper', {
    from: 1290, to: 1540, at: 1400, len: 110, lane: 'right', x: 0.5, side: 'bottom',
    make(api) {
      const G = GU.G, n = GU.n, pad = Pad(190, 130, 124, 44), act = deed(3.2, 0.36, 0.9), X = new Float32Array(n), Y = new Float32Array(n), U = new Float32Array(n), D = new Float32Array(n), box = { x: 0, y: 0, w: 70, h: 28 };
      let w = 0, gape = 0, bag = 0, fwd = 0, by = 0, tail = 0, tx = 0, ty = 0, close = 0, off = 0;
      const flat = api.H < 120, LOW = flat ? -19 : 15;                 // it hangs below its depth: the mark at 1,344 m has its words on this side. In a low window there are none, but the red sign of his depth: it is over that
      const u = () => act.at();
      const droop = () => clamp((112 - (api.W / 2 + api.sub.x - off)) / 62, 0.22, 1.2);
      function paint(t) {
        const s = pad.s, ox = pad.ax, oy = pad.ay, d = droop(), a = u(), lump = a > 0.6 ? lerp(1, n + 2, smooth(a, 0.6, 0.95)) : -9;
        /* the body: a wave that grows toward the tail, and it hangs a little */
        const L = 100, ds = L / (n - 1); let x = ox - 1, y = oy - 1;
        for (let k = 0; k < n; k++) {
          const q = k / (n - 1), f = d * ease(Math.min(1, q * 1.5)) + (0.1 + 0.85 * Math.pow(q, 0.8)) * Math.cos(w - q * 7.4); X[k] = x; Y[k] = y; x -= Math.cos(f) * ds; y += Math.sin(f) * ds;
          const r = 3.7 * Math.pow(1 - q, 0.8) + 0.4, b = 3 * Math.exp(-Math.pow((k - lump) / 1.4, 2)); U[k] = r + b + (k > 2 && k < n - 6 ? 1.6 : 0); D[k] = r * 0.92 + b;
        }
        tx = X[n - 1] - ox; ty = Y[n - 1] - oy;
        /* along its back a low fin, on rays */
        sweep(s, n, X, Y, U, D, 1, (k, v, h) => { const e = U[k | 0] + h; return G[k > 2 && k < n - 6 && e < 1.7 ? ((k * 1.35) & 1 ? 3 : 2) : v < -0.1 ? 3 : v < 0.55 ? 2 : 1]; });
        s.r(Math.round(X[n - 1]) - 1, Math.round(Y[n - 1]) - 1, 3, 2, col(TP.shared[2]));
        /* the pouch: empty it hangs in pleats under the jaws, deepest at the back */
        const o = gape < 0.14 ? 0 : clamp(gape, 0, 1.15), full = Math.max(bag, o), rx = 16.5 + 8 * bag + 2 * o, ry = Math.min(27, 5.5 + 16 * bag + 21 * o), cx = ox + 12 - 4 * bag - o, cy = oy + ry - 3.4;
        for (let j = Math.floor(-ry); j <= ry; j++) for (let i = Math.floor(-rx); i <= rx; i++) {
          const wd = 1 - 0.34 * (1 - Math.min(1, full * 1.6)) * (i / rx), e = (i * i) / (rx * rx) + (j * j) / (ry * ry * wd * wd); if (e > 1) continue;
          const fold = Math.sin(Math.atan2(j + ry * 1.05, i + rx * 1.2) * 24) * (0.55 + 0.25 * full), z = Math.sqrt(1 - e), q = 0.75 + z * 1.35 + i / rx * 0.5 - j / ry * 0.95 + fold;
          s.p(Math.round(cx + i), Math.round(cy + j), G[clamp(Math.round(q), 1, 3)]);
        }
        if (full > 0.5) { wn = 0; for (let k = 0; k <= 8; k++) { const f = -0.95 + k * 0.085; wire(cx + Math.cos(f) * rx * 0.8, cy + Math.sin(f) * ry * 0.8); } thread(s, G[4]); }
        /* the two jaws, from a hinge at the back: the snout goes up, the chin down and forward */
        const sx = ox + 31 - 6 * o, sy = oy - 2.5 - 11 * o, qx = ox + 29 - 9 * o, qy = oy + 1 + 36 * o * Math.min(1, ry / 24);
        if (o > 0) {
          const mx = (sx + qx) / 2, my = (sy + qy) / 2, dx = qx - sx, dy = qy - sy, a1 = Math.hypot(dx, dy) / 2, ux = dx / a1 / 2, uy = dy / a1 / 2, b1 = 1.5 + 12 * o;
          for (let j = -Math.ceil(a1 + 2); j <= a1 + 2; j++) for (let i = -Math.ceil(b1 + 3); i <= b1 + 3; i++) {
            const p = i * ux + j * uy, r = -i * uy + j * ux, e = Math.sqrt((p * p) / (a1 * a1) + (r * r) / (b1 * b1)); if (e > 1.13) continue;
            const X1 = Math.round(mx + i), Y1 = Math.round(my + j);
            if (e > 0.94) { s.p(X1, Y1, G[r < 0 ? 5 : 4]); continue; }
            /* down its throat: rounds that get darker */
            const f = Math.hypot(p / a1 + 0.05, r / b1 - 0.32), rib = Math.sin(Math.atan2(p / a1, r / b1 - 0.4) * 12) > 0.62;
            s.p(X1, Y1, f < 0.3 ? DEEP : f < 0.55 ? GU.IN[0] : GU.IN[rib ? 3 : f < 0.85 ? 1 : 2]);
          }
        } else { wn = 0; for (let i = 0; i <= 31; i++) wire(ox + i, oy + 1.6 - Math.sin(i / 31 * Math.PI) * 1.5 - i * 0.04); thread(s, G[4]); wn = 0; for (let i = 1; i <= 31; i++) wire(ox + i, oy + 0.6 - Math.sin(i / 31 * Math.PI) * 1.5 - i * 0.04); thread(s, G[0]); }
        for (let i = 0; i <= 60; i++) { const f = i / 60, r = lerp(2.9, 0.9, f) + 1.15 * Math.exp(-Math.pow((f - 0.86) / 0.1, 2)), px = lerp(ox - 3, sx, f), py = lerp(oy - 2.2, sy, f) - Math.sin(f * Math.PI) * (0.8 + 2.4 * o); for (let j = -r; j <= r * 0.8; j += 0.5) s.p(Math.round(px), Math.round(py + j), G[j < -r * 0.35 ? 4 : j < r * 0.4 ? 3 : 2]); }
        /* the eye, tiny, at the very front */
        const ex = Math.round(sx - 5), ey = Math.round(sy - 1);
        if (blink(t, 5) && a < 0) s.hl(ex - 1, ey, 3, G[1]); else { s.p(ex - 1, ey, col(TP.rink[2])); s.p(ex, ey - 1, col(TP.rink[3])); s.p(ex + 1, ey, col(TP.rink[2])); s.p(ex, ey + 1, col(TP.rink[2])); s.p(ex, ey, DEEP); if (a >= 0) { s.p(ex - 1, ey - 1, col(TP.rink[3])); s.p(ex + 1, ey - 1, WHITE); s.p(ex + 1, ey + 1, col(TP.rink[2])); s.p(ex - 1, ey + 1, col(TP.rink[2])); } }
      }
      function pose(t, near) {
        const a = u(); close = near;
        if (a < 0) { gape = 0; bag = 0.1 + 0.07 * Math.sin(t * 0.9); fwd = Math.sin(t * 0.37) * 5; return; }
        const m = V6.motion, q = m ? a : 0.36;
        gape = q < 0.12 ? 0 : q < 0.5 ? back(seg(q, 0.12, 0.27)) + Math.sin(q * 90) * 0.02 : 1 - smooth(q, 0.5, 0.57); if (gape < 0.05) gape = 0;
        bag = q < 0.12 ? 0 : q < 0.5 ? seg(q, 0.12, 0.3) * 0.8 : q < 0.6 ? 0.8 + 0.35 * Math.sin(seg(q, 0.5, 0.6) * Math.PI) : 0.8 * (1 - smooth(q, 0.62, 0.9)) + 0.1;
        fwd = -6 * hold(q, 0, 0.1, 0.12, 0.2) + 11 * hold(q, 0.16, 0.4, 0.6, 0.95);
      }
      return {
        update(dt, t, near) {
          act.run(dt); w += dt * (u() >= 0 && u() < 0.5 ? 3.4 : 1.9); by = LOW + Math.sin(t * 0.8) * 2; if (!V6.motion) { w = 0.6; by = LOW; } off = aside(api, 64); pose(t, near); fwd -= off;
          tail = 0.55 + 0.45 * Math.sin(t * 1.3); if (u() > 0.9) tail = 1;
          const big = Math.max(gape, bag); box.x = api.dir * (fwd + 2 + off / 2); box.y = by + (flat ? 2 : -2) + big * 6; box.w = 62 - off; box.h = (flat ? 28 : 35) + big * 34;
        },
        draw(g, x, y, t) { if (away(api, y, -60, 120)) return;
          if (fresh(pad, t + ':' + act.t + ':' + act.held)) { paint(t); ink(pad); }
          const X0 = x + Math.round(api.dir * fwd), Y0 = y + Math.round(by), a = u(), f = api.dir;
          shine(api, f * (fwd - 6), by + 8 + Math.max(gape, bag) * 14, 62, close, a >= 0 ? 1 : 0.5);
          put(g, pad, X0, Y0, f < 0);
          /* a shrimp, for all that */
          if (a >= 0 && a < 0.5) { const q = V6.motion ? a : 0.2, k = smooth(q, 0.27, 0.46), sx = lerp(48 - q * 14 + Math.sin(q * 40), 22 + fwd + off, k) - off, sy = lerp(6 + Math.sin(q * 26) * 2, 12, k); if (k < 0.86) g.blit(SHRIMP, x + Math.round(f * sx) - 5, y + Math.round(by + sy) - 3, f > 0 ? SAME : FLIP); }
        },
        lights(g, x, y) { api.glow(g, x + Math.round(api.dir * (fwd + tx)), y + Math.round(by + ty), 6, 'rose', tail); },
        box: () => clear(api, box),
        act() { if (act.go()) api.play('animal.gulper'); },
        _st: () => ({ gape, bag, act: act.t })
      };
    }
  });

  /* ============================================================= dumbo: 3,800 m
     The dumbo octopus: a soft round mantle, two fins like ears, big eyes, and arms
     joined almost to their tips by a web, which opens like an umbrella. */
  const DU = { M: ramp(TP.music[0], TP.music[1], TP.music[2], TP.music[3], P.plum[7]), arms: [-1.32, -0.84, -0.3, 0.3, 0.84, 1.32] };
  N.animal('dumbo', {
    from: 3680, to: 3960, at: 3800, len: 60, lane: 'right', x: 0.46, side: 'bottom',
    make(api) {
      const M = DU.M, pad = Pad(90, 92, 45, 38), act = deed(3.4, 0.5, 0.85), X = new Float32Array(8), Y = new Float32Array(8), U = new Float32Array(8), D = new Float32Array(8), flat = api.H < 120, LOW = flat ? -20 : 17, box = { x: 0, y: LOW, w: 46, h: 44 };
      const EAR = [3.4, 4.4, 5.6, 6.4, 6.6, 6.2, 5.0, 2.8];
      let w = 0, web = 0.5, x0 = 0, y0 = 0, tilt = 0, look = -1, up = 0, flap = 1, joy = 0, close = 0, off = 0;
      function ear(s, d, cx, cy) {
        for (let k = 0; k < 8; k++) { const q = k / 7, a = lerp(0.12 + flap * 0.72 * Math.sin(w - q * 1.3), 0.86 + 0.12 * Math.sin(w * 2.6 - q * 2), up) - tilt * 0.1 * d; X[k] = k ? X[k - 1] + Math.cos(a) * 2.35 * d : cx + d * 8; Y[k] = k ? Y[k - 1] - Math.sin(a) * 2.35 : cy - 6; U[k] = EAR[k] * 0.75; D[k] = EAR[k]; }
        sweep(s, 8, X, Y, U, D, -d, (k, v) => M[k < 1.6 ? 2 : v < -0.45 ? 4 : v > 0.62 ? 2 : 3]);
      }
      function paint(t) {
        const s = pad.s, cx = pad.ax + tilt * 1.5, cy = pad.ay, o = clamp(web, 0, 1.12);
        ear(s, -1, cx, cy); ear(s, 1, cx, cy);
        /* the web: an umbrella when it is open, a tulip when it is not */
        const top = 3, hgt = lerp(22, 13, o), R = lerp(9.5, 25, o), breath = Math.sin(w * 0.5) * 0.8;
        const wide = q => lerp(8.5 + 3.4 * Math.sin(Math.min(1, q * 1.15) * Math.PI) - 1.5 * q, 8.5 + (R - 8.5) * Math.pow(Math.sin(Math.min(1, q) * Math.PI / 2), 0.85), o);
        for (let j = 0; j <= hgt; j++) {
          const q = j / hgt, hw = wide(q) + breath * q, sh = -tilt * q * 3;
          for (let i = -Math.round(hw); i <= Math.round(hw); i++) {
            const a = Math.asin(clamp(i / (hw + 0.4), -1, 1)); let b = 9, gap = 1, m = 0; for (let k = 0; k < 6; k++) { const e = Math.abs(a - DU.arms[k]); if (e < b) { b = e; m = k; } }
            gap = b / 0.27; if (q > 1 - 0.24 * Math.min(1, gap * gap) * (0.5 + 0.5 * o)) continue;
            const px = b * hw * Math.max(0.25, Math.cos(a)), side = a - DU.arms[m];
            s.p(Math.round(cx + i + sh), cy + top + j, M[px < 1.05 ? (a < -0.6 ? 4 : 3) : q > 0.86 || (a > 0.7 && q > 0.3) || q < 0.12 ? 1 : 2]);
          }
        }
        /* the tips of its arms, curling late */
        for (let k = 0; k < 6; k++) {
          const a = DU.arms[k], hw = wide(1) + breath, bx = cx + Math.sin(a) * hw - tilt * 3, y1 = cy + top + hgt - 1, len = lerp(7, 5, o) + (k % 2); wn = 0;
          for (let j = 0; j <= 10; j++) { const q = j / 10, c = Math.sin(w * 0.5 - 0.9 + k * 1.3) * 0.5 + (o - 0.4) * 1.3; wire(bx + Math.sin(a) * q * len * (0.4 + o * 0.7) + Math.sin(q * 2.6) * c * Math.sign(a) * 2.4, y1 + q * len * (1 - o * 0.45) - q * q * o * 3); }
          thread(s, M[3], M[2], 0.6);
        }
        /* the mantle */
        for (let j = -19; j <= 6; j++) {
          const q = (j + 5) / (j < -5 ? 14 : 13), hw = (11.6 - (j > -2 ? (j + 2) * 0.32 : 0)) * Math.sqrt(Math.max(0, 1 - q * q * (j < -5 ? 1 : 0.55))), sh = tilt * -j * 0.12;
          for (let i = -Math.round(hw); i <= Math.round(hw); i++) { const u = i / 11.6, l = Math.sqrt(Math.max(0, 1 - u * u - q * q * 0.8)), k = 1.6 + l * 1.5 - u * 0.9 - q * 0.75; s.p(Math.round(cx + i + sh), cy + j, M[clamp(Math.round(k), 1, 4)]); }
        }
        s.hl(Math.round(cx - 6 + tilt * 1.8), cy - 14, 3, WHITE); s.p(Math.round(cx - 7 + tilt * 1.6), cy - 13, WHITE);
        /* its face: the eyes far apart, a little blush below them */
        const lx = Math.round(look * 1.4), shut = joy > 0.5 ? 2 : blink(t, 3, 4.7) ? 1 : 0;
        for (const d of [-1, 1]) {
          const ex = Math.round(cx) + d * 7 + lx, ey = cy;
          if (shut === 2) { s.p(ex - 2, ey, DEEP); s.p(ex - 1, ey - 1, DEEP); s.p(ex, ey - 1, DEEP); s.p(ex + 1, ey - 1, DEEP); s.p(ex + 2, ey, DEEP); }
          else if (shut) s.hl(ex - 2, ey, 5, M[0]);
          else { s.rr(ex - 2, ey - 3, 5, 6, DEEP); s.r(ex - 1 + (look > 0 ? 1 : 0), ey - 2, 2, 2, WHITE); s.p(ex + (look > 0 ? 0 : 1), ey + 1, M[2]); }
          s.hl(ex + d - 1, ey + 4, 3, col(TP.shared[3]));
        }
        s.hl(Math.round(cx) + lx - 1, cy + 3, 2, M[1]);
      }
      return {
        update(dt, t, near) {
          act.run(dt); close = near; const a = act.at(), m = V6.motion; look = approach(look, clamp((api.sub.x - x0) / 24, -1, 1), 3, m ? dt : 9);
          let rise = 0; joy = 0; up = 0; flap = 1;
          if (a < 0) { w += dt * 4.6; web = approach(web, 0.3 + 0.42 * Math.sin(w / 3) * Math.sin(w / 3), 4, m ? dt : 9); tilt = approach(tilt, Math.sin(t * 0.4) * 0.5 + near * look * 0.4, 2, m ? dt : 9); x0 = approach(x0, Math.sin(t * 0.31) * 5 + near * look * 5, 1.2, m ? dt : 9); }
          else {
            /* gather, one great flap, then the umbrella opens and it floats down on it */
            const q = m ? a : 0.6; w += dt * (q < 0.3 ? 7 : 4); flap = q < 0.34 ? 1.5 : 1; up = hold(q, 0.3, 0.42, 0.86, 1);
            web = q < 0.3 ? lerp(web, 0, 0.25) : m ? lerp(0, 1.02, back(seg(q, 0.3, 0.46))) * (1 - 0.6 * smooth(q, 0.88, 1)) : 1;
            rise = 4 * hold(q, 0, 0.1, 0.12, 0.2) - 21 * smooth(q, 0.13, 0.36) + 21 * smooth(q, 0.4, 0.98); joy = q > 0.46 && q < 0.9 ? 1 : 0;
            const sway = hold(q, 0.38, 0.5, 0.9, 1) * Math.sin((q - 0.4) * 15); tilt = approach(tilt, sway * 1.5, 9, m ? dt : 9); x0 = approach(x0, sway * 7, 5, m ? dt : 9);
          }
          if (!m && a < 0) { w = 1.1; x0 = 0; tilt = 0; web = 0.62; }
          off = flat ? 0 : aside(api, 60); y0 = LOW + (off ? 12 : 0) - Math.sin(w - 0.6) * 2 * (1 - up) + rise * (off || flat ? 0.5 : 1) + Math.sin(t * 0.5) * 2; box.x = x0 + off; box.y = y0 + 2; box.w = 48; box.h = 46;
        },
        draw(g, x, y, t) { if (away(api, y, -60, 100)) return; shine(api, x0 + off, y0 + 2, flat ? 56 : 46, close, flat ? 1 : 0.7); if (fresh(pad, t + ':' + act.t + ':' + act.held)) { paint(t); ink(pad); } put(g, pad, x + Math.round(x0 + off), y + Math.round(y0)); },
        box: () => clear(api, box),
        act() { if (act.go()) api.play('animal.dumbo'); },
        _st: () => ({ web, act: act.t })
      };
    }
  });

  /* ---------------------------------------------- what others left on the ledges
     dive-water.js keeps a smoker and a whale's bones on two ledges. Ours are bigger
     and alive, so theirs go away while ours are there; give() puts them back. */
  function take(name) {
    const had = { m: null, list: [], y: 0 };
    return {
      take() {
        let m = WA._m && WA._m(); if (!m) return;
        if (!m.things) { WA.draw(new V6.Surface(m.W, m.H), { top: 1100, W: m.W, H: m.H, t: 0, dt: 0, vy: 0, lamp: null, lights: [] }); m = WA._m(); }        // they are laid out by the first drawing
        if (had.m === m || !m.things) return;
        const y = WA.stand(name, m.W).y; had.m = m; had.list = m.things.filter(T => Math.abs(T.y + T.s.H - y) < 9); m.things = m.things.filter(T => !had.list.includes(T));
        if (name === 'vent' && m.vent) { had.y = m.vent.y; m.vent.y = -1e6; }
      },
      give() { const m = had.m; if (!m) return; m.things.push(...had.list); if (name === 'vent' && m.vent) m.vent.y = had.y; had.m = null; }
    };
  }
  /** a ledge with two lodgers, each at its own def.x: at(px) is a place so many px from the ledge's edge, seen from
      the home of the one at x; w how wide the ledge is */
  function edge(api, x) { const a = api.lane.x0, b = api.lane.x1, w = b - a, home = a + x * w, left = a + b < 0; return { w, d: left ? -1 : 1, at: px => (left ? b - px : a + px) - home }; }

  /** a sill of rock on a ledge at the right, UP px high, from the lip to the frame's edge. The red mark of his depth is level
      with the ledge, and in a low window the whole sign: UP keeps the feet of who lives there above it. C: its colours, dark
      to light. Baked once; blit it at the ledge's row and the home's x + .x (home: where that is in the lane, 0..1) */
  const UP = 7;
  function sill(api, name, home, C) {
    const st = WA.stand(name, api.W), n = Math.ceil(api.W / 2 - (st.x - st.w / 2)) + 3, h = UP + 13, s = new V6.Surface(n, h);
    for (let i = 0; i < n; i++) {
      const top = UP - Math.round((UP + 1) * (1 - Math.pow(Math.max(0, 1 - i / 7), 2.4)) - 1 + (i < 9 ? (vn(i / 2.2, st.y) - 0.5) * 2 : 0)), foot = UP + 2 + Math.min(9, i * 0.9);
      for (let j = Math.max(0, top); j < h; j++) {
        const d = j - top, deep = (j - UP) / 11; if (j > foot || deep + (vn(i / 6, j / 3 + st.y) - 0.5) * 0.5 > 1 - bay(i, j) * 0.8) continue;
        s.p(i, j, C[clamp(Math.floor(d < 1 ? 4.6 + vn(i / 5, 3) : d < 2 ? 3.8 : 1 + vn(i / 5.5 + 3, j / 2.6 + st.y) * 3.4 - d * 0.07 + (i < 6 ? 0.4 : 0)), 0, C.length - 1)]);
      }
    }
    return { s, x: Math.round(st.x - st.w / 2 - 3 - (st.x + (home - 0.5) * st.w)), y: 1 - UP };
  }
  const ROCK = ramp(SL[0], SL[1], SL[2], SL[3], SL[4], SL[5]);
  N.sill = { UP, make: sill };                                       // for the tripod fish, in dive-abyss.js

  /* =============================================================== vent: 2,500 m
     A black smoker: crooked towers grown together, crusted pale, a tight fast jet
     at the mouth that spreads into billows. The smoke is some sixty round puffs
     that are pushed, slowed and grown; each is a small ball with a lit side, and
     the old ones thin out through the dither, before they reach the whale's way. */
  const VE = {
    ROCK: ramp(SL[0], SL[1], SL[2], SL[3], SL[4], SL[5]), RUST: ramp(P.wood[0], P.wood[1], P.wood[2], P.wood[3]), CRUST: ramp(SL[5], SL[6], SL[7], SL[8]),
    SMOKE: ramp(SL[0], SL[1], SL[2], SL[3], SL[4], SL[6]), baked: {}
  };
  const CRAWL = V6.outlined(V6.sprite(['.wrW..', 'wwWWWw', '.l.l..'], { w: SL[7], W: P.white, l: SL[6], r: TP.shared[2] }), P.ink);
  const VCRAB = [['ww.....ww', 'w.......w', '.w.K.K.w.', '..wWWWw..', '.lwWWWwl.', 'l..l.l..l'], ['.........', 'ww.....ww', 'ww.K.K.ww', '..wWWWw..', '.lwWWWwl.', '..l...l..']].map(r => V6.outlined(V6.sprite(r, { w: SL[7], W: P.white, l: SL[6], K: P.ink }), P.ink));
  /** the towers: hw is half of how wide they stand, h how high. The mouth of the tall one is at (mx, my) */
  function towers(hw, h) {
    const key = hw + ':' + h; if (VE.baked[key]) return VE.baked[key];
    const p = Pad(hw * 2 + 14, h + 12, hw + 7, h + 6), s = p.s, C = VE.ROCK, out = { s, ax: p.ax, ay: p.ay, mouths: [] };
    const tower = (cx, high, r0, seed) => {
      const t = Pad(p.w, p.h, 0, 0), q = t.s, base = p.ay; let mx = 0;
      for (let y = 0; y <= high; y++) {
        const f = y / high, yy = base - high + y, c = cx + (vn(y / 13, seed) - 0.5) * 9 * (1 - f) + (vn(y / 5, seed + 2) - 0.5) * 2;
        /* it widens downward in steps, with lips where it once ended */
        const turn = y * 0.27 + vn(y / 9, seed + 8) * 5 + seed, lip = Math.pow(Math.max(0, Math.sin(turn)), 5) * 2.2 * (y > 5 ? 1 : 0), r = r0 * (0.85 + 1.15 * Math.pow(f, 1.5)) + (vn(y / 3.6, seed + 5) - 0.5) * 3 + lip;
        if (!y) mx = Math.round(c);
        for (let x = Math.round(c - r); x <= Math.round(c + r); x++) {
          const u = (x - c) / r, n = vn(x / 4 + seed, yy / 3.1), n2 = vn(x / 2 + 30, yy / 1.7 + seed), pale = vn(x / 5.2 + 60, yy / 6.4 + seed * 3);
          let k = 2.7 - u * 1.9 - Math.pow(Math.abs(u), 5) * 0.8 + (n - 0.5) * 2.5 + (n2 - 0.5) * 0.7 + lip * 0.5 - (lip < 0.2 && Math.sin(turn - 0.9) > 0.8 ? 1.2 : 0);
          let c1 = C[clamp(Math.round(k), 0, 5)];
          if (vn(x / 7 + 90, yy / 11 + seed) > 0.66) c1 = VE.RUST[clamp(Math.round(k - 0.7), 0, 3)];
          if ((lip > 1 && u < 0.55 && vn(x / 3.4 + seed * 7, yy / 9) > 0.56) || (pale > 0.72 && u < 0.4)) c1 = VE.CRUST[clamp(Math.round(k - 1.9), 0, 3)];
          q.p(x, yy, c1);
        }
      }
      q.hl(mx - 2, base - high, 5, VE.CRUST[3]); q.hl(mx - 1, base - high, 3, DEEP); q.hl(mx - 2, base - high + 1, 2, VE.CRUST[2]);
      ink(t); s.blit(q, 0, 0); out.mouths.push([mx - p.ax, -high]);
    };
    const m = p.ax, k = hw / 22;
    tower(m + 13 * k, Math.round(h * 0.6), 3.4 * k + 0.6, 21); tower(m - 14 * k, Math.round(h * 0.46), 3 * k + 0.6, 33); tower(m - 2 * k, h, 4.8 * k + 0.8, 12); tower(m + 9 * k, Math.round(h * 0.27), 4 * k + 0.6, 47);
    return (VE.baked[key] = out);
  }
  /** one puff: a ball lit from the left, where the lamp is; thin 0..1 how much of it is left */
  function puff(g, X, Y, r, tone, thin) {
    const S = VE.SMOKE, R = Math.ceil(r); X = Math.round(X); Y = Math.round(Y);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const e = (i * i + j * j) / (r * r); if (e > 1) continue;
      const b = bay(X + i, Y + j); if (b > thin * (1.7 - e * 0.9)) continue;
      const q = tone + (-i * 0.95 - j * 0.75) / r * 1.35 + (1 - e) * 0.5 + (b - 0.5) * 0.75;
      g.p(X + i, Y + j, S[q < 0 ? 0 : q > 5 ? 5 : q | 0]);
    }
  }
  N.animal('vent', {
    from: 2280, to: 2740, at: 2500, len: 150, lane: 'floor', on: 'vent', x: 0.27, side: 'left',
    make(api) {
      const E = edge(api, 0.27), hw = Math.round(clamp(E.w * 0.23, 13, 25)), h = Math.round(clamp(Math.min(55, api.lo.fh * 0.46), 32, 55)), T = towers(hw, h), old = take('vent'), act = deed(3.6, 0.6, 0.75), cx = E.at(hw + 2);
      const mx = cx + T.mouths[2][0], my = T.mouths[2][1] + 1 - UP, R = rng(77), PU = [], lastK = { x: 0, y: 0 }, SI = sill(api, 'vent', 0.27, ROCK), box = { x: cx - 1, y: -h * 0.62 - UP, w: hw * 2 + 2, h: h * 1.24 };
      let born = 0, near0 = 0, kx = 0, ky = 0;
      const LITTLE = [{ y: 0.2, w: 0.7, v: 0.31, s: 1 }, { y: 0.44, w: 0.42, v: 0.24, s: 3.4 }, { y: 0.68, w: 0.22, v: 0.37, s: 5.2 }];          // each has its own storey: two side by side would look like eyes
      for (const M of [T.mouths[0], T.mouths[1]]) for (let i = 0; i < 9; i++) M.push(R());
      function blow(dt, q) {                                               // q: the deed, 0..1, or -1
        const stop = q > 0.36 && q < 0.47 ? 0 : 1, stir = q < 0 ? 0 : hold(q, 0, 0.06, 0.34, 0.48), X0 = mx + Math.sin(q * 34) * 5, Y0 = my - 34;
        born += dt * 17 * stop * (1 + stir);
        while (born > 1) { born--; PU.push({ x: mx + (R() - 0.5) * 2, y: my, vx: (R() - 0.5) * 7, vy: -62 - R() * 12, t: 0, T: 3.2 + R() * 1.1, k: R(), s: (R() - 0.5) * 2 }); }
        for (let i = PU.length - 1; i >= 0; i--) {
          const p = PU[i]; p.t += dt; if (p.t > p.T) { PU.splice(i, 1); continue; }
          const drag = Math.exp(-2.1 * dt), a = p.t / p.T;
          p.vx = p.vx * drag + (Math.sin(p.y * 0.08 + p.t * 0.9) * 12 * a + p.s * 78 * a + 4) * dt; p.vy = -12 + (p.vy + 12) * drag;
          if (stir > 0) { const dx = p.x - X0, dy = (p.y - Y0) * 1.1, d = Math.hypot(dx, dy) || 1, k = stir * Math.exp(-Math.pow(d / 30, 2)) * 13 * dt; p.vx += (-dy * 7.4 - p.vx) * k * 0.6 - dx * k * 5; p.vy += (dx * 7.4 - p.vy) * k * 0.6 - dy * k * 5; }
          /* the krill stirs it too, when it swims through */
          const ex = p.x - api.krill.x, ey = p.y - api.krill.y, e2 = ex * ex + ey * ey; if (e2 < 300) { p.vx += clamp(kx, -80, 80) * dt * 2.2; p.vy += clamp(ky, -80, 80) * dt * 2.2; }
          p.x += p.vx * dt; p.y += p.vy * dt;
        }
      }
      const rad = p => 1.8 + (10 + 5 * p.k) * Math.pow(p.t / p.T, 0.72);
      function settle(q) { PU.length = 0; born = 0; for (let i = 0; i < 130; i++) blow(0.05, -1); if (q) for (let i = 0; i < 32; i++) blow(0.05, 0.02 + i / 32 * 0.4); }
      settle();
      let was = false;
      return {
        update(dt, t, near) {
          old.take(); near0 = near; act.run(dt);
          if (!V6.motion) { if (was !== act.held) { was = act.held; settle(was); } return; }
          if (was) { was = false; settle(); }
          if (dt > 0) { kx = approach(kx, (api.krill.x - lastK.x) / dt, 8, dt); ky = approach(ky, (api.krill.y - lastK.y) / dt, 8, dt); lastK.x = api.krill.x; lastK.y = api.krill.y; blow(Math.min(dt, 0.05), act.at()); }
        },
        draw(g, x, y, t) { if (away(api, y, -118, 14)) return;
          const all = !lined(g); if (all) g.blit(SI.s, x + SI.x, y + SI.y);
          const q = act.at(), X = x + Math.round(cx), k = q < 0 ? 0 : hold(q, 0.34, 0.45, 0.46, 0.52);
          shine(api, cx, -h * 0.55, 62, near0, 0.72); shine(api, cx + 6, -h - 34, 64, near0, 0.62);
          /* two small ones that only seep: pale, thin. (The cream line goes round the towers, not round every puff) */
          if (all) for (const M of [T.mouths[0], T.mouths[1]]) for (let i = 0; i < 9; i++) { const a = mod(t * 0.23 + i / 9, 1), r = 1 + a * 3.4; puff(g, X + M[0] + Math.sin(a * 6 + M[2 + i] * 6) * a * 4 + a * 4, y - UP + M[1] - Math.pow(a, 0.8) * 26, r, 2.7, 1 - a); }
          /* dense and lit at the mouth; the higher, the thinner and the darker: up there it is only a haze in the lamp's beam */
          if (all) for (let i = 0; i < PU.length; i++) { const p = PU[i], a = p.t / p.T, up = smooth(my - p.y, 12, 74); puff(g, x + p.x, y + p.y, rad(p), 1.9 + p.k * 0.9 - up * 1.5, Math.min(a < 0.5 ? 1 : 2 - a * 2, 1 - up * 0.82)); }
          /* the ring it blows when it has been stirred: the back of it, the front */
          const ring = V6.motion ? seg(q, 0.46, 0.98) : act.held ? 0.5 : 0;
          if (all && ring > 0 && ring < 1) { const up = 62 * Math.pow(ring, 0.7), rx = 5 + 17 * Math.pow(ring, 0.6), ry = rx * 0.36; for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (i < 13 ? -1 : 1) * ((i % 13) / 12) * Math.PI, w = Math.sin(a * 3 + ring * 9) * 0.7; puff(g, x + mx + Math.cos(a) * rx + ring * 5, y + my - 5 - up + Math.sin(a) * ry + w, 3 + 2.2 * ring, 2.7 + Math.sin(a) * 0.7, 1.25 - ring); } }
          y -= UP; g.blit(T.s, X - T.ax, y - T.ay + 1 - (k > 0.5 ? 1 : 0));
          /* shrimp that live on it, and a crab at its foot */
          for (const L of LITTLE) { const w = t * L.v + L.s, dx = Math.sin(w) * hw * L.w, up = L.y * h + Math.sin(w * 1.7) * 3; g.blit(CRAWL, X - 3 + Math.round(dx - 2), y - Math.round(up) - (q >= 0 && q < 0.5 && mod(q * 20 + L.s, 1) < 0.5 ? 2 : 0) - (mod(w * 9, 2) < 1 ? 0 : 1), Math.cos(w) > 0 ? SAME : FLIP); }
          g.blit(VCRAB[mod(Math.floor(t * 2.2), 5) === 0 || (q > 0 && q < 0.6 && mod(q * 14, 1) < 0.5) ? 1 : 0], X - hw + Math.round(Math.sin(t * 0.21) * 4) - 2, y - 5);
        },
        box: () => box,
        act() { if (act.go()) api.play('animal.vent'); },
        gone() { old.give(); },
        _st: () => ({ n: PU.length, act: act.t })
      };
    }
  });

  /* =========================================================== tubeworm: 2,500 m
     Giant tubeworms: white tubes as tall as a person, that lean on each other, each
     with a flat red plume, pale down its middle, which goes in when it is touched. */
  const TW = { TUBE: ramp(SL[5], SL[6], SL[8], P.white), RED: ramp(FL[0], FL[1], FL[2], FL[3], FL[4]) };
  N.animal('tubeworm', {
    from: 2280, to: 2740, at: 2500, len: 150, lane: 'floor', on: 'vent', x: 0.72, side: 'top',
    make(api) {
      const E = edge(api, 0.72), hw = Math.round(clamp(E.w * 0.23, 13, 25)), wide = Math.round(clamp(E.w * 0.5, 24, 58)), high = Math.round(clamp(Math.min(48, api.lo.fh * 0.42), 26, 48)), cx = E.at(hw * 2 + 2 + wide / 2), act = deed(3, 0.2, 0.7);
      const pad = Pad(wide + 34, high + 26, (wide >> 1) + 17, high + 20), R = rng(31), ALL = [], box = { x: cx + 1, y: -(high + 8) / 2 + 2 - UP, w: wide, h: high + 10 };
      const many = Math.round(wide * 0.52);
      for (let i = 0; i < many; i++) { const row = i < many * 0.4 ? 0 : i < many * 0.75 ? 1 : 2, x = (mod(i * 0.618, 1) - 0.5) * wide * (0.86 + row * 0.05), tall = high * [0.86, 0.68, 0.42][row] * (0.82 + R() * 0.3) * (1 - Math.abs(x) / wide * 0.5); ALL.push({ row, x, h: Math.max(8, tall), lean: x / wide * 13 + (R() - 0.5) * 6, s: R() * 7, out: 1, want: 1, w: row === 0 ? 3 : 4 }); }
      ALL.sort((a, b) => a.row - b.row || a.x - b.x);
      const first = ALL.reduce((a, b, i) => (b.row === 1 && Math.abs(b.x + 3) < Math.abs(ALL[a].x + 3) ? i : a), ALL.findIndex(q => q.row === 1));
      let near0 = 0;
      const top = (q, t) => { O.x = q.x + q.lean + (V6.motion ? Math.sin(t * 0.8 + q.s) * 0.7 : 0); O.y = -q.h; return O; };
      function one(s, q, t, i) {
        const T = TW.TUBE, C = TW.RED, w = q.w, dark = q.row === 0 ? 1 : 0; top(q, t); const tx = O.x, base = q.row === 0 ? -4 : q.row === 1 ? -1 : 2;
        /* the plume: a feather that sways, or what is left of it on its way in */
        const e = q.out, ph = (q.row === 0 ? 10 : 12) * e, X = Math.round(pad.ax + tx), Y = Math.round(pad.ay - q.h);
        if (e > 0.06) for (let j = Math.ceil(ph) + 1; j >= -1; j--) {
          const f = clamp((j + 1) / (ph + 1), 0, 1), wob = Math.round(Math.sin(t * 1.15 + q.s * 2 + f * 2.2) * f * 1.5 * (V6.motion ? 1 : 0)), hq = j > ph ? 0 : Math.round((w === 3 ? 2.3 : 3) * (0.5 + 0.5 * e) * Math.pow(Math.sin(Math.PI * (0.13 + 0.83 * Math.pow(f, 0.8))), 0.7));
          s.hl(X - hq - 1 + wob, Y - j, hq * 2 + 3, INK); if (j > ph) continue;
          /* barbs to both sides of a pale stalk */
          for (let k = -hq; k <= hq; k++) { const barb = mod(j - Math.abs(k), 3) === 0; s.p(X + k + wob, Y - j, C[clamp((k === 0 ? (f > 0.78 ? 4 : f > 0.3 ? 3 : 2) : k < 0 ? (barb ? 1 : k === -hq ? 3 : 2) : barb ? 0 : 1) - (k ? dark : 0), 0, 4)]); }
        }
        /* the tube, with the rings it grew by */
        for (let j = 0; j <= q.h + base; j++) {
          const f = j / q.h, x = Math.round(pad.ax + q.x + (tx - q.x) * Math.pow(1 - f, 1.6)), yy = Y + j, ring = mod(j + q.s * 3 | 0, 7) === 0; s.hl(x - 2, yy, w + 2, INK);
          for (let k = 0; k < w; k++) s.p(x - 1 + k, yy, T[clamp((k === 0 ? 2 : k === 1 ? 3 : k === w - 1 ? 1 : 2) - dark - (ring ? 1 : 0) - (f > 0.8 ? 1 : 0), 0, 3)]);
        }
        s.hl(X - 1, Y - 1, w, INK); if (e < 0.5) { s.hl(X - 1, Y, w, col(P.flameDeep)); s.p(X - 1, Y, T[3]); s.p(X + w - 2, Y, T[2]); }
      }
      return {
        update(dt, t, near) {
          act.run(dt); near0 = near; const u = act.at(), P0 = ALL[first];
          ALL.forEach((q, i) => {
            const d = Math.hypot(q.x - P0.x, (q.h - P0.h) * 0.5) / wide; let want = 1;
            if (u >= 0) { const T = (V6.motion ? u : 0.22) * 3, a = 0.04 + d * 1.3, b = 1.15 + d * 0.8 + q.s * 0.07; if (T > a && T < b) want = 0; if (i === first) { if (T > a && T < 1.5) want = 0; else if (T >= 1.5 && T < 1.8) want = 0.32; else if (T >= 1.8 && T < 2.15) want = 0; } }
            else { top(q, t); const kx = api.krill.x - cx - O.x, ky = api.krill.y + UP - O.y + 5; if (V6.motion && kx * kx + ky * ky < 150) want = 0.1; }        // the krill came too close
            q.out = !V6.motion ? want : want < q.out ? approach(q.out, want, 26, dt) : approach(q.out, want, 2.6, dt);
          });
        },
        draw(g, x, y, t) { if (away(api, y, -84, 6)) return;
          shine(api, cx, -high * 0.5 - UP, Math.max(46, wide), near0, 0.72);
          if (fresh(pad, t + ':' + act.t + ':' + act.held + ':' + ALL[first].out)) ALL.forEach((q, i) => one(pad.s, q, t, i));
          put(g, pad, x + Math.round(cx), y + 1 - UP);
        },
        box: () => box,
        act() { if (act.go()) api.play('animal.tubeworm'); },
        _st: () => ({ act: act.t })
      };
    }
  });

  /* ============================================================== bones: 3,240 m
     A whale's bones on the mud: the skull to the edge of the ledge, right way up, its
     long jaws making a cave (the pearl octopus lives in there); behind it the spine
     and the ribs, standing. What lives on it: a fur of red worms, an eelpout, squat
     lobsters, small octopuses. k is the scale; 0, 0 the ledge's edge. */
  const WF = { B: ramp(PL[2], PL[3], PL[4], PL[5], PL[6], PL[7]), baked: {} };
  const WX0 = new Float32Array(24), WY0 = new Float32Array(24), WU = new Float32Array(24), WD0 = new Float32Array(24);
  function skeleton(wide, k) {
    const key = wide + ':' + k; if (WF.baked[key]) return WF.baked[key];
    const W = wide + 40, H = 62, ox = W - 12, oy = H - 10, B = WF.B, out = new V6.Surface(W, H), R = rng(12);
    const part = fn => { const p = Pad(W, H, 0, 0); fn(p.s); ink(p); out.blit(p.s, 0, 0); };
    /** a bone along points [x, y, thick up, thick down] */
    const bone = (s, pts, dim) => { const n = 20; for (let i = 0; i < n; i++) { const u = i / (n - 1) * (pts.length - 1); WX0[i] = ox + table(pts, u, 1) * k; WY0[i] = oy + table(pts, u, 2) * k; WU[i] = table(pts, u, 3) * k; WD0[i] = table(pts, u, 4) * k; } sweep(s, n, WX0, WY0, WU, WD0, 1, (u, v, h, x, y) => B[clamp(Math.round((v < -0.35 ? 5 : v < 0.25 ? 4 : v < 0.7 ? 3 : 2) - (vn(x / 3.4, y / 2.6) > 0.68 ? 1 : 0) - (dim || 0)), 0, 5)]); };
    const S0 = 62, step = 8, many = Math.ceil((wide / k - S0) / step) + 3;
    const rib = (i, far) => { const x = -S0 - 4 - i * step, h = (17 + 23 * Math.sin(Math.min(1, (i + 1.6) / 9) * Math.PI * 0.86)), d = far ? 4 : 0; part(s => bone(s, [[0, x + d, -4, 1.5, 1.5], [1, x - 3 + d, -h * 0.4, 1.1, 1.1], [2, x - 3.5 + d * 0.4, -h * 0.75, 0.9, 0.9], [3, x + 1.5 - d, -h, 0.5, 0.5]], far ? 2 : 0)); };
    for (let i = many; i >= 0; i--) rib(i, true);
    /* the spine: drums with their wings, half sunk in the mud */
    for (let i = many * 2; i >= 0; i--) part(s => { const x = Math.round(ox - (S0 - 3 + i * step / 2 * 1.02) * k), y = oy - 6; if (i % 2) return; s.r(x - 3, y, 6, 7, B[3]); s.hl(x - 3, y, 6, B[5]); s.vl(x - 3, y + 1, 5, B[4]); s.r(x - 1, y + 2, 2, 3, B[2]); s.hl(x - 4, y + 6, 8, B[2]); });
    for (let i = many; i >= 0; i--) rib(i, false);
    /* the skull. Its far jaw, the upper jaw arching down to the tip, the brain case with the eye's hollow, the near jaw */
    part(s => bone(s, [[0, -52, -9, 1.6, 1.6], [1, -34, -5, 1.6, 1.6], [2, -14, -7, 1.4, 1.4], [3, 1, -12, 0.8, 0.8]], 2));
    part(s => { bone(s, [[0, -52, -29, 5, 6], [1, -38, -30, 4.4, 4], [2, -22, -25, 3.2, 3], [3, -8, -16, 2.2, 2], [4, 3, -7.5, 1, 1]]); wn = 0; for (let i = 0; i <= 20; i++) { const u = i / 20; wire(ox + lerp(-46, -3, u) * k, oy + (-29.5 + 18 * Math.pow(u, 1.9)) * k); } thread(s, B[2]); });
    part(s => {
      const cx = ox - 55 * k, cy = oy - 23 * k;
      for (let j = -14; j <= 15; j++) for (let i = -15; i <= 13; i++) {
        const x = i / k, y = j / k, e = (x * x) / 118 + (y * y) / 128, knob = Math.hypot(x + 9, y - 6) / 5.4, wing = Math.hypot(x - 3, y - 9) / 5.6; if (Math.min(e, knob, wing) > 1) continue;
        const q = 4.1 - (x * 0.35 + y) / 11 * 1.5 - Math.min(e, 1) * 0.6 + (vn(i / 3 + 9, j / 3) - 0.5) * 1.6; s.p(Math.round(cx + i), Math.round(cy + j), B[clamp(Math.round(q), 1, 5)]);
      }
      s.line(cx - 6 * k, cy - 9 * k, cx - 2 * k, cy - 2 * k, B[2]);
    });
    const eye = { x: Math.round(-50 * k), y: Math.round(-20 * k) };
    for (let j = -4; j <= 4; j++) for (let i = -5; i <= 5; i++) { const e = (i * i) / 22 + (j * j) / 13; if (e <= 1) out.p(ox + eye.x + i, oy + eye.y + j, e > 0.62 ? (j < 0 ? B[1] : B[3]) : DEEP); }
    part(s => bone(s, [[0, -58, -11, 2.6, 2.6], [1, -46, -4, 2.8, 2.6], [2, -30, 0.6, 2.2, 2.2], [3, -14, -1, 1.9, 1.9], [4, 2, -5.5, 1, 1]]));
    /* its outline for the cream line, without the gaps between the ribs: that line goes over the whale, not in and out of it */
    const hull = new V6.Surface(W, H), high = [], low = []; for (let x = 0; x < W; x++) { let y = 0; while (y < oy && !out.buf[y * W + x]) y++; high[x] = y; }
    for (let x = 0; x < W; x++) low[x] = Math.min(...high.slice(Math.max(0, x - 5), x + 6));
    for (let x = 0; x < W; x++) { const y = Math.max(...low.slice(Math.max(0, x - 5), x + 6)); if (y < oy) hull.vl(x, y, oy + 2 - y, INK); }
    /* pale mats of bacteria on the mud */
    for (let x = 0; x < W; x++) { const q = vn(x / 6, 71); if (q > 0.36) { out.p(x, oy + 2, q > 0.55 ? col(SL[7]) : col(SL[6])); if (q > 0.6) out.p(x, oy + 3, col(SL[5])); } }
    /* where a worm can sit: on what looks up */
    const worms = []; for (let x = 2; x < W - 4; x++) for (let y = 3; y < oy; y++) { const c = out.buf[y * W + x]; if (c !== INK || out.buf[(y - 1) * W + x] || !out.buf[(y + 1) * W + x] || out.buf[(y + 1) * W + x] === INK) continue; if (R() < 0.62) worms.push({ x: x - ox, y: y - oy, s: R() * 7, h: 2 + (R() * 3 | 0) }); break; }
    return (WF.baked[key] = { s: out, hull, ox, oy, eye, worms, k });
  }
  const EEL = ramp(TP.shared[1], PL[5], PL[6], PL[7], TP.shared[3]);
  const LITTLE8 = [['..MMM...', '.MWMMm..', '.MMMMm..', '.KmMKm..', 'mMmMmMm.', 'M.M.m.Mm', '.m..M..m'], ['..MMM...', '.MWMMm..', '.MMMMm.M', '.mmMmm.m', 'mMmMmMmm', 'M.M.m...', '..m.M...']].map(r => V6.outlined(V6.sprite(r, { M: TP.music[2], m: TP.music[1], W: TP.music[3], K: P.deep }), P.ink));
  const SQUAT = VCRAB.map(c => { const o = new V6.Surface(c.W, c.H), a = col(SL[7]), b = col(SL[6]); for (let i = 0; i < c.buf.length; i++) o.buf[i] = c.buf[i] === a ? col(TP.shared[3]) : c.buf[i] === b ? col(TP.shared[2]) : c.buf[i]; return o; });
  /** what lies on this ledge, for both who live there: E, k, and how far the skull reaches */
  const fall = (api, x) => { const E = edge(api, x), k = clamp(Math.round(E.w / 108 * 20) / 20, 0.8, 1.15); return { E, k, wide: Math.round(E.w) }; };
  N.animal('bones', {
    from: 3030, to: 3460, at: 3240, len: 140, lane: 'floor', on: 'whale', x: 0.35, side: 'top',
    make(api) {
      const F = fall(api, 0.35), S = skeleton(F.wide, F.k), X0 = F.E.at(-1), old = take('whale'), act = deed(3.6, 0.5, 0.8), b1 = Math.min(-39 * F.k, -21 * F.k - 18), far = Math.min(b1 - 28, Math.max(-F.wide - 2, -Math.round(api.W / 2 + api.lane.x1))), box = { x: X0 + (far + b1) / 2, y: -21 * F.k, w: b1 - far, h: 44 * F.k };
      const n = 14, X = new Float32Array(n), Y = new Float32Array(n), U = new Float32Array(n), D = new Float32Array(n), eel = Pad(60, 34, 30, 17), peek = Pad(40, 24, 20, 12); let close = 0, ex = 0, ey = 0, ef = 1;
      for (let i = 0; i < n; i++) { const q = i / (n - 1); U[i] = i ? 2.8 * Math.pow(1 - q, 0.7) + 0.5 : 1.6; D[i] = i ? 2.5 * Math.pow(1 - q, 0.7) + 0.4 : 1.4; }
      function fish(p, x, y, len, w, amp, eye) {                          // facing right, its nose at (x, y)
        for (let i = 0; i < n; i++) { const q = i / (n - 1); X[i] = x - q * len; Y[i] = y + Math.sin(w - q * 5.2) * amp * q; }
        sweep(p.s, n, X, Y, U, D, 1, (u, v) => EEL[u > 3 && (v < -0.62 || v > 0.62) ? (u * 1.6 & 1 ? 0 : 4) : v < -0.1 ? 3 : v < 0.45 ? 2 : 1]);
        const bx = Math.round(x) - 2, by = Math.round(y) - 1; if (eye) { p.s.r(bx - 1, by - 1, 2, 2, DEEP); p.s.p(bx - 1, by - 1, col(TP.rink[3])); } else p.s.hl(bx - 1, by, 2, EEL[0]);
        p.s.hl(bx, by + 2, 2, EEL[0]);
      }
      return {
        update(dt, t, near) {
          old.take(); act.run(dt); close = near;
          const a = Math.sin(t * 0.16 + 1), l = Math.max(8, (F.wide - 62 * F.k) / 2 - 10); ef = Math.cos(t * 0.16 + 1) > 0 ? 1 : -1; ex = -80 * F.k - l + a * l; ey = -20 + Math.sin(t * 0.37) * 7;
        },
        draw(g, x, y, t) { if (away(api, y, -60, 8)) return;
          const u = act.at(), m = V6.motion, q = u < 0 ? -1 : m ? u : 0.5, bx = x + Math.round(X0), sweepX = lerp(-6, -F.wide, smooth(q, 0.1, 0.5));
          shine(api, X0 - 30 * F.k, -14, 58, close, 0.62); shine(api, X0 - 86 * F.k, -16, 52, close, 0.5);
          if (q >= 0) { const e = hold(q, 0.02, 0.12, 0.86, 1); api.lit(X0 + sweepX, -16, 44, e); api.lit(X0 - 44 * F.k, -20, 40, e * 0.9); }
          const all = !lined(g); g.blit(all ? S.s : S.hull, bx - S.ox, y - S.oy + 1);
          /* the worms: they stand in the red they are known for, and duck one after the other */
          if (all) for (const o of S.worms) {
            let e = 0.55 + 0.45 * (vn(t * 0.35 + o.x * 0.04, o.s) > 0.34 ? 1 : 0) * (m ? 1 : 0.6);
            if (q >= 0) e = q < 0.1 ? 0 : lerp(0, 1.7, back(seg(q, 0.1 + 0.36 * (-o.x / F.wide), 0.2 + 0.36 * (-o.x / F.wide)))) * (1 - 0.55 * smooth(q, 0.86, 1));
            const h = Math.round(o.h * e), wx = bx + o.x, wy = y + o.y + 1, s = m && h > 2 ? Math.round(Math.sin(t * 1.6 + o.x * 0.12 + o.s * 0.3) * 0.8) : 0;
            for (let j = 0; j < h; j++) g.p(wx + (j > h - 2 ? s : 0), wy - j, j < h - 1 ? FLc[0] : FLc[2]);
            if (h > 3) { g.p(wx + s - 1, wy - h, FLc[1]); g.p(wx + s + 1, wy - h, FLc[2]); }
          }
          /* small octopuses on the ribs, squat lobsters on the skull and the spine */
          const wave = q >= 0.2 && q < 0.85 && mod(q * 13, 1) < 0.5 ? 1 : 0;
          [[-73, -20], [-97, -26], [-125, -19]].forEach((o, i) => { if (-o[0] * F.k < F.wide + 6) g.blit(LITTLE8[q >= 0 ? wave : mod(t + i * 2.1, 5) < 0.2 ? 1 : 0], bx + Math.round(o[0] * F.k) - 4, y + Math.round(o[1] * F.k)); });
          [[-60, -37, 4], [-26, -28, 3], [-84, -11, 6]].forEach((o, i) => { const w = Math.sin(t * 0.3 + i * 2) * o[2], yy = i === 1 ? w * -0.32 : i === 0 ? Math.abs(w) * 0.3 : 0; g.blit(SQUAT[(Math.abs(Math.cos(t * 0.3 + i * 2)) > 0.4 && mod(t * 4, 2) < 1) || (q >= 0 && q < 0.2) ? 1 : 0], bx + Math.round(o[0] * F.k + w) - 5, y + Math.round(o[1] * F.k - yy) - 5); });
          if (fresh(eel, t + ':' + ex)) { fish(eel, 42, 17, 32, t * 3.4, 4.2, !blink(t, 4)); ink(eel); }
          put(g, eel, bx + Math.round(ex), y + Math.round(ey), ef < 0);
          /* and somebody at home behind the eye */
          const out = m ? hold(q, 0.3, 0.42, 0.74, 0.8) : q >= 0 ? 1 : 0;
          if (out > 0.05) {
            if (fresh(peek, q + ':' + t)) { fish(peek, 13 + 11 * out, 13 + Math.sin(q * 30) * 0.6, 17, t * 5, 1, !(q > 0.55 && q < 0.59) && !(q > 0.63 && q < 0.66)); ink(peek); }
            const hx = bx + S.eye.x, hy = y + S.eye.y; g.push(0, 0, [hx - 3, hy - 9, 40, 18]); put(g, peek, hx + 6, hy + 1); g.pop();
          }
        },
        box: () => box,
        act() { if (act.go()) api.play('animal.bones'); },
        gone() { old.give(); },
        _st: () => ({ act: act.t })
      };
    }
  });
  const FLc = ramp(FL[1], FL[2], FL[3]);

  /* ============================================================== pearl: 3,240 m
     A pearl octopus on her eggs, in the cave of the whale's jaws: upside down, the
     round mantle low, her arms folded out over the nest with the suckers up. One
     arm lifts like a curtain, and there they are, each egg with two eyes already. */
  const ROSE = col(TP.shared[3]), PO = { M: ramp(TP.music[0], TP.music[1], TP.music[2], TP.music[3], P.plum[7]) };
  N.animal('pearl', {
    from: 3060, to: 3430, at: 3240, len: 90, lane: 'floor', on: 'whale', x: 0.88, side: 'right',
    make(api) {
      const F = fall(api, 0.88), X0 = F.E.at(-1) - 21 * F.k, M = PO.M, pad = Pad(56, 44, 28, 34), act = deed(3.4, 0.45, 0.8), low = api.H < 120, box = { x: X0, y: low ? -6 : -9, w: 34, h: low ? 16 : 22 }; let close = 0;
      const EGG = [[8, -10], [14, -10], [5, -4], [11, -4], [17, -4]], CRACK = [0, 0, 1, 2, 2, 1, 0, -1, -1, 0, 1, 1], SPRING = [-14, -8, 2, 8, 14];
      function egg(s, x, y, i, q) {
        const wig = q > 0.36 && q < 0.7 && mod(q * 9 + i * 0.37, 1) < 0.2 ? 1 : 0, X = Math.round(x), Y = Math.round(y) - wig, shut = q > 0.5 && q < 0.54;
        s.rr(X - 3, Y - 4, 7, 9, INK); s.rr(X - 2, Y - 3, 5, 7, M[4]); s.r(X - 2, Y + 1, 5, 2, ROSE); s.hl(X - 1, Y + 3, 3, col(TP.shared[2])); s.p(X + 2, Y - 1, M[3]);
        for (const d of [-2, 1]) s.p(X + d + (d < 0 ? 1 : 0), Y - 1, shut ? M[2] : DEEP);
      }
      /** arm i, 0 (inner) .. 3 (outer): an arc over the nest, down to the mud, its tip curled; up 0..1 lifts it like a curtain */
      function arm(s, cx, cy, i, up, t, far) {
        const m = V6.motion ? 1 : 0, reach = 7 + i * 5.2, high = 8 + i * 3, wig = Math.sin(t * 0.7 + i * 1.7) * 0.6 * m, turn = -up * (0.5 + i * 0.27), c = Math.cos(turn), k = Math.sin(turn), rx = cx - 3, ry = cy - 9;
        const at = (x, y) => { x -= up * 1.5; LB.push(rx + x * c - y * k, ry + x * k + y * c); };
        for (let j = 0; j <= 8; j++) { const f = j / 8, a = Math.PI * (1 - f); at(reach / 2 * (1 + Math.cos(a)) + (f > 0.8 ? wig : 0), -Math.sin(a) * (high - 6 + up * 2) + f * (7.5 - up * 5)); }
        for (let j = 1; j <= 4; j++) { const a = j * 0.85; at(reach + wig + Math.sin(a) * 2.6, 7.5 - up * 5 - (1 - Math.cos(a)) * 1.8); }                      // the curl
        const pts = LB.slice(); limb(s, 2.5, 0.9, M[far ? 1 : 2], M[far ? 2 : 3], M[far ? 0 : 1], true);
        for (let j = 4; j < pts.length - 10; j += 2) { const x = (pts[j] + pts[j + 2]) / 2, y = (pts[j + 1] + pts[j + 3]) / 2, dx = pts[j + 2] - pts[j], dy = pts[j + 3] - pts[j + 1], l = Math.hypot(dx, dy) || 1; s.p(Math.round(x + dy / l * 1.7), Math.round(y - dx / l * 1.7), M[far ? 3 : 4]); }
      }
      function paint(q, t) {
        const s = pad.s, cx = pad.ax, cy = pad.ay, m = V6.motion, lift = q < 0 ? 0 : m ? 1.08 * hold(q, 0.1, 0.24, 0.72, 0.82) - 0.12 * hold(q, 0, 0.06, 0.08, 0.14) : 1, cross = q > 0.8 && q < 0.97, br = Math.sin(t * 0.9) * 0.5;
        if (lift > 0.12) { s.r(cx + 1, cy - 9, 17, 10, col(PL[1])); for (let i = 0; i < 5; i++) egg(s, cx + EGG[i][0], cy + EGG[i][1] + 1, i, q); }
        else s.r(cx, cy - 7, 11, 8, col(PL[1]));
        for (let i = 3; i >= 0; i--) arm(s, cx, cy, i, lift, t, i === 3);
        /* one loose tip that is never quite still */
        LB.push(cx - 7, cy - 10, cx - 9, cy - 15, cx - 7 + Math.sin(t * 0.8) * 1.5, cy - 19, cx - 3 + Math.sin(t * 0.8 + 0.6) * 2, cy - 19 + Math.cos(t * 0.8) * 1.2, cx - 3, cy - 16); limb(s, 2, 0.8, M[2], M[3], M[1], true);
        /* the mantle, low, and her face the wrong way up */
        for (let j = -8; j <= 8; j++) for (let i = -12; i <= 11; i++) { const e = (i * i) / (100 + br * 8) + (j * j) / 50; if (e > 1.28) continue; if (e > 1) { s.p(cx - 9 + i, cy - 6 + j, INK); continue; } const k = 2.75 - i * 0.09 - j * 0.15 + (1 - e) * 0.5; s.p(cx - 9 + i, cy - 6 + j, M[clamp(Math.round(k), 1, 4)]); }
        const ey = cy - 5, ex = cx - 6;
        s.rr(ex - 3, ey - 3, 7, 7, M[1]);
        if (blink(t, 6, 5) && q < 0) s.hl(ex - 2, ey, 5, M[0]); else { s.rr(ex - 2, ey - 2, 5, 5, DEEP); s.r(ex, ey - 1, 2, 2, WHITE); if (cross) { s.hl(ex - 2, ey - 2, 5, M[1]); s.hl(ex - 2, ey - 1, 5, M[0]); } }
        s.hl(cx - 15, cy - 10, 4, M[4]); s.p(cx - 16, cy - 9, M[4]);
      }
      /** the warm spring she chose: a crack in the rock under her, baked with what the light finds of the rock round it ... */
      const CK = new V6.Surface(48, 15), row0 = WA.stand('whale', api.W).y;
      for (let j = 0; j < 15; j++) for (let i = 0; i < 48; i++) {
        const d = i - 24, wx = X0 - api.sub.x + d; if (wx > -WA.face(-1, row0 + 1 + j, api.W) - 1 || Math.hypot(d / 24, j / 15) + (vn(i / 5 + 30, j / 4) - 0.5) * 0.5 > 1 - bay(i, j) * 0.75) continue;
        const c = d - CRACK[Math.min(11, j)], w = j < 3 ? 1.5 : j < 9 ? 1 : 0.4, q = 1.6 + vn(i / 4.6 + 9, j / 2.4) * 2.6 - j * 0.09 + (j < 1 ? 0.7 : 0);
        CK.p(i, j, j < 12 && Math.abs(c) < w ? DEEP : j < 10 && Math.abs(c) < w + 1 ? (c < 0 ? PL[6] : PL[5]) : SL[clamp(Math.floor(q), 1, 5)]);
      }
      /** ... and the warm water that trembles on its way up, behind her: threads that wave together, in shreds the higher they are */
      const HAZE = ramp(TP.rink[1], LY[2], LY[3], TP.rink[3]);
      function spring(g, x, y, t) {
        const high = low ? 32 : 46;
        for (let i = 0; i < SPRING.length; i++) for (let j = 0; j < high; j++) {
          const f = j / high, u = mod(j - t * 13 + i * 9, 23), len = 19 - f * 11, e = Math.min(u, len - u); if (e < 0) continue;
          g.p(x + SPRING[i] + Math.round(Math.sin(j * 0.4 - t * 3) * (0.6 + f * 1.3)), y - j, HAZE[clamp(Math.floor(e * 0.8 + 1.4 - f * 1.7), 0, 3)]);
        }
      }
      return {
        update(dt, t, near) { act.run(dt); close = near; },
        draw(g, x, y, t) { if (away(api, y, -46, 12)) return;
          const q = act.at(); shine(api, X0, -8, 34, close, 0.9); if (q >= 0) api.lit(X0 + 5, -8, 26, hold(q, 0.05, 0.2, 0.8, 0.95));
          if (!lined(g)) { shine(api, X0 + 6, -24, 30, close, 0.7); shine(api, X0, 5, 24, close, 0.9); g.blit(CK, x + Math.round(X0) - 24, y + 1); spring(g, x + Math.round(X0), y, t); }
          if (fresh(pad, t + ':' + act.t + ':' + act.held)) { paint(q, t); ink(pad); }
          put(g, pad, x + Math.round(X0), y);
        },
        box: () => box,
        act() { if (act.go()) api.play('animal.pearl'); },
        _st: () => ({ act: act.t })
      };
    }
  });

  /* =============================================================== yeti: 1,030 m
     Yeti crabs (Kiwa puravida): white, blind, with claws longer than they are, in a
     fur that bacteria live in. They wave them in what seeps out of the ledge, each
     to its own beat; and all together when more of it comes. */
  const YE = { W: WHITE, a: col(SL[8]), b: col(SL[7]), c: col(SL[6]), d: col(SL[5]) };
  N.animal('yeti', {
    from: 900, to: 1160, at: 1030, len: 90, lane: 'floor', on: 'seep', x: 0.4, side: 'top',
    make(api) {
      const E = edge(api, 0.4), act = deed(3.6, 0.26, 0.8), R = rng(5), ALL = [], reach = Math.min(E.w + 6, 92), SEEP = []; let close = 0;
      for (let i = 0; ; i++) { const px = 11 + i * 13; if (px > reach) break; ALL.push({ px, back: i % 2, s: i * 2.4 + R(), v: 3.7 + R() * 0.9, k: i % 2 ? 0.82 : 1, pad: Pad(76, 56, 38, 48) }); }
      ALL.sort((a, b) => b.back - a.back || b.px - a.px);
      const vis = Math.min(reach, 46), SI = sill(api, 'seep', 0.4, ROCK), box = { x: E.at(14), y: -15 - UP, w: 56, h: 34 };
      for (let i = 0; i < 26; i++) SEEP.push({ u: R(), px: 6 + R() * (reach - 8), v: 0.13 + R() * 0.1, s: R() * 7, big: R() > 0.6 });
      /** one crab. ph: where it is in its dance; up: arms thrown up; eat: 0..2, which hand is at its mouth; duck */
      function crab(s, k, ph, up, eat, duck, t, dim) {
        const cx = 38, gy = 48, sw = Math.sin(ph), bob = Math.abs(Math.cos(ph)) * 1.4 - duck * 3 + up * 2, bx = cx + sw * 1.8 * k, by = gy - (9 * k + bob), q = v => v * k, w = dim ? YE.b : YE.W, a1 = dim ? YE.c : YE.a, a2 = dim ? YE.c : YE.b, a3 = dim ? YE.d : YE.c, bw = Math.round;
        /* thin legs, three to a side, the knees high and wide */
        for (const d of [-1, 1]) for (let i = 2; i >= 0; i--) { wn = 0; wire(bx + d * q(4), by + 3); wire(bx + d * q(8.5 + i * 2.2), by + q(i * 0.9 - 0.4)); wire(cx + d * q(6.5 + i * 3.6), gy); thread(s, i === 2 ? a1 : a2, a3, 0.7); }
        /* the claws: a short arm out, a long one up, and a hand */
        const arm = d => {
          const mine = eat > 0 && (eat < 1 ? d < 0 : d > 0) ? Math.sin((eat % 1) * Math.PI) : 0, a = lerp(lerp(d * 0.72 + sw * 0.34, d * 0.62 + sw * 0.08, up), d * 1.45, Math.max(mine, duck * 0.8)), b = lerp(lerp(d * 0.02 + Math.sin(ph - 0.7) * 0.55, d * 0.12 + Math.sin(t * 15) * 0.16, up), d * -0.2, duck * 0.7);
          const x0 = bx + d * q(7), y0 = by - q(1.5), l1 = q(8.5 + up), l2 = q(10.5 + up * 2), ex = x0 + Math.sin(a) * l1, ey = y0 - Math.cos(a) * l1; let hx = ex + Math.sin(b) * l2, hy = ey - Math.cos(b) * l2;
          if (mine > 0) { hx = lerp(hx, bx + d * 3, mine); hy = lerp(hy, by + q(1) + Math.sin(eat * 40), mine); }
          /* the fur: strands to the outside of it, a comb of them, that droop and swing after the beat */
          const late = -Math.cos(ph - 0.7) * d * 1.6 * (1 - up);
          for (let Y = bw(ey) + 1, i = 0; Y > hy + 1; Y -= 2, i++) { const f = clamp((Y - ey) / (hy - ey || 1), 0, 1), x = bw(lerp(ex, hx, f)), l = bw(q(5.4) * (0.62 + 0.38 * Math.sin(f * 3)) + late + (i & 1 ? 1 : 0)); for (let j = 1; j <= l; j++) s.p(x + d * j, Y + (j > 3 ? 1 : 0), j > l - 2 ? a3 : a2); }
          for (let i = 1; i <= 3; i++) { const f = i / 3, x = bw(lerp(x0, ex, f)), y = bw(lerp(y0, ey, f)), l = bw(q(2.5 + i)); for (let j = 1; j <= l; j++) s.p(x, y + j, j > l - 1 ? a3 : a2); }
          LB.push(x0, y0, ex, ey); limb(s, q(1.3), q(1.5), a1, w, a2, true); LB.push(ex, ey, hx, hy); limb(s, q(1.5), q(1.9), a1, w, a2, mine > 0.3);
          /* a hand of two fingers; it snaps now and then */
          const an = Math.atan2(hy - ey, hx - ex), gap = 0.42 + 0.22 * Math.max(0, Math.sin(ph * 2 + d)) * (1 - mine) + up * 0.15; for (const e of [-1, 1]) { LB.push(hx, hy, hx + Math.cos(an + e * gap * 2) * q(3.6), hy + Math.sin(an + e * gap * 2) * q(3.6), hx + Math.cos(an + e * gap * 0.55) * q(7), hy + Math.sin(an + e * gap * 0.55) * q(7)); limb(s, q(1.4), 0.5, a1, w, a2); }
        };
        /* the shell: a broad shield, a seam across it, a point in front; under it the small combs of its mouth */
        for (let j = -7; j <= 6; j++) for (let i = -10; i <= 10; i++) {
          const e = (i * i) / 82 + (j * j) / (j < 0 ? 34 : 24); if (e > 1.2) continue; const X = bw(bx + i * k), Y = bw(by + j * k); if (e > 1) { s.p(X, Y, INK); continue; }
          const l = 2.7 - i * 0.07 - j * 0.32 - (Math.abs(j - 0.4 + i * i * 0.02) < 0.6 ? 0.9 : 0); s.p(X, Y, l > 2.7 ? w : l > 1.7 ? a1 : l > 0.9 ? a2 : a3);
        }
        s.p(bw(bx), bw(by - q(7)), w); s.p(bw(bx), bw(by - q(6)), w);
        const mo = bw(Math.sin(t * (eat ? 16 : 5) + ph) * 0.8), my = bw(by + q(3)); for (const d of [-1, 1]) { s.vl(bw(bx) + d * (2 + mo), my, 3, a3); s.vl(bw(bx) + d * (4 + mo), my, 2, a3); s.p(bw(bx + d * 3), bw(by - q(6.4)), a2); s.p(bw(bx + d * 4), bw(by - q(7.4)) - (mo > 0 ? 1 : 0), a2); s.p(bw(bx + d * 5), bw(by - q(8.4)) - (mo > 0 ? 1 : 0), a2); }
        arm(-1); arm(1);
      }
      return {
        update(dt, t, near) { act.run(dt); close = near; },
        draw(g, x, y, t) { if (away(api, y, -60, 14)) return;
          const u = act.at(), m = V6.motion, q = u < 0 ? -1 : m ? u : 0.26, more = q < 0 ? 0 : hold(q, 0.04, 0.14, 0.42, 0.62);
          for (let i = 0; i < 2; i++) shine(api, E.at(18 + i * 34), -12, 46, close, 0.72 - i * 0.12);
          if (more) api.lit(E.at(30), -16, 60, more * 0.5);
          /* what seeps out: thin threads of flecks, and a cloud of them for lunch */
          const all = !lined(g); if (all) g.blit(SI.s, x + SI.x, y + SI.y); y -= UP;
          for (let r = 0; r < (!all ? 0 : more > 0.05 ? 3 : 1); r++) for (const p of SEEP) { const a = mod(t * p.v * (1 + r * 0.6) + p.u + r * 0.37, 1); if (r && more < 0.25 + a * 0.3) continue; const X = x + Math.round(E.at(p.px + r * 3) + Math.sin(a * 7 + p.s) * (1 + a * 3)), Y = y - Math.round(a * (26 + r * 9)); if (a > 0.82 && bay(X, Y) > 0.5) continue; g.p(X, Y, a < 0.5 ? YE.b : YE.c); if (p.big) { g.p(X + 1, Y, YE.c); g.p(X, Y - 1, YE.b); } }
          for (const c of ALL) {
            if (!all && c.px > vis) continue;                                 // the line goes round the ones that can be clicked
            const f = c.px / reach, w = 0.16 + f * 0.16, ph = t * c.v * 0.98 + c.s, duck = q < 0 ? 0 : hold(q, 0, 0.05, w - 0.05, w), up = q < 0 ? 0 : hold(q, w - 0.04, w + 0.03, 0.44 + f * 0.05, 0.53 + f * 0.05), eat = q > 0.55 && q < 0.95 && m ? clamp((q - 0.55) / 0.2, 0.001, 1.999) : 0;
            const both = q >= 0 && up > 0 ? lerp(ph, t * 9, up) : ph;
            if (fresh(c.pad, t + ':' + act.t + ':' + act.held)) { crab(c.pad.s, c.k, both, up, eat, duck, t + c.s, c.back); ink(c.pad); }
            put(g, c.pad, x + Math.round(E.at(c.px)), y + (c.back ? -5 : 1));
          }
        },
        box: () => box,
        act() { if (act.go()) api.play('animal.yeti'); },
        _st: () => ({ act: act.t })
      };
    }
  });
})();
