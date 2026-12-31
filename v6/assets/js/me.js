'use strict';
/* v6 · the pixel edition · me.js: his own page, the easter egg's prize, and the
   lock on it. Owner: the egg builder; the lock: round ten.
   Contract: v6/BUILD.md, "The easter egg and his page".

   THE LOCK (round ten; Leonardo, 2026-12-30: "Make this information not public. It
   should be only accessible for me and people who care/would actually look, who want a
   look into me."). A static site cannot keep a secret by hiding it, so the words of this
   page are nowhere in what is published. They ship encrypted in me-text.js, and the key
   is made from the answers to three questions about the public pages.
     - The words and the answers are in v6/private/about-me.json, which git ignores.
       tools/v6-me-lock.mjs locks them into me-text.js; its --check opens them again and
       looks for any sentence of them in everything that is published. Nothing in here
       says what the page holds, so nothing in here may be added that does.
     - normal() brings an answer to one form: capitals, accents, spaces, punctuation and
       the words of the question itself are dropped, and what is left becomes a skeleton
       of consonants, so a slip in the spelling still opens it. meant() then looks for the
       words that were typed among all the words of the public pages, which is where the
       answers are: a consonant too many, too few, wrong, or swapped finds its word, and of
       several words the rarest name counts ("X in Massachusetts" is X). The three together, never
       one alone, go through PBKDF2 (SHA-256, the rounds and the salt in me-text.js) and
       unwrap the content key; that opens the words (AES-256-GCM). So a wrong set cannot
       be told apart by its parts, neither by us nor by anybody guessing.
     - The content key is remembered in this browser (localStorage, v6.me). "Lock it
       again" at the page's foot forgets it.
   What it is worth: it keeps the words from search engines, from scrapers and from
   everybody who only reads the source. Somebody who reads the public pages for ten
   minutes has the answers, as he wants it.

   V6.me = { open(), close(), isOpen(), title, words, lock, fetch(), light(key) }
     main.js opens and closes it with the route (state.me, the hash #me; see
     syncMe there). When the visitor closes it (Close, Esc through the dialog's
     cancel event, a click on the dimmed backdrop) this file calls
     V6.leave({ me: false }), so Back and Forward step through it like an entry
     page. Focus goes to its heading on open and back where it was on close.
     title is the short name main.js puts in document.title. words is null until
     the page has been unlocked in this visit. lock holds what the lock says and asks (for
     TEXT.md). fetch() gets me-text.js ahead of time (egg.js, on the third click).
     light(key) is a checking aid: it lights a part's things in the picture as
     pointing at the part in the list of sections does.

   THE PAGE: a <dialog id="me-page"> appended to the body, in the entry page's
   own frame and classes (v6.css .card, page.css .pg: the window, the bar with
   Close, the scrolling part, the type sizes, the facts in a well), with
   me.css for what is its own.
   Locked (.me--locked), a smaller window: the picture of the door, the heading, the
   questions with a field each, Unlock. After a wrong try each question says which page
   to look at (a link: what has been typed is still there on the way back).
   Unlocked, from top to bottom, which is also the reading order:
     the bar       "About me", Sections (narrow windows only) and Close, outside
                   the scrolling part
     the picture   a pixel picture of his room, drawn with the engine (below)
     the head      his portrait (resolving from big pixels, like a photo on an
                   entry page), his name (the heading), and the home's first line
     Sections      the way between the parts, as buttons: beside the text
                   and in view all the way down on wide windows; under the bar's
                   Sections button on narrow ones (Esc or a choice closes it).
                   A choice scrolls to the part and moves the focus to its
                   heading; the part being read is marked. Pointing at one
                   lights its things in the picture
     the text      his headings with his paragraphs, at the reading measure
     the foot      "Lock it again"
   Phones: the whole screen. Motion off: no film, no resolve, no open steps, a still
   picture, and Sections jumps instead of gliding. Print (me.css): the dialog never
   prints, so while the unlocked page is open its words stand in the record too
   (.record-me, taken out again when it closes) and print alone.

   THE DOOR: the hall outside his room, in the same boards and the same light as the
   picture inside, with him beside it. The lock's three pips light as the questions get an
   answer. A wrong set shakes it and he shrugs a '?'; the right one lights the pips one after
   another, the keyhole turns, the shackle springs up, the lock drops onto the mat, and the
   doors open on a lit room (FILM, below, about 1.4 s). Only then is the page there. Motion off:
   the page at once.

   THE PICTURE: one room, drawn into an offscreen V6.Surface in whole art
   pixels and V6.PAL colours, ink outlines, light from the upper left, dither
   instead of alpha, then copied to a canvas that CSS scales by a whole number
   of device pixels (image-rendering: pixelated). From the left: an oar on two
   pegs on the wall, a goalie stick leaning under it and running shoes, a
   microphone on its stand, a score on a music stand, him on a stool at a
   low table with a laptop and a bowl, a window on Groton's sky above the table,
   and a game controller on a floor cushion: things he does, all of them on the
   public pages or in his cabin. Which part lights which comes with the words.
   As the page opens he has the heart bubble of the egg's last click.
   He is V6.leo.pose in the visitor's look ('sit', blinking); never a
   V6.leo.make instance here, so the egg never finds him in the picture.
   Each part has at most one loop at a pixel-art rate: the snow in the window
   (8 steps a second), the laptop's screen (4), the steam (6), his sit frames (320 ms)
   and a blink every 3 to 5 s (100 ms shut, 100 ms half: leo.js's own timing).
     Sizes: the picture is 64 art px tall and 200 to 300 wide, each pixel two
     font pixels where the window allows (4 CSS px at the usual T of 2), less
     on phones (a 390 px phone shows it 202 art px wide at 5 device px a
     pixel). The props are drawn about two and a half times their size beside
     him, as the pond draws its laptop and lantern. The door is as tall and 100 to
     150 wide.
     References: a side view of furniture on a patterned wall and a plank
     floor, as in pixel game interiors (Stardew Valley's houses: wallpaper of
     small repeated dots, floor boards a few pixels deep with a dark seam);
     the rest follows BUILD.md, "Shared look", and the pond's own art (its
     stick, laptop and crate). Every grid here is drawn for this page.

   THE RESOLVE: his portrait steps from big pixels to sharp the first time the
   page opens in a visit, as an entry page's photos do (page.js): blocks of 16,
   8, 4 and 2 font pixels held 160, 80, 80 and 80 ms, each block the average of
   its pixels, then the photo. The room does the same behind the door, its blocks a pixel
   of the art each, so they stay in the palette. Motion off: both at once. */
(function () {
  const V6 = window.V6 = window.V6 || {};

  /* ============================================================ the lock's words */
  const TITLE = 'About me';
  const LOCK = {
    title: 'This page is locked',
    line: 'It’s about me, and I’ve kept it for people who’ve had a good look around. The answers to these three questions are on the other pages.',
    asks: [ // look: [before the link, the link, after it], once a try has gone wrong; go: where it leads
      { id: 'a', ask: 'Which a cappella group do I sing in?', look: ['It’s in the list under ', 'Music', '.'], go: '#topics/music' },
      { id: 'b', ask: 'Which lake was my crew’s grand final on?', look: ['It’s on the page about ', 'crew and cross country', '.'], go: '#log/crew-and-cross-country' },
      { id: 'c', ask: 'Which studio is making Daedalus?', look: ['It’s on the page about ', 'Daedalus', '.'], go: '#log/daedalus' }
    ],
    fine: 'Small spelling mistakes are fine. Once the page is open, this browser remembers it.',
    go: 'Unlock', busy: 'Checking',
    empty: 'There are three questions, and at least one of them is still blank.',
    wrong: 'That’s not it yet. At least one answer is off, but the lock can’t tell which one, so I’ve added where to look for each.',
    again: 'It’s still not it. At least one answer is off, so have another look at those pages.',
    right: 'That’s right. Come in.',
    old: 'This browser can’t check the answers here. The lock needs a secure (https) connection and a browser from the last few years.',
    lost: 'I couldn’t load the page behind the lock. Check your connection, then press Unlock again.',
    shut: 'This browser remembers that you’ve unlocked this page.', brief: 'This browser doesn’t save anything, so the page locks again when you leave the site.', relock: 'Lock it again'
  };

  /* ============================================================ the lock's works
     Plain functions of WebCrypto: tools/v6-me-lock.mjs runs them too, so what it checks
     is what the page does. */
  const crypt = () => (window.crypto && window.crypto.subtle) || null;
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const text64 = u => btoa(String.fromCharCode.apply(null, u));
  const wordsIn = t => String(t || '').normalize('NFKD').replace(/[\u0300-\u036f'\u2018\u2019`]/g, '').split(/[^A-Za-z0-9]+/).filter(Boolean);
  /** what somebody typed without the words of the question */
  function ownWords(text, ask) {
    const said = wordsIn(ask).map(w => w.toLowerCase()).concat('the', 'a', 'an'), all = wordsIn(text).map(w => w.toLowerCase()), own = all.filter(w => said.indexOf(w) < 0 && said.indexOf(w.replace(/s$/, '')) < 0);
    return own.length ? own : all;
  }
  /** an answer in the one form that counts, whatever way it was typed */
  const normal = (text, ask) => bones(ownWords(text, ask).join(''));
  function bones(word) {
    return word
      .replace(/ph/g, 'f').replace(/x/g, 'ks').replace(/z/g, 's').replace(/qu|[cq]/g, 'k')   // letters that sound alike
      .replace(/^[aeiouy]+/, '_').replace(/[aeiouywh]/g, '').replace(/([a-z])\1+/g, '$1');     // no vowels but the first, nothing doubled
  }
  /** every word of the public pages (data.js, content.js), once: { n: how often, up: how often with a capital, b: its bones } */
  let pages = null;
  function vocabulary() {
    if (pages) return pages;
    pages = new Map();
    const add = t => { for (const w of wordsIn(t)) { const k = w.toLowerCase(), v = pages.get(k) || { w: k, n: 0, up: 0, b: bones(k) }; v.n++; if (w !== k) v.up++; pages.set(k, v); } };
    const walk = o => { if (typeof o === 'string') add(o); else if (o && typeof o === 'object') Object.values(o).forEach(walk); };
    if (V6.data) { walk(V6.data.entries); walk(V6.data.topics); }
    walk(V6.content);
    return pages;
  }
  /** is b what a becomes with one letter more, less, other, or two neighbors swapped? 0 the same, 1 yes, 2 no */
  function slip(a, b) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > 1) return 2;
    let i = 0, j = 0;
    while (i < a.length && a[i] === b[i]) i++;
    while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    const p = a.slice(i, a.length - j), q = b.slice(i, b.length - j);
    return p.length < 2 && q.length < 2 || p.length === 2 && q === p[1] + p[0] ? 1 : 2;
  }
  /** how many letters have to change to make b of a */
  function far(a, b) {
    let row = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
      row = next;
    }
    return row[b.length];
  }
  /** the word of the pages that was meant by w, or null */
  function known(w) {
    const V = vocabulary(), b = bones(w);
    if (V.has(w)) return V.get(w);
    let best = null, bd = 1e9;
    for (const v of V.values()) {
      const s = v.b.length < 4 && v.b !== b ? 2 : slip(b, v.b);
      if (s > 1) continue;
      const d = s * 100 + far(w, v.w);                   // the same bones first, then the letters as they stand
      if (d < bd) { bd = d; best = v; }
    }
    return best;
  }
  /** the forms an answer may stand for, the likeliest first */
  function meant(text, ask) {
    const own = ownWords(text, ask), out = [], put = b => { if (b && out.indexOf(b) < 0) out.push(b); };
    const whole = known(own.join(''));                   // one name, also when it was typed in two parts
    if (whole) put(whole.b);
    else own.map(known).filter(Boolean).sort((a, b) => (b.up / b.n > 0.9) - (a.up / a.n > 0.9) || a.n - b.n || b.b.length - a.b.length).slice(0, 2).forEach(v => put(v.b));
    put(normal(text, ask));
    return out;
  }
  /** the content key, or null: answers = one text for each question, D = me-text.js */
  async function unwrap(answers, D) {
    const C = crypt(), forms = LOCK.asks.map((q, i) => meant(answers[i], q.ask));
    if (forms.some(f => !f.length)) return null;
    /* the likeliest three first, then with one of them read another way; five sets at most, each costs what a guess is meant to cost */
    let sets = [[]];
    for (const f of forms) sets = sets.flatMap(s => f.map((b, k) => s.concat([[b, k]])));
    sets = sets.sort((a, b) => a.reduce((n, x) => n + x[1], 0) - b.reduce((n, x) => n + x[1], 0)).slice(0, 5);
    for (const s of sets) {
      const base = await C.importKey('raw', new TextEncoder().encode(s.map(x => x[0]).join('|')), 'PBKDF2', false, ['deriveKey']);
      const k = await C.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(D.salt), iterations: D.rounds }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      for (const w of D.keys) {                          // one for every accepted set
        const u = bytes(w);
        try { return new Uint8Array(await C.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, k, u.subarray(12))); } catch (e) { /* not this one */ }
      }
    }
    return null;
  }
  /** what the content key opens: { words, lights } */
  async function read(key, D) {
    const C = crypt(), u = bytes(D.text), k = await C.importKey('raw', key, 'AES-GCM', false, ['decrypt']);
    return JSON.parse(new TextDecoder().decode(await C.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, k, u.subarray(12))));
  }

  /* Everything below runs in the page only: tools/v6-me-lock.mjs reads this file
     in a sandbox with no document, so nothing here may touch the DOM, the
     engine or the palette until open() is called. */
  const doc = typeof document !== 'undefined' ? document : null;
  const T = () => (V6.stage && V6.stage.T) || 2;
  const dpr = () => window.devicePixelRatio || 1;
  const snap = v => Math.round(v * dpr()) / dpr();
  const now = () => performance.now();
  const play = (name, o) => { try { if (V6.sound && V6.sound.play) V6.sound.play(name, o); } catch (e) { /* silent */ } };
  function h(tag, cls, text) {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }

  /* ----------------------------------------------------------- remembered */
  const KEY = 'v6.me';
  let words = null, lights = {};                         // once it is open, for the rest of the visit
  const kept = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
  const keep = v => { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch (e) { /* private window: it stays open as long as the page */ } };
  /** me-text.js, once: it is no use to anybody who never gets here, so it is not in index.html */
  let coming = null;
  function fetchText() {
    if (V6.meText) return Promise.resolve(V6.meText);
    if (!coming) coming = new Promise((ok, no) => {
      const s = h('script');
      s.src = 'assets/js/me-text.js';
      s.onload = () => (V6.meText ? ok(V6.meText) : no(new Error('me-text.js is empty')));
      s.onerror = () => { s.remove(); no(new Error('me-text.js did not load')); };
      doc.head.appendChild(s);
    }).catch(e => { coming = null; throw e; });
    return coming;
  }
  async function useKey(key) {
    const o = await read(key, await fetchText());
    words = o.words; lights = o.lights || {};
  }

  /* ============================================================ the window */
  let dlg = null, scroller = null, tocBtn = null;                                  // always
  let lockEl = null, lockHead = null, form = null, fields = [], go = null, msg = null;   // the lock
  let head = null, shot = null, img = null, cv = null, well = null, toc = null, cols = null, printed = null;   // the page
  let parts = [], partNow = -1, spyRaf = 0;
  let opener = null, closing = false, openedAt = 0, seenPortrait = false, seenRoom = false, resolving = null;
  let tries = 0, busy = false, turn = 0, film = 0;       // turn: a new one makes an answer still on its way too late

  function build() {
    if (dlg || !doc) return;
    dlg = h('dialog', 'card pg me');
    dlg.id = 'me-page';
    dlg.tabIndex = -1;
    const inner = h('div', 'card-in');

    // the bar: the page's name and Close, above the scrolling part as on an entry page
    const bar = h('div', 'pg-bar me-bar');
    bar.appendChild(h('span', 'me-bar-name', TITLE));
    tocBtn = h('button', 'btn me-toc-btn', 'Sections');
    tocBtn.type = 'button';
    tocBtn.hidden = true;
    tocBtn.setAttribute('aria-expanded', 'false');
    tocBtn.setAttribute('aria-controls', 'me-toc');
    tocBtn.addEventListener('click', () => { const on = !tocOpen(); setToc(on); if (on) { const b = parts[Math.max(0, partNow)].btn; b.focus({ preventScroll: true }); } });
    bar.appendChild(tocBtn);
    const close = h('button', 'btn card-close', 'Close');
    close.type = 'button';
    close.id = 'me-close';
    close.addEventListener('click', () => leave());
    bar.appendChild(close);

    scroller = h('div', 'pg-scroll me-scroll');
    scroller.addEventListener('scroll', () => { if (!spyRaf) spyRaf = requestAnimationFrame(spy); }, { passive: true });
    inner.append(bar, scroller);
    dlg.appendChild(inner);
    doc.body.appendChild(dlg);

    // Esc is the dialog's cancel event; closing it any other way is the same
    dlg.addEventListener('cancel', e => {
      e.preventDefault();
      if (tocOpen()) { setToc(false); tocBtn.focus({ preventScroll: true }); return; } // the list first, then the page
      leave();
    });
    // a click beside the open list closes it
    inner.addEventListener('pointerdown', e => { if (tocOpen() && !toc.contains(e.target) && !tocBtn.contains(e.target)) setToc(false); });
    dlg.addEventListener('close', () => { if (!closing && V6.state && V6.state.me) leave(); });
    // the dimmed backdrop (clicks there reach the dialog itself; .card-in fills it), if the press began there too: a text
    // marked in a field and let go outside the window closes nothing
    let from = null;
    dlg.addEventListener('pointerdown', e => { from = e.target; if (film) endFilm(); });
    dlg.addEventListener('click', e => { if (e.target === dlg && (from === dlg || from === null)) leave(); });
    // the lock's window is as high as what it says: keep it in the middle
    if (window.ResizeObserver) new ResizeObserver(() => { if (isOpen()) place(); }).observe(dlg);
    addEventListener('resize', () => { if (isOpen()) { setToc(false); place(); refit(false); doorFit(false); spy(); } });
    if (V6.on) {
      const again = () => { picKey = doorKey = ''; };
      V6.on('motion', () => { if (isOpen()) { if (!V6.motion) { finishResolve(); if (film) endFilm(); } again(); } });
      V6.on('sky', again);
      V6.on('look', again);
    }
  }

  /* ------------------------------------------------------------ the lock */
  function buildLock() {
    if (lockEl) return;
    lockEl = h('div', 'me-lock');
    const frame = h('div', 'me-door pg-frame pg-well');
    dcv = h('canvas', 'me-pic-cv');
    dcv.setAttribute('aria-hidden', 'true');
    dcv.width = 100; dcv.height = PH;
    frame.appendChild(dcv);
    lockHead = h('h2', 'card-title me-title', LOCK.title);
    lockHead.id = 'me-lock-title';
    lockHead.tabIndex = -1;
    form = h('form', 'me-form');
    form.noValidate = true;
    fields = LOCK.asks.map((q, i) => {
      const box = h('div', 'me-ask'), l = h('label', 'me-ask-q', q.ask), f = h('input', 'me-field'), hint = h('p', 'me-ask-hint');
      f.id = 'me-ask-' + q.id; l.htmlFor = f.id; hint.id = f.id + '-hint'; hint.hidden = true;
      Object.assign(f, { type: 'text', maxLength: 80, spellcheck: false, autocomplete: 'off' });
      for (const [k, v] of [['autocorrect', 'off'], ['autocapitalize', 'off'], ['enterkeyhint', i < LOCK.asks.length - 1 ? 'next' : 'go'], ['data-1p-ignore', ''], ['data-lpignore', 'true']]) f.setAttribute(k, v);
      const a = h('a', 'pg-a pg-a--w me-ask-a', q.look[1]);
      a.href = q.go;
      hint.append(q.look[0], a, q.look[2]);
      box.append(l, f, hint);
      form.appendChild(box);
      f._hint = hint;
      f.addEventListener('input', () => { doorKey = ''; });
      // Enter goes on to the next empty field; from the last one it tries the lock
      f.addEventListener('keydown', e => {
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault();
        if (!f.value.trim()) return;
        const next = fields.slice(i + 1).concat(fields.slice(0, i)).find(x => !x.value.trim());
        if (next) next.focus(); else tryIt();
      });
      return f;
    });
    go = h('button', 'btn btn--go me-go', LOCK.go);
    go.type = 'submit';
    msg = h('p', 'me-lock-msg');
    msg.setAttribute('role', 'status');
    const foot = h('div', 'me-lock-foot');
    foot.append(go, msg);
    form.appendChild(foot);
    form.addEventListener('submit', e => { e.preventDefault(); tryIt(); });
    const about = h('div', 'me-lock-about');
    about.append(frame, lockHead, h('p', 'pg-p me-lock-line', LOCK.line));
    lockEl.append(about, form);
    form.appendChild(h('p', 'pg-p me-lock-fine', LOCK.fine));
  }
  function say(t) { msg.textContent = t || ''; }           // never hidden: a live region that comes and goes is not read out
  function setBusy(on) {
    busy = on;
    go.textContent = on ? LOCK.busy : LOCK.go;
    go.setAttribute('aria-disabled', String(on));
  }

  async function tryIt() {
    if (busy || film) return;
    if (kept() && crypt()) {                              // open in this browser already, only it could not be loaded before
      setBusy(true);
      try { await useKey(bytesOf(kept())); } catch (e) { /* the questions, then */ }
      setBusy(false);
      if (words) { if (isOpen()) { say(LOCK.right); startFilm(); } return; }
    }
    const blank = fields.find(f => !f.value.trim());
    if (blank) { say(LOCK.empty); blank.focus(); play('ui.press'); return; }
    if (!crypt() || typeof TextEncoder === 'undefined') { say(LOCK.old); return; }
    const mine = ++turn, late = () => mine !== turn;
    setBusy(true); say('');
    doorAct('busy');
    let key = null, lost = false;
    try {
      const D = await fetchText();
      const t0 = now();
      key = await unwrap(fields.map(f => f.value), D);
      if (key) { await useKey(key); keep(text64(key)); }
      const left = V6.motion ? 420 - (now() - t0) : 0;                       // long enough to be seen looking
      if (left > 0) await new Promise(r => setTimeout(r, left));
    } catch (e) { lost = true; words = null; console.warn('me.js: ' + e.message); }
    setBusy(false);
    if (late() || !isOpen()) return;
    if (words) { say(LOCK.right); startFilm(); return; }
    doorAct(lost ? 'shut' : 'no');
    if (lost) { say(LOCK.lost); return; }
    play('ui.close');
    say(tries++ ? LOCK.again : LOCK.wrong);
    fields.forEach(f => { f._hint.hidden = false; f.setAttribute('aria-describedby', f._hint.id); });
    msg.scrollIntoView({ block: 'nearest' });
  }

  /** the lock's side of the window */
  function showLock() {
    buildLock();
    clearPage();
    dlg.classList.add('me--locked');
    dlg.classList.remove('me--wait', 'me--in');
    dlg.setAttribute('aria-labelledby', 'me-lock-title');
    tocBtn.hidden = true;
    say(''); setBusy(false);
    scroller.replaceChildren(lockEl);
    scroller.scrollTop = 0;
    doorAct('shut');
    if (!crypt()) say(LOCK.old);
    place();
  }

  /** lock it again: the browser forgets the key, and this visit the words */
  function relock() {
    keep(''); turn++;
    words = null; lights = {}; tries = 0; seenPortrait = seenRoom = false;
    if (fields.length) fields.forEach(f => { f.value = ''; f._hint.hidden = true; f.removeAttribute('aria-describedby'); });
    finishResolve(); picClose();
    showLock();
    doorOpen();
    pop();
    play('hut.door.close');
    lockHead.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------ the page */
  /** nothing of the page is left in the document while it is locked or closed for good */
  function clearPage() {
    if (!cols && !head) return;
    if (spyRaf) { cancelAnimationFrame(spyRaf); spyRaf = 0; }
    if (toc) toc.remove();
    if (scroller) scroller.replaceChildren();
    head = shot = img = cv = well = toc = cols = null;
    surf = null; parts = []; partNow = -1;
    unprint();
  }

  function buildPage() {
    if (cols) return;
    const out = [], W = words;

    // the picture, at the top
    well = h('div', 'me-pic pg-frame pg-well');
    cv = h('canvas', 'me-pic-cv');
    cv.setAttribute('aria-hidden', 'true');
    cv.width = 200; cv.height = PH;
    well.appendChild(cv);
    out.push(well);

    // the head: portrait, his name, the home's first line
    const hd = h('header', 'me-head');
    const frame = h('div', 'me-portrait pg-frame pg-well');
    shot = h('span', 'pg-shot me-shot');
    const P = W.portrait, pic = h('picture'), so = h('source');
    so.type = 'image/avif'; so.srcset = P.avif;
    img = h('img');
    img.alt = P.alt; img.width = P.w; img.height = P.h; img.decoding = 'async';
    img.addEventListener('load', () => startResolve());
    img.addEventListener('error', () => revealPortrait());
    img.src = P.src;
    pic.append(so, img);
    shot.appendChild(pic);
    frame.appendChild(shot);
    hd.appendChild(frame);
    head = h('h2', 'card-title me-title', W.name);
    head.id = 'me-title';
    head.tabIndex = -1;
    hd.appendChild(head);
    const line = V6.data && V6.data.person && V6.data.person.intro;
    if (line) hd.appendChild(h('p', 'pg-lede me-lede', line));
    out.push(hd);

    // the text at its measure; the way between its parts beside it (wide) or under the bar (narrow)
    cols = h('div', 'pg-cols me-cols');
    const desc = h('div', 'pg-desc');
    parts = [];
    const section = (key, title) => {
      const sec = h('section', 'pg-sec me-sec'), hh = h('h3', 'pg-h', title);
      hh.id = 'me-h-' + key;
      hh.tabIndex = -1;
      sec.setAttribute('aria-labelledby', hh.id);
      sec.appendChild(hh);
      desc.appendChild(sec);
      parts.push({ key, title, hh, btn: null });
      return sec;
    };
    W.sections.forEach(s => {
      const sec = section(s.key, s.h);
      (s.p || []).forEach(t => sec.appendChild(h('p', 'pg-p', t)));
      if (s.lists) {
        const box = h('div', 'me-lists');
        s.lists.forEach(l => {
          const one = h('div', 'me-list'), t = h('h4', 'me-list-h', l.h), ul = h('ul', 'pg-ul');
          t.id = 'me-l-' + l.key;
          ul.setAttribute('role', 'list');
          ul.setAttribute('aria-labelledby', t.id);
          l.items.forEach(it => ul.appendChild(h('li', null, it)));
          one.append(t, ul);
          box.appendChild(one);
        });
        sec.appendChild(box);
      }
      if (s.points) {
        const ul = h('ul', 'me-points');
        ul.setAttribute('role', 'list');
        s.points.forEach(p => {
          const li = h('li', 'me-point');
          li.append(h('b', 'me-point-h', p[0] + ':'), ' ' + p[1]);
          ul.appendChild(li);
        });
        sec.appendChild(ul);
      }
    });
    const dl = h('dl', 'me-facts pg-frame pg-well');
    W.facts.forEach(f => { const row = h('div', 'me-fact'); row.append(h('dt', null, f[0]), h('dd', null, f[1])); dl.appendChild(row); });
    section('facts', W.factsTitle).appendChild(dl);

    toc = h('nav', 'me-toc');
    toc.id = 'me-toc';
    toc.setAttribute('aria-label', 'Sections');
    const ol = h('ul', 'me-toc-list');
    ol.setAttribute('role', 'list');
    parts.forEach((p, i) => {
      const li = h('li'), b = p.btn = h('button', 'me-toc-b', p.title);
      b.type = 'button';
      b.addEventListener('click', () => goPart(i));
      b.addEventListener('pointerenter', () => setLit(p.key));
      b.addEventListener('pointerleave', () => { if (lit === p.key) setLit(null); });
      b.addEventListener('focus', () => { if (b.matches(':focus-visible')) setLit(p.key); });
      b.addEventListener('blur', () => { if (lit === p.key) setLit(null); });
      li.appendChild(b);
      ol.appendChild(li);
    });
    toc.appendChild(ol);
    toc.addEventListener('focusout', e => { if (tocOpen() && e.relatedTarget && !toc.contains(e.relatedTarget) && e.relatedTarget !== tocBtn) setToc(false); });
    cols.append(toc, desc);
    out.push(cols);

    // the foot: it can be locked again, on a computer that other people use
    const ft = h('footer', 'me-foot'), back = h('button', 'btn me-relock', LOCK.relock);
    back.type = 'button';
    back.addEventListener('click', () => relock());
    ft.append(h('p', 'me-foot-p', kept() ? LOCK.shut : LOCK.brief), back);
    out.push(ft);
    scroller.replaceChildren(...out);
  }

  /** the unlocked side of the window; from the lock it opens as a window of its own does */
  function showPage() {
    buildPage();
    dlg.classList.remove('me--locked', 'me--wait');
    dlg.setAttribute('aria-labelledby', 'me-title');
    tocBtn.hidden = false;
    // the portrait waits for its resolve (the first time in a visit, with motion on)
    if (V6.motion && !seenPortrait) img.classList.add('pg-wait');
    else revealPortrait();
    print();
  }
  /** what only an open window can do: seat it, fit the picture, start the resolves */
  function startPage() {
    openedAt = now();
    scroller.scrollTop = 0;
    place();
    partNow = -1;
    spy();
    picOpen();
    if (img.complete && img.naturalWidth) startResolve();
  }

  /* The dialog never prints (page.css and v6.css print the record), so the open page's words stand in the record too,
     where me.css prints them alone. They leave it with the window. */
  function print() {
    const rec = doc.getElementById('record');
    if (!rec || printed) return;
    const W = words, box = printed = h('section', 'record-me'), add = (tag, t, cls) => box.appendChild(h(tag, cls, t));
    add('h2', TITLE);
    W.sections.forEach(s => {
      add('h3', s.h);
      (s.p || []).forEach(t => add('p', t));
      (s.lists || []).forEach(l => { add('h4', l.h); const ul = add('ul', null, 'record-likes'); l.items.forEach(t => ul.appendChild(h('li', null, t))); });
      if (s.points) { const ul = add('ul', null, 'record-likes'); s.points.forEach(p => { const li = h('li'); li.append(h('b', null, p[0] + ':'), ' ' + p[1]); ul.appendChild(li); }); }
    });
    add('h3', W.factsTitle);
    const dl = add('dl', null, 'record-facts');
    W.facts.forEach(f => dl.append(h('dt', null, f[0]), h('dd', null, f[1])));
    rec.appendChild(box);
  }
  function unprint() { if (printed) { printed.remove(); printed = null; } }

  /* ----------------------------------------------------------- the sections */
  const tocOpen = () => !!(toc && toc.classList.contains('on'));
  function setToc(on) {
    if (!toc || on === tocOpen()) return;
    toc.classList.toggle('on', on);
    tocBtn.setAttribute('aria-expanded', String(on));
    if (!on) setLit(null);
    play(on ? 'ui.open' : 'ui.close');
  }
  /** a part's heading to the top of the scrolling part, with the focus on it */
  function goPart(i) {
    const p = parts[i];
    if (!p) return;
    setToc(false);
    const y = scroller.scrollTop + p.hh.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 8 * T();
    p.hh.focus({ preventScroll: true });
    scroller.scrollTo({ top: Math.round(y), behavior: V6.motion ? 'smooth' : 'auto' });
  }
  /** marks the part being read: the last heading above the upper third of the page, at the end the last one */
  function spy() {
    spyRaf = 0;
    if (!isOpen() || !parts.length) return;
    const top = scroller.getBoundingClientRect().top, line = top + scroller.clientHeight / 3;
    let k = 0;
    parts.forEach((p, i) => { if (p.hh.getBoundingClientRect().top <= line) k = i; });
    if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2) k = parts.length - 1;
    if (k === partNow) return;
    partNow = k;
    parts.forEach((p, i) => { if (i === k) p.btn.setAttribute('aria-current', 'true'); else p.btn.removeAttribute('aria-current'); });
  }

  /** the visitor closes it: the route closes it (main.js, syncMe), so Back works */
  function leave() {
    if (V6.leave && V6.state) V6.leave({ me: false });
    else close();
  }
  function isOpen() { return !!(dlg && dlg.open); }

  /** centre the window on whole device pixels (as main.js does for the entry page) */
  function place() {
    if (!isOpen()) return;
    const r = dlg.getBoundingClientRect(), vw = doc.documentElement.clientWidth || innerWidth, vh = innerHeight;
    dlg.style.left = snap(Math.max(0, (vw - r.width) / 2)) + 'px';
    dlg.style.top = snap(Math.max(0, (vh - r.height) / 2)) + 'px';
  }

  function pop() { dlg.classList.remove('pop'); void dlg.offsetWidth; dlg.classList.add('pop'); }

  function open() {
    build();
    if (!dlg || isOpen()) return;
    const a = doc.activeElement, key = kept(), mine = ++turn;
    opener = a && a !== doc.body && !dlg.contains(a) ? a : null;
    let wait = false;
    if (words) showPage();
    else if (key && crypt()) {                            // unlocked before, in this browser: the window first, then what is in it
      wait = true;
      clearPage();
      dlg.classList.remove('me--locked');
      dlg.classList.add('me--wait');
      dlg.setAttribute('aria-label', TITLE); dlg.removeAttribute('aria-labelledby');
      scroller.replaceChildren();
    } else showLock();
    try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); }
    pop();
    play('ui.open');
    place();
    if (words) { startPage(); head.focus({ preventScroll: true }); return; }
    fetchText().catch(() => {});                          // so that the first try does not wait for it
    if (!wait) { doorOpen(); lockHead.focus({ preventScroll: true }); return; }
    dlg.focus({ preventScroll: true });
    let bad = false;
    useKey(bytesOf(key)).catch(e => { bad = e && !/did not load/.test(e.message); }).then(() => {
      if (mine !== turn || !isOpen()) return;
      dlg.removeAttribute('aria-label');
      if (words) { showPage(); startPage(); head.focus({ preventScroll: true }); return; }
      if (bad) keep('');                                  // the words were locked anew since: ask again
      showLock(); doorOpen(); pop();
      if (!bad) say(LOCK.lost);
      lockHead.focus({ preventScroll: true });
    });
  }
  function bytesOf(s) { try { return bytes(s); } catch (e) { return new Uint8Array(0); } }

  function close() {
    if (!isOpen()) return;
    closing = true;
    turn++;
    if (film) { clearTimeout(film); film = 0; }
    if (tocOpen()) { toc.classList.remove('on'); tocBtn.setAttribute('aria-expanded', 'false'); }
    try { dlg.close(); } catch (e) { dlg.removeAttribute('open'); }
    closing = false;
    if (busy) setBusy(false);
    finishResolve();
    picClose(); doorClose();
    unprint();
    play('ui.close');
    const o = opener; opener = null;
    if (o && o.isConnected && !o.hidden && o.getClientRects().length) o.focus({ preventScroll: true });
    else if (o || (V6.ui && V6.ui.recentInput && V6.ui.recentInput())) {
      // what opened it has gone (he walked off with the egg's button), or it came with the
      // link: the HUD's current view, as an entry page does
      const b = doc.querySelector('.tab[aria-current="page"]') || doc.querySelector('.hud-name');
      if (b) b.focus({ preventScroll: true });
    }
  }

  /* ----------------------------------------------------------- the resolve */
  const STEPS = [16, 8, 4, 2], HOLD = [160, 80, 80, 80], OPEN_MS = 100;
  function revealPortrait() { if (img) img.classList.remove('pg-wait'); }
  function finishResolve() { if (resolving) resolving(); revealPortrait(); }
  function startResolve() {
    if (!isOpen() || resolving || !img || !img.classList.contains('pg-wait')) return;
    if (!V6.motion) { seenPortrait = true; revealPortrait(); return; }
    const wait = openedAt + OPEN_MS - now(); // after the window's own open steps
    if (wait > 0) { setTimeout(startResolve, wait + 5); return; }
    const r = img.getBoundingClientRect(), k = dpr(), t = T();
    const W = Math.round(r.width * k), H = Math.round(r.height * k);
    seenPortrait = true;
    if (W < 4 || H < 4) { revealPortrait(); return; }
    const c = h('canvas', 'pg-mosaic');
    c.width = W; c.height = H;
    c.setAttribute('aria-hidden', 'true');
    c.style.width = r.width + 'px'; c.style.height = r.height + 'px';
    shot.appendChild(c);
    const x = c.getContext('2d'), sm = doc.createElement('canvas'), sx = sm.getContext('2d');
    const draw = j => {
      // each block the average of its pixels (a photo), never coarser than half the picture
      const b = Math.max(1, Math.min(Math.round(STEPS[j] * t * k), Math.floor(Math.min(W, H) / 2)));
      const sw = Math.ceil(W / b), sh = Math.ceil(H / b);
      sm.width = sw; sm.height = sh;
      sx.imageSmoothingEnabled = true; sx.imageSmoothingQuality = 'high';
      sx.clearRect(0, 0, sw, sh);
      sx.drawImage(img, 0, 0, sw, sh);
      x.imageSmoothingEnabled = false;
      x.clearRect(0, 0, W, H);
      x.drawImage(sm, 0, 0, sw, sh, 0, 0, sw * b, sh * b);
      play('ui.resolve');
    };
    let j0 = 0, raf = 0;
    const t0 = now();
    const finish = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0; resolving = null;
      c.remove();
      revealPortrait();
    };
    const tick = n => {
      raf = 0;
      if (!c.isConnected || !V6.motion || !isOpen()) { finish(); return; }
      let e = n - t0, j = 0, acc = HOLD[0];
      while (j < STEPS.length && e >= acc) { j++; acc += HOLD[j] || 0; }
      if (j >= STEPS.length) { finish(); return; }
      if (j !== j0) { j0 = j; draw(j); }
      raf = requestAnimationFrame(tick);
    };
    try { draw(0); } catch (err) { finish(); return; }
    revealPortrait(); // the canvas covers it now
    resolving = finish;
    raf = requestAnimationFrame(tick);
  }

  /* ============================================================ the picture */
  const PH = 64, WMIN = 200, WMAX = 300, SPAN = 166;
  let surf = null, ctx = null, imgData = null, picKey = '', unFrame = null, fitRaf = 0;
  let lit = null, litAt = 0, t0pic = 0, blinkAt = 3.2;
  let ART = null, coarse = false;
  const WIN = {};

  /** does the part pointed at light this thing? (which lights what comes with the words) */
  const lights1 = k => !!lit && (lights[lit] || []).indexOf(k) >= 0;
  function setLit(k) {
    k = k || null;
    if (k === lit) return;
    lit = k; litAt = now(); picKey = '';
  }

  /** a sprite from rows, with the ink outline (V6.sprite) */
  const rowsOf = (rows, map) => V6.sprite(rows, map, { outline: V6.PAL.ink });

  function art() {
    if (ART) return ART;
    const P = V6.PAL, SL = P.slate, WD = P.wood, PL = P.plum, CL = P.cloth, FL = P.flame, TP = P.topic;
    const A = {};

    /* the oar on the wall: a white hatchet blade at the left, the shaft, the
       collar near the grip, the wooden grip and its end */
    const blade = [
      '.aaaaaaab......',
      'aabbbbbbbbbc...',
      'abbbbbbbbbbbccS',
      'bbbbbbbbbbbbccs',
      '.bbbbbbbbbccd..',
      '..dccccccdd....'
    ];
    const N = 64, oar = [];
    for (let r = 0; r < 6; r++) {
      let s = blade[r];
      for (let x = 15; x < N; x++) {
        let ch = '.';
        if (x >= 41 && x <= 43 && r >= 1 && r <= 4) ch = r <= 2 ? 'w' : 'W';                 // the collar
        else if (x >= 53 && (r === 2 || r === 3)) ch = x === N - 1 ? 'D' : (r === 2 ? 'G' : 'D'); // the grip
        else if (r === 2) ch = 'S';
        else if (r === 3) ch = 's';
        s += ch;
      }
      oar.push(s);
    }
    A.oar = rowsOf(oar, { a: SL[9], b: SL[8], c: SL[7], d: SL[6], S: SL[5], s: SL[3], w: SL[9], W: SL[7], G: WD[3], D: WD[2] });

    /* the goalie stick, a white composite, leaning: the taped knob, the shaft, the wider paddle,
       and the blade along the floor with its tape */
    const stick = [];
    for (let r = 0; r < 29; r++) {
      const x = 6 - Math.floor(r / 6), s = '..............'.split('');
      if (r < 3) { s[x] = 'x'; s[x + 1] = r === 0 ? 'x' : 'X'; }
      else if (r < 18) { s[x] = 'T'; s[x + 1] = 't'; }
      else { s[x] = 'T'; s[x + 1] = 't'; s[x + 2] = 'u'; }
      stick.push(s.join(''));
    }
    stick.push('..Ttu......xX.', '..xxxxxxxxxxX.', '...XXXXXXXXX..');
    A.stick = rowsOf(stick, { x: SL[5], X: SL[3], T: SL[9], t: SL[8], u: SL[6] });

    /* running shoes from the side, the near one hiding the other: the
       collar and tongue at the left, laces, a stripe, the white sole */
    A.shoes = rowsOf([
      '...RRr........',
      '..RKKRr.......',
      '..RRRRLRr.....',
      '.rRRRRRLRRr...',
      'RRr.wRRRRRRRr.',
      'RRRRRwRRRRRRRr',
      'SSSSSSSSSSSSSS',
      '.ssssssssssss.'
    ], { R: P.groton[3], r: P.groton[2], K: P.groton[0], L: SL[9], w: SL[9], S: SL[9], s: SL[7] });

    /* the microphone on its stand: the meshed head, the handle, the clip, the
       pole and a round weighted base */
    const mic = ['...aab...', '..aabbc..', '..abmbc..', '..bmbmc..', '..cbcbd..', '...ccd...', '...Kkk...', '...Kkk...', '....k....', '...qq....'];
    for (let r = 0; r < 22; r++) mic.push('....l....');
    mic.push('.PPPPPPP.', 'ppppppppp');
    A.mic = rowsOf(mic, { a: SL[8], b: SL[7], c: SL[6], d: SL[5], m: SL[4], K: SL[3], k: SL[1], q: SL[5], l: SL[4], P: SL[4], p: SL[2] });

    /* the music stand with the Summer score: the paper with its title and a
       staff of notes on the desk's ledge, the rod and three feet */
    A.stand = (function () {
      const W0 = 35, H0 = 36, s = new V6.Surface(W0, H0), c = V6.col;
      const ink = c(P.ink), pp = c(PL[7]), ps = c(PL[6]), ln = c(PL[5]);
      const m0 = c(SL[1]), m1 = c(SL[2]), m2 = c(SL[3]), m3 = c(SL[4]);
      s.r(0, 4, W0, 14, m1); s.vl(0, 4, 14, m2); s.hl(0, 4, W0, m2);      // the desk, its edges at the sides
      s.r(2, 0, 31, 18, pp); s.vl(32, 1, 17, ps); s.hl(3, 17, 30, ps);   // the paper, shaded right and below
      if (V6.font && V6.font.draw) V6.font.draw(s, 'SUMMER', 17, 2, ink, { size: 'small', align: 'center' });
      for (let k = 0; k < 4; k++) s.hl(4, 9 + k * 2, 27, ln);           // the staff
      const notes = [[6, 14], [10, 12], [14, 11], [18, 13], [22, 12], [26, 10]];
      notes.forEach(([x, y], i) => {
        s.r(x, y, 2, 2, ink);                                           // a head, its stem up
        const top = i >= 4 ? 7 : y - 4;                                 // the last two share a beam, clear of the title
        s.vl(x + 1, top, y - top, ink);
      });
      s.hl(23, 7, 5, ink);
      s.hl(0, 18, W0, m3); s.hl(0, 19, W0, m1);                         // the ledge
      for (let y = 20; y < 36; y++) { s.p(16, y, m3); s.p(17, y, m1); } // the rod, lit on its left
      // three feet: the rod's own foot and two legs splayed to the floor, light enough to read on the boards
      const f1 = c(SL[5]), f2 = c(SL[4]);
      for (let i = 0; i < 5; i++) { s.p(15 - i, 31 + i, f1); s.p(18 + i, 31 + i, f2); }
      return V6.outlined(s, P.ink);
    })();

    /* the stool he sits on: its top on his seat row (V6.leo.seat) */
    A.stool = rowsOf(['aaaaaaaaaaab', 'bbbbbbbbbbbc', '.cccccccccc.', '.ad......ad.', '.ad......ad.'], { a: WD[4], b: WD[3], c: WD[2], d: WD[1] });

    /* the low table */
    const table = ['a'.repeat(43) + 'b', 'b'.repeat(42) + 'cc', 'c'.repeat(44), 'd'.repeat(44)];
    for (let r = 0; r < 6; r++) table.push('..cd' + '.'.repeat(36) + 'cd..');
    A.table = rowsOf(table, { a: WD[4], b: WD[3], c: WD[2], d: WD[1] });

    /* the laptop, open and facing out; its 12 x 6 screen is drawn live */
    A.laptop = rowsOf([
      '.aaaaaaaaaaaaaA.',
      '.akkkkkkkkkkkkA.',
      '.akcccccccccckA.',
      '.akcccccccccckA.',
      '.akcccccccccckA.',
      '.akcccccccccckA.',
      '.akcccccccccckA.',
      '.akcccccccccckA.',
      '.akkkkkkkkkkkkA.',
      'bbbbbbbbbbbbbbbb',
      'bdbdbdbdbdbdbdbB',
      'BBBBBBBBBBBBBBBB'
    ], { a: SL[8], A: SL[6], k: SL[2], c: SL[1], b: SL[7], d: SL[5], B: SL[5] });

    /* the bowl, a blue band round it */
    A.bowl = rowsOf(['aaaaaaaaab', 'arRrrrrrrc', '.bbbbbbbc.', '.bBBBBBBc.', '..bbbbcc..', '...dddd...'],
      { a: SL[9], b: SL[8], c: SL[7], d: SL[6], r: WD[2], R: WD[4], B: TP.rink[2] });

    /* the floor cushion, and the controller on it */
    A.cushion = rowsOf(['..aaaaaaaaaaaaab..', '.abbbbbbbbbbbbbbc.', 'abbbbbbbdbbbbbbbcc', 'bbbbbbbbbbbbbbbccc', '.cccccccccccccccc.'],
      { a: CL[4], b: CL[3], c: CL[2], d: CL[1] });
    A.pad = rowsOf(['..aaaaaaaaa..', '.abKbbbbbbRb.', 'abKKKbbbbRbUc', 'abbKbbbbbbUbc', 'abbbbbccbbbbc', '.bbbc...cbbc.', '..cc.....cc..'],
      { a: SL[8], b: SL[7], c: SL[6], K: P.ink, R: FL[3], U: TP.rink[2] });
    ART = A;
    return A;
  }

  /** the window on Groton's sky, one per sky: the frame, the panes of sky, the
      snow on the ground and a pine, a cross of mullions (the snow falls live) */
  function windowSprite(sky) {
    if (WIN[sky]) return WIN[sky];
    const P = V6.PAL, WD = P.wood, K = P.sky[sky] || P.sky.night, c = V6.col;
    const W0 = 30, H0 = 24, s = new V6.Surface(W0, H0);
    const fr = [c(WD[4]), c(WD[3]), c(WD[2]), c(WD[1])];
    s.r(0, 0, W0, H0, fr[1]);
    s.hl(0, 0, W0, fr[0]); s.vl(0, 0, H0, fr[0]);                     // lit top and left
    s.hl(1, H0 - 1, W0 - 1, fr[3]); s.vl(W0 - 1, 1, H0 - 1, fr[3]);   // shade bottom and right
    const gx = 2, gy = 2, gw = 26, gh = 20;                           // the glass
    for (let y = 0; y < gh; y++) s.hl(gx, gy + y, gw, c(K.sky[Math.min(K.sky.length - 1, Math.floor(y * K.sky.length / (gh - 3)))]));
    s.hl(gx, gy + gh - 3, gw, c(K.snow[1])); s.r(gx, gy + gh - 2, gw, 2, c(K.snow[0]));
    [[6, 0, 1], [5, 1, 3], [6, 2, 1], [4, 3, 5], [5, 4, 3], [3, 5, 7], [4, 6, 5], [2, 7, 9]].forEach(([x, y, w]) => s.hl(gx + x, gy + gh - 11 + y, w, c(K.tree[2])));
    s.p(gx + 6, gy + gh - 3, c(K.tree[1]));
    if (sky === 'night') [[17, 2], [23, 4], [20, 7], [4, 3]].forEach(([x, y]) => s.p(gx + x, gy + y, c(P.slate[8])));
    s.r(gx + 12, gy, 2, gh, fr[1]); s.p(gx + 12, gy, fr[0]);          // the mullions
    s.r(gx, gy + 9, gw, 2, fr[1]); s.hl(gx, gy + 9, gw, fr[0]);
    const o = V6.outlined(s, P.ink);
    // the glass in the outlined sprite, and where its mullions cross
    o.glass = { x: gx + 1, y: gy + 1, w: gw, h: gh, mx: 12, my: 9 };
    return (WIN[sky] = o);
  }

  /** where everything goes for a width W (art px); the things are centred */
  function layout(W) {
    const O = Math.floor((W - SPAN) / 2), FY = 57;
    return {
      O, FY, WY: 49,                                  // things stand on row FY; the wall ends at WY
      oar: { x: O + 3, y: 8 }, pegs: [O + 24, O + 50],
      shoes: { x: O - 4, base: FY + 2 }, stick: { x: O + 9, base: FY },
      mic: { x: O + 27, base: FY }, stand: { x: O + 38, base: FY },
      leo: { x: O + 88, y: FY + 1 },                  // between his feet, on the floor
      table: { x: O + 97, base: FY + 1 },
      laptop: { x: O + 102 }, bowl: { x: O + 123 },
      win: { x: O + 100, y: 3 },
      cushion: { x: O + 145, base: FY + 2 }, pad: { x: O + 148 }
    };
  }

  /** fit a canvas to its well: a whole number of device pixels a pixel, two font pixels
      when there is room, the width filling the well. A new surface when its width changed, or null */
  function fitCanvas(c, was, min, max) {
    const box = c.parentNode, cs = getComputedStyle(box);
    const inner = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const k = dpr(), avail = Math.floor(inner * k);
    if (avail < 40) return null;
    const per = Math.max(1, Math.min(Math.round(2 * T() * k), Math.floor(avail / min)));
    const W = Math.max(min, Math.min(max, Math.floor(avail / per)));
    let out = null;
    if (!was || W !== was.W || c.width !== W) {
      c.width = W; c.height = PH;
      const x = c.getContext('2d', { alpha: false }), d = x.createImageData(W, PH);
      out = { surf: new V6.Surface(W, PH, d.data.buffer), ctx: x, data: d };
    }
    c.style.width = (W * per / k) + 'px';
    c.style.height = (PH * per / k) + 'px';
    c.style.marginLeft = (Math.max(0, Math.floor((avail - W * per) / 2)) / k) + 'px';
    return out;
  }
  function refit(sync) {
    if (!well || !cv || !isOpen()) return;
    const run = () => {
      fitRaf = 0;
      if (!cv) return;
      const f = fitCanvas(cv, surf, WMIN, WMAX);
      if (f) { surf = f.surf; ctx = f.ctx; imgData = f.data; }
      picKey = '';
      drawPic();
    };
    if (sync) { if (fitRaf) cancelAnimationFrame(fitRaf); run(); }
    else if (!fitRaf) fitRaf = requestAnimationFrame(run);
  }

  function picOpen() {
    t0pic = now(); blinkAt = 3.2; picKey = '';
    coarse = V6.motion && !seenRoom; seenRoom = true;
    refit(true);
    if (!unFrame && V6.afterFrame) unFrame = V6.afterFrame(() => drawPic());
  }
  function picClose() {
    if (unFrame) { unFrame(); unFrame = null; }
    setLit(null);
  }

  /** the pixel-art clocks (seconds since the page opened; frozen with motion off) */
  function clocks(t) {
    const m = V6.motion;
    let eye = '';
    if (m) {
      if (t >= blinkAt + 0.2) blinkAt = t + 3 + (Math.floor(t * 7) % 5) * 0.5;
      if (t >= blinkAt) eye = t < blinkAt + 0.1 ? 'c' : 'h';
    }
    return {
      snow: m ? Math.floor(t * 8) : 0, show: m ? Math.floor(t * 4) : 6, steam: m ? Math.floor(t * 6) : 2,
      leoF: m ? Math.floor(t * 1000 / 320) % 4 : 0, eye
    };
  }

  /** his bubble: the egg's heart as the page opens, dots while a part that is him
      saying hello is pointed at; ages for V6.hot.bubble, which keeps the
      dots counting while it holds */
  function bubbleNow(n) {
    if (lights1('hello')) {
      const e = (n - litAt) / 1000;
      return { kind: 'dots', age: V6.motion ? (e < 0.18 ? e : 0.18 + ((e - 0.18) % 0.84)) : 0.5 };
    }
    const e = (n - t0pic) / 1000 - 0.15;
    return V6.motion && e >= 0 && e < 1.3 ? { kind: 'heart', age: e } : null;
  }

  function drawPic() {
    if (!surf || !isOpen() || !V6.PAL || !V6.Surface) return;
    const n = now(), t = (n - t0pic) / 1000, c = clocks(t), b = bubbleNow(n);
    const j = coarse ? stepNow(n - t0pic - OPEN_MS) : STEPS.length;
    if (j >= STEPS.length) coarse = false;
    const key = [j, c.snow, c.show, c.steam, c.leoF, c.eye, lit, V6.sky, V6.leo && V6.leo.code, b ? b.kind + Math.floor(b.age / 0.06) : '-'].join('|');
    if (key === picKey) return;
    picKey = key;
    try { paint(surf, c, b); if (j < STEPS.length) blocks(surf, STEPS[j]); } catch (e) { console.error(e); return; }
    ctx.putImageData(imgData, 0, 0);
  }

  /** which step of the resolve it is, e ms into it */
  function stepNow(e) { let j = 0, acc = HOLD[0]; while (j < STEPS.length && e >= acc) { j++; acc += HOLD[j] || 0; } return j; }
  /** the picture in blocks of b px, each the colour of its middle pixel: big pixels, all of them the palette's */
  function blocks(g, b) {
    for (let y = 0; y < g.H; y += b) for (let x = 0; x < g.W; x += b) g.r(x, y, b, b, g.get(Math.min(g.W - 1, x + (b >> 1)), Math.min(g.H - 1, y + (b >> 1))));
  }

  /** the wall and the floor of the room and of the hall in front of it, the wall ending at row WY */
  function room(g, W, WY) {
    const P = V6.PAL, WD = P.wood, PL = P.plum, col = V6.col;
    /* the wall: plum with a small repeated dot, and a baseboard */
    g.r(0, 0, W, WY, PL[2]);
    const dot = col(PL[3]);
    for (let y = 3; y < WY - 4; y += 6) for (let x = ((y / 6) | 0) & 1 ? 3 : 0; x < W; x += 6) g.p(x, y, dot);
    g.hl(0, WY - 3, W, WD[3]); g.r(0, WY - 2, W, 2, WD[2]); g.hl(0, WY - 1, W, WD[1]);

    /* the floor: boards 3 px deep with a dark seam, their joints staggered, a little grain */
    g.r(0, WY, W, PH - WY, WD[1]);
    for (let y = WY; y < PH; y += 3) {
      g.hl(0, y, W, WD[0]);
      const off = (((y - WY) / 3) * 17) % 23;
      for (let x = off; x < W; x += 23) g.p(x, y + 1, WD[0]);
    }
    const grain = col(WD[2]);
    for (let y = WY + 2; y < PH; y += 3) for (let x = (y * 5) % 11; x < W; x += 11) g.p(x, y, grain);
  }

  function paint(g, c, bub) {
    const P = V6.PAL, A = art(), L = layout(g.W), W = g.W, col = V6.col;
    const SL = P.slate, WD = P.wood, ink = col(P.ink), t = 0;

    room(g, W, L.WY);

    /* the window, its snow and its sill */
    const win = windowSprite(V6.sky), gl = win.glass, fx = L.win.x + gl.x, fy = L.win.y + gl.y, fl = col(SL[9]);
    if (lights1('win')) { g.r(L.win.x - 1, L.win.y - 1, win.W + 2, win.H + 2, col(P.flame[4])); }
    g.blit(win, L.win.x, L.win.y);
    for (let i = 0; i < 9; i++) {
      const x = Math.floor(V6.hash(i, 3, 7) * gl.w), sp = 0.4 + V6.hash(i, 5, 1) * 0.6;
      const y = Math.floor(V6.hash(i, 9, 2) * gl.h + c.snow * sp) % (gl.h - 3);
      if (x === gl.mx || x === gl.mx + 1 || y === gl.my || y === gl.my + 1) continue;
      g.p(fx + x, fy + y, fl);
    }
    const sx = L.win.x - 2, sy = L.win.y + win.H - 1;
    g.r(sx, sy, win.W + 4, 4, ink);
    g.hl(sx + 1, sy + 1, win.W + 2, WD[4]); g.hl(sx + 1, sy + 2, win.W + 2, WD[2]);

    /* the oar on its pegs */
    L.pegs.forEach(x => { g.r(x - 1, L.oar.y + 6, 4, 3, ink); g.r(x, L.oar.y + 6, 2, 2, WD[3]); g.p(x + 1, L.oar.y + 7, WD[1]); });
    lightRing(g, 'oar', A.oar, L.oar.x, L.oar.y, t);
    g.blit(A.oar, L.oar.x, L.oar.y);

    /* shadows on the floor, under what stands on it */
    const shade = (x, w, y) => { g.dither(x + 1, y, w - 2, 1, WD[0], 0.75); g.dither(x, y + 1, w, 1, WD[0], 0.4); };
    shade(L.stick.x, 12, L.stick.base);
    shade(L.mic.x + 1, 9, L.mic.base);
    shade(L.stand.x + 7, 24, L.stand.base);
    shade(L.leo.x - 12, 14, L.leo.y);
    shade(L.table.x, A.table.W, L.table.base);
    shade(L.shoes.x, A.shoes.W, L.shoes.base);
    shade(L.cushion.x, A.cushion.W, L.cushion.base);

    /* a thing standing on a row: its ring while its part is lit, then it */
    const stand = (k, s, x, base) => { const y = base - s.H; lightRing(g, k, s, x, y, t); g.blit(s, x, y); return y; };
    stand('stick', A.stick, L.stick.x, L.stick.base);
    stand('mic', A.mic, L.mic.x, L.mic.base);
    stand('stand', A.stand, L.stand.x, L.stand.base);
    stand('shoes', A.shoes, L.shoes.x, L.shoes.base);

    /* the table, the laptop and its screen, the bowl and its steam */
    const ty = stand('table', A.table, L.table.x, L.table.base);
    const ly = stand('laptop', A.laptop, L.laptop.x, ty + 2);
    show(g, L.laptop.x + 4, ly + 3, c.show);
    const by = stand('bowl', A.bowl, L.bowl.x, ty + 2);
    steam(g, L.bowl.x + 3, by - 1, c.steam);

    /* him on his stool, at the laptop (or blinking) */
    const seat = (V6.leo && V6.leo.seat) || { y: -6, x0: -10, x1: 1 };
    g.blit(A.stool, L.leo.x + seat.x0 - 1, L.leo.y + seat.y - 1);
    let hd = null;
    if (V6.leo && V6.leo.pose) {
      const s = V6.leo.pose(g, L.leo.x, L.leo.y, { outfit: 'base', action: 'sit', frame: c.leoF, facing: 1, look: c.eye || 'L222' });
      const m = s && s.meta && s.meta.head;
      hd = { x: L.leo.x + (m ? m[0] + 1 : 0), y: L.leo.y + (m ? m[1] : -34) - 1 };
    }

    /* the cushion and the controller */
    const cy = stand('cushion', A.cushion, L.cushion.x, L.cushion.base);
    stand('pad', A.pad, L.pad.x, cy + 3);

    if (bub && hd && V6.hot && V6.hot.bubble) V6.hot.bubble(g, bub.kind, hd.x, hd.y, bub.age);
  }

  /** the spark ring round a thing while its part is pointed at, drawn before it */
  function lightRing(g, k, s, x, y, t) {
    if (!lights1(k) || !V6.hot || !V6.hot.ring) return;
    V6.hot.ring(g, s, x + s.ax, y + s.ay, t, { ink: false }); // ring() places by the anchor; the things are blitted by their corner
  }

  /** the picture on the laptop's 12 x 6 screen: a sky with the sun, a field,
      someone walking across, a step a frame */
  function show(g, x, y, f) {
    const P = V6.PAL, TP = P.topic;
    g.r(x, y, 12, 2, TP.rink[2]); g.hl(x, y + 2, 12, TP.rink[3]);
    g.r(x + 9, y, 2, 2, P.flame[4]);
    g.hl(x, y + 3, 12, TP.build[2]); g.r(x, y + 4, 12, 2, TP.build[1]);
    const px = x + (f % 16) - 2;
    g.push(0, 0, [x, y, 12, 6]);
    g.p(px, y + 1, P.flame[4]); g.p(px, y + 2, P.groton[2]); g.p(px, y + 3, P.ink);
    g.p(px + (f & 1 ? 1 : -1), y + 3, P.ink);
    g.pop();
  }

  /** steam off the bowl: three wisps, each rising a pixel a step and thinning */
  function steam(g, x, y, f) {
    const P = V6.PAL, c1 = V6.col(P.slate[7]), c2 = V6.col(P.slate[6]);
    for (let i = 0; i < 3; i++) {
      const ph = (f + i * 2) % 6, wx = x + i * 2 + ((ph >> 1) & 1), wy = y - ph;
      if (ph < 5) g.p(wx, wy, ph < 3 ? c1 : c2);
      if (ph < 3) g.p(wx, wy - 1, c2);
    }
  }

  /* ============================================================ the door */
  const DMIN = 100, DMAX = 150;
  /** the opening, in seconds from the right answer */
  const FILM = { pips: [0, 0.09, 0.18], turn: [0.32, 0.38], up: 0.46, fall: 0.66, drop: [2, 6, 12, 19], doors: [0.92, 1, 1.08, 1.16], end: 1.42 };
  const LEAF = [23, 17, 10, 4];                          // a door's width as it swings in
  let dcv = null, dsurf = null, dctx = null, ddata = null, doorKey = '', doorUn = null, dfitRaf = 0, dpool = null, dlast = 0, dback = null;
  let door = { mode: 'shut', at: 0 }, dt0 = 0, dblink = 3.2, heard = 0;

  function doorAct(mode) { door = { mode, at: now() }; doorKey = ''; heard = 0; }
  function doorOpen() {
    dt0 = now(); dblink = 3.2; doorKey = '';
    doorFit(true);
    if (!doorUn && V6.afterFrame) doorUn = V6.afterFrame(() => drawDoor());
  }
  function doorClose() {
    if (doorUn) { doorUn(); doorUn = null; }
    if (dfitRaf) { cancelAnimationFrame(dfitRaf); dfitRaf = 0; }
    if (dpool) dpool.clear();
  }
  function doorFit(sync) {
    if (!dcv || !dlg || !dlg.classList.contains('me--locked') || !isOpen()) return;
    const run = () => { dfitRaf = 0; const f = fitCanvas(dcv, dsurf, DMIN, DMAX); if (f) { dsurf = f.surf; dctx = f.ctx; ddata = f.data; dback = null; } doorKey = ''; drawDoor(); };
    if (sync) { if (dfitRaf) cancelAnimationFrame(dfitRaf); run(); }
    else if (!dfitRaf) dfitRaf = requestAnimationFrame(run);
  }

  /** the right answers: the lock, the doors, and then the page */
  function startFilm() {
    keepFocus();
    if (!V6.motion) { endFilm(); return; }
    doorAct('open');
    film = setTimeout(endFilm, FILM.end * 1000);
  }
  /** the button that had the focus goes with the lock, so the window holds it meanwhile */
  function keepFocus() { if (lockEl && lockEl.contains(doc.activeElement)) dlg.focus({ preventScroll: true }); }
  function endFilm() {
    if (film) clearTimeout(film);
    film = 0;
    if (!isOpen() || !words) return;
    doorClose();
    showPage();
    if (V6.motion) dlg.classList.add('me--in');
    pop();
    startPage();
    play('ui.open');
    head.focus({ preventScroll: true });
  }

  function dart() {
    if (dart.a) return dart.a;
    const P = V6.PAL, SL = P.slate, G = P.groton, WD = P.wood, FL = P.flame, B = P.topic.build, A = {};
    /* the shackle, and the lock's body in Groton Red with three pips and a keyhole (both drawn live) */
    A.shackle = rowsOf(['..aaaab..', '.aabbbbc.', 'aab...bbc', 'ab.....bc', 'ab.....bc', 'ab.....bc', 'ab.....bc', 'ab.....bc'], { a: SL[9], b: SL[7], c: SL[5] });
    A.body = rowsOf([
      '.hhhhhhhhhhhhh.',
      'hrrrrrrrrrrrrrd',
      'hrrrrrrrrrrrrrd',
      'hrrrrrrrrrrrrrd',
      'hrrrrrrrrrrrrrd',
      'hrrrrrrrrrrrrrd',
      'hrrrrrrrrrrrrrd',
      'hrrrrrrrrrrrrrd',
      'hrrrrrrrrrrrrrd',
      'hrrrrrrrrrrrrrd',
      'hrrrrrrrrrrrrrd',
      '.ddddddddddddd.'
    ], { h: G[4], r: G[2], d: G[1] });
    /* a small lamp on the wall, and a pine in a pot */
    A.lamp = rowsOf(['...kk...', '..kkkk..', '.kkkkkk.', '.yYYYYy.', '.yYWWYy.', '.yYWWYy.', '.yYYYYy.', '..kkkk..', '...kk...'], { k: SL[3], y: FL[3], Y: FL[4], W: FL[5] });
    A.pine = rowsOf(['......a......', '.....aab.....', '....aabbb....', '.....abb.....', '...aabbbbb...', '..aabbbbbbc..', '....abbbb....', '..aabbbbbbc..', '.aabbbbbbbbc.', 'aabbbbbbbbbcc', '.....www.....', '...pPPPPPq...', '...pPPPPPq...', '....PPPPq....', '....PPPPq....'], { a: B[2], b: B[1], c: B[0], w: WD[1], p: FL[3], P: FL[2], q: FL[1] });
    return (dart.a = A);
  }

  /** everything that never moves: the hall, the door's frame, the lamp and its light, the mat */
  function hall(W) {
    if (dback && dback.W === W) return dback;
    const P = V6.PAL, WD = P.wood, PL = P.plum, FL = P.flame, G = P.groton, A = dart(), cx = W >> 1, ink = P.ink;
    return (dback = V6.make(W, PH, g => {
      room(g, W, 49);
      /* the lamp's light on the wall, thinning out from it */
      const lx = cx + 39, ly = 15, lit1 = V6.col(PL[3]), lit2 = V6.col(PL[4]);
      for (let y = 0; y < 46; y++) for (let x = cx + 27; x < W; x++) {
        const d = Math.hypot(x - lx, (y - ly) * 1.1), b = V6.bay(x, y);
        if (d < 24 && b < 1 - d / 24) g.p(x, y, d < 13 && b < 0.75 - d / 18 ? lit2 : lit1);
      }
      g.blit(A.lamp, lx - 5, ly - 6);
      /* the frame: a lintel and two jambs, ink around them */
      g.r(cx - 28, 2, 56, 50, ink);
      g.r(cx - 27, 3, 54, 48, WD[3]);
      g.hl(cx - 27, 3, 54, WD[4]); g.vl(cx - 27, 3, 48, WD[4]); g.vl(cx + 26, 4, 47, WD[1]); g.hl(cx - 24, 6, 48, WD[1]);
      g.r(cx - 24, 7, 48, 44, ink);
      /* the mat, in front of it */
      g.r(cx - 20, 54, 40, 6, ink); g.r(cx - 19, 55, 38, 4, G[1]); g.hl(cx - 19, 55, 38, G[2]);
      for (let x = cx - 17; x < cx + 17; x += 4) g.r(x, 56, 2, 2, G[3]);
    }));
  }
  /** one door, w px of it left to see, hung on the left or on the right */
  function leaf(g, x, w, right) {
    const P = V6.PAL, WD = P.wood, SL = P.slate, ink = P.ink, y = 8, hh = 42, far = w < 23, x0 = right ? x + 23 - w : x;
    g.r(x0, y, w, hh, far ? WD[1] : WD[2]);
    const step = Math.max(2, Math.round(w / 3));
    for (let i = 0; i < w; i += step) { g.vl(x0 + i, y, hh, far ? WD[2] : WD[3]); if (i) g.vl(x0 + i - 1, y, hh, WD[0]); }
    if (!far) for (let k = 0; k < 9; k++) g.hl(x0 + 1 + Math.floor(V6.hash(k, right ? 4 : 2, 7) * 16), y + 3 + Math.floor(V6.hash(k, 9, right ? 5 : 3) * 36), 3 + (k % 3), WD[1]);
    for (const s of [y + 5, y + 32]) {                    // two iron straps from the hinges
      const n = Math.max(2, Math.round(w * 0.74)), sx = right ? x0 + w - n : x0;
      g.r(sx, s, n, 4, ink); g.r(right ? sx + 1 : sx, s + 1, n - 1, 2, SL[4]); g.hl(right ? sx + 1 : sx, s + 1, n - 1, SL[5]);
      if (!far) for (let i = 3; i < n - 2; i += 5) g.p(right ? sx + n - 1 - i : sx + i, s + 1, SL[8]);
    }
    if (far) g.vl(right ? x0 - 1 : x0 + w, y, hh, ink);
  }

  /** the clocks of the door's picture, a number for each thing that changes */
  function doorNow() {
    const n = now(), t = (n - dt0) / 1000, m = V6.motion, a = (n - door.at) / 1000, k = door.mode;
    let eye = '';
    if (m) {
      if (t >= dblink + 0.2) dblink = t + 3 + (Math.floor(t * 7) % 5) * 0.5;
      if (t >= dblink) eye = t < dblink + 0.1 ? 'c' : 'h';
    }
    const s = { him: m ? Math.floor(t * 1000 / 180) % 6 : 0, eye, pips: 0, dx: 0, turned: 0, up: 0, drop: 0, leaf: 0, bub: null, a };
    fields.forEach((f, i) => { if (f.value.trim()) s.pips |= 1 << i; });
    s.at = fields.some(f => f === doc.activeElement);
    if (k === 'busy') { s.pips = m ? 1 << (Math.floor(a / 0.11) % 3) : 7; s.bub = { kind: 'dots', age: m ? (a < 0.18 ? a : 0.18 + ((a - 0.18) % 0.84)) : 0.5 }; }
    if (k === 'no') { if (m) s.dx = [2, -2, 2, -1, 1, 0][Math.min(5, Math.floor(a / 0.06))]; if (a < (m ? 1.29 : 2.5)) s.bub = { kind: '?', age: m ? a : 0.5 }; }
    if (k === 'open') {
      const F = FILM, count = l => l.reduce((v, x) => v + (a >= x ? 1 : 0), 0);
      s.pips = (1 << count(F.pips)) - 1; s.turned = count(F.turn); s.up = a >= F.up ? 3 : 0;
      const f = Math.floor((a - F.fall) / 0.05); s.drop = f < 0 ? 0 : F.drop[Math.min(F.drop.length - 1, f)];
      s.leaf = count(F.doors.slice(0, 3)); s.lit = count(F.doors);
      if (a >= F.up) s.bub = { kind: 'heart', age: Math.min(a - F.up, 1) };
    }
    return s;
  }
  /** what is heard in the film, each once, when its picture comes */
  const HEAR = [[0, 'ui.toggle'], [0.09, 'ui.toggle'], [0.18, 'ui.toggle'], [0.32, 'case.open'], [0.46, 'egg.5'], [0.84, 'ui.press'], [0.9, 'hut.door.open']];

  function drawDoor() {
    if (!dsurf || !isOpen() || !V6.PAL) return;
    const s = doorNow(), n = now(), dt = Math.min(0.1, (n - dlast) / 1000);
    dlast = n;
    if (door.mode === 'open') while (heard < HEAR.length && s.a >= HEAR[heard][0]) {
      play(HEAR[heard][1]);
      if (HEAR[heard][1] === 'egg.5' && V6.hot && V6.hot.makePool) {
        dpool = dpool || V6.hot.makePool(16);
        [[-12, -4], [11, -6], [-9, 9], [12, 6]].forEach(([x, y]) => V6.hot.burst((dsurf.W >> 1) + x, 28 + y, { kind: 'sparkle', pool: dpool }));
      }
      heard++;
    }
    const sparks = dpool && dpool.count;
    const key = [s.him, s.eye, s.pips, s.dx, s.turned, s.up, s.drop, s.leaf, s.lit, s.at, V6.leo && V6.leo.code, s.bub ? s.bub.kind + Math.floor(s.bub.age / 0.06) : '-'].join('|');
    if (key === doorKey && !sparks) return;
    doorKey = key;
    try {
      paintDoor(dsurf, s);
      if (sparks) { dpool.update(dt); dpool.draw(dsurf); }
    } catch (e) { console.error(e); return; }
    dctx.putImageData(ddata, 0, 0);
  }

  function paintDoor(g, s) {
    const P = V6.PAL, SL = P.slate, FL = P.flame, WD = P.wood, A = dart(), W = g.W, cx = W >> 1, ink = P.ink;
    g.blit(hall(W), 0, 0);
    /* behind the doors: a lit room with a window in it, and its light on the floor and the mat */
    if (s.leaf) {
      g.r(cx - 23, 8, 46, 42, FL[4]);
      g.dither(cx - 23, 8, 46, 6, FL[3], 0.5); g.dither(cx - 23, 14, 46, 5, FL[3], 0.25);
      g.r(cx - 23, 42, 46, 8, FL[3]); g.dither(cx - 23, 42, 46, 3, FL[4], 0.5);
      g.r(cx - 7, 15, 14, 12, FL[5]); g.vl(cx, 15, 12, FL[4]); g.hl(cx - 7, 21, 14, FL[4]);
      for (let y = 51; y < PH; y++) { const w = 10 + s.lit * 5 + (y - 51), x = cx - w; g.dither(x, y, w * 2, 1, FL[2], y < 55 ? 0.6 : y < 60 ? 0.45 : 0.25); }
    }
    /* the pine, over the light on the floor */
    g.dither(cx + 32, 58, 15, 1, WD[0], 0.75); g.dither(cx + 31, 59, 17, 1, WD[0], 0.4);
    g.blit(A.pine, cx + 32, 58 - A.pine.H);
    leaf(g, cx - 23, LEAF[s.leaf], false);
    leaf(g, cx, LEAF[s.leaf], true);
    if (!s.leaf) {
      g.vl(cx - 1, 8, 42, WD[0]);
      /* the hasp the lock hangs on: a plate on each door */
      g.r(cx - 11, 21, 22, 6, ink); g.r(cx - 10, 22, 20, 4, SL[5]); g.hl(cx - 10, 22, 20, SL[7]);
      for (const x of [cx - 9, cx + 8]) g.p(x, 24, SL[2]);
    }
    /* the lock */
    const x = cx - 8 + s.dx, y = 27 + s.drop, by = Math.min(y, 27 + FILM.drop[3]);
    if (s.drop) { g.dither(cx - 9, 60, 18, 1, WD[0], 0.6); }
    g.blit(A.shackle, x + 3, by - 7 - s.up);
    g.blit(A.body, x, by);
    for (let i = 0; i < 3; i++) {                         // a pip a question
      const on = s.pips >> i & 1, px = x + 3 + i * 4;
      g.r(px, by + 3, 3, 2, on ? FL[5] : P.groton[0]);
      if (on) g.hl(px, by + 4, 3, FL[4]);
    }
    const kx = x + 8, ky = by + 7;                         // the keyhole: upright, slanted, turned
    g.r(kx - 1, ky, 3, 3, ink);
    if (s.turned === 0) g.r(kx, ky + 3, 1, 2, ink); else if (s.turned === 1) { g.p(kx + 2, ky + 3, ink); g.p(kx + 2, ky + 2, ink); } else g.r(kx + 2, ky + 1, 3, 1, ink);
    /* him, beside the door */
    const lx = cx - 39, ly = 58;
    g.dither(lx - 6, ly, 14, 1, WD[0], 0.75); g.dither(lx - 7, ly + 1, 16, 1, WD[0], 0.4);
    if (V6.leo && V6.leo.pose) {
      const f = V6.leo.pose(g, lx, ly, { outfit: 'base', action: 'idle', frame: s.him, facing: 1, look: s.eye || (s.at || door.mode !== 'shut' ? 'L222' : '') });
      const m = f && f.meta && f.meta.head;
      if (s.bub && V6.hot && V6.hot.bubble) V6.hot.bubble(g, s.bub.kind, lx + (m ? m[0] + 1 : 0), Math.max(15, ly + (m ? m[1] : -34) - 1), s.bub.age);
    }
  }

  /* ============================================================ export */
  V6.me = {
    open() { try { open(); } catch (e) { console.error(e); } },
    close() { try { close(); } catch (e) { console.error(e); } },
    isOpen,
    title: TITLE,
    get words() { return words; },
    lock: LOCK,
    fetch: () => { fetchText().catch(() => {}); },
    light: k => setLit(k),
    _works: { normal, meant, unwrap, read }
  };
})();
