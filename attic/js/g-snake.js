import { C, irnd, hud } from './fb.js';
const N = 13, GW = 24, GH = 16, X0 = 4, Y0 = 22, D = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] };
export class Snake {
  constructor(env) { this.s = env.s; this.score = 0; this.over = false; this.t = 0; this.b = [[7, 8], [6, 8], [5, 8], [4, 8]]; this.dir = 'r'; this.q = []; this.k = 0; this.grow = 0; this.eaten = 0; this.gulp = []; this.sp = 0; this.place(); }
  place() { do this.food = [irnd(0, GW), irnd(0, GH)]; while (this.b.some(c => c[0] === this.food[0] && c[1] === this.food[1])); this.ft = 0; }
  get rate() { return Math.min(16, 6.5 + this.eaten * .28); }
  step(i, dt) {
    this.t += dt; this.ft += dt; for (const k of 'lrud') if (i.hit[k] && this.q.length < 3) { const l = this.q.length ? this.q[this.q.length - 1] : this.dir; if (D[k][0] !== -D[l][0] || D[k][1] !== -D[l][1]) if (k !== l) this.q.push(k); }
    this.k += dt * this.rate; if (this.k < 1) return; this.k -= 1; if (this.q.length) this.dir = this.q.shift();
    const h = [this.b[0][0] + D[this.dir][0], this.b[0][1] + D[this.dir][1]], body = this.grow ? this.b : this.b.slice(0, -1);
    if (h[0] < 0 || h[1] < 0 || h[0] >= GW || h[1] >= GH || body.some(c => c[0] === h[0] && c[1] === h[1])) { this.over = true; this.s('over'); return; }
    this.b.unshift(h); if (this.grow) { this.grow--; this.tail = null; } else this.tail = this.b.pop(); this.gulp = this.gulp.map(g => g + 1).filter(g => g < this.b.length);
    if (h[0] === this.food[0] && h[1] === this.food[1]) { this.eaten++; this.score += 10 + this.eaten; this.grow += 2; this.gulp.unshift(0); this.s('eat', Math.min(60, this.eaten)); if (this.b.length > GW * GH - 4) { this.over = true; return; } this.place(); }
  }
  path(from, to, wall) { // shortest way, as the first turn to take
    const seen = new Map([[from[1] * GW + from[0], null]]), q = [from]; while (q.length) { const c = q.shift(); if (c[0] === to[0] && c[1] === to[1]) { let k = c[1] * GW + c[0], first = null, n = 0; while (seen.get(k)) { first = seen.get(k)[1]; k = seen.get(k)[0]; n++; } return { first, n }; } for (const k in D) { const x = c[0] + D[k][0], y = c[1] + D[k][1], id = y * GW + x; if (x < 0 || y < 0 || x >= GW || y >= GH || seen.has(id) || wall.has(id)) continue; seen.set(id, [c[1] * GW + c[0], k]); q.push([x, y]); } } return null;
  }
  ai(i) {
    if (this.q.length || this.done === this.b[0]) return; this.done = this.b[0]; const id = c => c[1] * GW + c[0], wall = new Set(this.b.slice(0, -1).map(id)), h = this.b[0], tail = this.b[this.b.length - 1];
    let go = null; const p = this.path(h, this.food, wall);
    if (p && p.first) { const n = [h[0] + D[p.first][0], h[1] + D[p.first][1]], w = new Set(this.b.slice(0, this.grow ? undefined : -2).map(id)); w.delete(id(tail)); if (this.b.length < 14 || this.path(n, tail, w)) go = p.first; }
    if (!go) { let far = -1; for (const k in D) { const n = [h[0] + D[k][0], h[1] + D[k][1]]; if (n[0] < 0 || n[1] < 0 || n[0] >= GW || n[1] >= GH || wall.has(id(n))) continue; const w = new Set(wall); w.delete(id(tail)); const q = this.path(n, tail, w), v = q ? q.n : 0; if (v > far) { far = v; go = k; } } }
    if (go && go !== this.dir) i.hit[go] = 1;
  }
  draw(f) {
    f.clear(0); f.box(X0 - 3, Y0 - 3, GW * N + 6, GH * N + 6, C.grey); for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if ((x + y) & 1) f.rect(X0 + x * N, Y0 + y * N, N, N, C.ink);
    const P = (c) => [X0 + c[0] * N + 6, Y0 + c[1] * N + 6], [fx, fy] = P(this.food), pop = Math.min(1, this.ft * 6), beat = Math.sin(this.t * 7) * .6;
    f.disc(fx, fy + 1, (4 + beat) * pop, C.white); f.rect(fx, fy - 6, 1, 3, C.light); f.rect(fx + 1, fy - 6, 2, 1, C.light); f.rect(fx - 2, fy - 1, 1, 2, 0);
    // the body slides between squares: head runs ahead, tail catches up
    const k = this.over ? 0 : this.k, n = this.b.length, pts = this.b.map(P), d = D[this.dir], h = pts[0];
    const head = [h[0] - d[0] * N * (1 - k) * (this.over ? 0 : 1), h[1] - d[1] * N * (1 - k) * (this.over ? 0 : 1)]; if (this.tail) { const a = P(this.tail), b = pts[n - 1]; pts.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } pts[0] = head;
    for (let j = pts.length - 1; j >= 0; j--) { const a = pts[j], b = pts[j - 1] || a, w = j > pts.length - 4 ? 3 : 4, g = this.gulp.includes(j) ? 1.5 : 0, c = j % 4 < 2 ? C.light : C.sand, x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]); f.round(x0 - w - g, y0 - w - g, Math.abs(a[0] - b[0]) + w * 2 + 1 + g * 2, Math.abs(a[1] - b[1]) + w * 2 + 1 + g * 2, this.over && (this.t * 8 | 0) & 1 ? C.grey : c, 3); }
    f.disc(head[0], head[1], 5, C.white); const e = [d[1], d[0]]; for (const s of [-2, 2]) f.rect(head[0] + d[0] * 2 + e[0] * s - .5, head[1] + d[1] * 2 + e[1] * s - .5, 2, 2, 0); if ((this.t * 3 | 0) % 4 === 0) { f.line(head[0] + d[0] * 6, head[1] + d[1] * 6, head[0] + d[0] * 9, head[1] + d[1] * 9, C.light); }
    hud(f, this, C.light, 6);
  }
}
