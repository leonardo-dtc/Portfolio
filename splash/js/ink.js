// The ink renderer. A scene is drawn once into two buffers (ink coverage, colour number and object
// number; normal and depth), then a second pass draws it as pen and ink on paper.
import * as T from './three.min.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const out = t => 1 - Math.pow(1 - clamp(t), 3), inout = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

/* ---------- noise: four smooth, tiling channels ---------- */
function noiseTexture() {
  const n = 256, d = new Uint8Array(n * n * 4), r = rng(7), per = [32, 16, 64, 128];
  for (let c = 0; c < 4; c++) {
    const acc = new Float32Array(n * n); let amp = 1, tot = 0;
    for (let o = 0; o < 3; o++) {
      const g = Math.min(256, per[c] << o), v = new Float32Array(g * g).map(() => r()), s = g / n;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const fx = x * s, fy = y * s, ix = fx | 0, iy = fy | 0; let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
        const a = v[iy * g + ix], b = v[iy * g + (ix + 1) % g], e = v[((iy + 1) % g) * g + ix], f = v[((iy + 1) % g) * g + (ix + 1) % g];
        acc[y * n + x] += amp * (a + (b - a) * tx + (e - a) * ty + (a - b - e + f) * tx * ty);
      }
      tot += amp; amp *= .5;
    }
    let lo = 1e9, hi = -1e9; for (const q of acc) { lo = Math.min(lo, q); hi = Math.max(hi, q); }
    for (let i = 0; i < n * n; i++) d[i * 4 + c] = clamp((acc[i] - lo) / (hi - lo)) * 255;
  }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const blank = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blank.needsUpdate = true;

// shared by every ink material; render() sets them for each scene
export const G = {
  uN: { value: null }, uSeed: { value: 0 }, uTime: { value: 0 }, uPx: { value: 1 }, uRes: { value: new T.Vector2(1, 1) },
  uL: { value: V(0, 1, 0) }, uSh: { value: blank }, uShM: { value: new T.Matrix4() }, uShOn: { value: 0 }, uShPass: { value: 0 }, uShB: { value: .003 }, uFog: { value: new T.Vector4(1e5, 2e5, 0, 0) }, uAmb: { value: .1 }, uHand: { value: new T.Vector4(0, 0, 0, 0) }, uSun: { value: 1 }, uLamp: { value: new T.Vector4(0, 0, 0, 0) }
};

export const HEAD = `
uniform sampler2D uN,uSh;uniform mat4 uShM;uniform vec3 uL;uniform vec2 uRes;uniform vec4 uFog,uHand;uniform float uSeed,uTime,uPx,uShOn,uShPass,uShB,uAmb,uSun;uniform vec4 uLamp;
float hash(float n){return fract(sin(n*91.3458+1.7)*47453.5453);}
float hash2(vec2 p){p=fract(p*vec2(.1031,.1030)+.013);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*1.7+p.y);}
vec4 N(vec2 p){return textureLod(uN,p,0.);}
`;
let ids = 0;

/* options: col colour number; tone [lo,hi] light where lines are thickest and gone; S line spacing in px; rag raggedness of
   shadow ends; brk breaks along a line; dash 0-1 share drawn as short dashes; line 0-1 share drawn as lines; solid tone where it fills black;
   hat 'pos' (planes along axis), 'uv' (lines along v), 'uv2' (lines along u), 'attr' (baked); hs scale of that coordinate; bow waviness;
   vs / fs shader code; u uniforms; out outline weight; rim reflected light */
export function ink(o = {}) {
  const u = { ...G, ...(o.u || {}), uCol: { value: o.col ?? 0 }, uId: { value: ((o.id ?? ++ids) * 37 % 251 + 2) / 255 }, uTone: { value: new T.Vector2(...(o.tone || [.02, .62])) }, uS: { value: o.S ?? 6 }, uRag: { value: o.rag ?? .3 }, uBrk: { value: o.brk ?? .35 }, uDash: { value: o.dash ?? 0 }, uLine: { value: o.line ?? 1 }, uSolid: { value: o.solid ?? .93 }, uAxis: { value: V(...(o.axis || [0, 1, 0])) }, uHs: { value: o.hs ?? 1 }, uBow: { value: o.bow ?? .4 }, uOut: { value: o.out ?? 1 }, uRim: { value: o.rim ?? .25 }, uAdd: { value: o.add ?? 0 }, uWh: { value: o.wh ?? 0 } };
  const hat = o.hat || 'pos', m = new T.ShaderMaterial({
    glslVersion: T.GLSL3, uniforms: u, side: o.side ?? T.FrontSide, depthTest: o.depthTest ?? true, depthWrite: o.depthWrite ?? true,
    vertexShader: HEAD + `
${hat === 'attr' ? 'in float h;' : ''}
out vec3 vN,vW,vO,vC;out vec2 vUv,vH;flat out float vI;
${o.vh || ''}
void main(){vec3 p=position,n=normal;vUv=uv;vI=0.;vO=position;vC=vec3(0.);float hh=0.;
${hat === 'attr' ? 'hh=h;' : ''}
#ifdef USE_INSTANCING
vI=float(gl_InstanceID)+1.;
#endif
mat4 M=modelMatrix;
${o.vs || ''}
#ifdef USE_INSTANCING
M=M*instanceMatrix;
#endif
vec4 w=M*vec4(p,1.);
${o.vw || ''}
vW=w.xyz;vN=mat3(M)*n;vH=vec2(hh,0.);gl_Position=${o.screen ? 'vec4(position.xy,.999999,1.)' : 'projectionMatrix*viewMatrix*w'};}`,
    fragmentShader: HEAD + `precision highp int;
in vec3 vN,vW,vO,vC;in vec2 vUv,vH;flat in float vI;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
uniform float uCol,uId,uS,uRag,uBrk,uDash,uLine,uSolid,uHs,uBow,uOut,uRim,uAdd,uWh;uniform vec2 uTone;uniform vec3 uAxis;
float shadow(vec3 w,vec3 n){if(uShOn<.5)return 1.;vec4 q=uShM*vec4(w+n*uShB*2.2,1.);vec3 c=q.xyz*.5+.5;if(c.x<.0||c.x>1.||c.y<0.||c.y>1.||c.z>1.)return 1.;float s=0.;vec2 e=1./vec2(textureSize(uSh,0));for(int i=0;i<4;i++){vec2 k=vec2(float(i&1)-.5,float(i>>1)-.5)*1.4;s+=step(c.z-uShB*.6,texture(uSh,c.xy+k*e).r);}return s*.25;}
// one family of pen lines. H.x runs across them, H.y along. Returns distance inside the ink, in pixels
float pen(vec2 H,float tone,float S,float dash){
  vec2 gd=vec2(dFdx(H.x),dFdy(H.x));float g=max(length(gd),1e-7),px=S*uPx,lv=log2(g*px),b=floor(lv),f=lv-b,sp=exp2(b);
  float x=H.x/sp,k=floor(x+.5),d=abs(x-k)*sp/g,wd=sp/g,od=mod(k,2.),r=hash(mod(k,977.));
  float brk=N(vec2(k*.137+.31,H.y)).x;
  float t=tone+(r-.5)*uRag+(brk-.5)*uBrk;
  float w=clamp(t,0.,1.2);w=(od>.5?w*(1.-f):w*(1.+f*.45));
  float ln=w*wd*.5-d;
  if(w<.09)ln=-4.;
  if(dash>0.){float gy=max(length(vec2(dFdx(H.y),dFdy(H.y))),1e-7),ly=log2(gy*px*2.6),by=floor(ly),L=exp2(by),y=H.y/L+r*7.,c=floor(y),fy=y-c,q=hash2(vec2(mod(k,611.),mod(c,733.)+b*3.)),on=step(q,(tone*1.25+.02)*(od>.5?1.-f:1.)),len=.35+.6*hash(q*77.);
    float dl=min(fy,len-fy)*L/gy,da=min(uPx*(.35+.75*q)*(.7+tone)-d,dl)*on-(1.-on)*4.;ln=mix(ln,da,step(.5,dash+(brk-.5)*.3-max(tone-.62,0.)*2.));}
  return ln;}
${o.fh || ''}
void main(){
  if(uShPass>.5){${o.shd || ''} o0=vec4(1.);o1=vec4(1.);return;}
  vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 vd=normalize(cameraPosition-vW);float nl=dot(n,uL),sh=shadow(vW,n),lit=clamp(nl,0.,1.)*sh*uSun+uAmb*(.55+.45*n.y),lamp=0.,nv=abs(dot(n,vd)),rim=1.-nv,tone,I=-9.,col=uCol,oid=uId,outl=uOut,solid=uSolid,line=uLine,dash=uDash,dep=${o.screen ? '900.' : 'length(cameraPosition-vW)'};
  vec2 H=${hat === 'uv' ? 'vUv*uHs' : hat === 'uv2' ? 'vUv.yx*uHs' : hat === 'attr' ? 'vec2(vH.x*uHs,(vO.x*.7+vO.z*.7+vO.y*.2)*.5)' : 'vec2(dot(vO,uAxis)*uHs,dot(vO,uAxis.yzx+uAxis.zxy*.6)*.3)'};
  if(uLamp.w>0.){vec3 lv=uLamp.xyz-vW;float ld=length(lv);float fall=1.-smoothstep(uLamp.w*.25,uLamp.w,ld);lamp=fall*(.25+.75*clamp(dot(n,lv/ld),0.,1.));lit=max(lit,lamp);}
  ${o.f0 || ''}
  H.x+=(N(H*vec2(.31,1.)*.7).y-.5)*uBow*.12*uHs;
  tone=1.-smoothstep(uTone.x,uTone.y,lit)-rim*rim*uRim+uAdd;
  ${o.fs || ''}
  float fg=smoothstep(uFog.x,uFog.y,dep);tone=mix(tone,uFog.z,fg*uFog.w);
  if(line>0.)I=max(I,pen(H,min(tone,1.)*line,uS,dash));
  // solid black, its edge broken up along the same lines
  float so=(tone-solid)+(N(vec2(H.x*3.1,H.y*.9)).z-.5)*.16;I=max(I,so*26.*uPx);
  ${o.fe || ''}
  if(uWh>.5)I=-I;
  o0=vec4(clamp(.5+I*.16/uPx,0.,1.),(col+.5)/16.,oid,outl*.5);
  o1=vec4(normalize((viewMatrix*vec4(n,0.)).xyz),dep);
}` }); return m;
}

/* ---------- full-screen passes ---------- */
const quad = new T.PlaneGeometry(2, 2), flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
export function pass(frag, uniforms, x = {}) {
  const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms, vertexShader: 'out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'in vec2 u;layout(location=0) out vec4 o;\n' + frag, ...x }), s = new T.Scene(), q = new T.Mesh(quad, m);
  q.frustumCulled = false; s.add(q); return { s, u: uniforms, m, draw(r, t) { r.setRenderTarget(t || null); r.render(s, flatCam); } };
}

const COMPOSE = `uniform sampler2D t0,t1,uN;uniform vec2 uRes;uniform float uSeed,uPx,uW,uScr,uGrain,uFlash;uniform vec3 pal[8];
vec4 N(vec2 p){return textureLod(uN,p,0.);}
void main(){
  vec2 P=gl_FragCoord.xy,q=P/uPx;vec2 so=vec2(fract(uSeed*.381),fract(uSeed*.617));
  // the hand: a slow wander and a small tremble, redrawn with each new seed
  vec2 w=(N(q/900.+so).xy-.5)*3.2+(N(q/170.+so.yx).zw-.5)*1.5;vec2 A=P+w*uPx;
  ivec2 hi=ivec2(uRes)-1;ivec2 c=clamp(ivec2(A),ivec2(0),hi);vec4 a=texelFetch(t0,c,0),b=texelFetch(t1,c,0);
  float press=.62+.75*N(q/260.+so.yx*.5).x;float R=uW*uPx*press;float e=0.,eb=0.,ow=a.a;
  for(int i=0;i<8;i++){float an=float(i)*.7854+.2;vec2 d=vec2(cos(an),sin(an))*R;ivec2 k=clamp(ivec2(A+d),ivec2(0),hi),l=clamp(ivec2(A-d),ivec2(0),hi);vec4 x=texelFetch(t0,k,0),y=texelFetch(t1,k,0);
    float m=step(.004,abs(x.b-a.b));
    if(i<4){vec4 z=texelFetch(t1,l,0);float cv=abs(y.w+z.w-2.*b.w)/b.w;m=max(m,smoothstep(.012,.035,cv));float nn=1.-dot(y.xyz,z.xyz);m=max(m,smoothstep(.35,.8,nn)*.9);}
    ow=max(ow,x.a);e+=m;eb+=step(.75,x.r);}
  e/=8.;eb/=8.;e*=ow*2.;
  float gr=N(q/90.).w;
  float ik=texture(t0,A/uRes).r;ik=smoothstep(.40,.60,ik+(N(q/60.+so).w-.5)*.05);
  float ol=smoothstep(.2,.42,e);
  // where both sides are black the line is scratched out in white instead
  float sc=smoothstep(.72,.95,eb)*step(.5,ik)*uScr;ik=mix(max(ik,ol),1.-smoothstep(.3,.5,e),step(.01,sc));
  int id=int(a.g*16.);vec3 col=pal[clamp(id,0,7)];vec3 inkc=pal[1];
  // ink is never quite even: pinholes in the black, a little tooth in the colour
  float pin=step(.965,N(q/37.+.2).w*.6+N(q/11.).z*.4)*uGrain;
  vec3 f=mix(col*(1.-.035*gr*uGrain*step(.5,float(id))),inkc+.035*gr*uGrain,ik*(1.-pin*.7));
  o=vec4(f,1.);}`;

export class Ink {
  constructor(renderer) {
    this.r = renderer; renderer.autoClear = true; G.uN.value = noiseTexture(); this.pool = {}; this.seed = 0;
    this.sh = new T.WebGLRenderTarget(1024, 1024, { count: 2, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); this.sh.depthTexture = new T.DepthTexture(1024, 1024); this.sh.depthTexture.type = T.UnsignedIntType;
    this.lcam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 10);
    this.c = pass(COMPOSE, { t0: { value: null }, t1: { value: null }, uN: G.uN, uRes: G.uRes, uSeed: G.uSeed, uPx: G.uPx, uW: { value: 1.7 }, uScr: { value: 0 }, uGrain: { value: 1 }, pal: { value: Array.from({ length: 8 }, () => new T.Color(1, 1, 1)) } });
  }
  buffers(w, h) {
    const k = w + 'x' + h, keep = this.pool; if (!keep[k]) { const g = new T.WebGLRenderTarget(w, h, { count: 2, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); g.textures[0].minFilter = g.textures[0].magFilter = T.LinearFilter; g.textures[1].type = T.HalfFloatType; keep[k] = { g, at: 0 }; }
    keep[k].at = ++this.n || (this.n = 1); const all = Object.keys(keep); if (all.length > 11) { all.sort((a, b) => keep[a].at - keep[b].at); keep[all[0]].g.dispose(); delete keep[all[0]]; } return keep[k].g;
  }
  // look: { pal, L, sh:{c,r}, w outline width, scr, fog, amb }
  render(scene, cam, look, target, px) {
    const r = this.r, w = target.width, h = target.height, g = this.buffers(w, h); G.uPx.value = px; G.uL.value.copy(look.L).normalize(); G.uAmb.value = look.amb ?? .1; G.uSun.value = look.sun ?? 1; if (look.lamp) G.uLamp.value.copy(look.lamp); else G.uLamp.value.set(0, 0, 0, 0); if (look.fog) G.uFog.value.set(...look.fog); else G.uFog.value.set(1e5, 2e5, 0, 0);
    scene.updateMatrixWorld();
    if (look.sh) {
      const l = this.lcam, R = look.sh.r; l.left = l.bottom = -R; l.right = l.top = R; l.near = .01; l.far = R * 6; l.position.copy(G.uL.value).multiplyScalar(R * 3).add(look.sh.c); l.up.set(0, Math.abs(G.uL.value.y) > .95 ? 0 : 1, Math.abs(G.uL.value.y) > .95 ? 1 : 0); l.lookAt(look.sh.c); l.updateProjectionMatrix(); l.updateMatrixWorld(); G.uShM.value.multiplyMatrices(l.projectionMatrix, l.matrixWorldInverse); G.uShB.value = look.sh.b ?? .006; G.uShOn.value = 0; G.uShPass.value = 1; G.uSh.value = blank; G.uRes.value.set(1024, 1024);
      r.setRenderTarget(this.sh); r.setClearColor(0xffffff, 1); look.sh.skip?.forEach(m => m.visible = false); r.render(scene, l); look.sh.skip?.forEach(m => m.visible = true); G.uShPass.value = 0; G.uSh.value = this.sh.depthTexture; G.uShOn.value = 1;
    } else { G.uShOn.value = 0; G.uSh.value = blank; }
    G.uRes.value.set(w, h); r.setRenderTarget(g); r.setClearColor(0x000000, 0); r.render(scene, cam);
    const u = this.c.u; u.t0.value = g.textures[0]; u.t1.value = g.textures[1]; u.uW.value = look.w ?? 1.7; u.uScr.value = look.scr ?? 0; look.pal.forEach((c, i) => u.pal.value[i].copy(c)); this.c.draw(r, target);
  }
}
export const pal = (...h) => { const a = h.map(c => new T.Color().setStyle(c, T.LinearSRGBColorSpace)); while (a.length < 8) a.push(new T.Color(1, 1, 1)); return a; };
