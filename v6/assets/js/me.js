'use strict';
/* v6 · the pixel edition · me.js: his own page, the easter egg's prize.
   Owner: the egg builder. Contract: v6/BUILD.md, "The easter egg and his page".

   V6.me = { open(), close(), isOpen(), title, words, light(key) }
     main.js opens and closes it with the route (state.me, the hash #me; see
     syncMe there). When the visitor closes it (Close, Esc through the dialog's
     cancel event, a click on the dimmed backdrop) this file calls
     V6.leave({ me: false }), so Back and Forward step through it like an entry
     page. Focus goes to its heading on open and back where it was on close.
     title is the short name main.js puts in document.title. words holds every
     sentence on the page: tools/v6-noscript.mjs writes the same words into the
     no-script record, so the page reads without JavaScript and prints.
     light(key) is a checking aid: it lights an interest's things in the
     picture as hovering the interest does ('games', 'movie', ..., null).

   THE PAGE: a <dialog id="me-page"> appended to the body, in the entry page's
   own frame and classes (v6.css .card, page.css .pg: the window, the bar with
   Close, the scrolling part, the type sizes, the facts in a well), with
   me.css for what is its own. Top to bottom, which is also the reading order:
     the bar       "About me" and Close, outside the scrolling part
     the picture   a pixel picture of the things in his interests list, drawn
                   with the engine (below)
     the head      his portrait (resolving from big pixels, like a photo on an
                   entry page), his name (the heading), and where he grew up
                   as the lede
     What I like   the two lines about the save and the viola
     Free time     his free time
     Interests     the six interests, each with its line (hovering one lights
                   its things in the picture)
     On a team     what he tries to bring to a team
     the facts     Raised, Hometown, School, Languages, Track (beside the text
                   on wide windows, after it on narrow ones)
   Phones: the whole screen. Motion off: no resolve, no open steps, a still
   picture. Print (me.css): with the page open, the record prints his section
   alone.

   THE WORDS are copied word for word from v5/about/index.html, his About page
   (the paragraph, line or list item is named beside each). Left out on
   purpose: the year he was born (the page's "Born" row), the paragraph with
   his grandfather (it belongs to the aducanumab entry), and the rest of that
   page (the projects, "Now, fall 2026", the links). The headings are this
   page's own: short and plain.

   THE PICTURE: one room, drawn into an offscreen V6.Surface in whole art
   pixels and V6.PAL colours, ink outlines, light from the upper left, dither
   instead of alpha, then copied to a canvas that CSS scales by a whole number
   of device pixels (image-rendering: pixelated). From the left: an oar on two
   pegs on the wall, a goalie stick leaning under it and a soccer ball (three
   sports), a microphone on its stand (open mics), the Summer score on a music
   stand (arranging), him on a stool at a low table, watching a show on a
   laptop beside a bowl (a movie or a show while I eat), a window on Groton's
   sky above the table, and a game controller on a floor cushion (games with
   friends). Mandarin has no thing: hovering it gives him a speech bubble.
   As the page opens he has the heart bubble of the egg's last click.
   He is V6.leo.pose in the visitor's look ('sit', blinking); never a
   V6.leo.make instance here, so the egg never finds him in the picture.
   Each part has at most one loop at a pixel-art rate: the snow in the window
   (8 steps a second), the show (4), the steam (6), his sit frames (320 ms)
   and a blink every 3 to 5 s (100 ms shut, 100 ms half: leo.js's own timing).
     Sizes: the picture is 64 art px tall and 200 to 300 wide, each pixel two
     font pixels where the window allows (4 CSS px at the usual T of 2), less
     on phones (a 390 px phone shows it 202 art px wide at 5 device px a
     pixel). The props are drawn about two and a half times their size beside
     him, as the pond draws its laptop and lantern.
     References: a side view of furniture on a patterned wall and a plank
     floor, as in pixel game interiors (Stardew Valley's houses: wallpaper of
     small repeated dots, floor boards a few pixels deep with a dark seam);
     the rest follows BUILD.md, "Shared look", and the pond's own art (its
     stick, laptop and crate). Every grid here is drawn for this page.

   THE RESOLVE: his portrait steps from big pixels to sharp the first time the
   page opens in a visit, as an entry page's photos do (page.js): blocks of 16,
   8, 4 and 2 font pixels held 160, 80, 80 and 80 ms, each block the average of
   its pixels, then the photo. Motion off: the photo at once. */
(function () {
  const V6 = window.V6 = window.V6 || {};

  /* ============================================================ the words */
  const WORDS = {
    title: 'About me',                       // this page's own
    name: 'Leonardo Carvalho',
    // v5/about, the first paragraph of the essay
    story: 'I was born in Beijing and grew up in Ontario and then South Florida, in a house with a Chinese mother and a Brazilian father where three languages were spoken. I came away with English, Mandarin and Spanish; Portuguese never took. Since 2025 I have boarded at Groton School in Massachusetts, where my week moves between the rink, the classroom and rehearsal.',
    sections: [
      { key: 'likes', h: 'What I like', p: [
        // v5/about, the second paragraph ("read early, then commit"): its lines about the save and the viola
        'The best part of the net is the save, and then the quiet after it, when the only job was to stop the puck.',
        'On the viola, the part I like is being inside a story and telling it from my own perspective.'
      ] },
      { key: 'free', h: 'Free time', p: [
        // v5/about, the last paragraph of the essay
        'Free time is my game with friends, online or in person, and a movie or a show while I eat. Mandarin lives at home, in Loquar, and now and then with friends as a secret language.'
      ] },
      { key: 'interests', h: 'Interests', list: [
        // v5/about, the "Interests" list: [name, its line, the things it lights in the picture]
        ['Mandarin', 'at home, in Loquar, and with friends as a secret language', 'mandarin'],
        ['Games', 'with friends, online or in person', 'games'],
        ['A movie', 'or a show, while I eat', 'movie'],
        ['Arranging', 'Vivaldi’s Summer for the quartet; Phantom before it', 'arranging'],
        ['Open mics', 'at Groton, with voice lessons on the side', 'mics'],
        ['Three sports', 'hockey, crew and soccer; all of them load the legs', 'sports']
      ] },
      { key: 'team', h: 'On a team', p: [
        // v5/about, the fifth paragraph of the essay
        'What I try to bring to a team is reliability and a short memory. I fight until the play is over. I forget a bad goal or a bad shift by the next whistle and own it after the game, and I would rather lift a teammate than make an excuse. In class I would rather put an idea on the table and have it argued with than keep it safe. I am willing to put in the work in the morning, during the day and at night, and since leaving home I have learned to manage my time and my stress, to be more independent, and to keep better habits.'
      ] }
    ],
    // v5/about, the facts box (its "Born" row left out)
    facts: [
      ['Raised', 'Ontario, then South Florida'],
      ['Hometown', 'South Florida'],
      ['School', 'Groton School, Class of 2028, boarding'],
      ['Languages', 'English, Mandarin, Spanish'],
      ['Track', 'Biomedical engineering']
    ],
    // v5/about, the portrait (the same file and words content.js uses on the hockey page)
    portrait: {
      src: 'assets/img/leonardo-square-320.webp', avif: 'assets/img/leonardo-square-320.avif', w: 320, h: 320,
      alt: 'Leonardo Carvalho, a studio portrait in a dark suit and tie'
    }
  };

  /* Everything below runs in the page only: tools/v6-noscript.mjs reads WORDS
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

  /* ============================================================ the page */
  let dlg = null, head = null, scroller = null, shot = null, img = null, cv = null, well = null;
  let opener = null, closing = false, openedAt = 0, seenPortrait = false, resolving = null;

  function build() {
    if (dlg || !doc) return;
    dlg = h('dialog', 'card pg me');
    dlg.id = 'me-page';
    dlg.setAttribute('aria-labelledby', 'me-title');
    const inner = h('div', 'card-in');

    // the bar: the page's name and Close, above the scrolling part as on an entry page
    const bar = h('div', 'pg-bar me-bar');
    bar.appendChild(h('span', 'me-bar-name', WORDS.title));
    const close = h('button', 'btn card-close', 'Close');
    close.type = 'button';
    close.id = 'me-close';
    close.addEventListener('click', () => leave());
    bar.appendChild(close);

    scroller = h('div', 'pg-scroll me-scroll');

    // the picture, at the top
    well = h('div', 'me-pic pg-frame pg-well');
    cv = h('canvas', 'me-pic-cv');
    cv.setAttribute('aria-hidden', 'true');
    cv.width = 200; cv.height = 64;
    well.appendChild(cv);
    scroller.appendChild(well);

    // the head: portrait, "About me", his name, where he grew up
    const hd = h('header', 'me-head');
    const frame = h('div', 'me-portrait pg-frame pg-well');
    shot = h('span', 'pg-shot me-shot');
    const P = WORDS.portrait, pic = h('picture'), so = h('source');
    so.type = 'image/avif'; so.srcset = P.avif;
    img = h('img');
    img.alt = P.alt; img.width = P.w; img.height = P.h; img.decoding = 'async';
    img.src = P.src;
    pic.append(so, img);
    shot.appendChild(pic);
    frame.appendChild(shot);
    hd.appendChild(frame);
    head = h('h2', 'card-title me-title', WORDS.name);
    head.id = 'me-title';
    head.tabIndex = -1;
    hd.appendChild(head);
    hd.appendChild(h('p', 'pg-lede me-lede', WORDS.story));
    scroller.appendChild(hd);

    // the text at its measure, the facts beside it (wide) or after it (narrow)
    const cols = h('div', 'pg-cols me-cols');
    const desc = h('div', 'pg-desc');
    WORDS.sections.forEach(s => {
      const sec = h('section', 'pg-sec me-sec me-sec--' + s.key);
      const hh = h('h3', 'pg-h', s.h);
      hh.id = 'me-h-' + s.key;
      sec.setAttribute('aria-labelledby', hh.id);
      sec.appendChild(hh);
      (s.p || []).forEach(t => sec.appendChild(h('p', 'pg-p', t)));
      if (s.list) {
        const ul = h('ul', 'me-likes');
        ul.setAttribute('role', 'list');
        s.list.forEach(it => {
          const li = h('li', 'me-like');
          li.append(h('b', 'me-like-name', it[0]), h('span', 'me-like-line', it[1]));
          li.addEventListener('pointerenter', () => setLit(it[2]));
          li.addEventListener('pointerleave', () => { if (lit === it[2]) setLit(null); });
          ul.appendChild(li);
        });
        sec.appendChild(ul);
      }
      desc.appendChild(sec);
    });
    cols.appendChild(desc);
    const facts = h('section', 'pg-facts pg-frame pg-well me-facts');
    facts.setAttribute('aria-label', 'Facts');
    const dl = h('dl');
    WORDS.facts.forEach(f => dl.append(h('dt', null, f[0]), h('dd', null, f[1])));
    facts.appendChild(dl);
    cols.appendChild(facts);
    scroller.appendChild(cols);

    inner.append(bar, scroller);
    dlg.appendChild(inner);
    doc.body.appendChild(dlg);

    // Esc is the dialog's cancel event; closing it any other way is the same
    dlg.addEventListener('cancel', e => { e.preventDefault(); leave(); });
    dlg.addEventListener('close', () => { if (!closing && V6.state && V6.state.me) leave(); });
    // the dimmed backdrop (clicks there reach the dialog itself; .card-in fills it)
    dlg.addEventListener('click', e => { if (e.target === dlg) leave(); });
    img.addEventListener('load', () => startResolve());
    img.addEventListener('error', () => revealPortrait());
    addEventListener('resize', () => { if (isOpen()) { place(); refit(false); } });
    if (V6.on) {
      V6.on('motion', () => { if (isOpen()) { if (!V6.motion) finishResolve(); picKey = ''; } });
      V6.on('sky', () => { picKey = ''; });
      V6.on('look', () => { picKey = ''; });
    }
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

  function open() {
    build();
    if (!dlg || isOpen()) return;
    const a = doc.activeElement;
    opener = a && a !== doc.body && !dlg.contains(a) ? a : null;
    // the portrait waits for its resolve (the first time in a visit, with motion on)
    if (V6.motion && !seenPortrait) img.classList.add('pg-wait');
    else revealPortrait();
    try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); }
    dlg.classList.remove('pop'); void dlg.offsetWidth; dlg.classList.add('pop');
    scroller.scrollTop = 0;
    place();
    head.focus({ preventScroll: true });
    play('ui.open');
    openedAt = now();
    picOpen();
    if (img.complete && img.naturalWidth) startResolve();
  }

  function close() {
    if (!isOpen()) return;
    closing = true;
    try { dlg.close(); } catch (e) { dlg.removeAttribute('open'); }
    closing = false;
    finishResolve();
    picClose();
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
    if (!isOpen() || resolving || !img.classList.contains('pg-wait')) return;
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
  let ART = null;
  const WIN = {};

  /** what each interest lights in the picture (Mandarin: his bubble) */
  const LIGHTS = { games: ['pad'], movie: ['laptop', 'bowl'], arranging: ['stand'], mics: ['mic'], sports: ['stick', 'ball', 'oar'] };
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

    /* the soccer ball, 11 px: white panels lit from the upper left, the dark
       pentagon in the middle and the patches the edge cuts, a step lighter
       than the ink so the round outline stays whole */
    A.ball = rowsOf([
      '...aMMMb...',
      '..aabMbbc..',
      '.aabbbbbcc.',
      'aabbbbbbbcd',
      'MbbbKKKbbcM',
      'MMbbKKKbbMM',
      'abbbbKbbbcd',
      'bbbbbbbbccd',
      '.bMMbbbMMd.',
      '..cMcccMd..',
      '...ccddd...'
    ], { a: SL[9], b: SL[8], c: SL[7], d: SL[6], K: SL[2], M: SL[4] });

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

    /* the laptop, open and facing out; its 12 x 6 screen is drawn live (the show) */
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
      ball: { x: O - 2, base: FY + 2 }, stick: { x: O + 9, base: FY },
      mic: { x: O + 27, base: FY }, stand: { x: O + 38, base: FY },
      leo: { x: O + 88, y: FY + 1 },                  // between his feet, on the floor
      table: { x: O + 97, base: FY + 1 },
      laptop: { x: O + 102 }, bowl: { x: O + 123 },
      win: { x: O + 100, y: 3 },
      cushion: { x: O + 145, base: FY + 2 }, pad: { x: O + 148 }
    };
  }

  /** fit the canvas to its well: a whole number of device pixels a pixel, two
      font pixels when there is room, the width filling the well */
  function refit(sync) {
    if (!well || !cv || !isOpen()) return;
    const run = () => {
      fitRaf = 0;
      const cs = getComputedStyle(well);
      const inner = well.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const k = dpr(), avail = Math.floor(inner * k);
      if (avail < 40) return;
      const per = Math.max(1, Math.min(Math.round(2 * T() * k), Math.floor(avail / WMIN)));
      const W = Math.max(WMIN, Math.min(WMAX, Math.floor(avail / per)));
      if (!surf || W !== surf.W) {
        cv.width = W; cv.height = PH;
        ctx = cv.getContext('2d', { alpha: false });
        imgData = ctx.createImageData(W, PH);
        surf = new V6.Surface(W, PH, imgData.data.buffer);
      }
      cv.style.width = (W * per / k) + 'px';
      cv.style.height = (PH * per / k) + 'px';
      cv.style.marginLeft = (Math.max(0, Math.floor((avail - W * per) / 2)) / k) + 'px';
      picKey = '';
      drawPic();
    };
    if (sync) { if (fitRaf) cancelAnimationFrame(fitRaf); run(); }
    else if (!fitRaf) fitRaf = requestAnimationFrame(run);
  }

  function picOpen() {
    t0pic = now(); blinkAt = 3.2; picKey = '';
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

  /** his bubble: the egg's heart as the page opens, dots while Mandarin is
      hovered (a secret language); ages for V6.hot.bubble, which keeps the
      dots counting while it holds */
  function bubbleNow(n) {
    if (lit === 'mandarin') {
      const e = (n - litAt) / 1000;
      return { kind: 'dots', age: V6.motion ? (e < 0.18 ? e : 0.18 + ((e - 0.18) % 0.84)) : 0.5 };
    }
    const e = (n - t0pic) / 1000 - 0.15;
    return V6.motion && e >= 0 && e < 1.3 ? { kind: 'heart', age: e } : null;
  }

  function drawPic() {
    if (!surf || !isOpen() || !V6.PAL || !V6.Surface) return;
    const n = now(), t = (n - t0pic) / 1000, c = clocks(t), b = bubbleNow(n);
    const key = [c.snow, c.show, c.steam, c.leoF, c.eye, lit, V6.sky, V6.leo && V6.leo.code, b ? b.kind + Math.floor(b.age / 0.06) : '-'].join('|');
    if (key === picKey) return;
    picKey = key;
    try { paint(surf, c, b); } catch (e) { console.error(e); return; }
    ctx.putImageData(imgData, 0, 0);
  }

  function paint(g, c, bub) {
    const P = V6.PAL, A = art(), L = layout(g.W), W = g.W, col = V6.col;
    const SL = P.slate, WD = P.wood, PL = P.plum, ink = col(P.ink), t = 0;

    /* the wall: plum with a small repeated dot, and a baseboard */
    g.r(0, 0, W, L.WY, PL[2]);
    const dot = col(PL[3]);
    for (let y = 3; y < L.WY - 4; y += 6) for (let x = ((y / 6) | 0) & 1 ? 3 : 0; x < W; x += 6) g.p(x, y, dot);
    g.hl(0, L.WY - 3, W, WD[3]); g.r(0, L.WY - 2, W, 2, WD[2]); g.hl(0, L.WY - 1, W, WD[1]);

    /* the floor: boards 3 px deep with a dark seam, their joints staggered, a little grain */
    g.r(0, L.WY, W, PH - L.WY, WD[1]);
    for (let y = L.WY; y < PH; y += 3) {
      g.hl(0, y, W, WD[0]);
      const off = (((y - L.WY) / 3) * 17) % 23;
      for (let x = off; x < W; x += 23) g.p(x, y + 1, WD[0]);
    }
    const grain = col(WD[2]);
    for (let y = L.WY + 2; y < PH; y += 3) for (let x = (y * 5) % 11; x < W; x += 11) g.p(x, y, grain);

    /* the window, its snow and its sill */
    const win = windowSprite(V6.sky), gl = win.glass, fx = L.win.x + gl.x, fy = L.win.y + gl.y, fl = col(SL[9]);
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
    shade(L.ball.x, A.ball.W, L.ball.base);
    shade(L.cushion.x, A.cushion.W, L.cushion.base);

    /* a thing standing on a row: its ring while its interest is lit, then it */
    const stand = (k, s, x, base) => { const y = base - s.H; lightRing(g, k, s, x, y, t); g.blit(s, x, y); return y; };
    stand('stick', A.stick, L.stick.x, L.stick.base);
    stand('mic', A.mic, L.mic.x, L.mic.base);
    stand('stand', A.stand, L.stand.x, L.stand.base);
    stand('ball', A.ball, L.ball.x, L.ball.base);

    /* the table, the laptop and its show, the bowl and its steam */
    const ty = stand('table', A.table, L.table.x, L.table.base);
    const ly = stand('laptop', A.laptop, L.laptop.x, ty + 2);
    show(g, L.laptop.x + 4, ly + 3, c.show);
    const by = stand('bowl', A.bowl, L.bowl.x, ty + 2);
    steam(g, L.bowl.x + 3, by - 1, c.steam);

    /* him on his stool, watching the show (or blinking) */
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

  /** the spark ring round a thing while its interest is hovered, drawn before it */
  function lightRing(g, k, s, x, y, t) {
    if (!lit || !LIGHTS[lit] || LIGHTS[lit].indexOf(k) < 0 || !V6.hot || !V6.hot.ring) return;
    V6.hot.ring(g, s, x + s.ax, y + s.ay, t, { ink: false }); // ring() places by the anchor; the things are blitted by their corner
  }

  /** the show on the laptop's 12 x 6 screen: a sky with the sun, a field,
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

  /* ============================================================ export */
  V6.me = {
    open() { try { open(); } catch (e) { console.error(e); } },
    close() { try { close(); } catch (e) { console.error(e); } },
    isOpen,
    title: WORDS.title,
    words: WORDS,
    light: k => setLit(k)
  };
})();
