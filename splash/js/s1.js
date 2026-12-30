// 1. What was in the bell. The great bell cracks, and something asleep in it for a very long time gets out and takes the moon.
import { T, V, ink, pal, mix, ss, clamp, rng, camera, shoot, reach, mesh, group, Tubes, Marks, flat, backdrop, BRUSH, G, Scarf, wear, rocky } from './kit.js';
import { fig } from './figs.js';

/* the bell's outline, from the lip up to the crown; the same bell is mended in the last chapter */
export const BELL = [[2.62, 0], [2.70, .10], [2.58, .30], [2.30, .72], [2.05, 1.30], [1.88, 2.0], [1.76, 2.8], [1.62, 3.45], [1.30, 3.92], [.80, 4.15], [.30, 4.22], [.02, 4.23]];
export const bellGeo = (half, seg = 96) => { const c = new T.CatmullRomCurve3(BELL.map(q => V(q[0], q[1], 0)), false, 'centripetal').getPoints(64).map(q => new T.Vector2(Math.max(.01, q.x), q.y)); return new T.LatheGeometry(c, seg, half === undefined ? 0 : half * Math.PI, half === undefined ? 6.28319 : Math.PI); };
export const CRACK = 'float zig(float y){return .30*sin(y*2.1+.6)+.16*(abs(fract(y*.9)*2.-1.)*2.-1.)+.07*(abs(fract(y*2.7+.3)*2.-1.)*2.-1.);}';
// raised bands and a row of small figures-of-eight round the shoulder
export const BANDS = 'float by=vO.y,bp=max(fwidth(by),1e-4);for(int i=0;i<5;i++){float y0=i==0?.46:i==1?.60:i==2?2.55:i==3?2.70:3.30;I=max(I,(.022-abs(by-y0))/bp);}float ba=atan(vO.x,vO.z)/6.283185*28.,bw=max(fwidth(ba),1e-4);if(bw<.4&&by>2.76&&by<3.24){vec2 e=vec2(fract(ba)-.5,(by-3.)*2.3);float d=abs(length(e*vec2(1.,1.))-.33);I=max(I,(.07-d)/bw);}';

export default function ({ small }) {
  const scene = new T.Scene(), cam = camera(.05, 900), r = rng(21), h3 = V(), u3 = V(), e3 = V();
  /* sky: scratched ink, a moon with a halo of brush strokes */
  const bu = { uT: G.uTime, uMo: { value: new T.Vector3(.3, .2, .1) }, uGone: { value: 0 }, uLow: { value: -.2 }, uFl: { value: 0 } };
  backdrop(scene, bu, `float st=strokes(q.y*1.1+q.x*.22+sin(q.x*2.2)*.03,q.x*.8+uT*.004,120.);I=(st-.40+(q.y-uLow)*.16)*70.;col=0.;
    vec2 m=q-uMo.xy;float md=length(m)/uMo.z,a=atan(m.y,m.x)/6.283185+.5,gl=1.-uGone;float ray=N(vec2(a*6.,.2)).x*.6+N(vec2(a*17.,.5)).y*.4;
    if(uMo.z>.001){if(md>1.18&&md<1.5+1.9*ray&&abs(fract(a*46.)-.5)<.30*gl*(1.6-md*.35)){I=-9.;col=2.;}if(md<1.18)I=9.;if(md<1.*gl+.001){I=(N(m*3.3/uMo.z*.10+.4).x-.70)*60.;col=0.;}}
    I=mix(I,-I,step(.5,uFl));`, BRUSH + 'uniform float uT,uLow,uGone,uFl;uniform vec3 uMo;');
  /* the town below: roofs in rows, a square, the frame that holds the bell */
  const town = group(scene), T1 = []; const rock = ink({ hat: 'pos', axis: [.2, 1, .1], hs: 1.3, S: 7, tone: [-.05, .8], rag: .5 });
  const house = ink({ hat: 'pos', axis: [1, .06, 0], hs: 5, S: 6, tone: [-.05, .72], rag: .4, fs: 'if(abs(n.y)<.4){vec2 w=vec2(vO.x*1.7+vO.z*1.7,vO.y*1.6);vec2 f=fract(w)-.5;float k=hash2(floor(w)+vI*7.);if(vO.y>.0&&vO.y<1.9&&abs(f.x)<.17&&abs(f.y)<.24){tone=1.3;if(k>.72){tone=-1.;col=2.;}}}' });
  const roof = ink({ hat: 'pos', axis: [0, 1, 0], hs: 9, S: 6, tone: [-.02, .8], add: .3, rag: .4 });
  const pr = new T.BufferGeometry(); { const P = [-.58, 0, -.6, .58, 0, -.6, 0, .75, -.6, -.58, 0, .6, .58, 0, .6, 0, .75, .6], I = [0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4], Q = new T.BufferGeometry(); Q.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); Q.setIndex(I); const q = Q.toNonIndexed(); q.computeVertexNormals(); pr.copy(q); pr.setAttribute('uv', new T.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); }
  const HN = small ? 150 : 260, hs = new T.InstancedMesh(new T.BoxGeometry(1, 2, 1).translate(0, 1, 0), house, HN), rf = new T.InstancedMesh(pr, roof, HN), o = new T.Object3D(); hs.frustumCulled = rf.frustumCulled = false; town.add(hs, rf);
  for (let i = 0; i < HN; i++) { const a = r() * 6.283, d = 13 + Math.pow(r(), .8) * 34, x = Math.cos(a) * d, z = Math.sin(a) * d - 6, w = 1.7 + r() * 1.7, t = 1 + r() * 1.5; const clear = z > 3 && Math.abs(x) < 15 + (z - 3) * .25; o.position.set(x, -.2 - Math.max(0, d - 24) * .22, z); o.rotation.set(0, Math.round(r() * 3) * 1.57 + (r() - .5) * .3, 0); o.scale.set(w, clear ? .001 : t, w * (1 + r() * .5)); if (clear) o.scale.setScalar(.001); o.updateMatrix(); hs.setMatrixAt(i, o.matrix); o.position.y += clear ? 0 : t * 2; o.scale.y = clear ? .001 : w * .8; o.updateMatrix(); rf.setMatrixAt(i, o.matrix); }
  { const g = new T.CircleGeometry(60, 64, 0, 6.28319); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, -Math.max(0, d - 24) * .22); } mesh(new T.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), flat(1, true), 0, -9, 0, town);
    mesh(g, ink({ hat: 'pos', axis: [0, 0, 1], hs: 1.6, S: 7, rag: .5, tone: [-.05, .85], rim: 0, out: .6, fs: 'tone=.62;vec2 c=vO.xz*.9;c.x+=mod(floor(c.y),2.)*.5;vec2 f=abs(fract(c)-.5);float px=max(fwidth(c.y),1e-4);if(px<.22&&length(vO.xz)<20.)I=max(I,(max(f.x,f.y)-.5)/px+1.);tone-=.55*smoothstep(9.,1.5,length(vO.xz-vec2(2.,3.)));' }), 0, 0, 0, town); }
  const beam = ink({ hat: 'pos', axis: [0, 1, .1], hs: 6, S: 6, tone: [-.05, .7] }), FR = group(scene); const stick = (a, b, w) => { const d = b.clone().sub(a), m = mesh(new T.BoxGeometry(w, d.length(), w), beam, 0, 0, 0, FR); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); };
  for (const s of [-1, 1]) { for (const z of [-1.7, 1.7]) stick(V(s * 4.4, 0, z), V(s * 3.5, 8.3, z * .25), .42); stick(V(s * 4.1, 2.6, -1.3), V(s * 4.1, 2.6, 1.3), .26); } stick(V(-4.6, 8.3, 0), V(4.6, 8.3, 0), .56); stick(V(-2.6, 8.3, 0), V(-3.75, 6.2, 0), .26); stick(V(2.6, 8.3, 0), V(3.75, 6.2, 0), .26);
  /* the bell, in two halves that part along the crack */
  const CU = { uCr: { value: 0 }, uOp: { value: 0 } }, bellY = 2.3, bells = [0, 1].map(k => { const g = group(scene, 0, bellY, 0), m = ink({ hat: 'uv2', hs: 26, S: 7, tone: [-.06, .72], rag: .4, bow: .3, rim: .3, u: CU, side: T.DoubleSide, fh: CRACK + 'uniform float uCr,uOp;', fs: `float zx=vO.x-zig(vO.y);if(${k ? 'zx<0.' : 'zx>0.'})discard;if(!gl_FrontFacing)tone=1.3;${BANDS}float cw=uCr*(.03+.10*smoothstep(4.3,.0,vO.y))*step(4.3*(1.-uCr*1.15),4.3-vO.y);if(vO.z>0.&&abs(zx)<cw)I=9.;` }); mesh(bellGeo(), m, 0, 0, 0, g); return g; });
  // smaller cracks running out from the big one
  const CK = Array.from({ length: 9 }, (_, i) => ({ y: .35 + i * .43, s: i & 1 ? 1 : -1, l: .35 + r() * .7, e: r() * 6 })), crk = new Tubes(9, 8, 4, flat(1, true), bells[0]), radius = y => { let i = 1; while (i < BELL.length - 1 && BELL[i][1] < y) i++; const a = BELL[i - 1], b = BELL[i]; return mix(a[0], b[0], clamp((y - a[1]) / (b[1] - a[1]))); }, zig = y => .30 * Math.sin(y * 2.1 + .6) + .16 * (Math.abs((((y * .9) % 1) + 1) % 1 * 2 - 1) * 2 - 1) + .07 * (Math.abs((((y * 2.7 + .3) % 1) + 1) % 1 * 2 - 1) * 2 - 1);
  /* the strings: from the crown of the bell up into the sky, holding up the town */
  const NS = 11, str = new Tubes(NS, 18, 5, flat(0, false, { out: .5 }), scene), SR = Array.from({ length: NS }, (_, i) => ({ x: (i - 5) * 6.5 + (r() - .5) * 3, z: -8 - r() * 26, e: r() * 6, s: i === 5 ? 0 : 1 })), hang = new Tubes(1, 6, 8, flat(1, true), scene);
  /* Tove */
  const tove = group(scene, 1.9, .0, 5.6), tf = wear(fig, 'stand'); tf.rotation.y = Math.PI + .30; tove.add(tf); const scarf = new Scarf(tf, 2, 1.05);
  /* the whale: ink-black with a white edge; what it swallows shines through it */
  const wa = { uB: { value: 0 }, uW: { value: 0 }, uGl: { value: 0 }, uGx: { value: 6 } }, skin = ink({ hat: 'attr', hs: 5.5, S: 8, tone: [-.2, .72], rag: .35, rim: .0, add: .26, solid: .84, out: 1.3, u: wa, vh: 'uniform float uB,uW;', vs: 'float bx=p.x/8.;p.y-=uB*bx*bx*2.6;p.y+=sin(p.x*.32-uW)*(.16+.10*step(p.x,-3.))*(1.-bx)*(1.-bx);n.xy=normalize(vec2(n.x+n.y*uB*bx*.62,n.y));', fh: 'uniform float uGl,uGx;',
    fs: `float v0=smoothstep(-.30,-.52,vO.y/1.35)*step(-2.6,vO.x);if(v0>0.&&abs(vO.z)<1.9){float a=atan(vO.z,-vO.y)*9.,w=fwidth(a);tone-=.35;I=max(I,(.16-abs(fract(a)-.5))/max(w,1e-4));}
      float gd=length((vO-vec3(uGx,-.25,0.))*vec3(.62,1.,1.)),gz=uGl*(1.9+.12*sin(uTime*1.3));if(gd<gz&&abs(vO.z)<2.1){float rb=vO.x*2.3+vO.y*.35*sign(vO.x-uGx),rw=max(fwidth(rb),1e-4);tone=-1.;col=gd<gz*.55?0.:2.;float f=abs(fract(rb)-.5);I=max(I,(f-.36)/rw);}` });
  const whale = fig('whale', { body: skin }); whale.scale.setScalar(1.5); scene.add(whale); const eye = [-1, 1].map(s => { const m = mesh(new T.SphereGeometry(.16, 14, 10), flat(0, false), 3.55, -.22, s * 1.66, whale); m.scale.set(1.2, .8, .5); mesh(new T.SphereGeometry(.09, 10, 8), flat(1, true), .02, 0, s * .12, m); return m; });
  const NB = small ? 46 : 90, bits = new Marks(NB, ink({ hat: 'pos', axis: [0, 1, 0], hs: 9, tone: [0, .7] }), scene, rocky(new T.BoxGeometry(1, .8, .6, 3, 3, 3), .5, 2)), BT = Array.from({ length: NB }, () => ({ a: r() * 6.283, v: 3 + r() * 9, u: 4 + r() * 12, s: .06 + r() ** 3 * .42, e: r() * 6 }));
  /* close-up: the eye */
  const is = new T.Scene(), icam = camera(.05, 60), eu = { uO: { value: 0 }, uX: { value: new T.Vector2() }, uMn: { value: 1 } };
  mesh(new T.PlaneGeometry(9, 6), ink({ hat: 'uv', S: 7, bow: 0, out: 0, u: eu, fh: 'uniform float uO,uMn;uniform vec2 uX;' + BRUSH, f0: 'vec2 e=vO.xy;float th=length(e*vec2(.72,1.25));H=vec2(th*9.+sin(atan(e.y,e.x)*3.)*.35+N(e*.11).x*2.2,atan(e.y,e.x)*.6);', fs: `
    float up=.66*uO*sqrt(max(0.,1.-pow(e.x/1.24,2.))),dn=-.50*uO*sqrt(max(0.,1.-pow(e.x/1.24,2.)));bool in1=e.y<up&&e.y>dn&&abs(e.x)<1.24;tone=.86+.30*smoothstep(.4,2.2,th);line=1.;
    if(in1){vec2 k=e-uX;float rr=length(k*vec2(1.,1.05));H=vec2(atan(k.y,k.x)*14.,rr*.4);tone=.12+.5*smoothstep(.36,.62,rr);col=2.;if(rr>.64){col=0.;tone=.05+.7*smoothstep(up-.26,up,e.y);H=vec2(e.y*14.,e.x*.3);}if(rr<.34){tone=2.;}vec2 mm=k-vec2(.02,.03);if(length(mm)<.17*uMn){tone=-2.;col=0.;}}
    float lid=min(abs(e.y-up),abs(e.y-dn));if(abs(e.x)<1.24&&lid<.05+.03*N(e*.4).x)tone=2.;if(!in1&&abs(th-1.25)<.02+.02*N(e*.3).x)tone=-1.;` }), 0, 0, 0, is); icam.position.set(0, 0, 4.2); icam.lookAt(0, 0, 0);

  const keys = [
    { p: 0, pos: [7.5, 1.0, 21], at: [-.2, 5.2, 0], fov: 38, n: .95, drift: [-1.6, 0, -1.2], tall: { pos: [3.6, 1.0, 22], at: [1.6, 6.0, 0], n: .60 } }, { p: .18, pos: [4.0, .9, 12.6], at: [.2, 3.8, 0], fov: 40, n: .92, tall: { pos: [2.6, .9, 15], at: [1.5, 4.6, 0], n: .64 } },
    { p: .36, pos: [1.4, 2.7, 8.2], at: [0, 4.1, 0], fov: 40, n: .85, drift: [-.3, .1, -.8], tall: { pos: [1.4, 2.7, 9.5], at: [0, 4.3, 0], n: .60 } }, { p: .47, pos: [3.2, .8, 15], at: [.4, 6.2, 0], fov: 46, n: .9, tall: { pos: [2.6, .8, 17], at: [.4, 7.4, 0], n: .56 } },
    { p: .62, pos: [5, 1.2, 25], at: [0, 11.0, -8], fov: 50, n: 1.0, tall: { pos: [3.4, 1.2, 29], at: [0, 13, -8], n: .66 } }, { p: .84, pos: [1, 2.2, 33], at: [0, 12.6, -10], fov: 50, n: 1.12, tall: { pos: [1, 2.2, 36], at: [2.0, 14.5, -10], n: .60 } }, { p: 1, pos: [-2, 3.2, 35], at: [0, 12.6, -10], fov: 50, n: 1.12, tall: { pos: [0, 3, 37], at: [2.0, 14.5, -10], n: .60 } }];
  const look = { pal: pal('#fbfaf3', '#0d0d12', '#f0b429', '#fbe391'), L: V(.55, .60, .60), amb: .04, scr: 1, w: 1.75 }, MOON = V(15, 25, -70);
  return {
    scene, cam, look, keys, stills: [[0, .06], [.18, .22], [.33, .38], [.45, .47], [.60, .64], [.76, .80], [.92, 1]], insets: [{ p: [.50, .605], box: [.045, .08, .30, .40], boxP: [.05, .045, .62, .24], cam: icam, scene: is, look: { ...look, scr: 1 } }],
    hold: { p: [.62, .93], auto: [.70, .86], end: [.86, .97], label: 'Hold to let it eat the moon', rate: .34, at: [.80, .80], atP: [.72, .84], time: 4 },
    step(dt, S) {
      const { p, t, h, b, calm } = S, q = calm ? 0 : 1; shoot(cam, keys, p, S.aspect, .012, S.mx, S.my); const pop = ss(.405, .47, p), out = ss(.42, .62, p), shake = q * (1 - pop) * ss(.27, .41, p);
      if (shake) { cam.position.x += Math.sin(t * 47) * .035 * shake; cam.position.y += Math.sin(t * 39) * .03 * shake; }
      CU.uCr.value = ss(.20, .37, p); bells.forEach((g, i) => { const s = i ? 1 : -1; g.position.set(s * (pop * 3.3 + shake * .03 * Math.sin(t * 60)), bellY - 2.55 * ss(.43, .49, p) + 1.1 * Math.sin(pop * 3.14), pop * .8); g.rotation.set(-.12 * pop, s * .35 * pop, -s * 1.02 * ss(.41, .50, p)); });
      CK.forEach((c, i) => { const g = ss(.24 + i * .012, .34 + i * .010, p) * (1 - pop); crk.set(i, (u, v) => { const y = c.y + (Math.sin(u * 9 + c.e) * .07 + u * .22) * 1, x = zig(c.y) * (1 - u) + zig(y) * u + c.s * c.l * u * g, R = radius(y) + .012; v.set(x, y, Math.sqrt(Math.max(.01, R * R - x * x))); }, u => .022 * g * (1 - u)); }); crk.m.visible = p > .23 && pop < .02; crk.done();
      const snap = ss(.44, .56, p); SR.forEach((s, i) => str.set(i, (u, v) => { const y = 110 * u, hum = Math.sin(u * 40 + t * 21 + s.e) * .10 * (1 - u) * q * (.25 + shake * 3); if (s.s) v.set(s.x + hum, -3 + y, s.z); else { const k = snap; v.set(hum + k * Math.sin(u * 11 - t * 5) * 3 * u, bellY + 4.6 + k * (4 + u * 14) + y * (1 - k * .4), k * Math.cos(u * 9 - t * 4) * 2); } }, u => s.s ? .035 : .05)); str.done(); hang.set(0, (u, v) => v.set(0, mix(bellY + 4.1, 8.3, u), 0), () => .20 * (1 - ss(.42, .44, p))); hang.done();
      // out of the bell, straight up, then round over the town with its mouth to the moon
      whale.visible = p > .435; const g = h * h * (3 - 2 * h), port = S.aspect < .98 ? 1 : 0;
      const rise = ss(.405, .66, p), pt = port; whale.position.set(mix(mix(-1, -7, rise), 0, g) + b * 1.5, mix(mix(-12, 10.5, rise), 14.6 + pt * 3.5, g) + b * .8 + Math.sin(t * .6) * .3 * q, mix(-3, -10, rise)); whale.scale.setScalar(mix(mix(1.1, 2.0, rise), 2.62, g) * (1 - .30 * pt)); whale.rotation.set(mix(.1, .42, rise) - .1 * g, -.12 * rise, mix(mix(1.45, .98, rise), .14, g) - b * .20 + pt * .22 * (1 - b)); wa.uB.value = mix(.25, .62, g); wa.uW.value = t * 1.2;
      const gulp = ss(.78, .98, h); wa.uGl.value = gulp * (1.05 + b * .5); wa.uGx.value = mix(6.3, 1.0, ss(.84, 1, h) * .5 + b * .5); eye.forEach(e => { e.scale.y = .8 * (calm || Math.sin(t * .9) < .97 ? 1 : .15); });
      // the moon comes down to the mouth
      h3.set(7.6, -1.1, 0).applyMatrix4(whale.updateWorldMatrix(true, false) || whale.matrixWorld); h3.lerpVectors(MOON, h3, ss(.12, .92, h) * ss(.5, .62, p)); const dist = h3.distanceTo(cam.position), tn = 2 * Math.tan(cam.fov * Math.PI / 360), rad = mix(6.6, 1.5, ss(.12, .92, h)); h3.project(cam); bu.uMo.value.set(h3.x * .5 * S.aspect, h3.y * .5, h3.z < 1 ? rad / dist / tn : 0); bu.uGone.value = gulp; bu.uLow.value = mix(-.2, .1, gulp);
      BT.forEach((c, i) => { const T0 = (p - .41) * 13 * (.8 + .2 * c.s); if (T0 <= 0) return bits.solid(i, h3.set(0, -99, 0), e3, 0); const y = 4 + c.u * T0 - 8 * T0 * T0; h3.set(Math.cos(c.a) * c.v * T0, Math.max(.08, y), Math.sin(c.a) * c.v * T0 * .8 + .5); const lie = y < .08 ? 0 : 1; bits.solid(i, h3, e3.set(c.e + T0 * 4 * lie, c.e * 2 + T0 * 3 * lie, 0), c.s); }); bits.done();
      const w = mix(.35, 1.2, ss(.41, .52, p)); scarf.set([0, 1.47, -.02], [.7 * w, .12 * w, -.55 * w], t * (.6 + w * .5) * (calm ? 0 : 1) + 2); tf.rotation.x = -.05 * out;
      eu.uO.value = calm ? 1 : ss(.51, .56, p) * (Math.sin(t * .9) > .975 ? .1 : 1); eu.uX.value.set(.05 + S.mx * .16 + Math.sin(t * .6) * .05, .02 + S.my * .10); eu.uMn.value = 1;
    }
  };
}
