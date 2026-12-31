// A comic panel, inked as you look: an astronaut over a hull, the page's own line for a tether, and a pink stream curling in from a far star
import * as T from './three.min.js';
import { clamp, mix, ss } from './core.js';
import { CUT, HOLES, OUT, TAU, V, hollow, lin, mesh, poly, rect, rnd } from './w-kit.js';

const BONE = '#fbfaf6', PINK = '#ff4f8b', PALE = '#ffc0d6', DEEP = '#9c2a58', END = OUT.slice(0, -1), g3 = h => `vec3(${lin(h).toArray().map(v => v.toFixed(4))})`;
/* ---------- the pen. Lines keep their distance on screen however near you are, and get fatter where it is darker ---------- */
const PEN = `float h2(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
  float ns(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
  float pen(float H,float y,float tone){float g=max(length(vec2(dFdx(H),dFdy(H))),1e-6),lv=log2(g*S),b=floor(lv),f=lv-b,sp=exp2(b),x=H/sp,k=floor(x+.5),d=abs(x-k)*sp/g,od=mod(k,2.);
    float w=tone+(h2(vec2(mod(k,97.),3.))-.5)*.16+(ns(vec2(k*.37,y))-.5)*.34;w=clamp(w,0.,1.2);w=od>.5?w*(1.-f):w*(1.+f*.45);return w<.07?0.:clamp(w*sp/g*.5-d+.5,0.,1.);}
  float edge(float e,float w){return 1.-smoothstep(w-.6,w+.6,e/max(length(vec2(dFdx(e),dFdy(e))),1e-6));}`;
// vs: moves q and its normal n. fs: sets tone (0 paper, 1 black), H (runs across the lines), y (runs along them), i (ink already there), c (the colour), pk (how much pink light falls here)
const INK = (U, vs, fs, x = {}) => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { cut: CUT, S: U.S, K: U.K, t: U.t, op: U.op, hull: { value: 0 } }, vertexShader: `uniform float t,op,hull,K;varying vec3 w,p,N;varying vec2 u;varying float F,I;${x.head || ''}
    void main(){u=uv;F=0.;I=0.;vec3 q=position,n=normal;mat4 M=modelMatrix;
    #ifdef USE_INSTANCING
    M=M*instanceMatrix;I=float(gl_InstanceID);
    #endif
    ${vs}
    p=q;N=normalize(mat3(M)*n);vec4 m=M*vec4(q,1.);if(hull>0.){vec2 e=N.xy/max(length(N.xy),.001);float j=1.+.38*sin(q.y*9.+q.x*13.)*sin(q.y*4.3+1.);m.xyz+=vec3(e*hull*j,-${x.push || '.035'})*K;}w=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  fragmentShader: `uniform float t,op,cut,S,hull;varying vec3 w,p,N;varying vec2 u;varying float F,I;${PEN}
    float seam(float e,float w){return 1.-smoothstep(w-.6,w+.6,abs(e)/max(length(vec2(dFdx(e),dFdy(e))),1e-6));}
    void main(){if(w.z<cut)discard;vec3 n=normalize(N);n*=sign(n.z+1e-3);float tone=0.,H=u.x,y=p.y*4.,i=0.,so=.8,pk=0.,lit=dot(n,normalize(vec3(.60,.52,.60)));vec3 c=${g3(BONE)};const vec3 ink=vec3(.0040,.0036,.0056);
    if(hull>0.){gl_FragColor=vec4(ink,1.);${END}return;}
    ${fs}
    // where the stream lights the shade, the black gives way to pink under the hatching
    if(pk>0.){float z=tone-.44+(ns(vec2(H*5.,y*1.7))-.5)*.22,on=step(ns(p.xy*3.+7.)*.7+ns(p.yx*17.)*.3+.02,pk)*clamp(z/max(fwidth(z),1e-4)+.5,0.,1.);c=mix(c,${g3(PINK)},on);tone=mix(tone,min(tone*.80,.72),on);}
    float e=tone-so+(ns(vec2(H*7.,y*1.3)+I*3.)-.5)*.2;i=max(i,clamp(e/max(fwidth(e),1e-4)+.5,0.,1.));i=max(i,pen(H,y,min(tone,.86)));gl_FragColor=vec4(mix(c,ink,i),1.);${OUT}`, ...x.mat });
const outline = (m, w) => { const o = m.clone(); o.uniforms = { ...m.uniforms, hull: { value: w } }; return o; };

/* ---------- the astronaut was sculpted elsewhere: one packed file, read once ---------- */
let suit; const loadSuit = () => suit ||= import('./w-splash-figure.js').then(m => new Response(new Blob([Uint8Array.from(atob(m.default), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()).then(buf => {
  const b = new Uint8Array(buf), n = new DataView(buf).getUint32(0, true), M = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))).reach, at = 4 + n, out = {}, read = (o, n, f) => { let p = 0; for (let i = 0; i < n; i++) { const z = b[o + i] | b[o + n + i] << 8; p = (p + (z >>> 1 ^ -(z & 1))) << 16 >> 16; f(i, p); } return o + n * 2; };
  for (const q of M) { const p = new Float32Array(q.v * 3), h = new Float32Array(q.v), I = new Uint16Array(q.i); let o = at + q.o; for (let k = 0; k < 3; k++) o = read(o, q.v, (i, x) => { p[i * 3 + k] = x * q.s + q.lo[k]; }); o = read(o, q.v, (i, x) => { h[i] = x / 500; }); for (let c = 0; c < 6; c++) o = read(o, q.i / 6, (i, x) => { I[i * 6 + c] = x + (c ? I[i * 6] : 0); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(q.v * 2), 2)); g.setAttribute('h', new T.BufferAttribute(h, 1)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeVertexNormals(); out[q.n] = g; }
  return out; }).catch(() => (suit = null, {}));

export function splash(W, { U, small }) {
  const { inn, rim, a } = W, k = a / 1.62, P = { t: U.t, op: { value: 0 }, S: { value: 5 }, K: { value: 1 } }, add = (g, m, w = 0, n = 0, to = inn) => { const o = n ? new T.InstancedMesh(g, m, n) : mesh(g, m); o.frustumCulled = false; to.add(o); if (w) { const h = n ? new T.InstancedMesh(g, outline(m, w), n) : mesh(g, outline(m, w)); if (n) h.instanceMatrix = o.instanceMatrix; h.frustumCulled = false; to.add(h); o.hull = h; } return o; };
  /* the panel: torn-free paper, and a border ruled by hand whose strokes run past the corners */
  const black = new T.MeshBasicMaterial({ color: '#0b0b0d', side: T.DoubleSide }), paper = new T.MeshBasicMaterial({ color: BONE, side: T.DoubleSide });
  rim.add(mesh(new T.ShapeGeometry(hollow(HOLES.splash(a, .15, .004), rect(a - .001, .999, .004, 1))), paper, 0, 0, .004));
  const rule = (x0, y0, x1, y1, w, s, b = .023) => { const n = 60, L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / L, ny = (x1 - x0) / L, A = [], B = []; for (let i = 0; i <= n; i++) { const q = i / n, j = Math.sin(q * 5 + s) * .004 + Math.sin(q * 17 + s * 3) * .0016, e = w * (.62 + .3 * Math.sin(q * 3.1 + s * 2) + .16 * Math.sin(q * 23 + s)) * Math.min(1, Math.sqrt(Math.min(q, 1 - q) * 26) + .12), x = x0 + (x1 - x0) * q + nx * j, y = y0 + (y1 - y0) * q + ny * j; A.push([x + nx * e, y + ny * e]); B.push([x - nx * b, y - ny * b]); } return new T.ShapeGeometry(poly([...A, ...B.reverse()])); };
  { const o = .045, l = [[-a - o, 1.006, a + o * 1.5, 1.006, .034, 1], [a + o, -1.006, -a - o * 1.6, -1.006, .04, 4], [-a - .006, -1 - o, -a - .006, 1 + o * 1.3, .036, 2], [a + .006, 1 + o, a + .006, -1 - o, .034, 7]]; l.forEach(v => rim.add(mesh(rule(...v), black, 0, 0, .008))); for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, g = rect(.0022 + rnd(i) * .003, .012 + rnd(i + 5) * .022, .002, 1); rim.add(mesh(new T.ShapeGeometry(poly(g)), black, (rnd(i + 2) * 1.8 - .9) * a, s * (1.1 + rnd(i + 8) * .015), .01)); } const q = .052; [[-a + q, 1 - q, a - q, 1 - q, 3], [a - q, q - 1, q - a, q - 1, 6], [q - a, q - 1, q - a, W.y0 - .12, 5], [q - a, W.y0 + .12, q - a, 1 - q, 8], [a - q, 1 - q, a - q, W.y1 + .13, 9], [a - q, W.y1 - .12, a - q, q - 1, 2]].forEach(([x, y, u, v, s]) => rim.add(mesh(rule(x, y, u, v, .006, s, .003), paper, 0, 0, .009))); }
  // a place in the picture: across and up as they look on the paper, and how far behind it
  const at = (x, y, z) => V(x * k * (1 - z / 9.4), y * (1 - z / 9.4), z), m4 = new T.Matrix4(), Y1 = V(0, 1, 0);

  /* ---------- black, a few cold stars, and the one the stream comes from ---------- */
  const SUN = at(1.13, .58, -7);
  add(new T.PlaneGeometry(34, 24), INK(P, '', `vec2 d=p.xy-vec2(${SUN.x.toFixed(3)},${SUN.y.toFixed(3)});float L=length(d),A=atan(d.y,d.x)/6.283185+.5,px=max(length(vec2(dFdx(p.x),dFdy(p.x))),1e-5);i=1.;tone=-1.;
    float br=1.+.35*op,q=A*64.,id=floor(q),r=h2(vec2(id,3.)),r2=h2(vec2(id,9.)),in0=.150+.02*r2,len=(.09+.20*r+.42*pow(r2,5.))*br,f=(L-in0)/len,wd=(1.-f)*.40+.03,dd=(abs(fract(q)-.5)-wd*.5)*L*6.283/64./px;
    if(f>0.&&f<1.){i=clamp(dd+.5,0.,1.);c=f<.22?${g3(BONE)}:${g3(PINK)};}
    float core=(L-.095*(1.+.10*op)-.006*ns(d*40.))/px;if(core<1.){i=clamp(core+.5,0.,1.);c=${g3(BONE)};}
    vec2 g=p.xy*1.55,G=floor(g);vec2 o=vec2(h2(G+3.),h2(G+17.))*.8+.1;float s=h2(G+41.),z=length(g-G-o)/1.55;if(s>.55&&L>1.1){i=clamp((z-(.008+.016*pow(s-.55,2.)*5.))/px+.5,0.,1.);c=${g3(BONE)};}`)).position.set(0, 0, -7.2);

  /* ---------- the stream: three strands plaited along one arc ---------- */
  const NP = small ? 10000 : 25000, NC = 48, ARC = [[1.13, .58, -7, .004], [.86, .71, -6.9, .050], [.42, .77, -6.6, .10], [-.12, .73, -6.2, .14], [-.68, .68, -5.8, .165], [-1.12, .42, -5.4, .180], [-1.02, .06, -5, .18], [-.50, -.12, -4.6, .19], [.10, -.12, -4.2, .22], [.66, -.32, -3.7, .27], [1.22, -.62, -3.1, .33], [1.9, -1.02, -2.4, .42], [2.8, -1.5, -1.6, .5]];
  { const C3 = new T.CatmullRomCurve3(ARC.map(q => at(q[0], q[1], q[2])), false, 'centripetal'), wide = u => { const x = u * (ARC.length - 1), i = Math.min(ARC.length - 2, x | 0); return mix(ARC[i][3], ARC[i + 1][3], x - i) * (1 - mix(ARC[i][2], ARC[i + 1][2], x - i) / 9.4); }, arc = Array.from({ length: NC }, (_, i) => { const u = i / (NC - 1), p = C3.getPoint(u); return new T.Vector4(p.x, p.y, p.z, wide(u)); });
    const g = new T.InstancedBufferGeometry(), c = new T.CircleGeometry(1, 12), a0 = new Float32Array(NP * 4), a1 = new Float32Array(NP * 4); let n = 0; const r = () => rnd(++n * .731 + 5), bell = () => Math.sqrt(-2 * Math.log(1 - r() * .999)) * .5; g.setIndex(c.index); for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, c.attributes[k]);
    for (let i = 0; i < NP; i++) { const e = r(); let kind = i % 3, an, rad; if (e < .70) { const f = Math.floor(r() * 9); an = f / 9 * TAU + (r() - .5) * .16; rad = .45 + .55 * (f * 7 % 9) / 9 + (r() - .5) * .07; } else if (e < .90) { an = r() * TAU; rad = bell() * 1.15; } else { kind = 3; an = r() * TAU; rad = 1.2 + r() ** 1.7 * 4.5; } a0.set([r(), kind, an, rad], i * 4); a1.set([r(), .5 + r() ** 3 * 1.9, r(), r()], i * 4); }
    g.setAttribute('a0', new T.InstancedBufferAttribute(a0, 4)); g.setAttribute('a1', new T.InstancedBufferAttribute(a1, 4)); g.instanceCount = NP;
    P.fl = { value: 0 }; P.px = { value: .003 }; P.man = { value: new T.Vector4() };
    const m = new T.ShaderMaterial({ uniforms: { C: { value: arc }, fl: P.fl, op: P.op, t: P.t, px: P.px, man: P.man, S: P.S }, vertexShader: `uniform vec4 C[${NC}],man;uniform float fl,op,t,px;attribute vec4 a0,a1;varying vec3 c;
      vec4 arc(float s){float x=clamp(s,0.,1.)*${NC - 1}.,i=min(floor(x),${NC - 2}.);return mix(C[int(i)],C[int(i)+1],x-i);}
      void main(){float s=fract(a0.x-fl*(.85+.30*a1.z));s=1.-s;s=pow(s,1.12);vec4 A=arc(s);vec3 D=normalize(arc(s+.03).xyz-arc(s-.03).xyz),Nn=normalize(cross(D,vec3(.15,.2,1.))),Bn=cross(Nn,D);float open=A.w*(1.+.34*op);vec3 q;float ph=20.*s+fl*3.;
        if(a0.y<2.5){float f=ph+a0.y*2.0944;vec3 mid=A.xyz+(Nn*sin(f)+Bn*.7*sin(2.*f))*open*.92;float an=a0.z+s*40.+fl*8.,rs=open*.33*a0.w*(1.+.22*sin(s*21.+a0.y*4.));q=mid+(Nn*cos(an)+Bn*sin(an))*rs;}
        else{float an=a0.z+s*9.;q=A.xyz+(Nn*cos(an)+Bn*sin(an)*.6)*open*a0.w;}
        q+=vec3(sin(q.y*2.+t*.5+a1.x*3.),cos(q.x*1.7+t*.4+a1.x*2.),0.)*.035*open*(1.+op);
        // the dark keeps a little room round the figure
        {vec2 e=q.xy/(1.-q.z/9.4)-man.xy;float l=length(e)+1e-4,to=sqrt(l*l+man.z*man.z);q.xy+=e/l*(to-l)*(1.-q.z/9.4);}
        vec4 m=modelMatrix*vec4(q,1.);float pp=px*(9.4-q.z)/9.4,z=(a0.y<2.5?.0088:.0085)*a1.y*(1.+.55*s)*(1.+.40*op)*(.86+.14*sin(t*(1.+a1.z*1.6)+a1.w*40.));z=max(z,pp*(.62+.45*a1.y));z*=smoothstep(0.,.03,s)*smoothstep(1.,.97,s);
        float bq=atan(position.y,position.x);m.xy+=position.xy*(1.+.15*sin(bq*2.+a1.x*40.)+.09*sin(bq*3.+a1.z*30.))*z*length(modelMatrix[1].xyz);gl_Position=projectionMatrix*viewMatrix*m;
        float r=a1.w-.10*op;c=a0.y>2.5?(a1.w>.45?${g3(DEEP)}:${g3(PINK)}):a0.w>1.05&&r>.55?${g3(DEEP)}:r<.075?${g3(BONE)}:r<.27?${g3(PALE)}:${g3(PINK)};}`, fragmentShader: `varying vec3 c;void main(){gl_FragColor=vec4(c,1.);${OUT}` });
    const o = mesh(g, m); o.frustumCulled = false; inn.add(o); }

  /* ---------- the hull: plates, seams, rivets, frames, and a lattice boom along its back ---------- */
  const HR = 1.55, A1 = V(.62 * k, -2.18, -3.2), A0 = V(-5.2, -1.72, .6), _ = A0.add(A0.clone().sub(A1).setLength(2.08)), /* long enough for the widest screen */ HL = A0.distanceTo(A1), ship = new T.Group(); ship.position.copy(A0); ship.quaternion.setFromUnitVectors(Y1, A1.clone().sub(A0).normalize()); inn.add(ship);
  const metal = (fs = '', push = '.05') => INK(P, '', `float an=0.;H=p.y-2.08;y=atan(p.x,p.z)*3.;tone=smoothstep(1.02,.06,lit)+.34*smoothstep(1.2,4.6,${HL.toFixed(3)}-p.y);pk=op*1.15-.12;so=.90;${fs}`, { push });
  { const pr = [[0, HL], [.34, HL - .02], [.80, HL - .12], [1.18, HL - .30], [1.30, HL - .46], [1.30, HL - .78], [1.42, HL - .86], [HR, HL - 1.02], [HR, 0]], pts = []; pr.forEach((q, i) => { if (!i) return; const b = pr[i - 1], n = Math.max(1, Math.round(Math.hypot(q[0] - b[0], q[1] - b[1]) / .5)); for (let j = 0; j < n; j++) pts.push(new T.Vector2(mix(b[0], q[0], j / n), mix(b[1], q[1], j / n))); }); pts.push(new T.Vector2(HR, 0)); pts.reverse();
    add(new T.LatheGeometry(pts, small ? 72 : 112), metal(`float ph=atan(p.x,p.z)/6.283185,zz=p.y/.52,rz=floor(zz)-4.,ax=ph*26.+mod(rz,2.)*.5,rx=floor(ax),hv=h2(vec2(mod(rx,26.),rz)*1.7+4.),ua=6.283185*${HR}/26.;vec2 f=vec2(fract(ax),fract(zz)),dm=min(f,1.-f)*vec2(ua,.52);float gx=length(vec2(dFdx(p.y),dFdy(p.y)))+1e-5,seam=min(dm.x,dm.y);
      tone+=(hv-.5)*.24+(hv>.84?.24:0.)+.24*(1.-smoothstep(0.,.03,seam))+.12*(ns(vec2(ph*60.,p.y*3.-6.24))-.5);i=max(i,1.-smoothstep(.7,1.5,seam/gx/1.0));
      vec2 rv=dm.x<dm.y?vec2(dm.x-.034,fract(f.y*7.)*.0743-.0371):vec2(dm.y-.034,(fract(f.x*5.)-.5)*ua/5.);float rd=length(rv);if(gx<.012&&rd<.017){tone=dot(rv,vec2(-.6,-.8))>.004?1.2:-.6;i=max(i,1.-smoothstep(.5,1.4,abs(rd-.015)/gx));}`, '.6'), .022, 0, ship); }
  { const fr = [[HL - 1.02, HR + .01], [HL - 2.05, HR + .01], [HL - 3.1, HR + .01], [HL - 4.4, HR + .01], [HL - .62, 1.31]], o = add(new T.TorusGeometry(1, .034, 8, small ? 72 : 112).rotateX(TAU / 4), metal('H=p.y*3.+length(p.xz)*3.;tone=smoothstep(.75,.0,lit);'), .016, fr.length, ship); fr.forEach(([y, r], i) => o.setMatrixAt(i, m4.makeScale(r, 1.6, r).setPosition(0, y, 0))); }
  // which way is up and which way faces us, in the barrel's own terms
  const inv = ship.quaternion.clone().invert(), upA = V(0, 1, 0).applyQuaternion(inv), a00 = Math.atan2(upA.x, upA.z), on = (an, y, h = 0) => V(Math.sin(a00 + an) * (HR + h), y, Math.cos(a00 + an) * (HR + h));
  { const L = [], bar = (p, q, w) => L.push([p, q, w]), qt = new T.Quaternion(), d = V(), tr = [[-.50, .16], [-.36, .16], [-.43, .37]], y0 = .58, y1 = HL - 1.25, st = .30, n = Math.floor((y1 - y0) / st); for (const [an, h] of tr) bar(on(an, y0, h), on(an, y0 + n * st, h), .015); for (let i = 0; i <= n; i++) { const y = y0 + i * st; for (let j = 0; j < 3; j++) { const [p, h] = tr[j], [q, l] = tr[(j + 1) % 3]; bar(on(p, y, h), on(q, y, l), .010); if (i < n) bar(on(i % 2 ? p : q, y, i % 2 ? h : l), on(i % 2 ? q : p, y + st, i % 2 ? l : h), .0085); } if (i % 3 === 0) for (const j of [0, 1]) bar(on(tr[j][0], y, -.02), on(tr[j][0], y, .16), .02); }
    for (const an of [.30, .335, .37]) bar(on(an, .4, .02), on(an, HL - 1.3, .02), .013); { const an = .62, b1 = HL - 1.3, b0 = b1 - 2.3 / 7 * 16; bar(on(an, b0, .08), on(an, b1, .08), .009); for (let i = 0; i <= 16; i++) { const y = mix(b0, b1, i / 16); bar(on(an, y, 0), on(an, y, .08), .008); } }
    const o = add(new T.CylinderGeometry(1, 1, 1, 7), INK(P, '', `tone=-1.;H=p.y;i=clamp((.34-lit)/max(fwidth(lit),1e-4)+.5,0.,1.);`), .010, L.length, ship); L.forEach(([p, q, w], i) => { d.copy(q).sub(p); const l = d.length(); o.setMatrixAt(i, m4.compose(p.clone().add(q).multiplyScalar(.5), qt.setFromUnitVectors(Y1, d.normalize()), V(w, l, w))); }); }

  /* ---------- the astronaut, from behind ---------- */
  // a part's own axes, as it was sculpted: so its seams can be drawn on it
  const v3 = q => `vec3(${q.map(v => v.toFixed(4))})`, own = (c, X) => `vec3(${X.map(x => `dot(p-${v3(c)},${v3(x)})`)})`;
  const man = new T.Group(), SC = .84, AT = V(-.01, -.055, -.315); inn.add(man); W.pop(man);
  const cloth = (hs, fs = '', hat = 'F*') => INK(P, 'F=h;', `H=${hat}${hs.toFixed(1)};y=(p.x*.7+p.z*.7+p.y*.2)*3.;tone=smoothstep(.72,-.12,lit);pk=op*1.2-.05;so=.92;${fs}
    // where the folds turn flat to the eye the hatching would scribble: leave the paper bare
    {float gp=max(length(vec2(length(dFdx(p)),length(dFdy(p)))),1e-6);tone-=.55*(1.-smoothstep(.22,.55,length(vec2(dFdx(H),dFdy(H)))/gp/${hs.toFixed(1)}))*(1.-smoothstep(.5,.8,tone));}`, { head: 'attribute float h;', push: '.05' }), PART = { soft: cloth(3, 'H=mix(F,.25*p.z-p.y,smoothstep(-.06,-.20,p.y))*3.;tone+=.55*smoothstep(.02,-.10,p.y)*smoothstep(-.20,-.06,p.y)*step(p.z,0.);'), hard: cloth(2.4, '', '(p.y+p.x*.2)*'), helm: cloth(2.6, `vec3 l=${own([-.0739, .7048, .0629], [[.9874, .158, .0035], [-.158, .9874, 0], [-.0035, -.0006, 1]])};i=max(seam(abs(l.x)-.026,1.)*step(-.02,l.y+.25*step(l.z,0.)),seam(l.z-.05,1.));`, '(p.y+p.x*.2)*'), pack: cloth(2.2, `vec3 l=${own([-.0281, .3659, -.2260], [[.9950, .0995, 0], [-.0993, .9933, .0596], [.0059, -.0593, .9982]])};if(l.z<-.07){vec2 a=abs(l.xy-vec2(0.,.10))-vec2(.118,.108),b=abs(l.xy-vec2(0.,-.15))-vec2(.118,.063);float bolt=length(vec2(abs(l.x)-.06,l.y-.262));if(bolt<.045)tone=min(tone,.2);if(min(max(a.x,a.y),max(b.x,b.y))<.0)tone-=.12;
      i=max(seam(length(max(a,0.))+min(max(a.x,a.y),0.)-.012,1.),seam(length(max(b,0.))+min(max(b.x,b.y),0.)-.012,1.));i=max(i,1.-smoothstep(.0245,.0275,bolt));i=max(i,1.-smoothstep(.004,.0075,max(abs(l.y+.15),abs(l.x)-.05)));}`, '(p.y+p.z*.1)*'), gloves: cloth(4), boots: cloth(4, 'tone+=.10+1.2*smoothstep(-.30,-.62,n.y);'), glass: cloth(3, 'tone=2.;') }, parts = {};
  for (const n in PART) parts[n] = add(new T.BufferGeometry(), PART[n], .013, 0, man); man.visible = false; loadSuit().then(G => { man.visible = !!G.pack; for (const n in G) if (parts[n]) parts[n].geometry = parts[n].hull.geometry = G[n]; });
  // the clip on the belt that the line runs through
  { const steel = INK(P, '', 'tone=smoothstep(.62,.0,lit);H=u.x*3.;y=u.y*4.;pk=op-.1;so=.8;', { push: '.03' }), r = add(new T.TorusGeometry(.142, .024, 12, 48), steel, .012, 0, man); r.position.copy(AT); r.rotation.y = .80; r.hull.position.copy(AT); r.hull.rotation.copy(r.rotation); const s = add(new T.BoxGeometry(.07, .15, .05), steel, .012, 0, man); for (const o of [s, s.hull]) { o.position.set(AT.x, AT.y + .16, AT.z + .03); } }

  // the page's line: in from the left, a slack dip, through the clip, and on to the next window
  const HOME = at(.50, -.02, -1.5), REST = V(), NOW = V(), eu = new T.Euler(); const clip = V();
  const pose = (e, t, out) => { const b = Math.sin(t * .62) * .016, c = Math.sin(t * .47 + 1) * .012; man.position.set(HOME.x + c - e * .24 * k, HOME.y + b + e * .20, HOME.z + e * 2.35); man.rotation.set(-.05 - .16 * e + .02 * Math.sin(t * .41), Math.PI + .42 - .22 * e + .03 * Math.sin(t * .33), .10 + .16 * e + .02 * Math.sin(t * .37), 'YXZ'); man.scale.setScalar(SC * (1 + .10 * e)); man.updateMatrix(); return out.copy(AT).applyMatrix4(man.matrix); };
  pose(0, 0, REST);
  W.path = (y0, y1) => [V(-a * .86, y0 - .01, -.42), V(-a * .50, mix(y0, REST.y, .55), -1.5), V(-a * .06, REST.y - .23, -1.75), V(REST.x - .20, REST.y - .055, REST.z - .02), REST.clone(), V(REST.x + .20, REST.y + .03, REST.z), V(a * .74, mix(REST.y, y1, .45) + .07, -1.0), V(a * .92, y1 + .01, -.45)];
  // the line follows the clip, so the tube is laid again round a moving centre
  const RN = 161, RS = 15, C = Array.from({ length: RN }, V), M = Array.from({ length: RN }, V); let i0 = -1; const tan3 = V(), n1 = V(), n2 = V(), m2 = V(), Z = V(0, 0, 1);
  // an inked contour, so that the line sits in the drawing
  const edge = mesh(new T.BufferGeometry(), new T.ShaderMaterial({ side: T.BackSide, uniforms: { w: { value: .011 } }, vertexShader: 'uniform float w;void main(){vec4 m=modelMatrix*vec4(position+normal*w-vec3(0.,0.,.06),1.);gl_Position=projectionMatrix*viewMatrix*m;}', fragmentShader: 'void main(){gl_FragColor=vec4(.0040,.0036,.0056,1.);' + OUT })); inn.add(edge);
  const lay = () => { edge.geometry = W.thread.geometry; edge.visible = W.thread.visible;
    const g = W.thread.geometry, p = g.attributes.position, n = g.attributes.normal, r = W.fat || .07; if (i0 < 0) { let bd = 1e9; for (let i = 0; i < RN; i++) { C[i].set(0, 0, 0); for (let j = 0; j < RS - 1; j++) { const q = (i * RS + j) * 3; C[i].x += W.base[q]; C[i].y += W.base[q + 1]; C[i].z += W.base[q + 2]; } C[i].multiplyScalar(1 / (RS - 1)); const d = C[i].distanceToSquared(REST); if (d < bd) { bd = d; i0 = i; } } }
    clip.copy(NOW).sub(C[i0]); for (let i = 0; i < RN; i++) { const q = i < i0 ? ss(0, 1, i / i0) : ss(0, 1, (RN - 1 - i) / (RN - 1 - i0)); M[i].copy(C[i]).addScaledVector(clip, q); }
    { const far = 3 * Math.min(1, (W.g || 0) * 12); M[0].x -= far; M[RN - 1].x += far; } // going through, the frame opens wider than the line is long: carry both ends on past the screen
    for (let i = 0; i < RN; i++) { tan3.copy(M[Math.min(RN - 1, i + 1)]).sub(M[Math.max(0, i - 1)]).normalize(); n1.crossVectors(Z, tan3).normalize(); n2.crossVectors(tan3, n1); tan3.z *= .35; tan3.normalize(); m2.crossVectors(tan3, n1); for (let j = 0; j < RS; j++) { const v = j / (RS - 1) * TAU, s = Math.sin(v), c = -Math.cos(v), q = (i * RS + j) * 3; for (let x = 0; x < 3; x++) { const d = c * n1.getComponent(x) + s * n2.getComponent(x); p.array[q + x] = M[i].getComponent(x) + d * r; n.array[q + x] = c * n1.getComponent(x) + s * m2.getComponent(x); /* lit as if it lay flatter, or its steep end goes dull */ } } } p.needsUpdate = n.needsUpdate = true; if (W.tip.visible) W.tip.position.copy(M[Math.round(g.drawRange.count / 84)]); };

  // the ink ignores light; this one is for the line, so its left half does not go dull as it turns away
  { const l = new T.DirectionalLight('#fff', 1.1); l.position.set(4.5, 2, 2.6); W.root.add(l, l.target); }

  /* depth is sheared, never turned: the page's plane stays put, so the line always meets its two ends */
  const SH = new T.Matrix4(); inn.matrixAutoUpdate = false; let D0 = 9; const tan = Math.tan(11 / 57.29578);
  W.step = (dt, t, o, px, py) => {
    const s = W.root.scale.x, g = W.g || 0, H = innerHeight, r = W.hole.getBoundingClientRect(), go = ss(.05, 1, g), e = clamp(o, 0, 1.06) , b = e * (1 - go); P.K.value = s; P.op.value = e; if (!g) D0 = H / 2 / tan / s; const zk = D0 / 9.4;
    P.S.value = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75) * mix(small ? 3.4 : 4.6, 7, ss(0, 1, g)); P.fl.value += dt * (.006 + .016 * e); P.px.value = 1 / s;
    // vanishing point stays in the middle of the panel sideways; up and down it follows the scroll a little
    const tall = H > innerWidth * 1.2, ex = W.root.position.x / s / D0, ey = W.root.position.y / s / D0, D1 = H / 2 / tan / (r.height / 2 * (1 + Math.max(innerWidth / r.width, H / r.height) * 1.5)), dz = go * (D1 - 1.5 * -zk - (tall ? 9 : 6.6)), sx = -ex * .92 - px * .035 - go * (tall ? .02 : .085), sy = -ey * .6 - py * .02 - go * .03;
    SH.set(1, 0, sx, tall ? -.45 * ss(0, .5, g) : -.10 * go, 0, 1, sy, go * .02, 0, 0, zk, dz, 0, 0, 0, 1); inn.matrix.copy(SH);
    pose(b, t, NOW); lay(); const f = 1 - man.position.z / 9.4; P.man.value.set(man.position.x / f, man.position.y / f + .06, .16, 0);
  };
}
