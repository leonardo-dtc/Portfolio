'use strict';
/* v6 · micro-travel.js: the ways between the places of the microscope, a film for
   each (round eight).

   Down (micro.scope, micro.in, micro.deep)
     lab>slide         2.0 s   over the microscope and into the eyepiece: the room goes behind a black
                               ring, a blink, the field comes up in blocks, one turn of the focus too far, sharp
     slide>cell        1.8     onto a floor of round heads; they give way, and the cut edge runs out until it is the cell's own
     cell>nucleus      1.8     the violet skin and its gates; one of them opens, eight parts and a mesh, two rings deep
     cell>ribosome     1.8     sheet behind sheet of the rough ER; they part like curtains
     cell>golgi        1.8     we lie over on our side and go in between two sacs of the stack
     cell>mito         1.8     two skins, then round its folds, left, right, left
     cell>membrane     1.8     no way in: we turn until the edge lies flat, and it is two rows of heads
     cell>lysosome     1.8     it swallows us; dark; then its water rises round him
     cell>skeleton     1.9     down the inside of a microtubule, thirteen strands round nothing
     cell>division     1.9     the lamp goes out; one centre shoots out its fibres, and is two
     slide>division    1.9     the dyes of the round cell go out one by one, and come on again, one by one, in the place itself
     nucleus>dna       1.8     the spools drop off, the thread draws straight and is the helix of the next place
     dna>atom          3.0     up to the gray ball, past letters and atoms, and it is only a haze of points; then quiet
     mito>water        1.7     no skin to go through: the one molecule comes nearer until it is the place, on one scale all the way
     water>proton      2.0     the same into one of its hydrogens
     (and both the other way, 1.4)
   Sideways (micro.follow)
     nucleus>ribosome  2.0     after the messenger, out through a gate, along the ER, to where it lies in the ribosome
     ribosome>golgi    2.0     on top of the bubble, and dynein carries it to the end of its track
   Up and home (micro.out, micro.home)
     slide>lab, *>lab  1.4     out of the eyepiece
     *>(any place)     1.4     up: the place draws together in its own skin and is that part of the larger one again.
                               The same key takes the jumps (Back, an address): down in a skin, or by the eyepiece
     *>pond            1.5     Home: the place closes round him until it is only his drop, and that falls onto the pond
     atom>pond         4.2     Home from the last place: the atom draws together to a point, all he has seen goes by
                               the other way, the smallest first; then snow, and the drop bursts where he stands

   Three things hold them together. He goes along in his drop, always the same size:
   the films ask the place for a picture without him, carry him, and hand him over
   where the next place has him (begin, ride). The two lenses at the upper left stay
   where they are and change their pictures (glass); the lower one closes on the way
   into a side room and opens on the way back. And what comes near comes up in blocks
   that get finer (look): out of focus, in pixels.

   A film draws one frame at a time from u and nothing else that lasts, but for what
   it keeps in F.S; main.js (filmPlan) has the contract. No film with motion off.
   To add one: film('from>to', { ms, open, sound, draw(g, u, F) }). It lands on the place
   by itself if the last tenth leaves g empty.

   Timing seg soft out over expo blocks   Pictures look hold behind disc stamp   Lines loop rimLine
   spans pour   Crowds swarm rush   Sideways lane strip along past drift
*/
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.micro || !V6.micro.film || !V6.micro.art || !V6.micro.me) return;
  const N = V6.micro, A = N.art, { TONE, HUE, PART, INK, WHITE, TAU, ramp } = A;
  const { clamp, lerp, hash, rng, col } = V6, P = V6.PAL, PI = Math.PI;
  const SL = P.slate, PL = P.plum, FL = P.flame, TP = P.topic, LN = P.ladder.night, LY = P.ladder.day;
  const B16 = Float32Array.from(V6.BAYER, v => v / 16), at4 = (x, y) => B16[(x & 3) | ((y & 3) << 2)];

  /* --------------------------------------------------------------- timing */
  const seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
  const soft = k => k * k * (3 - 2 * k);
  const out = (k, p) => 1 - Math.pow(1 - k, p || 3);
  const wind = (k, s) => k * k * ((s + 1) * k - s);                     // a step back first, then away
  const over = (k, s) => { k -= 1; return k * k * ((s + 1) * k + s) + 1; };   // a little past it, and back
  const expo = (a, b, k) => a * Math.pow(b / a, k);
  const hump = (u, a, b) => Math.sin(PI * seg(u, a, b));
  const mix = (p, q, k) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k) });
  const mid = r => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  /** the size of the blocks at u: list = [[from u, px], ...] */
  const blocks = (u, list) => { let q = list[0][1]; for (const s of list) if (u >= s[0]) q = s[1]; return q; };

  /* ---------------------------------------------------------------- noise */
  const LAT = (function () { const a = new Float32Array(1024); for (let i = 0; i < 1024; i++) a[i] = hash(i & 31, i >> 5, 23); return a; })();
  /** smooth noise 0..1 that repeats every 32 */
  function vn(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = xi & 31, b = (xi + 1) & 31, c = (yi & 31) << 5, d = ((yi + 1) & 31) << 5, p = LAT[c | a], q = LAT[d | a], m = p + (LAT[c | b] - p) * sx;
    return m + (q + (LAT[d | b] - q) * sx - m) * sy;
  }
  /** an order in which pixels come clear, 0..1: like mist, thinner in one place than in another */
  function mist(x, y) { const n = (vn(x / 34, y / 20) * 0.6 + vn(x / 13 + 7, y / 9 + 3) * 0.4 - 0.5) * 1.9 + 0.5; return (n < 0 ? 0 : n > 0.999 ? 0.999 : n) * 0.42 + at4(x, y) * 0.58; }
  /** atan2(y, x) in turns, -0.5..0.5, near enough */
  function turn(y, x) {
    const ax = x < 0 ? -x : x, ay = y < 0 ? -y : y, big = ax > ay, q = big ? ay / (ax || 1e-9) : ax / (ay || 1e-9);
    let a = q * (0.125 + 0.04345 * (1 - q));
    if (!big) a = 0.25 - a;
    if (x < 0) a = 0.5 - a;
    return y < 0 ? -a : a;
  }

  /* ------------------------------------------------------------- pictures */
  const PADS = {}, pad = (n, W, H) => { const s = PADS[n]; return s && s.W === W && s.H === H ? s : (PADS[n] = new V6.Surface(W, H)); };
  const XA = new Int32Array(4096), XB = new Int32Array(4096), XC = new Int32Array(4096), XE = new Int32Array(4096);
  /** where a picture z times its size may stand, its point p (of n) at v: never so that its own edge comes into the frame.
      Past the edge there is only its mirror image, and everybody sees that. (A new place that comes nearer in the whole
      frame is smaller than it at first: it reaches the edges while its blocks are still too large to be read) */
  const hold = (v, p, z, n) => (z >= 1 ? clamp(v, n - (n - p) * z, p * z) : v);
  const fold = (d, n) => { d = Math.floor(d) % (n * 2); if (d < 0) d += n * 2; return d < n ? d : n * 2 - 1 - d; };
  /** src through a glass that is out of focus: z times larger, its point (fx, fy) at (tx, ty), in blocks of q px. Past
      its edge it goes on mirrored, or is `none`. A block takes the colour that most of it has */
  function look(b, src, W, H, z, fx, fy, tx, ty, q, none) {
    q = Math.max(1, Math.round(q)); tx = Math.round(tx); ty = Math.round(ty);
    if (z === 1 && q === 1 && Math.round(fx) === tx && Math.round(fy) === ty) { b.set(src); return; }
    const iz = 1 / z, d = q * 0.31, open = none !== undefined;
    let n = 0;
    for (let x = 0; x < W;) {
      const k = Math.floor((x - tx) / q), m = (k + 0.5) * q, e = Math.min(W, tx + (k + 1) * q);
      XA[n] = put(fx + m * iz, W, open); if (q > 2) { XB[n] = put(fx + (m - d) * iz, W, open); XC[n] = put(fx + (m + d) * iz, W, open); } XE.fill(n, x, e); n++; x = e;
    }
    for (let y = 0; y < H;) {
      const k = Math.floor((y - ty) / q), m = (k + 0.5) * q, e = Math.min(H, ty + (k + 1) * q), o = y * W, r = put(fy + m * iz, H, open);
      if (r < 0) b.fill(none, o, o + W);
      else if (q < 2 && !open) row1(b, src, o, r * W, W);
      else { if (q > 2) row3(src, r * W, put(fy + (m - d) * iz, H, open) * W, put(fy + (m + d) * iz, H, open) * W, n, none); else row2(src, r * W, n, none); rowOut(b, o, W); }
      for (let j = y + 1; j < e; j++) b.copyWithin(j * W, o, o + W);
      y = e;
    }
  }
  /* its rows, each a function of its own with one plain loop: with a loop of a few steps inside the large one Chrome's
     compiler now and then got stuck going in and out of it, and a frame took more than a second */
  const put = (v, n, open) => { v = Math.floor(v); return v >= 0 && v < n ? v : open ? -1 : fold(v, n); };
  const HUES = new Uint32Array(4096);
  function row1(b, src, o, r, W) { for (let x = 0; x < W; x++) b[o + x] = src[r + XA[x]]; }
  function row2(src, r, n, none) { for (let i = 0; i < n; i++) HUES[i] = XA[i] < 0 ? none : src[r + XA[i]]; }
  function row3(src, r, r1, r2, n, none) {
    for (let i = 0; i < n; i++) {
      const xa = XA[i]; if (xa < 0) { HUES[i] = none; continue; }
      const c = src[r + xa], xb = XB[i], xc = XC[i], c1 = xb < 0 || r1 < 0 ? c : src[r1 + xb], c2 = xc < 0 || r1 < 0 ? c : src[r1 + xc], c3 = xb < 0 || r2 < 0 ? c : src[r2 + xb], c4 = xc < 0 || r2 < 0 ? c : src[r2 + xc];
      HUES[i] = c1 === c2 || c1 === c3 || c1 === c4 ? c1 : c2 === c3 || c2 === c4 ? c2 : c3 === c4 ? c3 : c;
    }
  }
  function rowOut(b, o, W) { for (let x = 0; x < W; x++) b[o + x] = HUES[XE[x]]; }
  /** src seen through an opening round (x, y), rx by ry px to each side: always just as large as what of the opening is in the
      frame. So it stands still while that is all of the frame, and its edges are never seen (hold) */
  function behind(b, src, W, H, x, y, rx, ry, q) {
    const x0 = Math.max(0, x - rx), x1 = Math.min(W, x + rx), y0 = Math.max(0, y - ry), y1 = Math.min(H, y + ry), z = clamp(Math.max((x1 - x0) / W, (y1 - y0) / H), 0.04, 1);
    look(b, src, W, H, z, W / 2, H / 2, clamp(x, x1 - W / 2 * z, x0 + W / 2 * z), clamp(y, y1 - H / 2 * z, y0 + H / 2 * z), q);
  }
  /** what lies in a circle shows src, or (src null) the new place itself */
  function disc(g, src, cx, cy, r) {
    const W = g.W, H = g.H, b = g.buf, rr = r * r + r * 0.7;
    for (let y = Math.max(0, Math.ceil(cy - r - 1)), y1 = Math.min(H - 1, Math.floor(cy + r + 1)); y <= y1; y++) {
      const dy = y - cy, w = rr - dy * dy; if (w < 0) continue;
      const hw = Math.sqrt(w), x0 = Math.max(0, Math.ceil(cx - hw)), x1 = Math.min(W, Math.floor(cx + hw) + 1), o = y * W;
      if (x1 <= x0) continue;
      if (src) b.set(src.subarray(o + x0, o + x1), o + x0); else b.fill(0, o + x0, o + x1);
    }
  }
  /** k of the film's pixels go, and the place shows: like mist */
  function clear(g, k) { if (k <= 0) return; const b = g.buf, W = g.W; if (k >= 1) { b.fill(0); return; } for (let y = 0, i = 0; y < g.H; y++) for (let x = 0; x < W; x++, i++) if (b[i] && mist(x, y) < k) b[i] = 0; }
  /** a sprite k times its size, k up to 2 or so, its middle at (x, y) */
  function stamp(g, s, x, y, k, C) {
    if (Math.abs(k - 1) < 0.02) { g.spr(s, Math.round(x), Math.round(y), C ? { col: C } : undefined); return; }
    const w = Math.max(1, Math.round(s.W * k)), h = Math.max(1, Math.round(s.H * k)), X = Math.round(x - s.ax * k), Y = Math.round(y - s.ay * k), b = g.buf, W = g.W;
    for (let j = Math.max(0, -Y), j1 = Math.min(h, g.H - Y); j < j1; j++) { const r = Math.min(s.H - 1, ((j + 0.5) / k) | 0) * s.W, o = (Y + j) * W + X; for (let i = Math.max(0, -X), i1 = Math.min(w, W - X); i < i1; i++) { const c = s.buf[r + Math.min(s.W - 1, ((i + 0.5) / k) | 0)]; if (c) b[o + i] = C || c; } }
  }

  /* ------------------------------------------------------- he, and his glass
     His drop keeps its size while everything else grows: it is the ruler (and the
     one thing a dive has in common with the last). So the films carry him: they ask
     the places for a picture without him (and without the lenses), draw him on his way
     themselves, and hand him over where the place he comes to has him. For that
     both are made through here; a place that makes its own keeps its own. */
  let BLIND = false, RIDE = null, HIM = null, GLASS = null;
  const me0 = N.me, way0 = A.way, filming = () => !!(V6.ui && V6.ui.filming && V6.ui.filming());
  const veiled = k => BLIND || !!(RIDE && RIDE[k] && filming());
  N.me = o => { const M = me0(o), d = M.draw; M.draw = (g, q) => { if (!M.hidden) HIM = M; if (!veiled('him')) d(g, q); }; return M; };
  A.way = (api, o) => { const Z = way0(api, o), d = Z.draw; Z.draw = (g, t) => { GLASS = Z; if (!veiled('glass')) d(g, t); else Z.seat(); }; return Z; };

  const shell = () => { const s = V6.instance ? V6.instance('micro') : null; return s && s._cur ? s : null; };
  const inst = id => { const s = shell(), r = s && s._insts && s._insts[id]; return r ? r.inst : null; };
  const upOf = id => { const d = N._defs[id]; return (d && d.up) || 'slide'; }, downOf = id => (id !== 'atom' && A.DOWN[id]) || null;      // the atom is the last one down
  /** the first frame of a film: the picture he leaves (S.old), without him and the lens where the place can be drawn again */
  function begin(F) {
    const S = F.S, { W, H } = F, s = shell(), c = s && s._cur(), last = RIDE;
    RIDE = S; S.him = S.glass = null; S.old = F.old; S.c = { x: W >> 1, y: H >> 1 }; S.far = Math.hypot(W, H) / 2 + 2;
    if (!c || c.id !== F.from || !c.inst || !c.inst.frame || V6.stage.W !== W || V6.stage.H !== H) { takeOver(S, last, W, H); return; }
    const q = new V6.Surface(W, H); let him = null, glass = null;
    HIM = GLASS = null; BLIND = true;
    try { c.inst.frame(q, V6.t, 0); him = HIM; glass = GLASS; } catch (e) { return; } finally { BLIND = false; HIM = null; }
    let n = 0, no = 0;                                                      // is it the picture on screen? (one film may have cut another short)
    for (let i = 7; i < q.buf.length; i += 37) { const x = i % W, y = (i / W) | 0; if (him && Math.hypot(x - him.x, y - him.y) < 24 || glass && !glass.clear(x, y, 6)) continue; n++; if ((q.buf[i] | 0) !== (F.old[i] | 0)) no++; }
    if (no > n * 0.35) { takeOver(S, last, W, H); return; }
    S.old = q.buf;
    if (him) S.him = { x: him.x, y: him.y, f: him.facing };
    if (glass) S.glass = { x: glass.x, y: glass.y, y2: glass.y2, r: glass.r };
  }
  /** a film that cuts another short: he and the lens are in its last picture, so they are taken over from where it had them,
      and what lies round them closes over the two spots (or he would be in the film twice, once of them a giant) */
  function takeOver(S, last, W, H) {
    if (!last || !(V6.frameCount - last.at < 8)) return;
    const him = last.him || last.last, L = last.glass || last.pane; S.old = Uint32Array.from(S.old);
    if (him && last.n) { S.him = { x: last.n.x, y: last.n.y, f: ME ? ME.facing : him.f }; heal(S.old, W, H, last.n.x, last.n.y, 19); }
    if (L) { S.glass = { x: L.x, y: L.y, y2: L.y2, r: L.r }; for (const y of [L.y, L.y2]) heal(S.old, W, H, L.x, y, L.r + 5); }
  }
  function heal(b, W, H, cx, cy, R) {
    cx = Math.round(cx); cy = Math.round(cy);
    for (let y = Math.max(0, cy - R); y <= Math.min(H - 1, cy + R); y++) for (let x = Math.max(0, cx - R); x <= Math.min(W - 1, cx + R); x++) {
      const r = Math.hypot(x - cx, y - cy); if (r > R) continue;
      const k = r < 1 ? 0 : (2 * R + 1 - r) / r; b[y * W + x] = b[fold(Math.round(cy + (r < 1 ? 2 * R : (y - cy) * k)), H) * W + fold(Math.round(cx + (x - cx) * k), W)];
    }
  }
  let ME = null;
  /** him on his way, always the same size. o = { by(u): where he is in the middle of it, a: [u0, u1] he leaves, b: [u2, u3] he
      arrives, pose, end: the u from which the place has him again } */
  function ride(g, u, F, o) {
    const S = F.S, end = o.end || 0.95; if (!S.him && !S.last) return;
    if (u >= end) { if (S.him) { S.last = { x: S.him.x, y: S.him.y, f: S.him.f, n: 3 }; S.him = null; } if (S.last.n-- <= 0) { S.last = null; return; } }      // the place has him again: ours goes a moment later, so there is no picture without him
    if (!ME) ME = me0({ R: 16 });
    const L = ME.L, a = 'mi-' + (u > (o.b[0] + o.b[1]) / 2 ? 'float' : o.pose || 'ride');
    let p = mix(S.him || S.last, o.by(u), soft(seg(u, o.a[0], o.a[1]))); const n = S.n || (S.n = { x: p.x, y: p.y });
    if (HIM) p = mix(p, HIM, soft(seg(u, o.b[0], o.b[1])));
    if (F.dt > 0) { const k = 1 - Math.exp(-10 * F.dt); ME.vx = lerp(ME.vx, (p.x - n.x) / F.dt, k); ME.vy = lerp(ME.vy, (p.y - n.y) / F.dt, k); } else { ME.vx = ME.vy = 0; ME.facing = (S.him || S.last).f; }
    n.x = p.x; n.y = p.y; ME.x = p.x; ME.y = p.y; ME.hidden = false;
    if (Math.abs(ME.vx) > 20) ME.facing = ME.vx; if (HIM && u > o.b[1] - 0.02) ME.facing = HIM.facing;
    if (L.action !== a) L.set(a);
    L.update(F.dt, V6.t); ME.draw(g);
  }
  /** the lenses stay where they are; at uk each takes in the place that is above, or below, the new one. The lower one
      opens or closes there where only one of the two places has it */
  function glass(g, u, F, uk) {
    const S = F.S; let L = S.glass || S.pane; if (!L) return;
    if (u >= 0.95) { if (S.glass) { S.pane = L; S.glass = null; S.wait = 3; } if (S.wait-- <= 0) { S.pane = null; return; } }
    const a = downOf(F.from), b = downOf(F.to), k = clamp((u - uk) / 0.09 + 0.5, 0, 1);
    if (a && b) A.arm(g, L.x, L.y + L.r, L.y2 - L.r); else if (a || b) part2(g, L, a ? 1 - k : k, a || b);
    change(g, L, L.y, u, uk, upOf(F.from), upOf(F.to), -1); if (a && b) change(g, L, L.y2, u, uk, a, b, 1);
  }
  function change(g, L, Y, u, uk, a, b, sign) {
    const d = Math.abs(u - uk) / 0.045, r = L.r - 4;
    A.lens(g, L.x, Y, L.r, V6.t, false, u < uk ? a : b, sign);
    if (d < 1) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const q = Math.hypot(x, y); if (q <= r + 0.3 && q > r * d && Math.hypot(x - L.r * 0.74, y - L.r * 0.74) > 5.5) g.p(L.x + x, Y + y, q < r * d + 1.4 ? HUE.ice[3] : LN[0]); }
  }
  /** the lower lens and its arm, k of it: it comes out from behind the upper one */
  function part2(g, L, k, pic) { if (k <= 0) return; const y = Math.round(lerp(L.y, L.y2, soft(k))); if (y - L.r > L.y) A.arm(g, L.x, L.y + L.r, y - L.r); A.lens(g, L.x, y, L.r, V6.t, false, pic, 1); }

  /* --------------------------------------------------------- what rushes by */
  const SIZE = [1, 1.5, 2, 3, 4, 5.5, 7.5, 10, 13];
  /** a crowd in depth: n things round the way, sprites by size: kinds = [(i, seed) -> Surface of SIZE[i]] */
  function swarm(n, seed, kinds, o) {
    const R = rng(seed), it = []; o = o || {};
    for (let i = 0; i < n; i++) { const a = R() * TAU; it.push({ c: Math.cos(a), s: Math.sin(a), d: (o.near || 0.34) + R() * (o.wide || 1.2), z: (i + R() * 0.8) / n, r: (0.6 + R() * R() * 1.7) * (o.big || 1), k: kinds[(R() * kinds.length) | 0], v: 1 + ((R() * 3) | 0) }); }
    return it;
  }
  /** flown D of its depths (it takes 1 for a thing to come from far off to past us), new ones come until D is `last` */
  function rush(g, it, D, cx, cy, reach, last) {
    const n = it.length, at = q => { const d = D + q.z, w = Math.floor(d); return w < 1 || w > last ? -1 : 1 - (d - w); };
    for (let b = 9; b >= 0; b--) for (let i = 0; i < n; i++) {                                                          // the far ones first, in ten steps
      const q = it[i], z = at(q); if (z < 0 || ((z * 10) | 0) !== b) continue;
      const f = 0.15 / (0.06 + z), R = q.d * reach * f, x = cx + q.c * R, y = cy + q.s * R, w = q.r * 6 * f; if (x < -16 || y < -16 || x > g.W + 16 || y > g.H + 16) continue;
      let k = 0; while (k < 8 && (SIZE[k] + SIZE[k + 1]) / 2 < w) k++;
      g.spr(q.k(k, q.v), Math.round(x), Math.round(y));
    }
  }
  const prot = R => (k, v) => A.protein(SIZE[k], v, R), bubble = (R, L) => (k, v) => (SIZE[k] < 2 ? A.protein(SIZE[k], v, R) : A.vesicle(Math.max(2, Math.round(SIZE[k])), { ramp: R, load: L, seed: v }));
  const grain = (kind, i) => k => A.molecule(kind, k < 3 ? 0 : k < 7 ? 1 : 2, i);

  /* ---------------------------------------------------------------- walls */
  const CIRC = { n: 0, x: new Float32Array(9000), y: new Float32Array(9000), nx: new Float32Array(9000), ny: new Float32Array(9000), len: 0, step: 0.5, closed: true };
  /** a closed line for art.sheet and art.tube, made anew every frame without a new object: r(a) its radius, its normal outward */
  function loop(cx, cy, rx, ry, wave) {
    const C = CIRC, len = PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry))), n = clamp(Math.ceil(len * 2), 16, 8999); C.n = n; C.len = len; C.step = len / n;
    for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), w = wave ? wave(a) : 1; C.x[i] = cx + c * rx * w; C.y[i] = cy + s * ry * w; const nx = c * ry, ny = s * rx, l = Math.hypot(nx, ny) || 1; C.nx[i] = nx / l; C.ny[i] = ny / l; }
    return C;
  }

  /* a film of ours. What it needs is asked for before its first frame. And the first visit to a place builds it,
     which takes a moment, with the film's clock already running: that moment is made up for by 0.6, so nobody
     misses how it starts, and from there on picture and sound are together again */
  function film(key, def) {
    N.film(key, Object.assign({ open: 0.82 }, def, { draw(g, u, F) {
      const S = F.S; if (!S.c) begin(F); else if (S.late === undefined) S.late = u > 0.05 ? Math.min(u, 0.45) : 0;
      S.at = V6.frameCount; def.draw(g, S.late && u < 0.6 ? (u - S.late) * 0.6 / (0.6 - S.late) : u, F);
    } }));
  }

  /* ============================================== the microscope: in and out */
  /** how large the round field stands in the black, before it opens (or after it has closed) */
  const field = (W, H) => Math.round(Math.min(W * 0.41, H * 0.37));
  /** the inside of the eyepiece: black from r outward, with a lip of steel that has the light of the field on its far side */
  const BORE = ramp(SL[6], SL[4], P.deep, SL[1], SL[0], LN[0]);
  function tube(g, cx, cy, r) {
    const W = g.W, H = g.H, b = g.buf, r2 = Math.max(0, r) * Math.max(0, r);
    for (let y = 0; y < H; y++) {
      const dy = y - cy, o = y * W;
      for (let x = 0; x < W; x++) {
        const dx = x - cx, dd = dx * dx + dy * dy; if (dd < r2) continue;
        const d = Math.sqrt(dd), q = d - r, s = dx + dy, t = at4(x, y);
        b[o + x] = BORE[q < 1.2 ? (s > d * 0.5 ? 0 : s > -d * 0.4 ? 1 : 2) : q < 3 ? 2 : q < 9 ? (q - 3) / 7 + t < 0.9 && s > -d * 0.6 ? 3 : 4 : (q - 9) / 26 + t < 1 ? 4 : 5];
      }
    }
  }
  /** an eye that shuts: k 0 open, 1 shut, over a field of radius r */
  function lids(g, cx, cy, r, k) {
    if (k <= 0) return; const W = g.W, H = g.H, b = g.buf, C = ramp(LN[0], P.deep, PL[1]), w = r * 1.5, h = r * 1.25 * (1 - k);
    for (let x = Math.max(0, Math.floor(cx - r - 2)), x1 = Math.min(W, cx + r + 3); x < x1; x++) {
      const e = (x - cx) / w, o = k >= 1 ? -1 : h * (1 - e * e), up = Math.round(cy - o - r * 0.06 * (1 - k)), low = Math.round(cy + o * 0.8 + r * 0.1 * k);
      for (let y = Math.max(0, Math.floor(cy - r - 2)), y1 = Math.min(H, cy + r + 3); y < y1; y++) { if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > (r + 1.5) * (r + 1.5)) continue; if (y < up || y > low || k >= 1) b[y * W + x] = C[y === up - 1 || y === low + 1 ? 2 : y > up - 4 && y < low + 4 ? 1 : 0]; }
    }
    if (k < 1) for (let i = -8; i <= 8; i++) {                                                                   // the lashes, as everybody sees them down there
      const e = i / 9.5, x = cx + e * r * 1.02, y = cy - h * (1 - e * e / 2.2) - r * 0.06 * (1 - k), n = r * (0.16 + 0.05 * (i & 1)); if (Math.hypot(x - cx, y - cy) > r) continue;
      for (let j = 0; j < n; j++) g.p(Math.round(x + e * j * 0.8 + (i > 0 ? 1 : -1) * j * j * 0.012), Math.round(y + j * 0.9), C[0]);
    }
  }
  /** the focus wheel, half out of the black: its ribs go round by a; it lies flat below on a phone */
  const RIB = ramp(SL[0], SL[1], SL[2], SL[3], SL[4], SL[5], SL[6], SL[7]);
  function drum(g, x, y, R, w, a, flat) {
    for (let v = -R; v <= R; v++) {
      const s = Math.asin(v / (R + 0.5)), rib = (((s + a) / 0.24) % 1 + 1) % 1, lit = Math.cos(s + 0.7) * 4.6 + 1, k = clamp(Math.round(rib < 0.42 ? lit * 0.45 : lit + (rib < 0.62 ? 1.4 : 0)), 0, 7), e = Math.abs(v) > R - 2 ? 1 : 0;
      for (let u = e; u < w - e; u++) { const c = u < 2 + e || u > w - 3 - e ? RIB[clamp(Math.round(lit * 0.8), 1, 7)] : RIB[k]; if (flat) g.p(x + v, y + u, c); else g.p(x + u, y + v, c); }
    }
  }
  /** the coarse wheel, and the fine one on the same shaft */
  function wheel(g, x, y, R, w, a, b, flat) {
    x = Math.round(x); y = Math.round(y); const r = Math.round(R * 0.62), v = Math.round(w * 0.62), C = ramp(SL[1], SL[3], SL[5]);
    for (let i = -3; i <= 3; i++) if (flat) g.r(x + i, y - 9, 1, 9, C[i < -1 ? 2 : i < 2 ? 1 : 0]); else g.r(x - 9, y + i, 9, 1, C[i < -1 ? 2 : i < 2 ? 1 : 0]);
    drum(g, x, y, R, w, a, flat); if (flat) drum(g, x, y + w + 1, r, v, b, flat); else drum(g, x + w + 1, y, r, v, b, flat);
  }
  /** where it stands: beside the field, or under it */
  function atWheel(g, C, r, k, u) {
    if (k <= 0) return; const flat = g.H > g.W, R = Math.round(clamp(r * 0.44, 12, 34)), w = Math.round(R * 0.6), all = Math.round(w * 1.62) + 1, a = 1.5 * over(seg(u, 0.32, 0.45), 1), b = 3.2 * soft(seg(u, 0.46, 0.72));
    if (flat) wheel(g, C.x + r * 0.45, lerp(g.H + 12, C.y + r + 22, out(k)), R, w, a, b, true); else wheel(g, lerp(g.W + 12, Math.round(C.x + r + Math.max(14, (g.W / 2 - r - all) * 0.5)), out(k)), C.y + r * 0.24, R, w, a, b, false);
  }
  /* what the eye sees as the wheel goes round, in time with micro.scope: blurred, almost, past it, and there (1.42 s) */
  const NEAR = [[0, 14], [0.33, 11], [0.355, 8], [0.38, 5], [0.4, 3], [0.42, 5], [0.44, 7], [0.5, 6], [0.545, 5], [0.59, 4], [0.63, 3], [0.67, 2], [0.71, 1]];
  /** the round field he looks at: the slide says where its own is */
  const lit = () => { const i = inst('slide'); return i && i.rect ? i.rect('lab') : null; };
  const eye = (r, S, W, H) => (r && r.w > 60 ? { x: Math.round(r.x + r.w / 2), y: Math.round(r.y + r.h / 2), r: Math.round(r.w / 2), own: true } : { x: S.c.x, y: S.c.y, r: field(W, H) });
  const scopeIn = { ms: 2000, open: 0.76, sound: 'micro.scope', draw(g, u, F) {
    const { W, H, S } = F, C = eye(F.to === 'slide' ? lit() : null, S, W, H), r1 = C.r, p = F.rect ? mid(F.rect) : S.c, r0 = F.rect ? F.rect.w / 2 : 14; RIDE = null;
    if (u < 0.295) {
      /* the round picture comes to meet us, and the eyepiece shuts the room out */
      const k = seg(u, 0, 0.27), e = k * k * (2.2 - 1.2 * k), r = expo(r0, r1, e), q = mix(p, C, soft(k));
      look(g.buf, S.old, W, H, r / r0, p.x, p.y, q.x, q.y, 1);
      tube(g, q.x, q.y, lerp((S.far + 30) * 1.2, r + 1, soft(seg(u, 0, 0.24))));
      lids(g, q.x, q.y, r1, seg(u, 0.245, 0.29));
      atWheel(g, C, r1, seg(u, 0.25, 0.36), u);
      return;
    }
    /* the light comes up in blocks; one turn of the wheel goes too far, the fine one has it */
    const q = blocks(u, NEAR), gone = seg(u, 0.78, 0.95);
    if (gone >= 1) return;
    if (q > 1) look(g.buf, F.live(), W, H, 1 + 0.2 * (1 - soft(seg(u, 0.36, 0.71))), C.x, C.y, C.x, C.y, q);
    tube(g, C.x, C.y, C.own ? r1 : lerp(r1, S.far + 6, gone));
    if (C.own) for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (g.buf[i] && gone && mist(x, y) < gone) g.buf[i] = 0;
    atWheel(g, C, r1, Math.min(seg(u, 0.25, 0.36), 1 - seg(u, 0.75, 0.84)), u);
    lids(g, C.x, C.y, r1, 1 - seg(u, 0.3, 0.35));
  } };
  const scopeOut = { ms: 1400, open: 0.86, sound: 'micro.out', draw(g, u, F) {
    const { W, H, S } = F, C = eye(F.from === 'slide' ? F.rect : null, S, W, H), r1 = C.r, d = F.dest, p = d ? mid(d) : C, r0 = d ? d.w / 2 : 14; RIDE = null;
    if (u < 0.44) {
      const k = seg(u, 0, 0.37), r = C.own ? r1 : lerp(S.far + 6, r1, k * (1.6 - 0.6 * k));
      look(g.buf, F.old, W, H, 1, C.x, C.y, C.x, C.y, blocks(u, [[0, 1], [0.12, 2], [0.18, 3], [0.24, 5], [0.3, 8], [0.36, 12]]));
      if (C.own) { const b = g.buf, on = seg(u, 0, 0.16); if (on >= 1) tube(g, C.x, C.y, r1); else { const T = pad(1, W, H); T.buf.fill(0); tube(T, C.x, C.y, r1); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (T.buf[i] && mist(x, y) < on) b[i] = T.buf[i]; } }
      else if (r < S.far + 2) tube(g, C.x, C.y, r);
      lids(g, C.x, C.y, r1, seg(u, 0.375, 0.43));
      return;
    }
    const k = seg(u, 0.45, 0.97), e = 1 - Math.pow(1 - k, 2.4) * (1 + 0.6 * k), r = expo(r1, r0, e), q = mix(C, p, soft(Math.min(1, k * 1.25)));
    if (k >= 1) return;
    look(g.buf, F.live(), W, H, r / r0, p.x, p.y, q.x, q.y, 1);
    if (u < 0.86) tube(g, q.x, q.y, lerp(r1 + 1, (S.far + 30) * 1.3, wind(seg(u, 0.45, 0.86), 0.2)));
    lids(g, q.x, q.y, r1, 1 - seg(u, 0.45, 0.51));
  } };
  film('lab>slide', scopeIn); film('slide>lab', scopeOut); film('*>lab', scopeOut);

  /* =================================================================== down */
  /** the thing that was clicked, coming nearer: k 0..1 from where it is to filling the frame (`big` px its half width by then).
      One that lies near the edge gets to the middle later, once the picture is large enough to reach there (hold), or at
      once if the film shows what is past the edge (free). Returns how it stands: { x, y, z, rx, ry }, and the picture's
      own edges: { x0, y0, x1, y1 } */
  function near(g, F, k, big, q, free) {
    const S = F.S, { W, H } = F, C = S.c, r = F.rect || { x: C.x - 12, y: C.y - 10, w: 24, h: 20 }, p = mid(r), z = expo(1, Math.max(1.6, big / (Math.min(r.w, r.h) / 2)), k), m = mix(p, C, soft(Math.min(1, k * 1.5)));
    if (!free) { m.x = hold(m.x, p.x, z, W); m.y = hold(m.y, p.y, z, H); }
    look(g.buf, S.old, W, H, z, p.x, p.y, m.x, m.y, q || 1);
    return { x: m.x, y: m.y, z, rx: r.w / 2 * z, ry: r.h / 2 * z, x0: m.x - p.x * z, y0: m.y - p.y * z, x1: m.x + (W - p.x) * z, y1: m.y + (H - p.y) * z };
  }
  /** the shape of the cell's edge as micro-cell.js has it, for the wall that lands on it */
  function edgeOf(W, H) {
    const i = inst('cell'), m = i && i._st && i._st().m;
    if (m && m.E && m.W === W && m.H === H) return { E: m.E, cx: m.cx, cy: m.cy, w: m.mw || 5 };
    return { E: null, cx: W / 2, cy: H / 2, w: 5 };
  }
  /** the closed line of a cell's edge, k times its size */
  function rimLine(D, W, H, k, x, y) {
    if (x === undefined) { x = D.cx; y = D.cy; }
    if (!D.E) return loop(x, y, (W / 2 - 5) * k, (H / 2 - 4) * k);
    const E = D.E, C = CIRC, len = E.len * k, n = clamp(Math.ceil(len * 2), 24, 8999); C.n = n; C.len = len; C.step = len / n;
    for (let i = 0; i < n; i++) { const q = i / n * E.n, a = q | 0, b = (a + 1) % E.n, f = q - a; C.x[i] = x + (lerp(E.x[a], E.x[b], f) - D.cx) * k; C.y[i] = y + (lerp(E.y[a], E.y[b], f) - D.cy) * k; C.nx[i] = lerp(E.nx[a], E.nx[b], f); C.ny[i] = lerp(E.ny[a], E.ny[b], f); }
    return C;
  }
  /* what a closed line leaves outside: its two crossings of each row (the cell's edge is convex enough) */
  const X0 = new Float32Array(2048), X1 = new Float32Array(2048);
  function spans(C, H) {
    X0.fill(1e6, 0, H); X1.fill(-1e6, 0, H);
    for (let i = 0; i < C.n; i++) { const y = Math.round(C.y[i]); if (y < 0 || y >= H) continue; if (C.x[i] < X0[y]) X0[y] = C.x[i]; if (C.x[i] > X1[y]) X1[y] = C.x[i]; }
  }
  /** inside the line whose spans() were taken: src, or (null) the new place */
  function pour(g, src) {
    const W = g.W, b = g.buf;
    for (let y = 0; y < g.H; y++) { const a = Math.max(0, Math.round(X0[y])), e = Math.min(W, Math.round(X1[y]) + 1); if (e <= a) continue; if (src) b.set(src.subarray(y * W + a, y * W + e), y * W + a); else b.fill(0, y * W + a, y * W + e); }
  }

  /* ------------------------------------------------------- into the cell
     The skin of a cell from above is a field of round heads, no two quite alike;
     it gives way, its cut edge is the two layers, and that edge runs out until it
     is the edge of the whole cell. */
  /** heads of lipids seen from above, s px apart, round (cx, cy); how many of them there are yet: k. Only outside the spans() if out */
  function heads(g, cx, cy, s, k, C, rx, ry, outside) {
    const W = g.W, H = g.H, b = g.buf, n = C.length - 1, h = s * 0.866, is = 1 / s, ih = 1 / h, irx = 1 / rx;
    for (let y = 0; y < H; y++) {
      const v = (y - cy) * ih, dy = (y - cy) / ry, o = y * W, j = Math.round(v), c = (v - j) * 0.866, sh = (j & 1) * 0.5; let li = 1e9, z = 0;
      for (let x = 0; x < W; x++) {
        if (outside && x >= X0[y] && x <= X1[y]) { x = Math.max(x, Math.floor(X1[y])); continue; }
        const dx = (x - cx) * irx, e = dx * dx + dy * dy; if (e > 1) continue;
        if (k < 1 && mist(x, y) > k * 1.02) continue;
        const u = (x - cx) * is - sh + 512, i = (u + 0.5) | 0, a = u - i, d = a * a + c * c;
        if (d > 0.27) { b[o + x] = C[0]; continue; }                                              // between them
        if (i !== li) { li = i; z = hash(i, j, 5); }
        const l = 1.9 - (a + c) * 2.4 - d * 3.2 + z * 1.3 - e * 0.9 + at4(x, y) * 0.5;
        const q = ((z > 0.965 ? l + 1.2 : l) + 0.5) | 0; b[o + x] = C[q < 1 ? 1 : q > n ? n : q];
      }
    }
  }
  const SKIN = ramp(LN[5], TP.rink[0], LY[0], LY[1], LY[2], LY[3], LY[4]);
  const TAIL = ramp(LN[2], LN[5], TP.rink[0], TP.rink[1]);
  film('slide>cell', { ms: 1800, open: 0.88, sound: 'micro.in', draw(g, u, F) {
    const { W, H, S } = F, C = S.c, T = pad(1, W, H), t = V6.t;
    if (!S.crowd) { S.crowd = swarm(46, 4, [prot(PART.protein), prot(TONE.cell.mote), bubble(PART.vesicle, HUE.flame), prot(PART.ribosome), prot(PART.rough)]); S.side = F.S.him ? Math.sign(S.him.x - C.x) || 1 : 1; }
    const D = edgeOf(W, H), hole = expo(0.045, 1, out(seg(u, 0.39, 0.88), 1.55)), size = 3.5 + 13 * Math.pow(seg(u, 0.14, 0.66), 1.5);
    if (u < 0.88) {
      if (u < 0.39) { const q = near(g, F, Math.pow(seg(u, 0, 0.38), 1.6), S.far * 1.3); if (u > 0.2) heads(g, q.x, q.y, size, seg(u, 0.2, 0.32), SKIN, q.rx * 0.96, q.ry * 0.96, false); }
      const L = u >= 0.39 ? rimLine(D, W, H, hole) : null;
      if (L) {
        spans(L, H);
        const w = lerp(Math.min(26, 8 + 200 * hole), D.w, soft(seg(u, 0.56, 0.87)));
        heads(g, C.x, C.y, size, 1, SKIN, 1e4, 1e4, true);
        look(T.buf, F.live(), W, H, hole, D.cx, D.cy, D.cx, D.cy, blocks(u, [[0, 5], [0.55, 4], [0.64, 3], [0.72, 2], [0.79, 1]])); pour(g, T.buf);
        A.sheet(g, L, { w, ramp: PART.membrane, tail: TAIL, closed: true });
        if (u > 0.68) thinOut(g, seg(u, 0.68, 0.88));
      }
    }
    rush(g, S.crowd, seg(u, 0.42, 0.98) * 2, C.x, C.y, S.far * Math.min(1, 0.3 + hole), 1);
    ride(g, u, F, { by: v => ({ x: C.x + S.side * W * 0.1 * Math.cos(v * 7), y: C.y + H * 0.16 + Math.sin(v * 9) * 5 }), a: [0, 0.34], b: [0.55, 0.9] });
    glass(g, u, F, 0.45);
  } });
  /** what is outside the spans() thins out into the new place */
  function thinOut(g, k) { const W = g.W, b = g.buf; for (let y = 0; y < g.H; y++) for (let x = 0, a = X0[y] - 4, e = X1[y] + 4; x < W; x++) if ((x < a || x > e) && mist(x, y) < k * 1.02) b[y * W + x] = 0; }

  /* ------------------------------------------------------ into the nucleus
     Two skins, one behind the other, and gates in them: eight blocks round an
     opening with a soft mesh in it. We go for one of the gates. */
  const WALL = ramp(LN[2], TP.music[0], P.ladder.dusk[1], TP.music[1], TP.music[1], TP.music[2], TP.music[2], TP.music[3]), RIMS = ramp(TP.music[0], TP.music[1], TP.music[2], TP.music[3], WHITE);
  /** a ring of n lit balls: R its radius (Ry across the other way), r theirs, turned by a */
  function balls(g, cx, cy, R, r, a, C, ink, n, Ry) {
    const m = C.length - 1, b = g.buf, W = g.W;
    for (let i = 0; i < n; i++) {
      const q = a + i / n * TAU, X = cx + Math.cos(q) * R, Y = cy + Math.sin(q) * (Ry || R), e = r + (ink ? 1 : 0);
      for (let y = Math.max(0, Math.ceil(Y - e)), y1 = Math.min(g.H - 1, Y + e); y <= y1; y++) for (let x = Math.max(0, Math.ceil(X - e)), x1 = Math.min(W - 1, X + e); x <= x1; x++) {
        const dx = (x - X) / r, dy = (y - Y) / r, d = dx * dx + dy * dy;
        if (d > 1) { if (ink && Math.hypot(x - X, y - Y) <= e) b[y * W + x] = INK; continue; }
        const l = (-0.5 * dx - 0.56 * dy + 0.66 * Math.sqrt(1 - d)) * (m + 0.4) + 0.5 + (at4(x, y) - 0.5) * (r > 5 ? 0.8 : 0); b[y * W + x] = C[clamp(Math.floor(l), 0, m)];
      }
    }
  }
  const eight = (g, cx, cy, R, r, a, C, ink) => balls(g, cx, cy, R, r, a, C, ink, 8);
  /** the skin of the nucleus, s times as large as it first comes into sight: grain, folds, and its gates on a loose lattice, one of them at (cx, cy) */
  let BUMP = null;
  function envelope(g, cx, cy, s, k, rx, ry, R) {
    const W = g.W, H = g.H, b = g.buf, L = 50, far = 1 / Math.hypot(W, H), o2 = s > 2 ? 0.5 : 1;
    /* its lumps, as tall as they are wide, whatever the size: large ones that grow with it, and always some fine ones on them (at half the grain: the dither hides it) */
    const w2 = (W >> 1) + 4, h2 = (H >> 1) + 4, a1 = 1 / (15 * s), a2 = 1 / (5.5 * s * o2), R2 = R * R; if (!BUMP || BUMP.length !== w2 * h2) BUMP = new Float32Array(w2 * h2);
    const B = BUMP; for (let j = 0, i = 0; j < h2; j++) for (let n = 0, y = j * 2 - 2 - cy; n < w2; n++, i++) { const x = n * 2 - 2 - cx; B[i] = vn(x * a1 + 9, y * a1 + 5) * 15 * s + vn(x * a2 + 3, y * a2 + 8) * 5.5 * s * o2; }
    for (let y = 0, i = 0; y < H; y++) for (let x = 0, dy = (y - cy) / ry, o = ((y >> 1) + 1) * w2 + 1; x < W; x++, i++) {
      const dx = (x - cx) / rx, e = dx * dx + dy * dy; if (e > 1 || R2 && (x - cx) * (x - cx) + (y - cy) * (y - cy) < R2 || k < 1 && mist(x, y) > k * 1.02) continue;
      const q = o + (x >> 1), l = 4 + (B[q + w2 + 1] - B[q - w2 - 1]) * 0.62 - (x + y - cx - cy) * far * 1.6 - Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) * far * 1.8 - (e > 0.6 ? (e - 0.6) * 3 : 0) + (at4(x, y) - 0.5) * 0.8;
      b[i] = WALL[l < 1 ? 1 : l >= 8 ? 7 : l | 0];
    }
    if (k < 0.6) return;
    const h = L * 0.866, nj = Math.ceil(H / 2 / s / h) + 1, ni = Math.ceil(W / 2 / s / L) + 1;
    for (let j = -nj; j <= nj; j++) for (let i = -ni; i <= ni; i++) {
      if (!i && !j) continue; const z = hash(i, j, 7), x = cx + (i + (j & 1) * 0.5 + (z - 0.5) * 0.42) * L * s, y = cy + (j * h + (hash(i, j, 8) - 0.5) * 16) * s, e = ((x - cx) / rx) * ((x - cx) / rx) + ((y - cy) / ry) * ((y - cy) / ry); if (e > 0.9) continue;
      pore(g, x, y, 5.2 * s, z * 6, null);
    }
  }
  const HOLE = col(LN[1]), GAP = ramp(LN[0], LN[2]);
  /** one gate: its opening R, the ring on the near skin, the gap between the skins, and the ring on the far one */
  function pore(g, x, y, R, a, inner) {
    if (x < -R * 2 || y < -R * 2 || x > g.W + R * 2 || y > g.H + R * 2) return;
    if (R < 7) { const q = Math.round(R); g.ell(x, y, q + 2, q + 2, RIMS[0]); eight(g, x, y, R + 0.5, Math.max(1.3, R * 0.42), a, RIMS.slice(1, 4), false); g.ell(x, y, Math.max(1, q - 2), Math.max(1, q - 2), HOLE); return; }
    if (!inner) { g.ell(x, y, Math.round(R * 1.42), Math.round(R * 1.42), WALL[1]); g.ell(x, y, Math.round(R * 1.06), Math.round(R * 1.06), HOLE); eight(g, x, y, R * 0.94, R * 0.17, a + 0.39, RIMS.slice(0, 3), false); eight(g, x, y, R * 1.2, R * 0.33, a, RIMS.slice(1), true); }
  }
  film('cell>nucleus', { ms: 1800, open: 0.88, sound: 'micro.in', draw(g, u, F) {
    const { W, H, S } = F, C = S.c, T = pad(1, W, H);
    if (!S.crowd) { S.crowd = swarm(40, 9, [prot(TONE.nucleus.mote), prot(PART.nucleolus), prot(HUE.violet), prot(PART.rough)]); S.side = F.S.him ? Math.sign(S.him.x - C.x) || 1 : 1; }
    const s = expo(1, 3.2, soft(seg(u, 0.18, 0.55))), R = 5.2 * s * Math.pow(S.far * 1.25 / 16, Math.pow(seg(u, 0.4, 0.87), 1.45)), rot = 0.2 + u * 1.3;
    if (u < 0.86) {
      if (u < 0.36) { const q = near(g, F, Math.pow(seg(u, 0, 0.34), 1.6), S.far * 1.35); if (u > 0.16) envelope(g, q.x, q.y, s, seg(u, 0.16, 0.27), q.rx * 0.98, q.ry * 0.98, 0); }
      else if (R * 1.55 < S.far) envelope(g, C.x, C.y, Math.max(s, R / 5.2 * 0.8), 1, 1e4, 1e4, R * 1.3);
      if (u > 0.24) {
        /* the gate itself: the near ring, the dark between the skins, the far ring, and what is behind it */
        const r2 = R * lerp(0.74, 0.92, seg(u, 0.45, 0.86));
        if (R * 1.62 > 6) { const q = R * 1.5; for (let y = Math.max(0, Math.floor(C.y - q)), y1 = Math.min(H - 1, C.y + q); y <= y1; y++) for (let x = Math.max(0, Math.floor(C.x - q)), x1 = Math.min(W - 1, C.x + q); x <= x1; x++) { const d = Math.hypot(x - C.x, y - C.y); if (d < R * 1.12) g.buf[y * W + x] = d > r2 ? GAP[(d - r2) / (R * 1.12 - r2) + at4(x, y) * 0.6 > 0.8 ? 1 : 0] : HOLE; else if (d < q) g.buf[y * W + x] = WALL[d < R * 1.2 ? 0 : 1]; } }
        const z = clamp(r2 / Math.min(C.x, W - C.x, C.y, H - C.y), 0.12, 1);     // as small as may be with its edges still behind the ring
        if (R > 12) { look(T.buf, F.live(), W, H, z, C.x, C.y, C.x, C.y, blocks(u, [[0, 6], [0.56, 5], [0.63, 4], [0.69, 3], [0.74, 2], [0.8, 1]])); disc(g, T.buf, C.x, C.y, r2); mesh(g, C.x, C.y, r2, 1 - seg(u, 0.46, 0.72), V6.t); }
        eight(g, C.x, C.y, r2, R * 0.17, rot * 0.7 + 0.39, RIMS.slice(0, 4), R > 14); eight(g, C.x, C.y, R * 1.2, R * 0.33, rot, RIMS.slice(1), R > 9);
      }
    }
    rush(g, S.crowd, seg(u, 0.46, 0.97) * 2, C.x, C.y, S.far * clamp(R / S.far, 0.3, 1), 1);
    ride(g, u, F, { by: v => ({ x: C.x + S.side * W * 0.09 * Math.cos(v * 6), y: C.y + H * 0.15 + Math.sin(v * 9) * 5 }), a: [0, 0.32], b: [0.6, 0.92] });
    glass(g, u, F, 0.5);
  } });
  const MESH = ramp(TP.music[1], TP.music[2], TP.music[3]);
  /** the soft threads that fill a gate: k 1 they meet in the middle, 0 they have let us through */
  function mesh(g, cx, cy, r, k, t) {
    if (k <= 0) return;
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + hash(i, 2, 9) * 0.25, n = r * (0.5 + 0.5 * hash(i, 3, 9)) * k; for (let j = 0; j < n; j++) { const q = j / r, w = a + Math.sin(q * 5 + t * 3 + i) * 0.22 * q + q * 0.25; g.p(Math.round(cx + Math.cos(w) * (r - j)), Math.round(cy + Math.sin(w) * (r - j)), MESH[(i + (j >> 2)) % 3]); } }
  }

  /* ----------------------------------------- into the folds of the rough ER
     Sheet behind sheet, each studded with ribosomes; they part like curtains. */
  const FOLD = ramp(LN[2], TP.rink[0], LY[0], TP.rink[1], LY[1], TP.rink[2], TP.rink[3]);
  /** how small a curtain is when it first shows, far off; it is made so large that it reaches the edges of the frame even then */
  const FAR = 0.72;
  /** half a curtain, its open edge on the right: deep folds, ribosomes of n px, the cut edge a membrane */
  function curtain(W, H, n, seed) {
    const w = Math.ceil(W * 0.6 / FAR), h = Math.ceil(H / FAR) + 8, fw = W * 0.66, fh = H + 24;
    const s = new V6.Surface(w, h), R = rng(seed), p = R() * 6, amp = fw * 0.07, edge = y => w - 9 - amp - Math.sin(y / fh * 5.2 + p) * amp - Math.sin(y / fh * 11 + p * 2) * amp * 0.4, b = s.buf;
    const LIT = new Float32Array(w * 2); for (let i = 0; i < w * 2; i++) { const a = (i - w * 0.5) / fw * 21 + 1.2; LIT[i] = 2.2 + Math.sin(a) * 1.1 - Math.cos(a) * 1.2; }        // the folds, and which way each side of them faces
    for (let y = 0; y < h; y++) {
      const e = edge(y), at = e + w * 0.5 - Math.sin(y / fh * 3 + p) * 0.8 / 21 * fw; let q = 0;
      for (let x = 0; x < e; x++) { if (!(x & 1)) q = LIT[clamp((at - x) | 0, 0, w * 2 - 1)] + (vn(x / 5, y / 9 + seed) - 0.5) * 1.6 - 0.45; const l = q + at4(x, y) * 0.9; b[y * w + x] = FOLD[l < 0 ? 0 : l >= 6 ? 5 : l | 0]; }
    }
    const pit = n * 1.75;
    for (let j = 0, y = pit * 0.4; y < h + pit; y += pit * 0.86, j++) for (let x = w - (j & 1 ? pit * 0.5 : 0); x > -pit; x -= pit) { const X = x + (R() - 0.5) * pit * 0.5, Y = y + (R() - 0.5) * pit * 0.4; if (X > edge(Y) - n * 0.4 - 6 || R() < 0.22) continue; s.spr(A.ribosome(n), Math.round(X), Math.round(Y)); }
    const pts = []; for (let i = -1; i <= 14; i++) pts.push([edge(i / 13 * h), i / 13 * h]);
    A.sheet(s, pts, { w: 9, ramp: PART.rough, tail: ramp(LN[1], LN[3], TP.rink[0]) });
    s.ax = w; s.ay = h >> 1; return s;
  }
  const flipped = s => { const o = new V6.Surface(s.W, s.H); for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) o.buf[y * s.W + x] = s.buf[y * s.W + s.W - 1 - x]; o.ax = s.W - s.ax; o.ay = s.ay; return o; };
  film('cell>ribosome', { ms: 1800, open: 0.88, sound: 'micro.in', draw(g, u, F) {
    const { W, H, S } = F, C = S.c, T = pad(1, W, H), NC = 4;
    if (!S.L) { S.L = []; S.U = []; S.side = S.him ? Math.sign(S.him.x - C.x) || 1 : 1; S.crowd = swarm(30, 14, [prot(TONE.ribosome.mote), k => A.ribosome(Math.max(3, Math.round(SIZE[k] * 2.2))), prot(PART.rna)]); }
    else if (S.U.length <= NC) S.U.push(curtain(W, H, 13 - S.U.length, 31 + S.U.length * 7));                          // one a frame, while we come nearer
    else if (S.L.length < NC * 2) { const i = S.L.length >> 1; S.L.push(S.U[i], flipped(S.U[i + 1])); }                                     // each hangs on the left in one row and on the right in the next
    if (u < 0.36) near(g, F, Math.pow(seg(u, 0, 0.36), 1.4), S.far * 0.9);
    if (u > 0.36) {
      if (u < 0.84) { const q = blocks(u, [[0, 6], [0.62, 5], [0.68, 4], [0.74, 3], [0.79, 2]]); look(g.buf, F.live(), W, H, 0.8 + 0.2 * soft(seg(u, 0.5, 0.71)), C.x, C.y, C.x, C.y, q); }
    }
    for (let i = NC - 1; i >= 0; i--) {
      const a = 0.4 + i * 0.085, k = seg(u, a, a + 0.27), z = lerp(FAR, 1, soft(seg(u, a - 0.24, a))) + 0.75 * k * k, x = Math.pow(k, 1.7) * W * 0.8 - W * 0.05 * (1 - k); if (k >= 1 || u < 0.2 || !S.L[i * 2 + 1]) continue;
      const D = i === 0 && u < 0.33 ? pad(2, W, H) : g; if (D !== g) D.buf.fill(0); else if (i > 0 && u < 0.33) continue;
      stamp(D, S.L[i * 2], C.x - x + W * 0.03 * Math.sin(i * 2), C.y, z); stamp(D, S.L[i * 2 + 1], C.x + x + W * 0.03 * Math.sin(i * 2), C.y, z);
      if (D !== g) { const m = seg(u, 0.2, 0.33); for (let y = 0, n = 0; y < H; y++) for (let x2 = 0; x2 < W; x2++, n++) if (D.buf[n] && mist(x2, y) < m) g.buf[n] = D.buf[n]; }
    }
    rush(g, S.crowd, seg(u, 0.42, 0.98) * 2, C.x, C.y, S.far, 1);
    ride(g, u, F, { by: v => ({ x: C.x + Math.sin(v * 9) * W * 0.05, y: C.y + H * 0.14 + Math.sin(v * 7) * 6 }), a: [0, 0.32], b: [0.6, 0.92] });
    glass(g, u, F, 0.46);
  } });

  /* -------------------------------------------------- into the Golgi's stack
     We lie over on our side as we come, and go in edge-on, between two of the
     sacs: the pile opens like a book, and the bubbles cross from leaf to leaf. */
  /** the water past the edge of the cell's picture: that of its corner; near the edge the dither of the last four pixels
      goes on and thins into it, where that is water too */
  function sea(src, W, H, x, y) {
    const d = Math.max(-x, x - W, -y, y - H) / 16, u = x & 3, v = y & 3;
    if (d < 1 && at4(x >> 2, y >> 2) >= d) {
      const c = src[(y < 0 ? v : y < H ? y : H - 4 + v) * W + (x < 0 ? u : x < W ? x : W - 4 + u)];
      if ((c >> 16 & 255) < 80 && (c >> 16 & 255) > (c & 255) * 1.5) return c;                          // dark, and blue
    }
    return src[((H & ~3) - 4 + v) * W + u];
  }
  /** the picture of the cell turned by a and z times larger, its point (fx, fy) at (tx, ty). Past its edge there is only
      the water round the cell (sea) */
  function rolled(b, src, W, H, z, a, fx, fy, tx, ty) {
    const c = Math.cos(a) / z, s = Math.sin(a) / z;
    for (let y = 0, i = 0; y < H; y++) { let X = fx + (0.5 - tx) * c + (y + 0.5 - ty) * s, Y = fy - (0.5 - tx) * s + (y + 0.5 - ty) * c; for (let x = 0; x < W; x++, i++, X += c, Y -= s) { b[i] = X < 0 || X >= W || Y < 0 || Y >= H ? sea(src, W, H, Math.floor(X), Math.floor(Y)) : src[(Y | 0) * W + (X | 0)]; } }
  }
  const BD = [TONE.golgi.water[0], TONE.golgi.water[1], TONE.golgi.water[3]].concat(HUE.green.slice(2));                    // seven greens, dark to pale
  const pickOf = (R, ...n) => n.map(i => R[i]), SACS = [pickOf(BD, 1, 1, 2, 3, 3, 4), pickOf(BD, 1, 2, 3, 3, 4, 5), pickOf(BD, 2, 3, 3, 4, 5, 5), pickOf(BD, 2, 3, 4, 4, 5, 6)], LEAF = BD[0], CARGO = [HUE.rose.slice(2, 5), HUE.violet.slice(2, 5)];
  const NQ = new Float32Array(1024), NL = new Float32Array(1024);
  film('cell>golgi', { ms: 1800, open: 0.88, sound: 'micro.in', draw(g, u, F) {
    const { W, H, S } = F, C = S.c, T = pad(1, W, H);
    if (!S.crowd) { S.crowd = swarm(30, 17, [bubble(PART.vesicle, HUE.flame), bubble(PART.golgi, HUE.rose), bubble(PART.vesicle, HUE.violet), prot(TONE.golgi.mote)], { near: 0.3 }); }
    const s = expo(1, 26, Math.pow(seg(u, 0.18, 0.86), 1.35)), r = F.rect || { x: C.x - 20, y: C.y - 20, w: 40, h: 44 }, p = mid(r), k = seg(u, 0, 0.4), a = -soft(seg(u, 0.03, 0.36)) * PI / 2;
    if (u < 0.34) rolled(g.buf, S.old, W, H, expo(1, 6.5, Math.pow(k, 1.5)), a, p.x, p.y, lerp(p.x, C.x, soft(Math.min(1, k * 1.5))), lerp(p.y, C.y, soft(Math.min(1, k * 1.5))));
    if (u > 0.2 && u < 0.88) {
      if (u > 0.44) look(T.buf, F.live(), W, H, 0.55 + 0.45 * soft(seg(u, 0.44, 0.7)), C.x, C.y, C.x, C.y, blocks(u, [[0, 6], [0.6, 5], [0.66, 4], [0.72, 3], [0.78, 2], [0.83, 1]]));
      const on = seg(u, 0.2, 0.32), PIT = 15, TH = 7.6, b = g.buf, is = 1 / s, long = Math.min(W * 0.3, 96), px = Math.max(0.09, 1.35 * is / (TH / 2)), low = LEAF;
      for (let x = 0; x < W; x++) {
        const X = (x - C.x) * is, arch = X * X * 0.0032 * (1 + 0.02 * s), ax = Math.abs(X);
        for (let y = 0; y < H; y++) {
          if (on < 1 && mist(x, y) > on * 1.02) continue;
          const Y = (y - C.y) * is + arch - PIT / 2, i = Math.round(Y / PIT), o = y * W + x;
          if (i < -5 || i > 4) { b[o] = u > 0.44 ? T.buf[o] : low; continue; }
          const len = long * (0.84 + 0.16 * hash(i, 3, 3)), near2 = clamp(1 - Math.abs(ax - len) / 13, 0, 1), w = (Y - i * PIT) / (TH / 2 * (1 + 0.62 * near2 * near2)), e = Math.max(0, (ax - len) / (TH * 0.9)), d = Math.sqrt(w * w + e * e);      // a sac: flat, its ends round and swollen
          if (d > 1 + px) { b[o] = u > 0.44 ? (i === 0 && w < 0 || i === -1 && w > 0 ? T.buf[o] : low) : low; continue; }
          const R = SACS[clamp(((i + 5) * 0.45) | 0, 0, 3)];
          if (d > 1) { b[o] = INK; continue; }
          if (d > 1 - Math.max(0.2, px)) { b[o] = R[w < -0.2 || e > 0 && X < 0 ? 5 : w < 0.4 ? 4 : 2]; continue; }                      // its skin
          if (d > 1 - Math.max(0.3, px * 2)) { b[o] = R[0]; continue; }
          if (!(x & 1) && !(y & 1) || !y || !x) { NQ[y >> 1] = vn(X * 0.62 + i * 7, Y * 1.1 + 3); NL[y >> 1] = (vn(X * 0.3 + i * 5, Y * 0.5) - 0.5) * 1.8; }
          const q = NQ[y >> 1], l = 1.7 - w * 1.1 + NL[y >> 1] + (at4(x, y) - 0.5) * 0.9;
          b[o] = q > 0.76 && s > 1.6 ? CARGO[(i + 9) & 1][clamp(Math.floor((q - 0.76) * 22 - w), 0, 2)] : R[clamp(Math.floor(l), 0, 3)];        // what is in it
        }
      }
    }
    rush(g, S.crowd, seg(u, 0.34, 0.98) * 2.1, C.x, C.y, S.far, 1);
    ride(g, u, F, { by: v => ({ x: C.x + Math.cos(v * 8) * W * 0.06, y: C.y + H * 0.05 + Math.sin(v * 8) * 5 }), a: [0, 0.32], b: [0.62, 0.92] });
    glass(g, u, F, 0.46);
  } });

  /** the ground of a place before it can be seen: its tones as clouds, lighter in the middle */
  function murk(g, C, cx, cy, t, k) {
    const W = g.W, H = g.H, b = g.buf, n = C.length, f = 1 / Math.hypot(W, H);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { if (k < 1 && mist(x, y) > k * 1.02) continue; const l = n * (0.72 - Math.hypot(x - cx, y - cy) * f * 1.3) + (vn(x / 23 + t, y / 17) - 0.5) * n * 0.5 + at4(x, y) - 0.5; b[i] = C[l < 0 ? 0 : l >= n ? n - 1 : l | 0]; }
  }

  /* -------------------------------------------- between the folds of a mitochondrion
     The inner skin reaches in from both sides by turns, and we swing round every
     fold; on their tips the blue wheels that make the ATP. */
  const TONGUES = {};
  /** one fold, m times its size, and its mirror: [from the left, from the right] */
  function tongue(m) {
    if (TONGUES[m]) return TONGUES[m];
    const w = Math.round(190 * m), h = Math.round(46 * m) | 1, s = new V6.Surface(w, h), R = PART.mito, D = ramp(P.flameDeep, TP.shared[0], FL[0]), cy = h >> 1, r = 14 * m, tip = 160 * m, edge = x => r + (Math.sin(x / m * 0.075) * 1.8 + Math.sin(x / m * 0.19 + 1) * 0.8) * m, line = Math.max(2, 1.7 * m);
    for (const [x, d] of [[175, 0], [158, -1], [130, -1], [104, -1], [145, 1], [118, 1], [90, 1]]) {                    // the wheels: a stalk and a head
      const X = Math.round(x * m), Y = Math.round(d ? cy + d * (edge(X) - 1) : cy), n = Math.max(2, Math.round(1.8 * m)), l = Math.round(4 * m);
      if (d) s.r(X - (n >> 1), d < 0 ? Y - l : Y, n, l, HUE.ice[3]); else s.r(X - l, Y - (n >> 1), l * 2, n, HUE.ice[3]);
      s.spr(A.protein(Math.round(3.6 * m * 2) / 2, 3, HUE.blue.slice(1)), d ? X : X + Math.round(6 * m), Y + d * Math.round(6 * m));
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const q = Math.max(0, x - tip), e = edge(Math.min(x, tip)), d = e - Math.hypot(q * e / r, y - cy); if (d < -1) continue;
      const up = (y - cy) / e + q / r * 0.4; s.buf[y * w + x] = d < 0 ? INK : d < line ? R[up < -0.3 ? 4 : up < 0.5 ? 3 : 1] : d < line * 1.7 ? R[0] : d < line * 2.7 ? R[up < -0.2 ? 3 : 2] : D[clamp(Math.floor(1.5 - up * 1.2 + (vn(x / 7, y / 5) - 0.5) * 2 + (at4(x, y) - 0.5) * 0.8), 0, 2)];
    }
    s.ax = Math.round(178 * m); s.ay = cy; return (TONGUES[m] = [s, flipped(s)]);
  }
  /** a fold comes from the side of the frame, however far off it is: its last column, drawn on */
  function root(g, s, x, y, k, C, right) {
    const X = Math.round(x - s.ax * k), Y = Math.round(y - s.ay * k), w = Math.max(1, Math.round(s.W * k)), h = Math.max(1, Math.round(s.H * k)), a = right ? X + w : 0, n = right ? g.W - a : X; if (n <= 0) return;
    for (let j = 0; j < h; j++) { const c = s.buf[Math.min(s.H - 1, ((j + 0.5) / k) | 0) * s.W + (right ? s.W - 1 : 0)]; if (c) g.r(a, Y + j, n, 1, C || c); }
  }
  film('cell>mito', { ms: 1800, open: 0.88, sound: 'micro.in', draw(g, u, F) {
    const { W, H, S } = F, C = S.c, T = pad(1, W, H), n = 8;
    if (!S.crowd) { S.crowd = swarm(34, 12, [prot(TONE.mito.mote), prot(PART.mito), grain('proton'), grain('atp')]); S.side = S.him ? Math.sign(S.him.x - C.x) || 1 : 1; }
    if (u > 0.03) tongue(1); if (u > 0.08) tongue(2);
    const O = u < 0.42 ? near(g, F, Math.pow(seg(u, 0, 0.35), 1.4), S.far * 1.5) : C;                    // where it is by now
    /* its two skins give way, the outer and the inner, and what is behind them is all folds */
    const hole = expo(0.05, 1.3, Math.pow(seg(u, 0.18, 0.44), 0.9)), open = hole < 1.12 ? 1 : 0, w = clamp(26 * hole, 4, 15), D = 0.74 * Math.pow(seg(u, 0.16, 0.92), 1.2), cam = 34 * Math.cos(PI * (D - 0.16) / 0.07) * seg(u, 0.2, 0.36), big = Math.max(W, H * 0.8) / 320, G = open ? T : g;
    if (u > 0.18) {
      if (u < 0.5) murk(G, TONE.mito.water, O.x, O.y, 3, 1);
      else if (u < 0.86) look(G.buf, F.live(), W, H, 0.6 + 0.4 * soft(seg(u, 0.46, 0.7)), C.x, C.y, C.x, C.y, blocks(u, [[0, 7], [0.56, 6], [0.62, 5], [0.68, 4], [0.74, 3], [0.79, 2], [0.83, 1]]));
      for (let i = n - 1; i >= 0; i--) {
        const d = 0.16 + i * 0.07 - D; if (d < 0.004) continue;                             // five frames and more from one to the next, or it would flicker
        const z = 0.13 / (d + 0.02) * big, side = i & 1 ? 1 : -1, x = O.x + (side * 4 - cam * 0.8) * z, y = O.y + ((((i * 5) % 7) / 6 - 0.5) * 58 + Math.sin(D * 13) * 7) * z; if (z > 5.6 || Math.abs(x - C.x) > W * 0.5 + 60 * z) continue;
        const k = z > 1.3 ? 2 : 1, s = tongue(k)[i & 1], tint = d > 0.42 ? TONE.mito.mote[1] : d > 0.3 ? TONE.mito.mote[2] : 0; stamp(G, s, x, y, z / k, tint); root(G, s, x, y, z / k, tint, i & 1);
      }
      if (open) { const R = S.far * hole, wave = a => 1 + 0.05 * Math.sin(a * 3 + 1 + u * 9), L = loop(O.x, O.y, R * 1.25, R * 0.86, wave), o = { w, ramp: PART.mito, tail: ramp(P.flameDeep, TP.shared[0], FL[0]), closed: true, shift: u * 30 }; spans(L, H); pour(g, T.buf); A.sheet(g, L, o); A.sheet(g, loop(O.x, O.y, R * 1.25 + w * 1.8, R * 0.86 + w * 1.8, wave), o); }
    }
    rush(g, S.crowd, seg(u, 0.36, 0.98) * 2.1, C.x, C.y, S.far, 1);
    ride(g, u, F, { by: v => ({ x: C.x + cam * 1.1, y: C.y + H * 0.12 + Math.sin(v * 11) * 6 }), a: [0, 0.32], b: [0.66, 0.92] });
    glass(g, u, F, 0.46);
  } });

  /* ------------------------------------------------------ onto the membrane
     No way through here: the thin line round the cell is what we want. We turn
     until it lies flat, and it is two lines, and each a row of heads. */
  film('cell>membrane', { ms: 1800, open: 0.86, sound: 'micro.in', draw(g, u, F) {
    const { W, H, S } = F, C = S.c, T = pad(1, W, H), M = inst('membrane'), st = M && M.line ? M.line() : null, r = F.rect || { x: 0, y: H / 2, w: 16, h: 24 }, p = mid(r);
    if (S.roll === undefined) {
      const E = edgeOf(W, H); let nx = Math.sign(p.x - C.x) || -1, ny = 0, bd = 1e9;
      if (E.E) for (let i = 0; i < E.E.n; i += 3) { const d = Math.hypot(E.E.x[i] - p.x, E.E.y[i] - p.y); if (d < bd) { bd = d; nx = E.E.nx[i]; ny = E.E.ny[i]; } }
      S.roll = Math.atan2(-nx, -ny); S.crowd = swarm(26, 22, [grain('sodium'), grain('potassium'), prot(TONE.membrane.mote)]);
      S.pts = [[-20, 0], [W * 0.2, 0], [W * 0.4, 0], [W * 0.6, 0], [W * 0.8, 0], [W + 20, 0]];
    }
    const k = seg(u, 0, 0.44), e = Math.pow(k, 1.35), y1 = st ? st.y : C.y, z = expo(1, 9, e), cy = lerp(C.y, y1, soft(seg(u, 0.4, 0.8))), w = clamp(5 * z * 0.62, 3, 24);
    if (u < 0.46) rolled(g.buf, S.old, W, H, z, S.roll * soft(seg(u, 0.02, 0.36)), p.x, p.y, lerp(p.x, C.x, soft(Math.min(1, k * 1.6))), lerp(p.y, cy, soft(Math.min(1, k * 1.6))));
    if (u > 0.24 && u < 0.86) {
      const on = seg(u, 0.26, 0.42), b = g.buf, A1 = TONE.membrane.water, A2 = TONE.membrane.under;
      if (on < 1 || u < 0.5) for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { if (on < 1 && mist(x, y) > on * 1.02) continue; const out2 = y < cy, l = 2.6 + (vn(x / 30, y / 18) - 0.5) * 4 - (out2 ? y / H * 2 - 1 : (y - cy) / H * 4 - 1.2) + at4(x, y) - 0.5; b[i] = (out2 ? A1 : A2)[clamp(Math.floor(l), 0, 5)]; }
      if (u >= 0.5) look(g.buf, F.live(), W, H, 1 + 0.5 * (1 - soft(seg(u, 0.44, 0.84))), C.x, y1, C.x, cy, blocks(u, [[0, 7], [0.55, 6], [0.6, 5], [0.65, 4], [0.7, 3], [0.76, 2], [0.82, 1]]));
      if (w > 4 && u < 0.72) {
        const t = V6.t, a = 5 * seg(u, 0.3, 0.44); S.pts.forEach((q, i) => { q[1] = cy + Math.sin(i * 1.7 + t * 2) * a * (1 - seg(u, 0.5, 0.7)); });
        const keep = 1 - seg(u, 0.56, 0.7), L = A.curve(S.pts);
        if (keep >= 1) A.sheet(g, L, { w, ramp: PART.membrane, tail: HUE.plum.slice(1), shift: 14 * u }); else { T.buf.fill(0); A.sheet(T, L, { w, ramp: PART.membrane, tail: HUE.plum.slice(1), shift: 14 * u }); for (let y = Math.max(0, Math.floor(cy - 20)), y2 = Math.min(H, cy + 20); y < y2; y++) for (let x = 0; x < W; x++) { const c = T.buf[y * W + x]; if (c && mist(x, y) < keep) g.buf[y * W + x] = c; } }
      }
    }
    rush(g, S.crowd, seg(u, 0.36, 0.98) * 2, C.x, C.y, S.far, 1);
    ride(g, u, F, { by: v => ({ x: C.x + W * 0.14 * Math.sin(v * 5), y: cy - 17 - w / 2 - Math.abs(Math.sin(v * 16)) * 9 }), a: [0, 0.36], b: [0.62, 0.9] });
    glass(g, u, F, 0.44);
  } });

  /* ------------------------------------------------------ into a lysosome
     This one swallows us: its one skin closes behind us, it is dark, and then
     the sour water rises round him with everything that floats in it. */
  film('cell>lysosome', { ms: 1800, open: 0.88, sound: 'micro.in', draw(g, u, F) {
    const { W, H, S } = F, C = S.c, T = pad(1, W, H), t = V6.t, Q = TONE.lysosome;
    if (!S.crowd) { S.crowd = swarm(30, 27, [prot(PART.lysosome), prot(HUE.green.slice(1)), prot(Q.mote), bubble(PART.lysosome, HUE.plum)]); S.side = S.him ? Math.sign(S.him.x - C.x) || 1 : 1; }
    const k = seg(u, 0, 0.42);
    if (u < 0.45) {
      /* its lips come round from outside the frame, pleated, and meet: the gulp is where the sound has it */
      const shut = seg(u, 0.14, 0.44), R = S.far * 1.25 * (1 - shut * shut * (1.7 - 0.7 * shut));
      near(g, F, Math.pow(k, 1.5), S.far * 0.95);
      if (shut > 0) {
        const wave = a => 1 + (0.07 + 0.16 * shut) * Math.sin(a * 7 + Math.sin(a * 2) * 0.7 + u * 5) * Math.min(1, shut * 2), L = loop(C.x, C.y, Math.max(1.5, R * (W > H ? 1.1 : 0.9)), Math.max(1.5, R * (W > H ? 0.9 : 1.1)), wave);
        spans(L, H); T.buf.set(g.buf); gums(g, C.x, C.y, R, u); pour(g, T.buf);
        if (R > 2) A.sheet(g, L, { w: clamp(R * 0.24, 4, 17), ramp: PART.lysosome, tail: ramp(P.flameDeep, TP.shared[0], TP.shared[1]), closed: true });
      }
    } else if (u < 0.88) {
      /* inside: it comes up from below, with a skin of light on it */
      const e = soft(seg(u, 0.5, 0.86)), y0 = lerp(H + 14, -16, e); gums(g, C.x, C.y, 0, u);
      look(T.buf, F.live(), W, H, 1 + 0.35 * (1 - e), C.x, C.y, C.x, C.y, blocks(u, [[0, 7], [0.58, 5], [0.65, 4], [0.71, 3], [0.77, 2], [0.82, 1]]));
      for (let x = 0; x < W; x++) { const y = Math.round(y0 + Math.sin(x * 0.045 + t * 5) * 5 + Math.sin(x * 0.11 - t * 7) * 2.4); for (let v = Math.max(0, y); v < H; v++) g.buf[v * W + x] = v === y ? HUE.rose[5] : v === y + 1 ? HUE.rose[4] : v < y + 5 && at4(x, v) > (v - y) / 5 ? HUE.rose[3] : T.buf[v * W + x]; }
      const ring = seg(u, 0.45, 0.62); if (ring < 1) A.sheet(g, loop(C.x, C.y, 4 + S.far * out(ring, 2) * 1.05, 3 + S.far * out(ring, 2) * 0.8), { w: lerp(9, 4, ring), ramp: PART.lysosome, tail: ramp(P.flameDeep, TP.shared[0]), closed: true });
      for (let i = 0; i < 26; i++) { const a = hash(i, 1, 41), q = ((u - 0.44) * (1.1 + a) * 2.2 + hash(i, 2, 41)) % 1, r = 1 + ((hash(i, 3, 41) * 4) | 0), x = Math.round(hash(i, 4, 41) * W + Math.sin(q * 9 + i) * 4), y = Math.round(H + 8 - q * (H - y0 + 30)); if (y > H + 4) continue; if (r < 2) g.p(x, y, HUE.rose[4]); else { g.ring(x, y, r, r, HUE.rose[3]); g.p(x - (r >> 1), y - (r >> 1), HUE.rose[5]); } }
    }
    rush(g, S.crowd, seg(u, 0.5, 0.98) * 2, C.x, C.y, S.far, 1);
    ride(g, u, F, { by: v => ({ x: C.x + S.side * W * 0.05 * Math.cos(v * 7), y: C.y + H * 0.05 + (v > 0.45 ? Math.exp(-(v - 0.45) * 14) * Math.sin((v - 0.45) * 60) * 12 : 0) }), a: [0, 0.32], b: [0.62, 0.92] });
    glass(g, u, F, 0.47);
  } });
  /** the inside of its skin: folds that run to the middle */
  let POLAR = null;
  function gums(g, cx, cy, R, u) {
    const W = g.W, H = g.H, b = g.buf, f = 1 / Math.hypot(W, H), n = W * H;
    if (!POLAR || POLAR.W !== W || POLAR.H !== H || POLAR.cx !== cx || POLAR.cy !== cy) { POLAR = { W, H, cx, cy, a: new Float32Array(n), d: new Float32Array(n) }; for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { POLAR.d[i] = Math.hypot(x - cx, y - cy); POLAR.a[i] = turn(y - cy, x - cx) * 14; } }
    const T = GUMS; for (let i = 0; i < 900; i++) T[i] = Math.sin(i * 0.05 - u * 16) * 0.5 + 20;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const d = POLAR.d[i], q = POLAR.a[i] + T[d < 899 ? d | 0 : 899], s = q - (q | 0), l = (s < 0.16 ? 0 : s < 0.42 ? 2.6 : 1.4) - (d - R) * f * 3.4 + 1 + (at4(x, y) - 0.5) * 0.9; b[i] = GUM[l < 0 ? 0 : l >= 5 ? 4 : l | 0]; }
  }
  const GUMS = new Float32Array(900);
  const GUM = ramp(PL[0], P.flameDeep, TP.shared[0], PL[2], TP.shared[1]);

  /* -------------------------------------------------- through a microtubule
     It is hollow. In at the open end, down the inside of its thirteen strands,
     and out at the other. */
  const TUB = [ramp(SL[1], SL[2], SL[3], SL[5], SL[6]), ramp(SL[2], SL[4], SL[6], SL[7], SL[8]), ramp(SL[4], SL[6], SL[7], SL[8], SL[9])], TUBE2 = [ramp(LN[4], LN[6], LY[0], LY[1], LY[2]), ramp(LN[6], LY[0], LY[1], LY[2], LY[3]), ramp(LY[0], LY[1], LY[2], LY[3], LY[4])];
  film('cell>skeleton', { ms: 1900, open: 0.9, sound: 'micro.in', draw(g, u, F) {
    const { W, H, S } = F, C = S.c, T = pad(1, W, H), NR = 18;
    if (!S.crowd) { S.crowd = swarm(20, 31, [prot(HUE.violet.slice(1)), prot(TONE.skeleton.mote), prot(PART.tubule)], { near: 0.06, wide: 0.3 }); S.side = S.him ? Math.sign(S.him.x - C.x) || 1 : 1; }
    if (u < 0.44) near(g, F, Math.pow(seg(u, 0, 0.44), 1.4), S.far * 0.8);
    /* rings of thirteen, one behind the other; each a little further round than the last, so they make a screw */
    const D = Math.pow(seg(u, 0.1, 0.9), 1.25), dz = 0.044,                                                   // never as much as a ring a frame: past that they seem to run backward
      bend = seg(u, 0.4, 0.62) * (1 - seg(u, 0.72, 0.88)), R0 = S.far * 0.062;
    if (u > 0.1 && u < 0.9) {
      const zAt = i => 0.62 + i * dz - D * (0.63 + NR * dz), xy = z => ({ x: C.x + Math.sin(D * 7 + z * 2.2) * bend * z * 90, y: C.y + Math.cos(D * 5 + z * 2) * bend * z * 50 }), zr = z => R0 / (z + 0.022);
      const z0 = Math.max(zAt(0), 0.002), z1 = Math.max(zAt(NR - 1), 0.003), m = xy(z0), e = xy(z1), R1 = zr(z0), RE = zr(z1), out2 = RE * 0.86, in1 = R1 * 1.05;
      const grow = soft(seg(u, 0.1, 0.24));
      /* its dark inside, then the far mouth with the new place in it */
      if (in1 < S.far * 1.2) { const q = Math.max(1, Math.round(in1 * grow)); for (let y = Math.max(0, m.y - q | 0), y1 = Math.min(H - 1, m.y + q); y <= y1; y++) for (let x = Math.max(0, m.x - q | 0), x1 = Math.min(W - 1, m.x + q); x <= x1; x++) if ((x - m.x) * (x - m.x) + (y - m.y) * (y - m.y) <= q * q) g.buf[y * W + x] = SL0; } else g.buf.fill(SL0);
      if (u > 0.5) { behind(T.buf, F.live(), W, H, e.x, e.y, out2 * 1.14, out2 * 1.14, blocks(u, [[0, 6], [0.62, 5], [0.68, 4], [0.74, 3], [0.8, 2], [0.86, 1]])); disc(g, T.buf, e.x, e.y, Math.max(2, out2 * 1.12)); }
      for (let i = NR - 1; i >= 0; i--) {
        const z = zAt(i); if (z < 0.002) continue; const R = zr(z) * (i ? 1 : 1) * grow, r = R * 0.225; if (R - r > S.far * 1.05) continue; if (R < 2.4) continue;
        const p = xy(z), lit = z > 0.42 ? 0 : z > 0.16 ? 1 : 2; if (r < 1) { g.ring(p.x, p.y, Math.round(R), Math.round(R), (i & 1 ? TUB : TUBE2)[0][1]); continue; }
        balls(g, p.x, p.y, R, r, i * 0.16 + D * 1.4, (i & 1 ? TUB : TUBE2)[lit], r > 5, 13);
      }
    }
    rush(g, S.crowd, seg(u, 0.34, 0.98) * 2.2, C.x, C.y, S.far * 0.8, 1);
    ride(g, u, F, { by: v => ({ x: C.x + Math.sin(v * 11) * W * 0.05, y: C.y + H * 0.08 + Math.cos(v * 13) * H * 0.04 }), a: [0, 0.3], b: [0.68, 0.94], pose: 'tuck' });
    glass(g, u, F, 0.5);
  } });
  const SL0 = col(SL[0]);

  /* ------------------------------------------------- where a cell divides
     The dyes come on one after another, each in its own light: green for the fibres,
     then red and violet, then all of it. From the slide, where they glow already,
     they go out first, the other way round. */
  const KIND = new Map();
  /** which dye a colour is: 0 none, 1 green, 2 red and violet, 3 blue */
  function dye(c) { let k = KIND.get(c); if (k !== undefined) return k; const r = c & 255, v = (c >> 8) & 255, b = (c >> 16) & 255, hi = Math.max(r, v, b), lo = Math.min(r, v, b); k = hi < 58 || hi - lo < 34 ? 0 : v >= hi ? 1 : r > b * 0.86 ? 2 : 3; if (KIND.size > 4000) KIND.clear(); KIND.set(c, k); return k; }
  const DYES = [TONE.division.water, HUE.green, HUE.rose, HUE.blue];
  /** the new place in the light of the dyes that are on: on[1..3] 0..1 */
  function dyes(g, src, on) {
    const W = g.W, b = g.buf;
    for (let y = 0, i = 0; y < g.H; y++) for (let x = 0; x < W; x++, i++) { const c = src[i], k = dye(c); b[i] = on[k] >= 1 || on[k] > 0 && mist(x, y) < on[k] ? c : k ? NIGHT[(c >> 9 & 1)] : on[0] >= 1 || mist(x, y) < on[0] ? c : NIGHT[0]; }
  }
  const NIGHT = ramp(LN[0], P.deep), ON = [0, 0, 0, 0], DIM = {};
  /** the lamp goes down: every colour falls k steps (0..5) toward the dark */
  const lum = c => ((c & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + ((c >> 16) & 255) * 0.11) / 255;
  const LAMP = ramp(LN[0], P.deep, PL[1], PL[2], PL[3], SL[4], SL[5], SL[6], SL[7], SL[8]), LUM = new Map();
  function lamp(g, k) {
    if (k <= 0) return; const b = g.buf, W = g.W;
    for (let y = 0, i = 0; y < g.H; y++) for (let x = 0; x < W; x++, i++) { let l = LUM.get(b[i]); if (l === undefined) { if (LUM.size > 4000) LUM.clear(); l = lum(b[i]); LUM.set(b[i], l); } const v = l * 10 * (1 - k * 0.55) - k * 5.2 + (at4(x, y) - 0.5) * 1.1; if (k < 0.12 && mist(x, y) > k * 8) continue; b[i] = LAMP[clamp(Math.floor(v), 0, 9)]; }
  }
  /** the fibres that grow from a pole: n of them, r long */
  function aster(g, x, y, r, n, seed, C) {
    for (let i = 0; i < n; i++) {
      const a = (i + hash(i, 1, seed) * 0.8) / n * TAU, l = r * (0.55 + 0.45 * hash(i, 2, seed)), sw = (hash(i, 3, seed) - 0.5) * 0.5; let px = x, py = y;
      const m = Math.max(3, Math.ceil(l / 9)); for (let j = 1; j <= m; j++) { const q = j / m, X = x + Math.cos(a + sw * q) * l * q, Y = y + Math.sin(a + sw * q) * l * q; g.line(Math.round(px), Math.round(py), Math.round(X), Math.round(Y), C[q < 0.35 ? 3 : q < 0.75 ? 2 : 1]); px = X; py = Y; }
    }
  }
  /** the cell of the place itself */
  const dividing = (W, H) => { const i = inst('division'), m = i && i._st && i._st().m; return m && m.R && m.W === W && m.H === H ? { x: m.cx, y: m.cy, r: m.R } : { x: W / 2, y: H * 0.54, r: Math.min(W, H) * 0.42 }; };
  film('slide>division', { ms: 1900, open: 0.86, sound: 'micro.in', draw(g, u, F) {
    const { W, H, S } = F, T = pad(1, W, H), t = V6.t, D = dividing(W, H), r = F.rect || { x: W / 2 - 14, y: H / 2 - 14, w: 28, h: 28 }, p = mid(r), r0 = Math.min(r.w, r.h) / 2 * 0.8, k = seg(u, 0, 0.5), e = soft(k), z = expo(1, D.r / r0, e), m = mix(p, D, soft(Math.min(1, k * 1.3))); m.x = hold(m.x, p.x, z, W); m.y = hold(m.y, p.y, z, H);
    if (!S.crowd) { S.crowd = swarm(26, 35, [prot(HUE.green.slice(1)), prot(HUE.rose.slice(1)), prot(TONE.division.mote)]); S.side = S.him ? Math.sign(S.him.x - D.x) || 1 : 1; }
    if (u < 0.56) {
      look(g.buf, S.old, W, H, z, p.x, p.y, m.x, m.y, blocks(u, [[0, 1], [0.44, 1]]));
      if (u > 0.2) { ON[3] = 1 - seg(u, 0.2, 0.28); ON[2] = 1 - seg(u, 0.3, 0.38); ON[1] = 1 - seg(u, 0.4, 0.48); ON[0] = 1 - seg(u, 0.36, 0.5); dyes(g, g.buf, ON); }              // the dyes go out
      if (u > 0.34) { const q = seg(u, 0.34, 0.5); T.buf.fill(0); A.sheet(T, loop(m.x, m.y, r0 * z, r0 * z), { w: lerp(3, 7, q), ramp: HUE.blue.slice(0, 5), tail: ramp(LN[0], LN[2], LN[3]), closed: true, shift: 9 * u }); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (T.buf[i] && mist(x, y) < q) g.buf[i] = T.buf[i]; }
    } else if (u < 0.92) {
      ON[1] = over(seg(u, 0.56, 0.62), 0); ON[2] = seg(u, 0.67, 0.73); ON[3] = seg(u, 0.77, 0.83); ON[0] = seg(u, 0.8, 0.92);
      const q = blocks(u, [[0, 4], [0.585, 2], [0.61, 1], [0.67, 3], [0.695, 1]]); if (q > 1) look(T.buf, F.live(), W, H, 1, D.x, D.y, D.x, D.y, q); dyes(g, q > 1 ? T.buf : F.live(), ON);
      const o = 1 - seg(u, 0.72, 0.84); if (o > 0) { T.buf.fill(0); A.sheet(T, loop(D.x, D.y, D.r, D.r), { w: 7, ramp: HUE.blue.slice(0, 5), tail: ramp(LN[0], LN[2], LN[3]), closed: true, shift: 9 * u }); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (T.buf[i] && mist(x, y) < o) g.buf[i] = T.buf[i]; }
    }
    rush(g, S.crowd, seg(u, 0.44, 0.98) * 2, D.x, D.y, S.far, 1);
    ride(g, u, F, { by: v => ({ x: D.x + S.side * D.r * 0.5, y: D.y + D.r * 0.3 + Math.sin(v * 9) * 5 }), a: [0, 0.34], b: [0.58, 0.9] });
    glass(g, u, F, 0.52);
  } });
  film('cell>division', { ms: 1900, open: 0.86, sound: 'micro.in', draw(g, u, F) {
    const { W, H, S } = F, T = pad(1, W, H), t = V6.t, D = dividing(W, H), p = F.rect ? mid(F.rect) : S.c, k = seg(u, 0, 0.44), wide = W > H, m = mix(p, D, soft(Math.min(1, k * 1.3))), z = expo(1, 5.5, Math.pow(k, 1.6)); m.x = hold(m.x, p.x, z, W); m.y = hold(m.y, p.y, z, H);
    if (!S.crowd) { S.crowd = swarm(26, 37, [prot(HUE.green.slice(1)), prot(HUE.bone.slice(1)), prot(TONE.division.mote)]); S.side = S.him ? Math.sign(S.him.x - D.x) || 1 : 1; }
    const A0 = 0.14, d = D.r * 0.52, part = soft(seg(u, 0.42, 0.56)) * d * Math.sin(A0), up = soft(seg(u, 0.5, 0.72)) * d * Math.cos(A0), end = seg(u, 0.72, 0.86);       // where the place has its two (poles(), micro-slide.js)
    if (u < 0.6) { if (u < 0.5) { look(g.buf, S.old, W, H, z, p.x, p.y, m.x, m.y, 1); lamp(g, seg(u, 0.12, 0.46)); } else g.buf.fill(NIGHT[0]); }
    else if (u < 0.92) { ON[1] = seg(u, 0.74, 0.86); ON[2] = seg(u, 0.6, 0.68); ON[3] = seg(u, 0.7, 0.78); ON[0] = seg(u, 0.8, 0.92); const q = blocks(u, [[0, 5], [0.63, 3], [0.66, 2], [0.69, 1]]); if (q > 1) look(T.buf, F.live(), W, H, 1, D.x, D.y, D.x, D.y, q); dyes(g, q > 1 ? T.buf : F.live(), ON); }
    /* the one centre shoots out its fibres; then it is two, side by side, and they go to the edge of the nucleus, where the
       place begins: what they do there, the spindle, is its own story */
    if (u > 0.16 && end < 1) {
      T.buf.fill(0); const l = lerp(D.r * 1.5 * over(seg(u, 0.16, 0.42), 1.1), D.r * 0.5, soft(seg(u, 0.44, 0.7))), x = m.x - (wide ? 0 : up), y = m.y - (wide ? up : 0);
      for (const s of [-1, 1]) aster(T, x + (wide ? s * part : 0), y + (wide ? 0 : s * part), l, 26, s < 0 ? 3 : 8, HUE.green);
      for (const s of [-1, 1]) { const q = s * Math.max(2, part), X = Math.round(x + (wide ? q : 0)), Y = Math.round(y + (wide ? 0 : q)), r = part > 4 ? 4 : 5; T.ell(X, Y, r, r, HUE.green[4]); T.ell(X, Y, r - 2, r - 2, HUE.green[5]); T.ell(X - 1, Y - 1, 1, 1, WHITE); }
      for (let y2 = 0, i = 0; y2 < H; y2++) for (let x2 = 0; x2 < W; x2++, i++) if (T.buf[i] && (end <= 0 || mist(x2, y2) >= end)) g.buf[i] = T.buf[i];
    }
    rush(g, S.crowd, seg(u, 0.4, 0.98) * 2, D.x, D.y, S.far, 1);
    ride(g, u, F, { by: v => ({ x: D.x + (wide ? 0 : D.r * 0.6 * S.side), y: D.y + D.r * (wide ? 0.62 : 0.1) + Math.sin(v * 9) * 5 }), a: [0, 0.34], b: [0.62, 0.92] });
    glass(g, u, F, 0.5);
  } });

  /* ----------------------------------------------- the thread, and the letters
     The spools drop off one by one and the thread between them draws straight,
     until it is the double helix that lies in the next place, turn for turn. */
  const GROOVE = TAU * 0.36, OLD5 = HUE.blue.slice(1), NEW5 = HUE.rose.slice(1);
  /** DNA along a wave: J = { L, tall, W, H, c: its middle line, amp, wl, off, w, turn, phase, th }. Right-handed, as in art.helix */
  function twist(g, J) {
    const { L, tall, H, c, w, turn: tn, th } = J, st = 0.6, h = w / 2, r = (th - 1) / 2, run = w > 14 ? Math.max(1, Math.round(w * 0.11)) : 1, gap = tn / 10;
    const put = (s, q, n, C) => { const o = (n - 1) / 2, x = Math.round((tall ? c - q : s) - o), y = Math.round((tall ? H - s : c - q) - o); if (n < 2) g.p(x, y, C); else g.r(x, y, n, n, C); };
    const way = s => Math.sin((s - L / 2) / J.wl * TAU + J.off) * J.amp;
    for (const front of [false, true]) {
      if (w > 7) for (let i = Math.floor(-6 / gap); i * gap < L + 6; i++) {
        const s = i * gap + ((J.s0 || 0) % gap), a = s / tn * TAU + J.phase, z = Math.sin(a) + Math.sin(a + GROOVE); if (z > 0 !== front) continue;
        const m = way(s), p = m + Math.cos(a) * h, q = m + Math.cos(a + GROOVE) * h, n = i & 7, k = n < 2 ? 'A' : n < 4 ? 'C' : n < 5 ? 'T' : 'G', C1 = A.LETTER[k], C2 = A.LETTER[A.pair(k)], e = q > p ? 1 : -1, half = (p + q) / 2, far = front ? 1 : 0;
        for (let v = p; e * v < e * q; v += e) { const C = e * v < e * half ? C1 : C2; if (tall) g.r(Math.round(c - v), Math.round(H - s - run / 2), 1, run, C[far]); else g.r(Math.round(s - run / 2), Math.round(c - v), run, 1, C[far]); }
      }
      if (front && w > 9) for (const o of [0, GROOVE]) for (let s = -6; s < L + 6; s += st) { const a = s / tn * TAU + J.phase + o; if (Math.sin(a) > 0) put(s, way(s) + Math.cos(a) * h, th + 2, INK); }
      for (const o of [0, GROOVE]) { const R = o ? NEW5 : OLD5; for (let s = -6; s < L + 6; s += st) { const a = s / tn * TAU + J.phase + o, z = Math.sin(a); if (z > 0 !== front) continue; put(s, way(s) + Math.cos(a) * h, th, R[z > 0.55 ? 4 : z > 0 ? 3 : z > -0.6 ? 1 : 0]); } }
    }
  }
  /** a spool, r px: eight round parts, and the thread 1.65 times round it */
  const spool = (r, side) => A.memo(['mt-spool', r, side].join(), () => {
    const e = r * 0.34, h = r * 0.66, n = Math.ceil(r * 1.35) + 2, s = new V6.Surface(n * 2 + 1, n * 2 + 1), B = HUE.bone, m = Math.max(3, r * 0.3);
    for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) {
      const u = x - n, v = y - n, q = u / r, qb = u / (r + m * 0.5); let c = 0;
      if (Math.abs(q) <= 1) { const w = Math.sqrt(1 - q * q), top = -h, d = (u * u) / (r * r) + ((v - top) * (v - top)) / (e * e), lobes = Math.cos(Math.asin(q) * 4) * 0.5; if (d <= 1) c = B[clamp(Math.floor(4.4 - d * 0.9 + Math.cos(turn(v - top, u * e / r) * TAU * 4) * 0.7 * Math.sqrt(d) + (at4(x, y) - 0.5) * 0.6), 1, 5)]; else if (v > top && v < h + e * w) c = B[clamp(Math.floor(2.6 - q * 1.7 + lobes + (at4(x, y) - 0.5) * 0.8), 0, 4)]; }
      if (Math.abs(qb) <= 1) { const w = Math.sqrt(1 - qb * qb), y0 = v - e * w * 1.05; for (const t0 of [-0.42, 0.42]) { const d = y0 - t0 * h - qb * h * 0.3; if (Math.abs(d) < m * 0.62) { const p = u / (m * 1.5) + d / m * 0.8, a = p - Math.floor(p); c = Math.abs(d) > m * 0.62 - 1 ? INK : (a < 0.5 ? OLD5 : NEW5)[clamp(Math.floor(3.2 - qb * 1.6 - d / m * 1.6), 0, 4)]; } } }
      s.buf[y * s.W + x] = c;
    }
    s.ax = s.ay = n; return V6.outlined ? V6.outlined(s, INK) : s;
  });
  film('nucleus>dna', { ms: 1800, open: 0.88, sound: 'micro.in', draw(g, u, F) {
    const { W, H, S } = F, C = S.c, T = pad(1, W, H), tall = H > W, L = tall ? H : W;
    if (!S.crowd) { S.crowd = swarm(26, 42, [prot(TONE.dna.mote), prot(HUE.violet.slice(1)), prot(TONE.nucleus.mote)]); S.side = S.him ? Math.sign(S.him.x - C.x) || 1 : 1; S.J = { L, tall, W, H }; S.pop = []; }
    if (u > 0.03) spool(13, 0); if (u > 0.07) spool(24, 0); if (u > 0.11) spool(40, 0);
    const D = inst('dna'), q = D && D._st ? D._st() : null, m = q && q.m && q.m.W === W && q.m.H === H ? q.m : null, J = S.J, w1 = m ? m.w : 56, t1 = m ? m.rp * 10 : w1 * 1.7, mid1 = m ? (tall ? m.cx : m.cy) : tall ? C.x : C.y;
    if (u < 0.34) near(g, F, Math.pow(seg(u, 0, 0.34), 1.5), S.far * 0.62);
    const e = soft(seg(u, 0.2, 0.7)), Z = expo(0.42, 1.25, e), loose = soft(seg(u, 0.36, 0.72));
    if (u > 0.18 && u < 0.5) murk(g, TONE.dna.water, C.x, C.y, 5, seg(u, 0.18, 0.32));
    if (u >= 0.5 && u < 0.88) look(g.buf, F.live(), W, H, lerp(0.7, 1, soft(seg(u, 0.46, 0.66))), tall ? mid1 : C.x, tall ? C.y : mid1, tall ? mid1 : C.x, tall ? C.y : mid1, blocks(u, [[0, 6], [0.56, 5], [0.62, 4], [0.68, 3], [0.74, 2], [0.79, 1]]));
    if (u > 0.2 && u < 0.88) {
      const at = q && q.st ? q.st.psi : 0, f = m ? m.F[0] : 0, tn = lerp(15, t1, e * e), end = 0.44 + at - f / t1 * TAU, G = u < 0.32 || u > 0.74 ? T : g; if (G === T) T.buf.fill(0);
      J.c = lerp(tall ? C.x : C.y, mid1, e); J.wl = 128 * Z; J.off = 0.6 + u * 1.2; J.amp = 30 * Z * (1 - loose); J.w = lerp(5, w1, e * e); J.turn = tn; J.phase = end + (1 - e) * 9 + (L / 2) * TAU * (1 / t1 - 1 / tn); J.th = Math.max(2, Math.round(lerp(2, m ? m.th + 1 : 4, e)));
      twist(G, J);
      for (let j = -5; j <= 4; j++) {                                                                       // a spool on every bend of it, until it lets go
        const s = L / 2 + ((j + 0.5) * PI - J.off + PI) / TAU * J.wl, up = Math.sin((s - L / 2) / J.wl * TAU + J.off) > 0 ? 1 : -1, go = seg(u, 0.36 + hash(j, 1, 51) * 0.16, 0.62 + hash(j, 1, 51) * 0.16), v = go * go, z = Z * (1 + v * 2.2); if (go >= 1 || s < -60 || s > L + 60) continue;
        const a = up * J.amp + up * v * (tall ? W : H) * 0.75, along = s + (hash(j, 2, 51) - 0.5) * 90 * v, r = 15 * z, k = r < 18 ? 13 : r < 32 ? 24 : 40; stamp(G, spool(k, 0), tall ? J.c - a : along, tall ? H - along : J.c - a, r / k);
      }
      if (G === T) { const on = u < 0.32 ? seg(u, 0.2, 0.32) : 1 - seg(u, 0.74, 0.88), b = T.buf; for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (b[i] && mist(x, y) < on) g.buf[i] = b[i]; }
    }
    rush(g, S.crowd, seg(u, 0.4, 0.98) * 2, C.x, C.y, S.far, 1);
    ride(g, u, F, { by: v => ({ x: C.x + S.side * W * 0.12 * Math.cos(v * 6), y: C.y + H * 0.2 + Math.sin(v * 9) * 5 }), a: [0, 0.32], b: [0.6, 0.92] });
    glass(g, u, F, 0.44);
  } });

  /* ---------------------------------------------------- the longest way down
     Up to the gray ball, past letters and past atoms, into it: and it is not a
     ball at all. It turns into a haze, then points, then almost nothing. */
  const tile = ch => k => A.memo(['mt-tile', ch, k].join(), () => { const s = A.letterArt(ch, 2), z = Math.max(1, Math.round(SIZE[k] * 0.36 * 2) / 2), o = new V6.Surface(Math.round(s.W * z), Math.round(s.H * z)); stamp(o, s, o.W / 2, o.H / 2, z); o.ax = o.W >> 1; o.ay = o.H >> 1; return o; });
  /** a few atoms that hold together, SIZE[k] the radius of the large ones */
  const GROUP = [[[0, 0, 1, 'flame'], [-1.25, -0.5, 0.86, 'red'], [1.2, -0.7, 0.86, 'red'], [0.2, 1.35, 0.86, 'red']], [[-1, 0.3, 1, 'ice'], [0.1, -0.9, 1, 'ice'], [1.1, 0, 1, 'ice'], [0.4, 1.1, 0.86, 'red'], [-1.7, -0.8, 0.55, 'bone']], [[-0.8, 0, 1, 'blue'], [0.7, -0.4, 1, 'ice'], [1.6, 0.6, 0.55, 'bone'], [0.2, 1.1, 1, 'ice']]];
  const atoms = i => k => A.memo(['mt-atoms', i, k].join(), () => { const r = Math.max(1, SIZE[k] * 0.72), n = Math.ceil(r * 2.9) + 2, s = new V6.Surface(n * 2 + 1, n * 2 + 1); for (const q of GROUP[i]) balls(s, n + q[0] * r, n + q[1] * r, 0, Math.max(0.8, q[2] * r), 0, HUE[q[3]].slice(1), r > 2, 1); s.ax = s.ay = n; return s; });
  const HAZE = ramp(LN[1], LN[4], LN[6], LY[0], LY[1], LY[2], LY[3]), BALL = ramp(SL[2], SL[3], SL[4], SL[5], SL[6], SL[7], SL[8]);
  /** the ball that is no ball: k of it has gone to points; `gray` of it is still the ball it seemed to be, `on` of it is there */
  function orb(g, cx, cy, r, k, gray, on) {
    const W = g.W, b = g.buf, ir = 1 / r;
    for (let y = Math.max(0, Math.floor(cy - r)), y1 = Math.min(g.H - 1, cy + r); y <= y1; y++) for (let x = Math.max(0, Math.floor(cx - r)), x1 = Math.min(W - 1, cx + r); x <= x1; x++) {
      const dx = (x - cx) * ir, dy = (y - cy) * ir, d = dx * dx + dy * dy; if (d > 1 || on < 1 && mist(x, y) >= on) continue;
      if (k > 0) { const q = hash(x, y, 61); if (q < k * (1.15 + d)) { b[y * W + x] = VOID; continue; } }
      const l = 0.6 + (-0.5 * dx - 0.56 * dy + 0.66 * Math.sqrt(1 - d)) * 5.8 * (1 - k * 0.5) + (at4(x, y) - 0.5) * 0.9; b[y * W + x] = (gray > 0 && mist(x + 7, y + 3) < gray ? BALL : HAZE)[clamp(Math.floor(l), 0, 6)];
    }
  }
  const VOID = col(LN[0]);
  film('dna>atom', { ms: 3000, open: 0.84, sound: 'micro.deep', draw(g, u, F) {
    const { W, H, S } = F, t = V6.t, M = inst('atom'), st = M && M._st ? M._st().m : null, C = st ? { x: Math.round(st.cx), y: Math.round(st.cy) } : S.c, O = S.c;
    if (!S.crowd) {
      S.crowd = swarm(30, 71, ['A', 'T', 'G', 'C'].map(tile), { near: 0.36, big: 2.1 }); S.two = swarm(30, 72, [atoms(0), atoms(1), atoms(2)], { near: 0.4, big: 2.3 }); S.side = S.him ? Math.sign(S.him.x - C.x) || 1 : 1;
      const R = rng(73); S.pts = Array.from({ length: 420 }, () => { const a = R() * TAU; return { c: Math.cos(a), s: Math.sin(a), d: 0.05 + R() * 1.1, z: R(), k: (R() * 4) | 0 }; });
    }
    if (u < 0.36) { const q = near(g, F, Math.pow(seg(u, 0, 0.34), 1.45), S.far * 0.5, 1); S.ball = { x: q.x, y: q.y, r: q.rx }; if (u < 0.28 || !S.from) S.from = S.ball; }
    const B = S.ball || { x: O.x, y: O.y, r: 40 }, R0 = (S.from || B).r, ball = Math.max(B.r, expo(R0, S.far * 2.6, Math.pow(seg(u, 0.27, 0.58), 1.2))), at = mix(B, C, soft(seg(u, 0.36, 0.56)));
    if (u > 0.3 && u < 0.6) { if (u < 0.42) { const k = seg(u, 0.3, 0.4); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (mist(x, y) < k) g.buf[i] = DEEP[clamp(Math.floor((1 - y / H) * 1.6 + vn(x / 40, y / 30) * 1.6 + at4(x, y) - 0.6), 0, 2)]; } else for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) g.buf[i] = DEEP[clamp(Math.floor((1 - y / H) * 1.6 + vn(x / 40, y / 30) * 1.6 + at4(x, y) - 0.6), 0, 2)]; }
    if (u >= 0.6) {
      /* nothing. Then, one by one, the points of the place itself */
      const k = seg(u, 0.66, 0.94), b = g.buf; if (k < 1) for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (hash(x, y, 62) >= k * 1.001) b[i] = VOID;
    }
    if (u > 0.27 && u < 0.62) orb(g, at.x, at.y, ball, seg(u, 0.46, 0.61), 1 - seg(u, 0.34, 0.48), seg(u, 0.27, 0.34));
    rush(g, S.crowd, 2 * seg(u, 0.1, 0.44), O.x, O.y, S.far, 1);
    if (u < 0.62) rush(g, S.two, 2 * seg(u, 0.26, 0.6), O.x, O.y, S.far, 1);
    if (u > 0.5 && u < 0.99) {                                                                              // the points go by: fast, slower, and one is still going when it is quiet
      const D = 2.1 * out(seg(u, 0.5, 1), 2.4), fade = seg(u, 0.72, 0.99);
      for (let i = 0; i < S.pts.length; i++) { const q = S.pts[i], v = D + q.z, w = Math.floor(v); if (w < 1 && u < 0.56 && hash(i, 1, 3) > seg(u, 0.5, 0.56) || hash(i, 2, 3) < fade) continue; const z = 1 - (v - w), f = 0.16 / (0.05 + z), x = Math.round(C.x + q.c * q.d * S.far * f), y = Math.round(C.y + q.s * q.d * S.far * f); if (z < 0.25 && u < 0.68) g.r(x, y, 2, 2, PTS[q.k]); else g.p(x, y, z > 0.7 ? HAZE[2] : PTS[q.k]); }
    }
    ride(g, u, F, { by: v => ({ x: C.x + S.side * W * 0.1 * Math.cos(v * 4), y: C.y + H * 0.17 + Math.sin(v * 6) * 5 }), a: [0, 0.26], b: [0.62, 0.95], end: 0.97 });
    glass(g, u, F, 0.5);
  } });
  const DEEP = ramp(LN[1], LN[3], LN[5]), PTS = ramp(LY[1], LY[2], TP.music[2], LY[4]);

  /* ================================================================ sideways
     Not down and not up: along with something that is on its way. On a wide
     screen to the right; on a phone the way the two places lie, one above the other.
     A strip of the cell is painted between them, and the camera runs along it. */
  /** the way: its length, its breadth, and a point of it (a along, b across) on a picture whose far end is n long */
  function lane(W, H, up) { const tall = H > W; return { tall, up: tall && up, L: tall ? H : W, B: tall ? W : H }; }
  /** the strip, painted a slice a frame. `paint(s, put, i)`: slice i of its things; ground(a, b) -> colour. The new place
      begins at `end`, and for MIST px one runs into the other */
  const MIST = 68;
  function strip(V, n, ground, jobs) {
    const end = Math.round(V.L * n), N2 = end + MIST, s = V.tall ? new V6.Surface(V.B, N2) : new V6.Surface(N2, V.B), SL6 = 6, at = (a, b) => (V.tall ? [b, V.up ? N2 - a : a] : [a, b]);
    let i = 0;
    return { s, n: N2, end, at, ready: () => i >= SL6 + jobs.length, step(all) {
      do {
        if (i < SL6) { const a0 = Math.floor(N2 * i / SL6), a1 = Math.floor(N2 * (i + 1) / SL6); for (let a = a0; a < a1; a++) for (let b = 0; b < V.B; b++) { if (V.tall) { const y = V.up ? N2 - 1 - a : a; s.buf[y * V.B + b] = ground(a, b, b, y); } else s.buf[b * N2 + a] = ground(a, b, a, b); } }
        else if (jobs[i - SL6]) jobs[i - SL6](s, at); else return;
        i++;
      } while (all);
    } };
  }
  /** the camera is `cam` px along: the strip first, then the new place; one runs into the other like mist, and k of that is over */
  function along(g, V, Q, cam, live, k) {
    const { W, H, buf: b } = g, S = Q.s; cam = Math.round(cam); const d0 = cam - Q.end, more = k * MIST;
    if (V.tall) for (let y = 0; y < H; y++) {
      const a = V.up ? H - 1 - y : y, o = y * W, d = a + d0, n = Math.min(Q.n - 1, a + cam), r = (V.up ? S.H - 1 - n : n) * W;
      if (!live || d + more < MIST) b.set(S.buf.subarray(r, r + W), o);
      if (!live || d < 0) continue; const l = (V.up ? H - 1 - d : d) * W;
      if (d + more >= MIST) b.set(live.subarray(l, l + W), o); else for (let x = 0; x < W; x++) if (mist(x, a + cam) < (d + more) / MIST) b[o + x] = live[l + x];
    } else {
      const x0 = live ? clamp(-d0, 0, W) : W, x1 = live ? clamp(Math.ceil(MIST - more) - d0, 0, W) : W;                 // the strip up to x0, both up to x1
      for (let y = 0; y < H; y++) {
        const o = y * W, r = y * S.W; if (x1 > 0) b.set(S.buf.subarray(r + cam, r + cam + x1), o);
        for (let x = x0; x < x1; x++) if (mist(x + cam, y) < (x + d0 + more) / MIST) b[o + x] = live[o + x + d0];
        if (x1 < W) b.set(live.subarray(o + x1 + d0, o + W + d0), o + x1);
      }
    }
  }
  /** what lies past the edges of the old picture (near()'s R) while the camera already leaves it: the way itself, cam px along */
  function past(g, V, Q, cam, R) {
    const { W, H, buf: b } = g, S = Q.s, w = 18; cam = Math.round(cam);
    for (let y = 0; y < H; y++) for (let x = 0, dy = Math.max(R.y0 > 0.5 ? R.y0 - y : -1e3, R.y1 < H - 0.5 ? y - R.y1 : -1e3); x < W; x++) {
      const d = Math.max(dy, R.x0 > 0.5 ? R.x0 - x : -1e3, R.x1 < W - 0.5 ? x - R.x1 : -1e3); if (d < -w) continue;
      const a = clamp((V.tall ? (V.up ? H - 1 - y : y) : x) + cam, 0, Q.n - 1); if (d < 0 && mist(V.tall ? x : a, V.tall ? a : y) > 1 + d / w) continue;
      b[y * W + x] = V.tall ? S.buf[(V.up ? S.H - 1 - a : a) * W + x] : S.buf[y * S.W + a];
    }
  }
  /** things that hang in the water at three depths: the near ones pass faster */
  function drift(g, V, S, cam, k) {
    for (const q of S.near) { const a = q.a - cam * q.v; if (a < -30 || a > V.L + 30) continue; const p = V.tall ? [q.b, V.up ? g.H - a : a] : [a, q.b]; g.spr(q.s, Math.round(p[0]), Math.round(p[1])); }
  }
  const shoal = (V, n, seed, kinds, len) => { const R = rng(seed); return Array.from({ length: n }, () => { const v = [0.7, 1, 1, 1.5][(R() * 4) | 0], k = v > 1.2 ? 6 + ((R() * 2) | 0) : v < 0.9 ? 2 : 3 + ((R() * 2) | 0); let b = R() * V.B; if (v > 1.2 && Math.abs(b - V.B / 2) < V.B * 0.2) b += V.B * 0.3 * Math.sign(b - V.B / 2 || 1); return { a: V.L * 0.7 + R() * len * v, b, v, s: kinds[(R() * kinds.length) | 0](k, 1 + ((R() * 3) | 0)) }; }).sort((p, q) => p.v - q.v); };
  /** a flat sac of the ER, seen on edge, that ends in a round tip: from the side b0 to b1, at a, with its ribosomes */
  function sac(s, at, a, b0, b1, w, seed, skin, studs) {
    const d = Math.sign(b1 - b0), n = 9, one = [], two = [], sw = i => Math.sin(i * 0.8 + seed) * 5 * (i / n);
    for (let i = 0; i <= n; i++) { const b = lerp(b0, b1 - d * w, i / n); one.push(at(a - w - sw(n - i), b)); two.unshift(at(a + w - sw(n - i), b)); }
    const pts = one.concat([at(a - w * 0.72 - sw(0), b1 - d * w * 0.3), at(a - sw(0), b1), at(a + w * 0.72 - sw(0), b1 - d * w * 0.3)], two), C = A.curve(pts);
    A.sheet(s, C, { w: 8, ramp: skin, tail: TAIL });
    if (!studs) return;
    const t = at(1, 0)[0] === at(0, 0)[0] ? 1 : 0, m = at(a, 0)[t];                                       // the ribosomes sit on the outside of it, never in it
    for (let q = 8; q < C.len - 8; q += 15) { const i = Math.min(C.n - 1, Math.round(q * 2)), nn = t ? C.ny[i] : C.nx[i], v = (t ? C.y[i] : C.x[i]) - m; if (Math.abs(nn) < 0.4 || hash(q, seed, 5) < 0.2) continue; const k = 8 * Math.sign(v) * Math.sign(nn); s.spr(A.ribosome(9), Math.round(C.x[i] + C.nx[i] * k), Math.round(C.y[i] + C.ny[i] * k)); }
  }
  const cloud = (x, y) => (vn(x / 31, y / 23) * 0.65 + vn(x / 11 + 9, y / 9) * 0.35 - 0.5);

  /* ------------------------------------------------ after the messenger
     It goes out through the gate ahead of us, and then it runs off: when the
     ribosome comes into sight the messenger lies in it, between the two halves,
     and what we have followed is the end of it that leads there. */
  /** the way of the messenger, along the lane (a) and across it (b): in bends from the nucleus, and then on the very line
      on which the place has it. `into`: how far along it lies in the ribosome, `edge`: where that line comes into the frame */
  function errand(V, Q, wall) {
    const I = inst('ribosome'), m = I && I._st && I._st().m, c = V.B / 2, p = [], y0 = m ? m.y0 : c, bend = a => c + Math.sin((a - V.L / 2) / 27) * 15 * clamp(Math.abs(a - wall) / 60 - 0.15, 0, 1), from = V.L / 2 - 250;
    const low = m && m.low, end = V.tall ? Q.end + y0 - 62 : Q.end - 16,      // it bends so that it meets that line without a corner
      meet = a => (V.tall ? c + (c - 14) * Math.pow(seg(a, end - 110, end + 4), 1.5) : low ? y0 - 7 : y0 + 42 - 12 * Math.exp((a - Q.end + 12) / 20));
    for (let a = from; a < end; a += 9) p.push([a, lerp(bend(a), meet(a), soft(seg(a, end - 100, end - 12)))]);
    if (V.tall) p.push([Q.end + y0 - 46, V.B + 14]);                       // on a phone it comes in from the right: strand() in micro-protein.js has that line
    else if (low) p.push([Q.end, y0 - 7], [Q.end + 40, y0 - 7], [Q.end + 84, y0 - 7]);
    else { const x = m ? m.x0 - Math.min(88, V.L * 0.28) : V.L * 0.2; p.push([Q.end - 12, y0 + 30], [Q.end + x * 0.05, y0 + 22], [Q.end + x * 0.34, y0 + 6], [Q.end + x * 0.68, y0 - 5], [Q.end + x, y0 - 7]); }
    const P = A.curve(p), at = a => { let i = 0; while (i < P.n - 1 && P.x[i] < a) i++; return i * P.step; };
    return { P, at, thin: !low, edge: V.tall ? P.len : at(Q.end - 12), into: P.len };
  }
  film('nucleus>ribosome', { ms: 2000, open: 0.9, sound: 'micro.follow', draw(g, u, F) {
    const { W, H, S } = F, C = S.c, V = S.V || (S.V = lane(W, H, false)), c = V.B / 2, a0 = V.L / 2;
    if (!S.Q) {
      const NU = TONE.nucleus.water, CY = TONE.ribosome.water, wall = a0 - 14, T5 = HUE.teal.slice(1), up = V.tall ? -1 : 1;
      S.Q = strip(V, 1.7, (a, b, x, y) => { const l = 2.8 + cloud(x, y) * 7 + at4(x, y) - 0.5 - Math.abs(b - c) / V.B * 2.4; return (a < wall + 6 ? NU : CY)[clamp(Math.floor(a < wall + 6 ? l : l + 0.4), 0, 5)]; }, [
        (s, at) => {                                                                                     // the double wall, and the gate through it
          const g2 = 19;
          for (const d of [-1, 1]) sac(s, at, wall, d < 0 ? -12 : V.B + 12, c + d * g2, 11, 2 + d, PART.nucleus, 0);
          for (const d of [-1, 1]) for (const [o, r] of [[-17, 6], [-6, 8], [6, 8], [17, 6]]) { const p = at(wall + o, c + d * (g2 + 1 + (Math.abs(o) > 10 ? 3 : 0))); s.spr(A.memo(['mt-gate', r].join(), () => A.blob({ parts: [[0, 0, r]], ramp: T5, lump: 0.2, dith: 0.3, outline: INK })), Math.round(p[0]), Math.round(p[1])); }
          for (let i = 0; i < 14; i++) { const d = i & 1 ? 1 : -1, x = wall - 16 + i * 2.4; let p = at(x, c + d * (g2 - 5)); for (let j = 1; j < 5; j++) { const q = at(x + Math.sin(j * 1.7 + i) * 3, c + d * (g2 - 5 - j * 2.6)); s.line(Math.round(p[0]), Math.round(p[1]), Math.round(q[0]), Math.round(q[1]), T5[(i % 3) + 1]); p = q; } }
        },
        (s, at) => { [64, 118, 176].forEach((a, i) => { for (const d of [-1, 1]) sac(s, at, a0 + a, d < 0 ? -12 : V.B + 12, c + d * (34 + 12 * hash(i, d + 2, 9)), 7, i * 2 + d, PART.rough, 1); }); },
        (s, at) => { [232, 296, 372].forEach((a, i) => { if (a0 + a > V.L * 1.7 - 40) return; for (const d of [-1, 1]) sac(s, at, a0 + a, d < 0 ? -12 : V.B + 12, c + d * (40 + 16 * hash(i, d + 5, 9)), 7, i * 3 + d + 4, PART.rough, 1); }); }
      ]);
      S.near = shoal(V, 34, 81, [prot(TONE.ribosome.mote), prot(PART.rough), prot(PART.ribosome), k => A.ribosome(Math.max(3, Math.round(SIZE[k] * 2)))], V.L * 2.2);
      S.side = -1;
    }
    S.Q.step(u > 0.2);
    const cam = S.Q.end * move(seg(u, 0.22, 0.93)), v = seg(u, 0.17, 0.27);
    if (u < 0.28) near(g, F, Math.pow(seg(u, 0, 0.27), 1.5), S.far * 0.31);
    if (u > 0.17 && u < 0.95) {
      if (v >= 1) along(g, V, S.Q, cam, cam + V.L > S.Q.end ? F.live() : null, 1 - seg(S.Q.end - cam, 4, V.L * 0.2));
      else { const T = pad(1, W, H); along(T, V, S.Q, cam, null, 0); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (mist(x, y) < v) g.buf[i] = T.buf[i]; }
      drift(g, V, S, cam, v);
    }
    /* the messenger, a thread of letters: it goes ahead, and all of it takes the way its head took. Far off it is a hair,
       as the place has it; on a phone the rest of it is drawn in after the head */
    const on = Math.min(seg(u, 0.12, 0.22), 1 - seg(u, 0.78, 0.92));
    if (on > 0) {
      const E = S.E || (S.E = errand(V, S.Q, a0 - 14)), { P, edge, into } = E, len = 215, head = Math.min(into, E.at(cam + a0 + lerp(4, 30, seg(u, 0.24, 0.5))) + V.L * 0.8 * Math.pow(seg(u, 0.3, 0.52), 1.7)) + (V.tall ? (len + 20) * soft(seg(u, 0.5, 0.86)) : 0);
      const seen = s => { const i = Math.round(s / P.step), a = Math.round(P.x[i] - cam), b = Math.round(P.y[i]); X = V.tall ? b : a; Y = V.tall ? a : b; return X > -5 && Y > -5 && X < W + 5 && Y < H + 5 && (on >= 1 || mist(X, Y) < on); }; let X = 0, Y = 0;
      const s0 = Math.max(0, head - len), s1 = Math.min(head, into), wide = s => (E.thin ? (s > edge ? 1 : s > edge - 34 ? 2 : 3) : 3);
      for (const ink of [true, false]) for (let s = s0; s <= s1; s += 0.7) { const w = wide(s) + (ink ? 2 : 0); if (ink && w < 4 || !seen(s)) continue; g.r(X - (w >> 1), Y - (w >> 1), w, w, ink ? INK : PART.rna[head < into && head - s < 4 ? 4 : 2]); }
      for (let s = head; s >= s0; s -= 5) if (s <= s1 && wide(s) > 2 && seen(s)) { const L5 = A.LETTER['AUGGCCCUGUGGAUG'[Math.round((head - s) / 5) % 15]]; g.r(X - 1, Y - 1, 2, 2, L5[2]); g.p(X, Y, L5[1]); }
      if (head < Math.min(into, edge) && seen(head)) g.spr(A.protein(4, 2, PART.rna), X, Y);
    }
    ride(g, u, F, { by: w => (V.tall ? { x: C.x + 24 + Math.sin(w * 16) * 4, y: C.y - 34 } : { x: C.x - 34, y: C.y - 23 + Math.sin(w * 16) * 4 }), a: [0, 0.26], b: [0.68, 0.94], pose: 'swim' });
    glass(g, u, F, 0.5);
  } });
  /** a run: off quickly, long, and gently in */
  const RUN = { a: 0.22, c: 0.5, p: 1.5 }, ALLRUN = RUN.a / 2 + RUN.c - RUN.a + (1 - RUN.c) / (RUN.p + 1);
  const move = k => (k < RUN.a ? k * k / (2 * RUN.a) : k < RUN.c ? k - RUN.a / 2 : RUN.c - RUN.a / 2 + (1 - RUN.c) * (1 - Math.pow(1 - (k - RUN.c) / (1 - RUN.c), RUN.p + 1)) / (RUN.p + 1)) / ALLRUN;

  /* --------------------------------------------- the bubble and what carries it
     Dynein, as in the place `skeleton`: two rings under the load, each on a long
     thin stalk with its foot on the track. It walks from the ER to the Golgi; where
     the track ends it stays behind, and the bubble goes the last bit alone, to
     where the Golgi takes in what comes from the ER. */
  const DYN = [HUE.flame.slice(1), ramp(P.flameDeep, FL[0], FL[0], FL[1], FL[1])], STALK = [ramp(FL[0], FL[1], FL[1], FL[2], FL[3]), ramp(FL[0], FL[0], FL[0], FL[1], FL[1])], STEP = 46;
  const ring7 = i => A.memo(['mt-ring', i].join(), () => A.blob({ parts: Array.from({ length: 7 }, (_, j) => { const a = j / 7 * TAU + 0.2; return [Math.cos(a) * 4.6, Math.sin(a) * 4.6, 2.7]; }), ramp: DYN[i], lump: 0, dith: 0, join: 0.5 }));
  const sole = (i, tall) => A.memo(['mt-sole', i, tall].join(), () => A.blob({ parts: [[tall ? 0 : -1.2, tall ? -1.2 : 0, 2], [tall ? 0 : 1.2, tall ? 1.2 : 0, 2]], ramp: STALK[i], lump: 0, dith: 0 }));
  /** it stands at `body` on a track whose face is at b0; P2(a, b) a point of the lane in the frame; its load is at (a, b), or null when it has let go */
  function dynein(g, P2, tall, body, b0, load) {
    for (let i = 1; i >= 0; i--) {                                                                         // the feet stay where they are put down
      const n = (body + i * STEP / 2) / STEP, f = n - Math.floor(n), w = clamp((f - 0.5) * 2, 0, 1), foot = (Math.floor(n) - i / 2) * STEP + STEP * 0.22 + soft(w) * STEP, b1 = b0 - 2 - Math.sin(w * PI) * 6, ra = body + (i ? 6 : -6) + (foot - body) * 0.2, rb = b0 - 17 - i;
      A.tube(g, [P2(ra, rb + 5), P2(lerp(ra, foot, 0.45) + 1, lerp(rb, b1, 0.55)), P2(foot, b1 - 2)], { w: 2, ramp: STALK[i], ink: INK });
      const p = P2(foot, b1), r = P2(ra, rb); g.spr(sole(i, tall), p[0], p[1]);
      const top = load ? load : { a: body + 3, b: rb - 11 }; A.tube(g, [P2(ra, rb - 4), P2(lerp(ra, top.a, 0.5) - 1, rb - 7), P2(top.a, top.b)], { w: 2, ramp: STALK[i], ink: INK });
      g.spr(ring7(i), r[0], r[1]);
    }
  }
  /** a piece of track: thirteen strands seen from the side, in pairs */
  function track(s, at, a0, a1, b, r) {
    for (let v = -r; v <= r; v++) for (let a = a0; a < a1; a++) {
      const q = Math.asin(clamp(v / (r + 0.5), -1, 1)) / (TAU / 13), row = Math.round(q), x = a - row * 2.4, i = Math.floor(x / 6), e = ((x % 6) + 6) % 6, l = 3.3 - (v + r * 0.35) * (v + r * 0.35) / (r * r) * 2.2 + (i & 1 ? 0.6 : 0) - (Math.abs(q - row) > 0.4 ? 1.2 : 0) - (e < 1 ? 1.4 : 0), p = at(a, b + v);
      s.p(p[0], p[1], Math.abs(v) === r ? INK : PART.tubule[clamp(Math.round(l), 0, 4)]);
    }
  }
  film('ribosome>golgi', { ms: 2000, open: 0.9, sound: 'micro.follow', draw(g, u, F) {
    const { W, H, S } = F, C = S.c, V = S.V || (S.V = lane(W, H, true)), c = V.B / 2, a0 = V.L / 2, r = 14, b1 = c + 40;
    if (!S.Q) {
      const ER = TONE.ribosome.water, CY = TONE.cell.water, GO = TONE.golgi.water;
      S.Q = strip(V, 1.7, (a, b, x, y) => { const l = 2.6 + cloud(x, y) * 7 + at4(x, y) - 0.5 - Math.abs(b - c) / V.B * 1.6, k = (a - V.L * 1.05) / (V.L * 0.4) + cloud(x + 50, y) * 0.8; return (at4(x, y) < k ? GO : a < a0 - 30 ? ER : CY)[clamp(Math.floor(l), 0, 5)]; }, [
        (s, at) => { for (const [a, k] of [[a0 - 42, 0], [a0 - 84, 1], [a0 - 126, 2]]) { sac(s, at, a, -14, V.B + 30, 9, k * 2 + 1, PART.rough, 1); } },
        (s, at) => {                                                                                        // other ropes of the cell, behind
          const R = rng(91); for (let i = 0; i < 7; i++) { const a = a0 + R() * V.L * 1.1, b = R() * V.B, d = 60 + R() * 80, p = at(a, -10), q = at(a + d, V.B + 10); s.line(Math.round(p[0]), Math.round(p[1]), Math.round(q[0]), Math.round(q[1]), LN6); s.line(Math.round(p[0]) + 1, Math.round(p[1]), Math.round(q[0]) + 1, Math.round(q[1]), i & 1 ? SL3 : LN6); }
        },
        (s, at) => track(s, at, Math.round(a0 - 22), Math.round(V.L * 1.7) + 12, Math.round(b1), 8)
      ]);
      S.near = shoal(V, 34, 83, [prot(TONE.cell.mote), prot(PART.golgi), bubble(PART.vesicle, HUE.flame), bubble(PART.golgi, HUE.rose)], V.L * 2.2);
    }
    for (let i = 0; i < 3; i++) S.Q.step(u > 0.12);                                                        // soon: it shows as soon as the picture moves
    const cam = S.Q.end * move(seg(u, 0.24, 0.93)), v = seg(u, 0.17, 0.27), R0 = (F.rect ? F.rect.w / 2 : 14), k0 = seg(u, 0, 0.27);
    if (u < 0.28) { const free = S.Q.ready(), q = near(g, F, Math.pow(k0, 1.5), Math.max(R0, r) * 1.15, 1, free); if (free && v < 1) past(g, V, S.Q, a0 - (V.tall ? H - 1 - q.y : q.x), q); }
    if (u > 0.17 && u < 0.95) {
      if (v >= 1) along(g, V, S.Q, cam, cam + V.L > S.Q.end ? F.live() : null, Math.min(seg(u, 0.52, 0.76), 1 - 0.62 * seg(S.Q.end - cam, 4, 30)));
      else { const T = pad(1, W, H); along(T, V, S.Q, cam, null, 0); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (mist(x, y) < v) g.buf[i] = T.buf[i]; }
      drift(g, V, S, cam, v);
    }
    /* the load and its walker. `stop`: its last step on the track, with both feet down */
    const body = cam + a0, P2 = (a, b) => (V.tall ? [Math.round(b), Math.round(H - (a - cam))] : [Math.round(a - cam), Math.round(b)]), stop = Math.floor((S.Q.end - 20) / STEP * 2) * STEP / 2, off = body - stop, y0 = c - 6 + Math.sin(Math.min(body, stop) / 22) * 2.4;
    if (u > 0.16 && u < 0.95) {
      const T = u < 0.24 || u > 0.82 ? pad(1, W, H) : g; if (T !== g) T.buf.fill(0);
      if (off < V.L * 0.7) dynein(T, P2, V.tall, Math.min(body, stop), b1 - 8, off < 12 ? { a: Math.min(body, stop) + 3 + Math.max(0, off) * 0.5, b: y0 + r - 1 } : null);
      let q = P2(body, y0), n = r; if (F.dest && off > 0) { const k = Math.pow(seg(u, S.off || (S.off = u), 0.8), 1.6), d = mid(F.dest), go = S.Q.end - cam; q = [Math.round(lerp(q[0], d.x + (V.tall ? 0 : go), k)), Math.round(lerp(q[1], d.y - (V.tall ? go : 0), k))]; n = Math.round(lerp(r, F.dest.w / 2, k)); }
      S.load = { x: q[0], y: q[1], r: n }; T.spr(A.vesicle(n, { ramp: PART.vesicle, load: HUE.flame, seed: 3 }), q[0], q[1]);
      if (T !== g) { const on = Math.min(seg(u, 0.16, 0.24), 1 - seg(u, 0.82, 0.92)); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (T.buf[i] && mist(x, y) < on) g.buf[i] = T.buf[i]; }
    }
    const L = S.load || { x: V.tall ? y0 : C.x, y: V.tall ? C.y : y0 }; ride(g, u, F, { by: () => (V.tall ? { x: L.x - r - 14, y: L.y + 4 } : { x: L.x - 3, y: L.y - r - 14 }), a: [0, 0.27], b: [0.66, 0.94] });
    glass(g, u, F, 0.5);
  } });
  const LN6 = col(LN[6]), SL3 = col(SL[3]);

  /* ===================================================================== up
     Shorter, and the other way about: the place he leaves draws together inside
     its own skin until it is that part of the larger place again, which comes down
     to its size round it. Both hold to one scale, so the part is where it was
     all the while. */
  const HIDE = {
    nucleus: { C: HUE.violet.slice(1), w: 0.13, two: true }, mito: { C: PART.mito, w: 0.11, two: true }, lysosome: { C: PART.lysosome, w: 0.09 }, golgi: { C: PART.golgi, w: 0.1 }, ribosome: { C: PART.rough, w: 0.1 },
    membrane: { C: PART.membrane, w: 0.1 }, skeleton: { C: PART.tubule, w: 0.07 }, cell: { C: PART.membrane, w: 0.1 }, division: { C: HUE.plum.slice(1), w: 0.1 }, dna: { C: HUE.violet.slice(1), w: 0.08 }, atom: { C: HUE.ice.slice(1), w: 0.06 }
  };
  const rise = { ms: 1400, open: 0.86, sound: 'micro.out', draw(g, u, F) {
    const { W, H, S } = F, C = S.c, T = pad(1, W, H), d = F.dest || { x: C.x - 12, y: C.y - 10, w: 24, h: 20 }, p = mid(d), K = HIDE[F.from] || HIDE.cell;
    if (!S.crowd) S.crowd = swarm(34, 21, [prot((TONE[F.from] || TONE.cell).mote), prot((TONE[F.to] || TONE.cell).mote), prot(K.C)]);
    /* its outline: the whole frame at first, then that part of the larger place */
    const k = seg(u, 0, 0.9), e = 1 - Math.pow(1 - k, 2.1) * (1 + 0.9 * k), rx = expo(W * 0.74, d.w / 2, e), ry = expo(H * 0.74, d.h / 2, e), R = Math.sqrt(rx * ry), z = Math.sqrt(rx * ry / (d.w * d.h / 4)), m = mix(C, p, soft(Math.min(1, e * 1.1))); m.x = hold(m.x, p.x, z, W); m.y = hold(m.y, p.y, z, H);
    if (k < 1) {
      const w = clamp(R * K.w * 1.6, 3, 26), left = 1 - seg(u, 0.66, 0.88);
      if (u > 0) look(g.buf, F.live(), W, H, z, p.x, p.y, m.x, m.y, z > 1.02 ? blocks(u, [[0, 6], [0.3, 4], [0.42, 3], [0.52, 2], [0.6, 1]]) : 1);
      behind(T.buf, S.old, W, H, m.x, m.y, rx, ry, blocks(u, [[0, 1], [0.3, 2], [0.5, 1]]));
      const L = loop(m.x, m.y, rx, ry); spans(L, H);
      if (left >= 1) pour(g, T.buf); else for (let y = Math.max(0, Math.floor(m.y - ry)); y < Math.min(H, m.y + ry); y++) for (let x = Math.max(0, Math.round(X0[y])), x1 = Math.min(W - 1, X1[y]); x <= x1; x++) if (mist(x, y) < left) g.buf[y * W + x] = T.buf[y * W + x];
      if (left > 0.3) { const o = { w, ramp: K.C, tail: [INK, K.C[0], K.C[1]], closed: true }; A.sheet(g, L, o); if (K.two && w > 6) A.sheet(g, loop(m.x, m.y, rx + w * 1.35, ry + w * 1.35), o); }
    }
    rush(g, S.crowd, 2.4 - 1.8 * seg(u, 0.02, 0.8), m.x, m.y, S.far, 1);
    ride(g, u, F, { by: v => ({ x: C.x + W * 0.12 * Math.sin(v * 6 + 1), y: C.y + H * 0.14 - Math.sin(v * 5) * 8 }), a: [0, 0.4], b: [0.4, 0.86], pose: 'swim' });
    glass(g, u, F, 0.42);
  } };
  /** any other way down (Back and Forward, an address): the thing opens in its own skin */
  const sink = { draw(g, u, F) {
    const { W, H, S } = F, C = S.c, T = pad(1, W, H), K = HIDE[F.to] || HIDE.cell;
    if (!S.crowd) S.crowd = swarm(34, 25, [prot((TONE[F.from] || TONE.cell).mote), prot((TONE[F.to] || TONE.cell).mote), prot(K.C)]);
    const R = S.far * expo(0.04, 1.7, Math.pow(seg(u, 0.2, 0.88), 1.2)), w = clamp(R * 0.14, 4, 22);
    if (R < S.far + w * 3) {
      near(g, F, Math.pow(seg(u, 0, 0.6), 1.5), S.far * 0.9);
      if (u > 0.2) {
        behind(T.buf, F.live(), W, H, C.x, C.y, R * 1.05, R * 1.05, blocks(u, [[0, 6], [0.44, 5], [0.52, 4], [0.6, 3], [0.68, 2], [0.76, 1]]));
        const L = loop(C.x, C.y, R, R, a => 1 + 0.04 * Math.sin(a * 3 + u * 9)), o = { w, ramp: K.C, tail: [INK, K.C[0], K.C[1]], closed: true }; spans(L, H); pour(g, T.buf); A.sheet(g, L, o); if (K.two) A.sheet(g, loop(C.x, C.y, R + w * 1.35, R + w * 1.35), o);
      }
    }
    rush(g, S.crowd, seg(u, 0.36, 0.98) * 2, C.x, C.y, S.far, 1);
    ride(g, u, F, { by: v => ({ x: C.x + W * 0.1 * Math.cos(v * 7), y: C.y + H * 0.15 + Math.sin(v * 9) * 5 }), a: [0, 0.32], b: [0.55, 0.9] });
    glass(g, u, F, 0.44);
  } };
  const depth = id => { let n = 0; for (let d = id; d && d !== 'slide' && n < 9; n++) d = (N._defs[d] || {}).up; return n; };
  const any = Object.assign({}, rise, { draw(g, u, F) { (F.from === 'lab' || F.from === 'pond' || !N._defs[F.from] ? scopeIn : depth(F.to) > depth(F.from) ? sink : rise).draw(g, u, F); } });
  for (const id of N.places) film('*>' + id, any);

  /* =================================================================== home
     The long way out, from the last place down. The atom draws together until it is
     a point, and everything he has seen comes past from behind us and is gone in the
     distance, the smallest first: points, atoms, letters, what makes the proteins,
     whole cells, and then crystals of snow. The pond comes down to its size round
     the spot where he stands, out of focus first, and the drop bursts. */
  /** a crystal of snow, six arms, r px */
  const CRYSTAL = ramp(LY[2], LY[4], SL[9], WHITE);
  const crystal = (k, v) => A.memo(['mt-snow', k, v].join(), () => {
    const r = Math.max(0, Math.round(SIZE[k] * 1.05)), s = new V6.Surface(r * 2 + 3, r * 2 + 3), c = r + 1; s.ax = s.ay = c; if (r < 2) { s.r(c, c, r + 1, r + 1, CRYSTAL[3]); return s; }
    const line = (x0, y0, x1, y1, C) => s.line(Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1), C);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + (v & 1 ? 0 : TAU / 12), x = Math.cos(a), y = Math.sin(a); line(c, c, c + x * r, c + y * r, CRYSTAL[2]); if (r > 3) for (const q of r > 7 ? [0.42, 0.7] : [0.6]) for (const e of [-1, 1]) { const b = a + e * TAU / 6, l = r * (r > 7 ? 0.42 - (q - 0.42) * 0.5 : 0.36); line(c + x * r * q, c + y * r * q, c + x * r * q + Math.cos(b) * l, c + y * r * q + Math.sin(b) * l, CRYSTAL[1]); } }
    s.p(c, c, CRYSTAL[3]); return s;
  });
  const flake = k => A.memo(['mt-flake', k].join(), () => { const r = Math.max(0, Math.round(SIZE[k] * 0.42)), s = new V6.Surface(r * 2 + 1, r * 2 + 1); if (r < 1) s.p(0, 0, CRYSTAL[3]); else { s.ell(r, r, r, r, CRYSTAL[2]); s.ell(r - (r > 2 ? 1 : 0), r - (r > 2 ? 1 : 0), Math.max(0, r - 1), Math.max(0, r - 1), CRYSTAL[3]); } s.ax = s.ay = r; return s; });
  const small = {
    cell: (k, v) => A.memo(['mt-cell', k, v].join(), () => { const r = Math.max(1, Math.round(SIZE[k] * 1.25)); if (r < 4) return A.protein(r, v, PART.membrane); const s = new V6.Surface(r * 3 + 3, r * 2 + 3), cx = s.W >> 1, cy = r + 1, a = Math.round(r * 1.4); s.ell(cx, cy, a, r, INK); s.ell(cx, cy, a - 1, r - 1, HUE.day[3]); s.ell(cx, cy, a - 2, r - 2, LN6); s.ell(cx - Math.round(r * 0.25), cy, Math.round(r * 0.5), Math.round(r * 0.46), HUE.violet[2]); s.ell(cx - Math.round(r * 0.35), cy - Math.round(r * 0.1), Math.round(r * 0.28), Math.round(r * 0.24), HUE.violet[3]); if (r > 5) for (const [x, y] of [[0.75, -0.3], [0.6, 0.45], [-0.85, 0.35]]) s.r(Math.round(cx + x * r), Math.round(cy + y * r), Math.max(2, r >> 2), Math.max(1, r >> 3), HUE.flame[3]); s.ax = cx; s.ay = cy; return s; }),
    mito: (k, v) => A.memo(['mt-mito', k, v].join(), () => { const l = Math.max(3, SIZE[k] * 2.4); return l < 7 ? A.protein(Math.max(1, l / 3), v, PART.mito) : A.mito({ len: Math.round(l), w: Math.round(l * 0.46), turn: v * 0.8, seed: v }); }),
    ribo: k => A.ribosome(Math.max(3, Math.round(SIZE[k] * 1.9)))
  };
  /** where he stands on the pond, in art px, and the pond's own him */
  function onPond() { const p = V6.instance ? V6.instance('pond') : null, L = p && p._leo; return L && isFinite(L.x) ? { x: L.x, y: L.y - 11, f: L.facing } : null; }
  /** the drop bursts: a ring of beads, and some of them fall */
  function burst(g, x, y, k) {
    if (k <= 0 || k >= 1) return; const e = out(k, 2.4);
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + hash(i, 1, 77) * 0.3, r = 15 + 22 * e * (0.6 + 0.6 * hash(i, 2, 77)), X = Math.round(x + Math.cos(a) * r), Y = Math.round(y + Math.sin(a) * r * 0.86 + 26 * k * k); if (k > 0.45 + 0.5 * hash(i, 3, 77)) continue; const n = k < 0.3 && i % 3 === 0 ? 2 : 1; g.r(X, Y, n, n, HUE.day[i % 3 ? 4 : 5]); }
    if (k < 0.34) { const r = Math.round(16 + 12 * e); for (let i = 0; i < 40; i++) if (hash(i, 4, 77) > k * 2.6) { const a = i / 40 * TAU; g.p(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), HUE.day[4]); } }
  }
  /** his drop on a way of its own (ride() hands him over to a place that has one; the pond has none) */
  function drop(g, F, p, pose) {
    const S = F.S; if (!ME) ME = me0({ R: 16 }); const n = S.n || (S.n = { x: p.x, y: p.y }), L = ME.L, a = 'mi-' + pose;
    if (F.dt > 0) { const k = 1 - Math.exp(-10 * F.dt); ME.vx = lerp(ME.vx, (p.x - n.x) / F.dt, k); ME.vy = lerp(ME.vy, (p.y - n.y) / F.dt, k); } else ME.vx = ME.vy = 0;
    n.x = p.x; n.y = p.y; ME.x = p.x; ME.y = p.y; ME.hidden = false; if (p.f) ME.facing = p.f; else if (Math.abs(ME.vx) > 12) ME.facing = ME.vx; if (L.action !== a) L.set(a); L.update(F.dt, V6.t); ME.draw(g);
  }
  /* N.aloft: he is still in his drop. The pond leaves its own him out as long (world-pond.js), or there were two; he sits there
     a frame or so before the drop bursts, right behind it, so there is never none */
  N.aloft = false;
  const BLACK = col(LN[0]);
  film('atom>pond', { ms: 4200, open: 0.1, sound: 'micro.home', draw(g, u, F) {
    const { W, H, S } = F, C = S.c, b = g.buf;
    if (!S.sw) {
      const big = { near: 0.7, wide: 1.1, big: 1.7 }, w = { near: 0.34 };
      S.sw = [[0.08, 0.36, swarm(26, 101, [atoms(0), atoms(1), atoms(2)], big)], [0.17, 0.45, swarm(24, 102, ['A', 'T', 'G', 'C'].map(tile), big)], [0.26, 0.53, swarm(26, 103, [small.ribo, prot(HUE.violet.slice(1)), prot(HUE.blue.slice(1)), prot(HUE.green.slice(1))], big)], [0.34, 0.6, swarm(20, 104, [small.mito, bubble(PART.vesicle, HUE.flame), bubble(PART.golgi, HUE.rose), small.mito], big)], [0.42, 0.68, swarm(18, 105, [small.cell], big)], [0.5, 0.84, swarm(40, 106, [crystal, crystal, flake], { near: 0.45, big: 1.9 })], [0.56, 0.98, swarm(60, 107, [flake], w)]];
      const R = rng(108), M = inst('atom'), q0 = M && M._st ? M._st() : null, m = q0 && q0.m; S.pts = Array.from({ length: 260 }, () => { const a = R() * TAU; return { c: Math.cos(a), s: Math.sin(a), d: 0.08 + R() * 1.1, z: R(), k: (R() * 4) | 0 }; });
      S.from = S.him || { x: C.x, y: C.y, f: 1 }; S.o = m ? { x: m.cx, y: m.cy, r: m.a * (q0.bk > 0 ? 6 : 4.2) } : { x: C.x, y: C.y, r: H * 0.4 };
    }
    const O = S.o, to = onPond() || { x: C.x, y: H * 0.7, f: 1 }, c = mix(O, C, soft(seg(u, 0.04, 0.34)));
    if (u < 0.36) {
      /* what stands round the atom goes out, and the atom gets small, slowly and then with all its weight */
      const k = seg(u, 0, 0.09); if (k < 1 || !S.bare) { const q = k < 1 ? pad(1, W, H).buf : (S.bare = new Uint32Array(W * H)); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const d = Math.hypot(x - O.x, y - O.y) / O.r; q[i] = d > 0.8 && hash(x, y, 63) < k * 1.01 * clamp((d - 0.8) * 5, 0, 1) || k >= 1 && d > 1 ? BLACK : S.old[i]; } }
      look(b, k < 1 ? pad(1, W, H).buf : S.bare, W, H, expo(1, 0.012, Math.pow(seg(u, 0.03, 0.34), 1.6)), O.x, O.y, c.x, c.y, 1, BLACK);
    } else if (u < 0.74) b.fill(BLACK);
    if (u > 0.26 && u < 0.5) { const n = u < 0.36 ? 2 : u < 0.44 ? 1 : 0, x = Math.round(c.x), y = Math.round(c.y); g.p(x, y, WHITE); for (let i = 1; i <= n; i++) { const q = i > 1 ? LY[3] : LY[5]; g.p(x - i, y, q); g.p(x + i, y, q); g.p(x, y - i, q); g.p(x, y + i, q); } }      // what is left of it
    /* the pond, out of focus, and larger than it is at first */
    if (u > 0.54 && u < 0.8) {
      const k = seg(u, 0.54, 0.73), z = 1 + 0.9 * Math.pow(1 - seg(u, 0.54, 0.79), 2.2), T = pad(1, W, H).buf; look(T, F.live(), W, H, z, to.x, to.y, to.x, to.y, blocks(u, [[0, 6], [0.59, 5], [0.63, 4], [0.67, 3], [0.71, 2], [0.75, 1]]));
      if (k >= 1) b.set(T); else for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (mist(x, y) < k) b[i] = T[i];
    }
    /* everything he has seen, the other way about: from behind us, and off into the distance */
    if (u > 0.03 && u < 0.36) { const D = 1.7 * (1 - seg(u, 0.03, 0.36)), on = seg(u, 0.03, 0.1), fade = seg(u, 0.22, 0.36); for (let i = 0; i < S.pts.length; i++) { const q = S.pts[i], v = D + q.z, w = Math.floor(v); if (w < 1 || hash(i, 1, 3) > on || hash(i, 2, 3) < fade) continue; const zz = 1 - (v - w), f = 0.16 / (0.05 + zz); g.p(Math.round(c.x + q.c * q.d * S.far * f), Math.round(c.y + q.s * q.d * S.far * f), PTS[q.k]); } }
    for (const w of S.sw) { const k = seg(u, w[0], w[1]); if (k > 0 && k < 1) rush(g, w[2], 2 * (1 - k), c.x, c.y, S.far, 1); }
    /* he: beside it while it gets small, then on his way to where he stands */
    const side = S.from.x < C.x ? -1 : 1, fly = { x: C.x + side * W * 0.16 * Math.cos(u * 3), y: C.y + H * 0.1 + Math.sin(u * 17) * 7 };
    const q = mix(mix(S.from, fly, soft(seg(u, 0.06, 0.34))), to, soft(seg(u, 0.46, 0.74))), pop = 0.83; N.aloft = u < pop - 0.01;
    if (u < pop) { const land = seg(u, 0.74, 0.8); q.y -= Math.sin(land * PI) * 5; q.f = u > 0.7 ? to.f || 1 : 0; drop(g, F, q, u < 0.12 ? 'point' : u < 0.62 ? 'swim' : 'float'); } else burst(g, to.x, to.y, seg(u, pop, 0.97));
    if (S.glass && u < 0.16) glass2(g, S.glass, S.glass.y, 1 - seg(u, 0.04, 0.16), upOf(F.from), -1);
  } });
  /** a lens closes */
  function glass2(g, L, Y0, k, pic, sign) { if (k <= 0 || !pic) return; const T = pad(2, g.W, g.H), R = L.r + 5; A.lens(T, L.x, Y0, L.r, V6.t, false, pic, sign); for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const X = L.x + x, Y = Y0 + y; if (X < 0 || Y < 0 || X >= g.W || Y >= g.H) continue; const c = T.buf[Y * g.W + X]; if (c && Math.hypot(x, y) <= R * k) g.p(X, Y, c); T.buf[Y * g.W + X] = 0; } }

  /* Home from anywhere else: the place closes round him until it is only his
     drop again, and that falls onto the pond. */
  film('*>pond', { ms: 1500, open: 0.3, sound: 'micro.out', draw(g, u, F) {
    const { W, H, S } = F, C = S.c, h = S.him || { x: C.x, y: C.y, f: 1 }, to = onPond() || { x: C.x, y: H * 0.7, f: 1 }, k = seg(u, 0, 0.42), e = k * k * (2.4 - 1.4 * k), R = lerp(S.far * 2, 15, e);
    if (!S.crowd) S.crowd = swarm(44, 109, [flake, flake, crystal], { near: 0.36, big: 1.5 });
    const drop0 = { x: lerp(h.x, lerp(h.x, to.x, 0.5), soft(seg(u, 0.1, 0.45))), y: h.y - Math.sin(PI * seg(u, 0.2, 0.7)) * H * 0.12 }, fall = seg(u, 0.36, 0.76), q = mix(drop0, to, fall * fall * (3 - 2 * fall));
    if (k < 1) {
      /* the picture stands still until its circle is as small as the frame is low; then it shrinks with it, and always so that no edge of it can be seen */
      const zz = clamp(R / (Math.min(W, H) / 2), 0.2, 1), inside = (v, n) => clamp(lerp(n / 2, v, zz), Math.min(R, v) / zz, n - Math.min(R, n - v) / zz); look(pad(1, W, H).buf, S.old, W, H, zz, inside(q.x, W), inside(q.y, H), q.x, q.y, 1); disc(g, pad(1, W, H).buf, q.x, q.y, R); const n = Math.round(R); if (R < S.far * 1.4) { for (let i = 0; i < 3; i++) g.ring(Math.round(q.x), Math.round(q.y), n + i, n + i, [HUE.day[5], HUE.day[3], INK][i]); }
    }
    rush(g, S.crowd, 2 * seg(u, 0.2, 1), C.x, C.y, S.far, 1);
    N.aloft = u < 0.76; if (u < 0.78) { q.f = u > 0.55 ? to.f || 1 : h.f; drop(g, F, q, u < 0.45 ? 'swim' : 'float'); } else burst(g, to.x, to.y, seg(u, 0.78, 1));
  } });

  /* ------------------------------------------------ to one molecule, and back
     Nothing here has a skin, so there is nothing to open: the part and the place are one
     picture on two scales, z0 apart, and the smaller lies in the larger all the way: in a
     soft patch of its own water, where the two are the same thing at the same size; or
     (ball) inside the ball itself, which grows until it is everything there is. */
  const nest = (ball, dive, kinds) => ({ ms: dive ? (ball ? 2000 : 1700) : 1400, open: 0.86, sound: dive ? 'micro.in' : 'micro.out', draw(g, u, F) {
    const { W, H, S } = F, C = S.c, T = pad(1, W, H), r = (dive ? F.rect : F.dest) || { x: C.x - 12, y: C.y - 10, w: 24, h: 20 }, p = mid(r), i = inst(dive ? F.to : F.from), h = (i && i.rect && i.rect('')) || { x: C.x - W * 0.16, y: C.y, w: W * 0.32, h: 0 }, q = mid(h);
    const reach = Math.hypot(Math.max(q.x, W - q.x), Math.max(q.y, H - q.y)) * 1.06, z0 = ball ? reach / (r.w / 2) : clamp(h.w / r.w, 2, 8), k = seg(u, 0.03, 0.88), e = dive ? soft(k) * 0.55 + k * k * 0.45 : 1 - out(k, 2.2), z = expo(1, z0, e), at = z / z0;
    if (!S.crowd) S.crowd = swarm(40, ball ? 98 : 93, kinds(), { near: 0.4, big: 1.5 });
    const m = mix(p, q, soft(Math.min(1, e * 1.15))); m.x = hold(m.x, p.x, z, W); m.y = hold(m.y, p.y, z, H);
    if (at < 0.985) look(g.buf, dive ? S.old : F.live(), W, H, z, p.x, p.y, m.x, m.y, z > 1.05 ? blocks(z, [[0, 1], [2, 2], [3.4, 3], [5.5, 4]]) : 1);
    if (at >= 0.985) { if (dive && u > 0.86) g.buf.fill(0); else g.buf.set(dive ? F.live() : S.old); }
    else {
      if (ball) look(T.buf, dive ? F.live() : S.old, W, H, at, q.x, q.y, m.x, m.y, 1, 0); else look(T.buf, dive ? F.live() : S.old, W, H, at, q.x, q.y, m.x, m.y, 1);
      const lit = lerp(1, 1.9, seg(at, 0.8, 0.97));                                // ball: how far out from its middle the place can be seen. A round patch while it is small, all of it at the end
      const on = ball ? (dive ? seg(u, 0.12, 0.42) : 1 - seg(u, 0.5, 0.84)) : dive ? seg(u, 0.05, 0.34) : 1 - seg(u, 0.55, 0.86), hem = ball ? 7 : 1.5, wide = lerp(0.42, 1.5, soft(seg(at, 0.45, 1))), cx = ball ? m.x : m.x + (C.x - q.x) * at, cy = ball ? m.y : m.y + (C.y - q.y) * at, rx = ball ? r.w / 2 * z : W * at * wide, ry = ball ? rx : H * at * wide;
      for (let y = Math.max(0, Math.floor(cy - ry)), y1 = Math.min(H - 1, cy + ry); y <= y1; y++) for (let x = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(W - 1, cx + rx), o = y * W, dy = (y - cy) / ry; x <= x1; x++) { const dx = (x - cx) / rx; if (Math.min(1, (1 - Math.sqrt(dx * dx + dy * dy)) * hem) * on <= at4(x, y)) continue; const X = q.x + (x - m.x) / at, Y = q.y + (y - m.y) / at; g.buf[o + x] = ball && Math.min((lit - Math.hypot(X / W * 2 - 1, Y / H * 2 - 1)) / 0.45, Math.min(X, W - X, Y, H - Y) / 22) < at4(x, y) ? DARK : T.buf[o + x]; }      // past that there is nothing to see
    }
    rush(g, S.crowd, dive ? seg(u, 0.1, 0.94) * 2 : 2.2 - 1.9 * seg(u, 0.02, 0.84), m.x, m.y, S.far, 1);
    ride(g, u, F, { by: v => ({ x: C.x + W * 0.13 * Math.cos(v * 5 + 1), y: C.y + H * 0.2 + Math.sin(v * 8) * 5 }), a: [0, 0.34], b: [0.5, 0.9], pose: dive ? 'ride' : 'swim' });
    glass(g, u, F, 0.45);
  } });
  const DARK = col(TONE.proton.water ? TONE.proton.water[0] : V6.PAL.ladder.night[0]), wets = () => [grain('proton'), grain('water'), prot(TONE.mito.mote), grain('water')], specks = () => [grain('electron'), prot(HUE.violet), grain('electron')];
  film('mito>water', nest(false, true, wets)); film('water>mito', nest(false, false, wets)); film('water>proton', nest(true, true, specks)); film('proton>water', nest(true, false, specks));

  /** for the one film that is not in this file (micro-bang.js): what its pictures are made with, and a place as a picture, without
      him and the lenses. A place nobody has been to is built for it, on targets that are nowhere */
  const STILL = {}, nobody = () => { const S = { on: false, el: document.createElement('button'), tell() {}, side() {}, act() {}, seat: () => S }; return S; };
  function still(id) {
    const s = shell(), lo = s && s._lo && s._lo(), d = N._defs[id]; if (!lo || !d) return null;
    const box = document.createElement('div'); box.hidden = true;
    const i = inst(id) || STILL[id] || (STILL[id] = d.create({ id, layer: box, words: N.words[id], art: A, lo, clock: 9, hover: null, spot: nobody, go() {}, up() {}, home() {}, play() {}, caption() {}, keep() {} }));
    const q = new V6.Surface(lo.W, lo.H), was = [BLIND, HIM, GLASS]; BLIND = true;
    try { i.layout(Object.assign({}, lo)); i.frame(q, V6.t, 0); } catch (e) { return null; } finally { [BLIND, HIM, GLASS] = was; }
    return { buf: q.buf, rect: to => (i.rect ? i.rect(to) : null) };
  }
  N.travel = { look, hold, mist, stamp, film, still, alone() { RIDE = null; } };
})();
