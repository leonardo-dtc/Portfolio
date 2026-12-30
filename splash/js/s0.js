// The title: a pool of ink. Drops fall from the lettering, and the camera goes under.
import { T, V, ink, pal, mix, ss, clamp, rng, camera, shoot, mesh, group, Marks, flat, reach } from './kit.js';

export default function ({ small }) {
  const scene = new T.Scene(), cam = camera(.05, 200), NX = small ? 72 : 110, NZ = small ? 48 : 64, WX = 26, WZ = 17, n = NX * NZ, a = new Float32Array(n), v = new Float32Array(n);
  const g = new T.PlaneGeometry(WX, WZ, NX - 1, NZ - 1); g.rotateX(-Math.PI / 2); g.translate(0, 0, -3.2); const P = g.attributes.position, N = g.attributes.normal; const bx = i => P.getX(i), bz = i => P.getZ(i);
  const wet = o => ink({ hat: 'pos', axis: [0, 0, 1], hs: 5, S: 7, rag: .5, brk: .6, bow: 1.2, rim: 0, ...o }), pool = mesh(g, wet({ out: .7, f0: 'H=vec2(vW.z*4.6+vW.y*7.,vW.x*.035);', fs: 'float gl=n.x*-.9+n.z*.75;tone=1.08-smoothstep(.035,.26,gl)*1.05-smoothstep(.05,.24,-gl)*.55;float far=smoothstep(-3.,-11.,vW.z);tone-=far*.34*(1.-smoothstep(.0,.05,abs(n.x)-.02));' }), 0, 0, 0, scene);
  // everything past the pool's front edge is ink too, seen from the side
  const deep = mesh(new T.PlaneGeometry(60, 30), flat(1, true), 0, -15.02, 5.28, scene);
  const drop = mesh(new T.SphereGeometry(1, 32, 24), wet({ add: 0, vs: 'float u=max(p.y,0.);p.xz*=1.-u*.62;p.y*=1.+u*u*1.1;', fs: 'tone=(n.x<-.25&&n.x>-.72&&n.y>-.2&&n.y<.75)?-1.:1.2;' }), 0, 9, 0, scene);
  const KU = { uK: { value: 9 }, uA: { value: 1 } }, crown = mesh(new T.CylinderGeometry(1, 1, 1, 96, 12, true), wet({ side: T.DoubleSide, u: KU, vh: 'uniform float uK,uA;', fh: 'uniform float uK,uA;', vs: `float an=atan(p.x,p.z),q=uv.y,rise=sin(min(uK*1.55,1.)*3.14159)*uA,sp=.55+.45*pow(abs(sin(an*6.5+sin(an*3.)*.6)),1.6);float R=(.30+uK*1.15)*(1.+q*q*.55*rise);p.y=q*rise*1.35*sp-.03;p.xz=vec2(sin(an),cos(an))*R*uA;n=normalize(vec3(sin(an),.35,cos(an)));`, fs: 'if(uA<.01||uK>.66)discard;float gl=dot(normalize(vN),normalize(vec3(-.7,.2,.7)));tone=(gl>.55&&gl<.86)||gl<-.72?-.4:1.2;' }), 0, 0, 0, scene);
  const NB = 60, bits = new Marks(NB, wet({ fs: 'tone=(n.x<-.2&&n.y>.1&&n.y<.8)?-1.:1.2;' }), scene, new T.SphereGeometry(1, 14, 10)), B = Array.from({ length: NB }, () => ({ p: V(), v: V(), s: 0, l: 0 })); let nb = 0; const r = rng(3), E0 = V();
  const idx = (x, z) => { const i = Math.round((x / WX + .5) * (NX - 1)), j = Math.round(((z + 3.2) / WZ + .5) * (NZ - 1)); return i < 1 || j < 1 || i > NX - 2 || j > NZ - 2 ? -1 : j * NX + i; };
  let wx = 1; const hit = (x, z, k) => { const c = idx(x / wx, z); if (c < 0) return; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const q = c + j * NX + i; if (q >= 0 && q < n) v[q] -= k * Math.exp(-(i * i + j * j) * .28); } };
  const splash = (x, z, k) => { hit(x, z, 15 * k); crown.position.set(x, 0, z); KU.uK.value = 0; KU.uA.value = k; for (let i = 0; i < 20 * k; i++) { const b = B[nb = (nb + 1) % NB], a = r() * 6.283, s = 1.2 + r() * 2.4; b.p.set(x + Math.cos(a) * .4, .4, z + Math.sin(a) * .4); b.v.set(Math.cos(a) * s, 2.6 + r() * 3.3 * k, Math.sin(a) * s); b.s = (.03 + r() * r() * .13) * k; b.l = 1; } };
  const D = { x: 0, z: 0, y: 9, v: 0, on: false, k: 1 }, S0 = {
    scene, cam, D, splash, look: { pal: pal('#fbfaf5', '#0c0c0e'), L: V(-.5, .7, .5), amb: .1, w: 1.7, scr: .9 }, insets: [], drops: 0,
    fall(nx = .1, ny = .3, k = 1) { reach(cam, nx, ny - (S0.dy || 0), V(0, 1, 0), E0); D.x = clamp(E0.x, -9, 9); D.y = E0.y; D.z = 0; D.v = 0; D.on = true; D.k = k; },
    step(dt, S) {
      const { p, t } = S, asp = S.aspect, dive = ss(.1, .92, p); shoot(cam, [{ p: 0, pos: [0, 4.6, 12.5], at: [0, 1.72, 0], fov: 32, n: .7 }, { p: 1, pos: [0, -3.0, 9], at: [0, -3.2, 0], fov: 32, n: .7 }], dive, asp, .006, S.mx, S.my); wx = pool.scale.x = Math.max(1, asp / 1.62); { E0.set(0, .12, -11.7).project(cam); const d = Math.min(0, 1 - 2 * (S.hz || 0) - E0.y) * (1 - dive); S0.dy = d; if (d) { cam.projectionMatrix.elements[9] -= d; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); } }
      if (dt > 0) { const sub = 2, h = Math.min(dt, 1 / 30) / sub, c2 = 62; for (let s = 0; s < sub; s++) { for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) { const q = j * NX + i, l = (a[q - 1] + a[q + 1] + a[q - NX] + a[q + NX]) * .2 + (a[q - 1 - NX] + a[q + 1 - NX] + a[q - 1 + NX] + a[q + 1 + NX]) * .05 - a[q]; v[q] = (v[q] + l * c2 * h * 16) * (1 - .22 * h); } for (let q = 0; q < n; q++) a[q] = (a[q] + v[q] * h) * (1 - .06 * h); } 
        if (D.on) { D.v -= 17 * dt; D.y += D.v * dt; if (D.y < 0) { D.on = false; splash(D.x, D.z, D.k); S0.drops++; S0.onhit && S0.onhit(D.k); } }
        KU.uK.value += dt * .8; B.forEach(b => { if (b.l <= 0) return; b.v.y -= 13 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < 0) { b.l = 0; hit(b.p.x, b.p.z, b.s * 9); } }); }
      const amp = .075; for (let q = 0; q < n; q++) P.setY(q, a[q] * .8 + amp * (Math.sin(bx(q) * .9 + bz(q) * .35 + t * .9) + .7 * Math.sin(bz(q) * 1.7 - bx(q) * .5 - t * 1.3))); P.needsUpdate = true; g.computeVertexNormals();
      drop.visible = D.on; const sq = clamp(-D.v * .03, 0, .4); drop.position.set(D.x, D.y, D.z); drop.scale.set(.27 * D.k * (1 - sq * .4), .31 * D.k * (1 + sq), .27 * D.k * (1 - sq * .4)); B.forEach((b, i) => bits.solid(i, b.p, E0.set(0, 0, 0), b.l > 0 ? b.s : 0)); bits.done();
    }
  }; return S0;
}
