// Foil balloons. Two flat sheets sealed along the edge and pumped full of air, solved as cloth: foil can fold but it can't stretch, so the creases at the seams come from the physics.
import * as T from './three.min.js';
import { clamp, ease } from './core.js';

const TAU = Math.PI * 2;
const round = (pts, r, seg = 5) => { const o = [], n = pts.length; for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], k = Array.isArray(r) ? r[i] : r, l1 = Math.hypot(a[0] - b[0], a[1] - b[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(k, l1 / 2.05, l2 / 2.05), p = [b[0] + (a[0] - b[0]) / l1 * q, b[1] + (a[1] - b[1]) / l1 * q], e = [b[0] + (c[0] - b[0]) / l2 * q, b[1] + (c[1] - b[1]) / l2 * q]; for (let j = 0; j <= seg; j++) { const t = j / seg, u = 1 - t; o.push([u * u * p[0] + 2 * u * t * b[0] + t * t * e[0], u * u * p[1] + 2 * u * t * b[1] + t * t * e[1]]); } } return o; };
const loop = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * TAU));
// what is being asked for, as a shape: a cursor, a pair of arrows going round, a star
export const SHAPES = [
  { out: round([[-.86, 1.2], [-.86, -.84], [-.34, -.5], [-.06, -1.24], [.58, -1], [.32, -.26], [1.02, -.16]], [.24, .26, .14, .22, .22, .14, .26]), holes: [], knot: [.27, -1.14] },
  { out: loop(80, a => [Math.cos(a) * 1.12, Math.sin(a) * 1.12]), holes: [loop(34, a => [Math.cos(a) * .4, Math.sin(a) * .4])], knot: [0, -1.12] },
  { out: round(loop(10, a => { const i = Math.round(a / TAU * 10), R = i % 2 ? .62 : 1.3; return [Math.cos(a + Math.PI / 2) * R, Math.sin(a + Math.PI / 2) * R]; }), [.22, .12, .22, .12, .22, .12, .22, .12, .22, .12]), holes: [], knot: [0, -.6] },
];

const walk = (poly, h) => { const n = poly.length, L = [0]; for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const m = Math.round(L[n] / h), o = []; let j = 0; for (let i = 0; i < m; i++) { const d = i / m * L[n]; while (L[j + 1] < d) j++; const a = poly[j], b = poly[(j + 1) % n], t = (d - L[j]) / (L[j + 1] - L[j] || 1); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return o; };
const inside = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
// Delaunay by adding one point at a time
function mesh(p) { const n = p.length, q = [...p, [-40, -30], [40, -30], [0, 60]]; let T3 = [[n, n + 1, n + 2, 0, 0, 1e9]]; const circ = (a, b, c) => { const A = q[a], B = q[b], C = q[c], d = 2 * (A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1])), a2 = A[0] ** 2 + A[1] ** 2, b2 = B[0] ** 2 + B[1] ** 2, c2 = C[0] ** 2 + C[1] ** 2, x = (a2 * (B[1] - C[1]) + b2 * (C[1] - A[1]) + c2 * (A[1] - B[1])) / d, y = (a2 * (C[0] - B[0]) + b2 * (A[0] - C[0]) + c2 * (B[0] - A[0])) / d; return [a, b, c, x, y, (x - A[0]) ** 2 + (y - A[1]) ** 2]; };
  for (let i = 0; i < n; i++) { const [x, y] = q[i], E = new Map(), keep = []; for (const t of T3) { if ((x - t[3]) ** 2 + (y - t[4]) ** 2 < t[5]) for (const [a, b] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) { const k = Math.min(a, b) * 9999 + Math.max(a, b); E.has(k) ? E.set(k, 0) : E.set(k, [a, b]); } else keep.push(t); } for (const e of E.values()) if (e) keep.push(circ(e[0], e[1], i)); T3 = keep; } return T3.filter(t => t[0] < n && t[1] < n && t[2] < n); }

export class Foil {
  constructor(shape, h = .075) {
    const rims = [walk(shape.out, h), ...shape.holes.map(o => walk(o, h))], rim = rims.flat(), pts = rim.map((p, i) => [p[0] + Math.sin(i * 7.1) * 1e-4, p[1] + Math.cos(i * 3.7) * 1e-4]), nb = pts.length; let k = 0;
    for (let y = -1.4; y < 1.4; y += h * .866, k++) for (let x = -1.4 + (k % 2) * h / 2; x < 1.4; x += h) { if (!inside(x, y, shape.out) || shape.holes.some(o => inside(x, y, o))) continue; if (rim.some(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 < (h * .62) ** 2)) continue; pts.push([x + Math.sin(x * 91 + y * 57) * h * .06, y + Math.cos(x * 73 - y * 41) * h * .06]); }
    const tri = mesh(pts).filter(t => { const x = (pts[t[0]][0] + pts[t[1]][0] + pts[t[2]][0]) / 3, y = (pts[t[0]][1] + pts[t[1]][1] + pts[t[2]][1]) / 3; return inside(x, y, shape.out) && !shape.holes.some(o => inside(x, y, o)); }).map(t => { const [a, b, c] = t, A = pts[a], B = pts[b], C = pts[c]; return (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0 ? [a, b, c] : [a, c, b]; });
    const np = pts.length, back = i => i < nb ? i : i + np - nb, N = np * 2 - nb; this.N = N; this.rest = new Float32Array(N * 3); this.x = new Float32Array(N * 3); this.v = new Float32Array(N * 3); this.o = new Float32Array(N * 3); this.f = new Float32Array(N * 3);
    pts.forEach((p, i) => { this.rest.set([p[0], p[1], i < nb ? 0 : .004], i * 3); this.rest.set([p[0], p[1], i < nb ? 0 : -.004], back(i) * 3); }); const ix = []; for (const [a, b, c] of tri) ix.push(a, b, c, back(a), back(c), back(b)); this.ix = new Uint32Array(ix);
    const E = new Map(), far = new Map(); for (let i = 0; i < ix.length; i += 3) for (let j = 0; j < 3; j++) { const a = ix[i + j], b = ix[i + (j + 1) % 3], c = ix[i + (j + 2) % 3], k = Math.min(a, b) * 65536 + Math.max(a, b); if (E.has(k)) { const d = far.get(k); if (d !== c) this.bend = [...(this.bend || []), [c, d]]; } else { E.set(k, [a, b]); far.set(k, c); } }
    const len = ([a, b]) => Math.hypot(this.rest[a * 3] - this.rest[b * 3], this.rest[a * 3 + 1] - this.rest[b * 3 + 1]); this.e = new Uint32Array([...E.values()].flat()); this.l = new Float32Array([...E.values()].map(len)); this.bd = new Uint32Array(this.bend.flat()); this.bl = new Float32Array(this.bend.map(len)); this.bend = null;
    this.x.set(this.rest); this.g = new T.BufferGeometry(); this.g.setAttribute('position', new T.BufferAttribute(this.x, 3)); this.g.setIndex(new T.BufferAttribute(this.ix, 1)); this.g.computeVertexNormals();
    this.knots = [...Array(N).keys()].sort((a, b) => Math.hypot(this.rest[a * 3] - shape.knot[0], this.rest[a * 3 + 1] - shape.knot[1]) - Math.hypot(this.rest[b * 3] - shape.knot[0], this.rest[b * 3 + 1] - shape.knot[1])).slice(0, 9);
    this.air = 0; this.size = .2; this.t = 0; this.tie = true; this.c = new T.Vector3(); this.hold = null; this.step(1 / 60, {});
  }
  // o: hand (where the cursor presses, or null), wind, push (thrust once let go), box (walls)
  step(dt, o) {
    const { x, v, f, ix, e, l, bd, bl, N, rest, o: old } = this, S = this.size, SUB = 7, h = Math.min(dt, .034) / SUB; this.t += dt; const wx = (o.wind || 0) * Math.sin(this.t * .9), wz = (o.wind || 0) * Math.cos(this.t * .7);
    for (let s = 0; s < SUB; s++) {
      f.fill(0); let cx = 0, cy = 0, cz = 0; const P = this.air * 300; for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], wx = x[c] - x[a], wy = x[c + 1] - x[a + 1], wz = x[c + 2] - x[a + 2], nx = (uy * wz - uz * wy) * P, ny = (uz * wx - ux * wz) * P, nz = (ux * wy - uy * wx) * P; f[a] += nx; f[a + 1] += ny; f[a + 2] += nz; f[b] += nx; f[b + 1] += ny; f[b + 2] += nz; f[c] += nx; f[c + 1] += ny; f[c + 2] += nz; }
      for (let i = 0; i < N * 3; i += 3) { cx += x[i]; cy += x[i + 1]; cz += x[i + 2]; } cx /= N; cy /= N; cz /= N; this.c.set(cx, cy, cz);
      const hold = this.tie ? 5 : 0, damp = Math.exp(-h * 1.5), H = o.hand, A = N / 90;
      for (let i = 0; i < N * 3; i += 3) { old[i] = x[i]; old[i + 1] = x[i + 1]; old[i + 2] = x[i + 2]; let ax = f[i] * A + (rest[i] * S - x[i]) * hold + wx, ay = f[i + 1] * A + (rest[i + 1] * S - x[i + 1]) * hold, az = f[i + 2] * A - x[i + 2] * hold * .6 + wz; if (o.push) { const rx = x[i] - cx, ry = x[i + 1] - cy; ax += o.push.x - ry * o.push.z; ay += o.push.y + rx * o.push.z; az -= x[i + 2] * 6; }
        if (this.hold && this.hold.w[i / 3] > 0) { const w = this.hold.w[i / 3] * 130; ax += (this.hold.x + this.hold.d[i] - x[i]) * w; ay += (this.hold.y + this.hold.d[i + 1] - x[i + 1]) * w; }
        v[i] = (v[i] + ax * h) * damp; v[i + 1] = (v[i + 1] + ay * h) * damp; v[i + 2] = (v[i + 2] + az * h) * damp; x[i] += v[i] * h; x[i + 1] += v[i + 1] * h; x[i + 2] += v[i + 2] * h; }
      const fix = (E, L, tight, slack) => { for (let i = 0, k = 0; i < L.length; i++, k += 2) { const a = E[k] * 3, b = E[k + 1] * 3, dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, r = L[i] * S, q = (d - r) / d * .5 * (d > r ? tight : slack); x[a] += dx * q; x[a + 1] += dy * q; x[a + 2] += dz * q; x[b] -= dx * q; x[b + 1] -= dy * q; x[b + 2] -= dz * q; } };
      fix(e, l, .95, .045); fix(bd, bl, 0, .028); fix(e, l, .95, .045);
      if (H) for (let i = 0; i < N * 3; i += 3) { const dx = x[i] - H.x, dy = x[i + 1] - H.y, dz = x[i + 2] - H.z, d = dx * dx + dy * dy + dz * dz; if (d < H.r * H.r) { const q = (H.r / (Math.sqrt(d) || 1e-5) - 1) * .5; x[i] += dx * q; x[i + 1] += dy * q; x[i + 2] += dz * q; } }
      if (this.tie) for (const i of this.knots) for (let j = 0; j < 3; j++) x[i * 3 + j] += (rest[i * 3 + j] * S - x[i * 3 + j]) * .2;
      if (o.box) for (let i = 0; i < N * 3; i += 3) { x[i] = clamp(x[i], o.box.l, o.box.r); x[i + 1] = clamp(x[i + 1], o.box.b, o.box.t); }
      for (let i = 0; i < N * 3; i++) v[i] = clamp((x[i] - old[i]) / h, -30, 30);
    }
    this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals();
  }
  // a knock where you touch it
  slap(px, py, k) { const { x, v, N } = this; for (let i = 0; i < N * 3; i += 3) { const dx = x[i] - px, dy = x[i + 1] - py, w = Math.exp(-(dx * dx + dy * dy) * 3.2) * k; v[i] += dx * w * 2; v[i + 1] += dy * w * 2; v[i + 2] -= w * 3.2; } }
  near(px, py) { let b = 1e9; for (let i = 0; i < this.N * 3; i += 3) b = Math.min(b, (this.x[i] - px) ** 2 + (this.x[i + 1] - py) ** 2); return b < .014; }
  grab(px, py) { const w = new Float32Array(this.N), d = new Float32Array(this.N * 3); for (let i = 0; i < this.N; i++) { const a = this.x[i * 3] - px, b = this.x[i * 3 + 1] - py; w[i] = Math.exp(-(a * a + b * b) * 9); if (w[i] < .02) w[i] = 0; d[i * 3] = a; d[i * 3 + 1] = b; } this.hold = { w, d, x: px, y: py }; }
  reset(size = .12) { for (let i = 0; i < this.N * 3; i++) { this.x[i] = this.rest[i] * size; this.v[i] = 0; } this.size = size; this.air = 0; this.tie = true; this.hold = null; }
}
