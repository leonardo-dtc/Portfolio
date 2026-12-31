'use strict';
/* v6 · arcade.js: the games to choose from, inside the warming hut.
   Owner: the hut builder. Replaces the plain 'arcade' scene of games.js (this
   file loads after it, so this definition wins). The hut itself stands on
   the pond (world-pond.js); this is its inside.

   THE ROOM (round six, 2026-12-27: "a little cozier, with a larger campfire,
   a red couch, the avatar holding a hot chocolate"). Board walls in a winter
   night's dark, a string of warm lights along the beam, a fieldstone hearth
   with a fire twice the size of the campfire outside (its light on the wall,
   the stone, the floor and the rug), a mantel with a lantern and a candle,
   two old sticks crossed on the chimney with his own mask over them
   (V6.leo.gearMask, so it is the set he has on), a basket of firewood, his
   skates on a peg, a window with curtains onto the pond at the current sky
   (V6.skyPal, V6.on('sky')) with snow falling past it, a woven rug, and the
   red couch (Groton Red) where Leonardo sits with a mug of cocoa in both
   hands: it steams, and every 7 to 13 s he takes a sip (V6.leo: he wears the
   visitor's look). The games are cartridges standing on a shelf, one per
   game in V6.games.list() order; under them an old television on a crate
   plays the chosen one's live preview (def.preview(g, x, y, w, h, t); the
   title when a game has none). Pointing at a cartridge, or tabbing to it,
   pulls it up off the shelf and turns the set to it; a click, Enter or Space
   plays it: V6.go({ view: 'games', game: id }). The arrow keys move along
   the shelf, Esc goes back out to the pond. With nothing chosen the set
   changes channel every 6 s. A best score (V6.games.best, written with the
   game's format) is written on a strip of tape on its cartridge, and on a
   label on the crate under the set, with the game's score word when it
   fits ("Best saves 23", else "Best 1250 m"); the buttons carry it, and
   the game's line, as their description ("Best distance: 1250 m.").
   Everything essential stays between V6.ui.safe().top and the HUD at the
   bottom (the variation window); on a tall phone stage the same room is
   stacked: the roof's rafters, the window, the shelf, the set, the floor
   (a squarish stage with room to spare shows the rafters too).
   Motion off: a still room (the frozen t), no channel changes, he is
   already sitting. Arriving from the pond the push goes in through the hut's
   open door (main.js; fxIn, fxOut), and he comes in at the door as it does, steps out to a lane K.lane rows in front of what
   stands along the wall, sits down on the couch from the front and takes the
   mug that waits on its arm. The fire crackles, quiet (V6.sound 'amb.fire').

   THE SHELF (round eight, his pick 10: "An empty shelf in the cabin gains a
   trinket for each secret found. The gaps tell people there's more to look
   for."). A small wall case in the room's own boards, a compartment for each of
   V6.secrets.list, in its order: what has been found stands in its own
   (V6.secrets.sprite); an empty one is dusty, but for the clean patch where
   something should stand, the same patch in all. shelfRoom() finds its place:
     wide     beside the window, over the door, when the wall is broad enough
              (from about 380 art px); else over the window, in line with the
              cartridges, the window a little lower (6 x 2, or 4 x 3; 7 x 2 and the like from 13 on)
              very wide and low (2560 x 1080): between the couch and the door
     tall     between the window and the cartridges, the window a little shorter
              (6 x 2), or beside the window (4 x 3)
     low and narrow (no window either)   none
   Each compartment is a hotspot in a group named V6.secrets.words.shelf; its card
   stands beside the case, never over it. A found one leads back to where it was
   found (a finger's first tap shows the card, the second goes); an empty one
   gives its hint, and a knock and some dust when it is knocked on. Tab reaches
   them after the cartridges, the arrow keys move among them. What is new since
   his last visit here glints once, in turn (V6.secrets.fresh, shown).

   Where its look comes from (looked at live on 21 November 2026):
   - Mossmouth, UFO 50's game select (the LaunchBox "Game Select"
     screenshot, gamesdb.launchbox-app.com/games/details/413887-ufo-50):
     every game a cartridge in a row, about 32 x 34 px at its 384 x 216,
     4 px apart, the label two thirds of its height, a grip strip at its foot;
     the one chosen is lit and framed. Here five stand on a shelf, the
     chosen one pulled up 2 px and ringed in the spark colour.
   - Doyoudigworms, NES Cartridge Avatar (pixeljoint.com/pixelart/
     91987.htm, 80 x 80): a grey body with a ribbed grip, the label about
     two thirds of the height, an arrow embossed under it. Our cartridge:
     22 x 30, a grip groove at the top, an 18 x 18 label (the game's own
     16 x 16 icon when it has one), the arrow at its foot, or the tape.
   - Lexaloffle, a PICO-8 cartridge (Celeste, lexaloffle.com/bbs/
     ?tid=2145: the cart image 160 x 205 with its 128 x 128 label on a ridged
     body): the label framed in the body, a strip for writing below it.
   - ConcernedApe, Stardew Valley's Budget TV (stardewvalleywiki.com/
     Television, TVprogram.png, 32 x 48 at 1x): a grey set on a wooden
     cabinet with a drawer, its 21 x 14 screen in a 1 px dark bezel, two
     lights under it; its channels are 42 x 28 screens with static between
     them. Our set: a wooden cabinet, a 2 px bezel with the corners cut, a
     side panel with two knobs and a grille, on a crate; 2 frames of snow
     (120 ms) between channels.
   - Eclipse89, Around the Fire (pixeljoint.com/pixelart/144397.htm,
     144 x 114, 12 colours): a side-view room with a three-by-three pane
     window onto snow at night, a fire as the room's light, the wall lit
     warmer near it through a checker, a floor of planks 7 rows deep with
     plank ends every 8 px. Our window: four panes; the fire's light in
     three steps of the wood ramp with a checker edge; the floor's boards 3
     rows deep by the wall, wider and longer toward us.
   - TofuPxl, witch's cabin (pixeljoint.com/pixelart/151114.htm): pans hung
     in a row on pegs over the hearth, the fire's light pooling on the floor:
     his skates hang on a peg by the hearth.
   - Deceiver, Cabin (pixeljoint.com/pixelart/95792.htm): a cabin's inside
     in side view, vertical boards 6 to 8 px wide with 1 px seams and
     staggered butt joints, a Z-braced plank door, the chimney running up
     through the roof (our walls: 7 px boards). */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.scene) return;
  V6.arcade = V6.arcade || { cameIn: 0 };   // the hut on the pond sets cameIn when he goes in

  /* ------------------------------------------------------------ numbers */
  const K = {
    attract: 6,        // s a game stays on the set while nothing is chosen
    cut: 0.12,         // s of snow between channels (2 frames at 60 ms)
    lift: 2,           // px the chosen cartridge comes up off the shelf
    walk: 30,          // px/s in from the door
    lane: 3,           // rows his feet keep in front of what stands along the wall (its foot is on row FY)
    go: 0.32,          // how far into the push he sets off from the doorstep
    door: 0.9,         // s the door stays open behind him
    fire: 0.083,       // s a frame of the hearth's fire (the campfire's own rate)
    seat: 19,          // his feet, px in from the couch's left end
    chill: [7, 13],    // s between two sips
    flakes: [6, 10],   // snowflakes past the window (wide, tall stage), 8 to 12 px/s
    gap: 6,            // px between cartridges on a wide stage
    screen: [30, 60],  // the set's screen height, the least and the most (4:3)
    glint: [0.7, 0.55] // s in the cabin before the first new trinket glints, and between two
  };

  /* ------------------------------------------------------------ helpers */
  const PAL = V6.PAL, col = V6.col, hash = V6.hash;
  const SL = PAL.slate, FL = PAL.flame, WD = PAL.wood, PL = PAL.plum, TP = PAL.topic, INK = PAL.ink;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  function put(g, x, y, c) {
    x += g.ox; y += g.oy;
    if (x < g.cx0 || y < g.cy0 || x >= g.cx1 || y >= g.cy1) return;
    g.buf[y * g.W + x] = c;
  }
  const outline = s => V6.outlined(s, INK);
  const games = () => (V6.games && V6.games.list ? V6.games.list() : []);

  /* ------------------------------------------------------------ cartridges
     22 x 28 before the outline: a lit top edge, the grip's groove, an 18 x 18
     label in the game's colour (a palette ramp, deep to pale, by its order),
     its picture inside, then the foot: an embossed arrow, or a strip of tape
     with the best score written on it in the small capitals. */
  const CW = 22, CH = 28;
  const LABELS = [TP.rink, TP.research, TP.music, TP.build, [PAL.groton[0], PAL.groton[1], PAL.groton[3], PAL.groton[4]], TP.shared];
  const ramp = (def, i) => LABELS[((def && def.order ? def.order - 1 : i) % LABELS.length + LABELS.length) % LABELS.length].map(col);
  /* pictures for games that bring no icon (16 x 16, ink outlined, light from the upper left) */
  const PICT = {
    run: {                       // Pond Run: a skate, its blade
      rows: [
        '................',
        '................',
        '.....kkkkk......',
        '.....kWWwk......',
        '.....kWwwk......',
        '.....kWwwk......',
        '.....kWwwkkkk...',
        '.....kWwwwwwwk..',
        '....kWwwwwwwwwk.',
        '....kmmmmmmmmmk.',
        '....kkkkkkkkkkk.',
        '.....kS....kS...',
        '..kkkkkkkkkkkkk.',
        '..ksssssssssssk.',
        '..kkkkkkkkkkkkk.',
        '................'
      ],
      pal: { k: INK, W: SL[9], w: SL[8], m: SL[6], S: SL[5], s: SL[9] }
    }
  };
  /** Thin Ice: three by three squares of ice, the middle one cracked, a flag on one */
  function thinPicture() {
    const rows = [];
    for (let y = 0; y < 16; y++) {
      let r = '';
      for (let x = 0; x < 16; x++) {
        if (x % 5 === 0 || y % 5 === 0) { r += 'k'; continue; }
        const i = (x % 5) - 1, j = (y % 5) - 1, mid = x > 5 && x < 10 && y > 5 && y < 10;
        r += mid ? 'd' : i + j < 2 ? 'W' : i + j > 4 ? 'm' : 'w';
      }
      rows.push(r);
    }
    const set = (x, y, ch) => { rows[y] = rows[y].slice(0, x) + ch + rows[y].slice(x + 1); };
    [[6, 6], [7, 7], [8, 7], [9, 8]].forEach(([x, y]) => set(x, y, 'k'));                  // the crack
    [[12, 1], [12, 2], [12, 3], [12, 4]].forEach(([x, y]) => set(x, y, 'k'));              // the flag's pole
    set(13, 1, 'r'); set(14, 1, 'r'); set(13, 2, 'R'); set(14, 2, 'R');                    // its flag
    return { rows, pal: { k: INK, W: SL[9], w: SL[8], m: SL[7], d: SL[6], r: FL[2], R: FL[1] } };
  }
  const PICS = new Map();
  function picture(def) {
    if (PICS.has(def.id)) return PICS.get(def.id);
    let s = null;
    try {
      const src = def.icon && def.icon.rows ? def.icon : PICT[def.id] || (def.id === 'thinice' ? thinPicture() : null);
      if (src) s = V6.sprite(src.rows, src.pal);
    } catch (e) { s = null; }
    PICS.set(def.id, s);
    return s;
  }
  /** the text written on a cartridge's tape: the formatted best if it fits the tape, the bare number if not */
  function tapeText(def, best) {
    if (!best) return '';
    const fits = s => V6.font.measure(s, { size: 'small' }) <= 15;
    let s = '';
    try { s = String(def.format(best)).toUpperCase(); } catch (e) { s = ''; }
    if (s && fits(s)) return s;
    s = String(best);
    return fits(s) ? s : '';
  }
  const CARTS = new Map();
  function cartSprite(def, i, tape) {
    const key = def.id + '|' + i + '|' + tape;
    let s = CARTS.get(key);
    if (s) return s;
    const r = ramp(def, i), b0 = col(SL[2]), b1 = col(SL[3]), b2 = col(SL[4]), b3 = col(SL[5]);
    s = V6.make(CW, CH, g => {
      g.r(0, 0, CW, CH, b1);
      g.hl(0, 0, CW, b3); g.vl(0, 1, CH - 1, b2);                            // lit top and left
      g.vl(CW - 1, 1, CH - 1, b0); g.hl(1, CH - 1, CW - 1, b0);              // shade right and foot
      g.hl(2, 1, CW - 4, b0);                                                // the grip's groove
      const lx = 2, ly = 2;                                                  // the label, 18 x 18
      g.r(lx, ly, 18, 18, r[1]);
      g.hl(lx, ly, 18, r[2]); g.vl(lx, ly, 18, r[2]);
      g.hl(lx + 1, ly + 17, 17, r[0]); g.vl(lx + 17, ly + 1, 17, r[0]);
      const p = picture(def);
      if (p) g.blit(p, lx + 1 + ((16 - p.W) >> 1), ly + 1 + ((16 - p.H) >> 1), { sw: Math.min(16, p.W), sh: Math.min(16, p.H) });
      else g.text(String(def.title || '?').charAt(0).toUpperCase(), lx + 9, ly + 5, r[3], { align: 'center' });
      if (tape) {                                                            // a strip of tape, the best written on it
        g.r(3, 20, 17, 7, col(PAL.white)); g.hl(3, 26, 17, col(PL[6])); g.vl(19, 20, 7, col(PL[6]));
        g.text(tape, 11, 21, col(INK), { size: 'small', align: 'center' });
      } else {                                                               // an arrow pressed into the plastic
        g.hl(8, 21, 6, b0); g.hl(9, 22, 4, b0); g.hl(10, 23, 2, b0);
        g.hl(9, 23, 1, b3); g.hl(12, 23, 1, b3); g.hl(10, 24, 2, b3);
      }
    });
    s = outline(s);
    s.ax = (CW >> 1) + 1; s.ay = CH + 1;          // drawn at (x, y): centred on x, its foot's outline on y
    CARTS.set(key, s);
    return s;
  }

  /* ------------------------------------------------------------ furniture
     All built once per size, procedurally, outlined in ink, lit from the
     upper left (the wood ramp for wood, slate for iron and steel). */
  const SPR = new Map();
  function once(key, fn) { let s = SPR.get(key); if (!s) { s = fn(); SPR.set(key, s); } return s; }
  /** the television: a wooden cabinet, a 2 px bezel round a sw x sh screen
      (the screen itself is painted each frame), a side panel with two knobs
      and a grille, two feet; anchor: the left of its feet's row */
  function tvSprite(sw, sh) {
    return once('tv' + sw + 'x' + sh, () => {
      const w = sw + 22, h = sh + 11;
      const w0 = col(WD[0]), w1 = col(WD[1]), w2 = col(WD[2]), w3 = col(WD[3]), w4 = col(WD[4]);
      let s = V6.make(w, h, g => {
        const ch = h - 2;                                                    // the cabinet's rows; two for the feet
        g.r(0, 0, w, ch, w2);
        for (const y of [Math.round(ch * 0.3), Math.round(ch * 0.62)]) g.hl(1, y, w - 2, w1);   // the grain
        g.hl(0, 0, w, w4); g.vl(0, 1, ch - 1, w3);
        g.vl(w - 1, 1, ch - 1, w1); g.hl(1, ch - 1, w - 1, w1);
        g.r(3, 3, sw + 4, sh + 4, col(PL[1])); g.box(3, 3, sw + 4, sh + 4, col(PL[2]));      // the bezel
        g.r(5, 5, sw, sh, col(SL[0]));
        const px = sw + 9;                                                   // the panel
        g.vl(px - 1, 3, ch - 6, w1); g.vl(px, 3, ch - 6, w3);
        const knob = (x, y) => {
          g.r(x + 1, y, 3, 5, col(SL[2])); g.r(x, y + 1, 5, 3, col(SL[2]));
          g.p(x + 1, y + 1, col(SL[5])); g.p(x + 2, y + 1, col(SL[4])); g.p(x + 1, y + 2, col(SL[4]));
          g.p(x + 3, y + 3, col(SL[1])); g.p(x + 2, y + 2, col(SL[3]));
        };
        knob(px + 3, 5); knob(px + 3, 12);
        for (let y = 20; y < ch - 4; y += 2) g.hl(px + 2, y, 7, w0);      // the grille
        g.r(4, ch, 4, 2, w1); g.r(w - 8, ch, 4, 2, w1); g.hl(4, ch, 4, w2);
      });
      s = outline(s);
      s.ax = 1; s.ay = h;                       // drawn at (x, y): its left at x, its feet's outline on y
      return s;
    });
  }
  /** the crate under the set (the pond's crate, wider): slats, posts */
  function crateSprite(w, h) {
    return once('crate' + w + 'x' + h, () => {
      let s = V6.make(w, h, g => {
        g.r(0, 0, w, h, col(WD[2]));
        g.hl(0, 0, w, col(WD[4]));
        for (let y = 3; y < h; y += 3) { g.hl(0, y, w, col(WD[0])); g.hl(0, y - 2, w, col(WD[3])); }
        for (const x of [0, w - 2]) { g.r(x, 0, 2, h, col(WD[1])); g.vl(x, 0, h, col(WD[3])); }
        g.hl(0, h - 1, w, col(WD[1]));
      });
      s = outline(s);
      s.ax = 1; s.ay = h;
      return s;
    });
  }
  function plankSprite(w) {
    return once('plank' + w, () => {
      let s = V6.make(w, 6, g => {
        g.hl(0, 0, w, col(WD[4])); g.hl(0, 1, w, col(WD[3])); g.hl(0, 2, w, col(WD[2]));
        for (const x of [Math.round(w * 0.18), Math.round(w * 0.82) - 4]) {     // the brackets
          for (let j = 0; j < 3; j++) g.hl(x + j, 3 + j, 4 - j, col(j ? WD[1] : WD[2]));
        }
      });
      s = outline(s);
      s.ax = 1; s.ay = 1;                       // drawn at (x, y): its top's outline on y
      return s;
    });
  }
  /** a wall of fieldstone: courses 5 to 7 px high, stones 6 to 13 px wide,
      each lit on its top and left, shaded at its foot, its corners cut to the mortar */
  function stones(g, x0, y0, w, h, seed) {
    const mortar = col(PL[1]), T = [[SL[3], SL[4], SL[2]], [SL[4], SL[5], SL[3]], [PL[3], PL[4], PL[2]]].map(r => r.map(col));
    g.r(x0, y0, w, h, mortar);
    for (let y = y0 + h, row = 0; y > y0; row++) {
      const rh = 5 + Math.floor(hash(row, 1, seed) * 3), top = Math.max(y0, y - rh);
      for (let x = x0 - Math.floor(hash(row, 2, seed) * 7), i = 0; x < x0 + w; i++) {
        const sw = 6 + Math.floor(hash(i, row * 3 + 3, seed) * 8), a = Math.max(x0, x), b = Math.min(x0 + w, x + sw - 1), ch = y - 1 - top;
        const v = hash(i, row * 3 + 4, seed), c = T[v < 0.45 ? 0 : v < 0.8 ? 1 : 2];
        if (b - a > 1 && ch > 1) {
          g.r(a, top, b - a, ch, c[0]);
          g.hl(a, top, b - a, c[1]); g.vl(a, top, ch, c[1]); g.hl(a, top + ch - 1, b - a, c[2]);
          for (const [cx, cy] of [[a, top], [b - 1, top], [a, top + ch - 1], [b - 1, top + ch - 1]]) g.p(cx, cy, mortar);
        }
        x += sw;
      }
      y = top;
    }
  }
  /** the hearth: a fieldstone surround, an arch of lighter stones round the
      firebox, sooty brick inside, a raised stone sill at the foot. The fire
      is painted each frame. box: the firebox, from the sprite's own corner */
  const HEARTH = { w: 64, h: 47, box: [12, 11, 40, 33] };
  function hearthSprite() {
    return once('hearth', () => {
      const { w, h, box } = HEARTH, [bx, by, bw, bh] = box;
      let s = V6.make(w, h, g => {
        stones(g, 0, 0, w, h, 311);
        const key = [SL[5], SL[6], SL[4]].map(col), mortar = col(PL[1]);
        /* the arch: its stones stand on end over the opening, the jambs beside it */
        g.r(bx - 4, by - 5, bw + 8, bh + 5, mortar);
        for (let i = 0, x = bx - 4; x < bx + bw + 4; i++, x += 6) { g.r(x, by - 5, 5, 5, key[0]); g.hl(x, by - 5, 5, key[1]); g.hl(x, by - 1, 5, key[2]); }
        for (let y = by + 1, i = 0; y < by + bh; i++, y += 8) for (const x of [bx - 4, bx + bw + 1]) { g.r(x, y, 3, 7, key[0]); g.hl(x, y, 3, key[1]); g.hl(x, y + 6, 3, key[2]); }
        /* inside: sooty brick, the corners of the arch cut */
        g.r(bx, by, bw, bh, col(PL[0]));
        for (let j = 0; j < bh; j += 4) for (let i = (j >> 2 & 1) * 4; i < bw; i += 8) g.hl(bx + i, by + j, Math.min(7, bw - i), col(PL[1]));
        for (let k = 0; k < 4; k++) { g.hl(bx, by + k, 4 - k, key[2]); g.hl(bx + bw - 4 + k, by + k, 4 - k, key[2]); }
        /* the sill he could sit on: one long flat stone */
        g.r(0, h - 3, w, 3, col(SL[4])); g.hl(0, h - 3, w, col(SL[6])); g.hl(0, h - 1, w, col(SL[3]));
        for (const x of [14, 33, 51]) g.vl(x, h - 3, 3, col(SL[3]));
      });
      s = outline(s);
      s.ax = 1; s.ay = h;                       // drawn at (x, y): its left at x, its foot's outline on y
      return s;
    });
  }
  /** the mantel (and, on a tall stage, the long shelf the set stands on): a thick beam */
  function mantelSprite(w) {
    return once('mantel' + w, () => {
      let s = V6.make(w, 5, g => {
        g.hl(0, 0, w, col(WD[4])); g.r(0, 1, w, 3, col(WD[3])); g.hl(0, 4, w, col(WD[1]));
        for (let x = 5; x < w - 6; x += 17) { g.hl(x, 2, 7, col(WD[2])); g.hl(x + 5, 3, 6, col(WD[2])); }
      });
      s = outline(s);
      s.ax = 1; s.ay = 1;                       // drawn at (x, y): its top's outline on y
      return s;
    });
  }
  /** the logs in the fire: two long ones on the coals, one laid across */
  function logsSprite() {
    return once('logs', () => {
      const s = V6.make(34, 11, g => {
        const log = (x, y, w, c) => {
          g.r(x + 1, y, w - 2, 5, col(c[1])); g.r(x, y + 1, w, 3, col(c[1]));
          g.hl(x + 1, y, w - 2, col(c[2])); g.hl(x + 1, y + 4, w - 2, col(c[0]));
          g.r(x, y + 1, 3, 3, col(WD[4])); g.p(x + 1, y + 2, col(WD[2]));
          for (let i = x + 6; i < x + w - 4; i += 7) g.hl(i, y + 2, 3, col(c[0]));
        };
        log(6, 0, 22, [WD[0], WD[1], WD[2]]); log(0, 5, 20, [WD[0], WD[2], WD[3]]); log(15, 6, 19, [WD[0], WD[1], WD[3]]);
      });
      const o = outline(s);
      o.ax = 18; o.ay = 12;                     // drawn at (x, y): centred on x, its foot's outline on y
      return o;
    });
  }
  /** the couch, from the front, in Groton Red: a low back with two buttoned
      cushions, rolled arms, two seat cushions, short feet; a plaid blanket
      over the right of its back and a pale cushion under it. The seat's edge
      is on the row his thighs lie on (his feet K.lane rows before its foot) */
  const COUCH = { w: 58, h: 24, arm: 8 };
  function couchSprite() {
    return once('couch', () => {
      const { w, h, arm } = COUCH, G = PAL.groton.map(col), inner = w - arm * 2;
      let s = V6.make(w, h, g => {
        /* the back */
        g.r(arm - 3, 0, inner + 6, 14, G[1]); g.p(arm - 3, 0, 0); g.p(w - arm + 2, 0, 0);
        g.hl(arm - 2, 0, inner + 4, G[3]);
        for (let k = 0; k < 2; k++) {
          const x = arm + k * (inner >> 1), cw = (inner >> 1) - (k ? 0 : 1);
          g.r(x, 2, cw, 12, G[2]); g.hl(x + 1, 2, cw - 2, G[3]); g.vl(x, 3, 10, G[3]); g.vl(x + cw - 1, 3, 11, G[1]);
          for (const bx of [Math.round(cw * 0.3), Math.round(cw * 0.7)]) { g.p(x + bx, 7, G[0]); g.p(x + bx - 1, 6, G[3]); g.p(x + bx + 1, 8, G[1]); }
        }
        /* the seat: two cushions, lit on top, a front below them */
        for (let k = 0; k < 2; k++) {
          const x = arm + k * (inner >> 1), cw = (inner >> 1) - (k ? 0 : 1);
          g.r(x, 14, cw, 4, G[2]); g.hl(x, 14, cw, G[4]); g.hl(x, 15, cw, G[3]); g.vl(x + cw - 1, 15, 3, G[1]);
        }
        g.r(arm, 18, inner, 4, G[1]); g.hl(arm, 18, inner, G[0]);
        /* the arms: a roll at the top, the front panel under it */
        for (const x of [0, w - arm]) {
          g.r(x, 7, arm, 15, G[2]); g.p(x, 7, 0); g.p(x + arm - 1, 7, 0);
          g.hl(x + 1, 7, arm - 2, G[4]); g.vl(x, 8, 14, G[3]); g.vl(x + arm - 1, 8, 14, G[1]);
          g.box(x + 2, 9, 4, 4, G[1]); g.p(x + 3, 10, G[3]); g.hl(x + 1, 21, arm - 2, G[1]);
        }
        for (const x of [2, w - 5]) { g.r(x, 22, 3, 2, col(WD[1])); g.vl(x, 22, 2, col(WD[3])); }
      });
      s = outline(s);
      s.ax = 1; s.ay = h;                       // drawn at (x, y): its left at x, its feet's outline on y
      /* the blanket over the back, and its fringe; the cushion leaning under it */
      const K1 = col(PL[7]), K2 = col(PL[6]), K3 = col(TP.rink[1]), K4 = col(PL[5]), I = col(INK), bx = w - arm - 13;
      for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) {
        const v = x % 6 === 2 || x % 6 === 3, u = y % 6 === 2 || y % 6 === 3;
        s.p(bx + x + 1, y, y === 0 ? I : v && u ? K3 : v || u ? K4 : x === 12 ? K2 : K1);
      }
      for (let x = 0; x < 13; x++) s.p(bx + x + 1, 13, x & 1 ? K1 : I);
      for (let y = 0; y < 13; y++) { s.p(bx, y, I); s.p(bx + 14, y, I); }
      return s;
    });
  }
  /** a basket of firewood by the hearth: wicker, three log ends over its rim */
  function basketSprite() {
    return once('basket', () => {
      let s = V6.make(20, 15, g => {
        const end = (x, y) => { g.r(x + 1, y, 5, 6, col(WD[1])); g.r(x, y + 1, 7, 4, col(WD[1])); g.r(x + 1, y + 1, 5, 4, col(WD[3])); g.p(x + 1, y + 1, col(WD[4])); g.p(x + 3, y + 2, col(WD[2])); g.p(x + 3, y + 3, col(WD[1])); };
        end(1, 2); end(12, 3); end(7, 0);
        for (let y = 7; y < 15; y++) { const k = y > 12 ? 1 : 0; for (let x = k; x < 20 - k; x++) g.p(x, y, col(y === 7 ? PL[5] : ((x + (y >> 1) * 2) % 4) < 2 ? PL[4] : PL[3])); }
      });
      s = outline(s);
      s.ax = 1; s.ay = 15;
      return s;
    });
  }
  /** the cocoa: a white mug with a Groton Red band, cocoa and a marshmallow in it (drawn by its middle) */
  function mugSprite() {
    return once('mug', () => {
      const s = V6.sprite([
        '.wcmc..',
        '.wwwwhh',
        '.rrrr.h',
        '.wwwwh.',
        '..ww...'
      ], { w: SL[9], c: WD[1], m: PAL.white, r: PAL.groton[2], h: SL[8] }, { outline: INK });
      s.ax = 4; s.ay = 5;
      return s;
    });
  }
  /** a small lantern and a candle for the mantel and the sill (their flames are painted each frame) */
  function lanternSprite() {
    return once('lantern', () => {
      const s = V6.sprite(['.ooo.', 'o...o', '.ooo.', 'oKKKo', 'oFfFo', 'ofYfo', 'oFfFo', 'oKKKo'], { o: SL[5], K: SL[4], F: FL[2], f: FL[3], Y: FL[5] }, { outline: INK });
      s.ax = 3; s.ay = 8;
      return s;
    });
  }
  function candleSprite() {
    return once('candle', () => { const s = V6.sprite(['ww', 'wW', 'wW', 'wW'], { w: SL[9], W: SL[7] }, { outline: INK }); s.ax = 1; s.ay = 5; return s; });
  }
  /** one of his skates in profile, toe to the right: the dark boot of
      leo.js (slate, lit on its cuff and toe), a pale tongue, the holder's two
      posts and the blade; outlined. Two hang by their laces from a peg. */
  function skateSprite() {
    return once('skate', () => {
      const rows = [
        'cccc......',
        'cBtc......',
        'cBbb......',
        'cBbb......',
        'cBbbbbb...',
        'cBbbbbbbB.',
        'bbbbbbbbbB',
        'dddddddddd',
        '.h.....h..',
        'ssssssssss'
      ];
      const s = V6.sprite(rows, { c: SL[4], B: SL[3], b: SL[2], t: SL[7], d: SL[1], h: SL[5], s: SL[9] }, { outline: INK });
      s.ax = 1; s.ay = 1;                       // drawn at (x, y): the top of its cuff
      return s;
    });
  }
  /** the pair on its peg at (x, y): one higher, toe right, one lower, toe left, the laces to the peg */
  function drawSkates(g, x, y) {
    const lace = col(PL[6]), sk = skateSprite();
    g.line(x, y + 1, x - 8, y + 7, lace); g.line(x, y + 1, x + 9, y + 11, lace);
    g.p(x, y, col(SL[7])); g.p(x, y + 1, col(SL[5]));                    // the peg
    g.spr(sk, x - 10, y + 8);
    g.spr(sk, x + 11, y + 12, { flip: true });
  }
  /** two old sticks crossed on the chimney and his own mask over them (the set
      he has on: V6.leo.gearMask; with the vintage gear, the sticks alone) */
  function drawCrest(g, x, y) {
    const st = once('crossed', () => {
      const w = 39, h = 35;
      return outline(V6.make(w, h, s => {
        for (let k = 0; k < 2; k++) for (let j = 0; j < h - 3; j++) {
          const i = Math.round(j * 0.92) + 2, a = k ? w - 1 - i : i, d = k ? -1 : 1;
          s.p(a, j, col(j < 4 ? SL[9] : WD[4])); s.p(a + d, j, col(j < 4 ? SL[7] : WD[2]));
        }
        s.hl(w - 9, h - 4, 9, col(WD[3])); s.hl(w - 8, h - 3, 8, col(WD[2])); s.r(w - 6, h - 4, 4, 2, col(SL[9]));
        s.hl(0, h - 4, 9, col(WD[3])); s.hl(0, h - 3, 8, col(WD[2])); s.r(2, h - 4, 4, 2, col(SL[9]));
      }));
    });
    g.blit(st, x - (st.W >> 1), y);
    const m = V6.leo && V6.leo.gearMask ? V6.leo.gearMask() : null;
    if (!m) return;
    const ms = V6.sprite(m.rows, m.pal, { outline: INK });
    g.blit(ms, x - (ms.W >> 1), y + 8);
  }
  /** a woven rug lying on the floor: w wide at its far edge and a pixel wider
      each side every three rows, bands of cream, Groton Red and plum, a
      running diamond in the middle one, a fringe at both ends */
  const RUG = [0, 1, 2, 2, 3, 3, 3, 3, 3, 2, 2, 1, 0];
  function drawRug(g, x, y, w) {
    const C = [PL[6], PL[3], PL[7], PAL.groton[2]].map(col), dk = [PL[4], PL[2], PL[5], PAL.groton[1]].map(col);
    for (let j = 0; j < RUG.length; j++) {
      const out = Math.floor(j / 3), a = x - out, b = x + w + out, k = RUG[j];
      for (let i = a; i < b; i++) {
        let c = (i + j) % 7 === 0 ? dk[k] : C[k];
        if (k === 3 && Math.abs(((i - x + 600) % 12) - 6) + Math.abs(j - 6) === 3) c = C[2];
        g.p(i, y + j, c);
      }
      if (j & 1) { g.hl(a - 3, y + j, 3, C[2]); g.hl(b, y + j, 3, C[2]); }
    }
    g.hl(x - 5, y + RUG.length, w + 10, col(WD[0]));
  }
  /** the door, seen from inside: a frame, three planks, a Z brace, the latch;
      open, the night (or the day) outside and the leaf swung in toward us */
  const DOOR = { w: 16, h: 38 };
  function doorSprite(open, sky) {
    return once('door' + (open ? 'o' : 's') + sky, () => {
      const { w, h } = DOOR, S = V6.skyPal(sky);
      let s = V6.make(w, h, g => {
        g.r(0, 0, w, h, col(WD[3])); g.vl(w - 1, 0, h, col(WD[1]));
        if (open) {
          for (let y = 1; y < h; y++) g.hl(1, y, w - 2, col(y > h - 8 ? S.snow[1] : S.sky[Math.min(S.sky.length - 1, Math.floor(y / 7))]));
          g.hl(1, h - 8, w - 2, col(S.snow[2]));
          g.r(1, 1, 3, h - 1, col(WD[2])); g.vl(1, 1, h - 1, col(WD[4]));   // the leaf, in toward us
        } else {
          g.r(1, 1, w - 2, h - 1, col(WD[1]));
          for (const x of [5, 10]) g.vl(x, 1, h - 1, col(WD[0]));
          for (const y of [6, h - 7]) { g.hl(1, y, w - 2, col(WD[2])); g.hl(1, y + 1, w - 2, col(WD[0])); }
          for (let i = 0; i < w - 2; i++) { const y = Math.round(h - 8 - (h - 15) * i / (w - 3)); g.p(1 + i, y, col(WD[2])); g.p(1 + i, y + 1, col(WD[0])); }
          g.p(w - 4, 19, col(SL[8])); g.p(w - 3, 19, col(SL[6]));
        }
      });
      s = outline(s);
      s.ax = 1; s.ay = h + 1;
      return s;
    });
  }

  /* ------------------------------------------------------------ the shelf
     The wall case of what has been found. f = { cols, rows, pw, ih, w, h }: pw a
     compartment and one of its sides, ih the height inside; a board of 2 px
     under each row, 3 on top. have: which compartments are full. */
  /** the case of c x r compartments that fits in w x h art px, or null; as wide as a finger where there is room */
  function caseFor(c, r, w, h, px, most, least) {
    const pw = Math.min(clamp(Math.ceil(44 / px), 16, 22), Math.floor((w - 3) / c)), ih = Math.min(most || 15, Math.floor((h - 5) / r) - 2);
    return pw < (least || 13) || ih < 13 ? null : { cols: c, rows: r, pw, ih, w: c * pw + 3, h: r * (ih + 2) + 5 };
  }
  /** the inside of compartment k, from the case's own corner */
  const PATCH = [2, 3, 4, 4, 4, 4, 4, 3, 2];              // half the clean patch's width, from the board up
  const cellOf = (f, k) => ({ x: 2 + (k % f.cols) * f.pw, y: 4 + Math.floor(k / f.cols) * (f.ih + 2), w: f.pw - 1, h: f.ih });
  function caseSprite(f, have) {
    return once('case' + [f.cols, f.rows, f.pw, f.ih].join('x') + have.map(b => (b ? 1 : 0)).join(''), () => V6.make(f.w, f.h, g => {
      const w0 = col(WD[0]), w1 = col(WD[1]), w2 = col(WD[2]), w3 = col(WD[3]), w4 = col(WD[4]), dust = [col(PL[3]), col(PL[4])];
      g.r(0, 0, f.w, f.h, col(INK));
      g.r(1, 1, f.w - 2, f.h - 2, w3);
      g.hl(1, 1, f.w - 2, w4); g.hl(1, 2, f.w - 2, w3); g.hl(1, 3, f.w - 2, w1);        // the top board, and its shadow line
      for (let k = 0; k < f.cols * f.rows; k++) {
        const c = cellOf(f, k), full = have[k], mid = c.x + (c.w >> 1);
        g.r(c.x, c.y, c.w, c.h, w1);
        g.hl(c.x, c.y, c.w, w0); g.hl(c.x, c.y + 1, c.w, w0); g.vl(c.x, c.y, c.h, w0);  // the dark up under the board and beside it
        for (let x = c.x; x < c.x + c.w; x++) if (V6.bay(x, c.y + 2) < 0.5) g.p(x, c.y + 2, w0);
        g.hl(c.x, c.y + c.h, c.w, w4); g.hl(c.x, c.y + c.h + 1, c.w, w2);               // the board it stands on
        if (full) { for (let x = -4; x <= 5; x++) if ((mid + x + c.y) & 1) g.p(mid + x, c.y + c.h, w2); continue; }   // its shadow on the board
        /* nothing here: dust on the back and along the board, but for a clean round patch where a thing would stand */
        const patch = (dx, up) => k < have.length && up >= 0 && up < 9 && dx <= PATCH[up];       // past the last one nothing is missing: dust all over
        for (let y = c.y + 2; y < c.y + c.h; y++) for (let x = c.x + 1; x < c.x + c.w; x++) {
          const dx = Math.abs(x - mid), up = c.y + c.h - 1 - y;
          if (!patch(dx, up)) { if (y > c.y + 2 && V6.bay(x, y) < 0.44) g.p(x, y, w2); }
          else if ((!patch(dx + 1, up) || !patch(dx, up + 1) || !patch(dx, up - 1)) && (dx + up) & 1) g.p(x, y, dust[1]);
        }
        for (let x = c.x; x < c.x + c.w; x++) if (k >= have.length || Math.abs(x - mid) > 4) g.p(x, c.y + c.h, hash(x, k, 91) < 0.55 ? dust[1] : dust[0]);
      }
      for (let i = 1; i < f.cols; i++) for (let y = 4; y < f.h - 1; y++) if ((y - 4) % (f.ih + 2) < f.ih) g.p(1 + i * f.pw, y, w3);
      g.vl(1, 1, f.h - 2, w4); g.vl(f.w - 2, 2, f.h - 3, w2);                           // its two sides
      for (const x of [0, f.w - 1]) { g.p(x, 0, 0); g.p(x, f.h - 1, 0); }
    }));
  }

  /* ------------------------------------------------------------ his cocoa
     Seated as leo.js's sit, both hands round the mug: a hold that breathes,
     a sip (up, two swallows with his eyes shut, down), and the first reach to
     the couch's arm where the mug waits for him. The mug is drawn here, over
     his hands: MUG holds its middle per frame, from his feet, as he faces right. */
  const F = (d, o) => Object.assign({ d }, o || {});
  const SITF = { b: [-5, 4], hip: 4, sit: 1, ln: [[-6, -8], [-1, -8], [-1, -5]], lf: [[-4, -8], [2, -8], [2, -5]], thighs: 1 };
  const seated = o => Object.assign({}, SITF, o || {});
  const HOLD = { anAt: [-1, -12], afAt: [4, -12], hn: 'fist', hf: 'fist' };
  const MUG = {
    cocoa: [[2, -13], [2, -12], [2, -12], [2, -13]],
    cocoasip: [[3, -15], [3, -17], [3, -18], [3, -17], [3, -18], [3, -15]],
    cocoatake: [null, null, [6, -15]]
  };
  if (V6.leo && V6.leo.defineAction) {
    V6.leo.defineAction('cocoa', { loop: true, blink: true, look: true, still: 0, frames: [
      F(420, seated(HOLD)),
      F(420, seated(Object.assign({}, HOLD, { b: [-5, 5], anAt: [-1, -11], afAt: [4, -11] }))),
      F(420, seated(Object.assign({}, HOLD, { b: [-5, 5], anAt: [-1, -11], afAt: [4, -11], fl: 'r2' }))),
      F(420, seated(Object.assign({}, HOLD, { fl: 'r1' })))
    ] });
    const up = (dy, o) => seated(Object.assign({ anAt: [0, -12 + dy], afAt: [5, -12 + dy], hn: 'fist', hf: 'fist' }, o));
    V6.leo.defineAction('cocoasip', { loop: false, then: 'cocoa', still: 0, frames: [
      F(140, up(-2)), F(160, up(-4, { ey: 'h' })), F(420, up(-5, { h: [0, -1], ey: 'c' })), F(200, up(-4, { ey: 'c' })), F(420, up(-5, { h: [0, -1], ey: 'c' })), F(260, up(-2, { mouth: 'smile' }))
    ] });
    V6.leo.defineAction('cocoatake', { loop: false, then: 'cocoa', still: 0, frames: [
      F(220, seated({ an: [[1, 3], [6, 5]], af: [[1, 3], [5, 5]] })),
      F(220, seated({ lean: 3, h: [1, 0], es: [1, 1], anAt: [-1, -10], afAt: [9, -16], hf: 'open' })),
      F(180, seated({ lean: 1, anAt: [2, -13], afAt: [7, -14] }))
    ] });
  }

  /* ------------------------------------------------------------ the scene */
  V6.scene('arcade', {
    kind: 'arcade', title: 'Games', zoom: 1, fxIn: 'push', fxOut: 'push',      // through the hut's door and back out of it (main.js)
    create(ctx) { return create(ctx); }
  });

  function create(ctx) {
    const layer = ctx.layer;
    let W = V6.stage.W, H = V6.stage.H;
    let Lo = null, bg = null, bgKey = '';
    let list = [];                              // the game definitions, in order
    let spots = [];                             // { id, def, btn, desc }
    let sel = -1, shown = 0, cutAt = -9, nextCh = 0;
    let group = null, finds = [], pick = -1;    // the shelf: { id, e, btn, spr }, and the one pointed at
    let held = null, glints = [], glintT = 0;   // a finger's choice; the new ones still to glint
    let puff = null, puffs = 0;                 // the dust off a gap that was knocked on
    const broken = new Set();                   // previews that threw once are not asked again
    const L = V6.leo.make({ outfit: 'base', x: 0, y: 0, facing: -1, surface: 'wood' });   // his steps on the planks (sound.js)
    L.set('cocoa');
    const st = { walking: false, from: 0, to: 0, W: 0, doorUntil: -1, sipAt: 0, bed: null };
    const pose = { action: '', k: 0 };          // the frame he is on (the mug follows his hands)
    if (V6.leo.onFrame) V6.leo.onFrame((who, action, k) => { if (who === L && typeof k === 'number') { pose.action = action; pose.k = k; } });
    /** where his hands hold the mug now, from his feet, or null while it waits on the couch's arm */
    const inHand = () => { const m = MUG[L.action]; return m ? m[pose.action === L.action ? Math.min(m.length - 1, pose.k) : 0] : null; };   // his way in: from the door's x to the seat's, in a stage W wide

    /* ---------------------------------------------------- the choices */
    function sync() {
      const now = games();
      const ids = now.map(d => d.id).join(',');
      if (ids === spots.map(s => s.id).join(',')) { list = now; describe(); return false; }
      spots.forEach(s => { if (V6.ui.release) V6.ui.release(s.btn); s.btn.remove(); s.desc.remove(); });
      list = now;
      spots = list.map((def, k) => {
        const btn = V6.ui.hotspot(layer, {
          x: 0, y: 0, w: 8, h: 8, label: def.title, plate: 'top', className: 'hot--cart',
          onActivate: () => play(k),
          onEnter: () => { sel = k; },
          onLeave: () => { if (sel === k) sel = -1; }
        });
        btn.dataset.game = def.id;
        V6.hot.track(btn, 'arcade:' + def.id);
        const desc = document.createElement('span');
        desc.className = 'sr-only';
        desc.id = 'arcade-desc-' + def.id;
        layer.appendChild(desc);
        btn.setAttribute('aria-describedby', desc.id);
        return { id: def.id, def, btn, desc };
      });
      describe();
      if (shown >= list.length) shown = 0;
      return true;
    }
    /** each button's description: what you do, and the best when there is one */
    function describe() {
      spots.forEach(s => {
        const b = bestOf(s.def), t = [];
        if (s.def.line) t.push(s.def.line);
        if (b) t.push('Best ' + String(s.def.scoreLabel || 'score').toLowerCase() + ': ' + fmt(s.def, b) + '.');
        const text = t.join(' ');
        if (s.desc.textContent !== text) s.desc.textContent = text;
      });
    }
    const bestOf = def => (V6.games.best ? V6.games.best(def.id) : 0) || 0;
    function fmt(def, b) { try { return String(def.format(b)); } catch (e) { return String(b); } }
    function play(k) {
      const s = spots[k];
      if (s) { tune(k); V6.go({ view: 'games', game: s.id }); }   // the press itself squashes the cartridge (hot.track)
    }
    /** the set on a game's channel at once, without the static: the camera goes into its picture, or has just come out of it */
    const tune = k => { shown = k; cutAt = -9; nextCh = V6.t + K.attract; };
    const parting = () => {};      // that it is here has the shell draw one more frame before the way in, with the set tuned

    /* ---------------------------------------------------- the shelf's compartments */
    const SEC = V6.secrets || null;
    /* a finger has no hover: its first tap on what leads away shows the card (as in journey.js) */
    let finger = !!(window.matchMedia && matchMedia('(hover: none)').matches);
    document.addEventListener('pointerdown', e => { finger = e.pointerType === 'touch' || e.pointerType === 'pen'; }, true);
    document.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') finger = false; }, true);
    function syncFinds() {
      if (!SEC || !SEC.sprite) return;
      if (!group) {
        group = document.createElement('div');
        group.className = 'finds'; group.setAttribute('role', 'group'); group.setAttribute('aria-label', SEC.words.shelf);
        layer.appendChild(group);
        finds = SEC.list.map((e, k) => {
          const s = { id: e.id, e, k, spr: SEC.sprite(e.id), key: 'find:' + e.id };
          const b = s.btn = V6.ui.hotspot(group, { x: 0, y: 0, w: 8, h: 8, label: SEC.words.empty, plate: 'bottom',
            onEnter: () => { pick = k; for (const q of finds) if (q !== s) q.btn.classList.remove('on'); s.btn.classList.add('on'); fill(s); seatCard(s); }, onLeave: () => { if (pick === k) pick = -1; }, onActivate: ev => press(s, ev) });
          b.dataset.find = e.id;
          V6.hot.track(b, s.key);
          const part = c => { const p = document.createElement('span'); p.className = c; b._plate.appendChild(p); return p; };
          b._plate.textContent = '';
          s.t = part('card-t'); s.l = part('card-l'); s.a = part('card-a');
          s.desc = document.createElement('span'); s.desc.id = 'find-desc-' + e.id; s.desc.hidden = true;
          group.appendChild(s.desc); b.setAttribute('aria-describedby', s.desc.id);
          return s;
        });
      }
      finds.forEach(fill);
    }
    /** a compartment's card and its name: what is there, or a hint */
    function fill(s) {
      const W0 = SEC.words, is = s.there = SEC.found(s.id), act = is ? (finger ? W0.tap : W0.act) : '';
      s.t.textContent = is ? s.e.name : W0.empty; s.l.textContent = is ? s.e.line : s.e.hint; s.a.textContent = act; s.a.hidden = !act;
      s.btn.setAttribute('aria-label', s.t.textContent);
      s.desc.textContent = s.l.textContent + (is ? ' ' + W0.act + '.' : '');
    }
    /** its card, beside the case and never over it: the tail points at the compartment's column, or its row */
    function seatCard(s) {
      const f = Lo && Lo.finds, pl = s.btn._plate;
      if (!f || !pl) return;
      const px = V6.stage.px, T = V6.stage.T || 2, d = V6.stage.dpr || 1, c = boxOf(f, s.k), w = pl.offsetWidth, h = pl.offsetHeight;
      if (!w) return;
      const vw = document.documentElement.clientWidth || innerWidth, vh = innerHeight, gap = 3 * px, m = 4 * px, top = (Lo.top + 1) * px;
      const cx = (c.x + c.w / 2) * px, cy = (c.y + c.h / 2) * px, y1 = f.y * px - gap - h, y2 = (f.y + f.h) * px + gap;
      let side = f.side === 'rows' ? (s.k < f.cols ? 'top' : 'bottom') : f.side;
      if (side === 'top' && y1 < top) side = 'bottom'; else if (side === 'bottom' && y2 + h > vh - m && y1 >= top) side = 'top';
      let x = cx - w / 2, y = side === 'top' ? y1 : y2;
      if (side === 'left') { x = f.x * px - gap - w; y = cy - h / 2; }
      x = Math.max(m, Math.min(x, vw - m - w)); y = Math.max(top, Math.min(y, vh - m - h));
      for (const k of ['top', 'bottom', 'left', 'right']) pl.classList.toggle('plate--' + k, k === side);
      pl.dataset.side = side;
      if (side === 'left') pl.style.setProperty('--ty', clamp(Math.round((cy - y) / T - 1.5), 2, Math.round(h / T) - 5) * T + 'px');
      else pl.style.setProperty('--tx', clamp(Math.round((cx - x) / T - 1.5), 2, Math.round(w / T) - 5) * T + 'px');
      const at = v => Math.round(v * d) / d + 'px';
      pl.style.left = at(x - c.x * px); pl.style.top = at(y - c.y * px);
      s.left = pl.style.left; s.top = pl.style.top;
    }
    /** where compartment k is on the stage: its inside and the board under it */
    function boxOf(f, k) { const c = cellOf(f, k); return { x: f.x + c.x, y: f.y + c.y, w: c.w, h: c.h + 1 }; }
    function hold(s) {
      if (held && held !== s) held.btn.dispatchEvent(new Event('pointerleave'));
      held = s;
      if (s) s.btn.dispatchEvent(new Event('pointerenter'));
    }
    /** fingers are wider than a compartment: the nearest middle is the one meant */
    function nearest(ev, s) {
      let best = s, bd = 1e9;
      for (const q of finds) {
        const r = q.btn.getBoundingClientRect(), v = Math.hypot(ev.clientX - r.left - r.width / 2, ev.clientY - r.top - r.height / 2);
        if (v < bd) { bd = v; best = q; }
      }
      return best;
    }
    function press(s, ev) {
      const tap = finger && ev && ev.detail > 0;
      if (tap) {
        s = nearest(ev, s);
        const first = held !== s;
        hold(s);
        if (s.there && first) { V6.ui.say(s.e.name + '. ' + s.e.line + ' ' + SEC.words.tap + '.'); return; }
      }
      if (s.there) { V6.go(s.e.go); return; }
      /* nobody home: a knock on the back of it, and the dust comes off the board */
      V6.sound.play('step.wood', { rate: 1.35 });
      puff = V6.motion ? { k: s.k, age: 0, n: ++puffs } : null;
      if (tap) V6.ui.say(SEC.words.empty + '. ' + s.e.hint);
    }
    /** the dust off an empty board: a low cloud that opens to both sides, thins to motes and settles (0.6 s) */
    function drawPuff(g, f, dt) {
      const u = puff.age / 0.6, c = boxOf(f, puff.k), mid = c.x + (c.w >> 1), low = c.y + c.h - 2;
      puff.age += dt;
      if (u >= 1) { puff = null; return; }
      const o = 1 - (1 - u) * (1 - u), C = [PL[6], PL[5], PL[5], PL[4], PL[3]].map(col);
      for (let i = 0; i < 15; i++) {
        const a = i / 7 - 1, r = hash(i, puff.n, 17), q = hash(i, puff.n, 23);
        if (u > 0.55 + r * 0.45) continue;
        const x = Math.round(mid + a * (2 + o * (3 + r * 3))), y = Math.round(low - (1 - a * a) * 5 * o - q * 5 * Math.sin(u * Math.PI));
        const tone = C[Math.min(4, Math.floor(u * 5 + r * 0.9))];
        put(g, x, y, tone);
        if (u < 0.4 && q < 0.6) { put(g, x + 1, y, tone); put(g, x, y - 1, tone); }
      }
    }
    function drawFinds(g, t, dt) {
      const f = Lo.finds;
      if (!f) return;
      /* the fire is across the room: what faces it takes a little of its light, breathing with it */
      const lv = 0.34 + 0.26 * V6.fx.flicker(t, 7), warm = col(WD[4]), rose = col('#a8707e');
      for (let y = f.y + 2; y < f.y + f.h - 2; y++) {
        if (bt(f.x + 1, y) < lv) put(g, f.x + 1, y, rose);
        if ((y - f.y - 4) % (f.ih + 2) < f.ih) for (let i = 1; i < f.cols; i++) if (bt(f.x + 1 + i * f.pw, y) < lv) put(g, f.x + 1 + i * f.pw, y, warm);
      }
      /* the new ones glint once, one after the other, from when the room can be seen */
      if (glints.length && V6.motion && !st.walking && !(V6.ui.transitioning && V6.ui.transitioning()) && !document.querySelector('dialog[open]')) glintT += dt;
      let glow = null, age = 0;
      if (glints.length && glintT >= K.glint[0]) {
        age = glintT - K.glint[0]; glow = glints[0];
        const c = boxOf(f, glow.k);
        if (!glow.lit) { glow.lit = true; SEC.shown(glow.id); V6.hot.burst(c.x + (c.w >> 1) + 4, c.y + c.h - glow.spr.H + 1, { kind: 'sparkle', col: PAL.white }); }
        if (age > 0.32) { glints.shift(); glintT = K.glint[0] - K.glint[1]; }
      }
      const order = pick < 0 ? finds : finds.filter(s => s.k !== pick).concat(finds[pick]);     // the one pointed at last: its outline is over its neighbours
      for (const s of order) {
        const c = boxOf(f, s.k), x = c.x + (c.w >> 1), y = c.y + c.h - 1, lit = V6.hot.state(s.key).lit, focus = V6.hot.state(s.key).focus;
        if (s.there) {
          V6.hot.object(g, s.spr, x, y, t, { key: s.key, glint: false });
          if (s === glow) V6.hot.shine(g, s.spr, x, y, t, 0, { frame: Math.floor(age / 0.08) });
        } else if (lit) {
          g.box(c.x, c.y, c.w, c.h - 1, PAL.cream, true);
          if (focus) V6.hot.brackets(g, c.x, c.y, c.w, c.h - 1, t);
        }
      }
      if (puff) drawPuff(g, f, dt);
      /* somebody moved the card (a resize, the shell's own seat): put it back beside the case */
      const s = finds[pick];
      if (s && (s.btn._plate.style.left !== s.left || s.btn._plate.style.top !== s.top)) seatCard(s);
    }

    /* ---------------------------------------------------- layout
       Bottom up from the floor. Wide: the hearth at the left, its chimney to
       the ceiling; the crate, the set, the shelf and its cartridges in the
       middle, room above them for their plates under the HUD; the couch under
       the window and the door at the right. The set's screen is the largest
       4:3 that fits (K.screen). Tall: the hearth and the couch side by side
       on the floor, the mantel run on across the wall as a long shelf the set
       stands on, the cartridges over it, then the window and the rafters. A
       squarish stage too low for that keeps the wide order, tighter. */
    function lay() {
      W = V6.stage.W; H = V6.stage.H;
      const px = V6.stage.px || 2, T = V6.stage.T || 2, s = margins(px);
      const lo = { W, H, top: s.top, bottom: s.bottom };
      const narrow = W < 282 || H > W * 1.3;
      /* a plate's height (the pond's plateSize), its 3 px gap and the hotspot's 2 px pad, a pixel to spare */
      const plateH = Math.ceil((18 * T + T) / px) + 1 + 3 + 2 + 1;
      const FY = lo.FY = H - s.bottom - (narrow ? 6 : 4);
      /* the mantel's row; is there room over it for the set (30 rows of screen, 12 of cabinet) and the shelf? */
      const mantel = lo.mantel = FY - HEARTH.h - 6;
      const tall = lo.tall = narrow && mantel - s.top - 49 - plateH >= K.screen[0];
      const n = list.length, cw = CW + 2;
      const left = narrow ? 5 : W >= 330 ? 86 : 72, right = narrow ? 5 : W >= 310 ? 88 : 64;
      const gap = clamp(Math.floor((W - left - right - 14 - n * cw) / Math.max(1, n - 1)), 2, tall ? 8 : K.gap);
      const rowW = n * cw + Math.max(0, n - 1) * gap;
      /* the screen: what is left once the crate (or the mantel), the cabinet,
         the plank, the cartridge (30 with its outline) and its plate are in */
      const foot = tall ? mantel : FY - 9;
      let sh = clamp(foot - 1 - s.top - 47 - plateH - (tall ? 44 : 0), K.screen[0], K.screen[1]);   // 44: the window over the shelf
      sh -= sh % 3;
      let sw = Math.round(sh * 4 / 3);
      const most = tall ? W - 40 : narrow ? W - HEARTH.w - COUCH.w - 40 : 999;   // beside the hearth and the couch
      if (sw > most) { sw = Math.max(24, most); sw -= sw % 4; sh = Math.round(sw * 3 / 4); }
      const tvW = sw + 22 + 2, crateW = sw + 12, shelfW = Math.max(rowW + 12, 40);
      const clusterW = Math.max(shelfW + 2, tvW);
      /* the stack's centre */
      let cx = Math.round(W / 2);
      if (!narrow) cx = clamp(Math.round(W / 2 - 6), left + (clusterW >> 1), W - right - (clusterW >> 1));
      else if (!tall) cx = Math.round((HEARTH.w + 4 + W - COUCH.w - 4) / 2);
      if (!narrow && finds.length > 12) cx -= clamp(cx + (clusterW >> 1) - (W - 93), 0, 6);      // seven compartments beside the cartridges need 87 px (shelfRoom)
      lo.cx = cx;
      const tvFoot = foot - 1;
      lo.crate = tall ? null : { x: cx - (crateW >> 1), y: FY, w: crateW, h: 9 };
      lo.tv = { x: cx - (tvW >> 1), y: tvFoot, sw, sh, w: tvW, h: sh + 11 };
      lo.tv.sx = lo.tv.x + 5; lo.tv.sy = tvFoot - (sh + 11) + 5;
      lo.tag = tall ? { x: lo.tv.x, y: mantel + 13, w: tvW, h: 9 } : lo.crate;   // where the best score hangs
      const tvTop = tvFoot - (sh + 11) - 1;
      const sx = narrow ? Math.round(W / 2) : cx;                         // the shelf's middle
      lo.shelf = { x: sx - (shelfW >> 1), y: tvTop - 7, w: shelfW };   // the plank's top outline: the cartridges' feet
      lo.carts = list.map((d, k) => ({ x: sx - (rowW >> 1) + k * (cw + gap) + (cw >> 1), y: lo.shelf.y }));
      lo.cartTop = lo.shelf.y - CH - 1;
      /* the hearth and its chimney, the couch */
      const cl = sx - (clusterW >> 1), cr = cx + (clusterW >> 1);
      const hx = narrow ? 5 : clamp(cl - HEARTH.w - 7, 5, 24);
      const [bx, by, bw, bh] = HEARTH.box;
      lo.hearth = { x: hx, y: FY, cx: hx + bx + (bw >> 1), fy: FY - HEARTH.h + by + bh - 1, bx: hx + bx, by: FY - HEARTH.h + by, bw, bh };
      lo.chimney = { x: hx + 8, w: HEARTH.w - 16 };
      lo.plank = tall ? { x: 2, y: mantel, w: W - 6 } : { x: hx - 3, y: mantel, w: HEARTH.w + 6 };
      lo.couch = { x: narrow ? W - COUCH.w - 5 : Math.min(cr + 4, W - COUCH.w - 5), y: FY + 1, w: COUCH.w };
      lo.seat = { x: lo.couch.x + K.seat, y: FY + K.lane };
      lo.rest = { x: lo.couch.x + 4, y: lo.couch.y - COUCH.h + 6 };        // the arm the mug waits on
      const cEnd = lo.couch.x + COUCH.w + 1;
      lo.door = !narrow && W - cEnd >= DOOR.w + 5 ? { x: W - 4 - DOOR.w - 2, y: FY } : null;
      /* between the hearth and the set: the firewood, and his skates drying */
      const free = (tall ? lo.couch.x : lo.crate.x) - (hx + HEARTH.w + 2);
      lo.basket = free >= 26 ? { x: hx + HEARTH.w + 3, y: FY + 1 } : null;
      lo.skates = null;
      const rugW = clamp((tall ? 74 : 104), 40, W - 24);
      lo.rug = { x: tall ? W - rugW - 17 : clamp(Math.round((lo.crate.x + lo.couch.x + 20) / 2 - rugW / 2 + 14), 14, W - rugW - 14), y: FY + 7, w: rugW };
      if (tall) {
        /* the window just above the cartridges' plates, the tie beam over it,
           the rafters of the gable up from the side walls */
        const room = lo.cartTop - plateH - 6 - (s.top + 8);              // a short stage has a smaller window
        const ww = Math.max(36, Math.min(clamp(W - 70, 48, 84), Math.round(room / 0.66))), wh = Math.round(ww * 0.66);
        const wl = lo.chimney.x + lo.chimney.w + 10;                      // clear of the chimney, its curtains too
        lo.win = room < 26 ? null : { x: Math.min(W - ww - 10, Math.max(wl, Math.round((wl + W - 34 - ww) / 2))), y: Math.max(s.top + 8, lo.cartTop - plateH - 10 - wh), w: ww, h: wh };
        const tie = (lo.win ? lo.win.y : s.top + 22) - 16;
        lo.gable = { tie, peak: tie - 6 - Math.floor((W >> 1) / 2) };
        if (lo.win && lo.win.x + ww + 26 < W) lo.skates = { x: Math.round((lo.win.x + ww + W) / 2) + 1, y: lo.win.y + 6 };
      } else {
        /* a stage with room to spare above the shelf (a squarish window) shows
           the gable too, its tie beam 56 px over the cartridges' plates */
        const tie = lo.cartTop - plateH - 56;
        lo.gable = tie - 6 - Math.floor((W >> 1) / 2) > s.top - 30 ? { tie, peak: tie - 6 - Math.floor((W >> 1) / 2) } : null;
        const below = lo.gable ? tie + 14 : s.top + 14, ww = 40, wh = 30;
        /* the window over the couch, halfway between the lights and his head; none where the shelf runs over it */
        const wx = clamp(lo.couch.x + (COUCH.w >> 1) - (ww >> 1), cr + 6, W - ww - 10);
        lo.win = narrow ? null : { x: wx, y: Math.max(below, Math.round((below + FY - 40 - wh) / 2)), w: ww, h: wh };
        const gapL = cl - (lo.chimney.x + lo.chimney.w);
        if (gapL >= 30) lo.skates = { x: lo.chimney.x + lo.chimney.w + (gapL >> 1), y: Math.round((s.top + FY) / 2) - 22 };
      }
      lo.ceil = lo.gable ? 0 : Math.max(3, s.top - 4);
      lo.lights = lo.gable ? lo.gable.tie + 3 : lo.ceil + 6;
      lo.finds = finds.length ? shelfRoom(lo, px, plateH, cr) : null;
      /* the crossed sticks and his mask on the chimney: over the mantel, or on a tall stage up beside the window */
      const cx0 = lo.chimney.x + (lo.chimney.w >> 1);
      lo.crest = tall ? (lo.win && lo.win.h >= 36 ? { x: cx0, y: lo.win.y + Math.round((lo.win.h - 35) / 2) } : null)
        : mantel - (lo.gable ? lo.gable.tie : s.top) >= 60 && lo.shelf.x > lo.chimney.x + lo.chimney.w - 4 ? { x: cx0, y: mantel - 50 } : null;
      lo.key = [W, H, s.top, s.bottom, sw, list.map(d => d.id).join('.')].join(',');
      Lo = lo;
      placeSpots();                          // the room's picture is made again only when lo.key says so (buildBg)
      /* on his way in: the HUD settling moves the room a few rows, and he walks
         on to where the couch is now; another window, and he is on it already */
      if (st.walking && st.W === W) { if (!st.enter && st.to !== lo.seat.x) toSeat(); return; }
      if (st.walking) { st.walking = st.enter = false; st.doorUntil = -1; L.set('cocoa'); }
      seatHim();
    }
    /** the wall case's place (the header, THE SHELF): { x, y, side, ...caseFor }, or null.
        It may lower, shorten or shift the window (lo.win); nothing else moves for it */
    function shelfRoom(lo, px, plateH, cr) {
      const n = finds.length, w = lo.win, hang = lo.lights + 11, head = lo.FY - 30;      // under the lights' lowest glow; over his hair on the couch
      const at = (c, x, y, side) => Object.assign(c, { x: Math.round(x), y: Math.round(y), side });
      const more = n > 12;                                                             // 13 to 15 of them: a wider or a taller case, its last compartments bare
      const grid = (list, rw, rh, most) => {                                            // a px narrower a compartment before there is no case at all
        for (const least of more ? [13, 12] : [13]) for (const [c, r] of list) { const k = c * r >= n ? caseFor(c, r, rw, rh, px, most, least) : null; if (k) return k; }
        return null;
      };
      if (!w) return null;
      if (lo.tall) {
        /* between the window and the cartridges, in line with their shelf */
        const c = grid(more ? [[7, 2], [8, 2]] : [[6, 2]], W - 16, 99, 14), y = c ? lo.cartTop - 4 - c.h : 0, room = c ? y - 3 - 3 - w.y : 0;   // the window's rows, its sill off
        if (c && room >= 30) { w.h = Math.min(w.h, room); return at(c, (W - c.w) / 2, y, 'rows'); }
        /* or beside the window, where the skates would hang */
        const list = more ? [[5, 3], [3, 5], [4, 4]] : [[4, 3], [3, 4]], high = lo.cartTop - 4 - hang;
        let x = w.x + w.w + 10, b = grid(list, W - 3 - x, high);
        if (!b && more) {                                                                // the window moves towards the chimney for it
          const wl = lo.chimney.x + lo.chimney.w + 10;
          b = grid(list, W - 3 - (wl + w.w + 10), high);
          if (b) { w.x = Math.max(wl, Math.min(w.x, W - 3 - b.w - 10 - w.w)); x = w.x + w.w + 10; }
        }
        if (!b) return null;
        lo.skates = null;
        return at(b, (x + W - 3 - b.w) / 2, (hang + lo.cartTop - 4 - b.h) / 2, 'left');
      }
      const end = lo.door ? lo.door.y - DOOR.h - 5 : lo.couch.y - 27;
      /* beside the window, over the door: the window makes room to the left when it has to */
      for (const [a, b, m] of [[7, 5, 4], [2, 2, 3]]) {                    // px of air: before the window, after it, by the edge
        const x0 = cr + 1 + a + 6, c = grid(more ? [[3, 5], [4, 4], [5, 3], [7, 2]] : [[3, 4], [4, 3], [6, 2]], W - m - (x0 + w.w + 6 + b), end - hang);
        if (!c || (m === 3 && c.rows > (more ? 3 : 2))) continue;
        w.x = Math.max(x0, Math.min(w.x, W - m - c.w - b - 6 - w.w));
        const from = w.x + w.w + 6 + b;
        return at(c, Math.min(W - m - c.w, (from + W - m - c.w) / 2 + 1), (hang + end - c.h) / 2, 'left');
      }
      /* a very wide, low window: no height over the door, but a bare wall between the couch and the door */
      if (lo.door) {
        const air = more ? 2 : 4, x0 = Math.max(w.x + w.w + 6, lo.couch.x + COUCH.w) + air, x1 = lo.door.x - air - 1, c = grid(more ? [[3, 5], [4, 4], [5, 3]] : [[3, 4], [4, 3]], x1 - x0, lo.FY - 16 - hang);
        if (c) return at(c, (x0 + x1 - c.w) / 2, hang + 1, 'left');
      }
      /* over the window, in line with the cartridges; the window comes down behind the couch */
      const rw = W - 3 - (cr + 3);
      for (const [most, list] of more ? [[14, [[7, 2]]], [13, [[7, 2]]], [14, [[5, 3]]], [13, [[5, 3]]]] : [[14, [[6, 2], [4, 3]]], [13, [[6, 2], [4, 3]]]]) {
        const c = grid(list, rw, 60, most);
        if (!c) continue;
        const y = Math.max(hang, Math.min(lo.cartTop, head - 32 - 7 - c.h)), wy = y + c.h + 6, wh = Math.min(30, head + 2 - 3 - wy);
        if (wh < 24) continue;
        w.y = wy; w.h = wh;
        return at(c, cr + 3 + (rw - c.w) / 2, y, 'bottom');
      }
      return null;
    }
    /* the rows the HUD covers. In a low window (a phone held sideways) the
       variation window, open, would leave no room for the room: it opens over
       it there, and only its button counts */
    function margins(px) {
      const s = V6.ui.safe ? V6.ui.safe() : { top: 0, bottom: 0 }, t = document.getElementById('vars-toggle');
      if (innerHeight >= 620 || !t || !t.getClientRects().length) return s;
      const r = t.getBoundingClientRect();
      if (r.top < innerHeight / 2) return s;
      return { top: s.top, bottom: Math.min(s.bottom, Math.ceil((innerHeight - r.top) / px) + 2) };
    }
    function placeSpots() {
      if (!Lo) return;
      spots.forEach((s, k) => {
        const c = Lo.carts[k];
        if (!c) return;
        const b = V6.hot.box(cartSprite(s.def, k, ''), c.x, c.y, 2);
        V6.ui.move(s.btn, b.x, b.y, b.w, b.h);
      });
      const f = Lo.finds;
      if (!group) return;
      group.hidden = !f;
      if (!f) { hold(null); return; }
      finds.forEach(s => { const c = boxOf(f, s.k); V6.ui.move(s.btn, c.x, c.y, c.w, c.h); if (s.btn.v6on) seatCard(s); });
    }
    function seatHim() {
      L.x = Lo.seat.x; L.y = Lo.seat.y; L.facing = -1;
      if (!/^(sit|cocoa)/.test(L.action)) L.set('cocoa');
    }

    /* ---------------------------------------------------- the cached room */
    function buildBg() {
      const lo = Lo, sky = V6.sky;
      const key = lo.key + '|' + sky + '|' + finds.map(s => (s.there ? 1 : 0)).join('');
      if (bg && bgKey === key) return;
      bgKey = key;
      if (!bg || bg.W !== W || bg.H !== H) bg = new V6.Surface(W, H);
      const g = bg, S = V6.skyPal(sky), day = sky === 'day';
      const w0 = col(WD[0]), w1 = col(WD[1]), w2 = col(WD[2]), w3 = col(WD[3]);
      /* the walls: boards 7 px wide, 1 px seams, a butt joint on some; a step
         lighter by day (the window lets the day in) */
      const base = day ? w2 : w1, seam = day ? w1 : w0;
      for (let x = 0; x < W; x++) {
        const b = Math.floor(x / 7), k = x % 7;
        const j1 = Math.floor(hash(b, 1, 31) * H), j2 = Math.floor(hash(b, 2, 31) * H);
        for (let y = 0; y < lo.FY; y++) g.buf[y * W + x] = k === 0 || ((y === j1 || y === j2) && k < 6) ? seam : base;
      }
      /* the chimney, up the wall and through the roof */
      const ch = lo.chimney;
      stones(g, ch.x, 0, ch.w, lo.mantel, 127);
      g.vl(ch.x - 1, 0, lo.mantel, col(INK)); g.vl(ch.x + ch.w, 0, lo.mantel, col(INK));
      /* the roof: a beam along the top (wide), the rafters of the gable (tall) */
      if (lo.gable) {
        /* the sloped ceiling over the rafters: planks running down the slope
           on each side (seams parallel to the rafter, 6 px apart), in the dark */
        const pk = lo.gable.peak, cx2 = W >> 1, p0 = col(PL[0]);
        for (let x = 0; x < W; x++) {
          const r = pk + Math.floor(Math.abs(x - cx2) / 2), side = x < cx2 ? 1 : -1;
          for (let y = 0; y < Math.min(r, lo.FY); y++) {
            const d = (y - pk) * 2 + side * (x - cx2);          // constant along a line parallel to the rafter
            g.buf[y * W + x] = ((d % 12) + 12) % 12 < 2 ? p0 : w0;
          }
          for (let y = Math.max(0, r); y < r + 3 && y < lo.FY; y++) g.buf[y * W + x] = y === r ? w3 : y === r + 1 ? w2 : w0;
        }
        const tie = lo.gable.tie;
        g.r(0, tie, W, 3, w0); g.hl(0, tie, W, w2);            // the tie beam
      } else {
        g.r(0, 0, W, lo.ceil + 4, w0);
        g.hl(0, lo.ceil + 3, W, w2); g.hl(0, lo.ceil + 4, W, w0);
        for (let x = 0; x < W; x++) if ((x + lo.ceil) & 1) g.p(x, lo.ceil + 5, w0);     // its shadow, a checker
      }
      /* the floor: a lit edge, then boards across the room, wider and longer
         toward us (3 rows by the wall, 12 at our feet), darker past the first
         two; each with its seam, its staggered butt joints (a nail on each
         side) and a few short lines of grain, a shade off the board */
      g.hl(0, lo.FY, W, w3);
      for (let y = lo.FY + 1, row = 0; y < H; row++) {
        const h = Math.min(12, 3 + Math.floor(row * 0.8)), near = row < 2, face = near ? w2 : w1, dark = near ? w1 : w0;
        const len = 16 + row * 9;
        g.r(0, y, W, h, face);
        g.hl(0, y + h - 1, W, dark);
        for (let i = 0; i < Math.ceil(W / len) + 1; i++) {
          const x = Math.round((i + hash(row, 1, 37)) * len) - (len >> 1) + Math.floor(hash(i, row, 38) * 5);
          g.vl(x, y, h - 1, dark);
          if (h > 5) { g.p(x - 2, y + 1, dark); g.p(x + 2, y + 1, dark); }
          if (h > 4) for (let q = 0; q < (hash(i, row, 44) < 0.45 ? 2 : 1); q++) {
            const gx = x + 5 + Math.floor(hash(i, row, 39 + q) * (len - 16)), gl = 4 + Math.floor(hash(i, row, 41 + q) * 9);
            g.hl(gx, y + 1 + Math.floor(hash(i, row, 43 + q) * (h - 3)), gl, q ? w2 : dark);
          }
        }
        y += h;
      }
      g.r(0, lo.FY - 2, W, 2, w0); g.hl(0, lo.FY - 2, W, w2);           // the skirting board
      /* the window onto the pond */
      if (lo.win) drawWindow(g, lo.win, sky);
      /* the hearth, the mantel and what stands on it */
      g.spr(hearthSprite(), lo.hearth.x, lo.FY);
      g.spr(mantelSprite(lo.plank.w), lo.plank.x, lo.plank.y);
      if (lo.crest) drawCrest(g, lo.crest.x, lo.crest.y);
      g.spr(lanternSprite(), lo.plank.x + 7, lo.plank.y);
      g.spr(candleSprite(), lo.tall ? lo.plank.x + lo.plank.w - 8 : lo.plank.x + lo.plank.w - 9, lo.plank.y);
      if (lo.basket) g.spr(basketSprite(), lo.basket.x, lo.basket.y);
      if (lo.skates) drawSkates(g, lo.skates.x, lo.skates.y);
      if (lo.rug.y + 4 < H) drawRug(g, lo.rug.x, lo.rug.y, lo.rug.w);
      if (lo.door) g.spr(doorSprite(false, sky), lo.door.x, lo.FY);
      g.spr(couchSprite(), lo.couch.x, lo.couch.y);
      g.dim(lo.couch.x + 2, lo.couch.y + 1, lo.couch.w - 4, 1, w0);        // its shadow on the boards
      /* the wall case and its shadow on the boards */
      if (lo.finds) {
        const f = lo.finds;
        for (let y = f.y + 3; y < f.y + f.h + 2; y++) for (let x = f.x + 2; x < f.x + f.w + 2; x++) if (x >= f.x + f.w || y >= f.y + f.h) g.p(x, y, w0);
        g.blit(caseSprite(f, finds.map(s => s.there)), f.x, f.y);
      }
      /* the shelf, the set and its crate; the string the lights hang on */
      g.spr(plankSprite(lo.shelf.w), lo.shelf.x, lo.shelf.y);
      if (lo.crate) g.spr(crateSprite(lo.crate.w, lo.crate.h), lo.crate.x, lo.crate.y);
      g.spr(tvSprite(lo.tv.sw, lo.tv.sh), lo.tv.x, lo.tv.y);
      const cord = col(PL[1]);
      for (let x = 0; x < W; x++) g.p(x, lightY(x), cord);
    }
    /* the string of lights: swags of K.swag px between nails on the beam */
    const lightY = x => { const u = (x % 46) / 46; return Lo.lights + Math.round(5 * 4 * u * (1 - u)); };
    /* the window: a frame lit top and left, four panes onto the pond at the
       current sky: its bands, a few stars and the moon by night, the far
       shore's pines, the snowy bank, the ice and the net on it; snow falls
       past it each frame (frame()) */
    function drawWindow(g, w, sky) {
      const S = V6.skyPal(sky), night = sky === 'night', day = sky === 'day';
      const x0 = w.x + 2, y0 = w.y + 2, vw = w.w - 4, vh = w.h - 4, hz = y0 + Math.round(vh * 0.6);
      for (let y = y0; y < hz; y++) {
        const u = (y - y0) / Math.max(1, hz - y0), k = Math.min(S.sky.length - 1, Math.floor(u * S.sky.length));
        const k2 = Math.min(S.sky.length - 1, k + 1), seam = u * S.sky.length - k > 0.8;
        for (let x = x0; x < x0 + vw; x++) g.p(x, y, seam && ((x + y) & 1) ? S.sky[k2] : S.sky[k]);
      }
      if (night) for (let i = 0; i < 5; i++) g.p(x0 + 2 + Math.floor(hash(i, 1, 71) * (vw - 4)), y0 + 1 + Math.floor(hash(i, 2, 71) * (hz - y0 - 6)), S.star[i % 2 ? 2 : 1]);
      if (!day) V6.fx.moon(g, x0 + vw - (w.w > 60 ? 17 : 11), y0 + (w.w > 60 ? 8 : 6), { r: 2, phase: 'full', sky, halo: false });
      g.push(0, 0, [x0, y0, vw, vh]);                                    // the far pines, inside the glass
      for (let x = x0 + 1; x < x0 + vw + 3; x += 3 + Math.floor(hash(x, 5, 71) * 3)) {
        const ph = 4 + Math.floor(hash(x, 3, 71) * 5);
        for (let j = 0; j < ph; j++) { const hw = Math.floor(j / 2); g.hl(x - hw, hz - ph + j, hw * 2 + 1, S.tree[day ? 2 : 1]); }
      }
      g.pop();
      g.hl(x0, hz, vw, S.snow[2]); g.hl(x0, hz + 1, vw, S.snow[1]);
      for (let y = hz + 2; y < y0 + vh; y++) g.hl(x0, y, vw, y === hz + 2 ? S.ice[1] : S.ice[0]);
      const nx = x0 + (vw >> 2), ny = hz + 4;                             // the net, out on the ice
      if (ny + 2 < y0 + vh) { g.hl(nx, ny, 5, FL[2]); g.vl(nx, ny, 3, FL[2]); g.vl(nx + 4, ny, 3, FL[2]); g.hl(nx + 1, ny + 1, 3, SL[7]); }
      /* the frame and the muntins */
      g.box(w.x, w.y, w.w, w.h, col(INK));
      g.box(w.x + 1, w.y + 1, w.w - 2, w.h - 2, col(WD[3]));
      g.hl(w.x + 1, w.y + 1, w.w - 2, col(WD[4])); g.vl(w.x + 1, w.y + 1, w.h - 2, col(WD[4]));
      const mx = w.x + (w.w >> 1), my = w.y + (w.h >> 1);
      g.vl(mx, w.y + 2, w.h - 4, col(WD[3])); g.hl(w.x + 2, my, w.w - 4, col(WD[3]));
      g.box(w.x - 3, w.y + w.h - 1, w.w + 6, 4, col(INK));                // the sill
      g.r(w.x - 2, w.y + w.h, w.w + 4, 2, col(WD[3])); g.hl(w.x - 2, w.y + w.h + 1, w.w + 4, col(WD[2]));
      /* curtains, tied back: folds of pale cloth from a rod over the frame, in at the tie, out again at the sill */
      const cwid = w.w > 60 ? 11 : 8, tieY = Math.round(w.h * 0.62);
      for (let y = 0; y < w.h + 2; y++) {
        const u = y < tieY ? y / tieY : 1 - (y - tieY) / (w.h + 2 - tieY), n = Math.round(cwid - (cwid - 3) * u * u);
        for (let i = 0; i < n; i++) {
          const c = y === tieY ? PAL.groton[2] : i === n - 1 ? INK : (i + (y >> 3)) % 4 === 0 ? PL[4] : (i + (y >> 3)) % 4 === 3 ? PL[5] : PL[6];
          g.p(w.x - 3 + i, w.y - 1 + y, col(c)); g.p(w.x + w.w + 2 - i, w.y - 1 + y, col(c));
        }
      }
      g.r(w.x - 6, w.y - 4, w.w + 12, 3, col(INK)); g.hl(w.x - 5, w.y - 3, w.w + 10, col(WD[4]));
      g.p(w.x - 6, w.y - 3, col(WD[4])); g.p(w.x + w.w + 5, w.y - 3, col(WD[4]));
    }

    /* ---------------------------------------------------- the hearth's fire and light
       A fire twice the size of the campfire outside: five tongues, each a
       tapering body that leans and stretches on its own beat (8 frames of
       83 ms, painted once), in the campfire's five tones, palest low in the
       middle; pieces break off the tips. Its light falls on the boards, the
       floor, the rug and the stone in three rings with dithered edges,
       breathing a pixel on fx.flicker; motion off: a still. */
    const FIRE_N = 8, FIRES = [];
    function fireFrame(k) {
      if (FIRES[k]) return FIRES[k];
      const w = 34, h = 31, T = [[-11, 6, 14, 0.1], [-6, 8, 22, 0.45], [0, 10, 29, 0.8], [7, 8, 21, 0.2], [12, 6, 13, 0.62]];
      const tone = [FL[0], FL[1], FL[2], FL[3], FL[4], FL[5]].map(col), s = new V6.Surface(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const up = h - 1 - y;
        let v = 0;
        for (const [tx, tw, th, ph] of T) {
          const a = 2 * Math.PI * (k / FIRE_N + ph), hh = th * (1 + 0.14 * Math.sin(a)), u = up / hh;
          if (u >= 1) continue;
          const lean = Math.sin(a + up * 0.24) * 2.4 * u, half = tw * Math.pow(1 - u, 0.72) * (up < 2 ? 0.86 : 1);
          v = Math.max(v, (1 - Math.abs(x - 17 - tx - lean) / Math.max(0.6, half)) * (1 - u * 0.62));
        }
        if (v > 0) s.buf[y * w + x] = tone[v > 0.74 && up < 13 ? 5 : v > 0.56 ? 4 : v > 0.34 ? 3 : v > 0.14 ? 2 : 1];
      }
      /* the pieces off the tips: rising, cooling, gone by the next beat */
      const a = k / FIRE_N;
      for (const [tx, ph, y0] of [[2, 0, 8], [-6, 0.5, 13], [8, 0.3, 14]]) {
        const u = (a + ph) % 1, y = Math.round(y0 - u * 9), x = 17 + tx + Math.round(Math.sin(u * 5) * 1.5);
        if (y < 0 || u > 0.8) continue;
        s.p(x, y, tone[u < 0.4 ? 2 : 1]); if (u < 0.4) s.p(x, y + 1, tone[2]);
      }
      return (FIRES[k] = s);
    }
    function drawFire(g, t) {
      const hr = Lo.hearth, k = V6.motion ? Math.floor(t / K.fire) % FIRE_N : 2, f = fireFrame(k);
      g.push(0, 0, [hr.bx, hr.by, hr.bw, hr.bh]);
      for (let y = 0; y < hr.bh; y++) { const o = (hr.by + y) * W + hr.bx; g.buf.set(bg.buf.subarray(o, o + hr.bw), o); }   // its own dark, not the room's light
      /* the back of the firebox glows, the coals under the logs */
      for (let y = 4; y < hr.bh - 3; y++) for (let x = 1; x < hr.bw - 1; x++) {
        const d = Math.hypot((x - hr.bw / 2) / 17, (y - hr.bh) / 27);
        if (d < 1 - V6.bay(x, y) * 0.35 && (d < 0.72 || ((x + y) & 1))) put(g, hr.bx + x, hr.by + y, col(d < 0.7 ? FL[0] : PAL.flameDeep));
      }
      g.blit(f, hr.cx - 17, hr.fy - f.H - 3);
      g.spr(logsSprite(), hr.cx, hr.fy);
      const on = V6.motion ? Math.floor(t / 0.19) : 0;
      for (let i = -12; i <= 12; i += 2) { const v = hash(i, on, 62); put(g, hr.cx + i, hr.fy - 5 - (i & 2 ? 1 : 0), col(v < 0.35 ? FL[3] : v < 0.75 ? FL[2] : FL[1])); }
      /* a low tongue in front of the logs, so they burn rather than lie there */
      for (let i = -7; i <= 7; i++) {
        const q = Math.round((2.6 + 1.6 * Math.sin(i * 1.7 + k * 0.785)) * (1 - Math.abs(i) / 9));
        for (let j = 0; j < q; j++) put(g, hr.cx + i, hr.fy - 4 - j, col(j === q - 1 ? FL[2] : j ? FL[3] : FL[4]));
      }
      g.pop();
      /* sparks up the chimney's mouth */
      if (V6.motion) for (let q = 0; q < 3; q++) {
        const u = (t * 0.55 + q * 0.37) % 1, n = Math.floor(t * 0.55 + q * 0.37);
        const x = hr.cx + Math.round((hash(n, q, 9) - 0.5) * 16 + Math.sin(u * 6 + q) * 2), y = hr.fy - 14 - Math.round(u * 17);
        if (y > hr.by && u < 0.9) put(g, x, y, col(u < 0.4 ? FL[4] : u < 0.7 ? FL[3] : FL[2]));
      }
      /* the lantern's flame and the candles' */
      const flick = V6.motion ? Math.floor(t * 7) : 0, P = Lo.plank;
      const wick = (x, y, sd) => { const v = hash(flick, sd, 5); put(g, x, y, col(FL[3])); put(g, x, y - 1, col(FL[4])); if (v > 0.35) put(g, x + (v > 0.75 ? 1 : 0), y - 2, col(FL[3])); };
      const lx = P.x + 7, ly = P.y;
      put(g, lx - 1, ly - 3, col(hash(flick, 1, 5) > 0.5 ? FL[4] : FL[3])); put(g, lx + 1, ly - 3, col(hash(flick, 2, 5) > 0.5 ? FL[3] : FL[4]));
      wick(P.x + P.w - (Lo.tall ? 8 : 9), P.y - 6, 3);
    }
    let LIT = null;
    function litMap() {
      if (LIT) return LIT;
      const m = {}, up = (R, n) => { R = R.map(col); for (let i = 0; i < R.length - (n || 0); i++) m[R[i]] = [1, 2, 3].map(k => R[Math.min(R.length - 1, i + k)]); };
      up([PL[0], WD[0], WD[1], WD[2], WD[3], WD[4], PAL.skin[1]]);
      up([SL[1], PL[2], PL[3], PL[4], PL[5]]);                               // stone takes the fire's warmth
      up([SL[2], PL[3], '#7a5a6a', PL[4]]); up([SL[3], '#7a5a6a', PL[4], '#a8707e']);
      up([SL[4], PL[4], '#a8707e', PL[5]]); up([SL[5], '#a8707e', PL[5], '#e89898']); up([SL[6], PL[5], '#e89898', PL[6]]);
      for (const c of [PL[1], PL[2]]) m[col(c)] = [col(PL[2]), col(PL[3]), col(PL[4])];
      delete m[col(INK)];
      return (LIT = m);
    }
    const bt = (x, y) => V6.bay(x, y);
    function hearthLight(g, t) {
      const map = litMap(), hr = Lo.hearth, cx = hr.cx, cy = hr.fy - 8, f0 = Math.round(V6.fx.flicker(t, 7)), f1 = Math.round(V6.fx.flicker(t - 0.11, 7));
      const R = [24 + f0, 42 + f0, 66 + f1], E = [5, 8, 13], RX = R[2] + E[2], b = g.buf;
      const y0 = Math.max(0, cy - Math.round(RX * 0.8)), y1 = Math.min(H - 1, cy + Math.round(RX * 0.8));
      for (let y = y0; y <= y1; y++) {
        const dy = (y - cy) / 0.8, dy2 = dy * dy;
        for (let x = Math.max(0, cx - RX), x1 = Math.min(W - 1, cx + RX); x <= x1; x++) {
          const d2 = (x - cx) * (x - cx) + dy2;
          if (d2 >= RX * RX) continue;
          const to = map[b[y * W + x]];
          if (!to) continue;
          const d = Math.sqrt(d2), th = bt(x, y);
          let z = 0;
          if ((R[2] + E[2] - d) / (2 * E[2]) > th) z++;
          if ((R[1] + E[1] - d) / (2 * E[1]) > th) z++;
          if ((R[0] + E[0] - d) / (2 * E[0]) > th) z++;
          if (z) b[y * W + x] = to[z - 1];
        }
      }
    }
    /* the lights on their string: a warm bulb every 9 px, each on its own slow
       beat between two steps, a pixel of glow on the boards under it */
    function lights(g, t) {
      const on = [FL[4], FL[3], FL[5]].map(col), off = [FL[3], FL[2], FL[4]].map(col), I = col(INK), halo = col(WD[3]);
      for (let i = 0, x = 4; x < W; i++, x += 9) {
        const y = lightY(x) + 1, lit = V6.motion ? Math.sin(t * 1.1 + i * 2.4) > -0.55 : true, k = i % 3;
        for (const [dx, dy] of [[-2, 1], [2, 1], [-1, 3], [1, 3], [0, 4]]) if (lit) put(g, x + dx, y + dy, halo);
        put(g, x, y, I); put(g, x, y + 1, lit ? on[k] : off[k]); put(g, x, y + 2, lit ? on[k] : off[k]);
        put(g, x - 1, y + 1, lit ? off[k] : I); put(g, x + 1, y + 1, lit ? off[k] : I);
      }
    }
    /* his mug: in his hands (MUG, per frame of the pose), or on the couch's arm
       until he takes it; steam off it, two wisps that sway and thin out */
    function cocoa(g, t) {
      const at = st.walking ? null : inHand();
      let x = Lo.rest.x, y = Lo.rest.y;
      if (at) { x = L.x + at[0] * L.facing; y = L.y + at[1]; }
      const s = mugSprite();
      g.spr(s, x + (at ? -1 : 0), y, { flip: false });
      const c = [col(PL[7]), col(PL[6]), col(PL[4])];
      for (let q = 0; q < 2; q++) for (let j = 0; j < 7; j++) {
        const u = V6.motion ? (t * 0.7 + q * 0.5) % 1 : 0.4;
        const yy = y - 6 - j - (q ? 1 : 0), xx = x - 1 + q * 2 + Math.round(Math.sin(j * 0.9 + t * 2.6 + q * 2) * (0.4 + j * 0.16));
        if (((j + Math.floor(u * 7)) % 4) === 3 || (j > 4 && ((xx + yy) & 1))) continue;
        put(g, xx, yy, c[j < 2 ? 0 : j < 5 ? 1 : 2]);
      }
    }
    /* snow falling past the window: 1 px flakes in the sky's palest snow, 8 to
       12 px/s, a pixel of sway, never on the frame or the muntins */
    function windowSnow(g, t) {
      if (!Lo.win) return;
      const w = Lo.win, n = Lo.tall ? K.flakes[1] : K.flakes[0], S = V6.skyPal(), c = col(S.snow[2]);
      const x0 = w.x + 2, y0 = w.y + 2, vw = w.w - 4, vh = w.h - 4, mx = w.x + (w.w >> 1), my = w.y + (w.h >> 1);
      for (let i = 0; i < n; i++) {
        const sp = 8 + hash(i, 2, 77) * 4;
        const y = y0 + Math.floor((hash(i, 3, 77) * vh + sp * t) % vh);
        const x = x0 + Math.floor(hash(i, 1, 77) * vw) + (V6.motion ? Math.round(Math.sin(t * 1.3 + i * 2.1)) : 0);
        if (x === mx || y === my || x < x0 || x >= x0 + vw) continue;
        put(g, x, y, c);
      }
    }

    /* ---------------------------------------------------- the set
       The chosen game's preview in the screen (clipped to it), 2 frames of
       snow when the channel changes, the title when a game has no preview;
       the screen's corners cut by the bezel, as a tube's are */
    function change(i) {
      if (i === shown) return;
      shown = i; cutAt = V6.t;
      if (i === sel) V6.sound.play('arcade.channel');   // a breath of static when you turn the set (not its own channel changes)
    }
    function drawSet(g, t) {
      const T = Lo.tv, x = T.sx, y = T.sy, w = T.sw, h = T.sh;
      g.r(x, y, w, h, SL[0]);
      const def = list[shown];
      if (def) {
        if (V6.motion && t - cutAt < K.cut && t >= cutAt) {
          const n0 = col(SL[1]), n1 = col(SL[4]), n2 = col(SL[7]), q = Math.floor(t * 60);
          for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = hash(i, j * 7 + q, 5); put(g, x + i, y + j, v < 0.45 ? n0 : v < 0.85 ? n1 : n2); }
        } else if (typeof def.preview === 'function' && !broken.has(def.id)) {
          g.push(0, 0, [x, y, w, h]);
          try { def.preview(g, x, y, w, h, t); } catch (e) { broken.add(def.id); }
          g.pop();
        } else {
          g.text(def.title, x + (w >> 1), y + (h >> 1) - 4, col(PAL.white), { align: 'center' });
        }
      }
      const bz = col(PL[1]);
      for (const [cx, cy] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]]) put(g, cx, cy, bz);
    }
    /* the label on the crate: the best of the game on the set, with the
       game's own word for its score when the crate is wide enough
       ("Best saves 23"), else "Best 1250 m" */
    const LABEL_TXT = new Map();
    function labelText(def, b, room) {
      const key = def.id + '|' + b + '|' + room;
      if (LABEL_TXT.has(key)) return LABEL_TXT.get(key);
      const v = fmt(def, b), word = String(def.scoreLabel || '');
      let text = ('Best ' + (word ? word + ' ' : '') + v).toUpperCase();
      if (V6.font.measure(text, { size: 'small' }) + 5 > room) text = ('Best ' + v).toUpperCase();
      if (V6.font.measure(text, { size: 'small' }) + 5 > room) text = '';
      LABEL_TXT.set(key, text);
      return text;
    }
    function crateLabel(g) {
      const def = list[shown];
      if (!def) return;
      const b = bestOf(def);
      if (!b) return;
      const C = Lo.tag, text = labelText(def, b, C.w - 4);
      if (!text) return;
      const lw = V6.font.measure(text, { size: 'small' }) + 5, lx = C.x + 1 + ((C.w - lw) >> 1), ly = C.y - C.h + 1;
      g.box(lx - 1, ly - 1, lw + 2, 9, col(INK));
      g.r(lx, ly, lw, 7, col(PAL.white)); g.hl(lx, ly + 6, lw, col(PL[6]));
      g.text(text, lx + 3, ly + 1, col(INK), { size: 'small' });
    }

    /* ---------------------------------------------------- the frame */
    function frame(g, t, dt) {
      if (!Lo) lay();
      buildBg();
      dt = Math.min(0.1, dt || 0);
      /* the set follows the choice; nothing chosen, it changes channel by itself */
      if (list.length) {
        if (sel >= 0 && sel < list.length) { change(sel); nextCh = t + K.attract; }
        else if (V6.motion && t >= nextCh) { change((shown + 1) % list.length); nextCh = t + K.attract; }
      }
      /* he looks at what is pointed at, or at the set */
      if (st.enter) comeIn();
      if (!st.walking) {
        if (pick >= 0 && Lo.finds) { const c = boxOf(Lo.finds, pick); L.lookAt(c.x + (c.w >> 1), c.y + (c.h >> 1)); }
        else if (sel >= 0 && Lo.carts[sel]) L.lookAt(Lo.carts[sel].x, Lo.carts[sel].y - 20);
        else L.lookAt(Lo.tv.x + (Lo.tv.w >> 1), Lo.tv.sy + (Lo.tv.sh >> 1));
      }
      L.update(dt, t);
      if (st.walking) L.y = laneY(L.x);

      g.buf.set(bg.buf);
      hearthLight(g, t);
      drawFire(g, t);
      lights(g, t);
      windowSnow(g, t);
      drawSet(g, t);
      crateLabel(g);
      drawFinds(g, t, dt);
      /* the door, open for a moment behind him when he comes in */
      if (Lo.door && performance.now() < st.doorUntil) g.spr(doorSprite(true, V6.sky), Lo.door.x, Lo.FY);
      /* the cartridges: the chosen one pulled up off the shelf, ring, lift, glint, press (hot.js) */
      spots.forEach((s, k) => {
        const c = Lo.carts[k];
        if (!c) return;
        const spr = cartSprite(s.def, k, tapeText(s.def, bestOf(s.def)));
        const up = k === sel ? K.lift : 0;
        V6.hot.object(g, spr, c.x, c.y - up, t, { key: 'arcade:' + s.id, seed: 401 + k });
      });
      if (!st.walking && inHand()) { L.draw(g); cocoa(g, t); }
      else { cocoa(g, t); L.draw(g); }
      /* a sip now and then */
      if (V6.motion && L.action === 'cocoa' && t > st.sipAt) {
        if (st.sipAt) L.set('cocoasip', { then: 'cocoa' });
        st.sipAt = t + K.chill[0] + Math.random() * (K.chill[1] - K.chill[0]);
      }
      V6.hot.particles.update(dt);
      V6.hot.particles.draw(g);
    }

    /** before anybody comes (main.js): the games on the shelf, the room laid out and painted */
    const WARM = [
      () => { sync(); syncFinds(); lay(); }, buildBg, () => { for (let k = 0; k < FIRE_N; k++) fireFrame(k); },
      () => { const g = new V6.Surface(W, H); g.buf.set(bg.buf); hearthLight(g, 0); drawFire(g, 0); lights(g, 0); drawSet(g, 0); }];
    let warmed = 0;
    /** one piece of the room, made while nothing happens; true when there is nothing left to make */
    function warm() {
      if ((group && !warmed) || V6.stage.zoom > 1 || warmed >= WARM.length) return true;
      WARM[warmed++]();
      return warmed >= WARM.length;
    }

    /* ---------------------------------------------------- the route */
    function show(view, params, info) {
      const fresh = sync(), first = !group;
      syncFinds();
      if (!Lo || fresh || first) lay();
      if (info && info.enter) {
        sel = -1; nextCh = V6.t + K.attract;
        const came = V6.motion && (info.from === 'pond' || (V6.arcade.cameIn > 0 && performance.now() - V6.arcade.cameIn < 2500));
        V6.arcade.cameIn = 0; st.enter = false;
        const back = spots.findIndex(s => 'game-' + s.id === info.from);      // out of a game: the set is on it still, and its cartridge has the focus
        if (back >= 0) tune(back);
        if (came) walkIn(); else { st.walking = false; L.set('cocoa'); seatHim(); }
        st.sipAt = V6.t + 3;
        const now = SEC && Lo.finds ? SEC.fresh() : [];
        glints = finds.filter(s => now.indexOf(s.id) >= 0); glintT = 0; glints.forEach(s => { s.lit = false; });
        if (!st.bed) st.bed = V6.sound.loop('amb.fire', { gain: 0.8 });   // the fire, quiet (sound.js)
        placeSpots();
        // he came by a click or a key, and what had the focus stayed outside: the first game (or the one he played) has it, so the arrows and Enter go on from there
        const a = document.activeElement, r = a && a.closest && a.closest('.layer');
        if (spots.length && V6.ui.recentInput && V6.ui.recentInput() && (!a || a === document.body || (r && r.hidden))) spots[Math.max(0, back)].btn.focus({ preventScroll: true });
      }
    }
    /** in from the cold: over the doorstep (or from the edge on a tall stage),
        out to the lane in front of the sticks and the couch (laneY), along it
        to his seat, and down */
    function walkIn() {
      const from = Lo.door ? Lo.door.x + (DOOR.w >> 1) + 1 : W + 10;
      st.walking = true; st.from = from; st.W = W;
      L.lookAt(null);
      L.x = from; L.y = laneY(from); L.facing = -1;
      if (Lo.door) st.doorUntil = performance.now() + K.door * 1000;
      st.enter = !!(V6.ui.pushing && V6.ui.pushing());                   // he waits on the doorstep until the push is far enough in to see him
      if (st.enter) L.set('idle'); else toSeat();
    }
    function comeIn() {
      const p = V6.ui.pushing();
      if (Lo.door) st.doorUntil = performance.now() + K.door * 1000;
      if (p && p.u < K.go) return;
      st.enter = false; toSeat();
    }
    function toSeat() {
      st.to = Lo.seat.x;
      L.walkTo(st.to, {
        speed: K.walk,
        onArrive: () => { L.y = Lo.seat.y; L.facing = -1; L.set('sitdown', { onDone: () => L.set('cocoatake', { then: 'cocoa' }) }); st.walking = false; }
      });
    }
    /** his feet's row on the way in: a row a step off the doorstep, then the lane */
    function laneY(x) {
      const out = Lo.door ? Math.floor((st.from - x) / 3) : K.lane;
      return Lo.FY + Math.min(K.lane, 1 + out);
    }
    function hide() {
      spots.concat(finds).forEach(s => { if (V6.ui.release) V6.ui.release(s.btn); });
      held = null; pick = -1; glints = []; puff = null;
      V6.hot.particles.clear();
      sel = -1; st.walking = st.enter = false; st.doorUntil = -1;
      if (st.bed) { st.bed.stop(0.6); st.bed = null; }
    }

    /* ---------------------------------------------------- input */
    function key(ev) {
      if (ev.key === 'Escape') { V6.leave({ view: 'home' }); return true; }
      const moves = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1, Home: -99, End: 99 };
      if (!(ev.key in moves) || !spots.length) return false;
      const a = document.activeElement, i = spots.findIndex(s => s.btn === a), f = finds.findIndex(s => s.btn === a);
      if (f >= 0 && Lo.finds) {                 // on the shelf: along a row and on to the next, up and down by one
        const c = Lo.finds.cols, n = finds.length, d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -c, ArrowDown: c, Home: -f, End: n - 1 - f }[ev.key];
        if (f + d >= 0 && f + d < n) finds[f + d].btn.focus();
        return true;
      }
      const j = i < 0 ? shown : clamp(i + moves[ev.key], 0, spots.length - 1);
      spots[j].btn.focus();
      return true;
    }
    /** a finger on anything but the shelf lets go of the card it was showing */
    function pointer(e) { if (e.type === 'down' && !e.ui) hold(null); }
    function resize() { lay(); }
    V6.on('safe', () => { if (!layer.hidden) lay(); });
    V6.on('sky', () => { bgKey = ''; });
    /* found with the cabin on screen (his own page opens over any view): it is on the shelf when he looks up */
    V6.on('secret', id => {
      if (layer.hidden || !finds.length) return;
      const s = finds.find(q => q.id === id);
      if (!s) return;
      fill(s);
      if (Lo && Lo.finds && glints.indexOf(s) < 0) { s.lit = false; glints.push(s); }
    });
    V6.on('look', () => { bgKey = ''; });     // the mask over the mantel is the one he wears

    /** what the push keeps in sight while the room is small: him */
    const focus = () => ({ x: L.x, y: L.y - 20 });
    /** the way into a game: the picture on the set, which shows it already */
    const zoomRect = way => (way === 'set' && Lo ? { x: Lo.tv.sx, y: Lo.tv.sy, w: Lo.tv.sw, h: Lo.tv.sh } : null);

    return { focus, zoomRect, parting, show, hide, warm, frame, pointer, key, resize, _lo: () => Lo, _leo: L, _st: st };
  }
})();
