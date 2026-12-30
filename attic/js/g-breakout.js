import { C, rnd, clamp, ease, hud, W } from './fb.js';
const BW = 21, BH = 9, X0 = 13, Y0 = 34, COL = [[C.red, C.rose], [C.rust, C.orange], [C.orange, C.yellow], [C.yellow, C.hot], [C.green, C.lime], [C.teal, C.cyan], [C.blue, C.sky], [C.purple, C.rose]], PTS = [8, 7, 6, 5, 4, 3, 2, 1];
// walls to knock down: which bricks stand, by level
const WALLS = [(x, y) => y > 1, (x, y) => (x + y) % 2 === 0 || y > 5, (x, y) => Math.abs(x - 6.5) + .5 <= y + 1, (x, y) => x % 4 !== 3 && x % 4 !== 2 || y === 4, (x, y) => (x - 6.5) ** 2 / 5 + (y - 3.5) ** 2 < 12.5];
export class Breakout {
  constructor(env) { this.s = env.s; this.score = 0; this.lives = 3; this.level = 1; this.over = false; this.t = 0; this.x = 160; this.vx = 0; this.bits = []; this.auto = env.demo; this.build(); this.serve(); }
  build() { const w = WALLS[(this.level - 1) % WALLS.length]; this.b = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 14; x++) if (w(x, y)) this.b.push({ x, y, in: -(x * .02 + y * .04), hit: 0 }); }
  serve() { this.ball = null; this.wait = 1; this.sp = 150 + this.level * 14; this.w = 44; this.aim = 0; }
  step(i, dt) {
    this.t += dt; this.b.forEach(b => b.in += dt * 2.2); this.bits.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.t -= dt; }); this.bits = this.bits.filter(p => p.t > 0);
    const ox = this.x; if (i.p.moved) this.x = i.p.x; if (i.held.l) this.x -= 260 * dt; if (i.held.r) this.x += 260 * dt; this.x = clamp(this.x, this.w / 2 + 6, W - 6 - this.w / 2); this.vx = (this.x - ox) / dt; this.bump = Math.max(0, (this.bump || 0) - dt * 6);
    if (!this.ball) { this.wait -= dt; if (i.hit.a || i.hit.u || i.p.hit || this.wait < -2.2 || (this.auto && this.wait < 0)) { const a = rnd(-.5, .5); this.ball = { x: this.x, y: 212, vx: Math.sin(a), vy: -Math.cos(a) }; this.s('serve'); } return; }
    const n = 4, b = this.ball; this.sp = Math.min(330, this.sp + dt * 2.2);
    for (let k = 0; k < n; k++) {
      const d = this.sp * dt / n; b.x += b.vx * d; b.y += b.vy * d; if (b.x < 9) { b.x = 9; b.vx = Math.abs(b.vx); this.s('wall'); } if (b.x > 311) { b.x = 311; b.vx = -Math.abs(b.vx); this.s('wall'); } if (b.y < 25) { b.y = 25; b.vy = Math.abs(b.vy); this.s('wall'); }
      if (b.vy > 0 && b.y > 213 && b.y < 222 && Math.abs(b.x - this.x) < this.w / 2 + 3) { const q = clamp((b.x - this.x) / (this.w / 2), -1, 1), a = q * 1.05 + clamp(this.vx / 2400, -.15, .15); b.vx = Math.sin(a); b.vy = -Math.cos(a); b.y = 213; this.bump = 1; this.s('paddle'); this.aim = rnd(-.75, .75); }
      const hx = this.b.find(q => q.in > 0 && b.x + 2.5 > X0 + q.x * BW && b.x - 2.5 < X0 + q.x * BW + BW - 1 && b.y + 2.5 > Y0 + q.y * (BH + 1) && b.y - 2.5 < Y0 + q.y * (BH + 1) + BH);
      if (hx) { const cx = X0 + hx.x * BW + BW / 2, cy = Y0 + hx.y * (BH + 1) + BH / 2, ax = (b.x - cx) / (BW / 2 + 2), ay = (b.y - cy) / (BH / 2 + 2); if (Math.abs(ax) > Math.abs(ay)) b.vx = Math.sign(ax) * Math.abs(b.vx); else b.vy = Math.sign(ay || 1) * Math.abs(b.vy); this.b.splice(this.b.indexOf(hx), 1); this.score += PTS[hx.y]; this.s('brick', Math.max(0, 7 - hx.y)); for (let j = 0; j < 8; j++) this.bits.push({ x: cx + rnd(-9, 9), y: cy + rnd(-3, 3), vx: rnd(-70, 70) + b.vx * 40, vy: rnd(-90, 20), t: rnd(.3, .8), c: COL[hx.y][j & 1] }); }
      if (!this.b.length) { this.level++; this.score += 50; this.s('level'); this.build(); this.serve(); return; }
    }
    if (Math.abs(b.vy) < .18) { b.vy = .18 * Math.sign(b.vy || 1); }
    if (b.y > 244) { this.lives--; this.s('lose'); if (this.lives <= 0) this.over = true; else this.serve(); }
  }
  ai(i) { const b = this.ball; if (!b) return; let x = b.x; if (b.vy > 0) { x = b.x + b.vx / Math.max(.1, b.vy) * (213 - b.y); const r = 302; x = Math.abs(((x - 9) % (2 * r) + 2 * r) % (2 * r)); x = 9 + (x > r ? 2 * r - x : x); } else x = 160 + (b.x - 160) * .4; x -= this.aim * this.w / 2; if (x < this.x - 4) i.held.l = 1; else if (x > this.x + 4) i.held.r = 1; }
  draw(f) {
    f.clear(C.black); f.rect(0, 16, W, 6, C.grey); f.rect(0, 16, 6, 224, C.grey); f.rect(314, 16, 6, 224, C.grey); f.rect(6, 21, 308, 1, C.light); f.rect(5, 21, 1, 219, C.light); f.rect(314, 21, 1, 219, C.dim);
    for (const b of this.b) { const k = ease(b.in); if (k <= 0) continue; const [c, h] = COL[b.y]; f.slab(X0 + b.x * BW, Y0 + b.y * (BH + 1) - (1 - k) * 70, BW - 1, BH, c, h, C.ink); }
    this.bits.forEach(p => f.rect(p.x, p.y, 2, 2, p.c)); const y = 216 + (this.bump || 0) * 2; f.round(this.x - this.w / 2, y, this.w, 7, C.light, 3); f.rect(this.x - this.w / 2 + 3, y + 1, this.w - 6, 1, C.hot); f.rect(this.x - this.w / 2, y + 2, 5, 4, C.red); f.rect(this.x + this.w / 2 - 5, y + 2, 5, 4, C.red);
    const b = this.ball || { x: this.x, y: 212 }; f.rect(b.x - 2, b.y - 3, 4, 6, C.hot); f.rect(b.x - 3, b.y - 2, 6, 4, C.hot); for (let n = 0; n < this.lives - 1; n++) f.rect(12 + n * 12, 232, 9, 3, C.grey); hud(f, this, C.light, 4); f.mid(this.level, 160, 4, C.grey);
  }
}
