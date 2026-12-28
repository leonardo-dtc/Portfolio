'use strict';
/* v6 · the pixel edition · fx.js: ambient life (weather, light, water,
   foliage, critters). Owner: ambient. Contract: v6/BUILD.md, "Ambient life";
   REFERENCES.md, "Ambient life". Numbers: refs/03-ambient.md (measured from
   Mark Ferrari's Canvas Cycle and Living Worlds, saint11's tutorials,
   Kirokaze, Waneella, Slynyrd), refs/05-subjects.md (Winlu's chimney, Sqd's
   fireflies, Slynyrd's leaves, Toyoi) and refs/04-type-palette.md (dither
   ladders). Each number in K below names its source.

   The rule of the references: calm scenes move very little (Ferrari's calm
   scenes animate 0.4 to 5 percent of pixels, Waneella's garden 0.74 percent
   per frame). Small bright things step fast (FAST 60 ms), twinkles and
   breath at MED (100 to 120 ms), large soft things slowly (SLOW 200 to 240
   ms); big areas change by one palette step only; rare events come from
   rest-heavy cycles, each with its own random phase.

   Everything is a pure function of the animation time t and a seed: the same
   t draws the same frame, a frozen t (motion off) draws a still (cycles held
   on their lit frame, events left out), and a scene that has just opened is
   already warm (smoke already rising, snow already falling). Per-particle
   numbers live in typed arrays laid out once per size; nothing is allocated
   per frame. Colours come only from V6.PAL, mostly through V6.skyPal(sky), so
   night, dusk and day all work; ramps are indexed with clamps, so they
   survive palette edits.

   SYSTEMS   const s = V6.fx.snow(o)   (or stars, fireflies, smoke, leaves, birds, gusts, motes)
     s.update(dt, t)   remember t: pass the frame's t (V6.t, frozen when motion is off)
     s.draw(g)         draw into a Surface; honours g.push camera and clip
     s.resize(W, H)    re-lay out for a new stage size (call it from the scene's resize)
     s.set(o)          change options (sky, area, density...) and re-lay out
     s.quiet = true    holds back the system's events (shooting star, flock, gust streak)
                       while an interaction plays (03 pitfall 12: one event at a time)
   Options every system takes:
     seed              any integer; the layout and every schedule follow from it
     sky               'night' | 'dusk' | 'day'; default null = V6.sky, read every frame
     x, y, w, h        the area in art px (default: the whole stage), or
     area(W, H)        a function returning { x, y, w, h }, re-evaluated on resize
     density           1 = the reference count for the area
   Per system:
     snow({ horizon, wind, gusts })   a light flurry in three depths on fixed wavy
       paths (Ferrari): far 1 x 1 at 6 to 8 px/s, mid 1 x 1 at 9 to 11, near 2 x 1 at
       12 to 16 px/s, in the palest snow that is not white; 1 flake in 20 lifts 4 to
       8 px for a moment (saint11). horizon = y (or (W, H) => y) of the far ground:
       far flakes come to rest near it, near ones fall past. wind = steady drift px/s;
       gusts (default true) push it 6 px/s on the shared wind. density 1 = about 50
       flakes per 57,600 px (a light flurry); 4 = heavy, still under Ferrari's 2 %.
       s.draw(g, layers): layers is a bitmask (1 far, 2 mid, 4 near), so a scene can
       draw far flakes behind a foreground object and near flakes in front of it.
     stars({ on, avoid, meteor, tones })   85 % single pixels in the sky's star ramp
       (dim, mid, bright, a rare warm one), 10 % small shapes, 2 or 3 hero crosses
       with longer horizontal arms; 13 % twinkle bright, mid, dim, dim at 120 to 240
       ms each; a shooting star every 25 to 45 s at night (8 frames at 50 ms, 5 px a
       frame at 25 to 35 degrees, a 4 to 6 px trail, 2 fade frames). on: 'sky' draws
       only over the sky ramp (a cached background with trees in it); avoid: { x, y,
       r } (the moon). Dusk keeps a few of the brightest, in the upper half; day none.
     fireflies({ cols, spill })        Sqd's cycle: a dim 3 x 3 plus, a mid 2 x 2, a
       bright 2 x 2 that lights up to 4 px of the nearest edge (spill: the colours it
       may light, default the sky's trees), then dark for a while; 300 ms a state;
       drifting 2 to 4 px/s. In the flame ramp (REFERENCES: every yellow light becomes
       the flame). Dusk and night; none by day; lit in a still.
     smoke({ x, y, lean, every, cols })   a chimney column from the mouth (x, y): lobes
       4 to 5 px wide at the mouth, 14 px at 40 px up, 1 px every 70 ms, a 1 px S, lit
       on their upper left, warm for the first 5 px, thinning at the top; lean = px of
       drift at the top (default 3), plus the gusts.
     leaves({ kind: 'ginkgo' | 'leaf', big, floor, cols })   a few leaves (about 12
       on a 320 x 200 frame): 2 x 2, 1 px a frame at 110 to 140 ms, flipping every
       other frame, on a sine path (Slynyrd, Toyoi); big: true for 5 px leaves (the
       kit). floor = y where they vanish.
     birds({ dir, y0, y1, count, size, every, night })   a distant flock in a loose V
       crossing every 40 to 90 s at 12 to 20 px/s, a 2-frame flap at 120 to 160 ms,
       the body bobbing against the wings; dusk and day only (night: true to allow).
     gusts({ lines })                  the visible gust: a pale 10 to 14 px streak that
       draws in, travels 27 px, curls into a hook and goes in 23 frames of 60 ms
       (saint11 Wind), and a speck blowing across, on the shared wind.
     motes({ count, inside, cols })    6 to 10 dust motes for a light cone (the kit's
       spotlight): 2 to 4 px/s up or sideways, a 1 px sway, dim to bright and back
       over 2 to 4 s; inside(x, y) hides the ones outside the cone.
   ONE-SHOTS
     V6.fx.breath(x, y, { dir: 1 | -1, sky, pool, t })   a cold-air puff from a mouth
       at (x, y): 6 frames at 100 ms, a 3 px blob rising 7 px and drifting 4 px forward,
       breaking into single pixels. Goes into V6.fx.pool (t = the moment it starts,
       default the pool's last t); nothing spawns while motion is off, and turning
       motion off clears the pool.
     V6.fx.pool.update(dt, t)  V6.fx.pool.draw(g)  V6.fx.pool.clear()
     V6.fx.makePool(size)      a separate pool (previews that share a page)
   FUNCTIONS
     V6.fx.flicker(t, seed) -> -1..1   lantern and fire: two octaves of value noise,
       stepped every 100 ms; 0 while motion is off. Round it for a +-1 palette step
       (Ferrari's light pools never move more than one step), use it to pick flame
       frames, or pass about 0.5 x it to g.light's flick. glow uses the same channel.
     V6.fx.sway(t, phase, amp, mode) -> whole px   'gust' (default): foliage stays
       still (Ferrari, Waneella) and leans amp px for 3 frames of 100 ms as each gust
       reaches it; phase 0..1 is its place along the gust (x / W). 'breeze': Slynyrd's
       frond loop, up-right, down, left at 200 ms, phase-shifted (palms).
       V6.fx.swayY(t, phase, amp, mode) gives the loop's y.
     V6.fx.shimmer(g, x, y, w, h, t, cols, o)   highlights on ice and water. 'ice'
       (default): dashes 1 px tall, 2 to 6 px long on about 1.5 % of the box, each on
       a 16-step rest cycle at 160 to 220 ms through cols (dim to bright). 'water':
       faster pulses that may slip a pixel. 'path': a light's path (the moon, a lamp):
       dashes every other row narrowing downward, each row shifting a pixel every
       600 to 900 ms (o.water: every 300 ms). o = { mode, on: packed colour(s) the
       dashes may cover (masks the shape), seed, density }
     V6.fx.cycle(ramp, t, fps) -> the ramp rotated one step per 1/fps s (cached; do
       not mutate). Ferrari's clocks: FAST 57 to 74 ms (fps 14 to 17), MED 85 to 122
       ms, SLOW 152 to 261 ms. V6.fx.cycleMap(ramp, t, fps) -> { packedFrom:
       packedTo } for g.remap (the ramp's colours must be distinct).
     V6.fx.skyBands(g, ramp, y0, y1, o)   a dither ladder through the ramp (first
       colour at y0): flat bands meeting in 7-row Bayer seams, never more than two
       colours in a row (pass V6.PAL.ladder[sky] for the 7-step ladders). o = { x, w,
       seam, up: true to run the ramp bottom to top }
     V6.fx.moon(g, x, y, o)   (x, y) = centre. o = { r (5: an 11 px disc), phase:
       'full' | 'gibbous' | 'half' | 'crescent' | 0..1 lit share, halo (default at
       night only), ring, sky }. Lit from the upper left; the halo lifts the sky behind
       it one ladder step: a 50 % checker out to 1.8 r and a faint ring at 3.5 r
       (Ferrari's harbour moon). Static, as his is.
   ADDITIONS (beyond BUILD.md; the worlds may use them)
     V6.fx.wind(t) -> { k, u, s, dir }   the shared gust clock: a gust every 12 to 20 s;
       u = 0..1 through the gust (-1 between gusts), s = strength 0..1. One object,
       reused: read it at once. Lean a flame 1 px while s > 0.5 (03 T14).
     V6.fx.bump(t, seed, o) -> level     a rest-heavy cycle (Ferrari, 03 T2): n entries
       at ms each, all rest (0) but the shape, e.g. { n: 16, ms: 200, shape: [1, 2, 1] }.
       For glints, a wisp, a window. Returns o.still (default 0) while motion is off.
     V6.fx.blink(t, seed, o) -> 0 | 1    toggles at random intervals within o.ms (default
       [400, 900]: string lights, 05 T15; [20000, 40000] for a dorm window, 03 T21).
       Returns o.still (default 1) while motion is off.
     V6.fx.glow(g, x, y, o)    a stepped light pool (03 T9, 05 T5): zones r = [12, 22,
       34] on the ground plane (ry = squash x rx, default 0.45), each a palette step
       brighter, joined by a 1 px checker, flickering +-1 step on flicker(t, seed),
       the outer zone a step behind. o = { t, seed, r, squash, map } where map comes
       from V6.fx.lit. Draw it before what stands in the light: it only recolours
       the map's base colours.
     V6.fx.lit(bases, lights) -> map for glow, built once: each base colour takes the
       first light at about its own brightness and the next two (zones 1 to 3), e.g.
       lit([...P.snow, ...P.ice, ...P.ground], [...P.light, ...P.snowLight]).
     V6.fx.ripple(g, x, y, t, o)   a ring on open water (03 T12): a flat ellipse 15 x 3
       px that expands through 6 rings in 1.2 s, then rests 4.5 s. o = { seed, cols }
     V6.fx.pal(sky) -> the sky's colours, packed { sky, ladder, ground, snow, ice, tree,
       light, snowLight, star, warm, flake, white, ink, slate, flame, cloth, plum, wood,
       rink, music, research, build, shared } for hot loops
     V6.fx.K   the numbers (tunable, with sources)
*/
(function () {
  const V6 = window.V6 = window.V6 || {};
  const TAU = Math.PI * 2;
  const NONE = Object.freeze({});

  /* ------------------------------------------------------------ numbers
     ms are per step; px/s of animation time. 03 = refs/03-ambient.md. */
  const K = {
    // 03 "Ambient kit": FAST flame, rain, gust frames; MED twinkle, breath, embers; SLOW glints, ripples
    clock: { fast: 60, med: 110, slow: 220 },
    // 03 T14: a gust every 12 to 20 s, streak about 1.4 s at 60 ms, drift +6 px/s
    wind: { slot: 16, spread: 4, dur: 2.4, streak: 1.4, push: 6, dir: 1 },
    snow: {
      // 03 T5: light flurry 25 to 40 far + 8 to 12 near on 57,600 px; far 6 to 8 px/s, near 12 to 16
      per: 1150,
      layers: [
        { share: 0.6, fall: [6, 8], push: 0.5, land: [0, 0.3] },
        { share: 0.2, fall: [9, 11], push: 0.75, land: [0.25, 0.75] },
        { share: 0.2, fall: [12, 16], push: 1, land: [1, 1] }
      ],
      wander: [2, 3], wave: [40, 60],      // 03 T5: +-2 to 3 px over 40 to 60 px (Ferrari R1a)
      rogue: 0.05, lift: [4, 8], liftDur: 1.4   // 03 T5: 1 in 20 drifts up 4 to 8 px (saint11 Ice)
    },
    stars: {
      // 03 T6: 70 to 110 stars in the top 60 % of the pond sky (about 34,600 px)
      per: 384, small: 0.1, heroes: 3, twinkle: 0.13, step: [120, 240],
      tones: [0.6, 0.3],                   // 1 px stars: dim, mid, then bright (saint11: 2 or 3 tones)
      warm: 0.12,                          // share of bright stars in the flame tone (a rare warm point)
      dusk: 0.25,                          // share kept at dusk, the brightest, in the upper half
      // 03 T7: every 25 to 45 s, 8 frames at 50 ms, 5 px per frame at 25 to 35 degrees, 4 to 6 px trail, 2 fade frames
      meteor: { slot: 35, spread: 10, frames: 8, ms: 50, speed: 5, angle: [25, 35], tail: [4, 6], fade: 2 }
    },
    // 05 T6 (Sqd): 300 ms a state, 8 to 14 flies; 03 T24: drift 2 to 4 px/s; 03 T2: rest between glows
    fireflies: { per: 1800, amp: [6, 12], speed: [2, 4], ms: 300, rest: [2, 6] },
    // 03 T24 and REFERENCES (kit stage): 6 to 10 motes, 2 to 4 px/s, brightness over 2 to 4 s
    motes: { count: [6, 10], speed: [2, 4], period: [2, 4], ms: 110 },
    // 05 T17 (Winlu, saint11): lobes 4 to 8 px growing to about 14 px over about 40 px of rise,
    // 1 px every 60 to 80 ms, a 1 px S-sway, lit top-left, the base picking up the fire
    smoke: { ms: 70, every: 0.3, rise: 40, r: [2, 7], sway: 1, wave: 22, base: 5, solid: 0.45 },
    // 03 T15: 6 frames at 100 ms
    breath: { ms: 100 },
    // 05 T22 (Slynyrd Pixelblog 33) and Toyoi: 2 x 2 leaves, 1 px a frame, flipped every other
    // frame; about a dozen on screen at most
    leaves: { per: 5500, ms: [110, 140], amp: [3, 6], period: [2.5, 4] },
    // 03 T23: distant birds, 2-frame flap at 120 to 160 ms, 12 to 20 px/s, once per 40 to 90 s
    birds: { slot: 65, spread: 25, count: [3, 5], speed: [12, 20], ms: [120, 160], glide: 0.2 },
    flicker: { ms: 100, f1: 2.2, f2: 5.3 },
    // 03 T25: tips shift 1 px for 2 to 3 frames at 100 ms during a gust; 05 T22: breeze loop at 200 ms
    sway: { ms: 100, frames: 3, cross: 0.8, breeze: 200 },
    shimmer: {
      // 03 T11: 1 px dashes 2 to 6 px long over 1 to 2 % of the ice, 16-entry rest cycle at 160 to 220 ms
      ice: { cover: 0.015, len: [2, 6], n: 16, ms: [160, 220] },
      // 03 T12: the top layer may only pulse
      water: { cover: 0.02, len: [2, 5], n: [8, 12], ms: [100, 120] }
    },
    // 03 T12 (Ferrari R1e): 28 entries at 205 ms, rings about 15 x 3 px, 6 rings in about 1.2 s
    ripple: { n: 28, ms: 205, rings: 6, rx: 7.5, ry: 1.5 },
    sky: { seam: 7 },                      // 04 F18: seams 6 to 8 rows
    moon: { r: 5, halo: 1.8, ring: 3.5 },  // 03 T13: disc 10 to 12 px, checker to 1.8 r, faint ring at 3.5 r
    glow: { r: [12, 22, 34], squash: 0.45, lag: 0.11 }   // 03 T9
  };

  /* ------------------------------------------------------------ helpers */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const BT = new Float32Array(BAYER.map(v => (v + 0.5) / 16));  // centred thresholds (04 F19): lit when level > t
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const pick = (R, r) => r[0] + (r[1] - r[0]) * R();
  const hash = (x, y, s) => V6.hash(x, y, s);
  const between = (h, r) => r[0] + (r[1] - r[0]) * h;
  /* a ramp entry by index, clamped; negative counts from the light end, so the
     code keeps working while palette.js (a draft) changes its ramp lengths */
  const at = (a, i) => a[clamp(i < 0 ? a.length + i : i, 0, a.length - 1)];
  const step = (t, ms) => Math.floor(t * 1000 / ms);

  /* packed colours for a sky, cached */
  const PALS = {};
  function pal(sky) {
    const k = sky || V6.sky || 'night';
    let p = PALS[k];
    if (p) return p;
    const A = V6.PAL, S = V6.skyPal(k), c = V6.col, T = A.topic || NONE;
    const pk = a => (a || []).map(v => c(v));
    p = PALS[k] = {
      key: k, night: k === 'night', dusk: k === 'dusk', day: k === 'day',
      sky: pk(S.sky), ground: pk(S.ground), snow: pk(S.snow), ice: pk(S.ice), tree: pk(S.tree),
      light: pk(S.light), snowLight: pk(S.snowLight), star: pk(S.star),
      // the sky's full dither ladder (7 steps, 04 F18) when palette.js has one
      ladder: A.ladder && A.ladder[k] ? pk(A.ladder[k]) : pk(S.sky),
      white: c(A.white), ink: c(A.ink), slate: pk(A.slate), flame: pk(A.flame), cloth: pk(A.cloth),
      wood: pk(A.wood), hair: pk(A.hair), plum: pk(A.plum || A.cloth),
      rink: pk(T.rink), music: pk(T.music), research: pk(T.research), build: pk(T.build), shared: pk(T.shared)
    };
    // the warm light ramp for small lights (fireflies): every orange or yellow light in the
    // references becomes the flame ramp (REFERENCES.md), short of its palest step, which sits
    // next to the interaction colour
    p.warm = [at(p.flame, 1), at(p.flame, 3), at(p.flame, 4)];
    // every colour a sky can be painted in: the 5-step sky and the 7-step ladder
    // (stars with on: 'sky' must show over a ladder-painted sky too)
    p.skyAll = p.sky.concat(p.ladder.filter(v => p.sky.indexOf(v) < 0));
    // the palest snow that is not pure white (03 pitfall 5: Ferrari's snow is lavender, never white)
    const pure = c('#ffffff');
    p.flake = p.snow.length ? (at(p.snow, -1) === pure ? at(p.snow, -2) : at(p.snow, -1)) : p.white;
    // per-system colour sets, made once per sky so no frame allocates
    p.snowCols = [at(p.snow, 0), at(p.snow, 1), p.flake];
    p.starCols = p.star.length ? p.star : [at(p.slate, 5), at(p.slate, 7), p.flake, at(p.flame, 3)];
    p.meteorCols = [p.white, at(p.starCols, 2), at(p.starCols, 1), at(p.starCols, 0)];
    p.moteCols = p.star.length ? p.star : [at(p.snow, 0), at(p.snow, 1), p.flake];
    // smoke: cloth at night and dusk (05: "cloth over the sky"), slate by day; [base, body, lit]
    p.smokeCols = p.day ? [at(p.slate, -3), at(p.slate, -3), at(p.slate, -2)]
      : p.dusk ? [at(p.flame, 1), at(p.cloth, 3), at(p.cloth, 4)]
        : [at(p.flame, 0), at(p.cloth, 1), at(p.cloth, 2)];
    return p;
  }
  /* a ramp of colours (hex or packed) -> packed array, cached per array; an
     array of packed numbers is used as it is. Pass the same array each frame. */
  const PACKED = new WeakMap();
  function packed(ramp) {
    if (typeof ramp[0] === 'number') return ramp;
    let p = PACKED.get(ramp);
    if (!p) { p = ramp.map(v => V6.col(v)); PACKED.set(ramp, p); }
    return p;
  }

  /* raw pixel write and read with the surface's camera and clip */
  function put(g, x, y, c) {
    x += g.ox; y += g.oy;
    if (x < g.cx0 || y < g.cy0 || x >= g.cx1 || y >= g.cy1) return;
    g.buf[y * g.W + x] = c;
  }
  function peek(g, x, y) {
    x += g.ox; y += g.oy;
    if (x < 0 || y < 0 || x >= g.W || y >= g.H) return 0;
    return g.buf[y * g.W + x];
  }
  /* is the colour at (x, y) one of `on` (a packed colour or an array of them)? */
  function over(g, x, y, on) {
    const v = peek(g, x, y);
    if (typeof on === 'number') return v === on;
    for (let i = 0; i < on.length; i++) if (on[i] === v) return true;
    return false;
  }
  /* a small mask sprite ('x' = a pixel) drawn in one colour, mirrored for dir -1 */
  function mask(g, m, x, y, c, flip) {
    for (let j = 0; j < m.length; j++) {
      const row = m[j], w = row.length;
      for (let i = 0; i < w; i++) if (row.charCodeAt(i) === 120) put(g, flip ? x - i : x + i, y + j, c);
    }
  }

  /* a puff of smoke: a solid core whose edge, and later the whole puff, thins
     through whole dither patterns (solid, three quarters, a checker, a
     quarter), never the in-between levels that read as noise. The pattern is
     anchored to the puff, so it travels with it and never crawls (04 F20).
     The upper-left half takes the lit colour. */
  function puff(g, cx, cy, rx, ry, lvl, dark, lit) {
    if (lvl <= 0) return;
    const RX = Math.ceil(rx), RY = Math.ceil(ry), ix = 1 / (rx * rx + 0.3), iy = 1 / (ry * ry + 0.3);
    for (let j = -RY; j <= RY; j++) {
      for (let i = -RX; i <= RX; i++) {
        const d = i * i * ix + j * j * iy;
        if (d > 1) continue;
        const q = Math.round(clamp(lvl * (1.6 - d), 0, 1) * 4) / 4;
        // the lit colour is a rim on the upper left (Winlu: each lobe lighter at the top-left)
        if (q > BT[(i & 3) | ((j & 3) << 2)]) put(g, cx + i, cy + j, i + j < 0 && d > 0.3 ? lit : dark);
      }
    }
  }

  /* value noise in one dimension, smooth, -1..1 */
  function vnoise(x, s) {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    const a = hash(i, s, 911), b = hash(i + 1, s, 911);
    return (a + (b - a) * u) * 2 - 1;
  }

  /* the area of a system for a stage of W x H */
  function areaOf(o, W, H) {
    if (typeof o.area === 'function') {
      const a = o.area(W, H) || NONE;
      return { x: Math.floor(a.x || 0), y: Math.floor(a.y || 0), w: Math.max(1, Math.floor(a.w || W)), h: Math.max(1, Math.floor(a.h || H)) };
    }
    const x = Math.floor(o.x || 0), y = Math.floor(o.y || 0);
    return { x, y, w: Math.max(1, Math.floor(o.w === undefined ? W - x : o.w)), h: Math.max(1, Math.floor(o.h === undefined ? H - y : o.h)) };
  }
  function stageWH() { const s = V6.stage || NONE; return [s.W || 320, s.H || 200]; }
  /* an option that may be a number or a function of the stage size */
  function val(v, s) { return typeof v === 'function' ? v(s.W, s.H) : v; }

  /* the shell every system shares */
  function system(o, defaults, layout, draw) {
    o = Object.assign({ seed: 1, sky: null, density: 1 }, defaults, o || NONE);
    const wh = stageWH();
    const s = { o, t: 0, A: null, W: wh[0], H: wh[1], quiet: false };
    s.update = function (dt, t) {
      if (t === undefined) { if (V6.motion) s.t += dt || 0; } else s.t = t;
      return s;
    };
    s.resize = function (W, H) {
      if (W) s.W = W; if (H) s.H = H;
      s.A = areaOf(o, s.W, s.H);
      layout(s);
      return s;
    };
    s.set = function (p) { Object.assign(o, p || NONE); return s.resize(); };
    s.draw = function (g, m) { draw(s, g, pal(o.sky), m); return s; };
    s.resize();
    return s;
  }
  /* typed arrays that grow when a layout needs more room (never per frame) */
  function grow(arr, n, Ctor) { return arr && arr.length >= n ? arr : new (Ctor || Float32Array)(Math.max(8, n)); }

  /* -------------------------------------------------------------- the wind
     One clock for every gust, so snow, foliage, the streak and a leaning
     flame all answer the same gust (03 T14, T25). Slots of 16 s, each gust
     starting in the first 4 s of its slot: 12 to 20 s apart. */
  const WS = { k: 0, u: -1, s: 0, dir: 1 };
  const gustStart = k => k * K.wind.slot + hash(k, 77, 1) * K.wind.spread;
  function wind(t) {
    const W = K.wind, k = Math.floor(t / W.slot), u = (t - gustStart(k)) / W.dur;
    WS.k = k; WS.dir = W.dir;
    if (u >= 0 && u < 1 && V6.motion) { const s = Math.sin(Math.PI * u); WS.u = u; WS.s = s * s; }
    else { WS.u = -1; WS.s = 0; }
    return WS;
  }
  /* the sideways push all the gusts have given by time t, px: each gust's speed
     rises and falls as sin^2, integrated in closed form so it depends on t alone */
  function windX(t, peak) {
    const W = K.wind, k = Math.floor(t / W.slot), D = W.dur, tau = t - gustStart(k);
    let done = k, part = 0;
    if (tau >= D) done = k + 1;
    else if (tau > 0) part = peak * (tau / 2 - D / (2 * TAU) * Math.sin(TAU * tau / D));
    return (done * peak * D / 2 + part) * W.dir;
  }

  /* ----------------------------------------------------------------- snow
     Ferrari's snow is one lit index travelling along pre-drawn wavy paths
     (03 R1a). Here each flake's path is fixed for its fall (a sine of its
     height, so the wobble lives in space, not time) and a new path is drawn
     from the seed for the next fall. */
  function snow(o) {
    let n = 0, LAY, V, AMP, WAVE, SP, FALL, LEN, PH, ROG, LIFT, RT;
    function layout(s) {
      const A = s.A, R = V6.rng((s.o.seed >>> 0) + 101), S = K.snow;
      const total = Math.max(0, Math.round(A.w * A.h / S.per * s.o.density));
      LAY = grow(LAY, total, Uint8Array); V = grow(V, total); AMP = grow(AMP, total); WAVE = grow(WAVE, total);
      SP = grow(SP, total); FALL = grow(FALL, total); LEN = grow(LEN, total); PH = grow(PH, total);
      ROG = grow(ROG, total, Uint8Array); LIFT = grow(LIFT, total); RT = grow(RT, total);
      const hv = val(s.o.horizon, s), hz = hv == null ? null : hv - A.y;
      n = 0;
      S.layers.forEach((L, li) => {
        const cnt = li === S.layers.length - 1 ? total - n : Math.round(total * L.share);
        for (let k = 0; k < cnt && n < total; k++, n++) {
          LAY[n] = li;
          V[n] = pick(R, L.fall);
          AMP[n] = pick(R, S.wander) * (li === 0 ? 0.6 : 1);
          WAVE[n] = TAU / pick(R, S.wave);
          SP[n] = R() * TAU;
          let land = A.h + 2;
          if (hz != null && L.land[0] < 1) land = Math.round(hz + (A.h - hz) * pick(R, L.land));
          FALL[n] = land + 2;
          LEN[n] = FALL[n] * (1 + R() * 0.4);   // a rest between falls staggers the flakes
          PH[n] = R() * LEN[n];
          ROG[n] = R() < S.rogue ? 1 : 0;
          LIFT[n] = pick(R, S.lift);
          RT[n] = 0.15 + R() * 0.5;              // where in its fall the rogue flake lifts
        }
      });
    }
    function draw(s, g, P, layers) {
      if (layers === undefined) layers = 7;
      const S = K.snow, A = s.A, t = s.t, w = A.w, seed = s.o.seed | 0, col = P.snowCols;
      const steady = (s.o.wind || 0) * t, gx = s.o.gusts ? windX(t, K.wind.push) : 0;
      for (let i = 0; i < n; i++) {
        const li = LAY[i];
        if (!((layers >> li) & 1)) continue;
        const d = PH[i] + V[i] * t, len = LEN[i], lap = Math.floor(d / len);
        let yy = d - lap * len;
        if (yy >= FALL[i]) continue;
        if (ROG[i]) {
          // once per fall a rogue flake is lifted 4 to 8 px and settles again
          const u = (yy / V[i] - RT[i] * FALL[i] / V[i]) / S.liftDur;
          if (u > 0 && u < 1) yy -= LIFT[i] * Math.sin(Math.PI * u);
        }
        const push = S.layers[li].push;
        let x = Math.floor(hash(i, lap, seed) * w + (steady + gx) * push + AMP[i] * Math.sin(WAVE[i] * yy + SP[i])) % w;
        if (x < 0) x += w;
        const X = A.x + x, Y = A.y + Math.floor(yy) - 2, c = col[li];
        put(g, X, Y, c);
        if (li === 2) put(g, X + 1, Y, c);   // near flakes are 2 x 1 (Ferrari's 2 px foreground paths)
      }
    }
    return system(o, { seed: 7, wind: 0, gusts: true, horizon: null }, layout, draw);
  }

  /* ----------------------------------------------------------------- gusts
     The gust you can see (saint11 Wind, 03 T14): a 1 px pale streak 10 to 14
     px long draws in over 3 frames, travels 20 to 30 px rising a little,
     curls into a 3 px hook and goes, 23 frames at 60 ms; a speck or two blow
     across with it. On the shared wind. */
  // the head curls up and back (drawn from (head x, head y - 3), mirrored for a leftward wind)
  const HOOK = [['x.', '.x', '.x'], ['x.', '.x'], ['x.']];
  function gusts(o) {
    function layout() {}
    function draw(s, g, P) {
      if (!V6.motion || s.quiet) return;
      const t = s.t, A = s.A, seed = s.o.seed | 0, k = Math.floor(t / K.wind.slot), dir = K.wind.dir;
      const c = at(P.snow, 1), speck = P.flake;
      for (let line = 0; line < s.o.lines; line++) {
        const t0 = gustStart(k) + line * 0.4, f = step(t - t0, K.clock.fast);
        if (t < t0 || f > 22) continue;
        const L = 10 + Math.floor(hash(k, 30 + line, seed) * 5);
        const sx = A.x + Math.floor((0.1 + 0.55 * hash(k, 10 + line, seed)) * A.w), sy = A.y + Math.floor((0.15 + 0.55 * hash(k, 20 + line, seed)) * A.h);
        const travel = Math.min(f, 15) * 1.8;
        const hx = Math.round(sx + dir * travel), hy = sy - Math.floor(Math.min(f, 15) / 5);
        let len = f < 3 ? Math.round(L * (f + 1) / 3) : f < 16 ? L : f < 20 ? Math.max(2, Math.round(L * (19 - f) / 4)) : 0;
        for (let i = 0; i < len; i++) put(g, hx - dir * i, hy + Math.floor(i / 6), c);
        if (f >= 16) mask(g, HOOK[f < 20 ? 0 : f < 21 ? 1 : 2], hx, hy - 3, c, dir < 0);
      }
      // a speck blows across while the gust is up
      const t0 = gustStart(k), tau = t - t0;
      if (tau > 0 && tau < K.wind.dur) {
        const sx = A.x + hash(k, 40, seed) * A.w * 0.3, sy = A.y + (0.3 + 0.5 * hash(k, 41, seed)) * A.h;
        const x = Math.round(sx + dir * 42 * tau), y = Math.round(sy + 2 * Math.sin(tau * 5));
        if (x >= A.x && x < A.x + A.w) put(g, x, y, speck);
      }
    }
    return system(o, { seed: 17, lines: 1 }, layout, draw);
  }

  /* ---------------------------------------------------------------- stars
     03 T6, R5: most stars a single pixel in one of three tones, a tenth in a
     small shape, two or three hero crosses with longer horizontal arms; a few
     twinkle bright, mid, dim, dim, each at its own step time and phase. */
  const TWINKLE = [2, 1, 0, 0];         // bright, mid, dim, dim (03 T6, saint11)
  function stars(o) {
    let n = 0, SX, SY, KIND, TONE, TW, TMS, TPH;
    function layout(s) {
      const A = s.A, R = V6.rng((s.o.seed >>> 0) + 202), S = K.stars;
      s.M = s.o.meteor ? Object.assign({}, S.meteor, s.o.meteor) : S.meteor;   // merged once, not per frame
      const want = Math.max(0, Math.round(A.w * A.h / S.per * s.o.density));
      SX = grow(SX, want, Int16Array); SY = grow(SY, want, Int16Array); KIND = grow(KIND, want, Uint8Array);
      TONE = grow(TONE, want, Uint8Array); TW = grow(TW, want, Uint8Array); TMS = grow(TMS, want); TPH = grow(TPH, want);
      const taken = new Uint8Array(A.w * A.h); // layout only
      const av = s.o.avoid;
      let heroes = Math.min(S.heroes, Math.round(want / 30));
      n = 0;
      for (let tries = 0; n < want && tries < want * 8; tries++) {
        const x = Math.floor(R() * A.w), y = Math.floor(Math.pow(R(), 1.2) * A.h);
        // kind: 0 a pixel, 1 a 2 x 2 checker, 2 a 3 x 3 X, 3 a 5 px plus (hero), 4 a 9 x 7 cross (hero)
        let kind = 0;
        if (heroes > 0 && y < A.h * 0.7 && R() < 0.08) kind = heroes % 2 ? 4 : 3;
        else if (R() < S.small) kind = R() < 0.5 ? 1 : 2;
        const pad = kind === 4 ? 5 : kind >= 2 ? 3 : 2;
        if (av && Math.hypot(A.x + x - av.x, A.y + y - av.y) < av.r + pad) continue;
        if (kind >= 3 && (x < pad || x >= A.w - pad || y < pad)) continue;
        let free = true;
        for (let j = -pad; j <= pad && free; j++) for (let i = -pad; i <= pad; i++) {
          const xx = x + i, yy = y + j;
          if (xx >= 0 && yy >= 0 && xx < A.w && yy < A.h && taken[yy * A.w + xx]) { free = false; break; }
        }
        if (!free) continue;
        taken[y * A.w + x] = 1;
        if (kind >= 3) heroes--;
        const r = R();
        SX[n] = x; SY[n] = y; KIND[n] = kind;
        TONE[n] = kind >= 3 ? 2 : r < S.tones[0] ? 0 : r < S.tones[0] + S.tones[1] ? 1 : 2;
        TW[n] = kind < 3 && R() < S.twinkle ? 1 : 0;
        TMS[n] = pick(R, S.step); TPH[n] = R() * 4;
        n++;
      }
    }
    function draw(s, g, P) {
      if (P.day) return;
      const A = s.A, t = s.t, S = K.stars, dusk = P.dusk, seed = s.o.seed | 0;
      // the sky's star ramp from palette.js: saint11's dim, mid, bright mapped to ours (03 T6),
      // its last step the rare warm point; o.tones = [dim, mid, bright, warm] to change
      const T = s.o.tones ? packed(s.o.tones) : P.starCols;
      const dim = T[0], mid = at(T, 1), pale = at(T, 2), warm = at(T, 3), white = P.white;
      const on = s.o.on === 'sky' ? P.skyAll : s.o.on;
      for (let i = 0; i < n; i++) {
        const x = A.x + SX[i], y = A.y + SY[i], kind = KIND[i];
        if (dusk && (TONE[i] < 2 || SY[i] > A.h * 0.5 || hash(i, 3, seed) > S.dusk * 2)) continue;
        if (on && !over(g, x, y, on)) continue;
        let tone = TONE[i];
        if (TW[i] && V6.motion) tone = TWINKLE[(step(t, TMS[i]) + Math.floor(TPH[i])) & 3];
        const bright = tone === 2 ? (hash(i, 9, seed) < S.warm ? warm : pale) : tone === 1 ? mid : dim;
        if (kind === 0) put(g, x, y, bright);
        else if (kind === 1) { put(g, x, y, bright); put(g, x + 1, y + 1, bright); }
        else if (kind === 2) { put(g, x, y, bright); put(g, x - 1, y - 1, dim); put(g, x + 1, y - 1, dim); put(g, x - 1, y + 1, dim); put(g, x + 1, y + 1, dim); }
        else if (kind === 3) { put(g, x, y, white); put(g, x - 1, y, pale); put(g, x + 1, y, pale); put(g, x, y - 1, pale); put(g, x, y + 1, pale); }
        else {
          // the hero cross, 9 x 7: arms fading over two steps, the horizontal ones longer (R5)
          put(g, x, y, white);
          put(g, x - 1, y, pale); put(g, x + 1, y, pale); put(g, x, y - 1, pale); put(g, x, y + 1, pale);
          put(g, x - 2, y, mid); put(g, x + 2, y, mid); put(g, x, y - 2, mid); put(g, x, y + 2, mid);
          put(g, x - 3, y, dim); put(g, x + 3, y, dim); put(g, x - 4, y, dim); put(g, x + 4, y, dim); put(g, x, y - 3, dim); put(g, x, y + 3, dim);
        }
      }
      if (P.night && V6.motion && !s.quiet) meteor(s, g, P);
    }
    function meteor(s, g, P) {
      const M = s.M, A = s.A, t = s.t, seed = s.o.seed | 0;
      const k = Math.floor(t / M.slot), t0 = k * M.slot + hash(k, 2, seed) * M.spread;
      const f = step(t - t0, M.ms);
      if (t < t0 || f >= M.frames + M.fade) return;
      const x0 = A.x + (0.15 + 0.7 * hash(k, 3, seed)) * A.w, y0 = A.y + (0.05 + 0.35 * hash(k, 4, seed)) * A.h;
      const dir = hash(k, 5, seed) < 0.5 ? -1 : 1, ang = between(hash(k, 6, seed), M.angle) * Math.PI / 180;
      const cx = Math.cos(ang), cy = Math.sin(ang), tail = Math.round(between(hash(k, 7, seed), M.tail));
      const head = Math.min(f, M.frames - 1) * M.speed, fade = Math.max(0, f - (M.frames - 1));
      // head in the bright tone, the trail in two steps (mid, dim); then two frames of fading trail
      const cols = P.meteorCols;
      for (let d = 0; d <= tail; d++) {
        const ci = (d === 0 ? 0 : d <= tail / 2 ? 2 : 3) + fade;
        if (ci >= cols.length) continue;
        const p = head - d;
        if (p < 0) break;
        put(g, Math.round(x0 + dir * p * cx), Math.round(y0 + p * cy), cols[ci]);
      }
    }
    return system(o, { seed: 3, avoid: null, on: null, meteor: null, tones: null }, layout, draw);
  }

  /* ------------------------------------------------------------ fireflies
     For South Florida. Sqd's "southern nights" (05 R6, T6): a 3 x 3 plus in
     the dim tone, then a 2 x 2 in the mid tone, then a 2 x 2 bright, then
     off, 300 ms a state; while bright, the nearest edge (3 or 4 px of
     whatever is drawn there) takes the glow. Here each fly also rests dark
     for a few states (03 T2, rest-heavy), drifts 2 to 4 px/s on slow sine
     paths (03 T24) and keeps its own phase. Default colours are the research
     green, the palette's one cool light (05 pitfall 1 leaves the choice to
     the lead: pass o.cols = [dim, mid, bright] for another). */
  const FLY_SPILL = [[0, 2], [1, 2], [-1, 2], [2, 1], [-2, 1], [0, 3], [2, 2], [-2, 2], [-2, 0], [2, 0], [0, -2]];
  function fireflies(o) {
    let n = 0, HX, HY, AX, AY, WX, WY, PX, PY, REST, PH;
    function layout(s) {
      const A = s.A, R = V6.rng((s.o.seed >>> 0) + 303), F = K.fireflies;
      const want = Math.max(1, Math.round(A.w * A.h / F.per * s.o.density));
      HX = grow(HX, want); HY = grow(HY, want); AX = grow(AX, want); AY = grow(AY, want);
      WX = grow(WX, want); WY = grow(WY, want); PX = grow(PX, want); PY = grow(PY, want);
      REST = grow(REST, want, Uint8Array); PH = grow(PH, want, Uint8Array);
      for (n = 0; n < want; n++) {
        HX[n] = A.x + R() * A.w; HY[n] = A.y + R() * A.h;
        AX[n] = pick(R, F.amp); AY[n] = AX[n] * 0.5;
        // angular speed for a peak drift of 2 to 4 px/s on this amplitude
        WX[n] = pick(R, F.speed) / AX[n]; WY[n] = WX[n] * (0.6 + R() * 0.5);
        PX[n] = R() * TAU; PY[n] = R() * TAU;
        REST[n] = Math.round(pick(R, F.rest)); PH[n] = Math.floor(R() * 32);
      }
    }
    function draw(s, g, P) {
      if (P.day) return;
      const t = s.t, F = K.fireflies, C = s.o.cols ? packed(s.o.cols) : P.warm;
      const spill = s.o.spill === false ? null : s.o.spill || P.tree;
      for (let i = 0; i < n; i++) {
        let st;                                        // 0 plus (dim), 1 square (mid), 2 square (bright), 3 off
        if (V6.motion) {
          const e = (step(t, F.ms) + PH[i]) % (3 + REST[i]);
          st = e < 3 ? e : 3;
        } else st = i % 3;                             // a still keeps them lit (03: freeze on the lit frame)
        if (st === 3) continue;
        const x = Math.round(HX[i] + AX[i] * Math.sin(WX[i] * t + PX[i]) + Math.sin(t * 1.9 + PY[i]));
        const y = Math.round(HY[i] + AY[i] * Math.sin(WY[i] * t + PY[i]));
        if (st === 0) { put(g, x, y, C[0]); put(g, x - 1, y, C[0]); put(g, x + 1, y, C[0]); put(g, x, y - 1, C[0]); put(g, x, y + 1, C[0]); continue; }
        if (st === 2 && spill) {
          // the glow catches the nearest edge: up to 4 px of the spill colours nearby
          let lit = 0;
          for (let q = 0; q < FLY_SPILL.length && lit < 4; q++) {
            const sx = x + FLY_SPILL[q][0], sy = y + FLY_SPILL[q][1];
            if (over(g, sx, sy, spill)) { put(g, sx, sy, C[0]); lit++; }
          }
        }
        const c = st === 1 ? C[1] : C[2];
        put(g, x, y, c); put(g, x + 1, y, c); put(g, x, y + 1, c); put(g, x + 1, y + 1, c);
      }
    }
    return system(o, { seed: 5, cols: null, spill: null }, layout, draw);
  }

  /* ----------------------------------------------------------------- motes
     Dust in a light (03 T24 after Sword & Sworcery's shaft; saint11: light
     only shows as a volume where there is dust): 6 to 10 single pixels
     drifting 2 to 4 px/s up or sideways with a 1 px sway, each brightening
     dim, mid, bright and back over 2 to 4 s at its own phase. o.inside(x, y)
     (the spotlight's cone) hides the ones outside it, so they vanish at its
     edge. Colours: the sky's star ramp (warm, for a lit stage), or o.cols. */
  function motes(o) {
    let n = 0, X0, Y0, VX, VY, SW, SP, BP, BPH;
    function layout(s) {
      const A = s.A, R = V6.rng((s.o.seed >>> 0) + 606), M = K.motes;
      const want = Math.max(1, Math.round((s.o.count || between(R(), M.count)) * s.o.density));
      X0 = grow(X0, want); Y0 = grow(Y0, want); VX = grow(VX, want); VY = grow(VY, want);
      SW = grow(SW, want); SP = grow(SP, want); BP = grow(BP, want); BPH = grow(BPH, want);
      for (n = 0; n < want; n++) {
        const sp = pick(R, M.speed), up = R() < 0.65, a = up ? -Math.PI / 2 + (R() - 0.5) * 0.9 : (R() < 0.5 ? 0 : Math.PI) + (R() - 0.5) * 0.6;
        X0[n] = R() * A.w; Y0[n] = R() * A.h; VX[n] = Math.cos(a) * sp; VY[n] = Math.sin(a) * sp;
        SW[n] = TAU / pick(R, [1.6, 2.6]); SP[n] = R() * TAU; BP[n] = pick(R, M.period); BPH[n] = R() * BP[n];
      }
    }
    function draw(s, g, P) {
      const A = s.A, t = s.t, M = K.motes, inside = s.o.inside;
      const C = s.o.cols ? packed(s.o.cols) : P.moteCols;
      const q = step(t, M.ms) * M.ms / 1000;
      for (let i = 0; i < n; i++) {
        let x = (X0[i] + VX[i] * t + Math.round(Math.sin(SW[i] * t + SP[i]))) % A.w, y = (Y0[i] + VY[i] * t) % A.h;
        if (x < 0) x += A.w; if (y < 0) y += A.h;
        x = A.x + Math.floor(x); y = A.y + Math.floor(y);
        if (inside && !inside(x, y)) continue;
        let lv;
        if (V6.motion) { const u = ((q + BPH[i]) / BP[i]) % 1, tri = 1 - Math.abs(2 * u - 1); lv = Math.min(2, Math.floor(tri * 3)); }
        else lv = i % 3;
        put(g, x, y, at(C, lv));
      }
    }
    return system(o, { seed: 19, count: null, inside: null, cols: null }, layout, draw);
  }

  /* ---------------------------------------------------------------- smoke
     A chimney column from the mouth at (x, y), after Winlu's chimney and
     saint11's smoke card (05 R21, T17): one lobe animated from birth to
     death and repeated, so overlapping lobes make a column. A lobe leaves
     the mouth 4 to 5 px wide, rises 1 px every 70 ms, widens to about 14 px
     over 40 px, follows a slow 1 px S, leans with the wind and the shared
     gusts, is lit on its upper left, picks up the fire's colour for its
     first few pixels, and thins through whole dither patterns at the top.
     Colours: cloth at night and dusk (05: "cloth over the sky"), slate by
     day; o.cols = [base, body, lit] for others. */
  function smoke(o) {
    function layout() {}
    function draw(s, g, P) {
      const S = K.smoke, o2 = s.o, seed = o2.seed | 0;
      const ms = o2.ms || S.ms, every = o2.every || S.every, rise = o2.rise || S.rise;
      const t = step(s.t, ms) * ms / 1000, life = rise * ms / 1000;
      const C = o2.cols ? packed(o2.cols) : P.smokeCols;
      const lean = o2.lean == null ? 3 : o2.lean, gust = windX(s.t, 4) - windX(s.t - 1.2, 4);
      const k1 = Math.floor(t / every), k0 = Math.floor((t - life) / every) - 1;
      for (let k = k0; k <= k1; k++) {
        const born = (k + 0.3 * hash(k, 0, seed)) * every, a = t - born;
        if (a < 0 || a >= life) continue;
        const h = Math.floor(a * 1000 / ms), u = h / rise;                       // px risen, share of the rise
        const sway = Math.round(S.sway * Math.sin(TAU * h / S.wave - s.t * 0.9 + seed));
        const x = Math.round(o2.x + sway + (lean + gust) * Math.pow(u, 1.5)), y = o2.y - h;
        const r = lerp(S.r[0], S.r[1], Math.pow(u, 0.8));
        const lv = u < S.solid ? 1 : 1 - (u - S.solid) / (1 - S.solid);
        // the first few px catch the fire on their lit side only, a hint rather than a blob
        puff(g, x, y, r, Math.max(2, r * 0.8), lv, C[1], h < S.base ? C[0] : C[2]);
      }
    }
    return system(o, { seed: 9, x: 0, y: 0, lean: null, every: null, cols: null }, layout, draw);
  }

  /* --------------------------------------------------------------- breath
     03 T15: a 3 px blob at the mouth rises and drifts forward over 6 frames
     at 100 ms, breaks into two single pixels, and goes. One tone. A pool of
     reusable slots: nothing is allocated after the pool is made. */
  const BREATH = [
    { dx: 1, dy: 0, m: ['xx', '.x'] },
    { dx: 1, dy: -2, m: ['.xx', 'xxx'] },
    { dx: 2, dy: -4, m: ['.xx.', 'xxxx', '.x..'] },
    { dx: 2, dy: -5, m: ['x.x.', '.x.x'] },
    { dx: 3, dy: -6, m: ['x..x'] },
    { dx: 4, dy: -7, m: ['..x'] }
  ];
  function makePool(size) {
    size = size || 12;
    const items = [];
    for (let i = 0; i < size; i++) items.push({ on: false, x: 0, y: 0, dir: 1, t0: 0, sky: null });
    let next = 0;
    const pool = {
      t: 0, items,
      update(dt, t) {
        if (t === undefined) { if (V6.motion) pool.t += dt || 0; } else pool.t = t;
        const life = BREATH.length * K.breath.ms / 1000;
        for (const it of items) if (it.on && (pool.t - it.t0 >= life || pool.t < it.t0)) it.on = false;
        return pool;
      },
      draw(g) {
        for (const it of items) {
          if (!it.on) continue;
          const f = step(pool.t - it.t0, K.breath.ms);
          if (f < 0 || f >= BREATH.length) continue;
          const F = BREATH[f], P = pal(it.sky);
          mask(g, F.m, it.x + it.dir * F.dx, it.y + F.dy - F.m.length + 1, P.flake, it.dir < 0);
        }
        return pool;
      },
      clear() { for (const it of items) it.on = false; return pool; },
      add(x, y, o) {
        o = o || NONE;
        let it = null;
        for (let i = 0; i < size && !it; i++) { const c = items[(next + i) % size]; if (!c.on) it = c; }
        if (!it) it = items[next];
        next = (items.indexOf(it) + 1) % size;
        it.on = true; it.x = Math.round(x); it.y = Math.round(y); it.dir = o.dir < 0 ? -1 : 1;
        it.t0 = o.t === undefined ? pool.t : o.t; it.sky = o.sky || null;
        return it;
      }
    };
    return pool;
  }
  const pool = makePool(12);
  function breath(x, y, o) {
    if (!V6.motion) return null;
    return ((o && o.pool) || pool).add(x, y, o);
  }
  if (V6.on) V6.on('motion', on => { if (!on) pool.clear(); });

  /* --------------------------------------------------------------- leaves
     A few falling leaves (Toyoi's sakura: about ten petals of 2 to 3 px on a
     whole scene). Slynyrd's recipe (05 T22): one 2 x 2 leaf falling 1 px a
     frame, sliced to an edge on every other frame so it seems to flip; here
     on a sine path, each leaf with its own frame time (110 to 140 ms) and
     phase. The lit pixel is up and left. kind 'ginkgo' (Beijing) is salmon,
     the gold translated into the flame ramp as REFERENCES.md does every
     yellow; 'leaf' is a red maple for Groton (the flame's deep end); o.cols =
     [shade, lit] for others. big: true draws 5 px leaves (a ginkgo fan, a
     maple) for close views such as the kit. */
  const LEAF = {};
  const LEAF_FRAMES = {
    small: [['ll', 'ld'], ['ld'], ['dl', 'll'], ['l', 'd']],
    ginkgo: [['lllll', '.llld', '..ld.', '..s..'], ['.lll.', '..ld.', '..s..'], ['lllll', '.dlld', '..dd.', '..s..'], ['..l..', '..d..', '..s..']],
    leaf: [['..l..', 'l.l.l', 'lllld', '.ldd.', '..s..'], ['.lll.', '.ldd.', '..s..'], ['..d..', 'd.l.d', 'dllll', '.lll.', '..s..'], ['..l..', '..d..', '..s..']]
  };
  function leafSprites(kind, big, P, cols) {
    const key = kind + '|' + (big ? 1 : 0) + '|' + P.key + '|' + (cols ? cols.join(',') : '');
    if (LEAF[key]) return LEAF[key];
    // gold has no place in the palette: the ginkgo turns to the flame's salmon (REFERENCES.md:
    // orange and yellow become the flame ramp); Groton's maples are red, the flame's deep end
    const c = cols ? packed(cols) : kind === 'ginkgo' ? [at(P.flame, 2), at(P.flame, 3)] : [at(P.flame, 0), at(P.flame, 1)];
    const F = big ? (LEAF_FRAMES[kind] || LEAF_FRAMES.leaf) : LEAF_FRAMES.small;
    return (LEAF[key] = F.map(rows => V6.sprite(rows, { d: c[0], l: c[1], s: c[0] })));
  }
  function leaves(o) {
    let n = 0, MS, AMP, WV, SP, FALL, LEN, PH;
    function layout(s) {
      const A = s.A, R = V6.rng((s.o.seed >>> 0) + 404), L = K.leaves;
      const total = Math.max(1, Math.round(A.w * A.h / L.per * s.o.density));
      MS = grow(MS, total); AMP = grow(AMP, total); WV = grow(WV, total); SP = grow(SP, total);
      FALL = grow(FALL, total); LEN = grow(LEN, total); PH = grow(PH, total);
      const fl = val(s.o.floor, s), floor = (fl == null ? A.y + A.h : fl) - A.y;
      s.leafKey = null;                                   // options may have changed: find the sprites again
      for (n = 0; n < total; n++) {
        MS[n] = pick(R, L.ms); AMP[n] = pick(R, L.amp); WV[n] = TAU / pick(R, L.period); SP[n] = R() * TAU;
        FALL[n] = floor + 5; LEN[n] = FALL[n] * (1.3 + R() * 0.9); PH[n] = R() * LEN[n];
      }
    }
    function draw(s, g, P) {
      // the sprites are looked up once per sky and options, not per frame
      if (s.leafKey !== P.key) { s.leafSpr = leafSprites(s.o.kind, s.o.big, P, s.o.cols); s.leafKey = P.key; }
      const A = s.A, t = s.t, w = A.w, seed = s.o.seed | 0, spr = s.leafSpr;
      const drift = (s.o.wind || 0) * t + windX(t, 4);
      for (let i = 0; i < n; i++) {
        const f = step(t, MS[i]);                         // 1 px a frame
        const d = PH[i] + f, len = LEN[i], lap = Math.floor(d / len), yy = d - lap * len;
        if (yy >= FALL[i]) continue;
        let x = Math.floor(hash(i, lap, seed) * w + drift + AMP[i] * Math.sin(WV[i] * t + SP[i])) % w;
        if (x < 0) x += w;
        // face, edge, the other face, edge: a flip on every other frame
        const sp = spr[V6.motion ? (f + i) & 3 : (i & 1) * 2];
        g.blit(sp, A.x + x - (sp.W >> 1), A.y + Math.floor(yy) - sp.H);
      }
    }
    return system(o, { seed: 11, kind: 'leaf', wind: 1, floor: null, cols: null, big: false }, layout, draw);
  }

  /* ---------------------------------------------------------------- birds
     A distant flock (03 T23): "v" shapes flapping on 2 frames at 120 to 160
     ms, crossing at 12 to 20 px/s once every 40 to 90 s (slots of 65 s, each
     crossing in the first 25 s of its slot). The body bobs 1 px against the
     wings, as saint11's Wings shows. Not at night unless asked. */
  const BIRD = { 5: [['x...x', '.xxx.'], ['.xxx.', 'x...x']], 3: [['x.x', '.x.'], ['.x.', 'x.x']] };
  function birds(o) {
    function layout() {}
    function draw(s, g, P) {
      if ((P.night && !s.o.night) || !V6.motion || s.quiet) return;
      const B = K.birds, A = s.A, t = s.t, seed = s.o.seed | 0, C = P.day ? at(P.slate, 3) : P.ink;
      const slot = s.o.every || B.slot, spread = s.o.every ? Math.min(B.spread, slot * 0.4) : B.spread;
      const k = Math.floor(t / slot), reach = Math.ceil((A.w + 60) / B.speed[0] / slot);
      for (let kk = k - reach; kk <= k; kk++) {
        const t0 = kk * slot + hash(kk, 3, seed) * spread, sp = between(hash(kk, 2, seed), B.speed);
        const tau = t - t0, dur = (A.w + 60) / sp;
        if (tau < 0 || tau > dur) continue;
        const dir = s.o.dir || (hash(kk, 4, seed) < 0.5 ? -1 : 1), size = s.o.size === 3 ? 3 : 5, fr = BIRD[size];
        const cnt = s.o.count || Math.round(between(hash(kk, 5, seed), B.count)), ms = between(hash(kk, 8, seed), B.ms);
        const y0 = s.o.y0 == null ? A.y + A.h * 0.12 : s.o.y0, y1 = s.o.y1 == null ? A.y + A.h * 0.4 : s.o.y1;
        const fy = y0 + (y1 - y0) * hash(kk, 6, seed);
        const lead = dir > 0 ? A.x - 30 + sp * tau : A.x + A.w + 30 - sp * tau;
        for (let i = 0; i < cnt; i++) {
          // a loose V: each pair a little further back and out, never touching
          const back = (i + 1 >> 1) * (size + 4 + Math.floor(hash(kk, 10 + i, seed) * 3));
          const side = i === 0 ? 0 : (i & 1 ? 1 : -1) * ((i + 1 >> 1) * 4 + Math.floor(hash(kk, 20 + i, seed) * 2));
          const glide = hash(kk, Math.floor(t / 1.8) + 31 * i, seed) < B.glide;
          const f = glide ? 0 : (step(t, ms) + i) & 1;
          const bx = Math.round(lead - dir * back), by = Math.round(fy + side);
          mask(g, fr[f], dir > 0 ? bx - (size >> 1) : bx + (size >> 1), by, C, dir < 0);
        }
      }
    }
    return system(o, { seed: 13, dir: 0, night: false, y0: null, y1: null, every: null, count: null, size: 5 }, layout, draw);
  }

  /* -------------------------------------------------------- light, foliage */
  function flicker(t, seed) {
    if (!V6.motion) return 0;
    const F = K.flicker, q = step(t, F.ms) * F.ms / 1000, s = seed | 0;
    const v = 0.62 * vnoise(q * F.f1, s) + 0.38 * vnoise(q * F.f2, s + 7919);
    return clamp(v * 1.4, -1, 1);
  }
  /* foliage. 'gust' (the default): plants stay still (Ferrari, Waneella; 03
     T25 and pitfall 10) and a passing gust leans each one amp px for 3 frames
     at 100 ms, reaching it at its phase (0..1, its place along the gust, as
     x / W). 'breeze': Slynyrd's frond loop (05 T22), up-right, down, left, a
     step every 200 ms, phase-shifted per frond; for South Florida's palms.
     sway gives x; swayY gives the loop's y (0 in 'gust'). */
  const BREEZE_X = [1, 1, 0], BREEZE_Y = [-1, 0, 0];
  function breezeStep(t, phase) { return (step(t, K.sway.breeze) + Math.floor((((phase || 0) % 1) + 1) % 1 * 3)) % 3; }
  function sway(t, phase, amp, mode) {
    if (!V6.motion) return 0;
    const a = Math.round(amp === undefined ? 1 : amp);
    if (mode === 'breeze') return BREEZE_X[breezeStep(t, phase)] * a;
    const S = K.sway, k = Math.floor(t / K.wind.slot);
    const f = step(t - gustStart(k) - ((phase || 0) % 1 + 1) % 1 * S.cross - 0.4, S.ms);
    return f >= 0 && f < S.frames ? a * K.wind.dir : 0;
  }
  function swayY(t, phase, amp, mode) {
    if (!V6.motion || mode !== 'breeze') return 0;
    return BREEZE_Y[breezeStep(t, phase)] * Math.round(amp === undefined ? 1 : amp);
  }
  /* on or off, toggling at random intervals between ms[0] and ms[1] (string
     lights 400 to 900 ms, 05 T15; a dorm window every 20 to 40 s, 03 T21).
     Closed form: one toggle in each slot of the mean length. */
  function blink(t, seed, o) {
    o = o || NONE;
    const ms = o.ms || [400, 900];
    if (!V6.motion) return o.still === undefined ? 1 : o.still;
    const slot = (ms[0] + ms[1]) / 2000, spread = (ms[1] - ms[0]) / 2000, s = seed | 0;
    const k = Math.floor(t / slot), toggled = t - k * slot >= hash(k, s, 41) * spread ? 1 : 0;
    return (k + toggled + (s & 1)) & 1;
  }
  /* a rest-heavy cycle: rest (0) except for a short shape, each seed its own phase */
  const BUMP = { n: 16, ms: 200, shape: [1, 2, 1] };
  function bump(t, seed, o) {
    o = o || BUMP;
    if (!V6.motion) return o.still || 0;
    const n = o.n || BUMP.n, shape = o.shape || BUMP.shape;
    const e = (step(t, o.ms || BUMP.ms) + Math.floor(hash(seed | 0, 5, 23) * n)) % n;
    return e < shape.length ? shape[e] : 0;
  }

  /* glow: Ferrari's torch pool (03 R1d, T9) as stepped zones. map[colour] =
     [zone 1, zone 2, zone 3] lit colours; the flicker moves a zone a step.
     lit(bases, lights) builds it: each base colour takes the first light at
     about its own brightness, then the next two, so every zone is one step
     warmer and brighter than the one outside it, on snow, ice or ground
     alike (Ferrari's pools move one palette step; SBH's pools step +3 to +6). */
  const luma = c => { const v = V6.col(c); return 0.299 * (v & 255) + 0.587 * ((v >>> 8) & 255) + 0.114 * ((v >>> 16) & 255); };
  function lit(bases, lights) {
    const m = {}, L = packed(lights || []).slice().sort((a, b) => luma(a) - luma(b));
    if (!L.length) return m;
    for (const b of bases || []) {
      const lb = luma(b) - 4;
      let i = 0;
      while (i < L.length - 1 && luma(L[i]) < lb) i++;
      m[V6.col(b)] = [L[i], at(L, i + 1), at(L, i + 2)];
    }
    return m;
  }
  function glow(g, cx, cy, o) {
    o = o || NONE;
    const G = K.glow, map = o.map || NONE, r = o.r || G.r, sq = o.squash || G.squash, t = o.t || 0, seed = o.seed | 0;
    const nz = r.length, R = r[nz - 1], RY = Math.ceil(R * sq);
    const fNow = Math.round(flicker(t, seed)), fLag = Math.round(flicker(t - G.lag, seed));
    cx = Math.round(cx); cy = Math.round(cy);
    for (let j = -RY; j <= RY; j++) {
      for (let i = -R; i <= R; i++) {
        const d = Math.sqrt(i * i + (j / sq) * (j / sq));
        if (d > R) continue;
        let z = 0;                                    // zones counted from the outside in: 1 outer .. nz core
        for (let q = 0; q < nz; q++) if (d <= r[q]) { z = nz - q; break; }
        // a 1 px checker joins each zone to the one outside it
        for (let q = 0; q < nz; q++) if (Math.abs(d - r[q]) < 0.75 && ((cx + i + cy + j) & 1)) { z = nz - q - 1; break; }
        z += z === 1 ? fLag : fNow;
        if (z <= 0) continue;
        const v = peek(g, cx + i, cy + j), to = map[v];
        if (to) put(g, cx + i, cy + j, to[Math.min(z, 3) - 1]);
      }
    }
  }

  /* --------------------------------------------------------------- shimmer
     03 T11: dashes 1 px tall, 2 to 6 px long, on about 1.5 percent of the ice,
     each on a 16-entry rest cycle at 160 to 220 ms with its own phase, so a
     few glint at any moment. Water: faster, shorter rests, and a dash may
     move one pixel as it fades (saint11 Water: never more than one). */
  const SHIM = new Map();
  const SHAPE1 = [1], SHAPE2 = [1, 2, 1], SHAPE3 = [1, 2, 3, 2, 1];   // the bump of a rest cycle
  function shimLayout(w, h, seed, mode, density) {
    const key = w + ',' + h + ',' + seed + ',' + mode + ',' + density;
    let L = SHIM.get(key);
    if (L) return L;
    const M = K.shimmer[mode], R = V6.rng((seed >>> 0) + 505);
    const meanLen = (M.len[0] + M.len[1]) / 2;
    const cnt = Math.max(1, Math.round(w * h * M.cover * density / meanLen));
    L = new Int16Array(cnt * 6);
    for (let i = 0; i < cnt; i++) {
      const len = Math.round(pick(R, M.len)), n = Math.round(Array.isArray(M.n) ? pick(R, M.n) : M.n);
      L[i * 6] = Math.floor(R() * Math.max(1, w - len));
      L[i * 6 + 1] = Math.floor(R() * h);
      L[i * 6 + 2] = len;
      L[i * 6 + 3] = n;                                     // steps in its rest cycle
      L[i * 6 + 4] = Math.round(pick(R, M.ms));             // ms per step: each dash its own clock
      L[i * 6 + 5] = Math.floor(R() * n);                   // and its own phase
    }
    if (SHIM.size > 64) SHIM.clear();
    SHIM.set(key, L);
    return L;
  }
  /* a light's path on ice or water (05 T7, Sqd's moon path): 1 px dashes
     every other row down the box, narrowing downward from w to 2 px, each
     row shifting a pixel on its own slow timer (ice 600 to 900 ms: still
     water barely moves, 05 pitfall 6; water 300 ms). cols: edge to core. */
  function lightPath(g, x, y, w, h, t, C, o) {
    const nc = C.length, seed = o.seed | 0, water = o.water, cx = x + w / 2;
    for (let r = 0, row = 0; r < h; r += 2, row++) {
      if (hash(row, 7, seed) < 0.2) continue;                         // a few rows stay dark: a broken path
      const u = r / Math.max(1, h - 1);
      const len = Math.max(2, Math.round(lerp(w, 2, Math.sqrt(u)) * (0.55 + 0.45 * hash(row, 9, seed))));
      const ms = water ? 300 : 600 + 300 * hash(row, 3, seed);
      const shift = V6.motion ? Math.round((hash(row, step(t, ms), seed) - 0.5) * (water ? 3 : 2)) : 0;
      const x0 = Math.round(cx - len / 2 + (hash(row, 11, seed) - 0.5) * 2) + shift;
      for (let k = 0; k < len; k++) {
        const edge = k === 0 || k === len - 1;
        const c = C[clamp(edge ? nc - 2 - (u > 0.5 ? 1 : 0) : nc - 1 - (u > 0.6 ? 1 : 0), 0, nc - 1)];
        if (o.on && !over(g, x0 + k, y + r, o.on)) continue;
        put(g, x0 + k, y + r, c);
      }
    }
  }
  function shimmer(g, x, y, w, h, t, cols, o) {
    o = o || NONE;
    const C0 = packed(cols);
    if (o.mode === 'path') { if (C0.length) lightPath(g, Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h), t, C0, o); return; }
    const mode = o.mode === 'water' ? 'water' : 'ice', C = C0, nc = C.length;
    if (!nc) return;
    const L = shimLayout(Math.floor(w), Math.floor(h), o.seed | 0, mode, o.density || 1), on = o.on, cnt = L.length / 6;
    const shape = nc >= 3 ? SHAPE3 : nc === 2 ? SHAPE2 : SHAPE1;
    x = Math.floor(x); y = Math.floor(y);
    for (let i = 0; i < cnt; i++) {
      const lx = x + L[i * 6], ly = y + L[i * 6 + 1], len = L[i * 6 + 2], n = L[i * 6 + 3];
      let lv, shift = 0;
      if (V6.motion) {
        const e = (step(t, L[i * 6 + 4]) + L[i * 6 + 5]) % n;
        if (e >= shape.length) continue;
        lv = shape[e];
        if (mode === 'water' && e > shape.length >> 1) shift = 1;
      } else {
        if (i % 3) continue;                              // a still keeps a third of them lit
        lv = 1;
      }
      const c = C[Math.min(lv, nc) - 1], cEnd = C[Math.max(1, Math.min(lv, nc) - 1) - 1];
      for (let k = 0; k < len; k++) {
        const px = lx + k + shift;
        if (on && !over(g, px, ly, on)) continue;
        put(g, px, ly, (k === 0 || k === len - 1) && lv > 1 ? cEnd : c);   // ends a step dimmer
      }
    }
  }
  /* a ripple ring on open water (03 T12, Ferrari's pond ripples) */
  function ripple(g, x, y, t, o) {
    o = o || NONE;
    const Rp = K.ripple, C = packed(o.cols || [V6.PAL.slate[6]]), seed = o.seed | 0;
    if (!C.length || !V6.motion) return;
    const n = o.n || Rp.n, e = (step(t, o.ms || Rp.ms) + Math.floor(hash(seed, 1, 29) * n)) % n;
    if (e >= Rp.rings) return;
    const k = (e + 1) / Rp.rings, rx = Math.max(1, Math.round((o.rx || Rp.rx) * k)), ry = Math.max(1, Math.round((o.ry || Rp.ry) * k));
    const c = C[Math.min(C.length - 1, e < Rp.rings / 2 ? C.length - 1 : 0)];
    for (let i = -rx; i <= rx; i++) {
      const v = Math.round(ry * Math.sqrt(Math.max(0, 1 - (i * i) / (rx * rx))));
      if ((i + e) % 3 === 0 && e > 2) continue;           // the ring breaks up as it widens
      put(g, x + i, y - v, c);
      if (v) put(g, x + i, y + v, c);
    }
  }

  /* ---------------------------------------------------------------- cycle */
  const ROT = new WeakMap(), MAPS = new WeakMap();
  function cycle(ramp, t, fps) {
    const n = ramp.length;
    if (n < 2) return ramp;
    let rots = ROT.get(ramp);
    if (!rots) {
      rots = [];
      for (let k = 0; k < n; k++) { const r = new Array(n); for (let i = 0; i < n; i++) r[i] = ramp[(i - k + n) % n]; rots.push(r); }
      ROT.set(ramp, rots);
    }
    return rots[((Math.floor(t * (fps || 8)) % n) + n) % n];
  }
  function cycleMap(ramp, t, fps) {
    const n = ramp.length;
    let maps = MAPS.get(ramp);
    if (!maps) {
      const C = packed(ramp);
      maps = [];
      for (let k = 0; k < Math.max(1, n); k++) { const m = {}; for (let i = 0; i < n; i++) m[C[i]] = C[(i - k + n) % n]; maps.push(m); }
      MAPS.set(ramp, maps);
    }
    return maps[n < 2 ? 0 : ((Math.floor(t * (fps || 8)) % n) + n) % n];
  }

  /* ------------------------------------------------------------- skyBands
     A dither ladder (04 F18 and F19, after Pixel Parmesan and Surma): each
     colour holds an equal band; neighbours meet in a seam K.sky.seam rows
     tall where the next colour takes over through the 4 x 4 Bayer matrix,
     threshold (b + 0.5) / 16. Never more than two colours in a row, so a
     ladder of close colours reads as one gradient. The pattern is anchored
     to the caller's coordinates (it moves with a layer under g.push). */
  function skyBands(g, ramp, y0, y1, o) {
    o = o || NONE;
    const C = packed(ramp), n = C.length;
    if (!n) return;
    y0 = Math.floor(y0); y1 = Math.floor(y1);
    const span = Math.max(1, y1 - y0), band = span / n, W = g.W, buf = g.buf, up = !!o.up;
    const seam = Math.max(1, Math.min(band, o.seam || K.sky.seam));
    let X0 = (o.x === undefined ? -g.ox : Math.floor(o.x)) + g.ox;
    let X1 = o.w === undefined ? W : X0 + Math.floor(o.w);
    if (X0 < g.cx0) X0 = g.cx0; if (X1 > g.cx1) X1 = g.cx1;
    if (X1 <= X0) return;
    const ox = g.ox;
    for (let y = y0; y < y1; y++) {
      const Y = y + g.oy;
      if (Y < g.cy0 || Y >= g.cy1) continue;
      const row = Y * W;
      let r = y - y0 + 0.5;
      if (up) r = span - r;
      const k = Math.round(r / band), d = r - k * band;
      let a, b = 0, lv = 0;
      if (k >= 1 && k <= n - 1 && d > -seam / 2 && d < seam / 2) {
        a = C[k - 1]; b = C[k]; lv = (d + seam / 2) / seam;   // in a seam: colour k takes over
      } else a = C[clamp(Math.floor(r / band), 0, n - 1)];
      if (lv <= 0) { buf.fill(a, row + X0, row + X1); continue; }
      const yb = (y & 3) << 2;
      for (let X = X0; X < X1; X++) buf[row + X] = lv > BT[((X - ox) & 3) | yb] ? b : a;
    }
  }

  /* ----------------------------------------------------------------- moon */
  const MOONS = new Map(), LM = { r: 0, k: 0, p: null, s: null };   // LM: the last moon drawn
  const PHASES = { full: 1, gibbous: 0.78, half: 0.5, crescent: 0.28 };
  /* the disc, cached: lit from the upper left (the sun's side), a 1 px shaded
     limb away from it, a soft terminator, a few solid maria (no dither on an
     object, 04 F20), and the unlit part in the sky's own dark */
  function moonSprite(r, k, P) {
    const key = r + '|' + k + '|' + P.key;
    let s = MOONS.get(key);
    if (s) return s;
    const R = r + 1, size = R * 2 + 1, sl = P.slate;
    const litc = P.day ? at(sl, -1) : P.white, shade = at(sl, -2), mare = P.day ? at(sl, -2) : at(sl, -3);
    const dark = at(P.sky, P.day ? -2 : 1);
    const sx = -0.8, sy = -0.6;                       // toward the sun
    s = V6.make(size, size, m => {
      const b = m.buf;
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const d2 = x * x + y * y;
        if (d2 > r * r + r * 0.8) continue;
        const idx = (y + R) * size + (x + R), d = Math.sqrt(d2);
        const along = x * sx + y * sy, across = -x * sy + y * sx;
        const half = Math.sqrt(Math.max(0, r * r - across * across)), term = half * (1 - 2 * k);
        if (k < 1 && along < term) { b[idx] = dark; continue; }      // the night side
        let c = litc;
        if (d > r - 1.2 && along < -0.25 * r) c = shade;              // the limb away from the sun
        if (k < 1 && along - term < 1.1) c = shade;                   // the terminator, 1 px soft
        b[idx] = c;
      }
      if (r >= 4) {
        const spots = [[-0.32, -0.1, 0.26], [0.22, 0.12, 0.2], [-0.02, 0.45, 0.14]];
        for (const sp of spots) {
          const cx = Math.round(sp[0] * r), cy = Math.round(sp[1] * r), rr = Math.max(1, Math.round(sp[2] * r));
          for (let y = -rr; y <= rr; y++) for (let x = -rr; x <= rr; x++) {
            if (x * x + y * y > rr * rr) continue;
            const idx = (cy + y + R) * size + (cx + x + R);
            if (b[idx] === litc) b[idx] = mare;
          }
        }
      }
    });
    s.ax = R; s.ay = R;
    if (MOONS.size > 32) MOONS.clear();
    MOONS.set(key, s);
    return s;
  }
  /* the halo lifts whatever sky is behind it one step up its own ramp: a
     50 percent checker out to 1.8 r and a faint 1 px ring at 3.5 r (03 T13,
     R1c), so it stays on palette over any band of any ladder */
  function lift(g, x, y, ramp) {
    const v = peek(g, x, y);
    for (let q = 0; q < ramp.length - 1; q++) if (ramp[q] === v) { put(g, x, y, ramp[q + 1]); return; }
  }
  function moonHalo(g, x, y, r, k, P, ring) {
    const ramp = P.ladder;                               // the sky ramp is a subset of it: one step either way
    if (ramp.length < 2) return;
    const R1 = Math.round(r * K.moon.halo), R2 = Math.round(r * K.moon.ring), RR = ring ? R2 : R1;
    for (let j = -RR; j <= RR; j++) for (let i = -RR; i <= RR; i++) {
      const d = Math.sqrt(i * i + j * j);
      if (d <= r + 0.5) continue;
      if (d <= R1 + 0.5) { if (((x + i + y + j) & 1) === 0) lift(g, x + i, y + j, ramp); }
      else if (ring && Math.abs(d - R2) < 0.5 && k > 0.5) lift(g, x + i, y + j, ramp);
    }
  }
  function moon(g, x, y, o) {
    o = o || NONE;
    const P = pal(o.sky), r = Math.max(2, Math.round(o.r || K.moon.r));
    let k = typeof o.phase === 'number' ? o.phase : PHASES[o.phase || 'full'];
    if (!(k > 0)) k = 1;
    k = Math.round(clamp(k, 0.05, 1) * 20) / 20;
    x = Math.round(x); y = Math.round(y);
    // the halo is a night thing (Ferrari's harbour): the dusk ladder's wide steps make it a target
    const halo = o.halo === undefined ? P.night : o.halo && !P.day;
    if (halo) moonHalo(g, x, y, r, k, P, o.ring !== false);
    if (LM.r !== r || LM.k !== k || LM.p !== P) { LM.s = moonSprite(r, k, P); LM.r = r; LM.k = k; LM.p = P; }
    g.spr(LM.s, x, y);
  }

  /* --------------------------------------------------------------- export */
  V6.fx = {
    K, pal, packed,
    snow, stars, fireflies, smoke, leaves, birds, gusts, motes,
    breath, pool, makePool,
    flicker, sway, swayY, bump, blink, wind, noise: vnoise,
    shimmer, ripple, cycle, cycleMap, skyBands, moon, glow, lit
  };
})();
