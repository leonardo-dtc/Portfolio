'use strict';
/* v6 · space-earth.js: over the Earth. The globe turns (drag it, or the arrow
   keys), the Moon goes round it, he floats beside it. Hover anything for its
   card; the Moon is a landing, the Sun leads out to the solar system, the
   Groton star back to the pond. The four places are stars: three warm ones, and
   Groton in Groton Red with a light edge. A click turns each of the other three
   into something small for about two seconds, right where the
   star is, and back (space-creatures.js):

     V6.space.star(g, shape, x, y, { home, lit })   a star, its middle at x, y.
         shape: 'star', or how it turns into something: 'squash' (9 x 4, its foot
         where the star's is), 'thin' (edge on), 'small' (5 px), 'seed' (3 px), 'big' (9 px)
     V6.space.creature(key, make)   key: 'beijing' | 'ontario' | 'florida'
       make() -> { start(), draw(g, t, dt, o) -> still going, stop() }
         start()  from its first picture, also in the middle of itself
         draw()   draws all of it, the star included, in place of the star and
                  over everything; false: it is the star again
         stop()   at once, its sounds too
         o = { x, y } the middle of the star in the frame's px, as the globe takes
             it along; still: motion is off, so draw one good picture (the little
             one beside the star) for as long as it is asked; the next press, or
             Enter on the star again, puts it away
       It stays inside REACH px of (x, y), so the star's card only moves that far off. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.place) return;
  const N = V6.space, A = N.art, { ball, tex, sun, ramp, norm, AT, TAU, RAD } = A;
  const { clamp, lerp } = V6, P = V6.PAL, FL = P.flame, LN = P.ladder.night, INK = P.deep;
  const K = { spin: 5, hold: 2.5, moonT: 26 };      // degrees a second it turns by itself; s it rests where it was turned to; s for the Moon to go round
  const REACH = 14, CLEAR = 11;                     // px round a star that its creature may use; px from one star's middle to the next, at least
  const TILT = 0.38, ROLL = -0.14, SUN = norm([0.7, 0.42, 0.58]);
  const PINS = ['beijing', 'ontario', 'florida', 'groton'];
  const APART = { ontario: [-8, -6], groton: [9, 6] };   // on a small globe these two stand off the map, a thread to their place

  /* ------------------------------------------------------------- the star */
  const SHAPE = {
    star: ['...h...', '..hcm..', 'hhccmmm', '.hccmm.', '..cmm..', '.mmmss.', '.m...s.'],
    squash: ['....h....', 'hhhccmmmm', '.hhccmmm.', '.mm...ss.'],
    thin: ['.h.', '.h.', 'hcm', 'hcm', '.c.', '.m.', '.s.'],
    small: ['..h..', 'hhcmm', '.hcm.', '.m.s.'],
    seed: ['.h.', 'hcm', '.m.'],
    big: ['....h....', '....h....', '...hcm...', 'hhhhcmmmm', '.hhccmmm.', '..hccmm..', '..mmmmm..', '.mmm.sss.', '.m.....s.']
  };
  const MID = { squash: [4, 0] }, WARM = { h: FL[4], c: FL[5], m: FL[3], s: FL[2] }, HOME = { h: P.groton[3], c: P.groton[3], m: P.groton[2], s: P.groton[2] }, STAR = {};
  N.star = (g, shape, x, y, o) => {
    const home = !!(o && o.home), lit = !!(o && o.lit), k = shape + home + lit;
    if (!STAR[k]) {
      const r = SHAPE[shape], m = MID[shape] || [r[0].length >> 1, r.length >> 1], s = V6.sprite(r, home ? HOME : WARM, { outline: lit ? P.cream : home ? P.white : INK, ax: m[0], ay: m[1] });
      STAR[k] = lit ? V6.outlined(s, INK) : s;
    }
    g.spr(STAR[k], x, y);
  };
  /** a glint on its upper right arm, once every few seconds, each star at its own time */
  function glint(g, i, x, y, t) {
    const T = 5.3 + i * 0.9, f = Math.floor(((t + 1.4 + i * 1.9) % T) * 10);
    if (f > 4) return;
    x += 3; y -= 3;
    if (f && f < 4) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.p(x + a, y + b, P.white); if (f === 2) g.p(x + a * 2, y + b * 2, FL[4]); }
    g.p(x, y, P.white);
  }
  /** where the globe stands in a layout, and he: { R, x, y, him } (the films to Earth land on it: space-travel.js). As low as the
      name of the place and its line need, and in a window with no room for that a little smaller, so that no star on the edge
      lies in the words: their rows in T (52: the name and two rows; 64: three on a narrow phone; one or two rows in a low
      window, journey.css). On a phone he floats by its lower left, over the row where a note comes up (144 px) */
  N.globeAt = l => {
    const { W, H, fh, tall, top, bot, mx, my } = l, px = V6.stage.px, T = V6.stage.T || 2;
    const words = top + 1 + (H * px > 520 ? (W * px < 375 ? 64 : 52) : W * px > 780 ? 12 : 24) * T / px + 9, room = Math.floor((bot - 1 - words) / 2);
    const R = Math.round(clamp(Math.min(fh * (tall ? 0.27 : 0.38), W * (tall ? 0.33 : 0.23), room), 24, 74)), low = y => Math.max(y, Math.min(bot - R - 1, Math.ceil(words) + R));
    if (tall) {
      const y = low(my - Math.round(fh * 0.02)), x = Math.round(W * 0.22), by = y + Math.sqrt(Math.max(0, (R + 28) ** 2 - (mx - x) ** 2));      // by: close to it
      return { R, x: mx, y, him: { x, y: Math.round(Math.min(bot - 30, Math.max(by, bot - 144 / px))) } };
    }
    const x = mx + Math.round(W * 0.02);
    return { R, x, y: low(my + 4), him: { x: Math.round(Math.max(30, (x - R) * 0.45)), y: my - Math.round(fh * 0.1) } };
  };
  const CREATURES = {};
  N.creature = (key, make) => { CREATURES[key] = make; };

  N.place('earth', { up: 'pond', bed: 'amb.space', create(api) {
    const st = { lon: -62, vel: 0, drag: null, to: null, holdT: 0, clock: 0, spinT: -1 };
    const live = {}, D = V6.data || { regions: [] };
    let e = null, lo = null, busy = null, due = false, put = null;       // busy: the star that is something else just now; due: it is still being turned to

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
    /** a star is clicked: it plays where it stands. Only one round the back is turned to first */
    function wake(k) {
      const again = put === k || (!V6.motion && busy === k);              // a still is put away by the press that would show it again
      put = null; api.play('space.pick', { gain: 0.7 });
      rest();
      if (again || !CREATURES[k]) return;
      if (!live[k]) live[k] = CREATURES[k]();
      st.vel = 0;
      if (S[k].back) turnTo(k);
      busy = k; due = true;
    }
    function rest() { if (busy && !due) live[busy].stop(); busy = null; due = false; aside(); }
    /** a star's card that would cover the play moves off it; one that has no room for that, or a long way to go, waits out of sight */
    function aside() {
      const a = busy && !due ? S[busy].el.getBoundingClientRect() : null, n = (REACH + 1.5) * lo.px;
      for (const k of PINS) {
        const p = S[k].el._plate;
        if (!p) continue;
        if (p.style.transform || p.style.visibility) p.style.transform = p.style.visibility = '';
        if (!a || !S[k].on) continue;
        const r = p.getBoundingClientRect(), x = a.left + a.width / 2, y = a.top + a.height / 2;
        if (!r.width || r.left >= x + n || r.right <= x - n || r.top >= y + n || r.bottom <= y - n) continue;
        const side = p.dataset.side, dx = side === 'left' ? x - n - r.right : side === 'right' ? x + n - r.left : 0, dy = side === 'top' ? y - n - r.bottom : side === 'bottom' ? y + n - r.top : 0;
        if (Math.hypot(dx, dy) > n || r.top + dy < lo.top * lo.px || r.bottom + dy > lo.H * lo.px || r.left + dx < 0 || r.right + dx > lo.W * lo.px) p.style.visibility = 'hidden';
        else p.style.transform = `translate(${dx}px, ${dy}px)`;
      }
    }

    function layout(l) {
      lo = l;
      const { W, tall, top } = l;
      e = N.globeAt(l); const R = e.R;
      e.moonA = Math.min(R * 2.05, W / 2 - 9); e.moonB = R * (tall ? 0.62 : 0.42); e.moonR = Math.max(5, Math.round(R * 0.14));
      e.near = R * l.px < 200;
      e.sun = { x: W - (tall ? 26 : 34), y: top + (tall ? 78 : 26), r: tall ? 7 : 9 };
    }
    /** a place on the globe, in the frame: { x, y, z } (z > 0: on this side), and fx, fy before they are rounded */
    function at(ll) {
      const d = (ll[0] - st.lon) * RAD, la = ll[1] * RAD, X = Math.cos(la) * Math.sin(d), Y = Math.sin(la), Z = Math.cos(la) * Math.cos(d);
      const y1 = Y * Math.cos(TILT) - Z * Math.sin(TILT), z1 = Y * Math.sin(TILT) + Z * Math.cos(TILT), cr = Math.cos(ROLL), sr = Math.sin(ROLL);
      const fx = e.x + (X * cr - y1 * sr) * e.R, fy = e.y - (X * sr + y1 * cr) * e.R;
      return { x: Math.round(fx), y: Math.round(fy), z: z1, fx, fy };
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
        if (st.holdT > 0) st.holdT -= dt;
        if (V6.motion && st.holdT <= 0 && Math.abs(st.vel) < 4) st.lon -= K.spin * dt * (!PINS.some(k => S[k].on) ? 1 : busy ? 0.25 : 0);   // it waits for a card to be read
      }
      st.lon = ((st.lon + 540) % 360) - 180;
      if (st.spinT >= 0) { st.spinT += dt; if (st.spinT > 1.2) st.spinT = -1; }
    }
    /** where each star stands: on its place, or peeking over the edge when that is round the back; and no two on each other.
        How far it stands off its place is eased, so two that change places on the edge glide past each other */
    function stand(dt) {
      for (const k of PINS) {
        const T = S[k], q = T.at = at(AT[k]);
        T.back = q.z <= 0.12; T.x1 = q.x; T.y1 = q.y; T.fx = q.fx; T.fy = q.fy;
        if (T.back) rim(T);
        else if (e.near && APART[k]) { const f = clamp((q.z - 0.12) * 5, 0, 1); T.fx += APART[k][0] * f; T.fy += APART[k][1] * f; }
      }
      for (let n = 0; n < 5; n++) for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
        const a = S[PINS[i]], b = S[PINS[j]], dx = b.fx - a.fx, dy = b.fy - a.fy, d = Math.hypot(dx, dy), p = (CLEAR + 0.2 - d) / 2;
        if (p <= 0) continue;
        const ux = d > 0.3 ? dx / d : 1, uy = d > 0.3 ? dy / d : 0;
        a.fx -= ux * p; a.fy -= uy * p; b.fx += ux * p; b.fy += uy * p;
        if (a.back) rim(a); if (b.back) rim(b);
      }
      for (const k of PINS) {
        const T = S[k], q = T.at, u = V6.motion && T.ox !== undefined ? 1 - Math.exp(-9 * dt) : 1;
        T.ox = lerp(T.ox || 0, T.fx - q.fx, u); T.oy = lerp(T.oy || 0, T.fy - q.fy, u);
        T.x0 = Math.round(q.fx + T.ox); T.y0 = Math.round(q.fy + T.oy);
      }
    }
    function rim(T) { const x = T.fx - e.x, y = T.fy - e.y, d = Math.hypot(x, y) || 1; T.fx = e.x + x / d * (e.R + 3); T.fy = e.y + y / d * (e.R + 3); }
    function star(g, k, t) {
      const T = S[k];
      if (k === busy && !due) return;
      N.star(g, 'star', T.x0, T.y0 - (T.on ? 1 : 0), { home: k === 'groton', lit: T.on });
      if (V6.motion && !T.on) glint(g, PINS.indexOf(k), T.x0, T.y0, t);
    }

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
      stand(dt);
      for (const k of PINS) if (S[k].back) star(g, k, t);                  // over the edge, on the side it is on: a click turns the globe to it
      ball(g, e.x, e.y, e.R, tex('earth'), st.lon, { tilt: TILT, roll: ROLL, light: SUN, clouds: tex('clouds'), cloudLon: st.lon - st.clock * 1.4, air: true });
      for (let i = 0; i < 90; i++) { const q = path(i / 90 * TAU); if (q.front) g.p(q.x, q.y, LN[6]); }
      const front = PINS.filter(k => !S[k].back).sort((a, b) => S[a].on - S[b].on);
      for (const k of front) if (e.near && APART[k]) g.line(S[k].x0, S[k].y0, S[k].x1, S[k].y1, P.white);
      for (const k of front) star(g, k, t);
      for (const k of PINS) { const w = k === busy && !due && S[k].el.matches(':focus-visible') ? REACH * 2 + 3 : 0; S[k].seat(S[k].x0, S[k].y0, w || 11, w || 13); }   // a key's focus frames the play
      if (m.front) moon();
      drawHim(g, t);
      if (busy && due && !S[busy].back && (st.to === null || Math.abs(((st.to - st.lon + 540) % 360) - 180) < 6)) { due = false; live[busy].start(); }
      if (busy && !due) { if (live[busy].draw(g, t, dt, { x: S[busy].x0, y: S[busy].y0, still: !V6.motion }) === false) rest(); else aside(); }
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
      if (p.type === 'down') { put = null; if (busy && !V6.motion) { put = busy; rest(); } if (busy && due && !p.ui) rest(); }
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
      if (due) rest();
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
      enter: i => { awake(!matchMedia('(hover: hover)').matches || i.from !== 'pond'); if (i.from !== 'moon') st.lon = -62; Object.assign(st, { vel: 0, drag: null, to: null, holdT: 0, spinT: -1, flip: 0 }); for (const k of PINS) S[k].ox = undefined; },
      leave: () => { st.drag = null; put = null; rest(); },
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
