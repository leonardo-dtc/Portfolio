import { C, BAYER, W, rnd, irnd, pick, clamp, shuffle } from './fb.js';
const RAMP = [C.black, C.ink, C.dim, C.grey, C.light, C.white, C.hot, C.hot], TAU = 6.28318;
const FOV = .72, VH = 240;
export class Maze {
  constructor(env) { this.s = env.s; this.score = 0; this.level = 0; this.over = false; this.t = 0; this.z = new Float32Array(W); this.fuel = 0; this.bob = 0; this.next(); }
  next() {
    this.level++; const n = Math.min(13, 4 + this.level); this.n = n * 2 + 1; const N = this.n, g = this.g = new Uint8Array(N * N).fill(1), id = (x, y) => y * N + x, st = [[1, 1]]; g[id(1, 1)] = 0;
    while (st.length) { const [x, y] = st[st.length - 1], o = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([a, b]) => x + a > 0 && y + b > 0 && x + a < N && y + b < N && g[id(x + a, y + b)]); if (!o.length) { st.pop(); continue; } const [a, b] = pick(o); g[id(x + a / 2, y + b / 2)] = 0; g[id(x + a, y + b)] = 0; st.push([x + a, y + b]); }
    for (let k = 0; k < n * 1.2; k++) { const x = irnd(1, N - 1), y = irnd(1, N - 1); if ((x + y) & 1) g[id(x, y)] = 0; }
    const d = this.flood(1, 1); let far = 0, at = [1, 1]; for (let y = 1; y < N; y += 2) for (let x = 1; x < N; x += 2) if (d[id(x, y)] > far && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[id(x + a, y + b)] === 1)) { far = d[id(x, y)]; at = [x, y]; }
    const w = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => g[id(at[0] + a, at[1] + b)] === 1)[0]; g[id(at[0] + w[0], at[1] + w[1])] = 2; this.exit = at; this.door = w; this.way = this.flood(at[0], at[1]);
    this.x = 1.5; this.y = 1.5; this.a = g[id(2, 1)] ? 1.571 : 0; this.seen = new Uint8Array(N * N); this.bat = []; const free = shuffle([...Array(N * N).keys()].filter(i => !g[i] && i !== id(1, 1) && d[i] > 4 && i !== id(...at))); for (let k = 0; k < 1 + (n >> 1) && k < free.length; k++) this.bat.push({ x: free[k] % N + .5, y: (free[k] / N | 0) + .5 });
    this.fuel = this.full = 34 + far * 1.15 - Math.min(16, this.level * 1.6); this.fade = this.level > 1 ? 1 : 0; this.won = 0;
  }
  flood(x, y) { const N = this.n, d = new Int16Array(N * N).fill(-1), q = [y * N + x]; d[q[0]] = 0; while (q.length) { const i = q.shift(); for (const k of [1, -1, N, -N]) if (!this.g[i + k] && d[i + k] < 0) { d[i + k] = d[i] + 1; q.push(i + k); } } return d; }
  solid(x, y) { return this.g[(y | 0) * this.n + (x | 0)] > 0; }
  step(i, dt) {
    this.t += dt; this.fade = Math.max(0, this.fade - dt * 1.6); if (this.won) { if ((this.won += dt) > 1) this.next(); return; }
    if (i.held.l) this.a -= 2.5 * dt; if (i.held.r) this.a += 2.5 * dt; const v = (i.held.u ? 2.3 : 0) - (i.held.d ? 1.5 : 0), dx = Math.cos(this.a) * v * dt, dy = Math.sin(this.a) * v * dt, r = .22;
    if (v) { const o = this.bob; this.bob += dt * 7; if (Math.sin(o) < 0 && Math.sin(this.bob) >= 0) this.s('step'); }
    if (!this.solid(this.x + dx + Math.sign(dx) * r, this.y - r) && !this.solid(this.x + dx + Math.sign(dx) * r, this.y + r)) this.x += dx; if (!this.solid(this.x - r, this.y + dy + Math.sign(dy) * r) && !this.solid(this.x + r, this.y + dy + Math.sign(dy) * r)) this.y += dy;
    for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const q = ((this.y | 0) + b) * this.n + (this.x | 0) + a; if (q >= 0) this.seen[q] = 1; }
    this.bat = this.bat.filter(b => { if (Math.hypot(b.x - this.x, b.y - this.y) > .42) return true; this.fuel = Math.min(this.full + 10, this.fuel + 14); this.score += 25; this.s('battery'); return false; });
    if ((this.fuel -= dt) <= 0) { this.over = true; this.why = 'The torch went out'; this.s('out'); } if (this.fuel < 8 && (this.fuel * 1 | 0) !== ((this.fuel + dt) * 1 | 0)) this.s('low');
    const ex = this.exit[0] + .5 + this.door[0] * .5, ey = this.exit[1] + .5 + this.door[1] * .5; if (Math.hypot(ex - this.x, ey - this.y) < .5) { this.won = .01; this.score += 100 * this.level + (this.fuel | 0); this.s('door'); }
  }
  ai(i) {
    if (this.won) return; const N = this.n, cx = this.x | 0, cy = this.y | 0, d = this.way; let tx, ty; if (cx === this.exit[0] && cy === this.exit[1]) { tx = cx + .5 + this.door[0]; ty = cy + .5 + this.door[1]; } else { let b = 1e9; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = d[(cy + c) * N + cx + a]; if (v >= 0 && v < b) { b = v; tx = cx + a + .5; ty = cy + c + .5; } } const ox = this.x - cx - .5, oy = this.y - cy - .5; if (tx !== cx + .5 && Math.abs(oy) > .2) { tx = cx + .5 + (tx - cx - .5) * .35; } if (ty !== cy + .5 && Math.abs(ox) > .2) { ty = cy + .5 + (ty - cy - .5) * .35; } }
    let da = ((Math.atan2(ty - this.y, tx - this.x) - this.a) % TAU + TAU) % TAU; if (da > Math.PI) da -= TAU; if (da < -.06) i.held.l = 1; else if (da > .06) i.held.r = 1; if (Math.abs(da) < .5) i.held.u = 1;
  }
  draw(f) {
    const N = this.n, g = this.g, d = f.d, ca = Math.cos(this.a), sa = Math.sin(this.a), mid = 120 + Math.sin(this.bob) * 2.5, low = clamp(this.fuel / 12, .12, 1), lamp = low * (1 + Math.sin(this.t * 11) * .025 + (this.fuel < 8 && Math.random() < .12 ? -.35 : 0)) * (1 - this.fade) * (this.won && this.demo ? Math.max(0, 1 - this.won * 1.2) : 1) + (this.won && !this.demo ? this.won * 1.6 : 0), px = this.x, py = this.y;
    // floor and ceiling, row by row
    for (let y = 0; y < VH; y++) { const k = y - mid, dist = .5 * 210 / Math.max(1, Math.abs(k)), l = lamp * 4.6 / (1 + dist * dist * .62) * (k > 0 ? .55 : .3), lx = ca + sa * FOV, ly = sa - ca * FOV; let wx = px + lx * dist, wy = py + ly * dist; const sx = -sa * FOV * 2 * dist / W, sy = ca * FOV * 2 * dist / W; for (let x = 0; x < W; x++) { const a = k > 0 ? ((Math.floor(wx * 2) + Math.floor(wy * 2)) & 1 ? .7 : 1.15) : .8, v = l * a, i = v | 0; d[y * W + x] = RAMP[Math.min(7, (v - i) * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? i + 1 : i)]; wx += sx; wy += sy; } }
    for (let x = 0; x < W; x++) {
      const c = (x / W * 2 - 1) * FOV, rx = ca - sa * c, ry = sa + ca * c; let mx = px | 0, my = py | 0, side = 0, hit = 0; const ax = Math.abs(1 / rx), ay = Math.abs(1 / ry), sx = rx < 0 ? -1 : 1, sy = ry < 0 ? -1 : 1; let tx = (rx < 0 ? px - mx : mx + 1 - px) * ax, ty = (ry < 0 ? py - my : my + 1 - py) * ay, n = 0; while (!hit && n++ < 64) { if (tx < ty) { tx += ax; mx += sx; side = 0; } else { ty += ay; my += sy; side = 1; } hit = g[my * N + mx]; }
      const t = Math.max(.05, side ? ty - ay : tx - ax); this.z[x] = t; let u = side ? px + rx * t : py + ry * t; u -= Math.floor(u); const h = 210 / t, y0 = mid - h / 2, a = Math.max(0, Math.ceil(y0)), b = Math.min(VH, Math.ceil(y0 + h)), l = lamp * 5.4 / (1 + t * t * .42) * (side ? .78 : 1) * (t < 1 ? .42 + .58 * t : 1); // a wall at your nose goes dark, not white
      const glow = Math.min(1, .3 + t * .4) * (this.demo && this.won ? Math.max(0, 1 - this.won * 1.2) : 1); // the lit door, seen from the doorstep, must not flood the shelf
      for (let y = a; y < b; y++) {
        const v = (y - y0) / h; let q; if (hit === 2) { const e = Math.abs(u - .5) * 2, arch = v > .16 + Math.max(0, e - .1) ** 2 * .22 && e < .62; q = arch ? (3.4 + Math.sin(v * 22 - this.t * 6) * 1.6 + (1 - e) * 1.6) * glow : l * .5; } else { const r = v * 7, br = r | 0, bu = u * 3 + (br & 1) * .5, m = r - br < .13 || bu - Math.floor(bu) < .045; const e = ((Math.floor(bu) * 7 + br * 13 + mx * 5 + my * 3) & 7) / 7; q = m ? l * .28 : l * (.7 + e * .38); }
        const i = q | 0; d[y * W + x] = RAMP[Math.min(7, (q - i) * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? i + 1 : i)];
      }
    }
    // batteries float at waist height
    [...this.bat].map(b => { const dx = b.x - px, dy = b.y - py; return [dx * ca + dy * sa, -dx * sa + dy * ca]; }).filter(b => b[0] > .25).sort((a, b) => b[0] - a[0]).forEach(([z, s]) => { const X = W / 2 + s / z / FOV * W / 2, q = 210 / z, w = q * .09, h = q * .2, y = mid + q * (.16 + Math.sin(this.t * 3) * .03); const c = z < 5 ? C.white : C.grey; for (let x = Math.max(0, X - w | 0); x < Math.min(W, X + w); x++) if (this.z[x] > z) { const e = Math.abs(x - X) / w; f.rect(x, y - h / 2, 1, h, e > .82 ? C.grey : c); if (e < .45) f.rect(x, y - h * .62, 1, h * .13, c); if (e > .2 && e < .8) f.rect(x, y - h * .1, 1, h * .12, C.black); } });
    const s = N > 21 ? 2 : 3, X = 312 - N * s, Y = 8; f.rect(X - 3, Y - 3, N * s + 6, N * s + 6, C.black); f.box(X - 3, Y - 3, N * s + 6, N * s + 6, C.dim); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (this.seen[y * N + x]) { const v = g[y * N + x]; f.rect(X + x * s, Y + y * s, s, s, v === 2 ? C.hot : v ? C.grey : C.ink); } f.rect(X + px * s - 1, Y + py * s - 1, 3, 3, C.hot); f.line(X + px * s, Y + py * s, X + (px + ca * 1.8) * s, Y + (py + sa * 1.8) * s, C.white);
    f.rect(0, 224, W, 16, C.black); f.text('Score ' + this.score, 8, 229, C.light); f.text('Maze ' + this.level, 124, 229, C.grey); f.text('Torch', 200, 229, C.grey); f.box(246, 228, 66, 9, C.grey); f.rect(248, 230, 62 * clamp(this.fuel / this.full, 0, 1), 5, this.fuel < 8 && (this.t * 6 | 0) & 1 ? C.grey : C.white);
    
  }
}
