'use strict';
/* v6 · the pixel edition · archive-logbook.js: archive 1, the logbook. Owner: logbook.

   A desk at night under a lantern (lit by the sky by day): an open logbook
   with two paper pages, a spine, a ribbon and a pencil. The whole record, all
   20 entries of V6.data, is written on the pages as HTML in Crease, ink on
   paper, grouped by period with literal headings derived from the data: Now
   (the ongoing entries), then each year since Groton (y0), then Before Groton.
   Each row is the entry's icon, its title and when. Tabs on the head of the
   book, in the topic colours, filter the rows (params.topic, #archive/<topic>);
   All shows everything. When the rows overflow the spread, Previous and Next
   (and the arrow keys) turn the page with a three-frame turn drawn on the
   canvas. Hover or focus a row: the pencil glides to its margin and a slip
   laid over the facing page beside it shows the note, when the record has
   one (on one page, under or over the row). Click or Enter opens the entry
   card, stepping through the rows in their visible order; a card the route
   opens (a link, Back, Forward) asks inst.cardList() for the same order, and
   when it closes, focus goes to the row of the entry it last showed. When a
   topic's rows end on a left page, the facing page carries that topic's own
   line from V6.data (topics[].line, the sentence its panel opens with) under
   the topic's name, rather than standing empty; All, and one page, simply
   end. On a phone the book shows one page at a time. Coming back, the book
   opens where it was left; leaving, every hotspot lets go of hover and focus.

   Keys: Left and Right (Page Up, Page Down, Home, End) turn the pages; Up and
   Down move between rows and turn the page at either end; Esc puts the slip
   away. inst._hold(ms) holds a page turn at a moment, for screenshots.

   Where it comes from (REFERENCES.md and the research notes in the brief):
   - .vectorwing, "Candle-lit Study" (Pixeljoint; 05 R15, T11): the scene. A
     light on the desk is the key light, the table lit in three or four bands
     around it, a 1 px warm rim on the sides that face the flame, the far side
     falling to near black, handwriting as rows of 1 px squiggles (written on
     the turning leaf, where HTML text cannot go).
   - REFERENCES "Ambient life" and 03 T8 / T9: the lantern's 5 x 7 flame, 7
     frames at 80 ms with one bloom frame, an ember every 2 to 4 s, three
     stepped light ellipses each one palette step brighter, flickering by one
     step on the shared channel (V6.fx.glow and V6.fx.flicker, one seed).
   - 03 "Archive views": the logbook stays still apart from the page turn; so
     only the flame, its pool and a few dust motes (03 T24) move at rest.
   - 02 notes, archives: the page flip in 3 frames x 60 ms.
   - 04 H and F: paper #f3e1e3 with ink text, #d6b8c0 rules (every 11 px at
     320 x 200: here one rule per text line, a whole number of art pixels so
     the HTML rows sit on them), the accent deep or ink on paper, a heading in
     the flame's deepest step (7.9:1) like red ink in a ledger; 9-slice frames
     with notched corners (saint11, monogram) for the tabs and the slip.
   - BUILD "Shared look": the paper frame (fill #f3e1e3, outline #2c1d25,
     highlight #fee4e4, shadow #d6b8c0), ink outlines, light from the upper
     left, spark (cream) only for interaction: the hover ring on the tabs and
     the focus brackets (02 T1, T2), drawn by V6.hot.
   - 02 T14 (lists): the selected row gets a filled bar, here a highlighter
     stroke in the entry's topic colour, and a pointer, here the pencil.
   Facts: every visible string is V6.data's (titles, when, notes, topic names
   and lines) or a short literal interface word (All, Previous, Next, the
   period names). */
(function () {
  const V6 = window.V6 = window.V6 || {};
  const NONE = Object.freeze({});

  /* ------------------------------------------------------------- numbers */
  const K = {
    flame: { ms: 80 },                    // REFERENCES: the lantern's flame, 7 frames at 80 ms (6 + a bloom on the flicker)
    ember: { slot: 3, spread: 1, ms: 110, rise: [3, 5] }, // REFERENCES: an ember every 2 to 4 s; 03 T8: rises 3 to 5 px, MED clock
    glow: { r: [18, 34, 54], squash: 0.55, seed: 61 },    // 03 T9 / 05 T5: three zones, a step brighter each (wider on a desk)
    turn: { ms: 60, n: 3 },               // 02 notes: the logbook page flip, 3 frames x 60 ms
    glide: 20,                            // the pencil closes 1 - e^-20dt of the gap: about 115 ms to settle, whole pixels
    motes: 5,                             // 03 T24: a few motes in the light (REFERENCES: the logbook stays calm)
    maxChars: 62                          // 04 G: a reading line holds 60 to 65 characters
  };

  /* --------------------------------------------------------------- colours */
  let C = null;
  function cols() {
    if (C) return C;
    const P = V6.PAL, c = V6.col;
    C = {
      ink: c(P.ink), deep: c(P.deep), cream: c(P.cream),
      plum: P.plum.map(c), slate: P.slate.map(c), flame: P.flame.map(c), wood: P.wood.map(c),
      flameDeep: c(P.flameDeep), topic: {}
    };
    for (const k in P.topic) C.topic[k] = P.topic[k].map(c);
    C.paper = C.plum[7]; C.paperLo = C.plum[6]; C.paperHi = c(P.ui.paperHi);
    // one step darker along each ramp: shadows on whatever they fall on
    C.dark = {};
    const ramp = (a, under) => a.forEach((v, i) => { C.dark[v] = i ? a[i - 1] : under; });
    ramp(C.plum, C.plum[0]); ramp(C.slate, C.slate[0]); ramp(C.wood, C.plum[0]);
    ramp(C.flame, C.flameDeep);
    for (const k in C.topic) ramp(C.topic[k], C.ink);
    C.dark[C.paperHi] = C.paper;
    // dust motes: warm in the lantern's light, pale in the window's (03 T24: dim, mid, bright)
    C.moteLit = [C.wood[3], C.plum[5], C.plum[7]];
    C.moteDay = [C.wood[4], C.plum[6], C.plum[7]];
    return C;
  }
  const hexes = () => V6.PAL;

  /* ------------------------------------------------------------- the art
     Hand-drawn rows, light from the upper left, ink outlines (BUILD). */
  // the hurricane lantern, 15 x 26: wire loop, hood, glass globe with two guard
  // wires, collar with the flame's warm rim, tank (03 T8: the rim toggles with
  // the flame; 05 R15: warm rims on the sides that face the light)
  const LANTERN = [
    '.....kkkkk.....',
    '....kb...ck....',
    '....k.....k....',
    '.....kkkkk.....',
    '......kak......',
    '.....kabck.....',
    '....kabbbck....',
    '...kabbbbbck...',
    '..kkrrrrrrrkk..',
    '..kzGGGHGGGzk..',
    '.kGhcGHHHGcGGk.',
    '.kGhcHHHHHcGGk.',
    'kGhGcHHHHHcGGGk',
    'kGhGcHHHHHcGGGk',
    'kGGGcHHHHHcGGGk',
    'kGGGcHHHHHcGGGk',
    '.kGGcGHHHGcGGk.',
    '.kzGcGGwGGcGzk.',
    '..kkkkkkkkkkk..',
    '...krRRRRRrk...',
    '..kabbbbbbbck..',
    '.kabbbbbbbbbck.',
    '.kbbbbbbbbbbbdk',
    '.kcccccccccccdk',
    '..kkddddddddkk.',
    '....kkkkkkkk...'
  ];
  // by day the glass is clear: the desk shows through, a pale edge and a glint
  const LANTERN_DAY = [
    '.....kkkkk.....',
    '....kb...ck....',
    '....k.....k....',
    '.....kkkkk.....',
    '......kak......',
    '.....kabck.....',
    '....kabbbck....',
    '...kabbbbbck...',
    '..kkrrrrrrrkk..',
    '..kGGGGGGGGGk..',
    '.kGhc.....c.Gk.',
    '.kGhc.....c.Gk.',
    'kGhGc.....c..Gk',
    'kGh.c.....c..Gk',
    'kG..c.....c..Gk',
    'kG..c.....c..Gk',
    '.kG.c..w..c.Gk.',
    '.kGGcGGwGGcGGk.',
    '..kkkkkkkkkkk..',
    '...krRRRRRrk...',
    '..kabbbbbbbck..',
    '.kabbbbbbbbbck.',
    '.kbbbbbbbbbbbdk',
    '.kcccccccccccdk',
    '..kkddddddddkk.',
    '....kkkkkkkk...'
  ];
  const FLAME_AT = [5, 10];           // the flame's top left inside the globe
  // the flame: 5 x 7, outer #b73b60, mid #dd516d, core #f9807a, hot centre
  // (03 T8, REFERENCES pond lantern); six frames that sway and one bloom
  // frame whose core widens to 3 px
  const FLAMES = [
    ['..o..', '..m..', '.omo.', '.mqm.', 'mqpqm', 'mqpqm', '.mqm.'],
    ['.o...', '.mo..', '.mmo.', '.mqm.', 'mqpqm', 'mqpqm', '.mqm.'],
    ['..m..', '..mo.', '.mmo.', '.mqm.', 'mqpqm', 'mqpqm', '.mqm.'],
    ['...o.', '..om.', '.omm.', '.mqm.', 'mqpqm', 'mqpqm', '.mqm.'],
    ['.....', '..o..', '.omo.', '.mqm.', 'mqpqm', 'mqpqm', '.mqm.'],
    ['..o..', '.om..', '.mmo.', '.mqm.', 'mqpqm', 'mqpqm', '.mqm.'],
    ['..o..', '.omo.', '.mqm.', 'mqpqm', 'qpxpq', 'mqpqm', '.mqm.']   // the bloom
  ];
  // the pencil, pointing right, its tip at the anchor: rose eraser, slate
  // ferrule, a dark plum body (top facet lit), the sharpened wood and the lead.
  // 27 px, a little shorter than the lantern is tall: lying by the top rows of
  // the left page, its end stays hidden behind the lantern's foot
  const PENCIL = [
    '.kkkkkkkkkkkkkkkkkkkkk.....',
    'kEEeFfFgBBBBBBBBBBBBWWkk...',
    'keenFfFgjjjjjjjjjjjjWWVVLkk',
    'kennffggDDDDDDDDDDDDVVkk...',
    '.kkkkkkkkkkkkkkkkkkkkk.....'
  ];
  // the bookmark ribbon, out of the bottom of the spine onto the desk, cut in a V
  const RIBBON = [
    'k123k..',
    'k123k..',
    'k123k..',
    'k123k..',
    '.k123k.',
    '.k123k.',
    '.k123k.',
    '.k123k.',
    '..k123k',
    '..k123k',
    '..k1k3k',
    '..kk.kk'
  ];

  let ART = null;
  function art() {
    if (ART) return ART;
    const P = hexes(), s = P.slate, f = P.flame, pl = P.plum, w = P.wood, sh = P.topic.shared;
    const metal = { k: P.ink, a: s[5], b: s[4], c: s[3], d: s[2], w: P.ink };
    const lit = Object.assign({}, metal, { r: f[1], R: f[2], G: f[0], H: f[1], h: f[4], z: P.flameDeep });
    const day = Object.assign({}, metal, { r: s[4], R: s[5], G: s[6], h: s[9] });
    const fl = { o: f[1], m: f[2], q: f[3], p: f[4], x: f[5] };
    ART = {
      lantern: V6.sprite(LANTERN, lit),
      lanternDay: V6.sprite(LANTERN_DAY, day),
      flames: FLAMES.map(r => V6.sprite(r, fl)),
      pencil: V6.sprite(PENCIL, {
        k: P.ink, E: sh[3], e: sh[2], n: sh[1], F: s[8], f: s[6], g: s[5],
        B: pl[4], j: pl[3], D: pl[2], W: w[4], V: w[3], L: s[2]
      }, { ax: 26, ay: 2 }),
      ribbon: V6.sprite(RIBBON, { k: P.ink, 1: f[3], 2: f[1], 3: f[0] })
    };
    ART.pencilMask = V6.make(ART.pencil.W, ART.pencil.H, g => { g.blit(ART.pencil, 0, 0, { col: P.ink }); });
    ART.pencilMask.ax = ART.pencil.ax; ART.pencilMask.ay = ART.pencil.ay;
    return ART;
  }

  /* a tab: a paper or topic-coloured tab, open at the bottom where it meets
     the page, ink outline with its top corners cut (9-slice, 04 E1 to E3) */
  const TABS = new Map();
  function tabSprite(key, w, h, on) {
    const id = key + ',' + w + ',' + h + ',' + (on ? 1 : 0);
    let s = TABS.get(id);
    if (s) return s;
    const c = cols(), r = key === 'all' ? [c.plum[4], c.plum[5], c.plum[6], c.plum[7]] : c.topic[key];
    const face = on ? r[3] : r[2], hi = on ? c.paperHi : r[3], lo = on ? r[2] : r[1];
    s = V6.make(w, h, g => {
      g.r(1, 1, w - 2, h - 1, face);
      g.hl(2, 1, w - 4, hi);                 // the lit top edge
      g.vl(1, 2, h - 2, hi);                 // the lit left edge
      g.vl(w - 2, 2, h - 2, lo);             // the shaded right edge
      g.hl(1, 0, w - 2, c.ink); g.vl(0, 1, h - 1, c.ink); g.vl(w - 1, 1, h - 1, c.ink);
      g.p(1, 1, c.ink); g.p(w - 2, 1, c.ink);  // corners cut in two steps
      if (!on) g.hl(1, h - 1, w - 2, lo);    // an unchosen tab tucks under the page
    });
    TABS.set(id, s);
    return s;
  }

  /* ---------------------------------------------------------- the record */
  const D = () => V6.data;
  /* periods, derived from the data: the ongoing entries; each year from the
     year he came to Groton (regions: groton.from) on, newest first; and the
     rest. Rows keep the record's own order inside a period. */
  let GROUPS = null;
  function groups() {
    if (GROUPS) return GROUPS;
    const data = D(), g = data.regions.find(r => r.key === 'groton'), since = g ? g.from : 2025;
    const years = Array.from(new Set(data.entries.filter(e => e.y1 !== 'now' && e.y0 >= since).map(e => Math.floor(e.y0)))).sort((a, b) => b - a);
    GROUPS = [{ key: 'now', name: 'Now', test: e => e.y1 === 'now' }]
      .concat(years.map(y => ({ key: 'y' + y, name: String(y), test: e => e.y1 !== 'now' && Math.floor(e.y0) === y })))
      .concat([{ key: 'before', name: 'Before Groton', test: e => e.y1 !== 'now' && e.y0 < since }]);
    return GROUPS;
  }
  /* the whole record in reading order: [{ g, e }] */
  let ORDER = null;
  function order() {
    if (ORDER) return ORDER;
    ORDER = [];
    for (const gp of groups()) for (const e of D().entries) if (gp.test(e)) ORDER.push({ g: gp, e });
    return ORDER;
  }

  /* --------------------------------------------------------- the scene */
  V6.scene('logbook', {
    kind: 'archive',
    title: 'The logbook',
    create(ctx) {
      const layer = ctx.layer;
      layer.classList.add('lb');
      let W = V6.stage.W, H = V6.stage.H;
      let L = null;                 // geometry
      let PG = null;                // pages for the current filter
      let filter = null, spread = 0, hover = null, lastEntry = null, cardEntry = null;
      let bg = null, bgKey = '';
      let turn = null;              // { dir, age, from, to, mode, f, set, shared, shape }: a page turning
      let hold = null;              // checking aid: a turn held at a moment (ms)
      const resume = { at: null, filter: undefined };   // where the book was left open
      const EMBER = 7;              // the ember's seed
      const pencil = { x: 0, y: 0, tx: 0, ty: 0, side: 1, on: false };
      const T_ = () => V6.stage.T, PX = () => V6.stage.px, DPR = () => V6.stage.dpr || 1;
      const dev = v => Math.round(v * DPR()) / DPR();    // a CSS length on whole device pixels
      const motes = V6.fx && V6.fx.motes ? V6.fx.motes({ seed: 23, count: K.motes, area: () => (L ? L.moteArea : { x: 0, y: 0, w: 1, h: 1 }), inside: (x, y) => !L || insideLight(x, y) }) : null;

      /* ---------------------------------------------------- the HTML */
      const el = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; (parent || layer).appendChild(e); return e; };
      const HOT_KEYS = [];          // every V6.hot.track key this scene uses
      const track = (b, key) => { HOT_KEYS.push(key); return V6.hot.track(b, key, { visit: false }); };
      const title = el('h2', 'sr-only'); title.textContent = 'Logbook';
      // the tabs: All and the five topics
      const tabWrap = el('div', 'lb-tabs'); tabWrap.setAttribute('role', 'group'); tabWrap.setAttribute('aria-label', 'Topics');
      const tabs = [{ key: 'all', name: 'All' }].concat(D().topics.map(t => ({ key: t.key, name: t.name })));
      tabs.forEach(tb => {
        const b = V6.ui.hotspot(tabWrap, {
          x: 0, y: 0, w: 8, h: 8, label: tb.name, plate: 'none', className: 'lb-tab',
          onActivate: () => choose(tb.key === 'all' ? null : tb.key)
        });
        b.setAttribute('aria-pressed', 'false');
        const s = el('span', 'lb-tl', b); s.textContent = tb.name; s.setAttribute('aria-hidden', 'true');
        tb.el = b; tb.label = s;
        track(b, 'lb-tab-' + tb.key);
      });
      // the rows and the period headings, in reading order (the DOM order is the tab order)
      const heads = {}, rows = [];
      let lastGroup = null;
      for (const it of order()) {
        if (it.g !== lastGroup) {
          lastGroup = it.g;
          const h = el('h3', 'lb-head at'); h.textContent = it.g.name; h.hidden = true;
          heads[it.g.key] = h;
        }
        const e = it.e;
        const b = V6.ui.hotspot(layer, {
          x: 0, y: 0, w: 8, h: 8, label: e.t + ', ' + e.when, plate: 'none', className: 'lb-row',
          onEnter: () => enter(e.i), onLeave: () => leave(e.i),
          onActivate: () => openCard(e.i)
        });
        b.hidden = true;
        b.dataset.entry = e.i;
        const ic = el('img', 'lb-ic', b); ic.alt = ''; ic.decoding = 'async';
        b._ic = ic; b._lines = []; b._when = el('span', 'lb-w', b); b._when.textContent = e.when;
        b._when.setAttribute('aria-hidden', 'true');
        if (e.note) {
          const n = el('span', 'sr-only', b); n.id = 'lb-note-' + e.i; n.textContent = e.note;
          b.setAttribute('aria-describedby', n.id);
        }
        track(b, 'lb-row-' + e.i);
        rows[e.i] = b;
      }
      // his own line about a topic (V6.data.topics[].line, the sentence the
      // topic panel opens with), written on the facing page that the topic's
      // rows leave blank: the topic's name, then the line, on the rules
      const quote = el('p', 'lb-quote at'); quote.hidden = true;
      const quoteSr = el('span', 'sr-only', quote);
      const quoteName = el('span', 'lb-q lb-q-name', quote); quoteName.setAttribute('aria-hidden', 'true');
      const quoteLines = [];
      // turning the page
      const prev = V6.ui.hotspot(layer, { x: 0, y: 0, w: 8, h: 8, label: 'Previous', plate: 'none', className: 'lb-pn lb-prev', onActivate: () => go(-1) });
      const next = V6.ui.hotspot(layer, { x: 0, y: 0, w: 8, h: 8, label: 'Next', plate: 'none', className: 'lb-pn lb-next', onActivate: () => go(1) });
      [prev, next].forEach((b, k) => {
        const s = el('span', 'lb-pl', b); s.textContent = k ? 'Next' : 'Previous'; s.setAttribute('aria-hidden', 'true'); b._label = s;
        track(b, k ? 'lb-next' : 'lb-prev');
      });
      // page numbers, and the slip that shows a note
      const nums = [el('span', 'lb-num at'), el('span', 'lb-num at')];
      nums.forEach(n => { n.setAttribute('aria-hidden', 'true'); n.hidden = true; });
      const slip = el('div', 'lb-slip at'); slip.setAttribute('aria-hidden', 'true'); slip.hidden = true;
      const slipTopic = el('span', 'lb-slip-t', slip), slipNote = el('span', 'lb-slip-n', slip);
      // the slip never takes the pointer, so the rows it lies on can still be
      // pointed at and pressed; Esc puts it away. A finger gets none: a tap
      // opens the card, and coming back it would only hide the next rows
      let touch = false;
      layer.addEventListener('pointerover', ev => { touch = ev.pointerType === 'touch'; }, true);

      /* ---------------------------------------------------- geometry
         Every length is whole art pixels. One text line is Lp art px: the
         smallest whole number of art pixels that holds Crease's 12-font-pixel
         line, so the HTML rows sit on the rules drawn on the canvas. */
      function measure() {
        const T = T_(), px = PX(), s = V6.ui.safe ? V6.ui.safe() : { top: 0, bottom: 0, right: 0 };
        // a line: Crease's 12 font px and 1 of air, rounded up to whole art pixels
        const Lp = Math.ceil((13 * T) / px - 1e-6);
        const top = s.top + 2, right = W - (s.right || 0);
        // the HUD comes first; if it leaves too little height (a short window with
        // the variations open), the book runs on under the variations window
        let bot = H - s.bottom - 2;
        if (bot - top < 72) bot = H - 4;
        const fw = n => (n * T) / px;                           // font px -> art px
        const tabH = Math.max(Lp + 2, Math.ceil(fw(12) + 3));
        // one page or two: two when a page still holds about 24 characters
        const minPage = Math.ceil(fw(24 * 6 + 22)) + 18;
        const two = (right - 6 - 22) >= 2 * minPage + 14 && W >= 260;
        const lantern = { w: 15, h: 26 };
        let bx0, bx1;
        const g = {
          Lp, T, px, two, top, bot, right, tabH, lantern,
          mt: 3, mb: Lp + 4, mo: 8, mi: 7,                       // page margins: top, bottom, outer (pencil side), inner
          textOff: 22                                            // the icon (18) and its gap (4), font px
        };
        // the widest page worth having: K.maxChars characters
        const maxText = Math.ceil(fw(K.maxChars * 6 + 22));
        if (two) {
          bx0 = 3 + lantern.w + 3; bx1 = right - 3;
          let pw = Math.floor((bx1 - bx0 - 12 - 3) / 2);
          pw = Math.min(pw, maxText + g.mo + g.mi);
          const bw = 2 * pw + 3 + 12;
          const free = (bx1 - bx0) - bw;
          bx0 += Math.floor(free / 2); bx1 = bx0 + bw;
          g.pw = pw; g.gut = 3;
        } else {
          // one page: the cover's outline and band, the page block's edge, both sides
          bx0 = 2; bx1 = right - 2;
          let pw = bx1 - bx0 - 12;
          pw = Math.min(pw, maxText + g.mo + g.mi);
          const bw = pw + 12;
          bx0 = Math.floor((right - bw) / 2); bx1 = bx0 + bw;
          g.pw = pw; g.gut = 0;
        }
        g.bx = bx0; g.bw = bx1 - bx0;
        // the lantern stands on the desk at the upper left of the book
        g.lx = g.two ? Math.max(2, g.bx - lantern.w - 3) : 3;
        g.ly = top;
        // the tabs run along the head of the book from its first line of
        // writing (on one page, from beside the lantern); those that do not
        // fit stand in a row behind, at the right, like staggered dividers
        const tx0 = g.bx + 6 + g.mo + 2;
        g.tabX0 = two ? tx0 - 2 : Math.max(tx0 - 2, g.lx + lantern.w + 3);
        g.tabX1 = g.bx + g.bw - 4;
        g.tabW = tabs.map(tb => Math.ceil((V6.font.measure(tb.name) * T + 8 * T) / px) + 2);
        let fit = 0, xx = g.tabX0;
        while (fit < tabs.length && xx + g.tabW[fit] <= g.tabX1) { xx += g.tabW[fit] + 1; fit++; }
        g.tabFront = Math.max(1, fit);
        g.tabRows = g.tabFront < tabs.length ? 2 : 1;
        const tabsH = tabH + (g.tabRows > 1 ? tabH - 1 : 0);   // the chosen tab in front stands 2 px higher: never over the names behind it
        // vertically: the tabs, the book, its front edge, its shadow
        let by = top + tabsH - 1;
        if (!two) by = Math.max(by, top + lantern.h + 2);    // on one page the lantern stands above the book
        g.by = by;
        const bh = Math.max(60, bot - by - 2);
        g.bh = bh;
        g.ph = bh - 10; g.py = by + 4;
        // pages
        const pages = [];
        const nPages = two ? 2 : 1;
        for (let k = 0; k < nPages; k++) {
          const x = g.bx + 6 + (two && k === 1 ? g.pw + g.gut : 0);
          const outerLeft = !two || k === 0;
          const p = { k, x, y: g.py, w: g.pw, h: g.ph, side: outerLeft ? -1 : 1 };
          // margins: the pencil lies in the outer margin; the margin rule sits left of the text
          const ml = outerLeft ? g.mo : g.mi, mr = outerLeft ? g.mi : g.mo;
          p.tx = x + ml + 2; p.tw = g.pw - ml - mr - 2;
          p.ty = g.py + g.mt;
          p.lines = Math.max(4, Math.floor((g.ph - g.mt - g.mb) / Lp));
          p.foot = g.py + g.ph - g.mb + 2;                      // the line of Previous, Next and the page number
          pages.push(p);
        }
        g.pages = pages;
        g.wrapW = Math.floor((pages[0].tw * px) / T) - g.textOff; // font px for a title line
        // the light: the pool is centred on the lantern's foot
        g.glowX = g.lx + 7; g.glowY = g.ly + lantern.h - 2;
        // by day a window's light lies on the desk from the upper left; at dusk
        // the low sun draws it long (light from the upper left on everything)
        g.beam = { x: g.lx - 30, y: g.ly - 6, w: 78, h: 46, slant: 2 };
        g.moteArea = moteArea(g);
        // the tabs along the head of the book, from the first page's text column
        layTabs(g);
        return g;
      }
      function layTabs(g) {
        const T = g.T, front = g.tabFront, yF = g.py - g.tabH;
        let x = g.tabX0;
        tabs.forEach((tb, k) => {
          tb.w = g.tabW[k]; tb.h = g.tabH; tb.dy = null;   // the label's offset is set again at the new scale
          tb.lw = V6.font.measure(tb.name) * T;                 // CSS px of the label
          tb.back = k >= front;
          if (!tb.back) { tb.x = x; tb.y = yF; tb.reach = 0; x += tb.w + 1; }
        });
        // the row behind, right-aligned: taller, so it reaches down to the page
        // where the front row leaves a gap
        const rest = tabs.filter(tb => tb.back);
        let bx = g.tabX1 - rest.reduce((a, tb) => a + tb.w + 1, -1);
        for (const tb of rest) { tb.x = bx; tb.y = yF - (g.tabH - 1); tb.reach = g.tabH - 1; bx += tb.w + 1; }
      }
      function moteArea(g) {
        return V6.sky === 'day' ? { x: g.beam.x, y: g.beam.y, w: g.beam.w + 24, h: g.beam.h }
          : { x: g.lx - 12, y: g.ly - 4, w: 15 + 24, h: 26 + 6 };
      }
      // the motes show only in the light: around the lantern's globe, or by
      // day in the window's light, and only over the desk (03 T24)
      function insideLight(x, y) {
        if (x >= L.bx - 1 && y >= L.by - L.tabH - 3) return false;
        if (V6.sky === 'day') { const b = L.beam; return y >= b.y && y < b.y + b.h && x >= b.x + ((y - b.y) >> 1) && x < b.x + ((y - b.y) >> 1) + b.w; }
        const dx = (x - (L.lx + 7)) / 17, dy = (y - (L.ly + 13)) / 15;
        return dx * dx + dy * dy < 1;
      }

      /* ------------------------------------------------ pagination
         Items flow down a page, then onto the next: a heading takes two
         lines and stays with the entry under it; an entry takes its title's
         lines and one for when, and never splits; a blank line comes before
         a heading that is not at the top of a page. */
      function paginate() {
        const list = order().filter(it => !filter || it.e.d === filter);
        const per = L.pages[0].lines, out = [];
        let page = null, used = 0, lastG = null;
        const newPage = () => { page = { items: [], used: 0 }; out.push(page); used = 0; };
        newPage();
        for (let k = 0; k < list.length; k++) {
          const it = list[k], lines = V6.font.wrap(it.e.t, L.wrapW);
          const n = lines.length + 1;
          if (it.g !== lastG) {
            const gap = used ? 1 : 0;
            if (used + gap + 2 + n > per && used) newPage();
            if (used) used += 1;
            page.items.push({ kind: 'h', g: it.g, line: used, lines: 2 });
            used += 2; lastG = it.g;
          } else if (used + n > per) {
            newPage();
          }
          page.items.push({ kind: 'e', e: it.e, line: used, lines: n, title: lines });
          used += n;
          page.used = used;
        }
        // a topic whose rows end on a left page: the facing page carries his own
        // line about the topic rather than standing empty, level with the first
        // row beside it (two pages only; on one page the record simply ends)
        const tp = filter ? D().topic(filter) : null;
        if (tp && tp.line && L.two && out.length % 2 === 1) {
          const text = V6.font.wrap(tp.line, L.wrapW + L.textOff), n = text.length + 1;
          const first = out[out.length - 1].items.find(x => x.kind === 'e');
          const line = Math.max(0, Math.min(first ? first.line : 0, per - n));
          if (n <= per) out.push({ items: [{ kind: 'q', tp, text, line, lines: n }], used: line + n });
        }
        const per2 = L.two ? 2 : 1;
        return { pages: out, list: list.map(it => it.e.i), per: per2, spreads: Math.ceil(out.length / per2) };
      }
      function spreadOf(i) {
        if (!PG) return 0;
        for (let p = 0; p < PG.pages.length; p++) if (PG.pages[p].items.some(it => it.kind === 'e' && it.e.i === i)) return Math.floor(p / PG.per);
        return -1;
      }
      const shown = () => (PG ? PG.pages.slice(spread * PG.per, spread * PG.per + PG.per) : []);

      /* ------------------------------------------------ placing the HTML */
      // offsets inside a line, on whole device pixels: the text sits on its
      // rule (its baseline on the line's bottom pixel row), a heading on the
      // second of its two lines, an icon centred on the first two
      function offsets() {
        const T = L.T, px = L.px, Lp = L.Lp;
        return { off: dev((Lp - 1) * px - 9 * T), offH: dev((2 * Lp - 1) * px - 18 * T), icon: dev((2 * Lp * px - 18 * T) / 2) };
      }
      /* put a spread's rows and headings on its pages; set maps each element
         to its page, a tag (old or new, during a turn) and its x span */
      function placeSpread(pages, set, tag, skip) {
        const T = L.T, px = L.px, Lp = L.Lp, O = offsets();
        const k2 = Math.max(1, Math.round(T * DPR()));
        pages.forEach((pg, k) => {
          const p = L.pages[k];
          if (!pg || !p) return;
          for (const it of pg.items) {
            if (skip && skip.has(it)) continue;
            const y = p.ty + it.line * Lp;
            it.y = y; it.page = k;
            let el;
            if (it.kind === 'h') {
              el = heads[it.g.key];
              V6.place(el, p.tx, y, p.tw, 2 * Lp);
              el.style.setProperty('--off', O.offH + 'px');
            } else if (it.kind === 'q') {
              el = quote;
              V6.place(el, p.tx, y, p.tw, it.lines * Lp);
              el.style.setProperty('--qc', V6.PAL.topic[it.tp.key][0]);
              quoteSr.textContent = it.tp.line;
              quoteName.textContent = it.tp.name;
              quoteName.style.top = O.off + 'px';
              while (quoteLines.length < it.text.length) {
                const sp = document.createElement('span'); sp.className = 'lb-q'; sp.setAttribute('aria-hidden', 'true');
                quote.appendChild(sp); quoteLines.push(sp);
              }
              quoteLines.forEach((sp, j) => {
                if (j < it.text.length) { sp.hidden = false; sp.textContent = it.text[j]; sp.style.top = dev((j + 1) * Lp * px + O.off) + 'px'; }
                else sp.hidden = true;
              });
            } else {
              el = rows[it.e.i];
              V6.ui.move(el, p.tx, y, p.tw, it.lines * Lp);
              // the title's lines, one span each, so the browser never re-wraps them
              while (el._lines.length < it.title.length) {
                const sp = document.createElement('span'); sp.className = 'lb-t'; sp.setAttribute('aria-hidden', 'true');
                el.insertBefore(sp, el._when); el._lines.push(sp);
              }
              el._lines.forEach((sp, j) => {
                if (j < it.title.length) { sp.hidden = false; sp.textContent = it.title[j]; sp.style.top = dev(j * Lp * px + O.off) + 'px'; }
                else sp.hidden = true;
              });
              el._when.style.top = dev(it.title.length * Lp * px + O.off) + 'px';
              el._ic.style.top = O.icon + 'px';
              if (el._icK !== k2) { el._icK = k2; el._ic.src = V6.icons.url(it.e.icon, k2); }
            }
            el.hidden = false;
            set.set(el, { page: k, tag, x0: p.tx, x1: p.tx + p.tw });
          }
        });
      }
      function keepOnly(set) {
        for (const k in heads) if (!set.has(heads[k])) heads[k].hidden = true;
        rows.forEach(b => { if (b && !set.has(b)) b.hidden = true; });
        if (!set.has(quote)) quote.hidden = true;
      }
      const elOf = it => (it.kind === 'h' ? heads[it.g.key] : it.kind === 'q' ? quote : rows[it.e.i]);
      function unclip(set) { for (const el of set.keys()) { el.style.clipPath = ''; el.style.visibility = ''; } }
      function place() {
        if (!L || !PG) return;
        const set = new Map();
        placeSpread(shown(), set, 'new');
        keepOnly(set); unclip(set);
        placeChrome();
        if (hover !== null && !rowShown(hover)) hideSlip();
      }
      /* page numbers, Previous and Next, the tabs */
      function placeChrome() {
        const T = L.T, px = L.px, Lp = L.Lp, O = offsets();
        const many = PG.spreads > 1;
        L.pages.forEach((p, k) => {
          const n = nums[k], idx = spread * PG.per + k;
          if (idx < PG.pages.length && many) {
            n.textContent = String(idx + 1);
            const w = Math.ceil((V6.font.measure(n.textContent) * T) / px) + 2;
            V6.place(n, p.x + Math.floor((p.w - w) / 2), p.foot, w, Lp);
            n.style.setProperty('--off', O.off + 'px');
            n.hidden = false;
          } else n.hidden = true;
        });
        const first = L.pages[0], last = L.pages[L.pages.length - 1];
        const lw = str => Math.ceil((V6.font.measure(str) * T) / px) + 4;
        prev.hidden = next.hidden = !many;
        if (many) {
          const wp = lw('Previous'), wn = lw('Next');
          V6.ui.move(prev, first.tx - 2, first.foot, wp, Lp);
          V6.ui.move(next, last.tx + last.tw - wn + 2, last.foot, wn, Lp);
          [prev, next].forEach(b => { b._label.style.top = O.off + 'px'; });
          prev.setAttribute('aria-disabled', String(spread <= 0));
          next.setAttribute('aria-disabled', String(spread >= PG.spreads - 1));
        }
        const sel = filter || 'all';
        for (const tb of tabs) {
          const on = tb.key === sel, lift = on ? 2 : 0;
          V6.ui.move(tb.el, tb.x, tb.y - lift, tb.w, tb.h + lift);
          tb.el.setAttribute('aria-pressed', String(on));
          tb.label.style.left = dev((tb.w * px - tb.lw) / 2) + 'px';
          // centred on the part above the page (the lowest rows lie over the cover)
          tb.label.style.top = dev(((tb.h - 2) * px - 12 * T) / 2 + px) + 'px';
        }
      }
      function rowShown(i) { const b = rows[i]; return !!(b && !b.hidden); }
      function rowItem(i) {
        for (const pg of shown()) for (const it of pg.items) if (it.kind === 'e' && it.e.i === i) return it;
        return null;
      }

      /* ------------------------------------------------ layout */
      function layout(keepEntry) {
        W = V6.stage.W; H = V6.stage.H;
        const anchor = keepEntry !== undefined ? keepEntry : firstShown();
        L = measure();
        PG = paginate();
        spread = 0;
        if (anchor !== null && anchor !== undefined) { const s = spreadOf(anchor); if (s >= 0) spread = s; }
        spread = V6.clamp(spread, 0, PG.spreads - 1);
        bgKey = '';
        place();
        settlePencil(true);
        if (motes) motes.resize(W, H);
      }
      function firstShown() {
        const pg = shown()[0];
        if (!pg) return null;
        const it = pg.items.find(x => x.kind === 'e');
        return it ? it.e.i : null;
      }

      /* ------------------------------------------------ the pencil */
      function pencilTarget(i) {
        const it = i !== null && i !== undefined ? rowItem(i) : null;
        const target = it || (shown()[0] && shown()[0].items.find(x => x.kind === 'e'));
        if (!target || !L) return null;
        const p = L.pages[target.page || 0], y = p.ty + target.line * L.Lp;
        const mid = y + L.Lp - 1 - Math.round((3 * L.T) / L.px);
        return p.side < 0 ? { x: p.tx - 4, y: mid, side: 1 } : { x: p.tx + p.tw + 3, y: mid, side: -1 };
      }
      function settlePencil(snap) {
        const tg = pencilTarget(hover !== null ? hover : lastEntry);
        if (!tg) { pencil.on = false; return; }
        pencil.tx = tg.x; pencil.ty = tg.y; pencil.on = true;
        if (snap || !V6.motion) { pencil.x = tg.x; pencil.y = tg.y; pencil.side = tg.side; }
      }

      /* ------------------------------------------------ the slip
         The note, on a slip of paper laid over the facing page (on one page,
         under or over the row): it covers whole lines of that page, so no row
         shows half its words beside it, and a tail points at the row. */
      function showSlip(i) {
        const e = D().entries[i];
        if (!e || !e.note || !L || turn) { hideSlip(); return; }
        const it = rowItem(i);
        if (!it) { hideSlip(); return; }
        if (touch && !rows[i].matches(':focus-visible')) { hideSlip(); return; }
        const tp = D().topic(e.d), px = L.px, Lp = L.Lp, ramp = V6.PAL.topic[e.d];
        slipTopic.textContent = tp ? tp.name : '';
        slipNote.textContent = e.note;
        slip.style.setProperty('--sc', ramp[3]);
        slip.style.setProperty('--sd', ramp[0]);
        slip.style.setProperty('--sl', ramp[2]);
        const p = L.pages[it.page], q = L.two ? L.pages[1 - it.page] : p;
        const x = q.tx - 1, w = q.tw + 2;
        V6.place(slip, x, 0, w);
        slip.className = 'lb-slip at';
        slip.style.height = '';
        slipNote.classList.remove('is-cut');
        slip.hidden = false;
        const full = slip.getBoundingClientRect().height, h = Math.ceil(full / px);
        const lines = Math.ceil((h + 1) / Lp);            // whole lines of the page it lies on
        const top = n => q.ty + n * Lp;                   // just under the rule above line n, which carries the feet of the writing there
        // what the facing page has written on each line: the slip starts and
        // ends between entries there, so it never hides half of one
        const sp = shown(), qi = L.pages.indexOf(q), owner = new Int16Array(q.lines + 1).fill(-1);
        const pgq = sp[qi];
        if (pgq) pgq.items.forEach((itm, k) => { for (let j = itm.line; j < itm.line + itm.lines && j < q.lines; j++) owner[j] = k; });
        const startOf = n => { while (n > 0 && owner[n] >= 0 && owner[n - 1] === owner[n]) n--; return n; };
        const endOf = n => { while (n < q.lines && owner[n] >= 0 && owner[n - 1] === owner[n]) n++; return n; };
        let n, m, side;
        if (L.two) {
          n = startOf(Math.max(0, Math.min(it.line, q.lines - lines)));
          m = Math.min(q.lines, endOf(Math.min(q.lines, n + lines)));
          side = it.page === 0 ? 'l' : 'r';                 // the tail points back at the row
        } else if (it.line + it.lines + lines <= q.lines || (it.line < lines && it.line < q.lines - it.line - it.lines)) {   // or neither has room for all of it, and there is more under
          n = it.line + it.lines; m = Math.min(q.lines, endOf(n + lines)); side = 'u';   // under the row
        } else {
          m = it.line; n = startOf(Math.max(0, m - lines)); side = 'd';                 // over it
        }
        slip.style.height = ((m - n) * Lp - 1) * px + 'px';
        /* a note longer than the room on a low page (a phone on its side) ends on a
           whole line with an ellipsis, the entry's page has all of it; with room for
           less than two lines of it there is no slip */
        const over = full - ((m - n) * Lp - 1) * px;
        if (over > 0.5) {
          const fits = Math.floor((slipNote.offsetHeight - over) / (parseFloat(getComputedStyle(slipNote).lineHeight) || 24) + 0.01);
          if (fits < 2) { hideSlip(); return; }
          slipNote.style.setProperty('--lines', fits);
          slipNote.classList.add('is-cut');
        }
        const y = top(n);
        V6.place(slip, x, y, w);
        slip.classList.add('lb-slip--' + side);
        // the tail meets the row's first line (or its icon, above and below)
        if (side === 'l' || side === 'r') slip.style.setProperty('--tail', dev(Math.max(2, (it.y + Math.floor(Lp / 2) - y)) * px - 1.5 * L.T) + 'px');
        else slip.style.setProperty('--tail', dev((p.tx + 4 - x) * px) + 'px');
        if (V6.motion) { slip.classList.remove('pop'); void slip.offsetWidth; slip.classList.add('pop'); }
      }
      function hideSlip() { slip.hidden = true; }

      /* ------------------------------------------------ interaction */
      function enter(i) {
        hover = i; lastEntry = i;
        settlePencil(false);
        showSlip(i);
      }
      function leave(i) {
        if (hover !== i) return;
        hover = null;
        hideSlip();
      }
      function openCard(i) {
        lastEntry = i;
        if (V6.motion) V6.hot.burst(pencil.x, pencil.y, { kind: 'sparkle', col: V6.PAL.topic[D().entries[i].d][2] });
        V6.ui.card.open(i, { list: PG ? PG.list.slice() : undefined });
      }
      function choose(key) {
        if (key === filter) return;
        V6.go({ topic: key });
      }
      /* turn d spreads (+1 Next, -1 Previous); from a button, focus stays on it */
      function go(d) {
        if (!PG) return false;
        const to = V6.clamp(spread + d, 0, PG.spreads - 1);
        if (to === spread) return false;
        startTurn(to, d, null);
        const a = to * PG.per + 1, b = Math.min(PG.pages.length, a + PG.per - 1);
        V6.ui.say((b > a ? 'Pages ' + a + ' and ' + b : 'Page ' + a) + ' of ' + PG.pages.length);
        return true;
      }
      /* start a page turn to spread `to`. mode 'flip' (Previous, Next): the
         rows of both spreads stay as HTML, clipped where the leaf covers them.
         mode 'swap' (a new tab): the old rows are written on the canvas instead,
         since the two spreads can share rows. */
      function startTurn(to, dir, oldPages, mode) {
        const from = oldPages || shown();
        finishTurn();
        spread = to;
        hover = null; hideSlip();
        if (!V6.motion) { place(); settlePencil(true); return; }
        turn = { dir: dir >= 0 ? 1 : -1, age: 0, from, to: shown(), mode: mode || 'flip', f: -1, set: new Map(), shared: new Set() };
        placeSpread(turn.to, turn.set, 'new');
        // a row on both spreads (a new tab can keep some) stays on its new
        // page; on the old one the canvas writes it
        for (const pg of from) if (pg) for (const it of pg.items) { if (turn.set.has(elOf(it))) turn.shared.add(it); }
        placeSpread(from, turn.set, 'old', turn.shared);
        keepOnly(turn.set);
        placeChrome();
        layer.classList.add('lb-turning');
        clipTurn(0);
      }
      function finishTurn() {
        if (!turn) return;
        const set = turn.set;
        turn = null;
        layer.classList.remove('lb-turning');
        unclip(set);
        place();
        settlePencil(false);
        if (hover !== null && rowShown(hover)) showSlip(hover);
      }
      /* where each content shows in turn frame f, and where the leaf is.
         Forward on two pages: the right leaf lifts (0), stands over the fold
         (1), falls onto the left page (2); backward the other way round. On
         one page the leaf lifts off to the left, or comes back from it. */
      function turnShape(f) {
        const P = L.pages, fwd = turn.dir > 0, full = p => [p.x, p.x + p.w];
        if (L.two) {
          const p0 = P[0], p1 = P[1], lw0 = Math.round(p0.w * 0.62), lw1 = Math.round(p1.w * 0.62), sx = p1.x - L.gut;
          if (fwd) {
            if (f === 0) return { vis: [{ old: full(p0) }, { new: [p1.x + lw1, p1.x + p1.w] }], leaf: { x: p1.x, w: lw1, hinge: 'l', face: turn.from[1], k: 1 } };
            if (f === 1) return { vis: [{ old: full(p0) }, { new: [sx + 4, p1.x + p1.w] }], leaf: { upright: true, x: sx } };
            return { vis: [{ old: [p0.x, p0.x + p0.w - lw0] }, { new: full(p1) }], leaf: { x: p0.x + p0.w - lw0, w: lw0, hinge: 'r', face: turn.to[0], k: 0 } };
          }
          if (f === 0) return { vis: [{ new: [p0.x, p0.x + p0.w - lw0] }, { old: full(p1) }], leaf: { x: p0.x + p0.w - lw0, w: lw0, hinge: 'r', face: turn.from[0], k: 0 } };
          if (f === 1) return { vis: [{ new: [p0.x, sx - 1] }, { old: full(p1) }], leaf: { upright: true, x: sx } };
          return { vis: [{ new: full(p0) }, { old: [p1.x + lw1, p1.x + p1.w] }], leaf: { x: p1.x, w: lw1, hinge: 'l', face: turn.to[1], k: 1 } };
        }
        const p0 = P[0], lw = Math.round(p0.w * 0.62);
        if (fwd) {
          if (f === 0) return { vis: [{ new: [p0.x + lw, p0.x + p0.w] }], leaf: { x: p0.x, w: lw, hinge: 'l', face: turn.from[0], k: 0 } };
          if (f === 1) return { vis: [{ new: [p0.x + 3, p0.x + p0.w] }], leaf: { upright: true, x: p0.x - 1 } };
          return { vis: [{ new: full(p0) }], leaf: null };
        }
        if (f === 0) return { vis: [{ old: [p0.x + 3, p0.x + p0.w] }], leaf: { upright: true, x: p0.x - 1 } };
        if (f === 1) return { vis: [{ old: [p0.x + lw, p0.x + p0.w] }], leaf: { x: p0.x, w: lw, hinge: 'l', face: turn.to[0], k: 0 } };
        return { vis: [{ old: [p0.x + p0.w - 4, p0.x + p0.w] }], leaf: { x: p0.x, w: p0.w - 4, hinge: 'l', face: turn.to[0], k: 0 } };
      }
      /* clip the HTML to what the leaf leaves uncovered (whole art pixels) */
      function clipTurn(f) {
        if (!turn || turn.f === f) return;
        turn.f = f;
        turn.shape = turnShape(f);
        const px = L.px;
        for (const [el, m] of turn.set) {
          const v = turn.shape.vis[m.page], span = v && v[m.tag];
          // a new row under the leaf is clipped away whole, not hidden: it can hold the focus already
          if (!span || span[1] <= m.x0 || span[0] >= m.x1) {
            const isNew = m.tag === 'new';
            el.style.visibility = isNew ? '' : 'hidden'; el.style.clipPath = isNew ? 'inset(100%)' : '';
            continue;
          }
          el.style.visibility = '';
          const l = Math.max(0, span[0] - m.x0) * px, r = Math.max(0, m.x1 - span[1]) * px;
          el.style.clipPath = l || r ? 'polygon(' + l + 'px -12px, calc(100% - ' + r + 'px) -12px, calc(100% - ' + r + 'px) calc(100% + 12px), ' + l + 'px calc(100% + 12px))' : '';
        }
      }
      function visibleRows() {
        const out = [];
        for (const pg of shown()) for (const it of pg.items) if (it.kind === 'e') out.push(rows[it.e.i]);
        return out;
      }
      const firstRowEl = () => visibleRows()[0] || null;
      const lastRowEl = () => { const v = visibleRows(); return v[v.length - 1] || null; };

      /* ------------------------------------------------ the background
         The desk and the book, drawn once per size, sky and safe area. */
      function build() {
        const c = cols(), sky = V6.sky;
        const key = [W, H, sky, L.bx, L.by, L.bw, L.bh, L.two].join(',');
        if (key === bgKey && bg) return;
        bgKey = key;
        bg = new V6.Surface(W, H);
        drawDesk(bg, c, sky);
        if (sky === 'dusk') sunbeam(bg, c, { x: L.lx - 40, y: L.ly + 30, w: 120, h: 30, slant: 1 });
        drawBook(bg, c, sky);
        if (sky === 'day') sunbeam(bg, c, L.beam);
      }
      /* the desk's wood ramp per sky: index into V6.PAL.wood for the planks
         near the light; the far desk is a step darker (night and dusk) */
      function deskTone(sky) { return sky === 'day' ? 3 : sky === 'dusk' ? 2 : 1; }
      function drawDesk(g, c, sky) {
        const wd = c.wood, R = V6.rng(4021), b = deskTone(sky);
        const dk = i => (i > 0 ? wd[i - 1] : c.plum[0]);
        // the light falls off away from the lantern in one more band: planks
        // a step darker beyond it, joined by a 6 px Bayer seam (04 F18, F19)
        const cx = L.glowX, cy = L.glowY, rx = Math.max(150, W * 0.6), ry = rx * 0.55, seam = 6 / rx;
        const tone = (x, y) => {
          if (sky === 'day') return b;
          const dx = (x - cx) / rx, dy = (y - cy) / ry, d = Math.sqrt(dx * dx + dy * dy);
          return d < 1 - seam ? b : d > 1 ? b - 1 : (V6.bay(x, y) < (d - 1 + seam) / seam ? b - 1 : b);
        };
        // planks along the desk, 14 to 19 px deep, each with its seam: a 1 px
        // gap a step darker than the plank on either side
        let y = -Math.floor(R() * 10);
        const planks = [];
        while (y < H) { const ph = 14 + Math.floor(R() * 6); planks.push([y, ph]); y += ph; }
        for (const [py, ph] of planks) {
          for (let j = 0; j < ph; j++) {
            const yy = py + j;
            if (yy < 0 || yy >= H) continue;
            for (let x = 0; x < W; x++) {
              const k = tone(x, yy);
              g.buf[yy * W + x] = j === 0 ? dk(k) : wd[k];
            }
          }
          // grain: long streaks a step darker along the plank, a few lit ones
          // (Candle-lit Study's table: long horizontal grain, no noise)
          const n = Math.round((W * ph) / 190);
          for (let q = 0; q < n; q++) {
            const gy = py + 2 + Math.floor(R() * (ph - 3)), gx = Math.floor(R() * W) - 10, len = 8 + Math.floor(R() * 34);
            const lit = R() < 0.18;
            if (gy < 0 || gy >= H) continue;
            for (let x = Math.max(0, gx); x < Math.min(W, gx + len); x++) {
              const k = tone(x, gy);
              // the streak thins at its ends: every other pixel for 2 px
              if ((x - gx < 2 || gx + len - x <= 2) && (x & 1)) continue;
              g.buf[gy * W + x] = lit ? wd[Math.min(4, k + 1)] : dk(k);
            }
          }
          // a knot now and then: a small dark eye in a ring of grain
          if (R() < 0.45) {
            const kx = Math.floor(R() * W), ky = py + 4 + Math.floor(R() * Math.max(1, ph - 8));
            for (let i = -3; i <= 3; i++) for (let j = -1; j <= 1; j++) {
              const X = kx + i, Y = ky + j;
              if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
              const ring = Math.abs(i) === 3 ? j === 0 : Math.abs(j) === 1 ? Math.abs(i) < 3 : false;
              if (ring) g.buf[Y * W + X] = dk(tone(X, Y));
            }
            if (ky >= 0 && ky < H) { g.r(kx - 1, ky, 3, 1, dk(Math.max(0, tone(kx, ky) - 1))); }
          }
          // a butt joint every 150 to 300 px
          let jx = Math.floor(R() * 200);
          while (jx < W) {
            for (let j = 1; j < ph; j++) { const yy = py + j; if (yy >= 0 && yy < H) g.buf[yy * W + jx] = dk(tone(jx, yy)); }
            jx += 150 + Math.floor(R() * 150);
          }
        }
      }
      function shade(g, x, y, w, h) {
        const c = cols();
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
          const X = x + i, Y = y + j;
          if (X < 0 || Y < 0 || X >= g.W || Y >= g.H) continue;
          const v = g.buf[Y * g.W + X], d = c.dark[v];
          if (d !== undefined) g.buf[Y * g.W + X] = d;
        }
      }
      function drawBook(g, c, sky) {
        const x0 = L.bx, y0 = L.by, x1 = L.bx + L.bw - 1, y1 = L.by + L.bh - 1;
        const S = c.slate, P = c.plum;
        // its shadow on the desk, down and to the right (light from the upper left)
        shade(g, x0 + 3, y1 + 1, L.bw, 2);
        shade(g, x1 + 1, y0 + 3, 2, L.bh - 2);
        // the cover: ink outline, corners cut; lit top and left, shaded bottom and right
        g.rr(x0, y0, L.bw, L.bh, c.ink);
        g.r(x0 + 1, y0 + 1, L.bw - 2, L.bh - 2, S[2]);
        g.hl(x0 + 2, y0 + 1, L.bw - 4, S[3]);
        g.vl(x0 + 1, y0 + 2, L.bh - 4, S[3]);
        g.vl(x1 - 1, y0 + 2, L.bh - 4, S[1]);
        // the cover's front edge: the board's thickness
        g.hl(x0 + 1, y1 - 2, L.bw - 2, S[2]);
        g.hl(x0 + 1, y1 - 1, L.bw - 2, S[1]);
        // the page block: stacked edges on the outer sides and the front
        const pages = L.pages, px0 = pages[0].x - 2, px1 = pages[pages.length - 1].x + L.pw + 1;
        const fy = L.py + L.ph;                      // first row under the pages
        g.r(px0, L.py, px1 - px0 + 1, L.ph, P[6]);
        for (let x = px0; x <= px1; x++) {
          g.p(x, fy, P[6]); g.p(x, fy + 1, P[5]); g.p(x, fy + 2, P[6]);
        }
        g.hl(px0, fy + 3, px1 - px0 + 1, c.ink);
        g.vl(px0, L.py, L.ph + 3, P[5]); g.vl(px1, L.py, L.ph + 3, P[5]);
        g.vl(px0 - 1, L.py, L.ph + 3, c.ink); g.vl(px1 + 1, L.py, L.ph + 3, c.ink);
        // the pages, their tops and bottoms curving: the corners droop, the gutter dips
        pages.forEach(p => drawPage(g, c, p));
        if (L.two) {
          // the fold
          const gx = pages[1].x - L.gut;
          for (let k = 0; k < L.gut; k++) g.vl(gx + k, L.py, L.ph, k === 1 ? P[4] : P[5]);
          // the front edge dips at the spine
          g.p(gx + 1, fy, S[2]); g.p(gx, fy, P[5]); g.p(gx + 2, fy, P[5]);
          g.p(gx + 1, fy + 1, S[2]);
          // headbands at the top and bottom of the spine
          g.r(gx, L.py - 2, 3, 2, c.flame[1]); g.hl(gx, L.py - 2, 3, c.flame[3]);
          // the ribbon, out of the bottom of the spine and over the edge onto the desk
          g.spr(art().ribbon, gx - 1, fy - 1);
        }
      }
      // one page: paper, the curves of its head and foot, the fold's shading
      function drawPage(g, c, p) {
        const P = c.plum, S = c.slate, w = p.w, h = p.h;
        for (let i = 0; i < w; i++) {
          // u counts from the outer edge, v from the fold
          const u = p.side < 0 ? i : w - 1 - i, v = w - 1 - u;
          const top = u < 2 ? 2 : u < 5 ? 1 : 0, topG = L.two ? (v < 2 ? 2 : v < 6 ? 1 : 0) : 0;
          const dt = Math.max(top, topG);
          const db = Math.max(u < 2 ? 1 : 0, L.two ? (v < 1 ? 2 : v < 4 ? 1 : 0) : 0);
          const x = p.x + i;
          for (let j = 0; j < dt; j++) g.p(x, p.y + j, S[2]);
          let col = c.paper;
          if (u === 0) col = P[6];
          if (L.two) { if (v === 0) col = P[5]; else if (v === 1) col = P[6]; }
          for (let j = dt; j < h - db; j++) g.p(x, p.y + j, col);
          for (let j = h - db; j < h; j++) g.p(x, p.y + j, P[6]);
        }
      }
      // a window's light on the desk: one step brighter on the wood, in two
      // panes split by the mullion and the transom, its edges a 50% checker
      function sunbeam(g, c, b) {
        const lift = {};
        c.wood.forEach((v, i) => { lift[v] = c.wood[Math.min(4, i + 1)]; });
        lift[c.plum[0]] = c.wood[0];
        const mull = Math.floor(b.w * 0.4), tran = Math.floor(b.h * 0.44);
        for (let j = 0; j < b.h; j++) {
          const sx = b.x + Math.floor(j / b.slant);
          for (let i = 0; i < b.w; i++) {
            const x = sx + i, y = b.y + j;
            if (x < 0 || y < 0 || x >= W || y >= H) continue;
            if (i >= mull && i < mull + 3) continue;          // the window's mullion
            if (j >= tran && j < tran + 2) continue;          // and its transom
            const edge = i === 0 || i === b.w - 1 || j === 0 || j === b.h - 1;
            if (edge && ((x + y) & 1)) continue;
            const v = g.buf[y * W + x], to = lift[v];
            if (to !== undefined) g.buf[y * W + x] = to;
          }
        }
      }

      /* ------------------------------------------------ drawing a frame */
      let GLOW = null, GLOW_SKY = '';
      function glowMap() {
        if (GLOW && GLOW_SKY === V6.sky) return GLOW;
        const c = cols(), m = {}, wd = c.wood, S = c.slate;
        const step = (a, i, k) => a[Math.min(a.length - 1, i + k)];
        wd.forEach((v, i) => { m[v] = [step(wd, i, 1), step(wd, i, 2), step(wd, i, 3)]; });
        m[c.plum[0]] = [wd[0], wd[1], wd[2]];
        [1, 2, 3].forEach(i => { m[S[i]] = [S[i + 1], S[i + 2], S[i + 3]]; });
        GLOW = m; GLOW_SKY = V6.sky;
        return m;
      }
      /* the paper's ruling: a dotted rule under every line, none in the middle
         of a heading; the margin rule left of the writing. span limits it to
         part of the page (during a turn, each part shows its own page). */
      function drawRules(g, pg, k, c, span) {
        const p = L.pages[k];
        if (!p) return;
        const skip = new Set();
        if (pg) for (const it of pg.items) if (it.kind === 'h') skip.add(it.line);
        const a = Math.max(p.tx, span ? span[0] : p.tx), b = Math.min(p.tx + p.tw, span ? span[1] : p.tx + p.tw);
        for (let n = 0; n < p.lines; n++) {
          if (skip.has(n)) continue;
          const y = p.ty + (n + 1) * L.Lp - 1;
          for (let x = a + ((a - p.tx) & 1); x < b; x += 2) g.p(x, y, c.paperLo);
        }
        const mx = p.tx - 2;
        if (!span || (mx >= span[0] && mx < span[1])) g.vl(mx, p.ty, p.lines * L.Lp, c.flame[4]);
      }
      function drawBand(g, c) {
        if (hover === null) return;
        const it = rowItem(hover);
        if (!it) return;
        const p = L.pages[it.page], e = it.e, tc = c.topic[e.d];
        const m = {}; m[c.paper] = tc[3]; m[c.paperLo] = tc[2];
        const x = p.tx - 1, y = it.y - 1, w = p.tw + 2, h = it.lines * L.Lp;
        g.remap(x + 1, y, w - 2, 1, m);
        g.remap(x, y + 1, w, h - 2, m);
        g.remap(x + 1, y + h - 1, w - 2, 1, m);
      }
      function drawPencil(g, c) {
        if (!pencil.on) return;
        const A = art(), x = Math.round(pencil.x), y = Math.round(pencil.y), flip = pencil.side < 0;
        // a 1 px shadow down and to the right, a step darker on whatever is under it
        const s = A.pencilMask, ox = x - (flip ? s.W - 1 - s.ax : s.ax) + 1, oy = y - s.ay + 1;
        for (let j = 0; j < s.H; j++) for (let i = 0; i < s.W; i++) {
          if (!s.buf[j * s.W + (flip ? s.W - 1 - i : i)]) continue;
          const X = ox + i, Y = oy + j;
          if (X < 0 || Y < 0 || X >= g.W || Y >= g.H) continue;
          const v = g.buf[Y * g.W + X], d = c.dark[v];
          if (d !== undefined) g.buf[Y * g.W + X] = d;
        }
        g.spr(A.pencil, x, y, { flip });
      }
      function drawTabs(g, t) {
        const sel = filter || 'all';
        for (const back of [true, false]) for (const tb of tabs) {
          if (!!tb.back !== back) continue;
          const on = tb.key === sel, h = tb.h + tb.reach + (on ? 2 : 0), key = 'lb-tab-' + tb.key;
          const s = tabSprite(tb.key, tb.w, h, on);
          V6.hot.object(g, s, tb.x, tb.y - (on ? 2 : 0), t, { key, glint: false });
          // the label moves with the art: up 1 px with the hover lift, down 1 px
          // while pressed (the squash keeps the tab's foot and lowers its top)
          const st = V6.hot.state(key), dy = st.down ? 1 : st.lit ? -1 : 0;
          if (tb.dy !== dy) { tb.dy = dy; tb.label.style.transform = dy ? 'translateY(' + dy * L.px + 'px)' : ''; }
        }
      }
      function drawLantern(g, t, c) {
        const A = art(), lit = V6.sky !== 'day';
        const x = L.lx, y = L.ly;
        // contact shadow under the tank
        shade(g, x + 2, y + 25, 12, 1);
        if (!lit) { g.spr(A.lanternDay, x, y); return; }
        g.spr(A.lantern, x, y);
        const fl = V6.motion ? V6.fx.flicker(t, K.glow.seed) : 0;
        const f = V6.motion ? (fl > 0.5 ? 6 : Math.floor(t * 1000 / K.flame.ms) % 6) : 0;
        g.spr(A.flames[f], x + FLAME_AT[0], y + FLAME_AT[1]);
        // the collar's rim catches the flame: brighter on the bloom (03 T8)
        if (f === 6) g.hl(x + 5, y + 19, 5, c.flame[3]);
        // an ember now and then, out of the hood's vent
        if (V6.motion) {
          const slot = K.ember.slot, k = Math.floor(t / slot), start = k * slot + V6.hash(k, EMBER, 5) * K.ember.spread;
          const a = t - start, rise = K.ember.rise[0] + Math.floor(V6.hash(k, 3, EMBER) * (K.ember.rise[1] - K.ember.rise[0] + 1));
          const st = Math.floor(a * 1000 / K.ember.ms);
          if (a >= 0 && st <= rise) g.p(x + 7 + (st > 2 ? 1 : 0), y + 2 - st, st < rise ? c.flame[3] : c.flame[1]);
        }
      }
      // a page corner lifts while Previous or Next is pointed at
      function drawCorners(g, c) {
        if (!PG || PG.spreads < 2 || turn) return;
        const sp = V6.hot.state('lb-prev'), sn = V6.hot.state('lb-next');
        const corner = (p, left) => {
          const bx = left ? p.x : p.x + p.w - 1, by = p.y + p.h - 1, d = left ? 1 : -1;
          for (let j = 0; j < 5; j++) for (let i = 0; i < 5 - j; i++) {
            // the fold: the lifted corner's back, a step darker, with its edge
            const X = bx + d * i, Y = by - j;
            g.p(X, Y, i + j === 4 ? c.plum[5] : c.plum[6]);
          }
          for (let k = 0; k < 5; k++) g.p(bx + d * k, by - (4 - k), c.plum[4]);
          shade(g, left ? bx : bx - 5, by + 1, 6, 1);
        };
        if (sp.lit && spread > 0) corner(L.pages[0], true);
        if (sn.lit && spread < PG.spreads - 1) corner(L.pages[L.pages.length - 1], false);
      }
      // brackets for keyboard focus (02 T2) on the rows and the turning words
      function drawFocus(g, t) {
        if (turn) return;
        const a = document.activeElement;
        if (!a || !layer.contains(a) || !a.matches(':focus-visible')) return;
        if (a.classList.contains('lb-tab')) return;   // the tabs draw their own (V6.hot.object)
        const x = parseFloat(a.style.getPropertyValue('--x')), y = parseFloat(a.style.getPropertyValue('--y'));
        const w = parseFloat(a.style.getPropertyValue('--w')), h = parseFloat(a.style.getPropertyValue('--h'));
        if (isNaN(x)) return;
        // 1 px wider than the band on either side, so the top corners clear a
        // period heading written on the line above (it starts at the text column)
        V6.hot.brackets(g, x - 2, y - 1, w + 4, h, t, { gap: 1 });
      }

      /* ------------------------------------------------ the page turn
         Three frames of 60 ms (02 notes): the leaf lifts from its outer edge,
         stands over the fold, and falls onto the other side. The text on the
         still parts of the pages stays HTML, clipped at the leaf's edge; the
         leaf's face is written as rows of squiggles, the way .vectorwing's
         study writes a letter (05 R15: 1 px "words" with 1 px gaps). */
      function squiggles(g, pg, p, c, o) {
        // o: { x, w, dy(i), span } draws the page squeezed into [x, x + w) on a
        // lifted leaf (dy: how far each column has risen), or flat within span
        const T = L.T, px = L.px, Lp = L.Lp;
        const sc = o && o.w ? o.w / p.w : 1, ox = o && o.w ? o.x : p.x;
        const X = x => ox + Math.round((x - p.x) * sc);
        const lo = o && o.span ? o.span[0] : -1e9, hi = o && o.span ? o.span[1] : 1e9;
        const put = (x, y, col) => {
          if (x < lo || x >= hi) return;
          g.p(x, y - (o && o.dy ? o.dy(x - ox) : 0), col);
        };
        const dash = (a, b, y, col) => { for (let x = a; x < b; x++) put(x, y, col); };
        // a line of writing: one dash per word, a gap between words
        const write = (str, cx, yy, col) => {
          for (const word of str.split(' ')) {
            const ww = Math.max(1, Math.round((V6.font.measure(word) * T) / px));
            const a = X(cx), b = X(cx + ww);
            dash(a, Math.max(a + 1, b), yy, col);
            cx += ww + Math.max(2, Math.round((5 * T) / px));
          }
        };
        for (const it of pg.items) {
          if (o && o.only && !o.only.has(it)) continue;
          const y = p.ty + it.line * Lp;
          if (it.kind === 'h') {
            const w = Math.round((V6.font.measure(it.g.name) * 2 * T) / px);
            const a = X(p.tx), b = X(p.tx + w);
            dash(a, Math.max(a + 1, b), y + 2 * Lp - 4, c.flame[1]);
            dash(a, Math.max(a + 1, b), y + 2 * Lp - 3, c.flame[1]);
            continue;
          }
          if (it.kind === 'q') {
            [it.tp.name].concat(it.text).forEach((str, j) => write(str, p.tx, y + (j + 1) * Lp - 3, j ? c.plum[4] : c.topic[it.tp.key][1]));
            continue;
          }
          const tc = c.topic[it.e.d], iw = Math.round((18 * T) / px) - 2;
          for (let j = 1; j < Math.min(iw, 2 * Lp - 2); j++) dash(X(p.tx + 1), Math.max(X(p.tx + 1) + 1, X(p.tx + iw)), y + j, tc[2]);
          const lines = it.title.concat([it.e.when]);
          lines.forEach((str, j) => write(str, p.tx + Math.round((22 * T) / px), y + (j + 1) * Lp - 3, j < lines.length - 1 ? c.plum[4] : c.plum[5]));
        }
      }
      /* the still pages under the leaf: their ruling, and (in a swap) the old
         rows written as squiggles */
      function drawTurnStill(g, c) {
        const sh = turn.shape;
        L.pages.forEach((p, k) => {
          const v = sh.vis[k] || NONE;
          if (v.old) {
            drawRules(g, turn.from[k], k, c, v.old);
            if (turn.shared.size && turn.from[k]) squiggles(g, turn.from[k], p, c, { span: v.old, only: turn.shared });
          }
          if (v.new) drawRules(g, turn.to[k], k, c, v.new);
        });
      }
      function drawLeaf(g, c) {
        const lf = turn.shape.leaf;
        if (!lf) return;
        const y0 = L.py, h = L.ph, P = c.plum;
        if (lf.upright) {
          // the leaf stands over the fold: a strip lit on its left, rising above the book
          const x = lf.x, rise = 8;
          shade(g, x + 3, y0 + 1, 3, h);
          g.r(x, y0 - rise, 3, h + rise, c.paper);
          g.vl(x, y0 - rise + 1, h + rise - 2, c.paperHi);
          g.vl(x + 2, y0 - rise + 1, h + rise - 2, P[6]);
          g.box(x - 1, y0 - rise - 1, 5, h + rise + 2, c.ink, true);
          return;
        }
        const w = lf.w, rise = 5, hingeL = lf.hinge === 'l';
        const dy = i => Math.round((rise * (hingeL ? i + 1 : w - i)) / w);
        // its shadow falls down and to the right of where it lies
        shade(g, lf.x + 2, y0 + 2, w, h);
        for (let i = 0; i < w; i++) {
          const x = lf.x + i, d = dy(i), top = y0 - d, bot = y0 + h - 1 - d;
          const free = hingeL ? i === w - 1 : i === 0;
          g.vl(x, top, bot - top + 1, free ? P[5] : c.paperHi);
          g.p(x, top, c.ink); g.p(x, bot, c.ink);
          if (!free) { g.p(x, top + 1, c.paper); g.p(x, bot - 1, P[6]); }
          // the outline climbs where the edge steps
          const dn = i + 1 < w ? dy(i + 1) : d;
          if (dn !== d) { g.p(x, Math.min(top, y0 - dn), c.ink); g.p(x, Math.max(bot, y0 + h - 1 - dn), c.ink); }
        }
        // the free edge's outline
        const fx = hingeL ? lf.x + w : lf.x - 1, fd = hingeL ? dy(w - 1) : dy(0);
        g.vl(fx, y0 - fd, h, c.ink);
        if (lf.face && w > 8) squiggles(g, lf.face, L.pages[lf.k], c, { x: lf.x, w, dy });
      }

      /* ------------------------------------------------ instance */
      const inst = {
        show(view, params, info) {
          const t = params && params.topic ? params.topic : null;
          const entry = params && D().entries[params.entry] ? params.entry : null;   // the sound credits are a page, not a row
          if (info && info.enter) {
            // back in the archive: the book opens where the ribbon was left, if
            // the tab is the same; a card's entry opens at its own page, with the
            // pencil at its row (the shell then opens the card, stepping through
            // the rows in the book's order: inst.cardList)
            filter = t; hover = null; turn = null; layer.classList.remove('lb-turning');
            if (entry !== null) lastEntry = entry;
            layout(entry !== null ? entry : t === resume.filter ? resume.at : null);
            cardEntry = entry;
            return;
          }
          if (t !== filter) {
            // a tab: turn to its rows, forward when the tab lies to the right of the last one
            finishTurn();
            const old = shown(), keys = tabs.map(tb => tb.key);
            const dir = keys.indexOf(t || 'all') >= keys.indexOf(filter || 'all') ? 1 : -1;
            filter = t;
            PG = paginate();
            spread = 0;
            if (V6.motion) startTurn(0, dir, old, 'swap');
            else { place(); settlePencil(true); }
            const tp = t ? D().topic(t) : null;
            V6.ui.say((tp ? tp.name : 'All') + ', ' + PG.list.length + (PG.list.length === 1 ? ' entry' : ' entries'));
          }
          if (entry !== null) {
            lastEntry = entry;
            const s = spreadOf(entry);
            if (s >= 0 && s !== spread) { finishTurn(); spread = s; place(); }
            settlePencil(true);
          } else if (cardEntry !== null && lastEntry !== null && rowShown(lastEntry)) {
            // the card has just closed (Esc, Close, Back): focus goes to the row
            // of the entry it last showed, where the pencil is and the book has
            // turned to, rather than the row that opened it; also when its opener
            // is on another spread now and focus found nowhere to go. It runs
            // after the shell has put focus back on the opener.
            const b = rows[lastEntry];
            requestAnimationFrame(() => {
              const a = document.activeElement;
              const lost = !a || a === document.body || (a.closest && a.closest('.hud'));
              const opener = a && a !== b && a.classList && a.classList.contains('lb-row') && layer.contains(a);
              if (b && !b.hidden && (lost || opener)) b.focus({ preventScroll: true });
            });
          }
          cardEntry = entry;
        },
        /* the rows in the book's order, for a card the route opens (a link,
           Back, Forward): its Previous and Next follow the book (main.js asks) */
        cardList() { return PG ? PG.list.slice() : null; },
        hide() {
          finishTurn();
          resume.at = firstShown(); resume.filter = filter;
          hover = null; hideSlip();
          releaseAll();
          if (V6.hot.particles) V6.hot.particles.clear();
        },
        frame(g, t, dt) {
          if (!L) layout();
          const c = cols();
          build();
          g.buf.set(bg.buf);
          const lit = V6.sky !== 'day';
          if (lit && V6.fx && V6.fx.glow) V6.fx.glow(g, L.glowX, L.glowY, { t, seed: K.glow.seed, r: K.glow.r, squash: K.glow.squash, map: glowMap() });
          if (turn) {
            turn.age = hold !== null ? hold / 1000 : turn.age + dt;
            if (!V6.motion || (hold === null && turn.age >= K.turn.n * K.turn.ms / 1000)) finishTurn();
            else clipTurn(Math.min(K.turn.n - 1, Math.floor(turn.age * 1000 / K.turn.ms)));
          }
          // the pencil glides in whole pixels; it turns over when it crosses the fold
          if (pencil.on) {
            if (V6.motion) {
              pencil.x = V6.approach(pencil.x, pencil.tx, K.glide, dt);
              pencil.y = V6.approach(pencil.y, pencil.ty, K.glide, dt);
              if (Math.abs(pencil.x - pencil.tx) < 0.5) pencil.x = pencil.tx;
              if (Math.abs(pencil.y - pencil.ty) < 0.5) pencil.y = pencil.ty;
            } else { pencil.x = pencil.tx; pencil.y = pencil.ty; }
            pencil.side = L.two && pencil.x >= L.pages[1].x - 2 ? -1 : 1;
          }
          // the lantern stands on the desk: what lies behind its foot is drawn first
          const behind = pencil.on && Math.round(pencil.y) + 2 < L.ly + 24;
          if (behind) drawPencil(g, c);
          drawLantern(g, t, c);
          if (turn) {
            drawTurnStill(g, c);
            if (!behind) drawPencil(g, c);
            drawLeaf(g, c);
          } else {
            const sp = shown();
            L.pages.forEach((p, k) => drawRules(g, sp[k], k, c));   // a blank page is ruled too
            drawBand(g, c);
            if (!behind) drawPencil(g, c);
            drawCorners(g, c);
          }
          drawTabs(g, t);
          if (motes) {
            motes.o.cols = lit ? c.moteLit : c.moteDay;
            motes.update(dt, t).draw(g);
          }
          drawFocus(g, t);
          V6.hot.particles.update(dt);
          V6.hot.particles.draw(g);
        },
        key(ev) {
          if (ev.altKey || ev.ctrlKey || ev.metaKey) return false;
          const k = ev.key;
          if (k === 'Escape' && !slip.hidden) { hideSlip(); return true; }
          if (k === 'ArrowRight' || k === 'PageDown') return keyTurn(1);
          if (k === 'ArrowLeft' || k === 'PageUp') return keyTurn(-1);
          if (k === 'Home' && PG && spread > 0) return carryFocus(() => go(-spread), firstRowEl);
          if (k === 'End' && PG && spread < PG.spreads - 1) return carryFocus(() => go(PG.spreads - 1 - spread), firstRowEl);
          if (k === 'ArrowDown' || k === 'ArrowUp') return keyRow(k === 'ArrowDown' ? 1 : -1);
          return false;
        },
        /* checking aid: hold a page turn at ms milliseconds (null lets it finish) */
        _hold(ms) { hold = ms === null || ms === undefined ? null : ms; },
        resize(w, h) {
          W = w; H = h;
          const keep = hover !== null ? hover : firstShown();
          finishTurn();
          layout(keep);
          hideSlip(); hover = null;
        }
      };
      /* the layer hides under a resting pointer (a key, Back): no pointerleave
         comes, so let go of hover and focus on every hotspot (V6.ui.release),
         and of the hover V6.hot.track keeps for the tabs and the turning words */
      function releaseAll() {
        const all = rows.concat(tabs.map(tb => tb.el), [prev, next]);
        if (V6.ui.release) for (const b of all) if (b) V6.ui.release(b);
        for (const k of HOT_KEYS) { const s = V6.hot.state(k); s.hover = s.focus = s.lit = false; }
      }
      function keyTurn(d) {
        if (!PG) return false;
        return carryFocus(() => go(d), firstRowEl);
      }
      /* turn, and when a row had the focus, hand it to a row of the new spread at
         once (it never waits for the leaf to land, so no key falls between) */
      function carryFocus(turnTo, pick) {
        const a = document.activeElement, onRow = a && a.classList && a.classList.contains('lb-row');
        const moved = turnTo();
        if (moved && onRow) { const b = pick(); if (b) b.focus({ preventScroll: true }); }
        return moved;
      }
      function keyRow(d) {
        finishTurn();            // a held key: the page lands at once and the focus moves on from there
        const vis = visibleRows(), a = document.activeElement;
        const k = vis.indexOf(a);
        if (k < 0) { const b = d > 0 ? vis[0] : vis[vis.length - 1]; if (b) { b.focus({ preventScroll: true }); return true; } return false; }
        const j = k + d;
        if (j >= 0 && j < vis.length) { vis[j].focus({ preventScroll: true }); return true; }
        // past the end of the spread: turn, and carry on from the other side
        carryFocus(() => go(d), d > 0 ? firstRowEl : lastRowEl);
        return true;
      }

      V6.on('safe', () => { if (!layer.hidden && L) { const keep = firstShown(); finishTurn(); layout(keep); } });
      V6.on('sky', () => { bgKey = ''; GLOW = null; if (L) { L.moteArea = moteArea(L); if (motes) motes.resize(W, H); } });
      V6.on('motion', on => { if (!on) finishTurn(); });
      return inst;
    }
  });
})();
