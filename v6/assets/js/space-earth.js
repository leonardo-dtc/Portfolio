'use strict';
/* v6 · space-earth.js: over the Earth. The globe turns (drag it, or the arrow
   keys), the Moon goes round it, he floats beside it. Hover anything for its
   card; the Moon is a landing, the Sun leads out to the solar system, the
   Groton pin back to the pond. The other pins each wake a creature
   (space-creatures.js, V6.space.creature):

     V6.space.creature(key, make)   key: 'beijing' | 'ontario' | 'florida'
       make() -> { start(o), draw(g, t, dt, o) -> still going, stop() }
       o = { x, y, z } the pin in the frame's px (z > 0: on this side), and
           ex, ey, R (the globe), W, H, top, bot, tall, still (motion is off:
           start() settles on its best frame; it is cleared by the next click) */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.place) return;
  const N = V6.space, A = N.art, { ball, tex, sun, ramp, norm, AT, TAU, RAD } = A;
  const { clamp, lerp } = V6, P = V6.PAL, FL = P.flame, LN = P.ladder.night, INK = P.deep;
  const K = { spin: 5, hold: 7, moonT: 26 };        // degrees a second it turns by itself; s it stays on a pin; s for the Moon to go round
  const TILT = 0.38, ROLL = -0.14, SUN = norm([0.7, 0.42, 0.58]);
  const PINS = ['beijing', 'ontario', 'florida', 'groton'];
  const APART = { ontario: [-8, -6], groton: [9, 6] };   // on a small globe these two stand off the map, a thread to their place
  const CREATURES = {};
  N.creature = (key, make) => { CREATURES[key] = make; };

  N.place('earth', { up: 'pond', bed: 'amb.space', create(api) {
    const st = { lon: -62, vel: 0, drag: null, to: null, holdT: 0, clock: 0, spinT: -1 };
    const live = {}, D = V6.data || { regions: [] };
    let e = null, lo = null, busy = null, PIN = {};

    const S = {
      sun: api.spot('sun', { travel: true, side: 'left', on: () => api.go('solar') }),
      moon: api.spot('moon', { travel: true, on: () => api.go('moon') })
    };
    for (const k of PINS) {
      const r = D.regions.find(x => x.key === k) || { name: k, line: '' }, home = k === 'groton';
      S[k] = api.spot(k, { travel: home, words: { title: r.name, line: r.line }, enter: () => { if (S[k].back && document.activeElement === S[k].el) turnTo(k); }, on: () => (home ? api.home() : wake(k)) });
    }
    S.me = api.spot('me', { side: 'right', on: () => { if (V6.motion) st.spinT = 0; else st.flip = st.flip ? 0 : Math.PI; api.play('space.pick', { rate: 0.8 }); } });

    function turnTo(k) { st.to = AT[k][0]; st.vel = 0; st.holdT = K.hold; if (!V6.motion) { st.lon = st.to; st.to = null; } }
    const hush = (k, v) => { const p = k && S[k].el._plate; if (p) p.style.visibility = v; };   // a pin's card steps aside while its creature plays
    function wake(k) {
      turnTo(k); api.play('space.pick');
      if (busy && live[busy] && live[busy].stop) live[busy].stop();
      hush(busy, ''); busy = null;
      if (!CREATURES[k]) return;
      if (!live[k]) live[k] = CREATURES[k]();
      busy = k; live[k].start(where(k)); hush(k, 'hidden');
    }
    const where = k => { const q = at(AT[k]); return { x: q.x, y: q.y, z: q.z, ex: e.x, ey: e.y, R: e.R, W: lo.W, H: lo.H, top: lo.top, bot: lo.bot, tall: lo.tall, still: !V6.motion }; };

    function layout(l) {
      lo = l;
      const { W, fw, fh, tall, top, bot, mx, my } = l;
      const R = Math.round(clamp(Math.min(fh * (tall ? 0.27 : 0.38), W * (tall ? 0.33 : 0.23)), 24, 74));
      e = { R, x: mx + (tall ? 0 : Math.round(W * 0.02)), y: my + (tall ? -Math.round(fh * 0.02) : 4) };
      e.moonA = Math.min(R * 2.05, W / 2 - 9); e.moonB = R * (tall ? 0.62 : 0.42); e.moonR = Math.max(5, Math.round(R * 0.14));
      e.near = R * l.px < 200;
      e.sun = { x: W - (tall ? 26 : 34), y: top + (tall ? 78 : 26), r: tall ? 7 : 9 };
      e.him = tall ? { x: Math.round(W * 0.22), y: Math.round(bot - Math.max(30, fh * 0.13)) } : { x: Math.round(Math.max(30, e.x - R - (e.x - R) * 0.55)), y: my - Math.round(fh * 0.1) };
    }
    /** a place on the globe, in the frame: { x, y, z } (z > 0: on this side) */
    function at(ll) {
      const d = (ll[0] - st.lon) * RAD, la = ll[1] * RAD, X = Math.cos(la) * Math.sin(d), Y = Math.sin(la), Z = Math.cos(la) * Math.cos(d);
      const y1 = Y * Math.cos(TILT) - Z * Math.sin(TILT), z1 = Y * Math.sin(TILT) + Z * Math.cos(TILT), cr = Math.cos(ROLL), sr = Math.sin(ROLL);
      return { x: Math.round(e.x + (X * cr - y1 * sr) * e.R), y: Math.round(e.y - (X * sr + y1 * cr) * e.R), z: z1 };
    }
    const CT = Math.cos(-0.22), ST = Math.sin(-0.22);
    const path = a => { const u = Math.cos(a) * e.moonA, v = Math.sin(a) * e.moonB; return { x: e.x + u * CT - v * ST, y: e.y + u * ST + v * CT, front: Math.sin(a) > 0 }; };
    const moonAt = () => { const q = path(0.54 - st.clock / K.moonT * TAU); q.x = Math.round(q.x); q.y = Math.round(q.y); return q; };

    function step(dt) {
      if (V6.motion) st.clock += dt * (S.moon.on ? 0.15 : 1);
      if (st.to !== null) {
        const d = ((st.to - st.lon + 540) % 360) - 180;
        st.lon += d * (1 - Math.exp(-5 * dt));
        if (Math.abs(d) < 0.3) { st.lon = st.to; st.to = null; }
      } else if (!st.drag) {
        st.lon += st.vel * dt; st.vel *= Math.exp(-2.2 * dt);
        if (busy) st.holdT = 2.5; else if (st.holdT > 0) st.holdT -= dt;
        if (V6.motion && st.holdT <= 0 && !PINS.some(k => S[k].on) && Math.abs(st.vel) < 4) st.lon -= K.spin * dt;
      }
      st.lon = ((st.lon + 540) % 360) - 180;
      if (st.spinT >= 0) { st.spinT += dt; if (st.spinT > 1.2) st.spinT = -1; }
    }
    const pin = (k, lit) => PIN[k + lit] || (PIN[k + lit] = V6.sprite(['ffff.', 'fFFFF', 'ffff.', 'p....', 'p....', 'p....'], { f: k === 'groton' ? P.groton[2] : FL[2], F: k === 'groton' ? P.groton[3] : FL[3], p: P.white }, { outline: lit ? P.cream : INK, ax: 0, ay: 5 }));

    function frame(g, t, dt) {
      step(dt);
      A.sky(g.W, g.H).draw(g, t);
      sun(g, e.sun.x, e.sun.y, e.sun.r + (S.sun.on ? 1 : 0), t);
      const m = moonAt();
      for (let i = 0; i < 90; i++) { const q = path(i / 90 * TAU); if (!q.front && Math.hypot(q.x - e.x, q.y - e.y) > e.R + 1) g.p(q.x, q.y, LN[4]); }
      const moon = () => {
        if (S.moon.on) { g.ell(m.x, m.y, e.moonR + 2, e.moonR + 2, P.cream); g.ell(m.x, m.y, e.moonR + 1, e.moonR + 1, LN[0]); }
        ball(g, m.x, m.y, e.moonR, tex('moon'), 20, { light: SUN });
      };
      if (!m.front) moon();
      /* a pin round the back shows over the edge, on the side it is on: a click turns the globe to it */
      for (const k of PINS) {
        const q = at(AT[k]), d = Math.hypot(q.x - e.x, q.y - e.y) || 1;
        S[k].back = q.z <= 0.12;
        S[k].x0 = S[k].back ? Math.round(e.x + (q.x - e.x) / d * (e.R + 1)) : q.x; S[k].y0 = S[k].back ? Math.round(e.y + (q.y - e.y) / d * (e.R + 1)) : q.y;
        S[k].x1 = S[k].x0; S[k].y1 = S[k].y0;
        if (e.near && APART[k]) { const f = clamp((q.z - 0.12) * 5, 0, 1); S[k].x0 += Math.round(APART[k][0] * f); S[k].y0 += Math.round(APART[k][1] * f); }
        if (S[k].back) g.spr(pin(k, S[k].on), S[k].x0, S[k].y0);
      }
      ball(g, e.x, e.y, e.R, tex('earth'), st.lon, { tilt: TILT, roll: ROLL, light: SUN, clouds: tex('clouds'), cloudLon: st.lon - st.clock * 1.4, air: true });
      for (let i = 0; i < 90; i++) { const q = path(i / 90 * TAU); if (q.front) g.p(q.x, q.y, LN[6]); }
      for (const k of PINS) {
        if (e.near && APART[k] && !S[k].back) g.line(S[k].x0, S[k].y0, S[k].x1, S[k].y1, P.white);
        if (!S[k].back) g.spr(pin(k, S[k].on), S[k].x0, S[k].y0 - (S[k].on && V6.motion ? Math.floor(t * 3) & 1 : 0));
        S[k].seat(S[k].x0 + 2, S[k].y0 - 4, 10, 13);
      }
      if (m.front) moon();
      drawHim(g, t);
      if (busy) { if (live[busy].draw(g, t, dt, where(busy)) === false) { hush(busy, ''); busy = null; } }
      S.sun.seat(e.sun.x, e.sun.y, 26, 26, api.clock > 1);        // not at once: the pond's moon was clicked at the same place
      S.moon.seat(m.x, m.y, e.moonR * 2 + 4, e.moonR * 2 + 4, m.front || Math.hypot(m.x - e.x, m.y - e.y) > e.R);
    }
    function drawHim(g, t) {
      const x = e.him.x + Math.round(Math.sin(t * 0.33) * 5), y = e.him.y + Math.round(Math.sin(t * 0.52 + 1) * 4);
      const turn = st.spinT >= 0 ? A.TAU * V6.ease.inOutCubic(Math.min(1, st.spinT / 1.1)) : V6.motion ? 0 : st.flip || 0;
      N.spin(g, N.figure({ frame: Math.floor(t * 1.6) % 4 }), x, y, Math.sin(t * 0.4) * 0.16 + turn, { outline: S.me.on ? P.cream : null });
      S.me.seat(x, y, 26, 42);
    }

    const over = p => Math.hypot(p.x - e.x, p.y - e.y) <= e.R + 1, stage = () => document.getElementById('stage');
    function pointer(p) {
      if (!e) return;
      if (p.type === 'down' && !p.ui && over(p)) {
        st.drag = { x: p.x, t: performance.now() }; st.to = null; st.vel = 0; st.holdT = 2.5;
        if (p.ev && p.ev.pointerId !== undefined) try { stage().setPointerCapture(p.ev.pointerId); } catch (x) { /* fine */ }
      } else if (p.type === 'move' && st.drag) {
        const dx = p.x - st.drag.x, now = performance.now(), dl = -dx / e.R / RAD;
        st.lon += dl; st.vel = lerp(st.vel, dl / Math.max(0.008, (now - st.drag.t) / 1000), 0.4);
        st.drag.x = p.x; st.drag.t = now;
      } else if ((p.type === 'up' || p.type === 'leave') && st.drag) {
        if (performance.now() - st.drag.t > 90 || !V6.motion) st.vel = 0;
        st.vel = clamp(st.vel, -260, 260); st.drag = null;
      }
      const s = stage();
      if (s) s.style.cursor = st.drag ? 'grabbing' : !p.ui && p.type !== 'leave' && over(p) ? 'grab' : '';
    }
    function key(ev) {
      const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return false;
      st.to = null; st.holdT = 3;
      if (V6.motion) st.vel = clamp(st.vel + d * 60, -200, 200); else st.lon += d * 15;
      return true;
    }
    /* a mouse that has not moved since the pond's moon was clicked is not pointing at the Sun, though it lies there */
    let mx = -1, my = -1;
    const awake = on => { S.sun.el.style.pointerEvents = on ? '' : 'none'; };
    addEventListener('pointermove', ev => { if (ev.clientX === mx && ev.clientY === my) return; const first = mx < 0; mx = ev.clientX; my = ev.clientY; if (!first) awake(true); }, { passive: true });
    addEventListener('pointerdown', ev => { mx = ev.clientX; my = ev.clientY; if (ev.pointerType !== 'mouse') awake(true); }, true);
    const R = (x, y, w, h) => ({ x: Math.round(x - w / 2), y: Math.round(y - (h || w) / 2), w, h: h || w });
    return {
      layout, frame, pointer, key,
      enter: i => { awake(!matchMedia('(hover: hover)').matches || i.from !== 'pond'); if (i.from !== 'moon') st.lon = -62; Object.assign(st, { vel: 0, drag: null, to: null, holdT: 0, spinT: -1, flip: 0 }); },
      leave: () => { st.drag = null; if (busy && live[busy].stop) live[busy].stop(); hush(busy, ''); busy = null; },
      rect: to => {
        if (!e) return null;
        if (to === 'moon') { const m = moonAt(); return R(m.x, m.y, e.moonR * 2); }
        if (to === 'solar') return R(e.sun.x, e.sun.y, e.sun.r * 2);
        if (to === 'pond') { const q = at(AT.groton); return q.z > 0.1 ? R(q.x, q.y, 4) : R(e.x, e.y, 12); }
        return R(e.x, e.y, e.R * 2);
      },
      _st: st
    };
  } });
})();
