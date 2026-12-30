import { C, rnd, clamp } from './fb.js';
const PH = 38, WIN = 7;
export class Pong {
  constructor(env) { this.s = env.s; this.score = 0; this.over = false; this.t = 0; this.a = this.b = 120; this.pa = this.pb = 0; this.round = 1; this.trail = []; this.err = 0; this.ea = 0; this.flash = 0; this.auto = env.demo; this.serve(Math.random() < .5 ? 1 : -1); }
  serve(d) { const a = rnd(-.5, .5); this.ball = { x: 160, y: rnd(60, 180), vx: Math.cos(a) * d, vy: Math.sin(a) }; this.sp = 165 + this.round * 14; this.wait = .9; }
  step(i, dt) {
    this.t += dt; this.flash = Math.max(0, this.flash - dt * 3); const oa = this.a; if (i.p.moved) this.to = i.p.y; if (i.held.u || i.held.d) this.to = null; if (this.to != null) this.a += clamp(this.to - this.a, -460 * dt, 460 * dt); if (i.held.u) this.a -= 230 * dt; if (i.held.d) this.a += 230 * dt; this.a = clamp(this.a, PH / 2 + 8, 232 - PH / 2); this.va = (this.a - oa) / dt;
    const b = this.ball, ob = this.b, lim = (88 + this.round * 17) * dt, ty = b.vx > 0 && b.x > 110 ? this.meet(306) + this.err * PH : 120; this.b = clamp(this.b + clamp(ty - this.b, -lim, lim), PH / 2 + 8, 232 - PH / 2); this.vb = (this.b - ob) / dt;
    if ((this.wait -= dt) > 0) return; const n = 3;
    for (let k = 0; k < n; k++) {
      b.x += b.vx * this.sp * dt / n; b.y += b.vy * this.sp * dt / n; if (b.y < 11) { b.y = 11; b.vy = Math.abs(b.vy); this.s('wall'); } if (b.y > 229) { b.y = 229; b.vy = -Math.abs(b.vy); this.s('wall'); }
      const hit = (y, d, v) => { const q = clamp((b.y - y) / (PH / 2), -1, 1), a = q * .95 + clamp(v / 1500, -.15, .15); b.vx = Math.cos(a) * d; b.vy = Math.sin(a); this.sp = Math.min(420, this.sp + 13); this.s('paddle'); };
      if (b.vx < 0 && b.x < 19 && b.x > 10 && Math.abs(b.y - this.a) < PH / 2 + 4) { b.x = 19; hit(this.a, 1, this.va); this.err = rnd(-.62, .62) * (1 + .05 * this.round) * (this.sp > 300 ? 1.25 : 1); } if (b.vx > 0 && b.x > 301 && b.x < 310 && Math.abs(b.y - this.b) < PH / 2 + 4) { b.x = 301; hit(this.b, -1, this.vb); this.ea = rnd(-.56, .56); }
    }
    if (b.x < -8) { this.pb++; this.flash = 1; this.s('miss'); if (this.pb >= WIN) this.over = true; else this.serve(1); }
    if (b.x > 328) { this.pa++; this.score++; this.flash = 1; this.s('point'); if (this.pa >= WIN) { this.round++; this.score += 5; this.pa = this.pb = 0; this.s('win'); } this.serve(-1); }
  }
  meet(x) { const b = this.ball; let y = b.y + b.vy / b.vx * (x - b.x); const r = 218; y = ((y - 11) % (2 * r) + 2 * r) % (2 * r); return 11 + (y > r ? 2 * r - y : y); }
  ai(i) { const b = this.ball, y = b.vx < 0 && b.x < 230 ? this.meet(16) + this.ea * PH : 120; if (y < this.a - 4) i.held.u = 1; else if (y > this.a + 4) i.held.d = 1; }
  draw(f) {
    f.clear(0); f.rect(0, 3, 320, 4, C.light); f.rect(0, 233, 320, 4, C.light); for (let y = 12; y < 230; y += 12) f.rect(158, y, 4, 6, C.dim); f.fig(this.pa, 160 - 60, 20, this.flash && this.pa ? C.light : C.grey, 6); f.fig(this.pb, 160 + 30, 20, C.grey, 6); if (this.round > 1) f.mid('Round ' + this.round, 160, 222, C.dim);
    f.rect(10, this.a - PH / 2, 6, PH, C.white); f.rect(304, this.b - PH / 2, 6, PH, C.white); if (this.wait <= 0 || (this.t * 8 | 0) & 1) f.rect(this.ball.x - 4, this.ball.y - 4, 8, 8, C.hot);
  }
}
