import { C, rnd, irnd, clamp, W, H, bestOf } from './fb.js';
const wrap = (v, m) => (v % m + m) % m, near = (d, m) => { d = wrap(d, m); return d > m / 2 ? d - m : d; };
const rock = (x, y, z, v = rnd(14, 34)) => { const a = rnd(6.28), n = irnd(9, 13), r = [0, 7, 14, 25][z]; return { x, y, z, r, vx: Math.cos(a) * v * (1.7 - z * .22), vy: Math.sin(a) * v * (1.7 - z * .22), a: 0, va: rnd(-.9, .9), p: Array.from({ length: n }, (_, i) => [i / n * 6.283 + rnd(-.14, .14), r * rnd(.68, 1.12)]) }; };
export class Asteroids {
  constructor(env) { this.s = env.s; this.score = 0; this.lives = 3; this.wave = 0; this.over = false; this.t = 0; this.bul = []; this.bits = []; this.rocks = []; this.ship = null; this.wait = 0; this.stars = Array.from({ length: 46 }, () => [irnd(0, W), irnd(0, H)]); this.ufoWait = rnd(16, 28); this.extra = 5000; this.spawn(); this.next(); }
  spawn() { this.ship = { x: 160, y: 120, vx: 0, vy: 0, a: -1.57 }; this.safe = 2.2; }
  next() { this.wave++; for (let n = 0; n < Math.min(9, 3 + this.wave); n++) { let x, y; do { x = rnd(W); y = rnd(H); } while (Math.hypot(near(x - (this.ship?.x ?? 160), W), near(y - (this.ship?.y ?? 120), H)) < 75); this.rocks.push(rock(x, y, 3, rnd(12, 24) + this.wave * 2.5)); } }
  burst(x, y, n, v, c) { for (let k = 0; k < n; k++) { const a = rnd(6.28), q = rnd(.3, 1) * v; this.bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: rnd(.3, 1), l: rnd(1, 5), a, c }); } }
  smash(r) { this.rocks.splice(this.rocks.indexOf(r), 1); this.burst(r.x, r.y, 6 + r.z * 4, 70, C.light); if (r.z > 1) for (let n = 0; n < 2; n++) this.rocks.push(rock(r.x, r.y, r.z - 1, rnd(20, 40) + this.wave * 2.5)); this.s('rock', r.z); }
  die() { const q = this.ship; this.burst(q.x, q.y, 26, 90, C.white); this.ship = null; this.lives--; this.wait = 1.6; this.s('die'); }
  step(i, dt) {
    this.t += dt; const mv = o => { o.x = wrap(o.x + o.vx * dt, W); o.y = wrap(o.y + o.vy * dt, H); }; this.rocks.forEach(r => { mv(r); r.a += r.va * dt; }); this.bits.forEach(b => { b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt; }); this.bits = this.bits.filter(b => b.t > 0); this.bul.forEach(b => { mv(b); b.t -= dt; });
    const q = this.ship; this.burn = false;
    if (q) {
      this.safe -= dt; if (i.held.l) q.a -= 4.3 * dt; if (i.held.r) q.a += 4.3 * dt; if (i.held.u) { q.vx += Math.cos(q.a) * 150 * dt; q.vy += Math.sin(q.a) * 150 * dt; this.burn = true; if ((this.t * 14 | 0) !== ((this.t - dt) * 14 | 0)) this.s('thrust'); } const v = Math.hypot(q.vx, q.vy), k = Math.exp(-.35 * dt) * (v > 210 ? 210 / v : 1); q.vx *= k; q.vy *= k; mv(q);
      if (i.hit.a && this.bul.filter(b => !b.foe).length < 5) { this.bul.push({ x: q.x + Math.cos(q.a) * 9, y: q.y + Math.sin(q.a) * 9, vx: Math.cos(q.a) * 260 + q.vx * .5, vy: Math.sin(q.a) * 260 + q.vy * .5, t: .85 }); this.s('fire'); }
      if (i.hit.d || i.hit.b) { this.burst(q.x, q.y, 8, 40, C.grey); q.x = rnd(20, 300); q.y = rnd(20, 220); q.vx = q.vy = 0; this.safe = Math.max(this.safe, .35); this.s('jump'); }
      if (this.safe < 0) { for (const r of this.rocks) if (Math.hypot(near(r.x - q.x, W), near(r.y - q.y, H)) < r.r * .92 + 4) { this.die(); this.smash(r); break; } }
    } else if ((this.wait -= dt) < 0) { if (this.lives <= 0) { this.over = true; return; } if (this.rocks.every(r => Math.hypot(near(r.x - 160, W), near(r.y - 120, H)) > r.r + 34)) this.spawn(); }
    for (const b of this.bul) { if (!b.foe) { const r = this.rocks.find(r => Math.hypot(near(r.x - b.x, W), near(r.y - b.y, H)) < r.r); if (r) { b.t = 0; this.score += [0, 100, 50, 20][r.z]; this.smash(r); } const u = this.ufo; if (u && Math.abs(near(u.x - b.x, W)) < 13 && Math.abs(near(u.y - b.y, H)) < 7) { b.t = 0; this.score += 250; this.burst(u.x, u.y, 22, 80, C.white); this.ufo = null; this.s('ufoHit'); } } else if (this.ship && this.safe < 0 && Math.hypot(near(this.ship.x - b.x, W), near(this.ship.y - b.y, H)) < 7) { b.t = 0; this.die(); } } this.bul = this.bul.filter(b => b.t > 0);
    if (this.score >= this.extra) { this.lives++; this.extra += 5000; this.s('extra'); }
    const u = this.ufo; if (u) { u.x += u.vx * dt; u.y = wrap(u.y + Math.sin(this.t * 1.3) * 26 * dt, H); if ((u.w -= dt) < 0 && this.ship) { u.w = Math.max(.8, 1.8 - this.wave * .1); const a = Math.atan2(near(this.ship.y - u.y, H), near(this.ship.x - u.x, W)) + rnd(-.35, .35); this.bul.push({ x: u.x, y: u.y, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, t: 1.3, foe: 1 }); this.s('ufoFire'); } if (u.x < -20 || u.x > 340) this.ufo = null; } else if ((this.ufoWait -= dt) < 0) { const d = Math.random() < .5 ? 1 : -1; this.ufo = { x: d > 0 ? -16 : 336, y: rnd(30, 210), vx: d * 52, w: 1 }; this.ufoWait = rnd(16, 30); }
    if (!this.rocks.length && !this.ufo) { this.clear = (this.clear || 0) + dt; if (this.clear > 1.2) { this.clear = 0; this.next(); } }
  }
  ai(i, dt) {
    const q = this.ship; if (!q) return; this.gun = (this.gun || 0) - dt; let best = null, bs = 1e9, danger = null, dt0 = 1.3; const list = [...this.rocks]; if (this.ufo) list.push({ ...this.ufo, vy: 0, r: 9 });
    for (const r of list) { const dx = near(r.x - q.x, W), dy = near(r.y - q.y, H), rvx = r.vx - q.vx, rvy = r.vy - q.vy, d = Math.hypot(dx, dy), v2 = rvx * rvx + rvy * rvy, tc = clamp(-(dx * rvx + dy * rvy) / (v2 || 1), 0, 2), miss = Math.hypot(dx + rvx * tc, dy + rvy * tc); if (miss < r.r + 11 && tc < dt0) { dt0 = tc; danger = { r, dx, dy, d }; } const t = d / 270, X = dx + (r.vx - q.vx * .5) * t, Y = dy + (r.vy - q.vy * .5) * t, a = Math.atan2(Y, X), da = near(a - q.a, 6.28318), sc = Math.abs(da) * 70 + d * .7 + (miss < r.r + 11 ? -120 : 0); if (sc < bs) { bs = sc; best = { da, d, r }; } }
    if (danger && dt0 < .55 && danger.d < danger.r.r + 42) { const away = Math.atan2(-danger.dy, -danger.dx), da = near(away - q.a, 6.28318); if (Math.abs(da) < 1.1) i.held.u = 1; if (dt0 < .16 && this.safe < 0 && Math.random() < .1) i.hit.d = 1; }
    if (best) { if (best.da < -.05) i.held.l = 1; else if (best.da > .05) i.held.r = 1; if (Math.abs(best.da) < Math.max(.07, best.r.r / best.d * .8) && this.gun < 0 && best.d < 215) { i.hit.a = 1; this.gun = .17; } }
  }
  draw(f) {
    f.clear(C.black); this.stars.forEach(([x, y], n) => f.px(x, y, n % 4 ? C.dim : C.grey)); const out = (o, r, fn) => { for (const dx of o.x < r ? [0, W] : o.x > W - r ? [0, -W] : [0]) for (const dy of o.y < r ? [0, H] : o.y > H - r ? [0, -H] : [0]) fn(o.x + dx, o.y + dy); };
    for (const r of this.rocks) out(r, r.r * 1.2, (x, y) => f.poly(r.p.map(([a, d]) => [x + Math.cos(a + r.a) * d, y + Math.sin(a + r.a) * d]), C.light));
    const q = this.ship; if (q && (this.safe < 0 || (this.t * 10 | 0) & 1)) out(q, 12, (x, y) => { const p = (a, d) => [x + Math.cos(q.a + a) * d, y + Math.sin(q.a + a) * d]; f.poly([p(0, 10), p(2.45, 9), p(3.14, 4), p(-2.45, 9)], C.hot); if (this.burn && (this.t * 30 | 0) & 1) f.poly([p(2.8, 6), p(3.14, 15), p(-2.8, 6)], C.light, false); });
    this.bits.forEach(b => f.line(b.x, b.y, b.x + Math.cos(b.a) * b.l, b.y + Math.sin(b.a) * b.l, b.t > .4 ? b.c : C.grey)); this.bul.forEach(b => f.rect(b.x - 1, b.y - 1, 2, 2, C.hot));
    const u = this.ufo; if (u) { f.poly([[u.x - 13, u.y + 1], [u.x - 6, u.y - 3], [u.x + 6, u.y - 3], [u.x + 13, u.y + 1], [u.x + 6, u.y + 6], [u.x - 6, u.y + 6]], C.white); f.poly([[u.x - 5, u.y - 3], [u.x - 3, u.y - 8], [u.x + 3, u.y - 8], [u.x + 5, u.y - 3]], C.white, false); f.line(u.x - 13, u.y + 1, u.x + 13, u.y + 1, C.light); }
    f.text(this.score, 8, 8, C.white, 1); if (bestOf(this)) f.end('Best ' + bestOf(this), W - 8, 8, C.grey); for (let n = 0; n < this.lives; n++) f.poly([[13 + n * 11, 22], [9 + n * 11, 32], [13 + n * 11, 30], [17 + n * 11, 32]], C.light);
  }
}
