'use strict';
/* v6 · the pixel edition · main.js: the shell.

   Boot, state and URL, routing between scenes, the HUD and the variation
   bar, the screen transitions (the Zamboni wipe and the Bayer dissolve), and
   the interface parts every scene uses (V6.ui). Read v6/BUILD.md first; this
   header is the reference for everything main.js adds.

   ROUND THREE (BUILD.md, "Round three"): on the pond the Music, Research,
   Shared and Build topics open rooms of their own (V6.ROOMS: stage, lab,
   camp, terminal; a room is a scene with kind 'room' and its own fxIn and
   fxOut: 'dissolve', 'cut' or 'zoom'); his look h6p2w3 is the default
   (V6.DEFAULT_LOOK); #me is his own page (V6.me, me.js), state.me; the
   sound key sits at the end of the tabs (V6.sound, sound.js).

   STATE AND URL
     V6.state = { world, archive, sky, motion, view, topic, entry, game, look, me, place }
       world    'pond' (the Trail and the Kit are retired: dev/retired; an old
                link to them opens the pond)
       archive  'logbook' | 'strata' | 'chest'
       sky      'now' | 'night' | 'dusk' | 'day'      ('now' = Groton's clock, rechecked every minute)
       motion   'on' | 'off'                          (V6.motion is the boolean)
       view     'home' | 'topics' | 'archive' | 'games'
       topic    a topic key or null (topics and archive views only)
       entry    an entry index or null (the entry page is open while it is set)
       game     a game id or null (games view only; null = the games to choose from)
       place    space only (the way up from the pond's moon, space.js), one of
                V6.space.places: 'earth' | 'moon' | 'solar' | the planets |
                'galaxy' | 'hole' | 'tesseract'; view 'space' has no tab.
                #space/galaxy; round six's #space/cluster opens the solar system
       look     the character's look code (V6.DEFAULT_LOOK unless chosen; '' is
                round one's look), see V6.setLook
       me       true while his own page is open (#me)
     URL  /v6/?world=pond&archive=strata&sky=now&motion=on&look=...#topics/music:vivaldi-summer
       In the hash an entry is written by its slug (data.js); old numeric links
       still work, and #log/<slug> opens that entry's page over the archive.
       #games is the games to choose from, #games/<id> one game.
       The query holds the variations and is rewritten in place. The hash is
       view[/topic][:entry] and every change of it is a new history entry, so
       Back and Forward step through views, panels and cards while the
       variations stay as they are. Reload restores the state from the URL;
       without a query the last variations come back from localStorage. A link
       can always turn motion off, and turns it on only when the visitor's system
       does not ask for reduced motion (or the visitor chose On here before).

   V6.setLook(code)
     Sets state.look, rewrites the URL in place (no history entry), remembers
     it with the variations and emits V6.emit('look', code). main.js emits
     'look' once at boot too, before the first scene is created.

   V6.go(partial, opts)
     Merges partial into the state, writes the URL, shows the scene (view
     'archive' shows state.archive, the others state.world) through V6.show,
     runs the transition, syncs the panel and the card, then emits
     V6.emit('route', V6.state).
       a new view clears topic and entry unless they are given;
       a new topic clears entry unless it is given;
       choosing a world while in the archive returns to that world (its last view);
       choosing an archive goes to the archive view;
       opts.replace  rewrite the current history entry instead of adding one;
       opts.list     the entry order the card's Previous and Next step through.
     From a scene: V6.go({ view: 'topics', topic: 'music' }), V6.go({ entry: 7 }),
     V6.go({ view: 'archive', topic: 'rink' }), V6.go({ topic: null }).

   SCENES
     instance.show(view, { topic, entry }, { enter }) runs on every route while
     the scene is on screen. A scene that is missing, or whose create() throws,
     is replaced by a placeholder (plain ground and the scene's name; a world's
     Topics view gets the five topics as hotspots) so routing always works.
     instance.ownsPanel = true: the scene opens the topic panel itself (see below).

   TRANSITIONS (canvas#fx above the stage; it never takes pointer events)
     a new world:           the Zamboni wipe, 1.4 s, left to right, Leo at the wheel
     any other new scene, a new view, a new sky:   a Bayer dissolve, 8 steps, 320 ms
     between the pond and a room: the room's def.fxIn / def.fxOut, 'dissolve',
       'cut' (none: the room draws its own way in) or 'zoom' (whole-number
       steps of 55 ms into the pond's instance.zoomRect(topic), the rect in its
       frame's pixels, until it covers the window; out, the same steps back
       over the pond's live frame); V6.go(p, { transition }) can force one.
     between the places of space, and up to them and home: a film, one per way
       (V6.space.film, space-travel.js and space-warp.js): fx draws it over the
       new scene, which waits (V6.ui.filming()) until the film starts to open.
       A click or a key ends it, and does nothing else.
     V6.emit('transition', { kind, phase: 'start' | 'end', dir }) around each;
     V6.ui.transitioning() says whether one is on screen.
     Motion off: none. A transition that starts while another runs begins from
     what is on screen. Resizing the window ends it, as does a click or a key.

   V6.ui
     hotspot(layer, { x, y, w, h, label, plate, plateAlways, onActivate, onEnter, onLeave, className }) -> <button>
       x, y, w, h in art pixels. plate: 'top' (default) | 'bottom' | 'left' |
       'right' | 'none'; it sits 3 art px from the hotspot, pops in over two steps
       and stays on screen. plateAlways shows it all the time (and makes it part
       of the target). onEnter / onLeave fire once for pointer and keyboard focus
       together, so the canvas can draw its highlight (el.v6on is true while
       entered). onActivate(ev) runs on click, Enter and Space.
       Move it with V6.place(el, x, y, w, h), or with V6.ui.move(el, x, y, w, h)
       which also re-seats its plate. V6.ui.relabel(el, text) renames it.
     panel.open({ topic, title, line, entries, onClose })
       The topic panel: at the right on wide screens, a bottom sheet under 760 px
       (at the right there too when the window is short: a phone on its side). Where
       it would meet the variations window, that folds until the panel closes.
       It is route-driven: a route to { view: 'topics', topic } opens it, unless
       the active scene instance has ownsPanel: true, in which case the scene
       calls panel.open({ topic }) when it is ready (after a walk, say). Opening a
       topic that is not the route's navigates there first. title, line and
       entries (indices, in order) default to the topic's own. Rows open the card;
       the last row, "See all of it in the archive", goes to { view: 'archive', topic }.
       Opened by a click or a key, it takes focus (its heading).
     panel.close()  leaves the topic (V6.go({ topic: null }))   panel.isOpen()   panel.topic()
     panel.guess()  the margins the open panel covers, predicted before it opens
                    ({ top, right, bottom, left } in art px; a room composes round it)
     panel.sheet()  is it a bottom sheet in this window (phones upright), or at the right
     V6.leave(partial)  go back up (Back when the entry before is that place)
     card.open(i, { list })   the entry's page (page.js draws it in the #card
       dialog: photos, the full description, facts, tables, links). Previous,
       Next and the arrow keys step through list (default: the open panel's rows,
       else the topic's entries, else the whole record). card.close()
       card.isOpen()   Focus returns to whatever opened it.
     say(text)     a polite screen-reader announcement
     safe()        { top, bottom, left, right } in art px of the current stage: the
                   margins the HUD (and an open panel) cover. Cached, cheap to call
                   every frame. When it changes the shell emits V6.emit('safe', safe()).
     marker        the selection marker sprite (a ▶ in cream, 4 x 7) for scenes that
                   want the HUD's own marker on the canvas: g.spr(V6.ui.marker, x, y)

   Esc closes the card first, then the variation sheet on a phone (it lies over
   the panel), then the panel; otherwise it reaches the scene. Keys pressed inside
   the HUD, the panel or the card never reach the scene. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  const doc = document, html = doc.documentElement;
  const $ = (s, r) => (r || doc).querySelector(s);
  const $$ = (s, r) => Array.from((r || doc).querySelectorAll(s));

  /* ----------------------------------------------------------- constants */
  const WORLDS = ['pond'];
  const ARCHIVES = ['logbook', 'strata', 'chest'];
  const SKIES = ['now', 'night', 'dusk', 'day'];
  const VIEWS = ['home', 'topics', 'archive', 'games', 'space'];
  const DEFAULTS = { world: 'pond', archive: 'strata', sky: 'now' };
  /* round three: on the pond, four topics open places of their own (BUILD.md,
     "The rooms"); the rink stays on the pond. The scene ids are the rooms'. */
  const ROOMS = { music: 'stage', research: 'lab', shared: 'camp', build: 'terminal' };
  const ROOM_IDS = Object.keys(ROOMS).map(k => ROOMS[k]);
  /* his look (picked 22 November 2026): messy hair, black trousers, earmuffs.
     Every visitor sees it unless a link or the look editor says otherwise. */
  const DEFAULT_LOOK = 'h6p2w3';
  V6.ROOMS = ROOMS;
  V6.DEFAULT_LOOK = DEFAULT_LOOK;
  const LABEL = {
    pond: 'Pond', logbook: 'Logbook', strata: 'Strata', chest: 'Chest',
    now: 'Groton now', night: 'Night', dusk: 'Dusk', day: 'Day', on: 'On', off: 'Off',
    home: 'Home', topics: 'Topics', archive: 'Archive', games: 'Games',
    stage: 'Stage', lab: 'Lab', camp: 'Campfire', terminal: 'Terminal', space: 'Space'
  };
  const KEY_VARS = 'v6.variations', KEY_OPEN = 'v6.variationsOpen';
  const NARROW = '(max-width: 759px)';
  /* narrow, but short and wide: a phone on its side, or a laptop zoomed to 200 %.
     A bottom sheet would cover the whole scene there, so the topic panel stands
     at the right, between the name and the tabs (v6.css has the same query) */
  const SIDE = '(min-width: 560px) and (max-width: 759px) and (max-height: 520px)';
  const mq = q => !!(window.matchMedia && matchMedia(q).matches);
  const isNarrow = () => mq(NARROW);
  const isSheet = () => mq(NARROW) && !mq(SIDE);

  const store = {
    get(k) { try { const v = localStorage.getItem(k); return v === null ? null : JSON.parse(v); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private window or blocked storage */ } }
  };
  const EMPTY = { person: {}, topics: [], entries: [], topic: () => null, byTopic: () => [] };
  const data = () => V6.data || EMPTY;
  const topicCol = (key, i) => { const r = V6.PAL && V6.PAL.topic && V6.PAL.topic[key]; return r ? r[i] : '#a3a8be'; };

  /* ---------------------------------------------------------- input time
     Focus moves to an opened panel only when a person just clicked or typed,
     never on load, so a deep link does not jump the page. */
  let lastInput = -1e9;
  const userRecent = () => performance.now() - lastInput < 1200;

  /* --------------------------------------------------------------- state */
  const state = V6.state = { world: DEFAULTS.world, archive: DEFAULTS.archive, sky: DEFAULTS.sky, motion: 'on', view: 'home', topic: null, entry: null, game: null, look: DEFAULT_LOOK, me: false, place: null };
  let booted = false, lastWorldView = 'home', backPending = false, cardList = null;

  const cleanLook = v => (typeof v === 'string' && /^[A-Za-z0-9._~-]{0,160}$/.test(v) ? v : '');
  const gameIds = () => (V6.games && V6.games.ids ? V6.games.ids() : []);
  function normalize(s) {
    const D = data();
    const o = {
      world: WORLDS.indexOf(s.world) >= 0 ? s.world : DEFAULTS.world,
      archive: ARCHIVES.indexOf(s.archive) >= 0 ? s.archive : DEFAULTS.archive,
      sky: SKIES.indexOf(s.sky) >= 0 ? s.sky : DEFAULTS.sky,
      motion: s.motion === 'off' ? 'off' : 'on',
      view: VIEWS.indexOf(s.view) >= 0 ? s.view : 'home',
      topic: null, entry: null, game: null, place: null,
      look: cleanLook(s.look),
      me: !!s.me   // his own page (the easter egg, egg.js and me.js) over the view
    };
    if (o.view === 'games') { // a game, or the games to choose from; no topic, no entry page
      if (s.game && gameIds().indexOf(s.game) >= 0) o.game = s.game;
      if (o.game) o.me = false;
      return o;
    }
    if (o.view === 'space') { // a place, no topic and no entry page (round six's star cluster is the solar system now)
      const pl = s.place === 'cluster' ? 'solar' : s.place;
      o.place = V6.space && V6.space.places && V6.space.places.indexOf(pl) >= 0 ? pl : 'earth';
      return o;
    }
    if (o.view !== 'home' && s.topic && D.topic(s.topic)) o.topic = s.topic;
    if (s.entry !== null && s.entry !== undefined && s.entry !== '' && !o.me) {
      const n = Number(s.entry);
      if (Number.isInteger(n) && n >= 0 && n < D.entries.length) o.entry = n;
    }
    return o;
  }
  /** an entry from the hash: its slug, or its index (older links) */
  function entryOf(v) {
    if (v === null || v === undefined || v === '') return null;
    if (/^\d+$/.test(v)) return Number(v);
    const e = data().entries.find(x => x.slug === v);
    return e ? e.i : null;
  }
  const slugOf = i => { const e = data().entries[i]; return e && e.slug ? e.slug : String(i); };
  function readHash(h) {
    const m = /^#?([a-z]*)(?:\/([a-z0-9-]*))?(?::([a-z0-9-]+))?$/i.exec(h || '');
    if (!m) return { view: 'home', topic: null, entry: null, game: null, me: false };
    const view = (m[1] || 'home').toLowerCase(), second = m[2] ? m[2].toLowerCase() : null, third = m[3] ? m[3].toLowerCase() : null;
    if (view === 'log') return { view: 'archive', topic: null, entry: entryOf(second), game: null, me: false }; // #log/<slug>
    if (view === 'games') return { view, topic: null, entry: null, game: second, me: false };
    if (view === 'space') return { view, topic: null, entry: entryOf(third), game: null, me: false, place: second };
    if (view === 'me') return { view: 'home', topic: null, entry: null, game: null, me: true };   // #me, his own page over home
    return { view, topic: second, entry: entryOf(third), game: null, me: false };
  }
  function readQuery(search) {
    const q = new URLSearchParams(search || '');
    return { world: q.get('world'), archive: q.get('archive'), sky: q.get('sky'), motion: q.get('motion'), look: q.get('look') };
  }
  const hashOf = s => (s.me ? '#me' : '#' + s.view + (s.view === 'games' ? (s.game ? '/' + s.game : '') : (s.place ? '/' + s.place : s.topic ? '/' + s.topic : '') + (s.entry !== null ? ':' + slugOf(s.entry) : '')));
  /* the look is left out of the URL when it is his default; round one's look
     (code '') is written as an empty look= so a reload keeps it */
  const urlOf = s => location.pathname + '?world=' + s.world + '&archive=' + s.archive + '&sky=' + s.sky + '&motion=' + s.motion + (s.look !== DEFAULT_LOOK ? '&look=' + encodeURIComponent(s.look) : '') + hashOf(s);
  /** the room a state shows: the pond's Music, Research, Shared and Build */
  const roomOf = s => (s.view === 'topics' && s.world === 'pond' && s.topic && ROOMS[s.topic] ? ROOMS[s.topic] : null);
  const sceneOf = s => (s.view === 'archive' ? s.archive : s.view === 'games' ? (s.game ? 'game-' + s.game : 'arcade') : s.view === 'space' ? 'space' : roomOf(s) || s.world);
  V6.roomOf = roomOf;
  const skyOf = k => (k === 'now' ? (V6.grotonSky ? V6.grotonSky() : 'night') : k);

  function initialState() {
    const q = readQuery(location.search), saved = store.get(KEY_VARS) || {};
    const s = readHash(location.hash);
    s.world = q.world || saved.world;
    s.archive = q.archive || saved.archive;
    s.sky = q.sky || saved.sky;
    // a link's look= wins; else the visitor's last look; else his (an empty saved
    // look is round two's default, which is his default now)
    s.look = q.look !== null && q.look !== undefined ? q.look : (typeof saved.look === 'string' && saved.look ? saved.look : DEFAULT_LOOK);
    const chosen = saved.motion; // only the Motion toggle writes this
    if (q.motion === 'off' || q.motion === 'on') s.motion = q.motion === 'on' && V6.systemReduced && chosen !== 'on' ? 'off' : q.motion;
    else s.motion = chosen || (V6.systemReduced ? 'off' : 'on');
    return normalize(s);
  }
  function remember() {
    const saved = store.get(KEY_VARS) || {};
    // round one's look is '' as a code; kept as 'h0' (the same look) so it is not read back as "no choice"
    store.set(KEY_VARS, { world: state.world, archive: state.archive, sky: state.sky, motion: saved.motion, look: state.look === '' ? 'h0' : state.look });
  }
  function writeHistory(prev, opts) {
    const url = urlOf(state);
    if (opts.pop || opts.initial) { history.replaceState(history.state, '', url); return; }
    const a = hashOf(prev), b = hashOf(state);
    const stepping = prev.entry !== null && state.entry !== null && prev.view === state.view && prev.topic === state.topic;
    if (a === b || opts.replace || stepping) history.replaceState(history.state, '', url);
    else history.pushState({ v6: 1, back: a }, '', url);
  }

  /* ------------------------------------------------------------------ go */
  V6.go = function (partial, opts) {
    partial = partial || {}; opts = opts || {};
    const prev = Object.assign({}, state);
    const want = Object.assign({}, state, partial);
    const has = k => Object.prototype.hasOwnProperty.call(partial, k);
    if (has('view') && partial.view !== prev.view) {
      if (!has('topic')) want.topic = null;
      if (!has('entry')) want.entry = null;
      if (!has('game')) want.game = null;
      if (!has('place')) want.place = null;
    }
    if (has('place') && partial.place !== prev.place && !has('entry')) want.entry = null;
    if (has('topic') && partial.topic !== prev.topic && !has('entry')) want.entry = null;
    // going anywhere closes his page; opening it closes an entry page
    if (!has('me') && (has('view') || has('topic') || has('entry') || has('game'))) want.me = false;
    if (has('me') && partial.me) want.entry = null;
    if (has('world') && partial.world !== prev.world && !has('view') && (prev.view === 'archive' || prev.view === 'games' || prev.view === 'space')) {
      want.view = lastWorldView; want.topic = null; want.entry = null;
    }
    if (has('archive') && partial.archive !== prev.archive && !has('view') && prev.view !== 'archive') {
      want.view = 'archive'; want.topic = null; want.entry = null;
    }
    if (opts.list) cardList = opts.list.slice();
    Object.assign(state, normalize(want));
    if (!booted) return;
    if (state.topic !== prev.topic && state.topic && state.view === 'topics') {
      panelFocus = userRecent();
      const a = doc.activeElement;
      panelOpener = a && a !== doc.body && !(a.closest && a.closest('#panel')) ? a : null;
    }
    writeHistory(prev, opts);
    remember();
    route(prev, opts);
  };

  /** the character's look (the look editor calls this; leo.js listens for 'look') */
  V6.setLook = function (code) {
    code = cleanLook(code);
    if (code === state.look) return;
    state.look = code;
    if (booted) { history.replaceState(history.state, '', urlOf(state)); remember(); }
    V6.emit('look', code);
  };

  /** go back up (close the card or the panel). When the history entry before
      this one is exactly where we are going, step Back instead of piling up
      entries; the state changes at once and the popstate that follows is a no-op. */
  function leave(partial) {
    const target = normalize(Object.assign({}, state, partial));
    const hs = history.state;
    if (hs && hs.v6 && hs.back === hashOf(target) && !backPending) {
      backPending = true;
      setTimeout(() => { backPending = false; }, 800);
      const prev = Object.assign({}, state);
      Object.assign(state, target);
      route(prev, { pop: true });
      history.back();
      return;
    }
    V6.go(partial, { replace: true });
  }

  function onPop() {
    backPending = false;
    const next = normalize(Object.assign({}, state, readHash(location.hash)));
    if (hashOf(next) !== hashOf(state)) {
      const prev = Object.assign({}, state);
      Object.assign(state, next);
      route(prev, { pop: true });
    }
    history.replaceState(history.state, '', urlOf(state)); // the variations stay as they are
  }

  /* --------------------------------------------------------------- route */
  /** the transition between the pond and a room, from the room's def:
      def.fxIn / def.fxOut = 'dissolve' (default) | 'cut' | 'zoom' */
  function roomFx(before, id) {
    const dIn = V6.scenes[id], dOut = before && V6.scenes[before];
    if (before === id) return null;
    if (dIn && dIn.kind === 'room' && WORLDS.indexOf(before) >= 0) return dIn.fxIn === 'zoom' ? 'zoom-in' : (dIn.fxIn || 'dissolve');
    if (dOut && dOut.kind === 'room' && WORLDS.indexOf(id) >= 0) return dOut.fxOut === 'zoom' ? 'zoom-out' : (dOut.fxOut || 'dissolve');
    return null;
  }
  /** the rect a zoom goes into (or comes out of): the world's zoomRect(topic),
      in its frame's pixels; null lets the zoom aim at the middle */
  function zoomRect(sceneId, topic) {
    const inst = V6.instance ? V6.instance(sceneId) : null;
    try { return inst && inst.zoomRect ? inst.zoomRect(topic) : null; } catch (e) { console.error(e); return null; }
  }
  /** the film between two places in space, or between space and the pond: the
      way's own (V6.space.filmFor), with the rect of what was clicked in the old
      frame; false: a way without one (a dissolve); null: not a trip */
  function spaceFilm(prev, before, id) {
    const from = before === 'space' ? prev.place : before, to = id === 'space' ? state.place : id;
    if (from === to || (before !== 'space' && id !== 'space')) return null;
    const def = V6.space && V6.space.filmFor ? V6.space.filmFor(from, to) : null;
    if (!def) return false;
    return { def, from, to, rect: before === 'space' ? zoomRect('space', to) : zoomRect(before, 'moon') };
  }
  function route(prev, opts) {
    const id = sceneOf(state), before = V6.active ? V6.active() : null;
    const skyMoved = skyOf(prev.sky) !== skyOf(state.sky);
    let after = null; // a zoom out of a room starts (and a film learns where it lands) once the new scene has drawn
    // the transition snapshots what is on screen before anything changes
    if (!opts.initial && before && state.motion === 'on' && prev.motion === 'on') {
      // a world that moves between its own views (its camera, the character
      // walking over) sets instance.seamlessViews = true: no dissolve then
      const inst = V6.instance ? V6.instance(id) : null;
      const seamless = id === before && !skyMoved && !!(inst && inst.seamlessViews);
      const trip = opts.transition ? null : spaceFilm(prev, before, id);
      const tr = opts.transition || (trip ? 'film' : trip === false ? 'dissolve' : roomFx(before, id));
      if (tr === 'film') {
        fx.start('film', trip);
        after = () => fx.land(zoomRect(id, id === 'space' ? trip.from : 'moon'));   // where the place he left is in the new frame
      } else if (tr === 'cut' || tr === 'none') { /* the room draws its own way in (the stage opens dark) */ }
      else if (tr === 'zoom-in') { const topic = state.topic || prev.topic; fx.start('zoom', { dir: 'in', rect: zoomRect(before, topic) }); }
      else if (tr === 'zoom-out') { const topic = prev.topic; after = () => fx.start('zoom', { dir: 'out', rect: zoomRect(id, topic) }); }
      else if (tr === 'dissolve') fx.start('dissolve');
      else if (tr === 'zamboni' || (WORLDS.indexOf(id) >= 0 && prev.world !== state.world)) fx.start('zamboni');
      else if (!seamless && (id !== before || prev.view !== state.view || skyMoved)) fx.start('dissolve');
    }
    if (opts.initial || prev.motion !== state.motion) {
      V6.setMotion(state.motion === 'on');
      html.classList.toggle('motion-on', V6.motion);
      if (!V6.motion) fx.stop();
    }
    if (opts.initial || prev.sky !== state.sky) applySky();
    if (state.view === 'home' || state.view === 'topics') lastWorldView = state.view;
    // from one topic to another in a scene that opens the panel itself: the old one goes
    // first, or the scene finds a panel open and never asks for its own
    if (state.view === 'topics' && state.topic && panel.isOpen() && panel.topic() !== state.topic && !panelForce && ownsPanel(id)) panel.hide();
    showScene(id);
    if (after) after();
    syncPanel();
    syncCard();
    syncMe();
    syncHud();
    measureSafe(); // the HUD may have changed with the view (a game hides the variations)
    if (state.view === 'space') { /* the scene says where it is (space.js) */ }
    else if (!opts.initial && (prev.view !== state.view)) say(LABEL[state.view] + (state.topic ? ', ' + data().topic(state.topic).name : ''));
    else if (!opts.initial && state.view === 'games' && prev.game !== state.game) say(state.game && V6.games ? V6.games.title(state.game) : LABEL.games);
    V6.emit('route', state);
  }

  function showScene(id) {
    const params = { topic: state.topic, entry: state.entry, place: state.place };
    if (!V6.scenes[id]) V6.scene(id, placeholder(id));
    try { V6.show(id, state.view, params); }
    catch (e) {
      console.error(e);
      if (!(V6.scenes[id] && V6.scenes[id].placeholder)) { // create() threw: stand in for it
        V6.scene(id, placeholder(id));
        try { V6.show(id, state.view, params); } catch (e2) { console.error(e2); }
      }
    }
    const def = V6.scenes[id], stage = $('#stage');
    if (stage && def) stage.setAttribute('aria-label', def.title || LABEL[id] || id);
    try { V6.redraw(); } catch (e) { console.error(e); }
    reseatAll();
  }

  /** does this scene open the topic panel itself (a room always does) */
  function ownsPanel(id) {
    const inst = V6.instance ? V6.instance(id) : null;
    return inst ? !!inst.ownsPanel : ROOM_IDS.indexOf(id) >= 0;
  }

  /* ------------------------------------------------------------------ sky */
  function applySky() {
    const k = skyOf(state.sky);
    V6.setSky(k);
    html.dataset.sky = k;
  }
  function tickSky() {
    if (state.sky !== 'now') return;
    const k = skyOf('now');
    if (k === V6.sky) return;
    if (V6.motion) fx.start('dissolve');
    applySky();
    try { V6.redraw(); } catch (e) { console.error(e); }
  }

  /* ------------------------------------------------------------- the HUD */
  let varsOpen = true;
  let varsFolded = false;   // folded by the topic panel, to come back when it closes
  function syncHud() {
    html.dataset.view = state.view;
    html.dataset.world = state.world;
    html.dataset.archive = state.archive;
    html.dataset.game = state.game || '';
    html.dataset.room = roomOf(state) || '';
    html.dataset.place = state.place || '';
    $$('a[data-view]').forEach(a => {
      if (a.dataset.view === state.view) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    $$('.opt[data-set]').forEach(b => b.setAttribute('aria-pressed', String(state[b.dataset.set] === b.dataset.value)));
    const D = data(), name = D.person.name || 'Leonardo Carvalho';
    let t = name;
    if (state.me) t = ((V6.me && V6.me.title) || 'Me') + ' · ' + name;
    else if (state.view === 'games') t = (state.game && V6.games ? V6.games.title(state.game) : LABEL.games) + ' · ' + name;
    else if (state.entry !== null) t = D.entries[state.entry].t + ' · ' + name;
    else if (state.place) t = (V6.space ? V6.space.words[state.place].title : LABEL.space) + ' · ' + name;
    else if (state.topic) t = D.topic(state.topic).name + ' · ' + name;
    else if (state.view !== 'home') t = LABEL[state.view] + ' · ' + name;
    doc.title = t;
  }
  function setVarsOpen(open, save) {
    varsOpen = !!open; varsFolded = false;
    const t = $('#vars-toggle'), body = $('#vars-body');
    if (t) t.setAttribute('aria-expanded', String(varsOpen));
    if (body) body.hidden = !varsOpen;
    html.classList.toggle('vars-open', varsOpen);
    if (save && !isNarrow()) store.set(KEY_OPEN, varsOpen);
    measureSafe();
  }
  function wireHud() {
    $$('a[data-view]').forEach(a => a.addEventListener('click', e => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      V6.go({ view: a.dataset.view });
    }));
    $$('.opt[data-set]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.set, v = b.dataset.value;
      if (k === 'motion') { const saved = store.get(KEY_VARS) || {}; saved.motion = v; store.set(KEY_VARS, saved); }
      const p = {}; p[k] = v;
      V6.go(p);
    }));
    const lk = $('#look-open');
    if (lk) lk.addEventListener('click', () => {
      if (V6.look && V6.look.open) V6.look.open({ opener: lk });
      else say('The look editor is not loaded');
    });
    const tg = $('#vars-toggle');
    if (tg) tg.addEventListener('click', () => {
      setVarsOpen(!varsOpen, true);
      if (varsOpen && isNarrow()) { const first = $('#vars-body .opt[aria-pressed="true"]'); if (first) first.focus(); }
    });
    // arrow keys move between the options of a group, and between groups
    const body = $('#vars-body');
    if (body) body.addEventListener('keydown', e => {
      const b = e.target.closest && e.target.closest('.opt');
      if (!b) return;
      const opts = $$('.opt', body);
      const group = $$('.opt', b.parentNode), j = group.indexOf(b);
      let to = null;
      if (e.key === 'ArrowRight') to = group[Math.min(group.length - 1, j + 1)];
      else if (e.key === 'ArrowLeft') to = group[Math.max(0, j - 1)];
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const groups = $$('[role="group"]', body), gi = groups.indexOf(b.parentNode);
        const g2 = groups[gi + (e.key === 'ArrowDown' ? 1 : -1)];
        if (g2) { const o2 = $$('.opt', g2); to = o2[Math.min(j, o2.length - 1)]; }
      } else if (e.key === 'Home') to = opts[0];
      else if (e.key === 'End') to = opts[opts.length - 1];
      if (to || /^(Arrow|Home$|End$)/.test(e.key)) { e.preventDefault(); if (to) to.focus(); }
    });
  }

  /* -------------------------------------------------------------- safe() */
  let safeCss = { top: 0, bottom: 0, left: 0, right: 0 }, safeKey = '';
  function visible(el) { return el && !el.hidden && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'; }
  function measureSafe() {
    if (!booted) return;
    const vh = innerHeight, vw = html.clientWidth || innerWidth;
    let top = 0, bottom = 0, right = 0;
    ['.hud-name', '#tabs', '#vars-toggle', '#vars-body'].forEach(sel => {
      const el = $(sel);
      if (!visible(el)) return;
      const r = el.getBoundingClientRect();
      if (sel === '#vars-body' && isNarrow()) { if (isSheet()) bottom = Math.max(bottom, vh - r.top); return; }   // a sheet, never the top; in a short window it lies over the scene for a moment
      if (r.top + r.height / 2 < vh / 2) top = Math.max(top, r.bottom); else bottom = Math.max(bottom, vh - r.top);
    });
    const pn = $('#panel');
    if (pn && !pn.hidden && pn.getClientRects().length) {   // also while the variations lie over it on a phone
      const r = pn.getBoundingClientRect();
      if (isSheet()) bottom = Math.max(bottom, vh - r.top); else right = Math.max(right, vw - r.left);
    }
    safeCss = { top, bottom, left: 0, right };
    const s = safe(), key = s.top + ',' + s.bottom + ',' + s.right + ',' + V6.stage.px;
    if (key !== safeKey) { safeKey = key; V6.emit('safe', s); }
  }
  function safe() {
    const px = V6.stage.px || 1;
    return { top: Math.ceil(safeCss.top / px), bottom: Math.ceil(safeCss.bottom / px), left: 0, right: Math.ceil(safeCss.right / px) };
  }

  /* ------------------------------------------------------------- say() */
  let sayTimer = 0;
  function say(text) {
    const live = $('#live');
    if (!live) return;
    live.textContent = '';
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => { live.textContent = text; }, 80);
  }

  /* ------------------------------------------------------- pixel helpers */
  const dpr = () => V6.stage.dpr || window.devicePixelRatio || 1;
  const snap = v => Math.round(v * dpr()) / dpr();
  const iconCache = {};
  function iconURL(name) {
    if (!name || !V6.icons || !V6.icons.url) return null;
    if (iconCache[name] === undefined) {
      try { iconCache[name] = V6.icons.url(name, 1) || null; } catch (e) { iconCache[name] = null; }
    }
    return iconCache[name];
  }
  function iconImg(name, cls) {
    const url = iconURL(name);
    if (!url) return null;
    const im = doc.createElement('img');
    im.className = cls; im.alt = ''; im.src = url; im.decoding = 'async';
    return im;
  }

  /* -------------------------------------------------------------- hotspot */
  /** seat a plate around its hotspot: 3 art px away, 4 art px inside the
      screen, on whole device pixels, its tail on the T grid pointing at the
      hotspot's middle (02 notes, T7) */
  const FLIP = { top: ['top', 'bottom', 'right', 'left'], bottom: ['bottom', 'top', 'right', 'left'], left: ['left', 'right', 'top', 'bottom'], right: ['right', 'left', 'top', 'bottom'] };
  function seat(b) {
    const pl = b._plate;
    if (!pl || !pl.isConnected) return;
    const want = b._side, br = b.getBoundingClientRect(), pr = pl.getBoundingClientRect();
    const bw = br.width, bh = br.height, pw = pr.width, ph = pr.height;
    if (!pw) return;
    const px = V6.stage.px || 2, T = V6.stage.T || 2, gap = 3 * px, m = 4 * px;
    const vw = html.clientWidth || innerWidth, vh = innerHeight;
    const mt = b.closest('.layer--space') ? (safe().top + 1) * px : m;     // in space a card stays clear of his name and the keys
    const at = s => {
      let x = (bw - pw) / 2, y = -ph - gap;
      if (s === 'bottom') y = bh + gap;
      else if (s === 'left') { x = -pw - gap; y = (bh - ph) / 2; }
      else if (s === 'right') { x = bw + gap; y = (bh - ph) / 2; }
      x = snap(Math.max(m - br.left, Math.min(x, vw - m - pw - br.left)));
      y = snap(Math.max(mt - br.top, Math.min(y, vh - m - ph - br.top)));
      return { s, x, y, covers: x < bw && x + pw > 0 && y < bh && y + ph > 0 };
    };
    // the wanted side, unless keeping the plate on screen would push it over its
    // own hotspot: then the opposite side, then the other two
    let best = null;
    for (const s of FLIP[want] || [want]) { const p = at(s); if (!best) best = p; if (!p.covers) { best = p; break; } }
    const side = best.s, x = best.x, y = best.y, was = pl.dataset.side || want;
    if (was !== side) { pl.classList.remove('plate--' + was); pl.classList.add('plate--' + side); pl.dataset.side = side; }
    pl.style.left = x + 'px';
    pl.style.top = y + 'px';
    if (side === 'top' || side === 'bottom') {
      const tx = Math.round((bw / 2 - x) / T - 1.5); // the tail is 3 T wide
      pl.style.setProperty('--tx', Math.max(2, Math.min(Math.round(pw / T) - 5, tx)) * T + 'px');
    } else {
      const ty = Math.round((bh / 2 - y) / T - 1.5);
      pl.style.setProperty('--ty', Math.max(2, Math.min(Math.round(ph / T) - 5, ty)) * T + 'px');
    }
  }
  function hotspot(layer, o) {
    o = o || {};
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = 'hot' + (o.plateAlways ? ' hot--always' : '') + (o.className ? ' ' + o.className : '');
    b.setAttribute('aria-label', o.label || '');
    b._side = o.plate || 'top';
    if (b._side !== 'none') {
      const pl = doc.createElement('span');
      pl.className = 'plate plate--' + b._side;
      pl.setAttribute('aria-hidden', 'true');
      pl.textContent = o.label || '';
      b.appendChild(pl);
      b._plate = pl;
    }
    V6.place(b, o.x || 0, o.y || 0, o.w || 8, o.h || 8);
    b.v6on = false;
    let hover = false, focus = false;
    const update = () => {
      const on = hover || focus;
      if (on === b.v6on) return;
      b.v6on = on;
      b.classList.toggle('on', on);
      if (on) { seat(b); if (o.onEnter) try { o.onEnter(); } catch (e) { console.error(e); } }
      else if (o.onLeave) try { o.onLeave(); } catch (e) { console.error(e); }
    };
    b.addEventListener('pointerenter', () => { hover = true; update(); });
    b.addEventListener('pointerleave', () => { hover = false; update(); });
    b.addEventListener('focus', () => { focus = b.matches(':focus-visible'); update(); });
    b.addEventListener('blur', () => { focus = false; update(); });
    b.addEventListener('click', ev => {
      // Safari gives a clicked button no focus: do it, so closing a page or a
      // window comes back here (and Esc and the arrows reach the scene)
      if (doc.activeElement !== b && !b.hidden && b.isConnected) b.focus({ preventScroll: true });
      if (o.onActivate) o.onActivate(ev);
    });
    // a hidden element fires no pointerleave: let go of hover and focus when it hides
    // (the synthetic pointerleave also resets V6.hot.track's state for this button)
    b._release = () => { if (doc.activeElement === b) b.blur(); b.dispatchEvent(new Event('pointerleave')); hover = false; focus = false; update(); };
    if (window.MutationObserver) new MutationObserver(() => { if (b.hidden) b._release(); }).observe(b, { attributes: true, attributeFilter: ['hidden'] });
    (layer || $('#ui')).appendChild(b);
    if (o.plateAlways) requestAnimationFrame(() => seat(b));
    return b;
  }
  /** reset a hotspot's hover and focus (before hiding or reusing it) */
  function release(el) { if (el && el._release) el._release(); return el; }
  function move(el, x, y, w, h) {
    V6.place(el, x, y, w, h);
    if (el._plate && (el.v6on || el.classList.contains('hot--always'))) seat(el);
    return el;
  }
  function relabel(el, text) {
    el.setAttribute('aria-label', text);
    if (el._plate) { el._plate.textContent = text; if (el.v6on || el.classList.contains('hot--always')) seat(el); }
    return el;
  }
  function reseatAll() { $$('.hot.on, .hot--always').forEach(seat); }

  /* ---------------------------------------------------------------- panel */
  let panelFocus = false, panelForce = null, panelOpener = null;
  const panel = (function () {
    let el, head, title, line, icon, rows, closeBtn;
    let open = false, cur = null, ids = [], onClose = null;
    function init() {
      el = $('#panel'); if (!el) return;
      head = $('#panel-head', el); title = $('#panel-title', el); line = $('#panel-line', el);
      icon = $('#panel-icon', el); rows = $('#panel-rows', el); closeBtn = $('#panel-close', el);
      closeBtn.addEventListener('click', () => api.close());
    }
    function render(o) {
      const D = data(), tp = D.topic(o.topic) || { name: o.topic, line: '' };
      cur = o.topic;
      ids = (o.entries || D.byTopic(o.topic).map(e => e.i)).slice();
      el.style.setProperty('--tc', topicCol(o.topic, 2));
      el.style.setProperty('--tc-pale', topicCol(o.topic, 3));
      el.dataset.topic = o.topic;
      icon.textContent = '';
      const im = iconImg(tp.icon, 'icon icon--head');
      if (im) icon.appendChild(im);
      icon.hidden = !im;
      title.textContent = o.title || tp.name;
      line.textContent = o.line !== undefined ? o.line : tp.line;
      line.hidden = !line.textContent;
      rows.textContent = '';
      ids.forEach(i => {
        const e = D.entries[i];
        if (!e) return;
        const li = doc.createElement('li'), b = doc.createElement('button');
        b.type = 'button'; b.className = 'row mk';
        b.dataset.entry = i;
        const ri = iconImg(e.icon, 'icon icon--row');
        if (ri) b.appendChild(ri);
        const tx = doc.createElement('span'); tx.className = 'row-text';
        const t = doc.createElement('span'); t.className = 'row-title'; t.textContent = e.t;
        const w = doc.createElement('span'); w.className = 'row-when'; w.textContent = e.when;
        tx.append(t, w); b.appendChild(tx);
        b.addEventListener('click', () => V6.go({ entry: i }, { list: ids }));
        li.appendChild(b); rows.appendChild(li);
      });
      const li = doc.createElement('li'), all = doc.createElement('button');
      all.type = 'button'; all.className = 'row row--all mk';
      all.textContent = 'See all of it in the archive';
      all.addEventListener('click', () => V6.go({ view: 'archive', topic: cur }));
      li.appendChild(all); rows.appendChild(li);
    }
    function show(o) {
      if (!el) return;
      const same = open && cur === o.topic;
      if (!same) {
        if (open) hide(true);
        render(o);
        onClose = o.onClose || null;
        el.hidden = false;
        fitHead();
        el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
        rows.scrollTop = 0;
        if (!open) V6.sound.play('ui.open');
        open = true;
        if (varsOpen && (isNarrow() || clash())) { const back = !isNarrow(); setVarsOpen(false); varsFolded = back; }
        measureSafe();
      }
      if (panelFocus) { panelFocus = false; title.focus({ preventScroll: true }); }
    }
    function hide(swap) {
      if (!el || !open) return;
      const inside = el.contains(doc.activeElement);
      open = false; el.hidden = true;
      if (!swap) V6.sound.play('ui.close');
      const cb = onClose; onClose = null;
      if (cb) try { cb(); } catch (e) { console.error(e); }
      if (!swap) {
        if (varsFolded && !isNarrow()) setVarsOpen(true); else measureSafe();
        if (inside) {
          const o = panelOpener; panelOpener = null;
          if (o && o.isConnected && o.getClientRects().length) o.focus({ preventScroll: true });
          else focusHome();
        }
      }
    }
    const api = {
      open(o) {
        o = o || {};
        const t = o.topic || state.topic;
        if (!t || !data().topic(t)) return;
        if (state.view !== 'topics' || state.topic !== t) { panelForce = Object.assign({}, o, { topic: t }); V6.go({ view: 'topics', topic: t }); panelForce = null; return; }
        show(Object.assign({}, o, { topic: t }));
      },
      close() { if (state.topic && state.view === 'topics') leave({ topic: null }); else hide(); },
      isOpen: () => open,
      topic: () => (open ? cur : null),
      entries: () => ids.slice(),
      guess: panelGuess
    };
    /** the margins the panel covers once it is open, in art px, predicted
        before it opens: { top, right, bottom, left } (a room composes round it;
        on a phone it is a bottom sheet over about 58 % of the height) */
    /* on a phone the sheet is as tall as its topic's rows need: it is laid out
       unseen once per topic and window size, and its top (on its side, its left
       edge) read off */
    const sheetAt = {};
    function measureSheet(t, vw, vh, T) {
      const k = t + ':' + vw + 'x' + vh + ':' + T;
      if (sheetAt[k] === undefined) {
        let at = null;
        try {
          render({ topic: t });
          el.classList.remove('pop');   // no opening animation offsets the box
          el.style.visibility = 'hidden'; el.hidden = false;
          fitHead();
          const r = el.getBoundingClientRect();
          if (r.height > 0) at = { top: r.top, left: r.left };
        } catch (e) { console.error(e); }
        el.hidden = true; el.style.visibility = '';
        sheetAt[k] = at;
      }
      return sheetAt[k];
    }
    /** a title too wide for the space between the icon and Close goes under Close (v6.css) */
    function fitHead() {
      el.classList.remove('panel--long');
      if (title.scrollWidth > title.clientWidth + 1) el.classList.add('panel--long');
    }
    /** would the open variations window reach under the panel (a window about 760 to 950 px wide)? */
    function clash() {
      const b = $('#vars-body'), T = V6.stage.T || 2, vw = html.clientWidth || innerWidth;
      return !isNarrow() && visible(b) && b.getBoundingClientRect().right > vw - 224 * T - 2;
    }
    function panelGuess(topic) {
      const s = safe(), px = V6.stage.px || 2, T = V6.stage.T || 2;
      const vw = html.clientWidth || innerWidth, vh = innerHeight;
      if (open) return s;
      if (isNarrow()) {
        const t = topic || state.topic;
        const at = el && t && data().topic(t) ? measureSheet(t, vw, vh, T) : null;
        if (!isSheet()) return { top: s.top, left: 0, bottom: s.bottom, right: Math.ceil((at ? vw - at.left : vw * 0.54) / px) };
        const b = at ? Math.ceil((vh - at.top) / px) : Math.ceil((32 + 28 * T + 0.58 * vh) / px);
        return { top: s.top, left: 0, right: 0, bottom: Math.max(s.bottom, b) };
      }
      const gut = 8 * T;
      // where the variations window would reach under the panel, it folds as the panel opens
      const bottom = varsOpen && clash() ? Math.ceil((vh - $('#vars-toggle').getBoundingClientRect().top) / px) : s.bottom;
      return { top: s.top, left: 0, bottom, right: Math.max(s.right, Math.ceil((gut + Math.min(216 * T, vw - 2 * gut)) / px)) };
    }
    return Object.assign(api, { init, show, hide, clash, sheet: isSheet, fit: () => { if (open) fitHead(); }, el: () => el, heading: () => title });
  })();
  function syncPanel() {
    const want = state.view === 'topics' && state.topic;
    if (!want) { panelFocus = false; panel.hide(); return; }
    if (panel.isOpen() && panel.topic() === state.topic) return;
    if (panelForce && panelForce.topic === state.topic) { panel.show(panelForce); return; }
    const inst = V6.instance && V6.instance(V6.active());
    if (inst && inst.ownsPanel) { panel.hide(); return; } // the scene opens it when it is ready
    panel.show({ topic: state.topic });
  }

  /** where focus goes when what held it closes */
  function focusHome() {
    const h = panel.isOpen() ? panel.heading() : null;
    if (h) { h.focus({ preventScroll: true }); return; }
    const a = $('.tab[aria-current="page"]') || (state.view === 'space' && $('.space-title')) || $('.hud-name');   // space has no tab
    if (a && userRecent()) a.focus({ preventScroll: true });
  }

  /* ----------------------------------------------------------------- card
     The entry page: the modal dialog #card, filled and laid out by page.js
     (V6.page, its header documents it). Here: the list Previous and Next step
     through, opening and closing with the route, focus (the title on open, back
     to the opener on close), Esc and the backdrop. Without page.js the dialog
     falls back to the small card: icon, chip, title, date and note. */
  const card = (function () {
    let dlg, title, when, note, chip, icon, prev, next, closeBtn, count;
    let cur = null, list = [], opener = null, closing = false, usePage = false;
    function init() {
      dlg = $('#card'); if (!dlg) return;
      title = $('#card-title', dlg); when = $('#card-when', dlg); note = $('#card-note', dlg);
      chip = $('#card-chip', dlg); icon = $('#card-icon', dlg); count = $('#card-count', dlg);
      prev = $('#card-prev', dlg); next = $('#card-next', dlg); closeBtn = $('#card-close', dlg);
      dlg.addEventListener('cancel', e => { e.preventDefault(); api.close(); });
      dlg.addEventListener('close', () => { if (!closing && state.entry !== null) leave({ entry: null }); });
      dlg.addEventListener('click', e => { if (e.target === dlg) api.close(); }); // the dimmed backdrop
      if (V6.page && V6.page.init && $('#card-body', dlg)) {
        try { V6.page.init(dlg, { step, close: () => api.close() }); usePage = true; return; }
        catch (e) { console.error(e); }
      }
      // the small card (page.js missing or broken)
      dlg.classList.remove('pg');
      prev.addEventListener('click', () => step(-1));
      next.addEventListener('click', () => step(1));
      closeBtn.addEventListener('click', () => api.close());
      dlg.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      });
    }
    function defaultList(i) {
      if (cardList && cardList.indexOf(i) >= 0) return cardList;
      // a card opened by the route (a link, Back, Forward) follows the scene's own order
      const inst = V6.instance && V6.active ? V6.instance(V6.active()) : null;
      if (inst && typeof inst.cardList === 'function') {
        try { const l = inst.cardList(); if (l && l.indexOf(i) >= 0) return l.slice(); } catch (e) { console.error(e); }
      }
      if (panel.isOpen()) { const p = panel.entries(); if (p.indexOf(i) >= 0) return p; }
      if (state.topic) { const t = data().byTopic(state.topic).map(e => e.i); if (t.indexOf(i) >= 0) return t; }
      return data().entries.map(e => e.i);
    }
    function render(i, opening) {
      const D = data(), e = D.entries[i], tp = D.topic(e.d) || { name: e.d };
      cur = i; list = defaultList(i);
      if (usePage) {
        try { V6.page.render(i, { list, opening }); return; }
        catch (err) { console.error(err); }
      }
      dlg.style.setProperty('--tc', topicCol(e.d, 2));
      dlg.dataset.topic = e.d;
      icon.textContent = '';
      const im = iconImg(e.icon, 'icon icon--card');
      if (im) icon.appendChild(im);
      icon.hidden = !im;
      chip.textContent = tp.name;
      title.textContent = e.t;
      when.textContent = e.when;
      note.textContent = e.note || '';
      note.hidden = !e.note;
      const k = list.indexOf(i);
      prev.disabled = k <= 0;
      next.disabled = k < 0 || k >= list.length - 1;
      count.textContent = list.length > 1 && k >= 0 ? (k + 1) + ' of ' + list.length : '';
    }
    function place() {
      if (!dlg || !dlg.open) return;
      const r = dlg.getBoundingClientRect(), vw = html.clientWidth || innerWidth, vh = innerHeight;
      dlg.style.left = snap(Math.max(0, (vw - r.width) / 2)) + 'px';
      dlg.style.top = snap(Math.max(0, (vh - r.height) / 2)) + 'px';
    }
    function show(i) {
      if (!dlg) return;
      const wasOpen = dlg.open;
      if (!wasOpen) {
        const a = doc.activeElement;
        opener = a && a !== doc.body && !dlg.contains(a) ? a : null;
      }
      render(i, !wasOpen);
      if (!wasOpen) {
        V6.sound.play('ui.page');
        try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); }
        dlg.classList.remove('pop'); void dlg.offsetWidth; dlg.classList.add('pop');
        title.focus({ preventScroll: true });
        if (usePage) try { V6.page.opened(); } catch (e) { console.error(e); }
      } else {
        const a = doc.activeElement;
        if (!dlg.contains(a) || a.disabled) title.focus({ preventScroll: true });
      }
      place();
    }
    function hide() {
      if (!dlg || !dlg.open) { cardList = null; return; }
      closing = true;
      V6.sound.play('ui.close');
      dlg.close();
      closing = false;
      if (usePage) try { V6.page.closed(); } catch (e) { console.error(e); }
      cur = null; cardList = null;
      const o = opener; opener = null;
      if (o && o.isConnected && o.getClientRects().length) o.focus({ preventScroll: true });
      else focusHome();
    }
    function step(d) {
      const k = list.indexOf(cur), j = k + d;
      if (k < 0 || j < 0 || j >= list.length) return;
      V6.go({ entry: list[j] }, { replace: true, list });
    }
    const api = {
      open(i, o) {
        if (o && o.list) cardList = o.list.slice();
        if (state.entry !== i) V6.go({ entry: i }, o && o.list ? { list: o.list } : {});
        else show(i);
      },
      close() { if (state.entry !== null) leave({ entry: null }); else hide(); },
      isOpen: () => !!(dlg && dlg.open)
    };
    const relay = () => { place(); if (usePage && V6.page.place) V6.page.place(); };
    return Object.assign(api, { init, show, hide, place: relay });
  })();
  function syncCard() {
    if (state.entry === null) card.hide();
    else card.show(state.entry);
  }

  /* ------------------------------------------------------------ his page
     #me: his own page, found by clicking him five times (egg.js) and drawn
     by me.js (V6.me = { open(), close(), isOpen(), title }). The route opens
     and closes it; me.js calls V6.leave({ me: false }) when the visitor
     closes it, so Back and Forward step through it like an entry page. */
  function syncMe() {
    const M = V6.me;
    if (!M) return;
    try {
      if (state.me) { if (!M.isOpen()) M.open(); }
      else if (M.isOpen()) M.close();
    } catch (e) { console.error(e); }
  }

  /* -------------------------------------------------------------- press
     Buttons, tabs and options show their pressed state for at least 50 ms,
     however quick the click; Space holds it, Enter flashes it for 80 ms
     (02 notes, T13). CSS styles .is-pressed. */
  function wirePress() {
    const SEL = '.btn, .tab, .opt';
    let held = null, since = 0;
    const press = el => { held = el; since = performance.now(); el.classList.add('is-pressed'); };
    const release = () => {
      const el = held; held = null;
      if (!el) return;
      setTimeout(() => el.classList.remove('is-pressed'), Math.max(0, 50 - (performance.now() - since)));
    };
    doc.addEventListener('pointerdown', e => {
      const el = e.button === 0 && e.target.closest && e.target.closest(SEL);
      if (el && !el.disabled) press(el);
    });
    doc.addEventListener('pointerup', release);
    doc.addEventListener('pointercancel', release);
    doc.addEventListener('keydown', e => {
      const el = !e.repeat && e.target.closest && e.target.closest(SEL);
      if (!el || el.disabled) return;
      if (e.key === ' ') press(el);
      else if (e.key === 'Enter') { el.classList.add('is-pressed'); setTimeout(() => el.classList.remove('is-pressed'), 80); }
    });
    doc.addEventListener('keyup', e => { if (e.key === ' ') release(); });
  }

  /* --------------------------------------------------------------- keys */
  // keys typed in these never reach a scene: the HUD, the panel, the
  // variations, the entry page, the look editor and a game's own windows
  const SHELL = '.hud, #panel, #vars, #card, #page, #look, .game-ui, #me-page, .term-ui, .stage-ui';
  function wireKeys() {
    // every key counts as input, even one a room's own menu stops (V6.ui.recentInput)
    doc.addEventListener('keydown', () => { lastInput = performance.now(); }, true);
    // runs before the engine's own keydown listener (added later, in V6.boot)
    const sent = new Set();                      // the keys the scene has seen go down
    doc.addEventListener('keydown', e => {
      lastInput = performance.now();
      const t = e.target;
      const inShell = t && t.closest && t.closest(SHELL);
      // a held Enter is one click on a thing in space, not one after another
      if (e.repeat && e.key === 'Enter' && !fx.running() && t && t.closest && t.closest('.layer--space .hot')) { e.preventDefault(); return; }
      if (fx.running() && !/^(Shift|Control|Alt|Meta|Tab)$/.test(e.key)) { // a key skips a transition
        const f = fx.filming();
        if (f && e.repeat && !inShell && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); return; } // the key that started it, still down
        fx.stop();
        if (f && !inShell && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); return; } // a film: and nothing else
      }
      if (e.key === 'Escape' && !card.isOpen() && !(V6.me && V6.me.isOpen && V6.me.isOpen())) {
        // the variations over the scene, or over the panel, are the topmost: they fold first
        if (varsOpen && (isNarrow() || (panel.isOpen() && panel.clash()))) { e.preventDefault(); e.stopImmediatePropagation(); setVarsOpen(false); const tg = $('#vars-toggle'); if (tg) tg.focus(); return; }
        if (panel.isOpen()) { e.preventDefault(); e.stopImmediatePropagation(); panel.close(); return; }
      }
      if (inShell) e.stopImmediatePropagation(); else sent.add(e.key); // keys typed in the HUD never move the world
    });
    // the matching keyups too: a scene that tracks held keys must never see the
    // release of a key it did not receive (the card's arrows used to stop a walk),
    // and always that of one it did, wherever the focus has gone since
    doc.addEventListener('keyup', e => {
      const t = e.target, had = sent.delete(e.key);
      if (!had && t && t.closest && t.closest(SHELL)) e.stopImmediatePropagation();
    });
    let eaten = -1e9;   // a click that ended a film goes no further (the HUD's do)
    doc.addEventListener('pointerdown', e => {
      lastInput = performance.now();
      if (!fx.running()) return;
      const f = fx.filming();
      fx.stop(); // a click skips a transition (02 notes, T19)
      if (f && !(e.target.closest && e.target.closest(SHELL))) { eaten = performance.now(); e.stopImmediatePropagation(); }
    }, true);
    doc.addEventListener('click', e => {
      if (performance.now() - eaten < 900) { eaten = -1e9; e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
  }

  /* ---------------------------------------------------- the placeholder
     Plain ground and the scene's name. A world's Topics view gets the five
     topics as hotspots, an archive's view one hotspot per topic that opens its
     first entry, so the panel and the card can be reached before the real
     module exists. Each module's owner replaces it by registering the scene. */
  function placeholder(id) {
    const kind = ARCHIVES.indexOf(id) >= 0 ? 'archive' : ROOM_IDS.indexOf(id) >= 0 ? 'room' : 'world';
    return {
      kind, title: LABEL[id] || id, placeholder: true,
      create(ctx) {
        let W = V6.stage.W, H = V6.stage.H, lit = -1;
        const spots = [], xs = [];
        const D = data();
        function lay() {
          const s = safe(), n = spots.length, gy = Math.round(H * 0.62), span = Math.max(40, W - s.right - 24);
          spots.forEach((b, k) => {
            xs[k] = 12 + Math.round(((k + 0.5) / n) * span) - 7;
            move(b, xs[k], gy - 18, 14, 18);
          });
        }
        if (kind !== 'room') D.topics.forEach((tp, k) => {
          const b = hotspot(ctx.layer, {
            x: 0, y: 0, w: 14, h: 18, label: tp.name, plate: 'top', plateAlways: kind === 'world',
            onEnter: () => { lit = k; }, onLeave: () => { if (lit === k) lit = -1; },
            onActivate: () => {
              if (kind === 'world') V6.go({ view: 'topics', topic: tp.key });
              else { const l = D.byTopic(tp.key).map(e => e.i); if (l.length) card.open(l[0], { list: l }); }
            }
          });
          b.hidden = true;
          spots.push(b);
        });
        V6.on('safe', () => { if (spots.length && !spots[0].hidden && !ctx.layer.hidden) lay(); });
        return {
          show(v) {
            const on = (kind === 'world' && v === 'topics') || kind === 'archive';
            spots.forEach(b => { b.hidden = !on; });
            if (on) lay();
          },
          resize(w, h) { W = w; H = h; if (spots.length && !spots[0].hidden) lay(); },
          frame(g) {
            const P = V6.skyPal ? V6.skyPal() : null, sky = P ? P.sky : ['#1b1824', '#211e2d', '#282738', '#303145', '#3a3c52'];
            const ground = P ? P.ground : ['#3d3e4c', '#474a5a', '#545665', '#5c6072'], gy = Math.round(H * 0.62);
            for (let k = 0; k < sky.length; k++) g.r(0, Math.floor((gy * k) / sky.length), W, Math.ceil(gy / sky.length) + 1, sky[k]);
            g.r(0, gy, W, H - gy, ground[2]);
            g.hl(0, gy, W, ground[3]);
            g.text((kind === 'world' ? 'World: ' : kind === 'room' ? 'Room: ' : 'Archive: ') + (LABEL[id] || id), Math.round(W / 2), Math.round(gy / 2), (P && P.text) || '#eceef6', { align: 'center' });
            g.text('placeholder, its module replaces it', Math.round(W / 2), Math.round(gy / 2) + 12, (P && P.sub) || '#c3c6d8', { align: 'center', size: 'small' });
            if (spots.length && !spots[0].hidden) {
              spots.forEach((b, k) => {
                const tp = D.topics[k], x = xs[k] + 4, y = gy - 14;
                if (lit === k) g.box(x - 1, y - 1, 8, 16, (V6.PAL && V6.PAL.cream) || '#ffe2a8');
                g.r(x, y, 6, 14, topicCol(tp.key, 1));
                g.hl(x, y, 6, topicCol(tp.key, 2));
              });
            }
          }
        };
      }
    };
  }

  /* ---------------------------------------------------------- transitions
     The fx canvas works at the stage's base resolution (zoom 1 art pixels),
     so the Zamboni is the same size over every scene; a zoom 2 frame is
     doubled when it is captured. */
  const fx = (function () {
    let cv = null, c2 = null, img = null, g = null, W = 0, H = 0, S = 1;
    let old = null, kind = null, t0 = 0, raf = 0, lastKey = '', lastNow = 0, spray = [], frozen = null;
    let passT = null, lastRear = 0, lastPass = -1, zoom = null, film = null;
    const DISSOLVE_MS = 320, ZAMBONI_MS = 1400, DRY_MS = 400; // the wet trail dries in 3 steps of DRY_MS
    /* the zoom into a screen (round three, the Build room): whole-number
       scales, each held ZOOM_MS, nearest neighbour, so every pixel of the
       laptop's screen grows into a block until the screen covers the window;
       out of it, the same steps backwards over the world's live frame */
    const ZOOM_MS = 55, ZOOM_STEPS = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128];
    const BAY = V6.BAYER || [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

    function init() {
      cv = $('#fx');
      if (!cv) return;
      c2 = cv.getContext('2d');
      addEventListener('resize', stop);
    }
    function size() {
      const vw = html.clientWidth || innerWidth, vh = innerHeight;
      S = V6.stage.S || 2;
      const w = Math.ceil(vw / S), h = Math.ceil(vh / S);
      if (w !== W || h !== H || !img) {
        W = w; H = h; cv.width = W; cv.height = H;
        img = c2.createImageData(W, H);
        g = new V6.Surface(W, H, img.data.buffer);
      }
      cv.style.width = (W * S) + 'px';
      cv.style.height = (H * S) + 'px';
    }
    /** the stage frame alone, at the fx canvas's resolution */
    function frameNow(out) {
      out = out || new Uint32Array(W * H);
      const scr = V6.screen;
      if (scr) {
        const z = Math.max(1, Math.round((V6.stage.px || S) / S)), sw = scr.W, sh = scr.H, sb = scr.buf;
        for (let y = 0; y < H; y++) {
          const row = Math.min(sh - 1, (y / z) | 0) * sw, o = y * W;
          for (let x = 0; x < W; x++) out[o + x] = sb[row + Math.min(sw - 1, (x / z) | 0)] | 0xFF000000;
        }
      }
      return out;
    }
    /** what is on screen now: the stage frame, under any transition still running */
    function grab() {
      const out = frameNow();
      if (kind && g && g.buf.length === out.length) { const b = g.buf; for (let i = 0; i < b.length; i++) if (b[i]) out[i] = b[i]; }
      return out;
    }
    /** a zoom's plan: the rect (the scene frame's pixels) in fx pixels, and
        the scales from 1 up to the one at which the rect covers the window */
    function zoomPlan(o) {
      const z = Math.max(1, Math.round((V6.stage.px || S) / S));
      const r = o.rect && o.rect.w > 0 && o.rect.h > 0 ? o.rect : { x: V6.stage.W / 2 - 8, y: V6.stage.H / 2 - 5, w: 16, h: 10 };
      const R = { x: Math.round(r.x * z), y: Math.round(r.y * z), w: Math.max(1, Math.round(r.w * z)), h: Math.max(1, Math.round(r.h * z)) };
      const zmax = Math.max(2, Math.ceil(Math.max(W / R.w, H / R.h)));
      const steps = ZOOM_STEPS.filter(s => s < zmax).concat([zmax]);
      return { dir: o.dir === 'out' ? 'out' : 'in', R, zmax, steps: o.dir === 'out' ? steps.slice().reverse() : steps, cx: Math.floor(R.x + R.w / 2), cy: Math.floor(R.y + R.h / 2), live: null };
    }
    /** src magnified z times round the rect's middle, which slides to the
        window's middle as z grows (identity at z = 1); outside src is ink */
    function magnify(src, z, Z) {
      const b = g.buf, black = 0xFF000000;
      if (z <= 1) { b.set(src); return; }
      const k = (z - 1) / (Z.zmax - 1);
      const offX = Math.round(Z.cx + (W / 2 - Z.cx) * k), offY = Math.round(Z.cy + (H / 2 - Z.cy) * k);
      for (let Y = 0; Y < H; Y++) {
        const sy = Math.floor((Y - offY) / z) + Z.cy, o = Y * W;
        if (sy < 0 || sy >= H) { b.fill(black, o, o + W); continue; }
        const row = sy * W;
        for (let X = 0; X < W; X++) {
          const sx = Math.floor((X - offX) / z) + Z.cx;
          b[o + X] = sx >= 0 && sx < W ? (src[row + sx] | 0xFF000000) : black;
        }
      }
    }
    function start(k, o) {
      if (!cv || !V6.screen || !V6.motion) return;
      size();
      old = grab();
      kind = k; t0 = performance.now(); lastKey = ''; lastNow = t0; spray = [];
      passT = new Float32Array(W).fill(-1); lastRear = 0; lastPass = -1;
      zoom = k === 'zoom' ? zoomPlan(o || {}) : null;
      film = k === 'film' ? filmPlan(o) : null;
      cv.hidden = false;
      V6.emit('transition', { kind: k, phase: 'start', dir: zoom ? zoom.dir : null });
      const snd = film ? film.def.sound : o && o.sound ? o.sound : null;
      if (film) { if (snd) V6.sound.play(snd); }
      else V6.sound.play(snd ? snd : k === 'zamboni' ? 'ui.wipe' : k === 'zoom' ? (zoom.dir === 'out' ? 'term.zoomout' : 'term.zoom') : 'ui.dissolve');
      paint(t0);
      if (!raf) raf = requestAnimationFrame(loop);
    }
    /** a film (V6.space.film's def): its own drawing, once a frame, over the new
        scene. F: old (the frame it leaves, packed), live() (the new scene's frame
        now), W, H, from, to, rect (what was clicked, in the old frame, fx pixels),
        dest (where the place he left is in the new frame, known from the second
        draw on; null if nowhere), u 0..1, t and dt in seconds, S (the film's own
        notes). What it leaves at 0 in g shows the new scene. */
    function filmPlan(o) {
      return { def: o.def, live: null, F: { old, W, H, from: o.from, to: o.to, rect: toFx(o.rect), dest: null, u: 0, t: 0, dt: 0, S: {}, live: () => (film.live = frameNow(film.live)) } };
    }
    function toFx(r) {
      if (!r || !(r.w > 0)) return null;
      const z = Math.max(1, Math.round((V6.stage.px || S) / S));
      return { x: r.x * z, y: r.y * z, w: r.w * z, h: r.h * z };
    }
    function land(rect) { if (film) film.F.dest = toFx(rect); }
    /** the film on screen: { u, open } (open: how far in the new scene starts to show), or null */
    function filming() { return kind === 'film' && film ? { u: film.F.u, open: film.def.open === undefined ? 0.8 : film.def.open } : null; }
    function loop(now) {
      raf = 0;
      if (!kind) return;
      if (frozen !== null) now = t0 + frozen;
      if (!paint(now)) { stop(); return; }
      raf = requestAnimationFrame(loop);
    }
    /** checking aid: hold the running transition at ms milliseconds (null lets it go) */
    function freeze(ms) {
      if (ms === null || ms === undefined) { if (frozen !== null) t0 = performance.now() - frozen; frozen = null; }
      else frozen = ms;
    }
    function stop() {
      const was = kind, dir = zoom ? zoom.dir : null;
      kind = null; old = null; spray = []; frozen = null; zoom = null; film = null;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (cv) cv.hidden = true;
      if (was) V6.emit('transition', { kind: was, phase: 'end', dir });
    }
    function paint(now) {
      const e = now - t0;
      if (kind === 'film') {
        const F = film.F, sec = e / 1000;
        if (e >= film.def.ms) return false;
        if (e > 0 && now - lastNow < 1000 / V6.fps - 3 && frozen === null) return true;   // at the scenes' own rate
        F.u = e / film.def.ms; F.dt = Math.max(0, Math.min(0.1, sec - F.t)); F.t = sec; lastNow = now;
        g.buf.fill(0);
        try { film.def.draw(g, F.u, F); } catch (err) { console.error(err); return false; }
        c2.putImageData(img, 0, 0);
        return true;
      }
      if (kind === 'zoom') {
        const Z = zoom, i = Math.floor(e / ZOOM_MS);
        // in: hold the covering step one beat before the room shows; out: done at 1
        if (i >= Z.steps.length + (Z.dir === 'in' ? 1 : 0)) return false;
        const z = Z.steps[Math.min(i, Z.steps.length - 1)];
        if (Z.dir === 'in') {
          if (lastKey === 'z' + z) return true; // the world's last frame, held: each step is drawn once
          lastKey = 'z' + z;
          magnify(old, z, Z);
        } else {
          Z.live = frameNow(Z.live); // the world it lands in, live under the zoom
          magnify(Z.live, z, Z);
        }
        c2.putImageData(img, 0, 0);
        return true;
      }
      if (kind === 'dissolve') {
        const step = Math.floor(e / (DISSOLVE_MS / 8)) + 1; // 1..8: an eighth more of the new frame each step
        if (step >= 8) return false;
        if (lastKey === 'd' + step) return true;
        lastKey = 'd' + step;
        const lim = step * 2, b = g.buf;
        for (let y = 0; y < H; y++) {
          const r = (y & 3) << 2, o = y * W;
          for (let x = 0; x < W; x++) b[o + x] = BAY[(x & 3) | r] < lim ? 0 : old[o + x];
        }
        c2.putImageData(img, 0, 0);
        return true;
      }
      if (kind === 'zamboni') {
        const p = Math.min(1, e / ZAMBONI_MS);
        const dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
        // after the machine has gone, the trail it left dries; then it is over
        if (p >= 1 && (lastPass < 0 || e - lastPass > DRY_MS * 3)) return false;
        const Z = zamboni();
        // the machine pulls away for the first fifth, then holds its speed, from
        // just off the left edge until the wipe line has crossed the right edge
        const a = 0.2, v = 1 / (1 - a / 2), q = p < a ? v * p * p / (2 * a) : v * (a / 2 + p - a);
        const rear = Math.round(V6.lerp(-Z.W, W + 18, q));
        for (let x = Math.max(0, lastRear); x < Math.min(W, rear); x++) { passT[x] = e; lastPass = e; }
        lastRear = Math.max(lastRear, rear);
        drawWipe(rear, e, dt);
        c2.putImageData(img, 0, 0);
        return true;
      }
      return false;
    }

    /* The wipe: left of the machine's rear the new world shows; a seam of fresh
       ice trails it, glossy at the line and thinning through the dither; to the
       right the old frame waits. The machine runs along the bottom, above the HUD. */
    function drawWipe(rear, ms, dt) {
      const P = V6.PAL, ice = (V6.skyPal ? V6.skyPal().ice : P.sky.night.ice), b = g.buf;
      const cIce = [V6.col(ice[0]), V6.col(ice[1]), V6.col(ice[2]), V6.col(P.slate[9])];
      const SEAM = 10;
      for (let y = 0; y < H; y++) {
        const o = y * W, r = (y & 3) << 2;
        for (let x = 0; x < W; x++) {
          const d = rear - x; // > 0 behind the machine
          if (d <= 0) { b[o + x] = old[o + x]; continue; }
          if (d > SEAM) { b[o + x] = 0; continue; }
          const lvl = 1 - (d - 1) / SEAM, th = BAY[(x & 3) | r] / 16;
          b[o + x] = th < lvl ? (d <= 1 ? cIce[3] : d <= 3 ? cIce[2] : cIce[1]) : 0;
        }
      }
      const Z = zamboni(), track = trackY();
      // the wet trail behind the towel: a 2 px band, lighter on top, with a
      // 1 px glint every 6 to 10 px, drying column by column from solid to a
      // 50% checker to 25% to gone (05 notes, T25)
      const glint = cIce[3];
      for (let x = 0; x < W; x++) {
        const at = passT[x];
        if (at < 0) continue;
        const age = ms - at, lvl = age < DRY_MS ? 1 : age < DRY_MS * 2 ? 0.5 : age < DRY_MS * 3 ? 0.25 : 0;
        if (!lvl) continue;
        if (lvl >= 1 || BAY[(x & 3) | ((track & 3) << 2)] / 16 < lvl) g.p(x, track, cIce[2]);
        if (lvl >= 1 || BAY[(x & 3) | (((track + 1) & 3) << 2)] / 16 < lvl) g.p(x, track + 1, cIce[1]);
        if (lvl >= 0.5 && V6.hash(x, 7, 3) < 0.125) g.p(x, track, glint);
      }
      // spray off the conditioner: shavings thrown back and up, falling onto the
      // new ice, light and dark specks (Zamboni Mayhem trails dark ones)
      if (dt > 0 && rear > -Z.W && rear < W + 8) {
        const n = Math.random() < 0.55 ? 1 : 2;
        for (let i = 0; i < n; i++) spray.push({
          x: rear + 1, y: track - 2 - Math.random() * 4,
          vx: -(20 + Math.random() * 46), vy: -(12 + Math.random() * 34),
          age: 0, life: 0.3 + Math.random() * 0.25, dark: Math.random() < 0.35
        });
      }
      const dark = V6.col(V6.PAL.slate[3]);
      for (let i = spray.length - 1; i >= 0; i--) {
        const s = spray[i];
        s.age += dt; s.vy += 170 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
        if (s.age > s.life || s.y > track) { spray.splice(i, 1); continue; }
        const x = Math.round(s.x), y = Math.round(s.y), k = 1 - s.age / s.life;
        if (BAY[(x & 3) | ((y & 3) << 2)] / 16 < k + 0.25) g.p(x, y, s.dark ? dark : k > 0.5 ? cIce[3] : cIce[2]);
      }
      // the machine itself: its rear at the wipe line, wheels and towel on the ice line
      drawZamboni(g, rear, track - Z.H, ms);
    }
    function trackY() {
      const s = safe(), px = V6.stage.px || S;
      const bottomBase = Math.ceil((s.bottom * px) / S);
      return Math.max(Math.round(H * 0.45), H - bottomBase - 5);
    }
    return { init, start, stop, freeze, land, filming, running: () => !!kind };
  })();

  /* ---------------------------------------------------------- the Zamboni
     About 40 x 22 art px, side view, driving right: the snow tank as a tall box
     at the front with its lid sloping down to the nose, the operator's seat high
     at the back, the conditioner box trailing low at the rear with its towel on
     the ice. White body, a rink-blue band, slate shadows, ink outline; light
     from the upper left. The driver is V6.leo.pose when the character exists. */
  const ZROWS = [
    // 40 x 22, driving right. The snow tank is the tall box at the front, its
    // lid sloping to the nose and a rink-blue decal on its side; the seat rises
    // at the back with the wheel in front of it; the conditioner box hangs low
    // at the rear (checkered, as in Zamboni Mayhem) with the towel on the ice.
    // k ink outline; W w m: white body lit, base, shade (light from the upper
    // left); b B c: rink band and decal; t T: seat; d: steering; e E q: the
    // conditioner; o s: towel. Wheels and the beacon are drawn live.
    '...............kkkkkkkkkkkkkkkkkkk......',
    '.....kkkk......kWWWWWWWWWWWWWWWWWWk.....',
    '.....ktTk......kWwwwwwwwwwwwwwwwwwWk....',
    '.....ktTk......kWmmmmmmmmmmmmmmmmmmWk...',
    '.....ktTk......kWwwwwwwwwwwwwwwwwwwwWk..',
    '.....ktTk......kWwwwbbbbbbbbbbbbwwwwwWk.',
    '.....ktTk......kWwwwbccbcccbcbcbwwwwwwmk',
    '.....ktTkkkkkk.kWwwwbbbbbbbbbbbbwwwwwwmk',
    '.....ktttttttkkkWwwwwwwwwwwwwwwwwwwwwwmk',
    '.kkkkkkkTTTTTTkkWwwwwwwwwwwwwwwwwwwwwwmk',
    '.keeeeekWWWWWWWWWwwwwwwwwwwwwwwwwwwwwwmk',
    '.kEqEqEkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwmk',
    '.kqEqEqkbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbk',
    '.kEqEqEkBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBk',
    '.kqEqEqkwwwkkkkkkkkwwwwwwwwwwkkkkkkkkwmk',
    '.kEqEqEkmmk........kmmmmmmmmk........kmk',
    '.kqEqEqkkkk........kkkkkkkkkk........kkk',
    '.kEqEqEk................................',
    '.kEEEEEk................................',
    'kooooooook..............................',
    'kssssssssk..............................',
    '.kkkkkkkk...............................'
  ];
  let ZAM = null;
  function zamboni() {
    if (ZAM) return ZAM;
    const P = V6.PAL, s = P.slate, rink = P.topic.rink;
    const pal = {
      k: P.ink, W: s[9], w: s[8], m: s[7], s: s[6], d: s[3],
      b: rink[1], B: rink[0], c: rink[3],
      t: P.cloth[3], T: P.cloth[1],
      e: s[5], E: s[4], q: s[3], o: s[7]
    };
    ZAM = V6.sprite(ZROWS, pal);
    ZAM.C = { tyre: s[0], rim: s[3], hub: s[7], hubHi: s[9] };
    return ZAM;
  }
  /** a 7 px tyre with a cross hub that turns: + then x, 12 frames a second */
  function wheel(g, cx, cy, C, f) {
    g.r(cx - 2, cy - 3, 5, 7, C.tyre); g.r(cx - 3, cy - 2, 7, 5, C.tyre);
    g.p(cx - 2, cy - 2, C.rim); // lit from the upper left
    if (f) { g.p(cx, cy, C.hubHi); g.p(cx - 1, cy, C.hub); g.p(cx + 1, cy, C.hub); g.p(cx, cy - 1, C.hub); g.p(cx, cy + 1, C.hub); }
    else { g.p(cx, cy, C.hubHi); g.p(cx - 1, cy - 1, C.hub); g.p(cx + 1, cy + 1, C.hub); g.p(cx + 1, cy - 1, C.hub); g.p(cx - 1, cy + 1, C.hub); }
  }
  function drawZamboni(g, rear, top, ms) {
    const Z = zamboni(), C = Z.C, x = rear, f = Math.floor(ms / 120) % 2; // hubs turn 45 degrees every 120 ms (05 notes, T25)
    g.spr(Z, x, top);
    wheel(g, x + 15, top + 18, C, f);
    wheel(g, x + 33, top + 18, C, f);
    // the driver: Leo's sit pose (thighs 7 px above his anchor, V6.leo.seat) on the
    // cushion, clipped to the cockpit so his legs go under the dash; an empty
    // seat until the character exists
    if (V6.leo && V6.leo.pose) {
      // above the tank nothing hides him; beside it the tank does, and below the cushion the dash
      const o = { outfit: 'base', action: 'sit', frame: 0, facing: 1 };
      try {
        g.push(0, 0, [x - 24, top - 48, 64, 48]); V6.leo.pose(g, x + 15, top + 15, o); g.pop();
        g.push(0, 0, [x - 24, top, 39, 9]); V6.leo.pose(g, x + 15, top + 15, o); g.pop();
      } catch (e) { g.pop(); /* an empty seat */ }
    }
    // the steering wheel at the dash, in front of his hands
    const ink = V6.PAL.ink, d = V6.PAL.slate[3];
    g.hl(x + 12, top + 4, 4, ink); g.hl(x + 13, top + 5, 2, d); g.p(x + 14, top + 6, ink); g.p(x + 14, top + 7, ink);
    // the beacon on the tank blinks twice a second
    const lit = Math.floor(ms / 250) % 2 === 0, b = x + 27;
    g.r(b, top - 3, 4, 3, ink);
    g.r(b + 1, top - 2, 2, 2, lit ? V6.PAL.flame[3] : V6.PAL.flame[1]);
    if (lit) g.p(b + 1, top - 2, V6.PAL.flame[4]);
  }

  /* --------------------------------------------------- marker (canvas) */
  function makeMarker() {
    if (!V6.sprite || !V6.PAL) return null;
    return V6.sprite(['c...', 'cc..', 'ccc.', 'cccc', 'ccc.', 'cc..', 'c...'], { c: V6.PAL.cream }, { outline: V6.PAL.ink });
  }

  /* -------------------------------------------------------------- export */
  V6.ui = { hotspot, move, relabel, release, panel, card, say, safe, marker: null, placeholder, _fx: fx,
    /** is a screen transition on screen now (a room waits for its own way in) */
    transitioning: () => fx.running(),
    filming: () => fx.filming(),
    /** did a person click or press a key in the last 1.2 s (move focus only then, never on a link's load) */
    recentInput: () => userRecent() };
  /** go back up, stepping Back when the history entry before is where we go
      (panel.close and the card use it; a room leaving, me.js closing) */
  V6.leave = leave;

  /** the HTML colours come from the same palette as the art */
  function paletteVars() {
    const P = V6.PAL;
    if (!P) return;
    const rs = html.style, ui = P.ui || {}, key = ui.key || {};
    const set = (k, v) => { if (v) rs.setProperty(k, v); };
    set('--ink', P.ink); set('--deep', P.deep); set('--cream', P.cream);
    set('--text', ui.text); set('--sub', ui.sub); set('--em', ui.em);
    if (P.plum) set('--muted', P.plum[4]);
    set('--panel', ui.panel); set('--outline', ui.outline); set('--hi-edge', ui.hiEdge); set('--lo-edge', ui.loEdge);
    set('--key-face', key.face); set('--key-rim', key.rim); set('--key-depth', key.depth);
    set('--key-hover', key.hover); set('--key-down', key.down);
  }
  /** the label column of the options window fits its widest label */
  function measureLabels() {
    const ls = $$('.vlabel');
    if (!ls.length) return;
    ls.forEach(l => { l.style.width = 'auto'; });
    const T = V6.stage.T || 2;
    const w = Math.max.apply(null, ls.map(l => l.getBoundingClientRect().width));
    ls.forEach(l => { l.style.width = ''; });
    if (w > 0) html.style.setProperty('--vlabel', (Math.ceil(w / T) * T + 6 * T) + 'px');
  }

  /* ------------------------------------------------------- the sound key
     A keycap at the end of the view tabs: a speaker with two waves when sound
     is on, with a cross when it is off. sound.js keeps the choice (V6.sound.on,
     V6.sound.set, the 'sound' event); until it loads the key shows off. */
  const SPEAKER = {
    on: ['.....#.....', '....##...#.', '...###.#..#', '######..#.#', '######..#.#', '######..#.#', '...###.#..#', '....##...#.', '.....#.....'],
    off: ['.....#.....', '....##.....', '...###.....', '######.#..#', '######..##.', '######..##.', '...###.#..#', '....##.....', '.....#.....']
  };
  const speakerCache = {};
  function speakerURL(on) {
    const T = V6.stage.T || 2, k = (on ? 'on' : 'off') + Math.round(T * dpr());
    if (!speakerCache[k] && V6.sprite && V6.toDataURL && V6.PAL) {
      try { speakerCache[k] = V6.toDataURL(V6.sprite(SPEAKER[on ? 'on' : 'off'], { '#': (V6.PAL.ui && V6.PAL.ui.text) || V6.PAL.cream }), Math.max(1, Math.round(T * dpr()))); }
      catch (e) { speakerCache[k] = ''; }
    }
    return speakerCache[k] || '';
  }
  function wireSound() {
    const key = $('#sound-key');
    if (!key) return;
    const ico = $('.sound-ico', key);
    const draw = () => {
      const on = !!(V6.sound && V6.sound.on);
      key.setAttribute('aria-pressed', String(on));
      const u = speakerURL(on);
      if (ico && u) ico.style.backgroundImage = 'url("' + u + '")';
    };
    key.addEventListener('click', () => { if (V6.sound) V6.sound.set(!V6.sound.on); draw(); });
    V6.on('sound', draw);
    V6.on('resize', draw);
    draw();
  }

  /* ---------------------------------------------------------------- boot */
  function boot() {
    if (booted) return;
    if (!$('#stage') || !$('#screen') || !$('#ui')) return;
    paletteVars();
    try { V6.ui.marker = makeMarker(); } catch (e) { V6.ui.marker = null; }
    Object.assign(state, initialState());
    V6.emit('look', state.look); // leo.js dresses him before any scene draws
    wirePress(); // before wireKeys, which stops shell keys from reaching later listeners
    wireKeys();
    wireHud();
    wireSound();
    panel.init();
    card.init();
    fx.init();
    const saved = store.get(KEY_OPEN);
    // first visit: open on desktops so the toggles are seen; folded on phones and
    // on short windows (a landscape phone), where it would cover most of the scene
    setVarsOpen(isNarrow() ? false : saved === null ? window.innerHeight >= 700 : !!saved, false);
    V6.on('motion', on => {
      html.classList.toggle('motion-on', on);
      if (!on) fx.stop();
      const m = on ? 'on' : 'off';
      if (booted && state.motion !== m) { state.motion = m; history.replaceState(history.state, '', urlOf(state)); syncHud(); }
    });
    V6.on('resize', () => { measureSafe(); reseatAll(); card.place(); });
    addEventListener('popstate', onPop);
    let wasNarrow = isNarrow();
    addEventListener('resize', () => {
      const n = isNarrow();
      if (n !== wasNarrow) { wasNarrow = n; setVarsOpen(n ? false : store.get(KEY_OPEN) !== false, false); }
      if (varsOpen && panel.isOpen() && panel.clash()) { setVarsOpen(false); varsFolded = true; }
      panel.fit();
      measureSafe(); reseatAll(); card.place();
    });
    V6.boot();
    booted = true;
    if (V6.icons && V6.icons.url) {
      try { const ic = $('link[rel="icon"]'); const u = V6.icons.url('mask', 2); if (ic && u) ic.href = u; } catch (e) { /* keep the empty icon */ }
    }
    measureSafe();
    route({ world: null, archive: null, sky: null, motion: null, view: null, topic: null, entry: null }, { initial: true });
    writeHistory(state, { initial: true });
    remember();
    setInterval(tickSky, 60000);
    measureLabels();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(() => { measureLabels(); measureSafe(); reseatAll(); card.place(); });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
