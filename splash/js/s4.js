// 4. Lamp out. A small boat on a black sea with one small light. Put it out, and the sea turns out to be full of light, and of what was lost.
import { T, V, ink, pal, mix, ss, clamp, rng, camera, shoot, mesh, group, Tubes, flat, backdrop, BRUSH, Scarf, wear } from './kit.js';
import { fig } from './figs.js';

export default function ({ small }) {
  const scene = new T.Scene(), cam = camera(.05, 600), r = rng(404), h3 = V(), LP = V(0, .84, .58);
  const U = { uLp: { value: 1 }, uF: { value: 0 }, uSea: { value: 0 }, uGl: { value: 1 }, uGx: { value: 1.6 } };
  backdrop(scene, {}, 'I=9.;col=0.;');
  /* the cut strings, a long way off, hanging from nothing */
  const NS = 13, str = new Tubes(NS, 20, 4, flat(0, false), scene), SR = Array.from({ length: NS }, (_, i) => ({ x: (i - 6) * 9 + (r() - .5) * 7, z: -34 - r() * 30, y: 5 + r() * 9, e: r() * 6 }));
  /* the water as far as the lamp reaches: rings of light, broken by the swell */
  mesh(new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), ink({ line: 0, solid: 99, out: 0, rim: 0, u: U, fh: BRUSH + 'uniform float uLp;', fs: `vec2 d=vW.xz-vec2(0.,.6);d.y*=.86;float L=length(d),a=atan(d.y,d.x)/6.283185+.5;float w=N(vec2(a*5.,L*.11-uTime*.02)).x,q=L*2.1-uTime*.35+w*1.5;float f=abs(fract(q)-.5),th=(.36-.040*L)*smoothstep(0.,.25,uLp);float br=N(vec2(a*17.+floor(q)*.37,floor(q)*.31)).y;
    float R=uLp*(5.2+2.6*N(vec2(a*3.,.7)).x);if(L>R||f>th*(.6+.9*br)||br<.26+.05*L)discard;I=-9.;col=L<R*.34?4.:0.;` }), 0, -.02, 0, scene);
  /* boat: planked, open, pointed at both ends */
  const lit = { u: U, fh: 'uniform float uLp,uSea;', fs: 'if(uLp<.35){float g=smoothstep(.25,-.75,n.y)*uSea*(.55+.45*smoothstep(1.3,-.1,vW.y));tone=mix(1.3,.30,g);solid=.92;col=2.;}' }, wood = x => ink({ hat: 'uv', hs: 12, S: 7, tone: [-.02, .85], add: .16, rag: .3, side: T.DoubleSide, ...lit, ...x }), boat = group(scene);
  { const NU = 34, NVv = 12, L = 4.3, g = new T.BufferGeometry(), P = [], uv = [], I = [], hw = u => .66 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.3)), .8), sh = u => .34 + .26 * u * u, kl = u => -.20 + .34 * Math.pow(Math.abs(u), 3); for (let i = 0; i <= NU; i++) for (let j = 0; j <= NVv; j++) { const u = i / NU * 2 - 1, v = j / NVv * 2 - 1, a = Math.abs(v); P.push(Math.sign(v) * hw(u) * Math.pow(Math.sin(a * 1.5708), .7), mix(kl(u), sh(u), Math.pow(a, 1.9)), u * L / 2); uv.push(u * 1.2, a * 1.0 + 3); } for (let i = 0; i < NU; i++) for (let j = 0; j < NVv; j++) { const a = i * (NVv + 1) + j, b = a + NVv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(I); g.computeVertexNormals(); mesh(g, wood({ fs: 'float pk=fract(vUv.y*5.);I=max(I,(.07-min(pk,1.-pk))/max(fwidth(vUv.y*5.),1e-4));if(!gl_FrontFacing)tone+=.12;' + lit.fs }), 0, 0, 0, boat);
    const rail = new Tubes(2, 40, 6, wood({ hs: 20, add: 0 }), boat); [1, -1].forEach((s, k) => rail.set(k, (t, o) => { const u = t * 2 - 1; o.set(s * hw(u), sh(u) + .01, u * L / 2); }, () => .032)); rail.done(); for (const [z, w] of [[-.10, 1.18], [1.15, .92], [-1.25, .92]]) mesh(new T.BoxGeometry(w, .05, .26), wood({ hat: 'pos', axis: [1, 0, 0], hs: 14 }), 0, .30, z, boat);
    for (const s of [1, -1]) { const o = group(boat, s * .52, .42, -.75); o.rotation.set(-.10, s * .06, 0); mesh(new T.CylinderGeometry(.022, .022, 2.3, 8).rotateX(Math.PI / 2), wood({ hs: 16, add: 0 }), 0, 0, 0, o); mesh(new T.BoxGeometry(.13, .02, .55), wood({ hs: 16, add: 0 }), 0, 0, -1.3, o); } }
  const man = wear(fig, 'sit', lit); man.position.set(0, -.10, -.08); boat.add(man); const scarf = new Scarf(man, 2, .85, .055);
  /* the lamp in Tove's hands: a tin house for a flame, and its rays */
  const lamp = group(boat, LP.x, LP.y - .16, LP.z), tin = ink({ hat: 'pos', axis: [0, 1, 0], hs: 40, tone: [-.05, .6], add: .4, ...lit }); mesh(new T.CylinderGeometry(.085, .10, .05, 12), tin, 0, -.10, 0, lamp); mesh(new T.ConeGeometry(.11, .10, 12), tin, 0, .15, 0, lamp); mesh(new T.TorusGeometry(.055, .009, 6, 18), tin, 0, .235, 0, lamp); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .4; mesh(new T.CylinderGeometry(.008, .008, .2, 5), tin, Math.cos(a) * .08, .01, Math.sin(a) * .08, lamp); } const glass = mesh(new T.CylinderGeometry(.068, .068, .19, 14), ink({ line: 0, rim: 0, solid: 99, col: 4, out: .6, u: U, fh: 'uniform float uLp;', fs: 'I=uLp>.02?-9.:9.;' }), 0, .01, 0, lamp);
  const halo = mesh(new T.PlaneGeometry(1, 1), ink({ line: 0, solid: 99, out: 0, rim: 0, u: U, fh: 'uniform float uLp;', fs: 'vec2 d=vUv-.5;float L=length(d)*2.,a=atan(d.y,d.x)/6.283185+.5;float ray=N(vec2(a*6.+uTime*.02,.2)).x*.6+N(vec2(a*17.,.5+uTime*.03)).y*.4;if(L<.30||L>.30+.95*ray*uLp||abs(fract(a*44.)-.5)>.26*(1.15-L))discard;I=-9.;col=L<.5?4.:0.;' }), 0, 0, 0, scene);
  /* ---------- the sea alight ---------- */
  const NP = small ? 20000 : 62000, ig = new T.InstancedBufferGeometry(), a0 = new Float32Array(NP * 4), a1 = new Float32Array(NP * 4); { const c = new T.CircleGeometry(1, 6); ig.setIndex(c.index); for (const k of ['position', 'normal', 'uv']) ig.setAttribute(k, c.attributes[k]); }
  for (let i = 0; i < NP; i++) { const d = 1 + Math.pow(r(), .66) * 50, deep = r() < .30 ? .6 + r() * 9 : 0; a0.set([d, r() * 6.28319, deep, r()], i * 4); a1.set([r(), .5 + Math.pow(r(), 3) * 2.1, r(), r()], i * 4); } ig.setAttribute('a0', new T.InstancedBufferAttribute(a0, 4)); ig.setAttribute('a1', new T.InstancedBufferAttribute(a1, 4)); ig.instanceCount = NP;
  const PU = { ...U, uW: { value: new T.Vector4(0, 0, 0, 1) }, uMn: { value: V(0, 0, 0) }, uP: { value: new T.Vector4(0, 0, 0, .13) }, uP2: { value: new T.Vector2() }, uBt: { value: 0 } };
  mesh(ig, ink({ line: 0, solid: 99, out: 0, u: PU, vh: 'in vec4 a0,a1;uniform float uF,uBt;uniform vec4 uW,uP;uniform vec2 uP2;uniform vec3 uMn;', vw: `
    float d=a0.x,an=a0.y+uTime*.010*(1.+a1.z);
    // three slow arms of brighter water, and rings that go out from the boat
    an+=.20*sin(an*3.-d*.16+uTime*.05)*smoothstep(3.,16.,d)*(a1.w<.75?1.:0.);d+=.34*sin(d*2.3-uTime*1.1)*exp(-d*.07)+.5*sin(an*9.+d*.5+uTime*.2)*smoothstep(4.,20.,d);
    vec3 c=vec3(cos(an)*d,-a0.z,sin(an)*d);float deep=step(.01,a0.z);
    c.y+=(.10*sin(c.x*.5+uTime*.8)+.08*sin(c.z*.7-uTime*.6+c.x*.2))*(1.-deep);
    // the whale pushes the light aside, so its shape is drawn by what it is not
    {vec2 e=c.xz-uW.xy;float s=sin(uW.z),k=cos(uW.z);e=vec2(e.x*k-e.y*s,e.x*s+e.y*k)/uW.w;float u=e.x/8.2,hw=u>1.||u<-1.05?0.:(u>0.?1.95*sqrt(max(0.,1.-u*u)):1.95*pow(max(0.,1.+u/1.05),.85));float fl=exp(-pow((e.x-2.4+abs(e.y)*.5)/.75,2.))*step(abs(e.y),4.6)*2.6;hw=max(hw,fl*step(1.2,abs(e.y)));float fk=exp(-pow((e.x+7.9+abs(e.y)*.35)/.55,2.))*2.6;hw=max(hw,fk);
      if(hw>.01){float o=e.y;e.y=sign(o)*mix(sqrt(o*o+hw*hw),max(abs(o),hw),.55);}e.y+=.5*sin(e.x*1.2+uTime*2.)*smoothstep(-7.,-15.,e.x)*exp(-abs(e.y)*.4)*step(-26.,e.x);e*=uW.w;c.xz=uW.xy+vec2(e.x*k+e.y*s,-e.x*s+e.y*k);}
    {vec2 e=c.xz/vec2(.78,2.35);float q=length(e)+1e-4;c.xz*=mix(1.,sqrt(q*q+1.)/q,exp(-q*q*.35)*(1.-deep));}
    vec4 cp=projectionMatrix*viewMatrix*vec4(c,1.);float asp=uRes.x/uRes.y;vec3 vr=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),vu=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
    vec2 sq=cp.xy/max(cp.w,.01)*.5*vec2(asp,1.);float dist=max(cp.w,.01),un=2.*dist/projectionMatrix[1][1];
    {vec2 e=sq-uP.xy;float q=length(e)+1e-5,k=uP.z*step(.05,cp.w);float to=sqrt(q*q+uP.w*uP.w*k*.6);vec2 g=e/q*to;float sw=k*1.5*exp(-to*to/(uP.w*uP.w*3.2));g=vec2(g.x*cos(sw)-g.y*sin(sw),g.x*sin(sw)+g.y*cos(sw));vec2 e2=sq-uP2;g+=(uP.xy-uP2)*.55*k*exp(-dot(e2,e2)*22.);vec2 dq=uP.xy+g-sq;c+=(vr*dq.x+vu*dq.y)*un;}
    float rr=length(c.xz),fr=uF*(.86+.28*a1.x),show=step(rr,fr),wave=1.+1.5*smoothstep(5.,0.,uF-rr)*step(rr,fr);
    float px=un/uRes.y*uPx,tw=.72+.28*sin(uTime*(1.+a1.z*2.4)+a1.w*40.);float sz=clamp((deep>0.?.030:.040)*a1.y*tw,px*.8*(.7+.7*a1.y),px*3.7)*show*wave;
    w.xyz=c+(vr*position.x*1.25+vu*position.y*.85)*sz;
    float am=length((c.xz-uMn.xy)*vec2(1.,1.))/uMn.z;vI=am<1.&&a1.x>.25?4.:a1.w>.90?0.:a1.w>.58?3.:2.;`, fs: 'I=-9.;col=vI;' }), 0, 0, 0, scene);
  /* the whale under it, with the moon it swallowed */
  const skin = ink({ hat: 'attr', hs: 3.2, S: 11, col: 2, rag: .3, rim: 0, tone: [.50, 1.04], solid: 1.1, out: 0, u: U, fh: 'uniform float uGl,uGx,uF;', vh: '', vs: 'float bx=p.x/8.;p.y+=sin(p.x*.32-uTime*.9)*(.20+.16*step(p.x,-3.))*(1.-bx)*(1.-bx);', fs: `if(length(vW.xz)>uF)discard;I=-9.;if(tone<.50)col=3.;float gd=length((vO-vec3(uGx,.2,0.))*vec3(.62,.6,1.)),gz=uGl*(1.72+.10*sin(uTime*1.3));if(gd<gz){float rb=vO.x*2.0+vO.z*.2,rw=max(fwidth(rb),1e-4);tone=-1.;col=gd<gz*.62?0.:4.;I=max(I,(abs(fract(rb)-.5)-.34)/rw);}`, fe: 'if(gd>gz)I+=.9*uPx;' });
  const whale = fig('whale', { body: skin }); scene.add(whale); whale.position.y = -6.2;
  /* close-up: the flame */
  const is = new T.Scene(), icam = camera(.05, 20), fu = { uH: { value: 0 } }; backdrop(is, fu, `vec2 e=q*vec2(1.,1.)-vec2(0.,-.14);e.x+=sin(e.y*9.-uTime*5.)*.018*smoothstep(-.05,.4,e.y);float s=max(.02,1.-uH);e/=mix(.25,1.,s);float y=e.y/.62+.12;float w=.155*sqrt(max(0.,y))*pow(max(0.,1.-y),.72)*2.1;float L=length(q-vec2(0.,-.02)),a=atan(q.y+.02,q.x)/6.283185+.5;I=9.;col=0.;
    float ray=N(vec2(a*7.+uTime*.05,.3)).x*.6+N(vec2(a*19.,.6)).y*.4;if(L>.34*s+.04&&L<(.34+.55*ray)*s+.04&&abs(fract(a*52.)-.5)<.24)I=-9.;
    if(y>0.&&y<1.&&abs(e.x)<w){I=-9.;col=4.;if(abs(e.x)<w*.52&&y<.62)col=0.;}if(abs(q.x+sin(q.y*30.)*.006)<.011&&q.y<-.135&&q.y>-.30){I=-9.;col=0.;}if(uH>.93){float sm=abs(q.x-sin(q.y*8.-uTime*1.4)*.05*(q.y+.2))-.006-.012*N(vec2(q.y*2.-uTime*.3,.1)).x;if(q.y>-.12&&sm<0.)I=-9.;}if(q.y<-.29){float k=q.y+.36+.02*sin(q.x*9.);I=abs(k)<.012||abs(k+.05)<.006?-9.:9.;}`, 'uniform float uH;'); icam.position.set(0, 0, 2);

  const keys = [
    { p: 0, pos: [5.2, 1.25, 8.6], at: [0, .85, 0], fov: 36, n: 1.0, drift: [-.6, 0, -.8], tall: { pos: [3.2, 1.3, 9.4], at: [0, 1.0, 0], n: .60 } }, { p: .20, pos: [3.4, 1.25, 4.8], at: [0, .72, .2], fov: 36, n: .95, tall: { pos: [2.4, 1.3, 5.6], at: [0, .85, .2], n: .60 } },
    { p: .44, pos: [1.35, 1.15, 3.0], at: [0, .80, .2], fov: 36, n: .85, tall: { pos: [1.1, 1.2, 3.6], at: [0, .85, .2], n: .56 } }, { p: .70, pos: [1.0, 1.35, 3.3], at: [0, .78, .2], fov: 38, n: .85, tall: { pos: [.9, 1.4, 3.9], at: [0, .80, .2], n: .56 } },
    { p: .82, pos: [4.0, 9.0, 12.0], at: [0, 0, -.8], fov: 48, n: 1.0, tall: { pos: [3, 12, 14], at: [0, 0, -1], n: .64 } }, { p: 1, pos: [2.4, 17, 13.5], at: [0, 0, -.6], fov: 50, n: 1.0, tall: { pos: [1.5, 22, 14], at: [0, 0, 0], n: .78 } }];
  const look = { pal: pal('#fbf2f0', '#0a080f', '#ff3f86', '#ffb4ce', '#f4b02c'), L: V(.1, .15, .9), amb: .04, scr: 1, w: 1.7 };
  return {
    scene, cam, look, keys, stills: [[0, .06], [.20, .24], [.42, .46], [.62, .66], [.80, .86], [.94, 1]], insets: [{ p: [.27, .47], box: [.05, .08, .24, .42], boxP: [.05, .045, .46, .26], cam: icam, scene: is, look }],
    hold: { p: [.44, .90], auto: [.52, .70], end: [.72, .97], label: 'Put out the lamp', rate: .42, at: [.66, .62], atP: [.62, .64], time: 6, cuts: [[.6, 1]] },
    step(dt, S) {
      const { p, t, h, b, calm } = S, q = calm ? 0 : 1, go = ss(.02, .55, b); shoot(cam, keys, Math.max(p, mix(p, .98, go)), S.aspect, .014, S.mx, S.my);
      const fl = q * (.05 * Math.sin(t * 9) + .04 * Math.sin(t * 14.3)), lp = clamp((1 - ss(.0, .95, h)) * (1 + fl)); U.uLp.value = h > .97 ? 0 : lp; U.uF.value = h > .97 ? 1.2 + Math.pow(b, 1.6) * 100 : 0; U.uSea.value = h > .97 ? ss(.0, .06, b) + .25 : 0; fu.uH.value = h;
      boat.position.y = .02 + Math.sin(t * .9) * .035 * q; boat.rotation.set(Math.sin(t * .7) * .018 * q, 0, Math.sin(t * .83 + 1) * .035 * q); boat.updateMatrixWorld(); scarf.set([0, .95, -.02], [.45, -.75, -.25], t * q + 2);
      halo.position.copy(LP).applyMatrix4(boat.matrixWorld); halo.position.y -= .15; halo.quaternion.copy(cam.quaternion); halo.scale.setScalar(1.75); halo.visible = U.uLp.value > .03; look.L.copy(LP).sub(h3.set(0, .55, -.1)).normalize(); look.L.x += .25; if (b > .1) look.L.set(.15, .85, .5); look.L.normalize();
      SR.forEach((s, i) => str.set(i, (u, o) => { const y = s.y + (1 - u) * 60; o.set(s.x + Math.sin(u * 5 + t * .4 * q + s.e) * .5 * u * u, y, s.z); }, u => .035 + (u > .96 ? .05 : 0))); str.done(); str.m.visible = p < .75 && b < .4;
      // it comes from behind and goes under the keel
      const w = clamp((b - .10) / .9), a = .62 - w * .36 + Math.sin(t * .13) * .06 * q, e = 1 - Math.pow(1 - w, 1.7), sc = 1.72, D = 4.6, x = mix(-38, -U.uGx.value * sc * Math.cos(a), e) + Math.sin(t * .21) * .7 * q, z = mix(13, U.uGx.value * sc * Math.sin(a), e) + Math.cos(t * .17) * .4 * q; whale.visible = b > .08; whale.position.set(x, -D, z); whale.rotation.set(0, a, 0); whale.scale.setScalar(sc);
      // seen from the camera, where that is on the surface
      const on = (X, Z, o) => { const k = cam.position.y / (cam.position.y + D - 1.6); return o.set(mix(cam.position.x, X, k), k, mix(cam.position.z, Z, k)); }; on(x, z, h3); PU.uW.value.set(h3.x, h3.z, a, sc * h3.y * .97); if (!whale.visible) PU.uW.value.set(-400, 0, 0, 1); const mx = U.uGx.value * sc; on(x + Math.cos(a) * mx, z - Math.sin(a) * mx, h3); PU.uMn.value.set(h3.x, h3.z, whale.visible ? 6.2 : .01);
      const P = PU.uP.value, P2 = PU.uP2.value, px = S.on ? S.hx : S.mx, py = S.on ? S.hy : S.my, live = b > .1 && Math.abs(px) + Math.abs(py) > .004 ? 1 : 0, k = dt > 0 ? 1 - Math.exp(-dt * 7) : 1, k2 = dt > 0 ? 1 - Math.exp(-dt * 2.2) : 1; if (live && P.z < .02) { P.x = P2.x = px * .5 * S.aspect; P.y = P2.y = py * .5; } if (live) { P.x += (px * .5 * S.aspect - P.x) * k; P.y += (py * .5 - P.y) * k; } P2.x += (P.x - P2.x) * k2; P2.y += (P.y - P2.y) * k2; P.z += (live - P.z) * (dt > 0 ? 1 - Math.exp(-dt * 3) : 1); P.w = S.aspect < .9 ? .075 : .12;
    }
  };
}
