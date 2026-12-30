// A comic panel, inked as you look: the great bell hangs off the page's own line, and what was asleep in it swims out with the moon in its belly
import * as T from './three.min.js';
import { clamp, mix, ss } from './core.js';
import { CUT, HOLES, OUT, TAU, V, hollow, lin, mesh, poly, rect, rnd } from './w-kit.js';

const BONE = '#fbfaf6', PINK = '#ff4f8b', PALE = '#ffc0d6', MOON = '#ffb62e', END = OUT.slice(0, -1), g3 = h => `vec3(${lin(h).toArray().map(v => v.toFixed(4))})`;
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

/* ---------- the whale was sculpted elsewhere: one packed file, read once ---------- */
let beast; const loadWhale = () => beast ||= import('./w-splash-figure.js').then(m => new Response(new Blob([Uint8Array.from(atob(m.default), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()).then(buf => {
  const b = new Uint8Array(buf), n = new DataView(buf).getUint32(0, true), M = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))).reach, at = 4 + n, out = {}, read = (o, n, f) => { let p = 0; for (let i = 0; i < n; i++) { const z = b[o + i] | b[o + n + i] << 8; p = (p + (z >>> 1 ^ -(z & 1))) << 16 >> 16; f(i, p); } return o + n * 2; };
  for (const q of M) { const p = new Float32Array(q.v * 3), h = new Float32Array(q.v), I = new Uint16Array(q.i); let o = at + q.o; for (let k = 0; k < 3; k++) o = read(o, q.v, (i, x) => { p[i * 3 + k] = x * q.s + q.lo[k]; }); o = read(o, q.v, (i, x) => { h[i] = x / 500; }); for (let c = 0; c < 6; c++) o = read(o, q.i / 6, (i, x) => { I[i * 6 + c] = x + (c ? I[i * 6] : 0); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(q.v * 2), 2)); g.setAttribute('h', new T.BufferAttribute(h, 1)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeVertexNormals(); out[q.n] = g; }
  return out; }).catch(() => (beast = null, {}));

export function splash(W, { U, small }) {
  const { inn, rim, a } = W, k = a / 1.62, P = { t: U.t, op: { value: 0 }, S: { value: 5 }, K: { value: 1 } }, add = (g, m, w = 0, n = 0, to = inn) => { const o = n ? new T.InstancedMesh(g, m, n) : mesh(g, m); o.frustumCulled = false; to.add(o); if (w) { const h = n ? new T.InstancedMesh(g, outline(m, w), n) : mesh(g, outline(m, w)); if (n) h.instanceMatrix = o.instanceMatrix; h.frustumCulled = false; to.add(h); o.hull = h; } return o; };
  /* the panel: torn-free paper, and a border ruled by hand whose strokes run past the corners */
  const black = new T.MeshBasicMaterial({ color: '#0b0b0d', side: T.DoubleSide }), paper = new T.MeshBasicMaterial({ color: BONE, side: T.DoubleSide });
  rim.add(mesh(new T.ShapeGeometry(hollow(HOLES.splash(a, .15, .004), rect(a - .001, .999, .004, 1))), paper, 0, 0, .004));
  const rule = (x0, y0, x1, y1, w, s, b = .023) => { const n = 60, L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / L, ny = (x1 - x0) / L, A = [], B = []; for (let i = 0; i <= n; i++) { const q = i / n, j = Math.sin(q * 5 + s) * .004 + Math.sin(q * 17 + s * 3) * .0016, e = w * (.62 + .3 * Math.sin(q * 3.1 + s * 2) + .16 * Math.sin(q * 23 + s)) * Math.min(1, Math.sqrt(Math.min(q, 1 - q) * 26) + .12), x = x0 + (x1 - x0) * q + nx * j, y = y0 + (y1 - y0) * q + ny * j; A.push([x + nx * e, y + ny * e]); B.push([x - nx * b, y - ny * b]); } return new T.ShapeGeometry(poly([...A, ...B.reverse()])); };
  { const o = .045, l = [[-a - o, 1.006, a + o * 1.5, 1.006, .034, 1], [a + o, -1.006, -a - o * 1.6, -1.006, .04, 4], [-a - .006, -1 - o, -a - .006, 1 + o * 1.3, .036, 2], [a + .006, 1 + o, a + .006, -1 - o, .034, 7]]; l.forEach(v => rim.add(mesh(rule(...v), black, 0, 0, .008))); for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, g = rect(.0022 + rnd(i) * .003, .012 + rnd(i + 5) * .022, .002, 1); rim.add(mesh(new T.ShapeGeometry(poly(g)), black, (rnd(i + 2) * 1.8 - .9) * a, s * (1.1 + rnd(i + 8) * .015), .01)); } const q = .052; [[-a + q, 1 - q, a - q, 1 - q, 3], [a - q, q - 1, q - a, q - 1, 6], [q - a, q - 1, q - a, W.y0 - .12, 5], [q - a, W.y0 + .12, q - a, 1 - q, 8], [a - q, 1 - q, a - q, W.y1 + .13, 9], [a - q, W.y1 - .12, a - q, q - 1, 2]].forEach(([x, y, u, v, s]) => rim.add(mesh(rule(x, y, u, v, .006, s, .003), paper, 0, 0, .009))); }
  // a place in the picture: across and up as they look on the paper, and how far behind it
  const at = (x, y, z) => V(x * k * (1 - z / 9.4), y * (1 - z / 9.4), z), m4 = new T.Matrix4(), Y1 = V(0, 1, 0);

  /* ---------- a sky cut in long strokes ---------- */
  add(new T.PlaneGeometry(34, 24), INK(P, '', `i=1.;tone=-1.;vec2 q=vec2(p.x*.96+p.y*.28,p.y*.96-p.x*.28);float px=max(length(vec2(dFdx(p.x),dFdy(p.x))),1e-5);
    for(int n=0;n<2;n++){float f=n==0?2.6:4.7,H1=q.y*f+ns(vec2(q.x*.35,float(n)*9.))*.5,id=floor(H1),r=h2(vec2(id,float(n)*7.+1.)),run=ns(vec2(q.x*(.30+r*.5)+r*40.+t*.05,id*3.7)),w=(run-(n==0?.50:.62))*.42*(.4+r);float d=(w-abs(fract(H1)-.5))/f/px;i=min(i,1.-clamp(d+.5,0.,1.));}
    c=${g3(BONE)};`)).position.set(0, 0, -7.2);

  /* ---------- the town, small, on its own strings ---------- */
  { const N = small ? 30 : 46, box = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), roof = new T.CylinderGeometry(.0001, .74, .62, 4, 1).rotateY(TAU / 8).translate(0, 1.30, 0), wall = INK(P, '', `H=p.x*2.+p.z*2.;y=p.y*3.;tone=smoothstep(.55,-.05,lit)+.08;so=.72;vec2 g=vec2((abs(n.z)>.6?p.x:p.z)*3.+1.5,p.y*3.),f=abs(fract(g)-.5);float r=h2(floor(g)+I*3.1);if(p.y<.98&&max(f.x*1.25,f.y)<.27&&r>.25){tone=-1.;if(r>.62)c=${g3(MOON)};else i=1.;}`, { push: '.05' }), tile = INK(P, '', `H=p.y*7.;y=p.x*4.;tone=smoothstep(.9,.05,lit)+.25;so=.86;`, { push: '.05' });
    const A = add(box, wall, .010, N), B = add(roof, tile, .010, N), q0 = new T.Quaternion(), L = []; for (let i = 0; i < N; i++) { const z = -4.6 + (i / N) * 3.3, x = (rnd(i * 3.7) * 2 - 1) * (a / k + .2), hill = -.93 + .20 * Math.exp(-(((x + .75) / .55) ** 2)) + (-1.3 - z) * .035, h = .13 + rnd(i + 9) * .20, w = .115 + rnd(i + 31) * .07, p = at(x, hill - .07, z), f = 1 - z / 9.4; q0.setFromAxisAngle(Y1, (rnd(i + 60) - .5) * 1.3); m4.compose(p, q0, V(w * f, h * f, w * f)); A.setMatrixAt(i, m4); B.setMatrixAt(i, m4.compose(p.clone().add(V(0, h * f - w * f * .98, 0)), q0, V(w * f, w * f, w * f))); if (i % 5 === 1) L.push([p.clone().add(V(0, (h + w * .5) * f, 0)), z]); }
    // the ground they stand on, and the strings that hold it all up
    add(new T.PlaneGeometry(16, 3, 60, 1).translate(0, at(0, -1.02, -1.4).y - 1.62, -1.4), INK(P, 'q.y+=.09*sin(q.x*1.3+1.)+.05*sin(q.x*3.1);', `H=p.y*3.+p.x*.25;y=p.x*2.;tone=.50+.25*sin(p.x*2.+1.);`));
    const S1 = add(new T.CylinderGeometry(1, 1, 1, 6), new T.MeshBasicMaterial({ color: BONE }), 0, L.length); L.forEach(([p, z], i) => S1.setMatrixAt(i, m4.compose(V(p.x, p.y + 6, p.z), q0.identity(), V(.0045 * (1 - z / 9.4), 12, .0045 * (1 - z / 9.4))))); }

  /* ---------- what was asleep in it. The moon it swallowed lights it from inside ---------- */
  const whale = new T.Group(), WU = { gl: { value: 0 }, wt: { value: 0 } }; inn.add(whale); W.pop(whale); whale.visible = false;
  { const skin = INK(P, 'F=h;float bx=q.x/8.;q.y+=sin(q.x*.32-wt)*(.22+.18*step(q.x,-3.))*(1.-bx)*(1.-bx);q.y-=.35*bx*bx*2.6;n.xy=normalize(vec2(n.x+n.y*.22*bx,n.y));', `H=F*3.2;y=p.x*1.2;tone=smoothstep(.62,-.25,lit)*.95+.06;so=.86;c=lit<.02?${g3(PINK)}:${g3(PALE)};
      {float gp=max(length(vec2(length(dFdx(p)),length(dFdy(p)))),1e-6);tone-=.5*(1.-smoothstep(.22,.55,length(vec2(dFdx(H),dFdy(H)))/gp/3.2));}
      float gd=length((p-vec3(2.2,.1,0.))*vec3(.62,.86,1.)),gz=gl*(1.95+.10*sin(t*1.3));if(gd<gz){float rb=p.x*1.9+p.y*.3,rw=max(fwidth(rb),1e-4);tone=-1.;c=gd<gz*.55?${g3(BONE)}:${g3(MOON)};i=clamp((abs(fract(rb)-.5)-.36)/rw+.5,0.,1.);}
      {vec3 e=vec3(p.x-4.9,p.y+.35,abs(p.z)-1.5);float d=length(e.xy);if(d<.20&&abs(e.z)<1.2){tone=-1.;i=d<.12?1.:0.;c=${g3(BONE)};}}`, { head: 'attribute float h;uniform float wt;', push: '.05' }); skin.uniforms.gl = WU.gl; skin.uniforms.wt = WU.wt; skin.fragmentShader = 'uniform float gl;' + skin.fragmentShader;
    const line = outline(skin, .011), b = mesh(new T.BufferGeometry(), skin), h = mesh(new T.BufferGeometry(), line); whale.add(b, h); loadWhale().then(G => { if (!G.body) return; b.geometry = h.geometry = G.body; whale.visible = true; W.pops.forEach(g => g.traverse(o => o.layers.enable(1))); }); }

  /* ---------- the great bell ---------- */
  const bell = new T.Group(), BS = .205, BH = 4.23; inn.add(bell);
  { const c = new T.CatmullRomCurve3([[2.62, 0], [2.70, .10], [2.58, .30], [2.30, .72], [2.05, 1.30], [1.88, 2.0], [1.76, 2.8], [1.62, 3.45], [1.30, 3.92], [.80, 4.15], [.30, 4.22], [.02, 4.23]].map(q => V(q[0], q[1], 0)), false, 'centripetal').getPoints(64).map(q => new T.Vector2(Math.max(.01, q.x), q.y));
    const M1 = INK(P, '', `H=p.y*1.6+sin(p.x*1.4)*.10;y=atan(p.x,p.z)*6.;tone=smoothstep(.80,-.05,lit)*.92;so=.88;float by=p.y,bp=max(fwidth(by),1e-4);for(int n=0;n<5;n++){float y0=n==0?.46:n==1?.62:n==2?2.55:n==3?2.72:3.30;i=max(i,clamp((.030-abs(by-y0))/bp+.5,0.,1.));}
      float ba=atan(p.x,p.z)/6.283185*22.,bw=max(fwidth(ba),1e-4);if(by>2.74&&by<3.26){vec2 e=vec2(fract(ba)-.5,(by-3.)*2.);i=max(i,clamp((.09-abs(length(e)-.32))/bw+.5,0.,1.));}
      float zx=p.x-(.30*sin(p.y*2.1+.6)+.16*(abs(fract(p.y*.9)*2.-1.)*2.-1.)+.07*(abs(fract(p.y*2.7+.3)*2.-1.)*2.-1.)),cw=(.05+.13*op)*smoothstep(4.0,.3,p.y);if(p.z>0.&&p.y<3.9){float zd=(cw-abs(zx))/max(fwidth(zx),1e-4);float rim=clamp(zd+3.,0.,1.),in1=clamp(zd-.5,0.,1.);i=max(i,rim);c=mix(c,${g3(MOON)},in1);i=mix(i,0.,in1);if(in1>.5)tone=-1.;}`, { push: '.04' });
    const g = add(new T.LatheGeometry(c, small ? 64 : 96), M1, .013, 0, bell), t = add(new T.TorusGeometry(.62, .16, 12, 40), INK(P, '', 'tone=smoothstep(.62,.0,lit);H=u.x*3.;y=u.y*4.;so=.8;'), .012, 0, bell), k2 = add(new T.SphereGeometry(.42, 20, 14), INK(P, '', 'tone=1.2;'), .010, 0, bell); for (const o of [g, g.hull]) o.position.y = -BH - .62; for (const o of [t, t.hull]) { o.rotation.y = 1.12; } for (const o of [k2, k2.hull]) o.position.y = -BH - .70; bell.scale.setScalar(BS); }

  // the page's line: in from the left, down under the weight of the bell, and on to the next window
  const HOME = at(.58, .30, -1.3), REST = V(), NOW = V(), clip = V();
  const pose = (e, t, out) => { const w = Math.sin(t * .9) * (.035 + .07 * e); bell.position.set(HOME.x + w * .12, HOME.y + Math.sin(t * .62) * .010 - e * .05, HOME.z); bell.rotation.set(.06, -.35, w, 'YXZ'); const n = Math.sin(t * .5);
    whale.position.set(mix(-.52, -.40, e) * k + Math.sin(t * .31) * .02, mix(.17, .24, e) + n * .025, mix(-2.1, 1.1, e)); whale.rotation.set(.16 + .10 * e, -.62 - .16 * e, .30 + n * .03 - .05 * e, 'YXZ'); whale.scale.setScalar(mix(.150, .128, e) * Math.min(1, k * 1.04)); WU.gl.value = 1.14 + .03 * e; WU.wt.value = t * 1.3; return out.copy(bell.position); };
  pose(0, 0, REST);
  W.path = (y0, y1) => [V(-a * .86, y0 - .01, -.42), V(-a * .46, mix(y0, REST.y, .30) + .10, -1.2), V(mix(-a, REST.x, .74), REST.y + .17, -1.3), V(REST.x - .17, REST.y + .035, REST.z), REST.clone(), V(REST.x + .17, REST.y + .035, REST.z), V(a * .74, mix(REST.y, y1, .45) + .07, -1.0), V(a * .92, y1 + .01, -.45)];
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
    P.S.value = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75) * mix(small ? 3.4 : 4.6, 7, ss(0, 1, g));
    // vanishing point stays in the middle of the panel sideways; up and down it follows the scroll a little
    const tall = H > innerWidth * 1.2, ex = W.root.position.x / s / D0, ey = W.root.position.y / s / D0, D1 = H / 2 / tan / (r.height / 2 * (1 + Math.max(innerWidth / r.width, H / r.height) * 1.5)), dz = go * (D1 - 1.5 * -zk - (tall ? 9 : 6.6)), sx = -ex * .92 - px * .035 - go * (tall ? .02 : .085), sy = -ey * .6 - py * .02 - go * .03;
    SH.set(1, 0, sx, tall ? -.45 * ss(0, .5, g) : -.10 * go, 0, 1, sy, go * .02, 0, 0, zk, dz, 0, 0, 0, 1); inn.matrix.copy(SH);
    pose(b, t, NOW); lay();
  };
}
