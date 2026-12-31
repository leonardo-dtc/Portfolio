'use strict';
/* v6 · archive-strata.js · Archive 2, the strata: the whole record as a cut
   through the ground.

   A thin surface strip at the top holds the four places of V6.data.regions
   (Beijing over the names, then Ontario, South Florida and Groton along the
   year axis), and Leonardo in his base outfit with a shovel on his back. The strip
   has depth: the places stand on its back edge and what he digs lies right in
   front of them, and he walks a lane 2 to 3 px nearer, so he passes in front of
   all of it and never through it (K.lane). Under it
   a ruler of years in the small font, the early years compressed (2014 to 2025
   take 44 % of the width; nearly every single moment is in 2025 and 2026).
   Then five layers of rock, one per topic, in V6.data.topics order, named at
   the left by an HTML chip in Crease and alternating slate and plum (04 notes,
   H: "strata layers alternate slate and ink-plum, gems in accent light/pale
   with the glint"). Things that lasted are veins from y0 to V6.data.end(e);
   the ones still running reach the right edge with a lit tip. Single moments
   are faceted gems in the topic colour. Every visible fact is V6.data's.
   Under the record the ground goes on down: older strata, calmer and darker
   with depth and thicker as they go, with no entries in them, so the height
   the layers cannot use (under the variation window, on tall stages) is still
   a cross-section rather than empty rock.

   Where the numbers come from (REFERENCES.md and the notes behind it):
   - Gems catch the light on a rest-heavy cycle (saint11, Stars and Gems;
     Slynyrd Pixelblog 24: the reflection crosses the facets from the side the
     light comes from; 03 notes, "Archive views": every 6 to 10 s, out of sync):
     a band one ramp step brighter sweeps the facets from the upper left in
     4 x 100 ms, then a small star for 2 frames, in the gem's own ramp. One
     glint on screen at a time, starts at least 1.2 s apart and never on a
     beat (hot.js's slot schedule, kept here for this sweep, with each slot's
     start shifted by up to 0.4 s). A gem that has been opened stops glinting
     and keeps a polished highlight (02 notes, T20, permanence). The first
     visit of a session lights the gems once in time order (02 T4).
   - The pop (02 notes, strata; Slynyrd Pixelblog 24, Items): squash, an 8 px
     apex, a landing squash and a 2 px rebound, 12 x 80 ms (V6.hot.bounce), and
     a sparkle where the gem is (V6.hot.burst, 5 x 60 ms). A pulse runs down
     from the blade to what is dug, so the dig and the pop read as one act.
   - Long-running layers drift (03 notes, "Archive views", after Ferrari's
     ghost wisp, 03 R1e): a pulse one ramp step brighter crawls along each
     ongoing vein toward now, a pixel every two frames, then rests 5 to 11 s,
     each vein on its own phase; the tip lights as it arrives. Large areas
     never change by more than a step.
   - Hover and focus (02 notes, T1, T2, T7, T9): the 1 px spark ring outside
     the ink, a 1 px lift, the keyboard brackets, the plate (title, when and
     the entry's icon), and Leonardo looks at it.
   - Click or Enter: he walks along the surface above it (at most 1.2 s, then
     the walk hurries: REFERENCES, points of interaction) and digs (leo.js
     'dig'): the blade goes in with the dust ring (02 T12) and a puff of the
     surface (snow, sand or paving), the gem pops, and on the toss the load
     leaves the raised blade and lands beyond the hole as its mound. The card
     opens as the gem lands, in time order (instance.cardList gives the same
     order to a card opened by a link, Back or Forward). A second press skips
     to the card; Esc cancels. The dug spot stays (02 T20).
   - Topic chips light the chosen layer and dim the others by a Bayer dither,
     25 % then 50 % (04 notes, F19), never alpha.
   - The ruler: each labelled year has its tick, other years a tick only where
     it stands clear of every label (the dotted year lines run on through the
     rock), now in the flame colour.
   - Light from the upper left on every sprite; ink outlines (silhouettes far
     on the surface take their own darkest tone, after skeddles' outline colour
     per material); no dither on sprites (04 F20), only on terrain and sky.
   - The surface lives a little (03 notes): stars at night with their rare
     shooting star (fx.stars), his breath in the cold every 3.2 to 4 s (T15),
     one window of the Groton hall going dark and back every 20 to 40 s (T21).
   - Phones: the time axis keeps its direction and the ground pans sideways
     (drag, or Tab to an entry, or follow Leonardo); the layer names move to a
     header line above each layer. A stage too short for every layer pans up
     and down as well, so all 20 entries stay reachable and visible. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  const doc = document;

  /* ------------------------------------------------------------ numbers */
  const K = {
    head: 35,                 // ground row below the safe top: Leo is 34 px, his hair 1 px under the HUD
    surf: 2,                  // rows of snow, sand or paving from his feet down
    lane: 3,                  // rows of it behind him: the places stand on its back edge, so their feet end 3 rows above his
    ruler: 7,                 // topsoil: a tick row, the 5 px digits, a margin
    early: 0.44,              // share of the timeline for 2014 to 2025
    pad: [0, 2],              // extra rows above and below the rows of a layer (row pitches: LEVELS)
    gap: 3,                   // px between things sharing a row
    walk: { max: 1.2, base: 16.7, top: 150 },   // s; px/s (leo.js walks at 16.7)
    dig: { thrust: 0.16, lever: 0.28, hit: 0.32, toss: 0.48 }, // s into 'dig' (160, 120, 200, 160 ms frames): blade in, pulse arrives, dirt thrown
    pop: 0.72,                // s from the pop to the card: up to the 8 px apex and down to the landing squash (frame 9 of the 12 x 80 ms bounce)
    veinCard: 0.4,            // s from a vein's sweep to the card
    shine: 0.08,              // vein sweep frames on a click (saint11 Shine, 4 x 80 ms)
    drift: { step: 1 / 15, len: 5, rest: [5, 11], flash: 0.24 },   // 1 px every 66.7 ms (two 30 fps frames: an even crawl)
    dim: 0.06,                // s per dither step when a topic is chosen
    breath: [3.2, 4.0],       // s between breaths in the cold (03 T15)
    reveal: { delay: 0.4, step: 0.06 },          // the first-reveal flash, once a session, in time order
    cam: 10                   // camera easing rate (1/s) on phones
  };
  const Y0 = 2014, YM = 2025;

  /* ---------------------------------------------------------------- data */
  const data = () => V6.data;
  const pal = () => V6.PAL;
  const byTime = (a, b) => a.y0 - b.y0 || data().end(a) - data().end(b) || a.i - b.i;
  /** the card's list: the whole record (or one topic) in time order */
  function timeList(key) {
    return data().entries.filter(e => !key || e.d === key).slice().sort(byTime).map(e => e.i);
  }

  /* ------------------------------------------------------------- sprites */
  /* gems in profile, a brilliant cut: the flat table, the crown, the girdle,
     the pavilion to a point; light from the upper left (p pale, l light, m mid,
     d deep), ink outline; w is the polish a gem keeps once opened */
  const GEM = {
    m: ['..kkk..',
        '.kplmk.',
        'kpllmdk',
        '.klmdk.',
        '..kdk..',
        '...k...'],
    l: ['..kkkkk..',
        '.kppllmk.',
        'kppllmmdk',
        '.kllmmdk.',
        '..klmdk..',
        '...kmk...',
        '....k....']
  };
  /* row pitch for veins (pv) and for the lane of gems under them (pg), from
     roomy to tight; the first that fits the screen wins */
  const LEVELS = [
    { pv: 8, pg: 12, gs: 'l' }, { pv: 7, pg: 11, gs: 'l' }, { pv: 7, pg: 10, gs: 'l' },
    { pv: 6, pg: 9, gs: 'l' }, { pv: 6, pg: 8, gs: 'm' }, { pv: 5, pg: 8, gs: 'm' },
    { pv: 5, pg: 7, gs: 'm' }, { pv: 4, pg: 7, gs: 'm' }
  ];
  const GEMS = {};
  function gemSprite(size, key, polished) {
    const id = size + '|' + key + '|' + (polished ? 1 : 0);
    if (GEMS[id]) return GEMS[id];
    const A = pal(), T = A.topic[key];
    let rows = GEM[size];
    if (polished) rows = rows.map((r, j) => (j === 1 ? r.replace('p', 'w') : r));
    const s = V6.sprite(rows, { k: A.ink, p: T[3], l: T[2], m: T[1], d: T[0], w: A.white });
    s.ax = s.W >> 1; s.ay = s.H - 1;
    return (GEMS[id] = s);
  }

  /* the glint on a gem (saint11 Stars and Gems, Slynyrd Pixelblog 24: the
     reflection travels across the facets from the side the light comes from):
     a band one ramp step brighter sweeps from the upper left in 4 x 100 ms,
     then a small star at the corner for 2 frames. In the gem's own ramp and
     paper white; never the spark, which means "you can act here". */
  const GLINT = { slot: 1.6, jitter: 0.4, every: [6, 10], frame: 0.1, frames: 6 };
  let UP = null;
  function upMap() {
    if (UP) return UP;
    const A = pal(), w = V6.col(A.white);
    UP = {};
    for (const k in A.topic) { const T = A.topic[k].map(c => V6.col(c)); UP[T[0]] = T[1]; UP[T[1]] = T[2]; UP[T[2]] = T[3]; UP[T[3]] = w; }
    UP[w] = w;
    return UP;
  }
  const SWEEP = new WeakMap();
  function sweepSprite(s, f) {
    let arr = SWEEP.get(s);
    if (!arr) { arr = []; SWEEP.set(s, arr); }
    if (arr[f]) return arr[f];
    const up = upMap(), o = new V6.Surface(s.W, s.H), span = s.W + s.H - 2;
    const lo = Math.round((f * span) / 4) - 1, hi = lo + 3;
    for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) {
      const i = y * s.W + x, v = s.buf[i];
      o.buf[i] = v && x + y >= lo && x + y <= hi && up[v] !== undefined ? up[v] : v;
    }
    o.ax = s.ax; o.ay = s.ay;
    return (arr[f] = o);
  }
  /* hot.js's schedule, kept by the strata for its own sweep: slots of 1.6 s,
     one glint in a slot at most, each gem wanting one every 6 to 10 s from
     its seed, a hash breaking ties. Each slot's glint starts up to 0.4 s in
     (a hash of the slot), so they never tick like a clock and two still
     start 1.2 s apart or more. */
  function wantsSlot(seed, k) {
    const P = GLINT.every[0] + (GLINT.every[1] - GLINT.every[0]) * V6.hash(seed, 11, 5), ph = V6.hash(seed, 13, 9) * P;
    const m = Math.ceil((k * GLINT.slot - ph) / P);
    return ph + m * P < (k + 1) * GLINT.slot;
  }
  function glintFrame(t, seed, seeds) {
    if (!V6.motion) return -1;
    const k = Math.floor(t / GLINT.slot), u = t - k * GLINT.slot - V6.hash(k, 31, 7) * GLINT.jitter;
    if (u < 0 || u >= GLINT.frame * GLINT.frames || !wantsSlot(seed, k)) return -1;
    let best = seed, bh = V6.hash(seed, k, 21);
    for (const s of seeds) {
      if (s === seed || !wantsSlot(s, k)) continue;
      const h = V6.hash(s, k, 21);
      if (h > bh) { bh = h; best = s; }
    }
    return best === seed ? Math.floor(u / GLINT.frame) : -1;
  }

  /* a vein: 2 px of mineral (the lit row on top, the mid row under it) in an
     ink outline with cut corners. Its root is in shade; a finished one pinches
     out a step darker; a running one ends in a lit tip at now */
  function veinSprite(key, n, ongoing) {
    const A = pal(), T = A.topic[key], ink = V6.col(A.ink);
    n = Math.max(5, n);
    const s = V6.make(n, 4, g => {
      g.r(1, 0, n - 2, 1, ink); g.r(1, 3, n - 2, 1, ink);
      g.r(0, 1, 1, 2, ink); g.r(n - 1, 1, 1, 2, ink);
      g.r(1, 1, n - 2, 1, T[2]); g.r(1, 2, n - 2, 1, T[1]);
      g.p(1, 2, T[0]);
      if (ongoing) {
        g.p(n - 3, 1, T[3]); g.p(n - 2, 1, A.white);
        g.p(n - 3, 2, T[2]); g.p(n - 2, 2, T[3]);
      } else {
        g.p(n - 2, 1, T[1]); g.p(n - 2, 2, T[0]);
      }
    });
    s.ax = 0; s.ay = 3;
    return s;
  }

  /* the shovel he carries on his back (facing right; flipped for left): the
     handle across his back, the blade over his far shoulder, steel lit from
     the upper left, wood handle, ink outline */
  let SHOVEL = null;
  function shovelSprite() {
    if (SHOVEL) return SHOVEL;
    const A = pal(), st = A.slate, w = A.wood;
    const s = V6.make(10, 26, g => {
      // the blade, point up, over his far shoulder: lit on the left, the step in shade
      g.p(2, 0, st[8]);
      g.r(1, 1, 3, 1, st[8]); g.p(1, 1, st[9]);
      g.r(0, 2, 5, 3, st[7]); g.r(0, 2, 1, 3, st[8]); g.r(4, 2, 1, 3, st[6]);
      g.r(0, 5, 5, 1, st[6]);
      g.r(2, 6, 2, 1, w[1]);                     // the socket
      g.line(3, 7, 9, 25, w[3]);                 // the handle, down across his back
    });
    SHOVEL = V6.outlined(s, A.ink);
    SHOVEL.ax = 12; SHOVEL.ay = 36;   // anchor = his feet: the blade beside the back of his head
    return SHOVEL;
  }

  /* ------------------------------------------------- the places, small
     Silhouettes on the surface, each drawn once per sky: by day in colour,
     at dusk going dark against the pink horizon, at night dark with lit
     windows (the only warm pixels at night, 03 T20). Codes:
       a b c   structure: shade, body, lit edge (stone, roof, tiles)
       r R     red (pillars, lanterns)        w W   a window: pane, lit core
       s S     snow: lit, shade               g G h foliage: deep, body, lit
       t T     trunk and logs: dark, light    k K   brick: body, lit
       e       white trim                     L     a lantern's glow */
  function placePal(sky) {
    const A = V6.PAL, S = V6.skyPal(sky), sl = A.slate, f = A.flame, wd = A.wood, tr = S.tree;
    if (sky === 'day') return {
      o: A.ink, a: sl[3], b: sl[4], c: sl[6], r: f[1], R: f[2], w: sl[3], W: sl[6],
      s: sl[9], S: sl[7], g: tr[1], G: tr[2], h: tr[3], t: wd[1], T: wd[3],
      k: wd[2], K: wd[3], e: sl[9], L: f[2]
    };
    if (sky === 'dusk') return {
      o: A.deep, a: tr[1], b: tr[2], c: tr[3], r: f[0], R: f[1], w: f[3], W: f[4],
      s: S.snow[1], S: S.snow[0], g: tr[0], G: tr[1], h: tr[2], t: tr[1], T: tr[2],
      k: A.flameDeep, K: f[0], e: A.plum[4], L: f[2]
    };
    return {
      o: sl[0], a: sl[1], b: sl[2], c: sl[3], r: A.flameDeep, R: f[0], w: f[3], W: f[4],
      s: S.snow[1], S: S.snow[0], g: tr[0], G: tr[2], h: tr[3], t: tr[1], T: tr[2],
      k: A.flameDeep, K: f[0], e: sl[4], L: f[2]
    };
  }

  /* stamp rows of codes into a sprite being drawn ('.' is empty) */
  function stamp(g, rows, x, y, C) {
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
      const ch = rows[j][i];
      if (ch !== '.' && C[ch]) g.p(x + i, y + j, C[ch]);
    }
  }
  /* pines in tiers with jagged undersides, snow on the upper left of each
     tier, needles a step darker on the right (saint11 Ice and Silhouette,
     EarthBound's snowy pines, vierbit's fir: 05 notes T18) */
  const PINE_L = [
    '.....s.....',
    '....ssg....',
    '....sGg....',
    '...ssGgg...',
    '...sGGgg...',
    '..ssGGggg..',
    '..gg.g.gg..',
    '...ssGgg...',
    '..ssGGggg..',
    '..sGGGggg..',
    '.ssGGGgggg.',
    '.ggg.g.ggg.',
    '..ssGGggg..',
    '.ssGGGgggg.',
    'ssGGGGggggg',
    'gggg.g.gggg',
    '.....t.....',
    '.....t.....'
  ];
  const PINE_S = [
    '....s....',
    '...ssg...',
    '...sGg...',
    '..ssGgg..',
    '..sGGgg..',
    '.gg.g.gg.',
    '..ssGgg..',
    '.ssGGggg.',
    '.sGGGggg.',
    'ssGGGgggg',
    'ggg.g.ggg',
    '....t....',
    '....t....'
  ];
  /* a palm: a thin trunk leaning in ring bands every 2 px; fronds that arch
     up and droop (a parabola through the crown, a high point and the tip),
     lit along the top, leaflets hanging under the drooping half, sky showing
     between them (vierbit's palm, Slynyrd Pixelblog 33: 05 notes T22) */
  function palm(g, x, by, h, lean, C, fronds) {
    let cx = x, cy = by - h;
    for (let i = 0; i < h; i++) {
      const tx = x + Math.round(lean * Math.pow(i / h, 2)), ty = by - 1 - i;
      g.p(tx, ty, (i >> 1) & 1 ? C.t : C.T); g.p(tx + 1, ty, C.t);
      cx = tx; cy = ty;
    }
    for (const [dir, L, rise, drop] of fronds) {
      const a = (4 * rise + 2 * drop) / (L * L), b = (drop - a * L * L) / L;
      for (let k = 1; k <= L; k++) {
        const fx = cx + (dir > 0 ? 1 : 0) + dir * k, fy = cy + Math.round(a * k * k + b * k);
        if (k <= L * 0.7) { g.p(fx, fy, C.G); g.p(fx, fy + 1, C.g); }
        else g.p(fx, fy, C.g);
        if (k > L * 0.45 && k < L && (k & 1)) g.p(fx, fy + 2, C.g);
      }
    }
    g.r(cx - 1, cy - 1, 4, 2, C.g); g.r(cx, cy - 1, 2, 1, C.G);
    g.p(cx, cy + 1, C.T); g.p(cx + 1, cy + 1, C.t);
  }
  const FRONDS_L = [[-1, 9, 2, 4], [-1, 6, 1, 5], [1, 9, 2, 4], [1, 6, 1, 5], [-1, 4, 3, -1], [1, 4, 3, -1]];
  const FRONDS_S = [[-1, 7, 2, 3], [-1, 5, 1, 4], [1, 7, 2, 3], [1, 5, 1, 4], [1, 3, 2, -1]];
  /* the four places. Each returns a sprite whose anchor is its foot centre on
     the ground row (ax, ay = bottom row). */
  const PLACE = {
    /* Beijing: a gate with a tiled roof whose eaves curl up, a plaque, red
       pillars, two red lanterns (Eastward's gate, Ecruteak's lanterns: 05 T21) */
    beijing(C) {
      const s = V6.make(23, 17, g => {
        g.r(6, 1, 11, 1, C.a); g.p(6, 0, C.a); g.p(16, 0, C.a);
        g.r(4, 2, 15, 1, C.b); g.r(2, 3, 19, 1, C.b); g.r(1, 4, 21, 1, C.c);
        g.p(0, 3, C.c); g.p(22, 3, C.c); g.p(0, 2, C.c); g.p(22, 2, C.c);
        for (let x = 5; x < 18; x += 2) g.p(x, 2, C.a);
        g.r(3, 5, 17, 1, C.a);
        g.r(5, 6, 2, 11, C.r); g.r(5, 6, 1, 11, C.R);
        g.r(16, 6, 2, 11, C.r); g.r(16, 6, 1, 11, C.R);
        g.r(9, 6, 5, 3, C.a); g.r(10, 7, 3, 1, C.L);
        for (const lx of [1, 20]) { g.p(lx + 1, 6, C.a); g.r(lx, 7, 3, 3, C.r); g.p(lx, 7, C.R); g.p(lx + 1, 8, C.L); g.p(lx + 1, 10, C.a); }
      });
      return finish(s, C);
    },
    /* Ontario: snowy pines and a log cabin with a lit window */
    ontario(C) {
      const s = V6.make(41, 20, g => {
        stamp(g, PINE_L, 0, 2, C);
        stamp(g, PINE_S, 32, 7, C);
        // the cabin: logs with dark gaps, a snow roof overhanging, a chimney
        const x = 14, by = 20;
        for (let j = 0; j < 9; j++) g.r(x, by - 1 - j, 15, 1, j % 3 === 2 ? C.t : C.T);
        g.r(x - 1, by - 9, 1, 9, C.t); g.r(x + 15, by - 9, 1, 9, C.t);
        for (let j = 0; j < 6; j++) { g.r(x - 2 + j, by - 10 - j, 19 - 2 * j, 1, j < 2 ? C.S : C.s); }
        g.r(x + 11, by - 17, 2, 4, C.a); g.p(x + 11, by - 17, C.c);
        g.r(x + 3, by - 7, 3, 3, C.w); g.p(x + 4, by - 6, C.W);
        g.r(x + 9, by - 6, 3, 6, C.t);
      });
      return finish(s, C);
    },
    /* South Florida: two palms and a low house with a lit window */
    florida(C) {
      const s = V6.make(46, 24, g => {
        palm(g, 9, 24, 19, 3, C, FRONDS_L);
        palm(g, 37, 24, 13, -2, C, FRONDS_S);
        const x = 17, by = 24;
        g.r(x, by - 7, 13, 7, C.b); g.r(x, by - 7, 1, 7, C.c);
        g.r(x - 1, by - 9, 15, 2, C.a); g.r(x - 1, by - 9, 15, 1, C.c);
        g.r(x + 3, by - 5, 3, 3, C.w); g.p(x + 4, by - 4, C.W);
        g.r(x + 8, by - 5, 3, 5, C.a);
      });
      return finish(s, C);
    },
    /* Groton: a chapel tower with corner pinnacles and an arched lit window,
       and a brick hall with white trim, a cupola and rows of windows (Lik's
       small church, Slynyrd's brick, 05 T19 and T20) */
    groton(C) {
      const s = V6.make(46, 24, g => {
        const by = 24;
        // the chapel tower: lit face on the left, a parapet with corner pinnacles, a short spire
        g.r(1, by - 18, 9, 18, C.b); g.r(1, by - 18, 2, 18, C.c); g.r(9, by - 18, 1, 18, C.a);
        g.r(0, by - 19, 11, 1, C.a); g.p(0, by - 20, C.c); g.p(10, by - 20, C.b); g.p(0, by - 21, C.c); g.p(10, by - 21, C.b);
        g.p(5, by - 20, C.b); g.p(5, by - 21, C.c); g.p(5, by - 22, C.c); g.p(5, by - 23, C.c);
        g.r(4, by - 15, 3, 4, C.w); g.p(5, by - 16, C.w); g.p(5, by - 13, C.W);
        g.r(1, by - 9, 9, 1, C.a);
        g.r(4, by - 6, 3, 6, C.a); g.p(5, by - 7, C.a);
        // the hall: brick, white trim under the roof line, two rows of windows, a door
        const hx = 12, hw = 33;
        g.r(hx, by - 13, hw, 13, C.k); g.r(hx, by - 13, 1, 13, C.K);
        g.r(hx - 1, by - 14, hw + 2, 1, C.e); g.r(hx, by - 15, hw, 1, C.a);
        for (let wx = hx + 3; wx < hx + hw - 2; wx += 5) {
          if (wx === hx + 13) continue;
          g.r(wx, by - 11, 2, 3, C.w); g.r(wx, by - 6, 2, 3, C.w);
          if ((wx >> 1) % 3 === 1) g.p(wx, by - 10, C.W);
          if ((wx >> 1) % 3 === 0) g.p(wx + 1, by - 5, C.W);
        }
        g.r(hx + 13, by - 4, 4, 4, C.a); g.r(hx + 12, by - 5, 6, 1, C.e);
        // the cupola on the ridge, with a vane
        const cx = hx + 15;
        g.r(cx - 2, by - 19, 5, 4, C.e); g.r(cx - 1, by - 18, 3, 2, C.a);
        g.r(cx - 3, by - 20, 7, 1, C.a); g.r(cx - 2, by - 21, 5, 1, C.b); g.r(cx - 1, by - 22, 3, 1, C.b);
        g.p(cx, by - 23, C.a); g.p(cx, by - 24, C.a);
      });
      return finish(s, C);
    }
  };
  function finish(s, C) {
    const o = V6.outlined(s, C.o);
    o.ax = o.W >> 1; o.ay = o.H - 1;
    // no outline under the foot: it stands on the ground row
    for (let x = 0; x < o.W; x++) if (o.buf[(o.H - 1) * o.W + x] === V6.col(C.o)) o.buf[(o.H - 1) * o.W + x] = 0;
    return o;
  }
  const PLACES = {}, PPAL = {};
  function placeSprite(key, sky) {
    const id = key + '|' + sky;
    if (!PLACES[id]) PLACES[id] = PLACE[key](placePal(sky));
    return PLACES[id];
  }

  /* --------------------------------------------------------- the year axis
     2014 to 2025 at one scale, 2025 to now at a wider one; whole pixels */
  function axis(x0, x1, now) {
    const span = x1 - x0, E = Math.round(span * K.early);
    const se = E / (YM - Y0), sl = (span - E) / Math.max(0.25, now - YM);
    const Xf = t => (t <= YM ? x0 + (t - Y0) * se : x0 + E + (t - YM) * sl);
    const X = t => Math.round(Xf(Math.max(Y0, Math.min(t, now))));
    const inv = x => (x <= x0 + E ? Y0 + (x - x0) / se : YM + (x - x0 - E) / sl);
    return { x0, x1, E, se, sl, X, Xf, inv, now };
  }

  /* first fit by start: the fewest rows for intervals (an interval graph) */
  function packRows(items) {
    items.sort((p, q) => p.a - q.a || p.b - q.b);
    const ends = [];
    for (const it of items) {
      let r = 0;
      while (r < ends.length && ends[r] + K.gap > it.a) r++;
      ends[r] = it.b; it.row = r;
    }
    return Math.max(1, ends.length);
  }

  /* ----------------------------------------------------------- the scene */
  V6.scene('strata', {
    kind: 'archive', title: 'The strata',
    create(ctx) {
      const layer = ctx.layer;
      const D = data(), A = pal();
      const col = V6.col;

      /* ------------------------------------------------ the overlay (DOM) */
      const desc = doc.createElement('p');
      desc.className = 'sr-only';
      desc.textContent = 'This is my record drawn as layers of ground, one for each topic, from 2014 to now. A line is something that lasted, and a gem is a single moment.';
      layer.appendChild(desc);
      const drag = doc.createElement('div');
      drag.className = 'st-drag';
      drag.hidden = true;
      layer.appendChild(drag);

      const items = [], byIndex = {}, chips = {}, groups = {}, AGAIN = 'Tap again to open it';
      D.topics.forEach(tp => {
        const grp = doc.createElement('div');
        grp.className = 'st-band';
        grp.setAttribute('role', 'group');
        const chip = doc.createElement('button');
        chip.type = 'button';
        chip.className = 'st-chip';
        chip.id = 'st-chip-' + tp.key;
        chip.textContent = tp.name;
        chip.setAttribute('aria-pressed', 'false');
        const T = A.topic[tp.key];
        chip.style.setProperty('--st-light', T[2]); chip.style.setProperty('--st-pale', T[3]);
        chip.addEventListener('click', () => {
          if (sinceDrag()) return;
          const on = st.sel === tp.key;
          V6.go({ view: 'archive', topic: on ? null : tp.key });
        });
        grp.setAttribute('aria-labelledby', chip.id);
        grp.appendChild(chip);
        layer.appendChild(grp);
        chips[tp.key] = chip; groups[tp.key] = grp;
        D.byTopic(tp.key).slice().sort(byTime).forEach(e => {
          const it = { e, key: 'strata:' + e.i, gem: e.y1 === null, ongoing: e.y1 === 'now', seed: 300 + e.i, band: tp.key };
          const btn = V6.ui.hotspot(grp, {
            x: 0, y: 0, w: 8, h: 8, label: e.t + ', ' + e.when, plate: 'top', className: 'st-hot',
            onEnter: () => enter(it), onLeave: () => leave(it),
            onActivate: ev => { if (!sinceDrag()) press(it, ev); }
          });
          V6.hot.track(btn, it.key, { visit: false });
          plate(btn, e);
          it.btn = btn;
          aim(it);
          items.push(it); byIndex[e.i] = it;
        });
      });
      /* a vein can be as long as the screen: its plate stands over the place on it that is
         pointed at and stays there, and only when the pointer would leave the plate's width
         does it come along (el._aim, seat() in main.js). A key has it over the middle of
         the part in sight. */
      function aim(it) {
        const b = it.btn;
        it.px = null; it.ax = 0;                      // the pointer's x and the plate's, CSS px
        b._aim = (r, first, w) => {
          const a = Math.max(r.left, 0), z = Math.min(r.right, window.innerWidth);
          if (it.px === null || z <= a) it.ax = (a + z) / 2;
          else if (first) it.ax = it.px;
          else it.ax = Math.max(it.px - w * 0.42, Math.min(it.ax, it.px + w * 0.42));
          return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height, cx: Math.max(a, Math.min(z, it.ax)) };
        };
        b.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') it.px = ev.clientX; }, true);
        b.addEventListener('pointermove', ev => {
          if (ev.pointerType !== 'mouse' || !LY) return;
          it.px = ev.clientX;
          if (it.box) V6.ui.move(b, it.box.x - st.camShown, it.box.y - st.camYShown, it.box.w, it.box.h);
        });
        b.addEventListener('pointerleave', () => { it.px = null; });
      }
      function plate(btn, e) {
        const pl = btn.querySelector('.plate');
        if (!pl) return;
        pl.textContent = '';
        let src = null;
        try { src = V6.icons && V6.icons.url ? V6.icons.url(e.icon, 1) : null; } catch (er) { src = null; }
        if (src) {
          const im = doc.createElement('img');
          im.className = 'icon st-pi'; im.alt = ''; im.decoding = 'async'; im.src = src;
          pl.appendChild(im);
        }
        const tx = doc.createElement('span'); tx.className = 'st-pt';
        const a = doc.createElement('span'); a.className = 'st-pa'; a.textContent = e.t;
        const b = doc.createElement('span'); b.className = 'st-pw'; b.textContent = e.when;
        const c = doc.createElement('span'); c.className = 'st-pw st-pg'; c.textContent = AGAIN + '.';
        tx.append(a, b, c); pl.appendChild(tx);
      }

      /* ------------------------------------------------------------ state */
      const st = {
        sel: null, dimAge: 9, dimFromL: {}, dimToL: {}, // the chosen topic and its dither
        cam: 0, camT: 0, camShown: 0,                 // the camera on phones (and up and down on tiny stages)
        camY: 0, camYT: 0, camYShown: 0,
        leoYr: D.NOW - 0.18, hover: null,             // where he stands, as a year (it survives a new layout)
        seq: null, pops: {}, shines: {},              // a dig in progress; gems popping; veins shining
        pits: [], visited: {}, revealAt: null, revealed: false, glintSeeds: [],
        breathAt: 0, card: null, keyBg: '', digging: false
      };
      let LY = null, BG = null;
      const L = V6.leo.make({ outfit: 'base', x: 0, y: 0, facing: -1 });
      const stars = V6.fx.stars({ seed: 6107, density: 0.8, on: 'sky', area: () => ({ x: 0, y: 0, w: LY ? LY.W : 320, h: LY ? Math.max(4, LY.backY - 6) : 40 }) });

      /* ----------------------------------------------------------- layout */
      function layout() {
        const S = V6.stage, W = S.W, H = S.H, T = S.T, px = S.px;
        const sf = (V6.ui && V6.ui.safe) ? V6.ui.safe() : { top: 0, bottom: 0, right: 0 };
        const Wv = Math.max(80, W - (sf.right || 0));
        const NOW = D.NOW;
        const chipH = Math.ceil((12 * T) / px);
        const cw = {};
        let maxChip = 0;
        D.topics.forEach(tp => {
          const fw = V6.font.measure(tp.name) + 1;
          cw[tp.key] = { css: (fw + 6) * T, art: Math.ceil(((fw + 6) * T) / px) };
          maxChip = Math.max(maxChip, cw[tp.key].art);
        });
        const labelW = maxChip + 4;
        const side = Wv - labelW - 8 >= 196;
        let x0, x1, CW;
        if (side) { x0 = Math.max(labelW + 3, 28); x1 = Wv - 5; CW = Wv; }
        else { x0 = 32; x1 = Math.max(Wv - 5, x0 + 268); CW = x1 + 5; }
        const ax = axis(x0, x1, NOW);

        /* the layers and what is in them: veins packed into rows (the fewest
           rows, first fit by start), the single moments in one lane of gems
           under them, spread apart where two fall in the same weeks (their
           pages give only the year) */
        const bands = D.topics.map((tp, bi) => {
          const its = items.filter(it => it.band === tp.key);
          return { key: tp.key, name: tp.name, bi, its, rock: bi % 2 ? 'plum' : 'slate',
            veins: its.filter(it => !it.gem), gems: its.filter(it => it.gem).sort((p, q) => byTime(p.e, q.e)) };
        });
        bands.forEach(b => {
          b.veins.forEach(it => {
            it.a = ax.X(it.e.y0);
            it.b = it.ongoing ? x1 : Math.max(it.a + 6, ax.X(D.end(it.e)));
          });
          b.vrows = b.veins.length ? packRows(b.veins.slice()) : 0;
        });
        function spread(gw) {
          bands.forEach(b => {
            const gems = b.gems, d = gw + K.gap, hi = x1 - (gw >> 1) - 1;
            gems.forEach((it, k) => { it.cx = ax.X(it.e.y0); if (k) it.cx = Math.max(it.cx, gems[k - 1].cx + d); });
            for (let k = gems.length - 1; k >= 0; k--) gems[k].cx = Math.min(gems[k].cx, k < gems.length - 1 ? gems[k + 1].cx - d : hi);
            gems.forEach(it => { it.a = it.cx - (gw >> 1); it.b = it.a + gw - 1; });
          });
        }
        const head = side ? 0 : chipH + 2;
        const bandH = (b, lv, pad) => {
          const h = 1 + 2 * pad + b.vrows * lv.pv + (b.gems.length ? lv.pg : 0) + head;
          return side ? Math.max(h, chipH + 2) : h;
        };
        const top = sf.top + 1, bot = H - sf.bottom - 1;
        let groundY = top + K.head - 1;
        const avail = bot - (groundY + K.surf + K.ruler) + 1;
        let pick = null;
        for (const lv of LEVELS) {
          for (let pad = K.pad[1]; pad >= K.pad[0]; pad--) {
            const tot = bands.reduce((s, b) => s + bandH(b, lv, pad), 0);
            if (tot <= avail) { pick = { lv, pad, tot }; break; }
          }
          if (pick) break;
        }
        if (!pick) { const lv = LEVELS[LEVELS.length - 1]; pick = { lv, pad: 0, tot: bands.reduce((s, b) => s + bandH(b, lv, 0), 0) }; }
        const lv = pick.lv, gw = GEM[lv.gs][0].length, gh = GEM[lv.gs].length;
        spread(gw);
        /* room left over: a taller sky on tall screens, then a little air in each layer */
        let spare = Math.max(0, avail - pick.tot);
        if (spare > 40) { const lift = Math.min(60, Math.floor((spare - 40) * 0.5)); groundY += lift; spare -= lift; }
        const per = Math.min(4, Math.floor(spare / bands.length));
        const rulerY = groundY + K.surf;
        let y = rulerY + K.ruler;
        bands.forEach(b => {
          b.y = y;
          b.h = bandH(b, lv, pick.pad) + per;
          const rowsH = b.vrows * lv.pv + (b.gems.length ? lv.pg : 0);
          b.rowY0 = b.y + 1 + head + Math.floor((b.h - 1 - head - rowsH) / 2);
          b.laneY = b.rowY0 + b.vrows * lv.pv;
          b.chipY = side ? b.y + 1 + Math.floor((b.h - 1 - chipH) / 2) : b.y + 2;
          b.veins.forEach(it => {
            const ry = b.rowY0 + it.row * lv.pv, top2 = ry + Math.floor((lv.pv - 4) / 2);
            it.rowY = ry;
            it.cx = (it.a + it.b) >> 1;
            it.x = it.a; it.y = top2 + 3;
            it.box = { x: it.a - 1, y: ry, w: it.b - it.a + 3, h: lv.pv };
            it.sprite = veinSprite(b.key, it.b - it.a + 1, it.ongoing);
            it.lookY = top2;
            const R = V6.rng(it.seed * 7 + 1);
            it.rest = K.drift.rest[0] + R() * (K.drift.rest[1] - K.drift.rest[0]);
            it.phase = R() * 20;
          });
          b.gems.forEach(it => {
            const top2 = b.laneY + Math.floor((lv.pg - gh) / 2);
            it.size = lv.gs; it.rowY = b.laneY;
            it.x = it.cx; it.y = top2 + gh - 1;
            it.box = { x: it.a - 1, y: b.laneY, w: gw + 2, h: lv.pg };
            it.lookY = top2;
          });
          y += b.h;
        });
        const bedY = y;
        /* the places, each under its own years */
        const R = D.regions, from = k => (R.find(r => r.key === k) || {}).from;
        const span = (k, next) => [ax.X(from(k)), next ? ax.X(from(next)) : CW];
        const places = [
          { key: 'beijing', name: 'Beijing', cx: Math.max(14, Math.floor((x0 - 2) / 2)), span: [0, x0] },
          { key: 'ontario', name: 'Ontario', cx: ax.X((from('ontario') + from('florida')) / 2), span: span('ontario', 'florida') },
          { key: 'florida', name: 'South Florida', cx: ax.X((from('florida') + from('groton')) / 2), span: span('florida', 'groton') },
          { key: 'groton', name: 'Groton', cx: ax.X(from('groton') + (NOW - from('groton')) * 0.42), span: span('groton', null) }
        ];
        places.forEach(pl => { const r = R.find(q => q.key === pl.key); if (r) pl.name = r.name; });
        /* a stage too short for every layer (a tiny window): the ground pans up and down too */
        const vis = H - sf.bottom, vmax = Math.max(0, bedY - vis);
        return {
          W, H, Wv, T, px, sf, side, labelW, chipH, cw, CW, CH: Math.max(H, bedY + 8), pan: CW > Wv, vpan: vmax > 0, vmax, ax, x0, x1,
          groundY, backY: groundY - K.lane, rulerY, bands, bedY, pv: lv.pv, pg: lv.pg, gs: lv.gs, gw, places, top, bot,
          quiet: [], id: Math.random()
        };
      }

      function relayout() {
        if (st.seq) cancel();            // before the new scale: he stays where the walk had brought him
        LY = layout();
        stars.resize(LY.W, LY.H);
        L.y = LY.groundY;
        L.x = Math.round(LY.ax.Xf(Math.max(Y0, Math.min(D.NOW, st.leoYr))));
        st.camMax = Math.max(0, LY.CW - LY.Wv);
        if (!LY.pan) { st.cam = st.camT = 0; }
        else if (st.camShown === 0 && st.cam === 0) { st.cam = st.camT = st.camMax; }
        st.cam = Math.max(0, Math.min(st.camMax, st.cam)); st.camT = Math.max(0, Math.min(st.camMax, st.camT));
        st.camShown = Math.round(st.cam);
        st.camY = st.camYT = Math.max(0, Math.min(LY.vmax, st.camYT || 0)); st.camYShown = Math.round(st.camY);
        drag.hidden = !LY.pan && !LY.vpan;
        layer.classList.toggle('st-pan', LY.pan);
        layer.classList.toggle('st-vpan', LY.vpan);
        layer.classList.toggle('st-head', !LY.side);
        place();
      }

      /* put the chips and the hotspots where the art is */
      function place() {
        if (!LY) return;
        const px = LY.px, dpr = V6.stage.dpr || 1, snap = v => Math.round(v * dpr) / dpr, cy = st.camYShown;
        LY.bands.forEach(b => {
          const c = chips[b.key];
          c.style.left = snap(2 * px) + 'px';
          c.style.top = snap((b.chipY - cy) * px) + 'px';
          c.style.width = LY.cw[b.key].css + 'px';
        });
        const cam = st.camShown;
        items.forEach(it => { const bx = it.box; V6.ui.move(it.btn, bx.x - cam, bx.y - cy, bx.w, bx.h); });
      }

      /* ------------------------------------------------------ background
         The sky, the places, the surface, the ruler and the rock, drawn once
         per layout and sky into a surface as wide as the content. */
      function rockCols(kind) {
        const s = A.slate, p = A.plum;
        return kind === 'slate' ? [col(s[1]), col(s[2]), col(s[3])] : [col(p[1]), col(p[2]), col(p[3])];
      }
      /* the surface, [lit back edge, body, front edge in shade] */
      function surfaceCols(region, sky) {
        const S = V6.skyPal(sky), sl = A.slate, pl = A.plum, wd = A.wood;
        if (region === 'florida') return sky === 'day' ? [wd[4], wd[3], wd[2]] : sky === 'dusk' ? [pl[4], pl[3], pl[2]] : [pl[3], pl[2], pl[1]];
        if (region === 'beijing') return sky === 'day' ? [sl[6], sl[5], sl[4]] : sky === 'dusk' ? [pl[3], pl[2], pl[1]] : [sl[4], sl[3], sl[2]];
        // by day the snow sits a step under the pale horizon, so the ground still reads
        return sky === 'day' ? [sl[8], sl[7], sl[6]] : [S.snow[2], S.snow[1], S.snow[0]];
      }
      function buildBg(sky) {
        const W = LY.CW, H = LY.CH, g = new V6.Surface(W, H);
        LY.quiet = [];
        const gy = LY.groundY, by = LY.backY, ry = LY.rulerY;
        /* sky: the sky's dither ladder down to the ground (04 F18, F19) */
        V6.fx.skyBands(g, A.ladder[sky] || A.ladder.night, 0, by);
        /* surface: snow, sand or paving per place, meeting through the dither:
           a lit back edge, the body he walks on with a few lit chips, a front
           edge in shade over the cut */
        const regs = LY.places.map(p => ({ key: p.key, x: p.span[0], c: surfaceCols(p.key, sky).map(col) }));
        const regionAt = x => { let k = 0; for (let i = 0; i < regs.length; i++) if (x >= regs[i].x) k = i; return k; };
        for (let y = by; y < ry; y++) for (let x = 0; x < W; x++) {
          let k = regionAt(x);
          if (k > 0 && x - regs[k].x < 4 && V6.bay(x, y) > (x - regs[k].x + 1) / 5) k--;
          const c = regs[k].c;
          g.p(x, y, y === by ? c[0] : y === ry - 1 ? c[2] : V6.hash(x >> 1, y, 23) < 0.05 ? c[0] : c[1]);
        }
        /* topsoil with the ruler */
        const soil = col(A.wood[0]), soil2 = col(A.wood[1]);
        g.r(0, ry, W, K.ruler, soil);
        for (let x = 0; x < W; x++) if (V6.hash(x, 3, 17) < 0.35) g.p(x, ry, soil2);
        for (let x = 0; x < W; x++) if (V6.hash(x, 5, 19) < 0.18) g.p(x, gy + 1, soil2);
        drawRuler(g);
        /* the layers, then the deep ground under them */
        LY.bands.forEach((b, k) => drawRock(g, b, k ? rockCols(LY.bands[k - 1].rock)[1] : soil));
        drawDeep(g);
        /* the places, standing on the surface's back edge (the sprite's last row
           is the clear one under its foot), with a contact shadow, and their names */
        LY.places.forEach(pl => {
          const s = placeSprite(pl.key, sky), x0 = pl.cx - s.ax;
          g.spr(s, pl.cx, by);
          for (let x = 0; x < s.W; x++) {
            if (!s.buf[(s.H - 2) * s.W + x]) continue;
            const c = regs[regionAt(Math.max(0, x0 + x))].c;
            for (let i = 0; i < 2; i++) if (x0 + x + i >= 0 && x0 + x + i < W) g.p(x0 + x + i, by, c[2]);
          }
          // the names on one line just over the tallest place
          const lab = pl.name.toUpperCase(), w = V6.font.measure(lab, { size: 'small' });
          const lx = Math.max(1, Math.min(W - w - 1, pl.cx - (w >> 1))), ly = by - 31;
          if (ly >= LY.top) {
            // a muted name at night; by day and at dusk a lighter fill, or it sinks into the sky's value
            V6.font.draw(g, lab, lx, ly, sky === 'night' ? A.plum[5] : A.plum[6], { size: 'small', outline: A.ink });
            LY.quiet.push([lx - 4, ly - 4, w + 8, 13]);   // no star beside a name
          }
        });
        return g;
      }
      function drawRuler(g) {
        const ax = LY.ax, ry = LY.rulerY, tick = col(A.plum[5]), lab = A.plum[6], nowC = col(A.flame[3]);
        const W = LY.CW, sm = { size: 'small' };
        const xn = ax.X(D.NOW);
        const nowW = V6.font.measure('NOW', sm), nowX = Math.min(W - nowW - 1, xn - nowW - 2);
        // the labels first: 2014, then the years that fit without touching
        // labels keep 8 px of soil between them so the years never run together
        const used = [[nowX - 8, nowX + nowW + 8]], placed = [], late = [];
        for (let yr = YM + 1; yr <= Math.floor(D.NOW); yr++) late.push(yr);
        for (const yr of [Y0, YM].concat(late, [2020, 2018, 2022, 2016, 2024, 2019, 2017, 2021, 2023, 2015])) {
          if (yr > D.NOW) continue;
          const t = String(yr), w = V6.font.measure(t, sm), x = ax.X(yr) + 2;
          if (x + w > W - 1 || used.some(u => x < u[1] && x + w > u[0])) continue;
          used.push([x - 8, x + w + 8]); placed.push([t, x, w]);
        }
        // each label has its tick 2 px to its left; a year without a label gets a
        // tick (half years a dot, where the scale is wide) only where it stands 3 px
        // clear of every label, so no tick reads as a quote mark beside a year (the
        // dotted year lines in the rock mark every year anyway)
        const marks = placed.map(p => [p[1], p[2]]).concat([[nowX, nowW]]);
        const clear = x => marks.every(([lx, lw]) => x < lx - 4 || x > lx + lw + 2);
        for (const [t] of placed) g.r(ax.X(+t), ry, 1, 2, tick);
        for (let yr = Y0; yr <= Math.floor(D.NOW); yr++) {
          const x = ax.X(yr);
          if (!placed.some(p => +p[0] === yr) && clear(x)) g.r(x, ry, 1, 2, tick);
        }
        if (ax.sl >= 50) for (let yr = YM + 0.5; yr < D.NOW; yr += 1) { const x = ax.X(yr); if (clear(x)) g.p(x, ry, tick); }
        g.r(xn, ry, 1, K.ruler, nowC);
        for (const [t, x] of placed) V6.font.draw(g, t, x, ry + 1, lab, sm);
        V6.font.draw(g, 'NOW', nowX, ry + 1, A.flame[4], sm);
        LY.rulerLabels = placed.map(p => [p[1], p[2]]).concat([[nowX, nowW]]);
      }
      /* a layer of rock: base, light sediment streaks, pebbles lit from the
         upper left with their shadow, a few stones, the years as a faint
         dotted line, a seam on top that wanders a pixel (strata are never
         ruled); nothing touches the outline of what lies in it */
      function drawRock(g, b, above) {
        const [Dk, B, Li] = rockCols(b.rock), W = LY.CW;
        const y0 = b.y, h = b.h;
        g.r(0, y0, W, h, B);
        const R = V6.rng(911 + b.bi * 131);
        const inner = Math.max(1, h - 3);
        for (let i = 0, n = Math.round(W * h / 230); i < n; i++) {
          const x = Math.floor(R() * W), yy = y0 + 2 + Math.floor(R() * inner), l = 3 + Math.floor(R() * 7);
          g.r(x, yy, l, 1, Li);
        }
        for (let i = 0, n = Math.round(W * h / 120); i < n; i++) {
          const x = Math.floor(R() * (W - 2)), yy = y0 + 2 + Math.floor(R() * Math.max(1, h - 4));
          g.r(x, yy, 2, 1, Li); g.p(x + 1, yy + 1, Dk);
        }
        for (let i = 0, n = Math.round(W * h / 1600); i < n; i++) {
          const x = Math.floor(R() * (W - 5)), yy = y0 + 2 + Math.floor(R() * Math.max(1, h - 5));
          g.r(x + 1, yy, 2, 1, Li); g.r(x, yy + 1, 4, 1, B); g.p(x, yy + 1, Li); g.p(x + 3, yy + 1, Dk); g.r(x + 1, yy + 2, 2, 1, Dk);
        }
        for (let yr = Y0 + 1; yr <= Math.floor(D.NOW); yr++) {
          const x = LY.ax.X(yr);
          for (let yy = y0 + 3; yy < y0 + h - 1; yy += 3) g.p(x, yy, Dk);
        }
        // clear around what lies in this layer
        for (const it of b.its) {
          const x0 = it.gem ? it.x - (LY.gw >> 1) - 1 : it.a - 1, x1 = it.gem ? it.x + (LY.gw >> 1) + 1 : it.b + 1;
          const t0 = it.gem ? it.y - GEM[LY.gs].length : it.y - 4;
          g.r(x0, t0, x1 - x0 + 1, it.y + 1 - t0 + 1, B);
        }
        // the seam
        let off = 0, run = 0;
        for (let x = 0; x < W; x++) {
          if (run-- <= 0) { off = R() < 0.35 ? 1 : 0; run = 5 + Math.floor(R() * 16); }
          if (off) g.p(x, y0, above);
          g.p(x, y0 + off, Dk);
        }
      }

      /* the deep ground under the record: older strata, darker and calmer the
         deeper they lie and thicker as they go down (the ground of Dig Dug and
         SteamWorld Dig darkens with depth; 03 notes: large areas hold still).
         They keep the slate and plum alternation one ramp step down; their
         seams bend a pixel or two over long runs (a pixel curve: long steps at
         the crests, short ones between); a few sediment streaks and flattened
         pebbles are all the texture they carry. Nothing in them is an entry and
         nothing in them moves, so the variation window may cover them. */
      function drawDeep(g) {
        const W = LY.CW, H = LY.CH, y0 = LY.bedY;
        if (y0 >= H) return;
        const S = A.slate, P = A.plum, N = A.ladder.night;
        // [base, streak, seam] from the top down, warm and cool by turns, each a
        // little darker (OKLab L 0.32, 0.29, 0.27, 0.25, then 0.18 at the bottom)
        const T = [[A.hair[1], P[2], P[1]], [N[5], N[6], S[1]], [A.wood[0], A.hair[1], P[1]], [S[1], N[5], S[0]], [P[0], P[1], S[0]]].map(r => r.map(c => col(c)));
        const R = V6.rng(4243);
        const Ls = [];
        for (let k = 0, d = y0, th = 8; k < T.length; k++, d += th, th = Math.round(th * 1.5)) {
          Ls.push({ d, a: k === 0 ? 0 : k === 1 ? 1 : 2, l: 110 + Math.floor(R() * 70), ph: R() * 6.283 });
        }
        const n = Ls.length;
        const top = (k, x) => (k >= n ? H : Math.round(Ls[k].d + Ls[k].a * Math.sin((x * 6.283) / Ls[k].l + Ls[k].ph)));
        for (let x = 0; x < W; x++) {
          for (let k = 0; k < n; k++) {
            const a = Math.max(y0, top(k, x));
            if (a >= H) break;
            const b = Math.min(H, Math.max(a, top(k + 1, x)));
            g.r(x, a, 1, b - a, T[k][0]);
            if (k) g.p(x, a, T[k][2]);
          }
        }
        // the record's last seam: it wanders a pixel, as the layers above do
        const above = col(rockCols(LY.bands[LY.bands.length - 1].rock)[1]);
        for (let x = 0, off = 0, run = 0; x < W; x++) {
          if (run-- <= 0) { off = R() < 0.35 ? 1 : 0; run = 5 + Math.floor(R() * 16); }
          if (off) g.p(x, y0, above);
          g.p(x, y0 + off, T[0][2]);
        }
        // streaks and flattened pebbles, sparser with depth, each wholly inside its layer
        const inside = (k, x, y) => y > top(k, x) + 1 && y < Math.min(H, top(k + 1, x)) - 1;
        for (let k = 0; k < n; k++) {
          const a = Math.max(y0, Ls[k].d), b = Math.min(H, k + 1 < n ? Ls[k + 1].d : H);
          if (a >= H || b - a < 4) continue;
          const area = W * (b - a), [base, streak, dark] = T[k];
          // bedding: broken laminae parallel to the layer's top, one in a layer of
          // 12 rows or more, two from 20 (dashes of 6 to 21 px, gaps of 3 to 12)
          const lam = b - a >= 20 ? [0.38, 0.7] : b - a >= 12 ? [0.5] : [];
          for (const f of lam) {
            const off = Math.round((b - a) * f);
            for (let x = Math.floor(R() * 8); x < W;) {
              const l = 6 + Math.floor(R() * 16);
              for (let i = x; i < Math.min(W, x + l); i++) { const y = top(k, i) + off; if (inside(k, i, y)) g.p(i, y, streak); }
              x += l + 3 + Math.floor(R() * 10);
            }
          }
          for (let i = 0, m = Math.round(area / (480 + 260 * k)); i < m; i++) {
            const x = Math.floor(R() * (W - 9)), y = a + 1 + Math.floor(R() * (b - a - 2)), l = 3 + Math.floor(R() * 7);
            if (inside(k, x, y) && inside(k, x + l - 1, y)) g.r(x, y, l, 1, streak);
          }
          for (let i = 0, m = Math.round(area / (2600 + 1400 * k)); i < m; i++) {
            const w = 5 + Math.floor(R() * 4), x = Math.floor(R() * (W - w)), y = a + 1 + Math.floor(R() * Math.max(1, b - a - 4));
            if (!inside(k, x, y) || !inside(k, x + w - 1, y + 2)) continue;
            g.r(x + 1, y, w - 2, 1, streak); g.p(x, y + 1, streak); g.r(x + 1, y + 1, w - 2, 1, base);
            g.p(x + w - 1, y + 1, dark); g.r(x + 1, y + 2, w - 2, 1, dark);
          }
        }
      }

      /* ------------------------------------------------- hover and focus */
      function enter(it) {
        st.hover = it;
        // the camera follows the keyboard only: content never slides under the pointer
        if (LY && (LY.pan || LY.vpan) && it.btn.matches(':focus-visible')) reveal(it);
        if (st.seq) return;
        L.lookAt(it.cx, it.lookY);
      }
      function leave(it) {
        if (st.hover === it) { st.hover = null; if (!st.seq) L.lookAt(null); }
      }
      /** keep a focused entry on screen (phones) */
      function reveal(it) {
        if (!LY || (!LY.pan && !LY.vpan)) return;
        const vw = LY.Wv, m = 10;
        if (LY.pan) {
          if (it.box.x - st.camT < m) st.camT = Math.max(0, it.box.x - m);
          else if (it.box.x + it.box.w - st.camT > vw - m) st.camT = Math.min(st.camMax, it.box.x + it.box.w - vw + m);
        }
        if (LY.vpan) {
          const vt = LY.sf.top + 4, vb = LY.H - LY.sf.bottom - 4;
          if (it.box.y - st.camYT < vt) st.camYT = Math.max(0, it.box.y - vt);
          else if (it.box.y + it.box.h - st.camYT > vb) st.camYT = Math.min(LY.vmax, it.box.y + it.box.h - vb);
        }
        if (!V6.motion) { st.cam = st.camT; st.camY = st.camYT; st.camShown = Math.round(st.cam); st.camYShown = Math.round(st.camY); place(); }
      }

      /* --------------------------------------------------------- the dig */
      /* where the blade goes in (on the gem, or on the vein where it is nearest
         him) and where he stands for it: within reach of the blade, 7 px in
         front of him, he digs where he is, or only turns round */
      function digPlan(it) {
        const ahead = L.x + L.facing * 7, behind = L.x - L.facing * 7;
        const reach = x => (it.gem ? Math.abs(it.cx - x) <= 2 : x >= it.a + 3 && x <= it.b - 3);
        if (reach(ahead)) return { digX: it.gem ? it.cx : ahead, facing: L.facing, standX: L.x };
        if (reach(behind)) return { digX: it.gem ? it.cx : behind, facing: -L.facing, standX: L.x };
        const digX = it.gem ? it.cx : Math.max(it.a + 3, Math.min(it.b - 3, L.x));
        const facing = digX > L.x ? 1 : digX < L.x ? -1 : L.facing;
        return { digX, facing, standX: Math.max(4, Math.min(LY.CW - 4, digX - facing * 7)) };
      }
      /* a finger has no hover and covers three rows (they are 8 to 16 CSS px apart): its first tap names
         what it is nearest to and the second one opens it, as on the shelf and on the journeys. What the
         browser says about a finger's coming and going is kept from the buttons, or a neighbor would light first */
      let finger = false, held = null;
      doc.addEventListener('pointerdown', ev => { finger = ev.pointerType === 'touch' || ev.pointerType === 'pen'; if (held && (!ev.target.closest || !ev.target.closest('.st-hot'))) hold(null); }, true);
      for (const k of ['pointerenter', 'pointerleave']) layer.addEventListener(k, ev => {
        if (ev.isTrusted && (ev.pointerType === 'touch' || ev.pointerType === 'pen') && ev.target !== layer) ev.stopPropagation();
      }, true);
      function hold(it) {
        if (held && held !== it) held.btn.dispatchEvent(new Event('pointerleave'));
        held = it;
        layer.classList.toggle('st-held', !!it);
        if (it) it.btn.dispatchEvent(new Event('pointerenter'));
      }
      function nearest(it, ev) {
        let best = it, bd = 1e9;
        for (const q of items) {
          const r = q.btn.getBoundingClientRect(), d = Math.hypot(Math.max(0, r.left - ev.clientX, ev.clientX - r.right), ev.clientY - (r.top + r.bottom) / 2);
          if (d < bd) { bd = d; best = q; }
        }
        return best;
      }
      function press(it, ev) {
        if (finger && ev && ev.detail > 0) {
          it = nearest(it, ev);
          const digging = st.seq && st.seq.it === it, first = held !== it;
          it.px = ev.clientX;
          if (!digging) hold(it);
          it.btn.focus({ preventScroll: true });
          if (first && !digging) { if (st.seq) cancel(); V6.ui.say(it.e.t + ', ' + it.e.when + '. ' + AGAIN + '.'); return; }
          hold(null);
        }
        activate(it);
      }
      function activate(it) {
        if (!LY) return;
        if (st.seq && st.seq.it === it) { finish2(); return; }   // a second press skips to the card
        if (st.seq) cancel();
        V6.hot.state(it.key).visited = true;
        st.visited[it.e.i] = true;
        const { digX, facing, standX } = digPlan(it);
        st.seq = { it, digX, facing, standX, phase: 'walk', t: 0 };
        L.lookAt(null);
        if (!V6.motion) { finish2(); return; }
        const dist = Math.abs(standX - L.x);
        const speed = Math.max(K.walk.base * 1.6, Math.min(K.walk.top, dist / (K.walk.max * 0.85)));
        if (dist < 1) { L.x = standX; startDig(); }
        else L.walkTo(standX, { speed, onArrive: () => { if (st.seq && st.seq.it === it) startDig(); } });
      }
      function startDig() {
        const q = st.seq; if (!q) return;
        L.facing = q.facing;
        L.set('dig', { loop: false, then: 'idle' });
        q.phase = 'dig'; q.t = 0;
      }
      /** the walk and the dig are skipped: he is there, the hole is dug, the card opens */
      function finish2() {
        const q = st.seq; if (!q) return;
        L.stop();
        L.x = q.standX; L.facing = q.facing;
        dug(q.digX, q.facing);
        openCard(q.it);
      }
      function cancel() {
        if (!st.seq) return;
        st.seq = null;
        L.stop();
        st.leoYr = LY ? LY.ax.inv(L.x) : st.leoYr;
      }
      /* the dug spot stays (02 T20): a hole, and the mound on the side the dirt went */
      function dug(x, side) {
        const yr = LY.ax.inv(x);
        if (!st.pits.some(p => Math.abs(LY.ax.Xf(p.yr) - x) < 7)) st.pits.push({ yr, side: side < 0 ? -1 : 1 });
        if (st.pits.length > 30) st.pits.shift();
      }
      function openCard(it) {
        st.seq = null;
        st.leoYr = LY.ax.inv(L.x);
        st.card = it.e.i;
        const sel = st.sel && st.sel === it.band ? st.sel : null;
        V6.ui.card.open(it.e.i, { list: timeList(sel) });
      }
      /* the dirt: a puff of the surface where the blade goes in, then the
         load leaving the blade on the toss (leo.js 'dig' frame 3 lifts it
         forward to chest height) in an arc that lands beyond the hole, where it
         rests a moment and becomes the mound. Clods of 1, 2 and 2 x 2 px (lit
         on top) in the surface's own colours (snow, sand, paving) and the
         soil's, under gravity, in whole pixels; nothing while motion is off. */
      const DN = 48;
      const DIRT = { n: 0, x: new Float32Array(DN), y: new Float32Array(DN), vx: new Float32Array(DN), vy: new Float32Array(DN), age: new Float32Array(DN), life: new Float32Array(DN), c: new Uint32Array(DN), c2: new Uint32Array(DN), w: new Uint8Array(DN) };
      function surfaceAt(x) {
        let key = LY.places[0].key;
        for (const p of LY.places) if (x >= p.span[0]) key = p.key;
        return surfaceCols(key, V6.sky).map(c => col(c));
      }
      function throwDirt(x, y, o) {
        if (!V6.motion) return;
        const [vx0, vx1] = o.vx, [vy0, vy1] = o.vy;
        for (let k = 0; k < o.n && DIRT.n < DN; k++) {
          const i = DIRT.n++, c = o.cs[k % o.cs.length];
          DIRT.x[i] = x + Math.round(Math.random() * 2 - 1); DIRT.y[i] = y;
          DIRT.vx[i] = vx0 + Math.random() * (vx1 - vx0); DIRT.vy[i] = vy0 + Math.random() * (vy1 - vy0);
          DIRT.age[i] = 0; DIRT.life[i] = 1.5;
          DIRT.c[i] = c[0]; DIRT.c2[i] = c[1]; DIRT.w[i] = k % 4 === 0 ? 3 : k % 2 ? 2 : 1;
        }
      }
      function dirtStep(g, dt) {
        const gy = LY.backY;               // it comes down where the mound rises
        for (let i = 0; i < DIRT.n; i++) {
          DIRT.age[i] += dt;
          if (DIRT.vy[i] !== 0 || DIRT.vx[i] !== 0) {
            DIRT.vy[i] += 210 * dt;
            DIRT.x[i] += DIRT.vx[i] * dt; DIRT.y[i] += DIRT.vy[i] * dt;
            // it lands on the surface and rests there a moment
            if (DIRT.vy[i] > 0 && DIRT.y[i] >= gy - (DIRT.w[i] > 2 ? 1 : 0)) {
              DIRT.y[i] = gy - (DIRT.w[i] > 2 ? 1 : 0); DIRT.vx[i] = 0; DIRT.vy[i] = 0; DIRT.life[i] = DIRT.age[i] + 0.3 + Math.random() * 0.25;
            }
          }
          if (DIRT.age[i] > DIRT.life[i]) {
            const j = --DIRT.n;
            DIRT.x[i] = DIRT.x[j]; DIRT.y[i] = DIRT.y[j]; DIRT.vx[i] = DIRT.vx[j]; DIRT.vy[i] = DIRT.vy[j];
            DIRT.age[i] = DIRT.age[j]; DIRT.life[i] = DIRT.life[j]; DIRT.c[i] = DIRT.c[j]; DIRT.c2[i] = DIRT.c2[j]; DIRT.w[i] = DIRT.w[j];
            i--; continue;
          }
          const x = Math.round(DIRT.x[i]), y = Math.round(DIRT.y[i]), c = DIRT.c[i], w = DIRT.w[i];
          g.p(x, y, c);
          if (w > 1) g.p(x + 1, y, w > 2 ? c : DIRT.c2[i]);
          if (w > 2) { g.p(x, y + 1, DIRT.c2[i]); g.p(x + 1, y + 1, DIRT.c2[i]); }
        }
      }

      /* ---------------------------------------------------------- drawing */
      const put = (g, x, y, c) => { x += g.ox; y += g.oy; if (x >= g.cx0 && y >= g.cy0 && x < g.cx1 && y < g.cy1) g.buf[y * g.W + x] = c; };
      function drawPits(g) {
        const by = LY.backY, hole = col(A.wood[0]), hole2 = col(A.plum[0]), mound = col(A.wood[2]), lit = col(A.wood[3]), low = col(A.wood[1]);
        const pit = x => { g.r(x - 2, by, 5, 1, hole); g.r(x - 2, by + 1, 5, 1, hole2); };
        for (const p of st.pits) {
          const x = Math.round(LY.ax.Xf(p.yr)), s = p.side;
          pit(x);
          // the mound, lit from the upper left whichever side it is on: its foot
          // is on the back edge, 2 rows above his, so he passes in front of it
          const m0 = s > 0 ? x + 3 : x - 7;
          g.r(m0, by, 5, 1, mound); g.r(m0 + 1, by - 1, 3, 1, mound); g.r(m0 + 1, by - 2, 2, 1, lit);
          g.p(m0, by, lit); g.p(m0 + 1, by - 1, lit); g.p(m0 + 4, by, low); g.p(m0 + 3, by - 1, low);
        }
        // the hole of the dig in progress opens as the blade levers up
        const q = st.seq;
        if (q && q.phase === 'dig' && !q.toss && q.t >= K.dig.lever) pit(q.digX);
      }
      function drawItem(g, it, t, dt, forceLit) {
        const S = V6.hot.state(it.key);
        const lit = forceLit || S.lit || (st.seq && st.seq.it === it);
        if (it.gem) {
          const s = gemSprite(it.size, it.band, !!st.visited[it.e.i]);
          const pop = st.pops[it.e.i];
          if (pop !== undefined && V6.motion) {
            const b = V6.hot.bounce(pop, 8);
            if (lit) V6.hot.ring(g, V6.hot.squashed(s, b.dw, b.dh), it.x, it.y + b.dy, t);
            g.spr(V6.hot.squashed(s, b.dw, b.dh), it.x, it.y + b.dy);
            return;
          }
          const fresh = !lit && !S.visited && !st.visited[it.e.i] && revealAge(it) === null && !S.down;
          // a layer dimmed by the topic filter keeps still: no glint there
          const f = fresh && !levelOf(it.band) ? glintFrame(t, it.seed, st.glintSeeds) : -1;
          if (f >= 0 && f < 4) { g.spr(sweepSprite(s, f), it.x, it.y); return; }
          const r = V6.hot.object(g, s, it.x, it.y, t, { key: it.key, glint: false, lit: lit, reveal: revealAge(it) });
          if (f >= 4) {
            const T = A.topic[it.band], x0 = it.x - (r.s.W >> 1) + 1, y0 = r.y - r.s.H + 2, w = col(A.white);
            put(g, x0, y0, w);
            if (f === 4) { const pc = col(T[3]); put(g, x0 - 1, y0, pc); put(g, x0 + 1, y0, pc); put(g, x0, y0 - 1, pc); put(g, x0, y0 + 1, pc); }
          }
          return;
        }
        const r = V6.hot.object(g, it.sprite, it.x, it.y, t, { key: it.key, glint: false, lit: lit });
        const yb = r.y;
        // a sweep along the vein when it is dug up
        const sh = st.shines[it.e.i];
        if (sh !== undefined && V6.motion) {
          const f = Math.floor(sh / K.shine);
          if (f < 4) V6.hot.shine(g, r.s, it.x, yb, t, it.seed, { frame: f });
        } else if (it.ongoing && V6.motion && !lit && !levelOf(it.band)) drift(g, it, yb, t);
      }
      /* the drift: a pulse one step brighter from the root to the tip, then a
         rest. It steps a whole pixel on a fixed clock of two frames, so it
         crawls evenly instead of hitching against the frame rate. */
      function drift(g, it, yb, t) {
        const T = A.topic[it.band], len = it.b - it.a + 1, dur = len * K.drift.step, per = dur + it.rest;
        const u = (t + it.phase) % per;
        if (u < dur) {
          const head = it.a + Math.floor(u / K.drift.step), pale = col(T[3]), light = col(T[2]);
          for (let k = 0; k < K.drift.len; k++) {
            const x = head - k;
            if (x <= it.a + 1 || x >= it.b - 3) continue;
            put(g, x, yb - 2, pale); put(g, x, yb - 1, light);
          }
        } else if (u < dur + K.drift.flash) {
          const w = col(A.white), pale = col(T[3]);
          put(g, it.b - 2, yb - 2, w); put(g, it.b - 2, yb - 1, w); put(g, it.b - 3, yb - 2, pale); put(g, it.b - 3, yb - 1, pale);
        }
      }
      function revealAge(it) {
        if (st.revealAt === null || !it.gem || !V6.motion) return null;
        const a = V6.t - st.revealAt - it.revealK * K.reveal.step;
        return a >= 0 && a < 0.32 ? a : (a < 0 ? -1 : null);
      }
      /* dither the layers that are not chosen: 25 % then 50 % of ink (Bayer),
         and back the same way; levels in quarters (0, 1, 2) */
      function levelOf(key) {
        const a = st.dimFromL[key] || 0, b = st.dimToL[key] || 0;
        return a === b || st.dimAge >= K.dim ? b : 1;
      }
      function dimBands(g, camY) {
        const ink = col(A.ink), W = g.W, buf = g.buf;
        LY.bands.forEach(b => {
          const lvl = levelOf(b.key);
          if (!lvl) return;
          const y0 = Math.max(0, b.y + 1 - camY), y1 = Math.min(g.H, b.y + b.h - 1 - camY);
          for (let y = y0; y < y1; y++) {
            const row = y * W, br = (y & 3) << 2;
            if (lvl >= 2) { for (let x = (y & 1); x < W; x += 2) buf[row + x] = ink; }
            else for (let x = 0; x < W; x++) if (V6.BAYER[(x & 3) | br] < 4) buf[row + x] = ink;
          }
        });
      }
      function drawLeo(g, t, dt) {
        L.update(dt, t);
        if (L.action !== 'dig') {
          const s = shovelSprite(), hd = L.head(), bob = hd.y - (L.y - 35);
          g.spr(s, L.x, L.y + Math.max(0, Math.min(1, bob)), { flip: L.facing < 0 });
        }
        L.draw(g);
        // the blade goes into the ground: the surface in front of the hole covers its tip
        const q = st.seq;
        if (q && q.phase === 'dig' && L.action === 'dig' && q.t >= K.dig.thrust && q.t < K.dig.lever) {
          const f = q.facing, x0 = f > 0 ? L.x + 6 : L.x - 10;
          for (let y = LY.backY + 1; y < LY.groundY; y++) for (let x = x0; x < x0 + 5; x++) if (x >= 0 && x < BG.W) g.p(x, y, BG.buf[y * BG.W + x]);
        }
        // breath in the cold (03 T15): idle, in snow country
        if (V6.motion && !L.busy && L.action === 'idle') {
          st.breathAt -= dt;
          if (st.breathAt <= 0) {
            st.breathAt = K.breath[0] + Math.random() * (K.breath[1] - K.breath[0]);
            const yr = LY.ax.inv(L.x);
            if (yr < 2019 || yr >= 2025) { const hd = L.head(); V6.fx.breath(hd.x + L.facing * 5, hd.y + 11, { dir: L.facing, t }); }
          }
        }
      }
      /* phones: an arrow in the ruler at whichever end has more ground to drag
         in (spark: you can act here), on its own patch of soil. A stage too
         short for every layer gets the same for up and down: a small plate at
         the bottom right, above the safe line, with the arrow (the small font
         has no vertical arrows, so they are drawn here, in its 5 px style) */
      const VARROW = ['..c..', '..c..', 'c.c.c', '.ccc.', '..c..'];
      function panHints(g) {
        if (LY.vpan) {
          const cy = st.camYShown, x = LY.Wv - 11, ink = col(A.ui.outline), face = col(A.ui.panel), c = col(A.cream);
          let y = LY.H - LY.sf.bottom - 10;
          for (const dir of [1, -1]) {
            if (dir > 0 ? cy >= LY.vmax : cy <= 0) continue;
            g.r(x + 1, y, 7, 9, ink); g.r(x, y + 1, 9, 7, ink); g.r(x + 1, y + 1, 7, 7, face);
            for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (VARROW[dir > 0 ? j : 4 - j][i] === 'c') g.p(x + 2 + i, y + 2 + j, c);
            y -= 10;
          }
        }
        if (!LY.pan) return;
        const y = LY.rulerY - st.camYShown, soil = col(A.wood[0]), cam = st.camShown, labs = LY.rulerLabels || [];
        // the patch swallows any year it would cut in half
        if (cam > 0) {
          let w = 9;
          for (const [x, lw] of labs) { const sx = x - cam; if (sx < w && sx + lw >= 0) w = Math.max(w, sx + lw + 2); }
          g.r(0, y + 1, w, K.ruler - 1, soil); V6.font.draw(g, '←', 2, y + 1, A.cream, { size: 'small' });
        }
        if (cam < st.camMax) {
          let x0 = LY.Wv - 9;
          for (const [x, lw] of labs) { const sx = x - cam; if (sx + lw > x0 && sx <= LY.Wv) x0 = Math.min(x0, sx - 2); }
          g.r(x0, y + 1, LY.Wv - x0, K.ruler - 1, soil); V6.font.draw(g, '→', LY.Wv - 7, y + 1, A.cream, { size: 'small' });
        }
      }

      /* --------------------------------------------------------- the frame */
      function frame(g, t, dt) {
        if (!LY || LY.W !== g.W || LY.H !== g.H) relayout();
        const sky = V6.sky;
        const key = LY.id + '|' + sky;
        if (st.keyBg !== key) { BG = buildBg(sky); st.keyBg = key; }
        /* the camera (phones, tiny stages): eased toward its target, whole pixels */
        if (LY.pan || LY.vpan) {
          if (LY.pan && st.seq && L.busy) {
            const m = 40;
            if (L.x - st.camT < m) st.camT = Math.max(0, L.x - m);
            if (L.x - st.camT > LY.Wv - m) st.camT = Math.min(st.camMax, L.x - LY.Wv + m);
          }
          st.cam = V6.motion ? V6.approach(st.cam, st.camT, K.cam, dt) : st.camT;
          if (Math.abs(st.cam - st.camT) < 0.4) st.cam = st.camT;
          st.camY = V6.motion ? V6.approach(st.camY, st.camYT, K.cam, dt) : st.camYT;
          if (Math.abs(st.camY - st.camYT) < 0.4) st.camY = st.camYT;
          const c = Math.round(st.cam), cy = Math.round(st.camY);
          if (c !== st.camShown || cy !== st.camYShown) { st.camShown = c; st.camYShown = cy; place(); }
        }
        const cam = st.camShown, camY = st.camYShown;
        /* background window */
        const W = g.W, H = g.H, bb = BG.buf, gb = g.buf, CW = BG.W;
        for (let y = 0; y < H; y++) { const sy = y + camY; if (sy >= BG.H) break; gb.set(bb.subarray(sy * CW + cam, sy * CW + cam + W), y * W); }
        stars.update(dt, t).draw(g);
        for (const q of LY.quiet) {
          const x0 = Math.max(0, q[0] - cam), x1 = Math.min(W, q[0] + q[2] - cam), y0 = Math.max(0, q[1] - camY), y1 = Math.min(H, q[1] + q[3] - camY);
          for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) gb[y * W + x] = bb[(y + camY) * CW + x + cam];
        }
        // one window of the hall goes dark and comes back now and then (03 T21: every 20 to 40 s)
        if (sky !== 'day' && !V6.fx.blink(t, 77, { ms: [20000, 40000] })) {
          const pg = LY.places[3], dark = PPAL[sky] || (PPAL[sky] = placePal(sky));
          g.r(pg.cx + 12 - cam, LY.backY - 11 - camY, 2, 3, dark.a);
        }
        /* sequences in real time */
        stepSeq(dt);
        if (!!st.seq !== st.digging) { st.digging = !!st.seq; layer.classList.toggle('is-digging', st.digging); }
        for (const k in st.pops) { st.pops[k] += dt; if (st.pops[k] > 1.2) delete st.pops[k]; }
        for (const k in st.shines) { st.shines[k] += dt; if (st.shines[k] > 0.4) delete st.shines[k]; }
        if (st.dimAge < 9) st.dimAge += dt;
        st.glintSeeds.length = 0;
        for (const it of items) {
          if (!it.gem || st.visited[it.e.i]) continue;
          const S = V6.hot.state(it.key);
          if (!S.lit && !S.visited && !levelOf(it.band)) st.glintSeeds.push(it.seed);
        }
        g.push(-cam, -camY);
        drawPits(g);
        let litIt = null;
        for (const it of items) {
          drawItem(g, it, t, dt, false);
          if (V6.hot.state(it.key).lit || (st.seq && st.seq.it === it)) litIt = it;
        }
        g.pop();
        dimBands(g, camY);
        g.push(-cam, -camY);
        // what you point at, dig up or watch pop stays undimmed
        if (litIt && levelOf(litIt.band)) drawItem(g, litIt, t, dt, true);
        for (const k in st.pops) { const it = byIndex[k]; if (it && it !== litIt && levelOf(it.band)) drawItem(g, it, t, dt, false); }
        drawPulse(g);
        drawLeo(g, t, dt);
        V6.fx.pool.update(dt, t).draw(g);
        dirtStep(g, dt);
        V6.hot.particles.update(dt);
        V6.hot.particles.draw(g);
        g.pop();
        panHints(g);
      }
      /* the dig, in seconds from its first frame: the blade goes in (a dust
         ring), a pulse runs down through the rock to what he is after, it pops
         or shines (a sparkle), the dirt is thrown, the card opens */
      function stepSeq(dt) {
        const q = st.seq;
        if (!q || !V6.motion) return;
        if (q.phase === 'walk') { if (!L.busy && Math.abs(L.x - q.standX) < 1 && L.action !== 'walk') startDig(); return; }
        q.t += dt;
        const gy = LY.backY + 1, it = q.it;   // the row the blade goes in at
        if (!q.thrust && q.t >= K.dig.thrust) {
          q.thrust = true;
          const sc = surfaceAt(q.digX);
          q.dirt = [[sc[0], sc[1]], [col(A.wood[3]), col(A.wood[2])], [col(A.wood[2]), col(A.wood[1])], [sc[1], col(A.wood[2])]];
          V6.hot.burst(q.digX, gy, { kind: 'dust', col: A.wood[2] });
          // the surface breaks where the blade goes in
          throwDirt(q.digX, gy - 1, { n: 4, vx: [-14, 14], vy: [-46, -24], cs: [q.dirt[0], q.dirt[3]] });
        }
        if (!q.hit && q.t >= K.dig.hit) {
          q.hit = true; q.hitT = q.t;
          if (it.gem) {
            st.pops[it.e.i] = 0;
            V6.hot.burst(it.x, it.y - GEM[it.size].length - 3, { kind: 'sparkle', col: A.topic[it.band][2] });
          } else {
            st.shines[it.e.i] = 0;
            V6.hot.burst(q.digX, it.y - 3, { kind: 'sparkle', col: A.topic[it.band][2] });
          }
        }
        if (!q.toss && q.t >= K.dig.toss) {
          // the load leaves the blade, raised in front of him, and lands beyond the hole
          q.toss = true;
          const f = q.facing, v = f > 0 ? [18, 46] : [-46, -18];
          throwDirt(L.x + f * 8, L.y - 20, { n: 9, vx: v, vy: [-34, -8], cs: q.dirt || [[col(A.wood[3]), col(A.wood[2])]] });
          dug(q.digX, f);
        }
        if (q.hit && q.t - q.hitT >= (it.gem ? K.pop : K.veinCard)) openCard(it);
      }
      /* the pulse from the blade down to what is dug: a short bright run in
         the topic's pale and light tones, one column wide, over 160 ms */
      function drawPulse(g) {
        const q = st.seq;
        if (!q || q.phase !== 'dig' || !q.thrust || q.t > K.dig.hit + 0.06) return;
        const it = q.it, T = A.topic[it.band], y0 = LY.rulerY + K.ruler, y1 = it.y - (it.gem ? GEM[it.size].length : 4);
        const u = Math.min(1, (q.t - K.dig.thrust) / (K.dig.hit - K.dig.thrust));
        const head = Math.round(y0 + (y1 - y0) * u), pale = col(T[3]), light = col(T[2]);
        for (let y = Math.max(y0, head - 5); y <= head; y++) put(g, q.digX, y, y >= head - 1 ? pale : light);
      }

      /* ------------------------------------------------------ the pointer
         Phones: drag the ground sideways. A drag never activates what it
         started on. The wheel never moves anything here. */
      let dragS = null, dragEnd = -1;
      function sinceDrag() { return performance.now() - dragEnd < 120; }
      layer.addEventListener('pointerdown', ev => {
        if (!LY || (!LY.pan && !LY.vpan) || (ev.button !== undefined && ev.button !== 0)) return;
        if (ev.target && ev.target.closest && ev.target.closest('.st-chip')) return;
        dragS = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, cam: st.camT, camY: st.camYT, moved: false };
      });
      layer.addEventListener('pointermove', ev => {
        if (!dragS || ev.pointerId !== dragS.id) return;
        const dx = LY.pan ? (ev.clientX - dragS.x) / LY.px : 0, dy = LY.vpan ? (ev.clientY - dragS.y) / LY.px : 0;
        if (!dragS.moved && Math.max(Math.abs(dx), Math.abs(dy)) > 3) {
          dragS.moved = true; hold(null);
          try { layer.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
        }
        if (dragS.moved) {
          st.camT = st.cam = Math.max(0, Math.min(st.camMax, dragS.cam - dx));
          st.camYT = st.camY = Math.max(0, Math.min(LY.vmax, dragS.camY - dy));
        }
      });
      const endDrag = ev => {
        if (!dragS || (ev && ev.pointerId !== dragS.id)) return;
        if (dragS.moved) dragEnd = performance.now();
        dragS = null;
      };
      layer.addEventListener('pointerup', endDrag);
      layer.addEventListener('pointercancel', endDrag);
      layer.addEventListener('lostpointercapture', endDrag);

      /* -------------------------------------------------------- the keys
         Tab goes layer by layer, each by time. Arrows: left and right step
         through a layer by time, up and down move to the next layer at the
         nearest time; Home and End go to a layer's first and last. Esc stops
         a dig. */
      function bandOrder(key) { return items.filter(it => it.band === key); }
      function keyHandler(ev) {
        if (ev.key === 'Escape' && st.seq) { cancel(); return true; }
        const el = doc.activeElement;
        if (!el || !layer.contains(el)) return false;
        const keys = D.topics.map(tp => tp.key);
        const isChip = el.classList.contains('st-chip');
        const it = isChip ? null : items.find(q => q.btn === el);
        const bk = isChip ? el.id.replace('st-chip-', '') : it && it.band;
        if (!bk) return false;
        const row = bandOrder(bk), bi = keys.indexOf(bk);
        let to = null;
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
          if (isChip) { if (ev.key === 'ArrowRight' && row.length) to = row[0].btn; }
          else {
            const sorted = row.slice().sort((p, q) => p.box.x - q.box.x || byTime(p.e, q.e));
            const k = sorted.indexOf(it) + (ev.key === 'ArrowRight' ? 1 : -1);
            if (k >= 0 && k < sorted.length) to = sorted[k].btn; else if (k < 0) to = chips[bk];
          }
        } else if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
          const nb = keys[bi + (ev.key === 'ArrowDown' ? 1 : -1)];
          if (nb) {
            if (isChip) to = chips[nb];
            else {
              const x = it.box.x + it.box.w / 2;
              let best = null, bd = 1e9;
              for (const q of bandOrder(nb)) { const d = Math.abs(q.box.x + q.box.w / 2 - x); if (d < bd) { bd = d; best = q; } }
              to = best ? best.btn : chips[nb];
            }
          }
        } else if (ev.key === 'Home' && !isChip) { if (row.length) to = row.slice().sort((p, q) => p.box.x - q.box.x)[0].btn; }
        else if (ev.key === 'End' && !isChip) { if (row.length) to = row.slice().sort((p, q) => q.box.x - p.box.x)[0].btn; }
        else return false;
        if (to) to.focus();
        return true;
      }

      /* ----------------------------------------------------- routes */
      function setSel(sel, snap) {
        if (sel === st.sel && !snap) return;
        const instant = snap || !V6.motion;
        D.topics.forEach(tp => {
          const to = sel && sel !== tp.key ? 2 : 0;
          st.dimFromL[tp.key] = instant ? to : (st.dimToL[tp.key] || 0);
          st.dimToL[tp.key] = to;
          chips[tp.key].setAttribute('aria-pressed', String(sel === tp.key));
          groups[tp.key].classList.toggle('is-dim', !!sel && sel !== tp.key);
        });
        st.sel = sel;
        st.dimAge = instant ? 9 : 0;
      }
      function snapTo(i) {
        const it = byIndex[i];
        if (!it || !LY) return;
        st.visited[i] = true; V6.hot.state(it.key).visited = true;
        const { digX, facing, standX } = digPlan(it);
        L.stop();
        L.x = standX; L.facing = facing;
        st.leoYr = LY.ax.inv(L.x);
        dug(digX, facing);
        if (LY.pan) { st.camT = Math.max(0, Math.min(st.camMax, L.x - (LY.Wv >> 1))); st.cam = st.camT; st.camShown = Math.round(st.cam); place(); }
        if (LY.vpan) { reveal(it); st.camY = st.camYT; st.camYShown = Math.round(st.camY); place(); }
      }

      const inst = {
        show(view, params, info) {
          params = params || {};
          if (info && info.enter) {
            relayout();
            setSel(params.topic || null, true);
            if (!st.revealed && V6.motion) {
              st.revealed = true;
              const gems = items.filter(it => it.gem).sort((p, q) => p.x - q.x);
              gems.forEach((it, k) => { it.revealK = k; });
              st.revealAt = V6.t + K.reveal.delay;
            }
          } else setSel(params.topic || null, false);
          if (byIndex[params.entry]) {   // not for the sound credits: a page, but no find
            const mine = st.card === params.entry;
            if (!mine) { if (st.seq) cancel(); snapTo(params.entry); }
            st.card = params.entry;
          } else st.card = null;
        },
        /** the card's order when the route opens it (a link, Back, Forward): the
            chosen layer by time when the entry is in it, else the whole record by time */
        cardList() {
          const it = byIndex[V6.state ? V6.state.entry : null];
          return timeList(it && st.sel === it.band ? st.sel : null);
        },
        hide() {
          if (st.seq) cancel();
          hold(null);
          st.digging = false; layer.classList.remove('is-digging');
          // a hidden layer fires no pointerleave: let go of whatever was pointed at or focused
          // (V6.ui.release resets the button; hot.js keeps its own hover flag, reset here)
          for (const it of items) {
            const S = V6.hot.state(it.key);
            if (it.btn.v6on && V6.ui.release) V6.ui.release(it.btn);
            S.hover = S.focus = S.lit = S.down = false;
          }
          st.hover = null; L.lookAt(null);
          V6.hot.particles.clear();
          if (V6.fx.pool && V6.fx.pool.clear) V6.fx.pool.clear();
          DIRT.n = 0;
          st.pops = {}; st.shines = {};
          dragS = null;
        },
        frame,
        key: keyHandler,
        resize() { if (!layer.hidden) relayout(); else LY = null; },
        layout: () => LY
      };
      V6.on('safe', () => { if (!layer.hidden && LY) relayout(); });
      // motion turned off in the middle of a dig: it stops where it is (no card the visitor did not wait for)
      V6.on('motion', on => { if (!on && st.seq) cancel(); if (!on) { st.pops = {}; st.shines = {}; DIRT.n = 0; } });
      if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(() => { if (!layer.hidden && LY) place(); });
      return inst;
    }
  });
})();
