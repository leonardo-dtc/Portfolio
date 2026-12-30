// The toy box: simple rigid bodies made of balls. They drift, get shoved by the cursor, line up into a page, orbit, or fall.
import * as T from './three.min.js';
import { PARTS, geo } from './parts.js';
import { clamp, ease } from './core.js';

const a = new T.Vector3(), b = new T.Vector3(), n = new T.Vector3(), r1 = new T.Vector3(), r2 = new T.Vector3(), rel = new T.Vector3(), q = new T.Quaternion(), tmp = new T.Vector3(), Z = new T.Vector3(0, 0, 1);
const ORDER = ['cursor', 'page', 'toggle', 'play', 'spin', 'bubble', 'heart', 'tick', 'hash', 'slider', 'plus'];

export class Box {
  constructor(scene, mats, count) {
    this.scene = scene; this.mats = mats; this.all = []; this.view = new T.Vector2(6, 3.8); this.hand = { p: new T.Vector3(0, 0, 99), v: new T.Vector3(), on: 0 }; this.held = null; this.mode = 'float'; this.left = 0; this.t = 0;
    for (let i = 0; i < count; i++) this.add(i);
  }
  add(i, from) {
    const kind = ORDER[(i * 7 + (i / 11 | 0)) % 11], P = PARTS[kind], c = i % 3, k = c === 0 ? [0, 2] : c === 1 ? [1, 0] : [2, i % 2 ? 1 : 0], o = new T.Group(), s = 1 + (i * .37 % 1) * .28;
    P.m.forEach(([, who], j) => { const m = new T.Mesh(geo(kind, j), this.mats[k[who]]); m.castShadow = m.receiveShadow = true; o.add(m); }); o.scale.setScalar(s); this.scene.add(o);
    const R = i * 2.4, B = { o, s, kind, x: from ? from.clone() : new T.Vector3(Math.cos(R) * (2 + i * .12), Math.sin(R) * (1.4 + i * .08), Math.sin(i * 1.7) * 1.4).multiplyScalar(2.6), v: new T.Vector3(), w: new T.Vector3(Math.sin(i), Math.cos(i * 2), Math.sin(i * 3)).multiplyScalar(.6), q: new T.Quaternion().setFromEuler(new T.Euler(i * 1.3, i * 2.1, i * .7)), balls: P.b.map(d => ({ l: new T.Vector3(d[0], d[1], d[2]).multiplyScalar(s), r: d[3] * s, p: new T.Vector3() })), R: 1.25 * s, I: .5 * s * s, slot: i }; this.all.push(B); return B;
  }
  // paused: whatever is moving comes to rest, then the pile sleeps until someone touches it
  calm(dt, still) { if (this.mode !== this.was) { this.was = this.mode; this.up = 2.4; } if (still && !this.held) { this.up = (this.up ?? 2.4) - dt; if (this.up < -1.2) return; if (this.up < 0) for (const B of this.all) { const k = Math.exp(-dt * 7); B.v.multiplyScalar(k); B.w.multiplyScalar(k); } } else this.up = 2.4; this.step(dt); }
  kick(at, power = 9) { this.up = 2.4; for (const B of this.all) { a.copy(B.x).sub(at); const l = a.length() + .6; B.v.addScaledVector(a, power / (l * l)); B.w.add(tmp.set(Math.sin(l * 9), Math.cos(l * 7), Math.sin(l * 5)).multiplyScalar(power / l * .35)); } }
  pick(ray) { let best = null, d = 1e9; for (const B of this.all) for (const s of B.balls) { const h = ray.intersectSphere(tmp2.set(s.p, s.r * 1.15), tmp); if (h) { const k = h.distanceTo(ray.origin); if (k < d) { d = k; best = B; } } } return best; }
  step(dt) { this.left = Math.min(.05, this.left + dt); const h = 1 / 90; while (this.left >= h) { this.sub(h); this.left -= h; } for (const B of this.all) { B.o.position.copy(B.x); B.o.quaternion.copy(B.q); } }
  sub(h) {
    this.t += h; const M = this.mode, V = this.view, N = this.all.length, H = this.hand, wide = V.x / V.y > 1.15, cols = Math.max(3, Math.round(Math.sqrt(N * V.x / V.y * .92))); this.cols = cols;
    for (const B of this.all) {
      const x = B.x, v = B.v; for (const s of B.balls) s.p.copy(s.l).applyQuaternion(B.q).add(x);
      if (B === this.held) { v.addScaledVector(a.copy(H.p).sub(x), h * 160).multiplyScalar(Math.exp(-h * 16)); B.w.multiplyScalar(Math.exp(-h * 3)); }
      else if (M === 'float') { v.x -= x.x * h * (1.1 * clamp(V.y / V.x, .2, 1.6)); v.y -= x.y * h * (2.3 * clamp(V.x / V.y * .6, .5, 1.4)); v.z -= x.z * h * 2.6; v.x += Math.sin(this.t * .5 + B.slot) * h * .5; v.y += Math.cos(this.t * .43 + B.slot * 2) * h * .5; v.multiplyScalar(Math.exp(-h * .85)); B.w.multiplyScalar(Math.exp(-h * .7)); }
      else if (M === 'build') { const i = B.slot, row = i / cols | 0, inRow = Math.min(cols, N - row * cols), rows = Math.ceil(N / cols), gx = 2.5, gy = 2.25; a.set((i % cols - (inRow - 1) / 2) * gx, ((rows - 1) / 2 - row) * gy, 0); v.addScaledVector(a.sub(x), h * 26).multiplyScalar(Math.exp(-h * 6.5)); q.copy(B.q); const s = q.w < 0 ? -1 : 1; B.w.addScaledVector(tmp.set(q.x, q.y, q.z), -s * h * 46).multiplyScalar(Math.exp(-h * 6.5)); }
      else if (M === 'swirl') { const i = B.slot, g = i % 2, A = i / N * 6.2832 * 2 + this.t * (g ? .75 : -.55), R = g ? .84 : .5; a.set(Math.cos(A) * V.x * R * .92, Math.sin(A) * V.y * R * .92, Math.sin(A * 2 + i) * .8); v.addScaledVector(a.sub(x), h * 14).multiplyScalar(Math.exp(-h * 4)); B.w.addScaledVector(tmp.set(.5, .8, 1.4), h * 2.2).multiplyScalar(Math.exp(-h * 1.6)); }
      else if (M === 'ball') { const i = B.slot, y = 1 - (i + .5) / N * 2, R = Math.sqrt(1 - y * y), A = i * 2.39996 + this.t * .5, S = 3.05; a.set(Math.cos(A) * R * S, y * S, Math.sin(A) * R * S); q.setFromUnitVectors(Z, tmp.copy(a).normalize()); v.addScaledVector(a.sub(x), h * 24).multiplyScalar(Math.exp(-h * 6)); q.multiply(tq.copy(B.q).conjugate()); const s = q.w < 0 ? -1 : 1; B.w.addScaledVector(tmp.set(q.x, q.y, q.z), s * h * 40).multiplyScalar(Math.exp(-h * 6)); }
      else { v.y -= h * 15; v.multiplyScalar(Math.exp(-h * .12)); B.w.multiplyScalar(Math.exp(-h * .5)); for (const s of B.balls) { this.wall(B, s, 0, 1, 0, s.p.y - s.r + V.y); this.wall(B, s, 1, 0, 0, s.p.x - s.r + V.x); this.wall(B, s, -1, 0, 0, V.x - s.p.x - s.r); this.wall(B, s, 0, 0, 1, s.p.z - s.r + 1.7); this.wall(B, s, 0, 0, -1, 1.5 - s.p.z - s.r); } }
      // the cursor is a ball too
      if (H.on > .3 && this.held === null) for (const s of B.balls) { n.copy(s.p).sub(H.p); const l = n.length(), pen = s.r + .62 - l; if (pen > 0) { n.divideScalar(l || 1); rel.copy(H.v).sub(v); const push = pen * 42 * h + Math.max(0, rel.dot(n)) * .34; this.hit(B, s, n, push); } }
    }
    if (M !== 'build') for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const A = this.all[i], B = this.all[j], R = A.R + B.R; if (A.x.distanceToSquared(B.x) > R * R) continue;
      for (const s of A.balls) for (const e of B.balls) { n.copy(e.p).sub(s.p); const l2 = n.lengthSq(), k = s.r + e.r; if (l2 >= k * k) continue; const l = Math.sqrt(l2) || 1e-3, pen = k - l; n.divideScalar(l); r1.copy(s.p).addScaledVector(n, s.r).sub(A.x); r2.copy(e.p).addScaledVector(n, -e.r).sub(B.x);
        rel.copy(B.v).add(tmp.crossVectors(B.w, r2)).sub(A.v).sub(tmp.crossVectors(A.w, r1)); const vn = rel.dot(n), J = (Math.max(0, -vn) * 1.05 + Math.min(pen, .25) * 9) * .24; tmp.copy(n).multiplyScalar(J); rel.addScaledVector(n, -vn).multiplyScalar(-.045); tmp.add(rel);
        B.v.add(tmp); B.w.addScaledVector(rel.crossVectors(r2, tmp), 1 / B.I * .6); tmp.negate(); A.v.add(tmp); A.w.addScaledVector(rel.crossVectors(r1, tmp), 1 / A.I * .6); } }
    for (const B of this.all) { const sp = B.v.length(); if (sp > 26) B.v.multiplyScalar(26 / sp); const ws = B.w.length(); if (ws > 9) B.w.multiplyScalar(9 / ws); B.x.addScaledVector(B.v, h); const w = B.w; q.set(w.x * h * .5, w.y * h * .5, w.z * h * .5, 0).multiply(B.q); B.q.set(B.q.x + q.x, B.q.y + q.y, B.q.z + q.z, B.q.w + q.w).normalize(); }
  }
  hit(B, s, n, J) { tmp.copy(n).multiplyScalar(J); B.v.add(tmp); r1.copy(s.p).sub(B.x); B.w.addScaledVector(r2.crossVectors(r1, tmp), .8 / B.I); }
  wall(B, s, x, y, z, d) { if (d >= 0) return; n.set(x, y, z); r1.copy(s.p).addScaledVector(n, -s.r).sub(B.x); rel.copy(B.v).add(tmp.crossVectors(B.w, r1)); const vn = rel.dot(n), J = (Math.max(0, -vn) * 1.22 + Math.min(-d, .3) * 7) * .4; tmp.copy(n).multiplyScalar(J); rel.addScaledVector(n, -vn).multiplyScalar(-.09); tmp.add(rel); B.v.add(tmp); B.w.addScaledVector(rel.crossVectors(r1, tmp), .6 / B.I); }
}
const tq = new T.Quaternion(), tmp2 = new T.Sphere();
