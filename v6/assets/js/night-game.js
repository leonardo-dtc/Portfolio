'use strict';
/* v6 · night-game.js: Night Shift, put together (rounds ten and eleven). V6.night.create(api) -> a game for games.js.
   The rules are night-rules.js's, the pictures night-set.js's and night-px.js's, the sound sound-night.js's, the words night.js's. This file
   has the windows, the hands (mouse, keys, touch), and the order in which things happen. It draws only the tablet's edge at the foot
   of the picture and, when they are turned on, the visual cues.

   PHASES     'title' (behind the title window), 'intro' (midnight strikes on a black screen), 'night' (a night, or the tutorial, which
              runs into the intro by itself), 'scare', 'dark' (behind the last window after it), 'dawn', 'day' (behind the last window).
   KINDS      'tutorial' | 'main' | 'custom'. want = { kind, seed, levels, mods, id } is what the next start begins.
   PICTURE    pic is the one that is on: V6.night.set ('3d') or V6.night.px ('pixel'), by V6.state.night3 (the Variations, ?shift=, the settings
              window). Both answer to the same calls, so nothing else in here knows which it is. Another one is dressed as the one before (dress())
              at any moment, and the night goes on. One that can't draw (no WebGL 2, a file that didn't come, an error) makes room for the other.
   EDGES      A mouse walks by touching an edge of the window: left the door, right the window, top the fire, bottom back to the middle, and from there
              the tablet. With the tablet up the bottom edge puts it down, and any other one puts it down and walks. It has to stay there for DWELL s, and it
              counts again only after it has left. With your hands full it waits for them. What counts is where the pointer is in the window, not what
              lies under it. Only in the middle the bar's two buttons, and the way down to them, are no edge, or the tablet would come up on the way.
   HANDS      Everything that holds has a name in `using` or `lighting` (a key, a pointer), so two fingers and a key get along:
              the thing is let go when the last of them is. `down` are the keys that are down right now, whatever they hold. After a pause the grip lasts a
              moment longer (GRACE), so nobody is caught by it. When the window loses the focus or the tab is hidden, everything is let go.
   BUTTONS    Real buttons over the picture, and none of them shows: the door, the window, and the fire (for a mouse where they are in the picture, for a
              finger the edges), the foot (back), the thing (whatever he stands at), the lantern, the tablet's edge, the five cameras, and Wind.
   KEPT       localStorage 'v6.night2' = { v: 2, won, stars: [ids], best: s, taught: 2 (this tutorial, not round ten's), easy, cues, press, dials }.
   FOR CHECKS ?night=1 | tutorial | custom, &seed=7, &levels=20,0,5,10 (backup, brace, case, resurfacer) starts it at once, &shift=pixel in the other picture.
              V6.instance('game-night')._night = { N, S, phase, kind, kept, press(what, v), go(want), fast (steps a frame), on(event), edge, down }. */
(function () {
  const V6 = window.V6 = window.V6 || {}, NIGHT = V6.night = V6.night || {}, doc = document;
  const KEY = 'v6.night2', OLD = 'v6.night', GRACE = 1.1, DWELL = 0.12, GUARD = 500, MAC = /Mac|iPhone|iPad/.test(navigator.platform || '');
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const FROM = { backup: 'glass', brace: 'door', case: 'cabin', resurfacer: 'chimney' };

  function el(tag, cls, text) { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function button(cls, text, fn) { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  const coarse = () => !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);

  /* a mouse has moved since this file came (it comes as the pointer nears the way in) */
  let moused = false; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') moused = true; }, true);

  function load() {
    const k = { v: 2, won: false, stars: [], best: 0, taught: false, easy: false, cues: false, press: false, dials: null };
    const read = n => { try { return JSON.parse(localStorage.getItem(n) || 'null'); } catch (e) { return null; } };
    const o = read(KEY), old = read(OLD);
    if (o && o.v === 2) { for (const n of ['won', 'easy', 'cues', 'press']) k[n] = !!o[n]; k.taught = o.taught === 2; k.best = +o.best || 0; if (Array.isArray(o.stars)) k.stars = o.stars.filter(s => typeof s === 'string'); if (o.dials && typeof o.dials === 'object') k.dials = o.dials; }
    else if (old && Array.isArray(old.won) && old.won[4] > 0) k.won = true;          // the fifth night of the game before this one
    return k;
  }

  NIGHT.create = function (api) {
    const W0 = NIGHT.words, P = V6.PAL, R = NIGHT.rules, A = NIGHT.sound, IDS = R.IDS;
    const layer = api.layer, focusEl = layer.querySelector('.game-focus'), win = layer.querySelector('.game-win'), bar = layer.querySelector('.game-bar');
    const kept = load(), keep = () => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign({}, kept, { taught: kept.taught ? 2 : 0 }))); } catch (e) { /* a private window */ } };
    const root = doc.documentElement;

    /* ================================================================ the two pictures */
    /* only the one that was chosen came with the game (journey.js, WITH). The other one is fetched when somebody asks for it, and until it's here the first one stays on */
    const FILES = { '3d': 'night3d', pixel: 'nightpx' }, broken = {}, failed = {}, other = k => (k === 'pixel' ? '3d' : 'pixel');
    let G = null, pic = null, kind = '', coming = '', onpic = null;
    const picture = k => (k === 'pixel' ? NIGHT.px : NIGHT.set);
    function can(k) {
      const p = picture(k); if (!p || broken[k] || !p.build || !p.draw) return false; G = NIGHT.gl || null;
      if (k === 'pixel') return !!p.room && !!p.cams && (!p.defs || IDS.every(id => p.defs[id])) && (!p.ok || !!p.ok());
      return !!G && !!NIGHT.figures && IDS.every(id => NIGHT.figures.get(id)) && (G.ok || G.why() === 'lost');
    }
    const away = k => !broken[k] && !can(k) && !!V6.load && !V6.load.ready(FILES[k]);          // it isn't here, but it could be
    function bring(k) {
      if (coming || failed[k] || !away(k)) return; coming = k;                 // once for each time it's asked for
      V6.load(FILES[k]).then(ok => { coming = ''; failed[k] = !ok; if (onScreen && phase !== 'scare') hang(); if (onpic) onpic(); });
    }
    const asked = () => (V6.state && V6.state.night3 === 'pixel' ? 'pixel' : '3d');
    const choose = () => { const a = asked(), b = other(a); return can(a) ? a : can(b) ? b : ''; };

    /* neither of them: a plain window, and the way back */
    if (!choose()) return {
      cant: true,                                                // games.js: nothing to start
      reset() {}, update() {}, draw(g) { g.clear(P.slate[0]); },
      window(w, mode) { for (const c of w.children) c.hidden = true; const h = w.querySelector('.game-win-title'); h.hidden = false; const l = w.querySelector('.game-win-line'); l.textContent = W0.cant; l.hidden = false; const b = button('btn btn--go', W0.out, () => V6.go(api.def.out.go)), a = w.querySelector('.game-actions'); a.hidden = false; a.replaceChildren(b); return b; }
    };
    /** the picture that should be on, if it isn't. true: it has just come on, and stands as the night does */
    function hang() {
      if (asked() !== kind) bring(asked());
      const k = choose() || kind; if (k === kind) return false;
      const was = pic; pic = picture(k); kind = k;
      if (was) { was.onstep = was.onlog = null; if (was.rest) was.rest(); if (was === NIGHT.set && G) G.rest(); }
      if (pic === NIGHT.set) G.wake();
      pic.onstep = () => { if (V6.motion && onScreen && (phase === 'night' || phase === 'dawn') && !(S && S.mods.deaf)) V6.sound.play('night.step', { gain: 0.9, cloth: false }); };      // a step sounds as the foot lands
      pic.area = Z.area; for (const c of R.CAMS) V6.ui.relabel(B[c], (pic.camNames || {})[c] || c);
      if (gal) gal.sized = ''; boxT = 0;
      try { if (!pic.isBuilt()) pic.build(G); dress(); } catch (e) { broken[k] = true; if (!choose() && !away(other(k))) throw e; console.error(e); swap(); }
      return true;
    }
    /** what is on at this moment, in a picture that knows nothing of it yet */
    function dress() {
      if (phase === 'title') return scenery();
      if (phase === 'dark') return embers();
      if (phase === 'dawn' || phase === 'day') { pic.reset(); pic.state({ stars: kept.stars.length }); if (phase === 'day' || dawnT > 0) { morning(); dawnStep(0); } pic.snap(); return; }
      pic.reset(); if (!S) return; pic.state({ stars: kept.stars.length, dark: phase === 'intro' ? 1 : 0, clock: short }); if (!S.lesson || S.lesson.id === 'end') pic.state({ lamp: 0 });
      pic.follow(S); pic.snap();
    }
    /** a picture that breaks makes room for the other one */
    function safely(f, g) { if (broken[kind]) return false; try { return f(g); } catch (e) { console.error(e); broken[kind] = true; if (!choose() && !away(other(kind))) throw e; swap(); return false; } }
    function swap() { if (choose()) hang(); else bring(other(kind)); }                          // dark until it has come

    let phase = 'title', page = 'main', want = null, now = null, N = null, S = null, fresh = false, fast = 1, listen = null;
    let clockT = 0, dawnT = 0, endT = 0, sc = null, last = null, lossRow = 0, shown = null, short = '12:00', wasMode = 'title', lastDraw = 0, onScreen = false, creepAt = -9, creepTo = 'back';
    const evs = [];

    /* ================================================================ the start of things */
    const mods = () => ({ easy: kept.easy, once: kept.press });
    const plain = kind => ({ kind, seed: (Math.random() * 2 ** 32) >>> 0, levels: null, mods: {}, id: null });
    function begin() {
      fresh = false; if (moused && hand === 'keys') hand = 'mouse';
      const w = now = want || (kept.taught ? plain('main') : plain('tutorial')); want = null;
      letGo(); evs.length = 0; last = null; sc = null; card(''); tell('');
      pic.reset(); pic.state({ stars: kept.stars.length }); A.quiet(0.15);
      A.start();
      if (w.kind === 'tutorial') { N = R.tutorial({ seed: w.seed, mods: mods(), say: how() }); S = N.S; phase = 'night'; clockT = 0; pic.state({ dark: 1 }); }
      else midnight(w, true);
      showTime();
    }
    /** twelve o'clock: a black screen, the clock, and then the room. strike: the clock has not begun to strike yet */
    function midnight(w, strike) {
      N = R.night({ seed: w.seed, levels: w.levels || undefined, mods: Object.assign(mods(), w.mods) }); S = N.S; evs.length = 0; tell('');
      phase = 'intro'; clockT = 0; pic.state({ dark: 1, lamp: 0 });
      card(W0hour(0)); if (strike && !S.mods.deaf) V6.sound.play('night.twelve');
      showTime();
    }
    const INTRO = { black: 1.5, fade: 1.3 };
    const W0hour = h => R.words.hours[h];
    function again() { want = Object.assign({}, now, { seed: (Math.random() * 2 ** 32) >>> 0 }); api.start(); }
    function go(w) { want = Object.assign(plain(w.kind || 'main'), w); if (want.seed === undefined) want.seed = 1; api.start(); }
    /** the clock in the bar, and on the mantel: minutes after midnight, and before it below 0 */
    function showTime() {
      const q = S && (S.over ? R.time(S.t) : S.clock), n = !S || phase === 'title' ? 0 : phase === 'dawn' || phase === 'day' ? 360 : q.h * 60 + q.m;
      if (n !== shown) { shown = n; short = api.def.format(n).replace(/ .*/, ''); api.score(n); }
    }

    /* ================================================================ the hands */
    const using = new Set(), lighting = new Set(), down = new Set(); let grace = 0;
    /* what he plays with: 'mouse' | 'keys' (he walks with the arrow keys, or no mouse has moved yet) | 'touch'. The tutorial's words and the size of the buttons go by it */
    let hand = coarse() ? 'touch' : moused ? 'mouse' : 'keys', travel = 0;
    const finger = () => hand === 'touch', how = () => ({ touch: hand === 'touch', keys: hand === 'keys', once: kept.press });
    function by(h) { if (h === hand) return; const was = finger(); hand = h; travel = 0; if (finger() !== was && onScreen) { looking = false; layout(); } }
    const live = () => N && !S.over && (phase === 'night' || phase === 'intro') && api.mode() === 'play';
    const press = (a, v) => { if (N && !S.over) N.press(a, v); };
    const up = () => S.tablet.want || S.tablet.k > 0; let wasUp = false;
    function use(who, on) {
      if (S && S.mods.once) { if (on) press('use', true); return; }
      if (on) { using.add(who); grace = 0; press('use', true); } else if (using.delete(who) && !using.size) press('use', false);
    }
    function light(who, on) {
      if (!S || S.mods.dark) return;
      if (S.mods.once) { if (on && !up()) press('beam', !S.you.beam); return; }
      if (on) { lighting.add(who); if (!up()) press('beam', true); } else if (lighting.delete(who) && !lighting.size) press('beam', false);
    }
    /** "Press once" was turned on or off in a pause. What he holds he goes on holding: turned on, until he presses again; turned off, for as long as any grip lasts
        after a pause (grace) */
    function hands() { if (S.mods.once && !kept.press) grace = GRACE; S.mods.once = kept.press; }
    function letGo() { using.clear(); lighting.clear(); grace = 0; held = null; lit = false; }
    /** what is still held goes on where it left off: after a pause, and when the tablet has come up or gone down under it */
    function regrip() {
      if (!S || S.over || S.mods.once) return;
      for (const c of down) if (USE.test(c)) using.add(c); else if (BEAM.test(c)) lighting.add(c);
      if (using.size) { grace = 0; press('use', true); } if (lighting.size && !up() && !S.mods.dark) press('beam', true);
    }
    const DIR = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' };
    const USE = /^(ShiftLeft|ShiftRight|Space|Enter|NumpadEnter|KeyZ)$/, BEAM = /^(ControlLeft|ControlRight|KeyF|KeyX)$/, PRESS = /^(Space|Enter|NumpadEnter|KeyZ)$/, MODS = /^(Shift|Control)/;
    const walk = to => press('go', to);
    function lift(on) { if (live()) press('tablet', on); }
    let closing = -1e9;
    function key(ev) {
      const c = ev.code, r = ev.repeat;
      /* Ctrl is the lantern, but Ctrl with a letter or a number is the browser's */
      if (ev.ctrlKey && /^(Key|Digit)/.test(c)) { if (c === 'KeyW' && !MAC && live()) closing = performance.now(); return false; }
      if (!N || !live()) return phase === 'scare' ? c !== 'Escape' && c !== 'KeyP' : phase === 'dawn' ? dawnKey(ev) : false;
      if (USE.test(c) || BEAM.test(c)) down.add(c);
      if (DIR[c]) { if (!r) { by('keys'); looking = false; if (S.tablet.want) { if (DIR[c] === 'left' || DIR[c] === 'right') press('cam', DIR[c] === 'left' ? -1 : 1); else if (DIR[c] === 'down') lift(false); } else walk(DIR[c]); } return true; }
      if (USE.test(c)) { if ((!r || grace > 0) && !(r && S.mods.once)) use(c, true); return true; }
      if (BEAM.test(c)) { if ((!r || grace > 0) && !(r && S.mods.once)) light(c, true); return true; }
      if (c === 'KeyT') { if (!r) lift(); return true; }
      if (/^Digit[1-5]$/.test(c) && S.tablet.want) { if (!r) press('cam', R.CAMS[c[5] - 1]); return true; }
      return false;
    }
    function keyup(ev) { const c = ev.code; if (USE.test(c)) { use(c, false); return true; } if (BEAM.test(c)) { light(c, false); return true; } return false; }
    /* a key that comes up while nobody asks (a window is open, or Cmd is down, which swallows it) is up all the same */
    addEventListener('keyup', e => { if (!onScreen) return; down.delete(e.code); if (/^(Meta|OS)/.test(e.code)) for (const c of [...down]) if (!MODS.test(c)) lost(c); }, true);
    function lost(c) { down.delete(c); if (using.has(c)) use(c, false); if (lighting.has(c)) light(c, false); }
    /* out of the window, or out of sight: whatever comes up now, nobody hears. (games.js pauses, and changed('pause') lets go of the rest) */
    addEventListener('blur', () => down.clear()); doc.addEventListener('visibilitychange', () => { if (doc.hidden) down.clear(); });
    /* Ctrl + W closes a tab on Windows, and W walks to the fire: ask before the night is gone. Ctrl and the wheel would make the page larger */
    addEventListener('beforeunload', e => { if (onScreen && live() && performance.now() - closing < 1000) e.preventDefault(); });
    layer.addEventListener('wheel', e => { if (e.ctrlKey && onScreen && api.mode() === 'play') e.preventDefault(); }, { passive: false });

    /* ---------------------------------------------------------------- the mouse: where it is, and the edges */
    const E = { at: null, since: 0, spent: false, x: -1, y: -1, dx: 0, dy: 0, buttons: 0, fired: -1e9, did: -9, lesson: '' }, look = [0, 0]; let looking = false, gt = 0;      // gt: s of play; the edges count in it
    /** which edge a point of the window lies on. The bottom one begins at the tablet's edge and goes on under the bar; the others are strips */
    const side = () => clamp(innerWidth * 0.035, 26, 60), top = () => clamp(innerHeight * 0.05, 26, 48), foot = () => (Z.bar.y - 2) * (V6.stage.px || 1);
    const edgeOf = (x, y) => (y >= foot() ? 'bottom' : x <= side() ? 'left' : x >= innerWidth - side() ? 'right' : y <= top() ? 'top' : null);
    const WALKS = { left: 'door', right: 'window', top: 'fire' };
    /** in the middle the two buttons of the bar, and the way straight down to them, are no edge: he wants to pause or to leave, not the tablet */
    function barred(x) { for (const b of bar.querySelectorAll('button')) { const q = b.getBoundingClientRect(); if (q.width && x >= q.left - 6 && x <= q.right + 6) return true; } return false; }
    /** the edge under the pointer, with what lies there counted in */
    function edgeAt(x, y, on) {
      const near = n => !!(on && on.closest && on.closest(n));
      if (near('.night-skip, .hud')) return null;
      const e = edgeOf(x, y); if (e !== 'bottom') return near('.night-b--cam, .game-ui button') ? null : e;
      return S && S.you.goal === 'middle' && !S.tablet.want && !(E.at === 'bottom' && E.spent) && barred(x) ? null : e;
    }
    /** would this edge do anything now? */
    function leads(e) {
      if (!e || !live() || phase !== 'night') return false; const y = S.you;
      if (S.tablet.want) return e === 'bottom' || !S.lesson || lessonLets('tablet down'); if (e === 'bottom') return y.goal !== 'middle' || S.tablet.dead <= 0;
      return y.goal !== WALKS[e] && (y.goal === 'middle' || y.at === null);
    }
    /** the tutorial, right now: does it let that happen? In the pause after a step the next one counts */
    function lessonLets(what) { const st = R.TUTORIAL[S.lesson.i + (S.lesson.done ? 1 : 0)]; return !!st && !!st.may && st.may.includes(what); }
    /** the pointer lies on an edge for the first time */
    function touchEdge(e) { if (e === E.at) return; E.at = e; E.since = gt; E.spent = false; }
    function edges() {
      if (S.lesson && S.lesson.id !== E.lesson) { E.lesson = S.lesson.id; if (E.spent && gt - E.did > 0.3) { E.spent = false; E.since = gt + 0.6; } }      // the next step may ask for the edge it rests on
      if (!E.at || E.spent || E.buttons || gt - E.since < DWELL || hand === 'touch') return;
      if (S.tablet.want ? E.at !== 'bottom' && S.you.hold && !S.mods.once : S.tablet.k > 0 || S.you.hold && !S.mods.once) return;               // as soon as his hands are free
      E.spent = true; if (!leads(E.at)) return; E.fired = performance.now(); E.did = gt; by('mouse');
      if (E.at !== 'bottom') { if (S.tablet.want) lift(false); if (!S.tablet.want) walk(WALKS[E.at]); }          // the rules keep the walk until the tablet is away
      else if (S.tablet.want) lift(false); else if (S.you.goal !== 'middle') walk('middle'); else lift(true);
    }
    /** the mouse has moved, or has left the window: then the edge it left over is the one it lies on */
    function mouse(e, left) {
      const ev = e.ev; let x = ev.clientX, y = ev.clientY;
      if (E.x >= 0) { const dx = x - E.x, dy = y - E.y; if (Math.abs(dx) + Math.abs(dy) > 0.5) { E.dx = dx; E.dy = dy; travel += Math.abs(dx) + Math.abs(dy); } }
      if (left) {
        /* a quick hand is gone between two reports: on along the way it had */
        const W = innerWidth, H = innerHeight; if (x > 0 && x < W - 1 && y > 0 && y < H - 1) { const tx = E.dx > 0 ? (W - x) / E.dx : E.dx < 0 ? -x / E.dx : 1e9, ty = E.dy > 0 ? (H - y) / E.dy : E.dy < 0 ? -y / E.dy : 1e9; if (tx < ty) x = E.dx > 0 ? W : 0; else if (ty < 1e9) y = E.dy > 0 ? H : 0; }
        const d = [['left', x], ['right', W - x], ['top', y], ['bottom', H - y]].sort((a, b) => a[1] - b[1])[0]; touchEdge(d[1] <= side() ? d[0] : edgeOf(x, y));
      } else touchEdge(edgeAt(x, y, ev.target));
      E.x = x; E.y = y; if (travel > 40 && hand !== 'mouse') by('mouse');
      const s = side(), t = top(), b = foot(); look[0] = clamp((x - s) / Math.max(1, innerWidth - 2 * s) * 2 - 1, -1, 1); look[1] = clamp((y - t) / Math.max(1, b - t) * 2 - 1, -1, 1); if (travel > 3) looking = true;
      /* nothing comes up unseen: a button or a key that went up where nobody heard it */
      if (!ev.buttons) { chord(ev); use('p' + ev.pointerId, false); light('right', false); if (S && !S.mods.once) for (const c of [...down]) if (/^Shift/.test(c) && !ev.shiftKey || /^Control/.test(c) && !ev.ctrlKey) lost(c); }
    }

    /* ================================================================ the buttons over the picture */
    const ui = el('div', 'night-ui'); focusEl.after(ui);
    ui.addEventListener('focusin', e => e.stopPropagation());            // these are the game: the frame does not pause for them
    const refocus = () => focusEl.focus({ preventScroll: true });
    const B = {}, SEAT = {}, DOES = {};
    /** Ctrl and a click on a Mac: some browsers call that the right button. With the lantern on it is still a click */
    const menuClick = e => MAC && e.button === 2 && e.ctrlKey;
    /** down(id), up(id): a pointer or a key on it. Without up it is a click */
    function spot(name, cls, label, downFn, upFn) {
      DOES[name] = { down: downFn, up: upFn };
      const b = B[name] = V6.ui.hotspot(ui, { x: 0, y: 0, w: 8, h: 8, label, plate: 'none', className: 'night-b ' + cls }); b.hidden = true; b.dataset.spot = name;
      b.addEventListener('pointerdown', e => {
        if (e.button && !menuClick(e)) return;
        if (e.cancelable) e.preventDefault(); refocus(); by(e.pointerType === 'mouse' ? 'mouse' : 'touch');
        if (e.pointerType === 'mouse') held = { name, id: 'p' + e.pointerId, menu: e.button === 2 };
        if (upFn) { b.classList.add('is-held'); try { b.setPointerCapture(e.pointerId); } catch (err) { /* a made-up pointer */ } }
        downFn('p' + e.pointerId, e);
      });
      const off = e => { if (upFn) { b.classList.remove('is-held'); upFn('p' + e.pointerId); } };
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, off);
      b.addEventListener('contextmenu', e => e.preventDefault());
      /* a click that didn't begin here doesn't count: a finger that comes off the lantern would press what lies under it */
      b.addEventListener('click', e => { if (!e.detail && !upFn) downFn('k', e); if (e.detail) refocus(); });
      b.addEventListener('keydown', e => { if (!PRESS.test(e.code)) return; e.stopPropagation(); if (!upFn || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); if (!e.repeat) downFn('k' + e.code, e); });
      b.addEventListener('keyup', e => { if (upFn && PRESS.test(e.code)) { e.preventDefault(); e.stopPropagation(); upFn('k' + e.code); } });
      return b;
    }
    /* The two buttons of a mouse, each by itself. Only the first one that goes down is a pointerdown, and only the last one that comes up is a pointerup: what
       happens in between is in the `buttons` of a pointermove. 1: the thing he pressed it on. 2: the lantern, anywhere in the picture */
    let held = null, lit = false;
    function chord(e) {
      const menu = held ? held.menu : MAC && e.ctrlKey, left = e.buttons & 1 || menu && e.buttons & 2, right = e.buttons & 2 && !menu, turned = e.type === 'pointerdown' || e.button === 2;
      E.buttons = e.buttons;
      if (!left && held) { const h = held; held = null; B[h.name].classList.remove('is-held'); if (DOES[h.name].up) DOES[h.name].up(h.id); }
      if (!right && lit) { lit = false; light('right', false); }
      if (!live() || !layer.contains(e.target)) return;
      if (right && !lit && (turned || !S.mods.once)) { lit = true; light('right', true); }
      /* the left one goes down while the right one is */
      if (left && !held && e.type === 'pointermove' && e.button === 0) {
        const b = doc.elementsFromPoint(e.clientX, e.clientY).find(n => n.classList.contains('night-b')), d = b && DOES[b.dataset.spot]; if (!d) return;
        held = { name: b.dataset.spot, id: 'p' + e.pointerId, menu: false }; by('mouse'); if (d.up) b.classList.add('is-held'); d.down(held.id, e);
      }
    }
    for (const n of ['pointerdown', 'pointermove', 'pointerup']) addEventListener(n, e => { if (onScreen && e.pointerType === 'mouse') chord(e); }, true);
    const L0 = W0.labels;
    spot('door', 'night-b--left', L0.door, () => walk('door'));
    spot('window', 'night-b--right', L0.window, () => walk('window'));
    spot('back', 'night-b--down', L0.middle, () => { E.spent = true; walk('middle'); });
    spot('fire', 'night-b--up', L0.fire, () => walk('fire'));
    spot('thing', 'night-b--thing', '', id => use(id, true), id => use(id, false));
    spot('lantern', 'night-b--thing', L0.lantern, id => light(id, true), id => light(id, false));
    spot('tablet', 'night-b--tablet', L0.tablet, (id, e) => { if (e.pointerType === 'mouse') { if (performance.now() - E.fired < 600) return; E.spent = true; } bottom(); });      // the mouse was here already, and has just lifted it
    for (const c of R.CAMS) spot(c, 'night-b--cam', c, () => press('cam', c));
    spot('wind', 'night-b--cam', W0.use.wind, id => use(id, true), id => use(id, false));
    addEventListener('pointerup', e => { if (e.pointerType === 'mouse') E.since = Math.max(E.since, gt); });
    /** a press on the tablet's edge. While the tutorial only wants him back in the middle, it is the bottom edge and nothing else */
    function bottom() { if (S.lesson && !S.tablet.want && S.you.goal !== 'middle' && !lessonLets('tablet up') && lessonLets('middle')) walk('middle'); else lift(); }
    /* for a finger the bottom edge goes on over the bar, wherever there is no button */
    bar.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || !live() || phase !== 'night' || e.target.closest('button')) return; if (e.cancelable) e.preventDefault(); refocus(); by('touch'); if (!S.tablet.want && S.you.goal !== 'middle') walk('middle'); else lift(); });
    /* no menu ever opens over the game */
    layer.addEventListener('contextmenu', e => { if (onScreen) e.preventDefault(); });

    const say = el('div', 'night-say'), sayP = el('p', 'night-say-p'), skip = button('btn night-skip', W0.skip, () => { if (S && S.lesson) N.skip(); refocus(); });
    sayP.setAttribute('role', 'status'); say.append(sayP, skip); say.hidden = true; ui.append(say);
    const cardEl = el('p', 'night-card'); cardEl.hidden = true; cardEl.setAttribute('aria-hidden', 'true'); ui.append(cardEl);
    function card(t) { cardEl.hidden = !t; if (t && cardEl.textContent !== t) cardEl.textContent = t; cardEl.classList.remove('is-going'); }
    let told = '';
    function tell(t) { if (t === told) return; told = t; if (t) sayP.textContent = t; say.hidden = !t; }

    /** where they are, in art px. Under a finger nothing is smaller than 44 CSS px */
    function seat(name, x, y, w, h) {
      const q = SEAT[name] || (SEAT[name] = [-1, 0, 0, 0]); x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
      if (q[0] === x && q[1] === y && q[2] === w && q[3] === h) return; q[0] = x; q[1] = y; q[2] = w; q[3] = h; V6.place(B[name], x, y, w, h);
    }
    const Z = { bar: { x: 0, y: 0, w: 0, h: 0 }, foot: 0, side: 0, x: 0, w: 0, h: 0, hit: 0, area: { x: 0, y: 0, w: 0, h: 0 } };
    /* on a phone on its side the site's own bar is away while the game runs: the tablet may use that strip, or what's left of it under the tutorial's two lines */
    function tabletRoom() { const up = Z.low ? Math.max(0, Z.top - (S && S.lesson ? Math.ceil(54 / (V6.stage.px || 1)) : 3)) : 0; Z.area.y = Z.top - up; Z.area.h = Z.high + up; }
    function layout() {
      const a = api.area, px = V6.stage.px || 1, W = api.W, c = finger(), min = Math.ceil((c ? 44 : 28) / px), y1 = a.y + a.h + 3, b = Z.bar;
      Z.side = Math.max(min, Math.round(W * 0.17));
      b.w = clamp(Math.round(a.w * 0.42), 84, 170) & ~1; b.h = 10; b.x = Math.round(a.x + (a.w - b.w) / 2); b.y = y1 - b.h;
      const hit = Math.max(min, b.h); Z.foot = Math.max(min, Math.round(a.h * (c ? 0.17 : 0.1)));
      Z.area.x = a.x; Z.area.y = a.y; Z.area.w = a.w; Z.area.h = a.h - 9; if (pic) pic.area = Z.area;       // the tablet stands clear of its own edge
      root.style.setProperty('--night-foot', Math.round(innerHeight - bar.getBoundingClientRect().top) + 'px');      // the custom night's window ends above the bar
      Z.top = a.y; Z.high = a.h - 9; Z.low = a.h < 160 && a.w > a.h * 1.9; tabletRoom();
      const yf = y1 - hit - (c ? Z.foot : 0);
      seat('back', 0, yf, W, y1 - yf);
      Z.x = Z.side; Z.w = W - Z.side * 2; Z.h = yf; Z.hit = hit; seat('tablet', b.x - 4, y1 - hit, b.w + 8, hit); boxT = 0;
    }
    const edgeW = () => Math.max(14, Math.round(side() / (V6.stage.px || 1)));
    const vis = (n, on) => { if (B[n].hidden === on) B[n].hidden = !on; };
    let thingWas = '', camWas = '', tabWas = null, goalWas = '', boxT = 0, boxes = {}, edgeWas = '';
    /** a thing of the middle's picture as a button, with a little room round it. false: it isn't in the picture */
    function seatBox(name, b) { const m = 4, x0 = b ? Math.max(0, b.x - m) : 0, x1 = b ? Math.min(api.W, b.x + b.w + m) : 0, y0 = b ? Math.max(0, b.y - m) : 0, y1 = b ? Math.min(Z.h, b.y + b.h + m) : 0; if (x1 - x0 < 14 || y1 - y0 < 14) return false; seat(name, x0, y0, x1 - x0, y1 - y0); return true; }
    function buttons() {
      const on = live() && phase === 'night' && !(S.lesson && S.lesson.id === 'end'), tab = on && up(), room = on && !tab, g = S && S.you.goal, tip = finger(), mid = g === 'middle';
      if (room) {
        if (g !== goalWas || boxT-- <= 0) { goalWas = g; boxT = 3; boxes = pic.boxes(mid ? 'middle' : g) || {}; if (!boxes.lantern) { const q = pic.boxes('lantern'); boxes.lantern = q && q.lantern || null; } }      // where they are now: the head turns
        /* a finger: the edges, everywhere. From the middle the fire is the whole of what he sees; from any other place the top edge leads there. At the door there is no edge
           to the left any more, and at the window none to the right: the thing takes that strip, so a finger that tapped it to walk there can hold on it.
           A mouse: the three things where they are in the picture (its edges do the rest), and at a place the whole picture is the thing */
        const x0 = g === 'door' || !tip ? 0 : Z.x, x1 = g === 'window' || !tip ? api.W : Z.x + Z.w, strip = g === 'fire' || !tip ? 0 : Math.round(Math.min(Math.max(Z.foot, 64 / (V6.stage.px || 1)), Z.h * 0.28));
        if (tip) { seat('door', 0, 0, Z.side, Z.h); seat('window', api.W - Z.side, 0, Z.side, Z.h); seat('fire', x0, 0, x1 - x0, mid ? Z.h : strip); for (const n of ['door', 'window', 'fire']) vis(n, g !== n); }
        else for (const n of ['door', 'window', 'fire']) vis(n, mid && (seatBox(n, boxes[n]) || n !== 'fire' && seatBox(n, { x: n === 'door' ? 0 : api.W - edgeW(), y: Z.area.y, w: edgeW(), h: Z.h - Z.area.y })));      // out of the picture: a strip at that side, or nobody who can't see it would find it
        seat('thing', x0, strip, x1 - x0, Z.h - strip);
        const what = mid ? 'middle' : (N.does() || g); if (what !== thingWas) { thingWas = what; if (W0.use[what]) V6.ui.relabel(B.thing, W0.use[what]); }
      } else for (const n of ['door', 'window', 'fire']) vis(n, false);
      vis('back', room && !mid); vis('thing', room && !mid); vis('tablet', on);
      /* the lantern: in his hand, and for a finger never smaller than one. Where the picture has none it is at the right, over the foot */
      const px = V6.stage.px || 1, m = Math.ceil((tip ? 56 : 36) / px), lb = room && !S.mods.dark ? boxes.lantern || (tip && !mid ? { x: api.W - m - 4, y: Z.h - m, w: m, h: m } : null) : null; vis('lantern', !!lb);
      if (lb) { const w = Math.max(lb.w, m), h = Math.max(lb.h, m); seat('lantern', clamp(lb.x + lb.w / 2 - w / 2, 0, api.W - w), Math.min(lb.y + lb.h / 2 - h / 2, Z.bar.y + 6 - h), w, h); }
      const t = on && S.tablet.want; if (t !== tabWas) { tabWas = t; V6.ui.relabel(B.tablet, t ? L0.lower : L0.tablet); }
      const cams = tab && S.tablet.up, b = cams ? pic.boxes('tablet') : null; if (cams) for (const c of R.CAMS) if (b[c]) seat(c, b[c].x, b[c].y, b[c].w, b[c].h);
      for (const c of R.CAMS) vis(c, !!cams && !!b[c]);
      const wb = cams && S.tablet.cam === 'cabin' && b.wind; vis('wind', !!wb); if (wb) { const k = Math.ceil((tip ? 44 : 28) / px), w = Math.max(wb.w, k), h = Math.max(wb.h, k); seat('wind', wb.x + wb.w / 2 - w / 2, wb.y + wb.h / 2 - h / 2, w, h); }
      const cam = cams ? S.tablet.cam : ''; if (cam !== camWas) { camWas = cam; for (const c of R.CAMS) B[c].setAttribute('aria-pressed', String(c === cam)); }
      const e = on && hand === 'mouse' && E.at && !E.spent && leads(E.at) ? E.at : ''; if (e !== edgeWas) { edgeWas = e; if (e) root.dataset.nightEdge = e; else delete root.dataset.nightEdge; }
    }

    /* the pointers over the edges: the site's own arrow, turned */
    function cursors() {
      const rows = { left: ['.....kk..', '....kck..', '...kcck..', '..kccckkk', '.kccccccc', 'kcccccccc', '.kccccccc', '..kccckkk', '...kcck..', '....kck..', '.....kk..'], down: ['...kcccck..', '...kcccck..', '...kcccck..', 'kkkkcccckkkk', 'kcccccccccck', '.kcccccccck.', '..kcccccck..', '...kcccck...', '....kcck....', '.....kk.....'] };
      rows.down = ['....kccck....', '....kccck....', '....kccck....', 'kkkkkccckkkkk', '.kcccccccccck', '..kccccccck..', '...kccccck...', '....kccck....', '.....kck.....', '......k......'].map(s => s.slice(0, 13));
      rows.right = rows.left.map(r => [...r].reverse().join('')); rows.up = rows.down.slice().reverse();
      for (const n in rows) {
        const w = Math.max(...rows[n].map(r => r.length)), s = V6.sprite(rows[n].map(r => r.padEnd(w, '.')), { k: P.ink, c: P.white }), u = V6.toDataURL(s, 2);
        root.style.setProperty('--n-' + n, 'url("' + u + '") ' + Math.round(s.W || w) + ' ' + rows[n].length + ', pointer');
      }
    }
    try { cursors(); } catch (e) { /* the hand, then */ }

    /* ================================================================ one step of the night */
    function update(dt) {
      if (fresh) begin();
      if (phase === 'intro') { clockT += dt; if (clockT >= INTRO.black) { phase = 'night'; cardEl.classList.add('is-going'); } else return; }
      if (phase !== 'night') return;
      if (grace > 0) { grace -= dt; if (grace <= 0 && !using.size && !S.mods.once) press('use', false); if (grace <= 0 && !lighting.size && !S.mods.once) press('beam', false); }
      for (let i = 0; i < fast && phase === 'night'; i++) {
        clockT += dt; gt += dt;
        const list = N.step(R.K.STEP);
        for (let k = 0; k < list.length; k++) { const e = list[k]; evs.push(e); pic.event(e); happened(e); if (listen) listen(e); }
        if (S && !S.over) { const u = up(); if (wasUp && !u) regrip(); wasUp = u; }      // the light he holds comes back as soon as the tablet is away
      }
    }
    function happened(e) {
      switch (e.name) {
        case 'hour': api.say(W0hour(e.hour)); break;
        case 'tablet': if (e.what === 'dead' || e.what === 'ready') api.say(W0.say[e.what]); else if (e.what === 'up') regrip(); break;
        case 'cam': regrip(); break;
        case 'oops': oops = e.text ? { why: e.why, text: e.text } : oops; break;
        case 'loose': api.say(W0.say.loose); break;
        case 'creep': creepAt = clockT; creepTo = e.side < -0.35 ? 'left' : e.side > 0.35 ? 'right' : 'back'; break;
        case 'lamp': kept.taught = true; keep(); break;
        case 'strike': card(W0hour(0)); pic.state({ dark: 1 }); break;
        case 'midnight': { const w = now = plain('main'); A.start(); midnight(w, false); clockT = INTRO.black - 0.5; break; }
        case 'won': won(); break;
        case 'caught': caught(e); break;
      }
    }

    /* ================================================================ caught, and the morning */
    function caught(e) {
      letGo(); lossRow++;
      const better = now.kind === 'main' && S.t > kept.best, had = kept.best; if (better) { kept.best = S.t; keep(); }
      last = { won: false, id: e.id, why: e.why, at: S.over.at, t: S.t, had, better };
      showTime(); pic.state({ clock: short }); phase = 'scare'; card(''); root.classList.add('night-scare');
      sc = safely(() => pic.scare(e.id, { from: FROM[e.id], sound: !S.mods.deaf })); if (!sc) finish();
    }
    function won() {
      letGo(); lossRow = 0;
      const first = now.kind === 'main' && !kept.won, star = now.id && !kept.stars.includes(now.id) ? now.id : null;
      if (now.kind === 'main') { kept.won = true; kept.best = Math.max(kept.best, S.t); } if (star) kept.stars.push(star); keep();
      last = { won: true, first, star, t: S.t, loose: S.case.place === 'loose' }; phase = 'dawn'; dawnT = 0; D.spot = S.you.spot; D.p = S.you.p; D.goal = 'middle';
      showTime(); api.say(W0.won); walkIs = 0;
    }
    /* 6 a.m.: they are gone. He looks out of the window at the first light, and then the door stands open on the snow */
    const D = { spot: 'fire', p: 0, goal: 'middle' }, WALK = R.K.walk; let walkIs = 0;
    const PLAN = [['window', 1.2, 4.6], ['door', 1, 99]];             // where to, s before he goes, s he stays
    /** they are gone, all of them. The Case is shut on the table again, unless it got out */
    function morning() { for (const id of IDS) if (id !== 'case') pic.put(id, null); pic.put('case', last && last.loose ? null : 'shut'); }
    function dawnStep(dt) {
      const calm = !V6.motion; if (dawnT === 0) { morning(); walkIs = 0; D.wait = PLAN[0][1]; if (calm) { D.spot = 'door'; D.p = 1; D.goal = 'door'; walkIs = 2; dawnT = 8; } }
      dawnT += dt; const b = pic.figs.backup; if ((!b || b.hide) && (calm || walkIs > 0 || D.spot === 'window' && D.p > 0.9)) pic.put('backup', 'asleep');      // it's there when he turns round from the window
      if (walkIs < 2) {
        const [to, , stay] = PLAN[walkIs];
        if (D.goal === 'middle') { D.p = Math.max(0, D.p - dt / WALK[D.spot]); if (D.p === 0 && (D.wait -= dt) <= 0) { D.goal = D.spot = to; } }
        else if (D.p < 1) { D.p = Math.min(1, D.p + dt / WALK[D.spot] * 0.75); if (D.p === 1) { D.wait = stay; if (to === 'door') { walkIs = 2; dawnT = Math.max(dawnT, 8); } } }
        else if ((D.wait -= dt) <= 0) { walkIs++; D.goal = 'middle'; D.wait = PLAN[walkIs][1]; }
      }
      pic.state({ spot: D.spot, p: D.p, goal: D.goal, use: null, beam: 0, lantern: false, crack: 0, shutters: 0, tablet: 0, storm: Math.max(0, S.storm - dawnT / 5), feet: 0, soot: 0, couch: false, mask: false, stranger: false, breath: 0, look: null, swing: Math.sin(dawnT * 3.2), fire: 0.36, hour: 6, clock: '6:00', wind: 0, dark: 0,
        dawn: calm ? 1 : smooth((dawnT + 0.6) / 7), door: walkIs === 2 && dawnT > 8.4 || calm ? 1 : 0 });
      if (dawnT > (calm ? 8.2 : 12.4) && phase === 'dawn') finish();
    }
    function dawnKey(ev) { if (ev.code === 'Escape' || ev.code === 'KeyP') return false; if (!ev.repeat && !MODS.test(ev.code) && dawnT > 1) finish(); return true; }
    /** after a loss: the room as it is now, with the one that got you beside the embers */
    function embers() { pic.reset(); pic.state({ place: 'middle', fire: 0.07, lantern: false, stars: kept.stars.length, dark: 1, hour: S.over.hour, clock: short }); pic.put(last.id, 'after'); pic.snap(); }
    function finish() {
      phase = last.won ? 'day' : 'dark'; page = 'main'; overAt = performance.now(); root.classList.remove('night-scare');
      if (!last.won) { embers(); endT = 0; }
      api.over({ score: shown, counts: false, won: last.won });
      if (last.won) { if (V6.secrets && V6.secrets.find) V6.secrets.find('dawn'); api.say(W0.won + ' ' + wonLines().join(' ')); }
      else api.say(caughtLines().join(' '));
    }

    /* ================================================================ the windows (games.js opens them, this fills them) */
    const box = el('div', 'night-page'); win.querySelector('.game-win-title').after(box);
    const time = t => R.time(t).text;
    const line = (t, cls) => el('p', 'game-win-line' + (cls ? ' ' + cls : ''), t);
    /* what was still on its way from the night presses nothing in the window that has just come */
    let overAt = -1e9; const early = () => api.mode() === 'over' && performance.now() - overAt < GUARD;
    const act = (t, fn, main) => button('btn' + (main ? ' btn--go' : ''), t, () => { if (!early()) fn(); });
    /* a window opens under a key that is still down from the game: its repeats, and its way up, press nothing. A new press always counts */
    let stale = null;
    win.addEventListener('keydown', e => { if (!/^(Space|Enter|NumpadEnter)$/.test(e.code)) return; if (e.repeat) { e.preventDefault(); stale = e.code; } else stale = null; }, true);
    win.addEventListener('keyup', e => { if (e.code === stale) { e.preventDefault(); stale = null; } }, true);
    const acts = (...b) => { const d = el('div', 'game-actions'); d.append(...b.filter(Boolean)); return d; };
    const to = p => () => { page = p; if (p === 'custom' && api.mode() !== 'title') api.title(); else api.window(); };
    const leave = () => V6.go(api.def.out.go);
    const caughtLines = () => { const w = W0.caught[last.id], l = w[last.why] || Object.values(w)[0]; return l.map(t => t.replace('{at}', W0.places[last.at] || W0.places.middle)); };
    const wonLines = () => { const l = []; const n = last.star && R.READY.find(r => r.id === last.star); l.push(last.loose ? W0.wonLoose : now.kind === 'main' ? W0.wonLine : W0.customWon); if (last.first) l.push(W0.wonFirst); if (n) l.push(W0.starred.replace('{n}', n.name)); return l; };
    function fillWindow(w, mode) {
      const h = w.querySelector('.game-win-title'); for (const c of w.children) c.hidden = c !== h && c !== box;
      w.dataset.page = page; w.scrollTop = 0; stopGallery(); root.classList.toggle('night-custom', page === 'custom' && mode === 'title'); root.classList.toggle('night-how', page === 'how' || page === 'settings');
      if (page === 'settings') { h.textContent = W0.settings; return settings(mode); }
      if (page === 'how') { h.textContent = W0.how; return howto(); }
      if (page === 'custom' && mode === 'title') { h.textContent = W0.custom; return custom(); }
      page = w.dataset.page = 'main';
      if (mode === 'title') {
        h.textContent = W0.title;
        const main = act(W0.start, () => api.start(), true), ln = line(W0.line), warn = line(W0.warning, 'night-warn'); warn.id = 'night-warn'; main.setAttribute('aria-describedby', 'night-warn');
        const mute = !V6.sound.on && !kept.cues ? el('div', 'night-mute') : null;
        if (mute) mute.append(line(W0.silent), acts(act(W0.soundOn, () => V6.sound.set(true)), act(W0.cuesOn, () => { kept.cues = true; keep(); api.window(); })));
        box.replaceChildren(...[controls(), ln, warn, mute, !kept.won && kept.best > 0 ? line(W0.best.replace('{t}', time(kept.best)), 'night-sub') : null,
          acts(main, act(W0.how, to('how')), kept.taught && act(W0.tutorial, () => go({ kind: 'tutorial' })), kept.won && act(W0.custom, to('custom')), act(W0.settings, to('settings')), act(W0.out, leave))].filter(Boolean));
        return main;
      }
      if (mode === 'pause') {
        h.textContent = W0.paused; const lesson = S && S.lesson && S.lesson.id !== 'end' && phase === 'night', b = [...w.querySelectorAll('.game-actions > .btn')].filter(n => !box.contains(n)), main = act(W0.resume, () => b[0].click(), true);
        box.replaceChildren(acts(main, lesson ? act(W0.skipAll, () => { N.skip(); b[0].click(); }) : act(W0.restart, () => again()), act(W0.how, to('how')), act(W0.settings, to('settings')), act(W0.menu, () => { page = 'main'; api.title(); }), act(W0.out, leave)));
        return main;
      }
      /* after a night */
      if (last && last.won) {
        h.textContent = W0.won;
        const main = last.first ? act(W0.custom, to('custom'), true) : now.kind === 'custom' ? act(W0.custom, to('custom'), true) : act(W0.more, again, true);
        box.replaceChildren(...wonLines().map((t, i) => line(t, i ? 'night-sub' : '')), acts(main, main.textContent !== W0.more && act(W0.more, again), !last.first && now.kind !== 'custom' && act(W0.custom, to('custom')), act(W0.menu, () => { page = 'main'; api.title(); }), act(W0.out, leave)));
        return main;
      }
      if (!last) return null;
      h.textContent = time(last.t); const main = act(W0.again, again, true), l = caughtLines(), offer = lossRow >= 3 && !kept.easy;
      box.replaceChildren(...[line(l[0]), line(l[1], 'night-tip'), !offer && now.kind === 'main' && !last.better && last.had > 0 && !kept.won ? line(W0.best.replace('{t}', time(last.had)), 'night-sub') : null, offer ? line(W0.offer, 'night-sub') : null,
        acts(main, offer && act(W0.settings, to('settings')), now.kind === 'custom' && act(W0.custom, to('custom')), act(W0.menu, () => { page = 'main'; api.title(); }), act(W0.out, leave))].filter(Boolean));
      return main;
    }
    /** the controls: four short lines for a mouse, one for a finger */
    function controls() {
      if (coarse()) return line(kept.press ? W0.touchOnce : W0.touch);
      const list = el('dl', 'game-keys'); for (const k of kept.press ? W0.keysOnce : W0.keys) list.append(el('dt', null, k[0]), el('dd', null, k[1])); return list;
    }
    function howto() {
      const four = el('dl', 'night-four'), main = act(W0.back, to('main'), true); for (const [n, t, once] of W0.howFour) { const d = el('div'); d.append(el('dt', null, n), el('dd', null, kept.press && once || t)); four.append(d); }
      box.replaceChildren(...[controls(), line(coarse() ? W0.howTablet : W0.howTabletMouse, 'night-sub'), coarse() ? null : line(kept.press ? W0.howKeysOnce : W0.howKeys, 'night-sub'), four, acts(main)].filter(Boolean)); return main;
    }
    function settings(mode) {
      const list = el('div', 'night-set'); let first = null; const playing = mode === 'pause';
      for (const k of ['cues', 'easy', 'press']) {
        const [name, what] = W0.set[k], b = button('opt night-opt', name, () => { kept[k] = !kept[k]; keep(); b.setAttribute('aria-pressed', String(kept[k])); if (k === 'press' && S && !S.over) hands(); });
        b.setAttribute('aria-pressed', String(kept[k])); const p = el('p', 'night-sub', what + (k === 'easy' && playing ? ' ' + W0.later : '')); p.id = 'night-set-' + k; b.setAttribute('aria-describedby', p.id); list.append(b, p); first = first || b;
      }
      /* the picture: the same choice as in the Variations. The line under it says what the other one is missing, if it can't be had */
      const pick = el('div', 'night-pick'), pl = el('p', 'night-sub'), label = el('span', 'night-pick-l', W0.picture), two = {}; pick.setAttribute('role', 'group'); label.id = 'night-pick-l'; pick.setAttribute('aria-labelledby', label.id); pl.id = 'night-set-picture'; pick.append(label);
      const mark = () => { for (const k in two) { two[k].setAttribute('aria-pressed', String(k === (coming || kind))); two[k].disabled = k !== kind && !can(k) && !away(k); } pl.textContent = !can('3d') && !away('3d') ? W0.no3d : !can('pixel') && !away('pixel') ? W0.noPixel : failed['3d'] || failed.pixel ? W0.notCome : W0.pictureLine; };
      onpic = () => { if (pick.isConnected) mark(); };
      for (const k of ['3d', 'pixel']) { two[k] = button('opt night-opt', W0.pictures[k], () => { failed[k] = false; V6.go({ night3: k }); hang(); mark(); }); two[k].setAttribute('aria-describedby', pl.id); pick.append(two[k]); }
      mark(); list.append(pick, pl);
      box.replaceChildren(list, acts(act(W0.back, to('main'), true))); return first;
    }

    /* ================================================================ the custom night: four dials, each with its figure turning beside it */
    const dials = Object.assign({ backup: 10, brace: 10, case: 10, resurfacer: 10 }, kept.dials); for (const id of IDS) dials[id] = clamp(Math.round(+dials[id] || 0), 0, 20);
    let preset = null, who = 0, gal = null, cells = null;
    const star = on => { const c = V6.make(9, 9, s => { const r = on ? [P.flame[1], P.flame[3], P.flame[5]] : [P.plum[1], P.plum[3], P.plum[3]]; ['....a....', '....a....', '...aba...', 'aaabbbaaa', '.abbcbba.', '..abbba..', '..abbba..', '.aba.aba.', '.a.....a.'].forEach((q, y) => [...q].forEach((ch, x) => { if (ch !== '.') s.p(x, y, r['abc'.indexOf(ch)]); })); }); const i = el('img', 'night-star'); i.src = V6.toDataURL(c, 1); i.alt = on ? W0.beaten : ''; return i; };
    function custom() {
      const row = el('div', 'night-dials'), ready = el('div', 'night-ready'), info = line('', 'night-info'), start = act(W0.start, () => { kept.dials = Object.assign({}, dials); keep(); const r = preset && R.ready(preset, IDS[who]); go({ kind: 'custom', levels: Object.assign({}, dials), mods: r ? r.mods : {}, id: preset }); }, true);
      info.setAttribute('role', 'status'); cells = {};
      for (const id of IDS) {
        const c = el('div', 'night-cell'), cv = el('canvas', 'night-pic'), full = R.words.names[id], name = el('p', 'night-name', full.replace(/^The /, '')), r = el('input', 'night-dial'), out = el('output', 'night-num'), less = button('btn night-step', '−', () => turn(id, -1)), more = button('btn night-step', '+', () => turn(id, 1)), knob = el('div', 'night-knob');
        cv.setAttribute('aria-hidden', 'true'); r.type = 'range'; r.min = 0; r.max = 20; r.step = 1; r.setAttribute('aria-label', full); less.setAttribute('aria-label', W0.less + ', ' + full); more.setAttribute('aria-label', W0.plus + ', ' + full); less.tabIndex = more.tabIndex = -1;
        r.addEventListener('input', () => { preset = null; dials[id] = +r.value; sync(); });
        knob.append(less, r, more); c.append(cv, out, name, knob); row.append(c); cells[id] = { c, cv, r, out, ctx: cv.getContext('2d'), sf: null };
      }
      for (const q of R.READY) { const b = button('btn night-r', q.name, () => { if (preset === q.id && q.id === 'alone') who = (who + 1) % 4; preset = q.id; Object.assign(dials, R.ready(q.id, IDS[who]).levels); sync(); }); b.dataset.id = q.id; if (kept.stars.length) b.append(star(kept.stars.includes(q.id))); ready.append(b); }
      box.replaceChildren(line(W0.pick, 'night-sub'), row, ready, info, acts(start, act(W0.back, to('main'))));
      function sync() {
        const n = IDS.reduce((a, id) => a + (dials[id] > 0 ? 1 : 0), 0);
        for (const id of IDS) { const q = cells[id], v = dials[id]; if (+q.r.value !== v) q.r.value = v; q.r.style.setProperty('--v', v); q.r.setAttribute('aria-valuetext', v ? String(v) : W0.asleep); q.out.textContent = v; q.c.classList.toggle('is-asleep', !v); }
        for (const b of ready.children) b.setAttribute('aria-pressed', String(b.dataset.id === preset));
        const q = R.READY.find(r => r.id === preset); info.textContent = !n ? W0.nobody : !q ? W0.own + '.' : q.id === 'alone' ? (IDS[who] === 'brace' ? W0.aloneBrace : W0.alone.replace('{n}', R.words.names[IDS[who]])) : q.line; start.disabled = !n;
      }
      function turn(id, by) { preset = null; dials[id] = clamp(dials[id] + by, 0, 20); sync(); }
      sync(); startGallery(); return start;
    }
    /* the four portraits are the picture's own (pic.portrait): one of them a frame */
    function startGallery() { gal = gal || { on: false, sized: '', i: 0, last: {} }; gal.on = true; gal.sized = ''; }
    function stopGallery() { if (gal) gal.on = false; }
    const BACK = V6.col(P.slate[0]);
    function gallery(dt) {
      if (!gal || !gal.on || !cells || win.hidden || !pic.portrait) return;
      const px = V6.stage.px || 1, k = [V6.stage.W, V6.stage.H, innerWidth, innerHeight].join();
      if (gal.sized !== k) { gal.sized = k; const w0 = cells[IDS[0]].c.clientWidth, w = Math.max(24, Math.floor(w0 / px)), low = innerHeight < 520, narrow = innerWidth < 760, h = Math.max(24, low ? Math.floor(innerHeight * 0.215 / px) : narrow ? Math.floor(innerHeight * 0.135 / px) : Math.min(Math.round(w * 1.12), Math.floor(innerHeight * 0.34 / px))); for (const id of IDS) { const c = cells[id]; c.cv.width = w; c.cv.height = h; c.cv.style.width = w * px + 'px'; c.cv.style.height = h * px + 'px'; c.img = c.ctx.createImageData(w, h); c.sf = new V6.Surface(w, h, c.img.data.buffer); c.drawn = 0; } V6.emit('safe', V6.ui.safe()); }
      gal.i = (gal.i + 1) % 4; for (const id of IDS) gal.last[id] = (gal.last[id] || 0) + dt;
      const id = IDS[gal.i], c = cells[id], v = dials[id], d = gal.last[id]; if (!V6.motion && c.drawn > 3 && c.v === v) return; gal.last[id] = 0; c.v = v;
      c.sf.clear(BACK); if (pic.portrait(id, c.sf, { v, dt: d, i: gal.i }) === false) return; c.drawn++; c.ctx.putImageData(c.img, 0, 0);
    }

    /* ================================================================ on top of the picture */
    /** the edge of the tablet at the foot of the picture, with its charge */
    function edge(g) {
      const b = Z.bar, s = P.slate, t = S.tablet, busy = !!S.you.hold && S.you.hold !== 'wind' || S.you.goal !== 'middle', y = b.y + (busy ? 3 : 0), h = b.h + 3, dead = t.dead > 0;
      g.r(b.x + 1, y, b.w - 2, h, s[0]); g.r(b.x, y + 1, b.w, h, s[0]); g.r(b.x + 1, y + 1, b.w - 2, h, busy ? s[1] : s[2]); g.hl(b.x + 2, y + 1, b.w - 4, busy ? s[2] : s[4]);
      const n = Math.ceil(t.charge * 6 - 0.001), x = b.x + (b.w >> 1) - 14;
      for (let i = 0; i < 6; i++) g.r(x + i * 5, y + 4, 3, 2, dead || i >= n ? s[0] : n <= 1 ? P.flame[2] : busy ? s[4] : s[6]);
    }
    /* the visual cues: who is heard where, and how loudly. Only when they are turned on */
    let icons = null; const DIRS = { left: [1, 0], right: [-1, 0], front: [0, 1], back: [0, -1] };
    function cues(g) {
      if (!icons) {
        const c = { k: P.white, r: P.flame[3] }, sp = r => V6.sprite(r, c);
        icons = { brace: sp(['..kkk....', '..k.k....', '..kkk....', '..kk.....', '...kk....', '...kk....', '..kkk....', '..kkkkk..', '..kkkkkk.']), backup: sp(['..kkkkk..', '.kkkkkkk.', '.k.kkk.k.', '.kkkkkkk.', '.k.k.k.k.', '.kkkkkkk.', '.k.k.k.k.', '..kkkkk..', '...kkk...']), resurfacer: sp(['...k.....', '..kkk.k..', '...k.kkk.', '.k....k..', 'kkk......', '.k..kkk..', '...kk.kk.', '...k...k.', '...kk.kk.']), case: sp(['....k....', '...kkk...', '...k.k...', '..k...k..', '..k...k..', '..k...k..', '.k.....k.', '.k.....k.', '.kkkkkkk.']) };
      }
      const a = api.area, W = api.W, tab = S.tablet.k > 0, my = a.y + Math.round(a.h * 0.46);
      for (const id of IDS) {
        const f = S[id], open = id === 'case' && f.place === 'loose', side = open ? creepTo : R.SIDE[id], d = DIRS[side], loud = N.loud(id), now_ = f.last > 0, slow = id === 'case' && !open && S.wound < R.K.slow;
        /* the metronome is behind you all night; once the case is out, a mark for each of its small sounds, where it came from */
        if (open ? clockT - creepAt > 1.2 : id === 'case' ? !(f.level > 0 || S.lesson && S.wound < 1) : loud < 0.09) continue;
        const cx = side === 'left' ? a.x + 11 : side === 'right' ? a.x + a.w - 12 : side === 'back' && tab ? Z.bar.x + Z.bar.w + 13 : W >> 1, cy = side === 'front' ? a.y + 11 : side === 'back' ? Z.bar.y - (tab ? -1 : 14) : my;
        const hot = now_ && (!V6.motion || (clockT * 2 % 1) < 0.6), col = now_ || slow ? (hot || slow ? P.flame[3] : P.flame[1]) : tab ? P.slate[7] : P.white;
        g.ell(cx, cy, 9, 9, P.slate[0]); if (id === 'case' && !open) { const sw = V6.motion ? S.swing : 0; g.line(cx, cy + 5, Math.round(cx + sw * 5), cy - 5, col); g.hl(cx - 4, cy + 6, 9, col); g.r(Math.round(cx + sw * 3) - 1, cy - 2, 3, 2, col); } else g.blit(now_ ? hotIcon(id) : icons[id], cx - 4, cy - 4);
        if (id === 'case' && !open) continue;
        const n = now_ ? 3 : loud > 0.45 ? 3 : loud > 0.22 ? 2 : 1;
        for (let i = 0; i < n; i++) { const r = 13 + i * 4; for (let q = -0.62; q <= 0.62; q += 0.9 / r) { const c = Math.cos(q), s = Math.sin(q); g.p(Math.round(cx + (d[0] * c - d[1] * s) * r), Math.round(cy + (d[1] * c + d[0] * s) * r), col); } }
      }
    }
    const hots = {}; const hotIcon = id => hots[id] || (hots[id] = V6.recolor(icons[id], { [P.white]: P.flame[3] }));

    /* ================================================================ the picture */
    let idleAt = 0, hidden = false, lostT = 0; const view = { look: null, dark: 0, stars: 0, clock: '' }, ear = { at: null, yaw: 0, steps: false, door: 0 };
    function changed(mode) {
      const was = wasMode; wasMode = mode;
      root.classList.toggle('night-on', mode === 'play'); root.classList.toggle('night-scare', mode === 'play' && phase === 'scare'); if (mode !== 'title') root.classList.remove('night-custom'); if (mode === 'play') root.classList.remove('night-how');
      if (mode === 'pause') { A.pause(); if (S && (S.you.hold || S.you.beam)) grace = GRACE; using.clear(); lighting.clear(); E.buttons = 0; held = null; lit = false; for (const n in B) B[n].classList.remove('is-held'); }
      else if (mode === 'play' && was === 'pause') { A.resume(); regrip(); }
      if (mode === 'play') { E.spent = true; E.did = gt; const note = V6.secrets && V6.secrets._note && V6.secrets._note(); if (note) note.box.click(); }      // 'New item' doesn't stand over the tablet
      if (mode === 'title') { phase = 'title'; tableau(); }
      if (mode !== 'play') { tell(''); if (edgeWas) { edgeWas = ''; delete root.dataset.nightEdge; } }
    }
    /* behind the title window: the cabin as it is before anybody has come */
    let titleT = 0;
    function tableau() { if (sc) { sc.end(); sc = null; } N = S = null; titleT = 0; A.quiet(0.4); card(''); shown = null; showTime(); ev = null; evIn = 5; scenery(); }
    function scenery() { pic.reset(); pic.state({ place: 'middle', fire: LOW, lantern: false, stars: kept.stars.length, hour: 0, clock: '12:00' }); pic.put('case', 'shut'); pic.snap(); if (ev) { ev = null; evIn = 5; } }
    /* the title is quiet, and every 8 to 15 s one thing in the room is wrong for a moment. None of them makes a sound */
    const LOW = 0.38, EVENTS = [
      { s: 4.2, on: () => pic.state({ mask: true }), off: () => pic.state({ mask: false }) },                                                        // the mask over the fireplace looks at the door
      { s: 4.6, fire: [0.05, 0.4, 3.9], on: () => { pic.put('resurfacer', 'chimney', { u: 0.8 }); }, off: () => pic.put('resurfacer', null) },          // the fire goes down, and something is in the chimney
      { s: 4.4, fire: [0.02, 0.3, 3.5], at: 0.8, gone: 3.3, on: () => { pic.put('backup', 'after'); }, off: () => pic.put('backup', null) },            // it goes down again, and somebody stands beside it
      { s: 4.4, fire: [0.02, 0.3, 3.5], at: 0.8, gone: 3.3, on: () => { pic.put('brace', 'after'); }, off: () => pic.put('brace', null) }
    ]; let ev = null, evT = 0, evIn = 5, evNo = 0, evOn = false;
    function haunt(dt) {
      if (!V6.motion || page !== 'main') { if (ev) { ev.off(); ev = null; pic.state({ fire: LOW }); } return; }
      if (!ev) { if ((evIn -= dt) > 0) return; ev = EVENTS[evNo++ % EVENTS.length]; evT = 0; evOn = false; }
      evT += dt; const f = ev.fire; if (f) pic.state({ fire: evT > f[1] && evT < f[2] ? f[0] : LOW }); if (!evOn && evT >= (ev.at || 0) && evT < (ev.gone || ev.s)) { evOn = true; ev.on(); } else if (evOn && evT >= (ev.gone || ev.s)) { evOn = false; ev.off(); }
      if (evT >= ev.s) { pic.state({ fire: LOW }); ev = null; evIn = 7 + Math.random() * 7; }
    }
    function frameTime() { const t = performance.now(), d = lastDraw ? Math.min(0.05, (t - lastDraw) / 1000) : 1 / 60; lastDraw = t; return d; }
    function draw(g, t, mode) {
      const real = frameTime(), dt = mode === 'pause' ? 0 : real;
      if (!pic) { hang(); tableau(); }
      if (mode !== wasMode) changed(mode);
      if (direct && mode === 'title') { const q = direct; direct = null; if (q.kind === 'page') { page = 'custom'; api.window(); } else { go(q); return void g.clear(P.slate[0]); } }
      if (mode === 'play' && fresh) begin();
      let ok = true;
      if (phase === 'scare' && sc) {
        if (dt > 0 && !sc.step(dt)) { sc = null; hang(); finish(); g.clear(P.ladder.night[0]); return; }
        ok = sc.draw(g); if (!ok) g.clear(P.ladder.night[0]); buttons(); return;
      }
      if (phase === 'dark') { endT += real; pic.state({ dark: V6.motion ? Math.max(0, 1 - Math.max(0, endT - 0.5) / 2.2) : 0 }); pic.step(real); ok = safely(shoot, g); if (!ok) g.clear(P.ladder.night[0]); buttons(); return; }      // it's still in the room
      if (phase === 'title') { titleT += real; pic.state({ swing: Math.sin(titleT * 3.4) }); haunt(real); pic.step(real); ok = safely(shoot, g); if (!ok) g.clear(P.slate[0]); safely(gallery, real); buttons(); return; }
      if (phase === 'dawn' || phase === 'day') { dawnStep(dt || real); pic.step(real); if (dt) listenIn(walkIs === 2 && dawnT > 8.4 ? 1 : 0); ok = safely(shoot, g); if (!ok) g.clear(P.slate[0]); buttons(); return; }
      /* the night, the tutorial, and the black before it */
      const out = S.lesson && S.lesson.id === 'end';
      if (mode === 'play' && phase === 'night' && !out) edges();
      showTime(); tabletRoom(); pic.follow(S); view.look = looking && !up() ? look : null; view.dark = darkness(out); view.stars = kept.stars.length; view.clock = short; pic.state(view);
      if (dt) { pic.step(dt); listenIn(0); }
      ok = safely(shoot, g); if (!ok) g.clear(P.slate[0]);
      /* a picture that stays away (the graphics card was taken from the page) makes room for the other one */
      lostT = ok || !dt ? 0 : lostT + dt; if (lostT > 3 && !broken[kind]) { broken[kind] = true; swap(); }
      if (S.lesson && mode !== 'pause') tell(S.lesson.done ? '' : lessonText());
      if (phase === 'night' && !out) { edge(g); if (kept.cues) cues(g); }
      buttons();
      const still = mode === 'play' && performance.now() - idleAt > 2600; if (still !== hidden) { hidden = still; layer.classList.toggle('night-still', still); root.classList.toggle('night-still', still); }
    }
    const shoot = g => pic.draw(g);
    /** the sound hears what has happened, from where he stands. door: how far the front door is open in the morning */
    function listenIn(door) { ear.at = pic.cam.eye.at; ear.yaw = pic.cam.yaw; ear.steps = !V6.motion; ear.door = door; A.follow(N, evs, ear); evs.length = 0; }
    /** the tutorial's line, in the words for what he plays with right now */
    let lineWas = '', handWas = '', onceWas = false, lineNow = '';
    function lessonText() {
      const t = S.lesson.text; if (!t) return '';                    // the lamp is out: the lesson is over, and so is its last line
      if (t === lineWas && hand === handWas && kept.press === onceWas) return lineNow; const st = R.TUTORIAL[S.lesson.i], w = q => R.fill(q.replace('{charge}', String(R.K.tablet.charge)), how()), wrong = st && st.wrong || {};
      if (t !== lineWas) lineWhy = null; lineWas = t; handWas = hand; onceWas = kept.press; if (oops && oops.text === t) lineWhy = oops.why;
      lineNow = st ? w(lineWhy && wrong[lineWhy] || st.say) : t; return lineNow;
    }
    let lineWhy = null, oops = null;
    function darkness(out) {
      if (phase === 'intro') return 1;
      if (S.lesson) return out ? (cardEl.hidden ? 0.12 : 1) : 1 - smooth(clockT / 1.1);
      const k = 1 - smooth((clockT - INTRO.black) / (V6.motion ? INTRO.fade : 0.01)); if (k <= 0 && !cardEl.hidden) card(''); return k;
    }

    /* ================================================================ what the frame asks for */
    const direct0 = (() => { const q = new URLSearchParams(location.search), n = q.get('night'); if (!n) return null; if (n === 'custom' && !q.get('levels')) return { kind: 'page' }; const l = (q.get('levels') || '').split(',').map(Number); return { kind: n === 'tutorial' ? 'tutorial' : l.length === 4 ? 'custom' : 'main', seed: q.get('seed') === null ? 1 : +q.get('seed') >>> 0, levels: l.length === 4 ? { backup: l[0], brace: l[1], case: l[2], resurfacer: l[3] } : null }; })();
    let direct = null;
    const game = {
      get _night() { return handle; },
      reset() { fresh = true; if (api.mode() === 'over' && !want && now) want = Object.assign({}, now, { seed: (Math.random() * 2 ** 32) >>> 0 }); if (api.mode() === 'pause' && !want && now) want = Object.assign({}, now, { seed: (Math.random() * 2 ** 32) >>> 0 }); },
      enter() { onScreen = true; failed['3d'] = failed.pixel = false; page = 'main'; phase = 'title'; want = now = null; wasMode = 'title'; direct = direct0; lastDraw = 0; idleAt = performance.now(); down.clear(); if (!hang() && pic === NIGHT.set) G.wake(); A.load(); tableau(); layout(); expose(); },
      leave() { if (!onScreen) return; onScreen = false; letGo(); if (sc) { sc.end(); sc = null; } phase = 'title'; N = S = null; evs.length = 0; tell(''); card(''); stopGallery(); root.classList.remove('night-on', 'night-still', 'night-scare', 'night-custom', 'night-how'); delete root.dataset.nightEdge; edgeWas = ''; buttons(); A.quiet(0.3); A.rest(); pic.reset(); if (pic.rest) pic.rest(); if (pic === NIGHT.set) G.rest(); },
      update, draw, key, keyup,
      window: fillWindow,
      escape() { if (page === 'main') return false; page = 'main'; api.window(); return true; },
      resize() { layout(); if (gal) gal.sized = ''; },
      pointer(e) {
        const m = e.ev && e.ev.pointerType === 'mouse';
        if (e.cancel) return;
        if (e.type === 'move') { idleAt = performance.now(); if (m) mouse(e, false); }
        else if (e.type === 'leave' && m) { if (!e.ev.relatedTarget) mouse(e, true); else E.at = null; }
        if (e.type === 'down' && phase === 'dawn' && dawnT > 1) finish();
      },
      /* the window goes to the left where the picture is wide enough, so the fire and the mask stay in sight, and what stands beside the fire after a loss; in the morning to the right, away from the door, and after a loss, too, if that one stands at the left (the pixel picture's Backup) */
      clear() {
        const ph = api.mode() === 'title' ? 'title' : phase;                                        // from the pause to the main menu the window comes before the phase
        if (page !== 'main' || ph !== 'title' && ph !== 'dark' && ph !== 'day') return []; const a = api.area, px = V6.stage.px || 1, w = Math.ceil(win.offsetWidth / px) + 14;
        if (a.w - w < a.w * (Z.low ? 0.3 : 0.45)) return ph === 'dark' ? [{ x: a.x, y: a.y, w: a.w, h: Math.max(Math.round(a.h * 0.4), a.h - Math.ceil(win.offsetHeight / px) - 7) }] : [];      // no room beside it: as low as it goes
        return [ph === 'day' || ph === 'dark' && atLeft() ? { x: a.x, y: a.y, w: a.w - w, h: a.h } : { x: a.x + w, y: a.y, w: a.w - w, h: a.h }];
      }
    };
    function atLeft() { let q = null; try { q = pic.room && pic.room.stand && pic.room.stand(last.id, 'middle', {}); } catch (e) { /* the room hasn't been painted yet */ } return !!q && q.x < api.W * 0.4; }
    const handle = { get N() { return N; }, get S() { return S; }, get phase() { return phase; }, get kind() { return kind; }, get pic() { return pic; }, get hand() { return hand; }, edge: E, down, get now() { return now; }, get last() { return last; }, get scare() { return sc; }, kept, press, go, lift, buttons: B, set fast(n) { fast = n; }, get fast() { return fast; }, set on(f) { listen = f; }, finish: () => finish() };
    function expose() { const i = V6.instance && V6.instance('game-night'); if (i && !i._night) i._night = handle; }
    V6.on('motion', () => { if (onScreen) layout(); });
    let askedWas = asked(); V6.on('route', () => { const a = asked(); if (a !== askedWas) { askedWas = a; failed[a] = false; } if (onScreen && phase !== 'scare') hang(); });                  // the Variations: the picture changes where the night stands
    /* the title page says so when nothing can be heard: as soon as that changes, too. The focus stays where it was */
    V6.on('sound', on => {
      const m = box.querySelector('.night-mute'), at = doc.activeElement; if (!onScreen || win.hidden || page !== 'main' || api.mode() !== 'title' || !!m === (!on && !kept.cues)) return;
      const mine = win.contains(at) && !(m && m.contains(at)) ? at.textContent : null; api.window();
      if (mine !== null) { const b = [...box.querySelectorAll('button')].find(b => b.textContent === mine); if (b) b.focus({ preventScroll: true }); } else if (at && at !== doc.body && !win.contains(at) && doc.contains(at)) at.focus({ preventScroll: true });
    });
    return game;
  };
})();
