// 2. The sky was down. The strings that hold the town snap one by one, up becomes down, and Tove has the roof in one hand and Bram in the other.
import { T, V, ink, pal, mix, ss, clamp, ease, rng, camera, shoot, mesh, group, Tubes, Marks, flat, backdrop, BRUSH, G, Scarf, wear, boulder } from './kit.js';
import { fig } from './figs.js';

export default function ({ small }) {
  const scene = new T.Scene(), cam = camera(.05, 1500), r = rng(35), h3 = V(), u3 = V(), e3 = V(), w3 = V();
  /* the open sky, seen as the bottom of everything: brush rings round a low sun, and cloud */
  const bu = { uT: G.uTime, uC: { value: new T.Vector3(0, -.4, 1) }, uF: { value: 0 } };
  backdrop(scene, bu, `vec2 d=q-uC.xy;float L=length(d)/uC.z,a=atan(d.y,d.x)/6.283185+.5;col=3.;I=-9.;float R1=.13*(1.+.5*uF);
    float br=N(vec2(a*2.,L*.35-uT*.004-uF*.8)).x*.55+N(vec2(a*7.,L*.6-uT*.006-uF*1.6)).y*.45;
    if(L>R1*1.5&&br>.57+.05*sin(L*9.)){col=0.;}
    float ray=N(vec2(a*9.,.3)).x*.6+N(vec2(a*23.,.7)).y*.4;if(L<R1*(2.0+3.8*ray)&&abs(fract(a*64.)-.5)<.27*(1.-.12*L/R1)&&L>R1*1.22)col=2.;if(L<R1*1.22)col=0.;if(L<R1)col=2.;
    float ln=N(vec2(a*70.,L*1.2-uF*3.)).z;if(L>.42&&ln>.80-.07*uF)I=9.;`, BRUSH + 'uniform vec3 uC;uniform float uF,uT;');
  /* the world, built the right way up; it is the camera that is turned over */
  const town = group(scene); const R0 = 5.2; // height of the ridge they hold
  const wall = ink({ hat: 'pos', axis: [1, .06, 0], hs: 4.2, S: 6, tone: [-.05, .72], rag: .4, fs: 'if(abs(n.y)<.4){vec2 w=vec2(vO.x*1.5+vO.z*1.5,vW.y*.95);vec2 f=fract(w)-.5;float k=hash2(floor(w)+vI*7.);if(abs(f.x)<.17&&abs(f.y)<.26){tone=1.3;if(k>.80){tone=-1.;}}}' });
  const tile = ink({ hat: 'uv2', hs: 13, S: 6, col: 2, tone: [-.10, .72], add: .06, rag: .3, fs: 'vec2 c=vUv*vec2(20.,13.);c.x+=mod(floor(c.y),2.)*.5;vec2 f=fract(c)-.5;float px=max(fwidth(c.y),1e-4);if(px<.45){float d=length(vec2(f.x,min(0.,f.y+.18)*1.1));I=max(I,(.07-abs(max(abs(f.x)*.98,d)-.47))/px);if(hash2(floor(c)+vI)>.965)tone=1.3;}' });
  const gable = (w, h, d) => { const P = [], U = [], N = [], I = [], add = (q, n, uv) => { const s = P.length / 3; q.forEach((x, i) => { P.push(...x); N.push(...n); U.push(...(uv ? uv[i] : [0, 0])); }); I.push(s, s + 1, s + 2); if (q.length > 3) I.push(s, s + 2, s + 3); }, L = Math.hypot(w, h), a = w / 2 + .12, y = -.12 * h / w * 2; for (const s of [1, -1]) add(s > 0 ? [[a, y, d / 2], [a, y, -d / 2], [0, h, -d / 2], [0, h, d / 2]] : [[-a, y, -d / 2], [-a, y, d / 2], [0, h, d / 2], [0, h, -d / 2]], [s * h / L, w / 2 / L, 0], [[0, 0], [d / 7, 0], [d / 7, 1], [0, 1]]); add([[-w / 2, 0, d / 2 - .1], [w / 2, 0, d / 2 - .1], [0, h - .1, d / 2 - .1]], [0, 0, 1]); add([[w / 2, 0, -d / 2 + .1], [-w / 2, 0, -d / 2 + .1], [0, h - .1, -d / 2 + .1]], [0, 0, -1]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); return g; };
  // the house they are on
  const home = group(town); mesh(new T.BoxGeometry(4, 3.4, 7), wall, 0, 1.7, 0, home); mesh(gable(4.3, 1.8, 7.3), Object.assign(tile), 0, 3.4, 0, home); tile.side = T.DoubleSide; const dark = flat(1, true), iron = ink({ hat: 'pos', axis: [0, 1, 0], hs: 20, tone: [-.1, .3], add: .5 });
  mesh(new T.CylinderGeometry(.07, .07, 7.4, 8).rotateX(Math.PI / 2), iron, 0, R0 + .02, 0, home); mesh(new T.BoxGeometry(.7, 1.5, .7), wall, 1.0, 4.9, -2.2, home); mesh(new T.BoxGeometry(.86, .16, .86), dark, 1.0, 5.7, -2.2, home);
  // the weathervane at the end of the ridge: a post, an arrow and a fish
  const vane = group(home, 0, R0, 2.6); mesh(new T.CylinderGeometry(.045, .06, 1.5, 8), iron, 0, .75, 0, vane); const arm = group(vane, 0, 1.32, 0); mesh(new T.CylinderGeometry(.028, .028, 1.5, 8).rotateZ(Math.PI / 2), iron, 0, 0, 0, arm); mesh(new T.ConeGeometry(.11, .26, 4).rotateZ(-Math.PI / 2), iron, .82, 0, 0, arm); { const s = new T.Shape(); s.moveTo(.42, 0); s.quadraticCurveTo(.1, .26, -.25, .04); s.lineTo(-.46, .2); s.lineTo(-.4, 0); s.lineTo(-.46, -.18); s.lineTo(-.25, -.03); s.quadraticCurveTo(.1, -.2, .42, 0); mesh(new T.ExtrudeGeometry(s, { depth: .04, bevelEnabled: false }), iron, 0, .24, -.02, arm); }
  /* the other houses */
  const HN = small ? 170 : 330, hs = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), wall, HN), rf = new T.InstancedMesh(gable(1.08, .55, 1.06), tile, HN), o = new T.Object3D(); hs.frustumCulled = rf.frustumCulled = false; town.add(hs, rf);
  for (let i = 0; i < HN; i++) { const g = i / HN, a = i * 2.39996, d = 6.4 + Math.sqrt(g) * 56, x = Math.cos(a) * d + (r() - .5) * 1.6, z = Math.sin(a) * d * 1.15 + (r() - .5) * 1.6, w = 2.5 + r() * 1.7, h = 1.6 + r() * 2.0; const cl = Math.abs(x) < 4.4 && Math.abs(z) < 6; o.rotation.set(0, Math.round(r() * 3) * 1.571 + (r() - .5) * .22, 0); o.position.set(x, 0, z); o.scale.set(cl ? 0 : w, cl ? 0 : h, cl ? 0 : w * 1.3); o.updateMatrix(); hs.setMatrixAt(i, o.matrix); o.position.y = h; o.scale.y = cl ? 0 : w; o.updateMatrix(); rf.setMatrixAt(i, o.matrix); }
  const ground = mesh(new T.CircleGeometry(74, 72).rotateX(-Math.PI / 2), ink({ hat: 'pos', axis: [0, 0, 1], hs: 1.6, S: 7, rag: .5, tone: [-.05, .85], rim: 0, out: .8, side: T.DoubleSide, fs: 'tone=.55;vec2 c=vO.xz*1.1;c.x+=mod(floor(c.y),2.)*.5;vec2 f=abs(fract(c)-.5);float px=max(fwidth(c.y),1e-4);if(px<.2)I=max(I,(max(f.x,f.y)-.5)/px+1.);' }), 0, 0, 0, town);
  // under the town there is only a plate of rock, and the ends of the strings
  const under = mesh(boulder(76, 5, 3).scale(1, .30, 1).translate(0, -26, 0), ink({ hat: 'pos', axis: [.2, 1, .1], hs: .35, S: 8, tone: [-.05, .8], add: .3 }), 0, 0, 0, town);
  /* strings, up to nothing. Each one snaps in its turn */
  const NS = 15, str = new Tubes(NS, 22, 5, flat(0, false, { out: 1.2 }), scene), SR = Array.from({ length: NS }, (_, i) => { const a = i * 2.4 + .5, d = 5 + Math.sqrt(i / NS) * 34; return { x: Math.cos(a) * d, z: Math.sin(a) * d, at: .06 + i * .019, e: r() * 6 }; }); SR[0].x = -5.4; SR[0].z = 1.2; SR[0].at = .19;
  /* everything loose goes up past them */
  // a wind mark right beside the camera would be one white bar across the picture: thin it away
  const off = v => ss(9, 16, Math.hypot(v.x - cam.position.x, v.z - cam.position.z));
  const NB = small ? 60 : 130, BT = Array.from({ length: NB }, () => ({ x: (r() - .5) * 46, z: (r() - .5) * 46, y: r() * 60, v: .6 + r() * .9, s: .10 + r() ** 3 * .75, e: r() * 6 })), bits = new Marks(NB, ink({ hat: 'pos', axis: [0, 1, 0], hs: 7, tone: [-.05, .7], col: 2 }), scene, new T.BoxGeometry(1, .16, .72)), bits2 = new Marks(NB >> 1, ink({ hat: 'pos', axis: [0, 1, 0], hs: 7, tone: [-.05, .7] }), scene, new T.CylinderGeometry(.42, .42, 1, 12)), NW = small ? 40 : 90, wind = new Marks(NW, flat(0, false, { out: .5 }), scene), WD = Array.from({ length: NW }, () => ({ a: r() * 6.283, d: 2.4 + r() * 22, y: r() * 80, w: .02 + r() * .05, l: 1.5 + r() * 5 }));
  /* the two of them. Down, for them, is up */
  const pair = group(scene), sway = group(pair), tA = wear(fig, 'hang'), bA = wear(fig, 'dangle'), hangT = group(sway), hangB = group(sway); hangT.add(tA); hangB.add(bA); const HT = V(.121, 1.80, .02), HTL = V(-.375, .50, .10), HB = V(-.10, 1.85, .02); tA.position.copy(HT).negate(); bA.position.copy(HB).negate(); hangB.position.copy(HTL).sub(HT).add(V(0, .03, 0)); const sc1 = new Scarf(hangT, 0, .9);
  const fall = group(scene), fT = wear(fig, 'fallT'), fB = wear(fig, 'fallB'), GT = group(fall, 0, 0, -.60), GB = group(fall, 0, 0, .60); GT.add(fT); GB.add(fB); GB.rotation.y = Math.PI; const sc2 = new Scarf(GT, 0, 1.25);
  const trail = new Tubes(3, 26, 6, flat(1, true), scene);

  const keys = [
    { p: 0, pos: [-9.5, 5.6, 13], at: [.8, 5.0, 0], fov: 40, n: .9, roll: 0, drift: [1.2, .5, -.8], tall: { pos: [-8, 6, 15], n: .56 } }, { p: .17, pos: [-6.4, 7.2, 10.5], at: [0, 5.6, .8], fov: 42, n: .9, roll: 0, tall: { pos: [-6, 7.4, 12], n: .58 } },
    { p: .36, pos: [-4.2, 8.6, 10.4], at: [0, 7.0, 1.4], fov: 50, n: .85, roll: Math.PI, tall: { pos: [-3.6, 9, 11.4], n: .60 } }, { p: .52, pos: [-2.4, 7.5, 8.0], at: [-.12, 7.45, 2.6], fov: 40, n: .82, roll: Math.PI, tall: { pos: [-2.2, 7.6, 8.6], at: [-.15, 7.4, 2.6], n: .56 } },
    { p: .70, pos: [-1.6, 7.0, 7.2], at: [-.12, 7.55, 2.6], fov: 40, n: .82, roll: Math.PI + .05, tall: { pos: [-1.5, 7.1, 8.0], at: [-.15, 7.5, 2.6], n: .56 } }, { p: 1, pos: [-1.3, 6.9, 7.0], at: [-.12, 7.6, 2.6], fov: 40, n: .82, roll: Math.PI + .05, tall: { pos: [-1.3, 7.0, 7.8], at: [-.15, 7.5, 2.6], n: .56 } }];
  const fk = { p: 0, pos: [0, 0, 0], at: [0, 0, 0], fov: 50, n: .8, roll: 0 }, kf = [fk, { ...fk, p: 1 }], look = { pal: pal('#fbfaf3', '#0e1013', '#e2452b', '#9fcfc4'), L: V(-.45, -.35, .70), amb: .12, scr: 0, w: 1.75 };
  let ten = .12;
  const wrap = (y, L) => ((y % L) + L) % L;
  return {
    scene, cam, look, keys, wipe: 0, stills: [[0, .06], [.14, .17], [.33, .36], [.50, .54], [.70, .74], [.86, 1]], insets: [],
    hold: { p: [.50, .97], auto: [.62, .68], end: [.72, .97], label: 'Hold on to the roof', release: true, time: 6.5, calm: 3, cuts: [[.08, .35], [.45, 1]], at: [.80, .26], atP: [.72, .84] },
    step(dt, S) {
      const { p, t, b, calm } = S, q = calm ? 0 : 1, tv = S.aspect < .98; ten = ease(ten, S.on ? .25 + .75 * ss(.1, 2.2, S.hold || 0) : b > 0 ? 1 : .12 + .25 * ss(.5, .7, p), S.on ? 5 : 2.5, dt);
      const turn = ss(.17, .36, p), f = clamp((b - .03) / .97), go = b > .03; pair.visible = p > .20 && !go; fall.visible = go;
      const sh = ten * q; look.L.set(-.45, mix(.70, -.30, turn), mix(.60, .75, turn));
      /* the vane, spinning in the last of the wind */
      arm.rotation.y = .4 + Math.sin(t * .8) * .5 * q + p * 5 * (1 - turn) ;
      SR.forEach((s, i) => { const k = ss(s.at, s.at + .10, p), y0 = i ? 0 : 0; str.set(i, (u, v) => { const y = u * 70, hum = Math.sin(u * 44 + t * 24 + s.e) * .07 * q; v.set(s.x + hum + k * Math.sin(u * 8 - t * 4 + s.e) * 4 * u, y0 + y * (1 - k * .45) + k * k * 60 * (u + .2), s.z + k * Math.cos(u * 7 - t * 3) * 3 * u); }, () => .045 * (1 - ss(.7, 1, k))); }); str.done(); str.m.visible = p < .40;
      const up = Math.pow(clamp((p - .20) / .8), 1.2) * 46 + b * 60 + t * 2.2 * q * ss(.2, .3, p); BT.forEach((c, i) => { const m = i & 1 && (i >> 1) < bits2.n ? bits2 : bits, y = 1 + wrap(c.y + up * c.v, 66) , on = ss(.19, .26, p) * (Math.abs(c.x) + Math.abs(c.z - 5) < 5 && !go ? 0 : 1), j = m === bits2 ? i >> 1 : i; h3.set(c.x * (go ? .8 : 1), y, c.z + 2); m.solid(j, h3, e3.set(t * c.v * 1.3 * q + c.e, c.e * 2, t * c.v * .8 * q), c.s * on * Math.min(1, (y - 1) * .5) * (m === bits2 ? .55 : 1)); }); bits.done(); bits2.done();
      if (!go) {
        shoot(cam, keys, p, S.aspect, .016, S.mx * (turn > .5 ? -1 : 1), S.my * (turn > .5 ? -1 : 1)); cam.position.y += Math.sin(t * 37) * .007 * sh; cam.updateMatrixWorld();
        // held by the vane's post; the rest of them points at the sky
        pair.position.set(0, R0 + 1.44, 2.6); const lift = ss(.20, .34, p); pair.rotation.set(0, -.55, Math.PI + (1 - lift) * 1.5); sway.rotation.z = (Math.sin(t * 1.15) * .06 * (1 - ten * .8) + Math.sin(t * 41) * .004 * sh) * q + .04 * ten; hangB.rotation.z = -.5 * sway.rotation.z + .06 * Math.sin(t * 1.15 - .7) * q; sway.scale.y = 1 + .03 * ten; sc1.set([-.02, 1.10 - HT.y, 0].map((v, k) => k === 0 ? v - HT.x : v), [-.35 * (1 - ten * .4), -.85, .2], t * q + 1);
        h3.set(0, 1e4, 0).add(cam.position); u3.copy(h3).project(cam); w3.set(0, 1, 0).applyQuaternion(cam.quaternion); bu.uC.value.set(tv ? .02 : .12, mix(.9, tv ? -.62 : -.47, ss(.55, 1, turn)), mix(1.2, 1, turn)); bu.uF.value = 0; trail.m.visible = false; WD.forEach((w, i) => { h3.set(Math.cos(w.a) * w.d, 3 + wrap(w.y + t * 9 * q + p * 60, 60), Math.sin(w.a) * w.d + 2); wind.put(i, h3, u3.set(0, 1, 0), off(h3) * w.w * turn, w.l, cam); }); wind.done();
      } else {
        // falling away from the town: first looking back at it, then past them at the sky
        const y = 6 + Math.pow(f, 1.3) * 95 + t * .6 * q, tr = ss(.34, .66, f), el = mix(1.02, -1.18, tr), d = mix(mix(3.6, 6.4, ss(0, .3, f)), tv ? 6.4 : 5.6, tr), az = .7 + f * .7 + t * .03 * q, cx = Math.cos(el) * d; fall.position.set(0, y, 3); fk.pos = [Math.cos(az) * cx, y + Math.sin(el) * d, 3 + Math.sin(az) * cx]; fk.at = [0, y, 3]; fk.fov = mix(46, 50, tr); fk.n = .74; Object.assign(kf[1], fk, { p: 1 }); shoot(cam, kf, 0, S.aspect, .02, S.mx, S.my); cam.rotateZ(Math.PI + .3 * Math.sin(f * 3) + t * .02 * q);
        fall.rotation.set(Math.PI + .25 * Math.sin(t * .7) * q, t * .25 * q + f * 2.4 + .6, .18 * Math.sin(t * .6 + 1) * q); sc2.set([0, .50, .16], [.12, 1.15, -.35], t * 1.4 * q + 1);
        h3.set(0, cam.position.y + 1e3, 3).project(cam); const vis = h3.z < 1; bu.uC.value.set(vis ? h3.x * .5 * S.aspect : 0, vis ? h3.y * .5 : -1.6, mix(1, 1.15, f)); bu.uF.value = f;
        fall.updateMatrixWorld(); trail.m.visible = false; WD.forEach((w, i) => { h3.set(Math.cos(w.a) * w.d * .7, y - 40 + wrap(w.y - t * 40 * q - f * 300, 80), 3 + Math.sin(w.a) * w.d * .7); wind.put(i, h3, u3.set(0, 1, 0), off(h3) * w.w * 1.1, w.l * 1.5, cam); }); wind.done();
      }
    }
  };
}
