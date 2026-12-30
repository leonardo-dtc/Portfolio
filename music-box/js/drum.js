// One white wall of blocks, drawn so the light is exact: every point asks which blocks stand between it and the light,
// and how much of the sky its neighbours cover. One unit is one block. A drum is that wall rolled up.
import * as T from './three.min.js';
export { T };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const lin = hex => { const c = new T.Color(hex); return [c.r, c.g, c.b]; };

// One renderer and one camera for every drum
export function stage(canvas) { const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.setClearColor(0, 0); renderer.autoClear = false; return { renderer, cam: new T.PerspectiveCamera(24, 1, 1, 900) }; }
export function makeDrum({ NX, NY, base = -3, bg = '#e9eaec', march = 9, bevel = .06, gap = .014 }) {
  const R = NY / (Math.PI * 2);
  const scene = new T.Scene(), n = NX * NY, h = new Float32Array(n), tint = new Float32Array(n * 4);
  const tex = (a, f) => { const t = new T.DataTexture(a, NX, NY, f, T.FloatType); t.needsUpdate = true; return t; }, ht = tex(h, T.RedFormat), tt = tex(tint, T.RGBAFormat);
  const U = { ht: { value: ht }, tt: { value: tt }, eye: { value: new T.Vector3() }, L: { value: new T.Vector3(-.5, .5, .7).normalize() }, sunC: { value: new T.Vector3(1, 1, 1) }, skyC: { value: new T.Vector3(1, 1, 1) }, white: { value: new T.Vector3(.9, .905, .915) }, glow: { value: 1 }, soft: { value: .05 }, fog: { value: new T.Vector4(...lin(bg), 0) }, fogR: { value: new T.Vector2(1e5, 2e5) }, edge: { value: 1 }, off: { value: 0 }, shift: { value: 0 }, lamp: { value: 0 }, form: { value: 1 }, line: { value: 0 } };
  // a column: a flat cap, a rounded shoulder, four sides that run down to the base
  const s = .5 - gap, P = [], K = [], ring = (r, z) => [[-r, -r, z], [r, -r, z], [r, r, z], [-r, r, z]], put = (a, b, c, d, na, nb) => { for (const [v, m] of [[a, na], [b, na], [c, nb], [a, na], [c, nb], [d, nb]]) { P.push(...v); K.push(...m); } }, B = bevel, top = ring(s - B, 0), r45 = ring(s - B * .293, -B * .293), low = ring(s, -B), end = ring(s, -1e3), D4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  put(...top, [0, 0, 1], [0, 0, 1]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, [x, y] = D4[i], a = [0, 0, 1], b = [x * .707, y * .707, .707], c = [x, y, 0]; put(r45[i], r45[j], top[j], top[i], b, a); put(low[i], low[j], r45[j], r45[i], c, b); put(end[i], end[j], low[j], low[i], c, c); }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(K, 3)); const id = new Float32Array(n * 2); for (let i = 0; i < n; i++) { id[i * 2] = i % NX; id[i * 2 + 1] = i / NX | 0; } g.setAttribute('id', new T.InstancedBufferAttribute(id, 2)); g.instanceCount = n;
  const cyl = R > 0, f = v => Number(v).toFixed(4), mat = new T.ShaderMaterial({ uniforms: U, vertexShader: `precision highp float;precision highp sampler2D;attribute vec2 id;uniform sampler2D ht;uniform vec3 L;varying vec3 vN,vW,vP,vL,vV;varying vec3 vNw;flat varying vec2 vI;varying vec2 vO;uniform vec3 eye;uniform float off,shift,form,line;
float rnd(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec2 S=vec2(${f(NX)},${f(NY)});float H=texelFetch(ht,ivec2(id),0).r;vec3 p=vec3(id+.5+position.xy,max(H+position.z,${f(base)}));vP=p;vN=normal;vI=id;vec3 w;mat3 B;
// before it is a drum it is a cloud: each block spirals in, the ones by the line first
float sh=shift,out1=0.;vO=vec2(0.);vec2 q0=p.xy;if(form<.9999){float r1=rnd(id+.5),r2=rnd(id.yx+3.7),dy=abs(mod(id.y-line+S.y*.5,S.y)-S.y*.5)/(S.y*.5),t=clamp(form*1.75-dy*.45-r1*.3,0.,1.),e=1.-pow(1.-t,3.);out1=1.-e;vO=vec2(1.-smoothstep(.55,1.,t),step(.5,rnd(id*1.7+9.1)));p.xy=id+.5+position.xy*smoothstep(0.,.35,t);sh+=out1*(r2-.5)*46.;p.y+=out1*(9.+r1*16.);p.z=p.z*mix(.4,1.,e)+out1*(4.+r2*26.);}
${cyl ? `float a=(p.y-off)/${f(R)};vec3 ty=vec3(0.,cos(a),-sin(a)),tz=vec3(0.,sin(a),cos(a));w=vec3(p.x-S.x*.5+sh,0.,0.)+tz*(${f(R)}+p.z);B=mat3(vec3(1.,0.,0.),ty,tz);` : `w=vec3(p.xy-S*.5,p.z);B=mat3(1.);`}
vW=w;vL=L*B;vV=(eye-w)*B;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, fragmentShader: `precision highp float;precision highp sampler2D;varying vec3 vN,vW,vP,vL,vV;flat varying vec2 vI;varying vec2 vO;uniform sampler2D ht,tt;uniform vec3 sunC,skyC,white;uniform float glow,soft,edge,lamp;uniform vec4 fog;uniform vec2 fogR;uniform vec3 eye;
const vec2 S=vec2(${f(NX)},${f(NY)});
float hh(vec2 i){${cyl ? 'i.y=mod(i.y,S.y);if(i.x<0.||i.x>=S.x)return -9.;' : 'if(i.x<0.||i.y<0.||i.x>=S.x||i.y>=S.y)return edge>.5?-99.:0.;'}return texelFetch(ht,ivec2(i),0).r;}
vec4 tn(vec2 i){${cyl ? 'i.y=mod(i.y,S.y);' : ''}return texelFetch(tt,ivec2(clamp(i,vec2(0.),S-1.)),0);}
// walk from block to block towards the light
float sun(vec3 o,vec3 l){if(l.z<=.001)return 0.;float s=1.,ln=length(l.xy);if(ln<1e-4)return 1.;vec2 d=l.xy/ln;float up=l.z/ln;vec2 i=floor(o.xy),st=sign(d),dt=1./max(abs(d),1e-5),nx=((st*.5+.5)-fract(o.xy)*st*1.)*1.;nx=vec2(d.x>0.?1.-fract(o.x):fract(o.x),d.y>0.?1.-fract(o.y):fract(o.y))*dt;
for(int k=0;k<${march};k++){float t;if(nx.x<nx.y){t=nx.x;nx.x+=dt.x;i.x+=st.x;}else{t=nx.y;nx.y+=dt.y;i.y+=st.y;}float z=o.z+up*t${cyl ? `+t*t*d.y*d.y*${f(.5 / R)}` : ''};s=min(s,.5+(z-hh(i))/(soft*t+.035));if(s<=0.)return 0.;}return smoothstep(0.,1.,s);}
void main(){vec3 N=normalize(vN),V=normalize(vV),l=normalize(vL);vec2 q=vP.xy-vI;float H=hh(vI),dp=H-vP.z;vec4 me=tn(vI);bool face=N.z>.5;
// what the neighbours hide of the sky, and the colour they hand back
float occ=0.;vec3 bounce=vec3(0.);
if(face){for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){if(x==0&&y==0)continue;vec2 o=vec2(x,y),j=vI+o;float d=hh(j)-vP.z;if(d<=0.)continue;vec2 e=max(abs(q-(o+.5))-.5,0.);float r=length(e)+.03,a=(1.-r/sqrt(r*r+d*d))*(abs(x)+abs(y)>2?.13:abs(x)+abs(y)==2?.16:.34)*(max(abs(x),abs(y))>1?.45:1.);occ+=a;vec4 c=tn(j);bounce+=a*mix(white*.55,c.rgb*1.1,c.a);}occ=min(occ,.86);}
else{vec2 o=abs(N.x)>abs(N.y)?vec2(sign(N.x),0.):vec2(0.,sign(N.y));float fl=hh(vI+o),up=vP.z-max(fl,-40.),op=max(hh(vI+o*2.)-vP.z,0.);occ=mix(.78,.36,smoothstep(0.,2.4,up));occ=1.-(1.-occ)*(1.-.5*op/sqrt(op*op+1.));occ=mix(occ,.93,smoothstep(.03,-.25,up));vec4 c=tn(vI+o);bounce+=mix(white*.4,c.rgb*.8,c.a)*exp(-max(up,0.)*.7)*.55;}
occ*=1.-.8*vO.x;me.a=max(me.a,vO.x*vO.y);me.rgb=mix(me.rgb,me.rgb*1.15+.04,vO.x);
vec3 lo=vP+vec3(N.xy*.02,.004+.01*N.z);float nl=dot(N,l),lit=nl>0.?mix(sun(lo,l),.85,vO.x)*nl:0.;
vec3 alb=mix(white,me.rgb,me.a);vec3 sky=skyC*(.62+.38*N.z)*(1.-occ);vec3 c=alb*(sunC*lit+sky*.62+bounce*(sunC*.42+skyC*.25));
// satin: a wide soft sheen and a tight one on the shoulders
vec3 h2=normalize(l+V);float sp=pow(max(dot(N,h2),0.),40.);c+=sunC*sp*.10*step(.001,lit)*lit;float fr=pow(1.-max(dot(N,V),0.),5.);c+=skyC*fr*.10*(1.-occ);
// light from behind the wall fills a coloured block's sides
c+=me.rgb*me.a*glow*(face?mix(.05,.36,lamp):mix(.12,.2,lamp)+.5*smoothstep(0.,2.2,dp));
// lights off: each raised block is a lamp for the blocks around it
c+=alb*bounce*lamp*1.5;
${cyl ? '' : `c=mix(c,fog.rgb,fog.a*smoothstep(fogR.x,fogR.y,distance(eye,vW)));`}
c=min(c,vec3(1.4));c=c/(1.+max(c-.82,0.)*.55);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` });
  const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; scene.add(mesh);
  return { NX, NY, R, h, U, id: (x, y) => ((y % NY) + NY) % NY * NX + x,
    set(i, c, a) { i *= 4; tint[i] = c[0]; tint[i + 1] = c[1]; tint[i + 2] = c[2]; tint[i + 3] = a; },
    draw({ renderer, cam }) { U.eye.value.copy(cam.position); ht.needsUpdate = tt.needsUpdate = true; renderer.render(scene, cam); },
    free() { ht.dispose(); tt.dispose(); g.dispose(); mat.dispose(); } };
}
