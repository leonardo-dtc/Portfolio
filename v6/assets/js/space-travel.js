'use strict';
/* v6 · space-travel.js: the near ways, one film each: between the pond, the
   Earth, the Moon, the Sun and its planets (round seven: "add a cool
   transitional animation between each of the space destinations").

     pond>earth  up through the clouds, and the Earth's curve comes up
     earth>pond  down again: the globe swells to Groton, fire, clouds, treetops
     earth>moon  round the Earth, over the craters, the lander on its flame
     moon>earth  the cabin climbs, docks with the ship, and the Earth rises
     earth>solar we fall back; the orbits draw themselves as lines of light
     solar>earth a dive down the Earth's own orbit line
     solar>*     to a planet: the system streams away, then an arrival by kind
     *>solar     away from a planet: up through its air, and it is a dot again
     *>pond      the quick way home: the ship opens the picture like a zip

   A film (main.js, filmPlan) is a pure function of u and F: draw(g, u, F) once
   a frame, g cleared, a pixel left at 0 shows the new scene. All of them begin
   as the picture that was there (F.old, or the same scene drawn again here and
   moved) and end as the one that comes: the last part leaves the pixels at 0.
   What the two scenes keep to themselves is asked of them (V6.instance('space'):
   zoomRect, its spots), with a guess for an answer that does not come.

   The kit, all of it in whole pixels and palette colours:
     orb       a lit sphere at any size (art.ball keeps a table per radius, too
               dear for one that grows every frame), with grain when it is near
     pocks     craters on it, true to its curve        star   the Sun, any size
     system    the solar system at any zoom, its orbits as lines
     sheet, puff, bank, deck    clouds: balls of vapour lit from the upper left
     ladder    a sky that darkens in steps, up to the stars
     glare     the Sun as it stands near Mercury
     rocket    his ship at any size and angle, jet and plasma round it. He looks
               out of it unless face is false: there is only ever one of him, so
               a film says where he is in every frame (at the porthole, in the
               lander's window, in the scene, or, for a beat, out of sight)
     comeFor, dropOff    the ship comes up behind him and he is in it; it lets
               him out and goes. The door is lit while he passes through it
     dust, spray    what a landing blows about, with air and without
     seat, berth    where a thing of the scene that is on stands, and his craft
     emptied, awaited    the picture he leaves and the one he comes to, his craft
               taken out (craftless, erase): the film flies it
     lay, through, turned    a picture moved, or coming through the mist, or
               rolled over
     touchdown, rise    a globe that becomes the ground, and back (no air)
     plunge, climb    down through a planet's clouds, and up again */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.film || !V6.space.ship) return;
  const N = V6.space, A = N.art, SH = N.ship, LA = N.lander, { ramp, norm, body, BODIES, TAU, RAD } = A;
  const { clamp, lerp, hash, rng, col } = V6, P = V6.PAL, PI = Math.PI;
  const SL = P.slate, PL = P.plum, FL = P.flame, SK = P.skin, TP = P.topic, WD = P.wood, LN = P.ladder.night, LD = P.ladder.dusk, LY = P.ladder.day, INK = P.ink;
  const B16 = Float32Array.from(V6.BAYER, v => v / 16), at4 = (x, y) => B16[(x & 3) | ((y & 3) << 2)];
  const FIRE = ramp(FL[0], FL[1], FL[2], FL[3], FL[4], FL[5]), CREAM = col(P.cream), WHITE = col(P.white);

  /* --------------------------------------------------------------- timing */
  const seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
  const soft = k => k * k * (3 - 2 * k);
  const out = (k, p) => 1 - Math.pow(1 - k, p || 3);
  const wind = (k, s) => k * k * ((s + 1) * k - s);                     // a step back first, then away
  const over = (k, s) => { k -= 1; return k * k * ((s + 1) * k + s) + 1; };   // a little past it, and back
  const expo = (a, b, k) => a * Math.pow(b / a, k);
  const mix = (p, q, k) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k) });
  const mid = r => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  /** a bend from p to q by way of c: where it is at k, and the way it points */
  function bend(p, c, q, k) {
    const j = 1 - k, dx = 2 * j * (c.x - p.x) + 2 * k * (q.x - c.x), dy = 2 * j * (c.y - p.y) + 2 * k * (q.y - c.y);
    return { x: j * j * p.x + 2 * j * k * c.x + k * k * q.x, y: j * j * p.y + 2 * j * k * c.y + k * k * q.y, a: Math.atan2(dy, dx) };
  }
  const UP = -PI / 2;
  const turnTo = (a, b, k) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return a + d * k; };

  /* ---------------------------------------------------- what the scenes know */
  const shell = () => { const s = V6.instance ? V6.instance('space') : null; return s && s._cur && s._cur() && s._lo && s._lo() ? s : null; };
  const here = () => { const s = shell(); return s ? s._cur().id : ''; };
  const rectOf = to => { const s = shell(); return s ? s.zoomRect(to) : null; };
  /** where a place's own target sits: its middle and size, and whether it is there now */
  function seat(key) {
    const s = shell(), q = s && s._cur().spots[key];
    return q && q.w ? { x: q.x + q.w / 2, y: q.y + q.h / 2, w: q.w, h: q.h, on: !q.el.hidden } : null;
  }
  /** the new scene is on (a film's first draw still sees the old one) */
  function landed(F) {
    if (F.S.first === undefined) { F.S.first = V6.frameCount; return false; }
    return V6.frameCount > F.S.first || F.u > 0.12;
  }

  /* ---------------------------------------------------------------- noise */
  const LAT = (function () { const a = new Float32Array(1024); for (let i = 0; i < 1024; i++) a[i] = hash(i & 31, i >> 5, 17); return a; })();
  /** smooth noise 0..1 that repeats every 32, or in x sooner (wrap: 7, 15 or 31) */
  function vn(x, y, wrap) {
    if (wrap === undefined) wrap = 31;
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = xi & wrap, b = (xi + 1) & wrap, c = (yi & 31) << 5, d = ((yi + 1) & 31) << 5, p = LAT[c | a], q = LAT[d | a];
    const m = p + (LAT[c | b] - p) * sx;
    return m + (q + (LAT[d | b] - q) * sx - m) * sy;
  }

  /* --------------------------------------------------------------- spheres */
  const ROW = new Float32Array(2050); for (let i = 0; i < 2050; i++) ROW[i] = 0.5 - Math.asin(clamp(i / 1024 - 1, -1, 1)) / PI;
  /** atan2(y, x) in turns, near enough */
  function turn(y, x) {
    const ax = x < 0 ? -x : x, ay = y < 0 ? -y : y, big = ax > ay, q = big ? ay / (ax || 1e-9) : ax / (ay || 1e-9);
    let a = q * (0.125 + 0.04345 * (1 - q));
    if (!big) a = 0.25 - a;
    if (x < 0) a = 0.5 - a;
    return y < 0 ? -a : a;
  }
  const MAPS = {}, SIZE = { earth: [640, 320, 2.2], clouds: [640, 320, 7] };
  /** a body's own map, drawn finer: each texel looks a little beside itself, so the edges curl (the noise lies on the
      sphere, or it would pinch at the poles). rows: how many of it to make now, for warm() */
  function chart(name, rows) {
    let M = MAPS[name];
    const T = M ? M.T : A.tex(name), [w, h, amp] = SIZE[name] || [448, 224, 8];
    if (!M) {
      M = MAPS[name] = { w, h, T, d: new Uint8Array(w * h), C: new Uint32Array(T.ramps.length * 4), at: 0 };
      T.ramps.forEach((r, i) => { if (r) M.C.set(r, i * 4); });
    }
    const kx = T.w / w, ky = T.h / h, f = 5.1;
    for (const end = rows ? Math.min(h, M.at + rows) : h; M.at < end; M.at++) {
      const y = M.at, la = (0.5 - (y + 0.5) / h) * PI, c = Math.cos(la), Y = Math.sin(la) * f, wide = amp * 1.6 / Math.max(0.12, c);
      for (let x = 0; x < w; x++) {
        const lo = x / w * TAU, X = Math.cos(lo) * c * f, Z = Math.sin(lo) * c * f, a = X + Z * 0.41 + 12, b = Y + Z * 0.73 + 12;
        const n = vn(a, b) - 0.5 + (vn(a * 4, b * 4) - 0.5) * 0.6, m = vn(b + 7.5, a + 3.5) - 0.5 + (vn(b * 4 + 3, a * 4) - 0.5) * 0.6;
        const u = (((x + n * wide) * kx) % T.w + T.w) % T.w, v = clamp((y + m * amp) * ky, 0, T.h - 1);
        M.d[y * w + x] = T.d[(v | 0) * T.w + (u | 0)];
      }
    }
    return M;
  }
  const cold = n => !MAPS[n] || MAPS[n].at < MAPS[n].h, SOON = ['earth', 'clouds', 'jupiter', 'moon', 'mars', 'venus', 'mercury', 'saturn', 'uranus', 'neptune'];
  /** once a frame: a few rows of the maps still to be made, a and b before the rest, so that none is made all at once */
  function warm(a, b) {
    const n = a && cold(a) ? a : b && cold(b) ? b : SOON.find(cold);
    if (n) chart(n, 30);
  }
  const SUN = norm([0.7, 0.42, 0.58]);                                   // over the Earth, as space-earth.js lights it
  /* the Moon and Mercury in the colours they have from the ground */
  const GROUND = { moon: ramp(SL[1], SL[4], SL[6], SL[7], SL[0], SL[3], SL[5], SL[6]), mercury: ramp(PL[0], PL[3], PL[6], PL[7], PL[0], PL[2], PL[5], PL[6], PL[1], PL[4], PL[7], PL[7]) };
  /** a lit sphere like art.ball's: o = { lon, tilt, roll, light, over (a second map), overLon, C2 (other colours), k2 (how much of them) } */
  function orb(g, cx, cy, r, M, o) {
    const W = g.W, H = g.H, b = g.buf, L = o.light || SUN, L0 = L[0] * 2.7, L1 = L[1] * 2.7, L2 = L[2] * 2.7, M2 = o.over, k2 = o.k2 || 0;
    cx = Math.round(cx); cy = Math.round(cy);
    const rr = r * r + r * 0.7, R = Math.sqrt(rr), s = 1 / (r + 0.35), base = (o.lon || 0) / 360 + 8.5, base2 = (o.overLon || 0) / 360 + 8.5;
    const ct = Math.cos(o.tilt || 0), st = Math.sin(o.tilt || 0), cr = Math.cos(o.roll || 0), sr = Math.sin(o.roll || 0);
    const near = r > 90, gr = Math.min(r, 700) / 7, amp = near ? 2.4 / M.w * Math.min(2.5, r / 110) : 0;
    for (let y = Math.max(0, Math.ceil(cy - R)), y1 = Math.min(H - 1, Math.floor(cy + R)); y <= y1; y++) {
      const dy = y - cy, hw = Math.floor(Math.sqrt(rr - dy * dy)), ny = -dy * s, row = y * W;
      for (let x = Math.max(0, cx - hw), x1 = Math.min(W - 1, cx + hw); x <= x1; x++) {
        const nx = (x - cx) * s, q = 1 - nx * nx - ny * ny, nz = q > 0 ? Math.sqrt(q) : 0;
        let lv = Math.floor(nx * L0 + ny * L1 + nz * L2 + 0.72 + B16[(x & 3) | ((y & 3) << 2)]);
        lv = lv < 0 ? 0 : lv > 3 ? 3 : lv;
        const ux = nx * cr + ny * sr, uy = -nx * sr + ny * cr, yy = uy * ct + nz * st, zz = -uy * st + nz * ct;
        let la = ROW[(yy * 1024 + 1024) | 0], lo = turn(ux, zz);
        if (near) { const n = vn((ux + zz * 0.41 + 2) * gr, (yy + zz * 0.73 + 2) * gr) - 0.5; la += n * amp * 2; la = la < 0 ? 0 : la > 0.999 ? 0.999 : la; lo += n * amp / Math.max(0.2, Math.sqrt(1 - yy * yy)); }
        let u = lo + base; u -= u | 0;
        const i = M.d[((la * M.h) | 0) * M.w + ((u * M.w) | 0)] * 4 + lv;
        let c = k2 > 0 && at4(x + 1, y + 2) < k2 ? o.C2[i] : M.C[i];
        if (M2) { u = lo + base2; u -= u | 0; const k = M2.d[((la * M2.h) | 0) * M2.w + ((u * M2.w) | 0)]; if (k) c = M2.C[k * 4 + lv]; }
        b[row + x] = c;
      }
    }
  }
  /** the line of air on the lit side, w px thick: C pale outside, deep inside */
  function rim(g, cx, cy, r, w, L, C) {
    cx = Math.round(cx); cy = Math.round(cy);
    for (let j = 1; j <= w; j++) {
      const q = r + j, n = Math.ceil(q * 7);
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU, nx = Math.cos(a), ny = Math.sin(a), y = Math.round(cy - ny * q);
        if (y < 0 || y >= g.H) continue;
        const x = Math.round(cx + nx * q), k = nx * L[0] + ny * L[1] + 0.12;
        if (k < 0.1 || x < 0 || x >= g.W || k * 1.6 - (j - 1) / w < at4(x, y) * 0.9) continue;
        g.buf[y * g.W + x] = C[j === 1 && k > 0.5 ? 2 : j < w * 0.6 + 1 ? 1 : 0];
      }
    }
  }
  const AIR = ramp(TP.rink[0], TP.rink[1], TP.rink[3]);

  /* the craters of the Moon and of Mercury: a place on the sphere, a size */
  const POCKS = {};
  function pocksOf(name) {
    if (POCKS[name]) return POCKS[name];
    const R = rng(name === 'moon' ? 21 : 34), a = [];
    for (let i = 0; i < 420; i++) { const z = R() * 2 - 1, f = R() * TAU, q = Math.sqrt(1 - z * z), k = R(); a.push(q * Math.sin(f), z, q * Math.cos(f), 0.012 + 0.085 * k * k * k * k + 0.02 * R()); }
    return (POCKS[name] = Float32Array.from(a));
  }
  /** craters over an orb drawn with the same o: the near wall in shade, the far one lit */
  function pocks(g, cx, cy, r, name, o) {
    const Q = pocksOf(name), C = o.k2 > 0.5 ? o.C2 : chart(name).C, L = o.light || SUN, f = (o.lon || 0) * RAD, cf = Math.cos(f), sf = Math.sin(f);
    const ct = Math.cos(o.tilt || 0), st = Math.sin(o.tilt || 0), cr = Math.cos(o.roll || 0), sr = Math.sin(o.roll || 0);
    for (let i = 0; i < Q.length; i += 4) {
      const R = Q[i + 3] * r; if (R < 1.1) continue;
      const ux = Q[i] * cf - Q[i + 2] * sf, zz = Q[i] * sf + Q[i + 2] * cf, yy = Q[i + 1], uy = yy * ct - zz * st, nz = yy * st + zz * ct;
      if (nz < 0.07) continue;
      const nx = ux * cr - uy * sr, ny = ux * sr + uy * cr, X = cx + nx * r, Y = cy - ny * r;
      if (X < -R || Y < -R || X > g.W + R || Y > g.H + R) continue;
      const lv = (nx * L[0] + ny * L[1] + nz * L[2]) * 2.7 + 0.72; if (lv < 0.25) continue;
      const d = Math.sqrt(nx * nx + ny * ny) || 1, ax = nx / d, ay = -ny / d, thin = 1 / Math.max(0.1, nz), RR = 1 / R;
      for (let y = Math.max(0, Math.ceil(Y - R)); y <= Math.min(g.H - 1, Y + R); y++) for (let x = Math.max(0, Math.ceil(X - R)); x <= Math.min(g.W - 1, X + R); x++) {
        const dx = x - X, dy = y - Y, a = (dx * ax + dy * ay) * thin, b = dy * ax - dx * ay, q = Math.sqrt(a * a + b * b) * RR;
        if (q > 1) continue;
        const side = (dx * L[0] - dy * L[1]) * RR * (1 + (thin - 1) * 0.3), k = q > 0.74 ? side * 1.7 + 0.35 : -side * 1.9 - 0.5;
        const v = Math.floor(lv + k + at4(x, y));
        g.buf[y * g.W + x] = C[v < 0 ? 0 : v > 3 ? 3 : v];
      }
    }
  }

  const HEAT = ramp(P.flameDeep, FL[0], FL[1], FL[2], FL[3], FL[4], FL[5]);
  /** the Sun as art.sun draws it, at any size */
  function star(g, cx, cy, r, t) {
    cx = Math.round(cx); cy = Math.round(cy);
    const R = Math.round(r * 2.1), pulse = 0.06 * Math.sin(t * 1.3), W = g.W;
    for (let y = Math.max(0, cy - R), y1 = Math.min(g.H, cy + R + 1); y < y1; y++) for (let x = Math.max(0, cx - R), x1 = Math.min(W, cx + R + 1); x < x1; x++) {
      const dx = x - cx, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy) / r;
      if (d > 2.1) continue;
      if (d <= 1.04) { const n = vn((dx + t * 2) / 4 + 40, dy / 4 + 40); g.buf[y * W + x] = d > 0.93 ? HEAT[4] : d > 0.76 || (n > 0.68 && d > 0.25) ? HEAT[5] : HEAT[6]; continue; }
      const a = turn(dy, dx) * TAU, ray = 0.16 * Math.sin(a * 7 + t * 0.35) + 0.1 * Math.sin(a * 12 - t * 0.5);
      const k = (1 - (d - 1) / (1.02 + ray + pulse)) * 3.4 - 0.55 + at4(x, y);
      if (k >= 1) g.buf[y * W + x] = HEAT[Math.max(0, Math.min(3, Math.floor(k)) - (d > 1.55 ? 1 : 0))];
    }
  }

  /** and as space-mercury.js draws it, near and with no air before it */
  function glare(g, cx, cy, r) {
    cx = Math.round(cx); cy = Math.round(cy);
    const R = Math.round(r * 2.45);
    for (let y = Math.max(0, cy - R), y1 = Math.min(g.H, cy + R + 1); y < y1; y++) for (let x = Math.max(0, cx - R), x1 = Math.min(g.W, cx + R + 1); x < x1; x++) {
      const dx = x - cx, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy) / r; let v;
      if (d <= 1.02) v = 6.7 - Math.pow(d, 6) * 2.3 - Math.max(0, vn(dx / 3.4 + 60, dy / 2.6 + 60) * 0.6 + vn(dx / 1.9 + 60, dy / 1.7 + 60) * 0.4 - 0.5) * (1.6 + d * 2) + at4(x, y) * 0.6;
      else {
        const a = turn(dy, dx) * TAU;
        v = Math.pow(Math.max(0, 1 - (d - 1) / (1.3 + 0.09 * Math.sin(a * 11) + 0.07 * Math.sin(a * 19) + 0.07 * Math.sin(a * 5 + 1))), 1.3) * 5.3 - 0.96 + at4(x, y);
        if (v < 0) continue;
      }
      g.buf[y * g.W + x] = HEAT[clamp(Math.floor(v), 0, d > 1.02 ? 4 : 6)];
    }
  }

  /* --------------------------------------------------------------- clouds */
  const sheet = (w, h) => ({ w, h, d: new Uint8Array(w * h) });
  /** one ball of vapour, classes 1 (its foot) .. 5 (where the light falls): mean its middle tone, amp how round it is; the sheet wraps in x */
  function puff(D, cx, cy, rx, ry, mean, amp) {
    const w = D.w; cx = Math.round(cx) + w * 4; cy = Math.round(cy);
    for (let y = Math.max(0, Math.ceil(cy - ry)), y1 = Math.min(D.h - 1, Math.floor(cy + ry)); y <= y1; y++) {
      const v = (y - cy) / ry, hw = Math.floor(rx * Math.sqrt(1 - v * v)), row = y * w;
      for (let x = -hw; x <= hw; x++) {
        const X = (cx + x) % w, k = mean - (x / rx * 0.9 + v * 1.7) * amp + (at4(X, y) - 0.5) * 0.95;
        D.d[row + X] = k < 1 ? 1 : k > 5 ? 5 : k | 0;
      }
    }
  }
  /** how wide a sheet has to be */
  const wide = W => Math.ceil((W + 40) / 4) * 4;
  /** a bank of cloud, w x h: billows from its crest down to a ragged foot, each before the one above, in great soft
      masses of light and shade. o = { lump, long (how drawn out), holes } */
  function bank(w, h, seed, o) {
    const D = sheet(w, h), R = rng(seed), lump = o.lump || 11, long = o.long || 1.25, holes = o.holes || 0, cell = w / 8;
    const crest = x => lump * (1.3 + 0.9 * Math.sin(x / w * TAU * 3 + seed) + 0.6 * Math.sin(x / w * TAU * 7 + seed * 2.3));
    for (let y = lump * 0.8; y < h - lump * 0.7; y += lump * 0.6) for (let x = 0; x < w; x += lump * long * 0.95) {
      const z = R(), r = lump * (z < 0.2 ? 1.25 : 0.45 + z * 0.6), px = x + (R() - 0.5) * lump * long, foot = h - 1 - r - lump * 1.5 * vn(px / w * 16 + 5, seed, 15), py = Math.max(r + 1, Math.min(foot, y + (R() - 0.5) * lump * 0.7)), top = py - crest(px);
      const gap = holes ? (vn(px / w * 16 + seed, py / lump / 2.2, 15) - holes) * 7 : 1;
      if (top < 0 || gap < 0) continue;
      const edge = clamp(1 - top / (lump * 2), 0, 1), mass = vn(px / cell + 8, py / cell / 0.62 + seed, 7) * 0.65 + vn(px / cell * 2 + 3, py / cell * 3 + seed, 15) * 0.35;
      const n = Math.min(1, 0.45 + gap); puff(D, px, py, r * long * n, r * n, 3.35 + (mass - 0.5) * 4 + edge * 0.7 - 1.7 * Math.pow(py / h, 3), 0.55 + 0.5 * edge);
    }
    return D;
  }
  /** lay a sheet at (x, y) in the colours C (by class); glow: { x, y, r, C } what stands near a light (the crests catch it from farther off); thin: 0..1 of it */
  function deck(g, D, x, y, C, glow, thin) {
    const W = g.W, w = D.w, x0 = ((Math.round(x) % w) + w) % w; y = Math.round(y);
    for (let Y = Math.max(0, y), y1 = Math.min(g.H, y + D.h); Y < y1; Y++) {
      const row = (Y - y) * w, o = Y * W; let s = w - x0; if (s >= w) s -= w;
      for (let X = 0; X < W; X++) {
        const k = D.d[row + s]; if (++s === w) s = 0;
        if (!k || (thin < 1 && at4(X, Y) >= thin)) continue;
        if (glow) { const dx = (X - glow.x) / glow.r, dy = (Y - glow.y) / glow.r, q = 0.73 + k * 0.14 - dx * dx - dy * dy; if (q > at4(X, Y)) { g.buf[o + X] = glow.C[k]; continue; } }
        g.buf[o + X] = C[k];
      }
    }
  }
  const tones = (...a) => Uint32Array.from([0].concat(ramp(...a)));
  const VAPOUR = {
    night: tones(LN[5], SL[2], SL[3], SL[5], SL[6]), dusk: tones(LD[1], LD[2], LD[3], LD[4], LD[5]), day: tones(LY[1], LY[2], LY[3], LY[4], LY[5]),
    lit: tones(LD[1], LD[2], LD[3], FL[3], FL[4]), hot: tones(FL[1], FL[2], FL[3], FL[4], FL[5]),
    venus: tones(WD[2], SK[0], SK[1], SK[2], SK[3]), venusLow: tones(PL[2], WD[2], SK[0], SK[1], SK[2]),
    pale: tones(WD[3], SK[1], SK[2], SK[3], P.white), rust: tones(WD[1], WD[2], WD[3], SK[0], SK[1]),
    mars: tones(WD[1], WD[2], LD[4], SK[1], SK[2]), storm: tones(PL[1], PL[2], WD[2], WD[3], SK[0]),
    ice: tones(TP.rink[1], TP.rink[2], TP.rink[3], LY[4], LY[5]), sea: tones(LN[5], LY[0], LY[1], LY[2], LY[4]), deep: tones(LN[3], LN[5], LN[6], LY[0], LY[1]),
    moon: tones(PL[2], PL[4], PL[5], PL[6], PL[7]), grey: tones(SL[2], SL[4], SL[5], SL[7], SL[8])
  };
  /** a puff straight on the frame, thinned by the dither */
  function vapour(g, cx, cy, rx, ry, C, thin) {
    cx = Math.round(cx); cy = Math.round(cy);
    for (let y = Math.max(0, Math.ceil(cy - ry)), y1 = Math.min(g.H - 1, Math.floor(cy + ry)); y <= y1; y++) {
      const v = (y - cy) / ry, hw = Math.floor(rx * Math.sqrt(1 - v * v));
      for (let x = Math.max(0, cx - hw), x1 = Math.min(g.W - 1, cx + hw); x <= x1; x++) {
        const b = at4(x, y); if (b >= thin) continue;
        const k = 3.2 - (x - cx) / rx * 1.1 - v * 1.9 + (b - 0.5) * 0.9;
        g.buf[y * g.W + x] = C[k < 1 ? 1 : k > 5 ? 5 : k | 0];
      }
    }
  }

  /* --------------------------------------------------- skies and pictures */
  /** a sky in the steps of L (its first is the darkest): v(y) says how far along; under 0 it opens on the stars */
  function ladder(g, L, v, stars, y0) {
    const W = g.W, b = g.buf, n = L.length - 1;
    for (let y = Math.max(0, Math.round(y0 || 0)); y < g.H; y++) {
      const q = v(y), o = y * W;
      if (q <= -1 && stars) { b.set(stars.subarray(o, o + W), o); continue; }
      const c0 = Math.floor(q), f = q - c0, a = c0 < 0 ? -1 : c0 > n ? n : c0, d = a + 1 > n ? n : a + 1, r = (y & 3) << 2;
      for (let x = 0; x < W; x++) { const k = f + B16[(x & 3) | r] >= 1 ? d : a; b[o + x] = k < 0 ? (stars ? stars[o + x] : L[0]) : L[k]; }
    }
  }
  /** a picture moved down dy rows; over its top edge its own top goes on, mirrored and blown aslant (or the eye finds
      the mirror), and thins out in rags over `more` rows */
  function lay(g, pic, dy, more) {
    const W = g.W, H = g.H, b = g.buf; dy = Math.round(dy); more = Math.round(more || 0);
    for (let y = Math.max(0, dy - more); y < H; y++) {
      const s = y - dy;
      if (s >= 0) { b.set(pic.subarray(s * W, s * W + W), y * W); continue; }
      const k = 1 + s / more, o = (-s - 1) * W, by = Math.round((-s - 1) * 1.3);
      if (o < pic.length) for (let x = 0; x < W; x++) if (at4(x, y) < k * 1.8 - vn(x / 26, s / 6 + 40) * 0.8) b[y * W + x] = pic[o + (x + by < W ? x + by : 2 * W - 1 - x - by)];
    }
  }
  const fold = (d, n) => { d %= n * 2; return d < n ? d : n * 2 - 1 - d; };
  /** take a thing out of a picture: into its box grows what stands close by on either side (above and below it: up), to
      and fro, and the two run into each other (lean 1: all of it from the far side, -1: from the near one) */
  function erase(pic, W, H, x0, y0, x1, y1, up, lean) {
    x0 = Math.floor(x0); x1 = Math.ceil(x1); y0 = Math.floor(y0); y1 = Math.ceil(y1);
    const step = up ? W : 1, end = up ? H : W, a0 = up ? y0 : x0, a1 = up ? y1 : x1;
    for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
      const p = up ? y : x, a = a0 - 1 - fold(p - a0, 14), b = a1 + 1 + fold(a1 - p, 14), far = (p - a0) / (a1 - a0) + (vn(x / 9, y / 7) - 0.5) * 0.5 + (at4(x, y) - 0.5) * 0.6 + (lean || 0) > 0.5;
      pic[y * W + x] = pic[y * W + x + (clamp((far && b < end) || a < 0 ? b : a, 0, end - 1) - p) * step];
    }
    return pic;
  }
  /** an order in which pixels come clear, 0..1: like mist, thinner in one place than in another */
  function mist(x, y) { const n = (vn(x / 34, y / 20) * 0.6 + vn(x / 13 + 7, y / 9 + 3) * 0.4 - 0.5) * 1.9 + 0.5; return (n < 0 ? 0 : n > 0.999 ? 0.999 : n) * 0.42 + at4(x, y) * 0.58; }
  /** a picture coming through the mist, from row y0 to y1: k how much of it; where it is 0, what is there stays */
  function through(g, pic, k, y0, y1) {
    if (k <= 0) return;
    const W = g.W;
    for (let y = Math.max(0, y0); y < Math.min(g.H, y1); y++) for (let x = 0, i = y * W; x < W; x++, i++) if (pic[i] && (k >= 1 || mist(x, y) < k)) g.buf[i] = pic[i];
  }

  /** streaks of air going by: D px so far, len long, falling (rising where D is under 0), or sideways */
  function rush(g, n, seed, D, len, C, side) {
    const span = (side ? g.W : g.H) * 1.6;
    if (len < 2) return;
    for (let i = 0; i < n; i++) {
      const a = Math.floor(hash(i, seed, 1) * (side ? g.H : g.W)), k = 0.7 + hash(i, seed, 2) * 0.9, p = (((hash(i, seed, 3) * span + D * k) % span) + span) % span - span * 0.2, l = Math.max(1, Math.round(len * k)), c = C[i % C.length];
      if (side) g.r(p, a, l, 1, c); else g.r(a, p, 1, l, c);
    }
  }

  /* -------------------------------------------------------------- his ship */
  let FLEET = null;
  V6.on('look', () => { FLEET = null; });
  /** the ship standing, at a few sizes, with him in it or empty; the small ones are the big one with rows and columns left out, and a new outline */
  function fleet(face) {
    if (!FLEET) FLEET = {};
    if (FLEET[face]) return FLEET[face];
    const big = V6.make(46, 76, s => SH.draw(s, 23, 71, { face })), ink = col(INK), bare = V6.make(46, 76, s => { for (let i = 0; i < s.buf.length; i++) s.buf[i] = big.buf[i] === ink ? 0 : big.buf[i]; });
    const cut = k => { const w = Math.ceil(46 * k / 2) * 2 + 1, h = Math.ceil(76 * k / 2) * 2 + 1; return V6.outlined(V6.make(w, h, s => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) s.buf[y * w + x] = bare.get(23 + (x - (w >> 1)) / k, 38 + (y - (h >> 1)) / k); }), INK); };
    return (FLEET[face] = [{ k: 1, s: big }].concat([0.8, 0.64, 0.5, 0.4, 0.31].map(k => ({ k, s: cut(k) }))));
  }
  /** the exhaust, from (x, y) toward ang, len long and w wide, cooling as ship.flame does */
  function jet(g, x, y, ang, len, w, t) {
    const c = Math.cos(ang), s = Math.sin(ang), R = Math.ceil(w), x0 = Math.floor(Math.min(x, x + c * len) - R), x1 = Math.ceil(Math.max(x, x + c * len) + R), y0 = Math.floor(Math.min(y, y + s * len) - R), y1 = Math.ceil(Math.max(y, y + s * len) + R);
    for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) {
      const dx = X - x, dy = Y - y, a = (dx * c + dy * s) / len; if (a < 0 || a > 1) continue;
      const half = (w / 2) * (1 - a * a) * (0.8 + 0.35 * Math.sin(a * 9 - t * 30)), q = Math.abs(dy * c - dx * s) / Math.max(0.6, half), v = a * 3.2 + q * 1.9 + at4(X & 1023, Y & 1023) * 1.2 - 0.6;
      if (q > 1.05 || v > 5.6) continue;
      g.p(X, Y, FIRE[5 - clamp(Math.floor(v), 0, 5)]);
    }
  }
  const BED = new V6.Surface(46, 112);
  /** the ship on its side as Uranus and Neptune draw it: standing in a frame of its own, laid over column for row */
  function lying(g, x, y, f, t, face) {
    BED.buf.fill(0); SH.draw(BED, 23, 70, { face, flame: f, t });
    x = Math.round(x) - 37; y = Math.round(y) - 23;
    for (let v = 0; v < 112; v++) for (let u = 0; u < 46; u++) { const c = BED.buf[v * 46 + u]; if (c) g.p(x + v, y + u, c); }
  }
  /** his ship, `size` px from nose to tail, its middle at (x, y), its nose toward ang. o = { flame, t, outline, face (false: he
      is not in it), door (open: only as it stands, at 66 px) } */
  function rocket(g, x, y, ang, size, o) {
    o = o || {};
    const t = o.t || 0, f = o.flame || 0, M = Math.max(size, 20) + 30, face = o.face !== false;
    if (x < -M || y < -M || x > g.W + M || y > g.H + M) return;
    if (size < 7) { g.p(x, y, WHITE); if (size > 3) { g.p(x - 1, y, FIRE[4]); g.p(x + 1, y, FIRE[4]); g.p(x, y - 1, FIRE[4]); g.p(x, y + 1, FIRE[4]); } return; }
    if (size < 17) { SH.mini(g, x, y, ang, { flame: f, t, outline: o.outline }); return; }
    if (size === 66 && ang === PI) { lying(g, x, y, f, t, face); return; }
    if (size === 66 && ang === UP) { SH.draw(g, Math.round(x), Math.round(y) + 33, { face, door: o.door, flame: f, t, outline: o.outline }); return; }   // as it stands on a landing
    const Q = fleet(face), k = size / 66; let b = Q[0];
    for (const q of Q) if (Math.abs(q.k - k) < Math.abs(b.k - k)) b = q;
    if (f > 0) jet(g, x - Math.cos(ang) * 27 * b.k, y - Math.sin(ang) * 27 * b.k, ang + PI, (8 + 26 * f) * b.k * (0.88 + 0.12 * Math.sin(t * 41)), 10 * b.k, t);
    N.spin(g, b.s, x, y, ang + PI / 2, { outline: o.outline });
  }
  /** air on fire before a thing that falls toward ang: a bright bow and long tatters. k: 0..1 how hot, s: its size */
  function plasma(g, x, y, ang, k, t, s) {
    if (k <= 0) return;
    const c = Math.cos(ang), q = Math.sin(ang), F = s * 0.62, B = s * 2.3, R = Math.ceil(B);
    for (let Y = Math.max(0, Math.floor(y - R)), y1 = Math.min(g.H - 1, y + R); Y <= y1; Y++) for (let X = Math.max(0, Math.floor(x - R)), x1 = Math.min(g.W - 1, x + R); X <= x1; X++) {
      const dx = X - x, dy = Y - y, a = dx * c + dy * q, b = dy * c - dx * q;
      if (a > F || a < -B) continue;
      const shell2 = F - a, wide = Math.sqrt(shell2 * s * 0.62) + 0.5, e = Math.abs(b) / wide;      // a parabola round the nose
      if (e > 1) continue;
      const tail = a < 0 ? 1 + a / B : 1, lick = vn(b / 2.4 + 50, a / 17 + t * 24);
      const v = k * (8.5 * Math.exp(-shell2 / (s * 0.27)) + (1.7 + 3.4 * e * e * e) * Math.pow(tail, 1.4) * (0.45 + 0.95 * lick)) - (1 - tail) * 1.5 + at4(X, Y) - 0.5;
      if (v >= 1) g.buf[Y * g.W + X] = HEAT[v > 6 ? 6 : v | 0];
    }
  }

  /* --------------------------------------------------------- landing gear */
  /** dust rolling out along the ground both ways from (x, y): k 0..1 over its life, span px at the end */
  function dust(g, x, y, k, span, C, o) {
    const flat = o && o.flat || 0.7, n = o && o.n || 34, big = o && o.big || 1;
    for (let i = 0; i < n; i++) {
      const born = hash(i, 1, 41) * 0.42, q = (k - born) / (1 - born); if (q <= 0 || q >= 1) continue;
      const far = span * (0.18 + 0.82 * hash(i, 2, 41)) * out(q, 2.4), r = (4 + 9 * hash(i, 3, 41)) * (0.45 + 0.9 * q) * big, up = (5 + 15 * hash(i, 4, 41)) * Math.sin(q * PI * 0.8) * (flat + 0.2) * big;
      vapour(g, x + (i & 1 ? far : -far), y - up - r * flat * 0.4, r * 1.35, Math.max(1.5, r * flat), C, q > 0.55 ? (1 - q) / 0.45 : 1.1);
    }
  }
  /** where no air holds it up, dust runs out flat along the ground, in rays, and grains fly in arcs: k 0..1, span px at the end */
  function spray(g, x, y, k, span, C) {
    if (k <= 0 || k >= 1) return;
    const R = span * out(k, 2.2), left = Math.pow(1 - k, 1.5), W = g.W;
    for (let Y = Math.max(0, Math.round(y - Math.min(16, R / 5))), y1 = Math.min(g.H - 1, y + R / 5); Y <= y1; Y++) for (let X = Math.max(0, Math.round(x - R)), x1 = Math.min(W - 1, x + R); X <= x1; X++) {
      const dx = X - x, dy = (Y - y) * 5, d = Math.sqrt(dx * dx + dy * dy), q = d / R; if (q > 1) continue;
      const a = turn(dy, dx), v = left * ((1 - q) * (2.9 * vn(a * 160 + 96, d / 80 - k * 6) + 1.5 * vn(a * 32 + 64, d / 30 - k * 12) - 1.5) + Math.max(0, 0.7 - d / 26)); if (v < at4(X, Y) + 0.04) continue;
      g.buf[Y * W + X] = C[v > 1 ? 5 : v > 0.6 ? 4 : 3];
    }
    for (let i = 0; i < 90; i++) {
      const born = hash(i, 1, 43) * 0.4, q = (k - born) / (1 - born); if (q <= 0 || q >= 1) continue;
      const v = 0.25 + 0.75 * hash(i, 2, 43), z = hash(i, 3, 43), X = x + (i & 1 ? 1 : -1) * span * 0.8 * v * q, Y = y - 4 * (6 + 30 * z * z) * q * (1 - q) * v;
      g.p(X, Y, C[3 + i % 3]); if (z > 0.6) g.p(X + 1, Y, C[3]);
    }
  }

  /* ------------------------------------------------------- over the Earth */
  /** the picture space-earth.js draws: where its things are, asked of it or laid out as it lays them out */
  function earthView(F) {
    const W = F.W, H = F.H, s = shell(), on = here() === 'earth', l = s ? s._lo() : { top: 20, bot: H - 4, tall: H > W, mx: W >> 1, my: (H + 16) >> 1, fh: H - 24 };
    const G = on ? rectOf('earth') : null, Q = N.globeAt(Object.assign({ W, H }, l)), R = G ? G.w / 2 : Q.R, e = G ? mid(G) : Q;
    const sun = on && rectOf('solar'), moon = on && rectOf('moon'), him = on && seat('me'), st = on && s._cur().inst._st;
    const E = { x: e.x, y: e.y, R, a: Math.min(R * 2.05, W / 2 - 9), b: R * (l.tall ? 0.62 : 0.42), lon: st ? st.lon : -62, turn: st ? st.clock * 1.4 : 0 };
    E.sun = sun ? Object.assign(mid(sun), { r: sun.w / 2 }) : { x: W - 34, y: l.top + 26, r: 9 };
    E.moon = moon ? Object.assign(mid(moon), { r: moon.w / 2 }) : { x: e.x + R * 1.7, y: e.y + R * 0.4, r: Math.max(5, Math.round(R * 0.14)) };
    const dx = E.moon.x - e.x, dy = E.moon.y - e.y; E.moon.front = dx * Math.sin(0.22) + dy * Math.cos(0.22) > 0;
    E.him = him || Q.him;
    return E;
  }
  const GLOBE = { tilt: 0.38, roll: -0.14 };
  function globe(g, E, x, y, r, o) {
    o = o || {};
    const lon = E.lon + (o.lon || 0);
    if (r === E.R && !o.lon) { A.ball(g, x, y, r, A.tex('earth'), lon, { tilt: GLOBE.tilt, roll: GLOBE.roll, light: SUN, clouds: A.tex('clouds'), cloudLon: lon - E.turn, air: true }); return; }   // at rest it is the scene's own, to the pixel
    if (r > E.R * 1.6) rim(g, x, y, r, Math.min(7, 1 + r / 90), o.light || SUN, AIR);
    orb(g, x, y, r, chart('earth'), { lon, tilt: GLOBE.tilt + (o.tilt || 0), roll: GLOBE.roll + (o.roll || 0), light: o.light, over: r > 7 ? chart('clouds') : null, overLon: lon - E.turn });
    if (r <= E.R * 1.6 && r > 7) rim(g, x, y, r, 1, o.light || SUN, AIR);
  }
  const CT = Math.cos(-0.22), ST = Math.sin(-0.22);
  /** the Moon's path in dots, the half behind the globe or before it; k: how much of it is drawn yet */
  function path(g, E, front, k) {
    for (let i = 0; i < 90 * k; i++) {
      const a = i / 90 * TAU, u = Math.cos(a) * E.a, v = Math.sin(a) * E.b, x = E.x + u * CT - v * ST, y = E.y + u * ST + v * CT;
      if ((Math.sin(a) > 0) === front && (front || Math.hypot(x - E.x, y - E.y) > E.R + 1)) g.p(x, y, front ? LN[6] : LN[4]);
    }
  }
  const luna = (g, x, y, r) => A.ball(g, x, y, r, A.tex('moon'), 20, { light: SUN });
  /** the whole view but him, at rest: what a film draws until his ship has brought him */
  function overEarth(g, E, t, o) {
    const m = o && o.moon || E.moon, s = o && o.sun || E.sun, r = o && o.r || E.R, k = o && o.path !== undefined ? o.path : 1;
    if (!(o && o.bare)) A.sky(g.W, g.H).draw(g, t);
    star(g, s.x, s.y, s.r, t);
    if (k > 0) path(g, E, false, k);
    const front = E.moon.front && (m === E.moon || Math.hypot(m.x - E.moon.x, m.y - E.moon.y) < 4);      // on its way it goes round the back
    if (!front) luna(g, m.x, m.y, m.r);
    globe(g, E, o && o.x || E.x, o && o.y || E.y, r, o);
    if (k > 0) path(g, E, true, k);
    if (front) luna(g, m.x, m.y, m.r);
  }
  /** he is where the scene has him now (he drifts a little) */
  function follow(E) { E.him = here() === 'earth' && seat('me') || E.him; }
  const COME = 250, OUTS = 520, HATCH = 130;                              // ms: how much longer a film is for him to get in, how long he takes to get out, how long the door is lit before he does
  /** a film's sound, which waits until he is in */
  const cue = (F, name) => { if (!F.S.cue) { F.S.cue = true; if (V6.sound && V6.sound.play) V6.sound.play(name, { delay: COME / 1000 }); } };
  /** the end of every film to the Earth, q ms from the moment he is out (under 0: before it): the ship hovers where he will
      be with its door lit, then it is empty and he is before it, and it goes off behind him. From q = 0 on the scene shows him:
      what is drawn here is that same picture of him, over the hull */
  function dropOff(g, E, q, t) {
    const h = E.him;
    if (q < 0) { rocket(g, h.x, h.y, UP, 66, { flame: 0.22, t, door: q > -HATCH }); return; }
    const k = seg(q, 120, OUTS - 20), e = wind(k, 0.35), far = Math.min(h.y + 60, 230), size = lerp(66, 9, out(seg(k, 0.35, 1), 1.3));
    if (k >= 1) return;
    rocket(g, h.x + e * far * 0.42, h.y - e * far, turnTo(UP, UP + 0.4, soft(k)), size, { flame: 0.22 + 0.78 * seg(q, 70, 150), t, face: false, door: k <= 0 });
    if (N.seen && Math.hypot(N.seen.x - h.x, N.seen.y - h.y) < 9) N.spin(g, N.seen.s, N.seen.x, N.seen.y, N.seen.a);
  }
  /** what the ship finds when it comes for him: the picture (S.clean) without him, and him (S.him), as the scene drew him last */
  function pickUp(F) {
    const S = F.S;
    if (S.clean) return S.clean;
    const E = S.E, W = F.W, H = F.H, c = S.clean = F.old.slice(), v = new V6.Surface(W, H), m = new V6.Surface(W, H), n = N.seen;
    overEarth(v, E, V6.t);
    S.him = n && Math.hypot(n.x - E.him.x, n.y - E.him.y) < 9 ? n : null;
    if (S.him) N.spin(m, n.s, n.x, n.y, n.a, { outline: P.cream }); else m.ell(E.him.x, E.him.y, 24, 32, P.cream);
    for (let i = 0; i < c.length; i++) if (m.buf[i]) c[i] = v.buf[i];
    return c;
  }
  /** and how it comes, k 0..1: up from under the frame, empty, and behind him; its door is lit, he is in it, the door shuts */
  function comeFor(g, F, k, t) {
    const S = F.S, h = S.E.him, e = out(seg(k, 0, 0.58), 2.4), aboard = k >= 0.74;
    g.buf.set(S.clean);
    rocket(g, h.x - (1 - e) * 26, lerp(g.H + 60, h.y, e), e < 1 ? UP + (1 - e) * 0.3 : UP, 66, { flame: 0.9 - 0.68 * seg(k, 0, 0.6), t, face: aboard, door: k > 0.55 && k < 0.88 });
    if (!aboard && S.him) N.spin(g, S.him.s, S.him.x, S.him.y, S.him.a);
  }

  /* ---------------------------------------------------- the pond's own sky */
  const TOP = { night: { L: ramp(LN[0]), h: 0.15 }, dusk: { L: ramp(LN[0], LN[1], LN[2], LD[0]), h: 0.9 }, day: { L: ramp(LN[0], LN[1], LN[2], LN[3], LN[4], LN[5], LN[6], LY[0]), h: 1.5 } };
  /** the air over the pond, the same going up and coming down: D px of it lie between the pond's top edge and ours */
  function column(W, H) {
    const sky = VAPOUR[V6.sky] ? V6.sky : 'night', w = wide(W), low = W * 1.3 > H;
    return {
      sky, top: TOP[sky], C: VAPOUR[sky], stars: A.sky(W, H).buf,
      list: [
        { s: null, make: () => bank(w, 38, 5, { lump: 6, long: 1.7, holes: 0.5 }), alt: 0.42 * H, p: 0.8, vx: 3 },
        { s: null, make: () => bank(w, Math.round(H * (low ? 0.8 : 0.5)), 8, { lump: 11 }), alt: 1.3 * H, p: 1.05, vx: -4 },
        { s: null, make: () => bank(w, Math.round(H * (low ? 0.5 : 0.3)), 13, { lump: 17, long: 1.4, holes: 0.34 }), alt: 1.62 * H, p: 1.6, vx: 6, near: true }
      ]
    };
  }
  /** its clouds, one bank a frame */
  function gather(K) { for (const c of K.list) if (!c.s) { c.s = c.make(); return; } }
  function columnSky(g, K, D) {
    const H = g.H, n = K.top.L.length - 1, h = K.top.h * H;
    ladder(g, K.top.L, y => { const a = D - y; return a < h ? n * (1 - Math.max(0, a) / h) : -(a - h) / (0.4 * H); }, K.stars);
  }
  function columnClouds(g, K, D, near, t, glow) {
    for (const c of K.list) if (c.s && !!c.near === near) deck(g, c.s, c.vx * t, (D - c.alt) * c.p, K.C, glow, 1);
  }

  const FLASH = { night: ramp(LD[1], LD[2], LD[3], FL[3], FL[4]), dusk: ramp(LD[2], LD[3], LD[4], FL[4], FL[5]), day: ramp(LY[4], LY[5], FL[5]) };
  /** a light on the pond's sky (its colours: set), which it can only make brighter */
  function shine(g, cx, cy, rx, ry, C, k, set) {
    const W = g.W, n = C.length;
    for (let y = Math.max(0, cy - ry), y1 = Math.min(g.H - 1, cy + ry); y <= y1; y++) for (let x = Math.max(0, cx - rx), x1 = Math.min(W - 1, cx + rx); x <= x1; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, d = 1 - Math.sqrt(dx * dx + dy * dy); if (d <= 0) continue;
      const b = Math.floor(Math.pow(d, 1.4) * n * k + at4(x, y)), c = g.buf[y * W + x], c1 = C[Math.min(b, n) - 1];
      if (b > 0 && set.has(c) && lum(c1) > lum(c)) g.buf[y * W + x] = c1;
    }
  }
  /** the row where the trees close and the sky is over (set: its colours) */
  function shore(pic, W, H, set) {
    for (let y = Math.round(H * 0.4); y < H; y++) { let n = 0; for (let x = 0; x < W; x++) if (set.has(pic[y * W + x])) n++; if (n < W * 0.3) return y; }
    return Math.round(H * 0.6);
  }
  /** the sky of the pond (its colours: set) without the moon at m: what is in the way there, the name, stays */
  function moonless(old, W, H, m, set) {
    const pic = old.slice(), mx = Math.round(m.x), my = Math.round(m.y);
    for (let y = Math.max(0, my - 19); y < Math.min(H, my + 20); y++) for (let x = Math.max(0, mx - 19); x < Math.min(W, mx + 20); x++) {
      if (!set.has(old[y * W + x]) && Math.hypot(x - mx, y - my) > 7) continue;
      let q = x - 40; while (q >= 0 && !set.has(old[y * W + q])) q -= 4;
      if (q >= 0) pic[y * W + x] = old[y * W + q];
    }
    return pic;
  }

  /* ====================================================== pond and Earth */
  N.film('pond>earth', { ms: 1892 + OUTS, open: 1892 / (1892 + OUTS), sound: 'film.launch', draw(g, v, F) {
    const { W, H, S } = F, on = landed(F), t = V6.t, now = v * (1892 + OUTS), u = now / 2200;
    if (!S.K) {
      S.K = column(W, H); S.m = F.rect ? { x: Math.floor(mid(F.rect).x), y: Math.floor(mid(F.rect).y) } : { x: W - 46, y: 40 }; S.set = new Set(P.ladder[S.K.sky].map(col));
      S.shore = shore(F.old, W, H, S.set); S.old = moonless(F.old, W, H, S.m, S.set); S.me = onPond();                           // the moon he clicked stays up while the pond falls away
    } else gather(S.K);
    if (on && (!S.E || u < 0.3)) S.E = earthView(F);
    if (on) warm('earth', 'clouds');                                       // by then the scene has made the Earth's texture
    const E = S.E, K = S.K;
    if (on && E) follow(E);
    if (now >= 1892 && E) { dropOff(g, E, now - 1892, t); return; }
    /* the camera: a dip, then up and up, and still at the end */
    const k = seg(u, 0.07, 0.76), D = -4 * Math.sin(PI * seg(u, 0, 0.11)) + 3.3 * H * soft(Math.pow(k, 0.94));
    const kg = seg(u, 0.42, 0.8), fire = { x: 0, y: 0, r: 58, C: VAPOUR.lit };
    columnSky(g, K, D);
    if (kg > 0 && E) {
      /* the Sun comes up over the edge of the Earth, and the edge becomes a globe */
      const r = Math.round(expo(H * 4.5, E.R, soft(kg))), top = lerp(H + 24, E.y - E.R, over(out(kg, 1.5), 0.5)), cx = lerp(W * 0.5, E.x, soft(kg)), ks = soft(seg(u, 0.52, 0.8));
      const m = mix(S.m, E.moon, soft(seg(u, 0.5, 0.8))), mr = Math.round(lerp(5, E.moon.r, soft(seg(u, 0.5, 0.8))));
      const sx = lerp(cx + W * 0.24, E.sun.x, ks), dx = Math.min(r, Math.abs(sx - cx)), sun = { x: sx, y: lerp(top + r - Math.sqrt(r * r - dx * dx) + 9 - 14 * seg(u, 0.44, 0.52), E.sun.y, ks), r: E.sun.r };
      overEarth(g, E, t, { bare: true, sun, moon: { x: m.x, y: m.y, r: mr }, x: cx, y: top + r, r: kg >= 1 ? E.R : r, lon: -26 * (1 - soft(kg)), tilt: -0.8 * (1 - soft(kg)), path: seg(u, 0.74, 0.85) });
    } else V6.fx.moon(g, S.m.x, S.m.y, { r: 5, phase: 'full', sky: K.sky });
    if (D < H) {
      const shake = u > 0.03 && u < 0.2 ? Math.round((hash(Math.floor(F.t * 30), 1, 3) - 0.5) * 2.4) : 0, dy = Math.round(D);
      /* its own sky moves with the pond, but for the moon, which is too far off to move */
      for (let y = Math.max(0, dy); y < H; y++) for (let x = 0; x < W; x++) g.buf[y * W + x] = S.old[Math.min(H - 1, y - dy) * W + clamp(x + shake, 0, W - 1)];
      if (dy < 0) for (let y = H + dy; y < H; y++) g.buf.copyWithin(y * W, (2 * (H + dy) - 1 - y) * W, (2 * (H + dy) - y) * W);
      if (S.m.y < D + H * 0.5) V6.fx.moon(g, S.m.x, S.m.y, { r: 5, phase: 'full', sky: K.sky });
      /* something is lit behind the trees */
      const hot = seg(u, 0.02, 0.13) * (1 - seg(u, 0.24, 0.32));
      if (hot > 0) shine(g, Math.round(W * 0.5), Math.round(S.shore + 14 + D), Math.round(W * 0.2 * (0.6 + hot)), Math.round(H * 0.3 * (0.4 + hot)), FLASH[K.sky], hot * 1.1, S.set);
    }
    /* the ship: it comes up from under us, passes, and turns to where he will be */
    let x = W * 0.5, y = H + 80, a = UP, f = 1;
    if (E) {
      const k1 = seg(u, 0.2, 0.52), k2 = soft(seg(u, 0.54, 0.76));
      y = lerp(H + 70, H * 0.4, over(out(k1, 1.7), 0.7)); x = W * 0.5 + Math.sin(u * 40) * 1.2;
      a = k2 >= 1 ? UP : UP - Math.sin(PI * k2) * 0.75 * Math.sign(W * 0.5 - E.him.x); x = lerp(x, E.him.x, k2); y = lerp(y, E.him.y, k2); f = 1 - 0.78 * k2;
    }
    fire.x = x; fire.y = y + 46;
    columnClouds(g, K, D, false, F.t, fire);
    rush(g, 16, 4, D * 1.7, 34 * Math.sin(PI * seg(u, 0.22, 0.48)), K.sky === 'day' ? [LY[3], LY[4]] : [LN[6], SL[3]]);
    rocket(g, x, y, a, 66, { flame: f, t, door: now > 1892 - HATCH, face: !(S.me && Math.round(D) + S.me.y < H) });      // not while he can still be seen on the ice, going down
    columnClouds(g, K, D, true, F.t, fire);
  } });

  N.film('earth>pond', { ms: 2000 + COME, open: (1600 + COME) / (2000 + COME), draw(g, v, F) {
    const { W, H, S } = F, on = landed(F), t = V6.t, now = v * (2000 + COME), u = (now - COME) / 2000;
    cue(F, 'film.reentry');
    if (!S.K) { S.E = earthView(F); S.K = column(W, H); S.p = F.rect ? mid(F.rect) : { x: S.E.x, y: S.E.y - S.E.R * 0.3 }; pickUp(F); }
    else if (!S.wall) S.wall = bank(wide(W), Math.round(H * 1.25), 19, { lump: 14 });
    else gather(S.K);
    warm('earth', 'clouds');
    const E = S.E, K = S.K, K1 = 0.1;
    if (u < K1) { comeFor(g, F, now / (COME + 2000 * K1), t); return; }
    const D = 2.9 * H * Math.pow(1 - seg(u, 0.44, 0.97), 2.3), wy = lerp(H + 6, -S.wall.h - 10, seg(u, 0.38, 0.66)), hot = Math.sin(PI * seg(u, 0.24, 0.62));
    /* down to Groton: the globe swells round the star */
    if (wy > -20) {
      const k = seg(u, K1, 0.5), z = expo(1, 8.5, k * k * (1.35 - 0.35 * k)), p = mix(S.p, { x: W * 0.52, y: H * 0.56 }, soft(k)), q = v => ({ x: p.x + (v.x - S.p.x) * z, y: p.y + (v.y - S.p.y) * z });
      const c = q(E), s = q(E.sun), m = q(E.moon);
      A.sky(W, H).draw(g, t);
      star(g, s.x, s.y, E.sun.r * Math.min(2, Math.sqrt(z)), t);
      if (!E.moon.front) luna(g, m.x, m.y, Math.min(60, E.moon.r * z));
      globe(g, E, c.x, c.y, z < 1.002 ? E.R : E.R * z, { lon: 0.001 });
      if (E.moon.front && z < 3) luna(g, m.x, m.y, E.moon.r * z);
    }
    if (wy + S.wall.h < H) {
      const y0 = wy + S.wall.h - 34;
      const L = K.top.L, n = L.length - 1, h = K.top.h * H;
      ladder(g, L, y => { const a = D - y; return a < h ? n * (1 - Math.max(0, a) / h) : -(a - h) / (0.4 * H); }, K.stars, y0);
      if (D < H && on) { S.pic = F.live(); lay(g, S.pic, D, 0); }
    }
    /* the ship goes in nose first, all fire, then ahead of us and down behind the trees */
    const k1 = soft(seg(u, K1, 0.34)), fall = seg(u, 0.56, 0.72), x = lerp(E.him.x, W * 0.47, k1), y = lerp(E.him.y, H * 0.36, k1) + H * 0.9 * fall * fall, a = turnTo(UP, PI * 0.36, soft(seg(u, K1, 0.27)));
    const glow = hot > 0.05 ? { x: x + 10, y: y + 24, r: 44 + 60 * hot, C: hot > 0.6 ? VAPOUR.hot : VAPOUR.lit } : null;
    if (wy > -S.wall.h && wy < H) deck(g, S.wall, 4 * F.t, wy, K.C, glow, 1);
    columnClouds(g, K, D, false, F.t, null);
    if (fall < 1) { plasma(g, x + Math.cos(a) * 6, y + Math.sin(a) * 6, a, hot, t, 52); rocket(g, x, y, a, lerp(66, 50, k1), { flame: hot > 0.2 ? 0 : 0.8, t }); plasma(g, x + Math.cos(a) * 22, y + Math.sin(a) * 22, a, hot * 0.62, t + 3, 40); }
    columnClouds(g, K, D, true, F.t, null);
    rush(g, 16, 6, -D * 1.5, 30 * Math.sin(PI * seg(u, 0.3, 0.72)), K.sky === 'day' ? [LY[3], LY[4]] : [LN[6], SL[3]]);
    if (S.pic && D < H * 0.7) behindTrees(g, F, D, seg(u, 0.72, 0.965), t);
  } });
  /** the ship comes down behind the pond's pines, on its flame, and the light goes out */
  function behindTrees(g, F, D, k, t) {
    const { W, H, S } = F, pic = S.pic, set = S.set || (S.set = new Set(P.ladder[S.K.sky].map(col)));
    if (S.tx === undefined) {                                             // where the pines stand thickest
      const wood = new Set(P.sky[S.K.sky].tree.map(col)), n = new Int16Array(W); let best = -1e9;
      for (let y = Math.round(H * 0.24); y < H * 0.72; y++) for (let x = 0; x < W; x++) { const c = pic[y * W + x]; if (wood.has(c)) n[x]++; else if (y < H * 0.52 && !set.has(c)) n[x]--; }
      S.tx = Math.round(W * 0.3);
      for (let x = Math.round(W * 0.1); x < W * 0.9; x++) { let q = 0; for (let i = -14; i <= 14; i++) q += n[x + i] || 0; if (q > best) { best = q; S.tx = x; } }
      S.ridge = Math.round(H * 0.6);
      for (let y = Math.round(H * 0.35); y < H; y++) { let q = 0; for (let x = S.tx - 5; x <= S.tx + 5; x++) if (wood.has(pic[y * W + x])) q++; if (q > 5) { S.ridge = y; break; } }
    }
    if (k <= 0 || k >= 1) return;
    const x = S.tx, dy = Math.round(D), y = Math.round(S.ridge + D + lerp(-H * 0.4, 22, out(k, 1.7))), low = S.ridge - 10;
    const hot = 0.5 + 0.5 * Math.sin(PI * seg(k, 0.1, 1)) - seg(k, 0.86, 1);
    if (hot > 0) shine(g, x, y + 16, 44, 30, FLASH[S.K.sky], hot * 0.8, set);
    rocket(g, x, y, UP, 26, { flame: 0.75, t });
    for (let Y = Math.max(0, y - 20, low + dy); Y < Math.min(H, y + 36); Y++) for (let X = Math.max(0, x - 14); X < Math.min(W, x + 14); X++) { const c = pic[(Y - dy) * W + X]; if (!set.has(c)) g.buf[Y * W + X] = c; }
  }

  /* ====================================================== Earth and Moon */
  const VOID = [col(LN[0]), col(LN[1])], HOT = new Set(HEAT), lum = c => (c & 255) + ((c >> 8) & 255) + ((c >> 16) & 255);
  /** the first row that is ground in a picture (a Sun is not) */
  function groundRow(pic, W, H) {
    for (let y = Math.round(H * 0.35); y < H; y++) { let n = 0; for (let x = 0; x < W; x += 2) { const c = pic[y * W + x]; if (lum(c) > 150 && !HOT.has(c)) n++; } if (n > W * 0.2) return y; }
    return Math.round(H * 0.72);
  }
  /** where the ground of a picture ends in each column: from row hor up, with all that stands on it, to the black of space;
      or as the place itself says, where its ground is as dark as the sky (Mercury) */
  function ridge(pic, W, hor) {
    const s = shell(), own = s && s._cur().inst.crest && s._cur().inst.crest();
    if (own && own.length === W) return Int16Array.from(own);
    const R = new Int16Array(W);
    for (let x = 0; x < W; x++) {
      let y = hor, gap = 0;
      while (y > 0 && gap < 4) { const c = pic[--y * W + x]; if (HOT.has(c)) { y++; break; } gap = c === VOID[0] || c === VOID[1] ? gap + 1 : 0; }
      R[x] = y + gap;
    }
    return R;
  }
  /** the sky of a picture, where it is, and where its ground was the sky of `under` mirrored; k: how much of it */
  function backdrop(g, pic, R, k, under) {
    if (k <= 0) return;
    const W = g.W, H = g.H;
    for (let y = 0; y < H; y++) for (let x = 0, i = y * W; x < W; x++, i++) { const s = y < R[x] ? y : 2 * R[x] - 1 - y; if (s >= 0 && (k >= 1 || mist(x, y) < k)) g.buf[i] = (s === y ? pic : under)[s * W + x]; }
  }
  /** the ground of a picture hung from the edge of a globe (middle cx, top, r): flat 0 round as it, 1 as it was; k how much of it */
  function bent(g, pic, R, hor, cx, top, r, flat, k) {
    if (k <= 0) return;
    const W = g.W, H = g.H;
    for (let x = 0; x < W; x++) {
      const d = x - cx; if (flat < 1 && Math.abs(d) >= r) continue;
      const yl = flat >= 1 ? hor : lerp(top + r - Math.sqrt(r * r - d * d), hor, flat); if (yl >= H + 40) continue;
      const q = Math.min(3, (H - hor) / Math.max(1, H - yl));
      for (let y = Math.max(0, Math.ceil(yl + (R[x] - hor) / q)); y < H; y++) {
        let sy = Math.floor(hor + (y - yl) * q); if (sy >= H) sy = 2 * H - 1 - sy;
        if (sy >= 0 && (k >= 1 || mist(x, y) < k)) g.buf[y * W + x] = pic[sy * W + x];
      }
    }
  }
  /** where his craft stands in the scene that is on: the middle of its feet, and of itself. lie: on its side, nose to the
      left; lean: 1 if there is no room beside it on the left, -1 on the right */
  function berth(F) {
    const q = seat('ship'), d = F.dest, r = q || (d && d.h > 20 ? { x: d.x + d.w / 2, y: d.y + d.h / 2, w: d.w, h: d.h } : { x: Math.round(F.W * 0.7), y: Math.round(F.H * 0.85) - 33, w: 38, h: 66 });
    return { x: r.x, y: r.y + r.h / 2, cx: r.x, cy: r.y, w: r.w, h: r.h, on: !!r.on, lie: r.w > r.h * 1.3, lean: r.x < r.w * 1.5 ? 1 : F.W - r.x < r.w * 1.5 ? -1 : 0 };
  }
  /** and one that is alone in the sky (its middle, how far it reaches): there it is stars again */
  function blank(pic, W, H, q, r) {
    const sky = A.sky(W, H).buf;
    for (let y = Math.max(0, Math.floor(q.y - r)); y < Math.min(H, q.y + r); y++) for (let x = Math.max(0, Math.floor(q.x - r)); x < Math.min(W, q.x + r); x++) if ((x - q.x) * (x - q.x) + (y - q.y) * (y - q.y) < r * r) { const c = sky[y * W + x]; pic[y * W + x] = lum(c) > 230 ? c : VOID[0]; }
    return pic;
  }
  /** take the craft out of a picture: as it lies on its side its flame goes with it, and of the lander only the cabin goes,
      for its feet stay on the Moon */
  function craftless(F, p, a) {
    if (F.to === 'saturn' || F.from === 'saturn') return overSaturn(F, p, a.cx - a.w / 2 - 3, a.cy - a.h / 2 - 4, a.cx + a.w / 2 + 3, a.y + 1);
    const half = F.from === 'moon' ? 21 : a.w / 2 + 3;
    return erase(p, F.W, F.H, a.cx - half, a.cy - a.h / 2 - 4, a.cx + (a.lie ? a.w / 2 + 28 : half), a.y + (a.lie ? 3 : F.from === 'moon' ? LA.cut - LA.H : 1), F.to === 'uranus' || F.from === 'uranus', a.lean);
  }
  /** at Saturn the bands and the lines of the rings run straight on behind a thing, row by row from its one side to the
      other, on the globe or off it as they are there; and over the rings, past the edge of the globe, is sky */
  function overSaturn(F, p, x0, y0, x1, y1) {
    const { W, H } = F, G = overRings(F), sky = A.sky(W, H).buf, on = (x, y) => (x - G.x) * (x - G.x) + (y - G.y) * (y - G.y) <= G.r * G.r;
    x0 = Math.floor(x0); x1 = Math.ceil(x1); y1 = Math.min(H - 1, Math.ceil(y1));
    for (let y = Math.max(0, Math.floor(y0)); y <= y1; y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
      const i = y * W + x, here = on(x, y); if (!here && y < G.y) { p[i] = lum(sky[i]) > 230 ? sky[i] : VOID[0]; continue; }
      const a = x0 - 1 - fold(x - x0, 4), b = x1 + 1 + fold(x1 - x, 4), l = a >= 0 && on(a, y) === here, r = b < W && on(b, y) === here;
      p[i] = p[y * W + clamp(l && (!r || at4(x, y) >= (x - x0) / (x1 - x0)) ? a : b, 0, W - 1)];
    }
    return p;
  }
  /** the live scene without his craft, which is still on its way (S.at, S.pic) */
  function awaited(F) { const S = F.S; S.at = berth(F); return (S.pic = craftless(F, F.live(), S.at)); }
  /** the picture he leaves without the craft and without him: the film has them. The place is still on in the film's first
      frame, so it draws that itself, as when he is aboard and gone (S.old, S.at) */
  function emptied(F) {
    const S = F.S, a = S.at = berth(F), s = shell(), c = s && s._cur(), C = N.crafts && N.crafts[F.from];
    if (!c || c.id !== F.from || !C && !c.inst.empty) { S.old = F.old.slice(); if (a.on) craftless(F, S.old, a); return; }
    const { aboard, mode } = C || {}, q = new V6.Surface(F.W, F.H);
    if (C) { C.aboard = true; C.mode = 'gone'; }
    try { if (c.inst.empty) c.inst.empty(q, V6.t); else c.inst.frame(q, V6.t, 0); } finally { if (C) Object.assign(C, { aboard, mode }); }
    S.old = q.buf;
  }

  /** a world without air: its globe grows into a plain that turns under us and comes clear as the ground of the
      live scene, whose sky opens over it; at u1 the craft is down.
      o = { name, u0, u1, r0, x0, top0, tilt(u), light(u), before() and after() what is seen until that sky is open, lone: what
      of it the film draws itself till then, craft(at) } */
  function touchdown(g, u, F, o) {
    const { W, H, S } = F;
    if (u < o.u1) {
      const pic = awaited(F);
      if (!S.ridge) { S.hor = groundRow(pic, W, H); S.ridge = ridge(pic, W, S.hor); S.under = pic.slice(); blank(S.under, W, H, o.lone, o.lone.reach); }
      const k = soft(seg(u, o.u0, o.u1 - 0.05)), flat = soft(seg(u, o.u1 - 0.17, o.u1 - 0.02)), r = expo(o.r0, H * 6, k), top = lerp(o.top0, S.hor, k), cx = lerp(o.x0, W * 0.5, k), sky = seg(u, o.u0 + 0.02, o.u0 + 0.17);
      if (sky < 1) o.before();
      backdrop(g, sky < 1 ? S.under : pic, S.ridge, sky, S.under);
      if (sky < 1) o.after();
      if (flat <= 0) {
        const q = { lon: 20, tilt: o.tilt(u), light: o.light(u), C2: GROUND[o.name], k2: seg(u, o.u0, o.u0 + 0.14) };
        orb(g, cx, top + r, r, chart(o.name), q); pocks(g, cx, top + r, r, o.name, q);
      }
      bent(g, pic, S.ridge, S.hor, cx, top, r, flat, seg(u, o.u0 + 0.12, o.u1 - 0.18));
      o.craft(S.at);
    }
    if (S.at) spray(g, S.at.x, S.at.y, seg(u, o.u1 - 0.1, 0.985), W * 0.8, o.C);
  }
  /** and the way up from one: its ground bends, comes away, and is a ball of radius r1 with its top at (x1, top1) by u1 */
  function rise(g, u, F, o) {
    const { W, H, S } = F, k = seg(u, 0.05, o.u1), e = soft(k), r = expo(H * 6, o.r1, e), top = lerp(S.hor, o.top1, e) + H * 0.16 * Math.sin(PI * Math.min(1, k * 1.25)), cx = lerp(W * 0.5, o.x1, e), clear = seg(u, 0.18, 0.33);
    if (clear > 0) {
      const q = { lon: o.lon, roll: o.roll || 0, tilt: o.tilt(e), light: o.light(e), C2: GROUND[o.name], k2: 1 - seg(u, 0.26, 0.44) };
      orb(g, cx, top + r, r, chart(o.name), q); if (r > 14) pocks(g, cx, top + r, r, o.name, q);
    }
    if (clear < 1) bent(g, S.old, S.ridge, S.hor, cx, top, r, 1 - soft(seg(u, 0.05, 0.19)), 1 - clear);
  }
  const between = (a, b, k) => norm([lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]);
  const DAY = { moon: norm([-0.8, 0.4, 0.44]), mercury: norm([-0.95, 0.16, 0.3]) };          // where the Sun stands in those two scenes
  /** the Earth over the Moon as space-moon.js lights it */
  const FAR = { tilt: -0.08, roll: -0.21, light: norm([-0.92, 0.2, 0.22]) };

  N.film('earth>moon', { ms: 2400 + COME, open: (2016 + COME) / (2400 + COME), draw(g, v, F) {
    const { W, H, S } = F, t = V6.t, on = landed(F), now = v * (2400 + COME), u = (now - COME) / 2400;
    cue(F, 'film.moon');
    if (!S.E) { S.E = earthView(F); pickUp(F); }
    warm('earth', 'clouds');
    const E = S.E, K1 = 0.09;
    if (u < K1 || !on) { comeFor(g, F, Math.min(1, now / (COME + 2400 * K1)), t); return; }
    /* the Earth swings round behind us to its place in the Moon's sky, the Moon comes at us; from there on it is ground */
    if (!S.far) { S.far = seat('earth') || { x: W * 0.2, y: H * 0.3, w: W * 0.1 }; S.far.reach = S.far.w / 2 + 3; }
    const k = seg(u, K1, 0.46), e = soft(k), big = Math.min(W, H) * 0.3, to = { x: W * 0.6, y: H * 0.52 }, M = expo(E.moon.r, big, wind(k, 0.25)), c = mix(E.moon, to, e);
    const kf = seg(u, K1, 0.54), ef = soft(kf), far = bend(E, { x: Math.min(E.x, S.far.x) - W * 0.12, y: Math.max(E.y, S.far.y) + H * 0.12 }, S.far, wind(ef, 0.25)), fr = Math.max(5, Math.round(expo(E.R, S.far.w / 2 - 1, ef)));
    const kq = seg(u, K1, 0.47), size = lerp(66, 12, out(kq, 1.5)), back = { x: E.x + E.R * 1.25, y: E.y - E.R * 0.55 };
    const w = soft(kq) < 0.5 ? bend(E.him, { x: E.x - E.R * 0.4, y: E.y - E.R * 2.1 }, back, soft(kq) * 2) : bend(back, { x: E.x + E.R * 2, y: E.y + E.R * 0.35 }, { x: W * 0.56, y: H * 0.45 }, soft(kq) * 2 - 1);
    const fly = () => rocket(g, w.x, w.y, turnTo(UP, w.a, seg(kq, 0, 0.12)), size, { flame: 1, t });
    const before = () => {
      A.sky(W, H).draw(g, t);
      const sx = E.sun.x + W * 0.5 * wind(k, 0.6); if (sx < W + 24) star(g, sx, E.sun.y - H * 0.1 * e, E.sun.r, t);
      if (kq > 0.24 && kq < 0.44) fly();                                                     // round the back of the Earth
    }, after = () => {
      globe(g, E, far.x, far.y, fr, { lon: k * 24, light: between(SUN, FAR.light, ef), tilt: FAR.tilt * ef, roll: FAR.roll * ef });
      if (kq <= 0.24 || (kq >= 0.44 && kq <= 0.5)) fly();
    };
    if (u < 0.4) { const q = { lon: 20, tilt: -0.5 * e, light: SUN }; before(); after(); orb(g, c.x, c.y, M, chart('moon'), q); if (M > 14) pocks(g, c.x, c.y, M, 'moon', q); }
    else {
      if (!S.hold) { const k0 = seg(0.4, K1, 0.46), r0 = expo(E.moon.r, big, wind(k0, 0.25)), p = mix(E.moon, to, soft(k0)); S.hold = { name: 'moon', lone: S.far, u0: 0.4, u1: 0.84, r0, x0: p.x, top0: p.y - r0, C: VAPOUR.grey, tilt: v => -0.5 * soft(k0) - 1.05 * out(seg(v, 0.4, 0.84), 2), light: v => between(SUN, DAY.moon, soft(seg(v, 0.42, 0.66))) }; }
      S.hold.before = before; S.hold.after = after;
      S.hold.craft = at => { const q = seg(u, 0.55, 0.84); if (q > 0) LA.draw(g, at.x - 34 * Math.pow(1 - q, 2), lerp(-6, at.y, out(q, 2.1)), { face: true, flame: 0.45 + 0.4 * seg(q, 0.5, 0.9), t }); };
      touchdown(g, u, F, S.hold);
    }
    if (u < 0.47 && kq > 0.5) fly();
  } });

  /** the collar that joins the two, and the light in it: it blinks while he is in there, and burns when he is through. q ms since they touched */
  function hatch(g, x, y, q) {
    const on = q >= THRU - DOCK || q > 70 && (q - 70) % 150 < 85, k = seg(q, 0, 170);
    g.r(x + 18, y - 9, 8, 18, INK); g.r(x + 19, y - 8, 6, 16, SL[5]); g.vl(x + 19, y - 8, 16, SL[8]); g.hl(x + 19, y - 8, 6, SL[8]); g.vl(x + 24, y - 7, 15, SL[3]);
    g.r(x + 20, y - 5, 4, 10, on ? FL[4] : SL[1]); if (on) { g.r(x + 21, y - 4, 2, 8, CREAM); }
    if (k > 0 && k < 1) for (const e of [-1, 1]) for (let i = -2; i <= 2; i++) g.p(x + 21.5 + i * (2 + 3 * k), y + e * (11 + (7 - Math.abs(i)) * k), k < 0.5 ? WHITE : SL[7]);      // a puff of what was between them
  }
  /* ms: the cabin and the ship touch; he is through; the cabin is let go; he is out over the Earth. Between the first and the
     second he is in the hatch, and both windows are dark */
  const DOCK = 1040, THRU = DOCK + 460, FREE = THRU + 140, HOME = 2500;
  N.film('moon>earth', { ms: HOME + OUTS, open: HOME / (HOME + OUTS), sound: 'film.ascent', draw(g, w, F) {
    const { W, H, S } = F, t = V6.t, now = w * (HOME + OUTS), u = now / 2700;
    if (!S.old) {
      emptied(F); S.far = seat('earth') || { x: W * 0.2, y: H * 0.3, w: W * 0.1 }; S.lon = -40 - V6.t * 3;   // as space-moon.js turns it
      blank(S.old, W, H, S.far, S.far.w / 2 + 3);                                                            // the Earth stays when the rest goes: it is drawn
      const s = new V6.Surface(W, H); s.buf.set(S.old); LA.draw(s, S.at.x, S.at.y, { part: 'base' }); S.old = s.buf;
      S.hor = groundRow(S.old, W, H); S.ridge = ridge(S.old, W, S.hor);
      S.cab = [false, true].map(face => V6.make(58, 34, s => LA.draw(s, 29, 55, { part: 'up', face })));
    }
    warm('earth', 'clouds');
    if (landed(F)) { if (!S.E || u < 0.3) S.E = earthView(F); follow(S.E); }
    const E = S.E || earthView(F), at = S.at;
    if (now >= HOME) { dropOff(g, E, now - HOME, t); return; }
    const sky = 1 - seg(u, 0.12, 0.36);
    if (sky < 1) { A.sky(W, H).draw(g, t); const ks = out(seg(u, 0.24, 0.74), 2); star(g, lerp(W + 30, E.sun.x, ks), lerp(H * 0.3, E.sun.y, ks), E.sun.r, t); }
    backdrop(g, S.old, S.ridge, sky, S.old);
    /* the Earth grows out of the Moon's sky to its full size */
    const k = seg(u, 0.06, 0.78), e = soft(k), done = k >= 1, p = done ? E : bend(S.far, { x: S.far.x, y: E.y }, E, over(e, 0.6)), r = done ? E.R : Math.round(expo(S.far.w / 2 - 1, E.R, e)), kp = seg(u, 0.74, 0.83);
    if (kp > 0) path(g, E, false, kp);
    globe(g, E, p.x, p.y, r, done ? {} : { lon: ((((S.lon - E.lon) % 360) + 540) % 360 - 180) * (1 - e) + 0.001, light: between(FAR.light, SUN, soft(seg(u, 0.2, 0.7))), tilt: FAR.tilt * (1 - e), roll: FAR.roll * (1 - e) });
    if (kp > 0) path(g, E, true, kp);
    if (u < 0.8) rise(g, u, F, { name: 'moon', lon: 20, u1: 0.8, r1: E.moon.r, x1: E.moon.x, top1: E.moon.y - E.moon.r, tilt: v => -1.5 * (1 - v), light: v => between(DAY.moon, SUN, soft(seg(v, 0.2, 0.8))) }); else luna(g, E.moon.x, E.moon.y, E.moon.r);
    const kd = seg(u, at.on ? 0.02 : 0, 0.36); spray(g, at.x, at.y + H * 0.5 * seg(u, 0.08, 0.36), kd, W * 0.8, VAPOUR.grey);
    /* the cabin climbs with him at its window; the ship comes empty; they touch, he goes over, and the empty cabin is let go */
    const port = { x: W * 0.44, y: H * 0.42 }, kc = seg(now, at.on ? 40 : 160, DOCK - 40), ec = at.on ? wind(kc, 0.1) * 0.4 + soft(kc) * 0.6 : out(kc, 2), c = mix({ x: at.x, y: at.on ? at.y - 38 : -34 }, port, ec), let0 = seg(now, FREE, FREE + 560), gone = Math.pow(let0, 1.6), low = E.him.y > port.y + H * 0.15;      // low: a phone, where he will be below: the cabin goes up
    const ki = out(seg(now, 480, DOCK), 2.2), go = seg(now, FREE + 190, HOME - 170), kg = soft(go), p1 = { x: port.x + 57 + 9 * soft(seg(now, FREE, FREE + 200)), y: port.y }, way = go > 0 ? bend(p1, { x: lerp(p1.x, E.him.x, 0.35), y: Math.min(p1.y, E.him.y) - H * (low ? 0 : 0.14) }, E.him, kg) : { x: lerp(W + 60, p1.x, ki), y: p1.y - H * 0.16 * (1 - ki) }, sa = turnTo(PI, UP, soft(seg(now, FREE + 170, HOME - 270)));
    if (let0 < 1) {
      const f = kc < 1 ? (0.8 - 0.75 * seg(kc, 0.6, 1)) * (at.on ? seg(now, 0, 100) : 1) : 0, x = c.x + (kc < 1 ? Math.sin(now * 0.03) * 0.7 : 0) - gone * W * 0.16, y = c.y + gone * H * (low ? -0.8 : 0.9), cab = S.cab[+(now < DOCK + 90)];
      if (f > 0.06) jet(g, x + 0.5, y + 12, PI / 2, (8 + 22 * f) * (0.88 + 0.12 * Math.sin(t * 41)), 8, t);
      if (let0 <= 0) g.blit(cab, Math.round(x) - 29, Math.round(y) - 17); else N.spin(g, cab, x, y, -gone * 2.2);
    }
    if (now > 480) rocket(g, way.x, way.y, now >= HOME - 270 ? UP : sa === PI ? PI - 1e-6 : sa, 66, { flame: now < 800 ? 0.2 : now < FREE + 170 ? 0 : 0.7 - 0.48 * kg, t, face: now >= THRU, door: now > HOME - HATCH });
    if (now >= DOCK && now < FREE) hatch(g, Math.round(port.x), Math.round(port.y), now - DOCK);
  } });

  /* ================================================== the Sun's own system */
  const ORBIT = ramp(TP.rink[0], TP.rink[1]), ROCKS = ramp(PL[3], SL[5], PL[4], SL[6]), RING = ramp(PL[3], PL[5], PL[6]), LIGHT = ramp(TP.rink[1], TP.rink[2], TP.rink[3], P.cream), SHADOW = col(PL[2]);
  const ROCK = (function () { const R = rng(77), a = []; for (let i = 0; i < 190; i++) a.push({ a: 0.465 + (R() + R() - 1) * 0.036, at: R() * TAU, s: R(), T: 44 + R() * 8 }); return a; })();
  const ORDER = BODIES.map(b => b.key), PTS = 240;
  /** the picture space-solar.js draws: its orbits by the same rule, its planets where it says they are, and from them its clock.
      b: the bodies by name { b, key, ang, x, y, z, r, L (its light), lon, line (its orbit from there on: x, y, z) },
      depth: them and the Sun, the farthest first; rocks: the belt, x and y */
  function solarView(F) {
    const W = F.W, H = F.H, s = shell(), on = here() === 'solar', l = s ? s._lo() : { top: 20, bot: H - 4, tall: H > W, mx: W >> 1, my: (H + 16) >> 1, fw: W, fh: H - 24 };
    const roll = l.tall ? -1.02 : -0.13, ratio = l.tall ? 0.5 : 0.44, cr = Math.cos(roll), sr = Math.sin(roll), ex = Math.sqrt(cr * cr + ratio * ratio * sr * sr), ey = Math.sqrt(sr * sr + ratio * ratio * cr * cr);
    const Q = { A: Math.min((l.fw / 2 - 9) / ex, (l.fh / 2 - 8) / ey) * (l.tall ? 0.92 : 0.96), ratio, cr, sr, x: l.mx, y: l.my, clock: 0, b: {}, rocks: new Float32Array(ROCK.length * 2) };
    Q.k = clamp(Q.A / 150, 0.72, 1.25); Q.sun = Math.round(9.5 * Q.k);
    if (on) F.S.probes = ['voyager1', 'voyager2'].map(seat).filter(Boolean);
    const seen = BODIES.map(b => { const r = on && rectOf(b.key); if (!r) return b.at; const p = mid(r), dx = p.x - Q.x, dy = p.y - Q.y; return Math.atan2((-dx * sr + dy * cr) / ratio, dx * cr + dy * sr); });
    const off = (a, b) => Math.abs(((a - b + PI * 3) % TAU + TAU) % TAU - PI), nep = BODIES[7], c0 = (((nep.at - seen[7]) / TAU % 1) + 1) % 1 * nep.T;
    let best = 1e9;
    for (let i = -1; i < 40; i++) for (let j = -4; j <= 4; j++) { const c = c0 + i * nep.T + j * 0.08; let e = 0; BODIES.forEach((b, n) => { e += off(b.at - c / b.T * TAU, seen[n]) * b.a; }); if (e < best - 0.02) { best = e; Q.clock = c; } }
    BODIES.forEach((b, n) => {
      const ang = on ? b.at - Q.clock / b.T * TAU : seen[n], p = spot(Q, b.a, ang, {}), line = new Float32Array((PTS + 1) * 3), v = {};
      for (let i = 0; i <= PTS; i++) { spot(Q, b.a, ang + i / PTS * TAU, v); line[i * 3] = v.x; line[i * 3 + 1] = v.y; line[i * 3 + 2] = v.z; }
      Q.b[b.key] = Object.assign(p, { b, key: b.key, ang, r: b.r * Q.k * (1 + 0.22 * p.z), lon: -(Q.clock / b.d * 360) % 360, L: sunward({ x: p.x - Q.x, y: p.y - Q.y }), line });
    });
    ROCK.forEach((r, i) => { const p = spot(Q, r.a, r.at - Q.clock / r.T * TAU, {}); Q.rocks[i * 2] = p.x; Q.rocks[i * 2 + 1] = p.y; });
    Q.depth = ORDER.map(k => Q.b[k]).concat({ key: 'sun', z: 0 }).sort((a, b) => a.z - b.z);
    return Q;
  }
  /** a place on an orbit, put into p */
  function spot(Q, a, ang, p) {
    const u = Math.cos(ang) * a * Q.A, z = Math.sin(ang), v = z * a * Q.A * Q.ratio;
    p.x = Q.x + u * Q.cr - v * Q.sr; p.y = Q.y + u * Q.sr + v * Q.cr; p.z = z;
    return p;
  }
  const BANDC = new Set([LD[0], LN[5], TP.music[0], TP.music[1], TP.music[2], LD[1], TP.music[3]].map(col));
  /** the band of light, and the two Voyagers (V: their places): they come and go together */
  function bandOf(pic, W, H, V) {
    const sky = A.sky(W, H).buf, d = [], near = i => V.some(q => Math.abs(i % W - q.x) <= q.w / 2 + 3 && Math.abs(((i / W) | 0) - q.y) <= q.h / 2 + 2);
    for (let i = 0; i < pic.length; i++) if (pic[i] !== sky[i] && (BANDC.has(pic[i]) || near(i))) d.push(i);
    return Int32Array.from(d);
  }
  function band(g, F, pic, k) { const B = F.S.band || (F.S.band = bandOf(pic, F.W, F.H, F.S.probes || [])), W = F.W; if (k > 0) for (let i = 0; i < B.length; i++) { const p = B[i]; if (at4(p % W, (p / W) | 0) < k) g.buf[p] = pic[p]; } }
  const sunward = p => { const d = Math.hypot(p.x, p.y) || 1; return norm([-p.x / d * 0.8, p.y / d * 0.8, 0.62]); };
  /** a planet by name, at any size: as the solar system shows it, and when it is large by its finer map.
      o = { lon, light, tilt, roll (on top of its own), open, lean (its rings, or its ring), C2, k2 } */
  function planet(g, key, x, y, r, o) {
    const b = body(key), q = { tilt: (b.tilt || 0.12) + (o.tilt || 0), roll: (b.roll || -0.12) + (o.roll || 0), light: o.light, lon: o.lon || 0, C2: o.C2, k2: o.k2 }, open = o.open === undefined ? 0.3 : o.open, lean = o.lean === undefined ? -0.32 : o.lean;
    const ringed = key === 'saturn' && r >= 4, thin = key === 'uranus' ? seg(r, 26, 52) : 0;
    if (ringed) saturnRings(g, x, y, r, false, open, lean); else if (thin > 0) thinRing(g, x, y, r * 1.7, o.lean || 0, false, thin);
    if (r < 18) { if (key === 'earth') { q.clouds = A.tex('clouds'); q.cloudLon = 20 + q.lon; } A.ball(g, x, y, r, A.tex(key), q.lon, q); }
    else { if (key === 'earth') { q.over = chart('clouds'); q.overLon = 20 + q.lon; } orb(g, x, y, r, chart(key), q); if (key === 'mercury') pocks(g, x, y, r, 'mercury', q); }
    if (ringed) saturnRings(g, x, y, r, true, open, lean); else if (thin > 0) thinRing(g, x, y, r * 1.7, o.lean || 0, true, thin);
  }
  /* the rings as a strip of colours from the inside out: art.rings' three bands, cut into a few hundred lines */
  const LINES = (function () {
    const n = 512, C = ramp(PL[2], PL[3], PL[4], PL[5], PL[6], PL[7]), a = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      const e = 1.28 + 0.9 * i / n; if (e > 1.79 && e < 1.86) continue;
      const v = (e < 1.42 ? 1 : e < 1.6 ? 4 : e < 1.79 ? 3.4 : 3) + (hash(i >> 2, 3, 71) - 0.5) * 2.2 + (hash(i, 4, 71) - 0.5) * 1.3;
      a[i] = hash(i >> 1, 5, 71) > 0.95 ? 0 : C[clamp(Math.round(v), 0, 5)];
    }
    return a;
  })();
  function saturnRings(g, cx, cy, r, front, open, lean) {
    if (r < 16 && open === 0.3) { A.rings(g, cx, cy, r, front, RING); return; }
    const R = Math.ceil(r * 2.2), ca = Math.cos(lean), sa = Math.sin(lean), W = g.W;
    for (let y = Math.max(0, Math.round(cy) - R), y1 = Math.min(g.H, Math.round(cy) + R); y < y1; y++) for (let x = Math.max(0, Math.round(cx) - R), x1 = Math.min(W, Math.round(cx) + R); x < x1; x++) {
      const dx = x - cx, dy = y - cy, v = (-dx * sa + dy * ca) / open; if ((v > 0) !== front) continue;
      const u = dx * ca + dy * sa, e = Math.sqrt(u * u + v * v) / r; if (e < 1.28 || e >= 2.18) continue;
      const c = LINES[((e - 1.28) / 0.9 * 512) | 0]; if (c) g.buf[y * W + x] = c;
    }
  }
  /** a line, thinned by the dither, and only where it can be seen */
  function thread(g, x0, y0, x1, y1, c, k) {
    if (k <= 0) return;
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), dx = (x1 - x0) / n, dy = (y1 - y0) / n, W = g.W, H = g.H;
    for (let i = 0; i < n; i++) { const x = Math.round(x0 + dx * i), y = Math.round(y0 + dy * i); if (x >= 0 && y >= 0 && x < W && y < H && (k >= 1 || at4(x, y) < k)) g.buf[y * W + x] = c; }
  }
  /** the system from nearer: z times as large round body f, which stands at (px, py), turned by `spin`.
      o = { skip, sun: { x, y, r }, thin: how much of its lines and rocks is gone, part: how many times as far off its bodies go } */
  function system(g, Q, z, f, px, py, t, o) {
    const c = Math.cos(o.spin || 0) * z, s = Math.sin(o.spin || 0) * z, W = g.W, H = g.H, X = (x, y) => px + (x - f.x) * c - (y - f.y) * s, Y = (x, y) => py + (x - f.x) * s + (y - f.y) * c;
    const far = Math.max(W, H), k = 1 - (o.thin || 0);
    if (k > 0) for (const key of ORDER) {
      const L = Q.b[key].line; let x0 = X(L[0], L[1]), y0 = Y(L[0], L[1]);
      for (let i = 3; i < L.length; i += 3) {
        const x1 = X(L[i], L[i + 1]), y1 = Y(L[i], L[i + 1]);
        if (Math.max(x0, x1) > -far && Math.min(x0, x1) < W + far && Math.max(y0, y1) > -far && Math.min(y0, y1) < H + far) thread(g, x0, y0, x1, y1, ORBIT[L[i + 2] > -0.15 ? 1 : 0], k);
        x0 = x1; y0 = y1;
      }
    }
    if (k > 0.5) for (let i = 0; i < ROCK.length; i++) rock(g, i, X(Q.rocks[i * 2], Q.rocks[i * 2 + 1]), Y(Q.rocks[i * 2], Q.rocks[i * 2 + 1]), Math.min(3, Math.round(Math.sqrt(z))));
    const part = o.part || 1;
    for (const q of Q.depth) {
      if (q.key === o.skip) continue;
      if (q.key === 'sun') { const u = o.sun || { x: X(Q.x, Q.y), y: Y(Q.x, Q.y), r: Q.sun * Math.min(z, 5) }; if (u.x > -u.r * 3 && u.y > -u.r * 3 && u.x < W + u.r * 3 && u.y < H + u.r * 3) star(g, u.x, u.y, u.r, t); continue; }
      const x = px + (X(q.x, q.y) - px) * part, y = py + (Y(q.x, q.y) - py) * part, r = q.r * z, m = r * 2.4; if (x > -m && y > -m && x < W + m && y < H + m) planet(g, q.key, x, y, r, { light: q.L, lon: q.lon });
    }
  }
  function rock(g, i, x, y, w) {
    if (x < -4 || y < -4 || x > g.W || y > g.H) return;
    const s = ROCK[i].s, c = ROCKS[Math.floor(s * 4)]; g.r(x, y, w, w, c);
    if (s > 0.72) { g.p(x + w, y, c); g.p(x, y + w, SHADOW); }
  }

  const GROW = ['earth', 'venus', 'mars', 'mercury', 'jupiter', 'saturn', 'uranus', 'neptune'];             // in this order they come
  N.film('earth>solar', { ms: 1900 + COME, open: (1672 + COME) / (1900 + COME), draw(g, w, F) {
    const { W, H, S } = F, t = V6.t, K1 = 0.1, on = landed(F), now = w * (1900 + COME), u = (now - COME) / 1900;
    cue(F, 'film.pull');
    if (!S.E) { S.E = earthView(F); pickUp(F); }
    if (on && (!S.Q || u < 0.3)) S.Q = solarView(F);
    warm('earth', 'clouds');
    const E = S.E, Q = S.Q;
    if (u < K1 || !Q) { comeFor(g, F, Math.min(1, now / (COME + 1900 * K1)), t); return; }
    if (u > 0.93) return;
    /* we fall back: a last look, then the globe is a dot on its line */
    const q = Q.b.earth, k = seg(u, K1, 0.62), Z = E.R / q.r, e = Math.pow(soft(k), 0.8) - 0.05 * Math.sin(PI * seg(k, 0, 0.22)), z = expo(Z, 1, e), p = mix(E, q, soft(k)), ks = soft(seg(u, 0.14, 0.6));
    A.sky(W, H).draw(g, t);
    band(g, F, F.live(), seg(u, 0.62, 0.86));
    /* what is near runs in toward the middle as it gets farther off */
    if (k < 1) for (let i = 0; i < 46; i++) {
      const a = hash(i, 1, 51) * TAU, far = (0.25 + hash(i, 2, 51)) * W * expo(1, 0.06, e), l = far * 0.5 * Math.sin(PI * k), ca = Math.cos(a), sa = Math.sin(a);
      for (let j = 0; j < l; j++) if (at4(j, i) < 0.8 - j / l * 0.7) g.p(p.x + ca * (far + j), p.y + sa * (far + j), i % 3 ? LN[6] : PL[3]);
    }
    /* the orbits draw themselves, two lights to each: they part where it is empty and meet where its planet is */
    const X = v => p.x + (v.x - q.x) * z, Y = v => p.y + (v.y - q.y) * z, v = S.v || (S.v = {});
    for (let i = 0; i < GROW.length; i++) {
      const b = Q.b[GROW[i]], w = soft(seg(u, 0.3 + 0.05 * i, 0.54 + 0.05 * i)), n = Math.round(clamp(b.b.a * Q.A * 7.4, 60, 1400)), m = Math.round(n * 0.5 * w), from = i ? b.ang + PI : b.ang;
      if (w > 0) for (let j = 0; j <= m; j++) for (let s = -1; s <= 1; s += 2) {
        spot(Q, b.b.a, from + s * j / n * TAU, v);
        const h = w < 1 ? (m - j) / (n * 0.09) : 9, x = X(v), y = Y(v);
        g.p(x, y, h < 0.12 ? LIGHT[3] : h < 0.45 ? LIGHT[2] : h < 1 ? LIGHT[1] : ORBIT[v.z > -0.15 ? 1 : 0]);
        if (h < 0.05) { g.p(x + 1, y, LIGHT[2]); g.p(x - 1, y, LIGHT[2]); g.p(x, y + 1, LIGHT[2]); g.p(x, y - 1, LIGHT[2]); }
      }
    }
    for (let i = 0; i < ROCK.length; i++) if (u > 0.5 + 0.16 * hash(i, 1, 9)) rock(g, i, p.x + (Q.rocks[i * 2] - q.x) * z, p.y + (Q.rocks[i * 2 + 1] - q.y) * z, 1);
    for (const b of Q.depth) {
      if (b.key === 'sun') { star(g, lerp(E.sun.x, Q.x, ks), lerp(E.sun.y, Q.y, ks), lerp(E.sun.r, Q.sun, ks), t); continue; }
      if (b === q) { if (z > 2.4) globe(g, E, p.x, p.y, q.r * z, { lon: -e * 40, light: SUN }); else planet(g, 'earth', p.x, p.y, q.r * z, { light: q.L, lon: q.lon }); continue; }
      const i = GROW.indexOf(b.key), w = seg(u, 0.5 + 0.05 * i, 0.57 + 0.05 * i); if (w <= 0) continue;
      planet(g, b.key, X(b), Y(b), Math.max(1, b.r * over(w, 2.6)), { light: b.L, lon: b.lon });
      if (w < 1) ringOut(g, X(b), Y(b), b.r + 2 + 9 * out(w), w);
    }
    const m = E.moon.r * z / Z; if (m > 0.8 && k < 0.8) luna(g, p.x + (E.moon.x - E.x) * z / Z, p.y + (E.moon.y - E.y) * z / Z, m);
    const kf = seg(u, K1, 0.34); if (kf < 1) { const f = wind(kf, 0.5); rocket(g, E.him.x - f * W * 0.32, E.him.y + f * H * 0.95, turnTo(UP, PI * 0.68, soft(seg(kf, 0, 0.45))), 66, { flame: 1, t }); }
  } });
  /** a small ring that opens and is gone */
  function ringOut(g, x, y, r, k) { const n = Math.ceil(r * 6); for (let i = 0; i < n; i++) if (hash(i, 7, 7) > k) g.p(x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r, k < 0.5 ? LIGHT[3] : LIGHT[2]); }

  N.film('solar>earth', { ms: 1428 + OUTS, open: 1428 / (1428 + OUTS), sound: 'film.dive', draw(g, w, F) {
    const { W, H, S } = F, t = V6.t, on = landed(F), now = w * (1428 + OUTS), u = now / 1700;
    if (!S.Q) { S.Q = solarView(F); S.rail = new Float32Array(1600); }
    if (on && (!S.E || u < 0.3)) S.E = earthView(F);
    warm('earth', 'clouds');
    const E = S.E, Q = S.Q, q = Q.b.earth;
    if (u < 0.05 || !E) { g.buf.set(F.old); ringOut(g, q.x, q.y, 4 + 12 * out(seg(u, 0, 0.09)), seg(u, 0, 0.1)); return; }
    if (on) follow(E);
    if (now >= 1428) { dropOff(g, E, now - 1428, t); return; }
    const k = seg(u, 0.05, 0.62), Z = E.R / q.r, z = k >= 1 ? Z : expo(1, Z, soft(k) - 0.05 * Math.sin(PI * seg(k, 0, 0.3))), p = k >= 1 ? E : mix(q, E, soft(k)), v = S.v || (S.v = {});
    /* the orbit line is a rail: the view turns until it runs up from the lower corner to the Earth */
    if (S.spin === undefined) { spot(Q, q.b.a, q.ang - 0.06, v); S.spin = turnTo(0, Math.atan2(0.8, -0.62) - Math.atan2(v.y - q.y, v.x - q.x), 1); }
    const spin = S.spin * soft(seg(u, 0.05, 0.5)), c = Math.cos(spin) * z, s = Math.sin(spin) * z, ks = soft(seg(u, 0.3, 0.72)), thin = seg(u, 0.56, 0.72);
    A.sky(W, H).draw(g, t);
    band(g, F, F.old, 1 - seg(u, 0.05, 0.22));
    const sx = p.x + (Q.x - q.x) * c - (Q.y - q.y) * s, sy = p.y + (Q.x - q.x) * s + (Q.y - q.y) * c;
    system(g, Q, z, q, p.x, p.y, t, { skip: 'earth', spin, sun: { x: lerp(sx, E.sun.x, ks), y: lerp(sy, E.sun.y, ks), r: lerp(Q.sun * Math.min(z, 3), E.sun.r, ks) }, thin, part: 1 + 5 * Math.pow(seg(u, 0.42, 0.8), 2) });
    /* the rail, thicker and brighter toward us, its lights running ahead: points of x, y, the way so far, the way it points */
    const R = S.rail, lit = seg(u, 0.05, 0.2) * (1 - thin); let x0 = p.x, y0 = p.y, run = 0, n = 0;
    for (let i = 1; i <= 400; i++) {
      spot(Q, q.b.a, q.ang - i * 0.9 / 400 * Math.min(1, 6 / Math.sqrt(z)), v);
      const x = p.x + (v.x - q.x) * c - (v.y - q.y) * s, y = p.y + (v.x - q.x) * s + (v.y - q.y) * c, d = Math.hypot(x - x0, y - y0), w = 1 + Math.floor(run / 70 * lit), m = Math.max(1, Math.ceil(d / Math.max(1, w * 0.7)));
      if (lit > 0) for (let j = 0; j < m; j++) { const f = j / m, a = lerp(x0, x, f), b = lerp(y0, y, f), glint = ((run + d * f + F.t * 520) % 46) / 46; if (at4(a & 1023, b & 1023) < lit) g.r(Math.round(a - w / 2), Math.round(b - w / 2), w, w, LIGHT[glint < 0.16 ? 3 : glint < 0.4 ? 2 : glint < 0.7 ? 1 : 0]); }
      run += d; R[n] = x; R[n + 1] = y; R[n + 2] = run; R[n + 3] = Math.atan2(y0 - y, x0 - x); n += 4; x0 = x; y0 = y;
      if (x < -90 || y > H + 90 || x > W + 90 || y < -90) break;
    }
    /* his ship races down it, round the back of the globe, and up to where he gets out */
    const kr = seg(u, 0.08, 0.46), way = Math.pow(1 - kr, 1.7) * Math.min(run, Math.max(W, H) * 1.1), kp = seg(u, 0.7, 0.83); let i = 0; while (i < n - 4 && R[i + 2] < way) i += 4;
    if (kp > 0) path(g, E, false, kp);
    const km = soft(seg(u, 0.46, 0.8)), m = mix(p, E.moon, km);
    if (km > 0 && km < 0.98) luna(g, m.x, m.y, Math.max(1, E.moon.r * Math.min(1, z / Z)));
    const kb = seg(u, 0.46, 0.76), wb = bend(E, { x: E.x - E.R * 0.7, y: E.y - E.R * 1.9 }, E.him, soft(kb));
    if (kb > 0 && kb < 0.62) rocket(g, wb.x, wb.y, wb.a, lerp(14, 66, soft(kb)), { flame: 1, t });
    globe(g, E, p.x, p.y, k < 1 ? q.r * z : E.R, ks < 1 ? { lon: (1 - soft(k)) * 60 + 0.001, light: between(q.L, SUN, ks) } : {});
    if (kp > 0) path(g, E, true, kp);
    if (km >= 0.98) luna(g, E.moon.x, E.moon.y, E.moon.r);
    if (kr > 0 && kr < 1) rocket(g, R[i], R[i + 1], R[i + 3], clamp(12 + way * 0.3, 12, 66), { flame: 1, t });
    if (kb >= 0.62) rocket(g, wb.x, wb.y, kb >= 1 ? UP : turnTo(wb.a, UP, soft(seg(kb, 0.66, 1))), kb > 0.86 ? 66 : lerp(14, 66, soft(kb)), { flame: 1 - 0.78 * seg(kb, 0.7, 1), t, door: now > 1428 - HATCH });
  } });

  /* ============================================================ the planets */
  /** a scene turned by `ang` round the middle, a little nearer while it turns, its edges mirrored; k: how much of it shows */
  function turned(g, pic, ang, k) {
    const W = g.W, H = g.H, z = 1 / (1 + 0.4 * Math.sin(2 * ang)), c = Math.cos(ang) * z, s = Math.sin(ang) * z, hx = W / 2, hy = H / 2;
    if (k > 0) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (k < 1 && mist(x, y) >= k) continue;
      let u = Math.floor((x - hx) * c + (y - hy) * s + hx), v = Math.floor(-(x - hx) * s + (y - hy) * c + hy);
      if (u < 0) u = -u - 1; else if (u >= W) u = 2 * W - 1 - u; if (v < 0) v = -v - 1; else if (v >= H) v = 2 * H - 1 - v;
      if (u >= 0 && v >= 0 && u < W && v < H) g.buf[y * W + x] = pic[v * W + u];
    }
  }
  const RUST = LD[4];
  /* what the worlds with air are wrapped in. air: its colours from high to low on the way in; up: from space down to the top
     of the live scene, for the way out; edge: the line of it round the globe; banks: [height in frames, seed, how it is
     built], the first the wall we go through; more: how far
     the scene goes on over its top edge; decks: which bank, how far over the ground (frames), how near, its wind, its
     colours; out: the two banks on the way up, and how they lie */
  const WORLD = {
    venus: {
      air: ramp(SK[3], SK[2], SK[1], SK[0], WD[2]), up: ramp(LN[0], PL[1], WD[1], WD[2], WD[3], SK[0]), edge: ramp(WD[2], SK[1], SK[3]), wall: VAPOUR.venus, vx: -6, far: 3.4,
      banks: [[1.3, 23, { lump: 15, long: 1.7 }], [0.8, 29, { lump: 11, long: 2 }], [0.55, 31, { lump: 19, long: 1.8, holes: 0.36 }]],
      decks: [{ i: 1, alt: 1.05, p: 1, vx: -9, C: VAPOUR.venusLow }, { i: 2, alt: 1.5, p: 1.5, vx: 12, C: VAPOUR.venus, near: true }, { i: 2, alt: 0.42, p: 1.3, vx: 16, C: VAPOUR.venusLow, near: true }],
      out: { lump: 15, long: 1.7, vx: 14, low: VAPOUR.venusLow, high: VAPOUR.venus }
    },
    mars: {
      air: ramp(WD[2], WD[3], RUST, SK[1]), up: ramp(LN[0], PL[1], WD[1], WD[2], WD[3], SK[0]), edge: ramp(WD[2], RUST, SK[2]), wall: VAPOUR.mars, vx: 14, far: 2.8,
      banks: [[1.1, 37, { lump: 9, long: 2.6 }], [0.3, 41, { lump: 7, long: 3, holes: 0.45 }]],
      decks: [{ i: 1, alt: 0.75, p: 1.2, vx: 20, C: VAPOUR.mars, near: true }],
      out: { lump: 10, long: 2.4, vx: 14, low: null, high: VAPOUR.mars }
    },
    jupiter: {
      air: ramp(SK[2], SK[1], SK[0], WD[3], WD[2]), up: ramp(LN[0], PL[1], PL[2], WD[2], WD[3], SK[0], SK[1]), edge: ramp(WD[2], SK[1], SK[3]), wall: VAPOUR.pale, vx: 80, far: 3.6, more: 0.06,
      banks: [[1.1, 43, { lump: 13, long: 2 }], [0.42, 47, { lump: 9, long: 2.6 }], [0.36, 53, { lump: 12, long: 2.2 }], [0.3, 59, { lump: 16, long: 2.4, holes: 0.4 }]],
      decks: [{ i: 1, alt: 1.75, p: 1, vx: -120, C: VAPOUR.rust }, { i: 2, alt: 1.3, p: 1.08, vx: 110, C: VAPOUR.pale }, { i: 1, alt: 0.86, p: 1, vx: -90, C: VAPOUR.storm, flash: true }, { i: 2, alt: 0.45, p: 1.1, vx: 70, C: VAPOUR.rust }, { i: 3, alt: 1.45, p: 1.7, vx: 190, C: VAPOUR.pale, near: true }, { i: 3, alt: 0.5, p: 1.6, vx: -150, C: VAPOUR.rust, near: true }],
      out: { lump: 13, long: 2.1, vx: 130, low: VAPOUR.storm, high: VAPOUR.pale }
    },
    uranus: { air: ramp(LN[5], TP.rink[0], TP.rink[1], TP.rink[2], TP.rink[3], LY[4]), banks: [] },
    neptune: {
      air: ramp(LN[6], LY[0], LN[6], LN[5], LN[3]), up: ramp(LN[0], LN[1], LN[2], LN[3], LN[5]), edge: ramp(TP.rink[0], TP.rink[1], TP.rink[3]), wall: VAPOUR.sea, vx: 190, far: 3, more: 0.1,
      banks: [[1.1, 67, { lump: 10, long: 3.4 }], [0.5, 71, { lump: 7, long: 5, holes: 0.42 }], [0.34, 73, { lump: 11, long: 4.4, holes: 0.46 }]],
      decks: [{ i: 1, alt: 1.5, p: 1, vx: 330, C: VAPOUR.deep }, { i: 1, alt: 0.8, p: 1.1, vx: 420, C: VAPOUR.sea }, { i: 2, alt: 1.3, p: 1.6, vx: 620, C: VAPOUR.sea, near: true }, { i: 2, alt: 0.6, p: 2.2, vx: 520, C: VAPOUR.deep, near: true }],
      out: { lump: 10, long: 3.4, vx: 420, low: VAPOUR.deep, high: VAPOUR.sea }
    }
  };
  /** the banks a film is going to need, one a frame, or all that are missing */
  function bake(F, specs, all) {
    const B = F.S.banks || (F.S.banks = []);
    while (B.length < specs.length) { const [h, seed, o] = specs[B.length]; B.push(bank(wide(F.W), Math.round(F.H * h), seed, o)); if (!all) return; }
  }
  const BOLT = tones(PL[4], PL[5], PL[6], PL[7], P.white);
  /** the decks of a list, near or far ones, D px over the ground */
  function decks(g, F, D, list, near, flash) {
    for (const c of list) if (!!c.near === near && c.C) { const y = (D - c.alt * F.H) * c.p; deck(g, F.S.banks[c.i], c.vx * F.t, y, c.C, flash && c.flash ? { x: F.W * 0.8, y: y + F.H * 0.2, r: F.H * 0.34, C: BOLT } : null, 1); }
  }

  /** how near the planet is on the way in: its middle and its radius */
  function closing(F, u) {
    const S = F.S, { W, H } = F, k = seg(u, 0.03, 0.34), e = soft(k) - 0.07 * Math.sin(PI * seg(k, 0, 0.28));
    const p = mix(S.q, { x: W * 0.5, y: H * 0.52 }, soft(k)); p.r = expo(S.q.r, S.RT, e) * (1 + 0.22 * seg(u, 0.34, 0.5)); p.z = p.r / S.q.r;
    return p;
  }
  function voyage(g, u, F) {
    const { W, H, S } = F, t = V6.t, c = closing(F, u);
    A.sky(W, H).draw(g, t);
    band(g, F, F.old, 1 - seg(u, 0.03, 0.2));
    if (c.z < 60) system(g, S.Q, c.z, S.q, c.x, c.y, t, { skip: F.to, thin: seg(u, 0.24, 0.36) });
    planet(g, F.to, c.x, c.y, c.r, { light: S.q.L, lon: S.q.lon + seg(u, 0.1, 0.5) * 34 });
    /* his ship, from over our shoulder: past us, small, and round toward the light */
    const k = seg(u, 0.1, 0.45), w = bend({ x: -44, y: H * 1.1 }, { x: W * 0.4, y: H * 0.98 }, { x: W * 0.5 + S.RT * 0.35, y: H * 0.52 + S.RT * 0.1 }, out(k, 1.8));
    if (k > 0) rocket(g, w.x, w.y, w.a, lerp(66, 12, out(k, 1.6)), { flame: 1, t });
  }
  /** down through the clouds to the live scene: the planet swells, a wall of cloud rises over it, and under the wall the
      scene comes up. o = { u0, glow, globe } . Returns how far there is to go yet, px; 0: we are there, and g is clear */
  function plunge(g, u, F, o) {
    const { W, H, S } = F, K = WORLD[F.to], u0 = o.u0 || 0.42, D = K.far * H * Math.pow(1 - seg(u, u0 + 0.06, 0.95), 2.2), wall = S.banks[0], wy = lerp(H + 8, -wall.h - 10, seg(u, u0, u0 + 0.26)), under = wy + wall.h - 34;
    if (D < 0.6) return 0;
    if (wy > -24) {
      const c = closing(F, u), k = seg(u, u0 - 0.04, u0 + 0.2);
      A.sky(W, H).draw(g, V6.t);
      if (o.globe) o.globe(c, k); else planet(g, F.to, c.x, lerp(c.y, H * 0.5, k), expo(c.r, H * 3.2, k * k), { light: S.q.L, lon: S.q.lon + seg(u, 0.1, 0.5) * 34, tilt: -0.35 * k });
    }
    if (under < H) {
      const n = K.air.length - 1;
      ladder(g, K.air, y => n * (1 - 0.8 * D / (K.far * H)) - 2 + y / H * 2.2, null, under);
      if (landed(F) && D < H * 1.4) lay(g, awaited(F), D, H * (K.more || 0.45));
    }
    deck(g, wall, K.vx * F.t, wy, K.wall, o.glow, 1);
    return D;
  }
  /** the ship on its way down, from the middle of the frame, to its berth by u = b; D: how far off that still is */
  function settle(F, u, a, b, D) { const at = F.S.at, k = at ? soft(seg(u, a, b)) : 0; return { x: at ? lerp(F.W * 0.5, at.cx, k) : F.W * 0.5, y: at ? lerp(F.H * 0.4, at.cy, k) + (D || 0) * k * k * k : F.H * 0.4, k }; }
  /** the haze of Uranus in its layers, dark toward space, drawn turned by `roll`; k: how much of it */
  function haze(g, F, roll, k) {
    const W = g.W, H = g.H, C = WORLD.uranus.air, n = C.length, c = Math.cos(roll), s = Math.sin(roll), span = lerp(W, H, Math.abs(s)), go = F.t * 5;
    if (k > 0) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (k < 1 && mist(x, y) >= k) continue;
      const dx = x - W / 2, dy = y - H / 2, v = (dx * c + dy * s) / span + 0.5, l = -dx * s + dy * c;
      const q = (v + (vn(v * 14 + 9, l / 70 + go) - 0.5) * 0.34) * n + at4(x + 2, y + 1) - 0.5;
      g.buf[y * W + x] = C[q < 0 ? 0 : q >= n ? n - 1 : q | 0];
    }
  }
  /** where the globe of Saturn stands in its own scene, as space-saturn.js lays it out */
  function overRings(F) {
    const { W, H } = F, s = shell(), l = s ? s._lo() : { top: 20, bot: H - 4, tall: H > W }, h = l.bot - l.top;
    return { x: Math.round(W * (l.tall ? 0.42 : 0.35)), y: Math.round(l.top + h * (l.tall ? 0.45 : H < 130 ? 0.3 : 0.42)), r: Math.round(l.tall ? W * 0.52 : clamp(Math.min(W * 0.33, h * 0.62), 40, 130)) };
  }
  const LAMP = norm([-0.82, 0.5, 0.26]);                                    // and how it lights it

  /** the Sun over Mercury, from its seat in that scene: a third of it is under the horizon */
  function lowSun(F) { const q = seat('sun'), r = q ? (q.h + 2) / 1.5 : F.W * 0.1; return { x: q ? q.x + q.w / 2 - r : F.W * 0.18, y: q ? q.y - q.h / 2 + r : F.H * 0.5, r, reach: r * 2.5 }; }
  const ARRIVE = {
    /* no air at all: the line between day and night goes by under us, the Sun comes up over the edge, and one long burn */
    mercury(g, u, F) {
      const { W, H, S } = F, t = V6.t;
      if (!S.hold) { const c = closing(F, 0.42); S.hold = { name: 'mercury', u0: 0.42, u1: 0.84, r0: c.r, x0: c.x, top0: c.y - c.r, C: VAPOUR.moon, lone: lowSun(F), before: () => A.sky(W, H).draw(g, V6.t), tilt: v => 0.12 - 1.15 * out(seg(v, 0.42, 0.84), 1.7), light: v => between(S.q.L, DAY.mercury, soft(seg(v, 0.42, 0.62))) }; }
      S.hold.after = () => { const c = closing(F, u), s = S.hold.lone, k = soft(seg(u, 0.42, 0.57)); glare(g, lerp(c.x, s.x, k), lerp(c.y, s.y, k), lerp(20, s.r, k)); };      // out from behind the globe
      S.hold.craft = at => { const k = seg(u, 0.46, 0.84), e = out(k, 2); if (k > 0) rocket(g, lerp(W * 0.5, at.cx, soft(k)), lerp(-50, at.cy, e), UP, 66, { flame: 0.6 + 0.4 * Math.sin(PI * Math.min(1, k * 1.1)), t }); };
      touchdown(g, u, F, S.hold);
    },
    /* endless pale cloud, and the hull glows */
    venus(g, u, F) {
      const { S } = F, t = V6.t, hot = Math.sin(PI * seg(u, 0.46, 0.84)), p = settle(F, u, 0.62, 0.9), D = plunge(g, u, F, { glow: { x: p.x, y: p.y + 26, r: 34 + 50 * hot, C: VAPOUR.hot } }), s = settle(F, u, 0.62, 0.9, D);
      if (D) {
        decks(g, F, D, WORLD.venus.decks, false);
        plasma(g, s.x, s.y + 8, PI / 2, hot * 0.9, t, 54); rocket(g, s.x, s.y, UP, 66, { flame: 0.35 + 0.5 * seg(u, 0.7, 0.86), t, outline: hot > 0.45 ? FL[3] : null });
        decks(g, F, D, WORLD.venus.decks, true);
      }
      if (S.at) dust(g, S.at.x, S.at.y + D, seg(u, 0.84, 0.99), F.W * 0.5, VAPOUR.venusLow, { flat: 0.5 });
    },
    /* a line of fire over the edge of the world, then tail first on the flame, in red dust */
    mars(g, u, F) {
      const { W, H, S } = F, t = V6.t;
      const D = plunge(g, u, F, { u0: 0.52, globe: (c, k) => { const top = lerp(c.y - c.r, H * 0.46, soft(seg(u, 0.4, 0.62))), r = expo(c.r, H * 3, soft(seg(u, 0.4, 0.66))), x = lerp(c.x, W * 0.45, k); rim(g, x, top + r, r, Math.min(5, 1 + r / 90), S.q.L, WORLD.mars.edge); planet(g, 'mars', x, top + r, r, { light: S.q.L, lon: S.q.lon + 14 + 20 * k, tilt: -0.6 * k }); } });
      const ks = seg(u, 0.42, 0.62);
      if (ks > 0 && ks < 1) {                                              // the streak: a long tail, and it at the head
        const a = Math.atan2(H * 0.42, W * 0.95), ca = Math.cos(a), sa = Math.sin(a), x = lerp(-30, W * 0.86, out(ks, 1.4)), y = lerp(H * 0.14, H * 0.5, out(ks, 1.4)), n = W * 0.7;
        for (let d = 0; d < n; d++) { const f = 1 - d / n, w = Math.round(3.4 * f * f); for (let j = -w; j <= w; j++) { const X = Math.round(x - ca * d), Y = Math.round(y - sa * d + j); if (f * f * 1.2 > at4(X, Y)) g.p(X, Y, FIRE[clamp(Math.floor(f * 5.6 - Math.abs(j) * 0.8), 0, 5)]); } }
        plasma(g, x, y, a, 1, t, 26); rocket(g, x, y, a, 21, { t });
      }
      const s = settle(F, u, 0.68, 0.9, D);
      if (u > 0.62 && D) {
        const y = lerp(-60, s.y, out(seg(u, 0.62, 0.78), 1.6)), a = turnTo(PI * 0.42, UP, soft(seg(u, 0.67, 0.8)));
        plasma(g, s.x, y, a, 0.9 - seg(u, 0.64, 0.74), t, 50);
        rocket(g, s.x, y, a, 66, { flame: seg(u, 0.72, 0.8), t });
      }
      if (D) decks(g, F, D, WORLD.mars.decks, true);
      if (S.at) dust(g, S.at.x, S.at.y + D, seg(u, 0.83, 0.99), W * 0.7, VAPOUR.rust, { flat: 0.6, n: 44 });
    },
    /* decks of cloud, each blowing against the one above, and somewhere below a flash */
    jupiter(g, u, F) {
      const D = plunge(g, u, F, {}), flash = u > 0.66 && u < 0.76 && ((u * 24 | 0) & 1);
      if (!D) return;
      decks(g, F, D, WORLD.jupiter.decks, false, flash);
      const s = settle(F, u, 0.68, 0.94, D), lean = Math.sin(u * 34) * (1 - s.k);
      rocket(g, s.x + lean * 7, s.y, s.k < 1 ? UP + lean * 0.16 : UP, 66, { flame: 0.55 - 0.3 * s.k, t: V6.t });
      decks(g, F, D, WORLD.jupiter.decks, true, flash);
    },
    /* down to the plane of the rings until they are a floor of lines, thousands, and then pieces of ice around us */
    saturn(g, u, F) {
      const { W, H, S } = F, t = V6.t, k = seg(u, 0.42, 0.62), e = soft(k), c = closing(F, u), G = S.G || (S.G = overRings(F)), pic = awaited(F), at = S.at, dir = at.cx < W / 2 ? -1 : 1;
      if (u < 0.95) {
        A.sky(W, H).draw(g, t);
        planet(g, 'saturn', lerp(c.x, G.x, e), lerp(c.y, G.y, e), expo(c.r, G.r, e), { light: between(S.q.L, LAMP, e), lon: S.q.lon + 34 * seg(u, 0.1, 0.5) + 10 * k, open: Math.max(0.012, lerp(0.3, 0.012, out(k, 1.6))), lean: lerp(-0.32, 0, e), tilt: -0.25 * e });
        skim(g, G, seg(u, 0.52, 0.64), 2.35 + dir * F.t * 0.16);
        through(g, pic, seg(u, 0.74, 0.92), 0, H);
        if (u > 0.5) { const s = settle(F, u, 0.7, 0.93), ks = soft(seg(u, 0.5, 0.64)), a = turnTo(dir > 0 ? -0.12 : PI + 0.12, UP, soft(seg(u, 0.7, 0.88))); rocket(g, lerp(dir > 0 ? -50 : W + 50, s.x, ks), lerp(H * 0.62, s.y, ks), a, 66, { flame: 1 - 0.75 * seg(u, 0.72, 0.9), t }); }
      }
      ice(g, F, u);
    },
    /* all in order, a planet, its sky, its clouds below; and then the whole picture rolls over on its side, as Uranus lies */
    uranus(g, u, F) {
      const { W, H, S } = F, t = V6.t, roll = PI / 2 * (1 - soft(seg(u, 0.52, 0.95))), c = closing(F, u), k = seg(u, 0.42, 0.62), thick = seg(u, 0.48, 0.6), clear = seg(u, 0.6, 0.78);
      if (u > 0.955) return;
      if (thick < 1) { A.sky(W, H).draw(g, t); planet(g, 'uranus', c.x, lerp(c.y, H * 0.9, k * k), expo(c.r, H * 1.6, k * k), { light: S.q.L, lon: S.q.lon + 34 * seg(u, 0.1, 0.5), roll: PI / 2 - roll, lean: -0.1 - PI / 2 + roll }); }
      if (clear < 1) haze(g, F, roll, thick);
      turned(g, awaited(F), roll, clear);
      const s = settle(F, u, 0.62, 0.95), ks = soft(seg(u, 0.42, 0.58));
      rocket(g, lerp(c.x + S.RT * 0.35, s.x, ks), lerp(c.y + S.RT * 0.1, s.y, ks), roll > 0.002 ? turnTo(-0.7, PI + roll, ks) : PI, ks > 0.97 ? 66 : lerp(12, 66, ks), { flame: 0.8 - 0.55 * clear, t });
    },
    /* the wind takes the ship away sideways; it gets its nose round and works its way back against it */
    neptune(g, u, F) {
      const { W, H } = F, t = V6.t, D = plunge(g, u, F, {});
      if (D) {
        decks(g, F, D, WORLD.neptune.decks, false);
        const s = settle(F, u, 0.7, 0.94, D), gust = Math.sin(PI * soft(seg(u, 0.52, 0.86))), a = turnTo(UP + 0.75 * Math.sin(PI * seg(u, 0.52, 0.7)), -PI, soft(seg(u, 0.64, 0.8)));
        rocket(g, s.x + gust * W * 0.3 + Math.sin(u * 60) * 2 * gust, s.y - gust * H * 0.05, a <= -PI + 0.002 ? PI : a, 66, { flame: 0.35 + 0.65 * seg(u, 0.66, 0.76) - 0.3 * seg(u, 0.86, 0.94), t });
        decks(g, F, D, WORLD.neptune.decks, true);
      }
      rush(g, 40, 9, F.t * 700, 70 * Math.sin(PI * seg(u, 0.46, 0.98)), GALE, true);
    }
  };
  const GALE = ramp(LY[3], LY[2], LY[4]);
  /** the thin ring of Uranus, k of it, the half behind the globe or before it */
  function thinRing(g, cx, cy, r, lean, front, k) {
    const c = Math.cos(lean), s = Math.sin(lean), n = Math.ceil(r * 7);
    for (let i = 0; i < n; i++) { const a = i / n * TAU; if ((Math.sin(a) > 0) !== front) continue; const u = Math.cos(a) * r, v = Math.sin(a) * r * 0.24; if (at4(i, front ? 1 : 0) < 0.85 * k) g.p(cx + u * c - v * s, cy + u * s + v * c, LIGHT[front ? 1 : 0]); }
  }
  /** the plane of the rings from just over it, under the globe G: k how far down to it we are, go how far along */
  function skim(g, G, k, go) {
    const W = g.W, H = g.H, sky = A.sky(W, H).buf;
    if (k > 0) for (let y = G.y + 1; y < H; y++) {
      const d = 1 / (y - G.y), z = 9 * d, mip = z > 1.1 ? 8 : z > 0.45 ? 4 : z > 0.2 ? 2 : 1, there = k * 1.7 - (y - G.y) / (H - G.y) * 0.7;
      for (let x = 0; x < W; x++) {
        if (there < 1 && at4(x, y) >= there) continue;
        const wx = (x - G.x) * d * 0.16 + go, c = LINES[(Math.floor(Math.sqrt(wx * wx + z * z * 0.12) * 620 / mip) * mip) & 511];
        g.buf[y * W + x] = c || sky[y * W + x];
      }
    }
  }
  /** pieces of ring ice, near and slow, sliding outward past us */
  function ice(g, F, u) {
    const { W, H } = F, k = seg(u, 0.66, 1);
    if (k > 0 && k < 1) for (let i = 0; i < 16; i++) {
      const born = hash(i, 1, 81) * 0.35, q = seg(k, born, 1); if (q <= 0) continue;
      const a = hash(i, 2, 81) * TAU, d = 0.12 + 0.75 * out(q, 1.6) * (0.5 + hash(i, 3, 81)), r = (2 + 9 * hash(i, 4, 81)) * (0.3 + q);
      vapour(g, W / 2 + Math.cos(a) * d * W * 0.75, H * 0.45 + Math.sin(a) * d * H * 0.9, r * 1.1, r * 0.85, VAPOUR.grey, q > 0.6 ? (1 - q) / 0.4 : 1.1);
    }
  }

  N.film('solar>*', { ms: 2400, open: 0.86, sound: 'film.approach', draw(g, u, F) {
    const S = F.S, K = WORLD[F.to];
    if (!ARRIVE[F.to]) { zip(g, u, F); return; }
    if (!S.Q) { S.Q = solarView(F); S.q = S.Q.b[F.to]; S.RT = Math.round(Math.min(F.W, F.H) * (F.to === 'saturn' ? 0.17 : 0.29)); }
    landed(F); warm(F.to);
    if (K && u > 0.2) bake(F, K.banks, u >= 0.42);
    if (u < 0.03) { g.buf.set(F.old); ringOut(g, S.q.x, S.q.y, S.q.r + 3 + 200 * u, u / 0.05); return; }
    if (u < 0.42) voyage(g, u, F); else ARRIVE[F.to](g, u, F);
  } });

  /** the way up, by kind, until the world is a ball of radius RT round T (u = 0.52); q: it in the solar system */
  const LEAVE = {
    /* the black sky stays, the ground bends and is a ball */
    mercury(g, u, F, T, RT, q) {
      const S = F.S, b = body('mercury');
      const k = soft(seg(u, 0.1, 0.48)), s = S.sun;
      backdrop(g, S.under, S.ridge, 1 - seg(u, 0.16, 0.36), S.under);
      glare(g, lerp(s.x, T.x, k), lerp(s.y, T.y, k), lerp(s.r, 14, k));                          // it sets behind the globe
      rise(g, u, F, { name: 'mercury', u1: 0.52, r1: RT, x1: T.x, top1: T.y - RT, lon: q.lon - 40, roll: b.roll || -0.12, tilt: v => (b.tilt || 0.12) - 0.9 * (1 - v), light: v => between(DAY.mercury, q.L, soft(seg(v, 0.3, 1))) });
      spray(g, S.at.x, S.at.y + F.H * 0.5 * seg(u, 0.08, 0.32), seg(u, 0, 0.32), F.W * 0.8, VAPOUR.moon);
    },
    /* we rise off the plane of the rings, and they open under us */
    saturn(g, u, F, T, RT, q) {
      const { W, H, S } = F, G = S.G || (S.G = overRings(F)), k = seg(u, 0.13, 0.52), e = soft(k), D = H * 1.1 * Math.pow(seg(u, 0.05, 0.34), 2), row = Math.round(G.y + D), old = 1 - seg(u, 0.05, 0.19);
      planet(g, 'saturn', lerp(G.x, T.x, e), lerp(G.y, T.y, e), expo(G.r, RT, e), { light: between(LAMP, q.L, e), lon: q.lon - 40, open: lerp(0.012, 0.3, e), lean: -0.32 * e, tilt: -0.25 * (1 - e) });
      through(g, S.old, old, 0, G.y);
      for (let y = row; y < H; y++) for (let x = 0, i = y * W, j = (y - row + G.y) * W; x < W; x++, i++, j++) if (S.old[j] && mist(x, y - row) < old * 1.4) g.buf[i] = S.old[j];
    },
    /* the picture rolls back upright, the haze closes over it, and it is a planet again */
    uranus(g, u, F, T, RT, q) {
      const roll = PI / 2 * soft(seg(u, 0.02, 0.4)), k = soft(seg(u, 0.26, 0.52)), old = 1 - seg(u, 0.12, 0.28);
      if (u > 0.26) planet(g, 'uranus', T.x, lerp(F.H * 0.9, T.y, k), expo(F.H * 1.6, RT, k), { light: q.L, lon: q.lon - 40, lean: -0.1 });
      haze(g, F, roll, 1 - seg(u, 0.3, 0.42));
      turned(g, F.S.old, roll, old);
    }
  };
  /** and from one with air: what he stood in falls away, its sky goes dark, and its edge comes up round */
  function climb(g, u, F, T, RT, q) {
    const { W, H, S } = F, K = WORLD[F.from], D = S.D, n = K.up.length - 1, kg = seg(u, 0.33, 0.52);
    ladder(g, K.up, y => n * (1 - Math.max(0, D - y) / (H * 0.8)), A.sky(W, H).buf);
    if (kg > 0) {
      const e = soft(kg), r = expo(H * 3.6, RT, e), y = lerp(H + 20, T.y - RT, over(out(kg, 1.6), 0.4)) + r;
      rim(g, T.x, y, r, Math.max(0, Math.min(6, r / 60 - 1)), q.L, K.edge);
      planet(g, F.from, T.x, y, r, { light: q.L, lon: q.lon - 40, tilt: -0.7 * (1 - e) });
    }
    if (D < H * 1.5) lay(g, S.old, D, H * (K.more || 0.5));
  }

  N.film('*>solar', { ms: 2000, open: 0.88, sound: 'film.ascent', draw(g, u, F) {
    const { W, H, S } = F, t = V6.t, key = F.from, K = WORLD[key], way = K && K.out;
    if (!ARRIVE[key]) { zip(g, u, F); return; }
    if (!S.old) {
      emptied(F);
      if (key === 'mercury') { S.hor = groundRow(S.old, W, H); S.ridge = ridge(S.old, W, S.hor); S.sun = lowSun(F); S.under = blank(S.old.slice(), W, H, S.sun, S.sun.reach); }
      if (way) S.list = [{ i: 0, alt: 0.95, p: 1.05, vx: way.vx, C: way.low }, { i: 1, alt: way.low ? 1.25 : 0.7, p: 1.6, vx: -way.vx, C: way.high, near: true }];
    }
    if (landed(F) && (!S.Q || u < 0.3)) S.Q = solarView(F);
    warm(key);
    if (way) bake(F, S.specs || (S.specs = [[0.6, 83, { lump: way.lump, long: way.long }], [0.42, 89, { lump: way.lump * 0.8, long: way.long * 0.9, holes: 0.36 }]]), u > 0.08);
    if (u > 0.945) return;
    if (!S.Q) { g.buf.set(F.old); return; }
    const RT = Math.round(Math.min(W, H) * (key === 'saturn' ? 0.17 : 0.27)), T = { x: W * 0.5, y: H * 0.54 }, D = S.D = 2.7 * H * Math.pow(seg(u, 0.04, 0.5), 1.9), q = S.Q.b[key], kz = soft(seg(u, 0.52, 0.93)), at = S.at;
    A.sky(W, H).draw(g, t);
    if (kz > 0) {
      const z = expo(RT / q.r, 1, kz), p = mix(T, q, kz);
      band(g, F, F.live(), seg(u, 0.74, 0.92));
      system(g, S.Q, z, q, p.x, p.y, t, { skip: key, thin: 1 - seg(u, 0.52, 0.66) });
      planet(g, key, p.x, p.y, q.r * z, { light: q.L, lon: q.lon - 40 * (1 - kz), lean: key === 'uranus' ? -0.1 : undefined });
    } else (LEAVE[key] || climb)(g, u, F, T, RT, q);
    if (way && u < 0.52) {
      decks(g, F, D, S.list, false);
      if (D < H && (key === 'mars' || key === 'venus')) dust(g, at.x, at.y + D, seg(u, 0, 0.34), W * 0.6, way.low || VAPOUR.rust, { flat: 0.6, n: 40 });
    }
    /* the ship: from where it stood, or we catch up with it; then on ahead, a spark, gone */
    const k1 = at.on ? soft(seg(u, 0.02, 0.32)) : out(seg(u, 0.05, 0.36), 2), k2 = seg(u, 0.44, 0.74), hold = { x: W * 0.5, y: H * 0.36 };
    if (k2 <= 0) { const s = mix(at.on ? { x: at.cx, y: at.cy } : at.lie ? { x: -50, y: at.cy } : { x: lerp(at.x, W * 0.5, 0.5), y: -50 }, hold, k1); rocket(g, s.x, s.y, at.lie ? turnTo(PI, UP, soft(seg(u, 0.02, 0.4))) : UP, 66, { flame: 0.5 + 0.5 * k1, t }); }
    else if (k2 < 1) { const w = bend(hold, { x: W * 0.5, y: H * 0.02 }, { x: W * 0.84, y: H * 0.2 }, soft(k2)); rocket(g, w.x, w.y, w.a, lerp(66, 4, out(k2, 1.7)), { flame: 1, t }); }
    else { const k3 = seg(u, 0.74, 0.8); if (k3 < 1) ringOut(g, W * 0.84, H * 0.2, 1 + 6 * k3, k3); }
    if (way && u < 0.52) decks(g, F, D, S.list, true);
  } });

  /* ============================================================== home, quick */
  /** where he is in the pond's picture (its own box of him, moved by its camera) */
  function onPond() {
    const s = V6.instance ? V6.instance('pond') : null, L = s && s._leo, c = s && s._st && s._st.cam, b = L && c && L.bounds ? L.bounds() : null;
    return b ? { x: b.x - Math.round(c.x), y: b.y - Math.round(c.y), w: b.w, h: b.h } : null;
  }
  /** the picture opens along the ship's track like a zip, and what comes is under it */
  function zip(g, u, F) {
    if (!F.S.old) { const s = shell(), c = s && s._cur(); if (N.crafts && N.crafts[F.from] || c && c.id === F.from && c.inst.empty) emptied(F); else F.S.old = F.old; }      // he is in the ship that comes for him, not on the ground too
    const { W, H } = F, t = V6.t, b = g.buf, X = lerp(-70, W + 110, soft(seg(u, 0, 0.66)) * 0.5 + seg(u, 0, 0.66) * 0.5) + W * 0.45 * seg(u, 0.66, 0.92);
    const Y = x => H * (H > W ? 0.6 : 0.62) - (H > W ? 0.24 : 0.2) * H * (x / W) - Math.sin(clamp(x / W, 0, 1) * PI) * H * 0.07;
    const late = Math.pow(seg(u, 0.42, 0.97), 2.2) * H * 1.15, him = F.to === 'pond' && landed(F) ? onPond() : null; let shown = F.to === 'pond' && X > (him ? him.x + him.w / 2 : W * 0.5);      // the ship passes where he will be, and he is out of it
    for (let x = 0; x < W; x++) {
      const back = X - 24 - x, yc = Math.round(Y(x)), seen = him && x >= him.x && x < him.x + him.w, gap = back <= 0 ? 0 : Math.round(Math.pow(back / (W * 0.9), 1.6) * H * 0.5 + late * clamp(back / (W * 0.35), 0, 1));
      for (let y = 0; y < H; y++) {
        const up = y <= yc, s = up ? y + gap : y - gap;
        if (gap > 0 && (up ? s > yc : s <= yc)) continue;                  // the way is open here
        b[y * W + x] = F.S.old[clamp(s, 0, H - 1) * W + x];
      }
      if (seen && gap > 0 && yc - gap < him.y + him.h && yc + gap >= him.y) shown = true;      // the picture has opened on him
      if (gap > 0) for (let i = 0; i < 2; i++) {                           // its teeth, and the light on them
        const e = i ? yc + gap : yc - gap, d = i ? 1 : -1, tooth = ((x + (i ? 4 : 0)) >> 2) & 1, hot = clamp(1.25 - back / (W * 0.75), 0, 1);
        if (e < -4 || e > H + 4) continue;
        g.p(x, e, FIRE[hot > 0.5 ? 5 : hot > 0.2 ? 4 : 3]); g.p(x, e + d, FIRE[hot > 0.5 ? 4 : 3]);
        if (tooth) for (let j = 1; j < 4; j++) g.p(x, e - d * j, j === 3 ? FIRE[2] : FIRE[hot > 0.4 ? 5 : 4]);
        for (let j = 2; j < 7; j++) if (hot * (1 - j / 7) > at4(x, e + d * j)) g.p(x, e + d * j, FIRE[j < 4 ? 2 : 1]);
      }
    }
    /* the tail of light, and the ship at its head */
    const a = Math.atan2(Y(X + 4) - Y(X - 4), 8);
    for (let x = Math.max(0, Math.floor(X - W * 0.4)); x < Math.min(W, X - 20); x++) { const f = 1 - (X - 20 - x) / (W * 0.4), w = Math.round(3 * f), yc = Math.round(Y(x)); for (let j = -w; j <= w; j++) if (f * 1.3 > at4(x, yc + j)) g.p(x, yc + j, FIRE[clamp(Math.floor(f * 6 - Math.abs(j)), 0, 5)]); }
    if (X < W + 60) rocket(g, X, Y(X), a, 66, { flame: 1, t, face: !shown });
  }
  N.film('*>pond', { ms: 1100, open: 0.6, sound: 'film.home', draw: (g, u, F) => zip(g, u, F) });
})();
