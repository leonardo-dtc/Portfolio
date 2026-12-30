// The tree. Nine strands, one for each world, are twisted into a trunk and part again into boughs. The same strands are
// drawn on the tube in pixels and in the room as light, so the one can lift out of the other.
import * as T from './three.min.js';
import { rng, clamp, mix } from './core.js';

const TAU = Math.PI * 2, V = (x, y, z) => ({ x, y, z });
// where each bough ends: across, up (1 is the crown), towards you
const TIPS = [[-.98, .50, .10], [-.80, .72, -.18], [-.52, .88, .16], [-.22, .985, -.10], [.10, 1.02, .08], [.40, .95, -.16], [.66, .80, .14], [.88, .62, -.12], [.99, .43, .12]];
const cat = (p, u) => { const n = p.length - 1, f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), t = f - i, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)], g = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); return V(g('x'), g('y'), g('z')); };

let made = null;
export function strands() {
  if (made) return made; const R = rng(90210), segs = [], leaves = [], flat = p => V(p.x * 128, p.y > 0 ? p.y * 133 : p.y * 133 - Math.hypot(p.x, p.z) * 12, 0);
  const run = (pts, n, w0, w1, d0, d1, bough, root = 0, main = 0) => { let a = cat(pts, 0); for (let i = 1; i <= n; i++) { const u = i / n, b = cat(pts, u); segs.push({ a, b, wa: mix(w0, w1, (i - 1) / n), wb: mix(w0, w1, u), da: mix(d0, d1, (i - 1) / n), db: mix(d0, d1, u), bough, root, main, s: R() }); a = b; } };
  const twig = (p, dir, len, w, d, depth, bough) => { const q = V(p.x + dir.x * len, p.y + dir.y * len, p.z + dir.z * len), bend = (R() - .5) * len * .5, m = V((p.x + q.x) / 2 - dir.y * bend, (p.y + q.y) / 2 + dir.x * bend + len * .05, (p.z + q.z) / 2 + (R() - .5) * len * .4), d1 = Math.min(.985, d + len * .75); run([p, m, q], depth > 1 ? 4 : 3, w, w * .55, d, d1, bough); leaves.push({ p: q, d: d1, s: R(), bough }); if (depth === 1) for (let i = 0; i < 9; i++) leaves.push({ far: i > 2, p: V(q.x + (R() - .5) * .13, q.y + (R() - .5) * .10, q.z + (R() - .5) * .18), d: Math.min(.99, d1 + .01), s: R(), bough }); if (depth <= 1) return; const n = depth > 2 ? 3 : 2; for (let i = 0; i < n; i++) { const t = (i - (n - 1) / 2) * .95 + (R() - .5) * .5, c = Math.cos(t), s = Math.sin(t); twig(q, V(dir.x * c - dir.y * s, dir.x * s + dir.y * c + .10, dir.z + (R() - .5) * .6), len * (.62 + R() * .2), w * .6, d1, depth - 1, bough); } };
  TIPS.forEach(([x, y, z], i) => {
    for (let f = 0; f < 3; f++) { // three fibres to a strand
      const ph = i / 9 * TAU + f * .5, r = .036 + f * .011, tw = h => V(Math.cos(ph + h * 9) * r * (1 + .9 * Math.pow(Math.max(0, 1 - h * 3.2), 2)), h, Math.sin(ph + h * 9) * r), side = x < 0 ? -1 : 1, j = () => (R() - .5) * .035, ra = (i + .5) / 9 * Math.PI * 1.1 - .05 * Math.PI + f * .10, len = .42 + R() * .36, fork = .30 + .05 * ((i * 4) % 3), T0 = tw(.0);
      run([V(Math.cos(ra) * len, 0, Math.sin(ra) * len * .9), V(Math.cos(ra + .1) * len * .55 + j(), .008, Math.sin(ra + .1) * len * .5), V(Math.cos(ra) * .12, .012, Math.sin(ra) * .10), V(T0.x * 1.1, .035, T0.z * 1.1)].reverse(), 14, .010, .002, .05, .42, i, 1); // root, growing outward
      const pts = [tw(.0), tw(.08), tw(.16), tw(.24), tw(fork), V(x * .26 + j(), mix(fork, y, .34) + .02, z * .3 + j()), V(x * .62 + j(), mix(fork, y, .72) + .035 * side * x, z * .7 + j()), V(x + j() * .7, y + j() * .7, z)]; run(pts, 34, .0115 - f * .002, .0028, 0, .74, i, 0, 1);
      if (f === 0) for (const u of [.60, .68, .76, .84, .92, 1]) { const p = cat(pts, u), q = cat(pts, Math.min(1, u + .02)), o = cat(pts, u - .03), l = Math.hypot(q.x - o.x, q.y - o.y) || 1, g = u === 1 ? [0] : [-1, 1]; for (const s of g) { const t = s * (.65 + R() * .35), dx = (q.x - o.x) / l, dy = (q.y - o.y) / l; twig(p, V(dx * Math.cos(t) - dy * Math.sin(t), dx * Math.sin(t) + dy * Math.cos(t) + .08, (R() - .5) * .7), .085 + R() * .05, .0042, .74 * u, u > .8 ? 3 : 2, i); } }
    }
  });
  segs.sort((a, b) => a.da - b.da); leaves.sort((a, b) => a.d - b.d); for (const s of segs) { s.fa = flat(s.a); s.fb = flat(s.b); } for (const l of leaves) l.f = flat(l.p); return made = { segs, leaves, tips: TIPS.map(([x, y, z]) => ({ p: V(x, y, z), f: flat(V(x, y, z)) })) };
}
export const MID = 212, FLOOR = 172; // the foot of the trunk on the tube
export const tipAt = i => { const f = strands().tips[i].f; return [MID + f.x, FLOOR - f.y]; };

// The picture on the tube. Only what is new since the last frame is drawn.
export class TubeTree {
  constructor(w, h) { this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.x = this.c.getContext('2d'); this.clear(); }
  clear() { this.x.clearRect(0, 0, this.c.width, this.c.height); this.n = this.m = 0; }
  to(d) { const S = strands(); while (this.n < S.segs.length && S.segs[this.n].da <= d) this.seg(S.segs[this.n++]); while (this.m < S.leaves.length && S.leaves[this.m].d <= d) { const l = S.leaves[this.m++], k = Math.round(160 + l.s * 95); if (l.far || FLOOR - l.f.y < 8) continue; this.x.fillStyle = l.s > .72 ? `rgb(0,${k},0)` : `rgb(${k},0,0)`; this.x.fillRect(Math.round(MID + l.f.x), Math.round(FLOOR - l.f.y), l.s > .5 ? 2 : 1, l.s > .5 ? 2 : 1); } return this.c; }
  bough(i) { // the way to one light, brighter than the rest
    if (this.i === i) return this.lit; const c = this.lit ||= Object.assign(document.createElement('canvas'), { width: this.c.width, height: this.c.height }), x = c.getContext('2d'); this.i = i; x.clearRect(0, 0, c.width, c.height); x.fillStyle = 'rgb(255,0,40)'; for (const s of strands().segs) if (s.main && s.bough === i) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(s.fb.x - s.fa.x), Math.abs(s.fb.y - s.fa.y)))); for (let k = 0; k <= n; k++) x.fillRect(Math.round(MID + mix(s.fa.x, s.fb.x, k / n)), Math.round(FLOOR - mix(s.fa.y, s.fb.y, k / n)), 1, 1); } return c;
  }
  seg(s) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(s.fb.x - s.fa.x), Math.abs(s.fb.y - s.fa.y)))), t = s.wa > .0075 ? 2 : 1, gold = s.s > .84 || !s.root && s.da < .3 && s.s > .62, v = Math.round((s.da > .7 ? 150 : 185) + s.s * 60); this.x.fillStyle = gold ? `rgb(0,${v},0)` : `rgb(${v},0,0)`; for (let i = 0; i <= n; i++) { const y = Math.round(FLOOR - mix(s.fa.y, s.fb.y, i / n)); if (y > 7) this.x.fillRect(Math.round(MID + mix(s.fa.x, s.fb.x, i / n)), y, t, t); } } // nothing crosses the border
}

const RISE = '.30';
// The same strands as light. uLift takes each one from its place on the glass to its place in the room.
export class LightTree {
  constructor(face) {
    const S = strands(), G = this.group = new T.Group(), n = S.segs.length, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); g.instanceCount = n;
    const set = (geo, name, k, f, C, list) => { const a = new Float32Array(list.length * k); list.forEach((s, i) => a.set(f(s), i * k)); geo.setAttribute(name, new C(a, k)); }, I = T.InstancedBufferAttribute, B = T.BufferAttribute; for (const e of 'ab') { set(g, 'p' + e, 3, s => [s[e].x, s[e].y, s[e].z], I, S.segs); set(g, 'f' + e, 2, s => [s['f' + e].x, s['f' + e].y], I, S.segs); set(g, 'w' + e, 2, s => [s['w' + e], s['d' + e]], I, S.segs); } set(g, 'k', 3, s => [s.s, s.root, s.bough], I, S.segs);
    this.u = { uT: { value: 0 }, uGrow: { value: 0 }, uLift: { value: 0 }, uFade: { value: 1 }, uFace: { value: face }, uSpan: { value: new T.Vector3(3.55, 4.55, 2.9) }, uPx: { value: 900 }, uPick: { value: -1 } };
    const common = /* glsl */`uniform float uT,uGrow,uLift,uPx,uPick;uniform mat4 uFace;uniform vec3 uSpan;
      vec3 onGlass(vec2 f){vec2 px=vec2(${MID}.+f.x,${FLOOR}.-f.y)/vec2(400.,236.)*2.-1.;return(uFace*vec4(px.x*1.135,-.008+.008*(px.x*px.x+px.y*px.y)*.5,px.y*-.67,1.)).xyz;}
      vec3 inRoom(vec3 p,float root){vec3 s=uSpan,foot=onGlass(vec2(0.));vec3 q=foot+p*s;q.y+=${RISE}*smoothstep(0.,.30,p.y);if(root>.5){float r=length(p.xz);q=vec3(foot.x+p.x*s.x*1.2,0.,foot.z+.34*smoothstep(0.,.10,r)+p.z*s.x*1.15);float off=max(abs(q.x)-1.60,q.z-.76),deck=mix(.30,.215,smoothstep(-1.05,-.85,q.x));float low=mix(deck,.02,smoothstep(0.,.22,off));q.y=mix(foot.y,low,smoothstep(.02,.17,r));}float h=max(0.,p.y);q.x+=sin(uT*.55+p.y*2.2+p.x*1.5)*.055*h*h*s.x*.28;q.z+=cos(uT*.43+p.x*3.)*.05*h*h;return q;}
      vec3 place(vec3 p,vec2 f,float d,float root){float l=clamp(uLift*1.75-d*.75,0.,1.);l=l*l*(3.-2.*l);vec3 a=onGlass(f),b=inRoom(p,root);vec3 q=mix(a,b,l);q.z+=sin(l*3.1416)*.55;return q;}`;
    const hue = `vec3 hue(float s,float d){vec3 gr=mix(vec3(.10,.72,.22),vec3(.42,.95,.34),s);vec3 go=vec3(1.,.66,.17);return mix(go,gr,smoothstep(.16,.62,d+(s-.5)*.50));}`;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: this.u, vertexShader: common + /* glsl */`
      attribute vec3 pa,pb,k;attribute vec2 fa,fb,wa,wb;varying vec3 q;varying vec2 e;varying float fw,pk;
      void main(){float en=position.y;vec4 A=viewMatrix*vec4(place(pa,fa,wa.y,k.y),1.),B=viewMatrix*vec4(place(pb,fb,wb.y,k.y),1.);vec4 a=projectionMatrix*A,b=projectionMatrix*B;vec2 d=b.xy/b.w-a.xy/a.w;d.x*=projectionMatrix[1][1]/projectionMatrix[0][0];d=normalize(d+vec2(1e-6));vec2 n=vec2(-d.y,d.x);
        vec4 c=en<.5?A:B;float w=mix(wa.x,wb.x,en)*mix(.9,uSpan.y*.62,clamp(uLift*1.75-wa.y*.75,0.,1.));float need=1.5*-c.z/(uPx*projectionMatrix[1][1]);fw=clamp(w/need,.12,1.);w=max(w,need)*1.7;c.xy+=n*position.x*w+d*(en*2.-1.)*w*.25;gl_Position=projectionMatrix*c;q=vec3(position.x,mix(wa.y,wb.y,en),k.x);e=vec2(k.y,k.z);pk=1.-step(.5,abs(k.z-uPick));}`,
      fragmentShader: hue + /* glsl */`uniform float uT,uGrow,uFade;varying vec3 q;varying vec2 e;varying float fw,pk;
      void main(){if(q.y>uGrow)discard;float s=exp(-q.x*q.x*3.2);float head=exp(-(uGrow-q.y)*26.)*step(uGrow,1.02);float run=pow(.5+.5*sin(q.y*21.-uT*1.5+e.y*2.4),14.);vec3 c=hue(q.z,e.x>.5?q.y*.3:q.y);c*=.36+.5*run+head*3.+pk*1.3;c+=vec3(1.,.93,.66)*s*s*(run*.28+head*1.4);float a=s*fw*uFade;if(e.x>.5)a*=1.5-smoothstep(.10,.42,q.y)*1.42;gl_FragColor=vec4(c*a,a);}` });
    const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; G.add(mesh);
    // leaves: small lights, and one in eight comes loose
    const pg = new T.BufferGeometry(); set(pg, 'position', 3, l => [l.p.x, l.p.y, l.p.z], B, S.leaves); set(pg, 'fa', 2, l => [l.f.x, l.f.y], B, S.leaves); set(pg, 'k', 3, l => [l.s, l.d, l.bough], B, S.leaves);
    const leaf = new T.Points(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.u, vertexShader: common + `attribute vec2 fa;attribute vec3 k;varying vec4 c;void main(){vec3 p=place(position,fa,k.y,0.);float loose=step(.875,fract(k.x*7.31)),up=clamp(uLift*1.75-k.y*.75,0.,1.),f=fract(k.x*31.+uT*(.022+.02*k.x))*loose*up;p.y-=f*3.4;p.x+=sin(f*11.+k.x*40.)*.28*f+f*.5;p.z+=f*1.2;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float s=(.040+.060*k.x)*mix(.3,1.,up);gl_PointSize=clamp(s*uPx*projectionMatrix[1][1]/-v.z,1.5,26.);c=vec4(k.x,step(k.y,uGrow),(.55+.45*sin(uT*(.7+k.x)+k.x*50.))*(1.-smoothstep(.75,1.,f)),1.-step(.5,abs(k.z-uPick)));}`, fragmentShader: `uniform float uFade;varying vec4 c;void main(){if(c.y<.5)discard;vec2 p=gl_PointCoord*2.-1.;p=mat2(.8,.6,-.6,.8)*p;float r=length(p*vec2(1.,1.9));float a=smoothstep(1.,.25,r);vec3 h=mix(vec3(.30,.86,.28),vec3(1.,.72,.22),step(.48,fract(c.x*13.7)));gl_FragColor=vec4(h*a*(.35+c.z*.75+c.w*.8)*uFade,a);}` })); leaf.frustumCulled = false; leaf.renderOrder = 7; G.add(leaf);
    // the nine worlds
    const wg = new T.BufferGeometry(); set(wg, 'position', 3, l => [l.p.x, l.p.y, l.p.z], B, S.tips); set(wg, 'fa', 2, l => [l.f.x, l.f.y], B, S.tips); set(wg, 'k', 1, (l) => [S.tips.indexOf(l)], B, S.tips);
    const orb = new T.Points(wg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.u, vertexShader: common + 'attribute vec2 fa;attribute float k;varying float on,s;void main(){vec4 v=viewMatrix*vec4(place(position,fa,.8,0.),1.);gl_Position=projectionMatrix*v;on=smoothstep(.80+k*.02,.84+k*.02,uGrow);s=1.-step(.5,abs(k-uPick));gl_PointSize=mix(.12,.50,clamp(uLift*1.75-.6,0.,1.))*(1.+s*.4)*uPx*projectionMatrix[1][1]/-v.z;}', fragmentShader: 'uniform float uFade;varying float on,s;void main(){float r=length(gl_PointCoord*2.-1.);float a=exp(-r*r*9.)*1.3+smoothstep(.24,.18,r)*1.6;a*=smoothstep(1.,.7,r)*on*uFade;gl_FragColor=vec4(mix(vec3(1.,.80,.42),vec3(1.,.95,.8),smoothstep(.3,.0,r))*a,a);}' })); orb.frustumCulled = false; orb.renderOrder = 8; G.add(orb);
    G.visible = false;
  }
  tip(i, out) { // where one of the nine lights is in the room, for its name and for the pointer
    const p = strands().tips[i].p, s = this.u.uSpan.value, t = this.u.uT.value, h = p.y * p.y; out.set(0, -.008 + .008 * .5 * Math.pow(FLOOR / 236 * 2 - 1, 2), (FLOOR / 236 * 2 - 1) * -.67).applyMatrix4(this.u.uFace.value); out.x += p.x * s.x + Math.sin(t * .55 + p.y * 2.2 + p.x * 1.5) * .055 * h * s.x * .28; out.y += p.y * s.y + +RISE; out.z += p.z * s.z + Math.cos(t * .43 + p.x * 3) * .05 * h; return out;
  }
}

