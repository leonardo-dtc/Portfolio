'use strict';
/* v6 · sound-night.js: what Night Shift sounds like (round eleven). It is played by ear, so this is half of the game.
   Everything here is worked out by the page (a worker makes the buffers, about 1.2 s), but for the wind, the fire, and a few knocks, doors,
   and steps from recordings the site already had (assets/audio). Nothing here draws, and nothing here knows a rule.

   ==== IN A GAME        const A = V6.night.sound
     A.load()                 a promise: everything is made. Call it as the title window opens. start() calls it, too; a sound that isn't there
                              yet is made on the spot.
     A.start({ haunt })       a night (or the tutorial) begins: wind, fire, a board now and then, the ice. Between the tutorial and midnight call it
                              again and don't call quiet: the clock goes on striking. haunt: false leaves out the breathing behind you.
     A.follow(N, ev, { at, yaw, steps, door })      once a frame, after N.step: N is a night or the tutorial of night-rules.js, ev what the step gave,
                              at and yaw the camera's (cam.eye.at, cam.yaw). This is all a night needs: where everything is, what it does, your own
                              hands, the clock, the tablet. steps: false if the camera's feet play 'night.step' (cam.onstep). With several steps
                              in one frame hand over their events together. With the Deaf ear on it stays silent. Go on calling it after a win: the
                              clock's ring comes from the event 'won'. Then door, 0 .. 1, is how far the door stands open to the morning.
     A.pause() A.resume()     everything holds its breath, and goes on
     V6.night.quiet(fade)     (or A.quiet) all of it out over fade s, 0.3 if not given: dead silence. the picture's scare calls it before a scream. It
                              starts again with start(), not by itself. Leaving the game for another place calls it, too.
     A.morning()              the storm dies down, and then birds and a thaw. follow() calls it at 6 a.m., and rings the clock. Until quiet().
     A.rest()                 lets the buffers go (35 MB), once somebody has left
   V6.sound.play(name, o)     one sound. Names are at SHOT, below. The screams:
     'night.scream.backup' 'night.scream.brace' 'night.scream.case' 'night.scream.resurfacer'      { secs: 0.3 to 1.25, how long the figure is on you }
                              cut off at secs, and then only your own ears ring. 'night.scream', { who } and 'night.bang', { who } are the same.
   Without the rules (a model's page, a test):
     A.ears({ x, z, yaw, lean, atDoor, atWindow, door, shutters, tablet, hiss, wind, wound, near, storm, fire, breath })      once a frame. Only what is
                              given changes. x, z: metres, where the head is; yaw: radians, 0 is toward the fire; atDoor, atWindow 0 .. 1 you stand there (or by x and z);
                              lean 0 .. 1 how close the ear is to the wood or the glass (left out: by those); door 0 .. 1 how far it stands open; shutters 0 .. 1;
                              tablet 0 .. 1; wind 0 | 1 the metronome's motor, wound 0 .. 1 how far it is; near 0 .. 1 the low note; storm; fire
     A.figure(who, what, { near, secs, led })      a presence that goes on, until the next call. what: null, or
                              backup: ice, window, last, push, leave, recoil        resurfacer: rink, roof, chimney, last, push, leave
                              near 0 .. 1 on its way here. led: something else says when it knocks (follow does)
                              The Brace and the Case have none, on purpose: see the next part.

   ==== WHAT MAY BE HEARD OF WHOM
     The Brace is only ever heard at the door, and the Backup only at the window (N.hears): from the middle, the fire, the other side, and under the tablet there is
       nothing of either of them, and nothing else changes, either. Where you can hear them they are loud, and they start as you arrive.
     The Brace: nothing at all on its way. At the door it lands on the boards, and then its motors strain and its steel grinds until it is sent off. Nothing says
       when it is ready. Held off, it turns round, and its steps go away. And its scream.
     The Backup: its gear on the ice and the snow. At the glass it lands against the wall, and then there's its glove on the pane and its breath behind the mask,
       and when its time runs out it pounds on the glass.
     The Case: its metronome, slower and a little lower the less it is wound, and its kicks. When it stops, four strings wind up and snap, the lid falls, and
       claws climb off the wood. After that a plucked string or a claw on a beam now and then, at your left, your right, or behind you. They say
       that it is out. In the last 3 s before it comes there is none, and no other sign either.
     The Resurfacer: all it does, nearer and nearer, and its last chance from everywhere.
     The bench is behind you, at the left, and far away under the tablet's hiss. With the Cabin camera on you hear it through the tablet's little speaker, too: the
       ticking, the winding motor (start, run, stop), and the metronome as it comes back up to speed.
     The clock on the mantel: a hum, only for somebody at the fire. One click at each hour. At 6:00 its two bells, until the spring has run down.

   ==== HOW IT SOUNDS LIKE A ROOM
     Each thing has its place in the cabin's metres. Which ear, how much later in the other one, how dark behind your head, and how far follow from
     where you stand and look. The door and the glass are walls: from the room 15 dB and all but the lowest notes are gone, with your
     ear to them they are nearly open, and what is in the room steps back 5 dB. The tablet's hiss and the storm lie over the quiet things.
     In a last chance the wind falls away: that one is heard from everywhere.
     It has its own way out, past the site's compressor, which would sit on a scream. The last thing in it is a wall at -1.3 dBFS that nothing gets over.
     The site's sound switch and a hidden tab silence all of it.

   ==== LEVELS (measured, both ears together, K-weighted unless it says peak; a scream has to be the loudest thing by far)
     the bed -36 in the middle, -38 at the door and the window; in the storm -29 and -33      a whole night's median by the hour -34 (midnight) to -28 (5 a.m.)
     a scream: peak -3, and -7 over its whole second, there within 3 ms of its start, half or so of it between 2 and 5 kHz
     the loudest other things, for 30 ms: a kick -18 (peak -10), the ring at the fire -16 (peak -9), a last chance in the storm -19 (peak -6.5)
     how far something stands over the bed in the band where it is clearest (calm / storm):
       the metronome 21 / 12 dB in the middle, 15 / 5 at the fire         a pluck or a claw 13 to 20 / 3 to 9, on purpose easy to miss in the storm
       its steps away 17 down to 11 / 11 down to 4
       the clock's click 15 / 7                                           its hum: only within 2 m, and there under the fire
       the bench through the tablet's speaker 13 (it is 8 without)        the motor 11
     tools/v6-sound-levels.mjs measures every name; its --night part plays whole nights and checks what is said above about the Brace and the screams.
     Nobody has listened to a number. If something is wrong to the ear, its loudness is the third thing in its bake(). */
(function () {
  const WORKER = typeof window === 'undefined' && typeof importScripts === 'function';
  const root = WORKER ? self : window;
  const TAU = Math.PI * 2, HI = 44100, LO = 22050;
  const dB = d => Math.pow(10, d / 20), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;

  /* ============================================================ the workshop
     Every sound is worked out here once, sample by sample, into a buffer: at night a sound is one source that plays, so nothing
     is built in the middle of a scare, and what was measured is what is heard. No page is needed: this part runs in a
     worker, off the page's thread (or on it, when a worker can't be had). w = bench(rate, seed, takes) is its tools.
     A path is a number, a line of points [[s, value], ...], or a function of the time. */
  const seeded = a => () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const nameSeed = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  /** a path as a function of time; geo: by ratio, for pitches */
  function path(p, geo) {
    if (typeof p === 'number') return () => p;
    if (typeof p === 'function') return p;
    let i = 1; const n = p.length;
    return t => {
      if (t <= p[0][0]) return p[0][1];
      if (i > 1 && t < p[i - 1][0]) i = 1;
      while (i < n && p[i][0] < t) i++;
      if (i >= n) return p[n - 1][1];
      const a = p[i - 1], b = p[i], u = (t - a[0]) / ((b[0] - a[0]) || 1e-6);
      return geo ? a[1] * Math.pow(b[1] / a[1], u) : a[1] + (b[1] - a[1]) * u;
    };
  }
  function bench(sr, seed, takes) {
    const r = seeded(seed), rr = (a, b) => a + (b - a) * r(), W = { sr, r, rr, path }, len = s => Math.max(2, Math.round(s * sr));
    const z = W.z = s => new Float32Array(len(s));
    W.len = len;
    W.noise = function (s, k) {
      const d = z(s), n = d.length;
      if (k === 'pink') { let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { const x = r() * 2 - 1; a = 0.99765 * a + x * 0.099046; b = 0.963 * b + x * 0.2965164; c = 0.57 * c + x * 1.0526913; d[i] = (a + b + c + x * 0.1848) * 0.22; } }
      else if (k === 'brown') { let l = 0; for (let i = 0; i < n; i++) { l = (l + 0.02 * (r() * 2 - 1)) / 1.02; d[i] = l * 3.5; } }
      else for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
      return d;
    };
    /** a slow random line, -1 .. 1, a new point about `rate` times a second */
    W.wander = function (rate, seedling) {
      const h = seedling || Math.floor(r() * 1e6), v = i => seeded(h + i * 7919)() * 2 - 1;
      return t => { const x = t * rate, i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return lerp(v(i), v(i + 1), k); };
    };
    /** a tone. shape sin, saw, sq (o.w its width), tri. o.jit: how much its pitch trembles, o.ph where it starts */
    W.osc = function (s, f, shape, o) {
      o = o || {}; const d = z(s), n = d.length, F = path(f, true), J = o.jit ? W.wander(o.jr || 30) : null, w = o.w || 0.5; let p = o.ph === undefined ? r() : o.ph;
      const blep = (q, dp) => { if (q < dp) { q /= dp; return q + q - q * q - 1; } if (q > 1 - dp) { q = (q - 1) / dp; return q * q + q + q + 1; } return 0; };
      for (let i = 0; i < n; i += 16) {
        const t = i / sr, dp = Math.min(0.45, F(t) * (J ? 1 + o.jit * J(t) : 1) / sr), e = Math.min(n, i + 16);
        if (shape === 'saw') for (let j = i; j < e; j++) { p += dp; if (p >= 1) p -= 1; d[j] = 2 * p - 1 - blep(p, dp); }
        else if (shape === 'sq') for (let j = i; j < e; j++) { p += dp; if (p >= 1) p -= 1; let q = p + 1 - w; if (q >= 1) q -= 1; d[j] = (p < w ? 1 : -1) + blep(p, dp) - blep(q, dp); }
        else if (shape === 'tri') for (let j = i; j < e; j++) { p += dp; if (p >= 1) p -= 1; d[j] = 4 * Math.abs(p - 0.5) - 1; }
        else for (let j = i; j < e; j++) { p += dp; if (p >= 1) p -= 1; d[j] = Math.sin(TAU * p); }
      }
      return d;
    };
    /** a filter, in place: lp hp bp (its top is 1) pk hs ls (g in dB). f and q may move */
    W.fil = function (x, type, f, q, g) {
      const n = x.length, F = path(f, true), Q = path(q === undefined ? 0.707 : q), still = typeof f === 'number' && typeof q !== 'object' && typeof q !== 'function', A = Math.pow(10, (g || 0) / 40);
      let b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      const coef = (hz, k) => {
        const w = TAU * clamp(hz, 8, sr * 0.47) / sr, c = Math.cos(w), s = Math.sin(w), al = s / (2 * k); let a0;
        if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
        else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = -b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
        else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
        else if (type === 'pk') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
        else { const h = type === 'hs' ? 1 : -1, v = 2 * Math.sqrt(A) * al; b0 = A * (A + 1 + h * (A - 1) * c + v); b1 = -2 * h * A * (A - 1 + h * (A + 1) * c); b2 = A * (A + 1 + h * (A - 1) * c - v); a0 = A + 1 - h * (A - 1) * c + v; a1 = 2 * h * (A - 1 - h * (A + 1) * c); a2 = A + 1 - h * (A - 1) * c - v; }
        b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
      };
      for (let i = 0; i < n; i += 32) {
        if (!i || !still) coef(F(i / sr), Q(i / sr));
        const e = Math.min(n, i + 32);
        for (let j = i; j < e; j++) { const v = x[j], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[j] = y; }
      }
      return x;
    };
    W.gain = (x, g) => { for (let i = 0; i < x.length; i++) x[i] *= g; return x; };
    /** times a path, in place */
    W.env = function (x, p, geo) { const P = path(p, geo), n = x.length; let a = P(0); for (let i = 0; i < n; i += 32) { const e = Math.min(n, i + 32), b = P(e / sr), k = (b - a) / 32; for (let j = i; j < e; j++) x[j] *= a + k * (j - i); a = b; } return x; };
    /** struck: up in a s, down 60 dB in t s */
    W.perc = function (x, a, t) { const n = x.length, A = Math.max(1, a * sr), k = Math.pow(0.001, 1 / (t * sr)); let g = 1; for (let i = 0; i < n; i++) { if (i < A) x[i] *= i / A; else { x[i] *= g; g *= k; } } return x; };
    /** x into d at `at` s, g loud; wrap: round the end of a loop */
    W.add = function (d, x, at, g, wrap) { g = g === undefined ? 1 : g; let i = Math.round((at || 0) * sr); const n = d.length; for (let j = 0; j < x.length; j++, i++) { if (i >= n) { if (!wrap) break; i -= n; } if (i >= 0) d[i] += x[j] * g; } return d; };
    W.mul = function (x, y) { const n = Math.min(x.length, y.length); for (let i = 0; i < n; i++) x[i] *= y[i]; return x; };
    /** a roughness: hz times a second it is d weaker (a scream has 30 to 150 of them) */
    W.rough = function (x, hz, d, pw) { const F = path(hz, true), D = path(d); let p = r(); for (let i = 0; i < x.length; i += 16) { const dp = F(i / sr) / sr, k = D(i / sr), e = Math.min(x.length, i + 16); for (let j = i; j < e; j++) { p += dp; if (p > 1) p -= 1; const s = 0.5 + 0.5 * Math.sin(TAU * p); x[j] *= 1 - k * (pw ? Math.pow(s, pw) : s); } } return x; };
    W.sat = (x, k) => { const m = 1 / Math.tanh(k); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) * m; return x; };
    /** one ringing partial into d: 60 dB down in t s. o: f1 a pitch it falls to in o.g s, a its attack, wrap */
    W.ring = function (d, at, f, a, t, o) {
      o = o || {}; const n = Math.min(Math.ceil(t * 1.15 * sr), o.wrap ? 1e9 : d.length - Math.round(at * sr)), k = Math.pow(0.001, 1 / (t * sr)), at0 = Math.max(1, (o.a || 0.0008) * sr); let i = Math.round(at * sr), g = a;
      if (o.f1) { const G = (o.g || 0.05) * sr; let p = 0; for (let j = 0; j < n; j++, i++) { if (i >= d.length) i -= d.length; p += (j < G ? f * Math.pow(o.f1 / f, j / G) : o.f1) / sr; d[i] += Math.sin(TAU * p) * g * (j < at0 ? j / at0 : 1); g *= k; } return d; }
      const w = TAU * f / sr, c1 = 2 * k * Math.cos(w), c2 = k * k; let y1 = 0, y2 = -a * Math.sin(w) / k;
      for (let j = 0; j < n; j++, i++) { if (i >= d.length) i -= d.length; const y = c1 * y1 - c2 * y2; y2 = y1; y1 = y; d[i] += j < at0 ? y * j / at0 : y; }
      return d;
    };
    /** many at once: list [[times f, gain, s], ...] */
    W.bell = function (d, at, f, a, list, o) { o = o || {}; for (const [m, g, t] of list) W.ring(d, at, f * m * (1 + (o.off || 0) * rr(-1, 1)), a * g, t * (o.t || 1), o); return d; };
    /** a body that x shakes: list [[hz, s to die away, gain], ...]; dry: how much of x itself */
    W.modal = function (x, list, dry) {
      const n = x.length, y = new Float32Array(n);
      for (const [f, t, g] of list) { if (f > sr * 0.46) continue; const k = Math.pow(0.001, 1 / (t * sr)), w = TAU * f / sr, c1 = 2 * k * Math.cos(w), c2 = k * k, b = g * Math.sin(w); let y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const v = b * x[i] + c1 * y1 - c2 * y2; y2 = y1; y1 = v; y[i] += v; } }
      if (dry) for (let i = 0; i < n; i++) y[i] += x[i] * dry;
      return y;
    };
    /** sticks and slips, hz times a second (it trembles by jit): the push builds up and lets go. Drives a body (modal) */
    W.slip = function (s, hz, jit, amp) {
      const d = z(s), n = d.length, F = path(hz, true), A = path(amp === undefined ? 1 : amp); let t = 0;
      for (;;) { const f = Math.max(2, F(t)), q = (1 / f) * (1 + jit * rr(-1, 1)); t += q; const x = t * sr, i = Math.floor(x), u = x - i; if (i >= n - 2) break; const a = A(t) * (0.55 + 0.45 * r()); d[i] += a * (1 - u); d[i + 1] += a * u; d[i + 2] -= a * 0.6; }
      return d;
    };
    /** a crumb of noise: o { f, q, t: 60 dB down in, a: loud } at `at` s, on round the end when wrap */
    W.crumb = function (d, at, f, q, t, a, wrap) {
      const n = Math.ceil(t * sr), w = TAU * Math.min(f, sr * 0.45) / sr, R = Math.exp(-w / (2 * q)), c1 = 2 * R * Math.cos(w), c2 = R * R, b = 1 - R, k = Math.pow(0.001, 1 / n); let y1 = 0, y2 = 0, g = a * 2, i = Math.round(at * sr);
      for (let j = 0; j < n; j++, i++) { if (i >= d.length) { if (!wrap) break; i -= d.length; } const y = b * (r() * 2 - 1) + c1 * y1 - c2 * y2; y2 = y1; y1 = y; d[i] += y * g * (j < 12 ? j / 12 : 1); g *= k; }
      return d;
    };
    /** a pipe or a shaft: ms its length, fb how much comes back, damp how dull (0 .. 1) */
    W.comb = function (x, ms, fb, damp) { const L = Math.max(1, Math.round(ms * sr / 1000)), b = new Float32Array(L); let l = 0, p = 0; for (let i = 0; i < x.length; i++) { const o = b[p]; l = o * (1 - damp) + l * damp; b[p] = x[i] + l * fb; if (++p === L) p = 0; x[i] = x[i] + o; } return x; };
    /** x read faster and slower: every note in it bends together. k: how fast, a path; the answer is s long (x round and round if it runs out) */
    W.bend = function (x, k, s) { const n = len(s), d = new Float32Array(n), K = path(k, true), m = x.length - 1; let p = 0, q = 1; for (let i = 0; i < n; i++) { if (!(i & 15)) q = K(i / sr); const a = Math.floor(p), u = p - a; d[i] = x[a] * (1 - u) + x[a + 1] * u; p += q; if (p >= m) p -= m; } return d; };
    /** a piece of a recording the site has: a copy at our rate, `rate` times as fast; null when it isn't there */
    W.take = function (name, i, rate) { const l = takes && takes[name]; if (!l || !l.length) return null; const s = l[i % l.length], k = 44100 / sr * (rate || 1), n = Math.floor((s.length - 1) / k), d = new Float32Array(n); for (let j = 0; j < n; j++) { const p = j * k, a = Math.floor(p), u = p - a; d[j] = s[a] + (s[a + 1] - s[a]) * u; } return d; };
    /** the first `s` seconds of x as a loop: what comes after them is laid over the start */
    W.loop = function (x, s) { const n = len(s), m = x.length - n, d = x.slice(0, n); for (let i = 0; i < m; i++) { const u = i / m * Math.PI / 2; d[i] = x[i] * Math.sin(u) + x[n + i] * Math.cos(u); } return d; };
    /** a bowed string: two ends of a delay line and a bow between them that grips and slips. v: the bow's speed, p: how hard it
        presses (0 .. 1; near 1 it tears), at: where on the string */
    W.bow = function (s, f, o) {
      const n = len(s), d = new Float32Array(n), F = path(f, true), V = path(o.v), P = path(o.p === undefined ? 0.5 : o.p), N = 4096, M = N - 1, A = new Float32Array(N), B = new Float32Array(N), at = o.at || 0.127, pole = clamp(0.6 - 0.1 * 22050 / sr + (o.dull || 0), 0.1, 0.95), J = W.wander(9), hair = o.hair === undefined ? 0.06 : o.hair;
      let lp = 0, la = 100, lb = 20, v = 0, sl = 3;
      const rd = (b, i, l) => { const x = i - l, k = Math.floor(x), u = x - k; return b[k & M] * (1 - u) + b[(k + 1) & M] * u; };
      for (let i = 0; i < n; i++) {
        if (!(i & 15)) { const t = i / sr, L = Math.min(N - 40, sr / (F(t) * (1 + 0.0025 * J(t))) - 2.2); lb = Math.max(1.5, L * at); la = Math.max(2, L - lb); v = V(t); sl = 5 - 4 * clamp(P(t), 0, 0.98); }
        lp = 0.95 * ((1 - pole) * rd(B, i + N, lb) + pole * lp);
        const b = -lp, k = -0.992 * rd(A, i + N, la), dv = v * (1 + hair * (r() * 2 - 1)) - (b + k), q = Math.abs(dv * sl) + 0.75, h = q * q, g = Math.min(1, 1 / (h * h)) * dv;
        A[i & M] = b + g; B[i & M] = k + g; d[i] = lp;
      }
      return d;
    };
    /** a plucked string: f may glide; t: how long it rings (s to 60 dB); bright 0 .. 1 */
    W.pluck = function (s, f, t, bright) {
      const n = len(s), d = new Float32Array(n), F = path(f, true), N = 4096, M = N - 1, B = new Float32Array(N); let l = 0, L = 100, g = 0.99; const f0 = F(0), n0 = Math.round(sr / f0); let e = 0;
      for (let i = 0; i < n; i++) { if (!(i & 31)) { const h = F(i / sr); L = Math.min(N - 8, sr / h - 0.5); g = Math.pow(0.001, 1 / (t * h)); } const x = i + N - L, k = Math.floor(x), u = x - k, y = B[k & M] * (1 - u) + B[(k + 1) & M] * u; l = l + (y - l) * (0.35 + 0.6 * bright); if (i < n0) { const w = r() * 2 - 1; e += (w - e) * (0.2 + 0.75 * bright); } else e = 0; const v = l * g + e; B[i & M] = v; d[i] = v; }
      return d;
    };
    /** no peak over top: it looks 1.5 ms ahead, turns down in time, and lets go in 60 ms */
    W.limit = function (x, top) {
      const n = x.length, L = Math.round(0.0015 * sr), rel = Math.exp(-1 / (0.06 * sr)), g = new Float32Array(n); let m = 1;
      for (let i = n - 1; i >= 0; i--) { const a = Math.abs(x[i]), q = a > top ? top / a : 1; m = q < m ? q : m + (1 - m) / L; g[i] = m; }
      m = 1; for (let i = 0; i < n; i++) { m = g[i] < m ? g[i] : 1 - (1 - m) * rel; if (m > g[i]) m = g[i]; x[i] *= m; }
      return x;
    };
    W.peak = x => { let m = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > m) m = a; } return m; };
    W.norm = (x, p) => W.gain(x, (p === undefined ? 1 : p) / (W.peak(x) || 1));
    /** how loud it is to an ear (K-weighted RMS): its loudest 50 ms, or all of it for a loop */
    W.loud = function (x, all) {
      const y = W.fil(W.fil(x.slice(), 'hs', 1500, 0.707, 4), 'hp', 60, 0.6), n = y.length, L = Math.min(n, Math.round(0.05 * sr)); let s = 0, m = 0;
      if (all) { for (let i = 0; i < n; i++) s += y[i] * y[i]; return Math.sqrt(s / n); }
      for (let i = 0; i < n; i++) { s += y[i] * y[i]; if (i >= L) s -= y[i - L] * y[i - L]; if (s > m) m = s; }
      return Math.sqrt(m / Math.round(0.05 * sr));
    };
    return W;
  }

  /* ============================================================ what things are made of */
  const STEEL = [[1, 1, 0.24], [1.58, 0.6, 0.18], [2.24, 0.5, 0.14], [2.92, 0.36, 0.1], [4.1, 0.24, 0.07], [5.43, 0.14, 0.05]];      // a tube, a foot plate, a hinge
  const BELL = [[1, 1, 2.6], [2.02, 0.5, 1.8], [2.76, 0.3, 1.2], [4.1, 0.2, 0.7], [5.4, 0.13, 0.42], [6.9, 0.07, 0.28]];                  // the clock's coil
  const PANEL = [[232, 0.11, 1], [385, 0.09, 0.9], [590, 0.07, 0.75], [940, 0.045, 0.5], [1480, 0.03, 0.34], [2300, 0.018, 0.16]];          // a wooden leaf, struck
  const HINGE = [[620, 0.03, 1], [1180, 0.026, 0.9], [1930, 0.02, 0.6], [2870, 0.014, 0.34]], BEAM = [[178, 0.06, 0.9], [306, 0.05, 1], [540, 0.035, 0.7], [890, 0.025, 0.45], [1420, 0.016, 0.24]];
  const HIDE = [[430, 0.016, 1], [860, 0.013, 0.9], [1540, 0.01, 0.6], [2500, 0.007, 0.25]], PANE = [[560, 0.03, 0.8], [1130, 0.034, 1], [1870, 0.026, 0.8], [2740, 0.02, 0.6], [3900, 0.014, 0.35]];
  const VIOLA = [130.81, 196, 293.66, 440];                                       // its open strings, C G D A

  const thump = (w, d, at, f, a, wrap) => { w.ring(d, at, f, a, 0.17, { f1: f * 0.62, g: 0.09, a: 0.002, wrap }); w.crumb(d, at, f * 3.4, 0.8, 0.07, a * 1.2, wrap); return d; };
  const struck = (w, d, at, a, k, body, wrap) => { for (const [f, t, g] of body) w.ring(d, at, f * k * w.rr(0.985, 1.015), a * g * 0.5, t * 1.6, { a: 0.0012, wrap }); w.crumb(d, at, 1100 * k, 0.8, 0.02, a * 0.9, wrap); return d; };
  const clank = (w, d, at, f, a, o) => { o = o || {}; w.bell(d, at, f, a, STEEL, { off: 0.02, t: o.t || 1, wrap: o.wrap }); w.crumb(d, at, 3300, 1, 0.012, a * 1.1, o.wrap); return d; };
  /** something that creaks: hz its slips a second, amp a path, body what it is */
  const creak = (w, s, hz, amp, body, jit) => w.modal(w.slip(s, hz, jit === undefined ? 0.16 : jit, amp), body);
  /** a small geared motor. go: its speed, 0 .. 1; o.push: how hard it works; o.f0, o.f1: slowest and fastest */
  function servo(w, s, go, o) {
    o = o || {}; const G = w.path(go), f0 = o.f0 || 92, f1 = o.f1 || 345, hz = t => f0 + (f1 - f0) * G(t), push = o.push === undefined ? 0.3 : o.push, on = t => { const g = G(t); return Math.min(1, g * 7) * (0.45 + 0.55 * g); };
    const a = w.osc(s, hz, 'saw', { jit: 0.012 + 0.05 * push, jr: 26 }), b = a.slice();
    w.fil(a, 'bp', 940, 0.8); w.fil(b, 'bp', 2250, 1.3); w.add(a, b, 0, 0.8);
    w.add(a, w.osc(s, t => hz(t) * 6.02, 'sin', { jit: 0.004 }), 0, 0.16 + 0.1 * push); w.add(a, w.osc(s, t => hz(t) * 12.05, 'sin'), 0, 0.05 + 0.06 * push);   // the gears' teeth
    const n = w.fil(w.noise(s), 'bp', t => hz(t) * 9, 1.4); w.add(a, n, 0, 0.14 + 0.2 * push);
    w.rough(a, t => 12 + hz(t) / 7, 0.28 + 0.3 * push); w.env(a, on);
    if (push > 0.6) w.sat(a, 1 + push * 2);
    return a;
  }
  /** a filter or a pipe over a loop: it goes round twice, and the second time is kept, so the seam is not heard */
  const round = (x, fn) => { const y = new Float32Array(x.length * 2); y.set(x); y.set(x, x.length); return fn(y).slice(x.length); };
  /** the viola's box round a string */
  const box = (w, x) => { w.fil(x, 'hp', 110, 0.7); w.fil(x, 'pk', 235, 3, 6); w.fil(x, 'pk', 460, 3.5, 5); w.fil(x, 'pk', 1050, 2, 3); w.fil(x, 'pk', 2500, 1.6, 6); return w.fil(x, 'lp', 5200, 0.6); };
  /** a boot or a foot plate in the snow */
  function snowfoot(w, d, at, a, k) {
    const x = w.take('step.snow', Math.floor(w.r() * 5), k); if (x) w.add(d, x, at, a);
    else for (let i = 0; i < 30; i++) w.crumb(d, at + 0.15 * Math.pow(w.r(), 1.4), w.rr(420, 2300) * k, 1.4, 0.016, a * w.rr(0.2, 0.8));
    w.ring(d, at, 118 * k, a * 0.4, 0.12, { f1: 70 * k, g: 0.06, a: 0.004 }); return d;
  }
  /** an engine with four cylinders that is wet inside: rate firings a second. Gives { low, high }: what gets through walls, and what doesn't */
  function diesel(w, s, rate, o) {
    o = o || {}; const low = w.z(s), high = w.z(s), R = w.path(rate), CYL = [1, 0.84, 1.07, 0.78], wrap = o.wrap, k = o.k || 1; let t = 0, i = 0;
    const n = o.n || 1e9;
    while (t < s - 1e-4 && i < n) {
      const f = R(t), a = CYL[i & 3] * w.rr(0.86, 1.1), dt = wrap ? w.rr(0, 0.0012) : w.rr(0, 0.0025), at = Math.min(s - 0.0005, t + dt), up = Math.pow(f / 24, 0.5);
      w.ring(low, at, 98 * k * up, a, 0.085, { f1: 56 * k * up, g: 0.04, a: 0.003, wrap }); w.ring(low, at, 181 * k * up, a * 0.42, 0.06, { a: 0.002, wrap }); w.crumb(low, at, 330 * k, 0.9, 0.04, a * 0.9, wrap);
      w.crumb(high, at + 0.002, 760 * k, 1.2, 0.03, a * 0.8, wrap); w.crumb(high, at + 0.001, 1500 * w.rr(0.9, 1.1), 3, 0.014, a * 0.9, wrap); w.crumb(high, at + 0.0015, 2700 * w.rr(0.92, 1.08), 4, 0.01, a * 0.75, wrap);     // the knock of a cold diesel
      t += 1 / f; i++;
    }
    for (let j = 0, m = Math.round(s * 9 * (o.wet === undefined ? 1 : o.wet)); j < m; j++) { const f = w.rr(210, 520); w.ring(high, w.r() * (s - 0.06), f, w.rr(0.08, 0.3), 0.05, { f1: f * w.rr(1.5, 2.2), g: 0.035, a: 0.004, wrap: true }); }                       // water in the pipe
    return { low, high };
  }
  /** steel on stone, or on steel: it bites, lets go, and bites */
  const SCREECH = [[1720, 0.06, 0.7], [2130, 0.08, 0.9], [2470, 0.07, 1], [2980, 0.08, 1], [3390, 0.07, 0.95], [3910, 0.06, 0.8], [4430, 0.05, 0.6], [5160, 0.04, 0.4], [6240, 0.03, 0.2]];
  function crowd(w, s, n, o) {                                                       // n throats on one open vowel, no two alike
    const g = [0, 1, 2, 3].map(() => w.z(s)), up = w.path(o.up || 1, true);
    for (let i = 0; i < n; i++) {
      const f = o.lo * Math.pow(o.hi / o.lo, w.r()), at = o.late * w.r(), J = w.wander(w.rr(5, 11)), v = w.osc(s - at, t => f * up(t) * (1 + 0.05 * J(t)), 'saw', { jit: 0.02, jr: 60 });
      w.env(v, [[0, 0], [w.rr(0.004, 0.05), 1], [s - at, w.rr(0.6, 1)]]); w.add(g[i & 3], v, at, w.rr(0.5, 1));
    }
    const out = w.z(s), breath = w.noise(s, 'pink');
    g.forEach((x, i) => { const k = [0.9, 1, 1.12, 1.24][i]; w.add(x, breath, 0, 2.2); for (const [f, q, a] of [[830, 5, 1], [1330, 6, 0.8], [2750, 7, 0.75], [3650, 7, 0.55]]) w.add(out, w.fil(x.slice(), 'bp', f * k, q), 0, a); });
    return out;
  }
  /** what all four screams share: 3 ms up, a blow under it, the scream swelling as it comes at you. All of them as loud as each
      other (K-weighted over a second, 6.8 dB under the peak), and a limiter: peak 1, never more */
  function scream(w, x, s, o) {
    o = o || {};
    w.fil(x, 'hp', 150, 0.7); w.limit(w.norm(x, 2.2), 1);
    w.rough(x, o.hz || [[0, 62], [s, 88]], o.rough === undefined ? 0.62 : o.rough, 1.4);
    w.env(x, [[0, 1], [0.05, 0.95], [0.13, 0.62], [0.45, 0.8], [0.85, 1], [s, 1]]); w.sat(w.norm(x), o.hot || 2.6);
    w.fil(x, 'pk', 3200, 0.75, o.edge === undefined ? 5 : o.edge); w.fil(x, 'hs', 7200, 0.7, -5); w.norm(x);
    const b = w.z(0.9), n = w.noise(0.16), a = Math.round(0.0025 * w.sr);
    w.ring(b, 0, 104, 1.15, 0.85, { f1: 38, g: 0.3, a: 0.0025 }); w.ring(b, 0, 212, 0.5, 0.4, { f1: 118, g: 0.2, a: 0.002 });                                           // the blow: you feel it more than you hear it
    w.fil(n, 'bp', [[0, 3200], [0.16, 1100]], 0.5); w.perc(n, 0.0012, 0.15); w.add(b, w.norm(n), 0, 0.95); w.add(x, b, 0, 0.9);
    let g = 1.4, d = x;
    for (let j = 0; j < 7; j++) { d = w.limit(w.sat(w.gain(x.slice(), g), 1.2), 1); w.norm(d); const k = dB(-6.8) / w.loud(d.subarray(0, w.len(1)), true); if (Math.abs(k - 1) < 0.02) break; g = clamp(g * Math.pow(k, 1.7), 0.3, 14); }
    for (let i = 0; i < a; i++) d[i] *= i / a;
    return w.norm(d);
  }

  /* ============================================================ the buffers
     bake(name, how many, loudness, make(w, i), o). Loudness: dB under full scale, K-weighted, of its loudest 50 ms (a loop: of all of
     it), heard from as close as you can get. o.sr LO: for what is dull anyway. o.peak: levelled by its peak instead. o.rec: the
     recordings it would like to have (without them it is made another way, or goes without). */
  const BAKE = {}, ORDER = [];
  function bake(name, n, loud, make, o) { BAKE[name] = Object.assign({ name, n, loud, make, sr: HI }, o); ORDER.push(name); }
  function cook(name, i, takes) {
    const b = BAKE[name], w = bench(b.sr, nameSeed(name) + i * 101, takes), d = b.make(w, i);
    if (b.peak !== undefined) return w.norm(d, dB(b.peak));
    if (!b.loop) { const e = Math.min(d.length, Math.round(0.006 * b.sr)); for (let j = 0; j < e; j++) d[d.length - 1 - j] *= j / e; }
    return w.gain(d, dB(b.loud) / (w.loud(d, b.loop) || 1));
  }

  /* ---- the screams: first, so that they are ready before anything can go wrong */
  const LONG = 1.3;                                                                  // longer than any figure's scare: the game says where it stops
  /* the Brace: every motor in it at full tilt, steel dragged over steel, springs letting go */
  bake('scream.brace', 1, 0, w => {
    const s = LONG, d = servo(w, s, [[0, 0.62], [0.1, 0.8], [0.5, 0.94], [s, 1.3]], { push: 1, f0: 120, f1: 560 }), I = w.wander(70), I2 = w.wander(46);
    const m = w.modal(w.slip(s * 1.7, [[0, 330], [0.4, 520], [s * 1.7, 700]], 0.45, 1), SCREECH.concat(SCREECH.map(([f, t, g]) => [f * 0.561, t * 1.3, g * 0.8])));           // it bends as it is dragged
    const m1 = w.bend(m, t => (0.78 + 0.34 * t) * (1 + 0.05 * I2(t)), s), m2 = w.bend(m.slice(9000), t => (1.5 - 0.42 * t) * (1 + 0.06 * I(t)), s);
    const cry = w.osc(s, t => (2050 + 1500 * Math.min(1, t / 0.9)) * (1 + 0.13 * I(t) + 0.05 * I2(t)), 'saw', { jit: 0.09, jr: 260 }); w.fil(cry, 'bp', t => 2900 + 900 * t, 1.1);
    w.norm(d, 0.62); w.add(d, w.norm(m1), 0, 1.2); w.add(d, w.norm(m2), 0, 0.75); w.add(d, w.norm(cry), 0, 0.6);
    for (const [t, f] of [[0, 610], [0.012, 960], [0.21, 1430], [0.36, 880], [0.52, 1710], [0.63, 1190], [0.79, 2050], [0.9, 990]]) clank(w, d, t, f, 0.7, { t: 1.2 });
    return scream(w, d, s, { hz: [[0, 58], [s, 96]], rough: 0.66, edge: 5 });
  }, { peak: 0 });
  /* the Backup: a stick that breaks, a full rink that roars from a cage, and the horn, torn to pieces */
  bake('scream.backup', 1, 0, w => {
    const s = LONG, d = crowd(w, s, 34, { lo: 150, hi: 560, late: 0.045, up: [[0, 0.8], [0.12, 1.1], [0.7, 1.3], [s, 1.55]] }); w.norm(d);
    const hi = crowd(w, s, 9, { lo: 820, hi: 1500, late: 0.1, up: [[0, 0.8], [0.3, 1.15], [s, 1.5]] }); w.add(d, w.norm(hi), 0, 0.95);
    const h = w.z(s), I = w.wander(13); for (const f of [233.1, 311.1, 329.6, 466.2]) w.add(h, w.osc(s, t => f * (1 + 0.1 * I(t) * Math.min(1, t * 1.6)) * (1 + 0.16 * t), 'sq', { w: 0.32, jit: 0.02, jr: 90 }), 0, 0.5);
    w.fil(h, 'pk', 1250, 1.2, 9); w.fil(h, 'pk', 2900, 1.4, 11); const C = w.wander(27); w.env(h, t => (C(t) > -0.42 ? 1 : 0.06)); w.sat(w.norm(h), 5); w.add(d, w.norm(h), 0, 1.05);     // it comes in shreds
    for (const [t, a, k] of [[0, 1.6, 1.5], [0.009, 1.1, 2.1], [0.5, 0.7, 1.7]]) struck(w, d, t, a, k, PANEL);                                                                              // the stick
    for (let i = 0; i < 9; i++) clank(w, d, w.rr(0.02, 1.1), w.rr(1500, 2700), 0.16);                                                                                                            // the cage
    return scream(w, d, s, { hz: [[0, 47], [s, 74]], rough: 0.6, edge: 7 });
  }, { peak: 0 });
  /* the Resurfacer: the engine run past what it can stand and the auger on the stones, down a shaft of them */
  bake('scream.resurfacer', 1, 0, w => {
    const s = LONG, e = diesel(w, s, [[0, 46], [0.25, 74], [0.8, 112], [s, 150]], { k: 1.5, wet: 0.5 }), d = e.low; w.norm(d); w.sat(d, 3); w.add(d, w.norm(e.high), 0, 1.3);
    const turn = w.path([[0, 15], [s, 31]]), I = w.wander(31), sc = w.bend(w.modal(w.slip(s * 1.8, [[0, 240], [0.5, 460], [s * 1.8, 700]], 0.4, 1), SCREECH), t => (0.72 + 0.5 * t) * (1 + 0.05 * I(t)), s); w.rough(sc, turn, 0.55); w.add(d, w.norm(sc), 0, 1.9);
    const wh = w.osc(s, t => (610 + 1000 * Math.pow(t / s, 0.7)) * (1 + 0.03 * I(t + 7)), 'saw', { jit: 0.05, jr: 90 }); w.fil(wh, 'bp', [[0, 1800], [s, 3700]], 0.9); w.add(d, w.norm(wh), 0, 0.65);                     // the belt
    const n = w.fil(w.noise(s), 'bp', [[0, 1500], [s, 3000]], 0.7); w.add(d, w.norm(n), 0, 0.5);
    w.norm(d); w.comb(d, 6.9, 0.42, 0.25); w.comb(d, 10.3, 0.36, 0.35); clank(w, d, 0, 330, 1.2, { t: 2 }); clank(w, d, 0.004, 505, 0.9, { t: 1.6 });
    return scream(w, d, s, { hz: [[0, 38], [s, 66]], rough: 0.58, edge: 7 });
  }, { peak: 0 });
  /* the Case: its four strings and the bow both going, the wood that shuts on it */
  bake('scream.case', 1, 0, w => {
    const s = LONG, d = w.z(s), go = [[0, 1], [0.12, 1.22], [0.5, 1.7], [0.95, 2.6], [s, 3.3]], K = w.path(go, true);
    VIOLA.forEach((f, i) => {                                                         // the bow is pressed far too hard: it shudders, and the note comes apart
      const J = w.wander(63), T = w.wander(38), x = w.bow(s, t => f * 1.5 * Math.pow(K(t), 1 + 0.12 * i) * (1 + 0.055 * J(t)), { v: t => (0.34 + 0.2 * t) * (0.55 + 0.45 * T(t)), p: [[0, 0.9], [0.3, 0.72], [0.8, 0.93], [s, 0.97]], at: [0.12, 0.1, 0.075, 0.06][i], hair: 0.7, dull: -0.3 });
      w.limit(w.norm(x, 2.5), 1); w.add(d, x, 0, [0.95, 0.85, 0.85, 0.9][i]);
    });
    for (const f of [1244.5, 1318.5, 1396.9, 1480, 1568]) { const J = w.wander(11), x = w.osc(s, t => f * (1 + 0.06 * J(t)) * (1 + 0.42 * t), 'saw', { jit: 0.07, jr: 140 }); w.fil(x, 'pk', 3100, 1, 8); w.add(d, w.norm(x), 0, 0.36); }        // five more, a half step apart
    const h = w.fil(w.noise(s), 'bp', [[0, 2600], [s, 4300]], 0.8); w.rough(h, 74, 0.8); w.add(d, w.norm(h), 0, 0.7);                                                                              // hair on wire
    w.fil(d, 'pk', 460, 2, 5); w.fil(d, 'pk', 2600, 1, 5); w.limit(w.norm(d, 2), 1);
    for (const [t, a] of [[0, 1.5], [0.018, 0.9]]) { struck(w, d, t, a, 0.8, PANEL); thump(w, d, t, 168, a * 0.8); }                                                                              // the lid
    for (const [t, f] of [[0.27, 700], [0.49, 1050], [0.7, 1500], [0.88, 2100]]) { w.crumb(d, t, 2900, 0.6, 0.03, 2.4); w.ring(d, t, f * 2, 0.7, 0.12, { f1: f * 0.4, g: 0.1 }); }               // one by one they go
    return scream(w, d, s, { hz: [[0, 66], [s, 104]], rough: 0.55, edge: 4 });
  }, { peak: 0 });
  /* and after it: your own ears. Nothing else is left */
  bake('ring', 1, -52, w => {
    const s = 3.2, d = w.osc(s, 3960, 'sin'); w.add(d, w.osc(s, 3961.1, 'sin'), 0, 0.7); w.add(d, w.osc(s, 5210, 'sin'), 0, 0.22); w.env(d, [[0, 0], [0.02, 1], [0.5, 0.8], [s, 0]]);
    const n = w.fil(w.noise(s, 'brown'), 'lp', 210, 0.7); w.env(n, [[0, 0], [0.05, 0.5], [1.4, 0.12], [s, 0]]); return w.add(d, n, 0, 1.2);
  });

  /* ---- you */
  bake('step', 5, -35, (w, i) => {
    const d = w.z(0.42), k = w.rr(0.93, 1.07), x = w.take('step.wood', i, 0.95 * k); if (x) w.add(d, x, 0, 0.4);
    w.ring(d, 0, 98 * k, 0.45, 0.15, { f1: 62 * k, g: 0.05, a: 0.004 }); for (const [f, a, t] of [[212, 0.34, 0.09], [335, 0.26, 0.07], [560, 0.15, 0.045], [930, 0.07, 0.03]]) w.ring(d, 0.001, f * k, a, t, { a: 0.0016 });
    w.crumb(d, 0, 1500 * k, 0.9, 0.018, 0.2); const n = w.fil(w.noise(0.13, 'pink'), 'bp', [[0, 800], [0.13, 1700]], 0.8); w.env(n, [[0, 0], [0.03, 0.5], [0.07, 0.2], [0.13, 0]]); w.add(d, n, 0.05, 0.32);
    if (i === 2 || i === 4) w.add(d, creak(w, 0.24, [[0, 34], [0.12, 62], [0.24, 40]], [[0, 0], [0.08, 0.8], [0.24, 0]], BEAM), 0.09, 0.16);               // two boards of the five complain
    return d;
  }, { rec: ['step.wood'] });
  bake('cloth', 3, -45, (w, i) => { const s = 0.42, d = w.z(s), n = w.noise(s, 'pink'), F = w.wander(26); w.fil(n, 'bp', [[0, 1100], [0.2, 2300], [s, 1300]], 0.7); w.env(n, t => Math.sin(Math.PI * t / s) * (0.55 + 0.45 * F(t))); w.add(d, n); for (let j = 0; j < 5 + i; j++) w.crumb(d, w.rr(0.04, 0.34), w.rr(1600, 3600), 2, 0.01, 0.12); return d; });
  /* breath: air through a throat. o: hz its vowel, rasp what catches in it */
  const air = (w, s, env, f, bright, rasp) => {
    const n = w.noise(s), d = w.z(s), J = w.wander(13), F = w.path(f, true); for (const [k, q, a] of [[1, 3, 1], [2.1, 4, 0.7], [4.3, 5, 0.4 * bright], [6.4, 4, 0.22 * bright]]) w.add(d, w.fil(n.slice(), 'bp', t => F(t) * k, q), 0, a);
    if (rasp) w.add(d, w.modal(w.slip(s, [[0, 44], [s, 30]], 0.3, 1), [[330, 0.02, 1], [760, 0.015, 0.6], [1500, 0.01, 0.3]]), 0, rasp);
    const E = w.path(env); return w.env(d, t => E(t) * (0.82 + 0.18 * J(t)));
  };
  bake('breath.in', 2, -42, w => air(w, 0.95, [[0, 0], [0.3, 0.4], [0.72, 1], [0.86, 0.5], [0.95, 0]], [[0, 520], [0.9, 760]], 1.3));
  bake('breath.out', 2, -42, w => air(w, 1.25, [[0, 0], [0.1, 0.9], [0.4, 0.7], [1.25, 0]], [[0, 640], [1.2, 430]], 0.8));
  bake('gasp', 2, -35, w => air(w, 0.4, [[0, 0], [0.05, 0.6], [0.24, 1], [0.32, 0.3], [0.4, 0]], [[0, 700], [0.3, 1050]], 1.8));
  /* this one is behind a mask, and in no hurry */
  bake('other', 2, -43, (w, i) => { const s = 4.4, d = w.z(s); w.add(d, air(w, 1.7, [[0, 0], [0.5, 0.5], [1.4, 1], [1.7, 0]], [[0, 300], [1.6, 390]], 0.7, 0.05)); w.add(d, air(w, 2.2, [[0, 0], [0.15, 1], [0.9, 0.7], [2.2, 0]], [[0, 370], [2.1, 250]], 0.5, 0.2 + 0.1 * i), 2.05, 1.15); w.comb(d, 1.1, 0.45, 0.4); return w.fil(d, 'lp', 2600, 0.6); }, { sr: LO });

  /* ---- the door */
  bake('latch', 2, -30, (w, i) => { const d = w.z(0.4), k = 1 - 0.06 * i; w.crumb(d, 0, 2600 * k, 2, 0.02, 0.8); w.ring(d, 0, 1240 * k, 0.2, 0.05); for (let t = 0.02; t < 0.11; t += 0.012) w.crumb(d, t, w.rr(900, 1700), 1.5, 0.014, 0.22); clank(w, d, 0.13, 700 * k, 0.6, { t: 0.55 }); thump(w, d, 0.13, 190, 0.45); w.crumb(d, 0.2, 1900 * k, 2, 0.02, 0.3); return d; });
  bake('door.crack', 2, -31, (w, i) => {                                             // a hand's width, on an old hinge
    const d = w.z(0.95), x = w.take('hut.door.open', i, 0.86), c = creak(w, 0.75, [[0, 26], [0.2, 58], [0.45, 88], [0.75, 36]], [[0, 0], [0.1, 0.6], [0.4, 1], [0.75, 0]], HINGE); w.norm(c);
    if (x) w.add(d, w.norm(x), 0.02, 0.8); w.add(d, c, 0.06, x ? 0.4 : 0.9); const n = w.fil(w.noise(0.9, 'pink'), 'bp', [[0, 400], [0.9, 900]], 0.7); w.env(n, [[0, 0], [0.6, 0.3], [0.9, 0]]); return w.add(d, n, 0.03, 0.6);
  }, { rec: ['hut.door.open'] });
  bake('door.shut', 2, -27, (w, i) => { const d = w.z(0.8), x = w.take('hut.door.close', i, 0.88); if (x) w.add(d, w.norm(x), 0, 0.7); else w.add(d, w.norm(creak(w, 0.2, [[0, 80], [0.2, 40]], [[0, 0.6], [0.2, 0]], HINGE)), 0, 0.3); thump(w, d, 0.16, 128, 1); struck(w, d, 0.16, 0.6, 0.72, PANEL); clank(w, d, 0.24, 760, 0.25, { t: 0.5 }); return d; }, { rec: ['hut.door.close'] });
  bake('hold', 3, -30, (w, i) => { const d = w.z(0.55); thump(w, d, 0, 112 + 8 * i, 1); struck(w, d, 0.002, 0.35, 0.6, PANEL); w.add(d, creak(w, 0.4, [[0, 22], [0.4, 12]], [[0, 0], [0.06, 1], [0.4, 0]], BEAM), 0.05, 0.4); const n = w.fil(w.noise(0.2, 'pink'), 'bp', 1500, 0.7); w.perc(n, 0.02, 0.2); return w.add(d, n, 0, 0.25); });
  bake('letgo', 2, -38, w => { const d = w.z(0.35); w.add(d, creak(w, 0.22, [[0, 14], [0.22, 26]], [[0, 0.8], [0.22, 0]], BEAM), 0, 0.5); thump(w, d, 0.02, 92, 0.35); w.crumb(d, 0.1, 1700, 1, 0.05, 0.2); return d; });

  /* ---- the window */
  const leaf = (w, d, at, a, k) => { struck(w, d, at, a, k, PANEL); thump(w, d, at, 150 * k, a * 0.5); };
  const hook = (w, d, at, a) => { w.bell(d, at, 2150, 0.22 * a, STEEL, { off: 0.03, t: 0.5 }); w.crumb(d, at, 3900, 2, 0.01, 0.4 * a); };
  bake('shutters.shut', 2, -26, w => { const d = w.z(0.75), n = w.fil(w.noise(0.2, 'pink'), 'bp', [[0, 500], [0.18, 1200]], 0.7); w.env(n, [[0, 0], [0.15, 1], [0.2, 0]]); w.add(d, n, 0, 0.5); leaf(w, d, 0.17, 0.9, 1.05); leaf(w, d, 0.235, 1, 0.94); w.crumb(d, 0.28, 1300, 1, 0.04, 0.3); hook(w, d, 0.4, 1); hook(w, d, 0.43, 0.5); return d; });
  bake('shutters.open', 2, -32, w => { const d = w.z(0.9), c = creak(w, 0.45, [[0, 30], [0.25, 74], [0.45, 40]], [[0, 0], [0.15, 1], [0.45, 0]], HINGE); hook(w, d, 0, 1); hook(w, d, 0.05, 0.6); w.add(d, w.norm(c), 0.1, 0.35); leaf(w, d, 0.52, 0.45, 1.1); leaf(w, d, 0.6, 0.35, 1); return d; });

  /* ---- the plush Freddy's nose: the honk Leonardo gave (audio/honk.mp3). If the file doesn't come, a rubber bulb with a reed in it, made here */
  bake('boop', 1, -19, w => {
    const x = w.take('honk', 0); if (x) { const h = w.z(0.8); return w.add(h, x, 0, 1); }
    const d = w.z(0.46), k = 1, a = 0.13, b = 0.1;
    const q = w.osc(a, [[0, 520 * k], [0.03, 610 * k], [a, 470 * k]], 'saw'); w.fil(q, 'bp', [[0, 900], [0.04, 1700], [a, 1050]], 1.4); w.env(q, [[0, 0], [0.008, 1], [0.08, 0.8], [a, 0]]); w.add(d, w.norm(q), 0, 0.9);
    const c = w.osc(b, [[0, 760 * k], [b, 1080 * k]], 'tri'); w.env(c, [[0, 0], [0.02, 0.8], [0.07, 0.5], [b, 0]]); w.add(d, w.norm(c), 0.2, 0.34);
    const n = w.fil(w.noise(0.3, 'pink'), 'bp', [[0, 1500], [0.3, 2900]], 0.9); w.env(n, [[0, 0.5], [0.1, 0.25], [0.2, 0.6], [0.3, 0]]); w.add(d, n, 0, 0.16); thump(w, d, 0, 210, 0.22); return d;
  }, { rec: ['honk'] });

  /* ---- the flashlight, the fire */
  bake('beam.on', 2, -37, w => { const d = w.z(0.3), x = w.take('lab.knob', 0, 1.1); if (x) w.add(d, w.norm(x), 0, 0.25); w.crumb(d, 0, 2900, 2, 0.012, 0.9); w.ring(d, 0, 1650, 0.2, 0.03); w.crumb(d, 0.034, 2100, 2.4, 0.016, 1.1); w.ring(d, 0.034, 880, 0.3, 0.05); w.bell(d, 0.035, 3100, 0.07, STEEL, { t: 0.6 }); return d; }, { rec: ['lab.knob'] });
  bake('beam.off', 2, -40, w => { const d = w.z(0.2); w.crumb(d, 0, 1800, 2.2, 0.016, 1); w.ring(d, 0, 760, 0.3, 0.05); return d; });
  const spray = (w, d, at, n, span, f, a) => { for (let i = 0; i < n; i++) w.crumb(d, at + span * Math.pow(w.r(), 1.7), f * Math.pow(2, w.rr(-0.8, 0.9)), 1.6, w.rr(0.003, 0.012), a * Math.pow(w.r(), 2)); };
  bake('log.lift', 2, -33, (w, i) => { const d = w.z(1.5); for (const [t, a, k] of [[0.05, 0.7, 1.5], [0.19, 0.4, 1.9], [0.62, 0.5, 1.3], [1.18, 0.3, 1.7]]) { struck(w, d, t, a, k * (1 + 0.06 * i), PANEL); } const n = w.fil(w.noise(1.4, 'pink'), 'bp', [[0, 1500], [0.6, 900], [1.4, 1600]], 1); const J = w.wander(40); w.env(n, t => Math.max(0, J(t)) * Math.sin(Math.PI * t / 1.4)); return w.add(d, n, 0.03, 0.9); });   // bark, and the ones under it
  bake('log.on', 3, -27, (w, i) => {
    const d = w.z(1.9), x = w.take('fire.log', i, 0.9); if (x) w.add(d, x, 0, 0.5); thump(w, d, 0, 122, 1); struck(w, d, 0.003, 0.5, 0.85, PANEL); struck(w, d, 0.11, 0.25, 1.1, PANEL); spray(w, d, 0.02, 46, 1.1, 2100, 1.6);
    const n = w.fil(w.noise(1.8, 'pink'), 'bp', [[0, 500], [0.35, 1500], [1.8, 600]], 0.6); w.env(n, [[0, 0], [0.08, 0.3], [0.4, 0.7], [1.8, 0]]); return w.add(d, n, 0.04, 0.8);                         // and it takes
  }, { rec: ['fire.log'] });
  bake('bellows', 3, -30, (w, i) => {
    const s = 0.8, d = w.z(s), J = w.wander(22), n = w.fil(w.noise(s), 'bp', [[0, 480], [0.25, 1350], [0.5, 800]], 1.1); w.env(n, t => clamp(t / 0.06, 0, 1) * clamp((0.5 - t) / 0.25, 0, 1) * (0.8 + 0.2 * J(t))); w.add(d, n, 0, 1.4);
    const f = w.fil(w.noise(s, 'brown'), 'lp', 520, 0.7); w.env(f, [[0, 0], [0.18, 0.4], [0.36, 1], [s, 0]]); w.add(d, f, 0, 1.6); w.add(d, w.norm(creak(w, 0.3, [[0, 52], [0.3, 96]], [[0, 0], [0.1, 1], [0.3, 0]], HIDE)), 0.02, 0.22); w.add(d, w.norm(creak(w, 0.2, [[0, 90], [0.2, 55]], [[0, 0], [0.1, 1], [0.2, 0]], HIDE)), 0.54, 0.13); struck(w, d, 0.5, 0.12, 1.4 + 0.1 * i, PANEL); spray(w, d, 0.2, 10, 0.5, 2300, 0.8); return d;
  });

  /* ---- the metronome's motor, on the bench behind you: a small geared motor on a spring with a ratchet. The loop spins up and runs down by its speed */
  const tooth = (w, d, t, k, a, wrap) => { w.crumb(d, t, 3000 * k, 3, 0.007, a, wrap); w.bell(d, t, 1780 * k, 0.1 * a, STEEL, { t: 0.2, off: 0.02, wrap }); w.ring(d, t, 415 * k, 0.2 * a, 0.04, { a: 0.0015, wrap }); };
  bake('wind.click', 2, -35, (w, i) => { const d = w.z(0.2), k = 1 - 0.12 * i; w.crumb(d, 0, 2300 * k, 2, 0.013, 1); w.ring(d, 0, 640 * k, 0.24, 0.045); if (i) { tooth(w, d, 0.045, 0.9, 0.5); tooth(w, d, 0.115, 0.86, 0.25); } return d; });      // its switch: on, and off with the last two teeth
  bake('wind.run', 1, -32, w => { const s = 2, d = w.loop(servo(w, s + 0.3, 1, { push: 0.42, f0: 70, f1: 172 }), s); w.norm(d, 0.5); for (let j = 0; j < 22; j++) tooth(w, d, (j / 11 + 0.02 + w.rr(-0.004, 0.004)) % s, 1 + 0.03 * w.rr(-1, 1), 0.5 + 0.16 * (j & 1), true); return d; }, { loop: true });
  bake('wind.full', 1, -30, w => { const d = w.z(0.6); for (const [t, a] of [[0, 0.7], [0.05, 0.9], [0.1, 0.6], [0.19, 0.4]]) tooth(w, d, t, 0.92, a); w.bell(d, 0.052, 520, 0.3, [[1, 1, 0.45], [2.7, 0.4, 0.2], [5.2, 0.2, 0.1]]); return d; });      // nothing left to wind: the clutch slips, and the spring says so

  /* ---- the tablet */
  bake('tab.up', 1, -36, w => { const d = w.z(0.42), n = w.fil(w.noise(0.2, 'pink'), 'bp', 1700, 0.8); w.env(n, [[0, 0], [0.05, 1], [0.2, 0]]); w.add(d, n, 0, 0.5); struck(w, d, 0.03, 0.3, 2.2, HIDE); const t = w.osc(0.3, [[0, 180], [0.14, 960], [0.3, 1210]], 'tri'); w.env(t, [[0, 0], [0.12, 0.25], [0.3, 0]]); w.add(d, t, 0.1, 0.6); w.crumb(d, 0.12, 3600, 1.6, 0.03, 0.7); return d; });
  bake('tab.down', 1, -35, w => { const d = w.z(0.4), t = w.osc(0.16, [[0, 1100], [0.16, 130]], 'tri'); w.env(t, [[0, 0.3], [0.16, 0]]); w.add(d, t, 0, 0.6); w.crumb(d, 0, 3000, 1.4, 0.03, 0.5); thump(w, d, 0.17, 170, 0.8); struck(w, d, 0.17, 0.4, 1.5, HIDE); const n = w.fil(w.noise(0.2, 'pink'), 'bp', 1300, 0.8); w.env(n, [[0, 0], [0.08, 1], [0.2, 0]]); return w.add(d, n, 0.06, 0.4); });
  bake('tab.cam', 4, -35, (w, i) => { const d = w.z(0.2), n = w.noise(0.15); w.fil(n, 'bp', w.rr(2200, 3600), 0.6); w.rough(n, w.rr(48, 90), 0.8, 2); w.env(n, [[0, 1], [0.05, 0.6], [0.15, 0]]); w.add(d, n, 0.008, 0.6); w.crumb(d, 0, 1900 + 200 * i, 3, 0.012, 1.2); w.ring(d, 0, 540, 0.25, 0.03); return d; });
  bake('tab.static', 4, -31, (w, i) => { const s = 0.4 + 0.05 * i, d = w.noise(s), J = w.wander(34); w.fil(d, 'hp', 700, 0.7); w.fil(d, 'lp', 6800, 0.7); w.env(d, t => (0.25 + 0.75 * Math.abs(J(t))) * clamp((s - t) / 0.2, 0, 1)); w.rough(d, 60, 0.6, 3); const b = w.osc(s, 120, 'sq', { w: 0.2 }); w.fil(b, 'bp', 1500, 0.7); w.env(b, t => (J(t + 9) > 0 ? 0.6 : 0) * (1 - t / s)); return w.add(d, b, 0, 0.7); });
  bake('tab.dead', 1, -31, w => { const s = 1, d = w.osc(s, [[0, 1500], [0.1, 760], [0.55, 58], [s, 40]], 'saw'); w.fil(d, 'lp', [[0, 4200], [0.5, 380], [s, 200]], 0.8); w.env(d, [[0, 0.8], [0.5, 0.5], [0.62, 0]]); w.crumb(d, 0, 3000, 0.8, 0.05, 1.4); w.crumb(d, 0.6, 2200, 2, 0.02, 0.9); w.ring(d, 0.6, 330, 0.3, 0.12); return d; });
  bake('tab.back', 1, -39, w => { const d = w.z(0.5); w.crumb(d, 0, 2400, 2, 0.012, 0.8); for (const [t, f] of [[0.06, 740], [0.19, 1110]]) w.ring(d, t, f, 0.4, 0.16, { a: 0.006 }); return d; });
  bake('tab.low', 1, -40, w => { const d = w.z(0.3); for (const t of [0, 0.11]) w.ring(d, t, 587, 0.4, 0.09, { a: 0.005 }); return d; });
  bake('tab.hiss', 1, -39, w => { const s = 5, x = w.fil(w.fil(w.noise(s + 0.4), 'hp', 650, 0.6), 'lp', 6500, 0.6), J = w.wander(7); w.env(x, t => 0.8 + 0.2 * J(t)); const d = w.loop(x, s), b = w.osc(s, 120, 'sq', { w: 0.13, ph: 0 }), c = w.osc(s, 60, 'saw', { ph: 0 }); w.add(b, c, 0, 0.8); w.add(d, round(b, y => w.fil(y, 'bp', 1100, 0.5)), 0, 0.55); for (let i = 0; i < 26; i++) w.crumb(d, w.r() * s, w.rr(1200, 5000), 1.5, 0.01, 1.6 * w.r() * w.r(), true); return d; }, { loop: true, sr: LO });

  /* ---- the Brace: motors, steel, straps; one leg short. It comes without a sound. At the door it lands, hard, and then its motors work and its joints grind
     there until it goes: it turns round, and its steps go away */
  bake('brace.here', 2, -19, (w, i) => {                                             // one foot, the short one, and then all of its weight
    const d = w.z(1.7); thump(w, d, 0, 104, 1.2); struck(w, d, 0.001, 0.9, 0.58, PANEL); clank(w, d, 0.003, 610 + 30 * i, 0.5); thump(w, d, 0.24, 88, 1.3); struck(w, d, 0.241, 1, 0.52, PANEL); clank(w, d, 0.243, 470 + 20 * i, 0.6, { t: 1.5 });
    w.add(d, w.norm(servo(w, 1.15, [[0, 0], [0.08, 0.9], [0.3, 1.1], [0.55, 0.5], [0.8, 0.85], [1.15, 0]], { push: 0.9, f0: 84, f1: 330 })), 0.3, 0.7); w.add(d, w.norm(creak(w, 0.7, [[0, 30], [0.3, 92], [0.7, 40]], [[0, 0], [0.15, 1], [0.7, 0]], HINGE)), 0.42, 0.5); return d;
  });
  bake('brace.motor', 4, -18.8, (w, i) => {                                            // it shifts its weight: a motor that is asked for too much, a dry joint, a strut that knocks
    const s = [0.8, 1.05, 0.7, 0.95][i], go = [[[0, 0], [0.1, 0.8], [0.45, 1], [0.6, 0.45], [s, 0]], [[0, 0], [0.12, 0.5], [0.4, 0.62], [0.55, 1.05], [0.85, 0.9], [s, 0]], [[0, 0], [0.06, 1], [0.25, 0.3], [0.38, 0.95], [s, 0]], [[0, 0], [0.3, 0.5], [0.62, 1.15], [s, 0]]][i], d = w.z(s + 0.5);
    w.add(d, w.norm(servo(w, s, go, { push: 0.92, f0: 78, f1: 360 })), 0, 0.8); w.add(d, w.norm(creak(w, 0.55, [[0, 38], [0.25, 110 + 14 * i], [0.55, 52]], [[0, 0], [0.12, 1], [0.35, 0.7], [0.55, 0]], HINGE)), 0.12 + 0.05 * i, 0.55);
    clank(w, d, s * 0.92, 540 + 45 * i, 0.5, { t: 1.3 }); if (i & 1) clank(w, d, s * 0.92 + 0.09, 760, 0.3); thump(w, d, s * 0.92, 120, 0.5); return d;
  });
  bake('brace.turn', 2, -29, (w, i) => { const s = 0.75, d = servo(w, s, [[0, 0], [0.05, 0.55], [0.2, 0.9 + 0.12 * i], [0.31, 0.2], [0.4, 0.6], [0.56, 0.38], [0.67, 0]], { push: 0.5 }); w.norm(d, 0.7); snowfoot(w, d, 0.32, 0.6, 0.95); w.add(d, w.norm(creak(w, 0.3, [[0, 24], [0.3, 46]], [[0, 0], [0.1, 1], [0.3, 0]], HIDE)), 0.12, 0.1); return d; }, { rec: ['step.snow'] });
  const swing = (w, d, at, len, up) => w.add(d, w.norm(servo(w, len, [[0, 0], [len * 0.25, up], [len * 0.7, up * 0.8], [len, 0]], { push: 0.4 })), at, 0.3);
  bake('brace.snow.long', 3, -31, (w, i) => { const d = w.z(0.62); swing(w, d, 0, 0.27, 0.8); snowfoot(w, d, 0.26, 1, 0.84); clank(w, d, 0.262, 590 + 20 * i, 0.3, { t: 0.7 }); return d; }, { rec: ['step.snow'] });
  bake('brace.snow.short', 3, -32, (w, i) => { const d = w.z(0.42); snowfoot(w, d, 0, 0.9, 1.02); clank(w, d, 0.001, 760 + 25 * i, 0.24, { t: 0.5 }); swing(w, d, 0.05, 0.16, 0.95); return d; }, { rec: ['step.snow'] });
  bake('brace.board.long', 3, -26, (w, i) => { const d = w.z(0.8); swing(w, d, 0, 0.27, 0.8); thump(w, d, 0.26, 108, 1); struck(w, d, 0.261, 0.55, 0.62, PANEL); clank(w, d, 0.262, 590 + 20 * i, 0.32); w.add(d, w.norm(creak(w, 0.35, [[0, 20], [0.35, 38]], [[0, 0], [0.1, 1], [0.35, 0]], BEAM)), 0.33, 0.18); return d; });
  bake('brace.board.short', 3, -27, (w, i) => { const d = w.z(0.6); thump(w, d, 0, 128, 0.85); struck(w, d, 0.001, 0.45, 0.74, PANEL); clank(w, d, 0.002, 760 + 25 * i, 0.3, { t: 0.8 }); swing(w, d, 0.05, 0.17, 0.95); return d; });
  /* and the door itself while you hold it and somebody leans on it out there: boards, a hinge, the tongue of the latch. Nothing of the Brace is in it */
  bake('door.jolt', 3, -23, (w, i) => { const d = w.z(0.85); thump(w, d, 0, 98 + 6 * i, 1.1); struck(w, d, 0.001, 0.75, 0.6 + 0.03 * i, PANEL); struck(w, d, 0.06 + 0.01 * i, 0.26, 0.78, PANEL); w.add(d, w.norm(creak(w, 0.6, [[0, 22], [0.22, 58], [0.6, 26]], [[0, 0], [0.16, 1], [0.6, 0]], BEAM)), 0.08, 0.45); w.crumb(d, 0.012, 1700, 1.6, 0.016, 0.35); w.ring(d, 0.012, 700, 0.1, 0.04); return d; });

  /* ---- the Backup: leather, felt, foam, a stick. No voice */
  bake('backup.glove', 4, -16.5, (w, i) => {                                           // four fingers down the pane
    const s = 1.25 + 0.12 * i, d = w.z(s + 0.2), J = w.wander(6), G = w.wander(9), v = t => clamp(t / 0.12, 0, 1) * clamp((s - t) / 0.16, 0, 1) * (0.45 + 0.55 * Math.abs(J(t)));
    const n = w.noise(s); w.add(d, w.env(w.fil(n.slice(), 'bp', 2500, 0.7), v), 0, 0.5); w.add(d, w.env(w.fil(n.slice(), 'bp', 780, 0.8), v), 0, 0.7);                                       // leather on glass
    const sq = w.modal(w.slip(s, t => 330 + 210 * Math.abs(J(t)) + 60 * G(t), 0.03, t => (G(t) > 0.02 ? 1 : 0.04) * v(t)), PANE); w.add(d, w.norm(sq), 0, 0.5);                          // and where it catches, it squeaks
    w.add(d, w.env(w.fil(w.noise(s, 'brown'), 'bp', 210, 2.5), v), 0, 1.1);                                                                                                                   // the whole pane hums with it
    if (i !== 2) for (let j = 0; j < 4; j++) { const t = 0.004 + j * w.rr(0.018, 0.034); w.ring(d, t, 243, 0.3, 0.09, { a: 0.004 }); w.crumb(d, t, 620, 1.2, 0.03, 0.4); } return d;
  });
  bake('backup.here', 2, -19, (w, i) => {                                            // both pads against the wall, a glove flat on the glass
    const d = w.z(1.3); thump(w, d, 0, 92, 1.3); struck(w, d, 0.001, 0.8, 0.62, PANEL); thump(w, d, 0.13 + 0.03 * i, 104, 1); w.bell(d, 0.27, 243, 0.55, [[1, 1, 0.3], [2.32, 0.6, 0.22], [3.9, 0.4, 0.16]]); w.crumb(d, 0.27, 900, 0.9, 0.05, 1.1); for (let j = 0; j < 7; j++) w.ring(d, 0.29 + j * 0.028, 262, 0.22 * Math.pow(0.78, j), 0.08, { a: 0.002 });
    w.add(d, w.norm(creak(w, 0.5, [[0, 50], [0.2, 104], [0.5, 60]], [[0, 0], [0.12, 1], [0.5, 0]], HIDE)), 0.4, 0.3); return d;
  });
  bake('backup.breath', 3, -17.5, (w, i) => {                                          // behind a cage and close to the glass: in, and a long one out
    const d = w.z(2); w.add(d, w.norm(air(w, 0.72, [[0, 0], [0.2, 0.5], [0.58, 1], [0.72, 0]], [[0, 300 + 20 * i], [0.7, 430]], 1.1, 0.25)), 0, 0.7); w.add(d, w.norm(air(w, 1.1, [[0, 0], [0.09, 1], [0.5, 0.75], [1.1, 0]], [[0, 410], [1.1, 250 + 15 * i]], 0.8, 0.5)), 0.82, 1); w.comb(d, 1.1, 0.4, 0.4); return d;
  });
  bake('backup.lean', 3, -32, (w, i) => { const d = w.z(1); w.add(d, w.norm(creak(w, 0.55, [[0, 48], [0.2, 104 + 9 * i], [0.4, 66], [0.55, 90]], [[0, 0], [0.12, 0.8], [0.3, 0.3], [0.42, 0.9], [0.55, 0]], HIDE)), 0, 0.7); const n = w.fil(w.noise(0.7, 'pink'), 'bp', [[0, 600], [0.35, 1300], [0.7, 700]], 0.9); w.env(n, t => Math.sin(Math.PI * t / 0.7)); w.add(d, n, 0.1, 0.55); w.ring(d, 0.62, 262, 0.16, 0.16, { a: 0.01 }); clank(w, d, 0.6, 2450, 0.05, { t: 0.6 }); return d; });
  bake('backup.knock', 4, -17, (w, i) => { const d = w.z(0.5), k = 1 + 0.035 * (i - 1.5), x = w.take('puck.hit', i, 0.95 * k); if (x) w.add(d, x, 0, 0.6); thump(w, d, 0, 158 * k, 0.9); struck(w, d, 0.0005, 1.2, 1.12 * k, PANEL); hook(w, d, 0.012, 0.8); hook(w, d, 0.06, 0.4); return d; }, { rec: ['puck.hit'] });      // the end of the stick on the shutters
  bake('backup.rattle', 3, -21, (w, i) => { const d = w.z(1); let t = 0, gap = 0.085; for (let j = 0; j < 13; j++) { const a = 0.9 * Math.pow(0.9, j) * w.rr(0.6, 1); struck(w, d, t, a, j & 1 ? 1.12 : 0.96, PANEL); if (j % 2 === 0) hook(w, d, t + 0.008, a); t += gap * w.rr(0.8, 1.2); gap *= 0.955; } return d; });
  bake('backup.shuffle', 4, -31, (w, i) => { const d = w.z(0.95); for (const [t, k, a] of [[0, 1, 1], [0.42, 0.88, 0.85]]) { const n = w.fil(w.noise(0.34, 'pink'), 'bp', [[0, 480 * k], [0.16, 1250 * k], [0.34, 560 * k]], 0.9); w.env(n, u => Math.pow(Math.max(0, Math.sin(Math.PI * u / 0.34)), 1.3)); w.rough(n, 38 + 4 * i, 0.4); w.add(d, n, t, 1.1 * a); thump(w, d, t + 0.27, 84, 0.45 * a); } w.add(d, w.norm(creak(w, 0.2, [[0, 60], [0.2, 95]], [[0, 0], [0.1, 1], [0.2, 0]], HIDE)), 0.36, 0.16); return d; });       // two pads that brush, one and one
  bake('backup.stick', 2, -34, (w, i) => { const s = 1.3, d = w.z(s), J = w.wander(17), n = w.fil(w.noise(s, 'pink'), 'bp', 1150, 1.2); w.env(n, t => Math.sin(Math.PI * t / s) * (0.5 + 0.5 * J(t))); w.add(d, n); w.add(d, w.modal(n, [[415, 0.05, 0.5], [860, 0.04, 0.4]]), 0, 0.12); for (let j = 0; j < 9; j++) w.crumb(d, w.rr(0.1, 1.1), w.rr(1500, 3200), 1.5, 0.012, 0.3); struck(w, d, 0.08 + 0.05 * i, 0.12, 1.5, PANEL); return d; });

  /* ---- the Resurfacer. Its loops: 24 firings a second, whole turns, so that they stay in step at any speed */
  const RPS = 24, shaft = (w, x, k) => round(x, y => { w.comb(y, 6.9, 0.46 * k, 0.3); return w.comb(y, 10.3, 0.4 * k, 0.4); });
  bake('engine.low', 1, -31, w => { const e = diesel(w, 4, RPS, { wrap: true, n: 96, wet: 0 }); const d = shaft(w, e.low, 0.7); return round(d, y => w.fil(y, 'lp', 620, 0.6)); }, { loop: true, sr: LO });
  bake('engine.high', 1, -30, w => { const e = diesel(w, 3, RPS, { wrap: true, n: 72 }), d = e.high; w.add(d, w.gain(e.low, 0.35)); return shaft(w, d, 1); }, { loop: true });
  bake('auger', 1, -31, w => {                                                       // the screw against the stones: twice and a half a second, it bites once a turn
    const s = 4, bite = t => { const u = (t * 2.5) % 1; return 0.18 + 0.82 * Math.pow(Math.max(0, 1 - Math.abs(u - 0.4) / 0.4), 1.5); }, n = w.loop(w.noise(s + 0.3), s), d = round(n, y => w.fil(y, 'bp', 1450, 0.9)); w.env(d, bite);
    const q = w.modal(w.slip(s, t => 70 + 95 * bite(t), 0.25, t => Math.pow(bite(t), 2)), [[870, 0.05, 0.8], [1620, 0.045, 1], [2380, 0.03, 0.8], [3350, 0.025, 0.4]]); w.add(d, w.norm(q), 0, 0.55); for (let i = 0; i < 34; i++) { const t = w.r() * s; w.crumb(d, t, w.rr(900, 3400), 3, 0.02, 0.9 * bite(t) * w.r(), true); }
    return shaft(w, d, 0.8);
  }, { loop: true });
  bake('snow.hiss', 4, -29, (w, i) => { const s = 1.5 + 0.12 * i, d = w.z(s), n = w.fil(w.fil(w.noise(s), 'hp', 1500, 0.6), 'bp', [[0, 4300], [0.4, 3300], [s, 2300]], 0.5), J = w.wander(24); w.env(n, t => clamp(t / 0.03, 0, 1) * Math.exp(-2.9 * t) * (0.7 + 0.3 * J(t))); w.add(d, n); spray(w, d, 0.02, 40, 1.2, 3600, 0.9); const p = w.fil(w.noise(0.2, 'brown'), 'lp', 420, 0.7); w.perc(p, 0.015, 0.2); w.add(d, p, 0, 0.8); w.comb(d, 6.9, 0.2, 0.4); return d; });      // snow on the embers
  bake('grit', 3, -34, w => { const d = w.z(1.2); let t = 0.02; for (let i = 0; i < 16 && t < 1; i++) { w.crumb(d, t, w.rr(1300, 3600), 4, 0.02, w.rr(0.3, 1)); w.ring(d, t, w.rr(700, 1900), 0.12 * w.r(), 0.03); t += w.rr(0.02, 0.12); } return w.comb(d, 6.9, 0.35, 0.3); });
  bake('gear', 2, -23, (w, i) => { const d = w.z(0.9); clank(w, d, 0, 312 + 14 * i, 0.8, { t: 1.4 }); thump(w, d, 0.004, 88, 1); clank(w, d, 0.13, 470, 0.4); w.add(d, w.norm(creak(w, 0.2, [[0, 180], [0.2, 90]], [[0, 1], [0.2, 0]], HINGE)), 0.02, 0.2); return w.comb(d, 10.3, 0.4, 0.4); });
  bake('beep', 1, -32, w => { const d = w.z(1.1); for (const t of [0, 0.42]) { const b = w.osc(0.2, 1140, 'sq', { ph: 0 }); w.fil(b, 'lp', 2300, 0.7); w.env(b, [[0, 0], [0.008, 1], [0.19, 1], [0.2, 0]]); w.add(d, b, t, 0.6); } return w.comb(d, 10.3, 0.35, 0.5); });

  /* ---- the Case: wood, gut, brass, red cloth */
  bake('tick', 1, -27, w => { const d = w.z(0.17); w.crumb(d, 0, 2450, 2.4, 0.01, 1.5); w.ring(d, 0, 1130, 0.42, 0.036); w.ring(d, 0, 2310, 0.2, 0.02); w.ring(d, 0, 428, 0.4, 0.085, { a: 0.001 }); w.crumb(d, 0, 760, 0.7, 0.03, 0.5); return d; });
  bake('tock', 1, -28, w => { const d = w.z(0.17); w.crumb(d, 0, 1930, 2.4, 0.011, 1.4); w.ring(d, 0, 893, 0.44, 0.04); w.ring(d, 0, 1820, 0.17, 0.02); w.ring(d, 0, 338, 0.42, 0.09, { a: 0.001 }); w.crumb(d, 0, 600, 0.7, 0.03, 0.5); return d; });
  bake('case.string', 4, -22, (w, i) => {                                            // i 0 to 3, C to A: the peg turns, the note climbs, it parts
    const f = VIOLA[i], T = 0.86, d = w.z(2.7), go = [[0, f], [0.1, f * 1.07], [0.2, f * 1.08], [0.31, f * 1.19], [0.42, f * 1.2], [0.55, f * 1.36], [0.64, f * 1.38], [0.78, f * 1.6], [T, f * 1.72]];
    const x = w.pluck(T, go, 2.4, 0.75), y = w.bow(T, go, { v: [[0, 0.02], [0.4, 0.09], [T, 0.2]], p: [[0, 0.5], [T, 0.88]], at: 0.08, hair: 0.2 }); w.add(d, box(w, w.norm(x)), 0, 0.42); w.add(d, w.env(box(w, w.norm(y)), [[0, 0], [0.2, 0.3], [T, 1]]), 0, 0.3);
    for (const t of [0.04, 0.24, 0.47, 0.69]) { w.add(d, w.norm(creak(w, 0.1, [[0, 130], [0.1, 210]], [[0, 0], [0.04, 1], [0.1, 0]], HINGE)), t, 0.22); w.crumb(d, t, 2500, 3, 0.008, 0.4); }
    w.crumb(d, T, 2700, 0.5, 0.05, 5.5); w.crumb(d, T, 900, 0.7, 0.05, 2.4); w.ring(d, T, f * 1.75, 0.9, 0.3, { f1: f * 0.34, g: 0.2 }); const h = w.fil(w.noise(0.24), 'bp', [[0, 3900], [0.24, 640]], 1.6); w.env(h, [[0, 0], [0.012, 1], [0.24, 0]]); w.add(d, h, T, 0.9);       // and the loose end whips round
    thump(w, d, T, 226, 0.7); for (let j = 0; j < 5; j++) { const t = T + 0.12 + j * w.rr(0.03, 0.08); w.crumb(d, t, w.rr(1500, 3000), 3, 0.014, 0.5 * Math.pow(0.7, j)); }
    VIOLA.forEach((g, j) => { if (j !== i) w.bell(d, T + 0.004, g, 0.075, [[1, 1, 1.6], [2, 0.6, 1.1], [3, 0.4, 0.8], [5, 0.2, 0.5]], { a: 0.01 }); }); return d;
  });
  bake('case.thump', 4, -19, (w, i) => { const d = w.z(0.9); thump(w, d, 0, 138 + 7 * i, 1.1); struck(w, d, 0.001, 0.8, 0.7 + 0.04 * i, PANEL); clank(w, d, 0.006, 1380, 0.2, { t: 0.5 }); clank(w, d, 0.05, 1290, 0.12, { t: 0.5 }); VIOLA.forEach(f => w.bell(d, 0.004, f * w.rr(0.96, 1.05), 0.12, [[1, 1, 0.8], [2, 0.7, 0.6], [3, 0.5, 0.45], [5, 0.3, 0.3]], { a: 0.006 })); return d; });                          // the lid jumps under your hands
  bake('case.legs', 3, -29, (w, i) => { const d = w.z(0.9); let t = 0; for (let j = 0; j < 9 + i; j++) { const a = w.rr(0.4, 1), k = w.rr(0.9, 1.15); w.crumb(d, t, 2100 * k, 2.5, 0.01, a); w.ring(d, t, 1480 * k, 0.24 * a, 0.03); w.ring(d, t, 590 * k, 0.2 * a, 0.04); t += j % 4 === 3 ? w.rr(0.09, 0.16) : w.rr(0.025, 0.06); } const n = w.fil(w.noise(0.7), 'bp', 3300, 1.5); w.env(n, t2 => 0.4 * Math.sin(Math.PI * t2 / 0.7)); w.rough(n, 23, 0.9); return w.add(d, n, 0, 0.12); });     // four bows, walking
  bake('case.lid', 1, -21, w => {                                                     // it throws the lid open, and the lid falls back on the bench
    const d = w.z(1.4), n = w.fil(w.noise(0.24, 'pink'), 'bp', [[0, 500], [0.22, 1500]], 0.7); w.env(n, [[0, 0], [0.2, 1], [0.24, 0]]); w.add(d, n, 0, 0.7); w.add(d, w.norm(creak(w, 0.26, [[0, 34], [0.2, 170], [0.26, 120]], [[0, 0.4], [0.18, 1], [0.26, 0]], HINGE)), 0, 0.45);
    thump(w, d, 0.25, 132, 1.1); for (const [t, a, k] of [[0.251, 1, 0.74], [0.36, 0.35, 0.8], [0.43, 0.16, 0.82]]) struck(w, d, t, a, k, PANEL); for (const [t, f, a] of [[0.252, 1380, 0.3], [0.3, 1290, 0.2], [0.37, 1350, 0.13], [0.45, 1310, 0.08]]) clank(w, d, t, f, a, { t: 0.7 });
    for (const [f, a] of [[204, 0.2], [262, 0.14], [421, 0.08]]) w.ring(d, 0.255, f, a, 0.5, { a: 0.01 }); return d;                                     // an empty box answers
  });
  /** a claw in wood: it bites, and drags a little */
  const claw = (w, d, at, k, a) => { const l = w.rr(0.04, 0.09), n = w.fil(w.noise(l), 'bp', [[0, 3400 * k], [l, 1700 * k]], 1.6); w.env(n, [[0, 0], [0.008, 1], [l, 0]]); w.rough(n, w.rr(90, 160), 0.8); w.add(d, n, at + 0.006, 0.55 * a); w.crumb(d, at, 3100 * k, 2.2, 0.008, a * 1.2); w.ring(d, at, 1480 * k, 0.18 * a, 0.03); struck(w, d, at, 0.22 * a, 1.5 * k, BEAM); };
  bake('case.climb', 1, -24, w => {                                                   // off the bench, up the wall, and into the rafters: two seconds
    const d = w.z(2.8), n = w.fil(w.noise(0.55, 'pink'), 'bp', [[0, 400], [0.55, 780]], 1.1); w.env(n, t => Math.sin(Math.PI * t / 0.55)); w.rough(n, 27, 0.6); w.add(d, n, 0.1, 1.2); w.add(d, w.norm(creak(w, 0.5, [[0, 18], [0.3, 46], [0.5, 24]], [[0, 0], [0.2, 1], [0.5, 0]], BEAM)), 0.14, 0.35); thump(w, d, 0.72, 118, 0.5);
    let t = 0.04; for (let j = 0; t < 1.92; j++) { claw(w, d, t, 0.8 + 0.2 * t, w.rr(0.6, 1) * (j % 4 ? 0.8 : 1.1)); t += j % 4 === 3 ? w.rr(0.12, 0.2) : w.rr(0.045, 0.085); }
    w.add(d, w.norm(creak(w, 0.65, [[0, 9], [0.3, 27], [0.65, 12]], [[0, 0], [0.2, 1], [0.65, 0]], BEAM)), 1.95, 0.6); thump(w, d, 1.98, 92, 0.35); return d;                       // and a beam takes its weight
  });
  /* when it is loose: small things, now and then, from anywhere */
  bake('case.pluck', 4, -33, (w, i) => { const f = VIOLA[i], d = w.z(1.9), x = w.pluck(1.8, [[0, f * 0.985], [0.05, f * 0.965], [1.8, f * 0.945]], 1.5, 0.42); w.add(d, box(w, w.norm(x)), 0.004, 0.8); w.crumb(d, 0, 2300, 1.4, 0.008, 0.2); return w.env(d, [[0, 1], [0.8, 0.8], [1.9, 0]]); });                      // what is left of a string, a little flat
  bake('case.claw', 4, -33, (w, i) => { const d = w.z(1.15), n = 3 + (i & 1); let t = 0.005; for (let j = 0; j < n; j++) { claw(w, d, t, w.rr(0.85, 1.15), w.rr(0.5, 1)); t += j === n - 2 ? w.rr(0.3, 0.5) : w.rr(0.06, 0.13); } if (i > 1) w.add(d, w.norm(creak(w, 0.5, [[0, 8], [0.3, 22], [0.5, 10]], [[0, 0], [0.2, 1], [0.5, 0]], BEAM)), 0.25, 0.3); return d; });

  /* ---- the house, the pond, the night */
  bake('boards', 5, -37, (w, i) => { const s = w.rr(0.5, 1.3), d = w.modal(w.slip(s, [[0, 7], [s * 0.6, w.rr(24, 62)], [s, 8]], 0.4, [[0, 0], [s * 0.2, 1], [s * 0.7, 0.6], [s, 0]]), BEAM); if (i & 1) { w.norm(d); struck(w, d, s * 0.5, 0.3, 0.6, PANEL); } return d; }, { sr: LO });
  bake('ice', 3, -36, (w, i) => { const d = w.z(2.2), x = w.take('ice.crack', i, 0.7); if (x) w.add(d, w.fil(x, 'lp', 1900, 0.6), 0, 0.5); w.ring(d, 0, 2100 - 200 * i, 0.8, 0.9, { f1: 230, g: 0.42, a: 0.003 }); w.ring(d, 0.03, 1500, 0.3, 0.7, { f1: 170, g: 0.5, a: 0.004 }); w.crumb(d, 0, 900, 0.7, 0.1, 0.9); w.comb(d, 187, 0.34, 0.6); return w.fil(d, 'lp', 2400, 0.6); }, { rec: ['ice.crack'], sr: LO });       // the far ice, and the woods that answer
  bake('drone', 1, -31, w => {                                                       // whole numbers of turns in 8 s, so it has no seam
    const s = 8, d = w.z(s), one = (f, a, k, u) => { const x = w.osc(s, f, 'sin', { ph: 0 }); w.env(x, t => 1 - 0.5 * u + 0.5 * u * Math.sin(TAU * (k * t / s + u))); w.add(d, x, 0, a); };
    one(55, 0.8, 1, 0.3); one(58.25, 0.6, 2, 0.4); one(110.5, 0.5, 3, 0.6); one(117, 0.42, 2, 0.7); one(165, 0.2, 5, 0.8); one(174.75, 0.17, 3, 0.9); one(233.5, 0.1, 4, 0.9); one(247.25, 0.09, 7, 0.9);
    const n = w.loop(w.noise(s + 0.6, 'pink'), s), b = round(n, y => w.fil(y, 'bp', 205, 5)); w.env(b, t => 0.6 + 0.4 * Math.sin(TAU * 2 * t / s)); return w.add(d, b, 0, 1.1);
  }, { loop: true, sr: LO });
  bake('gale', 2, -27, (w, i) => {                                                   // the storm: what it does round the corners, and the snow it throws at the walls. It takes the small sounds with it
    const s = 11, S = s + 1, G = w.wander(0.55), g = t => 0.35 + 0.65 * Math.pow(0.5 + 0.5 * G(t), 1.4), n = w.noise(S, 'pink'), x = w.fil(n.slice(), 'lp', t => 420 + 900 * g(t), 0.6); w.env(x, g); const h = w.fil(n.slice(), 'bp', t => 330 + 420 * g(t) + 40 * i, 9); w.env(h, t => Math.pow(g(t), 2)); w.add(x, h, 0, 2.6);
    const h2 = w.fil(n.slice(), 'bp', t => 840 + 760 * g(t), 12); w.env(h2, t => Math.pow(g(t), 3)); w.add(x, h2, 0, 2.2); const sn = w.fil(w.noise(S), 'bp', 2700, 0.45); w.env(sn, t => 0.35 + 0.65 * g(t)); w.add(x, sn, 0, 0.34); return w.loop(x, s);
  }, { loop: true, sr: LO });
  bake('lamp.out', 1, -34, w => { const d = w.z(0.9), n = w.fil(w.noise(0.35, 'pink'), 'bp', [[0, 1200], [0.35, 420]], 0.8); w.perc(n, 0.02, 0.3); w.add(d, n, 0, 1.2); w.crumb(d, 0, 2300, 2, 0.012, 0.5); for (const t of [0.24, 0.41, 0.68]) w.ring(d, t, 3400 + 300 * t, 0.06, 0.05); return d; });

  /* ---- the clock, the morning */
  bake('strike', 1, -31, w => { const d = w.z(5); for (const [m, g, t] of [[0.5, 0.5, 4.2], [1, 0.8, 3], [1.19, 0.7, 2.2], [1.5, 0.35, 1.6], [2, 1, 1.5], [2.66, 0.35, 0.8], [3.01, 0.25, 0.6], [4.1, 0.12, 0.35]]) w.ring(d, 0, 208 * m, g, t, { a: 0.01 }); w.crumb(d, 0, 700, 0.8, 0.05, 0.5); w.comb(d, 211, 0.26, 0.6); return w.fil(d, 'lp', 1500, 0.6); }, { sr: LO });      // midnight, from a bell on the other side of the pond
  /* the alarm clock on the mantel is an electric one: it hums, something in it falls over at the hour, and at six its hammer goes between its two bells */
  bake('clock.hum', 1, -45, w => { const s = 4, d = w.z(s); for (const [f, a, k] of [[120, 0.5, 1], [240, 0.5, 2], [360, 0.3, 3], [480, 0.24, 1], [600, 0.12, 5], [720, 0.1, 2], [1080, 0.05, 3]]) { const x = w.osc(s, f, 'sin', { ph: 0 }); w.env(x, t => 1 + 0.14 * Math.sin(TAU * k * t / s)); w.add(d, x, 0, a); } return d; }, { loop: true, sr: LO });
  bake('clock.click', 2, -33, (w, i) => { const d = w.z(0.3); for (const [t, k, a] of [[0, 1, 0.6], [0.052 + 0.01 * i, 0.86, 1]]) { w.crumb(d, t, 2100 * k, 2, 0.009, a); w.ring(d, t, 940 * k, 0.22 * a, 0.03); struck(w, d, t, 0.3 * a, 1.5 * k, PANEL); } return d; });
  bake('clock.ring', 1, -16.5, w => {                                                   // 4.8 s: then it has run down
    const d = w.z(5.4), hz = w.path([[0, 23], [3, 21], [4, 11], [4.75, 4]]), up = w.path([[0, 1], [3, 0.8], [4, 0.45], [4.8, 0.16]]); let t = 0;
    for (let i = 0; t < 4.8; i++) { const a = up(t) * w.rr(0.85, 1.1), f = i & 1 ? 2490 : 2080; for (const [m, g, l] of [[1, 1, 0.62], [1.006, 0.5, 0.55], [2.43, 0.42, 0.3], [4.2, 0.15, 0.13]]) w.ring(d, t, f * m, a * g, l); w.crumb(d, t, 1300, 1, 0.012, a * 1.4); w.ring(d, t, 420, 0.25 * a, 0.04, { a: 0.001 }); t += w.rr(0.95, 1.05) / hz(t); }
    return d;
  });
  bake('birds', 1, -35, w => {                                                       // chickadees: the two whistled notes, and now and then their buzz
    const s = 17, d = w.z(s), two = (t, k, a) => { const p = (at, f, l, b) => { const x = w.osc(l, u => f * (1 + 0.002 * Math.sin(TAU * 7 * u) - 0.006 * u / l), 'sin'); w.env(x, [[0, 0], [0.03, 1], [l - 0.06, 0.85], [l, 0]]); w.add(d, x, at, a * b, true); }; p(t, 3960 * k, 0.38, 1); p(t + 0.46, 3420 * k, 0.21, 0.9); p(t + 0.69, 3400 * k, 0.24, 0.85); };
    const dee = (t, n, a) => { for (let i = 0; i < n; i++) { const x = w.osc(0.15, 3650, 'saw', { jit: 0.01 }); w.fil(x, 'bp', 4000, 2); w.rough(x, 118, 0.8); w.env(x, [[0, 0], [0.012, 1], [0.13, 0.8], [0.15, 0]]); w.add(d, x, t + i * 0.19, a, true); } };
    two(0.6, 1, 1); two(4.1, 1.02, 0.45); two(6.2, 1, 0.9); dee(8.4, 4, 0.34); two(11.3, 0.97, 0.4); two(13.1, 1, 0.8); dee(15, 3, 0.22); for (let i = 0; i < 7; i++) { const t = w.r() * s; w.ring(d, t, 6100, 0.12, 0.05, { f1: 7200, g: 0.04, a: 0.004, wrap: true }); } return round(d, y => w.comb(y, 143, 0.2, 0.5));
  }, { loop: true, sr: LO });
  bake('thaw', 1, -38, w => { const s = 7, d = w.z(s); let t = 0.1; while (t < s - 0.1) { const f = w.rr(780, 1500), a = w.rr(0.3, 1); w.ring(d, t, f, 0.5 * a, 0.07, { f1: f * 2.1, g: 0.05, a: 0.002, wrap: true }); w.crumb(d, t, 2700, 1, 0.012, 0.35 * a, true); if (w.r() < 0.4) w.ring(d, t + 0.07, f * 1.3, 0.16 * a, 0.05, { f1: f * 2.6, g: 0.04, a: 0.002, wrap: true }); t += w.rr(0.22, 0.75); } const n = w.loop(w.noise(s + 0.4, 'pink'), s); return w.add(d, round(n, y => w.fil(y, 'lp', 420, 0.6)), 0, 0.1); }, { loop: true });
  bake('win', 1, -27, w => {                                                         // the four open strings, bowed one over the other, as before a concert
    const s = 7.4, d = w.z(s); VIOLA.forEach((f, i) => { const at = 0.8 * i, l = s - 0.5 - at, x = w.bow(l, f, { v: [[0, 0.02], [0.25, 0.12], [0.9, 0.15], [l - 1.6, 0.12], [l, 0.01]], p: 0.42, at: 0.13, hair: 0.05 }); w.env(x, [[0, 0], [0.3, 0.9], [l - 1.4, 1], [l, 0]]); w.add(d, w.norm(box(w, x)), at, [0.62, 0.6, 0.55, 0.42][i]); });
    w.fil(d, 'lp', 3600, 0.6); const e = d.slice(); w.comb(e, 61, 0.55, 0.5); w.comb(e, 89, 0.5, 0.55); return w.add(d, e, 0, 0.16);
  }, { sr: LO });
  bake('star', 2, -32, (w, i) => { const d = w.z(1.5), k = 1 + 0.12 * i; struck(w, d, 0, 0.35, 1.8, PANEL); w.bell(d, 0.03, 2093 * k, 0.3, [[1, 1, 1.1], [2.71, 0.4, 0.6], [5.1, 0.15, 0.3]]); w.bell(d, 0.14, 3136 * k, 0.2, [[1, 1, 0.9], [2.71, 0.3, 0.4]]); w.bell(d, 0.31, 2093 * k, 0.08, [[1, 1, 0.7]]); return d; });
  /* what stands in for the two recorded beds when their files don't come */
  bake('wind', 1, -41, w => { const s = 12, S = s + 1, G = w.wander(0.4), x = w.fil(w.noise(S, 'pink'), 'lp', t => 330 + 260 * (0.5 + 0.5 * G(t)), 0.6); w.env(x, t => 0.6 + 0.4 * G(t)); return w.loop(x, s); }, { loop: true, sr: LO, spare: true });
  bake('fire', 1, -33, w => { const s = 11, n = w.loop(w.noise(s + 0.5, 'brown'), s), d = round(n, y => w.fil(y, 'lp', 260, 0.6)); let t = 0; while (t < s) { t += -Math.log(1 - w.r() * 0.999) / 7; w.crumb(d, t % s, w.rr(900, 4200), 1.2, w.rr(0.002, 0.012), 1.4 * Math.pow(w.r(), 3), true); } return d; }, { loop: true, sr: LO, spare: true });

  /* ============================================================ in the worker: it makes what it is asked for, and hands it over */
  if (WORKER) {
    let takes = null;
    self.onmessage = e => {
      if (e.data.takes) takes = e.data.takes;
      for (const [name, i] of e.data.make || []) { let d = null; try { d = cook(name, i, takes); } catch (err) { /* the page makes it, if it is ever wanted */ } if (d) self.postMessage({ name, i, d }, [d.buffer]); }
      self.postMessage({ done: e.data.id });
    };
    return;
  }

  /* ============================================================ on the page */
  const V6 = window.V6 = window.V6 || {}, night = V6.night = V6.night || {}, S = V6.sound || {};
  const A = night.sound = {};
  const SELF = (function () { const c = document.currentScript; if (c && c.src) return c.src; for (const s of document.getElementsByTagName('script')) if (/\/sound-night\.js(?:[?#]|$)/.test(s.src)) return s.src; return ''; })();
  const AUDIO = (function () { try { return SELF ? new URL('../audio/', SELF).href : ''; } catch (e) { return ''; } })();
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;

  /* ---------------------------------------------------------- the store: every buffer once, whoever made it */
  const STORE = {}, LAST = {}; let takes = null, bedsOf = {};
  function keep(name, i, d) { const b = new AudioBuffer({ length: d.length, numberOfChannels: 1, sampleRate: BAKE[name].sr }); b.copyToChannel(d, 0); return ((STORE[name] = STORE[name] || [])[i] = b); }
  /** a buffer; must: made now, on this thread, if it isn't there yet */
  function buf(name, i, must) { const l = STORE[name]; if (l && l[i]) return l[i]; return must ? keep(name, i, cook(name, i, takes)) : null; }
  /** one of a sound's takes, never the one before */
  function pick(name) { const n = BAKE[name].n; if (n < 2) return 0; let i = Math.floor(Math.random() * (LAST[name] === undefined ? n : n - 1)); if (LAST[name] !== undefined && i >= LAST[name]) i++; return (LAST[name] = i); }

  /* ---------------------------------------------------------- where things are (the cabin's own metres: x to the right, z away from the fire). The table is the bench by the door, behind him at the left: as near as his own ears need it, and what is between */
  const AT = { door: [-2.5, 0], window: [2.5, 0], fire: [0, -2.05], shaft: [0, -2.2], table: [-0.95, 1.5], clock: [0, -1.72] };
  const WALL = { door: { gain: -15, hz: 480, leanGain: -1, leanHz: 4200 }, window: { gain: -9, hz: 1000, leanGain: -1, leanHz: 5600 } };      // from the room, and with your ear to it
  const RAD = Math.PI / 180, wrap = a => ((a + 540) % 360 + 360) % 360 - 180;
  const curve = (function () { const n = 2049, a = new Float32Array(n), T = 0.74, H = 0.12; for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1, m = Math.abs(x); a[i] = Math.sign(x) * (m <= T ? m : T + H * Math.tanh((m - T) / H)); } return a; })();      // the last wall: straight up to -2.6 dBFS, and never over -1.3
  const EARS = () => ({ x: 0, z: 0.6, yaw: 0, lean: null, door: 0, shutters: 0, tablet: 0, hiss: null, near: 0, storm: 0, fire: 0.8, breath: null, atDoor: 0, atWindow: 0, wind: 0, wound: 1 });

  /** everything one audio context needs. clock: its time; W: what is wanted { awake, paused, haunt, ears, fig }; o: { flat: as if you stood at everything at once (the levels tool), mute } */
  function Rig(c, clock, W, o) {
    o = o || {}; const R = { c, W, P: {}, LIVE: [], fig: {}, house: null, open: true, focus: 0 }, flat = !!o.flat, mute = o.mute || {};
    const gain = v => { const g = c.createGain(); g.gain.value = v; return g; }, filt = (t, f, q, g) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; if (q !== undefined) b.Q.value = q; if (g !== undefined) b.gain.value = g; return b; };
    const sw = R.sw = gain(S.on === false ? 0 : 1), end = c.createWaveShaper(), mix = R.mix = gain(1), world = gain(1), dull = filt('lowpass', 15000, 0.5), beds = gain(1), room = c.createConvolver(), rlp = filt('lowpass', 3600, 0.5);
    end.curve = curve; mix.connect(end); end.connect(sw); sw.connect(c.destination); dull.connect(world); world.connect(mix); beds.connect(dull); room.connect(rlp); rlp.connect(dull);
    room.buffer = (function () { const w = bench(c.sampleRate, 4711), n = Math.round(0.42 * c.sampleRate), b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, q = 0.3 + 1.2 * t; l = l * q + (w.r() * 2 - 1) * (1 - q); d[i] = l * Math.exp(-17 * t) * Math.min(1, t / 0.009) * 0.6; } for (const t of [0.0061, 0.0093, 0.0132, 0.0174, 0.0229, 0.0301]) d[Math.round((t + k * w.rr(0.0006, 0.002)) * c.sampleRate)] += w.rr(0.3, 0.8) * (w.r() < 0.5 ? -1 : 1); } return b; })();
    /** a param on its way to v; it isn't asked twice for the same */
    const glide = (p, v, tau, q) => { const l = p._v; if (l !== undefined && Math.abs(v - l) <= (q || 0.004) * Math.max(Math.abs(l), 0.02)) return; p._v = v; p.setTargetAtTime(v, clock(), tau || 0.03); }, put = (p, v) => { p._v = v; p.cancelScheduledValues(clock()); p.setValueAtTime(v, clock()); };

    /* a place: what is behind the wall goes through lp and g, then how far, whether it is behind you, and which ear */
    function place(name, at, wall) {
      const p = { name, at, wall, in: filt('lowpass', flat ? 18000 : 15000, 0.5), g: gain(flat ? 1 : 0), rear: filt('highshelf', 2300, undefined, 0), l: gain(0.707), r: gain(0.707), ls: filt('highshelf', 1700, undefined, 0), rs: filt('highshelf', 1700, undefined, 0), ld: c.createDelay(0.01), rd: c.createDelay(0.01), send: gain(0), m: c.createChannelMerger(2) };
      p.in.connect(p.g); p.g.connect(p.rear); p.rear.connect(p.l); p.rear.connect(p.r); p.l.connect(p.ls); p.r.connect(p.rs); p.ls.connect(p.ld); p.rs.connect(p.rd); p.ld.connect(p.m, 0, 0); p.rd.connect(p.m, 0, 1); p.m.connect(dull); p.in.connect(p.send); p.send.connect(room);
      if (flat) { p.send.gain.value = dB(-20); } return (R.P[name] = p);
    }
    for (const k in AT) place(k, AT[k], null);
    place('beyond.door', [-2.75, 0], WALL.door); place('beyond.window', [2.75, 0], WALL.window); place('r1', [0, 1], null); place('r2', [1, 1], null); place('r3', [1, 1], null);
    const plain = (name, dest, send) => { const g = gain(1), p = { name, in: g }; g.connect(dest); if (send) { const x = gain(dB(send)); g.connect(x); x.connect(room); } return (R.P[name] = p); };
    plain('me', dull, -17); plain('tab', mix); plain('out', beds); plain('scream', end);
    const small = filt('highpass', 430, 0.7), horn = filt('peaking', 1900, 1, 6), rim = filt('lowpass', 4300, 0.7), soft = gain(dB(-8)); small.connect(horn); horn.connect(rim); rim.connect(soft); soft.connect(mix); plain('cam', small);      // what the camera hears, out of the tablet's own little speaker

    /** where you are, and everything that follows from it */
    R.listen = function (only) {
      if (flat) return; const e = W.ears; let focus = 0;
      for (const k in R.P) {
        const p = R.P[k]; if (!p.at || (only && only !== p)) continue; const go = only ? put : glide;
        const dx = p.at[0] - e.x, dz = p.at[1] - e.z, by = k === 'beyond.door' ? e.atDoor : k === 'beyond.window' ? e.atWindow : 0, d0 = Math.hypot(dx, dz), d = by ? lerp(d0, Math.min(d0, 1.4), by) : d0, rel = wrap(Math.atan2(dx, -dz) / RAD - e.yaw), sn = Math.sin(rel * RAD), back = Math.max(0, -Math.cos(rel * RAD)) * clamp(d / 0.6, 0, 1), side = sn * clamp(d / 0.7, 0, 1), P = 0.82 * side;
        let g = Math.pow(1.3 / Math.max(1.3, d), 1.1), hz = 15000;                      // 1.3 m: as close as you come to anything here
        if (p.wall) {
          const n = clamp((2.45 - d) / 0.85, 0, 1), near = Math.max(n * n * (3 - 2 * n), by), lean = e.lean === null ? near : e.lean * near, open = k === 'beyond.door' ? e.door : 0, shut = k === 'beyond.window' ? e.shutters : 0;
          focus = Math.max(focus, lean); g *= dB(lerp(lerp(p.wall.gain, p.wall.leanGain, lean), 1.5, open) - 7 * shut); hz = p.wall.hz * Math.pow(p.wall.leanHz / p.wall.hz, lean); hz *= Math.pow(9500 / hz, open) * (1 - 0.5 * shut);
        }
        go(p.in.frequency, hz, 0.05); go(p.g.gain, g * dB(-1.5 * back), 0.04); go(p.rear.gain, -9 * back, 0.05); const a = (P + 1) * Math.PI / 4;
        go(p.l.gain, Math.cos(a)); go(p.r.gain, Math.sin(a)); go(p.ls.gain, -7 * Math.max(0, side), 0.04); go(p.rs.gain, -7 * Math.max(0, -side), 0.04); go(p.ld.delayTime, 0.00042 * Math.max(0, side), 0.05, 0.02); go(p.rd.delayTime, 0.00042 * Math.max(0, -side), 0.05, 0.02); go(p.send.gain, dB(-15) * Math.pow(g, 0.55), 0.05);
      }
      if (only) return; const t = clamp(e.tablet, 0, 1); glide(world.gain, dB(-8 * t), 0.06); glide(dull.frequency, 15000 * Math.pow(0.1, t), 0.06); glide(beds.gain, dB(-5 * focus), 0.12); R.focus = focus;
    };
    /** a place that isn't always the same one (r1, r2, r3) is here now, at once: a short sound would be over before it had got there */
    R.move = (name, x, z) => { const p = R.P[name]; p.at[0] = x; p.at[1] = z; R.listen(p); };
    /** the same, by the ear: deg from where you look, m away */
    R.beside = (name, deg, m) => { const e = W.ears, a = (e.yaw + deg) * RAD; R.move(name, e.x + Math.sin(a) * m, e.z - Math.cos(a) * m); };

    /* ---- what plays */
    /** opens the room again after quiet() */
    const wake = t => { if (R.open) return; R.open = true; mix.gain.cancelScheduledValues(t); mix.gain.setValueAtTime(0, t); mix.gain.linearRampToValueAtTime(1, t + 0.01); };
    /** a source of a buffer into a node: o { g, rate, lp, i, off } -> { s, g } not started */
    R.source = function (name, into, x, must) {
      const b = buf(name, x.i === undefined || x.i < 0 ? pick(name) : x.i % BAKE[name].n, must); if (!b) return null;
      const s = c.createBufferSource(), g = gain(x.g === undefined ? 1 : x.g); s.buffer = b; s.playbackRate.value = x.rate || 1; let h = s; if (x.lp) { const f = filt('lowpass', x.lp, 0.5); s.connect(f); h = f; } h.connect(g); g.connect(into); return { s, g, d: b.duration / (x.rate || 1) };
    };
    /** something of a figure's or the house's own: name at t in a place */
    R.emit = function (name, t, at, x) { x = x || {}; const q = R.source(name, R.P[at].in, x); if (!q) return 0; wake(t); q.s.start(t); q.s.stop(t + q.d + 0.02); q.end = t + q.d; R.LIVE.push(q); return q.d; };
    /** a loop: { set(g, secs), rate(r, secs), stop(secs) } */
    R.loop = function (name, at, g, x) {
      const b = x && x.buffer; let q; if (b) { const s = c.createBufferSource(), k = gain(0); s.buffer = b; s.connect(k); k.connect(R.P[at].in); q = { s, g: k, d: b.duration }; } else q = R.source(name, R.P[at].in, { g: 0, i: x && x.i });
      if (!q) return null; const t = clock(); wake(t); q.s.loop = true; if (x && x.rate) q.s.playbackRate.value = x.rate; if (x && x.span) { q.s.loopStart = x.span[0]; q.s.loopEnd = x.span[1]; } q.s.start(t, x && x.from !== undefined ? x.from : Math.random() * q.d * 0.9); q.end = 1e9; R.LIVE.push(q); let lv = -1;
      const L = { set(v, secs) { if (Math.abs(v - lv) < 0.004 * Math.max(lv, 0.05)) return; lv = v; q.g.gain.setTargetAtTime(v, clock(), (secs || 0.15) / 3); }, rate(v, secs) { glide(q.s.playbackRate, v, (secs || 0.3) / 3); }, stop(secs) { const n = clock(), f = secs === undefined ? 0.2 : secs; q.g.gain.setTargetAtTime(0, n, Math.max(0.004, f / 5)); q.end = n + f + 0.05; try { q.s.stop(q.end); } catch (e) { /* stopped */ } } };
      L.set(g, x && x.fade || 0.25); return L;
    };

    /* ---- the figures: a state has loops, what happens as it begins, and what happens again and again (gap, what, first after). With o.led the rules'
       events say when (follow, below), and only what is marked 1 repeats by itself */
    const Q = Math.random, some = (a, b) => a + (b - a) * Q(), far = n => ({ g: dB(-21 * (1 - n)), lp: 500 * Math.pow(16, n) });
    const STATE = {
      backup: {
        ice: f => ({ every: [[() => some(1.3, 2.1), t => R.emit('backup.shuffle', t, 'beyond.window', far(f.near)), 0.1], [() => some(2.4, 4.5), t => R.emit('backup.stick', t, 'beyond.window', far(f.near)), 0.7]] }),
        window: () => ({ every: [[() => some(1.35, 2.2), t => R.emit('backup.glove', t, 'beyond.window', { rate: some(0.92, 1.06) }), 0.02], [() => some(2, 3.8), t => R.emit('backup.lean', t, 'beyond.window'), 0.9, 1], [() => some(4, 8), t => R.emit('backup.knock', t, 'beyond.window', { g: 0.12 }), 2.5]] }),
        last: () => ({ every: [[() => some(0.5, 0.62), t => { R.emit('backup.knock', t, 'window', { g: 0.55 }); R.emit('backup.knock', t + 0.19, 'window', { g: 0.4 }); if (Q() < 0.6) R.emit('backup.rattle', t + 0.02, 'window', { g: 0.4 }); }, 0.01]] }),
        push: () => ({ every: [[() => (Q() < 0.42 ? some(0.17, 0.24) : some(0.5, 0.85)), t => R.emit('backup.knock', t, 'window', { g: some(0.65, 1), rate: some(0.95, 1.05) }), 0.05], [() => some(1.1, 2.1), t => R.emit('backup.rattle', t, 'window', { g: some(0.6, 0.95) }), 0.6]] }),
        leave: f => ({ now: t => { R.emit('backup.lean', t, 'beyond.window'); const n = Math.max(2, Math.round(f.secs / 0.9)); for (let i = 0; i < n; i++) R.emit('backup.shuffle', t + 0.35 + i * f.secs / n, 'beyond.window', { g: dB(3 - 20 * i / n), lp: 9000 * Math.pow(0.1, i / n) }); R.emit('backup.stick', t + 0.7, 'beyond.window', { g: 0.5 }); } }),
        recoil: () => ({ now: t => { R.emit('backup.rattle', t, 'beyond.window', { g: 0.3, i: 1 }); for (let i = 0; i < 4; i++) R.emit('backup.shuffle', t + 0.1 + i * 0.55, 'beyond.window', { g: dB(4 - 6 * i), lp: 9000 * Math.pow(0.55, i), rate: 1.25 }); } })
      },
      resurfacer: {
        rink: f => ({ loops: { low: ['engine.low', 'out', () => dB(-24 + 14 * f.near), () => 0.84] } }),
        chimney: f => ({ loops: { low: ['engine.low', 'shaft', () => dB(-11 + 16 * f.near), () => 0.86 + 0.16 * f.near], high: ['engine.high', 'shaft', () => dB(-32 + 31 * f.near), () => 0.86 + 0.16 * f.near], screw: ['auger', 'shaft', () => dB(-40 + 39 * f.near), () => 0.8 + 0.25 * f.near] },
          every: [[() => some(0.9, 2.6), t => { if (f.near > 0.3 && Q() < f.near) R.emit('snow.hiss', t, 'fire', { g: 0.35 + 0.65 * f.near }); }, 0.5], [() => some(1.1, 2.8), t => { if (Q() < 0.3 + f.near) R.emit('grit', t, 'shaft', { g: 0.3 + 0.7 * f.near }); }, 0.3]] }),
        roof: f => ({ loops: { low: ['engine.low', 'shaft', () => dB(-3 + 4 * f.near), () => 0.9], screw: ['auger', 'shaft', () => dB(-30 + 5 * f.near), () => 0.8] }, every: [[() => some(1.6, 3.6), t => { R.move('r1', some(-1.2, 1.2), some(-1.6, -0.2)); R.emit('boards', t, 'r1', { g: some(1, 1.5), rate: some(0.62, 0.8) }); }, 0.3, 1]] }),
        last: () => ({ loops: { low: ['engine.low', 'shaft', 2.1, () => 1.2], high: ['engine.high', 'shaft', 1.35, () => 1.2], screw: ['auger', 'shaft', 1.7, () => 1.4] }, every: [[() => some(0.5, 0.62), t => { R.emit('grit', t, 'shaft', { g: 1.2 }); R.emit('snow.hiss', t + 0.1, 'fire', { g: 0.8 }); }, 0.01]] }),
        push: () => ({ loops: { low: ['engine.low', 'shaft', 1.9, () => 1.14], high: ['engine.high', 'shaft', 1.2, () => 1.14], screw: ['auger', 'shaft', 1.5, () => 1.3] }, every: [[() => some(0.45, 1.1), t => R.emit('snow.hiss', t, 'fire', { g: some(0.6, 1) }), 0.05], [() => some(0.7, 1.6), t => R.emit('grit', t, 'shaft'), 0.2]] }),
        leave: f => ({ now: t => { R.emit('gear', t, 'shaft', { g: 0.8 }); R.emit('beep', t + 0.5, 'shaft', { g: 0.8, lp: 2600 }); R.emit('beep', t + 1.6, 'shaft', { g: 0.4, lp: 1500 }); R.emit('grit', t + 0.3, 'shaft'); }, loops: { low: ['engine.low', 'shaft', 1.6, () => 0.94], high: ['engine.high', 'shaft', 0.8, () => 0.94] }, then: q => { q.L.low.set(0.0, f.secs * 1.6); q.L.high.set(0.0, f.secs * 0.8); q.L.low.rate(0.72, f.secs * 1.5); q.L.high.rate(0.72, f.secs * 1.5); }, ends: f.secs * 1.7 })
      }
    };
    const stopFig = (q, secs) => { for (const k in q.L) if (q.L[k]) q.L[k].stop(secs); };
    /** the state that is wanted, begun, kept going, or ended */
    R.figure = function (who) {
      const w = W.fig[who], q = R.fig[who], t = clock();
      if (!w || !w.what || !STATE[who] || !STATE[who][w.what]) { if (q) { stopFig(q, 0.25); delete R.fig[who]; } return; }
      if (q && q.id === w.id) {
        for (const k in q.L) { const d = q.def.loops[k]; if (!q.L[k]) q.L[k] = R.loop(d[0], d[1], 0, d[3] ? { from: 0 } : null); if (q.L[k] && !q.def.then) { if (typeof d[2] === 'function') q.L[k].set(d[2](), 0.3); if (d[3]) q.L[k].rate(d[3](), 0.3); } }
        for (const e of q.every) { if (e.at < t - 0.03) e.at = t + 0.02; while (e.at < t + 0.09) { e.fn(e.at); e.at += e.gap(); } }
        if (q.ends && t > q.ends) { stopFig(q, 0.1); q.L = {}; q.ends = 0; }
        return;
      }
      if (q) stopFig(q, 0.18);
      const def = STATE[who][w.what](w), n = R.fig[who] = { id: w.id, def, L: {}, every: (def.every || []).filter(x => !w.led || x[3]).map(([gap, fn, first]) => ({ gap, fn, at: t + (first === undefined ? 0.03 : first * some(0.6, 1.1)) })), ends: def.ends ? t + def.ends : 0 };
      for (const k in def.loops || {}) { const d = def.loops[k]; n.L[k] = R.loop(d[0], d[1], typeof d[2] === 'function' ? d[2]() : d[2], { fade: def.then ? 0.05 : 0.2, from: d[3] ? 0 : undefined }); if (n.L[k] && d[3]) n.L[k].rate(d[3](), 0.02); }
      if (def.now) def.now(t + 0.02); if (def.then && n.L.low && n.L.high) def.then(n);
      R.figure(who);
    };

    /* ---- the house: wind, fire, storm, the low note, the clock, the motor, the tablet, a board, the ice, somebody's breath */
    const MOTOR = [['motor', 'cam', 1], ['motor2', 'table', 0.7]];
    function house() {
      const e = W.ears, H = R.house || (R.house = { board: clock() + some(9, 26), ice: clock() + some(14, 40), other: clock() + some(60, 150), air: clock() + 2, L: {} }), L = H.L, t = clock();
      const N = !!W.awake, M = !!W.morning; if (M) { if (!H.dawn) H.dawn = t; if (e.storm > 0) e.storm = Math.max(0, e.storm - 0.005); } const want = (k, on, name, at, x) => { if (on && !L[k]) L[k] = R.loop(name, at, 0, x) || null; if (!on && L[k]) { L[k].stop(0.4); L[k] = null; } return L[k]; };
      const b = bedsOf.wind, f = bedsOf.fire, s = clamp(e.storm, 0, 1), n = clamp(e.near, 0, 1); let q, near = false; for (const k in W.fig) if (W.fig[k].what === 'last') near = true; const duck = near ? 0.5 : 1;                    // a last chance: the wind falls away, and all there is is that
      if ((q = want('wind', N || M, 'wind', 'out', b ? { buffer: b.b, span: b.span } : null))) q.set((b ? b.k * dB(-41) : 1) * dB(M ? -9 : 4 * s) * duck, near ? 0.12 : 0.8);
      if ((q = want('fire', (N || M) && e.fire > 0.01, 'fire', 'fire', f ? { buffer: f.b, span: f.span } : null))) q.set((f ? f.k * dB(-34) : 1) * dB(-17 + 17 * Math.sqrt(clamp(e.fire, 0, 1))) * (near ? 0.7 : 1), 0.3);
      if ((q = want('gale', (N || M) && s > 0.01, 'gale', 'out', { i: 0 }))) q.set(dB(-26 + 18.5 * s) * duck * duck, near ? 0.12 : 1.2);
      if ((q = want('gale2', (N || M) && s > 0.3, 'gale', 'shaft', { i: 1 }))) q.set(dB(-22 + 10 * s) * duck * duck, near ? 0.12 : 1.2);
      if ((q = want('drone', N && n > 0.02, 'drone', 'out'))) q.set(dB(-21 * (1 - n)), 1.2);
      const k = e.hiss === null ? e.tablet : e.hiss; if ((q = want('hiss', N && k > 0.02, 'tab.hiss', 'tab'))) q.set(k, 0.08);
      const c0 = R.P.clock.at, by = clamp((1.95 - Math.hypot(c0[0] - e.x, c0[1] - e.z)) / 0.5, 0, 1); if ((q = want('hum', (N || M) && by > 0.02, 'clock.hum', 'clock'))) q.set(by, 0.3);                          // the clock: only for somebody who stands at the fire
      for (const [k, at, g] of MOTOR) {                                                // the metronome's motor, twice: what the camera hears of it, and the thing itself, behind you
        if (N && e.wind > 0.02) { if (!L[k]) L[k] = R.loop('wind.run', at, 0, { rate: 0.4, fade: 0.05 }) || null; if (L[k]) { L[k].set(g * e.wind, 0.05); L[k].rate(1.06 - 0.14 * e.wound, 0.24); } }
        else if (L[k]) { L[k].rate(0.3, 0.24); L[k].stop(0.26); L[k] = null; }
      }
      const up = M && t > H.dawn + 2.4; if ((q = want('birds', up, 'birds', 'beyond.window'))) q.set(1, 2.5); if ((q = want('thaw', up, 'thaw', 'beyond.door'))) q.set(1, 2);      // after the ring
      if (!N) return;
      if (t > H.board) { R.move('r1', some(-2.2, 2.2), some(-1.8, 1.8)); R.emit('boards', t + 0.06, 'r1', { g: some(0.6, 1), rate: some(0.85, 1.1) }); H.board = t + some(16, 46); }
      if (t > H.ice) { R.emit('ice', t + 0.02, 'out', { g: some(0.5, 1), rate: some(0.8, 1.1) }); H.ice = t + some(26, 75); }
      if (t > H.other && W.haunt !== false) { if (e.tablet < 0.1 && s < 0.5) A._behind(R, 'other', t + 0.06); H.other = t + some(80, 190); }
      if (t > H.air) { const k = e.breath === null ? clamp((n - 0.5) * 2, 0, 1) * (1 - 0.92 * R.focus) : clamp(e.breath, 0, 1); if (k > 0.05) { const d = R.emit('breath.in', t + 0.02, 'me', { g: 0.35 + 0.65 * k, rate: 1 + 0.25 * k }); R.emit('breath.out', t + 0.12 + (d || 0.9), 'me', { g: 0.3 + 0.6 * k, rate: 1 + 0.25 * k }); H.air = t + some(3.6, 4.4) - 1.3 * k; } else H.air = t + 0.4; }                                        // you hold your breath to listen
    }
    /** once a frame */
    R.step = function () {
      R.listen(); if (W.paused) return;
      if (!mute.house && (W.awake || W.morning || R.house)) house();
      if (!mute.figures) { for (const k in W.fig) R.figure(k); for (const k in R.fig) if (!W.fig[k]) R.figure(k); }
      const t = clock(); for (let i = R.LIVE.length - 1; i >= 0; i--) if (R.LIVE[i].end < t - 0.5) R.LIVE.splice(i, 1);
    };
    /** all of it out over fade s, the room's echo too */
    R.quiet = function (fade) {
      const t = clock(), g = mix.gain; R.open = false; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + fade);
      for (const q of R.LIVE) try { q.s.stop(t + fade + 0.01); } catch (e) { /* it has ended */ } R.LIVE.length = 0; R.fig = {}; R.house = null;
    };
    R.pause = function (on) { const t = clock(), g = mix.gain; if (!R.open) return; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(on ? 0 : 1, t + 0.18); };
    R.wake = wake; R.clock = clock; return R;
  }
  /** something 1.1 m behind you, wherever you look */
  A._behind = function (R, name, t, x) { R.beside('r2', 180 + (Math.random() < 0.5 ? -28 : 28), 1.1); return R.emit(name, t, 'r2', x); };

  /* ============================================================ the one-shots: V6.sound.play(name, o)
     name: [where, how many at once, o => [[buffer, s after the call, gain, which take (-1 any), { rate, lp }], ...]] */
  const by = n => ({ g: dB(-21 * (1 - n)), lp: 500 * Math.pow(16, n) }), some = (a, b) => a + (b - a) * Math.random();
  const ONE = b => () => [[b, 0, 1]], OUTSIDE = { door: 'beyond.door', window: 'beyond.window' };
  const strokes = (n, gap) => { const p = []; for (let i = 0; i < n; i++) p.push(['strike', 0.6 + i * gap, i ? 0.92 : 1]); return p; };
  const WHO = { backup: 'backup', brace: 'brace', case: 'case', resurfacer: 'resurfacer', machine: 'resurfacer' };
  const SHOT = {
    'night.step': ['me', 4, o => (o.run ? [['step', 0, 1.3, -1, { rate: 0.95 }]] : o.cloth === false ? [['step', 0, 1]] : [['step', 0, 1], ['cloth', 0.04, 0.55]])],      // run: harder, on the whole foot
    'night.cloth': ['me', 2, ONE('cloth')],
    'night.boop': ['clock', 3, () => [['boop', 0, 1, 0]]],
    'night.breath': ['me', 1, o => [[o.gasp ? 'gasp' : o.out ? 'breath.out' : 'breath.in', 0, 1]]],
    'night.latch': ['door', 2, ONE('latch')],
    'night.crack': ['door', 1, o => [[o.shut ? 'door.shut' : 'door.crack', 0, 1]]],
    'night.hold': [o => AT[o.at] ? o.at : 'door', 2, ONE('hold')],
    'night.letgo': [o => AT[o.at] ? o.at : 'door', 2, ONE('letgo')],
    'night.shutters': ['window', 2, o => [[o.open ? 'shutters.open' : 'shutters.shut', 0, 1]]],
    'night.beam': ['me', 2, o => [[o.off ? 'beam.off' : 'beam.on', 0, 1]]],
    'night.log': ['fire', 2, o => [[o.on ? 'log.on' : 'log.lift', 0, 1]]],
    'night.bellows': ['fire', 2, ONE('bellows')],
    'night.wind': ['table', 3, o => [['wind.click', 0, 1, o.off ? 1 : 0]]],
    'night.wound': ['table', 2, ONE('wind.full')],
    'night.tick': ['table', 4, o => [[o.tock ? 'tock' : 'tick', 0, 1]]],
    /* a string snaps on its event, and the next one is being wound too far until then: lead s from now */
    'night.string': ['table', 4, o => { const i = clamp(o.i | 0, 0, 3), l = clamp(o.lead === undefined ? 0.35 : +o.lead, 0.1, 0.8); return [['case.string', 0, 0.72, i, { off: 0.845 }]].concat(i < 3 && o.next !== false ? [['case.string', 0, 0.72, i + 1, { off: 0.845 - l, len: l }]] : []); }],
    'night.strain': ['table', 2, o => { const l = clamp(o.lead === undefined ? 0.8 : +o.lead, 0.1, 0.8); return [['case.string', 0, 0.72, clamp(o.i | 0, 0, 3), { off: 0.845 - l, len: l }]]; }],
    'night.lid': ['table', 2, ONE('case.lid')],
    'night.climb': ['table', 1, ONE('case.climb')],
    'night.pluck': ['r3', 2, ONE('case.pluck')],
    'night.claw': ['r3', 2, ONE('case.claw')],
    'night.tablet': ['tab', 1, o => [[o.down ? 'tab.down' : 'tab.up', 0, 1]]],
    'night.camera': ['tab', 2, ONE('tab.cam')],
    'night.static': ['tab', 2, ONE('tab.static')],
    'night.dead': ['tab', 1, ONE('tab.dead')],
    'night.back': ['tab', 1, ONE('tab.back')],
    'night.low': ['tab', 1, ONE('tab.low')],
    /* there: on your side of the wall, loud. lift: the tablet's hiss and the storm, and how much it goes over them */
    'night.here': [o => (o.who === 'brace' ? 'door' : 'window'), 1, o => [[(o.who === 'brace' ? 'brace' : 'backup') + '.here', 0, 1]]],
    'night.motor': ['door', 1, ONE('brace.motor')],
    'night.rasp': ['window', 2, o => (o.n & 1 ? [['backup.breath', 0, 1]] : [['backup.glove', 0, 1]])],
    'night.turn': ['beyond.door', 1, ONE('brace.turn')],
    'night.jolt': ['door', 2, () => [['door.jolt', 0, some(0.8, 1)]]],
    'night.knock': [o => (o.inside === false ? 'beyond.window' : 'window'), 3, () => [['backup.knock', 0, 0.55]]],
    'night.snow': ['fire', 2, () => [['snow.hiss', 0, 1.2], ['grit', 0.1, 0.8]]],
    'night.other': ['r2', 1, ONE('other')],
    'night.board': ['r1', 2, ONE('boards')],
    'night.ice': ['out', 1, ONE('ice')],
    'night.lamp': ['me', 1, ONE('lamp.out')],
    'night.twelve': ['out', 1, () => strokes(12, 1.3)],
    'night.clock': ['clock', 1, ONE('clock.click')],
    'night.ring': ['clock', 1, ONE('clock.ring')],
    'night.win': ['out', 1, ONE('win')],
    'night.star': ['fire', 3, o => [['star', 0, 1, (o.i | 0) & 1]]]
  };
  /* what the rules' events ask for (night-rules.js, section 4): near is how close, 0 .. 1 */
  Object.assign(SHOT, {
    /* the Brace, going away: the boards before the door, then the snow of the path */
    'night.pace': ['beyond.door', 4, o => { const n = clamp(o.near === undefined ? 1 : o.near, 0, 1), floor = n > 0.66; return [['brace.' + (floor ? 'board.' : 'snow.') + (o.long ? 'long' : 'short'), 0, floor ? 1.35 : 2 * dB(-13 * (1 - n)), -1, floor ? null : { lp: 900 * Math.pow(10, n) }]]; }],
    'night.shuffle': ['beyond.window', 2, o => { const n = clamp(o.near === undefined ? 1 : o.near, 0, 1), q = by(n), x = { lp: q.lp }, d = o.away ? [[0, 1], [0.5, 0.7], [1.05, 0.45]] : [[0, 0.8], [0.62, 1]]; return d.map(([t, g]) => ['backup.shuffle', t, g * q.g, -1, x]).concat([['backup.stick', 0.35, q.g, -1, x]]); }],
    'night.pound': ['window', 2, o => (o.held ? [['backup.knock', 0, some(0.3, 0.45)], ['backup.rattle', 0.02, some(0.3, 0.5)]] : [['backup.knock', 0, 0.9], ['backup.knock', some(0.16, 0.21), 0.75], ['backup.rattle', 0.02, 0.75]])],
    'night.flinch': ['beyond.window', 1, () => [['backup.rattle', 0, 0.25, 1], ['backup.lean', 0.05, 1]]],
    'night.gear': ['shaft', 2, o => [['gear', 0, o.g === undefined ? 0.5 : o.g]]],
    'night.scrape': ['shaft', 2, o => [['grit', 0, o.g === undefined ? 1 : o.g]].concat(o.snow ? [['snow.hiss', 0.12, 0.7]] : [])],
    'night.kick': ['table', 2, () => [['case.thump', 0, 1], ['case.legs', 0.1, 0.4]]]
  });
  for (const who of ['backup', 'brace', 'case', 'resurfacer']) SHOT['night.scream.' + who] = ['scream', 1, o => [['scream.' + who, 0, dB(-3)], ['ring', clamp(+o.secs || 1, 0.3, 1.25) - 0.01, 1]], 'cut'];
  SHOT['night.scream'] = SHOT['night.bang'] = ['scream', 1, o => SHOT['night.scream.' + (WHO[o.who] || 'backup')][2](o), 'cut'];
  const NAMES = Object.keys(SHOT);
  /** plays into the voice's own gain (v.out: the caller's gain, and hush), which is led into our own rooms and not through the site's compressor */
  function shoot(R, name, v, t, o, rate) {
    const s = SHOT[name], at = o.mic ? 'cam' : typeof s[0] === 'function' ? s[0](o) : s[0]; let end = t;
    if (at === 'r2') R.beside('r2', 180, 1.2);                                        // behind you, wherever that is
    if (at === 'r3') R.beside('r3', 180 - 90 * clamp(+o.side || 0, -1, 1), 1.9);       // side -1: at your left ear, 0: behind you, 1: at your right
    if (at === 'r1') R.move('r1', o.x3 === undefined ? some(-2, 2) : o.x3, o.z3 === undefined ? some(-1.5, 1.5) : o.z3);
    if (s[3] === 'cut') { if (!R.flat && R.open) R.quiet(0.02); } else R.wake(t);
    v.out.disconnect(); v.out.connect(R.P[at].in);
    for (const [b, dt, g, i, x] of s[2](o)) {
      const q = R.source(b, v.out, Object.assign({ g, i, rate }, x), true), t0 = t + dt; let t1 = t0 + q.d;
      if (s[3] === 'cut' && b !== 'ring') { const secs = clamp(+o.secs || 1, 0.3, 1.25); t1 = t0 + secs + 0.004; q.g.gain.setValueAtTime(g, t1 - 0.014); q.g.gain.linearRampToValueAtTime(0, t1 - 0.002); }
      const off = x && x.off || 0; if (off) t1 -= off / rate; if (x && x.len) { t1 = t0 + x.len; q.g.gain.setValueAtTime(g, t1 - 0.03); q.g.gain.linearRampToValueAtTime(0, t1 - 0.002); }
      v.src(q.s, t0, t1, off, (t1 - t0) * q.s.playbackRate.value); end = Math.max(end, t1);
    }
    return end;
  }

  /* ============================================================ V6.night.sound */
  const want = { awake: false, paused: false, haunt: true, morning: false, ears: EARS(), fig: {} }, RIGS = new WeakMap(); let ids = 0, loading = null;
  const context = () => (S._context ? S._context() : null);
  function rigOf(c) { let r = RIGS.get(c); if (!r) { r = c === context() ? Rig(c, () => c.currentTime, want) : Rig(c, () => 0, { ears: EARS(), fig: {} }, { flat: true }); r.flat = c !== context(); RIGS.set(c, r); } return r; }
  const live = () => { const c = context(); return c && S.on && c.state === 'running' ? rigOf(c) : null; };

  /** fetches the recordings it uses (files the site has) and makes every buffer, in a worker. The promise: all of it is there */
  A.load = function () {
    if (loading) return loading;
    const list = ORDER.filter(n => !BAKE[n].spare), jobs = f => { const l = []; for (const n of list) if (f(BAKE[n])) for (let i = 0; i < BAKE[n].n; i++) if (!(STORE[n] && STORE[n][i])) l.push([n, i]); return l; };
    const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r; }), decode = (ab, ch, sr) => new Promise((ok, no) => { const c = new OAC(ch, 1, sr), p = c.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); });
    const manifest = AUDIO ? get(AUDIO + 'sounds.json').then(r => r.json()) : Promise.reject(new Error('no address'));
    const spare = k => { if (!loading) return; make([[k, 0]]); };
    const bed = (key, name) => manifest.then(m => get(AUDIO + m.beds[name].file).then(r => r.arrayBuffer()).then(ab => decode(ab, 2, 32000)).then(b => {
      const n = Math.min(b.length, 32000 * 12), x = new Float32Array(n), l = b.getChannelData(0), r = b.getChannelData(b.numberOfChannels > 1 ? 1 : 0); for (let i = 0; i < n; i++) x[i] = (l[i] + r[i]) / 2;
      bedsOf[key] = { b, k: 1 / (bench(32000, 1).loud(x, true) || 1), span: m.beds[name].loop.slice() };
    })).catch(() => spare(key));
    const cuts = manifest.then(m => {
      const names = [...new Set([].concat(...list.map(n => BAKE[n].rec || [])))].filter(n => m.names[n]), sprites = [...new Set(names.map(n => m.names[n].sprite))], out = {};
      return Promise.all(sprites.map(k => get(AUDIO + m.sprites[k].file).then(r => r.arrayBuffer()).then(ab => decode(ab, 1, 44100)).then(b => { const d = b.getChannelData(0); for (const n of names) if (m.names[n].sprite === k) out[n] = m.names[n].takes.map(([s, l]) => d.slice(Math.round(s * 44100), Math.round((s + l) * 44100))); }, () => 0))).then(() => out);
    }).catch(() => ({}));
    let w = null, id = 0; const waits = {};
    const self = l => new Promise(ok => { const next = () => { const j = l.shift(); if (!j) return ok(); try { buf(j[0], j[1], true); } catch (e) { console.error(e); } setTimeout(next, 0); }; next(); });      // no worker: a little at a time, here
    function make(l, more) { if (!l.length) return Promise.resolve(); if (!w) return self(l); return new Promise(ok => { const n = ++id; waits[n] = () => { delete waits[n]; ok(); }; waits[n].l = l; w.postMessage(Object.assign({ make: l, id: n }, more)); }); }
    try {
      if (!SELF || !window.Worker) throw new Error('no worker'); w = new Worker(SELF);
      w.onmessage = e => { const m = e.data; if (m.done) { if (waits[m.done]) waits[m.done](); } else if (!(STORE[m.name] && STORE[m.name][m.i])) keep(m.name, m.i, m.d); };
      w.onerror = () => { const l = Object.values(waits); w = null; for (const f of l) self(f.l.filter(([n, i]) => !(STORE[n] && STORE[n][i]))).then(f); };
    } catch (e) { w = null; }
    loading = Promise.resolve();
    const honk = AUDIO ? get(AUDIO + 'honk.mp3').then(r => r.arrayBuffer()).then(ab => decode(ab, 1, 44100)).then(b => [b.getChannelData(0).slice()]).catch(() => null) : Promise.resolve(null);
    const all = Promise.all([cuts, honk]).then(([c, h]) => (h ? Object.assign({ honk: h }, c) : c));
    const a = make(jobs(b => !b.rec)), b = Promise.race([all, new Promise(ok => setTimeout(() => ok({}), 6000))]).then(x => { takes = x; return make(jobs(k => !!k.rec), { takes: x }); });
    return (loading = Promise.all([a, b, bed('wind', 'amb.wind'), bed('fire', 'amb.fire')]).then(() => { if (w) { w.terminate(); w = null; } return true; }));
  };
  A.start = o => { A.load(); hears = null; want.awake = true; want.paused = false; want.morning = false; want.haunt = !(o && o.haunt === false); want.ears = Object.assign(EARS(), o && o.ears); };
  A.pause = () => { if (want.paused) return; want.paused = true; const r = live(); if (r) r.pause(true); };
  A.resume = () => { if (!want.paused) return; want.paused = false; const r = live(); if (r) r.pause(false); };
  A.ears = o => { if (o) { const e = want.ears; for (const k in o) if (k in e) e[k] = o[k]; } const r = live(); if (r) r.step(); };
  A.figure = (who, what, o) => {
    const w = want.fig[who]; what = !what || what === 'away' ? null : what;
    if (!what) { delete want.fig[who]; } else if (w && w.what === what && !(o && o.again)) Object.assign(w, o); else want.fig[who] = Object.assign({ near: 0, secs: 2.5 }, o, { what, id: ++ids });
    const r = live(); if (r && !want.paused) r.figure(who);
  };
  A.morning = on => { want.morning = on !== false; if (want.morning) { want.awake = false; want.fig = {}; A.load(); } };
  A.quiet = night.quiet = fade => { fade = fade === undefined ? 0.3 : Math.max(0.01, +fade || 0); want.awake = want.paused = want.morning = false; want.fig = {}; const c = context(), r = c && RIGS.get(c); if (r) r.quiet(fade); if (S.hush) for (const n of NAMES) S.hush(n, fade); };
  A.rest = () => { A.quiet(0.2); loading = null; bedsOf = {}; for (const k in STORE) delete STORE[k]; };
  A.names = NAMES;

  /* ---------------------------------------------------------- the rules' night, heard: their state is where everything is, their events are what happens.
     The Brace has no line here for coming nearer or for being ready: nothing may give that away */
  function Follower(H) {
    const HOLD = { backup: 'shutters', resurfacer: 'bellows' }, IDS = Object.keys(HOLD); let gone = 0, clock = 0, last = 0, pump = 0, rasps = 0; const over_ = s => 1 + 0.6 * s.storm,       // over the storm
       p = H.play, soon = (t, name, o) => p(name, Object.assign({ delay: t }, o));
    const SPAN = [0.25, 0.35, 0.35, 0.35], mic = s => s.tablet.up && !s.tablet.black && s.tablet.cam === 'cabin';
    /** something at the table: there, and through the tablet when the Cabin camera is on (a touch later, and its own pitch: a small speaker) */
    const table = (s, name, o, g) => { p(name, o); if (mic(s)) p(name, Object.assign({}, o, { mic: true, delay: 0.035, rate: (o && o.rate || 1) * 0.985, gain: g || 0.7 })); };
    const ON = {
      go: (e, s, o) => { p('night.cloth'); if (o.steps === false) return; const n = Math.max(2, Math.round(e.secs * 0.5 / 0.16)); for (let i = 0; i < n; i++) soon(e.secs * 0.36 + i * 0.16, 'night.step', { gain: 0.9, run: true }); },      // first the turn, then the run
      hold: e => { if (e.what === 'door') { if (e.on) { p('night.crack', { shut: true }); soon(0.16, 'night.hold', { at: 'door' }); } else { p('night.letgo', { at: 'door' }); soon(0.06, 'night.crack', { gain: 0.7 }); } } else if (e.what === 'shutters') p('night.shutters', { open: !e.on }); else if (e.what === 'bellows') pump = 0; },
      beam: e => p('night.beam', { off: !e.on }),
      snow: () => p('night.snow'), log: e => { if (e.what === 'start') p('night.log'); else if (e.what === 'on') p('night.log', { on: true }); else if (e.what === 'drop') p('night.log', { on: true, gain: 0.35 }); },
      fire: e => { if (e.what === 'low' || e.what === 'out') p('night.snow', { gain: 0.3 }); },
      /* the metronome and the Case. Under the slow mark the beat sags a little, too: it isn't only later */
      tick: (e, s) => table(s, 'night.tick', { tock: e.tock, gain: 1 + (s.you.at === 'fire' ? 0.9 : 0.6) * s.storm, rate: 0.93 + 0.07 * clamp(e.wound / 0.34, 0, 1) }, 0.8), kick: (e, s) => table(s, 'night.kick', {}, 0.5),
      wind: (e, s) => table(s, 'night.wind', { off: !e.on }, 1), wound: (e, s) => table(s, 'night.wound', {}, 1),
      stop: (e, s) => table(s, 'night.strain', { i: 0, lead: SPAN[0] }, 0.5), string: (e, s) => table(s, 'night.string', { i: e.n - 1, lead: SPAN[e.n] || 0.35, gain: 1 + 0.4 * s.storm }, 0.5),
      lid: (e, s) => { if (e.open) table(s, 'night.lid', { gain: 1 + 0.3 * s.storm }, 0.5); }, loose: (e, s) => { soon(0.2, 'night.climb', { gain: 1 + 0.5 * s.storm }); },
      /* it is out: that is all this may say. The rules send none in the seconds before it comes (K.loose.mute) */
      creep: (e, s) => { p(e.kind === 'claw' ? 'night.claw' : 'night.pluck', { side: e.side, gain: 1 + s.storm }); },
      /* right there, and loud */
      here: (e, s) => { rasps = 0; p('night.here', { who: e.id, gain: over_(s) }); }, motor: (e, s) => p('night.motor', { gain: over_(s) }), drag: (e, s) => p('night.rasp', { n: ++rasps, gain: over_(s) }),
      step: (e, s) => { if (e.away) p('night.pace', { near: e.near, long: e.long, gain: 1 + 0.7 * s.storm }); },
      shuffle: e => p('night.shuffle', { near: Math.max(0.2, e.near), away: e.away }), scrape: () => p('night.scrape'),
      engine: e => { if (e.away) { gone = clock + 3; H.figure('resurfacer', 'leave', { secs: 1.8, again: true }); } else p('night.gear', { g: 0.2 + 0.5 * e.near }); },
      push: e => p(e.id === 'brace' ? 'night.jolt' : e.id === 'backup' ? 'night.pound' : 'night.scrape', { held: true, snow: true }),
      alarm: (e, s) => p(e.id === 'backup' ? 'night.pound' : 'night.scrape', { snow: true, g: 1.25, gain: 1.15 + 0.5 * Math.max(s.storm, s.tablet.k) }),
      gone: (e, s) => { if (e.id === 'brace') p('night.turn', { gain: 1 + 0.7 * s.storm }); else if (e.how === 'lit') p('night.flinch'); },
      tablet: e => { if (e.what === 'up' || e.what === 'down') p('night.tablet', { down: e.what === 'down' }); else p(e.what === 'low' ? 'night.low' : e.what === 'dead' ? 'night.dead' : 'night.back'); },
      cam: () => p('night.camera'), seen: () => p('night.static'),
      scare: e => { if (e.on) p('night.board', { gain: 2.2, rate: e.kind === 'knock' ? 0.62 : 0.86 }); },
      hour: e => { if (e.hour > 0 && e.hour < 6) p('night.clock'); }, lamp: () => p('night.lamp'), strike: () => p('night.twelve'),
      won: () => { p('night.ring'); soon(4.3, 'night.win'); H.morning(); }
    };
    /* whose sound an event is, for the two that are only heard where they come in */
    const OF = { motor: 'brace', step: 'brace', drag: 'backup', shuffle: 'backup' }, TELLS = { here: 1, gone: 1, push: 1, alarm: 1 };
    const heard = (N, e) => { const id = OF[e.name] || (TELLS[e.name] ? e.id : null); return !id || N.hears(id); };
    /** N: a night of the rules; ev: what its step gave; o: { yaw, at } of the camera, { steps: false } if the camera's own feet play night.step, { door } how far the door
        stands open once the night is won. After that only the ears are followed: what plays is the morning */
    return function (N, ev, o) {
      const s = N.S, y = s.you, E = H.W.ears, over = !!s.over; o = o || {}; const dt = Math.max(0, s.t < last ? 0 : Math.min(0.1, s.t - last)); last = s.t; clock += dt || 1 / 60;
      if (o.at) { E.x = o.at[0]; E.z = o.at[2]; } if (o.yaw !== undefined) E.yaw = o.yaw;
      if (ev && ev.length) for (const e of ev) if (ON[e.name] && heard(N, e)) ON[e.name](e, s, o);
      if (over) { E.door = o.door || 0; E.atDoor = E.atWindow = E.shutters = E.tablet = E.hiss = E.near = E.wind = 0; return; }
      const lean = y.p * y.p * (3 - 2 * y.p); E.atDoor = y.spot === 'door' ? lean : 0; E.atWindow = y.spot === 'window' ? lean : 0; E.wind = y.hold === 'wind' ? 1 : 0; E.wound = s.wound;
      E.door = y.at === 'door' ? y.open : 0; E.shutters = y.hold === 'shutters' ? 1 : 0; E.tablet = s.tablet.k; E.hiss = s.tablet.black ? 0 : s.tablet.k; E.near = N.dread(); E.storm = s.storm; E.fire = s.fire;
      for (const id of IDS) {
        const f = s[id]; let w = null;
        if (!N.hears(id)) w = null;
        else if (f.there) w = y.hold === HOLD[id] ? 'push' : f.last > 0 ? 'last' : id === 'backup' ? 'window' : 'chimney';
        else if (id === 'resurfacer' && f.level > 0) w = f.place === 'roof' ? 'roof' : 'rink';
        if (id === 'resurfacer' && !f.there && clock < gone) continue;
        H.figure(id, w, { near: id === 'resurfacer' ? (f.there ? clamp(0.6 + f.since * 0.12, 0, 1) : f.place === 'roof' ? 0.6 : 0.12) : 1, led: true });
      }
      if (y.hold === 'bellows') { pump -= dt || 1 / 60; if (pump <= 0) { p('night.bellows'); pump = 0.86; } }
    };
  }
  let hears = null;
  /** once a frame in place of ears() and figure(): the whole of a night of night-rules.js */
  A.follow = (N, ev, o) => {
    if (N.S.mods.deaf) { if (want.awake) A.quiet(0.2); return; }
    if (!hears) hears = Follower({ W: want, play: (n, x) => { if (S.play) S.play(n, x); }, figure: A.figure, morning: A.morning });
    if (!want.paused) hears(N, ev, o); const r = live(); if (r) r.step();
  };

  /* checking aids: _cook(name, i) a buffer's samples; _stage: a night offline: fn(t, { ears, figure, play }) is called 60 times a second of it */
  A._bakes = BAKE; A._order = ORDER; A._store = STORE; A._cook = (n, i) => buf(n, i || 0, true).getChannelData(0); A._beds = () => bedsOf; A._want = want; A._rig = () => live();
  A._hears = play => Follower({ W: { ears: EARS(), fig: {} }, play, figure() {}, morning() {} });      // follow() without an ear: what a night would play goes to play(name, o)
  A._stage = function (secs, fn, o) {
    const oc = new OAC(2, Math.round(secs * 48000), 48000), W = { awake: !(o && o.asleep), paused: false, haunt: !!(o && o.haunt), ears: EARS(), fig: {} }; let now = 0, id = 0; const R = Rig(oc, () => now, W, { mute: o && o.mute });
    const api = { R, W, ears: e => Object.assign(W.ears, e), figure: (who, what, x) => { const w = W.fig[who]; if (!what || what === 'away') delete W.fig[who]; else if (w && w.what === what) Object.assign(w, x); else W.fig[who] = Object.assign({ near: 0, secs: 2.5 }, x, { what, id: ++id }); },
      play: (name, x) => { x = x || {}; const out = oc.createGain(); out.gain.value = x.gain === undefined ? 1 : x.gain; if (o && o.log) o.log.push([+now.toFixed(3), name, x]); shoot(R, name, { out, src(s, t0, t1, off) { s.start(t0, off || 0); s.stop(t1); } }, now + 0.006 + (x.delay || 0), x, x.rate || 1); } };
    api.follow = Follower({ W, play: api.play, figure: (who, what, x) => { if (x && x.again) delete W.fig[who]; api.figure(who, what, x); }, morning() { W.awake = false; W.morning = true; } });
    for (let i = 0; now < secs - 0.02; i++) { now = i / 60; fn(now, api); R.step(); }
    return oc.startRendering();
  };

  if (S.extend) S.extend(kit => {
    for (const n of NAMES) { const s = SHOT[n]; kit.LEVEL[n] = 0; let d = 0; for (const [b, dt] of s[2]({})) d = Math.max(d, dt + (BAKE[b].n && { strike: 5, ring: 3.2, win: 7.4, 'case.string': 1.9, 'case.climb': 2.8, 'clock.ring': 5.4, other: 4.4, ice: 2.2, 'log.on': 1.9 }[b] || 1.8)); kit.def(n, 'amb', s[1], d, (c, v, t, o, r) => shoot(rigOf(c), n, v, t, o, r)); }
    kit.CATALOGUE.push(['Night Shift', NAMES]);
  });
  if (V6.on) {
    V6.on('sound', on => { const c = context(), r = c && RIGS.get(c); if (!r) return; const t = c.currentTime, g = r.sw.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(on ? 1 : 0, t + (on ? 0.08 : 0.15)); });
    V6.on('route', () => { if ((want.awake || want.morning) && V6.active && V6.active() !== 'game-night') A.quiet(0.4); });       // the games' frame does not tell a game that it is being left
  }
})();
