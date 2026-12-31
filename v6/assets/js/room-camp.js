'use strict';
/* v6 · room-camp.js · round three · the Shared room: a campfire. Owner: camp
   builder. Contract: v6/BUILD.md ("Round three", "The rooms").

   A clearing in the pines past the pond, under the pond's own sky (V6.sky and
   V6.skyPal: night, dusk, day). Snow, two depths of pines, a ring of stones
   round a fire of crossed logs, two logs for benches, and his lantern on the
   snow. He comes in carrying the lantern (from the pond, where he lifted it
   off its post), sets it down at his side, walks along the front of his log
   (K.front rows before its foot), sits, puts a log on the fire (a
   burst of sparks, the flame flaring), and the Shared panel opens; then he
   warms his hands, rubbing them now and then, his breath showing in the
   cold. The fire's light pools on the snow in stepped rings and catches the
   edges of him that face it.

   Where each choice comes from (looked at live on 22 November 2026; frame
   counts and timings read from the GIFs' own frame tables, sizes counted
   pixel by pixel; nothing copied, every grid below is drawn here):
   - jcoulterdesign, the pixel campfire this edition's palette comes from
     (codepen.io/jcoulterdesign/pen/yGgxOY): one CSS animation, "animate
     0.5s infinite steps(1, end)" over 7 keys, so 6 frames of 83 ms (K.flame);
     4 CSS px pixels. Its flame is two-tone (#bd4169 body, #fa8d7c inside), 9
     to 11 px wide, 20 to 32 px tall over a crossed pile 15 px wide and 9
     tall (about twice the pile's width at its tallest); in two of the six
     frames a wisp breaks off the top and rises, and one frame squashes wide
     and low (the bloom, FLAME[5]). Its light is an inner ellipse 30 x 11 px
     breathing a pixel from frame to frame, a lit zone about 45 x 20 and a
     dithered fringe beyond it (about 1, 1.5 and 1.9 times the pile's width;
     squash 0.37 to 0.45); the stones in front cast their shadows toward us,
     and the edges of the person that face the fire are lit salmon (the rim
     light here). He sits on the left, hands out to the fire: so does Leo.
   - saint11 (Pedro Medeiros), Fire (saint11.art/img/pixel-tutorials/
     Fire.gif, 30 frames of 100 ms): a flame is a base that keeps its volume
     while its shape changes, plus particles that detach; waves start bright
     at the bottom every 2 or 3 frames and their tops fade to a point; embers
     flick and move a little. The bright tones stay low in every frame here.
   - Measured campfire loops: hpnemeno, 2D Camp Set (pearleko.itch.io/
     2d-camp-fire-animation), 24 x 32, 6 frames of 80 ms, a teepee of sticks
     21 px wide under a flame about as tall, a 1 px spark off the tip; pottlund,
     Campfire for RPG Games (pottlund.itch.io/campfire-for-rpg-games), 28 x
     28, 5 frames of 200 ms, 2 x 2 embers rising a pixel a frame and shrinking
     to 1; Silas Games, Pixel Campfire FX (silasgamedev.itch.io/pixel-campfire),
     7 frames of 100 ms with smoke and embers; Justin Jet Zorbas, 2D Animated
     Pixel Campfire (justinjetzorbas.itch.io/pixel-campfire), 15 frames of 60
     to 70 ms, its embers holding 2 to 4 frames, then flicking up 4 px.
     Pixeljoint (pixeljoint.com/pixelart/...): aamatniekss, Campfire in the
     night (99443), 80 x 50, 5 frames of 100 ms, a fire in a clearing of pines
     under a moon, its light in two flat steps (rx 7 and 27, squash 0.2) round
     a pile 12 px wide; twaitecreate, By the Campfire (116679), 6 x 100 ms, a
     ring of stones about 30 x 12 round the fire; Pumpkinking4, Campfire
     warmth (93767), 4 x 200 ms, logs as benches round a dithered ash circle
     twice the fire's width; stoned_tato, Meadow Campfire (154748), 6 x 200
     ms, a figure warming his hands; Joecreates, Campfire (100585), 8 x 80 ms,
     the tip breaking off. So: 5 to 8 frames of 80 to 200 ms; the pen's own
     6 x 83 ms is kept, and it beats against the lantern's 7 x 80 ms so the
     two never flicker in step.
   - The pond (world-pond.js): the sky's ladder in Bayer-seamed bands, the
     moon, the far ridge and the two depths of pines (ported here so the two
     places match), the lantern's ember every 2 to 4 s (K.ember), its pool in
     three zones one palette step apart joined by checker seams, breathing on
     the flame's own flicker channel with the outer zone 0.11 s behind
     (Ferrari's torch pool), breath every 3.2 to 4 s (03 T15), the stovepipe
     smoke (fx.smoke) used here by day.
   Numbers this file sets from them: the pile 19 px wide and 10 tall, the
   flame 13 wide and up to 22 tall (about 1.2 times the pile, between the
   itch.io pieces and the pen), the light zones 14, 24 and 36 px (0.7, 1.3 and
   1.9 times the pile) at squash 0.32, the ring of stones 24 x 9, a ring of
   bare ground 40 x 14 where the snow has melted. Embers every 2 to 4 s, one
   in three a pop of three sparks with "fire.pop" (never two pops within
   3 s); 12 sparks when a log goes on, the flame flaring a palette step for
   0.7 s. By day: no light pool, no embers, the smoke column instead.

   His poses are leo.js's (walk, sitdown) and five of this file's
   (V6.leo.defineAction): torch, the lantern held up as he left the pond (the
   last two frames of leo.js's raise); setdown, the lantern lowered to the
   snow; toss, a log from the firewood at his feet lobbed on; warm, seated
   with both hands out to the fire, rubbing them now and then; poke, a stick
   from the firewood and two prods at the fire's foot (one breaker in three,
   every 9 to 15 s; the others are glances up after the embers or back at
   the lantern). The way in
   (about 1.3 s) starts a quarter of the way into the push (K.go, V6.ui.pushing;
   once a transition of another kind is over) and the panel opens as the push
   lands, or at once where there was none (V6.ui.panel.open; ownsPanel). The fire is
   the clearing's one point of interaction ("Add a log": he puts another on).
   Esc with the panel shut leaves for the pond (V6.leave); a deep link to an
   entry, a resize or motion off goes straight to the end of the way in.
   Motion off: a still fire, him seated warming, the panel open at once.
   Sounds (V6.sound, silent until sound.js): the bed "amb.fire" while the
   room is on screen, "fire.log" when a log lands, "fire.pop" with a pop,
   each panned by its x. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.scene || !V6.PAL || !V6.leo) return;

  /* ------------------------------------------------------------ numbers */
  const K = {
    go: 0.24,             // how far into the push he sets off
    flame: 83,            // ms a flame frame: the pen's 6 frames in 0.5 s
    still: 1,             // the frame a still shows (motion off)
    bloom: 5,             // the squash frame
    ember: [3, 1],        // slots of 3 s, an ember in the first 1 s of each: 2 to 4 s apart
    pop: 3,               // s at least between two pops' sounds
    pool: [14, 24, 36],   // the fire's light, three rings (see the header)
    edge: [2, 3, 6],      // half-widths of their dithered edges, px
    squash: 0.32,
    lamp: [3, 6, 9],      // the lantern's own small pool
    lampEdge: [1, 1.5, 3],
    melt: [20, 7],        // the bare ground round the stones
    breath: [3.2, 4.0],   // s between breaths (03 T15)
    breaker: [9, 15],     // s between glances away from the fire (Sea of Stars, 8 to 15 s)
    walk: 44,             // px/s from where he sets the lantern down to his seat (the pond's brisk walk)
    toFire: 31,           // px from his seat to the fire's centre: his feet, the firewood and the stones each on their own ground
    start: 15,            // px left of his seat where he comes in
    front: 3,             // rows his feet stay in front of the log's foot: he walks along it and sits on it from there
    lampAt: 8,            // px to his left where the setdown stands the lantern
    fly: 70,              // ms a step of the log's flight, three steps
    flare: 0.7,           // s the fire burns a step brighter after a log goes on
    sparks: 12,           // sparks a log throws up
    panel: 0.12           // s after the log lands before the panel opens
  };

  /* ------------------------------------------------------------ helpers */
  const PAL = V6.PAL, col = V6.col, hash = V6.hash;
  const SL = PAL.slate, FL = PAL.flame, WD = PAL.wood, INK = PAL.ink;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const BT = new Float32Array(16);
  for (let i = 0; i < 16; i++) BT[i] = (V6.BAYER[i] + 0.5) / 16;
  const bt = (x, y) => BT[(x & 3) | ((y & 3) << 2)];
  function put(g, x, y, c) {
    x += g.ox; y += g.oy;
    if (x < g.cx0 || y < g.cy0 || x >= g.cx1 || y >= g.cy1) return;
    g.buf[y * g.W + x] = c;
  }
  function peek(g, x, y) {
    x += g.ox; y += g.oy;
    if (x < 0 || y < 0 || x >= g.W || y >= g.H) return 0;
    return g.buf[y * g.W + x];
  }
  const FT = FL.map(col);   // the flame ramp, packed: deep .. palest

  /* ------------------------------------------------------------ colours
     Everything from V6.PAL, mostly through the sky's own ramps, as on the pond. */
  const SKC = {};
  function sk(sky) {
    sky = sky || V6.sky || 'night';
    if (SKC[sky]) return SKC[sky];
    const S = V6.skyPal(sky), sl = SL;
    const c = {
      key: sky, night: sky === 'night', dusk: sky === 'dusk', day: sky === 'day', S,
      ladder: (PAL.ladder[sky] || S.sky).slice(),
      snow: S.snow.slice(), ground: S.ground.slice(), tree: S.tree.slice(),
      lit: !!(S.light && S.light.length)
    };
    /* far pines one step lighter than the near ones; by day the haze (the pond's) */
    c.far = c.day ? [sl[5], sl[6], sl[7]] : c.dusk ? [PAL.plum[2], PAL.ladder.dusk[1], PAL.plum[3]] : [c.tree[2], c.tree[3], sl[4]];
    /* the light pool: each snow or ground colour takes the light at its own
       brightness and the next two; the palest light is left out (a glow, not a hole) */
    c.map = c.lit ? V6.fx.lit([...S.snow, ...S.ground], [...S.light, ...S.snowLight.slice(0, -1)]) : null;
    return (SKC[sky] = c);
  }

  /* ------------------------------------------------------------ the sky
     Flat bands of the sky's ladder meeting in Bayer seams of up to 7 rows
     (the pond's bands(): fx.skyBands' rule, 04 F18 and F19). */
  function bands(g, C, edges, y0, y1) {
    const W = g.W, buf = g.buf;
    const seams = edges.map((e, i) => Math.max(2, Math.min(7, i ? e - edges[i - 1] : 99, i < edges.length - 1 ? edges[i + 1] - e : 99)));
    for (let y = Math.max(0, y0); y < Math.min(g.H, y1); y++) {
      let k = 0;
      while (k < edges.length && y >= edges[k] + seams[k] / 2) k++;
      const row = y * W;
      if (k < edges.length && y >= edges[k] - seams[k] / 2) {
        const a = C[k], b = C[k + 1], lv = (y - (edges[k] - seams[k] / 2) + 0.5) / seams[k], yb = (y & 3) << 2;
        for (let x = 0; x < W; x++) buf[row + x] = lv > BT[(x & 3) | yb] ? b : a;
      } else buf.fill(C[Math.min(k, C.length - 1)], row, row + W);
    }
  }

  /* ------------------------------------------------------------ pines
     The pond's pines in two depths (05 R19, R20, §10), the same tiers from
     the same seeds: a cone of tiers spreading fast and drooping at the tips,
     the underside a row of shade; snow in clumps on the lit upper left of
     each near tier; far pines one step lighter, only a fleck of snow. */
  const SPR = new Map();
  function cached(key, fn) { let s = SPR.get(key); if (!s) { s = fn(); SPR.set(key, s); } return s; }
  function pineTiers(h, seed) {
    const R = V6.rng(seed), body = h - 2, T = [];
    const tip = 4 + (R() < 0.5 ? 1 : 0);
    T.push([tip, 0, 1]);
    let y = tip, prevFoot = 1;
    while (y < body) {
      let n = Math.round(4.6 + (y / body) * 4 + (R() - 0.5) * 2);
      n = Math.max(3, Math.min(n, body - y));
      if (body - y - n < 4) n = body - y;
      const u = (y + n) / body;
      const foot = Math.max(prevFoot + 1, Math.round(h * 0.215 * Math.pow(u, 0.85) + (R() - 0.5) * 1.4));
      const top = Math.max(1, prevFoot - 1 - (R() < 0.45 ? 1 : 0));
      T.push([n, top, foot]);
      y += n; prevFoot = foot;
    }
    return T;
  }
  function pine(h, v, near, sky) {
    return cached('pine' + (near ? 'N' : 'F') + h + ':' + v + '|' + sky, () => {
      const c = sk(sky);
      const T = pineTiers(h, h * 31 + v * 7 + (near ? 0 : 500));
      const rows = T.reduce((a, t) => a + t[0], 0), trunk = 2;
      const half = Math.max.apply(null, T.map(t => t[2])) + 1;
      const w = half * 2 + 1, cx = half;
      const tr = near ? [col(c.tree[0]), col(c.tree[1]), col(c.tree[2])] : [col(c.far[0]), col(c.far[0]), col(c.far[1])];
      const sn = [col(c.snow[0]), col(c.snow[1]), col(c.snow[2])];
      const s = V6.make(w, rows + trunk, g => {
        let y = 0;
        T.forEach(([n, a, b], ti) => {
          for (let r = 0; r < n; r++, y++) {
            const hw = Math.round(a + (b - a) * Math.pow(r / Math.max(1, n - 1), 0.8));
            const last = r === n - 1 && ti > 0;
            for (let x = -hw; x <= hw; x++) {
              let cc = x < 0 ? tr[1] : x > 0 ? tr[0] : (ti === 0 ? tr[1] : tr[0]);
              if (last && x > -hw + 1) cc = tr[0];
              else if (!last && x === -hw) cc = tr[2];
              g.p(cx + x, y, cc);
            }
            if (last && hw > 1) { g.p(cx - hw - 1, y, tr[1]); g.p(cx + hw + 1, y, tr[0]); }
            if (!near) { if (r === 0 && ti > 1 && hw > 1 && hash(ti, h, v) < 0.6) g.p(cx - hw, y, sn[0]); continue; }
            if (ti === 0) { if (r === 1) g.p(cx, y, sn[2]); if (r === 2) g.p(cx - 1, y, sn[1]); continue; }
            if (r === 0) {
              for (let x = -hw; x <= 0; x++) if (x > -hw || hash(x, ti, h + v) < 0.7) g.p(cx + x, y, x === -hw ? sn[1] : sn[2]);
              if (hw > 1) g.p(cx + 1, y, sn[0]);
            } else if (r === 1 && hw > 1) {
              const end = -Math.ceil(hw * 0.45);
              for (let x = -hw; x <= end; x++) g.p(cx + x, y, sn[1]);
              g.p(cx + end + 1, y, sn[0]);
            } else if (r === 2 && hw > 3 && hash(ti, 3, h + v) < 0.5) g.p(cx - hw, y, sn[0]);
            if (last && hw > 1) g.p(cx - hw - 1, y, sn[1]);
          }
        });
        for (let k = 0; k < trunk; k++) { g.p(cx, rows + k, col(WD[0])); if (near) g.p(cx - 1, rows + k, col(WD[1])); }
      });
      s.ax = cx; s.ay = rows + trunk - 1;
      return s;
    });
  }

  /* ------------------------------------------------------------ the fire
     The flame: 13 x 22, its centre on column 6, its bottom row among the
     logs. o outer (flame 1, the pen's body colour), m (flame 2), s salmon
     (flame 3, the pen's inside), c the pale core (flame 4), d a cooling
     wisp (flame 0). Frames 0 to 4 sway and shed their tips; frame 5 is the
     bloom, squat and wide, its tongues thrown off as pieces (the pen's f5). */
  const FLAME = [
    [ // 0: an S, the tip over to the left; a flick at the right
      '....o........', '....oo.......', '.....o.......', '.....oo......', '......o......', '.....omo.....',
      '.....oso.....', '....omso.....', '....omsmo..o.', '...omssmo.oo.', '...omssmmomo.', '..omsssmmo...',
      '..omssssmo...', '.omsscssmmo..', '.omscccsmmo..', '.omscccssmo..', 'omsscccssmmo.', 'omscccccsmmo.',
      'omscccccssmo.', '.omscccsssmo.', '.oomsssssmo..', '...oommmmo...'
    ],
    [ // 1: straight and tall, a neck pinching near the top
      '......o......', '......o......', '.....oo......', '.....om......', '......o......', '......o......',
      '.....omo.....', '.....oso.....', '.o..omso.....', '.oo.omsmo....', '..oomssmo....', '..omssssmo...',
      '..omsscsmo...', '.omsscssmmo..', '.omscccssmo..', '.omscccssmmo.', 'omsscccsssmo.', 'omscccccssmo.',
      'omscccccssmo.', '.omscccssmmo.', '.oomssssmmo..', '...oommmmo...'
    ],
    [ // 2: over to the right; the top breaks away
      '........o....', '.......oo....', '.......o.....', '.............', '.......o.....', '......oo.....',
      '......omo....', '......omo....', '.....omso....', '..o..omsmo...', '..oo.omssmo..', '..omoomssmo..',
      '...omsssmmo..', '...omscssmo..', '..omscccsmmo.', '..omscccssmo.', '.omsscccssmmo', '.omscccccssmo',
      '.omscccccssmo', '.omsscccsssmo', '..oomsssssmo.', '....oommmmo..'
    ],
    [ // 3: lower and fuller, the piece rising and cooling
      '........d....', '.......do....', '.............', '.............', '.............', '.............',
      '......o......', '......oo.....', '.....omo.....', '.....omso....', '....omssmo...', '...omsssmo...',
      '...omscssmo..', '..omsccssmo..', '..omscccsmmo.', '.omsscccssmo.', '.omscccccsmo.', 'omsscccccsmmo',
      'omscccccccsmo', '.omscccccssmo', '.oomssssssmo.', '...oommmmmo..'
    ],
    [ // 4: climbing again, a tongue up the right side
      '.............', '.............', '.....o.......', '.....oo......', '......o......', '......oo.....',
      '......omo....', '.....omso..o.', '.....omso..o.', '....omsmo.oo.', '....omssmoomo', '...omsssmmmo.',
      '...omscssmo..', '..omscccsmo..', '..omscccssmo.', '.omsscccssmo.', '.omscccccsmmo', 'omsscccccssmo',
      'omscccccccsmo', '.omscccccssmo', '.oomssssssmo.', '...oommmmmo..'
    ],
    [ // 5: the bloom: squat and wide, its tongues thrown off as pieces
      '.............', '..o..........', '..o......o...', '.........oo..', '....o.....o..', '....oo.......',
      '.....o..o....', '.o...omoo....', '.oo.omsmo..o.', '..oomssmo.oo.', '..omsssmmomo.', '.omssscsmmo..',
      '.omsscccsmmo.', 'omsscccccsmo.', 'omscccccccsmo', 'omscccccccsmo', 'omscccccccsmo', 'omscccccccsmo',
      'omsscccccssmo', '.omscccccsmo.', '.oomsssssmmo.', '...oommmmmo..'
    ]
  ];
  const TONE = { d: 0, o: 1, m: 2, s: 3, c: 4 };
  /* each frame as (dx, dy, tone) triplets from the bottom centre: no lookups per pixel */
  const FLAME_PTS = FLAME.map(rows => {
    const pts = [], h = rows.length;
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (TONE[r[i]] !== undefined) pts.push(i - 6, j - (h - 1), TONE[r[i]]); });
    return new Int8Array(pts);
  });

  /* the pile: two logs crossed into a low teepee, 2:1 slopes (the cleanest
     pixel diagonal), lit on their upper faces, the near log in front, the
     cut ends at the bottom showing their pale grain (e). The flame is drawn
     between its two halves: it swallows the crossing (the upper rows, drawn
     first) and the legs stand in front of its base, their inner faces
     glowing (g, G), the coals showing in the gap between them. */
  const PILE = [
    '......kk...kk......',
    '.....kLLkkkLLk.....',
    '.....kllLLLllk.....',
    '.....kuullLLuk.....',
    '...kkLLgGGglLLkk...',
    '.kkLLllugkgullLLkk.',
    'keLlluukk.kkuullLek',
    'keluukk.....kkuulek',
    'kEukk.........kkuEk',
    '.kk.............kk.'
  ];
  const PILE_SPLIT = 4;   // rows above it behind the flame, the rest in front
  /* stones round the fire: three shapes, lit from the upper left (L l m d);
     the face toward the fire takes its warm light (w) at night and dusk */
  const STONE = {
    a: ['.LLl.', 'LLlll', 'lllmd'],
    b: ['.Ll.', 'Lllm', 'lmmd'],
    c: ['..LLl.', '.Llllm', 'Lllmmd']
  };
  /* the ring: [dx, dy (the foot row from the fire's centre), shape]; the back
     arc is drawn before the fire, the front arc after the logs */
  const RING_BACK = [[-11, -2, 'b'], [-6, -4, 'a'], [0, -5, 'c'], [6, -4, 'a'], [11, -2, 'b']];
  const RING_FRONT = [[-13, 2, 'a'], [-7, 4, 'c'], [0, 5, 'a'], [7, 4, 'b'], [13, 2, 'c']];
  /* firewood at his feet: two short logs, one on the other, cut ends to the left */
  const WOOD = [
    '.kkkkkk.',
    'keLLLLLk',
    'kEluluuk',
    'kkkkkkkk',
    'keLLLLLk',
    'kEuluuuk',
    '.kkkkkk.'
  ];
  /* the log in his hand and in the air: level, then tipped as it turns */
  const LOG_LEVEL = ['.kkkkk.', 'keLLLLk', 'kEuuuuk', '.kkkkk.'];
  const LOG_TIPPED = ['...kkk', '..keLk', '.kLuk.', 'keuk..', 'kEk...', '.k....'];
  /* the lantern he carried: leo.js's own grid (the prop in his hand), so it
     is the same lantern on the snow; its flame flickers between two fills */
  const LANTERN = ['.ooo.', 'o...o', '.ooo.', 'oKKKo', 'oFfFo', 'ofYfo', 'oFfFo', 'oKKKo'];

  function woodPal() {
    return { k: INK, L: WD[3], l: WD[2], u: WD[1], U: WD[0], e: WD[4], E: WD[3], c: WD[2], g: FL[1], G: FL[2] };
  }
  function art(name, sky) {
    return cached('art:' + name + '|' + (sky || ''), () => {
      const c = sky ? sk(sky) : null;
      let s;
      if (name === 'pileBack' || name === 'pileFront') {
        const back = name === 'pileBack', blank = '.'.repeat(PILE[0].length);
        s = V6.sprite(PILE.map((r, j) => (j < PILE_SPLIT) === back ? r : blank), woodPal()); s.ax = 9; s.ay = PILE.length - 1;
      }
      else if (name === 'wood') { s = V6.sprite(WOOD, woodPal()); s.ax = 0; s.ay = WOOD.length - 1; }
      else if (name === 'logLevel') { s = V6.sprite(LOG_LEVEL, woodPal()); s.ax = 3; s.ay = 1; }
      else if (name === 'logTipped') { s = V6.sprite(LOG_TIPPED, woodPal()); s.ax = 3; s.ay = 2; }
      else if (name === 'lanternA' || name === 'lanternB') {
        const fl = name === 'lanternA' ? { F: FL[3], f: FL[4], Y: FL[5] } : { F: FL[2], f: FL[3], Y: FL[5] };
        s = V6.sprite(LANTERN, Object.assign({ o: INK, K: WD[1] }, fl)); s.ax = 2; s.ay = LANTERN.length - 1;
      } else if (name.indexOf('stone') === 0) {
        // stonea-front etc.: the shape, and which face the fire lights
        const shape = STONE[name[5]], front = name.indexOf('front') > 0;
        const rows = shape.slice();
        const w = c && c.lit ? (front ? 0 : rows.length - 1) : -1;   // the row facing the fire
        const pal = { L: SL[6], l: SL[5], m: SL[4], d: SL[3], w: c && c.lit ? S2(c) : SL[6] };
        if (w >= 0) rows[w] = rows[w].replace(/[Ll]/g, 'w');
        s = V6.sprite(rows, pal, { outline: INK });
        s.ax = (s.W >> 1); s.ay = s.H - 1;
      }
      return s;
    });
  }
  const S2 = c => c.S.light[c.S.light.length - 1];   // the sky's warmest light: the fire's tint on stone and wood
  /* a log lying on the snow: len px long, 6 px thick; its cut end on the
     left, pale grain round a darker heart; bark in three tones with a few
     seams; snow on its top except over cols [s0, s1) (where he sits); the
     end toward the fire warm at night and dusk ('right': the bark end glows,
     'left': the cut face takes the light) */
  function logSprite(len, sky, s0, s1, warm) {
    return cached('log' + len + ':' + s0 + ':' + s1 + ':' + (warm || '') + '|' + sky, () => {
      const c = sk(sky);
      const FACE = ['.ee', 'eEe', 'ece', 'eEe', 'eee', '.ee'];
      const BODY = ['L', 'l', 'l', 'l', 'u', 'U'];
      const rows = [];
      for (let r = 0; r < 6; r++) {
        let s = '';
        for (let x = 0; x < len; x++) {
          if (x < 3) { const f = FACE[r][x]; s += warm === 'left' && c.lit && f === 'e' ? 'w' : f; continue; }
          let ch = BODY[r];
          if ((r === 2 || r === 3) && hash(x >> 1, r, len) < 0.18) ch = 'u';          // a seam in the bark
          if (x === len - 1 && (r === 0 || r === 5)) ch = '.';                        // a rounded far end
          if (warm === 'right' && c.lit && x >= len - 2 && r >= 1 && r <= 3) ch = r === 2 ? 'G' : 'g';
          s += ch;
        }
        rows.push(s);
      }
      // snow along the top, broken where it slid off and where he sits
      const top = [];
      let any = false;
      for (let x = 0; x < len; x++) {
        const v = hash(x, 3, len + 7);
        const on = x >= 1 && x < len - 1 && !(x >= s0 && x < s1) && v > 0.25;
        top.push(on ? (v < 0.4 ? 'n' : 'N') : '.');          // mostly the palest snow, so it reads against the snow behind
        any = any || on;
      }
      if (any) rows.unshift(top.join(''));
      const pal = Object.assign(woodPal(), { n: c.snow[1], N: c.snow[2], w: c.lit ? S2(c) : WD[4] });
      const s = V6.sprite(rows, pal, { outline: INK });
      s.ax = 1; s.ay = s.H - 1;       // anchor: the log's left end on its foot row (its top lit row is 6 up: leo.js's seat)
      return s;
    });
  }

  /* ------------------------------------------------------------ his poses
     Built on leo.js's seated pose (A.sit: the body 5 px back and 4 down on
     the bench, thighs on the seat, hands on the knees) and its arm fields:
     anAt / afAt put a wrist at a point, hn / hf the hands (open: the palm
     and one more pixel ahead of it), lean shears the torso forward, h moves
     the head, es the eyes. */
  const F = (d, o) => Object.assign({ d }, o || {});
  const SITF = { b: [-5, 4], hip: 4, sit: 1, ln: [[-6, -8], [-1, -8], [-1, -5]], lf: [[-4, -8], [2, -8], [2, -5]], thighs: 1 };
  const sit = o => Object.assign({}, SITF, o || {});
  const LANT = [{ id: 'lantern' }];
  /* torch: the lantern held up beside his head as he left the pond with it
     (leo.js's raise, its last two frames: the flame flickering, and its light
     on him, light: true), so the dissolve shows him arriving as he went */
  const UP = { an: [[0, -3], [1, -6]], es: [0, -1], h: [0, -1] };
  V6.leo.defineAction('torch', { loop: true, blink: true, light: true, still: 0, frames: [
    F(300, Object.assign({ props: [{ id: 'lantern', up: 1 }] }, UP)),
    F(300, Object.assign({ props: [{ id: 'lantern', up: 1, f: 1 }] }, UP))
  ] });
  /* setdown: the lantern down from where he held it up, to his chest, out to
     his side, then a crouch that stands it on the snow beside him, clear of
     his feet (its foot on the ground row, K.lampAt to his left, where the
     scene's own lantern takes over) */
  V6.leo.defineAction('setdown', { loop: false, still: 2, frames: [
    F(90, { an: [[2, 2], [6, 0]], props: LANT, es: [1, 1] }),
    F(90, { b: [0, 1], hip: 1, anAt: [-6, -11], props: LANT, es: [0, 1], fl: 'r1' }),
    F(150, { b: [-1, 3], hip: 3, h: [0, 1], ey: 'd', anAt: [-K.lampAt - 1, -10], props: LANT, fl: 'r2' })
  ] });
  /* warm: seated, leaning to the fire, both hands out with open palms, a
     breath on the second frame; then a rub, the hands closing and sliding
     past each other in four 130 ms frames (saint11's idle: 1 px moves) */
  const HANDS = { lean: 2, h: [1, 0], es: [1, 0], hn: 'open', hf: 'open' };
  const RUB = { lean: 2, h: [1, 0], es: [1, 1], hn: 'fist', hf: 'fist' };
  V6.leo.defineAction('warm', { loop: true, blink: true, look: true, still: 0, frames: [
    F(520, sit(Object.assign({}, HANDS, { anAt: [4, -10], afAt: [7, -13] }))),
    F(460, sit(Object.assign({}, HANDS, { b: [-5, 5], anAt: [4, -9], afAt: [7, -12], fl: 'r1' }))),
    F(520, sit(Object.assign({}, HANDS, { anAt: [4, -10], afAt: [7, -13], fl: 'r2' }))),
    F(130, sit(Object.assign({}, RUB, { anAt: [3, -11], afAt: [4, -12] }))),
    F(130, sit(Object.assign({}, RUB, { anAt: [4, -12], afAt: [3, -11] }))),
    F(130, sit(Object.assign({}, RUB, { anAt: [3, -11], afAt: [4, -12] }))),
    F(130, sit(Object.assign({}, RUB, { anAt: [4, -12], afAt: [3, -11] })))
  ] });
  /* toss: down to the firewood at his feet, a log to his lap, then an
     underhand lob, letting go forward and up (the log leaves the far hand on
     frame 3), and the follow-through */
  const TOSS_AT = [8, -16];   // the far wrist at the release
  V6.leo.defineAction('toss', { loop: false, then: 'warm', still: 4, frames: [
    F(100, sit({ lean: 3, h: [1, 1], ey: 'd', anAt: [0, -9], afAt: [8, -7], hf: 'grip' })),
    F(100, sit({ lean: 2, h: [1, 0], es: [1, 0], anAt: [0, -9], afAt: [3, -10], hf: 'grip' })),
    F(90, sit({ lean: 1, h: [0, 0], es: [1, 0], anAt: [0, -9], afAt: [0, -9], hf: 'grip' })),
    F(80, sit({ lean: 2, h: [1, -1], es: [1, -1], anAt: [1, -10], afAt: TOSS_AT, hf: 'open' })),
    F(140, sit({ lean: 2, h: [1, 0], es: [1, 0], anAt: [2, -10], afAt: [7, -13], hf: 'open' }))
  ] });

  /* poke: now and then a stick from the firewood, two prods at the fire's
     foot (sparks fly from the tip on frames 2 and 4), the stick put back.
     The stick is leo.js's own shovel prop without a blade: a wood line
     through both gripping hands, outlined with him. */
  const STICK = (a, z) => [{ id: 'shovel', a, z, blade: [], bx: 0, by: 0 }];
  const HOLD = sit({ lean: 2, h: [1, 0], es: [1, 1], anAt: [1, -11], afAt: [5, -9], hn: 'grip', hf: 'grip', props: STICK([-2, -13], [20, -5]) });
  const PROD = sit({ lean: 3, h: [1, 0], es: [1, 1], anAt: [2, -11], afAt: [6, -9], hn: 'grip', hf: 'grip', props: STICK([-1, -12], [22, -4]) });
  const REACH = sit({ lean: 3, h: [1, 1], ey: 'd', anAt: [0, -9], afAt: [8, -7], hf: 'grip' });
  V6.leo.defineAction('poke', { loop: false, then: 'warm', still: 1, frames: [
    F(110, REACH), F(220, HOLD), F(100, PROD), F(170, HOLD), F(100, PROD), F(260, Object.assign({}, HOLD, { fl: 'r1' })), F(110, REACH)
  ] });

  /* ------------------------------------------------------------ the scene */
  V6.scene('camp', {
    kind: 'room', topic: 'shared', title: 'Campfire', fxIn: 'push', fxOut: 'push',
    create(ctx) { return create(ctx); }
  });

  function create(ctx) {
    let W = V6.stage.W, H = V6.stage.H;
    let Lo = null, bg = null, bgKey = '';
    const inst = { ownsPanel: true };
    const L = V6.leo.make({ outfit: 'shared', surface: 'snow', x: 0, y: 0, facing: 1 });
    const st = {
      phase: 'idle',        // idle | wait | setdown | walk | sit | toss | warm
      down: false,          // the lantern is on the snow
      held: false,          // a log in his hand
      fly: null,            // the log in the air { age, x0, y0, x1, y1 }
      flareT: -99,          // when the last log landed
      panelT: -1,           // when to open the panel
      nextBreath: -1, nextBreak: -1, breaking: 0,
      wayT: 0,              // s since the way in began
      popK: -1, lastPop: -99,
      bed: null
    };
    let stars = null, snow = null, smoke = null;

    /* the one point of interaction in the clearing: the fire. Hover or focus
       rings its logs in the spark colour (hot.js); a click, Enter or Space
       has him put another log on. The panel is the room's menu. */
    const fireBtn = V6.ui.hotspot(ctx.layer, { x: 0, y: 0, w: 10, h: 10, label: 'Add a log', plate: 'top', onActivate: () => addLog() });
    fireBtn.classList.add('camp-fire');
    const FIRE = 'camp:fire';
    if (V6.hot && V6.hot.track) V6.hot.track(fireBtn, FIRE, { visit: false });
    const fireBox = () => ({ x: Lo.Fx - 10, y: Lo.Fy - 26, w: 21, h: 28 });
    function placeHot() { const b = fireBox(); V6.ui.move(fireBtn, b.x, b.y, b.w, b.h); }
    function addLog() {
      if (st.phase !== 'warm') return;
      if (!V6.motion) { V6.sound.play('fire.log', { x: Lo.Fx }); return; }   // a still has no sparks to show
      if (L.action === 'toss' || st.fly || st.held) return;
      st.breaking = 0; L.lookAt(null);
      L.set('toss');
    }

    /* sparks: a small fixed pool, no allocation after this */
    const NS = 28;
    const SX = new Float32Array(NS), SY = new Float32Array(NS), SVX = new Float32Array(NS), SVY = new Float32Array(NS);
    const SA = new Float32Array(NS), SLF = new Float32Array(NS), SON = new Uint8Array(NS);
    function burst(x, y, n, power) {
      if (!V6.motion) return;
      for (let i = 0, j = 0; i < n; i++) {
        while (j < NS && SON[j]) j++;
        if (j >= NS) break;
        SON[j] = 1; SX[j] = x + (Math.random() - 0.5) * 7; SY[j] = y - Math.random() * 3;
        SVX[j] = (Math.random() - 0.5) * 46 * power; SVY[j] = -(28 + Math.random() * 46) * power;
        SA[j] = 0; SLF[j] = 0.5 + Math.random() * 0.6;
      }
    }
    function sparksTick(dt) {
      for (let j = 0; j < NS; j++) {
        if (!SON[j]) continue;
        SA[j] += dt;
        if (SA[j] >= SLF[j]) { SON[j] = 0; continue; }
        SVY[j] += 34 * dt; SVX[j] *= 1 - Math.min(1, 1.4 * dt);
        SX[j] += SVX[j] * dt; SY[j] += SVY[j] * dt;
      }
    }
    function sparksDraw(g) {
      for (let j = 0; j < NS; j++) {
        if (!SON[j]) continue;
        const u = SA[j] / SLF[j], x = Math.round(SX[j]), y = Math.round(SY[j]);
        if (u > 0.55 && hash(j, Math.floor(SA[j] * 12.5), 57) < 0.3) continue;   // a cooling spark flicks
        put(g, x, y, u < 0.2 ? FT[4] : u < 0.45 ? FT[3] : u < 0.75 ? FT[2] : FT[1]);
        if (u < 0.18) put(g, x, y + 1, FT[2]);                                     // a short trail at first
      }
    }
    function sparksClear() { SON.fill(0); }

    /* the frames of his own actions: the log comes up in his hand, then flies */
    V6.leo.onFrame((who, action, k) => {
      if (who !== L) return;
      if (action === 'toss') {
        if (k >= 1 && k < 3 && !st.fly) st.held = true;
        else if (k >= 3 && st.held) { st.held = false; launch(); }
      } else if (action === 'poke' && (k === 2 || k === 4)) {
        burst(L.x + 23, L.y - 6, 3, 0.6);                       // sparks off the prodded log
        pop(L.x + 23);
      }
    });
    /* a crackle, never two within K.pop s */
    function pop(x) {
      const t = V6.t;
      if (t - st.lastPop < K.pop) return;
      st.lastPop = t;
      V6.sound.play('fire.pop', { x });
    }

    /* ---------------------------------------------------- layout
       The group (his log and him, the fire, the far log) sits in what the
       panel leaves: on a desktop the left of the stage, on a phone the top
       part above the sheet (V6.ui.panel.guess, predicted before it opens). */
    function guess() {
      const p = V6.ui && V6.ui.panel && V6.ui.panel.guess ? V6.ui.panel.guess() : null;
      const s = V6.ui && V6.ui.safe ? V6.ui.safe() : { top: 0, bottom: 0, right: 0 };
      return p || { top: s.top, bottom: s.bottom, right: s.right, left: 0 };
    }
    function plan() {
      const gs = guess();
      const x0 = gs.left || 0, y0 = gs.top || 0;
      const fw = Math.max(130, W - x0 - (gs.right || 0)), fh = Math.max(50, H - y0 - (gs.bottom || 0));
      const lo = { W, H, x0, y0, fw, fh };
      lo.Fx = Math.round(x0 + fw * 0.5 + 10);
      lo.seatX = lo.Fx - K.toFire;
      lo.startX = lo.seatX - K.start;
      lo.Ly = Math.round(y0 + fh - (fh < 84 ? 7 : 13));               // room under it for the light and the stones (on a short phone, the stones)
      lo.Fy = lo.Ly - 1;
      lo.Hy = lo.Ly - clamp(Math.round(fh * 0.28), 22, 38);          // the foot of the near pines
      lo.farBase = lo.Hy - 3;
      lo.skyBottom = lo.farBase + 1;
      lo.moon = { x: Math.round(x0 + Math.max(22, fw * 0.16)), y: y0 + 13 };
      lo.lantern = { x: lo.startX - K.lampAt, y: lo.Ly };             // where the setdown stands it
      lo.bench = { x: lo.seatX - 13, y: lo.Ly - K.front, len: 18 };   // his log, its foot behind his: the seat spans seatX - 10 .. + 1
      lo.far = { x: lo.Fx + 17, y: lo.Fy - 4, len: 20 };              // the log beyond the fire
      lo.wood = { x: lo.seatX + 6, y: lo.Ly - 1 };                    // the firewood beside his feet
      lo.key = [W, H, lo.Fx, lo.Ly, lo.Hy].join(',');
      return lo;
    }
    function layout(force) {
      W = V6.stage.W; H = V6.stage.H;
      const lo = plan();
      // the panel opening may move the margins by a pixel or two: keep the scene where it is
      if (!force && Lo && Lo.W === W && Lo.H === H && Math.abs(lo.Ly - Lo.Ly) <= 3 && Math.abs(lo.Fx - Lo.Fx) <= 3) return false;
      Lo = lo;
      if (st.bed && st.bed.set) { try { st.bed.set({ x: lo.Fx }); } catch (e) { /* the silent stand-in */ } }
      const avoid = { x: lo.moon.x, y: lo.moon.y, r: 10 };
      if (!stars) stars = V6.fx.stars({ seed: 71, x: 0, y: 0, w: W, h: lo.skyBottom, avoid, on: 'sky' });
      else stars.set({ w: W, h: lo.skyBottom, avoid });
      stars.resize(W, H);
      if (!snow) snow = V6.fx.snow({ seed: 72, horizon: lo.Hy + 2, density: 1 });
      else snow.set({ horizon: lo.Hy + 2 });
      snow.resize(W, H);
      /* by day a thin column of smoke from the flame's top (the hut's stovepipe smoke, fx.smoke) */
      if (!smoke) smoke = V6.fx.smoke({ seed: 74, x: lo.Fx, y: lo.Fy - 25, rise: 40, lean: 3 });
      else smoke.set({ x: lo.Fx, y: lo.Fy - 25 });
      bgKey = '';
      placeHot();
      return true;
    }

    /* ---------------------------------------------------- the world cache */
    function buildBg() {
      const lo = Lo, sky = V6.sky, c = sk(sky);
      const key = lo.key + '|' + sky;
      if (bg && bgKey === key && bg.W === W && bg.H === H) return;
      bgKey = key;
      if (!bg || bg.W !== W || bg.H !== H) bg = new V6.Surface(W, H);
      const g = bg, R = V6.rng(2207 + W * 7 + H * 3);
      const snowC = c.snow.map(col), grd = c.ground.map(col);
      /* 1 the sky */
      const L7 = c.ladder.map(col), n = L7.length, sb = lo.skyBottom;
      const edges = [];
      if (c.night) for (let i = 1; i < n; i++) edges.push(Math.round(sb * i / n));
      else {
        // dusk keeps its glow low by the trees, day its deep blues high
        const a = Math.max(8, Math.round(sb * (c.dusk ? 0.4 : 0.3)));
        const top = c.dusk ? 3 : 2;
        for (let i = 1; i <= top; i++) edges.push(Math.round(a * i / top));
        const rest = Math.max(8, sb - a), m = n - 1 - top;
        for (let i = 1; i <= m; i++) edges.push(Math.round(a + rest * i / (m + 1)));
      }
      bands(g, L7, edges, 0, sb + 2);
      /* 2 the moon at night and dusk (03 T13: 11 px, the checker halo at night) */
      if (!c.day) V6.fx.moon(g, lo.moon.x, lo.moon.y, { r: 5, phase: 'full', sky });
      /* 3 the far ridge in the haze with small pines along its crest (03 T18) */
      const far = c.far.map(col);
      const ridge = x => lo.farBase - 6 - Math.round(3.5 * Math.sin(x / 47 + 2.1) + 2.5 * Math.sin(x / 19 + 1.4) + 1.2 * Math.sin(x / 7.3));
      for (let x = 0; x < W; x++) {
        const y = ridge(x);
        g.r(x, y, 1, sb + 3 - y, far[0]);
        put(g, x, y, far[1]);
      }
      for (let x = -3; x < W + 4; x += 3 + Math.floor(R() * 5)) {
        const h = 9 + Math.floor(R() * 8);
        g.spr(pine(h, Math.floor(R() * 3), false, sky), x, ridge(x) + 2);
      }
      /* 4 the clearing's snow, from the trees' feet down */
      g.r(0, sb + 1, W, H - sb - 1, snowC[1]);
      /* 5 the near pines round the clearing: groups and gaps, tall ones
         framing the fire, none tall enough to cross the moon */
      const trees = [];
      for (let x = -8; x < W + 12;) {
        const roll = R();
        let h = roll < 0.25 ? 24 + Math.floor(R() * 8) : roll < 0.8 ? 30 + Math.floor(R() * 12) : 42 + Math.floor(R() * 10);
        if (Math.abs(x - (lo.Fx - 66)) < 7 || Math.abs(x - (lo.Fx + 70)) < 7) h = 50;
        h = Math.min(h, Math.max(20, lo.Hy - lo.y0 - 4));                      // under the HUD's top band
        if (Math.abs(x - lo.moon.x) < 11) h = Math.min(h, Math.max(18, lo.Hy - lo.moon.y - 9));
        trees.push({ x, h, v: Math.floor(R() * 4), y: lo.Hy + Math.floor(R() * 3) });
        if (R() < 0.35 && h > 32) trees.push({ x: x + 5 + Math.floor(R() * 3), h: Math.max(22, h - 10 - Math.floor(R() * 10)), v: Math.floor(R() * 4), y: lo.Hy + 1 + Math.floor(R() * 2) });
        x += 9 + Math.floor(R() * 10) + (R() < 0.22 ? 12 + Math.floor(R() * 14) : 0);
      }
      trees.sort((a, b) => a.h - b.h).forEach(t => g.spr(pine(t.h, t.v, true, sky), t.x, t.y));
      /* the trees' feet in their own shade, a dithered row under it */
      for (let x = 0; x < W; x++) {
        put(g, x, lo.Hy + 1, snowC[0]);
        if (bt(x, lo.Hy + 2) < 0.5) put(g, x, lo.Hy + 2, snowC[0]);
      }
      /* low drifts: long faint crests a step lighter (snow settles flat, 05 T18) */
      const camp = (x0, x1, y) => y > lo.Ly - 36 && y < lo.Ly + 13 && x1 > lo.lantern.x - 14 && x0 < lo.far.x + lo.far.len + 10;   // nothing behind the group
      for (let i = 0; i < Math.round(W / 30) + 4; i++) {
        const x0 = Math.floor(R() * W), y0 = lo.Hy + 5 + Math.floor(R() * Math.max(4, H - lo.Hy - 8)), len = 14 + Math.floor(R() * 30);
        if (camp(x0, x0 + len, y0)) continue;
        for (let x = 0; x < len; x++) {
          const u = x / len;
          if ((u < 0.15 || u > 0.85) && (x & 1)) continue;
          put(g, x0 + x, y0 + (u > 0.55 ? 1 : 0), snowC[2]);
          if (u > 0.2 && u < 0.7 && (x % 7) === 3) put(g, x0 + x, y0 + 1, snowC[0]);   // its shaded lee
        }
      }
      /* dry grass through the snow in a few clumps, as the pond's reeds */
      const reed = (c.day ? [WD[2], WD[3]] : [WD[1], WD[2]]).map(col);
      for (let i = 0; i < Math.round(W / 45) + 2; i++) {
        const x0 = Math.floor(R() * W), y0 = lo.Hy + 7 + Math.floor(R() * Math.max(6, H - lo.Hy - 10)), n = 2 + Math.floor(R() * 3);
        if (camp(x0 - 4, x0 + 6, y0)) continue;
        for (let k = 0; k < n; k++) {
          const h = 2 + Math.floor(R() * 3), x = x0 + k * 2 - n, bend = R() < 0.5 ? (k & 1 ? 1 : -1) : 0;
          for (let j = 0; j < h; j++) put(g, x + (j === h - 1 ? bend : 0), y0 - j, reed[j === h - 1 ? 1 : 0]);
        }
      }
      /* his footprints across the clearing, from the trees to where he came
         in: smaller and closer together far off */
      {
        const ax = Math.max(4, lo.startX - 66), ay = lo.Hy + 4, bx = lo.startX - 10, by = lo.Ly - 1;
        const n = Math.max(2, Math.floor(Math.hypot(bx - ax, by - ay) / 5));
        for (let k = 0; k <= n; k++) {
          const u = k / n, x = Math.round(ax + (bx - ax) * u) + (k & 1 ? 1 : -1), y = Math.round(ay + (by - ay) * u);
          put(g, x, y, snowC[0]);
          if (u > 0.35) put(g, x + 1, y, snowC[0]);
        }
      }
      /* 6 the ground the fire has bared: wet earth in a ring round the stones,
         its edge eaten into the snow through the Bayer matrix (the pen's
         dithered fringe; Pumpkinking4's ash circle) */
      const MX = K.melt[0], MY = K.melt[1];
      for (let j = -MY; j <= MY; j++) for (let i = -MX; i <= MX; i++) {
        const d = Math.sqrt((i / MX) * (i / MX) + (j / MY) * (j / MY));
        if (d > 1) continue;
        const x = lo.Fx + i, y = lo.Fy + j;
        if (d > 0.72 && bt(x, y) >= (1 - d) / 0.28) continue;
        put(g, x, y, d < 0.5 && hash(x, y, 33) < 0.2 ? grd[0] : grd[1]);
      }
    }

    /* ---------------------------------------------------- the light
       Three rings on the ground plane, outer to inner: a checker of the first
       light step, the first step, the second step (each base colour's own
       light from fx.lit: at its brightness, then one brighter), so the snow
       first warms at its own value and only brightens near the stones (the
       pen: a lit zone barely over the ground, a pink ellipse inside it).
       Each edge is dithered through the Bayer matrix across its band; the
       rings breathe a pixel on the flame's flicker channel, the outer edge
       0.11 s behind (the pond's pool, Ferrari's torch pool). */
    function pool(g, cx, cy, r, e, sq, map, t, seed, grow) {
      if (!map) return;
      const f0 = Math.round(V6.fx.flicker(t, seed)) + grow, f1 = Math.round(V6.fx.flicker(t - 0.11, seed)) + grow;
      const R1 = r[0] + f0, R2 = r[1] + f0, R3 = r[2] + f1;
      const RX = Math.ceil(R3 + e[2]), RY = Math.ceil(RX * sq);
      for (let j = -RY; j <= RY; j++) {
        const y = cy + j, jj = j / sq;
        for (let i = -RX; i <= RX; i++) {
          const d = Math.sqrt(i * i + jj * jj);
          if (d >= R3 + e[2]) continue;
          const x = cx + i, th = bt(x, y);
          let z = 0;                                         // rings crossed, each edge dithered
          if ((R3 + e[2] - d) / (2 * e[2]) > th) z++;
          if ((R2 + e[1] - d) / (2 * e[1]) > th) z++;
          if ((R1 + e[0] - d) / (2 * e[0]) > th) z++;
          if (!z || (z === 1 && ((x + y) & 1))) continue;      // the outer ring is a checker
          const to = map[peek(g, x, y)];
          if (to) put(g, x, y, z === 3 ? to[1] : to[0]);
        }
      }
    }

    /* ---------------------------------------------------- the fire */
    const flaring = (t, s) => V6.motion && t >= st.flareT && t - st.flareT < s;
    function fireShift(t) {
      if (flaring(t, K.flare)) return 1;
      const fl = V6.fx.flicker(t, 43);   // 0 while motion is off
      return fl > 0.5 ? 1 : fl < -0.55 ? -1 : 0;
    }
    function flameFrame(t) {
      if (!V6.motion) return K.still;
      if (t >= st.flareT && t - st.flareT < 0.17) return K.bloom;
      return Math.floor(t * 1000 / K.flame) % FLAME.length;
    }
    function drawFlame(g, x, y, t) {
      const P = FLAME_PTS[flameFrame(t)], sh = fireShift(t);
      const lean = V6.motion && V6.fx.wind(t).s > 0.5 ? 1 : 0;   // a gust leans the top a pixel (03 T14)
      for (let i = 0; i < P.length; i += 3) {
        const dy = P[i + 1];
        let tone = P[i + 2];
        if (tone === 4 && dy < -5 && sh <= 0) tone = 3;       // the palest core stays low, unless it flares (saint11: bright from the bottom)
        if (tone >= 2) tone = clamp(tone + sh, 2, 4);         // a flicker moves the inside a step; the rim keeps the shape
        put(g, x + P[i] + (lean && dy < -11 ? 1 : 0), y + dy, FT[tone]);
      }
    }
    /* the ash bed inside the stones, with coals glowing under the logs */
    function ashBed(g, t, c) {
      const ash = col(c.day ? SL[4] : PAL.plum[2]), speck = col(c.day ? SL[6] : PAL.plum[4]), cx = Lo.Fx, cy = Lo.Fy;
      for (let j = -2; j <= 2; j++) for (let i = -9; i <= 9; i++) {
        if ((i * i) / 81 + (j * j) / 6.25 > 1) continue;
        put(g, cx + i, cy + j, hash(cx + i, cy + j, 61) < 0.14 ? speck : ash);
      }
      const on = V6.motion ? Math.floor(t / 0.19) : 0;
      for (let i = -5; i <= 5; i += 2) {
        const v = hash(i, on, 62);
        put(g, cx + i, cy - (i & 2 ? 1 : 0), v < 0.3 ? FT[2] : v < 0.7 ? FT[1] : FT[0]);
      }
    }
    function drawStones(g, list, front, sky) {
      for (const [dx, dy, sh] of list) g.spr(art('stone' + sh + (front ? '-front' : '-back'), sky), Lo.Fx + dx, Lo.Fy + dy);
    }
    /* embers: one every 2 to 4 s off the flame's top, rising 14 px a second
       on a slow 1 px sway, cooling down the ramp and flicking out (saint11);
       one slot in three is a pop, three sparks thrown wider and higher.
       A pure function of t, so a still shows none. */
    function emberAt(t, q) {
      const k = Math.floor(t / K.ember[0]) - q;
      return { k, t0: k * K.ember[0] + hash(k, 91, 7) * K.ember[1], pop: hash(k, 92, 7) < 0.34 };
    }
    function embers(g, t) {
      if (!V6.motion) return;
      for (let q = 0; q < 2; q++) {
        const e = emberAt(t, q), a = t - e.t0;
        if (a < 0) continue;
        const n = e.pop ? 3 : 1;
        for (let i = 0; i < n; i++) {
          const life = 1.1 + hash(e.k, 93 + i, 7) * 0.5;
          if (a > life) continue;
          const u = a / life, x0 = Lo.Fx + Math.round((hash(e.k, 94 + i, 7) - 0.5) * 6);
          const rise = (e.pop ? 20 + i * 4 : 14) * a;
          const x = x0 + Math.round(1.4 * Math.sin(a * 3.2 + i * 2.1 + e.k) + (e.pop ? (i - 1) * 7 * a : 0));
          const y = Lo.Fy - 18 - Math.round(rise);
          if (u > 0.45 && hash(e.k * 5 + i, Math.floor(a * 12.5), 95) < 0.28) continue;
          put(g, x, y, u < 0.25 ? FT[4] : u < 0.5 ? FT[3] : u < 0.8 ? FT[2] : FT[1]);
        }
      }
    }
    function popCheck(t) {
      if (!V6.motion) return;
      const e = emberAt(t, 0);
      if (!e.pop || t < e.t0 || t - e.t0 > 0.3 || st.popK === e.k) return;
      st.popK = e.k;
      pop(Lo.Fx);
    }

    /* ---------------------------------------------------- him in the firelight
       The edges of him that face the fire take its light (the pen; leo.js's
       lantern rim, HLD's rim light, notes T5): each pixel of his sprite with
       nothing to its right, above his soles, flickering on the fire's channel. */
    const RIM = new WeakMap();
    function rimOf(s) {
      let r = RIM.get(s);
      if (r) return r;
      // below his neck only: the fire burns low, so his hands, arms and knees
      // catch it, not the top of his head
      const pts = [], b = s.buf, w = s.W;
      const neck = s.meta && s.meta.neck ? s.ay + s.meta.neck[1] + 2 : 0;
      for (let y = Math.max(0, neck); y < s.ay - 1; y++) for (let x = 0; x < w; x++) {
        if (!b[y * w + x]) continue;
        if (x + 1 < w && b[y * w + x + 1]) continue;
        pts.push(x, y);
      }
      r = new Int16Array(pts);
      RIM.set(s, r);
      return r;
    }
    function rim(g, t, c) {
      const d = L.drawn;
      if (!c.lit || !d || !d.spr || L.facing < 0) return;
      const pts = rimOf(d.spr), sh = fireShift(t);
      const cc = sh > 0 && c.night ? FT[2] : FT[1];
      for (let i = 0; i < pts.length; i += 2) put(g, d.x + pts[i], d.y + pts[i + 1], cc);
    }

    /* ---------------------------------------------------- the way in */
    function begin() {
      st.phase = 'setdown';
      L.x = Lo.startX; L.y = Lo.Ly; L.facing = 1;
      L.set('setdown', {
        onDone: () => {
          st.down = true;
          st.phase = 'walk';
          L.walkTo(Lo.seatX, {
            speed: K.walk,
            onArrive: () => {
              st.phase = 'sit';
              L.set('sitdown', { onDone: () => { st.phase = 'toss'; L.set('toss'); } });
            }
          });
        }
      });
    }
    function launch() {
      st.fly = { age: 0, x0: L.x + TOSS_AT[0] + 1, y0: L.y + TOSS_AT[1], x1: Lo.Fx, y1: Lo.Fy - 9 };
    }
    function land(t) {
      st.fly = null;
      burst(Lo.Fx, Lo.Fy - 10, K.sparks, 1);
      V6.sound.play('fire.log', { x: Lo.Fx });
      st.flareT = t;
      if (st.phase !== 'warm') { st.phase = 'warm'; if (!st.pushed) st.panelT = t + K.panel; }
    }
    function openPanel() {
      const S = V6.state || {};
      if (S.view !== 'topics' || S.topic !== 'shared') return;
      if (V6.ui.panel.isOpen() && V6.ui.panel.topic() === 'shared') return;
      V6.ui.panel.open({ topic: 'shared' });
    }
    /* motion off, a resize, a deep link to an entry: the end of the way in at once */
    function snapEnd() {
      st.down = true; st.held = false; st.fly = null; st.panelT = -1;
      L.x = Lo.seatX; L.y = Lo.Ly; L.facing = 1;
      L.lookAt(null);
      L.set('warm');
      st.phase = 'warm';
      openPanel();
    }
    function run(t, dt) {
      if (st.phase === 'idle') return;
      if (!V6.motion) {
        /* a still: the end of the way in, no log in the air, him warming */
        if (st.phase !== 'warm') { snapEnd(); return; }
        st.fly = null; st.held = false; sparksClear();
        if (st.breaking > 0) { st.breaking = 0; L.lookAt(null); }
        if (L.action !== 'warm') L.set('warm');
        return;
      }
      const push = V6.ui.pushing ? V6.ui.pushing() : null;
      if (st.phase === 'wait' && (push ? push.u >= K.go : !(V6.ui.transitioning && V6.ui.transitioning()))) { begin(); st.pushed = !!push; }
      if (st.pushed && (!push || push.landed)) { st.pushed = false; st.panelT = -1; openPanel(); }      // as the push lands, he still has his log in hand
      /* a frame skipped on a slow tick never strands the log in his hand, and
         the way in never takes more than 3 s whatever happens */
      if (st.held && L.action !== 'toss') { st.held = false; launch(); }
      if (st.phase !== 'wait' && st.phase !== 'warm') { st.wayT += dt; if (st.wayT > 3) { snapEnd(); return; } }
      if (st.fly) { st.fly.age += dt; if (st.fly.age * 1000 >= K.fly * 3) land(t); }
      if (st.panelT >= 0 && t >= st.panelT) { st.panelT = -1; openPanel(); }
      if (st.phase !== 'warm' || !V6.motion) return;
      /* breath in the cold (03 T15), from his mouth toward the fire */
      if (L.action === 'warm') {
        if (st.nextBreath < 0 || st.nextBreath > t + 5) st.nextBreath = t + 1 + Math.random() * 2;
        if (t >= st.nextBreath) {
          const h = L.head(), f = L.facing;
          V6.fx.breath(h.x + f * 7, h.y + 12, { dir: f, t, sky: V6.sky });
          st.nextBreath = t + K.breath[0] + Math.random() * (K.breath[1] - K.breath[0]);
        }
      }
      /* now and then he looks up from the fire, after the embers into the
         sky, or back at his lantern (the pond's breakers, every 9 to 15 s) */
      if (st.breaking > 0) {
        st.breaking -= dt;
        if (st.breaking <= 0) { L.lookAt(null); st.nextBreak = t + K.breaker[0] + Math.random() * (K.breaker[1] - K.breaker[0]); }
      } else {
        if (st.nextBreak < 0 || st.nextBreak > t + 20) st.nextBreak = t + K.breaker[0] + Math.random() * (K.breaker[1] - K.breaker[0]);
        if (t >= st.nextBreak && L.action === 'warm') {
          const r = Math.random();
          if (r < 0.34) { L.set('poke'); st.breaking = 1.2; }                 // he prods the fire
          else { if (r < 0.75) L.lookAt(Lo.Fx + 6, Lo.y0 + 8); else L.lookAt(Lo.lantern.x, Lo.lantern.y - 4); st.breaking = 1.6 + Math.random() * 0.8; }
        }
      }
    }

    /* ---------------------------------------------------- the frame */
    function frame(g, t, dt) {
      if (!Lo || Lo.W !== g.W || Lo.H !== g.H) layout(true);
      const sky = V6.sky, c = sk(sky);
      buildBg();
      dt = Math.min(0.1, dt || 0);
      run(t, dt);
      L.update(dt, t);
      sparksTick(V6.motion ? dt : 0);
      popCheck(t);
      stars.quiet = st.phase !== 'warm';

      g.buf.set(bg.buf);
      stars.update(dt, t).draw(g);
      snow.update(dt, t).draw(g, 1);
      /* the light on the snow, then what stands in it */
      if (c.lit) {
        const grow = flaring(t, K.flare * 0.7) ? 2 : 0;
        pool(g, Lo.Fx, Lo.Fy + 1, K.pool, K.edge, K.squash, c.map, t, 43, grow);
        if (st.down) pool(g, Lo.lantern.x, Lo.lantern.y, K.lamp, K.lampEdge, 0.4, c.map, t, 41, 0);
      }
      if (c.day) smoke.update(dt, t).draw(g);
      g.spr(logSprite(Lo.far.len, sky, 99, 99, 'left'), Lo.far.x, Lo.far.y);
      ashBed(g, t, c);
      drawStones(g, RING_BACK, false, sky);
      g.spr(art('pileBack'), Lo.Fx, Lo.Fy);
      drawFlame(g, Lo.Fx, Lo.Fy - 4, t);
      const hs = V6.hot && V6.hot.state ? V6.hot.state(FIRE) : null;
      if (hs && hs.lit) V6.hot.ring(g, art('pileFront'), Lo.Fx, Lo.Fy, t);
      g.spr(art('pileFront'), Lo.Fx, Lo.Fy);
      drawStones(g, RING_FRONT, true, sky);
      g.spr(art('wood'), Lo.wood.x, Lo.wood.y);
      g.spr(logSprite(Lo.bench.len, sky, 3, 15, 'right'), Lo.bench.x, Lo.bench.y);
      if (st.down) {
        const lf = V6.motion && V6.fx.flicker(t, 41) < -0.2 ? 'lanternB' : 'lanternA';
        g.spr(art(lf), Lo.lantern.x, Lo.lantern.y - 1);
      }
      L.draw(g);
      rim(g, t, c);
      if (st.held && L.drawn && L.drawn.spr && L.drawn.spr.meta && L.drawn.spr.meta.hand) {
        const hf = L.drawn.spr.meta.hand.f;
        g.spr(art('logLevel'), L.x + hf[0], L.y + hf[1] + 1);
      }
      if (st.fly) {
        const f = st.fly, i = Math.min(3, Math.floor(f.age * 1000 / K.fly) + 1), u = i / 3;
        const x = Math.round(f.x0 + (f.x1 - f.x0) * u), y = Math.round(f.y0 + (f.y1 - f.y0) * u - 14 * u * (1 - u));
        g.spr(art(i === 2 ? 'logTipped' : 'logLevel'), x, y);
      }
      sparksDraw(g);
      if (!c.day) embers(g, t);
      V6.fx.pool.update(dt, t).draw(g);
      snow.draw(g, 6);
      if (hs && hs.focus) { const b = fireBox(); V6.hot.brackets(g, b.x, b.y, b.w, b.h, t); }   // keyboard focus, on top
      /* the shared click particles (the easter egg's sparkles over him), in
         the frame's own pixels as he is: this scene has no camera */
      if (V6.hot && V6.hot.particles) { V6.hot.particles.update(dt); V6.hot.particles.draw(g); }
    }

    /* ---------------------------------------------------- the route */
    function show(view, params, info) {
      if (!Lo) layout(true);
      if (!(info && info.enter)) return;
      if (!st.bed) {
        st.bed = V6.sound.loop('amb.fire');
        try { if (st.bed && st.bed.set) st.bed.set({ x: Lo.Fx }); } catch (e) { /* the silent stand-in */ }   // the crackle from where the fire is (layout keeps it there)
      }
      st.down = false; st.held = false; st.fly = null; st.flareT = -99; st.panelT = -1;
      st.nextBreath = -1; st.nextBreak = -1; st.breaking = 0; st.wayT = 0;
      sparksClear();
      L.x = Lo.startX; L.y = Lo.Ly; L.facing = 1;
      L.lookAt(null);
      L.set('torch');
      st.phase = 'wait'; st.pushed = false;
      const entry = params && params.entry !== null && params.entry !== undefined;
      if (!V6.motion || entry) snapEnd();
      else if (!(V6.ui.pushing && V6.ui.pushing())) openPanel();                        // no push to wait for (a link): at once, he comes in behind it
    }
    function hide() {
      if (st.bed) { try { st.bed.stop(0.6); } catch (e) { /* a silent stand-in */ } st.bed = null; }
      st.phase = 'idle'; st.fly = null; st.held = false; st.panelT = -1; st.pushed = false;
      sparksClear();
      V6.fx.pool.clear();
      if (V6.hot && V6.hot.particles) V6.hot.particles.clear();
    }
    function key(ev) {
      if (ev.key === 'Escape') { V6.leave({ topic: null }); return true; }
      return false;
    }
    /* the clearing moved under him: he sits where his seat went, and a log in
       the air lands at once (its flight and the sparks were for the old place) */
    function reseat() {
      L.x = Lo.seatX; L.y = Lo.Ly;
      sparksClear();
      if (st.fly) land(V6.t);
    }
    function resize() {
      layout(true);
      if (st.phase === 'warm') reseat();
      else if (st.phase !== 'idle') snapEnd();
    }
    function cardList() { return V6.data.byTopic('shared').map(e => e.i); }
    V6.on('safe', () => {
      if (ctx.layer.hidden || !Lo) return;
      if (!layout(false)) return;
      if (st.phase === 'warm') reseat();
      else if (st.phase === 'wait') { L.x = Lo.startX; L.y = Lo.Ly; }
      else if (st.phase !== 'idle') snapEnd();
    });

    return Object.assign(inst, { focus: () => (Lo ? { x: Lo.Fx - 6, y: Lo.Fy - 12 } : null), show, hide, frame, key, resize, cardList, _st: st, _leo: L, _lo: () => Lo });
  }
})();
