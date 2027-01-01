'use strict';
/* v6 · the pixel edition · main.js: the shell.

   Boot, state and URL, routing between scenes, the HUD and the variation
   bar, the screen transitions (the Zamboni wipe and the Bayer dissolve), and
   the interface parts every scene uses (V6.ui). Read v6/BUILD.md first; this
   header is the reference for everything main.js adds.

   ROUND THREE (BUILD.md, "Round three"): on the pond the Music, Research,
   Shared and Build topics open rooms of their own (V6.ROOMS: stage, lab,
   camp, terminal; a room is a scene with kind 'room' and its own fxIn and
   fxOut: 'dissolve', 'cut' or 'push'); his look h6p2w3 is the default
   (V6.DEFAULT_LOOK); #me is his own page (V6.me, me.js), state.me; the
   sound key sits at the end of the tabs (V6.sound, sound.js).

   STATE AND URL
     V6.state = { world, archive, sky, motion, night3, view, topic, entry, game, look, me, place }
       world    'pond' (the Trail and the Kit are retired: dev/retired; an old
                link to them opens the pond)
       archive  'logbook' | 'strata' | 'chest'
       sky      'now' | 'night' | 'dusk' | 'day'      ('now' = Groton's clock, rechecked every minute)
       motion   'on' | 'off'                          (V6.motion is the boolean)
       night3   'pixel' | '3d'                        the picture of Night Shift, ?shift= in the URL (night-game.js)
       view     'home' | 'topics' | 'archive' | 'games'
       topic    a topic key or null (topics and archive views only)
       entry    an entry index or null (the entry page is open while it is set);
                past the last entry, a page that is none of them (V6.data.pages:
                the sound credits)
       game     a game id or null (games view only; null = the games to choose from)
       place    space only (the way up from the pond's moon, space.js), one of
                V6.space.places: 'earth' | 'moon' | 'solar' | the planets |
                'galaxy' | 'hole' | 'tesseract'; view 'space' has no tab.
                #space/galaxy; round six's #space/cluster opens the solar system
       look     the character's look code (V6.DEFAULT_LOOK unless chosen; '' is
                round one's look), see V6.setLook
       me       true while his own page is open (#me)
     URL  /v6/?world=pond&archive=strata&sky=now&motion=on&shift=3d&look=...#topics/music:arrangement
       In the hash an entry is written by its slug (data.js); old slugs and
       numeric links still work (V6.data.find), and #log/<slug> opens that entry's page over the archive.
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
       opts.list     the entry order the card's Previous and Next step through;
       opts.push     add one even from page to page (the link to the sound credits),
                     so Back returns to the page it was on;
       opts.asked    a person asked for it a while ago (he walked over first): the
                     focus follows as if they had just clicked.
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
     between the pond and a room, or the games in the hut: the scene's
       def.fxIn / def.fxOut, 'dissolve' (default), 'cut' (none: the room draws
       its own way in) or 'push', one camera move for all of them: into the
       pond's instance.zoomRect(topic), with the room alive inside that opening
       from the first moment, until it fills the window; out, the same way back
       onto the pond's live frame ("the push", below). V6.go(p, { transition })
       can force one.
     from the hut into a game and back: the same push, through the screen of the set
       (the arcade's zoomRect('set')).
     from a room to another, to the games or to an archive, and between the pond
       and an archive: a pan, one move sideways or down ("the pan", below). The
       rooms and the hut stand side by side in the order of their things on the
       shore, the archives under them.
     between the places of space, and up to them and home: a film, one per way
       (V6.space.film, space-travel.js and space-warp.js): fx draws it over the
       new scene, which waits (V6.ui.filming()) until the film starts to open.
       A click or a key ends it, and does nothing else.
     V6.emit('transition', { kind, phase: 'start' | 'end', dir }) around each;
     V6.ui.transitioning() says whether one is on screen. A push also says
     phase 'land' when it has all but arrived: a room brings in its panel and
     its HTML then. V6.ui.pushing() -> { dir, u (0..1), landed } or null.
     Motion off: none. A transition that starts while another runs begins from
     what is on screen (a push back out of a push turns round where it is).
     Resizing the window ends it, as does a click or a key; a push or a pan is
     measured again and goes on, or hurries to its end, so it never cuts.
     What is written over a scene (its layer) rides on its picture while either
     runs. instance.rides = true: the words are the picture (the laptop's menu),
     and go with it all the way out; else they fade as a push starts.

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
  const VIEWS = ['home', 'topics', 'archive', 'games', 'space', 'micro', 'dive'];
  /** a view that is a journey (journey.js: up from the moon, through the microscope, under the ice), or null */
  const trip = v => (V6.journeys && V6.journeys[v]) || null;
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
    stage: 'Stage', lab: 'Lab', camp: 'Campfire', terminal: 'Terminal', space: 'Space', micro: 'Microscope', dive: 'Under the ice'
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
  const EMPTY = { person: {}, topics: [], entries: [], pages: [], find: () => null, topic: () => null, byTopic: () => [] };
  const data = () => V6.data || EMPTY;
  const topicCol = (key, i) => { const r = V6.PAL && V6.PAL.topic && V6.PAL.topic[key]; return r ? r[i] : '#a3a8be'; };

  /* ---------------------------------------------------------- input time
     Focus moves to an opened panel only when a person just clicked or typed,
     never on load, so a deep link does not jump the page. */
  let lastInput = -1e9;
  const userRecent = () => performance.now() - lastInput < 1200;

  /* --------------------------------------------------------------- state */
  const state = V6.state = { world: DEFAULTS.world, archive: DEFAULTS.archive, sky: DEFAULTS.sky, motion: 'on', night3: 'pixel', view: 'home', topic: null, entry: null, game: null, look: DEFAULT_LOOK, me: false, place: null };
  let booted = false, lastWorldView = 'home', backPending = false, cardList = null;

  const cleanLook = v => (typeof v === 'string' && /^[A-Za-z0-9._~-]{0,160}$/.test(v) ? v : '');
  const isGame = id => !!(V6.games && V6.games.has(id));
  function normalize(s) {
    const D = data();
    const o = {
      world: WORLDS.indexOf(s.world) >= 0 ? s.world : DEFAULTS.world,
      archive: ARCHIVES.indexOf(s.archive) >= 0 ? s.archive : DEFAULTS.archive,
      sky: SKIES.indexOf(s.sky) >= 0 ? s.sky : DEFAULTS.sky,
      motion: s.motion === 'off' ? 'off' : 'on',
      night3: s.night3 === '3d' ? '3d' : 'pixel',   // the picture of Night Shift (night-game.js)
      view: VIEWS.indexOf(s.view) >= 0 ? s.view : 'home',
      topic: null, entry: null, game: null, place: null,
      look: cleanLook(s.look),
      me: !!s.me   // his own page (the easter egg, egg.js and me.js) over the view
    };
    if (o.view === 'games') { // a game, or the games to choose from; no topic, no entry page
      if (s.game && isGame(s.game)) o.game = s.game;
      if (o.game) o.me = false;
      return o;
    }
    const J = trip(o.view);
    if (J) { // a place, no topic and no entry page
      const pl = J.alias[s.place] || s.place;
      o.place = J.places.indexOf(pl) >= 0 ? pl : J.first;
      return o;
    }
    if (o.view !== 'home' && s.topic && D.topic(s.topic)) o.topic = s.topic;
    if (s.entry !== null && s.entry !== undefined && s.entry !== '' && !o.me) {
      const n = Number(s.entry);
      if (Number.isInteger(n) && n >= 0 && n < D.pages.length) o.entry = n;
    }
    return o;
  }
  /** a page from the hash: an entry's slug, the credits', or an old address (data.js, find) */
  const entryOf = v => (v === null || v === undefined || v === '' ? null : data().find(v));
  const slugOf = i => { const e = data().pages[i]; return e && e.slug ? e.slug : String(i); };
  function readHash(h) {
    const m = /^#?([a-z]*)(?:\/([a-z0-9-]*))?(?::([a-z0-9-]+))?$/i.exec(h || '');
    if (!m) return { view: 'home', topic: null, entry: null, game: null, me: false };
    const view = (m[1] || 'home').toLowerCase(), second = m[2] ? m[2].toLowerCase() : null, third = m[3] ? m[3].toLowerCase() : null;
    if (view === 'log') return { view: 'archive', topic: null, entry: entryOf(second), game: null, me: false }; // #log/<slug>
    if (view === 'games') return { view, topic: null, entry: null, game: second, me: false };
    if (trip(view)) return { view, topic: null, entry: entryOf(third), game: null, me: false, place: second };
    if (view === 'me') return { view: 'home', topic: null, entry: null, game: null, me: true };   // #me, his own page over home
    return { view, topic: second, entry: entryOf(third), game: null, me: false };
  }
  function readQuery(search) {
    const q = new URLSearchParams(search || '');
    return { world: q.get('world'), archive: q.get('archive'), sky: q.get('sky'), motion: q.get('motion'), look: q.get('look'), night3: q.get('shift') };
  }
  const hashOf = s => (s.me ? '#me' : '#' + s.view + (s.view === 'games' ? (s.game ? '/' + s.game : '') : (s.place ? '/' + s.place : s.topic ? '/' + s.topic : '') + (s.entry !== null ? ':' + slugOf(s.entry) : '')));
  /* the look is left out of the URL when it is his default; round one's look
     (code '') is written as an empty look= so a reload keeps it */
  const urlOf = s => location.pathname + '?world=' + s.world + '&archive=' + s.archive + '&sky=' + s.sky + '&motion=' + s.motion + '&shift=' + s.night3 + (s.look !== DEFAULT_LOOK ? '&look=' + encodeURIComponent(s.look) : '') + hashOf(s);
  /** the room a state shows: the pond's Music, Research, Shared and Build */
  const roomOf = s => (s.view === 'topics' && s.world === 'pond' && s.topic && ROOMS[s.topic] ? ROOMS[s.topic] : null);
  const sceneOf = s => (s.view === 'archive' ? s.archive : s.view === 'games' ? (s.game ? 'game-' + s.game : 'arcade') : trip(s.view) ? s.view : roomOf(s) || s.world);
  V6.roomOf = roomOf;
  const skyOf = k => (k === 'now' ? (V6.grotonSky ? V6.grotonSky() : 'night') : k);

  function initialState() {
    const q = readQuery(location.search), saved = store.get(KEY_VARS) || {};
    const s = readHash(location.hash);
    s.world = q.world || saved.world;
    s.archive = q.archive || saved.archive;
    s.sky = q.sky || saved.sky;
    s.night3 = q.night3 || saved.shift;      // saved as shift since round twelve, when the pixel one became the one it opens in: an old night3 isn't read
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
    store.set(KEY_VARS, { world: state.world, archive: state.archive, sky: state.sky, motion: saved.motion, shift: state.night3, look: state.look === '' ? 'h0' : state.look });
  }
  function writeHistory(prev, opts) {
    const url = urlOf(state);
    if (opts.pop || opts.initial) { history.replaceState(history.state, '', url); return; }
    const a = hashOf(prev), b = hashOf(state);
    const stepping = !opts.push && prev.entry !== null && state.entry !== null && prev.view === state.view && prev.topic === state.topic;
    if (a === b || opts.replace || stepping) history.replaceState(history.state, '', url);
    else history.pushState({ v6: 1, back: a }, '', url);
  }

  /* ----------------------------------------------- what a view must fetch
     A hidden journey (and the hidden game) keeps its files until somebody goes
     there (V6.load, journey.js); mostly they came with a hint before the click. The
     step waits for them, and the last step asked for wins. */
  let waiting = 0;
  function fetchFirst(next, again) {
    const n = ++waiting, group = V6.load ? V6.load.group(next) : null;
    html.classList.remove('fetching');
    if (!group || V6.load.ready(group)) return false;
    html.classList.add('fetching');
    V6.load(group, next).then(ok => {
      if (n !== waiting) return;
      html.classList.remove('fetching');
      if (ok) again();
      else notLoaded();
    });
    return true;
  }

  /** a part of the site that didn't come: a line at the foot of the page, for a screen reader, too. It goes with the next press, or by itself */
  let gone = 0;
  function notLoaded() {
    const text = 'That part didn\'t load. Check your connection and try again.', p = $('#not-loaded') || doc.createElement('p');
    p.id = 'not-loaded'; p.className = 'not-loaded frame'; p.textContent = text; p.setAttribute('aria-hidden', 'true'); doc.body.append(p); say(text);
    const away = () => { clearTimeout(gone); p.remove(); removeEventListener('pointerdown', away, true); removeEventListener('keydown', away, true); };
    clearTimeout(gone); gone = setTimeout(away, 9000); addEventListener('pointerdown', away, true); addEventListener('keydown', away, true);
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
    if (has('world') && partial.world !== prev.world && !has('view') && (prev.view === 'archive' || prev.view === 'games' || trip(prev.view))) {
      want.view = lastWorldView; want.topic = null; want.entry = null;
    }
    if (has('archive') && partial.archive !== prev.archive && !has('view') && prev.view !== 'archive') {
      want.view = 'archive'; want.topic = null; want.entry = null;
    }
    if (opts.list) cardList = opts.list.slice();
    const next = normalize(want);
    if (booted && fetchFirst(next, () => V6.go(partial, opts))) return;
    Object.assign(state, next);
    if (!booted) return;
    if (opts.asked) lastInput = performance.now();      // he walked there first: it is still the answer to a click or a key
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
    const hs = history.state, from = hs && hs.v6 && !backPending ? hs.back : null;
    let target = normalize(Object.assign({}, state, partial));
    // out of a topic, the games or a journey to the pond: to the view of it he came from, as Back does
    if ((from === '#home' || from === '#topics') && ('topic' in partial || 'view' in partial) && (target.view === 'home' || target.view === 'topics') && !target.topic && target.entry === null) {
      partial = Object.assign({}, partial, { view: from.slice(1), topic: null });
      target = normalize(Object.assign({}, state, partial));
    }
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
    if (fetchFirst(next, onPop)) return;
    if (hashOf(next) !== hashOf(state)) {
      const prev = Object.assign({}, state);
      Object.assign(state, next);
      route(prev, { pop: true });
    }
    history.replaceState(history.state, '', urlOf(state)); // the variations stay as they are
  }

  /* --------------------------------------------------------------- route */
  /** the transition between the pond and a room (or the games in the hut), from
      its def: def.fxIn / def.fxOut = 'dissolve' (default) | 'cut' | 'push' */
  function roomFx(before, id) {
    const dIn = V6.scenes[id], dOut = before && V6.scenes[before];
    const has = d => !!d && (d.kind === 'room' || !!d.fxIn || !!d.fxOut);
    if (before === id) return null;
    if (before === 'arcade' && onSet(id)) return 'push-in';
    if (id === 'arcade' && onSet(before)) return 'push-out';
    if (has(dIn) && WORLDS.indexOf(before) >= 0) return dIn.fxIn === 'push' ? 'push-in' : (dIn.fxIn || 'dissolve');
    if (has(dOut) && WORLDS.indexOf(id) >= 0) return dOut.fxOut === 'push' ? 'push-out' : (dOut.fxOut || 'dissolve');
    return panOf(before, id) ? 'pan' : null;
  }
  /** where a scene stands: the rooms and the hut side by side, as their things do along the shore, the archives under them */
  const ALONG = { stage: 1, lab: 2, camp: 3, terminal: 4, arcade: 5 };
  const spotOf = id => (ALONG[id] ? [ALONG[id], 0] : ARCHIVES.indexOf(id) >= 0 ? [0, 1] : WORLDS.indexOf(id) >= 0 ? [0, 0] : null);
  /** the pan between two of them: way, the upper or the left one first; dir 'in' from that one, 'out' back to it; pan, the step from it to the other */
  function panOf(before, id) {
    const a = spotOf(before), b = spotOf(id);
    if (!a || !b || (a[0] === b[0] && a[1] === b[1])) return null;
    const down = b[1] - a[1], on = down ? down > 0 : b[0] > a[0];
    return { dir: on ? 'in' : 'out', way: on ? before + '|' + id : id + '|' + before, pan: down ? [0, 1] : [1, 0] };
  }
  /** a game he plays on the set in the hut (Night Shift comes another way) */
  const onSet = id => /^game-/.test(id || '') && id !== 'game-night';
  /** what the scene it is in calls the way into another: a room's topic, 'games' (the hut) on the pond, 'set' (its screen) in the hut */
  function wayOf(id) { const d = V6.scenes[id]; return (d && d.topic) || (id === 'arcade' ? 'games' : onSet(id) ? 'set' : null); }
  /** the opening a push goes into (or comes out of), and where a film lands: the
      scene's zoomRect(topic), in its frame's pixels; null: a push takes the middle */
  function zoomRect(sceneId, topic) {
    const inst = V6.instance ? V6.instance(sceneId) : null;
    try { return inst && inst.zoomRect ? inst.zoomRect(topic) : null; } catch (e) { console.error(e); return null; }
  }
  /** the film between two places of a journey, or between it and the scene it
      starts from: the way's own (its filmFor), with the rect of what was clicked in
      the old frame; false: a way without one (a dissolve); null: not a trip */
  function tripFilm(prev, before, id) {
    const A = trip(before), B = trip(id), J = B || A;
    if (!J || (A && B && A !== B)) return J ? false : null;
    const from = A ? prev.place : before, to = B ? state.place : id;
    if (from === to) return null;
    const def = J.filmFor(from, to);
    if (!def) return false;
    return { def, from, to, rect: zoomRect(before, A ? to : J.gate), back: B ? from : J.gate };
  }
  /** what the eye goes to in a room (instance.focus() -> { x, y } in its frame's px): the middle of the opening while it is small */
  function focusOf(id) {
    const inst = V6.instance ? V6.instance(id) : null;
    try { return inst && inst.focus ? inst.focus() : null; } catch (e) { console.error(e); return null; }
  }
  /** a scene about to be left draws the frame it goes with (instance.parting('push' | 'pan'):
      the pond without the poles of the names, which fade as a push starts) */
  function part(id, how) {
    const inst = V6.instance ? V6.instance(id) : null;
    if (inst && inst.parting) try { inst.parting(how); V6.redraw(); } catch (e) { console.error(e); }
  }
  function route(prev, opts) {
    const id = sceneOf(state), before = V6.active ? V6.active() : null;
    const skyMoved = skyOf(prev.sky) !== skyOf(state.sky);
    let after = null; // a push out of a room, and a film, learn where they land once the new scene has drawn
    // the transition snapshots what is on screen before anything changes
    if (!opts.initial && before && state.motion === 'on' && prev.motion === 'on') {
      // a world that moves between its own views (its camera, the character
      // walking over) sets instance.seamlessViews = true: no dissolve then
      const inst = V6.instance ? V6.instance(id) : null;
      const seamless = id === before && !skyMoved && !!(inst && inst.seamlessViews);
      const way = opts.transition ? null : tripFilm(prev, before, id);
      const tr = opts.transition || (way ? 'film' : way === false ? 'dissolve' : roomFx(before, id));
      if (tr === 'film') {
        fx.start('film', way);
        after = () => fx.land(zoomRect(id, way.back));   // where the place he left is in the new frame
      } else if (tr === 'cut' || tr === 'none') { /* the room draws its own way in (the stage opens dark) */ }
      else if (tr === 'push-in') { const way = wayOf(id); part(before, 'push'); const rect = zoomRect(before, way); fx.start('push', { dir: 'in', way }); after = () => fx.aim(rect, focusOf(id)); }
      else if (tr === 'push-out') { const way = wayOf(before), eye = focusOf(before); part(before, 'push'); fx.start('push', { dir: 'out', way }); after = () => fx.aim(zoomRect(id, way), eye); }
      else if (tr === 'pan') { part(before, 'pan'); fx.start('push', panOf(before, id)); after = () => fx.aim(null); }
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
    if (after) { syncHud(); measureSafe(); after(); }   // where a film or a push lands: laid out inside the HUD of the view it lands in
    syncPanel();
    syncCard();
    syncMe();
    syncHud();
    measureSafe(); // the HUD may have changed with the view (a game hides the variations)
    if (trip(state.view)) { /* the scene says where it is (journey.js) */ }
    else if (!opts.initial && (prev.view !== state.view)) say(state.view === 'games' && state.game && V6.games ? V6.games.title(state.game) : LABEL[state.view] + (state.topic ? ', ' + data().topic(state.topic).name : ''));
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
    if (trip(state.view)) html.dataset.trip = state.view; else delete html.dataset.trip;
    $$('a[data-view]').forEach(a => {
      if (a.dataset.view === state.view) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    $$('.opt[data-set]').forEach(b => b.setAttribute('aria-pressed', String(state[b.dataset.set] === b.dataset.value)));
    const D = data(), name = D.person.name || 'Leonardo Carvalho';
    let t = name;
    if (state.me) t = ((V6.me && V6.me.title) || 'Me') + ' · ' + name;
    else if (state.view === 'games') t = (state.game && V6.games ? V6.games.title(state.game) : LABEL.games) + ' · ' + name;
    else if (state.entry !== null) t = D.pages[state.entry].t + ' · ' + name;
    else if (state.place) t = trip(state.view).words[state.place].title + ' · ' + name;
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
    if (varsOpen && booted) measureLabels();   // the labels have no width while the window is folded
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
      else say('The look editor didn\'t load');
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

  /** a title into el, each hyphenated word (language-learning) in one piece: it goes
      to the next line whole, and breaks at its hyphen only where no line can hold it */
  function words(el, text) {
    el.textContent = '';
    text.split(/(\S+-\S+)/).forEach((s, k) => {
      if (!(k % 2)) { if (s) el.appendChild(doc.createTextNode(s)); return; }
      const w = doc.createElement('span'); w.className = 'word'; w.textContent = s; el.appendChild(w);
    });
    return el;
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
  /* A card or a name by its thing (round ten; he: "the labels move around
     erratically sometimes"). It opens at the best place, 3 art px from the
     thing, 4 art px inside the screen and off whatever has to stay in sight,
     and keeps that side until it closes.
       On a journey, where things swim, turn, and bob, it stands still: only
     when the thing's middle leaves the card's middle part, or the gap between
     them closes or gets wide, does it glide after it (SEAT.ease, at most
     SEAT.cap px a second), on whole device pixels. Its tail keeps pointing at
     the thing. A card whose words change size keeps the edge by the thing.
       It takes another side only when the one it has would cover the thing or
     what it keeps off for SEAT.wait s and another side would not: out of sight,
     then there, once.
       Where it stands is by the thing as the pointer has it (el._aim, journey.js):
     a part drawn many times, a long line, or a thing wider than its card has its
     card by the place that is pointed at, not by its middle.
       A mouse has to stay on a thing for OPEN ms before its card comes (the thing
     itself lights at once), and a card stays LINGER ms after it, or until the next
     one comes: what is only crossed says nothing, and nothing blinks.
       Everywhere else (the rooms, the archives) a card goes with its thing as if
     nailed to it, on the side it opened on.
       What it keeps off: el._keep(), rects in the window's px (journey.js). */
  const FLIP = { top: ['top', 'bottom', 'right', 'left'], bottom: ['bottom', 'top', 'right', 'left'], left: ['left', 'right', 'top', 'bottom'], right: ['right', 'left', 'top', 'bottom'] };
  const SEAT = { span: 0.26, near: 1.5, far: 8, ease: 0.14, cap: 290, wait: 0.5, hop: 90, jump: 90, late: 120 };
  const mid = (v, a, b) => Math.max(a, Math.min(v, b));
  const lies = (x, y, w, h, q, g) => x + w > q.left - g && x < q.right + g && y + h > q.top - g && y < q.bottom + g;
  const over = (x, y, w, h, r) => Math.max(0, Math.min(r.right, x + w) - Math.max(r.left, x)) * Math.max(0, Math.min(r.bottom, y + h) - Math.max(r.top, y));
  /** the best place for a w x h card by r, off what it keeps off: { side, x, y, clean }. not: a side it is not to take.
      r.cx, r.cy: what it stands by along its side, when that is not r's middle; r.sides: the sides to try, in order (el._aim) */
  function place(want, r, w, h, box, px, keep, trip, not) {
    const gap = 3 * px, T = V6.stage.T || 2, sides = (r.sides || FLIP[want] || [want]).filter(s => s !== not), ax = r.cx === undefined ? (r.left + r.right) / 2 : r.cx, ay = r.cy === undefined ? (r.top + r.bottom) / 2 : r.cy;
    for (let i = 0; i < sides.length * (trip ? 2 : 1); i++) {               // twice on a journey: the second time it may lie over a fifth of the thing (a storm is wide enough)
      const side = sides[i % sides.length], flat = side === 'top' || side === 'bottom', len = flat ? w : h, lap = i < sides.length ? 0.5 : gap + (flat ? r.height : r.width) / 5;
      const to = side === 'top' ? r.top - h - gap : side === 'bottom' ? r.bottom + gap : side === 'left' ? r.left - w - gap : r.right + gap;
      const at = mid(to, flat ? box.t : box.l, (flat ? box.b - h : box.r - w));
      if (Math.abs(at - to) > lap) continue;
      const s0 = flat ? r.left : r.top, s1 = flat ? r.right : r.bottom, hold = Math.min(5 * T, s1 - s0), a = Math.max(flat ? box.l : box.t, s0 + hold - len), z = Math.min((flat ? box.r : box.b) - len, s1 - hold);
      if (a > z) continue;
      const c0 = mid((flat ? ax : ay) - len / 2, a, z), free = c => !keep.some(q => lies(flat ? c : at, flat ? at : c, w, h, q, 0));
      let best = free(c0) ? c0 : null;
      if (best === null) for (const q of keep) for (const c of flat ? [q.left - w - px, q.right + px] : [q.top - h - px, q.bottom + px]) if (c >= a && c <= z && free(c) && (best === null || Math.abs(c - c0) < Math.abs(best - c0))) best = c;
      if (best !== null) return { side, x: flat ? best : at, y: flat ? at : best, clean: i < sides.length };
    }
    let best = null;                                                        // nowhere: the side that covers least of the thing, the wanted one if they are close, and as little as can be of what has to stay in sight
    for (const side of sides) {
      const flat = side === 'top' || side === 'bottom', x = side === 'left' ? r.left - w - gap : side === 'right' ? r.right + gap : ax - w / 2, y = side === 'top' ? r.top - h - gap : side === 'bottom' ? r.bottom + gap : ay - h / 2;
      const X = mid(x, box.l, box.r - w), Y = mid(y, box.t, box.b - h), at = [[X, Y]];
      for (const q of keep) for (const v of flat ? [q.left - w - px, q.right + px] : [q.top - h - px, q.bottom + px]) if (v >= (flat ? box.l : box.t) && v <= (flat ? box.r - w : box.b - h)) at.push(flat ? [v, Y] : [X, v]);
      for (const [vx, vy] of at) {
        let n = over(vx, vy, w, h, r) + Math.hypot(vx - X, vy - Y) * 6;
        for (const q of keep) n += 3 * over(vx, vy, w, h, q);
        if (!best || n < best.n * 0.6) best = { side, x: vx, y: vy, n, clean: false };
      }
    }
    return best;
  }
  const lit = new Set();                    // the open cards of a journey: followed every frame, until they close
  let litRaf = 0;
  function litLoop() { litRaf = 0; lit.forEach(b => { if (b.isConnected && b._card) seat(b); else lit.delete(b); }); if (lit.size) litRaf = requestAnimationFrame(litLoop); }
  /** is its plate on screen: a name that always stands, a lit thing's, or a journey's card */
  const shows = b => (b._trip ? b._card : b.v6on || b.classList.contains('hot--always'));
  function seat(b) {
    const pl = b._plate;
    if (!pl || !pl.isConnected) return;
    const org = b.getBoundingClientRect(), size = pl.getBoundingClientRect(), w = size.width, h = size.height;
    if (!w) return;
    const px = V6.stage.px || 2, T = V6.stage.T || 2;
    if (b._trip && b._seat && !b.v6on) { write(b, pl, b._seat, org, T); return; }      // the thing is let go of, its box may be anywhere: the card closes where it stood
    const own = b._aim ? b._aim(org, !b._seat, w, h) : org; let r = own;
    const m = 4 * px, vw = html.clientWidth || innerWidth, vh = innerHeight;
    const trip = b._trip, box = { l: m, t: trip ? (safe().top + 1) * px : m, r: vw - m, b: vh - m };    // on a journey a card stays clear of his name and the keys
    const keep = trip && b._keep ? b._keep() : [], now = (doc.timeline && doc.timeline.currentTime) || performance.now();
    let s = b._seat, under = null;
    for (const q of keep) if (over(q.left, q.top, q.right - q.left, q.bottom - q.top, own) > 0.6 * own.width * own.height) { under = q; r = { left: q.left, top: q.top, right: q.right, bottom: q.bottom, width: q.right - q.left, height: q.bottom - q.top }; break; }      // a window lies over the thing (a key brought him here): beside the window
    const cx = own.cx === undefined ? (own.left + own.right) / 2 : own.cx, cy = own.cy === undefined ? (own.top + own.bottom) / 2 : own.cy, want = b._side, key = b._side + vw + ',' + vh + ',' + px;
    if (s && trip && now !== s.at && !own.glide && Math.hypot(cx - s.cx, cy - s.cy) > SEAT.jump) s = null;             // it is somewhere else all at once
    if (!s || s.key !== key) {
      const p = place(want, r, w, h, box, px, under ? keep.filter(q => q !== under) : keep, trip);
      s = b._seat = { key, side: p.side, x: p.x, y: p.y, w, h, at: now, cx, cy, bad: 0, hop: 0, tail: -1, slid: false, under: !!under };
      pl.classList.remove('hop');
    } else {
      if (w !== s.w || h !== s.h) {                                        // other words: the edge by the thing stays, and the left one
        if (s.side === 'top') s.y += s.h - h; else if (s.side === 'left') s.x += s.w - w;
        s.w = w; s.h = h;
      }
      if (trip && s.under !== !!under) { s.under = !!under; if (V6.motion) { s.hop = now + SEAT.hop; pl.classList.add('hop'); } else s.key = ''; }
      if (trip) follow(b, pl, s, r, w, h, box, px, under ? keep.filter(q => q !== under) : keep, now, under ? (r.left + r.right) / 2 : cx, under ? (r.top + r.bottom) / 2 : cy);
      else {
        const p = place(s.side, r, w, h, box, px, keep, false), at = p.side === s.side ? p : nailed(s.side, r, w, h, box, px);
        if (at !== p && over(at.x, at.y, w, h, r) > 0.3 * Math.min(w * h, r.width * r.height)) { s.side = p.side; s.x = p.x; s.y = p.y; } else { s.x = at.x; s.y = at.y; }
      }
      s.cx = cx; s.cy = cy; s.at = now;
    }
    if (b._dx && !trip && b.classList.contains('hot--always')) s.x = (org.left + org.right - w) / 2 + b._dx * px;      // one name in a row of names has its own place in it (the pond's)
    write(b, pl, s, org, T);
    if (trip && b._card && V6.motion && !lit.has(b)) { lit.add(b); if (!litRaf) litRaf = requestAnimationFrame(litLoop); }
  }
  /** on its side whatever that covers */
  function nailed(side, r, w, h, box, px) {
    const gap = 3 * px, x = side === 'left' ? r.left - w - gap : side === 'right' ? r.right + gap : (r.left + r.right - w) / 2, y = side === 'top' ? r.top - h - gap : side === 'bottom' ? r.bottom + gap : (r.top + r.bottom - h) / 2;
    return { side, x: mid(x, box.l, box.r - w), y: mid(y, box.t, box.b - h) };
  }
  function follow(b, pl, s, r, w, h, box, px, keep, now, cx, cy) {
    if (now === s.at) return;                                              // once a frame, however often it is asked
    const dt = Math.min(0.05, (now - s.at) / 1000), side = s.side, flat = side === 'top' || side === 'bottom', len = flat ? w : h;
    if (s.hop) {                                                           // out of sight, on its way to the other side
      if (now < s.hop) return;
      const p = place(b._side, r, w, h, box, px, keep, true);
      s.hop = 0; s.bad = 0; s.tail = -1; s.slid = false; s.side = p.side; s.x = p.x; s.y = p.y;
      pl.classList.remove('hop');
      return;
    }
    // along its side: still while the thing's middle is over the card's middle part
    const c = flat ? cx : cy, lo = flat ? box.l : box.t, hi = (flat ? box.r : box.b) - len, cur = flat ? s.x : s.y;
    let a = mid(mid(cur, c - len * (1 - SEAT.span), c - len * SEAT.span), lo, hi);
    // across: still while the gap is neither closed nor wide
    const g = side === 'top' ? r.top - s.y - h : side === 'bottom' ? s.y - r.bottom : side === 'left' ? r.left - s.x - w : s.x - r.right, gap = mid(g, SEAT.near * px, SEAT.far * px);
    let n = side === 'top' ? r.top - h - gap : side === 'bottom' ? r.bottom + gap : side === 'left' ? r.left - w - gap : r.right + gap;
    n = mid(n, flat ? box.t : box.l, (flat ? box.b - h : box.r - w));
    // off what has to stay in sight: along the side, as far as it still stands by the thing
    let shut = false;
    if (keep.length) {
      const hits = (v, m) => keep.some(q => lies(flat ? v : n, flat ? n : v, w, h, q, m));
      if (hits(a, s.slid ? 6 * px : -2 * px)) {
        const T = V6.stage.T || 2, s0 = flat ? r.left : r.top, s1 = flat ? r.right : r.bottom, hold = Math.min(5 * T, s1 - s0), p = Math.max(lo, s0 + hold - len), z = Math.min(hi, s1 - hold);
        let best = null;
        const tries = [mid(cur, p, z)];
        for (const q of keep) tries.push(...(flat ? [q.left - w - px, q.right + px] : [q.top - h - px, q.bottom + px]));
        for (const v of tries) if (v >= p - 0.5 && v <= z + 0.5 && !hits(v, -px) && (best === null || Math.abs(v - cur) < Math.abs(best - cur))) best = v;
        if (best !== null) { a = best; s.slid = true; } else if (hits(a, -2 * px)) { shut = true; a = mid(cur, lo, hi); }      // no room: it stands until it is due to change sides
      } else s.slid = false;
    }
    const tx = flat ? a : n, ty = flat ? n : a;
    // the side it has will not do: another one, if that is better, and only once this has lasted
    const seen = r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight;
    const bad = seen && (shut || over(tx, ty, w, h, r) > 0.3 * Math.min(w * h, r.width * r.height));
    const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy), late = d > SEAT.late;      // late: the thing is too quick for it
    s.bad = bad || late ? s.bad + dt : 0;
    if (s.bad > SEAT.wait) {
      s.bad = 0;
      const p = place(b._side, r, w, h, box, px, keep, true, late ? '' : side);
      if (p && p.clean && Math.hypot(p.x - s.x, p.y - s.y) > 10 * px) { if (V6.motion) { s.hop = now + SEAT.hop; pl.classList.add('hop'); } else { s.side = p.side; s.x = p.x; s.y = p.y; s.tail = -1; } return; }
    }
    if (d < 0.4 || !V6.motion) { s.x = tx; s.y = ty; return; }
    const step = Math.min(d * (1 - Math.exp(-dt / SEAT.ease)), SEAT.cap * dt);
    s.x += dx / d * step; s.y += dy / d * step;
  }
  /** a card's place, written by its button, with its tail (3 T wide) at the thing's middle */
  function write(b, pl, s, r, T) {
    const was = pl.dataset.side || b._side, side = s.side, flat = side === 'top' || side === 'bottom';
    if (was !== side) { pl.classList.remove('plate--' + was); pl.classList.add('plate--' + side); }
    pl.dataset.side = side;
    const x = snap(s.x), y = snap(s.y), left = snap(x - r.left) + 'px', top = snap(y - r.top) + 'px';
    if (pl.style.left !== left) pl.style.left = left;
    if (pl.style.top !== top) pl.style.top = top;
    const at = ((flat ? s.cx - x : s.cy - y)) / T - 1.5, k = mid(Math.round(at), 2, Math.round((flat ? s.w : s.h) / T) - 5);
    if (s.tail < 0 || !b._trip || Math.abs(at - s.tail) > 1.2) s.tail = k;
    const t = mid(s.tail, 2, Math.round((flat ? s.w : s.h) / T) - 5) * T + 'px', name = flat ? '--tx' : '--ty';
    if (pl.style.getPropertyValue(name) !== t) pl.style.setProperty(name, t);
  }
  let touched = -1e9; for (const k of ['pointerdown', 'pointerup']) doc.addEventListener(k, e => { if (e.pointerType === 'touch' || e.pointerType === 'pen') touched = performance.now(); }, true);
  /* a thing that bobs slips out from under a still pointer and back: on a journey it stays lit for
     LINGER ms after it, unless something else lights first, and its card as long, or until the next card */
  const LINGER = 160, OPEN = 120;
  let going = null;
  function hotspot(layer, o) {
    o = o || {};
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = 'hot' + (o.plateAlways ? ' hot--always' : '') + (o.className ? ' ' + o.className : '');
    b.setAttribute('aria-label', o.label || '');
    b._side = o.plate || 'top';
    if (b._side !== 'none') {
      const pl = doc.createElement('span');
      pl.className = 'plate plate--' + b._side; pl.dataset.side = b._side;      // the side its class has: seat() takes that one off when it changes
      pl.setAttribute('aria-hidden', 'true');
      pl.textContent = o.label || '';
      b.appendChild(pl);
      b._plate = pl;
    }
    V6.place(b, o.x || 0, o.y || 0, o.w || 8, o.h || 8);
    b.v6on = false; b._card = false; b._trip = !!(layer && layer.closest && layer.closest('.layer--trip'));
    let hover = false, focus = false, cardT = 0;
    const update = soft => {
      const on = hover || focus;
      if (on === b.v6on) return;
      b.v6on = on;
      b.classList.toggle('on', on);
      if (b._trip) { if (on) cardSoon(); else if (soft && b._card) { clearTimeout(cardT); cardT = setTimeout(() => card(false), LINGER); } else card(false); }
      else if (!b.classList.contains('hot--always')) { b._seat = null; if (b._plate) b._plate.classList.remove('hop'); }      // opened or closed: the next place is a new one. A name that always stands keeps its own
      if (on) { if (!b._trip) seat(b); if (o.onEnter) try { o.onEnter(); } catch (e) { console.error(e); } }
      else if (o.onLeave) try { o.onLeave(); } catch (e) { console.error(e); }
    };
    /** a journey's card, open or not (see SEAT). b._mouse(): is it a mouse that lit it */
    function card(open) {
      clearTimeout(cardT); cardT = 0;
      if (open === b._card) return;
      b._card = open; b._seat = null;
      b.classList.toggle('hot--told', open);
      if (b._plate) b._plate.classList.remove('hop');
      if (open) { if (o.onCard) try { o.onCard(); } catch (e) { console.error(e); } seat(b); }
    }
    function cardSoon() {
      clearTimeout(cardT); cardT = 0;
      if (b._card) return;
      if (!(hover && b._mouse && b._mouse())) { card(true); return; }
      let n = 0;
      const look = () => { if (b._fast && b._fast() && n++ < 8) cardT = setTimeout(look, 40); else card(true); };      // nor while the pointer races over it
      cardT = setTimeout(look, OPEN);
    }
    b._over = () => hover;
    /** a click does not wait for it */
    b._cardNow = () => { if (b._trip && b.v6on) card(true); };
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && performance.now() - touched < 1000) return; if (going && going !== b) going._gone(true); clearTimeout(b._goT); if (going === b) going = null; hover = true; update(); });      // no mouse: what a tap leaves behind when something under it goes away
    b._gone = soft => { clearTimeout(b._goT); if (going === b) going = null; hover = false; update(soft); };
    b.addEventListener('pointerleave', e => {
      if (!b._trip || !hover || b.hidden) { b._gone(); return; }
      if (!e.isTrusted || e.pointerType !== 'mouse') { b._gone(!e.isTrusted && !!b._mouse && b._mouse()); return; }      // the microscope's shapes tell it themselves when the mouse has left them
      if (going && going !== b) going._gone();
      going = b; clearTimeout(b._goT); b._goT = setTimeout(b._gone, LINGER);
    });
    b.addEventListener('focus', () => { focus = b.matches(':focus-visible'); update(); });
    b.addEventListener('blur', () => { focus = false; update(); });
    b.addEventListener('click', ev => {
      // Safari gives a clicked button no focus: do it, so closing a page or a
      // window comes back here (and Esc and the arrows reach the scene)
      if (doc.activeElement !== b && !b.hidden && b.isConnected) b.focus({ preventScroll: true });
      b._cardNow();
      if (o.onActivate) o.onActivate(ev);
    });
    // a hidden element fires no pointerleave: let go of hover and focus when it hides
    // (the synthetic pointerleave also resets V6.hot.track's state for this button)
    b._release = () => { if (doc.activeElement === b) b.blur(); b.dispatchEvent(new Event('pointerleave')); hover = false; focus = false; update(); if (b._trip) card(false); };
    if (window.MutationObserver) new MutationObserver(() => { if (b.hidden) b._release(); }).observe(b, { attributes: true, attributeFilter: ['hidden'] });
    (layer || $('#ui')).appendChild(b);
    if (o.plateAlways) requestAnimationFrame(() => seat(b));
    return b;
  }
  /** reset a hotspot's hover and focus (before hiding or reusing it) */
  function release(el) { if (el && el._release) el._release(); return el; }
  function move(el, x, y, w, h) {
    V6.place(el, x, y, w, h);
    if (el._plate && shows(el)) seat(el);
    return el;
  }
  function relabel(el, text) {
    el.setAttribute('aria-label', text);
    if (el._plate) { el._plate.textContent = text; if (shows(el)) seat(el); }
    return el;
  }
  /** all over again, for a new window or new letters. What is on its way out (a push takes its scene away) stays where it stood */
  function reseatAll() { $$('.hot.on, .hot--told, .hot--always').forEach(b => { if (b.closest('.trail')) return; b._seat = null; seat(b); }); }

  /* ---------------------------------------------------------------- panel */
  let panelFocus = false, panelForce = null, panelOpener = null;
  const panel = (function () {
    let el, head, title, line, icon, rows, closeBtn;
    let open = false, cur = null, ids = [], onClose = null, byeT = 0;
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
        const t = doc.createElement('span'); t.className = 'row-title'; words(t, e.t);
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
        clearTimeout(byeT); el.inert = false; el.classList.remove('pop', 'bye'); void el.offsetWidth; el.classList.add('pop');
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
      if (!swap) { V6.sound.play('ui.close'); if (V6.motion) { el.classList.remove('pop'); el.classList.add('bye'); el.inert = true; clearTimeout(byeT); byeT = setTimeout(() => { el.classList.remove('bye'); el.inert = false; }, 130); } }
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
    const a = $('.tab[aria-current="page"]') || (trip(state.view) && $('.layer:not([hidden]) .trip-title')) || $('.hud-name');   // a journey has no tab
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
    let cur = null, list = [], opener = null, closing = false, usePage = false, byeT = 0, turnT = 0, turnTo = null;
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
      const D = data(), e = D.pages[i], tp = D.topic(e.d) || { name: e.d };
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
      if (wasOpen && V6.motion && usePage && cur !== null && cur !== i) { turn(i); return; }
      clearTimeout(turnT); turnT = 0;
      if (!wasOpen) {
        const a = doc.activeElement;
        opener = a && a !== doc.body && !dlg.contains(a) ? a : null;
        clearTimeout(byeT); dlg.classList.remove('bye'); dlg.inert = false;
        still();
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
    /** Previous, Next, and a row at the foot of a page: the page he leaves goes to one
        side, then the other comes in from the other. Pressed again on the way, the last one counts */
    const leaf = () => $('.pg-scroll', dlg) || $('.card-in', dlg);
    function still() { const l = leaf(); if (l) l.classList.remove('turn-out', 'turn-in'); }
    let turnAt = -1e9;
    function turn(i) {
      const l = leaf(), was = list.indexOf(cur), now = performance.now(), quick = now - turnAt < 420;
      turnAt = now;
      if (quick && !turnT) {                                                         // leafing on: the next one takes the place of the one still coming in, with nothing in between
        render(i, false);
        const a = doc.activeElement;
        if (!dlg.contains(a) || a.disabled) title.focus({ preventScroll: true });
        place();
        return;
      }
      if (!turnT) l.style.setProperty('--way', list.indexOf(i) >= 0 && list.indexOf(i) < was ? -1 : 1);
      cur = i; list = defaultList(i);
      if (turnT) { turnTo = i; return; }
      turnTo = i;
      l.classList.remove('turn-in'); l.classList.add('turn-out');
      turnT = setTimeout(() => {
        turnT = 0;
        if (!dlg.open || state.entry === null) return;
        render(turnTo, false);
        l.classList.remove('turn-out'); void l.offsetWidth; l.classList.add('turn-in');
        setTimeout(() => { if (!turnT) l.classList.remove('turn-in'); }, 200);
        const a = doc.activeElement;
        if (!dlg.contains(a) || a.disabled) title.focus({ preventScroll: true });
        place();
      }, 80);
    }
    function hide() {
      if (!dlg || !dlg.open) { cardList = null; return; }
      clearTimeout(turnT); turnT = 0; still();
      closing = true;
      V6.sound.play('ui.close');
      dlg.close();
      closing = false;
      if (V6.motion) {                                   // closed, and on its way out of sight
        dlg.classList.remove('pop'); dlg.classList.add('bye'); dlg.inert = true;
        clearTimeout(byeT); byeT = setTimeout(() => { dlg.classList.remove('bye'); dlg.inert = false; }, 165);
      }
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
      // a held Enter is one click on a thing, not one after another (nor one on what has the focus where it led)
      if (e.repeat && e.key === 'Enter' && !fx.running() && t && t.closest && t.closest('.layer .hot')) { e.preventDefault(); return; }
      if (fx.pushing()) { if (!e.repeat && !/^(Shift|Control|Alt|Meta|Tab|Escape)$/.test(e.key)) fx.hurry(); }      // a push is not cut short: it hurries, and Esc turns it round
      else if (fx.running() && !/^(Shift|Control|Alt|Meta|Tab)$/.test(e.key)) { // a key skips a transition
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
      // keys typed in the HUD never move the world; Escape there still leaves a place of a journey, a room or the hut
      if (inShell && !(e.key === 'Escape' && (trip(state.view) || roomOf(state) || (state.view === 'games' && !state.game)) && t.closest('.hud') && !card.isOpen())) e.stopImmediatePropagation(); else sent.add(e.key);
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
      if (fx.pushing()) {                                    // a click on the way hurries it, and lands on nothing: what it would hit is not there yet
        if (e.target.closest && e.target.closest(SHELL)) return;
        eaten = performance.now(); e.stopImmediatePropagation();
        if (fx.age() > 400) fx.hurry();
        return;
      }
      const f = fx.filming(), own = f && !(e.target.closest && e.target.closest(SHELL));
      if (own && fx.age() < 400) { eaten = performance.now(); e.stopImmediatePropagation(); return; }      // the second half of a double-click is not a wish to skip
      fx.stop(); // a click skips a transition (02 notes, T19)
      if (own) { eaten = performance.now(); e.stopImmediatePropagation(); }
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
    let passT = null, lastRear = 0, lastPass = -1, push = null, film = null;
    const DISSOLVE_MS = 320, ZAMBONI_MS = 1400, DRY_MS = 400; // the wet trail dries in 3 steps of DRY_MS
    const BAY = V6.BAYER || [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

    function init() {
      cv = $('#fx');
      if (!cv) return;
      c2 = cv.getContext('2d');
      // the push draws under the scenes' HTML, so what is written over the pond can go, and a room's can come, while it runs
      pv = doc.createElement('canvas'); pv.id = 'push'; pv.hidden = true; pv.setAttribute('aria-hidden', 'true');
      pc = pv.getContext('2d');
      $('#ui').parentNode.insertBefore(pv, $('#ui'));
      addEventListener('resize', () => { if (kind === 'push' && push && push.R) refit = true; else stop(); });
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
      if (kind === 'push' && push && push.R) return pushNow();
      const out = frameNow();
      if (kind && kind !== 'push' && g && g.buf.length === out.length) { const b = g.buf; for (let i = 0; i < b.length; i++) if (b[i]) out[i] = b[i]; }
      return out;
    }
    /* ------------------------------------------------------------ the push
       One camera move for every way between the pond and what he goes into (round
       ten): the laptop's screen, the page he writes on, the lantern's light, the
       hut's door. Two pictures: NEAR, the pond, with an opening R in it, and FAR,
       the room, seen through the opening. e runs from 0 (the pond as it is) to 1
       (the room as it is):
         the pond grows round one fixed point, z = zmax ^ e, so the opening goes
           straight from its own place to the middle and covers the window at 1;
         the room grows from the size of the opening to its own, always covering
           the opening, and arrives in the same moment.
       One picture is live (in: the room; out: the pond), the other is the last frame
       before the move. Both are drawn at any real scale, nearest neighbour, at the
       screen's own resolution: the art's pixels grow evenly, and nothing is rounded
       until the end. R may be a circle (round: true): then its edge is light, dithered
       in cells of the art. zoomRect may also say how: glow (three colours of that
       edge, pale to deep) and deep (0: the room is a picture in the opening, as on
       the laptop's screen; 1: it stands behind it, as beyond a door).
       A turn half way (Esc on the way in) goes on from the e it has, with the same
       two pictures. hurry() ends it in PUSH.hurry ms, without a cut.
       The pan is the same machine with another camera: NEAR and FAR stand side by
       side (or one over the other) with a wall of PUSH.wall px between them, and the
       window goes from the first to the second as e runs from 0 to 1. */
    const PUSH = { in: 1050, out: 860, pan: 780, wall: 22, hurry: 170, land: 190, open: 0.17, band: 26 };
    let pv = null, pc = null, Q = 1, late = 0, refit = false;
    const pics = {};
    /** a canvas the size of the fx frame, with its pixels: 'near', 'far', 'hole', 'rim' */
    function pic(name) {
      let p = pics[name];
      if (!p || p.cv.width !== W || p.cv.height !== H) {
        const c = p ? p.cv : doc.createElement('canvas');
        c.width = W; c.height = H;
        const x = c.getContext('2d'), im = x.createImageData(W, H);
        p = pics[name] = { cv: c, x, im, buf: new Uint32Array(im.data.buffer), put() { x.putImageData(im, 0, 0); } };
      }
      return p;
    }
    /** a cubic Bezier's ease, as CSS has it */
    function bezier(x1, y1, x2, y2) {
      const at = (a, b, t) => ((1 - 3 * b + 3 * a) * t + 3 * b - 6 * a) * t * t + 3 * a * t, slope = (a, b, t) => 3 * (1 - 3 * b + 3 * a) * t * t + 2 * (3 * b - 6 * a) * t + 3 * a;
      return x => {
        if (x <= 0) return 0; if (x >= 1) return 1;
        let t = x, lo = 0, hi = 1;
        for (let i = 0; i < 12; i++) {
          const d = at(x1, x2, t) - x;
          if (Math.abs(d) < 1e-6) break;
          if (d > 0) hi = t; else lo = t;
          const m = slope(x1, x2, t), n = t - d / m;
          t = m > 1e-4 && n > lo && n < hi ? n : (lo + hi) / 2;
        }
        return at(y1, y2, t);
      };
    }
    const EASE = { in: bezier(0.5, 0, 0.16, 1), out: bezier(0.42, 0, 0.2, 1), pan: bezier(0.46, 0, 0.2, 1), hurry: bezier(0.2, 0.6, 0.4, 1) };
    function pushPlan(o) {
      const was = kind === 'push' && push && push.R && push.way === o.way && push.dir !== o.dir ? push : null;
      const P = { dir: o.dir, way: o.way, e0: o.dir === 'in' ? 0 : 1, e1: o.dir === 'in' ? 1 : 0, e: 0, t0: 0, T: PUSH[o.pan ? 'pan' : o.dir], ease: EASE[o.pan ? 'pan' : o.dir], pan: o.pan || null, R: null, n: 0, ready: false, u: 0, landed: false, near: null, far: null, plan: null };
      if (was) {                                                           // a turn: the same pictures from the same place
        P.e0 = was.e; P.T *= Math.max(0.35, Math.pow(Math.abs(P.e1 - P.e0), 0.7)); P.near = was.near; P.far = was.far; P.R = was.R; P.eye = was.eye; P.plan = was.plan; P.turn = true; P.n = 1;
      } else {
        const p = pic(o.dir === 'in' ? 'near' : 'far');
        p.buf.set(old); p.put(); p.seen = -1;
        P[o.dir === 'in' ? 'near' : 'far'] = p;
        P[o.dir === 'in' ? 'far' : 'near'] = pic(o.dir === 'in' ? 'far' : 'near');
      }
      P.e = P.e0;
      return P;
    }
    /** where the push goes: a scene's zoomRect, and what to look at in the room, each in its frame's pixels */
    function aim(r, eye) {
      if (kind !== 'push' || !push) return;
      push.ready = true;
      if (push.pan) ride(V6.active(), push.dir === 'in' ? 'far' : 'near', true);      // what is written over the scene he comes to comes with it
      if (push.turn) return;
      if (push.pan) push.R = { x: 0, y: 0, w: W, h: H }; else plan(push, r, eye);
      paint(performance.now());
    }
    function plan(P, r, eye) {
      const z = Math.max(1, Math.round((V6.stage.px || S) / S));
      if (!r || !(r.w > 0) || !(r.h > 0)) r = { x: V6.stage.W / 2 - 8, y: V6.stage.H / 2 - 5, w: 16, h: 10 };
      const R = { x: r.x * z, y: r.y * z, w: r.w * z, h: r.h * z };
      frameIt(P, R, eye ? { x: eye.x * z - W / 2, y: eye.y * z - H / 2 } : { x: 0, y: 0 }, r);
    }
    /** the camera's path into the opening R (fx pixels) */
    function frameIt(P, R, eye, r) {
      R.cx = V6.clamp(R.x + R.w / 2, R.w / 2, W - R.w / 2); R.cy = V6.clamp(R.y + R.h / 2, R.h / 2, H - R.h / 2);     // an opening past the edge (a narrow window) is taken at the edge
      R.round = !!r.round; R.glow0 = r.glow; R.glow = (r.glow || [V6.PAL.flame[4], V6.PAL.flame[3], V6.PAL.flame[2]]).map(c => V6.col(c));
      const s0 = Math.max(R.w / W, R.h / H), zmax = R.round ? (Math.hypot(W, H) / 2 + PUSH.band) / (R.w / 2) : Math.max(W / R.w, H / R.h);
      const lz = Math.log(zmax), ec = Math.min(1, -Math.log(s0) / lz);
      R.deep = r.deep || 0;
      P.R = R; P.eye = eye;
      P.plan = { s0, zmax, lz, ec, ls: Math.log(s0), q: 1 + Math.max(R.deep, Math.min(1, (1 - ec) * 4)) };
    }
    /** the window changed on the way: the picture that stands still covers the new one from its middle, the live one is
        drawn again, the opening is found again, and the move goes on */
    function refitPush(P) {
      refit = false;
      const still = P.dir === 'in' ? 'near' : 'far', ow = W, oh = H, was = doc.createElement('canvas');
      was.width = ow; was.height = oh; was.getContext('2d').drawImage(P[still].cv, 0, 0);
      size();
      if (W === ow && H === oh) { sizePush(); return; }
      P.near = pic('near'); P.far = pic('far'); P.near.seen = P.far.seen = -1;
      const m = Math.max(W / ow, H / oh), dx = (W - ow * m) / 2, dy = (H - oh * m) / 2, x = P[still].x;
      x.imageSmoothingEnabled = false; x.drawImage(was, dx, dy, ow * m, oh * m);
      try { V6.redraw(); } catch (err) { console.error(err); }
      if (P.pan) P.R = { x: 0, y: 0, w: W, h: H };
      else if (P.dir === 'out') plan(P, zoomRect(V6.active(), P.way), null);
      else {
        const R = P.R, i = V6.active(), f = focusOf(i), z = Math.max(1, Math.round((V6.stage.px || S) / S));
        frameIt(P, { x: R.x * m + dx, y: R.y * m + dy, w: R.w * m, h: R.h * m }, f ? { x: f.x * z - W / 2, y: f.y * z - H / 2 } : { x: 0, y: 0 }, { round: R.round, deep: R.deep, glow: R.glow0 });
      }
      sizePush();
      frameNow(P[still === 'near' ? 'far' : 'near'].buf); P[still === 'near' ? 'far' : 'near'].put();
    }
    /** the two pictures at e: z and s their scales, (cx, cy) the opening's middle, (fx, fy) the room's */
    function camera(P) {
      const { s0, zmax, lz, ec, ls, q } = P.plan, R = P.R, e = P.e, z = Math.exp(lz * e), k = (z - 1) / (zmax - 1);
      const s = e >= ec ? 1 : Math.exp(ls * Math.pow(1 - e / ec, q)), f = s0 < 1 ? (s - s0) / (1 - s0) : 1;
      const cx = R.cx + (W / 2 - R.cx) * k, cy = R.cy + (H / 2 - R.cy) * k, rw = R.w * z / 2, rh = R.h * z / 2;
      // what there is to see stays inside the opening, softly, until the opening is as wide as to hold it where it stands
      const look = (m, c, eye, half) => { const d = m + eye * s - c, r = d / (half * 0.6); return m - d + d / Math.pow(1 + r * r * r * r, 0.25); };
      const hold = (c, m, half, len) => Math.max(Math.min(m, Math.max(0, c - half) + s * len / 2), Math.min(len, c + half) - s * len / 2);   // it covers the opening
      return { z, s, cx, cy, rw, rh,
        fx: hold(cx, look(R.cx + (W / 2 - R.cx) * f, cx, P.eye.x, rw), rw, W),
        fy: hold(cy, look(R.cy + (H / 2 - R.cy) * f, cy, P.eye.y, rh), rh, H) };
    }
    function drawPush(P) {
      const x = pc, G = pv.width / W, Gy = pv.height / H;
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.imageSmoothingEnabled = false;
      if (!P.R) { x.drawImage((P.dir === 'in' ? P.near : P.far).cv, 0, 0, pv.width, pv.height); return; }
      if (P.pan) { drawPan(P, x); return; }
      const c = camera(P), R = P.R, rev = V6.clamp(P.e / PUSH.open, 0, 1);
      rideNow(P, c, rev);
      const near = () => { x.setTransform(c.z * G, 0, 0, c.z * Gy, (c.cx - R.cx * c.z) * G, (c.cy - R.cy * c.z) * Gy); x.imageSmoothingEnabled = false; x.drawImage(P.near.cv, 0, 0); };
      const far = () => { x.setTransform(c.s * G, 0, 0, c.s * Gy, (c.fx - W / 2 * c.s) * G, (c.fy - H / 2 * c.s) * Gy); x.imageSmoothingEnabled = c.s * G < 1; x.drawImage(P.far.cv, 0, 0); };
      const cells = p => { x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false; x.drawImage(p.cv, 0, 0, pv.width, pv.height); };
      if (rev <= 0) { near(); return; }
      if (P.e >= 1) { far(); return; }
      if (!R.round && rev >= 1) {
        const l = Math.round((c.cx - c.rw) * G), t = Math.round((c.cy - c.rh) * Gy), r = Math.round((c.cx + c.rw) * G), b = Math.round((c.cy + c.rh) * Gy);
        if (l > 0 || t > 0 || r < pv.width || b < pv.height) near();
        x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.beginPath(); x.rect(l, t, r - l, b - t); x.clip(); far(); x.restore();
        return;
      }
      const hole = pic('hole'), rim = R.round ? pic('rim') : null;
      cut(c, R, rev, hole.buf, rim && rim.buf);
      hole.put(); if (rim) rim.put();
      near();
      x.globalCompositeOperation = 'destination-out'; cells(hole);
      x.globalCompositeOperation = 'destination-over'; far();
      x.globalCompositeOperation = 'source-over'; if (rim) cells(rim);
    }
    /** the two pictures side by side, or one over the other, the wall between them */
    function drawPan(P, x) {
      const across = !!P.pan[0], len = across ? W : H, D = (across ? pv.width : pv.height) / len;
      const at = -Math.round(P.e * (len + PUSH.wall) * D), next = at + Math.round((len + PUSH.wall) * D);      // whole pixels of the screen
      const put = (p, o) => { if (o > -len * D && o < len * D) x.drawImage(p.cv, across ? o : 0, across ? 0 : o, pv.width, pv.height); };
      x.imageSmoothingEnabled = false;
      put(P.near, at); put(P.far, next);
      const a = Math.round(at + len * D), w = next - a, e = Math.max(1, Math.round(2 * D)), bar = (o, n) => { if (across) x.fillRect(o, 0, n, pv.height); else x.fillRect(0, o, pv.width, n); };
      if (w > 0 && a < len * D && next > 0) { x.fillStyle = V6.PAL.ink; bar(a, w); x.fillStyle = V6.PAL.slate[1]; bar(a, e); bar(next - e, e); }
      const css = S * len / (across ? pv.width : pv.height);
      for (const r of riders) { const o = (r.who === 'near' ? at : next) * css; r.x = across ? o : 0; r.y = across ? 0 : o; put2(r, r.x, r.y, 1); }
    }
    /** what is written over a scene, moved with its picture: riders = [{ el, who: 'near' | 'far', stay, bx, by }], bx and by where it stood when this move began */
    let riders = [];
    const put2 = (r, x, y, k) => { r.el.style.transform = 'translate(' + (x + k * r.bx) + 'px,' + (y + k * r.by) + 'px)' + (k !== 1 ? ' scale(' + k + ')' : ''); };
    function rideNow(P, c, rev) {
      for (const r of riders) {
        const far = r.who === 'far', k = far ? c.s : c.z, x = (far ? c.fx - W / 2 * k : c.cx - P.R.cx * k) * S, y = (far ? c.fy - H / 2 * k : c.cy - P.R.cy * k) * S;
        put2(r, x, y, k);
        if (!r.stay) continue;                                    // inside the opening, and gone into the pond with it
        const l = ((c.cx - c.rw) * S - x) / k, t = ((c.cy - c.rh) * S - y) / k, w = 2 * c.rw * S / k, h = 2 * c.rh * S / k;
        r.el.style.clipPath = P.e >= 1 ? '' : 'inset(' + t + 'px calc(100% - ' + (l + w) + 'px) calc(100% - ' + (t + h) + 'px) ' + l + 'px)';
        r.el.style.opacity = rev;
      }
    }
    function ride(id, who, stay) {
      const el = id && $('#ui > .layer--' + id);
      if (!el || riders.some(r => r.el === el)) return;
      el.style.transformOrigin = '0 0'; el.style.willChange = 'transform';
      el.classList.add('riding');
      riders.push({ el, who, stay, bx: 0, by: 0, x: 0, y: 0 });
    }
    function offRide(r) {
      const s = r.el.style;
      s.transform = s.transformOrigin = s.willChange = s.clipPath = s.opacity = '';
      r.el.classList.remove('riding', 'trail', 'trail--stay');
    }
    function unride() { riders.forEach(offRide); riders = []; }
    /** the opening in cells: hole is opaque where the room shows; rim is the light round it. rev (0..1) lets the room in through the dither */
    function cut(c, R, rev, hole, rim) {
      hole.fill(0); if (rim) rim.fill(0);
      const on = 0xFF000000, full = rev >= 1, lim = rev * 16;
      if (!R.round) {
        const x0 = Math.max(0, Math.round(c.cx - c.rw)), x1 = Math.min(W, Math.round(c.cx + c.rw)), y0 = Math.max(0, Math.round(c.cy - c.rh)), y1 = Math.min(H, Math.round(c.cy + c.rh));
        for (let y = y0; y < y1; y++) for (let X = x0, r = (y & 3) << 2, o = y * W; X < x1; X++) if (BAY[(X & 3) | r] < lim) hole[o + X] = on;
        return;
      }
      const rad = c.rw, band = Math.min(PUSH.band, 1.5 + rad * 0.34), r0 = rad - band * 0.45, r1 = r0 + band, G = R.glow;
      const x0 = Math.max(0, Math.floor(c.cx - r1)), x1 = Math.min(W, Math.ceil(c.cx + r1) + 1), y0 = Math.max(0, Math.floor(c.cy - r1)), y1 = Math.min(H, Math.ceil(c.cy + r1) + 1);
      const in2 = r0 > 0 ? r0 * r0 : 0, out2 = r1 * r1, dim = (1 - rev) * 2.8;       // the light comes up and goes out with the opening
      for (let y = y0; y < y1; y++) {
        const dy = y + 0.5 - c.cy, r = (y & 3) << 2, o = y * W;
        for (let X = x0; X < x1; X++) {
          const dx = X + 0.5 - c.cx, d2 = dx * dx + dy * dy, b = BAY[(X & 3) | r];
          if (d2 >= out2) continue;
          if (d2 <= in2) { if (full || b < lim) hole[o + X] = on; continue; }
          const t = (Math.sqrt(d2) - r0) / band, v = t * 4 + (b - 7.5) / 13;             // pale at the opening, deeper outward, gone into the pond at the end
          if (v < 0.5) { if (full || b < lim) hole[o + X] = on; }
          else if (v + dim < 1.3) rim[o + X] = G[0];
          else if (v + dim < 2.1) rim[o + X] = G[1];
          else if (v + dim < 2.8) rim[o + X] = G[2];
        }
      }
    }
    /** what the push shows now, at the fx canvas's resolution (another transition starts from it) */
    function pushNow() {
      const c = doc.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.imageSmoothingEnabled = false; x.drawImage(pv, 0, 0, W, H);
      const out = new Uint32Array(x.getImageData(0, 0, W, H).data.buffer);
      for (let i = 0; i < out.length; i++) out[i] |= 0xFF000000;
      return out;
    }
    function sizePush() {
      const w = Math.round(W * S * Q), h = Math.round(H * S * Q);
      if (pv.width !== w || pv.height !== h) { pv.width = w; pv.height = h; pv.style.width = W * S + 'px'; pv.style.height = H * S + 'px'; }
    }
    function pushOn(P) {
      Q = Math.min(2, Math.max(1, dpr())) / (late > 2 ? 2 : 1); if (Q < 1) Q = 1;        // a screen that could not keep up gets plain CSS pixels
      sizePush();
      pv.hidden = false;
      trail(P, V6.active ? V6.active() : null);
      html.classList.add('pushing'); html.classList.toggle('from-set', P.way === 'set' && P.dir === 'out');
      late = 0;
    }
    /** what was written over the scene he leaves: it goes along with a pan, and with a push where it is the picture; else in three steps as the push starts */
    function trail(P, id) {
      const el = id && $('#ui > .layer--' + id), old = riders.find(r => r.el === el), unseen = html.classList.contains('pushing') && !old;      // on his way in still, with nothing written yet
      const at = old ? [old.x, old.y] : [0, 0];
      unride();
      $$('#ui > .layer.trail').forEach(l => l.classList.remove('trail'));
      if (!el || unseen) return;
      const inst = V6.instance(id), stay = !!P.pan || !!(inst && inst.rides);
      el.classList.remove('landing'); el.classList.add('trail'); if (stay) el.classList.add('trail--stay');
      ride(id, P.dir === 'in' ? 'near' : 'far', stay);
      const r = riders[0];
      if (!P.turn) { r.bx = at[0]; r.by = at[1]; put2(r, 0, 0, 1); }
      if (!stay) setTimeout(() => { if (riders.indexOf(r) >= 0) { riders.splice(riders.indexOf(r), 1); offRide(r); } }, 170);
    }
    /** what is written over the scene he comes to, softly, as the move lands */
    function landing(pan) {
      if (!html.classList.contains('pushing')) return;
      html.classList.remove('pushing');
      if (html.classList.contains('from-set')) { html.classList.remove('from-set'); fadeOn($('#vars')); }      // a game has no variations window: it is back with the hut
      if (pan) return;                                                               // it came along
      const l = V6.active ? $('#ui > .layer--' + V6.active()) : null, inst = V6.active ? V6.instance(V6.active()) : null;
      if (!l || !V6.motion || (inst && inst.rides)) return;                          // words that are the picture come in their own way (the laptop's letters, line by line where their light was)
      fadeOn(l);
    }
    function fadeOn(l) {
      if (!l || !V6.motion) return;
      l.classList.remove('landing'); void l.offsetWidth; l.classList.add('landing');
      setTimeout(() => l.classList.remove('landing'), 260);
    }
    function hurry() {
      const P = push;
      if (kind !== 'push' || !P || P.fast) return;
      P.fast = true;
      const now = performance.now();
      if (P.t0 && P.T - (now - P.t0) < PUSH.hurry) return;
      P.e0 = P.e; P.T = PUSH.hurry; P.ease = EASE.hurry; P.t0 = now;
    }
    function paintPush(now) {
      const P = push;
      if (refit && P.ready) refitPush(P);
      if (P.R && P.ready && !P.t0) {                                                 // the clock starts once the new scene has drawn and the browser has shown it
        if (++P.n < 3) { live(P); drawPush(P); return true; }
        P.t0 = now;
      }
      if (!P.t0) { drawPush(P); return true; }
      const t = Math.max(0, now - P.t0), u = Math.min(1, t / P.T);
      if (lastNow && now - lastNow > 25 && t > 60) late++;
      lastNow = now;
      P.u = u; P.e = P.e0 + (P.e1 - P.e0) * P.ease(u);
      if (!P.landed && P.T - t <= (P.pan ? PUSH.land / 2 : PUSH.land)) { P.landed = true; landing(P.pan); V6.emit('transition', { kind: 'push', phase: 'land', dir: P.dir, way: P.way }); if (push !== P) return true; }
      if (u >= 1) return false;
      live(P);
      drawPush(P);
      return true;
    }
    /** the live picture: the room on the way in, the pond on the way out */
    function live(P) { const p = P.dir === 'in' ? P.far : P.near; if (p.seen === V6.frameCount && P.n > 3) return; p.seen = V6.frameCount; frameNow(p.buf); p.put(); }
    function start(k, o) {
      if (!cv || !V6.screen || !V6.motion) return;
      const was = kind;
      size();
      old = k === 'push' && was === 'push' && push && push.way === o.way && push.dir !== o.dir ? null : grab();      // a push that turns round keeps its own pictures
      const P = k === 'push' ? pushPlan(o) : null;
      if (was === 'push' && !P) { pv.hidden = true; unride(); landing(); }
      refit = false; kind = k; push = P; t0 = performance.now(); lastKey = ''; lastNow = P ? 0 : t0; spray = [];
      passT = new Float32Array(W).fill(-1); lastRear = 0; lastPass = -1;
      film = k === 'film' ? filmPlan(o) : null;
      cv.hidden = !!P;
      if (P) pushOn(P);
      V6.emit('transition', { kind: k, phase: 'start', dir: P ? P.dir : null, way: P ? P.way : null });
      const snd = film ? film.def.sound : o && o.sound ? o.sound : null;
      if (film) { if (snd) V6.sound.play(snd); }
      else V6.sound.play(snd ? snd : k === 'zamboni' ? 'ui.wipe' : P ? (P.dir === 'out' ? 'push.out' : 'push.in') : 'ui.dissolve');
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
      if (frozen !== null) now = (push && push.t0 ? push.t0 : t0) + frozen;
      if (!paint(now)) { stop(); return; }
      raf = requestAnimationFrame(loop);
    }
    /** checking aid: hold the running transition at ms milliseconds (null lets it go) */
    function freeze(ms) {
      if (ms === null || ms === undefined) { if (frozen !== null) { t0 = performance.now() - frozen; if (push && push.t0) push.t0 = t0; } frozen = null; }
      else frozen = ms;
    }
    function stop() {
      const was = kind, dir = push ? push.dir : null, way = push ? push.way : null, pan = push && push.pan;
      refit = false; kind = null; old = null; spray = []; frozen = null; push = null; film = null;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (cv) cv.hidden = true;
      if (was === 'push') { pv.hidden = true; unride(); landing(pan); if (pan) reseatAll(); }      // a name seated while its scene was still moving
      if (was) V6.emit('transition', { kind: was, phase: 'end', dir, way });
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
      if (kind === 'push') return paintPush(now);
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
    /** the push (or the pan) on screen: { dir, way, pan, u, e, landed }, or null */
    function pushing() { return kind === 'push' && push ? { dir: push.dir, way: push.way, pan: !!push.pan, u: push.u, e: push.e, landed: push.landed } : null; }
    return { init, start, stop, freeze, land, aim, hurry, pushing, filming, running: () => !!kind, age: () => performance.now() - t0 };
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
  V6.ui = { hotspot, move, relabel, release, panel, card, say, safe, words, marker: null, placeholder, _fx: fx,
    /** is a screen transition on screen now (a room waits for its own way in) */
    transitioning: () => fx.running(),
    filming: () => fx.filming(),
    /** the push into or out of a room, or the pan to another: { dir: 'in' | 'out', way, pan, u: 0..1, landed }, or null */
    pushing: () => fx.pushing(),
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
    // folded on a first visit; after that as the visitor left it. On a phone, where it covers the shore, always folded
    const startOpen = () => !isNarrow() && store.get(KEY_OPEN) === true;
    setVarsOpen(startOpen(), false);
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
      if (n !== wasNarrow) { wasNarrow = n; setVarsOpen(startOpen(), false); }   // a phone turned on its side too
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
    setTimeout(warmHut, 3000);
    measureLabels();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(() => { measureLabels(); measureSafe(); reseatAll(); card.place(); });
  }

  /** the room in the hut, laid out and painted while nothing happens: a slow phone would hold him at the door for it */
  function warmHut() {
    const idle = window.requestIdleCallback || (f => setTimeout(f, 0));
    idle(() => {
      if (!V6.prepare || !V6.scenes.arcade || V6.active() !== 'pond' || fx.running() || performance.now() - lastInput < 800) { if (V6.active() !== 'arcade') setTimeout(warmHut, 2000); return; }
      try { const i = V6.prepare('arcade'); if (i.warm && !i.warm()) setTimeout(warmHut, 60); } catch (e) { console.error(e); }      // a piece at a time
    });
  }

  /** a link straight into a journey fetches its files first; without them the pond opens */
  function start() {
    const first = initialState(), group = V6.load ? V6.load.group(first) : null;
    if (!group || V6.load.ready(group)) { boot(); return; }
    V6.load(group, first).then(ok => { if (!ok) history.replaceState(null, '', location.pathname + location.search + '#home'); boot(); if (!ok) notLoaded(); });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start);
  else start();
})();
