// 4. The door in the cell. After an event in Nineteen Eighty-Four: a white room, boots outside, a door that will not stay shut, and the shadow of the one who comes in.
import { T, V, ink, pal, mix, ss, clamp, rng, camera, shoot, mesh, group, Marks, flat } from './kit.js';
import { fig } from './figs.js';

/* the visitor's outline, drawn once from the sculpted figure, so that the shadow is exactly its shadow */
const MW = 256, MH = 512, MX = .56, MY = 2.24;
function outline(g) {
  const a = new Uint8Array(MW * MH), k = MW / (MX * 2), l = MH / MY; g.children.forEach(({ geometry: { attributes: { position: p }, index: I } }) => { for (let i = 0; i < I.count; i += 3) {
    const [ax, ay, bx, by, cx, cy] = [0, 1, 2].flatMap(n => { const q = I.getX(i + n); return [(p.getX(q) + MX) * k, (p.getY(q) + .06) * l]; }), D = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (D <= 0) continue;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(MH - 1, Math.max(ay, by, cy)); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(MW - 1, Math.max(ax, bx, cx)); x++) { const u = (bx - ax) * (y - ay) - (by - ay) * (x - ax), v = (cx - bx) * (y - by) - (cy - by) * (x - bx), w = (ax - cx) * (y - cy) - (ay - cy) * (x - cx); if (u >= -1 && v >= -1 && w >= -1) a[y * MW + x] = 255; } } });
  let s = Float32Array.from(a), b = new Float32Array(MW * MH); const R = 3; for (let n = 0; n < 2; n++) { for (const st of [1, MW]) { for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { let t = 0; for (let j = -R; j <= R; j++) { const X = st === 1 ? clamp(x + j, 0, MW - 1) : x, Y = st === 1 ? y : clamp(y + j, 0, MH - 1); t += s[Y * MW + X]; } b[y * MW + x] = t / (R * 2 + 1); } [s, b] = [b, s]; } }
  const d = new Uint8Array(MW * MH * 4); for (let i = 0; i < MW * MH; i++) d[i * 4] = d[i * 4 + 3] = s[i]; const t = new T.DataTexture(d, MW, MH); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

export default function ({ small }) {
  const scene = new T.Scene(), cell = group(scene), hall = group(scene), cam = camera(.03, 80), r = rng(101);
  const DX = -.78, DZ = -3, BZ = 3.2, X = 2.2, H = 3.4, DW = .5, DH = 2.26, TILE = .2; // the room; one tile is .2
  const black = { hat: 'attr', hs: 36, bow: .2 }, dark = flat(1, true, { out: 1 }), tall = fig('c4tall', { all: dark });
  const U = { uMask: { value: outline(tall) }, uLt: { value: V(0, 3, -6) }, uVis: { value: new T.Vector4(DX, DZ, 1, 0) }, uDoor: { value: new T.Vector4() }, uFoot: { value: new T.Vector4(0, 0, 0, 0) }, uFl: { value: 0 }, uRev: { value: 0 }, uStep: { value: 0 }, uOff: { value: 0 } };
  /* fall(): how deep a point lies in the visitor's shadow, in pixels. A line from the point to the lamp; does the visitor stand on it, and is the door out of the way? */
  const FH = `uniform sampler2D uMask;uniform vec3 uLt;uniform vec4 uVis,uDoor,uFoot;uniform float uFl,uRev;
float shade0(vec3 w){float zs=uVis.y,t=clamp((zs-w.z)/(uLt.z-w.z),0.,1.);vec3 q=mix(w,uLt,t);vec2 m=vec2(((q.x-uVis.x)/uVis.z+${MX})/${(MX * 2).toFixed(3)},(q.y/uVis.z+.06)/${MY.toFixed(3)});float k=textureLod(uMask,m,0.).r,s=(k-.5)/max(fwidth(k),.002);return (uVis.w<.5||w.z<zs+.02||m.x<0.||m.x>1.||m.y<0.||m.y>1.)?-99.:clamp(s,-99.,99.);}
float fall(vec3 w){float s=shade0(w);
  float a=(${DZ.toFixed(2)}-w.z)/(uLt.z-w.z);vec3 o=mix(w,uLt,a);float in1=step(abs(o.x-(${DX.toFixed(2)})),${DW.toFixed(2)})*step(o.y,${DH.toFixed(2)});
  vec2 d=uLt.xz-w.xz,e=uDoor.zw-uDoor.xy,f=uDoor.xy-w.xz;float D=d.x*e.y-d.y*e.x,u=(f.x*e.y-f.y*e.x)/D,v=(f.x*d.y-f.y*d.x)/D;float shut=step(0.,u)*step(u,1.)*step(0.,v)*step(v,1.);
  s=(in1<.5||shut>.5)?-99.:s;return max(s,mix(-99.,99.,step(.999,uFl)));}
// grout: distance inside the nearest joint, in pixels, thinned where tiles are too small to draw
float grout(vec2 q,float w){vec2 f=max(fwidth(q),1e-5),d=(.5-abs(fract(q)-.5))/f;vec2 hw=clamp(w/f,.42*uPx,1.55*uPx)*(.7+.6*N(floor(q+.5).yx*.13+q*.05).x);vec2 l=hw-d;l-=smoothstep(.16,.42,f)*2.*uPx;return max(l.x,l.y);}
`;
  // white inside black: how a drawn surface looks once the shadow has crossed it
  const tileFS = (q, ao, x = '') => `vec2 tq=${q}/${TILE};float ao=${ao},th=hash2(floor(tq)+3.);tone=ao+(1.-sh)*.95*step(.5,n.y)+step(.965,th)*.17;solid=.96;${x}`;
  const tileFE = `float gw=grout(tq,.030);I=max(I,gw*1.5-step(.80,N(tq*.071+.4).y+.12-tone)*1.2);float sd=fall(vW);float gi=-grout(tq,.022)*2.;gi=mix(gi,9.,smoothstep(.0,.9,uFl));if(sd>-1.)I=sd<0.?max(I,sd):min(sd*3.,gi);`;
  const tiles = (q, ao, o = {}) => ink({ hat: 'pos', axis: [1, .35, 0], hs: 14, S: 6, rim: 0, out: .8, u: U, fh: FH, fs: tileFS(q, ao, o.x), fe: tileFE + (o.y || ''), ...o });
  const e1 = (d, w = .30) => `exp(-max(${d},0.)/${w.toFixed(2)})`, wallAO = side => `.50*max(${e1('vW.y', .24)}*.9,max(${side},${e1(`${H.toFixed(2)}-vW.y`, .36)}))-.05`;
  const sideAO = `max(${e1(`vW.z-(${DZ.toFixed(2)})`)},${e1(`${BZ.toFixed(2)}-vW.z`)}*uRev)`, endAO = e1(`${X.toFixed(2)}-abs(vW.x)`), plane = (w, h, m, x, y, z, rx, ry, par = cell) => { const a = mesh(new T.PlaneGeometry(w, h), m, x, y, z, par); a.rotation.set(rx, ry, 0); return a; };
  const FZ = BZ + 4.6, L = FZ - DZ, ZC = (FZ + DZ) / 2, wm = tiles('vec2(vW.z,vW.y)', wallAO(sideAO), { axis: [1, .35, 0] }), em = tiles('vW.xy', wallAO(endAO)), side = [plane(L, H, wm, -X, H / 2, ZC, 0, Math.PI / 2), plane(L, H, wm, X, H / 2, ZC, 0, -Math.PI / 2)], back = plane(X * 2, H, em, 0, H / 2, BZ, 0, Math.PI);
  // under the door: a line of shadow, and in it the two feet that make it
  const floor = plane(X * 2, L, tiles('vW.xz', `.46*max(${endAO},${sideAO})-.05`, { hs: 11, y: `{float dz=vW.z-(${DZ.toFixed(2)}),sx=(vW.x-(${DX.toFixed(2)}))/(1.+dz*.22);vec2 fx=abs(vec2(sx)-uFoot.xy)-.068;float ft=min(-min(fx.x,fx.y),uFoot.z-dz),ln=min(.035+.02*uFoot.w-dz,${(DW - .02).toFixed(2)}-abs(sx)),s=max(min(ft,.47-abs(sx)),ln);s=uFoot.w<.01?-99.:s/max(fwidth(s),1e-4);if(s>-1.)I=s<0.?max(I,s):min(s*2.,-grout(tq,.022)*2.);}` }), 0, 0, ZC, -Math.PI / 2, 0);
  const wx = X + DX - DW, wx2 = X - DX - DW; plane(wx, H, em, -X + wx / 2, H / 2, DZ, 0, 0); plane(wx2, H, em, X - wx2 / 2, H / 2, DZ, 0, 0); plane(DW * 2, H - DH, em, DX, (H + DH) / 2, DZ, 0, 0);
  const lampFS = `vec2 lq=abs(vec2(vW.x,mod(vW.z+1.5,3.)-1.5))-vec2(.34,.95);float lb=max(lq.x,lq.y),lp=max(fwidth(vW.x),fwidth(vW.z))*1.2;`;
  const ceil = plane(X * 2, L, ink({ hat: 'pos', axis: [1, 0, 0], hs: 10, S: 7, rim: 0, u: U, fh: FH, fs: lampFS + `tone=lb<0.?-1.:.52-.45*exp(-lb/.55);`, fe: `I=max(I,(lp*1.6-abs(lb))/lp*1.4);if(lb<0.){float cx=.5-abs(fract(vW.z/.32)-.5),fw=max(fwidth(vW.z/.32),1e-4);I=max(I,1.1-cx/fw);}float sd=fall(vW);if(sd>0.)I=min(sd*3.,9.);` }), 0, H, ZC, Math.PI / 2, 0);
  /* steel: the door, its frame, the bench, the screen */
  const steel = (o = {}) => ink({ hat: 'pos', axis: [1, .02, 0], hs: 15, S: 6, rim: 0, tone: [0, .7], u: U, fh: FH, fe: 'float sd=fall(vW);if(sd>-1.)I=max(I,sd);', ...o }), box = (w, h, d, x, y, z, m, par = cell) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z, par);
  const frame = flat(1, true, { out: 1 }); box(.10, DH + .10, .20, DX - DW - .05, (DH + .10) / 2, DZ + .0, frame); box(.10, DH + .10, .20, DX + DW + .05, (DH + .10) / 2, DZ, frame); box(DW * 2 + .20, .10, .20, DX, DH + .05, DZ, frame);
  // a plain leaf, riveted along its edges, with a shut hatch and no handle on this side
  const leafFS = 'tone=1.3;', leafFE = 'vec2 d=vO.xy;float px=max(fwidth(d.x)+fwidth(d.y),1e-4)*.7,w=-9.;if(abs(n.z)>.5){float b=max(abs(d.x)-.435,abs(d.y)-1.045);w=1.1-abs(b)/px;vec2 h=abs(d-vec2(0.,.46))-vec2(.17,.10);float hb=max(h.x,h.y);w=max(w,1.3-abs(hb)/px);if(hb<-.02)w=max(w,pen(vec2(d.y*16.,d.x),.30,6.,0.));vec2 rv=vec2(abs(d.x)-.462,mod(d.y+.075,.15)-.075);w=max(w,(.0085-length(rv))/px*1.4);if(b<0.&&hb>.0)w=max(w,pen(vec2(vO.x*9.,vO.y*.5),.20*smoothstep(-.9,.9,d.y)+.10*N(d*.3).x,6.,0.));}I=min(9.,-w*1.6);';
  const hinge = group(cell, DX - DW + .01, 0, DZ + .06), leaf = box(DW * 2 - .02, DH - .055, .06, DW - .01, DH / 2 + .017, 0, steel({ fs: leafFS, fe: leafFE }), hinge);
  const slab = steel({ fs: 'tone=n.y>.5?.10+(1.-sh)*.8:1.3;' }); box(2.0, .055, .44, .12, .425, 1.86, slab); for (const x of [-.62, .86]) box(.10, .40, .34, x, .20, 1.86, slab);
  const SX = 1.02, SY = 2.02; box(1.62, 1.06, .09, SX, SY, DZ + .045, frame); const scr = plane(1.42, .86, ink({ hat: 'pos', axis: [0, 1, 0], hs: 1, line: 0, rim: 0, solid: 9, out: 1, u: { ...U, uRoll: { value: 0 } }, fh: 'uniform float uRoll;' + FH, fs: 'vec2 d=vUv-.5;float y=d.y*46.,py=max(fwidth(y),1e-4),v=dot(d,d)*4.;float roll=exp(-pow((fract(d.y*.8+uRoll)-.5)*9.,2.));float w=.02+.75*v*v+.20*roll;I=max(I,(w*.5-abs(fract(y)-.5))/py*2.);' }), SX, SY, DZ + .095, 0, 0);
  // light beyond the door: a passage so bright that there is little to draw
  const beyond = group(cell), bm = q => ink({ line: 0, rim: 0, solid: 9, out: .6, u: U, fh: FH, fs: `vec2 tq=${q}/${TILE};float gg=grout(tq,.018);I=max(I,gg-.2);if(n.y>.5){float s=max(shade0(vW),(.17-length((vW.xz-uVis.xy)*vec2(.62,1.)))/max(fwidth(vW.z),1e-4));if(s>-1.)I=max(I,min(s*2.,-gg*2.));}` }); plane(5, 3, bm('vW.xy'), DX, 1.5, DZ - 2.6, 0, 0, beyond); plane(5, 2.6, bm('vW.xz'), DX, 0, DZ - 1.3, -Math.PI / 2, 0, beyond);

  /* the prisoner, twice: bent over on the bench, and against the door. Nobody in particular */
  const manFE = 'float sd=fall(vW);if(sd>-1.)I=sd<0.?max(I,sd):min(sd*3.,-pen(H,clamp(.46-tone,0.,.24),uS*1.35,0.)*1.3);', man = o => ink({ hat: 'attr', hs: 38, bow: .2, u: U, fh: FH, fe: manFE, ...o });
  const MM = { skin: man({ tone: [-.05, .5] }), hair: man({ add: .30, tone: [-.05, .6], dash: .8, S: 4.5 }), shirt: man({ tone: [-.12, .58] }), legs: man({ add: .50, tone: [-.05, .85], S: 5 }), boots: man({ add: .85 }) };
  const sit = fig('c4sit', MM), brace = fig('c4brace', MM), upper = group(sit, 0, .5, 0); cell.add(sit); hinge.add(brace); for (const k of ['skin', 'hair', 'shirt']) { upper.add(sit.parts[k]); sit.parts[k].position.y = -.5; } sit.position.set(.12, 0, 1.84); sit.rotation.y = Math.PI;
  /* the visitor */
  const stepping = flat(1, true, { out: 1, u: U, vh: 'uniform float uStep;', vs: 'float sg=sign(p.x),k=smoothstep(1.05,.12,p.y);p.z+=sin(uStep)*sg*.26*k;p.y+=max(0.,cos(uStep)*sg)*.05*k*step(.01,abs(sin(uStep)));' }); tall.parts.legs.material = tall.parts.boots.material = stepping; cell.add(tall);
  /* chips knocked out of the wall round the door */
  const NC = small ? 26 : 44, chips = new Marks(NC, ink({ hat: 'pos', hs: 60, tone: [-.1, .5], out: 1 }), cell, new T.BoxGeometry(1, .7, .22)), C = Array.from({ length: NC }, () => ({ d: r() * 1.7, x: r(), y: r(), z: .25 + r() * .9, s: (r() - .5) * 16, w: r() - .5, k: .014 + .030 * r() * r() })), P3 = V(), E3 = new T.Euler();

  /* the last room: a passage, lamps coming on one after another, one door with a number */
  const HX = 1.25, HH = 2.7, HL = 25, NL = 8, uOn = { value: new Float32Array(NL) }, uRed = { value: 0 };
  const HF = FH + `uniform float uOn[${NL}],uRed;float glow(vec3 w){float s=0.;for(int i=0;i<${NL};i++){float dz=w.z+1.+3.*float(i);s+=uOn[i]*exp(-dz*dz/(.42+.62*(${HH.toFixed(2)}-w.y)));}return s;}
float redl(vec3 w){vec2 d=vec2(max(abs(w.x)-.46,0.),w.z+${HL.toFixed(2)});return uRed*exp(-length(d*vec2(2.3,.95))/1.25);}`;
  const hallM = (q, y = '') => ink({ hat: 'pos', axis: [.2, 1, 0], hs: 10, S: 6, rim: 0, out: .8, u: { ...U, uOn, uRed }, fh: HF, fs: `vec2 tq=${q}/${TILE};float gl=glow(vW),rd=redl(vW);float th=hash2(floor(tq)+9.);tone=1.12-gl*1.12+step(.95,th)*.12;solid=.86;`, fe: `float gw=grout(tq,.026);if(tone<.62)I=max(I,gw*1.4);else I=min(I,mix(-grout(tq,.020)*2.,9.,step(1.12-.12*uRed,tone-rd*.5)));${y}` });
  const hp = (w, h, m, x, y, z, rx, ry) => plane(w, h, m, x, y, z, rx, ry, hall), hw = hallM('vec2(vW.z,vW.y)'); hp(HL + 2, HH, hw, -HX, HH / 2, -HL / 2 + 1, 0, Math.PI / 2); hp(HL + 2, HH, hw, HX, HH / 2, -HL / 2 + 1, 0, -Math.PI / 2); hp(HX * 2, HH, hallM('vW.xy'), 0, HH / 2, -HL, 0, 0);
  hp(HX * 2, HL + 2, hallM('vW.xz', `if(rd>.10&&tone>.5){float a=pen(vec2(vW.z*7.,vW.x*.4),rd*1.25,6.,0.);col=3.;I=-a*1.4;if(rd>.74)I=min(I,-(rd-.74)*60.);float g9=grout(tq,.020);if(g9>0.)I=max(I,g9*4.);}`), 0, 0, -HL / 2 + 1, -Math.PI / 2, 0);
  hp(HX * 2, HL + 2, ink({ hat: 'pos', axis: [0, 1, 0], hs: 8, S: 7, rim: 0, u: { ...U, uOn, uRed }, fh: HF, fs: `float gl=glow(vW-vec3(0.,.5,0.));tone=1.15-gl*.70;solid=.9;float zi=(-vW.z-1.)/3.+.5,k=floor(zi);vec2 lq=abs(vec2(vW.x,(fract(zi)-.5)*3.))-vec2(.16,.62);float lb=max(lq.x,lq.y),on=(k<0.||k>${NL - 1}.)?0.:uOn[int(clamp(k,0.,${NL - 1}.))];if(lb<0.){tone=on>.4?-2.:1.5;}`, fe: 'if(lb<0.&&on>.4)I=-9.;' }), 0, HH, -HL / 2 + 1, Math.PI / 2, 0);
  const ND = 8, dg = new T.InstancedMesh(new T.BoxGeometry(.10, 2.16, 1.08), ink({ hat: 'pos', axis: [0, .02, 1], hs: 15, S: 5, rim: 0, u: { ...U, uOn, uRed }, fh: HF, fs: 'float gl=glow(vW);tone=abs(n.x)>.5?1.3:1.5-gl*.9;solid=.88;', fe: 'if(abs(n.x)>.5){vec2 d=vec2(vO.z,vO.y);float px=max(fwidth(d.x)*.8+fwidth(d.y)*.5,1e-4),b=max(abs(d.x)-.44,abs(d.y)-1.0),w=1.1-abs(b)/px;vec2 h=abs(d-vec2(0.,.42))-vec2(.16,.10);float hb=max(h.x,h.y);if(px<.016)w=max(w,1.2-abs(hb)/px);if(b<0.&&hb>0.)w=max(w,pen(vec2(vO.z*9.,vO.y*.5),.42*gl,6.,0.));w=mix(-9.,w,step(.10,gl));I=min(9.,-w*1.6);}' }), ND * 2), O = new T.Object3D(); dg.frustumCulled = false; for (let i = 0; i < ND * 2; i++) { O.position.set((i % 2 ? 1 : -1) * (HX - .02), 1.08, -2.5 - 3 * (i >> 1)); O.updateMatrix(); dg.setMatrixAt(i, O.matrix); } hall.add(dg);
  // the number: three strokes and a ring, no typeface
  const NUM = `float bxx(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}float one(vec2 p){return min(bxx(p,vec2(.036,.19)),bxx(p-vec2(-.052,.142),vec2(.030,.028)));}float num(vec2 p){float o=abs(bxx(p,vec2(.045,.115))-.045)-.036;return min(o,min(one(p+vec2(.27,0.)),one(p-vec2(.27,0.))));}`;
  const last = box(1.16, 2.24, .12, 0, 1.17, -HL + .02, ink({ hat: 'pos', axis: [1, 0, 0], hs: 14, S: 6, rim: 0, u: { ...U, uOn, uRed }, fh: HF + NUM, fs: 'tone=1.3;', fe: 'if(n.z>.5){vec2 d=vO.xy;float px=max(fwidth(d.x),1e-5),b=max(abs(d.x)-.47,abs(d.y)-1.04);I=9.;float nm=num((d-vec2(0.,.44))/1.25)*1.25;I=min(I,nm/px*2.);I=min(I,abs(b)/px*1.6-1.5);}' }), hall);
  const slit = box(1.0, .05, .03, 0, .025, -HL + .09, flat(3), hall);

  /* the small panel: the boots themselves, on their way */
  const isc = new T.Scene(), icam = camera(.02, 30), iu = { ...U, uOff: { value: 0 } }, im = (q, x) => ink({ hat: 'pos', axis: [1, .3, 0], hs: 16, S: 6, rim: 0, out: .8, u: iu, fh: FH + 'uniform float uOff;', fs: `vec2 tq=${q}/${TILE};tone=${x};`, fe: 'I=max(I,grout(tq,.030)*1.5);' }); { const a = mesh(new T.PlaneGeometry(9, 4), im('(vW.xz+vec2(uOff,0.))', '(1.-sh)*1.2'), 0, 0, 0, isc); a.rotation.x = -Math.PI / 2; mesh(new T.PlaneGeometry(9, 3), im('(vW.xy+vec2(uOff,0.))', '.5*exp(-vW.y/.35)'), 0, 1.5, -.75, isc); }
  const lm = o => ink({ hat: 'attr', hs: 46, bow: .2, S: 5.5, ...o }), LM = { cloth: lm({ add: .42, tone: [0, .9] }), shoe: lm({ add: .62, tone: [.1, 1.05] }), sole: flat(1, true, { out: 1 }) }, legs = [0, 1].map(i => { const g = group(isc), s = fig('c4shoe', LM), l = fig('c4leg', LM); g.add(s, l); g.rotation.y = Math.PI / 2; return { g, s, l, z: i ? -.10 : .10 }; });
  const walk = (t, k) => { const T1 = 1.02, ST = .62, LEN = .80; iu.uOff.value = (t / T1 * LEN / ST) % (TILE * 5) * 1; legs.forEach((q, i) => { const f = (t / T1 + i * .5) % 1, on = f < ST; let x, y = .10, a; if (on) { const s = f / ST; x = mix(LEN / 2, -LEN / 2, s); a = s < .12 ? mix(.34, 0, s / .12) : -.85 * ss(.70, 1, s); } else { const s = (f - ST) / (1 - ST), e = s * s * (3 - 2 * s); x = mix(-LEN / 2, LEN / 2, e); a = mix(-.85, .34, ss(0, .8, s)); y += .085 * Math.sin(Math.PI * s); }
    // the shoe rolls over its toe when it leaves and over its heel when it lands
    if (a < 0) { const d = .19; y += Math.sin(-a) * d - .10 * (1 - Math.cos(a)); x += d * (1 - Math.cos(a)); } else y += Math.sin(a) * .05; const hx = .02, hy = .99, dx = hx - x, dy = hy - y, D = Math.min(.918, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, .46 * .46 - D * D / 4)), kx = x + dx / 2 + dy / Math.hypot(dx, dy) * h, ky = y + dy / 2 - dx / Math.hypot(dx, dy) * h;
    q.g.position.set(x, y, q.z); q.s.rotation.x = -a; q.l.rotation.x = Math.atan2(kx - x, ky - y); }); };

  const keys = [
    { p: 0, pos: [-1.0, 3.14, 7.1], at: [-.04, .62, -.6], fov: 38, n: .62 },
    { p: .15, pos: [-.94, 3.05, 6.75], at: [-.04, .62, -.6], fov: 38, n: .62 },
    { p: .205, pos: [-.62, 1.42, 3.25], at: [-.42, .92, -.6], fov: 38, n: .62 }, // past his shoulder
    { p: .25, pos: [DX + .82, .66, DZ + 2.30], at: [DX + .22, .16, DZ + .10], fov: 35, n: .74 },
    { p: .36, pos: [DX + .70, .60, DZ + 2.08], at: [DX + .20, .16, DZ + .10], fov: 35, n: .74 },
    { p: .415, cut: 1, pos: [DX + 2.42, 1.32, DZ + 2.45], at: [DX + .16, .92, DZ + .50], fov: 44, n: .80 },
    { p: .70, pos: [DX + 2.15, 1.22, DZ + 2.25], at: [DX + .24, .94, DZ + .46], fov: 44, n: .80 },
    { p: .72, cut: 1, pos: [-1.75, 2.35, 5.3], at: [-.18, .84, -.6], fov: 34, n: .66 },
    { p: .80, pos: [-1.65, 2.20, 5.0], at: [-.18, .84, -.6], fov: 34, n: .66 },
    { p: .802, cut: 1, pos: [.05, 1.50, DZ + .20], at: [.12, 1.30, BZ], fov: 43, n: .78 },
    { p: .92, pos: [.08, 1.42, DZ + .55], at: [.12, 1.30, BZ], fov: 43, n: .78 },
    { p: .922, cut: 1, pos: [0, 1.34, -8.6], at: [0, 1.16, -HL], fov: 37, n: .60 },
    { p: 1, pos: [0, 1.28, -13.2], at: [0, 1.10, -HL], fov: 37, n: .60 }];
  // on a tall screen the same shots stand further back and turn toward the figure
  const tallKeys = keys.map((k, i) => ({ ...k, ...[{ pos: [-.95, 3.12, 7.9], at: [.08, .36, -.6], n: .60 }, { pos: [-.90, 3.08, 7.5], at: [.08, .36, -.6], n: .60 }, { pos: [-.52, 1.50, 3.75], at: [-.10, .90, -.6], n: .62 }, { pos: [DX + .50, .70, DZ + 2.4], at: [DX + .03, .20, DZ + .10], n: .62 }, { pos: [DX + .42, .64, DZ + 2.2], at: [DX + .02, .20, DZ + .10], n: .62 }, { pos: [DX + 2.35, 1.36, DZ + 2.9], at: [DX + .0, .95, DZ + .55], n: .84 }, { pos: [DX + 2.2, 1.30, DZ + 2.75], at: [DX + .04, .96, DZ + .52], n: .84 }, { pos: [-1.45, 2.62, 6.2], at: [-.13, .66, 0], n: .80 }, { pos: [-1.40, 2.48, 5.9], at: [-.13, .66, 0], n: .80 }, { n: .72 }, { n: .72 }, { n: .54 }, { n: .54 }][i] }));
  const base = pal('#faf9f5', '#111112', '#d8d6cf', '#a3271f'), sh = { c: V(0, .6, .2), r: 3.6, b: .010, skip: [] }, look = { pal: base, L: V(.16, 1, .22), amb: .10, w: 1.8, scr: 0, sh };
  const ilook = { pal: base, L: V(.25, 1, .35), amb: .1, w: 2, scr: 1, sh: { c: V(0, .3, 0), r: 1.3, b: .012 } };
  const me = {
    scene, cam, look, keys, stills: [[0, .06], [.18, .34], [.42, .56], [.665, .7435], [.765, .7936], [.88, 1]], insets: [{ p: [.245, .385], box: [.63, .50, .33, .42], boxP: [.42, .66, .53, .24], cam: icam, scene: isc, look: ilook }],
    hold: { p: [.46, .92], auto: [.53, .655], end: [.66, .89], time: 9, calm: 2, cuts: [[.02, .30], [.40, .62], [.86, 1]], label: 'Hold the door shut', rate: .30, at: [.80, .72], atP: [.74, .84] },
    step(dt, S) {
      const { p, t, h, calm } = S, q = calm ? 0 : 1; let b = S.b; if (calm) b = b < .02 ? 0 : b < .34 ? .30 : b < .74 ? .62 : 1;
      let c = b > 0 ? mix(Math.min(p, .70), .70, ss(0, .05, b)) + .30 * b : Math.min(p, .70); if (calm) { let k = 0; for (const e of keys) if (e.p <= c + .001) k = e.p; c = k === .72 ? .80 : k === .802 ? .92 : k === .922 ? 1 : k; }
      const end = c >= .921, rev = c >= .801 && !end, came = c >= .719; shoot(cam, S.aspect < 1 ? tallKeys : keys, c, S.aspect, end ? .004 : .010, S.mx, S.my);
      cell.visible = !end; hall.visible = end; look.sh = end ? null : sh; look.scr = end ? 0 : 1; if (end) { step2(b, t, q); return; }
      /* outside: somebody walks up and stops. After the door gives way, two steps forward */
      const near = clamp((p - .205) / .125) * 6, k0 = Math.floor(near), kf = ss(.15, .85, near - k0), idx = j => k0 % 2 === j ? k0 - 1 + 2 * kf : k0, f1 = .15 + (idx(0) - 6) * .30, f2 = .15 + (idx(1) - 6) * .30, arr = ss(1.5, 6, near), shift = Math.sin(t * .9) * .008 * q;
      U.uFoot.value.set(f1 + shift, f2 + shift, .10 + 1.45 * arr + .02 * Math.sin(t * .9) * q, came ? 0 : clamp((p - .205) * 40));
      const st = came ? clamp((b - .075) / .235) : 0, vz = came ? mix(DZ - 1.25, DZ - .10, st < .5 ? ss(0, .5, st) * .5 : .5 + ss(.5, 1, st) * .5) : DZ - .30; U.uStep.value = came ? (st < 1 ? st * 6.2832 : 0) : 0; tall.position.set(came ? DX : DX + (f1 + f2) / 2, 0, vz); const vs = 1.06; tall.scale.setScalar(vs);
      /* the door */
      const press = ss(.41, .50, p), knock = Math.pow(Math.max(0, Math.sin(t * 2.1)), 14) + .55 * Math.pow(Math.max(0, Math.sin(t * 3.4 + 1)), 16); me.k = (me.k ?? 0) + ((S.on ? 1 : 0) - (me.k ?? 0)) * (dt > 0 ? 1 - Math.exp(-dt * 7) : 1);
      let a = .012 + press * .10 + knock * .07 * press * q * (1 + h) - me.k * .12 * (1 - h) + h * .30 + Math.sin(t * 31) * .005 * Math.max(h, me.k * .6) * q; a = Math.max(.012, a); if (b > 0) a = mix(a, 1.72, 1 - Math.pow(1 - ss(0, .07, b), 2)); hinge.rotation.y = -a; const ca = Math.cos(a), sa = Math.sin(a), hx = hinge.position.x, hz = hinge.position.z; U.uDoor.value.set(hx, hz, hx + ca, hz + sa);
      brace.visible = p >= .415 && !came; sit.visible = !brace.visible; back.visible = rev; U.uRev.value = rev ? 1 : 0; brace.position.set(.60, 0, .465 - .010 * knock * press); brace.rotation.y = Math.PI; brace.rotation.x = -.012 * knock * q;
      upper.rotation.x = q * .010 * Math.sin(t * 1.25) + (came ? .02 : 0); scr.material.uniforms.uRoll.value = t * .11 % 1.25;
      /* the lamp behind the visitor sinks as they come forward, so the shadow runs down the floor, over the figure and up the wall */
      const run = came ? ss(.09, .335, b) : 0, up = ss(.345, .60, b), all = ss(.655, .735, b), d = mix(2.0, .34, all); let ly = came ? mix(6.2, 2.90, Math.pow(run, .55)) : 1.35; if (up > 0) ly = mix(2.90, 1.58, up); ly = mix(ly, 1.1, all);
      U.uLt.value.set(DX - (came ? .35 * d / 2.0 : .0), ly * vs, vz - (came ? d : 1.6)); U.uVis.value.set(tall.position.x, vz, vs, p >= .415 || came ? 1 : 0); U.uFl.value = all;
      /* chips */
      const cb = came ? 0 : press * (.25 + .75 * h) * q; C.forEach((e, i) => { const T0 = ((t * (.55 + .4 * h) + e.d) % 1.7) / 1.7, on = i / NC < cb, y0 = .2 + e.y * 2.1, fall = 4.9 * Math.pow(T0 * 1.5, 2), y = Math.max(.012, y0 - fall), k = y > .013 ? 1 : 0, tl = Math.min(T0 * 1.5, Math.sqrt((y0 - .012) / 4.9)); P3.set(DX + DW + .06 + (e.x - .2) * .5 * tl, y, DZ + .12 + e.z * tl); E3.set(k ? e.s * tl : Math.PI / 2, e.w * 5, k ? e.s * .7 * tl : e.s); chips.solid(i, P3, E3, on ? e.k * ss(0, .04, T0) * (1 - ss(.93, 1, T0)) + 1e-5 : 1e-5); }); chips.done();
      walk(t * q + (calm ? .3 : 0)); icam.position.set(.62, .24, 1.55); icam.lookAt(.02, .175, 0); icam.fov = 25; icam.updateProjectionMatrix();
    }
  };
  /* the lamps come on from here to there and stop short of the door */
  function step2(b, t, q) { const u = clamp((b - .74) / .26); uRed.value = ss(0, .10, u) * (1 - .05 * q * Math.sin(t * 1.3)); for (let i = 0; i < NL; i++) { const T0 = .16 + i * .078, k = u > T0 ? 1 : 0, fl = u < T0 + .03 && u > T0 + .012 ? .2 : 1; uOn.value[i] = i >= 7 ? 0 : k * fl; } }
  return me;
}
