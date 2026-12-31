// 5. The Petrova line. A lone astronaut on a tether sees only black, until the visor is switched to infrared.
import { T, V, ink, pal, mix, ss, clamp, rng, camera, shoot, mesh, group, Tubes, backdrop, BRUSH, noise3 } from './kit.js';
import { fig } from './figs.js';

export default function ({ small }) {
  const scene = new T.Scene(), cam = camera(.05, 1500), r = rng(55);
  /* the visor: a ragged brush edge that opens from the hand. uW: centre, radius, how much is left when it fades */
  const W = { uW: { value: new T.Vector4(0, 0, 0, 1) }, uT: { value: 0 } }, WIPE = 'uniform vec4 uW;uniform float uT;float wip(vec2 q){vec2 d=q-uW.xy;float a=atan(d.y,d.x)/6.283185+.5;float b=N(vec2(a*2.,.21)).x*.5+N(vec2(a*7.,.53)).y*.3+N(vec2(a*15.,.37)).z*.2;return uW.z*(.66+.62*b)-length(d);}float seen(vec2 q){return step(0.,wip(q))*step(N(q*vec2(.5,2.)+.3).w*.9+.05,uW.w);}';
  const QF = 'vec2 sq=(gl_FragCoord.xy/uRes-.5)*vec2(uRes.x/uRes.y,1.);float ir=seen(sq);';
  // the distant star, the void, and the pink left on the glass by the hand
  const bu = { ...W, uStar: { value: new T.Vector3(0, 0, 0) }, uB: { value: 0 } };
  backdrop(scene, bu, `I=9.;col=0.;float w=wip(q);if(uW.z>.001&&w>0.){
    float keep=step(N(q*vec2(.5,2.)+.3).w*.9+.05,uW.w);
    vec2 d=q-uStar.xy;float L=length(d),a=atan(d.y,d.x)/6.283185+.5,sc=max(uStar.z,.01),st=(.009+.009*uB)*sc;
    float ray=N(vec2(a*5.,.3)).x*.5+N(vec2(a*13.,.6)).y*.5,ln=N(vec2(a*60.,L*.5)).z;
    if(uStar.z>.5&&keep>.5){if(L<st){I=-9.;}else if(L>st*1.45&&L<st*1.45+(.035+.055*uB)*sc*(.30+.55*ray+.75*pow(hash(floor(a*56.)),3.))&&abs(fract(a*56.)-.5)<.30-.22*(L-st)/(.05+.08*uB)/sc){I=-9.;col=L<st*2.4?3.:2.;}}
    // where the hand has just been the brush is still wet
    vec2 h=q-uW.xy;float ha=atan(h.y,h.x)/6.283185+.5,edge=w/(.03+.10*uW.z);if(edge<1.){float br=N(vec2(ha*31.,length(h)*.7)).z*.6+N(vec2(ha*90.,length(h)*.35)).y*.4;if(br>.40+.45*edge&&keep>.5){I=-9.;col=edge<.35?3.:2.;}}
  }`, BRUSH + WIPE + 'uniform vec3 uStar;uniform float uB;');

  /* ---------- the ship: a plain barrel of plates, frames, tanks and lattice ---------- */
  const R = 9, ship = group(scene, -12.6, -13.4, 0); ship.rotation.y = -.10;
  const HU = { ...W, uSun: undefined, uDawn: { value: 0 } }; delete HU.uSun;
  // sunlight reaches the hull from the far end and travels toward us; in infrared the plates glow pink
  const LIGHT = QF + 'float dw=smoothstep(-6.,6.,vW.z+uDawn+(N(vW.xy*.05).x-.5)*9.);tone=mix(1.2,tone,dw);outl*=step(.12,dw);if(ir>.5){float sd=step(.70,tone);col=tone>.5?2.:3.;tone=min(tone,.80);}';
  const metal = o => ink({ hat: 'pos', axis: [0, 0, 1], hs: 2.4, S: 5.5, tone: [-.02, .96], rag: .25, brk: .3, bow: .10, side: T.DoubleSide, u: HU, ...o, fh: WIPE + 'uniform float uDawn;' + (o?.fh || ''), fs: (o?.fs || '') + LIGHT });
  const PLATE = `float an=atan(vO.x,vO.y)/6.283185,zz=vO.z/3.,rz=floor(zz),ax=an*26.+mod(rz,2.)*.5,rx=floor(ax);vec2 cell=vec2(rx,rz);float hv=hash2(cell*1.7+4.);
    float ua=6.283185*length(vO.xy)/26.;vec2 f=vec2(fract(ax),fract(zz)),dm=min(f,1.-f)*vec2(ua,3.);float px=max(length(vec2(dFdx(vO.z),dFdy(vO.z))),length(fwidth(vO.xy))*.7)+1e-5;
    tone+=(hv-.5)*.26;if(hv>.86)tone+=.20;
    float seam=min(dm.x,dm.y);float lod=1.-smoothstep(.03,.12,px);
    // a groove, with light caught on its lower lip
    tone+=.35*(1.-smoothstep(.0,.16,seam))*(1.-smoothstep(.012,.022,px));
    float sI=(max(.018,.62*px*uPx)-seam)/px;if(px<.16)I=max(I,sI);
    // rivets, in rows just inside each seam
    vec2 rv=dm.x<dm.y?vec2(dm.x-.17,fract(f.y*8.)*.375-.1875):vec2(dm.y-.17,(fract(f.x*6.)-.5)*ua/6.);float rd=length(rv),rr=.050;if(lod>.02&&rd<rr*1.55){float hi=dot(rv,vec2(-.6,.8))/rr;if(rd<rr){I=-9.;tone=hi<-.25?1.2:-.5;}else if(hi<.2)tone=1.2;else I=max(I,(px*.7-abs(rd-rr*1.2))/px);}
    // a few inspection covers
    if(hv>.62&&hv<.72&&px<.03){vec2 c=(f-.5)*vec2(ua,3.);float d=length(c)-.62;I=max(I,(max(.02,.6*px)-abs(d))/px);if(d<0.)tone+=.16;float b=atan(c.y,c.x)/6.283185*10.;if(abs(d+.12)<.035&&abs(fract(b)-.5)<.12)tone=1.2;}`;
  const prof = [[0, 46], [R, 46], [R, -27], [R - .5, -27.6], [R - 1.8, -29], [R - 2.6, -30], [R - 2.6, -36], [R - 1.7, -37], [R - .8, -38], [R - .8, -58], [R - 1.6, -61], [R - 3.8, -64], [R - 6.4, -65.6], [0, -66]];
  { const pts = []; prof.forEach((q, i) => { if (!i) return; const a = prof[i - 1], n = Math.max(1, Math.round(Math.hypot(q[0] - a[0], q[1] - a[1]) / 2)); for (let k = 0; k < n; k++) pts.push(new T.Vector2(mix(a[0], q[0], k / n), mix(a[1], q[1], k / n))); }); pts.push(new T.Vector2(.001, -66)); const g = new T.LatheGeometry(pts.reverse(), 128); g.rotateX(Math.PI / 2); mesh(g, metal({ fs: PLATE }), 0, 0, 0, ship); }
  // many small solids in one mesh
  const bits = []; const beam = (a, b, w, h = w, n = 6) => bits.push([a, b, w, h, n]);
  const build = mat => { const P = [], N = [], I = [], d = V(), u = V(), v = V(), o = V(), c = V(); for (const [a, b, w, h, n] of bits) { d.copy(b).sub(a).normalize(); u.set(.13, 1, .07); u.addScaledVector(d, -u.dot(d)); if (u.lengthSq() < .05) u.set(1, 0, .1).addScaledVector(d, -d.x); u.normalize(); v.crossVectors(d, u); const sq = n === 4, m = sq ? 4 : n; for (let k = 0; k < m; k++) { const a0 = (k + (sq ? .5 : 0)) / m * 6.283185, a1 = (k + 1 + (sq ? .5 : 0)) / m * 6.283185, am = (a0 + a1) / 2, s = P.length / 3, f = sq ? 1.414 : 1; for (const [e, an] of [[a, a0], [a, a1], [b, a0], [b, a1]]) { c.copy(e).addScaledVector(u, Math.cos(an) * w * f).addScaledVector(v, Math.sin(an) * h * f); P.push(c.x, c.y, c.z); const q = sq ? am : an; o.copy(u).multiplyScalar(Math.cos(q)).addScaledVector(v, Math.sin(q)); N.push(o.x, o.y, o.z); } I.push(s, s + 2, s + 1, s + 1, s + 2, s + 3); }
      for (const [e, k] of [[a, -1], [b, 1]]) { const s = P.length / 3; for (let j = 0; j < m; j++) { const an = (j + (sq ? .5 : 0)) / m * 6.283185, f = sq ? 1.414 : 1; c.copy(e).addScaledVector(u, Math.cos(an) * w * f).addScaledVector(v, Math.sin(an) * h * f); P.push(c.x, c.y, c.z); N.push(d.x * k, d.y * k, d.z * k); if (j > 1) I.push(s, s + j - 1, s + j); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(P.length / 3 > 65535 ? new T.BufferAttribute(new Uint32Array(I), 1) : I); bits.length = 0; return mesh(g, mat, 0, 0, 0, ship); };
  const on = (a, z, h = 0) => V(Math.sin(a) * (R + h), Math.cos(a) * (R + h), z);
  // frames round the barrel
  for (const z of [38, 26, 14, 2, -10, -22, -27]) { const g = new T.TorusGeometry(R + .02, .30, 8, 128); g.scale(1, 1, 1.25); mesh(g, metal({ hs: 5, tone: [0, .7] }), 0, 0, z, ship); }
  for (const z of [-38, -48, -58]) mesh(new T.TorusGeometry(R - .8, .26, 8, 96), metal({ hs: 5 }), 0, 0, z, ship);
  // the lattice boom along the back, on short legs
  { const A = -.22, w = .17, tr = [[A - w / 2, 1.0], [A + w / 2, 1.0], [A, 2.35]], z0 = 40, z1 = -26, st = 3; for (const [a, h] of tr) beam(on(a, z0, h), on(a, z1, h), .085); for (let z = z0, i = 0; z > z1; z -= st, i++) { const e = z - st; for (let k = 0; k < 3; k++) { const [a, h] = tr[k], [b, j] = tr[(k + 1) % 3]; beam(on(a, z, h), on(b, z, j), .055); beam(on(i % 2 ? a : b, z, i % 2 ? h : j), on(i % 2 ? b : a, e, i % 2 ? j : h), .045); } if (i % 2 === 0) for (const k of [0, 1]) beam(on(tr[k][0], z, 0), on(tr[k][0], z, 1), .10); } }
  // hand rails
  for (const [a, z0, z1] of [[.42, 24, 3.5], [.52, 12, -8], [-.40, 30, -20]]) { beam(on(a, z0, .42), on(a, z1, .42), .038); for (let z = z0; z >= z1 - .01; z -= (z0 - z1) / 9) beam(on(a, z, 0), on(a, z, .42), .035); }
  // boxes and pipes
  for (let i = 0; i < 22; i++) { const a = -1.25 + r() * 2.5, z = 34 - r() * 58; if (Math.abs(a + .22) < .22 || a > .3 && a < 1.05 && z < 27 && z > -9) continue; const l = .5 + r() * 1.3; beam(on(a, z, .16), on(a, z - l, .16), .20 + r() * .10, .30 + r() * .45, 4); }
  for (const a of [.27, .30, .33, -.50, -.53]) beam(on(a, 42, .13), on(a, -26, .13), .075);
  build(metal({ line: 0, solid: .62, tone: [.0, .66] }));
  // round tanks held in straps, low on the lit side and across the back
  for (const [a, z, s] of [[.92, 22, 1], [.92, 17.2, 1], [-.86, 10, 1.1], [-.86, 4.6, 1.1], [.95, -14, 1], [.95, -18.8, 1]]) { const c = on(a, z, .62 * s), g = group(ship, c.x, c.y, c.z); g.rotation.z = -a; mesh(new T.SphereGeometry(1.5 * s, 40, 28), metal({ hat: 'pos', axis: [0, 1, 0], hs: 7, tone: [-.02, .7] }), 0, 0, 0, g); for (const k of [-.5, .5]) { mesh(new T.TorusGeometry(1.5 * s * .868, .075, 6, 48), metal({ hs: 6 }), 0, 0, k * 1.5 * s, g); } }
  // the round hatch the tether is clipped to
  const HA = .74, HZ = -1.2, hatch = group(ship); { const c = on(HA, HZ, 0); hatch.position.copy(c); hatch.rotation.set(0, 0, -HA); const m = metal({ hat: 'pos', axis: [1, 0, .2], hs: 7 }); mesh(new T.CylinderGeometry(1.32, 1.42, .34, 48), m, 0, .02, 0, hatch); mesh(new T.TorusGeometry(1.32, .10, 8, 48).rotateX(Math.PI / 2), m, 0, .2, 0, hatch); mesh(new T.CylinderGeometry(1.02, 1.08, .16, 48), m, 0, .24, 0, hatch); mesh(new T.TorusGeometry(.42, .05, 8, 32).rotateX(Math.PI / 2), m, 0, .46, 0, hatch); mesh(new T.CylinderGeometry(.09, .12, .3, 12), m, 0, .36, 0, hatch); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; mesh(new T.CylinderGeometry(.06, .06, .14, 6), m, Math.cos(a) * 1.19, .25, Math.sin(a) * 1.19, hatch); } }
  ship.updateMatrixWorld(true); const HOOK = on(HA + .20, HZ - 1.2, .22).applyMatrix4(ship.matrixWorld);

  /* ---------- the astronaut ---------- */
  const SU = { ...W, uIr: { value: 0 } }, at = { hat: 'attr', hs: 38, bow: .2, u: SU, fh: WIPE, tone: [-.03, .62] };
  const GLOW = QF + 'if(ir>.5&&tone>.42){col=2.;tone=min(tone-.12,.74);}', suit = o => ink({ ...at, fs: GLOW, ...o }), kit = () => ({ soft: suit({}), hard: suit({ hat: 'pos', axis: [0, 1, 0], hs: 20, tone: [-.06, .55] }), helm: suit({ hat: 'pos', axis: [.2, 1, 0], hs: 26, tone: [-.08, .50] }), pack: suit({ hat: 'pos', axis: [0, 1, .1], hs: 22, tone: [-.05, .60] }), gloves: suit({ add: .08 }), boots: suit({ add: .06 }),
    glass: suit({ fs: 'tone=1.2;vec2 gq=vO.xy;if(abs(gq.x*.9+gq.y-.74)<.016||abs(gq.x*.9+gq.y-.70)<.006)tone=-1.;' + QF + 'if(ir>.5&&hash2(floor(vO.xy*70.))>.72){tone=-1.;col=2.;}' }) });
  const man = group(scene), F0 = fig('drift', kit()), F1 = fig('switch', kit()); man.add(F0, F1);

  /* ---------- the tether: a rope with no weight, that remembers its coil a little ---------- */
  const NR = 54, rope = new Tubes(1, (NR - 1) * 2, 6, ink({ line: 0, solid: 99, col: 0, out: 0 }), scene), X = Array.from({ length: NR }, () => V()), O = Array.from({ length: NR }, () => V()), Q = Array.from({ length: NR }, () => V()), belt = V(), LEN = [], path = new T.CatmullRomCurve3([HOOK, V(-3.9, -5.4, -1.5), V(-5.5, -2.4, -.6), V(-6.7, .9, .2), V(-5.9, 3.1, .7), V(-4.0, 2.7, .8), V(-2.7, .5, .5), V(-1.4, -.75, .2), V()], false, 'centripetal');
  const shape = () => { path.points[path.points.length - 1].copy(belt); path.updateArcLengths(); for (let i = 0; i < NR; i++) path.getPointAt(i / (NR - 1), Q[i]); };
  function pull(dt, t, wind) {
    if (!pull.on) { shape(); X.forEach((x, i) => { x.copy(Q[i]); O[i].copy(x); if (i) LEN[i] = Q[i].distanceTo(Q[i - 1]); }); pull.on = 1; }
    if (dt <= 0) return; const n = Math.max(1, Math.ceil(dt * 60)), h = dt / n, d = q3; shape();
    for (let s = 0; s < n; s++) { for (let i = 1; i < NR - 1; i++) { const x = X[i], o = O[i], k = .985; const vx = (x.x - o.x) * k, vy = (x.y - o.y) * k, vz = (x.z - o.z) * k; o.copy(x); const w = .5 + wind; x.x += vx + ((Q[i].x - x.x) * 1.6 + Math.sin(t * .7 + i * .21) * w) * h * h; x.y += vy + ((Q[i].y - x.y) * 1.6 + Math.sin(t * .53 + i * .16 + 2) * w) * h * h; x.z += vz + ((Q[i].z - x.z) * 1.6 + Math.cos(t * .61 + i * .19) * w - wind * 2) * h * h; }
      for (let i = 1; i < NR - 1; i++) d.copy(X[i - 1]).add(X[i + 1]).multiplyScalar(.5).sub(X[i]), X[i].addScaledVector(d, .3), O[i].addScaledVector(d, .3);
      X[0].copy(HOOK); X[NR - 1].copy(belt); for (let it = 0; it < 14; it++) for (let i = 1; i < NR; i++) { const a = X[i - 1], b = X[i]; d.copy(b).sub(a); const L = d.length() + 1e-9, wa = i > 1 ? 1 : 0, wb = i < NR - 1 ? 1 : 0, e = (L - LEN[i]) / L / (wa + wb || 1); if (wa) a.addScaledVector(d, e); if (wb) b.addScaledVector(d, -e); } }
  }

  /* ---------- the line itself: three strands plaited along one arc, from behind us to the star ---------- */
  const NP = small ? 18000 : 52000, ig = new T.InstancedBufferGeometry(), a0 = new Float32Array(NP * 4), a1 = new Float32Array(NP * 4); { const c = new T.CircleGeometry(1, 6); ig.setIndex(c.index); for (const k of ['position', 'normal', 'uv']) ig.setAttribute(k, c.attributes[k]); }
  const gs = () => Math.sqrt(-2 * Math.log(1 - r() * .999)) * .5;
  for (let i = 0; i < NP; i++) { const k = r(), st = i % 3; let kind = st, ang, rad; if (k < .68) { const f = Math.floor(r() * 9); ang = f / 9 * 6.283 + (r() - .5) * .16; rad = .45 + .55 * ((f * 7) % 9) / 9 + (r() - .5) * .07; } else if (k < .87) { ang = r() * 6.283; rad = gs() * 1.15; } else { kind = 3; ang = r() * 6.283; rad = 1.2 + Math.pow(r(), 1.7) * 5.5; } a0.set([r(), kind, ang, rad], i * 4); a1.set([r(), .5 + Math.pow(r(), 3) * 2.2, r(), r()], i * 4); }
  // the arc is laid out as it is meant to be seen from the last camera: across, up, how far off, how wide
  const END = { pos: [8.6, -1.2, 21], at: [2.0, 5.6, 0], fov: 54 }, TEND = { pos: [3.3, .55, 15.5], at: [-.35, 2.9, 0], fov: 60 }, NC = 256, arc = new Float32Array(NC * 8), STARS = [];
  [[END, [[1.8, -1.2, 4, .34], [1.10, -.57, 9, .20], [.47, -.33, 15, .150], [-.06, -.17, 24.5, .128], [-.44, .00, 46, .112], [-.555, .205, 95, .096], [-.30, .355, 170, .100], [.12, .345, 260, .070], [.42, .275, 340, .028], [.60, .215, 400, .004]]],
    [TEND, [[1.9, -.80, 4, .34], [.86, -.42, 6, .20], [.36, -.25, 10.5, .125], [.03, -.155, 17.2, .110], [-.165, -.04, 34, .088], [-.155, .09, 85, .078], [.03, .185, 150, .070], [.150, .275, 240, .048], [.085, .355, 330, .022], [-.05, .395, 400, .003]]]].forEach(([E, D], row) => {
    const c = camera(); c.position.set(...E.pos); c.lookAt(V(...E.at)); c.updateMatrixWorld(); const tn = 2 * Math.tan(E.fov * Math.PI / 360), O4 = row * NC * 4;
    const pts = D.map(([x, y, d]) => V(x * tn * d, y * tn * d, -d).applyMatrix4(c.matrixWorld)), cr = (a, b, c, d, f) => .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f), n = D.length - 1; STARS.push(pts[n]);
    for (let i = 0; i < NC; i++) { const x = i / (NC - 1) * n, k = Math.min(n - 1, x | 0), f = x - k, g = j => clamp(j, 0, n); ['x', 'y', 'z'].forEach((w, j) => { arc[O4 + i * 4 + j] = cr(pts[g(k - 1)][w], pts[k][w], pts[k + 1][w], pts[g(k + 2)][w], f); }); const e = j => D[g(j)][3] * tn * D[g(j)][2]; arc[O4 + i * 4 + 3] = Math.max(.6, cr(e(k - 1), e(k), e(k + 1), e(k + 2), f)); } });
  const AT = new T.DataTexture(arc, NC, 2, T.RGBAFormat, T.FloatType); AT.needsUpdate = true;
  ig.setAttribute('a0', new T.InstancedBufferAttribute(a0, 4)); ig.setAttribute('a1', new T.InstancedBufferAttribute(a1, 4)); ig.instanceCount = NP;
  const PU = { ...W, uB: { value: 0 }, uP: { value: new T.Vector4(0, 0, 0, .2) }, uP2: { value: new T.Vector2() }, uA: { value: V() }, uC: { value: AT }, uRow: { value: 0 }, uM: { value: V() }, uH0: { value: ship.position }, uH1: { value: V(0, 0, 1).applyAxisAngle(V(0, 1, 0), -.10) } };
  const line = mesh(ig, ink({ line: 0, solid: 99, out: 0, u: PU, vh: 'in vec4 a0,a1;' + WIPE + 'uniform float uB;uniform vec4 uP;uniform vec2 uP2;uniform vec3 uM;uniform vec3 uA,uH0,uH1;uniform highp sampler2D uC;uniform float uRow;vec4 arc(float s){float x=clamp(s,0.,1.)*255.,i=min(floor(x),254.);return mix(texelFetch(uC,ivec2(int(i),int(uRow)),0),texelFetch(uC,ivec2(int(i)+1,int(uRow)),0),x-i);}', vw: `
    float s=fract(a0.x+uT*.0105*(.85+.30*a1.z));s-=.07*(sin(6.283185*(s-.30))+.951);vec4 C4=arc(s);vec3 C=C4.xyz,D=normalize(arc(s+.012).xyz-arc(s-.012).xyz),Nn=normalize(cross(D,vec3(.15,1.,.1))),Bn=cross(Nn,D);
    float open=C4.w*(1.+.10*uB);
    vec3 c;float ph=25.*(s-.15*smoothstep(.34,.66,s))+uT*.05;
    if(a0.y<2.5){float f=ph+a0.y*2.0944;vec3 mid=C+(Nn*sin(f)+Bn*.62*sin(2.*f))*open*.80;float an=a0.z+s*44.+uT*.12,rs=open*.29*a0.w*(1.+.22*sin(s*21.+a0.y*4.));c=mid+(Nn*cos(an)+Bn*sin(an))*rs;}
    else{float an=a0.z+s*9.+uT*.03;c=C+(Nn*cos(an)+Bn*sin(an))*open*a0.w;}
    c+=vec3(sin(c.y*.5+uT*.5+a1.x*3.),cos(c.x*.42+uT*.4+a1.x*2.),sin(c.x*.5-uT*.36))*min(.05*open,.3);
    vec3 he=c-uH0;float hz=dot(he,uH1),inside=step(length(he-uH1*hz),9.6)*step(abs(hz),62.);{vec3 o=cameraPosition-uH0,g=normalize(c-cameraPosition),oo=o-uH1*dot(o,uH1),gg=g-uH1*dot(g,uH1);float A=dot(gg,gg),B=dot(oo,gg),Q=B*B-A*(dot(oo,oo)-84.);if(Q>0.){float th=(-B-sqrt(Q))/A,zh=dot(o+g*th,uH1);if(th>0.&&zh>-60.&&a1.x>.045)inside=1.;}}
    // round the astronaut, like a river round a stone, with eddies trailing behind
    {vec3 e=c-uA;float al=dot(e,D);vec3 pe=e-D*al;float q=length(pe)+1e-4,k=exp(-al*al*(al<0.?.22:.07));c+=pe/q*(sqrt(q*q+(2.0+7.*uB)*k)-q);float w=smoothstep(.2,1.8,al)*exp(-al*.16)*exp(-q*q*.10);float f=al*1.25-uT*1.5;c+=(Nn*sin(f+q*.8)+Bn*cos(f*1.0+q*.8))*w*1.15;}
    // round your hand, whatever the distance
    vec4 cp=projectionMatrix*viewMatrix*vec4(c,1.);float asp=uRes.x/uRes.y;vec3 vr=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),vu=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
    vec2 sq=cp.xy/max(cp.w,.01)*.5*vec2(asp,1.);float dist=max(cp.w,.01),un=2.*dist/projectionMatrix[1][1];
    {vec2 e=sq-uP.xy;float q=length(e)+1e-5,k=uP.z*step(.05,cp.w);float to=sqrt(q*q+uP.w*uP.w*k);vec2 g=e/q*to;float sw=k*1.5*exp(-to*to/(uP.w*uP.w*3.2));g=vec2(g.x*cos(sw)-g.y*sin(sw),g.x*sin(sw)+g.y*cos(sw));vec2 e2=sq-uP2;g+=(uP.xy-uP2)*.55*k*exp(-dot(e2,e2)*22.);vec2 dq=uP.xy+g-sq;c+=(vr*dq.x+vu*dq.y)*un;sq+=dq;}
    {vec2 e=sq-uM.xy;float q=length(e)+1e-5,k=uM.z*(1.-smoothstep(.5,.62,s));vec2 dq=e/q*(sqrt(q*q+k*k)-q);c+=(vr*dq.x+vu*dq.y)*un;sq+=dq;}
    float show=step(0.,wip(sq)-.012)*step(a1.x*.98,uW.w)*smoothstep(0.,.03,s)*step(s,.986)*(1.-inside);
    float wet=1.+.6*(1.-smoothstep(0.,.16,wip(sq)));
    float px=un/uRes.y*uPx,tw=.82+.18*sin(uT*(1.2+a1.z*2.)+a1.w*40.);float sz=(a0.y<2.5?.030:.026)*a1.y*tw;sz=clamp(sz,px*(a0.y<2.5?1.0:.85)*(.75+.7*a1.y),px*3.9);sz*=show*wet*(1.+.22*uB);
    vec2 fl=vec2(dot(D,vr),dot(D,vu));float fL=length(fl)+1e-4;fl/=fL;float el=1.+.55*fL*smoothstep(26.,6.,dist);vec2 pp=position.xy*vec2(el,1.);
    w.xyz=c+(vr*(pp.x*fl.x-pp.y*fl.y)+vu*(pp.x*fl.y+pp.y*fl.x))*sz;
    vI=a0.y>2.5?(a1.w>.45?4.:2.):a0.w>1.05?(a1.w>.5?4.:2.):a1.w>.93-.25*smoothstep(.6,1.,s)?0.:a1.w>.70-.30*smoothstep(.55,1.,s)?3.:2.;`, fs: 'I=-9.;col=vI;' }), 0, 0, 0, scene);

  /* ---------- close-up: a glove at the switch on the side of the helmet ---------- */
  const near = new T.Scene(), icam = camera(.02, 40), IU = { uIr: { value: 0 } }, im = o => ink({ u: IU, fh: 'uniform float uIr;', ...o }); backdrop(near, {}, 'I=9.;col=0.;');
  const HR = .36, FD = V(.80, .03, .56).normalize(), helm = group(near, .06, .05, -.30), HM = o => im({ hat: 'pos', axis: [.10, 1, .05], hs: 30, tone: [.0, 1.08], S: 6, ...o }), PINK = 'if(uIr>.5&&tone>.45){col=2.;tone=min(tone-.12,.74);}'; helm.scale.setScalar(1.0);
  mesh(new T.SphereGeometry(HR, 96, 64), HM({ side: T.DoubleSide, fs: `if(dot(normalize(vO),vec3(${FD.x.toFixed(4)},${FD.y.toFixed(4)},${FD.z.toFixed(4)}))>.70)discard;` + PINK }), 0, 0, 0, helm);
  mesh(new T.SphereGeometry(HR * .965, 64, 48), im({ line: 0, fs: 'tone=1.2;vec2 gq=vO.xy;float ar=length(gq-vec2(.02,.0));if(uIr<.5){if((abs(ar-.29)<.010&&gq.y>.02&&gq.y<.17)||(abs(ar-.262)<.004&&gq.y>.05&&gq.y<.14))tone=-1.;}else{float w=sin(gq.x*17.+gq.y*9.+sin(gq.y*19.)*1.3);vec2 gg=gq*52.+vec2(gq.y*19.,0.),gi=floor(gg);float k=hash2(gi+7.);vec2 fq=fract(gg)-.5-(vec2(hash2(gi+31.),hash2(gi+57.))-.5)*.56;if(k<.34+.60*w&&length(fq)<.16+.26*fract(k*37.)){tone=-1.;col=k<.12?0.:k<.32?3.:2.;}}' }), 0, 0, 0, helm);
  const rim = group(helm); rim.quaternion.setFromUnitVectors(V(0, 0, 1), FD); for (const [a, w] of [[.70, .021], [.60, .010]]) mesh(new T.TorusGeometry(HR * Math.sqrt(1 - a * a) * 1.02, w, 12, 72), HM({ hs: 40, fs: PINK }), 0, 0, HR * a * 1.02, rim);
  // the switch: a round plate, eight bolts and a lever
  const SD = V(-.28, -.08, 1).normalize(), plate = group(helm); plate.quaternion.setFromUnitVectors(V(0, 0, 1), SD); const SM = HM({ hs: 60, tone: [-.05, .6], fs: PINK }); mesh(new T.CylinderGeometry(.118, .128, .05, 56).rotateX(Math.PI / 2), SM, 0, 0, HR + .005, plate); mesh(new T.TorusGeometry(.112, .008, 8, 56), SM, 0, 0, HR + .032, plate); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.283; mesh(new T.CylinderGeometry(.0095, .0095, .016, 6).rotateX(Math.PI / 2), SM, Math.cos(a) * .092, Math.sin(a) * .092, HR + .036, plate); } mesh(new T.PlaneGeometry(.120, .034), im({ line: 0, solid: -9 }), 0, 0, HR + .0315, plate);
  const lever = group(plate, 0, 0, HR + .02), LM = im({ hat: 'pos', axis: [0, 1, 0], hs: 90, tone: [-.05, .6], fs: 'if(uIr>.5)col=2.;' }); mesh(new T.CylinderGeometry(.017, .013, .10, 20).rotateX(Math.PI / 2), LM, 0, 0, .05, lever); mesh(new T.SphereGeometry(.023, 24, 16), LM, 0, 0, .105, lever);
  const look = { pal: pal('#fbf8f8', '#0c0b11', '#ff4f8b', '#ffc0d6', '#9c2a58'), L: V(.82, .30, .48), amb: .0, scr: .9, w: 1.6, sh: { c: V(-9, -6, 2), r: 26, b: .003 } }, ilook = { ...look, L: V(-.55, .70, .55), w: 1.9, sh: { c: V(0, 0, 0), r: .6, b: .004 } };
  const glove = group(near), GM = im({ hat: 'attr', hs: 150, tone: [-.02, .60], bow: .15 }); glove.add(fig('glove', { glove: GM, cuff: im({ hat: 'attr', hs: 200, tone: [-.05, .5] }), sleeve: im({ hat: 'attr', hs: 90, tone: [-.02, .60] }) }));

  const wide = [
    { p: 0, pos: [7.5, 1.0, 20], at: [-2.6, .6, 0], fov: 32, n: .9, drift: [-1.5, 0, -2] },
    { p: .16, pos: [5.0, 1.6, 18], at: [-2.6, .4, 0], fov: 32, n: .9 },
    { p: .33, pos: [-10, 1.2, 20], at: [-5.0, -2.8, 0], fov: 42, n: .9, drift: [.8, .3, -1.2] },
    { p: .52, pos: [1.3, -.05, 4.7], at: [.10, .32, 0], fov: 36, n: .8 },
    { p: .74, pos: [4.2, -.55, 10.5], at: [.95, 2.45, 0], fov: 52, n: 1.35 },
    { p: .90, ...END, n: 1.55 },
    { p: 1, pos: [8.9, -1.3, 21.8], at: [2.0, 5.7, 0], fov: 54, n: 1.55 }], tall = [
    { p: 0, pos: [4.4, .4, 21], at: [-2.6, .5, 0], fov: 44, n: .5, drift: [-.8, 0, -2] },
    { p: .16, pos: [3.4, .8, 19], at: [-2.6, .4, 0], fov: 44, n: .5 },
    { p: .33, pos: [-9.6, 2.2, 20], at: [-3.7, -2.6, 0], fov: 54, n: .5, drift: [.8, .3, -1.2] },
    { p: .52, pos: [1.3, -.05, 5.2], at: [-.02, .22, 0], fov: 44, n: .5 },
    { p: .74, pos: [2.3, .1, 10], at: [-.3, 2.3, 0], fov: 57, n: .5 },
    { p: .90, ...TEND, n: .5 },
    { p: 1, pos: [3.4, .5, 16.1], at: [-.35, 2.95, 0], fov: 60, n: .5 }], mid = wide.map(k => k.p < .9 ? k : { ...k, n: 1.95 }); // squarer panels, such as the one on the last page
  const h3 = V(), q3 = V(), me = {
    scene, cam, look, keys: wide, stills: [[0, .08], [.20, .33], [.465, .54], [.75, .86], [.88, 1]], insets: [{ p: [.465, .60], box: [.045, .50, .24, .42], boxP: [.04, .735, .36, .225], cam: icam, scene: near, look: ilook }],
    hold: { p: [.52, .93], auto: [.62, .78], end: [.80, .96], label: 'Hold to switch to infrared', rate: .5, at: [.80, .76], atP: [.76, .80] },
    step(dt, S) {
      const { p, h, b, calm } = S, q = calm ? 0 : 1, t = calm ? 40 : S.t; shoot(cam, S.aspect < .9 ? tall : S.aspect < 1.5 ? mid : wide, calm ? p : Math.max(p, mix(p, .74, ss(.10, 1, h) * ss(.46, .52, p))), S.aspect, .015, S.mx, S.my); W.uT.value = t;
      HU.uDawn.value = mix(-60, 90, ss(.14, .32, p));
      // adrift, slowly turning to face the dark
      const f = ss(.345, .49, p), sw = p > .40; F0.visible = !sw; F1.visible = sw; man.position.set(Math.sin(t * .31) * .05 * q, Math.sin(t * .47) * .07 * q, 0); man.rotation.set(Math.sin(t * .37) * .04 * q - .05 * (1 - f), mix(.55, Math.PI - .10, f) + Math.sin(t * .23) * .05 * q, mix(-.22, .06, f) + Math.sin(t * .29) * .035 * q); man.updateMatrixWorld();
      belt.set(.215, .0, -.02).applyMatrix4(man.matrixWorld); pull(dt, t, h * .6); rope.set(0, (s, o) => { const x = s * (NR - 1), i = Math.min(NR - 2, x | 0), g = x - i, a = X[Math.max(0, i - 1)], B = X[i], c = X[i + 1], d = X[Math.min(NR - 1, i + 2)]; for (const k of 'xyz') o[k] = .5 * (2 * B[k] + (c[k] - a[k]) * g + (2 * a[k] - 5 * B[k] + 4 * c[k] - d[k]) * g * g + (3 * B[k] - a[k] - 3 * c[k] + d[k]) * g * g * g); return o; }, s => { const i = Math.min(NR - 1, Math.round(s * (NR - 1))), d = X[i].distanceTo(cam.position); return clamp(d * Math.tan(cam.fov * Math.PI / 360) * .0036, .016, .05) * Math.max(ss(.16, .30, p), ss(.02, .30, s)); }); rope.done();
      // the switch: the clear patch grows from the hand while it is held, and dims all over when it is let go
      if (Math.abs(h - (me.h ?? h)) > .2 || me.h === undefined) { me.w = h; me.f = 1; me.pk = h; } else if (h < me.h - 1e-6) { me.f = Math.min(me.f, h / Math.max(.02, me.pk)); } else { me.pk = me.w = Math.max(me.w, h); if (h > me.h + 1e-6 || h >= 1) me.f = Math.min(1, me.f + dt * 2.5); } if (h <= .002) { me.w = 0; me.f = 1; me.pk = 0; } me.h = h; ig.instanceCount = me.w > 0 ? NP : 0; // nothing is drawn while there is nothing to see
      h3.set(-.27, .70, .12).applyMatrix4(man.matrixWorld).project(cam); const w = W.uW.value; w.set(h3.x * .5 * S.aspect, h3.y * .5, (Math.pow(me.w, 1.7) + .5 * ss(.88, 1, me.w)) * (Math.hypot(S.aspect, 1) * .5 + .28) * 1.8, h >= 1 ? 1 : me.f);
      PU.uRow.value = S.aspect < .9 ? 1 : 0; q3.copy(STARS[PU.uRow.value]).project(cam); bu.uStar.value.set(q3.x * .5 * S.aspect, q3.y * .5, q3.z < 1 ? S.aspect < .9 ? .6 : 1 : 0); bu.uB.value = PU.uB.value = b; PU.uA.value.copy(man.position); h3.copy(man.position); const md = h3.distanceTo(cam.position) * 2 * Math.tan(cam.fov * Math.PI / 360); h3.project(cam); PU.uM.value.set(h3.x * .5 * S.aspect, h3.y * .5, Math.min(1.35 / md, .10));
      // your hand, with some lag, so that the stream closes slowly behind it
      const P = PU.uP.value, P2 = PU.uP2.value, px = S.on ? S.hx : S.mx, py = S.on ? S.hy : S.my, live = S.on || Math.abs(px) + Math.abs(py) > .004 ? 1 : 0, k = dt > 0 ? 1 - Math.exp(-dt * 7) : 1, k2 = dt > 0 ? 1 - Math.exp(-dt * 2.2) : 1; if (live && P.z < .02) { P.x = P2.x = px * .5 * S.aspect; P.y = P2.y = py * .5; } if (live) { P.x += (px * .5 * S.aspect - P.x) * k; P.y += (py * .5 - P.y) * k; } P2.x += (P.x - P2.x) * k2; P2.y += (P.y - P2.y) * k2; P.z += (live - P.z) * (dt > 0 ? 1 - Math.exp(-dt * 3) : 1); P.w = S.aspect < .9 ? .075 : .13;
      // the close-up
      IU.uIr.value = ss(.02, .10, h); const fl = ss(0, .10, h); lever.rotation.y = mix(-.50, .50, fl); glove.rotation.set(0, 0, 0); glove.position.set(mix(-.300, -.215, fl), -.135, .175); icam.position.set(-.02, .02, 1.30); icam.lookAt(-.02, -.01, 0); icam.fov = 30; icam.updateProjectionMatrix();
    }
  };
  look.sh.skip = [line, scene.children[0]];
  return me;
}
