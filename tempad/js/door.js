// The door: one thick amber pane. A line of light rises, opens sideways, and a stack of bright edges closes up into glass.
// The place behind it is drawn through the frame itself, as if you stood near a doorway, so it always fills the opening and moves with you.
import * as T from './three.min.js';
import { clamp, smooth } from './core.js';

const W = 2.06, H = 3.22, LOW = .05, R = .13, DEEP = .17; export const DOOR = { half: W / 2, low: LOW, high: LOW + H };
const plan = (g = 0) => { const s = new T.Shape(), a = W / 2 + g, y0 = LOW - g, y1 = LOW + H + g, r = R + g; s.moveTo(-a + r, y0); s.lineTo(a - r, y0); s.absarc(a - r, y0 + r, r, -Math.PI / 2, 0); s.lineTo(a, y1 - r); s.absarc(a - r, y1 - r, r, 0, Math.PI / 2); s.lineTo(-a + r, y1); s.absarc(-a + r, y1 - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, y0 + r); s.absarc(-a + r, y0 + r, r, Math.PI, Math.PI * 1.5); return s; };
const F = n => n.toFixed(4), SAMPLE = `uniform sampler2D uTex;uniform mat4 uM;uniform float uMode;vec2 where(vec2 p){if(uMode<.5)return vec2(p.x/${F(W)}+.5,(p.y-${F(LOW)})/${F(H)});vec4 q=uM*vec4(p,0.,1.);return q.xy/q.w*.5+.5;}`;

const VERT = 'varying vec3 l,ln,vn,vp;void main(){l=position;ln=normal;vn=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);vp=p.xyz;gl_Position=projectionMatrix*p;}';
const FRAG = /* glsl */`${SAMPLE}
uniform float uMilk,uFlat,uT;uniform vec3 uEye;varying vec3 l,ln,vn,vp;
const vec2 C=vec2(0.,${F(LOW + H / 2)}),S=vec2(${F(W / 2)},${F(H / 2)});const vec3 A=vec3(1.,.38,.055),A2=vec3(1.,.53,.15);
float sd(vec2 p){vec2 q=abs(p-C)-S+${F(R)};return length(max(q,0.))+min(max(q.x,q.y),0.)-${F(R)};}
float hs(float n){return fract(sin(n)*43758.5453);}float ns(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hs(i),hs(i+1.),f);}
void main(){
  float on=1.-uFlat;vec3 n=normalize(vn),v=normalize(-vp);if(!gl_FrontFacing)n=-n;float fr=pow(1.-clamp(abs(dot(n,v)),0.,1.),3.);
  if(abs(ln.z)<.72){float t=abs(l.y-C.y)/S.y;float b=.55+.45*ns(l.y*5.+l.x*7.+uT*.4);float core=smoothstep(.09,.0,abs(l.z));vec3 c=mix(A*.75,A2*1.25,core*.6+fr*.4)*(.7+b*.8);gl_FragColor=vec4(c*mix(1.,.2,uFlat),1.);return;}
  float e=-sd(l.xy);vec2 q=abs(l.xy-C)-S+${F(R)},g=(q.x>0.&&q.y>0.)?normalize(q):(q.x>q.y?vec2(1.,0.):vec2(0.,1.));g*=sign(l.xy-C);
  float k=pow(max(1.-e/.30,0.),2.)*.115*on;vec2 rip=vec2(sin(l.y*3.1+uT*.7),cos(l.x*2.7+l.y*1.3-uT*.5))*.0035*on;
  vec3 c;c.r=textureLod(uTex,where(l.xy-g*k*.90+rip),0.).r;c.g=textureLod(uTex,where(l.xy-g*k+rip),0.).g;c.b=textureLod(uTex,where(l.xy-g*k*1.10+rip),0.).b;vec3 soft=textureLod(uTex,where(l.xy-g*k),5.).rgb;
  vec3 rd=normalize(l-uEye);rd=refract(rd,vec3(0.,0.,sign(uEye.z)),.70);vec2 st=rd.xy/max(abs(rd.z),.2);float ec=0.,wall=0.; // the edges again, seen through the thickness of the glass
  for(int i=1;i<=3;i++){float d=float(i)/3.;float ei=-sd(l.xy+st*${F(DEEP)}*d*1.5);float w=.006+.004*d;ec+=smoothstep(w,w*.25,abs(ei-.015))*(1.15-d*.25);wall=max(wall,smoothstep(.012,-.004,ei));}
  c*=mix(vec3(1.),vec3(1.05,.88,.68),.42*on);c+=A*(soft*.12+.018)*on;
  vec3 fog=A*(.30+.16*ns(l.y*3.-uT*.8)+.5*pow(max(0.,1.-abs(fract(l.y*.7-uT*.45)-.5)*6.),2.))+soft*A2*.6;fog+=A*.10*step(.5,fract(l.y*26.));c=mix(c,fog,uMilk);
  c=mix(c,A*(.75+.5*ns(l.y*4.+uT*.3)),wall*.8*on);c+=mix(A,A2,.35)*ec*.85*on;c+=(A*exp(-e*8.)*.42+A2*smoothstep(.014,.004,e)*1.0)*on;
  vec3 r=reflect(-v,n);float pane=smoothstep(.06,.0,abs(r.x*.8+r.y*.55-.42+.05*sin(uT*.2))-.05)+.5*smoothstep(.03,.0,abs(r.x*.8+r.y*.55-.60)-.02);c+=vec3(1.,.86,.66)*(fr*.20+pane*.05)*on;
  gl_FragColor=vec4(c,1.);}`;

export class Door {
  constructor(tex) {
    const G = this.group = new T.Group(); this.u = { uTex: { value: tex }, uM: { value: new T.Matrix4() }, uMode: { value: 0 }, uMilk: { value: 1 }, uFlat: { value: 0 }, uT: { value: 0 }, uEye: { value: new T.Vector3(0, 1.6, 5) }, uGlow: { value: new T.Color('#ff9a3c') } }; this.open = 0; this.echo = -1; this.at = 0;
    const g = new T.ExtrudeGeometry(plan(), { depth: DEEP - .03, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelOffset: -.015, bevelSegments: 3, curveSegments: 14 }); g.translate(0, 0, -DEEP / 2 + .015); this.pane = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG })); G.add(this.pane);
    const line = (a, b) => { const s = plan(a), h = plan(a - b); s.holes.push(h); const q = new T.ExtrudeGeometry(s, { depth: .008, bevelEnabled: false, curveSegments: 14 }); q.translate(0, 0, -.004); return q; }, og = line(.012, .016), mat = () => new T.MeshBasicMaterial({ color: 0, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
    this.rings = Array.from({ length: 7 }, () => { const m = new T.Mesh(og, mat()); m.visible = false; G.add(m); return m; }); this.stack = Array.from({ length: 8 }, () => { const m = new T.Mesh(og, mat()); m.visible = false; G.add(m); return m; });
    // light thrown across the desk, taken from the picture itself
    this.su = { uTex: this.u.uTex, uM: this.u.uM, uMode: this.u.uMode, uK: { value: 0 } }; const f = new T.PlaneGeometry(6.4, 4.6, 1, 1); f.rotateX(-Math.PI / 2); f.translate(0, .006, 2.3);
    this.spill = new T.Mesh(f, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.su, vertexShader: 'varying vec3 l;void main(){l=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `${SAMPLE}uniform float uK;varying vec3 l;void main(){float w=1.+l.z*.34,x=l.x/w;vec3 c=textureLod(uTex,clamp(where(vec2(clamp(x,-.95,.95),.35+l.z*.7)),.02,.98),mix(3.,6.,clamp(l.z*.5,0.,1.))).rgb;float a=smoothstep(1.06+l.z*.14,.98-l.z*.16,abs(x))*exp(-l.z*.82)*smoothstep(4.6,2.6,l.z);float lip=exp(-l.z*9.)*smoothstep(1.06,.9,abs(x));gl_FragColor=vec4((c*.42*vec3(1.05,.9,.7)+vec3(1.,.47,.10)*.10)*a*uK+vec3(1.,.5,.12)*lip*uK*.7,1.);}` })); G.add(this.spill);
    this.set(0); G.visible = false;
  }
  set(v) { // 0 nothing, 1 a pane
    this.open = v; this.group.visible = v > .001; const up = 1 - Math.pow(1 - clamp(v / .34), 4), out = clamp((v - .30) / .36), wd = out <= 0 ? 0 : 1 - Math.pow(1 - out, 4); const mid = LOW + H / 2, sy = Math.max(.001, up), sx = Math.max(.007, wd); this.pane.scale.set(sx, sy, .12 + .88 * smooth(.5, .85, v)); this.pane.position.y = mid - mid * sy; this.pane.visible = v > .002;
    this.stack.forEach((m, i) => { const s = i < 4 ? -1 : 1, j = i % 4, k = clamp((v - .22 - j * .05) / .58), q = 1 - Math.pow(1 - k, 3), a = v < 1 ? smooth(0, .15, k) * (1 - smooth(.82, 1, k)) : 0; m.visible = a > .004; const big = 1 + (1 - q) * (.10 + j * .07); m.scale.set(big * Math.max(.02, 1 - Math.pow(1 - clamp((v - .24 - j * .03) / .36), 3)), big * sy, 1); m.position.set(0, mid - mid * big * sy, s * (DEEP / 2 + (1 - q) * (.22 + j * .34))); m.material.color.setRGB(1, .47, .10).multiplyScalar(a * (1.15 - j * .2)); });
    this.u.uMilk.value = 1 - smooth(.66, 1, v); this.su.uK.value = smooth(.2, 1, v);
  }
  ripple() { this.echo = 0; }
  step(dt, t, cam) {
    this.u.uT.value = t; if (this.echo >= 0) { this.echo += dt; this.rings.forEach((m, i) => { const k = this.echo * 1.15 - i * .12, a = k > 0 && k < 1 ? Math.sin(k * Math.PI) * Math.pow(1 - i / 8, 1.3) : 0; m.visible = a > .004; const e = 1 - Math.pow(1 - clamp(k), 3), s = 1 + e * (.02 + i * .05); m.position.set(0, (LOW + H / 2) * (1 - s), (i % 2 ? -1 : 1) * (DEEP / 2 + e * (.12 + i * .16))); m.scale.set(s, s, 1); m.material.color.setRGB(1, .47, .10).multiplyScalar(a * 1.15); }); if (this.echo > 2.4) this.echo = -1; }
    if (cam) { this.group.updateMatrixWorld(true); this.u.uM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(this.group.matrixWorld); this.u.uEye.value.setFromMatrixPosition(cam.matrixWorld); this.group.worldToLocal(this.u.uEye.value); }
  }
}

// Where to stand on the far side while you are still in the room. From a distance the eye is pulled up to the frame; close to it the two agree exactly.
const HOLD = .95; export function through(cam2, eye, near = 2.5, rise = 0, side = 0) {
  const z = eye.z * near / Math.pow(Math.pow(eye.z, 6) + Math.pow(near, 6), 1 / 6), k = z / eye.z, far = smooth(HOLD, near * 1.4, eye.z), y = 1.66 + (eye.y - 1.66) * k + rise * far, x = eye.x * k * (1 - .72 * far) + side * far; cam2.matrixWorld.makeTranslation(x, y, z); cam2.matrixWorldInverse.copy(cam2.matrixWorld).invert();
  const n = z * .97, s = n / z; cam2.projectionMatrix.makePerspective((-W / 2 - x) * s, (W / 2 - x) * s, (LOW + H - y) * s, (LOW - y) * s, n, 400); cam2.projectionMatrixInverse.copy(cam2.projectionMatrix).invert();
}
export const framed = eye => eye.z > HOLD;

// Cut a camera's view at a plane, so nothing between you and the door gets into the picture beyond it
const pl = new T.Plane(), v4 = new T.Vector4(), q = new T.Vector4();
export function clipAt(cam, normal, point) {
  pl.setFromNormalAndCoplanarPoint(normal, point).applyMatrix4(cam.matrixWorldInverse); v4.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); if (v4.w > -.14) return; const m = cam.projectionMatrix.elements;
  q.x = (Math.sign(v4.x) + m[8]) / m[0]; q.y = (Math.sign(v4.y) + m[9]) / m[5]; q.z = -1; q.w = (1 + m[10]) / m[14]; v4.multiplyScalar(2 / v4.dot(q)); m[2] = v4.x; m[6] = v4.y; m[10] = v4.z + 1; m[14] = v4.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
}
