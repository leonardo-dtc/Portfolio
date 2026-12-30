// Side worlds: five windows cut into the page. Each looks into a small living place, and when you come near, part of it climbs out.
import * as T from './three.min.js';
import { Spring, clamp, ease, mix, ss } from './core.js';
import { CUT, HOLES, PL, RED, V, mesh, poly, rnd } from './w-kit.js';
import { tempad } from './w-tempad.js';
import { attic } from './w-attic.js';
import { music } from './w-music.js';
import { splash } from './w-splash.js';
import { four } from './w-four.js';

/* ---------- putting them on the page ---------- */
const MAKE = { tempad, attic, music, splash, four };
export function doors({ renderer, env, small }) {
  renderer.localClippingEnabled = true; const U = { t: { value: 0 } }, list = [];
  const shadowV = 'varying vec2 u;uniform vec2 q;void main(){u=position.xy*q;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy*q,0.,1.);}';
  // how high the line comes in and goes out, as a share of half the window's height. Two windows side by side agree on it
  const Y = { tempad: [.34, -.5], attic: [-.5, .42], music: [-.42, .3], splash: [.5, -.1], four: [-.3, -.62] };
  function ends(el, a, r) { const [y0, y1] = Y[el.dataset.w], n = el.nextElementSibling, b = n?.querySelector('.hole').getBoundingClientRect(); if (b && b.left > r.right && b.top < r.bottom) { const at = b.top + b.height / 2 * (1 - Y[n.dataset.w][0]); return { y0, y1: clamp((r.top + r.height / 2 - at) / (r.height / 2), -.72, .72) }; } return { y0, y1 }; }
  function make(el) {
    const kind = el.dataset.w, r = el.querySelector('.hole').getBoundingClientRect(), a = r.width / r.height, scene = new T.Scene(), root = new T.Group(), inn = new T.Group(), rim = new T.Group(), W = { el, hole: el.querySelector('.hole'), kind, a, scene, root, inn, rim, o: { value: 0 }, near: new Spring(0, 60, 11), grow: 0, pops: [], pop: g => W.pops.push(g), px: 0, py: 0, t: rnd(kind.length) * 9 }; W.U = { t: { value: W.t } };
    scene.add(root, new T.HemisphereLight('#fff', '#7d8496', .7)); const sun = new T.DirectionalLight('#fff', 2.1); sun.position.set(-3, 5, 6); scene.add(sun); root.add(inn, rim);
    const mask = mesh(new T.ShapeGeometry(poly(HOLES[kind](a, .004))), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, stencilWrite: true, stencilRef: 1, stencilZPass: T.ReplaceStencilOp })); mask.renderOrder = -10; root.add(mask);
    Object.assign(W, ends(el, a, r)); MAKE[kind](W, { env, U: W.U, small });
    // the page's own line passes through every one of them
    // a world may lay its own route (W.path) so the line never ends in mid-air behind something
    const [y0, y1] = [W.y0, W.y1], c = new T.CatmullRomCurve3([V(-a - .1, y0, 0), ...(W.path ? W.path(y0, y1) : [V(-a * .8, y0 + .03, -.45), V(-a * .3, (y0 + y1) / 2 + .3, -2.2), V(a * .3, (y0 + y1) / 2 - .05, -2.5), V(a * .8, y1 + .02, -.6)]), V(a + .1, y1, 0)]);
    W.thread = mesh(new T.TubeGeometry(W.route = new T.CatmullRomCurve3(c.getPoints(70).map(p => p.setZ(Math.min(p.z, -.09)))) /* never past the glass, where it would be cut open */, 160, 1, 14), new T.MeshPhysicalMaterial({ color: RED, roughness: .3, clearcoat: 1, clearcoatRoughness: .08, envMap: env, envMapIntensity: .5 })); { const p = W.thread.geometry.attributes.position, n = W.thread.geometry.attributes.normal; W.base = p.array.slice(); W.nor = n.array; } W.tip = mesh(new T.SphereGeometry(1, 20, 14), W.thread.material); inn.add(W.thread, W.tip);
    W.mats = new Set(); inn.traverse(o => { if (o.material) W.mats.add(o.material); }); for (const m of W.mats) { m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = T.EqualStencilFunc; if (!m.isShaderMaterial) m.clippingPlanes = [PL]; }
    W.pops.forEach(g => g.traverse(o => o.layers.enable(1))); scene.traverse(o => { if (o.isLight) o.layers.enable(1); });
    W.sh = mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: T.NotEqualStencilFunc, uniforms: { q: { value: new T.Vector2(a + .8, 1.8) }, b: { value: new T.Vector3(a, 1, kind === 'music' ? .3 : .12) }, k: { value: .2 } }, vertexShader: shadowV, fragmentShader: 'varying vec2 u;uniform vec3 b;uniform float k;void main(){vec2 q=abs(u-vec2(.03,-.12))-b.xy+b.z;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-b.z;gl_FragColor=vec4(.06,.08,.16,k*pow(1.-smoothstep(-.1,.55,d),2.));}' }), 0, 0, -.03); root.add(W.sh); return W;
  }
  const fat = (W, r) => { if (Math.abs((W.fat || 0) - r) < .001) return; W.fat = r; const p = W.thread.geometry.attributes.position, n = W.nor, b = W.base; /* the tube was built one unit thick: pull it in */ for (let i = 0; i < b.length; i++) p.array[i] = b[i] - n[i] * (1 - r); p.needsUpdate = true; };
  // get every world ready while the visitor is still at the top, so none of them stutters in
  let warming = false; const warm = async () => { if (warming) return; warming = true; const tiny = new T.WebGLRenderTarget(8, 8, { stencilBuffer: true }), eye = new T.PerspectiveCamera(22, 1, 1, 40); eye.position.z = 8; await new Promise(r => setTimeout(r, 900)); for (const w of [...list]) { if (w.on) continue; const p = w.root.position.clone(), s = w.root.scale.x; w.root.position.set(0, 0, 0); w.root.scale.setScalar(1); await renderer.compileAsync(w.scene, eye); const was = renderer.getRenderTarget(); if (!w.on) { w.root.position.set(0, 0, 0); w.root.scale.setScalar(1); renderer.setRenderTarget(tiny); renderer.render(w.scene, eye); renderer.setRenderTarget(was); w.root.position.copy(p); w.root.scale.setScalar(s); } await new Promise(r => setTimeout(r, 120)); } tiny.dispose(); };
  const api = { list, U,
    build() { const els = [...document.querySelectorAll('.door')]; for (const el of els) { const r = el.querySelector('.hole').getBoundingClientRect(), old = list.find(w => w.el === el); if (!r.width || old && Math.abs(old.a - r.width / r.height) < .02 && Math.abs(old.y1 - ends(el, old.a, r).y1) < .03) continue; if (old) { old.scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); list.splice(list.indexOf(old), 1); } list.push(make(el)); } warm(); },
    // where the line meets each frame, in page pixels from its centre
    ends(kind) { const w = list.find(w => w.kind === kind); return w ? { a: w.a, y0: w.y0, y1: w.y1 } : null; },
    step(dt, t, S, W, H, X, Y, thick, reach) { api.any = false; for (const w of list) { const r = w.hole.getBoundingClientRect(); w.on = r.bottom > -H * .15 && r.top < H * 1.15 || w.grow > 0; if (!w.on) { w.near.v = w.near.to = w.o.value = 0; continue; } api.any = true;
      const over = !S.away && !S.touch && !api.busy && X > r.left - 10 && X < r.right + 10 && Y > r.top - 10 && Y < r.bottom + 10, name = !S.touch && !S.away && w.el.matches(':hover'), mid = Math.abs(r.top + r.height / 2 - H * .46) / H; w.near.to = over || name || w.grow > 0 || w.el.matches(':focus-visible') || S.touch && mid < .2 ? 1 : 0; if (S.calm) { w.near.u = 0; w.near.v = w.near.to; } w.o.value = clamp(S.calm ? w.near.to : w.near.step(dt), 0, 1.12); w.g = w.grow; if (over) api.hot = true; const go = S.still ? 0 : dt; w.t += go; w.U.t.value = w.t;
      w.px = ease(w.px, over ? (X - r.left) / r.width * 2 - 1 : S.still ? 0 : S.mx * .4, 5, dt); w.py = ease(w.py, over ? 1 - (Y - r.top) / r.height * 2 : S.still ? 0 : S.my * .4, 5, dt);
      const g = w.grow, k = 1 + g * Math.max(W / r.width, H / r.height) * 1.5, s = r.height / 2 * k; w.root.scale.setScalar(s); w.root.position.set(mix(r.left + r.width / 2 - W / 2, 0, ss(0, .7, g)), mix(H / 2 - r.top - r.height / 2, 0, ss(0, .7, g)), 0); w.sh.material.uniforms.k.value = .2 + .1 * w.o.value; w.sh.visible = g < .01;
      fat(w, thick / (r.height / 2)); const L = w.thread.geometry, f = mix(clamp(reach(w)), 1, ss(0, .5, w.grow)), n = Math.floor(160 * f); L.setDrawRange(0, n * 14 * 6); w.thread.visible = f > 0; w.tip.visible = n > 0 && n < 160; if (w.tip.visible) { w.route.getPointAt(n / 160, w.tip.position); w.tip.scale.setScalar(thick / (r.height / 2)); } /* a round end while it is still on its way */ w.step(go, w.t, w.o.value, w.px, w.py); } },
    draw(cam) { if (!api.any) return; const L = [...list].filter(w => w.on).sort((p, q) => p.grow - q.grow); renderer.autoClear = false; const far = cam.far, deep = L.some(w => w.grow > 0); if (deep) { cam.far = far * 8; cam.updateProjectionMatrix(); } for (const w of L) { for (const m of w.mats) m.stencilFunc = T.EqualStencilFunc; PL.constant = 1e6; CUT.value = -1e6; renderer.clear(false, true, true); renderer.render(w.scene, cam); if (w.o.value > .01) { for (const m of w.mats) m.stencilFunc = T.AlwaysStencilFunc; PL.constant = 0; CUT.value = 0; cam.layers.set(1); renderer.render(w.scene, cam); cam.layers.set(0); } } renderer.autoClear = true; PL.constant = 1e6; CUT.value = -1e6; if (deep) { cam.far = far; cam.updateProjectionMatrix(); } },
    // press: the window gives a little. Click: it swallows the screen while the link itself does the leaving, so nothing here can stop it
    press(el, on) { const w = list.find(w => w.el === el); if (w && !api.busy) window.gsap.to(w, { grow: on ? .035 : 0, duration: on ? .18 : .5, ease: 'power2.out', overwrite: true }); },
    enter(el) { const w = list.find(w => w.el === el); if (!w || api.busy) return; api.busy = true; const page = [...document.querySelectorAll('main,header,#dock')], root = document.documentElement, done = () => { window.gsap.killTweensOf(w); w.grow = 0; api.busy = false; api.leave = null; page.forEach(e => { e.inert = false; }); root.classList.remove('locked'); document.body.classList.remove('through'); el.focus({ preventScroll: true }); }; api.leave = done;
      setTimeout(() => { if (api.busy) page.forEach(e => { e.inert = true; }); }, 60); root.classList.add('locked'); document.body.classList.add('through'); window.gsap.timeline({ onComplete: done, overwrite: true }).to(w, { grow: 1, duration: .85, ease: 'power3.inOut', overwrite: true }).to(w, { grow: 0, duration: .8, ease: 'expo.out' }, '+=1.5'); },
  };
  return api;
}
