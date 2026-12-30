// Springs, noise, and the picture for each project.
import * as T from './three.min.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export class Spring { constructor(v = 0, k = 170, c = 14) { this.v = v; this.to = v; this.u = 0; this.k = k; this.c = c; } step(dt) { const n = Math.ceil(dt / .012), h = dt / n; for (let i = 0; i < n; i++) { this.u += ((this.to - this.v) * this.k - this.u * this.c) * h; this.v += this.u * h; } return this.v; } }
// Read a list of values along the page: at 0 the first, at 1 the second, holding a little at each stop
export const along = (list, p, hold = .16) => { const i = clamp(Math.floor(p), 0, list.length - 1), f = ss(hold, 1 - hold, p - i), a = list[i], b = list[Math.min(i + 1, list.length - 1)]; return Array.isArray(a) ? a.map((v, k) => mix(v, b[k], f)) : mix(a, b, f); };

// Anything drawn over the whole canvas: one triangle pair, one shader
export const pass = (frag, uniforms, x = {}) => { const s = new T.Scene(), m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;' + frag, ...x })); m.frustumCulled = false; s.add(m); s.u = uniforms; return s; };
export const target = (w, h, x = {}) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthBuffer: false, ...x });

const cache = {};
// DIVA has no finished screens yet, so its picture is drawn: four letters, one per player
function diva() { const c = document.createElement('canvas'); c.width = 1440; c.height = 900; const x = c.getContext('2d'); [['#ff4314', '#fff'], ['#17181c', '#fff'], ['#fff', '#17181c'], ['#c9ced8', '#17181c']].forEach((k, i) => { x.fillStyle = k[0]; x.fillRect(i * 360, 0, 361, 900); x.fillStyle = k[1]; x.font = '700 320px Hanken, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DIVA'[i], i * 360 + 180, 470); }); return new T.CanvasTexture(c); }
export function picture(n) { return cache[n] ||= (() => { const t = n === 'diva' ? diva() : new T.TextureLoader().load(`motion/img/${n}.jpg`); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; })(); }
