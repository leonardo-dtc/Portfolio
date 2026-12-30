// Tools the worlds share: noise on the processor side, lit materials that fade into their own sky, drifting particles, still-water mirrors.
import * as T from './three.min.js';
import { NOISE, rng, clamp, mix } from './core.js';

const h = (x, y, z = 0) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 2147483647 ^ 1274126177); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; }, f = t => t * t * (3 - 2 * t);
export const noise = (x, y, z = 0) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = f(x - i), b = f(y - j), c = f(z - k), p = (o, q) => mix(mix(h(i, j + o, k + q), h(i + 1, j + o, k + q), a), 0, 0); return mix(mix(p(0, 0), p(1, 0), b), mix(p(0, 1), p(1, 1), b), c); };
export const fbm = (x, y, z = 0, o = 5) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y, z); x = x * 2.03 + 11.7; y = y * 2.03 + 5.3; z = z * 2.03 + 3.1; a *= .5; } return s; };

let id = 0;
// A physically lit material with some of its shader written here. sky: GLSL for vec3 sky(vec3 dir), which distance fades into.
export function lit(U, sky, o = {}, { head = '', vert = '', color = '', rough = '', metal = '', normal = '', emit = '', after = '', fog = 1 } = {}) {
  const m = new T.MeshStandardMaterial({ roughness: .9, metalness: 0, ...o }), key = 'w' + id++; m.customProgramCacheKey = () => key;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); const pre = `uniform float uT;varying vec3 wp;varying vec3 ln;varying vec3 lp;\n${NOISE}\n${head}\n`;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + pre).replace('#include <begin_vertex>', `#include <begin_vertex>\nlp=position;ln=normal;\n${vert}`).replace('#include <project_vertex>', `#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nwp=(modelMatrix*q).xyz;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + pre + `uniform float uFog;${sky}\nvec3 bumpy(vec3 n,float hh,float k){vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(hh)*r1+dFdy(hh)*r2);return normalize(abs(d)*n-g*k);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 V=normalize(wp-cameraPosition);float dist=length(wp-cameraPosition);${color}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${rough}`).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${metal}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${normal}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${emit}`)
      .replace('#include <fog_fragment>', `${after}\n${fog ? `{float ff=1.-exp(-pow(dist*uFog,1.5));vec3 fd=normalize(vec3(V.x,max(V.y,.015),V.z));gl_FragColor.rgb=mix(gl_FragColor.rgb,sky(fd),ff*${fog.toFixed(2)});}` : ''}`); };
  return m;
}
export function dome(U, sky, extra = 'c') { // the sky itself, always behind everything
  const m = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*50.,1.);gl_Position=p.xyww;gl_Position.z*=.999999;}', fragmentShader: `uniform float uT;varying vec3 d;${NOISE}\n${sky}\nvoid main(){vec3 D=normalize(d);vec3 c=sky(D);${extra === 'c' ? '' : extra}gl_FragColor=vec4(c,1.);}` })); m.frustumCulled = false; m.renderOrder = -10; return m;
}
// A sheet of ground, much finer near the middle than at the edges
export function ground(size, seg, hf, pow = 2.2) {
  const g = new T.PlaneGeometry(2, 2, seg, seg); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const w = v => Math.sign(v) * Math.pow(Math.abs(v), pow) * size, x = w(p.getX(i)), z = w(p.getZ(i)); p.setXYZ(i, x, hf(x, z), z); } g.computeVertexNormals(); return g;
}
// Drops, flakes, dust: they wrap round a box that follows the eye. streak > 0 draws lines along the motion.
export function drift(n, { box, vel, color, size = 3, streak = 0, alpha = 1, add = false, sway = 0, low = 0, near = .4 }, U) {
  const g = new T.BufferGeometry(), k = streak ? 2 : 1, s = new Float32Array(n * k * 3), e = new Float32Array(n * k), R = rng(n + 3); for (let i = 0; i < n; i++) { const a = [R(), R(), R()]; for (let j = 0; j < k; j++) { s.set(a, (i * k + j) * 3); e[i * k + j] = j; } } g.setAttribute('position', new T.BufferAttribute(s, 3)); g.setAttribute('e', new T.BufferAttribute(e, 1));
  const u = { ...U, uBox: { value: new T.Vector3(...box) }, uVel: { value: new T.Vector3(...vel) }, uCol: { value: new T.Color(color) }, uA: { value: alpha }, uS: { value: size }, uDrift: { value: new T.Vector3() } };
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, uniforms: u, vertexShader: `attribute float e;uniform vec3 uBox,uVel,uDrift;uniform float uS,uT;varying float a;void main(){vec3 s=position,o=cameraPosition,b=uBox;vec3 p=s*b+uDrift*(.7+.6*fract(s.x*37.+s.z*11.));${sway ? `p.x+=sin(uT*(.6+s.y)+s.z*40.)*${sway.toFixed(2)};p.z+=cos(uT*(.5+s.x)+s.y*40.)*${sway.toFixed(2)};` : ''}p=mod(p-o,b)-b*.5+o;${low ? `p.y=pow(fract(s.y*7.31+sin(uT*.3+s.x*9.)*.02),2.6)*${low.toFixed(2)}+.02;` : ''}${streak ? `p-=uVel*e*${streak.toFixed(4)};` : ''}vec4 q=viewMatrix*vec4(p,1.);float d=-q.z;a=smoothstep(${near.toFixed(2)},${(near * 3).toFixed(2)},d)*smoothstep(b.x*.5,b.x*.28,length(p.xz-o.xz))*(.45+.55*fract(s.z*91.))*${streak ? '(1.-e*.85)' : '1.'};gl_Position=projectionMatrix*q;gl_PointSize=clamp(uS*(.5+fract(s.x*71.))*projectionMatrix[1][1]*8./max(d,.3),1.,uS*7.);}`, fragmentShader: `uniform vec3 uCol;uniform float uA;varying float a;void main(){float k=a*uA;${streak ? '' : 'float r=length(gl_PointCoord-.5);k*=smoothstep(.5,.12,r);'}if(k<.004)discard;gl_FragColor=vec4(uCol,k);}` });
  const o = streak ? new T.LineSegments(g, m) : new T.Points(g, m); o.frustumCulled = false; o.u = u; o.step = (dt, w = 1) => u.uDrift.value.addScaledVector(u.uVel.value, dt * w); return o;
}
// Still water: draw the scene again from under the surface
export class Mirror {
  constructor(y, w, h, hide) { this.y = y; this.rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); this.cam = new T.PerspectiveCamera(); this.m = { value: new T.Matrix4() }; this.tex = { value: this.rt.texture }; this.hide = hide; this.F = new T.Matrix4().makeScale(1, -1, 1); }
  render(r, scene, cam, proj) { const c = this.cam; c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; const q = new T.Vector3().setFromMatrixPosition(cam.matrixWorld), look = new T.Vector3(0, 0, -1).transformDirection(cam.matrixWorld), up = new T.Vector3(0, 1, 0).transformDirection(cam.matrixWorld); q.y = 2 * this.y - q.y; look.y *= -1; up.y *= -1; c.matrixWorld.lookAt(q, q.clone().add(look), up); c.matrixWorld.setPosition(q); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.copy(proj); this.m.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); const was = this.hide.map(o => o.visible); this.hide.forEach(o => o.visible = false); const p = r.getRenderTarget(); r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); r.setRenderTarget(p); this.hide.forEach((o, i) => o.visible = was[i]); }
}
// Push a shape about with noise until it reads as stone
export function rough(g, amp, freq, { ledges = 0, seed = 0, flat = false } = {}) {
  const idx = g, p = idx.attributes.position; idx.computeVertexNormals(); const n = idx.attributes.normal.clone(); const seen = new Map();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), key = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`; let q = seen.get(key); if (!q) { const l = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) || 1, d = (fbm(x * freq + seed, y * freq * .7, z * freq + seed) - .48) * amp * 2 + (ledges ? (Math.abs(((y * ledges + fbm(x * .3 + seed, z * .3) * 2) % 1 + 1) % 1 - .5) - .25) * amp * .55 : 0); q = [x + n.getX(i) / l * d, y + n.getY(i) / l * d * .5, z + n.getZ(i) / l * d]; seen.set(key, q); } p.setXYZ(i, ...q); }
  const out = flat ? idx.toNonIndexed() : idx; out.computeVertexNormals(); return out;
}
export const sunlight = (scene, dir, color, k, size = 30, res = 2048) => { const l = new T.DirectionalLight(color, k); l.position.copy(dir).multiplyScalar(70); l.target.position.set(0, 0, -size * .5); l.castShadow = true; const c = l.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 1; c.far = 170; l.shadow.mapSize.set(res, res); l.shadow.bias = -.0006; l.shadow.normalBias = .06; l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; scene.add(l, l.target); return l; };
export const add = (scene, geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m; };
export { clamp, mix, rng, NOISE };
