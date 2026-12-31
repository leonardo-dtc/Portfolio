// Splash page: six stories, one scroll, one sheet of paper at the end.
import * as T from './three.min.js';
import { Ink, G, clamp, mix, ss, out, inout } from './ink.js';
import { loadFigs } from './figs.js';
import { Panel, Sheet, box } from './page.js';
import { Sound } from './sound.js';
import { backdrop, camera, pal, BRUSH } from './kit.js';
import s0 from './s0.js'; import s1 from './s1.js'; import s2 from './s2.js'; import s3 from './s3.js'; import s4 from './s4.js'; import s5 from './s5.js'; import s6 from './s6.js';

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], root = document.documentElement, body = document.body;
const calmQ = matchMedia('(prefers-reduced-motion:reduce)'); let calm = calmQ.matches; calmQ.addEventListener?.('change', e => calm = e.matches);
const MAKE = [s0, s1, s2, s3, s4, s5, s6], KIND = [0, 1, 0, 2, 3, 4], sound = new Sound(), sections = $$('.story');
// a chapter with data-cover stays closed, and does not give itself away, until somebody asks for it
const cover = (() => {
  const e = $('.story[data-cover]'); if (!e) return { i: 0, on: false }; const i = sections.indexOf(e) + 1, title = $('.name', e).firstChild.textContent, box = $('.cover', e), els = [$(`nav a[data-n="${i}"] .nm`), $(`.slots a[data-slot="${i - 1}"]`)];
  const c = { i, title: e.dataset.cover, box, on: true, open() { c.on = false; c.title = title; e.classList.add('shown'); e.setAttribute('aria-labelledby', $('.name', e).id); els.forEach(x => x && (x.textContent = title)); e.tabIndex = -1; e.focus({ preventScroll: true }); c.after?.(); } };
  els.forEach(x => x && (x.textContent = c.title)); $('button', box).addEventListener('click', c.open); return c;
})();
function flat() { body.classList.add('flat'); $$('.still').forEach(i => { i.src = i.dataset.src; i.loading = 'lazy'; }); $$('.cap,.name').forEach(e => e.classList.add('on')); window.site = { flat: true, hold() {}, tick() {}, draw() {} }; }

let renderer; try { renderer = new T.WebGLRenderer({ canvas: $('#gl'), antialias: false, alpha: true, powerPreference: 'high-performance' }); if (!renderer.capabilities.maxTextures || !renderer.getContext().getExtension('EXT_color_buffer_float') && !renderer.getContext().getExtension('EXT_color_buffer_half_float')) throw 0; } catch (e) { renderer = null; }
if (!renderer || /flat/.test(location.search)) flat(); else run();

function run() {
  renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.info.autoReset = false;
  const ink = new Ink(renderer), PAPER = new T.Color().setStyle('#fbfaf5', T.LinearSRGBColorSpace), INK = new T.Color().setStyle('#0e0e10', T.LinearSRGBColorSpace), sheet = new Sheet(renderer, PAPER, INK), panels = Array.from({ length: 9 }, (_, i) => new Panel(i + 1, PAPER, INK)); panels.forEach(p => sheet.scene.add(p.m));
  const small = Math.min(innerWidth, innerHeight) < 600 || matchMedia('(pointer:coarse)').matches && innerWidth < 900;
  const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o }), RA = rt(), RB = rt(), RI = rt(), front = Array.from({ length: 6 }, () => rt()), back = Array.from({ length: 6 }, () => rt()), pageA = rt(), pageB = rt(), tiny = rt();
  let W = 1, H = 1, F = { x: 0, y: 0, w: 1, h: 1 }, dpr = 1, q = 1, wide = true, mt = 58, mb = 56, mx = 40, tops = [], hs = [], y = scrollY, t = 0, bt = 0, paused = false, held = false, figs = false, born = 0, jump = 0, jumpTo = 0, dir = 0, idleT = 0, lite = 0, frameN = 0;
  const sideQ = matchMedia('(max-height:600px) and (min-aspect-ratio:13/10)'), sideText = () => sideQ.matches; // short wide windows: the words stand beside the page
  const scenes = [], P = { x: 0, y: 0, nx: 0, ny: 0, mx: 0, my: 0, type: 'mouse', inside: false }, st = Array.from({ length: 7 }, () => ({ p: 0, h: 0, b: 0, on: false, hx: 0, hy: 0, mx: 0, my: 0, t: 0, aspect: 1.6, calm, hold: 0, go: false, bt: 0, hh: 0 }));
  const real = i => scenes[i] || (i === 0 || figs ? (scenes[i] = MAKE[i]({ small })) : null);
  // what stands in for a closed chapter: a panel somebody has painted over
  const closed = (() => { if (!cover.on) return null; const scene = new T.Scene(), cam = camera(); backdrop(scene, {}, `float a=q.y*1.25+q.x*.34+sin(q.x*2.1)*.05,b=q.x*.8,s=strokes(a,b,64.),e=abs(a+(N(vec2(b*.5,.3)).x-.5)*.16);col=0.;I=9.;if(s>.66-.16*smoothstep(.30,.62,e))I=-9.;else if(s>.585&&e<.36){I=-9.;col=2.;}if(e>.60+.10*N(vec2(b*2.,.7)).y)I=-9.,col=0.;`, BRUSH); return { scene, cam, look: { pal: pal('#fbf9f2', '#13120f', '#e9a52b', '#2f64a8'), L: camera().position.clone().set(0, 1, 0), amb: 0, w: 1.6, scr: 0 }, keys: [], insets: [], step() {} }; })();
  const get = i => cover.on && i === cover.i ? closed : real(i);
  cover.after = () => { const i = cover.i; Object.assign(st[i], { p: 0, h: 0, b: 0, bt: 0, hh: 0, go: false, hold: 0, pe: undefined }); slotS.forEach(l => l[i - 1].done = false); sp.fresh = 0; measure(); scrollTo({ top: yFor(i, .13), behavior: 'instant' }); y = scrollY; tick.y = y; jump = 0; words.l = -1; };

  /* ---------- the sheet with all six ---------- */
  const SL = [[[.030, .050], [.392, .042], [.352, .492], [.030, .500]], [[.412, .042], [.690, .036], [.652, .484], [.372, .491]], [[.710, .036], [.970, .046], [.970, .478], [.672, .483]], [[.030, .528], [.300, .521], [.338, .952], [.030, .944]], [[.320, .520], [.590, .514], [.626, .958], [.358, .952]], [[.610, .513], [.970, .504], [.970, .950], [.646, .958]]];
  const SP = [[[.04, .028], [.515, .024], [.472, .318], [.04, .324]], [[.55, .023], [.96, .029], [.96, .310], [.507, .317]], [[.04, .346], [.44, .340], [.492, .634], [.04, .640]], [[.475, .339], [.96, .332], [.96, .626], [.527, .633]], [[.04, .662], [.53, .656], [.488, .972], [.04, .968]], [[.565, .655], [.96, .648], [.96, .970], [.523, .973]]];
  let pg = { x: 0, y: 0, w: 1, h: 1 }, slots = SL; const sp = { k: 0, turn: 0, to: 0, v: 0, lift: 0, drag: null, i: 0, dive: null, hover: -1, hv: Array(6).fill(0), rr: 0, fresh: 0 };
  const FR = [{ p: .78, h: .50, b: 0 }, { p: .97, h: 1, b: 1 }, { p: .97, h: 1, b: 1 }, { p: 1, h: 1, b: 1 }, { p: .80, h: 1, b: 0 }, { p: 1, h: 1, b: 1 }], BK = Array.from({ length: 6 }, () => ({ p: .112 })).map(o => ({ h: 0, b: 0, ...o })), slotS = [FR, BK].map(l => l.map(o => ({ ...o, on: false, hx: .4, hy: .4, mx: 0, my: 0, t: 0, aspect: 1, calm, acc: 0 })));

  const TR = () => H * .75;
  // chapter and how far into it, noted on every step while the window keeps its size: by the time a turn of the phone is reported the browser has already moved the scroll
  let place = [0, 0]; const measure = () => { tops = [0, ...sections.map(e => e.offsetTop), $('#spread').offsetTop]; hs = tops.map((a, i) => (tops[i + 1] ?? root.scrollHeight) - a); };
  function note(at) { if (root.clientWidth !== size.w || innerHeight !== size.ih || performance.now() - (size.at || -1e9) < 250) return; let n0 = 0; for (let n = 1; n <= 7; n++) if (at >= tops[n] - (n < 7 ? TR() * .5 : H * .5)) n0 = n; place = [n0, n0 === 7 ? clamp((at - tops[7]) / Math.max(1, hs[7] - H)) : local(n0, at)]; }
  function size() {
    const ow = size.w, oh = size.H, [n0, f0] = place, nw = root.clientWidth, nh = innerHeight; W = nw; const tall = $('#view').clientHeight; H = small && Math.abs(nh - H) < 130 && nw === size.w ? H : nh; size.w = nw; size.ih = nh; const cs = getComputedStyle(root); mt = parseFloat(cs.getPropertyValue('--mt')); mb = parseFloat(cs.getPropertyValue('--mb')); mx = clamp(W * .042, 12, 68); F = { x: mx, y: mt, w: W - mx * 2, h: H - mt - mb }; wide = W / H > 1.02; slots = wide ? SL : SP;
    dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75) * q; renderer.setPixelRatio(dpr); renderer.setSize(W, Math.max(H, tall), false); size.vh = Math.max(H, tall); const c = $('#gl'); c.style.height = size.vh + 'px';
    const w = Math.round(F.w * dpr), h = Math.round(F.h * dpr); RA.setSize(w, h); RB.setSize(w, h);
    const en = $('.end'), side = sideText(), col = side ? W >= 1100 ? 312 : 162 : 0, eh = (en.style.display = 'block', getComputedStyle(en).position === 'absolute' ? en.offsetHeight + 6 : 0), aw = W - mx * 2 - (side ? col : wide ? 0 : 12), ah = (en.style.display = '', root.style.setProperty('--eh', eh + 'px'), H - mt - mb - eh) - (side ? 26 : wide ? 50 + 72 : 42 + 122), a = wide ? clamp(aw / ah, 1.4, 2) : clamp(aw / ah, .6, .84), pw = Math.min(aw, ah * a), ph = pw / a; pg = { x: (W - pw) / 2 + (col === 162 ? col / 2 : 0), y: mt + (side ? 2 : wide ? 50 : 40) + (ah - ph) / 2, w: pw, h: ph }; pageA.setSize(Math.round(pw * dpr), Math.round(ph * dpr)); pageB.setSize(Math.round(pw * dpr), Math.round(ph * dpr));
    slots.forEach((s, i) => { const b = box(s); [front, back].forEach(l => l[i].setSize(Math.max(8, Math.round(b.w * pw * dpr)), Math.max(8, Math.round(b.h * ph * dpr)))); }); size.gen = (size.gen || 0) + 1;
    measure(); links(); st[0].hz = ($('.title p').getBoundingClientRect().bottom + scrollY + 22 - F.y) / F.h;
    size.H = H; if (ow && (ow !== W || oh !== H)) { size.at = performance.now(); const to = n0 === 7 ? tops[7] + f0 * (hs[7] - H) : n0 ? yFor(n0, f0) : f0 * (tops[1] - TR() * .35); scrollTo({ top: to, behavior: 'instant' }); y = scrollY; jump = 0; } // turning the phone or resizing keeps your place
  }
  function links() { $$('.slots a').forEach((a, i) => { const b = box(slots[i]); Object.assign(a.style, { left: pg.x + b.x * pg.w + 'px', top: pg.y + b.y * pg.h + 'px', width: b.w * pg.w + 'px', height: b.h * pg.h + 'px' }); }); }
  addEventListener('resize', size); new ResizeObserver(() => { clearTimeout(size.t); size.t = setTimeout(size, 60); }).observe(body);

  // where in a chapter the scroll is
  const local = (i, y) => i === 0 ? clamp(y / Math.max(1, tops[1] - TR() * .35)) : clamp((y - tops[i] + TR() * .5) / hs[i]), yFor = (i, p) => tops[i] - TR() * .5 + p * hs[i];
  const spreadK = y => clamp((y - tops[7] + H * .30) / (H * 1.35));

  /* ---------- your hand ---------- */
  const btns = $$('.hold'), /* a caption's place: data-a and data-b along the chapter, data-h along the hold, data-q along what follows it */ caps = sections.map(s => $$('.cap', s).map(e => { const v = (k, d) => (e.dataset[k] || d).split(' ').map(Number); return { e, a: +(e.dataset.a ?? -1), b: +(e.dataset.b ?? 2), h: v('h', '0 1'), q: v('q', '0 .04') }; })), names = $$('.name'), nav = $$('nav a'), where = $('#where'), stick = $('.stick');
  let inkT = 0, grab = null; // { i, id, key }
  const active = () => { for (let i = 1; i <= 6; i++) if (btns[i - 1].classList.contains('on')) return i; return 0; };
  const start = (i, k) => { if (grab || !i) return; grab = { i, ...k }; st[i].on = true; btns[i - 1].classList.add('down'); body.classList.add('held'); if (k.key) { st[i].hx = .35; st[i].hy = .3; } sound.hit(.6, 300); };
  const stop = () => { if (!grab) return; const s = st[grab.i]; s.on = false; btns[grab.i - 1].classList.remove('down'); body.classList.remove('held'); if (scenes[grab.i]?.hold.release && s.hold > .25) { s.go = true; sound.hit(1, 700); } grab = null; };
  const point = e => { P.x = e.clientX; P.y = e.clientY; P.type = e.pointerType; P.nx = clamp((e.clientX - F.x) / F.w * 2 - 1, -1.1, 1.1); P.ny = clamp(1 - (e.clientY - F.y) / F.h * 2, -1.1, 1.1); P.inside = Math.abs(P.nx) < 1 && Math.abs(P.ny) < 1; if (grab && !grab.key) { st[grab.i].hx = P.nx; st[grab.i].hy = P.ny; } };
  let pend = null; const drop = () => { if (pend) clearTimeout(pend.t); pend = null; };
  btns.forEach((b, i) => { b.addEventListener('touchmove', e => { if (grab && !grab.key && e.cancelable) e.preventDefault(); }, { passive: false });
    b.addEventListener('pointerdown', e => { if (e.button) return; if (e.pointerType === 'touch') { drop(); const { pointerId: id, clientX: x, clientY: y0 } = e; const go = () => { drop(); if (!b.classList.contains('on')) return; start(i + 1, { id }); point({ clientX: x, clientY: y0, pointerType: 'touch' }); }; pend = { id, x, y: y0, at: e.timeStamp, go, t: setTimeout(go, 150) }; return; } e.preventDefault(); b.focus({ preventScroll: true }); point(e); try { b.setPointerCapture(e.pointerId); } catch (_) {} start(i + 1, { id: e.pointerId }); point(e); }); b.addEventListener('contextmenu', e => e.preventDefault()); });
  addEventListener('pointermove', e => { if (pend && pend.id === e.pointerId) { if (e.timeStamp - pend.at >= 150) pend.go(); else if (Math.abs(e.clientY - pend.y) > 10) drop(); } point(e); dragMove(e); }, { passive: true });
  addEventListener('pointerdown', e => { if (e.button || e.target.closest('button,nav,header,footer')) return; point(e); if (onSpread() && dragStart(e)) return; if (e.target.closest('a')) return; if (e.pointerType === 'mouse' && P.inside) { const i = active(); if (i) { getSelection()?.removeAllRanges(); start(i, { id: e.pointerId }); point(e); } } });
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => { if (pend && pend.id === e.pointerId) drop(); if (grab && grab.id === e.pointerId) stop(); dragEnd(e); }));
  addEventListener('click', e => { if (e.target.closest('a,button')) return; if (cur.i === 0 && cur.k < .3 && P.inside && scenes[0] && st[0].p < .5) { scenes[0].fall(P.nx, Math.max(P.ny, -.15), .8); inkT = 4; } });
  let tap = 0; // a tap of Space pages down as it does anywhere else; keeping it pressed is the hold
  addEventListener('keydown', e => { if (e.key === 'Escape') stop(); const f = document.activeElement, i = active(); if (e.code === 'Space' && i && f === btns[i - 1]) { e.preventDefault(); if (!e.repeat) start(i, { key: true }); }
    else if (e.code === 'Space' && i && (f === body || !f || f === sections[i - 1])) { e.preventDefault(); if (!e.repeat && !tap) tap = setTimeout(() => { tap = 0; if (active() === i) start(i, { key: true }); }, 250); } else if (e.key === 'Enter' && f === btns[i - 1]) { e.preventDefault(); if (!e.repeat) start(i, { key: true }); } if (grab?.key && /^Arrow/.test(e.key)) { e.preventDefault(); const s = st[grab.i]; if (e.key === 'ArrowLeft') s.hx -= .12; if (e.key === 'ArrowRight') s.hx += .12; if (e.key === 'ArrowUp') s.hy += .12; if (e.key === 'ArrowDown') s.hy -= .12; s.hx = clamp(s.hx, -1, 1); s.hy = clamp(s.hy, -1, 1); } });
  addEventListener('keyup', e => { if (tap && e.code === 'Space') { clearTimeout(tap); tap = 0; e.preventDefault(); scrollBy({ top: (e.shiftKey ? -.85 : .85) * innerHeight, behavior: calm ? 'instant' : 'smooth' }); return; } if (grab?.key && (e.code === 'Space' || e.key === 'Enter')) { e.preventDefault(); stop(); } }); addEventListener('blur', () => { clearTimeout(tap); tap = 0; drop(); stop(); });

  /* ---------- lifting and turning the page ---------- */
  const onSpread = () => sp.k >= 1 && !sp.dive, turnB = $('#turn'), TXT = $('.turn p').textContent;
  const dragStart = e => { const r = (e.clientX - pg.x) / pg.w; if (r < 0 || r > 1 || e.clientY < pg.y || e.clientY > pg.y + pg.h) return false; sp.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, k: sp.turn, moved: false }; if (sp.turn < .01 || sp.turn > .99) sp.top = (e.clientY - pg.y) / pg.h < .5; return true; };
  const dragMove = e => { const d = sp.drag; if (!d || d.id !== e.pointerId) return; const dx = e.clientX - d.x; if (!d.moved && Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(e.clientY - d.y)) { d.moved = sp.to < .5 ? dx < 0 : dx > 0; if (d.moved) sound.page(); } if (d.moved) sp.want = clamp(d.k - dx / (pg.w * 1.55)); };
  const dragEnd = e => { const d = sp.drag; if (!d || d.id !== e.pointerId) return; sp.drag = null; if (d.moved) { const n = d.k < .5 ? sp.want > .14 : sp.want > .86; sp.skip = performance.now(); setTurn(n ? 1 : 0); } };
  const setTurn = v => { if (sp.to !== v && !sp.drag) sound.page(); sp.to = v; sp.want = v; turnB.textContent = v ? 'Turn it back' : 'Turn the page'; $('.turn p').textContent = v ? 'This is how they began. Press a panel to start from there.' : TXT; };
  turnB.addEventListener('click', () => { sp.top = false; setTurn(sp.to ? 0 : 1); });
  $$('.slots a').forEach((a, i) => { a.draggable = false; a.addEventListener('dragstart', e => e.preventDefault()); a.addEventListener('click', e => { e.preventDefault(); if (performance.now() - (sp.skip || -1e9) < 350) return; dive(i); }); a.addEventListener('pointerenter', () => sp.hover = i); a.addEventListener('pointerleave', () => { if (sp.hover === i) sp.hover = -1; }); a.addEventListener('focus', () => sp.hover = i); a.addEventListener('blur', () => { if (sp.hover === i) sp.hover = -1; }); });
  function dive(i) { sp.i = i; const s = (sp.to ? BK : FR)[i]; const shut = cover.on && i + 1 === cover.i; sp.dive = { i, k: 0, p: shut ? .6 : Math.min(s.p, .93), h: shut ? 0 : s.h, b: shut ? 0 : s.b }; sound.page(); if (calm) land(); }
  function land() { const d = sp.dive, i = d.i + 1, s = st[i]; sp.dive = null; sp.i = 5; s.back = false; Object.assign(s, { p: d.p, hh: d.b > 0 ? 1 : Math.min(d.h, .95), h: d.h, bt: d.b, b: d.b, go: d.b > 0 }); s.keep = performance.now(); scrollTo({ top: yFor(i, d.p), behavior: 'instant' }); y = scrollY; jump = 0; sections[i - 1].tabIndex = -1; sections[i - 1].focus({ preventScroll: true }); setTurn(0); sp.turn = 0; }

  /* ---------- one step ---------- */
  let cur = { i: 0, k: 0 }, queue = [];
  // the moment has been played: use up the scroll it would have taken, unseen, so the next notch turns the page
  const STILL = 40, LAND = .935, fingers = new Set(); addEventListener('touchstart', e => { for (const f of e.changedTouches) fingers.add(f.identifier); }, { passive: true }); ['touchend', 'touchcancel'].forEach(n => addEventListener(n, e => { for (const f of e.changedTouches) fingers.delete(f.identifier); if (!e.touches.length) fingers.clear(); }, { passive: true }));
  function carry(i) { const to = yFor(i, i === 6 ? 1 : LAND); if (scrollY >= to - 2) return; scrollTo({ top: to, behavior: 'instant' }); y = scrollY; tick.y = y; }
  function hands(dt, i, sc) {
    const s = st[i], c = sc.hold; if (!c) return; const raw = s.p, D = calm ? c.calm ?? 6 : 1;
    if (raw < c.p[0] - .05 && !s.on) { s.hh = s.bt = 0; s.go = false; s.hold = 0; }
    if (dir < 0 && raw < c.end[1] && s.bt > 0 && performance.now() - (s.keep || -1e9) > 900) s.back = true; if (s.on || dir > 0) s.back = false;
    if (s.back) { s.go = false; s.bt = Math.max(0, s.bt - dt * 1.8); if (!s.bt) { s.back = false; s.hh = Math.min(s.hh, .75); } } else if (s.bt > 0) s.go = true; // going back unwinds it
    if (c.release) { if (s.on) s.hold += dt; if (s.go) s.bt = Math.min(1, s.bt + dt * D / c.time); s.h = s.on ? 1 : 0; }
    else { if (s.on) s.hh = Math.min(1, s.hh + dt * c.rate * (calm ? 1.6 : 1)); else if (s.hh < 1 && !s.bt) s.hh = Math.max(0, s.hh - dt * .22); if (s.hh >= 1 && !s.go) { s.go = true; sound.hit(1.2, 760); } if (s.go) s.bt = Math.min(1, s.bt + dt * D / (c.time || 3.4)); s.h = Math.max(s.hh, ss(c.auto[0], c.auto[1], raw), s.bt > 0 ? 1 : 0); }
    if (s.bt > 0 && s.bt < 1 && dir > 0) s.bt = Math.min(1, s.bt + dir / (H * 2.2)); // scrolling on hurries it along
    if (s.bt >= 1 && !s.on && !fingers.size && dir >= 0 && raw < (i === 6 ? .99 : LAND) && cur.a === i && cur.b < 0) carry(i);
    s.b = Math.max(s.bt, ss(c.end[0], c.end[1], raw)); s.pe = Math.max(raw, mix(raw, .985, inout(s.bt)));
    if (s.on && grab?.key) { s.hx += Math.sin(t * 1.7) * .004; s.hy += Math.cos(t * 1.3) * .004; }
  }
  // reduced motion: a row of still shots. stills: [from this point, show that one]. Hold and aftermath are those of the shot, so words and picture always agree
  function still(sc, s) { const c = sc.hold; let q = sc.stills[0]; for (const k of sc.stills) if (k[0] <= s.pe + .001) q = k; s.p = s.q = q[1]; let b = s.bt >= 1 ? 1 : 0; if (!b) for (const [from, show] of c.cuts || []) if (s.bt >= from) b = show; s.b = Math.max(b, ss(c.end[0], c.end[1], q[1])); s.h = c.release ? (s.on ? 1 : 0) : Math.max(s.hh, s.bt > 0 ? 1 : 0, ss(c.auto[0], c.auto[1], q[1])); }
  function stepScene(i, dt, asp) {
    const sc = get(i); if (!sc) return null; const s = st[i]; s.t = calm ? STILL : t; s.calm = calm; s.aspect = asp; s.mx = P.mx; s.my = P.my; if (sc.hold) hands(dt, i, sc); const p0 = s.p;
    if (sc.hold) { s.p = s.pe; if (calm) still(sc, s); } else if (calm) s.p = 0;
    const playing = s.on || s.bt > 0 && s.bt < 1; sc.step((paused || calm) && !playing && !(i === 0 && inkT > 0) ? 0 : dt, s); s.p = p0; return sc; }
  function tick(dt) {
    dt = Math.min(dt, .05); if (!paused) t += dt; bt += dt; const T0 = scrollY; tick.y = T0; note(T0); const y0 = y;
    if (!sp.dive) { const far = Math.abs(T0 - y); if (jump) { jump += dt / .30; if (jump >= 1 && jumpTo !== null) { y = T0; jumpTo = null; } if (jump >= 2) jump = 0; } else if (far > H * 1.7) { if (calm) y = T0; else { jump = .001; jumpTo = T0; } } else y = calm ? T0 : Math.abs(T0 - y) < .3 ? T0 : y + (T0 - y) * (1 - Math.exp(-dt * 10)); }
    inkT = Math.max(0, inkT - dt); dir = Math.abs(y - y0) < .02 ? 0 : y - y0; // the way the page is moving, as seen
    P.mx += ((P.type === 'mouse' && !calm ? clamp(P.nx, -1, 1) : 0) - P.mx) * (1 - Math.exp(-dt * 5)); P.my += ((P.type === 'mouse' && !calm ? clamp(P.ny, -1, 1) : 0) - P.my) * (1 - Math.exp(-dt * 5));
    let i = 0; for (let n = 1; n <= 6; n++) if (y >= tops[n] - TR() * .5) i = n; let k = 0; // between i-1 and i
    if (i > 0 && y < tops[i] + TR() * .5) k = (y - tops[i] + TR() * .5) / TR() * .5 + .5; else if (i < 6 && y > tops[i + 1] - TR()) { k = (y - tops[i + 1] + TR()) / TR() * .5; } 
    // k runs 0-1 across TR on each side of the join: a leaves, b arrives
    let a = i, b = -1, kk = 0; if (i < 6 && y > tops[i + 1] - TR() * .5) { a = i; b = i + 1; } for (let n = 1; n <= 6; n++) { const u = (y - tops[n] + TR() * .85) / TR(); if (u > 0 && u < 1) { a = n - 1; b = n; kk = u; } } if (b >= 0 && kk <= 0) b = -1; if (calm && b >= 0) { a = kk < .5 ? a : b; b = -1; kk = 0; }
    if (b < 0) { let n = 0; for (let m = 1; m <= 6; m++) if (y >= tops[m] - TR() * .5) n = m; a = n; }
    cur = { a, b, k: kk, i: b >= 0 && kk > .5 ? b : a }; queue = []; { let k = spreadK(y); k = calm ? k > .4 ? 1 : 0 : k > .97 ? 1 : k; if (k < 1 && sp.k >= 1 && sp.turn > 0 && !sp.dive) { if (sp.to) setTurn(0); if (jump || calm) sp.turn = 0; else { k = 1; sp.ez = true; } } else if (jump) sp.ez = false; else if (sp.ez && sp.k > 0) { const m = sp.k + (k - sp.k) * (1 - Math.exp(-dt * 9)); if (Math.abs(k - m) < .004 || k >= 1) sp.ez = false; else k = Math.min(m, .9999); } sp.k = k; } // leaving from the back turns the page over first
    const asp = F.w / F.h;
    if (sp.k <= 0 && !sp.dive) {
      for (const n of b >= 0 ? [a, b] : [a]) { st[n].p = local(n, y); const sc = stepScene(n, dt, asp); if (sc) queue.push([n, sc]); }
      const s = st[a]; if (b < 0 && a > 0 && get(a)) for (const c of get(a).insets) { c.o = clamp((c.o || 0) + ((calm ? s.q : s.pe) >= c.p[0] && (calm ? s.q : s.pe) <= c.p[1] ? dt : -dt) / (calm ? .001 : .55)); } else if (scenes[a]) scenes[a].insets.forEach(c => c.o = clamp((c.o || 0) - dt / .3));
      // ink falls from the lettering now and then
      if (a === 0 && scenes[0] && !paused && !calm && born) { idleT += dt; if (idleT > (scenes[0].drops ? 3.1 : 1.6)) { idleT = 0; const two = getComputedStyle($('.one')).display === 'none', g = $(two ? '.two' : '.one').getBoundingClientRect(), gx = two ? .5 : .828, gy = two ? $('.title p').getBoundingClientRect().bottom + 6 : g.bottom; if (y < H * .3) scenes[0].fall((g.left + g.width * gx - F.x) / F.w * 2 - 1, 1 - (gy - F.y - 4) / F.h * 2, 1); } }
    } else whole(dt);
    const lead = sp.k > .5 || sp.dive ? 7 : cur.i; sound.set(Math.min(lead, 6), lead < 7 ? Math.max(st[lead].on ? .25 + st[lead].h * .75 : 0, st[lead].bt > 0 && st[lead].bt < 1 ? .7 * (1 - st[lead].bt) : 0) : 0); words(lead); G.uSeed.value = calm || paused ? 3 : Math.floor(bt * 8) % 997;
  }
  tick.y = scrollY;
  function whole(dt) {
    if (sp.dive) { sp.dive.k += dt / .85; if (sp.dive.k >= 1) { land(); return tick(0); } }
    if (!sp.drag?.moved) sp.want = sp.to; if (calm) sp.turn = sp.want; else { sp.v += ((sp.want - sp.turn) * (sp.drag ? 260 : 34) - sp.v * (sp.drag ? 30 : 9.5)) * dt; sp.turn += sp.v * dt; if (sp.turn < 0) { sp.turn = 0; sp.v = Math.max(0, sp.v); } if (sp.turn > 1) { sp.turn = 1; sp.v = Math.min(0, sp.v); } if (Math.abs(sp.want - sp.turn) < .0008 && Math.abs(sp.v) < .01) { sp.turn = sp.want; sp.v = 0; } }
    const rx = (P.x - pg.x) / pg.w, near = onSpread() && P.type === 'mouse' && rx > .90 && rx < 1.03 && P.y > pg.y && P.y < pg.y + pg.h && sp.to < .5; if (near && sp.lift < .02 && !sp.drag) sp.top = (P.y - pg.y) / pg.h < .5; sp.lift += ((near || sp.drag?.moved && sp.want < .02 ? 1 : 0) - sp.lift) * (1 - Math.exp(-dt * 7)); if (sp.lift < .003) sp.lift = 0;
    // panels take turns being redrawn, as if by one pen
    const side = sp.turn > .5 ? 1 : 0, both = sp.turn > .001 && sp.turn < .999 || sp.lift > 0, list = [], add = (s, i, w) => list.push([s, i, w]); for (const s of both ? [side, 1 - side] : [side]) for (let i = 0; i < 6; i++) add(s, i);
    slotS.flat().forEach(s => s.acc += dt); for (let i = 0; i < 6; i++) sp.hv[i] += ((sp.hover === i ? 1 : 0) - sp.hv[i]) * (1 - Math.exp(-dt * 4));
    const lead = sp.dive ? sp.dive.i : 5, big = sp.k < 1 || !!sp.dive, n = lite ? 1 : 2, old = ([s, i]) => !slotS[s][i].done || slotS[s][i].gen !== size.gen, isLead = x => big && x[1] === lead && x[0] === side;
    let pick = list.filter(x => old(x) && !isLead(x)); // nothing is ever shown undrawn
    if (!pick.length) {
      const rest = calm || paused; // nothing moves, so nothing is drawn twice
      if (!rest) for (let m = 0; m < n; m++) { const x = list[(sp.rr++) % list.length]; if (!isLead(x)) pick.push(x); }
      if (!rest && sp.hover >= 0 && !big && !pick.some(x => x[0] === side && x[1] === sp.hover)) pick.push([side, sp.hover]);
      if (!both && !big) { const next = [0, 1, 2, 3, 4, 5].map(i => [1 - side, i]).find(old); if (next) pick.push(next); } // the page below is drawn ahead, one panel a frame
    }
    if (big) pick.push([side, lead]); // the panel that fills the screen is drawn every time, from its first frame
    for (const [s, i] of pick) { const sc = get(i + 1); if (!sc) continue; const S = slotS[s][i], b = box(slots[i]), r = (s ? back : front)[i], hv = sp.hv[i], A = b.w * pg.w / (b.h * pg.h); const L = isLead([s, i]); S.aspect = L ? leadAspect(A) : A; S.t = calm ? STILL : t + i * 3.7; S.calm = calm; if (!s && i === 5) S.run = sp.k > .9 || sp.dive ? ((t * .055 + (sp.run0 ??= 1 - (t * .055) % 1)) % 1) : (sp.run0 = undefined, 1);
      const M = hv * 5; S.mx = clamp((P.x - pg.x) / pg.w - b.x - b.w / 2, -.5, .5) / b.w * M * (P.type === 'mouse' ? 1 : 0); S.my = -clamp((P.y - pg.y) / pg.h - b.y - b.h / 2, -.5, .5) / b.h * M * (P.type === 'mouse' ? 1 : 0); const base = (s ? BK : FR)[i]; S.p = s && !calm ? base.p + (.05 * hv + .02 * Math.sin(t * .3 + i)) * (sp.dive ? 1 - ss(0, .7, sp.dive.k) : 1) : base.p; S.h = clamp(base.h + (!s && i === 0 ? .10 * Math.sin(t * .8) * (calm ? 0 : 1) : 0)); S.b = base.b;
      const d = S.acc; S.acc = 0; sc.step(paused || calm ? 0 : Math.min(d, .05), S); render(sc, L ? RA : r, L ? 1 : .8); if (!L) { S.done = true; S.gen = size.gen; } }
  }
  /* flat view of the sheet: e = 0 the lead panel fills the frame, 1 the whole page */
  const pull = () => sp.dive ? 1 - inout(sp.dive.k) : inout(sp.k), fc = (j = 0) => { const { x, y, w, h } = F; return [[x + j, y + 1], [x + w, y - j * .6], [x + w - j, y + h], [x - 1, y + h - j]]; };
  function layout(e, i) { const b = box(slots[i]), sw = b.w * pg.w, sh = b.h * pg.h, s = Math.pow(Math.max(F.w / sw, F.h / sh), 1 - e), cx = mix(F.x + F.w / 2, pg.x + (b.x + b.w / 2) * pg.w, e), cy = mix(F.y + F.h / 2, pg.y + (b.y + b.h / 2) * pg.h, e), ox = cx - (b.x + b.w / 2) * pg.w * s, oy = cy - (b.y + b.h / 2) * pg.h * s; return { s, ox, oy, c: slots.map((q, n) => { const m = q.map(([u, v]) => [ox + u * pg.w * s, oy + v * pg.h * s]); if (n !== i) return m; const f = fc(1.5), k = 1 - ss(0, .75, e); return m.map((a, j) => [mix(a[0], f[j][0], k), mix(a[1], f[j][1], k)]); }) }; }
  const leadAspect = A => { const b = box(layout(pull(), sp.dive ? sp.dive.i : 5).c[sp.dive ? sp.dive.i : 5]); return b.w / b.h; };

  /* ---------- drawing ---------- */
  const pxs = h => clamp(h / 720, .74, 1.2);
  function render(sc, target, k = 1, cam = sc.cam, scene = sc.scene, look = sc.look) { G.uTime.value = calm ? STILL : t; ink.render(scene, cam, look, target, Math.max(.62, dpr * pxs(target.height / dpr) * k)); }
  function draw() {
    renderer.info.reset(); sheet.dpr = dpr; panels.forEach(p => p.m.visible = false); const VH = size.vh, bw = clamp(F.w / 260, 2.6, 5);
    if (sp.k <= 0 && !sp.dive) {
      const [A, B] = [queue.find(z => z[0] === cur.a), queue.find(z => z[0] === cur.b)], o = { dpr, bw, show: cur.a === 0 && !calm ? clamp((bt - born) / 1.5) * (born ? 1 : 0) : 1 }; const w2 = A && (A[1].wipe || 0); let wipe = calm ? 0 : jump || w2 || 0; if (A) render(A[1], RA); else { renderer.setRenderTarget(RA); renderer.setClearColor(0x0e0e10, 1); renderer.clear(); } if (B) render(B[1], RB);
      panels[0].put(fc(1.5), RA.texture, { ...o, b: B ? RB.texture : null, k: B ? clamp(cur.k) : 0, kind: KIND[cur.a] || 0, wipe });
      if (A) { const ins = A[1].insets.find(c => c.o > 0); if (ins) { const r = wide ? ins.box : ins.boxP, x = F.x + r[0] * F.w, yy = F.y + r[1] * F.h, w = r[2] * F.w, h = r[3] * F.h, j = Math.min(w, h) * .018, full = [[x + j, yy], [x + w, yy + j * 1.6], [x + w - j * 1.4, yy + h], [x, yy + h - j]], e = out(ins.o), cy = r[1] + r[3] / 2 > .5 ? 1 : 0, iw = Math.round(w * dpr), ih = Math.round(h * dpr); if (RI.width !== iw || RI.height !== ih) RI.setSize(iw, ih), RI.own = null;
        ins.cam.aspect = w / h; const f0 = ins.cam.fov, need = 1.15; if (w / h < need && ins.scene) ins.cam.fov = Math.atan(Math.tan(f0 * Math.PI / 360) * need / (w / h)) * 360 / Math.PI; ins.cam.updateProjectionMatrix(); if (!lite || ++frameN & 1 || RI.own !== ins) RI.own = ins, render(A[1], RI, .92, ins.cam, ins.scene || A[1].scene, ins.look || A[1].look); if (ins.scene) ins.cam.fov = f0;
        A[1].insR = [x, yy, w, h]; const c = full.map((q, n) => { const top = n < 2; return [q[0], cy ? (top ? mix(yy + h, q[1], e) : q[1]) : (top ? q[1] : mix(yy, q[1], e))]; }); panels[1].put(c, RI.texture, { dpr, bw: bw * .8, full }); } }
      sheet.draw(null, W, VH, [F.x, F.y, F.x + F.w, F.y + F.h]); return;
    }
    const e = pull(), i = sp.dive ? sp.dive.i : 5, side = sp.turn > .5 ? 1 : 0, tex = side ? back : front, moving = sp.turn > .001 && sp.turn < .999 || sp.lift > 0; bwS = clamp(pg.w / 300, 2, 4);
    if (!moving || e < 1) { const L = layout(e, i); L.c.forEach((c, n) => { if (n !== i || e >= 1) panels[n].put(c, tex[n].texture, { dpr, bw: bwS * Math.pow(L.s, .5) }); }); if (e < 1) panels[7].put(L.c[i], RA.texture, { dpr, bw: mix(bw, bwS, e) }); sheet.draw(null, W, VH, [L.ox + 3 * L.s, L.oy + 3 * L.s, L.ox + (pg.w - 3) * L.s, L.oy + (pg.h - 3) * L.s], { edge: 1, drop: 1, tick: sideText() ? 0 : 1 }); return; }
    for (const [rtp, list] of [[pageA, front], [pageB, back]]) { panels.forEach(p => p.m.visible = false); slots.forEach((q, n) => panels[n].put(q.map(([u, v]) => [u * pg.w, v * pg.h]), list[n].texture, { dpr, bw: bwS })); sheet.draw(rtp, pg.w, pg.h, [3, 3, pg.w - 3, pg.h - 3], { tick: 0, edge: 1 }); }
    sheet.turn(W, VH, pg, pageA.texture, pageB.texture, sp.turn, sp.lift, sp.top, dpr, sideText() ? 0 : 1);
  }
  let bwS = 3; size.gen = 0; const size0 = size; 

  /* ---------- words, buttons, chapter list ---------- */
  const T7 = ['', ...names.map(n => n.firstChild.textContent), 'All six'];
  function words(lead) {
    const inStory = sp.k <= 0 && !sp.dive && !(jump && jump < 1.3), quiet = cur.b >= 0 && cur.k > .12 && cur.k < .8;
    for (let i = 1; i <= 6; i++) { const s = st[i], p = (calm ? s.q : s.pe) ?? s.p, on = inStory && !quiet && cur.i === i; if (cover.i === i) cover.box.classList.toggle('on', on && cover.on); names[i - 1].classList.toggle('on', on && p < .17 && p >= 0); caps[i - 1].forEach(c => c.e.classList.toggle('on', on && p >= c.a && p <= c.b && s.h >= c.h[0] && s.h <= c.h[1] && s.b >= c.q[0] && s.b <= c.q[1])); const c = get(i)?.hold, b = btns[i - 1], show = on && !!c && (s.p >= c.p[0] && s.p <= (c.release ? .70 : c.p[1]) && !s.go && s.h < .995 || s.on) && !(c.release && s.b > 0); if (b.classList.contains('on') !== show) { b.classList.toggle('on', show); if (show) { const a = wide ? c.at : c.atP; b.style.left = F.x + a[0] * F.w + 'px'; b.style.top = F.y + a[1] * F.h + 'px'; } else if (grab?.i === i && !s.on) stop(); }
      if (show) { b.style.setProperty('--h', c.release ? clamp(s.hold * 1.6) * (s.on ? 1 : 0) : s.h); const l = c.release && s.on && s.hold > .5 ? 'Now let go' : b.dataset.label; if (b.dataset.now !== l) { b.dataset.now = l; b.lastElementChild.textContent = l; } } }
    body.classList.toggle('can', inStory && !!active()); const all = onSpread(); stick.classList.toggle('on', all); const mv = all && (sp.turn > .001 && sp.turn < .999 || sp.lift > 0); body.classList.toggle('leaf', mv); stick.classList.toggle('turning', all && (!!sp.drag?.moved || Math.abs(sp.want - sp.turn) > .02 || sp.turn > .01 && sp.turn < .99)); body.classList.toggle('atend', sp.k > .92 && !sp.dive); body.classList.toggle('pull', sp.k > 0 && sp.k < 1 || !!sp.dive); if (words.l !== lead) { words.l = lead; nav.forEach(a => +a.dataset.n === lead ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); where.textContent = lead && lead === cover.i ? cover.title : T7[lead]; }
  }

  /* ---------- running ---------- */
  // sharpness follows the machine both ways. Spare work goes first; a step up that fails is not tried again for longer each time
  let last = 0, slow = 0, cnt = 0, good = 0, calmDown = 0, wait = 5, tried = 0, clock = 0;
  const STEPS = [1, .85, .7]; const setQ = v => { q = v; size(); slow = cnt = 0; calmDown = .6; };
  function pace(d) { clock += d; if ((calmDown -= d) > 0 || d > .6) { slow = cnt = 0; return; } slow += d; if (++cnt < 40 && slow < 2) return; const m = slow / cnt, n = STEPS.indexOf(q); slow = cnt = 0;
    if (m > .026) { good = 0; if (tried && clock - tried < 6) wait = Math.min(80, wait * 2); tried = 0; if (!lite) lite = 1; else if (n < STEPS.length - 1) setQ(STEPS[n + 1]); }
    else if (m < .0195) { good += m * 40; if (good > wait) { good = 0; if (n > 0) { tried = clock; setQ(STEPS[n - 1]); } else if (lite) { tried = clock; lite = 0; } } } else good = 0; }
  const loop = now => { requestAnimationFrame(loop); if (held || document.hidden) { last = now; calmDown = 2.5; return; } const d = (now - last) / 1000; last = now; if (d <= 0) return; tick(d); draw(); body.classList.contains('ready') ? pace(d) : calmDown = 3; };
  const pb = $('#pause'), sb = $('#sound'); pb.addEventListener('click', () => { paused = !paused; pb.textContent = paused ? 'Play' : 'Pause'; pb.setAttribute('aria-pressed', paused); }); sb.addEventListener('click', () => { const v = sound.toggle(!sound.on); sb.textContent = v ? 'Sound off' : 'Sound on'; sb.setAttribute('aria-pressed', !!v); }); document.addEventListener('visibilitychange', () => { if (sound.c) document.hidden ? sound.c.suspend() : sound.on && sound.c.resume(); });
  size(); get(0).onhit = k => sound.hit(k, 430); y = scrollY;
  const nap = () => new Promise(r => setTimeout(r, 30));
  const ready = (async () => { await document.fonts.ready.catch(() => 0); born = bt || .001; body.classList.add('drawn'); await nap(); await Promise.all(['figs-1', 'figs-2', 'figs-3', 'figs-4', 'figs-5', 'figs-6'].map(n => loadFigs(n))); figs = true; tiny.setSize(96, 60); for (let i = 1; i <= 6; i++) { real(i); await nap(); if (!held) { const s = scenes[i], S = { ...st[i], p: .5, h: .5, b: 0, aspect: 1.6, t: 0 }; s.step(0, S); render(s, tiny); for (const c of s.insets) render(s, tiny, 1, c.cam, c.scene || s.scene, c.look || s.look); await nap(); } } body.classList.add('ready'); size(); })().catch(e => { console.error(e); if (!figs) flat(); });
  requestAnimationFrame(n => { last = n; loop(n); });
  window.site = { hold(v) { held = v; }, tick, draw, step(n = 1, dt = 1 / 30) { for (let i = 0; i < n; i++) tick(dt); draw(); }, ready, st, sp, scenes, setTurn, dive, yFor, go(i, p) { scrollTo({ top: i > 6 ? tops[7] + p * (hs[7] - H) : yFor(i, p), behavior: 'instant' }); y = scrollY; jump = 0; tick.y = y; size.at = 0; }, get cur() { return cur; }, get y() { return y; }, get dpr() { return dpr; }, get frame() { return F; }, get page() { return pg; }, get t() { return t; }, get paused() { return paused; }, sound, renderer };
}
