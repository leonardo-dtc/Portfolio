// 2. Letting go. A floor has fallen in over a pit with no bottom. One hand on the ledge, one hand on someone else.
import { T, V, ink, pal, mix, ss, clamp, rng, ease, camera, shoot, mesh, group, Marks, Tubes, flat, backdrop, BRUSH, G, rocky, boulder, crag, noise3 } from './kit.js';
import { fig } from './figs.js';

const TAU = Math.PI * 2, PAL = pal('#fbfaf5', '#121114', '#74b3a4', '#8e221f');
// how far the edge of the hole is from its middle
const rim = a => 8.2 * (1 + .30 * (noise3(Math.cos(a) * 1.5 + 5, Math.sin(a) * 1.5 + 5, 2) - .5) + .10 * (noise3(Math.cos(a) * 6 + 9, Math.sin(a) * 6, 7) - .5));
// a seam where a surface meets itself again: share the normals
function weld(g, pairs) { const n = g.attributes.normal; for (const [a, b] of pairs) { const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } return g; }
// light that falls through the broken roof: how much of a shaft lies between the eye and w, and how much of it lands on w
const SHAFT = BRUSH + `
const vec3 C0=vec3(.6,0.,-.4),A0=vec3(-.30,.94,-.17),C1=vec3(-9.5,0.,-15.),A1=vec3(-.30,.94,-.17),C2=vec3(15.,0.,-22.),A2=vec3(-.30,.94,-.17);
float off(vec3 p,vec3 C,vec3 A){vec3 q=p-C;return length(q-A*dot(q,A));}
float beam(vec3 w,vec3 C,vec3 A,float r){vec3 d=w-cameraPosition;float L=length(d);d/=L;vec3 q=cameraPosition-C;float a=dot(d,A),e=1.-a*a,s=clamp((a*dot(q,A)-dot(q,d))/max(e,1e-4),0.,L);vec3 p=cameraPosition+d*s;float across=dot(p-C,normalize(cross(A,d))),along=dot(p-C,A);
  float n=strokes(across/r*1.3+along*.015,along*.35,30.);return smoothstep(-.02,.06,1.-abs(across)/r-(n-.38)*.55)*step(off(p,C,A),r*1.02);}
float beams(vec3 w){return max(beam(w,C0,A0,4.9),max(beam(w,C1,A1,1.5),beam(w,C2,A2,1.3)));}
float pool(vec3 w){float e=(N(w.xz*.05).x-.5)*3.;return max(1.-smoothstep(10.6,12.4,off(w,C0,A0)+e),max(1.-smoothstep(1.5,1.9,off(w,C1,A1)+e*.12),1.-smoothstep(1.3,1.7,off(w,C2,A2)+e*.12)));}`;

export default function ({ small }) {
  const r = rng(21), O = new T.Object3D(), h3 = V(), u3 = V(0, 1, 0), e3 = V();
  const stone = o => ink({ hat: 'pos', axis: [.12, 1, .06], hs: 5, dash: .75, tone: [-.04, .52], rag: .5, brk: .5, S: 7, bow: 1.2, ...o });
  const at = { hat: 'attr', hs: 36, bow: .2 };
  // plain people: nearly all shadow, with a few lit lines
  const FM = (k = 0, x = {}) => ({ skin: ink({ ...at, tone: [-.05, .62], S: 5, add: k * .5, ...x }), hair: ink({ ...at, add: 1.2, ...x }), top: ink({ ...at, add: .30 + k, S: 5, tone: [0, .85], ...x }), legs: ink({ ...at, add: .62 + k, S: 5, tone: [0, .85], ...x }), boots: ink({ ...at, add: 1.2, ...x }) });
  const thread = o => ink({ col: 0, line: 0, solid: 99, side: T.DoubleSide, fs: 'float tw=abs(fract(vUv.x*uHs+vUv.y*2.)-.5)*2.,tf=fwidth(vUv.x*uHs)*2.;I=max(I,(tw-.80)/max(tf,1e-4)*.9);if(tf>.55)I=-9.;', hs: 6, ...o });

  /* ---------- one: the hall ---------- */
  const scene = new T.Scene(), cam = camera(.1, 400), HL = `float bm=beams(vW),pl=pool(vW),ceilT=1.2;`;
  const hall = (o, fs = '') => ink({ hat: 'pos', axis: [0, 1, 0], hs: 3, S: 6, dash: 0, rag: .35, brk: .45, bow: .8, tone: [-.02, .78], fh: SHAFT, ...o, fs: HL + fs + 'if(max(bm,pl)>.5){col=0.;}else col=2.;tone=mix(min(tone+.02,ceilT),tone-.78,max(bm,pl*.9));' });
  backdrop(scene, {}, 'col=0.;I=9.;');
  { // paving, whole far off and broken to bits round the hole
    const L = [], s = 2.05; for (let i = -13; i < 13; i++) for (let j = -22; j < 14; j++) { const x = (i + .5) * s + (j & 1 ? s * .5 : 0), z = (j + .5) * s, d = Math.hypot(x, z), R = rim(Math.atan2(z, x)); if (d > R + 1.7) L.push([x, z, s, 0]); else { const n = 4, q = s / n; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const X = x + (a - 1.5) * q, Z = z + (b - 1.5) * q, D = Math.hypot(X, Z), k = D - rim(Math.atan2(Z, X)); if (k > -.05 + r() * .35) L.push([X, Z, q, clamp(1 - k / 1.5)]); } } }
    const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), hall({ axis: [1, .3, .4], hs: 2.2, dash: .7, tone: [-.2, .5], vs: 'vO=(instanceMatrix*vec4(position,1.)).xyz;' }, 'oid=fract(uId+vI*.1371);outl=mix(1.,.15,smoothstep(24.,62.,dep));if(n.y<.5)tone+=.8;'), L.length);
    L.forEach(([x, z, q, k], i) => { const a = Math.atan2(z, x), t = k * k * .34 * r(); O.position.set(x, -.25 - .05 * r() - k * k * .30 * r(), z); O.rotation.set(-Math.sin(a) * -t, (r() - .5) * .02 + k * (r() - .5) * .3, Math.cos(a) * -t); O.scale.set(q * (.975 - k * .06 * r()), .5, q * (.975 - k * .06 * r())); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.frustumCulled = false; scene.add(m);
    const pit = new T.CylinderGeometry(1, 1, 60, 160, 60, true); { const p = pit.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i) - 30.45, R = rim(a) + .25 + 2.2 * (crag(Math.cos(a) * 3 + 4, y * .22, Math.sin(a) * 3 + 4) - .5) * ss(0, -3, y); p.setXYZ(i, Math.cos(a) * R, y, Math.sin(a) * R); } pit.computeVertexNormals(); }
    mesh(pit, ink({ hat: 'uv', hs: 90, S: 6, side: T.DoubleSide, rag: .7, brk: .8, tone: [-.3, .9], fs: 'tone=mix(.28,1.4,smoothstep(-.3,-3.4,vW.y+(N(vUv*vec2(9.,1.)).x-.5)*2.6));' }), 0, 0, 0, scene);
  }
  { // piers, arches and vault
    const pm = hall({ axis: [0, 1, 0], hs: 2.4 }, 'tone+=.12*step(.5,abs(n.x));'), pr = new T.LatheGeometry([[2.0, 0], [2.0, .7], [1.7, .9], [1.7, 1.2], [1.35, 1.5], [1.22, 13.4], [1.5, 13.7], [1.5, 14.0], [2.0, 14.5], [2.0, 15.2]].map(a => new T.Vector2(...a)), 4, Math.PI / 4), P = new T.InstancedMesh(pr.toNonIndexed(), pm, 14); P.geometry.computeVertexNormals(); let k = 0;
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { O.position.set(s * 16.5, 0, -44 + i * 10); O.rotation.set(0, 0, 0); O.scale.set(1.25, 1, 1.25); O.updateMatrix(); P.setMatrixAt(k++, O.matrix); } P.frustumCulled = false; scene.add(P);
    // each side is a wall with round-headed openings
    const side = new T.Shape(); side.moveTo(-60, 15.2); side.lineTo(40, 15.2); side.lineTo(40, 24); side.lineTo(-60, 24); side.closePath(); const arc = new T.Shape(); arc.moveTo(-5, 0); arc.lineTo(-3.4, 0); arc.absarc(0, 0, 3.4, Math.PI, 0, true); arc.lineTo(5, 0); arc.lineTo(5, 8.8); arc.lineTo(-5, 8.8); arc.closePath();
    const ag = new T.ExtrudeGeometry(arc, { depth: 3, bevelEnabled: false, curveSegments: 20 }); ag.translate(0, 0, -1.5); ag.rotateY(Math.PI / 2); const A = new T.InstancedMesh(ag, pm, 14); k = 0; for (let i = -1; i < 6; i++) for (const s of [-1, 1]) { O.position.set(s * 16.5, 15.2, -39 + i * 10); O.scale.set(1, 1, 1); O.updateMatrix(); A.setMatrixAt(k++, O.matrix); } A.frustumCulled = false; scene.add(A);
    const back = hall({ axis: [0, 1, 0], hs: 1.5, S: 7 }, 'tone+=.34;'); for (const s of [-1, 1]) { const w = new T.PlaneGeometry(90, 30, 60, 30); w.rotateY(-s * Math.PI / 2); mesh(rocky(w, .8, .4, s + 4, [1, 0, 0]), back, s * 25, 13, -15, scene); }
    const vault = new T.CylinderGeometry(18, 18, 90, 60, 60, true, -Math.PI / 2, Math.PI); vault.rotateX(-Math.PI / 2); vault.rotateZ(0); rocky(vault, 1.0, .4, 2); mesh(vault, hall({ hat: 'uv2', hs: 60, side: T.DoubleSide, S: 7 }, 'tone+=.26;'), 0, 23.5, -15, scene);
    const end = new T.Shape(); end.moveTo(-26, 0); end.lineTo(-5.5, 0); end.lineTo(-5.5, 13); end.absarc(0, 13, 5.5, Math.PI, 0, true); end.lineTo(5.5, 0); end.lineTo(26, 0); end.lineTo(26, 44); end.lineTo(-26, 44); end.closePath(); mesh(new T.ExtrudeGeometry(end, { depth: 4, bevelEnabled: false, curveSegments: 24 }), hall({ axis: [0, 1, 0], hs: 1.6 }, 'tone+=.10;ceilT=.52+.5*smoothstep(8.,30.,vW.y);'), 0, 0, -52, scene);
  }
  const two = [['standA', 1.76, .12], ['standB', 1.665, -.12]].map(([n, q, a]) => { const f = fig(n, { all: ink({ line: 0, solid: .8, add: -.9, out: 1 }), hair: ink({ line: 0, solid: -9 }) }), R = rim(q) + .75; f.position.set(Math.cos(q) * R, 0, Math.sin(q) * R); f.rotation.y = a; scene.add(f); return f; });
  // pale threads, slack over the floor and down into the hole
  const NH = 6, webs = new Tubes(NH, 40, 6, thread(), scene), WB = Array.from({ length: NH }, (_, i) => { const a = [2.3, 2.65, 3.5, 5.85, .12, .55][i]; return { a, x: Math.cos(a) * 16, z: Math.sin(a) * (i === 2 || i === 3 ? 24 : 15), y: 7 + r() * 7, q: a + (r() - .5) * .5, w: .055 + r() * .05, e: r() * 9 }; });
  const NP = 40, crumbs = new Marks(NP, stone({ hs: 3, dash: 0 }), scene, boulder(1, 1, 3)), C = Array.from({ length: NP }, () => ({ a: r() * TAU, d: r() * 4, s: .06 + r() * r() * .34, v: r(), k: 2.4 + r() * 2.4 })), NM = small ? 60 : 120, motes = new Marks(NM, flat(1, true), scene), MO = Array.from({ length: NM }, () => ({ a: r() * TAU, d: Math.sqrt(r()) * 6, y: r() * 26, s: .035 + r() * .07, v: .3 + r() * .6 }));

  /* ---------- two: the hand on the ledge ---------- */
  const nb = new T.Scene(), ncam = camera(.01, 60), CR = { uCr: { value: 0 }, uGone: { value: 0 } };
  backdrop(nb, {}, `float jag=(N(vec2(q.x*.8,.2)).x-.5)*.05+(N(vec2(q.x*4.,.6)).y-.5)*.012,h=q.y-.135-jag;float st=strokes(q.x*1.6+q.y*.35,q.y*.5,34.);float sf=abs(q.x-.30+(q.y-.2)*.32);
    col=2.;I=-9.;if(h<0.){I=9.;}else if(h<.034+.02*N(vec2(q.x*3.,.8)).y){col=0.;I=(N(vec2(q.x*9.,q.y*.6)).z-.66)*30.;}else{if(st>.60-.18*smoothstep(.1,.5,q.y))I=9.;if(sf<.13+(st-.4)*.16){col=0.;I=-9.;}}
    float pc=abs(fract(q.x*2.1+.27)-.5);if(h>.04&&pc>.40&&sf>.15){I=pc>.415?((N(vec2(q.x*26.,q.y*.9)).x-.46)*30.):9.;col=2.;}`, BRUSH);
  const block = new T.BoxGeometry(2.6, .60, 1.2, small ? 150 : 240, 40, small ? 70 : 110); { const p = block.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), e = ss(.10, .30, Math.abs(x)); if (z > .3) { const f = ss(.3, .6, z); p.setZ(i, z + f * e * (.16 * (crag(x * 3 + 7, y * 1.5, 1) - .62) - .03) + f * .012 * (noise3(x * 40, y * 30, 3) - .5)); } } rocky(block, .05, 3.2, 2); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.exp(-Math.pow(x / .13, 4)); if (y > .2) p.setY(i, mix(y, .298, k * ss(.2, .5, z))); if (z > .5) p.setZ(i, mix(z, .598, k)); } block.computeVertexNormals(); }
  mesh(block, stone({ hs: 14, axis: [.9, .3, .35], dash: .8, S: 7, bow: .06, tone: [-.25, .60], u: CR, fh: 'uniform float uCr,uGone;' + BRUSH, fs: `if(n.y>.4){vec2 id,p=vO.xz*vec2(7.,8.)+N(vO.xz*2.).xy*.42;float v=vor(p,id),rr=length((vO.xz-vec2(0.,.56))*vec2(1.,1.4)),on=step(rr+N(vO.xz*1.7).z*.10,.05+uCr*.34);if(on>.5){float cv=(.012+.040*uCr)*smoothstep(.42,.05,rr)-v;I=max(I,cv/max(fwidth(cv),1e-4)*1.4);}
    float pd=length((vO.xz-vec2(-.01,.53))*vec2(.72,1.))+(strokes(vO.x*1.2+vO.z*.5,vO.z*.9-vO.x*.3,30.)-.45)*.17;if(pd>.150){col=2.;tone+=.16+smoothstep(.165,.33,pd)*1.15;line=.9;dash=0.;}
    vec2 f=vec2(vO.x+.036,vO.z-.560);float s=min(min(abs(f.x),abs(f.x-.022)),min(abs(f.x-.044),abs(f.x-.064)));float along=smoothstep(-.02-.01*N(vec2(vO.x*20.,1.)).x,.0,f.y);if(uGone*along>.5&&f.x>-.02&&f.x<.085)I=max(I,(.0045-s-.006*N(vec2(vO.x*30.,vO.z*7.)).z)*1800.);}` }), 0, -.30, -.60, nb);
  const nail = ink({ line: 0, solid: 99, out: 1 });
  const cling = [0, 1, 2, 3, 4].map(i => { const f = fig('cling' + i, { skin: ink({ ...at, hs: 62, S: 6, tone: [-.18, .46], bow: .15 }), nail }); nb.add(f); return f; });
  const NQ = 34, dust = new Marks(NQ, stone({ hs: 60, dash: 0 }), nb, boulder(1, 1, 9)), Q = Array.from({ length: NQ }, (_, i) => ({ x: (r() - .5) * .34, z: -.005 - r() * r() * .16, d: r() * 2.4, s: .0022 + r() * r() * .0095, v: r(), rest: i % 3 === 0 }));

  /* ---------- the inset: wrist in hand ---------- */
  const is = new T.Scene(), icam = camera(.02, 30); backdrop(is, {}, `float st=strokes(q.x*1.5-q.y*.16,q.y*.4,30.);col=3.;I=9.;float up=q.y+.10;if(st>.57+.22*smoothstep(.45,-.25,up)*1.)I=-9.;if(st>.80-.75*smoothstep(-.1,.55,q.y))I=-9.;`, BRUSH);
  const lockA = fig('lockA', { nail, skin: ink({ ...at, hs: 60, S: 6, tone: [-.12, .56], bow: .15 }) }), lockB = fig('lockB', { nail, skin: ink({ ...at, hs: 60, S: 6, add: .34, tone: [-.1, .85], bow: .15 }) }), lk = group(is); lk.add(lockA, lockB); lk.rotation.y = Math.PI + .10;
  const cuff = (y, s, c) => { const g = new T.CylinderGeometry(.050, .044, .19, 40, 16, true), m = mesh(g, ink({ hat: 'uv2', hs: 9, S: 5, col: c, tone: [-.05, .75], side: T.DoubleSide, vs: 'float a=atan(p.x,p.z);p.xz*=1.+.05*sin(a*5.+p.y*46.)+.035*sin(a*9.-p.y*70.);' }), -.058, y, s > 0 ? .028 : -.028, lk); if (s < 0) m.rotation.x = Math.PI; return m; }; cuff(.345, 1, 2); cuff(-.345, -1, 0);
  const coil = new Tubes(4, small ? 60 : 90, 9, thread({ hs: 34, out: 1 }), is);

  /* ---------- three: the choice ---------- */
  const ps = new T.Scene(), pcam = camera(.1, 300), DU = { uDark: { value: 0 } }, PR = 15;
  backdrop(ps, {}, `float st=strokes(q.x*1.7+q.y*.5,q.y*.5,34.);col=2.;I=(st-.52)*50.;if(abs(q.x+.08+(q.y-.4)*.36)<.17+(st-.4)*.16){col=0.;I=-9.;}`, BRUSH);
  { const g = new T.CylinderGeometry(PR, PR, 62, small ? 200 : 300, small ? 130 : 190, true, 0, TAU), p = g.attributes.position; g.translate(0, -31, 0); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), near = Math.exp(-Math.pow((Math.PI - Math.abs(a)) * PR / 1.5, 2) - y * y * .3), k = (crag(x * .22 + 3, y * .30, z * .22) - .42) * 4.6 * ss(.6, -3, y) + (crag(x * .9, y * 1.1, z * .9) - .45) * .8, R = PR - mix(k, 0, near) + (y > -.8 ? 0 : .22 * near); p.setXYZ(i, Math.cos(a) * R + PR, y + (y > -.1 ? .5 * (noise3(x * .9, 1, z * .9) - .5) * (1 - near) : 0), Math.sin(a) * R); } g.computeVertexNormals();
    mesh(g, ink({ hat: 'pos', axis: [.10, 1, .05], hs: 3.4, S: 7, dash: .55, rag: .6, brk: .6, bow: 1.4, side: T.DoubleSide, tone: [-.15, .55], u: DU, fh: 'uniform float uDark;' + BRUSH, fs: `float ag=atan(vW.z,vW.x-15.),st=strokes(ag*2.4,vW.y*.10,30.),D=-vW.y+uDark*3.4+(st-.45)*9.;float sa=atan(-vW.z,15.-vW.x)*15.,bx=abs(sa-4.4+(vW.y+2.)*.34+(st-.45)*5.);col=bx<4.6-uDark*.8?0.:2.;tone+=col>1.?.12+.5*smoothstep(-1.,-6.,sa):-.42;tone+=smoothstep(5.0,7.4,D)*1.7;if(D>8.3){col=3.;tone=1.0-.85*smoothstep(8.3,13.,D)+(st-.45)*1.4;}` }), 0, 0, 0, ps);
    // the floor above, cut through
    const f = new T.RingGeometry(PR - .2, PR + 30, 200, 6); f.rotateX(-Math.PI / 2); mesh(f, stone({ hs: 1, side: T.DoubleSide, tone: [-.3, .5] }), PR, .02, 0, ps);
    const lip = rocky(new T.BoxGeometry(1.5, .42, 2.2, 40, 14, 60), .16, 2.2, 5); mesh(lip, stone({ hs: 7, axis: [.1, 1, .1] }), -.76, -.215, 0, ps); }
  const hang = group(ps), hA = fig('hangA', FM(.22)), hB = group(hang, .76, -1.17, .03), hb = fig('hangB', FM(.22)); hang.add(hA); hB.add(hb); hb.position.set(-.76, 1.17, -.03);
  const NT = 8, pull = new Tubes(NT, small ? 70 : 110, 7, thread({ hs: 5 }), ps), PT = Array.from({ length: NT }, (_, i) => ({ e: r() * 6.28, x: (r() - .5) * 4.6, z: (r() - .5) * 3, w: .020 + r() * .016, late: i < 4 ? 0 : .12 + (i - 4) * .17, turn: i < 4 ? 1.6 + r() : 2.2 + r() * 1.6, top: i < 4 ? .30 + r() * .2 : [.60, .72, .84, .66][i - 4] })), foot = V(.93, -3.13, .02), knee = V(.93, -2.72, -.05), hip = V(.95, -2.3, 0), ax = V(), wv = V();
  const NR = 26, rub = new Marks(NR, stone({ hs: 10, dash: 0 }), ps, boulder(1, 1, 3)), RB = Array.from({ length: NR }, () => ({ x: (r() - .5) * .5, z: (r() - .5) * 1.8, d: r() * 3, s: .012 + r() * r() * .075, v: r() }));

  /* ---------- four: the fall ---------- */
  const fs4 = new T.Scene(), fcam = camera(.1, 2600), FU = { uTop: { value: 40 }, uSee: { value: 0 } }, LL = 300, RR = 34;
  backdrop(fs4, { uSee: FU.uSee }, 'col=uSee>.5?0.:3.;I=-9.;', 'uniform float uSee;');
  const throat = group(fs4); { const NU = small ? 150 : 230, NV = small ? 110 : 170, g = new T.CylinderGeometry(RR, RR, LL, NU, NV, true), p = g.attributes.position, f = (a, y) => { const x = Math.cos(a), z = Math.sin(a); return (crag(x * 1.7 + 5, y * .040, z * 1.7 + 5) - .42) * 22 + (crag(x * 6, y * .13, z * 6 + 3) - .45) * 5; };
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i) + LL / 2, d = mix(f(a, y), f(a, y - LL), ss(.72, 1, y / LL)), R = RR + 5 - d; p.setX(i, Math.cos(a) * R); p.setZ(i, Math.sin(a) * R); } g.computeVertexNormals(); const W = [], w = NU + 1; for (let j = 0; j <= NV; j++) W.push([j * w, j * w + NU]); for (let i = 0; i <= NU; i++) W.push([i, NV * w + i]); weld(g, W);
    const m = ink({ hat: 'uv', hs: 300, S: 7, rag: .5, brk: .6, bow: .012, side: T.BackSide, tone: [-.12, .62], u: FU, fh: 'uniform float uTop,uSee;', out: 1, fs: `if(vW.y>uTop+(N(vec2(vUv.x*5.,.3)).x-.5)*26.)discard;float D=-vW.y;outl=mix(1.,.0,smoothstep(120.,420.,abs(D)));
      col=nl>.30?0.:2.;tone-=.24*(1.-smoothstep(12.,42.,abs(D)));if(D>0.){tone+=smoothstep(42.,76.,D+(N(vec2(vUv.x*9.,.5)).y-.5)*50.)*1.6;if(D>78.+(N(vec2(vUv.x*14.,.1)).x-.5)*34.){col=3.;tone=mix(1.05,.0,smoothstep(78.,270.,D))-(nl-.2)*.5;}}
      else{float U=uTop-vW.y;tone+=smoothstep(44.,150.,-D)*.5*smoothstep(0.,60.,U)-(1.-smoothstep(4.,34.,U+(N(vec2(vUv.x*11.,.7)).x-.5)*40.))*1.5;if(U<14.)col=0.;}` });
    for (let i = 0; i < 5; i++) mesh(g, m, 0, LL * (1.5 - i), 0, throat); }
  const pair = group(fs4), lean = group(pair), lit = FM(-.32), black = FM(1.0, { rim: 0 }); lean.add(fig('fallA', lit), fig('fallB', black)); // one in the light, one in the dark, joined at the hands
  const trail = new Tubes(3, 60, 6, thread({ hs: 7 }), fs4), TR = [[1.90, .10, .24], [1.62, .46, -.42], [1.88, .12, .20]];
  const NS = 46, bits = new Marks(NS, stone({ hs: 4, dash: 0, add: .12 }), fs4, boulder(1, 1, 5)), SB = Array.from({ length: NS }, () => { const a = r() * TAU, d = 3 + r() * r() * 22; return { x: Math.cos(a) * d, z: Math.sin(a) * d, y: r() * 90, s: .05 + r() * r() * .4, v: .5 + r(), e: r() * 6 }; }), slab = new Marks(12, stone({ hs: 3, axis: [1, .2, .3], dash: .6, add: .05 }), fs4, rocky(new T.BoxGeometry(1, .22, .8, 14, 4, 12), .10, 3, 4)), SL = Array.from({ length: 12 }, (_, i) => { const a = i * 2.4 + r(), d = 12 + r() * 12; return { x: Math.cos(a) * d, z: Math.sin(a) * d, y: r() * 80, s: .7 + r() * 1.7, v: .3 + r() * .7, e: r() * 6 }; });
  const NW = small ? 50 : 90, wind = new Marks(NW, flat(0, false, { out: .4 }), fs4), WD = Array.from({ length: NW }, () => { const a = r() * TAU, d = 2.5 + r() * 16; return { x: Math.cos(a) * d, z: Math.sin(a) * d, y: r() * 80, l: 2 + r() * 7, w: .012 + r() * .03 }; });

  /* ---------- cameras and light ---------- */
  const kHall = [{ p: 0, pos: [5.5, 9.2, 33], at: [.3, 4.6, -4], fov: 40, n: 1.02, drift: [-2.5, -1.0, -4.5] }, { p: .19, pos: [1.2, 6.8, 23], at: [0, 1.6, -4], fov: 40, n: 1.0 }],
    kHand = [{ p: .17, pos: [-.26, .28, -.36], at: [.035, -.018, .0], fov: 33, n: .80, drift: [.05, -.02, .03] }, { p: .44, pos: [-.17, .245, -.31], at: [.035, -.018, .0], fov: 31, n: .74 }],
    kOpen = [{ p: 0, pos: [-.18, .25, -.32], at: [.0, -.008, .0], fov: 32, n: .76 }, { p: 1, pos: [-.10, .36, -.30], at: [.0, -.015, .01], fov: 35, n: .78 }],
    kPair = [{ p: .42, pos: [9.5, -5.4, 13.5], at: [2.5, -3.3, 0], fov: 36, n: .62 }, { p: .52, pos: [5.9, -3.6, 10.0], at: [1.55, -2.25, 0], fov: 30.5, n: .56 }, { p: .72, pos: [5.4, -3.7, 9.4], at: [1.45, -2.25, 0], fov: 30.5, n: .56 }];
  const kTall = kPair.map(k => ({ ...k, pos: [k.pos[0] - .28, k.pos[1], k.pos[2]], at: [k.at[0] - .28, k.at[1], 0] }));
  const base = { pal: PAL, amb: .10, w: 1.7, sh: null, scr: 1 }, lookH = { ...base, L: V(-.30, .94, -.17), amb: .06, lamp: new T.Vector4(0, 9, 0, 60), sun: .25, w: 1.6 }, lookN = { ...base, L: V(.80, .52, .16), w: 2.0, sh: { c: V(0, -.02, -.02), r: .5, b: .004 } }, lookP = { ...base, L: V(-.15, .75, .62), sh: { c: V(.6, -1.8, 0), r: 4, b: .006 } }, lookF = { ...base, L: V(.32, .90, .22), w: 1.7 }, lookI = { ...base, L: V(-.75, .45, .45), amb: .12, w: 1.9, sh: { c: V(0, 0, 0), r: .45, b: .004 } };
  const kf = [{ p: 0, pos: [0, 0, 0], at: [0, 0, 1], fov: 50, n: 1 }, { p: 1, pos: [0, 0, 0], at: [0, 0, 1], fov: 50, n: 1 }];
  let ten = .12; // how hard the threads are pulling

  const doHall = (S, p, t) => {
    me.scene = scene; me.cam = cam; me.look = lookH; shoot(cam, kHall, p, S.aspect, .012, S.mx, S.my);
    WB.forEach((w, i) => webs.set(i, (f, o) => { const e = ss(0, 1, f), R = rim(w.q) - .1, sag = Math.sin(Math.min(1, f / .72) * Math.PI) * 1.8; if (f < .72) { const k = f / .72; o.set(mix(w.x, Math.cos(w.q) * R, k), Math.max(.12, mix(w.y, .10, Math.pow(k, .8)) - sag) + .05 * Math.sin(t * 1.3 + w.e + k * 5) * Math.sin(k * 3.14), mix(w.z, Math.sin(w.q) * R, k)); } else { const k = (f - .72) / .28; o.set(Math.cos(w.q) * (R - .5 * Math.sqrt(k)), .10 - k * k * 14 - k * .4, Math.sin(w.q) * (R - .5 * Math.sqrt(k))); } }, () => w.w)); webs.done();
    C.forEach((c, i) => { const T0 = (t * .55 + c.d) % c.k, R = rim(c.a) - .1 - T0 * .5 * c.v; h3.set(Math.cos(c.a) * R, -.05 - T0 * T0 * 4.9, Math.sin(c.a) * R); crumbs.solid(i, h3, e3.set(t * 3 + c.d, t * 2, 0), c.s); }); crumbs.done();
    MO.forEach((m, i) => { const y = ((m.y - t * m.v) % 26 + 26) % 26; h3.set(.6 - .32 * y + Math.cos(m.a + t * .06) * m.d, y, -.4 - .18 * y + Math.sin(m.a + t * .06) * m.d); motes.put(i, h3, u3.set(.3, 1, .2), m.s, m.s * 1.6, cam); }); motes.done();
  };
  const doHand = (S, p, t, f, calm) => { // f < 0: still holding; 0-1 the fingers come off one by one and the ledge is left empty
    me.scene = nb; me.cam = ncam; me.look = lookN; shoot(ncam, f < 0 ? kHand : kOpen, f < 0 ? p : f, S.aspect, .02, S.mx, S.my); const i = f < 0 ? 0 : f < .10 ? 0 : f < .22 ? 1 : f < .36 ? 2 : f < .50 ? 3 : 4, down = ss(.52, .74, f) * .40, j = calm ? 0 : f < 0 ? .0007 : .0012 * (1 - down);
    cling.forEach((g, k) => { g.visible = k === i && down < .39; g.position.set(Math.sin(t * 31) * j, Math.sin(t * 27) * j * .4 - down, Math.sin(t * 23) * j + down * .25); });
    CR.uCr.value = f < 0 ? .25 + .30 * ss(.17, .42, p) : .55 + .20 * ss(0, .5, f); CR.uGone.value = f < 0 ? 0 : ss(.05, .5, f);
    Q.forEach((q, k) => { if (q.rest) { h3.set(q.x, q.s * .5, q.z - .012); dust.solid(k, h3, e3.set(q.d, q.v * 6, 0), q.s); return; } const T0 = (t * .8 + q.d) % 2.4, a = Math.min(T0, .5); h3.set(q.x + a * .02 * (q.v - .5), T0 < .5 ? q.s * .5 + .004 * Math.abs(Math.sin(T0 * 22)) : -(T0 - .5) * (T0 - .5) * 1.4, mix(-.028, .02, T0 / .5)); dust.solid(k, h3, e3.set(t * 5 + q.d, t * 3, 0), q.s); }); dust.done();
    if (f < 0) doInset(t, calm);
  };
  const doInset = (t, calm) => {
    const k = calm ? 0 : 1; lk.position.set(Math.sin(t * 29) * .0008 * k, .02 + Math.sin(t * 1.7) * .004 * k, 0);
    for (let i = 0; i < 4; i++) { const n = [3.2, 2.6, 2.1, 0][i], s = i * 2.1; coil.set(i, (f, o) => { const q = Math.min(1, f / .55), y = i < 3 ? mix(-.150 - i * .034, -.36 - i * .012, q) : 0; if (i < 3) { const a = s + q * n * TAU, R = .053 + .008 * q + .004 * i, g = clamp((f - .55) / .45), x0 = .058 + Math.cos(a) * R; o.set(x0, y, .034 + Math.sin(a) * R); if (g > 0) { o.x += g * (.02 + i * .03) + Math.sin(f * 40 - t * 38) * .0014 * k * g; o.y -= g * .42; o.z += g * .05; } } else o.set(.215 - f * .10 + Math.sin(f * 26 + t * 34 + i) * .0016 * k * Math.sin(f * 3.14), .44 - f * .95, -.06 + .02 * i); }, () => .0105 + .0018 * (i % 3)); } coil.done();
    icam.position.set(.075, .02, .66); icam.lookAt(.055, -.050, 0); icam.fov = 32; icam.updateProjectionMatrix();
  };
  const doPair = (S, p, t, b, calm) => {
    me.scene = ps; me.cam = pcam; me.look = lookP; const k = ten, q = calm ? 0 : 1, sh = k * q; shoot(pcam, S.aspect < 1 ? kTall : kPair, p, S.aspect, .015, S.mx, S.my); pcam.fov *= 1 - .10 * k; pcam.rotateZ(-.035 * k); pcam.position.y += Math.sin(t * 33) * .008 * sh; pcam.updateProjectionMatrix(); pcam.updateMatrixWorld(); DU.uDark.value = k + b * 6;
    const sw = Math.sin(t * 1.15) * .045 * (1 - k * .8) * q, tr = Math.sin(t * 41) * .0035 * sh; hang.rotation.z = sw + tr - .03 * k; hang.scale.y = 1 + .022 * k; hB.rotation.z = -sw * .7 + Math.sin(t * 1.15 - .7) * .05 * (1 - k * .8) * q - .05 * k + tr; hB.scale.y = 1 + .03 * k; hang.updateMatrixWorld(true);
    PT.forEach((h, i) => { const g = h.late ? ss(h.late, h.late + .22, k) : 1; pull.set(i, (f, o) => { // from far below, up to the foot, then round and round
        const s = f / .62, A = .055 + .012 * (i % 3); if (s < 1) { const y = mix(-46, foot.y - .02, 1 - Math.pow(1 - s, 1.8)); wv.copy(foot); const d = foot.y - y; const slack = (1 - k) * .20 * Math.sin(d * .55 - t * 2 + h.e) + Math.sin(d * 3.2 + t * 47 + h.e) * .018 * sh; o.set(foot.x + .05 * Math.cos(h.e) + h.x * d * .085 + slack * Math.min(1, d * .5) + d * .02, y, foot.z + .05 * Math.sin(h.e) + h.z * d * .085); if (g < 1) o.y = Math.min(o.y, mix(-26, foot.y, g)); }
        else { const c = (f - .62) / .38 * g, T1 = c * h.top; if (T1 < .43) ax.lerpVectors(foot, knee, T1 / .43); else ax.lerpVectors(knee, hip, (T1 - .43) / .45); if (T1 > .88) ax.set(hip.x + (T1 - .88) * .25, hip.y + T1 - .88, 0); const R = A + (T1 > .43 ? .045 * ss(.43, .8, T1) : 0) + (T1 > .8 ? .09 * ss(.8, 1.1, T1) : 0), an = h.e + c * h.turn * TAU; o.set(ax.x + Math.cos(an) * R, ax.y, ax.z + Math.sin(an) * R); if (g < 1) o.y = Math.min(o.y, mix(-26, 0, g)); }
        if (o.y > -6) { wv.set(o.x, o.y, o.z); hb.localToWorld(wv); const w = ss(-6, -3.4, o.y); o.lerp(wv, w); } }, () => h.w * (1 + .5 * k)); }); pull.done();
    RB.forEach((c, i) => { const T0 = (t * .7 * (1 + .0 * k) + c.d * 1.7) % 3.2, on = i < 8 + 18 * k; h3.set(.03 + c.x * .2 + T0 * .10 * c.v, -.10 - T0 * T0 * 3.6, c.z * .6); rub.solid(i, h3, e3.set(t * 3 + c.d, t * 2, 0), on ? c.s : 0); }); rub.done();
  };
  const doFall = (S, t, f, calm) => {
    me.scene = fs4; me.cam = fcam; me.look = lookF; const q = calm ? 0 : 1, turn = ss(.30, .62, f), idle = ss(.55, 1, f), run = f * 520 + t * 46 * q;
    throat.position.y = run % LL; FU.uTop.value = 96 + 760 * Math.pow(f, 1.35); FU.uSee.value = turn < .5 ? 1 : 0;
    const el = mix(-1.44, 1.525, turn), d = mix(mix(5.2, 8.5, ss(0, .3, f)), mix(6.4, S.aspect < 1 ? 6.8 : 7.4, ss(.5, 1, f)), turn), az = .9 + f * .5 + t * .03 * q; pair.position.set(0, 0, 0);
    pair.rotation.set(.16 * Math.sin(t * .8) * q + (1 - ss(0, .4, f)) * .7, t * .22 * q + f * 2.2, .14 * Math.sin(t * .63 + 1) * q); lean.rotation.x = .44 * turn; pair.updateMatrixWorld(true);
    const k = kf[0], cx = Math.cos(el) * d; k.pos = [Math.cos(az) * cx, Math.sin(el) * d, Math.sin(az) * cx]; const o = turn * d * .05 * (S.aspect > 1 ? 1 : .2); k.at = [Math.sin(az) * o, 0, -Math.cos(az) * o]; k.fov = mix(46, 54, turn); k.n = mix(.8, .72, turn); k.roll = .25 * Math.sin(f * 3) + t * .02 * q; kf[1].p = 1; Object.assign(kf[1], { pos: k.pos, at: k.at, fov: k.fov, n: k.n, roll: k.roll }); shoot(fcam, kf, 0, S.aspect, .02, S.mx, S.my);
    TR.forEach((a, i) => { wv.set(...a); lean.localToWorld(wv); trail.set(i, (g, o) => { const y = g * g * g * 620; const u = Math.min(1, y * .012); o.set(mix(wv.x, (i - 1) * 6, g * g * g) + Math.sin(y * .12 - t * 5 + i * 2) * .5 * u, wv.y - y, mix(wv.z, i * 3 - 4, g * g * g) + Math.cos(y * .10 - t * 4 + i) * .4 * u); }, g => .022 + g * g * .45); }); trail.done();
    const wrap = (y, L) => ((y % L) + L) % L; SB.forEach((c, i) => { h3.set(c.x, wrap(c.y - (f * 60 + t * 1.6 * q) * (c.v - .9), 90) - 60, c.z); bits.solid(i, h3, e3.set(t * c.v * 1.4 * q + c.e, t * c.v * q, c.e), c.s); }); bits.done();
    SL.forEach((c, i) => { h3.set(c.x, wrap(c.y - (f * 40 + t * 1.2 * q) * (c.v - .6), 80) - 58, c.z); slab.solid(i, h3, e3.set(t * c.v * .9 * q + c.e, c.e * 2, t * c.v * .6 * q), c.s); }); slab.done();
    WD.forEach((w, i) => { h3.set(w.x, wrap(w.y + run * 1.2, 80) - 56, w.z); wind.put(i, h3, u3.set(0, 1, 0), w.w, w.l, fcam); }); wind.done();
  };
  const me = {
    scene, cam, look: lookH, stills: [[0, .08], [.18, .34], [.45, .55], [.715, .765], [.80, 1]], wipe: 0,
    insets: [{ p: [.25, .40], box: [.700, .075, .26, .56], boxP: [.38, .605, .56, .335], cam: icam, scene: is, look: lookI }],
    hold: { p: [.47, .97], auto: [.60, .66], end: [.70, .97], label: 'Hold the ledge', release: true, time: 7, calm: 3, cuts: [[.02, .145], [.30, 1]], at: [.80, .30], atP: [.72, .84] },
    step(dt, S) {
      const { p, t, b, calm } = S, on = S.on ? 1 : 0; ten = ease(ten, on ? .25 + .75 * ss(.1, 2.2, S.hold || 0) : b > 0 ? 1 : .12 + .25 * ss(.5, .7, p), on ? 5 : 2.5, dt);
      const c = [(p - .18) / .022, (p - .435) / .024, (b - .045) / .032, (b - .265) / .036].map(x => clamp(x, -1, 1)); me.wipe = 0; if (b < .005) { for (const x of c.slice(0, 2)) if (Math.abs(x) < 1) me.wipe = 1 + x; } else for (const x of c.slice(2)) if (Math.abs(x) < 1) me.wipe = 1 + x;
      if (b >= .265) doFall(S, t, clamp((b - .265) / .735), calm); else if (b >= .045) doHand(S, p, t, clamp((b - .045) / .22), calm); else if (p < .18) doHall(S, p, t); else if (p < .435) doHand(S, p, t, -1, calm); else doPair(S, p, t, b, calm);
    }
  }; return me;
}
