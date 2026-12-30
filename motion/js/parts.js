// Pieces of websites as toys: a cursor, a switch, a play button and so on, puffy and glossy.
import * as T from './three.min.js';

// corners rounded off
function poly(pts, r) { const s = new T.Shape(), n = pts.length, V = pts.map(p => new T.Vector2(...p)); for (let i = 0; i < n; i++) { const a = V[(i + n - 1) % n], b = V[i], c = V[(i + 1) % n], k = Array.isArray(r) ? r[i] : r, u = a.clone().sub(b), v = c.clone().sub(b), q = Math.min(k, u.length() / 2.1, v.length() / 2.1), p = b.clone().add(u.setLength(q)), e = b.clone().add(v.setLength(q)); i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y); s.quadraticCurveTo(b.x, b.y, e.x, e.y); } s.closePath(); return s; }
const rect = (w, h, r) => poly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], r * 1.75);
// share normals between faces that nearly line up, so the bevels look like one soft edge
function smooth(g, deg = 50) { const p = g.attributes.position, n = p.count, f = new Float32Array(n * 3), N = new Float32Array(n * 3), M = new Map(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), lim = Math.cos(deg / 57.3), key = i => `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`;
  for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); b.sub(a); c.sub(a); b.cross(c); for (let j = 0; j < 3; j++) { f[(i + j) * 3] = b.x; f[(i + j) * 3 + 1] = b.y; f[(i + j) * 3 + 2] = b.z; const k = key(i + j); (M.get(k) || M.set(k, []).get(k)).push(i + j); } }
  for (const l of M.values()) for (const i of l) { a.set(f[i * 3], f[i * 3 + 1], f[i * 3 + 2]); c.copy(a).normalize(); b.set(0, 0, 0); for (const j of l) { const x = f[j * 3], y = f[j * 3 + 1], z = f[j * 3 + 2], L = Math.hypot(x, y, z) || 1; if ((x * c.x + y * c.y + z * c.z) / L > lim) { b.x += x; b.y += y; b.z += z; } } b.normalize(); N[i * 3] = b.x; N[i * 3 + 1] = b.y; N[i * 3 + 2] = b.z; }
  g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.deleteAttribute('uv'); return g; }
const puff = (s, d = .3, b = .13, holes) => { if (holes) s.holes.push(...holes); let g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 7, curveSegments: 14 }); if (g.index) g = g.toNonIndexed(); g.translate(0, 0, -d / 2); return smooth(g); };
const pill = (l, r, x = 0, y = 0, z = 0, a = 0) => { const g = new T.CapsuleGeometry(r, l, 10, 22); g.rotateZ(a); g.translate(x, y, z); return g; };
const disc = (r, d, b, x = 0, y = 0, z = 0) => { const s = new T.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2); const g = puff(s, d, b); g.translate(x, y, z); return g; };
const both = f => [f(1), f(-1)];
const H = Math.PI / 2;

const heart = () => { const s = new T.Shape(); s.moveTo(0, -.82); s.bezierCurveTo(-.5, -.42, -.98, -.02, -.98, .42); s.bezierCurveTo(-.98, .98, -.28, 1.04, 0, .56); s.bezierCurveTo(.28, 1.04, .98, .98, .98, .42); s.bezierCurveTo(.98, -.02, .5, -.42, 0, -.82); return s; };
const CUR = [[-.62, 1.0], [-.62, -.82], [-.18, -.42], [.12, -1.08], [.44, -.94], [.15, -.29], [.72, -.25]];

// shape, colour number (0 the piece's own, 1 its partner), and the balls that stand in for it when things collide
export const PARTS = {
  cursor: { m: [[() => puff(poly(CUR, [.26, .26, .16, .22, .22, .16, .26]), .42, .1), 0]], b: [[-.36, .5, 0, .34], [-.3, 0, 0, .42], [.18, -.06, 0, .36], [.18, -.7, 0, .3]] },
  toggle: { m: [[() => puff(rect(1.96, 1.04, .5), .42, .2), 0], ...both(k => [() => disc(.37, .12, .06, .45, 0, k * .43), 1])], b: [[-.48, 0, 0, .52], [0, 0, 0, .52], [.48, 0, 0, .56]] },
  play: { m: [[() => disc(.88, .34, .2), 0], ...both(k => [() => { const g = puff(poly([[-.27, -.4], [.45, 0], [-.27, .4]], .13), .1, .05); g.translate(0, 0, k * .4); return g; }, 1])], b: [[-.4, 0, 0, .46], [.4, 0, 0, .46], [0, .4, 0, .46], [0, -.4, 0, .46]] },
  spin: { m: [[() => new T.TorusGeometry(.66, .23, 20, 64, Math.PI * 1.55), 0], [() => new T.SphereGeometry(.23, 22, 16).translate(.66, 0, 0), 0], [() => new T.SphereGeometry(.23, 22, 16).translate(.66 * Math.cos(Math.PI * 1.55), .66 * Math.sin(Math.PI * 1.55), 0), 0]], b: [0, 1, 2, 3, 4, 5].map(i => [.66 * Math.cos(i * .95), .66 * Math.sin(i * .95), 0, .27]) },
  bubble: { m: [[() => puff(poly([[-.95, -.45], [-.74, -.5], [-.66, -1.0], [.02, -.45], [.95, -.45], [.95, .75], [-.95, .75]], [.2, .14, .24, .2, .5, .5, .5]), .5, .11), 0], ...[-1, 0, 1].flatMap(i => both(k => [() => new T.SphereGeometry(.13, 18, 12).translate(i * .44, .15, k * .36), 1]))], b: [[-.5, .15, 0, .55], [0, .15, 0, .55], [.5, .15, 0, .55]] },
  hash: { m: [[() => pill(1.5, .17, -.32, 0, 0, -.12), 0], [() => pill(1.5, .17, .32, 0, 0, -.12), 0], [() => pill(1.5, .17, 0, .34, 0, H), 0], [() => pill(1.5, .17, 0, -.34, 0, H), 0]], b: [[-.32, .34, 0, .4], [.32, .34, 0, .4], [-.32, -.34, 0, .4], [.32, -.34, 0, .4], [0, .8, 0, .2], [0, -.8, 0, .2], [.8, 0, 0, .2], [-.8, 0, 0, .2]] },
  tick: { m: [[() => puff(rect(1.5, 1.5, .36), .42, .2), 0], ...both(k => [() => { const g = puff(poly([[-.44, .04], [-.29, .19], [-.09, -.02], [.31, .4], [.46, .25], [-.09, -.34]], .05), .1, .05); g.translate(0, 0, k * .42); return g; }, 1])], b: [[-.38, .38, 0, .4], [.38, .38, 0, .4], [-.38, -.38, 0, .4], [.38, -.38, 0, .4]] },
  plus: { m: [[() => puff(poly([[-.27, .84], [-.27, .27], [-.84, .27], [-.84, -.27], [-.27, -.27], [-.27, -.84], [.27, -.84], [.27, -.27], [.84, -.27], [.84, .27], [.27, .27], [.27, .84]], [.24, .06, .24, .24, .06, .24, .24, .06, .24, .24, .06, .24]), .3, .14), 0]], b: [[0, 0, 0, .36], [.55, 0, 0, .3], [-.55, 0, 0, .3], [0, .55, 0, .3], [0, -.55, 0, .3]] },
  heart: { m: [[() => puff(heart(), .3, .22), 0]], b: [[-.45, .35, 0, .5], [.45, .35, 0, .5], [0, -.2, 0, .5]] },
  slider: { m: [[() => pill(1.9, .15, 0, 0, 0, H), 0], [() => new T.SphereGeometry(.4, 32, 22).translate(.35, 0, 0), 1]], b: [[-.9, 0, 0, .18], [-.45, 0, 0, .18], [.35, 0, 0, .42], [.95, 0, 0, .18]] },
  page: { m: [[() => puff(rect(2.1, 1.56, .26), .26, .13), 0], ...both(k => [() => { const g = puff(rect(1.8, .84, .12), .06, .03); g.translate(0, -.18, k * .25); return g; }, 1]), ...[0, 1, 2].flatMap(i => both(k => [() => new T.SphereGeometry(.085, 14, 10).translate(-.78 + i * .25, .5, k * .27), 1]))], b: [[-.6, .32, 0, .42], [.6, .32, 0, .42], [-.6, -.32, 0, .42], [.6, -.32, 0, .42], [0, 0, 0, .45]] },
};
const made = {};
export const geo = (k, i) => (made[k + i] ||= PARTS[k].m[i][0]());
