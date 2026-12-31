'use strict';
/* v6 · the pixel edition · archive-chest.js: archive 3, the chest. Owner: chest.

   THE SCENE (zoom 1). An inventory screen. A wooden chest with iron bands
   stands on the ground with Leonardo beside it. On arrival the lid rattles,
   cracks on a line of light, swings open with a one-frame overshoot, light
   spills up out of it, he hops, and every entry of the record pops out in a
   staggered arc into a grid of sunken slots on a dark panel, landing with the
   item bounce (V6.hot.bounce, apex 4). The item box (HTML, an RPG
   description window) opens once they are out. Hover or focus a slot: the
   spark inner border and breathing corner brackets, the item lifts 1 px and
   bobs, a glint sweeps it, he looks at it, and the box shows its title, when,
   topic and note. Click, Enter or Space opens the entry card, stepping
   through the grid's order. Arrow keys, Home and End move through the grid
   (one Tab stop); up from the top row reaches the tabs, down from the tabs
   comes back. The topic tabs (params.topic, so Back and Forward work) and
   the sort keys re-deal the grid: what the filter leaves out drops back into
   the chest, what it brings in flies out, the rest slides to its new slot in
   whole pixels, and he changes into that topic's outfit and does its move.
   Any click or key skips the opening. Coming back during the same visit
   finds the chest open and him saying hello (a wave, or his outfit's move),
   and the entries opened so far stop glinting. A light flurry falls behind
   the panel; the sky follows the Sky toggle (night, dusk, day).
   Motion off: everything is in place, nothing flies, hover and focus work.

   WHERE EACH CHOICE COMES FROM (REFERENCES.md and the research notes)
   - Selection in a grid: 02 T14 (a 1 px spark inner border, 3 x 3 brackets
     1 px out breathing 1 px every 500 ms, sliding between slots in 3 x 33 ms),
     T1 (the spark means "you can act here"), T22 (DOM twins with real names,
     targets of 24 CSS px and more), RPG Maker's cursor pulse done as
     position (02 R6). The item lifts 1 px (02 T1) and bobs 1 px on 320 ms
     states (Slynyrd's bob, 02 R5, at chest scale).
   - The glint on the hovered slot: 03 T22 (an immediate sweep, 4 x 80 ms,
     saint11 Shine); idle glints on the rest-heavy schedule of 02 T3, only on
     the entries that are still going, and never once visited.
   - Items pop: Slynyrd Pixelblog 24 (02 R5): the bounce, 12 x 80 ms, apex 4
     for chest items (V6.hot.bounce); a ballistic arc out of the chest.
   - The panel: 04 H ("inventory = #493441 panel with sunken slots"), the
     BUILD frame (outline with the corner cut, light top and left edge, dark
     bottom and right, a 1 px drop shadow), saint11's 9-slice with the detail
     in the corners (04 E1): an iron rivet in each corner, like the posts of
     Stardew Valley's frames (02 R12). A well is lit from the upper left, so
     its top and left walls are in shadow and its bottom and right lips
     catch the light. A 2 x 2 gem in each well's corner carries the topic
     accent, as inventories mark an item's kind with a colour.
   - Three rows of slots, as in the chests of Stardew Valley (12 x 3) and
     Minecraft (9 x 3): 9 x 3 on wide stages; 7 x 4 or 5 x 5 on narrow ones.
   - The chest: wood and iron ramps from palette.js, a dark coloured outline,
     inner lines one ramp step darker, light from the upper left (saint11
     Outlines, Lospec, 04 C7), sparse grain chips rather than a full texture
     (05 T19). The opening follows saint11's Squash and Impact (02 R3):
     anticipation (a 2 x 60 ms rattle), the action in 80 ms frames, a one
     frame overshoot, settle.
   - The light: five shafts fanning out of the opening, the lid's own wood a
     step or two up its ramp and the sky a step up behind it (04 F18, F19; drawn
     as light, not as flame tongues, 03 R4), with a rest-heavy pulse climbing
     each one (03 T2); a stepped pool on the ground on the shared flicker channel (V6.fx.glow,
     03 T9); 8 motes inside the rays (03 T24); the interior's core a step
     brighter or darker with the flicker (03 headline 3: only small cores run
     the full ramp). Warm light is the flame ramp, never orange (REFERENCES).
   - The sky and ground: the 7-step dither ladders of palette.js (04 F18),
     stars at night (V6.fx.stars), a light flurry (V6.fx.snow, 03 T5), the
     foreground darkening through two Bayer seams so it recedes.
   - Leonardo: leo.js (hop, look, dress with its poof, the signature moves);
     an idle glance at a slot every 9 to 15 s (Sea of Stars: an idle breaker
     every 8 to 15 s).
   - The item box: an RPG description window (Sea of Stars and Stardew, 02
     R12, R13): the name in the topic's pale accent, body in paper (04 F7),
     opening in 4 x 33 ms (02 T16). Tabs and sort are the shell's keycaps
     (02 T13), the chosen topic lit in its own accent.

   Files: this one and assets/css/chest.css. Everything visible comes from
   V6.data; copy is first person and plain. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  const doc = document;

  /* ------------------------------------------------------------- numbers */
  const K = {
    slot: 22, pitch: 23, pad: 5,          // a well 22 x 22 (an 18 px icon, 1 px of air, the walls), 1 px apart; frame 5 px
    margin: 6, gutter: 6,                 // stage edges; between the columns
    leftMin: 84,                          // the left column (the box, the chest, Leonardo) on wide stages
    beside: 23,                           // from him to the chest: his widest move, the goalie's glove and butterfly (22), stays clear of it
    boxCss: 800,                          // the box's widest line, CSS px: about 64 characters
    headroom: 44,                         // above the ground: Leonardo (34) and his hop (7), 3 to spare
    sceneGap: 40,                         // panel bottom to the ground, before centring
    open: { wait: 0.36, shake: 0.06, crack: 0.08, half: 0.08, over: 0.08, stagger: 0.036 },
    fly: { base: 0.3, per: 1 / 650, lift: 16 },
    slide: { dur: 0.3, stagger: 0.012 },
    back: { stagger: 0.012 },
    out: { delay: 0.1, stagger: 0.035 },
    apex: 4, bounce: 0.96,                // Slynyrd #24 at chest scale (V6.hot.bounce, 12 x 80 ms)
    bob: 0.32, shine: 0.08,               // hover bob states; the hover sweep, 4 x 80 ms (03 T22)
    rays: { len: 46 },                    // the motes' box above the opening
    idle: [9, 15],
    sig: { music: ['play', 2.6], research: ['write', 2.2], build: ['type', 2.2], shared: ['wave', 0], rink: ['butterfly', 0], base: ['hop', 0] }
  };
  const ALL_LINE = 'Each item is something I\'ve done. Choose one to read about it.';

  /* -------------------------------------------------------------- colours */
  let C = null;
  function cols() {
    if (C) return C;
    const P = V6.PAL, c = V6.col;
    C = {
      ink: c(P.ink), deep: c(P.deep), cream: c(P.cream),
      wood: P.wood.map(c), slate: P.slate.map(c), flame: P.flame.map(c), plum: P.plum.map(c),
      panel: c(P.ui.panel), out: c(P.ui.outline), hi: c(P.ui.hiEdge), lo: c(P.ui.loEdge),
      well: c(P.hair[1])
    };
    return C;
  }
  /** every palette colour -> the one before it in its ramp (shadows), as leo.js does */
  let DARKER = null;
  function darker() {
    if (DARKER) return DARKER;
    DARKER = {};
    const walk = o => {
      if (Array.isArray(o)) { for (let i = o.length - 1; i > 0; i--) { if (typeof o[i] !== 'string') continue; const a = V6.col(o[i]); if (DARKER[a] === undefined) DARKER[a] = V6.col(o[i - 1]); } }
      else if (o && typeof o === 'object') for (const k in o) if (k !== 'leo') walk(o[k]);
    };
    walk(V6.PAL);
    return DARKER;
  }

  /* -------------------------------------------------------------- sprites
     The chest is drawn as fills on a 32 px wide grid and outlined in ink by
     V6.outlined (4-neighbour, so the corners stay notched). Frames: closed,
     crack (the lid lifted 1 px on a line of light), half (the lid tipped
     back, light pouring out of the gap), over (open, the lid 1 px past) and
     open. Every frame's anchor is its bottom left, so they share the ground. */
  let SPR = null;
  function sprites() {
    if (SPR) return SPR;
    const c = cols(), W = c.wood, S = c.slate, F = c.flame;
    const A = W[4], B = W[3], M = W[2], Dk = W[1], E = W[0];
    const UP = new Map([[E, Dk], [Dk, M], [M, B], [B, A], [A, A]]);
    const DN = new Map([[A, B], [B, M], [M, Dk], [Dk, E], [E, E]]);
    const BAND = [S[7], S[5], S[5], S[3]], BAND_HI = [S[8], S[7], S[6], S[4]];
    const BANDS = [4, 24], FW = 32;
    // a row of wood: lit at its left end, shaded at its right (light from the upper left)
    const row = (s, y, a, b, t) => { s.r(a, y, b - a + 1, 1, t); s.p(a, y, UP.get(t)); s.p(b, y, DN.get(t)); };
    const span = r => (r === 0 ? [3, 28] : r === 1 ? [1, 30] : [0, FW - 1]);
    // grain: short chips one step darker on the plank faces, clear of bands and lock
    const GRAIN = [[9, 2, 3], [20, 1, 2], [29, 2, 2], [1, 7, 2], [10, 7, 2], [20, 8, 3], [9, 12, 3], [19, 11, 2], [29, 12, 2]];

    function body(s, y0) {
      const tone = [B, M, M, M, Dk, B, M, M, M, Dk, B, M, M, Dk];   // three planks, seams one step darker
      for (let r = 0; r < 14; r++) row(s, y0 + r, 0, FW - 1, tone[r]);
      for (const [x, r, n] of GRAIN) s.r(x, y0 + r, n, 1, Dk);
      for (const bx of BANDS) {
        for (let r = 0; r < 14; r++) for (let k = 0; k < 4; k++) s.p(bx + k, y0 + r, BAND[k]);
        for (const r of [2, 7, 12]) s.p(bx + 1, y0 + r, S[8]);       // rivets
      }
      // the lock plate: lit top and left, shaded right and bottom, a keyhole
      const lx = 13, lw = 6, lh = 7;
      s.r(lx, y0, lw, lh, S[5]);
      s.r(lx, y0, lw, 1, S[7]); s.r(lx, y0 + 1, 1, lh - 1, S[6]);
      s.r(lx + lw - 1, y0 + 1, 1, lh - 1, S[3]); s.r(lx + 1, y0 + lh - 1, lw - 1, 1, S[3]);
      s.r(15, y0 + 2, 2, 2, c.deep); s.p(15, y0 + 4, c.deep); s.p(16, y0 + 4, S[3]);
    }
    function bandsOver(s, y0, rows, rowsHi) {
      for (const bx of BANDS) for (let r = 0; r < rows; r++) {
        const sp = span(r);
        for (let k = 0; k < 4; k++) { const x = bx + k; if (x >= sp[0] && x <= sp[1]) s.p(x, y0 + r, (r < rowsHi ? BAND_HI : BAND)[k]); }
      }
    }
    function trim(s, y) { s.r(0, y, FW, 1, S[5]); s.p(0, y, S[7]); s.p(FW - 1, y, S[3]); }
    function rim(s, y, t) { row(s, y, 0, FW - 1, t); for (const bx of BANDS) { s.r(bx, y, 4, 1, S[6]); s.p(bx, y, S[7]); } }
    function haspDown(s, y0, y1) {
      for (let y = y0; y <= y1; y++) { s.p(14, y, S[7]); s.p(15, y, S[6]); s.p(16, y, S[6]); s.p(17, y, S[4]); }
      s.r(15, y1 - 1, 2, 1, c.deep);
      s.r(15, y1, 2, 1, S[3]);
    }
    /* the closed lid: a rounded barrel top, two planks, iron bands, an iron trim */
    function lidClosed(s, y0) {
      const tone = [A, A, B, B, Dk, B, M, M];
      for (let r = 0; r < 8; r++) { const sp = span(r); row(s, y0 + r, sp[0], sp[1], tone[r]); }
      bandsOver(s, y0, 8, 2);
      for (const bx of BANDS) s.p(bx + 1, y0 + 5, S[8]);
      trim(s, y0 + 8);
    }
    function light(s, y, spans) { for (const [a, b, col] of spans) s.r(a, y, b - a + 1, 1, col); }
    function interior(s, y0) {
      s.r(0, y0, FW, 3, c.deep);
      light(s, y0, [[7, 24, F[0]]]);
      light(s, y0 + 1, [[3, 28, F[0]], [7, 24, F[1]], [11, 20, F[2]], [14, 17, F[3]]]);
      light(s, y0 + 2, [[1, 30, F[0]], [3, 28, F[1]], [7, 24, F[2]], [10, 21, F[3]], [13, 18, F[4]], [15, 16, F[5]]]);
    }
    /* the open lid seen from the front: its edge lit from above, then its
       inner face, three planks in shadow at the top and warmed from below by
       what is inside (the lowest plank lit at its middle); the hasp points up */
    function lidOpen(s, y0, rows) {
      s.p(15, y0 - 3, S[6]); s.p(16, y0 - 3, S[4]);
      for (let y = y0 - 2; y < y0; y++) { s.p(14, y, S[7]); s.p(15, y, S[6]); s.p(16, y, S[6]); s.p(17, y, S[4]); }
      s.r(15, y0 - 2, 2, 1, c.deep);
      const face = rows >= 10 ? [A, E, Dk, Dk, E, Dk, M, Dk, M, B] : [A, E, Dk, E, Dk, M, Dk, M, B];
      for (let r = 0; r < rows; r++) {
        const sp = span(r), t = face[r];
        s.r(sp[0], y0 + r, sp[1] - sp[0] + 1, 1, t);
        if (r) { s.p(sp[0], y0 + r, UP.get(t)); s.p(sp[1], y0 + r, DN.get(t)); }
      }
      s.r(9, y0 + rows - 1, 14, 1, A);                              // the glow on the lowest plank
      s.r(9, y0 + rows - 2, 14, 1, B);
      for (const bx of BANDS) { s.r(bx, y0, 4, 1, S[6]); s.p(bx, y0, S[7]); s.p(bx + 3, y0, S[4]); }
      s.r(14, y0, 4, 1, S[6]); s.p(14, y0, S[7]);                  // where the hasp is riveted on
    }
    const done = s => { const o = V6.outlined(s, c.ink); o.ax = 0; o.ay = o.H - 1; return o; };

    const closed = V6.make(FW, 24, s => { lidClosed(s, 0); s.r(0, 9, FW, 1, E); body(s, 10); haspDown(s, 5, 12); });
    const crack = V6.make(FW, 25, s => {
      lidClosed(s, 0);
      light(s, 9, [[0, FW - 1, F[1]], [2, 29, F[3]], [6, 25, F[4]], [11, 20, F[5]]]);
      rim(s, 10, A); body(s, 11); haspDown(s, 5, 12);
    });
    const half = V6.make(FW, 24, s => {
      const tone = [A, A, B, Dk, B, M];
      for (let r = 0; r < 6; r++) { const sp = span(r); row(s, r, sp[0], sp[1], tone[r]); }
      bandsOver(s, 0, 6, 2);
      trim(s, 6);
      light(s, 7, [[0, FW - 1, F[2]], [3, 28, F[3]], [7, 24, F[4]], [11, 20, F[5]]]);
      light(s, 8, [[0, FW - 1, F[0]], [2, 29, F[1]], [6, 25, F[2]], [10, 21, F[3]]]);
      rim(s, 9, A); body(s, 10); haspDown(s, 4, 9);
    });
    const open = rows => V6.make(FW, 3 + rows + 1 + 1 + 3 + 1 + 14, s => {
      lidOpen(s, 3, rows);
      let y = 3 + rows;
      s.r(0, y, FW, 1, E); y++;                 // where the lid meets the back wall
      row(s, y, 0, FW - 1, B); y++;             // the back wall's top, lit
      interior(s, y); y += 3;
      rim(s, y, A); y++;                        // the front wall's top, lit
      body(s, y);
    });
    // a small closed chest for the item box (16 x 14 inside its outline)
    const mini = V6.make(14, 12, s => {
      const tone = [A, A, B, M, E, B, M, M, Dk, M, M, Dk];
      for (let r = 0; r < 12; r++) { const a = r === 0 ? 1 : 0, b = r === 0 ? 12 : 13; row(s, r, a, b, tone[r]); }
      for (const bx of [2, 10]) for (let r = 0; r < 12; r++) { s.p(bx, r, r < 2 ? S[8] : S[7]); s.p(bx + 1, r, S[4]); }
      s.r(6, 3, 2, 3, S[6]); s.p(6, 3, S[7]); s.r(6, 6, 2, 3, S[5]); s.p(6, 7, c.deep); s.p(7, 7, c.deep);
    });
    const outline = done(closed);
    SPR = {
      closed: outline, crack: done(crack), half: done(half), over: done(open(9)), open: done(open(10)),
      mini: V6.outlined(mini, c.ink),
      gem: {}
    };
    // the topic gem in a well's corner: pale where the light strikes, the accent below
    for (const t of Object.keys(V6.PAL.topic)) {
      const r = V6.PAL.topic[t].map(V6.col);
      SPR.gem[t] = V6.make(2, 2, s => { s.p(0, 0, r[3]); s.p(1, 0, r[2]); s.p(0, 1, r[2]); s.p(1, 1, r[1]); });
    }
    // rows of the open sprite (outline included): where the interior and the front rim sit
    SPR.mouthRow = 1 + 3 + 10 + 1 + 1;         // first interior row, counted from the top of 'open'
    SPR.rimFromBottom = 1 + 14;                // rows from the bottom outline up to the front rim
    return SPR;
  }

  /* --------------------------------------------------------------- order */
  function order(topic, sort) {
    const D = V6.data, keys = D.topics.map(t => t.key);
    const list = D.entries.filter(e => !topic || e.d === topic);
    list.sort((a, b) => (sort === 'topic' ? keys.indexOf(a.d) - keys.indexOf(b.d) : 0) || (b.y0 - a.y0) || (a.i - b.i));
    return list.map(e => e.i);
  }
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private window */ } }
  };
  const el = (tag, cls, parent) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; };

  let visits = 0;

  V6.scene('chest', {
    kind: 'archive', title: 'The chest',
    create(ctx) {
      const D = V6.data, layer = ctx.layer, entries = D.entries, TOPICS = D.topics;
      const c = cols(), spr = sprites();

      /* ---------------------------------------------------------- state */
      let lay = null, bg = null, bgKey = '', panelS = null, rayPix = null, glowMap = null, mapsFor = '';
      const F_UP = (() => { const F = c.flame, m = {}; m[F[4]] = F[5]; m[F[3]] = F[4]; return m; })();
      const F_DN = (() => { const F = c.flame, m = {}; m[F[5]] = F[4]; return m; })();
      let hold = false;            // _dbg.hold(true) stops the scene's clock (screenshots of the opening)
      let now = 0, topic = null, sort = store.get('v6.chest.sort') === 'topic' ? 'topic' : 'new', visible = [];
      let sel = -1, selAt = -9, selFrom = null;
      const lit = new Set(), litAt = new Float64Array(entries.length);
      let intro = null, boxOn = false, lastInput = 0, nextIdle = 12, idleLook = -1, idleUntil = 0;
      let sigAt = 0, sigFor = null, sigEnd = 0;

      const items = entries.map(e => ({
        i: e.i, e, icon: V6.icons.get(e.icon), gem: spr.gem[e.d], seed: 400 + e.i, key: 'chest' + e.i,
        slot: -1, mode: 'hide', x: 0, y: 0, fx: 0, fy: 0, tx: 0, ty: 0, t0: 0, dur: 1, h: 0, land: 0
      }));

      /* ------------------------------------------------------- the DOM */
      const bar = el('div', 'ch-bar', layer);
      const fGroup = el('div', 'ch-filters', bar);
      fGroup.setAttribute('role', 'group'); fGroup.setAttribute('aria-label', 'Topic');
      const filters = [{ key: null, name: 'All' }].concat(TOPICS.map(t => ({ key: t.key, name: t.name }))).map(f => {
        const b = el('button', 'opt mk ch-f', fGroup);
        b.type = 'button';
        if (f.key) {
          const r = V6.PAL.topic[f.key];
          b.dataset.topic = f.key;
          r.forEach((v, k) => b.style.setProperty('--c' + k, v));
          const pip = el('span', 'ch-pip', b); pip.setAttribute('aria-hidden', 'true');
        }
        b.appendChild(doc.createTextNode(f.name));
        b.addEventListener('click', () => { lastInput = now; if (topic !== f.key) V6.go({ topic: f.key }); });
        return { b, key: f.key };
      });
      const sGroup = el('div', 'ch-sort', bar);
      sGroup.setAttribute('role', 'group'); sGroup.setAttribute('aria-labelledby', 'ch-sort-label');
      const sLabel = el('span', 'ch-sort-l', sGroup); sLabel.id = 'ch-sort-label'; sLabel.textContent = 'Sort';
      const sorts = [['new', 'Newest'], ['topic', 'By topic']].map(([k, name]) => {
        const b = el('button', 'opt mk ch-s', sGroup);
        b.type = 'button'; b.textContent = name;
        b.addEventListener('click', () => {
          lastInput = now;
          if (sort === k) return;
          sort = k; store.set('v6.chest.sort', k);
          redeal(true);
          V6.ui.say(k === 'topic' ? 'Sorted by topic' : 'Newest first');
        });
        return { b, key: k };
      });
      const barButtons = () => filters.map(f => f.b).concat(sorts.map(s => s.b));

      const grid = el('div', 'ch-grid', layer);
      grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', 'Items');
      const btns = entries.map(e => {
        const tp = D.topic(e.d);
        const b = V6.ui.hotspot(grid, {
          x: 0, y: 0, w: K.slot, h: K.slot, plate: 'none', className: 'ch-slot',
          label: e.t + '. ' + (tp ? tp.name : e.d) + '. ' + e.when + '.',
          onEnter: () => enter(e.i), onLeave: () => leave(e.i),
          onActivate: () => { lastInput = now; V6.ui.card.open(e.i, { list: visible.slice() }); }
        });
        b.hidden = true; b.tabIndex = -1;
        b.dataset.entry = e.i;
        b.setAttribute('aria-describedby', 'ch-note');
        V6.hot.track(b, 'chest' + e.i);
        return b;
      });

      const box = el('div', 'ch-box', layer);
      box.setAttribute('aria-hidden', 'true');
      box.hidden = true;
      el('div', 'ch-box-f frame', box);
      const boxIn = el('div', 'ch-box-in', box);
      boxIn.tabIndex = -1;        // a scroller that overflows never becomes a Tab stop inside this aria-hidden box
      const head = el('div', 'ch-box-head', boxIn);
      const bIcon = el('img', 'icon ch-box-icon', head); bIcon.alt = '';
      const bTitle = el('p', 'ch-box-title', head);
      const bMeta = el('p', 'ch-box-meta', boxIn);
      const bChip = el('span', 'chip ch-box-chip', bMeta);
      const bWhen = el('span', 'ch-box-when', bMeta);
      const bNote = el('p', 'ch-box-note', boxIn); bNote.id = 'ch-note';

      /* ----------------------------------------------------- the layout
         Wide stages: the tabs and the panel at the right, the item box and
         the chest with Leonardo in a column at the left, the ground under
         them, the whole centred in the band the HUD leaves. Narrow and
         portrait stages: the tabs, the panel, the chest under it, the box
         under the ground. Everything in whole art px. */
      function layout() {
        const st = V6.stage, W = st.W, H = st.H, s = V6.ui.safe();
        const top = s.top + 3, bot = H - s.bottom - 3, right = W - s.right, M = K.margin;
        const wide = !st.portrait && right >= 2 * M + 170 + K.gutter + K.leftMin;
        let cols, rows;
        if (wide) [cols, rows] = right - 2 * M - (9 * K.pitch + 9) - K.gutter >= K.leftMin ? [9, 3] : [7, 4];
        else [cols, rows] = right - 2 * M >= 7 * K.pitch + 9 ? [7, 4] : [5, 5];
        const pw = cols * K.pitch + 9, ph = rows * K.pitch + 9;
        const L = { W, H, wide, cols, rows, n: cols * rows, pw, ph, top, bot };
        // the tab bar's height, measured in its real width
        if (wide) {
          // the box column and the panel side by side, centred when there is room to spare
          const colW = right - 2 * M - pw - K.gutter, boxW = Math.min(colW, Math.floor(K.boxCss / st.px));
          const x0 = Math.max(M, Math.round((right - (boxW + K.gutter + pw)) / 2));
          L.colX = x0; L.colW = boxW; L.px0 = x0 + boxW + K.gutter; L.barX = L.px0; L.barW = pw;
        }
        else { L.px0 = Math.round((right - pw) / 2); L.barX = M; L.barW = right - 2 * M; }
        bar.style.setProperty('--x', L.barX); bar.style.setProperty('--w', L.barW);
        L.barH = Math.max(6, Math.ceil(bar.getBoundingClientRect().height / st.px));
        let y = top;
        if (wide) {
          const panelY = y + L.barH + 3;
          let ground = Math.min(bot, panelY + ph + K.sceneGap);
          const shift = Math.max(0, Math.floor((bot - ground) / 2));
          L.barY = y + shift; L.py0 = panelY + shift; L.groundY = ground + shift;
          // the chest near the panel, Leonardo to its left, facing it
          L.chestX = L.px0 - K.gutter - 4 - 34;
          L.leoX = L.chestX - K.beside;
          L.boxW = L.colW; L.boxX = L.colX;
          L.boxY = L.barY; L.boxMax = L.groundY - K.headroom - 3 - L.boxY;
        } else {
          // stacked: centred in the band, keeping room under the ground for a
          // typical item box (it may grow into the rest)
          const ground0 = y + L.barH + 4 + ph + 48, reserve = Math.min(150, boxNeed(right - 2 * M) + 2);
          const shift = Math.max(0, Math.floor((bot - (ground0 + 6 + reserve)) / 2));
          L.barY = y + shift; L.py0 = L.barY + L.barH + 4;
          L.groundY = ground0 + shift;
          L.chestX = Math.round(right / 2) - 4;
          L.leoX = L.chestX - K.beside;
          L.boxX = M; L.boxW = right - 2 * M; L.boxY = L.groundY + 6; L.boxMax = bot - L.boxY;
        }
        L.horizonY = L.groundY - 20;
        L.mouthX = L.chestX + 17;
        L.mouthY = L.groundY - 1 - (spr.open.H - 1) + spr.mouthRow + 1;   // the interior's middle row
        L.rimY = L.groundY - 1 - spr.rimFromBottom;                         // items vanish below the front rim
        L.limitY = L.barY + L.barH + 1;                                      // flights stay clear of the tabs
        L.boxFits = L.boxMax >= 26 && L.boxW >= 60;
        lay = L;
        bar.style.setProperty('--y', L.barY);
        box.style.setProperty('--x', L.boxX); box.style.setProperty('--y', L.boxY);
        box.style.setProperty('--w', L.boxW); box.style.setProperty('--mh', Math.max(0, L.boxMax));
        panelS = buildPanel(L);
        rayPix = null; bgKey = '';
        if (Leo) { Leo.x = L.leoX; Leo.y = L.groundY; }
        motes.set({ x: L.mouthX - 24, y: L.mouthY - K.rays.len, w: 48, h: K.rays.len - 4 });
        stars.set({ x: 0, y: 0, w: W, h: Math.max(8, L.horizonY - 3) });
        snow.resize(W, H);
        // items rest in their (possibly new) slots; flights keep going
        visible.forEach((i, k) => { const it = items[i], p = slotBox(k); if (it.mode === 'rest' || it.mode === 'bounce') { it.x = p.x; it.y = p.y; } it.tx = p.x; it.ty = p.y; });
        placeButtons();
        syncBox();
      }
      /** the item box's height, art px, for the entry with the most text at
          this width (measured hidden, so the stacked layout can leave it room) */
      let need = { w: 0, px: 0, h: 0 };
      function boxNeed(w) {
        const px = V6.stage.px;
        if (need.w === w && need.px === px && need.h) return need.h;
        const e = entries.reduce((a, b) => ((a.t + a.note).length >= (b.t + b.note).length ? a : b));
        const was = box.hidden;
        box.style.setProperty('--w', w); box.style.setProperty('--mh', 9999);
        box.style.visibility = 'hidden'; box.hidden = false; box.classList.remove('no-room');
        const keep = sel; sel = e.i; syncBox(true); sel = keep;
        const h = Math.ceil(box.getBoundingClientRect().height / px);
        box.style.visibility = ''; box.hidden = was;
        need = { w, px, h };
        return h;
      }
      const slotXY = k => ({ x: lay.px0 + K.pad + (k % lay.cols) * K.pitch, y: lay.py0 + K.pad + Math.floor(k / lay.cols) * K.pitch });
      const slotBox = k => { const p = slotXY(k); return { x: p.x + 2, y: p.y + 2 }; };        // the icon's outlined 18 x 18 box
      const mouthBox = () => ({ x: lay.mouthX - 9, y: lay.mouthY - 9 });

      /* the panel: frame, corner rivets, empty wells (cached per layout) */
      function buildPanel(L) {
        const w = L.pw, h = L.ph, s = new V6.Surface(w + 1, h + 1), S = c.slate;
        s.rr(1, 1, w, h, c.out);                                     // the 1 px drop shadow
        s.box(0, 0, w, h, c.out, true);
        s.r(1, 1, w - 2, h - 2, c.panel);
        s.r(1, 1, w - 3, 1, c.hi); s.r(1, 1, 1, h - 3, c.hi);
        s.r(2, h - 2, w - 3, 1, c.lo); s.r(w - 2, 2, 1, h - 3, c.lo);
        for (const [x, y] of [[2, 2], [w - 4, 2], [2, h - 4], [w - 4, h - 4]]) {   // iron rivets, lit from the upper left
          s.p(x, y, S[7]); s.p(x + 1, y, S[5]); s.p(x, y + 1, S[5]); s.p(x + 1, y + 1, S[3]);
        }
        for (let k = 0; k < L.n; k++) {
          const x = K.pad + (k % L.cols) * K.pitch, y = K.pad + Math.floor(k / L.cols) * K.pitch;
          s.r(x + 1, y + 1, K.slot - 2, K.slot - 2, c.well);
          s.r(x + 1, y, K.slot - 2, 1, c.lo); s.r(x, y + 1, 1, K.slot - 2, c.lo);                     // walls in shadow
          s.r(x + 1, y + K.slot - 1, K.slot - 2, 1, c.hi); s.r(x + K.slot - 1, y + 1, 1, K.slot - 2, c.hi);   // lips in the light
        }
        return s;
      }

      /* the background: the sky's dither ladder, a lit lip at the horizon, the
         far ground a step darker, sparse speckles (cached per size and sky) */
      function ensureBg(g) {
        const key = g.W + 'x' + g.H + ':' + V6.sky + ':' + lay.horizonY;
        if (bg && bgKey === key) return;
        bgKey = key;
        const s = bg && bg.W === g.W && bg.H === g.H ? bg : new V6.Surface(g.W, g.H), P = V6.fx.pal(V6.sky), G = P.ground, hz = lay.horizonY;
        V6.fx.skyBands(s, P.ladder, 0, hz);
        // the ground: a lit lip, the far strip a step darker, the lit middle
        // around the chest, then darker again toward the bottom of the screen
        // (two 7-row Bayer seams, 04 F18), so the foreground recedes
        const gy = lay.groundY, d1 = gy + 12, d2 = gy + 34;
        s.r(0, hz, g.W, 1, G[3]);
        s.r(0, hz + 1, g.W, g.H - hz - 1, G[2]);
        s.r(0, hz + 1, g.W, 3, G[1]);
        for (let y = hz + 4; y < hz + 7; y++) for (let x = 0; x < g.W; x++) if (V6.bay(x, y) < (hz + 7 - y) / 4) s.p(x, y, G[1]);
        for (let y = d1; y < g.H; y++) for (let x = 0; x < g.W; x++) {
          const a = Math.min(1, (y - d1 + 0.5) / 7), b = Math.min(1, Math.max(0, (y - d2 + 0.5) / 7));
          if (b > 0 && V6.bay(x, y) < b) s.p(x, y, G[0]);
          else if (V6.bay(x, y) < a) s.p(x, y, G[1]);
        }
        for (let y = hz + 2; y < g.H; y++) for (let x = 0; x < g.W; x++) {
          const h = V6.hash(x, y, 77);
          if (h < 0.006) s.p(x, y, y < d1 ? G[3] : G[2]); else if (h < 0.012 && y > hz + 6 && y < d1) s.p(x, y, G[1]);
        }
        bg = s;
        stars.set({ on: P.ladder });
      }
      /* the ground pool's colour map, per sky (V6.fx.lit over the sky's own
         lights; none by day) */
      function ensureMaps() {
        if (mapsFor === V6.sky) return;
        mapsFor = V6.sky;
        const S = V6.skyPal();
        glowMap = S.light && S.light.length ? V6.fx.lit([...S.ground, ...S.snow], [...S.light, ...S.snowLight]) : null;
      }
      /* the light out of the opening: five shafts fanning up, 2 px wide at the
         mouth and 4 at their ends. On the lid a shaft is the wood itself,
         one or two steps up its own ramp, so the planks still read in it (04
         F18: light is a step along the ramp); over the sky it is flat too, a
         step over the night (the hair ramp's violet) or up the dusk's
         own ladder, and only its end dithers out; by day it ends at the lid,
         and it never covers a star. A band one step brighter climbs each shaft
         now and then, a rest-heavy cycle stepped at 110 ms (03 T2). Cached per
         layout: packed pixel index, place along the shaft, which shaft, and
         whether it is the shaft's core. */
      const RAYS = [
        { x: -9, a: -0.5, len: 21, ph: 0.62 },
        { x: -4, a: -0.24, len: 29, ph: 0.1 },
        { x: 1, a: 0.0, len: 34, ph: 0.4 },
        { x: 5, a: 0.24, len: 28, ph: 0.85 },
        { x: 10, a: 0.5, len: 20, ph: 0.25 }
      ];
      function buildRays(g) {
        const W = g.W, H = g.H, by = lay.mouthY - 1;
        const idx = [], fr = [], ray = [], core = [], mask = new Uint8Array(W * H), taken = new Uint8Array(W * H);
        RAYS.forEach((r, k) => {
          const tn = Math.tan(r.a), rows = Math.round(r.len * Math.cos(r.a)), x0 = lay.mouthX + r.x;
          for (let j = 1; j <= rows; j++) {
            const f = j / rows, w = f < 0.3 ? 2 : f < 0.62 ? 3 : 4, x1 = Math.round(x0 + tn * j - w / 2), y = by - j;
            for (let i = 0; i < w; i++) {
              const x = x1 + i, at = y * W + x;
              if (x < 0 || y < 0 || x >= W || y >= H || taken[at]) continue;
              taken[at] = 1;
              idx.push(at); fr.push(f); ray.push(k); core.push(w < 3 || (i > 0 && i < w - 1) ? 1 : 0);
              if (f > 0.25) mask[at] = 1;
            }
          }
        });
        rayPix = { idx: Int32Array.from(idx), f: Float32Array.from(fr), ray: Uint8Array.from(ray), core: Uint8Array.from(core), W, mask };
      }
      /* one step up for whatever the light falls on inside the lid */
      const LID_UP = (() => {
        const m = new Map(), up = a => { for (let i = 0; i < a.length - 1; i++) m.set(a[i], a[i + 1]); };
        up(c.wood); m.set(c.wood[4], c.flame[4]); m.set(c.flame[4], c.flame[5]);
        up(c.slate.slice(3));
        return m;
      })();
      let SKY_UP = null, SKY_UP_FOR = '';
      function skyUp() {
        if (SKY_UP && SKY_UP_FOR === V6.sky) return SKY_UP;
        SKY_UP_FOR = V6.sky; SKY_UP = new Map();
        const l = V6.PAL.ladder[V6.sky].map(V6.col), h = V6.PAL.hair.map(V6.col);
        if (V6.sky === 'night') l.forEach(v => SKY_UP.set(v, [h[2], h[2], h[3]]));
        else if (V6.sky === 'dusk') l.forEach((v, i) => { const a = l[i + 1] || c.flame[5]; SKY_UP.set(v, [a, a, c.flame[5]]); });
        return SKY_UP;
      }
      function drawRays(g, t, reach) {
        if (!rayPix || rayPix.W !== g.W) buildRays(g);
        const R = rayPix, n = R.idx.length, b = g.buf, W = g.W;
        const day = V6.sky === 'day', q = V6.motion ? Math.floor(t / 0.11) * 0.11 : -1;
        const up = skyUp(), lidTop = lay.groundY - 1 - (spr.open.H - 1);
        for (let k = 0; k < n; k++) {
          const f = R.f[k];
          if (f > reach) continue;
          const i = R.idx[k], x = i % W, y = (i - x) / W, v = b[i];
          let step = R.core[k] && f < 0.5 ? 2 : 1;
          if (q >= 0) {
            const p = ((q / 2.6 + RAYS[R.ray[k]].ph) % 1) * 1.6 - 0.2;
            if (Math.abs(f - p) < 0.09) step++;
          }
          if (y >= lidTop && x > lay.chestX && x < lay.chestX + 33) {
            // on the open lid: its own ramp, a step or more up (the outline stays ink)
            let to = v;
            for (let u = 0; u < step && LID_UP.has(to); u++) to = LID_UP.get(to);
            b[i] = to;
          } else if (!day) {
            // over the sky: flat steps, fading through the dither at the shaft's end
            const to = up.get(v);
            if (to !== undefined && (f < 0.8 || V6.bay(x, y) < (1.04 - f) / 0.24)) b[i] = to[Math.min(2, (f < 0.66 ? 1 : 0) + (step > 1 && f > 0.5 ? 1 : 0))];
          }
        }
      }

      /* -------------------------------------------------------- systems */
      const stars = V6.fx.stars({ seed: 61, density: 0.4 });
      // a light flurry behind the panel (03 T5: far 1 x 1 at 6 to 8 px/s, near 2 x 1; flakes never white)
      const snow = V6.fx.snow({ seed: 71, density: 0.55, horizon: (W, H) => (lay ? lay.horizonY + 2 : H * 0.6) });
      // motes only where the beams are (03 T24: they vanish at the edge of the light)
      const motes = V6.fx.motes({
        seed: 23, count: 8, cols: [V6.PAL.flame[1], V6.PAL.flame[3], V6.PAL.flame[4]],
        inside: (x, y) => !!rayPix && x >= 0 && x < rayPix.W && rayPix.mask[y * rayPix.W + x] === 1
          && (V6.sky !== 'day' || y >= lay.groundY - spr.open.H + 4)   // by day the shafts end at the lid
      });
      let Leo = null;
      try { Leo = V6.leo.make({ outfit: 'base', x: 40, y: 150, facing: 1 }); } catch (e) { Leo = null; }

      /* ------------------------------------------------------ the deal */
      function placeButtons() {
        if (!lay) return;
        visible.forEach((i, k) => { const p = slotXY(k), b = btns[i]; b.hidden = false; V6.ui.move(b, p.x, p.y, K.slot, K.slot); });
        btns.forEach((b, i) => { if (items[i].slot < 0 && !b.hidden) { release(b); b.hidden = true; } });
        // reading order follows the grid; keep focus where it was
        const a = doc.activeElement, frag = doc.createDocumentFragment();
        visible.forEach(i => frag.appendChild(btns[i]));
        grid.appendChild(frag);
        if (a && a !== doc.activeElement && a.isConnected && !a.hidden) a.focus({ preventScroll: true });
        roving();
      }
      /** a slot that disappears while pointed at or focused lets go of it (a hidden
          element gets no pointerleave of its own) */
      function release(b) {
        if (b === doc.activeElement) b.blur();
        if (b.v6on) b.dispatchEvent(new Event('pointerleave'));
      }
      function roving() {
        const want = sel >= 0 && items[sel].slot >= 0 ? sel : visible[0];
        btns.forEach((b, i) => { b.tabIndex = i === want ? 0 : -1; });
      }
      function flight(it, fx, fy, tx, ty, t0) {
        // each item leaves from its own spot in the opening, on its own arc
        const j = V6.hash(it.i, 17, 3);
        if (fy === mouthBox().y) fx += Math.round((j - 0.5) * 8);
        it.fx = fx; it.fy = fy; it.tx = tx; it.ty = ty; it.t0 = t0;
        const dx = tx - fx, dy = ty - fy;
        it.dur = K.fly.base + Math.hypot(dx, dy) * K.fly.per;
        // a ballistic arc as high as the tabs allow
        let h = Math.min(K.fly.lift, 6 + Math.abs(dx) * 0.12) * (0.75 + 0.5 * j);
        for (let n = 0; n < 6 && h > 0; n++) {
          let minY = Infinity;
          for (let q = 0; q <= 10; q++) { const u = q / 10; minY = Math.min(minY, fy + dy * u - 4 * h * u * (1 - u)); }
          if (minY >= lay.limitY) break;
          h = Math.max(0, h - (lay.limitY - minY) - 1);
        }
        it.h = h;
      }
      const onScreen = it => it.mode === 'rest' || it.mode === 'bounce' || it.mode === 'slide' || ((it.mode === 'fly' || it.mode === 'back') && now >= it.t0);
      /** lay the visible order into the slots; animate when asked and motion is on */
      function redeal(animate) {
        const next = order(topic, sort), inNext = new Set(next), move = animate && V6.motion && lay;
        const m = mouthBox();
        let kOut = 0, kIn = 0;
        visible.forEach(i => {
          if (inNext.has(i)) return;
          const it = items[i];
          it.slot = -1;
          if (!move || !onScreen(it) || it.mode === 'back') { if (!move || !onScreen(it)) it.mode = 'hide'; return; }
          flight(it, it.x, it.y, m.x, m.y, now + kOut++ * K.back.stagger);
          it.mode = 'back';
        });
        next.forEach((i, k) => {
          const it = items[i], to = slotBox(k);
          it.slot = k;
          if (!move) { it.mode = 'rest'; it.x = to.x; it.y = to.y; it.tx = to.x; it.ty = to.y; return; }
          if (onScreen(it) && it.mode !== 'back') {
            it.fx = it.x; it.fy = it.y; it.tx = to.x; it.ty = to.y; it.t0 = now + k * K.slide.stagger; it.dur = K.slide.dur; it.mode = 'slide';
          } else if (onScreen(it)) { flight(it, it.x, it.y, to.x, to.y, now); it.mode = 'fly'; }
          else { flight(it, m.x, m.y, to.x, to.y, now + K.out.delay + kIn++ * K.out.stagger); it.mode = 'fly'; }
        });
        if (sel >= 0 && !inNext.has(sel)) setSel(-1);
        else if (sel >= 0) { selFrom = null; }
        visible = next;
        placeButtons();
        syncBar(); syncBox();
      }

      /* --------------------------------------------------- the opening */
      function startIntro(kind) {
        visible = order(topic, sort);
        items.forEach(it => { it.slot = -1; it.mode = 'hide'; });
        visible.forEach((i, k) => { items[i].slot = k; });
        sel = -1; selFrom = null; lit.clear();
        if (!kind || !lay) {
          intro = null;
          visible.forEach((i, k) => { const it = items[i], p = slotBox(k); it.mode = 'rest'; it.x = it.tx = p.x; it.y = it.ty = p.y; });
          showBox(false);
        } else {
          const T = K.open;
          const shake = now + T.wait, crack = shake + 2 * T.shake, half = crack + T.crack, over = half + T.half, open = over + T.over;
          intro = { shake, crack, half, over, open, popped: false };
          const m = mouthBox();
          visible.forEach((i, k) => {
            const it = items[i], p = slotBox(k);
            flight(it, m.x, m.y, p.x, p.y, over + 0.04 + k * T.stagger);
            it.mode = 'fly'; it.x = m.x; it.y = m.y;
          });
          intro.boxAt = over + 0.04 + Math.max(0, visible.length - 1) * T.stagger + 0.25;
          intro.end = visible.reduce((m, i) => Math.max(m, items[i].t0 + items[i].dur + K.bounce), open);
          hideBox();
        }
        placeButtons();
        syncBar(); syncBox();
      }
      function skipIntro() {
        if (!intro) return;
        intro = null;
        visible.forEach((i, k) => { const it = items[i], p = slotBox(k); it.mode = 'rest'; it.x = it.tx = p.x; it.y = it.ty = p.y; });
        items.forEach(it => { if (it.slot < 0) it.mode = 'hide'; });
        if (Leo && Leo.action === 'hop') Leo.set(Leo.outfit === 'rink' ? 'ready' : 'idle');
        showBox(true);
      }
      function snapAll() {
        skipIntro();
        visible.forEach((i, k) => { const it = items[i], p = slotBox(k); it.mode = 'rest'; it.x = it.tx = p.x; it.y = it.ty = p.y; });
        items.forEach(it => { if (it.slot < 0) it.mode = 'hide'; });
        if (sigEnd && Leo) { Leo.set(Leo.outfit === 'rink' ? 'ready' : 'idle'); sigEnd = 0; }
        sigAt = 0;
        showBox(false);
      }
      function lidSprite() {
        if (!intro) return { s: spr.open, dx: 0, open: 1 };
        const t = now, I = intro;
        if (t < I.shake) return { s: spr.closed, dx: 0, open: 0 };
        if (t < I.crack) return { s: spr.closed, dx: t - I.shake < (I.crack - I.shake) / 2 ? -1 : 1, open: 0 };
        if (t < I.half) return { s: spr.crack, dx: 0, open: 0.15 };
        if (t < I.over) return { s: spr.half, dx: 0, open: 0.45 };
        if (t < I.open) return { s: spr.over, dx: 0, open: 0.8 };
        return { s: spr.open, dx: 0, open: 1 };
      }
      function tickIntro() {
        const I = intro;
        if (!I.popped && now >= I.over) {
          I.popped = true;
          V6.hot.burst(lay.mouthX, lay.groundY - 1 - spr.open.H + 2, { kind: 'sparkle' });
          if (Leo && !Leo.busy) Leo.set('hop', { then: Leo.outfit === 'rink' ? 'ready' : 'idle' });
        }
        if (!boxOn && now >= I.boxAt) showBox(true);
        if (now >= I.end) intro = null;
      }

      /* ----------------------------------------------------- the items */
      function tick(it) {
        if (it.mode === 'fly' || it.mode === 'back') {
          const u = (now - it.t0) / it.dur;
          if (u < 0) return;
          if (u >= 1) {
            if (it.mode === 'back') { it.mode = 'hide'; return; }
            it.mode = 'bounce'; it.land = it.t0 + it.dur; it.x = it.tx; it.y = it.ty;
            return;
          }
          it.x = Math.round(it.fx + (it.tx - it.fx) * u);
          it.y = Math.round(it.fy + (it.ty - it.fy) * u - 4 * it.h * u * (1 - u));
        } else if (it.mode === 'bounce') {
          if (now - it.land >= K.bounce || !V6.motion) it.mode = 'rest';
        } else if (it.mode === 'slide') {
          const u = Math.max(0, Math.min(1, (now - it.t0) / it.dur)), e = V6.ease.outCubic(u);
          it.x = Math.round(it.fx + (it.tx - it.fx) * e);
          it.y = Math.round(it.fy + (it.ty - it.fy) * e);
          if (u >= 1) it.mode = 'rest';
        }
      }
      /** an item's sprite with its bottom centre on the 18 x 18 box's */
      function blitItem(g, s, x, y) { g.blit(s, x + 9 - (s.W >> 1), y + 18 - s.H); }
      function drawSlotted(g, t) {
        const motion = V6.motion;
        for (const i of visible) {
          const it = items[i];
          if (it.mode !== 'rest' && it.mode !== 'bounce' && it.mode !== 'slide') continue;
          const on = btns[i].v6on;
          if (it.mode === 'slide') { g.blit(it.gem, it.x - 1, it.y - 1); blitItem(g, it.icon, it.x, it.y); continue; }
          g.blit(it.gem, it.tx - 1, it.ty - 1);
          if (it.mode === 'bounce') {
            const b = V6.hot.bounce(now - it.land, K.apex);
            blitItem(g, b.dw || b.dh ? V6.hot.squashed(it.icon, b.dw, b.dh) : it.icon, it.x, it.y + b.dy);
            continue;
          }
          const pose = V6.hot.press.pose(it.key, it.icon);
          let dy = pose.dy;
          if (on && !V6.hot.state(it.key).down) dy -= 1 + (motion ? Math.floor((now - litAt[i]) / K.bob) & 1 : 0);
          blitItem(g, pose.s, it.x, it.y + dy);
          if (pose.s !== it.icon || !motion) continue;
          if (on) {
            const f = Math.floor((now - litAt[i]) / K.shine);
            if (f >= 0 && f < 4) V6.hot.shine(g, it.icon, it.x + 1, it.y + 1 + dy, t, it.seed, { frame: f });
          } else if (it.e.y1 === 'now' && !V6.hot.state(it.key).visited) V6.hot.shine(g, it.icon, it.x + 1, it.y + 1, t, it.seed);
        }
      }
      function drawFlights(g) {
        const my = lay.mouthY - 9;
        for (const it of items) {
          if ((it.mode !== 'fly' && it.mode !== 'back') || now < it.t0) continue;
          const u = (now - it.t0) / it.dur;
          // out of the opening or back into it: hidden below the front rim
          const nearChest = (it.mode === 'fly' && it.fy === my && u < 0.35) || (it.mode === 'back' && u > 0.6);
          if (nearChest) g.push(0, 0, [0, 0, g.W, lay.rimY]);
          blitItem(g, it.icon, it.x, it.y);
          if (nearChest) g.pop();
        }
      }
      function selRect(i) { const it = items[i]; if (!it || it.slot < 0) return null; const p = slotXY(it.slot); return { x: p.x, y: p.y, w: K.slot, h: K.slot }; }
      function drawSelection(g, t, brackets) {
        if (sel < 0) return;
        const to = selRect(sel);
        if (!to) return;
        const r = V6.hot.slide(selFrom, to, now - selAt);
        if (!brackets) { g.box(r.x, r.y, r.w, r.h, c.cream, true); return; }
        if (lit.size) V6.hot.brackets(g, r.x, r.y, r.w, r.h, t, { gap: 1 });
      }

      /* ------------------------------------------------- hover and focus */
      function enter(i) {
        lastInput = now;
        if (!lit.has(i)) { lit.add(i); litAt[i] = now; }
        setSel(i);
        const r = selRect(i);
        if (Leo && r) Leo.lookAt(r.x + 11, r.y + 11);
        idleLook = -1;
      }
      function leave(i) {
        lit.delete(i);
        if (!lit.size && Leo) Leo.lookAt(null);
      }
      function setSel(i) {
        if (sel === i) return;
        selFrom = sel >= 0 ? selRect(sel) : null;
        selAt = now;
        sel = i;
        roving();
        syncBox();
      }

      /* --------------------------------------------------- bar and box */
      function syncBar() {
        filters.forEach(f => f.b.setAttribute('aria-pressed', String(f.key === topic)));
        sorts.forEach(s => s.b.setAttribute('aria-pressed', String(s.key === sort)));
      }
      const urls = {};
      function iconURL(key, sprite) {
        const T = V6.stage.T || 2, k = Math.max(1, Math.round(T * (window.devicePixelRatio || 1))), id = key + '@' + k;
        if (urls[id] === undefined) urls[id] = sprite ? V6.toDataURL(sprite, k) : V6.icons.url(key, k);
        return urls[id];
      }
      function syncBox(any) {
        if (sel >= 0 && (any || items[sel].slot >= 0)) {
          const e = entries[sel], tp = D.topic(e.d), r = V6.PAL.topic[e.d];
          box.dataset.topic = e.d;
          box.style.setProperty('--tc', r[2]); box.style.setProperty('--tc-pale', r[3]);
          bIcon.src = iconURL(e.icon); bIcon.hidden = false;
          V6.ui.words(bTitle, e.t);
          bChip.textContent = tp ? tp.name : e.d; bWhen.textContent = e.when; bMeta.hidden = false;
          bNote.textContent = e.note || ''; bNote.hidden = !e.note;
          box.classList.add('is-item');
        } else {
          const tp = topic ? D.topic(topic) : null;
          delete box.dataset.topic;
          if (tp) { const r = V6.PAL.topic[tp.key]; box.style.setProperty('--tc', r[2]); box.style.setProperty('--tc-pale', r[3]); }
          bIcon.src = tp ? iconURL(tp.icon) : iconURL('chest-mini', spr.mini); bIcon.hidden = false;
          bTitle.textContent = tp ? tp.name : 'The chest';
          bMeta.hidden = true;
          bNote.textContent = tp ? tp.line : ALL_LINE; bNote.hidden = false;
          box.classList.remove('is-item');
          box.classList.toggle('is-topic', !!tp);
        }
        box.classList.toggle('no-room', !any && !(lay && lay.boxFits));
        if (!any) fitNote();
      }
      /* a note longer than the room under it ends on a whole line with an
         ellipsis (the card has all of it); with no room for a line it waits
         for the card, so the box never shows a sliced row of letters */
      function fitNote() {
        bNote.classList.remove('is-cut', 'is-out');
        if (box.hidden || bNote.hidden || box.classList.contains('no-room')) return;
        const over = boxIn.scrollHeight - boxIn.clientHeight;
        if (over <= 0) return;
        const lh = parseFloat(getComputedStyle(bNote).lineHeight) || 24, lines = Math.floor((bNote.offsetHeight - over) / lh + 0.01);
        bNote.classList.add(lines < 1 ? 'is-out' : 'is-cut');
        bNote.style.setProperty('--lines', lines);
      }
      function showBox(anim) {
        boxOn = true;
        box.hidden = false;
        fitNote();
        box.classList.remove('pop');
        if (anim && V6.motion) { void box.offsetWidth; box.classList.add('pop'); }
      }
      function hideBox() { boxOn = false; box.hidden = true; }

      /* ------------------------------------------------------ Leonardo */
      function dressFor(t, animate) {
        if (!Leo) return;
        const want = t || 'base';
        if (Leo.outfit === want) return;
        if (!animate || !V6.motion) { Leo.dress(want, { poof: false }); if (Leo.outfit === 'rink' && Leo.action === 'idle') Leo.set('ready'); return; }
        Leo.dress(want);
        sigAt = now + 0.42; sigFor = want; sigEnd = 0;
      }
      function greet() {
        if (!Leo) return;
        const o = Leo.outfit, act = o === 'base' || o === 'shared' ? ['wave', 0] : (K.sig[o] || ['wave', 0]);
        sigAt = 0;
        Leo.set(act[0], { then: o === 'rink' ? 'ready' : 'idle' });
        sigEnd = act[1] ? now + Math.min(1.8, act[1]) : 0;
      }
      function tickLeo(dt, t) {
        if (!Leo) return;
        if (sigAt && now >= sigAt) {
          sigAt = 0;
          const s = K.sig[sigFor] || K.sig.base;
          if (V6.motion && Leo.outfit === sigFor) { Leo.set(s[0], { then: Leo.outfit === 'rink' ? 'ready' : 'idle' }); sigEnd = s[1] ? now + s[1] : 0; }
        }
        if (sigEnd && now >= sigEnd) { sigEnd = 0; Leo.set(Leo.outfit === 'rink' ? 'ready' : 'idle'); }
        // the idle breaker: a glance at one of the things in the chest
        if (V6.motion && !lit.size && !intro && now - lastInput > nextIdle && visible.length && !Leo.busy && !sigEnd) {
          idleLook = visible[Math.floor(V6.hash(Math.floor(now), 3, 9) * visible.length)];
          const r = selRect(idleLook);
          if (r) Leo.lookAt(r.x + 11, r.y + 11);
          idleUntil = now + 1.6;
          lastInput = now;
          nextIdle = K.idle[0] + V6.hash(Math.floor(now * 7), 5, 1) * (K.idle[1] - K.idle[0]);
        }
        if (idleLook >= 0 && now >= idleUntil) { idleLook = -1; if (!lit.size) Leo.lookAt(null); }
        Leo.update(dt, t);
      }

      /* ------------------------------------------------------ keyboard */
      function focusSlot(k) {
        if (!visible.length) return;
        k = Math.max(0, Math.min(visible.length - 1, k));
        const b = btns[visible[k]];
        b.tabIndex = 0;
        b.focus({ preventScroll: true });
      }
      function key(ev) {
        if (ev.altKey || ev.ctrlKey || ev.metaKey) return false;
        if (intro && !/^(Shift|Control|Alt|Meta|Tab)$/.test(ev.key)) skipIntro();
        lastInput = now;
        const t = ev.target, k = ev.key, n = visible.length, cols = lay ? lay.cols : 9;
        const slotEl = t && t.classList && t.classList.contains('ch-slot') ? t : null;
        if (slotEl) {
          const at = visible.indexOf(+slotEl.dataset.entry);
          if (at < 0) return false;
          let to = null;
          if (k === 'ArrowLeft') to = at - 1;
          else if (k === 'ArrowRight') to = at + 1;
          else if (k === 'ArrowUp') {
            if (at - cols >= 0) to = at - cols;
            else { const f = filters.find(x => x.key === topic); if (f) f.b.focus({ preventScroll: true }); return true; }
          } else if (k === 'ArrowDown') to = at + cols < n ? at + cols : (Math.floor(at / cols) < Math.floor((n - 1) / cols) ? n - 1 : at);
          else if (k === 'Home') to = 0;
          else if (k === 'End') to = n - 1;
          if (to === null) return false;
          if (to >= 0 && to < n && to !== at) focusSlot(to);
          return true;
        }
        const barEl = t && t.closest && t.closest('.ch-bar') ? t.closest('button') : null;
        if (barEl) {
          const list = barButtons(), j = list.indexOf(barEl);
          if (k === 'ArrowLeft' && j > 0) { list[j - 1].focus({ preventScroll: true }); return true; }
          if (k === 'ArrowRight' && j < list.length - 1) { list[j + 1].focus({ preventScroll: true }); return true; }
          if (k === 'ArrowDown') { focusSlot(sel >= 0 && items[sel].slot >= 0 ? items[sel].slot : 0); return true; }
          return false;
        }
        if ((!t || t === doc.body || t === doc.documentElement || (t.id === 'stage')) && /^Arrow/.test(k)) {
          focusSlot(sel >= 0 && items[sel].slot >= 0 ? items[sel].slot : 0);
          return true;
        }
        return false;
      }

      /* -------------------------------------------------------- events */
      V6.on('safe', () => { if (!layer.hidden) layout(); });
      V6.on('motion', on => { if (!on) snapAll(); });
      V6.on('sky', () => { bgKey = ''; mapsFor = ''; });
      if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(() => { need.h = 0; if (!layer.hidden) layout(); });

      /* ------------------------------------------------------ instance */
      const inst = {
        show(view, params, info) {
          const t2 = params.topic || null;
          if (info.enter) {
            visits++;
            topic = t2;
            layout();
            dressFor(topic, false);
            if (Leo) { Leo.facing = 1; Leo.lookAt(null); if (!V6.motion) Leo.set(Leo.outfit === 'rink' ? 'ready' : 'idle'); }
            const direct = params.entry !== null && params.entry !== undefined;
            // the first visit of a page load gets the opening; a return finds the
            // chest open and him saying hello (a wave, or his outfit's move)
            startIntro(!V6.motion || direct || visits > 1 ? null : 'full');
            if (visits > 1 && V6.motion && !direct) greet();
            lastInput = now; nextIdle = K.idle[0] + 3;
          } else if (t2 !== topic) {
            topic = t2;
            skipIntro();
            redeal(true);
            dressFor(topic, true);
            const tp = topic ? D.topic(topic) : null;
            V6.ui.say((tp ? tp.name : 'All') + ': ' + visible.length + ' entries');
          }
          syncBar();
          // a card opened by the address (a link, Back, Forward) steps through the
          // grid's order too, once the route has settled
          const e = params.entry;
          if (e !== null && e !== undefined && visible.indexOf(e) >= 0) {
            const list = visible.slice();
            setTimeout(() => { if (V6.state.entry === e && V6.ui.card.isOpen()) V6.ui.card.open(e, { list }); }, 0);
          }
        },
        hide() {
          V6.hot.particles.clear();
          btns.forEach(release);
          lit.clear();
          if (Leo) { Leo.lookAt(null); if (sigEnd || Leo.busy) Leo.set(Leo.outfit === 'rink' ? 'ready' : 'idle'); }
          intro = null; sigAt = 0; sigEnd = 0; idleLook = -1;
        },
        resize() { if (!layer.hidden) layout(); },
        pointer(e) {
          if (e.type === 'down') { lastInput = now; if (intro) skipIntro(); }
        },
        key,
        frame(g, t, dt) {
          if (!hold) now += dt;
          if (!lay || lay.W !== g.W || lay.H !== g.H) layout();
          ensureBg(g); ensureMaps();
          if (intro) tickIntro();
          for (const it of items) if (it.mode !== 'hide' && it.mode !== 'rest') tick(it);
          // the ground and the sky
          g.buf.set(bg.buf);
          stars.update(dt, t).draw(g);
          snow.update(dt, t).draw(g);
          const lid = lidSprite();
          if (glowMap && lid.open >= 0.45) V6.fx.glow(g, lay.mouthX, lay.groundY + 1, { t, seed: 5, r: [9, 16, 25], squash: 0.36, map: glowMap });
          // the chest, its shadow, its light
          const D2 = darker();
          g.remap(lay.chestX + lid.dx, lay.groundY, 34, 1, D2);
          g.remap(lay.chestX + lid.dx + 1, lay.groundY + 1, 32, 1, D2);
          g.spr(lid.s, lay.chestX + lid.dx, lay.groundY - 1);
          if (lid.open >= 1) {
            // the treasure's core flickers a step either way on its own channel (03 headline 3)
            const fl = V6.fx.flicker(t, 13), iy = lay.groundY - 1 - (spr.open.H - 1) + spr.mouthRow;
            if (fl > 0.35) g.remap(lay.chestX + 1, iy, 32, 3, F_UP);
            else if (fl < -0.35) g.remap(lay.chestX + 1, iy, 32, 3, F_DN);
          }
          if (lid.open >= 0.8) drawRays(g, t, lid.open >= 1 ? 1 : 0.5);   // the rays from the moment the lid flies open
          if (lid.open >= 1) motes.update(dt, t).draw(g);
          // the panel and what is in it
          g.blit(panelS, lay.px0, lay.py0);
          drawSelection(g, t, false);
          drawSlotted(g, t);
          // Leonardo, the flights, the cursor, the sparks
          tickLeo(dt, t);
          if (Leo) Leo.draw(g);
          drawFlights(g);
          drawSelection(g, t, true);
          V6.hot.particles.update(dt);
          V6.hot.particles.draw(g);
        }
      };
      /* for previews and screenshots: read the clock, set it, hold it */
      inst._dbg = { now: () => now, at: v => { now = v; }, hold: on => { hold = !!on; }, intro: () => intro, lay: () => lay };
      return inst;
    }
  });
})();
