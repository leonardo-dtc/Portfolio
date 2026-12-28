'use strict';
/* v6 · space.js: the way up from the moon over the pond. An easter egg.
   Round six built it; round seven (Leonardo, 2026-12-27) rebuilt how it is
   moved through: "Instead of labels at the bottom, make it so moving around
   requires hovering and clicking, but there is always an option to return
   home", a surface or an atmosphere for the Moon and every planet, a film
   between every two places, the Tesseract, and the Voyagers.

   One scene, 'space', with a place for each spot on the map
   (V6.state.place, #space/<place>). This file is the shell they share; each
   place is a file of its own that registers itself here.

     pond > earth > moon            space-earth.js, space-moon.js
            earth > solar           space-solar.js
                    solar > mercury venus mars jupiter saturn uranus neptune
                    solar > galaxy  space-galaxy.js
                            galaxy > hole > tesseract > pond
                            galaxy > solar (the star cluster)

   THE WORDS a visitor reads are all in W0 (V6.space.words), so TEXT.md can
   list them; a place takes its words from there and adds none of its own. The
   facts were checked on 2026-12-27 (REFERENCES.md, "Round seven: space").

   V6.space
     words, places            W0; the place ids in order
     place(id, def)           def = { up, bed, gain, create(api) -> inst }
         up       the place (or 'pond') that Esc and the ship lead to
         bed      its sound bed's name
     inst (all optional but frame):
         layout(lo)           lo = { W, H, top, bot, fw, fh, tall, mx, my }: the
                              frame, the rows the HUD leaves free (top..bot),
                              tall: a phone upright; on arrival and every resize
         enter(info)          info.from: the place (or scene) he came from
         leave()              before another place, or the pond, shows
         frame(g, t, dt)      the whole frame. t: V6.t (frozen while motion is
                              off); dt: 0 while a film still covers the place,
                              so an arrival starts when it can be seen
         pointer(e), key(ev), keyup(ev)   as a scene's; key returns true when handled
         rect(to)             where the way to (or from) a place or 'pond' is, in
                              the frame's px { x, y, w, h }: films aim at it
         esc()                true when Esc closed something of its own
     api, handed to create:
         id, layer            its own <div> over the art (hidden while away)
         words                W0[id]
         lo                   the layout (after the first layout())
         clock                s since the place could first be seen
         spot(key, o) -> S    something to hover and click (below)
         hover                the key under the pointer or the focus, or null
         go(place)  up()  home()     travel: a film plays
         play(name, o)        a sound (V6.sound.play)
         caption(title, line) the lines at the top, again
         astronaut(o)         him in his suit (space-suit.js)
     spot(key, o): words from W0[id].spots[key] = { title, line, act }
         o = { side, travel, on(ev), enter(), leave(), label, bare }
         Hovered or focused, a card by it says title, line and "Click to <act>".
         travel: true when a click leaves this place; on a touch screen the
         first tap then shows the card and the second one goes. Anything else
         happens on the first tap, with its card. bare: no card.
         S.seat(x, y, w, h, show)   its middle and size in the frame's px, every frame
         S.on (is it lit)   S.el   S.tell({ title, line, act }) new words for the card
         S.side(where)      'top' | 'bottom' | 'left' | 'right', when the layout changes
     film(key, def)           a way between two places, key 'earth>moon', or with a
                              * on one side; def = { ms, open, sound, draw(g, u, F) }
                              (main.js, filmPlan; open: how far in, 0..1, the new
                              place starts to show and its clock to run)
     art, astronaut, helmet, ship, lander   space-art.js, space-suit.js, space-ship.js

   Motion off: no films, V6.t stands still, every place shows a settled
   picture and a click's outcome at once. The wheel does nothing. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.scene || !V6.Surface) return;
  const N = V6.space = V6.space || {};
  const doc = document;

  /* --------------------------------------------------------------- words */
  const SHIP = 'My ship';
  const W0 = {
    title: 'Space',
    moonButton: 'The moon',                                    // the button on the pond (read out, not shown)
    click: 'Click to', tap: 'Tap again to',                    // the last line of a card
    earth: { title: 'Earth', line: 'Drag the globe to turn it. The pins are the places I am from, and Groton.', spots: {
      sun: { title: 'Sun', line: 'Its light takes about eight minutes to get here.', act: 'see the solar system' },
      moon: { title: 'Moon', line: 'It is 384,000 km (239,000 miles) away and goes around us in 27.3 days.', act: 'land on it' },
      beijing: { act: 'wake the dragon' },                     // the pins' names and lines are in data.js (regions)
      ontario: { act: 'send up the geese' },
      florida: { act: 'wake the alligator' },
      groton: { act: 'go back to the pond' },
      me: { title: 'Me', act: 'spin me' }
    } },
    solar: { title: 'Solar system', line: 'Pick a planet and I will go there. The band of light leads out to the galaxy.', spots: {
      sun: { title: 'Sun', line: 'About 109 Earths would fit side by side across it.', act: 'set off a flare' },
      mercury: { title: 'Mercury', line: 'A year there is 88 days. From one noon to the next takes 176.', act: 'land there' },
      venus: { title: 'Venus', line: 'It turns backward, and one turn takes 243 days, longer than its year of 225.', act: 'land there' },
      earth: { title: 'Earth', line: 'Third from the Sun.', act: 'go back' },
      mars: { title: 'Mars', line: 'About half as wide as Earth. A year there is 687 days.', act: 'land there' },
      jupiter: { title: 'Jupiter', line: 'Eleven times as wide as Earth, and it turns once every 9.9 hours.', act: 'fly into the clouds' },
      saturn: { title: 'Saturn', line: 'About nine times as wide as Earth without the rings. One year there is 29 of ours.', act: 'fly to the rings' },
      uranus: { title: 'Uranus', line: 'It turns on its side. One year there is 84 of ours.', act: 'fly into the clouds' },
      neptune: { title: 'Neptune', line: 'One year there is 165 of ours.', act: 'fly into the clouds' },
      galaxy: { title: 'Milky Way', line: 'From inside, our galaxy looks like a band of light.', act: 'jump out of it' },
      voyager1: { title: 'Voyager 1', line: 'It left on September 5, 1977. No spacecraft has gone farther.', act: 'send it a signal' },
      voyager2: { title: 'Voyager 2', line: 'It left on August 20, 1977, and is the only spacecraft to visit Uranus and Neptune.', act: 'play its golden record' }
    },
      signal: 'A signal takes about a day to reach it.',
      recordTitle: 'Golden Record',
      record: 'Voyager 2 carries greetings in 55 languages, 115 images and 90 minutes of music, three pieces of it by Bach.' },
    galaxy: { title: 'Milky Way', line: 'The black hole is in the middle. The star cluster is the way back to the Sun.', spots: {
      hole: { title: 'Black hole', line: 'Sagittarius A*. It holds as much mass as 4 million Suns.', act: 'go closer' },
      cluster: { title: 'Star cluster', line: 'The Sun is out this way.', act: 'jump back to the solar system' }
    } },
    hole: { title: 'Black hole', line: 'Sagittarius A*, at the center of the Milky Way.', spots: {
      hole: { title: 'The horizon', line: 'Past this line, not even light comes back.', act: 'fall in' }
    } },
    tesseract: { title: 'Tesseract', line: 'Every moment at the pond, side by side. The light at the end leads home.', spots: {
      light: { title: 'The light', line: 'The pond is on the other side of it.', act: 'go home' },
      strand: { title: 'A strand', line: 'There are four, tuned like my viola: C, G, D and A.', act: 'pluck it' },
      night: { title: 'The pond at night', act: 'knock' },
      dusk: { title: 'The pond at dusk', act: 'knock' },
      day: { title: 'The pond by day', act: 'knock' }
    } },
    moon: { title: 'Moon', line: 'Gravity here is one sixth of what it is on Earth. The lander takes me back.', spots: {
      ship: { title: 'Lunar lander', line: 'The way back to Earth.', act: 'lift off' },
      me: { title: 'Me', act: 'jump' },
      flag: { title: 'Flag', line: 'There is no wind here, so a rod along the top holds it out.', act: 'shake it' },
      prints: { title: 'Footprints', line: 'With no wind or rain, they could last for millions of years.', act: 'light them up' },
      earth: { title: 'Earth', line: '384,000 km (239,000 miles) away.', act: 'look up at it' },
      puck: { title: 'Puck', act: 'take a shot' }
    } },
    mercury: { title: 'Mercury', line: 'I landed on the line between day and night. My ship takes me back.', spots: {
      ship: { title: SHIP, line: 'Back to the solar system.', act: 'take off' },
      me: { title: 'Me', act: 'jump' },
      day: { title: 'Day side', line: 'Up to 430 °C (800 °F).', act: 'walk into the light' },
      night: { title: 'Night side', line: 'Down to -180 °C (-290 °F).', act: 'walk into the dark' },
      sun: { title: 'Sun', line: 'It looks more than three times as large from here as it does from Earth.', act: 'set off a flare' }
    } },
    venus: { title: 'Venus', line: 'The hottest planet. The air presses down about 93 times as hard as it does on Earth.', spots: {
      ship: { title: SHIP, line: 'It is 467 °C (872 °F) out here, so I should not stay long.', act: 'take off' },
      me: { title: 'Me', act: 'open the umbrella' },
      rain: { title: 'Acid rain', line: 'It falls from clouds of sulfuric acid and dries up before it reaches the ground.', act: 'bring a shower' },
      volcano: { title: 'Volcano', line: 'Venus has thousands of them.', act: 'set it off' }
    } },
    mars: { title: 'Mars', line: 'A day here is 24.6 hours, close to ours. My ship takes me back.', spots: {
      ship: { title: SHIP, line: 'Back to the solar system.', act: 'take off' },
      me: { title: 'Me', act: 'jump' },
      rover: { title: 'Rover', act: 'take a ride', off: 'hop off' },
      heli: { title: 'Ingenuity', line: 'In 2021 it made the first powered flight on another planet. It flew 72 times.', act: 'fly it' },
      devil: { title: 'Dust devil', act: 'step into it' },
      sun: { title: 'Sun', line: 'Fine dust in the air makes sunsets here look blue.', act: 'watch it set' }
    } },
    jupiter: { title: 'Jupiter', line: 'There is no ground here, only clouds, so a balloon holds me up.', spots: {
      ship: { title: SHIP, line: 'Back to the solar system.', act: 'take off' },
      up: { title: 'The band above', line: 'Bands next to each other blow in opposite directions.', act: 'rise into it' },
      down: { title: 'The band below', line: 'Bands next to each other blow in opposite directions.', act: 'sink into it' },
      storm: { title: 'Great Red Spot', line: 'A storm bigger than Earth.', act: 'ride around it' },
      cloud: { title: 'Storm cloud', line: 'Jupiter has lightning too.', act: 'set it off' },
      me: { title: 'Me', act: 'wave' }
    } },
    saturn: { title: 'Saturn', line: 'I am standing in the rings. Saturn itself has no ground.', spots: {
      ship: { title: SHIP, line: 'Back to the solar system.', act: 'take off' },
      me: { title: 'Me', act: 'spin' },
      ice: { title: 'Ring ice', line: 'The rings are billions of pieces of ice and rock, from dust to the size of a house.', act: 'jump to it' },
      saturn: { title: 'Saturn', line: 'The only planet that is less dense than water.' },
      rings: { title: 'The rings', line: 'The main ones are only about 10 meters (30 feet) thick.', act: 'pluck them' }
    } },
    uranus: { title: 'Uranus', line: 'It turns on its side, so I am sideways too.', spots: {
      ship: { title: SHIP, line: 'Back to the solar system.', act: 'take off' },
      me: { title: 'Me', act: 'roll' },
      cloud: { title: 'Cloud', line: 'It has hydrogen sulfide in it, the gas that rotten eggs smell of.', act: 'open my visor' },
      sun: { title: 'Sun', line: 'Half of the planet spends winter in the dark, for 21 years.', act: 'wait it out' }
    } },
    neptune: { title: 'Neptune', line: 'The windiest planet. Gusts pass 2,000 km/h (1,200 mph).', spots: {
      ship: { title: SHIP, line: 'Back to the solar system.', act: 'take off' },
      me: { title: 'Me', act: 'let out the line' },
      diamond: { title: 'Diamonds', line: 'Experiments suggest they form deep inside Neptune and sink. I brought my glove.', act: 'catch some' },
      sun: { title: 'Sun', line: 'Its light takes 4 hours to get here.', act: 'make it shine' }
    } }
  };
  const PLACES = ['earth', 'moon', 'solar', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'galaxy', 'hole', 'tesseract'];

  /* ------------------------------------------------------- the registries */
  const DEFS = {}, FILMS = {};
  N.words = W0; N.places = PLACES;
  N.place = (id, def) => { DEFS[id] = def; };
  N.film = (key, def) => { FILMS[key] = def; };
  /** the film from one place to another: the way's own, else one for any start, else one for any end */
  N.filmFor = (a, b) => FILMS[a + '>' + b] || FILMS['*>' + b] || FILMS[a + '>*'] || null;
  N._films = FILMS; N._defs = DEFS;

  /* how a click came: a finger has no hover, so a first tap stands in for it */
  let finger = !!(window.matchMedia && matchMedia('(hover: none)').matches);
  doc.addEventListener('pointerdown', e => { finger = e.pointerType === 'touch' || e.pointerType === 'pen'; }, true);
  doc.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') finger = false; }, true);

  /* ================================================================ scene */
  V6.scene('space', { kind: 'space', title: W0.title, create });

  function create(ctx) {
    const layer = ctx.layer, insts = {};
    let cur = null, lo = null, bed = null, on = false, capT = 0, held = null, count = 0, drawing = false, next = null;
    const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

    /* ------------------------------------------- where he is, on arrival */
    const cap = el('div', 'space-cap'), h2 = el('h2', 'space-title'), line = el('p', 'space-line');
    h2.tabIndex = -1;
    cap.append(h2, line); layer.appendChild(cap);
    function caption(title, text, speak) {
      h2.textContent = title; line.textContent = text || '';
      cap.classList.add('on'); capT = lo && lo.H < 150 ? 3.5 : 6.5;       // a low window has no room to spare
      if (speak && V6.ui.say) V6.ui.say(title + '. ' + (text || ''));
    }

    /* ---------------------------------------------------------- a place */
    function ensure(id) {
      if (insts[id]) return insts[id];
      const def = DEFS[id] || fallback(id), box = el('div', 'space-box');
      box.hidden = true; box.dataset.place = id; layer.appendChild(box);
      const rec = insts[id] = { id, def, box, spots: {}, clock: 0, seen: false };
      rec.api = {
        id, layer: box, words: W0[id] || { title: id, spots: {} }, art: N.art,
        get lo() { return lo; }, get clock() { return rec.clock; },
        get hover() { for (const k in rec.spots) if (rec.spots[k].on) return k; return null; },
        spot: (key, o) => spot(rec, key, o || {}),
        go: place => whole(() => V6.go({ view: 'space', place })),
        up: () => whole(() => goUp(rec)), home: () => whole(() => V6.go({ view: 'home' })),
        play: (n, o) => { if (on && V6.sound && V6.sound.play) V6.sound.play(n, o); },
        caption: (t, l) => { if (t) caption(t, l, true); else cap.classList.remove('on'); },
        astronaut: o => N.astronaut(o)
      };
      rec.inst = def.create(rec.api) || {};
      return rec;
    }
    /** a way taken from inside a place's own frame() waits until that frame is whole: the film starts from its picture */
    function whole(fn) { if (drawing) next = fn; else fn(); }
    function goUp(rec) { const up = rec.def.up || 'solar'; if (up === 'pond') V6.go({ view: 'home' }); else V6.go({ view: 'space', place: up }); }
    /** a place nobody has built yet: its name over the stars, Esc and Home lead on */
    function fallback() { return { up: 'solar', create: () => ({ frame: (g, t) => N.art.sky(g.W, g.H).draw(g, t) }) }; }

    /* ---------------------------------------------------------- a target */
    function spot(rec, key, o) {
      const w = Object.assign({ title: key, line: '', act: '' }, (rec.api.words.spots || {})[key], o.words);
      const S = { key, on: false, el: null };
      const front = T => { for (const k in rec.spots) rec.spots[k].el.classList.toggle('under', rec.spots[k] !== T); };   // one card at a time: a pointer and a focus can light two
      const b = S.el = V6.ui.hotspot(rec.box, {
        x: 0, y: 0, w: 10, h: 10, label: o.label || w.title, plate: o.bare ? 'none' : o.side || 'top', className: o.className,
        onEnter: () => { S.on = true; fill(); front(S); if (o.enter) o.enter(); },
        onLeave: () => { S.on = false; for (const k in rec.spots) if (rec.spots[k].on) front(rec.spots[k]); if (o.leave) o.leave(); },
        onActivate: ev => press(ev)
      });
      b.hidden = true; b.dataset.spot = key;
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
        const act = !w.act || (finger && !o.travel) ? '' : (finger ? W0.tap : W0.click) + ' ' + w.act;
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
      S.act = ev => { if (o.on) o.on(ev); };
      S.travel = !!o.travel;
      S.side = s => { b._side = s; };                       // where its card stands may change with the layout
      function press(ev) {
        const byFinger = finger && ev && ev.detail > 0;
        const T = byFinger ? nearest(rec, ev) || S : S;      // fingers are wide: the closest middle wins
        if (byFinger) {
          const first = held !== T;
          hold(T);
          if (T.travel && first) { if (V6.ui.say) V6.ui.say(T.el.getAttribute('aria-label') + '. ' + (T.desc ? T.desc.textContent : '')); return; }
          if (T.travel) hold(null);
        }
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
        const up = cur.def.up || 'solar';
        V6.leave(up === 'pond' ? { view: 'home', place: null } : { view: 'space', place: up });
        return true;
      }
      if (cur.inst.key && cur.inst.key(ev)) return true;
      const d = ev.key === 'ArrowRight' || ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' ? -1 : 0;
      if (!d) return false;
      const r = row(), i = r.indexOf(doc.activeElement);
      if (!r.length) return false;
      r[i < 0 ? (d > 0 ? 0 : r.length - 1) : (i + d + r.length) % r.length].focus();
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
      const id = PLACES.indexOf(params.place) >= 0 ? params.place : 'earth', enter = !!(info && info.enter);
      on = true;
      if (cur && cur.id === id && !enter) return;
      const from = cur ? cur.id : enter ? info.from : null, had = doc.activeElement && (layer.contains(doc.activeElement) || (!!cur && doc.activeElement === doc.body && !(navigator.userActivation && !navigator.userActivation.hasBeenActive)));   // the ship that took him is gone, and the focus with it
      drop();
      cur = ensure(id);
      cur.box.hidden = false; cur.clock = 0; cur.seen = false;
      const name = cur.def.bed || 'amb.space';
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
})();
