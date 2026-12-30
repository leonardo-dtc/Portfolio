// Reads the sculpted figures: gzipped, delta-coded numbers, one file per chapter.
import * as T from './three.min.js';
let F = null;
export async function loadFigs(name) {
  const raw = atob((await import(`./${name}.js`)).default), z = new Uint8Array(raw.length); for (let i = 0; i < z.length; i++) z[i] = raw.charCodeAt(i);
  const buf = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const b = new Uint8Array(buf), jl = new DataView(buf).getUint32(0, true), m = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + jl))), base = 4 + jl; F = F || {};
  const read = (o, n, d) => { let p = 0; for (let i = 0; i < n; i++) { const z = b[o + i] | b[o + n + i] << 8, q = (z >>> 1) ^ -(z & 1); p = (p + q) << 16 >> 16; d(i, p); } return o + n * 2; };
  for (const f in m) { F[f] = {}; for (const q of m[f]) {
    const p = new Float32Array(q.v * 3), h = new Float32Array(q.v), I = new Uint16Array(q.i); let o = base + q.o;
    for (let k = 0; k < 3; k++) o = read(o, q.v, (i, x) => { p[i * 3 + k] = x * q.s + q.lo[k]; }); o = read(o, q.v, (i, x) => { h[i] = x / 500; });
    for (let c = 0; c < 6; c++) o = read(o, q.i / 6, (i, x) => { I[i * 6 + c] = x + (c ? I[i * 6] : 0); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(q.v * 2), 2)); g.setAttribute('h', new T.BufferAttribute(h, 1)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeVertexNormals(); F[f][q.n] = g;
  } await 0; }
  return F;
}
// a figure as a group; mats: part name -> material (or null to leave a part out)
export function fig(name, mats) { const g = new T.Group(); g.parts = {}; for (const k in F[name]) { const m = mats[k] === undefined ? mats.all : mats[k]; if (!m) continue; const x = new T.Mesh(F[name][k], m); x.frustumCulled = false; g.add(x); g.parts[k] = x; } return g; }
