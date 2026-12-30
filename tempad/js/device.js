// The TemPad: a long walnut and brass slab with a well at one end and a lid that is mostly screen. All of it is built here.
import * as T from './three.min.js';
import { Spring, merge, NOISE } from './core.js';
import { walnut, metal, legend, word, longlat, plateArt } from './tex.js';

const X0 = -1.66, X1 = 1.66, Z = .79, XS = -.92, RW = .5, BITE = .54, LOW = .158, HIGH = .264, HINGE = .163, OPEN = 1.84;
export const TUBE = { w: 2.27, h: 1.34, px: 400, py: 236, x: .345 }; // screen size on the lid, and its pixels
const ALIAS = { del: 'left', bc: 'right', next: 'plate' }, { PI } = Math, V = (x, y) => new T.Vector2(x, y);
export const glassAt = (a, b) => .018 - .008 * (1 - a * a * .62) * (1 - b * b * .62); // how far the picture sits inside the lid: all but flat
export const code = n => n.replace('*', '');

/* ---------- outlines, seen from above. y here is towards the hinge ---------- */
function outline(pts) { // [x, y, radius] corners, joined and softened
  const s = new T.Shape(), n = pts.length; pts.forEach(([x, y, r = 0], i) => { const [a, b] = pts[(i + n - 1) % n], [c, d] = pts[(i + 1) % n], la = Math.hypot(a - x, b - y), lc = Math.hypot(c - x, d - y), k = Math.min(r, la * .5, lc * .5), p = V(x + (a - x) / la * k, y + (b - y) / la * k), q = V(x + (c - x) / lc * k, y + (d - y) / lc * k); i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y); if (k) s.quadraticCurveTo(x, y, q.x, q.y); }); s.closePath(); return s;
}
const box = (x0, y0, x1, y1, r) => outline([[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]]);
const arcPts = (r, a0, a1, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [XS + Math.cos(a) * r, Math.sin(a) * r]; });
const rightPart = (i, r = .03) => { const R = BITE + i, a = Math.acos(i / R); return outline([[XS + i, Z - i, r], [XS + i, Math.sin(a) * R], ...arcPts(R, a, -a).slice(1, -1), [XS + i, -Math.sin(a) * R], [XS + i, -Z + i, r], [X1 - i, -Z + i, .05], [X1 - i, Z - i, .05]]); };
const leftPart = (i, r = .02) => { const R = BITE + i, a = Math.acos(i / R); return outline([[XS - i, -Z + i, r], [XS - i, -Math.sin(a) * R], ...arcPts(R, -PI + a, -PI - a).slice(1, -1), [XS - i, Math.sin(a) * R], [XS - i, Z - i, r], [X0 + i, Z - i, .06], [X0 + i, -Z + i, .06]]); };
const wedge = (i, side) => { const R = .665 + i, y0 = -.36 - i, y1 = -.70 + i, xe = -.12 - i, xt = -.785 + i * 2.4, a0 = -Math.asin(-y0 / R), a1 = -Math.acos((xt - XS) / R), p = [...arcPts(R, a1, a0, 18), [xe, y0, .02], [xe, y1, .02], [xt, y1, .012]]; return outline(side > 0 ? p : p.map(([x, y, r]) => [x, -y, r]).reverse()); };
const holed = (s, ...h) => { for (const k of h) s.holes.push(k); return s; };

/* ---------- solids ---------- */
function boxuv(g, sx, sy) { // lay the texture flat on whichever way a face points
  const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, U = q.attributes.uv, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < P.count; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); b.sub(a); c.sub(a); b.cross(c); const X = Math.abs(b.x), Y = Math.abs(b.y), Zz = Math.abs(b.z); for (let j = i; j < i + 3; j++) { const x = P.getX(j), y = P.getY(j), z = P.getZ(j); if (Y >= X && Y >= Zz) U.setXY(j, x * sx + .5, .5 - z * sy); else if (Zz >= X) U.setXY(j, x * sx + .5, y * sy + .3); else U.setXY(j, z * sx + .5, y * sy + .3); } } return q;
}
function slab(shape, y0, y1, bevel = .008, uv = [.8, .8], curve = 24) { const g = new T.ExtrudeGeometry(shape, { depth: y1 - y0 - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: curve }); g.rotateX(-PI / 2); g.translate(0, y0 + bevel, 0); return boxuv(g, ...uv); }
// A moulded cap: straight sides with a little draft, a rounded shoulder and a dished (or, below zero, domed) top
function cap(w, d, h, r, dish = .008, round = .013) {
  const N = 12, ring = []; const edge = i => { const a = w / 2 - i, b = d / 2 - i, k = Math.max(.001, Math.min(r - i * .6, a, b)), o = []; for (const [cx, cy, s] of [[a - k, b - k, 0], [-a + k, b - k, 1], [-a + k, -b + k, 2], [a - k, -b + k, 3]]) for (let j = 0; j <= N; j++) { const t = (s + j / N) * PI / 2; o.push([cx + Math.cos(t) * k, cy + Math.sin(t) * k]); } return o; };
  ring.push([edge(0), 0], [edge(.004), h - round]); for (let j = 1; j <= 5; j++) { const t = j / 5 * PI / 2; ring.push([edge(.004 + round * (1 - Math.cos(t))), h - round + round * Math.sin(t)]); } const top = edge(.004 + round); for (let j = 1; j <= 7; j++) { const t = j / 7, k = t * t * (3 - 2 * t); ring.push([top.map(([x, y]) => [x * (1 - t), y * (1 - t)]), h - dish * k]); }
  const M = top.length, pos = [], uv = [], idx = []; for (const [pts, y] of ring) for (let i = 0; i <= M; i++) { const [x, z] = pts[i % M]; pos.push(x, y, z); uv.push(x / w + .5, .5 - z / d); } for (let j = 0; j < ring.length - 1; j++) for (let i = 0; i < M; i++) { const a = j * (M + 1) + i, b = a + 1, c = a + M + 1, e = c + 1; idx.push(a, c, b); if (j < ring.length - 2) idx.push(b, c, e); } // the last ring is a single point
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal; for (let j = 0; j < ring.length; j++) { const a = j * (M + 1), b = a + M; for (const k of ['X', 'Y', 'Z']) { const m = n['get' + k](a) + n['get' + k](b); n['set' + k](a, m); n['set' + k](b, m); } } const last = (ring.length - 1) * (M + 1); for (let i = 0; i <= M; i++) n.setXYZ(last + i, 0, 1, 0); const nx = dish * 7 / (w * w), nz = dish * 7 / (d * d); for (let j = 7; j < ring.length; j++) for (let i = 0; i <= M; i++) { const k = j * (M + 1) + i; n.setXYZ(k, -pos[k * 3] * nx, 1, -pos[k * 3 + 2] * nz); } g.normalizeNormals(); return g;
}
const lathe = (pts, a0 = 0, a1 = PI * 2, n = 96) => new T.LatheGeometry(pts.map(p => V(...p)), n, a0, a1);
// Write a little of a material's own shader
let id = 0; function tuned(m, { head = '', color = '', rough = '', emit = '', u = {} }) { const key = 'd' + id++; m.customProgramCacheKey = () => key; m.onBeforeCompile = s => { Object.assign(s.uniforms, u); const pre = `varying vec3 lp,ln;${NOISE}${head}`; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 lp,ln;').replace('#include <begin_vertex>', '#include <begin_vertex>\nlp=position;ln=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + pre).replace('#include <map_fragment>', '#include <map_fragment>\n' + color).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emit); }; return m; }

export class Device {
  constructor(renderer, tubeTexture) {
    const G = this.group = new T.Group(), wood = walnut(renderer), rub = metal(renderer), M = this.mats = {}; this.keys = {}; this.lidTo = 0; this.lid = new Spring(0, 30, 9.4); this.uT = { value: 0 }; this.over = null;
    M.wood = new T.MeshPhysicalMaterial({ map: wood.map, bumpMap: wood.bump, bumpScale: 1.5, roughness: .50, clearcoat: .62, clearcoatRoughness: .27, envMapIntensity: .62 });
    const brass = (o = {}) => tuned(new T.MeshStandardMaterial({ color: '#d8ba78', metalness: 1, roughness: 1, roughnessMap: null, map: rub, envMapIntensity: 1.25 }), { u: o, head: 'uniform float uCard;', emit: 'float fc=smoothstep(.2,.9,-ln.y)+.35*smoothstep(.3,.9,ln.y);totalEmissiveRadiance+=diffuseColor.rgb*uCard*fc*mix(.80,1.12,smoothstep(-.8,.8,lp.z))*(.86+.28*smoothstep(1.5,-1.2,lp.x));', color: 'vec3 rb=sampledDiffuseColor.rgb;vec3 aw=abs(normalize(ln));float ed=smoothstep(.12,.36,1.-max(aw.x,max(aw.y,aw.z)));diffuseColor.rgb=diffuse*mix(vec3(1.),vec3(.50,.42,.33),rb.g*.72*(1.-ed));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.83,.55),ed*.5+smoothstep(.46,.3,rb.b)*.22);', rough: 'roughnessFactor=clamp(rb.r*.60+rb.g*.12-ed*.14,.14,1.);' });
    // a reflection card for the brass: it follows the lid up, so the open frame stays gold in a dark room
    this.card = { value: 0 }; this.cardLow = { value: 0 }; M.brass = brass({ uCard: this.cardLow }); M.lid = brass({ uCard: this.card }); M.steel = tuned(new T.MeshStandardMaterial({ color: '#b9b4aa', metalness: 1, map: rub, envMapIntensity: 1.15 }), { color: 'vec3 rb=sampledDiffuseColor.rgb;diffuseColor.rgb=diffuse;', rough: 'roughnessFactor=.14+rb.r*.34;' });
    M.enamel = tuned(new T.MeshPhysicalMaterial({ color: '#2e4a2b', roughness: .46, clearcoat: .5, clearcoatRoughness: .25, envMapIntensity: .6 }), { color: 'float sp=n2(lp.xz*210.);float ws=fbm(lp.xz*5.);diffuseColor.rgb*=.80+.22*ws+.14*sp;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.028,.015),smoothstep(.72,.9,fbm(lp.xz*9.+4.))*.5);', rough: 'roughnessFactor+=(sp-.5)*.1;' });
    M.black = new T.MeshStandardMaterial({ color: '#0b0908', roughness: .62, metalness: .1, envMapIntensity: .5 });
    const mesh = (geo, mat, parent = G, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
    const W = [1 / 3.6, 1 / 1.8], ring = (r, y0, y1, out, a0, a1) => lathe([[r, y0], [r, y1 - .006], [r + .004, y1], [out - .007, y1], [out, y1 - .007], [out, y1 - .03]], a0, a1, 72);

    /* the base */
    const metalWork = [], NUM = [-.03, .47], ROSE = [.60, 1.53], PZ = .68, hole = i => box(NUM[0] + i, -PZ + i, NUM[1] - i, PZ - i, .018), hole2 = i => box(ROSE[0] + i, -PZ + i, ROSE[1] - i, PZ - i, .018), T_ = .02;
    metalWork.push(slab(holed(box(X0, -Z, X1, Z, .06), new T.Path().absarc(XS, 0, BITE - .01, 0, PI * 2)), .03, .105, .012)); mesh(slab(box(X0 + .035, -Z + .035, X1 - .035, Z - .035, .04), 0, .034, .004), M.black);
    metalWork.push(slab(holed(rightPart(0), rightPart(.046)), .10, LOW, .007), slab(holed(leftPart(0), leftPart(.046)), .10, HIGH, .009));
    mesh(slab(holed(rightPart(.040), hole(.004), hole2(.004), wedge(.004, 1)), .10, LOW - .006, .0025, W), M.wood); mesh(slab(leftPart(.040), .10, HIGH - .007, .0025, W), M.wood);
    metalWork.push(slab(holed(hole(0), hole(T_)), .10, LOW + .002, .005), slab(holed(hole2(0), hole2(T_)), .10, LOW + .002, .005), slab(holed(wedge(0, 1), wedge(.016, 1)), .10, LOW + .002, .004), slab(holed(wedge(0, -1), wedge(.012, -1)), .12, LOW - .002, .003));
    mesh(merge([slab(hole(.01), .09, .118, .002), slab(hole2(.01), .09, .118, .002), slab(wedge(.008, 1), .09, .118, .002)]), M.enamel);
    // the well: a steel cup, cut down where the case steps
    const well = [ring(RW, .04, HIGH + .004, BITE + .006, PI, PI), ring(RW, .04, LOW + .004, BITE + .006, 0, PI)]; for (const g of well) g.translate(XS, 0, 0); mesh(merge(well), M.steel); M.steel.side = T.DoubleSide;
    this.lens = { uGlow: { value: 0 }, uT: this.uT }; const floor = new T.CircleGeometry(RW, 72); floor.rotateX(-PI / 2); mesh(floor, tuned(new T.MeshPhysicalMaterial({ color: '#050403', roughness: .3, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: .8 }), { u: this.lens, head: 'uniform float uGlow,uT;', emit: 'float r=length(lp.xz)*2.;float gv=pow(abs(sin(r*42.)),14.);float wv=.5+.5*sin(r*16.-uT*7.);totalEmissiveRadiance+=vec3(1.,.44,.09)*uGlow*(gv*(.5+2.2*wv)+exp(-r*3.4)*2.6+.10);diffuseColor.rgb+=gv*.02;' }), G, XS, .045, 0).castShadow = false;

    /* keys */
    const cream = (w, d, draw, seed, o) => { const L = legend(w, d, draw, { seed, px: w > .3 ? 1100 : 1300, ...o }); return new T.MeshPhysicalMaterial({ map: L.map, bumpMap: L.bump, bumpScale: 2, roughness: .44, clearcoat: .3, clearcoatRoughness: .3, envMapIntensity: .55, emissive: '#ff9a3c', emissiveIntensity: 0 }); };
    const kg = cap(.186, .108, .047, .044), KY = .117, put = (name, geo, mat, x, z, o = {}) => this.key(name, mesh(geo, mat, G, x, KY, z), o.travel ?? .02, o.y ?? .05);
    for (let n = 1; n <= 9; n++) { const z = -.585 + (9 - n) * .131; put(String(n), kg, cream(.186, .108, word(String(n), .74), n), .11, z); put(n + '*', kg, cream(.186, .108, word(String(n), .74), n + 20), .33, z); }
    put('0', cap(.406, .108, .047, .044), cream(.406, .108, word('0', .74), 31), .22, .594);
    const cx = (ROSE[0] + ROSE[1]) / 2, trim = (w, d, x, z, r = .02) => metalWork.push(slab(holed(box(x - w / 2 - .02, -z - d / 2 - .02, x + w / 2 + .02, -z + d / 2 + .02, r + .008), box(x - w / 2 - .004, -z - d / 2 - .004, x + w / 2 + .004, -z + d / 2 + .004, r)), .11, .146, .004)), sq = cap(.155, .12, .045, .018, .005);
    [['N', cx, -.515], ['W', cx - .322, -.285], ['E', cx + .322, -.285], ['S', cx, -.055]].forEach(([k, x, z], i) => { trim(.155, .12, x, z); put(k, sq, cream(.155, .12, word(k, .94), 40 + i), x, z); });
    trim(.36, .175, cx, -.285); put('plate', cap(.36, .175, .045, .02, .003), cream(.36, .175, longlat, 50), cx, -.285, { travel: .014 }); trim(.74, .37, cx, .36, .05); this.go = cream(.74, .37, plateArt, 51); put('go', cap(.74, .37, .045, .05, .004), this.go, cx, .36, { travel: .016 });
    for (const [k, x] of [['left', -.445], ['right', -.255]]) put(k, cap(.15, .17, .054, .03, .012, .016), cream(.15, .17, (g, w, h) => { g.lineWidth = h * .035; for (let i = -1; i < 2; i++) { g.beginPath(); g.moveTo(-w * .22, i * h * .13); g.lineTo(w * .22, i * h * .13); g.stroke(); } }, x * 100, { cap: '#dcc793', ink: '#8d7444' }), x, .57, { travel: .026 });

    /* hinge and lid. The lid is drawn shut and turns about the back edge */
    const H = this.hinge = new T.Group(); H.position.set(0, HINGE, -Z); G.add(H); const L = this.top = new T.Group(); L.position.set(0, 0, Z); H.add(L);
    const barrel = (w, r = .031) => lathe([[0, -w / 2], [r - .004, -w / 2], [r, -w / 2 + .004], [r, w / 2 - .004], [r - .004, w / 2], [0, w / 2]], 0, PI * 2, 28).rotateZ(PI / 2), lidWork = []; for (const x of [-.62, .37, 1.36]) { metalWork.push(boxuv(barrel(.12).translate(x - .125, HINGE - .004, -Z - .016), .8, .8), boxuv(barrel(.12).translate(x + .125, HINGE - .004, -Z - .016), .8, .8)); mesh(barrel(.124, .0305), M.steel, H, x, -.004, -.016); }
    mesh(merge(metalWork), M.brass);
    const lx0 = XS + .004, tx0 = TUBE.x - TUBE.w / 2 - .02, tx1 = TUBE.x + TUBE.w / 2 + .02, tz = TUBE.h / 2 + .02, notch = .17, mid = (lx0 + X1) / 2, shell = i => outline([[lx0 + i, Z - i, .03], [lx0 + i, -Z + i, .05], [mid - notch - i, -Z + i, .008], [mid - notch - i, -Z + i + .042, .012], [mid + notch + i, -Z + i + .042, .012], [mid + notch + i, -Z + i, .008], [X1 - i, -Z + i, .05], [X1 - i, Z - i, .05]]);
    lidWork.push(slab(holed(shell(0), box(tx0, -tz, tx1, tz, .035)), 0, .101, .009)); lidWork.push(slab(holed(box(1.527, -.5, 1.612, .5, .03), box(1.539, -.488, 1.600, .488, .02)), .09, .1045, .003)); mesh(merge(lidWork), M.lid, L); mesh(slab(box(1.541, -.486, 1.598, .486, .018), .09, .1015, .002, W), M.wood, L);
    mesh(new T.CapsuleGeometry(.021, notch * 1.5, 6, 18).rotateZ(PI / 2), M.steel, L, mid, .05, Z - .024); this.key('lid', L.children[L.children.length - 1], .0, 0);
    mesh(slab(box(tx0 - .005, -tz - .005, tx1 + .005, tz + .005, .035), .04, .054, .003), M.black, L); mesh(slab(holed(box(tx0 - .004, -tz - .004, tx1 + .004, tz + .004, .035), box(tx0 + .018, -tz + .018, tx1 - .018, tz - .018, .022)), .004, .045, .004), M.black, L);
    // the outside of the tube: thick smoked glass
    this.smoke = { uT: this.uT, uLive: { value: 1 } }; mesh(cap(tx1 - tx0 - .006, tz * 2 - .006, .044, .07, -.013, .017), tuned(new T.MeshPhysicalMaterial({ color: '#0a0604', roughness: .055, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.0 }), { u: this.smoke, head: 'uniform float uT,uLive;', emit: 'float sx=lp.x/1.15,sw=mod(uT*.16,1.9)*2.-1.4;float be=exp(-abs(sx-sw)*22.)+exp(-max(sw-sx,0.)*2.6)*step(sx,sw)*.22;float gr=smoothstep(.94,.99,abs(fract(lp.x*9.)-.5)*2.)+smoothstep(.94,.99,abs(fract(lp.z*9.)-.5)*2.);float in_=smoothstep(1.02,.9,abs(sx))*smoothstep(.66,.58,abs(lp.z));float sh=smoothstep(-.7,1.35,lp.x*.62-lp.z*.85);totalEmissiveRadiance+=vec3(1.,.90,.74)*sh*sh*sh*.10;totalEmissiveRadiance+=vec3(1.,.42,.09)*uLive*in_*(be*.11+be*gr*.34+gr*.004);' }), L, TUBE.x, .05, 0);
    // the tube itself
    const seg = 28, cg = new T.PlaneGeometry(TUBE.w, TUBE.h, seg, Math.round(seg * .6)), P = cg.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), a = x / TUBE.w * 2, b = y / TUBE.h * 2; P.setXYZ(i, x, glassAt(a, b), y); } cg.computeVertexNormals();
    this.tube = { uTex: { value: tubeTexture }, uN: { value: V(TUBE.px, TUBE.py) }, uOn: { value: 0 }, uT: this.uT, uInk: { value: new T.Color() }, uHot: { value: new T.Color() }, uWhite: { value: new T.Color() }, uBright: { value: 1 }, uKick: { value: 0 }, uSync: { value: 0 } };
    this.face = mesh(cg, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: this.tube, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: /* glsl */`
      uniform sampler2D uTex;uniform vec2 uN;uniform float uOn,uT,uBright,uKick,uSync;uniform vec3 uInk,uHot,uWhite;varying vec2 u;
      void main(){vec2 p=u*2.-1.;p*=1.+.008*p.yx*p.yx;p*=1.004;float gy=smoothstep(.05,.5,uOn),gx=smoothstep(.0,.22,uOn);gy=gy*gy*(3.-2.*gy);
        vec2 q=p/vec2(mix(.05,1.,gx),mix(.006,1.,gy));q.x+=uKick*.016*sin(p.y*30.+uT*70.);if(uSync>.001){q.x+=uSync*uSync*(.55*(p.y+.2)*sin(uT*9.)+.05*sin(p.y*46.+uT*60.)*step(.35,sin(p.y*7.+uT*11.)));float ry=q.y*.5+.5+uSync*uSync*3.2;q.y=mix(q.y,(fract(ry)*2.-1.)*(1.),step(.02,uSync));q.x=clamp(q.x,-1.2,1.2);}float in_=step(max(abs(q.x),abs(q.y)),1.);vec2 t=q*.5+.5,px=t*uN,w=fwidth(px);
        vec2 b=floor(px-.5)+.5,f=clamp((px-b-.5)*clamp(1./max(w,vec2(.01)),vec2(1.),vec2(5.))+.5,0.,1.);vec3 a=textureLod(uTex,(b+f)/uN,0.).rgb;
        float sc=smoothstep(.8,.35,w.y);a*=1.-sc*.34*(1.-pow(abs(cos((fract(px.y)-.5)*3.1416)),1.4));
        vec3 g=textureLod(uTex,t,1.6).rgb*.05+textureLod(uTex,t,3.3).rgb*.05+textureLod(uTex,t,5.).rgb*.10;vec3 fl=textureLod(uTex,t,2.).rgb;g*=1.-.88*smoothstep(.34,.62,max(fl.r,max(fl.g,fl.b)));
        float roll=1.+.07*smoothstep(.16,.0,abs(fract(p.y*.5+.5+uT*.09)-.5));vec3 v=(a*1.34+g)*in_*roll;float warm=smoothstep(.12,1.,uOn);
        vec3 c=(uInk*v.r+uHot*v.g*1.15+uWhite*v.b*.95)*warm*uBright*1.12;c+=uInk*exp(-abs(p.y)*(40.*gy+6.))*smoothstep(1.,.2,abs(q.x))*(1.-smoothstep(.25,.6,uOn))*step(.001,uOn)*3.;
        c+=uInk*.030*warm*uBright*(1.-dot(p,p)*.35)+vec3(.010,.0075,.006);vec2 d=abs(p)-vec2(.975,.958);float e=length(max(d,0.)*vec2(1.,.6));c*=smoothstep(.034,.016,e);gl_FragColor=vec4(c,1.);}` }), L, TUBE.x, 0, 0); this.face.castShadow = false;
    // studio light on the glass
    const refl = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec3 n,w;varying vec2 u;void main(){u=uv*2.-1.;n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `varying vec3 n,w;varying vec2 u;float pane(vec2 q,vec2 c,vec2 s,float e){vec2 d=abs(q-c)-s;return smoothstep(e,-e,d.x)*smoothstep(e,-e,d.y);}
      void main(){vec3 V=normalize(w-cameraPosition),N=normalize(n);if(dot(N,V)>0.)N=-N;vec3 r=reflect(V,N);float f=.05+.95*pow(1.-max(dot(-V,N),0.),5.);vec2 q=vec2(atan(r.x,abs(r.z)+.001),r.y);q.x+=q.y*.25;float k=pane(q,vec2(-.26,.93),vec2(.20,.055),.02)+pane(q,vec2(.33,.93),vec2(.32,.055),.02)+pane(q,vec2(-.72,.5),vec2(.035,.4),.02);float ed=smoothstep(.09,.0,1.-max(abs(u.x),abs(u.y)));gl_FragColor=vec4((vec3(1.,.90,.74)*k*1.5+vec3(.13,.095,.065)*smoothstep(-.2,1.,r.y)+vec3(.5,.36,.2)*ed*.5)*f*1.3,1.);}` }); mesh(cg.clone().translate(0, -.005, 0), refl, L, TUBE.x, 0, 0).castShadow = false;
    this.inside = new T.PointLight('#ff9a3c', 0, 4.2, 1.8); this.inside.position.set(TUBE.x, -.34, .12); L.add(this.inside);
  }
  key(name, m, travel, hot) { m.userData.key = name; this.keys[name] = { m, home: m.position.clone(), s: new Spring(0, 900, 34), up: new Spring(0, 260, 24), travel, hot: new T.Vector3(0, hot, 0), down: false, spots: 0 }; }
  press(name, on) { const k = this.keys[ALIAS[name] || name]; if (!k || k.down === on) return false; k.down = on; k.s.to = on ? 1 : 0; return true; }
  spot(name, out) { const k = this.keys[ALIAS[name] || name]; return out.copy(k.home).add(k.hot).applyMatrix4(k.m.parent.matrixWorld); }
  get open() { return this.lid.v; }
  step(dt, t) {
    this.uT.value = t; { const v = this.lid.v > .002; if (v !== this.shown) { this.shown = v; for (const [n, k] of Object.entries(this.keys)) if (n !== 'lid') k.m.visible = v; } } this.lid.to = this.lidTo; this.lid.step(dt); this.hinge.rotation.x = -Math.max(0, this.lid.v) * OPEN;
    for (const [n, k] of Object.entries(this.keys)) { k.up.to = this.over === n && !k.down ? 1 : 0; const v = k.s.step(dt), u = k.up.step(dt); k.m.position.y = k.home.y - v * k.travel + u * .007; const e = Math.max(0, u) * .16 + (k.lit || 0); if (n !== 'lid') k.m.material.emissiveIntensity = e; } this.tube.uKick.value *= Math.exp(-dt * 7);
  }
}
