import { C, irnd, pick, ease, hud, W } from './fb.js';
const T = 48, GAP = 4, X0 = 58, Y0 = 26, at = (x, o) => o + GAP + x * (T + GAP);
const INK = { 2: [C.dim, C.light], 4: [C.navy, C.sky], 8: [C.sea, C.white], 16: [C.teal, C.night], 32: [C.green, C.night], 64: [C.lime, C.night], 128: [C.yellow, C.bark], 256: [C.orange, C.hot], 512: [C.red, C.hot], 1024: [C.pink, C.hot], 2048: [C.white, C.wine], 4096: [C.purple, C.hot] };
const line = a => { const t = a.filter(Boolean), o = []; let s = 0; for (let i = 0; i < t.length; i++) if (t[i] === t[i + 1]) { o.push(t[i] * 2); s += t[i] * 2; i++; } else o.push(t[i]); while (o.length < 4) o.push(0); return [o, s]; };
const idx = (d, l, p) => d === 'l' ? l * 4 + p : d === 'r' ? l * 4 + 3 - p : d === 'u' ? p * 4 + l : (3 - p) * 4 + l;
const push = (g, d) => { const o = Array(16); let s = 0, m = false; for (let l = 0; l < 4; l++) { const [r, v] = line([0, 1, 2, 3].map(p => g[idx(d, l, p)])); s += v; r.forEach((c, p) => { const i = idx(d, l, p); o[i] = c; if (c !== g[i]) m = true; }); } return [o, s, m]; };
const SNAKE = [15, 14, 13, 12, 8, 9, 10, 11, 7, 6, 5, 4, 0, 1, 2, 3];
export class Two {
  constructor(env) { this.s = env.s; this.score = 0; this.over = false; this.t = 0; this.tiles = []; this.anim = 1; this.gain = null; this.think = .4; this.add(); this.add(); }
  get g() { const g = Array(16).fill(0); this.tiles.forEach(t => { if (!t.gone) g[t.y * 4 + t.x] = t.v; }); return g; }
  add() { const g = this.g, e = g.map((v, i) => v ? -1 : i).filter(i => i >= 0); if (!e.length) return; const i = pick(e); this.tiles.push({ x: i % 4, y: i >> 2, fx: i % 4, fy: i >> 2, v: Math.random() < .9 ? 2 : 4, born: 0 }); }
  go(d) {
    this.tiles = this.tiles.filter(t => !t.gone); this.tiles.forEach(t => { t.fx = t.x; t.fy = t.y; }); let moved = false, sum = 0; const map = {}; this.tiles.forEach(t => map[t.y * 4 + t.x] = t);
    for (let l = 0; l < 4; l++) { let slot = 0, last = null; for (let p = 0; p < 4; p++) { const t = map[idx(d, l, p)]; if (!t) continue; let to; if (last && last.v === t.v && !last.up) { to = idx(d, l, slot - 1); last.up = true; t.gone = true; t.eats = last; sum += t.v * 2; } else { to = idx(d, l, slot++); last = t; } const x = to % 4, y = to >> 2; if (x !== t.x || y !== t.y) moved = true; t.x = x; t.y = y; } }
    this.tiles.forEach(t => { if (t.up) { t.v *= 2; t.pop = 0; t.up = false; } });
    if (!moved) { this.nudge = 1; this.nd = d; return false; } this.score += sum; if (sum) { this.gain = { v: sum, t: 0 }; this.s('merge', sum); } else this.s('slide'); this.anim = 0; this.add(); return true;
  }
  step(i, dt) {
    this.t += dt; this.anim = Math.min(1, this.anim + dt / .14); this.nudge = Math.max(0, (this.nudge || 0) - dt * 7); this.tiles.forEach(t => { if (this.anim >= 1) { t.born = Math.min(1, t.born + dt / .16); if (t.pop < 1) t.pop += dt / .2; } }); if (this.gain && (this.gain.t += dt) > .8) this.gain = null;
    for (const k of 'lrud') if (i.hit[k]) { this.go(k); break; }
    const g = this.g; if (this.anim >= 1 && g.every(Boolean) && !['l', 'r', 'u', 'd'].some(d => push(g, d)[2])) { this.over = true; this.s('over'); }
  }
  val(g) { let v = 0, e = 0; for (let i = 0; i < 16; i++) { v += g[SNAKE[i]] * .5 ** i; if (!g[i]) e++; } let r = 0; for (let i = 0; i < 16; i++) { if (i % 4 < 3 && g[i] && g[i] === g[i + 1]) r++; if (i < 12 && g[i] && g[i] === g[i + 4]) r++; } const m = Math.max(...g); return v * 2 + (e * .09 + r * .05) * m; }
  look(g, n) { let best = -1e9, dir = null; for (const d of ['d', 'r', 'l', 'u']) { const [o, s, m] = push(g, d); if (!m) continue; let v = s * .5; if (!n) v += this.val(o); else { const e = []; o.forEach((c, i) => c || e.push(i)); const few = e.length > 5 ? e.filter((_, i) => i % (e.length > 9 ? 3 : 2) === 0) : e; let a = 0; for (const i of few) { o[i] = 2; a += this.look(o, n - 1)[0]; o[i] = 0; } v += a / few.length; } if (v > best) { best = v; dir = d; } } return dir ? [best, dir] : [-this.maxv(g) * 2, null]; }
  maxv(g) { return Math.max(...g); }
  ai(i, dt) { if ((this.think -= dt) > 0) return; this.think = .26; const d = this.look(this.g, 1)[1]; if (d) i.hit[d] = 1; }
  draw(f) {
    f.clear(C.night); hud(f, this, C.light, 8); const nd = this.nudge ? Math.sin(this.nudge * 3.14) * 3 : 0, nx = this.nd === 'l' ? -nd : this.nd === 'r' ? nd : 0, ny = this.nd === 'u' ? -nd : this.nd === 'd' ? nd : 0;
    f.round(X0, Y0, 212, 212, C.ink, 5); for (let i = 0; i < 16; i++) f.round(at(i % 4, X0), at(i >> 2, Y0), T, T, C.road, 4);
    const k = ease(this.anim), list = [...this.tiles].sort((a, b) => !!b.gone - !!a.gone);
    for (const t of list) { if (t.gone && this.anim >= 1) continue; const v = t.pop === 0 && this.anim < 1 ? t.v / 2 : t.v, x = at(t.fx + (t.x - t.fx) * k, X0) + nx, y = at(t.fy + (t.y - t.fy) * k, Y0) + ny; let s = T * (t.born < 1 ? ease(t.born) : 1); if (t.pop < 1) s += Math.sin(t.pop * 3.14) * 7; if (s < 4) continue; const [bg, fg] = INK[v] || INK[4096], o = (T - s) / 2; f.round(x + o, y + o, s, s, bg, 5); if (s > 40) f.rect(x + o + 4, y + o + 1, s - 8, 1, fg === C.night ? C.hot : C.grey); if (s > 34) { const n = String(v).length, z = n < 3 ? 3 : n < 5 ? 2 : 1; f.fig(v, x + T / 2 - (n * 6 - 1) * z / 2, y + T / 2 - 3.5 * z, fg, z); } }
    if (this.gain) f.mid('+' + this.gain.v, 28, 60 - ease(this.gain.t / .8) * 16, this.gain.t > .55 ? C.grey : C.yellow);
  }
}
