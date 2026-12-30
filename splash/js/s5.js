// 5. Every string. Tove climbs to where the strings used to meet, takes hold of two of them, and pulls until every one in the sky runs straight.
import { T, V, ink, pal, mix, ss, clamp, rng, camera, shoot, mesh, group, Tubes, Marks, flat, backdrop, BRUSH, boulder, rocky, Scarf, wear } from './kit.js';
import { fig } from './figs.js';

/* pieces of the town, each on its own rock, hanging by a string; the last chapter uses them again */
export function isles(parent, n, small, colRoof = 2, colWin = 2) {
  const r = rng(91), out = [], rockM = ink({ hat: 'pos', axis: [.15, 1, .1], hs: 3.2, S: 7, tone: [-.05, .82], rag: .4, add: .08 }), U = { uWin: { value: 0 } };
  const wall = ink({ hat: 'pos', axis: [1, .06, 0], hs: 9, S: 6, tone: [-.05, .66], rag: .3, u: U, fh: 'uniform float uWin;', fs: `if(abs(n.y)<.4){vec2 w=vec2(vO.x*3.2+vO.z*3.2,vO.y*3.4);vec2 f=fract(w)-.5;float k=hash2(floor(w)+vI*7.);if(abs(f.x)<.2&&abs(f.y)<.28){tone=1.3;if(k<uWin){tone=-1.;col=${colWin}.;}}}` }), roof = ink({ hat: 'pos', axis: [0, 1, 0], hs: 12, S: 6, col: colRoof, tone: [-.1, .72], side: T.DoubleSide });
  const pr = (() => { const g = new T.BufferGeometry(), P = [], q = (a, b, c) => P.push(...a, ...b, ...c), A = [-.6, 0, .62], B = [.6, 0, .62], C = [0, .7, .62], D = [-.6, 0, -.62], E = [.6, 0, -.62], F = [0, .7, -.62]; q(A, B, C); q(E, D, F); q(B, E, F); q(B, F, C); q(D, A, C); q(D, C, F); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); return g; })(), box = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0);
  for (let i = 0; i < n; i++) { const g = group(parent), s = 1.5 + r() * 1.1, rk = mesh(boulder(s, small ? 2 : 3, i * 3.1).scale(1, .8, 1), rockM, 0, -s * .52, 0, g); rk.rotation.y = r() * 6; mesh(new T.CylinderGeometry(s * .92, s * .8, .3, 18), rockM, 0, -.12, 0, g); const m = 3 + Math.floor(r() * 3); for (let k = 0; k < m; k++) { const a = k / m * 6.283 + r() * .6, d = s * (.40 + r() * .16), w = .55 + r() * .4, h = .55 + r() * .75, x = Math.cos(a) * d, z = Math.sin(a) * d, ry = Math.round(r() * 3) * 1.57 + r() * .3; const b = mesh(box, wall, x, 0, z, g), t = mesh(pr, roof, x, h, z, g); b.scale.set(w, h, w * 1.15); t.scale.set(w, w, w * 1.1); b.rotation.y = t.rotation.y = ry; } const T0 = mesh(new T.CylinderGeometry(.05, .09, 1.7, 8), rockM, 0, .85, 0, g); g.userData = { s, top: 1.7, e: r() * 6 }; out.push(g); }
  out.U = U; return out;
}

export default function ({ small }) {
  const scene = new T.Scene(), cam = camera(.05, 900), r = rng(505), h3 = V(), u3 = V(), e3 = V(), bu = { uC: { value: new T.Vector2() }, uF: { value: 0 }, uR: { value: 0 } };
  backdrop(scene, bu, `vec2 d=q-uC;float L=length(d),a=atan(d.y,d.x)/6.283185+.5;float tw=a+uF*.10*log(L+.12);col=3.;I=-9.;float br=N(vec2(tw*3.,L*.42-uTime*.004)).x*.55+N(vec2(tw*11.,L*.7)).y*.45;if(br>.585-.10*exp(-L*3.5)*uF)col=0.;if(br<.40)col=4.;
    float ray=N(vec2(a*8.,.3)).x*.6+N(vec2(a*21.,.7)).y*.4;if(uF>.01&&L<uF*(.10+.42*ray)&&abs(fract(a*58.)-.5)<.24)col=2.;
    for(int i=0;i<3;i++){float f=uR*1.5-float(i)*.22;if(f>0.&&abs(L-f)<.006+.012*N(vec2(a*6.,float(i))).x&&N(vec2(a*14.,f)).y>.40)I=9.;}`, BRUSH + 'uniform vec2 uC;uniform float uF,uR;');
  /* the last of the tower, with Tove on it */
  const stone = ink({ hat: 'pos', axis: [0, 1, .05], hs: 7, S: 7, tone: [-.05, .85], add: .06, rag: .4, fs: 'float an=atan(vO.x,vO.z)/6.283185*18.,ry=vO.y*2.1;an+=mod(floor(ry),2.)*.5;vec2 f=abs(vec2(fract(an),fract(ry))-.5);float px=max(fwidth(ry),1e-4),py=max(fwidth(an),1e-4);if(px<.3&&abs(n.y)<.6)I=max(I,max((f.y-.5)/px+1.2,(f.x-.5)/py+1.2));if(hash2(floor(vec2(an,ry)))>.88)tone+=.3;' }), tower = group(scene);
  mesh(new T.CylinderGeometry(1.35, 2.6, 26, 30, 20), stone, 0, -13, 0, tower); const cap = new T.CylinderGeometry(1.62, 1.42, .55, 30); mesh(cap, stone, 0, -.27, 0, tower); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .2, h = i > 5 ? .12 : .26 + r() * .22; if (i === 1 || i === 2) continue; mesh(rocky(new T.BoxGeometry(.52, h, .30, 3, 2, 2), .10, 2, i), stone, Math.cos(a) * 1.36, h / 2, Math.sin(a) * 1.36, tower).rotation.y = -a + 1.571; } mesh(boulder(5.5, 3, 2), stone, 0, -26, 0, tower);
  const man = wear(fig, 'gather'); scene.add(man); const scarf = new Scarf(man, 2, 1.15);
  /* the strings: loose ends at first; pulled, they are the straight lines of one turned surface */
  const NS = small ? 48 : 84, SEG = small ? 20 : 26, UP = 23, DN = -11, NK = 1.6, str = new Tubes(NS, SEG, 4, flat(0, true, { out: 0 }), scene), gold = new Tubes(small ? 10 : 14, 24, 5, flat(2, false, { out: .8 }), scene), SR = Array.from({ length: NS }, (_, i) => ({ a: 1.29 + .50 + i / (NS - 1) * (6.28319 - 1.0), e: r() * 6.28, f: .7 + r(), l: .35 + r() * .5, dl: r() * .28, w: (.5 + r()) * 3.2 }));
  const R = y => { const k = (y - NK) / (UP - NK); return Math.hypot(3.9, 25 * k); };
  // where string i is at u (0 the top, 1 the bottom), pulled by g
  const at = (i, u, g, t, b, o) => { const s = SR[i], k = clamp((g - s.dl) / (1 - .28)), e = k * k * (3 - 2 * k), y = mix(UP, DN, u), z = (y - NK) / (UP - NK) * 25, an = s.a + 1.45 * 0, ca = Math.cos(an), sa = Math.sin(an), rx = 3.9 * ca - z * sa, rz = 3.9 * sa + z * ca;
    const lu = Math.min(1, u / s.l), a2 = s.a + 1.571, d2 = 25 + 2 * Math.sin(s.e), lx = Math.cos(a2) * d2 * (1 - .24 * u) + Math.sin(u * 6 * s.f + t * .5 + s.e) * s.w * u, lz = Math.sin(a2) * d2 * (1 - .24 * u) + Math.cos(u * 5 * s.f - t * .43 + s.e) * s.w * u, ly = mix(UP, UP - 34 * s.l - 5, u) + Math.sin(u * 9 + t * .7 + s.e) * .5 * u;
    o.set(mix(lx, rx, e), mix(ly, y, e), mix(lz, rz, e)); if (b > 0) { const p = Math.sin((u - t * .42) * 21 + i * .15) * Math.exp(-Math.pow(((u * 1.0 + 1 - (t * .33) % 1.0) % 1 - .5) * 5, 2)) * .55 * b; o.x += Math.cos(s.a) * p; o.z += Math.sin(s.a) * p; } return o; };
  const NI = small ? 9 : 14, IS = isles(scene, NI, small), IX = Array.from({ length: NI }, (_, i) => Math.round(i * NS / NI) % NS);
  /* light running down them */
  const NB = small ? 60 : 130, bead = new Marks(NB, flat(2, false, { out: .8 }), scene, new T.OctahedronGeometry(1, 0)), BD = Array.from({ length: NB }, () => ({ i: Math.floor(r() * NS), o: r(), v: .10 + r() * .10, s: .07 + r() * .10 }));
  /* close-up: a hand, and a string going tight in it */
  const icam = camera(.02, 200), iu = { p: 0 };

  const keys = [
    { p: 0, pos: [-1.9, 1.0, -4.8], at: [.2, 1.55, 1], fov: 44, n: .95, drift: [.6, .1, .5], tall: { pos: [-1.2, .9, -5.4], at: [.1, 1.8, 1], n: .58 } }, { p: .20, pos: [-1.0, 1.0, -3.7], at: [.1, 1.5, 1], fov: 44, n: .95, drift: [.9, 0, .3], tall: { pos: [-.7, .9, -4.6], at: [.05, 1.7, 1], n: .56 } },
    { p: .34, cut: 1, pos: [2.0, .55, 4.3], at: [0, 1.35, 0], fov: 40, n: .92, drift: [.2, 0, .5], tall: { pos: [1.5, .5, 5.0], at: [0, 1.4, 0], n: .56 } }, { p: .56, pos: [2.6, .7, 7.4], at: [0, 1.7, 0], fov: 46, n: .95, tall: { pos: [2, .6, 8.2], at: [0, 1.9, 0], n: .58 } },
    { p: .82, pos: [7.2, 3.0, 20], at: [0, 2.6, 0], fov: 50, n: 1.0, tall: { pos: [6.6, 3, 21], at: [0, 2.8, 0], n: .66 } }, { p: 1, pos: [6.6, 3.4, 23], at: [0, 2.4, 0], fov: 52, n: 1.05, tall: { pos: [6.6, 3.2, 24], at: [0, 2.6, 0], n: .70 } }];
  const look = { pal: pal('#fbfaee', '#0c1f1b', '#efb62c', '#93d1bf', '#5fb3a0'), L: V(-.45, .55, .70), amb: .06, scr: 0, w: 1.7 };
  return {
    scene, cam, look, keys, stills: [[0, .06], [.20, .24], [.40, .44], [.54, .60], [.72, .76], [.84, .88], [.94, 1]], insets: [{ p: [.25, .41], box: [.66, .07, .29, .44], boxP: [.40, .05, .55, .26], cam: icam, scene, look }],
    hold: { p: [.50, .86], auto: [.58, .78], end: [.80, .97], label: 'Pull every string tight', rate: .30, at: [.20, .76], atP: [.30, .84], time: 6, cuts: [[.6, 1]] },
    step(dt, S) {
      const { p, t, h, b, calm } = S, q = calm ? 0 : 1, tt = t * q + 1; shoot(cam, keys, Math.max(p, mix(p, .90, ss(.15, .95, h)), mix(p, .98, ss(.0, .7, b))), S.aspect, .014, S.mx, S.my);
      const g = ss(.02, .98, h), bb = b * q; str.m.visible = true; SR.forEach((s, i) => str.set(i, (u, o) => at(i, u, g, tt, bb, o), () => mix(.028, .030, g))); str.done();
      const wk = ss(.10, .30, p); for (let k = 0; k < gold.n; k++) { const s = k & 1 ? 1 : -1, j = k >> 1, n = gold.n / 2, a = (s > 0 ? 0 : Math.PI) + (j - (n - 1) / 2) * .34; gold.set(k, (u, o) => { const w = Math.sin(u * 3.14) * (1 - g) * .8; o.set(mix(s * .60, Math.cos(a) * 3.9, u) + Math.sin(u * 5 + tt * 1.4 + k) * w * .35, mix(1.62, NK + (j - (n - 1) / 2) * .22, u) - w * .5 + Math.sin(u * 7 + tt * 9 + k) * .02 * g * q, mix(.10, Math.sin(a) * 3.9, u) + Math.cos(u * 4 + tt + k) * w * .4); }, u => .016 * wk * (u < 1 ? 1 : .4)); } gold.done(); gold.m.visible = wk > .01;
      const shake = h > 0 && b <= 0 ? h * q : 0; man.position.set(Math.sin(t * 43) * .004 * shake, 0, 0); man.rotation.y = 0; scarf.set([0, 1.40, -.02], [.55 + .3 * Math.sin(tt * .7), .25 + .5 * g, -.55], tt * 1.2 + 1);
      IS.forEach((o, k) => { const i = IX[k], D = o.userData; at(i, 1, g, tt, bb, h3); at(i, .93, g, tt, bb, u3); o.position.copy(h3); const loose = (1 - g); o.position.y -= D.top - .1; o.rotation.set(Math.sin(tt * .6 + D.e) * .32 * loose, D.e + tt * .05, Math.cos(tt * .5 + D.e) * .32 * loose + Math.sin(tt * 2 + D.e) * .02 * bb); }); IS.U.uWin.value = ss(.05, .8, b) * .85 + .08;
      BD.forEach((B, k) => { const u = ((B.o + tt * B.v) % 1 + 1) % 1; at(B.i, u, g, tt, bb, h3); bead.solid(k, h3, e3.set(tt + k, tt * .7, 0), B.s * ss(0, .3, b) * Math.min(1, u * 8, (1 - u) * 8)); }); bead.done();
      h3.set(0, NK, 0).project(cam); bu.uC.value.set(h3.x * .5 * S.aspect, h3.y * .5); bu.uF.value = ss(.3, 1, h); bu.uR.value = b > 0 && !calm ? (t * .16) % 1 * ss(0, .2, b) : 0;
      icam.position.set(1.05, 1.5, 1.15); icam.fov = 34; icam.lookAt(.66, 1.66, .10); icam.updateProjectionMatrix();
    }
  };
}
