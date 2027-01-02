'use strict';
/* v6 · games.js: the shared frame of the five games, and the games view.

   Each game is its own module (assets/js/game-<id>.js) that registers with
   V6.games.define(id, def). This file turns every definition into a scene
   ('game-<id>', kind 'game') with the same frame around it: a title window, a
   status bar (Games, the title, the score, the best, Pause), pause and game
   over windows, held-key input with presses that are seen exactly once, a
   fixed 60 Hz update, best scores kept in the browser, screen shake and hit
   stop that motion off turns off, and on-screen buttons on touch screens.
   It also registers a plain 'arcade' scene (the games to choose from) that
   arcade.js replaces with the inside of the warming hut.

   ROUTES  #games is the games to choose from; #games/<id> is one game
           (V6.go({ view: 'games', game: 'run' }); V6.go({ game: null }) goes
           back to the choice). Back and Forward work as everywhere else.

   V6.games.define(id, def)
     def = {
       title: 'Pond Run',            the game's name (the bar, the windows, the tab title)
       order: 1,                     its place among the games
       line: 'Skate across ...',     one or two plain sentences: what you do
       keys: [['Space', 'Jump'], ['↓', 'Duck']],   shown on the title window
       touch: { a: 'Jump', down: 'Duck' },          on-screen buttons on touch screens:
                                     names left right up down a b; a value is the
                                     label (directions default to arrows), or
                                     { label, toggle: true } for a latching button
                                     (held while it is on, for example Mark)
       scoreLabel: 'Score',          the word before the score ('Saves', 'Time')
       format: n => String(n),       how a score is written
       lowerIsBetter: false,         true for times
       zoom: 1 | 2 | (vw, vh) => 1 | 2,
       quiet: true,                  the frame plays none of its own sounds (the start, the pause, the end): Night Shift
       hush: true,                   notes of the site ('New item') wait until the game is left, not only while it is played: Night Shift
       icon: { rows, pal },          optional 16 x 16 sprite rows for the choice screen
       preview(g, x, y, w, h, t),    optional: a small looping picture of the game for
                                     the choice screen, drawn only inside the box (it
                                     runs without an instance of the game)
       pointerOnTitle: false,        true: pointer events reach the game on its title screen
       hidden: false,                true: not among the games to choose from (night.js)
       mods: true,                   key(ev) also gets the keys that go down while Ctrl does, and Ctrl itself: Night Shift (its flashlight). The
                                     game takes only its own and leaves Ctrl with a letter to the browser. Never those with Cmd or Alt
       bare: false,                  true: no bar at all. Escape pauses it, and its windows have the ways out (Night Shift)
       out: { go, word, label },     where its way back leads instead of the games
       create(api) -> game
     }
     game = {
       reset()                       a fresh run (also called before the title screen)
       update(dt)                    one fixed step of 1/60 s, only while playing
       draw(g, t, mode)              every frame; mode 'title' | 'play' | 'pause' | 'over'.
                                     Draw the whole frame; keep what matters inside api.area.
       pointer(e)                    optional: { type: 'move'|'down'|'up'|'leave', x, y, ui, ev }
                                     in art px, while playing (and on the title screen
                                     if def.pointerOnTitle). A press the game must drop
                                     (the system took the touch, or the run paused or
                                     ended under it) comes as 'leave' with cancel: true
       clear()                       optional: { x, y, w, h } in art px, what the title and game
                                     over windows leave in view where there is room (him), or
                                     a list of them, the first choice first
       resize(area, W, H)            optional: after the stage or the frame changed
       enter() leave()               optional: the game comes on screen (its title window is about to open), and leaves it
       key(ev) keyup(ev)             optional, only while playing: every key before the frame looks at it. true: it is the
                                     game's (Esc and P, too), and nothing else happens with it
       window(win, mode, o)          optional: the frame has filled its window (title, pause, over) and is about to show it:
                                     the game may write its own things into it. Gives back what gets the focus, or nothing
       escape()                      optional: Esc in one of the windows. true: the game has closed a page of its own
       pausable()                    optional: false while the game can't be paused, whoever asks (a key, a button, another window in front)
     }
     api = {
       area           { x, y, w, h } in art px: the stage minus the HUD, the bar and the buttons
       W, H           the stage
       input          held(n) pressed(n) released(n) any()   names: left right up down a b
                      keys: arrows or WASD; a = Space, Z or Enter; b = X, F or C
       score(n)       show the score   over({ score, title, note, won, avoid })   end the run
                      (avoid: { x, y } in art px, a point the game over window keeps clear of,
                      such as where the crash happened)
       best()         the best so far (0 if none)
       variant(v)     name the board or level in play when a game has several
                      ('16x10'): each keeps its own best
       mode()         'title' | 'play' | 'pause' | 'over'
       time()         seconds played in this run
       calm           true when motion is off: no shake, no flashes, no hit stop
       shake(px, ms)  hitstop(ms)   ignored when calm
       sx, sy         this frame's shake offset in art px (add it to the playfield)
       say(text)      a polite screen-reader announcement
       start() title() pause()       what Play, a way back to the title window, and Pause do
       window()       fills the open window again (a game with pages of its own in it)
       layer          the scene's overlay <div>, for any hotspot the game needs
     }
   Esc or P pauses and resumes; R restarts from the pause or game over
   window; Esc on the title or game over window goes back to the games. The
   game over window ignores presses for its first 0.4 s, so the last press of
   a run never starts the next one.
   With ?pad=on in the URL the on-screen buttons show on any screen (testing). */
(function () {
  const V6 = window.V6 = window.V6 || {};
  const doc = document;
  const defs = {};
  const STEP = 1 / 60;
  const NAMES = ['left', 'right', 'up', 'down', 'a', 'b'];
  const KEYS = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    Space: 'a', KeyZ: 'a', Enter: 'a', NumpadEnter: 'a',
    KeyX: 'b', KeyF: 'b', KeyC: 'b'
  };
  const ARROW = { left: '←', right: '→', up: '↑', down: '↓', a: 'A', b: 'B' };
  const GUARD = 400; // ms the game over window ignores a press meant for the game
  const SPOKEN = { left: 'Left', right: 'Right', up: 'Up', down: 'Down', a: 'A', b: 'B' };
  const FORCE_PAD = /(?:^|[?&])pad=on(?:&|$)/.test(location.search);

  const store = {
    get(k) { try { const v = localStorage.getItem(k); return v === null ? null : JSON.parse(v); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private window */ } }
  };
  /* a game with more than one board (Thin Ice: 16 x 10 or 9 x 9) names the
     one in play with api.variant(v); each variant keeps its own best, and the
     last variant played is the one the bar and the choice screen show */
  const variantOf = id => { const v = store.get('v6.variant.' + id); return typeof v === 'string' ? v : ''; };
  /* def.edition: a game made harder starts a new best, the old one stays in the browser under its own key */
  const bestKey = id => 'v6.best.' + id + (defs[id] && defs[id].edition ? '.' + defs[id].edition : '') + (variantOf(id) ? '~' + variantOf(id) : '');
  function bestOf(id) { const v = Number(store.get(bestKey(id))); return Number.isFinite(v) ? v : 0; }

  let lastInput = -1e9, lastPointer = -1e9;
  for (const ev of ['pointerdown', 'pointerup']) doc.addEventListener(ev, () => { lastInput = lastPointer = performance.now(); }, true);
  doc.addEventListener('keydown', () => { lastInput = performance.now(); }, true);
  const userRecent = () => performance.now() - lastInput < 1500;
  const coarse = () => FORCE_PAD || !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);

  function el(tag, cls, text) {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function button(cls, text, fn) {
    const b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  const snap = v => { const d = V6.stage.dpr || 1; return Math.round(v * d) / d; };

  /* ------------------------------------------------------------ define */
  function define(id, def) {
    defs[id] = Object.assign({ id, order: 99, keys: [], touch: {}, scoreLabel: 'Score', format: n => String(n), lowerIsBetter: false }, def);
    V6.scene('game-' + id, { kind: 'game', title: def.title, zoom: def.zoom, create: ctx => runner(id, defs[id], ctx) });
  }
  /* a hidden game (Night Shift, round eight) is not among the games to choose from: its door is elsewhere (def.out) */
  const ids = () => Object.keys(defs).filter(k => !defs[k].hidden).sort((a, b) => (defs[a].order - defs[b].order) || (a < b ? -1 : 1));

  /* ------------------------------------------------------------ runner */
  const runs = [];                                      // each game's own word on whether it is being played now
  function runner(id, def, ctx) {
    const layer = ctx.layer;
    layer.classList.add('game-layer');
    let mode = 'title', acc = 0, stopUntil = 0, shakeA = 0, shakeT = 0, shakeDur = 1;
    let score = 0, shownScore = null, runT = 0, shown = false, broken = false, createFailed = false;
    let area = { x: 0, y: 0, w: V6.stage.W, h: V6.stage.H };
    let lastWin = null, clearBoxes = []; // art px a window keeps clear of, the first choice first: a point (w and h 0) or a box
    let overAt = -1e9;
    runs.push(() => shown && (mode === 'play' || !!def.hush));

    /* input: held keys, and presses and releases seen by exactly one update */
    const held = {}, pressedQ = {}, releasedQ = {}, latched = {};
    const press = n => { if (!held[n]) { held[n] = true; pressedQ[n] = true; } };
    const release = n => { if (held[n] && !latched[n]) { held[n] = false; releasedQ[n] = true; } };
    const releaseAll = () => { NAMES.forEach(n => { latched[n] = false; release(n); }); padSync(); };
    const flush = () => { for (const n of NAMES) { pressedQ[n] = false; releasedQ[n] = false; } };
    const input = {
      held: n => !!held[n], pressed: n => !!pressedQ[n], released: n => !!releasedQ[n],
      any: () => NAMES.some(n => pressedQ[n])
    };

    /* the frame around the game */
    const focusEl = el('div', 'game-focus');
    focusEl.tabIndex = -1;
    focusEl.setAttribute('aria-label', def.title);
    const bar = el('div', 'game-ui game-bar frame');
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', def.title);
    const out = () => V6.go(def.out ? def.out.go : { view: 'games', game: null }), outWord = def.out ? def.out.word : 'Games';
    const back = button('btn game-back', '←', () => { if (mode === 'play' && def.out) pause(); else out(); });      // a night is long: a press on the way out in the middle of one asks first (the pause window has the same way out)
    back.setAttribute('aria-label', def.out ? def.out.label : 'Back to the games');
    back.append(el('span', 'game-back-word', ' ' + outWord));
    const titleEl = el('span', 'game-name', def.title);
    const scoreEl = el('span', 'game-score');
    scoreEl.setAttribute('aria-live', 'off');
    const bestEl = el('span', 'game-best');
    const pauseBtn = button('btn game-pause', 'Pause', () => { if (mode === 'play') pause(); else if (mode === 'pause') resume(); });
    bar.append(back, titleEl, scoreEl, bestEl, pauseBtn); bar.hidden = !!def.bare;

    const win = el('section', 'game-ui game-win frame');
    const winId = 'game-win-' + id;
    win.setAttribute('aria-labelledby', winId + '-h');
    const winH = el('h2', 'game-win-title'); winH.id = winId + '-h'; winH.tabIndex = -1;
    const winLine = el('p', 'game-win-line');
    const winKeys = el('dl', 'game-keys');
    const winScore = el('p', 'game-win-score');
    const winActs = el('div', 'game-actions');
    win.append(winH, winLine, winKeys, winScore, winActs);

    const pad = el('div', 'game-ui game-pad');
    pad.setAttribute('aria-label', 'Game buttons');
    const padL = el('div', 'pad-dirs'), padR = el('div', 'pad-acts');
    pad.append(padL, padR);
    const padBtns = {};
    NAMES.forEach(n => {
      const v = def.touch && def.touch[n];
      if (!v) return;
      const o = typeof v === 'object' ? v : { label: v };
      const word = typeof o.label === 'string' && o.label.length > 1 ? o.label : null;
      const b = el('button', 'pad-btn pad-' + n, word || (n === 'a' || n === 'b' ? (o.label || ARROW[n]) : ARROW[n]));
      b.type = 'button';
      b.setAttribute('aria-label', o.aria || word || SPOKEN[n]);
      b.tabIndex = -1; // the keyboard has its own keys
      if (o.toggle) {
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', () => {
          if (mode !== 'play') return;
          latched[n] = !latched[n];
          if (latched[n]) press(n); else { held[n] = false; releasedQ[n] = true; }
          padSync();
        });
      } else {
        const up = e => { if (b.hasPointerCapture && e.pointerId !== undefined && b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId); b.classList.remove('is-down'); release(n); };
        b.addEventListener('pointerdown', e => {
          e.preventDefault();
          if (b.setPointerCapture) try { b.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
          b.classList.add('is-down');
          if (mode === 'play') press(n);
          else if (n === 'a' && (mode === 'title' || mode === 'over') && !early()) start();
        });
        b.addEventListener('pointerup', up);
        b.addEventListener('pointercancel', up);
        b.addEventListener('lostpointercapture', () => { b.classList.remove('is-down'); release(n); });
        b.addEventListener('contextmenu', e => e.preventDefault());
      }
      padBtns[n] = b;
      (n === 'a' || n === 'b' ? padR : padL).appendChild(b);
    });
    // words on direction buttons ('Blocker', 'Glove'): lay them in a row of
    // keys that grow to fit, instead of the 3 x 3 cross of arrow keys
    if (['left', 'right', 'up', 'down'].some(n => { const v = def.touch && def.touch[n]; const l = v && (typeof v === 'object' ? v.label : v); return typeof l === 'string' && l.length > 1; })) padL.classList.add('pad-dirs--row');
    pad.classList.toggle('pad--dirs', !padR.childElementCount);
    function padSync() { NAMES.forEach(n => { const b = padBtns[n]; if (b && b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', String(!!latched[n])); }); }
    layer.append(focusEl, win, bar, pad);

    const api = {
      id, def, layer, input,
      get area() { return area; },
      get W() { return V6.stage.W; },
      get H() { return V6.stage.H; },
      get calm() { return !V6.motion; },
      sx: 0, sy: 0,
      score(n) { score = n; showScore(); },
      over(o) { end(o || {}); },
      best: () => bestOf(id),
      variant(v) {
        v = v ? String(v).replace(/[^A-Za-z0-9._-]/g, '').slice(0, 24) : '';
        if (variantOf(id) !== v) { store.set('v6.variant.' + id, v); showBest(); }
      },
      mode: () => mode,
      time: () => runT,
      shake(px, ms) { if (!V6.motion) return; shakeA = Math.max(shakeA, px); shakeDur = Math.max(0.03, (ms || 160) / 1000); shakeT = shakeDur; },
      hitstop(ms) { if (!V6.motion) return; stopUntil = Math.max(stopUntil, performance.now() + (ms || 60)); },
      say: t => { if (V6.ui && V6.ui.say) V6.ui.say(t); },
      start: () => start(), pause: () => pause(), title: () => title(),
      window: () => { if (!win.hidden) showWin(lastWin); }
    };
    let game = null;
    try { game = def.create(api); } catch (e) { console.error(e); createFailed = broken = true; game = { reset() {}, update() {}, draw(g) { g.clear('#170f15'); } }; }
    const sfx = (name, o) => { if (!def.quiet) V6.sound.play(name, o); };
    const call = (fn, ...a) => {
      if (broken || !game || typeof game[fn] !== 'function') return;
      try { return game[fn](...a); }
      catch (e) { console.error(e); broken = true; if (mode === 'play') { mode = 'pause'; showWin(); } }
    };
    call('reset');
    /* the game lets go of a press it saw the start of (it will not see the end) */
    const dropPress = () => call('pointer', { type: 'leave', x: -1, y: -1, ui: false, cancel: true, ev: null });

    /* ------------------------------------------------------------ layout */
    function layout() {
      const W = V6.stage.W, H = V6.stage.H, px = V6.stage.px || 1;
      pad.hidden = !coarse();
      // a landscape touch screen keeps the buttons in the bottom corners and
      // the game between them, all the way down to the bar; a portrait one
      // puts the game above the buttons
      const side = !pad.hidden && innerWidth > innerHeight;
      pad.classList.toggle('is-side', side);
      const s = V6.ui && V6.ui.safe ? V6.ui.safe() : { top: 0, bottom: 0 };
      const br = bar.getBoundingClientRect();
      let bottomCss = innerHeight, leftCss = 0, rightCss = innerWidth;
      if (br.height) bottomCss = Math.min(bottomCss, br.top);
      if (!pad.hidden) {
        if (side) {
          for (const n in padBtns) {
            const r = padBtns[n].getBoundingClientRect();
            if (!r.width) continue;
            if (r.left + r.width / 2 < innerWidth / 2) leftCss = Math.max(leftCss, r.right); else rightCss = Math.min(rightCss, r.left);
          }
        } else {
          const pr = pad.getBoundingClientRect();
          if (pr.height) bottomCss = Math.min(bottomCss, pr.top);
        }
      }
      const top = Math.max(s.top, 0) + 2;
      const bottom = Math.min(H - s.bottom, Math.floor(bottomCss / px)) - 3;
      const x0 = Math.ceil(leftCss / px) + 2, x1 = Math.min(W, Math.floor(rightCss / px)) - 2;
      const next = { x: x0, y: top, w: Math.max(40, x1 - x0), h: Math.max(40, bottom - top) };
      const changed = next.x !== area.x || next.y !== area.y || next.w !== area.w || next.h !== area.h;
      area = next;
      if (changed) call('resize', area, W, H);
      fitBar();
      if (changed && !win.hidden && lastWin) clearBoxes = wantClear(lastWin);      // what it keeps clear of has moved too
      placeWin();
    }
    /* over the middle of the play area; when that would cover the box the game
       wants seen (where it ended, or him), as near the middle as it can go
       below, above or beside it, and where nothing holds it, where it covers
       the least */
    function placeWin() {
      if (win.hidden) return;
      const px = V6.stage.px || 1;
      /* never taller than the room between the site's bar and this one: what is too long scrolls in it, and its last button is always in reach */
      const room = Math.floor(area.h * px) - 4; win.style.setProperty('--room', Math.max(120, room) + 'px');
      const r = win.getBoundingClientRect(), w = r.width, h = r.height;
      const top = area.y * px, bot = (area.y + area.h) * px, left = area.x * px, right = (area.x + area.w) * px;
      const mx = (left + right) / 2, my = (top + bot) / 2;
      let cx = mx, cy = my, last = null;
      const over = (q, x, y) => Math.max(0, Math.min(q.r, x + w / 2) - Math.max(q.l, x - w / 2)) * Math.max(0, Math.min(q.b, y + h / 2) - Math.max(q.t, y - h / 2));
      for (const c of clearBoxes) {
        const m = c.w ? 6 : 12, q = { l: c.x * px - m, t: c.y * px - m, r: (c.x + c.w) * px + m, b: (c.y + c.h) * px + m };
        last = q;
        if (!over(q, mx, my)) { last = null; break; }
        let far = Infinity;
        for (const [x0, y0, x1, y1] of [[left, q.b, right, bot], [left, top, right, q.t], [q.r, top, right, bot], [left, top, q.l, bot]]) {
          if (x1 - x0 < w || y1 - y0 < h) continue;
          const x = Math.max(x0 + w / 2, Math.min(x1 - w / 2, mx)), y = Math.max(y0 + h / 2, Math.min(y1 - h / 2, my));
          const d = Math.abs(x - mx) + Math.abs(y - my);
          if (d < far) { far = d; cx = x; cy = y; }
        }
        if (far < Infinity) { last = null; break; }
      }
      if (last && w <= right - left && h <= bot - top) {
        let least = over(last, mx, my);
        for (const [x, y] of [[mx, bot - h / 2], [mx, top + h / 2], [right - w / 2, my], [left + w / 2, my]]) { const o = over(last, x, y); if (o < least) { least = o; cx = x; cy = y; } }
      }
      win.style.left = snap(Math.max(8, Math.min(innerWidth - w - 8, cx - w / 2))) + 'px';
      win.style.top = snap(Math.max(8, Math.min(innerHeight - h - 8, cy - h / 2))) + 'px';
    }

    /* ------------------------------------------------------------ score */
    function showScore() {
      const t = def.scoreLabel + ' ' + def.format(score);
      if (t === shownScore) return;
      const longer = !shownScore || t.length !== shownScore.length;
      shownScore = t; scoreEl.textContent = t;
      if (longer) fitBar();
    }
    /* a narrow bar: first the best steps aside (the windows show it), then the
       word on the back button; measured only when a text changes its length */
    function fitBar() {
      bar.classList.remove('is-tight', 'is-tighter');
      if (!bar.clientWidth) return;
      const fits = () => bar.scrollWidth <= bar.clientWidth;
      if (!fits()) {
        bar.classList.add('is-tight');
        if (!fits()) bar.classList.add('is-tighter');
      }
      win.classList.toggle('has-best', bar.classList.contains('is-tight'));   // the title window names the best only when the bar cannot
    }
    function showBest() {
      const b = bestOf(id);
      bestEl.textContent = b ? 'Best ' + def.format(b) : '';
      bestEl.hidden = !b;
      fitBar();
    }

    /* ----------------------------------------------------------- windows */
    const early = () => mode === 'over' && performance.now() - overAt < GUARD;
    function act(text, fn, primary) { return button('btn' + (primary ? ' btn--go' : ''), text, () => { if (!early()) fn(); }); }
    function wantClear(o) {
      if (mode === 'over' && o.avoid && Number.isFinite(o.avoid.x) && Number.isFinite(o.avoid.y)) return [{ x: o.avoid.x, y: o.avoid.y, w: 0, h: 0 }];
      return mode === 'pause' ? [] : [].concat(call('clear') || []);
    }
    function showWin(o) {
      o = lastWin = o || {};
      winActs.textContent = '';
      winKeys.textContent = '';
      winKeys.hidden = true;
      winScore.hidden = true;
      winLine.hidden = false;
      win.dataset.mode = mode;
      let first = null;
      if (mode === 'title') {
        winH.textContent = def.title;
        winLine.textContent = def.line || '';
        if (def.keys && def.keys.length && !coarse()) {
          def.keys.forEach(k => { const dt = el('dt', null, k[0]), dd = el('dd', null, k[1]); winKeys.append(dt, dd); });
          winKeys.hidden = false;
        }
        const b = bestOf(id);
        if (b) { winScore.textContent = 'Best ' + def.format(b); winScore.hidden = false; }
        first = act('Play', start, true);
        winActs.append(first, act(outWord, out));
      } else if (mode === 'pause') {
        winH.textContent = broken ? 'Stopped' : 'Paused';
        winLine.textContent = broken ? 'Something in this game broke. Sorry about that.' : '';
        winLine.hidden = !broken;
        if (!broken) { first = act('Resume', resume, true); winActs.append(first, act('Restart', start)); }
        winActs.append(act(outWord, out));
      } else if (mode === 'over') {
        winH.textContent = o.title || (o.won ? 'Done' : 'Game over');
        winLine.textContent = o.note || '';
        winLine.hidden = !o.note;
        const lines = [def.scoreLabel + ' ' + def.format(o.score)];
        if (o.best !== undefined && o.best !== null) lines.push(o.isBest && o.had ? 'New best' : 'Best ' + def.format(o.best));
        winScore.textContent = lines.join(' · ');
        winScore.hidden = false;
        first = act('Play again', start, true);
        winActs.append(first, act(outWord, out));
      }
      if (!broken) first = call('window', win, mode, o) || first;
      win.hidden = false;
      clearBoxes = wantClear(o);                                 // now that it's filled: what it keeps clear of can depend on its size
      win.classList.remove('pop'); void win.offsetWidth; win.classList.add('pop');
      pauseBtn.textContent = mode === 'pause' ? 'Resume' : 'Pause';
      pauseBtn.disabled = mode === 'title' || mode === 'over';
      fitBar();
      placeWin();
      if (first && !o.quiet && (userRecent() || mode !== 'title')) first.focus({ preventScroll: true });
    }
    function hideWin() { win.hidden = true; }

    /* ------------------------------------------------------------ states */
    function start() {
      if (broken || game && game.cant) return;
      releaseAll(); flush(); dropPress();
      call('reset');
      score = 0; runT = 0; acc = 0; stopUntil = 0; shakeT = 0;
      showScore();
      mode = 'play';
      hideWin();
      pauseBtn.textContent = 'Pause'; pauseBtn.disabled = false;
      fitBar();
      focusEl.focus({ preventScroll: true });
      api.say(def.title + ', playing');
      sfx('game.start');
    }
    /** back to the title window, from any other */
    function title() {
      if (mode === 'title') { showWin(); return; }
      mode = 'title'; releaseAll(); flush(); dropPress(); call('reset');
      score = 0; showScore(); showWin();
    }
    function pause(quiet) {
      if (mode !== 'play' || call('pausable') === false) return;
      mode = 'pause'; releaseAll(); dropPress(); showWin({ quiet: quiet === true });
      sfx('game.pause');
    }
    function resume() {
      if (mode !== 'pause' || broken) return;
      sfx('game.pause', { rate: 1.335 });   // the same two notes, a fourth higher
      mode = 'play'; acc = 0; hideWin();
      pauseBtn.textContent = 'Pause';
      fitBar();
      focusEl.focus({ preventScroll: true });
    }
    function end(o) {
      if (mode !== 'play') return;
      const s = o.score !== undefined ? o.score : score;
      score = s; showScore();
      const had = bestOf(id);
      const better = !had || (def.lowerIsBetter ? s < had : s > had);
      // a time only counts when the run was won; any other score unless the game says not
      const counts = o.counts !== false && (!def.lowerIsBetter || o.won === true);
      if (better && counts && (s > 0 || def.lowerIsBetter)) store.set(bestKey(id), s);
      showBest();
      mode = 'over'; overAt = performance.now(); releaseAll(); dropPress();
      const best = bestOf(id);
      sfx(o.won ? 'game.win' : 'game.over');
      if (better && counts && had && best === s) sfx('game.best', { delay: o.won ? 0.62 : 0.66 });   // "New best", after the jingle
      showWin({ title: o.title, note: o.note, won: o.won, score: s, best: best || null, isBest: better && counts && best === s, had: !!had, avoid: o.avoid });
      api.say((o.title || 'Game over') + '. ' + def.scoreLabel + ' ' + def.format(s));
    }
    /* keys typed in the windows and the bar never reach the scene (the shell
       stops them), so the windows answer Esc, P and R themselves */
    function windowKeys(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // a key still held from the run neither presses a button nor repeats one
      if (e.repeat) { if (/^(Enter|NumpadEnter|Space)$/.test(e.code)) e.preventDefault(); return; }
      if (e.key === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (e.key === 'Escape' && call('escape') === true) { e.stopPropagation(); return; }      // the button it came from is gone by now, and the shell would not know it for one of its own
        if (mode === 'pause') resume();
        else if (mode === 'play') pause();
        else if (e.key === 'Escape') out();
      } else if (e.code === 'KeyR' && (mode === 'pause' || mode === 'over')) { e.preventDefault(); if (!early()) start(); }
    }
    win.addEventListener('keydown', windowKeys);
    bar.addEventListener('keydown', windowKeys);
    // no context menu over a game in play (a right-click is a move in some games)
    const stageEl = doc.getElementById('stage');
    if (stageEl) stageEl.addEventListener('contextmenu', e => { if (shown && mode === 'play') e.preventDefault(); });
    function onBlur() { if (shown) { releaseAll(); if (mode === 'play') pause(); } }
    addEventListener('blur', onBlur);
    doc.addEventListener('visibilitychange', () => { if (doc.hidden) onBlur(); });
    /* the keys belong to whatever has the focus. A click in the top bar (Sound)
       hands them back to the run; walking out of the run with Tab pauses it */
    doc.addEventListener('click', e => {
      if (!shown || mode !== 'play' || !e.detail || !e.target.closest || !e.target.closest('.hud')) return;
      setTimeout(() => { if (shown && mode === 'play') focusEl.focus({ preventScroll: true }); }, 0);
    });
    doc.addEventListener('focusin', e => {
      if (shown && mode === 'play' && e.target !== focusEl && performance.now() - lastPointer > 250) pause(true);
    });
    V6.on('resize', () => { if (shown) requestAnimationFrame(layout); });
    V6.on('safe', () => { if (shown) layout(); });

    /* ------------------------------------------------------------ scene */
    return {
      show(view, params, info) {
        if (info && info.enter) {
          shown = true;
          V6.fps = 60;
          mode = 'title'; broken = createFailed; acc = 0;
          releaseAll(); flush();
          call('reset'); call('enter');
          score = 0; showScore(); showBest();
          showWin();
          requestAnimationFrame(layout);
          layout();
        }
      },
      hide() {
        shown = false;
        V6.fps = 30;
        releaseAll(); dropPress();
        if (mode === 'play') mode = 'pause';
        call('leave');
      },
      resize() { layout(); },
      frame(g, t, dt) {
        if (mode === 'play' && !broken) {
          if (performance.now() >= stopUntil) {
            acc += Math.min(dt || 0, 0.1);
            let n = 0;
            while (acc >= STEP && n < 6 && mode === 'play') { call('update', STEP); runT += STEP; flush(); acc -= STEP; n++; }
            if (n >= 6) acc = 0;
          }
        } else flush();
        if (shakeT > 0) {
          shakeT = Math.max(0, shakeT - (dt || 0));
          const a = Math.ceil(shakeA * (shakeT / shakeDur));
          api.sx = a ? Math.round((Math.random() * 2 - 1) * a) : 0;
          api.sy = a ? Math.round((Math.random() * 2 - 1) * a) : 0;
          if (!shakeT) shakeA = 0;
        } else { api.sx = 0; api.sy = 0; }
        if (!V6.motion) { api.sx = 0; api.sy = 0; }
        call('draw', g, t, mode);
      },
      pointer(e) {
        if (e.type === 'down' && e.ui) return; // a press on the bar, a button or a window is not a press on the game
        if (e.ev && e.ev.type === 'pointercancel') e = { type: 'leave', x: e.x, y: e.y, ui: e.ui, cancel: true, ev: e.ev }; // the system took the touch
        if (mode === 'play' || (mode === 'title' && def.pointerOnTitle)) call('pointer', e);
      },
      key(ev) {
        if (def.mods && ev.ctrlKey && !ev.metaKey && !ev.altKey && mode === 'play') return call('key', ev) === true;
        if (ev.metaKey || ev.ctrlKey || ev.altKey) return false;
        const code = ev.code;
        if (mode === 'play' && call('key', ev) === true) return true;
        if (code === 'Escape' || code === 'KeyP') {
          if (ev.repeat) return true;
          if (code === 'Escape' && mode !== 'play' && call('escape') === true) return true;
          if (mode === 'play') pause();
          else if (mode === 'pause') resume();
          else if (code === 'Escape') out();
          return true;
        }
        if (code === 'KeyR' && (mode === 'pause' || mode === 'over')) { if (!ev.repeat && !early()) start(); return true; }
        const n = KEYS[code];
        if (!n) return false;
        // a repeat is a key held since before this run (the press that started it, or a pause)
        if (mode === 'play') { if (!ev.repeat) press(n); return true; }
        if (n === 'a' && !ev.repeat && !early()) { if (mode === 'pause') resume(); else start(); }
        return true;
      },
      keyup(ev) {
        if (mode === 'play' && call('keyup', ev) === true) return true;
        const n = KEYS[ev.code];
        if (!n) return false;
        release(n);
        return mode === 'play';
      }
    };
  }

  /* ------------------------------------------------------- the choice
     A plain stand-in for the games to choose from; arcade.js replaces it
     with the inside of the warming hut. */
  V6.scene('arcade', {
    kind: 'arcade', title: 'Games', placeholder: true,
    create(ctx) {
      const spots = [];
      let lit = -1, boxes = [];
      function lay() {
        const W = V6.stage.W, H = V6.stage.H, s = V6.ui.safe();
        const list = ids(), n = list.length;
        const cols = W >= 300 ? Math.min(n, 5) : 2, rows = Math.ceil(n / cols);
        const bw = Math.min(64, Math.floor((W - 16 - (cols - 1) * 6) / cols)), bh = Math.round(bw * 0.75);
        const top = s.top + 30, totalW = cols * bw + (cols - 1) * 6;
        boxes = list.map((id, k) => {
          const c = k % cols, r = Math.floor(k / cols);
          return { id, x: Math.round((W - totalW) / 2) + c * (bw + 6), y: top + r * (bh + 22), w: bw, h: bh };
        });
        if (rows * (bh + 22) + top > H - s.bottom) { /* a short screen: still usable, it scrolls nothing */ }
        boxes.forEach((b, k) => { if (spots[k]) V6.ui.move(spots[k], b.x, b.y, b.w, b.h); });
      }
      return {
        show(view, params, info) {
          if (!spots.length) {
            ids().forEach((id, k) => {
              spots.push(V6.ui.hotspot(ctx.layer, {
                x: 0, y: 0, w: 8, h: 8, label: defs[id].title, plate: 'bottom', plateAlways: true,
                onEnter: () => { lit = k; }, onLeave: () => { if (lit === k) lit = -1; },
                onActivate: () => V6.go({ view: 'games', game: id })
              }));
            });
          }
          lay();
        },
        resize() { lay(); },
        frame(g, t) {
          const P = V6.skyPal ? V6.skyPal() : null;
          const W = V6.stage.W, H = V6.stage.H;
          const sky = P ? P.sky : ['#0c0c1d', '#121227', '#181932', '#1d1f3c', '#242746'];
          for (let k = 0; k < sky.length; k++) g.r(0, Math.floor((H * k) / sky.length), W, Math.ceil(H / sky.length) + 1, sky[k]);
          const s = V6.ui.safe();
          g.text('Games', Math.round(W / 2), s.top + 12, (P && P.text) || '#f3e1e3', { align: 'center' });
          boxes.forEach((b, k) => {
            const d = defs[b.id];
            g.r(b.x - 1, b.y - 1, b.w + 2, b.h + 2, V6.PAL.ink);
            g.r(b.x, b.y, b.w, b.h, V6.PAL.slate[1]);
            if (d && typeof d.preview === 'function') {
              g.push(0, 0, [b.x, b.y, b.w, b.h]);
              try { d.preview(g, b.x, b.y, b.w, b.h, t); } catch (e) { /* a preview never stops the choice */ }
              g.pop();
            } else g.text(d.title, b.x + Math.round(b.w / 2), b.y + Math.round(b.h / 2) - 4, V6.PAL.white, { align: 'center', size: 'small' });
            if (lit === k) g.box(b.x - 2, b.y - 2, b.w + 4, b.h + 4, V6.PAL.cream, true);
          });
        }
      };
    }
  });

  V6.games = { define, ids, has: id => !!defs[id], def: id => defs[id] || null, title: id => (defs[id] ? defs[id].title : id), best: bestOf, playing: () => runs.some(f => f()), list: () => ids().map(i => defs[i]) };
})();
