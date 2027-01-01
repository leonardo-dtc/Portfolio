'use strict';
/* v6 · journey.js: the shell every hidden journey shares, and the loader that
   fetches a journey's own files when somebody is about to take it.
   Round eight (2026-12-28) lifted it out of space.js, which keeps its words and
   its map, so that the microscope (micro.js) and the water under the ice
   (dive.js) are moved through the same way: hover, click, Esc one place up,
   Home always.

   V6.journey(view, J) -> N       one scene with a place for each spot on its map
     view      the view's name and its hash: #<view>/<place> (V6.state.place)
     J.words   W0: { title, click, tap, tapNow, <place>: { title, line, spots } }, every
               word a visitor reads on it (TEXT.md lists them). The last line of a card
               is one of them and the spot's act: click 'Click to', tap 'Tap again to'
               (a finger, where the second tap travels), tapNow 'Tap to' (a finger,
               where a tap does it at once; that is what it says when not given)
     J.places  the place ids in order       J.first  the one a bare #<view> shows
     J.gate    the name the scene outside gives the way in (its zoomRect(gate))
     J.from    the scene outside: 'pond' or a room ('lab'): where the last way up leads
     J.bed     the sound bed of a place that names none
     J.alias   { old id: place }, for older links
     J.blank(g, t)   what a place that nobody has built shows
     J.api     more members for every place's api
     J.object  the global it lives on (V6.space); made when not given
     J.keep    keys of spots that no other spot's card may lie over (['me'], when
               not given): a card that would slides along its side, or takes
               another one (seat(), main.js)
   N = { words, places, place(id, def), film(key, def), filmFor(a, b) }, also
   V6.journeys[view].

   place(id, def)      def = { up, bed, gain, create(api) -> inst }
       up       the place, or the scene outside ('pond', 'lab'), that Esc leads to
       bed      its sound bed's name
   inst (all optional but frame):
       layout(lo)      lo = { W, H, px, top, bot, fw, fh, tall, mx, my }: the frame, the
                       rows the HUD leaves free (top..bot), tall: a phone upright; on
                       arrival and every resize
       enter(info)     info.from: the place (or scene) he came from
       leave()         before another place, or the scene outside, shows
       frame(g, t, dt) the whole frame. t: V6.t (frozen while motion is off); dt: 0
                       while a film still covers the place, so an arrival starts when
                       it can be seen
       pointer(e), key(ev), keyup(ev)   as a scene's; key returns true when handled
       rect(to)        where the way to (or from) a place or the scene outside is, in
                       the frame's px { x, y, w, h }: films aim at it
       esc()           true when Esc closed something of its own
   api, handed to create:
       id, layer       its own <div> over the art (hidden while away)
       words           W0[id]        art   N.art
       lo              the layout (after the first layout())
       clock           s since the place could first be seen
       spot(key, o) -> S   something to hover and click (below)
       hover           the key under the pointer or the focus, or null
       go(place)  up()  home()       travel: a film plays
       play(name, o)   a sound (V6.sound.play)
       caption(title, line)          the lines at the top, again
       keep(fn)        fn(key) -> [{ x, y, w, h }] in the frame's px, asked every frame while
                       a card is open: what that spot's card must not lie over, besides J.keep
   spot(key, o): words from W0[id].spots[key] = { title, line, act }
       o = { side, travel, on(ev), enter(), leave(), label, bare, words, className }
       Hovered or focused, a card by it says title, line and "Click to <act>".
       A mouse has to stay on it for a moment first (S.on is true at once), and
       the card comes by the place that is pointed at, wherever the box is: a part
       drawn many times or a long line needs one box and one card (stand(), below).
       travel: true when a click leaves this place; on a touch screen the first
       tap then shows the card and the second one goes. Anything else happens on
       the first tap, with its card. bare: no card.
       S.seat(x, y, w, h, show)   its middle and size in the frame's px, every frame
       S.on (is it lit)   S.el   S.tell({ title, line, act }) new words for the card
       S.side(where)      'top' | 'bottom' | 'left' | 'right', when the layout changes
   film(key, def)      a way between two places, key 'earth>moon', or with a * on one
                       side; def = { ms, open, sound, draw(g, u, F) } (main.js,
                       filmPlan; open: how far in, 0..1, the new place starts to show
                       and its clock to run). The scene outside goes by its id: 'lab>slide'.

   V6.load(group, state) -> Promise<bool>   fetch a group's files once, in order (true:
       they are there; false: they did not come, and the next call tries again).
       state: where it is for, if that isn't V6.state yet (which picture Night Shift needs)
   V6.load.group(state)                 the group a state needs, or null
   V6.load.ready(group)                 are they there
   V6.load.soon(group)                  the same as load, for a hint (a hover, the room
                                        it starts from), never an error
   main.js waits for a group before it shows a view that needs it, so the first
   visit costs only the words and the map of each.

   Motion off: no films, V6.t stands still, every place shows a settled picture and
   a click's outcome at once. The wheel does nothing. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.scene || !V6.Surface) return;
  const doc = document;
  const OUT = V6.journeyOut = { pond: { view: 'home' }, lab: { view: 'topics', topic: 'research' }, camp: { view: 'topics', topic: 'shared' }, terminal: { view: 'topics', topic: 'build' }, arcade: { view: 'games' } };
  V6.journeys = V6.journeys || {};

  /* how a click came: a finger has no hover, so a first tap stands in for it */
  let finger = !!(window.matchMedia && matchMedia('(hover: none)').matches);
  const at = { x: 0, y: 0, t: 0, v: 0 };               // where it is, in the window's px, and how fast (px a ms)
  function goes(e) {
    const dt = e.timeStamp - at.t, d = Math.hypot(e.clientX - at.x, e.clientY - at.y);
    if (dt > 0) at.v = dt > 80 ? 0 : at.v * 0.6 + d / dt * 0.4;
    at.x = e.clientX; at.y = e.clientY; at.t = e.timeStamp;
  }
  doc.addEventListener('pointerdown', e => { finger = e.pointerType === 'touch' || e.pointerType === 'pen'; goes(e); }, true);
  doc.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') finger = false; goes(e); }, true);

  /* ------------------------------------------------------- where a card stands
     stand(S, r, fresh, w, h) -> the rect its w x h card goes by, in the window's px (main.js asks every
     frame while the card is open; fresh: it opens now). r is the spot's own box.
       By a small thing under the pointer: its box, whatever swims.
       By a big one: its box too, but on a side that is near, and along that side by the pointer.
       Pointed at outside its box (the third of nine dyneins, the far end of a microtubule), or
     somewhere along a line whose end is far off: the place under the pointer.
     It is chosen as the card opens, and again only when the pointer has gone STRAY px along the thing
     and come to rest, or has come under the card: until then the card keeps still. A key goes by the box. */
  const NEAR = 12, THUMB = 26, STRAY = 120, REACH = 160;
  function choose(r, want, w, h) {
    const g = finger ? THUMB : NEAR, x = at.x, y = at.y, rw = r.right - r.left, rh = r.bottom - r.top, A = { x, y, k: 'box', dx: 0, dy: 0, sides: null };
    if (x < r.left - g || x > r.right + g || y < r.top - g || y > r.bottom + g) { A.k = 'point'; return A; }
    const off = { top: y - r.top, bottom: r.bottom - y, left: x - r.left, right: r.right - x };
    if (off[want] > REACH) {
      if (want === 'top' || want === 'bottom' ? rh > rw * 2.5 : rw > rh * 2.5) { A.k = 'point'; return A; }
      A.sides = Object.keys(off).sort((a, b) => off[a] - off[b]);
    }
    const lean = (p, a, b, len) => (b - a > len * 1.25 ? Math.max(a + (b - a) * 0.15, Math.min(p, b - (b - a) * 0.15)) - (a + b) / 2 : 0);
    A.dx = lean(x, r.left, r.right, w); A.dy = lean(y, r.top, r.bottom, h);
    return A;
  }
  function stand(S, r, fresh, w, h) {
    const b = S.el, over = b._over();
    let glide = false;
    if (fresh) S.by = over ? choose(r, b._side, w, h) : null;
    let A = S.by;
    if (!A) return r;
    const moved = Math.hypot(at.x - A.x, at.y - A.y), inside = at.x >= r.left && at.x <= r.right && at.y >= r.top && at.y <= r.bottom;
    if (over && !fresh) {
      const s = b._seat, still = at.v < 0.25 || performance.now() - at.t > 60, under = !finger && s && at.x > s.x - 6 && at.x < s.x + s.w + 6 && at.y > s.y - 6 && at.y < s.y + s.h + 6;
      if (moved > 8 && under || A.k === 'point' ? inside && (moved < 3 || still) || still && moved > STRAY : still && moved > 3 && (moved > STRAY || !inside && Math.max(r.left - at.x, at.x - r.right, r.top - at.y, at.y - r.bottom) > 40)) {
        const was = A.k; A = S.by = choose(r, b._side, w, h); glide = moved > 3 || was !== A.k;
      }
    }
    if (A.k === 'point') { const e = finger ? THUMB : NEAR, q = finger ? THUMB : 26; return { left: A.x - e, right: A.x + e, top: A.y - (finger ? THUMB : 10), bottom: A.y + q, width: e * 2, height: q + 10, cx: A.x, cy: A.y, sides: null, glide }; }      // a hand hangs under its fingertip
    const mx = (r.left + r.right) / 2, my = (r.top + r.bottom) / 2, d = Math.hypot(mx - A.mx, my - A.my);
    if (!fresh && over && moved > 3 && d > 40 && d < 200) glide = true;           // the pointer went from one to the one beside it (the strands of the tesseract): the card goes along, it does not start again
    A.mx = mx; A.my = my;
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.right - r.left, height: r.bottom - r.top, cx: (r.left + r.right) / 2 + A.dx, cy: (r.top + r.bottom) / 2 + A.dy, sides: A.sides, glide };
  }

  /* ============================================================== a journey */
  V6.journey = function (view, J) {
    const N = J.object || {}, W0 = J.words, PLACES = J.places, DEFS = {}, FILMS = {};
    N.view = view; N.words = W0; N.places = PLACES; N.first = J.first; N.gate = J.gate; N.from = J.from || 'pond'; N.alias = J.alias || {};
    N.place = (id, def) => { DEFS[id] = def; };
    N.film = (key, def) => { FILMS[key] = def; };
    /** the film from one place to another: the way's own, else one for any start, else one for any end */
    N.filmFor = (a, b) => FILMS[a + '>' + b] || FILMS['*>' + b] || FILMS[a + '>*'] || null;
    N._films = FILMS; N._defs = DEFS;
    V6.journeys[view] = N;
    V6.scene(view, { kind: 'space', title: W0.title, create });
    return N;

    function create(ctx) {
      const layer = ctx.layer, insts = {};
      layer.classList.add('layer--trip');
      let cur = null, lo = null, bed = null, on = false, capT = 0, held = null, count = 0, drawing = false, next = null, capAt = 0;
      const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

      /* ------------------------------------------- where he is, on arrival */
      const cap = el('div', 'trip-cap'), h2 = el('h2', 'trip-title'), line = el('p', 'trip-line');
      h2.tabIndex = -1;
      cap.append(h2, line); layer.appendChild(cap);
      function caption(title, text, speak) {
        h2.textContent = title; line.textContent = text || '';
        cap.classList.add('on'); capT = lo && lo.H < 150 ? 3.5 : 6.5; capAt = performance.now();       // a low window has no room to spare
        if (speak && V6.ui.say) V6.ui.say(title + '. ' + (text || ''));
      }

      /** the name of the place steps aside for what somebody wants to see under it, or for its card (but stands for a moment at least) */
      function uncover(S) {
        if (!(capT > 0) || !cap.classList.contains('on')) return;
        const all = [S.el, S.el._plate].filter(Boolean).map(e => e.getBoundingClientRect()), r = doc.createRange();
        for (const q of [h2, line]) {
          if (!q.firstChild) continue;
          r.selectNodeContents(q); const b = r.getBoundingClientRect();
          if (all.some(a => a.width && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)) { capT = Math.min(capT, Math.max(0.01, 1.6 - (performance.now() - capAt) / 1000)); return; }
        }
      }

      /** what S's card may not lie over, in the window's px (ui's seat() asks every frame): him and whatever else J.keep names,
          what the place adds (api.keep), and a window that is open over the picture */
      function keepOff(rec, S) {
        const out = [];
        const px = lo ? lo.px : 2, dive = view === 'dive', wide = dive ? 6 * px : 0, up = dive ? (lo && lo.fh < 100 ? 18 : 8) * px : 0, down = dive ? (lo && lo.fh < 100 ? 8 : 21) * px : 0;     // under the ice his depth is written by him: under him, over him in a low window
        for (const k of J.keep || ['me']) { const K = rec.spots[k]; if (K && K !== S && !K.el.hidden) { const q = K.el.getBoundingClientRect(); out.push({ left: q.left - wide, right: q.right + wide, top: q.top - up, bottom: q.bottom + down }); } }
        if (rec.keep && lo) for (const q of rec.keep(S.key) || []) if (q) out.push({ left: q.x * lo.px, top: q.y * lo.px, right: (q.x + q.w) * lo.px, bottom: (q.y + q.h) * lo.px });
        for (const w of rec.box.querySelectorAll('.dive-win:not([hidden])')) { const q = w.getBoundingClientRect(), e = 3 * px; if (q.width) out.push({ left: q.left - e, right: q.right + e, top: q.top - e, bottom: q.bottom + e }); }
        return out;
      }

      /* ---------------------------------------------------------- a place */
      function ensure(id) {
        if (insts[id]) return insts[id];
        const def = DEFS[id] || fallback(id), box = el('div', 'trip-box');
        box.hidden = true; box.dataset.place = id; layer.appendChild(box);
        const rec = insts[id] = { id, def, box, spots: {}, clock: 0, seen: false };
        rec.api = {
          id, layer: box, words: W0[id] || { title: id, spots: {} }, get art() { return N.art; },
          get lo() { return lo; }, get clock() { return rec.clock; },
          get hover() { if (rec.last && rec.last.on) return rec.last.key; for (const k in rec.spots) if (rec.spots[k].on) return k; return null; },
          spot: (key, o) => spot(rec, key, o || {}),
          go: place => whole(() => V6.go({ view, place })),
          up: () => whole(() => goUp(rec)), home: () => whole(() => V6.go({ view: 'home' })),
          play: (n, o) => { if (on && V6.sound && V6.sound.play) V6.sound.play(n, o); },
          keep: fn => { rec.keep = fn; },
          caption: (t, l) => { if (t) caption(t, l, true); else cap.classList.remove('on'); }
        };
        if (J.api) Object.assign(rec.api, J.api);
        rec.inst = def.create(rec.api) || {};
        return rec;
      }
      /** a way taken from inside a place's own frame() waits until that frame is whole: the film starts from its picture */
      function whole(fn) { if (drawing) next = fn; else fn(); }
      function goUp(rec) { V6.go(wayTo(rec.def.up)); }
      /** where a place's up leads: another place, or out (V6.journeyOut) */
      function wayTo(up) { up = up || J.first; return OUT[up] ? Object.assign({ place: null }, OUT[up]) : { view, place: up }; }
      /** a place nobody has built yet: its name over the stars, Esc and Home lead on */
      function fallback() { return { up: J.first, create: () => ({ frame: J.blank || (g => g.clear(V6.col(V6.PAL.ink))) }) }; }

      /* ---------------------------------------------------------- a target */
      function spot(rec, key, o) {
        const w = Object.assign({ title: key, line: '', act: '' }, (rec.api.words.spots || {})[key], o.words);
        const S = { key, on: false, el: null };
        const front = T => { for (const k in rec.spots) rec.spots[k].el.classList.toggle('under', rec.spots[k] !== T); };   // one card at a time: a pointer and a focus can light two
        const b = S.el = V6.ui.hotspot(rec.box, {
          x: 0, y: 0, w: 10, h: 10, label: o.label || w.title, plate: o.bare ? 'none' : o.side || 'top', className: o.className,
          onEnter: () => { S.on = true; rec.last = S; fill(); if (o.enter) o.enter(); },
          onCard: () => { front(S); uncover(S); },
          onLeave: () => { S.on = false; for (const k in rec.spots) if (rec.spots[k].on) front(rec.spots[k]); if (o.leave) o.leave(); },
          onActivate: ev => press(ev)
        });
        b.hidden = true; b.dataset.spot = key; b._keep = () => keepOff(rec, S); b._mouse = () => !finger; b._fast = () => at.v > 0.9 && performance.now() - at.t < 60; b._aim = (r, fresh, cw, ch) => stand(S, r, fresh, cw, ch);
        let t1, t2, t3;
        if (b._plate) {
          const pl = b._plate; pl.textContent = ''; pl.id = 'sp-' + rec.id + '-' + key + '-' + (++count);
          t1 = el('span', 'card-t'); t2 = el('span', 'card-l'); t3 = el('span', 'card-a');
          pl.append(t1, t2, t3);
          b.setAttribute('aria-describedby', pl.id + 'd');
          const d = S.desc = el('span'); d.id = pl.id + 'd'; d.hidden = true; rec.box.appendChild(d);
        }
        function fill() {
          if (!t1) return;
          const act = !w.act ? '' : (!finger ? W0.click : o.travel ? W0.tap : W0.tapNow || 'Tap to') + ' ' + w.act;
          t1.textContent = w.title; t2.textContent = w.line || ''; t3.textContent = act;
          t2.hidden = !w.line; t3.hidden = !act;
          S.desc.textContent = (w.line ? w.line + ' ' : '') + (w.act ? w.act[0].toUpperCase() + w.act.slice(1) + '.' : '');
        }
        fill();
        S.tell = (n, quiet) => { Object.assign(w, n); if (n.title && !o.label) b.setAttribute('aria-label', n.title); fill(); if (S.on) V6.ui.move(b, S.x, S.y, S.w, S.h); if (!quiet && V6.ui.say) V6.ui.say(w.title + '. ' + (S.desc ? S.desc.textContent : '')); };
        /** its middle and its size, every frame */
        S.seat = (x, y, ww, hh, show) => {
          if (show === undefined) show = true;
          if (b.hidden === show) {
            if (!show) S.lost = doc.activeElement === b && b.matches(':focus-visible');   // a key was on it: it gets the focus back when it is there again
            b.hidden = !show;
            if (!show && held === S) held = null;
            if (show && S.lost) { S.lost = false; if (doc.activeElement === doc.body) b.focus({ preventScroll: true }); }
          }
          if (!show) return S;
          x = Math.round(x - ww / 2); y = Math.round(y - hh / 2);
          if (x !== S.x || y !== S.y || ww !== S.w || hh !== S.h) { S.x = x; S.y = y; S.w = ww; S.h = hh; V6.ui.move(b, x, y, ww, hh); }
          return S;
        };
        S.act = ev => { b._cardNow(); if (o.on) o.on(ev); };
        S.travel = !!o.travel;
        S.side = s => { const p = b._plate, was = b._side; b._side = s; if (p && was !== s) { const old = p.dataset.side || was; p.classList.remove('plate--' + old); p.classList.add('plate--' + s); p.dataset.side = s; if (S.on) V6.ui.move(b, S.x, S.y, S.w, S.h); } };   // where its card stands may change with the layout
        function press(ev) {
          const byFinger = finger && ev && ev.detail > 0;
          const T = byFinger ? nearest(rec, ev) || S : S;      // fingers are wide: the closest middle wins
          if (byFinger) {
            const first = held !== T;
            hold(T);
            if (T.travel && first) { if (V6.ui.say) V6.ui.say(T.el.getAttribute('aria-label') + '. ' + (T.desc ? T.desc.textContent : '')); return; }
            if (T.travel) hold(null);
          }
          if (T.travel && J.pick) rec.api.play(J.pick);
          T.act(ev);
        }
        rec.spots[key] = S;
        return S;
      }
      /** a finger's hover: the card stays until the next tap elsewhere */
      function hold(S) {
        if (held && held !== S) held.el.dispatchEvent(new Event('pointerleave'));
        held = S;
        if (S) S.el.dispatchEvent(new Event('pointerenter'));
      }
      function nearest(rec, ev) {
        let best = null, bd = 1e9;
        for (const k in rec.spots) {
          const S = rec.spots[k];
          if (S.el.hidden || S.el.style.pointerEvents === 'none') continue;
          const r = S.el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          const dx = Math.max(0, Math.abs(ev.clientX - cx) - Math.max(22, r.width / 2)), dy = Math.max(0, Math.abs(ev.clientY - cy) - Math.max(22, r.height / 2));
          if (dx || dy) continue;
          const d = Math.hypot(ev.clientX - cx, ev.clientY - cy) / Math.max(1, Math.sqrt(Math.min(r.width, 200) * Math.min(r.height, 200)) / 44);
          if (d < bd) { bd = d; best = S; }
        }
        return best;
      }

      /* ------------------------------------------------------------- layout */
      function layout() {
        const W = V6.stage.W, H = V6.stage.H, s = V6.ui.safe();
        const top = s.top + 2, bot = H - 4, fh = Math.max(60, bot - top);
        lo = { W, H, px: V6.stage.px, top, bot, fw: W, fh, tall: fh > W * 0.95, mx: Math.round(W / 2), my: Math.round(top + fh / 2) };
        V6.place(cap, 0, top + 1);
        if (cur && cur.inst.layout) cur.inst.layout(lo);
      }

      /* -------------------------------------------------------------- frame */
      function frame(g, t, dt) {
        if (!cur) return;
        if (!lo) layout();
        const f = V6.ui.filming ? V6.ui.filming() : null;
        if (f && f.u < f.open) dt = 0;                 // under a film the place waits
        else if (!cur.seen) cur.seen = true;
        cur.clock += dt || 0;
        if (capT > 0 && !f) { capT -= dt || 0; if (capT <= 0) cap.classList.remove('on'); }
        drawing = true;
        try { cur.inst.frame(g, t, dt || 0); } finally { drawing = false; }
        if (next) { const fn = next; next = null; fn(); }
      }

      /* -------------------------------------------------------------- input */
      function pointer(e) {
        if (e.type === 'down' && !e.ui) hold(null);
        if (cur && cur.inst.pointer) cur.inst.pointer(e);
      }
      /** this place's targets, left to right, for the arrow keys */
      function row() { return Object.keys(cur.spots).map(k => cur.spots[k]).filter(s => !s.el.hidden && s.el.tabIndex >= 0).sort((a, b) => a.x - b.x || a.y - b.y).map(s => s.el); }
      function key(ev) {
        if (!cur || ev.metaKey || ev.ctrlKey || ev.altKey) return false;
        if (ev.key === 'Escape') {
          if (cur.inst.esc && cur.inst.esc()) return true;
          V6.leave(wayTo(cur.def.up));
          return true;
        }
        if (cur.inst.key && cur.inst.key(ev)) return true;
        const d = ev.key === 'ArrowRight' || ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' ? -1 : 0;
        if (!d) return false;
        const r = row(), i = r.indexOf(doc.activeElement);
        if (!r.length) return false;
        r[i < 0 ? (d > 0 ? 0 : r.length - 1) : (i + d + r.length) % r.length].focus({ preventScroll: true });
        return true;
      }
      function keyup(ev) { return !!(cur && cur.inst.keyup && cur.inst.keyup(ev)); }

      /* --------------------------------------------------------------- show */
      function drop() {
        if (!cur) return;
        hold(null);
        for (const k in cur.spots) cur.spots[k].lost = false;
        for (const k in cur.spots) if (!cur.spots[k].el.hidden && V6.ui.release) V6.ui.release(cur.spots[k].el);
        if (cur.inst.leave) try { cur.inst.leave(); } catch (e) { console.error(e); }
        cur.box.hidden = true;
        const s = doc.getElementById('stage'); if (s) s.style.cursor = '';
        cur = null;
      }
      function show(view, params, info) {
        const id = PLACES.indexOf(params.place) >= 0 ? params.place : J.first, enter = !!(info && info.enter);
        on = true;
        if (cur && cur.id === id && !enter) return;
        const from = cur ? cur.id : enter ? info.from : null, had = doc.activeElement && (layer.contains(doc.activeElement) || (!!cur && doc.activeElement === doc.body && !(navigator.userActivation && !navigator.userActivation.hasBeenActive)));   // the ship that took him is gone, and the focus with it
        drop();
        cur = ensure(id);
        cur.box.hidden = false; cur.clock = 0; cur.seen = false;
        const name = cur.def.bed || J.bed;
        if (!bed || bed.name !== name) { if (bed) bed.b.stop(); bed = V6.sound && V6.sound.loop ? { name, b: V6.sound.loop(name, { gain: cur.def.gain || 1 }) } : null; }
        layout();
        if (cur.inst.enter) cur.inst.enter({ from });
        const w = W0[id] || { title: id };
        caption(w.title, w.line, !!from);
        if ((had || (V6.ui.recentInput && V6.ui.recentInput())) && !V6.ui.card.isOpen()) h2.focus({ preventScroll: true });
      }
      function hide() {
        on = false;
        drop();
        cap.classList.remove('on');
        if (bed) { bed.b.stop(); bed = null; }
      }
      V6.on('safe', () => { if (on && cur) layout(); });
      /** where the way to a place, or the pond, is in this frame (main.js, for the films) */
      function zoomRect(to) { return cur && cur.inst.rect ? cur.inst.rect(to) : null; }
      return { seamlessViews: true, show, hide, frame, pointer, key, keyup, resize: () => { if (on) layout(); }, zoomRect, _cur: () => cur, _lo: () => lo, _insts: insts };
    }
  };

  /* ------------------------------------------------------------ the loader */
  const BASE = (function () { try { return new URL('.', doc.currentScript.src).href; } catch (e) { return 'assets/js/'; } })();
  const GROUPS = {
    space: ['space-art', 'space-suit', 'space-ship', 'space-earth', 'space-solar', 'space-galaxy', 'space-hole', 'space-tesseract', 'space-creatures', 'space-voyager',
      'space-moon', 'space-mercury', 'space-venus', 'space-mars', 'space-jupiter', 'space-saturn', 'space-uranus', 'space-neptune', 'space-travel', 'space-warp'],
    micro: ['sound-micro', 'micro-art', 'micro-slide', 'micro-cell', 'micro-nucleus', 'micro-protein', 'micro-energy', 'micro-move', 'micro-atom', 'micro-travel', 'micro-bang'],
    dive: ['sound-dive', 'dive-water', 'dive-answers', 'dive-animals', 'dive-dusk', 'dive-deep', 'dive-abyss', 'dive-trench', 'dive-game', 'dive-scene'],
    night: ['sound-night', 'night-rules', 'night-game'],                      // and one of its two pictures (WITH)
    night3d: ['night-gl', 'night-figures-a', 'night-figures-b', 'night-set'],
    nightpx: ['night-px', 'night-px-plush', 'night-px-room', 'night-px-cams', 'night-px-a', 'night-px-b']
  };
  /* Night Shift needs one picture, not both. The one that was chosen comes with the game; the other one only if this one doesn't come or can't be drawn here,
     or when somebody changes to it (night-game.js, hang). Without either the game says so itself */
  const WITH = {
    night: s => {
      const N = () => V6.night || {}, two = [['nightpx', () => !!(N().px && N().px.room && N().px.cams)], ['night3d', () => !!(N().set && N().gl && N().gl.ok)]];
      if (s && s.night3 === '3d') two.reverse();
      return V6.load(two[0][0]).then(ok => (ok && two[0][1]()) || V6.load(two[1][0])).then(() => true);
    }
  };
  /* in these groups each file stands on the ones before it: after a hole they run again */
  const AGAIN = { night3d: true, nightpx: true };
  const got = {}, loading = {}, done = {};
  function one(name) {
    return new Promise((ok, no) => {
      if (got[name]) { ok(); return; }
      const s = doc.createElement('script');
      s.src = BASE + name + '.js'; s.async = false;                          // in the order they are asked for
      s.onload = () => { got[name] = true; ok(); };
      s.onerror = () => { s.remove(); no(new Error('not loaded: ' + name)); };
      doc.head.appendChild(s);
    });
  }
  V6.load = function (group, state) {
    if (!GROUPS[group] || done[group]) return Promise.resolve(true);
    if (!loading[group]) {
      const files = GROUPS[group].map(one); if (WITH[group]) files.push(WITH[group](state || V6.state));
      loading[group] = Promise.allSettled(files).then(all => {                 // every one of them has come or failed: only then is the next try a clean one
        const hole = all.findIndex(f => f.status !== 'fulfilled'), ok = hole < 0;
        if (ok) { done[group] = true; V6.emit('loaded', group); } else if (AGAIN[group]) for (const n of GROUPS[group].slice(hole)) delete got[n];
        delete loading[group]; return ok;
      });
    }
    return loading[group];
  };
  V6.load.groups = GROUPS;
  V6.load.ready = g => !GROUPS[g] || !!done[g];
  V6.load.soon = g => { V6.load(g); };
  V6.load.group = s => (s.view === 'games' ? (GROUPS[s.game] ? s.game : null) : V6.journeys[s.view] ? s.view : null);
})();
