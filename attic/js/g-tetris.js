import { C, rnd, clamp, shuffle, ease, bestOf } from './fb.js';
// pieces as cells in a box, turned by rule: I, J, L, O, S, T, Z
const BASE = [[4, [[0, 1], [1, 1], [2, 1], [3, 1]]], [3, [[0, 0], [0, 1], [1, 1], [2, 1]]], [3, [[2, 0], [0, 1], [1, 1], [2, 1]]], [2, [[0, 0], [1, 0], [0, 1], [1, 1]]], [3, [[1, 0], [2, 0], [0, 1], [1, 1]]], [3, [[1, 0], [0, 1], [1, 1], [2, 1]]], [3, [[0, 0], [1, 0], [1, 1], [2, 1]]]];
const SHAPES = BASE.map(([n, c]) => { const r = [c]; for (let i = 0; i < 3; i++) r.push(r[i].map(([x, y]) => [n - 1 - y, x])); return r; });
const KICK = [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], KICKR = [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], KICKI = [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2], [2, 0], [-1, 0], [2, 1], [-1, -2]];
const INK = [[C.cyan, C.hot, C.blue], [C.blue, C.sky, C.navy], [C.orange, C.yellow, C.wine], [C.yellow, C.hot, C.rust], [C.green, C.lime, C.forest], [C.purple, C.rose, C.navy], [C.red, C.rose, C.wine]];
const S = 11, X0 = 105, Y0 = 13;

export class Tetris {
  constructor(env) {
    this.s = env.s; this.score = 0; this.lines = 0; this.level = env.demo ? 3 : 1; this.over = false; this.t = 0;
    this.grid = Array.from({ length: 22 }, () => Array(10).fill(0)); this.bag = []; this.next = [this.draw1(), this.draw1(), this.draw1()];
    this.flash = null; this.shake = 0; this.das = 0; this.spawn();
  }
  draw1() { if (!this.bag.length) this.bag = shuffle([0, 1, 2, 3, 4, 5, 6]); return this.bag.pop(); }
  spawn() {
    this.k = this.next.shift(); this.next.push(this.draw1()); this.r = 0; this.x = this.k === 3 ? 4 : 3; this.y = this.k === 0 ? 0 : 1; this.fall = 0; this.lock = 0; this.moves = 0; this.plan = null; this.slip = 0;
    if (this.hits(this.x, this.y, this.r)) { this.over = true; this.s('over'); }
  }
  hits(x, y, r, g = this.grid) { for (const [a, b] of SHAPES[this.k][r]) { const X = x + a, Y = y + b; if (X < 0 || X > 9 || Y > 21 || (Y >= 0 && g[Y][X])) return true; } return false; }
  move(dx) { if (this.hits(this.x + dx, this.y, this.r)) return false; this.x += dx; if (this.moves++ < 15) this.lock = 0; return true; }
  turn(d) {
    const r = (this.r + d + 4) % 4;
    for (const [dx, dy] of this.k === 0 ? KICKI : d > 0 ? KICK : KICKR) if (!this.hits(this.x + dx, this.y + dy, r)) { this.x += dx; this.y += dy; this.r = r; if (this.moves++ < 15) this.lock = 0; this.s('turn'); return true; }
    return false;
  }
  ghost() { let y = this.y; while (!this.hits(this.x, y + 1, this.r)) y++; return y; }
  settle() {
    for (const [a, b] of SHAPES[this.k][this.r]) if (this.y + b >= 0) this.grid[this.y + b][this.x + a] = this.k + 1;
    const full = []; this.grid.forEach((r, i) => r.every(Boolean) && full.push(i)); this.s('land');
    if (full.length) { this.flash = { rows: full, t: 0 }; this.s('line', full.length); } else this.spawn();
  }
  step(i, dt) {
    this.t += dt; this.shake = Math.max(0, this.shake - dt * 5);
    if (this.flash) {
      if ((this.flash.t += dt) < .34) return;
      const n = this.flash.rows.length; this.flash.rows.forEach(r => { this.grid.splice(r, 1); this.grid.unshift(Array(10).fill(0)); });
      this.score += [0, 100, 300, 500, 800][n] * this.level; this.lines += n; const l = Math.max(this.level, 1 + (this.lines / 10 | 0)); if (l > this.level) { this.level = l; this.s('level'); }
      this.flash = null; this.spawn(); return;
    }
    if (i.hit.u || i.hit.b) this.turn(1); if (i.hit.c) this.turn(-1);
    const d = i.hit.l ? -1 : i.hit.r ? 1 : 0; if (d) { this.move(d); this.das = -.16; this.s('move'); }
    else if (i.held.l || i.held.r) { if ((this.das += dt) > 0) { this.das -= .035; this.move(i.held.l ? -1 : 1); } }
    if (i.hit.a) { const y = this.ghost(); this.score += (y - this.y) * 2; this.slip = y - this.y; this.y = y; this.shake = 1; this.s('drop'); this.settle(); return; }
    const g = (.8 - (Math.min(this.level, 18) - 1) * .007) ** (Math.min(this.level, 18) - 1); this.fall += dt / (i.held.d ? Math.min(g, .04) : g);
    while (this.fall >= 1) { this.fall--; if (this.hits(this.x, this.y + 1, this.r)) { this.fall = 0; break; } this.y++; this.lock = 0; if (i.held.d) this.score++; }
    if (this.hits(this.x, this.y + 1, this.r) && (this.lock += dt) > .5) this.settle();
  }
  // tries every place the piece can drop, keeps the flattest
  think() {
    let best = -1e9; const K = this.k;
    for (let r = 0; r < (K === 3 ? 1 : 4); r++) for (let x = -2; x < 10; x++) {
      if (this.hits(x, this.y, r)) continue; let y = this.y; while (!this.hits(x, y + 1, r)) y++;
      const g = this.grid.map(a => a.slice()); for (const [a, b] of SHAPES[K][r]) if (y + b >= 0) g[y + b][x + a] = 1;
      let l = 0; for (let j = 0; j < 22; j++) if (g[j].every(Boolean)) { l++; g.splice(j, 1); g.unshift(Array(10).fill(0)); }
      let h = 0, holes = 0, bump = 0, last = -1; for (let c = 0; c < 10; c++) { let top = 22; for (let j = 0; j < 22; j++) if (g[j][c]) { if (top === 22) top = j; } else if (top < 22) holes++; h += 22 - top; if (last >= 0) bump += Math.abs(last - (22 - top)); last = 22 - top; }
      const v = -.51 * h + .76 * l - .42 * holes - .184 * bump; if (v > best) { best = v; this.plan = { r, x }; }
    }
    this.wait = .22;
  }
  ai(i, dt) {
    if (this.flash) return; if (!this.plan) return this.think(); if ((this.wait -= dt) > 0) return; this.wait = .075 + rnd(.05);
    if (this.r !== this.plan.r) { i.hit[(this.plan.r - this.r + 4) % 4 === 3 ? 'c' : 'u'] = 1; if (++this.moves > 14) this.plan.r = this.r; } else if (this.x > this.plan.x) { if (this.hits(this.x - 1, this.y, this.r)) this.plan.x = this.x; else i.hit.l = 1; } else if (this.x < this.plan.x) { if (this.hits(this.x + 1, this.y, this.r)) this.plan.x = this.x; else i.hit.r = 1; } else { if (this.y > 6 || Math.random() < .12) i.hit.a = 1; else { i.held.d = 1; this.wait = 0; } }
  }
  cell(f, x, y, k, y0 = 0) { const [a, b, c] = INK[k]; f.slab(X0 + x * S, Y0 + (y - 2) * S + y0, S - 1, S - 1, a, b, c); f.rect(X0 + x * S + 3, Y0 + (y - 2) * S + 3 + y0, 4, 4, c); f.rect(X0 + x * S + 3, Y0 + (y - 2) * S + 3 + y0, 3, 3, b); }
  draw(f) {
    f.clear(C.night); const sh = ease(1 - this.shake) < 1 ? Math.round((1 - ease(1 - this.shake)) * 3) : 0;
    // tall stripes behind the well that climb with the level
    for (let y = 0; y < 240; y += 8) for (let x = (y >> 3) & 1 ? 4 : 0; x < 320; x += 8) if ((x < 100 || x > 218)) f.px(x, (y + this.t * 6 | 0) % 240, C.navy);
    f.rect(X0 - 5, Y0 - 5, S * 10 + 9, S * 20 + 9, C.dim); f.rect(X0 - 4, Y0 - 4, S * 10 + 7, S * 20 + 7, C.grey); f.rect(X0 - 2, Y0 - 2, S * 10 + 3, S * 20 + 3, C.black);
    f.oy = sh;
    for (let y = 2; y < 22; y++) for (let x = 0; x < 10; x++) { const c = this.grid[y][x]; if (c) this.cell(f, x, y, c - 1); else f.px(X0 + x * S + 5, Y0 + (y - 2) * S + 5, C.dim); }
    if (this.flash) { const t = this.flash.t / .34; this.flash.rows.forEach(r => { const w = (1 - ease(t)) * 55; f.rect(X0, Y0 + (r - 2) * S, S * 10 - 1, S - 1, C.black); f.rect(X0 + 55 - w, Y0 + (r - 2) * S, w * 2, S - 1, t < .25 ? C.hot : C.yellow); }); }
    else if (!this.over) {
      const gy = this.ghost(); for (const [a, b] of SHAPES[this.k][this.r]) { if (gy + b > 1) f.box(X0 + (this.x + a) * S, Y0 + (gy + b - 2) * S, S - 1, S - 1, INK[this.k][2] === C.navy ? C.blue : INK[this.k][2]); }
      for (const [a, b] of SHAPES[this.k][this.r]) if (this.y + b > 1) this.cell(f, this.x + a, this.y + b, this.k);
    }
    f.oy = 0;
    const L = (s, v, y) => { f.text(s, 10, y, C.grey); f.text(v, 10, y + 12, C.white); };
    L('Score', this.score, 16); L('Level', this.level, 52); L('Lines', this.lines, 88); if (bestOf(this)) L('Best', bestOf(this), 124);
    f.text('Next', 236, 16, C.grey);
    this.next.forEach((k, n) => { const s = n ? 7 : 11, y = [32, 72, 100][n]; for (const [a, b] of SHAPES[k][0]) { const [m, h, l] = INK[k]; f.slab(236 + a * s, y + (b - (k === 0 ? 1 : 0)) * s, s - 1, s - 1, n ? l : m, n ? m : h, l); } });
  }
}
