'use strict';
/* v6 · sound-micro.js: the sounds of the microscope's journey (round eight).
   All synthesized, with the blocks of sound.js through V6.sound.extend(kit);
   it comes with the journey's files (V6.load('micro')) and dev/sound.html.

   ONE KEY. Everything here is tuned to five notes, D F G A C, so that whatever
   overlaps agrees: a sound with the next one, both with the bed (an open fifth
   on D and A). note(i) counts up them from D2: 5 is D3, 10 D4, 15 D5.
   THE DEEPER, THE LOWER. ROOMS gives each place the note its sounds stand on and
   how bright its water is: the slide is high and quick, the atom low and slow.
   WATER. Nothing plays straight out: each sound goes through its place's water
   (wet: a lowpass, a highpass against rumble, two dull echoes 43 and 71 ms away,
   one to each side), which is what makes them one place, small and close.

   play(name, o): o as in sound.js (gain, pan, x, rate, delay), and for what goes in
   steps { step: i }, 0 for the first of its `steps` in V6.micro.words:
     division.cell 7   nucleus.polymerase 6   dna.helicase 5   ribosome.ribosome 5
     mito.chain 3      membrane.pump 3        membrane.catch 3
     lysosome.worn 4   skeleton.kinesin 3
   and one whose steps are what a click finds there:
     atom.nucleus 2    0 down to it, 1 a knock on it when one is there already
   Without a step it plays the first. Each step is also a name of its own
   ('division.cell.0' ...), so that dev/sound.html and the levels tool reach it.

   THE NAMES
     amb.micro      (bed) a low fifth that beats slowly, water moving round it, and now
                    and then one very small bubble or tick (a loop of 37 s)
     micro.pick     (ui) a way to another place is clicked: two small notes
   films, as long as they are in s, with what they are timed to
     micro.scope    2    the ring clicks round, two blurred notes slide together; sharp at 1.42
     micro.in       1.8  the skin gives until it lets him through at .8; then it is dark and close
     micro.out      1.4  the way back: up, through at .62, and lighter
     micro.follow   2    along something, from the left to the right, two notes at the end (1.46)
     micro.deep     3    down by one note after another, each darker; nothing is left at 2.8
     micro.home     4.2  an open chord on F fills until 1.8, and the pond's wind takes it over from 2; his drop lands at 3.48
     micro.bang     7.4  the hydrogen that should not have been split, timed to BEAT in micro-bang.js; the only loud
                         thing here: through a soft wall like night.bang, and under -10 dBFS like it
     micro.bang.short 1.5  for somebody who would not wait     micro.bang.still 4.2  for motion off: its three pictures
   places: '<place>.<spot>' for every spot that is not a way out, and '<place>.me'.
   They are timed to what the places' files draw: when something there lands, closes or
   lets go, so does its sound. Change a duration there, and the one here.

   A film's sound ends with the film (a click skips both), as sound.js does for
   its own films: the listener at the end. The levels (LEVEL, in dB, as in sound.js)
   are set so that tools/v6-sound-levels.mjs finds every sound at an RMS of -42 to -38
   and its peak under -20.5: the quiet half of the world's sounds; what is long is a
   little lower than what is short. The bed is 2.5 dB under the bed of space. */
(function () {
  const V6 = window.V6 = window.V6 || {}, S = V6.sound;
  if (!S || !S.extend) return;
  S.extend(kit => {
    const { def, bed, T, N, Gr, Sw, Rg, osc, amp, bq, hz, dB, clamp, rand, lfo, loopSrc, band, hiss, LEVEL, NORM, CATALOGUE, GAP, PLACE } = kit;

    /* ---------------------------------------------------------- the levels */
    Object.assign(LEVEL, {
      'amb.micro': -32.6, 'micro.pick': -22.5, 'micro.scope': -31.1, 'micro.in': -29.7, 'micro.out': -29.4, 'micro.follow': -22.0, 'micro.deep': -29.2, 'micro.home': -16.7,
      'slide.hunter': -20.7, 'slide.me': -26.8,
      'division.me': -27.5, 'division.cell.0': -18.1, 'division.cell.1': -21.0, 'division.cell.2': -25.8, 'division.cell.3': -24.8, 'division.cell.4': -17.6,
      'division.cell.5': -25.9, 'division.cell.6': -20.1,
      'cell.me': -29.2, 'cell.nucleolus': -14.1, 'cell.smooth': -24.2, 'cell.ribosome': -20.0, 'cell.vesicle': -18.0, 'cell.peroxisome': -21.6, 'cell.actin': -23.5,
      'cell.filament': -27.0, 'cell.cytosol': -16.8,
      'nucleus.me': -25.5, 'nucleus.polymerase.0': -25.7, 'nucleus.polymerase.1': -19.7, 'nucleus.polymerase.2': -21.8, 'nucleus.polymerase.3': -23.7,
      'nucleus.polymerase.4': -18.8, 'nucleus.polymerase.5': -22.7, 'nucleus.nucleolus': -16.6, 'nucleus.pore': -20.7,
      'dna.me': -20.5, 'dna.at': -20.6, 'dna.gc': -20.3, 'dna.helicase.0': -19.7, 'dna.helicase.1': -24.0, 'dna.helicase.2': -22.0, 'dna.helicase.3': -16.9,
      'dna.helicase.4': -20.7,
      'ribosome.me': -26.5, 'ribosome.ribosome.0': -21.5, 'ribosome.ribosome.1': -18.9, 'ribosome.ribosome.2': -20.6, 'ribosome.ribosome.3': -19.2,
      'ribosome.ribosome.4': -18.2, 'ribosome.mrna': -18.0, 'ribosome.trna': -19.3, 'ribosome.chain': -19.4,
      'golgi.me': -24.9, 'golgi.arrive': -22.0, 'golgi.stack': -19.9, 'golgi.ship': -20.2, 'golgi.acid': -18.6,
      'mito.me': -23.1, 'mito.chain.0': -19.4, 'mito.chain.1': -18.9, 'mito.chain.2': -21.0, 'mito.protons': -21.8, 'mito.synthase': -22.1, 'mito.oxygen': -18.9,
      'mito.dna': -20.4,
      'membrane.me': -23.7, 'membrane.pump.0': -20.0, 'membrane.pump.1': -20.1, 'membrane.pump.2': -22.3, 'membrane.channel': -25.7, 'membrane.lipid': -19.9,
      'membrane.catch.0': -16.2, 'membrane.catch.1': -26.2, 'membrane.catch.2': -21.8,
      'lysosome.me': -26.5, 'lysosome.worn.0': -22.9, 'lysosome.worn.1': -22.1, 'lysosome.worn.2': -22.6, 'lysosome.worn.3': -17.5, 'lysosome.enzyme': -16.9,
      'lysosome.pump': -21.8, 'lysosome.out': -17.4,
      'skeleton.me': -20.3, 'skeleton.kinesin.0': -19.8, 'skeleton.kinesin.1': -18.7, 'skeleton.kinesin.2': -26.2, 'skeleton.dynein': -16.8, 'skeleton.cargo': -23.8,
      'skeleton.track': -19.1, 'skeleton.tip': -22.0,
      'water.me': -18.6, 'water.oxygen': -21.8, 'water.bond': -20.8, 'proton.me': -15.8, 'proton.proton': -26.6, 'proton.button': -26.4, 'micro.bang': -19.2, 'micro.bang.short': -15.8, 'micro.bang.still': -18.4,
      'atom.me': -26.9, 'atom.electrons': -20.9, 'atom.nucleus.0': -20.8, 'atom.nucleus.1': -18.7
    });
    NORM['amb.micro'] = 1.22;

    /* ----------------------------------------------------------- the notes */
    const FIVE = [38, 41, 43, 45, 48];                                        // D2 F2 G2 A2 C3
    const note = i => hz(FIVE[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5));
    /* [the note a place stands on, how high its water lets through (Hz)] */
    const ROOMS = {
      slide: [13, 2700], division: [11, 2100], cell: [11, 2200], ribosome: [10, 2100], golgi: [10, 1900], skeleton: [10, 1900], membrane: [9, 1800],
      mito: [9, 1800], nucleus: [9, 1700], lysosome: [8, 1600], dna: [8, 1700], atom: [4, 1100], water: [7, 1700], proton: [4, 1500]
    };

    /* ----------------------------------------------------------- the water */
    /** a sound under water: fn(v) plays into it; returns when its last echo is over */
    function wet(c, v, t, top, fn) {
      const inp = amp(c, 1), hp = bq(c, 'highpass', 75, -3), lp = bq(c, 'lowpass', top, -3);
      inp.channelCount = 2; inp.channelCountMode = 'explicit';                // always two channels: a filter whose input goes from one to two, as something panned begins or ends, starts again from nothing, and that clicks
      inp.connect(hp); hp.connect(lp); lp.connect(v.out);
      for (const [s, g, side] of [[0.043, 0.17, -0.7], [0.071, 0.13, 0.7]]) {
        const d = c.createDelay(0.2), f = bq(c, 'lowpass', top * 0.45, -3), a = amp(c, g);
        d.delayTime.value = s; lp.connect(d); d.connect(f); f.connect(a);
        if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = side; a.connect(p); p.connect(v.out); } else a.connect(v.out);
      }
      const end = fn({ out: inp, src: v.src }) + 0.16, hold = osc(c, 'sine', 100), z = amp(c, 0);   // a silent source keeps the voice until the echoes are gone
      hold.connect(z); z.connect(v.out); v.src(hold, t, end);
      return end;
    }

    /* ---------------------------------------------------------- the pencil
       What the recipes draw with. dt is when, s into the sound; i a note, counted
       from the place's own; p how loud beside the others in the same sound. */
    const WET = [[1, 1, 1], [1.0035, 0.45, 0.9], [2.76, 0.09, 0.4], [5.1, 0.02, 0.18]];   // a glass, dulled; its two lowest beat slowly
    /** a line up and down, rounded at both ends */
    const hill = (dt, a, h, d, p) => [[0, 0], [0.25, 0.12], [0.5, 0.5], [0.75, 0.88], [1, 1]].map(([x, y]) => [dt + a * x, p * y])
      .concat([[0, 1], [0.25, 0.7], [0.5, 0.36], [0.75, 0.1], [1, 0]].slice(h > 0 ? 0 : 1).map(([x, y]) => [dt + a + h + d * x, p * y]));
    /** when something that eases in and out (ease.inOutSine) has come q of its way: both from 0 to 1 */
    const eased = q => Math.acos(1 - 2 * q) / Math.PI;
    /** how much a note needs the one above it to be heard on a small speaker: 0 from 300 Hz up, 1 at 100 */
    const low = h => clamp((300 - h) / 200, 0, 1);
    function pencil(c, v, t, root, r) {
      let end = t;
      const up = e => { if (e > end) end = e; }, f = i => note(root + i) * r;
      const x = {
        n: i => note(root + i), end: () => end,                               // n: for a line drawn by hand (wash), which r moves by itself
        /** a drop: a small bubble closing, its note bent up into place */
        drop(dt, i, p, d, from) { const h = f(i), g = 0.03 + 6 / h; d = d || 0.26; from = from || 0.8; up(T(c, v, t, { f0: h * from, f1: h, g, a: 0.006, p, d, dt })); up(T(c, v, t, { f0: h * 2.01 * from, f1: h * 2.01, g, a: 0.005, p: p * (0.1 + 0.25 * low(h)), d: d * 0.5, dt })); },
        /** a bead: something small and round lands: an amino acid, a letter, a foot */
        bead(dt, i, p, d) { const h = f(i); d = d || 0.2; up(T(c, v, t, { f0: h, a: 0.004, p, d, dt })); up(T(c, v, t, { f0: h * 3.01, a: 0.002, p: p * 0.09, d: d * 0.25, dt })); up(N(c, v, t, { k: 'pink', f: 'lowpass', f0: 900, q: -3, a: 0.002, p: p * 0.25, d: 0.018, dt })); },
        glass(dt, i, p, d, a) { up(Rg(c, v, t, { f: f(i), p, d: d || 1.1, a: a || 0.014, dt, parts: WET })); },
        /** a tone that swells: a, h, d s up, held, down; o: { to: the note it goes to, at: [from, until] s, w, lp, det, am } */
        tone(dt, i, p, a, h, d, o) {
          o = o || {}; const n = a + h + d, at = o.at || [0, n], q = low(Math.min(f(i), f(o.to === undefined ? i : o.to))), back = o.to === undefined && n > 0.9 ? 0.34 - 0.12 * q : 0.62;   // one that is only held stays behind what moves
          for (const [m, k] of o.w || !q ? [[1, 1]] : [[1, 1], [2.004, 0.34 * q], [3.01, 0.1 * q]]) up(Sw(c, v, t, { w: o.w, det: o.det, lp: Array.isArray(o.lp) ? o.lp.map(q => [q[0] + dt, q[1]]) : o.lp, am: o.am, g: hill(dt, a, h, d, p * k * back),
            hz: o.to === undefined ? f(i) * m : [[dt, f(i) * m], [dt + at[0] + 0.001, f(i) * m], [dt + (at[0] + at[1]) / 2, Math.sqrt(f(i) * f(o.to)) * m], [dt + at[1], f(o.to) * m]] }));
        },
        /** water that moves: noise along a line of [s, Hz] and a line of [s, gain] */
        wash(h, g, o) { up(Sw(c, v, t, Object.assign({ r, k: 'pink', q: 0.8, hz: h, g }, o))); },
        ticks(dt, n, span, p, h, gd) { up(Gr(c, v, t, { n, span, f0: h || 1500, q: 3, p, gd: gd || 0.008, dt })); },
        /** bubbles: n of them in span s, on the notes lo to hi, the small ones short; rise: they climb */
        bub(dt, n, span, lo, hi, p, rise) { for (let k = 0; k < n; k++) { const u = (k + rand() * 0.9) / n, i = Math.round(rise ? lo + (hi - lo) * clamp(u + (rand() - 0.5) * 0.35, 0, 1) : lo + (hi - lo) * rand()), h = f(i); up(T(c, v, t, { f0: h * 0.86, f1: h * 1.01, g: 0.024, a: 0.004, p: p * (0.35 + 0.65 * rand()), d: 0.06 + 22 / h, dt: dt + u * span })); } },
        /** something soft and heavy: h in Hz, it gives as it lands */
        thud(dt, h, p, d) { h *= r; d = d || 0.18; up(T(c, v, t, { f0: h, f1: h * 0.74, g: d * 0.5, a: 0.007, p, d, dt })); up(T(c, v, t, { f0: h * 2.1, f1: h * 1.5, g: d * 0.4, a: 0.006, p: p * 0.3, d: d * 0.6, dt })); up(N(c, v, t, { k: 'pink', f: 'lowpass', f0: h * 3.2, q: -3, a: 0.006, p: p * 0.7, d: d * 0.5, dt })); },
        /** jelly: a note that wobbles n times a second, by depth, and comes to rest */
        wob(dt, i, p, s, n, depth, w) { const h = f(i), a = []; for (let k = 0, m = Math.ceil(s * n * 8); k <= m; k++) { const u = k / m; a.push([dt + s * u, h * (1 + depth * Math.pow(1 - u, 1.6) * Math.sin(u * s * n * 6.2832 * (1 - 0.18 * u)))]); } for (const [m, q] of w ? [[1, 1]] : [[1, 1], [2.004, 0.08 + 0.26 * low(h)]]) up(Sw(c, v, t, { w, hz: a.map(e => [e[0], e[1] * m]), g: [[dt, 0], [dt + 0.018, p * q], [dt + s * 0.3, p * q * 0.55], [dt + s * 0.65, p * q * 0.17], [dt + s, 0]] })); },
        /** the same pencil, off to one side: pan -1 .. 1, or a line of [s, pan] */
        at(pan, fn) {
          if (!c.createStereoPanner) { fn(x); return; }
          const p = c.createStereoPanner(); p.connect(v.out);
          if (Array.isArray(pan)) { p.pan.setValueAtTime(pan[0][1], t + pan[0][0]); for (const q of pan.slice(1)) p.pan.linearRampToValueAtTime(q[1], t + q[0]); } else p.pan.value = pan;
          const y = pencil(c, { out: p, src: v.src }, t, root, r); fn(y); up(y.end());
        }
      };
      return x;
    }

    /* ------------------------------------------------------ making the names */
    /** loose: a hair sharp or flat, never twice the same; and him (2): now and then a note up or down */
    const recipe = (root, top, fn, loose) => (c, v, t, o, r) => wet(c, v, t, top, w => { const x = pencil(c, w, t, root + (loose === 2 ? [0, 0, 1, -1][Math.floor(rand() * 4)] : 0), loose ? r * (1 + 0.012 * (rand() - 0.5)) : r); fn(x); return x.end(); });
    /** where the picture takes a moment to begin, a fingertip on the water answers the click first */
    const touch = fn => x => { x.drop(0, 5, 0.12, 0.14); x.ticks(0, 1, 0.001, 0.22, 1250, 0.01); fn(x); };
    const LATE = new Set(('division.cell.4 division.cell.5 nucleus.polymerase.0 nucleus.polymerase.2 nucleus.polymerase.3 nucleus.polymerase.4 nucleus.pore dna.at dna.gc dna.helicase.0 dna.helicase.1 dna.helicase.3 '
      + 'ribosome.ribosome.0 ribosome.ribosome.3 ribosome.ribosome.4 ribosome.mrna ribosome.trna golgi.ship mito.protons mito.synthase membrane.me membrane.pump.0 membrane.pump.1 '
      + 'lysosome.worn.0 lysosome.worn.1 lysosome.worn.3 lysosome.pump lysosome.out skeleton.kinesin.0 skeleton.track skeleton.tip atom.nucleus.0').split(' ')), first = (n, fn) => (LATE.has(n) ? touch(fn) : fn);
    let group = null, room = null, here = '';
    function place(id, title) { here = id; room = ROOMS[id]; PLACE[id] = id; CATALOGUE.push(['the microscope: ' + title, group = []]); }
    function spot(key, secs, fn) { const n = here + '.' + key; group.push(n); def(n, 'him', 2, secs + 0.2, recipe(room[0], room[1], first(n, fn), key === 'me' ? 2 : 1)); if (key === 'me') GAP[n] = 0.1; }
    /** a process: all = [[seconds, recipe], ...], one for each of its steps */
    function steps(key, all) {
      const n = here + '.' + key, fns = all.map((a, i) => recipe(room[0], room[1], first(n + '.' + i, a[1]), 1));
      all.forEach((a, i) => { group.push(n + '.' + i); def(n + '.' + i, 'him', 2, a[0] + 0.2, fns[i]); });
      LEVEL[n] = LEVEL[n + '.0'];
      def(n, 'him', 2, Math.max.apply(null, all.map(a => a[0])) + 0.2, (c, v, t, o, r) => {
        const i = clamp(Math.floor(+o.step || 0), 0, all.length - 1), a = amp(c, dB((LEVEL[n + '.' + i] || 0) - (LEVEL[n] || 0)));
        a.connect(v.out);
        return fns[i](c, { out: a, src: v.src }, t, o, r);
      });
    }
    function film(name, secs, root, top, fn) { group.push('micro.' + name); def('micro.' + name, 'him', 1, secs, recipe(root, top, fn)); }

    /* ================================================================ films */
    CATALOGUE.push(['the microscope', group = ['amb.micro', 'micro.pick']]);
    def('micro.pick', 'ui', 2, 0.62, recipe(15, 3000, x => { x.drop(0, -2, 0.4, 0.34); x.glass(0.035, 0, 0.17, 0.42, 0.01); }));
    GAP['micro.pick'] = 0.08;

    /* the ring clicks round, slower as it gets there; two notes, each doubled by its own blur, slide past sharp and back */
    film('scope', 2, 10, 2800, x => {
      [0, 0.08, 0.17, 0.27, 0.38, 0.51, 0.66, 0.92, 1.05, 1.24].forEach((dt, k) => { x.ticks(dt, 1, 0.001, 0.95 - 0.04 * k, 1250, 0.012); x.thud(dt, 210, 0.07, 0.05); });
      const blur = [[0, 0.024], [0.3, 0.019], [0.62, 0.007], [0.84, -0.006], [1.02, -0.0045], [1.3, 0.0006], [1.42, 0], [2, 0]];
      [[3, 0.2], [5, 0.15], [8, 0.07]].forEach(([i, p]) => { for (const s of [1, -1]) x.wash(blur.map(([a, e]) => [a, x.n(i) * (1 + s * e)]), [[0, 0], [0.25, p * 0.45], [0.7, p * 0.8], [0.95, p * 0.6], [1.42, p], [1.6, p * 0.62], [1.95, 0]], { k: '', lp: [[0, 420], [0.8, 1500], [0.98, 900], [1.42, 2800]] }); });
      x.glass(1.42, 5, 0.26, 0.6); x.glass(1.45, 10, 0.1, 0.5); x.drop(1.56, 8, 0.12, 0.24);
    });
    /* the skin stretches (the note is pulled up), gives at .8, and what is on the other side is dark, close and full */
    film('in', 1.8, 5, 2400, x => {
      x.wash([[0, 380], [0.72, 1500], [0.86, 420], [1.8, 230]], [[0, 0], [0.12, 0.14], [0.7, 0.5], [0.84, 0.42], [1.1, 0.14], [1.64, 0]], { q: 0.6 });
      x.wash([[0, 147], [0.35, 165], [0.76, 277], [0.86, 150], [1, 147], [1.6, 147]], [[0, 0], [0.2, 0.2], [0.74, 0.42], [0.86, 0.4], [1.1, 0.22], [1.62, 0]], { k: '' });
      x.wash([[0, 220], [0.35, 236], [0.76, 370], [0.86, 226], [1, 220], [1.6, 220]], [[0, 0], [0.3, 0.08], [0.74, 0.2], [0.86, 0.18], [1.1, 0.12], [1.62, 0]], { k: '' });
      x.thud(0.79, 132, 0.6, 0.3); x.drop(0.8, 5, 0.3, 0.3, 0.6);
      x.bub(0.92, 11, 0.55, 5, 13, 0.16, true);
    });
    /* the same skin from the inside: up through it, and the note lands a fifth higher in clearer water */
    film('out', 1.4, 5, 2700, x => {
      x.wash([[0, 220], [0.56, 900], [0.7, 1900], [1.24, 700]], [[0, 0], [0.12, 0.16], [0.54, 0.44], [0.7, 0.36], [1.24, 0]], { q: 0.6 });
      x.wash([[0, 110], [0.2, 118], [0.58, 262], [0.68, 220], [1.2, 220]], [[0, 0], [0.14, 0.3], [0.56, 0.42], [0.7, 0.26], [1.22, 0]], { k: '' });
      x.bub(0.08, 8, 0.46, 3, 12, 0.13, true);
      x.thud(0.6, 170, 0.34, 0.2); x.drop(0.62, 8, 0.32, 0.3, 0.66); x.glass(0.72, 10, 0.16, 0.5); x.glass(0.78, 13, 0.07, 0.42);
    });
    /* along with it, from one side to the other: a line that goes on over small quick feet */
    film('follow', 2, 10, 2200, x => x.at([[0, -0.55], [1.9, 0.55]], y => {
      y.wash([[0, 420], [0.9, 1000], [1.84, 460]], [[0, 0], [0.35, 0.16], [1, 0.24], [1.8, 0]], { q: 0.7 });
      y.tone(0, 0, 0.26, 0.3, 0.9, 0.6, { to: 2, at: [0.45, 1.1] }); y.tone(0.05, -2, 0.16, 0.35, 0.8, 0.55, { to: -2 });
      for (let k = 0; k < 11; k++) y.bead(0.05 + k * 0.126, [0, 2, 1, 3, 2, 4, 1, 3, 2, 5, 4][k], 0.15 + 0.01 * k, 0.12);
      y.drop(1.46, 3, 0.26, 0.34); y.glass(1.5, 5, 0.12, 0.38);
    }));
    /* down: each note lower, darker and longer in coming than the one before, until there is none */
    film('deep', 3, 5, 1500, x => {
      const way = [[0, 293.7], [0.42, 293.7], [0.68, 220], [0.98, 220], [1.26, 174.6], [1.62, 174.6], [1.94, 146.8], [2.3, 146.8], [2.8, 110]], fade = p => [[0, 0], [0.16, p], [0.9, p * 0.85], [1.5, p * 0.5], [2.1, p * 0.2], [2.5, p * 0.055], [2.8, 0]];
      x.wash(way, fade(0.4), { k: '' }); x.wash(way.map(([a, h]) => [a, h * 1.004]), fade(0.22), { k: '' });
      x.wash(way.map(([a, h]) => [a, h * 1.5]), fade(0.13), { k: '' }); x.wash(way.map(([a, h]) => [a, h * 2]), [[0, 0], [0.16, 0.08], [1.2, 0.02], [1.8, 0]], { k: '' });
      x.wash([[0, 1200], [0.9, 480], [2.7, 130]], [[0, 0], [0.2, 0.3], [1, 0.34], [1.9, 0.12], [2.7, 0]], { q: 0.6 });
      [0.1, 0.24, 0.41, 0.62, 0.88, 1.2, 1.6].forEach((dt, k) => x.bead(dt, 10 - k, 0.15 - 0.018 * k, 0.16 + 0.03 * k));
    });
    /* F, C, F, A, C, G, one over the other, opening as he comes up; then only the wind over the pond (amb.wind's own colour) */
    film('home', 4.2, 0, 2300, x => {
      [[1, 0, 0.26], [4, 0.1, 0.24], [6, 0.24, 0.22], [8, 0.42, 0.17], [9, 0.6, 0.13], [12, 0.85, 0.075]].forEach(([i, dt, p]) => { for (const det of [-4, 4]) x.tone(dt, i, p * 0.6, 1.5 - dt * 0.6, 0.5, 1.5, { w: 'triangle', det, lp: [[0, 300], [1.7 - dt, 1500], [3.4 - dt, 420]] }); });
      x.drop(0.02, 11, 0.09, 0.4); x.bub(0.5, 9, 1.2, 10, 19, 0.055, true); x.drop(1.8, 14, 0.12, 0.5); x.glass(1.86, 11, 0.09, 1.1);
      x.wash([[1.5, 300], [2.4, 520], [3.1, 380], [4, 460]], [[1.5, 0], [2.3, 0.2], [2.9, 0.3], [3.4, 0.22], [4, 0]], { f: 'lowpass', q: -3 });
      x.wash([[1.7, 260], [4, 300]], [[1.7, 0], [2.7, 0.14], [4, 0]], { k: 'brown', q: 1.2 });
      x.drop(3.48, 8, 0.24, 0.3, 0.6); x.drop(3.54, 14, 0.09, 0.2); x.bub(3.52, 6, 0.3, 10, 17, 0.07);     // his drop, on the ground of the pond
    });

    /* ================================================================ slide */
    place('slide', 'the slide');
    spot('hunter', 2, x => {                                                  // the small one darts, the large one creeps after it, and has it
      [[0, 3], [0.14, 5], [0.24, 4], [0.52, 6], [0.62, 4]].forEach(([dt, i], k) => x.at(-0.4 + 0.16 * k, y => y.drop(dt, i, 0.13, 0.12)));
      x.at(-0.2, y => { for (let k = 0; k < 3; k++) { y.wash([[0.18 + k * 0.4, 240], [0.4 + k * 0.4, 520], [0.6 + k * 0.4, 260]], hill(0.18 + k * 0.4, 0.2, 0, 0.24, 0.42), { q: 1.4 }); y.tone(0.18 + k * 0.4, -8, 0.2, 0.18, 0, 0.24, { to: -7 }); } });
      x.tone(1.36, -4, 0.4, 0.05, 0.02, 0.2, { to: -8 }); x.drop(1.56, -3, 0.4, 0.34, 0.62); x.thud(1.54, 150, 0.3, 0.18);
    });
    /** the filter wheel turns over a click, the lamp goes down, and from .45 s on what the dye holds on to lights up */
    spot('me', 0.9, x => { x.wob(0, -3, 0.42, 0.62, 7.5, 0.07); x.wash([[0, 320], [0.16, 760], [0.5, 300]], hill(0, 0.14, 0, 0.36, 0.3)); x.bub(0.16, 5, 0.42, 3, 8, 0.12, true); });

    /* ============================================================= division: timed to micro-slide.js (T, which counts the steps) */
    place('division', 'cell division');
    spot('me', 1.1, x => { x.tone(0, 0, 0.3, 0.02, 0.02, 0.7, { w: 'triangle', lp: [[0, 1500], [0.7, 300]] }); x.wob(0.05, -5, 0.4, 0.8, 5.5, 0.05); x.bead(0, 5, 0.12, 0.16); });     // a fiber, plucked as he takes hold of it
    steps('cell', [
      [3.1, x => {                                                            // thread wound up: turns that come closer and closer, and a knot
        for (let k = 0, dt = 0.05; k < 15; k++) { x.at(k & 1 ? 0.3 : -0.3, y => y.bead(dt, [0, 1, 2, 1, 2, 3, 2, 3, 1, 2, 3, 4, 3, 4, 5][k], 0.14 + 0.006 * k, 0.13)); dt += 0.34 * Math.pow(0.89, k); }
        x.tone(0, -5, 0.3, 1.5, 0.2, 1.1); x.tone(0.5, -2, 0.17, 1.3, 0.2, 0.9); x.drop(2.52, 0, 0.28, 0.4);
      }],
      [3.4, x => {                                                            // the wall crumbles; from both sides the fibers catch the eight, and then their other halves
        x.ticks(0.1, 20, 1.5, 0.36, 1300, 0.012); x.wash([[0.05, 700], [1.6, 240]], hill(0.05, 0.3, 0.2, 1.1, 0.26), { f: 'lowpass', q: -3 }); x.tone(0, -3, 0.24, 0.3, 0.3, 1, { to: -5 });
        for (let j = 0; j < 8; j++) {
          const dt = 0.99 + 0.209 * j, side = (j & 1 ? 0.6 : -0.6) * (1 - 0.06 * j), i = [0, 2, 1, 3, 0, 4, 2, 3][j];
          x.at(side, y => { y.tone(dt, i, 0.2, 0.015, 0.01, 0.32, { w: 'triangle', lp: [[0, 1700], [0.3, 350]] }); y.bead(dt + 0.04, i - 5, 0.11, 0.12); }); x.at(-side, y => y.bead(dt + 0.61, i, 0.08, 0.16));
        }
      }],
      [3.3, x => {                                                            // from above and below they are drawn to one line; the last one is there at 2.56, and then it is still
        [[-3, -0.5], [-1, 0.5], [2, -0.3], [5, 0.3]].forEach(([i, side], k) => x.at([[0, side], [1.7, 0]], y => y.tone(0.03 * k, i, 0.17, 0.2, 1.7, 1.2, { to: k < 3 ? 0 : 3, at: [0.2, 1.65] })));
        [1.18, 1.29, 1.36, 1.44, 1.53, 1.62, 1.71].forEach((dt, k) => x.at(k & 1 ? 0.15 : -0.15, y => y.bead(dt, k & 1 ? 0 : 3, 0.11, 0.1)));
        x.at([[2, 0.4], [2.56, 0]], y => y.tone(1.8, -2, 0.12, 0.5, 0.1, 0.4, { to: 0, at: [0.1, 0.72] })); x.bead(2.56, 0, 0.24, 0.24); x.glass(2.57, 3, 0.14, 0.6);
      }],
      [3.1, x => {                                                            // held, trembling; at .34 it lets go; one half goes left and down, the other right and up
        x.tone(0, 0, 0.2, 0.1, 0.2, 0.08, { am: { hz: 13, d: 0.4 } }); x.bead(0.34, 3, 0.36, 0.16); x.ticks(0.35, 3, 0.05, 0.3, 1500);
        x.at([[0.34, 0], [2.6, -0.75]], y => { y.tone(0.38, 0, 0.3, 0.25, 1.3, 1.1, { to: -5, at: [0.1, 2.3] }); y.wash([[0.38, 700], [2.7, 300]], hill(0.38, 0.5, 0.7, 1.1, 0.16)); });
        x.at([[0.34, 0], [2.6, 0.75]], y => { y.tone(0.38, 0, 0.26, 0.25, 1.3, 1.1, { to: 3, at: [0.1, 2.3] }); y.wash([[0.38, 700], [2.7, 1100]], hill(0.38, 0.5, 0.7, 1.1, 0.11)); });
        for (let k = 0; k < 8; k++) { x.at(-0.12 - 0.08 * k, y => y.bead(0.6 + k * 0.235, [0, -1, 0, -2, -1, -3, -2, -4][k], 0.09, 0.1)); x.at(0.12 + 0.08 * k, y => y.bead(0.71 + k * 0.235, [1, 0, 1, 2, 1, 2, 3, 2][k], 0.07, 0.1)); }
      }],
      [3.1, x => {                                                            // a new wall closes round each; inside, the threads go slack
        [[-0.6, 0.5, -5], [0.6, 0.72, -3]].forEach(([side, dt, i]) => x.at(side, y => { y.tone(dt, i, 0.36, 1.1, 0.2, 1); y.tone(dt, i + 5, 0.14, 1.1, 0.2, 0.8); y.drop(dt + 1.5, i + 5, 0.24, 0.4); }));
        x.wash([[0.4, 300], [2, 620], [2.9, 300]], hill(0.4, 1.3, 0.2, 0.9, 0.12), { q: 1.2 });
        x.at(-0.5, y => [5, 3, 4, 1].forEach((i, k) => y.bead(0.3 + k * 0.42, i, 0.12 - 0.015 * k, 0.26))); x.at(0.5, y => [6, 4, 5, 2].forEach((i, k) => y.bead(0.5 + k * 0.42, i, 0.1 - 0.012 * k, 0.26)));
      }],
      [2.9, x => {                                                            // the string tightens: higher, and it trembles faster. It is not through yet
        x.tone(0, -5, 0.34, 0.6, 1.7, 0.5, { to: 0, at: [0.1, 2.3], am: { hz: [[0, 4], [2.6, 13]], d: 0.45 } }); x.tone(0.3, -2, 0.13, 0.8, 1.2, 0.45, { to: 3, at: [0, 2] });
        x.wash([[0, 300], [2.3, 900], [2.75, 500]], [[0, 0], [0.8, 0.12], [2.2, 0.3], [2.75, 0]], { q: 1.5 });
      }],
      [3.1, x => {                                                            // the last thread parts at 1.09: two of them, the same two notes, once here and once there
        x.tone(0, 0, 0.22, 0.12, 0.85, 0.12, { to: 2, at: [0, 1.05], am: { hz: [[0, 12], [1.08, 16]], d: 0.45 } });
        x.at(-0.55, y => { y.drop(1.09, 0, 0.34, 0.5, 0.66); y.tone(1.14, -5, 0.2, 0.3, 0.4, 1); y.glass(1.42, 5, 0.1, 1); });
        x.at(0.55, y => { y.drop(1.2, 0, 0.32, 0.5, 0.66); y.tone(1.28, -2, 0.18, 0.3, 0.4, 0.9); y.glass(1.6, 5, 0.1, 1); });
      }]
    ]);

    /* ================================================================= cell: timed to micro-cell.js */
    place('cell', 'a cell');
    spot('me', 0.95, x => { x.thud(0, 135, 0.3, 0.12); x.wob(0.01, -5, 0.5, 0.78, 6.2, 0.085); x.wob(0.02, 0, 0.13, 0.55, 6.2, 0.06); x.bub(0.18, 4, 0.36, 5, 9, 0.1, true); });     // his drop is pushed, and shivers until it is round again
    spot('nucleolus', 2.8, x => {                                             // halves leave through the pores (.3 to 1.3 s) and close, two and two, from 1.65 on
      x.bub(0, 5, 0.5, -3, 2, 0.16); x.tone(0, -3, 0.12, 0.5, 0.6, 1.2);
      [0.62, 0.8, 1, 1.24].forEach((dt, k) => x.at(0.15 + 0.12 * k, y => { y.ticks(dt, 2, 0.05, 0.16, 1200); y.tone(dt - 0.06, -3 + (k & 1), 0.09, 0.08, 0, 0.16, { to: -1 + (k & 1) }); }));
      [[1.66, 0], [1.94, 2], [2.16, 1], [2.42, 3]].forEach(([dt, i], k) => x.at(k & 1 ? 0.55 : 0.2, y => { y.bead(dt, i, 0.2, 0.24); y.bead(dt + 0.045, i + 3, 0.14, 0.24); }));
    });
    spot('smooth', 3.2, x => {                                                // calcium runs out to 1.44 s, a whole field of it, and is taken back in
      x.wash([[0, 300], [1.4, 1300], [3.1, 260]], [[0, 0], [0.12, 0.14], [1.3, 0.3], [2, 0.16], [3.1, 0]], { q: 0.7 });
      x.tone(0, -5, 0.22, 0.9, 0.5, 1.7, { to: -3, at: [0.2, 1.3] }); x.tone(0.1, 0, 0.12, 1.1, 0.3, 1.5);
      for (let k = 0; k < 13; k++) x.at((k & 1 ? 1 : -1) * (0.1 + 0.045 * k), y => y.glass(0.04 + 1.3 * Math.pow(k / 12, 0.8), [0, 2, 3, 5, 4, 7, 5, 8, 6, 9, 8, 10, 7][k], 0.15, 0.55));
      for (let k = 0; k < 6; k++) x.at((k & 1 ? 1 : -1) * (0.55 - 0.09 * k), y => y.bead(1.75 + k * 0.2, 5 - k, 0.1, 0.16));
    });
    spot('ribosome', 3.1, x => {                                              // eight beads on the string until 1.9 s; it folds; the halves let go at 2.7
      for (let k = 0; k < 9; k++) { x.bead(0.02 + k * 0.213, [0, 2, 1, 3, 2, 4, 3, 5, 3][k], 0.24, 0.24); x.ticks(0.09 + k * 0.213, 2, 0.05, 0.1, 1500, 0.006); }
      for (let k = 0; k < 6; k++) x.bead(2 + k * 0.095 - k * k * 0.004, [5, 4, 5, 3, 4, 3][k], 0.12, 0.13);
      x.tone(1.96, -5, 0.17, 0.4, 0.05, 0.5); x.drop(2.56, 0, 0.26, 0.34); x.at(-0.3, y => y.bead(2.72, -3, 0.16, 0.12)); x.at(0.3, y => y.bead(2.78, -5, 0.14, 0.14));
    });
    spot('vesicle', 2.9, x => {                                               // it buds off by .54, walks to the edge, docks at 2.1 and is emptied outside
      x.wob(0.02, -5, 0.2, 0.5, 5, 0.06); x.drop(0.48, 0, 0.3, 0.28, 0.66);
      for (let k = 0; k < 12; k++) x.at(-0.3 + 0.07 * k, y => y.bead(0.62 + k * 0.118, k & 1 ? -3 : -5, 0.2, 0.08));
      x.at(0.45, y => { y.thud(2.06, 150, 0.36, 0.16); y.drop(2.14, 3, 0.3, 0.3, 0.6); y.wash([[2.12, 420], [2.3, 1500], [2.8, 700]], hill(2.12, 0.12, 0.02, 0.5, 0.26)); y.bub(2.2, 9, 0.45, 3, 11, 0.12, true); });
    });
    spot('peroxisome', 2.2, x => {                                            // a fat goes in at .6 s; what comes out is water and small bubbles
      x.tone(0.02, -3, 0.2, 0.3, 0.1, 0.24, { to: -6, at: [0.2, 0.6] }); x.drop(0.5, -5, 0.3, 0.26, 0.7);
      x.bub(0.5, 13, 0.55, 4, 12, 0.34); x.bub(1.02, 11, 0.85, 5, 13, 0.24);
      x.wash([[0.5, 900], [1, 1900], [2, 1300]], [[0.5, 0], [0.75, 0.24], [1.2, 0.17], [2, 0]], { q: 0.8, am: { hz: 17, d: 0.5 } });
    });
    spot('actin', 3, x => {                                                   // piece on piece until the edge is out (1.65 s), held, and it sinks back
      for (let k = 0; k < 15; k++) x.at((k % 3 - 1) * 0.35, y => y.bead(0.04 + 1.56 * Math.pow(k / 14, 0.8), [-5, -3, -4, -2, -3, -1, -2, 0, -1, 1, 0, 2, 1, 3, 2][k], 0.24, 0.11));
      x.tone(0.45, -5, 0.3, 1.1, 0.45, 0.95, { to: -2, at: [0.1, 1.2] }); x.tone(0.55, 0, 0.09, 1, 0.45, 0.8, { to: 3, at: [0.1, 1.1] });
      x.wash([[0.5, 260], [1.65, 700], [2.95, 220]], [[0.5, 0], [1.5, 0.26], [2.1, 0.18], [2.95, 0]], { q: 1.1 });
    });
    spot('filament', 2.5, x => {                                              // ropes drawn tight by .78, trembling, let go at 1.6
      x.wash([[0, 73.4], [0.76, 110], [1.6, 110]], [[0, 0], [0.1, 0.08], [0.7, 0.17], [1.5, 0.1], [1.62, 0]], { k: '', w: 'sawtooth', lp: [[0, 260], [0.76, 640], [1.6, 520]], am: { hz: [[0, 14], [0.78, 24], [1.6, 21]], d: 0.55 } });
      x.tone(0, -5, 0.22, 0.7, 0.75, 0.14, { to: 0, at: [0, 0.76] }); x.ticks(0.1, 7, 0.65, 0.2, 900, 0.014);
      x.thud(1.61, 128, 0.42, 0.2); x.wob(1.62, -5, 0.46, 0.8, 5.5, 0.1); x.wob(1.63, 0, 0.13, 0.6, 5.5, 0.07);
    });
    spot('cytosol', 3.2, x => {                                               // he is knocked about, 6 or 7 times a second, by things his own size
      for (let k = 0; k < 19; k++) { const u = k / 18, p = 0.1 + 0.2 * Math.sin(Math.PI * Math.min(1, u * 1.1)); x.at((rand() - 0.5) * 1.2, y => y.thud(k * 0.1545 + rand() * 0.03, [147, 175, 196, 220, 262, 294][Math.floor(rand() * 6)], p, 0.12)); }
      for (let k = 0; k < 8; k++) x.at((rand() - 0.5) * 1.4, y => y.bead(0.15 + k * 0.33 + rand() * 0.1, Math.floor(rand() * 6), 0.07, 0.12));
      x.wash([[0, 260], [1.4, 420], [3, 240]], hill(0, 0.6, 1.4, 1, 0.1), { f: 'lowpass', q: -3 });
    });

    /* ============================================================== nucleus: timed to micro-nucleus.js */
    place('nucleus', 'the nucleus');
    /** the first 64 letters of the gene it writes there (GENE), each on its own note: what is seen is what is heard */
    const RNA = 'CUGCCAUGGCCCUGUGGUAAGUCUGACUUCAGGAUGCGCCUCCUGCAAUAAACUGCUGUGUCUG', ABC = { A: 0, C: 1, G: 3, U: 4 };
    spot('me', 1.4, x => { x.wob(0, 0, 0.3, 1.1, 3.6, 0.05); x.wob(0.04, 3, 0.16, 1, 3.2, 0.04); x.wash([[0, 260], [0.5, 620], [1.2, 260]], hill(0, 0.45, 0, 0.75, 0.26)); });
    steps('polymerase', [
      [2.9, x => {                                                            // it glides along, closes at 1.24, and the two strands come apart: one note becomes two
        x.at([[0, -0.4], [0.9, 0]], y => { y.wash([[0.05, 300], [0.55, 720], [1.05, 360]], hill(0.05, 0.45, 0.05, 0.5, 0.26), { q: 1.1 }); for (let k = 0; k < 7; k++) y.ticks(0.1 + k * 0.13, 1, 0.001, 0.26, 1000 + 60 * k, 0.012); });
        x.tone(0.2, 1, 0.16, 0.5, 0.2, 0.4, { to: 0, at: [0.1, 0.95] }); x.thud(1.22, 165, 0.34, 0.16); x.bead(1.24, 0, 0.2, 0.16); for (let k = 0; k < 10; k++) x.ticks(1.34 + k * 0.1, 1, 0.001, 0.3 - 0.015 * k, 1000 + 60 * k, 0.012);
        x.tone(1.26, 0, 0.28, 0.14, 0.75, 0.65, { to: 3, at: [0.08, 1.05] }); x.tone(1.26, 0, 0.28, 0.14, 0.75, 0.65, { to: -2, at: [0.08, 1.05] }); x.glass(2.3, 5, 0.12, 0.5);
      }],
      [4.3, x => {                                                            // letter after letter, slow at first and then faster
        for (let k = 0; k < 32; k++) x.at(-0.4 + 0.025 * k, y => y.bead(4 * (Math.sqrt(0.09 + 2.8 * k / 32) - 0.3) / 1.4, ABC[RNA[k]], 0.2 - 0.0025 * k, 0.16 - 0.0015 * k));
        x.tone(0, -2, 0.3, 0.8, 2.3, 1, { am: { hz: [[0, 2.4], [4, 13.6]], d: 0.3 } }); x.tone(0.2, -5, 0.2, 0.9, 2, 0.9);
      }],
      [1.8, x => { x.at([[0, 0.5], [0.9, 0]], y => { y.wash([[0, 360], [0.8, 900], [1, 500]], hill(0, 0.85, 0, 0.18, 0.22), { q: 1.1 }); y.tone(0.1, -4, 0.14, 0.7, 0, 0.16, { to: -2, at: [0.1, 0.8] }); }); x.thud(0.94, 190, 0.3, 0.12); x.bead(0.94, 5, 0.34, 0.3); x.glass(0.99, 3, 0.16, 0.6); }],   // a cap comes, and is on at .94
      [4.2, x => {                                                            // on it writes; from 1.8 the part that is not needed is drawn up in a loop; cut at 3.28, it drops away and the two ends are one
        for (let k = 0; k < 32; k++) x.at(-0.4 + 0.025 * k, y => y.bead(1.76 * eased((k + 0.5) / 32), ABC[RNA[32 + k]], 0.1, 0.1));
        x.at([[1.8, -0.4], [3.2, 0]], y => y.tone(1.8, 1, 0.18, 0.4, 1, 0.6, { to: 3, at: [0.3, 1.45] })); x.at([[1.8, 0.4], [3.2, 0]], y => y.tone(1.8, 5, 0.12, 0.4, 1, 0.6, { to: 3, at: [0.3, 1.45] })); x.tone(1.85, -5, 0.24, 0.5, 0.7, 0.3, { to: 0, at: [0.2, 1.3] });
        x.ticks(2.16, 2, 0.03, 0.5, 1500, 0.01); x.bead(2.16, 4, 0.2, 0.1); x.ticks(3.26, 2, 0.03, 0.5, 1500, 0.01); x.bead(3.28, 3, 0.28, 0.36);
        x.wob(3.3, 0, 0.22, 0.6, 4.5, 0.06); x.tone(3.3, 0, 0.18, 0.04, 0.1, 0.62, { to: -5, at: [0, 0.65] });
      }],
      [3.9, x => {                                                            // cut free at .38; then its tail, twenty times the same letter; behind it the two strands close again
        x.ticks(0.36, 2, 0.03, 0.4, 1400, 0.01); x.tone(0.38, 3, 0.2, 0.015, 0.02, 0.5, { w: 'triangle', lp: [[0, 1500], [0.5, 300]] }); x.tone(0.38, -2, 0.12, 0.03, 0.05, 0.6);
        for (let k = 0; k < 20; k++) x.at(0.035 * k, y => y.bead(0.91 + k * 0.1254, ABC.A, 0.26 * Math.pow(0.95, k), 0.13));
        x.tone(2.6, 3, 0.13, 0.3, 0.3, 0.55, { to: -5, at: [0.05, 0.75] }); x.tone(2.6, -2, 0.16, 0.3, 0.3, 0.55, { to: -5, at: [0.05, 0.75] });
      }],
      [4.1, x => {                                                            // narrow, narrower, and through at about 2; outside, a ribosome takes hold of it at 3.45
        x.at([[0, -0.4], [2.6, 0.5]], y => { y.wash([[0, 700], [1.6, 260], [2.1, 1000], [3.4, 500]], [[0, 0], [0.5, 0.22], [1.6, 0.1], [2.1, 0.3], [3.4, 0]], { q: 1.8 }); y.tone(0, 0, 0.32, 0.4, 1.7, 1, { to: 3, at: [1.3, 2.2] }); y.ticks(1.4, 8, 0.7, 0.2, 1100, 0.012); });
        x.at(0.5, y => { y.drop(2.08, 5, 0.18, 0.4); y.tone(2.9, -4, 0.14, 0.4, 0.02, 0.2, { to: -2 }); y.thud(3.42, 150, 0.32, 0.18); y.bead(3.45, 0, 0.24, 0.3); y.glass(3.47, 5, 0.09, 0.5); });
      }]
    ]);
    spot('nucleolus', 3.9, x => {                                             // halves leave through two pores, and only outside, far apart, near, are they one
      x.tone(0, -5, 0.24, 0.8, 1.2, 1.3); x.bub(0, 9, 0.9, -2, 3, 0.15);
      [1.15, 1.5, 1.88, 2.25].forEach((dt, k) => { x.at(k & 1 ? 0.35 : -0.35, y => y.ticks(dt, 2, 0.06, 0.2, 1100, 0.012)); x.at(k & 1 ? -0.35 : 0.35, y => y.ticks(dt + 0.05, 2, 0.06, 0.14, 1000, 0.012)); });
      [[2.11, 0], [2.48, 2], [2.86, 1], [3.23, 3]].forEach(([dt, i], k) => { x.at(-0.3, y => y.bead(dt, i, 0.24, 0.26)); x.at(0.3, y => y.bead(dt + 0.12 - 0.035 * k, i + 2, 0.18, 0.26)); });
      x.glass(3.26, 5, 0.1, 0.5);
    });
    spot('pore', 3.8, x => {                                                  // one is turned away at .65; the next has its pass: through the mesh from 1.9, and let go at 2.95
      x.at([[0, -0.6], [0.6, -0.15], [1.4, -0.7]], y => { y.tone(0.1, -4, 0.18, 0.45, 0, 0.08, { to: -2 }); y.thud(0.64, 170, 0.36, 0.14); y.tone(0.66, -2, 0.2, 0.03, 0.05, 0.6, { to: -6 }); });
      x.ticks(0, 14, 3.4, 0.1, 1300, 0.009);
      x.at([[1.3, -0.6], [1.9, -0.15], [2.9, 0.5]], y => { y.tone(1.35, -2, 0.3, 0.4, 0.75, 0.6, { to: 0, at: [0.5, 1.5] }); y.wash([[1.6, 260], [2.4, 820], [3, 380]], [[1.6, 0], [1.95, 0.2], [2.4, 0.38], [2.85, 0.14], [3.1, 0]], { q: 1.2 }); y.ticks(1.92, 12, 0.85, 0.24, 1000, 0.014); });
      x.at(0.45, y => { y.drop(2.92, 3, 0.32, 0.4, 0.7); y.bead(3.02, 0, 0.16, 0.24); }); x.at([[3, 0.4], [3.7, -0.4]], y => y.bead(3.4, -2, 0.1, 0.16));
    });

    /* ================================================================== dna */
    place('dna', 'DNA');
    spot('me', 1.3, x => [0, 2, 1, 3].forEach((i, k) => { x.at(k & 1 ? 0.25 : -0.25, y => { y.glass(k * 0.19, i, 0.22, 0.5, 0.006); y.thud(k * 0.19, 170, 0.12, 0.08); }); }));     // rung by rung
    /* pulled from .2 on; the bonds give, one by one (all: when), the last at go; the two letters are apart, and at home they find each other again */
    const bonds = (all, wide, home) => x => {
      const go = all[all.length - 1], shake = all.length > 2 ? { hz: 15, d: 0.4 } : undefined;
      x.tone(0.15, -5, 0.24, go - 0.18, 0.02, 0.2, { to: -4, am: shake }); x.wash([[0.15, 260], [go, 640]], [[0.15, 0], [go - 0.06, 0.2], [go + 0.05, 0]], { q: 1.6, am: shake });
      all.forEach((dt, k) => x.bead(dt, [3, 4, 2][k], 0.28 - 0.03 * k, 0.13));
      x.at(-0.45, y => { y.tone(go, 0, 0.17, 0.07, home - go - 0.45, 0.5, { to: 0 - wide, at: [0, 0.35] }); y.glass(go, 0, 0.12, 0.6); }); x.at(0.45, y => { y.tone(go, 0, 0.15, 0.07, home - go - 0.45, 0.5, { to: wide, at: [0, 0.35] }); y.glass(go + 0.03, wide, 0.1, 0.6); });
      x.bead(home, 0, 0.2, 0.3); x.bead(home + 0.04, 3, 0.12, 0.3);
    };
    spot('at', 2.6, bonds([0.45, 0.62], 2, 2.08)); spot('gc', 3.1, bonds([0.98, 1.19, 1.38], 3, 2.6));     // two bonds, three bonds
    steps('helicase', [
      [3.6, x => {                                                            // it takes hold; at .88 it opens, and goes down the ladder, rung after rung
        x.thud(0.45, 140, 0.28, 0.16); x.tone(0.05, -4, 0.16, 0.4, 0.2, 0.3, { to: -5 }); for (let k = 0; k < 18; k++) x.ticks(0.88 + 2.45 * eased(k / 17), 1, 0.001, 0.32, 850 + 30 * k, 0.014);
        for (let k = 0; k < 9; k++) x.at(k & 1 ? 0.4 : -0.4, y => y.glass(0.9 + 2.45 * eased(k / 8.5), [0, 2, 1, 3, 2, 4, 1, 3, 2][k], 0.15, 0.5, 0.008));
        x.tone(0.8, -5, 0.3, 0.5, 1.4, 0.8, { am: { hz: [[0.8, 3], [2.1, 11], [3.4, 3]], d: 0.35 } });
      }],
      [3.4, x => x.at([[0, -0.45], [2.4, 0.45]], y => {                       // one long line without a break
        [0, 1, 0, 2, 1, 3, 2, 4, 3, 4, 5, 4, 5].forEach((i, k) => y.glass(0.16 + k * 0.187, i, 0.16, 0.42, 0.05)); y.tone(0.1, 0, 0.28, 0.4, 1.7, 0.95, { to: 5, at: [0.2, 2.3] }); y.tone(0.1, -5, 0.2, 0.5, 1.6, 0.9);
      })],
      [4.1, x => {                                                            // the other way round: a piece, a jump back, a piece, a jump back
        [[0.08, 3, 0.5], [1.32, 4, 0.15], [2.56, 5, -0.2]].forEach(([dt, i, side]) => x.at([[dt, side], [dt + 1.2, side - 0.35]], y => { y.thud(dt, 185, 0.2, 0.1); [0, 1, 0, 2, 1, 3, 2].forEach((d, k) => y.glass(dt + 0.1 + k * 0.155, i - d, 0.18, 0.34, 0.012)); y.tone(dt + 0.05, i - 5, 0.15, 0.2, 0.55, 0.4, { to: i - 8, at: [0, 1.05] }); }));
        x.tone(0, -5, 0.18, 0.7, 2, 1.1);
      }],
      [3.4, x => {                                                            // the starters go; gap one is closed at 1.09, gap two at 2.45, and it is one tone
        x.at(0.3, y => { y.ticks(0.12, 3, 0.3, 0.2, 1000, 0.012); y.bead(0.5, -2, 0.12, 0.12); });
        [[1.09, -0.35, 2], [2.45, 0.35, 0]].forEach(([dt, side, i], k) => x.at(side, y => { y.wash([[dt - 0.6, 300], [dt - 0.05, 640], [dt + 0.05, 400]], hill(dt - 0.6, 0.5, 0, 0.16, 0.18), { q: 1.4 }); y.ticks(dt, 2, 0.03, 0.4, 1300, 0.012); y.bead(dt, i, 0.22, 0.18); y.bead(dt + 0.075, i + 1 - k, 0.16, 0.24); }));
        x.tone(0.1, -5, 0.24, 1, 1.1, 0.9); x.tone(2.4, 0, 0.24, 0.14, 0.15, 0.68); x.glass(2.54, 5, 0.12, 0.75);
      }],
      [4.1, x => {                                                            // to the end, faster and faster; then one ladder on the left, the same one on the right
        x.at([[0, 0], [2.2, 0.5]], y => { y.tone(0, -5, 0.24, 0.5, 1.3, 0.5, { to: -3, at: [0.4, 2.1], am: { hz: [[0, 2], [2.2, 14]], d: 0.35 } }); for (let k = 0; k < 16; k++) y.ticks(2.2 * Math.sqrt((k + 0.5) / 16), 1, 0.001, 0.24, 900 + 30 * k, 0.012); });
        [-0.6, 0.6].forEach((side, q) => x.at([[1.8, 0], [3, side]], y => { [0, 3, 5].forEach((i, k) => y.glass(2.3 + q * 0.42 + k * 0.05, i, 0.19 - 0.03 * k, 1.1)); y.tone(2.1 + q * 0.42, -5 + 3 * q, 0.18, 0.3, 0.4, 0.9); }));
      }]
    ]);

    /* ============================================================= ribosome: timed to micro-protein.js, as the Golgi */
    place('ribosome', 'the ribosome');
    spot('me', 1, x => { x.thud(0, 150, 0.36, 0.12); x.thud(0.13, 180, 0.24, 0.1); x.wob(0.14, -4, 0.38, 0.72, 5.8, 0.06); x.bead(0.14, 4, 0.1, 0.16); });     // one hand, the other hand
    /** three letters, and what they stand for */
    const codon = (x, dt, i, p) => { for (let k = 0; k < 3; k++) x.ticks(dt + k * 0.028, 1, 0.001, p * 1.5, 1150 + 130 * k, 0.009); x.bead(dt + 0.07, i, p, 0.15); };
    steps('ribosome', [
      [3.2, x => {                                                            // the message slides through until its first three letters are there, at 2; the large part closes over it at 2.5
        x.at(-0.2, y => y.thud(0.1, 170, 0.3, 0.14)); x.at([[0.3, 0.6], [2, 0]], y => { y.wash([[0.05, 340], [1.1, 900], [2, 380]], hill(0.05, 0.95, 0.2, 0.8, 0.24), { q: 1.1 }); for (let k = 0; k < 15; k++) y.ticks(0.36 + 1.6 * eased((k + 0.5) / 15), 1, 0.001, 0.26, 1200 + 60 * (k % 3), 0.01); });
        x.tone(0.9, -5, 0.16, 0.6, 0.3, 0.6, { to: -4 }); [0, 2, 1].forEach((i, k) => x.bead(1.76 + k * 0.13, i, 0.26, 0.26));
        x.wash([[2.1, 620], [2.48, 260]], hill(2.1, 0.32, 0, 0.1, 0.22)); x.thud(2.5, 122, 0.5, 0.24); x.tone(2.48, -4, 0.2, 0.1, 0.1, 0.52);
      }],
      [3, x => {                                                              // one that does not match tries, and is let go; the next one fits, at 2.4
        x.at([[0, 0.7], [0.5, 0.1], [0.85, 0.1], [1.3, 0.7]], y => { y.tone(0, 0, 0.14, 0.4, 0.3, 0.55, { to: -1, at: [0.1, 0.6] }); [0.56, 0.66, 0.75].forEach((dt, k) => { y.thud(dt, [175, 165, 175][k], 0.16, 0.07); y.ticks(dt, 1, 0.001, 0.22, 1000, 0.012); }); });
        x.at([[1.2, 0.7], [2.1, 0.05]], y => { y.wash([[1.18, 360], [1.8, 760], [2.3, 400]], hill(1.18, 0.65, 0, 0.5, 0.22)); y.tone(1.18, -2, 0.2, 0.5, 0.2, 0.4, { to: -4, at: [0.1, 1] }); });
        [3, 1, 2].forEach((i, k) => { x.bead(2.18 + k * 0.1, i, 0.2, 0.2); x.bead(2.2 + k * 0.1, i - 5, 0.12, 0.2); }); x.thud(2.42, 160, 0.28, 0.14); x.glass(2.43, 3, 0.09, 0.45);
      }],
      [1.9, x => {                                                            // from .43 to 1.3 the chain goes over from one side to the other
        x.ticks(0.4, 1, 0.001, 0.34, 1400, 0.012); x.at([[0.4, -0.4], [1.3, 0.4]], y => { [5, 3, 4, 2, 3].forEach((i, k) => y.bead(0.44 + k * 0.17, i, 0.13, 0.18)); y.tone(0.05, -1, 0.26, 0.3, 0.6, 0.7, { to: 1, at: [0.38, 1.2] }); }); x.drop(1.26, 0, 0.26, 0.4);
      }],
      [2.2, x => {                                                            // three letters on: tick, tick, tick, and it sits; the empty one leaves
        [0.36, 0.6, 0.82].forEach((dt, k) => { x.ticks(dt, 1, 0.001, 0.7, 1250 + 120 * k, 0.012); x.bead(dt, [-1, -2, -1][k], 0.24, 0.12); }); x.thud(1.08, 134, 0.3, 0.18); x.tone(1.05, -4, 0.18, 0.05, 0.05, 0.5); x.bead(1.09, 1, 0.13, 0.26);
        x.at([[1.3, -0.1], [2.1, -0.8]], y => { y.tone(1.32, -1, 0.17, 0.2, 0.1, 0.4, { to: 1 }); y.bead(1.34, 3, 0.09, 0.14); });
      }],
      [5.6, x => {                                                            // codon after codon; at 1.75 it sits on the ER; the chain grows; at 4.3 nothing fits. It lets go, and opens
        [0.1, 0.42, 0.7, 0.92, 1.1, 1.24].forEach((dt, k) => codon(x, dt, [0, 2, 1, 3, 2, 1][k], 0.19)); x.tone(0, -5, 0.2, 0.8, 2.6, 1); x.thud(1.74, 125, 0.34, 0.22);
        for (let k = 0; k < 17; k++) codon(x, 1.8 + 1.96 * eased((k + 0.5) / 17), [0, 3, 1, 4, 2, 0, 3, 1, 2, 4, 1, 3, 0, 2, 1, 3, 2][k], 0.12); x.tone(1.75, -2, 0.13, 0.9, 0.6, 0.7);
        x.thud(4.26, 170, 0.24, 0.12); x.bead(4.28, -3, 0.18, 0.2); [4, 2, 3, 0].forEach((i, k) => x.at(0.12 * k, y => y.drop(4.46 + k * 0.15, i, 0.17 - 0.02 * k, 0.28)));
        x.at(-0.4, y => { y.thud(4.98, 150, 0.32, 0.2); y.tone(4.96, -3, 0.16, 0.06, 0.05, 0.46, { to: -6 }); }); x.at(0.4, y => { y.thud(5.08, 190, 0.22, 0.18); y.tone(5.06, -1, 0.14, 0.06, 0.05, 0.4, { to: 1 }); });
      }]
    ]);
    spot('mrna', 2.9, x => { for (let k = 0; k < 17; k++) codon(x, 0.14 + k * 0.131, [0, 2, 4, 1, 3, 1, 4, 2, 0, 3, 2, 5, 3, 1, 2, 0, 3][k], 0.2); x.tone(0, -5, 0.2, 0.6, 1.2, 0.9); });     // read, three letters at a time, and what each three stand for
    spot('trna', 3.2, x => {                                                  // an empty one comes; its own amino acid, and no other, clicks in at 2.1; off it goes, loaded
      x.at([[0.4, 0.7], [1.4, 0.1]], y => { y.tone(0.3, -4, 0.3, 0.6, 0.15, 0.45, { to: -2, at: [0.1, 1] }); y.wash([[0.3, 320], [1, 700], [1.5, 380]], hill(0.3, 0.6, 0, 0.55, 0.26)); }); x.tone(1, -5, 0.24, 0.7, 0.5, 0.9);
      x.at([[1.36, 0.8], [2.1, 0.1]], y => y.tone(1.4, 5, 0.15, 0.35, 0.1, 0.28, { to: 1, at: [0.1, 0.7] })); x.ticks(2.1, 2, 0.03, 0.3, 1300, 0.012); x.thud(2.11, 200, 0.16, 0.1); x.bead(2.11, 1, 0.22, 0.45); x.glass(2.17, 6, 0.1, 0.6);
      x.at([[2.5, 0.1], [3.1, 0.7]], y => y.tone(2.5, -2, 0.2, 0.2, 0.05, 0.42, { to: 0 }));
    });
    spot('chain', 2.9, x => {                                                 // let loose until .72; then it curls in, quicker and quicker, and is one ball at 2.3
      x.tone(0, -2, 0.22, 0.12, 0.25, 0.5, { to: -5, at: [0.05, 0.7] }); [3, 1, 2, 0].forEach((i, k) => x.at(-0.4 + 0.25 * k, y => y.bead(0.06 + 0.17 * k, i, 0.13, 0.16)));
      for (let k = 0, dt = 1.12; k < 13; k++) { x.at((k & 1 ? 1 : -1) * 0.5 * (1 - k / 12), y => y.bead(dt, [5, 1, 4, 0, 3, 5, 2, 4, 1, 3, 2, 3, 2][k], 0.18, 0.13)); dt += 0.135 * Math.pow(0.93, k); }
      x.tone(0.75, -5, 0.24, 1.2, 0.15, 0.65); x.drop(2.3, -2, 0.3, 0.42); x.tone(2.2, 1, 0.09, 0.1, 0.1, 0.4);
    });

    /* ================================================================ golgi */
    place('golgi', 'the Golgi');
    spot('me', 1.3, x => { x.wob(0, -4, 0.4, 0.6, 5, 0.07); x.thud(0, 140, 0.24, 0.12); x.at([[0.4, -0.3], [1.1, 0.4]], y => { y.wob(0.42, -2, 0.26, 0.6, 4.6, 0.05); y.tone(0.3, -4, 0.14, 0.3, 0.1, 0.45, { to: -2 }); }); });     // up on it, and off it goes
    spot('arrive', 3, x => {                                                  // a bubble comes over, touches at 1.1, opens, and lets in what it had; behind it the next one lets go of the ER
      x.at([[0, -0.7], [1.08, -0.1]], y => { y.tone(0, -3, 0.24, 0.4, 0.35, 0.4, { to: -5, at: [0.1, 1] }); y.wash([[0, 280], [0.7, 560], [1.15, 300]], hill(0, 0.6, 0.05, 0.5, 0.16), { q: 1.2 }); });
      x.thud(1.08, 140, 0.28, 0.16); x.drop(1.13, 0, 0.3, 0.34, 0.7); x.tone(1.14, -5, 0.24, 0.4, 0.4, 0.9, { to: -3, at: [0.1, 1] }); [[1.55, 2], [1.82, 4], [2.05, 3]].forEach(([dt, i], k) => x.at(0.15 * k, y => y.bead(dt, i, 0.18, 0.24)));
      x.at(-0.6, y => { y.drop(1.78, 1, 0.14, 0.26, 0.72); y.ticks(1.95, 5, 0.5, 0.14, 1100, 0.012); });
    });
    spot('stack', 3.8, x => {                                                 // small ones gather into a new sac; at 1.5 all of them move on by one; the last goes to pieces
      x.at(-0.6, y => { y.bub(0.05, 9, 1.2, -1, 5, 0.2); y.tone(0.2, -5, 0.2, 0.9, 0.2, 0.7, { to: -4 }); });
      [0, 1, 2, 3, 4].forEach(k => x.at(-0.5 + 0.25 * k, y => { y.tone(1.42 + k * 0.16, [-2, 0, -1, 1, 0][k], 0.2, 0.16, 0.1, 0.55, { w: 'triangle', lp: [[0, 500], [0.18, 1200], [0.7, 300]] }); y.drop(1.46 + k * 0.16, [3, 5, 4, 6, 5][k], 0.13, 0.22); y.thud(1.42 + k * 0.16, 150 + 12 * k, 0.12, 0.12); }));
      x.at([[2.2, 0.5], [3.6, 0.8]], y => { y.bub(2.35, 11, 1.1, 0, 7, 0.2, true); y.tone(2.3, -4, 0.14, 0.3, 0.2, 0.8, { to: -2 }); });
    });
    spot('ship', 3.3, x => {                                                  // walked to the edge, foot after foot; it touches at 1.6, and its inside is the outside
      x.at([[0, -0.2], [1.5, 0.5]], y => { for (let k = 0; k < 9; k++) y.bead(1.36 * eased((k + 0.6) / 9.4), k & 1 ? -3 : -5, 0.16, 0.09); y.tone(0, -4, 0.2, 0.5, 0.6, 0.5, { to: -2, at: [0.1, 1.4] }); });
      x.at(0.5, y => { y.thud(1.6, 142, 0.42, 0.2); y.drop(1.7, 1, 0.34, 0.38, 0.6); y.wash([[1.68, 380], [2, 1500], [3.1, 520]], hill(1.68, 0.26, 0.1, 1, 0.32)); y.bub(1.9, 11, 0.9, 3, 11, 0.13, true); });
    });
    spot('acid', 3.1, x => {                                                  // its tag is tapped on; down it goes, to where it is sour: in at 1.4, and it fizzes
      x.ticks(0, 1, 0.001, 0.4, 1400, 0.012); x.bead(0, 5, 0.2, 0.16); x.bead(0.12, 5, 0.14, 0.18);
      x.at([[0.2, 0], [1.35, 0.5]], y => { y.tone(0.2, 1, 0.26, 0.35, 0.45, 0.5, { to: -4, at: [0.05, 1.15] }); [0, -1, 0, -2, -1, -3].forEach((i, k) => y.bead(0.32 + k * 0.17, i, 0.11, 0.12)); });
      x.at(0.45, y => { y.thud(1.38, 135, 0.28, 0.16); y.drop(1.42, -4, 0.38, 0.42, 0.7); y.tone(1.5, -5, 0.18, 0.3, 0.3, 0.85); y.ticks(1.85, 14, 0.85, 0.24, 1250, 0.011); y.bub(1.9, 8, 0.8, 0, 7, 0.13); });
    });

    /* ================================================================= mito: timed to micro-energy.js, as the membrane */
    place('mito', 'the mitochondrion');
    /** electrons are felt more than heard: a small hum that hops */
    const spark = (x, dt, i, p) => { x.tone(dt, i, p, 0.012, 0.02, 0.14, { w: 'triangle', lp: 1500 }); x.ticks(dt, 1, 0.001, p * 1.3, 1500, 0.007); };
    const pumped = (x, all, i) => all.forEach((dt, k) => x.at((k - (all.length - 1) / 2) * 0.25, y => y.drop(dt, i + (k & 1) * 2, 0.24, 0.2, 0.74)));
    /** how fast it goes round when n beats are eased in and out over s seconds: a line for am */
    const wheel = (dt, s, n) => [0, 0.25, 0.5, 0.75, 1].map(u => [dt + s * u, Math.max(1.5, n / s * 1.571 * Math.sin(Math.PI * u))]);
    const round = (dt, s, turns, wide, a) => { const l = []; for (let k = 0; k <= 48; k++) l.push([dt + s * k / 48, wide * Math.sin(a + turns * 3.1416 * (1 - Math.cos(Math.PI * k / 48)))]); return l; };
    spot('me', 4.9, x => {                                                    // two and a half times round on the wheel, from .6 on
      x.wob(0, 0, 0.18, 0.5, 6, 0.06); x.at([[0, 0.3]].concat(round(0.5, 4.25, -2.5, 0.6, 0.9)), y => { y.tone(0.3, -2, 0.36, 0.8, 1.9, 1.7, { to: 0, at: [0, 2.2], am: { hz: wheel(0.5, 4.25, 20), d: 0.45 } }); y.tone(0.3, 3, 0.1, 0.8, 1.8, 1.5, { to: 5, at: [0, 2.2] }); y.wash([[0.4, 260], [2.6, 700], [4.6, 280]], hill(0.4, 1.8, 0.4, 2, 0.16), { q: 1.4 }); });
    });
    steps('chain', [
      [2.7, x => {                                                            // food brings two electrons (.45); they run through, and four protons are pushed out
        x.at(0.3, y => { y.tone(0, -4, 0.14, 0.3, 0.02, 0.2, { to: -2 }); y.thud(0.45, 180, 0.24, 0.1); }); [[0.56, 5], [0.72, 5], [0.98, 3], [1.14, 3], [1.42, 4], [1.56, 4]].forEach(([dt, i], k) => spark(x, dt, i, 0.2 - 0.015 * k)); x.tone(0.5, -2, 0.3, 0.5, 0.9, 0.7); x.tone(0.5, 0, 0.16, 0.5, 0.9, 0.65); pumped(x, [1.54, 1.68, 1.82, 1.96], 0);
      }],
      [2.5, x => { x.at([[0, -0.6], [0.88, 0]], y => y.tone(0, 0, 0.22, 0.3, 0.35, 0.4, { to: 1, at: [0.1, 0.85] })); spark(x, 0.92, 6, 0.2); spark(x, 1.03, 6, 0.2); x.tone(0.9, -1, 0.26, 0.3, 0.5, 0.65); x.tone(0.9, 1, 0.12, 0.3, 0.5, 0.6); pumped(x, [1.4, 1.51, 1.63, 1.74], 1); }],     // the carrier glides over first
      [2.8, x => {                                                            // two small carriers hop across; at 1.32 there is water: one drop. Two protons more
        [[0.05, 0.62, 4], [0.47, 1.04, 5]].forEach(([a, b, i]) => { x.at([[a, -0.5], [b, 0.2]], y => y.tone(a, i - 5, 0.14, 0.25, 0.1, 0.22, { to: i - 3 })); spark(x, b, i + 3, 0.2); });
        x.tone(0.55, 1, 0.24, 0.4, 0.4, 0.7); x.tone(0.55, 3, 0.12, 0.4, 0.4, 0.6); x.drop(1.32, 0, 0.42, 0.5, 0.62); x.drop(1.41, 5, 0.13, 0.36); x.tone(1.34, -5, 0.18, 0.2, 0.2, 0.9); pumped(x, [1.72, 1.86], 3);
      }]
    ]);
    spot('protons', 3.8, x => {                                               // eight, one after another: with the eighth the wheel is once round
      for (let k = 0; k < 8; k++) x.at(0.45 * Math.sin(k / 8 * 6.283), y => { const dt = 0.14 + 3.3 * eased((k + 0.5) / 8); y.bead(dt, [5, 3, 4, 2, 5, 3, 4, 2][k], 0.15, 0.14); y.drop(dt + 0.09, [0, -2, -1, -3, 0, -2, -1, 0][k], 0.24, 0.26, 1.2); });
      x.at(round(0.14, 3.3, 1, 0.35, 0), y => y.tone(0, -5, 0.3, 0.9, 1.5, 1.2, { to: -4, at: [0, 1.8], am: { hz: wheel(0.14, 3.3, 8), d: 0.35 } })); x.wash([[0.1, 420], [1.8, 900], [3.5, 360]], hill(0.1, 1.3, 0.4, 1.7, 0.15), { q: 1 });
    });
    spot('synthase', 3.8, x => {                                              // a wheel that gets going, three times round; at each third of a turn something is made
      const am = { hz: wheel(0, 3.4, 24), d: 0.55 };
      x.at(round(0, 3.4, 3, 0.35, 0), y => { y.tone(0, -5, 0.36, 1.1, 1.2, 1.2, { to: -2, at: [0, 1.7], am }); y.tone(0, 0, 0.13, 1.1, 1.2, 1, { to: 3, at: [0, 1.7], am }); });
      x.wash([[0, 240], [1.7, 640], [3.4, 260]], hill(0, 1.2, 0.8, 1.4, 0.17), { q: 1.4, am });
      for (let k = 1; k < 10; k++) x.at(k & 1 ? 0.3 : -0.3, y => { const dt = 3.4 * eased(k / 9) - 0.02, i = [3, 4, 6, 3, 5, 4, 6, 3, 5][k - 1]; y.bead(dt, i, 0.17, 0.32); y.glass(dt + 0.01, i + 5, 0.035, 0.35); });
    });
    spot('oxygen', 3.8, x => {                                                // it is taken in; four electrons, four protons; two drops of water, and a breath let out
      x.at([[0, 0.6], [0.76, 0]], y => { y.tone(0, 3, 0.16, 0.4, 0.15, 0.3, { to: 0, at: [0.1, 0.76] }); y.tone(0.03, 5, 0.12, 0.4, 0.15, 0.28, { to: 0, at: [0.1, 0.73] }); }); x.thud(0.76, 165, 0.24, 0.12);
      [1.5, 1.8, 2.1, 2.38].forEach((dt, k) => { spark(x, dt, [6, 5, 6, 5][k], 0.17); x.at(k & 1 ? 0.35 : -0.35, y => y.bead(dt + 0.12, [1, 2, 1, 3][k], 0.12, 0.12)); }); x.tone(0.8, -5, 0.28, 0.8, 0.9, 1.6);
      x.at(0.2, y => { y.drop(2.43, 0, 0.4, 0.5, 0.62); y.drop(2.5, 5, 0.12, 0.36); }); x.at(-0.25, y => { y.drop(2.67, 1, 0.32, 0.46, 0.62); y.drop(2.73, 6, 0.1, 0.34); });
      x.wash([[2.45, 560], [2.85, 820], [3.6, 300]], hill(2.45, 0.35, 0.05, 0.75, 0.36), { q: 0.9 });
    });
    spot('dna', 3.6, x => {                                                   // once round the loop, a tick for each of its 37 genes, and back where it began
      for (let k = 0; k < 37; k++) x.at(0.6 * Math.sin(k / 37 * 6.283), y => y.ticks(k * 0.081, 1, 0.001, 0.22, 950 + 250 * Math.sin(k / 37 * 3.1416), 0.01));
      [0, 2, 3, 5, 4, 5, 3, 2].forEach((i, k) => x.at(0.6 * Math.sin(k / 8 * 6.283), y => y.glass(k * 0.375, i, 0.2, 0.6, 0.012))); x.tone(0, -5, 0.28, 0.9, 1.4, 1.1); x.glass(3, 0, 0.2, 0.5);
    });

    /* ============================================================= membrane */
    place('membrane', 'the membrane');
    spot('me', 5, x => { x.wash([[0, x.n(-2)], [0.3, x.n(1)], [0.83, x.n(-3)]], hill(0.02, 0.28, 0, 0.53, 0.13), { k: '' }); [[0.85, 1, 0.55], [2.1, 0.72, 0.5], [3.2, 0.5, 0.42], [4.2, 0.3, 0.4]].forEach(([dt, p, s], k) => { x.thud(dt, 124 + 6 * k, 0.34 * p, 0.16); x.wob(dt + 0.02, k > 1 ? -2 : -3, 0.44 * p, s, 6 + k, 0.09 * p + 0.02); x.wash([[dt, 260], [dt + 0.16, 520], [dt + 0.5, 260]], hill(dt, 0.1, 0, 0.4, 0.2 * p)); }); });     // up, down on it, and thrown up again, each time less
    steps('pump', [
      [2.7, x => {                                                            // three get on; the fare is paid at 1.72; it shuts
        [0.78, 1.09, 1.4].forEach((dt, k) => x.at(-0.3 + 0.3 * k, y => { y.tone(dt - 0.46, [-1, 0, -1][k], 0.08, 0.33, 0, 0.14, { to: [-3, -2, -3][k] }); y.bead(dt, [-3, -2, -3][k], 0.28, 0.2); y.thud(dt, 160, 0.12, 0.08); }));
        x.bead(1.51, 2, 0.16, 0.12); x.glass(1.72, 5, 0.18, 0.6, 0.008); x.ticks(1.72, 2, 0.03, 0.3, 1500, 0.01); x.tone(1.73, -5, 0.28, 0.3, 0.15, 0.5, { to: -3, at: [0.2, 0.8] }); x.thud(2.44, 135, 0.18, 0.16);
      }],
      [2.8, x => {                                                            // it turns: three leave upward, two get on
        x.thud(0.26, 130, 0.34, 0.2); x.tone(0.08, -5, 0.28, 0.3, 0.15, 0.5, { to: 0, at: [0.05, 0.6] }); [0.75, 0.88, 1.01].forEach((dt, k) => x.at(-0.25 + 0.25 * k, y => y.drop(dt, [2, 3, 2][k], 0.24, 0.24, 0.72)));
        [2.05, 2.37].forEach((dt, k) => x.at(k ? 0.3 : -0.3, y => { y.tone(dt - 0.5, k ? 0 : 2, 0.08, 0.36, 0, 0.14, { to: k ? -2 : 0 }); y.bead(dt, k ? -2 : 0, 0.26, 0.24); y.thud(dt, 160, 0.1, 0.08); })); x.tone(1, -5, 0.14, 0.45, 0.5, 0.6);
      }],
      [2.3, x => { x.bead(0.08, 3, 0.12, 0.12); x.thud(0.8, 140, 0.3, 0.18); x.tone(0.2, 0, 0.28, 0.25, 0.3, 0.6, { to: -5, at: [0.05, 0.9] }); [1.34, 1.52].forEach((dt, k) => x.at(k ? 0.25 : -0.25, y => y.drop(dt, 0 - k * 2, 0.32, 0.32, 1.24))); x.tone(1.36, -5, 0.2, 0.15, 0.1, 0.55); x.bead(1.85, -5, 0.16, 0.28); }]     // and back; two drop in
    ]);
    spot('channel', 2.4, x => {                                               // a gate at .1, a rush too thick to count, the gate at 1.66; those that are through spread out
      x.thud(0.1, 170, 0.36, 0.12); x.ticks(0.11, 1, 0.001, 0.36, 1200, 0.014);
      x.wash([[0.12, 420], [0.45, 1200], [1.3, 800], [1.7, 320], [2.2, 260]], [[0.1, 0], [0.32, 0.32], [1.3, 0.34], [1.66, 0.14], [2.2, 0]], { q: 0.8, am: { hz: 23, d: 0.4 } });
      x.ticks(0.14, 44, 1.5, 0.24, 1350, 0.009); x.tone(0.1, -3, 0.3, 0.25, 0.9, 0.6, { to: -2 }); x.tone(0.14, 2, 0.12, 0.25, 0.9, 0.5); x.bub(0.18, 15, 1.4, 2, 8, 0.09);
      x.thud(1.66, 140, 0.38, 0.16); x.bub(1.74, 5, 0.4, 1, 6, 0.05);
    });
    spot('lipid', 2.5, x => {                                                 // one slips past the next, seven times, each a little slower
      x.wob(0, 0, 0.3, 0.6, 6, 0.08); [0, 0.17, 0.37, 0.6, 0.86, 1.15, 1.47].forEach((dt, k) => x.at([[dt, (k - 3) * 0.17 - 0.15], [dt + 0.2, (k - 3) * 0.17 + 0.15]], y => { y.drop(dt + 0.09 + 0.012 * k, [2, 1, 3, 0, 2, 1, 0][k], 0.2 - 0.008 * k, 0.24, k & 1 ? 1.2 : 0.8); }));
      x.tone(0, -5, 0.24, 0.3, 1, 0.9);
    });
    steps('catch', [
      [2.6, x => { for (let k = 0; k < 18; k++) x.at((rand() - 0.5) * 1.4 * (1 - k / 18), y => y.bead(1.94 * Math.pow(k / 17, 0.85), [0, 3, 1, 5, 2, 4, 0, 3, 5, 1, 4, 3, 0, 2, 4, 1, 3, 0][k], 0.1 + 0.007 * k, 0.13)); x.tone(0.2, -5, 0.28, 1.5, 0.15, 0.7); x.tone(0.75, -2, 0.18, 1, 0.2, 0.6); x.tone(1.3, 0, 0.14, 0.55, 0.2, 0.5); }],     // a cage, piece by piece, until it holds
      [2.4, x => { x.tone(0, 0, 0.36, 0.4, 1.1, 0.75, { to: -5, at: [0.1, 1.8], am: { hz: [[0, 3], [2, 7]], d: 0.3 } }); x.tone(0, 3, 0.12, 0.4, 1.1, 0.7, { to: -2, at: [0.1, 1.8] }); x.wash([[0, 760], [1.9, 260]], hill(0, 0.6, 0.65, 1, 0.26), { q: 1.2 }); x.ticks(0.3, 7, 1.2, 0.14, 900, 0.014); [1.62, 1.76, 1.9].forEach((dt, k) => x.bead(dt, 1 - k, 0.13, 0.12)); }],     // the skin bends in, and gives; a collar round its neck
      [3, x => {                                                              // pinched off at .27; the cage falls to pieces; it drifts away
        x.tone(0, -4, 0.2, 0.18, 0.01, 0.12, { to: 0, at: [0.02, 0.26] }); x.drop(0.27, -2, 0.42, 0.36, 0.6); x.thud(0.27, 150, 0.22, 0.12); [6, 4, 5, 3, 4, 2, 3, 1, 2, 0].forEach((i, k) => x.at((k & 1 ? 1 : -1) * (0.15 + 0.06 * k), y => y.bead(0.5 + k * 0.085, i, 0.12 - 0.006 * k, 0.12)));
        x.at([[0.6, 0], [2.7, 0.5]], y => { y.wob(0.66, -5, 0.3, 2, 2.6, 0.05); y.tone(0.66, 0, 0.12, 0.5, 0.6, 1.1); });
      }]
    ]);

    /* ============================================================= lysosome: timed to micro-move.js, as the skeleton */
    place('lysosome', 'the lysosome');
    spot('me', 1.7, x => { x.ticks(0, 9, 0.62, 0.2, 1300, 0.01); x.tone(0, 0, 0.16, 0.3, 0.2, 0.2, { to: 1 }); x.wob(0.63, 0, 0.36, 0.8, 6.4, 0.07); x.tone(0.63, 0, 0.24, 0.04, 0.1, 0.65, { to: -3, at: [0.02, 0.6] }); });     // it fizzes on the skin of his drop; at .63 he is off
    steps('worn', [
      [3.3, x => { x.at([[0, 0], [0.7, -0.7], [1.4, 0], [2.1, 0.7], [2.8, 0]], y => { y.tone(0.1, 0, 0.26, 0.6, 1.5, 0.7, { to: 2, at: [0.2, 2.5] }); y.tone(0.15, 3, 0.16, 0.6, 1.45, 0.65, { to: 5, at: [0.2, 2.45] }); y.wash([[0.1, 300], [2.2, 700], [2.9, 400]], hill(0.1, 0.9, 0.9, 0.9, 0.18)); y.bub(0.4, 10, 2, 2, 7, 0.09); }); x.drop(2.8, -2, 0.32, 0.4, 0.7); }],     // a double skin, round it, and closed at 2.8
      [3.2, x => {                                                            // it touches at .96; the two open into each other, and it slides in
        x.at([[0, 0.4], [0.96, 0.1]], y => y.tone(0, -2, 0.2, 0.5, 0.2, 0.3, { to: -3, at: [0.1, 0.9] })); x.thud(0.96, 128, 0.46, 0.22); x.drop(1.04, 0, 0.3, 0.34, 0.6);
        x.at([[1.2, 0.2], [2.8, -0.2]], y => { y.tone(1.2, 0, 0.3, 0.4, 0.6, 0.9, { to: -5, at: [0.2, 1.7] }); y.wash([[1.1, 900], [2.9, 240]], hill(1.1, 0.35, 0.5, 1, 0.3), { q: 1 }); }); x.bub(2.1, 7, 0.8, 0, 7, 0.1, true);
      }],
      [3.6, x => {                                                            // first the skin, then piece after piece, cut smaller and smaller
        [0.3, 0.55, 0.85].forEach((dt, k) => { x.ticks(dt, 2, 0.03, 0.5, 1100, 0.014); x.bead(dt, [2, 0, 1][k], 0.2, 0.14); });
        for (let k = 0; k < 24; k++) x.at((rand() - 0.5) * 1.1, y => y.bead(0.7 + 2.5 * Math.pow(k / 23, 0.95), 8 - Math.floor(k * 0.45) + Math.floor(rand() * 3), 0.3 * (1 - k * 0.026), 0.1)); x.ticks(0.6, 28, 2.6, 0.4, 1250, 0.012);
        x.tone(0, 0, 0.2, 0.5, 1.3, 1.6, { to: -4, at: [0.3, 3] }); x.wash([[0, 900], [3.3, 300]], hill(0, 0.5, 1.2, 1.6, 0.16), { am: { hz: 15, d: 0.5 } });
      }],
      [3.7, x => {                                                            // through the gates and out again, one by one; at 3.1 they are something whole
        [0, 3, 2, 5, 3, 1, 4, 2, 6].forEach((i, k) => x.at((k & 1 ? 1 : -1) * 0.08 * (k + 1), y => { y.ticks(0.42 + k * 0.23, 1, 0.001, 0.26, 1150, 0.012); y.drop(0.44 + k * 0.23 + (k % 3) * 0.03, i, 0.2 - 0.008 * k, 0.3); }));
        x.tone(0.1, -4, 0.28, 1.4, 0.9, 1.1); x.tone(1.2, -2, 0.2, 1.1, 0.6, 0.8); x.tone(2, 0, 0.17, 0.8, 0.3, 0.6); x.bead(3.08, 0, 0.2, 0.36); x.glass(3.1, 5, 0.09, 0.5);
      }]
    ]);
    spot('enzyme', 3.5, x => { for (let k = 0; k < 19; k++) { const dt = 0.05 + k * 0.164 + (k % 3 === 2 ? 0.035 : 0); x.at([-0.5, 0.1, 0.5][k % 3], y => { y.ticks(dt, 2, 0.03, 0.32, [1100, 1300, 1500][k % 3], 0.012); y.bead(dt, [0, 3, 2, 5, 3, 1, 4, 2, 0, 3, 5, 1, 2, 4, 0, 3, 1, 2, 0][k], 0.15, 0.11); }); } x.tone(0, -5, 0.26, 0.7, 1.5, 1.1); });     // each cuts at its own
    spot('pump', 3.4, x => {                                                  // three strokes, and one after another they are pushed in
      x.wash([[0.05, 260], [0.6, 520], [2.6, 300]], hill(0.05, 0.5, 1.2, 0.9, 0.12), { q: 1.2 }); [0.55, 1.23, 1.91].forEach(dt => { x.tone(dt, -5, 0.3, 0.26, 0.04, 0.4, { to: -3, at: [0, 0.3] }); x.thud(dt + 0.3, 145, 0.18, 0.1); });
      for (let k = 0; k < 10; k++) x.at(k & 1 ? 0.2 : -0.2, y => y.drop(0.78 + k * 0.19, [1, 3, 2, 1, 4, 2, 3, 1, 2, 0][k], 0.22, 0.26, 1.18));
    });
    spot('out', 3.5, x => {                                                   // sugar, fat, amino acids: out they go, and what is cut next takes their place
      for (let k = 0; k < 8; k++) x.at([[0.3 + k * 0.23, 0], [0.7 + k * 0.23, [-0.2, 0.3, 0.6][k % 3]]], y => { y.ticks(0.32 + k * 0.23, 1, 0.001, 0.26, 1150, 0.012); y.drop(0.34 + k * 0.23, [0, 2, 1, 3, 2, 0, 1, 3][k], 0.26 - 0.014 * k, 0.32); });
      x.tone(0.2, -5, 0.26, 0.7, 1, 1.2); x.at(-0.4, y => [2, 0, 1, 3, 1].forEach((i, k) => y.bead(2.35 + k * 0.17, i, 0.12, 0.14)));
    });

    /* ============================================================= skeleton */
    place('skeleton', 'the microtubule');
    const foot = (x, dt, i, p) => { x.bead(dt, i, p, 0.12); x.thud(dt, 165, p * 0.7, 0.09); };
    spot('me', 1.5, x => x.at([[0, -0.35], [1.2, 0.35]], y => { for (let k = 0; k < 7; k++) foot(y, k * 0.165, k & 1 ? 0 : -2, 0.18); y.wob(0.02, -3, 0.24, 1.2, 3, 0.05); }));     // on its back, step, step
    steps('kinesin', [
      [1.9, x => { foot(x, 0.36, -2, 0.16); x.at([[0.4, 0.5], [0.9, 0.1]], y => y.tone(0.4, 4, 0.1, 0.4, 0, 0.12, { to: 2 })); x.glass(0.88, 5, 0.2, 0.5, 0.008); x.bead(0.9, 0, 0.26, 0.16); x.tone(0.94, -5, 0.2, 0.4, 0.1, 0.42, { to: -4 }); x.ticks(1, 5, 0.45, 0.2, 1100, 0.014); }],     // both feet down; ATP lands at .9, and the spring is wound
      [1.8, x => { x.at([[0, -0.6], [1.4, 0.5]], y => { y.wash([[0, 280], [0.8, 1200], [1.42, 400]], hill(0, 0.75, 0, 0.68, 0.38), { q: 1.1 }); y.tone(0, -3, 0.26, 0.6, 0.1, 0.72, { to: 2, at: [0.1, 1.2] }); }); x.at(0.35, y => { foot(y, 1.4, 0, 0.34); y.bead(1.53, 0, 0.12, 0.12); }); }],     // over, and down at 1.4
      [1.9, x => { x.bead(0.04, 4, 0.13, 0.14); x.tone(0, -5, 0.38, 0.5, 0.4, 0.75, { to: -3, at: [0.1, 1.15] }); x.wash([[0, 220], [0.9, 480], [1.5, 240]], hill(0, 0.75, 0.05, 0.65, 0.28), { q: 1 }); x.thud(1.12, 118, 0.34, 0.26); x.wob(1.14, 0, 0.13, 0.6, 4, 0.04); x.bead(1.14, 3, 0.12, 0.2); }]     // the load comes after
    ]);
    spot('dynein', 2.9, x => x.at([[0, 0.6], [2.6, -0.6]], y => { [0, 0.24, 0.62, 0.8, 0.96, 1.36, 1.6, 1.74, 2.12, 2.44].forEach((dt, k) => foot(y, dt, [3, 1, 2, 0, 2, 1, -1, 0, -1, -2][k], 0.22)); y.tone(0, 0, 0.12, 0.5, 1.3, 0.9, { to: -5, at: [0.2, 2.4] }); }));     // back the other way, never two steps alike
    spot('cargo', 3.3, x => {                                                 // the old load drifts off, the next one comes, and hangs from it at 2.5: heavy, and it swings
      x.at([[0, 0], [1.2, -0.6]], y => { y.tone(0, 0, 0.2, 0.25, 0.3, 0.7, { to: -4, at: [0.1, 1.1] }); y.drop(0.04, 3, 0.16, 0.24, 1.2); });
      x.at([[0.9, 0.7], [2.4, 0]], y => { y.tone(0.9, -2, 0.22, 0.7, 0.4, 0.5, { to: -5, at: [0.1, 1.5] }); y.wash([[0.9, 260], [1.7, 520], [2.5, 280]], hill(0.9, 0.8, 0.1, 0.7, 0.16), { q: 1.2 }); });
      x.thud(2.48, 108, 0.6, 0.32); x.wob(2.5, -5, 0.42, 0.72, 4.2, 0.08); x.tone(2.5, 0, 0.1, 0.04, 0.05, 0.6, { w: 'triangle', lp: 900 });
    });
    spot('track', 4.2, x => {                                                 // it opens at .4 and turns: the inside of a pipe, the air of it, tuned; closed again by 3.9
      x.ticks(0.3, 5, 0.5, 0.2, 1000, 0.014); [[-3, 0.5], [2, 0.34], [5, 0.2], [7, 0.12]].forEach(([i, p]) => { const h = x.n(i); x.wash([[0.3, h * 0.97], [1.5, h], [3.9, h * 0.985]], hill(0.32, 1.1, 1.1, 1.5, p * 3), { q: 26 }); });
      x.tone(0.1, -3, 0.18, 1.2, 1.1, 1.4); for (let k = 0; k < 13; k++) x.at(0.6 * Math.sin(k / 13 * 6.283), y => y.ticks(1.1 + k * 0.13, 1, 0.001, 0.16, 1200, 0.012)); x.thud(3.8, 150, 0.12, 0.14);
    });
    spot('tip', 4.6, x => {                                                   // it falls apart, faster and faster, to 2; then it is built again, piece on piece
      for (let k = 0; k < 20; k++) x.at((k % 3 - 1) * 0.5, y => y.bead(0.46 + 1.5 * Math.pow(k / 19, 0.72), 6 - Math.round(k * 0.45) - (k & 1), 0.12 + 0.004 * k, 0.12));
      x.tone(0.1, 0, 0.24, 0.7, 0.7, 0.9, { to: -5, at: [0.4, 1.9] }); x.wash([[0.4, 1000], [2, 280]], [[0.4, 0], [1.4, 0.16], [1.9, 0.28], [2.4, 0]]); x.thud(1.98, 132, 0.26, 0.2);
      for (let k = 0; k < 11; k++) x.at((k % 3 - 1) * 0.3, y => y.bead(2.66 + 1.7 * eased((k + 0.5) / 11), [-2, 0, -1, 1, 0, 2, 1, 3, 2, 0, 3][k], 0.2, 0.18)); x.tone(2.1, -5, 0.24, 1.2, 0.45, 0.8);
    });

    /* ================================================================= water, proton: timed to micro-bang.js */
    place('water', 'one water molecule');
    spot('me', 4.6, x => {                                                    // he climbs on and holds tight; it shakes him, and at the end he slides off
      x.drop(0, 3, 0.2, 0.2); x.thud(0.55, 170, 0.34, 0.2); x.drop(0.57, 5, 0.26, 0.3); for (let k = 0; k < 9; k++) x.at((k & 1 ? 0.3 : -0.3), y => y.wob(0.9 + k * 0.33 + rand() * 0.06, [0, 2, 1, 3, 0, 2, 4, 1, 0][k], 0.17, 0.26, 9, 0.05));
      x.tone(4.05, 3, 0.2, 0.08, 0, 0.36, { to: -2 });
    });
    spot('oxygen', 2.4, x => {                                                // once round, quickest in the middle, and it settles
      x.wash([[0, 260], [0.95, 1150], [1.8, 300]], hill(0, 0.95, 0, 0.95, 0.42), { q: 0.9 }); x.at([[0, 0], [0.5, -0.6], [0.95, 0], [1.4, 0.6], [1.9, 0]], y => { y.tone(0, 0, 0.26, 0.8, 0.2, 0.9, { to: 5, at: [0.2, 1.1] }); y.tone(0, 3, 0.12, 0.8, 0.2, 0.9, { to: 8, at: [0.2, 1.1] }); });
      x.drop(1.82, 5, 0.24, 0.4); x.glass(1.84, 8, 0.1, 0.5);
    });
    spot('bond', 3.3, x => {                                                  // pulled out until it lets go, and then it takes hold again by itself
      for (let k = 0; k < 6; k++) x.at(0.35, y => y.bead(0.04 + k * 0.085, k, 0.13 + 0.015 * k, 0.1)); x.tone(0, -2, 0.24, 0.4, 0.05, 0.16, { to: 3, at: [0, 0.54] });
      x.ticks(0.56, 2, 0.02, 0.5, 1500, 0.012); x.drop(0.58, 7, 0.34, 0.3, 0.6); x.wob(0.6, 0, 0.16, 0.8, 7, 0.05);
      for (let k = 0; k < 5; k++) x.at(0.35, y => y.bead(2.3 + k * 0.09, 5 - k, 0.12, 0.12)); x.drop(2.78, 0, 0.26, 0.34);
    });
    place('proton', 'inside a hydrogen atom');
    spot('me', 1.3, x => { x.wash([[0.1, 700], [0.34, 1500]], hill(0.1, 0.24, 0, 0.06, 0.2), { q: 2 }); x.ticks(0.42, 1, 0.001, 1, 1500, 0.014); x.thud(0.42, 230, 0.26, 0.09); x.drop(0.5, 8, 0.14, 0.2); });      // the strap, out and back
    spot('proton', 1.8, x => { x.thud(0, 196, 0.4, 0.2); x.glass(0.01, 5, 0.34, 1.2); x.glass(0.03, 9, 0.13, 0.9); for (const [i, p] of [[0, 0.3], [2, 0.14]]) x.wob(0.03, i, p, 1.3, 11, 0.02); });      // very small, very hard, very full
    /** the press, as long as COUNT: he lands on it at .34, the count, the hammer lets go at 1.18 and meets the chisel at 1.34; and after that nothing at all */
    def('proton.button', 'him', 1, 2.3, recipe(4, 3000, x => {
      x.tone(0, 5, 0.12, 0.14, 0, 0.16, { to: 9 }); x.thud(0.34, 120, 0.8, 0.22); x.ticks(0.35, 2, 0.03, 1.4, 1100, 0.016); x.thud(0.4, 74, 0.7, 0.3);
      for (const m of [1, 1.006, 2.01]) x.wash([[0.4, 55 * m], [1.18, 110 * m], [1.34, 123 * m]], [[0.4, 0], [0.7, 0.16 / m], [1.18, 0.5 / m], [1.32, 0.56 / m], [1.36, 0]], { k: '', w: 'triangle' });      // what it is all plugged into
      for (const dt of [0.78, 1.02]) { x.bead(dt, 14, 0.4, 0.09); x.bead(dt, 19, 0.16, 0.07); }
      x.ticks(1.18, 1, 0.001, 0.8, 900, 0.012); x.wash([[1.18, 420], [1.34, 1300]], [[1.18, 0], [1.32, 0.4], [1.35, 0]], { q: 1 });
      x.ticks(1.34, 1, 0.001, 1.6, 2300, 0.01); x.glass(1.34, 17, 0.5, 0.5, 0.003); x.glass(1.34, 21, 0.2, 0.34, 0.003); x.glass(1.46, 21, 0.07, 0.2, 0.003);
    }));
    group.push('proton.button');

    /* ---- and off it goes. boom: a floor that drops away under a crack, and a roar that goes on closing; through a soft
       wall, so that it is large without being high. far: heard from outside, or through a wall */
    const WALL = new Float32Array(1025).map((q, i) => Math.tanh(2.6 * (i / 512 - 1)));
    function loud(c, v, g, fn) { const inn = amp(c, g), w = c.createWaveShaper(), hp = bq(c, 'highpass', 34, -3); w.curve = WALL; inn.connect(w); w.connect(hp); hp.connect(v.out); return fn({ out: inn, src: v.src }); }
    function boom(c, w, t, dt, p, len, r) {
      const at = (pts, k) => pts.map(([s, g]) => [dt + s, g * (k || 1)]);
      return Math.max(
        N(c, w, t, { k: 'white', f: 'lowpass', f0: 5200, f1: 700, a: 0.002, p: p * 0.75, d: 0.12, dt }),
        T(c, w, t, { f0: 132 * r, f1: 34 * r, g: 0.5, a: 0.006, p: p * 1.15, d: len * 0.62, dt }), T(c, w, t, { w: 'triangle', f0: 236 * r, f1: 58 * r, g: 0.34, a: 0.005, p: p * 0.5, d: len * 0.4, dt }),
        Sw(c, w, t, { r, k: 'brown', f: 'lowpass', q: 0.6, hz: at([[0, 1900], [0.16, 900], [0.7, 340], [len, 130]]), g: at([[0, 0], [0.012, 1.25], [0.14, 1], [0.5, 0.6], [len * 0.6, 0.26], [len, 0]], p) }),
        Sw(c, w, t, { r, k: 'pink', f: 'lowpass', q: 0.5, hz: at([[0, 4200], [0.1, 1700], [0.6, 520], [len * 0.8, 180]]), g: at([[0, 0], [0.006, 0.9], [0.09, 0.45], [0.45, 0.17], [len * 0.8, 0]], p) }));
    }
    /** what comes down: n small hard things in span s, fewer and fewer; the odd one rings */
    function rubble(c, v, t, dt, n, span, p, lo, hi) {
      let end = t; for (let k = 0; k < n; k++) { const s = dt + span * Math.pow((k + rand() * 0.8) / n, 1.5), h = lo * Math.pow(hi / lo, rand()), q = p * (0.4 + 0.6 * rand()) * (1 - 0.5 * k / n), out = c.createStereoPanner ? c.createStereoPanner() : amp(c, 1); if (out.pan) out.pan.value = (rand() - 0.5) * 1.3; out.connect(v.out); const w = { out, src: v.src };
        end = Math.max(end, k % 4 === 1 ? Rg(c, w, t, { f: h * 1.4, a: 0.002, p: q * 0.6, d: 0.26, dt: s, parts: [[1, 1, 1], [2.32, 0.5, 0.6], [3.9, 0.25, 0.4]] }) : N(c, w, t, { k: 'white', f: 'bandpass', f0: h, q: 3.5, a: 0.001, p: q * 1.6, d: 0.035, dt: s })); }
      return end;
    }
    /** once: air, a rasp on it, and the chest */
    const hem = (c, v, t, dt, p, h) => Math.max(N(c, v, t, { k: 'pink', f: 'bandpass', f0: 1350 * h, f1: 760 * h, q: 1.6, a: 0.008, p: p * 1.7, d: 0.15, dt }), Sw(c, v, t, { w: 'sawtooth', lp: 1150, am: { hz: 38, d: 0.7 }, hz: [[dt, 236 * h], [dt + 0.05, 212 * h], [dt + 0.17, 138 * h]], g: [[dt, 0], [dt + 0.014, p * 0.8], [dt + 0.07, p * 0.42], [dt + 0.18, 0]] }), T(c, v, t, { f0: 172 * h, f1: 98 * h, g: 0.1, a: 0.006, p: p * 0.8, d: 0.14, dt }));
    /** what an ear does afterward */
    const ringing = (c, v, t, a, b, d, p) => Math.max(...[2637, 2643].map(h => Sw(c, v, t, { hz: [[a, h], [d, h]], g: [[a, 0], [b, p], [b + (d - b) * 0.45, p * 0.6], [d, 0]] })));
    group = CATALOGUE.find(q => q[1][0] === 'amb.micro')[1];
    def('micro.bang', 'him', 1, 7.7, (c, v, t, o, r) => {
      const run = [[0, 9000], [1.1, 7000], [1.6, 1700], [2.1, 760], [2.8, 380], [3.1, 300]], far = bq(c, 'lowpass', 9000, -3), one = amp(c, 1); far.connect(one); one.connect(v.out);      // and it gets smaller and smaller round them
      far.frequency.setValueAtTime(run[0][1], t); for (const [s, h] of run.slice(1)) far.frequency.exponentialRampToValueAtTime(h, t + s); one.gain.setValueAtTime(1, t + 1.1); one.gain.linearRampToValueAtTime(0.5, t + 2.6); one.gain.linearRampToValueAtTime(0.12, t + 3.12);
      const w = { out: far, src: v.src };
      let end = loud(c, w, 0.62, q => Math.max(boom(c, q, t, 0, 1, 3.4, r), Sw(c, q, t, { r, k: 'brown', f: 'lowpass', q: 1, hz: [[0.6, 210], [3.3, 150]], g: [[0.5, 0], [1.2, 0.5], [2.6, 0.45], [3.35, 0]] })));
      end = Math.max(end, rubble(c, w, t, 0.3, 14, 1.1, 0.1, 700, 2600), Sw(c, w, t, { hz: [[0.2, 420], [0.95, 1240]], g: [[0.2, 0], [0.32, 0.07], [0.8, 0.03], [0.98, 0]], am: { hz: 13, d: 0.6 } }));                     // his drop, going
      for (let k = 0; k < 4; k++) { const s = 1.12 + k * 0.42; end = Math.max(end, Sw(c, v, t, { r, k: 'pink', f: 'bandpass', q: 0.9, hz: [[s, 1500 - k * 230], [s + 0.36, 330 - k * 40]], g: [[s, 0], [s + 0.09, 0.2 - k * 0.028], [s + 0.4, 0]] }), T(c, v, t, { f0: 150 - k * 12, f1: 70 - k * 4, g: 0.2, a: 0.012, p: 0.22 - k * 0.03, d: 0.34, dt: s })); }      // a place at a time
      end = Math.max(end, Gr(c, v, t, { n: 7, span: 0.15, f0: 2900, q: 9, p: 0.1, gd: 0.016, dt: 3.39 }));                                                        // the glass on the wall
      end = Math.max(end, loud(c, v, 0.62, q => boom(c, q, t, 3.55, 1, 2, r)), rubble(c, v, t, 3.72, 26, 1.5, 0.17, 900, 4200));
      end = Math.max(end, ringing(c, v, t, 4.1, 4.9, 6.9, 0.034), Sw(c, v, t, { r, k: 'pink', f: 'highpass', q: 0.4, hz: [[4.7, 2600], [6.8, 2200]], g: [[4.7, 0], [5.1, 0.014], [6.3, 0.01], [6.9, 0]] }));
      end = Math.max(end, N(c, v, t, { k: 'white', f: 'bandpass', f0: 1700, q: 2.4, a: 0.001, p: 0.24, d: 0.03, dt: 5.49 }), T(c, v, t, { f0: 330, f1: 196, g: 0.05, a: 0.002, p: 0.13, d: 0.07, dt: 5.49 }));                         // the goggles, up
      for (const s of [6.1, 6.34]) end = Math.max(end, T(c, v, t, { f0: 1180, f1: 980, g: 0.02, a: 0.001, p: 0.1, d: 0.035, dt: s }));                               // two blinks
      return Math.max(end, hem(c, v, t, 6.68, 0.32, 1.04), hem(c, v, t, 6.92, 0.27, 0.95));
    });
    def('micro.bang.short', 'him', 1, 1.8, (c, v, t, o, r) => Math.max(loud(c, v, 0.5, q => boom(c, q, t, 0, 1, 1.4, r)), rubble(c, v, t, 0.25, 12, 0.9, 0.12, 900, 3800)));
    /* its three pictures are 1.6 s each: the hammer comes down, it stands in the lab, and he */
    def('micro.bang.still', 'him', 1, 4.4, (c, v, t, o, r) => Math.max(
      Rg(c, v, t, { f: 2093, a: 0.002, p: 0.12, d: 0.5, parts: [[1, 1, 1], [2.76, 0.4, 0.5]] }), N(c, v, t, { k: 'white', f: 'bandpass', f0: 2300, q: 2, a: 0.001, p: 0.3, d: 0.03 }),
      loud(c, v, 0.6, q => boom(c, q, t, 1.6, 1, 1.7, r)), rubble(c, v, t, 1.85, 16, 1, 0.13, 900, 3800), hem(c, v, t, 3.5, 0.3, 1.04), hem(c, v, t, 3.76, 0.25, 0.95)));
    group.push('micro.bang', 'micro.bang.short', 'micro.bang.still');

    /* ================================================================= atom: timed to micro-atom.js */
    place('atom', 'the atom');
    spot('me', 2.4, x => {                                                    // through the middle of nothing: down, very far, and up again on the other side
      for (const det of [-5, 5]) x.tone(0, 6, 0.24, 0.35, 0.9, 1, { to: 1, at: [0, 1.1], det }); x.tone(0.9, 1, 0.2, 0.3, 0.3, 0.8, { to: 4, at: [0.1, 0.9] });
      x.wash([[0, 700], [1.1, 230], [2.2, 460]], hill(0, 0.6, 0.6, 1, 0.3), { q: 0.8 });
    });
    spot('electrons', 3.3, x => {                                             // the whole cloud runs together, and at .32 it is here; from 1.35 on it is everywhere again, very soft
      x.wash([[0, 260], [0.3, 900], [0.42, 500]], hill(0, 0.28, 0, 0.2, 0.3)); x.at([[0, -0.7], [0.32, 0]], y => y.tone(0, 8, 0.12, 0.26, 0, 0.12, { to: 6 })); x.at([[0, 0.7], [0.32, 0]], y => y.tone(0, 4, 0.12, 0.26, 0, 0.12, { to: 6 }));
      x.drop(0.32, 6, 0.32, 0.7, 0.7); x.glass(0.34, 4, 0.18, 1.1); x.tone(0.36, 1, 0.22, 0.3, 0.7, 1.6);
      for (let k = 0; k < 13; k++) x.at((rand() - 0.5) * 0.14 * (k + 1), y => y.glass(1.35 + 1.15 * Math.pow(k / 12, 0.8) + rand() * 0.06, 5 + Math.floor(rand() * 6), 0.13 - 0.005 * k, 0.7, 0.12)); x.wash([[1.3, 500], [2.2, 800], [3, 420]], hill(1.3, 0.8, 0.1, 0.8, 0.18));
    });
    const twelve = (x, at, p) => at.forEach((dt, k) => x.at((k % 4 - 1.5) * 0.25, y => y.thud(dt, [131, 147, 175, 147][k % 4], p * (1 - 0.03 * k), 0.16)));     // six and six, against each other
    const close = [[1, 0.3, 0], [1, 0.26, 28], [4, 0.24, -14], [4, 0.2, 16], [6, 0.1, 0]];       // held together harder than anything: a close, low, slow beat
    /* { step }: 0 down to it, where it is at 2.15 s; 1 a knock on it, once one is there */
    steps('nucleus', [
      [3.9, x => {
        for (const [i, p, det] of close) x.tone(0, i, p, 2, 0.5, 1.3, { det }); x.wash([[0, 160], [2.1, 460], [3.6, 200]], hill(0, 1.9, 0.3, 1.4, 0.24), { f: 'lowpass', q: -3 });
        twelve(x, [2.14, 2.2, 2.27, 2.35, 2.44, 2.54, 2.65, 2.77, 2.9, 3.04, 3.19, 3.35], 0.17);
      }],
      [1.7, x => { twelve(x, [0, 0.045, 0.1, 0.16, 0.23, 0.31, 0.4, 0.5, 0.61, 0.73, 0.86, 1], 0.2); for (const [i, p, det] of close) x.tone(0, i, p, 0.06, 0.1, 1.3, { det }); }]
    ]);

    /* ================================================================== bed */
    /* a loop written by hand, kept per context: a few bubbles and ticks, far apart, on round its end */
    const LOOPS = new WeakMap();
    function specks(c) {
      if (LOOPS.has(c)) return LOOPS.get(c);
      const sr = 24000, secs = 37, b = c.createBuffer(1, secs * sr, sr), d = b.getChannelData(0), L = d.length;
      const ring = (at, f0, f1, a, s) => { let ph = 0; for (let j = 0, n = Math.floor(s * sr), i = Math.floor(at * sr) % L; j < n; j++) { const u = j / n, e = Math.exp(-6.9 * u) * Math.min(1, j / (0.004 * sr)) * (1 - u); ph += 6.2832 * (f1 + (f0 - f1) * Math.exp(-u * 7)) / sr; d[i] += a * e * Math.sin(ph); if (++i === L) i = 0; } };
      for (let at = 1.2 + rand(); at < secs - 1; at += 2.2 + rand() * 3.6) {
        const f = note(12 + Math.floor(rand() * 7)), a = 0.35 + 0.65 * rand();
        if (rand() < 0.6) { ring(at, f * 0.84, f, 0.2 * a, 0.16); if (rand() < 0.4) ring(at + 0.09 + 0.08 * rand(), f * 1.2, f * 1.4983, 0.12 * a, 0.12); }
        else for (let k = 0, q = at; k < 1 + rand() * 3; k++) { ring(q, 1500, 1350, 0.14 * a, 0.02); q += 0.07 + rand() * 0.12; }
      }
      LOOPS.set(c, b); return b;
    }
    bed('amb.micro', (c, out, L) => {
      const lp = bq(c, 'lowpass', 560, -3), g = amp(c, 0.8);
      lp.connect(g); g.connect(out); lfo(c, 0.055, 0.17, g.gain, L);          // it breathes, once in 18 s
      [[110, 0.2], [110.21, 0.11], [146.83, 0.2], [147.07, 0.1], [220.1, 0.06], [293.8, 0.022]].forEach(([f, k]) => { const o = osc(c, 'sine', f), a = amp(c, k); o.connect(a); a.connect(lp); L.push(o); });
      const n = hiss(c, 'white', L);                                          // F, A and C come and go in it by themselves
      [[174.6, 1], [261.6, 0.7], [440, 0.35]].forEach(([f, k], i) => lfo(c, 0.031 + 0.017 * i, k * 1.1, band(c, n, 'bandpass', f, f / 2.2, k * 1.4, out, i & 1 ? 0.4 : -0.4).g.gain, L));
      const hp = bq(c, 'highpass', 70, -3), w = band(c, hiss(c, 'brown', L), 'lowpass', 300, -3, 0.24, hp);  // the water, slowly to and fro
      hp.connect(out); lfo(c, 0.043, 90, w.f.frequency, L); lfo(c, 0.071, 0.09, w.g.gain, L);
      const s = loopSrc(c, specks(c)), a = amp(c, 0.5);
      s.connect(a); a.connect(out); L.push(s);
    });
  });

  /* a film's sound is as long as the film: a click that skips it, or a new film over it, ends both. The chord
     that takes him home may ring on a little over the pond. */
  const FILMS = ['scope', 'in', 'out', 'follow', 'deep', 'home', 'bang'];
  if (typeof V6.on === 'function') V6.on('transition', e => { if (e && e.kind === 'film') { FILMS.forEach(n => S.hush('micro.' + n, e.phase === 'start' ? 0.1 : n === 'home' ? 1 : n === 'bang' ? 0.5 : 0.25)); if (e.phase === 'start') S.hush('proton.button', 0.06); } });
})();
