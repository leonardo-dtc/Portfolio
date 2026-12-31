'use strict';
/* v6 · sound-dive.js: the sounds under the ice (round eight), made with the blocks of
   sound.js (V6.sound.extend). All synthesized, all quiet; levels and checks as there.

   UNDER WATER. Every sound goes through sea(): what is high is gone, what is under 90 Hz
   too (no small speaker plays it), and it comes back from all round, smeared, later and
   darker each time. The further off an animal, the darker and the wetter.

   WHAT IS REAL. Four of them have a voice, and it is theirs, brought into the range we hear:
     the Weddell seal    a trill: chirps that each fall, and fall as a series, ever slower
                         (Schevill and Watkins 1965: series of up to 42 s; ours takes 2.5)
     the narwhal         clicks, about one a second when it looks around, hundreds a second in
                         the buzz at the end (DOSITS; Blackwell and others 2018); it whistles too
     the blue whale      a moan near 19 Hz, 16 s long: nobody hears that. NOAA plays it ten times
                         as fast, and so do we: 190 Hz, 1.6 s
     the beaked whale    a click every .4 s, each one sweeping up (Zimmer and others 2005), near
                         42 kHz: brought down twenty times or so
   And a hydrophone on the floor of the Challenger Deep (NOAA and Oregon State, 2015) did hear
   whales, earthquakes and ships, so the bed has something calling a long way off at any depth.
   The others make no sound that is known: they get what the deed would sound like (a gulp, a snap,
   cloth, water moving) or, where the deed is light, a few small notes. What is tuned is tuned to
   the viola's open strings, C G D A, as in space.

   THE BED   amb.water. V6.sound.water(meters) makes it follow the depth: call it every frame if
     you like, it does something about six times a second at most. At the ice: water that moves,
     a bubble or two, ice that ticks. Going down: the water closes, a hum comes up, and what
     calls is further away. Never called: it stays as it is at 40 m.

   THE NAMES
     the scene   dive.sink, dive.rise    3.2 s at rate 1, and as long as the trip at another: a rate of 3.2 / s
                                         makes them s seconds long and hardly changes the pitch
                 dive.creak  the hull    dive.land   down in the dust, 2 s    dive.krill  a flick of the tail
                 dive.mark   a mark goes by    dive.tap    a finger on the glass
     the game    dive.type   a letter goes under    dive.ask   did you mean?    dive.unknown  a soft no
                 dive.tick { n: 5..1 }   a second of the clock    dive.skip  one bubble gets away    dive.late  the time is up
                 dive.drop   the answer goes in, on its line    dive.step { n: 0..4 }   it passes a tier: one note each, going up
                 dive.right { p: 0..100 }   it stops: the note of its tier (dive.js, tiers), and what holds it. From the fourth
                 tier a chord comes up under it, and the sixth has light on it and krill all round
                 dive.end { m: meters }  arrived, 2.5 s
     the films   film.plunge   in step with pond>water (2.5 s): the ice goes, in at .46 s, everything is
                               muffled from there, he drops into the seat at 1.55 s, the glass shuts at 1.95 s
                 film.surface  in step with water>pond (2.6 s): two weights go, up, out at 2.25 s
                 both ring on for .4 s, which sound.js fades as the film ends
     animal.<id> one for every animal in dive.js that has a deed (words.water.spots), and in step with it:
                 when the beak shuts, or the ice falls, is in dive-animals.js .. dive-trench.js. With motion off
                 the deed is one still picture, and the sound is the same */
(function () {
  const V6 = window.V6 = window.V6 || {}, S = V6.sound;
  if (!S || !S.extend) return;
  S.extend(kit => {
    const { def, bed, M, T, N, Gr, Sw, Rg, osc, amp, bq, band, hiss, drive, lfo, loopSrc, clamp, rand, LEVEL, NORM, CATALOGUE, TICKS, PLACE } = kit;

    /* ------------------------------------------------------------ levels, measured (tools/v6-sound-levels.mjs) */
    Object.assign(LEVEL, {
      'amb.water': -31, 'dive.sink': -27.5, 'dive.rise': -24.5, 'dive.creak': -27, 'dive.land': -20.5, 'dive.krill': -12.5, 'animal.krill': -12.5, 'dive.mark': -28,
      'dive.tap': -24, 'dive.tick': -26, 'dive.type': -27, 'dive.ask': -23, 'dive.drop': -18.5, 'dive.step': -21.5, 'dive.skip': -19.5, 'dive.right': -24, 'dive.unknown': -24.5, 'dive.late': -24.5, 'dive.end': -25, 'film.plunge': -26, 'film.surface': -26,
      'animal.seal': -26, 'animal.puffer': -23, 'animal.turtle': -24, 'animal.mane': -26, 'animal.angel': -22, 'animal.narwhal': -21.5, 'animal.blue': -31, 'animal.firefly': -20,
      'animal.hatchet': -25, 'animal.strawberry': -25, 'animal.barreleye': -24, 'animal.comb': -22.5, 'animal.vampire': -22, 'animal.yeti': -18.5, 'animal.crown': -21.5,
      'animal.gulper': -28, 'animal.beaked': -25.5, 'animal.tubeworm': -19.5, 'animal.vent': -25, 'animal.pearl': -21.5, 'animal.bones': -27.5, 'animal.dumbo': -25,
      'animal.casper': -25.5, 'animal.tripod': -25, 'animal.bigfin': -24, 'animal.cucumber': -24, 'animal.seapig': -21, 'animal.snailfish': -22, 'animal.elpidia': -22,
      'animal.giant': -22.5, 'animal.lily': -19.5, 'animal.xeno': -34, 'animal.crumbs': -20
    });
    Object.assign(NORM, { 'amb.water': 1.65 });
    TICKS['dive.tick'] = TICKS['dive.mark'] = TICKS['dive.type'] = TICKS['dive.step'] = 1;                 // they come in runs, and are hardly there
    PLACE.dive = PLACE.animal = 'water';                          // leaving the water, they go with it

    /* ------------------------------------------------------------ blocks */
    /** a voice that plays into node n instead of v.out */
    const into = (v, n) => ({ out: n, src: v.src });
    /** a voice at a seat, -1 left .. 1 right */
    function at(c, v, pan) { if (!c.createStereoPanner) return v; const p = c.createStereoPanner(); p.pan.value = pan; p.connect(v.out); return into(v, p); }
    /** what the water does with a sound: .22 s of it, gone soft, another one for each ear. Noise, but always
        the same noise, at any sample rate: it treats every note a little differently, and with this seed
        the notes in use come out within 1.6 dB of each other (one of them 4.4). Made once per context */
    const SMEAR = new WeakMap();
    function smear(c) {
      let b = SMEAR.get(c); if (b) return b;
      const sr = c.sampleRate, n = Math.floor(sr * 0.22), m = 5280, x = new Float32Array(m + 1); let q = 9993778;
      SMEAR.set(c, b = c.createBuffer(2, n, sr));
      for (let k = 0; k < 2; k++) {
        const d = b.getChannelData(k); let y = 0, e = 0;
        for (let i = 0; i < m; i++) { const u = i / m; q = (q * 16807) % 2147483647; y += 0.65 * (q / 1073741823.5 - 1 - y); x[i] = y * Math.min(1, u * 14) * Math.exp(-3.2 * u) * (1 - u); }
        for (let i = 0; i < n; i++) { const p = i / sr * 24000, j = Math.floor(p); d[i] = j < m ? x[j] + (x[j + 1] - x[j]) * (p - j) : 0; e += d[i] * d[i]; }
        e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= e;
      }
      return b;
    }
    /** under water: fn(w) plays into w; { hz: what is higher is gone, wet: how much comes back, far: how late (1) }.
        The smear, and three later, darker ones of it */
    function sea(c, v, t, s, fn) {
      const hz = s.hz || 2000, far = s.far || 1, hp = bq(c, 'highpass', 90, 0.5), lp = bq(c, 'lowpass', hz, 0.4), cv = c.createConvolver();
      hp.connect(lp); lp.connect(v.out); cv.normalize = false; cv.buffer = smear(c); lp.connect(cv);
      let head = cv, k = s.wet === undefined ? 0.4 : s.wet, late = 0.23;
      [0, 0.11, 0.17, 0.23].forEach((d, i) => {
        if (d) { const dl = c.createDelay(0.6), f = bq(c, 'lowpass', hz * (0.85 - i * 0.15), 0.4); dl.delayTime.value = d * far; head.connect(dl); dl.connect(f); head = f; late += d * far; }
        const a = amp(c, k); head.connect(a); a.connect(v.out); k *= 0.62;
      });
      const end = fn(into(v, hp)) + late + 0.02, on = osc(c, 'sine', 20), off = amp(c, 0);   // keeps the voice until the last of it is back
      on.connect(off); off.connect(v.out); v.src(on, t, end);
      return end;
    }
    /** chirps on one voice, one after the other: { w, r, a: attack, list: [[at, from, to (Hz), s, loud], ...] } */
    function Cs(c, v, t, s) {
      const r = s.r || 1, o = osc(c, s.w || 'sine', 440), e = amp(c, 0), g = e.gain, f = o.frequency; let end = t;
      o.connect(e); e.connect(v.out); g.setValueAtTime(0, t);
      s.list.forEach(([d, f0, f1, len, p], i) => {
        const nx = s.list[i + 1], n = nx ? Math.min(len, nx[0] - d - 0.002) : len, t0 = t + d, a = Math.min(s.a || 0.006, n * 0.4);
        f.setValueAtTime(f0 * r, t0); f.exponentialRampToValueAtTime(f1 * r, t0 + n);
        g.setValueAtTime(0, t0); g.linearRampToValueAtTime(p, t0 + a); g.exponentialRampToValueAtTime(p * 0.03, t0 + n - 0.001); g.linearRampToValueAtTime(0, t0 + n);
        end = t0 + n;
      });
      v.src(o, t, end + 0.005);
      return end;
    }
    /** clicks where they are told to be: { at: [s, ...], f0, q, k: noise, p: loud or i => loud, d: how long one rings } */
    function Ck(c, v, t, s) {
      const n = loopSrc(c, kit.noise(c, s.k || 'white')), f = bq(c, 'bandpass', s.f0, s.q || 1.5), e = amp(c, 0), g = e.gain; let end = t;
      n.connect(f); f.connect(e); e.connect(v.out); g.setValueAtTime(0, t);
      s.at.forEach((d, i) => {
        const nx = s.at[i + 1], len = Math.min(s.d, nx === undefined ? 1 : (nx - d) * 0.85), t0 = t + d, p = typeof s.p === 'function' ? s.p(i) : s.p;
        g.setValueAtTime(0, t0); g.linearRampToValueAtTime(p, t0 + 0.0012); g.exponentialRampToValueAtTime(p * 0.01, t0 + len - 0.001); g.linearRampToValueAtTime(0, t0 + len); end = t0 + len;
      });
      v.src(n, t, end + 0.005, rand() * 1.5);
      return end;
    }
    /** bubbles: { n, dt, span, lo, hi: Hz, p, up: how far each one rises (1.5), bias: > 1 most of them early } */
    function bubs(c, v, t, s) {
      const L = at(c, v, -0.45), R = at(c, v, 0.45); let end = t;
      for (let i = 0; i < s.n; i++) {
        const u = (i + rand()) / s.n, f = s.lo * Math.pow(s.hi / s.lo, rand()), k = Math.pow(s.lo / f, 0.35);
        end = M(end, T(c, i & 1 ? L : R, t, { f0: f, f1: f * (s.up || 1.5) * (0.9 + 0.2 * rand()), g: 0.05 + 0.05 * k, a: 0.006, p: s.p * k * (0.5 + 0.5 * rand()), d: 0.06 + 0.08 * k, dt: (s.dt || 0) + s.span * Math.pow(u, s.bias || 1) }));
      }
      return end;
    }
    const BELL = [[1, 1, 1], [2.01, 0.2, 0.55], [3.93, 0.07, 0.22]];
    /** a small round note, as if struck under water */
    const note = (c, v, t, f, p, d, dt) => Rg(c, v, t, { f, a: 0.008, p, d, dt, parts: BELL });
    /** a gulp: the throat opens and shuts */
    const gulp = (c, v, t, f, p, dt) => M(T(c, v, t, { f0: f, f1: f * 2.2, g: 0.07, a: 0.012, p, d: 0.1, dt }), N(c, v, t, { k: 'pink', f: 'lowpass', f0: f * 3, q: 0.7, a: 0.01, p: p * 0.5, d: 0.07, dt }));
    /** water pushed aside: g and hz are lines */
    const wash = (c, v, t, hz, g, o) => Sw(c, v, t, Object.assign({ k: 'pink', q: 0.7, hz, g }, o));
    /** something soft set down */
    const pad = (c, v, t, f, p, dt) => M(T(c, v, t, { f0: f, f1: f * 0.65, g: 0.07, a: 0.006, p, d: 0.15, dt }), N(c, v, t, { k: 'pink', f: 'lowpass', f0: f * 3.4, q: 0.7, a: 0.006, p: p * 0.8, d: 0.09, dt }));
    /** a small hard thing, once */
    const tk = (c, v, t, f, p, dt) => M(T(c, v, t, { f0: f, f1: f * 0.72, g: 0.03, a: 0.002, p, d: 0.06, dt }), N(c, v, t, { f0: f * 2.4, q: 1.5, a: 0.001, p: p * 0.8, d: 0.02, dt }));
    /** a line of points, its times k times as long */
    const slow = (a, k) => a.map(([x, y]) => [x * k, y]);

    /* ------------------------------------------------------------ the scene */
    def('dive.sink', 'him', 1, 3.8, (c, v, t, o, r) => {              // air out, and down: fastest from .42 to .62 of the way
      const k = 1 / r, q = Math.pow(r, 0.2);
      return sea(c, v, t, { hz: 1500, wet: 0.3 }, w => M(
        bubs(c, w, t, { n: 12, span: 0.9 * k, lo: 230 * q, hi: 620 * q, p: 0.15, bias: 1.5 }),
        wash(c, w, t, slow([[0, 760], [0.5, 900], [1.5, 520], [3.2, 210]], k), slow([[0, 0], [0.12, 0.16], [0.5, 0.14], [1.35, 0.5], [2, 0.44], [2.8, 0.1], [3.2, 0]], k), { r: q, am: { hz: slow([[0, 3], [1.6, 7], [3.2, 2.5]], k), d: 0.35, pan: 0.3 } }),
        Sw(c, w, t, { r: q, w: 'triangle', hz: slow([[0, 294], [0.7, 262], [2, 165], [3.2, 131]], k), lp: slow([[0, 500], [1.4, 800], [3.2, 260]], k), g: slow([[0, 0], [0.3, 0.1], [1.4, 0.22], [2.2, 0.17], [3.2, 0]], k) }),
        Sw(c, w, t, { r: q, w: 'triangle', det: 9, hz: slow([[0, 196], [0.7, 175], [2, 110], [3.2, 98]], k), g: slow([[0, 0], [0.4, 0.08], [1.5, 0.2], [2.3, 0.14], [3.2, 0]], k) })));
    });
    def('dive.rise', 'him', 1, 3.8, (c, v, t, o, r) => {              // the same water, the other way: it opens, and bubbles all along
      const k = 1 / r, q = Math.pow(r, 0.2);
      return sea(c, v, t, { hz: 2000, wet: 0.3 }, w => M(
        bubs(c, w, t, { n: 22, span: 2.5 * k, lo: 300 * q, hi: 900 * q, p: 0.11, up: 1.7 }),
        wash(c, w, t, slow([[0, 240], [1.5, 620], [2.4, 1000], [3.2, 700]], k), slow([[0, 0], [0.4, 0.14], [1.35, 0.44], [2, 0.4], [2.8, 0.1], [3.2, 0]], k), { r: q, am: { hz: slow([[0, 3], [1.6, 8], [3.2, 3]], k), d: 0.35, pan: 0.3 } }),
        Sw(c, w, t, { r: q, w: 'triangle', hz: slow([[0, 147], [1.6, 262], [2.6, 392], [3.2, 392]], k), lp: slow([[0, 300], [2, 1100], [3.2, 600]], k), g: slow([[0, 0], [0.4, 0.12], [1.5, 0.18], [2.4, 0.1], [3.2, 0]], k) })));
    });
    def('dive.creak', 'him', 2, 1.6, (c, v, t, o, r) => {             // steel that sticks and slips, never the same twice; and the hull sings a little with it
      const len = 0.35 + 0.4 * rand(), up = rand() < 0.4, f = (230 + 70 * rand()) * r, a = up ? 19 : 34, b = up ? 33 : 17;
      return sea(c, v, t, { hz: 1500, wet: 0.45 }, w => {
        const all = amp(c, 1); all.connect(w.out);
        const rib = [[1, 13, 1], [1.72, 16, 0.75], [2.9, 18, 0.4], [4.3, 16, 0.16]].map(([m, q, p]) => { const n = bq(c, 'bandpass', f * m, q), g = amp(c, p); n.connect(g); g.connect(all); return n; });
        const split = amp(c, 1); rib.forEach(n => split.connect(n));
        const jerk = []; for (let i = 0; i <= 6; i++) jerk.push([len * i / 6, (a + (b - a) * i / 6) * (0.86 + 0.28 * rand())]);
        return M(
          Sw(c, into(w, split), t, { w: 'sawtooth', hz: jerk, g: [[0, 0], [len * 0.25, 2.2], [len * 0.75, 2.8], [len, 0]] }),
          Sw(c, w, t, { hz: [[0.03, f * 0.62], [len + 0.45, f * (up ? 0.66 : 0.56)]], g: [[0.03, 0], [len * 0.7, 0.1], [len + 0.45, 0]] }));
      });
    });
    def('dive.land', 'him', 1, 2.35, (c, v, t, o, r) => sea(c, v, t, { hz: 1300, wet: 0.35 }, w => M(   // down, on something that has lain there for a very long time
      T(c, w, t, { f0: 196 * r, f1: 118 * r, g: 0.12, a: 0.014, p: 0.42, d: 0.34 }),
      N(c, w, t, { k: 'pink', f: 'lowpass', f0: 620 * r, f1: 240 * r, q: 0.6, a: 0.014, p: 0.5, d: 0.3 }),
      wash(c, w, t, [[0.03, 420], [0.3, 620], [1.7, 230]], [[0.03, 0], [0.22, 0.36], [0.7, 0.22], [1.7, 0]], { r }),
      Gr(c, w, t, { n: 14, span: 0.8, f0: 900 * r, q: 1.2, p: 0.13, gd: 0.02, dt: 0.12 }),
      T(c, w, t, { f0: 262 * r, f1: 247 * r, g: 0.2, a: 0.01, p: 0.07, d: 0.5, dt: 0.05 }))));
    const flick = (c, v, t, o, r) => sea(c, v, t, { hz: 3400, wet: 0.22, far: 0.6 }, w => M(          // backward, up to speed in .04 s; then its lights
      N(c, w, t, { k: 'pink', f0: 900 * r, f1: 2400 * r, q: 1.6, a: 0.012, p: 0.6, d: 0.1 }),
      T(c, w, t, { f0: 520 * r, f1: 1250 * r, g: 0.05, a: 0.004, p: 0.24, d: 0.07 }),
      note(c, w, t, 1174.7 * r, 0.075, 0.34, 0.13), note(c, w, t, 1760 * r, 0.055, 0.4, 0.2)));
    def('dive.krill', 'him', 2, 0.95, flick); def('animal.krill', 'him', 2, 0.95, flick);   // the scene plays the first; the second is there so that every animal has its name
    def('dive.mark', 'him', 2, 0.95, (c, v, t, o, r) => sea(c, v, t, { hz: 1200, wet: 0.35 }, w => T(c, w, t, { f0: 440 * r, f1: 436 * r, g: 0.2, a: 0.025, p: 0.4, d: 0.24 })));
    def('dive.tap', 'him', 2, 0.6, (c, v, t, o, r) => {               // twice, from the other side of a thick round window
      const tap = (dt, k) => M(
        T(c, v, t, { f0: 640 * r * k, f1: 560 * r * k, g: 0.03, a: 0.002, p: 0.5 * k, d: 0.09, dt }), T(c, v, t, { f0: 1590 * r * k, a: 0.002, p: 0.1 * k, d: 0.07, dt }),
        T(c, v, t, { f0: 230 * r, f1: 180 * r, g: 0.04, a: 0.003, p: 0.34 * k, d: 0.1, dt }), N(c, v, t, { f0: 1500 * r, q: 1.3, a: 0.001, p: 0.3 * k, d: 0.02, dt }));
      return M(tap(0, 1), tap(0.14, 0.88));
    });

    /* ------------------------------------------------------------ the game */
    def('dive.tick', 'ui', 2, 0.09, (c, v, t, o, r) => { r *= Math.pow(2, clamp(5 - (o.n || 5), 0, 4) * 0.06); return M(T(c, v, t, { f0: 700 * r, f1: 560 * r, g: 0.02, a: 0.002, p: 0.5, d: 0.05 }), N(c, v, t, { f0: 1300 * r, q: 2, a: 0.001, p: 0.2, d: 0.012 })); });   // o.n, the seconds left: each a little higher
    /** which tier of points this is, 0..5 */
    function tier(p) { const G = ((V6.dive || {}).words || {}).game, L = G && G.tiers ? G.tiers.map(a => a[0]) : [0, 12, 28, 48, 68, 86]; let i = 0; while (i < L.length - 1 && p >= L[i + 1]) i++; return Math.round(i * 5 / (L.length - 1)); }
    const RISE = [293.7, 440, 587.3, 740, 880, 1174.7];               // D A D F# A D
    def('dive.type', 'ui', 3, 0.13, (c, v, t, o, r) => {              // a letter goes in: a drop, no two the same
      const k = r * (0.86 + 0.32 * rand());
      return M(T(c, v, t, { f0: 560 * k, f1: 900 * k, g: 0.035, a: 0.003, p: 0.42, d: 0.055 }), N(c, v, t, { f0: 1900 * k, q: 1.2, a: 0.001, p: 0.1, d: 0.01 }));
    });
    def('dive.ask', 'ui', 1, 0.8, (c, v, t, o, r) => sea(c, v, t, { hz: 2200, wet: 0.2, far: 0.6 }, w => M(note(c, w, t, 440 * r, 0.3, 0.24, 0), note(c, w, t, 587.3 * r, 0.3, 0.42, 0.11))));
    def('dive.drop', 'him', 1, 1, (c, v, t, o, r) => sea(c, v, t, { hz: 2100, wet: 0.24, far: 0.6 }, w => M(      // under with a plop, and the line runs out after it
      T(c, w, t, { f0: 300 * r, f1: 150 * r, g: 0.06, a: 0.004, p: 0.5, d: 0.13 }), N(c, w, t, { k: 'pink', f: 'lowpass', f0: 1300 * r, f1: 500 * r, q: 0.7, a: 0.004, p: 0.4, d: 0.09 }),
      Ck(c, w, t, { at: [0.05, 0.1, 0.145, 0.186, 0.224, 0.26, 0.294, 0.327], f0: 1700 * r, q: 2.4, p: i => 0.2 - i * 0.017, d: 0.014 }),
      bubs(c, w, t, { n: 4, dt: 0.06, span: 0.34, lo: 380 * r, hi: 820 * r, p: 0.12, up: 1.6 }))));
    def('dive.step', 'ui', 3, 0.6, (c, v, t, o, r) => {               // as the first notes of dive.right were, one after the other
      const n = clamp(Math.round(o.n || 0), 0, 5);
      return sea(c, v, t, { hz: 2300 + n * 250, wet: 0.2, far: 0.6 }, w => note(c, at(c, w, n ? (n & 1 ? 0.3 : -0.3) : 0), t, RISE[n] * r, 0.42 * Math.pow(0.9, n), 0.3));
    });
    def('dive.skip', 'him', 1, 0.9, (c, v, t, o, r) => sea(c, v, t, { hz: 2400, wet: 0.22, far: 0.7 }, w => M(    // one lets go, wobbles, and is gone
      T(c, w, t, { f0: 210 * r, f1: 330 * r, g: 0.07, a: 0.012, p: 0.42, d: 0.12 }), T(c, w, t, { f0: 330 * r, f1: 620 * r, g: 0.12, a: 0.02, p: 0.22, d: 0.17, dt: 0.13 }), T(c, w, t, { f0: 620 * r, f1: 1050 * r, g: 0.09, a: 0.015, p: 0.1, d: 0.12, dt: 0.33 }))));
    def('dive.right', 'him', 1, 3, (c, v, t, o, r) => {               // the line pulls tight at its tier. The way there has had its own notes (dive.step)
      const n = tier(clamp(o.p === undefined ? 100 : +o.p || 0, 0, 100));
      return sea(c, v, t, { hz: 2400 + n * 300, wet: 0.24 + n * 0.035 }, w => {
        let end = M(T(c, w, t, { f0: 196 * r, f1: 110 * r, g: 0.07, a: 0.003, p: 0.34, d: 0.16 }), N(c, w, t, { f0: 900 * r, q: 1.4, a: 0.001, p: 0.16, d: 0.03 }), note(c, w, t, RISE[n] * r, 0.46 - n * 0.03, 0.9 + n * 0.16));
        if (n) end = M(end, note(c, at(c, w, 0.3), t, RISE[n - 1] * r, 0.17, 0.8 + n * 0.12, 0.02));
        if (n >= 3) for (const [f, p, d] of [[146.8, 0.06, 5], [220, 0.1, -5], [293.7, 0.08, 4]].concat(n >= 4 ? [[370, 0.06, -4]] : [])) end = M(end, Sw(c, w, t, { r, w: 'triangle', det: d, hz: f, lp: [[0, 400], [0.25, 1500], [1.75, 400]], g: [[0, 0], [0.18, p], [0.6, p * 0.7], [1 + n * 0.14, 0]] }));
        if (n >= 5) {
          for (let i = 0; i < 7; i++) end = M(end, note(c, at(c, w, (i % 3) * 0.5 - 0.5), t, [1174.7, 1480, 1760, 2349.3][(i * 3) % 4] * r, 0.05 - i * 0.004, 0.5, 0.16 + i * 0.085));
          end = M(end, Gr(c, w, t, { n: 26, span: 1.1, f0: 2600 * r, q: 1.6, p: 0.1, gd: 0.014, dt: 0.1 }));       // a great many small tails
        }
        return end;
      });
    });
    def('dive.unknown', 'him', 1, 0.95, (c, v, t, o, r) => sea(c, v, t, { hz: 1300, wet: 0.2, far: 0.7 }, w => M(      // two soft knocks, the second a little lower
      note(c, w, t, 262 * r, 0.34, 0.26, 0), note(c, w, t, 220 * r, 0.36, 0.36, 0.15), N(c, w, t, { k: 'pink', f: 'lowpass', f0: 700 * r, q: 0.7, a: 0.004, p: 0.14, d: 0.05, dt: 0.15 }))));
    def('dive.late', 'him', 1, 1.8, (c, v, t, o, r) => sea(c, v, t, { hz: 1500, wet: 0.32 }, w => M(                   // the needle comes to rest, and the last of the air goes up without us
      Sw(c, w, t, { r, w: 'triangle', hz: [[0, 330], [0.14, 330], [0.95, 196]], lp: [[0, 1300], [0.95, 380]], g: [[0, 0], [0.02, 0.34], [0.3, 0.24], [0.95, 0]], am: { hz: [[0, 9], [0.95, 3.5]], d: 0.35 } }),
      bubs(c, w, t, { n: 4, dt: 0.62, span: 0.5, lo: 420 * r, hi: 760 * r, p: 0.14, up: 1.8 }))));
    def('dive.end', 'him', 1, 3.1, (c, v, t, o, r) => sea(c, v, t, { hz: 1900, wet: 0.4 }, w => {                       // the water comes to rest, and the four strings, from the bottom up; not so far down (o.m, meters), only the upper ones; on the floor of it all, some light
      let end = wash(c, w, t, [[0, 620], [1.4, 230]], [[0, 0], [0.15, 0.22], [0.6, 0.1], [1.4, 0]], { r });
      const m = o.m === undefined ? 5000 : +o.m || 0;
      [[130.8, 0.2], [196, 0.2], [293.7, 0.17], [440, 0.12]].slice(m < 200 ? 2 : m < 1000 ? 1 : 0).forEach(([f, p], i) => {
        const a = 0.12 + i * 0.13;
        end = M(end, Sw(c, w, t, { r, w: 'triangle', det: i & 1 ? 5 : -5, hz: f, lp: [[a, 300], [a + 0.5, 1500], [2.5, 420]], g: [[a, 0], [a + 0.3, p], [1.5, p * 0.65], [2.5, 0]], pan: (i & 1 ? 0.3 : -0.3) }));
      });
      if (m > 10900) [1174.7, 1480, 1760, 2349.3].forEach((f, i) => { end = M(end, note(c, at(c, w, i * 0.5 - 0.75), t, f * r, 0.06 - i * 0.008, 0.7, 1.15 + i * 0.11)); });
      return M(end, note(c, w, t, 587.3 * r, 0.11, 1.5, 0.75), note(c, w, t, 880 * r, 0.05, 1.3, 0.95));
    }));

    /* ------------------------------------------------------------ the films */
    def('film.plunge', 'him', 1, 3.1, (c, v, t, o, r) => {
      let end = M(                                                     // up here: the ice gives, and it rushes at us
        N(c, v, t, { f0: 1500 * r, q: 0.8, a: 0.001, p: 0.42, d: 0.07 }), T(c, v, t, { f0: 1250 * r, f1: 240 * r, g: 0.3, a: 0.002, p: 0.12, d: 0.36 }), T(c, v, t, { f0: 170 * r, f1: 90 * r, g: 0.1, a: 0.003, p: 0.4, d: 0.2 }),
        Gr(c, v, t, { n: 16, span: 0.4, f0: 2300 * r, q: 1.3, p: 0.22, gd: 0.02, dt: 0.02 }),
        wash(c, v, t, [[0.05, 420], [0.46, 2300], [0.54, 800]], [[0.05, 0], [0.4, 0.3], [0.46, 0.42], [0.56, 0]], { r }),
        N(c, v, t, { k: 'pink', f: 'lowpass', f0: 5200 * r, f1: 300 * r, q: 0.6, a: 0.02, p: 0.75, d: 0.5, dt: 0.44 }), T(c, v, t, { f0: 185 * r, f1: 82 * r, g: 0.25, a: 0.01, p: 0.42, d: 0.45, dt: 0.46 }),
        Gr(c, v, t, { n: 9, span: 0.16, f0: 2800 * r, q: 1, p: 0.2, gd: 0.016, dt: 0.46 }));
      end = M(end, sea(c, v, t, { hz: 850, wet: 0.35 }, w => M(        // and then it is as if somebody had put a hand over our ears
        wash(c, w, t, [[0.5, 700], [1, 360], [2.5, 220]], [[0.5, 0], [0.6, 1], [0.95, 0.6], [1.5, 0.28], [2.5, 0]], { r, am: { hz: [[0.5, 15], [2.5, 5]], d: 0.45, pan: 0.35 } }),
        bubs(c, w, t, { n: 26, dt: 0.55, span: 1.35, lo: 170 * r, hi: 620 * r, p: 0.3, bias: 1.4 }),
        Sw(c, w, t, { r, w: 'triangle', hz: [[0.5, 165], [2.4, 147]], g: [[0.5, 0], [1.1, 0.16], [1.7, 0.12], [2.45, 0]] }),
        pad(c, w, t, 190 * r, 0.6, 1.55), T(c, w, t, { f0: 330 * r, f1: 392 * r, g: 0.12, a: 0.01, p: 0.09, d: 0.2, dt: 1.57 }))));
      return M(end,                                                    // the glass shuts: close by, and dry
        Sw(c, v, t, { r, k: 'pink', q: 1.4, hz: [[1.72, 420], [1.93, 760]], g: [[1.72, 0], [1.86, 0.11], [1.95, 0]] }),
        T(c, v, t, { f0: 300 * r, f1: 215 * r, g: 0.05, a: 0.003, p: 0.4, d: 0.12, dt: 1.94 }), N(c, v, t, { k: 'pink', f: 'lowpass', f0: 1200 * r, q: 0.7, a: 0.002, p: 0.3, d: 0.08, dt: 1.94 }));
    });
    def('film.surface', 'him', 1, 3.1, (c, v, t, o, r) => {
      const clank = (w, dt, k) => M(pad(c, w, t, 210 * k * r, 0.55, dt), Rg(c, w, t, { f: 392 * k * r, a: 0.004, p: 0.12, d: 0.6, dt, parts: [[1, 1, 1], [2.3, 0.4, 0.5], [3.7, 0.15, 0.3]] }));
      let end = sea(c, v, t, { hz: 1000, wet: 0.3 }, w => M(
        clank(w, 0.01, 1), clank(w, 0.13, 0.89),
        wash(c, w, t, [[0.15, 230], [1.4, 520], [2.25, 1100]], [[0.15, 0], [0.7, 0.2], [1.6, 0.5], [2.15, 0.85], [2.32, 0]], { r, am: { hz: [[0.15, 5], [2.3, 17]], d: 0.45, pan: 0.3 } }),
        Sw(c, w, t, { r, w: 'triangle', hz: [[0.2, 131], [1.2, 196], [2.25, 440]], g: [[0.2, 0], [0.8, 0.14], [2, 0.24], [2.28, 0]] }),
        bubs(c, w, t, { n: 24, dt: 0.2, span: 1.95, lo: 260 * r, hi: 820 * r, p: 0.24, up: 1.8, bias: 0.75 })));
      end = M(end, wash(c, v, t, [[1.4, 500], [2.25, 3000], [2.4, 1500]], [[1.4, 0], [2, 0.09], [2.23, 0.4], [2.4, 0]], { r }),     // the light, and the hole
        N(c, v, t, { k: 'pink', f: 'lowpass', f0: 6500 * r, f1: 900 * r, q: 0.6, a: 0.025, p: 0.6, d: 0.42, dt: 2.23 }), T(c, v, t, { f0: 160 * r, f1: 90 * r, g: 0.15, a: 0.008, p: 0.32, d: 0.25, dt: 2.25 }),
        Gr(c, v, t, { n: 18, span: 0.5, f0: 2700 * r, q: 1.1, p: 0.22, gd: 0.016, dt: 2.28 }));
      for (const [f, p, d] of [[620, 0.1, 2.5], [880, 0.07, 2.62], [740, 0.06, 2.76]]) end = M(end, T(c, v, t, { f0: f * r, f1: f * 1.9 * r, g: 0.05, a: 0.003, p, d: 0.07, dt: d }));                                 // and it drips
      return end;
    });

    /* ------------------------------------------------------------ the animals
       fauna(id, s, far, fn(c, w, t, r)): a sound of about s seconds, that far under water. The times are
       those of the deed on the screen (dive-animals.js .. dive-trench.js), counted from the click */
    function fauna(id, s, far, fn) { def('animal.' + id, 'him', 1, s, (c, v, t, o, r) => sea(c, v, t, far, w => fn(c, w, t, r))); }

    /* sunlight */
    fauna('seal', 4.5, { hz: 2600, wet: 0.5, far: 1.5 }, (c, w, t, r) => {        // its mouth is open from .15 to 2.6 s: the trill, chirp after chirp, lower and slower. And a bit of the ice cannot take it
      const L = []; let d = 0.14;
      for (let i = 0; i < 32; i++) { const u = i / 31, f = 2500 * Math.pow(0.115, u), gap = 0.045 + 0.08 * u * u + 0.01 * rand(); L.push([d, f * (1.28 + 0.1 * u), f * 0.86, gap * 0.92, (0.1 + 0.24 * Math.pow(u, 0.6)) * (i < 3 ? 0.4 + i * 0.2 : 1)]); d += gap; }
      return M(Cs(c, w, t, { r, list: L }), Cs(c, w, t, { r, w: 'triangle', list: L.map(x => [x[0], x[1] * 0.5, x[2] * 0.5, x[3], x[4] * 0.35]) }),
        tk(c, w, t, 1900 * r, 0.3, 2.05), Rg(c, w, t, { f: 830 * r, a: 0.003, p: 0.22, d: 0.3, dt: 2.62, parts: [[1, 1, 1], [2.7, 0.35, 0.4]] }), T(c, w, t, { f0: 262 * r, f1: 196 * r, g: 0.05, a: 0.004, p: 0.2, d: 0.12, dt: 2.62 }));
    });
    fauna('puffer', 3.9, { hz: 1900, wet: 0.24, far: 0.7 }, (c, w, t, r) => {     // a start; three swallows, each in a bigger belly; the spines; a ball that wobbles; and out with it, backward
      let end = M(wash(c, w, t, [[0, 900], [0.16, 400]], [[0, 0], [0.025, 0.5], [0.16, 0]], { r }), T(c, w, t, { f0: 392 * r, f1: 560 * r, g: 0.03, a: 0.004, p: 0.2, d: 0.08 }));
      [0.15, 0.35, 0.55].forEach((d, i) => { end = M(end, gulp(c, w, t, (330 - i * 60) * r, 0.36 + i * 0.05, d), Sw(c, w, t, { r, w: 'triangle', hz: [[d, 165 + i * 32], [d + 0.13, 208 + i * 46]], g: [[d, 0], [d + 0.08, 0.13], [d + 0.17, 0]] })); });
      return M(end, Gr(c, w, t, { n: 14, span: 0.18, f0: 1700 * r, q: 2.4, p: 0.3, gd: 0.014, dt: 0.6 }),
        Sw(c, w, t, { r, w: 'triangle', hz: [[0.7, 247], [2.05, 220]], g: [[0.7, 0], [0.76, 0.24], [1.3, 0.1], [2.05, 0]], am: { hz: 4.1, d: 0.75 } }),
        wash(c, w, t, [[2.15, 1100], [2.9, 380]], [[2.15, 0], [2.2, 0.6], [2.6, 0.4], [2.92, 0]], { r, am: { hz: [[2.15, 27], [2.9, 13]], d: 0.7 } }),
        Sw(c, w, t, { r, w: 'triangle', hz: [[2.15, 294], [2.9, 165]], g: [[2.15, 0], [2.2, 0.2], [2.6, 0.13], [2.9, 0]], am: { hz: [[2.15, 27], [2.9, 13]], d: 0.6 } }), bubs(c, w, t, { n: 7, dt: 2.2, span: 0.65, lo: 420 * r, hi: 800 * r, p: 0.16 }));
    });
    fauna('turtle', 3.95, { hz: 1700, wet: 0.3 }, (c, w, t, r) => M(              // a jelly comes up, pulsing; the beak, at 1.24 s; and what still hangs out goes in after it
      Sw(c, w, t, { r, w: 'triangle', hz: [[0, 392], [0.95, 523.3]], g: [[0, 0], [0.12, 0.2], [0.85, 0.16], [1.1, 0]], am: { hz: 1.75, d: 0.75 } }),
      wash(c, w, t, [[0.86, 330], [1.22, 900]], [[0.86, 0], [1.18, 0.4], [1.24, 0]], { r }),
      T(c, w, t, { f0: 400 * r, f1: 270 * r, g: 0.03, a: 0.002, p: 0.6, d: 0.1, dt: 1.24 }), N(c, w, t, { f0: 1100 * r, q: 1.3, a: 0.0015, p: 0.6, d: 0.04, dt: 1.24 }),
      Sw(c, w, t, { r, k: 'pink', q: 2.4, hz: [[1.38, 330], [2.28, 1000]], g: [[1.38, 0], [1.5, 0.7], [2.15, 0.6], [2.28, 0]], am: { hz: [[1.38, 13], [2.28, 27]], d: 0.55 } }),
      Sw(c, w, t, { r, w: 'triangle', hz: [[1.38, 196], [2.28, 440]], g: [[1.38, 0], [1.6, 0.13], [2.2, 0.16], [2.28, 0]], am: { hz: [[1.38, 13], [2.28, 27]], d: 0.5 } }),
      gulp(c, w, t, 220 * r, 0.42, 2.32), gulp(c, w, t, 165 * r, 0.3, 2.56), bubs(c, w, t, { n: 2, dt: 2.93, span: 0.14, lo: 300 * r, hi: 460 * r, p: 0.24 })));
    fauna('mane', 4.4, { hz: 2300, wet: 0.45 }, (c, w, t, r) => {                 // eight bunches let down, one after the other; two small fish stay in them, one does not; it draws them up
      let end = wash(c, w, t, [[0, 420], [0.6, 900], [2, 420], [3.4, 280]], [[0, 0], [0.5, 0.26], [1.6, 0.12], [2.6, 0.2], [3.5, 0]], { r });
      [880, 784, 659.3, 587.3, 523.3, 440, 392, 293.7].forEach((f, i) => { const d = 0.42 + i * 0.1; end = M(end, Sw(c, w, t, { r, hz: [[d, f * 1.03], [2.4, f * 0.9], [3.5, f * 0.98]], g: [[d, 0], [d + 0.1, 0.12], [d + 0.7, 0.05], [2.5, 0.045], [3.5, 0]], pan: (i % 4) / 2 - 0.75 })); });
      for (const [d, f, x] of [[1.5, 660, -0.3], [1.68, 590, 0.2]]) end = M(end, T(c, at(c, w, x), t, { f0: f * 1.25 * r, f1: f * r, g: 0.03, a: 0.002, p: 0.2, d: 0.13, dt: d }));
      return M(end, N(c, at(c, w, 0.4), t, { k: 'pink', f0: 700 * r, f1: 1900 * r, q: 1.4, a: 0.015, p: 0.4, d: 0.1, dt: 1.78 }));
    });
    fauna('angel', 3.6, { hz: 3000, wet: 0.3, far: 0.8 }, (c, w, t, r) => M(      // a snail with wings comes too near; the head opens, at .98 s, and holds, and pulls. Two notes, as if nothing had happened
      note(c, w, t, 880 * r, 0.2, 0.5, 0.02), note(c, w, t, 1174.7 * r, 0.17, 0.5, 0.2),
      wash(c, w, t, [[0, 600], [0.95, 1000]], [[0, 0], [0.5, 0.2], [0.95, 0]], { r, am: { hz: 8.5, d: 0.9 } }),
      N(c, w, t, { k: 'pink', f0: 500 * r, f1: 1900 * r, q: 1.4, a: 0.03, p: 0.8, d: 0.07, dt: 0.97 }), T(c, w, t, { f0: 210 * r, f1: 640 * r, g: 0.055, a: 0.004, p: 0.34, d: 0.1, dt: 0.98 }),
      wash(c, w, t, [[1.08, 1300], [1.62, 900]], [[1.08, 0], [1.14, 0.4], [1.62, 0]], { r, q: 1.4, am: { hz: 17, d: 0.85 } }),
      Sw(c, w, t, { r, w: 'triangle', hz: [[1.35, 440], [2, 233]], g: [[1.35, 0], [1.5, 0.17], [1.95, 0.13], [2.02, 0]], am: { hz: 9, d: 0.4 } }), gulp(c, w, t, 250 * r, 0.3, 2.02),
      note(c, w, t, 1174.7 * r, 0.17, 0.45, 2.3), note(c, w, t, 880 * r, 0.18, 0.62, 2.46)));
    fauna('narwhal', 3.9, { hz: 3600, wet: 0.55, far: 1.4 }, (c, w, t, r) => {    // it looks, it has found something, it closes in; what it sent comes back; and the nod gets a whistle (they do that too)
      const A = []; let d = 0.05, gap = 0.2; while (d < 1.42) { A.push(d); d += gap; gap = Math.max(0.0095, gap * 0.87); }
      const loud = i => 0.62 * Math.pow(1 - i / (A.length + 10), 0.5) * (i < 7 ? 1 : 0.72), back = A.map(x => x + 0.72);
      return M(Ck(c, w, t, { at: A, f0: 2300 * r, q: 1.1, p: loud, d: 0.03 }), Ck(c, w, t, { at: A, k: 'pink', f0: 720 * r, q: 3.4, p: i => loud(i) * 3, d: 0.06 }),
        Ck(c, w, t, { at: back, k: 'pink', f0: 620 * r, q: 3, p: i => loud(i) * 1.2, d: 0.05 }),
        Sw(c, w, t, { r, hz: [[2.24, 880], [2.42, 1320], [2.62, 1170]], g: [[2.24, 0], [2.32, 0.1], [2.52, 0.085], [2.66, 0]] }));
    });
    fauna('blue', 5.3, { hz: 1500, wet: 0.5, far: 1.5 }, (c, w, t, r) => {       // ten times as fast as it sings it. A throbbing note: it has seen you; the mouth opens, from .4 s, and shuts on all of it, at 1.6 s; the water goes out through its plates; and the long moan, sinking, with a wink
      const sing = (hz, g, am) => [[1, 1, 0], [2, 0.5, 4], [3, 0.42, -4], [5, 0.12, 3]].map(([k, p, d]) => Sw(c, w, t, { r, det: d, hz: hz.map(([x, f]) => [x, f * k]), g: g.map(([x, y]) => [x, y * p]), am })).reduce((a, b) => M(a, b));
      return M(sing([[0, 186], [0.75, 178]], [[0, 0], [0.12, 0.24], [0.5, 0.2], [0.8, 0]], { hz: 13, d: 0.7 }),
        wash(c, w, t, [[0.4, 220], [1.2, 640], [1.7, 280]], [[0.4, 0], [1.1, 0.9], [1.5, 0.5], [1.75, 0]], { r }), pad(c, w, t, 196 * r, 0.4, 1.6),
        wash(c, w, t, [[1.85, 1150], [3.2, 800]], [[1.85, 0], [2, 0.42], [2.9, 0.26], [3.25, 0]], { r, am: { hz: [[1.85, 23], [3.2, 14]], d: 0.5 } }),
        sing([[2.35, 196], [2.6, 190], [3.3, 184], [4, 172]], [[2.35, 0], [2.65, 0.32], [3.5, 0.26], [4.05, 0]]));
    });

    /* twilight */
    fauna('firefly', 4.3, { hz: 3400, wet: 0.4 }, (c, w, t, r) => {               // one arm tip; all of them; in turns, from side to side; and twice more together
      let end = note(c, w, t, 1760 * r, 0.16, 0.3, 0.33);
      const all = (d, len, k) => { for (const [f, p, x] of [[587.3, 0.13, 0], [880, 0.12, -0.5], [1174.7, 0.1, 0.5], [1760, 0.05, 0.2]]) end = M(end, Sw(c, w, t, { r, hz: f, g: [[d, 0], [d + 0.07, p * k], [d + len * 0.4, p * k * 0.5], [d + len, 0]], pan: x })); };
      all(0.56, 0.85, 0.85);
      [1174.7, 1318.5, 1568, 1760, 2093, 1174.7, 1318.5, 1568, 1760, 2349.3].forEach((f, i) => { end = M(end, note(c, at(c, w, (i % 5) * 0.4 - 0.8), t, f * r, 0.13, 0.26, 1.34 + i * 0.1 + 0.015 * rand())); });
      all(2.46, 0.3, 0.8); all(2.72, 0.85, 1);
      return end;
    });
    fauna('hatchet', 4.6, { hz: 2200, wet: 0.35 }, (c, w, t, r) => {              // one light after another slides into the note the water has, and is not there. One cannot find its switch. Then they open their eyes
      let end = wash(c, w, t, [[0.2, 440], [3.3, 440]], [[0.2, 0], [1.2, 0.4], [2.6, 0.32], [3.4, 0]], { r, q: 4 });
      [[587.3, -0.5], [349.2, 0.5], [523.3, 0.1], [329.6, -0.2]].forEach(([f, x], i) => { const d = 0.1 + i * 0.16; end = M(end, Sw(c, w, t, { r, hz: [[d, f], [d + 0.2, f], [d + 0.62, 440], [d + 0.95, 440]], g: [[d, 0], [d + 0.09, 0.17], [d + 0.6, 0.1], [d + 0.95, 0]], pan: [[d, x], [d + 0.6, 0]] })); });
      for (let i = 0; i < 7; i++) end = M(end, tk(c, w, t, (i & 1 ? 700 : 620) * r, 0.24, 0.86 + i * 0.12));
      end = M(end, Sw(c, w, t, { r, hz: [[1.85, 659.3], [1.98, 659.3], [2.2, 440], [2.4, 440]], g: [[1.85, 0], [1.92, 0.24], [2.18, 0.12], [2.4, 0]] }));
      [[587.3, -0.4, 3.36], [440, 0.4, 3.46], [880, 0, 3.58]].forEach(([f, x, d]) => { end = M(end, note(c, at(c, w, x), t, f * r, 0.16, 0.4, d)); });
      return end;
    });
    fauna('strawberry', 3.7, { hz: 2000, wet: 0.3 }, (c, w, t, r) => M(           // the big eye rolls round to you; light runs over it, three times; it blinks; and all its lights
      Sw(c, w, t, { r, w: 'triangle', hz: [[0, 165], [0.3, 175], [0.8, 294]], lp: [[0, 420], [0.8, 1300]], g: [[0, 0], [0.12, 0.34], [0.65, 0.26], [0.84, 0]], am: { hz: [[0, 13], [0.8, 22]], d: 0.5 } }),
      Sw(c, w, t, { r, w: 'triangle', hz: [[0.6, 392], [2.3, 440]], g: [[0.6, 0], [0.95, 0.17], [2, 0.15], [2.35, 0]], am: { hz: 1.27, d: 0.85, pan: 0.5 } }),
      tk(c, w, t, 520 * r, 0.3, 2.24), note(c, w, t, 1174.7 * r, 0.12, 0.3, 2.38), note(c, w, t, 880 * r, 0.12, 0.35, 2.42), note(c, w, t, 1318.5 * r, 0.09, 0.4, 2.47)));
    fauna('barreleye', 3.7, { hz: 2100, wet: 0.28 }, (c, w, t, r) => {            // two tubes turn in a clear head, and follow what falls, from up to straight ahead; snap; and it chews
      let end = M(Sw(c, w, t, { r, hz: [[0.06, 587], [0.3, 587], [1.4, 330]], g: [[0.06, 0], [0.16, 0.26], [1.2, 0.18], [1.5, 0]], am: { hz: [[0.06, 17], [1.4, 7]], d: 0.45 }, pan: -0.3 }),
        Sw(c, w, t, { r, hz: [[0.2, 698], [0.4, 698], [1.46, 392]], g: [[0.2, 0], [0.3, 0.18], [1.3, 0.13], [1.56, 0]], am: { hz: [[0.2, 19], [1.46, 8]], d: 0.45 }, pan: 0.3 }),
        wash(c, w, t, [[1.7, 260], [2.02, 1000]], [[1.7, 0], [1.98, 0.45], [2.05, 0]], { r }), T(c, w, t, { f0: 240 * r, f1: 420 * r, g: 0.04, a: 0.003, p: 0.46, d: 0.1, dt: 2.03 }), N(c, w, t, { f0: 1000 * r, q: 1.3, a: 0.002, p: 0.4, d: 0.03, dt: 2.04 }));
      for (let i = 0; i < 5; i++) end = M(end, tk(c, w, t, (430 + (i & 1) * 70) * r, 0.24 - i * 0.02, 2.24 + i * 0.13));
      return end;
    });
    fauna('comb', 4.1, { hz: 2600, wet: 0.35 }, (c, w, t, r) => {                 // a bright speck comes nearer; gone, at 1.4 s; the light goes out inside. And once more, by accident
      const A = []; for (let i = 0; i < 36; i++) A.push(0.02 + i * 0.09);
      let end = Ck(c, w, t, { at: A, f0: 1900 * r, q: 2, p: i => 0.13 + 0.07 * Math.sin(i * 0.8), d: 0.014 });
      [1760, 1568, 1318.5, 1174.7].forEach((f, i) => { end = M(end, note(c, w, t, f * r, 0.13, 0.4, 0.04 + i * 0.3)); });
      return M(end, gulp(c, w, t, 262 * r, 0.44, 1.4),
        Sw(c, w, t, { r, w: 'triangle', hz: [[1.45, 659.3], [2.4, 494]], lp: [[1.45, 2200], [1.8, 1300], [2.4, 240]], g: [[1.45, 0], [1.58, 0.24], [1.95, 0.15], [2.4, 0]], am: { hz: 3.1, d: 0.35 } }),
        T(c, w, t, { f0: 262 * r, f1: 440 * r, g: 0.05, a: 0.006, p: 0.3, d: 0.08, dt: 2.5 }), note(c, w, t, 1318.5 * r, 0.13, 0.4, 2.53));
    });
    fauna('vampire', 4.1, { hz: 1500, wet: 0.35 }, (c, w, t, r) => {              // the cloak comes up over it, inside out, and shuts at .78 s; its arms' tips glow; it looks, and turns itself back
      let end = M(wash(c, w, t, [[0.02, 280], [0.55, 1150], [0.8, 420]], [[0.02, 0], [0.4, 0.5], [0.68, 0.62], [0.82, 0]], { r, am: { hz: 17, d: 0.35 } }), pad(c, w, t, 185 * r, 0.4, 0.76));
      [1, 1.5, 2].forEach((d, i) => { for (const [f, p] of [[294, 0.17], [440, 0.11], [622, 0.045]]) end = M(end, Sw(c, w, t, { r, hz: f, g: [[d, 0], [d + 0.14, p * (1 - i * 0.15)], [d + 0.5, 0]] })); });
      return M(end, wash(c, w, t, [[2.5, 300], [3, 900], [3.3, 330]], [[2.5, 0], [2.95, 0.4], [3.3, 0]], { r, am: { hz: 15, d: 0.35 } }));
    });

    /* midnight */
    fauna('yeti', 4.2, { hz: 2400, wet: 0.24, far: 0.7 }, (c, w, t, r) => {       // more of it comes up; all of them wave, in time; and a great many very small lunches
      let end = M(bubs(c, w, t, { n: 12, dt: 0.12, span: 1.9, lo: 200 * r, hi: 420 * r, p: 0.13 }), wash(c, w, t, [[0.1, 300], [0.8, 520], [2.2, 300]], [[0.1, 0], [0.5, 0.26], [1.6, 0.22], [2.3, 0]], { r }));
      [0.62, 0.97, 1.32, 1.67].forEach((d, i) => { const q = at(c, w, i & 1 ? 0.4 : -0.4); end = M(end, wash(c, q, t, [[d, 500], [d + 0.17, 1100], [d + 0.33, 560]], [[d, 0], [d + 0.15, 0.55], [d + 0.33, 0]], { r, q: 1.1, am: { hz: 33, d: 0.6 } })); });
      for (let i = 0; i < 9; i++) end = M(end, tk(c, at(c, w, rand() * 1.4 - 0.7), t, (420 + 200 * rand()) * r, 0.17 + 0.08 * rand(), 2.02 + i * 0.145 + 0.05 * rand()));
      return end;
    });
    fauna('crown', 4.1, { hz: 2600, wet: 0.42 }, (c, w, t, r) => {                // the alarm: light round and round the rim, three times, faster; and something heard it: large, and slow
      const F = [587.3, 740, 880, 1174.7, 880, 740]; let end = t;
      for (let i = 0; i < 19; i++) { const a = i / 6 * Math.PI * 2; end = M(end, note(c, at(c, w, Math.sin(a) * 0.8), t, F[i % 6] * r, 0.18 * (i < 3 ? 0.6 + i * 0.2 : 1 - i / 40), 0.24, 0.07 + 2.18 * Math.pow(i / 18.6, 0.8))); }
      return M(end, Sw(c, w, t, { r, w: 'triangle', hz: [[1.4, 156], [2.2, 185], [3.3, 147]], lp: 620, g: [[1.4, 0], [2, 0.1], [2.8, 0.08], [3.3, 0]] }), Sw(c, w, t, { r, w: 'triangle', hz: [[1.4, 233], [2.2, 277], [3.3, 220]], lp: 720, g: [[1.4, 0], [2, 0.08], [2.8, 0.065], [3.3, 0]] }));
    });
    fauna('gulper', 3.9, { hz: 1400, wet: 0.4 }, (c, w, t, r) => M(               // a mouth that goes on opening; nothing in it; it shuts at 1.8 s, and lets the water out again
      wash(c, w, t, [[0.02, 260], [0.36, 420]], [[0.02, 0], [0.25, 0.3], [0.4, 0]], { r }),
      Sw(c, w, t, { r, k: 'pink', q: 2.6, hz: [[0.38, 760], [0.9, 280], [1.7, 250]], g: [[0.38, 0], [0.5, 0.6], [0.86, 1.3], [1.4, 0.55], [1.8, 0]] }),
      Sw(c, w, t, { r, w: 'triangle', hz: [[0.38, 392], [0.9, 196], [1.6, 185], [1.82, 220]], lp: [[0.38, 1000], [0.9, 520]], g: [[0.38, 0], [0.48, 0.12], [0.86, 0.26], [1.5, 0.14], [1.82, 0]], am: { hz: [[0.38, 21], [0.9, 14]], d: 0.3 } }),
      pad(c, w, t, 200 * r, 0.5, 1.8),
      wash(c, w, t, [[2, 300], [2.3, 760], [3, 260]], [[2, 0], [2.25, 0.5], [3, 0]], { r, am: { hz: [[2, 19], [3, 8]], d: 0.6 } }), bubs(c, w, t, { n: 5, dt: 2.2, span: 0.6, lo: 260 * r, hi: 460 * r, p: 0.17 })));
    fauna('beaked', 4.1, { hz: 2600, wet: 0.5, far: 1.4 }, (c, w, t, r) => {      // flippers in, down, and its clicks from further and further below
      const L = [], A = []; for (let i = 0; i < 6; i++) L.push([0.42 + i * 0.4, 620, 2100, 0.04, 0.5 * Math.pow(0.85, i)]);
      for (let i = 0, d = 2.74; i < 20; i++, d += 0.017) A.push(d);
      return M(wash(c, w, t, [[0, 330], [0.45, 900], [2.4, 230]], [[0, 0], [0.4, 0.6], [1, 0.36], [2.6, 0]], { r }), Cs(c, w, t, { r, a: 0.004, list: L }),
        Ck(c, w, t, { at: L.map(x => x[0]), k: 'pink', f0: 640 * r, q: 3, p: i => 1.6 * Math.pow(0.85, i), d: 0.08 }), Ck(c, w, t, { at: A, k: 'pink', f0: 1000 * r, q: 1.4, p: i => 0.55 - i * 0.016, d: 0.014 }));
    });
    fauna('tubeworm', 3.4, { hz: 2000, wet: 0.24, far: 0.7 }, (c, w, t, r) => {   // in, in .05 s, and the neighbors after it; and out again when they dare
      let end = t;
      [[0.03, 0], [0.16, -0.4], [0.23, 0.45], [0.33, -0.7], [0.42, 0.7], [0.55, 0.9]].forEach(([d, x], i) => { const q = at(c, w, x), k = i ? 0.8 - i * 0.07 : 1, f = [262, 294, 247, 330, 277, 311][i] * r; end = M(end, T(c, q, t, { f0: f * 1.8, f1: f, g: 0.05, a: 0.004, p: 0.44 * k, d: 0.17, dt: d }), N(c, q, t, { k: 'pink', f0: 1400 * r, f1: 450 * r, q: 0.9, a: 0.005, p: 0.7 * k, d: 0.1, dt: d })); });
      [1.3, 1.55, 1.72, 1.95, 2.1].forEach((d, i) => { end = M(end, Sw(c, w, t, { r, w: 'triangle', hz: [[d, 220 + i * 30], [d + 0.5, 330 + i * 40]], g: [[d, 0], [d + 0.3, 0.09], [d + 0.55, 0]], pan: [0, -0.4, 0.5, -0.7, 0.8][i] })); });
      return M(end, wash(c, w, t, [[1.15, 330], [2.6, 700]], [[1.15, 0], [2, 0.26], [2.65, 0]], { r }));
    });
    fauna('vent', 4.3, { hz: 1300, wet: 0.35 }, (c, w, t, r) => M(                // round and round goes the smoke; it holds its breath; and blows a ring, at 1.66 s
      Sw(c, w, t, { r, k: 'brown', f: 'lowpass', q: 0.8, hz: [[0, 300], [0.5, 800], [1.4, 380]], g: [[0, 0], [0.3, 1.1], [1, 0.9], [1.5, 0]], am: { hz: [[0, 4], [1.4, 6]], d: 0.6, pan: 0.6 } }),
      wash(c, w, t, [[0, 420], [0.6, 900], [1.4, 420]], [[0, 0], [0.4, 0.4], [1, 0.32], [1.45, 0]], { r, am: { hz: [[0, 4], [1.4, 6]], d: 0.6, pan: 0.6 } }), bubs(c, w, t, { n: 9, dt: 0.1, span: 1.2, lo: 190 * r, hi: 380 * r, p: 0.2 }),
      T(c, w, t, { f0: 262 * r, f1: 165 * r, g: 0.1, a: 0.012, p: 0.5, d: 0.3, dt: 1.66 }), N(c, w, t, { k: 'pink', f: 'lowpass', f0: 900 * r, f1: 400 * r, q: 0.7, a: 0.012, p: 0.5, d: 0.25, dt: 1.66 }),
      wash(c, w, t, [[1.75, 330], [3.4, 760]], [[1.75, 0], [2.1, 0.3], [2.7, 0.2], [3.4, 0]], { r, q: 1.6 }), Sw(c, w, t, { r, w: 'triangle', hz: [[1.7, 220], [3.4, 330]], g: [[1.7, 0], [2, 0.12], [2.7, 0.08], [3.4, 0]], am: { hz: 5, d: 0.3 } })));
    fauna('pearl', 3.8, { hz: 2100, wet: 0.35 }, (c, w, t, r) => {                // sucker by sucker an arm comes up, from .34 s; the eggs, and something in each of them; and it goes back over them
      let end = wash(c, w, t, [[0.25, 300], [0.8, 620]], [[0.25, 0], [0.6, 0.2], [0.95, 0]], { r });
      [0, 0.1, 0.19, 0.28, 0.36].forEach((d, i) => { end = M(end, T(c, w, t, { f0: (300 + i * 40) * r, f1: (520 + i * 70) * r, g: 0.03, a: 0.005, p: 0.3, d: 0.07, dt: 0.36 + d })); });
      [784, 880, 1174.7, 880].forEach((f, i) => { end = M(end, note(c, at(c, w, i * 0.3 - 0.45), t, f * r, 0.16, 0.8, 0.96 + i * 0.13)); });
      for (let i = 0; i < 7; i++) end = M(end, tk(c, at(c, w, rand() - 0.5), t, (760 + 240 * rand()) * r, 0.1, 1.5 + i * 0.12 + 0.05 * rand()));
      return M(end, wash(c, w, t, [[2.3, 620], [2.85, 260]], [[2.3, 0], [2.55, 0.34], [2.9, 0]], { r }), pad(c, w, t, 220 * r, 0.26, 2.78));
    });
    fauna('bones', 4.7, { hz: 1500, wet: 0.5, far: 1.3 }, (c, w, t, r) => {       // the light goes from rib to rib; somebody looks out, and in again; and what once sang in there, very far away
      const rib = (f, p, dt) => Rg(c, w, t, { f: f * r, a: 0.005, p, d: 0.5, dt, parts: [[1, 1, 1], [2.76, 0.25, 0.4], [5.4, 0.05, 0.2]] });
      return M(rib(294, 0.26, 0.38), rib(262, 0.24, 0.72), rib(220, 0.25, 1.06), rib(196, 0.26, 1.4),
        wash(c, w, t, [[1.05, 330], [1.5, 640]], [[1.05, 0], [1.4, 0.3], [1.6, 0]], { r }), wash(c, w, t, [[2.6, 700], [2.95, 300]], [[2.6, 0], [2.72, 0.32], [2.98, 0]], { r }),
        ...[[1, 0.13], [2, 0.075], [3, 0.05]].map(([k, p]) => Sw(c, w, t, { r, hz: [[1.7, 196 * k], [2.2, 220 * k], [3.6, 165 * k]], g: [[1.7, 0], [2.3, p], [3, p * 0.8], [3.65, 0]] })));
    });
    fauna('dumbo', 4, { hz: 1500, wet: 0.35 }, (c, w, t, r) => {                  // two flaps of its ears and it is up there, an umbrella; and then it lets itself down, from side to side
      const flap = (d, k) => wash(c, w, t, [[d, 240], [d + 0.2, 640], [d + 0.46, 260]], [[d, 0], [d + 0.19, 0.44 * k], [d + 0.46, 0]], { r });
      return M(flap(0.3, 1), flap(0.76, 0.9), Sw(c, w, t, { r, w: 'triangle', hz: [[0.3, 220], [0.52, 294], [0.76, 262], [1, 392], [1.3, 392]], lp: 900, g: [[0.3, 0], [0.5, 0.17], [0.74, 0.06], [1, 0.18], [1.4, 0]] }),
        Sw(c, w, t, { r, w: 'triangle', hz: [[1.3, 392], [3.2, 220]], lp: [[1.3, 1100], [3.2, 360]], g: [[1.3, 0], [1.6, 0.2], [2.5, 0.14], [3.2, 0]], am: { hz: 1.4, d: 0.4, pan: 0.5 } }), wash(c, w, t, [[1.3, 520], [3.2, 240]], [[1.3, 0], [1.7, 0.22], [2.6, 0.14], [3.2, 0]], { r }));
    });

    /* the abyss */
    fauna('casper', 3.4, { hz: 1900, wet: 0.35 }, (c, w, t, r) => M(              // it pulls itself together; up, one eye wide; and from .75 s blows water through its funnel at you, the ruder half after the other eye
      wash(c, w, t, [[0.08, 420], [0.42, 260]], [[0.08, 0], [0.34, 0.26], [0.48, 0]], { r }), Sw(c, w, t, { r, w: 'triangle', hz: [[0.1, 262], [0.45, 196], [0.56, 196], [0.74, 440]], g: [[0.1, 0], [0.3, 0.13], [0.56, 0.1], [0.68, 0.24], [0.8, 0]] }),
      ...[[0.76, 1.32, 247, 24, 1], [1.4, 1.98, 208, 19, 1.1]].flatMap(([a, b, f, hz, k]) => [
        Sw(c, w, t, { r, k: 'pink', q: 1.1, hz: [[a, 760], [b, 520]], g: [[a, 0], [a + 0.06, 0.55 * k], [b - 0.1, 0.5 * k], [b, 0]], am: { hz: [[a, hz], [b, hz * 0.75]], d: 0.85 } }),
        Sw(c, w, t, { r, w: 'triangle', hz: [[a, f], [b, f * 0.84]], g: [[a, 0], [a + 0.06, 0.2 * k], [b - 0.1, 0.17 * k], [b, 0]], am: { hz: [[a, hz], [b, hz * 0.75]], d: 0.85 } })]),
      pad(c, w, t, 262 * r, 0.24, 2.36)));
    fauna('tripod', 4.2, { hz: 2000, wet: 0.35 }, (c, w, t, r) => {               // it rocks on its stilts, further each time; they let go like strings, at .98 s; round it comes; and down: one, two, three, and a small bounce
      const string = (f, p, d, dt) => { let e = t; for (let n = 1; n <= 5; n++) e = M(e, T(c, w, t, { f0: f * n * 1.012 * r, f1: f * n * r, g: 0.08, a: 0.004, p: p * Math.sin(n * 0.9) / n, d: d / (1 + 0.5 * (n - 1)), dt })); return e; };
      return M(pad(c, w, t, 247 * r, 0.14, 0.14), pad(c, w, t, 262 * r, 0.18, 0.38), pad(c, w, t, 233 * r, 0.23, 0.66), string(196, 0.4, 0.7, 0.98), string(220, 0.34, 0.7, 1.06), string(294, 0.32, 0.8, 1.15),
        wash(c, w, t, [[1.1, 260], [1.8, 600], [2.7, 260]], [[1.1, 0], [1.7, 0.32], [2.3, 0.26], [2.75, 0]], { r, am: { hz: 3.4, d: 0.5 } }),
        pad(c, w, t, 262 * r, 0.28, 2.86), pad(c, w, t, 294 * r, 0.26, 2.93), pad(c, w, t, 220 * r, 0.32, 3.02), pad(c, w, t, 262 * r, 0.12, 3.24));
    });
    fauna('bigfin', 3.4, { hz: 2300, wet: 0.45, far: 1.2 }, (c, w, t, r) => M(    // a very long thread, touched: the touch runs up it, and at .42 s it pulls all of them up. Then it thinks about it; and at 2.15 s it touches you
      T(c, w, t, { f0: 196 * r, a: 0.006, p: 0.36, d: 0.4 }), T(c, w, t, { f0: 392.5 * r, a: 0.005, p: 0.2, d: 0.34 }), T(c, w, t, { f0: 590 * r, a: 0.004, p: 0.12, d: 0.28 }),
      Cs(c, w, t, { r, a: 0.05, list: [[0.4, 220, 1100, 0.34, 0.26], [0.75, 240, 880, 0.24, 0.13]] }), wash(c, w, t, [[0.36, 330], [0.75, 1500], [1.5, 420]], [[0.36, 0], [0.7, 0.46], [1, 0.26], [1.6, 0]], { r, am: { hz: 6, d: 0.5 } }),
      Sw(c, w, t, { r, hz: [[1.6, 294], [2.12, 587.3]], g: [[1.6, 0], [2, 0.12], [2.14, 0]] }), tk(c, w, t, 620 * r, 0.3, 2.15), note(c, w, t, 587.3 * r, 0.2, 0.6, 2.16)));
    fauna('cucumber', 4.7, { hz: 2700, wet: 0.42 }, (c, w, t, r) => {             // where you touched it, and from there over all of it; at 1.35 s it is gone, upward, and its light still hangs there
      let end = pad(c, w, t, 262 * r, 0.24, 0);
      [440, 587.3, 659.3, 880, 987.8, 1174.7, 1318.5, 1760].forEach((f, i) => { const d = 0.05 + i * 0.12; end = M(end, Sw(c, w, t, { r, hz: f, g: [[d, 0], [d + 0.14, 0.14 - i * 0.012], [1.6, 0.055 - i * 0.004], [3.7, 0]], pan: (i & 1 ? 1 : -1) * i * 0.1, am: { hz: 3 + i * 0.4, d: 0.4 } })); });
      return M(end, wash(c, w, t, [[0.1, 420], [1.2, 520]], [[0.1, 0], [0.7, 0.12], [1.25, 0]], { r }), wash(c, w, t, [[1.3, 420], [1.55, 1300], [2.7, 600]], [[1.3, 0], [1.46, 0.6], [1.9, 0.26], [2.75, 0]], { r }), T(c, w, t, { f0: 262 * r, f1: 523 * r, g: 0.12, a: 0.01, p: 0.24, d: 0.2, dt: 1.34 }));
    });
    const step = (c, w, t, f, p, dt) => M(T(c, w, t, { f0: f, f1: f * 1.55, g: 0.08, a: 0.016, p, d: 0.09, dt }), T(c, w, t, { f0: f * 1.5, f1: f * 0.85, g: 0.06, a: 0.01, p: p * 0.7, d: 0.08, dt: dt + 0.1 }), N(c, w, t, { k: 'pink', f0: 760, q: 1.2, a: 0.014, p: p * 0.8, d: 0.06, dt: dt + 0.09 }));   // a foot, pumped up with water and let go
    fauna('seapig', 3.8, { hz: 1800, wet: 0.24, far: 0.7 }, (c, w, t, r) => {     // the herd turns, one after another; the last one does not; and then does, in a hurry, from 2.15 s
      let end = t; for (let i = 0; i < 9; i++) end = M(end, step(c, at(c, w, i / 4.5 - 0.9), t, (215 + 60 * rand()) * r, 0.34, 0.06 + i * 0.13 + 0.04 * rand()));
      [[0.9, 330, 1.2, 0.2], [0.85, 300, 2.15, 0.3], [0.7, 340, 2.3, 0.32], [0.6, 380, 2.44, 0.32]].forEach(([x, f, d, p]) => { end = M(end, step(c, at(c, w, x), t, f * r, p, d)); });
      return M(end, pad(c, at(c, w, 0.55), t, 262 * r, 0.3, 2.66));
    });

    /* the trench */
    fauna('snailfish', 3.8, { hz: 2000, wet: 0.35 }, (c, w, t, r) => M(           // a snack swims by; it opens its mouth, at 1 s, and what was in front of it is not. Its tail says thank you
      Ck(c, w, t, { at: [0.04, 0.13, 0.22, 0.32, 0.42, 0.52, 0.62, 0.72, 0.82], k: 'pink', f0: 1250 * r, q: 3, p: 1.5, d: 0.06 }),
      wash(c, w, t, [[0.7, 330], [1, 1200], [1.05, 700]], [[0.7, 0], [0.9, 0.24], [1, 0.75], [1.06, 0]], { r, q: 1.2 }), T(c, w, t, { f0: 230 * r, f1: 460 * r, g: 0.05, a: 0.004, p: 0.3, d: 0.14, dt: 1.02 }), gulp(c, w, t, 185 * r, 0.3, 1.3),
      ...[[2, 0.6], [2.3, 0.55], [2.75, 0.62]].map(([d, p]) => wash(c, w, t, [[d - 0.03, 260], [d + 0.1, 640], [d + 0.32, 280]], [[d - 0.03, 0], [d + 0.09, p], [d + 0.32, 0]], { r }))));
    fauna('elpidia', 3.4, { hz: 2300, wet: 0.4 }, (c, w, t, r) => {               // an hour of walking in two seconds: seven of its own lengths, and the snow of an hour
      let end = wash(c, w, t, [[0.1, 420], [1.3, 900], [2.4, 420]], [[0.1, 0], [0.6, 0.2], [2, 0.18], [2.45, 0]], { r });
      [440, 392, 440, 523.3, 587.3, 523.3, 587.3].forEach((f, i) => { const q = at(c, w, i / 3.5 - 0.85), d = 0.36 + i * 0.29; end = M(end, note(c, q, t, f * 1.5 * r, 0.13 + i * 0.008, 0.4, d), step(c, q, t, (220 + (i & 1) * 26) * r, 0.2, d - 0.04)); });
      return end;
    });
    fauna('giant', 4.1, { hz: 2600, wet: 0.3 }, (c, w, t, r) => {                 // plates over plates, it curls; it goes, at .46 s; it is on your window, and knocks, twice; and off again at 2.68 s
      const spring = (d, k) => M(T(c, w, t, { f0: 185 * r, f1: 440 * r, g: 0.07, a: 0.004, p: 0.42 * k, d: 0.13, dt: d }), wash(c, w, t, [[d, 600], [d + 0.12, 1200], [d + 0.55, 380]], [[d, 0], [d + 0.06, 1 * k], [d + 0.3, 0.6 * k], [d + 0.62, 0]], { r, am: { hz: [[d, 19], [d + 0.6, 11]], d: 0.7 } }));
      const knock = (d, k) => M(T(c, w, t, { f0: 600 * r, f1: 520 * r, g: 0.03, a: 0.002, p: 0.3 * k, d: 0.14, dt: d }), T(c, w, t, { f0: 235 * r, f1: 190 * r, g: 0.04, a: 0.003, p: 0.3 * k, d: 0.15, dt: d }), N(c, w, t, { f0: 1500 * r, q: 1.3, a: 0.001, p: 0.26 * k, d: 0.02, dt: d }));
      return M(Gr(c, w, t, { n: 12, span: 0.36, f0: 1500 * r, q: 2.2, p: 0.4, gd: 0.014 }), spring(0.46, 1), knock(1.02, 1), knock(1.78, 0.7), knock(2.11, 0.7), Gr(c, w, t, { n: 6, span: 0.18, f0: 1500 * r, q: 2.2, p: 0.3, gd: 0.014, dt: 2.46 }), spring(2.68, 0.85));
    });
    fauna('lily', 4.1, { hz: 2600, wet: 0.42 }, (c, w, t, r) => {                 // the water you moved goes along the meadow, and they shut, one after another; and open again, when each of them feels like it
      let end = wash(c, w, t, [[0, 500], [0.5, 1200], [1.3, 420]], [[0, 0], [0.4, 0.42], [0.8, 0.3], [1.4, 0]], { r, pan: [[0, -0.7], [1.1, 0.7]], am: { hz: 11, d: 0.4 } });
      for (let i = 0; i < 9; i++) end = M(end, T(c, at(c, w, i / 4.5 - 0.9), t, { f0: (880 - i * 40) * r, f1: (587 - i * 30) * r, g: 0.06, a: 0.004, p: 0.15, d: 0.1, dt: 0.14 + i * 0.085 }));
      [440, 587.3, 392, 659.3, 880, 784, 1174.7].forEach((f, i) => { end = M(end, note(c, at(c, w, ((i * 4) % 7) / 3.3 - 0.9), t, f * r, 0.17 - i * 0.008, 0.6, 1.4 + i * 0.23 + 0.05 * rand())); });
      return end;
    });
    fauna('xeno', 4.3, { hz: 1300, wet: 0.45 }, (c, w, t, r) => {                 // one cell. one note. it takes its time; and from 1.2 s something at the top of it waves
      let end = t; for (const [f, p, x] of [[196, 0.24, -0.6], [196.5, 0.24, 0.6], [392, 0.17, 0.5], [393, 0.1, -0.5], [588, 0.1, 0]]) end = M(end, Sw(c, w, t, { r, hz: f, g: [[0, 0], [1.1, p], [2.6, p * 0.8], [3.5, 0]], pan: x }));
      return M(end, Sw(c, w, t, { r, hz: [[1.05, 740], [1.3, 784], [3, 784]], g: [[1.05, 0], [1.3, 0.19], [2.7, 0.15], [3.05, 0]], am: { hz: 1.5, d: 0.85, pan: 0.5 } }));
    });
    fauna('crumbs', 5, { hz: 2500, wet: 0.3, far: 0.8 }, (c, w, t, r) => {        // a crumb lands, at .62 s; one, three, and then from everywhere; gone, at 2.7 s; and one comes late, looks left, looks right
      const run = (x, n, d0, d1, f, p) => { const A = []; for (let i = 0; i < n; i++) A.push(d0 + (d1 - d0) * (i + 0.6 * rand()) / n); return Ck(c, at(c, w, x), t, { at: A, k: 'pink', f0: f * r, q: 2.6, p: i => p * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, (i + 1) / n))) * (0.7 + 0.3 * rand()), d: 0.05 }); };
      let end = M(wash(c, w, t, [[0, 700], [0.6, 330]], [[0, 0], [0.3, 0.14], [0.62, 0]], { r }), T(c, w, t, { f0: 420 * r, f1: 294 * r, g: 0.04, a: 0.003, p: 0.13, d: 0.16, dt: 0.62 }), pad(c, w, t, 230 * r, 0.075, 0.62),
        run(-0.8, 26, 0.86, 2.62, 1000, 1.5), run(0.8, 26, 1.05, 2.68, 1350, 1.35), run(-0.3, 28, 1.25, 2.7, 800, 1.5), run(0.35, 26, 1.4, 2.7, 1700, 1.25), wash(c, w, t, [[0.9, 500], [2.2, 900], [2.8, 600]], [[0.9, 0], [2, 0.5], [2.62, 0.42], [2.8, 0]], { r, am: { hz: 23, d: 0.6 } }), run(0.5, 12, 2.9, 3.3, 1200, 1.3));
      [3.36, 3.6, 3.84, 4.08].forEach((d, i) => { end = M(end, tk(c, at(c, w, i & 1 ? 0.3 : -0.3), t, (i & 1 ? 700 : 620) * r, 0.24, d)); });
      return end;
    });

    /* ------------------------------------------------------------ the bed */
    const TAPES = new WeakMap();
    /** a loop of secs s at sr Hz, written once per context by fill(d, sr) */
    function tape(c, key, secs, sr, fill) { let m = TAPES.get(c); if (!m) TAPES.set(c, m = {}); if (!m[key]) { const b = c.createBuffer(1, secs * sr, sr); fill(b.getChannelData(0), sr); m[key] = b; } return m[key]; }
    /** a call into a loop, on round its end: f(u) Hz over s s, its partials [[ratio, loud], ...] */
    function callInto(d, sr, at0, s, f, a, parts) {
      const n = Math.floor(s * sr), L = d.length; let ph = 0, i = Math.floor(at0 * sr) % L;
      for (let j = 0; j < n; j++) { const u = j / n, e = Math.sin(Math.PI * u); ph += 2 * Math.PI * f(u) / sr; let y = 0; for (const [k, p] of parts) y += p * Math.sin(ph * k); d[i] += a * e * e * y; if (++i === L) i = 0; }
    }
    let depth = 40; const LIVE = new Set();
    /** what the bed is at m meters */
    const mood = m => { const dark = 1 - Math.exp(-m / 700), top = Math.exp(-m / 90), low = m / 10935; return { hz: 250 + 520 * (1 - dark), wash: 0.62 - 0.22 * dark, glint: top, hum: 0.12 + 0.17 * dark + 0.05 * low, body: 0.46 - 0.04 * dark, call: 0.45 + 0.6 * Math.min(1, m / 250) - 0.3 * low }; };
    bed('amb.water', (c, out, L) => {
      const k = mood(depth);
      const body = amp(c, k.body), hp = bq(c, 'highpass', 85, 0.5); body.connect(hp); hp.connect(out);
      band(c, hiss(c, 'brown', L), 'lowpass', 320, 0.5, 0.8, body, -0.7); band(c, hiss(c, 'brown', L), 'lowpass', 320, 0.5, 0.8, body, 0.7); lfo(c, 0.047, 0.12, body.gain, L);
      const n = hiss(c, 'pink', L), a = band(c, n, 'bandpass', k.hz, 0.8, k.wash, out, -0.6), b = band(c, hiss(c, 'pink', L), 'bandpass', k.hz * 0.8, 0.8, k.wash, out, 0.6);   // it moves, from side to side, and is never still
      const o = lfo(c, 0.083, 0.2, a.g.gain, L); drive(c, o, -0.2, b.g.gain); drive(c, lfo(c, 0.031, 0.12, a.g.gain, L), 0.12, b.g.gain); lfo(c, 0.061, 70, a.f.frequency, L); lfo(c, 0.053, 60, b.f.frequency, L);
      const hum = amp(c, k.hum); hum.connect(out);                          // the weight of it
      const hl = at(c, { out: hum }, -0.65).out, hr = at(c, { out: hum }, 0.65).out;     // a little apart in the two ears, so it turns, slowly
      [[98, 0.3, hl], [98.13, 0.3, hr], [147.1, 0.26, hr], [147.02, 0.2, hl], [196.3, 0.24, hl], [196.17, 0.2, hr], [294.4, 0.12, hr], [294.2, 0.1, hl]].forEach(([f, p, to]) => { const s = osc(c, 'sine', f), g = amp(c, p); s.connect(g); g.connect(to); L.push(s); });
      const glint = amp(c, k.glint); glint.connect(out);
      const g1 = loopSrc(c, tape(c, 'glints', 21, 12000, (d, sr) => {       // under the ice: air that finds its way along it, and the ice itself
        for (let x = 0.3; x < 20.5; x += 0.7 + rand() * 1.9) { const m = 1 + Math.floor(rand() * 4), f = 420 + rand() * 520; for (let i = 0; i < m; i++) callInto(d, sr, x + i * (0.07 + 0.05 * rand()), 0.09, u => f * (1 + 0.12 * i) * (1 + 0.5 * u), 0.08 + 0.11 * rand(), [[1, 1]]); }
        for (const x of [4.4, 11.9, 17.3]) for (const [e, q] of [[0, 1], [0.31, 0.4], [0.7, 0.18]]) callInto(d, sr, x + e, 0.5, u => 260 + 1300 * Math.exp(-9 * u), 0.13 * q, [[1, 1]]);
      })); g1.connect(glint); L.push(g1);
      const call = amp(c, k.call); call.connect(out);
      const s = loopSrc(c, tape(c, 'far', 43, 8000, (d, sr) => {            // four voices in 43 s, each with its two echoes
        for (const [x, len, f0, f1, p] of [[3, 2.6, 186, 158, 1], [13.5, 1.5, 520, 262, 0.55], [22, 3.1, 165, 196, 0.9], [34.5, 2, 392, 233, 0.6]]) for (const [e, q] of [[0, 1], [0.9, 0.42], [2.1, 0.2]]) callInto(d, sr, x + e, len, u => f0 * Math.pow(f1 / f0, u * u * (3 - 2 * u)), 0.2 * p * q, [[1, 1], [2, 0.4], [3, 0.2]]);
      })); s.connect(call); L.push(s);
      const go = m => { const q = mood(m), t = c.currentTime, to = (p, x) => p.setTargetAtTime(x, t, 0.7); to(a.f.frequency, q.hz); to(b.f.frequency, q.hz * 0.8); to(a.g.gain, q.wash); to(b.g.gain, q.wash); to(body.gain, q.body); to(hum.gain, q.hum); to(glint.gain, q.glint); to(call.gain, q.call); };
      LIVE.add(go); n.addEventListener('ended', () => LIVE.delete(go));
    });
    let told = depth, when = 0;
    S.water = m => {
      m = clamp(+m || 0, 0, 10935); depth = m;
      const now = performance.now(); if (now - when < 160 || Math.abs(m - told) < 2 + told * 0.02) return;
      when = now; told = m; for (const go of LIVE) go(m);
    };

    CATALOGUE.push(
      ['under the ice', ['amb.water', 'dive.sink', 'dive.rise', 'dive.creak', 'dive.land', 'dive.krill', 'animal.krill', 'dive.mark', 'dive.tap', 'film.plunge', 'film.surface']],
      ['the seven prompts', ['dive.type', 'dive.ask', 'dive.unknown', 'dive.tick', 'dive.skip', 'dive.late', 'dive.drop', 'dive.step', 'dive.right', 'dive.end']],
      ['the animals, 0 to 1,000 m', ['seal', 'puffer', 'turtle', 'mane', 'angel', 'narwhal', 'blue', 'firefly', 'hatchet', 'strawberry', 'barreleye', 'comb', 'vampire'].map(n => 'animal.' + n)],
      ['the animals, below 1,000 m', ['yeti', 'crown', 'gulper', 'beaked', 'tubeworm', 'vent', 'pearl', 'bones', 'dumbo', 'casper', 'tripod', 'bigfin', 'cucumber', 'seapig', 'snailfish', 'elpidia', 'giant', 'lily', 'xeno', 'crumbs'].map(n => 'animal.' + n)]);
  });
})();
