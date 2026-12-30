// Shapes are lofts: rounded rectangles strung along z and skinned. Everything on the shelves is built from them.
// kind: 0 plastic, 1 the sloped surround that mirrors the picture, 2 dark, 3 metal, 5 wood, 6 lamp
import * as T from './three.min.js';

const SEG = 8;
function ring({ w, h, r = .02, x = 0, y = 0, z }) {
  const p = []; r = Math.min(r, w / 2 - .001, h / 2 - .001);
  [[1, -1, -Math.PI / 2], [1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI]].forEach(([sx, sy, a0]) => { for (let i = 0; i <= SEG; i++) { const a = a0 + i / SEG * Math.PI / 2; p.push([x + sx * (w / 2 - r) + Math.cos(a) * r, y + sy * (h / 2 - r) + Math.sin(a) * r, z]); } });
  return p;
}
export class Mesher {
  constructor(gx = 0, gy = 0, gw = 1, gh = 1) { this.p = []; this.n = []; this.c = []; this.k = []; this.l = []; this.u = []; this.i = []; this.g = [gx, gy, gw, gh]; }
  v(p, n, c, k, u = [0, 0]) { this.p.push(...p); this.n.push(...n); this.c.push(c.r, c.g, c.b); this.k.push(k); this.l.push((p[0] - this.g[0]) / this.g[2], (p[1] - this.g[1]) / this.g[3]); this.u.push(...u); return this.p.length / 3 - 1; }
  loft(rings, color, kind = 0, caps = 0) {
    const c = new T.Color(color), R = rings.map(ring), N = R[0].length, a = new T.Vector3(), b = new T.Vector3(), m = R.map(() => Array.from({ length: N }, () => new T.Vector3()));
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < N; j++) { const q = (j + 1) % N, A = R[i][j], B = R[i][q], C = R[i + 1][q], D = R[i + 1][j]; a.set(C[0] - A[0], C[1] - A[1], C[2] - A[2]); b.set(D[0] - B[0], D[1] - B[1], D[2] - B[2]); const f = a.cross(b); if (f.lengthSq() < 1e-14) continue; f.normalize(); m[i][j].add(f); m[i][q].add(f); m[i + 1][q].add(f); m[i + 1][j].add(f); }
    const base = this.p.length / 3; R.forEach((r, i) => r.forEach((p, j) => this.v(p, m[i][j].normalize().toArray(), c, kind)));
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < N; j++) { const q = (j + 1) % N, A = base + i * N + j, B = base + i * N + q, C = B + N, D = A + N; this.i.push(A, B, C, A, C, D); }
    if (caps & 1) this.cap(R[0], -1, c, kind); if (caps & 2) this.cap(R[R.length - 1], 1, c, kind); return this;
  }
  cap(r, d, c, k) { const o = r.map(p => this.v(p, [0, 0, d], c, k)); for (let j = 1; j < r.length - 1; j++) d > 0 ? this.i.push(o[0], o[j], o[j + 1]) : this.i.push(o[0], o[j + 1], o[j]); }
  // a soft-edged block
  block(x, y, z, w, h, d, color, kind = 0, r = .015, e = .012) { return this.loft([{ x, y, w: w - e * 2, h: h - e * 2, r, z: z - d / 2 }, { x, y, w, h, r: r + e, z: z - d / 2 + e }, { x, y, w, h, r: r + e, z: z + d / 2 - e }, { x, y, w: w - e * 2, h: h - e * 2, r, z: z + d / 2 }], color, kind, 3); }
  add(geo, color, kind = 0, m) { if (m) geo.applyMatrix4(m); const c = new T.Color(color), P = geo.attributes.position, N = geo.attributes.normal, b = this.p.length / 3; for (let i = 0; i < P.count; i++) this.v([P.getX(i), P.getY(i), P.getZ(i)], [N.getX(i), N.getY(i), N.getZ(i)], c, kind); const I = geo.index; if (I) for (let i = 0; i < I.count; i++) this.i.push(b + I.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(b + i); geo.dispose(); return this; }
  knob(x, y, z, r, d, color) { this.add(new T.CylinderGeometry(r, r * 1.06, d, 26), color, 0, new T.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, y, z + d / 2)); return this.block(x, y + r * .45, z + d + .003, r * .16, r * .8, .008, '#e9e2d0', 0, .002, .002); }
  done() { const g = new T.BufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('kind', f(this.k, 1)); g.setAttribute('loc', f(this.l, 2)); g.setAttribute('luv', f(this.u, 2)); g.setIndex(this.i); return g; }
}

const shade = (c, k) => '#' + new T.Color(c).multiplyScalar(k).getHexString();
export const INK = { beige: '#cfc09c', putty: '#a99f8d', char: '#3b3a3c', olive: '#6f704c', cream: '#d9cfb4', slate: '#5d666c' };

// Four sorts of monitor, and the terminal. The origin is the middle of the base, the glass faces +z.
export const STYLES = {
  office: { w: 1.27, h: 1.09, gw: .93, gh: .6975, gx: 0, gy: .635, d: .92, r: .05, bez: .075, sink: .075 },
  set: { w: 1.34, h: 1.04, gw: .86, gh: .645, gx: -.135, gy: .575, d: .8, r: .075, bez: .07, sink: .06 },
  compact: { w: 1.13, h: 1.07, gw: .84, gh: .63, gx: 0, gy: .665, d: .86, r: .045, bez: .06, sink: .09 },
  cube: { w: 1.23, h: 1.06, gw: .98, gh: .735, gx: 0, gy: .6, d: .95, r: .09, bez: .065, sink: .055 },
  term: { w: 2.58, h: 2.28, gw: 2.12, gh: 1.59, gx: 0, gy: 1.34, d: 1.25, r: .1, bez: .115, sink: .11 },
};
export function monitor(style, color) {
  const s = STYLES[style], { w, h, gw, gh, gx, gy, d, r, bez, sink } = s, m = new Mesher(gx, gy, gw, gh), cy = h / 2, big = style === 'term' ? 1.6 : 1, e = .022 * big, dark = shade(color, .55), back = shade(color, .82);
  const O = (k, z, rr = r) => ({ w: w - k * 2, h: h - k * 2, r: Math.max(.01, rr - k), y: cy, z });
  // tube housing behind, then the deep front shell with a seam between
  m.loft([{ w: w * .5, h: h * .5, r: .05, y: cy + .02, z: -d }, { w: w * .55, h: h * .55, r: .06, y: cy + .02, z: -d + .03 }, { w: w * .84, h: h * .84, r: .07, y: cy, z: -d * .5 }], back, 0, 1);
  m.loft([O(.05, -d * .46), O(.004, -d * .42), O(0, -d * .4), O(0, -.13)], back, 0, 1); m.loft([O(.012, -.13), O(.012, -.115)], '#15130f', 2);
  m.loft([O(.01, -.117), O(0, -.108), O(0, -e), O(e * .3, -e * .32), O(e, 0), O(e + .006, .0008)], color);
  const open = (k, z, q = .03) => ({ w: gw + bez * 2 - k * 2, h: gh + bez * 2 - k * 2, r: Math.max(.03, q + (bez - k) * .6), x: gx, y: gy, z });
  m.loft([O(e + .006, .0008), open(-.006, .0008)], color); m.loft([open(-.006, .0008), open(0, -.002), open(.006, -.012)], color);
  // the surround: a hard slope down to the glass, near black so it can carry a reflection
  const sl = color === INK.char || color === INK.slate ? '#141414' : style === 'term' ? '#1d1a16' : '#26231e'; m.loft([open(.006, -.012), open(bez * .5, -sink * .5), open(bez - .004, -sink), open(bez + .03, -sink - .03)], sl, 1);
  const bot = gy - gh / 2 - bez, led = (x, y, z = .003) => { m.block(x, y, z, .05 * big, .024 * big, .012, '#151310', 2, .004, .003); m.block(x, y, z + .006, .03 * big, .011 * big, .008, '#ff5a2a', 6, .003, .002); };
  const btn = (x, y, a = .07, b = .035) => { m.block(x, y, .0, a + .014, b + .014, .006, '#141210', 2, .004, .002); m.block(x, y, .008, a, b, .024, shade(color, 1.08), 0, .006, .005); };
  for (let i = 0; i < 9; i++) for (const q of [-1, 1]) m.block(q * w * .5, cy + (i - 4) * .055 * big, -d * .27, .006, .02 * big, d * .16, '#0e0d0b', 2, .002, .001); // side vents
  for (let i = 0; i < 11; i++) m.block((i - 5) * .075 * big, h + .001, -d * .27, .03 * big, .006, d * .2, '#0e0d0b', 2, .002, .001);
  // no names anywhere on the cases: grilles, dials and a plain maker's plate, as if the lettering had worn off
  const plate = (x, y, w, h) => { m.block(x, y, .0, w + .012, h + .012, .006, dark, 0, .006, .002); m.block(x, y, .003, w, h, .006, '#8f8a80', 3, .004, .002); };
  const grille = (x, y, n, step, h, a = step * .42) => { for (let i = 0; i < n; i++) m.block(x + i * step, y, .001, a, h, .008, '#0f0d0b', 2, .003, .001); };
  if (style === 'office') { const y = bot * .5; plate(-gw / 2 + .06, y, .13, .036); grille(-.2, y, 13, .03, .05); led(w * .5 - .1, y); btn(w * .5 - .19, y); btn(w * .5 - .275, y); m.block(0, .012, -.3, w * .6, .03, .5, dark, 0); }
  if (style === 'compact') { const y = bot * .52; m.block(-.16, y + .05, .001, .5, .062, .006, shade(color, .9), 0, .006, .003); m.block(-.16, y + .053, .005, .46, .009, .006, '#0d0c0b', 2, .002, .001); plate(-.31, y + .034, .05, .012); m.block(.385, y + .05, .001, .29, .05, .008, shade(color, .9), 0, .006, .003); m.block(.385, y + .055, .006, .24, .011, .006, '#0d0c0b', 2, .002, .001); m.block(.385, y + .03, .008, .07, .018, .012, shade(color, 1.05), 0, .003, .003); led(-.46, y - .07); for (let i = 0; i < 12; i++) m.block(-.02 + i * .042, y - .075, .001, .018, .05, .006, '#100f0d', 2, .003, .001); }
  if (style === 'cube') { const y = bot * .48; for (let i = 0; i < 3; i++) m.knob(-gw / 2 + .04 + i * .085, y, .0, .021, .02, shade(color, .7)); plate(0, y, .11, .03); led(w * .5 - .11, y); for (let i = 0; i < 4; i++) m.block(w * .5 - .34 + i * .036, y, .001, .016, .04, .006, '#0c0c0c', 2, .003, .001); }
  if (style === 'set') { const x = w * .5 - .145, t = gy + gh / 2; m.block(x, gy + .01, .0, .2, gh + .1, .01, dark, 0, .03, .004); m.knob(x, t - .06, .004, .058, .05, '#2a2725'); m.knob(x, t - .21, .004, .058, .05, '#2a2725'); for (let i = 0; i < 9; i++) m.block(x, gy + .035 - i * .032, .004, .14, .012, .008, '#100f0d', 2, .004, .001); led(x, gy - gh / 2 - .01, .007); plate(gx, bot * .5, .16, .03); for (const q of [-1, 1]) m.block(q * .42, -.0, -.2, .09, .05, .3, '#1b1917', 2); }
  if (style === 'term') { const y = bot - .1; plate(-gw / 2 + .14, y, .3, .06); led(w * .5 - .17, y); m.knob(w * .5 - .36, y, .0, .055, .05, '#2b2723'); m.knob(w * .5 - .53, y, .0, .055, .05, '#2b2723'); for (let i = 0; i < 16; i++) m.block(-.3 + i * .05, y, .001, .02, .1, .008, '#0f0d0b', 2, .005, .001); }
  return m.done();
}
// the glass: a gentle bulge, in local 0 to 1 coordinates
export function glass(gw, gh, bulge) { const g = new T.PlaneGeometry(gw, gh, 28, 21), P = g.attributes.position, N = g.attributes.normal, v = new T.Vector3(); for (let i = 0; i < P.count; i++) { const x = P.getX(i) / gw * 2, y = P.getY(i) / gh * 2; P.setZ(i, bulge * (1 - (x * x + y * y) / 2)); v.set(bulge * 2 * x / gw, bulge * 2 * y / gh, 1).normalize(); N.setXYZ(i, v.x, v.y, v.z); } return g; }
