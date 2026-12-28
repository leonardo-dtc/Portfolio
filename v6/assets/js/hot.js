'use strict';
/* v6 · the pixel edition · hot.js: points of interaction, particles, cursors.
   Owner: interaction. Contract: v6/BUILD.md, "Points of interaction". Every
   number in K comes from refs/02-interaction.md (T1 to T17), its source named
   beside it. Cream (V6.PAL.cream) is the one interaction colour; ink outlines
   everything; all positions are whole art pixels; nothing is scaled or rotated.

   QUICK USE (a scene object you can hover, focus and click)
     const btn = V6.ui.hotspot(layer, { ...box, label, onActivate });
     V6.hot.track(btn, 'lantern');                      // hover, keyboard focus, press, visited
     ...in frame(g, t, dt):
     V6.hot.object(g, sprite, x, y, t, { key: 'lantern', seed: 3 });
       draws, in order: focus brackets (keyboard only), the cream ring and 1 px
       lift (hover or keyboard focus), the press pose (squash on press, stretch
       on release), the sprite, and the idle glint (until the object is visited).
       o = { key, seed (any integer: the glint schedule), flip, lift (1), glint (true),
             reveal: seconds since the object first became clickable, or null (T4) }
       -> { y, s }: the y it was drawn at (lifted or pressed) and the pose sprite.
     V6.hot.box(sprite, x, y, pad) -> { x, y, w, h }  the hotspot box (pad default 2, T22)
     V6.hot.particles.update(dt); V6.hot.particles.draw(g);   once per frame, last
     V6.hot.particles.clear()   in the scene's hide()

   DRAWING PARTS (call inside frame(g, t, dt); t = V6.t, frozen while motion is off)
   V6.hot.ring(g, s, x, y, t, o)        T1 hover/focus outline: 1 px cream just outside
       the sprite's own ink outline, corners notched, no pulse. Draw it before the
       sprite at the same x, y. o = { flip, col, ink }: ink adds an ink ring outside
       the cream (default: on the day sky, where cream on snow is under 3:1).
   V6.hot.brackets(g, x, y, w, h, t, o) T2 keyboard focus: four 3x3 L brackets 2 px
       outside the box, breathing 1 px (500 ms a state). o = { gap (2), inner (a 1 px
       cream border inside the box, T14 grid selection: use gap 1), still }
   V6.hot.slide(from, to, age) -> rect  T14: brackets moving between slots, 3 x 33 ms
       at 60%, 90%, 100%. from/to = { x, y, w, h }; age in seconds.
   V6.hot.arrow(g, x, y, t, o)          T6 the bobbing marker: a 5x3 cream triangle in ink,
       (x, y) = its tip. Offsets 0, 1, 2, 1 px (150 ms, top and bottom held 1.5x).
       Show it rarely (first visit after 4 s idle; near a signpost) and hide on hover.
   V6.hot.glove(g, x, y, t, o)          T14 list pointer: an 11 x 9 glove in the spark
       colour with a salmon cuff, pointing right, fingertip at (x, y), nudging 1 px
       (500 ms a state). o = { flip } points it left, o.still stops the nudge.
   V6.hot.glint(g, x, y, t, seed, o)    T5 a twinkle centred on (x, y), for objects under
       10 px of art: a 3x3 plus, 4 frames x 120 ms. Shares the glint schedule below.
       o.frame (0 to 3) draws one frame without the schedule (stills, previews).
   V6.hot.shine(g, s, x, y, t, seed, o) T3 the idle glint on a sprite: a 45 degree band
       sweeps across it in 4 frames x 80 ms (sliver, quarter, two thirds, tail).
       Cream on light pixels, salmon on dark ones; never on the ink outline. The band
       is capped (2, 4, 7, 2 px) so a small sprite never turns solid. o.frame as above.
     The glint schedule (T3): each object glints every 4 to 7 s (from its seed), only
     one glint is on screen at a time, at least 1.2 s apart, and none while a marker
     or an emote is showing. Objects that stop calling stop glinting (visited ones).
     Motion off: no glints.
   V6.hot.flash(g, s, x, y, age, o) -> false when done   T4 the first-reveal flash, drawn
       over the sprite: silhouette in cream, salmon with a pale centre and a 1 px swell,
       a centre pill, a centre line; 4 x 80 ms. Once per object per session.
   V6.hot.bubble(g, kind, x, y, age, o) -> true while showing, false when finished.
       T8 emote: kind '!' '?' 'note' 'heart' 'dots' 'star'. (x, y) = the tip of the
       tail: put it 1 px above the top of the head. age = seconds since it began, in
       real time (sum dt; never the frozen t). Pop in 3 x 60 ms (dot, 13 x 12, 11 x 11
       with the icon hopping 1 px), hold 1 s, pop out 2 x 60 ms; 1.3 s in all
       (V6.hot.bubble.life()). Keep 3 s between emotes and never two at once (caller).
       During the hold the icon wiggles on 280 ms frames (note and star bob, '?' sways,
       the heart beats, the dots appear one by one). Motion off: no pop, hop or wiggle;
       it appears and disappears. V6.hot.bubble.size(kind) -> { w, h } with the tail.
   V6.hot.burst(x, y, o) -> count spawned   click feedback into V6.hot.particles.
       o = { kind, col, pool }. Nothing spawns while motion is off.
       'sparkle' T11: hand drawn, 5 frames x 60 ms, three variants at random; col
                 tints the arms (default salmon).
       'dust'    T12: 6 to 8 dashes in a 2:1 ring, radius 4, 6, 8, 9, 4 x 80 ms.
       'snow'    a puff of 6 flakes thrown up, 6 x 80 ms (Celeste Dust.Burst; derived).
       'notes'   three rising notes, 13 x 80 ms, 160 ms apart, swaying 1 px (derived).
       'hearts'  three rising hearts, same timing (derived).
   V6.hot.particles  the shared pool: .update(dt) .draw(g) .clear() .count
       Particles live in the coordinates you burst them in: draw the pool under the
       same g.push camera. V6.hot.makePool(size) makes a separate pool.

   PRESS AND POP
   V6.hot.track(el, key, o) -> state   wires a hotspot <button>: hover, keyboard focus
       (:focus-visible), press (pointer, Space held, Enter flashes 80 ms) and visited
       (on click, unless o.visit === false). V6.hot.state(key) reads it:
       { hover, focus, lit (hover or focus), down, visited, key }.
   V6.hot.press.pose(key, s) -> { s, dy }   the sprite to draw and its y offset: T10
       squash (+2 wide, -1 tall, bottom anchored) while down (at least 50 ms), then a
       stretch (-1 wide, +1 tall, lifted 1 px) for 50 ms, then rest. Motion off: a
       plain 1 px depress and no stretch. V6.hot.press.dy(key) -> 0 or 1 (the depress).
       V6.hot.press.down(key) / up(key) / bind(el, key) for buttons made elsewhere.
   V6.hot.squashed(s, dw, dh) -> a cached copy of s, dw columns and dh rows wider or
       taller, made by duplicating or removing whole middle rows and columns (never
       scaled), anchored at the bottom centre.
   V6.hot.bounce(age, apex) -> { dy, dw, dh }   the item bounce (Slynyrd #24): 12 x 80 ms,
       squash, rise to the apex (8 px for a strata gem, 4 for chest items), squash on
       landing, a 2 px rebound. Draw V6.hot.squashed(s, dw, dh) at y + dy.
   V6.hot.hop(age) -> dy                 a letter or chip hop (04 notes F13): +1, -2, -1, 0
       on 60 ms frames.

   CURSORS (T17: CSS cursors, never drawn in the canvas)
   V6.hot.cursors sets --cur-arrow, --cur-hand and --cur-press on :root: an 11 x 14
       arrow and a 12 x 13 pointing hand (ink outline, spark fill, pale salmon shade on the
       edges turned from the light; --cur-press is the hand with its finger bent), one cursor pixel = 2 CSS
       px (the font pixel T), crisp at the current devicePixelRatio through image-set
       (1x and the current density), hotspots on the arrow tip and the fingertip,
       keyword fallbacks (auto, pointer). Refreshed on resize and DPR changes.
       .refresh()  .enable(false) removes the variables (the system cursor variant)
       .sprites    the art, for previews. .css the current values.
*/
(function () {
  const V6 = window.V6 = window.V6 || {};
  const TAU = Math.PI * 2;
  const NONE = Object.freeze({});

  /* ------------------------------------------------------------ numbers */
  const K = {
    lift: 1,                                   // T1 hovered objects rise 1 px
    brackets: { len: 3, gap: 2, state: 0.5 },  // T2 3x3 L brackets, 2 px out, 1 px breath, 500 ms a state
    slide: [0.033, 0.066, [0.6, 0.9, 1]],      // T14 3 frames x 33 ms
    marker: { frames: [[0, 0.225], [1, 0.15], [2, 0.225], [1, 0.15]] }, // T6 0,1,2,1 px at 150 ms, ends x1.5
    glove: { state: 0.5 },                     // T14 / T2 rhythm
    glint: { every: [4, 7], gap: 1.2, slot: 1.6, frame: 0.12 },   // T3 schedule; T5 twinkle 4 x 120 ms
    shine: { frame: 0.08, lead: [0.05, 0.32, 0.91, 1] }, // R1: leading edge 3, 18, 51, 56 of 56 px
    flash: { frame: 0.08 },                    // T4 4 x 80 ms
    bubble: { pop: 0.06, hold: 1.0, out: 0.06, wiggle: 0.28 },   // T8; wiggle from 01 notes T19
    press: { min: 0.05, enter: 0.08, pop: 0.05 },                // T10, T13
    sparkle: { frame: 0.06 },                  // T11 5 x 60 ms
    dust: { frame: 0.08, r: [4, 6, 8, 9], n: [8, 7, 5, 3] },     // T12
    snow: { frame: 0.08, n: 6, frames: 6, speed: [20, 34], spread: 0.9, grav: 70 },
    notes: { frame: 0.08, n: 3, frames: 13, rise: 15, stagger: 0.16 },
    bounce: { frame: 0.08 }
  };

  const PAL = () => V6.PAL;
  const C = c => V6.col(c);
  const now = () => (window.performance ? performance.now() : Date.now()) / 1000;
  const attention = { until: -1 };          // glints wait while a marker or emote shows

  function put(g, x, y, c) {
    x = (x | 0) + g.ox; y = (y | 0) + g.oy;
    if (x < g.cx0 || y < g.cy0 || x >= g.cx1 || y >= g.cy1) return;
    g.buf[y * g.W + x] = c;
  }
  /* colours, packed, resolved on first use */
  let COL = null;
  function cols() {
    if (COL) return COL;
    const A = PAL();
    COL = {
      ink: C(A.ink), cream: C(A.cream), white: C(A.white),
      salmon: C(A.flame[3]), rose: C(A.flame[1]), pink: C(A.flame[4]),
      shade: C((A.ui && A.ui.paperLo) || A.slate[8]), dark: C(A.slate[4])
    };
    return COL;
  }

  /* ----------------------------------------------------------- sprites
     Small hand drawn parts, built once from V6.PAL. k ink, c spark (cream), w paper
     white, s salmon, r rose, p pale salmon, l paper shade, d dark slate. */
  let SPR = null;
  function sprites() {
    if (SPR) return SPR;
    const A = PAL();
    const pal = {
      k: A.ink, c: A.cream, w: A.white, s: A.flame[3], r: A.flame[1], p: A.flame[4],
      l: (A.plum && A.plum[6]) || A.slate[8], d: A.slate[4],
      b: A.topic.rink[1], B: A.topic.rink[0], n: A.topic.music[1], N: A.topic.music[0],
      h: A.topic.shared[2], H: A.topic.shared[1], y: A.flame[3], Y: A.flame[4]
    };
    const S = (rows, o) => V6.sprite(rows, pal, o);
    SPR = {
      marker: S(['.kkkkk.', 'kccccck', '.kccck.', '..kck..', '...k...']),
      glove: S([                 // 9 x 7 inside, outlined to 11 x 9, pointing right
        '.ccc.....',
        'scccccccc',
        'sccccllll',
        'scccc....',
        'scccl....',
        'scccl....',
        '.lll.....'
      ], { outline: A.ink }),
      dot: S(['.k.', 'kwk', '.k.']),
      glyph: {
        '!': S(['ss', 'ss', 'ss', 'sr', '..', 'sr']),
        '?': S(['.bbb.', 'bb.bB', '...bB', '..bB.', '.....', '..bB.']),
        note: S(['..nn.', '..n.n', '..n..', 'nnn..', 'nnn..', '.NN..']),
        heart: S(['.hh.hh.', 'hhhhhhH', 'hhhhhhH', '.hhhhH.', '..hhH..', '...H...']),
        beat: S(['.h.h.', 'hhhhH', '.hhH.', '..H..']),
        star: S(['...y...', '..yYy..', 'yyyYyyy', '.yyyyy.', '.yy.yy.', '.y...y.']),
        dot: S(['dd', 'dd'])
      },
      note: S(['.nn', '.n.', '.n.', 'nn.', 'nn.'], { outline: A.ink }),
      heart: S(['hh.hh', 'hhhhH', '.hhH.', '..H..'], { outline: A.ink })
    };
    SPR.glove.ax = SPR.glove.W - 1; SPR.glove.ay = 2;   // the fingertip's outline
    return SPR;
  }

  /* ---------------------------------------------------------------- ring
     Built once per sprite: the cream ring is every empty pixel 4-adjacent to
     the sprite (so the corners stay notched); the optional ink ring is the
     next step out, which also fills those notches. */
  const RINGS = new WeakMap();
  function ringSprite(s, ink) {
    let m = RINGS.get(s);
    if (!m) { m = {}; RINGS.set(s, m); }
    const key = ink ? 'i' : 'c';
    if (m[key]) return m[key];
    const c = cols(), P = ink ? 2 : 1, W = s.W + 2 * P, H = s.H + 2 * P;
    const o = new V6.Surface(W, H);
    const solid = (x, y) => x >= 0 && y >= 0 && x < s.W && y < s.H && s.buf[y * s.W + x] !== 0;
    const d1 = (x, y) => solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const sx = x - P, sy = y - P;
      if (solid(sx, sy)) continue;
      if (d1(sx, sy)) o.buf[y * W + x] = c.cream;
      else if (ink && (d1(sx - 1, sy) || d1(sx + 1, sy) || d1(sx, sy - 1) || d1(sx, sy + 1))) o.buf[y * W + x] = c.ink;
    }
    o.ax = s.ax + P; o.ay = s.ay + P;
    return (m[key] = o);
  }
  function ring(g, s, x, y, t, o) {
    o = o || NONE;
    const ink = o.ink !== undefined ? !!o.ink : V6.sky === 'day';
    const r = ringSprite(s, ink);
    if (o.col !== undefined) { const map = {}; map[cols().cream] = C(o.col); g.spr(r, x, y, { flip: o.flip, map }); }
    else g.spr(r, x, y, { flip: o.flip });
  }

  /* ------------------------------------------------------------ brackets */
  function brackets(g, x, y, w, h, t, o) {
    o = o || NONE;
    const c = cols(), B = K.brackets;
    const breath = (!o.still && V6.motion) ? Math.floor((t || 0) / B.state) & 1 : 0;
    const gap = (o.gap === undefined ? B.gap : o.gap) + breath;
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    if (o.inner) g.box(x, y, w, h, c.cream);
    const x0 = x - 1 - gap, y0 = y - 1 - gap, x1 = x + w + gap, y1 = y + h + gap, L = B.len;
    // ink backing first, then the cream L on top
    for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
      for (let i = -1; i <= L; i++) {
        for (let j = -1; j <= 1; j++) { put(g, cx + sx * i, cy + j, c.ink); put(g, cx + j, cy + sy * i, c.ink); }
      }
    }
    for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
      for (let i = 0; i < L; i++) { put(g, cx + sx * i, cy, c.cream); put(g, cx, cy + sy * i, c.cream); }
    }
  }
  function slide(a, b, age) {
    if (!a || !V6.motion || age >= K.slide[1]) return b;
    const k = age < K.slide[0] ? K.slide[2][0] : K.slide[2][1];
    const L = (p, q) => Math.round(p + (q - p) * k);
    return { x: L(a.x, b.x), y: L(a.y, b.y), w: L(a.w, b.w), h: L(a.h, b.h) };
  }

  /* --------------------------------------------------------------- marker */
  function stepped(table, t) {
    let per = 0;
    for (const f of table) per += f[1];
    let u = ((t % per) + per) % per;
    for (const f of table) { if (u < f[1]) return f[0]; u -= f[1]; }
    return table[0][0];
  }
  function arrow(g, x, y, t, o) {
    o = o || NONE;
    const s = sprites().marker;
    const dy = V6.motion ? stepped(K.marker.frames, (t || 0) + (o.seed ? V6.hash(o.seed, 7, 3) : 0)) : 0;
    g.blit(s, Math.round(x) - 3, Math.round(y) - 4 - dy);
    attention.until = (t || 0) + K.glint.gap;
  }
  function glove(g, x, y, t, o) {
    o = o || NONE;
    const s = sprites().glove;
    // rests 1 px back and nudges forward to touch (x, y)
    const n = (V6.motion && !o.still) ? Math.floor((t || 0) / K.glove.state) & 1 : 1;
    g.spr(s, Math.round(x) + (o.flip ? 1 - n : n - 1), Math.round(y), { flip: o.flip });
  }

  /* -------------------------------------------------------- glint schedule
     Slots of K.glint.slot seconds; each object wants the slot its own period
     lands in; when two want the same slot, a hash of the slot picks one. A
     glint plays at the start of its slot, so two are always >= 1.2 s apart. */
  const seen = new Map();        // seed -> frame it was last asked about
  function active() {
    const f = V6.frameCount || 0, out = [];
    for (const [s, at] of seen) { if (f - at <= 2) out.push(s); else seen.delete(s); }
    return out;
  }
  function period(seed) { const E = K.glint.every; return E[0] + (E[1] - E[0]) * V6.hash(seed | 0, 11, 5); }
  function wants(seed, k) {
    const L = K.glint.slot, P = period(seed), ph = V6.hash(seed | 0, 13, 9) * P;
    const m = Math.ceil((k * L - ph) / P);
    return ph + m * P < (k + 1) * L;
  }
  /** seconds into this object's glint, or -1 when it is not glinting now */
  function glintAge(t, seed) {
    if (!V6.motion) return -1;
    seed = seed | 0;
    seen.set(seed, V6.frameCount || 0);
    if (t < attention.until) return -1;
    const L = K.glint.slot, k = Math.floor(t / L), u = t - k * L;
    if (u > 0.5 || !wants(seed, k)) return -1;
    let best = seed, bh = V6.hash(seed, k, 21);
    for (const s of active()) {
      if (s === seed || !wants(s, k)) continue;
      const h = V6.hash(s, k, 21);
      if (h > bh) { bh = h; best = s; }
    }
    return best === seed ? u : -1;
  }

  /* ------------------------------------------------------- glint (plus) */
  const TWINKLE = [ // [dx, dy, colour key]
    [[0, 0, 's']],
    [[0, 0, 'c'], [-1, 0, 's'], [1, 0, 's'], [0, -1, 's'], [0, 1, 's']],
    [[0, 0, 'w'], [-1, 0, 'c'], [1, 0, 'c'], [0, -1, 'c'], [0, 1, 'c']],
    [[0, 0, 's'], [-1, 0, 'r'], [1, 0, 'r'], [0, -1, 'r'], [0, 1, 'r']]
  ];
  function glint(g, x, y, t, seed, o) {
    o = o || NONE;
    let f = o.frame;
    if (f === undefined) {
      const a = glintAge(t || 0, seed);
      if (a < 0) return false;
      f = Math.floor(a / K.glint.frame);
    }
    if (f < 0 || f >= TWINKLE.length) return false;
    const c = cols(), map = { s: c.salmon, c: c.cream, w: c.white, r: c.rose };
    x = Math.round(x); y = Math.round(y);
    if (o.ink || (o.ink === undefined && V6.sky === 'day')) for (const p of TWINKLE[f]) for (const d of [[-1, 0], [1, 0], [0, -1], [0, 1]]) put(g, x + p[0] + d[0], y + p[1] + d[1], c.ink);
    for (const p of TWINKLE[f]) put(g, x + p[0], y + p[1], map[p[2]]);
    return true;
  }

  /* -------------------------------------------------------- shine (sweep) */
  const SHINE = new WeakMap();
  function shineMap(s) {
    let m = SHINE.get(s);
    if (m) return m;
    const ink = cols().ink, n = s.W * s.H;
    const kind = new Uint8Array(n);    // 0 skip, 1 light (cream), 2 dark (salmon)
    for (let i = 0; i < n; i++) {
      const v = s.buf[i];
      if (!v || v === ink) continue;
      const r = v & 255, gg = (v >>> 8) & 255, b = (v >>> 16) & 255;
      kind[i] = (0.2126 * r + 0.7152 * gg + 0.0722 * b) < 96 ? 2 : 1;
    }
    m = { kind, span: s.W + s.H - 2 };
    SHINE.set(s, m);
    return m;
  }
  function shine(g, s, x, y, t, seed, o) {
    o = o || NONE;
    let f = o.frame;
    if (f === undefined) {
      const a = glintAge(t || 0, seed);
      if (a < 0) return false;
      f = Math.floor(a / K.shine.frame);
    }
    if (f < 0 || f > 3) return false;
    // the leading edge follows saint11's measured fractions; the band is a sliver,
    // a quarter, the smear, a tail, capped so a small sprite never turns solid
    const m = shineMap(s), U = m.span, c = cols();
    const hi = Math.round(K.shine.lead[f] * U), wide = [2, Math.min(4, Math.ceil(U / 4)), Math.min(7, Math.ceil(U / 3)), 2][f];
    const lo = hi - wide + 1;
    const flip = o.flip, X0 = Math.round(x) - (flip ? s.W - 1 - s.ax : s.ax), Y0 = Math.round(y) - s.ay;
    const light = o.col !== undefined ? C(o.col) : c.cream, dark = c.salmon;
    for (let j = 0; j < s.H; j++) {
      const i0 = Math.max(0, lo - j), i1 = Math.min(s.W - 1, hi - j);
      for (let i = i0; i <= i1; i++) {   // i is the screen column; the band stays lit from the upper left
        const k = m.kind[j * s.W + (flip ? s.W - 1 - i : i)];
        if (k) put(g, X0 + i, Y0 + j, k === 1 ? light : dark);
      }
    }
    return true;
  }

  /* --------------------------------------------------------------- flash */
  function flash(g, s, x, y, age, o) {
    o = o || NONE;
    if (!V6.motion || age < 0) return age < 0;
    const f = Math.floor(age / K.flash.frame);
    if (f > 3) return false;
    const c = cols(), flip = o.flip;
    const X0 = Math.round(x) - (flip ? s.W - 1 - s.ax : s.ax), Y0 = Math.round(y) - s.ay;
    const cx = X0 + (s.W >> 1), cy = Y0 + (s.H >> 1);
    if (f === 0) g.spr(s, x, y, { flip, col: c.cream });
    else if (f === 1) {
      g.ring(s, x, y, c.salmon, { flip });
      g.spr(s, x, y, { flip, col: c.salmon });
      const m = shineMap(s), rx = Math.max(1, s.W >> 2), ry = Math.max(1, s.H >> 3);
      for (let j = 0; j < s.H; j++) for (let i = 0; i < s.W; i++) {
        if (Math.abs(i - (s.W >> 1)) <= rx && Math.abs(j - (s.H >> 1)) <= ry && m.kind[j * s.W + (flip ? s.W - 1 - i : i)]) put(g, X0 + i, Y0 + j, c.cream);
      }
    } else if (f === 2) {
      const w = Math.max(3, Math.round(s.W / 3)), px0 = cx - (w >> 1);   // a pill: cream with salmon ends
      g.r(px0, cy - 1, w, 2, c.cream); g.r(px0 - 1, cy - 1, 1, 2, c.salmon); g.r(px0 + w, cy - 1, 1, 2, c.salmon);
    } else {
      g.r(cx, cy - 1, 1, 2, c.cream);
    }
    return true;
  }

  /* -------------------------------------------------------------- bubble */
  function bubbleLife() { const B = K.bubble; return B.pop * 3 + B.hold + B.out * 2; }
  /* a bubble body w x h (outline included), bottom edge at by, centred on cx; the
     tail joins at cx. Corners are cut in two steps when it is big enough. */
  function body(g, cx, by, w, h, c) {
    const x0 = cx - (w >> 1), y0 = by - h + 1, big = w >= 7 && h >= 7, k = big ? 2 : 1;
    // fill
    for (let j = 1; j < h - 1; j++) {
      const inset = big && (j === 1 || j === h - 2) ? 1 : 0;
      g.r(x0 + 1 + inset, y0 + j, w - 2 - 2 * inset, 1, c.white);
    }
    // inner shade: bottom row and right column
    if (big) { g.r(x0 + 2, by - 1, w - 4, 1, c.shade); g.r(x0 + w - 2, y0 + 2, 1, h - 4, c.shade); }
    // outline
    g.r(x0 + k, y0, w - 2 * k, 1, c.ink); g.r(x0 + k, by, w - 2 * k, 1, c.ink);
    g.r(x0, y0 + k, 1, h - 2 * k, c.ink); g.r(x0 + w - 1, y0 + k, 1, h - 2 * k, c.ink);
    if (big) { put(g, x0 + 1, y0 + 1, c.ink); put(g, x0 + w - 2, y0 + 1, c.ink); put(g, x0 + 1, by - 1, c.ink); put(g, x0 + w - 2, by - 1, c.ink); }
    return { x0, y0 };
  }
  function tail(g, x, y, c) {
    put(g, x, y, c.ink);
    put(g, x - 1, y - 1, c.ink); put(g, x, y - 1, c.white); put(g, x + 1, y - 1, c.ink);
  }
  function bubble(g, kind, x, y, age, o) {
    const B = K.bubble, life = bubbleLife();
    if (age < 0) return true;
    if (age >= life) return false;
    const c = cols(), G = sprites().glyph;
    x = Math.round(x); y = Math.round(y);
    const motion = V6.motion, by = y - 2;
    let stage = 'full';
    if (motion) {
      if (age < B.pop) stage = 'dot';
      else if (age < B.pop * 2) stage = 'over';
      else if (age < B.pop * 3) stage = 'hop';
      else if (age >= life - B.out) stage = 'dot';
      else if (age >= life - B.out * 2) stage = 'small';
    }
    attention.until = Math.max(attention.until, (V6.t || 0) + K.glint.gap);
    if (stage === 'dot') { g.blit(sprites().dot, x - 1, y - 3); return true; }
    if (stage === 'small') { tail(g, x, y, c); body(g, x, by, 7, 7, c); put(g, x, by, c.white); return true; }
    const dots = kind === 'dots';
    const w = (stage === 'over' ? 13 : 11) + (dots ? 2 : 0), h = stage === 'over' ? 12 : 11;
    tail(g, x, y, c);
    const b = body(g, x, by, w, h, c);
    put(g, x, by, c.white);
    if (stage === 'over') return true;
    // the icon, in the 9 x 9 inside
    const hold = Math.max(0, age - B.pop * 3);
    const wig = motion ? Math.floor(hold / B.wiggle) & 1 : 0;
    const lift = stage === 'hop' ? 1 : 0;
    // the inside is 9 x 9; its last row and column are the shade, so icons sit in 8 x 8
    const gx0 = b.x0 + 1, gy0 = b.y0 + 1;
    if (dots) {         // a wider body: three 2 x 2 dots with a 1 px margin each side
      const n = motion ? Math.min(3, 1 + Math.floor(hold / B.wiggle) % 4) : 3;
      for (let i = 0; i < n; i++) g.blit(G.dot, gx0 + 1 + i * 3, gy0 + 3 - lift);
      return true;
    }
    const gl = G[kind] || G['!'];
    let gx = gx0 + ((8 - gl.W + 1) >> 1), gy = gy0 + ((8 - gl.H) >> 1) - lift;
    if (motion && stage === 'full') {
      if (kind === 'note' || kind === 'star') gy -= wig;
      else if (kind === '?') gx += wig;
    }
    if (kind === 'heart' && wig && motion && stage === 'full') { const b2 = G.beat; g.blit(b2, gx0 + ((8 - b2.W + 1) >> 1), gy + 1); return true; }
    g.blit(gl, gx, gy);
    return true;
  }
  bubble.life = bubbleLife;
  bubble.kinds = ['!', '?', 'note', 'heart', 'dots', 'star'];
  bubble.size = kind => ({ w: kind === 'dots' ? 13 : 11, h: 13 });

  /* ------------------------------------------------------------ particles
     Fixed typed arrays; nothing is allocated per frame. Every kind is drawn
     from its spawn values and its age, stepped at its frame rate, so the
     motion moves in whole pixels at pixel-art rates. */
  const KINDS = ['sparkle', 'dust', 'snow', 'notes', 'hearts'];
  // sparkle variants: frames of [dx, dy, colour key]; s spark (cream), a arm (col), d deep rose
  const SPARK = (function () {
    const plus = (x, y, r, c, a) => { const o = [[x, y, c]]; for (let i = 1; i <= r; i++) o.push([x - i, y, a], [x + i, y, a], [x, y - i, a], [x, y + i, a]); return o; };
    const star = (x, y) => { // 9 x 9: 3 x 3 core, 1 px arms to 4
      const o = [[x, y, 's'], [x - 1, y, 's'], [x + 1, y, 's'], [x, y - 1, 's'], [x, y + 1, 's'], [x - 1, y - 1, 'a'], [x + 1, y - 1, 'a'], [x - 1, y + 1, 'a'], [x + 1, y + 1, 'a']];
      for (let i = 2; i <= 4; i++) o.push([x - i, y, i < 4 ? 'a' : 'd'], [x + i, y, i < 4 ? 'a' : 'd'], [x, y - i, i < 4 ? 'a' : 'd'], [x, y + i, i < 4 ? 'a' : 'd']);
      return o;
    };
    const v = (s1, s2, f4, f5) => [
      [[0, 0, 's']],
      plus(0, 0, 2, 's', 'a'),
      star(0, 0).concat(plus(s1[0], s1[1], 1, 's', 'a'), plus(s2[0], s2[1], 1, 's', 'a')),
      f4,
      f5
    ];
    return [
      v([5, -4], [-4, 3], [[-4, -1, 'a'], [4, -2, 's'], [1, -5, 'a'], [-2, 4, 'a']].concat(plus(5, -5, 1, 's', 'a')), [[-4, -2, 'd'], [5, -6, 'd']]),
      v([-5, -4], [4, 3], [[4, -1, 'a'], [-4, -2, 's'], [-1, -5, 'a'], [2, 4, 'a']].concat(plus(-5, -5, 1, 's', 'a')), [[4, -2, 'd'], [-5, -6, 'd']]),
      v([4, -5], [-5, -1], [[-5, -2, 'a'], [3, -4, 's'], [5, 1, 'a'], [0, -5, 'a']].concat(plus(4, -6, 1, 's', 'a')), [[-5, -3, 'd'], [4, -7, 'd']])
    ];
  })();

  function makePool(size) {
    size = size || 96;
    const X = new Float32Array(size), Y = new Float32Array(size), VX = new Float32Array(size), VY = new Float32Array(size);
    const AGE = new Float32Array(size), LIFE = new Float32Array(size);
    const KIND = new Uint8Array(size), VAR = new Uint8Array(size), COLA = new Uint32Array(size);
    let n = 0;
    const pool = {
      size,
      get count() { return n; },
      spawn(kind, x, y, vx, vy, life, delay, col, variant) {
        if (n >= size) return -1;
        const i = n++;
        X[i] = x; Y[i] = y; VX[i] = vx; VY[i] = vy; AGE[i] = -(delay || 0); LIFE[i] = life;
        KIND[i] = kind; COLA[i] = col; VAR[i] = variant || 0;
        return i;
      },
      update(dt) {
        dt = Math.min(0.1, Math.max(0, dt || 0));
        for (let i = 0; i < n; i++) {
          AGE[i] += dt;
          if (AGE[i] >= LIFE[i]) {
            n--;
            X[i] = X[n]; Y[i] = Y[n]; VX[i] = VX[n]; VY[i] = VY[n]; AGE[i] = AGE[n]; LIFE[i] = LIFE[n];
            KIND[i] = KIND[n]; COLA[i] = COLA[n]; VAR[i] = VAR[n];
            i--;
          }
        }
        return pool;
      },
      draw(g) {
        const c = cols(), spr = sprites();
        for (let i = 0; i < n; i++) {
          const a = AGE[i];
          if (a < 0) continue;
          const kind = KIND[i], x0 = Math.round(X[i]), y0 = Math.round(Y[i]), col = COLA[i];
          if (kind === 0) { // sparkle
            const fr = SPARK[VAR[i] % 3][Math.min(4, Math.floor(a / K.sparkle.frame))];
            for (const p of fr) put(g, x0 + p[0], y0 + p[1], p[2] === 's' ? c.cream : p[2] === 'a' ? col : c.rose);
          } else if (kind === 1) { // dust ring
            const f = Math.min(3, Math.floor(a / K.dust.frame)), r = K.dust.r[f], m = K.dust.n[f], tot = K.dust.n[0];
            for (let k = 0; k < tot; k++) {
              if ((k * 5 + VAR[i]) % tot >= m) continue; // lose dashes frame by frame
              const ang = (k / tot) * TAU + VAR[i] * 0.4;
              const dx = Math.round(Math.cos(ang) * r), dy = Math.round(Math.sin(ang) * r * 0.5);
              put(g, x0 + dx, y0 + dy, col); put(g, x0 + dx + (Math.cos(ang) >= 0 ? 1 : -1), y0 + dy, col);
            }
          } else if (kind === 2) { // snow flake: thrown up, falls back
            const q = Math.floor(a / K.snow.frame) * K.snow.frame;
            const x = Math.round(X[i] + VX[i] * q), y = Math.round(Y[i] + VY[i] * q + 0.5 * K.snow.grav * q * q);
            const f = Math.floor(a / K.snow.frame);
            if (f < 2) { put(g, x, y, col); put(g, x + 1, y, c.white); put(g, x, y + 1, col); put(g, x + 1, y + 1, col); }
            else if (f < 5) put(g, x, y, f < 4 ? c.white : col);
            else if (V6.bay(x, y) < 0.5) put(g, x, y, col);
          } else { // rising notes and hearts
            const f = Math.floor(a / K.notes.frame), q = f / (K.notes.frames - 1);
            const sway = [0, 0, 1, 1, 1, 0, 0, -1, -1, -1][(f + VAR[i]) % 10];
            const x = x0 + sway, y = y0 - Math.round(K.notes.rise * (1 - (1 - q) * (1 - q)));
            const s = kind === 3 ? spr.note : spr.heart;
            if (f < K.notes.frames - 2) g.blit(s, x - (s.W >> 1), y - s.H + 1);
            else put(g, x, y - 2, kind === 3 ? C(PAL().topic.music[2]) : C(PAL().topic.shared[2]));
          }
        }
        return pool;
      },
      clear() { n = 0; return pool; }
    };
    return pool;
  }
  const particles = makePool(96);
  let burstN = 0;
  function burst(x, y, o) {
    if (!V6.motion) return 0;
    o = o || NONE;
    const kind = KINDS.indexOf(o.kind || 'sparkle');
    if (kind < 0) return 0;
    const pool = o.pool || particles, R = V6.rng(((++burstN) * 2654435761) >>> 0), A = PAL(), S = V6.skyPal();
    x = Math.round(x); y = Math.round(y);
    if (kind === 0) return pool.spawn(0, x, y, 0, 0, K.sparkle.frame * 5, 0, C(o.col || A.flame[3]), Math.floor(R() * 3)) >= 0 ? 1 : 0;
    if (kind === 1) return pool.spawn(1, x, y, 0, 0, K.dust.frame * 4, 0, C(o.col || (S.snow ? S.snow[0] : A.slate[6])), Math.floor(R() * 8)) >= 0 ? 1 : 0;
    let made = 0;
    if (kind === 2) {
      const N = K.snow;
      for (let i = 0; i < N.n; i++) {
        const ang = -Math.PI / 2 + ((i + 0.5) / N.n - 0.5) * 2 * N.spread + (R() - 0.5) * 0.3, sp = N.speed[0] + (N.speed[1] - N.speed[0]) * R();
        if (pool.spawn(2, x, y, Math.cos(ang) * sp, Math.sin(ang) * sp, N.frame * N.frames, 0, C(o.col || (S.snow ? S.snow[1] : A.slate[7])), 0) >= 0) made++;
      }
      return made;
    }
    const N = K.notes, col = C(o.col || (kind === 3 ? A.topic.music[2] : A.topic.shared[2]));
    for (let i = 0; i < N.n; i++) {
      if (pool.spawn(kind, x + (i - 1) * 4 + Math.round((R() - 0.5) * 2), y - (i & 1), 0, 0, N.frame * N.frames, i * N.stagger, col, Math.floor(R() * 10)) >= 0) made++;
    }
    return made;
  }
  if (V6.on) V6.on('motion', on => { if (!on) particles.clear(); });

  /* ---------------------------------------------------- squash and stretch */
  const SQ = new WeakMap();
  function squashed(s, dw, dh) {
    dw = dw | 0; dh = dh | 0;
    if (!dw && !dh) return s;
    let m = SQ.get(s);
    if (!m) { m = {}; SQ.set(s, m); }
    const key = dw + ',' + dh;
    if (m[key]) return m[key];
    const W = s.W, H = s.H, nW = Math.max(1, W + dw), nH = Math.max(1, H + dh);
    // source column for each new column: duplicate or drop around the middle
    const colMap = new Int16Array(nW), rowMap = new Int16Array(nH);
    const mid = W >> 1, midR = H >> 1;
    for (let i = 0; i < nW; i++) colMap[i] = dw >= 0 ? (i < mid ? i : i < mid + dw ? mid : i - dw) : (i < mid ? i : i - dw);
    for (let j = 0; j < nH; j++) rowMap[j] = dh >= 0 ? (j < midR ? j : j < midR + dh ? midR : j - dh) : (j < midR ? j : j - dh);
    const o = new V6.Surface(nW, nH);
    for (let j = 0; j < nH; j++) { const sr = Math.min(H - 1, rowMap[j]) * W; for (let i = 0; i < nW; i++) o.buf[j * nW + i] = s.buf[sr + Math.min(W - 1, colMap[i])]; }
    // keep the bottom-centre point where it was, whatever the anchor: a squash
    // happens on the ground (an icon anchored at its top left squashed down and
    // right before)
    o.ax = s.ax + Math.round(dw / 2);
    o.ay = s.ay + dh;
    m[key] = o;
    return o;
  }

  /* ---------------------------------------------------------------- press */
  const ST = new Map();
  function state(key) {
    let s = ST.get(key);
    if (!s) { s = { key, hover: false, focus: false, lit: false, down: false, t0: -9, t1: -9, visited: false }; ST.set(key, s); }
    return s;
  }
  const press = {
    down(key) { const s = state(key); s.down = true; s.t0 = now(); },
    up(key) {
      const s = state(key); if (!s.down) return;
      const wait = Math.max(0, K.press.min - (now() - s.t0));
      const release = () => { s.down = false; s.t1 = now(); };
      if (wait > 0) setTimeout(release, wait * 1000); else release();
    },
    tap(key) { press.down(key); setTimeout(() => press.up(key), K.press.enter * 1000); },
    dy(key) { return state(key).down ? 1 : 0; },
    pose(key, s) {
      const st = state(key);
      if (st.down) return V6.motion ? { s: squashed(s, 2, -1), dy: 0 } : { s, dy: 1 };
      if (V6.motion && now() - st.t1 < K.press.pop) return { s: squashed(s, -1, 1), dy: -1 };
      return { s, dy: 0 };
    },
    bind(el, key) {
      const d = e => { if (e.button === undefined || e.button === 0) press.down(key); };
      const u = () => press.up(key);
      const kd = e => { if (e.repeat) return; if (e.key === ' ') press.down(key); else if (e.key === 'Enter') press.tap(key); };
      const ku = e => { if (e.key === ' ') press.up(key); };
      el.addEventListener('pointerdown', d); el.addEventListener('pointerup', u);
      el.addEventListener('pointerleave', u); el.addEventListener('pointercancel', u);
      el.addEventListener('keydown', kd); el.addEventListener('keyup', ku); el.addEventListener('blur', u);
      return () => {
        el.removeEventListener('pointerdown', d); el.removeEventListener('pointerup', u);
        el.removeEventListener('pointerleave', u); el.removeEventListener('pointercancel', u);
        el.removeEventListener('keydown', kd); el.removeEventListener('keyup', ku); el.removeEventListener('blur', u);
      };
    }
  };
  function track(el, key, o) {
    o = o || NONE;
    const s = state(key);
    const sync = () => { s.lit = s.hover || s.focus; };
    el.addEventListener('pointerenter', () => { s.hover = true; sync(); });
    el.addEventListener('pointerleave', () => { s.hover = false; sync(); });
    el.addEventListener('focus', () => { s.focus = !!(el.matches && el.matches(':focus-visible')); sync(); });
    el.addEventListener('blur', () => { s.focus = false; sync(); });
    el.addEventListener('click', () => { if (o.visit !== false) s.visited = true; });
    press.bind(el, key);
    return s;
  }

  /* ---------------------------------------------------------------- object */
  function box(s, x, y, pad) {
    pad = pad === undefined ? 2 : pad;
    return { x: Math.round(x) - s.ax - pad, y: Math.round(y) - s.ay - pad, w: s.W + pad * 2, h: s.H + pad * 2 };
  }
  function object(g, s, x, y, t, o) {
    o = o || NONE;
    const st = o.key !== undefined ? state(o.key) : { lit: !!o.lit, focus: !!o.focus, down: false, visited: !!o.visited };
    const lit = o.lit !== undefined ? o.lit : st.lit, focus = o.focus !== undefined ? o.focus : st.focus;
    const pose = o.key !== undefined ? press.pose(o.key, s) : { s, dy: 0 };
    const lift = lit && !st.down ? (o.lift === undefined ? K.lift : o.lift) : 0;
    const yy = Math.round(y) + pose.dy - lift;
    if (focus) { const b = box(s, x, y, 0); brackets(g, b.x, b.y, b.w, b.h, t); }
    if (lit) ring(g, pose.s, x, yy, t, { flip: o.flip });
    g.spr(pose.s, x, yy, { flip: o.flip });
    if (o.reveal !== undefined && o.reveal !== null && flash(g, pose.s, x, yy, o.reveal, { flip: o.flip })) return { y: yy, s: pose.s };
    if (!lit && !st.visited && o.glint !== false && o.seed !== undefined) {
      if (s.W >= 12 && s.H >= 12) shine(g, pose.s, x, yy, t, o.seed, { flip: o.flip });
      else { const b = box(s, x, yy, 0); glint(g, b.x + 2, b.y + 2, t, o.seed); }
    }
    return { y: yy, s: pose.s };
  }

  /* ---------------------------------------------------------------- bounce */
  const BOUNCE = [ // Slynyrd #24, apex 8: [rise, dw, dh]
    [0, 0, 0], [0, 2, -3], [1, -1, 1], [5, 0, 0], [7, 0, 0], [8, 0, 0], [7, 0, 0], [5, 0, 0], [3, 0, 0], [0, 3, -3], [2, 0, 0], [0, 0, 0]
  ];
  function bounce(age, apex) {
    if (!V6.motion || age < 0) return { dy: 0, dw: 0, dh: 0 };
    const f = Math.floor(age / K.bounce.frame);
    if (f >= BOUNCE.length) return { dy: 0, dw: 0, dh: 0 };
    const b = BOUNCE[f], k = (apex || 8) / 8;
    const sq = k < 0.75 ? 0.67 : 1;
    return { dy: -Math.round(b[0] * k), dw: Math.round(b[1] * sq), dh: Math.round(b[2] * sq) };
  }
  const HOP = [1, -2, -1, 0];   // 04 notes F13: anticipation, up 2, settle (60 ms frames)
  function hop(age) {
    if (!V6.motion || age < 0) return 0;
    const f = Math.floor(age / 0.06);
    return f < HOP.length ? HOP[f] : 0;
  }

  /* --------------------------------------------------------------- cursors */
  const cursors = { css: {}, on: true };
  let CUR = null;
  function cursorSprites() {
    if (CUR) return CUR;
    const A = PAL();
    // ink outline, cream fill, a pale salmon shade on the edges turned from the light
    const pal = { k: A.ink, c: A.cream, s: A.flame[4], r: A.flame[3] };
    const S = (rows, o) => V6.sprite(rows, pal, o);
    const hand = [                // 10 x 11 inside, outlined to 12 x 13
      '...cc.....',
      '...cc.....',
      '...cc.....',
      '...ccscc..',
      '...ccsccsc',
      'cc.ccsccsc',
      'cccccccccs',
      'ccccccccss',
      '.ccccccccs',
      '..ccccccs.',
      '...cccss..'
    ];
    CUR = {
      arrow: { s: S([
        'k..........',
        'kk.........',
        'kck........',
        'kcck.......',
        'kccsk......',
        'kcccsk.....',
        'kccccsk....',
        'kcccccsk...',
        'kccccccsk..',
        'kccccccskk.',
        'kcckcsk....',
        'kckkcsk....',
        'kk..kcsk...',
        '.....kk....'
      ]), hx: 0, hy: 0 },
      hand: { s: S(hand, { outline: A.ink }), hx: 5, hy: 0 },
      press: { s: S(['..........'].concat(hand.slice(0, 2), hand.slice(3)), { outline: A.ink }), hx: 5, hy: 1 }
    };
    return CUR;
  }
  Object.defineProperty(cursors, 'sprites', { get: cursorSprites, enumerable: true });
  let lastDpr = 0;
  function supports(v) { try { return !!(window.CSS && CSS.supports && CSS.supports('cursor', v)); } catch (e) { return false; } }
  function refreshCursors() {
    if (!document || !document.documentElement) return;
    const root = document.documentElement.style;
    if (!cursors.on) { for (const n of ['arrow', 'hand', 'press']) root.removeProperty('--cur-' + n); cursors.css = {}; return; }
    const dpr = window.devicePixelRatio || 1;
    const dev = Math.max(2, Math.round(2 * dpr));  // device px per cursor pixel: the font pixel T
    const css = dev / dpr;                          // CSS px per cursor pixel (2 at 1x, 2x, 3x)
    const probe = 'url("data:image/png;base64,iVBORw0KGgo=") 1x';
    const fn = supports('image-set(' + probe + ') 0 0, auto') ? 'image-set' : supports('-webkit-image-set(' + probe + ') 0 0, auto') ? '-webkit-image-set' : '';
    const S = cursorSprites();
    for (const name of ['arrow', 'hand', 'press']) {
      const c = S[name], hx = Math.round(c.hx * css), hy = Math.round(c.hy * css);
      const one = V6.toDataURL(c.s, 2), here = dev === 2 ? one : V6.toDataURL(c.s, dev);
      const fall = name === 'arrow' ? 'auto' : 'pointer';
      let v;
      if (fn && dev !== 2) v = fn + '(url("' + one + '") 1x, url("' + here + '") ' + dpr + 'x) ' + hx + ' ' + hy + ', ' + fall;
      else if (fn) v = fn + '(url("' + one + '") 1x) ' + hx + ' ' + hy + ', ' + fall;
      else v = 'url("' + one + '") ' + hx + ' ' + hy + ', ' + fall;
      cursors.css[name] = v;
      root.setProperty('--cur-' + name, v);
    }
    lastDpr = dpr;
  }
  cursors.refresh = refreshCursors;
  cursors.enable = on => { cursors.on = !!on; refreshCursors(); };
  function watchDpr() {
    if (!window.matchMedia) return;
    const m = matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
    if (m.addEventListener) m.addEventListener('change', () => { refreshCursors(); watchDpr(); }, { once: true });
  }
  try { refreshCursors(); watchDpr(); } catch (e) { console.error(e); }
  if (V6.on) V6.on('resize', () => { if ((window.devicePixelRatio || 1) !== lastDpr) refreshCursors(); });

  V6.hot = {
    K, ring, brackets, slide, arrow, glove, glint, shine, flash, bubble, burst, particles, makePool,
    track, state, press, object, box, squashed, bounce, hop, cursors, sprites
  };
})();
