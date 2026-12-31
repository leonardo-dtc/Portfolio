'use strict';
/* v6 · secrets.js: what a visitor has found, and the shelf in the cabin that
   shows it (round eight, Leonardo's pick 10: "An empty shelf in the cabin gains
   a trinket for each secret found. The gaps tell people there's more to look
   for."). Every secret has its place on the shelf from the start; arcade.js draws
   the shelf and its trinkets, this file knows which are there.

   V6.secrets
     list          [{ id, name, line, hint, go }] in the order they stand
                     name, line   the trinket and a line about it, once found
                     hint         what its gap says until then
                     go           where a click on the trinket leads (V6.go's partial)
     found(id)     is it there          count()   how many are
     find(id)      a secret was found: remembered in this browser (v6.secrets),
                   and a small note says "New item". A place that is reached is
                   noticed here (WHEN, on 'route'); a thing that is done calls find
                   itself: the dive its floor, Night Shift its morning, the
                   microscope its explosion.
     words         every word of it, for TEXT.md
     sprite(id)    the trinket: at most 13 x 13 with its ink outline, its anchor the
                   middle of its foot (ART, below)
     fresh()       the ids found that have not glinted on the shelf yet
     shown(id)     it has (remembered in this browser too: v6.secrets.shown)
     'secret'      V6.emit('secret', id) when one is new
   THE NOTE: a new one is told in a small window at the foot of the screen: "New
   item", and the trinket, which pops up in a compartment of its own and glints
   (Leonardo, 2026-12-30: "Make the advancements just say 'new item'"). What it is
   called and where it went are for the shelf to say. 5 s, one at a time. It waits for films,
   dissolves, open pages and a hidden tab, looks for a place clear of the views,
   the variations, a game's bar, a title and a lit card (they all lie over it
   anyway: it is in #ui, under them), is said once after whatever the scene says,
   and never takes the focus. A click on it closes it; Esc does too, and still
   does what it does in the scene.
   Nothing leaves the browser. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  const KEY = 'v6.secrets';
  const LIST = [
    { id: 'me', name: 'A photo of me', line: 'Click on me five times to get to my own page. It\'s locked, but the answers are on this site.', hint: 'I don\'t mind being clicked, so try it more than once.', go: { view: 'home', me: true } },
    { id: 'space', name: 'A small globe', line: 'The moon over the pond takes you up to space.', hint: 'Look up from the pond.', go: { view: 'space', place: 'earth' } },
    { id: 'moon', name: 'A moon rock', line: 'I planted a flag up there.', hint: 'Once you can see Earth, look for the Moon beside it.', go: { view: 'space', place: 'moon' } },
    { id: 'planets', name: 'A model of the solar system', line: 'You\'ve been to all eight planets, including this one.', hint: 'Visit all eight planets, and Earth counts as one.', go: { view: 'space', place: 'solar' } },
    { id: 'record', name: 'A copy of the record', line: 'Voyager 2 carries one of the two originals, and it\'s still going.', hint: 'Voyager 2 is out past the planets, and you can play the record it carries.', go: { view: 'space', place: 'solar' } },
    { id: 'tesseract', name: 'A cube inside a cube', line: 'It came out of the black hole with me.', hint: 'There\'s a black hole in the middle of the galaxy, and you can fall in.', go: { view: 'space', place: 'tesseract' } },
    { id: 'cell', name: 'A glass slide', line: 'The microscope in the lab keeps going for quite a while.', hint: 'In the lab, look where I\'m looking.', go: { view: 'micro', place: 'cell' } },
    { id: 'atom', name: 'A model of an atom', line: 'Its six electrons don\'t follow a path. The clouds show where they\'re likely to be.', hint: 'Keep going deeper in the microscope until you reach a carbon atom.', go: { view: 'micro', place: 'atom' } },
    { id: 'ice', name: 'A shell', line: 'The ice on the pond is thinner than it looks.', hint: 'Knock on the ice, and keep knocking in the same spot.', go: { view: 'dive', place: 'water' } },
    { id: 'floor', name: 'A stone from the trench', line: 'You sank all the way down.', hint: 'Rare answers in the game under the ice can take you all the way down.', go: { view: 'dive', place: 'water' } },
    { id: 'night', name: 'A lantern', line: 'Somebody has to watch the site at night.', hint: 'Look at my laptop when it\'s night in Groton.', go: { view: 'games', game: 'night' } },
    { id: 'dawn', name: 'An alarm clock', line: 'It stopped at 6:00 a.m., when you made it to morning.', hint: 'Stay up until 6.', go: { view: 'games', game: 'night' } },
    { id: 'bang', name: 'An explosion in a jar', line: 'You split a hydrogen atom. A real one can\'t blow up like that.', hint: 'There\'s water inside the mitochondrion, and water has hydrogen in it.', go: { view: 'micro', place: 'proton' } }
  ];
  const WORDS = {
    shelf: 'What you\'ve found',                       // the shelf's name (read out)
    empty: 'Nothing here yet',                         // a gap's card, over its hint
    act: 'Click to go back there', tap: 'Tap again to go back there',
    note: 'New item'                                   // the note, beside the trinket
  };
  let have = [], planets = [], shown = [];
  const get = k => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; } catch (e) { return []; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private window: the shelf lasts as long as the page */ } };
  have = get(KEY).filter(id => LIST.some(s => s.id === id));
  planets = get(KEY + '.planets');
  shown = get(KEY + '.shown');

  const found = id => have.indexOf(id) >= 0;
  function find(id) {
    if (found(id) || !LIST.some(s => s.id === id)) return false;
    have.push(id); put(KEY, have);
    V6.emit('secret', id);
    return true;
  }

  /* ------------------------------------------- the ones a place gives away */
  const EIGHT = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
  const WHEN = {
    me: s => s.me,
    space: s => s.view === 'space',
    moon: s => s.view === 'space' && s.place === 'moon',
    tesseract: s => s.view === 'space' && s.place === 'tesseract',
    cell: s => s.view === 'micro' && s.place !== 'slide',
    atom: s => s.view === 'micro' && s.place === 'atom',
    ice: s => s.view === 'dive',
    night: s => s.view === 'games' && s.game === 'night'
  };
  V6.on('route', () => {
    const s = V6.state;
    for (const id in WHEN) if (WHEN[id](s)) find(id);
    if (s.view === 'space' && EIGHT.indexOf(s.place) >= 0 && planets.indexOf(s.place) < 0) {
      planets.push(s.place); put(KEY + '.planets', planets);
    }
    if (EIGHT.every(p => planets.indexOf(p) >= 0)) find('planets');
  });

  /* ---------------------------------------------------------- the trinkets
     Ten or eleven px of art and an ink outline each, lit from the upper left,
     told apart by their silhouettes first: a frame, a ball on a stand, a lump, a
     tree of balls, a disc, a square; a low slab, a knot, a fan, a peak, a lantern,
     a clock; a jar. */
  const P = V6.PAL, SL = P.slate, WD = P.wood, FL = P.flame, PL = P.plum, SK = P.skin, G = P.groton, T = P.topic, HR = P.hair;
  const ART = {
    me: [[
      'WwwwwwwwwV',
      'wbbbhhhbbV',
      'wbbhHHhhbV',
      'wbhHHhhhhV',
      'wbhsSSsshV',
      'wbpSkSksPV',
      'wbpSkSksPV',
      'wbbsSSssbV',
      'wbbrRRrrbV',
      'wbccrRrccV',
      'VVVVVVVVVv'
    ], { W: WD[4], w: WD[4], V: WD[2], v: WD[1], b: T.rink[3], h: HR[0], H: HR[2], s: SK[2], S: SK[3], k: P.ink, p: FL[3], P: FL[2], r: FL[2], R: FL[3], c: PL[2], C: PL[3] }],
    space: [[
      '...aooo.m.',
      '..aLLoooxm',
      '.aLLLgoooM',
      '.oLLgoooxM',
      '.ooggoLodM',
      '.oooooLLdM',
      '.xooooLddm',
      '..xxodddm.',
      '...mddMm..',
      '....mM....',
      '..mmMMMn..'
    ], { a: T.rink[3], o: T.rink[2], x: T.rink[1], d: T.rink[1], L: T.build[3], g: T.build[2], m: WD[4], M: WD[3], n: WD[2] }],
    moon: [[
      '...aaab...',
      '..aabbbb..',
      '.abbccbbc.',
      'aabcdebbcc',
      'abbceebbcd',
      'bbbbbbcccd',
      'bcdbbbbcdd',
      '.ceebccddd',
      '..cccdddd.'
    ], { a: SL[9], b: SL[8], c: SL[7], d: SL[6], e: SL[5] }],
    planets: [[
      '...YYY....',
      'bb.YYyF.gg',
      'bB.YyFF.gG',
      'w...FF...w',
      'w.p.mM...w',
      'wwwwmMwwww',
      '....mM....',
      '....mM....',
      '...mmMM...',
      '..mmmMMn..'
    ], { p: FL[3], P: FL[4], a: FL[5], Y: FL[5], y: FL[4], F: FL[3], w: SL[7], b: T.rink[2], B: T.rink[3], g: T.shared[2], G: T.shared[3], r: T.research[2], m: WD[4], M: WD[3], n: WD[2] }],
    record: [[
      '...bbbbb...',
      '..babdddc..',
      '.baabccddc.',
      'baaaaddcdde',
      'bbbaLLLdcde',
      'bdcdLKLdcde',
      'bdcdLLLbcce',
      'bddcddbbbbe',
      '.cddcccbbe.',
      '..cdddcbe..',
      '...eeeee...'
    ], { a: SK[3], b: SK[2], c: SK[1], d: WD[3], e: SK[0], L: FL[2], K: P.ink, W: PL[7], w: PL[6], m: PL[5] }],
    tesseract: [[
      'vvvvvvvvvv',
      'vd......du',
      'v.d....d.u',
      'v..wwww..u',
      'v..wccp..u',
      'v..wccp..u',
      'v..pppp..u',
      'v.d....d.u',
      'vd......du',
      'uuuuuuuuuu'
    ], { v: T.music[3], u: T.music[2], d: T.music[1], w: P.white, c: T.music[2], p: T.music[1] }],
    cell: [[
      'WWWaaaaaaaa',
      'WmWacpppcci',
      'WmWcpPPkpci',
      'WmWcpPkkpci',
      'WmWccpqppci',
      'WWWccccppci',
      'wwwiiiiiiii'
    ], { W: P.white, w: PL[6], m: PL[5], a: SL[9], c: T.rink[3], i: T.rink[2], g: SL[9], p: T.shared[2], P: T.shared[3], q: T.shared[2], k: T.shared[1] }],
    atom: [[
      '.rrr.......',
      'rPPRr......',
      'rPRRRr.....',
      'rRRRRr.....',
      '.rRRRr.....',
      '..rrrwbbb..',
      '.....bBBBb.',
      '.....bABBBb',
      '.....bAABBb',
      '......bAABb',
      '.......bbb.'
    ], { r: T.shared[0], R: T.shared[1], P: T.shared[2], w: P.white, b: T.rink[0], B: T.rink[1], A: T.rink[2] }],
    ice: [[
      '...aa.bb...',
      '.aapaabpbb.',
      'aaapaabpbbb',
      'paaapabpbbp',
      'apaapabpbpc',
      'aapapabpbpc',
      '.aapaabpcc.',
      '..aapabpc..',
      '...aabbc...',
      '..aabbbcc..'
    ], { a: P.white, b: FL[4], c: T.shared[2], p: T.shared[2], d: T.shared[1] }],
    floor: [[
      '....bb....',
      '...bccb...',
      '..bcccdd..',
      '..bccdde..',
      '.bcccddee.',
      '.bcGgdeee.',
      'bccgcdeee.',
      'bcccddeeee',
      'bccdddeeee',
      'ccddddeeee'
    ], { b: SL[5], c: SL[3], d: SL[2], e: SL[1], G: T.research[3], g: T.research[2] }],
    night: [[
      '...kkk...',
      '..k...k..',
      '.k..r..k.',
      '.k.rRd.k.',
      '..rRRRd..',
      '..yLLLy..',
      '..yLlLy..',
      '..yLlLy..',
      '..yLLLy..',
      '.rRRRRRd.',
      '.RRRRRRd.'
    ], { r: G[4], R: G[2], d: G[0], k: SL[8], y: SL[6], L: FL[5], l: P.white }],
    dawn: [[
      '.rr.....rr.',
      'rRRrbbbrRRd',
      '.rbwwkwwbd.',
      '.bwwwkwwwb.',
      'bwwwwkwwwwb',
      'bmwwwkwwwmb',
      'bwwwwKwwwwb',
      '.bwwwKwwwb.',
      '.dbwwwwwbd.',
      '..ddbbbdd..',
      '.dd.....dd.'
    ], { r: FL[3], R: FL[2], b: FL[2], d: FL[1], w: P.white, k: P.ink, K: P.ink, m: PL[5] }],
    bang: [[
      '..cCCCCCk..',
      '..kkkkkkk..',
      '.gGGGGGGGh.',
      'gpppyyyppph',
      'gwpyWWYOpph',
      'gwpYWYOOrph',
      'gpppOOrrpph',
      'gppppYOppph',
      'gppppYOppph',
      'gppdYYOdpph',
      '.hhhhhhhhh.'
    ], { c: WD[4], C: WD[3], k: WD[1], g: SL[8], G: SL[9], h: SL[6], w: P.white, p: PL[1], y: FL[4], W: FL[5], Y: FL[4], O: FL[3], r: FL[2], d: FL[1] }]
  };
  const DRAWN = {};
  function sprite(id) {
    if (DRAWN[id]) return DRAWN[id];
    const a = ART[id];
    if (!a || !V6.sprite) return null;
    const s = V6.sprite(a[0], a[1], { outline: P.ink });
    s.ax = s.W >> 1; s.ay = s.H;                       // drawn at (x, y): centred on x, its foot's outline on the row above y
    return (DRAWN[id] = s);
  }

  /* -------------------------------------------------------------- the note */
  const NOTE = { ms: 5000, beat: 100, settle: 450, step: 40, patience: 9000, quiet: 2400 };
  const doc = document, now = () => performance.now();
  const line = [], unsaid = [];                       // the ids to show, and the ones to say
  let box = null, up = null, timer = 0, free = 0, since = 0, spoke = -1e9, ear = null, again = null;
  V6.on('secret', id => { line.push(id); wake(); });
  function wake() { if (!timer) timer = setTimeout(beat, NOTE.beat); }
  /** something is in the way of any note: a film or a dissolve, a page over the scene, a game being played, another tab */
  function busy() { return doc.hidden || !V6.ui || !V6.active || !V6.active() || V6.ui.transitioning() || !!doc.querySelector('dialog[open]') || !!(V6.games && V6.games.playing && V6.games.playing()); }
  function beat() {
    timer = 0;
    const t = now();
    if (!ear && doc.getElementById('live') && window.MutationObserver) { ear = new MutationObserver(() => { spoke = now(); }); ear.observe(doc.getElementById('live'), { childList: true, characterData: true, subtree: true }); }
    const no = busy();
    if (no) free = t + NOTE.settle;
    if (up && no && !up.out) { up.until += NOTE.beat; }                   // it does not run out behind a film
    if (up && !up.out) {
      /* a lit card over it, or a window that came later: it is not half read behind them */
      const a = box.getBoundingClientRect(), over = q => Array.from(doc.querySelectorAll(q)).some(e => { if (box.contains(e) || !e.getClientRects().length) return false; const r = e.getBoundingClientRect(); return r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top; });
      const card = over('.hot.on .plate');
      box.style.visibility = card ? 'hidden' : '';
      if (card) up.until += NOTE.beat;
      else if (!up.moved && !no && over('.frame, .hud-name, .hot-key')) { up.moved = true; if (!seat(false)) { line.unshift(up.id); again = up.id; up.until = 0; since = 0; } }
    }
    if (up && !up.out && t >= up.until) lower();
    if (!up && line.length && !no && t >= free) {
      if (!since) since = t;
      if (raise(line[0], t - since > NOTE.patience && !(V6.state && V6.state.game))) { const id = line.shift(); since = 0; if (id !== again) unsaid.push(id); again = null; }
    }
    if (unsaid.length && !no && t - spoke > NOTE.quiet && (!up || t - up.at > 700)) { unsaid.shift(); V6.ui.say(WORDS.note); }
    if (up || line.length || unsaid.length) wake();
  }
  function make() {
    const el = (tag, cls, to) => { const e = doc.createElement(tag); if (cls) e.className = cls; to.appendChild(e); return e; };
    box = doc.createElement('div'); box.className = 'note'; box.hidden = true;
    box.setAttribute('aria-hidden', 'true');            // V6.ui.say reads it out
    const f = el('div', 'note-in frame', box);
    const pic = box._pic = el('canvas', '', el('span', 'note-pic', f)), x = pic.getContext('2d');
    pic.width = pic.height = POP.size;
    const data = x.createImageData(POP.size, POP.size), g = new V6.Surface(POP.size, POP.size, data.data.buffer);
    box._draw = (s, off, dw, dh, glint) => {              // the trinket, off rows below its place, and a twinkle on it
      g.clear();
      if (s) {
        const q = (dw || dh) && V6.hot && V6.hot.squashed ? V6.hot.squashed(s, dw, dh) : s;
        g.blit(q, (POP.size >> 1) - (q.W >> 1), POP.size - q.H + off, true);
        if (glint >= 0 && V6.hot && V6.hot.glint) V6.hot.glint(g, (POP.size >> 1) - (s.W >> 1) + 3, POP.size - s.H + 2, 0, 0, { frame: glint, ink: false });
      }
      x.putImageData(data, 0, 0);
    };
    el('p', 'note-line', el('div', 'note-text', f)).textContent = WORDS.note;
    /* a press on it is not a press on the scene under it, and takes no focus from anything */
    for (const k of ['pointerdown', 'mousedown', 'pointerup', 'click', 'touchstart']) box.addEventListener(k, e => { e.stopPropagation(); if (k !== 'touchstart' && k !== 'click') e.preventDefault(); if (k === 'click') lower(); });
    doc.addEventListener('keydown', e => { if (e.key === 'Escape' && up) lower(); }, true);
    addEventListener('resize', () => { if (up) seat(true); });
    doc.getElementById('ui').appendChild(box);
  }
  /** up from the foot of the screen; false while there is no free place for it (unless it has waited long enough) */
  function raise(id, anyway) {
    const s = sprite(id), T = V6.stage.T || 2, d = V6.stage.dpr || 1, k = Math.max(1, Math.round(T * d * 1.5));
    if (!box) make();
    box._pic.style.width = box._pic.style.height = POP.size * k / d + 'px';
    box.hidden = false; box.style.visibility = 'hidden'; box.style.clipPath = box.style.transform = '';
    if (!seat(anyway)) { box.hidden = true; return false; }
    box.style.visibility = '';
    up = { id, at: now(), until: now() + NOTE.ms, out: false };
    slide([0.4, 0.7, 0.88, 0.97, 1]);
    pop(s);
    return true;
  }
  /** up out of the board, a little too far, down with a squash, and a glint: whole pixels in steps (off, dw, dh, the twinkle's frame, ms) */
  const POP = { size: 15, wait: 140, steps: [[8, 0, 0, -1, 50], [2, 0, 0, -1, 50], [-1, -1, 1, -1, 70], [-1, 0, 0, -1, 60], [0, 2, -2, -1, 70], [0, 0, 0, -1, 160], [0, 0, 0, 0, 70], [0, 0, 0, 1, 80], [0, 0, 0, 2, 100], [0, 0, 0, 3, 80], [0, 0, 0, -1, 0]] };
  function pop(s) {
    clearTimeout(box._p);
    if (!V6.motion) { box._draw(s, 0, 0, 0, -1); return; }
    box._draw(null);
    (function next(i) { const q = POP.steps[i]; if (!q) return; box._p = setTimeout(() => { box._draw(s, q[0], q[1], q[2], q[3]); next(i + 1); }, i ? POP.steps[i - 1][4] : POP.wait); })(0);
  }
  function lower() {
    if (!up || up.out) return;
    up.out = true;
    slide([0.92, 0.7, 0.35, 0], () => { box.hidden = true; up = null; free = now() + NOTE.settle; });
  }
  /** steps of whole font pixels, up out of a line at its own foot, or back down into it */
  function slide(steps, done) {
    const T = V6.stage.T || 2, h = box.offsetHeight;
    clearTimeout(box._t);
    if (!V6.motion) steps = steps.slice(-1);
    (function next(i) {
      const off = Math.round(h * (1 - steps[i]) / T) * T;
      box.style.transform = off ? 'translateY(' + off + 'px)' : '';
      box.style.clipPath = off ? 'inset(-8px -8px ' + off + 'px -8px)' : '';
      if (i + 1 < steps.length) box._t = setTimeout(next, NOTE.step, i + 1);
      else if (done) done();
    })(0);
  }
  /** what it would be a pity to lie over: him, the words on the pond, and on a journey the things to press. Where the screen has room it stands beside them */
  function pity() {
    const all = innerWidth * innerHeight;
    return Array.from(doc.querySelectorAll('.egg-leo, .pond-intro > p, #ui > .layer:not([hidden]) .trip-box:not([hidden]) .hot[data-spot]'))
      .filter(e => !e.hidden && e.getClientRects().length)
      .map(e => ({ r: e.getBoundingClientRect(), k: e.classList.contains('egg-leo') || e.dataset.spot === 'me' ? 900 : e.dataset.spot ? 700 : 1600 }))
      .filter(q => q.r.width > 0 && q.r.width * q.r.height < all * 0.3);
  }
  /** the free place nearest the middle of the foot of the screen: beside what stands there, or over it */
  function seat(anyway) {
    const T = V6.stage.T || 2, vw = doc.documentElement.clientWidth || innerWidth, vh = innerHeight, w = box.offsetWidth, h = box.offsetHeight, m = 8, air = 4 * T;
    const inWay = Array.from(doc.querySelectorAll('.frame, .btn, .hot-key, .hud-name, #panel, .trip-cap.on > :not(:empty), .hot.on .plate'))
      .filter(e => !box.contains(e) && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')
      .map(e => e.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
    const x0 = (vw - w) / 2, y0 = vh - h - m - T * 2, xs = [x0, m, vw - m - w], ys = [y0], soft = pity();
    for (const r of inWay.concat(soft.map(q => q.r))) { xs.push(r.right + air, r.left - air - w); ys.push(r.top - air - h); }
    let best = null, cost = 1e9;
    for (const y of ys) for (const x of xs) {
      if (x < m || x + w > vw - m || y < m || y > y0) continue;
      let c = Math.abs(x - x0) + (y0 - y) * 1.5;
      for (const q of soft) {
        const a = Math.min(x + w, q.r.right) - Math.max(x, q.r.left), b = Math.min(y + h, q.r.bottom) - Math.max(y, q.r.top);
        if (a > 0 && b > 0) c += q.k * (0.5 + 0.5 * a * b / (q.r.width * q.r.height));       // his boots are less of a loss than his face
      }
      if (c >= cost || inWay.some(r => x < r.right + air / 2 && x + w > r.left - air / 2 && y < r.bottom + air / 2 && y + h > r.top - air / 2)) continue;
      cost = c; best = [x, y];
    }
    if (!best && !anyway) return false;
    if (!best) { const t = doc.getElementById('tabs').getBoundingClientRect(); best = [x0, t.top > vh / 2 ? t.top - air - h : y0]; }
    const d = V6.stage.dpr || 1;
    box.style.left = Math.round(Math.max(m, best[0]) * d) / d + 'px'; box.style.top = Math.round(best[1] * d) / d + 'px';
    return true;
  }

  V6.secrets = {
    list: LIST, words: WORDS, found, find, sprite, count: () => have.length,
    fresh: () => have.filter(id => shown.indexOf(id) < 0),
    shown: id => { if (found(id) && shown.indexOf(id) < 0) { shown.push(id); put(KEY + '.shown', shown); } },
    _note: () => (up ? { id: up.id, box } : null)
  };
})();
