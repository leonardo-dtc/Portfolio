'use strict';
/* v6 · the pixel edition · room-terminal.js: Build, the screen inside the laptop.

   Round three (BUILD.md, "Round three", "The rooms"). He asked: "For build,
   maybe it zooms into the screen for a pixelated terminal effect and brings up
   the options." Choosing Build on the pond, he sits at the laptop and types a
   beat while its screen lights (world-pond.js); main.js then zooms into the
   laptop's screen in whole-number steps until its pixels cover the window, and
   this scene is what shows: the screen itself, filling the window. It powers
   on, and its picture is the menu of the Build entries.

   This is not the first edition's terminal and must never look like it: no
   prompt of any kind, nothing typed, no blinking command line, no monospace
   face, no red on near-black, no ASCII name. It is a pixel screen in Crease and
   the build green, and a menu you move through, like a game's.

   SCENE   V6.scene('terminal', { kind: 'room', topic: 'build', title: 'Laptop screen',
                                  fxIn: 'zoom', fxOut: 'zoom', create })
     instance.ownsPanel = true; the topic panel never opens here (the screen is the list).
     instance.cardList() -> the Build entries in data order (data.js).

   THE PICTURE (canvas, whole art pixels, V6.PAL colours, dither, no alpha)
     The glass: a green-black ground whose rows alternate one palette step apart
     (the scanlines), its corners darkened a step by a Bayer-dithered vignette
     (from 90 % of the way to an edge, dark by 116 %, measured on a squircle so
     the corners go first) and rounded off like a tube's; the topic's icon in
     phosphor greens beside the heading (re-inked by lightness, its ink outline
     dropped), with a 1 px checkered halo one step over the ground round its lit
     pixels. One slow loop: a band 8 rows tall that fills the dark scanlines
     (never past build[0], so the text keeps its contrast) rolls down the glass
     at 13 rows a second, then pauses for 70 rows. Ramp, dark to light:
     slate[0] #0d0d19 (glass off, corners), day tree[0] #0d2a24, build[0]
     #144322, day tree[2] #235a33, build[1] #357e3b, build[2] #77b868, build[3]
     #c2e3b1. The day trees' darkest steps extend the build ramp downward (they
     share #144322 and #357e3b); the pond's lit laptop screen uses the same
     rows (#0d2a24 and #144322), so the zoom lands on the same glass.

   THE WAY IN
     Through the zoom from the pond (info.from 'pond' while main.js's zoom
     runs): the pond lights its laptop screen with these same scanline rows
     before the zoom, so the zoom's last step is lit and the glass here is lit
     from its first frame (drawn under the zoom too); after one tick of bare
     glass the menu comes up a line at a time, 40 ms apart, term.key each.
     Any other way in (a deep link #topics/build, Back from the archive after
     its dissolve, no zoom at all) powers on: a bright line across the middle
     opens to the whole picture in four steps of 50 ms (a line, a sixth, a
     half, the whole picture one step overexposed), term.on, then the lines.
     A key or a click during it finishes it (the key that ends the zoom only
     ends the zoom). Motion off: the menu at once.

   THE MENU (HTML in this scene's layer, inside .term-ui, which main.js keeps
     from passing keys to scenes; terminal.css)
     The heading (the topic's name), its line, the seven entries as rows (title,
     a dotted leader, the date, word for word from V6.data), then, in a footer
     that stays in view when the list scrolls, "See all of it in the archive"
     and "Back to the pond", and a line of keys for the keyboard. One chosen row
     carries the spark marker (a 4 x 7 ▶, the HUD's own shape) on a notched bar;
     Up and Down (and Home, End) move it, wrapping (term.move); hovering moves it
     too, and takes the focus along when the focus is already in the menu, so
     Enter always opens the marked row. Enter or a click opens the entry page,
     V6.go({ entry }, { list }) (term.select); the focus returns to the row when
     the page closes (main.js gives it back to the opener; a page that came with
     the link, which has none, hands it to its row here). Esc, or the back row,
     powers the screen off and then V6.leave({ topic: null }); main.js zooms
     back out over the pond. When the visitor clicked or pressed a key to get
     here, the first row takes the focus once the menu is up; never on a deep
     link. With the focus outside the menu (nothing focused), the arrows, Enter
     and Esc still work through the scene's key().
     Layout: the menu's font pixel (--u) is the page's or larger, up to one and
     a half times, in whole device pixels: the largest at which it all fits
     (we are closer to this screen). The column sits across the middle between
     the HUD's bands or, when the variations window is open at the bottom left
     and the menu fits better beside it, beside it; the rows stack (the date
     under the title) when a column is too narrow for both, and on phones; when
     nothing fits, the page's size, tighter gaps, and the list scrolls.

   THE WAY OUT: the picture collapses toward the middle (60 ms a step: the
     picture overexposed, a band a third high with the text as bright dashes, a
     line, a short line, a dot), about 300 ms, term.off; then V6.leave. Motion
     off: no collapse, straight out.

   SOUND (calls only): a bed V6.sound.loop('amb.term') while on screen (stop(0.4)
     on hide); term.on, term.key, term.move, term.select, term.off. main.js plays
     term.zoom and term.zoomout with its zoom.

   CHECKING AIDS (for tools/v6-capture.mjs plans): V6.instance('terminal')
     ._replay('on' | 'off') runs the way in again, or starts the way out;
     ._hold(ms) holds either at ms (._hold(null) lets it go).

   REFERENCES, looked at on 22 November 2026, with the numbers taken:
   - pret, Pokémon Red/Blue disassembly (github.com/pret/pokered):
     engine/menus/draw_start_menu.asm prints the start menu's items
     SCREEN_WIDTH * 2 apart (a 16 px pitch for a 7 px capital), and
     home/window.asm's PlaceMenuCursor puts the ▶ tile in its own column one
     tile left of the text (wTopMenuItemX $0b, the text at column 12). The ▶ in
     gfx/font/font.png (tile $ED) is 5 x 7, rows 2-3-4-5-4-3-2 wide: the cap
     height. Here: the marker is the HUD's 4 x 7 ▶ (cap height) in a lane of its
     own, 3 font px from the text; the rows pitch 18 font px for the 7 px
     capital (16 + a 2 px gap), 2.6 caps, close to Pokémon's 2.3; 16 when tight,
     exactly Pokémon's.
   - Lucas Bebber, "CSS CRT screen effect" (codepen.io/lbebber/pen/XJRdrV):
     scanlines 2 px apart (background-size 100% 2px: a clear row, a darker row);
     turn-off 0.55 s, a line by 60 % (scale 1.3 x 0.001, brightness x10) and a
     dot at 100 % (brightness x50); turn-on 4 s, the picture overbright and
     squashed for its first 3.5 to 11 % (140 to 440 ms). Here: the scanlines are
     every other art row; the power-off is 300 ms with the line at 60 % (180 ms)
     and the dot at the end, the picture brightening as it collapses; the
     power-on (deep links and other ways in; the zoom arrives lit) keeps the
     overbright band but opens in 200 ms.
   - Phosphors: P1 green peaks at 525 nm, written #33ff33 (one table), #4aff00,
     #00fa37, #08ff35 (others); P24 at 505 nm, #66ff66 (the phosphor table in
     publish.obsidian.md/xybre, "What Color Are Phosphors?"); the IBM 5151
     (Wikipedia, IBM 5151) used P39, green with a long persistence. Here: the
     build ramp is the same hue family at the palette's own lightness steps
     (no saturated #33ff33), and the persistence is one 80 ms afterglow step on
     the row the marker leaves.
   - Wikipedia, "Scan line": scan lines show "as alternating colored lines and
     black lines", especially for progressive signals below the tube's full
     vertical resolution (240p). Amiga Graphics Archive, "Display Technology:
     CRT" (amiga.lychesis.net): progressive 50 Hz modes skip interlace; its
     scanline overlay at 4x is one row at 50 %, two at 75 %, one at 100 %.
     Here: one row lit, one row a palette step darker, at the art pixel.
   - Stasis, "Messy Workstation" (pixeljoint.com/pixelart/44998.htm), 160 x 120,
     14 colours: the monitor's text is 1 px rows every second row (y 37, 39, 41,
     43), 5 to 11 px long from a 1 to 2 px margin, the brightest #6a7860 three
     steps over the screen's black. Here: the dates three to four steps over
     the ground, the titles four to five.
   - Sam's TV repair FAQ (repairfaq.org, S.E.R. FAQ, via a search on CRT
     collapse): "A single horizontal line means that you have lost vertical
     deflection"; on old sets the raster "would collapse to a spot which would
     then gradually fade away". Here: vertical first (to a line), then
     horizontal (to a dot), then the dot goes.
   Nothing from the first edition. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  const doc = document;
  const TOPIC = 'build';

  /* ------------------------------------------------------------ timing (ms) */
  const STEP_ON = 50;                       // power-on: four steps
  const ON = [0, 1 / 6, 1 / 2, 1];          // the band's height per step (0: the line)
  const LINE_MS = 40;                       // the menu, a line at a time
  const STEP_OFF = 60;                      // power-off: five steps, 300 ms
  const GLOW_MS = 80;                       // the afterglow on the row the marker leaves
  const ROLL = { speed: 13, core: 8, gap: 70 };   // rows a second, the band's rows, rows of pause

  /* the user just clicked or pressed a key (focus moves only then) */
  let lastInput = -1e9;
  doc.addEventListener('pointerdown', () => { lastInput = performance.now(); }, true);
  doc.addEventListener('keydown', () => { lastInput = performance.now(); }, true);

  V6.scene('terminal', { kind: 'room', topic: TOPIC, title: 'Laptop screen', fxIn: 'zoom', fxOut: 'zoom', create });

  function create(ctx) {
    const layer = ctx.layer;
    const P = V6.PAL, B = P.topic[TOPIC], DT = P.sky.day.tree;
    /* the ramp, dark to light (see the header) */
    const HEX = [P.slate[0], DT[0], B[0], DT[2], B[1], B[2], B[3]];
    const C = HEX.map(h => V6.col(h));
    const D = V6.data, tp = D.topic(TOPIC) || { name: 'Build', line: '', icon: 'bubble' };
    const entries = D.byTopic(TOPIC), list = entries.map(e => e.i);

    /* ------------------------------------------------------------ the menu */
    const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    const ink = (text, cls) => el('span', 'term-ink' + (cls ? ' ' + cls : ''), text);
    const ui = el('div', 'term-ui');
    HEX.forEach((h, k) => ui.style.setProperty('--g' + k, h));
    ui.style.setProperty('--spark', P.cream);
    const inner = el('div', 'term-in');
    const head = el('div', 'term-head term-ln');
    const iconBox = el('span', 'term-icon');
    iconBox.setAttribute('aria-hidden', 'true');
    const title = el('h2', 'term-title');
    title.id = 'term-title';
    title.tabIndex = -1;
    title.appendChild(ink(tp.name, 'term-hi'));
    head.append(iconBox, title);
    const line = el('p', 'term-line term-ln');
    line.appendChild(ink(tp.line));
    const rowsEl = el('ul', 'term-rows');
    rowsEl.setAttribute('role', 'list');
    rowsEl.setAttribute('aria-labelledby', 'term-title');
    const buttons = [], lines = [head, line];
    entries.forEach(e => {
      const li = el('li', 'term-li term-ln'), b = el('button', 'term-row');
      b.type = 'button';
      b.dataset.entry = e.i;
      b.append(ink(e.t, 'term-t'), el('span', 'term-lead'), ink(e.when, 'term-d'));
      li.appendChild(b); rowsEl.appendChild(li);
      buttons.push(b); lines.push(li);
    });
    const N = buttons.length;
    /* the archive and the way back stay in view below the list, which scrolls
       when the room is short */
    const foot = el('div', 'term-foot');
    [['See all of it in the archive', 'term-row--all'], ['Back to the pond', 'term-row--back']].forEach(([text, cls], j) => {
      const b = el('button', 'term-row term-ln ' + cls);
      b.type = 'button';
      b.appendChild(ink(text, 'term-t'));
      if (j === 0) { const a = ink('→', 'term-arrow'); a.setAttribute('aria-hidden', 'true'); b.appendChild(a); }   // as the panel's archive row
      foot.appendChild(b);
      buttons.push(b); lines.push(b);
    });
    const keys = el('p', 'term-keys term-ln');
    keys.setAttribute('aria-hidden', 'true');
    keys.appendChild(ink('↑ ↓ Choose · Enter Open · Esc Back'));
    lines.push(keys);
    foot.appendChild(keys);
    inner.append(head, line, rowsEl, foot);
    ui.appendChild(inner);
    layer.appendChild(ui);

    /* ----------------------------------------------------------- state */
    let W = V6.stage.W, H = V6.stage.H;
    let onScreen = false, phase = 'idle', t0 = 0, revealed = 0, wantFocus = false, leaving = false;
    let held = null;   // checking aid: inst._hold(ms) holds the way in or out at ms (null lets it go)
    let arrival = 'power';   // 'zoom': came in through the pond's zoom, the glass already lit; 'power': it powers on
    let lead = 0;            // ms of bare glass before the first menu line
    let shownEntry = null;   // the entry whose page is open over the screen (the route's)
    let chosen = 0, bed = null, exitTimer = 0, lastPX = -1, lastPY = -1;
    const glowTimers = new Map();
    const busy = () => !!(V6.ui && V6.ui.transitioning && V6.ui.transitioning());
    const now = () => performance.now();
    /* a click or a key just now (main.js's own clock when it has one) */
    const recentInput = () => (V6.ui && V6.ui.recentInput ? !!V6.ui.recentInput() : false) || now() - lastInput < 1500;

    /* ------------------------------------------------------------ layout
       The menu has its own font pixel, --u: the page's (--t) or larger, up to
       one and a half times, always a whole number of device pixels, the
       largest at which the whole menu fits (we are closer to this screen).
       The column goes where the HUD leaves room: across the middle, between
       the tabs and the variations; or, when the variations window is open at
       the bottom left, beside it down to the foot of the glass. It is a whole
       number of --u wide and sits on the page's --u grid in whole device
       pixels, so the type stays crisp and the leaders' dots line up from row
       to row. When titles and dates no longer fit side by side the rows stack
       (the date under the title); when nothing fits, the page's size, tighter
       gaps, and the list of entries scrolls (the archive and the way back
       stay in view under it). Phones: the page's size, from the top; on their
       side (or a laptop at 200 %) the topic's line goes, the dates stay beside
       the titles and the two ways on share a row, so the list has the height. */
    let iconAt = null;   // where the canvas draws the icon (art px)
    const fm = s => (V6.font && V6.font.measure ? V6.font.measure(s) : s.length * 6);
    const ROW_W = Math.max.apply(null, entries.map(e => fm(e.t) + fm(e.when))) + 10 + 6 + 6 + 5;   // lane, leader, margins, pad (font px)
    const MAX_W = 340;   // the column at most, font px
    function layout() {
      const st = V6.stage, px = st.px || 2, T = st.T || 2, dpr = st.dpr || 1;
      W = st.W; H = st.H;
      const snap = v => Math.round(v * dpr) / dpr;
      const vw = W * px, vh = H * px;
      const narrow = !!(window.matchMedia && matchMedia('(max-width: 759px)').matches);
      const short = narrow && innerHeight <= 520 && vw >= 560;
      const s = V6.ui && V6.ui.safe ? V6.ui.safe() : { top: 0, bottom: 0 };
      const mx = narrow ? 16 : 32, top = s.top * px + (narrow ? 6 : 12);
      const A = { x: mx, y: top, w: vw - 2 * mx, h: vh - s.bottom * px - (narrow ? 6 : 16) - top };
      let B = null;
      const vb = doc.getElementById('vars-body'), vt = doc.getElementById('vars-toggle');
      if (!narrow && vb && !vb.hidden && vb.getClientRects().length) {
        const r = vb.getBoundingClientRect(), r2 = vt ? vt.getBoundingClientRect() : r;
        if (r.top > vh / 2 && r.left < vw / 3) {
          const x = Math.max(r.right, r2.right) + 32;
          B = { x, y: top, w: vw - mx - x, h: vh - 16 - top };
        }
      }
      ui.classList.toggle('term-ui--narrow', narrow && !short);
      ui.classList.toggle('term-ui--short', short);
      const fit = (R, u, tight) => {
        ui.style.setProperty('--u', u + 'px');
        const w = Math.min(Math.floor(R.w / u) * u, MAX_W * u);
        ui.classList.toggle('term-ui--stack', (narrow && !short) || w / u < ROW_W);
        ui.classList.toggle('term-ui--tight', !!tight);
        inner.style.width = w + 'px';
        inner.style.maxHeight = 'none';
        return { R, u, w, h: inner.getBoundingClientRect().height, tight: !!tight };
      };
      const regions = B ? [A, B] : [A], base = Math.max(1, Math.round(T * dpr));
      let best = null;
      for (let d = narrow ? base : Math.floor(base * 1.5); d >= base && !best; d--) {
        for (const R of regions) {
          if (R.w < 200 * (d / dpr) || R.h <= 0) continue;
          const f = fit(R, d / dpr, false);
          if (f.h <= R.h) { best = f; break; }
        }
      }
      if (!best) {   // nothing fits whole: the page's size, tighter, the region that leaves least to scroll
        const a = fit(A, T, true), b = B && B.w >= 200 * T ? fit(B, T, true) : null;
        best = b && b.h - B.h < a.h - A.h ? b : a;
      }
      const R = best.R, u = best.u;
      fit(R, u, best.tight);   // the chosen one, on the page
      const onGrid = v => snap(Math.ceil(v / u - 0.001) * u);
      const ch = Math.min(best.h, R.h);
      inner.style.left = onGrid(R.x + (R.w - best.w) / 2) + 'px';
      // a little above the middle (the optical centre) when there is room; at the top on phones
      inner.style.top = onGrid(narrow || best.h >= R.h ? R.y : R.y + (R.h - ch) * 0.42) + 'px';
      inner.style.maxHeight = Math.max(u * 60, Math.floor(R.h / u) * u) + 'px';
      placeIcon();
    }
    /** the icon's art position: over its placeholder in the heading */
    function placeIcon() {
      const cv = doc.getElementById('screen');
      if (!cv || ui.hidden) { iconAt = null; return; }
      const r = iconBox.getBoundingClientRect(), c = cv.getBoundingClientRect(), px = V6.stage.px || 2;
      if (!r.width) { iconAt = null; return; }
      iconAt = { x: Math.round((r.left - c.left) / px), y: Math.round((r.top - c.top) / px) };
    }

    /* --------------------------------------------------- the glass, cached
       idx: the ground's ramp index per pixel (0 to 2): the lit rows a step over
       the dark ones, the vignette a step under, the rounded corners off. */
    let idx = null, base = null, vigW = 0, vigH = 0;
    function glass() {
      if (idx && vigW === W && vigH === H) return;
      vigW = W; vigH = H;
      idx = new Uint8Array(W * H);
      base = new Uint32Array(W * H);
      const cx = (W - 1) / 2, cy = (H - 1) / 2, R = Math.max(4, Math.min(10, Math.round(Math.min(W, H) / 30)));
      const d0 = 0.9, d1 = 1.16;   // the vignette starts at 90 % of the way to an edge and is dark by the corners
      for (let y = 0; y < H; y++) {
        const ny = Math.abs(y - cy) / (H / 2), ny4 = ny * ny * ny * ny, lit = (y & 1) === 0 ? 1 : 0;
        for (let x = 0; x < W; x++) {
          const k = y * W + x;
          // the rounded corner of the glass: off
          const qx = x < R ? R - x : x >= W - R ? x - (W - 1 - R) : 0, qy = y < R ? R - y : y >= H - R ? y - (H - 1 - R) : 0;
          if (qx && qy && qx * qx + qy * qy > R * R) { idx[k] = 0; base[k] = C[0]; continue; }
          const nx = Math.abs(x - cx) / (W / 2), d = Math.pow(nx * nx * nx * nx + ny4, 0.25);
          const v = d <= d0 ? 1 : d >= d1 ? 0 : (d1 - d) / (d1 - d0);
          const i = (v > V6.bay(x, y) ? 1 : 0) + lit;
          idx[k] = i; base[k] = C[i];
        }
      }
    }

    /* ------------------------------------------------- the icon, phosphor
       The topic's icon (icons.js) re-inked in the ramp by its lightness; the ink
       outline dropped (a screen draws light, not outlines). */
    let ico = null;
    function icon() {
      if (ico) return ico;
      const s = V6.icons && V6.icons.get ? V6.icons.get(tp.icon) : null;
      if (!s) return (ico = { w: 0, h: 0, px: [], halo: [] });
      const inkC = V6.col(P.ink), on = new Uint8Array(s.W * s.H), pix = [];
      for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) {
        const v = s.buf[y * s.W + x];
        if (!v || v === inkC) continue;
        const r = (v & 255) / 255, g = ((v >>> 8) & 255) / 255, b = ((v >>> 16) & 255) / 255;
        const lin = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
        const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
        const i = L > 0.75 ? 6 : L > 0.5 ? 5 : L > 0.25 ? 4 : L > 0.1 ? 3 : 1;
        on[y * s.W + x] = 1;
        pix.push(x, y, i);
      }
      // the halo: the pixels round the lit ones (4-neighbours), on a checker
      const halo = [];
      for (let y = -1; y <= s.H; y++) for (let x = -1; x <= s.W; x++) {
        const at = (X, Y) => X >= 0 && Y >= 0 && X < s.W && Y < s.H && on[Y * s.W + X];
        if (at(x, y)) continue;
        if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) halo.push(x, y);
      }
      return (ico = { w: s.W, h: s.H, px: pix, halo });
    }
    function drawIcon(g, X, Y, boost) {
      const I = icon(), b = g.buf;
      for (let k = 0; k < I.halo.length; k += 2) {
        const x = X + I.halo[k], y = Y + I.halo[k + 1];
        if (x < 0 || y < 0 || x >= W || y >= H || ((x + y) & 1)) continue;
        const j = y * W + x;
        b[j] = C[Math.min(6, idx[j] + 1 + boost)];
      }
      for (let k = 0; k < I.px.length; k += 3) {
        const x = X + I.px[k], y = Y + I.px[k + 1];
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        b[y * W + x] = C[Math.min(6, I.px[k + 2] + boost)];
      }
    }

    /* --------------------------------------------------------- drawing */
    function off(g) { g.buf.fill(C[0]); }
    /** the picture: the ground (boost steps brighter), the rolling band, the icon */
    function picture(g, t, boost, iconOn) {
      const b = g.buf;
      if (!boost) b.set(base);
      else for (let k = 0; k < b.length; k++) b[k] = C[Math.min(6, idx[k] + boost)];
      if (!boost && V6.motion && (phase === 'menu' || phase === 'reveal')) roll(b, t);
      if (iconOn && iconAt) drawIcon(g, iconAt.x, iconAt.y, boost);
    }
    /** the band that fills the dark scanlines as it rolls down (never over build[0],
        so every text colour keeps its contrast) */
    function roll(b, t) {
      const span = H + ROLL.gap, top = Math.floor((t * ROLL.speed) % span) - ROLL.core;
      for (let r = 0; r < ROLL.core; r++) {
        const y = top + r;
        if (y < 0 || y >= H || !(y & 1)) continue;   // the dark rows only: a flat band, no dither
        const o = y * W;
        for (let x = 0; x < W; x++) if (idx[o + x] < 2) b[o + x] = C[idx[o + x] + 1];
      }
    }
    /** a bright row across [x0, x1) with its checkered halo above and below */
    function beam(g, x0, x1, y, rows) {
      const b = g.buf;
      x0 = Math.max(0, x0); x1 = Math.min(W, x1);
      for (let r = 0; r < rows; r++) if (y + r >= 0 && y + r < H) b.fill(C[6], (y + r) * W + x0, (y + r) * W + x1);
      [y - 1, y + rows].forEach(hy => {
        if (hy < 0 || hy >= H) return;
        for (let x = x0 - 1; x <= x1; x++) if (x >= 0 && x < W && !((x + hy) & 1)) b[hy * W + x] = C[4];
      });
      // the ends of the beam take the halo too
      [x0 - 1, x1].forEach(hx => { if (hx >= 0 && hx < W) for (let r = 0; r < rows; r++) if (y + r >= 0 && y + r < H && !((hx + y + r) & 1)) b[(y + r) * W + hx] = C[4]; });
    }
    /** the band of picture between rows y0 and y1 (the rest of the glass off), its edges lit */
    function band(g, t, y0, y1, boost) {
      picture(g, t, boost, false);
      const b = g.buf;
      if (y0 > 0) b.fill(C[0], 0, Math.min(H, y0) * W);
      if (y1 < H) b.fill(C[0], Math.max(0, y1) * W, H * W);
      beam(g, 0, W, y0, 1);
      beam(g, 0, W, y1 - 1, 1);
    }
    /* the menu's text as bright dashes, measured when the collapse starts */
    let dashes = [];
    function measureDashes() {
      dashes = [];
      const cv = doc.getElementById('screen');
      if (!cv) return;
      const c = cv.getBoundingClientRect(), px = V6.stage.px || 2;
      ui.querySelectorAll('.term-ink').forEach(e => {
        const hi = e.classList.contains('term-hi') || (e.parentNode && e.parentNode.classList && e.parentNode.classList.contains('is-on'));
        for (const r of e.getClientRects()) {
          if (r.width < 1 || r.height < 1) continue;
          dashes.push({ x: Math.round((r.left - c.left) / px), w: Math.max(1, Math.round(r.width / px)), y: (r.top + r.height * 0.55 - c.top) / px, h: (r.height * 0.58) / px, hi });
        }
      });
      if (iconAt) { const I = icon(); dashes.push({ x: iconAt.x, w: I.w, y: iconAt.y + I.h / 2, h: I.h * 0.8, hi: true }); }
    }
    function drawDashes(g, s, cy) {
      const b = g.buf;
      dashes.forEach(d => {
        const h = Math.max(1, Math.round(d.h * s)), y = Math.round(cy + (d.y - cy) * s - h / 2);
        const x0 = Math.max(0, d.x), x1 = Math.min(W, d.x + d.w);
        for (let r = 0; r < h; r++) if (y + r >= 0 && y + r < H && x1 > x0) b.fill(C[d.hi ? 6 : 5], (y + r) * W + x0, (y + r) * W + x1);
      });
    }

    /* ------------------------------------------------------- the menu's state */
    function setLines(n) {
      lines.forEach((e, k) => e.classList.toggle('term-off', k >= n));
      revealed = n;
    }
    function choose(k, o) {
      o = o || {};
      k = Math.max(0, Math.min(buttons.length - 1, k));
      if (k === chosen && buttons[k].classList.contains('is-on')) return;
      const prev = chosen;
      chosen = k;
      buttons.forEach((b, j) => b.classList.toggle('is-on', j === k));
      if (prev !== k && prev >= 0 && prev < buttons.length && V6.motion && !o.still) afterglow(buttons[prev]);
      if (o.sound) V6.sound.play('term.move');
    }
    /** the phosphor fading: one dim step on the row the marker left */
    function afterglow(b) {
      clearTimeout(glowTimers.get(b));
      b.classList.add('was-on');
      glowTimers.set(b, setTimeout(() => { b.classList.remove('was-on'); glowTimers.delete(b); }, GLOW_MS));
    }
    function step(key) {
      const n = buttons.length;
      const k = key === 'Home' ? 0 : key === 'End' ? n - 1 : (chosen + (key === 'ArrowUp' ? -1 : 1) + n) % n;
      choose(k, { sound: true });
      buttons[k].focus();   // into view inside the list if it scrolls
    }
    function activate(k) {
      if (!onScreen || leaving) return;
      if (phase === 'power' || phase === 'reveal') finish();   // a quick visitor: the menu at once, then act
      if (phase !== 'menu') return;
      const b = buttons[k];
      if (!b) return;
      choose(k, { still: true });
      if (k === buttons.length - 1) { powerOff(); return; }
      if (doc.activeElement !== b) b.focus({ preventScroll: true });   // the entry page returns focus here
      V6.sound.play('term.select');
      if (k === N) V6.go({ view: 'archive', topic: TOPIC });
      else V6.go({ entry: list[k] }, { list: list.slice() });
    }
    function focusChosen() {
      const a = doc.activeElement;
      if (!wantFocus) return;
      wantFocus = false;
      if (a && a !== doc.body && !ui.contains(a)) return;   // the visitor is elsewhere already (a dialog, the HUD)
      buttons[chosen].focus({ preventScroll: true });
    }

    buttons.forEach((b, k) => {
      b.addEventListener('click', () => activate(k));
      b.addEventListener('focus', () => { if (k !== chosen) choose(k, { sound: phase === 'menu' && performance.now() - lastInput < 300 }); });
      // hover moves the marker; synthetic moves after a scroll (same point) do not
      b.addEventListener('pointermove', ev => {
        if (ev.pointerType === 'touch' || (ev.clientX === lastPX && ev.clientY === lastPY)) return;
        lastPX = ev.clientX; lastPY = ev.clientY;
        if (phase !== 'menu' || k === chosen) return;
        choose(k, { sound: true });
        if (ui.contains(doc.activeElement)) b.focus({ preventScroll: true });
      });
    });
    ui.addEventListener('keydown', ev => {
      const k = ev.key;
      if (/^(Arrow(Up|Down)|Home|End)$/.test(k)) {
        ev.preventDefault(); ev.stopPropagation();
        if (phase === 'menu') step(k);
      } else if (k === 'Escape') {
        ev.preventDefault(); ev.stopPropagation();
        powerOff();
      }
    });

    /* ------------------------------------------------------- the phases */
    /** the way in once no transition runs: lit at once after the zoom, else the power-on */
    function wayIn() { if (arrival === 'zoom') startLit(); else startPower(); }
    function startPower() {
      if (!onScreen) return;
      layout();
      setLines(0);
      if (!V6.motion) { finish(); return; }
      phase = 'power'; t0 = now();
      V6.fps = 60;
      V6.sound.play('term.on');
    }
    /** through the zoom the pond's screen was already lit: no power-on, the
        same lit glass at once, then the menu a line at a time after one tick */
    function startLit() {
      if (!onScreen) return;
      layout();
      setLines(0);
      if (!V6.motion) { finish(); return; }
      V6.fps = 60;
      startReveal(LINE_MS);
    }
    function startReveal(wait) {
      phase = 'reveal'; t0 = now(); lead = wait || 0;
      if (!lead) showLine(0);
    }
    function showLine(k) {
      setLines(k + 1);
      V6.sound.play('term.key');
    }
    /** the screen as it is when everything has come up */
    function finish() {
      if (!onScreen) return;
      phase = 'menu';
      V6.fps = 30;
      setLines(lines.length);
      choose(chosen, { still: true });
      placeIcon();
      focusChosen();
    }
    function powerOff() {
      if (!onScreen || leaving) return;
      leaving = true;
      V6.sound.play('term.off');
      if (!V6.motion) { exit(); return; }
      measureDashes();
      phase = 'down'; t0 = now();
      V6.fps = 60;
      ui.classList.add('term-ui--flash');
      clearTimeout(exitTimer);
      // in case frames stop (a hidden tab), leave anyway (not while a check holds the step)
      const safety = () => { if (held !== null) exitTimer = setTimeout(safety, 200); else exit(); };
      exitTimer = setTimeout(safety, STEP_OFF * 5 + 400);
    }
    function exit() {
      clearTimeout(exitTimer);
      if (!onScreen || V6.active() !== 'terminal') return;
      phase = 'dark';
      ui.classList.add('term-ui--gone');
      V6.leave({ topic: null });
    }

    /* ------------------------------------------------------- the instance */
    const inst = {
      ownsPanel: true,
      cardList: () => list.slice(),
      /* checking aids (tools/v6-capture.mjs plans): replay the way in, or start
         the way out, and hold either at ms */
      _hold(ms) { if (ms === null || ms === undefined) { if (held !== null) t0 = now() - held; held = null; } else held = +ms; },
      _replay(which) { if (!onScreen) return; if (which === 'off') { leaving = false; powerOff(); } else { leaving = false; ui.classList.remove('term-ui--flash', 'term-ui--gone'); startPower(); } },
      show(view, params, info) {
        if (info && info.enter) {
          onScreen = true; leaving = false;
          clearTimeout(exitTimer);
          ui.classList.remove('term-ui--flash', 'term-ui--gone');
          wantFocus = !!info.from || recentInput();
          // through the zoom from the pond (its laptop screen lit): the glass is on already
          arrival = V6.motion && busy() && info.from === 'pond' ? 'zoom' : 'power';
          chosen = 0;
          buttons.forEach((b, j) => b.classList.toggle('is-on', j === 0));
          if (bed) bed.stop(0);
          bed = V6.sound.loop('amb.term');
          rowsEl.scrollTop = 0;
          setLines(0);
          layout();
          if (!V6.motion) finish();
          else if (busy()) { phase = 'wait'; t0 = now(); }
          else startPower();
        }
        // an entry page opened by the route marks its row behind it
        const entry = params && params.entry !== null && params.entry !== undefined ? params.entry : null;
        if (entry !== null) {
          const k = list.indexOf(entry);
          if (k >= 0 && k !== chosen) choose(k, { still: true });
        } else if (shownEntry !== null && !(info && info.enter)) {
          // the page closed. main.js gives the focus back to the row that opened
          // it; a page that came with the link had no opener, so its row takes it
          // (rather than the tab main.js falls back to)
          requestAnimationFrame(() => {
            const a = doc.activeElement;
            if (!onScreen || phase !== 'menu' || ui.contains(a)) return;
            if (a === doc.body || !a || (a.matches && a.matches('.tab[aria-current="page"]') && recentInput())) buttons[chosen].focus({ preventScroll: true });
          });
        }
        shownEntry = entry;
      },
      hide() {
        onScreen = false; phase = 'idle'; leaving = false; wantFocus = false; shownEntry = null; held = null;
        clearTimeout(exitTimer);
        glowTimers.forEach(id => clearTimeout(id)); glowTimers.clear();
        buttons.forEach(b => b.classList.remove('was-on'));
        if (bed) { bed.stop(0.4); bed = null; }
        V6.fps = 30;
      },
      resize() { if (onScreen) layout(); },
      pointer(e) {
        if (!onScreen) return;
        // a click on the glass finishes the power-on (not the click that ended the zoom)
        if (e.type === 'down' && (phase === 'power' || phase === 'reveal') && now() - t0 > 40) finish();
      },
      key(ev) {
        if (!onScreen) return false;
        const k = ev.key;
        if (phase === 'wait' || phase === 'idle') return false;
        if (phase === 'power' || phase === 'reveal') {
          if (k === 'Escape') { powerOff(); return true; }
          if (/^(Shift|Control|Alt|Meta|Tab|CapsLock)$/.test(k) || now() - t0 < 40) return false;
          finish();
          return true;
        }
        if (phase !== 'menu') return k === 'Escape';
        if (/^(Arrow(Up|Down)|Home|End)$/.test(k)) { step(k); return true; }
        if (k === 'Enter' || k === ' ') { activate(chosen); return true; }
        if (k === 'Escape') { powerOff(); return true; }
        return false;
      },
      frame(g, t) {
        if (g.W !== W || g.H !== H) { W = g.W; H = g.H; }
        glass();
        const ms = held !== null && (phase === 'power' || phase === 'down') ? held : now() - t0, cy = H >> 1;
        if (phase === 'wait' && !busy()) wayIn();
        if (phase === 'power' && ms >= STEP_ON * ON.length) startReveal();
        if (phase === 'reveal') {
          const e = now() - t0 - lead, n = e < 0 ? 0 : Math.min(lines.length, 1 + Math.floor(e / LINE_MS));
          while (revealed < n) showLine(revealed);
          if (revealed >= lines.length) finish();
        }
        switch (phase) {
          case 'power': {
            const k = Math.min(ON.length - 1, Math.floor(ms / STEP_ON)), s = ON[k];
            if (!s) { off(g); beam(g, 0, W, cy, 1); break; }
            if (s >= 1) { picture(g, t, 1, false); break; }
            const hh = Math.max(2, Math.round((H / 2) * s));
            band(g, t, cy - hh, cy + hh, 2);
            break;
          }
          case 'down': {
            const k = Math.floor(ms / STEP_OFF);
            if (k === 0) { picture(g, t, 1, true); break; }   // the picture overexposed (the HTML flashed)
            ui.classList.add('term-ui--gone');
            if (k === 1) {
              const hh = Math.max(2, Math.round(H / 6));
              band(g, t, cy - hh, cy + hh, 2);
              drawDashes(g, hh / (H / 2), cy);
              break;
            }
            off(g);
            if (k === 2) beam(g, 0, W, cy, 1);
            else if (k === 3) { const hw = Math.max(3, Math.round(W / 6)); beam(g, (W >> 1) - hw, (W >> 1) + hw, cy, 1); }
            else if (k === 4) {   // the spot: one lit pixel, its halo the four round it
              const x = W >> 1, b = g.buf;
              b[cy * W + x] = C[6];
              [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => { if (cy + dy >= 0 && cy + dy < H) b[(cy + dy) * W + x + dx] = C[4]; });
            } else { phase = 'dark'; setTimeout(exit, 0); }   // leave outside the frame being drawn
            break;
          }
          case 'reveal': case 'menu':
            picture(g, t, 0, revealed > 0);
            break;
          default:
            // while the zoom runs: the lit glass when it came through the zoom (its last
            // step is the pond's lit screen), else off; off after the way out
            if (phase === 'wait' && arrival === 'zoom') picture(g, t, 0, false); else off(g);
        }
      }
    };
    V6.on('transition', e => { if (e && e.phase === 'end' && onScreen && phase === 'wait') wayIn(); });
    V6.on('safe', () => { if (onScreen) layout(); });
    V6.on('motion', on => { if (!on && onScreen) { if (phase === 'down') exit(); else if (phase === 'power' || phase === 'reveal' || phase === 'wait') finish(); } });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(() => { if (onScreen) layout(); });
    return inst;
  }
})();
