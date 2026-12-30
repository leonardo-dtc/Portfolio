import { C, BAYER, sprite, rnd, irnd, hud, W } from './fb.js';
// A plated dinosaur of our own, built from ovals so the legs can really run
function oval(f, x, y, a, b, c) { for (let j = Math.ceil(-b); j <= b; j++) { const k = a * Math.sqrt(Math.max(0, 1 - j * j / (b * b))); f.rect(x - k, y + j, k * 2, 1, c); } }
function plated(f, x, y, run, air, duck, dead, fg, bg) { // x, y: under the belly
  const h = duck ? 8 : 13, by = y - h, sq = duck ? .72 : 1; const leg = (dx, ph) => { const a = air ? (dx > 0 ? .7 : -.7) : Math.sin(run + ph) * .75, up = air ? 2 : Math.max(0, Math.cos(run + ph)) * 3, l = duck ? 5 : 8; for (let k = 0; k <= l; k++) f.rect(x + dx + Math.sin(a) * k * .7 - 1.5, y - l + k - (k > l - 3 ? up * .5 : 0), 3.5, 1, fg); f.rect(x + dx + Math.sin(a) * l * .7 - 1.5, y - up * .5, 5, 1, fg); };
  leg(-7, 0); leg(-4, 3.1); leg(6, 3.6); leg(9, .5);
  for (let k = 0; k < 16; k++) { const t = k / 15; f.rect(x - 9 - k, by + 1 - t * t * (air ? 9 : 5) + Math.sin(run * .5) * t, 2, Math.max(2, 8 * (1 - t) ** .7), fg); } const ty = by - 4 - (air ? 4 : 0); f.line(x - 22, ty + 4, x - 25, ty - 1, fg); f.line(x - 19, ty + 4, x - 21, ty - 2, fg);
  oval(f, x, by, 12, 7 * sq, fg); oval(f, x + 5, by + 1, 9, 6 * sq, fg); const hy = by + (duck ? 2 : -2); f.rect(x + 10, by - 2, 7, 6, fg); f.rect(x + 12, hy - 2, 7, 6, fg); f.rect(x + 14, hy - 4, 10, 7, fg); f.rect(x + 23, hy - 2, 3, 5, fg); f.rect(x + 17, hy + 3, 7, 1, fg);
  [[-12, 4, 5], [-7, 7, 7], [-1, 9, 9], [5, 8, 8], [10, 5, 6]].forEach(([dx, r, q]) => { const T = by - 6.5 * sq * Math.sqrt(1 - (dx / 14) ** 2) + 1, z = q * (duck ? .6 : 1); for (let k = 0; k < z; k++) { const w = Math.min(k + 1, (z - k) * .9 + 3) * .8; f.rect(x + dx - w, T - z + k - 1, w * 2, 1, fg); } f.rect(x + dx, T - z + 3, 1, Math.max(0, z - 4), bg); });
  f.rect(x + 18, hy - 2, dead ? 3 : 2, dead ? 3 : 2, bg); if (!dead) f.rect(x + 21, hy + 1, 4, 1, bg);
}
const BIRD = [sprite(['......#...............', '......##..............', '......####............', '...#..######..........', '..###.#######.........', '.#####################', '######################', '......###########.....', '........#######.......']), sprite(['......................', '...#..................', '..###.................', '.#####################', '######################', '......###########.....', '......########........', '.....#####............', '.....###..............', '....##................'])];
const CACT = [sprite(['....##....', '...####...', '...####.#.', '#..####.##', '##.####.##', '##.####.##', '##.#######', '##.######.', '#######...', '.######...', '...####...', '...####...', '...####...', '...####...', '...####...', '...####...']), sprite(['.....###.....', '....#####....', '....#####....', '#...#####..#.', '##..#####.###', '##..#####.###', '##..#####.###', '##..#########', '##..########.', '#########....', '.########....', '....#####....', '....#####....', '....#####....', '....#####....', '....#####....', '....#####....', '....#####....', '....#####....', '....#####....', '....#####....', '....#####....']), sprite(['......#####.....', '....#########...', '..#####..#####..', '.####..########.', '.##############.', '################', '####.###########'])];
const G = 196;
export class Dino {
  constructor(env) { this.s = env.s; this.score = 0; this.over = false; this.t = 0; this.d = 0; this.v = 165; this.y = 0; this.vy = 0; this.obs = []; this.gap = 260; this.duck = false; this.night = 0; this.puff = []; this.clouds = [[60, 60], [170, 44], [290, 74]]; this.rocks = Array.from({ length: 26 }, () => [rnd(340), irnd(3, 26), irnd(1, 5)]); this.stars = Array.from({ length: 26 }, () => [irnd(0, 320), irnd(24, 130)]); }
  step(i, dt) {
    this.t += dt; this.v = Math.min(400, this.v + dt * 3.2); const dx = this.v * dt; this.d += dx; const was = this.score; this.score = this.d / 12 | 0; if ((was / 100 | 0) < (this.score / 100 | 0)) this.s('hundred');
    const jump = i.hit.a || i.hit.u || (i.p.hit && i.p.y < 400), hold = i.held.a || i.held.u || i.p.down; this.duck = (i.held.d || i.held.b);
    if (jump) this.want = .1; else this.want = (this.want || 0) - dt;
    if (this.want > 0 && this.y === 0) { this.vy = 298; this.y = .1; this.want = 0; this.s('jump'); }
    if (this.y > 0) { this.vy -= (this.duck ? 2000 : hold && this.vy > 0 ? 800 : 1080) * dt; this.y += this.vy * dt; if (this.y <= 0) { this.y = 0; this.vy = 0; for (let n = 0; n < 4; n++) this.puff.push([44 + rnd(26), G - rnd(3), rnd(-30, 6), .3]); } }
    this.gap -= dx;
    if (this.gap <= 0) { const bird = this.score > 90 && Math.random() < .28; if (bird) this.obs.push({ x: 330, b: 1, y: [30, 16, 54][irnd(0, 3)], w: 22, h: 9, v: rnd(10, 40) }); else { const k = irnd(0, 3), n = k === 0 && this.score > 60 ? irnd(1, 4) : 1; this.obs.push({ x: 330, k, n, w: CACT[k].w * n + (n - 1), h: CACT[k].h, y: 0, v: 0 }); } this.gap = this.v * rnd(.72, 1.5) + 40; }
    const px = 40, pw = 38, ph = this.duck && !this.y ? 13 : 21;
    for (const o of this.obs) { o.x -= dx + o.v * dt; if (o.x < px + pw - 1 && o.x + o.w > px + 6 && this.y < o.y + o.h - 2 && this.y + ph > o.y + 1) { this.over = true; this.s('hit'); } }
    this.obs = this.obs.filter(o => o.x > -50); this.rocks.forEach(r => { r[0] -= dx; if (r[0] < -6) { r[0] += 346; r[1] = irnd(3, 26); } }); this.clouds.forEach((c, n) => { c[0] -= dt * (7 + n * 3); if (c[0] < -50) { c[0] = 340; c[1] = irnd(30, 90); } });
    this.puff.forEach(p => { p[0] += p[2] * dt - dx * .4; p[1] -= dt * 12; p[3] -= dt; }); this.puff = this.puff.filter(p => p[3] > 0);
    const n = (this.score / 350 | 0) % 2; this.night += Math.sign(n - this.night) * Math.min(Math.abs(n - this.night), dt * 1.2);
  }
  ai(i) {
    const o = this.obs.find(o => o.x + o.w > 44); if (!o) return; const t = (o.x - 78) / (this.v + o.v);
    if (o.b && o.y > 12 && o.y < 40) { if (t < .22) i.held.d = 1; if (this.y > 0 && t < .4) i.held.d = 1; return; } if (o.b && o.y >= 40) return;
    if (this.y === 0 && t < .16 + o.w / this.v * .1 && t > -.05) i.hit.a = 1; if (this.y > 0 && (o.x + o.w > 50 || this.vy > 120)) i.held.a = 1;
  }
  draw(f) {
    const k = this.night, dark = k > .5, bg = dark ? C.black : C.light, fg = dark ? C.light : C.ink, mid = dark ? C.grey : C.grey, faint = dark ? C.dim : C.grey;
    f.clear(bg); if (k > .02 && k < .98) f.dither(0, 0, W, 240, dark ? C.light : C.black, (dark ? 1 - k : k) * 16 | 0);
    if (dark) { this.stars.forEach(([x, y], n) => f.px(x, y, (this.t * 2 + n | 0) % 7 ? C.grey : C.white)); f.disc(262, 58, 14, C.white); f.disc(256, 54, 12, C.black); } else { f.disc(262, 58, 13, C.white); }
    const hill = (o, a, y, c, w, fill) => { for (let x = 0; x < W; x += 2) { const q = (x + o) / w, h = y - Math.abs(Math.sin(q) * a) - Math.abs(Math.sin(q * 2.3 + 1) * a * .4); f.rect(x, h, 2, 1, c); for (let y = h + 2 | 0; y < G; y++) if (BAYER[(y & 3) * 4 + ((x + (o | 0)) >> 1 & 3)] < fill) f.rect(x, y, 1, 1, c); } };
    hill(this.d * .08, 40, 176, faint, 46, 3); hill(this.d * .18, 20, 190, mid, 30, 6);
    this.clouds.forEach(([x, y], n) => { f.rect(x, y, 34 + n * 5, 1, mid); f.rect(x + 6, y - 3, 14, 1, mid); f.rect(x + 3, y - 1, 3, 1, mid); f.rect(x + 20, y - 2, 6, 1, mid); f.rect(x + 14, y - 6, 9, 1, mid); });
    f.rect(0, G, W, 1, fg); this.rocks.forEach(([x, y, w]) => f.rect(x, G + y, w, 1, y < 10 ? fg : mid));
    this.obs.forEach(o => { if (o.b) f.spr(BIRD[(this.t * 6 | 0) & 1], o.x, G - o.y - 10, fg); else for (let n = 0; n < o.n; n++) f.spr(CACT[o.k], o.x + n * (CACT[o.k].w + 1), G - CACT[o.k].h + 1, fg, n & 1); });
    this.puff.forEach(p => f.rect(p[0], p[1], 2, 2, mid));
    plated(f, 57, G - this.y, this.d / 9, this.y > 0, this.duck && !this.y, this.over, fg, bg);
    hud(f, this, fg, 8);
  }
}
