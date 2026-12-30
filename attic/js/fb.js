// The picture every monitor shows: 320 by 240 bytes, one palette number each.
import { GLYPHS } from './glyphs.js';

export const W = 320, H = 240;

// 32 colours, muted a little so a wall of them sits together
export const PAL = [
  '000000', '16161f', '3a3a49', '767688', 'b9b9c4', 'f4f1e6', 'e2483d', '79212c',
  'ef8230', 'f4cb43', 'a6d441', '3fa650', '15492f', '2cb5a0', '66d0ec', '3b6fe0',
  '1a2a68', '8a55cf', 'd64c97', 'f3a5b1', '8d5c38', '4a2f20', 'dcb486', 'efdfb8',
  '0b0f26', '93c2ec', '26262e', '1c5b86', '0f3357', '5c8f2f', 'c9702a', 'fffdf6',
].map(h => [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)));
export const LUM = PAL.map(([r, g, b]) => (r * .3 + g * .59 + b * .11) / 255);
export const C = { black: 0, ink: 1, dim: 2, grey: 3, light: 4, white: 5, red: 6, wine: 7, orange: 8, yellow: 9, lime: 10, green: 11, forest: 12, teal: 13, cyan: 14, blue: 15, navy: 16, purple: 17, pink: 18, rose: 19, brown: 20, bark: 21, tan: 22, sand: 23, night: 24, sky: 25, road: 26, sea: 27, deep: 28, moss: 29, rust: 30, hot: 31 };

// one phosphor, or all of them
export const TINT = { amber: [255, 166, 38], green: [86, 255, 122], white: [226, 236, 255] };
export function palette(tint) {
  const out = new Float32Array(96), t = TINT[tint];
  PAL.forEach((c, i) => {
    let l = LUM[i] ** .9; if (tint === 'white' && l < .9) l *= .74;
    for (let k = 0; k < 3; k++) out[i * 3 + k] = t ? Math.min(1, t[k] / 255 * l * 1.08 + Math.max(0, l - .8) * .6) : c[k] / 255;
  });
  return out;
}

const glyph = new Uint8Array(95 * 8);
for (let i = 0; i < glyph.length; i++) glyph[i] = parseInt(GLYPHS.substr(i * 2, 2), 16);

// 5 by 7 figures for tiles and score cards
const FIG = ['0e11131519110e', '040c040404040e', '0e11010204081f', '1f02040201110e', '02060a121f0202', '1f101e0101110e', '0608101e11110e', '1f010204080808', '0e11110e11110e', '0e11110f01020c'].map(h => [...Array(7)].map((_, i) => parseInt(h.substr(i * 2, 2), 16)));

// Sprites are written as rows of characters: a dot is clear, 0-9 a-v are palette numbers, # takes the colour given when drawn
export function sprite(rows) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length)), d = new Int8Array(w * h).fill(-1);
  rows.forEach((r, y) => [...r].forEach((c, x) => { d[y * w + x] = c === '.' || c === ' ' ? -1 : c === '#' ? 99 : parseInt(c, 32); }));
  return { w, h, d };
}

export class Frame {
  constructor() { this.d = new Uint8Array(W * H); this.ox = this.oy = 0; }
  clear(c = 0) { this.d.fill(c); }
  px(x, y, c) { x = (x + this.ox) | 0; y = (y + this.oy) | 0; if (x >= 0 && y >= 0 && x < W && y < H) this.d[y * W + x] = c; }
  rect(x, y, w, h, c) {
    x = Math.round(x + this.ox); y = Math.round(y + this.oy);
    const a = Math.max(0, x), b = Math.min(W, x + Math.round(w)), e = Math.min(H, y + Math.round(h));
    if (b > a) for (let j = Math.max(0, y); j < e; j++) this.d.fill(c, j * W + a, j * W + b);
  }
  box(x, y, w, h, c) { this.rect(x, y, w, 1, c); this.rect(x, y + h - 1, w, 1, c); this.rect(x, y, 1, h, c); this.rect(x + w - 1, y, 1, h, c); }
  // a block with a lit edge and a shaded one
  slab(x, y, w, h, c, hi, lo) { this.rect(x, y, w, h, c); this.rect(x, y, w, 1, hi); this.rect(x, y, 1, h, hi); this.rect(x, y + h - 1, w, 1, lo); this.rect(x + w - 1, y, 1, h, lo); }
  round(x, y, w, h, c, r = 2) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); r = Math.min(r, w >> 1, h >> 1);
    for (let j = 0; j < h; j++) {
      const k = j < r ? r - j - .5 : j >= h - r ? j - (h - r) + .5 : 0, i = k ? Math.round(r - Math.sqrt(Math.max(0, r * r - k * k))) : 0;
      this.rect(x + i, y + j, w - i * 2, 1, c);
    }
  }
  disc(x, y, r, c) { for (let j = -Math.ceil(r); j <= r; j++) { const k = Math.sqrt(Math.max(0, r * r - j * j)); if (Math.abs(j) <= r) this.rect(Math.round(x - k), Math.round(y) + j, Math.round(k * 2) + 1, 1, c); } }
  ring(x, y, r, c) { let px = x + r, py = y; const n = Math.max(8, r * 1.6 | 0); for (let i = 1; i <= n; i++) { const a = i / n * 6.2832, qx = x + Math.cos(a) * r, qy = y + Math.sin(a) * r; this.line(px, py, qx, qy, c); px = qx; py = qy; } }
  // every other pixel, or fewer: k from 0 to 16
  dither(x, y, w, h, c, k) { x |= 0; y |= 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (BAYER[((y + j) & 3) * 4 + ((x + i) & 3)] < k) this.px(x + i, y + j, c); }
  line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy, n = 0;
    while (n++ < 900) { this.px(x0, y0, c); if (x0 === x1 && y0 === y1) break; const f = 2 * e; if (f >= dy) { e += dy; x0 += sx; } if (f <= dx) { e += dx; y0 += sy; } }
  }
  poly(pts, c, close = true) { for (let i = 0; i < pts.length - (close ? 0 : 1); i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; this.line(a[0], a[1], b[0], b[1], c); } }
  spr(s, x, y, c = 5, flip = false, k = 1) {
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) {
      const v = s.d[j * s.w + (flip ? s.w - 1 - i : i)]; if (v < 0) continue;
      if (k === 1) this.px(x + i, y + j, v === 99 ? c : v); else this.rect(x + i * k, y + j * k, k, k, v === 99 ? c : v);
    }
  }
  text(s, x, y, c = 5, k = 1) {
    s = String(s); x = Math.round(x); y = Math.round(y);
    for (let n = 0; n < s.length; n++) {
      const g = (s.charCodeAt(n) - 32) * 8; if (g <= 0 || g >= 760) continue;
      const X = x + n * 8 * k; if (X > W || X + 8 * k < 0) continue;
      for (let j = 0; j < 8; j++) { const b = glyph[g + j]; if (b) for (let i = 0; i < 8; i++) if (b & (128 >> i)) k === 1 ? this.px(X + i, y + j, c) : this.rect(X + i * k, y + j * k, k, k, c); }
    }
  }
  mid(s, x, y, c, k = 1) { this.text(s, x - (String(s).length * 8 * k - k) / 2, y, c, k); }
  end(s, x, y, c, k = 1) { this.text(s, x - String(s).length * 8 * k + k, y, c, k); }
  fig(s, x, y, c, k = 2) { s = String(s); for (let n = 0; n < s.length; n++) { const g = FIG[+s[n]]; if (g) for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (g[j] & (16 >> i)) this.rect(x + (n * 6 + i) * k, y + j * k, k, k, c); } }
  // another picture, moved down by dy rows
  put(src, dy) { dy |= 0; const a = Math.max(0, dy), b = Math.min(H, H + dy); if (b > a) this.d.set(src.d.subarray((a - dy) * W, (b - dy) * W), a * W); }
}
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const irnd = (a, b) => Math.floor(rnd(a, b));
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const pick = a => a[irnd(0, a.length)];
export const ease = t => 1 - (1 - clamp(t, 0, 1)) ** 4;
export function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = irnd(0, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// score on the left, your own best on the right (a game playing itself never claims one)
export const bestOf = g => g.demo ? g.best || 0 : Math.max(g.best || 0, g.score);
export function hud(f, g, c = 4, y = 4) { f.text('Score ' + g.score, 8, y, c); if (bestOf(g)) f.end('Best ' + bestOf(g), W - 8, y, c); }
