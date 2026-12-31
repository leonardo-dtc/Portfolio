'use strict';
/* v6 · game-run.js: Pond Run, the runner. Owner: the Pond Run builder.
   Contract: v6/BUILD.md ("Rules for every part", "Shared look", "Games", "The
   character"); the frame around the game is games.js (its header is the API).

   Leonardo skates left to right across the frozen pond while the camera
   follows. Things lie on the ice, one new kind at a time: a puck, a stick
   lying flat, a snowbank, an open crack (a gap to clear), a low pine branch
   to duck under, then pucks shot at him, along the ice (jump) or at his head
   (duck), and from 250 m combinations of them. Space, Up, a click or the A button jumps, and
   holding it jumps higher; Down ducks, and in the air it drops him faster.
   The speed rises with the distance; the score is the distance in metres
   (20 art px to the metre: he is 34 px tall, about 1.7 m). A hit trips him:
   a short sleep, a small shake, he slides on the ice, then the frame's game
   over window with one plain sentence.

   REFERENCES, looked at live on 2026-11-21 (the numbers taken):
   - Maddy Thorson and Noel Berry, Celeste, Player.cs
     (github.com/NoelFB/Celeste/blob/master/Source/Player/Player.cs):
     Gravity 900, MaxFall 160, FastMaxFall 240, JumpSpeed -105, VarJumpTime
     0.2 s (the jump speed is held while the button is), HalfGravThreshold 40
     (half gravity near the apex while held), JumpGraceTime 0.1 s (coyote
     time); Jump(): Dust.Burst(4) and Scale (0.6, 1.4); landing: squash
     scaled by fall speed / 240, dust only from MaxFall / 2; hitbox 8 x 11,
     hurtbox 8 x 9 (2 px forgiven at the top), duck hitbox 8 x 6. Celeste is
     320 x 180 like this stage; distances are scaled by 1.25 and the times
     kept: g 1125, jump 131, max fall 200, fast fall 300, half gravity under
     50 px/s. Simulated at 60 Hz: a tap rises 6.6 px for 0.22 s in the air, a
     full hold 29.7 px (just under his height) for 0.63 s.
     "Celeste & Forgiveness" (maddymakesgames.com/articles/celeste_and_forgiveness):
     coyote time, jump buffering and the halved-gravity peak; the buffer here
     is 0.1 s, the length of the grace time.
   - Adam Saltsman, "Tuning Canabalt" (gamedeveloper.com/design/tuning-canabalt):
     starts at 100 px/s (this at 135, since round six); the view must give "more than half a
     second" to react at top speed and human reflexes for the unexpected are
     about 0.3 s, so the top speed leaves 0.55 s of ice in view on any stage (350 px/s,
     less on a phone held upright); the largest gap is about two thirds of a
     second of travel (the cracks stay under 0.46 s of it); hitboxes smaller than the art (the
     runner's is half its sprite's width; obstacles' 2 px tall); background
     scroll factors 0.15 / 0.4.
   - Jan Willem Nijman, "The Art of Screenshake" (INDIGO 2013), its 31 steps
     as listed by github.com/mingrui/ShotgunTom: camera lerp, the camera
     looking where the player goes, screen shake, "sleep for 20 ms at
     impact", permanence. Here: he sits further left as the speed rises (more
     ice ahead), a 2-frame sleep and a 2 px shake for 220 ms on the trip, and
     the skate marks stay on the ice.
   - Martin Jonasson and Petri Purho, Juicy Breakout ("Juice it or lose it",
     github.com/grapefrukt/juicy-breakout, Settings.as and Main.as): every
     effect a toggle, the shake along the hit's direction (velocity x 0.5),
     freezes of 0 to 320 ms. Here the shake is horizontal (the trip throws him
     forward) and all of it switches off with Motion off (api.calm).
   - Pedro Medeiros (saint11), pixel tutorials (saint11.art/img/pixel-tutorials/):
     Jump.gif (24 x 80 ms): no anticipation on a controlled character; up,
     invert, fall, then squash on contact, interruptible; "don't forget dust".
     Slide-Roll.gif (16 x 80 ms): a slide is one frame to prepare, a short
     loop, two frames to recover; dust trails show the movement. Hazards.gif
     (36 x 80 ms): a tell before the danger, rhythm and predictability, even
     static hazards can move a little so they read. GD_LevelProgression.gif
     (14 x 60 ms): teach one thing where it is easy, practise, then a dip
     before the next. Parallax.gif (64 x 80 ms): render x = (x - camera) x
     factor; far layers darker, less saturated, fewer details and fading to
     the sky; a foreground layer with a factor over 1. Vegetation.gif (16 x
     120 ms): silhouette first, light shows volume, detailed borders, clear
     inside, no orphan pixels.
   - Raymond Schlitter (Slynyrd), Pixelblog 23, Parallax Scrolling: each nearer
     layer at a speed that divides evenly into the next, so the factors here
     are 1/8, 1/4, 1/2, 1 (the trees, the shore, the ice) and 3/2 (the
     foreground), all from one whole-pixel camera; Pixelblog 11, Landscape
     Pixeling: far things take the haze colour and fewer colours.
   - Uppon Hill, Indie Tales parallax (uppon-hill.itch.io/indie-tales-parallax):
     a 320 x 180 winter scene in six layers, sky, mountain, forest, trees with
     their snow, ground, foreground; the same stack here.
   - Neighbourhood Snake and hatmix, the ice skating bear with coast frames
     (opengameart.org/content/ice-skating-bear-with-coast-frames): 32 x 32
     frames, push frames with a 1 px bob, coast frames where only the scarf
     flaps. Here his own glide (push, glide, push, glide) speeds up with the
     run to 0.6 of its time, and holds its glide frame with Motion off.

   - The pond's own notes (REFERENCES.md; saint11 Ice): ice is not water, so
     the shore's reflection is a still mirror at about half value, tinted to
     the ice, alternate rows a pixel apart; only lights move on it (glints on
     fx.bump's rest-heavy cycle); skate scratches as pale 1 px lines.

   THE THINGS ON THE ICE, all drawn here with ink outlines, lit from the upper
   left: a puck (8 x 3 inside its outline), a stick lying flat (29 x 3, black
   tape at the butt, white on the blade), snowbanks in three sizes (18 to 30
   wide, 9 to 14 tall), an open crack whose hairline cracks lead in from both
   sides and whose water carries a moving glint (the tells), and a spruce
   bough on a limb out of the picture, its shadow on the ice under it (it
   hangs over his line). Hitboxes are smaller than the art (Canabalt,
   Celeste), by a little: 8 px wide at his skates and 12 at his head, 31 tall
   standing, 24 in his tuck (its first frame still stands); a
   puck's is 3 px tall, a stick's 2. The bough's needles stop 3 px over the
   top of his tuck, so it clears by a pixel he can see. Measured over
   some 200 passes with random timing: every trip has his pixels on the
   thing's, and a pass that counts as clear seldom touches it, by 15 of them
   at most.

   DOWN, NEVER THROUGH. A puck or a stick he trips on shoots ahead, further
   than he slides (a stick he lands on late is left behind him); a snowbank
   throws him back to its foot, or, when he is already over it, he slides off
   its far side; in a crack his skates go under the water.

   HARD, AND FAIR (round six, 2026-12-27: "make the pond run more difficult").
   A kind is new at 0, 30, 70, 115, 165 and 215 m (pucks, sticks, snowbanks,
   cracks, the bough, shot pucks), each after 0.7 s of open ice, alone, in its
   easiest form, then practised (saint11). From 250 m more than half the
   groups are combinations (GROUPS): two pucks to clear in one held jump, a
   puck in the lee of a snowbank, two or three things a tap apart, a jump
   straight into a tuck, a tuck straight into a jump, two cracks with a floe
   between them, a low and a high shot one after the other. They are laid out
   in seconds of his speed there. Between groups: 0.34 s to come down, 0.28 s
   to react (0.03 s from 300 m on), 0.31 s to rise, and a slack that shrinks.
   A shot puck is heard 0.75 s before it comes into view, and an arrow at the
   edge shows its height. It is always where it must be to meet him at its
   own place, so a course does not depend on how he skates it.
   Measured on 2026-12-27 at 1440 x 900, 100 courses or more: a simulated
   regular player (45 ms off the moment, 0.27 s to read each thing, looks away
   once in 50) lasted 49 s and 422 m, and now 21 s and 263 m; a sharp one 117 s
   and 1225 m, now 24 s and 323 m; a new one's first 60 m are as they were.
   And there is always a way through: a search over the keys, one choice each
   83 ms, cleared 1200 m on 50 of 50 courses (25 at 1440 x 900, 25 at 390 x
   844).

   THE CHARACTER. V6.leo.pose(g, x, y, { outfit: 'base', action, frame,
   skates: true }) each frame, so he wears the visitor's look. Skating is
   'glide', its clock 1 to 1.7 times as fast as the speed rises. The jump uses
   'hop' frames 2 (stretch, 60 ms), 3 (rise), 4 (apex, |vy| under 60), 5
   (fall), 6 to 8 (contact, 3 x 80 ms, interrupted by a jump) with their own
   lift taken back out; 'duck' (its first frame once, then the loop from
   frame 1) and 'fall' (played once, its last frame held through the slide).
   When leo.js lacks one of these (or pose ignores skates: true) the frames
   fall back to 'glide' bent at the knees here, rows taken out or repeated,
   never scaled. Which are in use: V6.games.def('run').debug().feats.

   SPEED. At most a few hundred pixels move per frame: the sky is one cached
   copy, the layers are cached strips copied in runs, nothing is allocated in
   a loop over pixels, sprites are built once per sky. Measured with
   V6.redraw() in a loop: 0.13 ms a frame at 195 x 422, 0.14 at 320 x 200,
   0.25 at 427 x 240. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.games || !V6.games.define || !V6.Surface) return;
  const PAL = V6.PAL;
  const col = c => V6.col(c);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const NONE = Object.freeze({});

  /* ------------------------------------------------------------ numbers */
  const K = {
    m: 20,                           // art px to the metre
    v0: 135, vmax: 350, ramp: 2200,  // px/s; e-folding distance of the rise, px (110 m)
    ahead: 0.55,                     // s of ice he must see at top speed: a narrow stage tops out lower
    vTitle: 30, push: 0.6,           // the slow glide behind the title window; s to push off from it
    g: 1125, jump: 131, varT: 0.2, half: 50, fall: 200, fastFall: 300, fastG: 2,
    grace: 0.1, buffer: 0.1,
    dust: 100,                       // landing dust from this fall speed (MaxFall / 2)
    // px above the ice (his hair tops out at 33 or 34); half widths over a gap, at his skates and at his head
    hurt: { half: 3, feet: 4, head: 6, stand: 31, air: 26, duck: 24 },
    duckIn: 0.06, legs: 13,          // s of the tuck's first frame, still upright; px his legs reach ahead of him when he is down
    land: 0.34, lead: 0.31,          // s: down from the top of a full jump; up to it
    react: [0.28, 0.03],             // s to react between two groups, at the start and once it is hard
    hard: [20, 300],                 // m over which it goes from the one to the other
    warn: 0.75,                      // s the arrow shows before a shot puck comes into view
    intro: { puck: 0, stick: 30, bank: 70, crack: 115, branch: 165, shot: 215, mix: 250 },   // metres
    leoAt: [0.3, 0.2],               // his place across the area at the start and at top speed
    sleep: 33, shake: [2, 220],      // ms, px and ms
    slide: 0.45, camStop: 0.3,       // s: e-folding of his slide and of the camera's stop
    over: 1.1                        // s from the trip to the game over window
  };
  const NOTES = {
    puck: 'You tripped on a puck.',
    stick: 'Somebody left a stick on the ice.',
    bank: 'You skated straight into a snowbank.',
    crack: 'You caught a skate in a crack.',
    branch: 'You hit a low branch.',
    shot: 'You tripped on a puck somebody shot.',
    high: 'A flying puck hit you.'
  };
  const GLIDE_MS = [160, 200, 160, 200];       // leo.js glide, used when its table is not readable
  const HOP_UP = [0, 0, 3, 6, 7, 4, 0, 0, 0];   // leo.js hop lift per frame (read from the frames when possible)
  const BUMP = { n: 16, ms: 210, shape: [1, 2, 1] };        // ice glints (Ferrari's rest-heavy cycle via fx.bump)
  const WATER = { n: 10, ms: 120, shape: [1, 2, 1, 0, 1] }; // the open water's dashes

  /* ------------------------------------------------------------ helpers */
  const rgb = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255];
  function nearest(v, cands) {
    const a = rgb(v);
    let best = cands[0], bd = 1e9;
    for (const c of cands) {
      const b = rgb(c), d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }
  function mixPacked(a, b, t) {
    const A = rgb(a), B = rgb(b);
    return V6.pack(Math.round(A[0] + (B[0] - A[0]) * t), Math.round(A[1] + (B[1] - A[1]) * t), Math.round(A[2] + (B[2] - A[2]) * t));
  }
  /* runs of opaque pixels per row, for fast strip copies */
  function spansOf(s) {
    const out = [];
    for (let y = 0; y < s.H; y++) {
      const r = [];
      let x = 0;
      while (x < s.W) {
        while (x < s.W && !s.buf[y * s.W + x]) x++;
        if (x >= s.W) break;
        const a = x;
        while (x < s.W && s.buf[y * s.W + x]) x++;
        r.push(a, x);
      }
      out.push(Int16Array.from(r));
    }
    return out;
  }
  /* copy a tileable strip (period s.W) with its left edge scrolled by off */
  function drawStrip(g, st, y0, off) {
    const s = st.s, P = s.W, sb = s.buf, W = g.W, buf = g.buf;
    off = ((Math.floor(off) % P) + P) % P;
    for (let j = 0; j < s.H; j++) {
      const Y = y0 + j + g.oy;
      if (Y < g.cy0 || Y >= g.cy1) continue;
      const sp = st.spans[j];
      if (!sp.length) continue;
      const row = Y * W, srow = j * P;
      for (let base = -off + g.ox; base < g.cx1; base += P) {
        for (let k = 0; k < sp.length; k += 2) {
          let x0 = base + sp[k], x1 = base + sp[k + 1], a = sp[k];
          if (x1 <= g.cx0 || x0 >= g.cx1) continue;
          if (x0 < g.cx0) { a += g.cx0 - x0; x0 = g.cx0; }
          if (x1 > g.cx1) x1 = g.cx1;
          buf.set(sb.subarray(srow + a, srow + a + (x1 - x0)), row + x0);
        }
      }
    }
  }
  function hrow(g, x, y, w, c) { if (w > 0) g.r(x, y, w, 1, c); }

  /* ------------------------------------------------------- colours per sky */
  const KITS = {};
  function kit(k) {
    k = PAL.sky[k] ? k : (PAL.sky[V6.sky] ? V6.sky : 'night');
    if (KITS[k]) return KITS[k];
    const S = V6.skyPal(k), pk = a => (a || []).map(col);
    const C = {
      key: k, night: k === 'night', dusk: k === 'dusk', day: k === 'day',
      sky: pk(S.sky), ladder: pk((PAL.ladder && PAL.ladder[k]) || S.sky),
      ice: pk(S.ice), snow: pk(S.snow), tree: pk(S.tree), snowLight: pk(S.snowLight),
      slate: pk(PAL.slate), wood: pk(PAL.wood), flame: pk(PAL.flame), plum: pk(PAL.plum),
      ink: col(PAL.ink), deep: col(PAL.deep), white: col(PAL.white),
      tint: new Map(), spr: {}
    };
    // the lit snow: the palest snow step that is not the interaction colour
    C.snowHi = C.snow[C.snow.length - 1];
    // a reflection takes the ice's own colours, the sky's and the snow's (not the slate greys)
    C.tintCands = Array.from(new Set([].concat(C.ice, C.ladder, C.sky, C.snow)));
    // ice shavings: pale snow, and by day a shaded blue too so they show on the pale ice
    C.spray = C.day ? [C.snow[2], C.ice[0]] : [C.snowHi, C.snow[1]];
    // one step darker within each ramp (his shadow), like leo.js does
    C.darker = {};
    const walk = o => {
      if (Array.isArray(o)) { for (let i = o.length - 1; i > 0; i--) { const a = col(o[i]); if (C.darker[a] === undefined && typeof o[i] === 'string') C.darker[a] = col(o[i - 1]); } }
      else if (o && typeof o === 'object') for (const q in o) if (q !== 'leo') walk(o[q]);
    };
    walk(S); walk(PAL);
    return (KITS[k] = C);
  }
  /* the reflection's colour: half way to the ice, snapped to the palette */
  function tintOf(C, v) {
    let r = C.tint.get(v);
    if (r === undefined) { r = nearest(mixPacked(v, C.ice[1], 0.66), C.tintCands); C.tint.set(v, r); }
    return r;
  }

  /* ------------------------------------------------------------ the strips
     Tileable layers, built once per sky: far pines (1/8), mid pines (1/4),
     the shore's snow lip (1/2) and the foreground (3/2). Pines after the
     pond's own notes and saint11's Vegetation: tiers with needle fringes,
     the lit side up and left, snow on the upper left of each tier, the far
     ones in fewer colours and closer to the sky (Pixelblog 11). */
  function pine(s, cx, by, h, w, C3, snow, R) {
    const n = clamp(Math.round(h / 6), 2, 6), tip = by - h + 1;
    for (let i = 0; i < n; i++) {
      const t0 = tip + Math.round(i * (h - 2) * 0.86 / n), t1 = tip + Math.round((i + 1) * (h - 2) / n);
      const hb = Math.max(1, Math.round((w / 2) * (0.3 + 0.7 * (i + 1) / n))), ht = Math.max(0, Math.round(hb * 0.25));
      for (let y = t0; y <= t1; y++) {
        const u = t1 > t0 ? (y - t0) / (t1 - t0) : 1;
        const half = Math.round(ht + (hb - ht) * u);
        for (let x = cx - half; x <= cx + half; x++) {
          if (y === t1 && half > 1 && ((x + i) & 1)) continue;   // the needle fringe
          let c = C3[1];
          if (x <= cx - half + (half > 3 ? 1 : 0)) c = C3[2];
          else if (x >= cx + half - (u > 0.4 && half > 2 ? 1 : 0)) c = C3[0];
          s.p(x, y, c);
        }
        if (snow && u < 0.75 && half >= 1) {
          // snow on the upper left of the tier
          const sx = cx - half + (y === t0 ? 0 : 1), len = Math.max(1, Math.round(half * (y === t0 ? 1.2 : 0.7)));
          for (let x = sx; x < sx + len && x <= cx; x++) s.p(x, y, y === t0 ? snow[1] : snow[0]);
        }
      }
    }
    s.p(cx, by, C3[0]); s.p(cx, by - 1, C3[0]);   // trunk foot
  }
  function buildStrips(C) {
    if (C.strips) return C.strips;
    const R = V6.rng(4007);
    const T = C.tree, S = C.snow;
    // far pines: 1/8, low contrast, the haze's colours, no outline
    const far = new V6.Surface(512, 30);
    {
      const body = [T[2], T[3], T[3]], snow = C.day ? [S[0], S[1]] : [T[3], S[0]];
      let x = 2;
      while (x < 512 + 40) {
        const h = 9 + Math.floor(R() * 17), w = Math.max(5, Math.round(h * (0.42 + R() * 0.12)));
        const cx = x % 512;
        for (const dx of [0, -512, 512]) if (cx + dx > -w && cx + dx < 512 + w) pine(far, cx + dx, 29, h, w, body, snow, R);
        x += 3 + Math.floor(R() * 7);
      }
      far.r(0, 27, 512, 3, C.day ? S[0] : T[3]);
    }
    // mid pines: 1/4, darker, a lit edge, snow on the tiers
    const mid = new V6.Surface(640, 46);
    {
      const body = [T[0], T[1], T[2]], snow = [S[0], S[1]];
      let x = 4;
      while (x < 640 + 60) {
        const h = 20 + Math.floor(R() * 24), w = Math.max(9, Math.round(h * (0.44 + R() * 0.1)));
        const cx = x % 640;
        for (const dx of [0, -640, 640]) if (cx + dx > -w && cx + dx < 640 + w) pine(mid, cx + dx, 45, h, w, body, snow, R);
        x += 9 + Math.floor(R() * 22) + (R() < 0.18 ? 30 : 0);   // clusters and clearings
      }
      mid.r(0, 43, 640, 3, S[0]);
    }
    // the shore's snow lip: 1/2, a gently waving top lit from the upper left,
    // the shade where it meets the ice, reeds and a rock now and then
    const near = new V6.Surface(768, 16);
    {
      const H = 16, tops = new Int8Array(768);
      for (let x = 0; x < 768; x++) {
        const a = (x / 768) * Math.PI * 2;
        tops[x] = clamp(Math.round(4 + 1.6 * Math.sin(a * 7) + 1.1 * Math.sin(a * 19 + 1.3) + 0.8 * Math.sin(a * 41 + 0.4)), 2, 7);
      }
      for (let x = 0; x < 768; x++) {
        const t = tops[x], up = tops[(x + 1) % 768] - tops[(x + 767) % 768];
        for (let j = 0; j < t; j++) {
          const y = H - 1 - j;
          let c = S[1];
          if (j === t - 1) c = up >= 0 ? S[2] : S[1];        // the top edge: lit where it faces up-left
          else if (j === t - 2 && up > 0) c = S[2];
          if (j === 0) c = S[0];                             // the shade at the ice
          near.p(x, y, c);
        }
      }
      // reeds and rocks (ink outlined, they stand at the gameplay's distance)
      let x = 20;
      while (x < 740) {
        const t = tops[x];
        if (R() < 0.6) {
          const n = 2 + Math.floor(R() * 3);
          for (let i = 0; i < n; i++) {
            const rx = x + i * 2 - n, hh = 3 + Math.floor(R() * 6);
            for (let j = 0; j < hh; j++) near.p(rx + (j > hh - 3 && i === 0 ? -1 : 0), H - t - j, T[0]);
            if (i === 1 && R() < 0.6) { near.p(rx, H - t - hh, C.wood[1]); near.p(rx, H - t - hh - 1, C.wood[1]); }
          }
        } else {
          const rw = 4 + Math.floor(R() * 3);
          for (let j = 0; j < 3; j++) for (let i = 0; i < rw; i++) {
            if ((j === 0 && (i === 0 || i === rw - 1))) continue;
            near.p(x + i, H - t - 2 + j, j === 0 || i === 0 ? C.slate[4] : C.slate[3]);
          }
          for (let i = 1; i < rw - 1; i++) near.p(x + i, H - t - 3, C.ink);
          near.p(x, H - t - 2, C.ink); near.p(x + rw - 1, H - t - 2, C.ink);
        }
        x += 40 + Math.floor(R() * 70);
      }
    }
    // foreground: 3/2, the near bank's snow along the bottom edge, long low
    // swells lit on top, a reed tuft now and then (saint11: a foreground
    // layer over 1 adds depth); no outline, so it never reads as a thing on the ice
    const fore = new V6.Surface(640, 8);
    {
      for (let x = 0; x < 640; x++) {
        const a = (x / 640) * Math.PI * 2;
        const hh = clamp(Math.round(2.2 + 1.6 * Math.sin(a * 5 + 0.7) + 0.9 * Math.sin(a * 13 + 2.1)), 1, 5);
        const rise = 8 * Math.cos(a * 5 + 0.7) + 11.7 * Math.cos(a * 13 + 2.1);   // rising to the right: it faces the light
        for (let j = 0; j < hh; j++) fore.p(x, 7 - j, j === hh - 1 ? (rise > 0 ? S[2] : S[1]) : S[j === hh - 2 ? 1 : 0]);
      }
      let x = 50;
      while (x < 600) {
        const n = 2 + Math.floor(R() * 2);
        for (let i = 0; i < n; i++) for (let j = 0; j < 3 + i * 2; j++) fore.p(x + i * 2, 6 - j, T[0]);
        x += 140 + Math.floor(R() * 160);
      }
    }
    const mk = s => ({ s, spans: spansOf(s) });
    return (C.strips = { far: mk(far), mid: mk(mid), near: mk(near), fore: mk(fore) });
  }

  /* ---------------------------------------------------------- the obstacles
     All drawn here, ink outlined, lit from the upper left, built once (per
     sky where they take the sky's snow and ice). The anchor is the bottom
     left of the art; the outline's last row lies on the ice line. */
  function outlined(s) { return V6.outlined(s, PAL.ink); }
  function puckSprite(C) {
    if (C.spr.puck) return C.spr.puck;
    // a hockey puck on its side: the top face lit at the left, the rubber below
    const s = V6.sprite([
      'tTTTTTTt',
      'Lbbbbbbb',
      'bbbbbbbd'
    ], { t: C.slate[2], T: C.slate[3], L: C.slate[2], b: C.slate[1], d: C.slate[0] });
    return (C.spr.puck = outlined(s));
  }
  function stickSprite(C) {
    if (C.spr.stick) return C.spr.stick;
    // a stick lying flat: black tape on the butt, the shaft lit on top, the
    // blade with white tape curling up at the toe
    const s = V6.sprite([
      '...........................ww',
      'kkllllllllllllllllllllWWWWWWw',
      'kkddddddddddddddddddddwwwwwW.'
    ], { k: C.slate[1], l: C.wood[4], d: C.wood[2], W: C.slate[9], w: C.slate[7] });
    return (C.spr.stick = outlined(s));
  }
  function bankSprite(C, v) {
    const key = 'bank' + v;
    if (C.spr[key]) return C.spr[key];
    const dims = [[18, 9], [24, 12], [30, 14]][v];
    const w = dims[0], h = dims[1], S = C.snow;
    const s = new V6.Surface(w, h);
    const R = V6.rng(91 + v * 7);
    const lump = new Float32Array(w);
    for (let x = 0; x < w; x++) lump[x] = Math.sin(x * 0.9 + v) * 0.7 + Math.sin(x * 0.37 + 2) * 0.6;
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5 - w * 0.46) / (w * 0.54);
      const top = Math.max(1, Math.round(h * Math.sqrt(Math.max(0, 1 - u * u)) + lump[x]));
      for (let j = 0; j < Math.min(h, top); j++) {
        const y = h - 1 - j, d = top - j;              // d: rows from the top edge
        // light from the upper left: lit near the top on the left, shade low and right
        const lit = (1 - x / w) * 0.55 + (d <= 2 ? 0.45 : d <= 4 ? 0.25 : 0);
        s.p(x, y, lit > 0.5 ? S[2] : lit > 0.24 ? S[1] : S[0]);
      }
    }
    // a few lumps of the lit colour so it reads as packed snow, not a dome
    for (let i = 0; i < 3; i++) {
      const x = 2 + Math.floor(R() * (w * 0.5)), y = Math.floor(h * 0.35 + R() * h * 0.3);
      if (s.get(x, y) && s.get(x + 1, y)) { s.p(x, y, S[2]); s.p(x + 1, y, S[2]); }
    }
    // it was blown there, not set down: no ink where it meets the ice, and a little of it spilt to both sides
    const o = outlined(s), last = o.H - 1;
    for (let x = 0; x < o.W; x++) if (o.get(x, last)) o.p(x, last, x < o.W * 0.6 ? S[1] : S[0]);
    for (const [x, y] of [[0, last], [1, last], [0, last - 1], [o.W - 1, last], [o.W - 2, last]]) o.p(x, y, S[1]);
    return (C.spr[key] = o);
  }
  /* an open crack across the lane: water the colour of the sky, the far wall
     of the ice lit, hairline cracks leading in from both sides (the tell) */
  function crackSprite(C, w) {
    const key = 'crack' + w;
    if (C.spr[key]) return C.spr[key];
    const tell = 24, H = 13, mid = 6;                 // rows -6 .. +6 around the lane row
    const s = new V6.Surface(w + tell * 2, H);
    const R = V6.rng(1301 + w);
    const water = C.sky[0], wall = C.ice[2], ripple = C.sky[2];
    const half = new Float32Array(H);
    for (let j = 0; j < H; j++) { const u = (j - mid) / (mid + 0.5); half[j] = (w / 2) * Math.pow(Math.max(0, 1 - u * u), 0.6); }
    const cx = tell + w / 2;
    for (let j = 0; j < H; j++) {
      const hw = half[j] + (j % 3 === 1 ? 0.6 : 0) - (j % 4 === 2 ? 0.5 : 0);
      if (hw < 0.6) continue;
      const a = Math.round(cx - hw), b = Math.round(cx + hw);
      for (let x = a; x < b; x++) {
        const above = j > 0 && Math.round(cx - half[j - 1]) <= x && x < Math.round(cx + half[j - 1]) && half[j - 1] >= 0.6;
        s.p(x, j, !above || j <= 1 ? wall : water);
      }
    }
    // a ripple of the sky on the water, two rows under the far wall
    for (let x = Math.round(cx - half[mid] * 0.6); x < Math.round(cx + half[mid] * 0.2); x++) if (s.get(x, mid) === water && (x & 3) !== 3) s.p(x, mid, ripple);
    const o = V6.outlined(s, PAL.ink);
    // hairline cracks on the ice, leading in (drawn on the outlined copy, no outline of their own)
    const line = (x0, y0, dir) => {
      let x = x0, y = y0;
      for (let i = 0; i < tell - 2 - Math.floor(R() * 8); i++) {
        x += dir;
        if (R() < 0.35) y += R() < 0.5 ? -1 : 1;
        y = clamp(y, 2, H - 1);
        if (!o.get(x, y)) o.p(x, y, C.ice[0]);
        if (R() < 0.12 && !o.get(x, y + 1)) o.p(x, y + 1, C.ice[0]);
      }
    };
    line(Math.round(cx - half[mid]) + 1, mid + 1, -1);
    line(Math.round(cx - half[mid + 2]) + 1, mid + 3, -1);
    line(Math.round(cx + half[mid]) + 1, mid + 1, 1);
    o.gx = tell + 1;                                    // the gap's left edge inside the sprite
    o.gy = mid + 1;                                     // the lane row inside the sprite
    return (C.spr[key] = o);
  }
  /* a low spruce bough: three shelves of needles drooping from the stem,
     each with a cap of snow lit on its left, a sawtooth of needle tips and a
     dark underside (saint11 Vegetation: silhouette, light, then detail) */
  function branchSprite(C, v) {
    const key = 'branch' + v;
    if (C.spr[key]) return C.spr[key];
    const T = C.tree, S = C.snow;
    const w = v ? 40 : 34, h = 20;
    const s = new V6.Surface(w, h);
    const shelves = v ? [[0, 21, 2, 7], [9, 31, 6, 9], [18, 39, 10, 9]] : [[0, 17, 2, 7], [7, 26, 6, 8], [15, 33, 9, 10]];
    // the stem first, so the shelves sit over it
    for (let x = 0; x < w - 6; x++) { const y = Math.round(1 + x * 0.36); s.p(x, y, C.wood[1]); s.p(x, y + 1, C.wood[0]); }
    for (const [x0, x1, yt, dr] of shelves) {
      const mid = (x0 + x1) / 2, half = (x1 - x0) / 2;
      for (let x = x0; x <= x1; x++) {
        const u = (x - mid) / half;
        // the top is a soft line of snow, the bottom a fringe of needles in threes, longer toward the tip
        const top = yt + Math.round(2 * u * u);
        const fr = (x + yt) % 3, bot = Math.min(h - 1, yt + dr - Math.round(2.4 * u * u) - (fr === 0 ? 0 : fr === 1 ? 1 : 2));
        for (let y = top; y <= bot; y++) {
          // near the eye, so brighter and with more contrast than the shore's pines (saint11 Parallax)
          let c = T[2];
          // needles run down and to the right, away from the stem: a lit stroke, then a dark one
          const n = (x - y * 2 + 64) % 5;
          if (n === 0) c = u < 0.35 ? T[3] : T[2]; else if (n === 2 || n === 3) c = T[1];
          if (y >= bot - 1) c = T[0]; else if (y === bot - 2 && n) c = T[1];
          const cap = u < 0.1 ? 3 : u < 0.6 ? 2 : 1;          // the snow lies thicker on the lit side, with a ragged edge
          if (y - top < cap - ((x * 7 + yt) % 4 === 0 ? 1 : 0)) c = y === top ? (u < 0.3 ? S[2] : S[1]) : y === top + 1 ? (u < -0.2 ? S[2] : S[1]) : S[0];
          s.p(x, y, c);
        }
      }
    }
    let low = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (s.get(x, y)) low = y;
    const o = V6.outlined(s, PAL.ink);
    o.low = low + 2;        // rows from the top of the outlined sprite to the row under its lowest tip
    return (C.spr[key] = o);
  }

  /* ----------------------------------------------------------- the character */
  function feats() {
    const L = V6.leo, A = (L && L.actions) || NONE;
    const f = { hop: !!A.hop, duck: !!A.duck, fall: !!A.fall, skates: false, frame: !!(L && L.frame) };
    if (L && L.pose && A.hop) {
      try {
        const a = new V6.Surface(56, 60), b = new V6.Surface(56, 60);
        L.pose(a, 28, 54, { outfit: 'base', action: 'hop', frame: 4, facing: 1, skates: true, scarf: false });
        L.pose(b, 28, 54, { outfit: 'base', action: 'hop', frame: 4, facing: 1, scarf: false });
        for (let i = 0; i < a.buf.length; i++) if (a.buf[i] !== b.buf[i]) { f.skates = true; break; }
      } catch (e) { /* keep the fallback */ }
    }
    f.useHop = f.hop && f.skates;
    return f;
  }
  function frameOf(act, k) {
    const L = V6.leo;
    if (!L || !L.frame) return null;
    try { return L.frame('base', act, k, 1, { skates: true }); } catch (e) { return null; }
  }
  function upOf(act, k) {
    const s = frameOf(act, k);
    if (s && s.meta && typeof s.meta.up === 'number') return s.meta.up;
    return act === 'hop' ? (HOP_UP[k] || 0) : 0;
  }
  function msOf(act, fallback) {
    const a = V6.leo && V6.leo.actions && V6.leo.actions[act];
    return a && a.ms && a.ms.length ? a.ms : fallback;
  }
  /* a knee bend made from a frame without scaling it: n rows at the knees
     taken out (n < 0: the knee row repeated, a stretch), the body above
     moved lean px forward; the soles stay on the anchor's row. For the
     moments leo.js has no frame of its own yet (duck, fall, the take-off
     and landing on skates). */
  const BENT = new WeakMap();
  function bend(s, n, lean) {
    let m = BENT.get(s);
    if (!m) { m = {}; BENT.set(s, m); }
    const key = n + ',' + lean;
    if (m[key]) return m[key];
    const at = Math.max(1, s.ay - 14);                  // the row just under the coat's hem
    const W = s.W + Math.abs(lean), H = s.H - n;
    const o = new V6.Surface(W, H);
    const dx = lean > 0 ? lean : 0;
    for (let y = 0; y < H; y++) {
      const sy = y < at ? y : (n >= 0 ? y + n : (y < at - n ? at : y + n));
      if (sy < 0 || sy >= s.H) continue;
      const ox = y < at ? dx : 0;
      for (let x = 0; x < s.W; x++) { const v = s.buf[sy * s.W + x]; if (v) o.buf[y * W + x + ox] = v; }
    }
    o.ax = s.ax; o.ay = s.ay - n;
    return (m[key] = o);
  }
  /* draw one frame of him; (x, y) between the feet on the ground row */
  function leo(g, x, y, act, k, sq) {
    const L = V6.leo;
    if (!L || !L.pose) return;
    if (sq && (sq[0] || sq[1])) {
      const s = frameOf(act, k);
      if (s) { g.spr(bend(s, sq[0], sq[1]), x, y); return; }
    }
    const up = act === 'hop' ? upOf('hop', k) : 0;
    L.pose(g, x, y + up, { outfit: 'base', action: act, frame: k, facing: 1, shadow: false, skates: true });
  }
  /* the frames before loopFrom play once, the rest loop (a one-shot when
     loopFrom is the frame count: it then holds the last frame) */
  function seqFrame(ms, lf, t) {
    let u = t * 1000, k = 0;
    for (; k < lf && k < ms.length; k++) { if (u < ms[k]) return k; u -= ms[k]; }
    if (lf >= ms.length) return ms.length - 1;
    let tot = 0;
    for (let i = lf; i < ms.length; i++) tot += ms[i];
    u %= tot;
    for (let i = lf; i < ms.length; i++) { if (u < ms[i]) return i; u -= ms[i]; }
    return ms.length - 1;
  }
  /* where an action's loop starts: leo.js keeps it on the action itself
     (not in V6.leo.actions yet), read without depending on it */
  function loopFromOf(act) {
    const a = V6.leo && V6.leo._A && V6.leo._A[act];
    return a && a.loopFrom ? a.loopFrom : (act === 'duck' ? 1 : 0);
  }
  /* frame k of a looping table at time t (s), each frame's ms scaled */
  function cycle(ms, t, scale) {
    let tot = 0;
    for (const m of ms) tot += m * scale;
    let u = ((t * 1000) % tot + tot) % tot;
    for (let k = 0; k < ms.length; k++) { u -= ms[k] * scale; if (u < 0) return k; }
    return ms.length - 1;
  }

  /* ------------------------------------------------------------- the game */
  function create(api) {
    const R = {};                       // the run's state
    let lay = null;                     // the layout for the current area
    let rng = Math.random, F = feats();
    let ptrPress = false, ptrHeld = false;
    let titleCam = 0;
    const breathPool = V6.fx && V6.fx.makePool ? V6.fx.makePool(6) : null;

    /* the ambient systems (their t is the frame's t: still with Motion off) */
    let snow = null, stars = null;
    function systems() {
      if (!V6.fx || snow) return;
      snow = V6.fx.snow({ seed: 23, density: 1.1, area: (W, H) => ({ x: 0, y: 0, w: W, h: lay ? lay.lane + 6 : H }), horizon: () => (lay ? lay.iceTop : null) });
      stars = V6.fx.stars({ seed: 41, area: (W, H) => ({ x: 0, y: 0, w: W, h: lay ? Math.max(10, lay.iceTop - 14) : H / 2 }) });
    }

    /* particles: ice spray, snow, chips (world x, y below the ice line) */
    const PN = 72;
    const PX = new Float32Array(PN), PY = new Float32Array(PN), PVX = new Float32Array(PN), PVY = new Float32Array(PN);
    const PL = new Float32Array(PN), PA = new Float32Array(PN), PC = new Uint32Array(PN), PR = new Int8Array(PN);
    let pNext = 0;
    function spawn(x, y, vx, vy, life, c, rest) {
      if (api.calm) return;
      const i = pNext; pNext = (pNext + 1) % PN;
      PX[i] = x; PY[i] = y; PVX[i] = vx; PVY[i] = vy; PL[i] = life; PA[i] = 0; PC[i] = c; PR[i] = rest === undefined ? 2 : rest;
    }
    function spray(x, n, power, C) {
      for (let i = 0; i < n; i++) {
        const a = rng();
        spawn(x - 2 + a * 5, -1, -(15 + rng() * 45) * power + R.v * 0.6, -(40 + rng() * 60) * power, 0.28 + rng() * 0.2, C.spray[rng() < 0.5 ? 0 : 1], Math.floor(rng() * 3));
      }
    }

    /* skate marks: segments in world x on two rows (near and far blade) */
    const MN = 96;
    const MX0 = new Float64Array(MN), MX1 = new Float64Array(MN), MROW = new Int8Array(MN), MK = new Uint8Array(MN);
    let mNext = 0;
    const open = [-1, -1];
    function markOpen(row, x, kind) {
      const i = mNext; mNext = (mNext + 1) % MN;
      MX0[i] = x; MX1[i] = x; MROW[i] = row; MK[i] = kind;
      return i;
    }

    /* ---------------------------------------------------------- layout */
    function layout() {
      const a = api.area, W = api.W, H = api.H;
      if (lay && lay.ax === a.x && lay.ay === a.y && lay.aw === a.w && lay.ah === a.h && lay.W === W && lay.H === H) return lay;
      const bottom = a.y + a.h;
      const nearIce = clamp(Math.round(a.h * 0.12), 12, 26);
      const lane = bottom - nearIce;
      const iceTop = lane - 42;                 // the far shore: above his head and the branch, so both stand on ice
      lay = {
        ax: a.x, ay: a.y, aw: a.w, ah: a.h, W, H, bottom, lane, iceTop,
        horizon: iceTop - (lane - iceTop),
        refl: Math.min(16, lane - iceTop - 10),
        leoX: [Math.round(a.x + clamp(a.w * K.leoAt[0], 34, 110)), Math.round(a.x + clamp(a.w * K.leoAt[1], 30, 84))],
        moon: [a.x + a.w - clamp(Math.round(a.w * 0.16), 26, 70), a.y + clamp(Math.round(a.h * 0.12), 12, 30)],
        bg: null, bgKey: ''
      };
      lay.f = y => clamp((y - lay.horizon) / (lay.lane - lay.horizon), 0.25, 2);
      // ice streaks: per row, a few lines in a 512 px period, more and longer near the viewer
      const rows = H - iceTop, sx = [], sl = [], sc = [], start = new Int32Array(rows + 1);
      const r2 = V6.rng(2203);
      for (let j = 0; j < rows; j++) {
        start[j] = sx.length;
        const y = iceTop + j;
        if (j <= lay.refl + 1) continue;
        const f = lay.f(y), n = Math.round((0.6 + f * 1.3) * (r2() < 0.5 ? 1 : 2));
        for (let k = 0; k < n; k++) { sx.push(Math.floor(r2() * 512)); sl.push(2 + Math.floor(r2() * (4 + f * 7))); sc.push(r2() < 0.62 ? 2 : 0); }
      }
      start[rows] = sx.length;
      lay.streak = { x: Int16Array.from(sx), l: Int8Array.from(sl), c: Int8Array.from(sc), start };
      systems();
      if (snow) snow.resize(W, H);
      if (stars) { stars.set({ avoid: { x: lay.moon[0], y: lay.moon[1], r: 11 } }); stars.resize(W, H); }
      return lay;
    }
    function background(C) {
      const key = C.key + '|' + lay.W + '|' + lay.iceTop;
      if (lay.bg && lay.bgKey === key) return lay.bg;
      const s = new V6.Surface(lay.W, Math.max(1, lay.iceTop));
      if (V6.fx && V6.fx.skyBands) V6.fx.skyBands(s, C.ladder, 0, lay.iceTop);
      else s.clear(C.sky[0]);
      if (!C.day && V6.fx && V6.fx.moon) V6.fx.moon(s, lay.moon[0], lay.moon[1], { r: 5, phase: 'full', sky: C.key });
      lay.bg = s; lay.bgKey = key;
      return s;
    }

    /* ------------------------------------------------------- run state */
    function reset() {
      F = feats();
      rng = V6.rng((Date.now() ^ (Math.random() * 1e9)) >>> 0);
      layout();
      const lx = lay.leoX[0];
      R.camX = Math.floor(titleCam);
      R.x = R.camX + lx; R.x0 = R.x;
      R.v = K.vTitle; R.time = 0; R.alt = 0; R.vy = 0;
      R.ground = true; R.grace = K.grace; R.buffer = 0; R.varT = 0; R.fast = false; R.duck = false;
      R.airT = 0; R.takeT = 9; R.landT = 9; R.landHard = false; R.duckT = 0; R.skateT = 0;
      R.score = 0; R.shown = -1; R.crash = null; R.ended = false; R.breath = 1.2; R.slot = lx;
      R.obs = [];
      R.next = R.x + 330;            // the first thing on the ice: a couple of seconds in, alone
      R.intro = { puck: false, stick: false, bank: false, crack: false, branch: false, shot: false };
      R.practice = null; R.practiceN = 0; R.dipped = false; R.low = 0; R.inGap = false;
      open[0] = open[1] = -1;
      for (let i = 0; i < MN; i++) { MX0[i] = 0; MX1[i] = -1; }
      for (let i = 0; i < PN; i++) PL[i] = 0;
      if (breathPool) breathPool.clear();
      ptrPress = ptrHeld = false;
    }

    /* the top speed: K.vmax, less where the stage shows less than K.ahead seconds of ice in front of him */
    const vTop = () => Math.min(K.vmax, Math.max(200, (lay.ax + lay.aw - lay.leoX[1]) / K.ahead));
    const speedAt = x => { const top = vTop(); return top - (top - K.v0) * Math.exp(-Math.max(0, x - R.x0) / K.ramp); };

    /* -------------------------------------------------------- the ice ahead
       One group at a time. After each: the time to come down from a jump, the
       time to react (K.react, shrinking over K.hard metres), the time to rise
       to the next one, and a little slack that shrinks too. A new kind comes
       after a dip (more room), alone and in its easiest form, then is
       practised once (saint11). From K.intro.mix metres the groups are
       combinations, all spaced in seconds of his speed there, so they ask for
       the same hands however fast he goes. */
    function put(kind, x, v, easy, diff, o) {
      const ob = Object.assign({ kind, x: Math.round(x), w: 10, v: 0, vx: 0, ox: 0, seed: Math.floor(rng() * 1e6) }, o || {});
      if (kind === 'stick') { ob.w = 31; ob.v = rng() < 0.5 ? 1 : 0; }
      else if (kind === 'bank') { ob.v = easy ? 0 : (rng() < 0.45 + diff * 0.35 ? 2 : rng() < 0.5 ? 1 : 0); ob.w = [20, 26, 32][ob.v]; ob.h = [10, 13, 15][ob.v]; }
      else if (kind === 'crack') {
        const t = ob.t || (easy ? 0.14 + rng() * 0.04 : 0.2 + rng() * (0.1 + diff * 0.16));   // s of travel across it
        ob.gap = ob.w = clamp(Math.round(v * t / 2) * 2, 14, 150);
      } else if (kind === 'branch') { ob.v = rng() < 0.5 ? 1 : 0; ob.w = [32, 38][ob.v]; }
      else if (kind === 'shot') {
        /* a puck shot at him: it meets him at ob.x, coming at ob.go px/s (update() moves it) */
        if (ob.high === undefined) ob.high = !easy && rng() < 0.5;
        ob.go = v * (easy ? 0.3 : 0.4 + rng() * (0.1 + 0.2 * diff));
        ob.alt = ob.high ? Math.min(K.hurt.stand - 3, branchLow() - 2) : 0;   // a clear row over his tuck, in his face when he stands
      }
      R.obs.push(ob);
      return ob.x + ob.w;                                  // where it ends
    }
    const GROUPS = {
      /* two pucks close together: one longer jump */
      wide: (x, v, d) => { put('puck', x, v, 0, d); return put('puck', x + 10 + v * (0.08 + rng() * (0.05 + 0.07 * d)), v, 0, d); },
      /* a snowbank with a puck in its lee: hold the jump */
      lee: (x, v, d) => { const e = put('bank', x, v, 0, d); return put('puck', e + 5 + v * rng() * (0.04 + 0.05 * d), v, 0, d); },
      /* two or three little things a tap apart: hop, hop, hop */
      taps: (x, v, d) => { let e = x; const n = rng() < d * 0.7 ? 3 : 2; for (let i = 0; i < n; i++) e = put(rng() < 0.7 ? 'puck' : 'stick', i ? e + v * (0.44 - 0.08 * d) : e, v, 0, d); return e; },
      /* over a puck, then straight down under a bough */
      under: (x, v, d) => { const e = put('puck', x, v, 0, d); return put('branch', e + v * (0.4 - 0.08 * d) - 18, v, 0, d); },
      /* under a bough, then up over what lies behind it */
      out: (x, v, d) => { const e = put('branch', x, v, 0, d); return put(rng() < 0.6 ? 'puck' : 'stick', e + v * (0.36 - 0.1 * d), v, 0, d); },
      /* broken ice: two cracks with a floe between them */
      floe: (x, v, d) => { const e = put('crack', x, v, 0, d, { t: 0.15 + 0.04 * d }); return put('crack', e + v * (0.26 - 0.06 * d), v, 0, d, { t: 0.15 + 0.05 * d }); },
      /* two shots, one along the ice and one at his head, in either order */
      shots: (x, v, d) => { const h = rng() < 0.5; const e = put('shot', x, v, 0, d, { high: h }); return put('shot', e + v * (0.56 - 0.1 * d), v, 0, d, { high: !h }); }
    };
    const WEIGHT = { wide: 1.2, lee: 1.3, taps: 1.5, under: 1.3, out: 1.2, floe: 1.1, shots: 1.2 };
    function addGroup() {
      const x = R.next, m = (x - R.x0) / K.m, v = speedAt(x);
      const diff = clamp((m - K.hard[0]) / (K.hard[1] - K.hard[0]), 0, 1);
      const I = K.intro, kinds = ['puck'];
      for (const k of ['stick', 'bank', 'crack', 'branch', 'shot']) if (m >= I[k]) kinds.push(k);
      let kind = null, easy = false, end;
      for (const k of kinds) if (!R.intro[k]) { kind = k; break; }
      if (kind) {
        if (kind !== 'puck' && !R.dipped) { R.dipped = true; R.next += v * 0.7; return; }   // the dip before a new thing
        R.intro[kind] = true; R.dipped = false; easy = true;
        R.practice = kind; R.practiceN = 1;
        end = put(kind, x, v, true, diff);
      } else if (R.practice && R.practiceN > 0 && rng() < 0.7) {
        R.practiceN--;
        end = put(R.practice, x, v, false, diff);
      } else if (m >= I.mix && rng() < 0.55 + 0.35 * diff) {
        let tot = 0, u, pick = 'taps';
        for (const k in WEIGHT) tot += WEIGHT[k];
        u = rng() * tot;
        for (const k in WEIGHT) { u -= WEIGHT[k]; if (u < 0) { pick = k; break; } }
        end = GROUPS[pick](x, v, diff);
      } else {
        const wts = { puck: 1.6, stick: 1.6, bank: 2, crack: 2.2, branch: 1.8, shot: 2 };
        let tot = 0;
        for (const k of kinds) tot += wts[k];
        let u = rng() * tot;
        kind = kinds[kinds.length - 1];
        for (const k of kinds) { u -= wts[k]; if (u < 0) { kind = k; break; } }
        end = put(kind, x, v, false, diff);
      }
      const react = K.react[0] + (K.react[1] - K.react[0]) * diff;
      const slack = rng() * (0.5 - 0.38 * diff) + (easy ? 0.35 : 0);
      R.next = end + v * (K.land + react + K.lead + slack);
    }
    function gapAt(x) {
      for (const ob of R.obs) if (ob.kind === 'crack' && x - K.hurt.half >= ob.x && x + K.hurt.half <= ob.x + ob.gap) return ob;
      return null;
    }

    /* --------------------------------------------------------- one step */
    function jump(C) {
      R.vy = -K.jump; R.varT = K.varT; R.ground = false; R.grace = 0; R.buffer = 0;
      R.airT = 0; R.fast = false; R.duck = false; R.takeT = 0; R.landT = 9;
      closeMarks();
      spray(R.x, 4, 0.6, C);     // Celeste's Dust.Burst(4) on a jump
      V6.sound.play('run.jump');
    }
    function land(C, impact) {
      V6.sound.play('run.land', { gain: 0.55 + 0.45 * Math.min(1, impact / K.fastFall) });   // harder from higher
      R.ground = true; R.alt = 0; R.vy = 0; R.fast = false; R.varT = 0;
      R.landT = 0; R.landHard = impact >= K.dust * 1.5;
      if (impact >= K.dust) spray(R.x, Math.round(3 + 5 * Math.min(1, impact / K.fastFall)), 1, C);
      const i = markOpen(1, R.x - 3, 1); MX1[i] = R.x + 2;   // a short skid line where he lands
    }
    function closeMarks() { open[0] = open[1] = -1; }
    function hurt() {
      const h = R.duck && R.duckT >= K.duckIn ? K.hurt.duck : (R.ground ? K.hurt.stand : K.hurt.air);
      return { a0: R.alt, a1: R.alt + h };
    }
    function hits(ob, hb) {
      let x0, x1, a0 = 0, a1;
      if (ob.kind === 'puck') { x0 = ob.x + 1; x1 = ob.x + ob.w - 1; a1 = 3; }
      else if (ob.kind === 'stick') { x0 = ob.x + 2; x1 = ob.x + ob.w - 2; a1 = 2; }
      else if (ob.kind === 'bank') { x0 = ob.x + 3; x1 = ob.x + ob.w - 3; a1 = ob.h - 3; }
      else if (ob.kind === 'shot') { x0 = ob.x + ob.ox + 1; x1 = x0 + 8; a0 = ob.alt; a1 = ob.alt + 3; }
      else if (ob.kind === 'branch') { x0 = ob.x + (ob.v ? 21 : 18); x1 = ob.x + ob.w - 1; a0 = branchLow(); a1 = 999; }   // its lowest shelf; the others hang over his head
      else return false;
      const half = ob.kind === 'branch' || ob.high ? K.hurt.head : K.hurt.feet;
      return R.x - half < x1 && x0 < R.x + half && hb.a0 < a1 && a0 < hb.a1;
    }
    /* the height (px above the ice) of the branch's lowest needles: above
       his ducked head, below his standing one */
    function branchLow() {
      if (R.low) return R.low;
      let top = 22;
      if (F.duck) {
        const n = (V6.leo.actions.duck || NONE).frames || 1;
        for (let k = 0; k < n; k++) { const s = frameOf('duck', k); if (s) top = k ? Math.max(top, s.ay) : s.ay; }
      } else {
        const s = frameOf('glide', 1);
        if (s) top = s.ay - 11;
      }
      // the needles' lowest row: a clear row over his tuck, under his standing head
      return (R.low = clamp(top + 3, 24, K.hurt.stand - 1));
    }
    function update(dt) {
      const C = kit();
      layout();
      R.time += dt;
      const I = api.input;
      const press = I.pressed('a') || I.pressed('up') || ptrPress;
      const held = I.held('a') || I.held('up') || ptrHeld;
      const downHeld = I.held('down'), downPress = I.pressed('down');
      ptrPress = false;
      particles(dt);
      if (breathPool) breathPool.update(dt, R.time);
      if (R.crash) { crashStep(dt, C); return; }

      /* speed: up with the distance; a push off the slow title glide */
      let v = speedAt(R.x);
      if (R.time < K.push) v = K.vTitle + (v - K.vTitle) * V6.ease.outQuad(R.time / K.push);
      R.v = v;
      R.x += v * dt;
      /* the camera keeps him at his place, which slides left as he speeds up */
      const u = clamp((v - K.v0) / (vTop() - K.v0), 0, 1);
      R.slot = V6.approach(R.slot, lay.leoX[0] + (lay.leoX[1] - lay.leoX[0]) * u, 2, dt);
      R.camX = R.x - R.slot;

      /* jump: buffer, coyote time, variable height (Celeste) */
      R.buffer = press ? K.buffer : Math.max(0, R.buffer - dt);
      if (R.ground) {
        if (gapAt(R.x)) { R.ground = false; R.vy = 0; R.varT = 0; R.grace = K.grace; R.airT = 0; closeMarks(); }
        else R.grace = K.grace;
      } else R.grace = Math.max(0, R.grace - dt);
      if (R.buffer > 0 && (R.ground || R.grace > 0)) jump(C);
      if (!R.ground && downPress) { R.fast = true; R.varT = 0; }
      const wasDuck = R.duck;
      R.duck = R.ground && downHeld;
      if (R.duck && !wasDuck) V6.sound.play('run.duck');
      R.duckT = R.duck ? (wasDuck ? R.duckT + dt : 0) : 0;
      if (!R.ground) {
        if (R.varT > 0) {
          if (held && !R.fast) R.vy = Math.min(R.vy, -K.jump);
          else R.varT = 0;
          R.varT -= dt;
        }
        const gm = R.fast ? K.fastG : (Math.abs(R.vy) < K.half && held ? 0.5 : 1);
        const max = R.fast ? K.fastFall : K.fall;
        R.vy = Math.min(max, R.vy + K.g * gm * dt);
        R.alt -= R.vy * dt;
        R.airT += dt; R.takeT += dt;
        const gap = gapAt(R.x);
        if (R.alt <= 0 && R.vy >= 0) {
          if (!gap) {
            // out of the open water sideways while below the ice: the far wall
            if (R.inGap && R.alt < -2.5) return trip('crack', C, null);
            land(C, R.vy);
            if (R.buffer > 0) jump(C);              // a buffered press jumps on the landing step itself
          } else if (R.alt < -6) return trip('crack', C, gap);
        }
        R.inGap = !!gap && R.alt < 0;
      } else { R.alt = 0; R.inGap = false; R.landT += dt; }

      /* the shot pucks: each is where it must be to meet him at its place, so the course is the same however he skates */
      for (const ob of R.obs) if (ob.kind === 'shot') {
        ob.ox = Math.round(ob.go * (ob.x - R.x) / Math.max(60, v));
        if (!ob.heard && shotIn(ob) < K.warn) { ob.heard = true; V6.sound.play('butterfly.shot', { gain: 0.6 }); }
        if (!ob.high && !api.calm && ob.x + ob.ox - R.camX < lay.W && ob.x + ob.ox > R.camX && rng() < 0.4) spawn(ob.x + ob.ox + 9, -1, 10 + rng() * 40, -(10 + rng() * 40), 0.2 + rng() * 0.15, C.spray[rng() < 0.5 ? 0 : 1], 1);
      }
      /* things on the ice */
      const hb = hurt();
      for (const ob of R.obs) if (hits(ob, hb)) return trip(ob.high ? 'high' : ob.kind, C, ob);
      // a bough he got under lets a little snow go behind him
      for (const ob of R.obs) if (ob.kind === 'branch' && !ob.brushed && R.x > ob.x + ob.w * 0.6) {
        ob.brushed = true;
        for (let i = 0; i < 5; i++) spawn(ob.x + ob.w * (0.25 + rng() * 0.5), -branchLow() - rng() * 5, (rng() - 0.5) * 12, 10 + rng() * 20, 1.2, C.spray[rng() < 0.5 ? 0 : 1], Math.floor(rng() * 3));
      }
      while (R.next < R.camX + lay.W + 48) addGroup();
      for (let i = R.obs.length - 1; i >= 0; i--) if (R.obs[i].x + Math.min(0, R.obs[i].ox) + R.obs[i].w + 60 < R.camX) R.obs.splice(i, 1);

      /* skate marks: the blade on the ice draws its stroke (near foot on the
         push and glide of frames 0 and 1, far foot on 2 and 3). The glide's
         clock runs faster as he speeds up, down to 0.6 of its frame times. */
      R.skateT += dt / clamp(K.v0 / Math.max(1, R.v), 0.6, 1);
      if (R.ground) {
        const k = skateFrame();
        const foot = R.duck ? 0 : (k < 2 ? 0 : 1);
        if (open[foot] < 0) open[foot] = markOpen(foot, R.x - 2, 0);
        MX1[open[foot]] = R.x + 1;
        open[1 - foot] = -1;
      }
      /* his breath in the cold, every 1.4 to 2.1 s */
      if ((R.breath -= dt) <= 0) {
        R.breath = 1.4 + rng() * 0.7;
        if (breathPool && V6.fx.breath && !R.duck) V6.fx.breath(R.x + 6, lay.lane - 23 + Math.round(R.alt > 0 ? -R.alt : 0), { dir: 1, pool: breathPool, t: R.time });
      }
      const score = Math.floor((R.x - R.x0) / K.m);
      if (score !== R.score || R.shown < 0) { R.score = score; R.shown = score; api.score(score); }
    }
    /** s until a shot puck comes into view (under 0: it is in view, or past) */
    function shotIn(ob) { return (ob.x + ob.ox - R.camX - lay.W) / Math.max(60, R.v + ob.go); }
    function skateFrame() {
      return api.calm ? 1 : cycle(msOf('glide', GLIDE_MS), R.skateT, 1);
    }

    /* ------------------------------------------------------------ the trip */
    function trip(kind, C, ob) {
      R.crash = { kind, t: 0, v: R.v * 0.9, cv: R.v, stop: K.camStop, ob, spray: 0, gap: kind === 'crack' ? (ob || gapAt(R.x) || null) : null };
      const c = R.crash, slide = c.v * K.slide;            // how far he will slide
      if (kind === 'bank' && ob) {
        if (R.x < ob.x + ob.w * 0.4) {
          // a snowbank stops him dead and throws him back to its foot; the camera halts soon after
          c.v = 0; c.stop = 0.08; c.from = R.x; c.to = Math.min(R.x, ob.x - K.legs);
        } else c.over = ob;                                 // already over it: he slides off the far side
      }
      closeMarks();
      V6.sound.play('run.hit');
      api.hitstop(K.sleep);
      api.shake(K.shake[0], K.shake[1]);
      R.vy = Math.max(0, R.vy);
      // what he tripped on shoots ahead of his legs, for good: vx is the push that carries it past where
      // he stops (its own e-folding is 0.35 s); a stick he comes down on late squirts back instead
      if (kind === 'puck' || kind === 'stick') for (const o of R.obs) {
        if (o.kind !== kind || o.x + o.w < R.x - K.hurt.feet || o.x > R.x + slide + 50) continue;
        if (kind === 'stick' && R.x > o.x + 12) { o.vx = -40; if (api.calm) o.ox = Math.round(R.x - K.legs - o.w - o.x); continue; }
        o.vx = Math.max(R.v * 1.15, (R.x + slide + K.legs + 4 + Math.max(0, o.x - ob.x) - o.x) / 0.35);
        if (api.calm) o.ox = Math.max(0, Math.round(R.x + K.legs + 2 + Math.max(0, o.x - ob.x) - o.x));
      }
      if (kind === 'shot') { ob.vx = Math.max(R.v * 1.2, (R.x + slide + K.legs + 6 - ob.x - ob.ox) / 0.35); if (api.calm) ob.ox += K.legs + 12; }   // it goes on ahead of his skates
      if (kind === 'high') { ob.vx = R.v * 0.5; ob.vy = -40; if (api.calm) { ob.alt = 0; ob.ox += 20; } }                                // it drops off him to the ice
      if (ob && kind === 'bank') for (let i = 0; i < 12; i++) spawn(ob.x + 4 + rng() * (ob.w - 8), -ob.h + 2 + rng() * 4, (rng() - 0.3) * 60 + R.v * 0.3, -(30 + rng() * 70), 0.4 + rng() * 0.3, C.spray[rng() < 0.5 ? 0 : 1], Math.floor(rng() * 4));
      if (ob && kind === 'branch') for (let i = 0; i < 9; i++) spawn(ob.x + 6 + rng() * (ob.w - 12), -branchLow() - rng() * 8, (rng() - 0.5) * 20, rng() * 20, 0.7 + rng() * 0.4, C.spray[rng() < 0.5 ? 0 : 1], Math.floor(rng() * 4));
      if (kind === 'crack') for (let i = 0; i < 6; i++) spawn(R.x + rng() * 6, -1, (rng() - 0.2) * 50, -(30 + rng() * 40), 0.3 + rng() * 0.2, C.ice[2], 1);
      api.say(NOTES[kind] || 'You tripped.');
    }
    function crashStep(dt, C) {
      const c = R.crash;
      c.t += dt;
      if (api.calm) {
        // Motion off: no slide; he is down where he tripped, the window follows
        if (c.gap) R.x = Math.max(R.x, c.gap.x + c.gap.gap + 12);
        if (c.over) R.x = Math.max(R.x, c.over.x + c.over.w + 12);
        if (c.to !== undefined) R.x = c.to;
        R.alt = 0;
        if (c.t >= 0.5) end();
        return;
      }
      for (const ob of R.obs) if (ob.kind === 'shot' && ob !== c.ob) ob.ox -= ob.go * dt;     // the others go on their way
      if (c.ob && c.ob.vy !== undefined && c.ob.alt > 0) { c.ob.vy += K.g * dt; c.ob.alt = Math.max(0, c.ob.alt - c.ob.vy * dt); }
      for (const ob of R.obs) if (ob.vx) { ob.ox += ob.vx * dt; ob.vx *= Math.exp(-dt / 0.35); if (Math.abs(ob.vx) < 4) ob.vx = 0; }
      c.v *= Math.exp(-dt / K.slide);
      c.cv *= Math.exp(-dt / c.stop);
      R.x += c.v * dt;
      if (c.to !== undefined) R.x = c.from + (c.to - c.from) * V6.ease.outQuad(clamp(c.t / 0.16, 0, 1));
      R.camX += c.cv * dt;
      // over a snowbank he rides its top down to the ice
      let floor = 0;
      if (c.over) {
        const o = c.over, u = (R.x - (o.x + o.w * 0.46)) / (o.w * 0.54);
        if (Math.abs(u) < 1) floor = (o.h - 2) * Math.sqrt(1 - u * u);
        else if (u >= 1) c.over = null;
      }
      if (c.gap) {
        // across the crack he scrambles: low in the water until the far edge
        if (R.x < c.gap.x + c.gap.gap + 3) R.alt = Math.max(-4, R.alt - 60 * dt);
        else { R.alt = 0; c.gap = null; }
      } else if (R.alt > floor || floor) {
        R.vy += K.g * dt;
        R.alt = Math.max(floor, R.alt - R.vy * dt);
        if (R.alt <= floor) R.vy = 0;
      } else R.alt = Math.min(0, R.alt + 40 * dt);
      if (R.alt === 0 && c.v > 20) {
        // the slide: ice dust behind him and a scrape on the ice
        if ((c.spray -= dt) <= 0) { c.spray = 0.05; spawn(R.x - 4 + rng() * 4, -1, -(10 + rng() * 30) + c.v * 0.5, -(20 + rng() * 40), 0.3, C.spray[rng() < 0.5 ? 0 : 1], 1); }
        if (open[0] < 0) open[0] = markOpen(2, R.x - 6, 2);
        MX1[open[0]] = R.x + 4;
      }
      if (c.t >= K.over && c.v < 25) end();
      else if (c.t >= K.over + 1) end();
      if (c.v < 1) c.v = 0;
    }
    function end() {
      if (R.ended) return;
      R.ended = true;
      api.over({ score: R.score, note: NOTES[R.crash.kind] || 'You tripped.' });
    }
    function particles(dt) {
      for (let i = 0; i < PN; i++) {
        if (PL[i] <= 0) continue;
        PA[i] += dt;
        if (PA[i] >= PL[i]) { PL[i] = 0; continue; }
        PVY[i] += 420 * dt;
        PX[i] += PVX[i] * dt; PY[i] += PVY[i] * dt;
        if (PY[i] >= PR[i] && PVY[i] > 0) PL[i] = 0;      // it lands on the ice
      }
    }

    /* ------------------------------------------------------------ drawing */
    function draw(g, t, mode) {
      const C = kit();
      layout();
      const W = g.W, H = g.H, calm = api.calm;
      const strips = buildStrips(C);
      if (snow) snow.update(0, t);
      if (stars) stars.update(0, t);
      let camX, leoSX, act = 'glide', k = 1, alt = 0, sq = null;
      if (mode === 'title') {
        titleCam = t * K.vTitle;
        camX = titleCam;
        leoSX = lay.leoX[0];
        k = calm ? 1 : cycle(msOf('glide', GLIDE_MS), t, 1);
      } else {
        camX = R.camX;
        leoSX = Math.round(R.x - R.camX);
        const pose = leoPose();
        act = pose[0]; k = pose[1]; alt = pose[2]; sq = pose[3];
      }
      const sx = api.sx | 0;
      const camI = Math.floor(camX) - sx;
      const lane = lay.lane, iceTop = lay.iceTop;

      /* the sky (cached), stars, and the moon inside it */
      const bg = background(C);
      g.buf.set(bg.buf.subarray(0, Math.min(bg.buf.length, W * Math.min(iceTop, H))), 0);
      if (stars && !C.day) stars.draw(g);

      /* the far shore: pines at 1/8 and 1/4, the snow lip at 1/2 (Slynyrd's even steps) */
      drawStrip(g, strips.far, iceTop - 4 - strips.far.s.H + 1, Math.floor(camI / 8));
      if (snow && !calm) snowLayer(g, 1, camI, W, 8);
      drawStrip(g, strips.mid, iceTop - 2 - strips.mid.s.H + 1, Math.floor(camI / 4));
      drawStrip(g, strips.near, iceTop - strips.near.s.H, Math.floor(camI / 2));

      /* the ice: a dark line where the snow meets it, the base, the shore's reflection */
      const iceRows = H - iceTop;
      if (iceRows > 0) {
        g.r(0, iceTop, W, 1, C.ice[0]);
        g.r(0, iceTop + 1, W, Math.max(0, lane + 4 - iceTop - 1), C.ice[1]);
        if (V6.fx && V6.fx.skyBands) V6.fx.skyBands(g, [C.ice[1], C.ice[0]], lane + 4, H, { seam: 6 });
        else g.r(0, lane + 4, W, H - lane - 4, C.ice[0]);
        reflect(g, C, iceTop, lay.refl);
        streaks(g, C, camI);
        glints(g, C, camI, t);
      }
      if (mode !== 'title') posts(g, C, camI, camX);

      /* cracks lie in the ice; marks on it */
      for (const ob of R.obs || []) if (ob.kind === 'crack') {
        const s = crackSprite(C, ob.gap), x = ob.x - camI - s.gx;
        if (x > W || x + s.W < 0) continue;
        g.blit(s, x, lane - s.gy);
        if (!calm) water(g, C, ob, x + s.gx, lane, t);
      }
      marks(g, C, camI);
      if (snow && !calm) snowLayer(g, 2, camI, W, 2);

      /* things on the lane, his shadow, him, the branches above */
      for (const ob of R.obs || []) {
        if (ob.kind === 'crack' || ob.kind === 'branch') continue;
        const x = Math.round(ob.x + ob.ox) - camI;
        if (x > W + 4 || x < -40) continue;
        if (ob.kind === 'puck') g.blit(puckSprite(C), x, lane - 4);
        else if (ob.kind === 'shot' && !ob.high) g.blit(puckSprite(C), x, lane - 4);
        else if (ob.kind === 'stick') { const s = stickSprite(C); g.blit(s, x, lane - s.H + 1, { flip: !!ob.v }); }
        else if (ob.kind === 'bank') { const s = bankSprite(C, ob.v); g.blit(s, x, lane - s.H + 1); }
      }
      const lx = mode === 'title' ? leoSX : leoSX + sx;
      if (alt >= 0) { shadow(g, C, lx, lane, alt); leo(g, lx, lane - Math.round(alt), act, k, sq); }
      else {                                                // in a crack: under the water from the lane down
        g.push(0, 0, [0, 0, W, lane + 1]);
        leo(g, lx, lane - Math.round(alt), act, k, sq);
        g.pop();
        const o = (R.crash && R.crash.gap) || gapAt(R.x);   // a ring of the water round his shins, inside the crack
        if (o) { const a = Math.max(lx - 7, o.x - camI + 2), b = Math.min(lx + 7, o.x + o.gap - camI - 2); hrow(g, a, lane + 1, b - a, C.sky[2]); }
      }
      for (const ob of R.obs || []) if (ob.kind === 'branch') branch(g, C, ob, ob.x - camI, lane, t);
      for (const ob of R.obs || []) if (ob.kind === 'shot') shot(g, C, ob, Math.round(ob.x + ob.ox) - camI, lane, t);

      /* spray and breath live in the world */
      if (!calm) {
        for (let i = 0; i < PN; i++) {
          if (PL[i] <= 0) continue;
          const x = Math.round(PX[i]) - camI, y = lane + Math.round(PY[i]);
          if (x >= 0 && x < W && y >= 0 && y < H) g.buf[y * W + x] = PC[i];
        }
        if (breathPool) { g.push(-camI, 0); breathPool.draw(g); g.pop(); }
      }

      /* the foreground at 3/2, the near snow last */
      drawStrip(g, strips.fore, Math.min(H, lay.bottom + 2) - strips.fore.s.H, Math.floor(camI * 3 / 2));
      if (snow && !calm) snowLayer(g, 4, camI, W, 1);
    }
    /* which frame of him, where: [action, frame, altitude, squash] */
    function leoPose() {
      const L = V6.leo, A = (L && L.actions) || NONE;
      const alt = R.alt;
      if (R.crash) {
        const c = R.crash;
        if (F.fall) {
          const ms = msOf('fall', [80, 80, 100, 400]);
          return ['fall', api.calm ? ms.length - 1 : seqFrame(ms, ms.length, c.t), alt, null];
        }
        // no fall yet in leo.js: a glide frame bent deep and pitched forward
        return ['glide', 0, alt, F.frame ? (c.t < 0.08 && !api.calm ? [6, 2] : [11, 4]) : null];
      }
      if (!R.ground) {
        if (F.useHop) {
          let kk = 5;
          if (R.takeT < 0.06 && !api.calm) kk = 2;
          else if (R.vy < -60) kk = 3;
          else if (R.vy <= 60) kk = 4;
          return ['hop', kk, alt, null];
        }
        return ['glide', 0, alt, F.frame && R.takeT < 0.06 && !api.calm ? [-2, 0] : null];
      }
      if (R.duck) {
        if (F.duck) {
          const d = A.duck || NONE, ms = msOf('duck', [60, 240, 240]), lf = loopFromOf('duck');
          const kk = api.calm ? Math.min(lf, ms.length - 1) : (d.loop ? seqFrame(ms, lf, R.duckT) : seqFrame(ms, ms.length, R.duckT));
          return ['duck', kk, 0, null];
        }
        return ['glide', 1, 0, F.frame ? [11, 2] : null];
      }
      if (R.landT < 0.24 && !api.calm) {
        if (F.useHop) {
          const kk = R.landT < 0.08 ? (R.landHard ? 6 : 7) : R.landT < 0.16 ? 7 : 8;
          return ['hop', kk, 0, null];
        }
        if (F.frame && R.landT < 0.16) return ['glide', 1, 0, R.landT < 0.08 ? [R.landHard ? 3 : 2, 0] : [1, 0]];
      }
      return ['glide', skateFrame(), 0, null];
    }
    function shadow(g, C, x, lane, alt) {
      const w = alt > 16 ? 4 : alt > 6 ? 6 : alt > 2 ? 8 : 10, h = w >> 1;
      g.remap(x - h, lane, w, 1, C.darker);
      if (w > 4) g.remap(x - h + 1, lane + 1, w - 2, 1, C.darker);
    }
    function snowLayer(g, mask, camI, W, div) {
      const o = ((Math.floor(camI / div) % W) + W) % W;
      g.push(-o, 0); snow.draw(g, mask); g.pop();
      if (o) { g.push(W - o, 0); snow.draw(g, mask); g.pop(); }
    }
    /* the shore and its pines mirrored in the ice at half value, tinted to
       the ice, alternate rows a pixel apart and still (the pond's notes) */
    function reflect(g, C, top, n) {
      const W = g.W, b = g.buf;
      for (let k = 0; k < n; k++) {
        const src = top - 1 - k, dst = top + 1 + k;
        if (src < 0 || dst >= g.H) break;
        const sh = k & 1, so = src * W, dO = dst * W;
        const fade = n - k;                       // the last rows dissolve: 1/2, then 1/4
        for (let x = 0; x < W; x++) {
          if (fade <= 4 && ((x + k) & 1)) continue;
          if (fade <= 2 && ((x >> 1) + k) & 1) continue;
          b[dO + x] = tintOf(C, b[so + (x + sh < W ? x + sh : W - 1)]);
        }
      }
    }
    /* lines in the ice, each row at its own speed: far rows slower (the
       ground plane's parallax), so the ice reads as a floor */
    function streaks(g, C, camI) {
      const S = lay.streak, W = g.W, b = g.buf, cs = [C.ice[0], C.ice[1], C.ice[2]];
      const rows = Math.min(g.H, lay.H) - lay.iceTop;
      for (let j = 0; j < rows; j++) {
        const a = S.start[j], e = S.start[j + 1];
        if (a === e) continue;
        const y = lay.iceTop + j;
        if (y === lay.lane || y === lay.lane - 1) continue;      // the blades' rows stay for the marks
        const off = Math.floor(camI * lay.f(y)), row = y * W;
        for (let q = a; q < e; q++) {
          const x0 = ((S.x[q] - off) % 512 + 512) % 512, len = S.l[q], c = cs[S.c[q]];
          for (let base = x0 - 512; base < W; base += 512) {
            const xa = Math.max(0, base), xb = Math.min(W, base + len);
            if (xb > xa) b.fill(c, row + xa, row + xb);
          }
        }
      }
    }
    /* glints on the ice, anchored to it: every 4th row, one in some 48 px
       cells, each on a 16-step rest cycle (fx.bump; none with Motion off) */
    function glints(g, C, camI, t) {
      if (!V6.fx || !V6.fx.bump) return;
      const W = g.W, hi = C.snowLight.length ? C.snowLight[1] : C.snowHi;
      for (let y = lay.iceTop + lay.refl + 3; y < Math.min(g.H, lay.bottom); y += 4) {
        if (y >= lay.lane - 2 && y <= lay.lane + 1) continue;
        const off = Math.floor(camI * lay.f(y));
        const c0 = Math.floor(off / 48), c1 = Math.floor((off + W) / 48);
        for (let c = c0; c <= c1; c++) {
          if (V6.hash(c, y, 77) > 0.3) continue;
          const lv = V6.fx.bump(t, (c * 131 + y * 7) | 0, BUMP);
          if (!lv) continue;
          const x = c * 48 + Math.floor(V6.hash(c, y, 78) * 40) - off, len = 2 + Math.floor(V6.hash(c, y, 79) * 3);
          hrow(g, x, y, len, lv > 1 ? hi : C.ice[2]);
        }
      }
    }
    /* the open water moves a little so the crack reads (saint11 Hazards) */
    function water(g, C, ob, gx, lane, t) {
      const lv = V6.fx && V6.fx.bump ? V6.fx.bump(t, ob.seed, WATER) : 0;
      if (!lv) return;
      const w = ob.gap, x = gx + Math.round(w * 0.3) + (lv > 1 ? 1 : 0);
      hrow(g, x, lane + 2, Math.max(2, Math.round(w * 0.25)), lv > 1 ? C.sky[3] : C.sky[2]);
    }
    function marks(g, C, camI) {
      const W = g.W, lane = lay.lane;
      for (let i = 0; i < MN; i++) {
        if (MX1[i] < MX0[i]) continue;
        const a = Math.round(MX0[i]) - camI, b = Math.round(MX1[i]) - camI;
        if (b < 0 || a >= W) continue;
        const y = MK[i] === 2 ? lane + 1 : lane - MROW[i];
        const c = MK[i] === 2 ? C.ice[0] : C.ice[2];
        hrow(g, Math.max(0, a), y, Math.min(W, b) - Math.max(0, a), c);
      }
    }
    /* a post every 100 m on the far ice, and one at the best distance */
    function posts(g, C, camI, camX) {
      if (!R.obs) return;
      const y = lay.iceTop + 3, f = lay.f(y), slot = R.slot || lay.leoX[0];
      const best = api.best();
      const at = wx => Math.round(slot + (wx - (camX + slot)) * f) - (api.sx | 0);
      const m0 = Math.floor(((camX + slot - lay.W / f) - R.x0) / K.m / 100) * 100;
      for (let m = Math.max(100, m0); m <= ((camX + slot + lay.W / f) - R.x0) / K.m + 100; m += 100) {
        const x = at(R.x0 + m * K.m);
        if (x < -20 || x > lay.W + 20) continue;
        post(g, C, x, y, String(m), C.wood[4], C.ink);
      }
      if (best > 0) {
        const x = at(R.x0 + best * K.m);
        if (x > -20 && x < lay.W + 20) post(g, C, x, y, 'Best', C.flame[3], C.deep);
      }
    }
    function post(g, C, x, y, label, fill, ink) {
      const tw = g.measure(label, { size: 'small' }), w = tw + 4, h = 9;
      g.r(x, y - 7, 1, 8, C.wood[1]);
      g.r(x - (w >> 1), y - 7 - h, w, h, C.ink);
      g.r(x - (w >> 1) + 1, y - 6 - h, w - 2, h - 2, fill);
      g.text(label, x - (w >> 1) + 2, y - 5 - h, ink, { size: 'small' });
    }
    /* a shot puck: in the air, its shadow under it and three streaks behind it;
       before it comes into view an arrow at the edge, at its height, says
       which it is (saint11 Hazards: a tell before the danger) */
    const ARROW = ['..kkk....', '.kffk....', 'kffkkkkkk', 'kffffffFk', 'kffkkkkkk', '.kffk....', '..kkk....'];
    function arrowSprite(C) {
      return C.spr.arrow || (C.spr.arrow = V6.sprite(ARROW, { k: C.ink, f: C.flame[3], F: C.flame[4] }));
    }
    function shot(g, C, ob, x, lane, t) {
      const W = g.W, y = lane - 4 - Math.round(ob.alt);
      if (x < W && x > -14) {
        if (ob.high) {
          if (ob.alt > 2) { g.remap(x + 1, lane, 8, 1, C.darker); if (!R.crash) for (let i = 0; i < 3; i++) hrow(g, x + 12 + i * 2, y + 1 + i * 2, 7 - (i === 1 ? 0 : 3), C.day ? C.snow[0] : C.snowHi); }
          g.blit(puckSprite(C), x, y);
        } else if (!R.crash) for (let i = 0; i < 2; i++) hrow(g, x + 12 + i * 3, lane - 3 + i * 2, 6 - i * 2, C.snowHi);
        return;
      }
      if (R.crash || x < W || !(shotIn(ob) < K.warn)) return;
      if (api.calm || Math.floor(t * 10) % 3) g.blit(arrowSprite(C), W - 12, y - 2);
    }
    /* the bough, the heavy limb it hangs from (up and to the left, out of the
       picture: flatter by the bough, steeper as it rises), and its shadow on
       the ice under it, which shows it hangs over his line */
    function branch(g, C, ob, x, lane, t) {
      const s = branchSprite(C, ob.v), W = g.W;
      if (x > W + 8 || x + s.W < -60) return;
      g.remap(x + 6, lane, s.W - 12, 1, C.darker);
      g.remap(x + 8, lane + 1, s.W - 16, 1, C.darker);
      const sway = V6.fx && V6.fx.sway ? V6.fx.sway(t, (x / Math.max(1, W)) % 1, 1) : 0;
      const top = lane - branchLow() - s.low + 1, bx = x + sway;
      // the limb arcs out of the bough nearly level, then bends up out of the
      // picture: 3 px of bark in an ink outline (all the ink first, then the
      // fill), snow on it where it lies level
      const x0 = bx + 2, y0 = top + 2, D = y0 - (g.cy0 - g.oy) + 3;
      for (let pass = 0; pass < 2; pass++) {
        for (let d = 0; d <= D; d += 0.34) {
          const cx = Math.round(x0 - d * 0.28 - 34 * (1 - Math.exp(-d / 9))), cy = Math.round(y0 - d);
          const flat = 0.28 + 3.78 * Math.exp(-d / 9) > 1;
          if (pass === 0) { if (flat) g.r(cx, cy - 2, 1, 5, C.ink); else g.r(cx - 2, cy, 5, 1, C.ink); continue; }
          if (flat) { g.p(cx, cy - 1, C.snow[2]); g.p(cx, cy, C.wood[1]); g.p(cx, cy + 1, C.wood[0]); }
          else { g.p(cx - 1, cy, C.wood[2]); g.p(cx, cy, C.wood[1]); g.p(cx + 1, cy, C.wood[0]); }
        }
      }
      g.blit(s, bx, top);
    }

    /* ------------------------------------------------------------ the game */
    const game = {
      reset,
      update(dt) { if (!R.obs) reset(); update(dt); },
      draw(g, t, mode) { if (!R.obs) reset(); draw(g, t, mode); },
      pointer(e) {
        if (e.type === 'down' && !e.ui) { ptrPress = true; ptrHeld = true; }
        else if (e.type === 'up' || e.type === 'leave') ptrHeld = false;
      },
      resize() { lay = null; layout(); },
      /* the windows leave him in view: his box, standing or down */
      clear() {
        layout();
        const title = api.mode() === 'title', x = title ? lay.leoX[0] : Math.round(R.x - R.camX);
        return { x: x - 13, y: lay.lane - (title ? 36 : 28), w: 28, h: title ? 38 : 30 };
      }
    };
    V6.on('sky', () => { if (lay) lay.bgKey = ''; });
    DEBUG.get = () => ({
      feats: F, mode: api.mode(), x: R.x, x0: R.x0, alt: R.alt, vy: R.vy, v: R.v, ground: R.ground, duck: R.duck,
      score: R.score, crash: R.crash ? R.crash.kind : null, camX: R.camX, slot: R.slot, lane: lay && lay.lane, iceTop: lay && lay.iceTop,
      breath: breathPool && breathPool.items ? breathPool.items.filter(i => i.on).map(i => [Math.round(i.x - R.camX), i.y]) : null,
      obs: (R.obs || []).map(o => ({ kind: o.kind, x: o.x, w: o.w, gap: o.gap, h: o.h }))
    });
    return game;
  }
  const DEBUG = { get: () => null };

  /* ------------------------------------------------------------ the preview
     A small loop for the games to choose from: the pond at the current sky,
     a puck coming, a hop over it (in a low picture he ducks under it). Built from the same cached parts; still
     (him over the puck) with Motion off. */
  let PF = null;   // the character's features, for the preview (it has no game instance)
  function preview(g, x, y, w, h, t) {
    const C = kit(), S = buildStrips(C);
    const lane = y + h - (h < 48 ? 2 : 4), iceTop = Math.max(y + 8, lane - 12);
    if (V6.fx && V6.fx.skyBands) V6.fx.skyBands(g, C.ladder, y, iceTop, { x, w });
    else g.r(x, y, w, iceTop - y, C.sky[0]);
    if (!C.day) for (let i = 0; i < 9; i++) {
      const sx = x + Math.floor(V6.hash(i, 3, 5) * w), sy = y + Math.floor(V6.hash(i, 4, 5) * (iceTop - y - 14));
      g.p(sx, sy, i % 4 ? C.snow[0] : C.snowHi);
    }
    const motion = V6.motion;
    const cross = (w * 0.7 + 11) / (w + 20);           // u when the puck's middle is under him
    const loop = 2.4, u = motion ? (t % loop) / loop : cross;   // still: over the puck
    const cam = motion ? Math.floor(t * 40) : 0;
    g.push(0, 0, [x, y, w, h]);
    // the far pines and the shore's lip only: at this size the nearer pines would crowd him
    drawStrip(g, S.far, iceTop - 3 - S.far.s.H + 1, Math.floor(cam / 8) - x);
    drawStrip(g, S.near, iceTop - S.near.s.H, Math.floor(cam / 2) - x);
    g.r(x, iceTop, w, 1, C.ice[0]);
    g.r(x, iceTop + 1, w, y + h - iceTop - 1, C.ice[1]);
    g.r(x, lane + 3, w, 2, C.ice[0]);
    // a puck slides in from the right; he hops it, the puck under him at the top of the hop
    const lx = x + Math.round(w * 0.3);
    const px = Math.round(x + w + 6 - u * (w + 20));
    g.blit(puckSprite(C), px, h < 42 ? lane - 31 : lane - 4);
    const hu = (u - cross + 0.14) / 0.28;
    const top = clamp(lane - y - 37, 5, 12);            // a lower hop in small boxes, so his head stays in
    const alt = hu > 0 && hu < 1 ? Math.round(Math.sin(hu * Math.PI) * top) : 0;
    if (!PF) PF = feats();
    if (h < 42) {                                      // too low a picture for a hop: he ducks, and the puck flies over him
      V6.leo.pose(g, lx, lane, { outfit: 'base', action: 'duck', frame: 1, facing: 1, shadow: true, skates: true });
      g.pop();
      return;
    }
    if (alt > 0 && PF.useHop) leo(g, lx, lane - alt, 'hop', hu < 0.12 ? 2 : hu < 0.4 ? 3 : hu < 0.62 ? 4 : 5);
    else if (hu >= 1 && hu < 1.14 && PF.useHop && motion) leo(g, lx, lane, 'hop', hu < 1.07 ? 6 : 7);
    else if (V6.leo && V6.leo.pose) {
      const k = alt > 0 ? 0 : (motion ? cycle(msOf('glide', GLIDE_MS), t, 1) : 1);
      V6.leo.pose(g, lx, lane - alt, { outfit: 'base', action: 'glide', frame: k, facing: 1, shadow: alt === 0, skates: true });
    }
    g.pop();
  }

  V6.games.define('run', {
    title: 'Pond Run',
    order: 1,
    line: 'Skate across the frozen pond. Jump over whatever is on the ice, and duck under branches and flying pucks.',
    edition: '2',               // harder since round six, so a new best score
    keys: [['Space or ↑', 'Jump, hold to go higher'], ['↓', 'Duck']],
    touch: { a: 'Jump', down: 'Duck' },
    scoreLabel: 'Distance',
    format: n => n + ' m',
    preview,
    create,
    debug: () => DEBUG.get()
  });
})();
