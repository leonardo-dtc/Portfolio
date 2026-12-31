'use strict';
/* v6 · dive-scene.js: under the ice (round eight), the place 'water': him in a
   small round submarine, the krill that comes along, the camera, the ruler, and
   the two ways: down through the hole and up again. The water is dive-water.js's,
   the animals those of dive-animals.js and the four files after it, the seven prompts dive-game.js's.

   Rows and meters: everything hangs at a world row (dive.js, y(m)); x = 0 is the
   middle of the frame. `R` is his depth as a row; the submarine's middle is R +
   hang(R): a little lower under the ice, so that 0 m is just below it, and a little
   higher on the floor, so that it stands there.

   AN ANIMAL   V6.dive.animal(id, def), before this file runs. def =
     { from, to    meters between which it can be met (it is made when the frame comes near, and dropped)
       at          meters where it is at home; its home is that row
       len         its length, px (how early it must be there)
       lane        'left' | 'right'  open water on that side of the submarine
                   'cross'           swims through the frame, side to side, again and again (def.speed, px/s, 12)
                   'floor'           stands on something: def.on = a name from water.STANDS, else what is nearest to `at`
                   'ice'             under the ice
       x           0..1 where in its lane (0.5); 'left' and 'right': 0 at the submarine, 1 at the wall
       card        its words: words.water.spots[card] (else its id): the title, the line, the act
       big         true: the krill hides from it and he stares
       side        where its card stands ('top')
       make(api) -> inst }
     api = { id, words, lo, W, H, dir (-1 or 1: the way it should face, or swim), rand (seeded),
             lane: { x0, x1 } (its open water, world px), depth() m, light() 0..1 at its home,
             sub: { x, y } the submarine from its home, px, live     krill: { x, y } the same
             play(name, o)     tell(words)  other words for its card (S.tell)
             lit(x, y, r, k)   the dark opens there this frame, from its home (call it in draw())
             glow(g, x, y, r, hue, k)   water.glow, for lights(): x, y in the frame's px
             scare()           the krill hides, for a while }
     inst = { update(dt, t, near)   every frame (dt 0: a film, or motion off); near: 0..1, 1 beside the submarine
              draw(g, x, y, t)      (x, y): its home in the frame's px. True colours, ink outline: the depth
                                    takes them (water.dark), the lamp gives them back. Nothing random in here:
                                    while the pointer is on it, it is drawn twice (the cream line round it).
                                    What it reads with g.get() is the water, or 0 in that second drawing
              lights(g, x, y, t)    what shines by itself, drawn after the dark
              box() -> { x, y, w, h }   its middle, from its home, and its size, now: what can be clicked
              act()                 the click: a deed of 1 to 3 s, or with motion off a held pose
              gone()                before it is dropped }
     The lamp turns to the animal under the pointer, else to the one that was clicked, for as long as
     its deed lasts, else to the nearest one.
     A second line for the card, words.water.spots[id].more: the click puts it there in place of the
     first, and it is spoken; he leaves, or the animal is out of sight, and the first is back (more(),
     drop()). A finger's first tap opens the card, so it leaves the first line there to be read, and the
     second tap brings the other. It is done in here for all of them, the krill too: an animal does nothing for it.

   WHAT LIES WHERE   Every frame the boxes of all that is over the water are known, in the frame's px: he,
   his depth's plate, the lit card, the corner's button, the two keys, the star, the notes, each animal
   (LIVE[id].r). The krill's waiting places, the ruler's numbers and the notes keep clear of them, and of
   each other. What is new over the water belongs in there too.
     THE CARD of what is lit takes one side as it opens and stands still there. ui.seat() in main.js does that for every place;
   this one only tells it what to keep clear of here (api.keep).
     His depth hangs under him; in a low window it stands over the glass. The keys lie beside
   the corner's button, over the animals for the pointer (hot-near); in a low window one over the other at the right.
     The notes (N.words.water.marks) are read whole or not at all, two at most: marks().

   THE GAME   V6.dive.game(api) -> G, once, when the place is made. api =
     { layer        its own <div> over the picture. The layer lets the pointer through: what is to be clicked
                    needs pointer-events: auto (dive.css)
       words, lo, play(name, o)
       sink(m, done) -> s   go to m meters (not "by"), 1.4 to 3.1 s; done() when he hangs still. Up works too.
                    Motion off: at once. onSink is the same function
       hurry()      the way that is left takes half a second
       lurch(k)     he drops a little and shakes, 0..1: an answer took hold
       puff(x, y, r)  a bubble at a place of the frame       swarm()   krill, a great many, once round him and gone
       at()         meters now          busy()   on the way
       look(on)     true: the visitor may look around, from the ice to the floor; false: the picture is the game's
       again(done)  back up to the ice for another dive
       face(how)    how he takes it: 'think', 'good', 'great', 'miss', 'wave', null (himself)
       free() -> { x, y, w, h }   art px a window may cover without hiding him: beside the submarine, or
                    below it, and below the plate with his depth, on an upright phone. over: true, in a low, narrow window:
                    there is no room beside him, so it is all of the frame }
     G = { show(info), hide(), layout(lo), frame(t, dt), esc() -> true when it closed something,
           key(ev), keyup(ev) -> true when handled }        all optional
     It starts as look(false). With no game there, everything is open at once.

   Also for others:  V6.dive.sub.draw(g, x, y, o), V6.dive.krill.draw(g, x, y, o) (see them).
   For checks:  V6.dive._scene() -> { set(m) (hang there at once), sink(m, done), look(on), state(), frame(g, t, dt) },
   once the place is made. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.dive || !V6.dive.water || !V6.leo) return;
  const N = V6.dive, WA = N.water, { col, clamp, lerp, hash, rng, approach } = V6, P = V6.PAL, TAU = Math.PI * 2;
  const SL = P.slate, PL = P.plum, FL = P.flame, RED = P.groton, TP = P.topic, LY = P.ladder.day, INK = P.ink, CREAM = P.cream;
  const B16 = Float32Array.from(V6.BAYER, v => v / 16), bay = (x, y) => B16[(x & 3) | ((y & 3) << 2)];
  const FLOOR = WA.FLOOR, DOWN = N.y(1000);      // below this row the hull creaks
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const mod = (a, n) => ((a % n) + n) % n;                            // a film's clock can start a hair before 0
  /** where the submarine's middle hangs, from the row of its depth */
  const hang = R => 25 * (1 - smooth(0, 130, R)) - 15 * smooth(FLOOR - 70, FLOOR, R);

  /* ------------------------------------------------------ him, sitting in it
     Only what is over the rim shows: head, shoulders, hands */
  const pose = (d, o) => Object.assign({ d }, o), act = (k, frames, o) => V6.leo.defineAction('dv-' + k, Object.assign({ loop: true, still: 0, blink: true, look: true, frames }, o));
  const GRIP = { an: [[2, 3], [5, 3]], af: [[3, 2], [7, 2]] };
  act('sit', [pose(420, GRIP), pose(420, Object.assign({}, GRIP, { h: [0, 1], fl: 'r1' })), pose(420, Object.assign({}, GRIP, { h: [0, 1], af: [[3, 2], [7, 1]], fl: 'r2' })), pose(420, GRIP)]);
  act('down', [pose(170, Object.assign({}, GRIP, { h: [1, 1], es: [0, 1], fl: 'r2', mouth: 'smile' })), pose(170, Object.assign({}, GRIP, { h: [1, 0], es: [0, 1], fl: 'r1', mouth: 'smile' }))]);
  act('up', [pose(150, { h: [-1, 0], es: [0, -1], ey: 'u', an: [[-2, -1], [-3, -4]], af: [[2, -1], [4, -4]], hn: 'open', hf: 'open', fl: 'r2', mouth: 'open' }), pose(150, { h: [-1, 0], es: [0, -1], ey: 'u', an: [[-2, -1], [-3, -3]], af: [[2, -1], [4, -3]], hn: 'open', hf: 'open', fl: 'r1', mouth: 'open' })]);
  act('point', [pose(300, { an: [[2, 3], [5, 3]], af: [[3, 0], [8, -2]], hf: 'open', mouth: 'smile' }), pose(300, { an: [[2, 3], [5, 3]], af: [[3, 0], [8, -1]], hf: 'open', mouth: 'smile', fl: 'r1' })]);
  act('stare', [pose(400, { h: [1, 0], es: [1, 0], an: [[2, 0], [6, -3]], af: [[3, 0], [8, -3]], hn: 'open', hf: 'open', mouth: 'open' }), pose(400, { h: [1, 0], es: [1, 0], an: [[2, 0], [6, -3]], af: [[3, 0], [8, -3]], hn: 'open', hf: 'open', mouth: 'open', fl: 'r1' })], { blink: false });
  act('wave', [pose(150, { an: [[-2, -2], [-3, -6]], af: [[3, 2], [7, 2]], hn: 'open', mouth: 'smile' }), pose(150, { an: [[-2, -2], [-5, -5]], af: [[3, 2], [7, 2]], hn: 'open', mouth: 'smile', fl: 'r1' })]);
  act('think', [pose(700, { h: [0, 0], es: [0, -1], an: [[2, 3], [5, 3]], af: [[3, 2], [4, -2]] }), pose(700, { h: [0, 1], es: [1, -1], an: [[2, 3], [5, 3]], af: [[3, 2], [4, -1]], fl: 'r1' })], { look: false });
  act('good', [pose(170, { h: [0, -1], an: [[2, 3], [5, 3]], af: [[2, -2], [4, -6]], mouth: 'smile' }), pose(170, { an: [[2, 3], [5, 3]], af: [[2, -1], [4, -5]], mouth: 'smile', fl: 'r1' })]);
  act('great', [pose(130, { b: [0, -1], h: [0, -1], an: [[-2, -2], [-3, -6]], af: [[2, -2], [4, -6]], hn: 'open', hf: 'open', mouth: 'open' }), pose(130, { an: [[-2, -2], [-5, -5]], af: [[2, -2], [6, -5]], hn: 'open', hf: 'open', mouth: 'open', fl: 'r2' })], { blink: false });
  act('miss', [pose(260, { h: [0, 1], ey: 'c', an: [[-1, 0], [1, -4]], af: [[2, 3], [5, 3]] }), pose(260, { h: [1, 1], ey: 'c', an: [[-1, 0], [1, -4]], af: [[2, 3], [5, 3]], fl: 'r1' })], { blink: false, look: false });
  act('duck', [pose(120, { h: [0, 2], ey: 'c', an: [[-1, -1], [0, -6]], af: [[2, -1], [3, -6]] }), pose(120, { h: [1, 2], ey: 'c', an: [[-1, -1], [0, -6]], af: [[2, -1], [3, -6]] })], { blink: false, look: false });
  act('fall', [pose(90, { ln: [[-2, -12], [-5, -10], [-7, -7]], lf: [[2, -12], [5, -10], [7, -8]], fn: 'up', ff: 'up', an: [[-3, -2], [-6, -4]], af: [[3, -2], [6, -5]], hn: 'open', hf: 'open', mouth: 'open', fl: 'r2' }), pose(90, { ln: [[-2, -12], [-3, -9], [-6, -6]], lf: [[2, -12], [6, -11], [8, -7]], fn: 'up', ff: 'up', an: [[-3, 0], [-7, -1]], af: [[3, 0], [7, -1]], hn: 'open', hf: 'open', mouth: 'open', fl: 'r1' })], { blink: false });

  /* ----------------------------------------------------------- the submarine
     46 x 36, its middle at (x, y). o = { f: 1 | -1 the way it faces, turn 0..1 how far from the
     front it is (1: side on), a: where the lamp points (radians), on 0..1, spin: the propeller's
     frame, day 0..1 (how light it is outside), open 0..1 the glass, him(g, x, y): draws him, his
     feet at (x, y), back(g): what is in the ball behind him, ring: a line round it all } */
  const CAB = [TP.rink[0], TP.rink[0], TP.rink[1], TP.rink[1], TP.rink[2], TP.rink[3], LY[4]].map(c => col(c)), ONE = ['.#.', '##.', '.#.', '.#.', '###'];
  const SUB = { w: 46, h: 36, BX: 1, BY: -4, BR: 14, RIM: 4 };
  const pad = new V6.Surface(76, 72), PX = 38, PY = 40;
  /** the lamp's pivot, from the submarine's middle */
  SUB.pivot = (f, turn) => ({ x: Math.round(f * lerp(0, 19, turn)), y: Math.round(lerp(10, 2, turn)) });
  SUB.lamp = (f, turn, a) => { const p = SUB.pivot(f, turn); return { x: p.x + Math.cos(a) * 6, y: p.y + Math.sin(a) * 6 }; };
  function build(s, o) {
    const f = o.f < 0 ? -1 : 1, turn = o.turn === undefined ? 1 : o.turn, X = PX, Y = PY, BR = SUB.BR, bx = X + Math.round(SUB.BX * f * turn), by = Y + SUB.BY, rim = Y + SUB.RIM;
    const rx = lerp(17, 22, turn), ry = 12.4, open = o.open || 0, day = o.day || 0;
    s.clear(0);
    /* the propeller and the fin, behind */
    if (turn > 0.35) {
      const tx = X - f * Math.round(rx + 1), h = [6, 5, 3, 1, 3, 5][mod(o.spin | 0, 6)];
      s.r(Math.min(tx, tx + f * 3), Y + 4, 4, 3, SL[4]); s.hl(Math.min(tx, tx + f * 3), Y + 4, 4, SL[6]);
      s.vl(tx - f, Y + 5 - h, h * 2 + 1, SL[8]); s.vl(tx - f * 2, Y + 5 - Math.max(0, h - 1), Math.max(1, h * 2 - 1), SL[5]); s.p(tx - f, Y + 5, RED[2]);
      for (let j = 0; j < 7; j++) { const w = 3 + Math.round(j * 0.6), x = X - f * 16; s.hl(f > 0 ? x - w : x, Y - 7 + j, w + 1, j < 2 ? RED[4] : j < 5 ? RED[3] : RED[2]); }
    }
    /* the cabin: lit, a little darker toward the foot */
    for (let y = -BR; y <= BR; y++) for (let x = -BR; x <= BR; x++) {
      const d = Math.sqrt(x * x + y * y); if (d > BR - 0.3 || by + y > rim + 6) continue;
      if (open > 0.15 && by + y < rim - 2) continue;
      const k = 3.1 + day * 1.7 - (x * 0.5 + y) / BR * 0.9 - d / BR * 0.9 + bay(x + 64, y + 64) * 0.9;
      s.p(bx + x, by + y, CAB[clamp(Math.floor(k), 0, 6)]);
    }
    s.r(bx - 6, rim - 7, 13, 12, PL[3]); s.hl(bx - 5, rim - 8, 11, PL[4]); s.vl(bx - 6, rim - 7, 9, PL[4]);      // the back of his seat
    if (o.back) o.back(s, bx, by);
    if (o.him) { s.push(0, 0, [0, 0, s.W, rim + 5]); o.him(s, X + Math.round(f * turn) - f, Y + 21); s.pop(); }
    /* the hull: an egg cup round the ball, red over white, lit from the upper left */
    for (let y = -6; y <= 13; y++) {
      const v = (y - 4) / (y < 4 ? 9.6 : ry), hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - v * v)));
      for (let x = -hw; x <= hw; x++) {
        const px = X + x, py = Y + y, dx = px - bx, dy = py - by, lip = rim + Math.round(2.6 * Math.sqrt(Math.max(0, 1 - (dx * dx) / (BR * BR))));
        if (dx * dx + dy * dy < (BR + 0.6) * (BR + 0.6) && py < lip) continue;
        const u = x / rx, q = 3.2 - u * 1.25 - Math.max(0, v) * 1.5 + (y < 0 ? 0.5 : 0) + (bay(px, py) - 0.5) * 0.7, white = v > 0.44 + u * u * -0.12, edge = v > 0.36 + u * u * -0.12 && !white;
        const seam = !white && x === -f * 9 && y > 0;
        s.p(px, py, white ? [SL[4], SL[5], SL[7], SL[8], SL[9]][clamp(Math.floor(q + 1.3), 0, 4)] : edge ? RED[0] : seam ? RED[1] : RED[clamp(Math.floor(q), 0, 4)]);
      }
    }
    /* the lip the glass stands on, with its bolts */
    for (let x = -BR; x <= BR; x++) { const y = rim + Math.round(2.6 * Math.sqrt(Math.max(0, 1 - (x * x) / (BR * BR)))); s.p(bx + x, y, x < 3 ? SL[9] : SL[7]); s.p(bx + x, y + 1, (x + 60) % 5 === 0 ? SL[4] : SL[6]); }
    if (turn > 0.5) ONE.forEach((r, j) => { for (let i = 0; i < 3; i++) if (r[i] === '#') s.p(X - f * 14 + i - 1, Y + 2 + j, P.white); });
    /* the feet it stands on */
    for (const d of [-1, 1]) { const x = X + d * Math.round(rx * 0.46); s.r(x - 1, Y + 14, 2, 2, SL[4]); s.hl(x - 4, Y + 16, 8, SL[6]); s.hl(x - 4, Y + 17, 8, SL[3]); }
    /* the glass: bright toward the light; thrown back on its hinge when it is open */
    const gx = bx - Math.round(f * open * 19), gy = by - Math.round(open * 7);
    for (let i = 0; i < 180; i++) {
      const a = i / 180 * TAU, x = Math.round(gx + Math.cos(a) * BR), y = Math.round(gy + Math.sin(a) * BR);
      if (open < 0.05 ? y > rim : (Math.sin(a) * 0.86 + Math.cos(a) * f * 0.5) > 0.4 || (x - bx) * f > -8) continue;
      s.p(x, y, a > 3.3 && a < 4.9 ? SL[9] : a > 2.6 && a < 5.6 ? SL[7] : TP.rink[2]);
    }
    for (const [x, y] of [[-9, -6], [-8, -7], [-7, -8], [-6, -9], [-9, -5], [-10, -4], [-10, -3], [-4, -10]]) s.p(gx + x, gy + y, LY[5]);
    s.p(gx + 8, gy + 7, TP.rink[3]); s.p(gx + 9, gy + 6, TP.rink[3]);
    if (open < 0.05) { s.r(gx - 4, gy - BR - 1, 9, 2, RED[3]); s.hl(gx - 4, gy - BR - 1, 4, RED[4]); s.hl(gx - 1, gy - BR - 2, 3, SL[7]); }
    /* the lamp, on its arm */
    const p = SUB.pivot(f, turn), lx = X + p.x, ly = Y + p.y, c = Math.cos(o.a || 0), q = Math.sin(o.a || 0);
    if (turn > 0.3) { s.r(lx - 1, ly, 2, 5, SL[5]); s.vl(lx - 1, ly, 5, SL[7]); }
    const disc = (d, r, k) => { const cx = lx + c * d, cy = ly + q * d; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 0.6) s.p(Math.round(cx + x), Math.round(cy + y), k); };
    disc(-1.5, 1, SL[5]); disc(0, 2, SL[6]); disc(1.6, 2, SL[7]); disc(-0.4, 1, SL[8]);
    disc(4, 2, o.on > 0.05 ? TP.rink[3] : SL[4]); disc(4.4, 1, o.on > 0.05 ? LY[5] : SL[5]);
  }
  SUB.draw = function (g, x, y, o) {
    build(pad, o || {});
    const b = pad.buf, W = pad.W, H = pad.H, gx = Math.round(x) - PX, gy = Math.round(y) - PY, ink = col(INK), at = (i, j) => i >= 0 && j >= 0 && i < W && j < H && b[j * W + i];
    const ring = o && o.ring ? col(o.ring) : 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const c = b[j * W + i]; if (c) { g.p(gx + i, gy + j, c); continue; }
      if (at(i + 1, j) || at(i - 1, j) || at(i, j + 1) || at(i, j - 1)) g.p(gx + i, gy + j, ink);
      else if (ring && (at(i + 2, j) || at(i - 2, j) || at(i, j + 2) || at(i, j - 2) || at(i + 1, j + 1) || at(i - 1, j - 1) || at(i + 1, j - 1) || at(i - 1, j + 1))) g.p(gx + i, gy + j, ring);
    }
  };
  N.sub = SUB;

  /* --------------------------------------------------------------- the krill
     o = { f, k: 'swim' | 'dash' | 'back' (on its back), t, glow 0..1, ring } */
  /* K the eye, w and P its glassy back, r the seams between its rings and its shade, g what it ate, l its legs */
  const KP = { P: TP.shared[3], p: TP.shared[2], r: TP.shared[1], w: FL[5], g: TP.research[2], K: P.deep, e: LY[5], l: TP.shared[2], a: TP.shared[3] };
  const KTOP = ['...................a....', '..................a....a', '......pPPp.......a..aaa.', '....pPwwPrwwPPp.a.aa....', '...pPwPrPPrwPPPpKKa.....', '..pPPrPPrPggPPPKKKKp....', '.pPPr.rrpPgggPPKKeKp....', '.pPr....rrpPggPPKKp.....', 'rPpr.....lrrpPPPprr.....'];
  const KLEGS = [['PprP....l..l.rlrlr......', '.r.Pp..l..l..l.l.l......', '....r....l..l.l.l.......'], ['PprP....l..l.rlrlr......', '.r.Pp...l..l.l.l..l.....', '....r...l..l..l.l.l.....'], ['PprP....l..l.rlrlr......', '.r.Pp....l..l.l.l.l.....', '....r.....l..l.l.l......']];
  const KDASH = ['....................a...', '.....pPPPp.........a....', '...pPwwwPPPpp.....a.....', '..pPwPrPPrwwPPp.aa......', '.pPPrPPrPggPPPPKKKaaa...', '.pPr.rrpPggggPKKKKKp....', '.pPr...rrpPPPPKKeKKp....', '.pPPr....rrpPPPKKKr.....', '..rpPpPp..lrlrlrr.......', '...rrpPPp..l.l.l........', '......rrr...............'];
  const KB = KLEGS.map(l => V6.sprite(KTOP.concat(l), KP));
  const KR = { swim: KB.map(s => V6.outlined(s, INK)), dash: V6.outlined(V6.sprite(KDASH, KP), INK), back: KLEGS.map(l => V6.outlined(V6.sprite(KTOP.concat(l).reverse(), KP), INK)) };
  const KRILL = { w: 24, h: 12, draw(g, x, y, o) {
    o = o || {}; const set = KR[o.k] || KR.swim, s = Array.isArray(set) ? set[mod(Math.floor((o.t || 0) * (o.fast ? 15 : 9)), 3)] : set, f = o.f < 0;
    x = Math.round(x) - (s.W >> 1); y = Math.round(y) - (s.H >> 1);
    if (o.ring) for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.blit(s, x + i, y + j, { flip: f, col: o.ring });
    g.blit(s, x, y, { flip: f, map: o.map });
    if (o.glow > 0) for (const [i, j] of [[3, 8], [8, 7], [11, 8], [14, 9]]) { const X = x + (f ? s.W - 1 - i : i), Y = y + (o.k === 'back' ? s.H - 1 - j : j); if (o.glow > 0.6) { g.p(X - 1, Y, TP.rink[2]); g.p(X + 1, Y, TP.rink[2]); } g.p(X, Y, o.glow > 0.3 ? TP.rink[3] : TP.rink[2]); }
  } };
  N.krill = KRILL;

  /* ------------------------------------------------------- bubbles, anywhere */
  const RINGS = [null, [[0, -1], [-1, 0], [1, 0], [0, 1]], [[-1, -2], [0, -2], [1, -2], [-2, -1], [2, -1], [-2, 0], [2, 0], [-2, 1], [2, 1], [-1, 2], [0, 2], [1, 2]], [[-1, -3], [0, -3], [1, -3], [-2, -2], [2, -2], [-3, -1], [3, -1], [-3, 0], [3, 0], [-3, 1], [3, 1], [-2, 2], [2, 2], [-1, 3], [0, 3], [1, 3]]];
  function bubble(g, x, y, r, q) {
    x = Math.round(x); y = Math.round(y);
    const C = WA.LADDER, c = C[clamp(Math.round(q + 1.6), 5, 11)], h = C[clamp(Math.round(q + 3.4), 8, 12)];
    if (r < 1) { g.p(x, y, h); return; }
    for (const [i, j] of RINGS[Math.min(3, r)]) g.p(x + i, y + j, i + j < 0 ? h : c);
    if (r > 1) g.p(x - 1, y - 1, h);
  }

  /* one frame of the water with nothing in it but the submarine (the films) */
  const view = (g, top, t, vy, lamp) => ({ top: Math.round(top), W: g.W, H: g.H, t, dt: 0, vy, lamp, lights: [] });

  /* =============================================================== the place */
  let last = { R: 0, f: 1 };                                   // where he was when he left (for the film up)
  let HERE = null;
  N.place('water', {
    up: 'pond', bed: 'amb.water',
    create(api) {
      const wd = api.words, spotsW = wd.spots || {};
      let lo = null, W = 320, H = 200, mid = 160;
      let R = 0, V = 0, sink = null, cam = 0, camV = 0, top = 0, mode = 'look', shown = false, was = V6.motion, rested = 0, jolt = 0, joltK = 0;
      let fresh = 0, lampA = 0.5, lampOn = 0, reach = 92, f = 1, turn = 1, turning = null, spin = 0, bob = 0, shake = 0, creak = 3;
      let face = null, faceT = 0, mood = '', drive = 0, held = 0, heldT = 0, drag = null, mouse = null, mouseT = 0, silt = -1, floorHit = false, up = false;
      const lead = { v: 0 }, near = { x: 0, y: 0, d: 1e9, id: null, r: null };

      /* ----------------------------------------------------------- him in it */
      const L = V6.leo.make({ outfit: 'base', x: 0, y: 0, facing: 1, look: 'eyes', case: false });
      L.set('dv-sit');
      const S = {
        me: api.spot('me', { side: 'bottom', className: 'hot-near', on: () => { tapped = null; tell('wave', 1.6); api.play('dive.tap'); } }),
        krill: api.spot('krill', { side: 'bottom', className: 'hot-near', on: ev => { K.dash = 0.9; K.shine = 2.6; api.play('dive.krill'); more(S.krill, spotsW.krill, false, ev); } }),
        up: api.spot('up', { side: 'bottom', className: 'hot-near', travel: true, on: () => api.up() }),
        rise: api.spot('rise', { bare: true, className: 'hot-near hot-key', on: () => step(-1) }),
        fall: api.spot('sink', { bare: true, className: 'hot-near hot-key', on: () => step(1) })
      };
      /* the one a finger has tapped last, whose card is open: the next tap on it is its second */
      let tapped = null, finger = false;
      api.layer.addEventListener('pointerdown', e => { finger = e.pointerType === 'touch' || e.pointerType === 'pen'; }, true);
      const pressed = { rise: 0, fall: 0 };
      for (const [k, d] of [['rise', -1], ['fall', 1]]) {
        const e = S[k].el, off = () => { if (pressed[k]) { pressed[k] = 0; if (held === d) { held = 0; } } };
        e.addEventListener('pointerdown', () => { if (!free()) return; pressed[k] = performance.now(); held = d; heldT = 0; });
        for (const n of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) e.addEventListener(n, off);
        e.style.touchAction = 'none';
      }
      /** a card's second line takes the first one's place at the click, and is read out; it is the first again when he comes back (back: true) */
      function more(T, w, back, ev) {
        if (!back) { const first = tapped !== T; tapped = T; if (first && finger && ev && ev.detail > 0) return; }
        if (w && w.more && !!T.more !== !back) { T.more = !back; T.tell({ line: back ? w.line : w.more }, back); }
      }
      /** a mood for a while */
      function tell(k, s) { face = k; faceT = s || 1.5; }
      const free = () => mode === 'look' && !sink;
      const depth = () => clamp(N.m(R), 0, N.FLOOR);
      const subY = r => r + hang(r);

      /* ----------------------------------------------------------- the camera
         He hangs a little over the middle; on the way down it looks ahead */
      const roof = () => lo.top + clamp(Math.round(lo.fh * 0.26), 14, 62);                 // the frame row the ice may come down to
      const aim = () => Math.round(lo.top + lo.fh * (lo.tall ? 0.42 : lo.fh < 100 ? 0.6 : 0.5));
      function topFor(r, ahead) { return clamp(subY(r) + (ahead || 0) - aim(), -roof(), FLOOR - Math.round(H * (lo.tall ? 0.8 : 0.74))); }

      /* ------------------------------------------------------- what lies where
         Boxes in the frame's px. The animals, the notes, the cards, the keys, the krill and the
         number of his depth all want the water round him: each looks here before it takes a place */
      const rect = () => ({ x0: 0, y0: 0, x1: -1, y1: -1 }), put = (r, x0, y0, x1, y1) => { r.x0 = x0; r.y0 = y0; r.x1 = x1; r.y1 = y1; return r; }, none = r => put(r, 0, 0, -1, -1);
      const meets = (a, b, m) => b.x1 >= b.x0 && a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.y0 < b.y1 + m && a.y1 > b.y0 - m;
      const HIM = rect(), TAG = rect(), CARD = rect(), CORNER = rect(), KEY = { rise: rect(), fall: rect() }, STAR = rect();
      const low = () => lo.fh < 100;                                       // a window with hardly any height: him, the animals, and what he needs
      const wide = () => Math.max(1, W / 320);                            // more water beside him, and the animals are farther out in it
      let cornerEl = null, cornerWas = '';
      /** the button that leads back to the game, dive-game.js's: measured when its word or the frame changes; the two keys go by it */
      function corner() {
        cornerEl = cornerEl || box.querySelector('.dive-corner');
        const now = cornerEl && !cornerEl.hidden ? cornerEl.textContent : '-'; if (now === cornerWas) return; cornerWas = now;
        const p = lo.px, e = now === '-' ? { offsetLeft: 16, offsetTop: H * p - 54, offsetWidth: 86, offsetHeight: 36 } : cornerEl;
        put(CORNER, Math.floor(e.offsetLeft / p), Math.floor(e.offsetTop / p), Math.ceil((e.offsetLeft + e.offsetWidth) / p), Math.ceil((e.offsetTop + e.offsetHeight) / p));
        /* the two keys stand beside it, in the lowest row, where no animal has its home; where it leaves them no room beside him, at the
           other side, one over the other at the ruler */
        const q = Math.max(18, touch()), h = q >> 1, x = CORNER.x1 + 3 + h, y = Math.min(H - 9, CORNER.y1 - 9), left = lo.tall || x + q + 2 + h < mid - 28 || Math.max(aim(), Math.round(H * 0.74)) + 36 < y - 9;
        seat(KEY.rise, left ? x : W - 8 - h, left ? y : y - q - 2, q); seat(KEY.fall, left ? x + q + 2 : W - 8 - h, y, q);
      }
      const seat = (r, x, y, q) => { r.x = x; r.y = y; put(r, x - (q >> 1), y - (q >> 1), x + (q >> 1), y + (q >> 1)); };

      /* ----------------------------------------------------------- the sinking
         slow at first, a long glide, slow at the end: EASE is that speed, summed up */
      const EASE = (() => { const a = [0]; let s = 0; for (let i = 1; i <= 128; i++) { const u = (i - 0.5) / 128; s += smooth(0, 0.42, u) * (1 - smooth(0.62, 1, u) * 0.985) + 0.012; a.push(s); } return a.map(v => v / s); })();
      const eased = u => { const x = clamp(u, 0, 1) * 128, i = Math.min(127, Math.floor(x)); return lerp(EASE[i], EASE[i + 1], x - i); };
      function go(m, done, quick) {
        m = clamp(+m || 0, 0, N.FLOOR);
        const to = N.y(m), d = Math.abs(to - R);
        V = 0; held = 0; drag = null; rested = 0;
        if (!V6.motion || d < 0.5) { R = to; sink = null; settle(); land(true); if (done) setTimeout(done, 0); return 0; }
        const T = quick || clamp(1.2 + 2.4 * Math.sqrt(d / FLOOR), 1.4, 3.1);
        if (sink && sink.done) { const fn = sink.done; setTimeout(fn, 0); }
        sink = { from: R, to, t: 0, T, done, dir: Math.sign(to - R), k: 1, fast: 1 };
        api.play(sink.dir > 0 ? 'dive.sink' : 'dive.rise', { rate: clamp(3.2 / T, 0.75, 1.9) });
        for (let i = 0; i < 14; i++) puff((hash(i, 7, 3) - 0.5) * 34, 10, i % 3);
        return T;
      }
      /** the rest of the way in half a second: somebody is already on to the next thing */
      function hurry() { if (sink && sink.dir) sink.fast = Math.max(sink.fast, (sink.T - sink.t) / 0.42); }
      /** an answer took hold of the line: he drops, comes back up on it, and shakes */
      function lurch(k) { if (!V6.motion) return; shake = Math.max(shake, k); jolt = 0.001; joltK = k; }
      function settle() { cam = topFor(R); camV = 0; lead.v = 0; top = Math.round(cam); }
      function step(d) { if (!free()) return; if (!V6.motion) { R = clamp(R + d * Math.round(H * 0.42), 0, FLOOR); settle(); land(); } else if (Math.abs(V) < 60) V = d * 120; }

      /* --------------------------------------------------------------- bubbles */
      const BUB = [];
      function puff(x, y, r, vx) { if (BUB.length < 130 && V6.motion) BUB.push({ x, y: subY(R) + y, r: r === undefined ? (Math.random() * 3) | 0 : r, v: 26 + Math.random() * 26 + (r || 0) * 5, p: Math.random() * 7, vx: vx || 0, t: 0 }); }
      function bubbles(g, dt) {
        for (let i = BUB.length - 1; i >= 0; i--) {
          const b = BUB[i]; b.t += dt; b.y -= b.v * dt; b.x += b.vx * dt; b.vx *= 1 - 2 * dt;
          const y = b.y - top, x = mid + b.x + Math.sin(b.t * 5 + b.p) * (1 + b.r * 0.5);
          if (y < -8 || b.t > 6 || b.y < WA.under(b.x) + 2) { BUB.splice(i, 1); continue; }
          if (y < H + 6) bubble(g, x, y, b.r, WA.level(b.y));
        }
      }

      /* ------------------------------------------------------------- the krill */
      const K = { x: 40, y: 6, vx: 0, vy: 0, f: -1, dash: 0, shine: 0, hide: 0, calm: 0, t: 0, back: false }, PLACE = rect(), at = { x: 0, y: 0, i: 0, id: null };
      /* where it may wait beside an animal, from the submarine: [1: on that side, -1: on the other; across, down]. The first
         is on the way to the animal, the next over its back; then over the glass, and behind him */
      const WAIT = [null, null, [1, 34, -20], [1, 13, -32], [-1, 13, -32], [-1, 35, -14], [-1, 36, 6], [1, 36, 16]];
      function wait(i) {
        const s = near.x < 0 ? -1 : 1, w = WAIT[i];
        if (w) { at.x = s * w[0] * w[1]; at.y = w[2]; return at; }
        const k = 34 / Math.max(34, near.d); at.x = near.x * k; at.y = near.y * k - (near.d < 72 ? 20 : 8);
        if (i && near.r) at.y = near.r.y0 - 9 - HIM.y;
        if (Math.abs(at.x) < 27 && Math.abs(at.y) < 20) at.y = at.y < 0 ? -26 : 26;                                  // round him, not through him
        return at;
      }
      /** is there room for it: m px clear of the animal (all: of every animal), the notes, the number of his depth, the way up, the keys */
      function room(x, y, m, all) {
        if (Math.abs(x) < 35 && y > -10 && y < 26) return false;                                                      // his hull and his lamp
        const r = put(PLACE, HIM.x + x - 13, HIM.y + y - 7, HIM.x + x + 13, HIM.y + y + 7), A = near.id && LIVE[near.id], b = A && A.inst.also ? A.inst.also() : null;
        if (b) { const bx = Math.round(mid + A.x) + b.x, by = Math.round(A.y) - top + b.y; if (Math.abs(HIM.x + x - bx) < 13 + b.w / 2 && Math.abs(HIM.y + y - by) < 7 + b.h / 2) return false; }
        if (r.y0 < lo.top - (low() ? 12 : 0) || r.y1 > H || r.x0 < 0 || r.x1 > W - 6 || Math.abs(y) > 44) return false;
        if (near.r && meets(r, near.r, m) || meets(r, TAG, 0) || meets(r, STAR, 0) || mode === 'look' && (meets(r, CORNER, 0) || meets(r, KEY.rise, 0) || meets(r, KEY.fall, 0))) return false;
        for (const M of MARKS) if (M.k > 0 && meets(r, M.r1, m)) return false;
        if (all) for (const id in LIVE) if (LIVE[id].seen && SPOT[id] && LIVE[id].def.lane !== 'cross' && meets(r, LIVE[id].r, 0)) return false;
        return true;
      }
      function krill(dt, t) {
        K.t += V6.motion ? dt : 0; K.hide = Math.max(0, K.hide - dt); K.shine = Math.max(0, K.shine - dt); K.dash = Math.max(0, K.dash - dt);
        const fast = Math.abs(V) > 60 || !!sink, by = near.id && near.d < 150 * wide();
        let tx, ty;
        if (fresh > 0) return;
        if (K.hide > 0) { tx = -f * 6; ty = -9; }
        else if (K.dash > 0.5 && V6.motion) { tx = -K.f * 62; ty = -14; }
        else if (fast) { tx = -f * 20 + Math.sin(t * 2.3) * 5; ty = -30 * clamp((sink ? sink.v : V) / 200, -1, 1) + Math.sin(t * 3.1) * 3; }
        else if (by) {
          /* it stays where it is for as long as there is room, and starts anew beside another animal */
          if (at.id !== near.id) { at.id = near.id; at.i = 0; }
          let q = wait(at.i);
          if (!room(q.x, q.y, 1)) { let n = -1; for (let all = 1; all >= 0 && n < 0; all--) for (let i = 0; i < WAIT.length; i++) { q = wait(i); if (room(q.x, q.y, 4, !!all)) { n = i; break; } } at.i = n < 0 ? 3 : n; q = wait(at.i); }
          tx = q.x + Math.sin(t * 0.9) * 3; ty = q.y + Math.sin(t * 1.3) * 3;
        } else {
          at.i = 0;
          let s = f; for (const M of MARKS) if (M.k > 0 && meets(put(PLACE, mid + s * 34 - 22, HIM.y - 16, mid + s * 34 + 22, HIM.y + 20), M.r1, 0)) { s = -f; break; }      // not behind the words
          const a = V6.motion ? t * 0.34 : 0; tx = s * 34 + Math.sin(a) * 9; ty = (V6.motion ? 2 : 8) + Math.sin(a * 2.1) * 10;
        }
        if (!V6.motion) { K.x = Math.round(by && !K.hide ? at.x : tx); K.y = Math.round(by && !K.hide ? at.y : ty); K.f = by ? (near.x > K.x ? 1 : -1) : K.x > 0 ? -1 : 1; K.back = false; return; }
        const w = K.dash > 0.5 || K.hide > 0 ? 9 : fast ? 5 : 2.4;
        /* from one side of him to the other: over the glass, not through it */
        if (!K.hide && K.dash <= 0.5 && !fast && Math.sign(tx) !== Math.sign(K.x) && Math.abs(K.x) > 14 && Math.abs(tx) > 14 && K.y > -26) { ty = -34; if (K.y > -18) tx = K.x; }
        K.x = approach(K.x, tx, w, dt); K.y = approach(K.y, ty, w, dt);
        const go = tx - K.x; if (Math.abs(go) > 7 && K.dash <= 0.5) K.f = go > 0 ? 1 : -1; else if (!K.hide && !K.dash && Math.abs(go) < 3) K.f = by ? (near.x > K.x ? 1 : -1) : K.x > 0 ? -1 : 1;
        K.back = !fast && !near.id && !K.dash && Math.sin(t * 0.21 + 1) > 0.82;
      }
      /* THE SWARM: a One in a Krillion brings its own. They come in from all round, go about him once and are gone: the far
         half of the ring behind him, the near half before him */
      const MINI = [['......a..', '.pwpr.aa.', 'pPprpKKp.', 'p..l.l.l.'], ['......a..', '.pwpr.aa.', 'pPprpKKp.', 'p.l.l.l..']].map(r => V6.sprite(r, KP)), SWARM = 64;
      let swarm = -1;
      function krillion(g, dt, X, Y, front) {
        if (swarm < 0) return; if (front && (swarm += dt) > 3.1) { swarm = -1; return; }
        const come = 1 - smooth(0, 0.8, swarm), go = smooth(1.9, 3.1, swarm), far = W * 0.75;
        for (let i = 0; i < SWARM; i++) {
          const a = hash(i, 3, 1) * TAU + swarm * (2.1 + hash(i, 4, 1) * 1.1), q = Math.sin(a); if (q > 0 !== front) continue;
          const r = 44 + hash(i, 5, 1) * 58 + (come * come + go * go) * far, x = X + Math.cos(a) * r, y = Y + q * r * 0.55 + (hash(i, 6, 1) - 0.5) * 44 + Math.sin(swarm * 7 + i) * 2;
          if (x < -10 || x > W + 10 || y < lo.top || y > H + 6) continue;
          g.blit(MINI[Math.floor(swarm * 11 + i) & 1], Math.round(x) - 4, Math.round(y) - 2, { flip: q > 0 });
          if (hash(i, 7, 1) > 0.5) g.p(Math.round(x), Math.round(y) + 1, Math.sin(swarm * 9 + i * 2) > 0 ? FL[5] : TP.rink[3]);
        }
      }
      const kill = o => KRILL.draw(o.g, o.x, o.y, { f: K.f, k: K.dash > 0.62 ? 'dash' : K.back ? 'back' : 'swim', t: K.t, fast: K.dash > 0 || !!sink, glow: Math.min(1, K.shine) * (0.7 + 0.3 * Math.sin(K.t * 9)) || (WA.level(R) < 2.5 ? 0.35 : 0), ring: o.ring });

      /* ------------------------------------------------------------ the animals */
      const LIVE = {}, SPOT = {};
      function homeOf(A) {
        const d = A.def, r = N.y(d.at), x = d.x === undefined ? 0.5 : d.x;
        const wall = s => Math.min(WA.face(s, r, W), W / 2 - (s > 0 ? 24 : 0));
        if (d.lane === 'floor') { const n = d.on || nearest(d.at), s = WA.stand(n, W); A.api.lane = { x0: s.x - s.w / 2, x1: s.x + s.w / 2 }; A.dir = s.side < 0 ? 1 : -1; return { x: s.x + (x - 0.5) * s.w, y: s.y }; }
        if (d.lane === 'ice') { const X = (x - 0.5) * W; A.api.lane = { x0: -W / 2, x1: W / 2 }; return { x: X, y: WA.under(X) + 2 }; }
        if (d.lane === 'cross') {
          const l = W / 2 + (d.len || 40) / 2 + 8; A.api.lane = { x0: -W / 2, x1: W / 2 };
          if (!V6.motion) return { x: (x - 0.5) * W, y: r };
          return { x: -A.dir * l + A.dir * ((A.go * (d.speed || 12)) % (l * 2 + 60)), y: r, over: A.go * (d.speed || 12) > l * 2 + 60 };
        }
        const s = d.lane === 'right' ? 1 : -1, a = 27, b = Math.max(a + 10, wall(s)); A.dir = -s;
        A.api.lane = s > 0 ? { x0: a, x1: b } : { x0: -b, x1: -a };
        return { x: s * lerp(a, b, x), y: r };
      }
      const nearest = m => { let n = 'floor', d = 1e9; for (const k in WA.STANDS) { const q = Math.abs(WA.STANDS[k].m - m); if (q < d) { d = q; n = k; } } return n; };
      function make(id) {
        const def = N.ANIMALS[id], sd = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), A = { id, def, dir: hash(sd, 1, 2) > 0.5 ? 1 : -1, go: hash(sd, 3, 2) * 14, inst: null };
        const him = { x: 0, y: 0 }, kr = { x: 0, y: 0 }; A.r = rect(); A.act = 0;
        A.api = { id, words: spotsW[def.card || id] || {}, get lo() { return lo; }, get W() { return W; }, get H() { return H; }, get dir() { return A.dir; }, rand: rng(sd), lane: { x0: 0, x1: 0 }, sub: him, krill: kr, depth, light: () => WA.light(N.y(def.at)), play: (n, o) => api.play(n, o), tell: w => { if (SPOT[id]) SPOT[id].tell(w, true); }, lit: (x, y, r, k) => WA.lit(view0, mid + A.x + x, A.y - top + y, r, k), glow: WA.glow, scare: () => { K.hide = 2.5; } };
        const h = homeOf(A); A.x = h.x; A.y = h.y; him.x = -A.x; him.y = subY(R) - A.y; kr.x = K.x - A.x; kr.y = subY(R) + K.y - A.y;
        A.inst = def.make(A.api) || {};
        const key = def.card || id;
        if (!SPOT[id]) SPOT[id] = api.spot(key, { side: def.side || 'top', on: ev => { const B = LIVE[id]; if (B && B.inst.act) { B.inst.act(); B.act = 3.5; if (def.big) K.hide = 3; else tell('point', 1.8); more(SPOT[id], B.api.words, false, ev); } } });
        LIVE[id] = A;
        return A;
      }
      function drop(id) { const A = LIVE[id]; if (tapped && tapped === SPOT[id]) tapped = null; if (A && A.inst.gone) A.inst.gone(); delete LIVE[id]; if (SPOT[id]) { SPOT[id].seat(0, 0, 10, 10, false); if (A) more(SPOT[id], A.api.words, true); } }
      function animals(dt, t, real) {
        const was = near.id, cy = top + H / 2, sy = subY(R), out = 170 * wide(); let best = 1e9;
        near.id = null; near.d = 1e9; near.r = null;
        for (const id in N.ANIMALS) {
          const d = N.ANIMALS[id], r = N.y(d.at), far = Math.abs(r - cy), rim = H / 2 + (d.len || 40);
          if (!LIVE[id]) { if (far < rim + 30) try { make(id); } catch (e) { console.error(e); delete N.ANIMALS[id]; } else continue; }
          else if (far > rim + 220) { drop(id); continue; }
          const A = LIVE[id]; if (!A) continue;
          A.go += dt;
          const h = homeOf(A); if (h.over) { A.go = 0; A.dir = -A.dir; }
          A.x = h.x; A.y = h.y;
          A.api.sub.x = -A.x; A.api.sub.y = sy - A.y; A.api.krill.x = K.x - A.x; A.api.krill.y = sy + K.y - A.y;
          A.near = clamp(1 - (Math.abs(A.y - sy) - 20) / 90, 0, 1);
          if (A.inst.update) A.inst.update(dt, t, A.near);
          const b = (A.inst.box && A.inst.box()) || { x: 0, y: 0, w: d.len || 30, h: (d.len || 30) * 0.5 };
          A.box = b; const bx = A.x + b.x, by = A.y + b.y, dd = Math.hypot(bx, by - sy);
          put(A.r, mid + bx - b.w / 2, by - top - b.h / 2, mid + bx + b.w / 2, by - top + b.h / 2);
          /* one that swims through is there while more of it than a sliver at the edge is */
          A.seen = by - top > lo.top - b.h * 0.3 && by - top < H + b.h * 0.3 && Math.abs(bx) < W / 2 + b.w * 0.3 && (d.lane !== 'cross' || Math.min(W, A.r.x1) - Math.max(0, A.r.x0) > 14);
          A.act = Math.max(0, A.act - real);
          /* the nearest: the one beside him before one below him, the one he looks at before another as near, and the one that was clicked until its deed is done */
          const q = Math.hypot(bx * 0.7, (by - sy) * 1.5) - (id === was ? 14 : 0) - (A.act > 0 ? 200 : 0);
          if (A.seen && q < best && dd < out && A.near > 0) { best = q; near.d = dd; near.id = id; near.x = bx; near.y = by - sy; near.r = A.r; }
          if (d.big && A.seen && A.near > 0.45 && !sink) { if (!A.met) { A.met = true; K.hide = 4; tell('stare', 3); } else if (d.lane === 'cross' && A.r.x0 < mid + 60 && A.r.x1 > mid - 60) K.hide = Math.max(K.hide, 0.5); } else if (A.near < 0.1) A.met = false;      // for as long as a whale goes by him the krill stays in
        }
      }
      let view0 = null, scratch = null, line = new Int32Array(4096), lines = 0;
      /** a cream line round what an animal's draw() draws, all of it, but not round threads: one or two px wide they would only
          be blurred by it. It is drawn right after the animal, so what swims in front covers it; dark() then takes its light,
          and relight() gives it back where it still shows */
      function outline(g, A, x, y, t) {
        if (!scratch || scratch.W !== W || scratch.H !== H) { scratch = new V6.Surface(W, H); scratch.body = new Uint8Array(W * H); scratch.todo = new Int32Array(W * H); }
        const b = scratch.buf, S = scratch.body, Q = scratch.todo, c = col(CREAM);
        scratch.clear(0); S.fill(0); A.inst.draw(scratch, x, y, t);
        let y0 = 0, y1 = W * H; while (y0 < y1 && !b[y0]) y0++; while (y1 > y0 && !b[y1 - 1]) y1--; y0 = Math.max(0, Math.floor(y0 / W) - 1); y1 = Math.min(H, Math.ceil(y1 / W) + 1);      // the rows it is on
        for (let j = y0; j < y1 - 2; j++) for (let i = 0, q = j * W; i < W - 2; i++, q++) {
          if (!b[q] || !b[q + 1] || !b[q + 2] || !b[q + W] || !b[q + W + 1] || !b[q + W + 2] || !b[q + 2 * W] || !b[q + 2 * W + 1] || !b[q + 2 * W + 2]) continue;
          S[q] = S[q + 1] = S[q + 2] = S[q + W] = S[q + W + 1] = S[q + W + 2] = S[q + 2 * W] = S[q + 2 * W + 1] = S[q + 2 * W + 2] = 1;
        }
        /* a crumb of one, where a thread bends or crosses another, is no body either */
        for (let s = y0 * W; s < y1 * W; s++) if (S[s] === 1) {
          let n = 1; S[s] = 2; Q[0] = s;
          for (let i = 0; i < n; i++) { const q = Q[i], x = q % W; if (x > 0 && S[q - 1] === 1) { S[q - 1] = 2; Q[n++] = q - 1; } if (x < W - 1 && S[q + 1] === 1) { S[q + 1] = 2; Q[n++] = q + 1; } if (q >= W && S[q - W] === 1) { S[q - W] = 2; Q[n++] = q - W; } if (q < W * (H - 1) && S[q + W] === 1) { S[q + W] = 2; Q[n++] = q + W; } }
          if (n < 24) for (let i = 0; i < n; i++) S[Q[i]] = 0;
        }
        for (let j = y0, q = y0 * W; j < y1; j++) for (let i = 0; i < W; i++, q++) if (!b[q] && ((i > 0 && S[q - 1]) || (i < W - 1 && S[q + 1]) || (j > 0 && S[q - W]) || (j < H - 1 && S[q + W]))) {
          g.p(i, j, c); if (lines === line.length) { const n = new Int32Array(lines * 2); n.set(line); line = n; } line[lines++] = q;
        }
      }
      /** before dark(): what of the line nothing has covered; after it: that much of it in full light */
      function kept(g) { const b = g.buf, c = col(CREAM); let n = 0; for (let i = 0; i < lines; i++) if (b[line[i]] === c) line[n++] = line[i]; lines = n; }
      function relight(g) { const b = g.buf, c = col(CREAM); for (let i = 0; i < lines; i++) b[line[i]] = c; lines = 0; }

      /* ------------------------------------------------- the ruler and the marks */
      const NUM = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
      const RULE = [[200, 10, 50], [1000, 20, 100], [4000, 50, 250], [6000, 50, 250], [1e9, 100, 500]];
      const MARKS = [];
      function marksOf() {
        const list = wd.marks || [];
        while (MARKS.length < list.length) {
          const e = document.createElement('p'), s = document.createElement('span'); e.className = 'dive-mark'; s.textContent = list[MARKS.length][1]; e.appendChild(s);
          e.hidden = true; e.style.left = 'calc(var(--x) * var(--px) * 1px)'; e.style.top = 'calc(var(--y) * var(--px) * 1px)';
          api.layer.appendChild(e); MARKS.push({ e, m: list[MARKS.length][0], r: N.y(list[MARKS.length][0]), y: 0, w: 0, h: 0, tw: 0, at: -1, k: 0, wait: 0, on: false, passed: false, r1: rect() });
        }
      }
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { for (const M of MARKS) M.w = 0; });      // measured again once their letters are there
      let yMark = 0, kSide = 'bottom', uSide = 'bottom';
      const size = () => (lo.px < 2 ? BIG : SMALL), SMALL = { size: 'small' }, BIG = { size: 'body' };      // where a px is less than two of the screen's, the small numbers are too small to read
      function ruler(g) {
        const x = W - 1, y0 = lo.top + 1, q = WA.level(top + H / 2), hi = q > 6 ? P.white : SL[7];
        for (let z = 0, a = 0; z < RULE.length; z++) {
          const [end, minor, major] = RULE[z], b = Math.min(end, N.FLOOR);
          const m0 = Math.max(a, Math.ceil(N.m(top + y0) / minor) * minor), m1 = Math.min(b, N.m(Math.max(0, top + H)));
          for (let m = m0; m <= m1 && m < N.FLOOR; m += minor) {
            const y = Math.round(N.y(m)) - top, big = m % major === 0; if (y < y0 || y >= H || (m === b && z < 4 && m % RULE[z + 1][2])) continue;
            const w = big ? 6 : m % (major / (major === 250 ? 5 : 2)) === 0 ? 4 : 2;
            g.hl(x - w, y + 1, w + 1, INK); g.hl(x - w, y, w + 1, big ? hi : q > 6 ? SL[8] : SL[5]);
            if (big) num(g, NUM(m), x - 8, y, hi);
          }
          a = end; if (m1 < b) break;
        }
        const fy = FLOOR - top; if (fy < H && fy > y0) { g.hl(x - 8, fy, 9, hi); num(g, NUM(N.FLOOR), x - 10, fy, hi); }
        /* his own mark on it */
        for (let i = 0; i < 6; i++) { g.vl(x - 8 + i, yMark - 5 + i, 11 - i * 2, INK); if (i < 5) g.vl(x - 8 + i, yMark - 4 + i, Math.max(1, 9 - i * 2), i < 1 ? RED[4] : i < 3 ? RED[3] : RED[2]); }
      }
      /** a number of the scale, its middle at row y; none where an animal, a key or his own number is: it would be read by nobody and spoil both */
      const num = (g, s, x, y, c) => {
        const o = size(), h = o === BIG ? 7 : 5, w = g.measure(s, o), r = put(PLACE, x - w - 1, y - 4, x + 1, y + 4);
        if (Math.abs(y - yMark) < 9 || meets(r, TAG, 1) || mode === 'look' && (meets(r, KEY.rise, 0) || meets(r, KEY.fall, 0))) return;
        for (const M of MARKS) if (M.k > 0 && meets(r, M.r1, 1)) return;
        for (const id in LIVE) if (LIVE[id].seen && SPOT[id] && meets(r, LIVE[id].r, 0)) return;
        y -= h >> 1; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.text(s, x - w + i, y + j, INK, o); g.text(s, x - w, y, c, o);
      };
      /** how deep he is: a plate that hangs under him, out of the way of whatever is beside him; over the glass in a window too low for that */
      function tagAt(g, X, Y) {
        const o = size(), w = 2 * Math.ceil(g.measure(NUM(depth()), o) / 2) + 16 + (o === BIG ? 3 : 0), h = o === BIG ? 11 : 9;
        if (low()) put(TAG, X - (w >> 1) - 1, Y - 24 - h, X + (w >> 1) + 1, Y - 22); else put(TAG, X - (w >> 1) - 1, Y + 20, X + (w >> 1) + 1, Y + 22 + h);
      }
      function tag(g) {
        const o = size(), x = TAG.x0, y = TAG.y0, w = TAG.x1 - x, h = TAG.y1 - y, s = NUM(depth()), n = g.measure(s, o);
        g.r(x, y, w, h, INK); g.r(x + 1, y + 1, w - 2, h - 2, RED[2]); g.hl(x + 1, y + 1, w - 2, RED[3]); g.hl(x + 1, y + h - 2, w - 2, RED[1]);
        if (!low()) for (const d of [-1, 1]) { const X = x + (w >> 1) + d * 9; g.vl(X, y - 2, 3, SL[7]); g.vl(X - 1, y - 2, 2, INK); g.vl(X + 1, y - 2, 2, INK); }
        const tx = x + ((w - n - 8) >> 1), ty = y + ((h - (o === BIG ? 7 : 5)) >> 1);
        g.text(s, tx, ty, P.white, o);
        ['##.#.', '#.#.#', '#.#.#', '#.#.#'].forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '#') g.p(tx + n + 3 + i, ty + (o === BIG ? 3 : 1) + j, P.white); });      // the small letters have no m, and M is something else
      }
      /** The notes: what is worth knowing at a depth, beside the ruler's line for it. Each is read whole or not at all.
          In a wide frame a note hangs on its line, on the side and on the edge of it (NOTE) where no animal has its home, and
          goes by with it; two at most. In a narrow one the middle is his, and the animals have both sides: there it is one line
          at a time, low in the frame (or high, when an animal is there), for as long as he is near its depth.
          None shows under a card or in a window with no room for it; and without its words no line is drawn, but
          for the ones that rush by while he sinks. */
      const NOTE = [[1, 1], [1, -1], [-1, 1], [-1, -1]], NEAR = 40, RIGHT = 36, EDGE = 20;           // [right | left of him, under | over the line]; RIGHT: what the ruler takes; EDGE: what stays free beside a low one
      const SAID = rect(), BOTH = rect(), DOCK = { x: 0, w: 0, y: 0 }; let beside = false;           // DOCK: the strip for the one line of a narrow frame, or of a wide one with small px, there beside the keys
      /* THE CARD of what is lit belongs to ui.seat() (main.js): it takes one side as it opens, stands still there and keeps clear of
         him, his depth and the prompts (journey.js, keepOff); the corner's button and the two keys are what is left to tell it */
      const OFF = [CORNER, KEY.rise, KEY.fall].map(r => ({ r, x: 0, y: 0, w: 0, h: 0 })), KEEP = [];
      if (api.keep) api.keep(() => { KEEP.length = 0; for (const q of OFF) if (q.r.x1 > q.r.x0 && q.r.x0 > -1e4) { q.x = q.r.x0; q.y = q.r.y0; q.w = q.r.x1 - q.r.x0; q.h = q.r.y1 - q.r.y0; KEEP.push(q); } return KEEP; });
      function lit() {                                                                // where it stands, for the notes: they keep off it
        none(CARD);
        for (const T of [S.me, S.krill, S.up]) if (T.on) card(T); for (const id in SPOT) if (SPOT[id].on) card(SPOT[id]);
      }
      const card = T => { const e = T.el._plate; if (!e || T.el.hidden || T.el.classList.contains('under')) return; const r = e.getBoundingClientRect(), p = lo.px; if (r.width) put(CARD, r.left / p, r.top / p, r.right / p, r.bottom / p); };
      /** how much is against a note at a place: 1000, an animal; a little, one that is not the nearest, or the way that one swims by */
      function against(r, m, docked) {
        let n = 0;
        for (const id in LIVE) {
          const A = LIVE[id]; if (!A.box || !SPOT[id]) continue;
          const by = A.def.lane === 'cross', y = A.y - top, h = A.def.big ? 40 : 22;
          if (meets(r, A.r, m)) n += by || !docked || id === near.id ? 1000 : 20;
          else if (by && r.y0 < y + h && r.y1 > y - h) n += docked ? 30 : 10;
        }
        return n;
      }
      /** a note's place number i, as a box */
      function noteAt(M, i, y) {
        if (beside) { const [s, d] = NOTE[i], x = s > 0 ? mid + 34 : mid - 34 - M.tw; return put(SAID, x, d > 0 ? y + 2 : y - 1 - M.h, x + M.tw, d > 0 ? y + 2 + M.h : y - 1); }
        const h = i ? lo.top + 44 : DOCK.y - M.h, x = Math.round(DOCK.x + DOCK.w / 2), q = Math.ceil(M.tw / 2); return put(SAID, x - q, h, x + q, h + M.h);
      }
      function marks(g, dt, X, Y) {
        if (R > 40 && mode === 'look' && cap()) api.caption();              // the name of the place is for the arrival; he is well on his way down
        const look = mode === 'look' && !sink && !low(), rush = !!sink || Math.abs(V) > 320, over = cap(), step = V6.motion ? dt * 8 : 1; let one = null, two = null;
        beside = !lo.tall && W / 2 - 60 > 74 && lo.px >= 2;                 // where a px is small the words take more of them: no room for them beside him
        if (lo.tall) { DOCK.x = EDGE; DOCK.w = W - 2 * EDGE; DOCK.y = Math.min(CORNER.y0, KEY.rise.y0) - 3; } else { DOCK.x = KEY.fall.x1 + 5; DOCK.w = W - RIGHT - DOCK.x; DOCK.y = H - 4; }
        const w = beside ? Math.min(W / 2 - 34 - RIGHT, 150) : DOCK.w, sy = Math.round(subY(R)) - top;
        for (const M of MARKS) {
          const y = M.y = Math.round(M.r) - top;
          if (sink && !M.passed && (sink.dir > 0 ? R >= M.r : R <= M.r) && Math.abs(R - M.r) < 80) { M.passed = true; api.play('dive.mark'); }
          if (!sink) M.passed = Math.abs(M.r - R) < 1;
          M.on = false; M.wait = Math.max(0, M.wait - dt);
          if (!look || y < lo.top - 60 || y > H + 60) { M.at = -1; continue; }
          if (M.w !== w) { M.w = w; M.at = -1; M.e.style.width = 'calc(' + Math.round(w) + ' * var(--px) * 1px)'; M.e.style.textAlign = beside ? '' : 'center'; const was = M.e.hidden; M.e.hidden = false; M.h = Math.ceil(M.e.offsetHeight / lo.px) + 1; M.tw = Math.ceil(M.e.firstChild.offsetWidth / lo.px); M.e.hidden = was; }
          if (!beside && Math.abs(M.r - R) > NEAR) { M.at = -1; continue; }
          /* where: it stays there until an animal comes to it */
          if (M.at >= 0 && against(noteAt(M, M.at, y), 0, !beside) >= 1000) { M.last = M.at; M.at = -1; M.wait = 1.2; }
          if (M.at < 0 && !(M.wait > 0 && V6.motion)) { let best = 1000; for (let i = 0; i < (beside ? 4 : lo.tall ? 2 : 1); i++) { const n = against(noteAt(M, i, y), 5, !beside) + (i === M.last ? -1 : i); if (n < best) { best = n; M.at = i; } } }
          if (M.at < 0) continue;
          /* whether: whole, and over nothing */
          const r = noteAt(M, M.at, y);
          let ok = r.x0 >= 4 && r.y0 > lo.top + (over ? 34 : 5) && r.y1 < H - 1 && y > lo.top + 4 && y < H - 3 && !meets(r, CARD, 2) && !meets(r, CORNER, 2) && !meets(r, KEY.rise, 2) && !meets(r, KEY.fall, 2) && !meets(r, STAR, 0) && !meets(r, HIM, 2) && !meets(r, TAG, 2);
          if (!ok) { if (meets(r, CARD, 2)) M.k = 0; continue; }                                                    // a card is there at once, and so the words are gone at once
          if (!one || Math.abs(y - sy) < Math.abs(one.y - sy)) { two = one; one = M; } else if (!two || Math.abs(y - sy) < Math.abs(two.y - sy)) two = M;
        }
        if (one && !rush) { one.on = true; const a = noteAt(one, one.at, one.y); put(BOTH, a.x0, a.y0, a.x1, a.y1); if (two && beside && !meets(noteAt(two, two.at, two.y), BOTH, 4)) two.on = true; }
        for (const M of MARKS) {
          M.k = clamp(M.k + (M.on ? step : -step), 0, 1);
          const show = M.k > 0, y = M.y;
          if (show && M.at >= 0) { const r = noteAt(M, M.at, y); put(M.r1, r.x0, r.y0, r.x1, r.y1); V6.place(M.e, beside ? r.x0 : DOCK.x, r.y0); M.e.style.opacity = M.k < 0.4 ? '0.35' : M.k < 0.8 ? '0.7' : '1'; }
          if (M.e.hidden === show) M.e.hidden = !show;
          /* its line, drawn from the ruler toward the words */
          const run = rush && (sink || mode === 'look'); if ((!show && !run) || y < lo.top + 4 || y > H - 3) continue;
          const from = !lo.tall ? (beside && show && M.at > 1 ? M.r1.x0 : mid + 34) : 6, x1 = W - 10, x0 = run ? from : lerp(x1, from, M.k), c = WA.level(top + y) > 6 ? SL[8] : SL[5];
          for (let x = x1 - x1 % 3; x >= x0; x -= 3) if ((Math.abs(x - X) > 30 || Math.abs(y - Y) > 24) && (run || !under(x, y))) g.p(x, y, c);
        }
      }
      /** is an animal there */
      function under(x, y) { for (const id in LIVE) { const A = LIVE[id]; if (A.seen && SPOT[id] && x > A.r.x0 - 2 && x < A.r.x1 + 2 && y > A.r.y0 - 1 && y < A.r.y1 + 1) return true; } return false; }
      const cap = () => { const c = api.layer.parentNode.querySelector('.trip-cap'); return c && c.classList.contains('on'); };

      /* ---------------------------------------- the way up, seen from anywhere
         In a low window there is no room for it over him: it stands higher, between his name and the views */
      let nameEnd = 118;
      const STARAT = { x: 0, y: 0 };
      function starAt() { STARAT.x = low() ? Math.max(mid, nameEnd + 13) : mid; STARAT.y = low() ? Math.max(12, lo.top - 17) : lo.top + 9; return STARAT; }
      /* it is far above him, so what swims by goes in front of it: its corner of the picture before the animals and after
         them tells where they are */
      const SKY = { x: 0, y: 0, w: 34, h: 44, a: new Uint32Array(34 * 44), b: new Uint8Array(34 * 44) };
      function sky(g, after) {
        const b = g.buf; if (!after) { const s = starAt(); SKY.x = s.x - 17; SKY.y = s.y - 13; }
        for (let j = 0, i = 0; j < SKY.h; j++) for (let k = 0; k < SKY.w; k++, i++) {
          const X = SKY.x + k, Y = SKY.y + j, c = X >= 0 && X < W && Y >= 0 && Y < H ? b[Y * g.W + X] : 0;
          if (after) SKY.b[i] = c === SKY.a[i] ? 1 : 0; else SKY.a[i] = c;
        }
      }
      const open = (X, Y) => { const i = X - SKY.x, j = Y - SKY.y; return i < 0 || j < 0 || i >= SKY.w || j >= SKY.h || SKY.b[j * SKY.w + i] === 1; };
      function star(g, t) {
        const hy = -10 - top;
        if (hy > lo.top - 8) {                                      // the hole itself is in the frame
          none(STAR);
          if (S.up.on) { const h = WA.HOLE.w / 2 + 3; for (let y = Math.max(0, -56 - top); y < Math.min(H, 4 - top); y++) for (const d of [-1, 1]) { const x = mid + d * Math.round(h + Math.sin((y + top) * 0.4) * 1.5); g.p(x, y, CREAM); g.p(x + d, y, CREAM); } }
          S.up.seat(mid, clamp(hy - 8, lo.top + 9, H), 44, 34, true); return;
        }
        const { x, y } = starAt(), far = clamp(R / FLOOR, 0, 1), r = Math.round(lerp(4.6, 1.4, Math.sqrt(far))), C = WA.SKY[V6.sky] || WA.SKY.night, tw = V6.motion ? 0.5 + 0.5 * Math.sin(t * 1.7) : 0.6;
        const R1 = r + 5 + tw * 1.5, down = 26 - far * 8;
        for (let j = -Math.ceil(R1); j <= down; j++) for (let i = -Math.ceil(R1); i <= R1; i++) {
          const d = Math.hypot(i, j), X = x + i, Y = y + j; if (Y < 0) continue;
          if (!S.up.on && !open(X, Y)) continue;
          if (d <= r + 0.4) { g.p(X, Y, i * 0.7 + j < r * 0.3 ? C[4] : C[3]); continue; }
          /* a thin round of light, and what of it still reaches down */
          const halo = 2.5 * (1 - (d - r) / (R1 - r)), ray = j > 0 && Math.abs(i) <= r * 0.8 + j * 0.07 ? 2.1 * (1 - j / down) - Math.abs(i) * 0.25 : 0, k = Math.max(halo, ray) - 0.25 + bay(X, Y) * 0.9;
          if (k >= 1) g.p(X, Y, C[Math.min(2, Math.floor(k) - 1)]);
        }
        if (S.up.on) for (let i = 0; i < 56; i++) { const a = i / 56 * TAU; g.p(Math.round(x + Math.cos(a) * (r + 5)), Math.round(y + Math.sin(a) * (r + 5)), CREAM); }
        put(STAR, x - 10, y - 10, x + 10, y + (low() ? 12 : 22));
        S.up.seat(x, y, Math.max(26, touch()), Math.max(22, touch()), true);
      }
      /* the two keys at the side, for a finger or a mouse that holds one down */
      const touch = () => Math.ceil(44 / lo.px);                          // 44 css px, for a finger
      function keys(g) {
        const fit = Math.max(18, touch()), show = mode === 'look' && !up;
        for (const [q, d, r] of [[S.rise, -1, KEY.rise], [S.fall, 1, KEY.fall]]) {
          const x = r.x, cy = r.y, off = d < 0 ? R <= 0.5 : R >= FLOOR - 0.5, down = held === d;
          q.seat(x, cy, fit, fit, show);
          if (!show) continue;
          const k = P.ui.key, face0 = off ? SL[4] : down ? k.down : q.on ? k.hover : k.face, o = down ? 1 : 0;
          if (q.on && !off) g.box(x - 9, cy - 8, 18, 18, CREAM, true);
          g.rr(x - 8, cy - 7, 16, 16, INK); g.rr(x - 7, cy - 6 + o, 14, 12, face0); if (!down) { g.hl(x - 6, cy + 6, 12, off ? SL[2] : k.depth); g.hl(x - 6, cy + 7, 12, off ? SL[2] : k.depth); } g.hl(x - 6, cy - 6 + o, 12, off ? SL[5] : k.rim);
          for (let j = 0; j < 4; j++) g.hl(x - 1 - j, cy + o + (d < 0 ? -2 + j : 2 - j), 2 + j * 2, INK);
        }
      }

      /* --------------------------------------------------- the floor's own cloud
         very fine silt that rises when he sets down, and stays in the way for a while */
      function cloud(g, dt) {
        if (silt < 0) return; silt += dt;
        const k = silt < 0.7 ? silt / 0.7 : 1 - (silt - 0.7) / 5; if (k <= 0 || !V6.motion) { silt = -1; return; }
        const y0 = FLOOR - top, C = [col(PL[2]), col(PL[3]), col(PL[4]), col(PL[5])], hgt = 12 + 34 * smooth(0, 1.6, silt), wide = 38 + 62 * (1 - Math.exp(-silt * 0.9));
        for (let y = Math.max(0, Math.floor(y0 - hgt * 1.5)); y < Math.min(H, y0 + 16); y++) for (let x = Math.max(0, Math.floor(mid - wide * 1.3)); x < Math.min(W, mid + wide * 1.3); x++) {
          /* two banks that roll outward from under him, and thin out as they go */
          const w = (x - mid) / wide, a = Math.abs(w), h = (y0 - y) / hgt, crest = 0.62 * Math.exp(-Math.pow((a - 0.7) / 0.4, 2)) + 0.36;
          const n = WA.vn((x - Math.sign(w) * silt * 16) / 10 + 40, y / 6 + silt * 1.1) * 0.7 + WA.vn(x / 4, y / 3 + silt) * 0.3, v = (crest - Math.max(0, h) + (n - 0.5) * 0.9 - Math.max(0, a - 1) * 2.4) * k * 1.25;
          if (v > bay(x, y) * 0.85 + 0.12) g.p(x, y, C[clamp(Math.floor(n * 3.2 + Math.max(0, h) * 1.4 - w * 0.5), 0, 3)]);
        }
      }
      /** the floor of the trench: a cloud of silt; and the trinket, when it was an answer that took him there */
      function land(sank) {
        if (R >= FLOOR - 0.6) { if (!floorHit) { floorHit = true; silt = 0; shake = 1; V = 0; api.play('dive.land'); K.hide = 1.6; }
          if (sank && V6.secrets && V6.secrets.find) V6.secrets.find('floor'); }
        else if (R < FLOOR - 12) floorHit = false;
      }

      /* ------------------------------------------------------------- one frame */
      function move(dt) {
        if (sink) {
          sink.k += (sink.fast - sink.k) * Math.min(1, dt * 16); sink.t += dt * sink.k; const u = sink.t / sink.T, was = R;
          R = lerp(sink.from, sink.to, eased(u)); sink.v = dt > 0 ? (R - was) / dt : 0;
          if (R > DOWN && (creak -= dt) < 0) { creak = 0.9 + Math.random() * 1.6; api.play('dive.creak', { rate: 0.8 + Math.random() * 0.5 }); shake = 0.6; if (Math.random() < 0.5) tell('duck', 0.5); }
          if (Math.random() < Math.min(1, Math.abs(sink.v) / 500)) { puff((Math.random() - 0.5) * 40, 8 + Math.random() * 10); puff((Math.random() - 0.5) * 26, 14); }
          if (u >= 1) { const fn = sink.done; R = sink.to; sink = null; land(true); V = 0; rested = 0; if (fn) fn(); }
          return;
        }
        if (mode !== 'look' || !V6.motion) { V = 0; return; }
        if (held) heldT += dt;
        if (drag) { V = 0; return; }
        const want = held ? held * (90 + 420 * smooth(0.3, 2.4, heldT)) : 0;
        V = approach(V, want, held ? 4 : 2.1, dt); if (!held && Math.abs(V) < 2) V = 0;
        R = clamp(R + V * dt, 0, FLOOR); if (R <= 0 || R >= FLOOR) { V = 0; }
        if (Math.abs(V) > 40 && Math.random() < Math.abs(V) / 900) puff((Math.random() - 0.5) * 36, V > 0 ? 6 : 14);
        land();
      }
      function frame(g, t, dt) {
        if (was !== V6.motion) { was = V6.motion; if (!V6.motion) { if (sink) { const fn = sink.done; R = sink.to; sink = null; if (fn) setTimeout(fn, 0); } V = 0; held = 0; BUB.length = 0; silt = -1; settle(); } }
        if (dt > 0 && !shown) { shown = true; if (G && G.show) G.show({}); else if (!G) mode = 'look'; }
        const live = V6.motion ? dt : 0;
        move(dt);
        rested += dt;

        /* the camera: it runs ahead of him, and settles when he does */
        const v = sink ? sink.v || 0 : V, want = clamp(v * 0.1, -lo.fh * 0.17, lo.fh * 0.17);
        lead.v = V6.motion ? approach(lead.v, want, 2.6, dt) : 0;
        cam = topFor(R, lead.v); top = Math.round(cam);
        const sy = subY(R), day = WA.light(sy), idle = !sink && Math.abs(V) < 6, still = R >= FLOOR - 0.6;
        bob = V6.motion && !still ? Math.round(Math.sin(t * 1.15) * 1.3) : 0; shake = Math.max(0, shake - live * 2.4);
        if (jolt > 0 && (jolt += live / 0.42) >= 1) jolt = 0;
        const sx = V6.motion && shake > 0 ? Math.round(Math.sin(t * 61) * shake * 1.4) : 0, dip = jolt > 0 ? Math.round(Math.sin(Math.pow(jolt, 0.6) * Math.PI) * (3 + 5 * joltK)) : 0, Y = Math.round(sy) - top + bob + dip, X = mid + sx;
        spin += live * (idle ? 5 : 16);
        if (V6.motion && idle && Math.random() < live * 1.1) puff(-f * 25, 4, (Math.random() * 2) | 0, -f * 8);
        yMark = clamp(Math.round(R) - top, lo.top + 6, H - 7); tagAt(g, X, Y);

        put(HIM, mid - 27, Math.round(sy) - top - 21, mid + 27, Math.round(sy) - top + 19); HIM.x = mid; HIM.y = Math.round(sy) - top;
        corner(); animals(live, t, dt); krill(dt, t);

        /* what he and the lamp turn to: what the pointer is on, the nearest animal, the pointer itself */
        mouseT += dt;
        let tx = null, ty = 0; const hv = api.hover;
        for (const id in LIVE) { const A = LIVE[id]; if (!SPOT[id] || !SPOT[id].on || !A.box || !A.seen) continue; const x = A.x + A.box.x, y = A.y + A.box.y - sy; if (Math.hypot(x, y) < 200 + (A.def.big ? 80 : 0)) { tx = x; ty = y; } }      // after a tap the last animal stays lit, wherever he has gone since
        if (hv === 'up') { tx = 0.01; ty = -200; } else if (hv === 'krill') { tx = K.x; ty = K.y; }
        const own = tx === null;
        if (fresh > 0) fresh -= dt;
        else if (own && near.id && near.d < 150) { tx = near.x; ty = near.y; }
        else if (own && mouse && mouseT < 4) { tx = mouse.x - mid; ty = mouse.y - Y; if (Math.hypot(tx, ty) < 24) tx = null; }
        const goal = tx === null ? (f > 0 ? 0.42 : Math.PI - 0.42) + Math.sin(t * 0.3) * 0.2 : 0;
        if (tx !== null && Math.abs(tx) > 16 && !turning && Math.sign(tx) !== f) { if (V6.motion) turning = { t: 0, to: Math.sign(tx) }; else f = Math.sign(tx); }
        if (turning) { turning.t += live; const u = turning.t / 0.42; turn = Math.abs(1 - u * 2); if (u > 0.5) f = turning.to; if (u >= 1 || !V6.motion) { turn = 1; f = turning.to; turning = null; } }
        const pv = SUB.pivot(f, turn), aimA = tx === null ? goal : Math.atan2(ty - pv.y, tx - pv.x);
        let da = (aimA - lampA) % TAU; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU;
        lampA += V6.motion ? da * (1 - Math.exp(-5 * live)) : da;
        const onW = clamp((sy - 150) / 90, 0, 1) * (shake > 0.4 && V6.motion ? 0.7 : 1); lampOn = V6.motion ? approach(lampOn, onW, 6, live) : onW;
        const wantR = clamp(Math.max(92 * Math.min(1.25, W / 320 + 0.15), tx === null || !(hv && own === false) ? 0 : Math.hypot(tx, ty) + 24), 60, 190); reach = V6.motion ? approach(reach, wantR, 5, live) : wantR;
        const lp = SUB.lamp(f, turn, lampA), lamp = { x: X + lp.x, y: Y + lp.y, r: reach, a: lampA, w: 0.32, on: lampOn };

        /* the picture */
        const vw = view0 = view(g, top, t, v, lamp); vw.lights.push({ x: X, y: Y - 2, r: 40, k: lampOn * 0.5 });
        WA.draw(g, vw); sky(g, false);
        for (let z = 0; z < 3; z++) for (const id in LIVE) {
          const A = LIVE[id], ax = Math.round(mid + A.x), ay = Math.round(A.y) - top; if (!A.inst.draw || (A.def.big ? 2 : A.def.lane === 'cross' ? 0 : 1) !== z) continue;      // what only swims by is behind the others; the whales are as near as he is, and over them
          g.push(0, 0); try { A.inst.draw(g, ax, ay, t); if (SPOT[id].on) outline(g, A, ax, ay, t); } catch (e) { console.error(e); A.inst.draw = null; } g.pop();
        }
        sky(g, true); kept(g); WA.dark(g, vw);
        for (const id in LIVE) { const A = LIVE[id]; if (A.inst.lights) A.inst.lights(g, Math.round(mid + A.x), Math.round(A.y) - top, t); }
        relight(g);
        star(g, t);
        bubbles(g, live);

        /* him: what he does shows what is going on */
        faceT -= dt; if (faceT <= 0 && face && mood !== face) face = null;
        const m = turning || !face ? (mood || (sink ? (sink.dir > 0 ? 'down' : 'up') : Math.abs(V) > 130 ? (V > 0 ? 'down' : 'up') : 'sit')) : face;
        if (L.action !== 'dv-' + m) L.set('dv-' + m);
        L.facing = f; L.x = PX; L.y = PY + 21; if (tx !== null) L.lookAt(PX + tx, PY + ty); else L.lookAt(null);
        L.update(dt, t);
        const hid = K.hide > 0 && Math.abs(K.x + f * 6) < 14;
        krillion(g, live, X, Y, false);
        if (!hid && K.y < 0) kill({ g, x: X + K.x, y: Y + K.y, ring: S.krill.on ? CREAM : 0 });
        SUB.draw(g, X, Y, { f, turn, a: lampA, on: lampOn, spin, day, ring: S.me.on ? CREAM : 0,
          back: hid ? (s, bx, by) => { s.push(0, 0, [bx - 12, by - 12, 25, 24]); kill({ g: s, x: bx - f * 8, y: by - 3 + (V6.motion && Math.sin(t * 7) > 0.6 ? 1 : 0) }); s.pop(); } : null,
          him: (s, hx, hy) => { L.x = hx; L.y = hy; L.draw(s, { shadow: false }); if (L.drawn) { const ox = X - PX, oy = Y - PY; L.drawn.x += ox; L.drawn.ax += ox; L.drawn.y += oy; L.drawn.ay += oy; } } });
        if (!hid && K.y >= 0) kill({ g, x: X + K.x, y: Y + K.y, ring: S.krill.on ? CREAM : 0 });
        krillion(g, live, X, Y, true);
        WA.front(g, vw);
        cloud(g, live);
        marksOf(); lit(); marks(g, dt, X, Y); ruler(g); tag(g); keys(g);

        /* what can be clicked, where it is now */
        const fit = touch(), quiet = !sink && !up, ks = K.y < 0 ? 'top' : 'bottom', us = -10 - top > lo.top - 8 ? 'right' : 'bottom';
        if (ks !== kSide && !S.krill.on) S.krill.side(kSide = ks); if (us !== uSide) S.up.side(uSide = us);
        S.me.seat(X, Y, 46, 36, !up);
        S.krill.seat(X + K.x, Y + K.y, Math.max(24, fit), Math.max(14, fit), quiet && !hid);
        for (const id in SPOT) { const A = LIVE[id]; if (A && A.box) SPOT[id].seat(mid + A.x + A.box.x, A.y - top + A.box.y, Math.max(fit, Math.round(A.box.w)), Math.max(fit, Math.round(A.box.h)), quiet && A.seen && Math.abs(V) < 90); }
        if (V6.motion) WA.warm(sink ? 0.6 : 2.2, rested < 0.1 ? top - 40 : undefined);
        if (G && G.frame) G.frame(t, dt);
        if (V6.sound && V6.sound.water) V6.sound.water(depth());           // the bed closes in with the depth
        last = { R, f }; HERE.framed++;
      }

      /* ------------------------------------------------------------- the game */
      let G = null;
      const box = document.createElement('div'); box.className = 'dive-game'; Object.assign(box.style, { position: 'absolute', inset: '0', pointerEvents: 'none' }); api.layer.appendChild(box);
      const gapi = {
        layer: box, words: wd, get lo() { return lo; }, play: (n, o) => api.play(n, o),
        sink: (m, done) => go(m, done), onSink: (m, done) => go(m, done), at: depth, busy: () => !!sink,
        hurry, lurch, swarm() { if (V6.motion) swarm = 0; }, puff(x, y, r) { if (lo && BUB.length < 130 && V6.motion) BUB.push({ x: x - mid, y: y + top, r: Math.min(3, r | 0), v: 30 + Math.random() * 24 + (r || 0) * 5, p: Math.random() * 7, vx: 0, t: 0 }); },
        look(on) { mode = on ? 'look' : 'game'; held = 0; drag = null; if (!on) V = 0; },
        again: done => go(0, done, clamp(1.4 + 1.6 * Math.sqrt(R / FLOOR), 1.4, 3)),
        face(k, s) { mood = k === 'think' ? k : ''; if (k && k !== 'think') tell(k, s || (k === 'great' ? 2.4 : 1.8)); else face = null; },
        free() { const x = mid + 32; if (!lo.tall) return W - x - 34 < 70 ? { x: 4, y: lo.top, w: W - 8, h: lo.fh, over: true } : { x, y: lo.top, w: W - x - 34, h: lo.fh }; const y = aim() + 34; return { x: 4, y, w: W - 8, h: H - y - 4 }; }
      };
      if (N.game) try { G = N.game(gapi) || {}; mode = 'game'; } catch (e) { console.error(e); G = null; }

      HERE = { framed: 0, topFor: r => (lo ? topFor(r) : -40), subY, get lo() { return lo; }, get mid() { return mid; }, state: () => ({ R, V, cam, top, mode, sink, f, lampA, K, near, LIVE, MARKS, HIM, TAG, KEY, CORNER, STAR, CARD }) , frame, sink: go, look: gapi.look, set: m => { sink = null; V = 0; R = N.y(m); if (lo) settle(); } };
      return {
        layout(l) {
          lo = l; W = l.W; H = l.H; mid = W >> 1; settle(); for (const id in LIVE) drop(id);
          cornerWas = ''; for (const M of MARKS) { M.w = 0; M.at = -1; M.k = 0; }
          const n = document.querySelector('.hud-name'), q = n && n.getBoundingClientRect(); nameEnd = Math.ceil((q && q.right > 60 ? q.right : 206) / l.px);
          BUB.length = 0; if (G && G.layout) G.layout(l);
        },
        enter() { R = 0; V = 0; sink = null; held = 0; drag = null; f = 1; turn = 1; turning = null; lampA = 0.5; lampOn = 0; shown = false; up = false; face = null; mood = ''; silt = -1; floorHit = false; BUB.length = 0; swarm = -1; jolt = 0; K.hide = 0; K.dash = 0; K.x = 44; K.y = 14; K.f = -1; fresh = 0.6; more(S.krill, spotsW.krill, true); if (G) mode = 'game'; settle(); L.set('dv-sit'); },
        leave() { held = 0; drag = null; sink = null; for (const id in LIVE) drop(id); for (const M of MARKS) { M.e.hidden = true; M.k = 0; M.at = -1; } if (G && G.hide) G.hide(); },
        frame,
        rect() { const y = -10 - top; return y > lo.top - 8 ? { x: mid - WA.HOLE.w / 2, y: y - 14, w: WA.HOLE.w, h: 24 } : { x: starAt().x - 5, y: starAt().y - 5, w: 10, h: 10 }; },
        esc: () => !!(G && G.esc && G.esc()),
        key(ev) {
          if (G && G.key && G.key(ev)) return true;
          const d = ev.key === 'ArrowDown' || ev.key === 'PageDown' ? 1 : ev.key === 'ArrowUp' || ev.key === 'PageUp' ? -1 : 0;
          if (!d || mode !== 'look') return false;
          if (sink) return true;
          if (!V6.motion) { step(d); return true; }
          if (held !== d) { held = d; heldT = ev.key[0] === 'P' ? 1.6 : 0; if (Math.abs(V) < 60 || Math.sign(V) !== d) V = d * 60; }
          return true;
        },
        keyup(ev) {
          if (G && G.keyup && G.keyup(ev)) return true;
          if (/^(Arrow(Up|Down)|Page(Up|Down))$/.test(ev.key)) { held = 0; return true; }
          return false;
        },
        pointer(e) {
          const byMouse = e.ev && e.ev.pointerType === 'mouse';
          if (e.type === 'move' && byMouse) { mouse = { x: e.x, y: e.y }; mouseT = 0; }
          if (e.type === 'leave') mouse = null;
          if (e.type === 'down' && !e.ui) tapped = null;                    // beside it: its card is closed
          if (e.type === 'down' && !e.ui && free() && (!e.ev || e.ev.isPrimary !== false)) { drag = { y: e.y, r: R, v: 0, t: performance.now(), ly: e.y, far: false }; V = 0; }
          else if (e.type === 'move' && drag) {
            const n = performance.now(), dy = e.y - drag.ly, s = Math.max(1, n - drag.t) / 1000;
            if (Math.abs(e.y - drag.y) > 3) drag.far = true;
            if (drag.far) { R = clamp(R - dy * 1.6, 0, FLOOR); drag.v = lerp(drag.v, -dy * 1.6 / s, 0.35); land(); }
            drag.ly = e.y; drag.t = n;
          } else if ((e.type === 'up' || e.type === 'leave') && drag) { if (drag.far && V6.motion && performance.now() - drag.t < 90) V = clamp(drag.v, -900, 900); drag = null; }
        }
      };
    }
  });
  addEventListener('blur', () => { const s = V6.instance && V6.instance('dive'), c = s && s._cur && s._cur(); if (c && c.inst.keyup) c.inst.keyup({ key: 'ArrowDown' }); });
  N._scene = () => HERE;

  /* ================================================================ the films */
  if (!N.film) return;
  const seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1), ease = k => k * k * (3 - 2 * k);
  const FOAM = [TP.rink[1], TP.rink[2], TP.rink[3], LY[4], LY[5]].map(c => col(c));
  /** white water over the frame: how thick by v(x, y), 0..1; what is thinner than the dither stays as it is */
  function foam(g, t, v) {
    const b = g.buf, W = g.W;
    for (let y = 0; y < g.H; y++) for (let x = 0; x < W; x++) {
      const k = v(x, y); if (k <= 0) continue;
      const n = WA.vn(x / 11 + 9, y / 8 + t * 9) * 0.6 + WA.vn(x / 4.2, y / 3.4 + t * 15) * 0.4, q = k * 1.7 + (n - 0.5) * 1.3 - 0.35;
      if (q > B16[(x & 3) | ((y & 3) << 2)]) b[y * W + x] = FOAM[clamp(Math.floor(n * 4.4 + k * 1.2 - 0.5), 0, 4)];
    }
  }
  /** k of the film's pixels are gone, and the place shows through */
  function thin(g, k) { if (k <= 0) return; const b = g.buf, W = g.W; for (let y = 0, i = 0; y < g.H; y++) for (let x = 0; x < W; x++, i++) if (bay(x, y) < k) b[i] = 0; }
  function magnify(g, src, z, cx, cy, tx, ty) {
    const W = g.W, H = g.H, b = g.buf;
    for (let y = 0; y < H; y++) { const sy = clamp(Math.floor((y - ty) / z + cy), 0, H - 1) * W; for (let x = 0; x < W; x++) b[y * W + x] = src[sy + clamp(Math.floor((x - tx) / z + cx), 0, W - 1)]; }
  }
  /** loose bubbles of a film: n of them, born at u0 */
  function stream(g, top, t, n, x, y, w, h, seed, q) { for (let i = 0; i < n; i++) { const a = hash(i, seed, 1), b = hash(i, seed, 2), c = hash(i, seed, 3), yy = y + b * h - t * (40 + c * 90); if (yy > -6 && yy < g.H + 6) bubble(g, x + (a - 0.5) * w + Math.sin(t * 6 + i) * 2, yy, (c * 4) | 0, q); } }
  /** him, falling: leo.js's pose */
  const tumble = (g, x, y, t) => V6.leo.pose(g, Math.round(x), Math.round(y), { outfit: 'base', action: 'dv-fall', frame: Math.floor(t * 9) & 1, facing: 1, shadow: false });

  /* down: the hole swells to meet us; white water; the ice's edge goes up past us; then the blue, and what waits in it */
  N.film('pond>water', { ms: 2500, open: 0.93, sound: 'film.plunge', draw(g, u, F) {
    const W = g.W, H = g.H, t = V6.t, r = F.rect || { x: W * 0.4, y: H * 0.8, w: 24, h: 8 }, cx = r.x + r.w / 2, cy = r.y + r.h / 2, HE = N._scene();
    if (u < 0.2) {
      const k = Math.pow(u / 0.2, 2.2), z = lerp(1, Math.max(W / r.w, H / Math.max(6, r.h)) * 1.15, k);
      magnify(g, F.old, z, cx, cy, lerp(cx, W / 2, Math.sqrt(k)), lerp(cy, H * 0.5, Math.sqrt(k)));
      foam(g, u * 3, (x, y) => { const dx = (x - W / 2) / (W * 0.62), dy = (y - H * 0.5) / (H * 0.62); return k * 2.6 - 1.1 - Math.sqrt(dx * dx + dy * dy) * (1.6 - k); });
      return;
    }
    const lo = HE && HE.lo, rest = HE ? HE.topFor(0) : -40, mid = W >> 1, home = HE ? Math.round(HE.subY(0)) : 25;
    /* the camera falls through the hole and swings back up to where it will hang */
    const c = seg(u, 0.2, 0.6), top = Math.round(lerp(Math.max(-52 - H, -236), rest, 1 - Math.pow(1 - c, 1.9)) + 16 * Math.sin(Math.PI * seg(u, 0.42, 0.84)) * (1 - seg(u, 0.84, 1)));
    const vw = view(g, top, t, 0, null);
    WA.draw(g, vw); WA.dark(g, vw); WA.front(g, vw);
    /* he: in at the top, a tumble, and then into the open seat */
    const land = 0.62, k = seg(u, 0.27, land), hy = lerp(-96, home - 1, k < 0.7 ? k * 0.8 + k * k * 0.1 : lerp(0.609, 1, ease((k - 0.7) / 0.3))), hx = Math.sin(k * 5) * 7 * (1 - k);
    /* the submarine: up from below, a dip as he drops in, the glass shuts */
    const s = seg(u, 0.36, 0.64), dip = u > land ? Math.sin((u - land) / (1 - land) * 9.4) * 5 * Math.pow(1 - seg(u, land, 0.94), 1.6) : 0, sy = lerp(home + H * 0.8, home, ease(s)) + dip + Math.sin(t * 1.15) * 1.3 * seg(u, 0.8, 0.95), open = 1 - ease(seg(u, 0.7, 0.8)), inside = u >= land;
    const Y = Math.round(sy) - top;
    if (!inside) stream(g, top, (u - 0.25) * 2.5, 34, mid + hx, hy - top + 6, 34, 40, 4, 9);
    SUB.draw(g, mid, Y, { f: 1, turn: 1, a: 0.5, on: 0, spin: t * 14, day: 1, open, him: inside ? (q, x, y) => V6.leo.pose(q, x, y + Math.round(3 * Math.max(0, 1 - (u - land) * 16)), { outfit: 'base', action: u < 0.72 ? 'dv-duck' : u < 0.9 ? 'dv-great' : 'dv-sit', frame: Math.floor(t * 7) & 1, facing: 1, shadow: false }) : null });
    if (!inside) tumble(g, mid + hx, hy - top + 17, F.t);
    if (inside) stream(g, top, (u - land) * 2.5, 22, mid, Y - 14, 44, 8, 6, 9);
    if (u > 0.55) { const e = seg(u, 0.6, 0.95); KRILL.draw(g, mid + lerp(W * 0.7, 44, 1 - Math.pow(1 - e, 2)), home + 14 - top + Math.sin(e * 9) * 5 * (1 - e), { f: -1, t: F.t, fast: true }); }
    /* the last of the white water, thinning from below */
    const w = 1 - seg(u, 0.2, 0.38);
    if (w > 0) foam(g, u * 3, (x, y) => w * 1.9 - 0.25 - (1 - w) * (1.6 - y / H * 0.4) + Math.abs(x - mid) / W * -0.4 * (1 - w));
    thin(g, seg(u, 0.93, 1));
  } });

  /* up: the weights go, and it shoots through all of it, to the light and out */
  N.film('water>pond', { ms: 2600, open: 0.86, sound: 'film.surface', draw(g, u, F) {
    const W = g.W, H = g.H, t = V6.t, mid = W >> 1, HE = N._scene(), S = F.S, R = last.R;
    if (S.top === undefined) { S.top = HE ? HE.topFor(R) : 0; S.y = HE ? HE.subY(R) : R; S.f = last.f; S.pt = S.top; }
    if (u < 0.88) {
      const a = seg(u, 0.1, 0.86), k = a * a * (2.2 - 1.2 * a), from = S.y, end = -118;
      const top = Math.round(lerp(S.top, end, Math.pow(a, 1.55) * (2 - Math.pow(a, 1.55)) * 0.5 + k * 0.5)), vy = F.dt > 0 ? (top - S.pt) / F.dt : 0; S.pt = top;
      /* the camera is quicker at first, he catches up, and is at the hole with it */
      const Y = Math.round(lerp(S.y - S.top + 4 * ease(seg(u, 0, 0.1)) + H * 0.2 * Math.sin(Math.PI * Math.min(1, a * 1.1)), -58 - end, ease(seg(a, 0.66, 1)))), on = clamp((top + Y - 150) / 90, 0, 1), L = { x: mid + S.f * 20, y: Y - 6, r: 92, a: -Math.PI / 2 + S.f * 0.15, w: 0.32, on };
      const vw = view(g, top, t, vy, L); WA.draw(g, vw); WA.dark(g, vw);
      /* the two weights, left behind */
      if (u < 0.5) for (const d of [-1, 1]) { const q = u * 2.6, y = Math.round(Math.min(from + 17 + q * 26 + q * q * 90, FLOOR + 1)) - top, x = mid + d * (10 + q * 9); if (y < H + 6) { g.r(x - 4, y - 3, 8, 7, INK); g.r(x - 3, y - 2, 6, 5, SL[4]); g.hl(x - 3, y - 2, 5, SL[6]); g.vl(x + 2, y - 1, 4, SL[2]); } }
      for (let i = 0; i < 46; i++) { const h = hash(i, 5, 1), v = 40 + hash(i, 6, 1) * 160, q = (u * 2.6 * 1.7 + h) % 1; if (u < 0.08) break; bubble(g, mid + (hash(i, 7, 1) - 0.5) * (30 + q * 40), Y + 14 + q * v * a, (hash(i, 8, 1) * 4) | 0, WA.level(top + Y)); }
      const jit = a > 0.05 && a < 0.95 ? (Math.floor(F.t * 24) & 1) : 0;
      SUB.draw(g, mid + jit, Y, { f: S.f, turn: 1, a: L.a, on, spin: F.t * 30, day: WA.light(top + Y), him: (q, x, y) => V6.leo.pose(q, x, y, { outfit: 'base', action: 'dv-up', frame: Math.floor(F.t * 8) & 1, facing: S.f, shadow: false }) });
      KRILL.draw(g, mid - S.f * (16 + 20 * (1 - seg(u, 0, 0.2))), Math.min(Y + 34 + Math.sin(F.t * 9) * 3, FLOOR - top - 7), { f: S.f, t: F.t, fast: true, glow: on * 0.6 });
      WA.front(g, vw);
      if (u < 0.12) stream(g, top, u * 2.6, 26, mid, Y + 12, 46, 10, 9, WA.level(top + Y));
      const w = seg(u, 0.7, 0.88); if (w > 0) foam(g, -u * 3, (x, y) => w * 2.4 - 0.5 - Math.hypot((x - mid) / W, (y - (-30 - top)) / H * 0.8) * (2.6 - w * 2));
      return;
    }
    /* out: the white water closes on the hole in the pond */
    const d = F.dest || F.rect || { x: W * 0.4, y: H * 0.8, w: 24, h: 8 }, k = seg(u, 0.88, 1), cx = lerp(mid, d.x + d.w / 2, ease(k)), cy = lerp(H * 0.4, d.y + d.h / 2, ease(k)), rx = lerp(W * 0.95, d.w * 0.6, 1 - Math.pow(1 - k, 2)), ry = lerp(H * 1.1, d.h * 0.7, 1 - Math.pow(1 - k, 2));
    foam(g, -u * 3, (x, y) => (1 - Math.hypot((x - cx) / rx, (y - cy) / ry)) * 4 * (1.15 - k) + (k < 0.12 ? 1 : 0));
  } });
})();
