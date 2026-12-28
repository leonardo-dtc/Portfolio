'use strict';
/* v6 · game-icehouse.js: Ice House, the falling blocks. Owner: the Ice House
   builder. Registers V6.games.define('icehouse', ...) with the shared frame
   (games.js; contract: v6/BUILD.md, "Games").

   Blocks of pond ice, cut four squares at a time, fall through the roof of a
   wooden ice house and stack on its sawdust floor. A row filled from wall to
   wall slides out through the door. The door is boarded up to the top of the
   ice and open above it, so the light from the sky (night, dusk or day)
   falls in over the stack and shrinks as the house fills. Only the genre's
   rules: no other game's names, art, music or look (no seven colours, no
   bevelled squares, no piece names, no 10 x 20 well).

   RULES, looked up live on 21 November 2026 (the numbers are in K below)
   - Seven shapes of four squares, spawning flat side down, turning clockwise
     inside their box (true rotation; spawn states of the Super Rotation
     System, https://tetris.wiki/Super_Rotation_System).
   - Simple wall kicks: in place, then one cell right, then one left, the
     order of Arika's rotation (https://tetris.wiki/TGM_Rotation); the long
     bar also tries two cells either way, and every shape one cell up (a floor
     kick, as TGM3 allows the tee and the long bar).
   - The randomizer deals the seven shapes once per bag, then shuffles a new
     bag (https://tetris.wiki/Random_Generator: 7! = 5,040 orders, at most 12
     between two long bars, at most 4 snakes in a row).
   - Gravity, the Guideline curve: seconds per row = (0.8 - (level - 1) x
     0.007) ^ (level - 1) (https://tetris.wiki/Marathon: 0.01667 rows a frame
     at level 1, 0.2598 at 10, 2.36 at 15); a level every 10 rows (the fixed
     goal), up to level 15.
   - Lock delay 0.5 s; a move or a turn restarts it at most 15 times
     ("move reset", https://tetris.wiki/Tetris_Guideline). Our addition: the
     count starts again when the block reaches a lower row than before.
   - Auto-repeat: 10 frames (167 ms) before it starts, then a cell every 2
     frames (33 ms), and an entry delay of 6 frames (100 ms): the Guideline's
     recommended DAS, ARR and ARE (same page). A held direction keeps its
     charge from one block to the next.
   - Soft drop half a row a frame (30 rows a second): the NES's 1/2 G
     (https://tetris.wiki/Tetris_(NES,_Nintendo)), inside the 20 to 60 rows a
     second of https://tetris.wiki/Drop; it keeps the lock delay. Hard drop
     locks at once.
   - Points, the Guideline table (https://tetris.wiki/Scoring): 100, 300, 500
     and 800 for one to four rows at once, times the level before the clear;
     1 a row of soft drop, 2 a row of hard drop.
   - Clearing takes 20 frames (333 ms), four rows 30 (500 ms): the NES clears
     in 17 to 20 frames (the NES page above).
   - Game over when a new block cannot enter, or when one locks wholly above
     the well.

   THE ICE HOUSE
   - Pond ice was cut in winter and kept through the summer in wooden houses,
     packed in sawdust: Connecticut History, "Hidden Nearby: The Bantam Lake
     Ice House" (https://connecticuthistory.org/the-bantam-lake-ice-house):
     double walls a foot apart packed with shavings or sawdust, the floor a
     foot off the ground; New England Today on the Thompson Ice House, South
     Bristol, Maine (https://newengland.com/?p=39018): blocks 22 by 32 inches,
     more than a foot thick, cut in "floats" and split with busting bars,
     double wooden walls lined with nearly a foot of sawdust; Boston
     University, "Tracing the History of New England's Ice Trade"
     (https://www.bu.edu/articles/2022/tracing-the-history-of-new-england-ice-trade):
     blocks "packed in sawdust"; PHMC's field guide to Pennsylvania farm
     buildings, "Ice House" (https://www.phmc.state.pa.us/portal/communities/agriculture/field-guide/ice-house.html):
     wooden walls filled with sawdust, the door in the gable end, louvers in
     the gable peak. Here: the walls are drawn cut open with sawdust between
     the boards, a sawdust floor, louvers under the roof, and a falling block
     is a float of four squares, scored where it will split.
   - Ice: Pedro Medeiros (saint11), "Ice", the one ice tutorial on Lospec
     (https://lospec.com/pixel-art-tutorials/tags/ice, the card at
     https://saint11.art/img/pixel-tutorials/Ice.gif, looked at live): a
     six-step ramp (snow light, snow shadow, ice glow, ice base, ice shadow,
     ice deep shadow); start from the shape, add a shadow reflection, find
     the highlight area, add cracks and brighter areas, snow where surfaces
     face up, a backlight. mtk, "2D Metroidvania Ice Tileset 16x16"
     (https://mtk.itch.io/2d-metroidvania-ice-tileset-16x16): deep blue ice
     with single-pixel specks and a lighter rim on exposed edges. Here: a
     block is clear blue, bluer, or white snow ice (V6.PAL.topic.rink,
     V6.PAL.ladder.day, V6.PAL.slate), with a snow crust on every face that
     looks up, a lit left edge, a dark lower right, and one of eight insides
     (a 45 degree glow, bubbles, a crack, a milky core); shapes read by their
     ink outline, two pixels of ink between blocks, never by colour.
   - Wood: imonk, "Pixel Tutorial - Wood Texture"
     (https://itch.io/t/1452767/pixel-tutorial-wood-texture): grain as mostly
     parallel wiggly lines one shade darker, knots as ovals, no random
     scribbles, little texture on small planks. Here: planks 5 to 9 px wide,
     one broken grain line each that steps a pixel sideways, a knot on one in
     four.
   - Light: big areas move one palette step at a time, joined by a Bayer seam
     (Ferrari, in REFERENCES.md); dust in the light (fx.motes); light from the
     upper left on every block.
   - Feel: Martin Jonasson and Petri Purho, "Juice it or lose it" (a 2012
     talk; its demo's source, https://github.com/grapefrukt/juicy-breakout,
     Settings.as: every effect a separate switch, block shatter and shatter
     particles, block gravity, a freeze of 0 to 320 ms, screen shake power
     0.5). Jan Willem Nijman, "The art of screenshake" (Vlambeer, 2013), as
     summed up in Pichlmair and Johansen, "Designing Game Feel: A Survey"
     (https://arxiv.org/abs/2011.09201): flash white for a frame or two on
     impact, kick a few pixels, shake in a meaningful direction rather than
     at random. Here: a lock flashes white for 2 frames (at most 3 a second),
     a hard drop leaves a 4-frame trail and drops the house 1 px, a clear
     puffs sawdust, four rows push the house 2 px toward the door with a
     70 ms hit stop and ice chips. Motion off (api.calm): none of it; rows
     vanish at once.

   SPEED  cells, ghost outlines, the outdoors, the house and its lit wall are
   built once per size and sky; a frame copies the outdoors whole, blits the
   house and the lit rows, then up to 200 cells and a few dozen particles.
   Measured with V6.redraw() in a loop during a four-row clear on a full
   board: 0.15 ms a frame at 320 x 200, 0.23 ms at 195 x 422.

   DEBUG  V6.games.def('icehouse').debug.game: the running game's internals
   for test plans: state(), board(), set(rows) lays the bottom rows ('.'
   empty, a letter one block), force(shape), setRows(n). */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.games || !V6.PAL) return;
  const PAL = V6.PAL;
  const col = V6.col;

  /* ================================================================ rules */
  const K = {
    cols: 10, rows: 18, hidden: 2,      // the well; two rows above it to turn into
    das: 10, arr: 2,                    // frames: 167 ms, then 33 ms (Guideline)
    lock: 30, resets: 15,               // 0.5 s; 15 moves or turns (Guideline)
    are: 6, first: 24,                  // entry delay 100 ms (Guideline); the first block after 400 ms
    clear: 20, clear4: 30,              // frames (NES: 17 to 20)
    soft: 0.5,                          // rows a frame (NES 1/2 G)
    points: [0, 100, 300, 500, 800],    // times the level (Guideline)
    soft1: 1, hard1: 2,                 // per row
    perLevel: 10, maxLevel: 15,         // fixed goal (Marathon)
    flashGap: 20,                       // frames between lock flashes: at most 3 a second
    hitstop4: 70,                       // ms, four rows (juicy-breakout freeze range 0 to 320)
    frost: 1.5                          // frames a row as the house freezes over at the end
  };
  const COLS = K.cols, ROWS = K.rows, HID = K.hidden, TOT = ROWS + HID;
  const secPerRow = L => Math.pow(0.8 - (L - 1) * 0.007, L - 1);
  const gravityOf = L => 1 / (60 * secPerRow(Math.min(Math.max(1, L), K.maxLevel)));

  /* --------------------------------------------------------------- shapes
     Spawn states (flat side down) as cells [x, y] in an n x n box. Turning
     clockwise maps (x, y) to (n - 1 - y, x), so each square keeps its own
     look as the block turns. Index 0 is the long bar, 1 the square. */
  const SHAPES = [
    { n: 4, c: [[0, 1], [1, 1], [2, 1], [3, 1]] },
    { n: 2, c: [[0, 0], [1, 0], [0, 1], [1, 1]] },
    { n: 3, c: [[1, 0], [0, 1], [1, 1], [2, 1]] },
    { n: 3, c: [[1, 0], [2, 0], [0, 1], [1, 1]] },
    { n: 3, c: [[0, 0], [1, 0], [1, 1], [2, 1]] },
    { n: 3, c: [[0, 0], [0, 1], [1, 1], [2, 1]] },
    { n: 3, c: [[2, 0], [0, 1], [1, 1], [2, 1]] }
  ];
  const BAR = 0, SQUARE = 1;
  const ROT = SHAPES.map(s => {
    const out = [s.c.map(p => p.slice())];
    for (let r = 1; r < 4; r++) out.push(s === SHAPES[SQUARE] ? out[0] : out[r - 1].map(([x, y]) => [s.n - 1 - y, x]));
    return out;
  });
  /* each square's connections inside its block: bits up 1, right 2, down 4,
     left 8, and the inner corners 16 (up left) 32 (up right) 64 (down right)
     128 (down left) where both sides join but the corner is open */
  function maskIn(cells, x, y) {
    const has = (a, b) => cells.some(p => p[0] === a && p[1] === b);
    const u = has(x, y - 1), r = has(x + 1, y), d = has(x, y + 1), l = has(x - 1, y);
    let m = (u ? 1 : 0) | (r ? 2 : 0) | (d ? 4 : 0) | (l ? 8 : 0);
    if (u && l && !has(x - 1, y - 1)) m |= 16;
    if (u && r && !has(x + 1, y - 1)) m |= 32;
    if (d && r && !has(x + 1, y + 1)) m |= 64;
    if (d && l && !has(x - 1, y + 1)) m |= 128;
    return m;
  }
  const PMASK = ROT.map(st => st.map(cells => cells.map(p => maskIn(cells, p[0], p[1]))));
  /* the same mask for a square of the stack: joined to the squares of its own
     block (same id) whose row is in the same set (rows clearing or not) */
  function sameAt(pid, set, want, id, a, b) {
    return a >= 0 && a < COLS && b >= 0 && b < TOT && pid[b * COLS + a] === id && set[b] === want;
  }
  function boardMask(pid, set, want, x, y, id) {
    const u = sameAt(pid, set, want, id, x, y - 1), r = sameAt(pid, set, want, id, x + 1, y);
    const d = sameAt(pid, set, want, id, x, y + 1), l = sameAt(pid, set, want, id, x - 1, y);
    let m = (u ? 1 : 0) | (r ? 2 : 0) | (d ? 4 : 0) | (l ? 8 : 0);
    if (u && l && !sameAt(pid, set, want, id, x - 1, y - 1)) m |= 16;
    if (u && r && !sameAt(pid, set, want, id, x + 1, y - 1)) m |= 32;
    if (d && r && !sameAt(pid, set, want, id, x + 1, y + 1)) m |= 64;
    if (d && l && !sameAt(pid, set, want, id, x - 1, y + 1)) m |= 128;
    return m;
  }
  const SPAWN_X = SHAPES.map(s => (s.n === 2 ? 4 : 3));
  const SPAWN_Y = SHAPES.map(s => HID - Math.min.apply(null, s.c.map(p => p[1])));
  const KICKS = [[0, 0], [1, 0], [-1, 0], [0, -1]];
  const KICKS_BAR = [[0, 0], [1, 0], [-1, 0], [2, 0], [-2, 0], [0, -1]];

  /* =============================================================== colour */
  const S = PAL.slate, WD = PAL.wood, RINK = PAL.topic.rink, DAY = PAL.ladder.day;
  // three ices, dark to light: deep shadow, base, glow, highlight, and the snow crust on top
  const MATS = [
    { dark: RINK[0], base: RINK[1], light: RINK[2], hi: RINK[3], crust: S[8] },   // clear pond ice
    { dark: DAY[0], base: DAY[1], light: DAY[2], hi: DAY[3], crust: DAY[4] },     // bluer ice
    { dark: S[6], base: S[7], light: S[8], hi: S[9], crust: S[9] }                // white snow ice
  ];
  const WHITE = 2;
  let P = null;   // packed colours, made on first use
  function pal() {
    if (P) return P;
    P = {
      ink: col(PAL.ink), deep: col(PAL.deep),
      mats: MATS.map(m => ({ dark: col(m.dark), base: col(m.base), light: col(m.light), hi: col(m.hi), crust: col(m.crust) })),
      w: WD.map(col),
      saw: [col(WD[3]), col(WD[4]), col(PAL.skin[1]), col(PAL.skin[2])],
      board: col(S[1]), board2: col(S[2]), chalk: col(S[8]), chalkHi: col(S[9]), chalkDim: col(S[6]),
      ghost: col(RINK[3]), trail: col(RINK[2])
    };
    return P;
  }
  /* the light falling in through the open door, per sky: the unlit wall's
     three wood tones (seam, plank, lit edge) at light levels 1 and 2 */
  const LIT = {
    night: [[S[1], S[3], S[4]], [S[2], S[4], S[5]]],          // moonlight, cool
    dusk: [[WD[1], WD[2], PAL.sky.dusk.light[1]], [WD[2], PAL.sky.dusk.light[0], PAL.sky.dusk.light[2]]],
    day: [[WD[2], WD[3], WD[4]], [WD[3], WD[4], PAL.skin[1]]]
  };
  // the light between the door boards
  const LEAK = { night: WD[0], dusk: PAL.ladder.dusk[4], day: DAY[4] };
  const skyKey = () => (PAL.sky[V6.sky] ? V6.sky : 'night');

  /* ========================================================= cell sprites
     One c x c sprite per size, ice, inside and connection mask, made on
     first use. Exposed sides get the ink outline (convex corners cut, inner
     corners filled); inside the outline, the snow crust along an exposed top
     (saint11: snow where the surface faces up), the highlight on an exposed
     left, the deep shadow on an exposed bottom and right; a side joined to
     the next square of the same block is a scored seam, dotted. */
  const CELLS = new Map();
  function cellSpr(c, mat, tex, m) {
    const key = ((c * 4 + mat) * 8 + tex) * 256 + m;
    let s = CELLS.get(key);
    if (s) return s;
    const p = pal(), M = p.mats[mat], ink = p.ink, e = c - 1;
    s = new V6.Surface(c, c);
    const b = s.buf;
    const U = m & 1, R = m & 2, D = m & 4, L = m & 8;
    for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) {
      const top = !U && y === 0, bot = !D && y === e, lef = !L && x === 0, rig = !R && x === e;
      let v;
      if (top || bot || lef || rig) v = (top || bot) && (lef || rig) ? 0 : ink;
      else if (!U && y === 1) v = M.crust;
      else if (!D && y === e - 1) v = !L && x === 1 ? M.light : M.dark;
      else if (!L && x === 1) v = M.hi;
      else if (!R && x === e - 1) v = M.dark;
      else if ((R && x === e) || (D && y === e)) v = (x + y) & 1 ? M.dark : M.base;
      else v = M.base;
      b[y * c + x] = v;
    }
    if (m & 16) b[0] = ink;
    if (m & 32) b[e] = ink;
    if (m & 64) b[e * c + e] = ink;
    if (m & 128) b[e * c] = ink;
    inside(b, c, M, tex);
    CELLS.set(key, s);
    return s;
  }
  /* eight insides (saint11: the highlight area, cracks and brighter areas;
     mtk: single-pixel specks); they only touch the plain base colour */
  function inside(b, c, M, tex) {
    const e = c - 1;
    const put = (x, y, v) => { if (x >= 1 && y >= 1 && x < e && y < e && b[y * c + x] === M.base) b[y * c + x] = v; };
    const R = V6.rng(c * 31 + tex * 7 + 3);
    if (tex < 2) {                               // a glow at 45 degrees
      const k = Math.round(c * 0.8) + tex * 2;
      for (let x = 1; x < e; x++) put(x, k - x, M.light);
      const mx = Math.round(k / 2) - 1;
      put(mx, k - mx, M.hi);
      if (c >= 11) for (let x = 2; x < e; x += 2) put(x, k + 2 - x, M.light);
    } else if (tex < 4) {                        // bubbles frozen inside
      const n = 1 + Math.floor(c / 6);
      for (let i = 0; i < n; i++) put(2 + Math.floor(R() * (c - 4)), 2 + Math.floor(R() * (c - 4)), M.hi);
      const bx = 2 + Math.floor(R() * Math.max(1, c - 5)), by = 2 + Math.floor(R() * Math.max(1, c - 5));
      put(bx, by, M.hi); put(bx, by + 1, M.light);
    } else if (tex < 6) {                        // a crack: a lit line with its dark side under it
      let x = tex === 4 ? 1 : 2 + Math.floor(R() * Math.max(1, c - 6)), y = tex === 4 ? 2 + Math.floor(R() * Math.max(1, c - 6)) : 1;
      const len = Math.max(3, Math.round(c * 0.75));
      for (let i = 0; i < len && x < e && y < e; i++) {
        put(x, y, M.light); put(x, y + 1, M.dark);
        if (R() < 0.6) x++; else y++;
      }
    } else if (tex === 6) {                      // plain, one speck
      put(2, 2, M.hi);
      if (c >= 10) put(e - 3, Math.floor(c / 2), M.light);
    } else {                                     // a milky core
      const r = c >= 11 ? 2 : 1, cx = Math.floor(c / 2), cy = Math.floor(c / 2);
      for (let y = cy - r; y < cy + r; y++) for (let x = cx - r; x < cx + r; x++) put(x, y, M.light);
      put(cx - r, cy - r, M.hi);
    }
  }
  /* the ghost: a dotted outline on the exposed sides, every other pixel
     (parity keeps the dots in step across squares); painted at blit time */
  const GHOSTS = new Map();
  function ghostSpr(c, m, parity) {
    const key = (c * 16 + (m & 15)) * 2 + parity;
    let s = GHOSTS.get(key);
    if (s) return s;
    s = new V6.Surface(c, c);
    const e = c - 1, U = m & 1, R = m & 2, D = m & 4, L = m & 8;
    for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) {
      const top = !U && y === 0, bot = !D && y === e, lef = !L && x === 0, rig = !R && x === e;
      if (!(top || bot || lef || rig)) continue;
      if ((top || bot) && (lef || rig)) continue;
      if (((x + y + parity) & 1) === 0) s.buf[y * c + x] = 0xffffffff;
    }
    GHOSTS.set(key, s);
    return s;
  }

  /* ============================================================== drawing
     The house is drawn from a geometry G = { c, cols, rows, bx, by, wl,
     beam, sd, sill, eave, roofTop, x0, x1, groundY } (art px), shared by the
     game and the small picture on the games screen. */
  const wallOf = c => (c >= 12 ? 7 : c >= 8 ? 6 : c >= 6 ? 5 : 4);
  const beamOf = c => (c >= 12 ? 4 : c >= 6 ? 3 : 2);
  const sawOf = c => (c >= 12 ? 4 : c >= 7 ? 3 : 2), sillOf = c => (c >= 6 ? 3 : 2);
  const floorOf = c => sawOf(c) + sillOf(c);
  const eaveOf = c => Math.max(2, Math.round(c / 3));
  function geometry(c, cols, rows, bx, by, roofTop) {
    const wl = wallOf(c), beam = beamOf(c), sd = sawOf(c), sill = sillOf(c), eave = eaveOf(c);
    const bw = cols * c, bh = rows * c;
    return {
      c, cols, rows, bx, by, bw, bh, wl, beam, sd, sill, eave, roofTop,
      x0: bx - wl, x1: bx + bw + wl, groundY: by + bh + sd + sill
    };
  }

  /** the outdoors: sky ladder, stars and moon at night, far trees, snow */
  function paintSky(s, G, sky, opt) {
    const SP = V6.skyPal ? V6.skyPal(sky) : PAL.sky[sky], W = s.W, H = s.H;
    const gy = G.groundY;
    if (V6.fx && V6.fx.skyBands) V6.fx.skyBands(s, PAL.ladder[sky], 0, gy, {});
    else for (let k = 0; k < SP.sky.length; k++) s.r(0, Math.floor(gy * k / SP.sky.length), W, Math.ceil(gy / SP.sky.length) + 1, SP.sky[k]);
    const R = V6.rng(opt.seed || 7);
    if (sky === 'night' && !opt.small) {
      const n = Math.round(W * gy / 900);
      for (let i = 0; i < n; i++) {
        const x = Math.floor(R() * W), y = Math.floor(R() * (gy - 10));
        const k = R();
        s.p(x, y, SP.star[k < 0.6 ? 0 : k < 0.92 ? 1 : 2]);
      }
      if (opt.moon && V6.fx && V6.fx.moon) V6.fx.moon(s, opt.moon.x, opt.moon.y, { r: opt.moon.r || 4, phase: 'gibbous', sky });
    }
    // far pines, lit on their left
    const T = SP.tree;
    if (opt.trees) opt.trees.forEach(tr => pine(s, tr.x, gy, tr.h, T));
    // snow: a lit top row, then the ramp's middle with specks and a few low drifts
    const sn = SP.snow;
    s.r(0, gy, W, H - gy, sn[1]);
    s.hl(0, gy, W, sn[2]);
    for (let y = gy + 2; y < H; y++) for (let x = 0; x < W; x++) {
      const k = V6.hash(x, y, 61);
      if (k < 0.03) s.p(x, y, sn[0]); else if (k > 0.985) s.p(x, y, sn[2]);
    }
    for (let k = 0, n = Math.round(W * Math.max(0, H - gy - 6) / 420); k < n; k++) {
      const x = Math.floor(V6.hash(k, 3, 67) * W), y = gy + 5 + Math.floor(V6.hash(k, 5, 71) * (H - gy - 6)), w = 5 + Math.floor(V6.hash(k, 7, 73) * 12);
      s.hl(x, y, w, sn[2]); s.hl(x + 2, y + 1, w - 1, sn[0]);
    }
  }
  function pine(s, x, gy, h, T) {
    const tiers = Math.max(2, Math.round(h / 9));
    s.r(x, gy - 3, 2, 3, T[0]);
    for (let i = 0; i < tiers; i++) {
      const ty = gy - 3 - Math.round((i + 1) * (h - 3) / tiers), th = Math.round((h - 3) / tiers) + 3, w0 = Math.max(3, Math.round((tiers - i) * h / (tiers * 2.6)));
      for (let j = 0; j < th; j++) {
        const hw = Math.round(w0 * (j + 1) / th);
        s.r(x + 1 - hw, ty + j, hw * 2, 1, T[1]);
        s.p(x + 1 - hw, ty + j, T[2]);
      }
    }
  }
  /** vertical planks of the back wall (imonk: wiggly grain, knots as ovals) */
  function paintWall(s, x, y, w, h, seed) {
    const p = pal(), W0 = p.w[0], W1 = p.w[1], W2 = p.w[2];
    const R = V6.rng(seed);
    s.r(x, y, w, h, W1);
    let px = x - Math.floor(R() * 5);
    while (px < x + w) {
      const pw = 5 + Math.floor(R() * 5);
      const a = Math.max(px, x), z = Math.min(px + pw, x + w);
      if (z - a >= 2) {
        s.r(a, y, 1, h, a === px ? W2 : W1);
        if (px + pw - 1 < x + w) s.r(px + pw - 1, y, 1, h, W0);
        // one grain line a plank: runs of 4 to 9 px with gaps, stepping a pixel sideways between runs
        let gx = px + 2 + Math.floor(R() * Math.max(1, pw - 4)), yy = y + Math.floor(R() * 12);
        while (yy < y + h) {
          const run = 4 + Math.floor(R() * 5);
          if (gx >= a && gx < z - 1) s.r(gx, yy, 1, Math.min(run, y + h - yy), W0);
          yy += run + 7 + Math.floor(R() * 12);
          gx = Math.max(px + 2, Math.min(px + pw - 3, gx + (R() < 0.5 ? -1 : 1)));
        }
        if (R() < 0.25 && pw >= 6) {                 // a knot
          const kx = px + 2 + Math.floor(R() * (pw - 4)), ky = y + 4 + Math.floor(R() * Math.max(1, h - 10));
          s.p(kx, ky - 1, W0); s.p(kx - 1, ky, W0); s.p(kx + 1, ky, W0); s.p(kx - 1, ky + 1, W0); s.p(kx + 1, ky + 1, W0); s.p(kx, ky + 2, W0);
          s.p(kx, ky, W2); s.p(kx, ky + 1, W1);
        }
      }
      px += pw;
    }
  }
  /** sawdust: two tones speckled with a third (granular, kept low contrast) */
  function paintSawdust(s, x, y, w, h, seed) {
    const p = pal();
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = V6.hash(x + i, y + j, seed);
      s.p(x + i, y + j, k < 0.18 ? p.saw[0] : k > 0.9 ? p.saw[2] : p.saw[1]);
    }
  }
  /** the house without its door boards: back wall, right wall cut open,
      door stops, beam, roof with louvers, sawdust floor, sill */
  function paintHouse(s, G, sky, seed) {
    const p = pal(), SP = V6.skyPal ? V6.skyPal(sky) : PAL.sky[sky], ink = p.ink, W = p.w;
    const { c, bx, by, bw, bh, wl, beam, sd, sill, eave } = G;
    const x0 = G.x0, x1 = G.x1, top = by - beam;
    // the roof: a gable on the beam, boards with snow on top, louvers in the peak (PHMC)
    const rx0 = x0 - eave, rx1 = x1 + eave, half = (rx1 - rx0) / 2, cx = (rx0 + rx1) / 2;
    const want = Math.round(half / 2), rh = Math.max(4, Math.min(want, top - G.roofTop));
    const snowL = SP.snow[2], snowR = SP.snow[1];
    for (let j = 0; j <= rh; j++) {
      const y = top - rh + j, hw = Math.round(half * j / rh);
      if (hw < 1) continue;
      const a = Math.round(cx - hw), z = Math.round(cx + hw);
      s.r(a + 2, y, z - a - 4, 1, PAL.plum[0]);         // the roof space
      s.r(a, y, 3, 1, W[2]); s.r(z - 3, y, 3, 1, W[1]); // the boards
      s.p(a, y, ink); s.p(z - 1, y, ink);
      s.p(a + 2, y, ink); s.p(z - 3, y, ink);
      s.p(a - 1, y, snowL); s.p(a, y - 1, snowL);       // snow along the upper faces
      s.p(z, y, snowR); s.p(z - 1, y - 1, snowR);
    }
    if (rh >= 9) {                                       // louvers
      const lw = Math.max(5, Math.round(c * 0.8)) | 1, lh = Math.min(rh - 4, Math.max(4, Math.round(c * 0.7)));
      const lx = Math.round(cx - lw / 2), ly = top - lh - 1;
      s.r(lx, ly, lw, lh, ink);
      for (let k = ly + 1; k < ly + lh - 1; k += 2) s.r(lx + 1, k, lw - 2, 1, W[2]);
    }
    // the beam over the well and the door (light from above: lit top row)
    s.r(x0 - 1, top, x1 - x0 + 2, beam, W[2]);
    s.hl(x0 - 1, top, x1 - x0 + 2, W[3]);
    s.hl(x0 - 1, top + beam - 1, x1 - x0 + 2, W[1]);
    s.box(x0 - 2, top - 1, x1 - x0 + 4, beam + 2, ink, true);
    // the back wall
    paintWall(s, bx, by, bw, bh, seed);
    // the right wall, cut open: inner board, sawdust, outer board
    const rw = bx + bw, saw = wl - 4;
    s.r(rw, by, 1, bh + sd, ink);
    s.r(rw + 1, by, 1, bh + sd, W[3]);
    paintSawdust(s, rw + 2, by, saw, bh + sd, seed + 5);
    s.r(rw + 2 + saw, by, 1, bh + sd, W[2]);
    s.r(rw + 3 + saw, by, 1, bh + sd, ink);
    // the door side: two stops with the open doorway between (boards come per frame)
    s.r(x0, by, 1, bh + sd, ink);
    s.r(x0 + 1, by, 1, bh + sd, W[2]);
    s.r(bx - 1, by, 1, bh + sd, W[2]);
    // the floor: sawdust, its top lit, a few bumps along the walls
    paintSawdust(s, bx, by + bh, bw, sd, seed + 9);
    s.hl(bx, by + bh, bw, p.saw[2]);
    s.p(bx, by + bh - 1, p.saw[1]); s.p(bx + 1, by + bh - 1, p.saw[2]); s.p(bx + bw - 1, by + bh - 1, p.saw[1]);
    paintSawdust(s, x0 + 2, by + bh, bx - 1 - (x0 + 2), sd, seed + 3);
    // the sill the house stands on
    const sy = by + bh + sd;
    s.r(x0 - 1, sy, x1 - x0 + 2, sill, W[2]);
    s.hl(x0 - 1, sy, x1 - x0 + 2, W[3]);
    s.box(x0 - 2, sy - 1, x1 - x0 + 4, sill + 2, ink, true);
  }
  /** the light from the door on the back wall: levels 2 near the door to 0
      at the far wall, slanting down to the right, Bayer seams between */
  function paintLight(s, G, sky) {
    const p = pal(), W = p.w, L = LIT[sky] || LIT.night;
    const maps = L.map(lv => ({ [W[0]]: col(lv[0]), [W[1]]: col(lv[1]), [W[2]]: col(lv[2]) }));
    const { bx, by, bw, bh } = G, buf = s.buf, SW = s.W;
    const seam = Math.min(0.5, 5 / Math.max(10, bw * 0.45));     // about 5 px of Bayer seam between flat bands
    for (let y = by; y < by + bh; y++) for (let x = bx; x < bx + bw; x++) {
      const u = (x - bx) / bw - (y - by) / (bh * 2.2);
      const v = (1 - u) * 2.2 - 0.6;
      let lv = Math.floor(v);
      const f = v - lv;
      if (f > 1 - seam && (f - (1 - seam)) / seam > V6.bay(x, y)) lv++;
      if (lv < 1) continue;
      const k = y * SW + x, to = maps[Math.min(lv, 2) - 1][buf[k]];
      if (to !== undefined) buf[k] = to;
    }
  }
  /** the lit wall over the unlit one: every row above the top board, and
      below it the part the boards do not shade, a 2:1 edge running down to
      the right (the light comes in from the upper left) */
  function drawLight(g, G, lit, top, ox, oy) {
    const { bx, by, bw, bh } = G, edge = by + top * G.c;
    const W = g.W, src = lit.buf, dst = g.buf, SW = lit.W, OX = ox + g.ox, OY = oy + g.oy;
    for (let y = by; y < by + bh; y++) {
      const x0 = y < edge ? bx : bx + 2 * (y - edge + 1);
      if (x0 >= bx + bw) break;
      const Y = y + OY;
      if (Y < g.cy0 || Y >= g.cy1) continue;
      const a = Math.max(g.cx0, x0 + OX), z = Math.min(g.cx1, bx + bw + OX);
      if (z > a) dst.set(src.subarray(y * SW + a - OX, y * SW + z - OX), Y * W + a);
    }
  }
  /** the door boards from row `from` down, the light leaking between them;
      rows in `out` (0..1 each) slide out of the wall as their ice leaves */
  function drawDoor(g, G, from, sky, out, outF) {
    const p = pal(), W = p.w, c = G.c, x = G.x0 + 2, w = G.bx - 1 - x, leak = col(LEAK[sky] || LEAK.night);
    for (let r = from; r < G.rows; r++) {
      const y = G.by + r * c;
      let dx = 0;
      if (out && out[r]) { dx = -Math.min(w + 2, Math.round(outF * (w + 2))); if (dx <= -(w + 2)) continue; }
      g.push(0, 0, [G.x0 + 1, y, w + 1, c]);
      g.r(x + dx, y, w, c, W[2]);
      g.hl(x + dx, y, w, W[3]);
      g.hl(x + dx, y + c - 1, w, r === G.rows - 1 ? W[1] : leak);
      if (c >= 8) g.p(x + dx + (w >> 1), y + (c >> 1), W[1]);   // a nail
      g.pop();
    }
  }
  /** the chalkboard frame (wood, lit top and left, ink outline) */
  function paintBoard(s, x, y, w, h) {
    const p = pal(), W = p.w;
    s.r(x + 1, y + 1, w - 2, h - 2, W[2]);
    s.hl(x + 1, y + 1, w - 2, W[3]); s.vl(x + 1, y + 1, h - 2, W[3]);
    s.r(x + 3, y + 3, w - 6, h - 6, p.board);
    s.box(x, y, w, h, p.ink, true);
    s.hl(x + 3, y + 3, w - 6, p.deep);                  // the frame's shadow on the slate
    s.vl(x + 3, y + 4, h - 7, p.deep);
  }

  /* =============================================================== layout
     The largest cell that fits api.area with the board beside the house
     (landscape) or above it (portrait). The roof may rise above the area in
     landscape, where the middle of the top band is free of the HUD. */
  function sizes(c) {
    const pc = Math.max(4, Math.min(9, Math.round(c * 0.75)));
    const ms = str => (V6.font && V6.font.measure ? V6.font.measure(str, { size: 'small' }) : str.length * 4 - 1);
    const textW = Math.max(ms('LEVEL'), ms('NEXT'), ms('ROWS'), 19);
    const houseW = COLS * c + 2 * wallOf(c) + 2 * eaveOf(c) + 4;
    const needH = beamOf(c) + 1 + ROWS * c + floorOf(c) + 1;
    const pw = Math.max(4 * pc, textW) + 14, ph = 2 * pc + 68;
    const colW = Math.max(4 * pc, textW);
    const sw = 3 * colW + 2 * 8 + 14, sh = Math.max(2 * pc, 12) + 23;
    return { c, pc, houseW, needH, pw, ph, sw, sh, colW };
  }
  function layoutFor(area, W, H) {
    let pick = null;
    const roof = V6.stage.portrait ? 12 : 0;                  // upright the roof has to fit in the area too, or it is cut flat
    for (let c = 17; c >= 6 && !pick; c--) {                  // never under 6 art px a square
      const z = sizes(c);
      if (z.houseW + 6 + z.pw <= area.w && z.needH + roof <= area.h && z.ph <= z.needH + 8) pick = { z, mode: 'side' };
      else if (z.houseW <= area.w && z.sw <= area.w && z.needH + z.sh + 4 + roof <= area.h) pick = { z, mode: 'top' };
    }
    if (!pick) pick = { z: sizes(6), mode: 'side' };
    const z = pick.z, c = z.c, wl = wallOf(c), eave = eaveOf(c);
    const bottom = area.y + area.h - 1;
    const by = bottom - floorOf(c) - ROWS * c;
    let bx, panel;
    if (pick.mode === 'side') {
      const groupW = z.houseW + 6 + z.pw;
      const gx = area.x + Math.max(0, Math.floor((area.w - groupW) / 2));
      bx = gx + 2 + eave + wl;
      const px = bx + COLS * c + wl + eave + 8;
      panel = { mode: 'side', x: px, y: by - beamOf(c) - 1, w: z.pw, h: z.ph, pc: z.pc };
    } else {
      bx = area.x + Math.floor((area.w - COLS * c) / 2);
      panel = { mode: 'top', x: area.x + Math.floor((area.w - z.sw) / 2), y: area.y, w: z.sw, h: z.sh, pc: z.pc, colW: z.colW };
    }
    const landscape = !V6.stage.portrait;
    const roofTop = pick.mode === 'top' ? panel.y + panel.h + 2 : landscape ? 2 : area.y;
    const G = geometry(c, COLS, ROWS, bx, by, roofTop);
    return { G, panel, W, H, area: Object.assign({}, area) };
  }

  /* ============================================================== the game */
  function create(api) {
    const pid = new Int32Array(COLS * TOT), look = new Uint8Array(COLS * TOT);
    const clearing = new Uint8Array(TOT), boardOut = new Uint8Array(ROWS);
    let serial = 0, bag = [], cur = null, next = null;
    let phase = 'wait', timer = K.first, gacc = 0, lockT = 0, resets = 0, lowest = 0;
    let dir = 0, das = 0, pendingTurn = false;
    let score = 0, rows = 0, level = 1, doorTop = ROWS;
    let clearF = 0, clearDur = 0, clearN = 0, frostF = 0, frameNo = 0;
    let flashF = 0, lastFlash = -99, kickX = 0, kickY = 0, kickF = 0, kickDur = 1, hopF = -1;
    const flashAt = new Int16Array(8), trail = { f: 0, y0: 0, y1: 0, cols: new Int8Array(4), n: 0 };
    // particles: sawdust and ice chips (none while motion is off)
    const NP = 128, px = new Float32Array(NP), py = new Float32Array(NP), vx = new Float32Array(NP), vy = new Float32Array(NP);
    const life = new Int16Array(NP), pcol = new Uint32Array(NP), psz = new Uint8Array(NP);
    let pNext = 0;
    let L = null, cache = { key: '', sky: '', sky0: null, house: null, lit: null };
    let motes = null;

    function makePiece(type) {
      serial++;
      const h = V6.hash(serial, 7, 11);
      const p = { type, rot: 0, x: SPAWN_X[type], y: SPAWN_Y[type], serial, mat: h < 0.5 ? 0 : h < 0.8 ? 1 : 2, tex: [0, 0, 0, 0] };
      for (let i = 0; i < 4; i++) p.tex[i] = Math.floor(V6.hash(serial, i, 23) * 8);
      return p;
    }
    function deal() {
      if (!bag.length) {
        bag = [0, 1, 2, 3, 4, 5, 6];
        for (let i = 6; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = bag[i]; bag[i] = bag[j]; bag[j] = t; }
      }
      return bag.shift();
    }
    function fits(type, rot, x, y) {
      const cs = ROT[type][rot];
      for (let i = 0; i < 4; i++) {
        const X = x + cs[i][0], Y = y + cs[i][1];
        if (X < 0 || X >= COLS || Y < 0 || Y >= TOT || pid[Y * COLS + X]) return false;
      }
      return true;
    }
    function dropY() { let y = cur.y; while (fits(cur.type, cur.rot, cur.x, y + 1)) y++; return y; }
    function updateDoor() {
      doorTop = ROWS;
      for (let r = 0; r < TOT; r++) {
        let any = false;
        for (let x = 0; x < COLS; x++) if (pid[r * COLS + x]) { any = true; break; }
        if (any) { doorTop = Math.max(0, r - HID); break; }
      }
    }

    /* ------------------------------------------------------------ states */
    function reset() {
      pid.fill(0); look.fill(0); clearing.fill(0); boardOut.fill(0);
      bag = []; cur = null; next = makePiece(deal());
      phase = 'wait'; timer = K.first; gacc = 0; lockT = 0; resets = 0;
      dir = 0; das = 0; pendingTurn = false;
      score = 0; rows = 0; level = 1; doorTop = ROWS;
      clearF = 0; frostF = 0; flashF = 0; kickF = 0; kickX = kickY = 0; hopF = -1; trail.f = 0;
      life.fill(0);
    }
    function spawn() {
      cur = next; next = makePiece(deal());
      cur.rot = 0; cur.x = SPAWN_X[cur.type]; cur.y = SPAWN_Y[cur.type];
      gacc = 0; lockT = 0; resets = 0; lowest = cur.y;
      if (!fits(cur.type, 0, cur.x, cur.y)) { cur = null; gameOver(); return; }
      phase = 'fall';
      if (pendingTurn) { pendingTurn = false; turn(); }
    }
    function moved() { if (resets < K.resets) { lockT = 0; resets++; } }
    function shift(d) {
      if (!cur || phase !== 'fall' || !fits(cur.type, cur.rot, cur.x + d, cur.y)) return false;
      cur.x += d; moved(); V6.sound.play('icehouse.move'); return true;
    }
    function turn() {
      if (!cur || cur.type === SQUARE) return false;
      const r = (cur.rot + 1) & 3, list = cur.type === BAR ? KICKS_BAR : KICKS;
      for (let i = 0; i < list.length; i++) {
        const dx = list[i][0], dy = list[i][1];
        if (fits(cur.type, r, cur.x + dx, cur.y + dy)) { cur.rot = r; cur.x += dx; cur.y += dy; moved(); V6.sound.play('icehouse.rotate'); return true; }
      }
      return false;
    }
    function hardDrop() {
      const y = dropY(), d = y - cur.y;
      if (d > 0) {
        score += K.hard1 * d; api.score(score);
        if (!api.calm) {
          const cs = ROT[cur.type][cur.rot];
          trail.n = 0;
          for (let i = 0; i < 4; i++) { const X = cur.x + cs[i][0]; let seen = false; for (let j = 0; j < trail.n; j++) if (trail.cols[j] === X) seen = true; if (!seen) trail.cols[trail.n++] = X; }
          trail.y0 = cur.y; trail.y1 = y; trail.f = 4;
          kick(0, 1, 4);
        }
      }
      cur.y = y;
      lock(true);
    }
    function fall(soft) {
      const gr = soft ? Math.max(gravityOf(level), K.soft) : gravityOf(level);
      gacc += gr;
      let dirty = false;
      while (gacc >= 1) {
        gacc -= 1;
        if (fits(cur.type, cur.rot, cur.x, cur.y + 1)) {
          cur.y++;
          if (soft) { score += K.soft1; dirty = true; }
          if (cur.y > lowest) { lowest = cur.y; resets = 0; lockT = 0; }
        } else { gacc = 0; break; }
      }
      if (dirty) api.score(score);
      if (!fits(cur.type, cur.rot, cur.x, cur.y + 1)) { if (++lockT >= K.lock) lock(false); }
    }
    function lock(hard) {
      const cs = ROT[cur.type][cur.rot];
      V6.sound.play('icehouse.drop', { gain: hard ? 1 : 0.6 });
      let above = true;
      for (let i = 0; i < 4; i++) {
        const X = cur.x + cs[i][0], Y = cur.y + cs[i][1], k = Y * COLS + X;
        pid[k] = cur.serial; look[k] = cur.mat * 8 + cur.tex[i];
        flashAt[i * 2] = X; flashAt[i * 2 + 1] = Y;
        if (Y >= HID) above = false;
      }
      if (!api.calm) {
        if (frameNo - lastFlash >= K.flashGap) { flashF = 2; lastFlash = frameNo; }
        landDust(cs, hard);
      }
      cur = null;
      if (above) { updateDoor(); gameOver(); return; }
      let n = 0;
      for (let y = 0; y < TOT; y++) {
        let full = true;
        for (let x = 0; x < COLS; x++) if (!pid[y * COLS + x]) { full = false; break; }
        if (full) { clearing[y] = 1; n++; }
      }
      updateDoor();
      if (!n) { phase = 'wait'; timer = K.are; return; }
      const before = level;
      score += K.points[n] * before; api.score(score);
      rows += n;
      level = Math.min(K.maxLevel, 1 + Math.floor(rows / K.perLevel));
      if (level !== before) { hopF = 0; api.say('Level ' + level); }
      clearN = n;
      V6.sound.play('icehouse.clear', { rate: n >= 4 ? 1.335 : 1 });   // four rows: a fourth higher
      if (api.calm) { removeRows(); phase = 'wait'; timer = K.are; return; }
      phase = 'clear'; clearF = 0; clearDur = n >= 4 ? K.clear4 : K.clear;
      boardOut.fill(0);
      for (let y = HID; y < TOT; y++) if (clearing[y]) boardOut[y - HID] = 1;
      if (n >= 4) { api.hitstop(K.hitstop4); kick(-2, 0, 10); }
    }
    function removeRows() {
      let w = TOT - 1;
      for (let r = TOT - 1; r >= 0; r--) {
        if (clearing[r]) continue;
        if (w !== r) for (let x = 0; x < COLS; x++) { pid[w * COLS + x] = pid[r * COLS + x]; look[w * COLS + x] = look[r * COLS + x]; }
        w--;
      }
      for (; w >= 0; w--) for (let x = 0; x < COLS; x++) { pid[w * COLS + x] = 0; look[w * COLS + x] = 0; }
      clearing.fill(0); boardOut.fill(0);
      updateDoor();
    }
    function gameOver() {
      cur = null;
      if (api.calm) { frostF = 1e6; finish(); }
      else { phase = 'frost'; frostF = 0; }
    }
    function finish() {
      phase = 'done';
      api.over({ score, note: 'The ice house is full.' });
    }
    function kick(dx, dy, frames) { if (api.calm) return; kickX = dx; kickY = dy; kickF = kickDur = frames; }

    /* --------------------------------------------------------- particles */
    function spawnP(x, y, ux, uy, n, c, sz) {
      const i = pNext; pNext = (pNext + 1) % NP;
      px[i] = x; py[i] = y; vx[i] = ux; vy[i] = uy; life[i] = n; pcol[i] = c; psz[i] = sz;
    }
    function landDust(cs, hard) {
      if (!L) return;
      const G = L.G, c = G.c, p = pal();
      for (let i = 0; i < 4; i++) {
        const X = cur.x + cs[i][0], Y = cur.y + cs[i][1];
        const below = Y + 1 >= TOT ? -1 : pid[(Y + 1) * COLS + X];
        if (below === cur.serial) continue;
        const onFloor = Y + 1 >= TOT;
        const n = hard ? 3 : 1;
        for (let k = 0; k < n; k++) {
          const sx = G.bx + X * c + Math.floor(Math.random() * c), sy = G.by + (Y + 1 - HID) * c - 1;
          const colr = onFloor ? p.saw[1 + Math.floor(Math.random() * 3)] : p.mats[WHITE].hi;
          spawnP(sx, sy, (Math.random() - 0.5) * 1.2, -0.4 - Math.random() * 0.8, 10 + Math.floor(Math.random() * 10), colr, 1);
        }
      }
    }
    function clearBurst() {
      const G = L.G, c = G.c, p = pal(), big = clearN >= 4;
      for (let y = HID; y < TOT; y++) {
        if (!clearing[y]) continue;
        const ry = G.by + (y - HID) * c;
        const n = big ? 9 : 6;
        for (let k = 0; k < n; k++) {
          const sx = G.bx + Math.random() * G.bw, sy = ry + (Math.random() < 0.5 ? 0 : c - 1);
          spawnP(sx, sy, -0.2 - Math.random() * 0.6, -0.2 - Math.random() * 0.9, 18 + Math.floor(Math.random() * 18), p.saw[1 + Math.floor(Math.random() * 3)], 1);
        }
        for (let k = 0; k < (big ? 5 : 3); k++) {   // out of the door
          spawnP(G.x0, ry + Math.random() * c, -0.8 - Math.random() * 1.2, -0.6 + Math.random() * 0.5, 16 + Math.floor(Math.random() * 14), p.saw[1 + Math.floor(Math.random() * 3)], 1);
        }
        if (big) for (let k = 0; k < 3; k++) {       // ice chips
          spawnP(G.x0 - 2, ry + Math.random() * c, -1.2 - Math.random() * 1.5, -1.4 + Math.random() * 0.8, 24 + Math.floor(Math.random() * 12), k ? p.mats[0].hi : p.mats[WHITE].crust, 2);
        }
      }
    }
    function stepParticles() {
      for (let i = 0; i < NP; i++) {
        if (life[i] <= 0) continue;
        life[i]--;
        vy[i] += psz[i] > 1 ? 0.09 : 0.045;
        vx[i] *= 0.96;
        px[i] += vx[i]; py[i] += vy[i];
        if (L && py[i] > L.G.groundY + 6) life[i] = 0;
      }
    }

    /* ------------------------------------------------------------ update */
    function update() {
      frameNo++;
      const I = api.input;
      // horizontal moves: a press moves at once; held, the auto-repeat starts after K.das frames
      let fresh = false;
      if (I.pressed('left')) { dir = -1; das = 0; fresh = true; shift(-1); }
      if (I.pressed('right')) { dir = 1; das = 0; fresh = true; shift(1); }
      if (dir < 0 && !I.held('left')) { dir = I.held('right') ? 1 : 0; das = 0; }
      else if (dir > 0 && !I.held('right')) { dir = I.held('left') ? -1 : 0; das = 0; }
      if (dir && !fresh) { das++; if (das >= K.das && (das - K.das) % K.arr === 0) shift(dir); }
      // turning (remembered between blocks), hard drop
      if (I.pressed('up') || I.pressed('b')) { if (phase === 'fall') turn(); else if (phase === 'wait' || phase === 'clear') pendingTurn = true; }
      if (I.pressed('a') && phase === 'fall' && cur) hardDrop();
      else if (phase === 'fall' && cur) fall(I.held('down'));
      else if (phase === 'wait') { if (--timer <= 0) spawn(); }
      else if (phase === 'clear') {
        clearF++;
        if (clearF === 3) clearBurst();
        if (clearF >= clearDur) { removeRows(); phase = 'wait'; timer = 1; }
      } else if (phase === 'frost') {
        frostF++;
        if (frostF / K.frost >= TOT + 4) finish();
      }
      if (flashF > 0) flashF--;
      if (trail.f > 0) trail.f--;
      if (kickF > 0) kickF--;
      if (hopF >= 0) { hopF++; if (hopF > 16) hopF = -1; }
      stepParticles();
    }

    /* ----------------------------------------------------------- caches */
    function ensure(g) {
      const a = api.area, W = g.W, H = g.H, sky = skyKey();   // the screen's own size: the copies below must match it
      const key = [a.x, a.y, a.w, a.h, W, H, V6.stage.portrait].join(',');
      if (!L || cache.key !== key) { L = layoutFor(a, W, H); cache.key = key; cache.sky = ''; placeMotes(); }
      if (cache.sky !== sky) build(sky);
    }
    function build(sky) {
      const G = L.G, W = L.W, H = L.H, pn = L.panel;
      const sk = new V6.Surface(W, H);
      const trees = [];
      const left = G.x0 - G.eave - 8, right = (pn.mode === 'side' ? pn.x + pn.w : G.x1 + G.eave) + 8;
      const R = V6.rng(17);
      for (let x = left - 6; x > 8; x -= 14 + Math.floor(R() * 16)) trees.push({ x, h: 22 + Math.floor(R() * 26) });
      for (let x = right + 6; x < W - 8; x += 14 + Math.floor(R() * 16)) trees.push({ x, h: 22 + Math.floor(R() * 26) });
      const moon = left > 40 ? { x: Math.max(14, Math.round(left * 0.35)), y: L.area.y + 14, r: 4 } : null;
      paintSky(sk, G, sky, { trees, moon, seed: 7 });
      if (pn.mode === 'side') {
        // the board stands on a post in the snow
        const p = pal(), mid = pn.x + (pn.w >> 1);
        sk.r(mid - 1, pn.y + pn.h - 1, 3, G.groundY - (pn.y + pn.h) + 2, p.w[2]);
        sk.vl(mid - 1, pn.y + pn.h - 1, G.groundY - (pn.y + pn.h) + 2, p.w[3]);
        sk.vl(mid - 2, pn.y + pn.h, G.groundY - (pn.y + pn.h) + 1, p.ink); sk.vl(mid + 2, pn.y + pn.h, G.groundY - (pn.y + pn.h) + 1, p.ink);
      }
      paintBoard(sk, pn.x, pn.y, pn.w, pn.h);
      boardLabels(sk, pn);
      const hs = new V6.Surface(W, H);
      paintHouse(hs, G, sky, 3);
      const lit = new V6.Surface(W, H);
      lit.buf.set(hs.buf);
      paintLight(lit, G, sky);
      cache.sky = sky; cache.sky0 = sk; cache.house = hs; cache.lit = lit;
    }
    function boardLabels(s, pn) {
      const p = pal(), small = { size: 'small', align: 'center' };
      if (pn.mode === 'side') {
        const cx = pn.x + (pn.w >> 1);
        let y = pn.y + 6;
        s.text('NEXT', cx, y, p.chalkDim, small);
        y += 5 + 4 + 2 * pn.pc + 6;
        pn.levelY = y;
        s.text('LEVEL', cx, y, p.chalkDim, small);
        y += 5 + 3 + 7 + 6;
        pn.rowsY = y;
        s.text('ROWS', cx, y, p.chalkDim, small);
        pn.nextY = pn.y + 6 + 5 + 4;
      } else {
        const y = pn.y + 6, cw = pn.colW, x0 = pn.x + 7;
        s.text('NEXT', x0 + (cw >> 1), y, p.chalkDim, small);
        s.text('LEVEL', x0 + cw + 8 + (cw >> 1), y, p.chalkDim, small);
        s.text('ROWS', x0 + 2 * (cw + 8) + (cw >> 1), y, p.chalkDim, small);
        pn.nextY = y + 5 + 3;
      }
    }
    function placeMotes() {
      if (!V6.fx || !V6.fx.motes || !L) { motes = null; return; }
      const G = L.G;
      // dust shows only in the light: the bands paintLight lifts, above the boards' shadow
      const o = { seed: 31, x: G.bx, y: G.by, w: G.bw, h: G.bh, count: 6, cols: [WD[3], WD[4], PAL.skin[2]],
        inside: (x, y) => x > G.bx + 1 && x < G.bx + G.bw * (0.25 + (y - G.by) / (2.2 * G.bh)) &&
          (y < G.by + doorTop * G.c - 2 || x > G.bx + 2 * (y - G.by - doorTop * G.c + 3)) };
      if (!motes) motes = V6.fx.motes(o); else motes.set(o);
    }

    /* -------------------------------------------------------------- draw */
    const maskAt = (x, y, id, set, want) => boardMask(pid, set, want, x, y, id);
    function draw(g, t, mode) {
      ensure(g);
      const G = L.G, c = G.c, p = pal(), sky = cache.sky;
      // the outdoors: one opaque copy
      g.buf.set(cache.sky0.buf);
      // the house, nudged by a kick (a meaningful direction, not a shake)
      const k = kickF > 0 ? kickF / kickDur : 0;
      const ox = Math.round(kickX * k) + (api.sx | 0), oy = Math.round(kickY * k) + (api.sy | 0);
      const hx = Math.max(0, G.x0 - G.eave - 2), hy = 0, hw = Math.min(L.W, G.x1 + G.eave + 3) - hx, hh = Math.min(L.H, G.groundY + 2);
      g.blit(cache.house, hx + ox, hy + oy, { sx: hx, sy: hy, sw: hw, sh: hh });
      // light through the open door: the rows above the ice, and rows being cleared once their board is out
      const litRows = mode === 'title' ? ROWS : doorTop;
      drawLight(g, G, cache.lit, litRows, ox, oy);
      if (phase === 'clear' && clearF >= 2) for (let r = 0; r < ROWS; r++) if (clearing[r + HID]) g.blit(cache.lit, G.bx + ox, G.by + r * c + oy, { sx: G.bx, sy: G.by + r * c, sw: G.bw, sh: c });
      g.push(ox, oy);
      if (motes && litRows > 0) { motes.update(0, t); motes.draw(g); }
      // blocks show from the beam down (the two rows above it are in the roof)
      g.push(0, 0, [0, G.by, L.W, L.H]);
      // the ghost, a dotted outline where the block will land
      if (cur && mode !== 'title') {
        const gy = dropY();
        if (gy > cur.y) {
          const cs = ROT[cur.type][cur.rot], ms = PMASK[cur.type][cur.rot], gc = p.ghost;
          for (let i = 0; i < 4; i++) {
            const X = G.bx + (cur.x + cs[i][0]) * c, Y = G.by + (gy + cs[i][1] - HID) * c;
            g.blit(ghostSpr(c, ms[i], (X + Y) & 1), X, Y, { col: gc });
          }
        }
      }
      // the stack (rows being cleared are drawn sliding, below)
      const frostRow = phase === 'frost' || phase === 'done' ? TOT - Math.floor(frostF / K.frost) : TOT + 1;
      for (let y = 0; y < TOT; y++) {
        if (clearing[y]) continue;
        const Y = G.by + (y - HID) * c;
        for (let x = 0; x < COLS; x++) {
          const id = pid[y * COLS + x];
          if (!id) continue;
          const lk = look[y * COLS + x], m = maskAt(x, y, id, clearing, 0);
          g.blit(cellSpr(c, y >= frostRow ? WHITE : lk >> 3, lk & 7, m), G.bx + x * c, Y);
        }
      }
      // the rows leaving through the door: the board first, then the ice, faster and faster
      let outF = 0;
      if (phase === 'clear') {
        outF = Math.min(1, clearF / 3);
        const u = Math.max(0, (clearF - 2) / Math.max(1, clearDur - 2));
        const dx = -Math.round(u * u * (G.bw + G.wl + 2));
        g.push(0, 0, [G.x0, 0, G.x1 - G.x0, G.groundY]);
        for (let y = 0; y < TOT; y++) {
          if (!clearing[y]) continue;
          const Y = G.by + (y - HID) * c;
          for (let x = 0; x < COLS; x++) {
            const id = pid[y * COLS + x];
            if (!id) continue;
            const lk = look[y * COLS + x];
            g.blit(cellSpr(c, lk >> 3, lk & 7, maskAt(x, y, id, clearing, 1)), G.bx + x * c + dx, Y);
          }
        }
        g.pop();
      }
      // the door boards up to the top of the ice
      drawDoor(g, G, Math.min(doorTop, ROWS), sky, phase === 'clear' ? boardOut : null, outF);
      // the falling block
      if (cur && mode !== 'title') {
        const cs = ROT[cur.type][cur.rot], ms = PMASK[cur.type][cur.rot];
        for (let i = 0; i < 4; i++) g.blit(cellSpr(c, cur.mat, cur.tex[i], ms[i]), G.bx + (cur.x + cs[i][0]) * c, G.by + (cur.y + cs[i][1] - HID) * c);
      }
      // a hard drop's trail, shortening over 4 frames
      if (trail.f > 0 && !api.calm) {
        const y0 = G.by + (trail.y0 - HID) * c, y1 = G.by + (trail.y1 - HID) * c;
        const top = y1 - Math.round((y1 - y0) * trail.f / 4);
        for (let j = 0; j < trail.n; j++) {
          const X = G.bx + trail.cols[j] * c + (c >> 1);
          for (let yy = top; yy < y1; yy += 2) g.p(X, yy, p.trail);
        }
      }
      // the lock flash: white for two frames
      if (flashF > 0 && !api.calm) {
        for (let i = 0; i < 4; i++) {
          const X = flashAt[i * 2], Y = flashAt[i * 2 + 1];
          if (Y < 0 || clearing[Y] || !pid[Y * COLS + X]) continue;
          g.blit(cellSpr(c, WHITE, 6, maskAt(X, Y, pid[Y * COLS + X], clearing, 0)), G.bx + X * c, G.by + (Y - HID) * c, { col: p.mats[WHITE].hi });
        }
      }
      g.pop();
      // sawdust and chips (none while motion is off: they carry no information)
      if (!api.calm) for (let i = 0; i < NP; i++) {
        if (life[i] <= 0) continue;
        const X = Math.round(px[i]), Y = Math.round(py[i]);
        if (psz[i] > 1) g.r(X, Y, 2, 2, pcol[i]); else g.p(X, Y, pcol[i]);
      }
      g.pop();
      drawBoard(g);
    }
    /** the board's values: the next block, the level, the rows and a tally to the next level */
    function drawBoard(g) {
      const pn = L.panel, p = pal(), pc = pn.pc;
      const nx = pn.mode === 'side' ? pn.x + (pn.w >> 1) : pn.x + 7 + (pn.colW >> 1), ny = pn.nextY;
      if (next) {
        const cs = ROT[next.type][0], ms = PMASK[next.type][0];
        let minX = 9, maxX = -1, minY = 9, maxY = -1;
        for (let i = 0; i < 4; i++) { minX = Math.min(minX, cs[i][0]); maxX = Math.max(maxX, cs[i][0]); minY = Math.min(minY, cs[i][1]); maxY = Math.max(maxY, cs[i][1]); }
        const w = (maxX - minX + 1) * pc, h = (maxY - minY + 1) * pc;
        const x0 = nx - (w >> 1), y0 = ny + ((2 * pc - h) >> 1);
        for (let i = 0; i < 4; i++) g.blit(cellSpr(pc, next.mat, next.tex[i], ms[i]), x0 + (cs[i][0] - minX) * pc, y0 + (cs[i][1] - minY) * pc);
      }
      const hop = hopF >= 0 && !api.calm && V6.hot && V6.hot.hop ? V6.hot.hop(hopF / 60) : 0;
      const body = { align: 'center' };
      if (pn.mode === 'side') {
        const cx = pn.x + (pn.w >> 1);
        g.text(String(level), cx, pn.levelY + 8 + hop, p.chalkHi, body);
        g.text(String(rows), cx, pn.rowsY + 8, p.chalkHi, body);
        tally(g, cx - 9, pn.rowsY + 8 + 10, rows % K.perLevel, p);
      } else {
        const cw = pn.colW, x0 = pn.x + 7, y = pn.nextY + 1;
        g.text(String(level), x0 + cw + 8 + (cw >> 1), y + hop, p.chalkHi, body);
        g.text(String(rows), x0 + 2 * (cw + 8) + (cw >> 1), y, p.chalkHi, body);
        tally(g, x0 + 2 * (cw + 8) + (cw >> 1) - 9, y + 10, rows % K.perLevel, p);
      }
    }
    function tally(g, x, y, n, p) {
      for (let i = 0; i < 10; i++) g.r(x + i * 2, y, 1, 3, i < n ? p.chalk : p.board2);
    }

    const game = {
      reset,
      update,
      draw,
      resize() { L = null; },
      // the windows leave the house in view where there is room beside it
      clear() {
        const G = (L || layoutFor(api.area, api.W, api.H)).G;
        return { x: G.x0 - 2, y: G.by, w: G.x1 - G.x0 + 4, h: G.bh };
      },
      // for test plans: lay the bottom rows of the stack ('.' empty; a letter is one block across rows)
      set(list) {
        const keep = phase;
        pid.fill(0); look.fill(0); clearing.fill(0);
        list.slice().reverse().forEach((row, k) => {
          const y = TOT - 1 - k;
          for (let x = 0; x < COLS; x++) if (row[x] !== '.' && row[x] !== ' ') {
            const ch = row.charCodeAt(x);
            pid[y * COLS + x] = 100000 + ch; look[y * COLS + x] = (ch % 3) * 8 + ((x * 3 + y) & 7);
          }
        });
        updateDoor();
        return keep;
      },
      force(type) { if (cur) { cur.type = type; cur.rot = 0; cur.x = SPAWN_X[type]; cur.y = SPAWN_Y[type]; } return !!cur; },
      setRows(n) { rows = n; level = Math.min(K.maxLevel, 1 + Math.floor(rows / K.perLevel)); },
      state: () => ({ phase, score, rows, level, doorTop, cur: cur && { type: cur.type, rot: cur.rot, x: cur.x, y: cur.y }, next: next && next.type, bag: bag.slice(), L: L && { c: L.G.c, mode: L.panel.mode, bx: L.G.bx, by: L.G.by } }),
      board: () => { const out = []; for (let y = 0; y < TOT; y++) { let s = ''; for (let x = 0; x < COLS; x++) s += pid[y * COLS + x] ? '#' : '.'; out.push(s); } return out; }
    };
    DEBUG.game = game;
    return game;
  }

  /* ============================================================= the picture
     A small looping picture for the games screen: a square block drops into
     the gap, the bottom row slides out through the door with a puff of
     sawdust, the rest settles; 4.4 s a loop. Motion off: a still of the
     block on its way down. Runs without a game. */
  const MINI_ROWS = 5, MINI_COLS = 6;
  const MINI_LOOK = { 1: [1, 2], 2: [0, 0], 3: [0, 4], 7: [WHITE, 6], 9: [1, 7] };
  /* the three states of the little stack, made once: before the square
     lands, after (the bottom row full), and after the row has gone; each
     square with its block id and its mask (the sliding row on its own) */
  const MINI = (() => {
    const base = ['......', '......', '7....3', '7.2..3', '122..3'].map(r => r.split('').map(ch => (ch === '.' ? 0 : +ch)));
    const landed = base.map(r => r.slice());
    landed[3][3] = landed[3][4] = landed[4][3] = landed[4][4] = 9;
    const after = [[0, 0, 0, 0, 0, 0]].concat(landed.slice(0, MINI_ROWS - 1).map(r => r.slice()));
    function cells(grid, split) {
      const out = [];
      const at = (r, q) => (r >= 0 && r < MINI_ROWS && q >= 0 && q < MINI_COLS ? grid[r][q] : 0);
      for (let r = 0; r < MINI_ROWS; r++) for (let q = 0; q < MINI_COLS; q++) {
        const id = grid[r][q];
        if (!id) continue;
        const part = split && r === MINI_ROWS - 1;
        const same = (rr, qq) => at(rr, qq) === id && (!split || (rr === MINI_ROWS - 1) === part);
        const U = same(r - 1, q), R = same(r, q + 1), D = same(r + 1, q), Lf = same(r, q - 1);
        let m = (U ? 1 : 0) | (R ? 2 : 0) | (D ? 4 : 0) | (Lf ? 8 : 0);
        if (U && Lf && !same(r - 1, q - 1)) m |= 16;
        if (U && R && !same(r - 1, q + 1)) m |= 32;
        if (D && R && !same(r + 1, q + 1)) m |= 64;
        if (D && Lf && !same(r + 1, q - 1)) m |= 128;
        const lk = MINI_LOOK[id] || [0, 6];
        out.push({ r, q, mat: lk[0], tex: lk[1], m, slide: part });
      }
      return out;
    }
    const top = grid => { for (let r = 0; r < MINI_ROWS; r++) if (grid[r].some(v => v)) return r; return MINI_ROWS; };
    return {
      fall: { cells: cells(base, false), top: top(base) },
      landed: { cells: cells(landed, false), top: top(landed) },
      sliding: { cells: cells(landed, true), top: top(landed) },
      after: { cells: cells(after, false), top: top(after) },
      out: new Uint8Array([0, 0, 0, 0, 1])
    };
  })();
  const PREV = { key: '', s: null, lit: null, G: null };
  function preview(g, x, y, w, h, t) {
    const p = pal(), sky = skyKey(), rows = MINI_ROWS, cols = MINI_COLS;
    const c = Math.max(3, Math.min(9, Math.floor((h - 14) / rows), Math.floor((w - 14) / cols)));
    const key = w + ',' + h + ',' + sky + ',' + c;
    if (PREV.key !== key) {
      const bw = cols * c, bx = Math.floor((w - bw) / 2) + 2, by = h - floorOf(c) - 3 - rows * c;
      const G = geometry(c, cols, rows, bx, by, 1);
      const sk = new V6.Surface(w, h);
      paintSky(sk, G, sky, { small: true, trees: [{ x: 4, h: Math.round(h * 0.45) }, { x: w - 6, h: Math.round(h * 0.38) }] });
      paintHouse(sk, G, sky, 5);
      const lit = new V6.Surface(w, h);
      lit.buf.set(sk.buf);
      paintLight(lit, G, sky);
      PREV.key = key; PREV.s = sk; PREV.lit = lit; PREV.G = G;
    }
    const G = PREV.G;
    // the loop: the square falls a row every 250 ms, locks, the full row slides out, the rest settles
    const T = V6.motion ? t % 4.4 : 1.0;
    const sqY = -2 + Math.min(5, Math.floor(T / 0.25));
    const landed = T >= 1.5, sliding = T >= 1.8 && T < 2.3, gone = T >= 2.3;
    const st = gone ? MINI.after : sliding ? MINI.sliding : landed ? MINI.landed : MINI.fall;
    g.blit(PREV.s, x, y);
    drawLight(g, G, PREV.lit, st.top, x, y);
    if (sliding) g.blit(PREV.lit, x + G.bx, y + G.by + (rows - 1) * c, { sx: G.bx, sy: G.by + (rows - 1) * c, sw: G.bw, sh: c });
    g.push(x, y);
    const u = sliding ? (T - 1.8) / 0.5 : 0, dx = -Math.round(u * u * (G.bw + G.wl + 2));
    for (let i = 0; i < st.cells.length; i++) {
      const e = st.cells[i], spr = cellSpr(c, e.mat, e.tex, e.m);
      if (!e.slide) { g.blit(spr, G.bx + e.q * c, G.by + e.r * c); continue; }
      g.push(0, 0, [G.x0, 0, G.x1 - G.x0, h]);
      g.blit(spr, G.bx + e.q * c + dx, G.by + e.r * c);
      g.pop();
    }
    if (sliding) {
      // a puff of sawdust along the seam and out of the door
      const k = Math.floor((T - 1.8) / 0.06), ry = G.by + (rows - 1) * c;
      if (k < 8) for (let i = 0; i < 7; i++) g.p(G.bx + Math.floor(V6.hash(i, 3, 5) * G.bw) - k, ry - 1 - Math.floor(k * (0.4 + V6.hash(i, 4, 5) * 0.6)), p.saw[1 + (i % 3)]);
      if (k < 7) for (let i = 0; i < 4; i++) g.p(G.x0 - 1 - k * (1 + (i & 1)), ry + 1 + i, p.saw[1 + (i % 3)]);
    }
    if (!landed) {
      g.push(0, 0, [G.bx, G.by, G.bw, G.bh]);
      for (let i = 0; i < 4; i++) g.blit(cellSpr(c, 1, 7, (i & 1 ? 8 : 2) | (i >> 1 ? 1 : 4)), G.bx + (3 + (i & 1)) * c, G.by + (sqY + (i >> 1)) * c);
      g.pop();
    }
    drawDoor(g, G, st.top, sky, sliding ? MINI.out : null, sliding ? Math.min(1, (T - 1.8) / 0.08) : 0);
    g.pop();
  }

  /* ================================================================ icon */
  function icon() {
    const s = new V6.Surface(16, 16), c = 6;
    // one block of four squares, scored where it will split, on sawdust
    s.blit(cellSpr(c, 0, 0, 2 | 4), 2, 2); s.blit(cellSpr(c, 0, 7, 8 | 4), 8, 2);
    s.blit(cellSpr(c, 0, 2, 1 | 2), 2, 8); s.blit(cellSpr(c, 0, 6, 1 | 8), 8, 8);
    const p = pal();
    for (let x = 1; x < 15; x++) { s.p(x, 14, p.saw[x % 3 === 1 ? 2 : 1]); s.p(x, 15, p.saw[x % 4 === 0 ? 1 : 0]); }
    const chars = 'abcdefghijklmnopqrstuvwxyz', palOut = {}, back = new Map(), rows = [];
    for (let y = 0; y < 16; y++) {
      let r = '';
      for (let x = 0; x < 16; x++) {
        const v = s.buf[y * 16 + x];
        if (!v) { r += '.'; continue; }
        if (!back.has(v)) { const ch = chars[back.size]; back.set(v, ch); palOut[ch] = V6.hexOf(v); }
        r += back.get(v);
      }
      rows.push(r);
    }
    return { rows, pal: palOut };
  }

  const DEBUG = { game: null };
  let ICON = null;
  try { ICON = icon(); } catch (e) { ICON = null; }
  V6.games.define('icehouse', {
    title: 'Ice House',
    order: 3,
    line: 'Blocks of pond ice fall into the ice house. Fill a row from wall to wall and it slides out the door.',
    keys: [['← →', 'Move'], ['↓', 'Fall faster'], ['↑ or X', 'Turn'], ['Space', 'Drop']],
    // Turn sits with Drop under the right thumb: on the d-pad's up key the word does not fit (games.css)
    touch: { left: '←', right: '→', down: '↓', b: 'Turn', a: 'Drop' },
    scoreLabel: 'Score',
    icon: ICON || undefined,
    preview,
    debug: DEBUG,
    create
  });
})();
