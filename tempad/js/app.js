// What the TemPad does, and what its tube shows. No 3D in here: keys go in, a small picture and events come out.
// The picture is 400 by 236 pixels in three channels: red is the tube's own colour, green the warning colour, blue white.
import { clamp, mix, rng } from './core.js';
import { land } from './land.js';
import { PLACES, match, near, yearText, coord } from './places.js';
import { CASES } from './cases.js';
import { minutes, face, pose, between } from './minutes.js';
import { ROWS } from './type.js';
import { TubeTree, tipAt } from './tree.js';

const W = 400, H = 236, TAU = Math.PI * 2, pad = n => String(n).padStart(2, '0');
const C = (ch, v) => { const n = Math.round(clamp(v) * 255); return ch === 'r' ? `rgb(${n},0,0)` : ch === 'g' ? `rgb(0,${n},0)` : `rgb(0,0,${n})`; };
const MENU = [['Timedoor', 'travel'], ['Timeline', 'line'], ['Saved places', 'places'], ['Case files', 'cases'], ['Settings', 'settings']];
const TABS = ['travel', 'line', 'places', 'cases', 'settings'], SOLID = { // five solid marks, thirteen by thirteen
  travel: (i, j) => j > 10 || i > 1 && i < 11 && !(i > 7 && i < 10 && (j === 5 || j === 6)), line: (i, j) => Math.abs(i + j - 12) > 1, places: (i, j) => { const r = Math.hypot(i - 6, j - 4.5); return r < 5 && r > 1.9 || j > 7 && Math.abs(i - 6) < (13.4 - j) * .72; },
  cases: (i, j) => j < 3 ? i < 6 : j !== 4 || i === 0 || i === 12, settings: (i, j) => { const x = i - 6, y = j - 6, r = Math.hypot(x, y); return r > 1.9 && r < (Math.cos(Math.atan2(y, x) * 8) > 0 ? 6.7 : 4.9); } };
const ICON = Object.fromEntries(Object.entries(SOLID).map(([k, f]) => [k, Array.from({ length: 13 }, (_, j) => { const runs = []; for (let i = 0; i < 13; i++) if (f(i, j)) { const r = runs.at(-1); if (r && r[0] + r[1] === i) r[1]++; else runs.push([i, 1]); } return runs; })]));
const LEAVES = [...PLACES, { name: 'Here', where: 'The one you started from', here: true }];
export const FIN = { snap: 2.4, burn: 5.0, seed: 7.4, lift: 11.2, end: 16 }; // the moments of the tree, in seconds
const BASE = 150, RED = 42, MID = 211, HALF = 158; // the timeline: its white line, its red line, its middle and half its width

export class App {
  constructor(on) {
    this.on = on; this.c = document.createElement('canvas'); this.c.width = W; this.c.height = H; this.x = this.c.getContext('2d', { willReadFrequently: false }); this.glyphs = new Map(); this.screen = 'off'; this.sel = 0; this.t = 0; this.since = 0; this.still = false;
    this.year = ''; this.old = null; this.bc = false; this.lat = 40.7; this.lon = -74; this.held = {}; this.note = ''; this.noteT = 0; this.busy = false; this.next = 2;
    this.set = { tube: 0, sound: false, bright: 3, motion: true }; this.best = 0; this.game = this.fresh(1, 0, 'ready'); this.map = this.chart(); this.grid = this.paper(); this.seen = false; this.grown = false; this.view = 0; this.fin = null; this.leaf = 2; this.done = new Set(); this.file = null; this.idle = 0; this.guide = 0; this.words = new Map(); this.tube = new TubeTree(W, H);
  }
  chart() { const c = document.createElement('canvas'); c.width = 240; c.height = 120; const x = c.getContext('2d'); for (let r = 0; r < 60; r++) for (let i = 0; i < 120; i++) { const a = 88.5 - r * 3, o = -178.5 + i * 3; if (!land(a, o)) continue; const coast = !land(a + 3, o) || !land(a - 3, o) || !land(a, o - 3) || !land(a, o + 3); x.fillStyle = C('r', coast ? .78 : .34); x.fillRect(i * 2, r * 2, coast ? 2 : 1, coast ? 2 : 1); } return c; }
  paper() { // the fine grid and the double border that every page sits on
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = C('r', .085); for (let i = 7; i < W; i += 12) x.fillRect(i, 4, 1, 228); for (let i = 7; i < H; i += 12) x.fillRect(4, i, 392, 1); x.fillStyle = C('r', 1); const f = (a, b, w, h, t) => { x.fillRect(a, b, w, t); x.fillRect(a, b + h - t, w, t); x.fillRect(a, b, t, h); x.fillRect(a + w - t, b, t, h); }; f(4, 3, 392, 230, 2); return c;
  }
  go(name) {
    this.fin = null; this.screen = name; this.since = 0; this.busy = false; this.note = ''; this.sel = name === 'menu' ? Math.max(0, TABS.indexOf(this.from)) : 0; if (TABS.includes(name)) this.from = name; if (name === 'line') { this.fin = null; this.game = this.fresh(1, 0, this.treed ? 'tree' : 'ready'); if (this.treed) { this.tube.clear(); this.tube.to(2); } } this.idle = 0; if (name !== 'menu') this.guide = 0; if (name === 'cases') this.sel = Math.max(0, CASES.findIndex((c, i) => !this.done.has(i))); this.on('screen', name); this.say();
  }
  get treed() { return this.grown && this.view === 0; }
  start() { this.from = 'travel'; this.long = !this.seen; this.seen = true; this.go('boot'); } stop() { this.go('off'); }
  say() {
    const y = this.target(), p = near(this.lat, this.lon), m = { menu: `Menu. ${MENU[this.sel]?.[0]}`, travel: `Timedoor. ${y === null ? 'No year yet' : when(y)}. ${coord(this.lat, this.lon)}${p ? '. ' + p.name : ''}`, places: `Saved places. ${PLACES[this.sel]?.name}, ${yearText(PLACES[this.sel]?.year || 1)}`, cases: `Case files. ${CASES[this.sel]?.name}. ${this.done.has(this.sel) ? 'Returned' : 'Not returned'}`, case: `${CASES[this.sel]?.name}. ${CASES[this.sel]?.tag.join(' ')}`, settings: `Settings. ${['Tube, ' + ['amber', 'green'][this.set.tube], 'Sound, ' + (this.set.sound ? 'on' : 'off'), 'Motion, ' + (this.set.motion ? 'on' : 'off'), 'Brightness, ' + this.set.bright, 'Timeline, ' + ['tree', 'line'][this.view]][this.sel]}`, line: this.fin ? 'The branches are running past the red line.' : this.game.state === 'tree' ? this.leafText() : 'Timeline. Move with left and right, hold the space bar on a branch to prune it. Start begins it.', boot: 'For all time. Always.' }[this.screen]; if (m) this.on('say', m);
  }
  warn(s) { this.note = s; this.noteT = 2.6; this.on('bad'); this.on('say', s); }
  leafWords() { const p = LEAVES[this.leaf]; return [p.name, p.here ? 'Your own time' : p.year > 99999999 ? 'The last year' : p.year < -99999999 ? '508 million BC' : yearText(p.year)]; }
  leafText() { const p = LEAVES[this.leaf]; return `Yggdrasil. World ${this.leaf + 1} of 9. ${p.name}${p.here ? '' : ', ' + yearText(p.year)}.`; }
  target() { const n = parseInt(this.year, 10); return this.year && n ? (this.bc ? -n : n) : null; }
  list() { return { menu: MENU.length, places: PLACES.length, cases: CASES.length, settings: this.grown ? 5 : 4 }[this.screen] || 0; }
  move(d) { const n = this.list(); this.sel = (this.sel + d + n) % n; this.on('tick'); this.say(); }

  press(k) { // a key went down
    this.held[k] = true; const s = this.screen, n = '1234567890'.indexOf(k); if (s === 'off') return; if (s === 'boot') { if (this.since > .3) this.go('menu'); return; }
    this.idle = 0; if (this.fin) { if (this.since > .5) this.finish(); return; } if (this.busy) return;
    if (k === 'menu') return this.go('menu');
    if (s === 'line') { const g = this.game; if (g.state === 'tree') { if (k === 'E' || k === 'N' || k === 'right') this.pickLeaf(this.leaf + 1); else if (k === 'W' || k === 'S' || k === 'left') this.pickLeaf(this.leaf - 1); else if (n >= 0 && n < 9) this.pickLeaf(n); else if (k === 'go') this.climb(); else if (k === 'del') this.go('menu'); return; } if (g.state !== 'run') { if (k === 'go') this.begin(); else if (k === 'N' && g.state === 'lost') this.wild(); else if (k === 'del') this.go('menu'); } else if (n >= 0 && n < 9) g.to = (n - 4) / 4.4; return; }
    if (k === 'left') k = 'del'; if (k === 'right') k = 'bc'; // away from the timeline the two switches delete and change era
    if (s === 'travel') {
      if (n >= 0) { if (this.old) { this.year = ''; if (this.old !== 'bc') this.bc = false; this.old = null; } if (this.year.length >= 9) return this.warn('Nine figures at most'); if (!this.year && k === '0') return this.warn('There was no year 0'); this.year += k; this.say(); return; }
      if (k === 'del') { if (this.year) { this.year = this.old ? '' : this.year.slice(0, -1); this.old = null; this.say(); } else this.go('menu'); return; }
      if (k === 'bc') { this.bc = !this.bc; if (this.old) this.old = 'bc'; this.on('tick'); this.say(); return; }
      if (k === 'plate') { const p = PLACES[this.next++ % PLACES.length]; this.lat = p.lat; this.lon = p.lon; this.on('tick'); this.say(); return; }
      if (k === 'go') { const y = this.target(); if (y === null) { this.empty = 3.4; this.on('bad'); this.on('say', 'Type a year first'); return; } return this.depart(y, this.lat, this.lon); } return;
    }
    if (s !== 'case') { if (k === 'N') return this.move(-1); if (k === 'S' || k === 'plate' || k === 'bc') return this.move(1); } if (s === 'case') { if (k === 'del') { this.go('cases'); this.sel = this.last || 0; } if (k === 'go') { this.year = ''; this.bc = false; if (this.file !== null) { this.lat = 20; this.lon = -30; } this.go('travel'); } return; }
    if (k === 'del') return this.go('menu');
    if (s === 'menu') { if (n >= 0 && n < MENU.length) return this.go(MENU[n][1]); if (k === 'go' || k === 'E') this.go(MENU[this.sel][1]); }
    else if (s === 'places') { if (n >= 0 && n < PLACES.length) { this.sel = n; this.say(); } if (k === 'go') { const p = PLACES[this.sel]; this.year = String(Math.abs(p.year)); this.bc = p.year < 0; this.lat = p.lat; this.lon = p.lon; this.depart(p.year, p.lat, p.lon); } }
    else if (s === 'cases') { if (n >= 0 && n < CASES.length) { this.sel = n; this.say(); } if (k === 'go') this.open(this.sel); }
    else if (s === 'settings' && (k === 'go' || k === 'E' || k === 'W')) this.turn(this.sel, k === 'W' ? -1 : 1);
  }
  release(k) { this.held[k] = false; if ('NESW'.includes(k) && this.screen === 'travel') this.say(); if (k === 'left' || k === 'right') this.game.spent = false; }
  turn(i, d) { const S = this.set; if (i === 0) S.tube = 1 - S.tube; if (i === 1) S.sound = !S.sound; if (i === 2) S.motion = !S.motion; if (i === 3) S.bright = (S.bright - 1 + d + 5) % 5 + 1; if (i === 4) this.view = 1 - this.view; this.on('settings', S); this.say(); }
  depart(year, lat, lon) { this.old = 'trip'; this.busy = true; this.since = 0; const p = match(year, lat, lon); this.trip = { year, lat, lon, place: p, sea: p ? !!p.sea : ![0, 1.3, -1.3].some(a => [0, 1.3, -1.3].some(b => land(lat + a, lon + b))) }; this.screen = 'door'; this.on('screen', 'door'); this.on('depart', this.trip); }
  open(i) { this.last = i; if (!this.done.has(i)) { this.file = i; this.on('save'); } this.go('case'); this.sel = i; this.say(); }
  arrive(place) { // walking an open case home
    if (this.file === null) return null; const c = CASES[this.file]; if (place?.world !== c.world) return { ok: false, name: c.name }; this.done.add(this.file); this.last = this.file; this.file = null; this.on('save'); return { ok: true, name: c.name, left: CASES.length - this.done.size };
  }
  toLine() { this.view = 1; this.go('line'); this.on('save'); } toTree() { this.view = 0; this.go('line'); this.on('save'); }
  pickLeaf(i) { this.leaf = (i + 9) % 9; this.on('tick'); this.say(); this.on('leaf', this.leaf); }
  climb() { const p = LEAVES[this.leaf]; if (p.here) { this.on('say', 'You are already here.'); this.here = 2.4; return; } this.year = String(Math.abs(p.year)); this.bc = p.year < 0; this.lat = p.lat; this.lon = p.lon; this.depart(p.year, p.lat, p.lon); }

  /* ---------- nobody prunes, and the line becomes a tree ---------- */
  wild() { const g = this.game; if (!g.b.length) for (let i = 0; i < 2; i++) this.sprout(g); this.fin = { t: 0, n: 0, jolt: 0, first: !this.grown }; g.state = 'wild'; this.since = 0; this.tube.clear(); if (this.stills) { const on = this.on; this.on = () => {}; while (this.fin.t < 3.7) this.grow(.05); this.on = on; this.fin.hold = 2.6; } this.on('wild'); this.on('say', 'The branches are running past the red line.'); }
  regrow() { if (this.stills) { this.fin = { t: 0 }; return this.finish(); } this.fin = { t: FIN.burn + 1.2, n: 9, jolt: 0, first: false }; this.game = this.fresh(1, 0, 'wild'); this.since = 0; this.tube.clear(); this.on('burn'); this.on('wild'); }
  finish() { if (!this.fin) return; this.fin = null; this.grown = true; this.view = 0; this.game = this.fresh(1, 0, 'tree'); this.tube.to(2); this.leaf = 8; this.on('save'); this.on('tree'); this.say(); }
  grow(dt) { // the clock of the whole moment
    const f = this.fin, g = this.game, was = f.t; if (f.hold) { if ((f.hold -= dt) <= 0) this.finish(); return; } f.t += dt; const past = k => was < k && f.t >= k, R = g.R;
    if (f.t < FIN.burn) { for (const b of g.b) b.h += dt * (.20 + b.id * .16) * (1 + f.t * .5); if ((f.n -= dt) <= 0 && g.b.length < 26) { f.n = .46 - f.t * .08; const x = (R() * 2 - 1) * .95; g.b.push({ x, h: 0, T: 1, lean: (R() - .5) * .5, kink: Array.from({ length: 13 }, () => (R() - .5) * 10), tw: [.3 + R() * .15, .5 + R() * .2, .75 + R() * .15], ts: R() > .5 ? 1 : -1, dead: 0, id: R() }); this.on('jolt', f.t); } g.shake = this.still ? 0 : Math.max(g.shake * .9, smoothish(1.2, FIN.burn, f.t) * .7); }
    if (past(FIN.snap)) this.on('snap'); if (past(FIN.burn)) { this.on('burn'); this.on('say', 'The loom has failed. The tube is dark.'); } if (past(FIN.seed)) { this.on('seed'); this.on('say', 'Something green is growing.'); } if (past(FIN.lift)) this.on('lift'); if (f.t > FIN.seed) this.tube.to((f.t - FIN.seed) / (FIN.lift - FIN.seed + .6)); if (f.t >= FIN.end) this.finish();
  }
  tap(u, v) { // a touch on the glass, 0..1 from the top left
    const X = u * W, Y = v * H, s = this.screen; if (s === 'boot') return this.press('menu'); const asleep = this.idle > 24; this.idle = 0; if (this.fin) return this.press('go'); if (this.busy || s === 'off') return;
    if (X < 32 && !(s === 'line' && this.game.state === 'run')) { const i = Math.floor((Y - 34) / 32); if (TABS[i]) return this.go(TABS[i]); }
    if (s === 'menu') { if (X < 206) { if (asleep) return this.on('tick'); const i = [0, -1, 4, 3][(Y > 108 ? 2 : 0) + (X > 120 ? 1 : 0)]; return this.go(MENU[this.guide > 0 || i < 0 ? this.sel : i][1]); } // she does what the wide key does; asleep, she only wakes
      const i = Math.floor((Y - 70) / 23); if (MENU[i]) this.go(MENU[i][1]); return; }
    if (this.list()) { const i = Math.floor((Y - 50) / 22) + this.first(); if (i >= 0 && i < this.list() && Y > 50 && Y < 184) { this.sel = i; this.press('go'); this.held.go = false; } return; }
    if (s === 'travel') { if (X > 38 && X < 278 && Y > 32 && Y < 152) { this.lon = wrap((X - 38) / 240 * 360 - 180); this.lat = clamp(90 - (Y - 32) / 120 * 180, -88, 88); this.snap(3.4); this.on('tick'); this.say(); } else if (X > 282 && Y > 74 && Y < 92) this.press('bc'); else if (X > 282 && Y > 94 && this.file !== null) this.on('clue'); else if (Y > 152) this.press('go'); this.held = {}; return; }
    if (s === 'case') { this.press('go'); this.held.go = false; return; }
    if (s === 'line' && this.game.state === 'tree') { let b = -1, d = 26; for (let i = 0; i < 9; i++) { const [x, y] = tipAt(i), q = Math.hypot(x - X, y - Y); if (q < d) { d = q; b = i; } } if (b >= 0 && b !== this.leaf) this.pickLeaf(b); else if (b >= 0 || Y > 160) this.climb(); return; }
    if (s === 'line' && this.game.state !== 'run') { if (this.game.state === 'lost' && Y > 122 && Y < 146) this.wild(); else this.begin(); }
  }
  grab(u) { const g = this.game; if (this.screen !== 'line' || g.state !== 'run') return false; g.to = clamp((u * W - MID) / HALF, -1, 1); return true; } // hold a finger on the line itself
  snap(r = 2) { const p = near(this.lat, this.lon, r); if (p) { this.lat = p.lat; this.lon = p.lon; } }
  first() { const n = this.list(); return n > 6 ? clamp(this.sel - 3, 0, n - 6) : 0; }

  /* ---------- the timeline: prune each branch before it reaches the red line ---------- */
  fresh(sector, score, state) { return { state, sector, score, need: 6 + sector * 2, done: 0, b: [], bits: [], x: 0, vx: 0, to: null, charge: 0, spent: false, wait: .7, t: 0, streak: 0, R: rng(sector * 977 + Math.floor((this.t || 0) * 60) + 11), shake: 0, last: 0 }; }
  begin() { const g = this.game, on = g.state === 'won'; this.game = this.fresh(on ? g.sector + 1 : 1, on ? g.score : 0, 'run'); this.since = 0; this.on('begin'); this.on('say', `Sector ${this.game.sector}. ${this.game.need} branches to prune.`); }
  sprout(g) { let x, n = 0; do x = (g.R() * 2 - 1) * .92; while (n++ < 30 && (Math.abs(x - g.x) < .5 || g.b.some(b => !b.dead && Math.abs(b.x - x) < .36))); const lean = (x > .55 ? -1 : x < -.55 ? 1 : g.R() > .5 ? 1 : -1) * (.10 + g.R() * .18), T = Math.max(2.7, 7.6 - g.sector * .8) * (.88 + g.R() * .24), kink = Array.from({ length: 13 }, () => (g.R() - .5) * 9); g.b.push({ x, h: 0, T, lean, kink, tw: [.35 + g.R() * .15, .58 + g.R() * .12, .78], ts: g.R() > .5 ? 1 : -1, dead: 0, id: g.R() }); this.on('jolt'); }
  at(b, h) { const i = h * 12, k = Math.min(11, Math.floor(i)), j = mix(b.kink[k], b.kink[k + 1], i - k) * Math.min(1, h * 5); return [MID + b.x * HALF + b.lean * HALF * h + j, BASE - h * (BASE - RED - 3)]; }
  play(dt) {
    const g = this.game, h = this.held; for (const p of g.bits) { p.v += dt * 190; p.y += p.v * dt; p.x += p.u * dt; p.l -= dt; } g.bits = g.bits.filter(p => p.l > 0 && p.y < BASE + 3); g.shake *= Math.exp(-dt * 7);
    for (const b of g.b) if (b.dead) b.dead += dt; g.b = g.b.filter(b => b.dead < .5); if (g.state !== 'run') return; g.t += dt;
    const dir = (h.E ? 1 : 0) - (h.W ? 1 : 0); if (dir) { g.to = null; g.vx = mix(g.vx, dir * 1.75, 1 - Math.exp(-dt * 14)); g.x += g.vx * dt; } else if (g.to !== null) { const d = g.to - g.x; g.x += Math.sign(d) * Math.min(Math.abs(d), dt * 3.6); g.vx = 0; } else { g.vx *= Math.exp(-dt * 16); g.x += g.vx * dt; } g.x = clamp(g.x, -1, 1);
    const most = g.sector < 2 ? (g.done > 3 ? 2 : 1) : Math.min(4, 1 + g.sector), live = g.b.filter(b => !b.dead); g.wait -= dt; if (live.length < most && g.done + live.length < g.need && (g.wait <= 0 || !live.length && g.wait < .5)) { this.sprout(g); g.wait = Math.max(1.1, 3.1 - g.sector * .35); }
    let near_ = null; for (const b of live) { b.h += dt / b.T * (.62 + .76 * b.h); const d = Math.abs(b.x - g.x); if (d < .15 && (!near_ || d < Math.abs(near_.x - g.x))) near_ = b; if (b.h >= 1) { b.h = 1; g.state = 'lost'; g.lost = b; g.shake = 1; this.since = 0; this.best = Math.max(this.best, g.score); this.on('lost'); this.on('say', `A branch got through, and nothing broke. Score ${g.score}. Try again, or let them grow.`); return; } }
    g.aim = near_; const hold = h.left || h.right || h.grip; if (!hold) g.spent = false; g.hold = hold && !g.spent;
    if (g.hold && near_) { g.charge += dt / .72; if (g.charge >= 1) { g.charge = 0; g.spent = true; const s = 10 + Math.round(near_.h * 9) * 10, late = near_.h > .75; g.streak = late ? g.streak + 1 : 0; g.last = s * (late ? 2 : 1); g.score += g.last; g.lastT = 1.1; near_.dead = .001; g.done++; g.shake = .4; for (let i = 0; i < 46; i++) { const [x, y] = this.at(near_, near_.h * i / 46); g.bits.push({ x, y, u: (g.R() - .5) * 46, v: -20 - g.R() * 50, l: .5 + g.R() * .5 }); } this.on('cut', near_.h); if (g.done >= g.need) { g.state = 'won'; this.since = 0; this.best = Math.max(this.best, g.score); this.on('won'); this.on('say', `Sector ${g.sector} is stable. Score ${g.score}.`); } } } else g.charge = Math.max(0, g.charge - dt * 3); if (g.lastT > 0) g.lastT -= dt;
  }

  step(dt) {
    this.since += dt; if (!this.still) this.t += dt; if (this.noteT > 0 && (this.noteT -= dt) <= 0) this.note = '';
    if (this.empty > 0) this.empty -= dt; if (this.here > 0) this.here -= dt; this.idle += dt; if (this.guide > 0) this.guide -= dt; if (this.screen === 'boot' && this.since > (this.stills ? .9 : this.long ? 6 : 2.1)) { const l = this.long; this.go('menu'); if (l) { this.guide = 4.5; if (!this.stills) this.since = 1; } } if (this.screen === 'line' && !this.frozen) this.fin ? this.grow(dt) : this.play(dt);
    if (this.screen === 'travel') { const h = this.held, k = h.N || h.S || h.E || h.W; this.run = k ? Math.min(75, (this.run || 9) + dt * 44) : 9; if (k) { this.lat = clamp(this.lat + ((h.N ? 1 : 0) - (h.S ? 1 : 0)) * this.run * dt, -88, 88); this.lon = wrap(this.lon + ((h.E ? 1 : 0) - (h.W ? 1 : 0)) * this.run * dt); this.moved = true; } else if (this.moved) { this.moved = false; this.lat = Math.round(this.lat * 10) / 10; this.lon = Math.round(this.lon * 10) / 10; this.snap(); } }
  }

  /* ---------- drawing, one square at a time ---------- */
  glyph(ch, size, col) { // each letter is drawn once, then stamped
    const key = ch + size + col; let g = this.glyphs.get(key); if (g) return g; if (this.glyphs.size > 1600) this.glyphs.clear(); const w = 8, h = 16, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = col; ROWS(ch).forEach((r, j) => { for (let i = 0; i < 5; i++) if (r >> 4 - i & 1) x.fillRect(i, j + 3, 1, 1); }); this.glyphs.set(key, c); return c;
  }
  wide(s, z = 1) { return s.length * 7 * z - 2 * z; }
  text(s, x, y, { v = 1, ch = 'r', z = 1, a = 'left' } = {}) { s = String(s); x = Math.round(a === 'right' ? x - this.wide(s, z) : a === 'mid' ? x - this.wide(s, z) / 2 : x); y = Math.round(y); const col = v ? C(ch, Math.round(v * 8) / 8) : 'rgb(0,0,0)', c = this.x; c.imageSmoothingEnabled = false; for (let i = 0; i < s.length; i++) if (s[i] !== ' ') c.drawImage(this.glyph(s[i], 1, col), x + i * 7 * z, y, 8 * z, 16 * z); }
  bar(x, y, w, h, v = 1, ch = 'r') { this.x.fillStyle = v ? C(ch, v) : '#000'; this.x.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  lit(x, y, w, h) { this.bar(x, y, w, h, 0); this.bar(x, y, w, h, .15); this.frame(x, y, w, h, 1, 'r', 2); } // what is chosen: a bright frame, so its white letters stay clear
  frame(x, y, w, h, v = 1, ch = 'r', t = 1) { this.bar(x, y, w, t, v, ch); this.bar(x, y + h - t, w, t, v, ch); this.bar(x, y, t, h, v, ch); this.bar(x + w - t, y, t, h, v, ch); }
  ray(x0, y0, x1, y1, t = 1, v = 1, ch = 'r') { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), o = Math.floor(t / 2); this.x.fillStyle = C(ch, v); for (let i = 0; i <= n; i++) this.x.fillRect(Math.round(x0 + (x1 - x0) * i / n) - o, Math.round(y0 + (y1 - y0) * i / n) - o, t, t); }
  icon(name, x, y, v) { ICON[name].forEach((r, j) => { for (const [i, n] of r) this.bar(x + i, y + j, n, 1, v); }); }
  chrome() { // icons down the left, dates along the bottom
    TABS.forEach((k, i) => { const on = this.screen === k || this.screen === 'door' && k === 'travel' || this.screen === 'case' && k === 'cases', y = 40 + i * 32; if (on) this.bar(10, y - 4, 21, 21); this.icon(k, 14, y, on ? 0 : .9); }); this.bar(35, 8, 1, 196, .5);
    const d = new Date(); this.bar(8, 209, 384, 1, .5); this.text(`${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`, 11, 213); this.text(`${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}${this.still ? '' : ':' + pad(d.getUTCSeconds())}`, 98, 213, { v: .75 }); const f = (n, a, b) => String(Math.round(Math.abs(n) * 10)).padStart(4, '0') + (n < 0 ? b : a); this.text(`${f(this.lat, 'N', 'S')} // ${f(this.lon, 'E', 'W')}`, 176, 213, { v: .75 }); face(this, 358, 203, 36, 28);
  }
  head(s, sub) { this.text(s, 44, 14, { z: 2 }); if (sub) this.text(sub, 386, 22, { a: 'right', v: .75 }); }
  row(i, y, a, b, on) { if (on) this.lit(40, y, 348, 21); this.text(a, 48, y + 3, on ? { ch: 'b' } : { v: .9 }); if (b) this.text(b, 380, y + 3, on ? { ch: 'b', a: 'right' } : { v: .7, a: 'right' }); }
  hint(s, y = 188, o = {}) { this.text(s, 44, y, { v: .8, ...o }); }
  draw() {
    const c = this.x, s = this.screen, t = this.since; c.setTransform(1, 0, 0, 1, 0, 0); if (s === 'off') { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); return; }
    if (s === 'boot') return this.drawBoot(t); if (this.fin) return this.drawFin(); c.drawImage(this.grid, 0, 0); const wipe = clamp(t / .28); this.chrome();
    if (s === 'menu') this.drawMenu(); if (s === 'travel') this.drawTravel(); if (s === 'line') this.drawLine(); if (s === 'door') this.drawDoor(t); if (s === 'case') this.drawCase(t);
    if (this.list() && s !== 'menu') { const from = this.first(), n = this.list(), rows = f => { for (let i = from; i < Math.min(n, from + 6); i++) f(i, 50 + (i - from) * 22, i === this.sel); };
      if (s === 'places') { this.head('Saved places', `${this.sel + 1} of ${n}`); rows((i, y, on) => { const p = PLACES[i]; this.row(i, y, p.name, Math.abs(p.year) > 99999999 ? (p.year > 0 ? 'The end' : '508M BC') : yearText(p.year), on); }); this.hint(PLACES[this.sel].where); }
      if (s === 'cases') { this.head('Case files', `${this.done.size} of ${n} returned`); rows((i, y, on) => this.row(i, y, `${i + 1}. ${CASES[i].name}`, this.done.has(i) ? 'Returned' : this.file === i ? 'With you' : 'Waiting', on)); this.hint(this.done.size === n ? 'Everything is back where it belongs' : 'Found in the wrong year'); }
      if (s === 'settings') { this.head('Settings'); const S = this.set; rows((i, y, on) => { this.row(i, y, ['Tube', 'Sound', 'Motion', 'Brightness', 'Timeline'][i], ['Amber,Green'.split(',')[S.tube], S.sound ? 'On' : 'Off', S.motion ? 'On' : 'Off', '', ['Tree', 'Line'][this.view]][i], on); if (i === 3) for (let j = 0; j < 5; j++) { if (j < S.bright) this.bar(322 + j * 12, y + 5, 9, 11, on ? 1 : .9, on ? 'b' : 'r'); else this.frame(322 + j * 12, y + 5, 9, 11, on ? 1 : .6, on ? 'b' : 'r'); } }); this.hint('Fan-made, not Marvel or Disney', 164); this.hint('Press a row to change it'); } if (n > 6) { this.bar(391, 50, 1, 132, .3); this.bar(390, 50 + 132 * from / n, 3, 132 * 6 / n, 1); } }
    if (s === 'travel' && this.empty > 0) this.drawEmpty(); if (this.note && s === 'travel') { this.bar(38, 163, 348, 21, 0); this.frame(38, 163, 348, 21, 1, 'g', 2); this.text(this.note, 212, 166, { ch: 'b', a: 'mid' }); } if (wipe < 1 && s !== 'door') { c.fillStyle = '#000'; const y0 = 6 + 226 * wipe; c.fillRect(6, y0, 388, 226 - 226 * wipe); this.bar(6, y0, 388, 2, 1); }
  }
  big(str, px, ch = 'r') { // display lettering, cut to hard pixels and kept
    const key = str + px + ch; let g = this.words.get(key); if (g) return g; const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); x.font = `${px}px Michroma, monospace`; const w = Math.ceil(x.measureText(str).width) + 2, h = Math.ceil(px * 1.4); c.width = w; c.height = h; x.font = `${px}px Michroma, monospace`; x.fillStyle = '#fff'; x.fillText(str, 1, px); const d = x.getImageData(0, 0, w, h); let lo = h, hi = 0; for (let i = 0; i < d.data.length; i += 4) { const on = d.data[i + 3] > 96, y = Math.floor(i / 4 / w); if (on) { lo = Math.min(lo, y); hi = Math.max(hi, y); } d.data.set([ch === 'r' && on ? 255 : 0, ch === 'g' && on ? 255 : 0, ch === 'b' && on ? 255 : 0, on ? 255 : 0], i); } x.putImageData(d, 0, 0); g = { c, w, lo, h: hi - lo + 1 }; this.words.set(key, g); return g;
  }
  set3(str, px, x, y, k = 1, ch = 'r') { const g = this.big(str, px, ch), w = Math.round(g.w * clamp(k)); if (w > 0) this.x.drawImage(g.c, 0, g.lo, w, g.h, Math.round(x), Math.round(y), w, g.h); return g; }
  motto(t, k = 1) { // two lines cut to one measure, between three rules
    const a = this.big('For all time.', 30); let z = 60; while (z > 20 && this.big('Always.', z).w > a.w) z--; const b = this.big('Always.', z), x = Math.round((W - a.w) / 2), u = quart(t / .9), v = quart((t - .55) / .8), w = a.w; const y = Math.round((H - b.h - 30 - 76) / 2) + 4; [[5, 1], [3, .7], [1, .5]].forEach(([h, i], n) => { this.bar(x, y + n * 8, w * u, h, i * k); this.bar(x + w - w * v, y + 76 + a.h + b.h + 5 - n * 8 - h, w * v, h, i * k); }); this.set3('For all time.', 30, x, y + 32, clamp((t - .15) / .6)); this.set3('Always.', z, x + (w - b.w) / 2, y + 47 + a.h, clamp((t - .75) / .6), 'r');
  }
  drawBoot(t) {
    this.bar(0, 0, W, H, 0); const L = this.long, still = this.stills; if (still) { this.frame(4, 3, 392, 230, 1, 'r', 2); return this.motto(9); }
    // the test pattern a set shows while its sync finds the picture
    const p = clamp(1 - Math.abs(t - .65) / .5) * (L ? 1 : .8); if (p > .02) { for (let i = 0; i <= 16; i++) this.bar(8 + i * 24, 6, 1, 224, .7 * p); for (let i = 0; i <= 9; i++) this.bar(8, 10 + i * 24, 384, 1, .7 * p); let q = null; for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, n = [200 + Math.cos(a) * 98, 118 + Math.sin(a) * 98]; if (q) this.ray(...q, ...n, 2, p); q = n; } for (let i = 0; i < 6; i++) this.bar(140 + i * 20, 108, 20, 20, p * (1 - i / 6)); }
    this.frame(4, 3, 392, 230, clamp((t - .5) * 2), 'r', 2); const m0 = L ? .95 : .5, m1 = L ? 2.7 : 9; if (t > m0 && t < m1) this.motto(t - m0);
    if (L && t >= m1) { // Miss Minutes is asleep in the dark tube, wakes, waves, and shows you the menu
      const k = t - m1, e = v => { v = clamp(v); return v * v * (3 - 2 * v); }; let a = pose('sleep', t); if (k > .45) { a = between(a, pose('stand', t), e((k - .45) / .3)); if (k < .75) { a.eye = 1.25; a.lit = Math.floor(k * 20) % 2 ? 1 : .3; } } if (k > .85) a = between(a, pose('wave', t), e((k - .85) / .22)); if (k > 1.75) a = between(a, pose('stand', t), e((k - 1.75) / .2)); if (k > 2.2) a = between(a, pose('point', t), e((k - 2.2) / .25)); if (k > .75) a.eye = 1;
      const g = clamp((k - 2.8) / .42); if (g > 0) { this.x.globalAlpha = g; this.x.drawImage(this.grid, 0, 0); this.chrome(); this.text(HER, 216, 187, { v: .8 }); this.x.globalAlpha = 1; } this.host(mix(200, 114, e((k - 1.75) / .45)), a); if (k > 2.2) this.list_(clamp((k - 2.2) / .5));
    }
  }
  host(x, p) { this.bar(x - 38, 197, 76, 2, .6); minutes(this, x, 196, 126, p); }
  list_(k = 1) { this.bar(206, 14 + 93 * (1 - k), 1, 186 * k, .5); this.text('Action list ////', 216, 20); this.text('Select a program', 216, 42, { ch: 'b' }); MENU.forEach((m, i) => { if (k < (i + .5) / 5.5) return; const y = 70 + i * 23, on = i === this.sel; if (on) this.lit(212, y, 176, 21); this.text(`${i + 1}. ${m[0]}`, 218, y + 3, on ? { ch: 'b' } : { v: .9 }); }); }
  drawMenu() {
    const T = this.t, s = this.sel; this.list_(); this.text(HER, 216, 187, { v: .8 }); if (this.guide > 0) return this.host(114, pose('point', T, this.still)); if (this.idle > 24) return this.host(116, pose(this.idle < 27 ? 'stand' : 'sleep', T, this.still));
    // four pictures in one box size and one line, two pixels wide, in the prop's own order
    const cell = (i, x, y, label, f) => { const on = s === i, v = on ? 1 : .8; if (on) this.frame(x - 6, y - 8, 78, 84, 1); f(x, y, v); this.text(label, x + 33, y + 55, { a: 'mid', v }); }, line = (q, x, y, v) => { for (let i = 1; i < q.length; i++) this.ray(x + q[i - 1][0], y + q[i - 1][1], x + q[i][0], y + q[i][1], 2, v); };
    cell(0, 45, 22, 'Timedoor', (x, y, v) => { const a = .5 + Math.sin(T * .6) * .35, q = (sx, sy, sz) => { const X = sx * 13 * Math.cos(a) + sz * 5 * Math.sin(a), Zz = -sx * 13 * Math.sin(a) + sz * 5 * Math.cos(a), k = 80 / (80 + Zz); return [33 + X * k, 26 + sy * 22 * k]; }; for (const z of [-1, 1]) line([q(-1, -1, z), q(1, -1, z), q(1, 1, z), q(-1, 1, z), q(-1, -1, z)], x, y, v); for (const [a_, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) line([q(a_, b, -1), q(a_, b, 1)], x, y, v); });
    cell(-1, 129, 22, 'Miss Minutes', (x, y) => minutes(this, x + 31, y + 53, 62, pose('point', T, this.still), .8, true));
    cell(4, 45, 114, 'Settings', (x, y, v) => { const a = T * .3, ring = (n, f, b) => line(Array.from({ length: n + 1 }, (_, i) => { const q = i / n * TAU + b, r = f(i); return [33 + Math.cos(q) * r, 26 + Math.sin(q) * r]; }), x, y, v); ring(64, i => i % 8 < 4 ? 23 : 18, a); ring(6, () => 9, -a); });
    cell(3, 129, 114, 'Case files', (x, y, v) => { line([[6, 46], [6, 13], [10, 7], [26, 7], [31, 13], [54, 13], [54, 21]], x, y, v); line([[6, 46], [15, 21], [63, 21], [54, 46], [6, 46]], x, y, v); });
  }
  drawTravel() {
    const c = this.x, mx = 38, my = 32, T = this.t; this.text('Timedoor', 40, 12); this.bar(mx, my, 240, 120, 0); for (let i = 0; i <= 12; i++) this.bar(mx + i * 20, my, 1, 120, i === 6 ? .3 : .12); for (let i = 0; i <= 6; i++) this.bar(mx, my + i * 20, 240, 1, i === 3 ? .3 : .12); c.globalCompositeOperation = 'lighter'; c.drawImage(this.map, mx, my); c.globalCompositeOperation = 'source-over'; this.frame(mx - 1, my - 1, 242, 122, .9);
    for (const p of PLACES) { const x = mx + (p.lon + 180) / 1.5, y = my + (90 - p.lat) / 1.5; this.bar(x - 1, y - 1, 3, 3, 1, 'g'); } const x = Math.round(mx + (this.lon + 180) / 1.5), y = Math.round(my + (90 - this.lat) / 1.5); this.bar(x, my, 1, Math.max(0, y - 5 - my), .9, 'b'); this.bar(x, y + 6, 1, Math.max(0, my + 120 - y - 6), .9, 'b'); this.bar(mx, y, Math.max(0, x - 5 - mx), 1, .9, 'b'); this.bar(x + 6, y, Math.max(0, mx + 240 - x - 6), 1, .9, 'b'); this.frame(x - 5, y - 5, 11, 11, 1, 'b');
    this.text('Year', 288, 26, { v: .75 }); const big = this.year.length < 7, z = big ? 2 : 1; this.text(this.year, 288, big ? 42 : 48, { z, v: this.old ? .6 : 1 }); if (T % 1 < .55 && (this.old || this.year.length < 9)) this.bar(288 + (this.old ? 0 : this.year.length * 7 * z), big ? 68 : 62, 5 * z, 2, 1); // a year already visited waits to be typed over
    this.text('AD', 288, 74, { v: this.bc ? .4 : 1 }); this.text('BC', 316, 74, { v: this.bc ? 1 : .4 }); const held = this.file === null ? null : CASES[this.file]; if (held) { this.x.imageSmoothingEnabled = true; this.x.drawImage(this.small(held), 292, 94, 84, 72); this.text(held.name, 386, 166, { a: 'right', ch: 'b' }); this.text('The clue', 386, 185, { a: 'right', v: .85 }); } else { this.text('Latitude', 288, 98, { v: .75 }); this.text(`${Math.abs(this.lat).toFixed(1)} ${this.lat < 0 ? 'S' : 'N'}`, 288, 112); this.text('Longitude', 288, 134, { v: .75 }); this.text(`${Math.abs(this.lon).toFixed(1)} ${this.lon < 0 ? 'W' : 'E'}`, 288, 148); }
    const v = this.target(), p = near(this.lat, this.lon), m = v === null ? null : match(v, this.lat, this.lon); if (v === null) this.text(p && !held && p.year < 1e6 && p.year > 0 ? `${p.name}: try ${p.year}` : p ? p.name : 'Type a year', 40, 166, { ch: 'b' }); else this.text(m ? m.name : 'Unmapped place', 40, 166, { ch: 'b' }); if (v === null) this.text('N, S, E and W steer', 40, 186, { v: .8 }); else this.text('Miss Minutes opens the door', 40, 186, { v: .8 });
  }
  small(c) { // a case drawn on its own sheet, to be set down smaller
    const s = this.sheet ||= Object.assign(document.createElement('canvas'), { width: 140, height: 120 }), x = this.x; this.x = s.getContext('2d'); this.x.clearRect(0, 0, 140, 120); c.draw(this, 70, 62, this.t); this.x = x; return s;
  }
  get slip() { // one line on paper, for screens where the tube is small
    const s = this.screen, g = this.game, y = this.target(), p = near(this.lat, this.lon), cap = q => q[0].toUpperCase() + q.slice(1); if (this.fin) return ''; if (s === 'travel') return y === null ? this.file === null ? `${p ? p.name + '. ' : ''}Type a year` : `With you: ${CASES[this.file].name.toLowerCase()}` : `${Math.abs(y) > 9999 ? cap(yearText(y)) : when(y)}${p ? ', ' + p.name : ''}`;
    if (s !== 'line') return ''; if (g.state === 'ready') return 'Hold on a branch to prune it'; if (g.state === 'run') return `Sector ${g.sector}. ${g.need - g.done} left. Score ${g.score}`; if (g.state === 'won') return `Sector ${g.sector} is stable. Score ${g.score}`; if (g.state === 'tree') { const q = LEAVES[this.leaf]; return q.here ? 'Here, your own time' : `${q.name}, ${yearText(q.year)}`; } return '';
  }
  drawDoor(t) {
    const p = this.trip, k = clamp(t / 1.5), a = Math.sin(this.t * .5) * .7 + (1 - k) * 5, cx = 116, cy = 104, q = (sx, sy, sz) => { const X = sx * 40 * Math.cos(a) + sz * 10 * Math.sin(a), Zz = -sx * 40 * Math.sin(a) + sz * 10 * Math.cos(a), f = 170 / (170 + Zz); return [cx + X * f * k, cy + sy * 74 * f * k]; };
    for (const z of [1, -1]) { const c = [q(-1, -1, z), q(1, -1, z), q(1, 1, z), q(-1, 1, z)]; c.forEach((b, i) => this.ray(...b, ...c[(i + 1) % 4], z < 0 ? 3 : 1, 1)); } for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.ray(...q(u, v, -1), ...q(u, v, 1), 1, 1); for (let i = 1; i < 5; i++) { const f = (this.t * .35 + i / 4) % 1; this.ray(...q(-1 + f * 2, -1, -1), ...q(-1 + f * 2, 1, -1), 1, .35 * (1 - Math.abs(f * 2 - 1))); }
    const y = Math.abs(p.year) > 99999999 ? (p.year > 0 ? 'The end' : '508M') : String(Math.abs(p.year)); this.text(y, 206, 38, { z: y.length > 6 ? 2 : 3 }); this.text(p.year < 0 ? 'BC' : p.year > 99999999 ? 'of time' : 'AD', 206, 88, { v: .8 }); const n = p.place ? p.place.name : 'Unmapped place'; this.text(n, 206, 112, { ch: 'b' }); this.text(coord(p.lat, p.lon).replace(/°/g, ''), 206, 130, { v: .8 }); if (t < 2) { if (t % .4 < .24) { this.bar(206, 159, 96, 21, 0); this.frame(206, 159, 96, 21, 1, 'g', 2); this.text('Opening', 230, 162, { ch: 'b' }); } } else { this.lit(206, 159, 104, 21); this.text('Door is open', 217, 162, { ch: 'b' }); }
  }
  drawCase(t) {
    const i = this.sel, c = CASES[i], done = this.done.has(i); this.head(c.name, `Case ${i + 1}`); this.frame(44, 50, 142, 134, .8); c.draw(this, 115, 119, this.t); if (!done) { this.lit(196, 50, 192, 21); this.text('Found in the wrong year', 292, 53, { ch: 'b', a: 'mid' }); } else { this.frame(196, 50, 192, 20, 1, 'g', 2); this.text('Returned', 292, 52, { a: 'mid', ch: 'b' }); }
    c.tag.forEach((l, n) => { if (t > .15 + n * .12 || this.still) this.text(l, 198, 77 + n * 16); }); if (done) { const p = PLACES.find(q => q.world === c.world); this.text(p.name, 198, 148, { ch: 'b' }); this.text(p.year < -99999999 ? '508M BC' : yearText(p.year), 198, 164, { v: .85 }); this.hint('Miss Minutes opens the timedoor', 187); } else { this.text('When and where?', 198, 154, { ch: 'b' }); this.hint('Miss Minutes takes it to the timedoor', 187); }
  }
  drawEmpty() { this.bar(38, 98, 240, 104, 0); this.frame(38, 98, 240, 104, 1, 'r', 2); minutes(this, 91, 196, 76, pose('point', this.t, this.still)); this.text('No year yet.', 152, 122, { ch: 'b' }); this.text('Type one on the', 152, 144); this.text('keypad first.', 152, 160); this.frame(284, 22, 106, 48, this.since % .5 < .3 || this.still ? 1 : .4, 'g', 2); }
  drawTree() {
    const c = this.x, i = this.leaf, p = LEAVES[i], T = this.t; c.globalCompositeOperation = 'lighter'; c.globalAlpha = this.risen ? .35 : 1; c.drawImage(this.tube.c, 0, 0); c.globalAlpha = 1; if (!this.risen) c.drawImage(this.tube.bough(i), 0, 0); c.globalCompositeOperation = 'source-over';
    { const [x, y] = tipAt(i); for (let r = -13; r <= 13; r++) { const w = Math.round(Math.sqrt(13.5 * 13.5 - r * r)); this.bar(x - w, y + r, w * 2 + 1, 1, 0); } } // a clear dark ring round the light you have picked
    for (let n = 0; n < 9; n++) { const [x, y] = tipAt(n), on = n === i; this.bar(x - 2, y - 2, 5, 5, 0); this.bar(x - (on ? 2 : 1), y - (on ? 2 : 1), on ? 5 : 3, on ? 5 : 3, 1, 'b'); if (on) { const r = 9 + (this.still ? 0 : Math.round(Math.sin(T * 4))); for (const a of [-1, 1]) for (const b of [-1, 1]) { this.bar(x + a * r - (a > 0 ? 5 : 0), y + b * r - (b > 0 ? 1 : 0), 6, 2, 1, 'b'); this.bar(x + a * r - (a > 0 ? 1 : 0), y + b * r - (b > 0 ? 5 : 0), 2, 6, 1, 'b'); } } }
    this.bar(38, 11, 70, 17, 0); this.bar(340, 11, 48, 17, 0); this.text('Yggdrasil', 42, 12); this.text(`${i + 1} of 9`, 386, 12, { a: 'right', v: .85 }); this.bar(38, 170, 104, 34, 0); this.bar(p.here ? 270 : 210, 186, p.here ? 118 : 178, 17, 0); this.text(p.name, 42, 171, { ch: 'b' }); this.text(p.here ? (this.here > 0 ? 'Already here' : 'Your own time') : p.year > 99999999 ? 'The last year' : p.year < -99999999 ? '508M BC' : yearText(p.year), 42, 187, { v: .85 }); this.text(p.here ? 'You are here' : 'Miss Minutes goes there', 386, 187, { a: 'right', v: .85 });
  }
  drawFin() { // from the first branch that got away to the tree
    const f = this.fin, t = f.t, c = this.x, g = this.game, T = this.t, still = this.still; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); const sh = g.shake > .02 && !still ? Math.round(Math.sin(t * 80) * g.shake * 3) : 0;
    if (t < FIN.burn) { const k = clamp(t / FIN.burn), sn = clamp((t - FIN.snap) / (FIN.burn - FIN.snap)); c.save(); c.translate(sh, 0); c.drawImage(this.grid, 0, 0); this.bar(6, 5, 388, 226, 0);
      // the loom: the red line is its beam and every warp thread hangs from it, until they part one by one
      for (let i = 0; i < 40; i++) { const x = 16 + i * 9.4, q = (i * .618) % 1, cut = clamp((sn - q * .72) * 5); if (cut <= 0) { this.bar(x, RED, 1, BASE - RED, .34); continue; } const l = (BASE - RED) * .5 * (1 - cut); if (l > 1) { let a = [x, RED], b = [x, BASE]; for (let n = 1; n <= 6; n++) { const w = Math.sin(n * 1.3 + t * 20 + i) * cut * 7, a1 = [x + w * n / 6, RED + l * n / 6], b1 = [x - w * n / 6, BASE - l * n / 6]; this.ray(...a, ...a1, 1, .7); this.ray(...b, ...b1, 1, .7); a = a1; b = b1; } } }
      const off = still ? false : t % .26 < .1 && t < FIN.snap; for (let i = 0; i < 12; i++) { const q = (i * .382) % 1, d = clamp((sn - q * .5) * 1.8); if (d > 0) this.ray(10 + i * 32, RED - 4 + d * d * 210 * (.5 + q), 10 + i * 32 + 28, RED - 4 + d * d * 190 * (.6 + q) + d * (q - .5) * 44, 5, 1 - d * .8, 'g'); else if (!off) this.bar(8 + i * 32, RED - 6, 32, 6, 1, 'g'); }
      this.bar(8, BASE, 384, 2, 1, 'b'); for (const b of g.b) { const n = Math.max(2, Math.round(Math.min(2, b.h) * 26)); let p = this.at2(b, 0); for (let i = 1; i <= n; i++) { const q = this.at2(b, b.h * i / n); if (q[1] < 6) break; this.ray(...p, ...q, b.id > .5 ? 3 : 2, 1); p = q; } b.tw.forEach((h0, i) => { if (b.h < h0) return; const q = this.at2(b, h0), l = Math.min(60, (b.h - h0) * 80), d = (i % 2 ? 1 : -1) * b.ts; if (q[1] > 14) this.ray(q[0], q[1], q[0] + d * l, Math.max(8, q[1] - l * .9), 2, .8); }); if (p[1] > 8) this.bar(p[0] - 3, p[1] - 3, 6, 6, 1, 'b'); }
      this.bar(8, 176, 384, 54, 0); this.set3(t < FIN.snap ? 'Past the red line' : 'The loom cannot hold', 22, 20, 187, 1, 'b'); this.text(`${g.b.length} branches`, 20, 212); this.text(`Load ${Math.round(100 + k * k * 860)}%`, 380, 212, { a: 'right', ch: 'g' }); this.frame(4, 3, 392, 230, 1, 'r', 2); c.restore(); return; }
    if (t < FIN.burn + .22 && !still) { this.bar(0, 0, W, H, 1 - (t - FIN.burn) / .3, 'b'); return; }
    if (t < FIN.seed) { const k = (t - FIN.burn - .2) / (FIN.seed - FIN.burn - .2), v = Math.exp(-k * 5) + smoothish(.62, 1, k) * (.75 + .25 * Math.sin(t * 9)); this.bar(MIDT - 1, FLOORT - 1, 3, 3, v, k < .5 ? 'b' : 'r'); if (k < .3) this.bar(0, FLOORT, W, 1, .4 * (1 - k / .3), 'b'); return; }
    c.globalCompositeOperation = 'lighter'; c.drawImage(this.tube.c, 0, 0); c.globalCompositeOperation = 'source-over'; const a = clamp((t - FIN.lift - 1.7) / 1.2); if (a > 0) this.set3('Yggdrasil', 20, 16, 16, a, 'b');
  }
  at2(b, h) { const u = Math.min(.999, h / 2.4), i = u * 12, k = Math.min(11, Math.floor(i)), j = mix(b.kink[k], b.kink[k + 1], i - k) * Math.min(1, h * 5); return [MID + b.x * HALF + b.lean * HALF * h * 1.2 + j, BASE - h * (BASE - RED - 3)]; }
  drawLine() {
    if (this.game.state === 'tree') return this.drawTree();
    const g = this.game, c = this.x, T = this.t, sh = g.shake > .02 ? Math.round(Math.sin(this.since * 90) * g.shake * 4) : 0, live = g.b.filter(b => !b.dead), top = live.reduce((m, b) => Math.max(m, b.h), 0), hot = top > .75 && this.since % .3 < .15; c.save(); c.translate(sh, 0);
    this.frame(39, 12, 349, 192, .8); this.bar(40, RED - 5, 347, 6, hot ? .6 : 1, 'g'); this.bar(40, BASE, 347, 2, 1, 'b'); [80, 60, 40, 20, 0, 20, 40, 60, 80].forEach((n, i) => { const x = MID + (i - 4) * 38; this.bar(x, BASE + 2, 1, 4, 1, 'b'); this.text(pad(n), x + 1, BASE + 6, { a: 'mid', v: .85 }); }); for (let i = -20; i <= 20; i++) this.bar(MID + i * 7.6, BASE + 2, 1, 2, .6, 'b'); [2, 4, 6].forEach((n, i) => this.text(pad(n), 384, 58 + i * 28, { a: 'right', v: .7 }));
    const demo = g.state === 'ready' ? [{ x: .28, h: (T * .16) % 1.15 > 1 ? 1 : (T * .16) % 1.15, lean: .2, kink: [0, 2, -3, 4, 0, 3, -2, 4, 1, -3, 2, 0, 1], tw: [.4, .62, .8], ts: 1, dead: 0 }] : [];
    for (const b of [...g.b, ...demo]) { if (b.dead) { if (b.dead < .16) this.bar(...[this.at(b, 0)[0] - 1, BASE - b.h * (BASE - RED), 3, b.h * (BASE - RED)], 1, 'b'); continue; } const n = Math.max(2, Math.round(b.h * 24)), ch = b.h > .75 && this.since % .24 < .12 ? 'g' : 'r'; let p = this.at(b, 0); for (let i = 1; i <= n; i++) { const q = this.at(b, b.h * i / n); this.ray(...p, ...q, 3, 1, ch); p = q; } b.tw.forEach((h0, i) => { if (b.h < h0) return; const q = this.at(b, h0), l = Math.min(26, (b.h - h0) * 90), d = (i % 2 ? 1 : -1) * b.ts; this.ray(q[0], q[1], q[0] + d * l, q[1] - l * .8, 2, .85, ch); }); this.bar(p[0] - 3, p[1] - 3, 6, 6, 1, 'b'); }
    for (const p of g.bits) this.bar(p.x, p.y, 2, 2, clamp(p.l * 2), 'r');
    const h = demo.length ? demo[0].h : top; if (g.state === 'run') { this.text((h * 8).toFixed(2), 46, 50, { z: 2 }); this.text('units', 46, 80, { v: .85 }); } const s = 617 + g.sector * 3.4 + g.done * .3; this.text(`Timeline mag: 0${g.sector}.${pad(g.done)}.${String(Math.round(T * 977) % 10000).padStart(4, '0')}`, 44, 172, { ch: 'b' }); this.text(`Timeline segment: ${s.toFixed(3)}`, 44, 187, { ch: 'b' });
    if (g.state === 'run') { const x = MID + g.x * HALF, a = g.aim, w = 24 - g.charge * 12, y0 = BASE - 16; for (const d of [-1, 1]) { this.bar(x + d * w - 1, y0, 2, 32, 1, 'b'); this.bar(d < 0 ? x - w : x + w - 6, y0, 6, 2, 1, 'b'); this.bar(d < 0 ? x - w : x + w - 6, y0 + 30, 6, 2, 1, 'b'); } if (a) { const [ax, ay] = this.at(a, a.h); this.frame(ax - 9, ay - 9, 18, 18, 1, 'b'); if (g.charge > 0) { const q = this.at(a, 0); this.bar(q[0] - 14, BASE - 6 - g.charge * a.h * (BASE - RED), 28, 2, 1, 'b'); this.bar(ax - 16, ay - 18, 32, 5, .3, 'b'); this.bar(ax - 16, ay - 18, 32 * g.charge, 5, 1, 'b'); } } this.text(String(g.score).padStart(5, '0'), 384, 172, { a: 'right' }); this.text(`${g.need - g.done} left`, 384, 187, { a: 'right', v: .85 }); this.text(`Sector ${g.sector}`, 384, 14, { a: 'right', v: .85 }); if (g.lastT > 0) this.text(`+${g.last}`, 46, 96, { ch: 'b' }); c.restore(); return; }
    const card = (y, w, h) => { this.bar(MID - w / 2, y, w, h, 0); this.frame(MID - w / 2, y, w, h, 1, 'r', 2); }; this.text(this.best ? `Best ${this.best}` : '', 384, 187, { a: 'right', v: .85 });
    if (g.state === 'ready') { card(58, 246, 80); this.text('Hold both switches on a branch', MID, 64, { a: 'mid' }); this.text('before it reaches the red line.', MID, 80, { a: 'mid' }); this.text('E and W move along the line.', MID, 96, { a: 'mid', v: .85 }); this.text('Miss Minutes starts it', MID, 116, { a: 'mid', ch: 'b' }); }
    if (this.since > .7 && g.state === 'lost') { card(54, 304, 94); minutes(this, MID - 97, 142, 80, pose('shrug', T, this.still)); this.text('A branch got through,', MID - 38, 58, { ch: 'b' }); this.text('and nothing broke.', MID - 38, 74); this.text(`Score ${g.score}`, MID - 38, 92, { v: .85 }); this.text('Miss Minutes tries again', MID - 38, 110); this.text('N lets them grow', MID - 38, 127, { ch: 'g' }); }
    if (this.since > .7 && g.state === 'won') { card(56, 232, 82); this.text(`Sector ${g.sector} is stable`, MID, 62, { ch: 'b', a: 'mid' }); this.text(String(g.score), MID, 80, { z: 2, a: 'mid' }); this.text('Miss Minutes opens the next', MID, 116, { a: 'mid', ch: 'b' }); } c.restore();
  }
}
const HER = 'Miss Minutes opens it', when = y => y === 999999999 ? 'The last year' : 'Year ' + yearText(y);
const quart = t => 1 - Math.pow(1 - clamp(t), 4), smoothish = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, MIDT = 212, FLOORT = 172;
const wrap = d => { d = (d + 180) % 360; if (d < 0) d += 360; return d - 180; };
