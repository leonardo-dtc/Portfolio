// Shared by the five windows: the shape of each hole, and small builders
import * as T from './three.min.js';

export const TAU = Math.PI * 2, V = (x, y, z) => new T.Vector3(x, y, z), lin = h => new T.Color(h), CUT = { value: -1e6 }, PL = new T.Plane(V(0, 0, 1), 1e6), RED = '#ff4314';
export const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- the shape of each hole. Half its height is 1, half its width is a; g grows it outwards ---------- */
export const rect = (a, h, r, n = 9) => { const o = []; r = Math.min(r, a, h); [[a - r, h - r, 0], [r - a, h - r, 1], [r - a, r - h, 2], [a - r, r - h, 3]].forEach(([x, y, q]) => { for (let i = 0; i <= n; i++) { const k = (q + i / n) * TAU / 4; o.push([x + Math.cos(k) * r, y + Math.sin(k) * r]); } }); return o; };
export const HOLES = {
  tempad: (a, g) => rect(a + g, 1 + g, .09 + g),
  attic: (a, g) => Array.from({ length: 96 }, (_, i) => { const k = i / 96 * TAU, c = Math.cos(k), s = Math.sin(k), f = p => Math.sign(p) * Math.abs(p) ** (1 / 3.6); return [f(c) * (a + g), f(s) * (1 + g)]; }),
  music: (a, g) => rect(a + g, 1 + g, .3 + g),
  splash: (a, g, rough = .012) => { const o = [], w = a + g, h = 1 + g, S = [[-w, -h, w, -h], [w, -h, w, h], [w, h, -w, h], [-w, h, -w, -h]]; S.forEach(([x, y, u, v], q) => { const n = 46; for (let i = 0; i < n; i++) { const k = i / n, j = (rnd(i * 3 + q * 97 + g * 500) - .5) * rough * 2 + Math.sin(k * 9 + q) * rough * .6; o.push([x + (u - x) * k + (q % 2 ? j : 0), y + (v - y) * k + (q % 2 ? 0 : j)]); } }); return o; },
  four: (a, g, rough = .02) => HOLES.splash(a, g, rough),
  hours: (a, g) => { const o = [[-a - g, -1 - g], [a + g, -1 - g]]; for (let i = 0; i <= 48; i++) { const k = i / 48 * Math.PI; o.push([Math.cos(k) * (a + g), -.02 + Math.sin(k) * (1.02 + g)]); } return o; },
};
export const poly = p => new T.Shape(p.map(q => new T.Vector2(...q))), hollow = (out, inn) => { const s = poly(out); s.holes.push(new T.Path(inn.map(q => new T.Vector2(...q)))); return s; };
export const slab = (s, d, b = .015, seg = 3) => new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 10 });
export const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.frustumCulled = false; return o; };
export const VS = 'varying vec2 u;varying vec3 o,w;void main(){u=uv;o=position;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}';
export const flat = (frag, un = {}, x = {}) => new T.ShaderMaterial({ uniforms: { cut: CUT, ...un }, vertexShader: VS, fragmentShader: 'varying vec2 u;varying vec3 o,w;uniform float cut;' + frag, side: T.DoubleSide, ...x });
export const OUT = '\n#include <colorspace_fragment>\n}', back = (a, b, z = -7, s = 1) => mesh(new T.PlaneGeometry(26 * s, 18 * s), flat(`uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(.3,.72,u.y)),1.);${OUT}`, { a: { value: lin(a) }, b: { value: lin(b) } }), 0, 0, z);
