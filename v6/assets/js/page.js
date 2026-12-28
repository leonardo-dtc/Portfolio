'use strict';
/* v6 · the pixel edition · page.js: the entry page.
   Owner: the page builder. Contract: v6/BUILD.md, "The entry page".

   The entry card is now a page: the same modal dialog (#card), the same routes
   (#topics/music:vivaldi-summer, #archive:genuvalens, #log/genuvalens, old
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
     the bar        Previous, Next, "3 of 25", Close; outside the scrolling part, so
                    it is always in reach (on a phone the page is the whole screen)
     the head       the icon, the topic chip, the title (h2), when and where, the lede
     the pictures   the first photo large on a stage, all of them in a row of thumbnails
                    under it (a thumbnail shows its photo on the stage); each photo in a
                    pixel frame, with its caption. No photos: the entry's icon, large, on
                    a plate in the topic's colours where the photo would go
     the text       the note, the paper's title, the description in sections (h3), at a
                    reading measure of about 64 characters; the facts beside it on wide
                    windows (a dl), after it on narrow ones
     tables         real tables with captions; a table wider than the page scrolls
                    sideways in its own region (focusable, labelled by its caption)
     links          his projects' own sites, in a new tab (rel noopener)
     references     numbered, as on his pages
     more           the other entries of the same topic, as rows (they open in place)
     sound credits  "This site" only, the last part of its page (BUILD.md, "Round four",
                    "Credits"): every source of the recorded sounds and the music, as
                    sound.js lists them (V6.sound.credits(), the CC BY ones first): the
                    title (a link to its page), who made it, the licence (a link), and
                    the note a CC BY one carries. Filled in, or added to, when a manifest
                    arrives with the page open ('sound:ready'); no sources, no section
     the foot       Previous and Next again, with the names of the entries they open

   Keys: Esc closes (main.js); Left and Right step through the list (not while a
   table that scrolls sideways has focus, and not with a modifier); Tab moves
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
   keeps the room. The plate behind an icon is the topic's colours with a floor, like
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
  const OPEN_MS = 100;                // the window's own open steps (v6.css open-frame) come first
  const THUMB_T = 36, THUMB_T_NARROW = 24; // thumbnail height in font pixels (a phone: smaller)
  const NARROW = '(max-width: 759px)';
  const CREDITS = { slug: 'this-site', h: 'Sound credits', line: 'I use sounds and music from these free collections and recordings.' };
  const isNarrow = () => !!(window.matchMedia && matchMedia(NARROW).matches);

  let dlg = null, hooks = null;
  const E = {};                       // the dialog's fixed parts
  let cur = null, list = [], wantTitle = false, holdUntil = 0, holdTimer = 0;
  let pics = [], io = null, bigSeen = null, layoutRaf = 0, frozen = null;
  const live = new Set();             // stop functions of resolves in progress

  /* ------------------------------------------------------------- helpers */
  function h(tag, cls, text) {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  const T = () => (V6.stage && V6.stage.T) || 2;
  const data = () => V6.data || { entries: [], topics: [], topic: () => null, byTopic: () => [] };
  const topicCols = key => (V6.PAL && V6.PAL.topic && V6.PAL.topic[key]) || ['#3a3c52', '#545665', '#a3a8be', '#d6dae6'];

  /** a link to another site: a new tab, rel noopener, and it says so to a screen reader */
  function outLink(href, text, cls) {
    const a = h('a', cls || 'pg-a');
    a.href = href; a.target = '_blank'; a.rel = 'noopener';
    a.appendChild(doc.createTextNode(text));
    a.appendChild(h('span', 'sr-only', ', opens in a new tab'));
    return a;
  }
  /** runs: 'text' | [ 'text', { b }, { a, t } ... ] (content.js) */
  function runs(parent, r) {
    if (r === null || r === undefined) return parent;
    if (typeof r === 'string') parent.appendChild(doc.createTextNode(r));
    else if (Array.isArray(r)) r.forEach(x => runs(parent, x));
    else if (r.b) parent.appendChild(h('b', null, r.b));
    else if (r.a) parent.appendChild(outLink(r.a, r.t));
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
    if (E.prev) E.prev.addEventListener('click', () => step(-1, false));
    if (E.next) E.next.addEventListener('click', () => step(1, false));
    if (E.prev2) E.prev2.addEventListener('click', () => step(-1, true));
    if (E.next2) E.next2.addEventListener('click', () => step(1, true));
    if (E.close) E.close.addEventListener('click', () => { if (hooks.close) hooks.close(); });
    dlg.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target;
      if (t && t.closest && t.closest('.pg-tbl[tabindex]')) return; // that table scrolls sideways itself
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
    const D = data(), e = D.entries[i];
    if (!e || !dlg) return;
    const same = cur === i;
    cur = i; list = (o.list || D.entries.map(x => x.i)).slice();
    const c = (V6.content && V6.content[e.slug]) || {};
    const tp = D.topic(e.d) || { name: e.d, line: '' };
    const col = topicCols(e.d);
    dlg.dataset.topic = e.d;
    dlg.style.setProperty('--tc', col[2]);
    dlg.style.setProperty('--tc-pale', col[3]);
    dlg.style.setProperty('--tc-mid', col[1]);
    dlg.style.setProperty('--tc-deep', col[0]);

    // the head
    E.icon.textContent = '';
    const u = iconURL(e.icon, 1);
    if (u) { const im = h('img', 'icon icon--card'); im.alt = ''; im.src = u; im.decoding = 'async'; E.icon.appendChild(im); }
    E.icon.hidden = !u;
    E.chip.textContent = tp.name;
    E.title.textContent = e.t;
    E.when.textContent = e.when + (c.where ? ' · ' + c.where : '');
    E.lede.textContent = '';
    if (c.lede) runs(E.lede, c.lede); else if (e.note) E.lede.textContent = e.note;
    E.lede.hidden = !E.lede.textContent;

    // the bar and the foot
    const k = list.indexOf(i), n = list.length;
    const pi = k > 0 ? list[k - 1] : null, ni = k >= 0 && k < n - 1 ? list[k + 1] : null;
    E.prev.disabled = pi === null; E.next.disabled = ni === null;
    E.count.textContent = n > 1 && k >= 0 ? (k + 1) + ' of ' + n : '';
    foot(E.prev2, pi); foot(E.next2, ni);

    if (same && !o.opening && E.body.childNodes.length) { wantTitle = false; return; } // the same entry again: keep the page as it is
    stopAll();
    E.body.textContent = '';
    pics = []; bigSeen = new Set();
    if (io) io.disconnect();
    io = window.IntersectionObserver ? new IntersectionObserver(seen, { root: E.scroll, threshold: 0.01 }) : null;

    E.body.appendChild(c.photos && c.photos.length ? photos(c.photos) : plate(e, col));
    E.body.appendChild(text(c));
    (c.tables || []).forEach(g => E.body.appendChild(tables(g)));
    if (c.links && c.links.length) E.body.appendChild(links(c.links));
    if (c.refs) E.body.appendChild(refs(c.refs));
    const more = others(e, tp);
    if (more) E.body.appendChild(more);
    soundCredits();

    E.scroll.scrollTop = 0;
    if (dlg.open) fit();
    pics.forEach(p => { if (io) io.observe(p.img); else p.img._seen = true; });
    if (!o.opening) { holdUntil = 0; pics.forEach(p => tryStart(p.img)); }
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
    if (t) t.textContent = e ? e.t : '';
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
      parts.forEach((q, j) => stage.appendChild(shot(q, 'big', { pairIndex: p.pair ? j : -1, again: bigSeen.has(k) })));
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
  function smallest(p) {
    if (!p.srcset) return p.src;
    const c = p.srcset.split(',').map(s => s.trim().split(/\s+/)).map(a => ({ u: a[0], w: parseInt(a[1], 10) || 1e9 }));
    c.sort((a, b) => a.w - b.w);
    return c.length ? c[0].u : p.src;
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
  /** no photos: the icon, large, on a plate in the topic's colours */
  function plate(e, col) {
    const sec = h('div', 'pg-plate pg-frame');
    sec.setAttribute('aria-hidden', 'true');
    sec.style.setProperty('--p0', col[0]); sec.style.setProperty('--p1', col[1]);
    sec.style.setProperty('--p2', col[2]); sec.style.setProperty('--p3', col[3]);
    const scene = h('div', 'pg-plate-in');
    const s = h('span', 'pg-shot pg-shot--icon');
    const img = h('img', 'pg-plate-icon');
    img.alt = ''; img.width = 18; img.height = 18; img.decoding = 'async';
    img.src = iconURL(e.icon, 1);
    s.appendChild(img);
    const shadow = h('span', 'pg-plate-shadow');
    scene.append(shadow, s);
    sec.appendChild(scene);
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
    pics.filter(p => p.slot === 'thumb').forEach(p => {
      const hh = (narrow ? THUMB_T_NARROW : THUMB_T) * t, W = Math.max(2 * t, Math.round(hh * p.w / p.h / t) * t);
      p.img.style.width = W + 'px'; p.img.style.height = hh + 'px';
    });
    pics.filter(p => p.slot === 'icon').forEach(p => {
      const k = (narrow ? 3 : 4) * t; // CSS px per icon pixel: whole font pixels
      p.img.style.width = p.img.style.height = (18 * k) + 'px';
    });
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
    layoutRaf = requestAnimationFrame(() => { layoutRaf = 0; if (dlg && dlg.open) fit(); });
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
    entries.forEach(en => { if (en.isIntersecting) { en.target._seen = true; tryStart(en.target); } });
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
  function stopAll() { Array.from(live).forEach(f => f()); clearTimeout(holdTimer); }

  /* ----------------------------------------------------------------- text */
  function text(c) {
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
      (s.p || []).forEach(b => sec.appendChild(block(b)));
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
  function block(b) {
    if (b && b.ul) {
      const ul = h('ul', 'pg-ul');
      b.ul.forEach(x => ul.appendChild(runs(h('li'), x)));
      return ul;
    }
    if (b && b.cv) {
      const ul = h('ul', 'pg-cv');
      b.cv.forEach(x => {
        const li = h('li');
        li.append(h('span', 'pg-cv-t', x.t), h('span', 'pg-cv-when', x.when));
        if (x.sub) li.appendChild(h('span', 'pg-cv-sub', x.sub));
        ul.appendChild(li);
      });
      return ul;
    }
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
      a.appendChild(h('span', 'pg-link-t', l.t));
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
      tx.append(h('span', 'row-title', x.t), h('span', 'row-when', x.when));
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
  /** "This site": the section at the end of its page. Called as the page is filled, and
      again as a manifest arrives: the rows already there keep their place (one may have
      the focus), the new ones go in where the list has them. */
  function soundCredits() {
    const e = cur === null ? null : data().entries[cur];
    if (!e || e.slug !== CREDITS.slug || !E.body || !E.body.childNodes.length) return;
    const L = creditList();
    if (!L.length) return;
    let sec = $('.pg-credits', E.body);
    if (!sec) {
      sec = h('section', 'pg-credits');
      const hd = h('h3', 'pg-h', CREDITS.h), ul = h('ul', 'pg-crs');
      hd.id = 'pg-credits-h';
      sec.setAttribute('aria-labelledby', 'pg-credits-h');
      ul.setAttribute('role', 'list');
      sec.append(hd, h('p', 'pg-p', CREDITS.line), ul);
      E.body.appendChild(sec);
    }
    const ul = $('.pg-crs', sec), idOf = c => String(c.id || c.url || c.title);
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
  }
  function closed() {
    stopAll();
    pics.forEach(p => { if (!p.img._done) reveal(p.img); });
  }

  /** checking aid: hold every resolve at ms milliseconds (null lets them go) */
  function freeze(ms) { frozen = ms === null || ms === undefined ? null : ms; }

  V6.page = { init, render, opened, closed, place, freeze, title: () => E.title };
})();
