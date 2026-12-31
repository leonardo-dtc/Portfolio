'use strict';
/* v6 · game-resurface.js: Resurface, the snake. Owner: the Resurface builder.
   Registers V6.games.define('resurface', ...) with the shared frame in games.js
   (read its header for the definition, the hooks and the api).

   THE GAME  A rink seen from above. The resurfacer is the head of the snake and
   the strip of wet ice it lays behind it is the body. One puck lies on the ice
   at a time; driving over it makes the strip one cell longer. The oldest wet
   cell dries as the machine moves (the tail). Driving into the boards or over
   the wet strip ends the run. Arrows or WASD, the d-pad, or swipes and taps on
   the ice steer. The score is the pucks.

   RULES (snake design notes, read live on 2026-11-21)
     grid      10 x 10 art px cells, the board as large as the play area allows,
               at most 32 x 18 cells (long x short), the rink's corners cut on a
               radius of 1 to 3 cells (3 on any usual screen). The machine moves cell to cell at a constant
               speed, drawn between cells in whole pixels; it turns at cell
               centres. Ben Windley, Snake: smooth movement on a grid system,
               benwindley.github.io/blog/low-level%20programming/snake/
               Snake_SmoothMovementOnAGridSystem (turn when the next tile is
               lined up; input can come faster than ticks).
     turns     a queue of at most 2; a turn is kept only when it is at right
               angles to the last queued direction (or the heading), so a
               reverse is never queued and two quick turns make a U.
               post-push-party's snake, docs.rs/crate/post-push-party/0.1.9/
               source/src/game/snake/game.rs (MAX_PENDING_TURNS = 2, perpendicular
               to the last queued, one turn per step); Let's Reinvent the Wheel,
               letsreinventthewheel.github.io/blog/snake-rewind-ep2 (turns buffered
               when valid, no 180 degree reversal). Ours adds a grace: a turn in
               the first fifth of a move (at most 34 ms, two frames) with nothing
               queued still takes the cell just left, if the way is clear there.
     tail      the head may enter the cell the tail is leaving in the same move
               (the classic rule), never one that stays wet.
     speed     140 ms a cell, 10 ms faster every 3 pucks, never under 75 ms
               (reached at 21 pucks). Between the curves read: 100 ms less 2 ms a
               fruit with a 40 ms floor (Nwagyu tutorial, nwagyu.org/reference/
               tutorial/13-increasing-speed.html); 200 to 30 ms on score /
               (10 + score) (post-push-party, .../0.1.7/source/src/game/snake/
               mod.rs); 100 ms a step (Let's Reinvent the Wheel). Slower at the
               start because a cell here is 10 px. A 0.45 s idle before the first
               move, in which a turn can already be queued.

   FEEL
     Sources: Jan Willem Nijman, "The Art of Screenshake" (INDIGO 2013), read
     through Game Developer, gamedeveloper.com/design/vlambeer-co-founder-
     shares-advice-on-building-better-action-games (30 small tweaks; the screen
     shakes slightly against the gunfire), and the effect list of DK Liao's
     recreation of the talk (hit pause, permanence, knockback); Martin Jonasson
     and Petri Purho, "Juice it or lose it" (GDC Europe 2012, gdcvault.com/play/
     1016487) and its source, github.com/grapefrukt/juicy-breakout (Settings.as:
     every effect a toggle, tween-in 0.7 s, shake power 0.5; Shaker.as: a spring
     with drag 0.1 and elasticity 0.1; Main.as: shake against the ball's
     velocity, 5 impact particles in a 90 degree fan; BallImpactParticle.as:
     life 0.3 to 0.6 s); Folmer Kelly, "Don't Juice It or Lose It" (GDC Europe
     2014, gdcvault.com/play/1020861): effects must belong to the place.
     - pickup: a spray of 6 shavings in a 90 degree fan from the front corners,
       living 0.3 to 0.45 s, sliding to a stop; the next puck pops in over 2
       frames of 60 ms (a tween-in done as frames, never scaled). No shake.
     - crash: a 70 ms hit stop, a kick of 2, 1, 1, 0 px along the heading on
       30 ms frames instead of a random shake (the spring's first swing, aimed
       like juicy-breakout's), a splash of 14 drops thrown back past the sides,
       a skid (half a cell over wet ice, with a 1 px shimmy every 50 ms; into
       the gap a corner leaves before the boards), and a puddle and drops that
       stay on the ice (permanence). The window opens 0.6 s after contact.
     - permanence: the ice the strip has dried on stays fresh (no snow, no
       skate marks), so a run leaves its path on the rink.
     - Kelly: shavings and water only, never dust or sparks.
     Motion off (api.calm): no hit stop, no kick, no spray, no splash, no pop, no
     skid, no shimmer, the beacon lit and still; the puddle is drawn at once and
     the window opens at once.

   LOOK
     - The machine is the wipe's resurfacer seen from above (main.js ZROWS and
       Antillese's Zamboni Mayhem in REFERENCES.md): white body, rink-blue trim,
       the snow tank in front with the beacon on its lid (blinking twice a
       second, as in the wipe), the operator at the back on the machine's left,
       the conditioner and towel trailing. 10 x 15 px, the four directions drawn
       as separate sprites: Slynyrd, Pixelblog 22, slynyrd.com/blog/2019/10/21/
       pixelblog-22-top-down-character-sprites (up, down and side views, sizes
       in tile units, the head a third to half of a figure); the left is drawn
       too because the light stays at the upper left and the operator keeps to
       the machine's left. Sizes as in top-down vehicle sets (MinZinn, Pixel
       Vehicles, minzinn.itch.io/pixelvehicles: 16 or 32 px tiles); one light,
       so the shading goes one way and never all round (Kenney, Improving 2D
       vector art, kenney.nl/learn/improving-2d-vector-art: no pillow shading).
     - Leonardo at the wheel: a top-down head in his hair colour with his coat
       on the shoulders, both sampled from V6.leo's own sprite, so the visitor's
       look carries over (rebuilt on V6.on('look')).
     - The wet strip: an 8 px band (the conditioner's width) in the ice's wet
       tone with the painted lines a step darker through it, and a gloss line on
       its lit edge whose dashes drift toward the tail at 6 px/s (a 13 px period,
       a 3 px dash with a brighter middle; one pixel every 167 ms, Ferrari's slow
       clock): Slynyrd, Pixelblog 10, slynyrd.com/blog/2018/10/12/pixelblog-10-
       water-in-motion (pulsing lines show which way water runs; keep the speed
       low for slow, subtle motion). Behind the tail it dries in the wipe's
       steps: solid, a 50 % checker, 25 %, gone (main.js DRY_MS, the 05 notes),
       one cell a step. The dry ice stays still (saint11 Ice in REFERENCES.md).
     - The rink: rounded boards with an ink line on both sides and a 2 px cap
       lit on the faces that meet the light, their shadow on the ice under the
       top and left boards and on the floor down and right; the painted lines
       placed by a rink's proportions (goal lines at 5.5 % of the length, blue
       lines at 37.5 %, the centre line, five circles of 0.18 the width, the
       creases, the dots); no nets (they come off for resurfacing). The old ice
       carries a light snow (2.2 % of pixels) and faint skate marks, long
       shallow arcs with every other pixel lit. The door the machine came in by
       is in the boards at the start end, and where the floor beside the rink
       has room (wide screens) the snow pile it dumps sits outside the door.
     - The choice screen: def.preview loops the machine round a few cells in a
       corner of the rink (0.24 s a cell), laying its strip and taking a puck;
       def.icon is the machine from above, 16 x 16, with its strip drying.
     - Light and colours follow the sky (V6.skyPal of night, dusk, day).

   DEBUG  V6.games.def('resurface')._game._debug() reads the state; _grow(n)
   lengthens the strip (for checks of long strips).

   Speed: the rink is drawn once per layout and sky into three buffers (old ice,
   fresh ice, wet ice); a frame is one copy of the running ice buffer, the strip
   copied from the wet buffer, and the sprites. Nothing is allocated per frame. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.games || !V6.games.define || !V6.PAL) return;
  const PAL = V6.PAL;
  const col = c => V6.col(c);
  const BAY = V6.BAYER;

  /* ------------------------------------------------------------ numbers */
  const K = {
    C: 10, band: 8, boards: 4,
    maxLong: 32, maxShort: 18, minCells: 6,
    startMs: 140, stepMs: 10, every: 3, minMs: 75,
    startLen: 3, queue: 2, ready: 0.45,
    grace: 0.2, graceMs: 34,
    swipe: 6,
    spray: { n: 6, life: [0.3, 0.45], speed: [26, 52] },
    splash: { n: 14, life: [0.35, 0.6], speed: [22, 64] },
    hitstop: 70, kick: [2, 1, 1, 0], kickMs: 30,
    over: 0.6, pop: 0.06,
    shim: { period: 13, dash: 3, speed: 6 }
  };
  const NOOPT = {};
  const DIRS = { up: { x: 0, y: -1, k: 'up' }, down: { x: 0, y: 1, k: 'down' }, left: { x: -1, y: 0, k: 'left' }, right: { x: 1, y: 0, k: 'right' } };
  const ORDER = ['up', 'down', 'left', 'right'];

  /* ------------------------------------------------------------- colours
     The light follows the site's sky: the ice, the snow on the boards, the
     ground and the dark come from V6.skyPal(sky) (the ice's middle step is the
     dry ice, its lit step the snow and skate marks; the darkest ground or the
     ice's deep step is the wet strip). The painted lines are the flame and
     rink ramps, a step darker under water. Every colour is a V6.PAL entry. */
  const TONES = {};
  function tones(sky) {
    const k = sky === 'day' || sky === 'dusk' ? sky : 'night';
    if (TONES[k]) return TONES[k];
    const SP = (V6.skyPal ? V6.skyPal(k) : PAL.sky[k]) || PAL.sky.night;
    const S = PAL.slate, P = PAL.plum, F = PAL.flame, R = PAL.topic.rink, ice = SP.ice, snow = SP.snow, gr = SP.ground, tr = SP.tree;
    let t;
    if (k === 'day') t = {
      arena: gr[0], arenaDark: S[4],
      capLit: snow[2], cap: snow[1], capShade: snow[0],
      ice: ice[1], mark: ice[2], shadow: snow[0], fresh: ice[1],
      wet: ice[0], wetShadow: PAL.ladder.day[2], gloss: snow[1], glint: ice[2],
      red: F[2], blue: R[2], redWet: F[1], blueWet: R[1],
      door: S[6], snow: snow[2], snow2: snow[1], puckHi: P[3]
    };
    else if (k === 'dusk') t = {
      arena: tr[1], arenaDark: tr[0],
      capLit: snow[2], cap: snow[1], capShade: snow[0],
      ice: ice[1], mark: ice[2], shadow: ice[0], fresh: ice[1],
      wet: gr[0], wetShadow: tr[1], gloss: ice[2], glint: SP.snowLight[1] || snow[2],
      red: F[1], blue: R[1], redWet: F[0], blueWet: R[0],
      door: ice[0], snow: snow[2], snow2: snow[1], puckHi: P[3]
    };
    else t = {
      arena: tr[2], arenaDark: tr[0],
      capLit: snow[2], cap: snow[1], capShade: snow[0],
      ice: ice[1], mark: ice[2], shadow: ice[0], fresh: ice[1],
      wet: gr[0], wetShadow: tr[2], gloss: ice[2], glint: snow[2],
      red: F[0], blue: R[1], redWet: PAL.flameDeep, blueWet: R[0],
      door: ice[0], snow: snow[2], snow2: snow[1], puckHi: P[3]
    };
    const out = {};
    for (const n in t) out[n] = col(t[n]);
    out.ink = col(PAL.ink); out.deep = col(PAL.deep);
    out.puck = col(PAL.plum[1]); out.puckRim = col(PAL.plum[0]);
    return (TONES[k] = out);
  }
  const skyKey = () => (V6.sky === 'day' || V6.sky === 'dusk' ? V6.sky : 'night');

  /* ----------------------------------------------------------- the machine
     Four directions, each drawn on its own (light from the upper left on every
     one; the operator on the machine's left). Letters: k ink; W w m body lit,
     base, shade; c b B rink-blue trim lit, base, shade; d steering wheel; t
     cockpit floor; i h H hair lit, base, shade; q p P coat lit, base, shade;
     e E Q conditioner lit, base, shade; o s towel lit, shade; r tyre; y beacon. */
  const MACHINE = {
    up: [
      '..kkkkkk..',
      '.kWWWWWWk.',
      'kcWwwwwmBk',
      'rcWwwwwmBr',
      'rcWwwwyyBr',
      'kcmmmmmmBk',
      'kWWdddWwmk',
      'kWtihhtwmk',
      'rWqhhhpwmr',
      'rWqpHpPwmr',
      'kWtPPPtwmk',
      'keeeeeeeEk',
      'kEEEEEEEQk',
      'kooooooosk',
      '.kkkkkkkk.'
    ],
    down: [
      '.kkkkkkkk.',
      'kooooooosk',
      'keeeeeeeEk',
      'kEEEEEEEQk',
      'kWwtqqqtmk',
      'rWwqpipPmr',
      'rWwqhhhPmr',
      'kWwthhHtmk',
      'kmmmdddmmk',
      'kcWWWWWWBk',
      'rcyywwwmBr',
      'rcWwwwwmBr',
      'kcWwwwwmBk',
      '.kmmmmmmk.',
      '..kkkkkk..'
    ],
    right: [
      '.kkkkrrkkkrrk..',
      'koeeWWWWWcccck.',
      'koeEtqqtmWWWWWk',
      'koeEqpihdWwwwmk',
      'koeEphhhdWwwwmk',
      'koeEpphHdWwwwmk',
      'koeEtPPtmWywwmk',
      'koeEwwwwmmymmmk',
      'ksEQmmmmmBBBBk.',
      '.kkkkrrkkkrrk..'
    ],
    left: [
      '..krrkkkrrkkkk.',
      '.kccccWWWWWeeok',
      'kWWWymWwwwweEsk',
      'kWwwymWtqqteEsk',
      'kWwwwmdihpPeEsk',
      'kWwwwmdhhHPeEsk',
      'kWwwwmdhHpPeEsk',
      'kmmmmmmtPPteEsk',
      '.kBBBBmmmmmEQsk',
      '..krrkkkrrkkkk.'
    ]
  };
  /* where the sprite sits against the cell it heads for: the front edge on the
     cell's front edge, the rear overhanging into the cell behind (wet ice) */
  const MOFF = { up: [0, 0], down: [0, -5], right: [-5, 0], left: [0, 0] };

  const lum = v => (v & 255) * 0.299 + ((v >>> 8) & 255) * 0.587 + ((v >>> 16) & 255) * 0.114;
  /** the hair and coat of the character as it is drawn now (the visitor's look) */
  function sampleLook() {
    const out = { hair: [PAL.hair[1], PAL.hair[2], PAL.hair[3]].map(col), coat: [PAL.cloth[1], PAL.cloth[2], PAL.cloth[3]].map(col) };
    try {
      const s = V6.leo && V6.leo.frame ? V6.leo.frame('base', 'idle', 0, 1) : null;
      if (!s || !s.buf) return out;
      const skip = new Set([col(PAL.ink), col(PAL.deep), 0].concat(PAL.skin.map(col)));
      let top = -1;
      for (let y = 0; y < s.H && top < 0; y++) for (let x = 0; x < s.W; x++) if (s.buf[y * s.W + x]) { top = y; break; }
      if (top < 0) return out;
      const tally = (y0, y1, extra) => {
        const m = new Map();
        for (let y = Math.max(0, y0); y < Math.min(s.H, y1); y++) for (let x = 0; x < s.W; x++) {
          const v = s.buf[y * s.W + x];
          if (skip.has(v) || (extra && extra.has(v))) continue;
          m.set(v, (m.get(v) || 0) + 1);
        }
        return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(e => e[0]).sort((a, b) => lum(a) - lum(b));
      };
      const hair = tally(top + 1, top + 5);
      if (hair.length) out.hair = fill3(hair);
      const coat = tally(top + 16, top + 22, new Set(hair));
      if (coat.length) out.coat = fill3(coat);
    } catch (e) { /* keep the defaults */ }
    return out;
  }
  function fill3(a) { return a.length >= 3 ? a : a.length === 2 ? [a[0], a[0], a[1]] : [a[0], a[0], a[0]]; }

  let SPR = null, sprLook = null;
  if (V6.on) V6.on('look', () => { SPR = null; });
  function sprites() {
    const key = (V6.state && V6.state.look) || '';
    if (SPR && key === sprLook) return SPR;
    sprLook = key;
    const L = sampleLook(), S = PAL.slate, R = PAL.topic.rink;
    const pal = {
      k: PAL.ink, W: S[9], w: S[8], m: S[7],
      c: R[2], b: R[1], B: R[0],
      d: S[1], t: S[2],
      i: L.hair[2], h: L.hair[1], H: L.hair[0],
      q: L.coat[2], p: L.coat[1], P: L.coat[0],
      e: S[6], E: S[5], Q: S[4],
      o: S[7], s: S[6], r: S[0], y: PAL.flame[1]
    };
    SPR = {};
    for (const d of ORDER) {
      const rows = MACHINE[d], s = V6.sprite(rows, pal);
      s.beacon = [];
      rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === 'y') s.beacon.push(x, y); });
      SPR[d] = s;
    }
    return SPR;
  }
  /** the machine with its front edge on the cell at (x, y) (top left), heading d */
  function drawMachine(g, x, y, d, t, lit) {
    const s = sprites()[d], o = MOFF[d];
    const X = x + o[0], Y = y + o[1];
    g.blit(s, X, Y, NOOPT);
    // the beacon blinks twice a second (the wipe's machine); still and lit when motion is off
    const on = lit !== undefined ? lit : (!V6.motion || Math.floor(t / 0.25) % 2 === 0);
    if (on) {
      const b = s.beacon;
      for (let k = 0; k < b.length; k += 2) g.p(X + b[k], Y + b[k + 1], k ? PAL.flame[3] : PAL.flame[4]);
    }
  }

  /* --------------------------------------------------------------- puck
     5 x 5, ink fill, a darker rim, the top face lit at the upper left, and a
     1 px shadow down and right. */
  function drawPuck(g, x, y, T, glint) {
    // shadow
    g.r(x + 2, y + 5, 3, 1, T.shadow); g.r(x + 5, y + 2, 1, 3, T.shadow); g.p(x + 4, y + 4, T.shadow);
    g.r(x + 1, y, 3, 1, T.puckRim); g.r(x + 1, y + 4, 3, 1, T.puckRim);
    g.r(x, y + 1, 1, 3, T.puckRim); g.r(x + 4, y + 1, 1, 3, T.puckRim);
    g.r(x + 1, y + 1, 3, 3, T.puck);
    g.p(x + 1, y + 1, glint ? T.glint : T.puckHi); g.p(x + 2, y + 1, T.puckHi);
  }

  /* -------------------------------------------------------------- the rink
     Layout: cells, the rink's place inside the play area, the corner cut. */
  function makeLayout(area, W, H) {
    const C = K.C, B = K.boards;
    let cols = Math.floor((area.w - 2 * (B + 1)) / C), rows = Math.floor((area.h - 2 * (B + 1)) / C);
    if (cols >= rows) { cols = Math.min(cols, K.maxLong); rows = Math.min(rows, K.maxShort); }
    else { cols = Math.min(cols, K.maxShort); rows = Math.min(rows, K.maxLong); }
    cols = Math.max(K.minCells, cols); rows = Math.max(K.minCells, rows);
    const iw = cols * C, ih = rows * C;
    const ox = Math.round(area.x + (area.w - iw) / 2), oy = Math.round(area.y + (area.h - ih) / 2);
    const R = C * Math.max(1, Math.min(3, Math.floor(Math.min(cols, rows) / 5)));
    const L = { W, H, cols, rows, C, B, ox, oy, iw, ih, R, long: cols >= rows ? 'x' : 'y', left: Math.max(0, area.x - 2) };
    L.play = new Uint8Array(cols * rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x0 = i * C, y0 = j * C;
      const ok = insideRR(x0, y0, iw, ih, R) && insideRR(x0 + C, y0, iw, ih, R) && insideRR(x0, y0 + C, iw, ih, R) && insideRR(x0 + C, y0 + C, iw, ih, R);
      L.play[j * cols + i] = ok ? 1 : 0;
    }
    return L;
  }
  /** a point (continuous, rink-interior coordinates) inside the rounded rectangle */
  function insideRR(x, y, w, h, r) {
    if (x < -1e-6 || y < -1e-6 || x > w + 1e-6 || y > h + 1e-6) return false;
    let dx = 0, dy = 0;
    if (x < r) dx = r - x; else if (x > w - r) dx = x - (w - r);
    if (y < r) dy = r - y; else if (y > h - r) dy = y - (h - r);
    return dx * dx + dy * dy <= r * r + 1e-6;
  }
  /** the same test for a pixel of the screen, against the rink grown by e px */
  function pixIn(L, x, y, e) {
    const cx = x + 0.5 - (L.ox - e), cy = y + 0.5 - (L.oy - e), w = L.iw + 2 * e, h = L.ih + 2 * e, r = L.R + e;
    if (cx < 0 || cy < 0 || cx > w || cy > h) return false;
    let dx = 0, dy = 0;
    if (cx < r) dx = r - cx; else if (cx > w - r) dx = cx - (w - r);
    if (cy < r) dy = r - cy; else if (cy > h - r) dy = cy - (h - r);
    return dx * dx + dy * dy <= r * r;
  }

  /* Draws the rink into a surface the size of the stage. kind: 'old' (skate
     marks), 'fresh' (none), 'wet' (wet tones, the lines darker under water). */
  function paintRink(s, L, T, kind) {
    const W = L.W, H = L.H, b = s.buf;
    const wet = kind === 'wet';
    const ice = wet ? T.wet : kind === 'fresh' ? T.fresh : T.ice;
    const shadow = wet ? T.wetShadow : T.shadow;
    // the arena floor and the boards (the same in every buffer; only the ice differs)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let v;
      if (pixIn(L, x, y, 0)) v = ice;
      else if (pixIn(L, x, y, 1)) v = T.ink;
      else if (pixIn(L, x, y, 3)) {
        // the cap: lit where its face meets the light (outer half of the top and
        // left boards, inner half of the bottom and right), shaded opposite
        const outer = !pixIn(L, x, y, 2);
        const cx = x + 0.5 - (L.ox + L.iw / 2), cy = y + 0.5 - (L.oy + L.ih / 2);
        const tl = (cx / L.iw) + (cy / L.ih) < 0; // the top-left half of the ring
        v = tl ? (outer ? T.capLit : T.cap) : (outer ? T.capShade : T.capLit);
      } else if (pixIn(L, x, y, 4)) v = T.ink;
      else {
        // the arena floor, with the boards' shadow falling down and right
        const sh = pixIn(L, x - 1, y - 1, 4) || pixIn(L, x - 2, y - 2, 4) && ((x + y) & 1);
        v = sh ? T.arenaDark : T.arena;
      }
      b[y * W + x] = v;
    }
    const X0 = L.ox, Y0 = L.oy, iw = L.iw, ih = L.ih;
    const inIce = (x, y) => x >= X0 && y >= Y0 && x < X0 + iw && y < Y0 + ih && b[y * W + x] === ice;
    const put = (x, y, c) => { if (inIce(x, y)) b[y * W + x] = c; };
    // the boards' shadow on the ice, under the top and left boards
    for (let y = Y0; y < Y0 + ih; y++) for (let x = X0; x < X0 + iw; x++) {
      if (!pixIn(L, x, y, 0)) continue;
      const a = !pixIn(L, x - 1, y, 0) || !pixIn(L, x, y - 1, 0);
      const c2 = !pixIn(L, x - 2, y, 0) || !pixIn(L, x, y - 2, 0);
      if (a) b[y * W + x] = shadow;
      else if (c2 && ((x + y) & 1)) b[y * W + x] = shadow;
    }
    // painted lines, placed by a rink's proportions along its long side
    const red = wet ? T.redWet : T.red, blue = wet ? T.blueWet : T.blue;
    const along = L.long === 'x';
    const LEN = along ? iw : ih, WID = along ? ih : iw;
    const at = (u, v, c) => (along ? put(X0 + u, Y0 + v, c) : put(X0 + v, Y0 + u, c));
    const band = (u0, thick, c) => { for (let u = u0; u < u0 + thick; u++) for (let v = 0; v < WID; v++) at(u, v, c); };
    const ring = (cu, cv, r, c) => {
      // a 1 px circle (midpoint), in rink-interior coordinates
      let x = r, y = 0, e = 1 - r;
      while (x >= y) {
        at(cu + x, cv + y, c); at(cu - x, cv + y, c); at(cu + x, cv - y, c); at(cu - x, cv - y, c);
        at(cu + y, cv + x, c); at(cu - y, cv + x, c); at(cu + y, cv - x, c); at(cu - y, cv - x, c);
        y++;
        if (e < 0) e += 2 * y + 1; else { x--; e += 2 * (y - x) + 1; }
      }
    };
    const dot = (cu, cv, c) => { at(cu, cv, c); at(cu + 1, cv, c); at(cu, cv + 1, c); at(cu + 1, cv + 1, c); };
    const goal = Math.round(LEN * 0.055), blueAt = Math.round(LEN * 0.375), mid = Math.round(LEN / 2);
    const rC = Math.max(6, Math.round(WID * 0.18)), lat = Math.round(WID * 0.26), fo = Math.round(LEN * 0.155);
    const cv = Math.round(WID / 2);
    band(goal, 1, red); band(LEN - goal - 1, 1, red);
    band(blueAt - 1, 2, blue); band(LEN - blueAt - 1, 2, blue);
    band(mid - 1, 2, red);
    ring(mid, cv, rC, blue); dot(mid - 1, cv - 1, blue);
    for (const u of [fo, LEN - fo - 1]) for (const v of [cv - lat, cv + lat]) { ring(u, v, rC, red); dot(u - 1, v - 1, red); }
    // the goal creases: blue half rings in front of each goal line
    const cr = Math.max(4, Math.round(WID * 0.07));
    for (const [u0, sgn] of [[goal, 1], [LEN - goal - 1, -1]]) {
      let x = cr, y = 0, e = 1 - cr;
      while (x >= y) {
        at(u0 + sgn * x, cv + y, blue); at(u0 + sgn * x, cv - y, blue);
        at(u0 + sgn * y, cv + x, blue); at(u0 + sgn * y, cv - x, blue);
        y++;
        if (e < 0) e += 2 * y + 1; else { x--; e += 2 * (y - x) + 1; }
      }
    }
    // the neutral zone dots
    for (const u of [blueAt + Math.round(LEN * 0.025), LEN - blueAt - Math.round(LEN * 0.025) - 2]) for (const v of [cv - lat, cv + lat]) dot(u, v - 1, red);
    // the old ice: a light snow from skating (single pixels) and faint skate
    // marks, long shallow arcs mostly along the rink, every other pixel lit
    if (kind === 'old') {
      for (let y = Y0; y < Y0 + ih; y++) for (let x = X0; x < X0 + iw; x++) {
        if (b[y * W + x] === ice && V6.hash(x, y, 77) < 0.022) b[y * W + x] = T.mark;
      }
      const rnd = V6.rng(0x5ca7e + L.cols * 31 + L.rows);
      const n = Math.round(iw * ih / 1500);
      for (let k = 0; k < n; k++) {
        let x = X0 + rnd() * iw, y = Y0 + rnd() * ih;
        let a = (along ? 0 : Math.PI / 2) + (rnd() - 0.5) * 0.9 + (rnd() < 0.5 ? Math.PI : 0);
        const len = 8 + Math.floor(rnd() * 12), bend = (rnd() - 0.5) * 0.12;
        for (let s2 = 0; s2 < len; s2++) {
          const px = Math.round(x), py = Math.round(y);
          if (s2 % 2 === 0 && px >= 0 && py >= 0 && px < W && py < H && b[py * W + px] === ice) b[py * W + px] = T.mark;
          x += Math.cos(a); y += Math.sin(a); a += bend;
        }
      }
    }
    // the door the machine came in by: two panels in the boards at the start
    // end, centred on the row (or column) it starts in
    const dl = 2 * L.C - 4, d0 = (along ? Math.floor(L.rows / 2) : Math.floor(L.cols / 2)) * L.C + (L.C >> 1) - (dl >> 1);
    for (let k = 0; k < dl; k++) for (let e2 = 1; e2 <= 2; e2++) {
      const x = along ? X0 - 1 - e2 : X0 + d0 + k, y = along ? Y0 + d0 + k : Y0 + ih + e2;
      if (x >= 0 && y >= 0 && x < W && y < H) b[y * W + x] = (k === (dl >> 1) || k === 0 || k === dl - 1) ? T.ink : T.door;
    }
    // where there is floor to spare outside the door: the pile of snow the
    // machine dumps (three lobes, ink outline, lit at the upper left)
    // (beside the rink only, and inside the play area: elsewhere the buttons would cover it)
    if (along && X0 - L.B - 2 - L.left >= 16) {
      const px0 = X0 - L.B - 17, py0 = Y0 + d0 + (dl >> 1) - 6;
      const lobes = [[7, 6, 6, 4.5], [4, 5, 3.6, 3.2], [11, 7, 3.6, 3.4]];
      const inPile = (x, y) => lobes.some(l => ((x - l[0]) / l[2]) ** 2 + ((y - l[1]) / l[3]) ** 2 <= 1);
      for (let y = -1; y <= 12; y++) for (let x = -1; x <= 16; x++) {
        const X = px0 + x, Y = py0 + y;
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        if (!inPile(x, y)) {
          if (inPile(x - 1, y) || inPile(x + 1, y) || inPile(x, y - 1) || inPile(x, y + 1)) b[Y * W + X] = T.ink;
          continue;
        }
        const lit = !inPile(x - 1, y - 1) || !inPile(x - 1, y) && !inPile(x, y - 1);
        const shade = !inPile(x + 1, y + 1) || !inPile(x + 1, y) || !inPile(x, y + 1);
        b[Y * W + X] = lit ? T.snow : shade ? T.capShade : V6.hash(x, y, 9) < 0.08 ? T.door : T.snow2;
      }
    }
  }

  /* ---------------------------------------------------------------- game */
  function create(api) {
    let L = null, T = null, skyNow = null;
    let bgOld = null, bgFresh = null, bgWet = null, ice = null;
    let body = [], occ = null, laid = null, doneCells = null;
    let dir = DIRS.right, queue = [], pending = [];
    let grow = 0, moveT = 0, interval = K.startMs, moving = false, from = -1, moveNo = 0;
    let lastDep = null, released = [];
    let puck = -1, puckAt = -10, pucks = 0;
    let state = 'ready', readyT = K.ready, crash = null, puddle = null, gameT = 0;
    const swipe = { on: false, x: 0, y: 0, moved: false };

    /* particles: a fixed pool in typed arrays, nothing allocated per frame */
    const PN = 48;
    const px = new Float32Array(PN), py = new Float32Array(PN), pvx = new Float32Array(PN), pvy = new Float32Array(PN);
    const page = new Float32Array(PN), plife = new Float32Array(PN), pcol = new Uint32Array(PN), pdrop = new Uint8Array(PN);
    let pn = 0;
    function spawn(x, y, vx, vy, life, c, drop) {
      if (pn >= PN) return;
      px[pn] = x; py[pn] = y; pvx[pn] = vx; pvy[pn] = vy; page[pn] = 0; plife[pn] = life; pcol[pn] = c; pdrop[pn] = drop ? 1 : 0; pn++;
    }
    function stepParticles(dt) {
      const f = Math.exp(-5 * dt); // shavings and drops slide and stop on the ice
      for (let i = pn - 1; i >= 0; i--) {
        page[i] += dt;
        if (page[i] >= plife[i]) {
          if (pdrop[i]) landDrop(px[i], py[i]); // a drop of the splash stays where it stops
          pn--; px[i] = px[pn]; py[i] = py[pn]; pvx[i] = pvx[pn]; pvy[i] = pvy[pn]; page[i] = page[pn]; plife[i] = plife[pn]; pcol[i] = pcol[pn]; pdrop[i] = pdrop[pn];
          continue;
        }
        pvx[i] *= f; pvy[i] *= f;
        px[i] += pvx[i] * dt; py[i] += pvy[i] * dt;
      }
    }
    function drawParticles(g) {
      for (let i = 0; i < pn; i++) {
        const k = 1 - page[i] / plife[i], x = Math.floor(px[i]), y = Math.floor(py[i]);
        if (BAY[(x & 3) | ((y & 3) << 2)] / 16 < k + 0.35) g.p(x, y, pcol[i]);
      }
    }

    /* ------------------------------------------------------------ layout
       The board is chosen at a reset (the title, each new run) from the play
       area; a resize during a run keeps the board and only moves it. */
    const cellX = c => L.ox + (c % L.cols) * K.C;
    const cellY = c => L.oy + ((c / L.cols) | 0) * K.C;
    function adopt(area, W, H, keep) {
      const next = makeLayout(area, W, H);
      if (keep && L && (L.cols !== next.cols || L.rows !== next.rows)) {
        next.cols = L.cols; next.rows = L.rows; next.iw = L.iw; next.ih = L.ih; next.R = L.R; next.play = L.play; next.long = L.long;
        next.ox = Math.round(area.x + (area.w - next.iw) / 2); next.oy = Math.round(area.y + (area.h - next.ih) / 2);
      }
      const same = L && L.W === next.W && L.H === next.H && L.ox === next.ox && L.oy === next.oy && L.cols === next.cols && L.rows === next.rows;
      L = next;
      if (!same) bgOld = null;
      return !same;
    }
    function buffers() {
      const sky = skyKey();
      if (bgOld && skyNow === sky) return;
      const sized = bgOld && bgOld.W === L.W && bgOld.H === L.H;
      skyNow = sky; T = tones(sky);
      if (!sized) { bgOld = new V6.Surface(L.W, L.H); bgFresh = new V6.Surface(L.W, L.H); bgWet = new V6.Surface(L.W, L.H); ice = new V6.Surface(L.W, L.H); }
      paintRink(bgOld, L, T, 'old'); paintRink(bgFresh, L, T, 'fresh'); paintRink(bgWet, L, T, 'wet');
      ice.buf.set(bgOld.buf);
      // what this run has already resurfaced stays fresh, and the puddle stays
      if (doneCells) for (let c = 0; c < doneCells.length; c++) if (doneCells[c]) freshTile(c);
      drawPuddle();
    }
    function freshTile(c) {
      if (!ice) return;
      const x0 = cellX(c), y0 = cellY(c), W = L.W, sb = bgFresh.buf, db = ice.buf;
      for (let y = Math.max(0, y0); y < Math.min(L.H, y0 + K.C); y++) for (let x = Math.max(0, x0); x < Math.min(W, x0 + K.C); x++) db[y * W + x] = sb[y * W + x];
    }

    /* ------------------------------------------------------------- a run */
    function reset() {
      const shown = L && state === 'ready' && readyT === K.ready && puck >= 0 ? puck : -1, was = L ? L.cols + 'x' + L.rows : '';
      adopt(api.area, api.W, api.H, false);
      const n = L.cols * L.rows;
      occ = new Uint8Array(n); laid = new Int32Array(n); doneCells = new Uint8Array(n);
      body = []; queue.length = 0; pending.length = 0; released = [];
      grow = 0; moveT = 0; moving = false; moveNo = 0; lastDep = null;
      pucks = 0; interval = speedFor(0); state = 'ready'; readyT = K.ready; crash = null; puddle = null; gameT = 0; pn = 0;
      // the machine has just come in through the door, its strip behind it
      const along = L.long === 'x';
      dir = along ? DIRS.right : DIRS.up;
      for (let k = 0; k < K.startLen; k++) {
        const c = along ? Math.floor(L.rows / 2) * L.cols + (K.startLen - 1 - k) : (L.rows - K.startLen + k) * L.cols + Math.floor(L.cols / 2);
        body.push(c); occ[c] = 1; laid[c] = -k;
      }
      from = body[0];
      if (ice && bgOld && bgOld.W === L.W && bgOld.H === L.H) ice.buf.set(bgOld.buf);
      // the puck the title showed is the first one of the run
      if (shown >= 0 && was === L.cols + 'x' + L.rows) { puck = shown; puckAt = -10; } else placePuck(true);
    }
    const speedFor = n => Math.max(K.minMs, K.startMs - K.stepMs * Math.floor(n / K.every));
    const playable = (i, j) => i >= 0 && j >= 0 && i < L.cols && j < L.rows && L.play[j * L.cols + i] === 1;
    function placePuck(first) {
      const n = L.cols * L.rows, h = body[0], hi = h % L.cols, hj = (h / L.cols) | 0;
      for (let tries = 0; tries < 400; tries++) {
        const c = Math.floor(Math.random() * n);
        if (!L.play[c] || occ[c]) continue;
        const i = c % L.cols, j = (c / L.cols) | 0;
        if (Math.abs(i - hi) + Math.abs(j - hj) < (first ? 6 : 3)) continue;
        const ahead = (i - hi) * dir.x + (j - hj) * dir.y, side = Math.abs((i - hi) * dir.y) + Math.abs((j - hj) * dir.x);
        if (side === 0 && ahead > 0 && ahead < 4) continue; // never right under the bumper
        puck = c; puckAt = first ? -10 : gameT; return true;
      }
      for (let c = 0; c < n; c++) if (L.play[c] && !occ[c]) { puck = c; puckAt = first ? -10 : gameT; return true; }
      puck = -1;
      return false;
    }

    const clearFrom = (c, d) => { const i = (c % L.cols) + d.x, j = ((c / L.cols) | 0) + d.y; return playable(i, j) && !occ[j * L.cols + i]; };
    /* turns: at most two queued, each at right angles to the one before */
    function turn(name) {
      const d = DIRS[name];
      if (!d || (state !== 'ready' && state !== 'run')) return;
      const last = queue.length ? queue[queue.length - 1] : dir;
      if ((d.x === last.x && d.y === last.y) || (d.x === -last.x && d.y === -last.y)) return;
      // a frame late at a cell centre: take the turn there, unless it would drive
      // into the boards or the wet strip there (then it waits for the next cell)
      if (!queue.length && state === 'run' && lastDep && !lastDep.consumed && moveT < Math.min(K.grace * interval, K.graceMs) && clearFrom(body[1], d)) {
        const t0 = moveT;
        undo();
        dir = d;
        V6.sound.play('resurface.turn');
        depart(false);
        moveT = t0;
        if (lastDep) lastDep.consumed = true; // one late turn per cell; a second press waits in the queue
        return;
      }
      if (queue.length < K.queue) queue.push(d);
    }
    function depart(useQueue) {
      let consumed = false;
      if (useQueue !== false && queue.length) { dir = queue.shift(); consumed = true; V6.sound.play('resurface.turn'); }
      const h = body[0], ni = (h % L.cols) + dir.x, nj = ((h / L.cols) | 0) + dir.y;
      if (!playable(ni, nj)) { hit('boards'); return; }
      const n = nj * L.cols + ni, tail = body[body.length - 1];
      if (occ[n] && !(n === tail && grow === 0)) { hit('strip'); return; }
      moveNo++;
      let popped = -1;
      if (grow > 0) grow--;
      else {
        body.pop(); occ[tail] = 0; popped = tail;
        released.unshift({ cell: tail, link: body[body.length - 1], move: moveNo });
        if (released.length > 3) released.pop();
        if (!doneCells[tail]) { doneCells[tail] = 1; freshTile(tail); }
      }
      body.unshift(n); occ[n] = 1; laid[n] = moveNo;
      from = h; moving = true;
      lastDep = { consumed, popped };
    }
    function undo() {
      const n = body.shift();
      occ[n] = 0;
      if (lastDep.popped >= 0) {
        body.push(lastDep.popped); occ[lastDep.popped] = 1;
        if (released.length && released[0].move === moveNo) released.shift();
      } else grow++;
      moveNo--;
      from = body[0]; moving = false; lastDep = null;
    }
    function arrive() {
      moving = false; from = body[0]; lastDep = null;
      if (body[0] === puck) pickup();
    }
    function pickup() {
      pucks++; grow++;
      V6.sound.play('resurface.pick', { rate: 1 + Math.min(8, pucks - 1) * 0.02 });   // a little higher with each puck
      api.score(pucks);
      interval = speedFor(pucks);
      spray();
      if (!placePuck(false)) {
        state = 'done';
        api.over({ score: pucks, won: true, title: 'Done', note: 'You resurfaced the whole rink.' });
      }
    }

    /* the crash: into the boards, or over the wet strip */
    function hit(kind) {
      state = 'crash';
      const h = body[0], x = cellX(h), y = cellY(h);
      let reach = 5; // over wet ice the machine skids half a cell
      if (kind === 'boards') {
        // how far the front can still go before it meets the boards (a corner leaves a gap)
        reach = 0;
        for (let d = 1; d <= K.C; d++) {
          let blocked = false;
          for (let k = 1; k < K.C - 1 && !blocked; k++) {
            const fx = dir.x ? (dir.x > 0 ? x + K.C - 1 + d : x - d) : x + k;
            const fy = dir.y ? (dir.y > 0 ? y + K.C - 1 + d : y - d) : y + k;
            if (!pixIn(L, fx, fy, 0)) blocked = true;
          }
          if (blocked) break;
          reach = d;
        }
      }
      // the contact point, kept relative to the rink so a resize can move it
      const cx = x + 4.5 + dir.x * (5 + reach) - L.ox, cy = y + 4.5 + dir.y * (5 + reach) - L.oy;
      crash = { kind, t: 0, reach, cx, cy, d: dir, tc: kind === 'boards' && reach > 0 ? 0.12 : 0, splashed: false, note: kind === 'boards' ? 'You drove into the boards.' : 'That ice was still wet.' };
      V6.sound.play('resurface.crash', { delay: api.calm ? 0 : crash.tc });   // at the contact (motion off: at once)
      puddle = { x: Math.round(cx - dir.x * 3), y: Math.round(cy - dir.y * 3), d: dir, drops: [] };
      drawPuddle();
      if (api.calm) { finish(); return; }
      if (!crash.tc) contact();
    }
    function contact() {
      if (crash.splashed) return;
      crash.splashed = true;
      api.hitstop(K.hitstop);
      const T2 = tones(skyKey()), cx = crash.cx + L.ox, cy = crash.cy + L.oy, d = crash.d;
      for (let k = 0; k < K.splash.n; k++) {
        // drops thrown back and to the sides of the heading
        const a = Math.atan2(-d.y, -d.x) + (Math.random() - 0.5) * Math.PI * 1.6;
        const v = K.splash.speed[0] + Math.random() * (K.splash.speed[1] - K.splash.speed[0]);
        spawn(cx, cy, Math.cos(a) * v, Math.sin(a) * v, K.splash.life[0] + Math.random() * (K.splash.life[1] - K.splash.life[0]), k % 3 === 0 ? T2.glint : k % 3 === 1 ? T2.gloss : T2.wet, k % 2 === 0);
      }
    }
    function finish() {
      if (state === 'done') return;
      state = 'done';
      // the window keeps clear of where it happened (games.js, over({ avoid }))
      api.over({ score: pucks, note: crash ? crash.note : '', avoid: crash && L ? { x: crash.cx + L.ox, y: crash.cy + L.oy } : undefined });
    }
    /* the puddle stays in the ice (Nijman's permanence) */
    function drawPuddle() {
      if (!puddle || !ice || !bgWet) return;
      const cx = puddle.x + L.ox, cy = puddle.y + L.oy, W = L.W;
      const rx = puddle.d.x ? 5 : 9, ry = puddle.d.x ? 9 : 5;
      for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
        if (x < 0 || y < 0 || x >= W || y >= L.H || !pixIn(L, x, y, 0)) continue;
        const dx = (x - cx) / rx, dy = (y - cy) / ry, d = Math.sqrt(dx * dx + dy * dy);
        if (d >= 1) continue;
        const lvl = d < 0.55 ? 1 : d < 0.8 ? 0.5 : 0.25;
        if (BAY[(x & 3) | ((y & 3) << 2)] / 16 < lvl) ice.buf[y * W + x] = bgWet.buf[y * W + x];
      }
      if (pixIn(L, cx - 2, cy - 2, 0)) ice.buf[(cy - 2) * W + cx - 2] = T.gloss;
      for (let k = 0; k < puddle.drops.length; k += 2) {
        const x = puddle.drops[k] + L.ox, y = puddle.drops[k + 1] + L.oy;
        if (pixIn(L, x, y, 0)) ice.buf[y * W + x] = bgWet.buf[y * W + x];
      }
    }
    function landDrop(x, y) {
      if (!puddle) return;
      x = Math.floor(x); y = Math.floor(y);
      if (!pixIn(L, x, y, 0)) return;
      puddle.drops.push(x - L.ox, y - L.oy);
      drawPuddle();
    }
    function spray() {
      if (api.calm) return;
      const h = body[0], T2 = tones(skyKey());
      const fx = cellX(h) + 4.5 + dir.x * 5, fy = cellY(h) + 4.5 + dir.y * 5;
      for (let k = 0; k < K.spray.n; k++) {
        const side = k % 2 ? 1 : -1;
        // from a front corner, in a 90 degree fan from straight out to the side to diagonally ahead
        const ox = -dir.y * side, oy = dir.x * side, turnTo = Math.sign(ox * dir.y - oy * dir.x);
        const a = Math.atan2(oy, ox) + Math.random() * (Math.PI / 2) * turnTo;
        const v = K.spray.speed[0] + Math.random() * (K.spray.speed[1] - K.spray.speed[0]);
        spawn(fx + ox * 4, fy + oy * 4, Math.cos(a) * v, Math.sin(a) * v, K.spray.life[0] + Math.random() * (K.spray.life[1] - K.spray.life[0]), k % 3 === 2 ? T2.snow2 : T2.snow);
      }
    }

    /* ------------------------------------------------------------ update */
    function readInput() {
      for (const n of ORDER) if (api.input.pressed(n)) turn(n);
      while (pending.length) turn(pending.shift());
    }
    function update(dt) {
      gameT += dt;
      stepParticles(dt);
      if (state === 'ready') {
        readInput();
        readyT -= dt;
        if (readyT <= 0) { state = 'run'; moveT = 0; depart(); }
      } else if (state === 'run') {
        readInput();
        if (state !== 'run') return;
        moveT += dt * 1000;
        for (let guard = 0; moveT >= interval && state === 'run' && guard < 4; guard++) {
          moveT -= interval;
          arrive();
          if (state === 'run') depart();
        }
      } else if (state === 'crash') {
        crash.t += dt;
        if (crash.t >= crash.tc) contact();
        if (crash.t >= crash.tc + K.over) finish();
      }
    }

    /* ------------------------------------------------------------ draw */
    let RX0 = 0, RY0 = 0, RX1 = 0, RY1 = 0;
    /** the band from cell a's square moved s px toward cell b, to b's square */
    function seg(a, b, s) {
      const M = (K.C - K.band) >> 1, cols = L.cols;
      const ai = a % cols, aj = (a / cols) | 0, bi = b % cols, bj = (b / cols) | 0;
      const ax = L.ox + ai * K.C + M, ay = L.oy + aj * K.C + M, bx = L.ox + bi * K.C + M, by = L.oy + bj * K.C + M;
      const sx = ax + Math.sign(bi - ai) * s, sy = ay + Math.sign(bj - aj) * s;
      RX0 = Math.min(sx, bx); RY0 = Math.min(sy, by); RX1 = Math.max(sx, bx) + K.band; RY1 = Math.max(sy, by) + K.band;
    }
    function clipRect(g, src) {
      if (RX0 < 0) RX0 = 0; if (RY0 < 0) RY0 = 0; if (RX1 > src.W) RX1 = src.W; if (RY1 > src.H) RY1 = src.H;
      if (RX0 + g.ox < g.cx0) RX0 = g.cx0 - g.ox; if (RX1 + g.ox > g.cx1) RX1 = g.cx1 - g.ox;
      if (RY0 + g.oy < g.cy0) RY0 = g.cy0 - g.oy; if (RY1 + g.oy > g.cy1) RY1 = g.cy1 - g.oy;
    }
    /** copy the current rect from a buffer, solid or through the ordered dither (lvl < 1) */
    function copyRect(g, src, lvl) {
      const x0 = RX0, y0 = RY0, x1 = RX1, y1 = RY1;
      clipRect(g, src);
      const W = src.W, DW = g.W, sb = src.buf, db = g.buf, ox = g.ox, oy = g.oy, lim = lvl * 16;
      for (let y = RY0; y < RY1; y++) {
        let s = y * W + RX0, d = (y + oy) * DW + RX0 + ox;
        if (lvl >= 1) for (let x = RX0; x < RX1; x++) db[d++] = sb[s++];
        else { const r = (y & 3) << 2; for (let x = RX0; x < RX1; x++, s++, d++) if (BAY[(x & 3) | r] < lim) db[d] = sb[s]; }
      }
      RX0 = x0; RY0 = y0; RX1 = x1; RY1 = y1;
    }
    /** the gloss line along the current rect of the band, between cells a and b:
        dashes placed by the position along the strip, drifting toward the tail */
    function gloss(g, a, b, t) {
      const horiz = ((a / L.cols) | 0) === ((b / L.cols) | 0);
      const bc = horiz ? L.ox + (b % L.cols) * K.C + 4 : L.oy + ((b / L.cols) | 0) * K.C + 4;
      const sgn = laid[a] > laid[b] ? 1 : -1, base = laid[b] * K.C;
      const P = K.shim.period, D = K.shim.dash, ph = Math.floor(t * K.shim.speed);
      const lo = horiz ? RX0 : RY0, hi = horiz ? RX1 : RY1, line = (horiz ? RY0 : RX0) + 1;
      for (let u = lo; u < hi; u++) {
        const p = base + sgn * Math.abs(u - bc), m = ((p + ph) % P + P) % P;
        if (m < D) { if (horiz) g.p(u, line, m === 1 ? T.glint : T.gloss); else g.p(line, u, m === 1 ? T.glint : T.gloss); }
      }
    }
    function drawStrip(g, t, fpx) {
      const n = body.length;
      // the cells drying behind the tail: a 50 % checker, then 25 %, then gone
      for (let k = released.length - 1; k >= 0; k--) {
        const r = released[k], age = moveNo - r.move;
        if (age > 1 || age < 0) continue;
        seg(r.cell, r.link, 0);
        copyRect(g, bgWet, age === 0 ? 0.5 : 0.25);
      }
      // the strip between whole cells
      for (let k = 1; k < n - 1; k++) {
        seg(body[k], body[k + 1], 0);
        copyRect(g, bgWet, 1);
        gloss(g, body[k], body[k + 1], t);
      }
      // the tail end, drying back toward the tail cell as the machine moves
      const r0 = released[0];
      if (moving && r0 && r0.move === moveNo) {
        seg(r0.cell, body[n - 1], fpx);
        copyRect(g, bgWet, 1);
        gloss(g, r0.cell, body[n - 1], t);
      }
      // the head end, under and behind the machine
      seg(body[0], body[1], moving ? K.C - fpx : 0);
      copyRect(g, bgWet, 1);
      gloss(g, body[0], body[1], t);
    }

    function draw(g, t) {
      if (!L || L.W !== g.W || L.H !== g.H) {
        // the stage changed before the frame's own resize reached us
        const m = api.mode();
        if (adopt(api.area, g.W, g.H, m !== 'title') && m === 'title') reset();
      }
      buffers();
      const tt = V6.motion ? t : 0;
      let ox = api.sx | 0, oy = api.sy | 0;
      // the kick: the view jolts along the heading when the machine meets the boards
      if (crash && !api.calm && crash.kind === 'boards' && crash.splashed) {
        const f = Math.floor((crash.t - crash.tc) * 1000 / K.kickMs);
        if (f >= 0 && f < K.kick.length) { ox += crash.d.x * K.kick[f]; oy += crash.d.y * K.kick[f]; }
      }
      if (!ox && !oy) g.buf.set(ice.buf);
      else {
        g.clear(T.arena);
        const W = L.W, H = L.H, db = g.buf, sb = ice.buf, xa = Math.max(0, ox), xb = Math.min(W, W + ox);
        for (let y = Math.max(0, oy); y < Math.min(H, H + oy); y++) {
          let d = y * W + xa, s = (y - oy) * W + xa - ox;
          for (let x = xa; x < xb; x++) db[d++] = sb[s++];
        }
      }
      g.push(ox, oy);
      const fpx = moving ? Math.min(K.C, Math.floor((moveT / interval) * K.C)) : 0;
      drawStrip(g, tt, fpx);
      // the puck, popping in over two frames
      if (puck >= 0) {
        const x = cellX(puck) + 2, y = cellY(puck) + 2, age = gameT - puckAt;
        if (!api.calm && age < K.pop) { g.p(x + 2, y + 2, T.puck); g.p(x + 1, y + 2, T.puckRim); g.p(x + 3, y + 2, T.puckRim); g.p(x + 2, y + 1, T.puckRim); g.p(x + 2, y + 3, T.puckRim); }
        else if (!api.calm && age < K.pop * 2) { g.r(x + 1, y + 1, 3, 3, T.puckRim); g.p(x + 2, y + 2, T.puck); }
        else drawPuck(g, x, y, T, glintOn(tt, puck));
      }
      // the machine
      let mx = cellX(from), my = cellY(from);
      if (moving) { mx += dir.x * fpx; my += dir.y * fpx; }
      if (crash) {
        const c = crash;
        let along = c.reach;
        if (!api.calm) {
          const e = Math.min(1, c.t / (c.kind === 'boards' ? Math.max(0.01, c.tc) : 0.3)), ease = 1 - (1 - e) * (1 - e);
          along = Math.round(c.reach * ease);
          if (c.kind === 'strip' && c.t < 0.3) { const w = Math.floor(c.t / 0.05) % 2 ? 1 : -1; mx += c.d.y * w; my += c.d.x * w; }
        }
        mx += c.d.x * along; my += c.d.y * along;
      }
      drawMachine(g, mx, my, dir.k, tt);
      drawParticles(g);
      g.pop();
    }
    function glintOn(t, c) {
      if (!V6.motion) return false;
      // a glint on the puck every 4 to 7 s for 120 ms, each puck on its own phase
      const per = 4 + V6.hash(c, 7, 11) * 3, ph = V6.hash(c, 3, 5) * per;
      return ((t + ph) % per) < 0.12;
    }

    /* ------------------------------------------------------------ pointer
       A swipe on the ice turns; a tap beside the machine turns toward it. */
    function pointer(e) {
      if (e.type === 'down') {
        if (e.ui) return;
        swipe.on = true; swipe.x = e.x; swipe.y = e.y; swipe.moved = false;
      } else if (e.type === 'move') {
        if (!swipe.on) return;
        const dx = e.x - swipe.x, dy = e.y - swipe.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) >= K.swipe) {
          pending.push(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
          swipe.x = e.x; swipe.y = e.y; swipe.moved = true;
        }
      } else if (e.type === 'up') {
        if (swipe.on && !swipe.moved && !e.ui && L && body.length) {
          const hx = cellX(body[0]) + 5, hy = cellY(body[0]) + 5, dx = e.x - hx, dy = e.y - hy;
          const heading = queue.length ? queue[queue.length - 1] : dir;
          if (heading.x) { if (Math.abs(dy) > K.C / 2) pending.push(dy < 0 ? 'up' : 'down'); }
          else if (Math.abs(dx) > K.C / 2) pending.push(dx < 0 ? 'left' : 'right');
        }
        swipe.on = false;
      } else if (e.type === 'leave') swipe.on = false;
    }

    const game = {
      reset, update, draw, pointer,
      resize(area, W, H) {
        if (api.mode() === 'title' || !body.length) { if (adopt(area, W, H, false) || !body.length) reset(); }
        else adopt(area, W, H, true);
      },
      // for checks from the console and the capture plans: V6.games.def('resurface')._game
      _debug: () => ({ L, body: body.slice(), dir: dir.k, queue: queue.map(d => d.k), puck, pucks, state, interval, moveT, moving, released: released.map(r => [r.cell, moveNo - r.move]), crash }),
      _grow: n => { grow += n; }
    };
    const def = V6.games.def && V6.games.def('resurface');
    if (def) def._game = game;
    return game;
  }

  /* --------------------------------------------------------------- preview
     A corner of the rink: the machine runs a loop of cells laying a short wet
     strip, takes a puck, and the next one pops in across the loop. A pure
     function of t; when motion is off it is one still frame. */
  function preview(g, x, y, w, h, t) {
    const T = tones(skyKey()), C = K.C, M = (C - K.band) >> 1;
    g.push(0, 0, [x, y, w, h]);
    const big = w >= 40 && h >= 34, B = big ? 4 : 0, r = 9;
    // ice, a blue line, faint marks, and the boards round the top left corner
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      let c = T.ice;
      if (big) {
        const cx = xx + 0.5, cy = yy + 0.5;
        const e = cx < B + r && cy < B + r ? Math.hypot(B + r - cx, B + r - cy) - r : Math.max(B - cx, B - cy);
        if (e > 4) c = T.arena; else if (e > 3) c = T.ink; else if (e > 1) c = e > 2 ? T.capLit : T.cap; else if (e > 0) c = T.ink;
        else if (e > -1 || (e > -2 && ((xx + yy) & 1))) c = T.shadow;
      }
      if (c === T.ice && V6.hash(xx >> 1, yy, 41) < 0.025 && (xx & 1)) c = T.mark;
      g.p(x + xx, y + yy, c);
    }
    const lx = x + Math.round(w * 0.66);
    for (let yy = y + (big ? B + 2 : 0); yy < y + h; yy++) { if (g.get(lx, yy) === T.ice || g.get(lx, yy) === T.mark) g.p(lx, yy, T.blue); if (g.get(lx + 1, yy) === T.ice || g.get(lx + 1, yy) === T.mark) g.p(lx + 1, yy, T.blue); }
    // the loop: the edge of a grid of cells inside the box
    const cols = Math.max(2, Math.floor((w - B - 2) / C)), rows = Math.max(2, Math.floor((h - B - 2) / C));
    const gx = x + B + Math.floor((w - B - cols * C) / 2), gy = y + B + Math.floor((h - B - rows * C) / 2);
    const path = [];
    for (let i = 0; i < cols; i++) path.push(i, 0);
    for (let j = 1; j < rows; j++) path.push(cols - 1, j);
    for (let i = cols - 2; i >= 0; i--) path.push(i, rows - 1);
    for (let j = rows - 2; j >= 1; j--) path.push(0, j);
    const N = path.length / 2, step = 0.24;
    const tt = V6.motion ? t : step * 2.4;
    const pos = tt / step, k0 = Math.floor(pos), f = pos - k0, fpx = Math.floor(f * C);
    const ci = k => path[(((k % N) + N) % N) * 2], cj = k => path[(((k % N) + N) % N) * 2 + 1];
    const band = (ka, kb, s, lvl) => {
      const ax = gx + ci(ka) * C + M, ay = gy + cj(ka) * C + M, bx = gx + ci(kb) * C + M, by = gy + cj(kb) * C + M;
      const sx = ax + Math.sign(bx - ax) * s, sy = ay + Math.sign(by - ay) * s;
      const x0 = Math.min(sx, bx), y0 = Math.min(sy, by), x1 = Math.max(sx, bx) + K.band, y1 = Math.max(sy, by) + K.band;
      if (lvl < 1) { g.dither(x0, y0, x1 - x0, y1 - y0, T.wet, lvl); return; }
      g.r(x0, y0, x1 - x0, y1 - y0, T.wet);
      const ph = Math.floor(tt * K.shim.speed), horiz = ay === by;
      for (let u = horiz ? x0 : y0; u < (horiz ? x1 : y1); u++) {
        const m = (((u - ph) % K.shim.period) + K.shim.period) % K.shim.period;
        if (m < K.shim.dash) g.p(horiz ? u : x0 + 1, horiz ? y0 + 1 : u, m === 1 ? T.glint : T.gloss);
      }
    };
    const len = Math.max(1, Math.min(3, N - 4)); // the strip and its two drying cells never reach round to the machine
    band(k0 - len - 1, k0 - len, 0, 0.25);
    band(k0 - len, k0 - len + 1, 0, 0.5);
    band(k0 - len, k0 - len + 1, fpx, 1);
    for (let k = k0 - len + 1; k < k0; k++) band(k, k + 1, 0, 1);
    band(k0 + 1, k0, C - fpx, 1);
    // two pucks across the loop, taken in turn
    const A = Math.floor(N * 0.3) + 1, Bp = (A + Math.floor(N / 2)) % N, u = (((pos % N) + N) % N);
    const inAB = Bp > A ? (u >= A && u < Bp) : (u >= A || u < Bp);
    const target = inAB ? Bp : A, since = ((u - (inAB ? A : Bp)) % N + N) % N;
    if (since >= 0.3) {
      const qx = gx + ci(target) * C + 2, qy = gy + cj(target) * C + 2;
      if (V6.motion && since < 0.55) { g.r(qx + 1, qy + 1, 3, 3, T.puckRim); g.p(qx + 2, qy + 2, T.puck); }
      else drawPuck(g, qx, qy, T, false);
    }
    // the machine
    const dx = Math.sign(ci(k0 + 1) - ci(k0)), dy = Math.sign(cj(k0 + 1) - cj(k0));
    const d = dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
    drawMachine(g, gx + ci(k0) * C + dx * fpx, gy + cj(k0) * C + dy * fpx, d, tt);
    // a little spray just after a pickup
    if (V6.motion && since < 0.6) {
      const hx = gx + ci(k0) * C + 4 + dx * (fpx + 5), hy = gy + cj(k0) * C + 4 + dy * (fpx + 5), s = Math.floor(since * 8);
      for (let k = 0; k < 2; k++) {
        g.p(hx - dy * (5 + s + k * 2) + dx * k, hy + dx * (5 + s + k * 2) + dy * k, T.snow);
        g.p(hx + dy * (5 + s + k * 2) + dx * k, hy - dx * (5 + s + k * 2) + dy * k, T.snow2);
      }
    }
    g.pop();
  }

  /* ------------------------------------------------------------------ icon
     16 x 16: the machine from above heading up, its wet strip drying behind. */
  const ICON = {
    rows: [
      '.....kkkkkk.....',
      '....kWWWWWWk....',
      '...kcWwwwwmBk...',
      '...kcWwwwyyBk...',
      '...kcmmmmmmBk...',
      '...kWWdddWwmk...',
      '...kWtihhtwmk...',
      '...kWqhhhpwmk...',
      '...kWtPPPtwmk...',
      '...keeeeeeeEk...',
      '...kooooooosk...',
      '....kkkkkkkk....',
      '....vgvvvvvv....',
      '....vvvvvvvv....',
      '....v.v.v.v.....',
      '.....v...v......'
    ],
    pal: {
      k: PAL.ink, W: PAL.slate[9], w: PAL.slate[8], m: PAL.slate[7],
      c: PAL.topic.rink[2], B: PAL.topic.rink[0], d: PAL.slate[1], t: PAL.slate[2],
      i: PAL.hair[3], h: PAL.hair[2], q: PAL.cloth[3], p: PAL.cloth[2], P: PAL.cloth[1],
      e: PAL.slate[6], E: PAL.slate[5], o: PAL.slate[7], s: PAL.slate[6], y: PAL.flame[3],
      v: PAL.slate[2], g: PAL.slate[5]
    }
  };

  V6.games.define('resurface', {
    title: 'Resurface',
    order: 2,
    line: 'Drive the resurfacer and pick up the pucks. Each one makes the wet strip behind you longer, so stay off it and off the boards.',
    keys: [['Arrows or W A S D', 'Steer']],
    touch: { left: '←', right: '→', up: '↑', down: '↓' },
    scoreLabel: 'Pucks',
    format: n => String(n),
    icon: ICON,
    preview,
    create
  });
})();
