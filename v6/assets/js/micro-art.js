'use strict';
/* v6 · micro-art.js: what every place under the microscope is drawn with, and
   him in his drop of water (round eight). BUILD.md, "The microscope", has the
   rules; this header has every function.

   Units: art px, seconds, radians. Angles run clockwise on the screen (y goes
   down). A colour is '#hex' or packed (V6.col). A ramp is a list of colours, dark to
   light, any length. Everything lands on whole pixels, light comes from the upper
   left, dither is the engine's 4 x 4 matrix. Things that are drawn every frame
   take t = V6.t, which stands still while motion is off, and then stand still too.

   V6.micro.art

   COLOUR (palette.js only)
     TONE[place] = { water: 6 tones, dark to light, the ground; mote: 4, what floats in it;
                near: 5, the place's own thing; a, b, c: 5 each, its accents; glow: the lightest }.
                The membrane has two: .water outside the cell, .under inside it
     HUE.violet .blue .teal .green .rose .flame .red .ice .bone .plum .night .day   6 tones each
     PART[organelle]   the colour an organelle has in every place, 5 tones: nucleus nucleolus
                rough smooth ribosome golgi vesicle lysosome peroxisome mito tubule actin
                filament membrane centriole protein rna
     ramp(...hex) -> packed      INK, CREAM (packed): outlines, and what can be clicked

   GROUND
     water(W, H, place, o) -> { draw(g, t, camx, camy) }
                the ground of a place, two depths that drift apart, and the crowd in it.
                o = { seed, light: [u, v] where it is lightest, shares of the frame ([.3, .2]),
                bright: 0 (-1..1 lifts or sinks all of it), crowd: 1 (0: nobody), drift: [3, 1] px/s,
                only(x, y): false where nobody may float, tones: other water, 6 }.  camx, camy: a camera, px; the
                deep layer follows it by a third
     crowd(o) -> { draw(g, t, camx, camy), items }    small proteins jostling about their homes.
                o = { W, H, n, seed, ramp, r: [1, 2.6], amp: 1.6, only(x, y) }
     noise(x, y, px, seed, py) -> 0..1   smooth; wraps after px cells across (py down)

   SHAPES (Surfaces: make them once, in layout() or behind memo(), blit them every frame;
   ax, ay is their middle, so g.spr(s, x, y) puts the middle there)
     blob(o)    a lumpy lit shape. o = { parts: [[x, y, r, z], ...] or r and n (made up from seed),
                ramp, seed, lump: 0..1 (how rough), outline: colour or null, rim: colour or null,
                dith: 0..1 (.5), join: px the parts melt together (2) }
     form(w, h, f, o)   any height field, lit: f(x, y) -> px toward us, < 0 outside. o = { ramp,
                outline, rim, dith, k (contrast .6), lo (.38), pick(x, y, level, z) -> colour or
                undefined, ax, ay }
     vesicle(r, o)      a bubble of membrane, r 2..14. o = { ramp, load: ramp of what is in it or null,
                seed, coat: true (a cage on it) }
     ribosome(s, o)     two unequal halves. s: px across, 3..80; the small half is up. o = { ramp }
     mito(o)    a mitochondrion cut open. o = { len, w, turn: angle, bend: px, ramp, seed,
                pinch: 0..1 (1: two), worn }
     protein(r, seed, ramp)    a small one, r 1..12
     memo(key, fn)      fn() once, kept     outline(s, c) -> s with a line round it
     rim(s, d)  the pixels d px outside a Surface's shape; drawRim(g, rim, x, y, c) draws them with
                the Surface's middle at x, y: the cream line of a large thing
     inside(s, x, y, X, Y, pad)   is the point X, Y on s when its middle is at x, y

   LINES (drawn straight onto g, every frame if need be)
     curve(pts, o) -> C   a smooth way through [x, y] points: { n, x[], y[], nx[], ny[] (to its left),
                len }, one entry each half px. o = { closed, step (.5), sharp: true (no rounding) }
     at(C, s) -> [x, y, angle]   s px along it (wraps when closed)
     tube(g, pts or C, o)    a lit strand. o = { w: px, ramp, ink: colour or null, twist: px (a rope),
                bead: px (pairs of blocks: a microtubule), from, to: px along it, off: px }
     sheet(g, pts or C, o)   a membrane: two leaflets, heads out, tails in. o = { w: px across, 4..24,
                ramp: heads, tail: ramp, ink, closed, fill: colour between, shift: px (it flows), from, to }
     helix(g, x0, y0, x1, y1, o)   DNA, right-handed at any angle. o = { w (20), turn: px a turn (1.7 w),
                phase, a, b: ramps of the two backbones, bases: 'ATGC...' (one a rung) or null, rung: px
                between two (turn / 10), thick, ink, from, to: px along it }.  With the axis upright
                the strands in front go up to the right, like /; with it lying down they go down
                to the right. Never mirror it.
     strands(o, s) -> [[across, depth], [across, depth]]   where the two backbones are s px along

   SMALL THINGS, the same colour and shape everywhere
     mol(g, kind, x, y, size, o)   size 0: a speck, 1: 3 to 8 px, 2: large, with its parts.
                kinds: sodium (a small ball), potassium (a larger diamond), proton, calcium, chloride,
                oxygen (two joined), water, atp (three phosphates), adp (two), phosphate, amino (o.i:
                which of eight), sugar, fat, electron, peroxide
     molecule(kind, size, i) -> its Surface
     letter(g, ch, x, y, o)   a base: A T G C U. o = { size: 1 a 3 px block, 2 a 5 x 7 tile with its letter,
                up: false (its flat side below) }   LETTER[ch] = [dark, mid, light]
                pair(ch) -> the letter across from it in DNA    rna(ch) -> the one RNA pairs with it

   THE WAY UP AND THE WAY DOWN
     lens(g, x, y, r, t, on, pic, sign)   the microscope's round glass, r 11 or more, with a picture of
                a place in it: pic 'lab' 'slide' 'cell' 'nucleus' 'dna' 'atom' 'mito' 'water'; sign: -1 a minus on
                its rim, 1 a plus, 0 nothing
     DOWN[place]   the picture of the next place down: 'slide' to 'dna' have one. The atom and the side
                rooms have none: they are as far in as that way goes
     way(api, { next }) -> { S, I, x, y, y2, r, lit, layout(lo), draw(g, t), rect(), clear(x, y, gap), has, has2 }
                the spots 'up' (S) and 'in' (I, null in a side room) and their two lenses on one arm, in the same
                corner of every place, the first two stops of the Tab key. Call layout and draw, and give
                rect() for rect(up). next() -> the spot of the thing that leads down: the lens 'in' does what a
                click on that does. The two are lit together: draw the thing's cream line while S.on || way.lit
     beckon(g, x, y, rx, ry, t, seed, E)   the invitation of a thing that leads down, and of nothing else: a soft
                cream ring that leaves its edge every 4.6 s. Still, dotted, while motion is off.
                E: the edge as points, if it is not an ellipse

   A PROCESS
     run(steps, o) -> R    a process a visitor clicks through.
                steps: [{ d: seconds, start(R), at(u, R) with u 0..1 every frame, end(R) }, ...]
                o = { spot: S (the one that drives it: its el.dataset.steps gets the count, .step the
                one shown), words: W0[place].steps, rest: words before the first, loop: true, reset(R) }
       R.next() what a click does: starts the next step, or finishes the one that plays; after the
                last one reset() and the first again. Motion off: a step is over at once.
       R.update(dt) every frame    R.i (-1 at rest)  R.u  R.on (it plays)  R.t (s since it ended)
       R.reset(quiet)  back to rest    R.is(i) is step i the one shown    R.done(i) is it behind us

   SHAPES TO CLICK, where boxes would overlap
     shapes(api, list) -> H   list: [{ S, has(x, y) -> bool }, ...], what is in front first. S is the
                api.spot; seat it as ever (its box places the card and the focus), but the pointer
                goes by has(). Call H.pointer(e) first in pointer(e) (true: it was one of them),
                H.frame() at the end of frame(), H.clear() in leave().

   V6.micro.me(o) -> him, in his lab coat with the goggles on, in a drop of water 33 px across.
     o = { x, y, R: 16 }        x, y: the drop's middle
     .fit(lo)       after every layout(), and after way.layout(lo): the frame it stays in, clear of his name and the lenses
     .goTo(x, y, done)          swims there (.speed px/s, 46)        .at(x, y) puts him there
     .hold(fn, pose)            fn() -> [x, y]: he goes along with that until .let()
     .push(dx, dy)              a shove, px/s     .wobble(k)  shakes the drop, k 0..1
     .act(pose, s)              float swim hold ride wave point look cheer gasp sit, for s seconds
     .look(x, y) or .look(null) where he turns his eyes and himself
     .update(dt, t)   .draw(g, { outline })   .box() -> { x, y, w, h } for S.seat(x, y, w, h)
     .busy  .x .y .vx .vy .facing  .L (the leo.js one)  .hidden: true and he is not drawn
     .key(ev) .keyup(ev) .blur() .leave()   the arrow keys push the drop about: call them from the
                place's own; key returns true when it was one of his. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.micro || !V6.Surface || !V6.leo) return;
  const { col, bay, hash, clamp, lerp, rng } = V6, N = V6.micro, P = V6.PAL, TAU = Math.PI * 2;
  const SL = P.slate, PL = P.plum, FL = P.flame, SK = P.skin, TP = P.topic, LN = P.ladder.night, LD = P.ladder.dusk, LY = P.ladder.day, RED = P.groton;
  const ramp = (...a) => (Array.isArray(a[0]) ? a[0] : a).map(c => col(c));
  const INK = col(P.ink), CREAM = col(P.cream), WHITE = col(P.white);

  /* -------------------------------------------------------------- colours */
  const HUE = {
    violet: ramp(LD[0], TP.music[0], TP.music[1], TP.music[2], TP.music[3], P.white),
    blue: ramp(LN[2], TP.rink[0], TP.rink[1], TP.rink[2], TP.rink[3], SL[9]),
    teal: ramp('#0d2a24', TP.research[0], TP.research[1], TP.research[2], TP.research[3], SL[9]),
    green: ramp('#0d2a24', TP.build[0], TP.build[1], TP.build[2], TP.build[3], LY[5]),
    rose: ramp(P.flameDeep, TP.shared[0], TP.shared[1], TP.shared[2], TP.shared[3], FL[5]),
    flame: ramp(P.flameDeep, FL[0], FL[1], FL[2], FL[3], FL[4]),
    red: ramp(P.flameDeep, RED[0], RED[1], RED[2], RED[3], RED[4]),
    ice: ramp(SL[2], SL[4], SL[6], SL[7], SL[8], SL[9]),
    bone: ramp(PL[2], PL[3], PL[4], PL[5], PL[6], PL[7]),
    plum: ramp(PL[0], PL[1], PL[2], PL[3], PL[4], PL[5]),
    night: ramp(LN[1], LN[2], LN[3], LN[4], LN[5], LN[6]),
    day: ramp(LN[6], LY[0], LY[1], LY[2], LY[3], LY[4])
  };
  const five = (h, k) => HUE[h].slice(k || 0, (k || 0) + 5);
  const PART = {
    nucleus: five('violet', 1), nucleolus: five('rose', 0), rough: five('blue', 1), smooth: five('teal', 1), ribosome: five('bone', 1),
    golgi: five('green', 1), vesicle: five('day', 1), lysosome: five('rose', 1), peroxisome: five('ice', 1), mito: five('flame', 1), tubule: five('ice', 1),
    actin: five('red', 1), filament: five('bone', 0), membrane: five('day', 1), centriole: five('bone', 1), protein: five('plum', 1), rna: five('rose', 1)
  };
  const tone = (water, mote, near, a, b, c, glow) => ({ water: ramp(water), mote: ramp(mote), near, a, b, c, glow: col(glow || P.white) });
  /* the grounds were measured against one another (2026-12-28, research/look.md): no two of the twelve look alike side by side */
  const TREE = ['#0d2a24', '#235a33'], RS = TP.research, BD = TP.build, RK = TP.rink;
  const TONE = {
    slide: tone([SL[6], SL[7], SL[7], SL[7], SL[8], SL[8]], [SL[5], SL[6], SL[7], SL[8]], ramp(SL[3], SL[5], SL[6], SL[8], SL[9]), five('teal'), five('violet'), five('day'), SL[9]),
    division: tone([LN[0], P.deep, P.deep, PL[1], PL[1], PL[2]], [PL[1], PL[2], PL[3], PL[4]], five('violet', 1), five('green', 1), five('bone', 1), five('plum', 1)),
    cell: tone([LN[1], LN[3], LN[4], LN[5], LN[6], RK[0]], [LN[5], LN[6], SL[3], SL[4]], PART.nucleus, PART.mito, PART.rough, PART.golgi),
    nucleus: tone([LD[0], LN[4], TP.music[0], TP.music[0], LD[1], TP.music[1]], [LD[1], TP.music[0], TP.music[1], TP.music[2]], PART.nucleus, PART.nucleolus, five('blue', 1), PART.rna),
    dna: tone([LN[6], LY[0], LY[0], LY[0], LY[1], LY[1]], [LN[6], LY[0], LY[1], LY[2]], five('blue', 1), five('rose', 1), five('violet', 1), five('green', 1), LY[5]),
    ribosome: tone([LN[4], TREE[0], RS[0], RS[0], RS[0], RS[1]], [TREE[0], RS[0], RS[1], RS[1]], PART.ribosome, PART.rough, PART.rna, five('green', 1)),
    golgi: tone([TREE[0], BD[0], BD[0], TREE[1], TREE[1], BD[1]], [BD[0], TREE[1], BD[1], BD[1]], PART.golgi, PART.vesicle, five('rose', 1), five('violet', 1)),
    mito: tone([P.flameDeep, TP.shared[0], TP.shared[0], FL[0], FL[0], LD[2]], [TP.shared[0], FL[0], LD[2], FL[1]], PART.mito, five('blue', 1), five('violet', 1), five('teal', 1)),
    membrane: tone([RK[0], RK[0], RK[0], RK[1], RK[1], RK[1]], [RK[0], RK[0], RK[1], RK[2]], PART.membrane, five('teal', 1), five('violet', 1), five('rose', 1)),
    lysosome: tone([PL[1], PL[2], PL[2], PL[3], PL[3], PL[4]], [PL[2], PL[3], PL[4], PL[4]], PART.lysosome, PART.mito, five('green', 1), five('ice', 1)),
    skeleton: tone([SL[1], SL[1], SL[2], SL[2], SL[3], SL[3]], [SL[2], SL[3], SL[4], SL[4]], PART.tubule, five('violet', 1), five('red', 1), PART.vesicle),
    atom: tone([LN[0], LN[0], LN[0], LN[1], LN[1], LN[2]], [LN[2], LN[4], LY[0], LY[0]], five('day', 1), five('flame', 1), five('ice', 1), five('violet', 1)),
    water: tone([LN[2], LN[3], LN[4], LN[5], LN[6], RK[0]], [LN[5], LN[6], RK[0], RK[1]], five('ice', 1), five('red', 1), five('blue', 1), five('day', 1)),
    proton: tone([LN[0], LN[0], P.deep, P.deep, LD[0], LD[0]], [LD[0], LD[1], TP.music[0], TP.music[1]], five('ice', 0), five('flame', 1), five('red', 1), five('violet', 1))
  };
  TONE.membrane.under = ramp(LN[2], LN[3], LN[3], LN[4], LN[4], LN[5]);         // inside the cell: water(W, H, 'membrane', { tones: TONE.membrane.under })

  /* ---------------------------------------------------------------- noise */
  function noise(x, y, px, seed, py) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, m = v => ((v % px) + px) % px, n = v => (py ? ((v % py) + py) % py : v);
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), a = m(xi), b = m(xi + 1), c = n(yi), d = n(yi + 1);
    return lerp(lerp(hash(a, c, seed), hash(b, c, seed), sx), lerp(hash(a, d, seed), hash(b, d, seed), sx), sy);
  }
  const KEPT = new Map();
  function memo(key, fn) { let v = KEPT.get(key); if (v === undefined) { if (KEPT.size > 900) KEPT.clear(); v = fn(); KEPT.set(key, v); } return v; }
  const ids = new WeakMap(); let idn = 0;
  const idOf = r => { if (!r) return 0; if (!ids.has(r)) ids.set(r, ++idn); return ids.get(r); };       // a ramp's own number, for keys

  /* ---------------------------------------------------------- lit shapes */
  const LX = -0.56, LY0 = -0.62, LZ = 0.55;                                 // the light, from the upper left and toward us
  function form(w, h, f, o) {
    o = o || {};
    const z = new Float32Array(w * h), R = ramp(o.ramp || HUE.bone), n = R.length, lo = o.lo === undefined ? 0.38 : o.lo, k = o.k === undefined ? 0.6 : o.k, di = o.dith === undefined ? 0.5 : o.dith;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) z[y * w + x] = f(x, y);
    const s = new V6.Surface(w, h), H = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : Math.max(0, z[y * w + x])), rimc = o.rim ? col(o.rim) : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (z[i] < 0) continue;
      const a = (H(x - 1, y) - H(x + 1, y)) / 2, b = (H(x, y - 1) - H(x, y + 1)) / 2, q = 1 / Math.sqrt(a * a + b * b + 1);
      const d = (a * LX + b * LY0 + LZ) * q, v = (lo + k * d) * n - 0.5;
      const lv = clamp(Math.floor(v + 0.5 + (bay(x, y) - 0.47) * di), 0, n - 1);
      let c = o.pick ? o.pick(x, y, lv, z[i]) : undefined;
      if (c === undefined) c = R[lv];
      if (rimc && d > 0.6 && (z[i - 1] < 0 || z[i - w] < 0 || x === 0 || y === 0)) c = rimc;
      s.buf[i] = col(c);
    }
    s.ax = o.ax === undefined ? w >> 1 : o.ax; s.ay = o.ay === undefined ? h >> 1 : o.ay;
    return o.outline === null ? s : V6.outlined(s, o.outline || INK);
  }
  function blob(o) {
    o = Object.assign({ seed: 1, lump: 0.35, join: 2 }, o || {});
    let parts = o.parts;
    if (!parts) {
      const R = rng(o.seed * 97 + 13), r = o.r || 6, n = o.n || 5; parts = [];
      for (let i = 0; i < n; i++) { const a = R() * TAU, d = r * (0.25 + 0.35 * R()), q = r * (0.45 + 0.25 * R()); parts.push([Math.cos(a) * d, Math.sin(a) * d, q, (R() - 0.5) * r * 0.4]); }
      parts.push([0, 0, r * 0.7, 0]);
    }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y, r] of parts) { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); }
    x0 = Math.floor(x0) - 1; y0 = Math.floor(y0) - 1;
    const w = Math.ceil(x1) - x0 + 2, h = Math.ceil(y1) - y0 + 2, e = Math.max(0.01, o.join), rough = o.lump * 1.6;
    return form(w, h, (px, py) => {
      const x = px + x0, y = py + y0; let m = 0, top = -1, sum = 0;
      for (let i = 0; i < parts.length; i++) {
        const q = parts[i], dx = x - q[0], dy = y - q[1], d = q[2] * q[2] - dx * dx - dy * dy;
        if (d < 0) continue;
        const z = Math.sqrt(d) + (q[3] || 0) + 1, ex = Math.exp(z / e); m += ex * z; sum += ex; top = Math.max(top, z);
      }
      return top < 0 ? -1 : m / sum + 2 + (rough ? (noise(x / 2.6 + 50, y / 2.6 + 50, 999, o.seed) - 0.5) * rough : 0);
    }, Object.assign({}, o, { ax: -x0, ay: -y0 }));
  }
  function protein(r, seed, R) {
    return memo(['pr', r, seed, idOf(R)].join(), () => blob({ r, n: r < 2.4 ? 2 : r < 5 ? 4 : 7, seed, ramp: R || PART.protein, lump: r < 4 ? 0 : 0.4, join: r < 4 ? 0.6 : 1.4, dith: r < 5 ? 0 : 0.35, outline: r < 3 ? null : INK }));
  }
  function vesicle(r, o) {
    o = o || {};
    const R = o.ramp || PART.vesicle, L = o.load === undefined ? HUE.flame : o.load, sd = o.seed || 0;
    return memo(['ve', r, idOf(R), idOf(L), sd, !!o.coat].join(), () => {
      const n = Math.ceil(r) + 1, w = n * 2 + 1, m = R.length;
      const s = form(w, w, (x, y) => { const d = r * r + r * 0.6 - (x - n) * (x - n) - (y - n) * (y - n); return d < 0 ? -1 : Math.sqrt(d); }, {
        ramp: R, dith: r < 5 ? 0 : 0.45, pick(x, y, lv) {
          if (r < 3.5) return undefined;
          const dx = x - n, dy = y - n, d = Math.sqrt(dx * dx + dy * dy);
          if (d > r - 1.1) return ramp(R)[clamp(lv + 1, 2, m - 1)];                   // the skin
          if (L && d < r - 1.8) { const q = noise(x / 1.9 + sd * 7, y / 1.9 + 9, 99, 31 + sd); if (q > (r < 6 ? 0.42 : 0.5)) return ramp(L)[clamp(lv, 1, L.length - 1)]; }
          return ramp(R)[clamp(lv - 1, 0, m - 1)];                                    // what we see through it
        }
      });
      if (r >= 3.5) { const g = Math.round(r * 0.45); s.p(s.ax - g, s.ay - g, WHITE); if (r > 6) { s.p(s.ax - g + 1, s.ay - g - 1, WHITE); s.p(s.ax - g - 1, s.ay - g + 1, WHITE); } }
      if (!o.coat) return s;
      const c = new V6.Surface(s.W + 4, s.H + 4); c.ax = s.ax + 2; c.ay = s.ay + 2;
      const k = Math.max(6, Math.round(TAU * (r + 1.6) / 4));
      for (let i = 0; i < k; i++) { const a = i / k * TAU, x = Math.round(c.ax + Math.cos(a) * (r + 2)), y = Math.round(c.ay + Math.sin(a) * (r + 2)); c.r(x, y, 2, 2, HUE.bone[i % 2 ? 3 : 4]); }
      c.blit(s, 2, 2);
      return c;
    });
  }
  /** the large half below, the small one a cap over it, a groove for the message between them */
  function ribosome(sz, o) {
    const R = (o && o.ramp) || PART.ribosome;
    return memo(['ri', sz, idOf(R)].join(), () => {
      const q = ramp(R);
      if (sz <= 4) return V6.sprite(sz <= 3 ? ['ab', 'bc'] : ['.ab.', 'bbbc', 'abcc', '.cc.'], { a: q[4], b: q[3], c: q[1] }, { ax: 1, ay: sz <= 3 ? 1 : 2 });
      if (sz <= 8) return V6.sprite(['.aab..', 'aabbc.', '......', 'aaabbc', 'aabbbc', 'abbbcc', '.bccc.'], { a: q[4], b: q[3], c: q[2] }, { ax: 3, ay: 4, outline: INK });      // small: drawn by hand
      const r = sz / 2, big = r * 0.62, sm = r * 0.42;
      const low = blob({ parts: [[-big * 0.42, r * 0.3, big * 0.78], [big * 0.42, r * 0.28, big * 0.74], [0, r * 0.5, big * 0.72], [0, r * 0.02, big * 0.5, 1]], ramp: R, seed: 5, lump: sz < 14 ? 0 : 0.5, dith: sz < 14 ? 0 : 0.4 });
      const up = blob({ parts: [[-sm * 0.8, -r * 0.62, sm * 0.85], [sm * 0.5, -r * 0.66, sm], [sm * 1.1, -r * 0.5, sm * 0.62]], ramp: R.slice(1).concat(R[R.length - 1]), seed: 8, lump: sz < 14 ? 0 : 0.5, dith: sz < 14 ? 0 : 0.4 });
      const W = Math.ceil(sz * 1.3) + 6, s = new V6.Surface(W, W); s.ax = s.ay = W >> 1;
      s.spr(low, s.ax, s.ay); s.spr(up, s.ax, s.ay);
      return s;
    });
  }
  /** cut open: the outer skin, the gap, the inner skin and its folds, the matrix */
  function mito(o) {
    o = Object.assign({ len: 30, w: 13, turn: 0, bend: 0, seed: 1, pinch: 0, ramp: PART.mito }, o || {});
    const R = ramp(o.ramp), hw = o.w / 2, hl = Math.max(0, o.len / 2 - hw), c = Math.cos(o.turn), s = Math.sin(o.turn), n = Math.ceil(o.len / 2 + Math.abs(o.bend) + hw * 0.4) + 3, W = n * 2 + 1;
    const pitch = o.w < 16 ? Math.max(4, Math.round(o.w * 0.36)) : clamp(Math.round(5 + (o.w - 16) * 0.09), 5, 9), DK = o.worn ? PL[2] : null, gap = o.pinch > 0.98 ? (o.pinch - 0.98) * 50 * 2 : 0;
    /* where a point is: u along the middle line, v across it, d inside the skin */
    const put = (x, y) => {
      const px = x - n, py = y - n; let u = px * c + py * s, v = -px * s + py * c;
      v -= o.bend * (1 - (u / (hl + hw)) * (u / (hl + hw))) - o.bend * 0.5;
      const sgn = u < 0 ? -1 : 1, au = Math.abs(u) - gap;
      let half = hw;
      if (o.pinch) { const k = clamp(1 - Math.abs(u) / (hw * 1.5), 0, 1); half = hw * (1 - o.pinch * k * k * (3 - 2 * k)); }
      const over = Math.max(0, Math.abs(u) - hl), d = over > 0 ? hw - Math.hypot(over, v) : half - Math.abs(v);
      return [u, v, gap && au < 0 ? -1 : d, sgn];
    };
    return form(W, W, (x, y) => { const q = put(x, y); return q[2] < 0 ? -1 : Math.sqrt(Math.max(0, hw * hw - (hw - q[2]) * (hw - q[2]))) + 0.5; }, {
      ramp: R, dith: 0.3, outline: INK, pick(x, y, lv) {
        const [u, v, d] = put(x, y), m = R.length - 1;
        if (d < 1.25) return R[clamp(lv + 1, 2, m)];                                          // the outer skin
        if (d < 2.3) return o.worn ? DK : R[0];                                                // the space between
        if (d < 3.3) return R[clamp(lv + 1, 2, m)];                                           // the inner skin
        const uu = u + hl + hw * 2 + noise(v / 3 + 20, u / 9 + 20, 99, o.seed) * 2.2, i = Math.floor(uu / pitch), f = uu - i * pitch, down = i & 1;
        const reach = o.w * (o.w < 16 ? 0.3 + 0.22 * hash(i, o.seed, 4) : 0.44 + 0.26 * hash(i, o.seed, 4)) * (o.worn ? 0.7 : 1), from = down ? hw + v : hw - v;    // each fold comes in from one side
        if (from < reach + 2.3) { if (f < 1) return R[clamp(lv + 1, 2, m)]; if (f < 2 && from < reach + 1.3) return R[0]; if (f < 3 && from < reach + 1.8) return R[clamp(lv, 1, m)]; if (from > reach + 1.2 && f < 3) return R[clamp(lv + 1, 2, m)]; }
        return R[clamp(lv - 1, 1, 2)];
      }
    });
  }
  /* --------------------------------------------------- outlines and tests */
  function rim(s, d) {
    d = d || 1;
    const W = s.W, H = s.H, b = s.buf, out = [], on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && b[y * W + x] !== 0;
    for (let y = -d; y < H + d; y++) for (let x = -d; x < W + d; x++) {
      if (on(x, y)) continue;
      if (on(x - d, y) || on(x + d, y) || on(x, y - d) || on(x, y + d)) { let near = false; for (let k = 1; k < d && !near; k++) near = on(x - k, y) || on(x + k, y) || on(x, y - k) || on(x, y + k); if (!near) out.push(x - s.ax, y - s.ay); }
    }
    return Int16Array.from(out);
  }
  function drawRim(g, r, x, y, c) { c = col(c); x = Math.round(x); y = Math.round(y); for (let i = 0; i < r.length; i += 2) g.p(x + r[i], y + r[i + 1], c); }
  function inside(s, x, y, X, Y, pad) {
    const u = Math.round(X - x) + s.ax, v = Math.round(Y - y) + s.ay; pad = pad || 0;
    for (let j = -pad; j <= pad; j += pad || 1) for (let i = -pad; i <= pad; i += pad || 1) { const a = u + i, b = v + j; if (a >= 0 && b >= 0 && a < s.W && b < s.H && s.buf[b * s.W + a]) return true; }
    return false;
  }

  /* ---------------------------------------------------------------- lines */
  function curve(pts, o) {
    o = o || {};
    if (pts.nx) return pts;
    const step = o.step || 0.5, n = pts.length, cl = !!o.closed, P0 = [], at = i => (cl ? pts[((i % n) + n) % n] : pts[clamp(i, 0, n - 1)]);
    for (let i = 0; i < (cl ? n : n - 1); i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), m = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * 2));
      for (let k = 0; k < m; k++) {
        const t = k / m, t2 = t * t, t3 = t2 * t;
        if (o.sharp) P0.push([lerp(b[0], c[0], t), lerp(b[1], c[1], t)]);
        else P0.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
      }
    }
    P0.push(cl ? P0[0] : at(n - 1));
    const X = [], Y = []; let rest = 0, len = 0;                                 // evenly spaced
    X.push(P0[0][0]); Y.push(P0[0][1]);
    for (let i = 1; i < P0.length; i++) {
      const dx = P0[i][0] - P0[i - 1][0], dy = P0[i][1] - P0[i - 1][1], l = Math.hypot(dx, dy); let s = step - rest;
      while (s <= l && l > 0) { X.push(P0[i - 1][0] + dx * s / l); Y.push(P0[i - 1][1] + dy * s / l); s += step; }
      rest = l - (s - step); len += l;
    }
    const m = X.length, C = { n: m, x: Float32Array.from(X), y: Float32Array.from(Y), nx: new Float32Array(m), ny: new Float32Array(m), len, step, closed: cl };
    for (let i = 0; i < m; i++) {
      const a = cl ? (i - 2 + m) % m : Math.max(0, i - 2), b = cl ? (i + 2) % m : Math.min(m - 1, i + 2), dx = X[b] - X[a], dy = Y[b] - Y[a], l = Math.hypot(dx, dy) || 1;
      C.nx[i] = dy / l; C.ny[i] = -dx / l;
    }
    return C;
  }
  function at(C, s) {
    let i = Math.round(s / C.step);
    i = C.closed ? ((i % C.n) + C.n) % C.n : clamp(i, 0, C.n - 1);
    return [C.x[i], C.y[i], Math.atan2(C.nx[i], -C.ny[i])];
  }
  /** how lit a flank is whose outward normal is (nx, ny): 0 in shade, 1 half, 2 lit */
  const flank = (nx, ny) => { const d = -(nx * LX + ny * LY0); return d < -0.3 ? 2 : d < 0.35 ? 1 : 0; };
  function span(C, o) { return [clamp(Math.floor((o.from || 0) / C.step), 0, C.n), o.to === undefined ? C.n : clamp(Math.ceil(o.to / C.step), 0, C.n)]; }
  function tube(g, pts, o) {
    o = o || {};
    const C = curve(pts, o), R = ramp(o.ramp || PART.tubule), m = R.length, w = o.w || 1, h = (w - 1) / 2, off = o.off || 0, [a, b] = span(C, o), hi = R[m - 1], mid = R[Math.floor(m / 2)], sh = R[Math.max(0, Math.floor(m / 2) - 1)];
    if (o.ink !== null && o.ink !== undefined && w > 1) { const c = col(o.ink); for (let i = a; i < b; i++) for (const q of [-h - 1, h + 1]) g.p(Math.round(C.x[i] + C.nx[i] * (q + off)), Math.round(C.y[i] + C.ny[i] * (q + off)), c); }
    for (let i = a; i < b; i++) {
      const s = i * C.step, nx = C.nx[i], ny = C.ny[i], lit = flank(nx, ny), dk = o.bead ? Math.floor(s / o.bead) & 1 : 0;
      if (w <= 1) { g.p(Math.round(C.x[i] + nx * off), Math.round(C.y[i] + ny * off), dk ? mid : R[m - 2]); continue; }
      for (let q = -h; q <= h + 0.01; q += 0.5) {
        let v = (lit === 2 ? q : lit === 0 ? -q : (nx * LX + ny * LY0 > 0 ? q : -q) * 0.8) / (h || 1);           // 1: the lit flank
        let c = v > 0.45 ? hi : v < -0.45 ? sh : R[m - 2];
        if (w <= 2) c = v > 0 ? R[m - 2] : mid;
        if (o.twist) { const f = ((s + q * 1.3) / o.twist % 1 + 1) % 1; if (f < 0.34) c = v > 0.45 ? mid : R[Math.max(0, Math.floor(m / 2) - 2)]; }
        if (dk) c = c === hi ? R[m - 2] : c === R[m - 2] ? mid : sh;
        g.p(Math.round(C.x[i] + nx * (q + off)), Math.round(C.y[i] + ny * (q + off)), c);
      }
    }
  }
  function sheet(g, pts, o) {
    o = o || {};
    const C = curve(pts, o), w = o.w || 6, h = w / 2, R = ramp(o.ramp || PART.membrane), T = ramp(o.tail || HUE.plum.slice(1)), m = R.length, ink = o.ink === null ? 0 : col(o.ink || INK), [a, b] = span(C, o), sf = o.shift || 0;
    const put = (i, q, c) => g.p(Math.round(C.x[i] + C.nx[i] * q), Math.round(C.y[i] + C.ny[i] * q), c);
    const d = w < 8 ? 1 : w < 13 ? 2 : Math.round(w * 0.24), pit = w < 8 ? 2 : d + 1;                                   // a head's size, and how far apart they stand
    if (ink) for (let i = a; i < b; i++) { put(i, h + 0.5, ink); put(i, -h - 0.5, ink); }
    for (let i = a; i < b; i++) {                                                                                  // what is between: the tails
      const s = i * C.step + sf, k = ((s % pit) + pit) % pit;
      for (let q = -h + d; q <= h - d; q += 0.5) put(i, q, Math.abs(q) < 0.4 && w > 5 ? T[0] : o.fill ? col(o.fill) : k < pit * 0.5 || w < 8 ? T[Math.min(2, T.length - 1)] : T[1]);
    }
    const heads = side => {
      const lit = i => flank(C.nx[i] * side, C.ny[i] * side);
      if (d === 1) { for (let i = a; i < b; i++) { const k = Math.floor((i * C.step + sf) / pit) & 1; put(i, side * (h - 0.5), R[clamp(m - 3 + lit(i) - (k ? 1 : 0), 0, m - 1)]); } return; }
      const every = Math.round(pit / C.step), first = a + ((every - Math.round(sf / C.step) % every) + every) % every, r = d / 2;
      for (let i = first; i < b; i += every) {
        const x = Math.round(C.x[i] + C.nx[i] * side * (h - r) - r + 0.5), y = Math.round(C.y[i] + C.ny[i] * side * (h - r) - r + 0.5), l = lit(i);
        if (d < 3) { g.r(x, y, 2, 2, R[clamp(m - 3 + l, 0, m - 1)]); g.p(x, y, R[clamp(m - 2 + l, 0, m - 1)]); }
        else { const e = d - 1; for (let v = 0; v < d; v++) for (let u = 0; u < d; u++) { if ((u === 0 || u === e) && (v === 0 || v === e) && d > 2) continue; g.p(x + u, y + v, R[clamp(m - 3 + l + (u + v < e ? 1 : u + v > e + 1 ? -1 : 0), 0, m - 1)]); } }
      }
    };
    heads(-1); heads(1);
  }

  /* ------------------------------------------------------------------ DNA */
  const GROOVE = TAU * 0.36;                                                 // the second backbone follows by 12 px of 34: a narrow groove, then a wide one
  function strands(o, s) {
    const w = o.w || 20, a = s / (o.turn || w * 1.7) * TAU + (o.phase || 0);
    return [[Math.cos(a) * w / 2, Math.sin(a)], [Math.cos(a + GROOVE) * w / 2, Math.sin(a + GROOVE)]];
  }
  function helix(g, x0, y0, x1, y1, o) {
    o = Object.assign({ w: 20 }, o || {});
    const len = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / len, uy = (y1 - y0) / len, px = uy, py = -ux, turn = o.turn || o.w * 1.7, th = o.thick || Math.max(1, Math.round(o.w / 7)), ink = o.ink === null || o.w < 11 ? 0 : col(o.ink || INK), dim = o.w < 11 && !o.bases;
    const A = ramp(o.a || HUE.blue.slice(1)), B = ramp(o.b || HUE.rose.slice(1)), a = Math.max(0, o.from || 0), b = Math.min(len, o.to === undefined ? len : o.to), rung = o.rung || Math.max(turn / 10, o.w < 11 ? 3 : 0), D = Object.assign({}, o, { turn });
    const dot = (s, q, c, z) => { const r = (z - 1) / 2, x = Math.round(x0 + ux * s + px * q - r), y = Math.round(y0 + uy * s + py * q - r); if (z < 2) g.p(x, y, c); else g.r(x, y, z, z, c); };
    const back = (front) => {
      for (const k of [0, 1]) {
        const R = k ? B : A, m = R.length;
        if (ink && front) for (let s = a; s <= b; s += 0.5) { const q = strands(D, s)[k]; if (q[1] > 0) dot(s, q[0], ink, th + 2); }
        for (let s = a; s <= b; s += 0.5) { const q = strands(D, s)[k]; if ((q[1] > 0) !== front) continue; const v = q[1] > 0.55 ? m - 1 : q[1] > 0 ? m - 2 : q[1] > -0.6 ? 1 : 0; dot(s, q[0], R[Math.max(0, v)], th); }
      }
    };
    back(false);
    if (o.w >= 5) for (let i = Math.ceil(a / rung), n = 0; i * rung <= b; i++, n++) {
      const s = i * rung, [p, q] = strands(D, s), ch = o.bases ? o.bases[i % o.bases.length] : null, c1 = ch ? LETTER[ch] : null, c2 = ch ? LETTER[pair(ch)] : null, mid = (p[0] + q[0]) / 2, far = p[1] + q[1] < 0;
      const run = (u, v, c) => { const e = v > u ? 1 : -1; for (let z = u; e * z <= e * v; z += e * 0.5) dot(s, z, c, 1); };
      run(p[0], mid, c1 ? c1[far ? 0 : 1] : dim ? A[0] : HUE.bone[far ? 0 : 2]); run(q[0], mid, c2 ? c2[far ? 0 : 1] : dim ? B[0] : HUE.bone[far ? 0 : 1]);
    }
    back(true);
  }

  /* --------------------------------------------------- ions and molecules */
  const LETTER = { A: ramp(BD[1], BD[2], BD[3]), T: ramp(FL[1], FL[2], FL[3]), G: ramp(TP.music[1], TP.music[2], TP.music[3]), C: ramp(RK[1], RK[2], RK[3]), U: ramp(TP.shared[1], TP.shared[3], P.white) };
  const pair = ch => ({ A: 'T', T: 'A', G: 'C', C: 'G', U: 'A' })[ch] || ch, rna = ch => ({ A: 'U', T: 'A', G: 'C', C: 'G', U: 'A' })[ch] || ch;
  const FACE = { A: ['.x.', 'x.x', 'xxx', 'x.x', 'x.x'], T: ['xxx', '.x.', '.x.', '.x.', '.x.'], G: ['.xx', 'x..', 'x.x', 'x.x', '.xx'], C: ['.xx', 'x..', 'x..', 'x..', '.xx'], U: ['x.x', 'x.x', 'x.x', 'x.x', 'xxx'] };
  function letterArt(ch, size, up) {
    return memo(['le', ch, size, !!up].join(), () => {
      const c = LETTER[ch], s = new V6.Surface(size < 2 ? 3 : 7, size < 2 ? 4 : 9);
      if (size < 2) { s.r(0, 0, 3, 4, c[1]); s.hl(0, up ? 3 : 0, 3, c[2]); s.hl(0, up ? 0 : 3, 3, c[0]); }
      else {
        s.r(0, 0, 7, 9, c[1]); s.hl(0, 0, 7, c[2]); s.vl(0, 0, 9, c[2]); s.hl(0, 8, 7, c[0]); s.vl(6, 0, 9, c[0]);
        const f = FACE[ch]; for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (f[y][x] === 'x') { s.p(x + 2, y + 2, P.deep); }
        for (const x of [0, 6]) s.p(x, up ? 0 : 8, 0);                                          // the end that faces its pair is cut
      }
      s.ax = s.W >> 1; s.ay = s.H >> 1;
      return size < 2 ? s : V6.outlined(s, INK);
    });
  }
  function letter(g, ch, x, y, o) { o = o || {}; g.spr(letterArt(ch, o.size || 1, o.up), Math.round(x), Math.round(y)); }

  const AMINO = [[HUE.flame, 3], [HUE.blue, 3], [HUE.green, 3], [HUE.violet, 3], [HUE.teal, 3], [HUE.rose, 3], [HUE.bone, 3], [HUE.day, 3]];
  const ball = (r, R, dy) => blob({ parts: [[0, dy || 0, r]], ramp: R, lump: 0, dith: 0 });
  const three = (R, k) => ({ a: R[k + 1], b: R[k], c: R[k - 1] });
  const MOL = {
    sodium: s => (s < 1 ? spk(HUE.blue[3], 1) : s < 2 ? V6.sprite(['.a.', 'abb', '.bc'], three(HUE.blue, 3)) : ball(3.4, HUE.blue.slice(1))),
    potassium: s => (s < 1 ? spk(HUE.violet[3], 1) : s < 2 ? V6.sprite(['..a..', '.abb.', 'abbbc', '.bbc.', '..c..'], three(HUE.violet, 3)) : form(11, 11, (x, y) => { const d = 5.4 - Math.abs(x - 5) - Math.abs(y - 5); return d < 0 ? -1 : d * 0.9 + 1; }, { ramp: HUE.violet.slice(1), dith: 0 })),
    proton: s => (s < 1 ? spk(HUE.flame[5], 1) : s < 2 ? V6.sprite(['ab', 'bc'], { a: FL[5], b: FL[4], c: FL[3] }) : V6.sprite(['.aaa.', 'aabaa', 'abbbc', 'aabac', '.ccc.'], { a: FL[4], b: FL[5], c: FL[2] }, { outline: INK })),
    calcium: s => (s < 1 ? spk(HUE.teal[4], 1) : s < 2 ? V6.sprite(['aab', 'abb', 'bbc'], three(HUE.teal, 4)) : ball(4.2, HUE.teal.slice(1))),
    chloride: s => (s < 1 ? spk(HUE.green[3], 1) : s < 2 ? V6.sprite(['.aa.', 'abbb', 'bbbc', '.cc.'], three(HUE.green, 3)) : ball(4.6, HUE.green.slice(1))),
    electron: s => (s < 1 ? spk(LY[4], 1) : s < 2 ? V6.sprite(['.a.', 'aba', '.a.'], { a: LY[1], b: LY[5] }) : V6.sprite(['..a..', '.aba.', 'abbba', '.aba.', '..a..'], { a: LY[1], b: LY[5] })),
    oxygen: s => (s < 1 ? spk(RED[4], 2) : s < 2 ? V6.sprite(['.aa..', 'abbaa', 'bbabb', '.bbbc', '..cc.'], { a: RED[4], b: RED[3], c: RED[1] }) : (() => { const at = () => blob({ parts: [[0, 0, 4.2]], ramp: HUE.red.slice(1), lump: 0, dith: 0 }), b = new V6.Surface(19, 14); b.spr(at(), 13, 6); b.spr(at(), 6, 7); b.ax = 9; b.ay = 7; return b; })()),      // two balls, so that it reads as two atoms
    peroxide: s => (s < 1 ? spk(RED[4], 2) : s < 2 ? V6.sprite(['w.....', '.aa...', 'abbaa.', 'bbabb.', '.bbbc.', '.....w'], { a: RED[4], b: RED[3], c: RED[1], w: SL[8] }) : blob({ parts: [[-2.6, 0.6, 3.2], [2.6, -0.6, 3.2], [-5.4, -2.6, 1.7, 1], [5.4, 2.6, 1.7, 1]], ramp: HUE.red.slice(1), lump: 0, join: 0.4, dith: 0 })),
    /* its oxygen is as red as the gas it came from (micro-energy.js draws the two becoming it) */
    water: s => (s < 1 ? spk(LY[2], 1) : s < 2 ? V6.sprite(['.aa.', 'abbb', 'w.bw'], { a: RED[4], b: RED[3], w: SL[9] }) : blob({ parts: [[0, -1, 3.4], [-3, 2, 1.6, 1], [3, 2, 1.6, 1]], ramp: HUE.red.slice(1), lump: 0, join: 0.4, dith: 0 })),
    phosphate: s => (s < 1 ? spk(FL[3], 1) : s < 2 ? V6.sprite(['ab', 'bc'], { a: FL[4], b: FL[3], c: FL[1] }) : ball(2.6, HUE.flame.slice(1))),
    adp: s => atp(s, 2), atp: s => atp(s, 3),
    sugar: s => (s < 1 ? spk(SK[2], 1) : s < 2 ? V6.sprite(['.aa.', 'abbc', '.cc.'], { a: SK[3], b: SK[2], c: SK[0] }) : V6.sprite(['..aa..', '.abba.', 'abbbbc', 'abbbbc', '.bbbc.', '..cc..'], { a: SK[3], b: SK[2], c: SK[0] }, { outline: INK })),
    fat: s => (s < 1 ? spk(PL[6], 2) : V6.sprite(['aa.....', 'abbcbcb', 'abcbcbc', '.c.....'], { a: PL[7], b: PL[5], c: PL[4] })),
    amino: (s, i) => { const [H, k] = AMINO[(i || 0) & 7]; return s < 1 ? spk(H[k], 1) : s < 2 ? V6.sprite(['.a.', 'abb', '.bc'], three(H, k)) : ball(3, H.slice(1)); }
  };
  const spk = (c, w) => V6.make(w, 1, s => s.r(0, 0, w, 1, c));
  /** adenine and its sugar, then the phosphates in a row: three is loaded, two is spent */
  function atp(s, n) {
    if (s < 1) return V6.make(n, 1, q => { q.p(0, 0, HUE.teal[4]); q.r(1, 0, n - 1, 1, FL[3]); });
    if (s < 2) return V6.make(3 + n * 2, 3, q => { q.r(0, 0, 3, 3, HUE.teal[3]); q.hl(0, 0, 2, HUE.teal[4]); q.p(2, 2, HUE.teal[2]); for (let i = 0; i < n; i++) { q.p(3 + i * 2, 1, PL[4]); q.vl(4 + i * 2, 1, 2, FL[2]); q.p(4 + i * 2, 1, FL[4]); } });
    const parts = [[0, 0, 3.6]]; const w = new V6.Surface(16 + n * 6, 13); w.ay = 6; w.ax = w.W >> 1;
    for (let i = 0; i < n; i++) w.spr(ball(2.6, HUE.flame.slice(1)), 13 + i * 5, 6);
    w.spr(blob({ parts: [[-1, -1, 3.4], [2, 1.4, 2.6]], ramp: HUE.teal.slice(1), lump: 0, dith: 0 }), 5, 6);
    return w;
  }
  function molecule(kind, size, i) { return memo(['mo', kind, size, i || 0].join(), () => { const s = (MOL[kind] || MOL.proton)(size, i); if (!s.ax && !s.ay) { s.ax = s.W >> 1; s.ay = s.H >> 1; } return s; }); }
  function mol(g, kind, x, y, size, o) { g.spr(molecule(kind, size === undefined ? 1 : size, o && o.i), Math.round(x), Math.round(y), o); }

  /* ------------------------------------------------------------ the ground */
  function crowd(o) {
    o = Object.assign({ seed: 3, n: 60, r: [1, 2.6], amp: 1.6, ramp: TONE.cell.mote }, o);
    const R = rng(o.seed), items = [];
    for (let i = 0, g = 0; i < o.n && g < o.n * 20; g++) {
      const x = R() * o.W, y = R() * o.H, r = lerp(o.r[0], o.r[1], R() * R());
      if (o.only && !o.only(x, y)) continue;
      items.push({ x, y, s: protein(Math.round(r * 2) / 2, 1 + (i % 9), o.ramp), a: R() * TAU, b: R() * TAU, u: 0.5 + R() * 0.8, v: 0.4 + R() * 0.7, r }); i++;
    }
    return {
      items, draw(g, t, camx, camy) {
        for (const p of items) {
          let x = p.x + (Math.sin(t * p.u + p.a) + 0.6 * Math.sin(t * p.u * 2.7 + p.b)) * o.amp, y = p.y + (Math.sin(t * p.v + p.b) + 0.6 * Math.sin(t * p.v * 3.1 + p.a)) * o.amp;
          if (camx || camy) { x = ((x - (camx || 0)) % o.W + o.W) % o.W; y = ((y - (camy || 0)) % o.H + o.H) % o.H; }
          g.spr(p.s, Math.round(x), Math.round(y));
        }
      }
    };
  }
  const DEEP = new Map();
  /** the deep layer's own map, 0..1, that wraps on all sides: slow clouds of light, and large dim things out of focus */
  function deep(seed) {
    if (DEEP.has(seed)) return DEEP.get(seed);
    const w = 240, h = 200, d = new Float32Array(w * h), R = rng(seed * 31 + 5);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = noise(x / 40, y / 40, 6, seed, 5) * 0.5 + noise(x / 16, y / 20, 15, seed + 1, 10) * 0.32 + noise(x / 6, y / 5, 40, seed + 2, 40) * 0.18;
    for (let i = 0; i < 46; i++) {
      const cx = R() * w, cy = R() * h, r = 3 + R() * R() * 13, e = 0.6 + R() * 0.6, k = (R() < 0.62 ? 1 : -1) * (0.05 + R() * 0.08);
      for (let y = Math.floor(-r); y <= r; y++) for (let x = Math.floor(-r / e); x <= r / e; x++) {
        const q = Math.hypot(x * e, y) / r; if (q > 1) continue;
        d[((Math.floor(cy + y) % h + h) % h) * w + (Math.floor(cx + x) % w + w) % w] += k * (q > 0.8 ? 1.5 : 1) * (1 - 0.3 * (x + y) / r);
      }
    }
    const D = { w, h, d };
    DEEP.set(seed, D);
    return D;
  }
  function water(W, H, place, o) {
    o = Object.assign({ seed: 7, light: [0.3, 0.2], bright: 0, crowd: 1, drift: [3, 1] }, o || {});
    const T = TONE[place] || TONE.cell, R = Uint32Array.from(o.tones ? ramp(o.tones) : T.water), n = R.length, D = deep(o.seed), glow = new Float32Array(W * H), buf = new Uint32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x / W - o.light[0], v = (y / H - o.light[1]) * (H / W > 1 ? 1 : 0.8); glow[y * W + x] = (0.34 - Math.sqrt(u * u + v * v) * 0.62 + o.bright * 0.5) * n + (bay(x, y) - 0.5); }
    let key = '';
    const near = o.crowd ? crowd({ W, H, n: Math.round(W * H / 420 * o.crowd), seed: o.seed + 40, ramp: T.mote, only: o.only }) : null;
    return {
      near, draw(g, t, camx, camy) {
        const ox = Math.floor(t * o.drift[0] + (camx || 0) / 3), oy = Math.floor(t * o.drift[1] + (camy || 0) / 3), k = ox + ',' + oy;
        if (k !== key) {
          key = k;
          for (let y = 0, i = 0; y < H; y++) { const row = (((y + oy) % D.h) + D.h) % D.h * D.w; let q = ((ox % D.w) + D.w) % D.w; for (let x = 0; x < W; x++, i++) { let v = (D.d[row + q] * n + glow[i]) | 0; buf[i] = R[v < 0 ? 0 : v >= n ? n - 1 : v]; if (++q === D.w) q = 0; } }
        }
        if (g.W === W && g.H === H && !g.ox && !g.oy) g.buf.set(buf); else for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g.p(x, y, buf[y * W + x]);
        if (near) near.draw(g, t, camx, camy);
      }
    };
  }

  /* ------------------------------------------------------------ the way up */
  /* what is in the glass: a small picture of the place above, in a disc of r px */
  const PIC = {
    slide(s, r) {                                                                 // cells on the dark, dyed: red edge, green tubes, blue nucleus
      s.ell(r, r, r, r, LN[1]);
      for (const [x, y, a, b, q] of [[0.78, 1.12, 0.62, 0.5, 0.2], [1.62, 0.55, 0.36, 0.3, 0.1], [1.72, 1.6, 0.4, 0.26, -0.1], [0.42, 0.24, 0.42, 0.24, 0]]) {
        const X = Math.round(x * r), Y = Math.round(y * r), A = Math.max(3, Math.round(a * r)), B = Math.max(2, Math.round(b * r)); s.ell(X, Y, A, B, HUE.red[3]); s.ell(X, Y, A - 1, B - 1, HUE.green[1]);
        for (let i = 0; i < 9; i++) { const v = i * 2.4 + q; s.p(Math.round(X + Math.cos(v) * (A - 2) * 0.8), Math.round(Y + Math.sin(v) * (B - 1) * 0.7), HUE.green[i & 1 ? 3 : 4]); }
        const n = Math.max(1, Math.round(B * 0.42)); s.ell(X + Math.round(q * r), Y, n + 1, n, HUE.blue[3]); s.p(X + Math.round(q * r) - 1, Y - 1, HUE.blue[4]);
      }
    },
    cell(s, r) {
      s.ell(r, r, r, r, LN[6]); s.ell(r, r, r - 1, r - 2, HUE.day[3]); s.ell(r, r, r - 2, r - 3, TP.rink[0]);
      const n = Math.max(3, Math.round(r * 0.42)), X = Math.round(r * 0.85), Y = r; s.ell(X, Y, n + 1, n, INK); s.ell(X, Y, n, n - 1, HUE.violet[2]); s.ell(X - 1, Y - 1, n - 2, n - 2, HUE.violet[3]); s.p(X + 1, Y + 1, HUE.rose[1]); s.p(X, Y + 1, HUE.rose[1]);
      for (const [x, y] of [[1.55, 0.72], [1.3, 1.6], [0.62, 0.36]]) { const a = Math.round(x * r), b = Math.round(y * r); s.r(a - 2, b - 1, 5, 3, HUE.flame[1]); s.hl(a - 1, b - 1, 3, HUE.flame[4]); s.hl(a - 1, b, 3, HUE.flame[3]); }
    },
    nucleus(s, r) {
      s.ell(r, r, r, r, TP.rink[0]); s.ell(r, r, r - 2, r - 2, HUE.violet[3]); s.ell(r, r, r - 3, r - 3, HUE.violet[1]);
      for (let i = 0; i < 16; i++) { const a = i * 2.4, d = (0.2 + 0.5 * hash(i, 1, 3)) * r; s.line(r + Math.cos(a) * d, r + Math.sin(a) * d, r + Math.cos(a + 0.8) * d, r + Math.sin(a + 0.8) * d * 0.8, HUE.violet[2 + (i & 1)]); }
      s.ell(Math.round(r * 1.25), Math.round(r * 1.15), Math.round(r * 0.26), Math.round(r * 0.22), HUE.rose[2]);
    },
    dna(s, r) { s.ell(r, r, r, r, LY[0]); s.dither(0, 0, r * 2 + 1, r, LY[1], 0.5); helix(s, r * 0.5, r * 2 + 1, r * 1.5, -1, { w: r * 0.95, turn: r * 1.7, phase: 2.2, bases: 'ATGCCGTA', rung: 3, thick: 2, ink: INK }); },
    atom(s, r) {                                                                  // the gray ball marked C, in its cloud
      s.ell(r, r, r, r, LN[1]);
      for (let y = 0; y <= r * 2; y++) for (let x = 0; x <= r * 2; x++) { const d = Math.hypot(x - r, y - r) / r, q = hash(x, y, 5); if (q > 0.35 + d * 0.62) s.p(x, y, HUE.day[q > 0.93 ? 5 : q > 0.75 ? 3 : 1]); }
      const b = carbon(Math.max(4, Math.round(r * 0.56))); s.spr(b, r, r);
    },
  };
  Object.assign(PIC, {
    mito(s, r) {                                                                  // the crowded side, a fold of the skin, and the wheels on it
      s.ell(r, r, r, r, TP.shared[0]); s.r(0, 0, r * 2 + 1, Math.round(r * 0.72), P.flameDeep); const y = Math.round(r * 0.78);
      for (let i = 0; i < 7; i++) s.p(2 + (i * 5) % (r * 2 - 2), 2 + (i * 3) % Math.max(3, y - 4), HUE.flame[4]);
      s.r(0, y, r * 2 + 1, 4, HUE.flame[1]); s.hl(0, y, r * 2 + 1, HUE.flame[4]); s.hl(0, y + 3, r * 2 + 1, HUE.flame[3]);
      for (const x of [0.55, 1.4]) { const X = Math.round(x * r), q = Math.max(2, Math.round(r * 0.3)); s.r(X - 1, y - 1, 3, 6, HUE.blue[3]); s.ell(X, y + 5 + q, q + 1, q + 1, INK); s.ell(X, y + 5 + q, q, q, HUE.blue[3]); s.p(X - 1, y + 4 + q, HUE.blue[5]); }
    },
    water(s, r) {                                                                 // one oxygen, two hydrogens, bent
      s.ell(r, r, r, r, TP.rink[0]); s.dither(0, 0, r * 2 + 1, r, LN[5], 0.4); const o = Math.max(3, Math.round(r * 0.46)), h = Math.max(2, Math.round(r * 0.3)), y = Math.round(r * 0.82);
      for (const e of [-1, 1]) { const X = r + e * Math.round(r * 0.5), Y = y + Math.round(r * 0.42); s.ell(X, Y, h + 1, h + 1, INK); s.ell(X, Y, h, h, HUE.ice[4]); s.p(X - 1, Y - 1, WHITE); }
      s.ell(r, y, o + 1, o + 1, INK); s.ell(r, y, o, o, HUE.red[2]); s.ell(r - 1, y - 1, o - 2, o - 2, HUE.red[3]); s.r(r - 2, y - 2, 2, 2, HUE.red[5]);
    }
  });
  const BIGC = ['.xxx.', 'x...x', 'x....', 'x....', 'x....', 'x...x', '.xxx.'];
  /** the one atom that has a letter on it: gray, r px, its C dark, like the letters of the bases */
  function carbon(r) {
    return memo(['carbon', r].join(), () => {
      const s = blob({ parts: [[0, 0, r]], ramp: ramp(SL[3], SL[5], SL[6], SL[7], SL[9]), lump: 0, dith: 0.25 }), f = r < 6.4 ? FACE.C : BIGC, w = f[0].length, h = f.length;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f[y][x] === 'x') s.p(s.ax - (w >> 1) + x, s.ay - (h >> 1) + y, P.deep);
      return s;
    });
  }
  const DOWN = { slide: 'cell', cell: 'nucleus', nucleus: 'dna', dna: 'atom' };
  const EYE = V6.sprite(['....sssssss....', '..ssddddddds...'.slice(0, 15), '.sdwwwiiiwwds..', 'sdwwwiiiiiwwds.', 'dwwwwiikIiwwwd.', '.dwwwiikkiwwd..', '..sdwwiiiwwds..', '....sddddds....'], { s: SK[1], d: SK[0], w: P.white, i: PL[2], I: WHITE, k: PL[0] });
  function disc(s, r) { for (let y = 0; y <= r * 2; y++) for (let x = 0; x <= r * 2; x++) if ((x - r) * (x - r) + (y - r) * (y - r) > r * r + r * 0.6) s.buf[y * s.W + x] = 0; return s; }
  function lens(g, x, y, r, t, on, pic, sign) {
    if (!pic) { const d = N._defs && N._defs[V6.state && V6.state.place]; pic = (d && d.up) || 'slide'; }
    x = Math.round(x); y = Math.round(y); r = Math.round(r);
    const q = r - 4, s = memo(['lens', q, pic, V6.leo.code].join(), () => {
      const p = new V6.Surface(q * 2 + 1, q * 2 + 1); p.ax = p.ay = q;
      if (pic === 'lab') { const sk = V6.leo.colours().skin; p.ell(q, q, q, q, sk[1]); p.dither(0, 0, q * 2 + 1, q, sk[2], 0.7); } else (PIC[pic] || PIC.slide)(p, q);
      return disc(p, q);
    });
    if (on) g.ell(x, y, r + 1, r + 1, CREAM);
    g.ell(x, y, r, r, INK);
    const M = HUE.ice;                                                            // the ring: brass would be yellow, so steel
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const d = Math.sqrt(i * i + j * j); if (d > r - 0.6 || d < q + 0.4) continue;
      const l = -(i + j) / (d * 1.42), e = d > r - 1.8 ? 0 : 1, k = clamp(Math.floor(2.6 + (e ? -l : l) * 2.3 + (Math.floor(Math.atan2(j, i) * r / 1.5) & 1 && !e ? -0.7 : 0)), 0, 5);
      g.p(x + i, y + j, M[k]);
    }
    g.spr(s, x, y);
    if (pic === 'lab') eye(g, x, y, q, t);
    for (let a = 3.5; a < 4.5; a += 0.12) g.p(Math.round(x + Math.cos(a) * (q - 1)), Math.round(y + Math.sin(a) * (q - 1)), WHITE);          // the glass
    g.p(Math.round(x + (q - 2) * 0.7), Math.round(y + (q - 2) * 0.7), HUE.day[4]);
    if (!sign) return;
    /* a small key on its rim says which way: a minus goes out, a plus goes in */
    const k = Math.round(r * 0.74), X = x + k, Y = y + k, row = (H, c) => H.forEach((h, i) => g.hl(X - h, Y - (H.length >> 1) + i, h * 2 + 1, c)); if (on) row([2, 4, 5, 6, 6, 6, 6, 6, 6, 6, 5, 4, 2], CREAM); row([2, 4, 4, 5, 5, 5, 5, 5, 4, 4, 2], INK); row([2, 3, 4, 4, 4, 4, 4, 3, 2], on ? CREAM : SL[8]); if (!on) g.hl(X - 2, Y - 4, 5, WHITE);
    g.hl(X - 2, Y, 5, INK); if (sign > 0) g.vl(X, Y - 2, 5, INK);
  }
  /** the arm that holds the two lenses together */
  function arm(g, x, y0, y1) { g.r(x - 4, y0, 9, y1 - y0 + 1, INK); g.r(x - 3, y0, 7, y1 - y0 + 1, HUE.ice[2]); g.vl(x - 3, y0, y1 - y0 + 1, HUE.ice[4]); g.vl(x + 3, y0, y1 - y0 + 1, HUE.ice[1]); }
  /** the invitation: a soft ring that leaves the edge of what leads down */
  function beckon(g, x, y, rx, ry, t, seed, E) {
    const u = V6.motion ? ((t + (seed || 0)) % 4.6) / 2 : 0.3; if (u >= 1) return;
    const e = 1 - (1 - u) * (1 - u), d = 1 + e * 11, a0 = rx + d, b0 = ry + d, n = E ? E.length : Math.ceil(TAU * Math.max(a0, b0) * 1.3), thin = V6.motion ? Math.max(0, u * 1.5 - 0.5) : 0.45; let lx = 1e9, ly = 1e9;
    for (let i = 0; i < n; i++) {
      let c, q; if (E) { c = E[i][0] - x; q = E[i][1] - y; const l = Math.hypot(c, q) || 1, k = (l + d) / l; c *= k; q *= k; } else { const a = i / n * TAU; c = Math.cos(a) * a0; q = Math.sin(a) * b0; }
      const X = Math.round(x + c), Y = Math.round(y + q); if (X === lx && Y === ly) continue; lx = X; ly = Y;
      if (thin > bay(X, Y)) continue; g.p(X, Y, CREAM);
      if (V6.motion && u < 0.55 && bay(X + 1, Y + 2) > 0.35 + u) { const l = Math.hypot(c, q) || 1, k = (l - 1.5) / l; g.p(Math.round(x + c * k), Math.round(y + q * k), CREAM); }
    }
  }
  /** his own eye, looking down the tube; it blinks, and it follows the pointer a little */
  function eye(g, x, y, q, t) {
    const c = V6.leo.colours(), sk = ramp(c.skin), shut = V6.motion && (t % 5.3 < 0.13 || (t + 0.9) % 11 < 0.13), w = q - 1, h = Math.max(3, Math.round(q * 0.62)), look = Math.round(Math.sin(t * 0.7) * 1.4);
    for (let i = -w; i <= w; i++) {
      const o = shut ? 0 : Math.round(h * (1 - (i / w) * (i / w)));
      for (let j = -o; j <= o; j++) { const d = Math.hypot(i - look, j) / (q * 0.52); g.p(x + i, y + j, d < 0.5 ? PL[0] : d < 0.92 ? PL[2 + (j > 0 ? 1 : 0)] : d < 1.05 ? PL[1] : j < -o + 2 ? SL[7] : P.white); }
      g.p(x + i, y - o - 1, col(c.hair[0])); if (o) g.p(x + i, y + o + 1, sk[0]);
      if (Math.abs(i) < w - 1) g.p(x + i, y - o - 3 - (Math.abs(i) < w / 2 ? 1 : 0), col(c.hair[1]));
    }
    if (!shut) g.r(x + look - 2, y - 2, 2, 2, WHITE);
  }
  function way(api, o) {
    const next = o && o.next, pic = next ? DOWN[api.id] : null, d = N._defs && N._defs[api.id], up = (d && d.up) || 'slide';
    const S = api.spot('up', { side: 'right', travel: true, on: () => api.up() }), I = pic ? api.spot('in', { side: 'right', travel: true, on: ev => next().act(ev) }) : null;
    const box = y => ({ x: Z.x - Z.r, y: y - Z.r, w: Z.r * 2 + 1, h: Z.r * 2 + 1 });
    const Z = {
      S, I, up, pic, x: 18, y: 40, y2: 70, r: 12, get lit() { return !!(I && I.on); },
      layout(lo) {
        Z.r = clamp(Math.round(Math.max(11, 23 / lo.px)), 11, 15); if (lo.fh > 130) Z.r = Math.max(Z.r, 13); Z.x = Z.r + (lo.W > 260 ? 5 : 4); Z.y = lo.top + Z.r + (lo.fh > 100 ? 4 : 1); Z.y2 = Z.y + Z.r * 2 + (lo.fh > 100 ? 5 : 2);
        lo.lens = { x: Z.x, y: Z.y, y2: I ? Z.y2 : Z.y, r: Z.r };                    // for him, who keeps clear of them (fit)
      },
      seat() { S.seat(Z.x, Z.y, Z.r * 2 + 1, Z.r * 2 + 1); if (I) I.seat(Z.x, Z.y2, Z.r * 2 + 1, Z.r * 2 + 1); },
      draw(g, t) {
        if (I) arm(g, Z.x, Z.y + Z.r, Z.y2 - Z.r);
        lens(g, Z.x, Z.y, Z.r, t, S.on, up, -1); if (I) lens(g, Z.x, Z.y2, Z.r, t, I.on || next().on, pic, 1); Z.seat();
      },
      rect: () => box(Z.y), has: (x, y) => Math.hypot(x - Z.x, y - Z.y) <= Z.r + 1, has2: (x, y) => !!I && Math.hypot(x - Z.x, y - Z.y2) <= Z.r + 1,
      /** is a point at least gap px from both of them */
      clear: (x, y, gap) => Math.hypot(x - Z.x, y - clamp(y, Z.y, I ? Z.y2 : Z.y)) > Z.r + gap
    };
    return Z;
  }

  /* -------------------------------------------------------------- a process */
  function run(steps, o) {
    o = Object.assign({ loop: true, words: [] }, o || {});
    const S = o.spot, el = S && S.el, R = { steps, i: -1, u: 1, t: 0, on: false };
    const mark = () => { if (el) { el.dataset.steps = steps.length; el.dataset.step = R.i + 1; } };
    const say = (w, quiet) => { if (S && w) S.tell(w, quiet); };
    function start(i) {
      R.i = i; R.u = 0; R.t = 0; R.on = true; mark();
      say(o.words[i]);
      if (steps[i].start) steps[i].start(R);
      if (steps[i].at) steps[i].at(0, R);
      if (!V6.motion) finish();
    }
    function finish() {
      if (!R.on) return;
      const s = steps[R.i]; R.u = 1; R.on = false; R.t = 0;
      if (s.at) s.at(1, R); if (s.end) s.end(R);
    }
    R.finish = finish;
    R.next = () => {
      if (R.on) finish();
      else if (R.i + 1 < steps.length) start(R.i + 1);
      else if (o.loop) { if (o.reset) o.reset(R); start(0); }
      return R;
    };
    R.go = i => { if (R.on) finish(); start(i); return R; };
    R.update = dt => {
      if (R.on && !V6.motion) finish();
      if (!R.on) { R.t += dt; return; }
      const s = steps[R.i]; R.u = Math.min(1, R.u + dt / (s.d || 1));
      if (R.u >= 1) finish(); else if (s.at) s.at(R.u, R);
    };
    R.reset = quiet => { R.i = -1; R.u = 1; R.t = 0; R.on = false; mark(); if (o.reset) o.reset(R); say(o.rest, quiet !== false); return R; };
    R.is = i => R.i === i; R.done = i => R.i > i || (R.i === i && !R.on);
    mark();
    return R;
  }

  /* --------------------------------------------- shapes that can be clicked */
  function shapes(api, list) {
    const stage = document.getElementById('stage'), here = () => !api.layer.hidden && !api.layer.closest('[hidden]');
    let over = null, mouse = null, down = null, lit = [], pin = null;             // pin: what was just clicked keeps its card, though its picture may move away, until the pointer itself moves
    for (const q of list) q.S.el.style.pointerEvents = 'none';                  // the pointer goes by the shape; Tab, Enter and a screen reader still find the button
    const live = q => !q.S.el.hidden, px = () => (V6.stage && V6.stage.px) || 1;
    V6.on('pointer', e => { if (e.type === 'down' && here()) lit = list.filter(q => q.S.on); });     // before the shell lets go of a finger's card
    function pick(x, y, finger) {
      const hit = list.find(q => live(q) && q.has(x, y));
      if (!finger) return hit || null;
      const small = q => Math.max(q.S.w, q.S.h) * px() < 44;
      if (hit && small(hit)) return hit;
      let best = null, bd = 22 / px();                                            // a small thing takes what lands within a finger's width of its middle
      for (const q of list) if (live(q) && small(q)) { const d = Math.hypot(x - q.S.x - q.S.w / 2, y - q.S.y - q.S.h / 2); if (d < bd) { bd = d; best = q; } }
      return best || hit || null;
    }
    function set(q) {
      if (q === over) return;
      if (over) over.S.el.dispatchEvent(new Event('pointerleave'));
      over = q;
      if (over) over.S.el.dispatchEvent(new Event('pointerenter'));
      if (stage) stage.style.cursor = over ? 'var(--cur-hand, pointer)' : '';
    }
    const H = {
      get over() { return over && over.S.key; }, pick,
      pointer(e) {
        const ev = e.ev || {}, finger = ev.pointerType === 'touch' || ev.pointerType === 'pen';
        if (pin && (finger || e.type !== 'move' || Math.hypot(e.x - pin.x, e.y - pin.y) * px() > 3)) pin = null;
        if (e.type === 'leave') { mouse = null; set(null); down = null; return false; }
        if (finger) {
          mouse = null; if (over) set(null);
          if (e.type === 'down') { down = e.ui ? null : { q: pick(e.x, e.y, true), x: e.x, y: e.y }; return !!(down && down.q); }
          if (e.type !== 'up' || !down) return false;
          const d = down; down = null;
          if (!d.q || Math.hypot(e.x - d.x, e.y - d.y) * px() > 24) return false;
          if (d.q.S.travel && lit.indexOf(d.q) >= 0) d.q.S.act(ev);                  // the second tap goes
          else { const el = d.q.S.el; el.dispatchEvent(new MouseEvent('click', { detail: 1, clientX: ev.clientX, clientY: ev.clientY })); if (document.activeElement === el) el.blur(); }      // the shell holds the card; a focus of its own would keep it lit
          return true;
        }
        if (e.ui) { mouse = null; set(null); return false; }
        mouse = { x: e.x, y: e.y }; if (!pin) set(pick(e.x, e.y));
        if (e.type === 'down') { down = { q: ev.button ? null : over, x: e.x, y: e.y }; return !!over; }
        if (e.type === 'up' && down) { const q = down.q; down = null; if (q && q === over) { pin = q.S.travel ? null : { x: e.x, y: e.y, q }; q.S.act(ev); return true; } }
        return !!over;
      },
      frame() { if (pin && !live(pin.q)) pin = null; if (mouse && !pin) set(pick(mouse.x, mouse.y)); },
      clear() { mouse = down = pin = null; if (over) set(null); }
    };
    return H;
  }

  /* ------------------------------------------------------- him, in his drop
     The figure is leo.js's in his lab coat (his look, his hair, so his page still
     opens after five clicks on him), folded up small enough for the drop, and
     the goggles he wears on his forehead in the lab pulled down over his eyes. */
  V6.leo._OUTFITS.micro = Object.assign({}, V6.leo._OUTFITS.research, { name: 'Lab coat and goggles', goggles: false });
  const pose = (name, frames, o) => V6.leo.defineAction('mi-' + name, Object.assign({ loop: true, blink: true, still: 0, frames }, o));
  const LEGS = (a, b, c, d) => ({ ln: [[-1, -13], a, b], lf: [[2, -13], c, d], fn: 'toe', ff: 'toe' });      // knees up, feet under him: he is folded to fit
  const F0 = LEGS([4, -13], [0, -10], [6, -14], [5, -11]), F1 = LEGS([4, -13], [-1, -11], [6, -13], [6, -10]), F2 = LEGS([4, -13], [1, -10], [6, -13], [4, -10]);
  const q = (d, legs, o) => { o = Object.assign({ d, b: [0, 0] }, legs, o); o.h = [o.h ? o.h[0] : 0, (o.h ? o.h[1] : 0) + 2]; return o; };
  pose('float', [q(420, F0, { an: [[-2, 2], [-4, 4]], af: [[2, 2], [4, 3]], hn: 'open', hf: 'open' }), q(420, F1, { an: [[-2, 1], [-5, 2]], af: [[2, 1], [5, 1]], hn: 'open', hf: 'open', fl: 'r1' }), q(420, F0, { an: [[-2, 2], [-4, 3]], af: [[2, 2], [4, 2]], hn: 'open', hf: 'open', fl: 'r2' }), q(420, F2, { an: [[-1, 3], [-3, 5]], af: [[2, 3], [4, 5]], hn: 'open', hf: 'open' })]);
  pose('swim', [q(150, F0, { lean: 2, an: [[3, 0], [7, -2]], af: [[4, 0], [8, -1]], hn: 'open', hf: 'open' }), q(170, F1, { lean: 2, an: [[2, 2], [4, 4]], af: [[3, 2], [6, 4]], hn: 'open', hf: 'open', fl: 'r1' }), q(200, F2, { lean: 2, an: [[-2, 2], [-5, 3]], af: [[1, 3], [2, 6]], hn: 'open', hf: 'open', fl: 'r2' }), q(150, F0, { lean: 2, an: [[1, 3], [4, 3]], af: [[2, 3], [5, 3]], fl: 'r1' })]);
  pose('hold', [q(500, F0, { lean: 1, an: [[2, -1], [5, -5]], af: [[3, -1], [6, -4]], hn: 'grip', hf: 'grip', ey: 'u' }), q(500, F1, { lean: 1, an: [[2, -1], [5, -5]], af: [[3, -1], [6, -4]], hn: 'grip', hf: 'grip', fl: 'r2' })]);
  pose('ride', [q(260, F1, { lean: 1, an: [[-2, -3], [-3, -6]], af: [[3, -2], [5, -5]], hn: 'open', hf: 'open', mouth: 'open' }), q(260, F2, { b: [0, 1], lean: 1, an: [[-2, -2], [-4, -5]], af: [[3, -1], [6, -4]], hn: 'open', hf: 'open', mouth: 'open', fl: 'r2' })]);
  pose('wave', [q(160, F0, { an: [[-1, -3], [-1, -7]], af: [[2, 2], [4, 3]], hn: 'open', hf: 'open', mouth: 'smile' }), q(160, F0, { an: [[-1, -3], [-4, -6]], af: [[2, 2], [4, 3]], hn: 'open', hf: 'open', mouth: 'smile' })]);
  pose('point', [q(600, F0, { an: [[3, 1], [7, 0]], af: [[1, 3], [2, 5]], hn: 'open' }), q(400, F1, { an: [[3, 1], [7, 0]], af: [[1, 3], [2, 5]], hn: 'open', fl: 'r1' })]);
  pose('look', [q(700, F0, { lean: 2, h: [1, 1], ey: 'd', an: [[1, 3], [4, 4]], af: [[2, 3], [5, 4]] }), q(700, F1, { lean: 2, h: [1, 1], ey: 'd', an: [[1, 3], [4, 4]], af: [[2, 3], [5, 4]], fl: 'r1' })]);
  pose('cheer', [q(180, F2, { an: [[-2, -3], [-3, -7]], af: [[2, -3], [4, -7]], hn: 'open', hf: 'open', mouth: 'open' }), q(180, F0, { b: [0, 1], an: [[-3, -2], [-5, -5]], af: [[3, -2], [6, -5]], hn: 'open', hf: 'open', mouth: 'open', fl: 'r2' })]);
  pose('gasp', [q(500, F2, { h: [-1, 0], an: [[-2, 1], [-3, -2]], af: [[2, 1], [3, -2]], hn: 'open', hf: 'open', mouth: 'open', ey: 'u' })]);
  pose('sit', [q(900, LEGS([5, -13], [6, -10], [7, -14], [9, -11]), { an: [[1, 3], [3, 5]], af: [[2, 3], [5, 5]] }), q(900, LEGS([5, -13], [5, -10], [7, -14], [9, -11]), { an: [[1, 3], [3, 5]], af: [[2, 3], [5, 5]], fl: 'r1' })]);

  const DROP = ramp(TP.rink[0], LY[0], LY[1], LY[2], LY[3], LY[5]), GOG = V6.sprite(['ttttt.ttt.', 'tLlltttLlt', 'tll..tl..t', '.ttt..ttt.'], { t: TP.research[1], L: WHITE, l: LY[3] });
  N.me = function (o) {
    o = Object.assign({ x: 60, y: 60, R: 16, facing: 1 }, o || {});
    const L = V6.leo.make({ outfit: 'micro', x: 0, y: 0, facing: o.facing, surface: 'water' });
    const M = { L, R: o.R, x: o.x, y: o.y, vx: 0, vy: 0, speed: 46, hidden: false };
    let lo = { x0: 20, y0: 20, x1: 300, y1: 180, lx: -99, ly: -99, l2: -99, lr: 0 }, goal = null, done = null, follow = null, pose = null, poseT = 0, shake = 0, age = 0, seen = null, home = null;
    const keys = {}; let keyT = 0, dir = [0, 0];
    Object.defineProperty(M, 'facing', { get: () => L.facing, set: v => { L.facing = v < 0 ? -1 : 1; } });
    Object.defineProperty(M, 'busy', { get: () => !!(goal || follow || pose) });
    const set = a => { if (L.action !== 'mi-' + a) L.set('mi-' + a); };
    set('float');
    /** kept in the frame, clear of his name and of the lenses */
    function keep() {
      M.x = clamp(M.x, lo.x0, lo.x1); M.y = clamp(M.y, lo.y0, lo.y1);
      const y = clamp(M.y, lo.ly, lo.l2), dx = M.x - lo.lx, dy = M.y - y, d = Math.hypot(dx, dy) || 1, need = lo.lr + M.R + 2;
      if (d < need) { M.x = clamp(lo.lx + (dx || 1) / d * need, lo.x0, lo.x1); M.y = clamp(y + dy / d * need, lo.y0, lo.y1); }
    }
    M.fit = l => { const R = M.R + 2, q = l.lens || { x: 17, y: l.top + 16, y2: l.top + 16, r: 13 }; lo = { x0: R, y0: Math.min(l.top + R, l.H / 2), x1: l.W - R, y1: Math.max(l.H - R - 1, l.H / 2), lx: q.x, ly: q.y, l2: q.y2, lr: q.r }; keep(); return M; };
    M.at = (x, y) => { M.x = x; M.y = y; M.vx = M.vy = 0; goal = follow = null; keep(); home = [M.x, M.y]; return M; };
    M.goTo = (x, y, fn) => { follow = null; goal = [x, y]; done = fn || null; if (!V6.motion) { M.x = x; M.y = y; keep(); const d = done; goal = done = null; home = [M.x, M.y]; if (d) d(M); } return M; };
    M.hold = (fn, p) => { follow = fn; goal = done = null; M.act(p || 'hold', 1e9); if (!V6.motion) { const q = fn(); if (q) { M.x = q[0]; M.y = q[1]; } } return M; };
    M.let = () => { if (follow) { follow = null; pose = null; home = [M.x, M.y]; if (!V6.motion) set('float'); } return M; };
    M.push = (dx, dy) => { M.vx += dx; M.vy += dy; shake = Math.min(1, shake + Math.hypot(dx, dy) / 90); goal = done = null; if (follow) M.let(); if (!V6.motion) { M.x += dx * 0.3; M.y += dy * 0.3; M.vx = M.vy = 0; keep(); } return M; };
    M.wobble = k => { shake = Math.max(shake, k === undefined ? 1 : k); return M; };
    M.act = (a, s) => { pose = a; poseT = s === undefined ? 1.6 : s; set(a); return M; };
    M.look = (x, y) => { seen = x === null || x === undefined ? null : [x, y]; if (seen && Math.abs(x - M.x) > 6) M.facing = x - M.x; return M; };
    M.update = (dt, t) => {
      if (!V6.motion) { M.vx = M.vy = shake = 0; if (follow) { const p = follow(); if (p) { M.x = p[0]; M.y = p[1]; } } else keep(); if (dt > 0 && pose && poseT < 1e8 && (poseT -= dt) <= 0) { pose = null; set('float'); } L.update(0, t); return; }
      if (!(dt > 0)) return;
      dt = Math.min(dt, 0.1); age += dt; shake *= Math.exp(-1.8 * dt);
      if (keyT > 0 && (keyT -= dt) <= 0) blur();
      if (follow) {
        const p = follow(); if (p) { const k = 1 - Math.exp(-14 * dt), nx = lerp(M.x, p[0], k), ny = lerp(M.y, p[1], k); M.vx = (nx - M.x) / dt; M.vy = (ny - M.y) / dt; M.x = nx; M.y = ny; }
      } else {
        const kx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), ky = (keys.d ? 1 : 0) - (keys.u ? 1 : 0); let tx = 0, ty = 0, stiff = 2.2;
        if (kx || ky) { goal = done = null; const q = Math.hypot(kx, ky); tx = kx / q * M.speed * 1.25; ty = ky / q * M.speed * 1.25; stiff = 7; home = [M.x, M.y]; }
        else if (goal) {
          const dx = goal[0] - M.x, dy = goal[1] - M.y, d = Math.hypot(dx, dy), v = Math.min(M.speed, 8 + d * 2.6);
          if (d < 1.2) { M.x = goal[0]; M.y = goal[1]; M.vx = M.vy = 0; const f = done; goal = done = null; home = [M.x, M.y]; if (f) f(M); }
          else { tx = dx / d * v; ty = dy / d * v; stiff = 9; }
        } else if (home) { tx = (home[0] + Math.sin(age * 0.6) * 2.5 - M.x) * 0.8; ty = (home[1] + Math.sin(age * 0.83 + 1) * 2.5 - M.y) * 0.8; const a = Math.hypot(tx, ty); if (a > 9) { tx *= 9 / a; ty *= 9 / a; } }
        else home = [M.x, M.y];
        const k = 1 - Math.exp(-stiff * dt); M.vx += (tx - M.vx) * k; M.vy += (ty - M.vy) * k;
        if (goal || !follow) { M.x += M.vx * dt; M.y += M.vy * dt; }
        const ox = M.x, oy = M.y; keep();
        if (Math.abs(ox - M.x) > 0.01) { if (Math.abs(M.vx) > 25) shake = 0.8; M.vx = 0; }
        if (Math.abs(oy - M.y) > 0.01) { if (Math.abs(M.vy) > 25) shake = 0.8; M.vy = 0; }
        if (Math.hypot(M.vx, M.vy) > 24) home = goal ? home : [M.x, M.y];
      }
      const v = Math.hypot(M.vx, M.vy);
      if (pose && (poseT -= dt) <= 0) pose = null;
      if (!pose) { set(v > 15 ? 'swim' : 'float'); if (Math.abs(M.vx) > 7) M.facing = M.vx; }
      L.update(dt, t);
    };
    /** the drop's edge in the direction a: longer the way it moves, and it trembles */
    function edge(a, t) {
      const v = Math.min(1, Math.hypot(M.vx, M.vy) / 60), p = Math.atan2(M.vy, M.vx);
      return M.R + v * 1.5 * Math.cos(2 * (a - p)) + (V6.motion ? (0.45 + shake * 2.2) * Math.cos(2 * a + Math.sin(t * 1.7) * 2 + shake * t * 13) + (0.35 + shake) * Math.cos(3 * a - t * 1.9) : 0.4 * Math.cos(3 * a));
    }
    M.draw = (g, d) => {
      if (M.hidden) return;
      const t = V6.t, X = Math.round(M.x), Y = Math.round(M.y), R = M.R, n = R + 5, ring = d && d.outline ? col(d.outline) : 0, E = [], skin = [];
      for (let i = 0; i <= 96; i++) E.push(edge(i / 96 * TAU - Math.PI, t));
      const e = (x, y) => { const q = (Math.atan2(y, x) + Math.PI) / TAU * 96, i = Math.floor(q); return lerp(E[i], E[Math.min(96, i + 1)], q - i); };
      for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) {
        const r = Math.sqrt(x * x + y * y), k = r - (r > R - 5 ? e(x, y) : R);
        if (k > (ring ? 2 : 1)) continue;
        if (k > 1) { g.p(X + x, Y + y, ring); continue; }
        if (k > 0) { g.p(X + x, Y + y, INK); skin.push(x, y, INK); continue; }
        /* a lens of water: light goes in at the upper left and gathers at the lower right */
        const s = (x + y) / (R * 1.42), q = k > -1 ? (s < -0.1 ? 4 : s < 0.45 ? 2 : 3) : clamp(Math.floor(0.55 + Math.max(0, s) * 2.1 * Math.pow(r / R, 2.2) + (r / R > 0.72 && s < -0.35 ? 0.7 : 0) + bay(X + x, Y + y)), 0, 3);
        g.p(X + x, Y + y, DROP[q]); if (k > -1) skin.push(x, y, DROP[q]);
      }
      /* he hangs a little behind the drop as it moves, and never through its skin */
      L.x = X + Math.round(clamp(-M.vx * 0.035, -2, 2)) - L.facing; L.y = Y + 19 + Math.round(clamp(-M.vy * 0.03, -1, 1));
      L.lookAt(seen ? seen[0] : null, seen ? seen[1] : null);
      L.draw(g, { shadow: false });
      const h = L.head(); g.blit(GOG, h.x - (L.facing > 0 ? 3 : 6), h.y + 7, { flip: L.facing < 0 });
      for (let i = 0; i < skin.length; i += 3) g.p(X + skin[i], Y + skin[i + 1], skin[i + 2]);     // the skin goes over him
      for (const [x, y, c] of [[-0.62, -0.5, 1], [-0.68, -0.4, 1], [-0.54, -0.6, 1], [-0.45, -0.68, 0], [-0.73, -0.28, 0], [0.62, 0.6, 1]]) g.p(X + Math.round(x * R), Y + Math.round(y * R), c ? WHITE : DROP[4]);
    };
    M.box = () => ({ x: Math.round(M.x), y: Math.round(M.y), w: M.R * 2 + 2, h: M.R * 2 + 2 });
    M.has = (x, y) => Math.hypot(x - M.x, y - M.y) <= M.R + 1;
    const KEY = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' };
    M.key = ev => {
      const k = KEY[ev.key]; if (!k) return false;
      if (!V6.motion) { if (follow) M.let(); M.x += k === 'r' ? 12 : k === 'l' ? -12 : 0; M.y += k === 'd' ? 12 : k === 'u' ? -12 : 0; if (k === 'l' || k === 'r') M.facing = k === 'r' ? 1 : -1; keep(); home = [M.x, M.y]; return true; }
      if (follow) M.let();
      if (pose && poseT < 1e8) pose = null;
      keys[k] = true; keyT = ev.repeat ? 0.4 : 0.9; return true;                   // a key let go over the HUD is never heard of
    };
    M.keyup = ev => { const k = KEY[ev.key]; if (!k || !keys[k]) return false; keys[k] = false; return true; };
    function blur() { for (const k in keys) keys[k] = false; keyT = 0; }
    M.blur = blur;
    M.leave = () => { blur(); goal = done = follow = pose = seen = null; M.vx = M.vy = shake = 0; M.hidden = false; set('float'); };
    addEventListener('blur', blur);
    return M;
  };

  N.art = {
    TONE, HUE, PART, INK, CREAM, WHITE, TAU, ramp, five, noise, memo, form, blob, protein, vesicle, ribosome, mito, outline: (s, c) => V6.outlined(s, c || INK), rim, drawRim, inside,
    curve, at, tube, sheet, helix, strands, mol, molecule, MOL, LETTER, letter, letterArt, pair, rna, crowd, water, lens, arm, carbon, beckon, DOWN, way, run, shapes
  };
})();
