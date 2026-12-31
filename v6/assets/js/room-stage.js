'use strict';
/* v6 · room-stage.js · the Music room: a concert stage at night. Owner: stage.
   Contract: v6/BUILD.md, "Round three", "The rooms" and "Round four", "The
   programme on the stage".

   THE ROOM. On the pond, Music walks Leonardo to the viola case; the push goes
   into the case on his back, and the stage in it is dark: everything four
   palette steps under its own colours and he only an ink shape. A beat
   after it has landed (K.beat) the spotlight strikes with
   'stage.spot.on', a step brighter for one frame: a beam from high up on the
   left, a stepped pool on the boards, dust drifting in it, and he is in it
   in Concert black (V6.leo outfit 'music', the visitor's body and hair), the
   viola on his left shoulder, the bow at the frog, a music stand beside him.
   The house, two steps down at the strike, comes up a step and then the
   other, the footlights along the lip come on from the spot outwards, he
   starts to play (the piece on the program, below, and the bed 'amb.stage'),
   and half a second after the light the topic panel opens (instance.ownsPanel;
   by a link, or from another room, at once)
   and the program card beside him.
   A click or Enter during the way in finishes it at once.
   Esc with nothing open goes back to the pond (V6.leave({ topic: null })),
   as does the panel's Close (main.js). Leaving plays 'stage.spot.off' and
   stops the piece over 0.6 s, and the push (fxOut) takes the stage back into
   the light on the case he carries. Motion off: the spot already on, the house
   up, him on the play still frame with two notes in the air (none while he
   waits or has finished), the panel and the card open at once.

   THE PROGRAM (round four, BUILD.md "Round four", "The programme on the
   stage"). The stage plays the two pieces of V6.sound.pieces() (sound.js,
   music.json), not the phrase of round three. Arriving asks for the one last
   chosen on this visit to the site (the module's `chosen`; Bach the first
   time) when the phrase used to start (K.play); the card's two buttons ask
   for theirs (ask, choose), turning sound on first if it is off. sound.js
   answers with 'sound:music' { name, phase } (ms.phase: wait, play, rest,
   done, off, stop, fail) and 'sound:note' { i, dur } for each bow stroke (a
   recording's midi is null; when it cannot play, the phrase does, phase
   'fail', and its notes count the same). What the bow does (bowMode):
     follow   each stroke turns it, down then up, as long as the stroke (K.bow);
              the Bach has 331 strokes, about 4 a second, so it turns once for
              every two, as slurred pairs (K.pair: a turn every sixteenth was a
              flicker at this size, looked at 24 November 2026). A note rises
              now and then (K.recGap for a recording).
     frog     still at the frog, nothing rising, his eyes up and blinking
              ('stage-rest'): the soloist rests while the orchestra plays (the
              Bruch's first 17 s, and 33 to 47 s), or the recording is getting
              ready (K.hold). He keeps the viola on his shoulder: leo.js draws
              the viola only there, so lowering the instrument for the opening
              would need a change in leo.js.
     down     the piece has ended ('done'): he lifts the bow off the strings
              and lets it hang by his leg, his eyes up ('stage-lift',
              'stage-bowdown'; bowDown draws that bow, since leo.js draws one
              only up from the hand), and nothing rises until one plays again.
     loop     sound off, the stand-in, or a file not ready within K.hold of the
              strike: the 'play' loop and a note every 1.8 to 2.6 s (the
              pond's rate), as in round three.
   Sound turned off ends the piece ('off'); turning it on again asks for it
   once more, from the start. Nothing needed from the stand-in (V6.sound.stub):
   no card, the loop.

   THE CARD (.stage-ui in this scene's layer, stage.css; SHELL in main.js keeps
   its keys from the scene, so Enter and Space press its buttons, and Esc, with
   the panel open, leaves as before). The heading, the pieces as buttons (the
   one on is aria-pressed, until it has ended or sound is off), the credit of
   its recording (recording, year, licence; the licence and the recording are
   links when the credit is 'required'), for the Bruch the line to the Carnegie
   entry, opened as the panel opens a row (V6.go({ entry }, { list })). Built
   when the pieces are known ('sound:ready'; never with the stand-in); it opens
   with the topic panel. Every credit is laid out to measure, so the window
   never grows as the piece changes. Its form and place (card.fit; five forms:
   full, titled, short, tight, fold: stage.css) are worked out from the free
   part of the stage:
     - a desktop: the top left, under the HUD, to the beam's left edge at its
       bottom row (needLeo), above the variations. If the light would cross it,
       he stands farther right, up to K.reach of the free width, and never
       moves once the light has struck (he keeps his place while it clears).
       A desktop window too narrow for both: 'tight' over the beam's top,
       above his head.
     - a phone: under the HUD, above his head (K.over) and over the valance and
       the top of the beam, left of the panel when that stands at the right (a
       phone on its side, a laptop at 200 % zoom). All the forms have the body size (12 px or more);
       'tight', where there is no room, is one row (the heading opens the
       credit); 'fold', in a window too short even for that (a small phone with
       its browser's bars on), is the heading alone, left of the light, and
       opens the pieces and the credit.
   The card's numbers are in card.fit and K; the test hooks are _card and _ms.

   COMPOSITION. Everything is laid out from V6.ui.safe() and
   V6.ui.panel.guess(): the stage's free part is left of the panel on a
   desktop and above the bottom sheet on a phone, and the spot, him and the
   music stand sit in it (he stands at 0.46 of the free width, or farther
   right for the card, the floor at 0.64 of the height or higher when the
   HUD or the sheet would cover his feet). The right curtain leg hangs at the
   free part's right edge; the stage runs on under the panel. Where the panel
   leaves under 150 px (a window about 768 px wide) the legs narrow and he
   stands in the middle, the whole pool and the stand beside the panel.
   Indoors: V6.sky is ignored.

   Where each choice comes from (looked at live on 22 November 2026, in a
   browser, enlarged and counted pixel by pixel; nothing copied, every
   shape here is drawn from scratch in V6.PAL):
   - The beam. Sazdx, "Isolation" (pixeljoint.com/pixelart/146698.htm,
     56 x 100): a spot hangs at the upper left and its cone falls on a
     seated figure; 6 px wide at the lamp, about 45 px at the floor over 66
     rows, its left edge dropping almost straight while the right edge
     spreads about 4 px every 5 rows; three tonal steps at each edge (1,
     1 to 2 and 1 to 2 px), flat inside. Ours: a 6 px lens under the
     valance (K.lens), the lamp up and to the left of the pool by 0.12 px a
     row of drop (K.tilt), the cone opening to the pool's width, two hard
     steps at each edge before the flat core.
     (Two more checked: big brother's "Rebuke", below, lights its set from
     the upper left; Eeyore, "Tulip Spotlight" (pixeljoint.com/pixelart/
     34138.htm, 128 x 128), draws its beams as flat single tones with hard
     edges, 30 px wide.)
     Sazdx, "Sunlit Sword in a cave" (pixeljoint.com/pixelart/135588.htm,
     70 x 70): a light shaft in an eight-colour plum-to-salmon ramp (close
     to ours), 7 px where it enters and 13 px lower down, stepping down its
     length through 6 tones in flat bands 3 to 13 rows tall, brightest
     where the light comes in. Ours: the core lifts what is behind it 4
     palette steps for the first fifth of the drop and 3 from there to the
     boards (K.cone), flat bands with a hard edge between, on a plum haze
     ramp (dark slate, then plum); over the boards it lifts them 2 steps at
     most, so it lands on the pool's rings. Light is never alpha: every
     pixel moves whole palette steps along its own ramp.
   - The pool. Weerdoh, "Lounge Singer" (pixeljoint.com/pixelart/
     123700.htm, 192 x 160): a singer on a dark wooden stage; the pool is
     4 steps up from the boards' dark, about 100 x 25 (4:1), 1.7 times her
     height; the rest of the stage and the piano stay in the dark. big
     brother, "Rebuke" (pixeljoint.com/pixelart/72823.htm, 256 x 156):
     players on a set in a spot, the floor pool in 5 steps with dithered
     joins, a halo on the back wall in 5 bands 4 to 14 px wide, the rest
     near black. Isolation's pool is 45 x 9 (5:1) around a figure about
     25 px tall. Ours: 4 rings (K.pool: radii 1, 0.76, 0.52, 0.3), 1.8
     times his 34 px across and 4.5:1, a 1 px checker at each ring's edge,
     on the wood ramp up to the pale plum at the centre.
   - The curtains. EarthBound's Topolla Theater (the 256 x 224 screenshot
     on wikibound.info/wiki/Runaway_Five): a night stage in navy and plum,
     its curtains in folds 8 px wide (2 lit, 1 dark, 1 lit, 1 dark, 1 lit,
     2 deep: a dotted velvet sheen) with a recessed fold after every 3 or 4.
     EarthBound's Chaos Theater (wikibound.info/wiki/Chaos_Theater, 256 x
     224): folds of 8 px lit and 8 px recessed. gawrone, "Fancy Theater
     Stage" (pixeljoint.com/pixelart/127116.htm, 157 x 82): side curtains
     24 px wide in 8 px folds; a valance of swags about 51 px wide dipping
     5 px. Dokitsu, "Curtains, 16px tiles" (pixeljoint.com/pixelart/
     130458.htm): drapes lit from the left, dark on the right of each fold.
     Ours: legs 12 % of the free width (18 to 34 px) in 8 px folds (a
     trough, a shade, three lit columns, two shade, a trough: lit on the
     left), every 4th fold recessed a step, the hem scalloped 1 px per fold;
     a valance of 50 px swags dipping 5 px with one lit fold and a lit hem;
     all in the wine of the palette (flameDeep, flame 0 and 1) over plum
     shadows. The black velvet behind him: a 2 px crest every 12 px, a step
     over the black, which the beam shows.
   - The house. EarthBound's Topolla Theater again: the house dark, its seat
     backs only rims, 18 px wide with 3 px armrests, 24 px apart, rows 16 px
     apart and each row half a seat over. StevenM, "Super Mario 3 Curtain
     Call" (pixeljoint.com/pixelart/159383.htm, 256 x 240): the audience's
     seat backs along the bottom edge in front of the stage, every 32 px,
     28 to 30 px wide, rounded on top. aturbidflow, "kubikaemi on stage"
     (pixeljoint.com/pixelart/92717.htm, 256 x 128): a stage seen from the
     floor, a plain lip band, a listener in the foreground as one flat
     shape. Ours: the nearest row 20 px wide every 24 px and 16 px from the
     next, each row behind half a seat over and a pixel smaller and closer
     (the house rises toward the stage; a tall phone gets more rows), each
     back a dark shape a step over the floor with a 1 px rim on top.
   - The footlights. EarthBound's Chaos Theater marquee: bulbs 10 px wide
     every 16 px. Ours: a hooded lamp every 16 px along the lip, centred on
     the spot, each throwing a 1-step fan of light back onto the boards.
   - The notes. EtNoir, "Underwater Concert" (pixeljoint.com/pixelart/
     62486.htm, 139 x 97): notes rising as glyphs, a quarter 4 x 8 with a
     1 px stem and a lit pixel on the head, a beamed pair 7 x 8, a flagged
     eighth 6 x 9. Ours: a quarter, an eighth and a beamed pair, 2 to 5 px
     wide before the ink outline, in the music violet with a lit pixel at
     the upper left, rising 18 px over 13 frames of 85 ms with a 1 px sway
     (hot.js's own notes rise 15 px in 13 x 80 ms).
   - The dust. REFERENCES.md, "Ambient life": a spotlight with 6 to 10
     motes at 2 to 4 px/s, brightening and dimming over 2 to 4 s (03 T24,
     Sword & Sworcery's shaft), which V6.fx.motes draws. d-p, "Forest
     clearing" (pixeljoint.com/pixelart/11944.htm, 240 x 140, animated):
     the specks in its light shafts change about 23 px a 100 ms frame,
     0.07 % of the picture. Ours: 7 motes, only inside the beam's core.
   - Light from the upper left on every sprite; the ink outline round the
     stand, the footlights, the notes and the inner edges of the curtains.
   The motion budget (REFERENCES.md: at most 1 % of pixels a frame): at
   rest only his bow arm, the dust and a note now and then move.

   PARTS (create(ctx) returns the instance)
     ownsPanel = true; cardList() = the Music entries in order;
     show(view, params, { enter, from }) starts the way in on arrival;
     hide() stops the music, plays 'stage.spot.off'; frame, key, pointer,
     resize as in BUILD.md. _st, _ms, _lo(), _leo, _card for tests.
   The picture is drawn once per layout (art) and kept in five buffers: the
   dark before the strike (four steps down), the spot over the house two
   steps down, one step down and up, and the strike (the light a step
   brighter); light lifts each pixel along its own V6.PAL ramp (the air in
   the beam on the haze ramp, the boards on the wood ramp), dark lowers it.
   A frame copies one buffer and draws the footlights, the dust, him, the
   notes and the shared particles over it (well under 1 ms). */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.scene) return;

  /* ------------------------------------------------------------ numbers */
  const K = {
    beat: 0.25,           // s of dark before the spot strikes (the brief), counted once no transition runs
    strike: 0.07,         // s the beam burns one step brighter as the lamp strikes
    house: [0.12, 0.34],  // s after the strike: the house comes up a step, then the second
    feet: 0.045,          // s between footlights coming on, from the spot outwards
    play: 0.6,            // s after arrival: the first stroke (the bow waits at the frog before it)
    panel: 0.65,          // s after arrival: the topic panel (the push took a second already)
    notes: [1.8, 2.6],    // s between notes on the timer (the pond's K.notes)
    firstNote: 0.35,      // s after the first stroke: the first note on the timer
    noteGap: 0.4,         // s at least between notes lifted by the phrase (calm: about one a beat)
    recGap: 0.85,         // s at least between notes lifted by a recording (calmer: its strokes come 2 to 4 a second)
    bowGap: 0.14,         // s at least between bow turns (faster notes share a stroke)
    pair: { bach: 2 },    // strokes to a bow turn, per piece (the Bach, looked at: a turn every sixteenth flickers)
    bow: [40, 70, 120, 200, 320, 480], // ms a frame of a stroke: the bow crosses in 4 frames, about the note's length
    sync: 5.5,            // s without a 'sound:note' before the timer takes over (the phrase rests 4.2 s between plays)
    hold: 1.4,            // s he waits at the frog while a recording gets ready (then the silent loop, as with sound off)
    lift: 0.12,           // s of the lift-off as he lowers the bow at the end
    bowTip: [5, 8],       // px: the lowered bow's tip from his hand (a bow as long as the playing one, tilted down)
    reach: 0.6,           // how far across the free width he may stand to leave the programme room (0.46 is his place)
    over: 3,              // px at least between the programme over his head (a phone) and his hair (5 left it out of
                          // the windows phones really have: 390 x 664, an iPhone with Safari's bars)
    lens: 6,              // px of beam at the lamp (Isolation: 6)
    tilt: 0.12,           // px the lamp sits left of the pool per row of drop (light from the upper left)
    cone: [[0.2, 4], [1, 3]], // the beam's core, top down: to this share of the drop, lift this many steps
                          // (Sunlit Sword: flat bands with hard edges, short and bright where the light comes in)
    pool: 1.8,            // the pool's width over his height (Lounge Singer 1.7, Isolation 1.8)
    poolRatio: 4.5,       // the pool's width over its height (Lounge Singer 4, Isolation 5)
    rings: [1, 0.76, 0.52, 0.3], // the pool's four steps (Lounge Singer: 4; Rebuke: 5)
    fold: 8,              // px a curtain fold (EarthBound, Fancy Theater)
    recess: 4,            // every 4th fold hangs a step back (EarthBound: after 3 or 4)
    legs: [0.12, 18, 34], // a curtain leg: share of the free width, least, most px (Fancy Theater: 24 of 157)
    tightLeg: 10,         // the least a leg narrows to where the panel leaves under 150 px (a window about 768 px wide)
    swag: 50, dip: 5,     // the valance's swags (Fancy Theater: about 51 px dipping 5)
    folds: 12,            // px between the black back curtain's folds
    lamp: 16,             // px between footlights (EarthBound's marquee bulbs)
    seat: [20, 24, 16],   // seat backs: width, pitch, rows apart (EarthBound 18 + 3 at 24, rows 16)
    seatRows: 24,         // at most, nearest first: the house fills whatever is under the stage
    motes: 7,             // dust in the beam (REFERENCES: 6 to 10)
    rise: [18, 13, 0.085] // a note: px risen, frames, s a frame
  };
  const HIM = 34;         // his height in art px (leo.js)
  const NARROW = '(max-width: 759px)';   // v6.css's phone rules
  const FIRST = 'bach';   // the first piece of the first visit; then the one last chosen (below)
  /* the line under the Bruch: his words (23 November 2026, BUILD.md), to the entry */
  const CARNEGIE = { piece: 'bruch', slug: 'carnegie-hall', text: 'I played this movement at Carnegie Hall' };
  const FAIL = 'A short phrase written for this site';   // when a recording cannot play, the phrase does (sound.js)
  const HEAD = 'Program';
  /* the piece chosen last during this visit to the site: kept while the page is,
     so a second time on the stage goes on with it (a reload starts with the first) */
  let chosen = FIRST;

  /* ------------------------------------------------------------ helpers */
  const PAL = V6.PAL, col = V6.col, bay = V6.bay, hash = V6.hash;
  const SL = PAL.slate, PL = PAL.plum, WD = PAL.wood, FL = PAL.flame, MU = PAL.topic.music;
  const INK = col(PAL.ink);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ------------------------------------------------------------ ramps
     Light and dark move a colour along its own ramp, a whole palette step
     at a time (REFERENCES: big areas change by one step; dither, never
     alpha). The ink of the outlines is never lifted, so no fill uses it. */
  const RAMP = {
    haze: [SL[0], PL[0], PL[1], PL[2], PL[3], PL[4], PL[5], PL[6], PAL.white], // the air in the beam
    wood: [PL[0], WD[0], WD[1], WD[2], WD[3], WD[4], PL[5], PL[6], PAL.white],  // the boards
    wine: [PL[0], PAL.flameDeep, FL[0], FL[1], FL[2], FL[3]],                    // the curtains
    slate: SL.slice(), plum: PL.slice(), music: MU.slice(),
    flame: [PAL.flameDeep].concat(FL)
  };
  /** colour -> [itself, 1 step up, 2 up ...] along the first ramp (in order) that holds it */
  function upMap(order) {
    const m = new Map();
    for (const k of order) {
      const r = RAMP[k].map(col);
      r.forEach((c, i) => {
        if (c === INK || m.has(c)) return;
        const a = [];
        for (let n = 0; n <= 8; n++) a.push(r[Math.min(r.length - 1, i + n)]);
        m.set(c, a);
      });
    }
    return m;
  }
  const UP_AIR = upMap(['haze', 'wine', 'slate', 'wood', 'plum', 'music', 'flame']);
  const UP_FLOOR = upMap(['wood', 'wine', 'slate', 'haze', 'plum', 'music', 'flame']);
  const DOWN = (function () {
    const m = new Map();
    for (const k of ['haze', 'wood', 'wine', 'slate', 'plum', 'music', 'flame']) {
      const r = RAMP[k].map(col);
      r.forEach((c, i) => { if (i > 0 && !m.has(c)) m.set(c, r[i - 1]); });
    }
    return m;
  })();
  const down = c => { const d = DOWN.get(c); return d === undefined ? c : d; };
  const downN = (c, n) => { for (let i = 0; i < n; i++) c = down(c); return c; };
  const lift = (map, c, n) => { if (n <= 0) return c; const a = map.get(c); return a ? a[Math.min(8, n)] : c; };

  /* ------------------------------------------------------------ sprites
     Drawn once, with the ink outline, light from the upper left. */
  let SPR = null;
  function sprites() {
    if (SPR) return SPR;
    const S = (rows, pal, o) => V6.sprite(rows, pal, o);
    /* the desk leans back from him, its score turned to him and to us: the
       pages with their staves (a line a step darker every other row) on a
       ledge, the rod, a collar, three feet */
    const stand = S([
      '..wppppppp',
      '..plllllpp',
      '.pppppppp.',
      '.plllllpp.',
      '.pppppppp.',
      'Mmmmmmmmd.',
      '....r.....',
      '....r.....',
      '....r.....',
      '....r.....',
      '....R.....',
      '....r.....',
      '....r.....',
      '....r.....',
      '....r.....',
      '....r.....',
      '...rRr....',
      '..r.r.r...',
      '.r..r..r..',
      'r...r...r.'
    ], { w: PAL.white, p: PL[6], l: PL[4], M: SL[4], m: SL[2], d: SL[1], r: SL[3], R: SL[5] }, { outline: INK });
    stand.ax = 5; stand.ay = stand.H - 1;
    const N = { n: MU[2], h: MU[3], d: MU[1] };
    const note = [
      S(['.n', '.n', '.n', 'hn', 'nd'], N, { outline: INK }),                               // a quarter
      S(['.nn.', '.n.n', '.n..', 'hn..', 'nd..'], N, { outline: INK }),                     // an eighth
      S(['.nnnn', '.n..n', '.n..n', 'hn.hn', 'nd.nd'], N, { outline: INK })                 // a beamed pair
    ];
    SPR = { stand, note };
    return SPR;
  }

  /* the bow turned with the music: a down-bow (the frog to the tip) and an
     up-bow, from leo.js's own 'play' frames (V6.leo._A.play: the bow at
     -3, -2, 0, 2, 3, 2, 0, -2 along its line), at the speeds in K.bow */
  let strokes = false;
  function defineStrokes() {
    if (strokes) return strokes === true;
    strokes = 'none';
    const lo = V6.leo, play = lo && lo._A && lo._A.play;
    if (!play || !lo.defineAction || !play.frames || play.frames.length < 8) return false;
    const f = play.frames, dn = [0, 1, 2, 3, 4], up = [4, 5, 6, 7, 0];
    K.bow.forEach((ms, k) => {
      lo.defineAction('stage-down-' + k, { loop: false, still: 2, frames: dn.map(i => Object.assign({}, f[i], { d: ms })) });
      lo.defineAction('stage-up-' + k, { loop: false, still: 2, frames: up.map(i => Object.assign({}, f[i], { d: ms })) });
    });
    /* the end: the bow lifts off the strings (one frame), then hangs from his
       hand by his leg, the viola still on his shoulder, his eyes up from the
       strings. leo.js always draws a bow up from the hand, so the hanging one
       is drawn by the room (bowDown); this pose has none. */
    const f0 = play.frames[0];
    /* at the frog while the soloist rests, or the recording gets ready: the
       bow held still on the strings, his eyes up, blinking (the first frame of
       'play', where the stroke starts) */
    lo.defineAction('stage-rest', { loop: true, still: 0, blink: true, frames: [Object.assign({}, f0, { d: 2000, ey: 'o' })] });
    lo.defineAction('stage-lift', { loop: false, then: 'stage-bowdown', still: 0, frames: [Object.assign({}, f0, { d: K.lift * 1000, an: [[1, 4], [-1, 8]] })] });
    lo.defineAction('stage-bowdown', { loop: true, still: 0, blink: true, frames: [Object.assign({}, f0, { d: 2000, an: [[0, 3], [1, 7]], ey: 'o', props: [{ id: 'viola' }] })] });
    strokes = true;
    return true;
  }
  const has = name => !!(V6.leo && V6.leo._A && V6.leo._A[name]);

  /* ------------------------------------------------------------ the scene */
  V6.scene('stage', {
    kind: 'room', topic: 'music', title: 'Stage', zoom: 1, fxIn: 'push', fxOut: 'push',
    create(ctx) { return create(ctx); }
  });

  function create(ctx) {
    const layer = ctx.layer;
    let W = V6.stage.W, H = V6.stage.H, Lo = null;
    let art = null, keep = null, lvl = null;   // keep: the frame under him, for his ink shape in the dark
    const C = { DK: null, S0: null, S1: null, S2: null, SX: null };
    const L = V6.leo.make({ outfit: 'music', surface: 'wood', x: 0, y: 0, facing: 1 });
    L.set('play');
    const st = {
      on: false,        // on screen
      spot: false,      // the spot has struck
      wait: 0,          // s of dark so far
      since: 0,         // s since the strike
      house: 0,         // 0: two steps down, 1: one, 2: up
      playing: false, panel: false, done: false,
      mode: null,       // how the bow goes now: 'loop' | 'follow' | 'frog' | 'down' (bowMode)
      noteT: 0,         // s to the next note on the timer
      lastNote: -1e9,   // ms (performance.now) of the last 'sound:note'
      lastBow: -1e9, lastRise: -1e9, bowDown: false, n: 0
    };
    /* the piece on the stage: name (music.json's), phase, the handle (stop).
       phases: idle | wait (asked, not yet started) | play | rest (the soloist
       waits) | done (played to its end) | off (cut by the sound key) | stop |
       fail (it could not play, so the phrase plays) */
    const ms = { name: null, phase: 'idle', handle: null, since: 0 };
    let bed = null;
    let sizedAt = -1e9;         // when the stage last changed size
    const motes = V6.fx && V6.fx.motes ? V6.fx.motes({ seed: 41, count: K.motes, x: 0, y: 0, w: 8, h: 8, cols: [PL[4], PL[5], PL[6]] }) : null;

    /* ---------------------------------------------------- layout */
    const narrow = () => !!(window.matchMedia && matchMedia(NARROW).matches);
    function lay(force) {
      W = V6.stage.W; H = V6.stage.H;
      const ui = V6.ui || {};
      const s = ui.safe ? ui.safe() : { top: 0, bottom: 0, right: 0 };
      const gp = ui.panel && ui.panel.guess ? ui.panel.guess('music') : s;
      const top = s.top | 0;
      let bot = H - (gp.bottom | 0);
      // the variations sheet, opened over the stage on a phone, is there for a moment: the stage waits under it
      if (Lo && Lo.W === W && Lo.H === H && st.on && narrow() && document.documentElement.classList.contains('vars-open')) bot = Lo.bot;
      const fw = clamp(W - Math.max(s.right | 0, gp.right | 0), Math.min(W, 84), W);
      const key = [W, H, top, bot, fw, V6.stage.px, V6.stage.T, card.el ? 1 : 0].join(',');
      if (Lo && Lo.key === key && !force) return;
      const was = Lo;
      if (!was || was.W !== W || was.H !== H) sizedAt = performance.now();   // a new size: he may stand anywhere
      const lo = { key, W, H, top, bot, fw };
      lo.free = clamp(W - Math.max(s.right | 0, gp.right | 0), 60, W);   // the width the panel really leaves (fw never goes under 84)
      lo.fy = clamp(Math.min(Math.round(H * 0.64), bot - 9), top + HIM + 26, H - 28);
      lo.backY = lo.fy - 15;                  // the black curtain's hem, the boards' far edge
      lo.lipY = lo.fy + 10;                   // the stage's front edge
      lo.apronY = lo.lipY + 9;                // the foot of the stage's front
      lo.cw = fw < 150 ? clamp(Math.round(fw * K.legs[0]), K.tightLeg, K.legs[1]) : clamp(Math.round(fw * K.legs[0]), K.legs[1], K.legs[2]);
      lo.legR = fw - lo.cw;
      /* where he may stand: the pool and the music stand clear of both legs; on a stage
         too narrow for that, in the middle of what there is, the pool between the legs */
      lo.lx0 = lo.cw + 30; lo.lx1 = lo.legR - 44;
      if (lo.lx1 < lo.lx0) lo.lx0 = lo.lx1 = Math.round((lo.cw + lo.legR) / 2) - 7;
      lo.prx = Math.round(HIM * K.pool / 2);
      lo.pry = Math.max(4, Math.round(lo.prx / K.poolRatio));
      lo.poolY = lo.fy - 1;
      lo.vd = Math.max(10, top - 4);          // the valance hangs to just under the HUD
      lo.y0 = lo.vd + 1;                      // the beam leaves the lamp here
      /* the programme card: its place and its form (it may ask him to stand a
         little farther right, so the beam clears it) */
      const def = clamp(Math.round(fw * 0.46), lo.lx0, lo.lx1);
      // in view, and the window the same size (not just resized): he keeps his place while the programme fits there
      const still = was && was.W === W && was.H === H && st.on && st.spot && performance.now() - sizedAt > 600 ? was.leoX : null;
      const c = card.el ? card.fit(lo, def, still) : null;
      const need = c ? c.need : 0;
      lo.leoX = clamp(still !== null && still >= need ? still : Math.max(def, need), lo.lx0, lo.lx1);
      card.place(c, lo);
      lo.standX = lo.leoX + 21;
      lo.poolX = lo.leoX + 6;
      lo.lampX = lo.poolX - Math.round((lo.fy - lo.y0) * K.tilt);
      /* footlights every K.lamp px, one under the spot */
      lo.feet = [];
      for (let x = lo.poolX - K.lamp * Math.floor((lo.poolX - 4) / K.lamp); x <= W - 4; x += K.lamp) {
        lo.feet.push({ x, order: Math.round(Math.abs(x - lo.poolX) / K.lamp) });
      }
      Lo = lo;
      if (motes) {
        const cx0 = lo.lampX - (K.lens >> 1) - 2, cx1 = lo.poolX + lo.prx + 2;
        motes.set({ x: cx0, y: lo.y0 + 4, w: cx1 - cx0, h: Math.max(8, lo.poolY - lo.pry - lo.y0 - 6), inside: (x, y) => coneCore(x, y) });
      }
      build();
      if (st.on) { L.x = lo.leoX; L.y = lo.fy; }
    }

    /* ------------------------------------------------ the programme card
       HTML in this scene's layer (.stage-ui: main.js keeps its keys from the
       scene, so Enter and Space stay the buttons' and Esc still closes the
       panel and leaves; stage.css). The two pieces of V6.sound.pieces() as
       buttons (the one on is pressed), the credit of its recording under
       them, and for the Bruch a line to the Carnegie entry. Built once the
       pieces are known ('sound:ready'), never while sound.js is the stand-in;
       it opens with the topic panel (K.panel) and closes with the stage.
       Its form (five, richest first) and its place come from fit(): the free
       part's top left on a desktop, under the HUD on a phone; clear of the
       beam, the pool, him, the stand, the panel and the variations. */
    const card = (() => {
      const doc = document;
      const FORMS = ['full', 'titled', 'short', 'tight'];      // and 'fold', tight with its pieces folded too (a short phone)
      const MIN = { full: 128, titled: 112, short: 96 };       // widths tried, font px: the window's edge to edge
      const MAX = { full: 200, titled: 190, short: 150 };
      const PREF = { full: 168, titled: 152, short: 124 };     // as wide as is comfortable, when nothing asks for less
      const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
      const sr = text => el('span', 'sr-only', text);
      let sec = null, box = null, hb = null, crEl = null, pieces = [], sig = '', form = null, fitted = null, shown = false;
      const buttons = {}, credits = {}, cache = new Map();

      /** music.json's pieces, as sound.js gives them, tidied (name, title, short, recording, year, licence, credit, urls) */
      function read() {
        const S = V6.sound;
        if (!S || S.stub || typeof S.pieces !== 'function') return [];
        let list = [];
        try { list = S.pieces() || []; } catch (e) { console.error(e); return []; }
        const url = u => (typeof u === 'string' && /^https?:\/\//i.test(u) ? u : '');
        const nob = t => String(t).replace(/\bNo\. (?=\d)/g, 'No.\u00a0');      // "No. 1" stays together, at any width
        return list.map((p, i) => ({
          name: String(p.name || p.id || p.key || [FIRST, CARNEGIE.piece][i] || 'piece-' + i),
          title: nob(p.title || p.short || ''), short: nob(p.short || p.title || ''),
          recording: p.recording ? String(p.recording) : '', year: p.year ? String(p.year) : '',
          licence: p.licence ? String(p.licence) : '', licenceUrl: url(p.licenceUrl), source: url(p.source),
          required: p.credit === 'required'
        })).filter(p => p.title);
      }
      /** a link to another site, as the entry page's (page.js): a new tab, said to a screen reader */
      function out(href, text) {
        const a = el('a', 'stage-a stage-a--out', text);
        a.href = href; a.target = '_blank'; a.rel = 'noopener';
        a.appendChild(sr(', opens in a new tab'));
        return a;
      }
      function build() {
        const list = read();
        const s = JSON.stringify(list);
        if (!list.length) {                                   // no pieces (yet, or never): no card
          if (!sec) return false;
          sec.remove(); sec = null; pieces = []; sig = ''; form = null; fitted = null;
          return true;
        }
        if (sec && s === sig) return false;
        sig = s; pieces = list;
        if (sec) sec.remove();
        Object.keys(buttons).forEach(k => delete buttons[k]);
        Object.keys(credits).forEach(k => delete credits[k]);
        cache.clear(); form = null; fitted = null;
        sec = el('section', 'stage-ui');
        sec.hidden = true;
        const mu = PAL.topic.music;
        mu.forEach((c, k) => sec.style.setProperty('--m' + k, c));
        box = el('div', 'stage-card');
        box.append(el('div', 'stage-card-f frame'));
        const inner = el('div', 'stage-card-in');
        const h = el('h2', 'stage-h');
        h.id = 'stage-prog-h';
        hb = el('button', 'stage-hb', HEAD);
        hb.type = 'button';
        hb.setAttribute('aria-expanded', 'false');
        hb.setAttribute('aria-controls', 'stage-credit');
        hb.addEventListener('click', () => openCredit(hb.getAttribute('aria-expanded') !== 'true'));
        h.append(el('span', 'stage-ht', HEAD), hb);
        sec.setAttribute('aria-labelledby', 'stage-prog-h');
        const ul = el('ul', 'stage-pieces');
        ul.setAttribute('role', 'list');
        pieces.forEach(p => {
          const li = el('li', 'stage-li'), b = el('button', 'stage-piece mk');
          b.type = 'button';
          b.dataset.piece = p.name;
          b.setAttribute('aria-pressed', 'false');
          b.append(el('span', 'stage-pt', p.title));
          if (p.recording) { const r = el('span', 'stage-pr'); r.append(sr(', '), doc.createTextNode(p.recording)); b.append(r); }
          const ps = el('span', 'stage-ps', p.short);
          ps.setAttribute('aria-hidden', 'true');       // the title and the recording are the name, whole
          b.append(ps);
          b.addEventListener('click', () => choose(p.name));
          li.appendChild(b); ul.appendChild(li);
          buttons[p.name] = b;
        });
        const cr = crEl = el('div', 'stage-credit');
        cr.id = 'stage-credit';
        cr.addEventListener('scroll', more, { passive: true });
        pieces.forEach(p => {
          const d = el('div', 'stage-cr');
          d.dataset.piece = p.name;
          d.append(el('p', 'stage-cr-t', p.title));
          const rec = p.recording + (p.recording && p.year ? ', ' : '') + p.year;
          if (rec) {
            const r = el('p', 'stage-cr-r');
            if (p.required && p.source) r.append(out(p.source, rec));
            else { if (p.recording) r.append(el('span', 'stage-cr-w', p.recording + (p.year ? ', ' : ''))); if (p.year) r.append(p.year); }   // the full program has the player in the row above: only the year here (stage.css)
            d.append(r);
          }
          if (p.licence) { const l = el('p', 'stage-cr-l'); l.append(p.required && p.licenceUrl ? out(p.licenceUrl, p.licence) : doc.createTextNode(p.licence)); d.append(l); }
          const cl = p.name === CARNEGIE.piece ? carnegie() : null;
          if (cl) d.append(cl);
          cr.append(d);
          credits[p.name] = d;
        });
        const f = el('div', 'stage-cr');
        f.dataset.piece = ':fail';
        f.append(el('p', 'stage-cr-r', FAIL));
        cr.append(f);
        credits[':fail'] = f;
        inner.append(h, ul, cr);
        box.append(inner);
        sec.append(box);
        sec.addEventListener('keydown', ev => {
          if (ev.key === 'Escape' && isOpen()) { ev.preventDefault(); ev.stopPropagation(); openCredit(false); hb.focus(); }   // first close the credit
        });
        /* a press on the card is the card's own: the stage would fold the open
           credit (pointer, below), so it could be neither scrolled nor read, and
           the egg would count it as a click on him behind it */
        sec.addEventListener('pointerdown', ev => ev.stopPropagation());
        layer.appendChild(sec);
        sync();
        return true;
      }
      /** to the Carnegie entry, as the panel opens its rows (V6.go; a real link, so a new tab works too) */
      function carnegie() {
        const D = V6.data, e = D && D.entries ? D.entries.find(x => x.slug === CARNEGIE.slug) : null;
        if (!e) return null;
        const p = el('p', 'stage-cr-c'), a = el('a', 'stage-a', CARNEGIE.text);
        a.href = '#topics/music:' + CARNEGIE.slug;
        a.addEventListener('click', ev => {
          if (ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
          ev.preventDefault();
          V6.go({ entry: e.i }, { list: D.byTopic('music').map(x => x.i) });
        });
        p.append(a);
        return p;
      }
      /** open or close the credit of the 'tight' form (and the pieces of 'fold') */
      function isOpen() { return !!sec && sec.classList.contains('is-open'); }
      function openCredit(on) {
        if (!sec) return;
        sec.classList.toggle('is-open', !!on);
        hb.setAttribute('aria-expanded', String(!!on));
        if (crEl) { if (!on) crEl.scrollTop = 0; more(); }
      }
      /** the open credit is taller than the room for it: it scrolls, its bottom
          edge marked, and it takes the keyboard's focus (a region to scroll) */
      function more() {
        if (!sec || !crEl) return;
        const over = isOpen() && crEl.scrollHeight > crEl.clientHeight + 1;
        sec.classList.toggle('is-more', over && crEl.scrollTop + crEl.clientHeight < crEl.scrollHeight - 2);
        if (over) { crEl.tabIndex = 0; crEl.setAttribute('role', 'region'); crEl.setAttribute('aria-labelledby', 'stage-prog-h'); }
        else { crEl.removeAttribute('tabindex'); crEl.removeAttribute('role'); crEl.removeAttribute('aria-labelledby'); }
      }
      /** the form's class, nothing else (measuring borrows the window) */
      function dress(f) {
        FORMS.forEach(k => sec.classList.toggle('stage-ui--' + k, k === f || (f === 'fold' && k === 'tight')));
        sec.classList.toggle('stage-ui--fold', f === 'fold');
        form = f;
      }
      function setForm(f) {
        if (f === form) return;
        if (form === 'tight' || form === 'fold') openCredit(false);
        dress(f);
      }

      /* ------------------------------------------------------ measuring
         The window's size with each form and width (whole font pixels), every
         credit laid out at once so the tallest decides; kept per stage size. */
      function measure(f, wf) {
        const key = f + ':' + wf + ':' + V6.stage.T;
        let m = cache.get(key);
        if (m) return m;
        if (!sec || layer.hidden) return null;
        const was = form, hid = sec.hidden, vis = sec.style.visibility, left = sec.style.left, width = box.style.width, open = isOpen();
        const maxw = sec.style.getPropertyValue('--maxw');
        dress(f);
        sec.classList.remove('is-open');
        sec.hidden = false; sec.style.visibility = 'hidden'; sec.style.left = '0px';
        sec.style.setProperty('--maxw', 'none');
        sec.classList.add('stage-ui--measure');
        box.style.width = wf ? wf * V6.stage.T + 'px' : 'max-content';
        const r = box.getBoundingClientRect();
        m = { w: Math.ceil(r.width), h: Math.ceil(r.height) };
        sec.classList.remove('stage-ui--measure');
        sec.hidden = hid; sec.style.visibility = vis; sec.style.left = left; box.style.width = width;
        if (maxw) sec.style.setProperty('--maxw', maxw); else sec.style.removeProperty('--maxw');
        if (open) sec.classList.add('is-open');
        if (was) dress(was); else form = null;
        if (!m.w || !m.h) return null;                        // not laid out (a hidden ancestor): ask again later
        cache.set(key, m);
        return m;
      }
      /** the font has loaded, or the stage has changed size: measure again */
      function remeasure() { cache.clear(); }
      const up = (v, T) => Math.ceil(v / T) * T;

      /** the least leoX (art px) at which the beam and the pool clear a card
          whose right edge and bottom are these (CSS px, the top left its place) */
      function needLeo(lo, right, bottom) {
        const px = V6.stage.px, r = Math.ceil(right / px) + 2, yb = Math.ceil(bottom / px) + 1;
        if (yb <= lo.y0) return 0;
        const dist = lo.fy - lo.y0;
        let off;                                                // the edge of the light, from leoX
        if (yb < lo.poolY - lo.pry - 1) {
          const u = (yb - lo.y0) / dist;
          off = 6 - (lerp(dist * K.tilt + K.lens / 2, lo.prx, u));
        } else off = 6 - lo.prx - 2;                            // down to the pool: its own edge
        return Math.ceil(r - off);                              // he stands on whole pixels, and the light with him
      }
      /** the form and place that fit the free part, or null (no room) */
      function fit(lo, def, still) {
        if (!sec || !pieces.length || layer.hidden) return null;
        const caps = still !== null ? [still, null] : [null];
        for (const cap of caps) {
          const c = narrow() ? fitNarrow(lo) : fitWide(lo, def, cap);
          if (c) return c;
        }
        return narrow() ? null : fitOver(lo);                 // a window too narrow for both: over the beam's top
      }
      function fitWide(lo, def, cap) {
        const px = V6.stage.px, T = V6.stage.T, dpr = V6.stage.dpr;
        const snap = v => Math.round(v * dpr) / dpr;
        const x = snap(8 * T), y = snap(Math.max(44 * T, up(lo.top * px + 4 * T, T)));
        const yMax = lo.bot * px - 4 * T;                         // over the variations (or the foot of the screen)
        const wide = Math.floor((lo.free * px - x - 8 * T) / T);  // never into the panel
        const limit = cap !== null ? cap : Math.max(def, Math.min(Math.round(lo.free * K.reach), lo.free - 44, lo.lx1));
        for (const f of FORMS) {
          if (f === 'tight') {
            const m = measure('tight', 0);
            if (!m || y + m.h > yMax || x + m.w > lo.free * px - 2 * T) continue;
            const need = needLeo(lo, x + m.w, y + m.h);
            if (need <= limit) return { f, x, y, w: m.w, h: m.h, wf: 0, need };
            continue;
          }
          let best = null;
          for (let wf = MIN[f]; wf <= Math.min(MAX[f], wide); wf += 4) {
            const m = measure(f, wf);
            if (!m) return null;
            if (y + m.h > yMax) continue;
            const need = needLeo(lo, x + wf * T, y + m.h);
            if (need > limit) continue;
            const score = Math.max(0, need - def) * 1e4 - Math.min(wf, PREF[f]);   // leave him where he is; then wide enough to read
            if (!best || score < best.score) best = { f, x, y, w: wf * T, h: m.h, wf, need, score };
          }
          if (best) return best;
        }
        return null;
      }
      /** the width a phone's card may use, CSS px: the window, or what the panel
          leaves when it stands at the right (a phone on its side, a laptop at 200 %) */
      function roomW(lo) {
        const vw = doc.documentElement.clientWidth || innerWidth;
        return lo.free < W ? Math.min(vw, Math.floor(lo.free * V6.stage.px) + 8) : vw;
      }
      /* a phone: the top of the stage, over the valance and the top of the beam,
         above his head; the richest form that fits, 'tight' at the least; where
         even that would touch his hair, 'fold' left of the light (he may stand a
         little farther right for it), above the sheet */
      function fitNarrow(lo) {
        const px = V6.stage.px, T = V6.stage.T, dpr = V6.stage.dpr;
        const snap = v => Math.round(v * dpr) / dpr;
        const vw = roomW(lo);
        const x = snap(16), y = snap(up(lo.top * px + 2 * T, T));
        const foot = lo.bot * px - 4 * T;                     // over the sheet, always
        const maxB = Math.min((lo.fy - HIM - K.over) * px, foot);
        for (const f of FORMS) {
          const wf = f === 'tight' ? 0 : Math.floor(Math.min(vw - 32, MAX[f] * T) / T);
          const m = measure(f, wf);
          if (!m || y + m.h > maxB || (f === 'tight' && x + m.w > vw - 16)) continue;
          return { f, x, y, w: wf ? wf * T : m.w, h: m.h, wf, need: 0 };
        }
        const m = measure('fold', 0);
        if (!m || y + m.h > foot) return null;
        const need = needLeo(lo, x + m.w, y + m.h);
        return need <= lo.lx1 ? { f: 'fold', x, y, w: m.w, h: m.h, wf: 0, need } : null;
      }
      /* a desktop window so narrow that nothing clears him (the free part less
         than a card and a half): the tight form at the top left, over the valance
         and the top of the beam, above his head */
      function fitOver(lo) {
        const px = V6.stage.px, T = V6.stage.T, dpr = V6.stage.dpr;
        const snap = v => Math.round(v * dpr) / dpr;
        const x = snap(8 * T), y = snap(Math.max(44 * T, up(lo.top * px + 4 * T, T)));
        const m = measure('tight', 0);
        if (!m || y + m.h > (lo.fy - HIM - 5) * px || x + m.w > lo.free * px - 2 * T) return null;
        return { f: 'tight', x, y, w: m.w, h: m.h, wf: 0, need: 0 };
      }
      /** put the window there (c: fit's answer) */
      function place(c, lo) {
        if (!sec) return;
        fitted = c;
        if (!c) { sec.hidden = true; return; }
        setForm(c.f);
        box.style.width = c.wf ? c.w + 'px' : 'max-content';
        sec.style.left = c.x + 'px';
        sec.style.top = c.y + 'px';
        // the tight form's credit opens down over the stage, as far as the sheet or the foot of the screen,
        // and the window grows no wider than the free part
        sec.style.setProperty('--maxw', Math.floor((narrow() ? roomW(lo) - 16 : lo.free * V6.stage.px - 2 * V6.stage.T) - c.x) + 'px');
        sec.style.setProperty('--room', Math.max(6 * V6.stage.T, Math.floor(lo.bot * V6.stage.px - 2 * V6.stage.T - c.y - c.h)) + 'px');
        sec.hidden = !shown;
        more();
      }

      /* ----------------------------------------------------------- state */
      /** the piece on the programme now (chosen, or the first) */
      const cur = () => (pieces.some(p => p.name === chosen) ? chosen : pieces.length ? pieces[0].name : chosen);
      function sync() {
        if (!sec) return;
        const c = cur(), on = live() && ms.phase !== 'done';   // sound off: nothing plays, so nothing is marked (a button turns it on)
        pieces.forEach(p => buttons[p.name].setAttribute('aria-pressed', String(on && p.name === c)));
        const which = ms.phase === 'fail' ? ':fail' : c;
        Object.keys(credits).forEach(k => credits[k].classList.toggle('is-on', k === which));
        more();
      }
      function show() {
        shown = true;
        if (!sec || !fitted) return;
        sec.hidden = false;
        sec.classList.remove('pop'); void sec.offsetWidth; sec.classList.add('pop');
      }
      /** away; stay: as it stands, for the way out (main.js takes the layer along) */
      function hide(stay) {
        shown = false;
        if (!sec) return;
        if (!stay) sec.hidden = true;
        openCredit(false);
      }
      return {
        get el() { return sec; }, get form() { return form; }, get shown() { return shown; },
        build, fit, place, sync, show, hide, isOpen, openCredit, remeasure,
        /** the pieces, and the fit, for tests and the stage's own use */
        pieces: () => pieces,
        fitted: () => fitted
      };
    })();
    /** (re)build the card when the pieces become known; lay it out on a stage that is up */
    function refreshCard() {
      if (!card.build()) return;
      if (!layer.hidden && Lo) { lay(true); if (st.panel) card.show(); }
    }
    V6.on('sound:ready', refreshCard);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (card.el && !layer.hidden && Lo) { card.remeasure(); lay(true); } });

    /* the beam's edges at row y (floats; null outside its rows) */
    function coneAt(y) {
      const lo = Lo;
      if (y < lo.y0 || y >= lo.fy) return null;
      const u = (y - lo.y0) / (lo.fy - lo.y0);
      const half = K.lens / 2;
      return { u, l: lerp(lo.lampX - half, lo.poolX - lo.prx, u), r: lerp(lo.lampX + half, lo.poolX + lo.prx, u) };
    }
    /* the motes show only in the beam's flat core, over the pool's far edge */
    function coneCore(x, y) {
      const c = coneAt(y);
      if (!c || y > Lo.poolY - Lo.pry - 2) return false;
      return x + 0.5 - c.l >= 3 && c.r - (x + 0.5) >= 3;
    }

    /* ---------------------------------------------------- the picture */
    function build() {
      const n = W * H;
      if (!art || art.W !== W || art.H !== H) {
        art = new V6.Surface(W, H);
        keep = new Uint32Array(n);
        lvl = new Uint8Array(n);
        for (const k in C) C[k] = new Uint32Array(n);
      }
      drawArt(art);
      light();
      derive();
    }

    function drawArt(g) {
      const lo = Lo;
      g.clear(SL[0]);
      backCurtain(g, lo);
      boards(g, lo);
      apron(g, lo);
      house(g, lo);
      g.spr(sprites().stand, lo.standX, lo.fy - 2);
      leg(g, lo, 0, lo.cw, 1);
      leg(g, lo, lo.legR, lo.cw, -1);
      valance(g, lo);
    }

    /* the black velvet across the back: a 2 px crest every K.folds px, a
       step over the black; the beam shows them */
    function backCurtain(g, lo) {
      const a = col(PL[0]);
      for (let x = 0; x < W; x++) {
        const u = ((x - lo.poolX) % K.folds + K.folds) % K.folds;
        if (u < 2) g.vl(x, 0, lo.backY, a);                  // each fold's crest, 2 px
      }
    }

    /* the boards: rows parallel to the lip, wider toward us (2 to 5 px),
       each with a seam, a lit top edge and staggered butt joints; the two
       farthest rows a step darker */
    function boards(g, lo) {
      const seam = col(WD[0]), body = col(WD[1]), edge = col(WD[2]), far = col(WD[0]), farSeam = col(PL[0]);
      let y = lo.backY, r = 0;
      const H2 = [2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6];
      while (y < lo.lipY) {
        const h = Math.min(H2[Math.min(r, H2.length - 1)], lo.lipY - y);
        const isFar = r < 2;
        const len = 26 + Math.floor(hash(r, 2, 7) * 14), off = Math.floor(hash(r, 1, 7) * len);
        for (let j = 0; j < h; j++) {
          const yy = y + j;
          const c = j === 0 ? (isFar ? farSeam : seam) : (isFar ? far : (j === 1 && h >= 3 ? edge : body));
          g.hl(0, yy, W, c);
          if (j > 0) for (let x = (len - off % len) % len; x < W; x += len) g.p(x, yy, isFar ? farSeam : seam);
        }
        y += h; r++;
      }
    }

    /* the lip (the boards' front edge catching the light), the stage's
       painted front under it, the house floor */
    function apron(g, lo) {
      g.hl(0, lo.lipY, W, col(WD[2]));
      g.hl(0, lo.lipY + 1, W, col(WD[0]));
      g.r(0, lo.lipY + 2, W, lo.apronY - lo.lipY - 2, col(PL[0]));
      for (let x = (lo.poolX % 7 + 7) % 7; x < W; x += 7) g.vl(x, lo.lipY + 2, lo.apronY - lo.lipY - 2, col(SL[0]));
      g.r(0, lo.apronY, W, H - lo.apronY, col(SL[0]));
    }

    /* the seats: the nearest row along the bottom edge, each row behind it
       half a seat over, a little smaller and closer to the one in front (the
       house rises away from us toward the stage); a seat back is a dark shape
       a step over the floor, its top corners rounded, a 1 px rim along the
       top where the stage's light catches it, low armrests between */
    function house(g, lo) {
      const body = col(PL[0]), rimNear = col(PL[1]), rimFar = col(PL[2]), arm = col(PL[0]);
      let [sw, pitch, gap] = K.seat, h = 13, top = H - 12;
      const rows = [];
      for (let k = 0; k < K.seatRows && top > lo.apronY + 3; k++) {
        rows.push({ top, sw, pitch, h });
        gap = Math.max(7, gap - 1.2); sw = Math.max(12, sw - 1); pitch = Math.max(15, pitch - 1); h = Math.max(6, h - 1);
        top -= Math.round(gap);
      }
      for (let k = rows.length - 1; k >= 0; k--) {           // farthest first, the nearer rows over them
        const r = rows[k], rim = k >= rows.length - 2 && rows.length > 2 ? rimFar : rimNear;
        const x0 = ((lo.poolX + (k & 1) * (r.pitch >> 1)) % r.pitch) - r.pitch;
        for (let x = x0; x < W; x += r.pitch) {
          g.r(x + 1, r.top, r.sw - 2, 1, rim);                   // the rim along the top
          g.p(x, r.top + 1, rim); g.p(x + r.sw - 1, r.top + 1, rim); // its rounded corners
          g.r(x + 1, r.top + 1, r.sw - 2, r.h, body);
          g.r(x, r.top + 2, 1, r.h - 1, rim);                    // lit on its left
          g.r(x + r.sw - 1, r.top + 2, 1, r.h - 1, body);
          g.r(x + r.sw, r.top + r.h - 3, r.pitch - r.sw, 4, arm); // the armrest between two backs
        }
      }
    }

    /* a curtain leg: K.fold px folds lit on their left (light from the upper
       left), every K.recess-th fold a step back, the hem scalloped a pixel
       per fold, the edge toward the stage outlined in ink */
    function leg(g, lo, x0, w, side) {
      const D = col(PL[0]), S = col(PAL.flameDeep), Lc = col(FL[0]);
      const pat = [D, S, Lc, Lc, Lc, S, S, D];               // a fold, lit on its left
      const hem = lo.lipY - 1;
      for (let i = 0; i < w; i++) {
        const x = x0 + i;
        // folds counted from the edge toward the stage, so that edge is a whole fold
        const fromIn = side > 0 ? w - 1 - i : i;
        const u = side > 0 ? K.fold - 1 - (fromIn % K.fold) : fromIn % K.fold, f = Math.floor(fromIn / K.fold);
        const recessed = f % K.recess === K.recess - 1;
        const bottom = hem - (u === 0 || u === K.fold - 1 ? 1 : 0);
        let c = pat[u];
        if (recessed) c = down(c);
        g.vl(x, 0, bottom + 1, c);
        g.p(x, bottom + 1, INK);                              // where the hem meets the boards
      }
      const edge = side > 0 ? x0 + w : x0 - 1;               // the outline on the stage side
      g.vl(edge, 0, hem + 1, INK);
    }

    /* the valance across the top: swags K.swag px wide dipping K.dip px, one
       fold lit along each, a lit hem and the ink outline under it */
    function valance(g, lo) {
      const base = col(PAL.flameDeep), litc = col(FL[0]), deep = col(PL[0]), trim = col(FL[1]);
      const bot = lo.vd - 1, hi = bot - K.dip;
      for (let x = 0; x < W; x++) {
        const ph = (((x - lo.poolX + (K.swag >> 1)) % K.swag) + K.swag) % K.swag / K.swag;
        const e = hi + Math.round(K.dip * Math.sin(Math.PI * ph));
        g.vl(x, 0, e + 1, base);
        g.vl(x, 0, Math.min(2, e + 1), deep);                // the pelmet's shadow along the top
        if (e - 3 >= 2) g.p(x, e - 3, litc);                  // a fold catching the light
        g.p(x, e, trim);                                      // the lit hem
        g.p(x, e + 1, INK);
      }
    }

    /* the light: a level per pixel from the beam and the pool */
    function light() {
      const lo = Lo;
      lvl.fill(0);
      const put = (x, y, v) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; if (v > lvl[i]) lvl[i] = v; };
      /* the beam: flat bands down its length, two hard steps at each edge */
      for (let y = Math.max(0, lo.y0); y < lo.fy; y++) {
        const c = coneAt(y);
        if (!c) continue;
        let base = K.cone[K.cone.length - 1][1];
        for (const b of K.cone) if (c.u < b[0]) { base = b[1]; break; }
        for (let x = Math.floor(c.l) - 1; x <= Math.ceil(c.r) + 1; x++) {
          const d = Math.min(x + 0.5 - c.l, c.r - (x + 0.5));
          if (d < -0.5) continue;
          let lv = Math.max(0, base - (d < 0.5 ? 2 : d < 2 ? 1 : 0));
          if (y >= lo.backY) lv = Math.min(lv, 2);             // over the boards: the haze meeting the pool
          put(x, y, lv);
        }
      }
      /* the pool: four rings with a 1 px checker at each edge */
      const rx = lo.prx, ry = lo.pry, cx = lo.poolX, cy = lo.poolY;
      for (let y = cy - ry - 1; y <= cy + ry + 1; y++) {
        if (y < lo.backY || y >= lo.lipY) continue;
        for (let x = cx - rx - 2; x <= cx + rx + 2; x++) {
          const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, r = Math.sqrt(dx * dx + dy * dy);
          let lv = 0;
          for (let k = 0; k < K.rings.length; k++) if (r < K.rings[k]) lv = k + 1;
          if (lv < K.rings.length && r < K.rings[lv] + 1.2 / rx && ((x + y) & 1)) lv++;
          if (lv) put(x, y, lv);
        }
      }
    }

    /* the buffers: the dark before the strike (four steps down), then the
       spot over the house two steps down, one step down and up, and the
       strike (the beam a step brighter, the house two down) */
    function derive() {
      const A = art.buf, n = W * H, back = Lo.backY;
      for (let i = 0; i < n; i++) {
        const c = A[i], d1 = down(c), d2 = down(d1), lv = lvl[i];
        C.DK[i] = down(down(d2));
        if (!lv) { C.S0[i] = c; C.S1[i] = d1; C.S2[i] = d2; C.SX[i] = d2; continue; }
        const map = ((i / W) | 0) < back ? UP_AIR : UP_FLOOR;
        const lit = lift(map, c, lv);
        C.S0[i] = lit; C.S1[i] = lit; C.S2[i] = lit;
        C.SX[i] = lift(map, c, lv + 1);
      }
      /* the score: the sprite's paper is the lit one already (a step more and its
         staves would go white with the page) */
      const s = sprites().stand, x0 = Lo.standX - s.ax, y0 = Lo.fy - 2 - s.ay, paper = [PAL.white, PL[6], PL[4]].map(col);
      for (let y = 0; y < 7; y++) for (let x = 0; x < s.W; x++) {
        const c = s.buf[y * s.W + x], X = x0 + x, Y = y0 + y;
        if (paper.indexOf(c) < 0 || X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const i = Y * W + X;
        C.S0[i] = C.S1[i] = C.S2[i] = C.SX[i] = c;
      }
    }

    /* ---------------------------------------------------- per frame */
    function lampOn(f) { return st.spot && (st.done || st.since >= K.house[0] + f.order * K.feet); }
    function footlights(g) {
      const lo = Lo, y = lo.lipY, dn = !st.spot ? 4 : 2 - st.house;
      const rim = downN(col(SL[3]), dn), rim2 = downN(col(SL[2]), dn), face = downN(col(SL[1]), dn);
      const offA = downN(col(WD[1]), dn), offB = downN(col(WD[2]), dn), ink = downN(INK, dn);
      const onA = col(FL[3]), onB = col(FL[4]);
      for (const f of lo.feet) {
        const x = f.x, on = lampOn(f);
        if (on) {               // a fan of light thrown back onto the boards
          glow(g, x - 2, y - 4, 5, 1);
          glow(g, x - 3, y - 5, 7, 2);
          glow(g, x - 3, y - 6, 7, 3);
        }
        /* the bulb over the hood's rim, the hood's face toward us, the ink round it */
        g.p(x - 2, y - 3, ink); g.p(x + 2, y - 3, ink);
        g.p(x - 1, y - 3, on ? onA : offA); g.p(x, y - 3, on ? onB : offB); g.p(x + 1, y - 3, on ? onA : offA);
        g.p(x - 3, y - 2, ink); g.p(x - 2, y - 2, rim); g.hl(x - 1, y - 2, 3, rim2); g.p(x + 2, y - 2, rim2); g.p(x + 3, y - 2, ink);
        g.p(x - 3, y - 1, ink); g.hl(x - 2, y - 1, 5, face); g.p(x + 3, y - 1, ink);
        g.hl(x - 3, y, 7, ink);
      }
    }
    /* lift a row of the screen one step (mode 1 every pixel, 2 a checker, 3 a quarter) */
    function glow(g, x, y, w, mode) {
      if (y < 0 || y >= H) return;
      for (let i = 0; i < w; i++) {
        const xx = x + i;
        if (xx < 0 || xx >= W) continue;
        if (mode === 2 && ((xx + y) & 1)) continue;
        if (mode === 3 && bay(xx, y) >= 0.25) continue;
        const k = y * W + xx;
        g.buf[k] = lift(UP_FLOOR, g.buf[k], 1);
      }
    }

    /* him, drawn straight into the frame (so L.drawn and V6.leo.hit see
       him where he is, for the egg): himself in the light; in the dark
       before the strike every pixel he drew is turned to ink, a shape */
    function drawLeo(g) {
      if (st.spot) { L.draw(g); return; }
      const b = L.bounds();
      const x0 = clamp(b.x - 2, 0, W), y0 = clamp(b.y - 2, 0, H), x1 = clamp(b.x + b.w + 2, 0, W), y1 = clamp(b.y + b.h + 2, 0, H);
      if (x1 <= x0 || y1 <= y0) { L.draw(g, { shadow: false }); return; }
      const B = g.buf;
      for (let y = y0; y < y1; y++) keep.set(B.subarray(y * W + x0, y * W + x1), y * W + x0);
      L.draw(g, { shadow: false });
      for (let y = y0; y < y1; y++) for (let k = y * W + x0, e = y * W + x1; k < e; k++) if (B[k] !== keep[k]) B[k] = INK;
    }

    /* ---------------------------------------------------- the notes */
    const NMAX = 12, NX = new Float32Array(NMAX), NY = new Float32Array(NMAX), NA = new Float32Array(NMAX);
    const NK = new Uint8Array(NMAX), NV = new Uint8Array(NMAX);
    let nn = 0;
    function rise(kind) {
      if (!V6.motion || nn >= NMAX) return;
      const i = nn++;
      // off the viola's scroll, clear of his face (the viola runs from his chin
      // to about 12 px in front of him, 17 to 21 px up)
      NX[i] = L.x + L.facing * (11 + Math.floor(Math.random() * 3));
      NY[i] = L.y - 22 - Math.floor(Math.random() * 2);
      NA[i] = 0; NK[i] = kind; NV[i] = Math.floor(Math.random() * 10);
    }
    function notesUpdate(dt) {
      const life = K.rise[1] * K.rise[2];
      for (let i = 0; i < nn; i++) {
        NA[i] += dt;
        if (NA[i] >= life) { nn--; NX[i] = NX[nn]; NY[i] = NY[nn]; NA[i] = NA[nn]; NK[i] = NK[nn]; NV[i] = NV[nn]; i--; }
      }
    }
    const SWAY = [0, 0, 1, 1, 1, 0, 0, -1, -1, -1];
    function notesDraw(g) {
      const spr = sprites().note, last = K.rise[1] - 1;
      for (let i = 0; i < nn; i++) {
        const f = Math.min(last, Math.floor(NA[i] / K.rise[2])), q = f / last;
        const x = Math.round(NX[i] + SWAY[(f + NV[i]) % 10] + 2 * q), y = Math.round(NY[i] - K.rise[0] * (1 - (1 - q) * (1 - q)));
        if (f < last - 1) { const s = spr[NK[i]]; g.blit(s, x - (s.W >> 1), y - s.H + 1); }
        else g.p(x, y - 2, col(MU[3]));                       // the last frames: a spark, then gone
      }
    }
    /* the lowered bow (the end of a piece): from his hand by his leg, its tip
       down and a little ahead of him. leo.js draws a bow only up from the hand,
       so this pose carries none and the room draws this one over him. */
    function bowDown(g) {
      const d = L.drawn && L.drawn.spr, h = d && d.meta && d.meta.hand && d.meta.hand.n;
      if (!h) return;
      const x = L.x + h[0] + 1, y = L.y + h[1] + 2, [dx, dy] = K.bowTip;
      g.line(x, y, x + dx, y + dy, col(WD[1]));
      g.line(x + 1, y, x + dx + 1, y + dy, col(SL[8]));
    }
    /* motion off: two notes held in the air over the viola */
    function stillNotes(g) {
      const spr = sprites().note;
      g.blit(spr[1], L.x + 10, L.y - 40);
      g.blit(spr[0], L.x + 17, L.y - 48);
    }

    /* ---------------------------------------------------- sound and music
       The stage plays one of V6.sound.pieces() (BUILD.md, "Round four"):
       ask(name) -> V6.sound.music(name); its events ('sound:music', 'sound:note')
       come back and turn the bow. Sound off, or the stand-in: the 'play' loop
       and the timer, as in round three. */
    const live = () => !V6.sound.stub && V6.sound.on;
    /** the piece asked for on arrival: the one last chosen, if it is on the programme */
    function pick() {
      const names = card.pieces().map(p => p.name);
      return names.length && names.indexOf(chosen) < 0 ? names[0] : chosen;
    }
    function ask(name) {
      chosen = name;
      ms.name = name; ms.phase = 'wait'; ms.since = 0; ms.handle = null;
      st.lastNote = -1e9; st.lastBow = -1e9; st.pn = 0;
      try { ms.handle = V6.sound.music(name) || null; } catch (e) { console.error(e); ms.handle = null; }
      applyMode(true);
      card.sync();
    }
    /** a button of the programme: play its piece, turning sound on first; the
        piece already on goes on (or plays again, if it has ended) */
    let choosing = false;
    function choose(name) {
      const on = V6.sound && V6.sound.on;
      if (!on && V6.sound && V6.sound.set) {   // ask first (nothing is fetched while sound is off), then turn it on: only this piece's file is fetched
        ask(name);
        choosing = true; try { V6.sound.set(true); } finally { choosing = false; }
        applyMode(true); card.sync();
        return;
      }
      if (ms.name === name && /^(wait|play|rest|fail)$/.test(ms.phase) && V6.sound.on) { chosen = name; card.sync(); return; }
      ask(name);
    }
    function stopMusic(fade) {
      try { if (ms.handle) ms.handle.stop(fade); } catch (e) { console.error(e); }
      try { if (bed) bed.stop(fade); } catch (e) { console.error(e); }
      ms.handle = null; bed = null;
    }
    V6.on('sound:music', e => {
      if (!st.on || !e || e.name !== ms.name) return;          // another room's, or one that was replaced
      const p = e.phase;
      if (p === 'wait') { if (ms.phase !== 'play' && ms.phase !== 'rest') ms.phase = 'wait'; }
      else if (p === 'start') { ms.phase = 'play'; st.lastNote = performance.now(); }
      else if (p === 'rest') ms.phase = 'rest';
      else if (p === 'solo') { ms.phase = 'play'; st.lastNote = performance.now(); }
      else if (p === 'end') ms.phase = e.why === 'done' ? 'done' : e.why === 'off' ? 'off' : 'stop';
      else if (p === 'fail') ms.phase = 'fail';
      else return;
      if (st.playing) applyMode(true);
      card.sync();
    });
    V6.on('sound', on => {
      if (!st.on || !st.playing || choosing) return;
      if (on && (ms.phase === 'off' || ms.phase === 'stop')) ask(ms.name || pick());   // it does not go on by itself: the stage asks again
      else { applyMode(true); card.sync(); }
    });
    /* a stroke of the recording (or a note of the phrase, when it stands in):
       the bow turns, and now and then a small note rises. The Bach turns the
       bow once for two (K.pair), as slurred pairs, because a turn every
       sixteenth is a flicker at this size. */
    V6.on('sound:note', e => {
      if (!st.on || !st.playing || !V6.motion || !live() || !e) return;
      const rec = ms.phase === 'play', phrase = ms.phase === 'fail';
      if (!rec && !phrase) return;                              // waiting, resting or over: no strokes, no notes
      if (e.name && e.name !== ms.name && !(phrase && e.name === 'summer')) return;
      const now = performance.now(), dur = Math.max(0.05, +e.dur || 0.3), every = rec ? (K.pair[ms.name] || 1) : 1;
      st.lastNote = now;
      const turn = every < 2 || (st.pn = (st.pn || 0) + 1) % every === 1;
      if (turn && now - st.lastBow >= K.bowGap * 1000 && strokes === true) {
        st.bowDown = !st.bowDown; st.lastBow = now;
        const len = dur * every * 1000;
        let k = 0;                                              // the speed whose 4 frames last about the stroke
        for (let j = 1; j < K.bow.length; j++) if (Math.abs(K.bow[j] * 4 - len) < Math.abs(K.bow[k] * 4 - len)) k = j;
        const name = (st.bowDown ? 'stage-down-' : 'stage-up-') + k;
        if (has(name)) L.set(name, { hold: 4 });
      }
      if (now - st.lastRise >= (rec ? K.recGap : K.noteGap) * 1000) {
        st.lastRise = now;
        rise(dur >= 0.7 ? 0 : (st.n++ % 3 === 2 ? 2 : 1));
      }
    });

    /* ---------------------------------------------------- the bow
       What it does, from the piece: 'follow' its notes; 'frog' while the
       soloist rests or the piece gets ready (held still at the frog, as at the
       strike); 'down' when the piece has ended (he lowers it and stays still,
       and nothing rises until a piece plays again); 'loop' otherwise, his
       silent playing with the timer's notes, as in round three. */
    function bowMode() {
      if (ms.phase === 'done') return 'down';
      if (!live()) return 'loop';
      switch (ms.phase) {
        case 'play': case 'fail': return performance.now() - st.lastNote < K.sync * 1000 ? 'follow' : 'loop';
        case 'rest': return 'frog';
        case 'wait': return ms.since < K.hold ? 'frog' : 'loop';   // ready for the file, or he plays silently
        default: return 'loop';
      }
    }
    function applyMode(force) {
      const m = bowMode();
      if (m === st.mode && !force) return;
      const was = st.mode;
      st.mode = m;
      const rest = has('stage-rest') ? 'stage-rest' : has('stage-down-2') ? 'stage-down-2' : 'play', held = rest === 'stage-rest' ? undefined : { hold: 0 };
      if (!V6.motion) {                                         // no movement: the pose for each state, held
        L.set(m === 'down' && has('stage-bowdown') ? 'stage-bowdown' : m === 'frog' ? rest : 'play', m === 'frog' ? held : undefined);
        return;
      }
      if (m === was) return;
      if (m === 'down') L.set(has('stage-lift') ? 'stage-lift' : 'play');
      else if (m === 'frog') {
        if (was === 'follow' && st.bowDown && has('stage-up-2')) { L.set('stage-up-2', { then: rest }); st.bowDown = false; }   // the bow comes back to the frog, then he waits
        else L.set(rest, held);
      } else if (m === 'follow') {
        if (/^(play|stage-lift|stage-bowdown|stage-rest)$/.test(L.action)) L.set(has('stage-down-2') ? 'stage-down-2' : 'play', { hold: 0 });   // up to the strings, the first stroke to come
      } else {
        if (L.action !== 'play') L.set('play');
        st.noteT = K.firstNote;
      }
    }

    /* ---------------------------------------------------- the way in */
    function begin() {
      st.on = true; st.spot = false; st.wait = 0; st.since = 0; st.house = 0;
      st.playing = false; st.panel = false; st.done = false; st.mode = null;
      st.lastNote = -1e9; st.lastBow = -1e9; st.lastRise = -1e9; st.bowDown = false;
      nn = 0;
      ms.name = null; ms.phase = 'idle'; ms.handle = null; ms.since = 0;
      card.hide(); card.sync();
      L.x = Lo.leoX; L.y = Lo.fy; L.facing = 1; L.lookAt(null);
      L.set(defineStrokes() && has('stage-down-2') ? 'stage-down-2' : 'play', { hold: 0 });
      if (!V6.motion) finish();
    }
    function strike() {
      st.spot = true; st.since = 0;
      V6.sound.play('stage.spot.on');
    }
    function startPlaying() {
      st.playing = true;
      st.noteT = K.firstNote;
      if (!bed) bed = V6.sound.loop('amb.stage');
      ask(pick());
    }
    function openPanel() {
      st.panel = true;
      if (!st.on || (V6.active && V6.active() !== 'stage')) return;
      const s = V6.state || {};
      if (s.view !== 'topics' || s.topic !== 'music') return;
      card.show();
      const p = V6.ui && V6.ui.panel;
      if (p && !p.isOpen()) p.open({ topic: 'music' });
    }
    /** the way in at once: motion off, or a click or Enter during it */
    function finish() {
      if (!st.spot) strike();
      st.since = Math.max(st.since, K.house[1]);
      st.house = 2; st.done = true;
      if (!st.playing) startPlaying();
      if (!st.panel) openPanel();
    }
    function tick(dt) {
      if (!st.on) return;
      if (st.soon) { const p = V6.ui.pushing && V6.ui.pushing(); if (!p || p.landed) { st.soon = 0; if (!st.panel) openPanel(); } }
      if (!V6.motion) {
        if (!st.done) finish();
        if (st.playing) { if (ms.phase === 'wait') ms.since += dt; applyMode(); }
        return;
      }
      if (!st.spot) {
        const push = V6.ui && V6.ui.pushing && V6.ui.pushing();
        if (push ? !push.landed : V6.ui && V6.ui.transitioning && V6.ui.transitioning()) { st.wait = 0; return; }
        st.wait += dt;
        if (st.wait >= K.beat) strike();
        return;
      }
      st.since += dt;
      st.house = st.since >= K.house[1] ? 2 : st.since >= K.house[0] ? 1 : 0;
      if (!st.playing && st.since >= K.play - K.beat) startPlaying();
      if (!st.panel && st.since >= K.panel - K.beat) openPanel();
      if (st.playing) {
        if (ms.phase === 'wait') ms.since += dt;
        applyMode();
        if (st.mode === 'loop') {
          // back to the loop when another part's action (a reaction to the egg's
          // clicks) is over
          if (L.action !== 'play' && (/^stage-/.test(L.action) || !L.busy)) L.set('play');
          st.noteT -= dt;
          if (st.noteT <= 0) { rise(Math.floor(Math.random() * 3)); st.noteT = K.notes[0] + Math.random() * (K.notes[1] - K.notes[0]); }
        }
      }
    }

    /* ---------------------------------------------------- the frame */
    function frame(g, t, dt) {
      if (!Lo || W !== V6.stage.W || H !== V6.stage.H) lay(true);
      dt = Math.min(0.1, Math.max(0, dt || 0));
      tick(dt);
      const c = !st.spot ? C.DK : (V6.motion && !st.done && st.since < K.strike) ? C.SX : st.house >= 2 ? C.S0 : st.house === 1 ? C.S1 : C.S2;
      g.buf.set(c);
      footlights(g);
      if (st.spot && motes) motes.update(dt, t).draw(g);
      L.update(dt, t);
      drawLeo(g);
      if (st.spot && L.action === 'stage-bowdown') bowDown(g);
      notesUpdate(dt);
      notesDraw(g);
      if (!V6.motion && st.spot && st.mode !== 'frog' && st.mode !== 'down') stillNotes(g);   // motion off: no notes while he waits or has finished
      if (V6.hot && V6.hot.particles) { V6.hot.particles.update(dt); V6.hot.particles.draw(g); } // the egg's sparkles
    }

    /* ---------------------------------------------------- the route */
    function show(view, params, info) {
      lay();                                   // the HUD may have changed while he was away (its key says)
      if (!(info && info.enter)) return;
      begin();
      const push = V6.ui && V6.ui.pushing && V6.ui.pushing();
      st.soon = V6.motion && !(push && !push.pan) ? 1 : 0;      // a link, or another room: the panel does not wait for the light
    }
    function hide() {
      if (st.on && st.spot) V6.sound.play('stage.spot.off');
      stopMusic(0.6);
      st.on = false; st.playing = false; nn = 0;
      ms.name = null; ms.phase = 'idle';
      card.hide(V6.motion);
      if (V6.hot && V6.hot.particles) V6.hot.particles.clear();
    }

    /* ---------------------------------------------------- input */
    function key(ev) {
      if (ev.key === 'Escape') { V6.leave({ topic: null }); return true; }
      if ((ev.key === 'Enter' || ev.key === ' ') && st.on && !st.done && V6.motion) { finish(); return true; }
      return false;
    }
    function pointer(e) {
      if (e.type === 'down' && !e.ui && card.isOpen()) card.openCredit(false);   // a tap on the stage folds the credit again
      if (e.type === 'down' && !e.ui && st.on && !st.done && V6.motion) finish();
    }
    function resize() { lay(); }
    V6.on('safe', () => { if (!layer.hidden) lay(); });
    V6.on('motion', on => {
      if (!on && st.on && !st.done) { finish(); return; }
      if (st.on && st.playing) { st.mode = null; applyMode(true); }   // the pose for the piece's state, moving or still
    });
    card.build();                              // the pieces may be known already

    return {
      ownsPanel: true,
      cardList: () => (V6.data && V6.data.byTopic ? V6.data.byTopic('music').map(e => e.i) : []),
      focus: () => ({ x: L.x, y: L.y - 22 }),            // what the push keeps in sight while the stage is small: him
      show, hide, frame, key, pointer, resize,
      _st: st, _lo: () => Lo, _leo: L, _ms: ms, _card: card
    };
  }
})();
