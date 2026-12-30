// The site around the scene: clock, pointer, scroll position, project pages and the contact form.
import * as T from './three.min.js';
import { clamp, ease } from './core.js';
import { start as boot } from './scene.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], gsap = window.gsap, body = document.body, KIND = body.dataset.look, main = $('main');
const gl = $('#gl'), calm = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width:820px),(pointer:coarse)').matches, touch = matchMedia('(pointer:coarse)').matches;
const S = { p: 0, vel: 0, mx: 0, my: 0, ndc: new T.Vector2(), idle: true, ui: false, slow: false, still: false, mode: -1, touch }, ptr = { x: 0, y: 0, at: -9e9 };
let lines = [], renderer, look, W = 1, H = 1, t = 0, prev = 0, paused = calm.matches, most = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75), scale = 1, slowFor = 0, awake = 0, quick = 0, quickly = false, climbs = 0, stops = [], hold = false, seen = 0, shown = null, from = null;

function measure() {
  W = document.documentElement.clientWidth; H = $('#view').clientHeight; stops = $$('.stop').map(e => e.offsetTop); lines = $$('.copy > :not(.do,#ask), .do > li, #ask > *, #top h1 span').filter(e => e.tagName !== 'H1' && KIND !== 'motion').map(e => ({ e, y: e.getBoundingClientRect().top + scrollY, o: 1 })); clear();
  if (!renderer) return; renderer.setPixelRatio(most * scale); renderer.setSize(W, H, false); look?.size(W, H);
}
function scrolled() { const y = scrollY; let i = stops.length - 2; while (i > 0 && y < stops[i]) i--; const p = clamp(i + (y - stops[i]) / (stops[i + 1] - stops[i] || 1), 0, stops.length - 1); return calm.matches ? Math.round(p) : p; }
// words step aside before they reach the name and the menu
function clear() { for (const l of lines) { if (l.e.id === 'needs') continue; const o = clamp((l.y - scrollY - 52) / 56); if (o !== l.o) { l.o = o; l.e.style.opacity = o === 1 ? '' : o; } } }
addEventListener('scroll', clear, { passive: true }); addEventListener('scroll', () => { if (!touch && !S.idle) ptr.at = Math.max(ptr.at, performance.now()); }, { passive: true }); // a resting cursor still counts while the page moves under it

/* ---------- the clock ---------- */
function tick(real) {
  const dt = Math.min(real, .034), now = performance.now(); if (!paused) t += dt;
  S.slow = real > .045; S.still = paused; S.calm = calm.matches; const was = S.p; S.p = calm.matches ? scrolled() : ease(S.p, scrolled(), 8, dt); S.vel = calm.matches ? 0 : (S.p - was) / dt; S.idle = now - ptr.at > 2600; S.away = ptr.at < 0;
  const gx = Math.sin(t * .62) * .42, gy = Math.sin(t * .93) * .4, x = S.idle ? gx : ptr.x, y = S.idle ? gy : ptr.y;
  S.ndc.x = ease(S.ndc.x, x, S.idle ? 2 : 22, dt); S.ndc.y = ease(S.ndc.y, y, S.idle ? 2 : 22, dt);
  const still = paused && calm.matches; S.mx = ease(S.mx, still ? 0 : x, 3.2, dt); S.my = ease(S.my, still ? 0 : y, 3.2, dt);
  if (calm.matches && was !== S.p) for (let i = 0; i < 90; i++) look.step(.033, t, S); // reduced motion: cut to the stop, already settled
  look.step(dt, t, S); body.classList.toggle('hot', !!look.hot && !(look.res ? S.away : S.idle)); if (KIND === 'deck') body.classList.toggle('dark', !!look.dark); arrive();
}
function frame(now) {
  requestAnimationFrame(frame); if (!look || hold) return; const real = clamp((now - prev) / 1000, .001, .25); prev = now; if (document.hidden || shown && !wiping) return;
  tick(real); look.draw();
  // fewer pixels before fewer frames, and the pixels come back once there is room for them again
  if (look.res) { if ((awake += real) < 4) return; const low = small ? .55 : .7, set = k => { scale = k; slowFor = quick = 0; renderer.setPixelRatio(most * scale); look.res(most * scale); }; slowFor = real > .024 ? slowFor + real : Math.max(0, slowFor - real * .5); quick = real < .0155 ? quick + real : 0; if (slowFor > 1.2 && scale > low) { if (quickly) climbs++; set(Math.max(low, scale * .82)); } else if (quick > 4 && scale < 1 && climbs < 2) { quickly = true; set(Math.min(1, scale / .82)); } return; }
  slowFor = real > .024 ? slowFor + real : Math.max(0, slowFor - real * .5); if (slowFor > 1.2 && scale > .5) { scale = Math.max(.5, scale * .82); slowFor = 0; measure(); }
}

/* ---------- words ---------- */
const HOW = { paper: { f: { y: -28, rotation: i => i % 2 ? 7 : -7, scale: 1.12 }, ease: 'steps(5)', duration: .42 }, blocks: { f: { y: 46, clipPath: 'inset(0 -20% 100% -20%)' }, ease: 'expo.out', duration: 1 }, light: { f: { y: 34, opacity: 0 }, ease: 'expo.out', duration: 1.1 }, layers: { f: { x: 44, y: -26 }, ease: 'expo.out', duration: .6 }, deck: { f: { y: 20, scale: .94 }, ease: 'back.out(2.4)', duration: .42 }, holo: { f: { clipPath: 'inset(0 100% 0 0)', x: -10 }, ease: 'steps(9)', duration: .5 }, motion: { f: { y: 40, rotation: 2 }, ease: 'expo.out', duration: .9 } }[KIND];
const drop = els => { gsap.killTweensOf(els); gsap.set(els, { clearProps: HOW.f.opacity === 0 ? 'transform,opacity' : 'transform,clipPath' }); if (!calm.matches) gsap.from(els, { ...HOW.f, ease: HOW.ease, duration: HOW.duration, stagger: .06, clearProps: 'transform,clipPath' }); };
const map = $$('.map a');
function mark(i) { map.forEach((a, j) => j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); const n = map[i]?.parentNode; if (n && n.scrollWidth > n.clientWidth + 2) n.scrollTo({ left: map[i].offsetLeft - (n.clientWidth - map[i].offsetWidth) / 2, behavior: calm.matches ? 'instant' : 'smooth' }); }
function arrive() { const i = Math.round(S.p); if (i === seen || Math.abs(S.p - i) > .3) return; seen = i; mark(i); drop(i ? [...$$('.stop')[i].querySelectorAll('.copy > *')] : $$('#top h1 span')); }

/* ---------- project pages ---------- */
let wiping = false; const wipe = $('#wipe');
function cover(x, y, mid) { // the scene closes over the page, the page underneath changes, and it opens again
  if (calm.matches) return mid(); wiping = true; const done = () => { wiping = false; wipe.replaceChildren(); wipe.style.display = 'none'; }; wipe.style.display = 'block';
  if (KIND === 'paper') { const a = ['#ef3e23', '#ffb400', '#fffdf6'].map(c => { const d = document.createElement('i'); d.style.background = c; wipe.append(d); return d; }), tl = gsap.timeline({ onComplete: done });
    tl.fromTo(a, { yPercent: 112, rotation: i => [4, -3, 2][i] }, { yPercent: 0, rotation: 0, duration: .5, ease: 'steps(7)', stagger: .09 }).add(mid).to(a, { yPercent: -112, rotation: i => [-3, 4, -2][i], duration: .5, ease: 'steps(7)', stagger: -.07 }, '+=.06'); return; }
  if (KIND === 'layers') { const a = ['#17181b', '#2f6bff', '#ff5a36', '#ffc53d', '#fffdf8'].map(c => { const d = document.createElement('i'); d.style.cssText = `position:absolute;inset:-12% -18%;background:${c}`; wipe.append(d); return d; });
    gsap.timeline({ onComplete: done }).fromTo(a, { xPercent: 118, skewX: -14 }, { xPercent: 0, skewX: 0, duration: .62, ease: 'expo.inOut', stagger: .06 }).add(mid).to(a, { xPercent: -118, skewX: -14, duration: .62, ease: 'expo.inOut', stagger: -.06 }, '+=.02'); return; }
  if (KIND === 'deck') { const n = 9, h = innerHeight, C = ['#ff3d6e', '#ffc21f', '#12b886', '#2f6bff', '#8a5cff', '#35c3f0', '#17181b', '#ff6a2b', '#f6f3ea'], a = C.map((c, i) => { const d = document.createElement('i'); d.style.cssText = `position:absolute;left:0;right:0;top:${i / n * 100}%;height:${h / n + 1}px;background:${c}`; wipe.append(d); return d; });
    gsap.timeline({ onComplete: done }).fromTo(a, { xPercent: i => i % 2 ? 101 : -101 }, { xPercent: 0, duration: .5, ease: 'expo.out', stagger: .035 }).add(mid).to(a, { xPercent: i => i % 2 ? -101 : 101, duration: .5, ease: 'expo.in', stagger: .035 }, '+=.02'); return; }
  if (KIND === 'holo') { const v = document.createElement('canvas'), h = innerHeight, c = Math.max(16, W / 64), k = Math.min(2, devicePixelRatio || 1), g = v.getContext('2d'), R = Math.hypot(Math.max(x, W - x), Math.max(y, h - y)), o = { a: 0, b: 0 }; v.width = W * k; v.height = h * k; v.style.cssText = 'width:100%;height:100%;display:block'; wipe.append(v);
    const cut = () => { g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, h); g.fillStyle = '#14242e'; g.beginPath(); for (let j = 0; j * c < h + c; j++) for (let i = 0; i * c < W + c; i++) { const X = (i + (j % 2) / 2) * c, Y = j * c, d = Math.hypot(X - x, Y - y) / R, r = clamp((o.a * 1.5 - d) * 2) * (1 - clamp((o.b * 1.5 - d) * 2)) * c * .78; if (r > .3) { g.moveTo(X + r, Y); g.arc(X, Y, r, 0, 6.2832); } } g.fill(); };
    gsap.timeline({ onUpdate: cut, onComplete: done }).to(o, { a: 1, duration: .6, ease: 'power1.inOut' }).add(mid).to(o, { b: 1, duration: .6, ease: 'power1.inOut' }, '+=.05'); return; }
  if (KIND === 'motion') { const w = W, h = innerHeight, q = Math.max(3, Math.ceil(h / 210)), s = h / q; let d = `M${-s} ${s * .4}`; for (let i = 0; i < q; i++) { const y = s * (i + .4), a = i % 2 ? -s : w + s, b = a; d += `L${a} ${y + s * .3}`; if (i < q - 1) d += `C${a + (i % 2 ? -s : s) * .6} ${y + s * .3} ${b + (i % 2 ? -s : s) * .6} ${y + s * 1.05} ${b} ${y + s * 1.05}`; }
    wipe.innerHTML = `<svg width="${w}" height="${h}" aria-hidden="true"><path d="${d}" fill="none" stroke="#ff4314" stroke-width="${s * 1.9}" stroke-linecap="round" stroke-linejoin="round"/></svg>`; const e = wipe.querySelector('path'), n = e.getTotalLength(); e.style.strokeDasharray = `${n} ${n}`;
    gsap.timeline({ onComplete: done }).fromTo(e, { strokeDashoffset: n }, { strokeDashoffset: 0, duration: .8, ease: 'power2.inOut' }).add(mid).to(e, { strokeDashoffset: -n, duration: .8, ease: 'power2.inOut' }, '+=.05'); return; }
  if (KIND === 'light') { const d = document.createElement('i'); wipe.append(d); const R = Math.hypot(Math.max(x, W - x), Math.max(y, innerHeight - y)) * 1.5, o = { r: 0, h: 0 }, cut = () => { d.style.maskImage = d.style.webkitMaskImage = `radial-gradient(circle at ${x}px ${y}px,#0000 ${o.h * R}px,#000 ${o.h * R + R * .16 * Math.min(1, o.h * 9)}px,#000 ${o.r * R * .8}px,#0000 ${o.r * R}px)`; }; d.style.setProperty('--gx', x + 'px'); d.style.setProperty('--gy', y + 'px'); cut();
    gsap.timeline({ onUpdate: cut, onComplete: done }).to(o, { r: 1.3, duration: .7, ease: 'power2.inOut' }).add(mid).to(o, { h: 1.1, duration: .8, ease: 'power2.inOut' }, '+=.05'); return; }
  const n = Math.max(6, Math.round(W / 120)), s = W / n, m = Math.ceil(innerHeight / s), P = KIND === 'blocks' ? ['#2347ff', '#2347ff', '#3a5bff', '#8a5cff', '#ffffff', '#f1f2f4', '#0f1115'] : ['#1b5cff', '#ff5a36', '#ffc53d', '#ff8fc0', '#101114', '#ffffff'], cells = []; wipe.style.gridTemplateColumns = `repeat(${n},1fr)`; wipe.style.display = 'grid';
  for (let i = 0; i < n * m; i++) { const d = document.createElement('i'); d.style.cssText = `height:${s + 1}px;background:${P[Math.random() * P.length | 0]}`; wipe.append(d); cells.push(d); } const far = i => Math.hypot((i % n + .5) * s - x, ((i / n | 0) + .5) * s - y) / Math.hypot(W, H);
  gsap.timeline({ onComplete: done }).fromTo(cells, { scale: 0 }, { scale: 1.02, duration: .32, ease: 'back.out(1.6)', delay: 0, stagger: i => far(i) * .42 }).add(mid).to(cells, { scale: 0, duration: .32, ease: 'power3.in', stagger: i => far(i) * .42 });
}
function open(id, at) {
  const next = id && $('#case-' + id); if (next === shown || wiping) return; const r = at?.getBoundingClientRect(), x = r ? r.left + r.width / 2 : W / 2, y = r ? r.top + r.height / 2 : H / 2, before = shown; if (!shown && next) from = document.activeElement;
  cover(x, y, () => { if (before) before.hidden = true; shown = next || null; if (next) { next.hidden = false; next.scrollTop = 0; } for (const e of [main, $('header'), $('#dock'), $('.skip')]) e.inert = !!next; document.documentElement.classList.toggle('locked', !!next); if (next) next.querySelector('h2').focus({ preventScroll: true }); else { const i = stops.length ? $$('.stop').findIndex(s => '#case-' + s.id === '#' + before.id) : -1; if (i > 0) scrollTo({ top: stops[i], behavior: 'instant' }); from?.focus?.({ preventScroll: true }); } prev = performance.now(); });
}
const goCase = (id, b) => { history.replaceState(null, '', id ? '#case-' + id : '#' + (shown?.id.slice(5) || 'top')); open(id, b); };
addEventListener('click', e => { const b = e.target.closest?.('[data-case],[data-shut]'); if (b) goCase(b.dataset.case || null, b); });
addEventListener('keydown', e => { if (e.key === 'Escape' && shown) goCase(null); if (e.key === 'Tab' && shown) { const f = [...shown.querySelectorAll('button,a[href]')], a = document.activeElement; if (e.shiftKey ? a === f[0] || a.tagName === 'H2' : a === f.at(-1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } });
addEventListener('hashchange', () => { const h = location.hash; if (h.startsWith('#case-')) open(h.slice(6)); else if (shown) open(null); });

// Blocks: the same tide, flat, washes behind the top of a project page
if (KIND === 'blocks') { const P = { diva: ['#ff4a26', '#ff8a3d', '#ff7fa6'], loquar: ['#0aa38c', '#4fc3e8', '#ffd166'], ocapex: ['#e8622c', '#f2a03d', '#d9435e'], resume: ['#e32444', '#ff6a3d', '#5a48ff'] }, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), wave = (x, y, s) => (Math.sin(x * .11 + s) + Math.sin(y * .23 - s * .8 + x * .04) + Math.sin((x + y) * .07 + s * .6)) / 3;
  $$('.case').forEach(c => { const v = document.createElement('canvas'); v.className = 'tide'; v.setAttribute('aria-hidden', 'true'); c.prepend(v); }); let last = 0, lt = 9;
  const wash = now => { requestAnimationFrame(wash); if (!shown || now - last < 50 || paused && lt && shown === wash.of) return; lt += Math.min(.1, (now - last) / 1000) * (paused ? 0 : 1); last = now; wash.of = shown; const v = shown.firstChild, n = Math.ceil(W / 24), m = 20, g = v.getContext('2d'), C = P[shown.id.slice(5)].map(rgb), d = g.createImageData(n, m); v.width = n; v.height = m; v.style.width = n * 24 + 'px';
    for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const a = clamp(wave(x, y, lt * .5) * .9 + .5), b = clamp(wave(y * 1.4, x * .5, lt * .36 + 4) * 1.1 + .3), w = clamp((wave(x * .8, y * 1.2, lt * .42 + 9) + .55 + .35 * Math.sin(lt * .4)) * 2.2) * clamp(1.15 - y / m * 1.15) * clamp((x / n - .16) * 2.4), i = (y * n + x) * 4; for (let k = 0; k < 3; k++) d.data[i + k] = C[0][k] + (C[1][k] - C[0][k]) * a + (C[2][k] - (C[0][k] + (C[1][k] - C[0][k]) * a)) * b; d.data[i + 3] = Math.round(w * 8) / 8 * 255; } g.putImageData(d, 0, 0); }; requestAnimationFrame(wash); }

// DIVA: press a letter and it takes the page
$$('.four button').forEach((b, i, all) => b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; all.forEach(a => a.setAttribute('aria-pressed', on && a === b)); }));
// Loquar: hear the shape of a tone
let audio; const TONE = { 1: [[0, 245], [.5, 245]], 2: [[0, 180], [.12, 178], [.5, 255]], 3: [[0, 175], [.24, 128], [.38, 130], [.6, 190]], 4: [[0, 265], [.36, 130]] };
$$('[data-tone]').forEach(b => b.addEventListener('click', () => { const w = b.querySelector('path'), n = w.getTotalLength(), k = TONE[b.dataset.tone], d = k.at(-1)[0]; if (!calm.matches) gsap.fromTo(w, { strokeDasharray: n, strokeDashoffset: n }, { strokeDashoffset: 0, duration: d, ease: 'none', clearProps: 'strokeDasharray,strokeDashoffset' });
  try { audio ||= new AudioContext(); audio.resume(); const o = audio.createOscillator(), g = audio.createGain(), f = audio.createBiquadFilter(), now = audio.currentTime + .02; o.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 900; k.forEach(([s, v], i) => i ? o.frequency.linearRampToValueAtTime(v, now + s) : o.frequency.setValueAtTime(v, now)); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(.22, now + .05); g.gain.setValueAtTime(.22, now + d - .06); g.gain.linearRampToValueAtTime(0, now + d + .04); o.connect(f).connect(g).connect(audio.destination); o.start(now); o.stop(now + d + .1); } catch { /* no sound here: the line still draws */ } }));

/* ---------- contact ---------- */
const MAIL = $('#sent')?.textContent.trim(), sent = $('#sent');
$('#ask').addEventListener('submit', e => { e.preventDefault(); const kind = new FormData(e.target).get('kind'), about = $('#about').value.trim(), more = look?.brief?.() || ''; location.href = `mailto:${MAIL}?subject=${encodeURIComponent('Let’s make ' + kind)}&body=${encodeURIComponent((about ? about + '\n' : 'Hi Leonardo,\n\n') + (more ? '\n' + more + '\n' : ''))}`; sent.textContent = `Your email app should open with the message. If it doesn’t, write to ${MAIL}`; look?.send ? look.send() : look?.shoot(null, S); });
$('#copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(MAIL); sent.textContent = `Copied ${MAIL}`; } catch { sent.textContent = MAIL; getSelection().selectAllChildren(sent); } });

/* ---------- input ---------- */
const at = e => { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = 1 - e.clientY / H * 2; ptr.at = performance.now(); S.ui = !!e.target.closest?.('a,button,input,textarea,label,#dock,.tray,.copy>*'); };
addEventListener('pointermove', at, { passive: true });
addEventListener('pointerdown', e => { at(e); if (!S.ui && !shown && (e.pointerType === 'mouse' || e.target.id === 'pad')) { S.ndc.set(ptr.x, ptr.y); if (look?.grab?.(S)) e.preventDefault(); } }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { S.dropped = look?.release?.(S); });
document.documentElement.addEventListener('pointerleave', () => { ptr.at = -9e9; });
function shoot(aim) {
  if (!look) return; if (aim) S.ndc.set(ptr.x, ptr.y); let to = null; const c = look.aim(S).clone();
  if (aim) { const ray = new T.Raycaster(), hit = new T.Vector3(); ray.setFromCamera(new T.Vector2(ptr.x, ptr.y), look.cam); if (ray.ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(look.cam.getWorldDirection(new T.Vector3()), c), hit)) to = hit; }
  look.shoot(to, S);
}
addEventListener('click', e => { if (shown || wiping) return; const b = e.target.closest?.('button,a'); if (b?.matches('[data-shoot]')) return shoot(); if (S.dropped) { S.dropped = false; return; } if (b || S.ui || String(getSelection())) return; at(e); shoot(true); });
$$('.btn,header :is(a,.me)').forEach(b => { const o = e => { const r = b.getBoundingClientRect(); b.style.setProperty('--x', clamp((e.clientX - r.left) / r.width) * 100 + '%'); b.style.setProperty('--y', clamp((e.clientY - r.top) / r.height) * 100 + '%'); }; b.addEventListener('pointerenter', o); b.addEventListener('pointerleave', o); }); // a button fills from where the cursor came in
// In motion: labels roll, buttons squash, every press throws beads, and the letters of the big headings jump as you pass
if (KIND === 'motion') {
  $$('.btn').forEach(b => { const t = b.textContent, r = document.createElement('span'), i = document.createElement('b'); i.textContent = t; r.className = 'roll'; r.dataset.t = t; r.append(i); b.replaceChildren(r); });
  $$('.btn,header a,#ask label span,.do button,#pause').forEach(b => { b.addEventListener('pointerdown', () => calm.matches || gsap.to(b, { scaleX: 1.05, scaleY: .86, duration: .12, ease: 'power2.out', overwrite: true })); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, () => { if (gsap.getProperty(b, 'scaleY') !== 1) gsap.to(b, { scaleX: 1, scaleY: 1, duration: .9, ease: 'elastic.out(1.1,.35)', overwrite: true, clearProps: 'transform' }); }); });
  addEventListener('click', e => { if (calm.matches || paused || shown || wiping || !look) return; const b = e.target.closest?.('.btn,header a,#ask label,.do button,.map a'), q = b?.getBoundingClientRect(); if (e.target.matches?.('input') && e.detail === 0) return; look.pop(e.clientX || (q ? q.left + q.width / 2 : W / 2), e.clientY || (q ? q.top + q.height / 2 : H / 2)); });
  for (const h of $$('.card h2,#worlds h2,.last h2')) { const words = h.textContent.split(' '); h.setAttribute('aria-label', h.textContent); h.replaceChildren(...words.flatMap((w, i) => { const s = document.createElement('span'); s.setAttribute('aria-hidden', 'true'); s.append(...[...w].map(c => { const l = document.createElement('i'); l.textContent = c; return l; })); return i ? [' ', s] : [s]; }));
  const L = [...h.querySelectorAll('i')], hopTo = (l, k = 1) => { if (calm.matches || gsap.isTweening(l)) return; gsap.timeline().to(l, { y: -.2 * k + 'em', scaleY: 1 + .16 * k, scaleX: 1 - .07 * k, duration: .16, ease: 'power2.out' }).to(l, { y: 0, scaleY: 1, scaleX: 1, duration: .95, ease: 'elastic.out(1.15,.32)', clearProps: 'transform' }); };
  L.forEach((l, i) => { l.addEventListener('pointerenter', () => { hopTo(l); hopTo(L[i - 1] || l, .45); hopTo(L[i + 1] || l, .45); }); l.addEventListener('pointerdown', () => L.forEach((x, j) => setTimeout(() => hopTo(x, 1.3), Math.abs(j - i) * 26))); }); }
}
// In motion: going through a window fills the screen with it while its own site opens
$$('.door').forEach(d => { const plain = e => !calm.matches && !e.button && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey; d.addEventListener('pointerdown', e => plain(e) && look?.win?.press(d, true)); for (const n of ['pointerleave', 'pointercancel']) d.addEventListener(n, () => look?.win?.press(d, false)); d.addEventListener('click', e => plain(e) && look?.win?.enter(d)); });
addEventListener('pageshow', e => e.persisted && look?.win?.leave?.());
// Blocks: the wall makes room around the button you point at
if (KIND === 'blocks') $$('main .btn').forEach(b => { b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') S.key = b; }); b.addEventListener('pointerleave', () => { if (S.key === b) S.key = null; }); });
$$('[data-mode]').forEach(b => { const on = () => { S.mode = +b.dataset.mode; S.modeAt = t; $$('[data-mode]').forEach(x => x.classList.toggle('on', x === b)); }; b.addEventListener('pointerenter', on); b.addEventListener('focus', on); b.addEventListener('click', on); });
$('#clear')?.addEventListener('click', () => look?.clear());
// Console: number keys press the machine's keys, and the message prints as it is typed
{ const say = () => look?.note?.($('#ask input:checked')?.nextElementSibling.textContent || '', $('#about').value); $('#ask').addEventListener('input', say); $$('[data-set]').forEach(b => b.addEventListener('click', () => look?.set(b.dataset.set))); }
if (KIND === 'deck') { addEventListener('keydown', e => { if (!shown && look && /^[1-8]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest?.('input,textarea')) look.key(e.key - 1); }); $('#beat').addEventListener('click', e => look?.beat(e.currentTarget)); }
// Hologram: a picture from this device, chosen or dropped on the page. It is read here and goes nowhere.
{ const pic = $('#pic'), tip = $('.tip'), use = async f => { if (!f || !look?.photo) return; try { tip.textContent = 'Placing the dots…'; await look.photo(f); tip.textContent = 'Move through it. Click to scatter it.'; } catch { tip.textContent = 'That file didn’t open as a picture. Try a JPG or PNG.'; } }; if (pic) { pic.addEventListener('change', () => { use(pic.files[0]); pic.value = ''; }); addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer?.files?.[0]; if (f) { $('#play').scrollIntoView({ block: 'start' }); use(f); } }); } }
const word = $('#word'); if (word) { word.addEventListener('input', () => look?.word(word.value)); $('#say-it').addEventListener('submit', e => { e.preventDefault(); look?.word(word.value); look?.shoot(null, S); }); }
$('#pause').addEventListener('click', () => { paused = !paused; $('#pause').setAttribute('aria-pressed', paused); });
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const el = $(a.getAttribute('href')); if (!el) return; e.preventDefault(); history.replaceState(null, '', '#' + el.id); const far = Math.abs(el.offsetTop - scrollY) / H; scrollTo({ top: el.offsetTop, behavior: calm.matches || far > 3.5 ? 'instant' : 'smooth' }); const h = el.querySelector('h1,h2'); if (!h) return; h.tabIndex = -1; h.focus({ preventScroll: true }); h.style.outline = 'none'; }));
// hovering a stop in the dock shows the project before you go: the frame slides along, the pictures slide inside it
{ const peek = $('#peek'), P = ['diva', 'loquar', 'ocapex', 'resume']; let off; map.forEach(a => { const i = P.indexOf(a.hash.slice(1)), on = () => { clearTimeout(off); if (i < 0) return hide(); const d = $('#dock').getBoundingClientRect(), r = a.getBoundingClientRect(), half = peek.offsetWidth / 2, c = clamp(r.left + r.width / 2, half + 8, W - half - 8); peek.style.setProperty('--l', c - d.left - half + 'px'); peek.style.setProperty('--i', i); if (!peek.classList.contains('on')) { peek.classList.add('cut'); peek.offsetWidth; peek.classList.remove('cut'); } peek.classList.add('on'); }, hide = () => { off = setTimeout(() => peek.classList.remove('on'), 90); };
  a.addEventListener('pointerenter', e => e.pointerType === 'mouse' && on()); a.addEventListener('pointerleave', hide); a.addEventListener('focus', () => a.matches(':focus-visible') && on()); a.addEventListener('blur', hide); a.addEventListener('click', hide); }); }
// Paper: the name is a stack of swatches, and it fans open into the whole menu
{ const b = $('button.me'), fan = $('#fan'); if (b) { const set = (v, back) => { b.setAttribute('aria-expanded', v); fan.inert = !v; if (back) b.focus(); }; b.addEventListener('click', () => set(b.getAttribute('aria-expanded') !== 'true')); fan.addEventListener('click', e => e.target.closest('a') && set(false)); addEventListener('pointerdown', e => { if (!fan.inert && !e.target.closest('.fan')) set(false); }); addEventListener('keydown', e => { if (e.key === 'Escape' && !fan.inert) set(false, true); }); fan.addEventListener('focusout', e => { if (e.relatedTarget && !e.relatedTarget.closest('.fan')) set(false); }); } }
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(measure, 80); });
gl.addEventListener('webglcontextlost', e => { e.preventDefault(); look = null; body.classList.add('still'); });

/* ---------- start ---------- */
$('#pause').setAttribute('aria-pressed', paused); mark(0); measure(); if (touch) { for (const h of [$('.hint'), $('.tip')]) h.textContent = h.textContent.replace('cursor', 'finger').replace('Click', 'Tap').replace(' Drag to move it around.', '').replace('Drag a piece and let go. ', ''); }
{ const el = document.getElementById(location.hash.slice(1)); if (el?.matches('.stop')) scrollTo({ top: el.offsetTop, behavior: 'instant' }); }
try {
  renderer = new T.WebGLRenderer({ canvas: gl, antialias: true, powerPreference: 'high-performance', stencil: KIND === 'motion' }); renderer.toneMapping = T.NoToneMapping;
  await Promise.race([document.fonts.load('700 40px ' + getComputedStyle($('h1')).fontFamily, 'DIVA').catch(() => 0), new Promise(r => setTimeout(r, 2500))]); // words drawn in the scene need the font first
  look = await boot({ renderer, small, nav: { go: i => scrollTo({ top: stops[i], behavior: calm.matches || Math.abs(stops[i] - scrollY) > H * 3.5 ? 'instant' : 'smooth' }), by: d => scrollBy({ top: d * H * 1.6, behavior: 'instant' }), open: id => goCase(id, $(`#${id} .btn`)) } }); measure(); S.p = scrolled(); seen = Math.round(S.p); mark(seen); if (word?.value) look.word(word.value); for (let i = 0; i < (paused ? 90 : 2); i++) look.step(.033, t, S); look.draw(); gl.classList.add('on'); drop($$('#top h1 span'));
} catch (e) { console.warn('Showing stills instead.', e); renderer = look = null; body.classList.add('still'); const at = () => { let i = 0; stops.forEach((y, j) => { if (scrollY + H * .45 >= y) i = j; }); mark(i); }; addEventListener('scroll', at, { passive: true }); at(); }
if (location.hash.startsWith('#case-')) open(location.hash.slice(6)); prev = performance.now(); requestAnimationFrame(frame);
window.looks = { tick, get look() { return look; }, S, hold: v => { hold = v; }, point: (x, y, ui = false) => { ptr.x = x; ptr.y = y; ptr.at = performance.now() + 1e7; S.ui = ui; } }; // for tests

// Keep what a visitor typed if the page updates while it is open
{ const h = self.claude?.hot, ids = ['about', 'word', 'k-new', 'k-re', 'k-one', ...$$('.tray input').map(e => e.id)], val = e => /radio|checkbox/.test(e.type) ? e.checked : e.value; h?.snapshot?.(() => Object.fromEntries(ids.filter(i => $('#' + i)).map(i => [i, val($('#' + i))]))); h?.ready?.(d => { for (const i of ids) { const e = $('#' + i); if (e && d?.[i] !== undefined) { if (/radio|checkbox/.test(e.type)) e.checked = d[i]; else e.value = d[i]; } } if (word?.value) look?.word(word.value); look?.sync?.(); }); }
