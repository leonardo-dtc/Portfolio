'use strict';
/* v6 · space-hole.js: the black hole up close. The look Kip Thorne's team worked
   out for Interstellar, by eye: the disc crosses in front of the shadow, its far
   side is bent up over the top and under the bottom, a thin ring of light hugs
   the shadow with a hair of dark between it and the disc, and the side that turns
   toward us is the brighter one.

   The disc is a field, worked out once per size: per pixel how bright, which of
   the disc's 96 tracks and what angle on it; a frame only looks up the grain of
   that track, turned (the inner tracks run faster). The sky behind is bent by the
   lens equation (a light at distance b from the middle is seen at
   (b + sqrt(b b + 4 E E)) / 2): the haze once, the stars every frame, so
   those that drift near are drawn out into arcs. His ship goes round, small, and
   the hole grows a few px for as long as one stays. Falling in leads to the
   Tesseract (space-tesseract.js) */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.space.place) return;
  const N = V6.space, A = N.art, { noise, ramp, TAU } = A;
  const { clamp, lerp, hash, rng, bay, col } = V6, P = V6.PAL, FL = P.flame, PL = P.plum, SL = P.slate, LY = P.ladder.day;
  const BLACK = col(P.ladder.night[0]), ROLL = -0.16, CR = Math.cos(ROLL), SR = Math.sin(ROLL), FLAT = 0.19;   // the disc: a little tipped, seen nearly edge on
  const TRACKS = 96, GRAIN = 256, OUT = 3.5, INNER = 1.4;                                                // its size in shadow radii
  const HOT = ramp(P.flameDeep, FL[0], FL[1], FL[2], FL[3], FL[4], FL[5]);
  const STAR = [PL[3], SL[5], PL[5], PL[7], FL[3]].map(col);
  /* long thin streaks: smooth along a track, sharp across it */
  const GR = (function () {
    const a = new Float32Array(TRACKS * GRAIN);
    for (let y = 0; y < TRACKS; y++) { const lane = 0.72 + 0.5 * hash(y, 1, 17); for (let x = 0; x < GRAIN; x++) a[y * GRAIN + x] = lane * (0.2 + noise(x / 16, y / 6, 16, 14) * 0.75 + noise(x / 8, y / 1.5, 32, 15) * 0.6); }
    return a;
  })();

  N.place('hole', { up: 'galaxy', bed: 'amb.hole', gain: 1, create(api) {
    let lo = null, hol = null, next = null, bent = null, E = 0, stars = [], bits = [], age = 0;
    const turn = new Float32Array(TRACKS);
    const S = { hole: api.spot('hole', { travel: true, side: 'bottom', on: () => api.go('tesseract') }) };
    const grown = () => (V6.motion ? Math.round(6 * (1 - Math.exp(-age / 30))) : 3);
    function layout(l) {
      lo = Object.assign({}, l); lo.hole = { R0: Math.round(clamp(Math.min(l.fh * 0.22, l.W * 0.135), 14, 44)), x: l.mx, y: l.my };
      lo.hole.R = lo.hole.R0 + grown(); E = lo.hole.R0 * 1.75;
      next = null; hol = begin(lo.hole.R); while (!more(hol, 40)); bend();
      S.hole.side(l.fh * l.px < 440 ? 'right' : 'bottom');          // its card: a low screen has no room under it
      const R = rng(41), n = Math.round(l.W * l.H / 210);
      bits = Array.from({ length: 26 }, (_, i) => ({ a: hash(i, 1, 6) * TAU, r: 1.5 + hash(i, 2, 6) * 2, s: hash(i, 3, 6) }));
      stars = Array.from({ length: n }, () => ({ x: R() * (l.W + 80) - 40, y: R() * l.H, k: R(), v: 0.5 + R() * 0.7 }));
    }
    /* the disc at shadow radius R. As the hole grows the next size is worked out a
       few rows a frame, so no frame has to wait for the whole of it */
    function begin(R) {
      const Q = lo.hole, reach = Math.ceil(R * OUT), x0 = Math.max(0, Q.x - reach), x1 = Math.min(lo.W, Q.x + reach), y0 = Math.max(0, Q.y - Math.round(R * 2.1)), y1 = Math.min(lo.H, Q.y + Math.round(R * 2.1)), max = (x1 - x0) * (y1 - y0);
      return { R, x0, x1, y: y0, y1, n: 0, px: new Int32Array(max), lum: new Float32Array(max), at: new Int32Array(max), trk: new Uint8Array(max) };
    }
    /** `rows` more rows of field f; true once it is whole */
    function more(f, rows) {
      const Q = lo.hole, { R, x0, x1, px, lum, at, trk } = f, gap = R > 24 ? 1.6 / R : 0, end = Math.min(f.y1, f.y + rows);
      let n = f.n;
      for (let y = f.y; y < end; y++) for (let x = x0; x < x1; x++) {
        const dx = x - Q.x, dy = y - Q.y, u = (dx * CR + dy * SR) / R, v = (-dx * SR + dy * CR) / R, d = Math.sqrt(dx * dx + dy * dy) / R, e = Math.sqrt(u * u + (v / FLAT) * (v / FLAT));
        let I = 0, rad = 0, an = 0, dark = d < 1, ring = false;
        if (e > INNER && e < OUT && (v > 0 || d > 1.05)) { const k = (e - INNER) / (OUT - INNER); I = Math.min(1, k * 9) * Math.pow(1 - k, 1.25) * 6.6; rad = e; an = Math.atan2(v / FLAT, u); dark = false; }
        const top = v < 0 ? 1.82 : 1.36, front = v > 0 && I > 2.4;
        if (d >= 1 && d < top && !front) {
          const w = 0.75 / R + 0.012, k = (d - 1) / (top - 1), J = Math.pow(1 - k, 0.9) * (v < 0 ? 6 : 4.4);
          if (d < 1 + w * 1.5) { ring = true; I = 7.6; }                                       // the ring of light itself
          else if (d < 1 + w * 1.5 + gap) I = 1.4;                                              // the hair of dark outside it
          else if (J > I) { I = J; rad = INNER + k * 1.4; an = -Math.abs(Math.atan2(v, u)); }
        }
        if (!I && !dark) continue;
        px[n] = y * lo.W + x; trk[n] = clamp(Math.floor((rad - INNER) / (OUT - INNER) * TRACKS), 0, TRACKS - 1);
        lum[n] = dark ? -1 : ring ? I * (1 + 0.12 * u) : I * (1 + 0.34 * u / Math.max(1, Math.abs(u) + 0.5));   // it turns toward us on the right
        at[n] = rad ? Math.floor(((an / TAU + 1) % 1) * GRAIN) : -1;
        n++;
      }
      f.n = n; f.y = end;
      return end === f.y1;
    }
    /** the haze of the sky, bent round it */
    function bend() {
      const Q = lo.hole, src = A.sky(lo.W, lo.H, { haze: 0.44, key: 'bent', stars: 1e9 });
      bent = new V6.Surface(lo.W, lo.H);
      for (let y = 0; y < lo.H; y++) for (let x = 0; x < lo.W; x++) {
        const dx = x - Q.x, dy = y - Q.y, d2 = Math.max(1, dx * dx + dy * dy), k = 1 - E * E / d2;
        const sx = clamp(Math.round(Q.x + dx * k), 0, lo.W - 1), sy = clamp(Math.round(Q.y + dy * k), 0, lo.H - 1);
        bent.buf[y * lo.W + x] = src.buf[sy * lo.W + sx];
      }
    }
    /** a star at (x, y), as it is seen: pushed out from the hole, and drawn out round it */
    function star(g, x, y, k, t) {
      const Q = lo.hole, dx = x - Q.x, dy = y - Q.y, b = Math.max(0.5, Math.hypot(dx, dy)), d = (b + Math.sqrt(b * b + 4 * E * E)) / 2, a = Math.atan2(dy, dx);
      const c = STAR[k < 0.42 ? 0 : k < 0.7 ? 1 : k < 0.88 ? 2 : k < 0.96 ? 3 : 4], half = Math.min(0.5, (d / b - 1) * 1.6 / d);     // half the arc, radians
      if (half * d < 0.8) { const sx = Q.x + Math.cos(a) * d, sy = Q.y + Math.sin(a) * d; g.p(sx, sy, c); if (k > 0.965 && Math.sin(t * 1.6 + k * 900) > 0.3) { g.p(sx - 1, sy, PL[4]); g.p(sx + 1, sy, PL[4]); g.p(sx, sy - 1, PL[4]); g.p(sx, sy + 1, PL[4]); } return; }
      const n = Math.ceil(half * d);
      for (let i = -n; i <= n; i++) { const q = a + half * i / n; if (Math.abs(i) < n * 0.6 || (i & 1)) g.p(Q.x + Math.cos(q) * d, Q.y + Math.sin(q) * d, Math.abs(i) < n * 0.5 && k > 0.42 ? c : STAR[0]); }
    }
    /** his ship on its way round, there for the size of things: behind the hole it is bent up over it */
    function ship(g, t, front) {
      const Q = lo.hole, a = t * 0.16 + 2.2, wide = Math.min(hol.R * 3.1, lo.W / 2 - 12), z = Math.sin(a), at = q => { const u = Math.cos(q) * wide, v = Math.sin(q) * wide * 0.34; let x = u * CR + v * SR, y = v * CR - u * SR * 0.4; const s = Math.sin(q); if (s < 0) { const b = Math.max(1, Math.hypot(x, y)), d = (b + Math.sqrt(b * b + 4 * E * E * Math.min(1, -s * 1.6))) / 2 / b; x *= d; y *= d; } return [Q.x + x, Q.y + y]; };
      if (alone || (z >= 0) !== front) return;
      const p = at(a), q = at(a + 0.03);
      N.ship.mini(g, p[0], p[1], Math.round(Math.atan2(q[1] - p[1], q[0] - p[0]) * 8 / Math.PI) * Math.PI / 8, { flame: 0.25, t });
    }
    let alone = false;                                              // the films home ask for the picture without his ship: they bring it closer
    function frame(g, t, dt) {
      age += dt;
      const Q = lo.hole, want = Q.R0 + grown();
      if (want !== hol.R) { if (!next || next.R !== want) next = begin(want); if (more(next, 8)) { hol = next; next = null; } }
      Q.R = hol.R;
      g.buf.set(bent.buf);
      const w = lo.W + 80;
      for (const s of stars) star(g, ((s.x + t * s.v * 1.6) % w + w) % w - 40, s.y, s.k, t);
      ship(g, t, false);
      const { px, lum, at, trk, n } = hol, b = g.buf, W = lo.W;
      for (let i = 0; i < TRACKS; i++) turn[i] = t * 0.2 / Math.pow(1 + i * 0.0225, 1.5) * GRAIN;
      for (let i = 0; i < n; i++) {
        const L = lum[i], k = px[i];
        if (L < 0) { b[k] = BLACK; continue; }
        const m = trk[i], y = (k / W) | 0, v = L * (at[i] < 0 ? 1 : 0.34 + GR[m * GRAIN + ((at[i] - turn[m] + 1e6) & (GRAIN - 1))]) + bay(k - y * W, y) - 0.4;
        if (v >= 1) b[k] = HOT[v >= 7 ? 6 : (v | 0) - 1];
      }
      for (const m of bits) {                                       // what is on its way in
        const life = ((t * 0.05 * (1 + m.s) + m.s * 7) % 1), r = lerp(m.r + 1.4, 1.35, life * life), a = m.a + life * 9 / r;
        const u = Math.cos(a) * r, v = Math.sin(a) * r * FLAT;
        if (v < 0 && Math.hypot(u, v) < 1.1) continue;
        g.p(Q.x + (u * CR - v * SR) * Q.R, Q.y + (u * SR + v * CR) * Q.R, m.s > 0.5 ? FL[5] : LY[3]);
      }
      ship(g, t, true);
      if (S.hole.on) {                                                  // the horizon lights, under the disc that crosses it
        const cream = col(P.cream), rose = col(FL[2]);
        for (let j = -Q.R; j <= Q.R; j++) for (let i = -Q.R; i <= Q.R; i++) {
          const d = Math.sqrt(i * i + j * j), x = Q.x + i, y = Q.y + j, k = y * W + x;
          if (d > Q.R || d < Q.R - 9 || x < 0 || y < 0 || x >= W || y >= g.H || b[k] !== BLACK) continue;
          if (d > Q.R - 2.2) b[k] = cream; else if ((d - Q.R + 9) / 9 * 0.6 > bay(x, y)) b[k] = rose;
        }
      }
      S.hole.seat(Q.x, Q.y, Q.R * 2, Q.R * 2);
    }
    return { layout, frame, leave: () => { age = 0; }, empty: (g, t) => { alone = true; try { frame(g, t, 0); } finally { alone = false; } }, rect: () => (lo ? { x: lo.hole.x - lo.hole.R, y: lo.hole.y - lo.hole.R, w: lo.hole.R * 2, h: lo.hole.R * 2 } : null) };
  } });
})();
