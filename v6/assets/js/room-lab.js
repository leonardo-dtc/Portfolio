'use strict';
/* v6 · room-lab.js · round three: the Research room, a lab at night.
   Owner: the lab builder. Contract: v6/BUILD.md, "Round three", "The rooms".
   Registers V6.scene('lab', { kind: 'room', topic: 'research', title: 'Lab',
   fxIn: 'push', fxOut: 'push' }); main.js shows it for the pond's
   #topics/research (V6.ROOMS).

   THE ROOM. A small lab at night, side on like the warming hut: slate walls
   with a tiled splashback under a teal band, a ceiling of dark panels and
   one fluorescent fitting hanging from it (its light a pool on the wall that
   flickers off and on now and then), a floor of tiles lying away from us, a
   window onto the current sky
   (V6.skyPal, V6.on('sky')) with snow falling past it, a radiator under it
   and a school clock over it (its hands on an hour that suits the sky), two
   shelves of reagent bottles, jars, binders and a box of slides, and
   a long bench (a dark resin top over wooden cabinets). Leonardo sits on a
   tall lab stool at its end in the lab coat and goggles (V6.leo.make({
   outfit: 'research', surface: 'tile' }): the visitor's look gives his body
   and hair), bent over a microscope, an eye to the eyepiece and a hand on
   the focus knob. Along the bench: a conical flask (a bubble rises through
   its teal now and then), a beaker, the monitor with the aducanumab
   analysis as a bar chart (no words), the knee on its stand in the
   exoskeleton (Genuvalens), a rack of test tubes. The monitor and the knee
   are points of interaction (V6.ui.hotspot, V6.hot.object: ring, lift,
   glint, press; their plates are the two entries' titles); a click opens
   that entry's page over the room, stepping through the research entries
   (instance.cardList()). A round inset up and to the right of the
   microscope shows what he sees: generic cells and two fibres drifting
   slowly on a pale field, nothing that claims a finding; two lines open to
   it from the eyepiece.

   THE DOOR (round eight). The microscope and the inset are one door into the
   microscope journey, V6.go({ view: 'micro', place: 'slide' }) (micro.js): two
   hotspots with one state (V6.hot.track, 'lab:scope'), so the pointer on either
   lights both. The microscope lifts in its ring (V6.hot.object); the inset's
   bezel goes two steps lighter inside a cream ring, the two lines from his eye
   take the cream too, and the picture swells by a pixel: its halves move a
   pixel out from the middle (whole pixels, nothing scaled) and the bezel makes
   room. One Tab stop, the microscope (the whole door where a low room has no
   inset). One card for the pair, the journeys' (title, line, "Click to look
   closer", from V6.micro.words.door), which this file seats itself
   (seatCard()), clear of the panel, the sheet, the HUD, the door and him: over
   the inset, else beside it, else without its line. A finger's first tap shows
   the card, the second goes. Its files are fetched when he has settled at the
   bench (V6.load.soon('micro')), at the latest when the door is lit.
   zoomRect('scope') is the picture inside the inset's bezel, or the microscope
   where there is no inset: the film grows out of it and lands in it.
   Coming back (info.from 'micro') he is at the eyepiece with the slide in
   focus; once the film is over he lifts his head, blinks twice and bends down
   again ('scopeblink', about 1.7 s), and the panel opens as before. Who went in
   by the keyboard finds the focus on the microscope.

   THE WAY IN (motion on). The push goes into the page he writes on (main.js),
   and the room is seen on it from the start, him sitting up at the bench. A
   third of the way in (K.go; or once no other transition is on screen) the
   slide goes into the clips (3 steps of 60 ms,
   V6.sound.play('lab.slide')), he leans in to the eyepiece and the inset
   opens (a dot, half, whole: 3 x 50 ms), then he turns the knob three steps
   and the slide comes into focus with each one, in blocks of 8, 4, 2, then
   1 px (lab.knob on each step). The panel opens as the push lands, or at once
   where there was none (V6.ui.panel.open({ topic: 'research' }); instance.ownsPanel). After
   that the knob turns a step about once a second (lab.knob), he blinks
   (leo.js), and every 8 to 15 s he leans back for a moment and in again. A
   bed V6.sound.loop('amb.lab') plays while the room is on screen (stopped
   with a 0.5 s fade on the way out); one bubble in three is heard
   (lab.bubble). Every one-shot passes { x } in art px. Esc with nothing open
   leaves (V6.leave({ topic: null })); closing the panel already does.
   Motion off: a still room, him at the eyepiece, the slide in focus, no
   flicker, no bubble, the panel open at once.

   COMPOSITION. Everything is laid out round V6.ui.panel.guess() and
   V6.ui.safe() (re-laid on 'safe' and on resize): the floor 4 px above what
   the HUD and the panel leave at the bottom, him a third of the way across
   what the panel leaves at the right, the inset clear of the ceiling and of
   the things on the bench. On a phone the panel is a bottom sheet over about
   58 % of the height, so the stool, him, the microscope and the inset all sit
   in the top part, the floor 4 px above the sheet's top as the guess has it
   (this topic's two-entry sheet opens shorter; the room does not drop to it,
   so nothing jumps when the panel opens; a new stage size lays it out again).
   A short phone leaves only 55 to 75 px there: the inset shrinks (K.R) or goes,
   the window is lower, one shelf or both go, and he is always whole.

   HIS POSE ('scope', 'scopefocus', 'scopeback', 'scopeup', 'scopeblink', added with
   V6.leo.defineAction; leo.js's A.sit and A.type are the models). He sits
   (SIT's seated lab coat and thighs, the legs moved 5 px forward so he sits
   up to the bench), leans in 2 px with his head 1 px forward and 1 down, so
   his eye is at the eyepiece's cup (x + 9, y - 22 from his anchor, which is
   the stool's foot ring). With a head 13 px across, his near hand cannot
   reach past his face; his far shoulder is 8 px further forward, so the far
   hand takes the knob, and the near one rests by his knee. The knob step is
   that hand 1 px up or down.

   Where its look comes from (looked at live on 22 November 2026, counted
   from crops enlarged with a pixel grid; nothing copied):
   - shivudhamu, "Laboratory Equipment Challange" (pixeljoint.com/pixelart/
     74189.htm, 150 x 250, 15 colours): a microscope about 85 x 160 px with
     its eyepiece tube tipped toward the viewer over a C arm, and a round
     callout about 93 px across, ringed, joined by two straight lines to the
     slide. Our inset: 45 px across (a 1 px ink edge, a 2 px bezel lit at the
     upper left, an ink lip round a 39 px field), its two lines opening from
     the eyepiece, his eye, so it reads as what he sees and the lines stay
     clear of his head and of the glassware.
   - Dweller, "Dexlab" (pixeljoint.com/pixelart/74164.htm, 150 x 171): a
     microscope about 84 x 104 px, the eyepiece at the top left over the arm,
     round knobs on the arm, the stage at about 70 % of its height; test
     tubes 9 x 37 (about a third of the microscope's height), a graduated
     cylinder 12 x 70. Psychotic_Carp, "Microscope" (pixeljoint.com/pixelart/
     108152.htm, 38 x 62): the tube at a 2:1 slope, the stage 62 % of the
     way down, the foot about half as wide as the whole is tall. Ours: 14 x
     11 art px before its ink outline, a 1 x 2 cup, the tube at 1:1, the
     stage 7 rows down (64 %), a 12 px foot, the knob a dark disc on the arm.
   - Stardew Valley (ConcernedApe), Demetrius's lab in the Carpenter's Shop
     (stardewvalleywiki.com/File:Carpenter%27s_Shop_Interior.png; his
     schedules have him at the microscope there): beside 16 x 32 people, on
     the lab counter a conical flask about 9 x 12 px, a beaker about 4 x 7,
     an instrument about 8 x 13 (the wiki's map is resampled, so these are
     to a pixel): glassware a third of a person's height and instruments
     about 0.4, twice their real share. Ours beside his 34 px: the
     microscope 11 tall, the flask 7 x 9, the beaker 5 x 7, test tubes 2 px
     wide in a rack 11 x 9.
   - DukeDarer, "Conical Flask" (pixeljoint.com/pixelart/146755.htm, 32 x
     32): the neck a quarter of the base's width and a third of the height,
     the lip a pixel or two wider: ours a 3 px neck on a 7 px base, 3 of 9
     rows. Glass drawn as its pale edges, a tint of the wall inside and one
     highlight on the left (saint11's transparency: edges and a highlight,
     never alpha).
   - AdventureIslands, "Oxygene Laboratory Mockup" (pixeljoint.com/pixelart/
     73889.htm, 240 x 160): a scientist 34 px tall, as he is, beside a desk
     27 px high under a 108 x 59 wall screen; a 32 x 32 portrait in its
     dialogue (13 % of the width, as our inset is 14 % of 320). Flarfy,
     "Cloning Laboratory" (pixeljoint.com/pixelart/28133.htm, 320 x 240): a
     wall screen 62 x 46 beside people about 77 px tall, its picture in one
     hue; Duchnois, "Laboratory of the Living Dead" (pixeljoint.com/pixelart/
     66917.htm, 224 x 70): desk monitors about as wide as a 14 px person is
     tall. Ours, a desk monitor: 22 x 15 with an 18 x 11 screen (two thirds
     of his height), the chart in the research teal ramp only: five bars
     2 px wide, 1 px apart, on two axes.
   - AtskaHeart, "Secret Laboratory" (pixeljoint.com/pixelart/74988.htm,
     620 x 227): a dark lab lit by one ceiling tube (about 88 x 3, a seventh
     of the width) and its glowing tanks. Ours: a 26 x 3 fitting, its pool
     on the wall a palette step up with a checker at its edge (Ferrari's
     pools, REFERENCES.md; the hut's stove light), the monitor and the
     microscope's lamp the other lights; by day no pool.
   - Real sizes, at his 34 px for about 175 cm (1 px is about 5 cm): a lab
     bench where students "stand and work or sit on a lab stool" is 900 mm
     high (Furnware, furnware.com/product/lab-bench): ours 18 px from the
     floor's lit row to the bench top's; the stool's seat 14 px, so his knees
     go under the top; a student compound microscope is 35.6 cm tall
     (3B Scientific / Ken-A-Vision T-19031C, 3bscientific.com): 7 px at true
     size, 11 here, enlarged as the games above enlarge theirs.
   - Timing: the knob a step about once a second (the brief); the lean back
     every 8 to 15 s (Sea of Stars' idle breakers, REFERENCES.md) for 120 +
     900 + 140 ms; the slide resolving in blocks of 8, 4, 2, 1 on the knob's
     steps (200, 240, 240, 300 ms), as the entry page's photos resolve
     (REFERENCES.md: SNES mosaic); cells drift 1 px every 0.44 to 0.7 s,
     fibres every 1.1 s; a bubble every 2.6 to 4.2 s rising 1 px every
     150 ms; the light off 80 ms, on 60, off 120 every 16 to 38 s (two
     flashes, under three a second, on a small part of the frame); snow past
     the window at 8 to 12 px/s (the hut's). Each element has one loop. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.scene) return;

  /* ------------------------------------------------------------ numbers */
  const K = {
    go: 0.3,                 // how far into the push he begins
    settle: 0.6,             // s from there until the panel may open (it waits for the push to land)
    lift: 0.12,              // s after the film back out of the microscope before he lifts his head
    back: 0.45,              // s after it before the panel opens
    slide: 0.06,             // s a step of the slide going into the clips (3 steps)
    lean: 0.26,              // s after the slide starts before he leans in to the eyepiece
    pop: 0.05,               // s a step of the inset opening (3 steps)
    breaker: [8, 15],        // s between his short leans back (an idle breaker every 8 to 15 s)
    drift: [0.45, 0.7],      // s per pixel a cell drifts on the slide
    fibre: 1.1,              // s per pixel the fibres drift
    bubble: [2.6, 4.2],      // s between bubbles in the flask
    bubbleStep: 0.15,        // s a bubble takes per pixel it rises
    bubbleHeard: 3,          // one bubble in three is heard
    flicker: [16, 38],       // s between the ceiling light's flickers
    flick: [0.08, 0.14, 0.26], // s: off, on again, off again, then on for good
    flakes: [5, 8],          // snowflakes past the window (wide, tall stage)
    R: [22, 13]              // the inset's outer radius: in a room with the height for it, and the least it shrinks to
  };

  const PAL = V6.PAL, col = V6.col, hash = V6.hash;
  const SL = PAL.slate, WD = PAL.wood, PL = PAL.plum, FL = PAL.flame, RS = PAL.topic.research, INK = PAL.ink;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  function put(g, x, y, c) {
    x += g.ox; y += g.oy;
    if (x < g.cx0 || y < g.cy0 || x >= g.cx1 || y >= g.cy1) return;
    g.buf[y * g.W + x] = c;
  }
  const C = {};                                  // packed colours, resolved once
  function cols() {
    if (C.ink) return C;
    Object.assign(C, { ink: col(INK), white: col(PAL.white), cream: col(PAL.cream) });
    C.sl = SL.map(col); C.wd = WD.map(col); C.pl = PL.map(col); C.fl = FL.map(col); C.rs = RS.map(col);
    return C;
  }

  /* ------------------------------------------------------------ his pose
     Seated on a tall lab stool, leaning in, an eye to the eyepiece, his far
     hand on the focus knob (with the head this big, the near hand cannot
     reach past it; the far shoulder sits 8 px further forward). The legs are
     SIT's moved 5 px forward (he sits up to the bench), the lab coat in its
     seated rows. Anchor as leo.js: (x, y) between the feet on the ground
     row, here the stool's foot ring. The scene puts the eyepiece's cup at
     (x + 9, y - 22), so the knob is at (x + 9, y - 15): the far hand's 2 x 2
     lies on it (a forearm more across than up puts the hand beside the
     wrist, leo.js arm()). */
  const LEGS = { ln: [[-1, -8], [4, -8], [4, -5]], lf: [[1, -8], [6, -8], [6, -5]], thighs: 1, sit: 1 };
  const IN = Object.assign({ b: [0, 4], hip: 4, lean: 2, h: [1, 1], an: [[2, 3], [6, 3]], af: [[0, 2], [3, 0]] }, LEGS);
  const pose = o => Object.assign({}, IN, o || {});
  const TURN = { af: [[0, 1], [3, -1]] };                       // the knob turned a step: the hand 1 px up
  const UP = { lean: 0, h: [-1, -1], af: [[1, 3], [4, 3]] };     // sat up, the hand down on the bench
  const HALF = { lean: 1, h: [0, 0], af: [[1, 3], [4, 1]] };
  const F = (d, o) => Object.assign({ d }, o || {});
  if (V6.leo && V6.leo.defineAction) {
    /* at the microscope: the knob turns a step about once a second */
    V6.leo.defineAction('scope', { loop: true, blink: true, still: 0, frames: [
      F(1000, pose()), F(1040, pose(TURN)), F(960, pose()), F(1080, pose(Object.assign({ fl: 'r1' }, TURN)))
    ] });
    /* coming into focus on arrival: he leans in, then three quick steps of the knob */
    V6.leo.defineAction('scopefocus', { loop: false, then: 'scope', blink: true, still: 3, frames: [
      F(200, pose()), F(240, pose(TURN)), F(240, pose()), F(300, pose(TURN))
    ] });
    /* a short lean back and in again (the idle breaker) */
    V6.leo.defineAction('scopeback', { loop: false, then: 'scope', blink: true, still: 1, frames: [
      F(120, pose(HALF)), F(900, pose(Object.assign({ fl: 'r2' }, UP))), F(140, pose(HALF))
    ] });
    /* back from the slide: he lifts his head, blinks at the room, and bends down again */
    const OUT = o => pose(Object.assign({}, UP, o || {}));
    V6.leo.defineAction('scopeblink', { loop: false, then: 'scope', still: 6, frames: [
      F(120, pose(Object.assign({ ey: 'h' }, HALF))), F(240, OUT({ ey: 'h' })), F(100, OUT({ ey: 'c' })), F(140, OUT({ ey: 'h' })),
      F(100, OUT({ ey: 'c' })), F(80, OUT({ ey: 'h' })), F(780, OUT({ fl: 'r1' })), F(140, pose(HALF))
    ] });
    /* sat up at the bench before the slide goes in */
    V6.leo.defineAction('scopeup', { loop: true, blink: true, still: 0, frames: [F(600, pose(UP))] });
  }

  /* ------------------------------------------------------------ sprites
     All built once, outlined in ink, lit from the upper left. */
  const SPR = new Map();
  function once(key, fn) { let s = SPR.get(key); if (!s) { s = fn(); SPR.set(key, s); } return s; }
  function rows(r, pal, ax, ay) {
    const s = V6.sprite(r, pal, { outline: INK });
    s.ax = ax; s.ay = ay;
    return s;
  }

  /* the microscope, side on, its eyepiece toward him: the cup, the tube
     slanting down into the head, the arm on his side with the focus knob,
     the objective over the stage, the lamp under it, the foot */
  const SCOPE_ROWS = [
    'Et............',
    'Ett...........',
    '.tTtt.........',
    '..ttTHHHH.....',
    '..AAhhhhhJ....',
    '.AAa..or......',
    '.Aa...oo......',
    'KKa..SSSSSSS..',
    'Kka..sssssssss',
    '.AaBBBBlBBBB..',
    'bbbbbbbbbbbbd.'
  ];
  const SCOPE_PAL = { E: SL[2], t: SL[7], T: SL[9], H: SL[9], h: SL[8], J: SL[6], A: SL[8], a: SL[7], o: SL[5], r: RS[2],
    S: SL[4], s: SL[2], l: RS[3], K: SL[4], k: SL[3], B: SL[8], b: SL[6], d: SL[5] };
  const SCOPE = { slide: [6, 7], knob: [1, 7], lamp: [7, 9], w: 14, h: 11 };
  const scopeSprite = () => once('scope', () => rows(SCOPE_ROWS, SCOPE_PAL, 1, 1));   // at (x, y): the cup's top pixel

  /* the tall stool: a round seat side on, chrome legs splayed, a foot ring */
  const STOOL = { w: 12, h: 14 };
  function stoolSprite() {
    return once('stool', () => {
      const c = cols();
      let s = V6.make(STOOL.w, STOOL.h, g => {
        g.line(6, 2, 6, STOOL.h - 2, c.sl[4]);                               // the leg behind
        g.line(2, 2, 1, STOOL.h - 2, c.sl[7]); g.line(9, 2, 10, STOOL.h - 2, c.sl[6]);
        g.hl(1, 6, 10, c.sl[6]); g.hl(1, 6, 3, c.sl[7]);                      // the foot ring
        g.r(0, STOOL.h - 1, 3, 1, c.sl[2]); g.r(9, STOOL.h - 1, 3, 1, c.sl[2]);   // rubber feet
        g.r(0, 0, STOOL.w, 2, c.sl[2]); g.hl(0, 0, STOOL.w, c.sl[4]); g.p(0, 0, c.sl[5]);   // the seat
      });
      s = V6.outlined(s, INK);
      s.ax = 1; s.ay = 1;                    // at (x, y): the seat's top left
      return s;
    });
  }

  /* the conical flask: a neck, the shoulders, teal in its lower half, a
     highlight on the left; the bubble is painted each frame. Glass is its
     pale edges and a tint of the wall (saint11: transparency as edges and
     a highlight, never alpha) */
  const FLASK_ROWS = [
    '..abc..',
    '..aec..',
    '..aec..',
    '.aeeec.',
    'aeeeeec',
    'awwwwwc',
    'ahqqqqc',
    'aqqqqqc',
    'ddddddd'
  ];
  const FLASK = { w: 7, h: 9, surface: 5, bottom: 7 };          // rows of the liquid inside (art px)
  /* the bench's things are drawn at (x, y): their art's left at x, their
     outline's bottom row on y (the bench top's ink line) */
  const flaskSprite = () => once('flask', () => rows(FLASK_ROWS, {
    a: SL[8], b: SL[9], c: SL[6], e: SL[4], w: RS[3], q: RS[2], h: PAL.white, d: SL[6] }, 1, 10));

  /* a beaker, a little pale reagent in it */
  const beakerSprite = () => once('beaker', () => rows([
    'Aaaac',
    'aeeec',
    'aeeec',
    'awwwc',
    'ahqqc',
    'aqqqc',
    'ddddd'
  ], { A: SL[9], a: SL[8], c: SL[6], e: SL[4], w: PL[6], q: PL[5], h: PAL.white, d: SL[6] }, 1, 8));

  /* a wooden rack of three test tubes */
  const rackSprite = () => once('rack', () => rows([
    '.ac.ac.ac..',
    '.ec.wc.ec..',
    '.ec.fc.ec..',
    '.tc.fc.ec..',
    'LLLLLLLLLLL',
    'lqqlfflEEll',
    '.qq.ff.EE..',
    'Kk.......kK',
    'Kk.......kK'
  ], { a: SL[9], c: SL[6], e: SL[4], E: SL[4], w: FL[4], t: RS[3], q: RS[2], f: FL[2], L: WD[4], l: WD[3], K: WD[2], k: WD[1] }, 1, 10));

  /* the monitor with the analysis on it: a bar chart, no words */
  const MON = { w: 22, h: 18, screen: [2, 2, 18, 11] };
  function monitorSprite() {
    return once('monitor', () => {
      const c = cols();
      let s = V6.make(MON.w, MON.h, g => {
        g.r(0, 0, MON.w, 15, c.sl[1]); g.hl(0, 0, MON.w, c.sl[3]); g.vl(0, 0, 15, c.sl[2]);
        const [x, y, w, h] = MON.screen;
        g.r(x, y, w, h, c.rs[0]);
        g.vl(x + 1, y + 1, h - 2, c.rs[1]); g.hl(x + 1, y + h - 2, w - 2, c.rs[1]);    // the axes
        const bars = [4, 7, 5, 8, 3];
        bars.forEach((bh, i) => {
          const bx = x + 3 + i * 3, by = y + h - 2 - bh;
          g.vl(bx, by, bh, c.rs[3]); g.vl(bx + 1, by, bh, c.rs[2]);
        });
        g.p(x + w - 2, y + 1, c.rs[2]);                                     // the power light
        g.r(9, 15, 4, 2, c.sl[3]); g.vl(9, 15, 2, c.sl[4]);                  // the neck
        g.r(5, 17, 12, 1, c.sl[4]); g.hl(6, 17, 10, c.sl[5]);                // the foot
      });
      s = V6.outlined(s, INK);
      s.ax = 1; s.ay = MON.h + 1;           // at (x, y): left, its foot's outline on y
      return s;
    });
  }

  /* the knee on its stand: a leg form, bent at the knee, in the
     exoskeleton (as the panel's knee icon draws it): a strap round the
     thigh and one round the shin, the strut down its side, the round joint
     with its hub at the knee; the foot on a base */
  const kneeSprite = () => once('knee', () => rows([
    '.TTTTT......',
    '.LMMMMD.....',
    '.gggGGGE....',
    '.gGGGGGE....',
    '..LsMMMMD...',
    '...LsMMMMD..',
    '....ajjjjJ..',
    '...ajjjjjJJ.',
    '...jjjcCjJJ.',
    '...jjjCCJJJD',
    '...LjjjjJJD.',
    '...LsjjjJD..',
    '..LsMMMMD...',
    '..LsMMMD....',
    '.gggGGGE....',
    '.gGGGGGE....',
    '.LsMMMD.....',
    '.LsMMD......',
    '.LLMMMD.....',
    '.LLMMMMMD...',
    'BBBBBBBBBBB.',
    'bbbbbbbbbbb.'
  ], { T: PL[3], L: PL[5], M: PL[4], D: PL[3], s: SL[8], a: SL[9], j: SL[8], J: SL[6], c: RS[3], C: RS[1], g: RS[2], G: RS[1], E: RS[0],
    B: SL[4], b: SL[2] }, 1, 23));

  /* a reagent bottle, a jar, a binder */
  /* on the shelves (drawn like the bench's things: the outline's foot on y) */
  const bottleSprite = k => once('bottle' + k, () => rows([
    '.kk.',
    '.nn.',
    'BbbD',
    'Bwwd',
    'Bwwd',
    'Bbbd',
    'dddd'
  ], { k: SL[2], n: WD[1], B: WD[3], b: WD[2], D: WD[1], d: WD[1], w: k ? PAL.white : PL[6] }, 1, 8));
  const jarSprite = () => once('jar', () => rows([
    'kkkkk',
    'aeeec',
    'awwwc',
    'aqqqc',
    'ahqqc',
    'ddddd'
  ], { k: SL[3], a: SL[8], c: SL[6], e: SL[4], w: RS[3], q: RS[2], h: PAL.white, d: SL[6] }, 1, 7));
  function binderSprite(k) {
    const R = [[PL[4], PL[3], PL[2]], [RS[2], RS[1], RS[0]], [FL[2], FL[1], FL[0]], [SL[6], SL[5], SL[4]]][k % 4];
    return once('binder' + k, () => rows([
      'abc', 'abc', 'wwc', 'abc', 'abc', 'abc', 'abc', 'abc', 'abc', 'ccc'
    ], { a: R[0], b: R[1], c: R[2], w: PAL.white }, 1, 11));
  }
  /* a box of slides */
  const boxSprite = () => once('box', () => rows([
    'LLLLLLL',
    'lwwwwwk',
    'lllllkk',
    'kkkkkkk'
  ], { L: WD[4], l: WD[3], k: WD[2], w: PAL.white }, 1, 5));
  /* a wall shelf: a plank, lit along its top, and two brackets */
  function plankSprite(w) {
    return once('plank' + w, () => {
      const c = cols();
      let s = V6.make(w, 5, g => {
        g.hl(0, 0, w, c.wd[4]); g.hl(0, 1, w, c.wd[2]);
        for (const x of [3, w - 6]) for (let j = 0; j < 3; j++) g.hl(x + j, 2 + j, 3 - j, j ? c.wd[1] : c.wd[2]);
      });
      s = V6.outlined(s, INK);
      s.ax = 1; s.ay = 1;
      return s;
    });
  }
  /* the ceiling light: two rods, the fitting, its tube (lit or not) */
  function fixtureSprite(w, on) {
    return once('fix' + w + (on ? 'on' : 'off'), () => {
      const c = cols();
      let s = V6.make(w, 3, g => {
        g.hl(0, 0, w, c.sl[7]); g.hl(0, 1, w, c.sl[5]);
        g.hl(1, 2, w - 2, on ? c.white : c.sl[4]);
        if (on) g.hl(1, 2, 2, c.sl[9]);
      });
      s = V6.outlined(s, INK);
      s.ax = 1; s.ay = 1;
      return s;
    });
  }
  /* a school wall clock: a dark rim, a pale face, ticks at the quarters,
     the hands on the hour (an L, a clock's plainest shape at this size; the
     hour suits the sky), no numbers */
  const CLOCK_AT = { night: 9, dusk: 5, day: 3 };
  function clockSprite(sky) {
    return once('clock' + sky, () => {
      const c = cols(), R = 6, n = R * 2 + 1;
      let s = V6.make(n, n, g => {
        const disc = (r, k) => { for (let y = -r; y <= r; y++) { const hw = Math.floor(Math.sqrt((r + 0.4) * (r + 0.4) - y * y)); g.r(R - hw, R + y, hw * 2 + 1, 1, k); } };   // round, no lone pixel at the top
        disc(R, c.sl[2]);
        disc(R - 1, c.sl[9]);                                                // the face, lit from the upper left
        for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const d = Math.hypot(x - R, y - R); if (d <= R - 0.6 && d > R - 2.4 && x + y > n + 1) g.p(x, y, c.sl[8]); }
        for (const [x, y] of [[R, 2], [n - 3, R], [R, n - 3], [2, R]]) g.p(x, y, c.sl[5]);
        const h = CLOCK_AT[sky] || CLOCK_AT.night, ah = (h % 12) / 12 * Math.PI * 2;
        g.line(R, R, R, R - 4, c.sl[3]);                                       // the minute hand, on the 12
        g.line(R, R, R + Math.round(Math.sin(ah) * 3), R - Math.round(Math.cos(ah) * 3), c.ink);
        g.p(R, R, c.ink);
      });
      s = V6.outlined(s, INK);
      s.ax = R + 1; s.ay = R + 1;              // at (x, y): its centre
      return s;
    });
  }
  /* the radiator under the window: an iron grille of fins on short feet */
  function radiatorSprite(w) {
    return once('rad' + w, () => {
      const c = cols();
      let s = V6.make(w, 11, g => {
        g.r(0, 0, w, 9, c.sl[2]);
        for (let x = 0; x < w; x += 2) { g.vl(x, 0, 9, c.sl[4]); g.p(x, 0, c.sl[5]); }
        g.hl(0, 0, w, c.sl[5]);
        g.r(1, 9, 2, 2, c.sl[2]); g.r(w - 3, 9, 2, 2, c.sl[2]);
      });
      s = V6.outlined(s, INK);
      s.ax = 1; s.ay = 12;
      return s;
    });
  }

  /* ------------------------------------------------------------ the slide under the microscope
     Generic cells and a few fibres on a pale field, nothing more: rendered
     sharp each frame into a small surface, then shown through the inset's
     circle, block by block while it comes into focus (8, 4, 2, then 1 px). */
  const CELLS = [
    { x: 4, y: 6, k: 1, sp: 0.62, dx: 1, dy: 0 },
    { x: 27, y: 3, k: 0, sp: 0.55, dx: 1, dy: 1 },
    { x: 40, y: 19, k: 2, sp: 0.7, dx: 1, dy: 0 },
    { x: 17, y: 22, k: 0, sp: 0.48, dx: 1, dy: -1 },
    { x: 36, y: 37, k: 1, sp: 0.66, dx: 1, dy: 0 },
    { x: 6, y: 38, k: 2, sp: 0.58, dx: 1, dy: 0 },
    { x: 22, y: 46, k: 2, sp: 0.52, dx: 1, dy: -1 },
    { x: 47, y: 4, k: 3, sp: 0.5, dx: 1, dy: 0 },
    { x: 12, y: 14, k: 3, sp: 0.6, dx: 1, dy: 1 },
    { x: 30, y: 28, k: 3, sp: 0.44, dx: 1, dy: 0 },
    { x: 44, y: 47, k: 3, sp: 0.56, dx: 1, dy: -1 }
  ];
  const TILE = 52;                                 // the slide repeats every 52 px as it drifts
  /* the cells, drawn as pixel artists draw them small (pixnote: 1 px
     outlines, a 2 x 2 to 3 x 2 nucleus, a catch of light at the upper left):
     a membrane, the cytoplasm, the nucleus; k 3 is a speck of debris */
  const CELL_ROWS = [
    ['..aaaaa..', '.abbbbba.', 'abwbbbbba', 'abbbbnnba', 'abbbbnnba', '.abbbbba.', '..aaaaa..'],
    ['...aaaa...', '.aabbbbaa.', 'abwbbbbbba', 'abbbnnnbba', 'abbbnnnbba', 'abbbbbbbba', '.aabbbbaa.', '...aaaa...'],
    ['.aaaa.', 'awbbba', 'abnnba', 'abnnba', '.aaaa.'],
    ['aa', 'a.']
  ];
  function cellSprite(k) {
    return once('cell' + k, () => {
      const s = V6.sprite(CELL_ROWS[k], { a: RS[1], b: RS[2], n: RS[0], w: PAL.white });
      s.ax = s.W >> 1; s.ay = s.H >> 1;
      return s;
    });
  }

  /* ------------------------------------------------------------ the scene */
  V6.scene('lab', {
    kind: 'room', topic: 'research', title: 'Lab', zoom: 1, fxIn: 'push', fxOut: 'push',
    create(ctx) { return create(ctx); }
  });

  function create(ctx) {
    const layer = ctx.layer;
    let W = V6.stage.W, H = V6.stage.H;
    let Lo = null, bgOn = null, bgOff = null, bgKey = '';
    const L = V6.leo ? V6.leo.make({ outfit: 'research', surface: 'tile', x: 0, y: 0, facing: 1 }) : null;
    if (L) L.set('scope');
    const st = {
      phase: 'off', t0: 0, popAt: -9, focus: 3, inset: false, slideAt: -9, slideOn: true, leaned: false,
      nextBreak: 0, byKey: false, idle: 0, bed: null, prevKey: '', bubbleAt: 0, bubbleStart: -9, bubbleN: 0, flickAt: 0, flickT0: -9
    };

    /* the knob's sound and the slide's focus follow his frames exactly */
    if (V6.leo && V6.leo.onFrame) V6.leo.onFrame((who, action, k) => {
      if (who !== L) return;
      const key = action + ':' + k, prev = st.prevKey;
      st.prevKey = key;
      if (action === 'scopefocus') {
        if (k === 0) { st.popAt = V6.t; st.focus = 0; st.inset = true; }
        else { st.focus = k; knob(); }
      } else if (action === 'scope' && prev.indexOf('scope:') === 0 && prev !== key) knob();
    });
    function knob() { if (Lo) V6.sound.play('lab.knob', { x: Lo.cup[0] + 1 }); }

    /* ---------------------------------------------------- the door into the microscope
       (see the header). on: lit now; held: a finger's first tap keeps it lit */
    const MW = V6.micro && V6.micro.words, DW = MW && MW.door;
    const door = { key: 'lab:scope', seed: 607, on: false, held: false, was: false, btn: null, eye: null, card: null, desc: null };
    let finger = !!(window.matchMedia && matchMedia('(hover: none)').matches);
    const isLit = () => !!DW && (V6.hot.state(door.key).lit || door.held);
    function makeDoor() {
      const el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
      const opts = cls => ({ x: 0, y: 0, w: 8, h: 8, label: DW.title, plate: 'none', className: 'hot--lab hot--door ' + cls, onActivate: pressDoor });
      door.btn = V6.ui.hotspot(layer, opts('hot--scope'));
      door.eye = V6.ui.hotspot(layer, opts('hot--eye'));
      door.eye.tabIndex = -1; door.eye.hidden = true;                      // one Tab stop for the pair
      door.btn.dataset.door = 'scope'; door.eye.dataset.door = 'inset';
      for (const b of [door.btn, door.eye]) {
        V6.hot.track(b, door.key);
        for (const n of ['pointerenter', 'pointerleave', 'focus', 'blur']) b.addEventListener(n, lightDoor);   // after track's own
        b.addEventListener('pointerdown', e => { door.was = door.held; if (e.pointerType !== 'mouse') { door.held = true; lightDoor(); } });
        b.addEventListener('pointercancel', () => { door.held = false; lightDoor(); });
      }
      const d = door.desc = el('span'); d.id = 'lab-door'; d.hidden = true;
      d.textContent = DW.line + ' ' + DW.act[0].toUpperCase() + DW.act.slice(1) + '.';
      layer.appendChild(d);
      for (const b of [door.btn, door.eye]) b.setAttribute('aria-describedby', d.id);
      const c = door.card = el('span', 'plate plate--top lab-card');
      c.setAttribute('aria-hidden', 'true');
      const t = el('span', 'card-t'), l = el('span', 'card-l'), a = el('span', 'card-a');
      t.textContent = DW.title; l.textContent = DW.line;
      c.append(t, l, a); layer.appendChild(c);
      /* what the pointer is, and a tap anywhere else puts the card away */
      document.addEventListener('pointerdown', e => {
        finger = e.pointerType === 'touch' || e.pointerType === 'pen';
        if (door.held && !(e.target.closest && e.target.closest('.hot--door'))) { door.held = false; lightDoor(); }
      }, true);
      document.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') finger = false; }, true);
    }
    /** the card comes and goes with the light (the canvas reads isLit() itself) */
    function lightDoor() {
      if (!door.card) return;
      const on = isLit() && !layer.hidden;
      if (on === door.on) return;
      door.on = on;
      door.card.classList.toggle('on', on);
      if (on) { seatCard(); if (V6.load) V6.load.soon('micro'); }
    }
    function pressDoor(ev) {
      const tap = !!(ev && ev.detail > 0), first = finger && tap && !door.was;
      door.was = door.held;
      if (first) { if (V6.ui.say) V6.ui.say(DW.title + '. ' + door.desc.textContent); return; }
      st.byKey = !tap;
      door.held = false;
      V6.go({ view: 'micro', place: 'slide' });
    }
    /** the inset's outer circle, lit or not, or null while it is not there */
    function eyeBox() {
      if (!st.inset || !Lo.inset) return null;
      const I = Lo.inset, r = I.r + 2;
      return { x: I.x - r, y: I.y - r, w: r * 2 + 1, h: r * 2 + 1 };
    }
    /** where the card stands, in the room's own px: over the inset, beside it, or
        without its line, the first that fits what the HUD and the panel leave and
        covers neither the door nor him. The tail points at the inset, or at the
        microscope where there is none */
    function seatCard() {
      const c = door.card, px = V6.stage.px || 2, T = V6.stage.T || 2, dpr = V6.stage.dpr || 1;
      if (!c || !Lo) return;
      const lo = Lo, snap = v => Math.round(v * dpr) / dpr, rnd = v => Math.round(v);
      const scope = V6.hot.box(scopeSprite(), lo.cup[0], lo.cup[1], 1), at = eyeBox() || scope;
      const him = { x: lo.Lx - 9, y: lo.Ly - 37, w: 19, h: 38 };
      const free = { x0: 4, y0: lo.top + 1, x1: W - lo.right - 4, y1: H - lo.bot - 2 };
      const hits = (b, o) => b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y;
      const cx = at.x + at.w / 2, cy = at.y + at.h / 2, gap = Math.max(2, Math.ceil(2 * T / px) + 1);
      c.querySelector('.card-a').textContent = (finger ? MW.tap : MW.click) + ' ' + DW.act;
      let best = null, last = null;
      for (const bare of [false, true]) {
        c.querySelector('.card-l').hidden = bare;
        for (const [side, wide, tight] of [['top', 150], ['top', 150, 1], ['right', 150], ['right', 110], ['right', 78], ['left', 150], ['left', 96]]) {
          if (best) break;
          c.style.maxWidth = wide * T + 'px';
          const r = c.getBoundingClientRect(), w = Math.ceil(r.width / px), h = Math.ceil(r.height / px);
          if (!w) return;
          const b = { w, h, x: rnd(cx - w / 2), y: rnd(cy - h / 2) };
          if (side === 'top') { b.y = at.y - gap - h + (tight || 0); b.x = clamp(b.x, free.x0, free.x1 - w); if (hits(b, him)) b.x = him.x + him.w; }
          else { b.x = side === 'right' ? at.x + at.w + gap : at.x - gap - w; b.y = clamp(b.y, free.y0, free.y1 - h); if (hits(b, him)) b.y = him.y - h; }
          const fits = b.x >= free.x0 && b.x + w <= free.x1 && b.y >= free.y0 - (tight || 0) && b.y + h <= free.y1 && !hits(b, scope) && !hits(b, at) && !hits(b, him);
          last = { side, wide, bare, b };
          if (fits) best = last;
        }
        if (best) break;
      }
      if (!best) {                                        // a very low room: over the door as far up as it goes, without its line
        best = last; best.side = 'top'; best.wide = 150; c.style.maxWidth = 150 * T + 'px';
        const r = c.getBoundingClientRect(); best.b.w = Math.ceil(r.width / px); best.b.h = Math.ceil(r.height / px);
        best.b.x = clamp(rnd(cx - best.b.w / 2), free.x0, Math.max(free.x0, free.x1 - best.b.w)); best.b.y = Math.max(free.y0, at.y - gap - best.b.h);
      }
      const { side, b } = best;
      c.classList.remove('plate--top', 'plate--right', 'plate--left');
      c.classList.add('plate--' + side);
      c.style.left = snap(b.x * px) + 'px'; c.style.top = snap(b.y * px) + 'px';
      const n = side === 'top' ? b.w : b.h, off = side === 'top' ? cx - b.x : cy - b.y;
      c.style.setProperty(side === 'top' ? '--tx' : '--ty', clamp(Math.round(off * px / T - 1.5), 2, Math.round(n * px / T) - 5) * T + 'px');
      door.at = best;
    }
    /** the journey's files, fetched when nothing else is going on */
    function fetchSoon() {
      clearTimeout(st.idle);
      if (!DW || !V6.load) return;
      const go = () => { if (!layer.hidden) V6.load.soon('micro'); };
      st.idle = setTimeout(() => { if (window.requestIdleCallback) window.requestIdleCallback(go, { timeout: 3000 }); else go(); }, 1200);
    }
    if (DW && V6.hot && V6.hot.track) makeDoor();

    /* ---------------------------------------------------- the entries' props */
    const D = () => V6.data || { entries: [], byTopic: () => [] };
    const cardList = () => D().byTopic('research').map(e => e.i);
    const props = [
      { key: 'lab:aducanumab', slug: 'aducanumab', spr: monitorSprite, seed: 611 },
      { key: 'lab:genuvalens', slug: 'genuvalens', spr: kneeSprite, seed: 617 }
    ];
    props.forEach(p => {
      const e = D().entries.find(x => x.slug === p.slug);
      p.i = e ? e.i : null;
      if (p.i === null) return;
      p.btn = V6.ui.hotspot(layer, {
        x: 0, y: 0, w: 8, h: 8, label: e.t, plate: 'top', className: 'hot--lab',
        onActivate: () => V6.go({ entry: p.i }, { list: cardList() })
      });
      p.btn.dataset.entry = p.slug;
      if (V6.hot && V6.hot.track) V6.hot.track(p.btn, p.key);
    });

    /* ---------------------------------------------------- layout
       Wide: the window and the radiator on the left wall, him on the stool
       a third of the way across what the panel leaves, the bench from his
       knees to the right edge with the microscope, the glassware, the
       monitor, the knee and the rack; two shelves over the bench; the light
       hanging over the middle (lower in a tall room); the inset up and to the
       right of the eyepiece; a clock over the window when there is room.
       Tall (a phone, the panel a bottom sheet): the same, packed into the
       top part above the sheet. */
    /** what the HUD leaves, and the panel once it is open. Coming back from the
        microscope the page is still dressed for the journey while this scene draws
        its first frame, the one the film lands in (main.js, route: the HUD is
        synced after it), and safe() is the journey's: the HUD is measured as it is
        about to be, or the film would aim at a room that then moves */
    function margins() {
      const none = { top: 0, bottom: 0, right: 0 }, root = document.documentElement, trip = root.dataset.trip;
      const safe = V6.ui.safe ? V6.ui.safe() : none, guess = () => (V6.ui.panel && V6.ui.panel.guess ? V6.ui.panel.guess('research') : safe);
      if (!trip) return [safe, guess()];
      delete root.dataset.trip;
      const px = V6.stage.px || 2, vh = innerHeight, m = { top: 0, bottom: 0, right: safe.right }, phone = matchMedia('(max-width: 759px)').matches;
      for (const q of ['.hud-name', '#tabs', '#vars-toggle', '#vars-body']) {
        const e = document.querySelector(q), r = e && !e.hidden ? e.getBoundingClientRect() : null;
        if (!r || !r.height || (phone && q === '#vars-body')) continue;
        if (r.top + r.height / 2 < vh / 2) m.top = Math.max(m.top, Math.ceil(r.bottom / px)); else m.bottom = Math.max(m.bottom, Math.ceil((vh - r.top) / px));
      }
      const g = guess(), folds = V6.ui.panel && V6.ui.panel.clash && V6.ui.panel.clash();
      root.dataset.trip = trip;
      return [m, { top: m.top, right: g.right, bottom: folds ? g.bottom : Math.max(g.bottom || 0, m.bottom) }];
    }
    function lay() {
      W = V6.stage.W; H = V6.stage.H;
      const [s, gs] = margins();
      const top = Math.max(s.top, gs.top || 0), right = Math.max(s.right || 0, gs.right || 0);
      let bot = gs.bottom || 0;
      const tall = H > W * 1.1;
      // the variations sheet, opened over the room on a phone, is there for a moment: the room waits under it
      if (Lo && Lo.W === W && Lo.H === H && st.phase !== 'off' && matchMedia('(max-width: 759px)').matches && document.documentElement.classList.contains('vars-open')) bot = Lo.bot;
      /* on a phone the guess is the sheet's most (about 58 % of the height);
         this topic's sheet, two entries long, comes out shorter. Once it has
         opened, the room keeps where the guess put it rather than dropping
         to the sheet's real top under him (it moves for a new stage size) */
      if (tall && Lo && Lo.W === W && Lo.H === H && V6.ui.panel && V6.ui.panel.isOpen()) bot = Math.max(bot, Lo.bot);
      const lo = { W, H, top, bot, right };
      lo.tall = tall;
      lo.x1 = Math.max(150, W - right);
      lo.FY = clamp(H - bot - 4, Math.min(H - 8, top + 46), H - 8);   // the floor's lit row (never so high that his head is under the HUD)
      const air = lo.FY - top;                             // the height the room has: about 65 above the sheet on a short phone, 100 and more elsewhere
      lo.Ly = lo.FY - 8;                                   // his ground row: the stool's foot ring
      lo.Lx = Math.round(clamp(lo.x1 * (lo.tall ? 0.3 : 0.36), 40, lo.x1 - 110));
      lo.BY = lo.Ly - 10;                                  // the bench top's lit row
      lo.bx0 = lo.Lx + 7;                                  // its front edge, over his knees
      lo.cup = [lo.Lx + 9, lo.Ly - 22];                    // the eyepiece's cup
      lo.slide = [lo.cup[0] + SCOPE.slide[0], lo.cup[1] + SCOPE.slide[1]];
      lo.ceil = Math.max(4, top - 6);                      // the ceiling's lowest row
      /* the inset: what he sees through the eyepiece, up and to the right of
         it, two lines opening from his eye to its rim; under the ceiling,
         clear of the panel and of the things on the bench */
      /* in a low room (a phone's sheet) it shrinks to what is left over the bench,
         and where that is less than K.R[1] there is none, only him at work */
      const over = Math.max(top, lo.ceil + 6) + 1, R = Math.min(K.R[0], (lo.cup[1] - 12 - over) >> 1);
      lo.inset = R < K.R[1] ? null : {
        x: clamp(lo.cup[0] + 9 + R, R + 3, lo.x1 - R - 3),
        y: clamp(lo.cup[1] - R - (lo.tall ? 12 : 17), over + R, lo.cup[1] - R - 12),   // on a phone as low as it goes: the door's card stands over it
        r: R
      };
      /* along the bench, left to right (each at its outline's foot, the bench top's ink line) */
      const bx = lo.cup[0] + SCOPE.w + 3, by = lo.BY - 1;
      lo.flask = [bx, by];
      lo.beaker = [bx + 9, by];
      lo.monitor = [bx + 17, by];
      lo.knee = [bx + 17 + MON.w + 5, by];
      lo.rack = [lo.knee[0] + 15, by];
      if (lo.rack[0] + 12 > lo.x1 - 2) lo.rack = null;
      /* the shelves over the bench, right of the inset */
      const shx = lo.inset ? lo.inset.x + R + 6 : lo.knee[0] - 6, shw = Math.min(lo.x1 - 4 - shx, 64);
      lo.shelves = shw >= 30 && air >= 70 ? { x: shx, w: shw, y1: air >= 80 ? lo.BY - 50 : null, y2: lo.BY - 31 } : null;   // one shelf where two would be behind the HUD
      /* the window on the left wall, the radiator under it */
      const ww = lo.tall ? 32 : 36, wh = clamp(air - 40, 17, lo.tall ? 28 : 30);
      lo.win = { x: clamp(lo.Lx - 30 - ww, 6, 60), y: Math.max(lo.ceil + 10, lo.Ly - 44 - wh), w: ww, h: wh };
      if (lo.win.x + ww > lo.Lx - 8) lo.win.x = Math.max(4, lo.Lx - 8 - ww);
      lo.rad = lo.win.x + ww + 8 < lo.Lx - 6 || !lo.tall ? { x: lo.win.x + 2, w: ww - 4 } : null;
      /* the light, hanging over the middle of the bench */
      /* (a tall room hangs it lower, on longer rods, so its light stays on the bench) */
      lo.fix = { x: clamp(Math.round((lo.Lx + lo.x1) / 2) - 13, lo.Lx - 4, lo.x1 - 30), y: Math.max(lo.ceil + 5, top + 2, lo.BY - 92), w: 26 };
      /* a wall clock over the window when there is room for it */
      const gap = lo.win.y - (lo.ceil + 4);
      lo.clock = gap >= 20 ? { x: lo.win.x + (lo.win.w >> 1), y: lo.ceil + 4 + (gap >> 1) } : null;
      lo.key = [W, H, top, bot, right].join(',');
      Lo = lo;
      bgKey = '';
      if (L) { L.x = lo.Lx; L.y = lo.Ly; L.facing = 1; }
      placeSpots();
    }
    function placeSpots() {
      if (!Lo || !V6.hot) return;
      props.forEach(p => {
        if (!p.btn) return;
        const at = p.slug === 'aducanumab' ? Lo.monitor : Lo.knee;
        const b = V6.hot.box(p.spr(), at[0], at[1], 2);
        V6.ui.move(p.btn, b.x, b.y, b.w, b.h);
      });
      if (!door.btn) return;
      const b = V6.hot.box(scopeSprite(), Lo.cup[0], Lo.cup[1], 2);
      V6.ui.move(door.btn, b.x, b.y, b.w, b.h);
      placeEye();
      if (door.on) seatCard();
    }
    /** the inset's button is there when the inset is */
    function placeEye() {
      const e = door.eye && eyeBox();
      if (!door.eye || door.eye.hidden === !e) { if (e) V6.ui.move(door.eye, e.x, e.y, e.w, e.h); return; }
      door.eye.hidden = !e;
      if (e) V6.ui.move(door.eye, e.x, e.y, e.w, e.h);
      if (door.on) seatCard();
    }

    /* ---------------------------------------------------- the cached room
       Two copies: the ceiling light on (its pool of light on the wall and the
       bench, one palette step up with a checker edge) and off (the flicker). */
    let LIGHT = null;
    function lightMap() {
      if (LIGHT) return LIGHT;
      const m = {};
      for (let i = 0; i < SL.length - 1; i++) m[col(SL[i])] = col(SL[i + 1]);
      return (LIGHT = m);
    }
    function buildBg() {
      const lo = Lo, sky = V6.sky, key = lo.key + '|' + sky;
      if (bgOn && bgKey === key) return;
      bgKey = key;
      if (!bgOn || bgOn.W !== W || bgOn.H !== H) { bgOn = new V6.Surface(W, H); bgOff = new V6.Surface(W, H); }
      paintRoom(bgOff, sky, false);
      paintRoom(bgOn, sky, true);
    }
    function paintRoom(g, sky, on) {
      const lo = Lo, c = cols(), day = sky === 'day';
      const wall = day ? c.sl[4] : c.sl[3], wall2 = day ? c.sl[3] : c.sl[2];
      /* the wall: paint above, tiles from a little over the bench top down
         (the splashback), a teal band along their top */
      g.buf.fill(wall);
      const tile0 = lo.BY - 8;
      for (let y = tile0; y < lo.FY; y++) {
        const ty = y - tile0;
        for (let x = 0; x < W; x++) {
          const row = Math.floor(ty / 4), tx = (x + (row & 1) * 3) % 6;
          g.buf[y * W + x] = ty % 4 === 3 || tx === 0 ? (day ? c.sl[4] : c.sl[3]) : (day ? c.sl[5] : c.sl[4]);
        }
      }
      g.hl(0, tile0 - 2, W, c.rs[1]); g.hl(0, tile0 - 1, W, c.rs[0]);
      /* the ceiling: panels in the dark, their seams, its lit lip */
      g.r(0, 0, W, lo.ceil + 1, c.sl[1]);
      for (let x = 7; x < W; x += 16) g.vl(x, 0, lo.ceil + 1, c.sl[0]);
      g.hl(0, lo.ceil + 1, W, c.sl[2]); g.hl(0, lo.ceil + 2, W, c.ink);
      for (let x = 0; x < W; x++) if ((x + lo.ceil) & 1) g.p(x, lo.ceil + 3, wall2);
      if (on && !day) pool(g);                            // on the bare wall, under everything that hangs on it (by day the window floods the room: no pool to see)
      /* the light's rods */
      for (const x of [lo.fix.x + 3, lo.fix.x + lo.fix.w - 4]) g.vl(x, lo.ceil + 1, lo.fix.y - lo.ceil - 1, c.sl[5]);
      g.spr(fixtureSprite(lo.fix.w, on), lo.fix.x, lo.fix.y);
      /* the floor: square tiles lying away from us, the rows deeper toward us
         (2 px by the wall, 9 near) and their seams spreading a little, so it
         reads as a floor and not as another wall; 1 px seams, darker toward us */
      g.hl(0, lo.FY, W, c.sl[5]);
      const mid = Math.round(lo.x1 / 2), across = 12;
      for (let y = lo.FY + 1, row = 0; y < H; row++) {
        const deep = Math.min(9, 2 + (row >> 1)), near = y - lo.FY >= 10, tile = near ? c.sl[2] : c.sl[3], seam = near ? c.sl[1] : c.sl[2];
        for (let j = 0; j < deep && y < H; j++, y++) {
          g.hl(0, y, W, tile);
          const w = across * (1 + (y - lo.FY) / 150);
          for (let k = -Math.ceil(mid / w); mid + k * w < W; k++) g.p(Math.round(mid + k * w), y, seam);
        }
        if (y < H) g.hl(0, y++, W, seam);
      }
      g.r(0, lo.FY - 2, W, 2, c.sl[2]); g.hl(0, lo.FY - 2, W, c.sl[4]);       // the skirting
      /* the window, the radiator under it, the clock over it */
      drawWindow(g, sky);
      if (lo.rad) g.spr(radiatorSprite(lo.rad.w), lo.rad.x, lo.FY);
      if (lo.clock) g.spr(clockSprite(sky), lo.clock.x, lo.clock.y);
      /* the shelves and what is on them */
      if (lo.shelves) {
        const S = lo.shelves, end = S.x + S.w - 3;
        if (S.y1 !== null) g.spr(plankSprite(S.w), S.x, S.y1);
        g.spr(plankSprite(S.w), S.x, S.y2);
        /* the top shelf: brown reagent bottles, a jar of teal, a box of slides */
        let x = S.x + 3;
        if (S.y1 !== null) {
          for (let k = 0; k < 3 && x + 4 <= end; k++, x += 6) g.spr(bottleSprite(k === 1 ? 0 : 1), x, S.y1 - 1);
          if (x + 5 <= end) { g.spr(jarSprite(), x + 1, S.y1 - 1); x += 9; }
          if (x + 7 <= end) g.spr(boxSprite(), x, S.y1 - 1);
        }
        /* the lower shelf: binders, one leaning, a bottle */
        x = S.x + 4;
        for (let k = 0; k < 4 && x + 3 <= end; k++, x += 4) g.spr(binderSprite(k), x, S.y2 - 1);
        x += 4;
        if (x + 4 <= end) { g.spr(bottleSprite(1), x, S.y2 - 1); x += 7; }
        if (x + 5 <= end) g.spr(jarSprite(), x, S.y2 - 1);
      }
      /* the bench: the resin top from over his knees, cabinets under it */
      const bx0 = lo.bx0, cx0 = bx0 + 4;
      g.r(cx0, lo.BY + 3, W - cx0, lo.FY - lo.BY - 3, c.wd[2]);
      for (let x = cx0; x < W; x += 15) {
        g.vl(x, lo.BY + 3, lo.FY - lo.BY - 5, c.wd[1]);                  // the doors' seams
        g.vl(x + 1, lo.BY + 4, lo.FY - lo.BY - 7, c.wd[3]);
        g.hl(x + 1, lo.BY + 4, 13, c.wd[3]);
        g.r(x + 11, lo.BY + 7, 2, 1, c.sl[6]);                           // a handle
      }
      g.r(cx0, lo.FY - 2, W - cx0, 2, c.wd[0]);                          // the toe kick
      g.vl(cx0 - 1, lo.BY + 3, lo.FY - lo.BY - 3, c.ink);
      g.r(bx0, lo.BY, W - bx0, 3, c.sl[1]); g.hl(bx0, lo.BY, W - bx0, c.sl[4]); g.hl(bx0, lo.BY + 1, W - bx0, c.sl[2]);
      g.hl(bx0, lo.BY - 1, W - bx0, c.ink); g.vl(bx0 - 1, lo.BY, 3, c.ink); g.hl(bx0 - 1, lo.BY + 3, W - bx0 + 1, c.ink);
      /* on the bench (the microscope, the monitor and the knee are drawn each frame) */
      if (!door.btn) g.spr(scopeSprite(), lo.cup[0], lo.cup[1]);
      g.spr(flaskSprite(), lo.flask[0], lo.flask[1]);
      g.spr(beakerSprite(), lo.beaker[0], lo.beaker[1]);
      if (lo.rack) g.spr(rackSprite(), lo.rack[0], lo.rack[1]);
      /* the stool */
      g.spr(stoolSprite(), lo.Lx - 6, lo.Ly - 6);
    }
    /* the light's pool: the tube's glow on the painted wall (down to the tiles'
       teal band), spreading from under the fitting and rounding in over the
       bench, everything in it a palette step up, a checker at its edge (the
       hut's stove light) */
    function pool(g) {
      const lo = Lo, map = lightMap();
      const cx = lo.fix.x + (lo.fix.w >> 1), cy = lo.fix.y + 3, rx = 66, ry = Math.max(40, lo.BY - lo.fix.y + 8);
      const yEnd = lo.BY - 11;
      for (let y = cy; y <= Math.min(yEnd, cy + ry); y++) {
        const dy = (y - cy) / ry, reach = (lo.fix.w >> 1) + 2 + (y - cy) * 1.7;      // the spread: 5 px out for every 3 down
        for (let x = Math.max(0, cx - rx); x <= Math.min(W - 1, cx + rx); x++) {
          const dx = (x - cx) / rx, d = dx * dx + dy * dy, a = (x - cx) / reach, v = d * d + a * a * a * a;   // the two edges meet in a round shoulder
          if (v >= 1 || (v > 0.56 && ((x + y) & 1))) continue;
          const k = y * W + x, to = map[g.buf[k]];
          if (to !== undefined) g.buf[k] = to;
        }
      }
    }
    /* the window: a pale frame, four panes onto the night (or the day): the
       sky's bands, stars and the moon after dark, the pines, the snow */
    function drawWindow(g, sky) {
      const w = Lo.win, c = cols();
      drawWindowView(g, sky);
      g.box(w.x, w.y, w.w, w.h, c.ink);
      g.box(w.x + 1, w.y + 1, w.w - 2, w.h - 2, c.sl[6]);
      g.hl(w.x + 1, w.y + 1, w.w - 2, c.sl[8]); g.vl(w.x + 1, w.y + 1, w.h - 2, c.sl[8]);
      const mx = w.x + (w.w >> 1), my = w.y + (w.h >> 1);
      g.vl(mx, w.y + 2, w.h - 4, c.sl[6]); g.hl(w.x + 2, my, w.w - 4, c.sl[6]);
      g.box(w.x - 3, w.y + w.h - 1, w.w + 6, 4, c.ink);                  // the sill
      g.r(w.x - 2, w.y + w.h, w.w + 4, 2, c.sl[7]); g.hl(w.x - 2, w.y + w.h + 1, w.w + 4, c.sl[5]);
    }
    function drawWindowView(g, sky) {
      const w = Lo.win, S = V6.skyPal(sky), c = cols();
      const x0 = w.x + 2, y0 = w.y + 2, vw = w.w - 4, vh = w.h - 4, hz = y0 + Math.round(vh * 0.68);
      for (let y = y0; y < hz; y++) {
        const u = (y - y0) / Math.max(1, hz - y0), k = Math.min(S.sky.length - 1, Math.floor(u * S.sky.length));
        const k2 = Math.min(S.sky.length - 1, k + 1), seam = u * S.sky.length - k > 0.75;
        for (let x = x0; x < x0 + vw; x++) g.p(x, y, seam && ((x + y) & 1) ? S.sky[k2] : S.sky[k]);
      }
      if (sky === 'night') for (let i = 0; i < 6; i++) g.p(x0 + 1 + Math.floor(hash(i, 1, 83) * (vw - 2)), y0 + 1 + Math.floor(hash(i, 2, 83) * (hz - y0 - 6)), S.star[i % 3 ? 1 : 2]);
      if (sky !== 'day') V6.fx.moon(g, x0 + vw - 6, y0 + 5, { r: 2, phase: 'full', sky, halo: false });
      g.push(0, 0, [x0, y0, vw, vh]);
      for (let x = x0 + 1; x < x0 + vw + 3; x += 3 + Math.floor(hash(x, 5, 83) * 3)) {
        const ph = 4 + Math.floor(hash(x, 3, 83) * 5);
        for (let j = 0; j < ph; j++) { const hw = Math.floor(j / 2); g.hl(x - hw, hz - ph + j, hw * 2 + 1, S.tree[sky === 'day' ? 2 : 1]); }
      }
      g.pop();
      g.hl(x0, hz, vw, S.snow[2]);
      for (let y = hz + 1; y < y0 + vh; y++) g.hl(x0, y, vw, y === hz + 1 ? S.snow[1] : S.snow[0]);
      const mx = w.x + (w.w >> 1), my = w.y + (w.h >> 1);
      g.vl(mx, w.y + 2, w.h - 4, c.sl[6]); g.hl(w.x + 2, my, w.w - 4, c.sl[6]);
    }

    /* ---------------------------------------------------- the moving parts */
    /* snow falling past the window */
    function windowSnow(g, t) {
      const w = Lo.win, n = Lo.tall ? K.flakes[1] : K.flakes[0], S = V6.skyPal(), c = col(S.snow[2]);
      const x0 = w.x + 2, y0 = w.y + 2, vw = w.w - 4, vh = w.h - 4, mx = w.x + (w.w >> 1), my = w.y + (w.h >> 1);
      for (let i = 0; i < n; i++) {
        const sp = 8 + hash(i, 2, 79) * 4;
        const y = y0 + Math.floor((hash(i, 3, 79) * vh + sp * t) % vh);
        const x = x0 + Math.floor(hash(i, 1, 79) * vw) + (V6.motion ? Math.round(Math.sin(t * 1.3 + i * 2.1)) : 0);
        if (x === mx || y === my || x < x0 || x >= x0 + vw) continue;
        put(g, x, y, c);
      }
    }
    /* a bubble rising through the flask's teal, now and then */
    function bubble(g, t) {
      if (!V6.motion) return;
      if (t >= st.bubbleAt) {
        st.bubbleN++;
        st.bubbleStart = t;
        st.bubbleAt = t + K.bubble[0] + hash(st.bubbleN, 7, 41) * (K.bubble[1] - K.bubble[0]);
        if (st.bubbleN % K.bubbleHeard === 1) V6.sound.play('lab.bubble', { x: Lo.flask[0] + 2 });
      }
      const k = Math.floor((t - st.bubbleStart) / K.bubbleStep);
      const fx = Lo.flask[0], row0 = Lo.flask[1] - FLASK.h, y = row0 + FLASK.bottom - k;   // art row r is at y0 + r
      if (k >= 0 && y >= row0 + FLASK.surface) put(g, fx + 3 + (k & 1), y, cols().white);
    }
    /* the ceiling light, now and then: off, on, off again, then on */
    function lightOn(t) {
      if (!V6.motion) return true;
      if (t >= st.flickAt) { st.flickT0 = t; st.flickAt = t + K.flicker[0] + Math.random() * (K.flicker[1] - K.flicker[0]); }
      const u = t - st.flickT0, f = K.flick;
      return !(u >= 0 && (u < f[0] || (u >= f[1] && u < f[2])));
    }

    /* ---------------------------------------------------- the inset */
    let FIELD = null, FIELD0 = null, MASK = null, RING = null, WIDE = null;
    /** a round glass of outer radius R: the mask of its picture and its ring, an ink
        edge, a 2 px bezel lit at the upper left and shaded at the lower right, an
        ink lip; lit (the door under the pointer): the bezel two steps lighter */
    function glassOf(R, lit) {
      const r = R - 3, n = r * 2 + 1, m = R * 2 + 1, c = cols(), up = lit ? 2 : 0;
      const mask = new Uint8Array(n * n), ring = new V6.Surface(m, m);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (Math.hypot(x - r, y - r) <= r + 0.4) mask[y * n + x] = 1;
      for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
        const dx = x - R, dy = y - R, d = Math.sqrt(dx * dx + dy * dy);
        if (d > R + 0.45 || d <= r + 0.45) continue;
        let v;
        if (d > R - 0.55 || d <= r + 1.45) v = c.ink;
        else {
          const u = (dx + dy) / (d || 1);                       // -1.4 at the upper left .. 1.4 at the lower right
          v = u < -0.7 ? c.sl[6 + up] : u < 0.1 ? c.sl[4 + up] : u < 0.9 ? c.sl[3 + up] : c.sl[2 + up];
          if (u < -0.7 && d > R - 1.55) v = c.sl[5 + up];
        }
        ring.buf[y * m + x] = v;
      }
      ring.ax = R; ring.ay = R;
      return { R, r, n, mask, ring };
    }
    function fieldSetup() {
      const R = Lo.inset.r, r = R - 3, n = r * 2 + 1, c = cols();
      if (FIELD && FIELD.W === n) return;
      const G = glassOf(R, false);
      FIELD = new V6.Surface(n, n); FIELD0 = new V6.Surface(n, n); MASK = G.mask; RING = G.ring;
      WIDE = [glassOf(R, true), glassOf(R + 1, true)];          // lit: pressed, and swollen by a pixel
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        if (!MASK[y * n + x]) continue;
        const d = Math.hypot(x - r, y - r) / (r + 0.4);
        /* the field darkens at its rim in two flat bands with a checker between
           (Ferrari's light pools: bands a palette step apart, not a gradient) */
        FIELD0.buf[y * n + x] = d > 0.9 || (d > 0.8 && ((x + y) & 1)) ? c.rs[2] : c.rs[3];
      }
    }
    function renderField(t) {
      const r = Lo.inset.r - 3, n = r * 2 + 1, c = cols(), g = FIELD;
      g.buf.set(FIELD0.buf);
      /* two fibres crossing slowly: unbroken 1 px curves, a step darker than the field */
      const fx = Math.floor(t / K.fibre);
      for (let f = 0; f < 2; f++) {
        const y0 = Math.round([11, 30][f] * n / 39), A = [3, 2][f], L2 = [8, 6][f];
        let px = -1, py = 0;
        for (let x = 0; x < n; x++) {
          const y = y0 + Math.round(A * Math.sin((x + fx * (f ? -1 : 1)) / L2 + f * 2));
          const from = px < 0 ? y : py, a = Math.min(from, y), b = Math.max(from, y);
          for (let yy = a; yy <= b; yy++) {
            if (yy < 0 || yy >= n || !MASK[yy * n + x]) continue;
            const k2 = yy * n + x;
            g.buf[k2] = g.buf[k2] === c.rs[3] ? c.rs[2] : c.rs[1];
          }
          px = x; py = y;
        }
      }
      /* the cells, drifting, wrapping round the slide */
      for (const cl of CELLS) {
        const k = Math.floor(t / cl.sp);
        const x = ((cl.x + k * cl.dx) % TILE + TILE) % TILE - (TILE - n) / 2;
        const y = ((cl.y + k * cl.dy) % TILE + TILE) % TILE - (TILE - n) / 2;
        const s = cellSprite(cl.k);
        for (const ox of [-TILE, 0, TILE]) for (const oy of [-TILE, 0, TILE]) {
          const X = Math.round(x + ox), Y = Math.round(y + oy);
          if (X < -s.W || Y < -s.H || X > n + s.W || Y > n + s.H) continue;
          for (let j = 0; j < s.H; j++) for (let i = 0; i < s.W; i++) {
            const v = s.buf[j * s.W + i];
            if (!v) continue;
            const px = X - s.ax + i, py = Y - s.ay + j;
            if (px < 0 || py < 0 || px >= n || py >= n || !MASK[py * n + px]) continue;
            g.buf[py * n + px] = v;
          }
        }
      }
    }
    /* the two lines from his eye at the eyepiece to the inset's rim (the
       tangents from that point), as a callout opens from what it magnifies */
    function callout(g) {
      const I = Lo.inset, ex0 = Lo.cup[0] + 2, ey0 = Lo.cup[1] - 1, c = cols();
      const dx = ex0 - I.x, dy = ey0 - I.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d <= I.r + 3) return;
      const base = Math.atan2(dy, dx), a = Math.acos(clamp(I.r / d, -1, 1));
      for (const sgn of [-1, 1]) {
        const ang = base + sgn * a;
        const tx = Math.round(I.x + Math.cos(ang) * I.r), ty = Math.round(I.y + Math.sin(ang) * I.r);
        /* start 2 px out from the eye, along the line */
        const ux = (tx - ex0) / Math.hypot(tx - ex0, ty - ey0), uy = (ty - ey0) / Math.hypot(tx - ex0, ty - ey0);
        g.line(Math.round(ex0 + ux * 2), Math.round(ey0 + uy * 2), tx, ty, door.on ? c.cream : c.sl[6]);
      }
    }
    function drawInset(g, t) {
      if (!st.inset || !Lo.inset) return;
      fieldSetup();
      const I = Lo.inset, c = cols();
      const age = V6.motion ? t - st.popAt : 9;
      const step = age < 0 ? 0 : Math.floor(age / K.pop);
      if (step < 2) {                                         // opening: a dot, then half
        const r = step === 0 ? 3 : Math.round(I.r / 2);
        g.ell(I.x, I.y, r + 1, r + 1, c.ink);
        g.ell(I.x, I.y, r, r, c.sl[3]);
        g.ell(I.x, I.y, Math.max(1, r - 2), Math.max(1, r - 2), c.rs[2]);
        return;
      }
      renderField(t);
      const r = I.r - 3, n = r * 2 + 1, B = [8, 4, 2, 1][clamp(st.focus, 0, 3)];
      const G = door.on ? WIDE[V6.hot.state(door.key).down ? 0 : 1] : { R: I.r, r, n, mask: MASK, ring: RING };
      if (door.on) V6.hot.ring(g, G.ring, I.x, I.y, t);
      /* swollen, the picture's halves stand a pixel further out and its middle row and column fill the gap */
      const x0 = I.x - G.r, y0 = I.y - G.r, w = G.r - r, from = v => (w ? (v < r ? v : v > r + w * 2 ? v - w * 2 : r) : v);
      for (let y = 0; y < G.n; y++) for (let x = 0; x < G.n; x++) {
        if (!G.mask[y * G.n + x]) continue;
        let sx = from(x), sy = from(y);
        if (B > 1) { sx = Math.min(n - 1, Math.floor(sx / B) * B + (B >> 1)); sy = Math.min(n - 1, Math.floor(sy / B) * B + (B >> 1)); }
        put(g, x0 + x, y0 + y, FIELD.buf[sy * n + sx] || c.rs[2]);
      }
      g.spr(G.ring, I.x, I.y);
      const S = V6.hot.state(door.key);
      if (door.btn && !door.on && !S.visited && st.phase === 'done') V6.hot.glint(g, I.x - Math.round(I.r * 0.62), I.y - Math.round(I.r * 0.62), t, door.seed + 1);
    }

    /* ---------------------------------------------------- the frame */
    function frame(g, t, dt) {
      if (!Lo) lay();
      buildBg();
      dt = Math.min(0.1, dt || 0);
      arrive(t);
      if (L) L.update(dt, t);
      const on = lightOn(t);
      g.buf.set((on ? bgOn : bgOff).buf);
      windowSnow(g, t);
      bubble(g, t);
      /* the door: the microscope with its ring, lift, glint and press; the inset follows below */
      let cupY = 0, footY = 0;
      if (door.btn) {
        placeEye(); lightDoor();
        const S = V6.hot.state(door.key);
        V6.hot.object(g, scopeSprite(), Lo.cup[0], Lo.cup[1], t, { key: door.key, seed: door.seed, lit: door.on });
        cupY = S.down ? 1 : door.on ? -1 : 0; footY = S.down && !V6.motion ? 1 : S.down ? 0 : cupY;
      }
      /* the entries' props: ring, lift, glint, press (hot.js) */
      props.forEach(p => {
        if (!p.btn) return;
        const at = p.slug === 'aducanumab' ? Lo.monitor : Lo.knee;
        V6.hot.object(g, p.spr(), at[0], at[1], t, { key: p.key, seed: p.seed });
      });
      /* the slide, him, the cup over his face, the callout from his eye */
      drawSlide(g, t, footY);
      if (L) {
        L.draw(g, { shadow: false });
        /* his knees go under the bench: its top's front edge again, over them */
        const bg = on ? bgOn : bgOff;
        for (let y = Lo.BY; y <= Lo.BY + 3; y++) for (let x = Lo.bx0 - 1; x < Lo.bx0 + 5; x++) g.buf[y * W + x] = bg.buf[y * W + x];
        const c = cols();
        put(g, Lo.cup[0], Lo.cup[1] + cupY, c.sl[2]); put(g, Lo.cup[0], Lo.cup[1] + cupY + 1, c.sl[2]);
      }
      if (st.inset && Lo.inset && (!V6.motion || t - st.popAt >= K.pop * 2)) callout(g);
      drawInset(g, t);
      /* the shared particles (a click's sparkle, the egg's), in the frame's own coordinates, last */
      if (V6.hot && V6.hot.particles) { V6.hot.particles.update(dt); V6.hot.particles.draw(g); }
    }
    function drawSlide(g, t, dy) {
      if (!st.slideOn) return;
      const k = V6.motion ? Math.floor((t - st.slideAt) / K.slide) : 9;
      const off = k <= 0 ? 4 : k === 1 ? 2 : 0;
      const c = cols(), x = Lo.slide[0] + off, y = Lo.slide[1] + dy;
      g.hl(x, y, 3, c.white);
      g.p(Lo.cup[0] + SCOPE.lamp[0], Lo.cup[1] + SCOPE.lamp[1] + dy, c.rs[3]);
    }

    /* the way in, from K.go of the push on: the slide goes in, he leans in to
       the eyepiece and turns the knob three steps as the slide comes into
       focus; the panel opens as the push lands */
    function arrive(t) {
      const push = V6.ui.pushing ? V6.ui.pushing() : null;
      if (st.phase === 'wait') {
        if (push ? push.u < K.go : V6.ui.transitioning && V6.ui.transitioning()) return;
        st.phase = 'in'; st.t0 = t;
        st.slideAt = t; st.slideOn = true;
        V6.sound.play('lab.slide', { x: Lo.slide[0] });
      }
      if (st.phase === 'in') {
        if (!st.leaned && t - st.t0 >= K.lean) { st.leaned = true; if (L) L.set('scopefocus'); }
        if (push ? push.landed : t - st.t0 >= K.settle) settled(t);
      }
      /* out of the microscope: he is at the eyepiece until the film is over, then up for a moment */
      if (st.phase === 'back') {
        if (V6.ui.transitioning && V6.ui.transitioning()) { st.t0 = t; return; }
        if (!st.leaned && t - st.t0 >= K.lift) { st.leaned = true; if (L) L.set('scopeblink'); }
        if (t - st.t0 >= K.back) settled(t);
      }
      if (st.phase === 'done' && V6.motion && L && L.action === 'scope' && t >= st.nextBreak) {
        L.set('scopeback');
        st.nextBreak = t + K.breaker[0] + Math.random() * (K.breaker[1] - K.breaker[0]);
      }
      if (st.phase === 'still') settled(t);
    }
    function settled(t) {
      st.phase = 'done';
      st.nextBreak = t + K.breaker[0] + Math.random() * (K.breaker[1] - K.breaker[0]);
      openPanel();
      fetchSoon();
    }
    function openPanel() {
      const s = V6.state || {};
      if (s.view === 'topics' && s.topic === 'research' && V6.ui.panel && !V6.ui.panel.isOpen()) V6.ui.panel.open({ topic: 'research' });
    }

    /* ---------------------------------------------------- the route */
    function show(view, params, info) {
      if (info && info.enter) Lo = null;                 // a fresh layout from the panel's guess
      if (!Lo) lay();
      if (info && info.enter) {
        const back = info.from === 'micro' && !!door.btn;
        if (V6.motion && back) {
          st.phase = 'back'; st.inset = true; st.popAt = -9; st.focus = 3; st.slideOn = true; st.slideAt = -9; st.leaned = false; st.t0 = V6.t;
          if (L) L.set('scope');
        } else if (V6.motion) {
          st.phase = 'wait'; st.inset = false; st.focus = 0; st.slideOn = false; st.leaned = false;
          if (L) L.set('scopeup');
        } else {
          st.phase = 'still'; st.inset = true; st.focus = 3; st.slideOn = true; st.leaned = true;
          if (L) L.set('scope');
        }
        st.bubbleAt = V6.t + 1; st.flickAt = V6.t + K.flicker[0];
        if (!st.bed) st.bed = V6.sound.loop('amb.lab');
        if (door.btn) placeEye();
        if (back && st.byKey) door.btn.focus({ preventScroll: true });
        st.byKey = false;
        if (!back && !(V6.ui.pushing && V6.ui.pushing())) openPanel();                  // no push to wait for (a link): at once, he settles behind it
      }
    }
    function hide() {
      if (st.bed) { st.bed.stop(0.5); st.bed = null; }
      props.concat([door, { btn: door.eye }]).forEach(p => { if (p.btn && V6.ui.release) V6.ui.release(p.btn); });
      door.held = door.was = false; door.on = false;
      if (door.card) door.card.classList.remove('on');
      clearTimeout(st.idle);
      if (V6.hot && V6.hot.particles) V6.hot.particles.clear();
      st.phase = 'off';
    }
    function key(ev) {
      if (ev.key === 'Escape') { V6.leave({ topic: null }); return true; }
      return false;
    }
    function resize() { lay(); }
    V6.on('safe', () => { if (!layer.hidden) lay(); });
    V6.on('sky', () => { bgKey = ''; });
    V6.on('motion', on => {                     // motion turned off mid-way: settle at once
      if (on || layer.hidden) return;
      st.inset = true; st.focus = 3; st.slideOn = true;
      if (st.phase === 'wait' || st.phase === 'in' || st.phase === 'back') st.phase = 'still';
      if (L) L.set('scope');
    });

    /** where the way into the microscope is, in the frame's px: the picture inside
        the inset's bezel (its circle fills the square), or the microscope */
    function zoomRect(to) {
      if (to !== 'scope' || !Lo) return null;
      if (st.inset && Lo.inset) { const I = Lo.inset, r = I.r - 3 + (door.on ? 1 : 0); return { x: I.x - r, y: I.y - r, w: r * 2 + 1, h: r * 2 + 1 }; }
      return V6.hot.box(scopeSprite(), Lo.cup[0], Lo.cup[1], 0);
    }

    /** what the push keeps in sight while the room is small: him and what he sees */
    const focus = () => { if (!Lo) lay(); return Lo.inset ? { x: Lo.inset.x, y: (Lo.inset.y + Lo.cup[1]) >> 1 } : { x: Lo.cup[0], y: Lo.cup[1] }; };

    return { ownsPanel: true, focus, show, hide, frame, key, resize, cardList, zoomRect, _lo: () => Lo, _leo: L, _st: st, _door: door };
  }
})();
