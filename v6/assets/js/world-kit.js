'use strict';
/* v6 · world-kit.js · World C, the kit. Owner: kit. Contract: v6/BUILD.md.

   A small stage set up like a character-select or equipment screen: a red
   velvet proscenium, a cyclorama painted in the colours of Groton's sky, a
   spotlight cone from above with dust drifting in it, a polished floor that
   reflects him, and Leonardo in the light with his five topics in equipment
   slots around him. Choosing a slot changes his outfit, turns the set behind
   him into that topic's, he walks to his mark in it (skates, in goal) and
   does the topic's signature action, and the topic panel opens with the work
   (instance.ownsPanel). Home and Topics are the same stage
   (instance.seamlessViews): the name dissolves away, he walks to where the
   panel leaves him room with the light and the slots following, the floor
   rises or sinks under him, the slot plates come up.

   Where each choice comes from (REFERENCES.md and the notes behind it):
     stage      03 "C) The kit stage": a three-band static spotlight cone
                with 6 to 10 dust motes inside it (T24, Sworcery's shaft,
                saint11's dust rule), a floor reflection darkened 2 steps
                and fading over 8 to 10 px (T10, Kingdom), 3 or 4 corner
                stars twinkling at 200 ms (T6), one backdrop system per
                topic, budget at most 0.8 % of pixels per frame. 05 T16: the
                wedge is one tone lighter per band, 10 px wide at the top,
                about 30 at the floor, with a flat stepped floor pool
                (T5: 56 x 10, 40 x 7, 24 x 4); planks every 3 to 5 px (cure).
                Light comes from the upper left on every sprite.
     slots      02 T14: grid selection, a 1 px spark inner border and corner
                brackets 1 px out, breathing, sliding 3 x 33 ms between
                slots; the glove pointer (Sea of Stars) and a warm dither
                halo behind the chosen outfit, the others dimmed. 02 T1/T2
                hover and focus, T3 idle glint, T4 reveal flash, T10 press.
     swap       02 kit: a one-frame spark silhouette flash, a sparkle burst,
                his "!" or similar; 03 C: 4 to 6 sparkles staggered 40 ms;
                leo.js's dress poof (5 x 70 ms) and emotes (02 T8).
     sets       rink: ice dashes at 200 ms (03 C, T11), boards, a net with a
                1 px checker mesh and a dark red inner line (05 R1, SBH),
                the crease (05 R1); music: stands and a 2 s soft band pulse
                (03 C, 05 R8 cure's stage); research: shelves (05 R15, R14)
                and a 1 px scan line every 6 s (03 C) over a knee on a light
                box (his knee exoskeleton work); build: monitors with code
                rows growing every 250 ms and a 1 px LED blinking at 500 ms
                (05 T9, T10, Stasis); shared: string lights on a catenary,
                bulbs toggling at 400 to 900 ms (05 T15) and a small fire,
                5 x 7, 7 frames at 80 ms with one bloom frame and an ember
                every 2 to 4 s (03 T8), in the flame ramp.
     character  leo.js at 34 px, eyes-only looking in the kit (01 T10),
                glancing (eyes and face) at a hovered slot; signature
                actions: rink ready then the butterfly, music play,
                research write, build type, shared wave (05, leo.js).

   Layout: the stage is about 160 x 100 art px on a 1440 x 900 window (zoom
   2), 195 x 422 on a phone (zoom 1; tablets held upright and small or
   square windows too, roomy()), so every place is measured, never
   fixed. Home is a character-select screen where it fits (solveCentre):
   the name centred over the stage as its title, him centre stage under it
   in the light, a column of slots on each side at the same distance from
   him, the intro beside him like a fighter's card. Where the intro cannot
   hold 20 characters a line there (1024 x 768 and 1280 x 720 at dpr 1),
   the name goes to the top left with the intro under or beside it, and him
   and his slots stand where they balance best (solveSide). Topics centres
   him and his slots in the room the HUD and the panel leave, the plates
   outside the columns (solveGroup); portrait stages stack the name, him
   and the slots (solveStack), and a tablet held upright with a panel up has
   one column of five beside him. Columns stand on the floor beside his feet,
   rise by whole slots over the variation window or hang down toward the
   stage's front edge where that window leaves a low stage; the name and the intro
   must suit both states of that window, so folding it only moves the
   group. Everything keeps clear of the HUD, the curtains, the panel (its
   place kept free before it opens) and his hop and emote; re-run on
   'safe', 'resize' and font load, cached per state.

   Motion off: one still frame; every change snaps (no flash, poof, glide or
   dissolve); hover outlines, brackets and focus keep working. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.scene || !V6.PAL) return;
  const P = V6.PAL, col = V6.col;
  const BAY = V6.BAYER;
  const bayT = (x, y) => (BAY[(x & 3) | ((y & 3) << 2)] + 0.5) / 16;   // centred threshold, 0..1

  /* ------------------------------------------------------------ numbers */
  const K = {
    slot: 20, slotGap: 3,          // 02 T14 grid slots: a 16 px icon in a 16 px well, a 2 px frame
    bodyHW: 15, bodyH: 37,         // room kept for him in the topics' clothes; the set pieces stand from here out
    gearHW: 17,                    // with a topic chosen: his goalie stance is up to 34 wide (the butterfly, 46, takes the gap beside it)
    homeHW: 11,                    // on Home, in his own clothes: idle, look, hop and wave span -11..11 (measured)
    hopH: 42,                      // the hop's apex: his hair 42 rows above his feet (leo.js, measured)
    bubbleTop: 48,                 // his emote standing: 1 px over his hair, 13 rows, 14 with the overshoot
    bubbleH: 16,                   // emote headroom (hot.js: 13 px plus the gap)
    floorBack: 5,                  // floor rows behind his feet
    floorRoom: 7,                  // rows kept under his feet for the reflection
    margin: 3,
    flash: 0.08,                   // the silhouette flash, one 80 ms frame (saint11, 02 T4 frame length)
    sparks: [0, 0.04, 0.08, 0.12, 0.16],   // 03 C: 4 to 6 sparkles staggered 40 ms
    setAt: 0.08 + 0.105,           // the set changes under the poof's biggest cloud (leo.js swaps at 1.5 x 70 ms)
    poseAt: 0.08 + 0.35,           // the poof is 5 x 70 ms; then the signature action and the emote
    panelAt: 0.78,                 // REFERENCES: a click's walk takes at most 1.2 s
    panelIn: 0.3,                  // and the panel waits this long after he strikes his pose
    walk: 48, walkFor: 0.9,        // px/s to his mark, faster when the walk would take longer than this (s)
    follow: 20,                    // per second: the light, the slots and the set follow him along the stage
    setStep: 0.06, setSteps: 4,    // the set dissolves through a 4 x 4 Bayer in 4 x 60 ms
    logoStep: 0.05, logoSteps: 4,  // the name dissolves in 4 x 50 ms
    glide: [0.25, 0.7, 60],        // the floor (him on it) and the slots move to a new layout in one smooth step: s at least, at most, px/s
    emoteGap: 3,                   // 02 T8: at least 3 s between emotes
    breath: [3.2, 4.0],            // 03 T15: breath every 3.2 to 4 s in the cold (the rink)
    notes: [2.6, 3.4],             // 05 R24: notes pop while he plays
    breaker: [9, 15],              // Sea of Stars: an idle breaker every 8 to 15 s
    hint: 4,                       // 02 T6: the marker after 4 s without input, first visit only
    reflect: 9,                    // 03 C: the reflection fades over 8 to 10 px
    pulse: 2,                      // 03 C: music, a 2 s soft band pulse
    scan: 6,                       // 03 C: research, a 1 px scan line every 6 s
    led: 0.5,                      // 03 C: build, a 1 px LED at 500 ms
    code: 0.25,                    // 05 T10: a code row grows every 250 ms
    fire: 0.08, fireAt: 14,        // 03 T8: 7 flame frames at 80 ms; px beside him, clear of the slots' column and its halo
    star: 0.2                      // 03 C: corner stars twinkle at 200 ms
  };
  const TOPIC = {
    rink: { emote: '!', sig: 'butterfly', rest: 'ready' },
    music: { emote: 'note', sig: 'play', rest: 'play' },
    research: { emote: '?', sig: 'write', rest: 'write' },
    build: { emote: 'dots', sig: 'type', rest: 'type' },
    shared: { emote: 'heart', sig: 'wave', rest: 'idle' }
  };
  const SEEDS = { rink: 611, music: 623, research: 647, build: 659, shared: 673 };

  /* ------------------------------------------------------------ colours */
  const CREAM = col(P.cream), INK = col(P.ink), DEEP = col(P.deep);
  /* one step lighter / darker along the palette's own ramps (for light and
     shade without new colours). The cyclorama's ladder comes first so the
     cone stays in its hue; other ramps after; the first ramp to claim a
     colour wins. */
  const MAPS = {};
  function stepMaps(sky) {
    if (MAPS[sky]) return MAPS[sky];
    const up = new Map(), down = new Map();
    const add = r => {
      if (!r || r.length < 2) return;
      for (let i = 0; i < r.length; i++) {
        const c = col(r[i]);
        if (i + 1 < r.length && !up.has(c)) up.set(c, col(r[i + 1]));
        if (i > 0 && !down.has(c)) down.set(c, col(r[i - 1]));
      }
    };
    add(cycRamp(sky));
    [P.plum, P.slate, P.wood, P.flame, P.cloth, P.skin, P.hair, P.topic.rink, P.topic.music, P.topic.research,
      P.topic.build, P.topic.shared, P.ladder.night, P.ladder.dusk, P.ladder.day].forEach(add);
    // the spark is the interaction colour: it never shades
    up.delete(CREAM); down.delete(CREAM);
    const objDown = {};
    down.forEach((v, k) => { objDown[k] = v; });
    // the cone's three bands: a colour of the cyc rises two ladder steps a
    // band (its steps are only about 3 L apart), anything else one
    const cyc = new Set(cycRamp(sky).map(c => col(c)));
    const lift = (c, n) => { for (let k = 0; k < n; k++) { const v = up.get(c); if (v === undefined) break; c = v; } return c; };
    const cone = [null, new Map(), new Map(), new Map()];
    const all = new Set([...up.keys(), ...down.keys()]);
    // the night ladder's steps are about 3 L apart, so its bands rise two
    // steps each; the dusk ladder's are about 10 L apart and by day the cyc
    // is already bright: there the bands rise one step, one, two
    const steps = sky === 'night' ? [0, 2, 4, 6] : [0, 1, 1, 2];
    all.forEach(c => { for (let b = 1; b <= 3; b++) { const v = lift(c, cyc.has(c) ? steps[b] : b); if (v !== c) cone[b].set(c, v); } });
    return (MAPS[sky] = { up, down, objDown, cone });
  }
  /* the cyclorama: the sky's dither ladder, dark at the top, lit toward the
     floor like a cyc with footlights (Ferrari's skies, 04 F18) */
  function cycRamp(sky) {
    const L = P.ladder;
    if (sky === 'day') return [L.day[0], L.day[1], L.day[2], L.day[3], L.day[4]];
    if (sky === 'dusk') return [L.dusk[0], L.dusk[1], L.dusk[2], L.dusk[3], L.dusk[4]];
    return [L.night[1], L.night[2], L.night[3], L.night[4], L.night[5], L.night[6], P.slate[2], P.slate[3]];
  }
  const CYC_BANDS = { night: 6, dusk: 4, day: 4 };   // how many ladder steps the cyc itself uses
  /* how many steps the set pieces sit below their day colours (Ferrari's
     time of day as palette keyframes: the same art, shifted) */
  const SET_DARK = { night: 3, dusk: 2, day: 0 };
  const FLOOR = {
    night: { base: P.wood[1], seam: P.wood[0], edge: P.wood[2], lip: P.wood[2], face: P.wood[0], house: P.plum[0] },
    dusk: { base: P.wood[1], seam: P.wood[0], edge: P.wood[3], lip: P.wood[3], face: P.wood[0], house: P.plum[0] },
    day: { base: P.wood[2], seam: P.wood[1], edge: P.wood[3], lip: P.wood[4], face: P.wood[1], house: P.plum[1] }
  };
  const VAL_H = 8;                  // the valance's height: the name rests below it
  const PK = {};
  const pk = v => (PK[v] === undefined ? (PK[v] = col(v)) : PK[v]);

  /* ------------------------------------------------------------ sprites
     Hand-made, built once from V6.PAL. Light from the upper left; ink
     outlines; inner lines one step darker; no dither inside a sprite. */
  const SPR = {};
  function sprites() {
    if (SPR.ok) return SPR;
    const S = K.slot;
    /* the slot: a raised frame (the UI frame look, BUILD "Frames") around a
       recessed ink well that holds a 16 x 16 icon */
    SPR.slot = V6.make(S, S, s => {
      s.box(0, 0, S, S, P.deep, true);
      s.hl(1, 1, S - 2, P.plum[3]); s.vl(1, 2, S - 3, P.plum[3]);
      s.hl(2, S - 2, S - 3, P.plum[2]); s.vl(S - 2, 2, S - 4, P.plum[2]);
      s.p(1, S - 2, P.plum[2]); s.p(S - 2, 1, P.plum[2]);
      s.r(2, 2, S - 4, S - 4, P.ink);
      s.hl(2, 2, S - 4, P.deep); s.vl(2, 3, S - 5, P.deep);   // the lip's shadow inside the well
    });
    /* the warm halo behind the chosen outfit (02 T14): a radial dither in
       the flame ramp, solid near the frame, thinning outward */
    SPR.halo = V6.make(32, 32, s => {
      const c = 15.5;
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
        const ax = Math.abs(x - c), ay = Math.abs(y - c);
        const d = Math.max(ax, ay, (ax + ay) * 0.74);   // an octagon around the square frame
        if (d < 10 || d > 15) continue;
        if (d < 11.5) s.p(x, y, P.flame[1]);
        else if (d < 13) s.p(x, y, ((x + y) & 1) ? P.flame[1] : P.flame[0]);
        else if (d < 14.2) s.p(x, y, P.flame[0]);
        else if ((x + y) & 1) s.p(x, y, P.flame[0]);
      }
    });
    SPR.halo.ax = 16; SPR.halo.ay = 16;
    /* the spotlight: a can on a short yoke, lit from the upper left, the
       lens in the flame's palest step */
    SPR.lamp = V6.sprite([
      '..kkk..',
      '...k...',
      '.kkkkk.',
      'kMmmmdk',
      'kMmmmdk',
      'kmmmmdk',
      '.kllLk.'
    ], { k: P.ink, M: P.slate[5], m: P.slate[3], d: P.slate[2], l: P.flame[3], L: P.flame[4] });
    SPR.lamp.ax = 3; SPR.lamp.ay = 0;
    /* the hockey net, front view (05 R1, R2): red posts and crossbar lit on
       the left, a dark red inner line for depth, a white base; the mesh is
       drawn live as a 1 px checker so the cyc shows through */
    SPR.net = V6.make(38, 24, s => {
      const w = 38, h = 24;
      s.r(0, 0, w, 3, P.ink); s.r(0, 0, 3, h, P.ink); s.r(w - 3, 0, 3, h, P.ink);
      s.hl(1, 1, w - 2, P.flame[2]); s.vl(1, 1, h - 2, P.flame[2]); s.vl(w - 2, 1, h - 2, P.flame[1]);
      s.p(1, 1, P.flame[3]);
      s.hl(3, 2, w - 6, P.flame[0]); s.vl(2, 2, h - 3, P.flame[1]); s.vl(w - 3, 2, h - 3, P.flame[0]);
      s.hl(3, h - 1, w - 6, P.slate[8]);
    });
    /* a music stand (05 R8): a black desk with a sheet of music on it, a
       thin column and a tripod */
    SPR.stand = V6.sprite([
      'kkkkkkkkkkk',
      'kwwwwwwwwwk',
      'kwsssssssWk',
      'kwwwwwkwwWk',
      'kwsssksskWk',
      'kwwwkwwwwWk',
      'kwssssssskk',
      'kkkkkkkkkkk',
      'kmmmmmmmmmk',
      '.kkkkkkkkk.',
      '....kmk....',
      '....kmk....',
      '....kmk....',
      '....kmk....',
      '....kmk....',
      '....kMk....',
      '....kmk....',
      '....kmk....',
      '....kmk....',
      '....kmk....',
      '...kkmkk...',
      '..kmk.kmk..',
      '.kmk...kmk.',
      'kmk.....kmk',
      'kk.......kk'
    ], { k: P.ink, w: P.white, W: P.plum[6], s: P.plum[5], m: P.slate[2], M: P.slate[4] });
    SPR.stand.ax = 5; SPR.stand.ay = 24;
    /* research: an Erlenmeyer flask (05 subjects 6: 4 x 6, two rows of
       liquid, a glint), a test-tube rack, books, a microscope */
    SPR.flask = V6.sprite([
      '.kkk.',
      '.kgk.',
      '.kgk.',
      'kgGgk',
      'kgggk',
      'kllLk',
      'klllLk',
      'kkkkkk'
    ].map(r => r.padEnd(6, '.')), { k: P.ink, g: P.slate[7], G: P.white, l: P.topic.research[2], L: P.topic.research[1] });
    SPR.flask.ax = 0; SPR.flask.ay = 8;
    SPR.tubes = V6.sprite([
      '.k.k.k.',
      'kgkgkgk',
      'krkgkbk',
      'krkbkbk',
      'kkkkkkk',
      'kmmmmmk',
      'kkkkkkk'
    ], { k: P.ink, g: P.slate[7], r: P.flame[2], b: P.topic.research[2], m: P.wood[3] });
    SPR.tubes.ax = 0; SPR.tubes.ay = 7;
    SPR.scope = V6.sprite([
      '..kk...',
      '.kmk...',
      '.kmk...',
      '.kmMk..',
      '..kmk..',
      '.kkmkk.',
      '.kmmmk.',
      '..kmk..',
      '.kmmmmk',
      'kkkkkkk'
    ], { k: P.ink, m: P.slate[6], M: P.slate[8] });
    SPR.scope.ax = 0; SPR.scope.ay = 10;
    /* the light box with a knee (Genuvalens is a knee exoskeleton): femur,
       patella, the joint space, tibia and fibula in pale blue on the lit
       screen; the scan line is drawn live */
    SPR.box = V6.sprite([
      'kkkkkkkkkkkkkkkk',
      'kFFFFFFFFFFFFFFk',
      'kFssssbBbbssssDk',
      'kFssssbBbbssssDk',
      'kFssssbBbbssssDk',
      'kFsssbBbbbbsssDk',
      'kFssbBbpPbbbssDk',
      'kFssbBbppbbbbsDk',
      'kFssbbbbsbbbbsDk',
      'kFsssbbsssbbssDk',
      'kFssssssssssssDk',
      'kFssbbbbbbbbssDk',
      'kFsssbBbbbbsbsDk',
      'kFssssbBbbssbsDk',
      'kFssssbBbbssbsDk',
      'kFssssbBbbssbsDk',
      'kDDDDDDDDDDDDDDk',
      'kkkkkkkkkkkkkkkk'
    ], { k: P.ink, F: P.slate[5], D: P.slate[3], s: P.topic.rink[1], b: P.topic.rink[3], B: P.slate[9], p: P.slate[8], P: P.slate[9] });
    /* a monitor (05 subjects 7): an ink bezel lit on the top and left, a
       dark screen for the code rows, a neck and a foot */
    SPR.monitor = V6.sprite([
      'kkkkkkkkkkkkkk',
      'kMMMMMMMMMMMmk',
      'kMssssssssssmk',
      'kMssssssssssmk',
      'kMssssssssssmk',
      'kMssssssssssmk',
      'kMssssssssssmk',
      'kMssssssssssmk',
      'kmmmmmmmmmmmmk',
      'kkkkkkkkkkkkkk',
      '.....kmmk.....',
      '....kkmmkk....',
      '....kmmmmk....',
      '....kkkkkk....'
    ], { k: P.ink, M: P.slate[4], m: P.slate[2], s: P.plum[0] });
    SPR.monitor.ax = 7; SPR.monitor.ay = 14;
    SPR.tower = V6.sprite([
      'kkkkkkk',
      'kMmmmdk',
      'kMkkkdk',
      'kMmmmdk',
      'kMmmmdk',
      'kMmmmdk',
      'kMmmmdk',
      'kMmmmdk',
      'kMmmmdk',
      'kMmmmdk',
      'kMmmmdk',
      'kkkkkkk'
    ], { k: P.ink, M: P.slate[4], m: P.slate[3], d: P.slate[2] });
    SPR.tower.ax = 3; SPR.tower.ay = 12;
    /* the fire (03 T8, campfire palette root): crossed logs with lit end
       grain, stones, and 7 flame frames, 5 x 7, the core one column wide,
       one bloom frame where it widens to 3 */
    SPR.logs = V6.sprite([
      '.kk.....kk.',
      'kLlkk.kklLk',
      'kllwwkwwllk',
      '.kkwwwwwkk.',
      '..kkkkkkk..'
    ], { k: P.ink, w: P.wood[2], l: P.wood[3], L: P.wood[4] });
    SPR.logs.ax = 5; SPR.logs.ay = 4;
    const FL = [
      ['..o..', '..o..', '.omo.', '.omo.', 'omcmo', 'omhmo', '.ooo.'],
      ['.o...', '.oo..', '.omo.', 'ommo.', 'omcmo', 'omcmo', '.ooo.'],
      ['...o.', '..oo.', '.omo.', '.ommo', 'omcmo', 'omhmo', '.ooo.'],
      ['.....', '..o..', '.ooo.', 'omcmo', 'mcccm', 'mchcm', '.ooo.'],
      ['..o..', '.oo..', '.omo.', '.omo.', 'omcmo', 'omcmo', '.ooo.'],
      ['.o...', '.oo..', '.omo.', 'omco.', 'omcmo', 'omhmo', '.ooo.'],
      ['...o.', '..oo.', '.omo.', '.ocmo', 'omcmo', 'omcmo', '.ooo.']
    ];
    SPR.flame = FL.map(rows => { const f = V6.sprite(rows, { o: P.flame[1], m: P.flame[2], c: P.flame[3], h: P.flame[4] }); f.ax = 2; f.ay = 7; return f; });
    SPR.ok = true;
    return SPR;
  }

  /* the proscenium, built per stage size: side curtains in deep velvet,
     each fold lit on its left (light from the upper left) and pooling on
     the floor; a valance of swags along the top, each with a rose trim on
     its hem and a dark pleat where two swags meet */
  function curtain(h, w, left) {
    return V6.make(w + 2, h, s => {
      for (let y = 0; y < h; y++) {
        const flare = y >= h - 2 ? 2 : y >= h - 4 ? 1 : 0;
        const n = w + flare;
        for (let i = 0; i < n; i++) {
          const x = left ? i : w + 1 - i;
          const f = (i + 1) % 4;
          let c = f === 0 ? P.flame[0] : f === 3 ? P.plum[0] : P.flameDeep;
          if (i === n - 1) c = P.ink;
          s.p(x, y, c);
        }
      }
    });
  }
  function valance(W) {
    const SW = 26, D = 2, T = 4;   // swag width, depth of the hem's curve, the band above it (VAL_H in all)
    return V6.make(W, T + D + 3, s => {
      for (let x = 0; x < W; x++) {
        const k = ((x % SW) + SW) % SW, u = k / SW;
        const edge = T + Math.round(D * Math.sin(Math.PI * u));
        for (let y = 0; y <= edge; y++) {
          let c = u < 0.3 ? P.flame[0] : P.flameDeep;
          if (y >= edge - 1) c = P.flame[1];           // the trim
          if (k === 0) c = P.plum[0];                  // the pleat
          if (y === 0) c = P.ink;                      // the rod
          s.p(x, y, c);
        }
        s.p(x, edge + 1, P.ink);
      }
    });
  }

  /* ------------------------------------------------------------ layout
     The HUD's rectangles in art px: the shell's own elements when they are
     on screen (the variation window covers only the bottom left; the corners
     around it are stage), else the bands of V6.ui.safe(). */
  function hudRects(W, H, px) {
    const out = [];
    const add = (el, pad) => {
      if (!el || el.hidden || el.closest('[hidden]')) return;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const sr = document.getElementById('screen').getBoundingClientRect();
      const x0 = Math.floor((r.left - sr.left) / px) - pad, y0 = Math.floor((r.top - sr.top) / px) - pad;
      const x1 = Math.ceil((r.right - sr.left) / px) + pad, y1 = Math.ceil((r.bottom - sr.top) / px) + pad;
      out.push([x0, y0, x1 - x0, y1 - y0, el.id || el.className]);
    };
    const q = s => document.querySelector(s);
    if (q('#tabs') || q('#vars-toggle')) {
      ['.hud-name', '#tabs', '#vars-toggle', '#vars-body'].forEach(s => add(q(s), 1));
      add(q('#panel'), 2);
    } else if (V6.ui && V6.ui.safe) {
      const s = V6.ui.safe();
      if (s.top) out.push([0, 0, W, s.top, 'top']);
      if (s.bottom) out.push([0, H - s.bottom, W, s.bottom, 'bottom']);
      if (s.right) out.push([W - s.right, 0, s.right, H, 'right']);
    }
    return out;
  }

  /* a coverage grid with a summed-area table: how much of a rectangle is
     covered (anything off screen counts as covered) in O(1) */
  const GRID = { W: 0, H: 0, occ: null, sat: null, runL: null, runR: null };
  function gridBuild(W, H, rects) {
    if (GRID.W !== W || GRID.H !== H) {
      GRID.W = W; GRID.H = H; GRID.occ = new Uint8Array(W * H); GRID.sat = new Int32Array((W + 1) * (H + 1));
      GRID.runL = new Int16Array(W * H); GRID.runR = new Int16Array(W * H);
    }
    const occ = GRID.occ, sat = GRID.sat, W1 = W + 1;
    occ.fill(0);
    for (const r of rects) {
      const x0 = Math.max(0, r[0]), y0 = Math.max(0, r[1]), x1 = Math.min(W, r[0] + r[2]), y1 = Math.min(H, r[1] + r[3]);
      for (let y = y0; y < y1; y++) occ.fill(1, y * W + x0, y * W + Math.max(x0, x1));
    }
    for (let y = 0; y < H; y++) {
      let run = 0;
      for (let x = 0; x < W; x++) { run += occ[y * W + x]; sat[(y + 1) * W1 + x + 1] = sat[y * W1 + x + 1] + run; }
    }
    // for every pixel, where its free run starts and ends along the row
    const L = GRID.runL, R = GRID.runR;
    for (let y = 0; y < H; y++) {
      const o = y * W;
      let start = 0;
      for (let x = 0; x < W; x++) { if (occ[o + x]) start = x + 1; L[o + x] = start; }
      let end = W - 1;
      for (let x = W - 1; x >= 0; x--) { if (occ[o + x]) end = x - 1; R[o + x] = end; }
    }
  }
  function covered(x, y, w, h) {
    const W = GRID.W, H = GRID.H, W1 = W + 1, sat = GRID.sat;
    if (w <= 0 || h <= 0) return 0;
    const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(W, x + w), y1 = Math.min(H, y + h);
    const inside = x1 > x0 && y1 > y0 ? (x1 - x0) * (y1 - y0) : 0;
    const off = w * h - inside;
    if (!inside) return off;
    return off + sat[y1 * W1 + x1] - sat[y0 * W1 + x1] - sat[y1 * W1 + x0] + sat[y0 * W1 + x0];
  }

  /* arrangements of the five slots around him, relative to his feet (fx, fy).
     Slots run in the data order (rink, music, research, build, shared):
     down the left column, then down the right one; along a row; down a list.
     Each knows its vertical extent (ext) for centring a stack on a phone. */
  function ext(tp) {
    const out = [0, 1, 2, 3, 4].map(() => ({ x: 0, y: 0 }));
    tp.place(0, 0, out, 200);
    let lo = -(K.bodyH + K.bubbleH), hi = K.floorRoom;
    for (const o of out) { lo = Math.min(lo, o.y); hi = Math.max(hi, o.y + K.slot); }
    tp.ext = [lo, hi];
    return tp;
  }
  function makeDoll(nL, gap, base) {
    const S = K.slot, G = K.slotGap;
    return ext({
      kind: 'doll', nL, gap, base,
      place(fx, fy, out) {
        const lx = fx - K.bodyHW - gap - S, rx = fx + K.bodyHW + gap + 1;
        for (let i = 0; i < 5; i++) {
          const left = i < nL, n = left ? nL : 5 - nL, k = left ? i : i - nL, row = n - 1 - k;
          out[i].x = left ? lx : rx;
          out[i].y = fy + base - S - row * (S + G);
          out[i].side = left ? 'left' : 'right';
        }
      }
    });
  }
  /* a row under his feet (a phone's stack: the name, him, the slots) */
  function makeRow(gap, below) {
    const S = K.slot, total = 5 * S + 4 * gap;
    return ext({
      kind: 'row', gap,
      place(fx, fy, out) {
        const x0 = fx - (total >> 1);
        for (let i = 0; i < 5; i++) { out[i].x = x0 + i * (S + gap); out[i].y = fy + below; out[i].side = 'bottom'; }
      }
    });
  }
  /* one row on the floor, two on his left and three on his right: a short
     phone (its browser's bars on) with a topic's sheet up has no room above
     or below him */
  function makeFlank(gap, G) {
    const S = K.slot;
    return ext({
      kind: 'flank', gap,
      place(fx, fy, out) {
        for (let i = 0; i < 5; i++) {
          out[i].x = i < 2 ? fx - K.bodyHW - gap - S - (1 - i) * (S + G) : fx + K.bodyHW + gap + 1 + (i - 2) * (S + G);
          out[i].y = fy + 2 - S; out[i].side = 'top';
        }
      }
    });
  }
  /* a row above his emote, centred on the stage whatever his place (narrow
     stages, a tablet held upright) */
  function makeRowAbove(gap, room) {
    const S = K.slot, total = 5 * S + 4 * gap;
    return ext({
      kind: 'above', gap, room,
      place(fx, fy, out, W) {
        const x0 = ((W || 200) - total) >> 1, y = fy - K.bodyH - (room ? K.bubbleH : 0) - 2 - S;
        for (let i = 0; i < 5; i++) { out[i].x = x0 + i * (S + gap); out[i].y = y; out[i].side = 'top'; }
      }
    });
  }
  /* a list under him with the names beside the slots (Topics on a phone) */
  function makeList(gap, below, plateW) {
    const S = K.slot;
    return ext({
      kind: 'list', gap,
      place(fx, fy, out) {
        const x = fx - ((S + 3 + plateW) >> 1);
        for (let i = 0; i < 5; i++) { out[i].x = x; out[i].y = fy + below + i * (S + gap); out[i].side = 'right'; }
      }
    });
  }

  /* the proscenium's side curtains, in art px (buildBg draws them) */
  function curtW(w) { return Math.max(5, Math.min(10, Math.round(w * 0.035))); }
  /* a column of n slots at x for his feet at fy: standing on the floor (the
     bottom slot level with his feet; b rows higher, or lower when b is
     negative), or raised by whole slots until it is clear of what is there;
     { k (slots raised), yt (top), yb (bottom slot) } or null */
  function fitCol(x, n, fy, G, b) {
    const S = K.slot, step = S + G, y0 = fy + 2 - S - (b || 0);
    if (!n) return { k: 0, yt: 0, yb: 0 };                       // no column on this side
    for (let k = 0; k <= 3; k++) {
      const yb = y0 - k * step, yt = yb - (n - 1) * step;
      if (yt < VAL_H + 1) return null;
      if (yb + S > GRID.H - 1) continue;
      if (covered(x - 1, yt - 1, S + 2, yb - yt + S + 2) === 0) return { k, yt, yb };
    }
    return null;
  }
  const meets = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];

  /* is the window roomy enough for art pixels twice the size? In a window
     about square, or taller than wide, or low, the name, the intro, him and
     the five slots cannot stay clear of the variation window (252 T wide with
     its margins, 148 T high), the tabs (236 T) and the topic panel at that
     size: there the stage is the finer one. sdev, px and T as engine.js's
     fit() has them; the row and column counts were measured over windows
     from 1000 x 600 to 2560 x 1440. */
  function roomy(vw, vh) {
    if (vw < 700 || vh < 500 || vw < vh * 1.2) return false;
    const dpr = window.devicePixelRatio || 1, sdev = Math.max(2, Math.floor(Math.sqrt((vw * dpr) * (vh * dpr) / 64000)));
    const px = 2 * sdev / dpr, T = Math.max(Math.round(2 * dpr), Math.floor(sdev / 2), 2) / dpr;
    const over = vh - 148 * T, beside = vw - 488 * T;           // above the variation window; between it and the tabs
    return over >= 56 * px && (over >= 73 * px || beside >= 23 * px) && (vh >= 93.5 * px || vw >= 190 * px);
  }

  /* ---------------------------------------------------------- the scene */
  V6.scene('kit', {
    kind: 'world',
    title: 'The kit',
    zoom: (vw, vh) => (roomy(vw, vh) ? 2 : 1),
    create(ctx) {
      const layer = ctx.layer;
      const D = V6.data;
      sprites();

      /* -------------------------------------------------------- state */
      let W = V6.stage.W, H = V6.stage.H;
      let view = 'home', topic = null, active = false;
      let clock = 0;                 // real seconds, summed from dt (sequences, UI timing)
      let lastT = 0;
      let lay = null;                // the chosen layout (targets)
      let cur = null;                // the stage as drawn: the light's x (it follows him) and the floor's row, eased
      let ride = null;               // the move to a new layout: { t0, dur }
      let mark = null;               // the x he is walking to, null while he stands
      let setAt = null, setWas = null;   // where the set on stage (and the one it replaces) stands: { x, side }
      let layoutDirty = true, layoutSnap = true;
      let pointer = null, lastInput = 0, hinted = false;
      let waveAt = null;
      let logoLv = 1, logoWant = 1, logoStepAt = 0, lastTitle = null;
      let setKey = null, setPrev = null, setT0 = -9;
      let seq = null, panelAt = null, panelTopic = null;
      let emoteAt = -9, breathAt = 0, notesAt = 0, breakAt = 0;
      let cursor = -1, cursorFrom = null, cursorAt = -9, cursorLast = -1, cursorLeftAt = -9;
      let leoLit = false;
      let reveal0 = null;
      let bg = null, bgKey = '', puffs = [];
      let curtL = null, curtR = null, val = null;
      let leoBuf = new V6.Surface(112, 100);
      const LB = { FX: 56, FY: 88 };
      let setBufA = null, setBufB = null;
      let logoBuf = null;
      const fxMotes = V6.fx && V6.fx.motes ? V6.fx.motes({ seed: 31, count: 8, x: 0, y: 0, w: 10, h: 10 }) : null;
      let moteKey = '';
      let coneGeom = null;

      /* Leonardo: eyes-only looking in the kit (01 notes T10) */
      const L = V6.leo.make({ outfit: 'base', x: Math.round(W * 0.6), y: Math.round(H * 0.85), facing: -1, look: 'eyes' });

      /* -------------------------------------------------------- the intro, as HTML */
      const intro = document.createElement('div');
      intro.className = 'kit-intro';
      const p1 = document.createElement('p'); p1.className = 'kit-lede'; p1.textContent = D.person.intro;
      const p2 = document.createElement('p'); p2.className = 'kit-more'; p2.textContent = D.person.more;
      intro.append(p1, p2);
      layer.appendChild(intro);

      /* -------------------------------------------------------- slots */
      const slots = D.topics.map((tp, i) => {
        const s = {
          i, key: tp.key, name: tp.name, icon: V6.icons.get(tp.icon), hk: 'kit-' + tp.key, seed: SEEDS[tp.key] || (700 + i),
          x: 0, y: 0, tx: 0, ty: 0, side: 'top', lit: false, litAt: -9, hidden: false
        };
        s.btn = V6.ui.hotspot(layer, {
          x: 0, y: 0, w: K.slot, h: K.slot, label: tp.name, plate: 'top', className: 'kit-slot',
          onEnter: () => enterSlot(s), onLeave: () => leaveSlot(s),
          onActivate: () => activate(s)
        });
        V6.hot.track(s.btn, s.hk);
        return s;
      });
      const leoBtn = V6.ui.hotspot(layer, {
        x: 0, y: 0, w: 20, h: 36, label: 'Leonardo', plate: 'bottom', className: 'kit-leo',
        onEnter: () => { leoLit = true; }, onLeave: () => { leoLit = false; },
        onActivate: () => poke()
      });
      V6.hot.track(leoBtn, 'kit-leo', { visit: false });

      /* -------------------------------------------------------- hover, focus, choose */
      function enterSlot(s) {
        s.lit = true; s.litAt = clock;
        if (cursor >= 0 && cursor !== s.i) { cursorFrom = rectOf(slots[cursor]); }
        else if (cursor < 0 && cursorLast >= 0 && clock - cursorLeftAt < 0.3) cursorFrom = rectOf(slots[cursorLast]);
        else cursorFrom = null;
        cursor = s.i; cursorAt = clock;
        hinted = true;
        L.lookEyes = false;   // a glance with the face, not only the eyes
        touch();
      }
      function leaveSlot(s) {
        s.lit = false;
        if (cursor === s.i) { cursorLast = s.i; cursorLeftAt = clock; cursor = -1; }
        if (!slots.some(o => o.lit)) L.lookEyes = true;
      }
      function rectOf(s) { return { x: s.x + 1, y: s.y + 1, w: K.slot - 2, h: K.slot - 2 }; }
      function activate(s) {
        touch(); hinted = true;
        if (V6.motion) V6.hot.burst(s.x + (K.slot >> 1), s.y + 2, { kind: 'sparkle' });
        if (view === 'topics' && topic === s.key) {
          if (seq) { finishSeq(); return; }                    // a second press skips the rest
          if (!V6.ui.panel.isOpen()) { panelAt = clock; panelTopic = s.key; }
          if (mark === null) signature(s.key, true);           // on his way to a new place, he gets there first
          return;
        }
        V6.go({ view: 'topics', topic: s.key });
      }
      /* the hotspot on him: a hop, and his emote once he has landed (so the
         bubble never rides the hop's apex) */
      function poke() {
        touch(); hinted = true;
        if (seq) { finishSeq(); return; }
        if (mark !== null) return;                            // on his way
        const T = TOPIC[L.outfit], rest = T ? T.rest : 'idle', kind = T ? T.emote : 'star';
        if (!V6.motion) { L.set(rest); react(kind); return; }
        if (L.action === 'hop') return;                       // already in the air
        L.set('hop', { then: rest, onDone: () => react(kind) });
      }
      /* on Home the name may hang right over him (the character-select
         layout on a short stage): there the bubble would cover it, so he
         answers with a sparkle over his head instead */
      function react(kind) {
        const T = lay && lay.T;
        if (T && T.noBubble && view === 'home' && logoLv > 0) {
          if (V6.motion) { const h = L.head(); V6.hot.burst(h.x, h.y - 2, { kind: 'sparkle' }); }
          else emote(kind);   // a still has no sparkle: the bubble shows for its second
          return;
        }
        emote(kind);
      }
      function emote(kind) {
        if (clock - emoteAt < K.emoteGap) return;
        emoteAt = clock;
        L.emote(kind);
      }
      function touch() { lastInput = clock; breakAt = clock + rnd(K.breaker); }
      const rnd = r => r[0] + Math.random() * (r[1] - r[0]);

      /* the signature action of an outfit (motion off: its still frame) */
      function signature(key, replay) {
        const T = TOPIC[key];
        if (!T) { L.set('idle'); return; }
        if (key === 'rink') {
          if (V6.motion) L.set('butterfly', { then: 'ready' }); else L.set('ready');
        } else if (key === 'shared') {
          if (V6.motion) L.set('wave', { then: 'idle' }); else L.set('idle');
        } else L.set(T.sig);
        if (V6.motion || replay) emote(T.emote);
      }

      /* -------------------------------------------------------- his mark
         A new layout puts him somewhere else on the stage: he walks there
         (skates, in the goalie's gear) and the light, the slots and the set
         follow; nothing slides him. His feet keep to the row fy, 3 px or more
         in front of every set piece, so he passes before them all. */
      function wantFacing() {
        // into the stage, toward the room he has (on Home's character-select, toward his card)
        const mid = lay.T && !(H > W * 1.15) ? (lay.T.lx + lay.T.lw / 2) : W / 2;
        return lay.face || (lay.fx > mid + 6 ? -1 : 1);
      }
      function restPose() { const T = topic && TOPIC[topic]; return T ? T.rest : L.outfit === 'rink' ? 'ready' : 'idle'; }
      function toMark(again) {
        if (L.x === lay.fx && mark === null) return;
        if (mark === lay.fx && !again) return;
        mark = lay.fx;
        L.surface = L.outfit === 'rink' ? 'ice' : 'wood';
        L.walkTo(mark, { speed: Math.max(K.walk, Math.abs(mark - L.x) / K.walkFor), onArrive: () => {
          mark = null;
          if (seq) return;                                    // stepSeq strikes the pose
          face(() => L.set(restPose()));
        } });
      }
      /* a new place on the stage: he sets off for it (a topic change does so
         itself, once he is dressed); a pose that cut his walk short: he walks on */
      function keepMark() {
        if (seq && !seq.setDone) return;
        if (mark !== null ? mark !== lay.fx || (L.action !== 'walk' && L.action !== 'glide') : L.x !== lay.fx) toMark(true);
      }
      /* he turns to where he should look, then does the next thing */
      function face(next) {
        const want = wantFacing();
        if (L.facing === want || !V6.motion || L.outfit === 'rink') { L.facing = want; next(); return; }
        L.facing = want;
        L.set('turn', { then: 'idle', onDone: next });
      }
      /* there at once: a skipped sequence, a resize, motion off */
      function placeHim() {
        mark = null;
        if (lay) { L.x = lay.fx; L.facing = wantFacing(); }
      }
      function placeSet() { setAt = lay ? { x: lay.fx, side: wantFacing() } : null; }

      /* -------------------------------------------------------- topic changes
         Motion on: flash (1 frame), poof and sparkles, the set changes under
         the biggest cloud, he comes out of it dressed and walks to his mark,
         then the signature action and the emote, then the panel. Motion off,
         or arriving: everything at once. */
      function setTopic(next, snap) {
        const prevTopic = topic;
        topic = next;
        const outfit = next || 'base';
        panelAt = null; panelTopic = null;
        if (snap || !V6.motion) {
          seq = null; mark = null;
          L.dress(outfit, { poof: false });
          if (next) { L.set(TOPIC[next].rest); }
          else L.set('idle');
          setKey = next; setPrev = null; setT0 = -9; setAt = null;   // applyLayout sets its place
          if (next) { panelAt = clock; panelTopic = next; }
          return;
        }
        if (next === prevTopic && L.outfit === outfit) return;
        seq = { t0: clock, outfit, next, dressed: false, setDone: false, sparks: 0 };
        if (next) { panelAt = clock + K.panelAt; panelTopic = next; }
      }
      function stepSeq() {
        if (!seq) return;
        const a = clock - seq.t0;
        if (!seq.dressed && a >= K.flash) {
          seq.dressed = true;
          L.dress(seq.outfit, { poof: true });
        }
        while (seq.sparks < K.sparks.length && a >= K.flash + K.sparks[seq.sparks]) {
          const b = L.bounds(), k = seq.sparks++;
          const pts = [[0.15, 0.25], [0.9, 0.35], [0.05, 0.65], [0.95, 0.7], [0.5, 0.02]];
          const p = pts[k % pts.length];
          V6.hot.burst(b.x + Math.round(b.w * p[0]), b.y + Math.round(b.h * p[1]), { kind: 'sparkle' });
        }
        if (!seq.setDone && a >= K.setAt && L.outfit === seq.outfit) {
          seq.setDone = true;
          setPrev = setKey; setKey = seq.next; setT0 = clock;
          setWas = setAt; placeSet();
          toMark(true);
        }
        if (seq.setDone && mark === null && a >= K.poseAt) {
          const next = seq.next;
          seq = null;
          if (next) panelAt = Math.max(panelAt || 0, clock + K.panelIn);
          face(() => { if (next) signature(next); else L.set('idle'); });
        } else if (a > 3) finishSeq();                        // whatever happened to his walk
      }
      function finishSeq() {
        if (!seq) return;
        const s = seq; seq = null;
        L.dress(s.outfit, { poof: false });
        setPrev = null; setKey = s.next; setT0 = -9;
        placeHim(); placeSet();
        if (s.next) L.set(TOPIC[s.next].rest); else L.set('idle');
        if (s.next) { panelAt = clock; panelTopic = s.next; }
      }

      /* -------------------------------------------------------- layout */
      function plateSize(label) {
        const st = V6.stage, T = st.T || 2, px = st.px || 2;
        const fw = V6.font && V6.font.measure ? V6.font.measure(label) : label.length * 6;
        return { w: Math.ceil((fw * T + 10 * T) / px) + 1, h: Math.ceil((18 * T) / px) + 1, tail: Math.ceil((2 * T) / px) };
      }
      const introH = new Map();
      function introHeight(wArt) {
        const px = V6.stage.px || 2, key = wArt + ':' + px + ':' + V6.stage.T + ':' + fontsReady;
        if (introH.has(key)) return introH.get(key);
        intro.style.setProperty('--w', wArt);
        const was = intro.hidden;
        intro.hidden = false;
        const h = Math.ceil(intro.getBoundingClientRect().height / px);
        intro.hidden = was;
        introH.set(key, h);
        return h;
      }
      const layoutCache = new Map();
      const VB = new Map();          // the variation window's rect per stage size (measured while it is open)
      const narrowShell = () => !!(window.matchMedia && matchMedia('(max-width: 759px)').matches);
      function computeLayout() {
        W = V6.stage.W; H = V6.stage.H;
        const px = V6.stage.px || 2, zoom = V6.stage.zoom || 1;
        let huds = hudRects(W, H, px);
        const willPanel = view === 'topics' && !!topic;
        if (narrowShell()) {
          // on a phone the variations and the topic panel are sheets over the
          // stage: the variations sheet is left out (the stage waits under
          // it; the same for the window on a phone held sideways), and the
          // panel counts at its tallest, so its height never moves him
          huds = huds.filter(r => !/vars-body|panel/.test(r[4]));
          if (willPanel) { const pr = panelGuess(px); if (pr) huds.push(pr); }
        } else if (willPanel && !V6.ui.panel.isOpen()) {
          // the panel opens after his action: keep its place free already (one glide, not two)
          const pr = panelGuess(px);
          if (pr) huds.push(pr);
        }
        if (innerHeight < 500) huds = huds.filter(r => !/vars-body/.test(r[4]));
        const home = view === 'home';
        const plates = view === 'topics' && !topic;
        const vbk = W + 'x' + H + ':' + px;
        const vb = huds.find(r => /vars-body/.test(r[4]));
        if (vb) VB.set(vbk, vb.slice());
        const known = VB.get(vbk) || null;
        const key = [W, H, px, V6.stage.T, home, plates, topic || '', known ? known.slice(0, 4).join(',') : '',
          huds.map(r => r.slice(0, 4).join(',')).join(';')].join('|');
        const hit = layoutCache.get(key);
        if (hit) return hit;
        const t0 = performance.now();
        const best = solve(huds, home, plates, zoom, known);
        if (best) best.ms = Math.round((performance.now() - t0) * 10) / 10;
        if (layoutCache.size > 24) layoutCache.clear();
        layoutCache.set(key, best);
        return best;
      }
      /* where the topic panel will be (it opens after his action), from the
         shell's CSS: at the right on wide screens; under 760 px a bottom
         sheet, at its tallest 58 % of the height */
      function panelGuess(px) {
        const vw = document.documentElement.clientWidth || innerWidth, vh = innerHeight;
        const T = V6.stage.T || 2, sr = document.getElementById('screen').getBoundingClientRect();
        if (V6.ui.panel.sheet ? V6.ui.panel.sheet() : narrowShell()) {   // a bottom sheet in this window, or at the right (main.js)
          const top = vh - (16 * 2 + T * 28) - vh * 0.58;
          return [0, Math.floor((top - sr.top) / px) - 2, W, H, 'panel?'];
        }
        const gut = 8 * T, w = Math.min(216 * T, vw - 2 * gut), left = vw - gut - w;
        return [Math.floor((left - sr.left) / px) - 2, Math.floor((gut * 2 + T * 28 - sr.top) / px) - 2, W, H, 'panel?'];
      }
      /* the curtains: nothing of ours stands on the velvet */
      function walls() {
        const cw = curtW(W);
        return [[0, 0, cw + 1, H, 'curtain'], [W - cw - 1, 0, cw + 1, H, 'curtain']];
      }
      const logoRise = () => (V6.font.logo && V6.font.logo.rise) || 4;
      /* the intro's width in art px for a number of characters a line (the
         body advance is 6 font px, T CSS px each) */
      const charsW = n => Math.ceil(n * 6 * (V6.stage.T || 2) / (V6.stage.px || 2));

      function solve(huds, home, plates, zoom, known) {
        const portrait = H > W * 1.15;
        let best = null;
        // the variation window's other state (when known): the name and the
        // intro must work in both, so folding the window only moves the group
        const vb = huds.find(r => /vars-body/.test(r[4]));
        const other = vb ? huds.filter(r => r !== vb) : known ? huds.concat([known]) : null;
        if (portrait) {
          // a tablet held upright with a topic's panel beside him: the strip it leaves
          if (topic && !home && !narrowShell()) best = solveGroup(huds, false, other, true);
        } else {
          if (home) best = solveCentre(huds, other) || solveSide(huds, other);
          else best = solveGroup(huds, plates, other);
        }
        if (!best) best = solveStack(huds, home, plates, zoom, portrait);
        return best ? finishLayout(best, huds) : null;
      }
      function finishLayout(best, huds) {
        const S = K.slot, f = best;
        // the hover plates take the side with room (him included as an obstacle)
        gridBuild(W, H, huds.concat(walls(), best.T ? best.T.rects : [], [[f.fx - K.bodyHW, f.fy - K.hopH, 2 * K.bodyHW + 1, K.hopH + 2, 'him']]));
        best.slots.forEach((o, i) => { o.side = plateSide(best, o, slots[i].name); });
        gridBuild(W, H, huds.concat(walls(), best.T ? best.T.rects : []));
        best.huds = huds;
        best.stars = placeStars(best);
        best.overlap = {
          body: covered(f.fx - K.homeHW, f.fy - K.bodyH, 2 * K.homeHW + 1, K.bodyH + 2),
          slots: best.slots.map(o => covered(o.x - 1, o.y - 1, S + 2, S + 2))
        };
        return best;
      }

      /* Home as a character-select screen: the name centred over the stage
         as its title, him centre stage under it in the light, a column of
         slots on each side at the same distance from him, the intro beside
         him like a fighter's card. null when the stage cannot hold it (in
         either state of the variation window). */
      function solveCentre(huds, other) {
        const cw = curtW(W), RISE = logoRise();
        const lines = V6.font.logo.size(1).w <= W - 2 * (cw + 1) ? 1 : 2;
        const sz = V6.font.logo.size(lines), lx = (W - sz.w) >> 1;
        // the name rests clear of the HUD itself (its 1 px margins aside);
        // a letter lifted by the pointer may tuck under the tab bar's edge
        gridBuild(W, H, huds.map(r => [r[0] + 1, r[1] + 1, r[2] - 2, r[3] - 2, r[4]]).concat(walls()));
        let ly = VAL_H;
        while (ly < H * 0.35 && covered(lx - 1, ly, sz.w + 2, sz.h + 1) > 0) ly++;
        if (ly >= H * 0.35) return null;
        const logo = [lx - 1, ly - RISE, sz.w + 2, sz.h + RISE + 1, 'logo'];
        gridBuild(W, H, huds.concat(walls(), [[lx - 1, ly, sz.w + 2, sz.h + 1, 'logo']]));
        const rest = [lx - 1, ly, sz.w + 2, sz.h + 1, 'logo'];
        let c = null, T = null, cTot = -Infinity;
        // the split of the slots (2 + 3 or 3 + 2) must hold in both states of
        // the variation window, so folding it never moves a slot across him;
        // both states judge by the same total, so both choose the same split
        for (const nL of [2, 3]) {
          const o = { aimX: W >> 1, span: 3, hw: K.homeHW, fyDrop: 3, gMax: 64, tuck: 3, nL };   // his hop may touch the name's shadow
          gridBuild(W, H, huds.concat(walls(), [rest]));
          const q = fitGroup(Object.assign({ accept: p => introBeside(p, ly + sz.h) }, o));
          if (!q) continue;
          const I = q.extra, ir = [I.ix - 2, I.iy - 2, I.iw + 4, I.ih + 4, 'intro'];
          let tot = q.score * 2;
          if (other) {
            gridBuild(W, H, other.concat(walls()));
            if (covered(ir[0], ir[1], ir[2], ir[3]) > 0) continue;
            gridBuild(W, H, other.concat(walls(), [rest, ir]));
            const q2 = fitGroup(o);
            if (!q2) continue;
            tot = q.score + q2.score;
          }
          if (tot <= cTot) continue;
          c = q; cTot = tot;
          T = { kind: 'centre', lines, lx, ly, lw: sz.w, lh: sz.h, ix: I.ix, iy: I.iy, iw: I.iw, ih: I.ih, rects: [logo, ir] };
        }
        if (!c) return null;
        const I = c.extra;
        const lay2 = groupLayout(c, T, 'centre');
        lay2.face = I.ix > c.fx ? 1 : -1;      // he turns to his card
        return lay2;
      }
      /* the intro beside him, between him and a column, its top just under
         the name: at least 20 characters a line, at most 44 */
      function introBeside(c, top) {
        const S = K.slot, hw = K.homeHW, minW = charsW(20), maxW = charsW(44);
        const sides = [[c.fx + hw + 4, c.xr - 4, 0], [c.xl + S + 4, c.fx - hw - 4, -3]];
        for (const [x0, x1, pen] of sides) {
          const room = x1 - x0;
          if (room < minW) continue;
          const iw = Math.min(room, maxW), ix = pen ? x1 - iw : x0;
          const ih = introHeight(iw), iy = top + 3;
          if (iy + ih > c.fy - 7) continue;
          if (covered(ix - 2, iy - 2, iw + 4, ih + 4) > 0) continue;
          return { bonus: pen, ix, iy, iw, ih };
        }
        return null;
      }
      /* the name at the top left, the intro under it or beside it, him and
         his slots wherever they balance best */
      function sideTitles(huds, other) {
        const cw = curtW(W), RISE = logoRise(), minW = charsW(20), maxW = charsW(44), out = [];
        gridBuild(W, H, huds.concat(walls()));
        for (const lines of [2, 1]) {
          const sz = V6.font.logo.size(lines), lx = cw + 3;
          if (lx + sz.w > W - cw - 3) continue;
          let ly = VAL_H;
          while (ly < H * 0.35 && covered(lx - 1, ly - RISE, sz.w + 2, sz.h + RISE + 1) > 0) ly++;
          if (ly >= H * 0.35) continue;
          const logo = [lx - 1, ly - RISE, sz.w + 2, sz.h + RISE + 1, 'logo'];
          const cand = [];
          for (const d of [0, 24]) {
            const iw = Math.min(maxW, sz.w - d);
            if (iw < minW) break;
            cand.push(['under', lx + 1, ly + sz.h + 3, iw]);
          }
          if (lines === 2) {
            const bx = lx + sz.w + 6, iw = Math.min(maxW, W - cw - 4 - bx);
            if (iw >= minW) cand.push(['beside', bx, ly + 2, iw]);
          }
          for (const [kind, ix, iy0, iw] of cand) {
            const ih = introHeight(iw);
            let iy = iy0;
            while (iy < H * 0.6 && covered(ix - 2, iy - 2, iw + 4, ih + 4) > 0) iy++;
            if (iy >= H * 0.6 || iy - iy0 > 12) continue;
            out.push({ kind, lines, lx, ly, lw: sz.w, lh: sz.h, ix, iy, iw, ih, rects: [logo, [ix - 2, iy - 2, iw + 4, ih + 4, 'intro']] });
          }
        }
        if (!other) return out;
        gridBuild(W, H, other.concat(walls()));
        return out.filter(T => T.rects.every(r => covered(r[0], r[1], r[2], r[3]) === 0));
      }
      function solveSide(huds, other) {
        let best = null;
        for (const T of sideTitles(huds, other)) for (const nL of [2, 3]) {
          const bonus = (T.kind === 'under' ? 2 : 0) + (T.lines === 1 ? 3 : 0) - Math.max(0, T.ih - 30) * 0.2;
          const o = { aimX: W >> 1, span: W >> 1, hw: K.homeHW, fyDrop: 12, nL };
          gridBuild(W, H, huds.concat(walls(), T.rects));
          // (a group score is never above 0, so this bound is safe for the total)
          const c = fitGroup(Object.assign({ floor: best ? best.tot - 2 * Math.abs(bonus) - 8 : undefined }, o));
          if (!c) continue;
          let sc = c.score + bonus;
          if (c.fx - 4 <= T.lx + T.lw) sc -= 8;          // the lamp over his head would hang behind the name
          // the same split must fit with the variation window in its other
          // state, and both states judge by the same total
          let tot = sc * 2;
          if (other) {
            gridBuild(W, H, other.concat(walls(), T.rects));
            const c2 = fitGroup(o);
            if (!c2) continue;
            tot = sc + c2.score + bonus - (c2.fx - 4 <= T.lx + T.lw ? 8 : 0);
          }
          if (best && tot <= best.tot) continue;
          best = Object.assign(groupLayout(c, T, T.kind), { score: sc, tot });
        }
        return best;
      }
      /* Topics: no name, him and his slots centred in the room the HUD and
         the panel leave, the slot plates outside the columns */
      function solveGroup(huds, plates, other, portrait) {
        const cw = curtW(W), hw = topic ? K.gearHW : K.bodyHW;
        let right = W - cw - 1;
        for (const r of huds) if (/panel/.test(r[4]) && r[0] > W * 0.3 && r[0] < right) right = r[0];
        const fit = (hs, nL) => {
          gridBuild(W, H, hs.concat(walls()));
          // one column of five stands left of him, the two of them centred together
          return fitGroup({ aimX: ((cw + 1 + right) >> 1) + (nL === 5 ? 15 : 0), span: W >> 1, hw, plates, sel: topic, bubble: true,
            fyMax: portrait ? H - 22 : 0, fyDrop: Math.max(60, H >> 1), dw: 1.2, nL });
        };
        // the split that fits with the variation window open and folded, so
        // folding it never sends a slot across him
        // (both states judge by the same total, so both choose the same split)
        let c = null, cTot = -Infinity;
        // two columns need 85 px and more; a tablet's strip holds one
        for (const nL of !portrait ? [2, 3] : right - cw > 2 * (hw + K.slot + 7) ? [2, 3, 5] : [5]) {
          const q = fit(huds, nL);
          if (!q) continue;
          const q2 = other ? fit(other, nL) : q;
          if (!q2) continue;
          if (q.score + q2.score <= cTot) continue;
          c = q; cTot = q.score + q2.score;
        }
        if (!c) c = portrait ? fit(huds, 5) : fit(huds, 0);
        return c ? groupLayout(c, null, 'doll') : null;
      }

      /* him with a column of slots on each side at the same distance from
         him (02 T14's grid; an equipment screen's doll): the floor as low as
         it goes, him as near aimX as he can stand, the columns as close to
         him as they fit, each standing on the floor beside his feet or
         raised by whole slots over whatever is there */
      function fitGroup(o) {
        const S = K.slot, hw = o.hw || K.bodyHW, cw = curtW(W), gMax = o.gMax || 24;
        // the gaps tried: every one up to the wings when the name forces them
        // there, else a short ladder (a pixel more or less reads the same)
        let GAPS = [];
        if (gMax > 24) for (let g = 5; g <= gMax; g++) GAPS.push(g);
        else GAPS.push(5, 6, 7, 8, 10, 12, 14, 17, 20, 24);
        // with a topic chosen, its set stands beside him (stands, a bench, a
        // desk, the fire: 16 to 27 px out), so the columns keep clear of it;
        // the gaps are tried cheapest first, so the first fit is the best
        const gPen = o.sel ? g => (g < 10 ? (10 - g) * 1.2 : (g - 10) * 0.5) : g => (g - 5) * 0.5;
        GAPS = GAPS.sort((a, b) => gPen(a) - gPen(b));
        const fyMax = o.fyMax || H - K.floorRoom, fyMin = Math.max(K.bubbleTop + VAL_H - 2, fyMax - (o.fyDrop === undefined ? 40 : o.fyDrop));
        const pls = o.plates ? slots.map(s => plateSize(s.name)) : null;
        const sel = o.sel ? slots.findIndex(s => s.key === o.sel) : -1;
        // o.floor: the score to beat (another title's best), so hopeless places are skipped
        let best = o.floor !== undefined ? { score: o.floor, none: true } : null;
        // a column's fit depends only on where it stands: remember each answer
        const memo = new Map();
        const fitColM = (x, n, fy, G, b) => {
          const key = ((((fy * 32 + b + 16) * 4 + G) * 8 + n) * 1024) + x;
          let r = memo.get(key);
          if (r === undefined) { r = fitCol(x, n, fy, G, b); memo.set(key, r); }
          return r;
        };
        const owned = new Map();
        const own = (x, n, fy, G) => {
          const key = ((fy * 4 + G) * 8 + n) * 1024 + x;
          let r = owned.get(key);
          if (r !== undefined) return r;
          r = null;
          for (let e = 0; e < 21; e++) { const q = fitCol(x, n, fy, G, e < 5 ? e : 4 - e); if (q) { r = { at: q, e }; break; } }
          owned.set(key, r);
          return r;
        };
        const tuck = o.tuck || 0;
        const dw = o.dw || 2;            // how much him off his mark costs, per px
        const at = (fx, fy) => {
          const d = Math.abs(fx - o.aimX), base = -(fyMax - fy) * 3 - d * dw;
          if (best && base <= best.score) return;
          if (fy > fyMax || fy < fyMin || d > o.span) return;
          if (fx - hw < cw + 2 || fx + hw > W - cw - 3) return;
          if (covered(fx - hw, fy - K.hopH + tuck, 2 * hw + 1, K.hopH + 2 - tuck) > 0) return;
          if (o.bubble && covered(fx - 7, fy - K.bubbleTop, 15, K.bubbleTop - K.hopH + 1) > 0) return;
          for (const nL of o.nL ? [o.nL] : [2, 3]) for (const G of [3, 2, 1]) {
            for (const g of GAPS) {
              const xl = fx - hw - g - S, xr = fx + hw + g + 1;
              if (xl < cw + 2 || (nL < 5 && xr + S > W - cw - 2)) continue;
              let sc = base - gPen(g) - (3 - G) * 1.5 - (nL === 3 ? 0.25 : 0);
              if (best && sc <= best.score) break;              // the gaps left only score lower
              // each column's own first fit: on the floor, up to 4 rows higher,
              // or down to the stage's front edge (a low stage above the
              // variation window has no other room)
              const oL = own(xl, nL, fy, G), oR = oL && own(xr, 5 - nL, fy, G);
              if (!oL || !oR) continue;
              // both lifted by the same few rows keep their rows level
              let cl = null, cr = null, b = 0;
              for (; b <= 4; b++) {
                cl = fitColM(xl, nL, fy, G, b); if (!cl) continue;
                cr = fitColM(xr, 5 - nL, fy, G, b); if (cr) break;
              }
              if (!cl || !cr) { cl = oL.at; cr = oR.at; b = oL.e + oR.e; }
              // the columns read as one arrangement when their middles are level
              sc -= (nL < 5 ? Math.abs((cl.yt + cl.yb) - (cr.yt + cr.yb)) * 0.3 : 0) + (cl.k + cr.k) * 1.5 + b * 0.5;
              const c = { fx, fy, g, nL, G, xl, xr, cl, cr, hw, sides: null };
              if (pls) { const p = platesFit(c, pls); if (!p) continue; c.sides = p.sides; sc -= p.pen; }
              if (sel >= 0 && !gloveRoom(c, sel)) sc -= 3;
              if (o.accept) { const a = o.accept(c); if (!a) continue; c.extra = a; sc += a.bonus; }
              if (best && sc <= best.score) continue;
              c.score = sc;
              best = c;
            }
          }
        };
        // coarse (every other row and column, every fourth on the finer stage,
        // nearest first), then the neighbours of the best
        const st = W > 250 ? 4 : 2, nb = st >> 1;
        for (let fy = fyMax; fy >= fyMin; fy -= st) {
          if (best && -(fyMax - fy) * 3 <= best.score) break;   // nothing lower can win
          for (let d = 0; d <= o.span; d += st) { at(o.aimX + d, fy); if (d) at(o.aimX - d, fy); }
        }
        if (!best || best.none) {
          // a narrow corridor can fall between the coarse steps
          for (let fy = fyMax - nb; fy >= fyMin; fy -= st) for (let d = nb; d <= o.span; d += st) { at(o.aimX + d, fy); at(o.aimX - d, fy); }
        }
        if (best && !best.none) {
          const b0 = best;
          for (let dy = -nb - (st > 2 ? 1 : 0); dy <= nb + (st > 2 ? 1 : 0); dy++) for (let dx = -st + 1; dx < st; dx++) if (dx || dy) at(b0.fx + dx, b0.fy + dy);
        }
        return best && !best.none ? best : null;
      }
      function slotAt(c, i) {
        const S = K.slot, left = i < c.nL, k = left ? i : i - c.nL, col = left ? c.cl : c.cr;
        return { x: left ? c.xl : c.xr, y: col.yt + k * (S + c.G), left };
      }
      /* the always-on plates of Topics: outside the columns, else between a
         column and him when the gap holds them */
      function platesFit(c, pls) {
        const sides = [];
        let pen = 0;
        const him = [c.fx - c.hw, c.fy - K.hopH, 2 * c.hw + 1, K.hopH + 2];
        for (let i = 0; i < 5; i++) {
          const s = slotAt(c, i), outer = s.left ? 'left' : 'right', inner = s.left ? 'right' : 'left';
          let r = plateRect({ x: s.x, y: s.y, side: outer }, pls[i]);
          if (covered(r[0], r[1], r[2], r[3]) === 0) { sides.push(outer); continue; }
          r = plateRect({ x: s.x, y: s.y, side: inner }, pls[i]);
          if (covered(r[0], r[1], r[2], r[3]) === 0 && !meets(r, him)) { sides.push(inner); pen += 2; continue; }
          return null;
        }
        return { sides, pen };
      }
      /* the glove (11 x 9, nudging 1 px) needs 13 px outside the chosen slot */
      function gloveRoom(c, i) {
        const s = slotAt(c, i), S = K.slot;
        const x = s.left ? s.x - 13 : s.x + S + 1;
        return covered(x, s.y + 6, 12, 11) === 0;
      }
      function groupLayout(c, T, kind) {
        const out = [];
        for (let i = 0; i < 5; i++) {
          const s = slotAt(c, i);
          out.push({ x: s.x, y: s.y, side: c.sides ? c.sides[i] : (s.left ? 'left' : 'right') });
        }
        // the emote over his head would cover the name: he reacts with a sparkle instead (poke)
        if (T) T.noBubble = meets([c.fx - 7, c.fy - K.bubbleTop, 15, K.bubbleTop - 34], T.rects[0]);
        return { T, fx: c.fx, fy: c.fy, slots: out, tp: { kind, nL: c.nL, gap: c.g, G: c.G, kL: c.cl.k, kR: c.cr.k }, score: c.score };
      }

      /* stacks for portrait stages (phones, a tablet held upright) and the
         last resort elsewhere: arrangements tried at every position */
      function solveStack(huds, home, plates, zoom, portrait) {
        const M = K.margin, cw = curtW(W);
        const RISE = logoRise();
        const wl = walls();

        /* the title (home only): the name logo, and the intro under it or
           beside it, each kept clear of the HUD (text under the variation
           window could not be read) */
        let titles = [];
        if (home) {
          // the HUD as it is (its margins aside) and the curtains: the name's
          // resting box stays clear of both; a lifted letter may tuck under a tab
          gridBuild(W, H, huds.map(r => [r[0] + 1, r[1] + 1, r[2] - 2, r[3] - 2, r[4]]).concat(wl));
          const lineOpts = W - 2 * (cw + 2) >= 196 ? [1, 2] : [2];
          for (const lines of lineOpts) {
            const sz = V6.font.logo.size(lines);
            const xs = portrait ? [Math.floor((W - sz.w) / 2)] : [cw + 3, Math.floor((W - sz.w) / 2)];
            for (const lx of xs) {
              let ly = VAL_H;
              while (ly < H * 0.5 && covered(lx - 1, ly, sz.w + 2, sz.h + 1) > 0) ly++;
              if (ly >= H * 0.5) continue;
              const places = [];
              const under = ly + sz.h + (zoom === 2 ? 2 : 4);
              if (portrait) places.push([cw + 4, under, W - 2 * (cw + 4)]);
              else {
                const wide = Math.max(sz.w, Math.min(Math.round(W * 0.55), 220)), full = W - lx - cw - 4;
                for (const iw of [wide, sz.w, sz.w - 12, sz.w - 22, sz.w - 30, full]) if (iw >= 58 && iw <= full) places.push([lx + 1, under, iw]);
                const rx = lx + sz.w + 8, rw = W - rx - cw - 4;
                if (rw >= 90) places.push([rx, ly + 1, rw]);
              }
              const seen = new Set();
              for (const [ix, iy0, iw] of places) {
                const k = ix + ',' + iy0 + ',' + iw;
                if (seen.has(k)) continue;
                seen.add(k);
                const ih = introHeight(iw);
                // when the intro runs under the top HUD, the whole title steps down
                let dy = 0;
                while (dy < 12 && covered(ix - 1, iy0 + dy - 1, iw + 2, ih + 2) > 0 && covered(ix - 1, iy0 + dy - 1, iw + 2, Math.min(ih, 6)) > 0) dy++;
                if (covered(ix - 1, iy0 + dy - 1, iw + 2, ih + 2) > 0) dy = 0;
                const ly2 = ly + dy, iy = iy0 + dy;
                if (covered(lx - 1, ly2, sz.w + 2, sz.h + 1) > 0) continue;
                const introHit = covered(ix - 1, iy - 1, iw + 2, ih + 2);
                titles.push({ lines, lx, ly: ly2, lw: sz.w, lh: sz.h, ix, iy, iw, ih, hit: introHit,
                  rects: [[lx - 1, ly2 - RISE, sz.w + 2, sz.h + RISE + 1, 'logo'], [ix - 2, iy - 2, iw + 4, ih + 4, 'intro']],
                  bonus: (lines === 1 ? 6 : 0) + (lx < W / 3 && !portrait ? 4 : 0) - introHit * 30 - Math.max(0, sz.w - iw) * 0.15 });
              }
            }
          }
          if (!titles.length) {
            // nothing fits cleanly: the name centred under the HUD, the intro
            // under it, and still kept clear of the slots and him
            const sz = V6.font.logo.size(2), lx = Math.max(cw + 1, (W - sz.w) >> 1);
            let ly = VAL_H;
            while (ly < H * 0.4 && covered(lx - 1, ly, sz.w + 2, sz.h + 1) > 0) ly++;
            const iw = Math.min(sz.w, W - 2 * (cw + 4)), ix = (W - iw) >> 1, iy = ly + sz.h + 2, ih = introHeight(iw);
            titles.push({ lines: 2, lx, ly, lw: sz.w, lh: sz.h, ix, iy, iw, ih, hit: 0,
              rects: [[lx - 1, ly - RISE, sz.w + 2, sz.h + RISE + 1, 'logo'], [ix - 2, iy - 2, iw + 4, ih + 4, 'intro']], bonus: -100 });
          }
          // a title whose intro the HUD would cover is only a last resort
          if (titles.some(t => !t.hit)) titles = titles.filter(t => !t.hit);
          titles.sort((a, b) => b.bonus - a.bonus);
        } else titles.push(null);

        /* arrangements to try */
        const tpls = [];
        const plateW = Math.max.apply(null, slots.map(s => plateSize(s.name).w));
        for (const nL of [2, 3]) for (const gap of [10, 6, 3]) for (const base of [2, -10]) tpls.push(makeDoll(nL, gap, base));
        for (const gap of [3, 1]) tpls.push(makeRow(gap, K.floorRoom + 4));
        tpls.push(makeRowAbove(2, true), makeRowAbove(1, false));
        if (portrait && topic && !home) tpls.push(makeFlank(9, 2), makeFlank(8, 1));
        if (plates) for (const gap of [4, 3]) tpls.push(makeList(gap, K.floorRoom + 4, plateW));

        const out = slots.map(() => ({ x: 0, y: 0, side: 'top' }));
        let best = null;
        for (const T of titles) {
          gridBuild(W, H, huds.concat(wl, T ? T.rects : []));
          for (const tp of tpls) {
            const r = search(tp, T, plates, portrait, zoom, out, huds, best ? best.score - (T ? T.bonus : 0) : -Infinity);
            if (!r) continue;
            r.score += T ? T.bonus : 0;
            if (!best || r.score > best.score) best = Object.assign(r, { T, tp, slots: out.map(o => Object.assign({}, o)) });
          }
        }
        return best;
      }
      function search(tp, T, plates, portrait, zoom, out, huds, floor) {
        const M = K.margin, S = K.slot, HW = K.bodyHW;
        const pls = plates ? slots.map(s => plateSize(s.name)) : null;
        const fyMax = H - K.floorRoom, fyMin = Math.max(K.bubbleH + K.bodyH + 2, -tp.ext[0] + M);
        // the vertical aim: the floor near the bottom; on portraits as low as
        // the stack goes above whatever covers the bottom (the tab bar, the
        // variation window, the panel's sheet), centred when the room is short
        let aimY;
        if (portrait) {
          const top = T ? T.iy + T.ih + 3 : VAL_H + 2;
          let bottom = H;
          for (const r of huds) if (r[1] > H * 0.4 && r[1] < bottom && r[0] < W * 0.6 && r[0] + r[2] > W * 0.4) bottom = r[1];
          aimY = Math.max(Math.round((top + bottom) / 2 - (tp.ext[0] + tp.ext[1]) / 2), bottom - tp.ext[1] - 14);
        } else aimY = fyMax - 3;
        const wide = !portrait, phone = portrait && narrowShell();
        let bonus = 0;
        if (tp.kind === 'doll') bonus = tp.gap * 1.6 + (tp.base < 0 ? 2 : 0) + (wide ? 14 : phone ? 0 : 8);
        else if (tp.kind === 'row') bonus = phone ? (plates ? 0 : 30) : wide ? -6 : 4;
        else if (tp.kind === 'above') bonus = (phone ? 2 : wide ? -12 : 6) - (tp.room ? 0 : 4);
        else if (tp.kind === 'list') bonus = phone ? 36 : -20;
        const ev = (fx, fy, bound) => {
          let cov = covered(fx - HW, fy - K.bodyH, 2 * HW + 1, K.bodyH + 2) * 3;
          cov += covered(fx - 8, fy - K.bodyH - K.bubbleH, 17, K.bubbleH) * 2;
          if (-cov * 40 + bonus < bound) return -Infinity;   // cannot beat the best already found
          tp.place(fx, fy, out, W);
          for (let i = 0; i < 5; i++) {
            const o = out[i];
            cov += covered(o.x - 1, o.y - 1, S + 2, S + 2) * 3;
            if (o.x < M || o.y < M || o.x + S > W - M || o.y + S > H - M) cov += 40;
            if (pls) {
              const pr = plateRect(o, pls[i]);
              cov += covered(pr[0], pr[1], pr[2], pr[3]) * 2;
            }
          }
          if (fy + 3 > H) cov += 50;
          let sc = -cov * 40 + bonus;
          sc -= Math.abs(fy - aimY) * (portrait ? 0.6 : 1.2);
          // centred in the free corridor at his chest
          const ci = Math.max(0, Math.min(H - 1, fy - 18)) * W + fx;
          sc -= Math.abs(fx - (GRID.runL[ci] + GRID.runR[ci]) / 2) * 0.8;
          return sc;
        };
        let best = null;
        // portrait stacks are centred: look near the middle only
        const span = portrait ? (tp.kind === 'flank' ? 34 : 24) : W;
        const x0 = Math.max(M + HW, (W >> 1) - span), x1 = Math.min(W - M - HW, (W >> 1) + span), step = W * H < 30000 ? 2 : 3;
        for (let fy = fyMin; fy <= fyMax; fy += step) for (let fx = x0; fx <= x1; fx += step) {
          const sc = ev(fx, fy, best ? Math.max(best.score, floor - 30) : floor - 30);
          if (!best || sc > best.score) best = { fx, fy, score: sc };
        }
        if (!best || best.score === -Infinity) return null;
        const b0 = best;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const fx = b0.fx + dx, fy = b0.fy + dy;
          if (fy < fyMin || fy > fyMax || fx < x0 || fx > x1) continue;
          const sc = ev(fx, fy, Math.max(best.score, floor - 30));
          if (sc > best.score) best = { fx, fy, score: sc };
        }
        tp.place(best.fx, best.fy, out, W);
        return best;
      }
      function plateRect(o, p) {
        const S = K.slot, g = 3;
        if (o.side === 'left') return [o.x - g - p.w - p.tail, o.y + ((S - p.h) >> 1), p.w + p.tail, p.h];
        if (o.side === 'right') return [o.x + S + g, o.y + ((S - p.h) >> 1), p.w + p.tail, p.h];
        if (o.side === 'bottom') return [o.x + ((S - p.w) >> 1), o.y + S + g, p.w, p.h + p.tail];
        return [o.x + ((S - p.w) >> 1), o.y - g - p.h - p.tail, p.w, p.h + p.tail];
      }
      function plateSide(best, o, label) {
        const p = plateSize(label);
        const order = o.side === 'left' ? ['left', 'top', 'bottom', 'right'] : o.side === 'right' ? ['right', 'top', 'bottom', 'left']
          : o.side === 'bottom' ? ['bottom', 'top', 'right', 'left'] : ['top', 'bottom', 'right', 'left'];
        let pick = order[0], low = Infinity;
        for (const side of order) {
          const r = plateRect({ x: o.x, y: o.y, side }, p);
          let c = covered(r[0], r[1], r[2], r[3]);
          // the shell keeps plates 4 px inside the screen: one that would
          // leave it is pushed back over its own slot, the worst place
          if (r[0] < 4 || r[1] < 4 || r[0] + r[2] > W - 4 || r[1] + r[3] > H - 4) c += 1000;
          // not over another slot
          for (const q of best.slots) if (q !== o && r[0] < q.x + K.slot && r[0] + r[2] > q.x && r[1] < q.y + K.slot && r[1] + r[3] > q.y) c += 200;
          if (c < low) { low = c; pick = side; }
          if (c === 0) break;
        }
        return pick;
      }
      function applyLayout(snap) {
        const nl = computeLayout();
        if (!nl) return;
        lay = nl;
        const still = !cur || snap || !V6.motion;
        const far = still ? 0 : Math.max(Math.abs(lay.fy - cur.fy), ...slots.map((s, i) => Math.max(Math.abs(lay.slots[i].y - s.ay), Math.abs(lay.slots[i].x - lay.fx - s.rx))));
        if (far) {                                            // from where everything is now
          const [lo, hi, v] = K.glide;
          ride = { t0: clock, dur: V6.clamp(far / v, lo, hi) };
          cur.fy0 = cur.fy; slots.forEach(s => { s.rx0 = s.rx; s.ay0 = s.ay; });
        } else ride = null;
        if (still) {
          cur = { fx: lay.fx, fy: lay.fy };
          if (mark !== null) L.set(seq ? (L.outfit === 'rink' ? 'ready' : 'idle') : restPose());   // ends the walk
          placeHim();
        }
        if (still || !setAt) placeSet();
        slots.forEach((s, i) => {
          const o = lay.slots[i];
          s.tx = o.x; s.ty = o.y;                             // rx: from the light's x, so the slots travel with it
          if (still) { s.x = o.x; s.y = o.y; s.rx = o.x - lay.fx; s.ay = o.y; }
          setPlateSide(s.btn, o.side);
        });
        // his own plate: beside him where the slots stand under his feet
        setPlateSide(leoBtn, lay.tp.kind === 'row' || lay.tp.kind === 'list' ? 'right' : lay.tp.kind === 'flank' ? 'top' : 'bottom');
        if (lay.T) lastTitle = lay.T;
        // the intro
        if (lay.T) {
          V6.place(intro, lay.T.ix, lay.T.iy);
          intro.style.setProperty('--w', lay.T.iw);
        }
        syncIntro();
        if (!seq && mark === null && L.x === lay.fx && L.facing !== wantFacing() && !L.busy) face(() => L.set(restPose()));
        keepMark();
        layoutDirty = false;
        placeButtons(true);
      }
      /* the hotspot's plate side follows the arrangement. V6.ui.hotspot takes
         the side at creation only, so this swaps it on the button it made. */
      function setPlateSide(b, side) {
        if (!b || !b._plate || b._side === side) return;
        b._side = side;
        b._plate.className = 'plate plate--' + side;
      }
      function syncIntro() {
        const show = !!(lay && (lay.T || lastTitle)) && logoWant > 0 && logoLv >= 0.5;
        if (intro.hidden !== !show) intro.hidden = !show;
      }

      /* -------------------------------------------------------- buttons follow the art */
      const placed = new Map();
      function placeAt(b, x, y, w, h, force) {
        const k = x + ',' + y + ',' + w + ',' + h;
        if (!force && placed.get(b) === k) return;
        placed.set(b, k);
        V6.ui.move(b, x, y, w, h);
      }
      function placeButtons(force) {
        const plates = view === 'topics' && !topic;
        slots.forEach(s => {
          placeAt(s.btn, Math.round(s.x), Math.round(s.y), K.slot, K.slot, force);
          s.btn.classList.toggle('hot--always', plates && !s.hidden);
          const hide = !!s.hidden;
          if (s.btn.hidden !== hide) s.btn.hidden = hide;
        });
        const b = L.bounds();
        placeAt(leoBtn, b.x - 1, b.y - 1, b.w + 2, b.h + 2, force);
      }

      /* -------------------------------------------------------- background */
      function buildBg() {
        const sky = V6.sky;
        const key = W + 'x' + H + ':' + sky;
        if (bg && bgKey === key) return;
        bgKey = key;
        bg = new V6.Surface(W, H);
        const ramp = cycRamp(sky).slice(0, CYC_BANDS[sky] || 5);
        V6.fx.skyBands(bg, ramp, 0, Math.round(H * 0.92));
        bg.r(0, Math.round(H * 0.92), W, H - Math.round(H * 0.92), ramp[ramp.length - 1]);
        puffs = sky === 'day' ? clouds() : [];
        layer.classList.toggle('kit-day', sky === 'day');     // kit.css: the intro's second line a step lighter by day
        const cw = curtW(W);
        curtL = curtain(H, cw, true); curtR = curtain(H, cw, false);
        val = valance(W);
        setBufA = new V6.Surface(W, H); setBufB = new V6.Surface(W, H);
        moteKey = '';
      }
      /* painted clouds on a day cyc: flat shapes, a lit top, a shaded base */
      function clouds() {
        const R = V6.rng(91), n = Math.max(2, Math.round(W / 90)), out = [];
        for (let i = 0; i < n; i++) {
          const cx = Math.round((i + 0.3 + R() * 0.4) / n * W), cy = Math.round(H * (0.18 + R() * 0.22));
          const w = Math.round((14 + Math.round(R() * 10)) * (V6.stage.zoom === 2 ? 1 : 1.7)), hw = w >> 1;
          const lobes = [[0, 0, hw, 3], [-(w >> 2), -2, w >> 2, 3], [w >> 3, -3, (w >> 2) + 1, 3]];
          const s = V6.make(hw * 2 + 5, 11, g => {
            for (const [dx, dy, rx, ry] of lobes) g.ell(hw + 2 + dx, 7 + dy, rx, ry, P.ladder.day[5]);
            g.hl(3, 10, w - 2, P.ladder.day[4]);
          });
          out.push({ s, x: cx - hw - 2, y: cy - 7 });
        }
        return out;
      }
      /* a cloud where the name or the intro stands goes as they come (through
         the same Bayer steps), so no cloud ever sits behind the words */
      function drawClouds(g) {
        const T = lay.T || lastTitle;
        for (const c of puffs) {
          const lv = T && T.rects.some(r => meets(r, [c.x, c.y, c.s.W, c.s.H])) ? 1 - logoLv : 1;
          if (lv >= 1) { g.blit(c.s, c.x, c.y); continue; }
          if (lv <= 0) continue;
          for (let y = 0; y < c.s.H; y++) for (let x = 0; x < c.s.W; x++) {
            const v = c.s.buf[y * c.s.W + x];
            if (v && bayT(c.x + x, c.y + y) < lv) g.p(c.x + x, c.y + y, v);
          }
        }
      }

      /* -------------------------------------------------------- the frame */
      function frame(g, t, dt) {
        dt = dt || 0;
        clock += dt;
        if (W !== g.W || H !== g.H) { W = g.W; H = g.H; layoutDirty = true; layoutSnap = true; }
        if (layoutDirty) applyLayout(layoutSnap), layoutSnap = false;
        if (!lay) { g.clear(P.ink); return; }
        buildBg();
        const sky = V6.sky, maps = stepMaps(sky);
        stepSeq();
        glideStep(dt);
        logoStep();
        if (panelAt !== null && clock >= panelAt && !seq && mark === null) openPanel();
        ambientEvents(t);

        keepMark();
        L.update(dt, t);
        lookStep();
        const fx = Math.round(cur.fx), fy = Math.round(cur.fy);   // the light's x; his own is L.x
        L.y = fy;

        /* back to front */
        g.buf.set(bg.buf);
        drawClouds(g);
        stars(g, t, sky);
        const ft = fy - K.floorBack, fb = Math.max(Math.min(H, fy + 14), H - 5);   // the floor runs down to the stage's front edge
        const S = { fx, fy, ft, fb, t, sky, maps, W, H };
        setPass(g, S, 'cyc');
        drawFloor(g, ft, fb, sky);
        drawSets(g, S);
        cone(g, fx, ft, maps);
        pool(g, fx, fy, ft, fb, maps);
        setPass(g, S, 'glow');
        motes(g, t, fx, ft);
        g.blit(curtL, 0, 0); g.blit(curtR, W - curtR.W, 0);
        g.blit(val, 0, 0);
        lamp(g, fx);
        drawLogo(g, t);
        drawLeo(g, L.x, fy, maps);
        breathPool(g, dt, t);
        drawSlots(g, t);
        hint(g, t);
        V6.hot.particles.update(dt);
        V6.hot.particles.draw(g);
        placeButtons(false);
      }

      let gliding = false;
      function glideStep(dt) {
        const kf = V6.motion ? 1 - Math.exp(-K.follow * dt) : 1;
        const moving = Math.abs(cur.fx - lay.fx) > 0.5 || Math.abs(cur.fy - lay.fy) > 0.5;
        if (moving !== gliding) { gliding = moving; layer.classList.toggle('kit-gliding', moving); }
        const ease = (a, b) => { const v = a + (b - a) * kf; return Math.abs(b - v) < 0.5 ? b : v; };
        let u = 1;
        if (ride && V6.motion) { u = V6.clamp((clock - ride.t0) / ride.dur, 0, 1); u = u * u * (3 - 2 * u); }
        if (u === 1) ride = null;
        const go = (a, b) => (u === 1 ? b : a + (b - a) * u);
        // the light follows him; the slots ride with the light, so a column
        // never crosses him; the set rolls after him to its new place
        cur.fx = ease(cur.fx, L.x); cur.fy = go(cur.fy0, lay.fy);
        if (setAt && !(seq && !seq.setDone)) setAt.x = ease(setAt.x, lay.fx);
        slots.forEach(s => {
          s.rx = go(s.rx0, s.tx - lay.fx); s.ay = go(s.ay0, s.ty);
          s.x = Math.round(cur.fx + s.rx); s.y = Math.round(s.ay);
        });
        // slots under the panel or off screen leave the Tab order
        const huds = lay.huds || [];
        slots.forEach(s => {
          let hit = false;
          for (const r of huds) if (/panel/.test(r[4]) && s.tx + K.slot > r[0] + 4 && s.tx < r[0] + r[2] && s.ty + K.slot > r[1] && s.ty < r[1] + r[3]) hit = true;
          s.hidden = hit;
        });
      }
      function logoStep() {
        const want = logoWant;
        if (!V6.motion) { logoLv = want; return; }
        if (logoLv === want) return;
        if (clock - logoStepAt >= K.logoStep) {
          logoStepAt = clock;
          logoLv = want > logoLv ? Math.min(want, logoLv + 1 / K.logoSteps) : Math.max(want, logoLv - 1 / K.logoSteps);
          syncIntro();
        }
      }
      function openPanel() {
        const t0 = panelTopic;
        panelAt = null; panelTopic = null;
        if (!t0 || view !== 'topics' || topic !== t0) return;
        if (V6.ui.panel.isOpen() && V6.ui.panel.topic() === t0) return;
        V6.ui.panel.open({ topic: t0 });
      }
      function ambientEvents(t) {
        if (!V6.motion || !active) return;
        const idleFor = clock - lastInput;
        // idle breakers (Sea of Stars): only at rest, never during a sequence
        if (!seq && !L.busy && clock >= breakAt) {
          breakAt = clock + rnd(K.breaker);
          if (L.outfit === 'rink' && L.action === 'ready') L.set('glove', { then: 'ready' });
          else if (L.outfit === 'base' && L.action === 'idle' && !pointer) L.set('look', { loop: false, then: 'idle' });
          else if (L.outfit === 'shared' && L.action === 'idle') L.set('wave', { then: 'idle' });
        }
        // breath in the cold rink (03 T15)
        if (L.outfit === 'rink' && clock >= breathAt) {
          breathAt = clock + rnd(K.breath);
          const hd = L.head();
          if (V6.fx.breath) V6.fx.breath(hd.x + 1, hd.y + 12, { dir: 1, t });
        }
        // notes while he plays (05 R24)
        if (L.action === 'play' && clock >= notesAt) {
          notesAt = clock + rnd(K.notes);
          const hd = L.head();
          V6.hot.burst(hd.x + (L.facing > 0 ? 9 : -9), hd.y + 10, { kind: 'notes' });
        }
        if (idleFor > 30) lastInput = clock - 30;
      }
      function lookStep() {
        // a hovered or focused slot first, then the pointer (eyes only)
        const s = cursor >= 0 ? slots[cursor] : null;
        const hd = L.head();
        let tx = null, ty = null;
        if (s) { tx = s.x + (K.slot >> 1); ty = s.y + (K.slot >> 1); }
        else if (pointer) { tx = pointer.x; ty = pointer.y; }
        if (tx === null) { L.lookAt(null); return; }
        // never far enough behind him to turn him round: he glances
        const front = L.action === 'ready' || L.action === 'butterfly' || L.action === 'glove';
        if (!front) { const dx = (tx - hd.x) * L.facing; if (dx < -20) tx = hd.x - 20 * L.facing; }
        L.lookAt(tx, ty);
      }

      /* -------------------------------------------------------- stage parts */
      function stars(g, t, sky) {
        if (sky === 'day' || !lay || !lay.stars) return;
        const n = sky === 'night' ? 4 : 2;
        const C = sky === 'night' ? [pk(P.plum[3]), pk(P.plum[4]), pk(P.plum[6])] : [pk(P.ladder.dusk[3]), pk(P.ladder.dusk[5]), pk(P.ladder.dusk[6])];
        for (let k = 0; k < Math.min(n, lay.stars.length); k++) {
          const [x, y, big] = lay.stars[k];
          const lv = V6.fx.bump ? V6.fx.bump(t, 40 + k, { n: 14, ms: K.star * 1000, shape: [1, 2, 2, 1], still: 1 }) : 1;
          const c = C[Math.min(2, lv)];
          g.p(x, y, c);
          if (big) {  // a small plus for the brighter ones
            const a = lv >= 2 ? C[1] : C[0];
            g.p(x - 1, y, a); g.p(x + 1, y, a); g.p(x, y - 1, a); g.p(x, y + 1, a);
          }
        }
      }
      /* corner stars (03 C: 3 or 4) where the cyc shows: high up, clear of
         the name, the slots, the cone and the HUD, spread apart */
      function placeStars(best) {
        const pts = [], R = V6.rng(77);
        const blocks = (best.huds || []).concat(best.T ? best.T.rects : []);
        best.slots.forEach(o => blocks.push([o.x - 2, o.y - 2, K.slot + 4, K.slot + 4]));
        const hit = (x, y) => blocks.some(r => x >= r[0] - 2 && x < r[0] + r[2] + 2 && y >= r[1] - 2 && y < r[1] + r[3] + 2);
        const cand = [];
        for (let i = 0; i < 60; i++) cand.push([4 + Math.floor(R() * (W - 8)), VAL_H + 4 + Math.floor(R() * Math.max(4, H * 0.4)), 0]);
        for (const c of cand) {
          if (pts.length >= 4) break;
          if (Math.abs(c[0] - best.fx) < 26 || hit(c[0], c[1])) continue;
          if (pts.some(p => Math.abs(p[0] - c[0]) < 22 && Math.abs(p[1] - c[1]) < 22)) continue;
          c[2] = pts.length === 0 || pts.length === 2 ? 1 : 0;
          pts.push(c);
        }
        return pts;
      }
      function drawFloor(g, ft, fb, sky) {
        const F = FLOOR[sky] || FLOOR.night;
        g.r(0, ft, W, fb - ft, F.base);
        g.hl(0, ft, W, F.edge);
        // boards across the stage, a row wider each toward us (2, 5, 9, 14 ...), the wide ones with their butt joints
        for (let d = 2, n = 3; ft + d < fb; d += n, n = Math.min(12, n + 1)) {
          g.hl(0, ft + d, W, F.seam);
          if (n > 5) for (let i = 0, len = 14 * n; i * len < W + len; i++) {
            const x = Math.round((i + V6.hash(d, 3, 21) - 0.5) * len);
            g.vl(x, ft + d - n + 1, n - 1, F.seam);
          }
        }
        if (fb < H) {
          g.hl(0, fb, W, F.lip);
          g.r(0, fb + 1, W, Math.min(2, H - fb - 1), F.face);
          if (fb + 3 < H) g.r(0, fb + 3, W, H - fb - 3, F.house);
        }
      }
      /* the cone: three static bands, the centre brightest (03 T24, 05 T16),
         joined by 1 px checker seams; every pixel under it rises 1, 2 or 3
         steps along its own ramp */
      function cone(g, fx, ft, maps) {
        const y0 = 13, y1 = ft;
        const hwTop = 3, hwBot = Math.max(12, Math.min(20, Math.round((y1 - y0) * 0.2) + 6));
        coneGeom = { cx: fx + 0.5, y0, y1, hwTop, hwBot };
        const cmap = maps.cone, buf = g.buf, GW = g.W;
        for (let y = y0; y < y1; y++) {
          const u = (y - y0) / Math.max(1, y1 - y0);
          const hw = hwTop + (hwBot - hwTop) * u;
          const e1 = hw, e2 = hw * 0.62, e3 = hw * 0.3;
          const xa = Math.max(0, Math.floor(fx - hw - 1)), xb = Math.min(W - 1, Math.ceil(fx + hw + 1));
          for (let x = xa; x <= xb; x++) {
            const d = Math.abs(x + 0.5 - (fx + 0.5));
            let lv = d < e3 ? 3 : d < e2 ? 2 : d < e1 ? 1 : 0;
            const edge = lv === 0 ? e1 : lv === 1 ? e2 : lv === 2 ? e3 : -9;
            if (edge > 0 && d - edge < 1 && ((x + y) & 1)) lv++;
            if (!lv) continue;
            const i = y * GW + x, v = cmap[lv].get(buf[i]);
            if (v !== undefined) buf[i] = v;
          }
        }
      }
      /* the floor pool: three flat ellipses, one step each (05 T5, 03 T9) */
      function pool(g, fx, fy, ft, fb, maps) {
        const cmap = maps.cone, buf = g.buf, GW = g.W;
        const E = [[28, 5], [20, 3.5], [12, 2]];
        const cy = fy - 1;
        for (let y = ft + 1; y < Math.min(fb, cy + 6); y++) {
          for (let x = Math.max(0, fx - 29); x <= Math.min(W - 1, fx + 29); x++) {
            let lv = 0;
            for (let e = 0; e < 3; e++) {
              const dx = (x - fx) / E[e][0], dy = (y - cy) / E[e][1], d = dx * dx + dy * dy;
              if (d < 1) lv = e + 1;
              else if (d < 1.25 && lv === e && ((x + y) & 1)) lv = e + 1;
            }
            if (!lv) continue;
            const i = y * GW + x, v = cmap[lv].get(buf[i]);
            if (v !== undefined) buf[i] = v;
          }
        }
      }
      function motes(g, t, fx, ft) {
        if (!fxMotes || !coneGeom) return;
        const cg = coneGeom;
        const key = fx + ',' + ft;
        if (key !== moteKey) {
          moteKey = key;
          fxMotes.set({ x: fx - cg.hwBot, y: cg.y0 + 4, w: cg.hwBot * 2 + 1, h: Math.max(8, ft - cg.y0 - 6), inside: (x, y) => {
            const u = (y - cg.y0) / Math.max(1, cg.y1 - cg.y0), hw = cg.hwTop + (cg.hwBot - cg.hwTop) * u;
            return Math.abs(x + 0.5 - cg.cx) < hw - 1 && y < cg.y1 - 1;
          } });
        }
        fxMotes.update(0, t).draw(g);
      }
      function lamp(g, fx) {
        // the can hangs under the valance, over his head
        g.spr(SPR.lamp, fx, 7);
      }

      /* -------------------------------------------------------- Leonardo, his shadow and reflection */
      function drawLeo(g, fx, fy, maps) {
        const buf = leoBuf;
        buf.buf.fill(0);
        buf.push(LB.FX - fx, LB.FY - fy);
        const hot = leoLit || (V6.hot.state('kit-leo').lit);
        L.draw(buf, { outline: hot ? P.cream : null, shadow: false });
        buf.pop();
        const bx = fx - LB.FX, by = fy - LB.FY;
        // round three: L.drawn says where he is in the frame (V6.leo.hit, the sound's pan), not in this buffer
        if (L.drawn) { L.drawn.x += bx; L.drawn.y += by; L.drawn.ax += bx; L.drawn.ay += by; }
        // a contact shadow on the floor (01 notes: 10 x 2, as wide as his stance in goal, one step darker in the floor's own ramp)
        const front = L.action === 'ready' || L.action === 'butterfly' || L.action === 'glove';
        const sw = front ? V6.clamp(L.bounds().w - 8, 22, 40) : 10;
        g.remap(fx - (sw >> 1), fy, sw, 1, maps.objDown);
        g.remap(fx - (sw >> 1) + 1, fy + 1, sw - 2, 1, maps.objDown);
        // the reflection: the rows above his soles mirrored under them as an
        // echo in the floor's own ramp, a step down where he is dark and a
        // step up where he is light, thinning through the Bayer matrix
        // (03 C, T10; Kingdom: darkened toward the surface's colour)
        const down = maps.down, up = maps.up, R = Math.min(K.reflect, H - fy), BW = buf.W, out = g.buf, GW = g.W;
        for (let r = 0; r < R; r++) {
          const sy = LB.FY - 1 - r, y = fy + r;
          if (sy < 0 || y >= H) break;
          const fade = (r + 1.5) / (R + 1);
          for (let x = 0; x < BW; x++) {
            const c = buf.buf[sy * BW + x];
            if (!c || c === CREAM) continue;
            const X = bx + x;
            if (X < 0 || X >= W) continue;
            if (bayT(X, y) < fade) continue;
            const i = y * GW + X, under = out[i];
            const lum = (c & 255) * 0.3 + ((c >>> 8) & 255) * 0.55 + ((c >>> 16) & 255) * 0.15;
            const v = lum > 150 ? up.get(under) : lum < 70 ? down.get(under) : undefined;
            if (v !== undefined) out[i] = v;
          }
        }
        // him (a spark silhouette for one frame at the start of a swap)
        const flash = seq && V6.motion && clock - seq.t0 < K.flash;
        g.blit(buf, bx, by, flash ? { col: CREAM } : undefined);
        // keyboard focus on him: the corner brackets too (02 T2)
        if (V6.hot.state('kit-leo').focus) {
          const b = L.bounds();
          V6.hot.brackets(g, b.x, b.y, b.w, b.h, V6.t);
        }
      }
      function breathPool(g, dt, t) {
        if (!V6.fx.pool) return;
        V6.fx.pool.update(dt, t).draw(g);
      }

      /* -------------------------------------------------------- the sets */
      function drawSets(g, S) {
        const dark = SET_DARK[S.sky] || 0;
        const trans = setPrev !== undefined && setT0 > -9 && V6.motion && clock - setT0 < K.setStep * K.setSteps;
        if (!trans) {
          if (!setKey) return;
          setBufA.buf.fill(0);
          setBody(setBufA, setKey, S, setAt);
          composite(g, setBufA, null, 1, dark, S.maps);
          return;
        }
        const lv = Math.min(1, (Math.floor((clock - setT0) / K.setStep) + 1) / K.setSteps);
        setBufA.buf.fill(0); setBufB.buf.fill(0);
        if (setKey) setBody(setBufA, setKey, S, setAt);
        if (setPrev) setBody(setBufB, setPrev, S, setWas);
        composite(g, setBufA, setBufB, lv, dark, S.maps);
      }
      /* the set layer onto the screen: the new one where the Bayer threshold
         is under the level, the old one elsewhere; darkened for the sky */
      function composite(g, A, B, lv, dark, maps) {
        const a = A.buf, b = B ? B.buf : null, o = g.buf, n = a.length, Wd = W, down = maps.down;
        for (let i = 0; i < n; i++) {
          let c = a[i];
          if (b) {
            const x = i % Wd, y = (i / Wd) | 0;
            if (bayT(x, y) >= lv) c = b[i];
          }
          if (!c) continue;
          for (let k = 0; k < dark; k++) { const v = down.get(c); if (v === undefined) break; c = v; }
          o[i] = c;
        }
      }
      function setPass(g, S, pass) {
        // the parts that are light sources (not darkened at night), and the
        // music pulse on the cyc
        const key = setKey;
        const trans = setT0 > -9 && V6.motion && clock - setT0 < K.setStep * K.setSteps;
        if (trans && pass === 'glow' && clock - setT0 < K.setStep * (K.setSteps >> 1)) return;
        if (!key) return;
        const f = SETS[key] && SETS[key][pass];
        if (f) f(g, on(S, setAt));
      }
      function setBody(g, key, S, at) { const f = SETS[key] && SETS[key].body; if (f) f(g, on(S, at)); }
      /* the frame's numbers for a set standing at its own place */
      const SP = {};
      function on(S, at) { Object.assign(SP, S); if (at) SP.fx = Math.round(at.x); SP.side = at ? at.side : 1; return SP; }

      /* the string lights hang under the valance, and under the HUD's top
         band where the name and the tabs come lower (small stages) */
      const lightsY = () => Math.max(VAL_H + 4, ((V6.ui && V6.ui.safe && V6.ui.safe().top) || 0) + 3);
      const SETS = {
        rink: {
          body(g, S) {
            const { fx, ft, fb } = S;
            const ice = [P.slate[6], P.slate[7], P.slate[8], P.slate[9]];
            // the ice over the stage floor, scratched (static: ice is not water)
            g.r(0, ft, W, fb - ft, ice[1]);
            g.hl(0, ft, W, ice[2]);
            const R = V6.rng(57);
            for (let i = 0; i < Math.round(W * Math.max(18, fb - ft) / 250); i++) {
              const x = Math.floor(R() * W), y = ft + 3 + Math.floor(R() * Math.max(1, fb - ft - 4)), l = 3 + Math.floor(R() * 6);
              g.hl(x, y, l, ice[0]);
            }
            // the boards and the glass above them
            const by = ft - 10;
            g.r(0, by, W, 10, P.slate[8]);
            g.hl(0, by, W, P.slate[3]);
            g.hl(0, by + 1, W, P.slate[9]);
            g.r(0, ft - 3, W, 3, P.slate[4]);
            g.hl(0, ft - 3, W, P.slate[5]);
            for (let x = 4; x < W; x += 24) g.vl(x, by + 2, 5, P.slate[7]);   // board seams
            g.hl(0, by - 9, W, P.slate[6]);                                   // the top of the glass
            for (let x = 9; x < W; x += 31) { g.p(x, by - 7, P.slate[7]); g.p(x + 1, by - 8, P.slate[7]); g.p(x + 3, by - 6, P.slate[6]); }
            for (let x = 2; x < W; x += 48) g.vl(x, by - 8, 8, P.slate[5]);   // stanchions
            // the goal line, the crease and the net behind him
            const gy = ft + 1;
            g.hl(fx - 26, gy, 53, P.flame[1]);
            for (let y = gy + 1; y < Math.min(fb, gy + 7); y++) {
              const v = (y - gy) / 6, hw = Math.round(20 * Math.sqrt(Math.max(0, 1 - v * v)));
              g.hl(fx - hw, y, hw * 2 + 1, P.topic.rink[2]);
              g.p(fx - hw - 1, y, P.flame[1]); g.p(fx + hw + 1, y, P.flame[1]);
            }
            if (gy + 7 < fb) g.hl(fx - 3, gy + 7, 7, P.flame[1]);
            const N = SPR.net, nx = fx - (N.W >> 1), ny = ft + 1 - N.H;
            for (let y = ny + 3; y < ny + N.H - 1; y++) for (let x = nx + 3; x < nx + N.W - 3; x++) if (((x + y) & 1) === 0) g.p(x, y, P.slate[7]);
            g.blit(N, nx, ny);
          },
          glow(g, S) {
            // ice dashes at 200 ms (03 C), in the lit ice tones
            V6.fx.shimmer(g, 0, S.ft + 1, W, Math.max(1, S.fb - S.ft - 1), S.t, [P.slate[8], P.slate[9], P.white], { seed: 13 });
          }
        },
        music: {
          cyc(g, S) {
            // a soft band pulse every 2 s: a wide band of the cyc one step up for 600 ms (03 C)
            if (!V6.motion) return;
            const ph = (S.t % K.pulse) / K.pulse;
            if (ph > 0.3) return;
            const y0 = Math.max(VAL_H + 2, S.ft - 44), y1 = S.ft - 10;
            const up = S.maps.up, buf = g.buf;
            for (let y = y0; y < y1; y++) {
              const edge = Math.min(y - y0, y1 - 1 - y);
              for (let x = 0; x < W; x++) {
                if (edge < 2 && bayT(x, y) > 0.5) continue;
                const i = y * W + x, v = up.get(buf[i]);
                if (v !== undefined) buf[i] = v;
              }
            }
          },
          body(g, S) {
            // two music stands just behind him, in the light's edge (05 R8)
            const { fx, ft } = S, d = K.bodyHW + 6;
            g.spr(SPR.stand, fx - d, ft + 3);
            g.spr(SPR.stand, fx + d, ft + 3);
          }
        },
        research: {
          body(g, S) {
            const { fx, ft } = S;
            // a lab bench behind him at his waist (05 subjects 6): flasks,
            // a rack of tubes and a microscope at its ends, where they show
            const by = ft - 12, span = K.bodyHW + 12;
            g.r(fx - span, by, span * 2 + 1, 2, P.ink); g.hl(fx - span, by, span * 2 + 1, P.wood[3]);
            g.r(fx - span + 1, by + 2, 2, ft - by - 1, P.ink); g.r(fx + span - 2, by + 2, 2, ft - by - 1, P.ink);
            g.spr(SPR.flask, fx - span + 1, by);
            g.spr(SPR.tubes, fx - span + 7, by);
            g.spr(SPR.flask, fx + span - 13, by);
            g.spr(SPR.scope, fx + span - 7, by);
            // a shelf of books high on the wall
            const sy = ft - 47, R = V6.rng(33), cols = [P.topic.research[1], P.plum[4], P.topic.shared[1], P.topic.music[1], P.slate[5], P.topic.research[2]];
            if (sy > VAL_H + 8) {
              const side = S.side, x0 = side < 0 ? fx - span : fx + 6, x1 = side < 0 ? fx - 6 : fx + span;
              g.r(x0, sy, x1 - x0 + 1, 2, P.ink); g.hl(x0, sy, x1 - x0 + 1, P.wood[3]);
              let x = x0 + 1;
              while (x < x1 - 2) {
                const h = 5 + Math.floor(R() * 3), c = cols[Math.floor(R() * cols.length)];
                g.r(x, sy - h, 2, h, P.ink); g.vl(x, sy - h + 1, h - 1, c);
                x += 2 + (R() < 0.25 ? 1 : 0);
              }
            }
          },
          glow(g, S) {
            // the light box beside the lamp, with the knee, and a scan line every 6 s (03 C)
            const B = SPR.box, side = -S.side;
            const x = side > 0 ? S.fx + 7 : S.fx - 7 - B.W, y = Math.max(VAL_H + 3, S.ft - 49);
            g.blit(B, x, y);
            if (!V6.motion) return;
            const ph = S.t % K.scan, row = Math.floor(ph / 0.07);
            if (row < B.H - 4) {
              const yy = y + 2 + row, screen = pk(P.topic.rink[1]);
              for (let xx = x + 2; xx < x + B.W - 2; xx++) {
                const c = g.get(xx, yy);
                if (c === screen) g.p(xx, yy, P.topic.rink[2]);
                else if (c && c !== INK) g.p(xx, yy, P.slate[9]);
              }
            }
          }
        },
        build: {
          body(g, S) {
            const { fx, ft } = S;
            // a desk behind him at his waist, a monitor on each side of him,
            // a tower on the floor
            const dy = ft - 12, span = K.bodyHW + 12;
            g.r(fx - span, dy, span * 2 + 1, 2, P.ink); g.hl(fx - span, dy, span * 2 + 1, P.wood[3]);
            g.r(fx - span + 1, dy + 2, 2, ft - dy - 1, P.ink); g.r(fx + span - 2, dy + 2, 2, ft - dy - 1, P.ink);
            g.spr(SPR.monitor, fx - 17, dy);
            g.spr(SPR.monitor, fx + 17, dy);
            const side = -S.side;
            g.spr(SPR.tower, fx + side * (span - 4), ft + 3);
          },
          glow(g, S) {
            const { fx, ft, t } = S;
            const dy = ft - 12;
            // code rows on both screens; one row grows every 250 ms (05 T10)
            const cols = [P.topic.build[2], P.topic.build[3], P.flame[3], P.topic.research[2]];
            for (const [mx, seed] of [[fx - 17, 1], [fx + 17, 2]]) {
              const sx = mx - 5, sy = dy - 12;
              const R = V6.rng(seed * 97);
              for (let r = 0; r < 3; r++) {
                const ind = r === 0 ? 0 : 1 + Math.floor(R() * 2);
                let l = 3 + Math.floor(R() * 6);
                if (seed === 1 && r === 2) l = V6.motion ? 1 + (Math.floor(t / K.code) % 8) : 5;
                g.hl(sx + ind, sy + r * 2, Math.min(l, 10 - ind), cols[(r + seed) % cols.length]);
              }
              if (seed === 2 && (!V6.motion || Math.floor(t / K.led) % 2 === 0)) g.p(sx + 8, sy + 4, P.white);   // the cursor
            }
            // the LED on the tower (03 C: 1 px at 500 ms)
            const side = -S.side, span = K.bodyHW + 12;
            const on = !V6.motion || Math.floor(t / K.led) % 2 === 0;
            g.p(fx + side * (span - 4) - 1, ft + 3 - 10, on ? P.topic.build[3] : P.topic.build[0]);
          }
        },
        shared: {
          body(g, S) {
            const { fx, ft } = S;
            // stones round the fire, beside him on the side he faces
            const side = S.side, x = fx + side * K.fireAt, y = ft + 2;
            for (const dx of [-6, -3, 3, 6]) { g.r(x + dx - 1, y - 1, 2, 2, P.slate[3]); g.p(x + dx - 1, y - 1, P.slate[5]); }
            // the wire of the string lights, a catenary sagging 5 px (05 T15)
            const y0 = lightsY(), x0 = 8, x1 = W - 9;
            for (let xx = x0; xx <= x1; xx++) {
              const span = (x1 - x0) / 2, uu = (xx - x0 - span) / span;
              g.p(xx, y0 + Math.round(5 * (1 - uu * uu)), P.ink);
            }
          },
          glow(g, S) {
            const { fx, ft, t } = S;
            // the bulbs, every 8 px, alternating flame and pale, each on its own timer
            const y0 = lightsY(), x0 = 8, x1 = W - 9, span = (x1 - x0) / 2;
            let k = 0;
            for (let xx = x0 + 4; xx <= x1 - 2; xx += 8, k++) {
              const uu = (xx - x0 - span) / span, yy = y0 + Math.round(5 * (1 - uu * uu)) + 1;
              const on = V6.fx.blink ? V6.fx.blink(t, 300 + k, { ms: [400, 900] }) : 1;
              const warm = k & 1;
              const lit = warm ? P.flame[3] : P.flame[4], dim = warm ? P.flame[1] : P.plum[5];
              g.r(xx, yy, 2, 2, on ? lit : dim);
              g.p(xx, yy - 1, P.ink);
            }
            // the fire: its light on the floor, the logs, then the flame (03 T8)
            const side = S.side;
            const x = fx + side * K.fireAt, y = ft + 2;
            const fl = V6.fx.flicker ? V6.fx.flicker(t, 5) : 0;
            const up = S.maps.up, buf = g.buf;
            for (let yy = y - 1; yy < Math.min(S.fb, y + 4); yy++) for (let xx = x - 12; xx <= x + 12; xx++) {
              if (xx < 0 || xx >= W) continue;
              const dx = (xx - x) / (11 + Math.round(fl)), dy = (yy - y - 1) / 3;
              if (dx * dx + dy * dy >= 1 || ((xx + yy) & 1)) continue;
              const i = yy * W + xx, v = up.get(buf[i]);
              if (v !== undefined) buf[i] = v;
            }
            g.spr(SPR.logs, x, y);
            const f = V6.motion ? Math.floor(t / K.fire) % 7 : 3;
            g.spr(SPR.flame[f], x, y - 2);
            // an ember every 2 to 4 s, rising 3 to 5 px and gone
            if (V6.motion) {
              const slot = Math.floor(t / 3), a = t - slot * 3 - V6.hash(slot, 3, 9) * 1.2;
              if (a >= 0 && a < 0.5) g.p(x - 1 + Math.round(V6.hash(slot, 5, 1) * 2), y - 9 - Math.floor(a * 9), P.flame[3]);
            }
          }
        }
      };

      /* -------------------------------------------------------- slots */
      function drawSlots(g, t) {
        const sel = view === 'topics' ? topic : null;
        const S = K.slot;
        // the chosen outfit's halo first, behind its frame
        // (on the cyclorama: the curtains and the valance hang in front of it)
        const cw = curtW(W);
        g.push(0, 0, [cw, VAL_H, W - 2 * cw, H - VAL_H]);
        slots.forEach(s => { if (!s.hidden && s.key === sel) g.spr(SPR.halo, s.x + (S >> 1), s.y + (S >> 1)); });
        g.pop();
        if (reveal0 === null && active) reveal0 = REVEALED ? -99 : clock + 0.35;
        slots.forEach(s => {
          if (s.hidden) return;
          const x = s.x, y = s.y;
          g.blit(SPR.slot, x, y);
          const st = V6.hot.state(s.hk);
          const lit = s.lit || st.lit;
          const bob = lit && V6.motion ? BOB[Math.floor((clock - s.litAt) / 0.16) % BOB.length] : 0;
          const rv = reveal0 !== null && reveal0 > -99 ? clock - reveal0 - s.i * 0.1 : null;
          g.push(0, 0, [x + 2, y + 2, S - 4, S - 4]);
          V6.hot.object(g, s.icon, x + 2, y + 2 + bob, t, { key: s.hk, seed: s.seed, lit: false, focus: false, glint: !lit && s.key !== sel, reveal: rv !== null && rv < 0.4 ? rv : undefined });
          g.pop();
          if (sel && s.key !== sel && !lit) g.remap(x + 2, y + 2, S - 4, S - 4, stepMaps(V6.sky).objDown);
        });
        if (reveal0 !== null && reveal0 > -99 && clock - reveal0 > 1) { REVEALED = true; reveal0 = -99; }
        // the selection: a spark inner border and breathing corner brackets,
        // sliding from the last slot (02 T14)
        if (cursor >= 0) {
          const to = rectOf(slots[cursor]);
          const r = cursorFrom ? V6.hot.slide(cursorFrom, to, clock - cursorAt) : to;
          V6.hot.brackets(g, r.x, r.y, r.w, r.h, t, { gap: 1, inner: true });
        }
        // the glove points at the chosen outfit (Sea of Stars), from whichever
        // side has room (not under the panel or off the screen)
        if (sel) {
          const s = slots.find(o => o.key === sel);
          if (s && !s.hidden) {
            // (never over the HUD, the curtains or another slot: in a row of
            // slots there is no room, and the halo says it alone)
            const y0 = s.y + 6, y1 = s.y + 16;
            const free = (x0, x1) => x0 > cw && x1 < W - cw - 1 &&
              !(lay.huds || []).some(r => x1 >= r[0] && x0 < r[0] + r[2] && y1 >= r[1] && y0 < r[1] + r[3]) &&
              !slots.some(o => o !== s && !o.hidden && x1 >= o.x && x0 < o.x + S && y1 >= o.y && y0 < o.y + S);
            // only from the outer side: from the inner side it would cover the set
            const outerLeft = s.x + (S >> 1) < cur.fx;
            if (outerLeft && free(s.x - 13, s.x - 2)) V6.hot.glove(g, s.x - 2, s.y + 7, t);
            else if (!outerLeft && free(s.x + S + 1, s.x + S + 12)) V6.hot.glove(g, s.x + S + 1, s.y + 7, t, { flip: true });
          }
        }
      }

      /* -------------------------------------------------------- the name */
      function drawLogo(g, t) {
        const T = lay.T || lastTitle;
        if (!T || logoLv <= 0) return;
        const RISE = V6.font.logo.rise || 4;
        const p = pointer && !pointer.ui ? { x: pointer.x, y: pointer.y } : null;
        const o = { t, pointer: p, waveAt, lines: T.lines, sky: V6.sky, id: 'kit' + T.lines };
        if (logoLv >= 1) { V6.font.logo.draw(g, T.lx, T.ly, o); return; }
        const bw = T.lw + 4, bh = T.lh + RISE + 4;
        if (!logoBuf || logoBuf.W !== bw || logoBuf.H !== bh) logoBuf = new V6.Surface(bw, bh);
        logoBuf.buf.fill(0);
        logoBuf.push(2 - T.lx, RISE + 2 - T.ly);
        V6.font.logo.draw(logoBuf, T.lx, T.ly, Object.assign(o, { pointer: null }));
        logoBuf.pop();
        const ox = T.lx - 2, oy = T.ly - RISE - 2, lb = logoBuf.buf;
        for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
          const c = lb[y * bw + x];
          if (!c) continue;
          const X = ox + x, Y = oy + y;
          if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
          if (bayT(X, Y) < logoLv) g.buf[Y * W + X] = c;
        }
      }
      /* the bobbing marker over a slot, once, after 4 s without input on a
         first visit (02 T6): the first one with clear stage above it, never
         over the name, the intro, the HUD or the valance; none, no marker */
      function hint(g, t) {
        if (hinted || !V6.motion || view !== 'home' || seq || !lay) return;
        if (clock - lastInput < K.hint) return;
        const taken = (lay.huds || []).concat(lay.T ? lay.T.rects : [], slots.map(o => [o.x, o.y, K.slot, K.slot]));
        const s = slots.find(o => {
          const r = [o.x + (K.slot >> 1) - 5, o.y - 12, 11, 11];
          return !o.hidden && r[1] >= VAL_H + 2 && !taken.some(q => meets(r, q));
        });
        if (s) V6.hot.arrow(g, s.x + (K.slot >> 1), s.y - 3, t);
      }

      /* -------------------------------------------------------- events */
      V6.on('safe', () => { layoutDirty = true; });
      V6.on('resize', () => { layoutDirty = true; layoutSnap = true; });
      V6.on('sky', () => { bgKey = ''; });
      V6.on('motion', on => {
        if (!on) { if (seq) finishSeq(); logoLv = logoWant; setT0 = -9; setPrev = null; if (cur && lay) { placeHim(); L.set(restPose()); cur.fx = lay.fx; cur.fy = lay.fy; placeSet(); } }
      });
      // any input on the page counts (the HUD is outside the stage)
      const onInput = () => { if (active) touchSoft(); };
      document.addEventListener('pointerdown', onInput, true);
      document.addEventListener('keydown', onInput, true);
      let fontsReady = 0;
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fontsReady = 1; layoutCache.clear(); layoutDirty = true; layoutSnap = true; });

      /* -------------------------------------------------------- the instance */
      const inst = {
        seamlessViews: true,
        ownsPanel: true,
        show(v, params, info) {
          const next = v === 'topics' ? (params.topic || null) : null;
          const enter = !!(info && info.enter);
          active = true;
          const viewChanged = v !== view;
          view = v;
          logoWant = view === 'home' ? 1 : 0;
          if (enter) {
            logoLv = logoWant;
            setTopic(next, true);
            layoutDirty = true; layoutSnap = true;
            touch();
            lastInput = clock;
          } else {
            if (next !== topic) setTopic(next, false);
            else if (next && !V6.ui.panel.isOpen() && panelAt === null) { panelAt = clock + (V6.motion ? 0.15 : 0); panelTopic = next; }
            if (!V6.motion) logoLv = logoWant;
            if (viewChanged || next !== topic) layoutDirty = true;
            layoutDirty = true;
          }
          syncIntro();
        },
        hide() {
          active = false;
          V6.hot.particles.clear();
          if (V6.fx.pool) V6.fx.pool.clear();
          if (seq) finishSeq();
          panelAt = null; panelTopic = null;
          pointer = null;
          L.lookAt(null);
          setT0 = -9; setPrev = null;
          if (mark !== null) placeHim();
        },
        frame,
        pointer(e) {
          if (e.type === 'leave') { pointer = null; return; }
          pointer = { x: e.x, y: e.y, ui: !!e.ui && !(e.ev && e.ev.target && e.ev.target.closest && e.ev.target.closest('.layer--kit')) };
          if (e.type === 'move') touchSoft();
          if (e.type === 'down' && !e.ui && lay && lay.T && logoLv >= 1) {
            const T = lay.T;
            if (e.x >= T.lx && e.x < T.lx + T.lw && e.y >= T.ly - 4 && e.y < T.ly + T.lh) waveAt = V6.t;
          }
        },
        key(ev) {
          const a = document.activeElement;
          const k = slots.findIndex(s => s.btn === a);
          if (ev.key === 'Escape' && (seq || panelAt !== null) && topic) {
            if (seq) finishSeq();
            panelAt = null; panelTopic = null;
            V6.ui.panel.close();
            return true;
          }
          if (k >= 0 && /^Arrow(Up|Down|Left|Right)$/.test(ev.key)) {
            // the arrows move through the arrangement as it stands: the
            // nearest slot that way (up and down a column, across to the
            // other); at an edge the selection stays (Tab goes on in order)
            const dx = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
            const dy = ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowUp' ? -1 : 0;
            const a0 = slots[k];
            let j = -1, bestD = Infinity;
            slots.forEach((o, i) => {
              if (i === k || o.hidden) return;
              const ox = o.tx - a0.tx, oy = o.ty - a0.ty;
              const along = dx ? ox * dx : oy * dy, across = dx ? Math.abs(oy) : Math.abs(ox);
              if (along <= 4 || (dy && across > 4)) return;   // up and down stay in the column
              const dist = along + across * 2;
              if (dist < bestD) { bestD = dist; j = i; }
            });
            if (j >= 0) slots[j].btn.focus();
            return true;
          }
          return false;
        },
        resize() { layoutDirty = true; layoutSnap = true; },
        /* for checking: the set on stage and where it stands, the chosen layout and the timing of a frame */
        _set: () => ({ key: setKey, x: setAt ? Math.round(setAt.x) : 0, side: setAt ? setAt.side : 1, fy: cur ? Math.round(cur.fy) : 0 }),
        debug: () => ({ W, H, view, topic, ms: lay && lay.ms, overlap: lay && lay.overlap, fx: lay && lay.fx, fy: lay && lay.fy, kind: lay && lay.tp.kind, nL: lay && lay.tp.nL, gap: lay && lay.tp.gap, base: lay && lay.tp.base, G: lay && lay.tp.G, kL: lay && lay.tp.kL, kR: lay && lay.tp.kR,
          score: lay && Math.round(lay.score), T: lay && lay.T && { kind: lay.T.kind, lines: lay.T.lines, lx: lay.T.lx, ly: lay.T.ly, ix: lay.T.ix, iy: lay.T.iy, iw: lay.T.iw, ih: lay.T.ih, noBubble: lay.T.noBubble },
          slots: lay && lay.slots.map(o => [o.x, o.y, o.side]), huds: lay && lay.huds, L: { x: L.x, y: L.y, action: L.action, outfit: L.outfit, facing: L.facing } })
      };
      function touchSoft() { lastInput = clock; }
      return inst;
    }
  });

  const BOB = [0, -1, -1, 0, 0];          // the item lifts and settles (Slynyrd #24 item bob, 1 px)
  let REVEALED = false;                   // the slots' reveal flash plays once per session
})();
