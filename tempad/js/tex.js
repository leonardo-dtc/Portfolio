// Surfaces painted once at start: oiled walnut, worn brass, green enamel, moulded legends, the studio that everything reflects.
import * as T from './three.min.js';
import { rng, NOISE, quad, flat } from './core.js';
import { figure, pose } from './minutes.js';

const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const texture = (c, srgb) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

// Bake a shader into a texture on the graphics card
function bake(renderer, w, h, frag, srgb = false, wrap = T.MirroredRepeatWrapping) {
  const rt = new T.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, wrapS: wrap, wrapT: wrap, anisotropy: 8, colorSpace: srgb ? T.SRGBColorSpace : T.NoColorSpace });
  const s = quad(NOISE + frag, {}); renderer.setRenderTarget(rt); renderer.render(s, flat); renderer.setRenderTarget(null); s.children[0].material.dispose(); return rt.texture;
}
// One plank, 3.6 by 1.8 on the device: arches of growth rings, long fibres, open pores
const PLANK = `vec4 plank(vec2 p){vec2 w=p+vec2(fbm3(p*vec2(.9,2.))*.5,(fbm(vec2(p.x*.7,p.y*1.3))-.5)*.34);float arch=length(vec2((w.x-1.1)*.20,(w.y-.62)*1.0));float r=arch*(11.+5.*n2(vec2(arch*5.,1.)))+fbm3(p*vec2(1.3,5.))*1.7;float f=fract(r);float ring=smoothstep(0.,.80,f)*(1.-smoothstep(.84,1.,f))*(.35+.65*h1(floor(r)));
  float fib=n2(vec2(p.x*5.,w.y*150.))*.55+n2(vec2(p.x*11.,w.y*330.))*.45;float wide=fbm(vec2(p.x*.8,w.y*4.)+3.);
  float pore=smoothstep(.80,.93,n2(vec2(p.x*17.+floor(w.y*260.)*.37,w.y*260.)))*smoothstep(.25,.8,ring*.6+fib*.5);return vec4(ring,fib,wide,pore);}`;
export const walnut = r => ({
  map: bake(r, 2048, 1024, `${PLANK}void main(){vec4 k=plank(u*vec2(3.6,1.8));vec3 c=mix(vec3(.098,.040,.0175),vec3(.036,.0135,.0065),k.x*.78);c*=.50+.98*k.y;c=mix(c,vec3(.155,.066,.027),smoothstep(.45,.8,k.z)*.34);c=mix(c,vec3(.010,.0045,.003),k.w*.75);c*=.74;gl_FragColor=vec4(c,1.);}`, true),
  bump: bake(r, 2048, 1024, `${PLANK}void main(){vec4 k=plank(u*vec2(3.6,1.8));gl_FragColor=vec4(vec3(.72+.10*k.y-.42*k.w-.05*k.x),1.);}`)
});
// red: brushed roughness and scratches, green: patches of tarnish, blue: height
export const metal = r => bake(r, 1024, 1024, `float scr(vec2 p,float a,float s){vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p;vec2 c=vec2(floor(q.x*3.+n2(vec2(floor(q.y*s)))*9.),floor(q.y*s));float h=h2(c);return step(.988,h)*smoothstep(.5,.1,abs(fract(q.y*s)-.5))*smoothstep(.0,.15,fract(q.x*3.+n2(vec2(floor(q.y*s)))*9.))*h;}
  void main(){vec2 p=u*4.;float g=0.;for(float i=0.;i<4.;i++)g+=n2(vec2(p.x*(3.+i*2.),p.y*(60.+i*70.))+i*9.)*.25;float t=fbm(p*1.6)*.7+fbm(p*6.+3.)*.3,s=scr(p,.2,120.)+scr(p,-.55,150.)+scr(p,1.1,170.)+scr(p,2.2,130.);gl_FragColor=vec4(clamp(.40+g*.22+t*.18-s*.2,0.,1.),smoothstep(.34,.74,t),clamp(.5+g*.08-s*.32,0.,1.),1.);}`, false, T.MirroredRepeatWrapping);
// The desk: a satin olive-brown lino, very fine, nothing to look at
export const desk = r => bake(r, 1024, 1024, `void main(){vec2 p=u*22.;float a=fbm(p*.5),b=n2(p*34.),c=n2(p*vec2(3.,60.));gl_FragColor=vec4(.45+.4*a,.5+.3*b+.2*c,a,1.);}`);

const F = (w, s) => `${w} ${s}px Jost, sans-serif`;
// A keycap face w by h (in thousandths). The same drawing presses the legend into the surface.
export function legend(w, h, draw, { ink = '#1d211b', cap = '#e9dcb9', seed = 1, px = 1000 } = {}) {
  const W = Math.round(w * px), H = Math.round(h * px), [c, x] = canvas(W, H), [b, y] = canvas(W, H), R = rng(seed * 77 + 5); x.fillStyle = cap; x.fillRect(0, 0, W, H); y.fillStyle = '#b0b0b0'; y.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { const v = R(); x.fillStyle = `rgba(${v > .55 ? '255,248,226' : '104,78,40'},${R() * .06})`; x.beginPath(); x.arc(R() * W, R() * H, R() * 12 * W / 200, 0, 7); x.fill(); }
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(110,80,36,.16)'); g.addColorStop(.25, 'rgba(110,80,36,0)'); g.addColorStop(.8, 'rgba(110,80,36,0)'); g.addColorStop(1, 'rgba(110,80,36,.2)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (const [k, col] of [[x, ink], [y, '#262626']]) { k.save(); k.translate(W / 2, H / 2); k.fillStyle = k.strokeStyle = col; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineCap = k.lineJoin = 'round'; draw(k, W, H); k.restore(); }
  return { map: texture(c, true), bump: texture(b) };
}
export const word = (t, size, weight = 700) => (g, W, H) => { g.font = F(weight, size * H); const m = g.measureText(t); g.fillText(t, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); };
export const longlat = (g, W, H) => { g.font = F(700, 100); const f = t => W * .88 / g.measureText(t).width * 100, z = Math.min(H * .40, f('LONGITUDE')); g.font = F(700, z); g.fillText('LONGITUDE', 0, -H * .215); g.fillText('LATITUDE', 0, H * .265); g.lineWidth = H * .038; g.lineCap = 'butt'; g.beginPath(); g.moveTo(-W * .44, 0); g.lineTo(W * .44, 0); g.stroke(); };
// Miss Minutes on the wide key, in line, the way the prop has her
export const plateArt = (g, W, H) => { const u = H * .0088, [c, x] = canvas(W, H); x.translate(W / 2, H / 2 + 47 * u); x.scale(u, u); figure(x, pose('key', 0, true), { body: '#000', white: '#000', ink: g.fillStyle, line: 2.1, erase: true }); g.drawImage(c, -W / 2, -H / 2); };
export function glow() { const [c, x] = canvas(128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return texture(c, true); }

// The studio: a dark warm room, one long overhead scrim, a strip to the left, a lamp to the right. Only ever seen in reflections.
export function studio(renderer) {
  const s = new T.Scene(), box = (w, h, x, y, z, col, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { c: { value: new T.Color(col).multiplyScalar(k) } }, transparent: true, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying vec2 u;void main(){vec2 a=1.-abs(u);gl_FragColor=vec4(c,smoothstep(0.,.55,a.x)*smoothstep(0.,.75,a.y));}' })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); return m; };
  s.add(new T.Mesh(new T.SphereGeometry(30, 24, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){float y=normalize(d).y;gl_FragColor=vec4(mix(vec3(.045,.028,.017),vec3(.095,.075,.052),smoothstep(-.2,.8,y)),1.);}' })));
  { const m = box(17, 2.1, 5.4, 6.7, -8.6, '#fff0d8', 7); m.rotateZ(.30); } box(9, 3, 1, 11, 1, '#ffeccc', 3.5); box(1.6, 8, -11, 4.5, 2.5, '#ffe2b8', 3.4); box(2.2, 2.2, 10.5, 4.2, -2.5, '#ffd09a', 8); box(14, 4.5, 0, 3.4, 11, '#fff0d6', 1.5); box(3, .35, -5, 2.2, -11, '#ffc98a', 3);
  const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, .010).texture; p.dispose(); return t;
}
