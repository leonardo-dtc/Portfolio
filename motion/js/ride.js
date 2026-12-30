// The ride: a wordless trip. Up to the open end of the line, in, along it, and out into a room of beads that never sits still.
import * as T from './three.min.js';
import { clamp, ease, mix, ss, pass } from './core.js';
import { PARTS, geo } from './parts.js';

const END = -64, ROOM = END - 11, V = (x, y, z) => new T.Vector3(x, y, z);
const NOISE = `vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx)*2.-1.;}
vec3 flow(vec3 p){return vec3(sin(p.y*1.7+p.z)+cos(p.z*2.3-p.y*.6),sin(p.z*1.5+p.x*1.1)+cos(p.x*2.1+p.z*.7),sin(p.x*1.6-p.y)+cos(p.y*2.4+p.x*.5))*.5;}`;

// even scatter over a surface, with the direction it faces
function scatter(geos, n, size, who = []) {
  const T3 = []; let sum = 0; const a = V(), b = V(), c = V(); for (const [gi, g] of geos.entries()) { const p = g.attributes.position, ix = g.index; const m = ix ? ix.count : p.count; for (let i = 0; i < m; i += 3) { const k = j => ix ? ix.getX(i + j) : i + j; const A = V().fromBufferAttribute(p, k(0)), B = V().fromBufferAttribute(p, k(1)), C = V().fromBufferAttribute(p, k(2)), N = b.subVectors(B, A).cross(c.subVectors(C, A)).clone(), s = N.length(); if (s < 1e-9) continue; sum += s; T3.push([A, B, C, N.divideScalar(s), sum, who[gi] || 0]); } }
  const P = new Float32Array(n * 4), N = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const r = Math.random() * sum; let lo = 0, hi = T3.length - 1; while (lo < hi) { const m = lo + hi >> 1; T3[m][4] < r ? lo = m + 1 : hi = m; } const q = T3[lo]; let u = Math.random(), v = Math.random(); if (u + v > 1) { u = 1 - u; v = 1 - v; } a.copy(q[0]).multiplyScalar(1 - u - v).addScaledVector(q[1], u).addScaledVector(q[2], v).multiplyScalar(size); P.set([a.x, a.y, a.z, q[5]], i * 4); N.set([q[3].x, q[3].y, q[3].z, 0], i * 4); }
  return [P, N];
}

// what each loose part stands for on a real website
export const NEEDS = { play: 'Video', plus: 'Shop', tick: 'Bookings', page: 'Blog', bubble: 'Chat', slider: 'Sound', hash: 'Socials', toggle: 'Dark mode' };

export function ride({ renderer, env, gloss, small, onCatch }) {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(52, 1, .05, 160), PALE = new T.Color('#edf0f5'), INK = new T.Color('#0d0e13'), bg = PALE.clone(); scene.background = bg;
  const curve = new T.CatmullRomCurve3([[0, 0, 0], [0, 0, -5], [1.5, .6, -10], [5, 2.6, -14.5], [8, 1, -20], [6, -3, -26], [0, -4, -31], [-4, -1, -37], [-3, 1.5, -44], [0, .5, -51], [0, 0, -58], [0, 0, END]].map(p => V(...p))); curve.arcLengthDivisions = 600;
  const U = { t: { value: 0 }, run: { value: 0 }, lamp: { value: V(0, 0, -1) }, eye: { value: V() }, hit: { value: new T.Vector2(-9, 9) }, dark: { value: 0 }, bgc: { value: bg } };

  // the line from outside, and its inside
  const tube = new T.Mesh(new T.TubeGeometry(curve, small ? 380 : 700, 1, small ? 40 : 64), new T.ShaderMaterial({ side: T.DoubleSide, uniforms: U, vertexShader: 'varying vec3 n,w;varying vec2 u;void main(){u=uv;n=normal;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 n,w;varying vec2 u;uniform float t,run,dark;uniform vec3 lamp,eye,bgc;uniform vec2 hit;
    void main(){vec3 v=normalize(eye-w),N=normalize(n),l=normalize(vec3(-.4,.8,.5));vec3 red=vec3(1.,.052,.007);
    if(gl_FrontFacing){float d=clamp(dot(N,l),0.,1.),f=pow(1.-max(dot(N,v),0.),4.);vec3 r=reflect(-v,N);float soft=smoothstep(.72,.8,dot(r,normalize(vec3(-.35,.85,.3))))+.5*smoothstep(.86,.9,dot(r,normalize(vec3(.9,.25,.35))));vec3 c=red*(.42+.68*d)+vec3(1.,.5,.36)*f*.35+soft*.75;gl_FragColor=vec4(mix(c,bgc,smoothstep(26.,60.,distance(eye,w))),1.);}
    else{N=-N;float s=u.x*78.,a=u.y*6.28318,D=distance(eye,w);
      // tiles, laid like brickwork: glossy, with a gap between. The ones you point at light up, and a click sends a ring of light down the line
      vec2 k=vec2(s*1.15,u.y*18.);float row=floor(k.x);k.y+=mod(row,2.)*.5+row*.035;vec2 id=vec2(row,mod(floor(k.y),18.)),q=fract(k)-.5;vec2 e=abs(q)*vec2(.87,.349);vec2 hs=vec2(.435,.1745)-.012;float rr=.05,sd=length(max(e-hs+rr,0.))+min(max(e.x-hs.x+rr,e.y-hs.y+rr),0.)-rr,fw=fwidth(sd)+1e-4,tile=smoothstep(fw,-fw,sd),bev=smoothstep(-.05,0.,sd)*tile*exp(-D*.12);
      float r1=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453),r2=fract(r1*57.31);vec3 ax=normalize(dFdx(w)*0.+vec3(0.,0.,1.)),ay=normalize(cross(N,ax));N=normalize(N+(ax*sign(q.x)*step(e.y-hs.y,e.x-hs.x)+ay*sign(q.y)*step(e.x-hs.x,e.y-hs.y))*bev*.55);
      vec3 base=r1<.1?vec3(.86,.87,.9):r1<.19?vec3(.012,.013,.018):red*mix(.72,1.05,r2);float up=.62+.5*max(dot(N,normalize(vec3(-.3,.9,.35))),0.);
      vec3 rf=reflect(-v,N);float gl=smoothstep(.78,.86,dot(rf,normalize(vec3(-.25,.8,.55))))*.2+smoothstep(.9,.93,dot(rf,normalize(vec3(.7,-.2,.68))))*.12,fr=pow(1.-max(dot(N,v),0.),4.);
      float spot=pow(max(dot(-v,lamp),0.),34.),run1=pow(.5+.5*sin(s*.5-run*2.2),22.),ring=exp(-pow((s-hit.x-hit.y*26.)/1.4,2.))*exp(-hit.y*1.1),lamp1=step(.86,r2)*pow(.5+.5*sin(run*1.3+r1*40.),6.);
      vec3 c=base*up*(.2+.95*exp(-D*.13)+spot*.9)+gl*exp(-D*.05)+fr*vec3(.5,.12,.05)*.3;c+=mix(vec3(1.,.5,.3),vec3(1.),r2)*(spot*.16*r2+run1*.12+lamp1*.7)+vec3(1.,.86,.76)*ring*1.3;
      c=mix(vec3(.07,.004,.002)+vec3(1.,.25,.08)*(ring*.6+run1*.35+spot*.5),c,mix(tile,.9,smoothstep(10.,24.,D)));
      vec3 far=mix(vec3(.36,.014,.003),vec3(.02,.004,.004),dark);gl_FragColor=vec4(mix(c,far,smoothstep(7.,30.,D)),1.);}}` })); scene.add(tube);
  const lipM = new T.MeshPhysicalMaterial({ color: '#ff4314', roughness: .2, clearcoat: 1, clearcoatRoughness: .05, envMap: env, envMapIntensity: 1 }), lip = new T.Mesh(new T.TorusGeometry(1, .1, 24, 90), lipM), lip2 = lip.clone(); lip2.position.z = END; scene.add(lip, lip2, new T.HemisphereLight('#fff', '#8b93a3', .45)); const sun = new T.DirectionalLight('#fff', 1.5); sun.position.set(-4, 8, 6); scene.add(sun);

  // website parts loose in the line. They drift, and you can bat them away
  const kinds = Object.keys(NEEDS), loose = [], M = [gloss('#f3f3f1'), gloss('#141519')], count = small ? 32 : 48, got = []; // white ones are there to be caught; once you have one, its twins turn black
  const paint = L => L.o.children.forEach((m, j) => { const c = got.includes(L.k) ? 1 : 0; m.material = M[PARTS[L.k].m[j][1] ? 1 - c : c]; });
  for (let i = 0; i < count; i++) { const k = kinds[i * 3 % kinds.length], o = new T.Group(), u = mix(.05, .93, i / (count - 1)); PARTS[k].m.forEach(([, who], j) => o.add(new T.Mesh(geo(k, j), M[who ? 1 : 0]))); const size = .19 + (i * .37 % 1) * .08; o.scale.setScalar(size); const p = curve.getPointAt(u), q = curve.getTangentAt(u), s = V().crossVectors(q, V(0, 1, 0)).normalize(), up = V().crossVectors(s, q), A = i * 2.4, R = .34 + (i * .61 % 1) * .3; loose.push({ o, k, size, got: 0, home: p.addScaledVector(s, Math.cos(A) * R).addScaledVector(up, Math.sin(A) * R + .12), x: V(), v: V(), w: V(Math.sin(i), Math.cos(i * 2), Math.sin(i * 3)).multiplyScalar(.7), u }); scene.add(o); }

  /* ---------- the beads: every one has a place, a speed and a mind of its own ---------- */
  const m = small ? 110 : 212, n = m * m, FT = renderer.extensions.has('EXT_color_buffer_float') ? T.FloatType : T.HalfFloatType, rt = () => new T.WebGLRenderTarget(m, m, { type: FT, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false }), tex = d => { const x = new T.DataTexture(d, m, m, T.RGBAFormat, T.FloatType); x.needsUpdate = true; return x; };
  let P0 = rt(), P1 = rt(), V0 = rt(), V1 = rt(); const forms = {}, form = k => forms[k] ||= scatter(PARTS[k].m.map((_, j) => geo(k, j)), n, k === 'cursor' ? 3.1 : k === 'heart' ? 3.05 : 2.75, PARTS[k].m.map(q => q[1])).map(tex), seed = new Float32Array(n * 4).map(() => Math.random());
  const Q = { P: { value: null }, V: { value: null }, A: { value: null }, B: { value: null }, NA: { value: null }, NB: { value: null }, R: { value: tex(seed) }, t: U.t, dt: { value: .016 }, g: { value: 0 }, ro: { value: V() }, rd: { value: V(0, 0, -1) }, pv: { value: V() }, on: { value: 0 }, boom: { value: new T.Vector4(0, 0, 0, 9) }, first: { value: 1 }, live: { value: 1 }, turn: { value: 0 } };
  const AIM = `uniform sampler2D P,V,A,B,R,NA,NB;uniform float t,dt,g,on,first,live,turn;uniform vec3 ro,rd,pv;uniform vec4 boom;${NOISE}
    mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
    vec3 place(float k,vec2 u,vec4 r,out vec3 n){n=vec3(0.);
      if(k<.5){float R=1.5+4.6*pow(r.x,.62),a=r.y*6.2832+t*2.1/pow(R,.8);vec3 p=vec3(cos(a)*R,(r.z-.5)*(.25+.24*R)+sin(a*3.+R*2.-t)*.18,sin(a)*R);p.yz*=rot(.52);p.xy*=rot(.28);return p;}
      if(k<1.5){vec3 p=texture2D(A,u).xyz;n=texture2D(NA,u).xyz;p*=1.+pow(r.w,14.)*.22;p.xz*=rot(turn);n.xz*=rot(turn);p.y+=sin(t*.9)*.12;return p;}
      if(k<2.5){float b=1.+.055*pow(.5+.5*sin(t*3.4),6.)+pow(r.w,14.)*.2;vec3 p=texture2D(B,u).xyz*b;n=texture2D(NB,u).xyz;p.xz*=rot(turn*.8);n.xz*=rot(turn*.8);return p;}
      vec2 q=(vec2(u.x,u.y)-.5)*vec2(30.,21.)+(r.xy-.5)*.12;float h=sin(q.x*.55+t*.9)*.42+sin(q.y*.8-t*.7+q.x*.25)*.38+sin((q.x+q.y)*1.3+t*1.3)*.13;n=normalize(vec3(-cos(q.x*.55+t*.9)*.23,1.,-cos(q.y*.8-t*.7+q.x*.25)*.3));return vec3(q.x,h-2.3,q.y-3.);}
    vec3 goal(vec2 u,out vec3 n){vec4 r=texture2D(R,u);float s=clamp(g+(r.w-.5)*.5*step(.01,g)*step(g,2.99),0.,3.),i=min(floor(s),2.),f=s-i;f=f*f*(3.-2.*f);vec3 a,b;vec3 x=place(i,u,r,a),y=place(i+1.,u,r,b);n=mix(a,b,f);return mix(x,y,f);}`;
  const sv = pass(AIM + `void main(){vec3 p=texture2D(P,u).xyz,v=texture2D(V,u).xyz,n;vec4 r=texture2D(R,u);vec3 q=goal(u,n);if(first>.5){gl_FragColor=vec4(0.);return;}
      vec3 d=q-p;float far=length(d);v+=d*(9.+11.*r.x)/(1.+far*.35)*dt;v+=flow(p*.55+t*.35+r.xyz)*(.5+far*1.1)*dt*live;v*=exp(-dt*(3.1+1.6*r.y));
      // the cursor is a hand dragged through them
      vec3 o=p-ro;vec3 c=o-rd*dot(o,rd);float l=length(c),w=exp(-l*l*1.5)*on;v+=normalize(c+1e-4)*w*34.*dt+pv*w*3.4*dt;
      vec3 b=p-boom.xyz;float k=length(b),sh=exp(-pow((k-boom.w*9.)*1.1,2.))*exp(-boom.w*2.2);v+=normalize(b+vec3(0.,.05,.12))*sh*95.*dt;gl_FragColor=vec4(v,1.);}`, Q), sp = pass(AIM + `void main(){vec3 n;if(first>.5){gl_FragColor=vec4(goal(u,n)*1.9,1.);return;}gl_FragColor=vec4(texture2D(P,u).xyz+texture2D(V,u).xyz*dt,1.);}`, Q);
  const bg2 = new T.BufferGeometry(), uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = (i % m + .5) / m; uv[i * 2 + 1] = ((i / m | 0) + .5) / m; } bg2.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); bg2.setAttribute('q', new T.BufferAttribute(uv, 2));
  const K = { ...Q, px: { value: 1 }, show: { value: 0 } }, beads = new T.Points(bg2, new T.ShaderMaterial({ uniforms: K, vertexShader: AIM + `attribute vec2 q;uniform float px,show;varying vec3 c;varying float lit,fz;void main(){vec3 n;vec4 r=texture2D(R,q);vec3 p=texture2D(P,q).xyz,v=texture2D(V,q).xyz;goal(q,n);vec4 m=modelViewMatrix*vec4(p,1.);
      float k1=clamp(g,0.,1.),k2=clamp(g-1.,0.,1.),k3=clamp(g-2.,0.,1.),fa=texture2D(A,q).w,fb=texture2D(B,q).w,wh=mix(mix(mix(.6,mix(.94,.03,fa),k1),mix(.05,.95,fb),k2),.8,k3),re=mix(mix(mix(.86,.97,k1),.97,k2),.93,k3);c=r.z<wh?vec3(.8,.81,.83):r.z<re?vec3(1.,.058,.009):vec3(.05,.052,.065);float sea=smoothstep(2.2,3.,g);float fast=clamp(length(v)*.09,0.,1.);c=mix(c,vec3(1.,.13,.03),fast*.75);
      vec3 L=normalize(vec3(-.45,.8,.55));float has=clamp(length(n),0.,1.);lit=mix(.95,.07+1.25*pow(clamp(dot(normalize(n+1e-5),L)*.56+.44,0.,1.),1.5),has);lit=mix(lit,1.,fast*.6);fz=smoothstep(12.,23.,-m.z);float s=(.022+.05*r.x*r.x*r.x)*mix(1.,1.45,sea);gl_PointSize=s*show*px/-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec3 c;varying float lit,fz;uniform float px;void main(){vec2 q=gl_PointCoord*2.-1.;q.y=-q.y;float d=dot(q,q);if(d>1.)discard;vec3 n=vec3(q,sqrt(1.-d));float k=clamp(dot(n,normalize(vec3(-.45,.75,.5))),0.,1.),h=pow(k,24.);vec3 o=c*(.16+.95*k)*lit+h*.55*lit+c*pow(1.-n.z,2.5)*.25;gl_FragColor=vec4(mix(o,vec3(.004,.0044,.0065),fz),1.);}` })); beads.frustumCulled = false; beads.position.z = ROOM; scene.add(beads);
  const run = (s, to) => { renderer.setRenderTarget(to); renderer.render(s, FLAT); }, FLAT = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const ray = new T.Raycaster(), a = V(), b = V(), look = V(), prev = V(), at = V(), pl = new T.Plane(V(0, 0, 1), 0); let at2 = null, turnAt = 0, page = 0, swap = -1, first = true, speed = 0, was = 0, fast = 0;
  // where the camera is for each part of the trip
  const track = (k, W) => { const u = ss(.17, .56, k) * .5 + clamp((k - .17) / .39) * .5; if (k < .17) { const e = ss(0, .17, k); cam.position.set(mix(W > 1 ? 6.4 : 3.2, 0, e), mix(2.6, 0, e), mix(W > 1 ? 9.5 : 13, 1.6, e * e * .5 + e * .5)); look.set(mix(W > 1 ? 1.6 : .8, 0, e), mix(.4, 0, e), mix(-4, -6, e)); } else if (u < 1) { const w = Math.max(0, u); curve.getPointAt(w, cam.position); if (w < .02) cam.position.lerp(a.set(0, 0, 1.6), 1 - w / .02); const v = w + .045; v < 1 ? curve.getPointAt(v, look) : look.set(0, 0, END - (v - 1) * 78); } else { const e = ss(.56, .63, k); cam.position.set(0, 0, mix(END, END - 1.2, e)); look.set(0, -.95 * e, ROOM); /* leaves room for the tray */ } return u; };
  // the beads build what you caught, two at a time; a click knocks them down and moves on to the next
  const show = () => { const l = got.length > 1 ? got : got.length ? [got[0], 'heart'] : ['cursor', 'heart'], a = form(l[page % l.length]), b = form(l[(page + 1) % l.length]); Q.A.value = a[0]; Q.NA.value = a[1]; Q.B.value = b[0]; Q.NB.value = b[1]; }; show();
  const mark = () => { loose.forEach(paint); page = 0; show(); };
  return { scene, cam, lit: false, got, loose, room: false,
    take(k, on) { const i = got.indexOf(k); if (on && i < 0) got.push(k); else if (!on && i >= 0) { got.splice(i, 1); for (const L of loose) if (L.k === k) L.got = 0; } else return; mark(); if (on) { page = got.length - 1; show(); } },
    shoot() { U.hit.value.set(at2 || 0, 0); Q.boom.value.set(at.x, at.y, at.z, 0); if (this.room) swap = .32; },
    step(dt, t, k, S, ptr, asp) { // ptr: where the cursor is inside the frame, or null
      U.t.value = t; const d = clamp((k - was) / dt, -1, 1); was = k; speed = ease(speed, d, 4, dt); if (!S.still) U.run.value += dt * (1.5 + Math.abs(speed) * 60); fast = ease(fast, clamp(Math.abs(speed) * 5), 4, dt); cam.aspect = asp; cam.fov = (asp > 1 ? 52 : 66) + fast * 16 * ss(.15, .3, k); cam.updateProjectionMatrix(); const u = track(k, asp); at2 = u * 78; U.dark.value = ss(.45, .6, u); bg.copy(u > .5 ? INK : PALE); U.hit.value.y += dt;
      const inside = k > .17 && u < 1, mx = ptr ? ptr.x : 0, my = ptr ? ptr.y : 0; at.x = 0; cam.up.set(inside ? Math.sin(u * 9) * .35 : 0, 1, 0); cam.lookAt(look); const px = this.px = ease(this.px || 0, mx, 3, dt), py = this.py = ease(this.py || 0, my, 3, dt); cam.translateX(px * (inside ? .3 : .55)); cam.translateY(py * (inside ? .26 : .35)); cam.lookAt(look); cam.updateMatrixWorld(); U.eye.value.copy(cam.position);
      ray.setFromCamera(b2.set(mx, my), cam); U.lamp.value.lerp(ray.ray.direction, 1 - Math.exp(-dt * 7)).normalize();
      tube.visible = lip.visible = lip2.visible = u < 1; lip.visible &&= u < .3; lip2.visible &&= u > .5;
      for (const L of loose) { L.o.visible = u < 1 && Math.abs(L.u - u) < .34 && !(k < .17 && L.u > .2); if (!L.o.visible) continue;
        // caught: it drops into the tray and shrinks away
        if (L.got) { L.got = Math.min(1, L.got + dt * 2.4); a.set(0, -.42, -1.1).applyMatrix4(cam.matrixWorld); L.o.position.lerp(a, 1 - Math.exp(-dt * (4 + 22 * L.got))); L.o.scale.setScalar(L.size * Math.max(.001, (1 - L.got) * (1 + Math.sin(L.got * 3.14) * .5))); L.o.rotation.y += dt * 14; L.o.visible = L.got < 1; continue; }
        L.o.scale.setScalar(L.size); b.copy(L.home).add(L.x); const mine = got.includes(L.k); if (ptr) { ray.ray.closestPointToPoint(b, a); a.subVectors(b, a); const l = a.length(); const far = b.distanceTo(cam.position); if (!mine && k > .1 && l < (S.touch ? .42 : .28) + far * .035 && far < 12 && far > .5) { L.got = .001; got.push(L.k); mark(); U.hit.value.set(at2 || 0, 0); onCatch?.(L.k); continue; } if (l < .34 && far < 9) { L.v.addScaledVector(a.divideScalar(l || 1), (.34 - l) * 40 * dt); L.w.x += dt * 9; L.w.y += dt * 7; } } const nr = b.distanceTo(cam.position); if (nr < 1.1) { a.subVectors(b, cam.position).divideScalar(nr); L.v.addScaledVector(a, (1.1 - nr) * 14 * dt); } L.v.addScaledVector(L.x, -dt * 5).multiplyScalar(Math.exp(-dt * 1.9)); L.x.addScaledVector(L.v, dt); if (!S.still) { L.o.rotation.x += L.w.x * dt; L.o.rotation.y += L.w.y * dt; L.o.rotation.z += L.w.z * dt; } L.w.multiplyScalar(Math.exp(-dt * .3)); L.o.position.copy(L.home).add(L.x); }
      this.room = k > .57 && k < .9; if (swap > 0 && (swap -= dt) <= 0) { page++; show(); } const on = this.lit = k > .36; beads.visible = on; if (!on) return; Q.g.value = k < .66 ? ss(.58, .68, k) : k < .82 ? 1 + ss(.74, .82, k) : 2 + ss(.88, .95, k); Q.turn.value = Math.sin(t * .5) * .5 + (k - .7) * 2.2; K.show.value = ss(.36, .5, k); Q.live.value = S.still ? 0 : 1;
      Q.ro.value.copy(ray.ray.origin).sub(beads.position); Q.rd.value.copy(ray.ray.direction); pl.constant = -ROOM; if (ptr && ray.ray.intersectPlane(pl, a)) { a.sub(beads.position); at.copy(a); a.sub(prev).divideScalar(Math.max(dt, .008)).clampLength(0, 26); if (this.fresh) a.set(0, 0, 0); Q.pv.value.lerp(a, 1 - Math.exp(-dt * 16)); prev.copy(at); this.fresh = false; } else { Q.pv.value.multiplyScalar(.9); this.fresh = true; at.set(0, 0, 0); } Q.on.value = ease(Q.on.value, ptr ? 1 : 0, 8, dt); Q.boom.value.w += dt;
      Q.dt.value = Math.min(dt, .034); Q.first.value = first ? 1 : 0; Q.P.value = P0.texture; Q.V.value = V0.texture; run(sv, V1); [V0, V1] = [V1, V0]; Q.V.value = V0.texture; run(sp, P1); [P0, P1] = [P1, P0]; Q.P.value = P0.texture; first = false; renderer.setRenderTarget(null);
    },
    draw(to) { K.px.value = to.height / Math.tan(cam.fov / 114.59) ; renderer.setRenderTarget(to); renderer.render(scene, cam); renderer.setRenderTarget(null); } };
}
const b2 = new T.Vector2();
