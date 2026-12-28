'use strict';
/* v6 · space-solar.js: the solar system, laid out after the picture he sent
   (tilted blue orbits, a bright Sun, a grey belt, a faint violet nebula),
   drawn here from nothing. A planet is a landing, or a flight into its clouds
   or rings; the Earth is the way back; the Sun throws a flare; the band of
   light in the corner is the Milky Way from inside, and the way out to it.
   Out past Neptune the two Voyagers drift (space-voyager.js):

     V6.space.voyagers(make)   make(api) -> {
       layout(lo, S)           S: { x, y, A, ratio, cr, sr, at(a, angle) } the orbits
       frame(g, t, dt, S)      draws both and seats their spots (words: voyager1, voyager2)
       enter(), leave(), esc() -> true if it closed something } */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.place) return;
  const N = V6.space, A = N.art, { ball, tex, sun, rings, ramp, norm, noise, BODIES, body, TAU } = A;
  const { clamp, lerp, hash, rng, bay, col } = V6, P = V6.PAL, SL = P.slate, PL = P.plum, FL = P.flame, TP = P.topic, LN = P.ladder.night, LD = P.ladder.dusk, LY = P.ladder.day;
  const ROCK = (function () { const R = rng(77), a = []; for (let i = 0; i < 190; i++) a.push({ a: 0.465 + (R() + R() - 1) * 0.036, at: R() * TAU, s: R(), T: 44 + R() * 8 }); return a; })();
  const ORBIT = ramp(TP.rink[0], TP.rink[1]), ROCKS = ramp(PL[3], SL[5], PL[4], SL[6]), RING = ramp(PL[3], PL[5], PL[6]), LIT = A.AIR[1];
  let voy = null;
  N.voyagers = make => { voy = make; };

  N.place('solar', { up: 'earth', bed: 'amb.space', create(api) {
    let lo = null, So = null, band = null, flare = -1, slow = 1, clock = 0;
    const S = {};
    S.sun = api.spot('sun', { side: 'bottom', on: () => { flare = 0; api.play('sun.flare'); } });
    for (const b of BODIES) S[b.key] = api.spot(b.key, { travel: true, on: () => api.go(b.key) });
    S.galaxy = api.spot('galaxy', { travel: true, on: () => api.go('galaxy') });
    S.galaxy.el.style.zIndex = 0; for (const b of BODIES) S[b.key].el.style.zIndex = 1;      // Neptune passes over the band of light
    const vy = voy ? voy(api) : null;

    const orbit = (a, ang) => { const u = Math.cos(ang) * a * So.A, v = Math.sin(ang) * a * So.A * So.ratio; return { x: u * So.cr - v * So.sr, y: u * So.sr + v * So.cr, z: Math.sin(ang) }; };
    const angle = b => b.at - clock / b.T * TAU, size = (b, z) => b.r * So.k * (1 + 0.22 * z);

    function layout(l) {
      lo = l;
      const roll = l.tall ? -1.02 : -0.13, ratio = l.tall ? 0.5 : 0.44, cr = Math.cos(roll), sr = Math.sin(roll);
      const ex = Math.sqrt(cr * cr + ratio * ratio * sr * sr), ey = Math.sqrt(sr * sr + ratio * ratio * cr * cr);
      So = { A: Math.min((l.fw / 2 - 9) / ex, (l.fh / 2 - 8) / ey) * (l.tall ? 0.92 : 0.96), ratio, cr, sr, x: l.mx, y: l.my };
      So.k = clamp(So.A / 150, 0.72, 1.25); So.sun = Math.round(9.5 * So.k);
      So.at = (a, ang) => { const q = orbit(a, ang); return { x: So.x + q.x, y: So.y + q.y, z: q.z }; };
      So.gal = l.tall ? { x: 26, y: l.bot - 20 } : { x: Math.round(l.W * 0.1), y: l.bot - 20 };
      band = milky(l.W, l.H);
      if (vy && vy.layout) vy.layout(l, So);
    }
    /** the Milky Way from inside: a band of light low across the sky, brightest in the corner */
    function milky(W, H) {
      const d = [], c = Math.cos(-0.42), s = Math.sin(-0.42);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const dx = x - So.gal.x, dy = y - So.gal.y, u = dx * c + dy * s, v = -dx * s + dy * c;
        const w = 9 + noise(u / 18 + 40, 3, 999, 5) * 9, e = Math.abs(v) / w;
        if (e > 1.2 || u > W * 0.62) continue;
        const dust = noise(u / 9 + 60, v / 3 + 60, 999, 8), k = (1 - e) * 2.6 + (dust - 0.5) * 3 + 1.7 * Math.exp(-u * u / 900) - Math.max(0, u) / (W * 0.2) + bay(x, y) - 0.4;
        if (k >= 1) d.push(y * W + x, Math.min(4, Math.floor(k)));
      }
      return d;
    }
    const BAND = ramp(LD[0], LN[5], TP.music[0], TP.music[1], TP.music[2]), BANDL = ramp(LD[1], TP.music[1], TP.music[2], TP.music[3], P.cream);

    function frame(g, t, dt) {
      const still = BODIES.some(b => S[b.key].on);
      slow = V6.approach(slow, still ? 0.08 : 1, still ? 9 : 5, dt);
      if (V6.motion) clock += dt * slow;
      if (flare >= 0) { flare += dt; if (flare > 2.4) flare = -1; }
      A.sky(g.W, g.H).draw(g, t);
      const C = S.galaxy.on ? BANDL : BAND;
      for (let i = 0; i < band.length; i += 2) g.buf[band[i]] = C[band[i + 1]];
      if (V6.motion) for (let i = 0; i < 9; i++) { const u = hash(i, 5, 2) * 60 - 10, q = Math.sin(t * 1.7 + i * 2.1); if (q > 0.6) g.p(Math.round(So.gal.x + u * 0.91), Math.round(So.gal.y - u * 0.4 + (hash(i, 6, 2) - 0.5) * 12), P.white); }
      S.galaxy.seat(So.gal.x + 8, So.gal.y - 4, 48, 30);
      for (const b of BODIES) {
        const n = Math.max(60, Math.round(b.a * So.A * 7.4)), lit = S[b.key].on;
        for (let i = 0; i < n; i++) { const p = orbit(b.a, i / n * TAU); g.p(Math.round(So.x + p.x), Math.round(So.y + p.y), lit ? LIT : ORBIT[p.z > -0.15 ? 1 : 0]); }
      }
      const items = [{ z: 0, sun: true }];
      for (const q of ROCK) { const p = orbit(q.a, q.at - clock / q.T * TAU); items.push({ z: p.z, rock: q, x: Math.round(So.x + p.x), y: Math.round(So.y + p.y) }); }
      for (const b of BODIES) { const p = orbit(b.a, angle(b)); items.push({ z: p.z, b, p, x: So.x + p.x, y: So.y + p.y }); }
      items.sort((a, b) => a.z - b.z);
      for (const it of items) {
        if (it.rock) { const c = ROCKS[Math.floor(it.rock.s * 4)]; g.p(it.x, it.y, c); if (it.rock.s > 0.72) { g.p(it.x + 1, it.y, c); g.p(it.x, it.y + 1, PL[2]); } continue; }
        if (it.sun) { sun(g, So.x, So.y, So.sun + (S.sun.on ? 1 : 0), t); if (flare >= 0) loop(g); continue; }
        const b = it.b, r = size(b, it.z), d = Math.hypot(it.p.x, it.p.y) || 1;
        planet(g, b, it.x, it.y, r, t, norm([-it.p.x / d * 0.8, it.p.y / d * 0.8, 0.62]), S[b.key].on);
        const w = Math.max(5, Math.round(r) + 2) * 2;
        S[b.key].seat(it.x, it.y, w, w);
      }
      S.sun.seat(So.x, So.y, So.sun * 2, So.sun * 2);
      if (vy) vy.frame(g, t, dt, So);
    }
    /* the Sun lets go of a loop of itself: out, over, and back down */
    function loop(g) {
      const u = V6.motion ? clamp(flare / 2.4, 0, 1) : 0.5, h = Math.sin(u * Math.PI) * So.sun * 1.9, r = So.sun, a0 = -1.15, C = ramp(FL[1], FL[2], FL[3], FL[4], FL[5]);
      for (let i = 0; i <= 90; i++) {
        const k = i / 90, a = a0 + (k - 0.5) * 0.9, q = r * 0.96 + h * Math.sin(k * Math.PI), wob = Math.sin(k * 14 - (V6.motion ? flare * 9 : 0)) * 0.8;
        const x = So.x + Math.cos(a) * (q + wob), y = So.y + Math.sin(a) * (q + wob);
        for (let j = 0; j < 3; j++) if (bay(Math.round(x) + j, Math.round(y)) < 1.15 - Math.abs(j - 1) * 0.5 - u * 0.4) g.p(Math.round(x + Math.cos(a) * (j - 1)), Math.round(y + Math.sin(a) * (j - 1)), C[clamp(Math.round(3.6 - Math.sin(k * Math.PI) * 2.2 + (j === 1 ? 0.7 : 0)), 0, 4)]);
      }
    }
    function planet(g, b, x, y, r, t, L, lit) {
      if (lit) { g.ell(x, y, Math.round(r) + 2, Math.round(r) + 2, P.cream); g.ell(x, y, Math.round(r) + 1, Math.round(r) + 1, LN[0]); }
      if (b.key === 'saturn' && r >= 4) rings(g, x, y, r, false, RING);
      const o = { tilt: b.tilt || 0.12, roll: b.roll || -0.12, light: L };
      if (b.key === 'earth') { o.clouds = tex('clouds'); o.cloudLon = 20 - t / b.d * 360; }
      ball(g, x, y, r, tex(b.key), -(clock / b.d * 360) % 360, o);
      if (b.key === 'saturn' && r >= 4) rings(g, x, y, r, true, RING);
    }
    const R = (x, y, w) => ({ x: Math.round(x - w / 2), y: Math.round(y - w / 2), w, h: w });
    return {
      layout, frame,
      enter: i => { flare = -1; slow = 1; if (vy && vy.enter) vy.enter(i); },
      leave: () => { if (vy && vy.leave) vy.leave(); },
      esc: () => !!(vy && vy.esc && vy.esc()),
      rect: to => { if (!So) return null; if (to === 'galaxy') return R(So.gal.x, So.gal.y, 8); const b = body(to); if (!b) return R(So.x, So.y, So.sun * 2); const p = orbit(b.a, angle(b)); return R(So.x + p.x, So.y + p.y, Math.max(3, Math.round(size(b, p.z) * 2))); }
    };
  } });
})();
