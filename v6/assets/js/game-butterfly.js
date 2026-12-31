'use strict';
/* v6 · game-butterfly.js · Butterfly, the goalie (game 5). Owner: the
   Butterfly builder. Registers V6.games.define('butterfly', ...); the frame
   around it (title, pause and game over windows, the bar, best scores, the
   touch pad, shake and hit stop) is games.js, whose header is the contract.

   THE GAME
   A front view of the crease from out in the slot: Leonardo in goal in Groton
   Red with the white 1 (leo.js front poses, in the visitor's look), the net
   behind him, the ice running down toward the blue line, and shooters in a
   plain slate jersey who skate in, wind up and shoot at one of the five
   holes (Wikipedia, "Five-hole"): high on the glove side (his left hand, the
   right of the screen), high on the blocker side (the left of the screen),
   low left, low right, or the five-hole between his pads.
     →  glove      high on the right
     ←  blocker    high on the left
     ↓  butterfly  low left, low right and the five-hole
   A click or tap on the play makes the save on that side: above his knees the
   half the pointer is in (blocker left, glove right), at his knees or lower the
   butterfly. On touch screens the pad has the same three buttons.

   TIMING
   A save is on from 50 ms after the press (K.reach, three frames) for a
   window, then recovers in a fixed 220 ms (K.rec), so a save cannot be held
   and a press cannot be changed once made. The puck has to arrive while the
   save is on. Over the first 34 shots (K.ramp) the run tightens:
     the read (wind-up shown before the release)   1000 ms -> 420 ms
     the flight (release to the goalie)              900 ms -> 430 ms
     the window a save stays on                     1700 ms -> 170 ms
     the time between shots                          800 ms -> 420 ms
     the share of high shots                          35 % -> 55 %
   so a save made at the first sign of the wind-up holds early on, a save made
   at the release holds until late in a run, and at the end the press has to
   land 210 to 380 ms after the release. The mix widens: wrist shots from the
   start (the first three teach the butterfly, the glove and the blocker), snap
   shots with a short wind-up from shot 7, slap shots from the point (a big
   wind-up, a faster puck, always high) from shot 10, one-timers off a cross
   pass from shot 14, rebounds off the butterfly from shot 18 (35 %, mostly
   high, by the shooter following up), and from shot 6 about one corner shot in
   14 goes off the post when it is not saved (no goal, no save). Saves score;
   three goals against end the run with api.over({ score: saves, note }), the
   note giving the shots and the save percentage.

   THE READ (early and fair)
     the blade   raised off the ice in the wind-up: a high shot; left on the ice: low
     the head    the helmet turns toward the side the shot goes (straight for the five-hole)
     the puck    its shadow stays on the ice, so a rising shot lifts off its shadow
   When a goal goes in, a word by the net says why: Early or Late (the right
   save at the wrong time), or where it went (Glove side, Blocker side, Low,
   Five-hole); a shot off the post says so.

   ON SCREEN
   Twice-as-large pixels (zoom 2) whenever the window holds at least 140 x 100
   of them (92 x 140 on a screen held upright), so he is 34 x 2 art px tall on
   a laptop; zoom 1 otherwise. Everything is placed from his feet: the net (a
   56 x 29 px mouth), the boards and the glass behind, the goal light beside
   the net, the slot and the point below him, the blue line when it fits. The
   rink is drawn once per size into a cached surface; skate tracks and snow
   (Nijman's permanence, up to 900 marks a run) are painted into it as they
   happen. Text is HTML in the Crease font (BUILD.md): "Goals 1 of 3" in a
   small frame at the top left of the play, and the word by the net; goals are
   also said with api.say. Motion off: the game plays the same, with no shake,
   hit stop, spray, sparks or skating in (shooters appear where they shoot),
   a still goal light and a still bulge in the net.

   REFERENCES (looked at live on 21 November 2026; nothing copied)
   - Wikipedia, "Five-hole" (en.wikipedia.org/wiki/Five-hole): the five open
     areas a goalie covers in the ready position: glove side high and low, stick
     side high and low, and the five-hole between the pads; in the butterfly the
     upper pads close the five-hole and the pads cover the low corners. The
     targets and the three saves follow it.
   - NBC Learn and NSF, "Science of NHL Hockey: Reflexes and Reaction Time",
     transcript at discover.sportsengineplay.com/video/ice-hockey/reflexes-reaction-time/:
     a 90 mph (132 ft/s) shot from the blue line, 60 ft out, leaves "just over
     point-45 seconds"; the best goalies' reflexes are "as fast as one-tenth of
     a second"; anticipation before the shot. The hardest flight, 430 ms.
   - Novak, Loskot, Roczniok, Opath, Stastny 2022, "Training with a Heavy Puck
     ...", J Hum Kinet 82 (pmc.ncbi.nlm.nih.gov/articles/PMC9465741): players
     aged 13.6 shoot wrist shots at 60.0 ± 9.5 km/h (16.7 m/s) and long-hand
     snapshots at 70.8 km/h, up to 81 km/h after training; slap shots "up to
     100 km/h". From 5 to 10 m out that is 0.3 to 0.6 s: the flight starts
     slower (900 ms, to learn on) and ends at prep speeds.
   - Panchuk and Vickers 2006, "Gaze behaviors of goaltenders under
     spatial-temporal constraints", Human Movement Science (abstract via
     vuir.vu.edu.au/3062; press release sciencedaily.com/releases/2006/10/061026095347.htm):
     on wrist shots from 5 and 10 m, elite goalies fix on the puck and the
     shooter's stick "almost a full second before the shot is released";
     the quiet eye lasted 952 ms on saves and 826 ms on goals. The first read is
     1000 ms of the stick, and the read is always the stick and the body.
   - Exploratorium, Science of Hockey (annex.exploratorium.edu/hockey/saves3.html):
     a glove save on a puck at nearly 90 mph, filmed at 200 frames a second;
     positioning "even more important than reaction time". NHL.com, "Unmasked:
     closer look at butterfly stance": the drop lands at about twice body
     weight, more than 100 drops a game: the butterfly gets the ice spray and
     the snow it leaves in the crease.
   - Jan Willem Nijman (Vlambeer), "The art of screenshake", INDIGO Classes
     2013 (youtube.com/watch?v=AJdEqssNZ-U, transcript): "sleep" pauses the
     game "for 20 milliseconds or something" at moments of impact (18:18);
     enemy knockback, "move them back a couple pixels" (12:55); permanence,
     leaving the marks of what happened (13:03); a camera kick "in the opposite
     direction" of the shot (25:54); a setting to "disable the screen shake
     because some people were getting really nauseous" (32:21). Here: a short
     hit stop on every save, a 1 px camera kick against the shot's direction,
     skate tracks and snow that stay on the ice for the run, all off with
     motion off.
   - Martin Jonasson and Petri Purho, "Juice it or lose it" (2012), its demo
     github.com/grapefrukt/juicy-breakout (Settings.as, Freezer.as, Shaker.as):
     juice as separate toggles; a freeze adjustable from 0 to 320 ms with fades
     up to 160 ms; the shake pushed against the ball's velocity times 0.5 and
     sprung back (drag 0.1, elasticity 0.1). Masahiro Sakurai's Famitsu column
     490 on hitstop (via sourcegaming.info, 2015-11-11): stronger hits freeze
     longer, projectiles get less. Here: 50 ms (butterfly, blocker), 60 ms
     (glove), 90 ms (slap shots); a 2 px shake for 200 ms on a goal.
   - Super Blood Hockey (Loren Lemcke, Steam stills, 1920 x 1080 from 320 x
     180): skaters about 13 x 17 with a flat shadow oval; the puck a 4 x 3
     black disc whose trail is five squares stepping from dark grey to the ice
     colour. Here: a 4 x 3 puck, a four-step trail in slate, a shadow under every
     skater. Hit the Ice (Taito 1990, Wikipedia still, 320 x 224): the net's
     mesh as a fine grid of single light pixels inside a red frame, a goalie
     about 35 px tall. jonathanl, "Ice Hockey" (pixeljoint.com/pixelart/65586.htm,
     8 colours): skaters about 18 x 20 with the stick, three frames, the
     wind-up with the stick raised high. Here: generic skaters drawn from
     behind, about 14 x 28, in 10 poses.

   FALLBACKS
   leo.js's front poses 'blocker' and 'beaten' are used when V6.leo.actions
   has them (checked at every reset; they are there now). If they are missing
   (an older leo.js), a stand-in front pose is added under a private name
   ('_bfBlocker', '_bfBeaten') to leo.js's exported table V6.leo._A, built
   from the same front-pose fields as 'glove' (blk, glv, stick, h, b); without
   that table the blocker save shows 'ready' and a goal keeps the last pose.

   TESTING
   V6.games.def('butterfly').probe() returns the run: clock, saves, goals,
   posts, shots, the goalie's state, the word shown, and the shot in play with
   its id, type, target, need ('glove' | 'blocker' | 'bfly'), eta (s to the
   goalie), window W and the time to its release, so a capture plan can wait
   for a shot and make (or miss) the save with a real key press.
   V6.games.def('butterfly').sheet(g, x, y) draws every shooter pose. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.games || !V6.games.define || !V6.PAL) return;
  const PAL = V6.PAL, SL = PAL.slate, FL = PAL.flame, PL = PAL.plum, WD = PAL.wood;
  const RK = (PAL.topic && PAL.topic.rink) || ['#1a395b', '#287099', '#56abca', '#a4dce8'];
  const col = V6.col, clamp = V6.clamp, lerp = V6.lerp, hash = V6.hash, bay = V6.bay;
  const INK = PAL.ink;

  /* ------------------------------------------------------------ numbers */
  const K = {
    reach: 0.05,                       // s from the press to the save being on
    rec: 0.22,                         // s of recovery after the window, fixed
    hold: { glove: 0.30, blocker: 0.20, bfly: 0.18 },  // s a save is held once the puck is stopped
    set: 0.15,                         // s a shooter stands set before the wind-up shows
    rel: 0.07, follow: 0.36, out: 0.8, // release frame, follow-through, skating away
    stride: 0.14,                      // s per skating frame (4 frames)
    afterSave: 0.5, afterGoal: 1.35, afterPost: 0.9,
    goals: 3, ramp: 34,
    read: [1.0, 0.42], flight: [0.9, 0.43], window: [1.7, 0.17], gap: [0.8, 0.42], skate: [0.95, 0.55], high: [0.35, 0.55],
    stop: { glove: 60, blocker: 50, bfly: 50, slap: 90 },   // hit stop, ms
    rebound: 0.35, post: 0.07, marks: 900
  };

  /* ------------------------------------------------------------ colours */
  const C = {
    ink: col(INK),
    arena: col(SL[0]), seat: col(SL[1]), crowd: [col(PL[1]), col(SL[1]), col(PL[2])],
    rail: col(SL[3]), seam: col(SL[2]), glassHi: col(SL[2]),
    cap: col(SL[8]), capLo: col(SL[6]), board: col(SL[9]), boardSeam: col(SL[8]), kick: col(SL[3]), kickHi: col(SL[4]),
    ice: col(SL[9]), iceFar: col(SL[8]), scratch: col(SL[8]), scratchFar: col(SL[7]),
    red: col(FL[1]), redHi: col(FL[2]), crease: col(RK[3]), blue: col(RK[1]), blueHi: col(RK[2]),
    postHi: col(FL[3]), postLo: col(FL[1]),
    netIn: col(SL[6]), mesh: col(SL[8]), meshSide: col(SL[7]), base: col(SL[9]), baseLo: col(SL[7]), netFloor: col(SL[7]),
    puck: col(SL[0]), puckRim: col(SL[2]), puckHi: col(SL[3]),
    trail: [col(SL[5]), col(SL[6]), col(SL[7]), col(SL[8])],
    snow: col(SL[9]), snowLo: col(SL[7]), snowGrey: col(SL[6]),
    lampOff: col(FL[0]), lampOffHi: col(FL[1]), lampOn: col(FL[3]), lampCore: col(FL[5]), halo: col(FL[0]), mount: col(SL[3]),
    spark: col(SL[9]), sparkWarm: col(FL[4])
  };
  /* one step darker within its own ramp: shadows on the ice */
  const DARK = {};
  [[SL[9], SL[8]], [SL[8], SL[7]], [SL[7], SL[6]], [SL[6], SL[5]], [RK[3], RK[2]], [RK[2], RK[1]], [RK[1], RK[0]], [FL[1], FL[0]], [FL[2], FL[1]]]
    .forEach(([a, b]) => { DARK[col(a)] = col(b); });
  const DIM = new Set([C.arena, C.seat, C.seam, C.glassHi].concat(C.crowd));

  /* ------------------------------------------------------------ targets
     Relative to his feet (between the skates, on the ice). The puck reaches
     his plane at (x, -1 - h); net is where a goal ends, inside the net. The x
     and h here hold until aim() reads them from leo.js's own frames: the high
     shots come to the middle of the glove and the blocker held out, the low
     ones past the pads of the ready stance and onto those of the butterfly. */
  const TGT = {
    hiG: { need: 'glove', x: 17, h: 20, side: 1, net: [19, -24] },
    hiB: { need: 'blocker', x: -16, h: 19, side: -1, net: [-19, -24] },
    loR: { need: 'bfly', x: 18, h: 0, side: 1, net: [21, -8] },
    loL: { need: 'bfly', x: -18, h: 0, side: -1, net: [-21, -8] },
    five: { need: 'bfly', x: 0, h: 0, side: 0, net: [21, -8] }     // through, then off the inside of a pad to where it shows
  };
  const NET = { NH: 25, NT: 27 };        // half the mouth, and its height
  let aimed = '';
  function aim() {
    const Lo = V6.leo, look = (V6.state && V6.state.look) || '';
    if (!Lo || !Lo.frame || aimed === look + POSE.blocker) return;
    aimed = look + POSE.blocker;
    try {
      const f = (a, k) => Lo.frame('rink', a, k, 1);
      // the outermost column of a frame on one side in the rows y0 to y1, and the middle of
      // the rows that fill most of its outer 8 columns (the glove or the blocker, not the stick)
      const reach = (s, sd, y0, y1) => {
        let far = 0, a = 1e9, b = -1e9;
        for (let pass = 0; pass < 2; pass++) for (let y = Math.max(0, y0 + s.ay); y <= Math.min(s.H - 1, y1 + s.ay); y++) {
          let n = 0;
          for (let x = 0; x < s.W; x++) {
            if (!s.buf[y * s.W + x]) continue;
            const r = (x - s.ax) * sd;
            if (!pass) far = Math.max(far, r); else if (r > far - 8) n++;
          }
          if (n >= 5) { a = Math.min(a, y - s.ay); b = Math.max(b, y - s.ay); }
        }
        return { far, mid: (a + b) / 2 };
      };
      for (const [tg, act, sd] of [['hiG', 'glove', 1], ['hiB', POSE.blocker, -1]]) {
        const r = reach(f(act, 1), sd, -34, -13);   // the frame of the catch
        TGT[tg].x = sd * clamp(Math.round(r.far - 4), 11, NET.NH - 5);
        TGT[tg].h = clamp(Math.round(-1 - r.mid), 15, 24);
      }
      const rd = f('ready', 0), bf = f('butterfly', 3);
      for (const [tg, sd] of [['loR', 1], ['loL', -1]]) {
        const out = reach(rd, sd, -4, 0).far, flat = reach(bf, sd, -4, 0).far;
        TGT[tg].x = sd * clamp(Math.min(out + 3, flat - 1), 11, NET.NH - 4);
      }
    } catch (e) { /* keep the numbers above */ }
  }
  const HIGH = ['hiG', 'hiB'], LOW = ['loL', 'loR', 'five'];
  /* where a goal went in, said plainly */
  const WHERE = { hiG: 'Glove side', hiB: 'Blocker side', loL: 'Low', loR: 'Low', five: 'Five-hole' };

  /* ---------------------------------------------- the goalie's poses
     leo.js front actions, played frame by frame on the game's clock. */
  const POSE = { blocker: 'ready', beaten: null };
  const STAND_IN = {
    _bfBlocker: { loop: false, front: true, still: 2, frames: [
      { d: 50, front: true, b: [0, 0], blk: [-14, -19], stick: [-9, -3], bladeLen: 6 },
      { d: 80, front: true, b: [0, 0], blk: [-16, -24], stick: [-12, -6], bladeLen: 6, h: [-1, 0] },
      { d: 400, front: true, b: [0, 0], blk: [-15, -23], stick: [-11, -5], bladeLen: 6, h: [-1, 0] },
      { d: 120, front: true, b: [0, 1], blk: [-12, -16], stick: [-6, -2] }
    ] },
    _bfBeaten: { loop: false, front: true, still: 1, frames: [
      { d: 140, front: true, b: [0, 1], h: [0, 1], glv: [8, -14], blk: [-11, -11], stick: [-5, -2] },
      { d: 900, front: true, b: [0, 2], h: [1, 2], glv: [7, -12], blk: [-10, -10], stick: [-4, -2] }
    ] }
  };
  let MS = {};
  function choosePoses() {
    const Lo = V6.leo;
    MS = {};
    if (!Lo || !Lo.actions) return;
    const has = n => !!(Lo.actions[n] && Lo.actions[n].front);
    POSE.blocker = has('blocker') ? 'blocker' : null;
    POSE.beaten = has('beaten') ? 'beaten' : null;
    const A = Lo._A;
    const usable = A && A.glove && A.glove.frames && A.glove.frames[0] && A.glove.frames[0].front;
    if (!POSE.blocker) { if (usable) { if (!A._bfBlocker) A._bfBlocker = STAND_IN._bfBlocker; POSE.blocker = '_bfBlocker'; } else POSE.blocker = 'ready'; }
    if (!POSE.beaten && usable) { if (!A._bfBeaten) A._bfBeaten = STAND_IN._bfBeaten; POSE.beaten = '_bfBeaten'; }
    aim();
  }
  /** the frame durations (s) of an action, from leo.js or the stand-in (kept per run) */
  function msOf(name) {
    if (MS[name]) return MS[name];
    const Lo = V6.leo, A = Lo && Lo._A;
    let ms = [1];
    if (Lo && Lo.actions && Lo.actions[name]) ms = Lo.actions[name].ms.map(v => v / 1000);
    else if (A && A[name]) ms = A[name].frames.map(f => f.d / 1000);
    return (MS[name] = ms);
  }

  /* ------------------------------------------------- the shooters, from behind
     Generic skaters in a plain slate jersey with a pale stripe at the hem, the
     cuffs and the socks, black pants, gloves and helmet, a wooden stick with
     black tape, drawn from behind in rig coordinates (x
     right, y up from the ice; the anchor sits between the skates on the ice
     row), stick first so the body hides what runs in front of it, then one
     ink outline, broken where the blades meet the ice. Light from the upper
     left whichever side the stick is on (the stick side is drawn, not
     flipped). c crouch, ls / rs skates [x, dy], lean torso dx, th / bh the
     top and bottom hand, bl the heel of the blade (it runs 5 px outward). */
  const SKP = {   // en / ef: the near (stick side) and far elbow, out of the silhouette
    glide:      { c: 1, ls: [-4, 0], rs: [3, 0], lean: 0, th: [1, -16], bh: [6, -12], bl: [7, -6], en: [8, -16], ef: [-8, -16] },
    strideL:    { c: 1, ls: [-7, 1], rs: [3, 0], lean: 1, th: [2, -16], bh: [7, -12], bl: [8, -6], en: [9, -16], ef: [-7, -17] },
    strideR:    { c: 1, ls: [-4, 0], rs: [6, 1], lean: -1, th: [0, -16], bh: [5, -12], bl: [6, -6], en: [7, -16], ef: [-9, -15] },
    set:        { c: 2, ls: [-5, 0], rs: [4, 0], lean: 0, th: [1, -15], bh: [6, -11], bl: [7, -6], en: [8, -15], ef: [-8, -15] },
    low:        { c: 2, ls: [-5, 0], rs: [4, 0], lean: 1, th: [3, -15], bh: [7, -10], bl: [10, -2], en: [9, -15], ef: [-6, -16] },
    high:       { c: 1, ls: [-5, 0], rs: [4, 0], lean: 1, th: [3, -17], bh: [7, -15], bl: [11, -13], en: [9, -19], ef: [-6, -17] },
    slap:       { c: 0, ls: [-5, 0], rs: [4, 0], lean: 1, th: [3, -19], bh: [6, -23], bl: [10, -33], en: [8, -23], ef: [-4, -22] },
    release:    { c: 2, ls: [-5, 0], rs: [4, 0], lean: -1, th: [1, -15], bh: [6, -11], bl: [6, -7], en: [7, -14], ef: [-9, -15] },
    followLow:  { c: 2, ls: [-5, 0], rs: [4, 0], lean: -1, th: [0, -16], bh: [5, -13], bl: [4, -11], en: [7, -16], ef: [-9, -16] },
    followHigh: { c: 1, ls: [-5, 0], rs: [4, 0], lean: -1, th: [1, -19], bh: [5, -22], bl: [6, -30], en: [7, -22], ef: [-7, -21] }
  };
  const SKATE = ['glide', 'strideL', 'glide', 'strideR'];
  const LOADS = { low: 1, high: 1, slap: 1, release: 1, followLow: 1, followHigh: 1 };
  const PUCK_AT = [12, -11];           // the puck ahead of the blade, stick side (x mirrors), clear of him
  const SKC = {
    helm: col(SL[1]), helmHi: col(SL[4]), helmMid: col(SL[2]), helmLo: col(SL[0]), visor: col(SL[7]),
    jer: col(SL[4]), jerHi: col(SL[5]), jerLo: col(SL[3]), stripe: col(SL[8]), stripeLo: col(SL[6]),
    pant: col(SL[1]), pantHi: col(SL[2]), pantLo: col(SL[0]),
    boot: col(SL[0]), bootHi: col(SL[3]), steel: col(SL[6]),
    glove: col(SL[1]), gloveHi: col(SL[3]),
    shaft: col(WD[3]), shaftLo: col(WD[2]), tape: col(SL[1]), tapeLo: col(SL[0])
  };
  function bres(P, x0, y0, x1, y1, c, c2) {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) {
      P(x0, y0, c);
      if (c2 !== undefined) P(x0 + 1, y0, c2);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }
  function crop(s) {
    let x0 = s.W, y0 = s.H, x1 = -1, y1 = -1;
    for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) if (s.buf[y * s.W + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return s;
    const c = new V6.Surface(x1 - x0 + 1, y1 - y0 + 1);
    for (let y = y0; y <= y1; y++) c.buf.set(s.buf.subarray(y * s.W + x0, y * s.W + x1 + 1), (y - y0) * c.W);
    c.ax = s.ax - x0; c.ay = s.ay - y0;
    return c;
  }
  const HELM = ['..HHHH..', '.kkHHHH.', 'kkHHHHHH', 'kHHmmHHL', 'HHHmmHLL', 'HHHHHLLL', '.LLLLLL.'];
  const SKS = new Map();
  function skaterSprite(name, hand, turn) {
    const key = name + '|' + hand + '|' + turn;
    let out = SKS.get(key);
    if (out) return out;
    const p = SKP[name] || SKP.glide;
    const W = 48, H = 60, AX = 24, AY = 50;
    const s = new V6.Surface(W, H);
    const P = (x, y, c) => { x += AX; y += AY; if (x >= 0 && y >= 0 && x < W && y < H) s.buf[y * W + x] = c; };
    const R = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P(x + i, y + j, c); };
    const mx = x => (hand > 0 ? x : -1 - x);      // mirror about the body's centre (x = -0.5)
    const m = v => [mx(v[0]), v[1]];
    const c = p.c, lean = p.lean * hand, hl = Math.round(lean / 2);
    const th = m(p.th), bh = m(p.bh), bl = m(p.bl);
    const glove = q => { R(q[0] - 1, q[1] - 1, 3, 3, SKC.glove); P(q[0] - 1, q[1] - 1, SKC.gloveHi); P(q[0], q[1] - 1, SKC.gloveHi); };
    /* the stick: the butt end, the top hand, the bottom hand, the heel */
    const ux = Math.sign(th[0] - bh[0]) || -hand, uy = Math.sign(th[1] - bh[1]) || -1;
    bres(P, th[0] + ux, th[1] + uy, th[0], th[1], SKC.shaft);
    bres(P, th[0], th[1], bh[0], bh[1], SKC.shaft);
    bres(P, bh[0], bh[1], bl[0], bl[1], SKC.shaftLo);
    const b0 = hand > 0 ? bl[0] : bl[0] - 4;
    R(b0, bl[1], 5, 1, SKC.tape); R(b0, bl[1] + 1, 5, 1, SKC.tapeLo);
    const topBehind = th[1] >= -20 + c && th[0] >= -6 + lean && th[0] <= 5 + lean;
    if (topBehind) glove(th);
    /* skates and legs */
    const ls = hand > 0 ? p.ls : [mx(p.rs[0]), p.rs[1]], rs = hand > 0 ? p.rs : [mx(p.ls[0]), p.ls[1]];
    const hipY = -10 + c, blades = [];
    [[ls, -3 + hl, true], [rs, 2 + hl, false]].forEach(([k, hx, left]) => {
      const ax = k[0], ay = -4 + k[1];
      for (let y = hipY; y <= ay; y++) {
        const x = Math.round(lerp(hx, ax, (y - hipY) / Math.max(1, ay - hipY)));
        // the sock, two pale rows round the shin
        const st = ay - y === 1 || ay - y === 2;
        P(x - 1, y, st ? SKC.stripe : SKC.jerHi); P(x, y, st ? SKC.stripe : SKC.jer); P(x + 1, y, st ? SKC.stripeLo : SKC.jerLo);
      }
      R(ax - 1, -3 + k[1], 3, 2, SKC.boot); P(ax - 1, -3 + k[1], SKC.bootHi);
      blades.push([ax, k[1]]);
    });
    /* pants, then the jersey: wide shoulder pads, lit on the left */
    R(-5 + hl, -13 + c, 10, 5, SKC.pant); R(-5 + hl, -13 + c, 2, 5, SKC.pantHi); R(3 + hl, -13 + c, 2, 5, SKC.pantLo); R(-1 + hl, -10 + c, 1, 2, SKC.pantLo);
    const rows = [[-5, 4], [-6, 5], [-6, 5], [-6, 5], [-5, 4], [-5, 4], [-5, 4], [-5, 4], [-5, 4]];
    rows.forEach(([a, b], i) => {
      for (let x = a; x <= b; x++) {
        let cc = SKC.jer;
        if (i === 0 || x <= a + 1) cc = SKC.jerHi;
        if (i > 0 && x >= b - 1) cc = SKC.jerLo;
        if (i === rows.length - 2) cc = x >= b - 1 ? SKC.stripeLo : SKC.stripe;   // the stripe above the hem
        if (i === 1 && x > a + 1 && x < b - 1) cc = SKC.jerLo;     // the yoke's seam across the shoulders
        P(x + lean, -22 + c + i, cc);
      }
    });
    /* the arms: the far elbow out to its side (its hand is in front of him),
       the stick-side arm through its elbow to the bottom hand */
    const left = hand > 0;
    const shN = left ? [4 + lean, -21 + c] : [-6 + lean, -21 + c], shF = left ? [-6 + lean, -21 + c] : [4 + lean, -21 + c];
    const en = m(p.en), ef = m(p.ef);
    const litN = left ? [SKC.jer, SKC.jerLo] : [SKC.jerHi, SKC.jer], litF = left ? [SKC.jerHi, SKC.jer] : [SKC.jer, SKC.jerLo];
    bres(P, shF[0], shF[1], ef[0], ef[1], litF[0], litF[1]);
    bres(P, shN[0], shN[1], en[0], en[1], litN[0], litN[1]);
    bres(P, en[0], en[1], bh[0], bh[1], litN[0], litN[1]);
    P(ef[0], ef[1], SKC.stripe); P(ef[0] + 1, ef[1], SKC.stripeLo); P(en[0], en[1], SKC.stripe); P(en[0] + 1, en[1], SKC.stripeLo);   // the cuffs
    glove(bh);
    if (!topBehind) glove(th);
    /* the helmet, turned toward where the shot goes: a sliver of visor shows */
    const hx = -4 + lean + turn, hy = -29 + c;
    HELM.forEach((row, j) => { for (let i = 0; i < 8; i++) { const ch = row[i]; if (ch !== '.') P(hx + i, hy + j, ch === 'k' ? SKC.helmHi : ch === 'L' ? SKC.helmLo : ch === 'm' ? SKC.helmMid : SKC.helm); } });
    if (turn > 0) { P(hx + 7, hy + 3, SKC.visor); P(hx + 7, hy + 4, SKC.visor); P(hx + 6, hy + 4, SKC.visor); }
    if (turn < 0) { P(hx, hy + 3, SKC.visor); P(hx, hy + 4, SKC.visor); P(hx + 1, hy + 4, SKC.visor); }
    s.ax = AX; s.ay = AY;
    const o = V6.outlined(s, INK);
    /* no outline under the blades: they stand on the ice */
    for (let y = AY + 1; y < o.H; y++) for (let x = 0; x < o.W; x++) if (o.buf[y * o.W + x] === C.ink) o.buf[y * o.W + x] = 0;
    for (const [x, dy] of blades) { o.p(x + o.ax, -1 + dy + o.ay, SKC.steel); o.p(x + o.ax, dy + o.ay, SKC.steel); }   // the steel under each boot
    out = crop(o);
    SKS.set(key, out);
    return out;
  }

  /* ------------------------------------------------------------- layout
     Everything in the play is placed relative to his feet (gx, gy). */
  function layOut(area, W, H) {
    const a = area || { x: 0, y: 0, w: W, h: H };
    const L = { W, H, area: a, NH: NET.NH, NT: NET.NT, inner: 28 };
    L.gx = a.x + (a.w >> 1);
    /* room over him: the net, and on a narrow stage the goals' label above it
       (16 x 70 font px), which elsewhere sits beside it */
    const u = ((V6.stage && V6.stage.T) || 2) / ((V6.stage && V6.stage.px) || 1);
    const above = (a.w >> 1) - L.NH - 4 < 70 * u + 4 ? Math.ceil(43 + 16 * u) : 36;
    const below = clamp(a.h - above - 8, 43, Math.max(70, Math.round(a.h * 0.42)));
    const spare = Math.max(0, a.h - above - below);
    L.gy = a.y + above + Math.floor(spare * 0.4);
    L.gl = L.gy - 5;                                   // the goal line, behind him
    L.slot = Math.round(below * 0.66);                 // the slot shooters' feet (rel y)
    L.point = below;                                   // the point
    L.lane = clamp(Math.round(a.w * 0.28), 30, 64);
    L.inner = Math.min(L.inner, L.lane - 6);
    L.boardsBase = L.gl - 8; L.boardsTop = L.gl - 21; L.glassTop = L.boardsTop - 44;
    /* the goal light on the glass beside the net (above it on a very narrow
       stage), clear of the word said over the net */
    const roofTop = L.gl - L.NT - 8;
    L.lamp = L.gx + L.NH + 17 <= a.x + a.w ? { x: L.gx + L.NH + 12, y: L.boardsTop - 8 } : { x: L.gx, y: Math.max(a.y + 1, roofTop - 7) };
    L.split = L.gy - 12;                               // a click at or below this row is low
    return L;
  }

  /* the inside of the net at a pixel: the back mesh in a diamond lattice, the
     denser side panels, the base at the back, the floor in shadow */
  function netAt(L, x, y) {
    const gx = L.gx, gl = L.gl, NH = L.NH;
    if (y >= gl - 2) return C.netFloor;
    const back = x >= gx - NH + 4 && x <= gx + NH - 4;
    if (back && y === gl - 4) return C.base;
    if (back && y === gl - 3) return C.baseLo;
    if (!back) return ((x + y) & 1) === 0 ? C.meshSide : C.netIn;
    return (((x - gx + y) & 3) === 0 || ((x - gx - y) & 3) === 0) ? C.mesh : C.netIn;
  }

  /** the crease: half an oval under the goal line, h rows deep, its red line closed at the bottom */
  function crease(s, gx, gl, w, h) {
    const half = k => (k > h ? -1 : Math.round(w * Math.sqrt(1 - Math.pow(k / (h + 0.7), 2))));
    for (let k = 1; k <= h; k++) {
      const a = half(k), b = Math.min(a - 1, half(k + 1));
      s.hl(gx - a, gl + k, 2 * a + 1, C.red);
      if (b >= 0) s.hl(gx - b, gl + k, 2 * b + 1, C.crease);
    }
  }
  /** the rink, built once per layout: the stands, the glass, the boards, the ice
      and its lines, the net; marks (skate tracks, snow) are painted on top */
  function buildBg(L, marks) {
    const W = L.W, H = L.H, s = new V6.Surface(W, H), b = s.buf;
    const gx = L.gx, gl = L.gl, NH = L.NH, NT = L.NT;
    s.clear(C.arena);
    /* the stands, dark and still: seat rows and heads */
    for (let y = L.glassTop - 3; y > -3; y -= 5) {
      s.hl(0, y, W, C.seat);
      for (let x = (y * 3) & 3; x < W - 1; x += 4) {
        const v = hash(x, y, 7);
        if (v < 0.34) { const c = C.crowd[v < 0.1 ? 2 : v < 0.22 ? 0 : 1]; s.r(x, y - 2, 2, 2, c); }
      }
    }
    /* the glass: panes with seams, a rail on top, a reflection in each pane */
    const gt = Math.max(-1, L.glassTop);
    s.r(0, gt + 1, W, L.boardsTop - gt - 1, C.arena);
    for (let y = gt + 1; y < L.boardsTop; y += 5) for (let x = (y & 1) * 2; x < W; x += 8) if (hash(x, y, 9) < 0.5) s.p(x, y, C.seat);
    if (L.glassTop >= 0) s.hl(0, L.glassTop, W, C.rail);
    const pane = 40, p0 = gx - (pane >> 1) - pane * Math.ceil(W / pane);
    for (let x = p0; x < W; x += pane) {
      if (x >= 0) s.vl(x, gt + 1, L.boardsTop - gt - 1, C.seam);
      for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) {
        const xx = x + 9 + k * 5 + i, yy = gt + 5 + k * 3 + i;
        if (yy > gt && yy < L.boardsTop - 1) s.p(xx, yy, C.glassHi);
      }
    }
    /* the boards: a cap, white panels, the dark kick plate */
    const bt = L.boardsTop, bb = L.boardsBase;
    s.r(0, bt, W, bb - bt + 1, C.board);
    s.hl(0, bt, W, C.cap); s.hl(0, bt + 1, W, C.capLo);
    s.r(0, bb - 2, W, 3, C.kick); s.hl(0, bb - 3, W, C.kickHi);
    for (let x = gx - 16 - 32 * Math.ceil(W / 32); x < W; x += 32) if (x >= 0) s.vl(x, bt + 2, bb - bt - 5, C.boardSeam);
    /* the ice: a step darker far away, through an 8-row Bayer seam */
    const it = bb + 1;
    for (let y = it; y < H; y++) {
      const k = y - it, row = y * W;
      if (k < 6) b.fill(C.iceFar, row, row + W);
      else if (k < 14) for (let x = 0; x < W; x++) b[row + x] = bay(x, y) < (k - 5) / 9 ? C.ice : C.iceFar;
      else b.fill(C.ice, row, row + W);
    }
    /* scratches from skates, sparse and still */
    const n = Math.round((W * Math.max(0, H - it)) / 150);
    for (let i = 0; i < n; i++) {
      const x = Math.floor(hash(i, 3, 11) * W), y = it + 3 + Math.floor(hash(i, 5, 11) * Math.max(1, H - it - 3));
      const len = 2 + Math.floor(hash(i, 7, 11) * 3), slope = hash(i, 9, 11) < 0.5 ? 0 : 1;
      for (let k = 0; k < len; k++) {
        const xx = x + k, yy = y + (slope ? k >> 1 : 0), v = s.get(xx, yy);
        if (v === C.ice) s.p(xx, yy, C.scratch); else if (v === C.iceFar) s.p(xx, yy, C.scratchFar);
      }
    }
    /* the lines: the faceoff dots, the blue line, the goal line, the crease
       (the faceoff circles are left out: at this size they cross every puck's path) */
    const fy = L.gy + L.slot - 3;
    for (const sd of [-1, 1]) {
      const fx = gx + sd * Math.round(L.lane * 1.05);
      s.r(fx - 1, fy, 3, 2, C.red); s.hl(fx - 1, fy, 3, C.redHi);
    }
    const by = L.gy + L.point + 9;
    if (by + 3 < H) { s.r(0, by, W, 3, C.blue); s.hl(0, by, W, C.blueHi); }
    s.hl(0, gl, W, C.red);
    crease(s, gx, gl, NH + 10, 8);
    for (let i = 0; i < 14; i++) { const x = gx + Math.round((hash(i, 1, 5) - 0.5) * 2 * (NH + 4)), y = gl + 1 + Math.floor(hash(i, 2, 5) * 5); if (s.get(x, y) === C.crease) s.p(x, y, C.snow); }
    /* the net: the inside, the roof seen from above, posts and crossbar in red */
    for (let y = gl - NT + 1; y < gl; y++) for (let x = gx - NH + 1; x <= gx + NH - 1; x++) b[y * W + x] = netAt(L, x, y);
    const yt = gl - NT - 2, xl = gx - NH - 2, xr = gx + NH + 1;
    for (let k = 1; k <= 5; k++) {
      const y = yt - 1 - k, x0 = xl + k, x1 = xr + 1 - k;
      for (let x = x0; x <= x1; x++) if (k === 5 ? true : ((x + y) & 1) === 0) s.p(x, y, k === 5 ? C.mesh : C.meshSide);
    }
    for (const x of [xl, xr]) { s.vl(x, yt, gl - yt, C.postHi); s.vl(x + 1, yt + 1, gl - yt - 1, C.postLo); }
    s.hl(xl, yt, xr + 2 - xl, C.postHi); s.hl(xl + 1, yt + 1, xr - xl, C.postLo);
    s.hl(xl, yt - 1, xr + 2 - xl, C.ink);
    s.vl(xl - 1, yt, gl - yt, C.ink); s.vl(xr + 2, yt, gl - yt, C.ink);
    s.vl(xl + 2, yt + 2, gl - yt - 2, C.ink); s.vl(xr - 1, yt + 2, gl - yt - 2, C.ink);
    s.hl(xl + 2, yt + 2, xr - xl - 2, C.ink);
    /* what has happened on this sheet so far */
    for (const mk of marks) paintMark(s, L, mk);
    return s;
  }
  /* a mark (rel x, y, kind) takes the next colour down from the ice under it */
  function paintMark(s, L, mk) {
    const x = L.gx + mk[0], y = L.gy + mk[1], v = s.get(x, y);
    if (v === C.ice) s.p(x, y, mk[2] ? C.snowLo : C.scratch);
    else if (v === C.iceFar) s.p(x, y, C.scratchFar);
    else if (v === C.crease) s.p(x, y, C.snow);
  }

  /* ------------------------------------------------------------- pieces */
  function drawPuck(g, x, y) {
    g.p(x - 1, y - 1, C.puckHi); g.p(x, y - 1, C.puck);
    g.p(x - 2, y, C.puckRim); g.r(x - 1, y, 3, 1, C.puck);
    g.r(x - 1, y + 1, 2, 1, C.puck);
  }
  function drawLamp(g, x, y, on) {
    x -= 2;
    if (on) for (let yy = y - 4; yy <= y + 8; yy++) for (let xx = x - 4; xx <= x + 8; xx++) {
      const dx = (xx - x - 2) / 6.5, dy = (yy - y - 2) / 6;
      if (dx * dx + dy * dy > 1 || ((xx + yy) & 1)) continue;
      if (DIM.has(g.get(xx, yy))) g.p(xx, yy, C.halo);
    }
    g.r(x - 1, y - 1, 7, 6, C.ink);
    g.r(x, y, 5, 4, on ? C.lampOn : C.lampOff);
    if (on) g.r(x + 1, y + 1, 3, 2, C.lampCore); else { g.p(x, y, C.lampOffHi); g.p(x + 1, y, C.lampOffHi); g.p(x, y + 1, C.lampOffHi); }
    g.hl(x - 1, y + 5, 7, C.mount);
  }

  /* ------------------------------------------------------------- the game */
  let live = null;
  function create(api) {
    let L = layOut(api.area, api.W, api.H), bg = null;
    let marks = [];
    let clock = 0, saves = 0, goals = 0, nShots = 0, posts = 0;
    let shot = null, skaters = [], puck = null, parts = [], trail = [];
    let G = { state: 'ready', t0: 0 }, lastSave = null, word = null, lamp = null, bulge = null, sparkle = null;
    let nextAt = 0.7, ending = 0, kick = 0, hover = null, queued = null, recent = [];
    const rand = Math.random;
    const pickW = opts => { let s = 0; opts.forEach(o => { s += o[1]; }); let r = rand() * s; for (const o of opts) { if ((r -= o[1]) < 0) return o[0]; } return opts[0][0]; };
    /* two small framed labels in the scene's layer (goals are also said aloud) */
    const label = () => {
      const el = document.createElement('div');
      el.className = 'frame bf-label';
      el.setAttribute('aria-hidden', 'true');
      el.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;color:var(--text);padding:calc(var(--t) * 2) calc(var(--t) * 4);line-height:var(--lh);';
      el.hidden = true;
      api.layer.appendChild(el);
      return el;
    };
    const tally = label(), said = label();

    function params() {
      const d = clamp(nShots / K.ramp, 0, 1), f = a => lerp(a[0], a[1], d);
      return { d, R: f(K.read), T: f(K.flight), W: Math.max(0.17, lerp(K.window[0], K.window[1], Math.pow(d, 0.75))), gap: f(K.gap), tin: f(K.skate), pHigh: f(K.high) };
    }
    function relayout() { L = layOut(api.area, api.W, api.H); bg = null; }
    function addMark(x, y, snow) {
      if (marks.length >= K.marks) return;
      const mk = [Math.round(x), Math.round(y), snow ? 1 : 0];
      marks.push(mk);
      if (bg) paintMark(bg, L, mk);
    }

    /* ------------------------------------------------------------ reset */
    function reset() {
      choosePoses();
      clock = 0; saves = 0; goals = 0; nShots = 0; posts = 0;
      shot = null; skaters = []; puck = null; parts = []; trail = []; marks = [];
      G = { state: 'ready', t0: 0 }; lastSave = null; word = null; lamp = null; bulge = null; sparkle = null;
      nextAt = 0.7; ending = 0; kick = 0; queued = null; recent = [];
      relayout();
    }

    /* ------------------------------------------------------------ saves */
    function trySave(kind) {
      if (ending) return;
      // a press just after a goal that would have been the right save: it was late
      if (word && word.goal && clock - word.t0 < 0.25 && word.need === kind && word.str !== 'Early') word.str = 'Late';
      if (G.state === 'ready') { startSave(kind); return; }
      if (G.state === 'recover' && G.tEnd - clock <= 0.1) G.buffer = kind;
    }
    function startSave(kind) {
      G = { state: 'save', kind, t0: clock, W: shot && !shot.resolved ? shot.W : params().W, sprayed: kind !== 'bfly' };
      lastSave = { kind, t0: clock };
    }
    function isOn(kind) { return G.state === 'save' && G.kind === kind && clock - G.t0 >= K.reach; }
    function stepGoalie() {
      if (G.state === 'save' && !G.sprayed && clock - G.t0 >= K.reach) { G.sprayed = true; spray(); V6.sound.play('pad.save', { gain: 0.7 }); }   // the knees land with the pads flaring
      if (G.state === 'save' && clock - G.t0 >= K.reach + G.W) G = { state: 'recover', kind: G.kind, t0: clock, tEnd: clock + K.rec };
      else if (G.state === 'caught' && clock >= G.tHoldEnd) G = { state: 'recover', kind: G.kind, t0: clock, tEnd: clock + K.rec };
      else if (G.state === 'recover' && clock >= G.tEnd) { const b = G.buffer; G = { state: 'ready', t0: clock }; if (b) startSave(b); }
      else if (G.state === 'beat' && clock >= G.at) G = { state: 'beaten', t0: clock };
    }

    /* ------------------------------------------------------------ shots */
    function makeSkater(x1, y1, hand, tin) {
      const side = x1 < 0 ? -1 : x1 > 0 ? 1 : (hand > 0 ? 1 : -1);
      return {
        x0: x1 + side * 18, y0: (L.H - L.gy) + 32, x1, y1, x2: x1 + side * 74, y2: Math.max(4, y1 - 44),
        hand, side, turn: 0, load: 'low', high: false,
        tStart: clock, tArrive: clock + tin, tLoad: clock + tin + K.set, tRelease: Infinity, exitAt: Infinity,
        stopped: false, lastTrack: null
      };
    }
    function bladeSpot(sk) { return [sk.x1 + (sk.hand > 0 ? PUCK_AT[0] : -1 - PUCK_AT[0]), sk.y1 + PUCK_AT[1]]; }
    function newShot() {
      const p = params(), n = nShots++;
      lamp = null; bulge = null; word = null; trail.length = 0; sparkle = null;
      if (G.state === 'beaten' || G.state === 'beat') G = { state: 'ready', t0: clock };
      let type = 'wrist', tg;
      if (n === 0) tg = 'five'; else if (n === 1) tg = 'hiG'; else if (n === 2) tg = 'hiB';
      else {
        const opts = [['wrist', 1]];
        if (n >= 6) opts.push(['snap', 0.7]);
        if (n >= 9) opts.push(['slap', 0.5]);
        if (n >= 13) opts.push(['one', 0.45]);
        type = pickW(opts);
        const set = type === 'slap' || rand() < p.pHigh ? HIGH : LOW;
        tg = set[Math.floor(rand() * set.length)];
        if (recent[0] === tg && recent[1] === tg) tg = set[(set.indexOf(tg) + 1) % set.length];
      }
      recent.unshift(tg); recent.length = Math.min(recent.length, 2);
      const T0 = TGT[tg];
      let R = p.R, T = p.T, x1, y1, hand = rand() < 0.5 ? 1 : -1, passer = null;
      if (type === 'snap') { R *= 0.62; T *= 0.95; }
      if (type === 'slap') { R *= 1.15; T *= 0.82; }
      if (type === 'slap') { x1 = Math.round([-1.15, -0.45, 0.45, 1.15][Math.floor(rand() * 4)] * L.lane); y1 = L.point; }
      else if (type === 'one') {
        const side = rand() < 0.5 ? -1 : 1;
        x1 = -side * L.lane; y1 = L.slot; hand = side;
        passer = makeSkater(Math.round(side * L.lane * 1.1), L.point, -side, p.tin);
      } else { x1 = [-L.lane, -L.inner, L.inner, L.lane][Math.floor(rand() * 4)]; y1 = L.slot; }
      const sk = makeSkater(x1, y1, hand, p.tin);
      sk.load = T0.h ? (type === 'slap' ? 'slap' : 'high') : 'low';
      sk.high = T0.h > 0; sk.turn = T0.side;
      if (passer) {
        const passT = lerp(0.6, 0.36, p.d);
        passer.load = 'low'; passer.tLoad = passer.tArrive + 0.05; passer.tRelease = passer.tArrive + 0.25;
        passer.exitAt = passer.tRelease + 0.45;
        sk.tLoad = passer.tRelease; sk.tRelease = passer.tRelease + passT;
        R = passT;
      } else sk.tRelease = sk.tLoad + R;
      shot = {
        type, tg, need: T0.need, high: T0.h > 0, post: n >= 5 && tg !== 'five' && rand() < K.post,
        W: p.W, T, R, tRelease: sk.tRelease, tArrive: sk.tRelease + T, tStart: clock,
        S: bladeSpot(sk), A: [T0.x, -1 - T0.h], shooter: sk, passer, rebound: false, resolved: false
      };
      sk.exitAt = shot.tArrive + 0.15;
      skaters = skaters.filter(s => s.exitAt + K.out > clock);
      if (passer) skaters.push(passer);
      skaters.push(sk);
      puck = { mode: 'blade', sk: passer || sk };
    }
    function resolve() {
      shot.resolved = true;
      if (isOn(shot.need)) save();
      else if (shot.post) post();
      else goal();
    }
    function save() {
      saves++;
      api.score(saves);
      const kind = shot.need, A = shot.A;
      V6.sound.play('butterfly.save', { rate: kind === 'glove' ? 1.12 : kind === 'blocker' ? 0.94 : 1 });
      G = { state: 'caught', kind, t0: G.t0, tHit: clock, tHoldEnd: clock + K.hold[kind] };
      api.hitstop(shot.type === 'slap' ? K.stop.slap : K.stop[kind]);
      if (!api.calm) kick = 2;
      nextAt = clock + K.afterSave + params().gap;
      if (kind === 'glove') { puck = { mode: 'held' }; burst(A[0], A[1]); return; }
      if (kind === 'blocker') {
        puck = { mode: 'free', x: A[0], y: -1, h: -1 - A[1], vx: -95 - rand() * 30, vy: 34 + rand() * 16, vh: 20, t0: clock };
        burst(A[0], A[1]);
        return;
      }
      /* the butterfly: the puck dies on the pads in a puff of snow */
      puff(A[0]);
      if (!shot.rebound && nShots >= 18 && rand() < K.rebound) { rebound(); return; }
      puck = { mode: 'pads', x: A[0], t0: clock };
    }
    /* the puck comes off the pads to the shooter, who has followed his shot in */
    function rebound() {
      const sk = shot.shooter, p = params();
      const tg = rand() < 0.8 ? HIGH[rand() < 0.5 ? 0 : 1] : LOW[Math.floor(rand() * 3)];
      const T0 = TGT[tg], slide = 0.32, spot = shot.S;
      puck = { mode: 'slide', from: [shot.A[0], -2], to: spot, t0: clock, t1: clock + slide };
      sk.tLoad = clock + 0.05; sk.load = T0.h ? 'high' : 'low'; sk.high = T0.h > 0; sk.turn = T0.side;
      sk.tRelease = clock + slide + 0.1;
      const T = p.T * 0.9;
      shot = {
        type: 'rebound', tg, need: T0.need, high: T0.h > 0, post: false, W: p.W, T, R: slide + 0.05,
        tRelease: sk.tRelease, tArrive: sk.tRelease + T, tStart: clock,
        S: spot, A: [T0.x, -1 - T0.h], shooter: sk, passer: null, rebound: true, resolved: false
      };
      sk.exitAt = shot.tArrive + 0.15;
      nextAt = Infinity;
    }
    function goal() {
      goals++;
      V6.sound.play('butterfly.goal');
      const need = shot.need, T0 = TGT[shot.tg];
      let why = WHERE[shot.tg];
      if (lastSave && lastSave.kind === need && lastSave.t0 >= shot.tStart) why = clock - lastSave.t0 < K.reach ? 'Late' : 'Early';
      word = { str: why, t0: clock, goal: true, need };
      puck = { mode: 'in', from: shot.A, to: T0.net, t0: clock, t1: clock + 0.08 };
      bulge = { x: T0.net[0], y: T0.net[1], t0: clock + 0.08 };
      lamp = { t0: clock + 0.08 };
      api.shake(2, 200);
      G = { state: 'beat', at: clock + 0.12, prev: G };
      api.say('Goal, ' + why.toLowerCase() + '. ' + goals + ' of ' + K.goals + '.');
      if (goals >= K.goals) ending = clock + K.afterGoal;
      else nextAt = clock + K.afterGoal;
    }
    /* off the post: no goal, no save */
    function post() {
      posts++;
      V6.sound.play('butterfly.post');
      const T0 = TGT[shot.tg], sd = T0.side >= 0 ? 1 : -1, A = shot.A;
      const px = sd * (L.NH + 1);
      puck = { mode: 'toPost', from: A, to: [px, A[1] - 1], t0: clock, t1: clock + 0.05, sd };
      word = { str: 'Off the post', t0: clock };
      nextAt = clock + K.afterPost + params().gap;
    }
    function finish() {
      const shots = saves + goals;
      const pct = shots ? (saves / shots).toFixed(3).replace(/^0/, '') : '.000';
      const note = 'Three goals against. ' + saves + (saves === 1 ? ' save on ' : ' saves on ') + shots + (shots === 1 ? ' shot' : ' shots') + ', a save percentage of ' + pct + '.';
      api.over({ score: saves, note });
    }

    /* ------------------------------------------------------------ bits */
    /* snow off the pad ends when the knees hit the ice (every butterfly), and
       a smaller puff where the puck meets the pads */
    function spray() {
      for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) addMark(sd * (13 + Math.floor(rand() * 4)), -1 + Math.floor(rand() * 3), true);
      if (api.calm) return;
      for (const sd of [-1, 1]) for (let i = 0; i < 7; i++) parts.push({ x: sd * (13 + rand() * 3), y: -2 - rand() * 2, vx: sd * (30 + rand() * 55), vy: -(25 + rand() * 55), g: 320, t0: clock, life: 0.24 + rand() * 0.16, c: rand() < 0.55 ? C.snow : C.snowGrey });
    }
    function puff(x) {
      if (api.calm) return;
      for (let i = 0; i < 5; i++) parts.push({ x: x - 2 + rand() * 4, y: -4, vx: (rand() - 0.5) * 60, vy: -(40 + rand() * 40), g: 300, t0: clock, life: 0.18 + rand() * 0.1, c: rand() < 0.5 ? C.snow : C.snowGrey });
    }
    function stopSnow(sk) {
      for (let i = 0; i < 5; i++) addMark(sk.x1 - 6 + Math.floor(rand() * 12), sk.y1 - 1 + Math.floor(rand() * 2), true);
      if (api.calm) return;
      for (let i = 0; i < 6; i++) { const sd = rand() < 0.5 ? -1 : 1; parts.push({ x: sk.x1 + sd * (3 + rand() * 3), y: sk.y1 - 1, vx: sd * (20 + rand() * 40), vy: -(15 + rand() * 30), g: 260, t0: clock, life: 0.2 + rand() * 0.12, c: rand() < 0.5 ? C.snow : C.snowLo }); }
    }
    function burst(x, y) { if (!api.calm) sparkle = { x, y, t0: clock }; }

    /* ------------------------------------------------------------ update */
    function update(dt) {
      clock += dt;
      const inp = api.input;
      if (inp.pressed('right')) trySave('glove');
      if (inp.pressed('left')) trySave('blocker');
      if (inp.pressed('down')) trySave('bfly');
      if (queued) { trySave(queued); queued = null; }
      stepGoalie();
      if (!shot || shot.resolved) { if (!ending && clock >= nextAt) newShot(); }
      if (shot && !shot.resolved && clock >= shot.tArrive) resolve();
      stepSkaters();
      stepPuck(dt);
      for (const q of parts) { q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
      parts = parts.filter(q => clock - q.t0 < q.life);
      if (kick > 0) kick--;
      if (ending && clock >= ending) { ending = 0; finish(); }
    }
    function stepSkaters() {
      for (const sk of skaters) {
        if (!sk.stopped && clock >= sk.tArrive) { sk.stopped = true; stopSnow(sk); }
        const pos = skPos(sk);
        if (pos && pos.moving && !pos.out) {
          const tx = Math.round(pos.x), ty = Math.round(pos.y);
          if (!sk.lastTrack || Math.abs(tx - sk.lastTrack[0]) + Math.abs(ty - sk.lastTrack[1]) >= 5) {
            sk.lastTrack = [tx, ty];
            addMark(tx - 4, ty - 1, false); addMark(tx + 3, ty - 1, false);
          }
        }
      }
      skaters = skaters.filter(sk => clock < sk.exitAt + K.out);
    }
    function stepPuck(dt) {
      if (!puck) return;
      if (puck.mode === 'blade' && shot && puck.sk === shot.passer && clock >= shot.passer.tRelease) {
        puck = { mode: 'pass', from: bladeSpot(shot.passer), to: shot.S, t0: shot.passer.tRelease, t1: shot.tRelease };
        V6.sound.play('butterfly.shot', { gain: 0.5, rate: 1.19 });   // the pass, softer
      }
      if ((puck.mode === 'blade' || puck.mode === 'pass' || puck.mode === 'slide') && shot && !shot.resolved && clock >= shot.tRelease) { puck = { mode: 'flight' }; V6.sound.play('butterfly.shot', { rate: shot.type === 'slap' ? 0.84 : 1 }); }
      if (puck.mode === 'in' && clock >= puck.t1) puck = { mode: 'net', t0: clock };
      if (puck.mode === 'toPost' && clock >= puck.t1) {
        const sd = puck.sd;
        puck = { mode: 'free', x: puck.to[0], y: -1, h: -1 - puck.to[1], vx: sd * (60 + rand() * 30), vy: 60 + rand() * 30, vh: 25, t0: clock };
        burst(puck.x, -1 - puck.h);
      }
      if (puck.mode === 'free') {
        const q = puck;
        q.vh -= 420 * dt; q.h += q.vh * dt;
        if (q.h <= 0) { q.h = 0; q.vh = Math.abs(q.vh) > 30 ? -q.vh * 0.35 : 0; q.vx *= 0.92; q.vy *= 0.92; }
        q.x += q.vx * dt; q.y += q.vy * dt;
        const ax = L.gx + q.x, ay = L.gy + q.y;
        if (ax < -6 || ax > L.W + 6 || ay > L.H + 6 || clock - q.t0 > 1.6) puck = null;
      }
      const pp = puck ? puckPos() : null;
      if (pp && (puck.mode === 'flight' || puck.mode === 'pass' || puck.mode === 'slide' || puck.mode === 'free' || puck.mode === 'in')) {
        trail.push([Math.round(pp.x), Math.round(pp.y - pp.h)]);
        if (trail.length > 12) trail.shift();
      } else trail.length = 0;
    }

    /* ------------------------------------------------------------ where things are */
    function skPos(sk) {
      const t = clock;
      if (t < sk.tStart) return null;
      if (t < sk.tArrive) {
        if (api.calm) return null;
        const u = (t - sk.tStart) / (sk.tArrive - sk.tStart), e = 1 - (1 - u) * (1 - u);
        return { x: lerp(sk.x0, sk.x1, e), y: lerp(sk.y0, sk.y1, e), moving: true };
      }
      if (t < sk.exitAt) return { x: sk.x1, y: sk.y1, moving: false };
      const u = (t - sk.exitAt) / K.out;
      if (u >= 1 || api.calm) return null;
      return { x: lerp(sk.x1, sk.x2, u * u), y: lerp(sk.y1, sk.y2, u * u), moving: true, out: true };
    }
    function skName(sk, pos) {
      const t = clock;
      if (pos.moving) return SKATE[Math.floor((t - sk.tStart) / K.stride) & 3];
      if (t < sk.tLoad) return 'set';
      if (t < sk.tRelease) return sk.load;
      if (t < sk.tRelease + K.rel) return 'release';
      return sk.high ? 'followHigh' : 'followLow';
    }
    /** the puck: rel x, ground y, height h, behind (drawn behind him) */
    function puckPos() {
      const p = puck, t = clock;
      switch (p.mode) {
        case 'blade': {
          const sk = p.sk, pos = skPos(sk);
          if (!pos) return null;
          return { x: pos.x + (sk.hand > 0 ? PUCK_AT[0] : -1 - PUCK_AT[0]), y: pos.y + PUCK_AT[1], h: 0 };
        }
        case 'pass': case 'slide': {
          const u = clamp((t - p.t0) / Math.max(0.01, p.t1 - p.t0), 0, 1), e = p.mode === 'slide' ? 1 - (1 - u) * (1 - u) : u;
          return { x: lerp(p.from[0], p.to[0], e), y: lerp(p.from[1], p.to[1], e), h: 0 };
        }
        case 'flight': {
          const s = shot, u = clamp((t - s.tRelease) / s.T, 0, 1);
          const gy = lerp(s.S[1], -1, 1 - Math.pow(1 - u, 1.3));
          const H = -1 - s.A[1];
          return { x: lerp(s.S[0], s.A[0], u), y: gy, h: H * (1 - Math.pow(1 - u, 1.6)) };
        }
        case 'in': {        // from his plane into the net (screen y, no height)
          const u = clamp((t - p.t0) / (p.t1 - p.t0), 0, 1);
          return { x: lerp(p.from[0], p.to[0], u), y: lerp(p.from[1], p.to[1], u), h: 0, behind: u > 0.3 };
        }
        case 'net': {       // in the net, then down to its floor
          const n = TGT[shot.tg].net, drop = clamp((t - p.t0 - 0.45) / 0.15, 0, 1);
          return { x: n[0], y: Math.round(lerp(n[1], -8, drop)), h: 0, behind: true };
        }
        case 'toPost': {
          const u = clamp((t - p.t0) / (p.t1 - p.t0), 0, 1);
          return { x: lerp(p.from[0], p.to[0], u), y: -1, h: -1 - lerp(p.from[1], p.to[1], u) };
        }
        case 'free': return { x: p.x, y: p.y, h: p.h };
        case 'pads': return t - p.t0 < 0.2 ? { x: p.x, y: -2, h: 0 } : null;
        default: return null;
      }
    }

    /* ------------------------------------------------------------ his pose */
    function goaliePose(breathT) {
      const calm = api.calm, e = clock - G.t0;
      const st = G.state === 'beat' ? (G.prev || { state: 'ready' }).state : G.state;
      const kind = G.state === 'beat' ? (G.prev || {}).kind : G.kind;
      const ph = G.state === 'beat' ? G.prev : G;
      if (st === 'save' || st === 'caught' || st === 'recover') {
        const ee = st === 'caught' ? clock - ph.tHit : clock - ph.t0;
        if (kind === 'glove') return { a: 'glove', f: st === 'save' ? 0 : st === 'caught' ? (ee < 0.08 && !calm ? 1 : 2) : 3 };
        if (kind === 'blocker') {
          const a = POSE.blocker || 'ready', n = msOf(a).length;
          if (a === 'ready') return { a, f: 0 };
          return { a, f: st === 'save' ? 0 : st === 'caught' ? (ee < 0.08 && !calm ? Math.min(1, n - 1) : Math.min(2, n - 1)) : n - 1 };
        }
        if (st === 'save') return { a: 'butterfly', f: calm ? 3 : ee < 0.025 ? 0 : ee < 0.05 ? 1 : ee < 0.11 ? 2 : 3 };
        if (st === 'caught') return { a: 'butterfly', f: 3 };
        return { a: 'butterfly', f: calm ? 5 : ee < 0.12 ? 4 : 5 };
      }
      if (st === 'beaten') {
        if (!POSE.beaten) return { a: 'ready', f: 0 };
        const ms = msOf(POSE.beaten);
        if (calm) return { a: POSE.beaten, f: ms.length - 1 };
        let k = 0, acc = 0;
        while (k < ms.length - 1 && e >= acc + ms[k]) { acc += ms[k]; k++; }
        return { a: POSE.beaten, f: k };
      }
      return { a: 'ready', f: calm ? 0 : Math.floor(breathT / 0.3) & 1 };
    }

    /* ------------------------------------------------------------ draw */
    function draw(g, t, mode) {
      if (L.W !== g.W || L.H !== g.H) relayout();
      if (!bg) bg = buildBg(L, marks);
      const calm = api.calm;
      const sx = api.sx, sy = api.sy + (kick > 0 && !calm ? 1 : 0);
      g.buf.set(bg.buf);
      if (sx || sy) g.blit(bg, sx, sy);      // the edge a shake uncovers keeps the still rink
      g.push(sx, sy);
      const gx = L.gx, gy = L.gy;
      /* the goal light */
      const lit = lamp && clock >= lamp.t0;
      const flashOn = lit && (calm || mode !== 'play' || clock - lamp.t0 > 1.2 || (Math.floor((clock - lamp.t0) / 0.2) & 1) === 0);
      drawLamp(g, L.lamp.x, L.lamp.y, !!flashOn);
      /* a goal: the net stretched round the puck */
      if (bulge && clock >= bulge.t0) {
        const e = clock - bulge.t0, a = calm || mode !== 'play' ? 0.5 : e < 0.06 ? 0.5 + e / 0.12 : Math.max(0.5, 1 - (e - 0.06) * 1.4);
        const cx = gx + bulge.x, cy = gy + bulge.y, R = 6;
        for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) {
          if (x <= gx - L.NH || x >= gx + L.NH || y <= L.gl - L.NT || y >= L.gl) continue;
          const dx = x - cx, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy);
          if (d > R) continue;
          const k = 1 - a * 0.6 * (1 - d / R);
          g.p(x, y, netAt(L, Math.round(cx + dx * k), Math.round(cy + dy * k)));
        }
      }
      const pp = puck ? puckPos() : null;
      if (pp && pp.behind) drawPuck(g, gx + Math.round(pp.x), gy + Math.round(pp.y));
      /* Leonardo */
      const gp = goaliePose(mode === 'play' ? clock : t);
      if (V6.leo && V6.leo.pose) V6.leo.pose(g, gx, gy, { outfit: 'rink', action: gp.a, frame: gp.f, shadow: true });
      else { g.r(gx - 8, gy - 30, 16, 30, C.ink); }
      /* ice spray and snow */
      for (const q of parts) g.p(gx + Math.round(q.x), gy + Math.round(q.y), q.c);
      /* the puck in front of him, its shadow and its trail */
      if (pp && !pp.behind) {
        const x = gx + Math.round(pp.x), y = gy + Math.round(pp.y), h = Math.round(pp.h);
        if (h >= 2) g.remap(x - 2, y + 1, 4, 1, DARK);
        for (let k = 3; k >= 0; k--) {           // Super Blood Hockey's stepped trail, lighter
          const tp = trail[trail.length - 3 - k * 3];
          if (!tp) continue;
          const tx = tp[0] + gx, ty = tp[1] + gy;
          if (Math.abs(tx - x) + Math.abs(ty - (y - h)) < 3) continue;
          g.r(tx - 1, ty, 2, 2, C.trail[k]);
        }
        drawPuck(g, x, y - h);
      }
      /* the shooters, far to near */
      const order = skaters.map(sk => ({ sk, pos: skPos(sk) })).filter(o => o.pos).sort((a, b) => a.pos.y - b.pos.y);
      for (const o of order) {
        const sk = o.sk, x = gx + Math.round(o.pos.x), y = gy + Math.round(o.pos.y);
        const name = skName(sk, o.pos);
        g.remap(x - 6, y - 1, 12, 1, DARK); g.remap(x - 5, y, 10, 1, DARK);
        g.spr(skaterSprite(name, sk.hand, LOADS[name] ? sk.turn : 0), x, y);
      }
      /* the glove snapping shut, the blocker, the post: a 2-frame spark */
      if (sparkle && !calm) {          // four ticks outside the glove or blocker, then four corners
        const e = clock - sparkle.t0, x = gx + Math.round(sparkle.x), y = gy + Math.round(sparkle.y);
        if (e < 0.06) { g.vl(x, y - 6, 2, C.spark); g.vl(x, y + 5, 2, C.spark); g.hl(x - 6, y, 2, C.spark); g.hl(x + 5, y, 2, C.spark); }
        else if (e < 0.12) { g.p(x - 5, y - 5, C.sparkWarm); g.p(x + 5, y - 5, C.spark); g.p(x - 5, y + 5, C.spark); g.p(x + 5, y + 5, C.sparkWarm); }
      }
      g.pop();
      hud(g, t, mode);
    }
    /* text is HTML in the Crease font (BUILD.md): the goals against at the top
       left of the play, and one word by the net when a goal goes in */
    function hud(g, t, mode) {
      const a = L.area, px = V6.stage.px || 1, dpr = V6.stage.dpr || 1;
      const snap = v => Math.round(v * dpr) / dpr + 'px';
      const goalsText = 'Goals ' + goals + ' of ' + K.goals;
      if (tally.textContent !== goalsText) tally.textContent = goalsText;
      tally.hidden = mode === 'title';
      const tl = snap((a.x + 2) * px), tt = snap((a.y + 2) * px);
      if (tally.style.left !== tl) tally.style.left = tl;
      if (tally.style.top !== tt) tally.style.top = tt;
      const showWord = !!(word && clock - word.t0 < 1.1);
      if (showWord) {
        if (said.textContent !== word.str) said.textContent = word.str;
        said.hidden = false;
        const w = said.offsetWidth / px, h = said.offsetHeight / px;
        let x, y;
        if (L.gl - L.NT - 3 - h >= a.y + 1) { x = L.gx - w / 2; y = L.gl - L.NT - 4 - h; }
        else { x = Math.min(L.gx + L.NH + 5, a.x + a.w - w - 2); y = L.boardsTop + 2; }
        const tr = a.x + 2 + tally.offsetWidth / px, tb = a.y + 2 + tally.offsetHeight / px;
        if (x < tr + 2 && y < tb + 1) x = Math.min(tr + 2, a.x + a.w - w - 1);     // beside the goals on a narrow stage
        said.style.left = snap(x * px); said.style.top = snap(y * px);
      } else said.hidden = true;
      /* where a click would save: brackets round that part of the net */
      if (hover && mode === 'play' && V6.hot && V6.hot.brackets) {
        const z = zoneAt(hover.x, hover.y), gx = L.gx, top = L.gl - L.NT + 1;
        const r = z === 'blocker' ? [gx - L.NH + 1, top, L.NH - 4, L.split - top]
          : z === 'glove' ? [gx + 4, top, L.NH - 4, L.split - top] : [gx - L.NH + 1, L.split, 2 * L.NH - 1, L.gy - L.split + 1];
        V6.hot.brackets(g, r[0], r[1], r[2], r[3], t, { still: api.calm });
      }
    }
    function zoneAt(x, y) { return y >= L.split ? 'bfly' : x < L.gx ? 'blocker' : 'glove'; }

    const game = {
      reset, update, draw,
      pointer(e) {
        if (e.type === 'leave') { hover = null; return; }
        if (e.ui) { hover = null; return; }
        hover = { x: e.x, y: e.y };
        if (e.type === 'down') queued = zoneAt(e.x, e.y);
      },
      resize() { relayout(); },
      // the windows leave the net in view, or at least him
      clear: () => [{ x: L.gx - L.NH - 3, y: L.gl - L.NT - 3, w: 2 * L.NH + 6, h: L.NT + 12 }, { x: L.gx - 19, y: L.gl - L.NT - 3, w: 38, h: L.NT + 12 }],
      probe() {
        return {
          clock, saves, goals, posts, shots: nShots, goalie: G.state, kind: G.kind || null, mode: api.mode(), word: word ? word.str : null,
          shot: shot && !shot.resolved ? { id: nShots + (shot.rebound ? 'r' : ''), type: shot.type, tg: shot.tg, need: shot.need, high: shot.high, post: shot.post, rebound: shot.rebound, toRelease: shot.tRelease - clock, eta: shot.tArrive - clock, W: shot.W, T: shot.T, R: shot.R } : null,
          reach: K.reach, layout: { gx: L.gx, gy: L.gy, gl: L.gl, W: L.W, H: L.H, area: L.area, split: L.split, NH: L.NH, NT: L.NT }, poses: Object.assign({}, POSE), marks: marks.length
        };
      }
    };
    live = game;
    return game;
  }

  /* ------------------------------------------------------------ preview
     A small loop for the games to choose from (about 60 x 45, any size): a
     glove save, then a butterfly save. Motion off: the butterfly, held. */
  const PV = { key: '', s: null };
  const feet = h => (h < 40 ? 2 : 5);   // px from his skates to the picture's edge: in a low one, less, so his mask stays in
  function previewBg(w, h) {
    const key = w + 'x' + h;
    if (PV.key === key) return PV.s;
    const s = new V6.Surface(w, h);
    const gx = w >> 1, gy = h - feet(h), gl = gy - 4, NH = Math.min(21, (w >> 1) - 5), NT = 24;
    s.clear(C.arena);
    const bt = gl - 16, bb = gl - 6;
    for (let y = bt - 4; y > -3; y -= 5) { s.hl(0, y, w, C.seat); for (let x = (y * 3) & 3; x < w - 1; x += 4) if (hash(x, y, 7) < 0.3) s.r(x, y - 2, 2, 2, C.crowd[1]); }
    s.r(0, bt, w, bb - bt + 1, C.board); s.hl(0, bt, w, C.cap); s.hl(0, bt + 1, w, C.capLo);
    s.r(0, bb - 1, w, 2, C.kick);
    for (let y = bb + 1; y < h; y++) s.hl(0, y, w, y - bb < 4 ? C.iceFar : C.ice);
    s.hl(0, gl, w, C.red);
    crease(s, gx, gl, NH + 8, 4);
    for (let y = gl - NT + 1; y < gl; y++) for (let x = gx - NH + 1; x <= gx + NH - 1; x++) {
      const back = x >= gx - NH + 3 && x <= gx + NH - 3;
      s.p(x, y, y >= gl - 2 ? C.netFloor : !back ? (((x + y) & 1) === 0 ? C.meshSide : C.netIn) : (((x - gx + y) & 3) === 0 || ((x - gx - y) & 3) === 0) ? C.mesh : C.netIn);
    }
    const yt = gl - NT - 2, xl = gx - NH - 2, xr = gx + NH + 1;
    for (const x of [xl, xr]) { s.vl(x, yt, gl - yt, C.postHi); s.vl(x + 1, yt + 1, gl - yt - 1, C.postLo); }
    s.hl(xl, yt, xr + 2 - xl, C.postHi); s.hl(xl + 1, yt + 1, xr - xl, C.postLo);
    s.hl(xl, yt - 1, xr + 2 - xl, C.ink); s.vl(xl - 1, yt, gl - yt, C.ink); s.vl(xr + 2, yt, gl - yt, C.ink);
    s.vl(xl + 2, yt + 2, gl - yt - 2, C.ink); s.vl(xr - 1, yt + 2, gl - yt - 2, C.ink); s.hl(xl + 2, yt + 2, xr - xl - 2, C.ink);
    PV.key = key; PV.s = s;
    return s;
  }
  function preview(g, x, y, w, h, t) {
    w = Math.max(8, Math.floor(w)); h = Math.max(8, Math.floor(h));
    g.blit(previewBg(w, h), x, y);
    const gx = x + (w >> 1), gy = y + h - feet(h);
    const still = !V6.motion;
    const P = 3.2, u = still ? 2.6 : ((t % P) + P) % P;
    let a = 'ready', f = Math.floor(u / 0.3) & 1, pk = null, trailPts = [];
    if (!aimed) choosePoses();
    const glove = [gx + TGT.hiG.x, gy - 1 - TGT.hiG.h], pad = [gx - 11, gy - 2], lift = TGT.hiG.h;
    const flyTo = (from, to, k, up) => [Math.round(lerp(from[0], to[0], k)), Math.round(lerp(from[1], to[1], 1 - Math.pow(1 - k, 1.3)) - up * (1 - Math.pow(1 - k, 1.6)))];
    if (u >= 0.6 && u < 1.05) {
      const from = [x + w - 4, y + h - 2], k = (u - 0.6) / 0.45;
      pk = flyTo(from, [glove[0], gy - 1], k, lift);
      for (let j = 1; j <= 3; j++) trailPts.push(flyTo(from, [glove[0], gy - 1], Math.max(0, k - j * 0.07), lift));
      if (u > 1.0) { a = 'glove'; f = 0; }
    } else if (u >= 1.05 && u < 1.95) { a = 'glove'; f = u < 1.13 ? 1 : u < 1.6 ? 2 : u < 1.72 ? 3 : 0; if (u >= 1.72) a = 'ready'; }
    else if (u >= 1.95 && u < 2.36) {
      const from = [x + 4, y + h - 2], k = (u - 1.95) / 0.41;
      pk = flyTo(from, pad, k, 0);
      for (let j = 1; j <= 3; j++) trailPts.push(flyTo(from, pad, Math.max(0, k - j * 0.07), 0));
      if (u >= 2.2) { a = 'butterfly'; f = u < 2.23 ? 0 : u < 2.26 ? 1 : u < 2.32 ? 2 : 3; }
    } else if (u >= 2.36 && u < 3.0) { a = 'butterfly'; f = still ? 3 : u < 2.8 ? 3 : u < 2.92 ? 4 : 5; }
    if (V6.leo && V6.leo.pose) V6.leo.pose(g, gx, gy, { outfit: 'rink', action: a, frame: f, shadow: true });
    if (pk) {
      trailPts.forEach((q, j) => { if (Math.abs(q[0] - pk[0]) + Math.abs(q[1] - pk[1]) >= 2) g.r(q[0] - 1, q[1], 2, 2, C.trail[Math.min(3, j + 1)]); });
      drawPuck(g, pk[0], pk[1]);
    }
  }

  /* a small icon: the net with a puck in it */
  const ICON = {
    rows: [
      '................',
      '................',
      '.oooooooooooooo.',
      '.oHHHHHHHHHHHHo.',
      '.oHrrrrrrrrrHro.',
      '.oHrooooooooHro.',
      '.oHro.m.m.moHro.',
      '.oHrom.m.m.oHro.',
      '.oHro.m.m.moHro.',
      '.oHrom.mkk.oHro.',
      '.oHro.kkkkmoHro.',
      '.oHrom.mkk.oHro.',
      '.oHroiiiiiioHro.',
      'iiiiiiiiiiiiiiii',
      '................',
      '................'
    ],
    pal: { o: INK, H: FL[3], r: FL[1], m: SL[8], k: SL[0], i: SL[8] }
  };

  V6.games.define('butterfly', {
    title: 'Butterfly',
    order: 5,
    line: 'Stop each shot as it arrives: glove high on the right, blocker high on the left, butterfly for anything low. If the blade comes up in the wind-up, it\'s going high.',
    keys: [['→', 'Glove, high right'], ['←', 'Blocker, high left'], ['↓', 'Butterfly, low'], ['Click', 'That side of the net']],
    touch: { left: 'Blocker', right: 'Glove', down: 'Butterfly' },
    scoreLabel: 'Saves',
    format: n => String(n),
    /* twice-as-large pixels whenever the window still holds the rink at that
       size (140 x 100 of them, or 92 x 140 on a screen held upright), so he
       reads large */
    zoom: (vw, vh) => {
      const dpr = window.devicePixelRatio || 1;
      const sdev = Math.max(2, Math.floor(Math.sqrt((vw * dpr) * (vh * dpr) / 64000)));
      const px = (sdev / dpr) * 2, w = vw / px, h = vh / px;
      return (w >= 140 && h >= 100) || (w >= 92 && h >= 140) ? 2 : 1;
    },
    icon: ICON,
    preview,
    create,
    probe: () => (live ? live.probe() : null),
    /* testing: every shooter pose in a row, both stick sides (dev sheets) */
    sheet(g, x, y) {
      Object.keys(SKP).forEach((name, i) => [1, -1].forEach((hand, j) => {
        const turn = LOADS[name] ? hand : 0;
        g.spr(skaterSprite(name, hand, turn), x + 14 + i * 24, y + 40 + j * 46);
      }));
    }
  });
})();
