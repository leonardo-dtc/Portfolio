// Attic. A wall of old screens, and one terminal that runs them. There are no buttons on the page: you type.
import { W, H, palette, clamp } from './fb.js';
import { GAMES, Cab, blank } from './games.js';
import { Term, plain, options, finish } from './term.js';
import { Room } from './room.js';
import { Sfx } from './sfx.js';

const $ = s => document.querySelector(s), body = document.body, view = $('#view'), cmd = $('#cmd');
const calmQ = matchMedia('(prefers-reduced-motion:reduce)'), coarse = matchMedia('(pointer:coarse)');
const store = (() => { let m = {}; try { m = JSON.parse(localStorage.getItem('attic-best')) || {}; } catch { } return { best: id => m[id] || 0, save(id, v) { if (v > (m[id] || 0)) { m[id] = v; try { localStorage.setItem('attic-best', JSON.stringify(m)); } catch { } } } }; })();
const snd = new Sfx(), voice = i => { const k = GAMES[i].id === '2048' ? 'g2048' : GAMES[i].id; return (n, x) => snd.play(k, n, x); };
for (const n of ['pointerdown', 'pointerup', 'keydown']) addEventListener(n, () => snd.wake(), true);

const S = { mode: 'intro', sel: -1, near: -1, i: -1, calm: calmQ.matches, halt: false, touch: coarse.matches, t: 0, want: -1, room: null, held: false, frames: 0, auto: null };
const cabs = GAMES.map(d => new Cab(d, store)); cabs.forEach((c, i) => { const n = i === 10 ? 260 : 300 + i * 90; for (let k = 0; k < n; k++) c.step(null); c.draw(); }); // everyone has been at it for a while
const inp = blank();
const say = s => { $('#now').textContent = s; };
const follow = id => $(`#links [data-to="${id}"]`)?.click();
const term = new Term({
  play: id => enter(GAMES.findIndex(g => g.id === id)), wall: () => go('wall'), leave: () => setTimeout(() => follow('home'), S.calm ? 0 : 350), open: follow, touch: () => S.touch,
  pause: on => { S.calm = on; term.still = on; if (room) room.calm = on; return on; },
  theme: t => { theme = t; S.room?.theme(t); term.dirty = true; }, sound: v => v === undefined ? snd.on : snd.set(v), lights: v => { if (!S.room) return false; if ((v === 'on') === S.room.lampOn && /^(on|off)$/.test(v)) return S.room.lampOn; snd.relay(); return S.room.toggle(); }, dust: () => { if (S.room) S.room.puff = 1; }, best: store.best, frame: i => cabs[i]?.game_.d, say: l => { const t = plain(l); if (t) { const p = document.createElement('p'); p.textContent = t; $('#log').append(p); while ($('#log').children.length > 40) $('#log').firstChild.remove(); } } });
let theme = 'amber'; term.still = S.calm;

// the key caps are printed in the first face, the spines, covers and tapes in the others
await Promise.race([Promise.all(['700 46px JB', '40px Serif', '40px Slim', '40px Foil', '40px Hand', '40px Poster'].map(f => document.fonts.load(f).catch(() => { }))), new Promise(r => setTimeout(r, 1500))]);
// ---------- the room, or a flat screen when there is no WebGL
const force = location.hash === '#flat'; let flat = null;
try { if (force) throw 0; S.room = new Room($('#gl'), cabs, term, Math.min(innerWidth, innerHeight) < 560); } catch (e) { S.room = null; body.classList.add('flat'); $('#gl').hidden = true; $('#flat').hidden = false; $('#flat').removeAttribute('aria-hidden'); const c = $('#flat').getContext('2d'); flat = { c, img: c.createImageData(W, H), pal: GAMES.map(g => palette(g.tint)), wall: [] }; }
const room = S.room;
$('#gl').addEventListener('webglcontextlost', e => { e.preventDefault(); S.lost = true; }); $('#gl').addEventListener('webglcontextrestored', () => location.reload());
if (flat) { $('#pics').hidden = false; GAMES.forEach((g, i) => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.onclick = () => press(g.id); c.onpointerenter = () => { S.near = i; }; c.onpointerleave = () => { S.near = -1; }; $('#pics').append(c); flat.wall.push(c.getContext('2d')); }); }

// ---------- the terminal obeys
const sync = () => { if (cmd.value !== term.text) cmd.value = term.text; cmd.setSelectionRange(term.caret, term.caret); hint(); };
// the screen a half-typed line is heading for lights up on the wall
function hint() { const l = term.text ? options(term.text) : [], id = l[0]?.replace(/^(run|cd|info) /, ''); S.want = l.length ? GAMES.findIndex(g => g.id === id) : -1; }
// something you point at is typed out for you, letter by letter, and then run
function press(s) { if (S.mode === 'intro') begin(); term.set(''); if (calmQ.matches) return run(s); S.auto = { s, n: 0, t: 0 }; }
function run(s) { S.auto = null; S.sel = S.near = S.want = -1; term.set(s); term.enter(); if (term.view && S.mode === 'wall') go('term'); sync(); }
function typed(dt) { const a = S.auto; if (!a) return; a.t += dt; const n = Math.min(a.s.length, a.t * 34 | 0); if (n > a.n) { a.n = n; const ch = a.s[n - 1]; room?.press(ch); snd.key(ch); term.set(a.s.slice(0, n)); } if (a.t > a.s.length / 34 + .16) { room?.press('\n'); snd.key('\n'); run(a.s); } }

// ---------- where things may be drawn
const vv = window.visualViewport; let dpr = 1, slow = 0, cap = 1, fresh = 2;
function rect(mode = S.mode) {
  const w = innerWidth, h = innerHeight;
  if (mode === 'play') { if (!S.touch) return [8, 14, w - 16, h - 28]; return h < 480 && w > h ? [10, 40, w - 20, h - 48] : [4, 72, w - 8, Math.max(160, h * .62)]; }
  if (mode === 'term') { const vh = vv ? Math.min(h, vv.height) : h, top = 10 + (vv ? vv.offsetTop : 0); if (w < h * .86) return [3, top + (vh > h - 120 ? h * .06 : 0), w - 6, Math.min(w * .82 + 8, vh - 16)]; return [10, top, w - 20, vh - 20]; }
  return [6, 6, w - 12, h - 12];
}
function size() { fresh = 2; const w = innerWidth, h = innerHeight; dpr = Math.min(devicePixelRatio || 1, Math.min(w, h) < 560 ? 1.5 : 1.75) * cap; if (term.narrow !== w < 560) { term.narrow = w < 560; if (S.booted && !term.used) { term.fresh(); term.flush(); } } if (room) { room.resize(w, h, dpr, h); room.view && room.pose ? room.refit(rect()) : room.go(target(), rect(), true); } }
const target = () => S.mode === 'play' ? S.i : S.mode === 'term' ? 12 : 'wall';

// ---------- moving about
function go(mode, cut) {
  const was = S.mode; if (was === 'intro') { room?.screens.forEach(s => { s.power = 1; if (calmQ.matches) s.on.value = 1; }); if (!S.booted) { S.booted = true; term.boot(); } if (calmQ.matches) term.flush(); }
  S.mode = mode; S.halt = false; S.sel = S.near = S.want = -1; body.dataset.at = mode; S.fling = 0; if (room) room.hush = S.touch;
  if (flat) { body.classList.toggle('walled', mode === 'wall'); if (mode === 'wall') cabs.forEach((_, i) => paint(flat.wall[i], cabs[i].f, flat.pal[i])); }
  if (was === 'play' && mode !== 'play' && S.i >= 0) { cabs[S.i].start('demo'); S.i = -1; } if (mode === 'play') cmd.blur(); point(null); term.hot = null; term.dirty = true;
  room?.go(target(), rect(), cut || S.calm && calmQ.matches); if (mode !== 'play' && !S.touch) focus();
}
function enter(i) { if (i < 0) return; if (S.mode === 'intro') begin(); S.i = i; cabs[i].start('ready', voice(i)); snd.disk(); go('play'); say(`Playing ${GAMES[i].name}. ${GAMES[i].keys.join('. ')}. Escape goes back to the terminal.`); }
function bank() { const c = cabs[S.i]; if (c.mode === 'play') store.save(GAMES[S.i].id, c.g.score); }
// out of a game, back to the prompt that started it, with the score printed
function leave() { if (S.mode !== 'play') return; const i = S.i, c = cabs[i]; bank(); const s = c.g.score, got = s > 0 && c.mode !== 'ready', best = s >= store.best(GAMES[i].id); snd.tube(); go('term'); if (got) { term.put([[`${GAMES[i].name}: ${s}${best ? ', your best' : ''}.`, 5]]); term.used = true; } say('Back at the terminal.'); }
function again() { S.halt = false; cabs[S.i].again(); say('New game.'); }
function focus() { cmd.focus({ preventScroll: true }); }

// ---------- the prompt: a real text field, out of sight, whose words appear on the glass
cmd.addEventListener('focus', () => { term.focus = true; term.dirty = true; }); cmd.addEventListener('blur', () => { term.focus = false; term.dirty = true; });
cmd.addEventListener('input', () => { S.auto = null; S.sel = S.near = -1; const a = cmd.value, ch = a.length > term.text.length ? a[(cmd.selectionStart || 1) - 1]?.toLowerCase() : '\b'; room?.press(ch); snd.key(ch); term.set(a, cmd.selectionStart ?? a.length); if (S.mode === 'intro') begin(); else if (S.mode === 'wall') go('term'); sync(); });
function send() { S.auto = null; room?.press('\n'); snd.key('\n'); S.want = -1; if (!term.text && S.mode === 'wall') return S.sel >= 0 ? press(GAMES[S.sel].id) : go('term'); if (!term.text) { if (term.guess) return press(term.guess); term.enter(); return; } run(finish(term.text)); }
$('#line').addEventListener('submit', e => { e.preventDefault(); send(); });
cmd.addEventListener('keydown', e => {
  const k = e.key, end = cmd.selectionStart === cmd.value.length; e.stopPropagation(); if (e.metaKey || e.altKey) return; if (e.ctrlKey) { if (k === 'c' && cmd.selectionStart === cmd.selectionEnd || k === 'u') { e.preventDefault(); term.set(''); sync(); } else if (k === 'l') { e.preventDefault(); run('clear'); } return; }
  if (S.mode === 'intro') begin();
  if (k === 'Enter') { e.preventDefault(); send(); } else if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); if (S.mode === 'wall') return go('term'); term.recall(k === 'ArrowUp' ? -1 : 1); sync(); }
  else if (k === 'Tab' && term.text && end) { if (term.complete(e.shiftKey ? -1 : 1)) { e.preventDefault(); room?.press('\t'); snd.key('\t'); sync(); } }
  else if (k === 'ArrowRight' && term.text && end) { const m = options(term.text)[0]; if (m && m !== term.text) { e.preventDefault(); term.set(m); sync(); } }
  else if ((k === 'ArrowLeft' || k === 'ArrowRight') && !term.text && S.mode === 'wall') { e.preventDefault(); step(k === 'ArrowRight' ? 1 : -1); }
  else if (k === 'PageUp' || k === 'PageDown') { e.preventDefault(); term.back += k === 'PageUp' ? 90 : -90; term.dirty = true; } else if (k === 'Escape') { e.preventDefault(); S.auto = null; if (term.text) { term.set(''); sync(); } else go(S.mode === 'wall' ? 'term' : 'wall'); } else if (/^Arrow|Home|End/.test(k)) requestAnimationFrame(() => term.set(cmd.value, cmd.selectionStart));
});
// left and right walk along the shelves
function step(d) { const o = room ? room.order.map(id => GAMES.findIndex(g => g.id === id)) : GAMES.map((_, i) => i), n = o.indexOf(S.sel); S.sel = o[n < 0 ? d > 0 ? 0 : 11 : (n + d + 12) % 12]; S.near = -1; snd.key('a'); say(GAMES[S.sel].name); }

// ---------- keys while playing
const KEY = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd', Space: 'a', Enter: 'go', KeyX: 'b', KeyF: 'b', ShiftLeft: 'b', KeyZ: 'c', KeyC: 'c' };
const push = k => { if (!inp.held[k]) inp.hit[k] = 1; inp.held[k] = 1; }, lift = k => { inp.held[k] = 0; };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (S.mode === 'play') { if (e.code === 'Escape' || e.key === '/') { e.preventDefault(); return leave(); } if (e.code === 'KeyP') { S.halt = !S.halt; return; } if (e.code === 'KeyR' && !e.repeat) return again(); if (e.code === 'KeyM' && !e.repeat) return void snd.set(!snd.on); const k = KEY[e.code]; if (k || e.key.length === 1) { e.preventDefault(); if (S.halt) S.halt = false; else if (!k && !e.repeat && cabs[S.i].mode === 'ready') inp.hit.go = 1; if (k && !e.repeat) push(k); } return; }
  if (e.key === 'Escape') { focus(); return go(S.mode === 'wall' ? 'term' : 'wall'); } if (e.key.length === 1 && e.key !== ' ' || e.key === 'Enter' || /^Arrow/.test(e.key)) focus();
});
addEventListener('keyup', e => { const k = KEY[e.code]; if (k) lift(k); }); addEventListener('blur', () => { inp.held = {}; inp.p.down = false; });

// ---------- pointer
const row = e => room ? room.over(12, e.clientX, e.clientY).y : point(e).y; // the terminal's own line under a finger
let down = null;
function point(e) { // what is under the pointer
  if (!e) { S.near = -1; if (room) room.lean = null; body.classList.remove('hot'); if (term.hot) { term.hot = null; term.dirty = true; } return null; }
  if (!room) { const r = $('#flat').getBoundingClientRect(), x = (e.clientX - r.left - 10) / (r.width - 20) * W, y = (e.clientY - r.top - 10) / (r.height - 20) * H, on = x > 0 && y > 0 && x < W && y < H; const l = S.mode !== 'play' && on ? term.point(x, y) : null; body.classList.toggle('hot', !!l); return { part: 'glass', i: 12, x, y, on }; }
  const h = room.pick(e.clientX, e.clientY); let hot = false; room.lean = S.mode === 'term' && h?.part === 'key' ? h.ch : null; if (S.mode === 'term') hot = !!(h?.part === 'glass' && h.i === 12 ? term.point(h.x, h.y) : (term.point(null), h && h.part !== 'case')); else if (S.mode === 'wall') { hot = !!h; S.near = h && h.i < 12 ? h.i : -1; } body.classList.toggle('hot', hot); return h;
}
const place = e => { const p = inp.p; if (room) { const o = room.over(S.i, e.clientX, e.clientY); p.x = o.x; p.y = o.y; p.on = o.on; } else { const o = point(e); p.x = o.x; p.y = o.y; p.on = o.on; } p.moved = true; };
// thumbs: every game is played on the glass itself, so there is no pad to draw
const slides = /^(breakout|pong|invaders)$/, only = d => { for (const k of 'lrud') inp.held[k] = k === d ? 1 : 0; };
function drag(e) {
  const id = GAMES[S.i].id, d = down, dx = e.clientX - d.x, dy = e.clientY - d.y, q = Math.max(Math.abs(dx), Math.abs(dy)); if (slides.test(id)) { d.swiped = d.swiped || q > 14; return place(e); }
  if (id === 'asteroids') { const x = e.clientX - d.x0, y = e.clientY - d.y0; inp.held.l = x < -16 ? 1 : 0; inp.held.r = x > 16 ? 1 : 0; inp.held.u = y < -26 ? 1 : 0; if (y > 70 && !d.jumped) { d.jumped = true; inp.hit.d = 1; } if (Math.hypot(x, y) > 16) d.swiped = true; return; }
  if (q > 26) { const k = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'r' : 'l' : dy > 0 ? 'd' : 'u'; if (id !== 'tetris' || k !== 'u') inp.hit[k] = id === 'tetris' && k === 'd' ? 0 : 1; only(id === 'tetris' && k !== 'd' ? null : k); d.dir = k; d.x = e.clientX; d.y = e.clientY; d.swiped = true; }
}
function release(d) { only(null); inp.p.down = false; if (GAMES[S.i]?.id === 'tetris' && d?.dir === 'd' && performance.now() - d.t < 260) inp.hit.a = 1; }
view.addEventListener('pointermove', e => {
  if (room) room.look = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; if (S.mode === 'play') { if (e.pointerType === 'touch') { if (down && e.pointerId === down.id) drag(e); return; } place(e); body.classList.remove('hot'); return; }
  if (e.pointerType !== 'touch') point(e); else if (down) { down.far = Math.max(down.far, Math.hypot(e.clientX - down.x0, e.clientY - down.y0)); if (S.mode === 'term') { const y = row(e), n = performance.now(); if (down.far > 14) { const d = y - down.fy; term.back += d; term.dirty = true; down.v = down.v * .6 + d / Math.max(.004, (n - down.at) / 1000) * .4; } down.fy = y; down.at = n; } }
});
view.addEventListener('pointerleave', () => { if (S.mode !== 'play') point(null); if (room) room.look = [0, 0]; });
view.addEventListener('pointerdown', e => {
  if (e.target.closest?.('#pics')) return; const touch = e.pointerType === 'touch', id = GAMES[S.i]?.id;
  if (touch && !S.touch) { S.touch = true; if (S.mode === 'play') room?.refit(rect()); } if (S.mode === 'intro') begin(); if (touch && down && S.mode === 'play') { if (/^(asteroids|invaders|breakout)$/.test(id)) inp.hit.a = 1; else if (id === 'tetris') inp.hit.u = 1; return; } // a second thumb fires or turns
  down = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, far: 0, touch, t: performance.now(), at: performance.now(), v: 0, btn: e.button }; S.fling = 0; if (S.mode === 'term' && touch) down.fy = row(e); try { view.setPointerCapture(e.pointerId); } catch { }
  if (S.mode !== 'play') return; e.preventDefault(); if (S.halt) { S.halt = false; down = null; return; }
  if (touch && !(room ? room.over(S.i, e.clientX, e.clientY) : point(e)).on && e.clientY < innerHeight * .4) { down.off = true; return; }
  const h = touch ? null : room?.pick(e.clientX, e.clientY); if (h?.part === 'case') { room.thump(h.i); snd.thump(); down.case = true; return; }
  if (!touch || slides.test(id)) place(e); if (e.button === 2) { inp.p.alt = true; return; } inp.p.down = !touch || id !== 'dino'; inp.p.hit = !touch || id === 'breakout'; if (touch && id === 'minesweeper') { place(e); down.hold = setTimeout(() => { if (down && !down.swiped) { inp.p.alt = true; down.used = true; navigator.vibrate?.(12); } }, 380); }
});
view.addEventListener('pointerup', e => {
  const d = down; if (d && e.pointerId !== d.id) return; down = null; if (!d) return; clearTimeout(d.hold);
  if (S.mode === 'play') { if (d.off) { if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 20) leave(); return; } release(d); if (!d.case && !d.used && !d.swiped && d.btn === 0) { const id = GAMES[S.i].id; if (d.touch && cabs[S.i].mode === 'play') { if (/^(tetris|frogger)$/.test(id)) inp.hit.u = 1; else if (/^(asteroids|dino)$/.test(id)) inp.hit.a = 1; } place(e); inp.p.tap = true; } return; }
  inp.p.down = false; if (d.touch && d.far > 14) { if (S.mode === 'term' && performance.now() - d.at < 80) S.fling = clamp(d.v, -1600, 1600); return; } if (d.btn !== 0) return;
  const h = point(e); if (S.mode === 'term') { const l = term.hot; if (l) { press(l.run); if (S.touch) point(null); return; } if (h?.part === 'key') { focus(); key(h.ch); return; } if (h?.part === 'case') { room.thump(h.i, .7); snd.thump(); } if (h?.part === 'bulb') return cord(); if (h && h.i < 12) return press(GAMES[h.i].id); focus(); return; }
  if (S.mode === 'wall' && h) { if (h.part === 'bulb') return cord(); if (h.i >= 0 && h.i < 12) press(GAMES[h.i].id); else { go('term'); if (S.touch) focus(); } }
});
view.addEventListener('pointercancel', () => { if (down) { clearTimeout(down.hold); if (S.mode === 'play') release(null); } down = null; }); view.addEventListener('contextmenu', e => e.preventDefault()); view.addEventListener('mousedown', e => { if (S.mode !== 'play') e.preventDefault(); });
view.addEventListener('wheel', e => { if (S.mode === 'term') { term.back -= e.deltaY * .35; term.dirty = true; } }, { passive: true });
const cord = () => press(room.lampOn ? 'lights off' : 'lights on');
function key(ch) { if (ch === '\n') return send(); if (ch === '\b') term.set(term.text.slice(0, -1)); else if (ch === '\t') term.complete(); else if (ch.charCodeAt(0) > 31) term.set(term.text + ch); room.press(ch); snd.key(ch); sync(); }

// ---------- time
let acc = 0;
function tick(dt) {
  S.t += dt; S.frames++;
  // the wall wakes up one screen at a time, then you sit down at the terminal
  if (S.mode === 'intro') { const n = S.t / .1 | 0; if (room) room.screens.forEach((s, i) => { const at = i === 12 ? 1 : 3 + room.order.indexOf(GAMES[i].id); if (n >= at && !s.power) { s.power = 1; snd.tube(); } }); if (S.t > 2) begin(); }
  if (S.mode === 'play') { const c = cabs[S.i]; if (!S.halt) { acc = Math.min(acc + dt, .1); let first = true; while (acc >= 1 / 60) { acc -= 1 / 60; const r = c.step(inp, 1 / 60); if (r === 'over') say(`Game over. ${c.g.score} points.`); if (first) { inp.hit = {}; const p = inp.p; p.hit = p.tap = p.alt = p.moved = false; first = false; } } if (c.mode === 'play') snd.bed(GAMES[S.i].id, c.g, dt); } c.live = true; }
  if (room) room.meant = S.mode !== 'wall' ? -1 : S.near >= 0 ? S.near : S.sel >= 0 ? S.sel : S.want;
  { const m = S.mode === 'wall' ? S.near >= 0 ? S.near : S.sel >= 0 ? S.sel : null : null; if (m !== term.mark) { term.mark = m; term.dirty = true; } if (flat) { const n = m ?? -1; if (n !== flat.on) { flat.on = n; [...$('#pics').children].forEach((c, i) => c.classList.toggle('on', i === n)); } } } typed(dt);
  if (S.fling) { term.back += S.fling * dt; S.fling *= Math.exp(-dt * 4.2); if (Math.abs(S.fling) < 8 || S.mode !== 'term') S.fling = 0; term.dirty = true; }
  term.step(dt); room?.tick(dt);
}
function begin() { if (S.mode === 'intro') go('term', calmQ.matches); }

const due = cabs.map((_, i) => -i / 12 / 15); let last = performance.now(), tp = 0, frozen = false;
function paint(c, src, p) { const o = flat.img.data; for (let i = 0; i < src.d.length; i++) { const k = src.d[i] * 3; o[i * 4] = p[k] * 255; o[i * 4 + 1] = p[k + 1] * 255; o[i * 4 + 2] = p[k + 2] * 255; o[i * 4 + 3] = 255; } c.putImageData(flat.img, 0, 0); }
function draw(dt = 1 / 60) {
  const far = S.mode === 'play', still = S.calm || S.halt || far && S.touch; if (still && !frozen) cabs.forEach(c => { c.glow = 6; }); frozen = still; // on a phone the other screens hold still while you play
  cabs.forEach((c, i) => { // the attract screens take turns, fifteen pictures a second each
    due[i] += dt; const active = c.mode !== 'demo'; let show = c.live || !c.seen; if (!active && !still && due[i] >= 1 / 15) { const n = Math.min(8, Math.round(due[i] * 60)); if (!far || due[i] >= 1 / 8 || i % 3 === S.frames % 3) { for (let k = 0; k < n; k++) c.step(null); due[i] = 0; show = true; } } if (!show) { if (room && c.glow > 0) { c.glow--; room.upload(room.screens[i], 1 / 20); } return; } c.glow = S.calm || active ? 6 : 0; c.draw(S.touch, active && S.halt); c.live = false; c.seen = true; const s = room?.screens[i]; if (s) room.upload(s, active ? dt : 1 / 15); else if (flat && S.mode === 'wall') paint(flat.wall[i], c.f, flat.pal[i]); if (i === term.show || i === term.was || term.lines.some(l => l.card === c.def)) term.dirty = term.dirty || S.mode !== 'play';
  });
  tp += dt; if (term.dirty && (tp > 1 / 30 || !term.seen) || !term.seen) { term.draw(); term.seen = true; tp = 0; term.glow = 8; if (room) room.upload(room.screens[12], 1 / 30); } else if (room && term.glow > 0) { term.glow--; room.upload(room.screens[12], 1 / 60); }
  if (room) room.draw(); else if (S.mode !== 'wall') paint(flat.c, S.mode === 'play' ? cabs[S.i].f : term.f, S.mode === 'play' ? flat.pal[S.i] : palette(theme));
}
function loop(now) {
  requestAnimationFrame(loop); if (S.held || S.lost || document.hidden) { last = now; return; } const raw = (now - last) / 1000; last = now; const dt = clamp(raw, .001, .05); tick(dt); draw(dt);
  if (fresh > 0) { fresh--; return; } if (raw > .024) slow += raw > .1 ? 6 : raw > .05 ? 2 : 1; else slow = Math.max(0, slow - .5); // the frames right after a resize or a return to the tab do not count
  if (slow > 45 && cap > .56 && dpr > .71) { cap *= .84; slow = 0; size(); }
}
addEventListener('resize', size); const lift_ = () => { if (S.mode === 'term') room?.refit(rect()); }; vv?.addEventListener('resize', lift_); vv?.addEventListener('scroll', lift_); document.addEventListener('visibilitychange', () => { fresh = 2; if (document.hidden) { inp.held = {}; if (S.mode === 'play' && cabs[S.i].mode === 'play') S.halt = true; } });
calmQ.addEventListener('change', () => { S.calm = calmQ.matches; term.still = S.calm; if (room) room.calm = room.still = S.calm; });

if (room) { room.calm = S.calm; room.still = calmQ.matches; }
size(); if (flat || calmQ.matches) begin(); else if (!S.touch) focus(); draw(); $('#gl').classList.add('on'); last = performance.now(); requestAnimationFrame(loop);
window.site = { hold: v => { S.held = v; }, tick: (dt = 1 / 60) => tick(dt), draw: (dt = 1 / 60) => draw(dt), run(n, dt = 1 / 60) { for (let i = 0; i < n; i++) { tick(dt); if (i % 4 === 3 || i === n - 1) draw(dt * 4); } }, S, cabs, term, inp, room, go, enter, leave, snd, store, GAMES, press, exec: run, ready: true };
