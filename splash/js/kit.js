// Things the six scenes share: camera paths, live tubes, cloth, streaks, rock and brushed backgrounds.
import * as T from './three.min.js';
import { ink, V, clamp, mix, ss, ease, rng, G } from './ink.js';
export * from './ink.js';
export { T };

export const mesh = (g, m, x = 0, y = 0, z = 0, p) => { const a = new T.Mesh(g, m); a.position.set(x, y, z); a.frustumCulled = false; p && p.add(a); return a; };
export const group = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); p && p.add(g); return g; };
const a3 = V(), b3 = V(), c3 = V(), q4 = new T.Quaternion();

/* camera keys: { p, pos, at, fov, n, roll }. It eases into each key and rests there a little. n: how wide a view the key needs, as width / height */
const tall = (keys, aspect) => aspect > .98 ? keys : (keys.T ||= keys.map(k => k.tall ? { ...k, ...k.tall } : k)); // a key may keep another place for panels taller than wide
export function shoot(cam, keys, p, aspect, sway = 0, sx = 0, sy = 0) {
  keys = tall(keys, aspect);
  let i = 0; while (i < keys.length - 2 && p >= keys[i + 1].p) i++; const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], cut = b.cut, f = cut ? 0 : ss(.06, .94, (p - a.p) / Math.max(1e-4, b.p - a.p)), g = k => mix(a[k], b[k], f), L = (k, o) => o.set(...a[k]).lerp(b3.set(...b[k]), f);
  const drift = a.drift; L('pos', cam.position); L('at', a3); if (drift) { const d = cut ? (p - a.p) / (b.p - a.p) : (1 - f) * clamp((p - a.p) / (b.p - a.p)); cam.position.x += drift[0] * d; cam.position.y += drift[1] * d; cam.position.z += drift[2] * d; }
  const fov = mix(a.fov ?? 32, cut ? a.fov ?? 32 : b.fov ?? 32, f), n = mix(a.n ?? .9, cut ? a.n ?? .9 : b.n ?? .9, f), t = Math.tan(fov * Math.PI / 360) * Math.max(1, n / aspect);
  cam.up.set(0, 1, 0); cam.lookAt(a3); const d = cam.position.distanceTo(a3); if (sway) { c3.set(sx, sy, 0).applyQuaternion(cam.quaternion).multiplyScalar(d * sway); cam.position.add(c3); cam.lookAt(a3); }
  const r = mix(a.roll || 0, cut ? a.roll || 0 : b.roll || 0, f); if (r) cam.rotateZ(r); cam.fov = Math.atan(t) * 360 / Math.PI; cam.aspect = aspect; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return i;
}
export const camera = (near = .05, far = 2000) => new T.PerspectiveCamera(32, 1.6, near, far);
// where a point of the panel (-1..1) lies on a plane facing the camera through `at`
export const reach = (cam, x, y, at, o = V()) => { const d = a3.copy(at).sub(cam.position), f = cam.getWorldDirection(b3), k = d.dot(f), h = Math.tan(cam.fov * Math.PI / 360) * k; return o.set(x * h * cam.aspect, y * h, -k).applyQuaternion(cam.quaternion).add(cam.position); };

/* ---------- tubes that are bent afresh every frame ---------- */
export class Tubes {
  constructor(n, seg, ring, mat, parent) {
    this.n = n; this.seg = seg; this.ring = ring; const vc = n * (seg + 1) * (ring + 1), I = []; this.P = new Float32Array(vc * 3); this.N = new Float32Array(vc * 3); this.U = new Float32Array(vc * 2); this.q = Array.from({ length: seg + 1 }, () => V()); this.r = new Float32Array(seg + 1);
    for (let t = 0; t < n; t++) for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) { const a = (t * (seg + 1) + i) * (ring + 1) + j, b = a + ring + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.P, 3)); g.setAttribute('normal', new T.BufferAttribute(this.N, 3)); g.setAttribute('uv', new T.BufferAttribute(this.U, 2)); g.setIndex(vc > 65535 ? new T.BufferAttribute(new Uint32Array(I), 1) : I); this.m = mesh(g, mat, 0, 0, 0, parent);
  }
  // f(t, out) gives the centre line, rad(t) the thickness
  set(k, f, rad) {
    const { seg, ring, q, P, N, U } = this; for (let i = 0; i <= seg; i++) { f(i / seg, q[i]); this.r[i] = rad(i / seg); }
    let len = 0, n = a3.set(.3, .2, 1).normalize(); const d = b3, b = c3;
    for (let i = 0; i <= seg; i++) { const p = q[i]; d.copy(q[Math.min(seg, i + 1)]).sub(q[Math.max(0, i - 1)]).normalize(); if (i) len += p.distanceTo(q[i - 1]); n.addScaledVector(d, -n.dot(d)); if (n.lengthSq() < 1e-6) n.set(d.y, d.z, d.x); n.normalize(); b.crossVectors(d, n);
      for (let j = 0; j <= ring; j++) { const a = j / ring * 6.28319, c = Math.cos(a), s = Math.sin(a), o = (k * (seg + 1) + i) * (ring + 1) + j, nx = n.x * c + b.x * s, ny = n.y * c + b.y * s, nz = n.z * c + b.z * s, r = this.r[i]; P[o * 3] = p.x + nx * r; P[o * 3 + 1] = p.y + ny * r; P[o * 3 + 2] = p.z + nz * r; N[o * 3] = nx; N[o * 3 + 1] = ny; N[o * 3 + 2] = nz; U[o * 2] = len; U[o * 2 + 1] = j / ring; } }
  }
  done() { const a = this.g.attributes; a.position.needsUpdate = a.normal.needsUpdate = a.uv.needsUpdate = true; }
}

/* ---------- cloth: points held together by length, moved by wind ---------- */
export class Cloth {
  constructor(nx, ny, w, h, mat, parent, shape = u => 1) {
    this.nx = nx; this.ny = ny; const n = nx * ny; this.x = new Float32Array(n * 3); this.o = new Float32Array(n * 3); this.pin = new Float32Array(n); this.C = []; const uv = new Float32Array(n * 2), I = [], id = (i, j) => j * nx + i;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = id(i, j), u = i / (nx - 1), v = j / (ny - 1); this.x[k * 3] = (u - .5) * w * shape(v); this.x[k * 3 + 1] = -v * h; this.x[k * 3 + 2] = .05 * Math.sin(u * 20); uv[k * 2] = u; uv[k * 2 + 1] = v; if (i < nx - 1 && j < ny - 1) I.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); }
    this.o.set(this.x); const add = (a, b, s) => { const X = this.x, d = Math.hypot(X[a * 3] - X[b * 3], X[a * 3 + 1] - X[b * 3 + 1]); this.C.push([a, b, d, s]); };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (i < nx - 1) add(id(i, j), id(i + 1, j), 1); if (j < ny - 1) add(id(i, j), id(i, j + 1), 1); if (i < nx - 1 && j < ny - 1) { add(id(i, j), id(i + 1, j + 1), .5); add(id(i + 1, j), id(i, j + 1), .5); } if (i < nx - 2) add(id(i, j), id(i + 2, j), .25); if (j < ny - 2) add(id(i, j), id(i, j + 2), .25); }
    const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.x, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals(); this.m = mesh(g, mat, 0, 0, 0, parent); this.t = 0;
  }
  // o: { pins(i,u,out), wind(x,y,z,t,out), g, balls:[[x,y,z,r]], damp }
  step(dt, o) {
    if (!(dt > 0)) return; dt = Math.min(dt, 1 / 30); const sub = 2, h = dt / sub, { x, o: q, nx, ny, C } = this, n = nx * ny, w = a3, p = b3, damp = Math.pow(o.damp ?? .985, h * 60);
    for (let s = 0; s < sub; s++) { this.t += h; const N = this.g.attributes.normal.array;
      for (let k = 0; k < n; k++) { const a = k * 3; if (k < nx) { o.pins(k, k / (nx - 1), p); x[a] = q[a] = p.x; x[a + 1] = q[a + 1] = p.y; x[a + 2] = q[a + 2] = p.z; continue; } o.wind(x[a], x[a + 1], x[a + 2], this.t, w); const f = Math.abs(w.x * N[a] + w.y * N[a + 1] + w.z * N[a + 2]) / (w.length() + 1e-4) * .8 + .2;
        const vx = (x[a] - q[a]) * damp, vy = (x[a + 1] - q[a + 1]) * damp, vz = (x[a + 2] - q[a + 2]) * damp; q[a] = x[a]; q[a + 1] = x[a + 1]; q[a + 2] = x[a + 2]; x[a] += vx + w.x * f * h * h; x[a + 1] += vy + (w.y * f - (o.g ?? 9)) * h * h; x[a + 2] += vz + w.z * f * h * h; }
      for (let it = 0; it < 5; it++) { for (const [a, b, L, st] of C) { const i = a * 3, j = b * 3, dx = x[j] - x[i], dy = x[j + 1] - x[i + 1], dz = x[j + 2] - x[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9, wa = a < nx ? 0 : 1, wb = b < nx ? 0 : 1; if (!(wa + wb)) continue; const k = (d - L) / d / (wa + wb) * st; if (wa) { x[i] += dx * k; x[i + 1] += dy * k; x[i + 2] += dz * k; } if (wb) { x[j] -= dx * k; x[j + 1] -= dy * k; x[j + 2] -= dz * k; } }
        if (o.balls) for (const [bx, by, bz, r] of o.balls) for (let k = nx; k < n; k++) { const a = k * 3, dx = x[a] - bx, dy = x[a + 1] - by, dz = x[a + 2] - bz, d = dx * dx + dy * dy + dz * dz; if (d < r * r) { const e = r / Math.sqrt(d + 1e-9) - 1; x[a] += dx * e; x[a + 1] += dy * e; x[a + 2] += dz * e; } }
        if (o.floor !== undefined) for (let k = nx; k < n; k++) if (x[k * 3 + 1] < o.floor) x[k * 3 + 1] = o.floor; } }
    this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals();
  }
}

/* ---------- streaks: many thin strokes, each a stretched diamond ---------- */
const dia = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, -.5, 0, .5, -.12, 0, .5, .15, 0, 0, .5, 0, -.5, .1, 0, -.5, -.17, 0]), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(12), 2)); g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]); return g; })();
export const flat = (col, black, x = {}) => ink({ col, line: 0, solid: black ? -9 : 99, add: 0, out: x.out ?? 0, side: T.DoubleSide, ...x });
export class Marks {
  constructor(n, mat, parent, geo = dia) { this.n = n; this.m = new T.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; parent && parent.add(this.m); this.o = new T.Object3D(); const z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) this.m.setMatrixAt(i, z); }
  // a stroke at p along direction d, facing the camera
  put(i, p, d, w, l, cam) { const o = this.o; if (w <= 0 || l <= 0) { o.matrix.makeScale(0, 0, 0); this.m.setMatrixAt(i, o.matrix); return; } a3.copy(d).normalize(); b3.copy(cam.position).sub(p); b3.addScaledVector(a3, -b3.dot(a3)).normalize(); c3.crossVectors(a3, b3); o.matrix.makeBasis(c3.multiplyScalar(w), a3.multiplyScalar(l), b3); o.matrix.setPosition(p); this.m.setMatrixAt(i, o.matrix); }
  solid(i, p, e, s) { const o = this.o; o.position.copy(p); o.rotation.set(e.x, e.y, e.z); o.scale.setScalar(s); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); }
  done() { this.m.instanceMatrix.needsUpdate = true; }
}

/* ---------- broken stone ---------- */
const H3 = (i, j, k) => { const n = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return n - Math.floor(n); };
export const noise3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = x - i, b = y - j, c = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c); return mix(mix(mix(H3(i, j, k), H3(i + 1, j, k), a), mix(H3(i, j + 1, k), H3(i + 1, j + 1, k), a), b), mix(mix(H3(i, j, k + 1), H3(i + 1, j, k + 1), a), mix(H3(i, j + 1, k + 1), H3(i + 1, j + 1, k + 1), a), b), c); };
export const crag = (x, y, z) => { // blocky strata with cracks
  let v = 0, a = 1, f = 1; for (let i = 0; i < 4; i++) { const n = noise3(x * f, y * f * 1.0, z * f); v += a * (i < 2 ? Math.round(n * 5) / 5 * .7 + n * .3 : 1 - Math.abs(2 * n - 1)); a *= .48; f *= 2.15; } return v / 1.9; };
export function rocky(g, amp, fr = 1, seed = 0, along) { const p = g.attributes.position, n = g.attributes.normal, d = V(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (crag(x * fr + seed, y * fr, z * fr) - .5) * amp; if (along) d.set(...along); else d.set(n.getX(i), n.getY(i), n.getZ(i)); p.setXYZ(i, x + d.x * k, y + d.y * k, z + d.z * k); } g.computeVertexNormals(); return g; }
export const boulder = (r, d, seed) => { const g = new T.IcosahedronGeometry(r, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = a3.fromBufferAttribute(p, i), k = .72 + .5 * noise3(v.x / r * 1.3 + seed, v.y / r * 1.3, v.z / r * 1.3); p.setXYZ(i, v.x * k, v.y * k * .8, v.z * k); } g.computeVertexNormals(); return g; };

/* ---------- a painted backdrop: fs sets I (ink) and col from vUv ---------- */
export const backdrop = (parent, u, fs, fh = '') => { const m = mesh(new T.PlaneGeometry(2, 2), ink({ screen: true, line: 0, solid: 99, out: 0, depthTest: false, depthWrite: false, u, fh, fs: 'vec2 q=(vUv-.5)*vec2(uRes.x/uRes.y,1.);' + fs, id: 1 }), 0, 0, 0, parent); m.renderOrder = -99; return m; };
// long brush strokes: a is across, b along; k their number
export const BRUSH = `float strokes(float a,float b,float k){return N(vec2(a*k*.031,b*.045)).x*.55+N(vec2(a*k*.09+.3,b*.11)).y*.3+N(vec2(a*k*.21,b*.05+.7)).z*.15;}
float vor(vec2 p,out vec2 id){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=vec2(hash2(i+g+3.1),hash2(i+g+17.7)),r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;id=i+g;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}`;
export const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; };

/* ---------- a ribbon: a strip that always shows its broad side; f(t, out) gives its middle, wid(t) its half width, side(t, out) which way it is broad ---------- */
export class Ribbon {
  constructor(seg, mat, parent) { this.seg = seg; const n = (seg + 1) * 2, I = [], uv = new Float32Array(n * 2); this.P = new Float32Array(n * 3); for (let i = 0; i <= seg; i++) { uv.set([0, i / seg, 1, i / seg], i * 4); if (i < seg) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.P, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals(); this.m = mesh(g, mat, 0, 0, 0, parent); }
  set(f, wid, side) { const { seg, P } = this, s = V(), o = V(); for (let i = 0; i <= seg; i++) { f(i / seg, o); side(i / seg, s); const w = wid(i / seg); P.set([o.x - s.x * w, o.y - s.y * w, o.z - s.z * w, o.x + s.x * w, o.y + s.y * w, o.z + s.z * w], i * 6); } this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals(); }
}
/* Tove's scarf: from the neck, along the wind, waving more toward its end */
export class Scarf {
  constructor(parent, col = 2, len = 1.0, w = .062) { this.len = len; this.w = w; const m = ink({ hat: 'uv', hs: 7, S: 6, col, tone: [-.1, .42], rim: 0, side: T.DoubleSide }); this.r = [new Ribbon(26, m, parent), new Ribbon(20, m, parent)]; this.c = mesh(new T.TorusGeometry(.078, .036, 10, 22).rotateX(Math.PI / 2), m, 0, 0, 0, parent); }
  // at: the neck, in the parent's space; wind: which way it blows (its length is its strength)
  set(at, wind, t, k = 1) { this.c.position.set(at[0], at[1] + .035, at[2]); const d = V(...wind), L = Math.min(1.4, d.length()), f = d.clone().normalize(), s = V().crossVectors(f, V(0, 1, 0)); if (s.lengthSq() < .05) s.set(1, 0, 0); s.normalize(); const up = V().crossVectors(s, f); this.r.forEach((r, i) => r.set((u, o) => { const a = u * this.len * (i ? .74 : 1), dr = (1 - L) * a * .9; o.set(at[0], at[1] + .03, at[2]).addScaledVector(f, a * L + .06).addScaledVector(up, (Math.sin(u * 7 - t * 7 * (.4 + L) + i * 2) * .085 + Math.sin(u * 13 - t * 11 + i) * .02) * u * k + i * .04 * u); o.y -= dr * u; o.addScaledVector(s, Math.sin(u * 5 - t * 5 + i * 3) * .10 * u * k + (i - .5) * .05); }, u => this.w * (1 - .12 * u), (u, o) => o.copy(up).multiplyScalar(Math.cos(u * 5 - t * 5 + i)).addScaledVector(s, Math.sin(u * 5 - t * 5 + i)).normalize())); }
}
/* Tove, dressed: a figure with their colours on */
export const wear = (fig, name, x = {}, col = 2) => { const at = { hat: 'attr', hs: 38, bow: .2, ...x }; return fig(name, { skin: ink({ ...at, tone: [-.05, .55] }), hair: ink({ ...at, add: .72 }), coat: ink({ ...at, add: .20, tone: [-.04, .74] }), legs: ink({ ...at, add: .62 }), boots: ink({ ...at, add: .7 }), shirt: ink({ ...at, tone: [-.05, .60] }), fork: ink({ ...at, col, hs: 20, tone: [-.2, .4], out: 1.2 }), hat: ink({ ...at, add: .8 }) }); };
