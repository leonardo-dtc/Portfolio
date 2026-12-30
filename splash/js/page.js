// The sheet of paper: hand-ruled panels, what happens between them, and the leaf that turns.
import * as T from './three.min.js';
import { G, clamp } from './ink.js';

const PANEL = `uniform sampler2D tA,tB,uN;uniform vec2 c0,c1,c2,c3,uTx,lo,hi;uniform float k,wipe,seed,dpr,bw,show,id,fade,flip;uniform int kind;uniform vec3 paper,inkc;
in vec2 px;layout(location=0) out vec4 o;
vec4 N(vec2 p){return textureLod(uN,p,0.);}
float edge(vec2 a,vec2 b,vec2 p){vec2 d=b-a;return (d.x*(p.y-a.y)-d.y*(p.x-a.x))/length(d);}
float strokes(float a,float b,float q){return N(vec2(a*q*.031,b*.045)).x*.55+N(vec2(a*q*.09+.3,b*.11)).y*.3+N(vec2(a*q*.21,b*.05+.7)).z*.15;}
// soften only the stair-steps: look along the edge, not across it
vec3 pic(sampler2D t,vec2 u){vec2 e=1./uTx;const vec3 L=vec3(.3,.6,.1);vec3 m=texture(t,u).rgb;float a=dot(texture(t,u+e*vec2(-.5,-.5)).rgb,L),b=dot(texture(t,u+e*vec2(.5,-.5)).rgb,L),c=dot(texture(t,u+e*vec2(-.5,.5)).rgb,L),d=dot(texture(t,u+e*vec2(.5,.5)).rgb,L),lm=dot(m,L);
 float mn=min(lm,min(min(a,b),min(c,d))),mx=max(lm,max(max(a,b),max(c,d)));if(mx-mn<.12)return m;vec2 g=vec2(-((a+b)-(c+d)),((a+c)-(b+d)));g/=max(min(abs(g.x),abs(g.y)),.06);g=clamp(g,-5.,5.)*e;return .5*(texture(t,u+g*-.166).rgb+texture(t,u+g*.166).rgb)*.55+.45*(m*.4+.3*(texture(t,u-g*.45).rgb+texture(t,u+g*.45).rgb));}
void main(){
  vec2 p=px;vec2 so=vec2(fract(seed*.37+id*.19),fract(seed*.61+id*.43));vec2 w=(N(p/620.+so).xy-.5)*3.4+(N(p/90.+so.yx).zw-.5)*1.3;vec2 q=p+w;
  float e0=edge(c0,c1,q),e1=edge(c1,c2,q),e2=edge(c2,c3,q),e3=edge(c3,c0,q);float d=min(min(e0,e1),min(e2,e3));
  vec2 u=(p-lo)/(hi-lo);vec3 col=paper;float al=0.;vec2 sz=hi-lo;float gap=max(2.2,bw*.85);
  if(d>gap){
    al=1.;vec2 uv=vec2(u.x,1.-u.y),a2=uv*sz;vec3 A=k>=1.?vec3(0.):pic(tA,uv);
    if(k>0.){vec3 B=pic(tB,uv);float asp=sz.x/sz.y;
      if(k>=1.)A=B;
      else if(kind==0){float n=N(vec2(uv.x*.9,.3)).x*.55+N(vec2(uv.x*2.7,.6)).y*.45;float y=1.-uv.y,front=k*2.1*(.55+.75*n)-.12,lead=.05+.25*n*(1.-k);float s=front-y;if(s>lead)A=B;else if(s>0.)A=inkc;vec2 dr=vec2(fract(uv.x*22.)-.5,(y-front-.05-.10*N(vec2(floor(uv.x*22.)*.13,.2)).x)*asp*-1.*14.);if(length(dr*vec2(1.,.5))<.22*N(vec2(floor(uv.x*22.)*.37,.9)).y&&s<=0.)A=inkc;}
      else if(kind==1){float n=strokes(uv.y+uv.x*.25,uv.x*1.2,42.);float s=k*2.0-.42-(uv.x*.85+(1.-uv.y)*.18)+(n-.5)*.62;if(s>.30)A=B;else if(s>0.)A=inkc;}
      else if(kind==2){float n=(N(vec2(uv.y*.55,.21)).x-.5)*.16+(N(vec2(uv.y*2.6,.7)).y-.5)*.05+(N(a2/190.).z-.5)*.016;float s=k*1.24-.10-uv.x*1.0-uv.y*.10+n;float th=.012+.020*N(vec2(uv.y*1.8,.44)).x;if(s>th)A=B;else if(s>0.){A=paper*(.93+.10*N(a2/60.).z);if(s>th-.0022)A=inkc;}else if(s>-.030&&N(vec2(a2.x+a2.y,a2.x-a2.y)/vec2(26.,420.)).z>.52+s*-9.)A=mix(A,inkc,.92);}
      else if(kind==3){vec2 c=(uv-.5)*vec2(asp,1.);float an=atan(c.y,c.x)/6.28319,rr=length(c),n=N(vec2(an*5.,rr*.12)).x*.6+N(vec2(an*2.,rr*.3+.4)).z*.4;float kk=k<.5?1.-k*2.:(k-.5)*2.;float R=kk*kk*1.7*(.45+1.1*n);if(k>=.5)A=B;if(rr>R)A=inkc;}
      else{float x=uv.x+(1.-uv.y)*.10,f=1.12-k*1.30,r=.16*sin(k*3.14159)+.02;if(x>f+r){A=B;float sh=(x-f-r)*9.;if(sh<1.&&N(vec2(a2.x+a2.y*.7,a2.y-a2.x*.4)/vec2(24.,500.)).z>.42+sh*.5)A=inkc;}else if(x>f){float t=(x-f)/r;A=paper*(1.-.03*N(a2/70.).w);if(N(vec2(a2.x-t*30.,a2.y*.2)/vec2(22.,600.)).z>.86-.42*t*t)A=inkc;if(t>.975||t<.02)A=inkc;}}
    }
    if(wipe>0.){float n=strokes(uv.y+uv.x*.2,uv.x*1.1,38.),x=uv.x*.86+(1.-uv.y)*.14,s=wipe<1.?wipe*1.5-x+(n-.5)*.5:x-(wipe-1.)*1.5+.5-(n-.5)*.5+.0;if(s>.25)A=inkc;}
    col=A;
  }
  // the ruled line: each side drawn on its own and a little past the corner
  float r1=N(vec2(id*.31,.1)).x*9.+4.,r2=N(vec2(id*.57,.5)).y*9.+3.,ln=0.;vec4 E=vec4(e0,e1,e2,e3);
  for(int i=0;i<4;i++){vec2 a=i==0?c0:i==1?c1:i==2?c2:c3,b=i==0?c1:i==1?c2:i==2?c3:c0,v=normalize(b-a);float L=length(b-a),t=dot(q-a,v),wd=bw*(.55+.9*N(vec2(t/340.+float(i)*.27+id*.1,.2+float(i)*.21)).x);float s=min(min(wd*.8+E[i],wd*.35-E[i]),min(t+(i%2==0?r1:r2),L-t+(i%2==0?r2:r1)));float dry=N(vec2(t/210.+id*.2,E[i]/26.+float(i)*.3)).z;s-=max(0.,dry-.62)*bw*1.5;s=min(s,(show*4.6-float(i)-t/L)*L);ln=max(ln,clamp(s*dpr*.7+.5,0.,1.));}
  if(d<=gap){al=d>-bw*.2?1.:0.;}
  col=mix(col,inkc,ln);al=max(al,ln);al*=fade;if(al<.004)discard;o=vec4(col*al,al);}`;

const quad = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]); return g; })();
export class Panel {
  constructor(id, paper, inkc) {
    const v = () => ({ value: new T.Vector2() }), f = (x = 0) => ({ value: x }); this.u = { tA: { value: null }, tB: { value: null }, uN: G.uN, c0: v(), c1: v(), c2: v(), c3: v(), lo: v(), hi: v(), uTx: v(), k: f(), wipe: f(), seed: G.uSeed, dpr: f(1), bw: f(4), show: f(1), id: f(id), fade: f(1), flip: f(), kind: { value: 0 }, paper: { value: paper }, inkc: { value: inkc } };
    this.m = new T.Mesh(quad, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: this.u, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, side: T.DoubleSide, vertexShader: 'uniform vec2 lo,hi;uniform float bw;out vec2 px;void main(){float m=bw*3.+16.;px=mix(lo-m,hi+m,position.xy);gl_Position=projectionMatrix*viewMatrix*vec4(px.x,-px.y,0.,1.);}', fragmentShader: PANEL })); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = id;
  }
  // corners in page pixels, y down: top left, top right, bottom right, bottom left
  put(c, tex, o = {}) { const u = this.u; ['c0', 'c1', 'c2', 'c3'].forEach((n, i) => u[n].value.set(c[i][0], c[i][1])); const f = o.full || c, xs = f.map(q => q[0]), ys = f.map(q => q[1]); u.lo.value.set(Math.min(...xs), Math.min(...ys)); u.hi.value.set(Math.max(...xs), Math.max(...ys)); u.tA.value = tex; u.tB.value = o.b || tex; if (tex) u.uTx.value.set(tex.image.width, tex.image.height); u.k.value = o.k || 0; u.kind.value = o.kind || 0; u.wipe.value = o.wipe || 0; u.bw.value = o.bw ?? 4; u.show.value = o.show ?? 1; u.fade.value = o.fade ?? 1; u.dpr.value = o.dpr || 1; this.m.visible = true; return this; }
}
export const box = c => { const xs = c.map(q => q[0]), ys = c.map(q => q[1]), x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }; };

// bare paper: registration ticks around a frame, and at the end the sheet's own ruled edge with the pile it lies on
const PAPER = `uniform sampler2D uN;uniform vec2 size;uniform vec4 fr;uniform float seed,tick,edge,drop,dpr,clear;uniform vec3 paper,inkc;in vec2 u;layout(location=0) out vec4 o;
vec4 N(vec2 p){return textureLod(uN,p,0.);}float hash2(vec2 p){p=fract(p*vec2(.1031,.1030)+.013);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*1.7+p.y);}
float rect(vec2 p,vec4 r){vec2 d=max(r.xy-p,p-r.zw);return max(d.x,d.y);}
void main(){vec2 p=vec2(u.x,1.-u.y)*size;vec3 c=paper*(1.-.018*N(p/210.).z-.012*N(p/47.).w);float al=1.-clear;
 vec2 d2=max(fr.xy-p,p-fr.zw);float d=max(d2.x,d2.y);if(d2.x>10.&&d2.y<0.&&tick>.5){vec2 w=(N(p/70.+fract(seed*.37)).xy-.5)*1.6;vec2 q=p+w;for(int k=0;k<2;k++){vec2 cs=k==0?vec2(5.,34.):vec2(7.,58.);vec2 i=floor(q/cs),f=fract(q/cs);float grp=N(vec2(i.x*.021+float(k)*.4,i.y*.31)).x,r=hash2(i+float(k)*31.);if(grp>.70&&r>.35){float x=abs(f.x-.5)*cs.x,L=.18+.5*hash2(i+9.),y0=hash2(i+4.)*.3;float wd=.35+.75*r;if(f.y>y0&&f.y<y0+L){float m=clamp((wd-x)*1.4+.3,0.,1.)*smoothstep(10.,24.,d)*smoothstep(0.,-14.,d2.y);c=mix(c,inkc,m);al=max(al,m);}}}}
 if(edge>.5){vec2 q=p+(N(p/330.+fract(seed*.21)).xy-.5)*2.6+(N(p/60.+fract(seed*.53)).zw-.5)*1.1;float e=rect(q,fr),wd=1.05+.75*N(p/150.+.3).x;
  if(drop>.5){for(int k=0;k<2;k++){float z=float(k+1)*3.6;float g=rect(q,fr+vec4(z,z,z,z));if(e>0.&&g<0.){float m=k==1&&g>-1.5||k==0&&g>-1.3?1.:0.;if(k==1&&rect(q,fr+3.6)>0.)c=mix(c,inkc,m);if(k==0)c=mix(c,inkc,m);al=1.;}}
   float sh=rect(q,fr+vec4(17.,19.,17.,19.)+vec4(0.,0.,0.,0.));float in2=rect(q,fr+7.2);if(in2>0.&&sh<0.){float h=N(vec2(p.x-p.y*.8,p.y+p.x*.8)/vec2(30.,560.)).z;float m=smoothstep(.44+in2*.028,.40+in2*.028,1.-h);c=mix(c,inkc,m);al=max(al,m);}}
  float ln=clamp((wd-abs(e))*dpr+.5,0.,1.);c=mix(c,inkc,ln);al=max(al,ln);}
 o=vec4(c*al,al);}`;
/* The sheet peels: whatever is past the fold line runs round a roll of radius R and on over the page, facing down.
   uFold: x of the fold on the leading edge, slant, how far round it goes, leading edge at the bottom (0) or top (1) */
const LEAF_V = (shade) => `uniform float W,H,X0,R,thr;uniform vec4 uFold;out vec2 uvp,ax;out float an,vz;
void main(){float X=uv.x*W,Y=uv.y*H,c=cos(uFold.y),s=sin(uFold.y),A=uFold.z;vec2 dir=vec2(c,uFold.w>.5?s:-s);float Yd=uFold.w>.5?H-Y:Y,d=(X-uFold.x)*c-Yd*s;vec3 p=vec3(X,Y,0.);an=0.;
 if(d>0.){float a=min(d/R,A),e=d-a*R,nd=R*sin(a)+e*cos(a);p.z=R*(1.-cos(a))+e*sin(a);p.xy+=dir*(nd-d);an=a;}
 vz=p.z;ax=vec2(dot(vec2(X,Y),vec2(-dir.y,dir.x)),d);uvp=uv;${shade ? 'p.xy+=vec2(.62,-.40)*p.z*thr*(1.-p.z/(p.z+1400.));p.z=.6+thr;' : ''}gl_Position=projectionMatrix*modelViewMatrix*vec4(X0+p.x,p.y-H*.5,p.z,1.);}`;
const LEAF_F = `uniform sampler2D tF,uN;uniform vec3 inkc,paper;uniform float dpr,W,H,R,seed;in vec2 uvp,ax;in float an,vz;layout(location=0) out vec4 o;vec4 N(vec2 p){return textureLod(uN,p,0.);}
void main(){bool f=gl_FrontFacing;vec2 P=uvp*vec2(W,H);vec3 c=f?texture(tF,uvp).rgb:paper*(1.-.02*N(P/180.).z-.075*(1.-dot(texture(tF,uvp).rgb,vec3(.3,.6,.1))));
 // pen lines run round the roll and thin out as it flattens
 float t=f?smoothstep(.25,1.5,an)*.95:smoothstep(2.62,1.70,an)*.85;t+=(N(vec2(floor(ax.x/6.)*.137,ax.y/260.)).x-.5)*.34*step(.02,t);float x=abs(fract(ax.x/6.)-.5)*6.;float ln=clamp((t*3.2-x)*dpr*.9+.5,0.,1.)*step(.06,t);c=mix(c,inkc,ln);
 vec2 e2=min(P,vec2(W,H)-P);float e=min(e2.x,e2.y)+(N(P/60.+fract(seed*.53)).z-.5)*1.1;if(!f)c=mix(c,inkc,clamp((1.3-abs(e-3.))*dpr+.5,0.,1.));if(e<1.2)c=f&&an<.02?c:paper;
 o=vec4(c,1.);}`;
const SHADE_F = `uniform sampler2D uN;uniform vec3 inkc;uniform float hatch;in vec2 uvp,ax;in float an,vz;layout(location=0) out vec4 o;void main(){if(vz<2.5)discard;vec2 q=gl_FragCoord.xy;if(hatch>0.){float x=abs(fract((q.x*.8+q.y*.6)/(6.5*hatch))-.5)*2.,k=textureLod(uN,vec2(floor((q.x*.8+q.y*.6)/(6.5*hatch))*.137,(q.y*.8-q.x*.6)/(420.*hatch)),0.).x;if(x>.25+.5*k)discard;}o=vec4(inkc,1.);}`;
export class Sheet {
  constructor(renderer, paper, inkc) {
    this.r = renderer; this.scene = new T.Scene(); this.cam = new T.OrthographicCamera(0, 1, 0, -1, -10, 10); const f = (x = 0) => ({ value: x });
    this.pu = { uN: G.uN, size: { value: new T.Vector2() }, fr: { value: new T.Vector4() }, seed: G.uSeed, tick: f(1), edge: f(), drop: f(), dpr: f(1), clear: f(), paper: { value: paper }, inkc: { value: inkc } };
    const full = (u, fs) => { const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: fs })); m.frustumCulled = false; m.renderOrder = -5; return m; };
    this.scene.add(full(this.pu, PAPER));
    this.book = new T.Scene(); this.bcam = new T.PerspectiveCamera(24, 1, 40, 20000); this.du = { ...this.pu, clear: f(1) }; this.book.add(full(this.du, PAPER));
    this.under = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { t: { value: null } }, depthTest: false, depthWrite: false, vertexShader: 'out vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D t;in vec2 u;layout(location=0) out vec4 o;void main(){o=vec4(texture(t,u).rgb,1.);}' })); this.under.renderOrder = -2; this.book.add(this.under);
    const lu = this.lu = { uFold: { value: new T.Vector4() }, W: f(1), H: f(1), X0: f(), R: f(80), tF: { value: null }, uN: G.uN, seed: G.uSeed, inkc: { value: inkc }, paper: { value: paper }, dpr: f(1) }, g = new T.PlaneGeometry(1, 1, 150, 40), leaf = (u, v, fs, o) => { const m = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: u, side: T.DoubleSide, vertexShader: v, fragmentShader: fs })); m.frustumCulled = false; m.renderOrder = o; this.book.add(m); return m; };
    this.leaf = [leaf(lu, LEAF_V(0), LEAF_F, 1), leaf({ ...lu, thr: f(.55), hatch: f(0) }, LEAF_V(1), SHADE_F, 2), this.edge = leaf({ ...lu, thr: f(1), hatch: f(1) }, LEAF_V(1), SHADE_F, 3)];
  }
  // draw the flat page: size in css px, the frame the ticks keep clear of
  draw(target, w, h, fr, o = {}) { const c = this.cam, p = this.pu; c.left = 0; c.right = w; c.top = 0; c.bottom = -h; c.updateProjectionMatrix(); p.size.value.set(w, h); p.fr.value.set(...fr); p.tick.value = o.tick ?? 1; p.edge.value = o.edge || 0; p.drop.value = o.drop || 0; p.dpr.value = this.dpr || 1; this.r.setRenderTarget(target); this.r.render(this.scene, c); }
  // the sheet coming off the pile: front and next page pictures, turn 0..1; the rest of the canvas is left clear so the leaf can pass over the header
  turn(w, h, pg, front, back, k, lift, top, dpr, tick = 1) {
    const b = this.bcam; b.aspect = w / h; b.position.set(0, 0, h / 2 / Math.tan(12 / 57.29578)); b.updateProjectionMatrix(); const cx = pg.x + pg.w / 2 - w / 2, cy = h / 2 - pg.y - pg.h / 2, l = this.lu, p = this.pu;
    p.size.value.set(w, h); p.fr.value.set(pg.x + 3, pg.y + 3, pg.x + pg.w - 3, pg.y + pg.h - 3); p.tick.value = tick; p.edge.value = p.drop.value = 1; p.dpr.value = dpr;
    this.under.position.set(cx, cy, 0); this.under.scale.set(pg.w, pg.h, 1); this.under.material.uniforms.t.value = back;
    const q = Math.max(k, lift * .055), u = clamp(q), R = Math.min(pg.w, pg.h) * (.035 + .10 * Math.min(1, u * 2.6)), end = -(pg.x + Math.PI * R) * .62 - pg.w * .06; l.W.value = pg.w; l.H.value = pg.h; l.X0.value = cx - pg.w / 2; l.R.value = R; l.tF.value = front; l.dpr.value = dpr;
    l.uFold.value.set(pg.w + (end - pg.w) * u, .62 * Math.pow(1 - u, 1.5), 2.86 + .2 * u - .5 * Math.sin(u * Math.PI) * .5, top ? 1 : 0); this.edge.material.uniforms.hatch.value = dpr; this.leaf.forEach(m => { m.position.y = cy; m.visible = u < .9995; });
    this.r.setRenderTarget(null); this.r.setClearColor(0, 0); this.r.render(this.book, b);
  }
}
