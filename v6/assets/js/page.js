'use strict';
/* v6 · the pixel edition · page.js: the entry page.
   Owner: the page builder. Contract: v6/BUILD.md, "The entry page".

   The entry card is now a page: the same modal dialog (#card), the same routes
   (#topics/music:arrangement, #archive:genuvalens, #log/genuvalens, old
   numeric links) and the same V6.ui.card API. main.js keeps the state, the
   history, the list Previous and Next step through, the opener and focus; this
   file fills the dialog from V6.data and V6.content (content.js) and lays it out.

   V6.page.init(dlg, { step(d, o), close() })   once, from main.js (card.init)
   V6.page.render(i, { list, opening })          fills the page for entry i; list is the
                                                 order Previous and Next step through
   V6.page.opened()                              after showModal: the pictures may resolve
   V6.page.closed()                              after close: stops what is running
   V6.page.title() -> the heading (focus goes there on open and after a step from the page)
   V6.page.place()                               re-lays the pictures (main.js calls it on resize)
   V6.page.freeze(ms | null)                     checking aid: hold the resolves at ms

   THE PAGE, top to bottom (the reading order and the Tab order):
     the bar        Previous, Next, "3 of 20", Close; outside the scrolling part, so
                    it is always in reach (on a phone the page is the whole screen)
     the head       the icon, the topic chip, the title (h2), when and where, the lede
                    (without one, the entry's short line from data.js)
     the pictures   photographs hang side by side at their own shapes, each with its caption
                    under it, the chosen one large and the others smaller, page-wide
                    together (a click chooses, a click on the chosen one enlarges it; on a
                    phone the others stand in a row under it); one upright photo stands
                    beside the text. Figures and screenshots are shown on a stage, one
                    large, all of them in a row of thumbnails under it, with the caption.
                    Each in a pixel frame, and a click enlarges any of them (THE VIEWER,
                    below). No photos: the entry's icon, large, on a plate in front of a
                    wall of its topic, unless the page begins with a timeline
     the text       the note, the paper's title, the description in sections (h3), at a
                    reading measure of about 64 characters; the facts beside it on wide
                    windows (a dl), after it on narrow ones
     a timeline     a block of a section (below)
     tables         real tables with captions; a table wider than the page scrolls
                    sideways in its own region (focusable, labelled by its caption)
     links          his projects' own sites, in a new tab (rel noopener)
     references     numbered, as on his pages
     more           the other entries of the same topic, as rows (they open in place)
     the foot       Previous and Next again, with the names of the entries they open, and
                    in small letters the way to the sound credits

   THE SOUND CREDITS (#log/credits, V6.data.pages) are a page of their own, not an entry:
   no topic, no Previous or Next, no picture. Every source of the recorded sounds and the
   music, as sound.js lists them (V6.sound.credits(), the CC BY ones first): the title (a
   link to its page), who made it, the licence (a link), and the note a CC BY one carries.
   Filled in, or added to, when a manifest arrives with the page open ('sound:ready'). The
   licences ask that this stays reachable: every page links it, and the no-script record
   holds the same list (tools/v6-noscript.mjs). Opened from a page it is a step of its own,
   so Back returns to that page.

   A TIMELINE (content.js, { timeline: [event] }): the topic's wall with a floor, a light
   on the floor for every event (a bar for one that lasted), the years under them, and the
   entry's icon standing at the chosen one; under that, a list of all the events with their
   dates, and beside it the chosen event's card. In a column or on a phone (760 px and less)
   the list stands under the card; in a window under 480 px high the floor is lower and
   Earlier and Later stand beside the card, so floor and card are seen together. To look
   through it: drag the icon along the floor, or swipe the cards; click a light, anywhere on
   a bar, or on the wall (the nearest one); click a line of the list; Earlier and Later; and,
   with the timeline in focus (a click in it is enough), Left, Right, Home and End. A mouse
   over the wall shows which event a click would choose. Each year is as wide as its events
   need (44 CSS px each, for a finger). When the years do not fit (a phone), they become a
   tape: its two ends stop at the window's edges, and the icon goes from the one edge to the
   other as the tape scrolls. The cards are an ordered list for a screen reader, all of them
   in it, and the lights are buttons with the date and the title; the list beside the card
   says the same once more, so it is hidden from one. It opens on the newest event (or on
   `open`), and the icon rides there from the first one when it is first seen. Motion off:
   everything is in its place at once.

   THE VIEWER: a dialog in the page's own, with one picture: whole in the window, or at full
   size (a figure at its own pixels, a photo up to 2.5 times the whole). A figure too wide for
   a phone opens at full size, at the place that was tapped.

   Keys: Esc closes (main.js; first the viewer, if it is open); Left and Right step through
   the list (not while a table that scrolls sideways, a timeline, or the viewer has focus, and
   not with a modifier); Tab moves
   through the bar, the thumbnails, the links, the rows and the foot. Scrolling is
   the browser's own, inside the page.

   THE RESOLVE: each picture, the first time it appears on this page, steps from
   big pixels to sharp: blocks of 16, 8, 4 and 2 font pixels (the shared --t), held
   160, 80, 80 and 80 ms, then the image itself, 400 ms in all. Each block is one
   colour, drawn on a canvas over the image and scaled up with smoothing off (no
   blur). Photos average each block (so thin chart lines do not vanish); the icon,
   pixel art already, samples one pixel per block. Motion off: the image at once.
     SNES PPU register $2106, MOSAIC: block size 1 x 1 to 16 x 16, each square
       "matches that of its top-leftmost input pixel"
       (https://snes.nesdev.org/wiki/PPU_registers, https://sneslab.net/wiki/2106h);
       games stepped the size a few frames at a time (OpenSNES mosaicFadeIn(speed),
       "frames to wait between steps", https://k0b3n4irb.github.io/opensnes/mosaic_8h.html).
     Codrops, ImagePixelLoading (https://github.com/codrops/ImagePixelLoading,
       js/content.js): pxFactorValues [1, 2, 4, 9, 100] percent, the first step held
       300 ms and the others 80 ms, imageSmoothingEnabled false until the last; here
       the halving sizes of the SNES and 160 + 3 x 80 ms, to fit about 400 ms.

   THE FRAMES: a photo sits on an ink mat inside the shared frame (BUILD.md, "Shared
   look"): the Game Boy Camera put a 128 x 112 photo inside a 160 x 144 screen, a
   16 px border all round, one of 18 border designs
   (https://en.wikipedia.org/wiki/Game_Boy_Camera, https://en.wikipedia.org/wiki/Game_Boy);
   here the border is the window's own frame and a 3 font pixel mat, so the photo
   keeps the room. The plate behind an icon is a wall of the topic with a floor, like
   the portrait box of an entry in Terraria's Bestiary, where "the portrait
   background can combine a biome background" (https://terraria.wiki.gg/wiki/Bestiary).

   THE LAYOUT of an item's window: Shattered Pixel Dungeon puts an icon and a title
   on one bar above the text, the text 2 x GAP (4 px) under it, a window 120 to 220
   px wide (WndTitledMessage: WIDTH_MIN 120, WIDTH_MAX 220, GAP 2), and its journal
   opens one such window per entry from a list (WndJournal: WIDTH_P 126, HEIGHT_P 180,
   WIDTH_L 216, HEIGHT_L 130, ITEM_HEIGHT 18)
   (https://github.com/00-Evan/shattered-pixel-dungeon, core/.../windows/). The facts
   as a list beside the text: NES.css's container with a title
   (https://github.com/nostalgic-css/NES.css, scss/elements/containers.scss: border 4px,
   padding 1.5rem 2rem, the title lifted -1.8rem onto the border) gave the idea of a
   framed list with its own label, kept here as label and value pairs. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  const doc = document;
  const $ = (s, r) => (r || doc).querySelector(s);
  const $$ = (s, r) => Array.from((r || doc).querySelectorAll(s));

  /* ----------------------------------------------------------- constants */
  const STEPS = [16, 8, 4, 2];        // block sizes in font pixels (--t), biggest first
  const HOLD = [160, 80, 80, 80];     // ms each block size is shown (400 ms in all)
  const OPEN_MS = 100;                // a picture waits this long before it comes into focus; the window itself takes about 220 ms (main.js)
  const THUMB_T = 36, THUMB_T_NARROW = 24; // thumbnail height in font pixels (a phone: smaller)
  const NARROW = '(max-width: 759px)';
  const CREDITS = { slug: 'credits', line: 'I use sounds and music from these free collections and recordings.' };
  const isNarrow = () => !!(window.matchMedia && matchMedia(NARROW).matches);
  const isShort = () => innerHeight <= 480;   // a phone on its side

  let dlg = null, hooks = null;
  const E = {};                       // the dialog's fixed parts
  let cur = null, list = [], wantTitle = false, holdUntil = 0, holdTimer = 0;
  let pics = [], io = null, bigSeen = null, layoutRaf = 0, frozen = null;
  let walls = [], lines = [];         // the drawn backdrops and the timelines of this page
  const live = new Set();             // stop functions of resolves in progress

  /* ------------------------------------------------------------- helpers */
  function h(tag, cls, text) {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  /** a title: a hyphenated word of it stays whole (main.js) */
  const words = (e, text) => { if (V6.ui && V6.ui.words) return V6.ui.words(e, text); e.textContent = text; return e; };
  const T = () => (V6.stage && V6.stage.T) || 2;
  const data = () => V6.data || { entries: [], pages: [], topics: [], topic: () => null, byTopic: () => [] };
  const topicCols = key => (V6.PAL && V6.PAL.topic && V6.PAL.topic[key]) || ['#3a3c52', '#545665', '#a3a8be', '#d6dae6'];

  /** a link to another site: a new tab, rel noopener, and it says so to a screen reader */
  function outLink(href, text, cls) {
    const a = h('a', cls || 'pg-a');
    a.href = href; a.target = '_blank'; a.rel = 'noopener';
    a.appendChild(doc.createTextNode(text));
    a.appendChild(h('span', 'sr-only', ', opens in a new tab'));
    return a;
  }
  /** runs: 'text' | [ 'text', { b }, { a, t } ... ]; *...* in a text is a title in italics (content.js) */
  function runs(parent, r) {
    if (r === null || r === undefined) return parent;
    if (typeof r === 'string') r.split(/(\*[^*]+\*|\b\d{4}-\d\d\b|\bAll-[A-Z][a-z]+)/).forEach((s, k) => {
      if (s) parent.appendChild(!(k % 2) ? doc.createTextNode(s) : s[0] === '*' ? h('i', null, s.slice(1, -1)) : h('span', 'pg-season', s)); // a season, 2026-27, stays on one line, and so does All-State
    });
    else if (Array.isArray(r)) r.forEach(x => runs(parent, x));
    else if (r.b) parent.appendChild(h('b', null, r.b));
    else if (r.a) {
      // the arrow stays with the last word; a doi may break after its slash, and a very long one before its last number
      const a = outLink(r.a, r.t), w = r.t.lastIndexOf(' ') + 1, s = r.t.indexOf('/', w) + 1;
      let k = s || w;
      if (r.t.length - k > 20) k = Math.max(k, r.t.search(/[^.-]+$/));
      a.classList.add('pg-a--w'); a.firstChild.data = r.t.slice(0, s || k);
      if (s) a.insertBefore(h('wbr'), a.lastChild);
      if (s && k > s) a.insertBefore(doc.createTextNode(r.t.slice(s, k)), a.lastChild);
      a.insertBefore(h('span', 'pg-nb', r.t.slice(k)), a.lastChild);
      parent.appendChild(a);
    }
    return parent;
  }
  function iconURL(name, scale) {
    if (!name || !V6.icons || !V6.icons.url) return '';
    try { return V6.icons.url(name, scale || 1) || ''; } catch (e) { return ''; }
  }

  /* ---------------------------------------------------------------- init */
  function init(d, hk) {
    dlg = d; hooks = hk || {};
    E.title = $('#card-title', dlg); E.when = $('#card-when', dlg); E.lede = $('#card-note', dlg);
    E.chip = $('#card-chip', dlg); E.icon = $('#card-icon', dlg); E.count = $('#card-count', dlg);
    E.prev = $('#card-prev', dlg); E.next = $('#card-next', dlg); E.close = $('#card-close', dlg);
    E.scroll = $('#card-scroll', dlg); E.body = $('#card-body', dlg);
    E.prev2 = $('#card-prev2', dlg); E.next2 = $('#card-next2', dlg);
    E.fine = $('#card-credits', dlg);
    if (E.fine) E.fine.addEventListener('click', e => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // a new tab or window: the link's own address
      e.preventDefault();
      wantTitle = true;
      V6.go({ entry: V6.data.find(CREDITS.slug) }, { push: true });
    });
    if (E.prev) E.prev.addEventListener('click', () => step(-1, false));
    if (E.next) E.next.addEventListener('click', () => step(1, false));
    if (E.prev2) E.prev2.addEventListener('click', () => step(-1, true));
    if (E.next2) E.next2.addEventListener('click', () => step(1, true));
    if (E.close) E.close.addEventListener('click', () => { if (hooks.close) hooks.close(); });
    dlg.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target;
      if (t && t.closest && t.closest('.pg-tbl[tabindex], .pg-tl, .pg-view')) return; // that table scrolls sideways itself; a timeline steps its own events; an enlarged picture moves
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1, false);
    });
    addEventListener('resize', place);
    if (V6.on) V6.on('sound:ready', e => { if (!e || e.what === 'manifest') soundCredits(); });
  }
  /** Previous and Next. From the foot (or a row), focus goes to the new title. */
  function step(d, toTitle) {
    const k = list.indexOf(cur), j = k + d;
    if (k < 0 || j < 0 || j >= list.length) return;
    wantTitle = !!toTitle;
    if (hooks.step) hooks.step(d);
  }

  /* ------------------------------------------------------------- render */
  function render(i, o) {
    o = o || {};
    const D = data(), e = D.pages[i];
    if (!e || !dlg) return;
    const plain = e.slug === CREDITS.slug;   // a page that is no entry: no topic, no order, no picture
    const same = cur === i;
    cur = i; list = (o.list || D.entries.map(x => x.i)).slice();
    const c = (V6.content && V6.content[e.slug]) || {};
    const tp = D.topic(e.d) || { name: e.d, line: '' };
    const col = topicCols(e.d);
    dlg.dataset.topic = e.d || '';
    dlg.style.setProperty('--tc', col[2]);
    dlg.style.setProperty('--tc-pale', col[3]);
    dlg.style.setProperty('--tc-mid', col[1]);
    dlg.style.setProperty('--tc-deep', col[0]);

    // the head
    E.icon.textContent = '';
    const u = iconURL(e.icon, 1);
    if (u) { const im = h('img', 'icon icon--card'); im.alt = ''; im.src = u; im.decoding = 'async'; E.icon.appendChild(im); }
    E.icon.hidden = !u;
    E.chip.textContent = tp.name || '';
    E.chip.hidden = plain;
    words(E.title, e.t);
    E.when.textContent = e.when + (c.where ? ' · ' + c.where : '');
    E.when.hidden = !E.when.textContent;
    E.lede.textContent = '';
    if (c.lede) runs(E.lede, c.lede); else runs(E.lede, e.noteRich);
    E.lede.hidden = !E.lede.textContent;

    // the bar and the foot
    const k = list.indexOf(i), n = list.length;
    const pi = k > 0 ? list[k - 1] : null, ni = k >= 0 && k < n - 1 ? list[k + 1] : null;
    E.prev.disabled = pi === null; E.next.disabled = ni === null;
    E.prev.hidden = E.next.hidden = plain;
    E.count.textContent = n > 1 && k >= 0 ? (k + 1) + ' of ' + n : '';
    foot(E.prev2, pi); foot(E.next2, ni);
    if (E.fine) E.fine.parentNode.hidden = plain;
    if (E.prev2) E.prev2.parentNode.hidden = pi === null && ni === null;

    if (same && !o.opening && E.body.childNodes.length) { wantTitle = false; return; } // the same entry again: keep the page as it is
    if (Z && Z.d.open) { stopZoom(); Z.d.close(); }
    stopAll();
    E.body.textContent = '';
    pics = []; walls = []; lines = []; bigSeen = new Set();
    if (io) io.disconnect();
    io = window.IntersectionObserver ? new IntersectionObserver(seen, { root: E.scroll, threshold: 0.01 }) : null;

    const P = c.photos && c.photos.length ? c.photos : null, tx = text(c, e);
    if (P && hung(P)) {
      const g = hang(P);
      // one upright photo, no facts: it stands beside the text, where the facts would (page.css, .pg-spread)
      if (P.length === 1 && ratio(P[0]) < 1.2 && !c.facts) { const sp = h('div', 'pg-spread'); sp.append(g, tx); E.body.appendChild(sp); }
      else E.body.append(g, tx);
    } else {
      // a page that opens with a timeline needs no plate: the entry's icon travels along the years there
      if (!plain && (P || !leads(c))) E.body.appendChild(P ? photos(P) : plate(e));
      if (c.short) E.body.appendChild(runs(h('p', 'pg-p pg-short'), e.noteRich));
      E.body.appendChild(tx);
    }
    (c.tables || []).forEach(g => E.body.appendChild(tables(g)));
    if (c.links && c.links.length) E.body.appendChild(links(c.links));
    if (c.refs) E.body.appendChild(refs(c.refs));
    const more = plain ? null : others(e, tp);
    if (more) E.body.appendChild(more);
    if (plain) { E.body.appendChild(runs(h('p', 'pg-p'), CREDITS.line)); soundCredits(); }      // the thank-you leads the page; this line sits over its list

    E.scroll.scrollTop = 0;
    if (dlg.open) fit();
    pics.forEach(p => { if (io) io.observe(p.img); else p.img._seen = true; });
    lines.forEach(S => { if (io) io.observe(S.el); else S.seen = true; });
    if (!o.opening) { holdUntil = 0; pics.forEach(p => tryStart(p.img)); lines.forEach(ride); }
    // a step from the foot or a row, or from a key while focus was in the old page:
    // focus goes to the new title (never lost to the document); a step from the bar
    // keeps focus on its button, so the new title is announced instead
    if (dlg.open && (wantTitle || !dlg.contains(doc.activeElement))) E.title.focus({ preventScroll: true });
    else if (dlg.open && !o.opening && V6.ui && V6.ui.say) V6.ui.say(e.t);
    wantTitle = false;
  }
  function foot(b, j) {
    if (!b) return;
    const e = j === null ? null : data().entries[j];
    b.disabled = !e;
    b.hidden = !e;
    const t = b.querySelector('.pg-step-t');
    if (t) words(t, e ? e.t : '');
  }

  /* ------------------------------------------------------------ pictures */
  /** the photos: one large on the stage, all as thumbnails under it */
  function photos(P) {
    const sec = h('section', 'pg-photos');
    sec.setAttribute('aria-label', 'Photos');
    // the stage, then the row of thumbnails right under it (so it is in view with the
    // photo), then the caption of the photo on the stage
    const fig = h('figure', 'pg-fig');
    const stage = h('div', 'pg-stage pg-frame pg-well');
    const cap = h('figcaption', 'pg-cap');
    fig.append(stage, cap);
    sec.appendChild(fig);
    stage._photos = P;
    const thumbs = [];
    function show(k) {
      const p = P[k];
      stage._current = p;
      stage.textContent = '';
      pics = pics.filter(q => q.slot !== 'big');
      const parts = p.pair || [p];
      parts.forEach((q, j) => stage.appendChild(lens(h('button', 'pg-zoom'), shot(q, 'big', { pairIndex: p.pair ? j : -1, again: bigSeen.has(k) }), e => enlarge(q, e, { figure: true, caption: p.caption }))));
      bigSeen.add(k);
      stage.classList.toggle('pg-stage--pair', !!p.pair);
      cap.textContent = p.caption || '';
      cap.hidden = !p.caption;
      thumbs.forEach((b, j) => b.setAttribute('aria-pressed', String(j === k)));
    }
    if (P.length > 1) {
      const strip = h('div', 'pg-strip');
      strip.setAttribute('role', 'group');
      strip.setAttribute('aria-label', 'Choose a photo');
      P.forEach((p, k) => {
        const b = h('button', 'pg-thumb pg-frame pg-well');
        b.type = 'button';
        b.setAttribute('aria-label', 'Photo ' + (k + 1) + ' of ' + P.length);
        const q = p.pair ? p.pair[0] : p;
        b.appendChild(shot(q.thumb ? { src: q.thumb.src, w: q.thumb.w, h: q.thumb.h } : { src: smallest(q), w: q.w, h: q.h }, 'thumb', {}));
        b.addEventListener('click', () => {
          show(k);
          fit();
          pics.filter(x => x.slot === 'big').forEach(x => { if (io) io.observe(x.img); else x.img._seen = true; tryStart(x.img); });
        });
        thumbs.push(b);
        strip.appendChild(b);
      });
      fig.insertBefore(strip, cap);
    }
    show(0);
    return sec;
  }
  /** the smallest file of a photo's srcset (a thumbnail needs no more) */
  function smallest(p) { return files(p)[0].u; }
  /** the files of a photo, the smallest first: [{ u, w }] */
  function files(p) {
    if (!p.srcset) return [{ u: p.src, w: p.w }];
    return p.srcset.split(',').map(s => s.trim().split(/\s+/)).map(a => ({ u: a[0], w: parseInt(a[1], 10) || p.w })).sort((a, b) => a.w - b.w);
  }
  /** one framed image: <span.pg-shot><img><canvas while it resolves></span> */
  function shot(p, slot, o) {
    const s = h('span', 'pg-shot pg-shot--' + slot);
    const img = h('img');
    img.alt = slot === 'thumb' ? '' : (p.alt || '');
    img.width = p.w; img.height = p.h;
    img.decoding = 'async';
    if (p.srcset && slot !== 'thumb') { img.srcset = p.srcset; img.sizes = '1000px'; }
    img.src = p.src;
    if (p.avif && slot !== 'thumb') {
      const pic = h('picture'), so = h('source');
      so.type = 'image/avif'; so.srcset = p.avif;
      pic.append(so, img);
      s.appendChild(pic);
    } else s.appendChild(img);
    const rec = { img, slot, w: p.w, h: p.h, box: s, pair: o.pairIndex };
    watch(img, rec, { nearest: false, again: !!o.again });
    pics.push(rec);
    return s;
  }
  /** no photos: the icon, large, on a plate: the topic's own wall and floor (scene) */
  function plate(e) {
    const sec = h('div', 'pg-plate pg-frame');
    sec.setAttribute('aria-hidden', 'true');
    const scn = h('div', 'pg-plate-in');
    const s = h('span', 'pg-shot pg-shot--icon');
    const img = h('img', 'pg-plate-icon');
    img.alt = ''; img.width = 18; img.height = 18; img.decoding = 'async';
    img.src = iconURL(e.icon, 1);
    s.appendChild(img);
    scn.append(wall(scn, e.d, 22), h('span', 'pg-plate-shadow'), s);
    sec.appendChild(scn);
    const rec = { img, slot: 'icon', w: 18, h: 18, box: s };
    watch(img, rec, { nearest: true });
    pics.push(rec);
    return sec;
  }

  /** sizes in whole font pixels: the stage holds the tallest of its photos, so
      choosing another one does not move the page; nothing is shown larger than
      its file (no soft upscaling) */
  function fit() {
    if (!E.body || !dlg || !dlg.open) return;
    const t = T(), narrow = isNarrow();
    const stage = $('.pg-stage', E.body);
    if (stage && stage.parentNode.parentNode.clientWidth) {
      const sec = stage.parentNode.parentNode;
      const chrome = 10 * t; // the frame's 2 and the mat's 3 font pixels, on each side
      const availW = Math.max(4 * t, sec.clientWidth - chrome);
      // at most half the window's height; on a phone also at most 4/5 of the width, so a
      // tall figure does not leave a wide one floating in a deep well
      const maxH = Math.max(60 * t, Math.floor(Math.min(0.5 * innerHeight, narrow ? 0.8 * availW : Infinity) / t) * t);
      const sizeOf = q => { // a photo { w, h } or a pair: whole font pixels, never larger than the file
        if (q.pair) {
          const gap = 4 * t, r = q.pair.map(x => x.w / x.h), sum = r[0] + r[1];
          let H = Math.min(maxH, (availW - gap) / sum, Math.min.apply(null, q.pair.map(x => x.h)));
          H = Math.max(t, Math.floor(H / t) * t);
          return { H, ws: r.map(x => Math.max(t, Math.round(H * x))) };
        }
        const sc = Math.min(availW / q.w, maxH / q.h, 1);
        const W = Math.max(t, Math.floor(q.w * sc / t) * t);
        return { H: Math.max(t, Math.round(W * q.h / q.w)), ws: [W] };
      };
      // the stage is as tall as the tallest photo it may show, so choosing another does not move the page
      let H = 0;
      (stage._photos || []).forEach(q => { H = Math.max(H, sizeOf(q).H); });
      stage.style.height = (H ? Math.ceil(H / t) * t + chrome : 0) + 'px';
      const q = stage._current || null;
      pics.filter(p => p.slot === 'big').forEach(p => {
        const z = q && q.pair ? sizeOf(q) : sizeOf({ w: p.w, h: p.h });
        const W = q && q.pair ? z.ws[p.pair] : z.ws[0];
        p.img.style.width = W + 'px';
        p.img.style.height = z.H + 'px';
        p.img.sizes = W + 'px';
      });
    }
    fitHung(t, narrow);
    pics.filter(p => p.slot === 'thumb').forEach(p => {
      const hh = (narrow ? THUMB_T_NARROW : THUMB_T) * t, W = Math.max(2 * t, Math.round(hh * p.w / p.h / t) * t);
      p.img.style.width = W + 'px'; p.img.style.height = hh + 'px';
    });
    pics.filter(p => p.slot === 'icon').forEach(p => {
      const k = (narrow ? 3 : 4) * t; // CSS px per icon pixel: whole font pixels
      p.img.style.width = p.img.style.height = (18 * k) + 'px';
    });
    walls.forEach(drawWall);
    lines.forEach(lay);
    $$('.pg-tbl', E.body).forEach(w => {
      const wide = w.scrollWidth > w.clientWidth + 1;
      if (wide) {
        w.tabIndex = 0; w.setAttribute('role', 'region');
        const cap = $('caption', w); if (cap) w.setAttribute('aria-label', cap.textContent);
      } else { w.removeAttribute('tabindex'); w.removeAttribute('role'); w.removeAttribute('aria-label'); }
    });
  }
  function place() {
    if (layoutRaf) return;
    layoutRaf = requestAnimationFrame(() => { layoutRaf = 0; if (dlg && dlg.open) { fit(); fitView(); } });
  }

  /* ---------------------------------------------------------- the resolve */
  function watch(img, rec, o) {
    img._rec = rec; img._nearest = !!o.nearest; img._done = false; img._seen = false;
    if (V6.motion && !o.again) img.classList.add('pg-wait');
    else img._done = true;
    img.addEventListener('load', () => tryStart(img));
    img.addEventListener('error', () => reveal(img));
  }
  function seen(entries) {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const S = lines.find(x => x.el === en.target);
      if (S) { S.seen = true; ride(S); return; }
      en.target._seen = true; tryStart(en.target);
    });
  }
  function tryStart(img) {
    if (img._done || !dlg || !dlg.open || !img.isConnected) return;
    if (!V6.motion) { reveal(img); return; }
    if (!img._seen || !(img.complete && img.naturalWidth)) return;
    const wait = holdUntil - performance.now();
    if (wait > 0) {
      clearTimeout(holdTimer);
      holdTimer = setTimeout(() => pics.forEach(p => tryStart(p.img)), wait + 5);
      return;
    }
    run(img);
  }
  function reveal(img) { img._done = true; img.classList.remove('pg-wait'); }
  function run(img) {
    img._done = true;
    const box = img._rec ? img._rec.box : img.parentNode;
    const r = img.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, t = T();
    const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (W < 4 || H < 4) { reveal(img); return; }
    const cv = h('canvas', 'pg-mosaic');
    cv.width = W; cv.height = H;
    cv.setAttribute('aria-hidden', 'true');
    cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
    box.appendChild(cv);
    const c = cv.getContext('2d'), sm = doc.createElement('canvas'), sc = sm.getContext('2d');
    const nearest = img._nearest;
    const draw = j => {
      // never coarser than half the picture, so even a thumbnail shows some blocks
      const b = Math.max(1, Math.min(Math.round(STEPS[j] * t * dpr), Math.floor(Math.min(W, H) / 2)));
      const sw = Math.ceil(W / b), sh = Math.ceil(H / b);
      sm.width = sw; sm.height = sh;
      sc.imageSmoothingEnabled = !nearest;
      if (!nearest) sc.imageSmoothingQuality = 'high';
      sc.clearRect(0, 0, sw, sh);
      sc.drawImage(img, 0, 0, sw, sh);
      c.imageSmoothingEnabled = false;
      c.clearRect(0, 0, W, H);
      c.drawImage(sm, 0, 0, sw, sh, 0, 0, sw * b, sh * b);
      V6.sound.play('ui.resolve');   // each step a tink a step higher; photos resolving together are one (sound.js)
    };
    let k = 0, raf = 0;
    const t0 = performance.now();
    const finish = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      live.delete(finish);
      cv.remove();
      reveal(img);
    };
    const tick = now => {
      raf = 0;
      if (!cv.isConnected || !V6.motion) { finish(); return; }
      let e = frozen !== null ? frozen : now - t0, j = 0, acc = HOLD[0];
      while (j < STEPS.length && e >= acc) { j++; acc += HOLD[j] || 0; }
      if (j >= STEPS.length) { finish(); return; }
      if (j !== k) { k = j; draw(j); }
      raf = requestAnimationFrame(tick);
    };
    try { draw(0); } catch (err) { finish(); return; }
    live.add(finish);
    raf = requestAnimationFrame(tick);
  }
  function stopAll() { Array.from(live).forEach(f => f()); clearTimeout(holdTimer); lines.forEach(rest); }

  /* ------------------------------------------------------- hung photographs
     Photographs (upright ones, or one alone) hang side by side, each in its own frame
     and on one line, the chosen one about half the row and the rest beside it, together
     exactly as wide as the page: nothing stands in a wide dark well. Each has its caption
     under it. A figure or a screenshot keeps the stage above. On a phone the chosen one
     takes the width with its caption under it, the rest a row under that. A click on the
     chosen one enlarges it (the viewer, below). */
  const ratio = p => (p.pair ? 9 : p.w / p.h);
  const hung = P => !P.some(p => p.pair) && (P.length === 1 || P.reduce((a, p) => a + ratio(p), 0) / P.length < 1.2);
  function hang(P) {
    const n = P.length, sec = h('section', 'pg-photos pg-hang' + (n === 1 ? ' pg-hang--one' : ''));
    sec.setAttribute('aria-label', n > 1 ? 'Photos' : 'Photo');
    const fig = h(n > 1 ? 'div' : 'figure', 'pg-fig'), row = h('div', 'pg-hung');
    fig.append(row); sec.appendChild(fig);
    if (n > 1) { row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Choose a photo to see it larger'); }
    const boxes = [], caps = [];
    P.forEach((p, k) => {
      const b = lens(h('button', 'pg-thumb pg-frame pg-well'), shot(p, 'hung', {}), e => { if (row._k === k) enlarge(p, e, { caption: p.caption }); else show(k); });
      const c = h(n > 1 ? 'p' : 'figcaption', 'pg-cap', p.caption || '');
      c.hidden = !p.caption;
      b.style.gridColumn = c.style.gridColumn = String(k + 1);
      row.appendChild(b); (n > 1 ? row : fig).appendChild(c);
      boxes.push(b); caps.push(c);
    });
    row._photos = P; row._boxes = boxes; row._caps = caps;
    function show(k) {
      row._k = k;
      if (n > 1) boxes.forEach((b, j) => { b.setAttribute('aria-pressed', String(j === k)); caps[j].classList.toggle('is-on', j === k); });
      fit();
    }
    show(0);
    return sec;
  }
  /** the row's sizes, whole font pixels: the chosen photo as large as the window and its own
      file allow, the rest share exactly what is left */
  function fitHung(t, narrow) {
    const row = E.body.querySelector('.pg-hung');
    if (!row) return;
    const sec = row.closest('.pg-photos'), P = row._photos, k = row._k, r = P.map(ratio), n = P.length, caps = row._caps;
    const beside = !!row.closest('.pg-spread') && !narrow && !isShort() && E.body.clientWidth >= 420 * t;
    const W = Math.floor((beside ? E.body.clientWidth * 0.44 : sec.clientWidth) / t) * t;
    if (!W) return;
    const rim = 6 * t, gap = 5 * t, px = v => Math.max(4 * t, Math.floor(v / t) * t);   // the frame and the mat, both sides
    // on a screen of two device pixels to one a small file shows its limits: never more than 1.3 device pixels to one of its own
    const own = P.map(p => Math.min(p.w, 1.3 * files(p).pop().w / (window.devicePixelRatio || 1)));
    const top = Math.max(110 * t, (narrow || n === 1 ? (narrow ? 0.62 : 0.52) : 0.6) * innerHeight);
    const set = (j, w, H) => { const q = pics.find(p => p.img === row._boxes[j]._img); if (!q) return; q.img.style.height = H + 'px'; q.img.style.width = w + 'px'; q.img.sizes = w + 'px'; };
    row.classList.toggle('pg-hung--stack', narrow && n > 1);
    if (n === 1) {
      const H = px(Math.min(top, (W - rim) / r[0], own[0] / r[0]));
      set(0, Math.round(H * r[0] / t) * t, H);
    } else if (narrow) {
      const w = r.map((x, j) => px(Math.min(W - rim, top * x, Math.max(own[j], 0.7 * W)))), H = r.map((x, j) => Math.round(w[j] / x / t) * t);
      const rest = r.reduce((a, x, j) => a + (j === k ? 0 : x), 0), sh = px(Math.min(64 * t, (W - (n - 1) * rim - Math.max(0, n - 2) * gap) / (rest || 1)));
      const room = Math.max.apply(null, H) - H[k];                               // the tallest one's height, whichever is chosen
      row.style.gridTemplateColumns = row.style.gridTemplateRows = '';
      P.forEach((p, j) => {
        const b = row._boxes[j];
        set(j, j === k ? w[j] : Math.floor(sh * r[j] / t) * t, j === k ? H[j] : sh);
        b.style.marginRight = j === k ? Math.max(0, W - w[j] - rim) + 'px' : '';
        caps[j].style.width = '';
      });
      caps.forEach(c => { c.style.minHeight = ''; });
      caps[k].style.minHeight = tallest(caps, () => W) + room + 'px';           // so the small ones stay where they are
    } else {
      const free = W - n * rim - (n - 1) * gap, all = r.reduce((a, x) => a + x, 0);
      const big = r.map((x, j) => px(Math.min(free * x / (x + 0.5 * (all - x)), top * x, own[j])));   // the others are never under half its size
      const sizes = r.map((_, c) => {                                            // for each photo chosen: every width, summing to the page's
        const left = free - big[c], sh = px(Math.min(0.8 * big[c] / r[c], left / (all - r[c]))), w = r.map((x, j) => (j === c ? big[c] : px(sh * x)));
        let over = Math.round((free - w.reduce((a, x) => a + x, 0)) / t);
        if (over > 4 * n) over = 0;                                              // two photos in a wide row do not fill it
        for (let j = 0; over > 0; j = (j + 1) % n) if (j !== c) { w[j] += t; over--; }
        return { w, sh };
      });
      const z = sizes[k], H = r.map((x, j) => Math.round(big[j] / x / t) * t);
      row.style.gridTemplateColumns = z.w.map(x => x + rim + 'px').join(' ');
      row.style.gridTemplateRows = Math.max.apply(null, H) + rim + 'px ' + (4 * t + Math.max.apply(null, sizes.map(q => tallest(caps, j => q.w[j] + rim)))) + 'px';   // whichever is chosen: the page under it stays
      P.forEach((p, j) => { set(j, z.w[j], j === k ? H[j] : z.sh); row._boxes[j].style.marginRight = ''; caps[j].style.width = z.w[j] + rim + 'px'; caps[j].style.minHeight = ''; });
    }
    if (!row.classList.contains('is-live')) requestAnimationFrame(() => requestAnimationFrame(() => row.classList.add('is-live')));   // sizes change in steps from the second layout on
  }
  /** the height of the tallest of these captions, each at its own width */
  function tallest(caps, width) {
    let m = 0;
    caps.forEach((c, j) => {
      const was = c.style.cssText;
      c.style.cssText = 'position:absolute;visibility:hidden;display:block;min-height:0;margin:0;width:' + width(j) + 'px';
      m = Math.max(m, c.offsetHeight); c.style.cssText = was;
    });
    return m;
  }

  /* -------------------------------------------------------------- the viewer
     A picture on its own, over the page: whole, or at full size to be moved around. A click
     or a tap on it goes from the one to the other at that very place; the mouse pulls it, a
     finger moves or pinches it, a trackpad's pinch and the arrow keys work too. Esc, Close,
     or a click beside the picture goes back to the page, where nothing has moved. A figure
     too fine for a small screen opens at full size, at the place that was tapped.
     It is a dialog inside #card, so its keys never reach the scene (main.js, SHELL). */
  const GLASS = ['..###....', '.#...#...', '#..#..#..', '#.###.#..', '#..#..#..', '.#...#...', '..#####..', '......##.', '.......##'];
  let glass = '';
  /** a button around a picture, with a small magnifying glass in its corner */
  function lens(b, s, click) {
    if (!glass) {
      const cv = h('canvas'), c = cv.getContext('2d'); cv.width = cv.height = 9;
      c.fillStyle = (V6.PAL && V6.PAL.cream) || '#ffe3dc';
      GLASS.forEach((l, y) => l.split('').forEach((q, x) => { if (q === '#') c.fillRect(x, y, 1, 1); }));
      glass = cv.toDataURL();
    }
    const g = h('span', 'pg-glass pg-frame'), i = h('img');
    i.alt = 'Enlarge'; i.src = glass; g.appendChild(i);
    b.type = 'button'; b.append(s, g); b._img = s.querySelector('img');
    b.addEventListener('click', click);
    return b;
  }
  let Z = null;
  function viewer() {
    if (Z) return Z;
    const d = h('dialog', 'pg-view'), bar = h('div', 'pg-bar'), size = h('button', 'btn'), name = h('span', 'pg-view-t'), x = h('button', 'btn card-close', 'Close');
    const pan = h('div', 'pg-view-pan'), mid = h('div', 'pg-view-in'), img = h('img');
    size.type = x.type = 'button'; img.draggable = false;
    pan.tabIndex = 0; pan.setAttribute('role', 'group'); pan.setAttribute('aria-label', 'The picture. The arrow keys move it');
    bar.append(size, name, x); mid.appendChild(img); pan.appendChild(mid); d.append(bar, pan);
    dlg.appendChild(d);
    Z = { d, size, name, pan, img, w: 0, min: 0, max: 0, raf: 0 };
    x.addEventListener('click', shut);
    d.addEventListener('cancel', e => { e.preventDefault(); e.stopPropagation(); shut(); });
    size.addEventListener('click', () => { const r = pan.getBoundingClientRect(); swap(r.left + r.width / 2, r.top + r.height / 2); });
    let id = null, at = null, moved = false;
    pan.addEventListener('pointerdown', e => {
      moved = false;
      if (e.pointerType !== 'mouse' || e.button) return;
      id = e.pointerId; at = { x: e.clientX, y: e.clientY, l: pan.scrollLeft, t: pan.scrollTop };
    });
    pan.addEventListener('pointermove', e => {
      if (id !== e.pointerId) return;
      const dx = e.clientX - at.x, dy = e.clientY - at.y;
      if (!moved) { if (Math.hypot(dx, dy) < 5) return; moved = true; pan.classList.add('is-held'); try { pan.setPointerCapture(id); } catch (q) {} }
      pan.scrollLeft = at.l - dx; pan.scrollTop = at.t - dy;
    });
    ['pointerup', 'pointercancel'].forEach(k => pan.addEventListener(k, e => { if (id === e.pointerId) { id = null; pan.classList.remove('is-held'); } }));
    pan.addEventListener('click', e => { if (moved) { moved = false; return; } if (e.target === img) swap(e.clientX, e.clientY); else shut(); });
    pan.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); stopZoom(); widen(Z.w * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY); }, { passive: false });
    let two = null;
    const pair = e => { const a = e.touches[0], b = e.touches[1]; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 }; };
    pan.addEventListener('touchstart', e => { if (e.touches.length === 2) { e.preventDefault(); stopZoom(); two = pair(e); two.w = Z.w; } }, { passive: false });
    pan.addEventListener('touchmove', e => {
      if (!two || e.touches.length !== 2) return;
      e.preventDefault(); const q = pair(e);
      widen(two.w * q.d / Math.max(1, two.d), q.x, q.y); pan.scrollLeft -= q.x - two.x; pan.scrollTop -= q.y - two.y; two.x = q.x; two.y = q.y;
    }, { passive: false });
    ['touchend', 'touchcancel'].forEach(k => pan.addEventListener(k, e => { if (e.touches.length < 2) two = null; }));
    pan.addEventListener('keydown', e => {
      const g = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], r = pan.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (g) { e.preventDefault(); pan.scrollBy({ left: g[0] * r.width * 0.25, top: g[1] * r.height * 0.25, behavior: V6.motion ? 'smooth' : 'auto' }); }
      else if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); swap(cx, cy); }
    });
    return Z;
  }
  /** e: the click that asked for it; o.figure: a drawing with fine text */
  function enlarge(p, e, o) {
    const z = viewer(), f = files(p), was = e && e.currentTarget && e.currentTarget._img, r = was && was.getBoundingClientRect();
    const u = r && e.detail ? { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height } : { x: 0.5, y: 0.5 };
    Object.assign(z, { own: f[f.length - 1].w, r: p.w / p.h, figure: !!o.figure, from: (e && e.currentTarget) || null });
    z.name.textContent = (/^(Figure \d+\. )?.*?\.(?=\s|$)/.exec(o.caption || '') || [''])[0].replace(/\.$/, '');
    z.d.setAttribute('aria-label', 'Picture' + (z.name.textContent ? ': ' + z.name.textContent : ''));
    z.img.alt = p.alt || '';
    z.img.style.backgroundImage = was && was.currentSrc ? 'url("' + was.currentSrc + '")' : '';   // the file that is here already, until the largest one is
    z.img.src = f[f.length - 1].u;
    if (!z.d.open) z.d.showModal();
    z.d.classList.toggle('pop', V6.motion);
    measure();
    const full = z.figure && z.wide && z.max > 2 * z.min;
    size(full ? z.max : z.min);
    if (full) { const q = z.pan.getBoundingClientRect(); z.pan.scrollLeft = u.x * z.w - q.width / 2; z.pan.scrollTop = u.y * z.w / z.r - q.height / 2; }
    z.pan.focus({ preventScroll: true });
    V6.sound.play('ui.open');
  }
  function shut() { if (!Z || !Z.d.open) return; stopZoom(); Z.d.close(); if (Z.from && Z.from.isConnected) Z.from.focus({ preventScroll: true }); V6.sound.play('ui.close'); }   // (Safari gives a clicked button no focus of its own)
  /** the two sizes: whole in the window, and full: a figure at its own pixels, a photo at most 2.5 times the whole */
  function measure() {
    const t = T(), W = Z.pan.clientWidth - 8 * t, H = Z.pan.clientHeight - 8 * t;
    Z.min = Math.max(20, Math.min(W, H * Z.r, Z.own)); Z.wide = W < H * Z.r;   // the window's width is what keeps it small
    Z.max = Math.max(Z.min, Z.figure ? Z.own : Math.min(Z.own, 2.5 * Z.min));
    if (Z.max < 1.15 * Z.min) Z.max = Z.min;
    Z.size.hidden = Z.max === Z.min;
    Z.pan.classList.toggle('is-whole', Z.max === Z.min);
  }
  function size(w) {
    Z.w = Math.max(Z.min, Math.min(Z.max, w));
    Z.img.style.width = Math.round(Z.w) + 'px'; Z.img.style.height = Math.round(Z.w / Z.r) + 'px';
    Z.size.textContent = Z.w > 1.02 * Z.min ? 'Whole picture' : 'Full size';
  }
  /** to a width, with the place under (x, y) staying there */
  function widen(w, x, y) {
    const a = Z.img.getBoundingClientRect(), u = Math.max(0, Math.min(1, (x - a.left) / a.width)), v = Math.max(0, Math.min(1, (y - a.top) / a.height));
    size(w);
    const b = Z.img.getBoundingClientRect();
    Z.pan.scrollLeft += b.left + u * b.width - x; Z.pan.scrollTop += b.top + v * b.height - y;
  }
  function stopZoom() { if (Z && Z.raf) cancelAnimationFrame(Z.raf); if (Z) Z.raf = 0; }
  function swap(x, y) {
    if (Z.max === Z.min) return;
    const from = Z.w, to = Z.w > 1.02 * Z.min ? Z.min : Z.max;
    stopZoom();
    if (!V6.motion) { widen(to, x, y); return; }
    const t0 = performance.now(), step = now => {
      const u = Math.max(0, Math.min(1, (now - t0) / 200));
      widen(u < 1 ? from + (to - from) * (1 - (1 - u) * (1 - u)) : to, x, y);
      Z.raf = u < 1 && Z.d.open ? requestAnimationFrame(step) : 0;
    };
    Z.raf = requestAnimationFrame(step);
  }
  function fitView() { if (!Z || !Z.d.open) return; const whole = Z.w <= 1.02 * Z.min; stopZoom(); measure(); size(whole ? Z.min : Z.w); }

  /* --------------------------------------------------------------- the walls
     What stands behind an icon on its plate, and behind a timeline: a wall of the topic
     in its own four colours, drawn once in whole font pixels, dithered where two of them
     meet. The rink: glass and boards over ice. The music: a curtain over the stage. The
     research: squared paper. The projects: a board with its traces. The service: a string
     of little flags. */
  function wall(box, key, floor, extra) {
    const cv = h('canvas', 'pg-wall');
    cv.setAttribute('aria-hidden', 'true');
    walls.push({ cv, box, key, floor, extra });
    return cv;
  }
  function drawWall(o) {
    const t = T(), w = Math.ceil((o.width || o.box.clientWidth) / t), hh = Math.round(o.box.clientHeight / t), id = w + 'x' + hh + (o.id || '');
    if (!w || !hh) return;
    o.cv.style.width = w * t + 'px'; o.cv.style.height = hh * t + 'px';
    if (o.done === id) return;
    o.done = id;
    o.cv.width = w; o.cv.height = hh;
    const c = o.cv.getContext('2d'), P = topicCols(o.key), fy = hh - o.floor, UI = (V6.PAL && V6.PAL.ink) || '#2c1d25';
    const box = (col, x, y, a, b) => { c.fillStyle = col; c.fillRect(x, y, a, b); };
    /** every second pixel, a checker; rare: every fourth */
    const mix = (col, x, y, a, b, rare) => {
      c.fillStyle = col;
      for (let j = y; j < y + b; j++) for (let i = x + ((x + j + (rare && j & 1 ? 1 : 0)) & 1); i < x + a; i += 2) if (!rare || !((i >> 1) + (j >> 1) & 1)) c.fillRect(i, j, 1, 1);
    };
    box(P[0], 0, 0, w, hh);
    if (o.key === 'rink') {
      const by = fy - 13;
      for (let x = 14; x < w; x += 58) {
        for (let k = 0; k < 13; k++) mix(P[1], x + 12 + k, by - 5 - k * 2, 5, 2);     // light on the glass
        box(P[1], x, 0, 2, by);
      }
      mix(P[1], 0, by + 2, w, 9); box(P[1], 0, by, w, 1); box(P[2], 0, by + 1, w, 1); box(P[1], 0, fy - 3, w, 3);
    } else if (o.key === 'music') {
      const fold = 18;
      for (let x = 0; x < w; x += fold) {
        mix(P[1], x + 3, 0, 3, fy, true); mix(P[1], x + 6, 0, 3, fy); mix(P[1], x + 9, 0, 3, fy, true);
        mix(UI, x + 14, 0, 3, fy);
      }
      for (let x = -4; x < w; x += 36) for (let k = 0; k < 9; k++) {                 // the swag along the top
        const inset = [0, 0, 0, 1, 1, 2, 4, 7, 11][k]; box(k > 6 ? P[1] : P[0], x + inset, k, 36 - 2 * inset, 1); if (k < 7) mix(P[1], x + inset, k, 36 - 2 * inset, 1);
      }
    } else if (o.key === 'research') {
      const g = 9, y0 = fy % g;
      for (let y = y0, k = 0; y < fy; y += g, k++) mix(P[1], 0, y, w, 1);
      for (let x = 4, k = 0; x < w; x += g, k++) { mix(P[1], x, 0, 1, fy); if (k % 5 === 0) box(P[1], x, 0, 1, fy); }
    } else if (o.key === 'build') {
      for (let y = 3; y < fy - 2; y += 6) for (let x = 3; x < w; x += 6) box(P[1], x, y, 1, 1);
      let s = 7; const rnd = n => { s = (s * 1103515245 + 12345) & 0x7fffffff; return (s >> 8) % n; };
      for (let x = -10; x < w; x += 46) {                                             // traces: along, a step at 45 degrees, along, a pad
        let i = x + rnd(12), y = 6 + rnd(Math.max(1, fy - 26)); const a = 14 + rnd(16), up = rnd(2) ? 1 : -1, d = 5 + rnd(6), b = 8 + rnd(16);
        box(P[1], i, y, a, 1); i += a;
        for (let k = 0; k < d; k++) { y += y + up > 3 && y + up < fy - 5 ? up : 0; box(P[1], i++, y, 1, 1); }
        box(P[1], i, y, b, 1); i += b; box(P[2], i, y - 1, 3, 3); box(P[0], i + 1, y, 1, 1);
      }
    } else if (o.key === 'shared') {
      const span = 84;
      for (let x0 = -20; x0 < w; x0 += span) for (let i = 0; i < span; i++) {
        const u = i / span, y = 5 + Math.round(4 * 11 * u * (1 - u));
        box(P[1], x0 + i, y, 1, 1);
        if (i % 12 === 4) for (let k = 0; k < 7; k++) { const m = 4 - (k >> 1) - (k & 1 && k > 3 ? 1 : 0); if (m > 0) (Math.floor(i / 12) & 1 ? box : mix)(P[Math.floor(i / 12) & 1 ? 1 : 2], x0 + i + 4 - m, y + 1 + k, 2 * m, 1); }
      }
    }
    mix(P[1], 0, fy - (o.key === 'rink' ? 0 : 5), w, o.key === 'rink' ? 0 : 5);
    box(P[1], 0, fy, w, o.floor); box(P[2], 0, fy, w, 1);
    if (o.key === 'music' && !o.extra) for (let x = 9; x < w; x += 30) box(P[0], x, fy + 2, 1, o.floor - 2);
    if (o.key === 'rink' && !o.extra) for (let x = 6, k = 0; x < w; x += 37, k++) mix(P[2], x, fy + 3 + (k * 5) % Math.max(1, o.floor - 5), 15, 1);
    if (o.extra) o.extra(c, { box, mix, P, w, h: hh, fy, ink: UI });
  }

  /* ----------------------------------------------------------- the timelines
     { timeline: [event], open? }, oldest first (content.js). A tape of years with a light
     in its floor for each event, a bar where one lasted; the entry's icon stands at the
     chosen one and rides along to the next. Under it the chosen event's card, with
     Earlier and Later (Previous and Next are the page's own, for its entries), and the
     list of all of them, dates and names, so the whole of it is seen at once.
       a mark, a bar, or any place on the tape      the event there (nearest: a bar counts
                                             from its first year to its last)
       a line of the list                    that event
       a drag along the tape, by mouse or finger   the icon follows, the cards with it;
                                             on a bar it stays where it is let go
       a swipe across the card               the next one, or the one before
       Left, Right, Home, End                while the focus is in the timeline, which a
                                             click anywhere in it gives it
     Under a mouse, the event a click would open lights up, on the tape and in the list.
     Every year is as wide as its events need: 44 CSS px each, so a finger can tell them
     apart; what is left over is shared out. When the years do not fit (a phone), the tape
     itself slides, with the browser's own scrolling, and the icon goes from one end of the
     window to the other as the tape goes from its first year to its last: so its ends stop
     at the window's, and the years that run out of it fade in a dither.
     Wide: the list stands beside the card. In a column or on a phone it is under it. In a
     window under 480 px high (a phone on its side) the band is low and the buttons stand
     beside the card, so the picture and the words it changes are seen together.
     The cards are an ordered list, whole, for a screen reader (the list of names is only
     for the eye: the lights carry the same words). Motion off: everything is simply there. */
  const FLOOR = 7, ROW = 7, RULER = 15, EDGE = 8, HAND = 44, SLIM = 760;   // font pixels: a floor with one row of lights, a further row, the ruler (page.css has the air over them), the ends; HAND and SLIM in CSS px
  const leads = c => !!(c.sections && c.sections[0] && !c.sections[0].h && c.sections[0].p && c.sections[0].p[0] && c.sections[0].p[0].timeline);
  function timeline(b, e, name) {
    const ev = b.timeline, n = ev.length, S = { ev, n, k: 0, at: [], x: 0, seen: false, raf: 0, going: false, held: false, idle: 0, tape: false, to: 0, far: [], end: [] };
    const el = S.el = h('div', 'pg-tl');
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', name ? 'Timeline: ' + name : 'Timeline');
    el.tabIndex = -1;                                       // a click anywhere in it gives it the keys
    // the years: one cell each, from the first to the last; or the names the events give (at)
    const own = ev.some(x => x.at), cells = S.cells = [];
    if (own) ev.forEach((x, k) => { let c = cells.find(q => q.t === x.at); if (!c) cells.push(c = { t: x.at, ev: [] }); c.ev.push(k); });
    else for (let y = Math.floor(ev[0].y), z = Math.max.apply(null, ev.map(x => Math.floor(x.to || x.y))); y <= z; y++) cells.push({ t: String(y), y, ev: ev.map((x, k) => (Math.floor(x.y) === y ? k : -1)).filter(k => k >= 0) });
    // a bar that would run under another event takes a row of its own
    S.row = ev.map(() => 0); S.rows = 1;
    ev.forEach((x, k) => { if (x.to && ev.some((q, j) => j !== k && q.y >= Math.floor(x.y) && Math.floor(q.y) <= x.to && j > k)) { S.row[k] = 1; S.rows = 2; } });

    const band = h('div', 'pg-tl-band pg-frame'), win = S.win = h('div', 'pg-tl-win'), tape = S.strip = h('div', 'pg-tl-tape');
    el.style.setProperty('--fl-t', FLOOR + (S.rows - 1) * ROW);
    win.tabIndex = -1;
    S.wall = { box: tape, key: e.d, floor: FLOOR + (S.rows - 1) * ROW + RULER, extra: (c, g) => ruler(S, c, g) };
    S.wall.cv = h('canvas', 'pg-wall'); S.wall.cv.setAttribute('aria-hidden', 'true');
    walls.push(S.wall);
    tape.appendChild(S.wall.cv);
    cells.forEach(c => { c.el = h('span', 'pg-tl-year', c.t); c.el.setAttribute('aria-hidden', 'true'); tape.appendChild(c.el); });
    S.marks = ev.map((x, k) => {
      const m = h('button', 'pg-tl-mark');
      m.type = 'button'; m.setAttribute('aria-label', x.when + ', ' + plainText(x.t));
      m.appendChild(h('i', 'pg-tl-light'));
      if (x.to) m.classList.add('pg-tl-mark--long');
      if (S.row[k]) m.classList.add('pg-tl-mark--low');
      m.addEventListener('click', e => { if (!S.dragged) choose(S, k, { say: true, at: e.detail ? along(S, e) : null }); });
      tape.appendChild(m);
      return m;
    });
    win.appendChild(tape);
    const rider = S.rider = h('span', 'pg-tl-rider');
    rider.setAttribute('aria-hidden', 'true');
    const im = h('img'); im.alt = ''; im.src = iconURL(e.icon, 1); im.width = 18; im.height = 18; im.draggable = false;
    rider.append(h('span', 'pg-tl-shade'), im); S.img = im;
    band.append(win, rider);

    const deck = h('div', 'pg-tl-deck pg-frame pg-well'), view = S.view = h('div', 'pg-tl-view'), ol = S.ol = h('ol', 'pg-tl-cards');
    ol.setAttribute('role', 'list');
    S.cards = ev.map(x => {
      const li = h('li', 'pg-tl-card'), tx = h('div', 'pg-tl-text');
      tx.append(h('p', 'pg-tl-when', x.when), runs(h('p', 'pg-tl-t'), x.t));
      if (x.sub) tx.appendChild(runs(h('p', 'pg-tl-sub'), x.sub));
      (x.p ? (Array.isArray(x.p) ? x.p : [x.p]) : []).forEach(r => tx.appendChild(runs(h('p', 'pg-tl-p'), r)));
      li.appendChild(tx);
      if (x.photo) { const f = h('span', 'pg-tl-photo pg-frame'), q = h('img'); q.alt = x.photo.alt || ''; q.width = x.photo.w; q.height = x.photo.h; q.decoding = 'async'; if (x.photo.srcset) { q.srcset = x.photo.srcset; q.sizes = '240px'; } q.src = x.photo.src; f.appendChild(q); li.appendChild(f); }
      ol.appendChild(li);
      return li;
    });
    view.appendChild(ol);
    const nav = h('div', 'pg-tl-nav');
    S.prev = h('button', 'btn', 'Earlier'); S.next = h('button', 'btn', 'Later'); S.count = h('span', 'pg-tl-count');
    S.prev.type = S.next.type = 'button';
    S.prev.addEventListener('click', () => choose(S, S.k - 1, { say: true }));
    S.next.addEventListener('click', () => choose(S, S.k + 1, { say: true }));
    nav.append(S.prev, S.count, S.next);
    // every event by its date and its name, for the eye
    const index = h('div', 'pg-tl-index');
    index.setAttribute('aria-hidden', 'true');
    S.list = ev.map((x, k) => {
      const b = h('button', 'pg-tl-row');
      b.type = 'button'; b.tabIndex = -1;
      b.append(h('span', 'pg-tl-row-w', x.when), runs(h('span', 'pg-tl-row-t'), x.t));
      b.addEventListener('mousedown', e => e.preventDefault());        // the focus goes to the timeline, not into what a screen reader cannot see
      b.addEventListener('click', () => pick(S, k));
      b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hint(S, k); });
      b.addEventListener('pointerleave', () => hint(S, -1));
      index.appendChild(b);
      return b;
    });
    deck.append(nav, view, index);
    el.append(band, deck);

    el.addEventListener('keydown', x => {
      const d = { ArrowLeft: S.k - 1, ArrowRight: S.k + 1, Home: 0, End: n - 1 }[x.key];
      if (d === undefined || x.altKey || x.ctrlKey || x.metaKey || x.shiftKey) return;
      x.preventDefault(); x.stopPropagation();
      choose(S, d, { say: S.marks.indexOf(doc.activeElement) < 0 });   // a mark says itself, as the focus arrives
    });
    hold(S, band); swipe(S, view);
    win.addEventListener('scroll', () => {
      if (!S.tape || S.going) return;                       // the tape under a finger, or gliding after it
      S.x = S.lo + (S.hi - S.lo) * Math.max(0, Math.min(1, win.scrollLeft / S.M)); put(S, 0);
      follow(S);
      clearTimeout(S.idle);
      S.idle = setTimeout(() => { if (!S.held) glide(S, S.to, 180, 0); }, 130);
    }, { passive: true });
    ['pointerdown', 'wheel', 'touchstart'].forEach(k => win.addEventListener(k, () => { if (S.tape && S.going) rest(S, true); }, { passive: true }));
    S.want = Math.max(0, Math.min(n - 1, b.open === undefined ? n - 1 : b.open));
    lines.push(S);
    choose(S, S.want, { first: true });
    return el;
  }
  const plainText = r => runs(h('span'), r).textContent;
  const tick = () => V6.sound && V6.sound.play('ui.hover');
  /** the event a click at a place on the tape opens: a light within a finger's reach, else the bar that runs there, else the nearest */
  function nearest(S, x) {
    let best = 0, d = Infinity;
    S.at.forEach((a, k) => {
      const far = Math.abs(x - a), z = S.end[k];
      const q = z > a ? (x >= a && x <= z ? 0 : Math.min(far, Math.abs(x - z))) : far <= HAND / 2 ? -1 : far;
      if (q <= d) { d = q; best = k; }
    });
    return best;
  }
  /** the event the icon is at while it is pulled along: one after another, none twice, though a long one may still run under the next */
  function passing(S, x) {
    let k = 0;
    while (k < S.n - 1) {
      const a = S.at[k + 1], e = S.end[k];
      if (x < (e < a ? (e + a) / 2 : a - HAND / 2)) break;
      k++;
    }
    return k;
  }
  /** the card of the place the icon is pulled to; on a bar the icon may stay where it is */
  function follow(S) {
    const k = passing(S, S.x);
    if (k !== S.k) { choose(S, k, { still: true }); tick(); }
    S.to = stand(S, k, S.x);
  }
  const stand = (S, k, x) => (x === null || x === undefined || x < S.at[k] + HAND / 2 ? S.at[k] : Math.min(x, S.far[k]));
  /** where on the tape a pointer is */
  const along = (S, e) => e.clientX - S.win.getBoundingClientRect().left + (S.tape ? S.win.scrollLeft : 0);
  /** the event a click would open, lit under a mouse on the tape and in the list */
  function hint(S, k) {
    if (S.hint === k) return;
    S.hint = k;
    k = k === S.k ? -1 : k;                                  // the chosen one is lit already
    S.marks.forEach((m, j) => m.classList.toggle('is-hint', j === k));
    S.list.forEach((b, j) => b.classList.toggle('is-hint', j === k));
  }
  /** a line of the list. Where the list is under the card, the line stays under the finger though the card above it changes its height; a card out of sight comes into it */
  function pick(S, k) {
    const b = S.list[k], y = b.getBoundingClientRect().top;
    S.el.focus({ preventScroll: true });
    S.el.classList.add('is-now');
    choose(S, k, { say: true });
    if (S.column) {
      E.scroll.scrollTop += b.getBoundingClientRect().top - y;
      const up = S.view.getBoundingClientRect().top - E.scroll.getBoundingClientRect().top - 30 * T();
      if (up < 0) E.scroll.scrollBy({ top: up, behavior: V6.motion ? 'smooth' : 'auto' });
    }
    requestAnimationFrame(() => S.el.classList.remove('is-now'));
  }
  function choose(S, k, o) {
    k = Math.max(0, Math.min(S.n - 1, k));
    const was = S.k, inside = S.marks.indexOf(doc.activeElement) >= 0;
    S.k = k; hint(S, -1);
    S.marks.forEach((m, j) => { if (j === k) m.setAttribute('aria-current', 'true'); else m.removeAttribute('aria-current'); m.tabIndex = j === k ? 0 : -1; });
    S.cards.forEach((c, j) => c.classList.toggle('is-on', j === k));
    S.list.forEach((b, j) => b.classList.toggle('is-on', j === k));
    const z = S.ev[k];                                       // every year a bar runs through
    S.cells.forEach(c => c.el.classList.toggle('is-on', c.ev.indexOf(k) >= 0 || !!(z.to && c.y > z.y && c.y <= z.to)));
    S.prev.setAttribute('aria-disabled', String(k === 0)); S.next.setAttribute('aria-disabled', String(k === S.n - 1));
    S.count.textContent = (k + 1) + ' of ' + S.n;
    S.ol.style.transform = k ? 'translateX(' + (-100 * k) + '%)' : '';
    deckHeight(S);
    S.to = S.at.length ? stand(S, k, o.at) : 0;
    if (o.first) return;
    if (inside) S.marks[k].focus({ preventScroll: true });
    if (!o.still) glide(S, S.to, 0, 1);
    if (o.say && was !== k && V6.ui && V6.ui.say) V6.ui.say(S.ev[k].when + ', ' + plainText(S.ev[k].t));
  }
  /** in a column, on a phone, and in a low window the deck is as tall as its card; with the
      list beside it, as the tallest, so nothing moves */
  function deckHeight(S) {
    const w = S.el.clientWidth, short = isShort(), slim = !!w && w <= SLIM && !short;
    S.column = short || slim;
    S.el.classList.toggle('pg-tl--slim', slim); S.el.classList.toggle('pg-tl--short', short);
    const few = !!w && w < 250 * T();                        // little room: the first year alone, once for the events that share it
    if (S.few !== few) {
      S.few = few; S.el.classList.toggle('pg-tl--few', few);
      S.list.forEach((b, k) => { const c = S.cells.find(q => q.ev.indexOf(k) >= 0); b.firstChild.textContent = few ? (c.ev[0] === k ? c.t : '') : S.ev[k].when; });
    }
    S.view.style.height = S.column ? S.cards[S.k].offsetHeight + 'px' : '';
  }
  /** the icon to a place on the tape: over the floor in little hops, or (no hops) straight there */
  function glide(S, to, ms, hops) {
    rest(S, true);
    if (!V6.motion || !S.at.length || !dlg.open) { S.x = to; put(S, 0); return; }
    const from = S.x, d = Math.abs(to - from), t = T();
    if (d < 1) { S.x = to; put(S, 0); return; }
    const len = ms || Math.max(220, Math.min(460, 180 + d * 0.45)), n = hops ? Math.max(1, Math.min(4, Math.round(d / (40 * t)))) : 0, t0 = performance.now();
    S.going = true;
    const step = now => {
      const u = Math.min(1, (now - t0) / len), w = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
      S.x = u < 1 ? from + (to - from) * w : to;
      put(S, n ? Math.abs(Math.sin(Math.PI * n * w)) * 5 : 0);
      if (u < 1) S.raf = requestAnimationFrame(step); else { S.raf = 0; setTimeout(() => { if (!S.raf) S.going = false; }, 60); }
    };
    S.raf = requestAnimationFrame(step);
  }
  function rest(S, keep) {
    if (S.raf) cancelAnimationFrame(S.raf);
    S.raf = 0; S.going = false; clearTimeout(S.idle);
    if (!keep && S.at.length) { S.x = S.to; put(S, 0); }
  }
  /** the icon on the screen, in whole font pixels; a tape wider than its window slides under it */
  function put(S, up) {
    const t = T();
    let s = 0;
    if (S.tape) {
      const to = (S.x - S.lo) / (S.hi - S.lo) * S.M;
      if (Math.abs(S.win.scrollLeft - to) > 0.75) S.win.scrollLeft = Math.round(to);
      s = S.win.scrollLeft;
    }
    const x = S.x - s, l = s > 1, r = S.tape && s < S.M - 1;
    if (S.l !== l) S.el.classList.toggle('pg-tl--l', S.l = l);
    if (S.r !== r) S.el.classList.toggle('pg-tl--r', S.r = r);
    S.rider.style.transform = 'translateX(' + Math.round(x / t) * t + 'px)';
    S.img.style.transform = up ? 'translateY(' + -Math.round(up) * t + 'px)' : '';
  }
  /** the first time it is seen, the icon rides from the first event to the one the page opens on */
  function ride(S) {
    if (S.rode || !S.seen || !S.at.length || !dlg || !dlg.open) return;
    const wait = holdUntil - performance.now();
    if (wait > 0) { setTimeout(() => ride(S), wait + 120); return; }
    S.rode = true;
    if (!V6.motion || S.tape || S.k === 0) return;
    S.x = S.at[0]; put(S, 0);
    glide(S, S.to, 700, 1);
  }
  function lay(S) {
    const t = T(), W = Math.floor(S.win.clientWidth / t) * t;
    if (!W) return;
    const need = S.cells.map(c => Math.max((c.t.length * 6 + 8) * t, Math.ceil(c.ev.length * HAND / t) * t));
    const L = need.reduce((a, b) => a + b, 0), pad = EDGE * t, tape = L > W - 2 * pad;
    if (S.W !== W || S.tape !== tape || S.t !== t) {
      S.W = W; S.tape = tape; S.t = t; S.at = [];
      const room = tape ? Math.max(L, Math.round(1.6 * W / t) * t - 2 * pad) : W - 2 * pad;   // the icon has room at both ends; a tape is never so short that a small pull crosses all of it
      let x = pad, sum = 0;
      S.cells.forEach((c, i) => {
        sum += need[i];
        const to = pad + Math.round(sum * room / L / t) * t, w = to - x;
        c.x = x; c.w = w;
        c.el.style.left = x + 'px'; c.el.style.width = w + 'px';
        c.ev.forEach((k, j) => { S.at[k] = Math.round((x + (j + 0.5) * w / c.ev.length) / t) * t; });
        x = to;
      });
      S.L = tape ? x + pad : W; S.M = Math.max(1, S.L - W);
      S.strip.style.width = S.L + 'px';
      S.el.classList.toggle('pg-tl--tape', tape);
      S.marks.forEach((m, k) => {
        m.style.left = S.at[k] - HAND / 2 + 'px';
        const z = S.ev[k].to, c = z && S.cells.filter(q => q.y <= z).pop();
        const next = S.at.find((a, j) => j > k && S.row[j] === S.row[k]);   // a school year ends where the next one begins
        S.end[k] = c ? Math.max(S.at[k], Math.min(c.x + c.w - 5 * t, next === undefined ? 1e9 : next - 6 * t)) : S.at[k];
        S.far[k] = Math.max(S.at[k], S.end[k] - 12 * t);       // as far along its bar as the icon stands
        m.style.setProperty('--long', S.end[k] - S.at[k] + 'px');
      });
      S.lo = S.at[0]; S.hi = Math.max.apply(null, S.far);
      S.wall.width = S.L; S.wall.id = S.cells.map(c => c.x).join();
      drawWall(S.wall);
      rest(S, true); S.x = S.to = S.at[S.k]; put(S, 0);
    }
    deckHeight(S);
  }
  /** the ruler under the floor: a notch where each year begins */
  function ruler(S, c, g) {
    const t = T(), y = g.h - RULER;
    g.box(g.ink, 0, y, g.w, RULER); g.box(g.P[0], 0, y, g.w, 1);
    S.cells.forEach((q, i) => { const x = Math.round(q.x / t); if (i || S.tape) g.box(g.P[2], x, y + 1, 1, 4); if (i === S.cells.length - 1 && S.tape) g.box(g.P[2], Math.round((q.x + q.w) / t), y + 1, 1, 4); });
  }
  /** the tape under the hand: the icon follows it from year to year (or, where the years are wider than the window, a mouse pulls the tape; a finger scrolls it) */
  function hold(S, band) {
    let id = null, x0 = 0, s0 = 0, moved = false;
    band.addEventListener('pointerdown', e => {
      S.dragged = false;
      if (e.button || (S.tape && e.pointerType !== 'mouse')) { S.held = S.tape; return; }
      id = e.pointerId; x0 = e.clientX; s0 = S.win.scrollLeft; moved = false;
    });
    band.addEventListener('pointermove', e => {
      if (id !== e.pointerId) {                                              // over it, no button down: which one a click would open
        if (e.pointerType === 'mouse' && !e.buttons) { const m = e.target.closest('.pg-tl-mark'); hint(S, m ? S.marks.indexOf(m) : nearest(S, along(S, e))); }
        return;
      }
      if (!moved) {
        if (Math.abs(e.clientX - x0) < 5) return;
        hint(S, -1);
        moved = S.dragged = S.held = true; band.classList.add('is-held');
        try { band.setPointerCapture(id); } catch (x) {}
        rest(S, true);
      }
      if (S.tape) { S.win.scrollLeft = s0 - (e.clientX - x0); return; }
      S.x = Math.max(S.lo, Math.min(S.hi, along(S, e))); put(S, 0);
      follow(S);
    });
    band.addEventListener('pointerleave', () => hint(S, -1));
    const up = e => {
      if (S.held && id === null) { S.held = false; return; }
      if (id !== e.pointerId) return;
      const was = moved; id = null; moved = S.held = false; band.classList.remove('is-held');
      if (was) { glide(S, S.to, 160, 0); setTimeout(() => { S.dragged = false; }, 0); }
      else if (e.type === 'pointerup' && !e.target.closest('.pg-tl-mark')) { const x = along(S, e); choose(S, nearest(S, x), { say: true, at: x }); }   // between two marks, or on a bar
    };
    ['pointerup', 'pointercancel'].forEach(k => band.addEventListener(k, up));
    band.addEventListener('touchend', () => { S.held = false; }, { passive: true });
  }
  /** a finger across the card: it follows, and lets go to the next or back */
  function swipe(S, view) {
    let id = null, x0 = 0, y0 = 0, t0 = 0, on = false;
    const W = () => view.clientWidth || 1;
    view.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || id !== null) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; t0 = performance.now(); on = false; });
    view.addEventListener('pointermove', e => {
      if (id !== e.pointerId) return;
      let d = e.clientX - x0;
      if (!on) {
        if (Math.abs(d) < 7 || Math.abs(d) < Math.abs(e.clientY - y0)) return;
        on = true; S.ol.classList.add('is-held'); rest(S, true);
        try { view.setPointerCapture(id); } catch (x) {}
      }
      const j = S.k + (d < 0 ? 1 : -1), end = j < 0 || j >= S.n;
      if (end) d = d * 0.3;                                   // nothing further that way: it gives a little
      S.ol.style.transform = 'translateX(calc(' + (-100 * S.k) + '% + ' + Math.round(d) + 'px))';
      if (!end) { S.going = true; S.x = S.to + (S.at[j] - S.to) * Math.min(1, Math.abs(d) / W()); put(S, 0); }
    });
    const up = e => {
      if (id !== e.pointerId) return;
      id = null;
      if (!on) return;
      on = false; S.ol.classList.remove('is-held'); void S.ol.offsetWidth;
      const d = e.clientX - x0, v = d / Math.max(1, performance.now() - t0);
      choose(S, S.k + (e.type === 'pointerup' && (Math.abs(d) > W() * 0.25 || Math.abs(v) > 0.35) ? (d < 0 ? 1 : -1) : 0), { say: true });
    };
    ['pointerup', 'pointercancel'].forEach(k => view.addEventListener(k, up));
  }

  /* ----------------------------------------------------------------- text */
  function text(c, e) {
    const wrap = h('div', 'pg-cols');
    const desc = h('div', 'pg-desc');
    if (c.note) desc.appendChild(runs(h('p', 'pg-note pg-frame pg-well'), c.note));
    if (c.paper) desc.appendChild(h('p', 'pg-paper pg-frame', c.paper));
    (c.sections || []).forEach(s => {
      const sec = h('section', 'pg-sec');
      if (s.h) sec.appendChild(h('h3', 'pg-h', s.h));
      if (s.when || s.sub) {
        const m = h('p', 'pg-meta');
        if (s.when) m.appendChild(h('span', 'pg-meta-when', s.when));
        if (s.sub) m.appendChild(h('span', 'pg-meta-sub', s.sub));
        sec.appendChild(m);
      }
      (s.p || []).forEach(b => sec.appendChild(block(b, e, s.h)));
      desc.appendChild(sec);
    });
    wrap.appendChild(desc);
    if (c.facts && c.facts.length) {
      const aside = h('section', 'pg-facts pg-frame pg-well');
      aside.setAttribute('aria-label', 'Facts');
      const dl = h('dl');
      c.facts.forEach(f => { dl.append(h('dt', null, f[0]), runs(h('dd'), f[1])); });
      aside.appendChild(dl);
      wrap.appendChild(aside);
    } else wrap.classList.add('pg-cols--one');
    if (!desc.childNodes.length) {
      if (!c.facts || !c.facts.length) return doc.createDocumentFragment(); // nothing to say beyond the lede
      desc.hidden = true;
    }
    return wrap;
  }
  function block(b, e, name) {
    if (b && b.ul) {
      const ul = h('ul', 'pg-ul');
      b.ul.forEach(x => ul.appendChild(runs(h('li'), x)));
      return ul;
    }
    if (b && b.timeline) return timeline(b, e, name);
    return runs(h('p', 'pg-p'), b);
  }

  /* --------------------------------------------------------------- tables */
  function tables(g) {
    const sec = h('section', 'pg-tables');
    if (g.h) sec.appendChild(h('h3', 'pg-h', g.h));
    (g.p || []).forEach(r => sec.appendChild(runs(h('p', 'pg-p'), r)));
    g.items.forEach(t => sec.appendChild(table(t)));
    (g.after || []).forEach(r => sec.appendChild(runs(h('p', 'pg-p pg-after'), r)));
    return sec;
  }
  function table(t) {
    const wrap = h('div', 'pg-tbl' + (t.narrow ? ' pg-tbl--narrow' : ''));
    const tb = h('table');
    tb.appendChild(h('caption', null, t.caption));
    if (t.head) {
      const th = h('thead'), tr = h('tr');
      t.head.forEach(x => { const cell = h('th', null, x); cell.scope = 'col'; tr.appendChild(cell); });
      th.appendChild(tr); tb.appendChild(th);
    }
    const body = h('tbody');
    t.rows.forEach(r => {
      const tr = h('tr');
      r.forEach((x, k) => { const cell = h(k ? 'td' : 'th', null, x); if (!k) cell.scope = 'row'; tr.appendChild(cell); });
      body.appendChild(tr);
    });
    tb.appendChild(body);
    wrap.appendChild(tb);
    return wrap;
  }

  /* -------------------------------------------------- links and references */
  function links(L) {
    const sec = h('section', 'pg-links');
    sec.appendChild(h('h3', 'pg-h', 'Links'));
    const ul = h('ul');
    ul.setAttribute('role', 'list');
    L.forEach(l => {
      const a = h('a', 'pg-link mk');
      a.href = l.href; a.target = '_blank'; a.rel = 'noopener';
      const t = h('span', 'pg-link-t', l.t.slice(0, l.t.lastIndexOf(' ') + 1));
      t.appendChild(h('span', 'pg-nb', l.t.slice(l.t.lastIndexOf(' ') + 1)));   // the last word holds the arrow (page.css)
      a.appendChild(t);
      if (l.host && l.host !== l.t) a.appendChild(h('span', 'pg-link-host', l.host)); // where it goes, when the text does not say
      a.appendChild(h('span', 'sr-only', ', opens in a new tab'));
      const li = h('li'); li.appendChild(a); ul.appendChild(li);
    });
    sec.appendChild(ul);
    return sec;
  }
  function refs(R) {
    const sec = h('section', 'pg-refs');
    sec.appendChild(h('h3', 'pg-h', 'References'));
    (R.p || []).forEach(r => sec.appendChild(runs(h('p', 'pg-p'), r)));
    const ol = h('ol');
    ol.setAttribute('role', 'list');
    R.list.forEach(r => { const li = h('li'); li.appendChild(runs(h('span'), r)); ol.appendChild(li); });
    sec.appendChild(ol);
    return sec;
  }

  /* --------------------------------------------------- the other entries */
  function others(e, tp) {
    const D = data(), rest = D.byTopic(e.d).filter(x => x.i !== e.i);
    if (!rest.length) return null;
    const sec = h('section', 'pg-more');
    const hd = h('h3', 'pg-h', 'More in ' + tp.name);
    hd.id = 'pg-more-h';
    sec.setAttribute('aria-labelledby', 'pg-more-h');
    sec.appendChild(hd);
    if (tp.line) sec.appendChild(h('p', 'pg-p pg-more-line', tp.line));
    const ul = h('ul', 'rows pg-rows');
    ul.setAttribute('role', 'list');
    rest.forEach(x => {
      const li = h('li'), b = h('button', 'row mk');
      b.type = 'button';
      const u = iconURL(x.icon, 1);
      if (u) { const im = h('img', 'icon icon--row'); im.alt = ''; im.src = u; b.appendChild(im); }
      const tx = h('span', 'row-text');
      tx.append(words(h('span', 'row-title'), x.t), h('span', 'row-when', x.when));
      b.appendChild(tx);
      b.addEventListener('click', () => {
        const l = list.indexOf(x.i) >= 0 ? list : D.byTopic(e.d).map(y => y.i);
        wantTitle = true;
        V6.go({ entry: x.i }, { list: l });
      });
      li.appendChild(b); ul.appendChild(li);
    });
    sec.appendChild(ul);
    return sec;
  }

  /* -------------------------------------------------------- sound credits */
  /** what V6.sound.credits() lists, or nothing (the stand-in has none; before a manifest, or without one, the list is short or empty) */
  function creditList() {
    const S = V6.sound;
    if (!S || typeof S.credits !== 'function') return [];
    try { return (S.credits() || []).filter(c => c && c.title); } catch (e) { console.error(e); return []; }
  }
  /** the credits' page: its list. Called as the page is filled, and again as a manifest
      arrives: the rows already there keep their place (one may have the focus), the new
      ones go in where the list has them. */
  function soundCredits() {
    const e = cur === null ? null : data().pages[cur];
    if (!e || e.slug !== CREDITS.slug || !E.body) return;
    const L = creditList();
    if (!L.length) return;
    let ul = $('.pg-crs', E.body);
    if (!ul) {
      ul = h('ul', 'pg-crs');
      ul.setAttribute('role', 'list');
      ul.setAttribute('aria-label', e.t);
      E.body.appendChild(ul);
    }
    const idOf = c => String(c.id || c.url || c.title);
    L.forEach((c, k) => {
      const at = ul.children[k] || null;
      if (at && at.dataset.id === idOf(c)) return;
      ul.insertBefore(Array.from(ul.children).find(li => li.dataset.id === idOf(c)) || creditRow(c, idOf(c)), at);
    });
    while (ul.children.length > L.length) ul.lastChild.remove();
  }
  /** one source: its title, who made it (and, for a piece, when), its licence, and the note a CC BY one asks for */
  function creditRow(c, id) {
    const li = h('li', 'pg-cr'), t = h('p', 'pg-cr-t'), l = h('p', 'pg-cr-l');
    const link = (href, text) => {
      if (!/^https?:\/\//i.test(href || '')) return doc.createTextNode(text);
      const a = outLink(href, text), k = text.lastIndexOf(' ') + 1;
      a.firstChild.data = text.slice(0, k);
      a.insertBefore(h('span', 'pg-nb', text.slice(k)), a.lastChild);   // the last word holds the arrow (page.css)
      return a;
    };
    li.dataset.id = id;
    t.appendChild(link(c.url, String(c.title).replace(/\bNo\. (?=\d)/g, 'No.\u00a0')));   // "No. 1" stays together
    li.appendChild(t);
    const by = [c.by, c.year].filter(Boolean).join(', ');
    if (by) li.appendChild(h('p', 'pg-cr-by', by));
    if (c.licence) { l.appendChild(link(c.licenceUrl, String(c.licence))); li.appendChild(l); }
    // a CC BY licence asks for the notice as it was given, and for what was changed
    const note = c.note || (c.credit === 'required' && c.changes ? 'Changed for this site: ' + c.changes + '.' : '');
    if (note) li.appendChild(linked(h('p', 'pg-cr-note'), String(note)));
    return li;
  }
  /** a text with addresses in it: each one a link, word for word as it stands (a long one may break after a slash) */
  function linked(parent, text) {
    text.split(/(https?:\/\/[^\s()<>"]*[^\s()<>".,;:])/).forEach((s, k) => {
      if (!s) return;
      if (k % 2 === 0) { parent.appendChild(doc.createTextNode(s)); return; }
      const a = outLink(s, '');
      s.replace(/([^/]\/)(?=[^/])/g, '$1\n').split('\n').forEach((bit, j) => {
        if (j) a.insertBefore(h('wbr'), a.lastChild);
        a.insertBefore(doc.createTextNode(bit), a.lastChild);
      });
      parent.appendChild(a);
    });
    return parent;
  }

  /* -------------------------------------------------------- open and close */
  function opened() {
    holdUntil = performance.now() + (V6.motion ? OPEN_MS : 0);
    if (E.scroll) E.scroll.scrollTop = 0;
    fit();
    pics.forEach(p => tryStart(p.img));
    lines.forEach(ride);
  }
  function closed() {
    if (Z && Z.d.open) { stopZoom(); Z.d.close(); }
    stopAll();
    pics.forEach(p => { if (!p.img._done) reveal(p.img); });
  }

  /** checking aid: hold every resolve at ms milliseconds (null lets them go) */
  function freeze(ms) { frozen = ms === null || ms === undefined ? null : ms; }

  V6.page = { init, render, opened, closed, place, freeze, title: () => E.title };
})();
