'use strict';
/* v6 · space-suit.js: him in space. V6.space.astronaut(o) is Leonardo in a
   white suit and a bubble helmet, with the gravity of wherever he stands; the
   figure itself is leo.js's (his look, his hair, his poses), so his page still
   opens after five clicks on him here.

     const A = V6.space.astronaut({ x, y, g, gait, speed, min, max, ground, facing })
       g        gravity as a share of Earth's. He pushes off as hard everywhere,
                so a jump is 8 px high on Earth, 48 on the Moon, 21 on Mars
       gait     'walk', or 'bound': long slow jumps, one after the other (the Moon)
       ground   (x) => y, if the ground is not flat at y; min, max: how far he goes
       skates, suit: false (his own clothes), pack: false, helmet: false
     A.update(dt, t)          A.draw(g, { outline, shadow })
     A.goTo(x, done)          walks or bounds there       A.stop()
     A.jump(k, done)          k: 1 as high as he can (false when he is in the air)
     A.act(action, opts)      a leo.js action (L.set), standing still
     A.free(x, y)             carry him: he is drawn there, nothing pulls at him
     A.land(x)                put him back on the ground at x
     A.x, A.z (px over the ground), A.facing, A.busy, A.air, A.L (the leo.js instance)
     A.box() -> { x, y, w, h } his middle and size, for a spot's seat()
     A.onStep(x, facing), A.onLand(x, vz)   set these for footprints and dust
   Motion off: goTo ends at once; a jump holds him up there, and the next puts him down.

     V6.space.helmet(g, hx, hy, facing, { glass, frost, open })   over a head at (hx, hy)
     V6.space.figure({ action, frame, facing, suit, helmet, pack }) -> a 72 x 72 Surface,
                his middle in its middle, for V6.space.spin
     V6.space.spin(g, surface, cx, cy, angle, { outline })   turned any way, nearest pixel
     V6.space.seen   the last picture of him that a scene spun onto the stage: { s, x, y, a }. The films
                draw that same one over a ship's hull, so there is never a second of him */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.leo || !V6.space) return;
  const N = V6.space, P = V6.PAL, col = V6.col, SL = P.slate, RED = P.groton, TP = P.topic, RAD = Math.PI / 180;
  const clamp = V6.clamp, INK = P.ink;

  /* the suit: white and quilted, Groton Red at the cuffs and the collar */
  V6.leo._OUTFITS.astro = {
    name: 'Space suit', topic: null,
    top: { G: SL[5], g: SL[6], f: SL[8], F: SL[9], E: P.white },
    acc: { X: RED[1], x: RED[2], y: RED[2], Y: RED[3], Z: RED[4] },
    legs: [SL[9], SL[9], SL[8], SL[7]], feet: { K: SL[2], k: SL[3], l: SL[5], L: SL[6] }, shoes: 'boot', torso: 'puffer', sig: 'hop'
  };
  /* the jump's parts, from leo.js's hop, held as long as the gravity asks */
  const HOP = V6.leo._A.hop.frames, part = (k, d, o) => Object.assign({}, HOP[k], { up: 0, d }, o);
  V6.leo.defineAction('sp-crouch', { loop: true, still: 0, frames: [part(1, 200)] });
  V6.leo.defineAction('sp-rise', { loop: true, still: 0, frames: [part(3, 200), part(4, 260)], loopFrom: 1 });
  V6.leo.defineAction('sp-fall', { loop: true, still: 0, frames: [part(4, 200), part(5, 240)], loopFrom: 1 });
  V6.leo.defineAction('sp-land', { loop: true, still: 0, frames: [part(6, 200)] });
  V6.leo.defineAction('sp-drift', { loop: true, blink: true, still: 0, frames: [part(4, 420), part(3, 420), part(5, 420), part(3, 420)] });
  if (V6.leo.onFrame) V6.leo.onFrame((L, action, frame) => { if (L._suit && action === 'walk' && (frame === 0 || frame === 3)) L._suit.step(); });

  const GL = [col(SL[7]), col(SL[9]), col(TP.rink[2])];
  function helmet(g, hx, hy, f, o) {
    o = o || {};
    const cx = Math.round(hx), cy = Math.round(hy) + 8, r = 12, c = o.glass ? o.glass.map(x => col(x)) : GL;
    for (let a = 0; a < 360; a += 2) {
      if (o.open && Math.cos(a * RAD) * f > 0.2 && Math.sin(a * RAD) < 0.55) continue;       // the visor is up
      const x = Math.round(cx + Math.cos(a * RAD) * r), y = Math.round(cy + Math.sin(a * RAD) * r);
      g.p(x, y, a > 190 && a < 280 ? c[1] : a < 90 ? c[2] : c[0]);
    }
    if (!o.open) for (const [x, y] of [[-7, -6], [-6, -7], [-8, -5], [-5, -8], [-8, -4]]) g.p(cx + x, cy + y, c[1]);
    if (o.frost) for (let i = 0; i < 40 * o.frost; i++) { const a = V6.hash(i, 3, 5) * 6.283, q = r - 1 - V6.hash(i, 4, 5) * 5 * o.frost; g.p(Math.round(cx + Math.cos(a) * q), Math.round(cy + Math.sin(a) * q), SL[9]); }
    for (let i = -5; i <= 5; i++) g.p(cx + i, cy + r, i < 2 ? SL[8] : SL[6]);                  // the ring it locks into
  }
  function pack(g, hx, hy, f, outline) {
    const x = Math.round(hx) - (f > 0 ? 12 : -6), y = Math.round(hy) + 16;
    g.r(x - 1, y - 1, 8, 13, outline || INK);
    g.r(x, y, 6, 11, SL[7]); g.r(x, y, 6, 2, SL[9]); g.vl(f > 0 ? x : x + 5, y + 2, 9, SL[8]); g.r(x + 1, y + 4, 4, 2, RED[2]); g.hl(x + 1, y + 8, 4, SL[5]);
  }

  N.helmet = helmet;
  N.astronaut = function (o) {
    o = Object.assign({ x: 0, y: 0, g: 1, gait: 'walk', speed: 17, min: -1e4, max: 1e4, facing: 1, ground: null, helmet: true, pack: true, suit: true, shadow: '#170f15' }, o || {});
    const L = V6.leo.make({ outfit: o.suit === false ? 'base' : 'astro', x: Math.round(o.x), y: Math.round(o.y), facing: o.facing, surface: 'suit', skates: o.skates });
    const V0 = 56, G = () => 200 * o.g, play = (n, q) => { if (o.quiet !== true && V6.sound) V6.sound.play(n, q); };
    const A = { L, o, x: o.x, y: o.y, z: 0, vz: 0, vx: 0, mode: 'ground', t: 0, target: null, done: null, k: 0, onStep: null, onLand: null, glass: null };
    const floor = x => (o.ground ? o.ground(x) : o.y);
    Object.defineProperty(A, 'facing', { get: () => L.facing, set: v => { L.facing = v < 0 ? -1 : 1; } });
    Object.defineProperty(A, 'air', { get: () => A.mode === 'air' });
    Object.defineProperty(A, 'busy', { get: () => A.mode !== 'ground' || A.target !== null || L.busy });
    A.set = p => { Object.assign(o, p); };
    L._suit = { step: () => { play('suit.step'); if (A.onStep) A.onStep(L.x, L.facing); } };
    const finish = () => { const d = A.done; A.target = null; A.done = null; if (d) d(A); };
    function crouch(k) { A.k = k; A.mode = 'crouch'; A.t = 0; L.set('sp-crouch'); }
    function bound() {
      const d = A.target - A.x;
      if (Math.abs(d) < 1) { A.x = A.target; L.set('idle'); A.mode = 'ground'; finish(); return; }
      L.facing = d > 0 ? 1 : -1;
      crouch(Math.min(0.6, 0.22 + Math.abs(d) / 90));
    }
    A.goTo = (x, done) => {
      x = clamp(x, o.min, o.max);
      if (A.mode === 'free') return A;
      A.done = done || null; A.target = x;
      if (!V6.motion) { A.x = x; A.z = 0; A.mode = 'ground'; L.x = Math.round(x); L.set('idle'); finish(); return A; }
      if (A.mode !== 'ground') return A;                      // he turns that way when he lands
      L.x = Math.round(A.x);                                  // after land() the walk starts from where he is
      if (o.gait === 'bound') bound();
      else L.walkTo(Math.round(x), { speed: o.speed, onArrive: () => { A.x = L.x; finish(); } });
      return A;
    };
    A.stop = () => { A.target = null; A.done = null; if (L.busy) { L.stop(); } };
    A.jump = (k, done) => {
      if (A.mode !== 'ground' && A.mode !== 'land') return false;
      if (!V6.motion) { const up = A.z > 0; A.z = up ? 0 : Math.round(V0 * V0 * (k || 1) / (2 * G())); L.set(up ? 'idle' : 'sp-rise'); if (done) done(A); return true; }   // up in one click, down in the next
      if (L.busy) L.stop();
      A.target = null; A.done = done || null; A.vx = 0;
      crouch(k || 1);
      return true;
    };
    A.act = (a, so) => { if (L.busy) L.stop(); if (!V6.motion) A.z = 0; L.set(a, so); return A; };
    A.free = (x, y) => { if (A.mode !== 'free') { if (L.busy) L.stop(); A.mode = 'free'; A.target = null; A.done = null; } A.x = x; A.y = y; A.z = 0; return A; };
    A.land = x => { A.mode = 'ground'; A.z = 0; A.vz = 0; A.target = null; if (x !== undefined) A.x = clamp(x, o.min, o.max); L.set('idle'); return A; };
    A.update = (dt, t) => {
      if (dt > 0 && V6.motion) {
        if (A.mode === 'ground' && A.z) { A.z = 0; L.set('idle'); }     // motion came back while he was held up
        A.t += dt;
        if (A.mode === 'crouch' && A.t > 0.16) {
          A.mode = 'air'; A.t = 0; A.vz = V0 * Math.sqrt(A.k); A.z = 0.01;
          const T = 2 * A.vz / G();
          A.vx = A.target === null ? 0 : clamp((A.target - A.x) / T, -o.speed * 1.7, o.speed * 1.7);
          L.set('sp-rise'); play('suit.jump', { rate: 0.9 + 0.3 * (1 - A.k) });
        } else if (A.mode === 'air') {
          A.vz -= G() * dt; A.z += A.vz * dt; A.x = clamp(A.x + A.vx * dt, o.min, o.max);
          if (A.vz < 0 && L.action !== 'sp-fall') L.set('sp-fall');
          if (A.z <= 0) { const v = -A.vz; A.z = 0; A.vz = 0; A.mode = 'land'; A.t = 0; L.set('sp-land'); play('suit.land'); if (A.onLand) A.onLand(Math.round(A.x), v); }
        } else if (A.mode === 'land' && A.t > (A.target === null ? 0.2 : 0.1)) {
          if (A.target !== null && o.gait === 'bound') bound();
          else if (A.target !== null) { const x = A.target, d = A.done; A.mode = 'ground'; L.set('idle'); A.goTo(x, d); }
          else { A.mode = 'ground'; L.set('idle'); finish(); }
        } else if (A.mode === 'ground' && L.busy) A.x = L.x;
      }
      if (!L.busy) L.x = Math.round(A.x);
      L.update(dt, t);
      if (A.mode === 'ground' && L.busy) A.x = L.x;
    };
    const place = () => { L.x = Math.round(A.x); L.y = A.mode === 'free' ? Math.round(A.y) : Math.round(floor(A.x) - A.z); };
    A.draw = (g, d) => {
      d = d || {};
      place();
      if (A.mode !== 'free' && o.shadow && d.shadow !== false) { const w = Math.max(3, Math.round(8 - A.z / 9)), y = Math.round(floor(A.x)); g.hl(L.x - w, y, w * 2 + 1, o.shadow); g.hl(L.x - w + 2, y + 1, w * 2 - 3, o.shadow); }
      const h = L.head();
      if (o.pack) pack(g, h.x, h.y, L.facing, d.outline);
      L.draw(g, { outline: d.outline, shadow: false });
      if (o.helmet) helmet(g, h.x, h.y, L.facing, { glass: d.outline ? [d.outline, d.outline, d.outline] : A.glass, frost: A.frost, open: A.open });
    };
    A.box = () => { place(); return { x: L.x, y: L.y - 18, w: 24, h: 40 }; };
    A.head = () => { place(); return L.head(); };
    return A;
  };

  /* -------------------------------------------------- him as one picture */
  const FIG = new Map();
  N.figure = function (o) {
    o = Object.assign({ action: 'sp-drift', frame: 0, facing: 1, suit: true, helmet: true, pack: true }, o || {});
    const key = [V6.state && V6.state.look, o.action, o.frame, o.facing, o.suit, o.helmet, o.pack].join();
    if (FIG.has(key)) return FIG.get(key);
    const s = new V6.Surface(72, 72), x = 36, y = 53;
    const f = V6.leo.frame(o.suit ? 'astro' : 'base', o.action, o.frame, o.facing), h = f && f.meta && f.meta.head ? f.meta.head : [0, -34];
    const hx = x + (o.facing > 0 ? h[0] : -h[0]), hy = y + h[1] - 1;
    if (o.pack) pack(s, hx, hy, o.facing);
    V6.leo.pose(s, x, y, { outfit: o.suit ? 'astro' : 'base', action: o.action, frame: o.frame, facing: o.facing });
    if (o.helmet) helmet(s, hx, hy, o.facing);
    if (FIG.size > 60) FIG.clear();
    s.him = true; FIG.set(key, s);
    return s;
  };
  V6.on('look', () => FIG.clear());
  N.spin = function (g, s, cx, cy, ang, o) {
    const c = Math.cos(ang), q = Math.sin(ang), w = s.W, h = s.H, R = Math.ceil(Math.hypot(w, h) / 2);
    cx = Math.round(cx); cy = Math.round(cy);
    if (s.him && g === V6.screen) N.seen = { s, x: cx, y: cy, a: ang };
    const at = (x, y) => { const u = Math.floor(x * c + y * q + w / 2), v = Math.floor(-x * q + y * c + h / 2); return u >= 0 && v >= 0 && u < w && v < h ? s.buf[v * w + u] : 0; };
    const ring = o && o.outline ? col(o.outline) : 0;
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const p = at(x, y);
      if (p) g.p(cx + x, cy + y, p);
      else if (ring && (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1))) g.p(cx + x, cy + y, ring);
    }
  };
})();
