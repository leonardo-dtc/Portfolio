'use strict';
/* v6 · world-pond.js · world A, the pond. Owner: pond.

   A frozen pond at night under falling snow, in the campfire palette's calm.
   The name hangs in the sky (V6.font.logo) with the intro under it as HTML
   text. Below, a snowy shore runs in front of two depths of pines; on it a
   bench where Leonardo sits lacing his skates, and around him the five things
   that are the menu, left to right (and in Tab order): the goalie mask on its
   stick (Rink), the viola case (Music), a notebook on the bench (Research),
   the lantern on its post (Shared) and a laptop on a crate (Build). The ice
   in front mirrors the shore and carries the rest of the scene: the hockey
   net out on the open ice with old skate arcs round its mouth and a puck by
   the post, the lantern's warm column, and the moon's path.

   Where each choice comes from (REFERENCES.md and the notes behind it):
   - Composition: the pond at night (05 §3: "the ice is the lower 60 to 70 px
     of the frame", a 1 to 2 px snowbank lip, bench, character and lantern
     mirrored under the ice line); Kingdom Two Crowns' bank over water, which
     mirrors everything above the bank (05 R23); matt0's Pond, Moonlight; Sqd's
     southern nights (the moon's path, 05 R6). The net stands out on the ice,
     clear of the options window, so the goalie in front of it has dark ice
     behind his white pads and the butterfly reads (05 §1).
   - Ice is not water (05 T4, pitfall 6): the reflection is a mirror at about
     half value tinted to the ice, alternate rows offset 1 px and never
     moving, deep enough for the pines' tips; only the lights move on it: the
     lantern's column and the moon's path, a row shifting a pixel every 600 to
     900 ms (fx.shimmer 'path'). Dashes on 1.5 % of the ice on 16-step rest
     cycles (03 T11), a crack glint every 3 to 6 s in 4 x 80 ms (03 T11), skate
     scratches as pale 1 px arcs (05 §3). His own lap to the net and back stays
     on the ice as two blade lines for the visit (02 T20: traces of what you
     did), fresh shavings for a moment, then pale scratches.
   - The lantern (03 kit, T8): a flame in 7 frames of 80 ms with one bloom
     frame, an ember every 2 to 4 s, three light ellipses one palette step
     apart (fx.glow, 03 T9, SBH's stepped pools), on the flame's own flicker
     channel. Day has no pool (palette.js has no day light).
   - Sky (03 T6, T13, T20; 04 F18): the sky's dither ladder in flat bands with
     7-row Bayer seams, its band edges set per sky so the intro always reads
     (dusk keeps its glow near the trees, day keeps its two dark blues above
     the name); 80 to 110 stars with a shooting star at night (fx.stars), an
     11 px full moon with the checker halo (fx.moon).
   - Pines in two depths (03 T18; EarthBound's snow pine and vierbit's fir,
     05 R19/R20; 05 §10: snow on the top-left of each tier, dark needles only
     in the gaps); far pines one step lighter, as a night sky glows (03 T18).
   - Weather: two snow layers and the gust every 12 to 20 s (fx.snow, fx.gusts;
     03 T5, T14); breath every 3.2 to 4 s while he sits in the cold (03 T15);
     the flame leans a pixel while a gust passes (03 T14). Pines never sway
     (03 T25); the reeds at the lip lean a pixel in a gust.
   - Points of interaction (02 T1 to T12, hot.js): ring, lift, plate, focus
     brackets, idle glints one at a time (stopping once visited), the reveal
     flash once per session, the bobbing marker once on a first visit; a click
     squashes and sparkles the thing, he shows "!", stands, walks over in at
     most about 1.2 s (a second click skips) and does it, then the panel opens.
   - His actions are leo.js's own: lace, sit, stand, walk, glide, the goalie's
     ready stance, butterfly and glove save (05 T2), play, write, type and
     raise. For the rink he poofs into the gear by the stick, skates a lap
     round the net into his crease, and drops into the butterfly as a puck
     (05 T1: a dark 3 x 2) slides in, the pads throwing ice spray off both
     tips (hot.burst 'snow'); the rebound stays on the ice. Back, he skates
     round the other side to the shore and poofs out of the gear there.
   The motion budget is the pond's (03 kit A): six systems plus events, at
   most one event at a time (systems go quiet while he acts), nothing in the
   art blended (dither only), whole pixels everywhere.

   HOW HE WALKS (27 December 2026; he used to walk along bankY, the row the
   things themselves stand on, and so through the bench, the case, the post
   and the crate). The bench, the case, the post, the crate and the stick
   stand on bankY. He walks on laneY, 4 px nearer to us, always drawn after
   them: walk() takes him out to the lane in his first steps, along it, and
   in at the end; the places he uses things from (Lo.spot) are on the lane,
   except the stick's, in the gap beside it, and the hut's doorstep. The
   reeds on the lip are nearer still, so he passes behind them. On the ice
   his lap goes round the net, drawn over him while he is behind it.

   The scene owns its topic panel (ownsPanel) and moves between home and
   topics itself (seamlessViews): the name lifts away into the sky, the shore
   becomes a map of the five plates, and a topic sends him to the thing; the
   camera pans only when the panel would cover him.

   Round two adds the rink's warming hut at the right end of the shore, the
   way into the games (the hut builder's part; the room inside is arcade.js).
   A wooden hut with its gable to us, at the trees' feet: board walls, a
   snowy roof, a stovepipe with smoke (fx.smoke), a door, and a window lit
   by a screen inside whose colour changes now and then. It is a point of
   interaction like the five (ring, lift, glint, press, the reveal flash
   last), its plate "Games", after the laptop in Tab order and the arrow
   keys. A click: he puts back what he holds, gets up, walks over, opens
   the door and steps in, then V6.go({ view: 'games' }), and the push goes in
   after him; back from the games he steps out of the open door, shuts it, and
   goes back to what the route asks for.
   Where its look comes from (looked at live on 21 November 2026):
   - Deceiver, Cabin (pixeljoint.com/pixelart/95792.htm, 483 x 310): a
     side-view wooden cabin; its roof edge rises 121 px over 240 (a 1:2
     pitch, the cleanest pixel slope), vertical boards 6 to 8 px wide with
     1 px dark seams and staggered butt joints, a Z-braced plank door, a
     stovepipe through the roof; its panel door is 20 x 38 for people about
     32 px tall, so doors stay close to the person's height.
   - Asfodelo, Room 001 (pixeljoint.com/pixelart/125543.htm, 320 x 280): a
     four-pane window about 34 x 28 with 3 to 4 px muntins, each pane lit
     in concentric 1 px steps (#835247, #a67f64, #c4a59c, #e0c89d from the
     frame in): our window glows the same way in the screen's ramp.
   - TofuPxl, witch's cabin (pixeljoint.com/pixelart/151114.htm, 380 x 270):
     chimney smoke at night as one flat tone a step over the sky, about 9 px
     wide at the mouth and widening as it rises; the fire's light pooling on
     the floor in steps.
   - ConcernedApe, Stardew Valley's television (stardewvalleywiki.com/
     Television): channel screens 42 x 28 px, static between channels; the
     window's light here changes channel with one frame of snow.

   ROUND THREE (BUILD.md, "The way in from the pond"): Music, Research,
   Shared and Build open rooms of their own (V6.ROOMS: the stage, the lab,
   the camp, the screen inside the laptop), which main.js shows for
   { world: 'pond', view: 'topics', topic }; the rink stays here, and so do
   the hut and the games.
   - The way in. A click on the case, the notebook, the lantern or the
     laptop no longer routes at once: he shows "!", puts back whatever he
     holds, stands, walks over (the walk of round one), does a lead-in of
     0.5 to 0.8 s, and only then does the pond call V6.go({ view: 'topics',
     topic }). Lead-ins: the case, he bends, lifts it by its handle 2 px off
     the snow and slings it on his back (leo's own back case, the trail's);
     the notebook, he takes it off the bench, open, and writes a line; the
     lantern, he takes it off its post and lifts it to his chest (raise,
     hold 1), its pool growing in three steps; the laptop, he sits down on
     the snow at its crate and types, and the screen lights up in the Build
     room's own glass (room-terminal.js): a beat with the glass off, then a
     pale title row and three short lines in the build green typing in at
     50 ms a pixel over green-black scanlines, and a blinking cursor. The
     laptop stays on its crate the whole time, so the room's zoom has its
     screen to go into. A second click (the thing again, Enter on it, or
     anywhere on the stage) snaps him to the end of the lead-in and routes
     after that frame; Esc on the way puts the thing back and sends him to
     the bench; any other route meanwhile does what that route asks; a
     resize that moves the shore snaps to the end and routes; motion off
     routes at once. While he walks the route is unchanged (the name stays,
     the rink's panel closes as he sets off, as for the hut).
   - instance.zoomRect(way): the opening the push goes through (main.js, "the
     push"), in the frame's own pixels, after the camera: 'build' the laptop
     screen's 6 x 4, exactly where the last frame drew it (a hover's 1 px lift
     included); 'research' the open page he writes on, 5 x 2; 'shared' the
     lantern's light, round; 'games' the hut's doorway, its door open (asked for
     with the door shut, as from the Games tab, it opens it); 'music', only on
     the way back, the case on his back, round. main.js reads it before the
     pond hides, and on the way back right after show() and the first frame.
   - The way back. show() gets info.from, the scene before. From a room, he
     is at its thing in the very first frame, holding it as he left (the
     case on his back, the notebook open, the lantern at his chest; at the
     laptop, hands still, its screen lit, as the push comes out of it), stays
     while the room's way out runs (V6.ui.transitioning(); 0.35 to 1.6 s),
     puts it back (sets the case
     down 2 px to the snow, lays the notebook on the bench, hangs the
     lantern on its post; gets up from the laptop, its screen off as he
     does and until he stands, then its idle code), then walks to the bench, or on to the
     rink when the route asks for it. Motion off: he is on the bench at
     once. Either way, when the room's layer took the focus with it (body,
     or inside a hidden layer) right after a key or a click (main.js's
     V6.ui.recentInput(), or a key or click heard here in the capture
     phase, as the terminal stops its own Esc and Enter), the focus comes
     to the hotspot of the room's thing (the Build hotspot back from the
     terminal). Deep links and Back straight into a room never pass
     through here.
   - Sound (sound.js; every call is a no-op until it loads): the bed
     'amb.wind' while the pond is on screen (started by show() on arrival,
     stopped with a 0.6 s fade by hide()), swelling to 1.4 x through each gust
     of fx.wind and back; the quiet bed 'amb.lantern', panned to the lantern
     (x in the frame's px); 'hut.door.open' as the door starts to swing,
     'hut.door.close' as it shuts; 'ice.crack' with one crack glint in three;
     'puck.slide' as the rink's puck slides in. L.surface is 'ice' on the
     ice and 'snow' on the shore; his steps and actions are sound.js's (from
     leo's frame hook), including the poses added here with
     V6.leo.defineAction: 'pond-reach', 'pond-lift', 'pond-rise' (the case),
     'pond-sit', 'pond-type', 'pond-up' (the laptop).

   ROUND EIGHT, THE ICE (the way into the ocean, dive.js; #dive). "Click the
   same spot on the pond until it cracks and you fall through."
   - A knock: a press on the open ice that did not move more than 8 css px,
     let go within 0.9 s (pressTick), or Enter or Space on the thin spot's
     button (iceBtn; last in Tab order, no target for a pointer). A knock
     within 12 px (or 22 css px, a thumb) of a crack makes that one grow.
   - The stages (iceArt): 1 a hairline, 2 a star (he looks up from the
     bench), 3 branches ("!", he skates over and bends to look), 4 a web of
     loose plates with water between them (he throws his arms out). The
     fifth: he looks down, then at us, 1 s; the plate tips in 0.2 s; he
     drops in 0.26 s; a mitten of his turns on the water; 2.9 s
     after the knock (sooner with another knock) V6.go({ view: 'dive' }).
     A crack closes a stage every 2 s after 5 s without a knock, and he goes
     back to the bench when it is a hairline again. Esc sends him back too,
     from the water as well.
   - He stands 19 px to the side of the crack, so the spot is never under
     him: a click on him is the egg's. The way there goes round the net's
     foot (iceWay).
   - While he does anything else, in gear, or with a panel open, the ice only
     ticks (iceFree); while he walks to a thing a click still skips the walk.
   - The ocean's files are asked for at the first knock (V6.load.soon). Slow:
     he is under, the hole stays open and the route follows when they are
     here. Never: he climbs out again.
   - Back (info.from 'dive'): in the first frame he hangs at the rim of the
     hole he fell through (or of one at the thin spot, after a link), climbs
     out when the film over the pond is done, shakes himself, skates to the
     shore; the hole freezes over in 3.4 s.
   - zoomRect('ice'): 41 x 12 px round the hole, or the thin spot, in the
     frame's px.
   - Hints, every 20 to 40 s while he sits: the shadow of something 100 px
     long passes under the ice in 8 s, and a bubble stops at the thin spot.
   - Motion off: each stage at once, he is there at once, the fifth routes at
     once; back, he is on the bench and the ice is whole.
   - Poses: 'ice-peer', 'ice-wobble', 'ice-down', 'ice-us', 'ice-tip',
     'ice-drop', 'ice-rim', 'ice-haul', 'ice-knee', 'ice-shake'. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.scene) return;

  /* ------------------------------------------------------------ numbers */
  const K = {
    walk: 30,             // px/s over to a thing: the farthest (31 px) in about 1 s (02 T10: at most 1.2 s)
    back: 34,             // px/s back to the bench
    lane: 4,              // px in front of the things' feet he walks, so he passes before them and never through them
    stepIn: 1.5,          // px along for each px he steps out to the lane or in from it
    glide: 76,            // px/s along the lap out to the net (about 1.1 s) and back (leo.js glides at 34; he pushes harder)
    poof: [0.105, 0.36],  // s: the outfit swaps under the biggest cloud, then the cloud is gone (leo.js 5 x 70 ms)
    net: [-38, 30],       // the net on the open ice: x from the bench, its foot below the first row of ice
    crease: 8,            // he stands this far in front of the goal line
    flame: 80,            // ms a flame frame: 7 frames, one of them the bloom (03 kit A)
    ember: [2, 4],        // s between embers (03 kit A)
    breath: [3.2, 4.0],   // s between breaths (03 T15)
    breaker: [9, 15],     // s between idle breakers (REFERENCES: Sea of Stars, 8 to 15 s)
    lookBack: 0.6,        // s after a thing is left before he laces again (02 T9)
    crack: [3, 6],        // s between crack glints (03 T11)
    save: [7, 11],        // s between saves while the Rink panel is open
    notes: [1.8, 2.6],    // s between rising notes while he plays
    logo: 0.32,           // s for the name to lift away or come back
    fade: 26,             // rows of reflection before it is gone
    fresh: 2.4,           // s a fresh skate mark keeps its shavings before it is a pale scratch
    pool: [10, 18, 28],   // the lantern's three zones (03 T9; SBH's 56 x 10 / 40 x 7 / 24 x 4, 05 T5)
    poolUp: [14, 25, 38], // held up, it grows
    squash: 0.25,         // a flat ground-plane ellipse, as SBH's pools (05 R1)
    /* the warming hut (see "THE HUT" below) */
    hut: {
      gap: 5,             // px of snow between the laptop's crate and the hut
      reach: 82,          // its door no further than this from the bench on wide stages
      walk: 44,           // px/s to the hut: a brisk walk (frames of 61 ms), the farthest (about 80 px) in under 2 s
      door: 0.07,         // s a door frame: 3 frames open, 3 shut
      step: 0.08,         // s a pixel, stepping into the doorway or out of it
      flick: [0.45, 1.2], // s between steps of the screen's light in the window
      channel: [5, 9],    // s between changes of its colour (a game is on)
      seed: 306
    },
    /* round three: the way into a room and back (see "THE ROOMS" below) */
    room: {
      write: 0.65,        // s writing a line before the lab (the write loop's four strokes and a return)
      lamp: 0.42,         // s at his chest before the camp (after the 120 + 160 ms lift)
      type: 0.55,         // s typing before the zoom: the 9 px of text in, the cursor blinking once
      key: 0.05,          // s a pixel of text on the screen as he types
      wake: 0.08,         // s the screen's glass stays off before it lights (two or three frames)
      laptop: 12,         // px from the crate's middle to where he sits, the screen clear of his head
      hold: [0.35, 1.6]   // s he stays with the thing as the pond comes back: at least, at most
    },
    /* round eight: knocking on the ice (see "THE ICE" below) */
    ice: {
      same: 12,           // px: a knock this near a crack is a knock on it
      move: 8, press: 0.9,  // css px a press may move, s it may last, and still be a knock
      stand: 19,          // px from a crack's middle to where he stands
      hold: [5, 5],       // s before the hairline closes; before a crack takes its first step back
      step: 1.5, fade: 0.5,  // s between the steps back, s each one takes
      run: 0.13,          // s a new stage takes to run out from the middle
      skip: 1.2,          // s into the fall before another knock skips the rest
      last: 1.1,          // s of what he left turning on the water
      freeze: 3.4,        // s for the hole to freeze over
      hint: [20, 40], pass: 8  // s between the shadows under the ice, s one takes to go by
    },
    snd: { gust: 1.4, fade: 0.6 }   // the wind bed's gain through a gust (1 = its own level); s of fade out
  };
  const ORDER = ['rink', 'music', 'research', 'shared', 'build'];   // left to right on the shore
  const SEED = { rink: 301, music: 302, research: 303, shared: 304, build: 305 };

  /* ------------------------------------------------------------ helpers */
  const PAL = V6.PAL, col = V6.col, hash = V6.hash;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const BT = new Float32Array(16);
  for (let i = 0; i < 16; i++) BT[i] = (V6.BAYER[i] + 0.5) / 16;
  const bt = (x, y) => BT[(x & 3) | ((y & 3) << 2)];
  const io = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const outQ = t => 1 - (1 - t) * (1 - t);
  const inQ = t => t * t;
  /** the start of the current event in slots of len s (an event in each slot, offset up to spread) */
  function slotAt(t, seed, len, spread) {
    const k = Math.floor(t / len), t0 = k * len + hash(k, seed, 7) * spread;
    return { k, t0, age: t - t0 };
  }
  function lin(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(c) { c = col(c); return 0.2126 * lin(c & 255) + 0.7152 * lin((c >>> 8) & 255) + 0.0722 * lin((c >>> 16) & 255); }
  function contrast(a, b) { const A = lum(a), B = lum(b); return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05); }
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

  /* ------------------------------------------------------------ colours
     Everything from V6.PAL, mostly through the sky's own ramps. */
  const SK = {};
  function sk(sky) {
    sky = sky || V6.sky || 'night';
    if (SK[sky]) return SK[sky];
    const S = V6.skyPal(sky), P = PAL, sl = P.slate;
    const c = {
      key: sky, night: sky === 'night', dusk: sky === 'dusk', day: sky === 'day', S,
      ladder: (P.ladder[sky] || S.sky).slice(),
      snow: S.snow.slice(), ice: S.ice.slice(), ground: S.ground.slice(), tree: S.tree.slice(),
      lit: !!(S.light && S.light.length)
    };
    /* far pines: one step lighter than the near ones (03 T18); by day they turn to the sky's haze */
    c.far = c.day ? [sl[5], sl[6], sl[7]] : c.dusk ? [P.plum[2], '#3b2146', P.plum[3]] : [c.tree[2], c.tree[3], sl[4]];
    /* the reflection ramp, dark to light, around the ice's own base colour (05 T4) */
    c.ref = c.day ? ['#465d89', '#5680af', '#71a5ca', '#9cc9de', '#cde7ed']
      : c.dusk ? [P.plum[1], P.plum[2], P.plum[3], P.plum[4], P.plum[5]]
        : [sl[1], sl[2], sl[3], sl[4], sl[5]];
    /* a crack is a 1 px line one step under the ice (03 T11) */
    c.crack = c.day ? '#71a5ca' : c.dusk ? P.plum[2] : sl[2];
    c.scratch = c.day ? c.ice[1] : c.ice[2];   // pale scratches a step over the ice (by day the ice's own pale blue, not a pink)
    c.reed = c.day ? [P.wood[2], P.wood[3]] : [P.wood[1], P.wood[2]];
    return (SK[sky] = c);
  }

  /* ------------------------------------------------------------ sprites
     Hand-drawn rows (one character per pixel, '.' empty), light from the
     upper left, an ink outline added by V6.sprite, built once per sky. */
  const SL = PAL.slate, FL = PAL.flame, WD = PAL.wood, TP = PAL.topic, PL = PAL.plum, INK = PAL.ink;
  const ART = {
    /* the goalie mask hung on its stick, in the gear he has on (leo.js, GEARS): the
       painted shell and chin, light bars over an empty cage; a white composite
       stick stood in the snow, its wide paddle banded in the set's colour */
    stick: { ax: 5, shaft: [
      '....bBB....', '.....Ss....', '.....Ss....', '.....Ss....', '.....Ss....', '....bBB....', '....bBB....',
      '....SSs....', '....SSs....', '....SSs....', '....SSs....', '....SSs....', '....SSs....'
    ] },
    /* the vintage set's, as in round one: a white shell, a dark cage, a wooden stick */
    stickOld: {
      rows: [
        '..WWbws..',
        '.WWWbBws.',
        'WWWWbBwsd',
        'WWWwwwwsd',
        'Wgggggccd',
        'Wghghchcd',
        'wghghchcd',
        'wggggcccd',
        '.ghghchc.',
        '..gggcc..',
        '...dTd...',
        '....Tt...',
        '....Tt...',
        '....Tt...',
        '....Tt...',
        '....Tt...',
        '....Tt...',
        '....Tt...',
        '....xX...',
        '....Tt...',
        '....Tt...',
        '...TTtu..',
        '...TTtu..',
        '...xxXu..',
        '...TTtu..',
        '...TTtu..'
      ],
      pal: { W: SL[9], w: SL[8], s: SL[7], d: SL[6], g: SL[5], c: SL[4], h: SL[1], b: TP.rink[2], B: TP.rink[1], T: WD[3], t: WD[2], u: WD[1], x: SL[9], X: SL[7] },
      ax: 4
    },
    /* the viola case standing on its end: the narrow neck end up, the body end
       down, dark brown (the case he carries on the trail), two latches, the
       handle on its side with a violet tag (the music accent) */
    caseShut: {
      rows: [
        '..LLlk...',
        '.LLlllk..',
        '.Llllkk..',
        '.Llllkk..',
        '.Llllkk..',
        '.LLlllk..',
        'LLlllllk.',
        'Llllllkk.',
        'LlaAlllkh',
        'Llllllkkh',
        'Lllllllkh',
        'Lllllllkv',
        'LllllllkV',
        'LlaAllkk.',
        'Lllllllk.',
        'Llllllkk.',
        '.Lllllk..',
        '..KKKk...'
      ],
      pal: { L: WD[3], l: WD[2], k: WD[1], K: WD[0], a: SL[8], A: SL[6], h: WD[0], v: TP.music[2], V: TP.music[1] },
      ax: 3
    },
    /* the case open: the lid swung to the left on its hinge, the violet lining,
       the viola lying in it (full) or its hollow (empty) */
    caseFull: {
      rows: [
        '.....LLk....',
        '....LVvvk...',
        'Lk..LVWvk...',
        'Lk..LVwvk...',
        'Lk..LVwvk...',
        'Lk..LVwvvk..',
        'Lk.LVWwwvk..',
        'Lk.LVwWwvk..',
        'Lk.LVvwwvk..',
        'Lk.LVwwwvk..',
        'Lk.LVwWwvk..',
        'Lk.LVwwwvk..',
        'Lk.LVvwvvk..',
        'Lk.LVvvvvk..',
        'Lk.LVvvvvk..',
        'Lk.LLvvvkk..',
        '.k..LLkkk...',
        '.....KKK....'
      ],
      pal: { L: WD[3], l: WD[2], k: WD[1], K: WD[0], V: TP.music[2], v: TP.music[1], w: WD[2], W: WD[4] },
      ax: 6
    },
    caseEmpty: {
      rows: [
        '.....LLk....',
        '....LVvvk...',
        'Lk..LVnvk...',
        'Lk..LVnvk...',
        'Lk..LVnvk...',
        'Lk..LVnvvk..',
        'Lk.LVnnnvk..',
        'Lk.LVnnnvk..',
        'Lk.LVvnnvk..',
        'Lk.LVnnnvk..',
        'Lk.LVnnnvk..',
        'Lk.LVnnnvk..',
        'Lk.LVvnvvk..',
        'Lk.LVvvvvk..',
        'Lk.LVvvvvk..',
        'Lk.LLvvvkk..',
        '.k..LLkkk...',
        '.....KKK....'
      ],
      pal: { L: WD[3], l: WD[2], k: WD[1], K: WD[0], V: TP.music[2], v: TP.music[1], n: TP.music[0] },
      ax: 6
    },
    /* a notebook lying on the bench: the teal cover (the research accent), the
       page edges, a pencil across it and the ribbon hanging out */
    note: {
      rows: [
        '.UUUUUUe.',
        'UTTTTTeET',
        'TTTTeETtt',
        'pppppPPPt',
        '......r..'
      ],
      pal: { U: TP.research[2], T: TP.research[1], t: TP.research[0], p: PAL.white, P: PL[6], e: FL[3], E: FL[2], r: FL[1] },
      ax: 4
    },
    /* the laptop, open: a steel lid with a dark bezel round the screen (its
       rows are drawn each frame), the keyboard deck in front, wider than the
       lid, its keys a row of dots, its front edge in shade */
    laptop: {
      rows: [
        '.aaaaaaaaaA.',
        '.akkkkkkkkA.',
        '.akcccccckA.',
        '.akcccccckA.',
        '.akcccccckA.',
        '.akcccccckA.',
        '.akkkkkkkkA.',
        'bbbbbbbbbbbb',
        'bdbdbdbdbdbB',
        'BBBBBBBBBBBB'
      ],
      pal: { a: SL[8], A: SL[6], k: SL[2], c: TP.rink[2], b: SL[7], d: SL[5], B: SL[5] },
      ax: 5
    },
    /* the puck (05 T1: 2 x 1 ink at small sizes): black rubber, its top face a
       step off the ink with one lit pixel at the upper left, so it reads as a
       dark spot on night ice and on bright day ice alike */
    puck: { rows: ['lkk', 'KKK'], pal: { l: SL[4], k: SL[1], K: INK }, ax: 1, outline: false }
  };
  /* the lantern, hand-outlined so its wire bail stays one pixel: the bail, a
     vented cap and the tank in rose metal (the shared accent), the glass
     globe between its wires glowing from the flame (lit: the flame ramp; by
     day, glass); the flame itself is drawn into the globe each frame */
  const LANTERN = {
    rows: [
      '...kkk...',
      '..k...k..',
      '..kRRRk..',
      '.kRSRRrk.',
      '.kkkkkkk.',
      '..kfffk..',
      '.kfGGfhk.',
      'kFfGGffhk',
      'kFfGGffhk',
      '.kFfffhk.',
      '..kkkkk..',
      '.kRSRRrk.',
      '.kRRRRrk.',
      '..kkkkk..'
    ],
    lit: { k: INK, S: TP.shared[2], R: TP.shared[1], r: TP.shared[0], G: FL[3], f: FL[2], F: FL[1], h: FL[0] },
    day: { k: INK, S: TP.shared[2], R: TP.shared[1], r: TP.shared[0], G: SL[9], f: SL[8], F: SL[7], h: SL[6] },
    ax: 4
  };
  /* flame frames, 3 x 4 in the globe (columns 3 to 5, rows 6 to 9): o outer,
     m mid, s salmon, c core, w hot core; the tip sways, frame 6 is the bloom
     (03 T8: exactly one squash frame where the core widens) */
  const FLAME = [
    ['.o.', 'omo', 'msm', '.c.'],
    ['.o.', 'omo', 'mcm', '.c.'],
    ['o..', 'omo', 'msm', '.c.'],
    ['.o.', 'omo', 'mcm', '.w.'],
    ['..o', 'omo', 'msm', '.c.'],
    ['.o.', 'omo', 'mcm', '.c.'],
    ['...', 'mcm', 'cwc', 'scs']
  ];
  const FLAME_C = { o: FL[1], m: FL[2], s: FL[3], c: FL[4], w: FL[5] };
  const FLAME_UP = { o: FL[2], m: FL[3], s: FL[4], c: FL[5], w: FL[5] };
  const FLAME_DN = { o: FL[0], m: FL[1], s: FL[2], c: FL[3], w: FL[4] };

  const SPR = new Map();
  /** the mask he has on, over its stick; the vintage set keeps round one's */
  function stickArt() {
    const m = V6.leo && V6.leo.gearMask ? V6.leo.gearMask() : null;
    if (!m) return ART.stickOld;
    const g = V6.leo.colours().gear, dk = g.dark;
    return { rows: m.rows.concat(ART.stick.shaft), ax: ART.stick.ax, pal: Object.assign({}, m.pal, { S: dk ? SL[4] : SL[9], s: dk ? SL[3] : SL[7] }) };
  }
  if (V6.on) V6.on('look', () => SPR.delete('stick'));
  function sprite(name) {
    if (name === 'lantern') name = sk(V6.sky).day ? 'lanternDay' : 'lanternLit';
    let s = SPR.get(name);
    if (s) return s;
    if (name === 'lanternDay' || name === 'lanternLit') {
      s = V6.sprite(LANTERN.rows, name === 'lanternDay' ? LANTERN.day : LANTERN.lit);
      s.ax = LANTERN.ax; s.ay = LANTERN.rows.length - 1;
    } else {
      const a = name === 'stick' ? stickArt() : ART[name];
      s = V6.sprite(a.rows, a.pal, a.outline === false ? {} : { outline: INK });
      const pad = a.outline === false ? 0 : 1;
      s.ax = a.ax + pad; s.ay = a.rows.length - 1 + pad;   // the anchor: the foot of the art (outline included)
    }
    SPR.set(name, s);
    return s;
  }
  /* sprites that carry snow, one per sky */
  function snowy(name, sky, fn) {
    const key = name + '|' + sky;
    let s = SPR.get(key);
    if (!s) { s = fn(sk(sky)); SPR.set(key, s); }
    return s;
  }

  /* pines in two depths (05 R19, R20, §10): a cone of tiers, each tier
     spreading fast from the one above and drooping at its tips, its underside
     a row of shade; on the near pines snow lies in clumps on the lit (upper
     left) part of each tier, brightest on top, with a pixel of shaded snow
     where it wraps round to the dark side; dark needles show only in the
     gaps. Tier tables come from a seed so no two pines match. */
  function pineTiers(h, seed) {
    const R = V6.rng(seed), body = h - 2, T = [];
    const tip = 4 + (R() < 0.5 ? 1 : 0);
    T.push([tip, 0, 1]);
    let y = tip, prevFoot = 1;
    while (y < body) {
      let n = Math.round(4.6 + (y / body) * 4 + (R() - 0.5) * 2);
      n = Math.max(3, Math.min(n, body - y));
      if (body - y - n < 4) n = body - y;
      const u = (y + n) / body;
      const foot = Math.max(prevFoot + 1, Math.round(h * 0.215 * Math.pow(u, 0.85) + (R() - 0.5) * 1.4));
      const top = Math.max(1, prevFoot - 1 - (R() < 0.45 ? 1 : 0));
      T.push([n, top, foot]);
      y += n; prevFoot = foot;
    }
    return T;
  }
  function pine(h, v, near, sky) {
    return snowy('pine' + (near ? 'N' : 'F') + h + ':' + v, sky, c => {
      const T = pineTiers(h, h * 31 + v * 7 + (near ? 0 : 500));
      const rows = T.reduce((a, t) => a + t[0], 0), trunk = 2;
      const half = Math.max.apply(null, T.map(t => t[2])) + 1;
      const w = half * 2 + 1, cx = half;
      const tr = near ? [col(c.tree[0]), col(c.tree[1]), col(c.tree[2])] : [col(c.far[0]), col(c.far[0]), col(c.far[1])];
      const sn = [col(c.snow[0]), col(c.snow[1]), col(c.snow[2])];
      const s = V6.make(w, rows + trunk, g => {
        let y = 0;
        T.forEach(([n, a, b], ti) => {
          for (let r = 0; r < n; r++, y++) {
            const hw = Math.round(a + (b - a) * Math.pow(r / Math.max(1, n - 1), 0.8));
            const last = r === n - 1 && ti > 0;
            for (let x = -hw; x <= hw; x++) {
              let cc = x < 0 ? tr[1] : x > 0 ? tr[0] : (ti === 0 ? tr[1] : tr[0]);
              if (last && x > -hw + 1) cc = tr[0];                         // the shade under the branch
              else if (!last && x === -hw) cc = tr[2];                     // the lit rim
              g.p(cx + x, y, cc);
            }
            if (last && hw > 1) { g.p(cx - hw - 1, y, tr[1]); g.p(cx + hw + 1, y, tr[0]); }   // the drooping tips
            if (!near) { if (r === 0 && ti > 1 && hw > 1 && hash(ti, h, v) < 0.6) g.p(cx - hw, y, sn[0]); continue; }
            /* snow: a clump on the tier's lit upper rows */
            if (ti === 0) { if (r === 1) g.p(cx, y, sn[2]); if (r === 2) g.p(cx - 1, y, sn[1]); continue; }
            if (r === 0) {
              for (let x = -hw; x <= 0; x++) if (x > -hw || hash(x, ti, h + v) < 0.7) g.p(cx + x, y, x === -hw ? sn[1] : sn[2]);
              if (hw > 1) g.p(cx + 1, y, sn[0]);
            } else if (r === 1 && hw > 1) {
              const end = -Math.ceil(hw * 0.45);
              for (let x = -hw; x <= end; x++) g.p(cx + x, y, sn[1]);
              g.p(cx + end + 1, y, sn[0]);
            } else if (r === 2 && hw > 3 && hash(ti, 3, h + v) < 0.5) g.p(cx - hw, y, sn[0]);
            if (last && hw > 1) g.p(cx - hw - 1, y, sn[1]);
          }
        });
        for (let k = 0; k < trunk; k++) { g.p(cx, rows + k, col(WD[0])); if (near) g.p(cx - 1, rows + k, col(WD[1])); }
      });
      s.ax = cx; s.ay = rows + trunk - 1;
      return s;
    });
  }

  /* the bench (05 R15 lit tops; leo.js seat: the seat's top row is his ground
     row minus 6, his thighs on it from x - 10 to x + 1): a backrest of two
     planks, the seat, two legs; snow on the top plank and on the seat
     where nobody sits */
  function bench(sky) {
    return snowy('bench', sky, c => {
      const w = 34, h = 16;
      const w3 = col(WD[3]), w2 = col(WD[2]), w1 = col(WD[1]), w0 = col(WD[0]), w4 = col(WD[4]);
      const sn = [col(c.snow[0]), col(c.snow[1]), col(c.snow[2])];
      const GAP = 1;   // a stand-in colour for the gaps while the outline is laid
      const gaps = [];
      let s = V6.make(w, h, g => {
        // two slats with the night between them, the gaps held for the outline
        for (const y of [3, 6, 7]) for (let x = 3; x < w - 3; x++) { g.p(x, y, GAP); gaps.push([x, y]); }
        g.r(0, 1, w, 2, w2); g.hl(0, 1, w, w3); g.hl(1, 2, w - 1, w1);
        g.r(0, 4, w, 2, w2); g.hl(0, 4, w, w3); g.hl(1, 5, w - 1, w1);
        // the backrest's posts through the gaps, lit on the left
        for (const x of [1, w - 3]) { g.r(x, 3, 2, 1, w1); g.p(x, 3, w2); g.r(x, 6, 2, 2, w1); g.vl(x, 6, 2, w2); }
        // the seat: a lit top edge, its front face, the shade under its lip
        g.hl(0, 9, w, w4); g.r(0, 10, w, 2, w2); g.hl(0, 11, w, w1); g.p(w - 1, 10, w1);
        // the front legs below the seat, lit on the left
        for (const x of [2, w - 4]) { g.r(x, 12, 2, 4, w1); g.vl(x, 13, 3, w2); g.hl(x, 12, 2, w0); }
        // snow on the top slat, broken where it slid off
        for (let x = 0; x < w; x++) {
          const v = hash(x, 3, 17);
          if (v < 0.2) continue;
          g.p(x, 0, v < 0.55 ? sn[1] : sn[2]);
        }
        // snow on the seat, cleared where he sits (columns 3 to 16) and where the notebook lies
        for (let x = 0; x < w; x++) { if ((x >= 3 && x <= 16) || (x >= 19 && x <= 29)) continue; g.p(x, 8, hash(x, 5, 19) < 0.5 ? sn[1] : sn[2]); }
      });
      s = V6.outlined(s, INK);
      for (const [x, y] of gaps) if (s.buf[(y + 1) * s.W + x + 1] === GAP) s.buf[(y + 1) * s.W + x + 1] = 0;   // open the gaps again
      s.ax = 14 + 1; s.ay = h;   // his seat anchor (x) is 14 px from the left end; the foot row is the ground row
      return s;
    });
  }
  /* the lantern post: a wooden post with an arm and a hook, a snow cap */
  function post(sky) {
    return snowy('post', sky, c => {
      const w = 8, h = 29;
      const sn = [col(c.snow[0]), col(c.snow[1]), col(c.snow[2])];
      let s = V6.make(w, h, g => {
        g.r(6, 2, 2, h - 2, col(WD[2])); g.r(6, 2, 1, h - 2, col(WD[3])); g.r(7, 3, 1, h - 4, col(WD[1]));
        g.r(1, 3, 6, 2, col(WD[2])); g.hl(1, 3, 6, col(WD[3])); g.p(1, 4, col(WD[1]));
        g.r(5, 5, 1, 1, col(WD[1]));                                            // the brace
        g.hl(6, 1, 2, sn[2]); g.p(6, 0, sn[1]); g.hl(1, 2, 5, sn[1]); g.p(2, 2, sn[2]); g.p(3, 2, sn[2]);
      });
      s = V6.outlined(s, INK);
      s.ax = 7 + 1; s.ay = h;
      return s;
    });
  }
  /* the crate the laptop stands on: slats, corner posts, snow on its corners */
  function crate(sky) {
    return snowy('crate', sky, c => {
      const w = 13, h = 9;
      const sn = [col(c.snow[0]), col(c.snow[1]), col(c.snow[2])];
      let s = V6.make(w, h, g => {
        g.r(0, 1, w, h - 1, col(WD[2]));
        g.hl(0, 1, w, col(WD[4]));
        g.hl(0, 4, w, col(WD[0])); g.hl(0, 7, w, col(WD[0]));
        g.hl(0, 2, w, col(WD[3])); g.hl(0, 5, w, col(WD[3]));
        for (const x of [0, w - 2]) { g.r(x, 1, 2, h - 1, col(WD[1])); g.vl(x, 1, h - 1, col(WD[3])); }
        g.hl(0, h - 1, w, col(WD[1]));
        g.p(0, 0, sn[2]); g.p(1, 0, sn[1]); g.p(w - 1, 0, sn[1]); g.p(w - 2, 0, sn[2]);
      });
      s = V6.outlined(s, INK);
      s.ax = 6 + 1; s.ay = h;
      return s;
    });
  }
  /* the net, mouth to us (05 R1: posts, a 1 px checker mesh, a base frame):
     red posts and crossbar lit from the upper left, the mesh as a checker
     the ice shows through, the white base at the back, snow on the bar */
  const NET = { w: 44, h: 27, r: 22 };   // wider than his stance (35), as a real net is; r: half its width
  function net(sky) {
    return snowy('net', sky, c => {
      const w = NET.w, h = NET.h, yb = h - 7;                                  // yb: the base frame's row, at the back
      const ink = col(INK), p3 = col(FL[3]), p2 = col(FL[2]), p1 = col(FL[1]);
      /* the mesh a step or two over the ice, so it reads as netting in any light */
      const mesh = col(c.day ? SL[9] : c.dusk ? PL[6] : SL[7]), meshD = col(c.day ? SL[7] : c.dusk ? PL[5] : SL[5]);
      const base = col(c.day ? SL[9] : SL[8]), baseD = col(c.day ? SL[7] : SL[6]);
      const sn = [col(c.snow[0]), col(c.snow[1]), col(c.snow[2])];
      const s = V6.make(w, h, g => {
        // the mesh: the roof (denser), the back panel, the side panels narrowing to the base
        for (let y = 3; y < h - 1; y++) for (let x = 3; x < w - 3; x++) {
          const roof = y < 7, back = y >= 7 && y < yb, side = x < 8 || x >= w - 8;
          if (y >= yb && !side) continue;
          if (((x + y) & 1) === 0 || (roof && (y & 1) === 1 && (x & 3) === 1)) g.p(x, y, roof || side ? meshD : mesh);
          if (back && y === yb - 1 && x >= 8 && x < w - 8) g.p(x, y, baseD);
        }
        g.hl(8, yb, w - 16, base); g.hl(8, yb + 1, w - 16, baseD);                  // the base frame, at the back
        // posts and crossbar with their ink outline
        g.r(1, 2, 2, h - 2, p2); g.vl(1, 2, h - 2, p3); g.vl(2, 3, h - 3, p1);
        g.r(w - 3, 2, 2, h - 2, p2); g.vl(w - 3, 2, h - 2, p3); g.vl(w - 2, 3, h - 3, p1);
        g.r(1, 1, w - 2, 2, p2); g.hl(1, 1, w - 2, p3); g.hl(3, 3, w - 6, p1);
        g.hl(1, 0, w - 2, ink); g.vl(0, 1, h - 1, ink); g.vl(w - 1, 1, h - 1, ink);
        g.vl(3, 4, h - 4, ink); g.vl(w - 4, 4, h - 4, ink); g.hl(4, 3, w - 8, ink);
        g.p(3, 3, ink); g.p(w - 4, 3, ink);
        // snow on the crossbar
        for (let x = 1; x < w - 1; x++) { const v = hash(x, 8, 23); if (v < 0.25) continue; g.p(x, 0, v < 0.55 ? sn[1] : sn[2]); }
        g.p(0, 0, ink); g.p(w - 1, 0, ink);
      });
      s.ax = NET.r; s.ay = h - 1;
      return s;
    });
  }
  /* a small mound of snow round the foot of the stick */
  function mound(sky) {
    return snowy('mound', sky, c => {
      const s = V6.sprite(['..sssn...', '.snnnnno.', 'snnnnnnoo'], { s: c.snow[2], n: c.snow[1], o: c.snow[0] });
      s.ax = 4; s.ay = 2;
      return s;
    });
  }

  /* THE HUT: the rink's warming hut at the right end of the shore, its long
     side to us, so it sits low and wide like a hut and not tall like a shed
     (Deceiver's side-view Cabin, pixeljoint 95792: vertical boards 6 to 8 px
     wide with 1 px seams and staggered butt joints, a Z-braced plank door, a
     stovepipe through the roof, the roof's slanted ends on a 1:2 slope).
     Art columns 0 to 49 (the roof's span, 3 px of eave each side of a 44 px
     wall), rows r counted up from the ground (r = -1 is the wall's last
     row): the wall rows -39 to -1, boards 6 px with a joint here and there;
     the door's opening 12 x 35 (columns 7 to 18, rows -36 to -2), so
     Leonardo (16 x 35 with his outline) fits it with 2 px hidden each side
     (Stardew Valley's and Deceiver's doors: about 1.1 times the person); a
     four-pane window 13 x 11 at his head's height, its glass painted each
     frame; the eave board 2 px, then the roof's face under snow, 8 rows,
     lit along its top and its left end, a lip over the eave and icicles
     under it; the stovepipe 3 px wide standing on the roof's lit end with a
     rain cap, the mouth at column 12, row -58. Light from the upper left. */
  const HUT = {
    span: 50, wall: [3, 46], top: -39, cx: 25,                  // cx: the anchor column
    door: { x0: 7, x1: 18, y0: -36, y1: -2 },
    win: { x0: 25, x1: 37, y0: -30, y1: -20, mx: 31, my: -25, panes: [[26, -29], [32, -29], [26, -24], [32, -24]] },  // each pane 5 x 4
    roof: { eave: -41, top: -49 },                              // the eave board's upper row, the roof face's top row
    pipe: { x: 11, base: -45, top: -55, mouth: [12, -58] },
    rows: 57                                                    // r = -57 (the cap) to -1
  };
  function hut(sky) {
    return snowy('hut', sky, c => {
      const S = HUT.span, R = HUT.rows, Y = r => r + R;          // art rows: r -> row index
      const w0 = col(WD[0]), w1 = col(WD[1]), w2 = col(WD[2]), w3 = col(WD[3]), w4 = col(WD[4]);
      const sn = [col(c.snow[0]), col(c.snow[1]), col(c.snow[2])], ice = col(SL[8]), ice2 = col(SL[6]);
      const glass = col(c.day ? SL[7] : PL[0]);
      let s = V6.make(S, R, g => {
        const P = (x, r, v) => g.p(x, Y(r), v);
        /* the wall: boards 6 px wide, 1 px seams, a butt joint on some (staggered),
           the roof's shadow on its top two rows; corner boards, the left one lit */
        const [a, b] = HUT.wall;
        for (let x = a; x <= b; x++) {
          const k = (x - a) % 6, board = Math.floor((x - a) / 6);
          const joint = -9 - Math.floor(hash(board, 4, 61) * 22);
          for (let r = HUT.top; r <= -1; r++) P(x, r, r < HUT.top + 2 ? w1 : k === 0 || (r === joint && k < 5) ? w1 : w2);
        }
        for (let r = HUT.top + 2; r <= -1; r++) { P(a, r, w3); P(b, r, w1); }
        /* the door: its frame (lintel, jambs, the threshold) and the shut leaf */
        const d = HUT.door;
        for (let x = d.x0 - 1; x <= d.x1 + 1; x++) { P(x, d.y0 - 1, w3); P(x, -1, x === d.x0 - 1 || x === d.x1 + 1 ? w3 : w4); }
        for (let r = d.y0; r <= d.y1; r++) { P(d.x0 - 1, r, w3); P(d.x1 + 1, r, w2); }
        doorLeaf((x, r, v) => P(x, r, v), 0);
        /* the window: a frame lit top and left, the muntins, dark glass (lit each frame), a snowy sill */
        const wn = HUT.win;
        for (let x = wn.x0; x <= wn.x1; x++) for (let r = wn.y0; r <= wn.y1; r++) {
          const edge = x === wn.x0 || x === wn.x1 || r === wn.y0 || r === wn.y1, mun = x === wn.mx || r === wn.my;
          P(x, r, edge ? (r === wn.y0 || x === wn.x0 ? w4 : w2) : mun ? w3 : glass);
        }
        for (let x = wn.x0 - 1; x <= wn.x1 + 1; x++) { P(x, wn.y1 + 1, hash(x, 2, 53) < 0.65 ? sn[2] : sn[1]); P(x, wn.y1 + 2, w3); }
        for (let x = wn.x0; x <= wn.x1; x++) P(x, wn.y1 + 3, w1);           // the sill's shadow
        /* the eave board, lit along its top */
        const rf = HUT.roof;
        for (let x = 0; x < S; x++) { P(x, rf.eave, w3); P(x, rf.eave + 1, w1); }
        /* the roof's face under snow: its ends slant in 1 px every 2 rows, its
           top rows and left end lit, the right end in shade, a few wind-packed
           strokes, a lumpy ridge, the lip over the eave */
        for (let r = rf.top; r <= rf.eave - 1; r++) {
          const inset = Math.floor((rf.eave - 1 - r) / 2), x0 = inset, x1 = S - 1 - inset;
          for (let x = x0; x <= x1; x++) {
            let v = r <= rf.top + 1 ? sn[2] : sn[1];
            if (x <= x0 + 1) v = sn[2];
            if (x === x1) v = sn[0];
            if (r === rf.eave - 1) v = x === x1 ? sn[1] : sn[2];          // the lip
            P(x, r, v);
          }
        }
        for (const [x0, r, n] of [[17, rf.top + 3, 7], [30, rf.top + 5, 5]]) for (let x = x0; x < x0 + n; x++) P(x, r, sn[2]);   // two drifts on the slope catch the light
        for (const [x0, n] of [[6, 3], [19, 6], [35, 4]]) for (let x = x0; x < x0 + n; x++) P(x, rf.top - 1, sn[2]);   // the ridge: three soft mounds
        for (const x of [9, 22, 23, 34, 41]) { P(x, rf.eave + 2, ice); if (x !== 23) P(x, rf.eave + 3, ice2); }   // icicles under the eave, over the wall
        /* the stovepipe, standing on the roof's lit end: lit left, shade right, a joint, the rain cap */
        const p = HUT.pipe;
        for (let r = p.top; r <= p.base; r++) { P(p.x, r, col(SL[7])); P(p.x + 1, r, col(SL[6])); P(p.x + 2, r, col(SL[4])); }
        P(p.x, p.top + 4, col(SL[8])); P(p.x + 1, p.top + 4, col(SL[7])); P(p.x + 2, p.top + 4, col(SL[5]));
        for (let x = p.x - 1; x <= p.x + 3; x++) P(x, p.top - 1, col(x === p.x - 1 ? SL[7] : x === p.x + 3 ? SL[4] : SL[6]));
        for (let x = p.x; x <= p.x + 2; x++) P(x, p.top - 2, col(x === p.x ? SL[6] : SL[5]));
        for (let x = p.x - 1; x <= p.x + 3; x++) P(x, p.base + 1, x === p.x + 3 ? sn[1] : sn[2]);   // snow banked round its foot
      });
      s = V6.outlined(s, INK);
      s.ax = HUT.cx + 1; s.ay = R + 1;          // drawn at (x, y): the anchor column at x, the wall's last row at y - 1, the outline on y
      return s;
    });
  }
  /* THE SIGNPOST (round eleven): the way back to the site's front page, which
     this edition is a part of. A post at the left end of the shore, past the
     goalie stick, with an arrow board that points out of the picture; it is a
     real place in the world and not another button in the menu. Columns 0 to
     25, rows counted up from the ground as in the hut. */
  const SIGN = { S: 26, R: 31, post: 14, top: -28, board: { y: -26, h: 9, tip: 0, end: 23 } };
  function signpost(sky) {
    return snowy('sign', sky, c => {
      const { S, R, post, top, board: b } = SIGN, w = WD.map(col), s1 = col(c.snow[1]), s2 = col(c.snow[2]);
      const s = V6.outlined(V6.make(S, R, g => {
        const P = (x, r, v) => g.p(x, r + R, v), mid = b.y + (b.h >> 1);
        for (let r = top; r <= -1; r++) { P(post, r, w[3]); P(post + 1, r, w[2]); P(post + 2, r, w[1]); }
        P(post, -9, w[4]); P(post + 1, -13, w[1]); P(post + 1, -12, w[1]); P(post + 1, -5, w[1]);          // the grain
        for (let x = post; x <= post + 2; x++) P(x, top - 1, s2);                                           // snow on its head
        for (let i = 0; i < b.h; i++) {                                                                     // the board, its left end cut to a point
          const r = b.y + i, x0 = b.tip + Math.abs(mid - r);
          for (let x = x0; x <= b.end; x++) P(x, r, i === 0 ? w[4] : i === b.h - 1 ? w[1] : x === x0 ? w[4] : x === b.end ? w[1] : w[2]);
        }
        for (const [x, i, n] of [[7, 1, 5], [17, 2, 4], [15, 7, 6], [5, 6, 2]]) for (let k = 0; k < n; k++) P(x + k, b.y + i, w[1]);
        const a = col(PL[7]), d = col(PL[1]);                                                               // the arrow, painted
        for (let x = 6; x <= 17; x++) P(x, mid + 1, d);
        for (let x = 4; x <= 17; x++) P(x, mid, a);
        for (const k of [1, 2]) { P(4 + k, mid - k, a); P(4 + k, mid + k, a); P(5 + k, mid - k, a); P(5 + k, mid + k, a); }
        P(20, b.y + 2, w[4]); P(20, b.y + 6, w[4]);                                                         // two nails
        for (let x = 5; x <= b.end; x++) if (x < post || x > post + 2) P(x, b.y - 1, hash(x, 7, 11) < 0.8 ? s2 : s1);   // snow along the top
        for (let x = 8; x <= 12; x++) P(x, b.y - 2, s2);
        P(6, b.y + b.h, col(SL[8])); P(19, b.y + b.h, col(SL[8])); P(19, b.y + b.h + 1, col(SL[6]));         // an icicle or two
      }), INK);
      s.ax = post + 2; s.ay = R + 1;
      return s;
    });
  }
  /** the door's leaf in its four states, through put(x, r, colour) in art
      columns and rows: 0 shut (three planks a step darker than the wall, so
      the door reads as set in, two rails, the brace from the hinge's foot to
      the latch side, the latch on the left: it hangs on the right jamb), 1
      to 3 swinging out toward us, narrower and lit as it turns to the light,
      3 edge on */
  const LEAF = [[7, 18], [10, 18], [14, 18], [17, 18]];
  function doorLeaf(put, k) {
    const d = HUT.door, w0 = col(WD[0]), w1 = col(WD[1]), w2 = col(WD[2]), w3 = col(WD[3]), w4 = col(WD[4]);
    const [x0, x1] = LEAF[k], n = x1 - x0 + 1;
    if (k === 3) { for (let r = d.y0; r <= d.y1; r++) { put(x0, r, w3); put(x1, r, w1); } return; }
    const base = k ? w2 : w1, lit = k ? w3 : w2, seamC = k ? w1 : w0, plank = k === 2 ? 3 : 4;
    for (let x = x0; x <= x1; x++) for (let r = d.y0; r <= d.y1; r++) {
      const i = x - x0;
      put(x, r, i > 0 && i % plank === 0 ? seamC : base);
    }
    /* the rails and the brace */
    for (const r of [d.y0 + 5, d.y1 - 6]) for (let x = x0; x <= x1; x++) { put(x, r, lit); put(x, r + 1, seamC); }
    const ya = d.y1 - 7, yb = d.y0 + 7;
    for (let i = 0; i < n; i++) {
      const r = Math.round(yb + (ya - yb) * i / Math.max(1, n - 1));
      put(x0 + i, r, lit); put(x0 + i, r + 1, seamC);
    }
    if (k < 2) { put(x0 + 1, -18, col(SL[8])); put(x0 + 2, -18, col(SL[6])); put(x0 + 1, -17, col(SL[4])); }   // the latch
    if (!k) for (const r of [d.y0 + 5, d.y1 - 6]) put(x1, r, col(SL[5]));                                      // the hinges
  }

  /* ------------------------------------------------------------ THE ICE
     Round eight, the way into the ocean (#dive, dive.js): knock on the same
     spot of the open ice five times and it gives. The stages are drawn by hand
     (one character a pixel) in the ice's own perspective, about a third as deep
     as they are wide, and flipped for variety; what is under the ice is the
     darkest slate there is. o and p water, t an edge that catches the light, h
     the bruise where he was knocked on, m a thin line or a plate's wall, a and
     b the faces of plates that tilt to the light and away from it. */
  const ICE = {
    hair: ['...ttt', 'ttt...'],
    star: [
      '....t......t...',
      '.....tt...t....',
      '.......tht..ttt',
      'ttttttthhttt...',
      '.......toott...',
      '......t....ttt.',
      '....tt.........'
    ],
    branch: [
      '......................m........',
      '.......mm............m.........',
      '.........mm.........m..........',
      '..........mt......tm...........',
      '...........ott...to......mmm...',
      'mmm........mootto..ttttmm......',
      '...mmmmmttttttthhttto...mmmm...',
      '...m....oooooootoottoo.........',
      '..m..........to....otttmm......',
      '............to.......oo..mmmm..',
      '.........mmm..............m....',
      '........m......................'
    ],
    web: [
      '....................................m............',
      '.......................ooo........om.............',
      '......mm...........o.ottttto...o.otto............',
      '........m...oo..oottootaaaatootttobbtto..........',
      '........ottttttttttbbmotaaammotbbbmobbbbtto...mm.',
      '........bbbbbbbbbbbbmo.ottmo.otbbbmoobbbbbttom...',
      '.......ommmmmmmmmmmmoooootooootmmmmoommmmmmmoo...',
      '....otttttttttttttooooooooooooooottttttttttttto..',
      'mmotttaaaaaaaaaaaammoopooooooootaaaaaaaaaaaaatto.',
      '.....ommmmmmmmmmmmooooooopoooootmmaaaaaaaammmmm..',
      '.......o..oottttooottttooottoooooommmmmmmmo......',
      '..........otaaammotbbbbbtoobtttttooooo..oo.......',
      '........m..tmmmootbbbbbbbmotbbbbbbttto...........',
      '......mm....o...o.mmmmmmmootmmmmmmmmm...m........',
      '...................oo..ooo.ooo...o.......mm......'
    ],
    /* the hole: the far side shows the ice's thickness, the near rim its lit edge */
    hole: [
      '....................................m............',
      '.......................mmm........m..............',
      '......mm...........mmmmbbbmmmmmmm.mmmm...........',
      '........mmmmmmmmmmmbbbbooobbbbbbbmbbbbmm.........',
      '........bbbbbbbbbbboooooooooooooobooooobbm....mm.',
      '.......moooooooooooooooooooooooooooooooooobmmm...',
      '......moooooooooooooooooooooooooooooooooooooobb..',
      '....mmoooooooooooooooooooooooooooooooooooooooooo.',
      'mmmtooooooooooooooooooooooooooooooooooooooooooot.',
      '....tttooooooooooooooooooooooooooooooooooooottt..',
      '.......tooooooooooooooooooooooooooooooooootm.....',
      '.......tttoooooooooooooooooooooooooooooootm......',
      '........mttooooooooooooooooooooooooooottttm......',
      '......mm..tttttoooooooooooooooooottttttm.........',
      '...............tttttttttttttttttttmm.....mm......'
    ],
    /* the plate he stands on (on the right of the hole; mirrored on the left): flat, its free
       end going down, steep, and what is left of it, afloat */
    tip1: [
      '...............tttttttt.',
      '.........tttttttaaaaaaat',
      '...ttttttaaaaaaaaaabbbm.',
      '.ttaaaaaaaaaabbbbbmmmm..',
      'taaaabbbbbbbmmmmmm......',
      'mbbbbmmmmmmm............',
      '.mmmm...................'
    ],
    tip2: [
      '............tttt',
      '..........ttaaat',
      '........ttaaaabm',
      '......ttaaaabbm.',
      '.....taaaabbmm..',
      '...ttaaabbmm....',
      '..taaabbmm......',
      '.taabbmm........',
      'tabbmm..........',
      'mmm.............'
    ],
    tip3: [
      '.......tt',
      '.....ttbm',
      '....tbbm.',
      '...tbbm..',
      '..tbbm...',
      '.tbmm....',
      'pmm......',
      '.pp......'
    ],
    floeA: ['...ttttttt...', '.ttaaaaaaatt.', 'taaaabbbbbbbm', '.mmmmmmmmmmm.'],
    floeB: ['..tttt...', 'ttaaaatt.', 'mabbbbbbm', '.mmmmmm..'],
    floeC: ['.ttt..', 'taaabm', '.mmmm.'],
    /* the splash, on its own foot: up, open, breaking */
    splash1: [
      '......h.....h......',
      '...h...t.h.t...h...',
      '.....t.tthtt.t.....',
      '.....ttthhhttt.....',
      '......ttthttt......',
      '....mmttttttmmm....',
      '..mm..mmmmmm..mmm..'
    ],
    splash2: [
      '............h............',
      '.....h.............h.....',
      '..........h...h..........',
      '...h...t..........t..h...',
      '......tt..t.h.t...tt.....',
      '......tht.tt.tt..tht.....',
      '.......tht.thht.tht......',
      '.......mthttthtttm.......',
      '........mthhhhhtm........',
      '........mtthhhttm........',
      '.........mtttttm.........',
      '......m..mttttm...m......',
      '.....mmmmmmmmmmmmmmm.....'
    ],
    splash3: [
      '.......h.............h.......',
      '..h............h.........h...',
      '...........h.................',
      '.....t.............t...h.....',
      '..t......t...h...t......t....',
      '......t...t.....t....t.......',
      '....tt....tt...tt.....tt.....',
      '.....mt...tt...tt....tm......',
      '......mt...mtttm....tm.......',
      '.......mm..mtttm...mm........',
      '...m....mm.mmmmm.mm....m.....',
      '.....mmmmmmmmmmmmmmmmm.......'
    ],
    splash4: [
      '..t..........h..........t....',
      '.............................',
      '.....t....t......t....t......',
      '..........m......m...........',
      '...m...t....mttm....t...m....',
      '.......m....mttm....m........',
      '.....mm...mmmmmmmm...mm......'
    ]
  };
  /** the crack's colours in a sky, by character */
  function iceTones(sky) {
    const c = sk(sky), S = c.S, P = PAL;
    if (c.day) return { h: S.snow[2], t: S.snow[2], m: S.snow[1], a: S.snow[1], b: P.ladder.day[4], o: TP.rink[0], p: P.ladder.day[0] };
    if (c.dusk) return { h: PL[7], t: PL[6], m: PL[5], a: PL[5], b: PL[4], o: PL[0], p: PL[1] };
    return { h: SL[9], t: SL[7], m: SL[6], a: SL[5], b: SL[4], o: SL[0], p: SL[1] };
  }
  function iceArt(name, sky) {
    return snowy('ice:' + name, sky, () => {
      const s = V6.sprite(ICE[name], iceTones(sky), {});
      s.ax = s.W >> 1; s.ay = /^splash/.test(name) ? s.H - 1 : s.H >> 1;
      return s;
    });
  }
  /* what stays on the water after him: a mitten in his scarf's colour (what he wears on his
     head he still wears when he comes up). Three views, so it turns: from the front, in
     between, from the side */
  const MITTEN = [
    ['.LCC..', 'LCCCc.', 'LCCCCc', 'sssscc'],
    ['.LCc.', 'LCCc.', 'CCCcc', 'ssss.'],
    ['.LC.', '.CCc', '.CCc', '.sss']
  ];
  function floatArt(k) {
    const r = V6.leo.colours().scarf || FL, key = 'float:' + r[2] + ':' + k;
    let s = SPR.get(key);
    if (!s) {
      s = V6.sprite(MITTEN[k], { L: r[3], C: r[2], c: r[1], s: PAL.plum[6] }, { outline: INK });
      s.ax = s.W >> 1; s.ay = s.H - 1;
      SPR.set(key, s);
    }
    return s;
  }

  /* ------------------------------------------------------------ the sky
     Flat bands of the ladder meeting in 7-row seams through the 4 x 4 Bayer
     matrix (fx.skyBands' rule, 04 F18-F19); edges set per sky. */
  function bands(g, C, edges, y0, y1) {
    const W = g.W, buf = g.buf;
    const seams = edges.map((e, i) => Math.max(2, Math.min(7, i ? e - edges[i - 1] : 99, i < edges.length - 1 ? edges[i + 1] - e : 99)));
    for (let y = Math.max(0, y0); y < Math.min(g.H, y1); y++) {
      let k = 0;
      while (k < edges.length && y >= edges[k] + seams[k] / 2) k++;
      const row = y * W;
      if (k < edges.length && y >= edges[k] - seams[k] / 2) {
        const a = C[k], b = C[k + 1], lv = (y - (edges[k] - seams[k] / 2) + 0.5) / seams[k], yb = (y & 3) << 2;
        for (let x = 0; x < W; x++) buf[row + x] = lv > BT[(x & 3) | yb] ? b : a;
      } else buf.fill(C[Math.min(k, C.length - 1)], row, row + W);
    }
  }
  /* ------------------------------------------------------------ reflection
     Each colour mirrors as a step of the ice's own ramp: darker than the ice
     for the dark and middle tones, lighter for snow and white; the warm light
     keeps a warm, deep reflection; the sky does not mirror (it is beyond the
     fade). 05 T4: about half value, tinted to the ice. */
  const REF = {};
  function refMap(sky) {
    if (REF[sky]) return REF[sky];
    const c = sk(sky), R = c.ref.map(col), ice = col(c.ice[0]), iceL = lum(ice);
    const at = Math.max(1, R.indexOf(ice) < 0 ? 2 : R.indexOf(ice));
    const dark = R[at - 1], light = R[Math.min(R.length - 1, at + 1)], bright = R[Math.min(R.length - 1, at + 2)];
    const skyset = new Set(c.ladder.map(col));
    const m = new Map();
    /* two tones and a highlight: what is darker than the ice mirrors one step
       under it, what is lighter one step over it, white two steps over */
    function f(v) {
      let r = m.get(v);
      if (r !== undefined) return r;
      if (skyset.has(v)) r = 0;
      else {
        const L = lum(v);
        r = L < Math.max(iceL * 1.6, 0.11) ? dark : L < Math.max(iceL * 2.4, 0.58) ? light : bright;
      }
      m.set(v, r);
      return r;
    }
    f.dark = dark; f.light = light; f.bright = bright;
    return (REF[sky] = f);
  }
  /** mirror sprite s drawn at (x, y) about row axis into g: solid near the
      line, dithered out over its last rows, odd rows 1 px to the right (still);
      o.dim keeps the brightest tone out (a ghost rather than an image) */
  function mirror(g, s, x, y, axis, o) {
    const f0 = refMap(o.sky), flip = !!o.flip, D = o.fade || K.fade, E = Math.min(10, D >> 1);
    const f = o.dim ? (v => { const r = f0(v); return r === f0.bright ? f0.light : r; }) : f0;
    const X0 = Math.round(x) - (flip ? s.W - 1 - s.ax : s.ax), Y0 = Math.round(y) - s.ay;
    const sb = s.buf, SW = s.W;
    for (let j = s.H - 1; j >= 0; j--) {
      const wy = Y0 + j;
      if (wy >= axis) continue;
      const my = 2 * axis - 1 - wy, d = my - axis;
      if (d >= D) break;
      const lv = d < D - E ? 2 : (D - d) / (E + 1), sh = d & 1;
      for (let i = 0; i < SW; i++) {
        const v = sb[j * SW + (flip ? SW - 1 - i : i)];
        if (!v) continue;
        const mx = X0 + i + sh;
        if (lv < 1 && bt(mx, my) >= lv) continue;
        const r = f(v);
        if (r) put(g, mx, my, r);
      }
    }
  }

  /* ------------------------------------------------------------ his poses
     Round three's lead-ins need two things leo.js has no pose for: picking
     the case up off the snow, and sitting down on the snow at the crate to
     type on the laptop where it stands (it has to stay on its crate: the
     zoom goes into its screen). Added from here with V6.leo.defineAction,
     in the shape of leo.js's own table (its rig: x forward, y down, row 0
     the ground; drawn facing right, mirrored for left). The pick-up keeps
     both hands on the handle (anAt / afAt, as leo's stand does); the seat
     is leo's bench sit brought down to the snow (thighs over the hem) with
     the knees up under the crate, and the typing is leo's type burst (T15):
     six 100 ms keystrokes a pixel apart, a nod, a pause. He sits 12 px from
     the crate's middle, so the screen (10 to 15 px in front of him) stays
     clear of his head (checked in a sheet of every frame against the crate
     and laptop sprites). */
  const POSES = (function () {
    const F = (d, o) => Object.assign({ d }, o || {});
    const SIT = { b: [-2, 8], hip: 8, lean: 3, h: [1, 1], ey: 'd', thighs: 1, ln: [[-3, -4], [2, -7], [4, -2]], lf: [[0, -4], [5, -7], [7, -2]] };
    const TYP = (a, b, o) => Object.assign({}, SIT, { an: [[3, 2], [8, 1 + a]], af: [[3, 2], [7, 1 + b]] }, o || {});
    const DOWN = { b: [-1, 3], hip: 3, lean: 2, ln: [[-3, -9], [1, -7], [-1, -5]], lf: [[0, -9], [4, -7], [2, -5]] };
    return {
      /* the case: bend and reach for its handle (80 + 140 ms), the lift (held
         while the case rises in his hands), up with it on his back (90 + 110 ms) */
      'pond-reach': { loop: false, still: 1, frames: [
        F(80, { b: [0, 2], hip: 2, lean: 1, h: [1, 0], anAt: [2, -12], afAt: [4, -12], fl: 'r1' }),
        F(140, { b: [0, 4], hip: 4, lean: 2, h: [1, 1], ey: 'd', anAt: [5, -9], afAt: [6, -9], fl: 'r2' })
      ] },
      'pond-lift': { loop: false, still: 0, frames: [
        F(100, { b: [0, 3], hip: 3, lean: 2, h: [1, 0], anAt: [5, -11], afAt: [6, -11], fl: 'r1' })
      ] },
      'pond-rise': { loop: false, then: 'idle', still: 1, frames: [
        F(90, { b: [0, 1], hip: 1, lean: 1, anAt: [1, -13], afAt: [3, -13], fl: 'r2' }),
        F(110, { b: [0, -1], hip: -1, fl: 'r1' })
      ] },
      /* the laptop: down onto the snow (2 x 90 ms), typing, up again (3 x 90 ms) */
      'pond-sit': { loop: false, then: 'pond-type', still: 1, frames: [
        F(90, Object.assign({ an: [[1, 3], [3, 5]], af: [[1, 3], [3, 5]], fl: 'r1' }, DOWN)),
        F(90, Object.assign({}, SIT, { b: [-2, 9], an: [[2, 3], [5, 4]], af: [[2, 3], [5, 4]], fl: 'r2' }))
      ] },
      'pond-type': { loop: true, still: 0, frames: [
        F(100, TYP(0, -1)), F(100, TYP(-1, 0)), F(100, TYP(0, -1)), F(100, TYP(-1, 0, { fl: 'r1' })), F(100, TYP(0, -1)), F(100, TYP(-1, 0)),
        F(360, TYP(0, 0, { h: [1, 2], fl: 'r2' })), F(240, TYP(0, 0, { fl: 'r1' }))
      ] },
      'pond-up': { loop: false, then: 'idle', still: 2, frames: [
        F(90, Object.assign({}, SIT, { b: [-2, 9], lean: 2, an: [[1, 3], [-1, 6]], af: [[1, 3], [0, 6]] })),
        F(90, Object.assign({ an: [[1, 3], [0, 6]], af: [[1, 3], [1, 6]], fl: 'r1' }, DOWN)),
        F(90, { b: [0, -1], hip: -1, fl: 'r2' })
      ] }
    };
  })();
  /* the ice: he bends to see, throws his arms out as it moves, looks down, looks at us;
     arms up as the plate goes and as he drops; back, his arms on the rim, out of the water on
     his front and a knee, and dry as a wet dog does it (55 ms a frame) */
  Object.assign(POSES, (function () {
    const F = (d, o) => Object.assign({ d }, o || {});
    const PEER = { b: [0, 2], hip: 2, lean: 3, h: [1, 1], ey: 'd', anAt: [1, -9], afAt: [5, -9] };
    const OUT = (a, b, o) => Object.assign({ wide: 1, an: [[-2, 1 + a], [-5, a]], af: [[2, 1 + b], [5, b]], hn: 'open', hf: 'open' }, o || {});
    const SHK = (d, o) => Object.assign({ b: [d, 1], h: [d, 0], wide: 1, ey: 'c', hn: 'open', hf: 'open', an: [[-2, 1], [-4, 3 - d]], af: [[2, 1], [4, 3 + d]], fl: d < 0 ? 'r2' : 'r0' }, o || {});
    return {
      'ice-peer': { loop: true, blink: true, still: 0, frames: [F(420, PEER), F(420, Object.assign({}, PEER, { h: [1, 2], fl: 'r1' }))] },
      'ice-wobble': { loop: true, loopFrom: 4, still: 4, frames: [
        F(70, OUT(-3, -1, { b: [-1, 1], h: [-1, 0], mouth: 'open' })), F(90, OUT(-1, -3, { b: [1, 1], h: [1, 0], mouth: 'open', fl: 'r2' })),
        F(90, OUT(-2, 0, { b: [-1, 1], mouth: 'open' })), F(100, OUT(0, -2, { b: [0, 1], fl: 'r1' })),
        F(600, OUT(0, 0, { b: [0, 1], ey: 'd' })), F(200, OUT(-1, 0, { b: [0, 1], ey: 'd', fl: 'r1' }))
      ] },
      'ice-down': { loop: true, still: 0, frames: [F(400, { b: [0, 1], h: [1, 2], ey: 'd', wide: 1 })] },
      'ice-us': { loop: true, still: 0, frames: [F(260, { b: [0, 1], fc: [-1, 0], wide: 1 }), F(90, { b: [0, 1], fc: [-1, 0], wide: 1, ey: 'c' }), F(600, { b: [0, 1], fc: [-1, 0], wide: 1 })] },
      'ice-tip': { loop: true, still: 0, frames: [
        F(80, { b: [0, 1], lean: -1, an: [[-2, -2], [-4, -4]], af: [[2, -2], [4, -5]], hn: 'open', hf: 'open', mouth: 'open', ey: 'u', fl: 'r2' }),
        F(80, { b: [0, 1], lean: -2, an: [[-2, -3], [-4, -6]], af: [[2, -3], [4, -4]], hn: 'open', hf: 'open', mouth: 'open', ey: 'u', fl: 'r1' })
      ] },
      'ice-drop': { loop: true, still: 0, frames: [
        F(400, { an: [[-1, -4], [-2, -8]], af: [[1, -4], [3, -8]], hn: 'open', hf: 'open', mouth: 'open', ey: 'u', fl: 'r2', fn: 'toe', ff: 'toe' })
      ] },
      'ice-rim': { loop: true, blink: true, still: 0, frames: [
        F(420, { b: [1, 0], lean: 2, anAt: [9, -18], afAt: [12, -19], hn: 'open', hf: 'open' }),
        F(420, { b: [1, 1], lean: 2, anAt: [9, -18], afAt: [12, -19], hn: 'open', hf: 'open', fl: 'r1' })
      ] },
      'ice-haul': { loop: true, still: 0, frames: [
        F(300, { b: [2, 2], lean: 4, h: [1, 0], ey: 'c', anAt: [9, -11], afAt: [12, -11], hn: 'open', hf: 'open', fl: 'r2' })
      ] },
      'ice-knee': { loop: true, still: 0, frames: [
        F(300, { b: [0, 6], hip: 6, lean: 4, h: [2, 1], ey: 'c', anAt: [8, -2], afAt: [11, -2], hn: 'open', hf: 'open', ln: [[-2, -6], [2, -4], [-3, -3]], lf: [[1, -6], [5, -6], [3, -5]], fl: 'r1' })
      ] },
      'ice-shake': { loop: false, then: 'idle', still: 0, frames: [
        F(140, { b: [0, 3], hip: 3, lean: 1, h: [0, 1], ey: 'c' }),
        F(55, SHK(-2)), F(55, SHK(0)), F(55, SHK(2)), F(55, SHK(0)), F(55, SHK(-2)), F(55, SHK(0)), F(55, SHK(2)), F(55, SHK(0)),
        F(55, SHK(-2)), F(55, SHK(0)), F(55, SHK(2)), F(55, SHK(0)), F(70, SHK(-1)), F(70, SHK(1)),
        F(220, { b: [0, 1], ey: 'h', fl: 'r1' })
      ] }
    };
  })());
  if (V6.leo && V6.leo.defineAction) Object.keys(POSES).forEach(k => V6.leo.defineAction(k, POSES[k]));

  /* ------------------------------------------------------------ the scene */
  V6.scene('pond', {
    kind: 'world', title: 'The pond', zoom: 1,
    create(ctx) { return create(ctx); }
  });

  /* a person's last key or click, heard in the capture phase: a room's own
     controls stop some keys (the terminal's Esc and Enter) before main.js's
     listener, and so V6.ui.recentInput(), hears them */
  let lastKeyOrClick = -1e9;
  ['keydown', 'pointerdown'].forEach(type => window.addEventListener(type, () => { lastKeyOrClick = performance.now(); }, true));
  const recentInput = () => !!(V6.ui && V6.ui.recentInput && V6.ui.recentInput()) || performance.now() - lastKeyOrClick < 1200;

  let revealDone = false, markerDone = false;   // once per session
  /* the view of the route before this one: back from the games, he comes out of the hut */
  let lastView = null, lastPlace = null;
  V6.on('route', s => { lastView = s.view; lastPlace = s.place; });

  function create(ctx) {
    const D = V6.data, layer = ctx.layer;
    let W = V6.stage.W, H = V6.stage.H;
    let Lo = null;                 // the layout
    let bg = null, bgKey = '';     // the cached world (sky, pines, shore, still reflections, ice)
    let cracks = [];               // crack pixels, for the glint
    const inst = { seamlessViews: true, ownsPanel: true };

    /* ---------------------------------------------------- the overlay */
    const intro = document.createElement('div');
    intro.className = 'pond-intro';
    const p1 = document.createElement('p'), p2 = document.createElement('p');
    p1.textContent = D.person.intro;
    p2.textContent = D.person.more;
    intro.append(p1, p2);
    layer.appendChild(intro);

    const btn = {}, hot = {};
    ORDER.forEach(key => {
      const tp = D.topic(key);
      const b = V6.ui.hotspot(layer, {
        x: 0, y: 0, w: 10, h: 10, label: tp.name, plate: 'top',
        onActivate: ev => activate(key, ev),
        onEnter: () => enterThing(key),
        onLeave: () => leaveThing(key)
      });
      b.dataset.topic = key;
      btn[key] = b;
      hot[key] = V6.hot.track(b, 'pond:' + key);
    });
    /* the warming hut, after the five in Tab order (it stands to their right) */
    const hutBtn = V6.ui.hotspot(layer, {
      x: 0, y: 0, w: 10, h: 10, label: 'Games', plate: 'top', className: 'hot--hut',
      onActivate: ev => goHut(ev),
      onEnter: () => enterThing('hut'),
      onLeave: () => leaveThing('hut')
    });
    V6.hot.track(hutBtn, 'pond:hut');
    /* the signpost at the left end of the shore: out of this edition, to the site's front page */
    const signBtn = V6.ui.hotspot(layer, {
      x: 0, y: 0, w: 10, h: 10, label: 'Front page', plate: 'top', className: 'hot--sign',
      onActivate: () => { V6.hot.burst(Lo.sign.x, Lo.sign.y - 22, { kind: 'sparkle' }); setTimeout(() => { location.href = '../'; }, V6.motion ? 180 : 0); },
      onEnter: () => enterThing('sign'),
      onLeave: () => leaveThing('sign')
    });
    V6.hot.track(signBtn, 'pond:sign');
    /* the moon: a quiet way up (round six, space.js). It says nothing until it is
       pointed at, and then only lights its rim */
    const moonBtn = V6.ui.hotspot(layer, {
      x: 0, y: 0, w: 15, h: 15, label: V6.space ? V6.space.words.moonButton : 'The moon', plate: 'none', className: 'hot--moon',
      onActivate: () => V6.go({ view: 'space', place: 'earth' }),
      onEnter: () => { st.moon = true; if (V6.load) V6.load.soon('space'); }, onLeave: () => { st.moon = false; }
    });

    /* the thin spot of the ice (round eight, dive.js): nothing to see until the keyboard is on
       it, and no target for a pointer, which knocks on the ice itself (.hot--ice, pond.css).
       A held key repeats, and is one knock */
    let held = false;
    const iceBtn = V6.ui.hotspot(layer, {
      x: 0, y: 0, w: 44, h: 18, label: V6.dive && V6.dive.words ? V6.dive.words.ice : 'The ice', plate: 'none', className: 'hot--ice',
      onActivate: () => { if (held || !Lo) return; const p = thinSpot(); knock(p.x, p.y); },
      onEnter: () => { st.iceOn = true; }, onLeave: () => { st.iceOn = false; }
    });
    iceBtn.addEventListener('keydown', e => { held = e.repeat; });
    iceBtn.addEventListener('keyup', () => { setTimeout(() => { held = false; }, 0); });

    /* ---------------------------------------------------- Leonardo */
    const L = V6.leo.make({ outfit: 'base', x: 0, y: 0, facing: 1 });
    L.set('lace');

    /* ---------------------------------------------------- state */
    const st = {
      view: 'home', topic: null,         // the route
      mode: 'bench', key: null,          // what he is doing: bench | going | doing | back
      taken: { rink: false, music: false, research: false, shared: false, build: false },
      caseState: 'shut',
      hover: null, lookT: 0, breakT: 8, breaking: 0, nextBreath: -1,
      steps: [], si: 0, stT: 0,
      cam: { x: 0, y: 0, tx: 0, ty: 0 },
      logoK: 0, logoTo: 0, logoV: 0,
      waveAt: null, pointer: null, overLogo: false,
      poolT: null,                       // when he lifted the lantern (its pool grows in three steps from then)
      puck: null, rest: null, nextSave: 0, saves: 0, nextNotes: 0,
      firstT: -1, lastInput: 0, seen: false,
      placed: '',
      door: { k: 0, to: 0, t: 0 },       // the hut's door: 0 shut .. 3 wide open
      inside: 0,                         // 0 out on the shore, 1 in the hut's doorway, 2 in the hut
      hutOut: false,                     // on his way out of the hut, back from the games
      /* round three: a room's thing he holds (see "THE ROOMS") */
      hold: null,                        // 'music' | 'research' | 'shared' | 'build' while he has it (or sits at it)
      caseOn: false, caseLift: 0,        // the case off the snow (on his back); px it is lifted in his hands
      chest: false,                      // the lantern held at his chest (raise, hold 1)
      lit: null,                         // the laptop's screen lit: { t0, off } (t0 when he started typing)
      screen: null,                      // where the laptop's screen was drawn last, in frame px: { x, y, w, h }
      goNext: false,                     // route to the room once this frame is drawn
      parting: false,                    // this frame is the one a push takes with it (main.js)
      panelSoon: null,                   // a topic he came back to: its panel opens as he lands, whatever he does first
      crackK: -1,                        // the last crack glint heard
      /* round eight: the ice (see "THE ICE") */
      ice: [], at: null,                 // the cracks; the one he is at
      under: false, wet: false, clip: null,  // under the ice; in the water at its rim; the row of the water that hides the rest of him
      float: null, splash: null, fallT: 0,   // what he left on the water, the splash, s since the fifth knock
      hole: null,                        // where he fell through last, from X0 and waterY
      aloft: '',                         // not here yet: in his drop, back from the microscope ('drop'), or in his ship, back from Earth ('ship')
      press: null, iceOn: false,         // a press that may be a knock; the keyboard is on the thin spot
      hint: { t: -1, wait: 12 + Math.random() * 8, bub: -1, x: 0, y: 0, dir: 1, sp: null }
    };
    let stars = null, snow = null, gusts = null, smoke = null;

    /* ---------------------------------------------------- layout
       Everything below is in world pixels; the camera (st.cam) shifts the
       world under the screen. The world is wider and taller than the stage
       so the camera can pan when the panel would cover him. */
    /* the HUD's own margins: on a phone an open panel is a bottom sheet that
       safe() counts too, but the scene is laid out for the HUD alone (the
       camera keeps him clear of the sheet), so the HUD's bottom is kept, in
       CSS px, from the last time the panel was closed */
    let hudBottomCss = null;
    function hudSafe() {
      const s = V6.ui.safe ? V6.ui.safe() : { top: 0, bottom: 0, right: 0 }, px = V6.stage.px || 2;
      const open = V6.ui.panel && V6.ui.panel.isOpen();
      if (!open) { hudBottomCss = s.bottom * px; return s; }
      return { top: s.top, bottom: hudBottomCss === null ? Math.min(s.bottom, Math.round(H * 0.12)) : Math.ceil(hudBottomCss / px - 0.01), right: s.right };
    }
    /* the options window sits in the bottom-left corner when it is open, and
       safe() gives its height but not its width: the net, out on the ice, keeps
       to the right of it (read from the shell's own element; the widest seen at
       this stage size, so folding the window does not move the net) */
    let winClear = 0, winTop = 0, winKey = '';
    function windowClear() {
      const k = W + 'x' + H;
      if (k !== winKey) { winKey = k; winClear = 0; winTop = 0; }
      const vb = document.getElementById('vars-body');
      if (vb && !vb.hidden && vb.getClientRects().length && V6.toArt) {
        const r = vb.getBoundingClientRect(), a = V6.toArt(r.right, r.top), b = V6.toArt(r.left, r.bottom);
        if (b.x < W / 3 && a.y > H / 2 && Math.ceil(a.x) + NET.r + 3 >= winClear) { winClear = Math.ceil(a.x) + NET.r + 3; winTop = Math.ceil(a.y); }
      }
      return winClear;
    }
    /** the net's foot: its crossbar never straddles the window's top edge (when
        the camera pans the net in under the window, it is hidden whole, not cut
        to a sliver of red) */
    function netFoot(y) {
      const top = y - NET.h + 1;
      return winTop && top > winTop - 7 && top <= winTop ? winTop + NET.h : y;
    }
    function layout() {
      W = V6.stage.W; H = V6.stage.H;
      const s = hudSafe();
      const lo = { W, H, top: s.top, bottom: s.bottom };
      lo.lines = W < 212 ? 2 : 1;
      const ls = V6.font.logo.size(lo.lines);
      lo.lw = ls.w; lo.lh = ls.h;
      lo.gx = W >= 300 ? 14 : W >= 240 ? 10 : 8;
      lo.lx = lo.lines === 2 ? lo.gx : lo.gx;
      lo.ly = s.top + 4 + V6.font.logo.rise;
      /* the intro, under the name: about 62 characters a line at most */
      const px = V6.stage.px || 2, T = V6.stage.T || 2;
      const maxW = Math.floor(62 * 6 * T / px);
      lo.tx = lo.lx + (lo.lines === 2 ? 0 : 1);
      lo.ty = lo.ly + lo.lh + 5;
      lo.tw = Math.max(60, Math.min(W - lo.tx - lo.gx, maxW));
      V6.place(intro, lo.tx, lo.ty, lo.tw);
      intro.style.setProperty('--w', lo.tw);
      const was = intro.hidden;
      intro.hidden = false;                       // measured even while the topics view hides it
      intro.style.textWrap = '';
      const tall = () => Math.ceil((intro.getBoundingClientRect().height || 40) / px);
      lo.th = tall();
      /* the shore: low enough for sky and pines above it, high enough that he
         and his things stay clear of the bottom of the HUD */
      const visBottom = H - s.bottom;
      const bankFor = b => Math.max(Math.min(Math.round(Math.max(b + 54, H * 0.64)), visBottom - 12), b + 34);
      /* on a phone on its side the warming hut stands as high as the intro's last
         lines: the text ends before its roof, where the hut stands furthest right
         (its window still on the stage) */
      const hutFar = W - 3 - (HUT.win.x1 - HUT.cx);
      if (bankFor(lo.ty + lo.th) - 4 + HUT.roof.top < lo.ty + lo.th && lo.tx + lo.tw > hutFar - HUT.cx - 3) {
        lo.tw = Math.max(60, hutFar - HUT.cx - 3 - lo.tx);
        V6.place(intro, lo.tx, lo.ty, lo.tw);
        intro.style.setProperty('--w', lo.tw);
        intro.style.textWrap = 'pretty';          // no single word on a last line
        lo.th = tall();
      }
      intro.hidden = was;
      const textBottom = lo.ty + lo.th;
      lo.textBottom = textBottom;
      const bankY = bankFor(textBottom);
      lo.bankY = bankY;
      lo.laneY = bankY + K.lane;       // where he walks: in front of everything that stands on bankY
      lo.waterY = bankY + 8;           // the first row of ice (its lip takes the 3 rows over it)
      lo.bankBack = bankY - 8;         // the foot of the near pines
      lo.farBase = lo.bankBack - 3;    // the foot of the far pines
      lo.skyBottom = lo.farBase + 1;
      /* the cluster: centred so the panel at the right rarely covers it */
      const X0 = Math.round(W / 2 + 11);
      lo.X0 = X0;
      lo.PX = 140; lo.PY = W < 260 || H > W ? 240 : 70;
      lo.Ww = W + lo.PX; lo.Wh = H + lo.PY;
      const O = lo.obj = {
        rink: { x: X0 - 45, y: bankY + 1 },
        music: { x: X0 - 22, y: bankY },
        research: { x: X0 + 9, y: bankY - 6 },
        shared: { x: X0 + 22, y: bankY - 14 },
        build: { x: X0 + 42, y: bankY - 9 }
      };
      lo.bench = { x: X0, y: bankY };
      lo.sign = { x: Math.max(18, X0 - 45 - (H < 260 && W > H ? 92 : clamp(Math.round(W * 0.12), 36, 92))), y: bankY - 1 };   // clear of the stick, further off where there is room (on a phone on its side past the stick's name)
      lo.post = { x: X0 + 27, y: bankY };
      lo.crate = { x: X0 + 42, y: bankY };
      /* the net stands out on the open ice, in front of and to the left of the
         stick, so the goalie in front of it has dark ice behind his pads and
         the butterfly reads (05 §1: pads, mask and glove on a plain ground) */
      lo.net = { x: clamp(Math.max(X0 + K.net[0], windowClear()), NET.r + 6, Math.min(W - NET.r - 6, X0 + 8)), y: 0 };
      lo.net.y = netFoot(lo.waterY + K.net[1]);
      lo.spot = {
        rink: { x: X0 - 35, y: bankY, f: -1 },          // in the gap between the stick and the case
        music: { x: X0 - 12, y: lo.laneY, f: -1 },      // the others from the lane, in front of the bench
        research: { x: X0, y: lo.laneY, f: 1 },
        shared: { x: X0 + 16, y: lo.laneY, f: 1 },
        build: { x: X0 + 31, y: lo.laneY, f: 1 },
        ice: { x: lo.net.x, y: lo.net.y + K.crease, f: 1 },
        laptop: { x: lo.crate.x - K.room.laptop, y: lo.laneY, f: 1 }   // where he sits on the snow to type at it (round three)
      };
      lo.moon = { x: W - (W < 260 ? 30 : 46), y: s.top + (W < 260 ? 26 : 20) };
      if (lo.moon.x - 11 < lo.lx + lo.lw && lo.moon.y + 8 > lo.ly) {   // never on the name's last letter: past it, or under it at the edge where a phone 320 px wide has no room beside it
        lo.moon.x = Math.min(W - 11, lo.lx + lo.lw + 14);
        if (lo.moon.x - 8 < lo.lx + lo.lw) lo.moon.y = Math.max(lo.moon.y, lo.ly + (lo.lh || 17) + 9);
      }
      /* the warming hut at the right end of the shore, standing back at the
         trees' feet (its ground 4 px behind the bench's): clear of the
         laptop's crate, within reach of the bench, inside the right edge of
         the stage when there is room (a narrow phone crops its far corner,
         never its door) */
      {
        const hs = hut(V6.sky), left = hs.ax, right = hs.W - 1 - hs.ax;
        const crateR = lo.crate.x + 7 + 1;                               // the crate's outline, right
        const minX = crateR + K.hut.gap + left;
        let hx = Math.min(lo.X0 + K.hut.reach, W - 2 - right);
        hx = Math.max(hx, minX);
        const hy = bankY - 4, d = HUT.door;
        /* its smoke never rises into the intro: past the text's right end when
           the stage has room for it (a phone on its side: the stage's edge may cut
           the eave there, never the window), else a shorter column (below) */
        const textR = lo.tx + lo.tw + 4, pipeDx = HUT.pipe.mouth[0] - HUT.cx, mouthY = hy + HUT.pipe.mouth[1];
        if (mouthY - 38 < textBottom && hx + pipeDx < textR) hx = Math.max(hx, Math.min(textR - pipeDx + 3, hutFar));
        if (hy + HUT.roof.top < textBottom) hx = Math.max(hx, Math.min(textR + HUT.cx, hutFar));   // nor does its roof
        const under = hx + pipeDx < textR + 3 && mouthY - 38 < textBottom;
        lo.hut = {
          x: hx, y: hy,
          spot: { x: hx + d.x0 - HUT.cx + 5, y: hy },                       // where he stands in the doorway: his 16 px centred on its 12
          door: { x: hx + d.x0 - HUT.cx, y: hy + d.y0, w: d.x1 - d.x0 + 1, h: d.y1 - d.y0 + 1 },
          mouth: { x: hx + pipeDx, y: mouthY },
          rise: under ? clamp(mouthY - textBottom - 4, 12, 34) : 34
        };
      }
      lo.key = [W, H, s.top, s.bottom, lo.lines, lo.th, lo.net.x, lo.net.y, lo.hut.x].join(',');
      if (Lo) for (const c of st.ice) { const dx = lo.X0 - Lo.X0, dy = lo.waterY - Lo.waterY; c.x += dx; c.kx += dx; c.y += dy; c.ky += dy; }
      Lo = lo;
      O.rink.s = 'stick'; O.music.s = 'caseShut'; O.research.s = 'note'; O.shared.s = 'lantern'; O.build.s = 'laptop';
      /* the systems that depend on the layout */
      const avoid = { x: lo.moon.x, y: lo.moon.y, r: 10 };
      if (!stars) stars = V6.fx.stars({ seed: 61, x: 0, y: 0, w: lo.Ww, h: lo.skyBottom, avoid, on: 'sky' });
      else stars.set({ w: lo.Ww, h: lo.skyBottom, avoid });
      if (!snow) snow = V6.fx.snow({ seed: 62, horizon: lo.waterY - 2, density: 1.1 });
      else snow.set({ horizon: lo.waterY - 2 });
      snow.resize(W, H);
      if (!gusts) gusts = V6.fx.gusts({ seed: 63, x: 0, y: Math.max(0, lo.bankBack - 38), w: W, h: 30 });
      else gusts.set({ y: Math.max(0, lo.bankBack - 38), w: W });
      gusts.resize(W, H);
      /* the hut's stovepipe smoke (fx.smoke: Winlu's chimney and saint11's
         smoke card; TofuPxl's witch's cabin, pixeljoint 151114: one flat tone
         a step over the night sky, 9 px wide at the mouth and widening to
         about 22 px); a stovepipe's column, shorter than a chimney's (34 px) */
      if (!smoke) smoke = V6.fx.smoke({ seed: 64, x: lo.hut.mouth.x, y: lo.hut.mouth.y, rise: lo.hut.rise, lean: 2 });
      else smoke.set({ x: lo.hut.mouth.x, y: lo.hut.mouth.y, rise: lo.hut.rise });
      bgKey = '';
      placeThings();
      if (st.mode === 'bench') benchPose();
    }

    /* ---------------------------------------------------- the world cache */
    function buildBg() {
      const lo = Lo, sky = V6.sky, c = sk(sky);
      const key = lo.key + '|' + sky;
      if (bg && bgKey === key) return;
      bgKey = key;
      const Ww = lo.Ww, Wh = lo.Wh;
      if (!bg || bg.W !== Ww || bg.H !== Wh) bg = new V6.Surface(Ww, Wh);
      const g = bg, R = V6.rng(1601 + lo.W * 7);
      const snowC = c.snow.map(col), iceC = c.ice.map(col);
      /* 1 the sky: band edges per sky so the intro stays on bands it reads on */
      const L7 = c.ladder.map(col), n = L7.length, sb = lo.skyBottom, tb = lo.textBottom;
      let edges;
      if (c.dusk) {
        const a = Math.max(tb + 3, 12), rest = Math.max(8, sb - a);
        edges = [Math.round(a * 0.3), Math.round(a * 0.66), a];
        for (let i = 1; i <= n - 4; i++) edges.push(Math.round(a + rest * i / (n - 3)));
      } else if (c.day) {
        const a = Math.max(6, lo.ly - 3);
        edges = [Math.round(a * 0.5), a];
        const rest = Math.max(8, sb - a);
        for (let i = 1; i <= n - 3; i++) edges.push(Math.round(a + rest * i / (n - 2)));
      } else {
        edges = [];
        for (let i = 1; i < n; i++) edges.push(Math.round(sb * i / n));
      }
      bands(g, L7, edges, 0, sb + 2);
      lo.edges = edges;
      introColours(c);
      /* 2 the moon, at night and at dusk (03 T13: 11 px, the checker halo at
         night), full: a half disc lit from the upper left reads as a leaf at
         this size, and the full disc is the source of the path on the ice */
      V6.fx.moon(g, lo.moon.x, lo.moon.y, { r: 5, phase: 'full', sky });   // by day a pale one, no halo
      /* 3 the far shore: a low ridge in the haze with small pines along its crest (03 T18) */
      const far = c.far.map(col);
      const ridge = x => lo.farBase - 7 - Math.round(3.5 * Math.sin(x / 47 + 1.3) + 2.5 * Math.sin(x / 19 + 0.4) + 1.2 * Math.sin(x / 7.3));
      for (let x = 0; x < Ww; x++) {
        const y = ridge(x);
        g.r(x, y, 1, lo.skyBottom + 3 - y, far[0]);
        put(g, x, y, far[1]);
      }
      const textR = lo.tx + lo.tw + 4;
      for (let x = -3; x < Ww + 4; x += 3 + Math.floor(R() * 5)) {
        const under = lo.lines === 2 ? x < lo.W : x < textR;
        const h = under ? 9 + Math.floor(R() * 4) : 10 + Math.floor(R() * 9);
        g.spr(pine(h, Math.floor(R() * 3), false, sky), x, ridge(x) + 2);
      }
      /* 4 the shore: snow from the trees' feet to the lip, the back in their shade */
      g.r(0, lo.skyBottom + 1, Ww, lo.waterY - lo.skyBottom - 1, snowC[1]);
      /* 5 the near pines, in groups with clearings: low under the intro, tall
         at the edges of the shore so they frame the lantern's light */
      const roomUnder = lo.bankBack - lo.textBottom - 2;
      const trees = [];
      for (let x = -8; x < Ww + 12;) {
        const under = lo.lines === 2 ? x - 10 < lo.W && lo.bankBack - 48 < lo.textBottom : x - 10 < textR;
        const roll = R(), tall = lo.H > lo.W ? 1.3 : 1;
        let h = Math.round(tall * (roll < 0.25 ? 24 + Math.floor(R() * 8) : roll < 0.8 ? 30 + Math.floor(R() * 12) : 42 + Math.floor(R() * 10)));
        const frame = Math.abs(x - (lo.X0 - 62)) < 7 || Math.abs(x - (lo.X0 + 64)) < 7;
        if (frame) h = Math.round(50 * tall);
        if (under) h = Math.min(h, Math.max(24, roomUnder));
        trees.push({ x, h, v: Math.floor(R() * 4), y: lo.bankBack + Math.floor(R() * 3) });
        if (R() < 0.35 && h > 32) trees.push({ x: x + 5 + Math.floor(R() * 3), h: Math.max(24, h - 10 - Math.floor(R() * 10)), v: Math.floor(R() * 4), y: lo.bankBack + 1 + Math.floor(R() * 2) });
        x += 9 + Math.floor(R() * 10) + (R() < 0.22 ? 12 + Math.floor(R() * 14) : 0);   // now and then a clearing
      }
      trees.sort((a, b) => a.h - b.h).forEach(t => g.spr(pine(t.h, t.v, true, sky), t.x, t.y));
      /* the trees' feet in their own shade, a dithered row under it */
      for (let x = 0; x < Ww; x++) {
        put(g, x, lo.bankBack + 1, snowC[0]);
        if (bt(x, lo.bankBack + 2) < 0.5) put(g, x, lo.bankBack + 2, snowC[0]);
      }
      /* low drifts: long faint crests a step lighter (snow settles flat, 05 T18) */
      for (let i = 0; i < Math.round(Ww / 60) + 2; i++) {
        const x0 = Math.floor(R() * Ww), y0 = lo.bankBack + 4 + Math.floor(R() * 2), len = 18 + Math.floor(R() * 30);
        for (let x = 0; x < len; x++) {
          const u = x / len;
          if ((u < 0.15 || u > 0.85) && (x & 1)) continue;
          put(g, x0 + x, y0 + (u > 0.55 ? 1 : 0), snowC[2]);
        }
      }
      /* footprints from the left to the bench (he walked in) */
      for (let x = 3, k = 0; x < lo.X0 - 3; x += 5, k++) {
        const y = lo.laneY - 1 + (k & 1);
        put(g, x, y, snowC[0]); put(g, x + 1, y, snowC[0]);
      }
      /* 6 the bench, the lantern's post and the crate (they never move) */
      g.spr(bench(sky), lo.bench.x, lo.bench.y);
      g.spr(post(sky), lo.post.x, lo.post.y);
      g.spr(crate(sky), lo.crate.x, lo.crate.y);
      /* 7 the lip: a lit rounded edge over its shaded face, wavering a pixel (05 §3) */
      for (let x = 0; x < Ww; x++) {
        const w = hash(Math.floor(x / 9), 9, 31) < 0.3 ? 1 : 0;
        put(g, x, lo.waterY - 2, snowC[2]);
        if (w) put(g, x, lo.waterY - 3, snowC[2]);
        put(g, x, lo.waterY - 1, snowC[0]);
      }
      /* 8 the ice: its base, long faint streaks a step lighter (SBH's ice, 05 R1) */
      g.r(0, lo.waterY, Ww, Wh - lo.waterY, iceC[0]);
      for (let i = 0; i < Math.round(Ww * (Wh - lo.waterY) / 900); i++) {
        const x0 = Math.floor(R() * Ww), y0 = lo.waterY + 30 + Math.floor(R() * Math.max(4, Wh - lo.waterY - 30)), len = 6 + Math.floor(R() * 26);
        g.hl(x0, y0, len, iceC[1]);
        if (len > 14 && R() < 0.5) g.hl(x0 + 4, y0 + 1, len - 9, iceC[1]);
      }
      /* 9 the still reflection of everything above the ice line (05 T4) */
      const f = refMap(sky), axis = lo.waterY, D = 58, E = 16;   // deep enough for the tallest pines' tips (Kingdom Two Crowns mirrors all above the bank, 05 R23)
      for (let d = 0; d < D; d++) {
        const sy = axis - 1 - d, my = axis + d;
        if (sy < 0 || my >= Wh) break;
        const lv = d < D - E ? 2 : (D - d) / (E + 1), sh = d & 1;
        for (let x = 0; x < Ww; x++) {
          const mx = x + sh;
          if (mx >= Ww || (lv < 1 && bt(mx, my) >= lv)) continue;
          const r = f(g.buf[sy * Ww + x]);
          if (r) g.buf[my * Ww + mx] = r;
        }
      }
      /* 10 skate scratches (pale 1 px arcs, 05 §3): old ones swept round the
         net's mouth where people have played (a circle on the ice seen this
         low is an ellipse about a fifth as tall as it is wide), a few long
         ones further out; and cracks (1 px, a step under the ice) */
      const scr = col(c.scratch), crk = col(c.crack), surf = new Set([...c.ice, ...c.ref].map(col));
      const arc = (cx, cy, rx, ry, a0, a1, gaps) => {
        let last = -1, n = 0;
        for (let a = a0; a < a1; a += 0.5 / rx) {
          const x = Math.round(cx + Math.cos(a) * rx), y = Math.round(cy + Math.sin(a) * ry), k2 = x * 9973 + y;
          if (k2 === last) continue;
          last = k2;
          if (gaps && (n++ % 11) > 8) continue;           // the blade lifts now and then
          if (surf.has(peek(g, x, y))) put(g, x, y, scr);   // on the ice's face, over what it mirrors
        }
      };
      const nx = lo.net.x, ny = lo.net.y + 4;
      [[23, 4, 0.15, 0.95], [32, 6, 0.08, 0.7], [41, 7, 0.3, 0.9], [28, 5, 0.55, 1.02]].forEach(([rx, ry, a, b], i) => {
        arc(nx + (i & 1 ? 3 : -2), ny + i, rx, ry, a * Math.PI, b * Math.PI, true);
      });
      for (let i = 0; i < Math.round(Ww / 160) + 1; i++) {
        const cx = Math.floor(R() * Ww), cy = lo.waterY + 30 + Math.floor(R() * Math.max(8, Wh - lo.waterY - 50));
        if (Math.abs(cx - nx) < 60) continue;               // the net's corner of the ice is drawn above
        const rx = 20 + R() * 40, ry = 2 + R() * 4, a0 = R() * Math.PI;
        arc(cx, cy, rx, ry, a0, a0 + 0.5 + R() * 1.2, false);
      }
      cracks = [];
      for (let i = 0; i < 3; i++) {
        let x = lo.X0 - 30 + Math.floor(R() * 110), y = lo.waterY + 30 + Math.floor(R() * 20), a = (R() - 0.5) * 0.8 + (i & 1 ? Math.PI : 0);
        const pts = [];
        for (let k = 0; k < 30; k++) {
          a += (R() - 0.5) * 0.8;
          x += Math.cos(a) * 1.5; y += Math.sin(a) * 0.45;
          const X = Math.round(x), Y = Math.round(y);
          if (pts.length && pts[pts.length - 1][0] === X && pts[pts.length - 1][1] === Y) continue;
          if (Y < lo.waterY + 8) break;
          pts.push([X, Y]);
          put(g, X, Y, crk);
          if (k === 14 && R() < 0.7) {   // a branch
            let bx = x, by = y, ba = a + (R() < 0.5 ? 1 : -1) * 0.9;
            for (let j = 0; j < 6; j++) { bx += Math.cos(ba) * 1.3; by += Math.sin(ba) * 0.5; put(g, Math.round(bx), Math.round(by), crk); }
          }
        }
        cracks.push(pts);
      }
      /* 11 the net's reflection on the ice, kept dim and short so the goalie's
         white pads in front of it read against dark ice (the net itself is
         drawn each frame, over the moving reflections behind it); a puck left
         by the post (05 T1: 2 x 1 with a lit top) */
      mirror(g, net(sky), lo.net.x, lo.net.y, lo.net.y + 1, { sky, fade: 11, dim: true });
      g.spr(sprite('puck'), lo.net.x + NET.r + 5, lo.net.y + 3);
    }
    /* the intro takes the sky's text colours; the second line falls back to the
       first wherever the band behind it would read under 4.5:1 */
    function introColours(c) {
      const S = c.S, lo = Lo, rows = [];
      for (let y = Math.max(0, lo.ty - 1); y < Math.min(bg.H, lo.ty + lo.th + 1); y++) rows.push(y);
      let minT = 99, minS = 99;
      const seen = new Set();
      rows.forEach(y => { for (let x = lo.tx; x < Math.min(bg.W, lo.tx + lo.tw); x += 3) seen.add(bg.buf[y * bg.W + x]); });
      seen.forEach(v => { if (!v) return; minT = Math.min(minT, contrast(S.text, v)); minS = Math.min(minS, contrast(S.sub, v)); });
      intro.style.setProperty('--pond-text', S.text);
      intro.style.setProperty('--pond-sub', minS >= 4.5 || minS >= minT ? S.sub : S.text);
      lo.contrast = { text: minT, sub: minS };
    }

    /* ---------------------------------------------------- the things */
    function thingSprite(key) {
      if (key === 'music') return sprite(st.caseState === 'shut' ? 'caseShut' : st.caseState === 'full' ? 'caseFull' : 'caseEmpty');
      return sprite(Lo.obj[key].s);
    }
    function thingShown(key) {
      if (key === 'music') return !st.caseOn;
      return !st.taken[key];
    }
    function thingBox(key) {
      const o = Lo.obj[key];
      let s = sprite(Lo.obj[key].s);
      if (key === 'music') s = sprite('caseShut');
      const b = V6.hot.box(s, o.x, o.y, 2);
      if (key === 'build') {   // the crate is part of the target
        b.h = Math.max(b.h, (Lo.crate.y + 1) - b.y);
      }
      if (key === 'shared') {  // the lantern and the arm it hangs from
        b.y -= 2; b.h += 2;
      }
      return b;
    }
    function signBox() { return V6.hot.box(signpost(V6.sky), Lo.sign.x, Lo.sign.y, 2); }
    function hutBox() { return V6.hot.box(hut(V6.sky), Lo.hut.x, Lo.hut.y, 2); }
    /* the plates: each picks a side so that, all shown at once (the topics
       view), none covers another or leaves the screen (02 T7) */
    function plateSize(label) {
      const px = V6.stage.px || 2, T = V6.stage.T || 2;
      const tw = V6.font.measure(label) * T;
      return { w: Math.ceil((tw + 10 * T + T) / px) + 1, h: Math.ceil((18 * T + T) / px) + 1 };
    }
    const PREFER = { rink: ['top', 'bottom'], shared: ['top', 'bottom'], research: ['bottom', 'top'], music: ['top', 'bottom'], build: ['top', 'bottom'] };
    /* all five plates at once: a small search over each plate's places (its
       preferred side, the other side, raised a step at a time, or beside it)
       for the arrangement where none covers another plate, another thing or
       his face, and none leaves the screen; the least raised wins. Where none
       does (a phone) they hang in rows: narrowPlates() */
    function seatPlates(cx, cy) {
      const s = V6.ui.safe(), key = [Lo.key, V6.stage.px, V6.stage.T, s.top, s.bottom, s.right].join();
      if (ROWS.key !== key) {                                             // once for each layout, with him on his bench: the names keep still while he moves
        ROWS.key = key; ROWS.picks = null;
        const p = findPlates(0, 0, { x: Lo.X0 - 12, y: Lo.bankY - 34, w: 20, h: 32 });
        ROWS.picks = p.ok ? null : narrowPlates() || narrowPlates(true);      // no rows (a phone 320 px wide): over a part of the net, then
        ROWS.set = ROWS.picks || p;
        if (!ROWS.picks && p.ok) for (const k of ORDER) {                 // a line to its thing for a name hung high, as in the rows
          const q = p[k], b = thingBox(k), r = { x: b.x + (b.w >> 1) - 1, y: q.side === 'top' ? q.y + q.h : b.y + b.h - 2, w: 3, h: q.lift + 5 };
          if (q.lift > 1 && (q.side === 'top' || q.side === 'bottom') && r.x > q.x + 3 && r.x < q.x + q.w - 6 && !ORDER.some(o => o !== k && hit(r, p[o], 0)) && !plateThings(0, 0).some(o => o.k !== k && hit(r, o, 0))) q.stem = r;
        }
      }
      const p = ROWS.set;
      ORDER.forEach(k => { btn[k]._pondPlate = p[k]; });
    }
    /** what names must not cover, besides him and each other: the things, the net out on the ice (it stays in view) and the hut */
    function plateThings(cx, cy) {
      const things = ORDER.map(k => { const b = thingBox(k); return { k, x: b.x - cx + 2, y: b.y - cy + 2, w: b.w - 4, h: b.h - 4 }; }), hb = hutBox();
      things.push({ k: 'net', x: Lo.net.x - NET.r - cx, y: Lo.net.y - NET.h + 1 - cy, w: NET.w, h: NET.h });
      things.push({ k: 'hut', x: hb.x - cx + 2, y: hb.y - cy + 2, w: hb.w - 4, h: hb.h - 4 });
      return things;
    }
    const hit = (r, q, m) => r.x < q.x + q.w + m && q.x < r.x + r.w + m && r.y < q.y + q.h + m && q.y < r.y + r.h + m;
    function findPlates(cx, cy, leo) {
      const s = V6.ui.safe(), things = plateThings(cx, cy);
      const order = ['rink', 'shared', 'research', 'music', 'build'];
      const cands = order.map(key => {
        const b = thingBox(key), ps = plateSize(D.topic(key).name), P = PREFER[key];
        const bx = b.x - cx, by = b.y - cy, out = [];
        const at = (side, lift, cost) => {
          let x = Math.round(bx + b.w / 2 - ps.w / 2), y;
          if (side === 'top') y = by - 3 - ps.h - lift;
          else if (side === 'bottom') y = by + b.h + 3 + lift;
          else if (side === 'left') { x = bx - 3 - ps.w; y = Math.round(by + b.h / 2 - ps.h / 2); }
          else { x = bx + b.w + 3; y = Math.round(by + b.h / 2 - ps.h / 2); }
          x = clamp(x, 4, W - 4 - ps.w);
          const r = { key, x, y, w: ps.w, h: ps.h, side, lift, cost };
          if (r.y < s.top + 1 || r.y + r.h > H - s.bottom - 1 || hit(r, leo, 1)) return;
          if (things.some(q => q.k !== key && hit(r, q, 0))) return;
          out.push(r);
        };
        for (let l = 0; l <= 30; l += 6) { at(P[0], l, l); at(P[1], l, l + 4); }
        at('left', 0, 14); at('right', 0, 14);
        out.sort((a, c) => a.cost - c.cost);
        return out;
      });
      let best = null, bestCost = Infinity;
      const cur = [];
      (function rec(i, cost) {
        if (cost >= bestCost) return;
        if (i === order.length) { best = cur.slice(); bestCost = cost; return; }
        for (const r of cands[i]) {
          if (cur.some(q => hit(r, q, 2))) continue;
          cur.push(r); rec(i + 1, cost + r.cost); cur.pop();
        }
      })(0, 0);
      const picks = { ok: !!best };
      order.forEach((key, i) => { picks[key] = best ? best[i] : (cands[i][0] || { side: PREFER[key][0], lift: 0 }); });
      return picks;
    }
    /* a phone: the names are as wide as three of the things, so they hang in rows,
       two over the shore and two under it, each in the order of its things. A name
       moves along its row as far as its tail still reaches the middle of its
       thing; one in an outer row, or one hung high, has a line to its thing
       (drawStems), which goes down between the names of the inner row. Every way
       to deal the five into the rows is tried; the one nearest the things wins */
    const ROWS = { key: '', picks: null, set: null };          // picks: the rows of a narrow window; set: the places in use
    function narrowPlates(net) {
      const T = V6.stage.T || 2, px = V6.stage.px || 2, e = Math.ceil(3.5 * T / px), GAP = 2;
      const him = { x: Lo.X0 - 12, y: Lo.bankY - 34, w: 20, h: 32 }, things = plateThings(0, 0).filter(q => !net || q.k !== 'net'), hud = hudBoxes();
      const walls = things.filter(q => q.k === 'net' || q.k === 'hut').concat(hud);
      const N = ORDER.map(k => {
        const b = thingBox(k), p = plateSize(D.topic(k).name), c = b.x + (b.w >> 1);
        return { k, b, c, w: p.w, h: p.h, x0: Math.round(b.x + b.w / 2 - p.w / 2), lo: Math.max(4, c - p.w + e), hi: Math.min(W - 4 - p.w, c - e) };
      });
      const h = N[0].h;
      /** the names of a row, and the lines that pass it, from left to right: their x, or null if they do not fit */
      const along = (row, lines, y) => {
        const all = row.map(n => {
          let lo = n.lo, hi = n.hi;
          for (const q of walls) if (y < q.y + q.h + 1 && q.y < y + h + 1) { if (q.x + q.w / 2 > n.c) hi = Math.min(hi, Math.floor(q.x - 1 - n.w)); else lo = Math.max(lo, Math.ceil(q.x + q.w + 1)); }
          return { n, c: n.c, w: n.w, x: n.x0, lo, hi };
        }).concat(lines.map(n => ({ n: null, c: n.c, w: 3, x: n.c - 1, lo: n.c - 1, hi: n.c - 1 }))).sort((a, b) => a.c - b.c);
        for (let i = all.length - 2; i >= 0; i--) all[i].hi = Math.min(all[i].hi, all[i + 1].hi - all[i].w - GAP);
        let x = -1e9;
        for (const a of all) { a.lo = Math.max(a.lo, x); if (a.lo > a.hi) return false; a.x = clamp(a.x, a.lo, a.hi); x = a.x + a.w + GAP; }
        all.forEach(a => { if (a.n) a.n.at = a.x; });
        return true;
      };
      let best = null, least = Infinity;
      for (let code = 0; code < 1280; code++) {                           // 0 over, 1 over the first row, 2 under, 3 under that; the first of the five also beside its thing
        const rows = [[], [], [], []], beside = code >= 1024 ? N[0] : null;
        if (beside && code & 3) continue;
        N.forEach((n, i) => { if (n !== beside) rows[code >> i * 2 & 3].push(n); });
        if (rows[1].length && !rows[0].length || rows[3].length && !rows[2].length) continue;
        const y0 = Math.min(him.y - 1, ...rows[0].map(n => n.b.y - 3)) - h, y2 = Math.max(...rows[2].map(n => n.b.y + n.b.h + 3), 0), ys = [y0, y0 - h - 3, y2, y2 + h + 3];
        if (!rows.every((r, i) => !r.length || along(r, i === 0 ? rows[1] : i === 2 ? rows[3] : [], ys[i]))) continue;
        let cost = 0;
        const out = N.map((n, i) => {
          if (n === beside) { cost += 8; return { k: n.k, x: n.b.x - 3 - n.w, y: Math.round(n.b.y + n.b.h / 2 - n.h / 2), w: n.w, h, side: 'left', lift: 0, dx: 0, stem: null }; }
          const r = code >> i * 2 & 3, top = r < 2, lift = top ? n.b.y - 3 - h - ys[r] : ys[r] - n.b.y - n.b.h - 3, side = top ? 'top' : 'bottom', dx = n.at - n.x0;
          cost += lift + Math.abs(dx) * 0.4 + (side === PREFER[n.k][0] ? 0 : 4);
          return { k: n.k, x: n.at, y: ys[r], w: n.w, h, side, lift, dx, stem: lift > 1 ? { x: n.c - 1, y: top ? ys[r] + h : n.b.y + n.b.h - 2, w: 3, h: lift + 5 } : null };
        });
        if (cost >= least) continue;
        const bad = q => q.x < 4 || q.y < 4 || q.y + h > H - 4 || hit(q, him, 1) || hud.some(o => hit(q, o, 2)) || things.some(o => o.k !== q.k && (hit(q, o, 0) || q.stem && hit(q.stem, o, 0))) || out.some(o => o !== q && (hit(q, o, GAP) || o.stem && hit(q, o.stem, 0)));
        if (out.some(bad)) continue;
        best = out; least = cost;
      }
      return best && best.reduce((o, q) => { o[q.k] = q; return o; }, {});
    }
    /** what the HUD covers, in art px (not the options window: the names stay where they are under it) */
    function hudBoxes() {
      return ['.hud-name', '#tabs', '#vars-toggle'].map(q => document.querySelector(q)).filter(el => el && el.getClientRects().length).map(el => {
        const r = el.getBoundingClientRect(), a = V6.toArt(r.left, r.top), b = V6.toArt(r.right, r.bottom);
        return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
      });
    }
    /** a push is on its way in or out: the things keep still for it, and the names are not there */
    const moving = () => { if (st.parting) return true; const p = V6.ui.pushing && V6.ui.pushing(); return !!p && !p.pan && !p.landed; };
    function drawStems(g) {
      if (!ROWS.set || st.view !== 'topics' || st.topic || moving()) return;
      for (const k of ORDER) {
        const q = ROWS.set[k] && ROWS.set[k].stem;
        if (!q || !thingShown(k)) continue;
        g.r(q.x, q.y, 3, q.h, PAL.ink);
        g.r(q.x + 1, q.y, 1, q.h, V6.hot.state('pond:' + k).lit ? PAL.cream : PAL.slate[6]);
      }
    }
    function setSide(b, side) {
      if (b._side === side || !b._plate) return;
      b._side = side;
      b._plate.className = 'plate plate--' + side;
    }
    /** put the buttons over the things, shifted by the camera */
    function placeThings() {
      if (!Lo) return;
      const cx = Math.round(st.cam.x), cy = Math.round(st.cam.y);
      const always = st.view === 'topics' && !st.topic;
      const key = [cx, cy, always ? 1 : 0, W, H, Lo.key].join(',');
      if (always) seatPlates(cx, cy);
      ORDER.forEach(k => {
        const b = btn[k], box = thingBox(k);
        let lift = 0, dx = 0, side = k === 'research' ? 'bottom' : 'top';   // the notebook's plate would cover his face
        if (always && b._pondPlate) { side = b._pondPlate.side; lift = b._pondPlate.lift; dx = b._pondPlate.dx || 0; }
        setSide(b, side);
        b._dx = dx;                                                       // the shell seats it there, each time (seat(), main.js), its tail still at its thing
        const y = box.y - cy - (side === 'top' ? lift : 0), h = box.h + lift;
        if (key !== st.placed || always) V6.ui.move(b, box.x - cx, y, box.w, h);
      });
      if (key !== st.placed) { const hb = hutBox(), gb = signBox(); V6.ui.move(hutBtn, hb.x - cx, hb.y - cy, hb.w, hb.h); V6.ui.move(signBtn, gb.x - cx, gb.y - cy, gb.w, gb.h); }
      st.placed = key;
      const mw = Math.max(15, Math.ceil(44 / V6.stage.px) | 1), mx = Lo.moon.x - (mw >> 1) - cx, my = Lo.moon.y - (mw >> 1) - cy, under = Lo.moon.x - cx + 6 > W - V6.ui.safe().right;   // at least 44 CSS px: a thumb's   // under an open panel
      if (moonBtn.hidden !== under) moonBtn.hidden = under;
      if (moonBtn._at !== mx + ',' + my + ',' + mw) { moonBtn._at = mx + ',' + my + ',' + mw; V6.ui.move(moonBtn, mx, my, mw, mw); }
      const sp = thinSpot(), iw = Math.max(44, Math.ceil(44 / V6.stage.px)), ih = Math.max(18, Math.ceil(44 / V6.stage.px)), ik = [sp.x - cx, sp.y - cy, iw, ih].join(',');
      if (iceBtn._at !== ik) { iceBtn._at = ik; V6.ui.move(iceBtn, sp.x - cx - (iw >> 1), sp.y - cy - (ih >> 1), iw, ih); }
      if (!intro.hidden) V6.place(intro, Lo.tx - cx, Lo.ty - cy + Math.round(st.logoV), Lo.tw);
    }
    function setAlways(on) {
      ORDER.forEach(k => { if (btn[k].classList.contains('hot--always') !== on) { btn[k]._seat = null; btn[k].classList.toggle('hot--always', on); } });
      st.placed = '';
      placeThings();
    }

    /* ---------------------------------------------------- hover and click */
    function enterThing(key) {
      st.hover = key; st.seen = true; st.lastInput = V6.t;
      const o = key === 'hut' ? { x: Lo.hut.x, y: Lo.hut.y - 22 } : key === 'sign' ? { x: Lo.sign.x, y: Lo.sign.y - 14 } : Lo.obj[key];
      if (st.mode === 'bench') {
        if (L.action === 'lace' || L.action === 'sit') L.set('sit');
        L.lookAt(o.x, o.y - 8);
      } else if (L.action === 'ready' || L.action === 'idle') {
        L.lookAt(o.x, o.y - 8);
      }
    }
    function leaveThing(key) {
      if (st.hover === key) { st.hover = null; st.lookT = K.lookBack; }
    }
    function activate(key, ev) {
      st.seen = true; st.lastInput = V6.t;
      const o = Lo.obj[key], s = thingSprite(key);
      V6.hot.burst(o.x, o.y - s.ay + 1, { kind: 'sparkle' });
      /* round three: the case, the notebook, the lantern and the laptop are
         the ways into rooms of their own (see "THE ROOMS") */
      if (roomFor(key)) { goRoom(key); return; }
      /* a second click while he walks over skips to the thing */
      if (st.mode === 'going' && st.key === key) { snapDoing(key, true); return; }
      if ((st.mode === 'doing' || st.mode === 'going') && st.key === key) {
        if (V6.state.topic !== key) V6.go({ view: 'topics', topic: key });
        else if (V6.ui.panel.topic() !== key) V6.ui.panel.open({ topic: key });
        return;
      }
      if (V6.motion) L.emote('!');
      V6.go({ view: 'topics', topic: key });
    }

    /* ---------------------------------------------------- his scripts
       A script is a list of steps { start(), until(dt) }; one runs at a time.
       Motion off or a second click snaps to the end instead. */
    function play(steps, mode, key) {
      st.steps = steps; st.si = -1; st.mode = mode; st.key = key;
      next();
    }
    function next() {
      st.si++;
      const s = st.steps[st.si];
      st.stT = 0;
      if (!s) {
        if (st.mode === 'going') { st.mode = 'doing'; }
        else if (st.mode === 'back') { st.mode = 'bench'; st.key = null; }
        st.steps = [];
        return;
      }
      if (s.start) s.start(s);
      if (!s.until && !s.dur) next();
    }
    function runSteps(dt) {
      const s = st.steps[st.si];
      if (!s) return;
      st.stT += dt;
      if (s.tick) s.tick(s, dt);
      if (s.until ? s.until(s) : st.stT >= (s.dur || 0)) next();
    }
    const call = fn => ({ start: fn });
    const wait = sec => ({ dur: sec });
    const act = (name, o) => ({ start: s => { s.done = false; L.set(name, Object.assign({}, o || {}, { onDone: () => { s.done = true; } })); }, until: s => s.done || !V6.motion });
    const seated = () => L.action === 'lace' || L.action === 'sit' || L.action === 'sitdown';
    /** walk to (x, y) along the shore, never through what stands on it (the
        bench, the case, the post and the crate, all on bankY): out to the lane
        in front of them in the first steps, along it, and in at the end. The
        nearest spots are on the lane itself. A short way out or in with no
        room along the shore for it is taken straight towards us, a step a pixel */
    function walk(x, y, o) {
      o = o || {};
      return {
        start: s => {
          s.done = false; s.x0 = L.x; s.y0 = L.y; s.x1 = Math.round(x); s.y1 = Math.round(y); s.acc = 0; s.straight = false;
          const dx = Math.abs(s.x1 - s.x0);
          if (!dx && s.y0 === s.y1) { s.done = true; return; }
          if (!V6.motion) { L.x = s.x1; L.y = s.y1; s.done = true; return; }
          const lane = Lo.laneY;
          s.out = Math.abs(lane - s.y0) * K.stepIn; s.in = Math.abs(s.y1 - lane) * K.stepIn;
          if (s.out + s.in > dx) {
            if (dx < 3) { s.straight = true; L.set('walk'); return; }        // on the spot, his feet going, while his ground line moves
            const k = dx / (s.out + s.in); s.out *= k; s.in *= k;
          }
          L.walkTo(s.x1, { speed: o.speed || K.walk, onArrive: () => { L.y = s.y1; s.done = true; } });
        },
        tick: (s, dt) => {
          if (s.done) return;
          if (s.straight) {
            s.acc += dt;
            while (s.acc >= K.hut.step && L.y !== s.y1) { s.acc -= K.hut.step; L.y += Math.sign(s.y1 - L.y); }
            if (L.y === s.y1) { L.x = s.x1; L.set('idle'); s.done = true; }
            return;
          }
          const d = Math.abs(L.x - s.x0), r = Math.abs(s.x1 - L.x), lane = Lo.laneY;
          L.y = Math.round(d < s.out ? lerp(s.y0, lane, d / s.out) : r < s.in ? lerp(s.y1, lane, r / s.in) : lane);
        },
        until: s => s.done
      };
    }
    /** to the place he stands to use a thing */
    const walkSpot = (k, o) => ({ start: s => { s.w = walk(Lo.spot[k].x, Lo.spot[k].y, o); s.w.start(s.w); }, tick: (s, dt) => s.w.tick(s.w, dt), until: s => s.w.done });
    /* the rink paths: a skater's loop round the net, out on its left and in to
       the crease from the front, back on its right to the stick's place on the
       shore, so his marks draw the lap he made (whole points, world pixels) */
    function rinkPath(out) {
      const n = Lo.net, s = Lo.spot.ice, r = Lo.spot.rink, top = Lo.waterY;
      return out
        ? [[r.x, Lo.bankY], [n.x - NET.r - 4, top + 2], [n.x - NET.r - 13, n.y - 4], [n.x - NET.r + 2, s.y + 2], [s.x, s.y]]
        : [[s.x, s.y], [n.x + NET.r + 12, n.y + 3], [n.x + NET.r + 11, top + 3], [r.x, Lo.bankY]];
    }
    /** the way back to the stick's place from wherever he is: round the net's
        right side when he is out on the ice, straight along the shore when not */
    function backPath() {
      const r = Lo.spot.rink, n = Lo.net;
      if (L.y <= Lo.waterY + 1) return [[L.x, L.y], [r.x, Lo.bankY]];
      if (L.x < n.x - 8 && L.y < Lo.spot.ice.y - 2) return [[L.x, L.y], [n.x - NET.r - 4, Lo.waterY + 2], [r.x, Lo.bankY]];   // still on the way out: turn back
      const P = rinkPath(false);
      P[0] = [L.x, L.y];
      return P;
    }
    /** a Catmull-Rom curve through the points, sampled by arc length */
    function curve(P) {
      const xs = [], ys = [], ds = [];
      let d = 0;
      const at = i => P[Math.max(0, Math.min(P.length - 1, i))];
      for (let i = 0; i < P.length - 1; i++) {
        const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2);
        for (let k = i ? 1 : 0; k <= 12; k++) {
          const t = k / 12, t2 = t * t, t3 = t2 * t;
          const x = 0.5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - e[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + e[0]) * t3);
          const y = 0.5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - e[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + e[1]) * t3);
          if (xs.length) d += Math.hypot(x - xs[xs.length - 1], y - ys[ys.length - 1]);
          xs.push(x); ys.push(y); ds.push(d);
        }
      }
      return { xs, ys, ds, len: d };
    }
    function along(C, d) {
      let i = 1;
      while (i < C.ds.length - 1 && C.ds[i] < d) i++;
      const d0 = C.ds[i - 1], d1 = C.ds[i], u = d1 > d0 ? clamp((d - d0) / (d1 - d0), 0, 1) : 1;
      return [lerp(C.xs[i - 1], C.xs[i], u), lerp(C.ys[i - 1], C.ys[i], u)];
    }
    /** skate the path in whole pixels, the glide frames playing, facing the way
        he goes; the ice keeps his marks */
    function skate(path, when) {
      return {
        start: s => {
          s.done = false;
          if (when && !when()) { s.done = true; return; }
          const P = path();
          P[0] = [L.x, L.y];                       // from where he is, never a jump
          s.C = curve(P);
          s.d = 0;
          L.set('glide');
          if (!V6.motion) { const e = along(s.C, s.C.len); L.x = Math.round(e[0]); L.y = Math.round(e[1]); s.done = true; }
        },
        tick: (s, dt) => {
          if (s.done) return;
          s.d = Math.min(s.C.len, s.d + K.glide * dt);
          const p = along(s.C, s.d), q = along(s.C, Math.min(s.C.len, s.d + 4));
          const x = Math.round(p[0]), y = Math.round(p[1]);
          if (Math.abs(q[0] - p[0]) > 1) L.facing = q[0] > p[0] ? 1 : -1;
          if (x !== L.x || y !== L.y) {
            /* a frame can carry him 2 or 3 px: the blades cut every pixel between */
            const dx = x - L.x, dy = y - L.y, n = Math.max(Math.abs(dx), Math.abs(dy));
            for (let i = 1; i <= n; i++) {
              const mx = Math.round(L.x + dx * i / n), my = Math.round(L.y + dy * i / n);
              if (my > Lo.waterY + 1) mark(mx, my, dx, dy, V6.t);
            }
            L.x = x; L.y = y;
          }
          if (s.d >= s.C.len) s.done = true;
        },
        until: s => s.done
      };
    }
    /** the marks a path would leave, laid at once (a direct load, motion off, a skip) */
    function traceMarks(path) {
      const C = curve(path());
      let lx = null, ly = null;
      for (let d = 0; d <= C.len; d += 0.5) {
        const p = along(C, d), x = Math.round(p[0]), y = Math.round(p[1]);
        if (x === lx && y === ly) continue;
        if (lx !== null && y > Lo.waterY + 1) mark(x, y, x - lx, y - ly, -1e9);
        lx = x; ly = y;
      }
    }
    function face(f) { return call(() => { if (L.facing !== f) { L.facing = f; L.set('turn', { then: L.action === 'turn' ? 'idle' : null }); } }); }
    function openPanel(key) {
      return call(() => {
        if (st.view === 'topics' && V6.state.topic === key && V6.ui.panel.topic() !== key) V6.ui.panel.open({ topic: key });
      });
    }

    /* what he does at each thing */
    const DO = {
      rink: {
        /* to the stick, the poof into his gear (the stick and mask leave the
           snow under the biggest cloud), a lap out to the net, the ready
           stance, and the butterfly as a puck slides in (05 §1) */
        go: () => [
          /* already in the gear (called back while skating home): straight out again */
          ...(L.outfit === 'rink' || st.taken.rink ? [call(() => { st.taken.rink = true; })] : [
            walkSpot('rink'),
            call(() => { L.facing = -1; L.dress('rink'); }),
            wait(K.poof[0]),
            call(() => { st.taken.rink = true; }),
            wait(K.poof[1] - K.poof[0])
          ]),
          skate(() => rinkPath(true)),
          call(() => { L.facing = 1; L.set('ready'); }),
          wait(0.2),
          call(() => shoot('slide')),
          { until: () => (st.puck && st.puck.hit) || !st.puck || !V6.motion },
          wait(0.2),
          call(() => { st.nextSave = V6.t + K.save[0] + Math.random() * (K.save[1] - K.save[0]); })
        ],
        snap: () => { L.dress('rink', { poof: false }); st.taken.rink = true; L.x = Lo.spot.ice.x; L.y = Lo.spot.ice.y; L.facing = 1; L.set('ready'); traceMarks(() => rinkPath(true)); },
        /* back round the other side of the net to the shore, out of the gear
           there (the stick and mask go back in the snow), then the bench */
        undo: () => {
          const geared = () => L.outfit === 'rink' || st.taken.rink;
          return [
            call(() => { st.puck = null; }),
            skate(backPath, geared),
            { start: s => { s.on = geared(); if (s.on) { L.set('idle'); L.dress('base'); } }, until: s => !s.on || st.stT >= K.poof[0] },
            call(() => { st.taken.rink = false; }),
            { start: s => { s.on = L.busy; }, until: s => !s.on || st.stT >= K.poof[1] - K.poof[0] }
          ];
        }
      },
      music: {
        go: () => [
          walkSpot('music'),
          call(() => { st.caseState = 'full'; }),
          wait(0.3),
          call(() => { st.caseState = 'empty'; L.facing = 1; L.set('turn', { then: 'play' }); }),
          wait(0.45),
          call(() => { notes(); st.nextNotes = V6.t + 1.6; }),
          wait(0.35)
        ],
        snap: () => { st.caseState = 'empty'; L.x = Lo.spot.music.x; L.y = Lo.spot.music.y; L.facing = 1; L.set('play'); },
        undo: () => [
          call(() => { L.set('idle'); st.caseState = st.caseState === 'shut' ? 'shut' : 'full'; }),
          wait(0.25),
          call(() => { st.caseState = 'shut'; })
        ]
      },
      research: {
        go: () => [
          walkSpot('research'),
          face(1),
          call(() => { st.taken.research = true; L.set('write'); }),
          wait(0.55)
        ],
        snap: () => { st.taken.research = true; L.x = Lo.spot.research.x; L.y = Lo.spot.research.y; L.facing = 1; L.set('write'); },
        undo: () => [call(() => { L.set('idle'); st.taken.research = false; })]
      },
      shared: {
        go: () => [
          walkSpot('shared'),
          face(1),
          call(() => { st.taken.shared = true; L.set('raise'); }),
          wait(0.75)
        ],
        snap: () => { st.taken.shared = true; L.x = Lo.spot.shared.x; L.y = Lo.spot.shared.y; L.facing = 1; L.set('raise'); st.poolT = -1e9; },
        undo: () => [call(() => { L.set('idle'); st.taken.shared = false; })]
      },
      build: {
        go: () => [
          walkSpot('build'),
          face(1),
          call(() => { st.taken.build = true; L.set('type'); }),
          wait(0.6)
        ],
        snap: () => { st.taken.build = true; L.x = Lo.spot.build.x; L.y = Lo.spot.build.y; L.facing = 1; L.set('type'); },
        undo: () => [call(() => { L.set('idle'); st.taken.build = false; })]
      }
    };
    function homeSteps() {
      return [
        walk(Lo.X0, Lo.bankY, { speed: K.back }),
        call(() => { L.facing = 1; }),
        act('sitdown'),
        call(() => { L.opts.skates = false; L.set('lace'); st.breakT = 9 + Math.random() * 6; })
      ];
    }
    /** what he holds or wears goes back first, whatever he was in the middle
        of (going, doing, or on his way back): the gear needs the skate back
        and the poof; anything else of another topic is put back at once */
    function undoAll(next) {
      const steps = iceUndo(), k = st.key, held = st.hold;                // off the ice, or out of it, first
      if ((L.outfit === 'rink' || st.taken.rink) && next !== 'rink') steps.push(...DO.rink.undo());
      else if (held && LEAD[held]) steps.push(...LEAD[held].put());          // a room's thing: back where it was
      else if (k && k !== 'rink' && k !== next && (st.mode === 'doing' || st.mode === 'going')) steps.push(...DO[k].undo());
      steps.push(call(() => {
        if (next !== 'music') st.caseState = 'shut';
        ['research', 'shared', 'build'].forEach(t => { if (t !== next) st.taken[t] = false; });
        if (next !== 'shared') st.poolT = null;
        clearHold();
      }));
      return steps;
    }
    /** the route asks for topic key (or none): from wherever he is, put back what he holds and go */
    function retarget(key) {
      if (st.inside) hutShut();          // at the hut's door: out of it at once
      else if (st.door.to) doorTo(0);
      const steps = undoAll(key);
      if (key) {
        if (seated()) steps.push(act('stand'));
        steps.push(...DO[key].go(), openPanel(key));
        play(steps, 'going', key);
      } else {
        if (st.mode === 'bench' && st.steps.length === 0) return;
        steps.push(...homeSteps());
        play(steps, 'back', null);
      }
    }
    function resetThings() {
      for (const k in st.taken) st.taken[k] = false;
      st.caseState = 'shut'; st.puck = null; st.poolT = null;
      clearHold();
      iceLetGo();
    }
    function benchPose() {
      if (!Lo) return;
      L.dress('base', { poof: false });
      L.x = Lo.X0; L.y = Lo.bankY; L.facing = 1;
      L.set('lace');
    }
    function snapBench() {
      /* out on the ice when it snaps (motion off, a resize): the lap back is
         still on the ice, as if he had skated it */
      if (st.key === 'rink' && st.taken.rink && Lo) traceMarks(() => rinkPath(false));
      st.steps = []; st.mode = 'bench'; st.key = null;
      hutShut();
      resetThings();
      benchPose();
    }
    function snapDoing(key, open) {
      st.steps = [];
      hutShut();
      resetThings();
      L.dress('base', { poof: false });
      DO[key].snap();
      st.mode = 'doing'; st.key = key;
      st.nextSave = V6.t + 2.5; st.nextNotes = V6.t + 0.8;
      if (open && st.view === 'topics' && V6.state.topic === key && V6.ui.panel.topic() !== key) V6.ui.panel.open({ topic: key });
    }

    /* ---------------------------------------------------- the hut
       A click on the hut: wherever he is in his routine he puts back what he
       holds (the gear needs the skate back and the poof), gets up, walks to
       the door, opens it (the warm room shows, its light spills on the
       snow), steps into the doorway, and the push goes in after him, to the
       games. A second click, or a click anywhere, skips to the games; Esc
       sends him back to his bench; motion off goes at once. Back from the
       games, he steps out of the door and goes back to what the route asks
       for. The door swings in 3 frames of 70 ms each way, he steps 2 px in
       or out at 80 ms a pixel. */
    function doorTo(k) { st.door.to = k; st.door.t = 0; if (!V6.motion) st.door.k = k; }
    function doorTick(dt) {
      const d = st.door;
      if (d.k === d.to) return;
      if (!V6.motion) { d.k = d.to; return; }
      d.t += dt;
      const k0 = d.k;
      while (d.t >= K.hut.door && d.k !== d.to) { d.t -= K.hut.door; d.k += d.to > d.k ? 1 : -1; }
      /* the door's sounds on its frames: the latch as it starts to swing, the knock as it shuts */
      if (d.k !== k0 && Lo) {
        const x = Lo.hut.door.x + (Lo.hut.door.w >> 1) - st.cam.x;
        if (k0 === 0) sfx('hut.door.open', x);
        else if (d.k === 0) sfx('hut.door.close', x);
      }
    }
    /** out of the doorway, the door shut (a snap: motion off, a resize, another route) */
    function hutShut() {
      if (st.inside && Lo) L.y = Lo.hut.y;
      st.inside = 0; st.hutOut = false;
      st.door.k = st.door.to = 0; st.door.t = 0;
    }
    /** step v px into the doorway (v < 0) or out of it (v > 0), a pixel each K.hut.step */
    function stepDoor(v) {
      return {
        start: s => { s.left = Math.abs(v); s.acc = 0; if (!V6.motion) { L.y += v; s.left = 0; } },
        tick: (s, dt) => {
          s.acc += dt;
          while (s.left > 0 && s.acc >= K.hut.step) { s.acc -= K.hut.step; L.y += Math.sign(v); s.left--; }
        },
        until: s => s.left <= 0
      };
    }
    let leaving = false;
    function goGames() {
      if (leaving) return;
      leaving = true;
      if (V6.arcade) V6.arcade.cameIn = performance.now();   // the room inside lets him in at its door
      setTimeout(() => { leaving = false; if (V6.state.view !== 'games') V6.go({ view: 'games' }, { asked: true }); }, 0);
    }
    function hutSteps() {
      const H = Lo.hut;
      const steps = undoAll(null);
      if (seated()) steps.push(act('stand'));
      steps.push(
        walk(H.spot.x, H.y, { speed: K.hut.walk }),
        call(() => { L.facing = 1; L.set('idle'); L.lookAt(null); doorTo(3); }),
        { until: () => st.door.k === 3 || !V6.motion },
        call(() => { st.inside = 1; }),
        stepDoor(-2),
        wait(0.06),
        call(goGames)                                                    // the push follows him in: the door stays open
      );
      return steps;
    }
    function goHut() {
      st.seen = true; st.lastInput = V6.t; st.hover = null;
      if (!Lo) return;
      const H = Lo.hut;
      V6.hot.burst(H.door.x + 6, H.door.y - 2, { kind: 'sparkle' });
      /* a second click skips the walk; in the doorway already (just out of it), straight back in */
      if (st.mode === 'hut' || st.inside || !V6.motion) { goGames(); return; }
      const steps = hutSteps();                                          // what he holds now, put back on the way
      if (st.topic || V6.ui.panel.isOpen()) V6.ui.panel.close();         // the hut stands where the panel opens
      L.emote('!');
      play(steps, 'hut', null);
    }
    /** Esc on the way: back to the bench */
    function cancelHut() {
      const steps = [];
      if (st.inside) steps.push(call(() => doorTo(3)), { until: () => st.door.k === 3 || !V6.motion }, stepDoor(Lo.hut.y - L.y), call(() => { st.inside = 0; doorTo(0); }));
      else steps.push(call(() => doorTo(0)));
      play(steps.concat(homeSteps()), 'back', null);
    }
    /** back from the games: out of the door, then what the route asks for */
    function stepOut(topic) {
      const H = Lo.hut;
      st.steps = []; resetThings();
      L.dress('base', { poof: false });
      L.x = H.spot.x; L.y = H.y - 2; L.facing = -1; L.set('idle'); L.lookAt(null);
      st.inside = 1; st.door.k = st.door.to = 3;                         // in the open doorway: the push comes out through it
      st.hutOut = true;
      const steps = [
        { until: () => (st.stT >= 0.1 && !transitioning()) || st.stT >= K.room.hold[1] },
        stepDoor(2),
        call(() => { st.inside = 0; doorTo(0); })
      ];
      if (topic) steps.push(...DO[topic].go(), openPanel(topic));
      else steps.push(...homeSteps());
      steps.push(call(() => { st.hutOut = false; }));
      play(steps, topic ? 'going' : 'back', topic);
    }

    /* ---------------------------------------------------- THE ROOMS
       Round three (BUILD.md, "The way in from the pond"): the case, the
       notebook, the lantern and the laptop open rooms of their own, which
       main.js shows for the route { view: 'topics', topic }. A click: "!",
       he puts back what he holds, stands, walks over, does the lead-in (he
       ends holding the thing, or at the laptop with its screen lit), and
       only then the route (mode 'room', key = the topic, until the pond
       hides). Back from a room he is at the thing in the first frame,
       holding it, stays while the room's way out runs, puts it back and
       walks to the bench. Each LEAD entry: go() the steps over and into it,
       hold() the end of them at once (a skip, a resize, the first frame
       back), put() the steps that put it back from there. */
    const roomFor = key => !!(key && key !== 'rink' && V6.ROOMS && V6.ROOMS[key] && V6.roomOf);
    /** the topic whose room a scene id is (info.from), or null */
    function roomTopic(id) {
      const R = V6.ROOMS;
      if (!R || !id) return null;
      for (const k of ORDER) if (R[k] === id && k !== 'rink') return k;
      return null;
    }
    const transitioning = () => !!(V6.ui && V6.ui.transitioning && V6.ui.transitioning());
    /** snap him to the place he uses a thing from, facing it, in his own clothes */
    function at(k, f) {
      L.dress('base', { poof: false });
      L.x = Lo.spot[k].x; L.y = Lo.spot[k].y; L.facing = f; L.lookAt(null);
    }
    /** what is left of a room's thing goes back at once */
    function clearHold() {
      st.hold = null; st.caseOn = false; st.caseLift = 0; st.chest = false; st.lit = null;
      L.opts.case = false;
    }
    const LEAD = {
      /* the case: he bends, lifts it by its handle 2 px off the snow and
         slings it on his back (leo's back case, the one he carries on the
         trail); back, he swings it off into his hands and sets it down */
      music: {
        go: () => [
          walkSpot('music'),
          face(-1),
          call(() => { st.hold = 'music'; }),
          act('pond-reach'),
          call(() => { st.caseLift = 2; L.set('pond-lift'); }),
          wait(0.1),
          call(() => { st.caseOn = true; st.caseLift = 0; L.opts.case = true; L.set('pond-rise'); }),
          wait(0.26)
        ],
        hold: () => { at('music', -1); st.hold = 'music'; st.caseOn = true; st.caseLift = 0; L.opts.case = true; L.set('idle'); },
        put: () => [
          walkSpot('music'),
          face(-1),
          call(() => { st.caseOn = false; st.caseLift = 2; L.opts.case = false; L.set('pond-lift'); }),
          wait(0.1),
          call(() => { st.caseLift = 1; L.set('pond-reach'); }),
          wait(0.1),
          call(() => { st.caseLift = 0; }),
          wait(0.1),
          call(() => { st.hold = null; L.set('pond-rise'); }),
          wait(0.2)
        ]
      },
      /* the notebook: he takes it off the bench, open, and writes a line;
         back, it goes back on the bench, shut */
      research: {
        go: () => [
          walkSpot('research'),
          face(1),
          call(() => { st.hold = 'research'; st.taken.research = true; L.set('write'); }),
          wait(K.room.write)
        ],
        hold: () => { at('research', 1); st.hold = 'research'; st.taken.research = true; L.set('write'); },
        put: () => [
          call(() => { L.set('idle'); st.taken.research = false; st.hold = null; }),
          wait(0.15)
        ]
      },
      /* the lantern: off its post and up to his chest (raise, hold 1: 120 ms
         at his side, then the chest), its pool growing in three steps; back,
         he lowers it to his side and hangs it on its post */
      shared: {
        go: () => [
          walkSpot('shared'),
          face(1),
          call(() => { st.hold = 'shared'; st.taken.shared = true; st.chest = true; st.poolT = null; L.set('raise', { hold: 1 }); }),
          wait(0.28 + K.room.lamp)
        ],
        hold: () => { at('shared', 1); st.hold = 'shared'; st.taken.shared = true; st.chest = true; st.poolT = -1e9; L.set('raise', { hold: 1, frame: 1 }); },   // at his chest at once
        put: () => [
          call(() => { st.chest = false; L.set('raise', { hold: 0 }); }),
          wait(0.12),
          call(() => { st.taken.shared = false; st.poolT = null; st.hold = null; L.set('idle'); }),
          wait(0.15)
        ]
      },
      /* the laptop: he sits down on the snow at its crate and types; the
         screen wakes (its glass off a beat) and lights, the lines typing in.
         Back from the screen it is still lit (the push comes out of it) and
         his hands rest on the keys (the burst's pause frame); leaving it, the
         glass goes off, until he has stood up, then its idle code again */
      build: {
        go: () => [
          walkSpot('laptop'),
          face(1),
          call(() => { st.hold = 'build'; }),
          act('pond-sit'),
          call(() => { st.lit = { t0: V6.t, off: null }; }),
          wait(K.room.type)
        ],
        hold: back => {
          at('laptop', 1); st.hold = 'build';
          st.lit = { t0: -1e9, off: null };
          L.set('pond-type', back ? { frame: 7, hold: 7 } : undefined);
        },
        put: () => [
          call(() => { if (st.lit && st.lit.off === null) { st.lit.off = V6.t; if (V6.motion) sfx('term.off', L.x - st.cam.x); } }),
          act('pond-up'),
          call(() => { st.lit = null; st.hold = null; })
        ]
      }
    };
    /** a click on the thing of a room: over to it, the lead-in, then the route */
    function goRoom(key) {
      if (!Lo || !LEAD[key]) return;
      /* again (a second click, Enter): straight to the end and in */
      if (st.mode === 'room' && st.key === key) { skipRoom(); return; }
      if (!V6.motion) { routeRoom(key, true); return; }               // motion off: at once
      if (st.topic || V6.ui.panel.isOpen()) V6.ui.panel.close();      // the rink's panel: he leaves the rink for the shore
      L.emote('!');
      const steps = undoAll(key);                                      // what he holds now, put back on the way
      if (seated()) steps.push(act('stand'));
      steps.push(...LEAD[key].go(), call(() => { st.goNext = true; }));
      play(steps, 'room', key);
    }
    /** the end of the lead-in at once (a second click, a resize), the route after this frame */
    function skipRoom() {
      const key = st.key;
      if (!LEAD[key]) return;
      st.steps = [];
      hutShut();
      resetThings();
      LEAD[key].hold();
      st.mode = 'room'; st.key = key;
      st.goNext = true;
    }
    /** Esc on the way: the thing goes back, he goes back to the bench */
    function cancelRoom() {
      play(undoAll(null).concat(homeSteps()), 'back', null);
    }
    /** the route into the room: now (from a click), or just after this frame
        (from inside it, so the frame the zoom starts from is complete) */
    let routing = false;
    function routeRoom(key, now) {
      if (!key) return;
      const go = () => {
        if (layer.hidden) return;                                      // another route took the pond away
        if (!now && !(st.mode === 'room' && st.key === key)) return;   // he was sent elsewhere meanwhile
        if (!(V6.state.view === 'topics' && V6.state.topic === key)) V6.go({ view: 'topics', topic: key }, { asked: true });
      };
      if (now) { go(); return; }
      if (routing) return;
      routing = true;
      setTimeout(() => { routing = false; go(); }, 0);
    }
    /** back from a room: at its thing in the first frame, holding it; it goes
        back once the room's way out is over; then the bench (or the rink) */
    function comeBack(key, topic) {
      st.steps = [];
      hutShut();
      resetThings();
      LEAD[key].hold(true);
      const steps = [{ until: () => (st.stT >= K.room.hold[0] && !transitioning()) || st.stT >= K.room.hold[1] }];
      steps.push(...LEAD[key].put());
      if (topic) steps.push(call(() => { st.mode = 'going'; st.key = topic; }), ...DO[topic].go(), openPanel(topic));
      else steps.push(...homeSteps());
      play(steps, 'back', null);
    }
    /* ---------------------------------------------------- THE ICE
       Round eight, the way into the ocean (dive.js): "Click the same spot on the
       pond until it cracks and you fall through."
       A knock is a press on the open ice that did not move (pointer()), or the
       button of the thin spot (Enter, Space). Within K.ice.same px of a crack that
       is still there it makes that one grow: a hairline, a star (he looks up),
       branches ("!", he gets up and skates over), the web (he throws his arms out)
       and the fifth takes him: he looks down, he looks at us, the plate tips, a
       splash, a mitten turns on the water, V6.go({ view: 'dive' }).
       Anywhere else it is a new hairline. Left alone a crack closes a stage at a
       time, and he goes back to the bench.
       st.ice: cracks [{ x, y (world px; the middle), n (1 to 4), old, grow (s since it
       grew), wait (s to its next step back), fade (s into that step, or -1), flip,
       side (where he stands: 1 right), tip (the plate: 0 to 4), open (the hole),
       skin (s since it began to freeze over, or -1) }].
       The modes it adds: 'ice' (over to a crack, or standing at it), 'fall' (from the
       fifth knock until the ocean shows; its steps over, he waits under the ice for
       the files). While he is busy with anything else, or a panel is open, the ice
       only ticks. All of it runs on dt, not V6.t: with motion off a stage shows at
       once and the crack is gone at once when its time is up. */
    const iceR = () => Math.max(K.ice.same, Math.ceil(22 / (V6.stage.px || 2)));       // a thumb's width at least
    const netClear = (x, y, m) => !(Math.abs(x - Lo.net.x) < NET.r + m && y > Lo.net.y - 9 - (m >> 1) && y < Lo.net.y + 2 + (m >> 1));
    /** is (x, y), world px, open ice: past the bank's lip, not on the net */
    function onIce(x, y) {
      if (y < Lo.waterY + 1) return false;
      return !(Math.abs(x - Lo.net.x) <= NET.r + 1 && y > Lo.net.y - NET.h && y <= Lo.net.y + 1);
    }
    /** the thin spot: where the button knocks, where the bubble stops, where he comes up after a link */
    function thinSpot() {
      const s = V6.ui.safe ? hudSafe() : { bottom: 0 }, phone = H > W || W < 260;
      const y1 = (phone ? H - s.bottom : H) - 9, y = Math.round(clamp(Lo.waterY + Math.min(34, (y1 - Lo.waterY) * 0.56), Lo.waterY + 9, Math.max(Lo.waterY + 9, y1)));
      const want = Lo.X0 + 46, ok = x => x >= 30 && x <= W - 30 && (Math.abs(x - Lo.net.x) > NET.r + 22 || y > Lo.net.y + 12) && !(winTop && x < winClear - NET.r + 22 && y > winTop - 8);
      for (let d = 0; d < W; d += 4) { if (ok(want + d)) return { x: want + d, y }; if (ok(want - d)) return { x: want - d, y }; }
      return { x: clamp(want, 24, W - 24), y };
    }
    const iceFree = () => !V6.ui.panel.isOpen() && L.outfit === 'base' && !st.hold && !st.inside && !st.hutOut && !st.topic
      && (st.mode === 'bench' || st.mode === 'ice' || (st.mode === 'back' && !st.under));
    const crackAt = (x, y) => {
      let best = null, bd = iceR() + 0.5;
      for (const c of st.ice) { if (c.open) continue; const d = Math.hypot(c.kx - x, c.ky - y); if (d < bd) { bd = d; best = c; } }
      return best;
    };
    function newCrack(x, y) {
      return { x: Math.floor(x), y: Math.floor(Math.max(y, Lo.waterY + 9)), kx: x, ky: y, n: 1, old: 0, grow: 0, wait: K.ice.hold[0], fade: -1, flip: hash(Math.round(x), Math.round(y), 77) < 0.5, side: 1, tip: 0, open: false, skin: -1 };
    }
    /** one knock at (x, y), world px */
    function knock(x, y) {
      if (!Lo || st.mode === 'going' || st.mode === 'hut' || st.mode === 'room') return;
      if (V6.load) V6.load.soon('dive');
      st.seen = true; st.lastInput = V6.t;
      if (st.mode === 'fall') { if (st.fallT > K.ice.skip) goDive(); return; }
      if (st.ice.some(q => q.open && Math.hypot((x - q.x) / 23, (y - q.y) / 7) < 1.15)) { dip(x, y); return; }   // no ice there to crack
      const sx = x - st.cam.x, free = iceFree();
      let c = crackAt(x, y);
      if (c && c.n >= 4 && free) { if (st.mode !== 'ice' || st.at !== c) comeSee(c, true); fall(c); return; }
      if (!c) {
        c = newCrack(x, y);
        const small = st.ice.filter(q => q.n === 1);
        if (small.length > 4) st.ice.splice(st.ice.indexOf(small[0]), 1);
        st.ice.push(c);
      } else {
        c.wait = K.ice.hold[c.n > 1 ? 1 : 0]; c.fade = -1;
        if (free) { c.old = c.n; c.n++; c.grow = 0; c.wait = K.ice.hold[1]; }
      }
      const n = free ? c.n : 1;
      iceSound(n, sx);
      flakes(x, y, n);
      if (!free) return;
      heard([0, 0, 1, 1, 2][n]);
      if (n === 2 && st.mode === 'bench') { if (L.action === 'lace') L.set('sit'); L.lookAt(c.x, c.y); st.lookT = K.ice.hold[1]; st.breaking = 0; }
      else if (n === 3) comeSee(c, !V6.motion);
      else if (n === 4) { if (st.mode !== 'ice' || st.at !== c || st.steps.length) comeSee(c, true); L.set('ice-wobble'); }
    }
    /** how far it has come, read out (dive.js, words.knocks): the picture says it to everybody else */
    function heard(i) { const w = V6.dive && V6.dive.words && V6.dive.words.knocks; if (w && w[i] && V6.ui && V6.ui.say) V6.ui.say(w[i]); }
    /** louder and lower with every stage; the first is a dull tick */
    function iceSound(n, x) {
      const p = (name, o) => { if (V6.sound && V6.sound.play) V6.sound.play(name, Object.assign({ x: Math.round(x) }, o)); };
      if (n === 1) { p('thinice.test', { rate: 0.55, gain: 0.8 }); return; }
      p('thinice.test', { rate: 0.5 - n * 0.03, gain: 0.9 });
      p('ice.crack', [null, null, { rate: 1.3, gain: 0.55 }, { rate: 1.05, gain: 0.85 }, { rate: 0.82, gain: 1.2 }, { rate: 0.62, gain: 1.6 }][n]);
      if (n >= 4) p('ice.crack', { rate: n === 4 ? 1.12 : 0.5, gain: n === 4 ? 0.7 : 1.1, delay: 0.13 });
    }
    function flakes(x, y, n) {
      if (!V6.motion) return;
      if (n > 2) V6.hot.burst(x, y - 1, { kind: 'snow' });
      for (let i = 0; i < 2 + n; i++) drop(x + (Math.random() - 0.5) * 4, y - 1, (Math.random() - 0.5) * 34, -14 - Math.random() * 18 - n * 3, 't', y + Math.random() * 3);
    }

    /* what flies: flakes, spray, drips. Whole pixels, gravity, gone where they land */
    const drops = [];
    function drop(x, y, vx, vy, c, floor) { if (drops.length < 90) drops.push({ x, y, vx, vy, c, floor }); }
    function tickDrops(dt) {
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.vy += 190 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
        if (d.y >= d.floor && d.vy > 0) drops.splice(i, 1);
      }
    }

    /* --- him, over to it */
    /** where he stands for a crack: at its right or left end, a step off the middle, so the
        spot itself stays free to knock on (a press on him is his own: egg.js) */
    function standAt(c) {
      const good = side => { const x = c.x + side * K.ice.stand; return x > st.cam.x + 11 && x < st.cam.x + W - 11 && netClear(x, c.y + 1, 6); };
      const near = L.x >= c.x ? 1 : -1;
      return good(near) ? near : good(-near) ? -near : c.x > st.cam.x + W / 2 ? -1 : 1;
    }
    /** a way over the ice from (x0, y0) to (x1, y1), round the net's foot when it is in between */
    function iceWay(x0, y0, x1, y1) {
      const n = Lo.net, top = Lo.waterY + 3, dir = x1 < x0 ? -1 : 1, near = Math.min(5, Math.abs(x1 - x0) >> 1);
      const a0 = [x0, y0], b0 = [x1, y1], a = y0 < top ? [x0 + dir * near, top] : a0, b = y1 < top ? [x1 - dir * near, top] : b0;   // straight off the bank, and straight up to it
      const whole = P => (a === a0 ? [] : [a0]).concat(P, b === b0 ? [] : [b0]);
      const cost = (P, max) => {                                      // its length, and 60 px for every step on the net's foot
        const C = curve(P);
        let c = C.len;
        for (let i = 1; i < C.xs.length && c < max; i++) {
          const m = Math.max(1, Math.ceil((C.ds[i] - C.ds[i - 1]) / 1.5));
          for (let k = 0; k < m; k++) if (!netClear(lerp(C.xs[i - 1], C.xs[i], k / m), lerp(C.ys[i - 1], C.ys[i], k / m), 5)) c += 60;
        }
        return c;
      };
      const yb = Math.max(top, n.y - 15), yf = n.y + 7, ways = [[a, b]];
      for (const s of [1, -1]) {
        /* round this side of it: the corner behind, the post, the corner in front, in every use of them */
        const B = [n.x + s * (NET.r + 2), yb], M = [n.x + s * (NET.r + 12), n.y - 4], F = [n.x + s * (NET.r + 4), yf];
        const B2 = [n.x - s * (NET.r + 2), yb], F2 = [n.x - s * (NET.r + 4), yf];
        ways.push([a, B, b], [a, M, b], [a, F, b], [a, B, M, b], [a, M, B, b], [a, M, F, b], [a, F, M, b], [a, B, M, F, b], [a, F, M, B, b], [a, B, B2, b], [a, F, F2, b]);
      }
      let best = null, bc = Infinity;
      for (const P of ways) { const w = whole(P), c = cost(w, bc); if (c < bc) { bc = c; best = w; } }
      return best;
    }
    /** over to crack c: "!", up from the bench, out to the lane, and across the ice on his skates;
        at once when a further knock skips it, or with motion off */
    function comeSee(c, snap) {
      const from = st.at;
      st.at = c; c.side = standAt(c);
      const X = c.x + c.side * K.ice.stand, Y = c.y + 1;
      L.opts.skates = true;
      if (snap || !V6.motion) {
        if (L.y <= Lo.waterY && V6.motion) traceMarks(() => iceWay(Lo.X0 + 6, Lo.laneY, X, Y));
        L.x = X; L.y = Y; L.facing = -c.side; L.lookAt(null); L.set('ice-peer');
        st.steps = []; st.mode = 'ice'; st.key = null; st.lookT = 0;
        return;
      }
      if (from !== c || st.mode === 'bench') L.emote('!');
      const steps = [];
      if (seated()) steps.push(act('stand'));
      if (L.y <= Lo.waterY) { const dx = clamp(X - Lo.X0, -9, 9); steps.push(walk(Math.round(Lo.X0 + dx), Lo.laneY, { speed: K.hut.walk })); }
      steps.push(
        skate(() => iceWay(L.x, L.y, X, Y)),
        call(() => { L.facing = -c.side; L.lookAt(null); L.set('ice-peer'); c.wait = K.ice.hold[1]; })
      );
      st.lookT = 0; L.lookAt(null);
      play(steps, 'ice', null);
    }
    /** off the ice, to the shore by his bench (what follows walks on from there) */
    const offIce = () => skate(() => iceWay(L.x, L.y, Lo.X0 + clamp(L.x - Lo.X0, -9, 9), Lo.laneY), () => L.y > Lo.waterY);
    function leaveIce() { play(undoAll(null).concat(homeSteps()), 'back', null); }

    /* --- the fifth */
    function fall(c) {
      st.hole = { x: c.x - Lo.X0, y: c.y - Lo.waterY };                // where he comes up again
      if (!V6.motion) { V6.go({ view: 'dive' }); return; }
      const s = c.side, sx = c.x - st.cam.x, y0 = c.y + 1;
      heard(3);
      c.wait = 1e9; c.fade = -1; c.old = c.n; c.grow = 0;
      st.at = c; st.fallT = 0;
      iceSound(5, sx);
      flakes(c.x, c.y, 4); flakes(c.x + s * 14, c.y, 3);
      const slide = (dx, dy) => { L.x += -s * dx; L.y += dy; };
      play([
        call(() => { L.facing = -s; L.lookAt(null); L.emote(null); L.set('ice-down'); c.jolt = 0.12; }),
        wait(0.46),
        call(() => { L.set('ice-us'); }),
        wait(0.3),
        call(() => { c.jolt = 0.08; iceSound(2, sx); }),
        wait(0.26),
        call(() => { c.tip = 1; L.set('ice-tip'); slide(3, 1); iceSound(4, sx); }),
        wait(0.1),
        call(() => { c.tip = 2; slide(4, 2); }),
        wait(0.09),
        call(() => { c.tip = 3; c.open = true; slide(4, 2); L.set('ice-drop'); st.clip = c.y + 4; }),
        { start: q => { q.y = L.y; q.wet = false; },
          tick: (q, dt) => {
            const u = Math.min(1, st.stT / 0.26);
            L.y = Math.round(q.y + 40 * u * u);
            if (!q.wet && u > 0.35) { q.wet = true; splash(L.x, c.y + 4); }
          },
          until: () => st.stT >= 0.26 },
        call(() => { st.under = true; st.clip = null; L.emote(null); L.y = y0; }),
        wait(0.12),
        call(() => { c.tip = 4; }),
        wait(0.24),
        call(() => { st.float = { x: L.x, y: c.y + 3, t: 0 }; }),
        wait(K.ice.last),
        call(goDive)
      ], 'fall', null);
      st.mode = 'fall';
    }
    /** a click on the open water: rings and a few drops */
    function dip(x, y) {
      if (!st.splash || st.splash.small || st.splash.t > 0.35) st.splash = { x: Math.round(x), y: Math.round(y), t: 0.05, small: true };
      snd('resurface.crash', x, 1.7, 0.4);
      if (V6.motion) for (let i = 0; i < 7; i++) { const a = (Math.random() - 0.5) * 2; drop(x + a * 2, y - 1, a * 26, -34 - Math.random() * 30, i % 3 ? 't' : 'h', y + (Math.random() - 0.3) * 4); }
    }
    function splash(x, y) {
      st.splash = { x: Math.round(x), y: Math.round(y), t: 0 };
      if (V6.sound && V6.sound.play) {
        V6.sound.play('resurface.crash', { x: Math.round(x - st.cam.x), rate: 0.62, gain: 1.5 });
        V6.sound.play('resurface.crash', { x: Math.round(x - st.cam.x), rate: 0.42, gain: 0.7, delay: 0.16 });
      }
      for (let i = 0; i < 22; i++) { const a = (Math.random() - 0.5) * 2; drop(x + a * 7, y - 2, a * 62, -70 - Math.random() * 70 * (1.2 - Math.abs(a)), i % 3 ? 't' : 'h', y + (Math.random() - 0.3) * 7); }
    }
    /** into the water: the route, once this frame is drawn. The step waits for the files
        (main.js); if they never come he climbs out again */
    let diving = false;
    function goDive() {
      if (diving) return;
      diving = true;
      setTimeout(() => {
        diving = false;
        if (layer.hidden || st.mode !== 'fall') return;
        V6.go({ view: 'dive' }, { asked: true });
        if (V6.load) V6.load('dive').then(ok => { if (!ok && !layer.hidden && st.mode === 'fall') climbOut(null); });
      }, 0);
    }
    /** Esc while he waits under the ice: out again, and the step that waits is dropped */
    function cancelFall() { V6.go({ view: st.view, topic: st.topic }); if (inWater()) climbOut(null); else { const c = st.at; if (c) { c.tip = 0; c.open = false; } leaveIce(); } }

    /* --- and back: his arms on the rim, up, dry as a wet dog does it, home; the hole freezes over */
    function climb(c) {
      const s = c.side, rim = c.y + 4;
      const at2 = (x, y, a, clip) => { L.x = c.x + s * x; L.y = y; L.facing = s; st.clip = clip ? rim : null; L.set(a); };
      const drip = n => { for (let i = 0; i < n; i++) drop(L.x + (Math.random() - 0.5) * 12, L.y - 6 - Math.random() * 20, (Math.random() - 0.5) * 10, 0, 't', L.y + Math.random() * 2); };
      return [
        call(() => { at2(17, rim + 10, 'ice-haul', true); drip(6); st.float = null; snd('resurface.crash', L.x, 1.25, 0.6); }),
        wait(0.2),
        call(() => { at2(18, rim + 6, 'ice-haul', true); drip(4); }),
        wait(0.16),
        call(() => { at2(23, c.y + 2, 'ice-knee', false); st.under = false; drip(6); c.skin = 0; }),
        wait(0.3),
        call(() => { at2(25, c.y + 2, 'idle', false); drip(5); }),
        wait(0.28),
        { start: q => { q.k = -1; q.done = false; L.set('ice-shake', { onDone: () => { q.done = true; } }); snd('poof', L.x, 1.3, 0.8); },
          tick: q => {
            const k = Math.floor((st.stT - 0.14) / 0.055);
            if (k === q.k || k < 0 || k > 13) return;
            q.k = k;
            for (const d of [-1, 1]) if (k < 11) drop(L.x + d * 6, L.y - 8 - Math.random() * 22, d * (30 + Math.random() * 60), -30 - Math.random() * 40, Math.random() < 0.3 ? 'h' : 't', L.y + (Math.random() - 0.4) * 8);
          },
          until: q => q.done || !V6.motion },
        wait(0.25)
      ];
    }
    const snd = (name, x, rate, gain) => { if (V6.sound && V6.sound.play) V6.sound.play(name, { x: Math.round(x - st.cam.x), rate, gain }); };
    /** in the water at the rim of crack c, before he climbs */
    function atRim(c) {
      L.dress('base', { poof: false }); L.opts.skates = true; L.lookAt(null);
      L.facing = c.side; L.x = c.x + c.side * 12; L.y = c.y + 4 + 17; L.set('ice-rim');
      c.n = c.old = 4; c.open = true; c.tip = 4; c.skin = -1; c.fade = -1; c.wait = 1e9;    // whatever it was when he was called back
      st.clip = c.y + 4; st.under = false; st.wet = true; st.at = c;
    }
    function climbOut(topic) {
      const c = st.at;
      if (!c) { snapBench(); return; }
      atRim(c);
      play([wait(0.5), call(() => { st.wet = false; })].concat(climb(c), [offIce()], topic ? DO[topic].go().concat(openPanel(topic)) : homeSteps()), topic ? 'going' : 'back', topic);
    }
    /** back from the ocean: at the rim of the hole he fell through (or the thin spot's, after a
        link), in the first frame; up once the film over the pond is done */
    function surface(topic) {
      st.steps = []; hutShut(); resetThings(); iceClear();
      const h = st.hole, sp = h ? { x: Lo.X0 + h.x, y: Lo.waterY + h.y } : thinSpot();
      const p = onIce(sp.x, sp.y) && sp.x > 20 && sp.x < W - 20 && sp.y < H - 2 ? sp : thinSpot();
      const c = newCrack(p.x, p.y);
      c.n = c.old = 4; c.grow = 9; c.wait = 1e9; c.tip = 4; c.open = true;
      L.x = Lo.X0; L.y = Lo.bankY; c.side = standAt(c);
      st.ice.push(c);
      atRim(c);
      const steps = [{ until: () => (st.stT >= 0.45 && !transitioning()) || st.stT >= 5 }, call(() => { st.wet = false; })].concat(climb(c), [offIce()]);
      if (topic) steps.push(call(() => { st.mode = 'going'; st.key = topic; }), ...DO[topic].go(), openPanel(topic));
      else steps.push(...homeSteps());
      play(steps, 'back', null);
    }
    /** back from Earth: from where the ship came down, on foot */
    function landed(topic) {
      snapBench();
      play([{ until: () => !st.aloft }, call(() => { L.x = shipAt(); L.y = Lo.bankBack - 5; })].concat(topic ? DO[topic].go().concat(openPanel(topic)) : homeSteps()), topic ? 'going' : 'back', topic);
    }
    /** the ship comes down behind the pines where they stand thickest, which it finds in the picture (behindTrees(), space-travel.js): the same here */
    function shipAt() {
      const b = V6.screen.buf, wood = new Set(PAL.sky[V6.sky].tree.map(col)), air = new Set(PAL.ladder[V6.sky].map(col)), n = new Int16Array(W);
      for (let y = Math.round(H * 0.24); y < H * 0.72; y++) for (let x = 0; x < W; x++) { const c = b[y * W + x]; if (wood.has(c)) n[x]++; else if (y < H * 0.52 && !air.has(c)) n[x]--; }
      let at = Math.round(W * 0.3), best = -1e9;
      for (let x = Math.round(W * 0.1); x < W * 0.9; x++) { let q = 0; for (let i = -14; i <= 14; i++) q += n[x + i] || 0; if (q > best) { best = q; at = x; } }
      return at;
    }
    const inWater = () => st.under || st.wet || st.clip !== null;
    /** what gets him off the ice first, before anything else he is sent to do */
    function iceUndo() {
      const c = st.at, out = [];
      if (!Lo || L.outfit !== 'base') return out;
      if (c && !inWater() && st.mode === 'fall') { c.tip = 0; c.open = false; }
      if (c && !c.open && c.wait > 1e6) c.wait = K.ice.step;
      if (c && inWater()) { atRim(c); out.push(wait(0.12), call(() => { st.wet = false; }), ...climb(c)); }
      if (out.length || L.y > Lo.waterY) out.push(offIce());
      return out;
    }
    /** he is somewhere else at once: a hole goes with him, a crack closes in its own time */
    function iceLetGo() {
      st.ice = st.ice.filter(c => !c.open && !c.tip);
      st.ice.forEach(c => { if (c.wait > 1e6) c.wait = K.ice.step; });
      st.at = null; st.under = false; st.wet = false; st.clip = null; st.float = null; st.splash = null; st.fallT = 0;
      drops.length = 0; L.opts.skates = false;
    }
    /** nothing left of any of it (leaving the pond) */
    function iceClear() { st.ice = []; iceLetGo(); }
    /** every frame: the cracks close, the hole freezes over, the spray falls */
    function tickIce(dt) {
      if (st.mode === 'fall') st.fallT += dt;
      tickDrops(dt);
      if (st.splash && (st.splash.t += dt) > 1.6) st.splash = null;
      if (st.float) st.float.t += dt;
      const coming = st.mode === 'ice' && st.steps.length;
      for (let i = st.ice.length - 1; i >= 0; i--) {
        const c = st.ice[i];
        c.grow += dt;
        if (c.jolt > 0) c.jolt -= dt;
        if (c.skin >= 0) {
          c.skin += dt;
          if (c.skin > K.ice.freeze) { c.open = false; c.skin = -1; c.tip = 0; c.n = 3; c.old = 4; c.wait = K.ice.step; c.fade = -1; }
          continue;
        }
        if (c.open || st.mode === 'fall' || (coming && c === st.at)) continue;
        if (c.fade >= 0) {
          if ((c.fade += dt) >= K.ice.fade || !V6.motion) { c.fade = -1; c.old = --c.n; c.grow = 9; c.wait = K.ice.step; }
        } else if ((c.wait -= dt) <= 0) { if (V6.motion) c.fade = 0; else c.n = 0; }
        if (c.n <= 0) st.ice.splice(i, 1);
      }
      /* it has closed enough: nothing to see, back to his skates */
      if (st.mode === 'ice' && !st.steps.length && (!st.at || st.at.n < 2 || st.ice.indexOf(st.at) < 0)) {
        if (V6.motion) leaveIce(); else snapBench();
      } else if (st.mode === 'ice' && !st.steps.length && st.at.n === 3 && L.action === 'ice-wobble') L.set('ice-peer');
    }

    /* --- the drawing of it */
    /** a stage's sprite at (x, y), only on the ice; keep(i, j) of the pixels from its middle */
    function iceBlit(g, s, x, y, flip, keep) {
      const top = Lo.waterY, b = s.buf;
      for (let j = 0; j < s.H; j++) {
        const Y = y + j - s.ay;
        if (Y < top) continue;
        for (let i = 0; i < s.W; i++) {
          const v = b[j * s.W + (flip ? s.W - 1 - i : i)];
          if (!v) continue;
          const dx = i - s.ax + (flip && !(s.W & 1) ? 1 : 0);
          if (keep && !keep(dx, j - s.ay)) continue;
          put(g, x + dx, Y, v);
        }
      }
    }
    const STAGE = [null, 'hair', 'star', 'branch', 'web'];
    function drawIce(g, sky) {
      const T = iceTones(sky);
      for (const c of st.ice) {
        const y = c.y + (c.jolt > 0 ? 1 : 0), fl = c.flip;
        if (c.open) continue;
        const run = V6.motion ? c.grow / K.ice.run : 9;
        if (c.fade >= 0) {                                          // closing: the stage before shows through, from its ends in
          const u = c.fade / K.ice.fade;
          if (c.n > 1) iceBlit(g, iceArt(STAGE[c.n - 1], sky), c.x, y, fl);
          iceBlit(g, iceArt(STAGE[c.n], sky), c.x, y, fl, (i, j) => Math.hypot(i, j * 2.9) < 30 * (1.15 - u) && bt(c.x + i, y + j) > u);
        } else if (run < 1 && c.old) {                              // growing: it runs out from the middle
          iceBlit(g, iceArt(STAGE[c.old], sky), c.x, y, fl);
          iceBlit(g, iceArt(STAGE[c.n], sky), c.x, y, fl, (i, j) => Math.hypot(i, j * 2.9) < 4 + 26 * run);
        } else iceBlit(g, iceArt(STAGE[c.n], sky), c.x, y, fl);
        if (c.tip) drawTip(g, c, y, sky);
      }
      for (const c of st.ice) if (c.open) drawHole(g, c, c.y + (c.jolt > 0 ? 1 : 0), sky, T);   // over the cracks: they end at the water
    }
    /* the plate under him goes: hinged at his end, its free end swings down into the dark */
    const JAG = [3, 1, -1, -3, -2, 0, 2, 4, 2];
    function drawTip(g, c, y, sky) {
      const s = iceArt('tip' + c.tip, sky), m = c.side < 0;
      const right = [0, 21, 20][c.tip], top = [0, -3, -2][c.tip], hole = iceArt('hole', sky);
      const x0 = [0, -5, -12][c.tip];                               // the water it leaves open: from a broken edge to its hinge
      iceBlit(g, hole, c.x, y, c.flip, (i, j) => { const a = m ? -i : i; return a >= x0 + JAG[(j + 9) % 9] && a <= 22 && j > -5; });
      const w = s.W;
      for (let j = 0; j < s.H; j++) for (let i = 0; i < w; i++) {
        const v = s.buf[j * w + i];
        if (!v) continue;
        const a = right - w + 1 + i, b = top + j;
        if (b > 5) continue;                                        // under the water's face
        put(g, c.x + (m ? -a : a), y + b, v);
      }
    }
    function drawHole(g, c, y, sky, T) {
      const s = iceArt('hole', sky), fl = c.flip, u = c.skin >= 0 ? clamp(c.skin / K.ice.freeze, 0, 1) : 0;
      const o = col(T.o), t = V6.t;
      iceBlit(g, s, c.x, y, fl);
      const wet = (x, Y) => peek(g, x, Y) === o;
      /* rings on the water: from the splash, then slow ones from whatever is in it */
      const ring = (x, Y, r, cc) => { const n = Math.ceil(r * 6); for (let k = 0; k < n; k++) { const a = k / n * 6.283, X = Math.round(x + Math.cos(a) * r), Z = Math.round(Y + Math.sin(a) * r * 0.32); if (wet(X, Z)) put(g, X, Z, col(cc)); } };
      if (V6.motion) {
        const src = st.splash && st.splash.t < 1.5 ? st.splash : null;
        if (src) for (let k = 0; k < 3; k++) { const a = src.t - 0.06 - k * 0.2; if (a > 0 && a < 0.9) ring(src.x, src.y - 1, 3 + a * 24, a < 0.2 ? T.m : a < 0.5 ? T.b : T.p); }
        const at = st.float || (st.clip !== null && !st.steps.some(q => q.wet) ? { x: L.x, y: c.y + 3 } : null);
        if (at && c.skin < 0) { const a = (t * 0.7) % 1; ring(at.x, at.y, 5 + a * 9, a < 0.5 ? T.b : T.p); }
      }
      /* the pieces: they bob a pixel, each on its own time */
      const bob = (k, p) => (V6.motion && c.skin < 0 ? (Math.sin(t * 2.1 + p) > 0.3 ? 1 : 0) : 0), m = c.side < 0 ? -1 : 1;
      if (u < 0.75) {
        const pc = (name, dx, dy, p) => iceBlit(g, iceArt(name, sky), c.x + m * dx, y + dy + bob(1, p), m < 0);
        if (c.tip === 3) drawTip2(g, c, y, sky);
        pc('floeA', -11, 1, 0); pc('floeB', -4, -2, 2.1);
        if (c.tip >= 4 && st.clip === null) pc('floeC', 15, 1, 4);             // what came up of his plate
      }
      /* freezing over: a skin from the rim in, then dull ice with the marks of it */
      if (u > 0) {
        const iceC = col(sk(sky).ice[0]), skin = col(sk(sky).ice[1]);
        iceBlit(g, s, c.x, y, fl, (i, j) => {
          const d = Math.hypot(i / 23, j / 7), X = c.x + i, Y = y + j;
          const lv = clamp((d - 1 + u * 1.7) * 1.6, 0, 1);
          if (bt(X, Y) < lv) put(g, X, Y, bt(X + 1, Y + 2) < clamp(u * 1.6 - 0.5, 0, 1) ? iceC : skin);
          return false;
        });
        if (u > 0.6) iceBlit(g, iceArt('branch', sky), c.x, y, fl, (i, j) => bt(c.x + i, y + j) < (u - 0.6) * 2.5);
      }
    }
    function drawTip2(g, c, y, sky) {
      const s = iceArt('tip3', sky), m = c.side < 0;
      for (let j = 0; j < s.H; j++) for (let i = 0; i < s.W; i++) { const v = s.buf[j * s.W + i], a = 12 + i, b = -1 + j; if (v && b <= 5) put(g, c.x + (m ? -a : a), y + b, v); }
    }
    /** over him: what he left on the water, the splash, the spray */
    function drawSpray(g, sky) {
      const T = iceTones(sky);
      if (st.float) {
        const f = st.float, k = Math.floor(f.t / 0.24) % 4, s = floatArt(k === 3 ? 1 : k), up = f.t < 0.12 ? 3 : f.t < 0.2 ? 0 : (Math.sin(f.t * 3) > 0 ? 1 : 0);
        g.push(0, 0, [f.x - 12, f.y - 14, 24, 15 + (f.t < 0.12 ? 0 : 1)]);
        g.spr(s, f.x, f.y + up, { flip: k === 3 });
        g.pop();
        const w = (s.W >> 1) - 1;
        for (let i = -w; i <= w; i++) if ((i + k) & 1 || Math.abs(i) === w) put(g, f.x + i, f.y + 1, col(T.b));      // the water round it
      }
      if (st.splash) {
        const a = st.splash.t, n = a < 0.06 ? 1 : a < 0.15 ? 2 : a < 0.25 ? 3 : a < 0.35 ? 4 : 0;
        if (n && !st.splash.small) iceBlit(g, iceArt('splash' + n, sky), st.splash.x, st.splash.y + 1, false);
      }
      for (const d of drops) put(g, Math.round(d.x), Math.round(d.y), col(T[d.c]));
    }

    /* --- the hints: something long goes by under the ice, far too big for a pond, and a bubble
       stops under it at the thin spot. Every K.ice.hint s, only while nothing else goes on */
    const WHALE = [2, 3, 4, 5, 5, 6, 6, 6, 7, 7, 7, 7, 7, 7, 7, 7, 6, 6, 6, 6, 6, 5, 5, 5, 5, 4, 4, 4, 4, 3, 3, 3, 3, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 2, 4, 6, 7, 6, 3];   // half as wide at each 2 px, head to flukes
    const DEEPER = {};
    function deeper(sky) {
      if (DEEPER[sky]) return DEEPER[sky];
      const c = sk(sky), m = {}, r = [c.day ? TP.rink[1] : c.dusk ? PL[0] : SL[0], ...c.ref, ...c.ice].map(col), uniq = r.filter((v, i) => r.indexOf(v) === i).sort((a, b) => lum(a) - lum(b));
      for (let i = 1; i < uniq.length; i++) m[uniq[i]] = uniq[i - 1];
      return (DEEPER[sky] = m);
    }
    function tickHint(dt) {
      const h = st.hint;
      if (!V6.motion) { h.t = -1; h.bub = -1; return; }
      const quiet = st.mode === 'bench' && !st.hover && !st.ice.length && !V6.ui.panel.isOpen();
      if (h.t < 0) {
        if (!quiet) h.wait = Math.max(h.wait, 6);
        else if ((h.wait -= dt) <= 0) {
          const sp = thinSpot(), low = Math.min(H - 6, Lo.waterY + 60) - sp.y;
          h.t = 0; h.dir = Math.random() < 0.5 ? 1 : -1; h.y = Math.round(clamp(sp.y + (Math.random() - 0.3) * Math.max(8, low), Lo.waterY + 9, H - 6)); h.x = sp.x - h.dir * 30; h.sp = sp;
        }
      } else if ((h.t += dt) > K.ice.pass) { h.t = -1; h.wait = K.ice.hint[0] + Math.random() * (K.ice.hint[1] - K.ice.hint[0]); }
      if (h.t > K.ice.pass * 0.62 && h.bub < 0) h.bub = 0;
      else if (h.bub >= 0 && (h.bub += dt) > 9) h.bub = -1;
    }
    function drawHint(g, sky) {
      const h = st.hint;
      if (h.t >= 0) {
        const m = deeper(sky), u = h.t / K.ice.pass, lv = clamp(Math.min(u, 1 - u) * 5, 0, 1) * 0.94, N = WHALE.length, X = h.x + h.dir * (u - 0.5) * 150, top = Lo.waterY + 2;
        for (let i = 0; i < N * 2; i++) {
          const k = i >> 1, x = Math.round(X - h.dir * (i - N)), sway = Math.round(Math.sin(h.t * 1.7 - i * 0.045) * (i / (N * 2)) * 2.4), w = WHALE[k] * 0.62;
          const a = Math.round(h.y + sway - w), b = Math.round(h.y + sway + w);
          for (let y = Math.max(top, a); y <= b; y++) {
            if (bt(x, y) >= lv || ((y === a || y === b) && (x + y) & 1)) continue;
            const v = m[peek(g, x, y)];
            if (v) put(g, x, y, v);
          }
          if (i > 26 && i < 40) for (const s of [-1, 1]) for (let q = 0; q < 2; q++) { const y = Math.round(h.y + sway + s * (w + 1 + (i - 26) * 0.3 + q)); if (y >= top && bt(x, y) < lv && i < 40 - q * 3) { const v = m[peek(g, x, y)]; if (v) put(g, x, y, v); } }   // the fins
        }
      }
      if (h.bub >= 0 && h.sp) {
        const c = sk(sky), a = h.bub, x = h.sp.x + (a < 1 ? Math.round((1 - a) * -5) : a > 1.2 && a < 1.5 ? 1 : 0), y = h.sp.y;
        const li = col(c.ice[2]), hi = col(c.snow[1]);
        if (a < 0.35) { put(g, x, y, li); return; }
        if (a > 8.6) { put(g, x - 2, y, li); put(g, x + 2, y, li); return; }
        const w = a < 0.8 ? 1 : a < 1.4 ? 3 : 2;                    // it rises, flattens under the ice, and stays
        for (let i = -w; i <= w; i++) { put(g, x + i, y - 1, i < 0 ? hi : li); put(g, x + i, y + 1, li); }
        put(g, x - w - 1, y, hi); put(g, x + w + 1, y, li);
        if (a > 1.8) { put(g, x + 6, y - 2, li); if (a > 2.6) put(g, x - 6, y + 2, li); }
      }
    }

    /** the room's layer can take the focus with it as it hides (the terminal
        has no panel to hand it back): right after a key or a click, with the
        focus on body or still inside a hidden layer, it comes to the hotspot
        of the room's thing once the route has settled (a keyboard exit from
        the terminal lands on Build). Motion on or off. */
    function refocus(key) {
      const b = key === 'hut' ? hutBtn : btn[key];
      if (!b) return;
      setTimeout(() => {
        if (layer.hidden || !recentInput()) return;
        const a = document.activeElement, ly = a && a.closest ? a.closest('.layer') : null;
        if (!a || a === document.body || a === document.documentElement || (ly && ly.hidden)) b.focus({ preventScroll: true });
      }, 0);
    }
    /** the opening a way goes through, in the frame now (main.js: the push, and the films' moon and ice).
        round: a circle; glow: the light of its edge; deep: how far behind the opening the room stands */
    function zoomRect(topic) {
      if (topic === 'moon') return Lo ? { x: Lo.moon.x - 3 - Math.round(st.cam.x), y: Lo.moon.y - 3 - Math.round(st.cam.y), w: 7, h: 7 } : null;   // up into space (space.js)
      if (topic === 'ice') {                                            // down into the ocean and back (dive.js): the hole, or the thin spot
        if (!Lo) return null;
        const c = st.ice.find(q => q.open), p = c || thinSpot();
        return { x: p.x - 20 - Math.round(st.cam.x), y: p.y - 5 - Math.round(st.cam.y), w: 41, h: 12 };
      }
      if (!Lo) return null;
      const cx = Math.round(st.cam.x), cy = Math.round(st.cam.y), f = L.facing < 0 ? -1 : 1;
      if (topic === 'research') {                                       // the two pages of the notebook, open in his hand; else the notebook where it lies
        if (st.taken.research) return { x: (f > 0 ? L.x + 2 : L.x - 6) - cx, y: L.y - 17 - cy, w: 5, h: 2 };
        const o = Lo.obj.research, s = thingSprite('research');
        return { x: o.x - 2 - cx, y: o.y - s.ay + 1 - cy, w: 5, h: 2 };
      }
      if (topic === 'shared') { const l = lanternAt(); return { x: l.x - 2 - cx, y: l.y - 2 - cy, w: 5, h: 5, round: true }; }
      if (topic === 'music') return { x: L.x - f * 8 - 3 - cx, y: L.y - 17 - cy, w: 7, h: 7, round: true, glow: [PAL.cream, FL[4], FL[2]] };
      if (topic === 'games') {
        const D = Lo.hut.door;
        if (st.door.k !== 3) { st.door.k = st.door.to = 3; if (!layer.hidden) V6.redraw(); }      // from a tab: the door is open in the frame the push starts from
        return { x: D.x - cx, y: D.y - cy, w: LEAF[3][0] - LEAF[0][0], h: D.h - 1, deep: 1 };
      }
      if (topic !== 'build') return null;
      const r = st.screen;
      if (r) return { x: r.x, y: r.y, w: r.w, h: r.h };
      const o = Lo.obj.build;
      return { x: o.x - 2 - cx, y: o.y - 7 - cy, w: 6, h: 4 };
    }

    /* ---------------------------------------------------- the pond's sounds
       sound.js plays them (no-ops until it loads): the wind's bed while the
       pond is on screen, swelling through each gust; the lantern's quiet bed,
       panned to it (x in the frame's px); the hut's door; a crack now and
       then; the puck. His steps and actions are sound.js's own. */
    const QUIET = { set() { return QUIET; }, stop() {} };
    let beds = null;
    function bedsOn() {
      if (beds || !V6.sound || !V6.sound.loop) return;
      const lx = Lo ? Math.round(lanternAt().x - Math.round(st.cam.x)) : 0;
      beds = {
        wind: V6.sound.loop('amb.wind', { gain: 1 }) || QUIET,
        lamp: V6.sound.loop('amb.lantern', { gain: 1, x: lx }) || QUIET,
        gust: -1, up: false, lx
      };
    }
    function bedsOff() {
      if (!beds) return;
      beds.wind.stop(K.snd.fade);
      beds.lamp.stop(K.snd.fade);
      beds = null;
    }
    /** a gust (fx.wind, every 12 to 20 s) raises the wind a little and lets it
        back down from its peak; the lantern's bed follows the lantern */
    function bedsTick(t, la, cx) {
      if (!beds) return;
      const w = V6.fx.wind(t);
      if (w.u >= 0 && w.u < 0.5) {
        if (beds.gust !== w.k) { beds.gust = w.k; beds.up = true; beds.wind.set({ gain: K.snd.gust }); }
      } else if (beds.up) { beds.up = false; beds.wind.set({ gain: 1 }); }
      const lx = Math.round(la.x - cx);
      if (Math.abs(lx - beds.lx) >= 4) { beds.lx = lx; beds.lamp.set({ x: lx }); }
    }
    const sfx = (name, x) => { if (V6.sound && V6.sound.play) V6.sound.play(name, { x: Math.round(x) }); };

    /* ---------------------------------------------------- skate marks
       Where he skated, the ice keeps two blade lines (02 T20: interactions
       leave traces on the pond; 05 §3: pale 1 px scratches): fresh shavings
       for a moment, then pale scratches that stay for the visit. Through the
       net's mesh, never over its frame. */
    /* kept relative to the net, so a new layout (the options window folding, a
       resize) carries them along with the rink */
    const marks = [], markAt = new Set();
    function mark(x, y, dx, dy, t) {
      x -= Lo.net.x; y -= Lo.net.y;
      const id = (x + 2048) * 4096 + (y + 2048);
      if (markAt.has(id)) return;                       // a blade already cut here
      const n = Math.hypot(dx, dy) || 1;
      let nx = Math.round(-dy / n), ny = Math.round(dx / n);
      if (!nx && !ny) nx = 1;
      marks.push({ x, y, nx, ny, t, id });
      markAt.add(id);
      if (marks.length > 900) marks.splice(0, marks.length - 900).forEach(m => markAt.delete(m.id));
    }
    function drawMarks(g, t, c) {
      if (!marks.length) return;
      const old = col(c.scratch), fresh = col(c.snow[1]), ns = net(V6.sky);
      const ox = Lo.net.x, oy = Lo.net.y, top = Lo.waterY + 2;
      const blade = (x, y, C) => {
        if (y < top) return;
        const i = x - ox + ns.ax, j = y - oy + ns.ay;
        if (i >= 0 && j >= 0 && i < ns.W && j < ns.H && ns.buf[j * ns.W + i]) return;   // the net's frame and mesh
        put(g, x, y, C);
      };
      for (let i = 0; i < marks.length; i++) {
        const m = marks[i], C = V6.motion && t - m.t < K.fresh && t >= m.t ? fresh : old;
        blade(ox + m.x + m.nx, oy + m.y + m.ny, C);
        blade(ox + m.x - m.nx, oy + m.y - m.ny, C);
      }
    }

    /* ---------------------------------------------------- the rink: pucks and saves */
    function shoot(kind) {
      const lx = L.x, ly = L.y;
      /* the glove save: a shot in the air to his catching hand (on our right,
         he faces us); the slide: along the ice to the pad that drops to it.
         Each move starts early enough that the gear arrives with the puck
         (butterfly: 80 + 60 + 60 ms to the flared pads; glove: 50 + 80 ms) */
      if (kind === 'glove') st.puck = { kind, x0: lx + 50, y0: ly - 12, x1: lx + 16, y1: ly - 21, t0: V6.t, dur: 0.36, cue: 0.6, hit: false };
      else {
        st.puck = { kind: 'slide', x0: lx + 60, y0: ly + 14, x1: lx + 15, y1: ly + 1, t0: V6.t, dur: 0.5, cue: 0.58, hit: false };
        if (V6.motion) sfx('puck.slide', st.puck.x0 - st.cam.x);   // along the ice, from his right
      }
      if (V6.motion) sfx('puck.hit', st.puck.x0 - st.cam.x);       // off the shooter's stick, out of the picture on his right
    }
    function puckTick() {
      const p = st.puck;
      if (!p) return;
      const u = (V6.t - p.t0) / p.dur;
      if (!p.hit && u >= p.cue) {
        p.hit = true;
        L.set(p.kind === 'glove' ? 'glove' : 'butterfly');
      }
      if (u >= 1) {
        if (p.kind === 'glove') V6.hot.burst(L.x + 16, L.y - 22, { kind: 'sparkle' });
        else {
          /* the ice spray off both pad tips as they slam the ice (05 §1: 3 or 4
             light pixels at each pad tip), out past the white of the pads */
          V6.hot.burst(L.x + 16, L.y - 1, { kind: 'snow' });
          V6.hot.burst(L.x - 16, L.y - 1, { kind: 'snow' });
          st.rest = { x: p.x1 + 3 - Lo.net.x, y: p.y1 + 1 - Lo.net.y };   // the rebound stays on the ice (net-relative)
        }
        st.puck = null;
      }
    }
    function drawPuck(g) {
      const p = st.puck;
      if (!p) return;
      const u = clamp((V6.t - p.t0) / p.dur, 0, 1);
      const e = p.kind === 'glove' ? outQ(u) : u;
      const x = Math.round(lerp(p.x0, p.x1, e)), y = Math.round(lerp(p.y0, p.y1, e));
      const s = sprite('puck');
      if (p.kind === 'slide') {   // a scuff of ice spray behind it
        const c = sk(V6.sky);
        put(g, x + 3, y, col(c.ice[2])); if ((Math.floor(V6.t * 20) & 1) === 0) put(g, x + 5, y - 1, col(c.ice[2]));
      }
      g.spr(s, x, y);
    }
    function notes() {
      const fx = L.x + L.facing * 7;
      V6.hot.burst(fx, L.y - 26, { kind: 'notes' });
    }

    /* ---------------------------------------------------- the camera
       Rest at (0, 0). With a topic, it pans just enough to keep him and the
       thing clear of the panel (its size predicted before it opens). */
    function panelGuess() {
      const s = V6.ui.safe(), px = V6.stage.px || 2, T = V6.stage.T || 2;
      const vw = document.documentElement.clientWidth || innerWidth, vh = innerHeight;
      if (V6.ui.panel.isOpen()) return s;
      const narrow = V6.ui.panel.sheet ? V6.ui.panel.sheet() : window.matchMedia && matchMedia('(max-width: 759px)').matches;   // a bottom sheet in this window, or at the right
      if (narrow) return { top: s.top, right: 0, bottom: Math.max(s.bottom, Math.ceil((32 + 28 * T + 0.58 * vh) / px)) };
      const gut = 8 * T;
      return { top: s.top, bottom: s.bottom, right: Math.max(s.right, Math.ceil((gut + Math.min(216 * T, vw - 2 * gut)) / px)) };
    }
    function focusRect(key) {
      const b = thingBox(key);
      let x0 = b.x, x1 = b.x + b.w, y0 = b.y, y1 = b.y + b.h;
      const sp = key === 'rink' ? Lo.spot.ice : Lo.spot[key];
      x0 = Math.min(x0, sp.x - 14); x1 = Math.max(x1, sp.x + 14);
      y0 = Math.min(y0, sp.y - (key === 'rink' ? 34 : 50)); y1 = Math.max(y1, sp.y + 3);
      if (key === 'rink') { x0 = Math.min(x0, Lo.net.x - NET.r - 24); x1 = Math.max(x1, Lo.net.x + NET.r + 24); y1 = Math.max(y1, sp.y + 6); }   // the lap round the net
      return { x0, x1, y0, y1 };
    }
    function aim() {
      let tx = 0, ty = 0;
      const key = st.topic && (st.mode === 'going' || st.mode === 'doing') ? st.key : null;
      if (key) {
        const s = panelGuess();
        let F = focusRect(key);
        const vx0 = 4, vx1 = W - s.right - 4, vy0 = s.top + 2, vy1 = H - s.bottom - 3;
        /* where the free width allows, the whole shore stays beside the panel,
           so the other four things can still be clicked from there */
        const sh = ORDER.reduce((r, k) => { const b = thingBox(k); return { x0: Math.min(r.x0, b.x), x1: Math.max(r.x1, b.x + b.w) }; }, { x0: F.x0, x1: F.x1 });
        if (sh.x1 - sh.x0 <= vx1 - vx0) F = { x0: sh.x0, x1: sh.x1, y0: F.y0, y1: F.y1 };
        if (F.x1 - F.x0 > vx1 - vx0) tx = Math.round((F.x0 + F.x1) / 2 - (vx0 + vx1) / 2);
        else if (F.x1 > vx1) tx = F.x1 - vx1; else if (F.x0 < vx0) tx = F.x0 - vx0;
        if (F.y1 - F.y0 > vy1 - vy0) ty = Math.round(F.y1 - vy1);
        else if (F.y1 > vy1) ty = F.y1 - vy1; else if (F.y0 < vy0) ty = F.y0 - vy0;
        /* never a slice of the moon over the menu: a few rows further down, and it is out of the picture */
        const under = Lo.moon.y + 7;
        if (ty > Lo.moon.y - 14 && ty < under && under <= Lo.PY && F.y0 - under >= vy0) ty = under;
      }
      st.cam.tx = clamp(tx, 0, Lo.PX);
      st.cam.ty = clamp(ty, 0, Lo.PY);
    }
    function moveCam(dt) {
      const c = st.cam;
      if (!V6.motion) { c.x = c.tx; c.y = c.ty; return; }
      const k = 1 - Math.exp(-dt * 5);
      c.x += (c.tx - c.x) * k; c.y += (c.ty - c.y) * k;
      if (Math.abs(c.tx - c.x) < 0.5) c.x = c.tx;
      if (Math.abs(c.ty - c.y) < 0.5) c.y = c.ty;
    }

    /* ---------------------------------------------------- the name */
    function setHome(home, snap) {
      st.logoTo = home ? 0 : 1;
      if (snap || !V6.motion) st.logoK = st.logoTo;
      intro.hidden = !home || st.logoK > 0.01;
      if (!intro.hidden) placeThings();
    }
    function stepLogo(dt) {
      if (!V6.motion) st.logoK = st.logoTo;
      else if (st.logoK !== st.logoTo) {
        const d = dt / K.logo;
        st.logoK = st.logoTo > st.logoK ? Math.min(st.logoTo, st.logoK + d) : Math.max(st.logoTo, st.logoK - d);
      }
      const lift = Lo.ly + Lo.lh + 8;
      st.logoV = -Math.round((st.logoTo === 1 ? inQ(st.logoK) : io(st.logoK)) * lift);
      const show = st.logoTo === 0 && st.logoK === 0;
      if (intro.hidden === show) { intro.hidden = !show; if (show) placeThings(); }
    }

    /* ---------------------------------------------------- drawing helpers */
    function lanternAt() {
      if (st.taken.shared) {
        /* in his hand: the flame where leo drew it (the frame's meta.light,
           facing right, from his anchor); at his chest (hold 1) or up like a
           torch before the first frame of it is drawn */
        const d = L.drawn, m = d && d.spr && d.spr.meta;
        const lt = L.action === 'raise' && m && m.light ? m.light : st.chest ? [2, -12] : L.action === 'raise' ? [-3, -29] : [3, -20];
        const x = L.x + L.facing * lt[0];
        return { x, y: L.y + lt[1], gx: x, gy: L.y + 1, held: true };
      }
      const o = Lo.obj.shared;
      return { x: o.x, y: o.y - 7, gx: o.x, gy: Lo.bankY + 1, held: false };
    }
    function drawFlame(g, x, y, t) {
      const fl = V6.fx.flicker(t, 41);
      const wind = V6.fx.wind(t);
      const lean = wind.s > 0.5 ? 1 : 0;
      const k = V6.motion ? Math.floor(t * 1000 / K.flame) % FLAME.length : 1;
      const F = FLAME[k], C = fl > 0.45 ? FLAME_UP : fl < -0.45 ? FLAME_DN : FLAME_C;
      for (let j = 0; j < F.length; j++) for (let i = 0; i < 3; i++) {
        const ch = F[j][i];
        if (ch === '.') continue;
        put(g, x + i + (j < 2 ? lean : 0), y + j, col(C[ch]));
      }
    }
    function drawLaptopScreen(g, x, y, t) {
      // screen interior: 6 x 4 at (x + 2, y + 2) from the sprite's top left; the top row is the glow row
      const glow = [TP.rink[2], TP.rink[3], SL[9]];
      const q = V6.motion ? Math.floor(t / 0.25) : 5;
      put(g, x, y, col(glow[V6.motion ? Math.floor(t / 0.3) % 3 : 1]));
      for (let i = 1; i < 6; i++) put(g, x + i, y, col(glow[V6.motion ? (Math.floor(t / 0.3) + (i >> 1)) % 3 : 1]));
      // code rows growing every 250 ms, 8 steps then clear (05 §7)
      const lines = [[0, 3], [1, 4], [0, 2], [2, 3]];
      const step = q % 10;
      let drawn = 0;
      for (let r = 0; r < 3; r++) {
        const ln = lines[(r + Math.floor(q / 10)) % lines.length];
        const len = Math.max(0, Math.min(ln[1], step * 2 - r * 3 - drawn));
        for (let i = 0; i < len; i++) put(g, x + ln[0] + i, y + 1 + r, col(r === 1 ? TP.build[1] : TP.build[2]));
      }
      if (!V6.motion || Math.floor(t / 0.5) & 1) put(g, x + 5, y + 3, col(SL[9]));   // the cursor
    }
    /* round three: the screen lit as he types at it, his way into the Build
       room. The idle code above is a glance at it; lit, it is his, in the
       Build room's own glass (room-terminal.js: a green-black ground whose
       rows alternate a palette step apart, the build ramp over it), so the
       zoom's blocks run straight into it: one beat with the glass off as it
       wakes, then a title row (its bar build[1], a 3 px heading build[3]) and
       three short lines typing in under it a pixel each K.room.key in
       build[2], the cursor build[3], solid while he types and blinking at
       2 Hz after. All 6 x 4 is redrawn every frame. With lit.off set the
       glass is off (while he gets up from it), and the idle code returns once
       he stands. */
    const LITC = { off: col(SL[0]), ground: [col(PAL.sky.day.tree[0]), col(TP.build[0])], bar: col(TP.build[1]), head: col(TP.build[3]), text: col(TP.build[2]), cur: col(TP.build[3]) };
    const TEXT = [[1, 4], [1, 2], [1, 3]];   // the lines under the title row: [indent, length]
    function drawLitScreen(g, x, y, t) {
      const lit = st.lit, age = t - lit.t0;
      const dark = age < K.room.wake || (lit.off !== null && t >= lit.off);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) put(g, x + i, y + j, dark ? LITC.off : j ? LITC.ground[j & 1] : i < 3 ? LITC.head : LITC.bar);
      if (dark) return;
      let n = V6.motion ? Math.floor((age - K.room.wake) / K.room.key) : 99, cx = x + TEXT[2][0] + TEXT[2][1], cy = y + 3, typing = false;
      for (let r = 0; r < TEXT.length; r++) {
        const [x0, len] = TEXT[r], k = clamp(n, 0, len);
        for (let i = 0; i < k; i++) put(g, x + x0 + i, y + 1 + r, LITC.text);
        n -= len;
        if (k < len) { cx = x + x0 + k; cy = y + 1 + r; typing = true; break; }
      }
      if (typing || !V6.motion || Math.floor(t / 0.25) & 1) put(g, cx, cy, LITC.cur);
    }
    function drawReeds(g, t) {
      const c = sk(V6.sky), r0 = col(c.reed[0]), r1 = col(c.reed[1]);
      const xs = [Lo.X0 - 82, Lo.X0 - 79, Lo.X0 - 77, Lo.X0 + 66, Lo.X0 + 69, Lo.X0 + 90, Lo.X0 + 92, Lo.X0 + 95];
      xs.forEach((x, i) => {
        const h = 3 + ((i * 7) % 4), lean = V6.fx.sway(t, x / Lo.Ww, 1);
        const y0 = Lo.waterY - 2;
        for (let k = 0; k < h; k++) put(g, x + (k >= h - 2 ? lean : 0), y0 - k, r0);
        put(g, x + lean, y0 - h, r1);
      });
    }
    /** a little shadow under a thing on the snow: the colours under it one step darker */
    function shadowUnder(g, x, y, w) {
      const c = sk(V6.sky), m = {};
      const ramp = [c.ground[1], c.snow[0], c.snow[1], c.snow[2]].map(col);
      for (let i = ramp.length - 1; i > 0; i--) m[ramp[i]] = ramp[i - 1];
      g.remap(x - (w >> 1), y, w, 1, m);
    }

    /* ---------------------------------------------------- drawing the hut */
    /* the screen's light in the window: four ramps from V6.PAL (the topic
       accents and Groton Red, deep to pale), the glass lit from the frame
       in (Asfodelo's Room 001, pixeljoint 125543: a four-pane window glowing
       in concentric 1 px steps, rim darkest, core palest), brighter in the
       lower panes because the set stands low in the room. A TV's light
       steps every 0.8 s or so and changes colour every 5 to 9 s, with one
       100 ms frame of snow on the change (Stardew Valley's static between
       channels); motion off: one colour, still. */
    const GLOWS = [TP.rink, TP.build, TP.music, TP.research, [PAL.groton[0], PAL.groton[1], PAL.groton[3], PAL.groton[4]]].map(r => r.map(col));
    const PANE = [[[1, 1, 1, 1, 1], [1, 2, 2, 2, 1], [1, 2, 2, 2, 1], [1, 2, 2, 2, 2]], [[1, 2, 2, 2, 2], [2, 2, 3, 3, 2], [2, 3, 3, 3, 2], [2, 2, 2, 2, 2]]];
    const CH = 7;   // s a channel slot: the change falls in its first 2 s, so 5 to 9 s apart (K.hut.channel)
    function chanAt(t) {
      const k0 = Math.floor(t / CH), k = t >= k0 * CH + hash(k0, 1, 93) * 2 ? k0 : k0 - 1;
      let i = Math.floor(hash(k, 3, 93) * GLOWS.length);
      if (i === Math.floor(hash(k - 1, 3, 93) * GLOWS.length)) i = (i + 1) % GLOWS.length;
      return { i, age: t - (k * CH + hash(k, 1, 93) * 2) };
    }
    function hutWindow(g, hx, hy, t, c) {
      const ch = V6.motion ? chanAt(t) : { i: 0, age: 9 };
      const ramp = GLOWS[ch.i], snowy2 = V6.motion && ch.age < 0.1;
      const fk = Math.floor(t / 0.8), lift = V6.motion && hash(fk, 2, 97) < 0.45 ? -1 : 0;
      const n0 = col(SL[5]), n1 = col(SL[7]), d0 = col(SL[8]), d1 = col(SL[9]);
      HUT.win.panes.forEach(([px, pr], p) => {
        const lv = PANE[p >> 1];
        for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) {
          const x = hx + px - HUT.cx + i, y = hy + pr + j;
          let v;
          if (snowy2) v = hash(x, y, Math.floor(t * 30)) < 0.5 ? n0 : n1;
          /* by day the glass shows the sky's light, a glint at its upper left,
             and only the set's brightest light low inside */
          else if (c.day) v = (i + j < 2) ? d1 : (p >> 1) && i > 0 && i < 4 && (j === 1 || j === 2) ? ramp[lv[j][i] >= 3 ? 2 : 1] : d0;
          else v = ramp[clamp(lv[j][i] + lift, 0, 3)];
          put(g, x, y, v);
        }
      });
    }
    /* the room through the open door: a deep wine dark, the stove's light
       low (flameDeep over flame[0] in a 1 px checker seam, the floor in
       flame[1]), the set's light a spot on the far wall */
    function interior(x, r) {
      if (x === HUT.door.x0) return r > -4 ? FL[0] : PAL.flameDeep;      // the jamb's depth
      if (r >= -3) return FL[1];
      if (r >= -12) return FL[0];
      if (r === -13) return (x + r) & 1 ? FL[0] : PAL.flameDeep;
      return PAL.flameDeep;
    }
    function hutDoor(g, hx, hy, t, c) {
      const k = st.door.k, D = HUT.door;
      if (!k) return;
      const X = x => hx + x - HUT.cx, open = LEAF[k][0];
      for (let x = D.x0; x < open; x++) for (let r = D.y0; r <= D.y1; r++) put(g, X(x), hy + r, col(interior(x, r)));
      if (open - D.x0 > 3) { const gl = GLOWS[V6.motion ? chanAt(t).i : 0]; put(g, X(D.x0 + 2), hy - 15, gl[2]); put(g, X(D.x0 + 3), hy - 15, gl[1]); put(g, X(D.x0 + 2), hy - 14, gl[1]); }
      /* he is in the doorway: inside its frame, under the leaf */
      if (st.inside === 1) {
        g.push(0, 0, [X(D.x0), hy + D.y0, D.x1 - D.x0 + 1, D.y1 - D.y0 + 1]);
        L.draw(g, { shadow: false });
        g.pop();
      }
      doorLeaf((x, r, v) => put(g, X(x), hy + r, v), k);
      /* the room's light on the snow in front of the door, widening toward us
         (the lantern's own lit map, so by day there is none) */
      const map = litMap(V6.sky);
      if (!map) return;
      const w = open - D.x0;
      for (let j = 0; j < 4 && w > 2; j++) {
        const y = Lo.hut.y + 1 + j, z = j < 2 ? 2 : 1;
        for (let x = X(D.x0) - j; x <= X(D.x0) + w - 1 + j; x++) {
          if (j === 3 && ((x + y) & 1)) continue;          // the far edge falls off in a checker
          const v = peek(g, x, y), m = map[v];
          if (m) put(g, x, y, m[z - 1]);
        }
      }
    }
    /* snow drifted against the hut's corners (no outline: it is the ground's) */
    const DRIFT = [[0, 0, 6], [1, 1, 4], [2, 2, 2], [22, 0, 4], [40, 0, 10], [42, 1, 7], [44, 2, 4], [46, 3, 1]];   // [art column, rows up, length]
    function hutDrifts(g, hx, hy, c) {
      const s2 = col(c.snow[2]), s1 = col(c.snow[1]);
      for (const [x0, up, n] of DRIFT) {
        for (let i = 0; i < n; i++) put(g, hx + x0 - HUT.cx + i, hy - 1 - up, i === 0 && up ? s2 : up === 0 ? s1 : s2);
      }
    }
    function drawHut(g, t, c, sky) {
      const H = Lo.hut, s = hut(sky);
      shadowUnder(g, H.x + 2, H.y + 1, 34);
      shadowUnder(g, H.x + 3, H.y + 2, 26);
      /* the idle glint on the same schedule as the others, but as the small
         twinkle on the window glass (hot.glint): the shine band, swept across
         a sprite this size, would be a stripe across the whole building */
      /* the reveal: a sprite this size flashing whole would read as a fault,
         so the hut's turn is the twinkle on its window and the ring */
      const rv = revealAge('hut', t);
      const r = V6.hot.object(g, s, H.x, H.y, t, { key: 'pond:hut', seed: K.hut.seed, reveal: null, glint: false });
      if (r.s === s) {                     // a press squashes it for 50 ms: the sprite's own glass and door stand in
        hutWindow(g, H.x, r.y, t, c);
        hutDoor(g, H.x, r.y, t, c);
      }
      const hs = V6.hot.state('pond:hut');
      if (rv !== null && !hs.lit) V6.hot.ring(g, s, H.x, r.y, t);
      if (!hs.lit && !hs.visited) V6.hot.glint(g, H.x + HUT.win.x0 - HUT.cx + 2, r.y + HUT.win.y0 + 2, t, K.hut.seed);
      hutDrifts(g, H.x, H.y, c);
    }

    /* ---------------------------------------------------- the frame */
    const scratch = new V6.Surface(120, 100);
    function frame(g, t, dt) {
      if (!Lo) layout();
      const sky = V6.sky, c = sk(sky);
      buildBg();
      if (st.firstT < 0) { st.firstT = t; st.lastInput = t; }
      dt = Math.min(0.1, dt || 0);

      /* the scripts, his look, breakers, breath */
      if (!V6.motion && st.steps.length) {
        if (st.mode === 'hut') { st.steps = []; goGames(); }           // motion off on the way to the hut: the games at once
        else if (st.mode === 'room') { st.steps = []; st.goNext = true; }   // on the way into a room: the room at once
        else if (st.mode === 'ice' && st.at) comeSee(st.at, true);          // over to the crack at once
        else if (st.mode === 'fall') { st.steps = []; goDive(); }           // and through it
        else if (st.mode === 'going') snapDoing(st.key, true); else snapBench();
      }
      if (st.aloft) {                                                       // while the film shows him on his way
        const f = V6.ui.filming && V6.ui.filming();
        if (!f || (st.aloft === 'ship' ? f.u > 0.9 : !V6.micro.aloft)) st.aloft = '';   // the ship is behind the pines by then; the drop says when it is down (micro-travel.js)
      }
      doorTick(dt);
      runSteps(dt);
      tickIce(dt); tickHint(dt);
      tickLeo(dt, t);
      L.update(dt, t);
      L.surface = L.y >= Lo.waterY ? 'ice' : 'snow';                     // what his steps sound on (sound.js)
      if (st.mode === 'doing') tickDoing(t);
      if (st.panelSoon) {
        const p = V6.ui.pushing && V6.ui.pushing();
        if (p ? p.landed : !transitioning()) { const k = st.panelSoon; st.panelSoon = null; if (st.view === 'topics' && V6.state.topic === k && V6.ui.panel.topic() !== k) V6.ui.panel.open({ topic: k }); }
      }
      puckTick();
      aim(); moveCam(dt); stepLogo(dt);
      placeThings();
      const busy = st.mode !== 'bench' || !!st.hover;
      stars.quiet = busy; gusts.quiet = busy;

      const cx = Math.round(st.cam.x), cy = Math.round(st.cam.y);
      /* the cached world under the camera */
      const Bw = bg.W, src = bg.buf, dst = g.buf;
      for (let y = 0; y < H; y++) {
        const sy = y + cy;
        if (sy >= bg.H) { dst.fill(src[(bg.H - 1) * Bw], y * W, y * W + W); continue; }
        dst.set(src.subarray(sy * Bw + cx, sy * Bw + cx + W), y * W);
      }
      g.push(-cx, -cy);
      stars.update(dt, t).draw(g);
      /* stars never sit in the intro's lines */
      if (!intro.hidden) restore(g, Lo.tx - 2, Lo.ty - 2, Lo.tw + 4, Lo.th + 4, cx, cy);
      g.pop();
      snow.update(dt, t).draw(g, 1);
      g.push(-cx, -cy);

      /* reflections of what moves, then the light over them all */
      const ax = Lo.waterY;
      mirror(g, hut(sky), Lo.hut.x, Lo.hut.y, ax, { sky });
      mirror(g, signpost(sky), Lo.sign.x, Lo.sign.y, ax, { sky });
      ORDER.forEach(k => {
        if (!thingShown(k)) return;
        const o = Lo.obj[k];
        mirror(g, thingSprite(k), o.x, o.y - (k === 'music' ? st.caseLift : 0), ax, { sky });
      });
      if (!st.inside && !st.aloft && !inWater()) leoMirror(g, sky);
      drawMarks(g, t, c);
      const la = lanternAt();
      bedsTick(t, la, cx);
      if (c.lit) pool(g, la.gx, la.gy, st.taken.shared ? stepPool(t) : K.pool, litMap(sky), t);
      /* the ice: dashes over plain ice, the moon's path, the lantern's column,
         a crack glint; only the lights move on it */
      V6.fx.shimmer(g, 0, Lo.waterY + 3, Lo.Ww, Lo.Wh - Lo.waterY - 3, t, [c.ice[1], c.ice[2], c.snow[1]], { on: col(c.ice[0]), seed: 23, density: 0.9 });
      moonPath(g, t, c);
      if (c.lit) column(g, la.x, 2 * Lo.waterY - la.y, t, la.held ? 16 : 12);
      crackGlint(g, t, c);
      drawHint(g, sky);
      drawIce(g, sky);
      g.spr(net(sky), Lo.net.x, Lo.net.y);
      if (st.rest) g.spr(sprite('puck'), Lo.net.x + st.rest.x, Lo.net.y + st.rest.y);
      drawHut(g, t, c, sky);
      shadowUnder(g, Lo.sign.x, Lo.sign.y + 1, 9);
      V6.hot.object(g, signpost(sky), Lo.sign.x, Lo.sign.y, t, { key: 'pond:sign', seed: 71, reveal: null, glint: false, lift: moving() ? 0 : undefined });
      g.spr(mound(sky), Lo.sign.x, Lo.sign.y + 1);
      smoke.update(dt, t).draw(g);
      if (L.y >= Lo.waterY) drawReeds(g, t);

      /* the things and Leonardo, back to front */
      ORDER.forEach(k => {
        if (!thingShown(k)) return;
        const o = Lo.obj[k];
        if (k === 'rink' || k === 'music') shadowUnder(g, o.x, Lo.bankY, k === 'rink' ? 7 : 8);
      });
      ORDER.forEach(k => {
        const o = Lo.obj[k];
        if (!thingShown(k)) {
          /* he holds it: keyboard focus still shows where its button is */
          if (V6.hot.state('pond:' + k).focus) { const b = thingBox(k); V6.hot.brackets(g, b.x + 2, b.y + 2, b.w - 4, b.h - 4, t); }
          return;
        }
        const s = thingSprite(k);
        const r = V6.hot.object(g, s, o.x, o.y - (k === 'music' ? st.caseLift : 0), t, { key: 'pond:' + k, seed: SEED[k], reveal: revealAge(k, t), lift: moving() ? 0 : undefined });
        if (k === 'rink') g.spr(mound(sky), o.x, o.y + 1);
        /* the live flame and screen sit on the sprite's own rows: while a press
           squashes or stretches it (50 ms) the sprite's glass and glow stand in */
        const posed = r.s === s;
        if (k === 'shared') { if (posed) drawFlame(g, o.x - 1, r.y - 7, t); ember(g, o.x, r.y - 12, t); }
        if (k === 'build') {
          st.screen = { x: o.x - 2 - cx, y: r.y - 7 - cy, w: 6, h: 4 };   // in the frame's px, for zoomRect
          if (posed) { if (st.lit) drawLitScreen(g, o.x - 2, r.y - 7, t); else drawLaptopScreen(g, o.x - 2, r.y - 7, t); }
        }
      });
      if (st.taken.shared) ember(g, la.x, la.y - 6, t);
      if (st.clip !== null && !st.under) {  // in the hole: what is under the water is not seen
        g.push(0, 0, [0, 0, Lo.Ww, st.clip]);
        L.draw(g, { shadow: false });
        g.pop();
      } else if (!st.inside && !st.under && !st.aloft) {                    // in the hut's doorway he is drawn with the door (drawHut)
        L.draw(g);
        if (L.y <= Lo.bankBack) pinesOver(g, cx, cy);                       // only just back from Earth (landed)
      }
      if (L.y < Lo.waterY) drawReeds(g, t); // on the lip, nearer to us than where he walks
      /* behind the net (his feet, or the water he is in, above its foot), its frame stays in front of him */
      if ((st.clip !== null ? st.clip : L.y) < Lo.net.y) {
        const b = L.bounds(), ns = net(sky), x0 = Lo.net.x - ns.ax, y0 = Lo.net.y - ns.ay;
        if (b.x < x0 + ns.W && x0 < b.x + b.w && b.y < y0 + ns.H && y0 < b.y + b.h) g.spr(ns, Lo.net.x, Lo.net.y);
      }
      drawStems(g);
      drawSpray(g, sky);
      drawPuck(g);
      if (st.iceOn) { const p = thinSpot(); V6.hot.brackets(g, p.x - 20, p.y - 6, 40, 13, t); }   // the keyboard is on the thin spot
      marker(g, t);
      if (st.moon) for (let a = 0; a < 360; a += 4) g.p(Math.round(Lo.moon.x + Math.cos(a * Math.PI / 180) * 8), Math.round(Lo.moon.y + Math.sin(a * Math.PI / 180) * 8), V6.PAL.cream);   // pointed at: a rim of light
      V6.fx.pool.update(dt, t).draw(g);
      g.pop();

      snow.draw(g, 6);
      gusts.update(dt, t).draw(g);
      if (st.logoK < 1) {
        const ptr = st.pointer;
        V6.font.logo.draw(g, Lo.lx - cx, Lo.ly - cy + st.logoV, { t, pointer: ptr, waveAt: st.waveAt, lines: Lo.lines, sky, id: 'pond' });
      }
      g.push(-cx, -cy);
      V6.hot.particles.update(dt);
      V6.hot.particles.draw(g);
      g.pop();

      /* the lead-in is over (or skipped): into the room, now that this frame,
         the one a zoom starts from, is whole */
      if (st.goNext) { st.goNext = false; if (st.mode === 'room') routeRoom(st.key, false); }
    }
    /* the lantern's pool (03 T9, 05 T5): three flat zones on the ground plane,
       each a palette step brighter, joined by 3 px checker seams, the outer
       edge a wider checker so it reads as light falling off, not a rug; the
       zones breathe a pixel on the flame's own flicker channel, the outer one
       a step behind (Ferrari's torch pool, SBH's stepped pools) */
    function pool(g, cx, cy, r, map, t) {
      if (!map) return;
      const f0 = Math.round(V6.fx.flicker(t, 41)), f1 = Math.round(V6.fx.flicker(t - 0.11, 41));
      const R1 = r[0] + f0, R2 = r[1] + f0, R3 = r[2] + f1, sq = K.squash;
      const RX = R3 + 4, RY = Math.ceil(RX * sq);
      cx = Math.round(cx); cy = Math.round(cy);
      for (let j = -RY; j <= RY; j++) {
        const y = cy + j, jj = j / sq;
        for (let i = -RX; i <= RX; i++) {
          const d = Math.sqrt(i * i + jj * jj);
          if (d > R3 + 3) continue;
          const x = cx + i, ch = ((x + y) & 1) === 0;
          let z;
          if (d <= R1 - 1.5) z = 3;
          else if (d <= R1 + 1.5) z = ch ? 3 : 2;
          else if (d <= R2 - 1.5) z = 2;
          else if (d <= R2 + 1.5) z = ch ? 2 : 1;
          else if (d <= R3 - 3) z = 1;
          else z = d <= R3 + 3 && bt(x, y) < (R3 + 3 - d) / 7 ? 1 : 0;   // the edge falls off through the Bayer matrix
          if (!z) continue;
          const v = peek(g, x, y), to = map[v];
          if (to) put(g, x, y, to[z - 1]);
        }
      }
    }
    /* the lantern's light on the ice: a streak of 1 px dashes through its mirrored
       image, every other row, widest at the image and narrowing away from it;
       each row slips a pixel on its own slow clock (600 to 900 ms: still ice,
       05 T7 and pitfall 6). Warm, deep tones: the only thing on the ice that moves. */
    const COLUMN = [FL[0], FL[1], FL[2]].map(col);
    function column(g, x, my, t, half) {
      x = Math.round(x); my = Math.round(my);
      const top = Lo.waterY + 2;
      for (let k = -half; k <= half; k += 2) {
        const y = my + k;
        if (y < top) continue;
        const a = 1 - Math.abs(k) / (half + 1);
        if (hash(k, 7, 44) < 0.18 && Math.abs(k) > 2) continue;   // a few rows dark: a broken streak
        const len = Math.max(1, Math.round(1 + a * 5 * (0.6 + 0.4 * hash(k, 9, 44))));
        const ms = 600 + 300 * hash(k, 3, 44);
        const sh = V6.motion ? Math.round((hash(k, Math.floor(t * 1000 / ms), 44) - 0.5) * 2) : 0;
        const x0 = x - (len >> 1) + sh;
        for (let i = 0; i < len; i++) {
          const edge = i === 0 || i === len - 1;
          const c = a > 0.7 ? (edge ? COLUMN[1] : COLUMN[2]) : a > 0.4 ? (edge ? COLUMN[0] : COLUMN[1]) : COLUMN[0];
          put(g, x0 + i, y, c);
        }
      }
    }
    /* the moon's path on the ice (05 R6, Sqd's southern nights: dashes 2 to 12
       px long under the moon, narrowing toward us; fx.shimmer 'path', each row
       slipping a pixel every 600 to 900 ms), on the ice's own surface only, so
       the net and his reflection stay whole */
    const MOONPATH = {};
    function moonPath(g, t, c) {
      if (c.day) return;
      const P = MOONPATH[c.key] || (MOONPATH[c.key] = { cols: [c.ice[1], c.ice[2], c.night ? c.snow[1] : c.snow[2]].map(col), on: [...c.ice, ...c.ref].map(col) });
      const top = Lo.waterY + 3, h = Math.min(Lo.Wh, H + Math.round(st.cam.y)) - top;
      if (h > 4) V6.fx.shimmer(g, Lo.moon.x - 6, top, 13, h, t, P.cols, { mode: 'path', on: P.on, seed: 97 });
    }
    /** he is among the near pines: what they hide of him */
    function pinesOver(g, cx, cy) {
      const b = L.bounds(), wood = new Set(pine(40, 0, true, V6.sky).buf);
      wood.delete(0);
      for (let y = Math.max(b.y, cy); y < Lo.bankBack; y++) for (let x = Math.max(b.x, cx); x < Math.min(b.x + b.w, cx + W); x++) {
        const c = bg.buf[y * bg.W + x];
        if (wood.has(c)) g.buf[(y - cy) * W + x - cx] = c;
      }
    }
    function restore(g, x, y, w, h, cx, cy) {
      x = Math.max(0, Math.round(x)); y = Math.max(0, Math.round(y));
      for (let j = 0; j < h; j++) {
        const sy = y + j, dy = sy - cy;
        if (sy >= bg.H || dy < 0 || dy >= H) continue;
        const x0 = Math.max(x, cx), x1 = Math.min(x + w, cx + W, bg.W);
        if (x1 <= x0) continue;
        g.buf.set(bg.buf.subarray(sy * bg.W + x0, sy * bg.W + x1), dy * W + (x0 - cx));
      }
    }
    const LIT = {};
    function litMap(sky) {
      if (LIT[sky] !== undefined) return LIT[sky];
      const c = sk(sky), S = c.S;
      if (!S.light.length) return (LIT[sky] = null);
      /* the light's palest step is left out, so the pool stays a glow on the snow, not a hole in it */
      return (LIT[sky] = V6.fx.lit([...S.snow, ...S.ice, ...S.ground, ...c.ref], [...S.light, ...S.snowLight.slice(0, -1)]));
    }
    function stepPool(t) {
      /* the pool grows in three steps of 150 ms as he lifts it (one palette
         step each, never a smooth swell: 03 T9) */
      if (st.poolT === null) st.poolT = t;
      const k = V6.motion ? clamp(Math.floor((t - st.poolT) / 0.15) / 3, 0, 1) : 1;
      return K.pool.map((r, i) => Math.round(lerp(r, K.poolUp[i], k)));
    }

    function crackGlint(g, t, c) {
      if (!V6.motion || !cracks.length) return;
      const ev = slotAt(t, 71, 4.5, 1.5);
      if (ev.age < 0 || ev.age > 0.32) return;
      const pts = cracks[Math.floor(hash(ev.k, 3, 71) * cracks.length)];
      if (!pts || pts.length < 6) return;
      const f = Math.floor(ev.age / 0.08), i0 = Math.floor(hash(ev.k, 5, 71) * (pts.length - 6)) + f * 2;
      /* one glint in three is heard (one in each run of three, at a place in
         it of its own), where it is on screen */
      if (st.crackK !== ev.k) {
        st.crackK = ev.k;
        const p = pts[i0 + 1] || pts[0], sx = p[0] - Math.round(st.cam.x), sy = p[1] - Math.round(st.cam.y);
        if (ev.k % 3 === Math.floor(hash(Math.floor(ev.k / 3), 13, 71) * 3) && sx >= 0 && sx < W && sy >= 0 && sy < H) sfx('ice.crack', sx);
      }
      const hi = col(c.snow[2]), mid = col(c.snow[1]);   // cool whites: the near-cream paper highlight is kept off the ice (cream means "you can act here")
      for (let k = 0; k < 3; k++) { const p = pts[i0 + k]; if (p) put(g, p[0], p[1], k === 1 ? hi : mid); }
    }
    function ember(g, x, y, t) {
      if (!V6.motion || sk(V6.sky).day) return;
      const ev = slotAt(t, 81, 3, 1);
      if (ev.age < 0 || ev.age > 0.45) return;
      const f = Math.floor(ev.age / 0.09), dx = hash(ev.k, 2, 81) < 0.5 ? 0 : 1;
      if (f === 2) return;   // it blinks
      put(g, x + dx + (f > 3 ? 1 : 0), y - f, col(f < 2 ? FL[3] : FL[2]));
    }
    function leoMirror(g, sky) {
      const sc = scratch, ax = 60, ay = 86;
      sc.buf.fill(0);
      sc.push(ax - L.x, ay - L.y);
      L.draw(sc, { shadow: false });
      sc.pop();
      sc.ax = ax; sc.ay = ay;
      const axis = Math.max(Lo.waterY, L.y);
      mirror(g, sc, L.x, L.y, axis, { sky });
    }
    function revealAge(k, t) {
      if (revealDone || !V6.motion || st.view !== 'home') return null;
      const i = k === 'hut' ? ORDER.length : ORDER.indexOf(k);      // the hut last, after the five
      const a = t - (st.firstT + 0.7 + i * 0.14);
      if (k === 'hut' && a > 0.4) revealDone = true;
      return a >= 0 && a <= 0.4 ? a : null;
    }
    function marker(g, t) {
      if (markerDone || !V6.motion || st.view !== 'home' || st.mode !== 'bench') return;
      if (st.seen || ORDER.some(k => V6.hot.state('pond:' + k).visited)) { markerDone = true; return; }
      if (t - st.lastInput < 4) return;
      const b = thingBox('rink');
      V6.hot.arrow(g, b.x + (b.w >> 1), b.y - 3, t);
    }

    /* his look, the idle breakers and his breath */
    function tickLeo(dt, t) {
      if (st.mode === 'bench' && !st.steps.length) {
        if (st.hover) { /* looking */ }
        else if (st.lookT > 0) {
          st.lookT -= dt;
          if (st.lookT <= 0) { L.lookAt(null); if (L.action === 'sit') L.set('lace'); }
        } else if (V6.motion) {
          if (st.breaking > 0) {
            st.breaking -= dt;
            if (st.breaking <= 0) { L.lookAt(null); if (L.action === 'sit') L.set('lace'); st.breakT = K.breaker[0] + Math.random() * (K.breaker[1] - K.breaker[0]); }
          } else if ((st.breakT -= dt) <= 0) {
            /* a breaker: he stops, looks up at the lantern or the sky, then laces again */
            L.set('sit');
            const la = lanternAt();
            if (Math.random() < 0.6) L.lookAt(la.x, la.y); else L.lookAt(Lo.moon.x, Lo.moon.y);
            st.breaking = 1.8 + Math.random() * 0.8;
          }
        }
      } else if (st.lookT > 0) {
        st.lookT -= dt;
        if (st.lookT <= 0) L.lookAt(null);
      }
      /* breath in the cold, not through the mask, not in the hut */
      if (!V6.motion || L.outfit !== 'base' || L.action === 'walk' || L.action === 'glide' || st.inside || st.aloft || st.under || st.clip !== null) return;
      if (st.nextBreath < 0 || st.nextBreath > t + 5) st.nextBreath = t + 1 + Math.random() * 2;
      if (t >= st.nextBreath) {
        const h = L.head(), f = L.facing;
        const lean = L.action === 'lace' ? 1 : 0;
        V6.fx.breath(h.x + f * (5 + lean), h.y + 11 + lean, { dir: f, t, sky: V6.sky });
        st.nextBreath = t + K.breath[0] + Math.random() * (K.breath[1] - K.breath[0]);
      }
    }
    function tickDoing(t) {
      if (!V6.motion) return;
      if (st.key === 'rink' && !st.puck && L.action === 'ready' && t >= st.nextSave) {
        shoot(st.saves++ % 2 ? 'slide' : 'glove');
        st.nextSave = t + K.save[0] + Math.random() * (K.save[1] - K.save[0]);
      }
      if (st.key === 'music' && L.action === 'play' && t >= st.nextNotes) {
        notes();
        st.nextNotes = t + K.notes[0] + Math.random() * (K.notes[1] - K.notes[0]);
      }
    }

    /* ---------------------------------------------------- the route */
    let first = true;
    function show(view, params, info) {
      const topic = view === 'topics' ? params.topic || null : null;
      const enter = !!(info && info.enter) || first;
      first = false;
      if (!Lo) layout();
      const prevView = st.view, prev = st.topic;
      st.view = view;
      st.topic = topic;
      setHome(view === 'home', enter);
      setAlways(view === 'topics' && !topic);
      if (enter) bedsOn();
      /* back from a room (info.from, round three): the thing he took in, still in his hands */
      const back = enter && info ? roomTopic(info.from) : null;
      const film = enter && V6.motion && info && V6.ui.filming && V6.ui.filming();
      st.aloft = !film ? '' : info.from === 'micro' ? 'drop' : info.from === 'space' && lastPlace === 'earth' ? 'ship' : '';
      if (back) refocus(back);
      else if (enter && info && info.from === 'arcade') refocus('hut');
      else if (enter && info && info.from === 'space' && V6.ui.recentInput && V6.ui.recentInput()) moonBtn.focus({ preventScroll: true });   // down from space
      else if (enter && info && info.from === 'dive' && V6.ui.recentInput && V6.ui.recentInput()) iceBtn.focus({ preventScroll: true });   // up from the ocean
      if (enter && V6.motion && info && info.from === 'dive') {
        surface(topic);                    // out of the hole he fell through
        aim(); st.cam.x = st.cam.tx; st.cam.y = st.cam.ty;
      } else if (st.aloft === 'ship') {
        landed(topic);                     // out from among the pines, where his ship came down
        aim(); st.cam.x = st.cam.tx; st.cam.y = st.cam.ty;
      } else if (back && V6.motion && !roomFor(topic)) {
        comeBack(back, topic);
        aim(); st.cam.x = st.cam.tx; st.cam.y = st.cam.ty;
      } else if (enter && V6.motion && lastView === 'games') {
        stepOut(topic);                    // back from the games: out of the hut's door first
        aim(); st.cam.x = st.cam.tx; st.cam.y = st.cam.ty;
      } else if (enter || !V6.motion) {
        if (topic) snapDoing(topic, true); else snapBench();
        aim(); st.cam.x = st.cam.tx; st.cam.y = st.cam.ty;
      } else if (st.mode === 'room') {
        /* another route while he is on his way into a room (a tab, Back): he
           puts the thing back and does what that route asks */
        if (topic !== prev || view !== prevView) retarget(topic);
      } else if (topic !== prev || (topic && st.key !== topic) || (view !== prevView && st.mode === 'fall')) {   // Home or Topics while he falls calls him back too
        retarget(topic);
      } else if (topic && st.mode === 'doing' && V6.ui.panel.topic() !== topic) {
        V6.ui.panel.open({ topic });
      }
      if (enter) st.panelSoon = topic && !roomFor(topic) ? topic : null;
      placeThings();
    }
    function hide() {
      st.parting = false; st.panelSoon = null;
      bedsOff();
      V6.hot.particles.clear();
      V6.fx.pool.clear();
      /* a "!" still up goes now (a room's lead-in can be shorter than the
         bubble's 1.3 s, and it would come back with him); snapBench's
         dress without a poof cancels a poof still on its way */
      L.emote(null);
      snapBench();
      iceClear(); st.press = null; st.hint.t = st.hint.bub = -1; st.hint.wait = Math.max(st.hint.wait, 8);
      st.screen = null; st.goNext = false;
      /* the layer hides without a pointerleave or a blur: let go of hover and
         focus so nothing comes back lit (V6.ui.release blurs the button and
         sends it a pointerleave, which V6.hot.track's state hears too) */
      ORDER.forEach(k => { if (V6.ui.release) V6.ui.release(btn[k]); });
      if (V6.ui.release) { V6.ui.release(hutBtn); V6.ui.release(moonBtn); V6.ui.release(iceBtn); }
      st.hover = null; st.pointer = null; st.lookT = 0;
      L.lookAt(null);
      setCursor(false);
      st.cam.x = st.cam.y = st.cam.tx = st.cam.ty = 0;
      first = true;
    }
    /** the entry card opened by the route steps through the open topic's rows,
        in the panel's order (the pond shows no entries of its own) */
    function cardList() {
      return st.topic ? D.byTopic(st.topic).map(e => e.i) : null;
    }

    /* ---------------------------------------------------- input */
    function pointer(e) {
      if (!Lo) return;
      st.lastInput = V6.t;
      if (e.type === 'leave') { st.pointer = null; st.press = null; setCursor(false); return; }
      st.pointer = { x: e.x, y: e.y };
      const cy = Math.round(st.cam.y), cx = Math.round(st.cam.x);
      const lx = Lo.lx - cx, ly = Lo.ly - cy + st.logoV;
      const over = st.logoK < 1 && !e.ui && e.x >= lx && e.x < lx + Lo.lw && e.y >= ly - V6.font.logo.rise && e.y < ly + Lo.lh;
      const wx = e.x + cx, wy = e.y + cy;
      setCursor(over || (!e.ui && st.ice.length > 0 && onIce(wx, wy) && !!crackAt(wx, wy) && iceFree()));
      pressTick(e, over, wx, wy);
      if (e.type === 'down') {
        if (over) { st.waveAt = V6.t; return; }
        if (!e.ui && st.mode === 'going' && st.key) snapDoing(st.key, true);   // a click skips the walk
        else if (!e.ui && st.mode === 'hut') goGames();                         // to the hut too
        else if (!e.ui && st.mode === 'room' && st.key) skipRoom();             // and into a room
      }
    }
    /** a knock is a press on the bare ice that stays where it is: the first finger or the main
        button, no more than K.ice.move css px, let go of within K.ice.press s. A drag, a scroll,
        a pinch (a second finger, a cancelled press) and a press on him, on a thing or on the HUD
        are none. Timed by the events' own clock, so a page that stutters loses no tap */
    function pressTick(e, over, wx, wy) {
      const ev = e.ev || {}, p = st.press, far = () => Math.hypot(ev.clientX - p.cx, ev.clientY - p.cy) > K.ice.move;
      if (e.type === 'down') {
        st.press = null;
        const on = ev.target, bare = !on || !on.closest || on.id === 'screen' || on.id === 'stage' || on.id === 'ui' || on === layer;
        if (over || e.ui || !bare || ev.isPrimary === false || ev.button || ev.ctrlKey || !onIce(wx, wy)) return;
        if (st.mode === 'going' || st.mode === 'hut' || st.mode === 'room') return;       // this click skips his walk
        if (V6.leo.hit && V6.leo.hit(e.x, e.y, 2)) return;                                // his own (egg.js)
        st.press = { x: wx, y: wy, cx: ev.clientX, cy: ev.clientY, id: ev.pointerId, t: ev.timeStamp, z: window.visualViewport ? visualViewport.scale : 1 };
      } else if (p && ev.pointerId === p.id) {
        if (e.type === 'move') { if (far()) st.press = null; return; }
        st.press = null;
        if (ev.type !== 'pointerup' || far() || ev.timeStamp - p.t > K.ice.press * 1000) return;
        if (window.visualViewport && Math.abs(visualViewport.scale - p.z) > 0.01) return;
        knock(p.x, p.y);
      }
    }
    function setCursor(on) {
      if (on === st.overLogo) return;
      st.overLogo = on;
      const s = document.getElementById('stage');
      if (s) s.style.cursor = on ? 'var(--cur-hand, pointer)' : '';
    }
    function key(ev) {
      const a = document.activeElement, row = ORDER.map(k => btn[k]).concat(hutBtn, moonBtn, iceBtn), i = row.indexOf(a);
      if (ev.key === 'Escape' && st.mode === 'going' && st.topic) { V6.ui.panel.close(); return true; }
      if (ev.key === 'Escape' && st.mode === 'hut') { cancelHut(); return true; }
      if (ev.key === 'Escape' && st.mode === 'room') { cancelRoom(); return true; }
      if (ev.key === 'Escape' && st.mode === 'ice') { leaveIce(); return true; }
      if (ev.key === 'Escape' && st.mode === 'fall') { cancelFall(); return true; }
      if (i < 0) return false;
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
        const j = clamp(i + (ev.key === 'ArrowRight' ? 1 : -1), 0, row.length - 1);
        row[j].focus();
        return true;
      }
      return false;
    }
    function resize() {
      const where = () => Lo && [Lo.hut.x, Lo.hut.y, Lo.X0, Lo.bankY].join();
      const was = where();
      layout();
      /* a resize that moves neither the hut nor his bench (the fonts settling
         as the scene is made, a panel opening) lets whatever he is doing go on:
         a walk, the walk into the hut or out of it, a lap of the rink */
      if (where() === was && (st.steps.length || st.mode !== 'bench')) { aim(); placeThings(); return; }
      if (st.mode === 'hut') { st.steps = []; goGames(); }
      else if (st.mode === 'fall') { st.steps = []; st.under = true; st.clip = null; if (st.at) { st.at.open = true; st.at.tip = 4; } goDive(); }
      else if (st.mode === 'ice') { if (st.at && onIce(st.at.x, st.at.y) && st.at.x > 24 && st.at.x < W - 24 && st.at.y < H - 2) comeSee(st.at, true); else { iceClear(); snapBench(); } }
      else if (st.mode === 'room' && st.key) skipRoom();                 // the end of the lead-in where he now stands, then the room
      else if ((st.mode === 'doing' || st.mode === 'going') && st.key) snapDoing(st.key, true);
      else if (st.mode === 'back') snapBench();
      aim(); st.cam.x = st.cam.tx; st.cam.y = st.cam.ty;
      placeThings();
    }
    V6.on('safe', s => {
      if (layer.hidden || !Lo) return;
      if (V6.ui.panel.isOpen() || st.mode !== 'bench') { placeThings(); return; }
      if (Math.abs(s.top - Lo.top) >= 3 || Math.abs(s.bottom - Lo.bottom) >= 3) resize();
      else placeThings();
    });
    V6.on('sky', () => { st.placed = ''; });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (Lo) resize(); });

    Object.assign(inst, { show, hide, frame, pointer, key, resize, cardList, zoomRect, parting: how => { st.parting = how !== 'pan'; }, _st: st, _leo: L, _lo: () => Lo, _ice: { knock, thinSpot, iceWay, onIce, netClear }, _marks: marks, _art: { sprite, pine, bench, post, crate, net, mound, hut } });
    return inst;
  }
})();
