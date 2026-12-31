// The terminal: 40 columns, one phosphor, what each command does, and what a half-typed line could become
import { Frame, C, W, H, LUM, BAYER, ease, clamp } from './fb.js';
import { GAMES } from './games.js';

const DIM = C.grey, INK = C.light, LIT = C.hot, X = 6, RAMP = [C.black, C.ink, C.dim, C.grey, C.light, C.white], TW = 108, TH = 81;
const find = s => GAMES.find(g => g.id === s || g.name.toLowerCase() === s || g.also.includes(s));
const VERBS = ['ls', 'run', 'cd', 'info', 'scores', 'theme', 'sound', 'lights', 'pause', 'random', 'history', 'clear', 'help', 'wall', 'credits', 'exit'];
const ARGS = { run: () => GAMES.map(g => g.id), info: () => GAMES.map(g => g.id), cd: () => ['..', ...GAMES.map(g => g.id)], theme: () => ['amber', 'green', 'white'], sound: () => ['on', 'off'], lights: () => ['on', 'off'], credits: () => ['books', 'floppy', 'cartridge', 'licence'] };
// every line a half-typed one could become, games before the other commands
export function options(text) { const s = text.toLowerCase().replace(/^\s+/, ''), m = s.match(/^(\w+)\s+(.*)$/); if (!s) return []; if (s === 'hi') return []; if (m) return ARGS[m[1]] ? ARGS[m[1]]().filter(a => a.startsWith(m[2])).map(a => m[1] + ' ' + a) : []; return [...GAMES.map(g => g.id), ...VERBS].filter(v => v.startsWith(s)); }
// what Enter runs: the line as typed when it already means something, else the completion the prompt is showing
export function finish(text) { const s = text.trim().toLowerCase(), l = options(text.replace(/\s+$/, '')); return !s || !l.length || l.includes(s) ? text : l[0]; }
function far(a, b) { const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const q = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } } return d[b.length]; }

export class Term {
  constructor(h) { this.h = h; this.f = new Frame(); this.lines = []; this.queue = []; this.text = ''; this.caret = 0; this.past = []; this.at = 0; this.hot = null; this.focus = false; this.t = 0; this.typed = 0; this.mark = null; this.ring = null; this.note = ''; this.view = false; this.back = 0; this.show = 0; this.was = 0; this.roll = 1; this.dirty = true; this.narrow = false; this.used = false; }
  // one printed row: text pieces, how tall it is, what it runs when clicked
  put(segs, o = {}) { if (typeof segs === 'string') segs = [[segs]]; this.queue.push({ segs, h: 10, ...o }); }
  gap(h = 5) { this.put([], { h }); }
  // the glass as you would find it: the heading, the list, an empty line
  fresh() { this.queue = []; this.lines = []; this.back = 0; this.hot = null; this.typed = 0; this.used = false; this.boot(); this.dirty = true; }
  listed() { return this.lines.some(l => l.list) || this.queue.some(l => l.list); }
  boot() { this.put([['Attic', LIT, 2]], { h: 21 }); this.put('Twelve old games, all left on.'); this.put([['Fan rebuilds, not the originals.', DIM]]); this.gap(); this.put([['$ ls', LIT]]); this.gap(3); this.list(); this.gap(3); this.put([[this.h.touch() ? 'Tap a name, or tap here to type.' : 'Type a name and press Enter.', INK]]); if (!this.narrow) this.put([['help', LIT], [' lists everything else.', DIM]], { links: [[0, 4, 'help']] }); }
  list() {
    if (this.narrow) for (let i = 0; i < 6; i++) { const a = GAMES[i], b = GAMES[i + 6]; this.put([[' ' + a.name.padEnd(19), INK], [b.name, INK]], { h: 24, links: [[0, 19, a.id], [20, 20, b.id]], list: true }); }
    else { const top = { h: 0, panel: true, segs: [] }; this.queue.push(top); for (const g of GAMES) this.put([[' ' + g.name.padEnd(17), INK], [String(g.year), DIM]], { links: [[0, 24, g.id]], list: true }); }
  }
  // `aside`: asked from the wall or from inside a game, so a short answer goes beside the prompt and never onto the glass
  enter(aside) { const s = this.text.trim(); this.text = ''; this.caret = 0; this.back = 0; this.flush(); const had = this.lines.length; if (this.lines.length) this.gap(4); this.put([['$ ' + s, LIT]]); if (s) { this.past = this.past.filter(p => p !== s); this.past.push(s); } this.at = this.past.length; this.note = ''; this.view = false; this.run(s); if (aside && !this.view) { if (this.lines.length >= had) this.queue = []; } else this.used = true; return { note: this.note, view: this.view }; }
  // a short answer: printed on the glass, and said beside the prompt for anyone who is not sitting at it
  say(t) { this.note = t.replace(/\.$/, ''); this.put(t); }
  run(raw) {
    const s = raw.toLowerCase().replace(/^\s*(\?+|\.\/)/, (m, q) => q[0] === '?' ? 'help' : '').replace(/[^\w\s.~/\-]/g, '').trim(), [v, ...rest] = s.split(/\s+/), arg = rest.join(' '), h = this.h, tall = { h: this.narrow ? 16 : 10 }; if (!s) return raw && this.say('Words work better. Try help.');
    const guess = this.guess; this.guess = null; if (guess && /^(y|yes|ok|yep)$/.test(s)) return this.run(guess);
    const game = q => find(q) || find(q.replace(/[\s-]/g, '')), g = game(s) || (/^(play|run|open|start|load)$/.test(v) && game(arg)); if (g) return h.play(g.id);
    switch (v) {
      case 'help': case 'man': if (arg && game(arg)) return this.run('info ' + arg); this.view = true; [['tetris', 'any name starts a game'], ['ls', 'every game'], ['info tetris', 'where it came from'], ['scores', 'your best so far'], ['wall', 'step back and look'], ['theme green', 'or amber, or white'], [h.sound() ? 'sound off' : 'sound on', 'every machine has its own'], ['lights', 'pull the cord'], ['random', 'let the attic choose'], ['credits', 'who made the models'], ['exit', 'down the ladder']].forEach(([a, b]) => this.put([[' ' + a.padEnd(13), LIT], [b, INK]], { links: [[0, 40, a]], ...tall })); this.put([[' Tab finishes a word, up goes back', DIM]]); return;
      case 'ls': case 'list': case 'dir': case 'games': this.view = true; return this.list();
      case 'play': case 'run': case 'open': return arg ? this.lost(arg) : (this.view = true, this.list());
      case 'info': case 'about': case 'cat': { const q = game(arg); if (!q) { if (arg) return this.lost(arg, 'info '); this.view = true; this.put('Info on which one? Try '); return this.put([['info pong', LIT]], { links: [[0, 9, 'info pong']], ...tall }); } this.view = true; this.put([], { h: TH + 8, card: q, links: [[14, 26, q.id]] }); q.info.forEach(l => this.put(l)); return; }
      case 'credits': case 'credit': { const L = [['books', 'Antique Book Set', 'FrodoUndead'], ['floppy', 'Floppy Disk 3.5"', 'Kyan0s'], ['cartridge', 'Game Cartridge', 'kutejnikov'], ['licence', 'CC BY 4.0, resized and simplified', '']]; if (L.some(l => l[0] === arg)) { h.open(arg); return this.say('Opening it in a new tab.'); } this.view = true; this.put('The models on the shelves:'); L.forEach(([id, a, b]) => this.put([[' ' + a.padEnd(18), LIT], [b && ' ' + b, INK]], { links: [[0, 36, 'credits ' + id]], ...tall })); this.put([['Pick one to open its page.', DIM]]); return; }
      case 'scores': case 'score': { const l = GAMES.filter(q => h.best(q.id)); if (!l.length) return this.say('No scores yet.'); this.view = true; l.forEach(q => this.put([[' ' + q.name.padEnd(17), INK], [String(h.best(q.id)).padStart(8), LIT]], { links: [[0, 26, q.id]] })); return; }
      case 'cd': if (!arg || /^(\.\.|~|\/|\.\.\/?|~\/?)$/.test(arg)) return h.wall(); return game(arg) ? this.run(arg) : this.lost(arg);
      case 'pwd': return this.say('/attic');
      case 'wall': case 'back': case '..': return h.wall();
      case 'exit': case 'quit': case 'logout': case 'home': this.say('Mind the ladder.'); return h.leave();
      case 'pause': case 'resume': return this.say(h.pause(v === 'pause') ? 'Everything holds still.' : 'Running again.');
      case 'history': this.view = true; this.past.slice(-12).forEach(p => this.put([['  ' + p, INK]], { links: [[0, 38, p]], ...tall })); return;
      case 'theme': case 'color': case 'colour': { const t = ['amber', 'green', 'white'].find(q => q === arg); if (!t) { this.note = 'theme amber, green, or white'; return this.put([['amber', LIT], [', ', DIM], ['green', LIT], [' or ', DIM], ['white', LIT]], { links: [[0, 5, 'theme amber'], [7, 5, 'theme green'], [16, 5, 'theme white']], ...tall }); } h.theme(t); return this.say(`The screen is ${t} now.`); }
      case 'sound': case 'mute': { const on = arg === 'on' || (arg !== 'off' && v !== 'mute' && !h.sound()); return this.say(h.sound(on) ? 'Sound is on.' : 'Sound is off.'); }
      case 'lights': case 'light': case 'lamp': return this.say(h.lights(arg) ? 'The bulb is on.' : 'Dark again. Better for the screens.');
      case 'random': { const q = GAMES[Math.random() * GAMES.length | 0]; this.put(q.name); return h.play(q.id); }
      case 'clear': case 'cls': this.queue = []; this.lines = []; return;
      case 'sudo': case 'su': return this.say('You own the ladder. That is plenty.');
      case 'rm': case 'delete': case 'format': return this.say('And lose your high scores? No.');
      case 'dust': h.dust(); return this.say('Achoo.');
      case 'hello': case 'hi': case 'hey': return this.say('Hello. Mind the beam.');
    }
    this.lost(s);
  }
  lost(s, pre = '') {
    const w = s.split(' ')[0], all = [...GAMES.flatMap(g => [g.id, ...g.also].map(n => [n, g.id])), ...(pre ? [] : VERBS.map(q => [q, q]))]; let b = [9, null]; for (const [n, id] of all) { const d = n.startsWith(w) && w.length > 1 ? .5 : far(w, n); if (d < b[0]) b = [d, id]; }
    const no = s.slice(0, 13) + ': not found', links = { h: this.narrow ? 16 : 10 }; this.put(no); if (b[1] && b[0] <= Math.max(1, w.length * .45)) { this.guess = pre + b[1]; this.note = `${no}. ${this.narrow ? 'Go' : 'Enter'} runs ${this.guess}`; this.put([['Did you mean ', INK], [this.guess, LIT], ['?', INK]], { links: [[0, 26, this.guess]], ...links }); } else { this.note = no + '. Try help'; this.put([['Try ', INK], ['help', LIT], ['.', INK]], { links: [[0, 9, 'help']], ...links }); }
  }
  // Tab: as far as every match agrees, then one match after another
  complete(d = 1) { const l = this.ring && this.ring.includes(this.text) ? this.ring : options(this.text); if (!l.length) return false; let p = l[0]; for (const q of l) while (!q.startsWith(p)) p = p.slice(0, -1); if (l.length === 1) { this.text = l[0]; if (ARGS[l[0]]) this.text += ' '; this.ring = null; } else if (p.length > this.text.length && !this.ring) this.text = p; else { this.ring = l; this.text = l[(l.indexOf(this.text) + d + l.length) % l.length]; } this.caret = this.text.length; this.dirty = true; return true; }
  recall(d) { if (!this.past.length) return; this.at = clamp(this.at + d, 0, this.past.length); this.text = this.past[this.at] || ''; this.caret = this.text.length; this.dirty = true; }
  set(s, c = s.length) { if (s === this.text && c === this.caret) return; this.text = s.slice(0, 32); this.caret = Math.min(c, 32); this.ring = null; this.back = 0; this.dirty = true; this.t = 0; }
  land(l) { this.lines.push(l); if (this.lines.length > 160) this.lines.splice(0, 40); this.h.say?.(l); this.dirty = true; }
  flush() { while (this.queue.length) this.land(this.queue.shift()); }
  // sitting down again with the list scrolled away prints it once more
  relist() { this.flush(); this.layout(); const l = this.lines.findLast(l => l.list); if (l && l.y > 80) return; this.gap(4); this.put([['$ ls', LIT]]); this.gap(3); this.list(); this.gap(3); }
  step(dt) {
    const b = (this.t * 2 | 0); this.t += dt; if ((this.t * 2 | 0) !== b) this.dirty = true;
    if (this.queue.length) { this.typed += dt * 1100; let n = this.queue[0].segs.reduce((a, s) => a + s[0].length, 8); while (this.queue.length && this.typed > n) { this.typed -= n; this.land(this.queue.shift()); if (this.queue.length) n = this.queue[0].segs.reduce((a, s) => a + s[0].length, 8); } }
    // the little preview follows what you point at, then what you type, then wanders
    let want = null; if (this.mark != null) want = this.mark; else if (this.hot && find(this.hot.run)) want = GAMES.indexOf(find(this.hot.run)); else { const s = this.text.toLowerCase().replace(/^(play|run|info|cd) /, ''); const g = s && GAMES.findIndex(q => q.id.startsWith(s) || q.name.toLowerCase().startsWith(s)); if (s && g >= 0) want = g; } this.idle = want === null ? (this.idle || 0) + dt : 0; if (want === null && this.idle > 4 && !this.still) { want = (this.show + 5) % 12; this.idle = 0; }
    if (this.roll < 1) { this.roll = Math.min(1, this.roll + dt / .6); this.dirty = true; } if (want !== null && want !== this.show && this.roll >= .55) { this.was = this.show; this.show = want; this.roll = this.still ? 1 : 0; this.dirty = true; }
  }
  layout() { const max = H - 8 - 14; let tot = 0; for (const l of this.lines) tot += l.h; let y = tot > max ? 6 + max - tot : 6; const span = this.span = Math.max(0, tot - max); this.tot = tot; this.back = clamp(this.back, 0, span); y += this.back; for (const l of this.lines) { l.y = y; y += l.h; } this.py = y + 2 - 0; return y; }
  point(x, y) { let hot = null; if (x !== null) for (const l of this.lines) if (l.links && y >= l.y - (l.h > 12 ? 0 : 1) && y < l.y + l.h - (l.h > 12 ? 0 : 1)) for (const [c, n, run] of l.links) if (x >= X + c * 8 - 6 && x < X + (c + n) * 8 + 2) hot = { l, c, n, run }; if (hot?.l !== this.hot?.l || hot?.c !== this.hot?.c) { this.hot = hot; this.dirty = true; } return hot; }
  thumb(f, g, x, y, y0, y1) { const src = this.h.frame(g); if (!src) return; for (let j = Math.max(0, y0 - y); j < TH && y + j < y1; j++) for (let i = 0; i < TW; i++) { const a = i / TW * W | 0, b = (j / TH * H | 0) * W, v = (LUM[src[b + a]] + LUM[src[b + a + 1]] + LUM[src[b + W * 1 + a + 2]] + LUM[src[b + W + a]]) * 1.25 ** 1 * 1.3, k = v | 0; f.d[(y + j) * W + x + i] = RAMP[Math.min(5, (v - k) * 16 > BAYER[((y + j) & 3) * 4 + ((x + i) & 3)] ? k + 1 : k)]; } }
  draw() {
    const f = this.f; f.clear(0); this.layout();
    for (const l of this.lines) {
      if (l.y > H || l.y + l.h < 0) { if (!l.panel) continue; } const ty = l.y + (l.h > 12 && !l.card && l.segs[0]?.[2] !== 2 ? (l.h - 8) / 2 : 1);
      if (l.panel && l.y < H && l.y > -124) { const x = 320 - TW - 8, y = l.y + 2; f.box(x - 3, y - 3, TW + 6, TH + 6, DIM); const y1 = Math.min(H - 14, y + TH), k = Math.round(ease(this.roll) * TH), y0 = Math.max(0, y); if (y0 < y1) { if (this.roll < 1) this.thumb(f, this.was, x, y - k, y0, y1); if (this.roll >= 1) this.thumb(f, this.show, x, y, y0, y1); else { const keep = y + TH - k; this.thumb(f, this.show, x, keep, Math.max(y0, keep), y1); } } const g = GAMES[this.show]; f.text(g.name, x - 2, y + TH + 9, LIT); const b = this.h.best(g.id); f.text(b ? 'Best ' + b : 'No score yet', x - 2, y + TH + 21, DIM); }
      if (l.card) { const g = l.card, i = GAMES.indexOf(g); f.box(X, l.y, TW + 6, TH + 6, DIM); this.thumb(f, i, X + 3, l.y + 3, Math.max(0, l.y + 3), Math.min(H, l.y + 3 + TH)); f.text(g.name, 124, l.y + 6, LIT, 2); f.text(g.year, 124, l.y + 28, INK); f.text(this.h.best(g.id) ? 'Best ' + this.h.best(g.id) : 'No score yet', 124, l.y + 42, DIM); const on = this.hot?.l === l; f.round(124, l.y + 60, 76, 18, on ? LIT : DIM, 3); f.mid('Play it', 162, l.y + 65, on ? C.black : C.black); continue; }
      let x = X; const mk = l.list && this.mark != null && l.links.find(q => q[2] === GAMES[this.mark].id), at = this.hot?.l === l ? this.hot : mk ? { c: mk[0], n: mk[1] } : null, hl = !!at; if (hl) f.rect(X + at.c * 8 + 4, l.y - 1 + (l.h > 12 ? 2 : 0), at.n * 8 - 4, l.h - (l.h > 12 ? 4 : 0), INK); let c = 0; for (const [s, col = INK, k = 1] of l.segs) { if (hl) for (const ch of s) { const on = c >= at.c && c < at.c + at.n; f.text(ch, x, ty, on ? C.black : col, k); x += 8 * k; c++; } else { f.text(s, x, ty, col, k); x += s.length * 8 * k; } }
    }
    if (!this.queue.length) { const y = Math.min(this.py, H - 14), s = '$ ' + this.text; f.rect(0, y - 2, W - 0, H, C.black); f.text(s, X, y, LIT); const cx = X + 16 + this.caret * 8; { const m = this.text && this.caret === this.text.length && options(this.text).find(q => q.length > this.text.length); if (m) f.text(m.slice(this.text.length), cx, y, DIM); } if (this.focus) { if ((this.t * 2 | 0) % 2 === 0) { f.rect(cx, y - 1, 8, 10, LIT); const ch = this.text[this.caret]; if (ch) f.text(ch, cx, y, C.black); } } else f.box(cx, y - 1, 8, 10, DIM); }
    if (this.span > 0) { const t = H - 26, k = Math.max(18, t * (1 - this.span / this.tot)); f.rect(W - 3, 6 + (t - k) * (1 - this.back / this.span), 2, k, this.back ? INK : DIM); } // how far back you are
    this.dirty = false;
  }
}
// the words on a row, for screen readers
export const plain = l => l.card ? `${l.card.name}, ${l.card.year}` : l.segs.map(s => s[0]).join('').replace(/\s+/g, ' ').trim();
