import { C, irnd, pick, shuffle, ease, sprite, W, clamp } from './fb.js';
const N = 12, M = 9, S = 22, X0 = 28, Y0 = 34, INK = [0, C.cyan, C.lime, C.red, C.yellow, C.pink, C.teal, C.white, C.grey];
const MINE = sprite(['......1......', '..1...1...1..', '...1.111.1...', '....11111....', '...1551111...', '..11551111...', '1111111111111', '...11111111..', '...1111111...', '....11111....', '...1.111.1...', '..1...1...1..', '......1......']), FLAG = sprite(['......11....', '....6661....', '..666661....', '.6666661....', '..666661....', '....6661....', '......11....', '......11....', '......11....', '....111111..', '..1111111111', '..1111111111']);
export class Mines {
  constructor(env) { this.s = env.s; this.score = 0; this.over = false; this.t = 0; this.level = 1; this.clock = 0; this.cx = 5; this.cy = 4; this.key = false; this.mode = 'dig'; this.deal(); }
  deal() { this.n = Math.min(26, 10 + this.level * 3); this.c = Array.from({ length: N * M }, (_, i) => ({ x: i % N, y: i / N | 0, m: 0, open: 0, flag: 0, n: 0, t: 0 })); this.first = true; this.won = 0; this.boom = null; this.clock = 0; }
  at(x, y) { return x >= 0 && y >= 0 && x < N && y < M ? this.c[y * N + x] : null; }
  by(c) { const o = []; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (i || j) { const q = this.at(c.x + i, c.y + j); if (q) o.push(q); } return o; }
  lay(c) { const no = new Set([c, ...this.by(c)]); shuffle(this.c.filter(q => !no.has(q))).slice(0, this.n).forEach(q => q.m = 1); this.c.forEach(q => q.n = this.by(q).filter(b => b.m).length); this.first = false; }
  dig(c) {
    if (!c || this.boom || this.won) return; if (c.open) return this.chord(c); if (c.flag) return; if (this.first) this.lay(c); if (c.m) return this.bang(c);
    const q = [c]; c.open = 1; c.t = 0; let n = 0; while (q.length) { const a = q.shift(); n++; if (!a.n) for (const b of this.by(a)) if (!b.open && !b.flag) { b.open = 1; b.t = -Math.hypot(b.x - c.x, b.y - c.y) * .045; q.push(b); } }
    this.score += n * this.level; this.s(n > 1 ? 'clear' : 'dig', c.n); this.check();
  }
  chord(c) { if (!c.n) return; const b = this.by(c); if (b.filter(q => q.flag).length !== c.n) { this.poke = { c, t: .15 }; return; } b.filter(q => !q.flag && !q.open).forEach(q => this.dig(q)); }
  mark(c) { if (!c || c.open || this.boom || this.won) return; c.flag ^= 1; c.ft = 0; this.s('flag', c.flag); }
  bang(c) { this.boom = { c, t: 0 }; c.open = 1; this.c.forEach(q => { if (q.m) q.t = -Math.hypot(q.x - c.x, q.y - c.y) * .09; }); this.s('boom'); }
  check() { if (this.c.every(q => q.open || q.m)) { this.won = .01; this.score += Math.max(20, 200 - (this.clock | 0)) * this.level; this.c.forEach(q => { if (q.m) q.flag = 1; }); this.s('win'); } }
  step(i, dt) {
    this.t += dt; if (!this.first && !this.boom && !this.won) this.clock += dt; this.c.forEach(q => { q.t += dt; if (q.flag) q.ft = (q.ft || 0) + dt; }); if (this.poke && (this.poke.t -= dt) < 0) this.poke = null;
    if (this.boom) { if ((this.boom.t += dt) > 1.5) this.over = true; return; } if (this.won) { if ((this.won += dt) > 2) { this.level++; this.deal(); } return; }
    const k = i.hit; if (k.l || k.r || k.u || k.d) { this.key = true; this.cx = clamp(this.cx + (k.r ? 1 : 0) - (k.l ? 1 : 0), 0, N - 1); this.cy = clamp(this.cy + (k.d ? 1 : 0) - (k.u ? 1 : 0), 0, M - 1); }
    const cur = this.at(this.cx, this.cy); if (k.a) this.dig(cur); if (k.b || k.c) this.mark(cur);
    const p = i.p, h = p.on ? this.at(Math.floor((p.x - X0) / S), Math.floor((p.y - Y0) / S)) : null; if (p.moved) { this.over_ = h; if (h) { this.cx = h.x; this.cy = h.y; } this.key = false; } if (h && p.tap) this.dig(h); if (h && p.alt) this.mark(h);
  }
  // plain reasoning: count, then compare neighbours, then take the best guess
  solve() {
    const safe = [], mines = [], rules = []; for (const c of this.c) if (c.open && c.n) { const b = this.by(c), h = b.filter(q => !q.open && !q.flag), k = c.n - b.filter(q => q.flag).length; if (h.length) { rules.push([h, k]); if (k === 0) safe.push(...h); else if (k === h.length) mines.push(...h); } }
    if (!safe.length && !mines.length) for (const [a, k] of rules) for (const [b, l] of rules) if (a !== b && a.length < b.length && a.every(q => b.includes(q))) { const r = b.filter(q => !a.includes(q)); if (l === k) safe.push(...r); else if (l - k === r.length) mines.push(...r); }
    const near = a => a.sort((p, q) => Math.hypot(p.x - this.cx, p.y - this.cy) - Math.hypot(q.x - this.cx, q.y - this.cy))[0]; if (safe.length) return [near(safe), 'a']; if (mines.length) return [near(mines), 'b'];
    const risk = new Map(), left = this.n - this.c.filter(q => q.flag).length, hid = this.c.filter(q => !q.open && !q.flag); hid.forEach(q => risk.set(q, left / hid.length)); rules.forEach(([h, k]) => h.forEach(q => risk.set(q, Math.max(risk.get(q) === left / hid.length ? 0 : risk.get(q), k / h.length)))); return [hid.sort((a, b) => risk.get(a) - risk.get(b))[0], 'a'];
  }
  ai(i, dt) { if (this.boom || this.won || (this.hush = (this.hush || .6) - dt) > 0) return; this.hush = .1; if (this.first) { i.hit.a = 1; this.hush = .8; return; } if (!this.goal || this.goal[0].open || this.goal[0].flag) { this.goal = this.solve(); this.hush = .25; return; } const [c, k] = this.goal; if (!c) return; if (c.x !== this.cx) i.hit[c.x < this.cx ? 'l' : 'r'] = 1; else if (c.y !== this.cy) i.hit[c.y < this.cy ? 'u' : 'd'] = 1; else { i.hit[k] = 1; this.goal = null; } }
  draw(f) {
    f.clear(C.sea); f.rect(0, 0, W, 26, C.deep); const sh = this.boom && this.boom.t < .4 ? 1 - this.boom.t / .4 : 0; if (sh) { f.ox = Math.round((Math.random() - .5) * 6 * sh); f.oy = Math.round((Math.random() - .5) * 6 * sh); }
    f.spr(MINE, 28, 6, 1); f.text(Math.max(0, this.n - this.c.filter(q => q.flag).length), 46, 9, C.white); f.mid('Score ' + this.score, 160, 9, C.white); f.end((this.clock | 0) + 's', 292, 9, C.white);
    f.rect(X0 - 3, Y0 - 3, N * S + 6, M * S + 6, C.deep); const press = this.poke ? new Set(this.by(this.poke.c)) : null;
    for (const c of this.c) {
      const x = X0 + c.x * S, y = Y0 + c.y * S, shown = c.open && c.t > 0;
      if (shown) { const lit = c.t < .12; f.rect(x, y, S, S, lit ? C.sky : C.navy); f.rect(x, y, S, 1, C.night); f.rect(x, y, 1, S, C.night); if (c.m) { f.rect(x + 1, y + 1, S - 1, S - 1, C.red); f.spr(MINE, x + 5, y + 5); } else if (c.n && c.t > .05) f.text(c.n, x + 4, y + 4, INK[c.n], 2); continue; }
      if (press && press.has(c) && !c.flag) { f.rect(x, y, S, S, C.brown); continue; } const hot = this.over_ === c && !this.key; f.slab(x, y, S, S, hot ? C.sand : C.tan, C.sand, C.bark); f.rect(x + 1, y + 1, S - 2, 1, C.sand); f.rect(x + 1, y + 1, 1, S - 2, C.sand); f.rect(x + 1, y + S - 2, S - 2, 1, C.brown); f.rect(x + S - 2, y + 1, 1, S - 2, C.brown);
      if (this.boom && c.m && c.t > 0 && !c.flag) f.spr(MINE, x + 5, y + 5); else if (c.flag) { const d = this.won ? -Math.abs(Math.sin(this.won * 6 + c.x * .5)) * 4 : (1 - ease((c.ft || 0) / .3)) * -10; f.spr(FLAG, x + 5, y + 5 + d); if (this.boom && !c.m) { f.line(x + 4, y + 4, x + S - 5, y + S - 5, C.wine); f.line(x + S - 5, y + 4, x + 4, y + S - 5, C.wine); } }
    }
    if (!this.boom && !this.won) { const x = X0 + this.cx * S, y = Y0 + this.cy * S; if (this.key || !this.over_) { f.box(x, y, S, S, C.hot); f.box(x + 1, y + 1, S - 2, S - 2, C.red); } }
    if (this.boom) { const r = ease(this.boom.t / .5) * 60, x = X0 + this.boom.c.x * S + 11, y = Y0 + this.boom.c.y * S + 11; if (this.boom.t < .5) { f.ring(x, y, r, C.yellow); f.ring(x, y, r * .8, C.orange); } } f.ox = f.oy = 0;
    if (this.won) { f.round(88, 104, 144, 34, C.deep, 4); f.mid('Cleared', 160, 111, C.hot); f.mid('Level ' + (this.level + 1), 160, 124, C.sky); }
  }
}
