'use strict';
/* v6 · the pixel edition · egg.js: five clicks on him open his own page
   (which has a lock on it: me.js).
   Owner: the egg builder. Contract: v6/BUILD.md, "The easter egg and his page".

   engine.js emits every stage pointer event as V6.emit('pointer', e) before
   the scene sees it ({ type, x, y, ui, ev }, art px of the scene's frame), and
   V6.leo.hit(x, y, pad) names the character drawn there in the last two
   frames, in any scene: the pond, the rooms, the hut, the landings in space, the
   archives. Five presses on him, each within 1.2 s of the one before, open his
   page (V6.go({ me: true }), the hash #me, drawn by me.js); a longer gap, or a
   press on someone else, starts again at one. The first four get small
   reactions that never fight a scene's own scripts (he only looks, shows a
   bubble, or sparkles: L.lookAt, L.emote, V6.hot.burst), each with a note one
   step higher (sound.js):
     1  he looks at the pointer (out at you, from the keyboard), a sparkle   egg.1
     2  a '?' bubble                                                        egg.2
     3  a '...' bubble                                                      egg.3
     4  a note bubble                                                       egg.4
     5  a heart bubble and four sparkles round his head; 350 ms later
        (at once with motion off) his page opens                            egg.5
   He looks back where he was looking 1.6 s after the last press. A press
   counts only with the primary button (or a touch), never on an HTML
   control. The egg rests during a game, inside the laptop's screen (the
   terminal room), and while a dialog is open (an entry page, the look
   editor, his page).

   THE KEYBOARD WAY: a real button labelled "Leonardo" in #ui, after the
   scene's own controls in Tab order, placed over him after every frame
   (V6.afterFrame, V6.place over L.drawn) and hidden while he is not drawn.
   It has no plate and takes no pointer events (a click on him reaches the
   scene as before); only its focus ring shows, and only while it has focus.
   Enter or Space five times does what five clicks do. A scene with its own
   button on him (his card in space) keeps it: presses on that
   button count, the hit test stands down, and this button hides.

   Where it comes from: the strategy games of the late 1990s answer a unit
   clicked again and again with a line that grows sillier each time, and keep
   a hidden one for the persistent; here the answers are his emote bubbles
   (hot.js, T8: pop in 3 x 60 ms, hold 1 s), and the persistent find his
   page. 1.2 s between presses is a little more than twice the usual
   double-click time (500 ms), so a steady tap counts and a pause does not. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  const GAP_MS = 1200, OPEN_MS = 350, LOOK_MS = 1600;
  const BUBBLE = [null, null, '?', 'dots', 'note', 'heart'];
  const SPARKS = [[-9, 7], [9, 5], [-7, -3], [8, -6]];   // round his head, from its tip
  let count = 0, lastAt = -1e9, lastL = null, openTimer = 0, lookTimer = 0;
  let btn = null, placed = '';
  const play = (name, o) => { try { if (V6.sound && V6.sound.play) V6.sound.play(name, o); } catch (e) { /* silent */ } };

  /** the egg rests during a game, inside the laptop's screen, and while any dialog is open */
  function resting() {
    const s = V6.state || {};
    if (s.me) return true;
    if (s.view === 'games' && s.game) return true;
    if (V6.active && V6.active() === 'terminal') return true;
    return !!document.querySelector('dialog[open]');
  }

  /** the scene's camera when he was last drawn: his drawn anchor minus his own place */
  const camOf = L => ({ x: L.drawn.ax - L.x, y: L.drawn.ay - L.y });

  /** one press on him; at = the pointer in frame px (and when the finger came down, t: the
      page may have been busy since, as it is while the sound starts), or null from the keyboard */
  function press(L, at) {
    if (openTimer || !L || !L.drawn) return;           // his page is on its way
    const t = (at && at.t) || performance.now();
    if (L !== lastL || t - lastAt > GAP_MS) count = 0;
    lastL = L; lastAt = t;
    const n = ++count;
    if (n === 3 && V6.me && V6.me.fetch) V6.me.fetch();    // two more and his page opens: have what is behind its lock ready
    const cam = camOf(L), hd = L.head();                // L.head() is in his own coordinates
    // he looks at the pointer, or straight out at you from the keyboard
    const lx = at ? at.x - cam.x : hd.x, ly = at ? at.y - cam.y : hd.y + 8;
    try { L.lookAt(lx, ly); } catch (e) { console.error(e); }
    clearTimeout(lookTimer);
    lookTimer = setTimeout(() => { if (lastL === L) try { L.lookAt(null); } catch (e) { /* gone */ } }, LOOK_MS);
    play('egg.' + n, { x: L.drawn.ax });
    const burst = (x, y) => { if (V6.hot && V6.hot.burst) V6.hot.burst(x, y, { kind: 'sparkle' }); };
    if (n === 1) { if (at) burst(lx, ly); }
    else if (BUBBLE[n]) L.emote(BUBBLE[n]);
    if (n < 5) return;
    count = 0;
    // a ring of sparkles round his head, one after another (none with motion off)
    SPARKS.forEach(([dx, dy], i) => setTimeout(() => burst(hd.x + dx, hd.y + dy), i * 60));
    openTimer = setTimeout(() => {
      openTimer = 0;
      if (!resting()) V6.go({ me: true });
    }, V6.motion ? OPEN_MS : 0);
  }

  /* ------------------------------------------------------------- pointer */
  if (V6.on) V6.on('pointer', e => {
    if (!e || e.type !== 'down' || e.ui) return;
    const ev = e.ev;
    if (ev && ((ev.button !== undefined && ev.button !== 0) || ev.ctrlKey)) return; // the primary button only
    if (resting() || !V6.leo || !V6.leo.hit || sceneButton()) return;
    const L = V6.leo.hit(e.x, e.y, 2);
    if (L) press(L, { x: e.x, y: e.y, t: ev && ev.timeStamp });
  });

  /* A finger: the browser gives a touch to the nearest button within reach of
     the fingertip, so on the pond a tap on his coat went to the notebook beside
     him. Where the finger itself was on him, and beside the button, it is his,
     and the button hears nothing of it. */
  let taken = null, takenAt = 0;
  document.addEventListener('pointerdown', e => {
    taken = null;
    if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
    const b = e.target && e.target.closest && e.target.closest('#ui > .layer .hot');
    if (!b || resting() || !V6.leo || !V6.leo.hit || sceneButton()) return;
    const r = b.getBoundingClientRect(), px = (V6.stage && V6.stage.px) || 1;
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return;
    const L = V6.leo.hit(e.clientX / px, e.clientY / px, 0);
    if (!L) return;
    taken = b; takenAt = performance.now();
    if (b._release) b._release();                       // nor does it light up
    press(L, { x: Math.round(e.clientX / px), y: Math.round(e.clientY / px), t: e.timeStamp });
  }, true);
  document.addEventListener('click', e => {
    const b = taken;
    taken = null;
    if (!b || performance.now() - takenAt > 900 || !b.contains(e.target)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (b._release) b._release();
  }, true);

  /* A scene may have its own button on him (his card in space, which makes him
     jump or spin: space.js, the spot 'me'): a press on it counts too (it is an
     HTML control, so the pointer path above never sees it), and while it is
     there this file's own button stands down, so Tab finds him once, not twice. */
  const OWN = '#ui > .layer:not([hidden]) .trip-box:not([hidden]) .hot[data-spot="me"]:not([hidden])';
  function sceneButton() { return document.querySelector(OWN); }
  /* by the Earth he turns freely, so he is a picture there and not the leo.js
     character: this stands in for him, where his button is */
  const PICTURE = { drawn: null, x: 0, y: 0, lookAt() {}, emote() {}, head: () => ({ x: PICTURE.x, y: PICTURE.y }) };
  function picture(b) {
    const r = b.getBoundingClientRect(), px = (V6.stage && V6.stage.px) || 1;
    PICTURE.x = Math.round((r.left + r.width / 2) / px); PICTURE.y = Math.round((r.top + r.height * 0.3) / px);
    PICTURE.drawn = { ax: PICTURE.x, ay: PICTURE.y };
    return PICTURE;
  }
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest(OWN);
    if (!b || resting()) return;
    press(current() || picture(b), null);
  });

  /* ------------------------------------------------- the keyboard button */
  /** the character on screen: the one drawn last (the biggest, if two were) */
  function current() {
    const live = V6.leo && V6.leo.live ? V6.leo.live() : [];
    let best = null;
    for (const L of live) {
      const d = L.drawn;
      if (!d) continue;
      if (!best || d.n > best.drawn.n || (d.n === best.drawn.n && d.w * d.h > best.drawn.w * best.drawn.h)) best = L;
    }
    return best;
  }
  function makeButton() {
    const ui = document.getElementById('ui');
    if (!ui || btn) return;
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'egg-leo';
    btn.setAttribute('aria-label', 'Leonardo');
    btn.hidden = true;
    btn.addEventListener('click', () => { if (!resting()) press(current(), null); });
    ui.appendChild(btn);
  }
  /** after every frame: over him, or hidden while he is not drawn (a game, the terminal) */
  function follow() {
    if (!btn) return;
    const s = V6.state || {};
    const off = (s.view === 'games' && !!s.game) || (V6.active && V6.active() === 'terminal') || !!sceneButton();
    const L = off ? null : current();
    if (!L) {
      // keep a focused button where it was for a moment he is not drawn; a game or the terminal takes it
      if (!btn.hidden && (off || document.activeElement !== btn)) {
        if (document.activeElement === btn) btn.blur();
        btn.hidden = true;
        placed = '';
      }
      return;
    }
    const d = L.drawn, key = d.x + ',' + d.y + ',' + d.w + ',' + d.h;
    if (key !== placed) { placed = key; V6.place(btn, d.x, d.y, d.w, d.h); }
    if (btn.hidden) btn.hidden = false;
  }
  /** keep it after the scene's own controls (a scene's layer is added to #ui when it is first shown) */
  function lastInUi() {
    if (!btn || !btn.parentNode || document.activeElement === btn) return;
    if (btn.parentNode.lastElementChild !== btn) btn.parentNode.appendChild(btn);
  }

  function boot() {
    makeButton();
    if (V6.afterFrame) V6.afterFrame(follow);
    if (V6.on) V6.on('route', () => { lastInUi(); if (openTimer && V6.state && V6.state.me) { clearTimeout(openTimer); openTimer = 0; } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /** checking aid: { count, ms since the last press } */
  V6.egg = { state: () => ({ count, since: Math.round(performance.now() - lastAt) }), button: () => btn };
})();
