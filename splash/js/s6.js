// 6. The whole bell. Two halves the size of a city, and one small person with a rope in each hand.
import { T, V, ink, pal, mix, ss, clamp, rng, camera, shoot, mesh, group, Tubes, Marks, flat, backdrop, BRUSH, boulder, rocky, Scarf, wear } from './kit.js';
import { fig } from './figs.js';
import { bellGeo, CRACK, BANDS } from './s1.js';
import { isles } from './s5.js';

const zig = y => .30 * Math.sin(y * 2.1 + .6) + .16 * (Math.abs((((y * .9) % 1) + 1) % 1 * 2 - 1) * 2 - 1) + .07 * (Math.abs((((y * 2.7 + .3) % 1) + 1) % 1 * 2 - 1) * 2 - 1);
export default function ({ small }) {
  const scene = new T.Scene(), cam = camera(.08, 1200), r = rng(66), h3 = V(), u3 = V(), e3 = V(), K = 7.5, BY = 3.0, BZ = -30;
  const bu = { uM: { value: new T.Vector3(0, .2, .1) }, uOn: { value: 0 }, uR: { value: 0 } };
  backdrop(scene, bu, `vec2 d=q-uM.xy;float L=length(d)/uM.z,a=atan(d.y,d.x)/6.283185+.5;float st=strokes(q.y*1.0-q.x*.16+sin(q.x*2.)*.03,q.x*.7-uTime*.004,110.);col=0.;I=-9.;if(st>.53)col=3.;if(st>.66)col=4.;
    float ray=N(vec2(a*6.,.2)).x*.6+N(vec2(a*17.,.5)).y*.4;if(L<uOn*(1.18)){col=0.;}if(L>1.18&&L<1.25+uOn*2.4*ray&&abs(fract(a*50.)-.5)<.27&&uOn>.01)col=2.;if(L<uOn)col=2.;if(uOn>.5&&L<1.&&N(d/uM.z*.33+.4).x>.68)col=0.;
    for(int i=0;i<4;i++){float f=uR*9.-float(i)*1.15;if(f>1.3&&abs(L-f)<.028+.06*N(vec2(a*7.,float(i)*.3)).x&&N(vec2(a*16.,f*.1)).y>.36)I=9.;}`, BRUSH + 'uniform vec3 uM;uniform float uOn,uR;');
  /* the two halves */
  const CU = { uG: { value: 0 }, uRg: { value: 0 } }, bell = group(scene, 0, BY, BZ), halves = [0, 1].map(k => { const g = group(bell); g.scale.setScalar(K); mesh(bellGeo(undefined, small ? 72 : 120), ink({ hat: 'uv2', hs: 34, S: 8, tone: [-.06, .80], rag: .35, bow: .3, rim: .2, out: 1.4, u: CU, side: T.DoubleSide, fh: CRACK + 'uniform float uG,uRg;', fs: `float zx=vO.x-zig(vO.y);if(${k ? 'zx<0.' : 'zx>0.'})discard;if(!gl_FrontFacing)tone=mix(.80,1.3,smoothstep(.5,3.4,vO.y));${BANDS}
      float cb=vO.y*3.2,cx=atan(vO.x,vO.z)*7.;if(gl_FrontFacing&&vO.y>.75&&vO.y<2.45){vec2 e=vec2(fract(cx)-.5,(vO.y-1.6)*1.1);float w=max(fwidth(cx),1e-4);float dd=abs(abs(e.x)-.30*sqrt(max(0.,1.-e.y*e.y*1.5)));if(w<.3&&abs(e.y)<.8)I=max(I,(.022-dd)/w);}
      float ed=abs(zx);if(ed<.055+.03*N(vO.xy*.3).x){tone=-1.;col=uG>.5?2.:0.;I=-9.;}if(uG>.5&&uRg>.0){float v=N(vec2(vO.y*.7,sign(zx))).x;if(ed<uRg*(.10+1.1*pow(v,3.))&&abs(fract(vO.y*9.+zx*2.)-.5)<.20){tone=-1.;col=2.;I=-9.;}}` }), 0, 0, 0, g); return g; });
  const crown = group(bell, 0, 4.2 * K, 0), iron = ink({ hat: 'pos', axis: [0, 1, 0], hs: 1.6, S: 7, tone: [-.05, .7], add: .3 }); mesh(new T.TorusGeometry(2.4, .7, 10, 30), iron, 0, 2.2, 0, crown); const clap = group(bell, 0, 3.7 * K, 0); mesh(new T.CylinderGeometry(.5, .7, 24, 12), iron, 0, -12, 0, clap); mesh(new T.SphereGeometry(2.5, 24, 16), iron, 0, -25, 0, clap); const main = new Tubes(1, 8, 8, flat(1, true), scene);
  /* debris that hangs between them and is drawn in */
  const ND = small ? 60 : 130, bits = new Marks(ND, ink({ hat: 'pos', axis: [0, 1, 0], hs: 1.6, tone: [0, .75] }), scene, rocky(new T.BoxGeometry(1, .8, .6, 3, 3, 3), .5, 2)), DB = Array.from({ length: ND }, () => ({ x: (r() - .5) * 26, y: r() * 34, z: (r() - .5) * 26, s: .25 + r() ** 3 * 1.9, e: r() * 6 }));
  /* Tove, on one of the pieces, and the two ropes */
  const base = group(scene), stone = ink({ hat: 'pos', axis: [.1, 1, .1], hs: 4, S: 7, tone: [-.05, .85], rag: .4, add: .06 }); mesh(boulder(3.2, 3, 5).scale(1, .55, 1), stone, 0, -1.62, 0, base); mesh(rocky(new T.CylinderGeometry(2.1, 1.7, .5, 26, 2), .12, 1.4), stone, 0, -.25, 0, base); const man = wear(fig, 'haul'); base.add(man); man.rotation.y = Math.PI; const scarf = new Scarf(man, 2, 1.2);
  const rope = new Tubes(2, 60, 8, ink({ hat: 'uv', hs: 5, S: 6, col: 2, tone: [-.1, .55], out: 1.1, fs: 'float k=fract(vUv.x*7.+vUv.y);I=max(I,(.12-abs(k-.5))/max(fwidth(vUv.x*7.),1e-4)-2.);' }), scene), post = [-1, 1].map(s => mesh(new T.TorusGeometry(1.0, .24, 8, 20), iron, 0, 0, 0, scene));
  /* the town again, up on its strings, and the whale over it */
  const NI = small ? 7 : 11, IS = isles(scene, NI, small, 4, 2), IP = Array.from({ length: NI }, (_, i) => { const s = i & 1 ? 1 : -1, k = i / (NI - 1); return { x: s * (30 + r() * 20 + k * 10), y: 3 + r() * 24, z: BZ - 26 + r() * 40, k: 1.5 + r() * 1.3 }; }), str = new Tubes(NI, 6, 5, flat(1, true), scene);
  const whale = fig('whale', { body: ink({ hat: 'attr', hs: 5.5, S: 8, tone: [-.1, .85], rag: .3, add: .1, out: 1.2, vs: 'float bx=p.x/8.;p.y-=.35*bx*bx*2.6;p.y+=sin(p.x*.32-uTime*1.1)*(.2+.14*step(p.x,-3.))*(1.-bx)*(1.-bx);' }) }); scene.add(whale); whale.scale.setScalar(2.0);
  const icam = camera(.05, 400);

  const keys = [
    { p: 0, pos: [7, 1.2, 15], at: [0, 13, BZ], fov: 50, n: 1.05, drift: [-1.5, 0, -1], tall: { pos: [4, 1.0, 19], at: [0, 15, BZ], n: .74 } }, { p: .22, pos: [2.2, 1.6, 7.6], at: [0, 6.5, BZ], fov: 50, n: 1.0, tall: { pos: [1.5, 1.4, 9], at: [0, 9, BZ], n: .70 } },
    { p: .44, pos: [-1.3, 1.9, 4.6], at: [0, 3.6, BZ], fov: 48, n: .95, tall: { pos: [-.8, 1.9, 5.8], at: [0, 6, BZ], n: .62 } }, { p: .70, pos: [-.6, 1.3, 6.4], at: [0, 8.5, BZ], fov: 54, n: 1.0, tall: { pos: [-.4, 1.2, 8], at: [0, 11, BZ], n: .72 } },
    { p: .84, pos: [3, .8, 17], at: [0, 15.5, BZ], fov: 54, n: 1.1, tall: { pos: [2, .8, 22], at: [0, 17, BZ], n: .80 } }, { p: 1, pos: [5, 1.4, 24], at: [0, 18, BZ], fov: 54, n: 1.16, tall: { pos: [3, 1.2, 27], at: [0, 18, BZ], n: .80 } }];
  const look = { pal: pal('#fdfcf7', '#0e1830', '#f2b02a', '#b9d7ee', '#5b93cf'), L: V(-.5, .55, .68), amb: .05, scr: 0, w: 1.75 };
  return {
    scene, cam, look, keys, stills: [[0, .06], [.22, .26], [.42, .46], [.60, .66], [.78, .82], [.94, 1]], insets: [{ p: [.27, .42], box: [.05, .07, .28, .44], boxP: [.05, .045, .55, .26], cam: icam, scene, look: { ...look, L: V(.5, .5, -.7) } }],
    hold: { p: [.48, .90], auto: [.55, .74], end: [.76, .97], label: 'Pull the bell together', rate: .26, at: [.80, .80], atP: [.62, .86], time: 7, cuts: [[.6, 1]] },
    step(dt, S) {
      const { p, t, h, b, calm } = S, q = calm ? 0 : 1, tt = t * q; shoot(cam, keys, Math.max(p, mix(p, .74, ss(0, .9, h)), mix(p, .98, ss(0, .6, b))), S.aspect, .012, S.mx, S.my);
      const shut = Math.pow(ss(0, 1, h), 1.25), done = b > .001, gap = (1 - shut) * (mix(9, 13.5, ss(0, .5, p)) + Math.sin(tt * .4) * .5), rg = done ? Math.exp(-b * 1.2) * Math.sin(b * 22) : 0, jolt = q * (done ? Math.exp(-b * 9) : 0);
      halves.forEach((g, k) => { const s = k ? 1 : -1; g.position.set(s * gap, s * (1 - shut) * 1.6 + Math.sin(tt * .5 + k * 2) * .5 * (1 - shut), (1 - shut) * s * -2); g.rotation.set(0, s * (1 - shut) * .30, -s * (1 - shut) * .13); });
      bell.rotation.z = rg * .09 * q + (done ? Math.sin(tt * 1.3) * .02 * ss(.3, 1, b) : 0); clap.rotation.z = -rg * .22 * q - (done ? Math.sin(tt * 1.3 + .6) * .09 * ss(.3, 1, b) : 0); CU.uG.value = h > .985 ? 1 : 0; CU.uRg.value = ss(0, .3, b) * (.75 + .15 * Math.sin(tt * 2)); crown.position.x = 0; crown.visible = true; bell.updateMatrixWorld(true);
      main.set(0, (u, o) => o.set(0, 4.2 * K + BY + 4.2 + u * 90, BZ), () => .55); main.done();
      cam.position.x += Math.sin(t * 61) * .22 * jolt; cam.position.y += Math.sin(t * 73) * .22 * jolt; cam.updateMatrixWorld();
      base.position.set(0, Math.sin(tt * .7) * .06, 0); const st = h > 0 && !done ? h * q : 0; man.position.x = Math.sin(t * 47) * .005 * st; man.scale.set(1, 1 - .015 * st, 1); scarf.set([0, 1.46, 0], [-.30, .15 + .25 * Math.sin(tt * .9), -.85], tt * 1.3 + 2);
      base.updateMatrixWorld(); [-1, 1].forEach((s, k) => { const g = halves[k], y = .95, x = s * 2.02; h3.set(x, y, .95).applyMatrix4(g.matrixWorld); post[k].position.copy(h3); post[k].rotation.set(0, s * .5, 0); const hx = s * .50, hy = 1.36 + base.position.y; rope.set(k, (u, o) => { const sag = Math.sin(u * 3.14159) * mix(2.6, .5, ss(0, .25, h)) * (done ? 1 + 2.4 * ss(0, .2, b) : 1); o.set(mix(hx + (u < .02 ? 0 : 0), h3.x, u), mix(hy, h3.y, u) - sag + Math.sin(u * 26 + t * 30) * .05 * st * Math.sin(u * 3.14), mix(-.12, h3.z, u)); }, u => mix(.028, .21, u)); }); rope.done();
      DB.forEach((d, i) => { const k = mix(1, .0, ss(.35, .95, shut)); h3.set(d.x * mix(1, .55, shut), BY + d.y + Math.sin(tt * .4 + d.e) * .6, BZ + d.z * .8); bits.solid(i, h3, e3.set(tt * .3 + d.e, d.e * 2 + tt * .2, 0), d.s * k); }); bits.done();
      IS.forEach((o, i) => { const P = IP[i], k = ss(.1, .75, b), D = o.userData; o.position.set(P.x + rg * .5, mix(-46 - i * 2, P.y, k) + Math.sin(tt * .5 + D.e) * .3, P.z); o.scale.setScalar(P.k * 1.5); o.rotation.y = D.e + tt * .03; o.visible = b > .08; str.set(i, (u, v) => v.set(o.position.x, o.position.y + D.top * P.k * 1.5 + u * 110, o.position.z), () => o.visible ? .09 : 0); }); str.done(); IS.U.uWin.value = ss(.3, 1, b);
      const wo = tt * .10 + 2.2 + b * 1.2, W = ss(.05, .7, b); whale.visible = b > .05; whale.position.set(Math.cos(wo) * 33, 36 + (1 - W) * 40 + Math.sin(tt * .4) * 1.2, BZ + 4 + Math.sin(wo) * 15); whale.rotation.set(.18, -wo - 1.571 + Math.PI, .05);
      h3.set(0, BY + 25, BZ - 60).project(cam); const mz = S.aspect < .98 ? .15 : .20; bu.uM.value.set(h3.x * .5 * S.aspect, h3.y * .5 + .10, mz); bu.uOn.value = Math.pow(ss(.05, .5, b), .6) * 1; bu.uR.value = done && !calm ? ((b < .999 ? b * 1.2 : 1.2 + t * .12) % 1) : 0;
      // Tove's face, close to
      icam.position.set(1.25, 1.42, -2.1); icam.lookAt(.02, 1.42, 0); icam.fov = 34; icam.updateProjectionMatrix();
    }
  };
}
