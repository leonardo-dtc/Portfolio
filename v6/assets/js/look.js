'use strict';
/* v6 · look.js: the look editor. Owner: the look builder.
   Contract: v6/BUILD.md, "The look". The character's layers are leo.js's
   (V6.leo.options, decode, encode, setLook); this is the screen to choose
   them, for Leonardo to pick his favourite look.

   V6.look.open({ opener })   opens the editor (a modal <dialog id="look">);
                              focus goes to its title and returns to opener
   V6.look.close()            closes it (Done, Esc)
   V6.look.isOpen()

   What it is: a character-creation screen. A large preview of him (V6.leo
   drawn into its own small canvas, scaled by a whole number with
   image-rendering: pixelated) idling, turned with the arrow keys or the
   ← → buttons, trying a walk, a hop, a wave and the butterfly; his six
   outfits as keycaps, so the hair, the body and the glasses can be seen
   carrying over; then the choices in four groups (Body, Hair, Clothes,
   Accessories) as rows of ◀ value ▶ with a colour swatch where there is
   one. Every change calls V6.setLook(code) at once, so the world behind
   changes with it and the URL carries &look=. Random, Reset (his own
   look, V6.DEFAULT_LOOK), Copy link (location.href) and Done.

   Keys: each row is a radio group of real radio inputs (the choices), so
   Tab reaches the chosen one and ← → step through them (native radios);
   ↑ ↓ move to the row above or below, as in a game's menu. In the preview,
   ← → turn him. Esc closes. main.js keeps every key typed in #look away
   from the scene behind.

   References, looked at live (2026-11-21):
     - The Universal LPC Spritesheet Character Generator
       (liberatedpixelcup.github.io/Universal-LPC-Spritesheet-Character-Generator):
       categories Body, Head, Hair, Headwear, Arms, Torso, Legs, Feet; the
       layer order from its sheet definitions (body 10, shoes 15, legs 20,
       shirts 35, jackets 55, scarf 90, face 101, eyes 105, brows 106,
       glasses 115, hair 120, hats 130), which leo.js draws in.
     - Habitica's avatar customization (its creatorIntro and avatarModal
       components): tabs Body, Skin, Hair, Extra; a swatch per colour; free
       choices 8 skins, 5 hair colours (white, brown, blond, red, black).
       Our four groups follow those tabs.
     - Stardew Valley's character creation (stardewvalleywiki.com/The_Player
       and guides): rows Skin, Hair, Shirt, Pants, Acc. each with a left and
       a right arrow, the preview turned with arrows, a dice for random.
       Only the pattern: a row, an arrow either side, the value between.
     - BUILD.md "Shared look": keycaps for toggles (the outfits, the row
       arrows), frames for windows, the spark for focus; Crease's ← → ↑ ↓.
   The preview's scale: the stage shows him at 2 CSS px per art pixel; the
   preview at 3 to 5 (whole device pixels), the way the kit world shows him
   larger. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  const doc = document;
  const L = () => V6.leo;

  /* the preview: art pixels, and the outfits and actions it offers */
  const PW = 48, PH = 58, GY = PH - 7;
  const OUTFITS = [['base', 'Everyday'], ['rink', 'Goalie'], ['music', 'Concert'], ['research', 'Lab'], ['build', 'Hoodie'], ['shared', 'Sweater']];
  const ACTS = [['walk', 'Walk'], ['hop', 'Hop'], ['wave', 'Wave'], ['butterfly', 'Butterfly']];
  /* row names for screen readers where the visible label leans on its group */
  const NAMES = { hair: 'Hair style', hairColour: 'Hair color', topColour: 'Top color', hatColour: 'Headwear color', gear: 'Goalie gear' };
  /* rows that only the everyday clothes show: changing one shows them */
  const EVERYDAY = { top: 1, topColour: 1, trousers: 1, shoes: 1, headwear: 1, hatColour: 1, scarf: 1, case: 1 };
  /* rows the goalie's mask hides: changing one takes the gear off, so that it shows */
  const MASKED = { eyes: 1, brows: 1, hair: 1, hairColour: 1, glasses: 1 };

  let dlg = null, opener = null, rowsEl = null, cv = null, ctx = null, img = null, surf = null;
  let raf = 0, last = 0, t = 0, Lp = null, statusT = 0;
  const pv = { outfit: 'base', act: null, actLeft: 0 };
  const rows = []; // { cat, el, radios }

  const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const say = s => { if (V6.ui && V6.ui.say) V6.ui.say(s); };
  const code = () => (V6.state && typeof V6.state.look === 'string' ? V6.state.look : (L() ? L().code : ''));
  function setCode(c) {
    if (V6.setLook) V6.setLook(c);            // main.js: the URL, memory, and the 'look' event
    else if (L()) { L().setLook(c); if (V6.emit) V6.emit('look', c); }
  }

  /* ------------------------------------------------------------- building */
  function build() {
    if (dlg) return dlg;
    dlg = el('dialog', 'look');
    dlg.id = 'look';
    dlg.setAttribute('aria-labelledby', 'look-title');
    dlg.setAttribute('aria-describedby', 'look-line');
    const inn = el('div', 'look-in frame');
    dlg.appendChild(inn);

    const head = el('div', 'look-head');
    const h = el('h2', 'look-title', 'Look');
    h.id = 'look-title'; h.tabIndex = -1;
    const line = el('p', 'look-line', 'Your choices change how I look all over the site.');
    line.id = 'look-line';
    head.append(h, line);

    const body = el('div', 'look-body');
    /* the preview: the canvas, turning, actions, outfits */
    const stage = el('div', 'look-stage');
    const view = el('div', 'look-view');
    view.tabIndex = 0;
    view.setAttribute('role', 'img');
    view.id = 'look-view';
    cv = el('canvas', 'look-cv');
    cv.width = PW; cv.height = PH;
    cv.setAttribute('aria-hidden', 'true');
    view.appendChild(cv);
    view.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); turn(e.key === 'ArrowLeft' ? -1 : 1); }
    });
    const turnG = el('div', 'look-turn');
    turnG.setAttribute('role', 'group'); turnG.setAttribute('aria-label', 'Turn');
    for (const [d, lab, name] of [[-1, '←', 'Turn left'], [1, '→', 'Turn right']]) {
      const b = el('button', 'btn look-turnkey', lab);
      b.type = 'button'; b.setAttribute('aria-label', name);
      b.addEventListener('click', () => turn(d));
      turnG.appendChild(b);
    }
    const actsG = el('div', 'look-acts');
    actsG.setAttribute('role', 'group'); actsG.setAttribute('aria-label', 'Try a move');
    for (const [a, lab] of ACTS) {
      const b = el('button', 'btn look-act', lab);
      b.type = 'button'; b.dataset.act = a;
      b.addEventListener('click', () => play(a));
      actsG.appendChild(b);
    }
    const outG = el('div', 'look-outfits');
    outG.setAttribute('role', 'group'); outG.setAttribute('aria-labelledby', 'look-outfits-l');
    const outL = el('p', 'look-sub', 'Outfit');
    outL.id = 'look-outfits-l';
    for (const [o, lab] of OUTFITS) {
      const b = el('button', 'opt look-outfit', lab);
      b.type = 'button'; b.dataset.outfit = o; b.setAttribute('aria-pressed', String(o === pv.outfit));
      b.tabIndex = o === pv.outfit ? 0 : -1; // one Tab stop; the arrows move between them
      b.addEventListener('click', () => dress(o, true));
      outG.appendChild(b);
    }
    outG.addEventListener('keydown', e => { // arrows move between the outfits, as in the variation bar
      const bs = Array.from(outG.querySelectorAll('button')), i = bs.indexOf(doc.activeElement);
      if (i < 0) return;
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (d) { e.preventDefault(); const nb = bs[(i + d + bs.length) % bs.length]; bs.forEach(x => { x.tabIndex = x === nb ? 0 : -1; }); nb.focus(); }
    });
    stage.append(view, turnG, actsG, outL, outG);

    /* the choices, in their groups */
    rowsEl = el('div', 'look-rows');
    const hint = el('p', 'look-hint', '← → to change, ↑ ↓ to move');
    rowsEl.appendChild(hint);
    const opts = L().options, groups = L().groups;
    for (const g of groups) {
      const sec = el('section', 'look-group');
      const gh = el('h3', 'look-gtitle', g.label);
      gh.id = 'look-g-' + g.key;
      sec.setAttribute('aria-labelledby', gh.id);
      sec.appendChild(gh);
      for (const cat of opts.filter(c => c.group === g.key)) sec.appendChild(row(cat));
      rowsEl.appendChild(sec);
    }
    body.append(stage, rowsEl);

    /* Random, Reset, Copy link, Done */
    const foot = el('div', 'look-foot');
    const bRand = el('button', 'btn', 'Random'), bReset = el('button', 'btn', 'Reset'), bCopy = el('button', 'btn', 'Copy link');
    const status = el('p', 'look-status'); status.id = 'look-status'; status.setAttribute('role', 'status');
    const bDone = el('button', 'btn look-done', 'Done');
    for (const b of [bRand, bReset, bCopy, bDone]) b.type = 'button';
    bRand.addEventListener('click', () => { setCode(L().encode(randomLook())); sync(); say('Random look'); });
    bReset.addEventListener('click', () => { setCode(V6.DEFAULT_LOOK || ''); sync(); say('Look reset'); });   // his own look (main.js)
    bCopy.addEventListener('click', () => copy(status));
    bDone.addEventListener('click', () => close());
    foot.append(bRand, bReset, bCopy, status, bDone);

    inn.append(head, body, foot);
    doc.body.appendChild(dlg);

    /* Esc: ours, before the shell (which would close a topic panel first) */
    dlg.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    });
    dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
    /* the focus ring of a row sits on its value box (its radios are hidden) */
    dlg.addEventListener('focusin', e => {
      const r = e.target.closest && e.target.closest('.look-row');
      dlg.querySelectorAll('.look-row.is-focus').forEach(x => { if (x !== r) x.classList.remove('is-focus'); });
      if (r && e.target.matches('input') && e.target.matches(':focus-visible')) r.classList.add('is-focus');
    });
    dlg.addEventListener('focusout', e => {
      const r = e.target.closest && e.target.closest('.look-row');
      if (r && !r.contains(e.relatedTarget)) r.classList.remove('is-focus');
    });
    if (V6.on) {
      V6.on('look', () => { if (dlg.open) sync(); });
      V6.on('resize', () => { if (dlg.open) { fit(); measure(); } });
      V6.on('motion', () => { if (dlg.open) { pv.act = null; if (Lp) Lp.set(idleOf()); } });
    }
    return dlg;
  }

  /** one row: a radio group of the category's choices, shown as ◀ value ▶ */
  function row(cat) {
    const name = NAMES[cat.key] || cat.label;
    const r = el('div', 'look-row');
    r.dataset.key = cat.key;
    const lab = el('span', 'look-label', cat.label);
    lab.setAttribute('aria-hidden', 'true');
    const prev = el('button', 'opt look-key look-key--prev');
    const next = el('button', 'opt look-key look-key--next');
    for (const [b, d, w] of [[prev, -1, 'Previous '], [next, 1, 'Next ']]) {
      b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-label', w + name.toLowerCase());
      b.addEventListener('click', () => step(cat.key, d));
    }
    const val = el('span', 'look-val');
    val.setAttribute('role', 'radiogroup');
    val.setAttribute('aria-label', name);
    const radios = cat.choices.map((ch, i) => {
      const id = 'look-' + cat.key + '-' + i;
      const inp = el('input', 'look-radio');
      inp.type = 'radio'; inp.name = 'look-' + cat.key; inp.value = ch.id; inp.id = id;
      const lb = el('label', 'look-opt');
      lb.htmlFor = id;
      if (ch.swatch) { const sw = el('span', 'look-sw'); sw.style.setProperty('--sw', ch.swatch); sw.setAttribute('aria-hidden', 'true'); lb.appendChild(sw); }
      lb.appendChild(doc.createTextNode(ch.label));
      inp.addEventListener('change', () => { if (inp.checked) changed(cat.key); });
      inp.addEventListener('keydown', e => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); moveRow(cat.key, e.key === 'ArrowUp' ? -1 : 1); }
      });
      val.append(inp, lb);
      return inp;
    });
    r.append(lab, prev, val, next);
    rows.push({ cat, el: r, radios });
    return r;
  }

  /* ---------------------------------------------------------------- state */
  function current() {
    const a = {};
    for (const R of rows) { const c = R.radios.find(x => x.checked); a[R.cat.key] = c ? c.value : R.cat.choices[0].id; }
    return a;
  }
  /** the radios from the current code */
  function sync() {
    const a = L().decode(code());
    for (const R of rows) for (const x of R.radios) x.checked = x.value === a[R.cat.key];
    describe();
  }
  function changed(key) {
    setCode(L().encode(current()));
    if ((EVERYDAY[key] && pv.outfit !== 'base') || (MASKED[key] && pv.outfit === 'rink')) dress('base', false);
    if (key === 'gear' && pv.outfit !== 'rink') dress('rink', false);   // his goalie gear shows on the goalie
    describe();
  }
  function step(key, d) {
    const R = rows.find(x => x.cat.key === key);
    const i = R.radios.findIndex(x => x.checked), n = R.radios.length;
    const nx = R.radios[((i < 0 ? 0 : i) + d + n) % n];
    nx.checked = true;
    changed(key);
    const lb = nx.nextSibling;
    say((NAMES[key] || R.cat.label) + ': ' + (lb ? lb.textContent : nx.value));
  }
  function moveRow(key, d) {
    const i = rows.findIndex(x => x.cat.key === key);
    const R = rows[i + d];
    if (!R) return;
    (R.radios.find(x => x.checked) || R.radios[0]).focus();
  }
  function randomLook() {
    const a = {};
    for (const c of L().options) a[c.key] = c.choices[Math.floor(Math.random() * c.choices.length)].id;
    return a;
  }
  /** the preview's text alternative: what he looks like now */
  function describe() {
    if (!dlg) return;
    const a = L().decode(code()), O = L().options;
    const lab = k => { const c = O.find(x => x.key === k); const ch = c && c.choices.find(x => x.id === a[k]); return ch ? ch.label.toLowerCase() : ''; };
    const parts = ['Leonardo, ' + (OUTFITS.find(o => o[0] === pv.outfit) || OUTFITS[0])[1].toLowerCase() + ' outfit',
      lab('skin') + ' skin', lab('hairColour') + ' hair, ' + lab('hair')];
    if (a.glasses !== 'none') parts.push(lab('glasses') + ' glasses');
    if (pv.outfit === 'base') {
      parts.push(lab('topColour') + ' ' + lab('top'));
      if (a.headwear !== 'none') parts.push(lab('hatColour') + ' ' + lab('headwear'));
      if (a.scarf !== 'none') parts.push(lab('scarf') + ' scarf');
    }
    if (pv.outfit === 'rink') parts.push(lab('gear') + ' gear');
    const v = dlg.querySelector('#look-view');
    v.setAttribute('aria-label', parts.join(', ') + '. ← → turn him.');
  }

  /* -------------------------------------------------------------- preview */
  const idleOf = () => (pv.outfit === 'rink' ? 'ready' : 'idle');
  function dress(o, fromButton) {
    pv.outfit = o;
    dlg.querySelectorAll('.look-outfit').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.outfit === o)); if (doc.activeElement && doc.activeElement.parentNode !== b.parentNode) b.tabIndex = b.dataset.outfit === o ? 0 : -1; });
    if (Lp) { pv.act = null; Lp.dress(o, { poof: fromButton }); Lp.set(idleOf()); }
    describe();
  }
  function turn(d) {
    if (!Lp || Lp.facing === d) return;
    Lp.facing = d;
    if (!pv.act && pv.outfit !== 'rink') Lp.set('turn', { then: 'idle' });
  }
  function play(a) {
    if (!Lp) return;
    pv.act = null;
    if (a === 'butterfly') { if (pv.outfit !== 'rink') dress('rink', false); Lp.set('butterfly'); return; }
    if (a === 'walk') { Lp.set(pv.outfit === 'rink' ? 'glide' : 'walk'); pv.act = 'walk'; pv.actLeft = 2.4; return; }
    Lp.set(a); // hop, wave (in the goalie gear they end in the ready stance)
  }
  /** the label column fits its widest label, in whole font pixels (as the variation bar's) */
  function measure() {
    const ls = Array.from(dlg.querySelectorAll('.look-label'));
    const T = (V6.stage && V6.stage.T) || 2;
    dlg.style.removeProperty('--look-lab');
    ls.forEach(l => { l.style.width = 'auto'; });
    const w = Math.max.apply(null, ls.map(l => l.getBoundingClientRect().width));
    ls.forEach(l => { l.style.width = ''; });
    if (w > 0) dlg.style.setProperty('--look-lab', (Math.ceil(w / T) * T + 3 * T) + 'px');
  }
  /** the canvas at a whole number of device pixels per art pixel */
  function fit() {
    const dpr = window.devicePixelRatio || 1;
    const narrow = window.matchMedia && matchMedia('(max-width: 759px)').matches;
    const T = (V6.stage && V6.stage.T) || 2;
    const want = narrow ? Math.min(window.innerHeight * 0.24, 200) : Math.min(window.innerHeight * 0.36, T * 130);
    const k = Math.max(2, Math.floor(want * dpr / PH));
    cv.style.width = (PW * k / dpr) + 'px';
    cv.style.height = (PH * k / dpr) + 'px';
  }
  function draw() {
    const P = V6.PAL, sky = V6.skyPal ? V6.skyPal() : P.sky.night;
    const n = sky.sky.length;
    for (let i = 0; i < n; i++) surf.r(0, Math.floor(i * GY / n), PW, Math.ceil(GY / n) + 1, sky.sky[i]);
    const ground = pv.outfit === 'rink' ? sky.ice : sky.snow;
    surf.r(0, GY, PW, PH - GY, ground[1]);
    surf.r(0, GY, PW, 1, ground[2]);
    Lp.draw(surf);
    ctx.putImageData(img, 0, 0);
  }
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.1, last ? (now - last) / 1000 : 0);
    last = now;
    if (V6.motion) t += dt;
    if (pv.act === 'walk') { pv.actLeft -= dt; if (pv.actLeft <= 0 || !V6.motion) { pv.act = null; Lp.set(idleOf()); } }
    if (statusT > 0 && (statusT -= dt) <= 0) { const s = dlg.querySelector('#look-status'); if (s) s.textContent = ''; }
    Lp.update(dt, t);
    draw();
  }

  /* ----------------------------------------------------------------- copy */
  function copy(status) {
    const href = location.href;
    const done = ok => { status.textContent = ok ? 'Link copied' : 'Copy failed'; statusT = 2.5; };
    const fallback = () => {
      const ta = el('textarea', 'look-copy');
      ta.value = href; ta.setAttribute('readonly', ''); dlg.appendChild(ta); ta.select();
      let ok = false;
      try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove(); done(ok);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(href).then(() => done(true), fallback);
    else fallback();
  }

  /* ------------------------------------------------------------ open, close */
  function open(o) {
    if (!L() || !L().options) return;
    build();
    if (dlg.open) return;
    opener = (o && o.opener) || (doc.activeElement !== doc.body ? doc.activeElement : null);
    sync();
    if (!ctx) {
      ctx = cv.getContext('2d', { alpha: false });
      img = ctx.createImageData(PW, PH);
      surf = new V6.Surface(PW, PH, img.data.buffer);
    }
    Lp = L().make({ outfit: pv.outfit, x: Math.floor(PW / 2), y: GY, facing: 1 });
    Lp.set(idleOf());
    pv.act = null;
    fit();
    dlg.classList.toggle('pop', !!V6.motion);
    dlg.showModal();
    measure();
    doc.documentElement.classList.add('look-open');
    const h = dlg.querySelector('#look-title');
    if (h) h.focus();
    last = 0;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }
  function close() {
    if (!dlg || !dlg.open) return;
    cancelAnimationFrame(raf); raf = 0;
    dlg.close();
    dlg.classList.remove('pop');
    doc.documentElement.classList.remove('look-open');
    const back = opener; opener = null;
    if (back && back.isConnected && typeof back.focus === 'function') back.focus();
  }

  V6.look = { open, close, isOpen: () => !!(dlg && dlg.open) };
})();
