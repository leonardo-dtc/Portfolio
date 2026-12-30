import { stage, makeDrum, clamp, mix, ss, lin, T } from './drum.js';
import { TUNES, read } from './tunes.js';
import * as snd from './sound.js';
import { makeDial } from './dial.js';
import { makeSparks } from './sparks.js';
import { engrave, clean } from './name.js';
const $ = s => document.querySelector(s), gl = $('#gl'), calm = matchMedia('(prefers-reduced-motion: reduce)'), HEAD = .5, KEY = 'music-box-1';
const VOICES = { box: 'box', piano: 'piano', glass: 'glass' };
let S; try { S = stage(gl); } catch { $('#flat').hidden = false; gl.hidden = $('#pill').hidden = $('#hint').hidden = true; window.wound?.(true); throw Error('no WebGL'); }
let kept = {}; try { kept = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { } };

/* ---------- drums ---------- */
class Drum {
  constructor(t) { this.t = t; Object.assign(this, t.text ? engrave(kept.name || t.text) : read(t)); this.form = 0; this.formTo = 1; this.pace = 1; const NX = this.comb.length, NY = this.steps, n = NX * NY; Object.assign(this, { NX, NY, d: makeDrum({ NX, NY }), on: new Uint8Array(n), v: new Float32Array(n), u: new Float32Array(n), rings: [], head: 0, slide: 0, wake: 0, R: NY / (Math.PI * 2) });
    const R = t.ramp.map(lin); this.hue = this.comb.map((_, x) => { const q = clamp(x / (NX - 1)) * (R.length - 1), i = Math.min(R.length - 2, q | 0); return R[i].map((c, k) => mix(c, R[i + 1][k], q - i)); });
    this.d.U.L.value.set(-.62, .62, .5).normalize(); this.d.U.soft.value = .09; this.load(t.text ? this.notes : kept[t.id] || this.notes); }
  load(list) { this.on.fill(0); for (const i of list) if (i >= 0 && i < this.on.length) this.on[i] = 1; }
  list() { return [...this.on].flatMap((e, i) => e ? [i] : []); }
  save() { if (this.t.text) return; const l = this.list(); if (l.join() === [...this.notes].sort((a, b) => a - b).join()) delete kept[this.t.id]; else kept[this.t.id] = l; keep(); }
  ring(i, up = 1) { this.rings.push({ x: i % this.NX, y: i / this.NX | 0, t: 0, s: up }); if (this.rings.length > 26) this.rings.shift(); this.u[i] -= 9 * up; }
}
const drums = {}, get = i => drums[i] ||= new Drum(TUNES[i]), NAME = TUNES.findIndex(t => t.text), sparks = makeSparks();
let cur = Math.max(0, TUNES.findIndex(t => t.id === kept.last)), dr, old = null, voice, playing = false, dark = 0, darkTo = 0, hot = -1, key = -1, spin = 0, fast = 1, laps = 0, ready = false, kick = 0, clock = 0, idle = 0;

/* ---------- a drum in a link: #tune-notes, the notes as gaps between them ---------- */
const deltas = l => l.map((v, i, a) => (v - (i ? a[i - 1] : -1)).toString(36)).join('-');
const pack = d => { if (d.text === undefined) return TUNES[cur].id + '-' + deltas(d.list()); const l = d.list(), same = l.join() === [...d.notes].sort((a, b) => a - b).join(); return 'name-' + d.text.toLowerCase().replace(/[^a-z0-9]+/g, '_') + (same ? '' : '-' + deltas(l)); };
function unpack() { const p = location.hash.slice(1).split('-'), i = TUNES.findIndex(t => t.id === p[0]); if (i < 0) return false; if (i === NAME && p[1]) { kept.name = clean(p[1].replace(/_/g, ' ')); drums[i]?.d.free(); drums[i] = null; p.splice(1, 1); } cur = i; const d = get(i); if (p.length > 1) { let at = -1; d.load(p.slice(1).filter(Boolean).slice(0, d.on.length).map(v => at += parseInt(v, 36) || 0)); } return true; }

/* ---------- choosing ---------- */
const say = m => { $('#live').textContent = m; }, pill = $('#pill'), box = $('#name');
function pick(i, first) { const t = TUNES[i]; if (!first) { old = dr; old.formTo = 0; old.pace = 1.7; old.rings.length = 0; sparks.clear(); } cur = i; dr = get(i); dr.head = 0; dr.wake = -.55; dr.done = -1; dr.form = 0; dr.formTo = 1; dr.pace = 1; laps = 0; fast = 1; dr.rings.length = 0; if (old === dr) old = null; if (calm.matches) { old = null; dr.form = 1; dr.wake = 0; } hot = key = -1; spin = 0;
  voice = kept['v-' + t.id] || t.voice; ui(); $('#who').textContent = t.text ? 'Every letter is a note' : `${t.name}, ${t.by}`; kept.last = t.id; keep(); box.hidden = !t.text; if (t.text) $('#text').value = kept.name ? dr.text : ''; aim(); }
const ui = () => { $('#play').setAttribute('aria-label', playing ? 'Pause' : 'Play'); pill.classList.toggle('going', playing); $('#tune').textContent = dr.text ? nice(dr.text) : dr.t.name; dr.t.ramp.forEach((c, i) => document.body.style.setProperty('--' + 'abc'[i], c)); };
const nice = s => s.toLowerCase().replace(/(^|[ '&-])[a-z]/g, m => m.toUpperCase());

/* ---------- the clock: notes are booked a moment ahead, so a slow frame never bends the beat ---------- */
let t0 = 0, h0 = 0, booked = 0;
const anchor = () => { t0 = snd.now(); h0 = dr.head; booked = Math.floor(dr.head + 1e-4); };
function start(on) { if (on) { snd.wake(); spin = 0; anchor(); if (dr.head < .001) booked = -1; } playing = on; ui(); if (on) $('#hint').classList.add('off'); }
const rate = () => dr.t.rate * fast, wrap = (y, n) => ((y % n) + n) % n;
// a row of an engraved letter is strummed, left to right, like a thumb across a comb
function sound(step, at, loud) { const y = wrap(step, dr.NY), r = []; for (let x = 0; x < dr.NX; x++) if (dr.on[y * dr.NX + x]) r.push(dr.comb[x]); const l = loud / Math.sqrt(Math.max(1, r.length / 3)); r.forEach((m, k) => snd.pluck(m, voice, dr.strum ? Math.max(at, snd.now()) + k * .024 : at, l)); }
function pass(step) { const y = wrap(step, dr.NY); let n = 0; for (let x = 0; x < dr.NX; x++) if (dr.on[y * dr.NX + x]) { n++; dr.ring(y * dr.NX + x, dr.strum ? .6 : 1); if (!calm.matches && (!dr.strum || n % 3 === 1)) for (let q = 0; q < (dr.strum ? 1 : 3); q++) toss(x); } kick = Math.min(1, kick + n * .3); }
// what the comb strikes flies off: from the line, away from the drum
function toss(x, up = 1) { const r = dr.R + 1.4; sparks.add(x + .5 - dr.NX / 2, Math.sin(HEAD) * r, Math.cos(HEAD) * r, Math.sin(HEAD), Math.cos(HEAD), dr.hue[x], up); }

/* ---------- pointer ---------- */
const ray = new T.Raycaster(), m = new T.Vector2();
function at(e) { m.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(m, S.cam); const { origin: o, direction: d } = ray.ray;
  const hit = r => { const a = d.y * d.y + d.z * d.z, b = o.y * d.y + o.z * d.z, c = o.y * o.y + o.z * o.z - r * r, q = b * b - a * c; if (q < 0) return -1; const t = (-b - Math.sqrt(q)) / a, x = Math.floor(o.x + d.x * t + dr.NX / 2), y = Math.floor(Math.atan2(o.y + d.y * t, o.z + d.z * t) * dr.R + dr.d.U.off.value); return x < 0 || x >= dr.NX ? -1 : dr.d.id(x, y); };
  const top = hit(dr.R + 1); return top >= 0 && dr.on[top] ? top : hit(dr.R + .12); }
let g = null;
gl.addEventListener('pointerdown', e => { if (e.button) return; if (shut()) return; gl.setPointerCapture(e.pointerId); snd.wake(); g = { x: e.clientX, y: e.clientY, i: at(e), moved: 0, ly: e.clientY, lt: performance.now(), was: playing }; spin = 0; });
const look = [0, 0], turned = [0, 0]; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { look[0] = e.clientX / innerWidth * 2 - 1; look[1] = e.clientY / innerHeight * 2 - 1; } });
gl.addEventListener('pointermove', e => { if (!g) { hot = e.pointerType === 'mouse' ? at(e) : -1; gl.classList.toggle('on', hot >= 0); return; }
  if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) > 7) { g.moved = 1; g.ly = e.clientY; if (playing) start(false); gl.classList.add('turn'); hot = -1; $('#hint').classList.add('off'); }
  if (g.moved) { const n = performance.now(), dy = (e.clientY - g.ly) / px; turn(dy); const s = dy / Math.max(.008, (n - g.lt) / 1000); spin = mix(spin, clamp(s, -40, 40), .5); g.ly = e.clientY; g.lt = n; } });
const drop = e => { if (!g) return; gl.classList.remove('turn'); if (g.moved) { if (performance.now() - g.lt > 90) spin = 0; if (g.was && Math.abs(spin) < 3) { spin = 0; start(true); } else if (g.was) g.was = 0, resume = 1; } else if (e.type === 'pointerup' && g.i >= 0) flip(g.i); g = null; };
let resume = 0; gl.addEventListener('pointerup', drop); gl.addEventListener('pointercancel', drop); gl.addEventListener('pointerleave', () => { if (!g) hot = -1; });
gl.addEventListener('wheel', e => { e.preventDefault(); snd.wake(); shut(); if (playing) start(false); resume = 0; $('#hint').classList.add('off'); spin = clamp(spin + e.deltaY * (e.deltaMode ? 16 : 1) * .03, -30, 30); }, { passive: false });
// By hand the drum plays both ways, as fast as it is turned
function turn(d) { const a = dr.head; dr.head += d; const A = Math.floor(a), B = Math.floor(dr.head); if (B > A) for (let s = Math.max(A + 1, B - 3); s <= B; s++) { sound(s, 0, .85); pass(s); } else if (B < A) for (let s = Math.min(A, B + 4); s > B; s--) { sound(s, 0, .85); pass(s); } }
function flip(i) { snd.wake(); idle = 0; dr.on[i] ^= 1; if (dr.on[i]) { snd.pluck(dr.comb[i % dr.NX], voice); dr.ring(i); } dr.save(); $('#hint').classList.add('off'); }

/* ---------- the dial, buttons and keys ---------- */
$('#play').onclick = () => { snd.wake(); resume = 0; start(!playing); };
const lights = () => { snd.click(); darkTo = darkTo ? 0 : 1; document.body.classList.toggle('dark', !!darkTo); $('meta[name=theme-color]').content = darkTo ? '#0b0c10' : '#e9eaec'; ui(); return true; };
const reset = () => { dr.load(dr.notes); dr.save(); say(dr.notes.length ? 'The tune is back as it was.' : 'The drum is empty.'); dr.wake = 0; };
let sent; const send = () => { try { history.replaceState(null, '', '#' + pack(dr)); } catch { location.hash = pack(dr); } const b = $('#tune'), tell = s => { b.textContent = s; say(s); clearTimeout(sent); sent = setTimeout(ui, 2200); }; (navigator.clipboard?.writeText(location.href) || Promise.reject()).then(() => tell('Link copied'), () => tell('Link is in the address')); };
// every tune's mark on the dial is its own first notes
const dots = i => { const t = TUNES[i], d = t.lines.length ? read(t) : null; if (!d) return ''; const top = []; for (let y = 0; y < d.steps && top.length < 5; y++) { const r = d.notes.filter(n => (n / d.comb.length | 0) === y).map(n => n % d.comb.length); if (r.length) top.push(Math.max(...r)); } const lo = Math.min(...top), hi = Math.max(...top) || 1; return top.map((v, k) => `<rect x="${-10.4 + k * 4.3}" y="${(5 - (v - lo) / Math.max(1, hi - lo) * 13).toFixed(1)}" width="3.5" height="3.5" rx=".9" fill="${t.ramp[k * 3 / 5 | 0]}"/>`).join(''); };
const with_ = (i, v) => { snd.wake(); if (v) { voice = v; kept['v-' + TUNES[i].id] = v; keep(); } if (i !== cur) pick(i); else ui(); start(true); }, count = i => drums[i]?.list().length ?? read(TUNES[i]).notes.length;
const VO = [['Box', 'steel comb'], ['Piano', 'soft felt'], ['Glass', 'struck glass']];
const items = TUNES.slice(0, 8).map((t, i) => ({ label: t.name.replace(' in C', '').replace(' in D', '').replace(' No. 1', ''), name: t.name, icon: dots(i), glow: t.ramp, hub: () => [count(i), t.id === 'daybreak' ? 'notes, by Leonardo' : t.id === 'korobeiniki' ? 'notes, a folk song' : `notes by ${t.by}`], act: () => with_(i), subs: VO.map(([n, d]) => ({ label: n, hub: [n, d], act: () => with_(i, n.toLowerCase()) })) }));
items.push({ label: 'Yours', icon: '<path class="ln" d="M-8 5.5 5 -7.5l3.4 3.4L-4.6 8.9l-4.6 1.2z"/>', glow: TUNES[NAME].ramp, hub: ['Yours', 'to write'], subs: [{ label: 'A name', hub: ['Name', 'engrave it'], act: () => { with_(NAME); setTimeout(() => $('#text').focus({ preventScroll: true }), 60); } }, { label: 'Empty', hub: ['Empty', 'raise your own'], act: () => { if (cur !== 8) pick(8); start(true); } }] });
items.push({ label: 'The box', icon: '<path class="ln" d="M-9 -4h7M6 -4h3M-9 4h2M1 4h8"/><circle class="ln" cx="2" cy="-4" r="3.2"/><circle class="ln" cx="-3" cy="4" r="3.2"/>', glow: ['#8a93a8', '#5b7cff', '#cfd6e6'], wide: .43, hub: ['The box', 'lights and links'], subs: [{ label: () => darkTo ? 'Lights on' : 'Lights off', hub: () => darkTo ? ['Day', 'lights on'] : ['Night', 'the notes glow'], act: lights }, { label: 'Reset', hub: ['Reset', 'as it was'], act: reset }, { label: 'Share', hub: ['Share', 'copies a link'], act: send }, { label: 'Leave', hub: ['Leave', 'back to Motion'], act: () => { $('#home').click(); return true; } }] });
let sat = 0; const dial = makeDial({ root: $('#dial'), svg: $('#ring'), items, calm, onToggle: v => { document.body.classList.toggle('dialing', v); pill.classList.toggle('away', v); pill.inert = v; dialTo = v ? 1 : 0; if (v) { $('#hint').classList.add('off'); snd.wake(); } else if (!sat) $('#more').focus({ preventScroll: true }); sat = 0; },
  // the ring is a comb too: pointing along it plays the first note of each tune
  onPoint: (i, k, moved) => { snd.click(k >= 0 ? 1.4 : 1); if (moved && !playing && i < 8) { const t = read(TUNES[i]), top = Math.max(...t.notes.filter(n => n < t.comb.length * 3)) % t.comb.length; snd.pluck(t.comb[top] || 72, voice, 0, .5); } lit = i < 8 ? TUNES[i].ramp.map(lin) : null; } });
let dialTo = 0, dialO = 0, lit = null; $('#dial').dataset.at = Math.min(8, cur); $('#more').onclick = e => { snd.wake(); dial.S.at = Math.min(8, cur); dial.open(true, e.detail === 0); }; const shut = () => { if (dial.isOpen) { sat = 1; dial.open(false); return true; } };
// the name: rebuilt as it is typed
let typing; $('#text').addEventListener('input', e => { clearTimeout(typing); typing = setTimeout(() => { const v = clean(e.target.value).trim(); if (v) kept.name = v; else delete kept.name; keep(); const was = playing, o = dr; drums[NAME] = null; const d = get(NAME); old = null; o.d.free(); dr = d; d.form = 1; d.wake = 0; d.done = -1; hot = key = -1; laps = 0; ui(); aim(); if (was) start(true); say(d.text); }, 260); }); $('#name').addEventListener('submit', e => { e.preventDefault(); snd.wake(); $('#text').blur(); dr.head = 0; start(true); });
const NAMES = ['C', 'C sharp', 'D', 'E flat', 'E', 'F', 'F sharp', 'G', 'G sharp', 'A', 'B flat', 'B'];
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const c = document.activeElement === gl || document.activeElement === document.body, k = e.key; if (/^m$/i.test(k) && document.activeElement !== $('#text') && !dial.isOpen) { e.preventDefault(); snd.wake(); dial.S.at = Math.min(8, cur); return dial.open(true, true); } if (dial.isOpen && k === 'Escape') return void shut(); if (!c) return;
  if (k === ' ') { e.preventDefault(); $('#play').click(); idle = 0; } else if (k === ',' || k === '.') { snd.wake(); if (playing) start(false); spin = 0; turn(k === '.' ? 1 : -1); }
  else if (k.startsWith('Arrow')) { e.preventDefault(); gl.focus(); if (key < 0) key = dr.d.id(dr.NX >> 1, Math.floor(dr.head + 3)); else { let x = key % dr.NX, y = key / dr.NX | 0; x = clamp(x + (k === 'ArrowRight') - (k === 'ArrowLeft'), 0, dr.NX - 1); y += (k === 'ArrowUp') - (k === 'ArrowDown'); key = dr.d.id(x, y); } if (!playing) { const d = wrap((key / dr.NX | 0) - dr.head + dr.NY / 2, dr.NY) - dr.NY / 2; if (d < -5 || d > 11) dr.head += d < 0 ? d + 5 : d - 11; } const n = dr.comb[key % dr.NX]; say(`${NAMES[n % 12]} ${n / 12 - 1 | 0}, step ${(key / dr.NX | 0) + 1}, ${dr.on[key] ? 'raised' : 'flat'}`); }
  else if (k === 'Enter' && key >= 0) { e.preventDefault(); flip(key); say(dr.on[key] ? 'Raised' : 'Lowered'); } });
gl.addEventListener('blur', () => key = -1); document.addEventListener('visibilitychange', () => { if (document.hidden && playing) start(false); });

/* ---------- camera ---------- */
let px = 30; const eye = { k: 1, R: 10, x: 0 };
function aim(snap) { const w = innerWidth, h = innerHeight, phone = w <= 760, a = w / h, need = (dr.NX + 2.4) / (phone ? .98 : .8); eye.to = Math.max(phone ? .62 : .72, need / (2 * Math.tan(12 * Math.PI / 180) * a * 43.2)); if (snap) { eye.k = eye.to; eye.R = dr.R; } }
function size() { const w = innerWidth, h = innerHeight; S.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * scale); S.renderer.setSize(w, h, false); S.cam.aspect = w / h; aim(true); }
let scale = 1; addEventListener('resize', size);

/* ---------- each frame ---------- */
const C = { sun: [[.8, .775, .745], [.05, .055, .08]], sky: [[.86, .9, 1], [.05, .058, .085]], white: [[.9, .905, .915], [.42, .43, .47]] }, vec = (v, [a, b], k) => v.set(...a.map((q, i) => mix(q, b[i], k)));
function blocks(D, dt, active) { const { NX, NY, on, v, u, hue, rings, d } = D; for (let i = rings.length; i--;) if ((rings[i].t += dt) > 1.6) rings.splice(i, 1); D.wake += dt;
  const breath = active && !calm.matches ? ss(1.5, 5, idle) * .16 : 0, hx = hot >= 0 ? hot % NX : -99, hy = hot >= 0 ? hot / NX | 0 : 0, G = lit && active ? lit : null;
  const R = rings.map(r => ({ x: r.x, y: r.y, q: hue[r.x], f: Math.exp(-r.t * 3), e: r.t * 8.5 })), n = Math.ceil(dt / .012), hd = dt / n;
  for (let y = 0; y < NY; y++) { const dh = wrap(y + .5 - D.head + NY / 2, NY) - NY / 2, line = Math.exp(-(dh * dh) / .8), here = Math.abs(dh) < 24, up0 = ss(0, .5, D.wake * 1.5 - Math.abs(dh - 4) * .045);
    for (let x = 0; x < NX; x++) { const i = y * NX + x; let a = 0, r0 = 0, r1 = 0, r2 = 0; if (here) for (const r of R) { const dy = wrap(y - r.y + NY / 2, NY) - NY / 2; if (dy > 15 || dy < -15) continue; const z = (Math.hypot(x - r.x, dy) - r.e) / 1.25; if (z > 3 || z < -3) continue; const w = Math.exp(-z * z) * r.f; a += w; r0 += r.q[0] * w; r1 += r.q[1] * w; r2 += r.q[2] * w; }
      const mark = active && (i === hot || i === key); let sw = 0; if (hx > -9 && active && !mark) { const dx = x - hx, dy = wrap(y - hy + NY / 2, NY) - NY / 2, q = dx * dx + dy * dy; if (q < 26) sw = .3 * Math.exp(-q / 6); } const wv = breath && here ? breath * (1 + Math.sin(x * .42 + dh * .3 - clock * 1.7) * Math.cos(x * .17 - dh * .22 + clock * .9)) : 0; const to = (on[i] ? 1.15 * up0 : 0) + (mark ? .4 : 0) + sw + wv + Math.min(a, 1.3) * .5 + line * .38; let V = v[i], W = u[i]; for (let s = 0; s < n; s++) { W += ((to - V) * 190 - W * 15) * hd; V += W * hd; } v[i] = V; u[i] = W; d.h[i] = V;
      if (on[i]) { let c = hue[x]; if (G) { const q = x / (NX - 1) * 2, n = Math.min(1, q | 0), t = dialO; c = [0, 1, 2].map(k => mix(c[k], mix(G[n][k], G[n + 1][k], q - n), t)); } d.set(i, c, ss(.2, .9, V)); } else if (a > .01) d.set(i, [r0 / a, r1 / a, r2 / a], Math.min(.92, a * 1.25)); else d.set(i, hue[x], mark ? .3 : 0); } } }
function step(dt) {
  if (playing) { const now = snd.now(); if (snd.ready()) { dr.head = h0 + Math.max(0, now - t0) * rate(); const last = Math.floor(h0 + (now + .14 - t0) * rate()); while (booked < last) { booked++; sound(booked, t0 + (booked - h0) / rate(), 1); } } else dr.head += dt * rate();
    const s = Math.floor(dr.head + 1e-6); if (s !== dr.done) { dr.done = s; pass(s); const lap = Math.floor(s / dr.NY); if (lap > laps) { laps = lap; if (!calm.matches) for (let x = 0; x < dr.NX; x += 1) toss(x, 1.25); dr.ring(dr.d.id(dr.NX >> 1, s), 2.4); if (dr.t.faster) { fast = Math.min(dr.t.faster ** 2, fast * 1.3); anchor(); } } } }
  else if (Math.abs(spin) > .05 && !g) { turn(spin * dt); spin *= Math.exp(-dt * 2.4); if (Math.abs(spin) < 1.5) { spin = 0; if (resume) { resume = 0; start(true); } } }
  document.body.style.setProperty('--done', (wrap(dr.head, dr.NY) / dr.NY).toFixed(3)); clock += dt; idle = playing || g || Math.abs(spin) > .05 ? 0 : idle + dt; kick *= Math.exp(-dt * 7); if (!ready) return dial.tick(dt);
  dialO += (dialTo - dialO) * (calm.matches ? 1 : 1 - Math.exp(-dt * 7)); dial.tick(dt); sparks.step(dt); for (const k of [0, 1]) turned[k] += (look[k] - turned[k]) * (1 - Math.exp(-dt * 3));
  dark += (darkTo - dark) * (calm.matches ? 1 : 1 - Math.exp(-dt * 4)); const e = calm.matches ? 1 : 1 - Math.exp(-dt * 6); eye.k += (eye.to - eye.k) * e; eye.R += (dr.R - eye.R) * e;
  blocks(dr, dt, true); dr.form = Math.min(1, dr.form + dt / 1.5 * dr.pace); if (old) { old.form -= dt / 1.5 * old.pace; blocks(old, dt, false); if (old.form <= 0) { old.form = 0; if (!Object.values(drums).includes(old)) old.d.free(); old = null; } }
}
function draw() { const { cam, renderer } = S, k = eye.k, R = eye.R; const mv = calm.matches ? 0 : 1, zo = 1 + dialO * .13 - kick * .012 * mv; cam.position.set((turned[0] * 3.2 + Math.sin(clock * .23) * .9) * k * mv, R + (10.8 - turned[1] * 1.6 * mv) * k * zo, R + 41.8 * k * zo); cam.lookAt(0, R - Math.min(7 * k, R * .46) - dialO * 3.4 * k, 0); const W = innerWidth, H = innerHeight, tall = Math.min(.17, Math.max(0, .2 - .16 * k * R / 14 + .1 * (k - 1))); if (W <= 760) cam.setViewOffset(W, H, 0, -H * tall * mix(-.35, 1.05, dialO), W, H); else cam.clearViewOffset(); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); px = innerHeight / (2 * Math.tan(12 * Math.PI / 180) * 43 * k); renderer.clear();
  for (const D of [old, dr]) { if (!D) continue; const U = D.d.U; U.off.value = D.head - HEAD * D.R; U.shift.value = 0; const f = D.form; U.form.value = f; U.line.value = wrap(D.head, D.NY); vec(U.sunC.value, C.sun, dark); vec(U.skyC.value, C.sky, dark); vec(U.white.value, C.white, dark); U.glow.value = mix(.7, 2.6, dark); U.lamp.value = dark; D.d.draw(S); } sparks.draw(S, dark); }
let hold = false, l = 0, slow = 0, seen = 0; function loop(n) { requestAnimationFrame(loop); const raw = (n - l) / 1000; l = n; if (hold || document.hidden) return; const dt = clamp(raw, .001, .05); if (seen++ > 20) { slow = mix(slow, raw, .06); if (slow > .03 && scale > .55) { scale *= .82; slow = .016; seen = 0; size(); } } step(dt); draw(); }
if (!unpack()) { }
addEventListener('hashchange', () => { const i = cur; if (unpack() && cur !== i) { const n = cur; cur = i; pick(n); } });
pick(cur, true); size();
// wait for the letters, draw once unseen so nothing stutters, let the key finish winding, then let the blocks come in
window.wind?.(.7); await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))]); draw(); window.wind?.(1); await (window.wound?.() || 0); ready = true; if (calm.matches) { dr.form = 1; dr.wake = 0; } document.body.classList.add('in'); if (!calm.matches) pill.animate([{ opacity: 0, scale: .6 }, { opacity: 1, scale: 1 }], { duration: 800, delay: 550, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }); l = performance.now(); requestAnimationFrame(loop);
window.site = { hold: (x = true) => hold = x, go: (n = 1, dt = 1 / 30) => { for (let i = 0; i < n; i++) step(dt); draw(); }, pick, start, flip, at, get dr() { return dr; }, dial, sparks, get state() { return { form: dr.form, ready, dial: dial.isOpen, at: dial.S.at, sub: dial.S.sub, sparks: sparks.count, text: dr.text, cur, playing, head: dr.head, scale, voice, raised: dr.list().length, hot, key }; }, set scale(v) { scale = v; size(); } };
