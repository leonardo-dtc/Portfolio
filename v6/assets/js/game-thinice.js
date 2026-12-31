'use strict';
/* v6 · game-thinice.js: Thin Ice, mine sweeping on the frozen pond.
   Owner: the Thin Ice builder. Registers V6.games.define('thinice', ...).
   Contract: v6/BUILD.md ("Rules for every part", "Shared look", "Games",
   "The character"); the frame around the game and its api are games.js.

   THE GAME (the genre's rules; the pond, the art and the words are ours)
     The pond is a grid of ice squares and some of them are thin. Test a
     square: it shows how many thin squares touch it, or, with none, it
     opens its neighbours in a ripple. Mark the squares you think are thin
     (evergreen sprigs stuck in the ice). Test a number whose marks are all
     placed and its other neighbours open (chording). Test a thin square and
     the ice cracks: the run is over. Clear every safe square to win. The
     score is the time from the first test, m:ss, lower is better (a lost run
     never counts as a best: the frame skips it when lowerIsBetter is set).
     The first test is always safe and opens an area (its 3 x 3 block holds
     no thin ice), and the board is laid again until a plain solver (single
     numbers, pairs of numbers, the count left) clears it from that opening,
     so no run ends on a forced guess. Measured: 100 boards out of 100
     cleared, a median of 1 try and 0.3 ms, at most 5 tries and 1.9 ms
     (K.solveMs caps it at 40 ms); on 900 raw boards the solver made no
     wrong deduction.
     Boards: 16 x 10 with 25 thin (15.6 %) where it fits at 11 art px a
     square or more (36 CSS px or more on touch screens), else 9 x 9 with 13
     (16.0 %) or 14 x 6 with 13 (15.5 %), whichever has the larger squares: a
     phone on its side is wide and low, and 9 rows there are 22 CSS px each;
     chosen while nothing is tested, so a resize mid-run only
     changes the pitch (10 to 15 art px, 22 for the small ponds). Two layouts:
     Leonardo beside the pond (landscape) or below it (portrait).

   CONTROLS
     mouse     click tests (on release, so sliding off cancels), right-click
               or ctrl-click marks; holding on a number sinks the squares it
               would open, and a number short of marks dips them once
     touch     tap tests, a 400 ms press marks (a sprig grows from the snow
               while you hold), the latching Mark button makes taps mark
     keys      arrows or WASD move the cursor (repeat after 400 ms, then every
               50 ms), Space, Enter or Z test, X, F or C mark
     The hovered square lifts 1 px with a spark (V6.PAL.cream) ring in the
     groove (backed with ink by day, as hot.js does); the keyboard cursor
     adds the shared focus brackets (V6.hot.brackets, gap 1). Leonardo, at
     the pond's edge in the visitor's look, looks at the square under the
     cursor and taps the ice with his stick on every test.

   LOOK
     Untested squares are slabs of ice in the sky's ice ramp with a lit rim
     on the top left, a 2 px front face and corners cut; some carry snow or a
     reflection (six looks). Tested squares drop 1 px, lose the snow and turn
     to clear ice (shadow on the top and left walls). Numbers are the Crease
     body digits (small digits under 10 px), one colour per number with at
     least 4.5:1 on the clear ice in every sky (night 4.7 to 9.3, dusk 4.5
     to 9.0, day 5.6 to 9.0): light by night and dusk, dark by day. The
     board sits in a swept patch with a lumpy snowbank lip, under the far
     bank's pines, and follows the Sky toggle (V6.on('sky')). Marks left:
     three sprigs in a snow mound with the count, on the bank across from
     Leonardo. A lost run shows the hole (dark water, a bright broken rim,
     two ripples and a floating shard), bright cracks running out, the other
     thin ice dark and cracked, and a cross on any wrong mark.

   MOTION (api.calm is motion off: it still plays, with no shake, no held
     frame, no flash, no ripple delay and no puffs; every state snaps)
     a flood opens ring by ring, K.ripple s a ring, each square dropping 1 px
     for one frame, snowy ones throwing a puff; a sprig drops in over two
     40 ms steps with a squash; the ice breaks as impact (a star of cracks,
     held 80 ms), break (water shows, shards and drops fly), spread (cracks
     run out at 160 px/s and stay), rest (the other thin squares show one by
     one, by distance, wrong marks get a cross); a win plants the remaining
     sprigs one by one and sweeps a glint over the cleared ice while he hops.
     One idle glint at a time crosses an untested square every 4 to 7 s.
     Drawing costs 0.04 to 0.16 ms a frame (320 x 200 to 427 x 240).

   ALSO
     def.preview  Leonardo with his stick beside a small pond (4 x 3 and up,
                  from a 52 x 40 box) where squares open, a sprig is planted
                  and two more tests follow; a 7 s loop, a still when motion
                  is off. def.icon: a sprig on a slab of ice (16 x 16).
     test hooks   V6.games.def('thinice')._peek() reads the run and _art
                  holds the sprite builders and the generator, for capture
                  plans only; nothing on the page uses them.

   REFERENCES (looked at live on 2026-11-21; nothing copied, numbers taken)
     Rules and sizes
       Wikipedia, Minesweeper (video game),
         https://en.wikipedia.org/wiki/Minesweeper_(video_game)
         Beginner 8 x 8 or 9 x 9 with 10, Intermediate 16 x 16 with 40, Expert
         30 x 16 with 99; some versions make the first click safe (Vista
         guarantees an opening); chording opens the unflagged neighbours once
         a number's flags match it; a blank square opens its neighbours.
       Minesweepergame.com, How to play, https://minesweepergame.com/strategy.php
         the same levels (densities 12.3 %, 15.6 % and 20.6 %), the first
         click always safe, flags on the right button, chording.
       Simon Tatham, Mines,
         https://www.chiark.greenend.org.uk/~sgtatham/puzzles/doc/mines.html
         left-click on a number clears around it when its flags match;
         cursor keys move, one key uncovers, another flags; "Ensure
         solubility" (on by default): the grid "can be fully deduced
         starting from the initial open space".
       Minesweeper Online, Help, https://minesweeper.online/help
         a long press flags on touch screens.
     Touch, keys and targets
       Android ViewConfiguration (AOSP main), https://android.googlesource.com/
         platform/frameworks/base/+/refs/heads/main/core/java/android/view/ViewConfiguration.java
         DEFAULT_LONG_PRESS_TIMEOUT = 400 ms, TOUCH_SLOP = 8 dp, key repeat
         after 400 ms (DEFAULT_KEY_REPEAT_TIMEOUT_MS) then every 50 ms
         (DEFAULT_KEY_REPEAT_DELAY_MS).
       W3C, Understanding SC 2.5.8 Target Size (Minimum),
         https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
         24 x 24 CSS px (2.5.5, enhanced: 44 x 44); our squares on touch
         screens are at least 36 CSS px (40 on a 390 px phone).
     Pixel ice, water and breaking
       Pedro Medeiros (saint11), Ice, https://saint11.art/img/pixel-tutorials/Ice.gif
         a ramp of snow light, snow shadow, ice glow, ice base, ice shadow,
         deep shadow; find the highlight area, make cracks and brighter
         areas; "snow deposits on horizontally angled surfaces".
       saint11, Water, https://saint11.art/img/pixel-tutorials/Water.gif
         never move water more than 1 px; each small wave one pixel chunk;
         bright bits at corners.
       saint11, Breaking Objects, https://saint11.art/img/pixel-tutorials/Breaking.gif
         impact (the object mostly intact), explosion, pieces (keep one
         original shape), rest; a fast main action with slower secondary
         actions.
       saint11, Shine (REFERENCES.md): the idle glint, a band in 4 x 80 ms.
       ZaPaper, Frozen Lake [LPC], https://opengameart.org/content/frozen-lake-lpc
         a hole in the ice as a jagged dark opening with cracks running out.
       vierbit, Pixel Tree Collection, https://pixeljoint.com/pixelart/123693.htm
         small conifers as stacked tiers lit on the upper left (the sprigs
         and the far bank's pines).
       Estonian World, Driving Estonia's ice roads,
         https://estonianworld.com/life/driving-estonias-ice-roads/
         "The road is marked with juniper branches, which poke up from the
         ice like salt-grown Christmas trees": the marks are sprigs.
     Feel
       Jan Willem Nijman (Vlambeer), The art of screenshake, INDIGO Classes
         2013, https://www.youtube.com/watch?v=AJdEqssNZ-U (write-up:
         https://gamedeveloper.com/design/vlambeer-co-founder-shares-advice-on-building-better-action-games,
         30 small tweaks, a slight shake away from the action): a held
         impact frame, a small shake and permanence, kept for the one big
         moment: 2 px for 220 ms and 80 ms held when the ice breaks; the
         cracks and the open water stay.
       Martin Jonasson and Petri Purho, Juice it or lose it,
         https://www.youtube.com/watch?v=Fy0aCDmgnxg, and its example code
         https://github.com/grapefrukt/juicy-breakout (Settings.as: every
         effect a separate toggle, a 0.7 s tween-in, screen shake power 0.5,
         a freeze in ms): every action answers in the same frame (the
         square sinks while pressed, a puff of snow, a squash), and each
         effect can go: motion off keeps only what carries information. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.games || !V6.games.define || !V6.PAL) return;
  const PAL = V6.PAL, SL = PAL.slate, PL = PAL.plum, TP = PAL.topic, FL = PAL.flame, WD = PAL.wood;
  const LD = PAL.ladder.day;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ------------------------------------------------------------- numbers */
  const K = {
    big: { c: 16, r: 10, n: 25 },          // 15.6 %: Intermediate's 40 in 16 x 16
    small: { c: 9, r: 9, n: 13 },          // 16.0 %
    wide: { c: 14, r: 6, n: 13 },          // 15.5 %: a phone on its side
    pitch: { min: 11, tiny: 10, max: 15, maxSmall: 22 },  // art px per square (body digits need 11; never under 10)
    touchCss: 36,                          // CSS px per square on touch screens (WCAG 24, toward 44)
    longPress: 400, slopCss: 8,            // Android: long press 400 ms, touch slop 8 dp
    repeat: [0.4, 0.05],                   // Android key repeat: 400 ms, then 50 ms
    ripple: 0.03,                          // s per ring of a flood
    pop: 0.05,                             // the frame a square drops before it shows clear
    solveMs: 40,                           // time to look for a board that needs no guess
    glint: [4, 7], glintFrame: 0.08,       // saint11 Shine: 4 x 80 ms, every 4 to 7 s
    plant: 0.04,                           // a sprig drops in two steps of 40 ms
    crack: { speed: 160, rays: [4, 6], len: [0.6, 1.4] },
    freeze: 0.08,                          // the impact frame holds (Nijman's hit pause)
    reveal: [0.3, 0.045],                  // other thin squares: start, s per square of distance
    over: { lost: 1.25, won: 1.0, calm: 0.45 },   // s before the frame's window opens
    shake: [2, 220],                       // px, ms (ignored when motion is off)
    leoSide: 34, leoTall: 44, top: 4, lip: 3, bank: 10
  };

  /* --------------------------------------------------------------- tones
     Per sky, from V6.PAL only. Untested slabs take the sky's ice ramp, the
     snow its snow ramp; clear ice is two steps darker than the slab face. */
  const NUM_LIGHT = [TP.rink[3], TP.build[3], FL[3], TP.music[3], FL[4], TP.research[3], PAL.white, SL[8]];
  const NUM_DARK = [TP.rink[0], TP.build[0], FL[0], TP.music[0], TP.shared[0], TP.research[0], PAL.ink, SL[1]];
  const TONE = {
    night: {
      groove: SL[2], edge: SL[1], side: SL[4], sideLo: SL[3], face: SL[5], hi: SL[6], snow: SL[7], snowHi: SL[8], snowLo: SL[6],
      open: SL[2], openLo: SL[1], openHi: SL[3], water: [SL[0], SL[1], SL[4]],
      crack: SL[2], crackHi: SL[7], nums: NUM_LIGHT, numShadow: SL[1], text: PAL.white, textLine: PAL.ink
    },
    dusk: {
      groove: PL[2], edge: PL[1], side: PL[3], sideLo: PL[3], face: PL[4], hi: PL[5], snow: PL[6], snowHi: PL[7], snowLo: PL[5],
      open: PL[2], openLo: PL[1], openHi: PL[3], water: [PL[0], PL[1], PL[4]],
      crack: PL[2], crackHi: PL[6], nums: NUM_LIGHT, numShadow: PL[1], text: PAL.white, textLine: PAL.ink
    },
    day: {
      groove: LD[3], edge: LD[2], side: SL[7], sideLo: SL[7], face: LD[4], hi: LD[5], snow: LD[5], snowHi: LD[5], snowLo: SL[7],
      open: LD[3], openLo: LD[2], openHi: LD[4], water: [TP.rink[0], TP.rink[1], TP.rink[2]],
      crack: LD[2], crackHi: LD[5], nums: NUM_DARK, numShadow: null, text: PAL.ink, textLine: null
    }
  };
  const skyKey = () => (TONE[V6.sky] ? V6.sky : 'night');
  const skyPal = k => (V6.skyPal ? V6.skyPal(k) : PAL.sky[k] || PAL.sky.night);

  /* ------------------------------------------------------------- sprites
     Everything is built once per pitch and sky and cached. */
  const make = (w, h, fn) => V6.make(w, h, fn);
  const CLEAR = 0;

  /* an untested slab: face with a lit rim at the top left, a 2 px front face
     (1 px when pressed), corners cut; v picks the snow */
  function slab(B, t, v, sunk) {
    return make(B, B, s => {
      const top = sunk ? 1 : 0, sideH = sunk ? 1 : (B >= 10 ? 2 : 1), fh = B - top - sideH;
      s.r(0, top, B, fh, t.face);
      s.hl(1, top, B - 2, t.hi);                       // the lit rim (light from the upper left)
      s.p(0, top + 1, t.hi);
      s.r(0, top + fh, B, sideH, t.side);              // the front face: the slab's thickness
      if (sideH > 1) s.hl(0, B - 1, B, t.sideLo);
      s.p(0, top, CLEAR); s.p(B - 1, top, CLEAR); s.p(0, B - 1, CLEAR); s.p(B - 1, B - 1, CLEAR);
      const P = (x, y, k) => { if (x > 0 && x < B - 1 && y > 0 && y < fh) s.p(x, top + y, k === 'H' ? t.snowHi : k === 'S' ? t.snow : k === 'L' ? t.snowLo : t.hi); };
      /* looks: 0 plain, 1 a reflection, 2 snow in the top left corner, 3 a
         drift on the top right, 4 two flakes, 5 a double reflection */
      if (B < 10) {
        if (v === 2) { P(1, 1, 'H'); P(2, 1, 'S'); P(1, 2, 'L'); }
        else if (v === 3) { P(B - 3, 1, 'S'); P(B - 3, 2, 'L'); }
        else if (v === 1 || v === 5) { P(B - 3, fh - 2, 'G'); P(B - 2, fh - 3, 'G'); }
        return;
      }
      if (v === 2) {        // snow resting in the corner (saint11: snow sits on the flat tops)
        [[1, 1, 'H'], [2, 1, 'H'], [3, 1, 'S'], [1, 2, 'S'], [2, 2, 'S'], [3, 2, 'S'], [4, 2, 'L'], [1, 3, 'L'], [2, 3, 'L']].forEach(q => P(q[0], q[1], q[2]));
      } else if (v === 3) {
        const x0 = B - 7;
        [[x0 + 3, 1, 'H'], [x0 + 4, 1, 'H'], [x0 + 5, 1, 'S'], [x0 + 2, 2, 'S'], [x0 + 3, 2, 'S'], [x0 + 4, 2, 'S'], [x0 + 5, 2, 'S'],
          [x0 + 1, 3, 'L'], [x0 + 2, 3, 'L'], [x0 + 3, 3, 'L'], [x0 + 4, 3, 'L'], [x0 + 5, 3, 'L']].forEach(q => P(q[0], q[1], q[2]));
      } else if (v === 4) {
        P(3, fh - 4, 'H'); P(B - 5, 3, 'S');
      } else if (v === 1) { // a reflection on the ice plane
        P(B - 5, fh - 2, 'G'); P(B - 4, fh - 3, 'G'); P(B - 3, fh - 4, 'G');
      } else if (v === 5) {
        for (let k = 0; k < 4; k++) P(2 + k, 5 - k, 'G');
        P(5, 5, 'G'); P(6, 4, 'G');
      }
    });
  }
  const LOOKS = 6, LOOK_W = [0.3, 0.22, 0.16, 0.14, 0.1, 0.08];
  /* tested: clear ice one pixel down, the top and left walls in shadow, a
     faint reflection on some */
  function clearTile(B, t, v) {
    return make(B, B, s => {
      s.r(0, 0, B, B, t.open);
      s.hl(0, 0, B, t.openLo);
      s.vl(0, 1, B - 1, t.openLo);
      if (v === 1) { s.p(B - 3, B - 2, t.openHi); s.p(B - 2, B - 3, t.openHi); }
    });
  }
  /* thin ice shown after a loss: sunk and dark with the water under it, one
     crack with a kink across it and a small sheen on the top left */
  function thinTile(B, t) {
    return make(B, B, s => {
      s.r(0, 0, B, B, t.water[1]);
      s.hl(0, 0, B, t.water[0]); s.vl(0, 1, B - 1, t.water[0]);
      const c = B >> 1, n = Math.max(2, Math.round(B * 0.36));
      for (let k = -n; k <= n; k++) {
        const x = c + k, y = c - Math.round(k * 0.6) + (k > 0 ? 1 : 0);
        if (x < 2 || y < 2 || x > B - 2 || y > B - 2) continue;
        s.p(x, y + 1, t.water[0]);
        s.p(x, y, t.crackHi);
      }
      for (let k = 1; k <= Math.max(1, n - 2); k++) {   // a branch from the kink, down and left
        const x = c - (k >> 1), y = c + 1 + k;
        if (y > B - 2) break;
        s.p(x, y, t.crackHi);
      }
      if (B >= 10) { s.p(2, 3, t.water[2]); s.p(3, 2, t.water[2]); }
    });
  }
  /* the broken square: the slab has gone in; dark water with jagged ice
     left round the edge, fresh (bright) on the broken side */
  function holeTile(B, t, seed) {
    const R = V6.rng(seed >>> 0), ph = [R() * TAU, R() * TAU, R() * TAU];
    const inside = new Uint8Array(B * B);
    const cx = (B - 1) / 2, cy = (B - 1) / 2, R0 = B * 0.42;
    for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) {
      const dx = x - cx, dy = y - cy, a = Math.atan2(dy, dx), d = Math.sqrt(dx * dx + dy * dy);
      /* a jagged outline: points where the cracks met (ZaPaper's hole is a dark star) */
      const r = R0 * (0.82 + 0.1 * Math.sin(a * 3 + ph[0]) + 0.1 * Math.abs(Math.sin(a * 5 + ph[1])) + 0.08 * Math.sin(a * 9 + ph[2]));
      if (d < r) inside[y * B + x] = 1;
    }
    const s = make(B, B, g => {
      g.r(0, 0, B, B, t.face);                       // what is left of the slab
      g.hl(1, 0, B - 2, t.hi); g.p(0, 0, CLEAR); g.p(B - 1, 0, CLEAR);
      g.hl(0, B - 1, B, t.side);
      for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) {
        if (!inside[y * B + x]) continue;
        const up = y > 0 && !inside[(y - 1) * B + x], left = x > 0 && !inside[y * B + x - 1];
        g.p(x, y, up || left ? t.water[1] : t.water[0]);     // the near walls in shadow
      }
      for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) {   // the broken rim, bright
        if (inside[y * B + x]) continue;
        const n = (y > 0 && inside[(y - 1) * B + x]) || (y < B - 1 && inside[(y + 1) * B + x]) || (x > 0 && inside[y * B + x - 1]) || (x < B - 1 && inside[y * B + x + 1]);
        if (n) g.p(x, y, t.snowHi);
      }
    });
    s.inside = inside;
    return s;
  }
  /* evergreen sprigs (juniper on the ice roads, vierbit's tiers): lit left */
  const SPRIG_ROWS = {
    s: ['..S..', '.aGd.', 'aaGdd', '.aGd.', 'aaGdd', '..w..'],
    m: ['...S...', '..aGd..', '.aaGdd.', '..aGd..', '.aaGdd.', 'aaaGddd', '...w...'],
    l: ['....S....', '...aGd...', '..aaGdd..', '...aGd...', '..aaGdd..', '.aaaGddd.', '..aaGdd..', '.aaaGddd.', 'aaaaGdddd', '....w....', '....w....']
  };
  function sprigSprite(size, t) {
    const s = V6.sprite(SPRIG_ROWS[size], { a: TP.build[2], G: TP.build[1], d: TP.build[0], w: WD[1], S: t.snowHi }, { outline: PAL.ink });
    s.ax = s.W >> 1; s.ay = s.H - 1;
    return s;
  }
  /* a small cross for a mark that was wrong */
  function crossSprite() {
    return V6.sprite(['x.x', '.x.', 'x.x'], { x: FL[2] }, { outline: PAL.ink, corners: true });
  }
  function digitSprite(n, t, small) {
    const size = small ? 'small' : 'body', str = String(n);
    const w = Math.max(3, V6.font ? V6.font.measure(str, { size }) : 3), h = small ? 5 : 7;
    const s = make(w + 1, h + 1, g => {
      if (V6.font) V6.font.draw(g, str, 0, 0, t.nums[n - 1], { size, shadow: t.numShadow || undefined });
      else g.text(str, 0, 0, t.nums[n - 1]);
    });
    s.w = w; s.h = h;
    return s;
  }

  const TILES = new Map();
  function tiles(P, sky) {
    const key = P + '|' + sky;
    let T = TILES.get(key);
    if (T) return T;
    const t = TONE[sky] || TONE.night, B = P - 1;
    T = { P, B, t, covered: [], clear: [], digits: [], small: B < 10 };
    T.sunk = [];
    for (let v = 0; v < LOOKS; v++) { T.covered.push(slab(B, t, v, false)); T.sunk.push(slab(B, t, v, true)); }
    T.pressed = T.sunk[0];
    for (let v = 0; v < 3; v++) T.clear.push(clearTile(B, t, v));
    T.thin = thinTile(B, t);
    T.hole = holeTile(B, t, 7919 * P);
    for (let n = 1; n <= 8; n++) T.digits[n] = digitSprite(n, t, T.small);
    T.sprig = sprigSprite(B >= 17 ? 'l' : B >= 12 ? 'm' : 's', t);
    T.cross = crossSprite();
    TILES.set(key, T);
    return T;
  }
  const PINES = new Map();
  /* a far-bank pine: tiers widening down, lit on the left, snow on the tiers */
  function pineSprite(h, sky) {
    const key = h + '|' + sky;
    let s = PINES.get(key);
    if (s) return s;
    const S = skyPal(sky), w = (Math.round(h * 0.64) | 1), cx = w >> 1;
    const trunk = Math.max(1, Math.round(h * 0.12)), ch = h - trunk, tiers = h < 12 ? 2 : 3;
    const th = Math.ceil(ch / tiers);
    s = make(w, h, g => {
      g.vl(cx, ch, trunk, S.tree[0]);
      for (let y = 0; y < ch; y++) {
        const k = y % th, tier = Math.floor(y / th);
        const full = (cx * (tier + 1)) / tiers;
        const hw = Math.max(0, Math.round(full * (0.35 + 0.65 * (k + 1) / th)));
        for (let x = cx - hw; x <= cx + hw; x++) g.p(x, y, x < cx ? S.tree[2] : S.tree[1]);
        if (k === th - 1 && hw > 1) g.p(cx - hw, y, S.snow[1]);   // snow on the left tip of each tier
      }
      g.p(cx, 0, S.snow[1]);
    });
    s.ax = cx; s.ay = h - 1;
    PINES.set(key, s);
    return s;
  }
  /* his stick, in his near hand: shaft from the grip forward and down to the
     ice, the blade along the ice with white tape at the toe (leo.js's goalie
     stick colours: wood 3 and 2, tape slate 9). Grip = anchor. */
  const STICKS = new Map();
  function stickSprite(drop, lift) {
    const key = drop + '|' + lift;
    let s = STICKS.get(key);
    if (s) return s;
    const ex = lift ? 6 : 7, ey = drop - (lift ? 2 : 0), w = ex + 7, h = drop + 2;
    const raw = make(w, h, g => {
      g.line(0, 0, ex - 1, ey - 1, WD[3]);
      g.line(1, 0, ex, ey - 1, WD[2]);
      g.hl(ex - 1, ey, 5, WD[2]);
      g.hl(ex, ey - 1, 3, WD[3]);
      g.p(ex + 4, ey, SL[9]); g.p(ex + 5, ey, SL[9]); g.p(ex + 4, ey - 1, SL[8]);
    });
    s = V6.outlined(raw, PAL.ink);
    s.ax = 1; s.ay = 1;
    STICKS.set(key, s);
    return s;
  }

  /* ------------------------------------------------------------- the board
     Squares are numbered i = row * c + col. thin, adj (thin neighbours),
     open, mark; at = when the square shows open (the animation clock), mAt =
     when its mark changed, look = which snow it wears. */
  function Board(c, r, n) {
    const N = c * r;
    this.c = c; this.r = r; this.N = N; this.n = Math.min(n, N - 1);
    this.nb = new Int16Array(N * 8); this.nn = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      const x = i % c, y = (i / c) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const X = x + dx, Y = y + dy;
        if (X >= 0 && Y >= 0 && X < c && Y < r) this.nb[i * 8 + this.nn[i]++] = Y * c + X;
      }
    }
    this.thin = new Uint8Array(N); this.adj = new Uint8Array(N);
    this.open = new Uint8Array(N); this.mark = new Uint8Array(N);
    this.at = new Float64Array(N); this.mAt = new Float64Array(N).fill(-9);
    this.look = new Uint8Array(N); this.shown = new Uint8Array(N);
    this.q = new Int16Array(N); this.depth = new Uint16Array(N);
    this.placed = false; this.opened = 0; this.marks = 0;
    const R = V6.rng((Math.random() * 4294967296) >>> 0);
    for (let i = 0; i < N; i++) {
      let u = R(), v = 0;
      while (v < LOOKS - 1 && u >= LOOK_W[v]) { u -= LOOK_W[v]; v++; }
      this.look[i] = v;
    }
  }
  function countAdj(B) {
    for (let i = 0; i < B.N; i++) {
      let k = 0;
      for (let j = 0; j < B.nn[i]; j++) k += B.thin[B.nb[i * 8 + j]];
      B.adj[i] = k;
    }
  }
  /* lay the thin ice after the first test: never in its 3 x 3 block, and
     again until the solver clears it (or K.solveMs runs out) */
  function generate(B, first, R) {
    R = R || V6.rng((Math.random() * 4294967296) >>> 0);
    const ban = new Uint8Array(B.N), pool = [];
    ban[first] = 1;
    for (let k = 0; k < B.nn[first]; k++) ban[B.nb[first * 8 + k]] = 1;
    for (let i = 0; i < B.N; i++) if (!ban[i]) pool.push(i);
    if (pool.length < B.n) { pool.length = 0; for (let i = 0; i < B.N; i++) if (i !== first) pool.push(i); }
    const known = new Uint8Array(B.N), q = new Int16Array(B.N), t0 = performance.now();
    let tries = 0;
    for (;;) {
      tries++;
      B.thin.fill(0);
      for (let k = 0; k < B.n; k++) {
        const j = k + Math.floor(R() * (pool.length - k)), tmp = pool[k];
        pool[k] = pool[j]; pool[j] = tmp; B.thin[pool[k]] = 1;
      }
      countAdj(B);
      if (solvable(B, first, known, q) || performance.now() - t0 > K.solveMs || tries > 4000) break;
    }
    B.placed = true; B.tries = tries;
  }
  /* a plain solver: single numbers, pairs of numbers two squares apart, and
     the count of thin ice left. True when it opens every safe square. */
  function solvable(B, first, known, q) {
    const N = B.N, c = B.c, r = B.r, nb = B.nb, nn = B.nn, adj = B.adj;
    if (B.thin[first]) return false;
    known.fill(0);
    let opened = 0, flagged = 0;
    const safe = N - B.n;
    const open = i => {
      let h = 0, t = 0;
      q[t++] = i; known[i] = 1; opened++;
      while (h < t) {
        const j = q[h++];
        if (adj[j]) continue;
        for (let k = 0; k < nn[j]; k++) { const m = nb[j * 8 + k]; if (!known[m]) { known[m] = 1; opened++; q[t++] = m; } }
      }
    };
    open(first);
    const ua = new Int16Array(8), ub = new Int16Array(8);
    for (let guard = 0; guard < 600 && opened < safe; guard++) {
      let moved = false;
      for (let i = 0; i < N; i++) {
        if (known[i] !== 1 || !adj[i]) continue;
        let unk = 0, fl = 0;
        for (let k = 0; k < nn[i]; k++) { const m = known[nb[i * 8 + k]]; if (!m) unk++; else if (m === 2) fl++; }
        if (!unk) continue;
        const need = adj[i] - fl;
        if (need === 0) { for (let k = 0; k < nn[i]; k++) { const m = nb[i * 8 + k]; if (!known[m]) open(m); } moved = true; }
        else if (need === unk) { for (let k = 0; k < nn[i]; k++) { const m = nb[i * 8 + k]; if (!known[m]) { known[m] = 2; flagged++; } } moved = true; }
      }
      if (moved) continue;
      for (let a = 0; a < N && !moved; a++) {
        if (known[a] !== 1 || !adj[a]) continue;
        let na = 0, fa = 0;
        for (let k = 0; k < nn[a]; k++) { const m = nb[a * 8 + k]; if (!known[m]) ua[na++] = m; else if (known[m] === 2) fa++; }
        if (!na) continue;
        const needA = adj[a] - fa, ax = a % c, ay = (a / c) | 0;
        for (let dy = -2; dy <= 2 && !moved; dy++) for (let dx = -2; dx <= 2 && !moved; dx++) {
          if (!dx && !dy) continue;
          const bx = ax + dx, by = ay + dy;
          if (bx < 0 || by < 0 || bx >= c || by >= r) continue;
          const b = by * c + bx;
          if (known[b] !== 1 || !adj[b]) continue;
          let nbn = 0, fb = 0;
          for (let k = 0; k < nn[b]; k++) { const m = nb[b * 8 + k]; if (!known[m]) ub[nbn++] = m; else if (known[m] === 2) fb++; }
          if (!nbn) continue;
          let inter = 0;
          for (let i2 = 0; i2 < na; i2++) for (let j2 = 0; j2 < nbn; j2++) if (ua[i2] === ub[j2]) { inter++; break; }
          if (!inter) continue;
          const onlyA = na - inter, onlyB = nbn - inter, needB = adj[b] - fb;
          if (!onlyB) continue;
          const minI = Math.max(0, needA - onlyA), maxI = Math.min(inter, needA, needB);
          const most = needB - minI, least = needB - maxI;
          if (most <= 0 || least >= onlyB) {
            for (let j2 = 0; j2 < nbn; j2++) {
              const m = ub[j2];
              let shared = false;
              for (let i2 = 0; i2 < na; i2++) if (ua[i2] === m) { shared = true; break; }
              if (shared || known[m]) continue;
              if (most <= 0) open(m); else { known[m] = 2; flagged++; }
            }
            moved = true;
          }
        }
      }
      if (moved) continue;
      const unknown = N - opened - flagged;
      if (!unknown) break;
      if (flagged === B.n) { for (let i = 0; i < N; i++) if (!known[i]) open(i); }
      else if (B.n - flagged === unknown) { for (let i = 0; i < N; i++) if (!known[i]) { known[i] = 2; flagged++; } }
      else break;
    }
    return opened >= safe;
  }
  /* open a square and, through squares with no thin neighbour, the area
     around it; each square shows at t0 + its ring x step */
  function flood(B, start, t0, step) {
    if (B.open[start] || B.mark[start]) return 0;
    const q = B.q, depth = B.depth;
    let h = 0, t = 0;
    B.open[start] = 1; B.at[start] = t0; depth[start] = 0; q[t++] = start;
    while (h < t) {
      const j = q[h++];
      if (B.adj[j]) continue;
      for (let k = 0; k < B.nn[j]; k++) {
        const m = B.nb[j * 8 + k];
        if (B.open[m] || B.mark[m]) continue;
        B.open[m] = 1; depth[m] = depth[j] + 1; B.at[m] = t0 + depth[m] * step; q[t++] = m;
      }
    }
    B.opened += t;
    return t;
  }

  /* tiny particles of our own: snow puffs, ice shards, water drops, glints */
  function particles(size) {
    const X = new Float32Array(size), Y = new Float32Array(size), VX = new Float32Array(size), VY = new Float32Array(size);
    const AGE = new Float32Array(size), LIFE = new Float32Array(size), GR = new Float32Array(size);
    const COL = new Uint32Array(size), COL2 = new Uint32Array(size), KIND = new Uint8Array(size);
    let n = 0;
    return {
      get count() { return n; },
      add(kind, x, y, vx, vy, life, c1, c2, grav, delay) {
        if (n >= size) return;
        const i = n++;
        X[i] = x; Y[i] = y; VX[i] = vx; VY[i] = vy; LIFE[i] = life; AGE[i] = -(delay || 0);
        COL[i] = V6.col(c1); COL2[i] = V6.col(c2 || c1); GR[i] = grav || 0; KIND[i] = kind;
      },
      update(dt) {
        for (let i = 0; i < n; i++) {
          AGE[i] += dt;
          if (AGE[i] > 0) { X[i] += VX[i] * dt; Y[i] += VY[i] * dt; VY[i] += GR[i] * dt; }
          if (AGE[i] >= LIFE[i]) {
            n--;
            X[i] = X[n]; Y[i] = Y[n]; VX[i] = VX[n]; VY[i] = VY[n]; AGE[i] = AGE[n]; LIFE[i] = LIFE[n];
            GR[i] = GR[n]; COL[i] = COL[n]; COL2[i] = COL2[n]; KIND[i] = KIND[n];
            i--;
          }
        }
      },
      draw(g) {
        for (let i = 0; i < n; i++) {
          if (AGE[i] < 0) continue;
          const x = Math.round(X[i]), y = Math.round(Y[i]), late = AGE[i] > LIFE[i] * 0.6;
          if (KIND[i] === 0) { if (!late || V6.bay(x, y) < 0.5) g.p(x, y, late ? COL2[i] : COL[i]); }   // snow
          else if (KIND[i] === 1) { g.p(x, y, COL[i]); g.p(x + 1, y, COL2[i]); if (!late) g.p(x, y + 1, COL2[i]); }   // shard
          else if (KIND[i] === 2) { g.p(x, y, COL[i]); if (VY[i] > 20) g.p(x, y - 1, COL2[i]); }   // drop
          else {   // a plus glint: 1, 3, 3, 1 px arms over its life
            const f = Math.min(3, Math.floor((AGE[i] / LIFE[i]) * 4)), a = f === 1 || f === 2 ? 1 : 0;
            g.p(x, y, COL[i]);
            if (a) { g.p(x - 1, y, COL2[i]); g.p(x + 1, y, COL2[i]); g.p(x, y - 1, COL2[i]); g.p(x, y + 1, COL2[i]); }
          }
        }
      },
      clear() { n = 0; }
    };
  }

  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  /* read at load, as games.js does: main.js rewrites the query once it boots */
  const FORCE_PAD = /(?:^|[?&])pad=on(?:&|$)/.test(location.search);
  const coarse = () => FORCE_PAD || !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);

  /* ============================================================== the game */
  function create(api) {
    let B = null, T = null, P = 13, plan = 'side';
    let bx = 0, by = 0, bw = 0, bh = 0, CX = null, CY = null;
    const geo = { horizon: 20, near: 180, leoX: 20, leoY: 180, pileX: 300, pileY: 180 };
    let phase = 'ready';                 // ready | play | lost | won
    let clock = 0, shownSec = -1, upT = 0, endAt = -1, endInfo = null, overSent = false;
    let now = 0, lastT = null, calm = false;
    let hover = -1, curC = 0, curR = 0, curMode = null;      // curMode: null | 'pointer' | 'key'
    let press = null, rep = null, nudge = null, tapAt = -9, startleAt = -9;
    let lost = null, wonAt = -9;
    let bg = null, bgKey = '';
    let glint = { cell: -1, at: -9, next: 2 };
    const parts = particles(220);
    let markKeyAt = -1e9;
    let L = null, hand = [2, -13], headRest = -35;

    /* keys: the frame hands us presses; we time-stamp the mark keys so a tap
       on the latching Mark button (also a press of b) never marks under the
       keyboard cursor */
    document.addEventListener('keydown', e => { if (e.code === 'KeyX' || e.code === 'KeyF' || e.code === 'KeyC') markKeyAt = performance.now(); }, true);
    /* the context menu: right-click marks, so the menu stays shut over the
       pond while a run is on (BUILD: games own their input) */
    const stageEl = document.getElementById('stage');
    if (stageEl) stageEl.addEventListener('contextmenu', e => {
      if (V6.active && V6.active() === 'game-thinice' && api.mode() === 'play' && !(e.target && e.target.closest && e.target.closest('.game-ui, button, a'))) e.preventDefault();
    });
    V6.on('sky', () => { bgKey = ''; });

    function ensureLeo() {
      if (L || !V6.leo || !V6.leo.make) return;
      try {
        L = V6.leo.make({ outfit: 'base', x: geo.leoX, y: geo.leoY, facing: 1, skates: true });
        L.set('idle');
        const f = V6.leo.frame ? V6.leo.frame('base', 'idle', 0, 1) : null;
        /* the hand on the pond's side (facing right it is the far hand, f) */
        if (f && f.meta && f.meta.hand && f.meta.hand.f) hand = [f.meta.hand.f[0], f.meta.hand.f[1]];
        if (f && f.meta && f.meta.head) headRest = f.meta.head[1] - 1;
      } catch (e) { L = null; }
    }

    /* ------------------------------------------------------------ layout */
    /* two plans: 'side' (he stands left of the pond, the board centred and at
       most 70 % of the width (85 % for the wide one), a strip of bank kept below) and 'below' (he
       stands under the board: phones in portrait) */
    function fit(A, d, cap, minP) {
      const lip = K.lip;
      const sw = Math.min(A.w - 2 * K.leoSide - 2 * lip, Math.floor(A.w * (d.c > 2 * d.r ? 0.85 : 0.7))), sh = A.h - K.top - 2 * lip - K.bank;
      const pS = Math.min(cap, Math.floor((sw - 1) / d.c), Math.floor((sh - 1) / d.r));
      const ww = A.w - 2 * lip - 4, wh = A.h - K.top - K.leoTall - 2 * lip;
      const pB = Math.min(cap, Math.floor((ww - 1) / d.c), Math.floor((wh - 1) / d.r));
      const wide = A.w >= A.h * 1.25;   // a landscape area keeps him beside the pond unless below is much larger
      let side = pS >= pB - (wide ? 2 : 0) && pS > 0;
      if (side && pS < minP && pB >= minP) side = false;
      else if (!side && pB < minP && pS >= minP) side = true;
      return side ? { pitch: pS, plan: 'side' } : { pitch: pB, plan: 'below' };
    }
    function layout() {
      const A = api.area, px = (V6.stage && V6.stage.px) || 1;
      const minP = Math.max(K.pitch.min, coarse() ? Math.ceil(K.touchCss / px) : 0);
      /* the size of the pond is chosen while nothing is tested yet; once a
         run has started a resize only changes the pitch */
      if (!B || !B.placed) {
        const small = d => fit(A, d, K.pitch.maxSmall, minP).pitch;
        const want = fit(A, K.big, K.pitch.max, minP).pitch >= minP ? K.big : small(K.wide) > small(K.small) ? K.wide : K.small;
        if (!B || B.c !== want.c || B.r !== want.r) { B = new Board(want.c, want.r, want.n); curC = want.c >> 1; curR = want.r >> 1; }
      }
      const isBig = B.c === K.big.c && B.r === K.big.r;
      if (api.variant) api.variant(B.c + 'x' + B.r); // each board keeps its own best time (games.js)
      const f = fit(A, B, isBig ? K.pitch.max : K.pitch.maxSmall, minP);
      P = Math.max(K.pitch.tiny, f.pitch); plan = f.plan;
      bw = B.c * P + 1; bh = B.r * P + 1;
      const lip = K.lip;
      if (plan === 'side') {
        bx = A.x + Math.round((A.w - bw) / 2);
        bx = Math.max(bx, A.x + K.leoSide + lip);
        by = A.y + K.top + lip + Math.max(0, Math.round((A.h - K.top - 2 * lip - K.bank - bh) / 2));
        geo.near = by + bh + lip + 2;
        geo.leoY = Math.min(A.y + A.h - 3, Math.max(geo.near + 5, A.y + A.h - 4));
        geo.leoX = Math.max(A.x + 9, bx - lip - 17);
        const right = bx + bw + lip;
        geo.pileX = Math.round(right + (A.x + A.w - right) / 2);
        geo.pileY = geo.leoY;
      } else {
        bx = A.x + Math.round((A.w - bw) / 2);
        // what is left over goes to the sky above as much as to the bank below
        by = A.y + K.top + lip + Math.round(Math.max(0, A.h - K.top - 2 * lip - bh - 44) * 0.45);
        geo.near = by + bh + lip + 2;
        geo.leoY = Math.min(A.y + A.h - 2, geo.near + 38);
        geo.leoX = bx + 12;
        geo.pileX = bx + bw - 14;
        geo.pileY = geo.leoY;
      }
      geo.horizon = Math.max(4, by - lip - 5);
      CX = new Int16Array(B.N); CY = new Int16Array(B.N);
      for (let i = 0; i < B.N; i++) { CX[i] = bx + 1 + (i % B.c) * P; CY[i] = by + 1 + ((i / B.c) | 0) * P; }
      ensureLeo();
      if (L) { L.x = geo.leoX; L.y = geo.leoY; }
      if (lost) lost.cracks = makeCracks(lost.cell);   // the pond moved: lay the cracks again
      bgKey = '';
    }

    /* ------------------------------------------------------- background */
    function buildBg(W, H, sky) {
      const S = skyPal(sky), t = TONE[sky], g = bg && bg.W === W && bg.H === H ? bg : new V6.Surface(W, H);
      bg = g;
      g.clear(S.sky[0]);
      const hz = geo.horizon, near = geo.near;
      if (V6.fx && V6.fx.skyBands) V6.fx.skyBands(g, PAL.ladder[sky] || S.sky, 0, hz + 1);
      else S.sky.forEach((c, k) => g.r(0, Math.floor((hz * k) / S.sky.length), W, Math.ceil(hz / S.sky.length) + 1, c));
      if (S.star && S.star.length) {
        const n = Math.round((W * hz) / (sky === 'dusk' ? 900 : 380));
        for (let k = 0; k < n; k++) {
          const x = Math.floor(V6.hash(k, 3, 11) * W), y = Math.floor(V6.hash(k, 5, 13) * (hz - 6));
          const u = V6.hash(k, 7, 17);
          g.p(x, y, S.star[u < 0.6 ? 0 : u < 0.88 ? 1 : u < 0.97 ? 2 : 3]);
        }
      }
      /* the far bank: two rows of pines, the back one smaller */
      const room = Math.max(6, Math.min(20, hz + 2));
      for (const row of [1, 0]) {   // the back row first
        let x = -6 + Math.floor(V6.hash(row, 1, 3) * 6);
        let k = 0;
        while (x < W + 8) {
          const u = V6.hash(k, row + 21, 9);
          const h = Math.max(6, Math.round(room * (row ? 0.55 + 0.3 * u : 0.7 + 0.3 * u)));
          const s = pineSprite(h, sky);
          g.spr(s, x, hz + (row ? -1 : 1));
          x += (row ? 7 : 11) + Math.floor(u * (row ? 6 : 9));
          k++;
        }
      }
      g.r(0, hz, W, 3, S.snow[1]); g.hl(0, hz, W, S.snow[2]);
      for (let x = 0; x < W; x += 3) if (V6.hash(x, 2, 7) < 0.35) g.p(x, hz + 2, S.snow[0]);
      /* the pond */
      g.r(0, hz + 3, W, Math.max(0, near - hz - 3), S.ice[1]);
      g.hl(0, hz + 3, W, S.ice[0]);
      for (let k = 0; k < Math.round(W * (near - hz) / 260); k++) {
        const y = hz + 5 + Math.floor(V6.hash(k, 4, 41) * Math.max(1, near - hz - 7)), x = Math.floor(V6.hash(k, 6, 43) * W);
        const len = 3 + Math.floor(V6.hash(k, 8, 47) * 9);
        g.hl(x, y, len, V6.hash(k, 9, 53) < 0.6 ? S.ice[2] : S.ice[0]);
      }
      /* the near bank */
      g.r(0, near, W, H - near, S.snow[1]);
      g.hl(0, near, W, S.snow[2]);
      g.hl(0, near + 1, W, S.snow[2]);
      for (let k = 0; k < Math.round(W * (H - near) / 40); k++) {
        const x = Math.floor(V6.hash(k, 12, 61) * W), y = near + 3 + Math.floor(V6.hash(k, 14, 67) * Math.max(1, H - near - 3));
        g.p(x, y, V6.hash(k, 16, 71) < 0.5 ? S.snow[0] : S.snow[2]);
      }
      /* the swept patch: the snow pushed aside into a low bank round the
         board, lumpy on its outer edge, lit on the top left */
      const lip = K.lip, x0 = bx - lip, y0 = by - lip, w0 = bw + 2 * lip, h0 = bh + 2 * lip;
      const lumps = (n, seed, fn) => { let k = 3 + Math.floor(V6.hash(seed, 1, 5) * 6); while (k < n - 6) { const w = 3 + Math.floor(V6.hash(k, seed, 7) * 3); fn(k, w); k += w + 4 + Math.floor(V6.hash(k, seed, 9) * 9); } };
      lumps(w0, 1, (k, w) => { g.hl(x0 + k, y0 - 2, w, S.snow[0]); g.hl(x0 + k + 1, y0 - 1, w - 2, S.snow[2]); });
      lumps(w0, 2, (k, w) => { g.hl(x0 + k, y0 + h0 + 1, w, S.snow[0]); });
      lumps(h0, 3, (k, w) => { g.vl(x0 - 2, y0 + k, w, S.snow[0]); g.vl(x0 - 1, y0 + k + 1, w - 2, S.snow[2]); });
      lumps(h0, 4, (k, w) => { g.vl(x0 + w0 + 1, y0 + k, w, S.snow[0]); });
      g.rr(x0 - 1, y0 - 1, w0 + 2, h0 + 2, S.snow[0]);
      g.rr(x0, y0, w0, h0, S.snow[1]);
      g.hl(x0 + 1, y0, w0 - 2, S.snow[2]); g.hl(x0 + 2, y0 + 1, w0 - 4, S.snow[2]);
      g.vl(x0, y0 + 1, h0 - 2, S.snow[2]); g.vl(x0 + 1, y0 + 2, h0 - 4, S.snow[2]);
      lumps(w0, 1, (k, w) => { g.hl(x0 + k + 1, y0 - 1, w - 2, S.snow[2]); });
      lumps(h0, 3, (k, w) => { g.vl(x0 - 1, y0 + k + 1, w - 2, S.snow[2]); });
      g.r(bx - 1, by - 1, bw + 2, bh + 2, t.edge);
      g.r(bx, by, bw, bh, t.groove);
      bgKey = W + 'x' + H + '|' + sky + '|' + bx + ',' + by + ',' + bw + ',' + bh + '|' + geo.horizon + ',' + geo.near;
    }

    /* ------------------------------------------------------------ input */
    const cellAt = (x, y) => {
      if (!B || !CX) return -1;
      const c = Math.floor((x - bx - 1) / P), r = Math.floor((y - by - 1) / P);
      if (c < 0 || r < 0 || c >= B.c || r >= B.r) return -1;
      return r * B.c + c;
    };
    const near = (a, i) => { const dx = Math.abs((a % B.c) - (i % B.c)), dy = Math.abs(((a / B.c) | 0) - ((i / B.c) | 0)); return dx <= 1 && dy <= 1 && a !== i; };
    const curCell = () => curR * B.c + curC;
    const centre = i => [CX[i] + (P >> 1) - 1, CY[i] + (P >> 1) - 1];
    const playing = () => phase === 'ready' || phase === 'play';

    function test(i) {
      if (i < 0 || !playing()) return;
      if (B.mark[i]) { B.mAt[i] = -now - 1; return; }        // a marked square is safe from a test: it wiggles
      tapAt = now;
      V6.sound.play('thinice.test');
      if (!B.placed) {
        generate(B, i);
        phase = 'play'; clock = 0; shownSec = 0; api.score(0);
      }
      if (B.open[i]) { chord(i); return; }
      if (B.thin[i]) { lose(i); return; }
      flood(B, i, now, calm ? 0 : K.ripple);
      check();
    }
    function chord(i) {
      if (!B.adj[i]) return;
      let m = 0, covered = 0;
      for (let k = 0; k < B.nn[i]; k++) { const j = B.nb[i * 8 + k]; if (B.mark[j]) m++; else if (!B.open[j]) covered++; }
      if (!covered) return;
      if (m !== B.adj[i]) { nudge = { cell: i, at: now }; return; }
      let boom = -1;
      for (let k = 0; k < B.nn[i]; k++) {
        const j = B.nb[i * 8 + k];
        if (B.open[j] || B.mark[j]) continue;
        if (B.thin[j]) { if (boom < 0) boom = j; continue; }
        flood(B, j, now + (calm ? 0 : K.ripple), calm ? 0 : K.ripple);
      }
      if (boom >= 0) { lose(boom); return; }
      check();
    }
    function toggleMark(i) {
      if (i < 0 || !playing() || B.open[i]) return;
      B.mark[i] ^= 1; B.marks += B.mark[i] ? 1 : -1; B.mAt[i] = now;
      V6.sound.play('thinice.mark', { rate: B.mark[i] ? 1 : 0.8 });   // planted, or pulled up (lower)
      if (!calm && B.mark[i]) {
        const [x, y] = centre(i), S = skyPal(skyKey());
        parts.add(0, x - 2, y + 2, -14, -10, 0.25, S.snow[2], S.snow[1], 40, K.plant * 2);
        parts.add(0, x + 2, y + 2, 14, -12, 0.25, S.snow[2], S.snow[1], 40, K.plant * 2);
      }
    }
    function check() {
      if (B.opened >= B.N - B.n) win();
    }
    function lose(i) {
      phase = 'lost'; endAt = upT; overSent = false;
      V6.sound.play('thinice.crack', { delay: 0.05 });   // just after the stick's tap
      lost = { cell: i, at: now, cracks: makeCracks(i), order: new Float32Array(B.N) };
      B.open[i] = 0;
      const ic = i % B.c, ir = (i / B.c) | 0;
      for (let j = 0; j < B.N; j++) {
        const d = Math.hypot((j % B.c) - ic, ((j / B.c) | 0) - ir);
        lost.order[j] = K.reveal[0] + d * K.reveal[1];
      }
      let left = 0;
      for (let j = 0; j < B.N; j++) if (!B.thin[j] && !B.open[j]) left++;
      endInfo = { won: false, title: 'The ice cracked', note: left === 1 ? 'Only 1 safe square was left.' : left + ' safe squares were left.' };
      api.shake(K.shake[0], K.shake[1]);
      startleAt = now;
      if (L) L.emote('!');
      if (!calm) {
        const [x, y] = centre(i), t = TONE[skyKey()];
        for (let k = 0; k < 6; k++) {
          const a = -Math.PI / 2 + (k - 2.5) * 0.42;
          parts.add(1, x, y, Math.cos(a) * 34, Math.sin(a) * 46, 0.42, t.snowHi, t.face, 170, K.freeze);
        }
        for (let k = 0; k < 5; k++) {
          const a = -Math.PI / 2 + (k - 2) * 0.5;
          parts.add(2, x, y, Math.cos(a) * 24, Math.sin(a) * 58, 0.5, t.water[2], t.water[1], 200, K.freeze + 0.02);
        }
      }
    }
    function win() {
      phase = 'won'; endAt = upT; overSent = false; wonAt = now;
      V6.sound.play('thinice.clear', { delay: 0.08 });
      const last = lastTest();
      let k = 0;
      const order = [];
      for (let j = 0; j < B.N; j++) if (B.thin[j] && !B.mark[j]) order.push(j);
      order.sort((a, b) => dist(a, last) - dist(b, last));
      const step = Math.min(0.05, 0.8 / Math.max(1, order.length));   // all planted within about 0.9 s
      for (const j of order) { B.mark[j] = 1; B.marks++; B.mAt[j] = now + 0.12 + (k++) * step; }
      endInfo = { won: true, title: 'Pond cleared', note: '' };
      if (L) { L.set('hop'); L.emote('star'); }
    }
    let lastTestCell = 0;
    const lastTest = () => lastTestCell;
    const dist = (a, b) => Math.hypot((a % B.c) - (b % B.c), ((a / B.c) | 0) - ((b / B.c) | 0));

    /* crack lines from the hole: random walks that keep their heading, a few
       short branches, clipped to the board; stored with their distance */
    function makeCracks(cell) {
      const R = V6.rng(((cell + 1) * 2654435761 + (Date.now() & 0xffff)) >>> 0);
      const [cx, cy] = centre(cell), pts = [];
      const rays = K.crack.rays[0] + Math.floor(R() * (K.crack.rays[1] - K.crack.rays[0] + 1));
      const walk = (x, y, ang, len, d0) => {
        let d = d0;
        for (let s = 0; s < len; s++) {
          const a = ang + (R() - 0.5) * 1.3;
          x += Math.round(Math.cos(a)); y += Math.round(Math.sin(a));
          if (x <= bx || y <= by || x >= bx + bw - 1 || y >= by + bh - 1) return;
          d++;
          pts.push(x, y, d);
          if (R() < 0.07 && len > 6) walk(x, y, ang + (R() < 0.5 ? -0.9 : 0.9), Math.round(len * 0.3), d);
        }
      };
      for (let k = 0; k < rays; k++) {
        const ang = (k / rays) * TAU + (R() - 0.5) * 0.7;
        const r0 = P * 0.32;
        walk(Math.round(cx + Math.cos(ang) * r0), Math.round(cy + Math.sin(ang) * r0), ang,
          Math.round(P * (K.crack.len[0] + R() * (K.crack.len[1] - K.crack.len[0]))), 0);
      }
      return Int16Array.from(pts);
    }

    /* ------------------------------------------------------------ update */
    function move(dx, dy) {
      curC = clamp(curC + dx, 0, B.c - 1); curR = clamp(curR + dy, 0, B.r - 1);
      curMode = 'key';
    }
    const DIRS = [['left', -1, 0], ['right', 1, 0], ['up', 0, -1], ['down', 0, 1]];
    function update(dt) {
      upT += dt;
      const inp = api.input;
      if (phase === 'play') {
        clock += dt;
        const s = Math.floor(clock);
        if (s !== shownSec) { shownSec = s; api.score(s); }
      }
      if (playing()) {
        for (const d of DIRS) if (inp.pressed(d[0])) { move(d[1], d[2]); rep = { name: d[0], dx: d[1], dy: d[2], t: K.repeat[0] }; }
        if (rep) {
          if (!inp.held(rep.name)) rep = null;
          else { rep.t -= dt; while (rep.t <= 0) { move(rep.dx, rep.dy); rep.t += K.repeat[1]; } }
        }
        if (inp.pressed('a')) { curMode = 'key'; lastTestCell = curCell(); test(curCell()); }
        if (inp.pressed('b') && performance.now() - markKeyAt < 400) { curMode = 'key'; toggleMark(curCell()); }
        /* a touch held still for 400 ms marks */
        if (press && press.touch && !press.done && press.cell === press.start && !press.moved && performance.now() - press.t0 >= K.longPress) {
          press.done = true; toggleMark(press.start);
        }
      }
      if ((phase === 'lost' || phase === 'won') && !overSent) {
        const wait = calm ? K.over.calm : (phase === 'lost' ? K.over.lost : K.over.won);
        if (upT - endAt >= wait) {
          overSent = true;
          const c = lost && centre(lost.cell);   // the window keeps clear of the hole
          api.over({ won: endInfo.won, score: Math.max(1, Math.floor(clock)), title: endInfo.title, note: endInfo.note, avoid: c ? { x: c[0], y: c[1] } : undefined });
        }
      }
    }

    /* ----------------------------------------------------------- pointer */
    function pointer(e) {
      if (!B || !playing()) { hover = -1; press = null; return; }
      if (e.cancel) { hover = -1; press = null; if (curMode === 'pointer') curMode = null; return; }   // the touch was taken, or the run paused: nothing is tested
      const ev = e.ev || {}, touch = ev.pointerType === 'touch' || ev.pointerType === 'pen';
      const i = e.ui ? -1 : cellAt(e.x, e.y);
      const px = (V6.stage && V6.stage.px) || 1, slop = K.slopCss / px;
      if (e.type === 'move') {
        if (!touch) {
          hover = i;
          if (i >= 0) { curMode = 'pointer'; curC = i % B.c; curR = (i / B.c) | 0; }
          else if (curMode === 'pointer') curMode = null;
        }
        if (press) {
          if (touch) {
            if (Math.abs(e.x - press.x) > slop || Math.abs(e.y - press.y) > slop) press.moved = true;
            press.cell = i === press.start ? i : -1;
          } else press.cell = i;
        }
      } else if (e.type === 'down') {
        if (i < 0) return;
        if (ev.button === 2 || (ev.button === 0 && ev.ctrlKey)) { toggleMark(i); press = null; if (!touch) { curMode = 'pointer'; hover = i; } return; }
        press = { start: i, cell: i, x: e.x, y: e.y, t0: performance.now(), touch, moved: false, done: false, at: now };
        curC = i % B.c; curR = (i / B.c) | 0;
        if (!touch) { hover = i; curMode = 'pointer'; } else curMode = null;
      } else if (e.type === 'up') {
        const p = press;
        press = null;
        if (!p || p.done || p.cell < 0) return;
        lastTestCell = p.cell;
        if (api.input.held('b')) toggleMark(p.cell); else test(p.cell);
      } else if (e.type === 'leave') {
        hover = -1; if (curMode === 'pointer') curMode = null;
        if (press && !press.touch) press.cell = -1;
      }
    }

    /* -------------------------------------------------------------- draw */
    function drawStick(g) {
      if (!L) return;
      const lifted = (now - tapAt < 0.07 && !calm) || (phase === 'lost' && now - startleAt < 0.6 && !calm);
      const f = L.facing < 0 ? -1 : 1;
      let dy = 0;
      if (L.action === 'hop') { const h = L.head(); dy = Math.min(0, h.y - (L.y + headRest)); }
      const hx = L.x + (f > 0 ? hand[0] : -hand[0] - 1), hy = L.y + hand[1] + dy;
      const s = stickSprite(-hand[1] - 1, lifted ? 1 : 0);
      g.spr(s, hx, hy, { flip: f < 0 });
      if (!calm && now - tapAt >= 0.07 && now - tapAt < 0.16) {   // the strike: a chip of ice at the toe
        const tx = hx + f * 11, ty = L.y - 2, S = skyPal(skyKey());
        g.p(tx, ty - 1, S.snow[2]); g.p(tx + f, ty - 2, S.snow[2]);
      }
    }
    function drawLeo(g, dt, t) {
      if (!L) return;
      if (curMode && playing() && B) { const [x, y] = centre(curCell()); L.lookAt(x, y); }
      else if (phase === 'lost' && lost) { const [x, y] = centre(lost.cell); L.lookAt(x, y); }
      else L.lookAt(null);
      L.update(dt, t);
      drawStick(g);
      L.draw(g);
    }
    function drawPile(g, sky) {
      const t = TONE[sky], S = skyPal(sky), s = T.sprig;
      const x = geo.pileX, y = geo.pileY;
      g.ell(x, y, 7, 2, S.snow[1]);
      g.hl(x - 5, y - 2, 6, S.snow[2]);
      g.spr(s, x - 4, y - 2); g.spr(s, x + 4, y - 2); g.spr(s, x, y);
      const left = B.n - B.marks;
      V6.font.draw(g, String(left), x, y - s.H - 11, t.text, { align: 'center', outline: t.textLine || undefined });
    }
    function sprigAt(g, i, s, x, y, a) {
      /* the sprig drops in: 3 px up, 1 px up, then a squash, then still */
      let dy = 0, sp = s;
      if (a < K.plant) dy = -3; else if (a < 2 * K.plant) dy = -1;
      else if (a < 3 * K.plant && V6.hot && V6.hot.squashed) sp = V6.hot.squashed(s, 2, -1);
      g.spr(sp, x, y + dy);
    }
    function drawCells(g, mode) {
      const Tt = T, t = Tt.t, b = B, N = b.N, Bz = Tt.B;
      const hide = mode === 'pause';
      const lit = curMode === 'pointer' && mode === 'play' && playing() ? hover : -1;
      const pr = press && !press.done && press.cell >= 0 && mode === 'play' && playing() ? press.cell : -1;
      const prOpen = pr >= 0 && b.open[pr] && b.adj[pr] ? pr : -1;
      const nd = nudge && now - nudge.at < 0.12 && !calm ? nudge.cell : -1;
      const L0 = lost;
      for (let i = 0; i < N; i++) {
        const x = CX[i], y = CY[i];
        if (hide) { g.blit(Tt.covered[b.look[i]], x, y); continue; }
        if (L0 && i === L0.cell) {
          const a = calm ? 9 : now - L0.at;
          g.blit(a < K.freeze ? Tt.covered[b.look[i]] : Tt.hole, x, y);
          continue;
        }
        if (b.open[i] && (calm || now >= b.at[i])) {
          const a = now - b.at[i];
          if (!calm && a < K.pop) g.blit(Tt.sunk[b.look[i]], x, y);
          else g.blit(Tt.clear[b.look[i] % 3], x, y);
          if (!b.shown[i]) {
            b.shown[i] = 1;
            if (!calm && a < 0.1 && b.look[i] >= 2 && b.look[i] <= 4) {   // its snow is swept off
              const cx = x + (Bz >> 1), cy = y + 3;
              parts.add(0, cx - 2, cy, -10 - Math.random() * 8, -14 - Math.random() * 10, 0.22, t.snowHi, t.snow, 30);
              parts.add(0, cx + 2, cy - 1, 10 + Math.random() * 8, -16 - Math.random() * 8, 0.2, t.snowHi, t.snow, 30);
            }
          }
          continue;
        }
        if (L0 && b.thin[i] && !b.mark[i] && (calm || now - L0.at >= L0.order[i])) { g.blit(Tt.thin, x, y); continue; }
        let s = Tt.covered[b.look[i]], dy = 0;
        if (!b.mark[i] && (i === pr || (prOpen >= 0 && near(prOpen, i)) || (nd >= 0 && near(nd, i)))) s = Tt.sunk[b.look[i]];
        else if (i === lit && !b.mark[i]) dy = -1;
        g.blit(s, x, y + dy);
        if (dy) g.hl(x + 1, y + Bz - 1, Bz - 2, t.side);
      }
    }
    function drawCracks(g, sky) {
      if (!lost) return;
      const t = TONE[sky], a = calm ? 99 : now - lost.at - K.freeze;
      if (a < 0) {   // the impact: a star of fractures in the square, the slab still whole
        const [cx, cy] = centre(lost.cell), r = Math.max(2, (P >> 2));
        for (let k = -r; k <= r; k++) {
          g.p(cx + k, cy + 1, t.crack); g.p(cx + k, cy, t.crackHi);
          if (k) { g.p(cx + 1, cy + k, t.crack); g.p(cx, cy + k, t.crackHi); }
        }
        g.p(cx - r + 1, cy - r + 1, t.crackHi); g.p(cx + r - 1, cy + r - 1, t.crackHi);
        return;
      }
      const len = a * K.crack.speed, pts = lost.cracks;
      for (let k = 0; k < pts.length; k += 3) {   // the dark lip first, then the bright line
        if (pts[k + 2] > len) continue;
        g.p(pts[k], pts[k + 1] + 1, t.crack);
      }
      for (let k = 0; k < pts.length; k += 3) {
        if (pts[k + 2] > len) continue;
        g.p(pts[k], pts[k + 1], t.crackHi);
      }
    }
    function drawWater(g, sky) {
      if (!lost) return;
      const a = calm ? 99 : now - lost.at;
      if (a < K.freeze) return;
      const t = TONE[sky], Tt = T, x = CX[lost.cell], y = CY[lost.cell], Bz = Tt.B, ins = Tt.hole.inside;
      /* two ripple chunks that slide 1 px and back (saint11), and two shards */
      const step = V6.motion ? Math.floor(now / 0.3) & 1 : 0;
      const c = (Bz - 1) >> 1;
      const put = (px, py, col) => { if (px >= 0 && py >= 0 && px < Bz && py < Bz && ins[py * Bz + px]) g.p(x + px, y + py, col); };
      put(c - 2 + step, c - 1, t.water[2]); put(c - 1 + step, c - 1, t.water[2]);
      put(c + 1 - step, c + 2, t.water[2]);
      const bob = V6.motion ? (Math.floor(now / 0.6) & 1) : 0;
      put(c + 1, c - 2 + bob, t.snowHi); put(c + 2, c - 2 + bob, t.hi);
      put(c - 2, c + 1, t.hi);
    }
    function drawDigits(g, mode) {
      if (mode === 'pause') return;
      const Tt = T, b = B, Bz = Tt.B;
      for (let i = 0; i < b.N; i++) {
        if (!b.open[i] || !b.adj[i]) continue;
        if (!calm && now - b.at[i] < K.pop) continue;
        if (!calm && now < b.at[i]) continue;
        const d = Tt.digits[b.adj[i]];
        g.blit(d, CX[i] + 1 + ((Bz - 1 - d.w) >> 1), CY[i] + 1 + ((Bz - 1 - d.h) >> 1));
      }
    }
    function drawMarks(g, mode) {
      if (mode === 'pause') return;
      const Tt = T, b = B, Bz = Tt.B, s = Tt.sprig;
      const sx = Bz >> 1, sy = Bz - (Bz >= 12 ? 3 : 2);
      for (let i = 0; i < b.N; i++) {
        const x = CX[i] + sx, y = CY[i] + sy;
        if (b.mark[i]) {
          let a = calm ? 9 : now - b.mAt[i];
          if (b.mAt[i] < 0) {    // a test on a marked square: it wiggles twice
            a = now + b.mAt[i] + 1;
            const w = !calm && a < 0.24 ? ((Math.floor(a / 0.06) & 1) ? 1 : -1) : 0;
            g.spr(s, x + w, y);
            continue;
          }
          if (a < 0) continue;   // planted later (the win)
          if (lost && !b.thin[i] && (calm || now - lost.at >= lost.order[i])) {
            g.spr(s, x, y);
            g.spr(Tt.cross, CX[i] + Bz - 5, CY[i] + 1);
            continue;
          }
          sprigAt(g, i, s, x, y, a);
        } else if (!calm && b.mAt[i] > 0 && now - b.mAt[i] < 0.1 && !b.open[i]) {
          const a = now - b.mAt[i];   // lifted out: up 1, up 3, gone
          g.spr(s, x, y - (a < 0.05 ? 1 : 3));
        }
      }
      /* a touch held on a square: the sprig grows from the snow as the press
         nears 400 ms (or sinks back into it, on a marked square) */
      if (press && press.touch && !press.done && press.cell === press.start && !press.moved && playing()) {
        const i = press.start, el = performance.now() - press.t0;
        if (!b.open[i] && el > 120) {
          const k = clamp((el - 120) / (K.longPress - 120), 0, 1), rows = Math.round(s.H * (b.mark[i] ? 1 - k : k));
          const x = CX[i] + sx - s.ax, y = CY[i] + sy - s.ay;
          if (!b.mark[i]) g.blit(s, x, y + s.H - rows, { sy: s.H - rows, sh: rows });
        }
      }
    }
    /* the spark ring in the groove round a square; by day an ink ring backs
       it, as hot.js does (cream on pale ice is under 3:1) */
    function ring(g, x, y) {
      if (skyKey() === 'day') g.box(x - 2, y - 2, T.B + 4, T.B + 4, PAL.ink, true);
      g.box(x - 1, y - 1, T.B + 2, T.B + 2, PAL.cream, true);
    }
    function drawCursor(g, t, mode) {
      if (mode !== 'play' || !playing() || !curMode) {
        if (press && press.touch && press.cell >= 0 && mode === 'play') ring(g, CX[press.cell], CY[press.cell]);
        return;
      }
      const i = curCell(), x = CX[i], y = CY[i];
      const lift = curMode === 'pointer' && i === hover && !B.open[i] && !B.mark[i] && !(press && press.cell === i) ? 1 : 0;
      ring(g, x, y - lift);
      if (curMode === 'key' && V6.hot && V6.hot.brackets) V6.hot.brackets(g, x, y, T.B, T.B, t, { gap: 1, still: calm });
    }
    function drawGlint(g, sky) {
      /* one untested square at a time catches the light (saint11 Shine) */
      if (calm || !playing() || !B) return;
      if (now >= glint.next) {
        let tries = 0, i = -1;
        while (tries++ < 12) { const j = Math.floor(Math.random() * B.N); if (!B.open[j] && !B.mark[j]) { i = j; break; } }
        glint = { cell: i, at: now, next: now + K.glint[0] + Math.random() * (K.glint[1] - K.glint[0]) };
      }
      const a = now - glint.at, f = Math.floor(a / K.glintFrame);
      if (glint.cell < 0 || f > 3 || B.open[glint.cell] || B.mark[glint.cell]) return;
      const t = TONE[sky], Bz = T.B, x = CX[glint.cell], y = CY[glint.cell];
      const k = Math.round(((f + 1) * 2 * Bz) / 5), wdt = f === 1 || f === 2 ? 2 : 1;
      for (let w = 0; w < wdt; w++) for (let px = 1; px < Bz - 1; px++) {
        const py = k + w - px;
        if (py >= 1 && py < Bz - 3) g.p(x + px, y + py, t.snowHi);
      }
    }
    function drawSweep(g, sky) {
      /* the win: a glint sweeps the cleared ice from the top left */
      if (phase !== 'won' || calm) return;
      const a = now - wonAt;
      if (a > 1.4) return;
      const t = TONE[sky], Bz = T.B, front = a * 90;
      for (let i = 0; i < B.N; i++) {
        if (!B.open[i]) continue;
        const d = (i % B.c) * 4 + ((i / B.c) | 0) * 4;
        if (front - d < 0 || front - d > 3) continue;
        const x = CX[i], y = CY[i];
        for (let k = 2; k < Bz - 2; k++) { const py = Bz - 1 - k; g.p(x + k, y + py, t.crackHi); if (k < Bz - 3) g.p(x + k + 1, y + py, t.crackHi); }
      }
    }

    function draw(g, t, mode) {
      if (lastT === null) lastT = t;
      let dt = t - lastT;
      lastT = t;
      if (!(dt > 0)) dt = 0; else if (dt > 0.1) dt = 0.1;
      now += dt;
      calm = api.calm;
      if (!B || !CX) layout();
      const sky = skyKey(), W = g.W, H = g.H;
      if (T === null || T.P !== P || T.sky !== sky) { T = tiles(P, sky); T.sky = sky; }
      const key = W + 'x' + H + '|' + sky + '|' + bx + ',' + by + ',' + bw + ',' + bh + '|' + geo.horizon + ',' + geo.near;
      if (key !== bgKey) buildBg(W, H, sky);
      if (bg.W === W && bg.H === H && !g.ox && !g.oy) g.buf.set(bg.buf); else g.blit(bg, 0, 0);
      const S = skyPal(sky);
      if (V6.fx && V6.fx.shimmer && geo.near - geo.horizon > 8) {
        V6.fx.shimmer(g, 0, geo.horizon + 4, W, geo.near - geo.horizon - 5, t, [S.ice[2], S.snow[1], S.snow[2]], { mode: 'ice', seed: 41, on: [V6.col(S.ice[1])] });
      }
      g.push(api.sx || 0, api.sy || 0);
      drawCells(g, mode);
      if (mode !== 'pause') {
        drawGlint(g, sky);
        drawCracks(g, sky);
        drawWater(g, sky);
        drawSweep(g, sky);
        drawDigits(g, mode);
        drawMarks(g, mode);
      }
      drawCursor(g, t, mode);
      drawLeo(g, dt, t);
      g.pop();
      drawPile(g, sky);
      parts.update(dt);
      parts.draw(g);
    }

    /* for test plans only (tools/v6-capture.mjs evals): a read-only look at the run */
    const d = V6.games.def && V6.games.def('thinice');
    if (d) d._peek = () => ({ B, P, bx, by, bw, bh, plan, phase, clock, geo, cell: i => centre(i), hover, curMode, area: api.area });

    function reset() {
      if (B && (B.placed || B.marks)) B = null;   // the pond the title showed is the one to play
      CX = null;
      phase = 'ready'; clock = 0; shownSec = -1; endAt = -1; endInfo = null; overSent = false;
      hover = -1; curMode = null; press = null; rep = null; nudge = null; lost = null; wonAt = -9; tapAt = -9; startleAt = -9;
      parts.clear();
      layout();
      if (L) { L.set('idle'); L.lookAt(null); }
    }

    return {
      reset,
      update,
      draw,
      pointer,
      resize() { layout(); },
      clear: () => ({ x: geo.leoX - 12, y: geo.leoY - 37, w: 30, h: 40 })   // the windows leave him in view
    };
  }

  /* ============================================================ preview
     For the games choice: Leonardo on the bank with his stick and a small
     pond beside him; squares open in a ripple, a sprig is planted, two more
     tests, each with a tap of the stick; a 7 s loop. Motion off: one still. */
  const PREV = new Map();
  function previewScript(c, r) {
    const key = c + 'x' + r;
    let p = PREV.get(key);
    if (p) return p;
    const B = new Board(c, r, Math.max(1, Math.round(c * r * 0.16)));
    const first = Math.floor(r / 2) * c + Math.floor((c - 1) / 2);
    generate(B, first, V6.rng(20261121));
    const at = new Float64Array(B.N).fill(-1);
    B.open.fill(0); B.opened = 0;
    flood(B, first, 0.7, 0.07);
    for (let i = 0; i < B.N; i++) if (B.open[i]) at[i] = B.at[i];
    const frontier = [];
    for (let i = 0; i < B.N; i++) if (!B.open[i]) { for (let k = 0; k < B.nn[i]; k++) if (B.open[B.nb[i * 8 + k]]) { frontier.push(i); break; } }
    const thin = frontier.filter(i => B.thin[i]), safe = frontier.filter(i => !B.thin[i]);
    const ev = [{ at: 0.7, cell: first, kind: 'open' }];
    if (thin.length) ev.push({ at: 2.6, cell: thin[0], kind: 'mark' });
    if (safe.length) ev.push({ at: 3.8, cell: safe[0], kind: 'open' });
    if (safe.length > 1) ev.push({ at: 5.0, cell: safe[safe.length - 1], kind: 'open' });
    for (const e of ev) if (e.kind === 'open' && e.cell !== first) at[e.cell] = e.at;
    p = { B, at, ev, first };
    PREV.set(key, p);
    return p;
  }
  function preview(g, x, y, w, h, t) {
    const sky = skyKey(), S = skyPal(sky), tn = TONE[sky];
    const top = Math.max(4, Math.round(h * 0.14));
    if (V6.fx && V6.fx.skyBands) V6.fx.skyBands(g, PAL.ladder[sky] || S.sky, y, y + top, { x, w });
    else g.r(x, y, w, top, S.sky[2]);
    g.r(x, y + top, w, h - top, S.ice[1]);
    g.r(x, y + top, w, 2, S.snow[1]); g.hl(x, y + top, w, S.snow[2]);
    const leo = !!(V6.leo && V6.leo.pose) && h >= 40 && w >= 52;
    const bank = y + h - 6;
    if (leo) { g.r(x, bank, w, y + h - bank, S.snow[1]); g.hl(x, bank, w, S.snow[2]); }
    const x0 = leo ? x + 24 : x + 3, avW = x + w - 3 - x0, avH = (leo ? bank - 2 : y + h - 3) - (y + top + 5);
    const pitch = clamp(Math.floor(Math.min((avW - 1) / 4, (avH - 1) / 3)), 7, 14);
    const c = clamp(Math.floor((avW - 1) / pitch), 2, 9), r = clamp(Math.floor((avH - 1) / pitch), 2, 6);
    const p = previewScript(c, r), B = p.B, T = tiles(pitch, sky);
    const bw = c * pitch + 1, bh = r * pitch + 1;
    const ox = x0 + ((avW - bw) >> 1), oy = y + top + 4 + ((avH - bh) >> 1);
    g.r(ox - 2, oy - 2, bw + 4, bh + 4, S.snow[2]);
    g.r(ox - 1, oy - 1, bw + 2, bh + 2, tn.edge);
    g.r(ox, oy, bw, bh, tn.groove);
    const u = V6.motion ? (t % 7) : 3.2;
    let cur = p.first, tap = -9;
    for (const e of p.ev) { if (u >= e.at - 0.6) cur = e.cell; if (u >= e.at) tap = e.at; }
    for (let i = 0; i < B.N; i++) {
      const cx = ox + 1 + (i % c) * pitch, cy = oy + 1 + ((i / c) | 0) * pitch;
      const a = p.at[i] >= 0 ? u - p.at[i] : -1;
      if (a >= 0.05) {
        g.blit(T.clear[B.look[i] % 3], cx, cy);
        if (B.adj[i]) { const d = T.digits[B.adj[i]]; g.blit(d, cx + 1 + ((T.B - 1 - d.w) >> 1), cy + 1 + ((T.B - 1 - d.h) >> 1)); }
      } else g.blit(a >= 0 ? T.pressed : T.covered[B.look[i]], cx, cy);
    }
    for (const e of p.ev) {
      if (e.kind !== 'mark' || u < e.at) continue;
      const i = e.cell, cx = ox + 1 + (i % c) * pitch, cy = oy + 1 + ((i / c) | 0) * pitch;
      g.spr(T.sprig, cx + (T.B >> 1), cy + T.B - (T.B >= 12 ? 3 : 2) - (u - e.at < 0.04 ? 3 : u - e.at < 0.08 ? 1 : 0));
    }
    if (u < 6.4) {
      const cx = ox + 1 + (cur % c) * pitch, cy = oy + 1 + ((cur / c) | 0) * pitch;
      if (sky === 'day') g.box(cx - 2, cy - 2, T.B + 4, T.B + 4, PAL.ink, true);
      g.box(cx - 1, cy - 1, T.B + 2, T.B + 2, PAL.cream, true);
    }
    if (leo) {
      const lx = x + 9, ly = bank + 3, k = V6.motion ? Math.floor(u / 0.18) % 6 : 0;
      try {
        const f = V6.leo.frame ? V6.leo.frame('base', 'idle', 0, 1) : null;
        const hd = f && f.meta && f.meta.hand && f.meta.hand.f ? f.meta.hand.f : [2, -13];
        const lift = V6.motion && u - tap >= 0 && u - tap < 0.08 ? 1 : 0;
        g.spr(stickSprite(-hd[1] - 1, lift), lx + hd[0], ly + hd[1]);
        V6.leo.pose(g, lx, ly, { outfit: 'base', action: 'idle', frame: k, facing: 1, skates: true, shadow: true });
      } catch (e) { /* a preview never stops the choice */ }
    }
  }

  /* the icon for a games list: a sprig standing in the snow on a slab of ice */
  const ICON = {
    rows: [
      '................',
      '........o.......',
      '.......oSo......',
      '......oaGdo.....',
      '.....oaaGddo....',
      '......oaGdo.....',
      '.....oaaGddo....',
      '....oaaaGdddo...',
      '.ooooooowoooooo.',
      'ohhhhhSSwShhhhho',
      'ohffffffffffffso',
      'ohfffffffffrffso',
      'ohffffffffrfffso',
      'osssssssssssssso',
      '.oooooooooooooo.',
      '................'
    ],
    pal: { o: PAL.ink, h: SL[7], f: SL[6], s: SL[5], S: SL[9], r: SL[8], a: TP.build[2], G: TP.build[1], d: TP.build[0], w: WD[1] }
  };

  V6.games.define('thinice', {
    title: 'Thin Ice',
    order: 4,
    line: 'Test the pond square by square. A number counts the thin squares around it: mark them, then test the number to clear the rest.',
    keys: [['Click or Space', 'Test a square'], ['Right-click or X', 'Mark it as thin'], ['Arrows', 'Move']],
    touch: { b: { label: 'Mark', toggle: true } },
    scoreLabel: 'Time',
    format: fmt,
    lowerIsBetter: true,
    icon: ICON,
    preview,
    create
  });
  /* for test plans only: the sprite builders, to lay out a sheet */
  const DEF = V6.games.def && V6.games.def('thinice');
  if (DEF) DEF._art = { tiles, pineSprite, stickSprite, TONE, Board, generate, solvable };
})();
