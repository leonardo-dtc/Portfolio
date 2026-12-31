'use strict';
/* v6 · dive-animals.js: the animals from the ice to 200 m (round eight). What an
   animal is: dive-scene.js, "An animal"; V6.dive.animal is dive-water.js's.

     shoal    the small silver fish of the sunlit water (no card)
     moons    a few small clear jellies lower down (no card)
     seal     18 m, left: Weddell seal at its hole in the ice; it sings
     puffer   36 m, on the kelp's ledge: porcupinefish; it fills up and lets go
     turtle   48 m, left: leatherback; it eats a jelly
     narwhal  123 m, passing: it clicks, and the rings come back
     mane     75 m, right: lion's mane jelly; it spreads its threads and catches two fish
     angel    88 m, left: sea angel, with sea butterflies; its head opens
     blue     180 m, passing: blue whale; a mouthful, and a wink

   'shoal' and 'moons' have no words, so they must never be hovered or "near": their
   box() is far away. Their len is large, so that they are made before the others and
   drawn behind them.
   How they are drawn: a chain of points from nose to tail is bent by a wave and
   filled with a skin (lay, skin); fins are blades; one ink line goes round it all.
   That happens on a pad of the animal's own, FPS times a second at most, and the pad
   is laid on the frame. draw() runs once more for the cream line when an animal is
   hovered, on an empty surface: SECOND() knows, and leaves out what is not its body. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.dive || !V6.dive.animal) return;
  const N = V6.dive, WA = N.water, { col, clamp, lerp, hash, approach } = V6, P = V6.PAL, TAU = Math.PI * 2;
  const pal = a => a.map(c => col(c)), SL = pal(P.slate), PL = pal(P.plum), FL = pal(P.flame), LY = pal(P.ladder.day), LN = pal(P.ladder.night), WD = pal(P.wood);
  const RK = pal(P.topic.rink), RO = pal(P.topic.shared), VI = pal(P.topic.music), TE = pal(P.topic.research), INK = col(P.ink), DEEP = col(P.deep), WHITE = col(P.white);
  const { sin, cos, abs, sqrt, round, floor, min, max, PI, hypot, atan2, exp } = Math;
  const B16 = Float32Array.from(V6.BAYER, v => v / 16), bay = (x, y) => B16[(x & 3) | ((y & 3) << 2)];
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const bump = (a, b, c, d, x) => smooth(a, b, x) * (1 - smooth(c, d, x));      // up between a and b, down between c and d
  const mod = (a, n) => ((a % n) + n) % n;

  /* ------------------------------------------------------------------ tools
     Every animal is drawn facing right on a pad of its own, a new pose at most
     FPS times a second, and laid on the frame whole, turned when it swims left. */
  const FPS = 14;
  /** a pad: a Surface that knows which part of it has been drawn on (x0..y1), so that nothing else is wiped, lined or copied */
  function pad(w, h, ax, ay) { const s = new V6.Surface(w, h); s.ax = ax; s.ay = ay; s.z = new Float32Array(w * h).fill(1e9); s.x0 = w; s.y0 = h; s.x1 = s.y1 = -1; return s; }
  function mark(s, a, b, c, d) { if (a < s.x0) s.x0 = a < 0 ? 0 : a; if (b < s.y0) s.y0 = b < 0 ? 0 : b; if (c > s.x1) s.x1 = c >= s.W ? s.W - 1 : c; if (d > s.y1) s.y1 = d >= s.H ? s.H - 1 : d; }
  const flat = s => { for (let y = s.y0; y <= s.y1; y++) s.z.fill(1e9, y * s.W + s.x0, y * s.W + s.x1 + 1); };
  function wipe(s) { flat(s); for (let y = s.y0; y <= s.y1; y++) s.buf.fill(0, y * s.W + s.x0, y * s.W + s.x1 + 1); s.x0 = s.W; s.y0 = s.H; s.x1 = s.y1 = -1; return s; }
  const LIST = new Int32Array(40000);
  /** an ink line round what is on the pad (down to the row y1) */
  function line(s, c, end) {
    const b = s.buf, W = s.W, H = s.H, x0 = max(0, s.x0 - 1), x1 = min(W - 1, s.x1 + 1), y0 = max(0, s.y0 - 1), y1 = min(H - 1, end || H, s.y1 + 1); let n = 0; c = c === undefined ? INK : c;
    for (let y = y0; y <= y1; y++) for (let x = x0, i = y * W + x0; x <= x1; x++, i++) if (b[i] === 0 && ((x > 0 && b[i - 1]) || (x < W - 1 && b[i + 1]) || (y > 0 && b[i - W]) || (y < H - 1 && b[i + W]))) LIST[n++] = i;
    while (n--) b[LIST[n]] = c;
    mark(s, x0, y0, x1, y1);
  }
  /** one pad on another; soft: the colour its ink line takes where it crosses what is there already */
  function paste(s, o, x, y, soft) {
    const a = o.buf, b = s.buf, X = round(x) | 0, Y = round(y) | 0, x0 = max(o.x0, -X) | 0, x1 = min(o.x1, s.W - 1 - X) | 0, y0 = max(o.y0, -Y) | 0, y1 = min(o.y1, s.H - 1 - Y) | 0, n = (x1 - x0) | 0; if (n < 0 || y1 < y0) return;
    for (let j = y0; j <= y1; j++) { const p = j * o.W + x0, q = (j + Y) * s.W + X + x0; for (let i = 0; i <= n; i++) { const c = a[p + i]; if (c !== 0) b[q + i] = soft && c === INK && b[q + i] !== 0 && b[q + i] !== INK ? soft : c; } }
    mark(s, X + x0, Y + y0, X + x1, Y + y1);
  }
  /** a pad on the frame, its anchor at (x, y); D: -1 turns it round */
  function show(g, s, x, y, D) {
    const a = s.buf, b = g.buf, W = g.W | 0, w = s.W | 0, X = (D < 0 ? x + s.ax : x - s.ax) | 0, Y = (y - s.ay) | 0, y0 = max(s.y0, -Y) | 0, y1 = min(s.y1, g.H - 1 - Y) | 0;
    const x0 = (D < 0 ? max(s.x0, X - W + 1) : max(s.x0, -X)) | 0, x1 = (D < 0 ? min(s.x1, X) : min(s.x1, W - 1 - X)) | 0, d = D < 0 ? -1 : 1, n = (x1 - x0) | 0;
    for (let j = y0; j <= y1; j++) { const p = j * w + x0, q = (j + Y) * W + X + d * x0; for (let i = 0; i <= n; i++) { const c = a[p + i]; if (c !== 0) b[q + d * i] = c; } }
  }
  const put = (s, x, y, c) => { x = round(x); y = round(y); if (x >= 0 && y >= 0 && x < s.W && y < s.H) { s.buf[y * s.W + x] = c; if (s.z) mark(s, x, y, x, y); } };
  const over = (s, x, y, c) => { x = round(x); y = round(y); if (x >= 0 && y >= 0 && x < s.W && y < s.H && s.buf[y * s.W + x]) s.buf[y * s.W + x] = c; };   // only where there is something
  /** what a skin looks like, once, on a grid of u and v (paint calls it back with SKIN(T, u, v)) */
  const NU = 128, NV = 40;
  function baked(fn) { const T = new Uint32Array(NU * NV); for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) T[j * NU + i] = fn((i + 0.5) / NU, (j + 0.5) / NV * 2 - 1); return T; }
  const SKIN = (T, u, v) => T[min(NV - 1, ((v + 1) * NV / 2) | 0) * NU + min(NU - 1, (u * NU) | 0)];
  /** a small picture of letters laid down as it is */
  function stamp(s, x, y, rows, pal) { x = round(x); y = round(y); for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const c = pal[rows[j][i]]; if (c) put(s, x + i, y + j, c); } }
  /** a line of x, y pairs, one px */
  function thread(s, x0, y0, x1, y1, c) { const n = max(1, round(max(abs(x1 - x0), abs(y1 - y0)))); for (let i = 0; i <= n; i++) put(s, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); }

  /* a chain: n points from the nose to the tail, and how far the skin is from it on
     the back's side (A) and the belly's side (B) */
  const chain = n => ({ n, x: new Float32Array(n), y: new Float32Array(n), A: new Float32Array(n), B: new Float32Array(n) });
  /** a curve through pairs [u, v], smooth */
  const curve = K => u => { let i = 1; while (i < K.length - 1 && u > K[i][0]) i++; const a = K[i - 1], b = K[i], k = clamp((u - a[0]) / (b[0] - a[0]), 0, 1); return a[1] + (b[1] - a[1]) * (k * 0.45 + 0.55 * k * k * (3 - 2 * k)); };
  /** lay a chain of the length len, its point u0 at (x, y), heading a(u) (0 right, down is positive) */
  function lay(c, len, u0, x, y, a) {
    const n = c.n, d = len / (n - 1), i0 = round(u0 * (n - 1)); c.len = len; c.x[i0] = x; c.y[i0] = y;
    for (let i = i0 - 1; i >= 0; i--) { const q = a((i + 0.5) / (n - 1)); c.x[i] = c.x[i + 1] + cos(q) * d; c.y[i] = c.y[i + 1] + sin(q) * d; }
    for (let i = i0 + 1; i < n; i++) { const q = a((i - 0.5) / (n - 1)); c.x[i] = c.x[i - 1] - cos(q) * d; c.y[i] = c.y[i - 1] - sin(q) * d; }
  }
  /** where u (0 the nose .. 1 the tail), v (-1 the back .. 1 the belly) is now */
  const Q = { x: 0, y: 0, a: 0 };
  function at(c, u, v) {
    const f = clamp(u, 0, 1) * (c.n - 1), i = min(c.n - 2, floor(f)), k = f - i, dx = c.x[i + 1] - c.x[i], dy = c.y[i + 1] - c.y[i], L = hypot(dx, dy) || 1, r = v < 0 ? lerp(c.A[i], c.A[i + 1], k) : lerp(c.B[i], c.B[i + 1], k);
    Q.x = c.x[i] + dx * k + dy / L * v * r; Q.y = c.y[i] + dy * k - dx / L * v * r; Q.a = atan2(-dy, -dx);
    return Q;
  }
  /** fill a chain: paint(u, v, up, r, x, y) -> colour or 0; up: how much that bit of skin looks up to the light, -1..1 */
  function skin(s, c, paint) {
    const W = s.W, H = s.H, b = s.buf, z = s.z, n = c.n;
    for (let i = 0; i < n - 1; i++) {
      const x0 = c.x[i], y0 = c.y[i], dx0 = c.x[i + 1] - x0, dy0 = c.y[i + 1] - y0, L = hypot(dx0, dy0) || 0.001, dx = dx0 / L, dy = dy0 / L, nx = dy, ny = -dx, R = max(c.A[i], c.A[i + 1], c.B[i], c.B[i + 1]) + 1;
      const X0 = max(0, floor(min(x0, c.x[i + 1]) - R)), X1 = min(W - 1, Math.ceil(max(x0, c.x[i + 1]) + R)), Y0 = max(0, floor(min(y0, c.y[i + 1]) - R)), Y1 = min(H - 1, Math.ceil(max(y0, c.y[i + 1]) + R));
      if (X1 < X0 || Y1 < Y0) continue; mark(s, X0, Y0, X1, Y1);
      for (let Y = Y0; Y <= Y1; Y++) for (let X = X0; X <= X1; X++) {
        const px = X - x0, py = Y - y0, t = px * dx + py * dy; if (t < -0.75 || t > L + 0.75) continue;
        const d = px * nx + py * ny, k = clamp(t / L, 0, 1), r = d < 0 ? c.A[i] + (c.A[i + 1] - c.A[i]) * k : c.B[i] + (c.B[i + 1] - c.B[i]) * k, e = abs(d); if (e > r) continue;
        const q = Y * W + X; if (e >= z[q]) continue;
        const v = d / (r || 1), k2 = paint((i + k) / (n - 1), v, -v * ny * 0.85 + sqrt(1 - v * v) * 0.45, r, X, Y); if (!k2) continue;
        z[q] = e; b[q] = k2;
      }
    }
  }
  /** a fin: a blade from (x, y), its middle line turning from the angle a0 to a1, w(k) half its width; c: [shade, body, edge] */
  const BL = chain(9);
  function blade(s, x, y, len, a0, a1, w, c) {
    const n = BL.n; BL.x[0] = x; BL.y[0] = y;
    for (let i = 1; i < n; i++) { const a = lerp(a0, a1, (i - 0.5) / (n - 1)); BL.x[i] = BL.x[i - 1] + cos(a) * len / (n - 1); BL.y[i] = BL.y[i - 1] + sin(a) * len / (n - 1); }
    for (let i = 0; i < n; i++) BL.A[i] = BL.B[i] = w(i / (n - 1));
    flat(s);
    skin(s, BL, (u, v, up) => (up > 0.62 ? c[2] : up < 0.05 ? c[0] : c[1]));
    flat(s);
  }
  /** a deed: its clock runs from 0 to d seconds; with motion off it is held until the next click */
  const deed = d => ({ t: -1, d, held: false, go() { if (V6.motion) this.t = 0; else this.held = !this.held; }, step(dt) { if (V6.motion) this.held = false; if (this.t >= 0) { this.t += dt; if (this.t >= this.d) this.t = -1; } return this.t; }, get on() { return this.t >= 0 || this.held; } });
  /** where its home is, from the middle of the frame (api.sub is not known yet while it is made) */
  const homeX = (api, lane, x) => (lane === 'left' ? -lerp(27, -api.lane.x0, x) : lerp(27, api.lane.x1, x));
  const SECOND = (g, x, y) => g.get(clamp(x, 0, g.W - 1), clamp(y, 0, g.H - 1)) === 0;      // the drawing that only looks for the cream line's edge
  /** is any of it in the frame? It reaches up px over its home and down px under it. Who is out of sight is not posed or drawn, and gives no light */
  const shown = (g, y, up, down) => y > -down && y < g.H + up;
  /** arcs of sound: from (x, y), r px out, towards a, w half as wide */
  function arc(g, x, y, r, a, w, c) { const n = max(3, Math.ceil(r * w * 2)); let lx = 1e9, ly = 0; for (let i = 0; i <= n; i++) { const q = a - w + 2 * w * i / n, X = round(x + cos(q) * r), Y = round(y + sin(q) * r); if (X !== lx || Y !== ly) g.p(X, Y, c); lx = X; ly = Y; } }
  /* small bubbles an animal breathes out, in px from its home */
  function breath(m) {
    const L = [];
    return {
      L, add(x, y, r, vx) { if (V6.motion && L.length < m) L.push({ x, y, r: r || 0, vx: vx || 0, t: 0, p: hash(L.length, round(x * 9), 5) * 7 }); },
      step(dt, roof) { for (let i = L.length - 1; i >= 0; i--) { const b = L[i]; b.t += dt; b.y -= (22 + b.r * 7) * dt; b.x += (b.vx + sin(b.t * 6 + b.p) * 5) * dt; b.vx *= 1 - 2.5 * dt; if (b.t > 3.2 || b.y < roof) L.splice(i, 1); } },
      draw(g, x, y) { for (const b of L) { const X = round(x + b.x), Y = round(y + b.y); if (b.r < 1) g.p(X, Y, LY[4]); else { g.p(X, Y - 1, LY[5]); g.p(X - 1, Y, LY[5]); g.p(X + 1, Y, LY[2]); g.p(X, Y + 1, LY[2]); if (b.r > 1) { g.p(X - 1, Y - 1, LY[5]); g.p(X + 1, Y + 1, LY[2]); } } } }
    };
  }

  /* a small silver fish, as they come by the hundred: three places of the tail, and one that has been stung */
  const FC = { a: LY[1], b: SL[8], c: SL[6], d: LY[5], e: LY[2], i: DEEP };
  const FRY = [['....aaa......', '..aeeeeaa..aa', '.eibbbbbbeec.', '..ddddddb..cc', '....dd.......'], ['....aaa......', '..aeeeeaa..a.', '.eibbbbbbeeca', '..ddddddb..c.', '....dd.......'], ['....aaa....a.', '..aeeeeaa.aa.', '.eibbbbbbeec.', '..ddddddb....', '....dd.......']].map(r => V6.outlined(V6.sprite(r, FC), INK)), STUNG = V6.outlined(V6.sprite(['.....dd......', '..ddddddb..cc', '.ebibibbbeec.', '..aibieaa..aa', '...ibiaa.....'], FC), INK);
  function fry(g, x, y, f, t, p, stung) { const F = stung ? STUNG : FRY[[0, 1, 2, 1][mod(floor(t * 11 + p * 1.7), 4)]]; g.blit(F, round(x) - 7, round(y) - 3, { flip: f > 0 }); }

  /* ================================================= the small life, no cards
     'shoal': two dozen small silver fish that go about the sunlit water together, part
     round the submarine and close again. 'moons': a few small clear jellies lower down.
     Their box() is far away, so that there is nothing to hover and the lamp does not
     turn to them; len keeps them made first, so that they are drawn behind the others. */
  const NOWHERE = { x: 0, y: 1e6, w: 1, h: 1 };
  N.animal('shoal', {
    from: 0, to: 120, at: 40, len: 400, lane: 'left', x: 0,
    make(api) {
      const n = api.W < 230 ? 15 : 24, F = [], HX = homeX(api, 'left', 0); let k = 20, vx = 1;
      const way = c => ({ x: sin(c * 0.115) * api.W * 0.5 - HX, y: 26 + sin(c * 0.193 + 1) * 34 });
      for (let i = 0; i < n; i++) { const a = i * 2.4, r = sqrt((i + 0.5) / n); F.push({ ox: cos(a) * r * 34, oy: sin(a) * r * 17, x: 0, y: 0, p: hash(i, 1, 91) * 9, f: 1, d: 0 }); }
      const set = (e, c) => { const q = c - 0.9 * (e.ox * vx < 0 ? 0.5 : 0), w = way(q); return { x: w.x + e.ox + sin(c * 0.7 + e.p) * 3, y: w.y + e.oy + sin(c * 0.9 + e.p * 2) * 2.5 }; };
      for (const e of F) { const w = set(e, k); e.x = w.x; e.y = w.y; }
      return {
        update(dt) {
          if (!V6.motion) { for (const e of F) { const w = set(e, 24); e.x = w.x; e.y = w.y; e.f = -1; part(e, 1); } return; }
          k += dt; const a = way(k), b = way(k + 0.1); vx = b.x - a.x;
          for (const e of F) { const w = set(e, k), x0 = e.x; e.x = approach(e.x, w.x, 2.2, dt); e.y = approach(e.y, w.y, 2.2, dt); part(e, 1 - exp(-9 * dt)); const go = (e.x - x0) / dt; if (abs(go) > 5) { if (go > 0 !== e.f > 0) { e.d += dt; if (e.d > 0.12 + e.p * 0.03) { e.f = go > 0 ? 1 : -1; e.d = 0; } } else e.d = 0; } }
        },
        draw(g, x, y) { for (const e of F) fry(g, x + e.x, y + e.y, e.f, k, e.p); },
        box: () => NOWHERE
      };
      /** out of the way of the submarine, over it or under it */
      function part(e, q) { const dx = (e.x - api.sub.x) / 36, dy = (e.y - api.sub.y) / 27, d = hypot(dx, dy); if (d < 1) { const s = (1 / max(0.2, d) - 1) * q; e.x += dx * 36 * s * 0.4; e.y += (dy || 0.1) * 27 * s; } }
    }
  });
  N.animal('moons', {
    from: 100, to: 200, at: 146, len: 330, lane: 'left', x: 0,
    make(api) {
      const L = [], HX = homeX(api, 'left', 0), w = api.W; let k = 3;
      for (const [x, y, r] of [[-0.17, -20, 6], [-0.25, 6, 7], [0.36, 30, 6], [0.3, 62, 8], [-0.12, 84, 5]]) L.push({ x: x * w, y, r, p: hash(round(y), 2, 95) * 5 });
      return {
        update(dt) { k += dt; if (!V6.motion) k = 3; },
        draw(g, x, y) { for (const e of L) { const c = k * 0.42 + e.p, u = mod(c, 1), p = u < 0.2 ? smooth(0, 0.2, u) : 1 - smooth(0.2, 0.9, u), up = u < 0.35 ? smooth(0, 0.35, u) : 1 - smooth(0.35, 1, u); moon(g, x - HX + e.x + sin(k * 0.13 + e.p) * 8, y + e.y - up * 4 + sin(k * 0.21 + e.p) * 4, e.r, p, k * 0.6 + e.p, 9); } },
        box: () => NOWHERE
      };
    }
  });
  /* =========================================================== 18 m: the seal
     A Weddell seal hangs by its breathing hole, sculls, and now and then goes up
     and gnaws at the rim. It is a chain, so it can bend any way: the neck looks
     where he is, the hind flippers beat twice, then it glides. The click: it sings. */
  const SEALA = curve([[0, 1.6], [0.025, 2.6], [0.06, 3], [0.1, 5.2], [0.14, 6.3], [0.19, 6.6], [0.26, 7.4], [0.38, 9.6], [0.5, 10.6], [0.62, 9.6], [0.74, 6.9], [0.86, 4.2], [0.95, 2.6], [1, 2]]);
  const SEALB = curve([[0, 1.8], [0.02, 3.4], [0.07, 4.2], [0.13, 4.8], [0.19, 5.6], [0.27, 8], [0.38, 11], [0.5, 12], [0.62, 10.6], [0.74, 7.4], [0.86, 4.2], [0.95, 2.6], [1, 2]]);
  const DAPPLE = []; for (let i = 0; i < 84; i++) { const q = hash(i, 1, 37), v = hash(i, 2, 37); DAPPLE.push([0.22 + 0.7 * q, -0.86 + 1.3 * Math.pow(v, 0.8), 1 + 1.2 * hash(i, 3, 37), 0.6 + 0.45 * hash(i, 5, 37), hash(i, 4, 37)]); }
  let SEALHIDE = null;
  /** its coat: dark along the back (0), dappled on the sides, pale below (1) */
  const coat = () => SEALHIDE = SEALHIDE || baked((q, v) => {
    const U = q * 55, r = v < 0 ? SEALA(q) : SEALB(q), low = 0.5 - 0.42 * smooth(0.2, 0.02, q) + 0.1 * sin(q * 23) * (q > 0.2 ? 1 : 0), w = v - low;
    if (w > 0) return w > 0.3 ? 1 : w > 0.12 ? SL[9] : SL[8];
    if (q > 0.2) for (const e of DAPPLE) { const a = (U - e[0] * 55) / e[2], b = (v - e[1]) * r / e[3]; if (a * a + b * b < 1) return e[1] < -0.4 ? (e[4] > 0.45 ? SL[6] : SL[2]) : e[4] > 0.25 ? (w > -0.4 ? SL[7] : SL[6]) : SL[2]; }
    else if (q < 0.115 && v > -0.62) return v > -0.25 ? SL[8] : SL[7];
    return 0;
  });
  N.animal('seal', {
    from: 8, to: 30, at: 18, len: 78, lane: 'left', x: 0.5, side: 'bottom',
    make(api) {
      const s = pad(112, 96, 56, 48), fin = pad(40, 40, 20, 20), c = chain(23), LEN = 55, sing = deed(3.4), air = breath(16), chips = [], HX = homeX(api, 'left', 0.5), X0 = -clamp(api.W / 2 - 38, 50, 84) - HX;
      let k = 3, key = -1, beat = 0, gnaw = 0, wait = 5, look = 0, blink = 0, hx = 0, hy = 0, mx = 0, my = 0, ma = 0, sliver = null, ice = null;
      const HIDE = coat();
      function pose() {
        const g = gnaw, u = sing.t, sg = sing.held ? 1 : u < 0 ? 0 : bump(0.12, 0.5, 2.5, 2.8, u), breathe = u < 0 ? 0 : bump(0, 0.2, 0.3, 0.6, u), hit = u < 0 ? 0 : bump(2.62, 2.7, 2.95, 3.3, u);
        const ph = beat * TAU, pull = 0.22 + 0.78 * bump(0, 0.1, 0.62, 0.8, mod(k / 5.2, 1)), side = sin(ph) * pull, tilt = -0.1 - 0.62 * g + 0.03 * sin(k * 0.9);
        const neck = -0.1 - 0.45 * g + look * (1 - g) * (1 - sg) - sg * 0.55 + breathe * 0.3 + (g > 0.8 ? sin(k * 15) * 0.1 : 0) + hit * sin(u * 40) * 0.14;
        for (let i = 0; i < c.n; i++) { const q = i / (c.n - 1), f = 1 + (breathe * 0.13 + sg * 0.05 * (1 + sin(k * 22))) * bump(0.1, 0.3, 0.45, 0.7, q); c.A[i] = SEALA(q) * f; c.B[i] = SEALB(q) * f; }
        lay(c, LEN, 0.45, 58 + g * 3, 49 - g * 8 + sin(k * 0.9) * 1.2, q => tilt + neck * smooth(0.36, 0.1, q) + 0.07 * pull * q * q * sin(ph - q * 2.2) + g * 0.55 * smooth(0.5, 1, q) + 0.12 * smooth(0.6, 1, q));
        wipe(s);
        /* hind flippers: they sweep from side to side, so from here they grow short as they come to us or go from us (side: 1, -1),
           and long in between; the one that pushes is open, the other shut. Its rear end goes along, a little */
        for (let i = 0; i < c.n; i++) { const q = i / (c.n - 1); if (q > 0.6) c.x[i] += 2.6 * side * side * (q - 0.6) * (q - 0.6) / 0.16; }
        const T = at(c, 0.97, 0), tx = T.x, ty = T.y, ta = T.a + PI + 0.04 * sin(ph - 2.2) * pull, push = 0.5 + 0.5 * cos(ph - 0.5), L = 13.5 - 6 * abs(side);
        const fan = open => q => 1.4 + (1 + 2.4 * open) * smooth(0.05, 0.85, q) - (q > 0.93 ? 1.3 : 0), on = 0.12 + pull * push, off = 0.12 + pull * (1 - push);
        blade(s, tx, ty, L - 1 + min(0, side) * -1.5, ta - 0.24 - off * 0.14, ta - 0.4 - off * 0.3, fan(off), [SL[2], SL[3], SL[4]]); line(s, DEEP);
        blade(s, tx, ty, L + max(0, side) * 1.5, ta + 0.14 + on * 0.1, ta + 0.3 + on * 0.24, fan(on), [SL[2], SL[3], SL[5]]);
        for (const e of L < 11 ? [] : on > 0.45 ? [-0.55, 0, 0.55] : [0]) { const a = ta + 0.22 + on * 0.18 + e * (0.12 + on * 0.3); for (let i = 4; i < L - 1.5; i++) over(s, tx + cos(a) * i, ty + sin(a) * i, SL[2]); }
        /* the body: dark along the back, dappled on the sides, pale below */
        flat(s);
        skin(s, c, (q, v, up) => { const z = SKIN(HIDE, q, v); return z > 1 ? z : z ? (up < -0.35 ? SL[7] : SL[9]) : up > 0.9 ? SL[6] : up > 0.25 ? SL[4] : SL[3]; });
        line(s);
        /* the near front flipper, small, laid back; it steers */
        const F = at(c, 0.33, 0.5), fx = F.x, fy = F.y, fa = F.a + PI, st = sin(k * 1.3) * 0.14 - look * 0.4 + sg * 0.3 * sin(k * 7);
        wipe(fin); blade(fin, 20, 20, 12, fa - 0.7 + st, fa - 0.12 + st * 1.5, q => 2.9 - 1.9 * q * q, [SL[1], SL[2], SL[4]]); line(fin); paste(s, fin, round(fx) - 20, round(fy) - 20);
        /* the face: a pale muzzle, the mouth that always looks like a smile, one big eye */
        const M = at(c, 0, 0); mx = M.x - s.ax; my = M.y - s.ay; ma = M.a;
        const E = at(c, 0.135, -0.18), ex = round(E.x), ey = round(E.y), shut = sg > 0.35 || blink > 0 || hit > 0.4;
        if (shut) stamp(s, ex - 2, ey - 1, hit > 0.4 ? ['.i..i', '..ii.', '.i..i'] : ['i...i', '.iii.'], { i: DEEP });
        else { stamp(s, ex - 2, ey - 2, ['.iii.', 'iiiii', 'iiiii', 'iiiii', '.iii.'], { i: DEEP }); put(s, ex + (look > 0.25 ? 0 : 1), ey - 1, WHITE); put(s, ex, ey - 1, WHITE); put(s, ex - 1, ey + 1, SL[5]); }
        if (!shut) { put(s, ex - 1, ey - 4, SL[7]); put(s, ex, ey - 4, SL[7]); }
        const n1 = at(c, 0.012, -0.5); put(s, n1.x, n1.y, DEEP); put(s, n1.x - 1, n1.y, DEEP);
        if (sg > 0.3) { const o1 = at(c, 0.055, 0.55); stamp(s, o1.x - 2, o1.y - 2, sin(k * 22) > 0 ? ['.ii.', 'irri', 'irri', '.ii.'] : ['....', '.ii.', 'irri', '.ii.'], { i: DEEP, r: RO[1] }); }
        else { const p1 = at(c, 0.02, 0.3), x1 = p1.x, y1 = p1.y, p2 = at(c, 0.075, 0.45), x2 = p2.x, y2 = p2.y, p3 = at(c, 0.115, 0.2); thread(s, x1, y1, x2, y2, DEEP); thread(s, x2, y2, p3.x, p3.y, DEEP); }
        const w1 = at(c, 0.05, 0.08); over(s, w1.x, w1.y, SL[4]); over(s, w1.x - 2, w1.y + 1, SL[4]);
        hx = at(c, 0.09, 0).x - s.ax; hy = Q.y - s.ay;
      }
      /* its hole: a crooked shaft all the way up through the ice (TOP: over any frame), wider at the foot, the rim gnawed
         round. Light stands in it; past the water's surface, the same row as in the big hole, there is only sky */
      function bore() {
        const w = 40, TOP = -150, SURF = -52, h = 22 - TOP, S = new V6.Surface(w, h), C = [LN[6], RK[0], RK[1], LY[1], RK[2], LY[3], RK[3], LY[4], LY[5]], x0 = round(HX + X0 + 21 * api.dir), ry = round(N.y(18));
        for (let y = 0; y < h; y++) {
          const r = y + TOP, wet = r >= SURF, cx = 20 + sin(r * 0.09) * 1.8 + (WA.vn(r / 5, 61) - 0.5) * 2.4;
          for (let x = 0; x < w; x++) {
            const u = WA.under(x0 + x - 20), e = u - r, half = 3.2 + 6.5 * exp(-max(0, e) / 7) + (WA.vn(r / 3, 62 + (x < cx ? 1 : 0)) - 0.5) * 1.6, d = abs(x - cx);
            if (e < -1) { const k = 0.62 * (1 - (-e) / 24) - d / (12 - e * 0.35) * 0.55; if (k > bay(x0 + x, r)) S.buf[y * w + x] = d < 4 && k > 0.42 ? C[6] : C[4]; continue; }
            if (d < half) S.buf[y * w + x] = C[r === SURF ? 8 : clamp(floor((wet ? 8.6 - (r < -34 ? (-34 - r) * 0.16 : 0) : 4.7 + (r - SURF) * 0.03) - d / half * (wet ? 3.2 : 1.6) + bay(x, y) * 1.1 - 0.5), 1, 8)];
            else if (d < half + 1.5 && e > -1) S.buf[y * w + x] = C[(x < cx ? 8 : 7) - (wet ? 0 : 1)];
            else if (d < half + 3 && bay(x, y) < 0.5 && e > 1) S.buf[y * w + x] = C[5];
          }
        }
        ice = { S, x: X0 + 21 * api.dir - 20, y: TOP - ry };
      }
      let seen = true; pose(); bore();
      return {
        update(dt, t, near) {
          if (!V6.motion) { const q = sing.held ? 2 : 1; k = 1.4; gnaw = 0; look = 0.12; blink = 0; sliver = null; chips.length = 0; air.L.length = 0; if (key !== q) { key = q; pose(); } return; }
          const was = sing.t; k += dt; beat += dt * (0.3 + 0.8 * bump(0, 0.1, 0.62, 0.8, mod(k / 5.2, 1))); sing.step(dt);
          wait -= dt; if (wait < -4.6) wait = 10 + 5 * hash(floor(k), 3, 3);
          gnaw = approach(gnaw, wait < 0 && wait > -4 && sing.t < 0 ? 1 : 0, 2.4, dt);
          look = approach(look, near > 0.2 ? clamp((api.sub.y - hy) / 70, -0.35, 0.4) : 0.05, 3, dt);
          blink -= dt; if (blink < -2.6 - 2 * hash(floor(k * 2), 5, 1)) blink = 0.13;
          const z = floor(k * 30);
          if (gnaw > 0.88 && hash(z, 7, 2) > 0.7 && chips.length < 14) chips.push({ x: hx + 5, y: hy - 7, vx: (hash(z, 8, 2) - 0.4) * 26, vy: -6, t: 0, r: hash(z, 9, 2) > 0.6 });
          for (let i = chips.length - 1; i >= 0; i--) { const e = chips[i]; e.t += dt; e.vy = approach(e.vy, e.r ? 14 : 9, 2, dt); e.vx *= 1 - 1.5 * dt; e.x += e.vx * dt; e.y += e.vy * dt; if (e.t > 2.4) chips.splice(i, 1); }
          if (sing.t > 0.5 && sing.t < 2.4 && hash(z, 1, 9) > 0.84) air.add(X0 + mx * api.dir, my - 2, hash(z, 2, 9) * 2, 14 * api.dir);
          if (was < 2.05 && sing.t >= 2.05) sliver = { t: 0 };
          if (sliver) { sliver.t += dt; if (sliver.t > 1.5) sliver = null; }
          air.step(dt, -24);
          const q = floor(k * FPS); if (q !== key && seen) { key = q; pose(); }
        },
        draw(g, x, y) {
          if (!(seen = shown(g, y, 100, 60))) return;
          const only = SECOND(g, x, y), D = api.dir;
          if (!only) g.blit(ice.S, x + ice.x, y + ice.y);
          x += X0;
          show(g, s, x, y, D);
          if (only) return;
          for (const e of chips) { const X = round(x + e.x * D), Y = round(y + e.y); g.p(X, Y, LY[5]); if (e.r) { g.p(X + 1, Y, LY[4]); g.p(X, Y + 1, LY[3]); } }
          air.draw(g, x - X0, y);
          /* the song: a long whistle that falls, in rings that come slower and slower */
          const u = sing.held ? 1.5 : sing.t;
          if (u > 0.4) for (let i = 0; i < 9; i++) { const b = 0.45 + i * 0.2 + i * i * 0.012, a = u - b; if (a < 0 || a > 1.1 || b > 2.35) continue; const r = 6 + a * 44, an = D > 0 ? ma : PI - ma, w = 0.6 - a * 0.14, k0 = a < 0.45 ? LY[5] : a < 0.8 ? LY[4] : LY[3]; arc(g, x + mx * D, y + my + 1, r, an, w, k0); if (a < 0.7) arc(g, x + mx * D, y + my + 1, r - 1, an, w * 0.7, k0); }
          /* a sliver of ice that could not take it */
          if (sliver) { const q = sliver.t, X = x + (mx - 4) * D, y0 = y + my - 32, y1 = y + my - 6, hit = 0.55; let Y = min(y1, y0 + 100 * q * q + q * 6), dx = 0; if (q > hit) { const w = q - hit; dx = -w * 22 * D; Y = y1 - sin(min(1, w / 0.45) * PI) * 6 + max(0, w - 0.2) * 34; } stamp(g, X + dx - 2, Y - 2, q > hit && floor(q * 12) & 1 ? ['..aab', 'aaabb', 'bbb..'] : ['aa..', 'aab.', '.aab', '..ab', '..b.'], { a: LY[5], b: LY[3] }); }
        },
        box: () => ({ x: X0 - 2 * api.dir, y: 1, w: 68, h: 28 }),
        act() { sing.go(); wait = max(wait, 5); key = -1; api.play('animal.seal'); },
        _st: () => ({ k, gnaw, sing: sing.t, wait })
      };
    }
  });
  /* ===================================================== 36 m: the porcupinefish
     It hovers at the lip of the kelp's ledge, fins whirring, spines flat. The
     click: it starts, gulps itself round in three swallows, drifts about as a
     helpless ball, and lets go of the water like a balloon. */
  const PUFA = curve([[0, 2.4], [0.05, 4.4], [0.14, 6.6], [0.3, 7.8], [0.48, 7.6], [0.7, 5.2], [0.88, 2.8], [1, 2]]);
  const PUFB = curve([[0, 2.6], [0.05, 4.6], [0.14, 7], [0.3, 8.6], [0.48, 8.4], [0.7, 5.4], [0.88, 2.8], [1, 2]]);
  /* spines all over the side we see (the middle of the face left free); and its spots */
  const TAN = [WD[2], WD[3], WD[4], col(P.skin[2])], FINS = [WD[2], WD[3], PL[5]];
  const THORN = []; for (let i = 0; i < 74; i++) { const z = 1 - (i + 0.5) / 74 * 1.02, r = sqrt(max(0, 1 - z * z)), a = i * 2.39996; const x = cos(a) * r, y = sin(a) * r; if (x > 0.55 && y > -0.45 && y < 0.5) continue; THORN.push([x, y, z]); }
  const PSPOT = []; for (let i = 0; i < 26; i++) PSPOT.push([0.1 + 0.86 * hash(i, 1, 51), -0.92 + 1.15 * hash(i, 2, 51), hash(i, 3, 51)]);
  const DOTS = baked((q, v) => { for (const e of PSPOT) { const x = (q - e[0]) * 33, y = (v - e[1]) * 9; if (x * x + y * y < (e[2] > 0.45 ? 1.5 : 0.8)) return 1; } return 0; });
  N.animal('puffer', {
    from: 20, to: 60, at: 36, len: 56, lane: 'floor', on: 'kelp', x: 0.5, side: 'bottom',
    make(api) {
      const s = pad(76, 72, 38, 36), fin = pad(24, 24, 12, 12), c = chain(17), boo = deed(3.8), air = breath(26), w0 = api.lane.x1 - api.lane.x0, X0 = -w0 / 2 - (api.W < 230 ? 13 : 7), Y0 = -14;
      let k = 2, key = -1, pf = 0, ox = 0, oy = 0, roll = 0, ex = 0, ey = 0, blink = 0, mx = 0, my = 0;
      function pose() {
        const u = boo.held ? 1.2 : boo.t, scared = u >= 0 && u < 2.9, sour = u > 2.9, p = pf, len = lerp(31, 35, p), a = roll + 0.04 * sin(k * 1.7);
        for (let i = 0; i < c.n; i++) { const q = i / (c.n - 1), b = 17.6 * sqrt(max(0, 1 - (2 * q - 1) * (2 * q - 1))) + 0.6; c.A[i] = lerp(PUFA(q), b, p); c.B[i] = lerp(PUFB(q), b * 1.03, p); }
        lay(c, len, 0.5, 38, 36, () => a);
        wipe(s);
        /* tail, back fin, belly fin: they do what work there is */
        const T = at(c, 0.985, 0), tx = T.x, ty = T.y, ta = T.a + PI, w = sin(k * 9) * (scared && p > 0.5 ? 0.5 : 0.22);
        blade(s, tx, ty, 9, ta + w * 0.4, ta + w * 1.6, q => 1.6 + 2.8 * smooth(0, 0.8, q) - (q > 0.95 ? 1.2 : 0), FINS);
        for (const d of [-1, 1]) { const F = at(c, lerp(0.8, 0.86, p), d * 0.8); const fx = F.x, fy = F.y, fa = F.a + PI; blade(s, fx, fy, 8, fa - d * 1.15 + w * d, fa - d * 0.55 + w * 2.2 * d, q => 2.8 + q * 0.5 - (q > 0.9 ? 1.6 : 0), FINS); }
        flat(s);
        skin(s, c, (q, v, up, r) => {
          const low = 0.26 - 0.2 * p - 0.12 * smooth(0.2, 0, q) + 0.07 * sin(q * 19);
          if (v > low) return up < -0.45 ? PL[6] : v > low + 0.1 ? WHITE : PL[6];
          if (SKIN(DOTS, q, v)) return PL[1];
          return up > 0.8 ? PL[6] : up > 0.45 ? PL[5] : up > 0 ? TAN[2] : TAN[1];
        });
        /* the spines: flat against it, pointing back; up all round when it is full */
        const L = lerp(2.4, 6.2, smooth(0.35, 1, p)), rise = smooth(0.15, 0.8, p);
        for (const e of THORN) {
          if (e[2] < -0.2) continue; const q = (1 - e[0]) / 2, v = e[1] / max(0.2, sqrt(1 - e[0] * e[0])); if (abs(v) > 1.02) continue;
          const B = at(c, q, v * 0.98), bx = B.x, by = B.y, ca = cos(a), sa = sin(a), dx = lerp(-1, e[0], rise), dy = lerp(0.1, e[1], rise), X = dx * ca - dy * sa, Y = dx * sa + dy * ca, rim = hypot(e[0], e[1]), l = L * (rise > 0.3 ? max(0.4, rim) : 1);
          if (rise < 0.3 && (rim > 0.9 || e[1] > 0.2 || e[0] > 0.3)) continue;
          thread(s, bx, by, bx + X * l, by + Y * l, rise < 0.3 ? PL[6] : PL[7]); if (rim < 0.75 && rise > 0.3) put(s, bx, by, e[1] > 0.12 ? PL[5] : WD[2]);
        }
        line(s);
        /* the near side fin, a fan that never rests */
        const F = at(c, lerp(0.4, 0.47, p), lerp(0.2, 0.12, p)), fx = F.x, fy = F.y, f = sin(k * (scared ? 33 : 20)) * 0.42, fa = a + PI;
        wipe(fin); blade(fin, 12, 12, 8.5, fa - 0.05 + f * 0.6, fa + 0.05 + f * 1.3, q => 1.4 + 3 * smooth(0, 0.7, q) - (q > 0.92 ? 1 : 0), [PL[4], PL[5], PL[6]]);
        for (const e of [-0.4, 0, 0.4]) for (let i = 3; i < 9; i++) over(fin, 12 + cos(fa + f + e) * i, 12 + sin(fa + f + e) * i, WD[3]);
        line(fin); paste(s, fin, round(fx) - 12, round(fy) - 12);
        /* the face */
        const E = at(c, lerp(0.185, 0.235, p), lerp(-0.34, -0.34, p)), X = round(E.x), Y = round(E.y), big = scared && u > 0.02 && u < 2.3;
        if (blink > 0 && !scared) stamp(s, X - 3, Y - 2, ['..iii..', '.ittti.', 'ittttti', 'iiiiiii', '.ittti.', '..iii..'], { i: PL[1], t: PL[5] });
        else {
          stamp(s, X - 3, Y - 3, ['..iii..', '.iwwwi.', 'iwwwwwi', 'iwwwwwi', 'iwwwwwi', '.iwwwi.', '..iii..'], { i: PL[1], w: big ? P7 : TE[3] });
          const lx = ex < -0.3 ? -1 : 0, ly = round(ey * 1.1);
          if (big) { stamp(s, X - 1 + lx, Y - 1 + ly, ['ii', 'ii'], { i: DEEP }); } else { stamp(s, X - 1 + lx, Y - 1 + ly, ['iii', 'iii', 'iii'], { i: DEEP }); put(s, X + lx, Y - 1 + ly, WHITE); }
          if (sour) stamp(s, X - 3, Y - 3, ['..iii..', '.ittti.', 'iiiiiii'], { i: PL[1], t: PL[5] });
        }
        const M = at(c, 0, lerp(0.2, 0.5, p)); mx = M.x - s.ax; my = M.y - s.ay;
        const o = u > 0.15 && u < 0.8 ? mod(u - 0.15, 0.2) < 0.1 : u >= 2.15 && u < 2.9;
        stamp(s, M.x - 2, M.y - 2, o ? ['.ii.', 'illi', 'liil', 'illi', '.ii.'] : ['.ii.', 'illi', 'iiil', 'illi', '.ii.'], { i: PL[1], l: RO[3] });
      }
      const P7 = WHITE;
      let seen = true; pose();
      return {
        update(dt, t, near) {
          if (!V6.motion) { k = 2.2; pf = boo.held ? 1 : 0; roll = boo.held ? -0.1 : 0; ox = 0; oy = boo.held ? -6 : 0; ex = 1; ey = 0.4; blink = 0; const q = boo.held ? 2 : 1; if (q !== key) { key = q; pose(); } return; }
          k += dt; boo.step(dt); air.step(dt, -60);
          const u = boo.t, idle = u < 0, X = 4 * sin(k * 0.53) + 2 * sin(k * 1.31), Y = 2.4 * sin(k * 0.83);
          if (idle) { ox = approach(ox, X, 3, dt); oy = approach(oy, Y, 3, dt); pf = approach(pf, 0, 8, dt); roll = approach(roll, 0.05 * sin(k * 0.7), 4, dt); }
          else {
            const g = max(smooth(0.15, 0.26, u) * 0.34 + smooth(0.35, 0.46, u) * 0.36 + smooth(0.55, 0.68, u) * 0.36 - 0.06 * smooth(0.7, 0.9, u), 0), out = smooth(2.15, 2.9, u);
            pf = clamp(g * (1 - out) + 0.05 * sin((u - 0.68) * 26) * exp(-max(0, u - 0.68) * 5) * (u > 0.68 && u < 2 ? 1 : 0), 0, 1.06);
            const jump = -4 * bump(0, 0.06, 0.3, 0.6, u), fly = -17 * (smooth(2.15, 2.75, u) - smooth(2.95, 3.8, u));
            ox = approach(ox, X * 0.3 + jump + fly, u > 2.1 ? 14 : 20, dt); oy = approach(oy, -9 * smooth(0.7, 2.1, u) * (1 - smooth(2.6, 3.7, u)) + (u > 2.15 && u < 2.95 ? sin(u * 31) * 4 : 0), 14, dt);
            roll = u < 2.15 ? 0.3 * sin((u - 0.6) * 3.1) * smooth(0.6, 1.1, u) : u < 2.95 ? 0.5 * sin(u * 27) : approach(roll, 0, 8, dt);
            if (u > 2.15 && u < 2.8) for (let i = 0; i < 2; i++) { const h = hash(floor(u * 60), i, 4); air.add(X0 + (ox + mx + 3) * api.dir, Y0 + oy + my + (h - 0.5) * 4, h * 3 | 0, (50 + 60 * h) * api.dir); }
          }
          const gx = near > 0 ? api.sub.x - X0 : 60 * api.dir, gy = near > 0 ? api.sub.y - Y0 : 0, d = hypot(gx, gy) || 1; ex = approach(ex, gx * api.dir / d, 5, dt); ey = approach(ey, gy / d, 5, dt);
          blink -= dt; if (blink < -2.2 - 2 * hash(floor(k * 2), 6, 1)) blink = 0.12;
          const q = floor(k * 18); if (q !== key && seen) { key = q; pose(); }
        },
        draw(g, x, y) {
          if (!(seen = shown(g, y, 70, 40))) return;
          const D = api.dir; if (!SECOND(g, x, y)) air.draw(g, x, y);
          x += X0 + round(ox) * D; y += Y0 + round(oy);
          show(g, s, x, y, D);
        },
        box: () => ({ x: X0 + round(ox) * api.dir, y: Y0 + round(oy), w: round(lerp(40, 44, pf)), h: round(lerp(20, 44, pf)) }),
        act() { boo.go(); key = -1; api.play('animal.puffer'); },
        _st: () => ({ k, pf, u: boo.t })
      };
    }
  });
  /* ================================================ 48 m: the leatherback turtle
     Black skin over a back with seven ridges, no shell. It rows with both long front
     flippers at once, then glides. The click: a small jelly drifts up; the turtle sees
     it, snaps, and slurps in what still hangs out. */
  const TA = curve([[0, 4.5], [0.06, 8], [0.2, 11.4], [0.36, 12.6], [0.54, 11], [0.74, 7], [0.9, 3], [1, 0.8]]), TB = curve([[0, 4], [0.08, 5.6], [0.26, 7], [0.46, 6.8], [0.68, 4.8], [0.88, 2.2], [1, 0.6]]);
  const HA = curve([[0, 2.6], [0.12, 4.6], [0.34, 6], [0.52, 6.2], [0.7, 5.2], [1, 5.4]]), HB = curve([[0, 1.8], [0.1, 3.6], [0.34, 4.6], [0.55, 4.9], [0.75, 4.8], [1, 5.2]]);
  const TDOT = []; for (let i = 0; i < 15; i++) TDOT.push([0.04 + 0.9 * hash(i, 1, 61), -0.9 + 1.2 * hash(i, 2, 61), hash(i, 3, 61)]);
  /** a small see-through jelly: r its half width, p how far it is shut 0..1, legs: how long its threads are */
  function moon(g, x, y, r, p, t, legs) {
    x = round(x); y = round(y); const w = r - round(p * r * 0.35), h = round(r * (0.72 + p * 0.35));
    for (let i = -w + 1; i < w; i += 2) for (let j = 1, l = legs * (0.7 + 0.5 * hash(i, 3, 9)); j < l; j++) if ((j + i) % 5) g.p(x + round(i * (1 - p * 0.25 * min(1, j / 4)) + sin(t * 3 - j * 0.5 + i) * min(1.4, j * 0.2)), y + j, j < l * 0.5 ? RK[3] : LY[2]);
    for (let j = -h; j <= 0; j++) { const q = -j / h, hw = round(w * sqrt(max(0, 1 - q * q * q))); for (let i = -hw; i <= hw; i++) { const e = abs(i) >= hw || j === -h; g.p(x + i, y + j, e ? LY[5] : j === 0 ? (i & 1 ? RK[2] : LY[4]) : (i * i * 0.6 + (j + h * 0.5) * (j + h * 0.5) < r * 0.35) ? RO[3] : j < -h * 0.55 ? LY[4] : RK[3]); } }
  }
  N.animal('turtle', {
    from: 30, to: 75, at: 48, len: 90, lane: 'left', x: 0.5, side: 'bottom',
    make(api) {
      const s = pad(124, 104, 58, 50), fl = pad(84, 84, 42, 42), sh = chain(17), hd = chain(11), eat = deed(3.6), air = breath(10), X0 = -clamp(api.W / 2 - (api.W < 230 ? 30 : 38), 62, 92) - homeX(api, 'left', 0.5), Y0 = api.W < 230 ? 11 : 0, drift = api.W < 230 ? 0.35 : 1;      // on a narrow frame lower, out from under the krill
      let k = 1.2, key = -1, look = 0, blink = 0, mx = 0, my = 0, px = 0, py = Y0, lunge = 0, jaw = 0, jelly = null;
      const CYC = 3.4;
      /** where the stroke is: the angle of the flippers' roots and tips; the way down is the strong one */
      function stroke(c, q) { const u = mod(c / CYC, 1), a = u < 0.22 ? lerp(-0.15, 1, smooth(0, 0.22, u)) : u < 0.48 ? lerp(1, -1.08, smooth(0.22, 0.48, u)) : lerp(-1.08, -0.15, smooth(0.52, 1, u)); return a + (q || 0); }
      /** one front flipper on its own pad, then laid down with its ink line */
      function flipper(x, y, up, tip, far) {
        wipe(fl); const back = PI - 0.08 - lunge * 0.3, C = far ? [SL[0], SL[1], SL[2]] : [SL[1], SL[2], SL[4]], L = (far ? 26 : 31) * (1 - 0.16 * exp(-up * up * 7));
        blade(fl, 42, 42, L, back + (up > 0 ? up * 0.95 : up * 0.8), back + (tip > 0 ? tip * 1.25 : tip * 0.95) + (up - tip) * 0.2, q => (far ? 3.8 : 4.6) * (q < 0.25 ? 0.82 + q * 0.75 : 1 - Math.pow((q - 0.25) / 0.75, 1.7) * 0.86), C);
        if (!far) { for (let i = 0; i < 9; i++) { const q = 0.12 + i * 0.09, T = at(BL, q, -0.45 + 0.9 * hash(i, 4, 62)); over(fl, T.x, T.y, hash(i, 5, 62) > 0.5 ? SL[7] : RO[3]); } }
        for (let i = 1; i < 11; i++) { const T = at(BL, 0.08 + i * 0.085, 0.86); if (i % 3) over(fl, T.x, T.y, far ? SL[3] : PL[5]); }
        line(fl); paste(s, fl, round(x) - 42, round(y) - 42);
      }
      function pose() {
        const held = eat.held, u = held ? 1.32 : eat.t, up = stroke(k), tip = stroke(k - 0.24), rise = stroke(k - 0.12), tilt = -0.07 + 0.05 * rise + 0.02 * sin(k * 0.7), cx = 58, cy = 50 + rise * 1.8;
        for (let i = 0; i < sh.n; i++) { const q = i / (sh.n - 1); sh.A[i] = TA(q); sh.B[i] = TB(q); }
        lay(sh, 44, 0.36, cx, cy, q => tilt + 0.12 * (q - 0.3));
        wipe(s);
        const S0 = at(sh, 0.13, 0.25), sx = S0.x, sy = S0.y;
        flipper(sx - 1, sy - 3, up, tip, true);
        /* the hind flippers and the tail's point: they steer */
        const R0 = at(sh, 0.8, 0.5), rx = R0.x, ry = R0.y, rs = 0.24 * sin(k * 1.85);
        wipe(fl); blade(fl, 42, 42, 12, PI - 0.55 + rs, PI - 0.1 + rs * 1.6, q => 2.4 + 1.2 * sin(q * PI) - q * 0.8, [SL[1], SL[2], SL[4]]); line(fl); paste(s, fl, round(rx) - 42, round(ry) - 42);
        /* neck and head */
        const nk = look * 0.8 + tilt - 0.05 - (u >= 0 && !held ? 0.12 * bump(2.1, 2.3, 2.6, 2.9, u) : 0), N0 = at(sh, 0.05, -0.1);
        for (let i = 0; i < hd.n; i++) { const q = i / (hd.n - 1); hd.A[i] = HA(q); hd.B[i] = HB(q) + (u > 1.35 && u < 2.5 ? (q > 0.2 && q < 0.6 ? 0.7 * (sin(u * 21) > 0 ? 1 : 0) : 0) : 0) + (u > 2.4 && u < 2.9 ? 1.8 * bump(-0.2, 0, 0, 0.2, q - lerp(0.35, 1, (u - 2.4) / 0.5)) : 0); }
        lay(hd, 19, 1, N0.x - 1.5 + lunge * 7, N0.y + 0.5, () => nk);
        fl2.x = hd.x[0]; fl2.y = hd.y[0]; wipe(fl);
        const ox = round(hd.x[hd.n - 1]) - 32, oy = round(hd.y[hd.n - 1]) - 42; for (let i = 0; i < hd.n; i++) { hd.x[i] -= ox; hd.y[i] -= oy; }
        skin(fl, hd, (q, v, up2) => {
          if (jaw > 0.2 && q < 0.3 && v > 0.12 && v < 0.12 + jaw * (1 - q / 0.34)) return v < 0.3 ? RO[0] : RO[1];
          if (v > 0.55 - 0.3 * smooth(0.6, 1, q)) return up2 < -0.5 ? PL[5] : PL[6];
          if (q > 0.72 && mod(q * 19, 1.9) < 0.8) return SL[1];
          return up2 > 0.75 ? SL[4] : up2 > 0.1 ? SL[2] : SL[1];
        });
        line(fl);
        const E = at(hd, 0.33, -0.28), X = round(E.x), Y = round(E.y), glad = u > 2.35 && u < 3.3, wide = u > 0.15 && u < 1.2;
        if (glad) stamp(fl, X - 2, Y - 1, ['.ppp.', 'piiip', 'i...i'], { p: SL[7], i: DEEP });
        else if (blink > 0) stamp(fl, X - 2, Y - 1, ['.ppp.', 'pssp.', 'iiiii'], { p: SL[5], s: SL[3], i: DEEP });
        else stamp(fl, X - 2, Y - 2, wide ? ['.www.', 'wiiiw', 'wiwiw', 'wiiiw', '.www.'] : ['..ww.', '.wiiw', 'wiwiw', 'wiii.', '.ww..'], { w: SL[8], i: DEEP });
        /* the pink spot over its brain, the pale blotches, the beak with its two points */
        const p0 = at(hd, 0.42, -0.86); over(fl, p0.x, p0.y, RO[2]); over(fl, p0.x - 1, p0.y, RO[3]); over(fl, p0.x + 1, p0.y, RO[2]);
        for (const [q, v, c] of [[0.6, -0.4, SL[8]], [0.56, 0.1, SL[8]], [0.62, 0.15, RO[3]], [0.7, -0.62, SL[7]], [0.5, 0.36, SL[8]], [0.8, -0.1, SL[7]], [0.86, -0.55, RO[3]], [0.16, -0.3, SL[7]], [0.78, 0.35, RO[3]]]) { const w = at(hd, q, v); over(fl, w.x, w.y, c); }
        const m0 = at(hd, 0.02, 0.05), m0x = m0.x, m0y = m0.y, m1 = at(hd, 0.12, 0.42), m1x = m1.x, m1y = m1.y, m2 = at(hd, 0.36, 0.34); if (jaw < 0.2) { thread(fl, m0x, m0y, m1x, m1y, DEEP); thread(fl, m1x, m1y, m2.x, m2.y, DEEP); } over(fl, m0x - 1, m0y + 1, PL[6]);
        const nz = at(hd, 0.07, -0.5); over(fl, nz.x, nz.y, DEEP);
        paste(s, fl, ox, oy);
        const M = at(hd, 0.03, 0.3); mx = M.x + ox - s.ax; my = M.y + oy - s.ay;
        /* the back: seven ridges run from its shoulders to the point; four are on our side */
        wipe(fl); 
        for (let i = 0; i < sh.n; i++) { sh.x[i] -= 16; sh.y[i] -= 8; }
        skin(fl, sh, (q, v, up2, r) => {
          const U = q * 44; if (v > 0.42 - q * 0.2) { const w = v > 0.72 && up2 < -0.4; return hash(floor(U / 3), floor(v * 4), 7) > 0.74 ? SL[3] : w ? PL[5] : v > 0.6 ? RO[3] : PL[6]; }
          for (let i = 0; i < 4; i++) { const d = abs(v + 0.8 - i * 0.37) * r; if (d < 0.56) return q > 0.94 ? SL[4] : i < 2 ? SL[6] : SL[5]; if (d < 1.5 && v > -0.8 + i * 0.37) return SL[1]; }
          return up2 > 0.75 ? SL[4] : up2 > 0.35 ? SL[3] : SL[2];
        });
        for (const e of TDOT) { const w = at(sh, e[0], e[1] * 0.95); if (e[1] < 0.3) over(fl, w.x, w.y, e[2] > 0.5 ? SL[8] : RO[3]); }
        line(fl); paste(s, fl, 16, 8);
        for (let i = 0; i < sh.n; i++) { sh.x[i] += 16; sh.y[i] += 8; }
        flipper(sx + 1, sy + 2, up, tip, false);
      }
      const fl2 = { x: 0, y: 0 };
      let seen = true; pose();
      return {
        update(dt, t, near) {
          if (!V6.motion) { k = 0.62; lunge = eat.held ? 0.7 : 0; jaw = eat.held ? 0.9 : 0; look = 0.05; blink = 0; const q = eat.held ? 2 : 1; if (q !== key) { key = q; pose(); } jelly = eat.held ? { x: mx + 9, y: my + 3, p: 0.3, legs: 8, hang: 0 } : null; px = 0; py = Y0; return; }
          const was = eat.t; k += dt; eat.step(dt); air.step(dt, -60); const u = eat.t, on = u >= 0;
          px = approach(px, 4 * sin((k / CYC) * TAU - 1.2) * drift + 5 * sin(k * 0.23) * drift, 2.5, dt); py = approach(py, Y0 + 2.5 * sin(k * 0.41), 2.5, dt);
          lunge = approach(lunge, on ? (u < 0.9 ? 0 : u < 1.12 ? -0.45 : u < 1.5 ? 1 : 0) : 0, u > 1.1 && u < 1.5 ? 26 : 9, dt);
          jaw = approach(jaw, on && u > 0.95 && u < 1.24 ? 1 : 0, u > 1.2 ? 40 : 14, dt);
          if (on && u < 1.24) { const q = smooth(0, 0.95, u), a = X0 + px; const sx = clamp((api.sub.x - a) * api.dir - 26, 24, 52); jelly = { x: lerp(sx, 38, q), y: lerp(40, 3, q) + sin(u * 7) * 1.2, p: 0.5 + 0.5 * sin(u * 11), legs: 9, hang: 0 }; }
          else if (on && u < 2.3) jelly = { hang: lerp(10, 0.5, smooth(1.35, 2.3, u)) }; else jelly = null;
          const tx = jelly && !jelly.hang ? jelly.x : near > 0 ? (api.sub.x - X0 - px) * api.dir : 60, ty = jelly && !jelly.hang ? jelly.y : near > 0 ? api.sub.y - py : 0;
          look = approach(look, clamp(atan2(ty - my, max(24, tx - 14)), -0.45, 0.5), 5, dt);
          blink -= dt; if (blink < -3 - 2 * hash(floor(k * 2), 6, 2)) blink = 0.16;
          if (was < 2.95 && u >= 2.95) { air.add(X0 + (px + mx + 3) * api.dir, my + py - 2, 2, 8 * api.dir); air.add(X0 + (px + mx + 1) * api.dir, my + py - 5, 1, 4 * api.dir); }
          const q = floor(k * FPS); if (q !== key && seen) { key = q; pose(); }
        },
        draw(g, x, y) {
          if (!(seen = shown(g, y, 60, 70))) return;
          const D = api.dir, only = SECOND(g, x, y); if (!only) air.draw(g, x, y);
          x += X0 + round(px) * D; y += round(py);
          if (jelly && !jelly.hang && !only) moon(g, x + jelly.x * D, y + jelly.y, 6, jelly.p, k, jelly.legs);
          show(g, s, x, y, D);
          if (jelly && jelly.hang && !only) for (let i = 0; i < 4; i++) for (let j = 0, l = jelly.hang * (0.7 + 0.3 * hash(i, 1, 8)); j < l; j++) g.p(x + (mx - 1 + i * 1.3 + round(sin(k * 19 + j * 0.8 + i) * min(1.6, j * 0.3))) * D, y + my + j, j & 1 ? RK[3] : LY[5]);
        },
        box: () => ({ x: X0 + (round(px) + 4) * api.dir, y: round(py), w: 72, h: 32 }),
        /** the jellyfish on its way to it: the krill waits somewhere else */
        also: () => (jelly && !jelly.hang ? { x: X0 + round(px + jelly.x) * api.dir, y: round(py + jelly.y), w: 24, h: 26 } : null),
        act() { eat.go(); key = -1; api.play('animal.turtle'); },
        _st: () => ({ k, u: eat.t })
      };
    }
  });
  /** one great beat of a whale's tail, for a click when its head is out of the frame: a deed's seconds -> -1 (up) .. 1 (down) */
  const BEAT = curve([[0, 0], [0.45, -0.8], [1.05, 1], [1.75, -0.3], [2.4, 0]]), beaten = u => (u < 0 || u > 2.4 ? 0 : BEAT(u));
  /** what of an animal from a to b (px from the middle of the frame, x the middle itself) is in the frame: a box's x and w, or null when it is too little to click */
  function within(api, a, b, x) { const h = api.W / 2, l = clamp(a, -h, h), r = clamp(b, -h, h); return r - l < 12 ? null : { x: (l + r) / 2 - x, w: r - l }; }
  /** a whale's fluke is one flat plate, across its body: from here, a little over it, the half toward us (side 1) lies
      lower and the far half (-1) higher, shorter and thinner, and both tip together when the tail does. (x, y): the
      end of the tail, a: the way the plate trails, S: half its span, flex: how far its tips lag, px;
      F.from: from how far above we see it; F.lead and F.trail: how far back its front and its rear edge are, from the middle (0) to the tip (1); C: dark to light */
  function fluke(s, x, y, a, S, side, flex, F, C) {
    const k = side > 0 ? 1.12 : 0.66, dx = cos(a), dy = sin(a), vx = -0.12 * S * k * side, vy = F.from * S * k * side, det = dx * vy - dy * vx, R = Math.ceil(S * 1.3), e = 0.55 / S;
    const ax = floor(x), ay = floor(y);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= 4; i++) {
      const X = ax + i - x, Y = ay + j - y, m = dx * Y - dy * X, n = det * det + 4 * flex * dx * m; if (n < 0) continue;
      const v = 2 * m / (det + (det < 0 ? -1 : 1) * sqrt(n)); if (v < -0.05 || v > 1.02) continue;
      const u = (X * vy - (Y - flex * v * v) * vx) / det / S, q = abs(v), l = F.lead(q), t = F.trail(q); if (u < l - e || u > t + e) continue;
      const w = (u - l) / (t - l + 0.001);
      put(s, ax + i, ay + j, w < 0.2 ? C[3] : w > 0.86 && q > 0.05 ? C[0] : WA.vn(u * S / 4 + 20, v * S / 5 + 20) > 0.6 ? C[1] : C[2]);
    }
  }
  /** who swims through the frame goes over or under the submarine, not through it: how far from
      its own row (rest) it should be now. clear: px between the two middles; most: as far down as it goes;
      turn: when he is lower than this it goes over him. Under him it leaves 10 px more, for the plate with his depth */
  function giveWay(api, st, clear, rest, most, turn, rate, dt) {
    const d = api.sub.y, low = api.lo.fh < 110, c = low ? clear * 0.35 : clear;
    if (st.side > 0 ? d > turn : d < turn - 18) st.side = -st.side;
    const to = st.side > 0 ? max(rest, d + c + (low ? 0 : 10)) : min(rest, d - c), q = clamp(to, -clear, low ? 14 : most);
    st.y = dt > 0 && st.y !== undefined ? approach(st.y, q, rate, dt) : q;
    return st.y;
  }
  /* ========================================================= 123 m: the narwhal
     (Made before the two that live over it, so that it is drawn behind them: it swims
     past the jelly's threads and the sea angel, not over them.)
     White, speckled dark on the back, no fin there but a low ridge; the tusk is one
     straight, twisted line. The tail beats up and down. The click: a burst of clicks
     from its forehead, as rings that come back from the nearest thing. */
  const NA = curve([[0, 2.6], [0.025, 6], [0.07, 8.8], [0.13, 9.8], [0.19, 9.3], [0.3, 10.2], [0.44, 11.2], [0.52, 11.6], [0.62, 10.6], [0.75, 7.2], [0.88, 4], [1, 2.2]]), NB = curve([[0, 2.4], [0.03, 5.4], [0.1, 7.2], [0.2, 9], [0.34, 11.2], [0.5, 11.6], [0.64, 9.8], [0.8, 6], [0.92, 3], [1, 2]]);
  const NARFLUKE = { from: 0.34, lead: curve([[0, 0], [0.3, 0.2], [0.7, 0.4], [1, 0.46]]), trail: curve([[0, 0.5], [0.08, 0.62], [0.35, 0.8], [0.7, 0.76], [1, 0.5]]) };      // its rear edges are round
  let NARHIDE = null;
  /** white (0), and where it is speckled */
  const speckle = () => NARHIDE = NARHIDE || baked((q, v) => {
    const X = q * 96, Y = v * (v < 0 ? NA(q) : NB(q)), n = WA.vn(X / 2.4 + 5, Y / 1.9 + 60) * 0.75 + WA.vn(X / 6 + 3, Y / 4 + 20) * 0.35, thr = 0.4 + 0.33 * (v + 0.55) + (q < 0.16 ? 0.1 : 0) + (q > 0.8 ? -0.12 : 0);
    return n > thr ? (v < -0.45 ? 1 : v < -0.1 ? SL[2] : SL[3]) : 0;
  });
  N.animal('narwhal', {
    from: 96, to: 152, at: 123, len: 164, lane: 'cross', speed: 19, x: 0.5, side: 'bottom',
    make(api) {
      const s = pad(188, 96, 88, 46), fin = pad(48, 48, 24, 24), c = chain(27), LEN = 96, ping = deed(3.4), kick = deed(2.4), air = breath(16), st = { side: 1, y: undefined };
      let k = 1, key = -1, look = 0, blink = 0, hx = 0, hy = 0, ma = 0, melon = 0, far = 60;
      const COAT = speckle();
      function pose() {
        const u = ping.held ? 1 : ping.t, nod = u < 0 ? 0 : 0.14 * bump(0, 0.25, 0.4, 0.6, u) + (u > 2.2 ? 0.13 * sin((u - 2.2) * 11) * bump(2.2, 2.35, 2.9, 3.3, u) : 0), ph = k * TAU / 2.5, bt = beaten(kick.t);
        for (let i = 0; i < c.n; i++) { const q = i / (c.n - 1); c.A[i] = NA(q) + melon * 1.6 * bump(0, 0.05, 0.07, 0.14, q); c.B[i] = NB(q); }
        lay(c, LEN, 0.4, 86, 46 + sin(ph - 0.6) * 1.2, q => 0.02 * sin(ph) + (look * 0.5 + nod - 0.04) * smooth(0.3, 0.04, q) + 0.45 * q * q * sin(ph - q * 2.4) * (1 - 0.7 * abs(bt)) - 0.75 * q * q * beaten(kick.t - 0.25 * q));
        wipe(s);
        /* the far flipper, then the tail's two blades, seen a little from above */
        const F1 = at(c, 0.25, 0.7), f1x = F1.x + 3, f1y = F1.y, sw = 0.12 * sin(k * 1.1) - look * 0.3;
        blade(s, f1x, f1y, 11, PI - 1.05 + sw, PI - 0.5 + sw, q => 2.8 - q * 0.6, [SL[1], SL[2], SL[3]]); line(s);
        const T = at(c, 0.985, 0), tx = T.x, ty = T.y, ta = T.a + PI, p = 0.42 * sin(ph - 3.1) * (1 - 0.7 * abs(bt)) + 0.4 * (bt - beaten(kick.t - 0.3)), lag = 1.4 * sin(ph - 4);
        wipe(fin); fluke(fin, 34, 24, ta + p, 19, -1, lag, NARFLUKE, [SL[2], SL[2], SL[3], SL[5]]); line(fin); paste(s, fin, round(tx) - 34, round(ty) - 25);
        flat(s);
        /* the body */
        skin(s, c, (q, v, up) => { const z = SKIN(COAT, q, v); return z > 1 ? z : z ? (up > 0.75 ? SL[4] : SL[2]) : up > 0.45 ? LY[5] : up > -0.35 ? SL[9] : up > -0.68 ? SL[8] : SL[7]; });
        for (let i = 0; i < 9; i++) { const w = at(c, 0.5 + i * 0.018, -1); put(s, w.x, w.y - (i % 3 ? 0.6 : 0), SL[2]); }          // the low ridge where others have a fin
        /* the tusk: straight, twisted */
        const M = at(c, 0.012, 0.18), x0 = M.x, y0 = M.y, a = M.a - 0.02, TL = 46;
        for (let i = 0; i < TL; i++) { const w = i < 14 ? 1.5 : i < 32 ? 1 : 0.5, X = x0 + cos(a) * i, Y = y0 + sin(a) * i; for (let j = -w; j <= w; j++) put(s, X, Y + j, mod(i + round(j) * 1.4, 5) < 1.6 ? PL[4] : j < -0.4 ? WHITE : PL[6]); }
        line(s);
        wipe(fin); fluke(fin, 34, 24, ta + p, 19, 1, lag, NARFLUKE, [SL[2], SL[4], SL[5], SL[7]]); line(fin); paste(s, fin, round(tx) - 34, round(ty) - 24, SL[2]);
        /* the near flipper: short, blunt, its tip curled up */
        const F = at(c, 0.27, 0.62), fx = F.x, fy = F.y; wipe(fin); blade(fin, 24, 24, 15, PI - 1 + sw, PI + 0.1 + sw * 1.6, q => 2.6 + 1.6 * sin(min(1, q * 1.1) * PI) - (q > 0.92 ? 1 : 0), [SL[2], SL[3], SL[6]]); line(fin); paste(s, fin, round(fx) - 24, round(fy) - 24);
        /* the face: a small eye, a short mouth turned up */
        const E = at(c, 0.125, 0.12), X = round(E.x), Y = round(E.y); hx = at(c, 0.02, -0.4).x - s.ax; hy = Q.y - s.ay; ma = Q.a;
        for (let j = -2; j <= 2; j++) for (let i = -2; i <= 3; i++) if (abs(i) + abs(j) < 4) put(s, X + i, Y + j, abs(j) > 1 ? SL[8] : PL[7]);
        if (blink > 0 || (u > 0.25 && u < 1.9 && !ping.held)) stamp(s, X - 1, Y, ['iiii', '.ii.'], { i: DEEP }); else { stamp(s, X - 1, Y - 1, ['.ii.', 'iiii', '.ii.'], { i: DEEP }); put(s, X + 1, Y - 1, WHITE); }
        const m1 = at(c, 0.022, 0.62), m1x = m1.x, m1y = m1.y, m2 = at(c, 0.065, 0.62), m2x = m2.x, m2y = m2.y, m3 = at(c, 0.09, 0.42); thread(s, m1x, m1y, m2x, m2y, SL[1]); thread(s, m2x, m2y, m3.x, m3.y, SL[1]);
      }
      let seen = true; pose();
      /* a ring goes out as part of a circle round the forehead, and comes back round what it met */
      const V = 105;
      function rings(g, x, y) {
        const u = ping.held ? 1.05 : ping.t; if (u < 0) return;
        const D = api.dir, X = x + hx * D, Y = y + hy, an = D > 0 ? ma : PI - ma, sx = x + api.sub.x, sy = y - st.y + api.sub.y, back = far < 200 ? atan2(Y - sy, X - sx) : 0;
        for (let i = 0; i < 6; i++) {
          const a = u - 0.4 - i * 0.13; if (a < 0) continue; const r = 5 + a * V, R = min(far, 86);
          if (r < R) { const c0 = r < R * 0.5 ? LY[5] : LY[4]; arc(g, X, Y, r, an, 0.52 - r * 0.002, c0); arc(g, X, Y, r - 1, an, 0.4 - r * 0.002, c0); }
          else { const b = r - R; if (b > R - 6) continue; if (far < 200) arc(g, sx, sy, 29 + b, back, 0.5 - b * 0.002, RK[3]); else arc(g, X, Y, R - b, an, 0.28, RK[3]); }
        }
      }
      return {
        update(dt, t, near) {
          giveWay(api, st, 34, api.W < 230 ? 8 : 0, 46, 0, 1.6, dt);      // on a narrow frame the sea angel hangs lower, so it does too
          if (!V6.motion) { k = 0.4; melon = 0; blink = 0; look = 0; far = 74; const q = ping.held ? 2 : 1; if (q !== key) { key = q; pose(); } return; }
          k += dt * (1 + 0.3 * near); ping.step(dt); kick.step(dt); air.step(dt, -200); const u = ping.t;
          if (kick.t > 0.5 && kick.t < 1.2) air.add(-api.dir * (66 + 12 * hash(floor(k * 30), 1, 6)), st.y + 16 * beaten(kick.t) + 6 * hash(floor(k * 30), 2, 6), hash(floor(k * 30), 3, 6) * 3 | 0, -14 * api.dir);
          const ax = (api.sub.x - hx * api.dir) * api.dir, ay = api.sub.y - st.y - hy;
          look = approach(look, near > 0.3 && ax > -10 ? clamp(ay / 160, -0.22, 0.22) : 0, 2, dt);
          melon = u > 0.35 && u < 1.25 ? 0.5 + 0.5 * sin(u * 48) : approach(melon, 0, 8, dt);
          if (u > 2.3 && u < 2.36) air.add((hx + 4) * api.dir, st.y + hy - 5, 1, 6 * api.dir);
          blink -= dt; if (blink < -3 - 2 * hash(floor(k * 2), 6, 3)) blink = 0.14;
          const q = floor(k * FPS); if (q !== key && seen) { key = q; pose(); }
        },
        draw(g, x, y) {
          if (!(seen = shown(g, y + st.y, 60, 60))) return;
          const only = SECOND(g, x, y); if (!only) air.draw(g, x, y);
          y += round(st.y);
          show(g, s, x, y, api.dir);
          if (!only) api.lit(0, st.y, 150, 0.15);
        },
        lights(g, x, y) { rings(g, x, y + round(st.y)); },
        box() { const x = -api.sub.x, q = within(api, x - 80, x + 80, x); return q ? { x: q.x, y: round(st.y), w: q.w, h: kick.t < 0 ? 28 : 52 } : NOWHERE; },
        act() { if (V6.motion && abs(hx * api.dir - api.sub.x) > api.W / 2 + 6) { kick.go(); key = -1; api.play('animal.narwhal'); return; } const ax = (api.sub.x - hx * api.dir) * api.dir, ay = api.sub.y - st.y - hy; far = ax > 20 && abs(ay) < 80 && hypot(ax, ay) > 62 && hypot(ax, ay) < 150 ? hypot(ax, ay) - 28 : 260; ping.go(); key = -1; api.play('animal.narwhal'); },
        _st: () => ({ k, u: ping.t, y: st.y, side: st.side, far })
      };
    }
  });
  /* ================================================ 75 m: the lion's mane jelly
     A flat bell of eight lobes, a frilled mass of arms under the middle, and eight
     bunches of threads that hang a hundred px and more. It shuts quickly and opens
     slowly, and every bit of a thread does what the bit above it did a moment
     before. The click: it rises over some small fish, spreads its threads and sinks. */
  const BUNCH = []; for (let b = 0; b < 8; b++) for (let i = 0; i < 6; i++) BUNCH.push({ r: cos((b + 0.5) / 8 * PI), z: sin((b + 0.5) / 8 * PI), o: (i - 2.5) / 2.5, b, l: 0.62 + 0.42 * hash(b, i, 71), p: hash(b, i, 72) * 7, c: (b + i) % 4 });
  const TC = [[RO[3], RO[2], RO[1]], [RO[2], RO[1], VI[1]], [VI[3], VI[2], VI[1]], [RO[3], VI[3], VI[2]]];
  N.animal('mane', {
    from: 55, to: 110, at: 75, len: 150, lane: 'right', x: 0.5, side: 'top',
    make(api) {
      const w = 176, h = 196, s = pad(w, h, 88, 30), core = pad(112, 100, 56, 30), fish = deed(4.2), LEN = min(124, api.H * 0.66), X0 = clamp(api.W / 2 - 40, 52, 86) - homeX(api, 'right', 0.5), bub = breath(8);
      let k = 0.4, key = -1, spread = 0, py = 0, px = 0, prey = [];
      const PER = 3.3;
      const squeeze = c => { const u = mod(c / PER, 1); return u < 0.14 ? smooth(0, 0.14, u) : u < 0.2 ? 1 : 1 - Math.pow(smooth(0.2, 0.86, u), 0.8); };
      const lift = c => { const u = mod(c / PER, 1); return u < 0.3 ? smooth(0.04, 0.3, u) : 1 - smooth(0.3, 1, u); };
      /** the bell: eight lobes, a seam between each two that runs up to the crown. Each shape is painted once */
      const BELLS = {};
      function bell(q, sp) {
        const kq = round(q * 11), ks = round(sp * 8), id = kq * 32 + ks + 8; if (BELLS[id]) return BELLS[id];
        q = kq / 11; sp = ks / 8; const o = BELLS[id] = pad(90, 60, 0, 0), R = lerp(33, 25, q) * (1 + sp * 0.12), H = lerp(19, 25, q) * (1 - sp * 0.2);
        const Ht = H * 0.66;
        for (let y = -round(Ht); y <= round(H * 0.72); y++) {
          const v = y < 0 ? -y / Ht : 0;
          for (let x = -Math.ceil(R); x <= R; x++) {
            const nx = x / R, ang = Math.asin(clamp(nx, -1, 1)), lobe = abs(sin(ang * 4)), edge = H * (0.1 + 0.5 * Math.pow(lobe, 0.6)) * (1 - 0.45 * nx * nx) + 1;
            if (y < 0 ? nx * nx + Math.pow(v, 2.2) > 1 : y > edge || abs(nx) > 1 - y * y * 0.0016) continue;
            const lat = clamp((y + Ht + 1) / (Ht + H * 0.42), 0, 1), th = Math.asin(clamp(nx / max(0.05, sin(min(1, lat * 1.12) * PI / 2)), -1, 1)), seam = abs(sin(th * 4)) * cos(th) * R * sin(lat * PI / 2) * 0.25, lit = lat + 0.16 * abs(nx) + 0.1 * nx;
            const deep = hypot(nx / 0.42, (y - H * 0.22) / (H * 0.42));
            let c = lit < 0.2 ? FL[5] : lit < 0.34 ? RO[3] : RO[2];
            if (deep < 1) c = deep < 0.62 || bay(x + 64, y + 64) < 0.5 ? RO[1] : RO[2];
            if (seam < 0.62 && lat > 0.34) c = deep < 0.8 ? RO[0] : RO[1];
            if (y > edge - 1.7) c = lat > 0.5 && lobe > 0.25 ? RO[3] : RO[1];
            put(o, 44 + x, 26 + y, c);
          }
        }
        return o;
      }
      function pose() {
        wipe(s); const b = s.buf, X = 88, Y = 30, q = squeeze(k), sp = spread, R = lerp(33, 25, q) * (1 + sp * 0.12), H = lerp(19, 25, q) * (1 - sp * 0.2), rim = Y + round(H * 0.4);
        /* the frilled arms: five curtains, the middle one in front, their edges in ruffles */
        for (const a of [0, 4, 1, 3, 2]) {
          const o = (a - 2) * 5.6 * (1 - q * 0.22) * (1 + sp * 0.35), l = (48 - abs(a - 2) * 8) * (1 - sp * 0.12), C = a & 1 ? [RO[1], RO[2], VI[3]] : a === 2 ? [RO[1], RO[2], RO[3]] : [VI[1], RO[1], RO[2]];
          for (let j = 0; j < l; j++) {
            const e = j / l, d = k - j * 0.02, sw = sin(d * 1.1 + a * 1.9 - j * 0.1) * (0.6 + j * 0.1), hw = 5.2 * (1 - 0.62 * e) * (j > l - 3 ? 0.6 : 1), r1 = sin(j * 0.78 + a * 2.2 + sin(d * 1.3) * 1.1) * 1.7, r2 = sin(j * 0.78 + a * 2.2 + 2 + sin(d * 1.3 + 1) * 1.1) * 1.7, cx = X + o * (1 - e * 0.3) + sw, x0 = -hw - r1, x1 = hw + r2;
            for (let i = round(x0); i <= round(x1); i++) { const edge = i < x0 + 1.3 || i > x1 - 1.3, fold = sin((i - r1 * 0.6) * 0.95 + a * 2.1 + j * 0.05); put(s, cx + i, rim - 3 + j, edge ? C[2] : fold < -0.35 ? C[0] : C[1]); }
          }
        }
        for (let y = rim; y < rim + 34; y++) { let o = y * w + X - 30, lx = 1e9; for (let i = 0; i < 60; i++) if (b[o + i]) { if (i - lx < 7) for (let n = lx + 1; n < i; n++) b[o + n] = RO[1]; lx = i; } }      // no holes
        paste(s, bell(q, sp), X - 44, Y - 26);
        line(s, INK, 96);
        wipe(core); paste(core, s, -32, 0);                              // the bell and the arms alone: what the cream line goes round
        /* the threads, behind it all: they go only where nothing is yet */
        for (let j = 0; j < LEN + 8; j++) { const qq = squeeze(k - j * 0.011); RAD[j] = lerp(29, 21, qq) * (1 + sp * 0.2); LONG[j] = j * (1 - 0.05 * qq); }
        const s1 = -(0.9 * 0.011 + 0.045), s2 = -(1.7 * 0.011 + 0.11), S1 = sin(s1), C1 = cos(s1), S2 = sin(s2), C2 = cos(s2); let xl = w, xr = 0, yb = 0;
        for (const T of BUNCH) {
          const C = TC[T.c], L = LEN * T.l * (1 - sp * 0.18), top = rim + 1 + T.z * 3, drop = sp * 16 * abs(T.r);
          let lx = 1e9, ly = 0, a1 = k * 0.9 + T.b * 0.7, a2 = k * 1.7 + T.p, sa = sin(a1), ca = cos(a1), sb = sin(a2), cb = cos(a2);
          for (let j = 0; j < L; j++) {
            const e = j / L, f = e < 0.7 ? e / 0.7 : 1, fan = 1 + sp * 0.95 * f * f * (3 - 2 * f) - 0.16 * e, x = Math.floor(X + (T.r * RAD[j] + T.o * (2.4 + e * 5)) * fan + sa * e * 7 + sb * (0.6 + e * 2) + 0.5), y = Math.floor(top + LONG[j] - e * e * drop + 0.5);
            let n = sa * C1 + ca * S1; ca = ca * C1 - sa * S1; sa = n; n = sb * C2 + cb * S2; cb = cb * C2 - sb * S2; sb = n;
            if ((x === lx && y === ly) || x < 0 || x >= w || y < 0 || y >= h) continue; lx = x; ly = y;
            const i = y * w + x; if (b[i] || (e > 0.55 && (j + T.c) % (e > 0.8 ? 3 : 4) === 0)) continue;                // thinner toward the end
            b[i] = C[e < 0.3 ? 0 : e < 0.72 ? 1 : 2]; if (x < xl) xl = x; if (x > xr) xr = x; if (y > yb) yb = y;
          }
        }
        mark(s, xl, rim, xr, yb);
      }
      const RAD = new Float32Array(200), LONG = new Float32Array(200);
      let seen = true; pose();
      return {
        update(dt, t, near) {
          if (!V6.motion) { const held = fish.held; k = 2.6; spread = held ? 1 : 0; py = held ? 6 : 0; px = 0; const q = held ? 2 : 1; if (q !== key) { key = q; pose(); } prey = held ? [{ x: -16, y: 74, f: 1, p: 0, stuck: 1 }, { x: 12, y: 84, f: 1, p: 1, stuck: 1 }, { x: 58, y: 96, f: 1, p: 2 }] : []; return; }
          k += dt * (1 + 0.25 * near); fish.step(dt); bub.step(dt, -30); const u = fish.t;
          const want = u < 0 ? 0 : u < 0.5 ? -0.35 * smooth(0, 0.3, u) : bump(0.5, 1.25, 2.5, 3.6, u);
          spread = approach(spread, want, 6, dt);
          px = approach(px, 4 * sin(k * 0.21), 2, dt);
          py = approach(py, -4 * lift(k) + 2 + (u < 0 ? 0 : -6 * bump(0, 0.45, 0.6, 1, u) + 12 * bump(0.7, 2.2, 2.7, 4.1, u)), 5, dt);
          for (const e of prey) {
            if (e.gone) continue;
            if (e.i < 2) {
              const stop = e.i ? 14 : -14;
              if (!e.stuck) { e.x = approach(e.x, stop + 6, 2.3, dt); if (u > 1.5 + e.i * 0.18) { e.stuck = u; bub.add(X0 + px + e.x, e.y - 4, 1, 0); } }
              else if (u < 2.35 + e.i * 0.2) e.x += sin(u * 60) * 0.5 * (u - e.stuck < 0.25 ? 1 : 0);
              else { const q = smooth(2.35 + e.i * 0.2, 3.5 + e.i * 0.15, u); e.y = lerp(66 + e.i * 12, 28, q); e.x = lerp(stop + 6, 0, q * q); if (q > 0.97) e.gone = 1; }
            } else { e.x = u < 1.55 ? approach(e.x, 4, 1.9, dt) : e.x + (u < 1.8 ? -6 : 175) * dt; if (u > 1.55 && u < 1.6) bub.add(X0 + px + e.x, e.y - 5, 0, 0); if (e.x > 130) e.gone = 1; }
          }
          if (u < 0 && prey.length) prey = [];
          const q = floor(k * FPS); if (q !== key && seen) { key = q; pose(); }
        },
        draw(g, x, y) {
          if (!(seen = shown(g, y, 50, 190))) return;
          const only = SECOND(g, x, y); if (!only) bub.draw(g, x, y);
          x += X0 + round(px); y += round(py);
          if (!only) api.lit(X0 + px, 20, 200, 0.12);                    // the light goes through it: it keeps a little more of its red
          show(g, only ? core : s, x, y, 1);
          /* three small fish that did not look up; the third gets away */
          if (!only) for (const e of prey) if (!e.gone) fry(g, x + e.x, y + e.y - round(py), 1, k, e.p, e.stuck);
        },
        box: () => ({ x: X0 + round(px), y: round(py) + 15, w: 66, h: 60 }),
        act() { if (!V6.motion || fish.t < 0) { fish.go(); prey = [0, 1, 2].map(i => ({ x: -64 - i * 15, y: 66 + i * 12, f: 1, p: i, i, stuck: 0, gone: 0 })); } key = -1; api.play('animal.mane'); },
        _st: () => ({ k, spread, u: fish.t })
      };
    }
  });
  /* ====================================================== 88 m: the sea angel
     A clear slug, upright, that rows with two short wings; a few sea butterflies (the
     snails with wings that it eats) flutter about it. The click: one comes too near.
     The head splits, six hooks shoot out, the snail is pulled in, the empty shell falls,
     and it is an angel again. */
  const ANG = curve([[0, 1.8], [0.05, 3.6], [0.12, 4.6], [0.2, 4.4], [0.27, 3.2], [0.33, 4], [0.42, 6], [0.55, 6.4], [0.72, 4.6], [0.88, 2.2], [1, 0.5]]);
  const SNAIL = { p: VI[1], q: VI[2], d: VI[0], w: LY[4], v: RK[3], h: LY[5], o: PL[6] };
  const FLY = [['w.....w', 'ww...ww', '.wwvww.', '..oqh..', '.pqdqp.', '.qdpdq.', '..pqp..'], ['.......', 'www.www', 'vwwvwwv', '..oqh..', '.pqdqp.', '.qdpdq.', '..pqp..'], ['.......', '.......', '.wwvww.', 'wwoqhww', 'wpqdqpw', '.qdpdq.', '..pqp..']].map(r => V6.outlined(V6.sprite(r, SNAIL), INK)), SHELL = V6.outlined(V6.sprite(['.oqh.', 'pqdqp', 'qd.dq', '.pqp.'], SNAIL), INK);
  N.animal('angel', {
    from: 62, to: 110, at: 88, len: 60, lane: 'left', x: 0.5, side: 'bottom',
    make(api) {
      const s = pad(80, 80, 40, 38), c = chain(15), eat = deed(3.4), X0 = -clamp(api.W * 0.3, 57, 80) - homeX(api, 'left', 0.5), Y0 = api.W < 230 ? 9 : 0;      // on a narrow frame lower, clear of the turtle's flippers
      let k = 0, key = -1, tilt = 0, px = 0, py = 0, vy = 0, hx = 0, hy = 0, open = 0, glow = 0, meal = null, shell = null;
      const FLOCK = []; for (let i = 0; i < 5; i++) FLOCK.push({ x: (i % 2 ? 1 : -1) * (25 + 12 * hash(i, 1, 81)), y: -20 + i * 11, p: hash(i, 2, 81) * 7, on: 1 });
      const beat = c => { const u = mod(c * 1.45, 1); return u < 0.42 ? lerp(1, -1, smooth(0, 0.42, u)) : lerp(-1, 1, smooth(0.42, 1, u)); };
      function pose() {
        const u = eat.held ? 1.15 : eat.t, b0 = beat(k), b1 = beat(k - 0.09), sweet = u > 2.2;
        wipe(s); for (let i = 0; i < c.n; i++) { const q = i / (c.n - 1); c.A[i] = c.B[i] = ANG(q) * (1 + (open > 0.2 && q < 0.2 ? 0.14 : 0)) * (sweet && q > 0.35 && q < 0.7 ? 1.08 : 1); }
        lay(c, 36, 0.33, 40, 34 - b1 * 0.8, q => -PI / 2 + tilt * (q < 0.33 ? 1.3 : 1) + 0.1 * smooth(0.4, 1, q) * sin(k * 1.9) + (sweet ? sin(u * 22) * 0.1 * bump(2.2, 2.4, 2.8, 3.2, u) : 0));
        /* the wings: two clear paddles from the shoulders */
        for (const d of [-1, 1]) {
          const S0 = at(c, 0.31, d * 0.8), x = S0.x, y = S0.y, a = (d > 0 ? 0 : PI) + tilt * 0.6, r0 = a - d * b0 * 0.72, r1 = a - d * b1 * 1.05;
          flat(s); BL.n = 9; blade(s, x, y, 17, r0, r1, q => 1.9 + 3.6 * sin(min(1, 0.14 + q * 0.92) * PI * 0.86) - (q > 0.95 ? 1 : 0), [RK[2], RK[3], LY[4]]);
          for (let i = 3; i < 14; i++) if (i % 3) { const q = lerp(r0, r1, i / 26); over(s, x + cos(q) * i, y + sin(q) * i, LY[5]); }
        }
        flat(s);
        /* the body: glass; inside it the rose of its gut and the folded hooks */
        skin(s, c, (q, v, up, r) => {
          const e = (1 - abs(v)) * r;
          if (q > 0.4 && q < 0.86 && e > 1.4) { const m = abs(v + 0.1 * sin(q * 20)) * r, z = 4.2 * sin(clamp((q - 0.38) / 0.5, 0, 1) * PI); if (m < z) return m < z - 2.2 ? FL[3] : m < z - 1 ? FL[2] : FL[1]; }
          if (q > 0.06 && q < 0.2 && e > 1.6 && open < 0.3) return (q > 0.1 && q < 0.17 && abs(abs(v) - 0.34) < 0.16) ? FL[2] : RO[3];
          if (q > 0.95) return FL[2];
          return e < 1.2 ? LY[5] : v < -0.35 ? LY[4] : v < 0.3 ? RK[3] : LY[2];
        });
        const H0 = at(c, 0.02, 0), h0x = H0.x, h0y = H0.y; hx = h0x - s.ax; hy = h0y - s.ay;
        /* two horns */
        const perk = 0.5 + 0.12 * sin(k * 2.3) - (u > 0.3 && u < 1 ? 0.25 : 0);
        for (const d of [-1, 1]) { const S1 = at(c, 0.045, d * 0.75), a = -PI / 2 + tilt + d * perk * (1 + open), l = open > 0.3 ? 3 : 4.6; thread(s, S1.x, S1.y, S1.x + cos(a) * l, S1.y + sin(a) * l, LY[5]); put(s, S1.x + d, S1.y, RK[3]); }
        line(s);
        /* six hooks out of the open head */
        if (open > 0.05) {
          const L = 15 * open, hug = eat.held ? 0 : bump(1.02, 1.12, 1.9, 2.1, u) * 0.75;
          for (const i of [0, 5, 1, 4, 2, 3]) { const f = (i - 2.5) / 2.5, a = -PI / 2 + tilt * 1.3 + f * 1.2, a2 = a + f * 0.9 - f * 2.4 * hug + sin(k * 17 + i) * 0.06; wipe(cone); blade(cone, 24, 32, L * (1 - abs(f) * 0.16), a, a2, q => 1.7 - 1.1 * q, i % 2 ? [FL[1], FL[2], FL[3]] : [FL[1], FL[3], FL[4]]); line(cone); paste(s, cone, round(h0x + f * 3.4) - 24, round(h0y + abs(f) * 1.5) - 31); }
        }
      }
      const cone = pad(48, 40, 24, 32);
      let seen = true; pose();
      return {
        update(dt, t, near) {
          if (!V6.motion) { k = 0.16; open = eat.held ? 1 : 0; tilt = 0.1; glow = 0; const q = eat.held ? 2 : 1; meal = eat.held ? { x: 13, y: -40 } : null; if (q !== key) { key = q; pose(); } return; }
          k += dt * (1 + 0.2 * near + (eat.t > 0.4 && eat.t < 1 ? 0.5 : 0)); const was = eat.t; eat.step(dt); const u = eat.t;
          const sx = near > 0.1 ? clamp((api.sub.x - X0) / 90, -1, 1) : 0, b = beat(k);
          vy += (b < 0 && mod(k * 1.45, 1) < 0.42 ? -34 : 15) * dt; vy *= 1 - 2.6 * dt; py += vy * dt; py = clamp(approach(py, 2 * sin(k * 0.4), 0.9, dt), -7, 7);
          px = approach(px, 5 * sin(k * 0.31) + sx * 5 * near, 1.2, dt);
          tilt = approach(tilt, u > 0 && u < 1.1 ? 0.3 : 0.1 * sin(k * 0.6) + sx * 0.16, 4, dt);
          open = u > 0.98 && u < 1.95 ? approach(open, 1, 38, dt) : approach(open, 0, 9, dt);
          /* the one that comes too near */
          if (u >= 0 && u < 2.05) { const q = smooth(0, 1, u), tx = px + hx + 5, ty = py + hy - 11, w = smooth(1.35, 2, u); meal = { x: lerp(lerp(58, tx, q), px + hx, w) + (u > 1.1 && u < 1.6 ? sin(u * 55) * 1 : 0), y: lerp(lerp(-30, ty, q) + (u < 1 ? sin(u * 9) * 3 : 0), py + hy + 3, w), in: w }; } else meal = null;
          if (was < 1.78 && u >= 1.78) shell = { x: px + hx + 5, y: py + hy - 6, t: 0, vx: 9 };
          if (shell) { shell.t += dt; shell.y += (6 + 16 * min(1, shell.t)) * dt; shell.x += (shell.vx + sin(shell.t * 5) * 9) * dt; shell.vx *= 1 - dt; if (shell.t > 3.4) shell = null; }
          glow = approach(glow, u > 2.05 && u < 3.1 ? 1 : 0, 5, dt);
          const q = floor(k * 18); if (q !== key && seen) { key = q; pose(); }
        },
        draw(g, x, y) {
          if (!(seen = shown(g, y, 60, 80))) return;
          const only = SECOND(g, x, y); x += X0; y += Y0;
          if (!only) {
            for (const e of FLOCK) { const c = k * 0.8 + e.p, u = mod(c * 2.1, 1), X = x + e.x + sin(c * 0.55) * 6, Y = y + e.y + (u < 0.35 ? -4 * smooth(0, 0.35, u) : -4 + 4 * smooth(0.35, 1, u)) + sin(c * 0.37) * 5; butterfly(g, X, Y, u); }
            if (shell) g.blit(SHELL, round(x + shell.x) - 3, round(y + shell.y) - 3, { flip: sin(shell.t * 5) > 0 });
            api.lit(X0 + px, Y0 + py + 2, 64, 0.13);
          }
          const X = x + round(px), Y = y + round(py);
          if (meal && meal.in > 0 && !only && meal.in < 0.75) g.blit(FLY[2], round(x + meal.x) - 4, round(y + meal.y) - 5);
          show(g, s, X, Y, 1);
          if (meal && !(meal.in > 0) && !only) butterfly(g, x + meal.x, y + meal.y, mod(k * 2.4, 1));
        },
        box: () => ({ x: X0 + round(px), y: Y0 + round(py) + 3, w: 38, h: 42 }),
        act() { eat.go(); shell = null; key = -1; api.play('animal.angel'); },
        _st: () => ({ k, u: eat.t, open })
      };
      function butterfly(g, x, y, u) { g.blit(FLY[u < 0.12 ? 0 : u < 0.24 ? 1 : u < 0.5 ? 2 : u < 0.75 ? 1 : 0], round(x) - 4, round(y) - 5); }
    }
  });
  /* ====================================================== 180 m: the blue whale
     The largest animal there has ever been, so it does not fit in the frame. Its skin is
     painted once, standing straight; a pose moves the columns of that picture up and
     down (the wave goes from the head to the fluke), drops the lower jaw and lets the
     throat's pleats out. The eye is drawn on top, and it looks at him all the way past.
     The click: it takes a mouthful, and winks; when its head has already left the frame,
     one great beat of the tail. */
  const WL = 344, WT = curve([[0, 1], [0.012, 3.5], [0.05, 7], [0.1, 11], [0.142, 14.5], [0.158, 17], [0.18, 16.6], [0.24, 19.4], [0.34, 23], [0.45, 24.6], [0.56, 22.6], [0.68, 17.4], [0.8, 11], [0.9, 6.8], [1, 4.4]]);
  const WB = curve([[0, 1], [0.01, 5], [0.04, 9.6], [0.1, 14.6], [0.2, 21], [0.3, 25.4], [0.42, 27], [0.52, 25.6], [0.63, 19.6], [0.75, 12.4], [0.87, 6.8], [0.95, 4.6], [1, 3.8]]);
  const WM = curve([[0, 0.5], [0.06, 1.2], [0.11, 2.6], [0.15, 5], [0.18, 8.6], [0.2, 13.5], [0.207, 16]]), JAW = 0.207, PLEATS = 0.57;
  /** where the skin of the back ends and the pleats begin: along the mouth, then under the fin */
  const EDGE = q => (q < JAW ? WM(q) : lerp(16, 9, smooth(JAW, 0.46, q)) + 14 * smooth(0.5, PLEATS + 0.03, q));
  const FLUKE = { from: 0.28, lead: curve([[0, 0], [0.15, 0.07], [0.5, 0.3], [0.8, 0.52], [1, 0.72]]), trail: curve([[0, 0.48], [0.05, 0.58], [0.3, 0.64], [0.6, 0.67], [0.9, 0.74], [1, 0.77]]) }, FINW = curve([[0, 4.6], [0.25, 6], [0.6, 4.6], [0.85, 2.6], [1, 0.8]]);
  let HIDE = null;
  /** its skin, once: WL columns; the row BASE is its middle line */
  const BASE = 32, HT = 64;
  function hide() {
    if (HIDE) return HIDE;
    const s = new Uint32Array(WL * HT);
    for (let x = 0; x < WL; x++) {
      const q = (x + 0.5) / WL, T = WT(q), B = WB(q), edge = EDGE(q);
      for (let y = -Math.ceil(T); y <= B; y++) {
        if (y < -T) continue;
        const v = y < 0 ? y / T : y / B, n = WA.vn(x / 13 + 3, y / 7 + 30) * 0.35 + WA.vn(x / 4.6 + 9, y / 2.7 + 50) * 0.65, up = -v; let c;
        if (y > edge && q < PLEATS + 0.02) {                                                       // the throat: long pleats that run together toward the chin
          const f = (y - edge) / (B - edge + 0.5), k = f * 9.5 - 0.2, g = k - floor(k), fade = smooth(PLEATS + 0.02, PLEATS - 0.1, q);
          c = g < 0.34 ? (fade > bay(x, y) ? SL[4] : SL[6]) : f > 0.86 ? SL[6] : f < 0.5 || n > 0.5 ? SL[8] : SL[7];
          if (q < 0.03 && f > 0.4) c = SL[6];
        } else {
          const m = n + up * 0.1 + (q < 0.2 ? -0.05 : 0);
          c = m > 0.71 ? SL[8] : m > 0.57 ? SL[7] : m > 0.33 ? SL[6] : SL[5];
          if (v > 0.62 && q >= PLEATS) c = m > 0.45 ? SL[8] : SL[7];
          if (v < -0.9 && q > 0.03) c = SL[8];
          if (q < 0.16 && v < -0.2 && y > -T + 3 && abs(y + T * 0.62) < 0.6) c = SL[5];              // the ridge along its flat head
        }
        s[(y + BASE) * WL + x] = c;
      }
    }
    return HIDE = s;
  }
  N.animal('blue', {
    from: 130, to: 235, at: 180, len: WL + 40, lane: 'cross', speed: 28, x: 0.5, big: true, side: 'top',
    make(api) {
      const PW = WL + 70, PH = 176, s = pad(PW, PH, 0, 78), fin = pad(120, 110, 60, 55), eat = deed(4.4), kick = deed(2.4), st = { side: 1, y: undefined }, X0 = 56, NOSE = X0 + WL, off = new Int16Array(WL), jd = new Int16Array(WL), bot = new Float32Array(WL), HX = -WL / 2 - 8;
      s.ax = X0 + WL / 2; const PER = 6;
      let k = 0.6, key = -1, open = 0, pouch = 0, blink = 0, lx = 0, ly = 0, ex = 0, ey = 0, mx = 0, my = 0, crill = [];
      const jet = breath(40);
      /** a blade of the fluke or a fin, long and hooked, with its own ink line */
      function limb(x, y, len, a0, a1, w, C) { wipe(fin); blade(fin, 60, 55, len, a0, a1, w, C); line(fin); paste(s, fin, round(x) - 60, round(y) - 55); }
      function pose() {
        const S = hide(), b = s.buf, ph = k * TAU / PER, Y = 78, u = eat.held ? 1.3 : eat.t, bt = beaten(kick.t), calm = 1 - 0.7 * abs(bt);
        wipe(s);
        for (let x = 0; x < WL; x++) { const q = x / WL; off[x] = round(Math.pow(q, 2.1) * (15 * calm * sin(ph - q * 2.3) + (kick.t < 0 ? 0 : 27 * beaten(kick.t - 0.4 * q + 0.1))) - 1.6 * (1 - q) * sin(ph + 0.4)); jd[x] = q < JAW ? round(open * 34 * Math.pow(1 - q / JAW, 0.8)) : 0; bot[x] = 1 + pouch * 1.25 * Math.pow(max(0, sin(clamp((q - 0.005) / 0.52, 0, 1) * PI)), 1.1); }
        const t0 = off[WL - 1], ts = atan2(off[WL - 1] - off[WL - 13], 12), pitch = 0.36 * calm * sin(ph - 3.1) + 0.26 * (beaten(kick.t - 0.3) - beaten(kick.t - 0.6)), lag = 3 * sin(ph - 4);
        /* what is behind the body: the far blade of the fluke, the far fin */
        wipe(fin); fluke(fin, 66, 55, PI - ts + pitch, 48, -1, lag, FLUKE, [SL[2], SL[3], SL[4], SL[6]]); line(fin); paste(s, fin, X0 + 6 - 66, Y + t0 - 56);
        const fx = 0.3, sway = 0.12 * sin(ph * 0.5 + 1) + open * 0.35 + 0.55 * bt;
        limb(NOSE - fx * WL + 12, Y + off[round(fx * WL)] + 17, 32, PI - 0.9 - sway, PI - 0.45 - sway, q => FINW(q) * 0.8, [SL[3], SL[4], SL[5]]);
        /* the body, column by column */
        for (let x = 0; x < WL; x++) {
          const q = (x + 0.5) / WL, X = NOSE - 1 - x, o = off[x], T = Math.ceil(WT(q)), B = WB(q), m = min(floor(B), round(EDGE(q))), d = jd[x], z = bot[x];
          for (let y = -T; y <= m; y++) { const c = S[(y + BASE) * WL + x]; if (c) b[(Y + o + y) * PW + X] = c; }
          if (d > 0) for (let y = m + 1; y <= m + d; y++) { const j = y - m; if (x < 26 * open * sin(min(1, (j + 1) / (d + 2)) * PI)) continue; const comb = min(d * 0.62, 14 - 8 * abs(q / JAW - 0.55)); b[(Y + o + y) * PW + X] = j < comb ? (x % 3 === 0 ? PL[4] : j > comb - 2 ? PL[6] : PL[7]) : y > m + d - 3 ? RO[1] : j < comb + 3 ? DEEP : RO[0]; }
          const H = B - m, e = floor(H * z);
          for (let y = 1; y <= e; y++) { const c = S[(m + min(floor(B) - m, Math.ceil(y / z)) + BASE) * WL + x]; if (c) b[(Y + o + m + d + y) * PW + X] = c; }
        }
        /* the small fin, far back */
        const dq = round(0.765 * WL), dx = NOSE - dq, dy = Y + off[dq] - round(WT(0.765)); for (let j = 0; j < 7; j++) for (let i = 0; i < 11 - j * 1.5; i++) put(s, dx - 3 - j * 0.9 + i - (j > 4 ? 1 : 0) - 2, dy - j, j > 4 ? SL[6] : i > 8 - j * 1.5 ? SL[7] : SL[5]);
        mark(s, X0, 0, NOSE, PH - 1); s.y0 = max(0, Y - 26 - 17); s.y1 = min(PH - 1, Y + 100); line(s);
        /* the line of the mouth, and the lip's pale edge over it */
        for (let x = 2; x < JAW * WL; x++) { const q = x / WL, X = NOSE - 1 - x, y = Y + off[x] + round(WM(q)); if (jd[x] < 1) put(s, X, y + 1, INK); put(s, X, y, x % 7 ? SL[8] : SL[7]); }
        /* the near blade of the fluke, the near fin */
        wipe(fin); fluke(fin, 66, 55, PI - ts + pitch, 48, 1, lag, FLUKE, [SL[3], SL[4], SL[5], SL[8]]); line(fin); paste(s, fin, X0 + 6 - 66, Y + t0 - 54, SL[3]);
        limb(NOSE - (fx + 0.02) * WL, Y + off[round(fx * WL)] + 15, 46, PI - 0.78 - sway, PI - 0.24 - sway, FINW, [SL[4], SL[5], SL[7]]);
        /* the eye */
        const eq = 0.196, exx = NOSE - round(eq * WL), eyy = Y + off[round(eq * WL)] + 2; ex = exx - s.ax; ey = eyy - s.ay; mx = NOSE - 26 - s.ax; my = off[20] + 4;
        const wink = blink > 0 || (u > 2.5 && u < 2.95) || (u > 0.9 && u < 1.5 && !eat.held), wide = u >= 0 && u < 0.6;
        stamp(s, exx - 6, eyy - 5, ['..ssssssss..', '.s........s.', 's..........s', '............', '............', '............', '............', '............', '.s........s.', '..ssssssss..'], { s: SL[4] });
        stamp(s, exx - 5, eyy - 4, ['..llllll..', '.llllllll.', 'llllllllll', 'llllllllll', 'llllllllll', '.llllllll.', '..llllll..'], { l: SL[7] });
        if (wink) stamp(s, exx - 4, eyy - 1, ['i......i', '.iiiiii.'], { i: DEEP });
        else {
          stamp(s, exx - 4, eyy - 3, wide ? ['..iiii..', '.iwwwwi.', 'iwwwwwwi', 'iwwwwwwi', '.iwwwwi.', '..iiii..'] : ['..iiiii.', '.iwwwwwi', 'iwwwwwwi', '.iwwwwi.', '..iiii..'], { i: DEEP, w: WHITE });
          const gx = round(clamp(lx, -1, 1) * 1.6), gy = round(clamp(ly, -1, 1)); stamp(s, exx - 2 + gx, eyy - 2 + min(0, gy), ['iii.', 'iiii', 'iiii', '.ii.'], { i: DEEP }); put(s, exx - 1 + gx, eyy - 2 + min(0, gy), WHITE); put(s, exx + gx, eyy - 2 + min(0, gy), WHITE);
        }
      }
      const rest = () => (V6.motion ? 0 : -max(0, ex - api.W / 2 + 37) * api.dir);      // with motion off it stands where its eye is in the frame, on a narrow one too
      const vx = () => rest() - api.sub.x;                                    // its middle, from the middle of the frame
      let seen = true;
      pose();
      return {
        update(dt, t, near) {
          giveWay(api, st, 51, api.lo.fh < 110 ? 0 : max(0, 20 - abs(api.sub.y + 68)), 31, 16, 0.9, dt);      // a little lower while the narwhal passes low under him
          if (!V6.motion) { k = 0.9; blink = 0; open = eat.held ? 1 : 0; pouch = eat.held ? 0.7 : 0; lx = 0.3; ly = -1; crill = []; const q = eat.held ? 2 : 1; if (q !== key) { key = q; pose(); } return; }
          k += dt; eat.step(dt); kick.step(dt); jet.step(dt, -400); const u = eat.t, D = api.dir;
          if (kick.t > 0.55 && kick.t < 1.4) for (let i = 0; i < 2; i++) { const h = floor(k * 30) * 2 + i; jet.add(-(WL / 2 + 8 + 26 * hash(h, 1, 5)) * D, st.y + off[WL - 1] + 26 * (hash(h, 2, 5) - 0.5), hash(h, 3, 5) * 3 | 0, -26 * hash(h, 4, 5) * D); }
          open = u < 0 ? approach(open, 0, 8, dt) : smooth(0.35, 0.95, u) * (1 - smooth(1.3, 1.75, u));
          pouch = u < 0 ? approach(pouch, 0, 1.2, dt) : smooth(0.6, 1.55, u) * (1 - 0.92 * smooth(1.95, 4.2, u));
          const gx = (api.sub.x - ex * D) * D, gy = api.sub.y - st.y - ey, d = hypot(gx, gy) || 1; lx = approach(lx, near > 0 ? gx / d * 1.3 : 0.6, 3, dt); ly = approach(ly, near > 0 ? gy / d * 1.4 : 0, 3, dt);
          blink -= dt; if (blink < -4 - 2 * hash(floor(k), 6, 4)) blink = 0.32;
          for (let i = crill.length - 1; i >= 0; i--) { const e = crill[i]; const pull = smooth(0.7, 1.3, u); e.x += (-9 - pull * 175) * dt; e.y = approach(e.y, e.ty * (1 - pull * 0.4) + 11, 3, dt); if (e.x < mx - 12 || u < 0 || u > 1.6) crill.splice(i, 1); }
          if (u > 1.85 && u < 3.2 && hash(floor(k * 30), 3, 3) > 0.25) { const q = 0.04 + 0.13 * hash(floor(k * 30), 4, 3), x = (WL / 2 - q * WL) * D; jet.add(x, st.y + off[round(q * WL)] + WM(q) + 2, hash(floor(k * 30), 5, 3) * 3 | 0, (20 + 30 * hash(floor(k * 30), 6, 3)) * D); }
          const q = floor(k * (eat.t >= 0 || kick.t >= 0 ? 20 : 11)); if (q !== key && seen) { key = q; pose(); }
        },
        draw(g, x, y) {
          if (!(seen = shown(g, y + st.y, 60, 110))) return;
          const D = api.dir, only = SECOND(g, clamp(x, 0, g.W - 1), clamp(y, 0, g.H - 1)); const r = round(rest()); x += r;
          const Y = y + round(st.y);
          if (!only) for (const e of crill) { const X = round(x + e.x * D), yy = round(Y + e.y); g.p(X, yy, RO[3]); g.p(X - D, yy, RO[3]); g.p(X - D * 2, yy, RO[2]); g.p(X - D * 3, yy + (floor(k * 9 + e.y) & 1), RO[2]); g.p(X, yy - 1, DEEP); }
          show(g, s, x, Y, D);
          if (!only) { api.lit(ex * D + r, ey + st.y, 46, 0.3); jet.draw(g, x, y); }
        },
        box() {
          const x = vx(), nose = WL / 2, tail = WL / 2 + 32, q = within(api, x - (api.dir > 0 ? tail : nose), x + (api.dir > 0 ? nose : tail), -api.sub.x); if (!q) return NOWHERE;
          const a = q.x - api.sub.x - q.w / 2, b = a + q.w; const beat = kick.t < 0 ? 0 : 14; let y0 = st.y - 27 - beat, y1 = st.y + 30 + pouch * 26 + beat;
          if (a < 23 && b > -23) { const t = api.sub.y; if (t < st.y && t + 20 > y0) y0 = t + 20; else if (t >= st.y && t - 20 < y1) y1 = max(y0 + 14, t - 20); }      // what shows of him stays his
          return { x: q.x, y: round((y0 + y1) / 2), w: q.w, h: round(y1 - y0) };
        },
        act() {
          if (V6.motion && ((eat.t >= 0 && eat.t < 3.4) || (kick.t >= 0 && kick.t < 1.8))) return;
          if (V6.motion && abs(vx() + ex * api.dir) > api.W / 2 - 6) { kick.go(); key = -1; api.play('animal.blue'); return; }      // its eye and mouth are out of the frame: it answers with its tail and its fins
          eat.go(); crill = []; if (V6.motion) for (let i = 0; i < 34; i++) crill.push({ x: WL / 2 + 6 + 62 * hash(i, 1, 98), y: 0, ty: (hash(i, 2, 98) - 0.4) * 44 }); for (const e of crill) e.y = e.ty + 11; key = -1; api.play('animal.blue');
        },
        _st: () => ({ k, u: eat.t, kick: kick.t, open, pouch, y: st.y })
      };
    }
  });
})();
