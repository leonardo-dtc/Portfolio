'use strict';
/* v6 · night-rules.js: the rules of Night Shift (rounds twelve and thirteen). Pure: no page, no drawing, no sound, no clock of its own.
   V6.night.rules. The same seed and the same presses give the same night, to the step. The rules in plain words, every number and
   why it is what it is: notes/round-twelve/night.md, and what changed since: notes/round-thirteen/plan.md. The simulated players: notes/round-thirteen/night-sim.mjs.
   Change a number in K, MAIN or CURVE only together with a run of those players.

   ==== 1. A NIGHT
     const N = V6.night.rules.night({ seed: 7 });                                    the main night
     const N = rules.night({ seed, levels: { backup: 10, brace: 0, case: 20, resurfacer: 5 }, mods: { cold: true } });      a custom one, dials 0 to 20
       mods: dark (the flashlight doesn't work) · cold (the fire burns twice as fast) · deaf (for the game: play no sound; the rules don't change)
             easy ("Longer warnings") · once ("Press once instead of holding")
     const T = rules.tutorial({ seed, mods });      the same thing with a script in it: section 5. Everything below works on it.
     N.press(what, value)      a hand does something, whenever it happens. Section 2.
     const ev = N.step(1 / 60)      one step; gives back what happened since the step before, presses included: a list of { name, t, ... }. Section 4.
                                    Use it before the next step (the list is used again). Always step by K.STEP; to pause, don't step.
     N.S                       the state. Read it, never write it. Section 3.
     N.near(id)                0 .. 1 how close that one is to getting you, as far as you may know it: 0 for the Brace and the Backup unless you stand where they come in, and
                               the same number all the time for the Case once it is loose.   N.dread()  0 .. 1 all of them together: the drone. It gives neither of those two away.
     N.hears(id)               may anything of this one be heard now? The Brace only at the door, the Backup only at the window, and never from under the tablet. The other two: always.
     N.loud(id)                0 .. 1 how loud it is where you stand, right now, the storm and the tablet's hiss counted in. For "Visual cues", too: a mark at
                               SIDE[id] ('left' 'right' 'front' 'back'), as strong as this; S[id].last > 0 makes it the urgent one. The Brace
                               and the Backup are 0 unless N.hears(id); there they are loud. The loose Case: only for a second after each of its small sounds.
     N.does()                  what "use" would do here and now: 'door' | 'shutters' | 'log' | 'bellows' | 'wind' | null
     rules.time(t)             { h, m, text, face } of a moment of the night (t in s; below 0 it is still before midnight). It is only ever told by the hour: '3 a.m.', on a clock '3 AM'

   ==== 2. WHAT A PLAYER CAN DO        N.press(what, value)
     'go', 'left' | 'right' | 'up' | 'down'          an edge of the picture, or an arrow key: left the door, right the window, up the fire, down back to the
                                                     middle (in the middle down does nothing). A walk can be turned round at any point.
     'go', 'door' | 'window' | 'fire' | 'middle'     the same by name
     'use', true | false       true when it goes down, false when it comes up. At a place it holds the thing there. With the tablet up and the Cabin camera on it
                               winds the metronome. In the last steps of a walk it counts from the moment you arrive. With mods.once only true matters: it
                               takes hold, and again lets go (or it is over by itself).
     'beam', true | false      the flashlight. It shows the path, or the snow in front of the window, and with somebody right there it's over at once. "use" goes before it. (Held with mods.once, too: give true and false
                               from a key that toggles.)
     'tablet', true | false | undefined (the other one)          up or down. Asked for at a place or on a walk, he goes back to the middle first, and it comes up
                               when he is there; any other walk calls that off.
     'cam', 'pond' | 'path' | 'lab' | 'roof' | 'cabin'  or  1 | -1  the next, the one before. (Changing it stops the winding.)
     While your hands hold something (or the tablet is on its way down) you can't walk: a direction, or the tablet, asked for then happens if they are free
     within K.buffer s. With mods.once, walking lets go. (An edge of the picture puts the tablet down and walks: that's night-game.js's 'tablet', false and 'go'.)

   ==== 3. THE STATE        N.S
     t, len (s)   hour 0 .. 5   part 0 .. 1 of the hour   storm 0 .. 1 (rises at 5 a.m.)   hush: true in a quiet stretch
     clock    { h: -1 .. 6, m: 0 .. 59, text: '3 a.m.', face: '3 AM' }: 11 PM in the tutorial, 6 AM when it's won. m is for nobody to see
     over     null | { won, by, why, at, t, hour }        at: where you were: 'middle' 'door' 'window' 'fire'
     you      at: 'middle' | 'door' | 'window' | 'fire', or null on the way
              spot, p     the place this walk belongs to, and how far out there you are, 0 (the middle) .. 1 (there): the camera's path. goal: where to.
              hold: null | 'door' | 'shutters' | 'log' | 'bellows' | 'wind'    held: for how long    done 0 .. 1 of a log
              beam: the light is on    open 0 .. 1: how far the door stands open. Its latch is broken, so it's 1 unless you hold it shut
     tablet   up (it can be read)   k 0 .. 1 how far it has risen   cam   charge 0 .. 1   dead: s until it works again   black: up, with nothing on it
     fire 0 .. 1    K.stone is where a fire is low    wound 0 .. 1    bpm    swing -1 .. 1 the pendulum (0 when it has stopped)
     backup   place 'net' 'ice' 'snow' 'glass'       brace   place 'stand' 'floor' 'path' 'door'        resurfacer   place 'rink' 'roof' 'chimney'
              each: i (0 is home), there (at the last place), since: s in this place, wait: s left before it comes nearer (so since / (since + wait) is how far along the
              path it is), held, need (s), lit 0 .. 1 of the light it takes to send it back, isLit, level (its speed in this hour, 1 to 21; it isn't the
              dial), pose (the name of the figure's pose there). On Path the Brace stands still for K.shy.brace s from when that camera first shows it there
     backup, resurfacer    last: s left of its last chance (0: none), lastOf, bold (only the Resurfacer: how many last chances it has had without being sent off before one. Each leaves you less time to spare)
     brace    ready: it will come in behind you if you arrive at the window or the fire (nothing tells you when; that it's there you only hear at the door)
     case     place 'shut' | 'loose'      strings 0 .. 4 of them gone (they snap before the lid opens)       out 0 .. 1 while it climbs off the table, then 1
              hide: null | 'cabin' | 'lab' | 'path' | 'roof' | 'pond': the camera it hides on       watched: that camera shows it right now
              (there is false and last is 0 for good, so code that asks all four gets an answer)
     sees     what the tablet shows right now: { backup, brace, resurfacer, case } true or false. The Path camera shows the Brace on the path and at the door.
     scare    null | 'knock' | 'creak'      a small one is on now: only ever a sound from the walls. The pictures never show anybody who isn't there
     lesson   null, or the tutorial's step: section 5

   ==== 4. WHAT HAPPENS        (events; near 0 .. 1 is how close the sound is)
     the night     hour { hour }   storm   hush { on }   won   caught { id, why, at }
     you           go { from, to, secs }   there { place }   hold { what, on, there: it pushes back }   beam { on, place }
     the fire      snow { by }  the Resurfacer dropped some of its snow down the chimney from the roof: a hiss, and lower flames
                   log { what: 'start' | 'on' | 'drop' | 'full' }   fire { what: 'low' | 'high' | 'out' }      K.stone passed, down or up; the last ember
     the case      tick { tock, bpm, wound }   wind { on }   wound (full)   kick { by }  it kicks inside its lid, and the metronome jumps and loses that much
                   slow (under K.slow: you should hear it by now)   stop   string { n: 1 .. 4 }   lid { open: true }   loose {}
                   hide { cam, from }  it hides somewhere else now (from: null the first time)
                   creep { cam, kind: 'pluck' | 'claw', side: -1 .. 1 }  one of its small sounds, from anywhere. It says that it is out, never when it comes:
                         there is none in the last K.loose.mute s before that
     a figure      moved { id, from, to, near, back }   for the pictures; for the ears only the ones below. The Brace makes no sound on its way, only once it is there
                   seen { id, cam }  it moved in the camera you look at: the picture jumps         lit { id, on }  light on it
                   here { id }  the Brace or the Backup has just come to the door or the glass. This and every other sound of those two is for N.hears(id) only
                   gone { id, how: 'held' | 'lit' | 'hot' }  sent home
     last chances  last { id, secs }   safe { id }  met   alarm { id, n }  again and again in it        only the Backup and the Resurfacer have them
     its sounds    step { near, long, away: true }  the Brace WALKING AWAY, one foot a time: long, short, long, short. It has no other steps
                   motor                            the Brace in the doorway: its motors and its joints, loud, again and again
                   shuffle { near, away }           the Backup's gear
                   drag                             a glove over the glass, and its breath: loud, again and again
                   engine { near, place, away }     the Resurfacer has come nearer or gone (its hum is near('resurfacer') all the time)
                   scrape                           the auger in the chimney
                   push { id }                      while you hold it back: the door jumps, the shutters knock, the engine strains
     the tablet    tablet { what: 'up' | 'down' | 'low' | 'dead' | 'ready' }   cam { cam }
     small ones    scare { kind, on }
     the tutorial  say { step, text, done }   oops { id, why, text }   lamp   strike   midnight
     Who lets you know by ear also shows it, quietly: the Backup's breath on the glass, two dim lights and falling soot in the chimney, the pendulum and the
     gauge on the Cabin camera. The Brace and the Backup can't be heard from anywhere but the door and the window. They're on the cameras, and in the flashlight while they're still on their way.
     why: brace 'left' 'lit' · backup 'lit' 'early' 'late' · resurfacer 'early' 'late' · case 'loose'

   ==== 5. THE TUTORIAL        const T = rules.tutorial({ seed, mods, say: { touch: true } });
     say: { touch } for fingers, { keys } for somebody who walks with the arrow keys, neither for the mouse; { once } comes from mods.
     T.S.lesson: { i, id, text, of: how many, done }       what to show now. T.skip(), for "Skip": the lamp goes out at once.
     It leads, by itself, from step to step, about 100 s for somebody who reads at a normal speed. Nothing can catch you in it, and there's no hurry in it. It ends
     with lamp, strike, and midnight: then start the night. TUTORIAL is its script, plain data.
     rules.words: the names of the four and of the hours. What the page says, also when somebody was caught, is in night.js. */
(function () {
  const V6 = globalThis.V6 = globalThis.V6 || {}, NIGHT = V6.night = V6.night || {};

  /* ==================================================================== THE NUMBERS
     s = seconds. A pair [a, b] is drawn at random from a to b. A list of six is one number for each hour, midnight to 5 a.m. */
  const K = {
    STEP: 1 / 60,
    hours: 6, hourSecs: 45,                                     // 4 min 30 s

    /* you */
    walk: { door: 0.95, window: 0.95, fire: 0.75 },             // s from the middle, and back: first he turns, then he runs (TURN of it, night-px.js)
    buffer: 0.5,                                                // s a direction pressed with your hands full is remembered
    crack: { door: 0.1, window: 0.1 },                          // s until the beam is out there
    grip: 0.5,                                                  // s from the start of a hold in which you may still let go of it: it hasn't leaned on it yet
    slid: 1.2,                                                  // the same when your hand went from a log to the bellows by itself, because the key was still down
    slip: 0.35,                                                 // s your grip may slip while you hold somebody back
    almost: 0.25,                                               // s before the end of a hold from which letting go is forgiven
    fresh: 0.8,                                                 // s after the Backup came to the glass in which letting go of the shutters is no mistake yet. The light always is one

    /* the tablet */
    tablet: { rise: 0.3, charge: 12, back: 0.5, dead: 8, low: 0.25 },  // s up and down; s of picture; share of that speed it charges at (24 s for all of it); s black; share it warns at

    /* the fire: 1 is a full hearth */
    fire: 0.85,                                                 // at midnight
    lasts: [58, 54, 50, 46, 42, 40],                            // s from full to the last ember
    stone: 0.45,                                                // a low fire: the Resurfacer can only come down under it. Nothing marks it: the flames are small then, and the room gets dark
    snow: [0.17, 0.3],                                          // what the Resurfacer's snow costs the fire when it climbs on the roof
    log: 2, logAdd: 0.45, logFull: 0.93,                        // s for one; what it gives; from here on none goes on
    bellows: 0.05,                                              // what a second of them gives
    cold: 2,                                                    // "Cold snap": the fire burns this much faster

    /* the metronome: 1 is fully wound, and at 0 it stops */
    wound: 0.9,                                                 // at midnight
    runs: [110, 30],                                            // s from full to nothing, the Case at level 1 and at 20
    uneven: 0.12,                                               // each winding runs down this much faster or slower
    kicks: [60, 14], kick: [0.18, 0.32],                        // s between two kicks of the Case, level 1 and 20; what one costs the metronome
    kickLeast: 0.2,                                             // no kick takes it lower than this: it never stops without a slow stretch before it
    wind: 3,                                                    // s of the motor from nothing to full
    slow: 0.34,                                                 // from here on it drags, and you can hear that
    bpm: [42, 116],                                             // beats a minute, empty and full
    /* it has stopped: when each string snaps (s after), when the lid is up, how long the Case climbs, and then it's loose */
    loose: {
      strings: [0.25, 0.6, 0.95, 1.3], lid: 1.55, out: 2,
      moves: [4, 9],                                            // s in one hiding place while nobody looks at it
      comes: [8, 40],                                           // s from getting loose until it gets you, not counting the time you look at it
      creep: [4, 11],                                           // s between two of its small sounds
      mute: 3                                                   // and none of them in the last s before it comes: they say that it's out, never when
    },

    /* how long each waits in each place before it comes nearer: s at level 1, s at level 20 (between them by equal ratios), and how much that varies */
    stay: {
      backup: { net: [16, 2.4], ice: [10, 1.6], snow: [10, 2.7] },
      brace: { stand: [18, 2.6], floor: [6, 1.2], path: [9, 2.8] },
      resurfacer: { rink: [26, 6], roof: [12, 2.6] }
    },
    vary: 0.35,
    /* after it was sent back: how far back it goes (its place in WAY), and how many s more it stays there. Light sends it all the way home. A shut door
       only turns it round */
    after: { lit: { to: 0, rest: [9, 14] }, held: { to: 1, rest: [1, 2.5] }, resurfacer: { to: 0, rest: [4, 6] }, brace: { lit: { to: 0, rest: [20, 28] }, held: { to: 1, rest: [0, 0.4] } } },
    shy: { backup: 7, brace: 8 },                               // s the Backup stays where it is after a camera was on it: it can't tell when you stopped watching. And s the Brace stands still on the path from when the Path camera first shows it there
    hums: [1.1, 1.7],                                           // s between two sounds of the Brace's motors in the doorway
    push: [1.8, 2.6],                                           // s of holding before it first pushes back
    most: 21, alone: { backup: 28, brace: 27, case: 15, resurfacer: 28 },       // no level counts for more than this; and when the other three are asleep

    /* what sends it back */
    light: { brace: 1, backup: 2 },                             // s of the beam: on the path; on the ice or the snow
    need: { brace: [3.6, 5], backup: [3.6, 5], resurfacer: [2.8, 4.4] },     // s you have to hold

    /* the Brace at the door: s until it is ready, by the hour, give or take `vary`, and a level more or less than 10 changes it by `per`. grace: s after that in
       which no last chance starts, so there's time to clear the door. after: s after a last chance in which it doesn't get ready */
    brace: { ready: [9, 7, 5.5, 4.5, 4, 3.6], vary: 0.3, per: 0.02, least: 0.5, grace: 8, linger: 4, after: 3 },

    /* there: how long the other two wait before their last chance starts, and how long that is. At level 10; a level more or less changes it by `per` */
    waits: { by: [9, 8, 7, 6, 5, 4.5], vary: 0.2, per: 0.03, least: 0.6, backup: 3.2, resurfacer: 0.5 },          // the Backup waits long: you only know about it once you've been to the window or the pond's camera
    last: { by: [4.2, 4, 3.8, 3.6, 3.5, 3.4], per: 0.015, backup: 1, resurfacer: 0.9 },
    /* the Resurfacer gets bolder: every last chance it comes to makes the next one of the same figure shorter (times this), but never under `least` s. Sending it off
       before that takes one of these back, and light or a high fire takes them all back */
    bolder: 0.8, least: 1.25,
    /* fairness: a last chance only starts when it can be met, after whatever you must finish first and together with the other one. This is what is left over for
       you in that sum: s for each walk, and s at the end */
    fair: { react: 0.6, spare: [0.7, 0.6, 0.4, 0.15, -0.1, -0.25], mercy: 8 },
                                                                // the sixth in a row and later like the last number. mercy: s a last chance waits when the metronome would stop while you answer it

    /* the pace: quiet stretches in which nobody comes nearer, and never too long with nothing */
    hush: { every: [13, 20], secs: [6, 10] },
    most_quiet: 10.8,                                           // s without anything worth reacting to, from 1 a.m. on; then the next one moves at once
    storm: 6,                                                   // s until the storm is up, from 5 a.m.
    scares: { first: [38, 60], every: [38, 62], wait: 30 },     // the small ones: when; s one waits for its moment before it is dropped

    /* "Longer warnings" */
    easy: { waits: 1.3, last: 1.4, spare: 0.6, stay: 1.15 }
  };
  /* the main night: the level of each, hour by hour */
  const MAIN = {
    backup: [7.5, 11, 13.5, 14, 14.5, 15],
    brace: [9, 13.5, 16, 17, 18, 18.5],
    case: [7.5, 10, 11, 11.5, 12, 12],
    resurfacer: [8, 11.5, 14, 14.5, 15, 15.5]
  };
  /* a custom night: the dial times this */
  const CURVE = [0.9, 1.25, 1.5, 1.58, 1.66, 1.7];

  /* ==================================================================== who and where */
  const IDS = ['backup', 'brace', 'case', 'resurfacer'];
  const PLACES = ['middle', 'door', 'window', 'fire'];
  const CAMS = ['pond', 'path', 'lab', 'roof', 'cabin'];
  const WAY = { backup: ['net', 'ice', 'snow', 'glass'], brace: ['stand', 'floor', 'path', 'door'], resurfacer: ['rink', 'roof', 'chimney'], case: ['shut', 'loose'] };
  const POSE = {                                                 // the names the pictures and the figures use: the Brace's 'lab' is on its stand, its 'stand' is off it
    backup: { net: 'net', ice: 'ice', snow: 'path', glass: 'glass' }, brace: { stand: 'lab', floor: 'stand', path: 'path', door: 'door' },
    resurfacer: { rink: 'rink', roof: 'roof', chimney: 'chimney' }, case: { shut: 'shut', loose: 'loose' }
  };
  /* the camera that shows it there. The loose Case is on the one it hides on (S.case.hide) */
  const CAM_OF = { backup: { net: 'pond', ice: 'pond', snow: 'pond' }, brace: { stand: 'lab', floor: 'lab', path: 'path', door: 'path' }, resurfacer: { rink: 'pond', roof: 'roof' }, case: { shut: 'cabin' } };
  const COMES_TO = { backup: 'window', brace: 'door', resurfacer: 'fire', case: 'table' };        // where it gets in. 'table' stands behind you: you can't walk there
  const SIDE = { backup: 'right', brace: 'left', resurfacer: 'front', case: 'back' };
  const HOLD_OF = { backup: 'shutters', brace: 'door', resurfacer: 'bellows', case: 'wind' };
  const NEAR = { net: 0, ice: 0.25, snow: 0.55, glass: 0.85, stand: 0, floor: 0.2, path: 0.55, door: 0.85, rink: 0, roof: 0.5, chimney: 0.85 };
  const HIDES = ['cabin', 'lab', 'path', 'roof', 'pond'];
  /* how much of a sound at one place arrives at another: [heard at]: from the door, the window, the chimney, the table */
  const HEARD = {
    door: { door: 1, window: 0.3, fire: 0.55, table: 0.6 }, window: { door: 0.3, window: 1, fire: 0.55, table: 0.6 },
    fire: { door: 0.45, window: 0.45, fire: 1, table: 0.65 }, middle: { door: 0.5, window: 0.5, fire: 0.8, table: 0.85 }
  };
  const HISS = 0.35, STORMY = 0.45;               // what the tablet's hiss and the storm leave of the quiet ones

  /* ==================================================================== small things */
  function rng(seed) {                                          // mulberry32
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const between = (pair, level) => pair[0] * Math.pow(pair[1] / pair[0], (level - 1) / 19);      // level 1 .. 20 and a little over, by equal ratios
  const NONE = [];
  /** minutes since midnight (below 0: before it) into o: { h, m, text, face } */
  function clockAt(mins, o) {
    const h = Math.floor(mins / 60), n = h < 0 ? 12 + h : h % 12 || 12;
    o.h = h; o.m = mins - h * 60; o.text = n + (h < 0 ? ' p.m.' : ' a.m.'); o.face = n + (h < 0 ? ' PM' : ' AM');
    return o;
  }
  const minutes = t => Math.floor(t * 60 / K.hourSecs + 1e-6);
  const time = t => clockAt(Math.min(K.hours * 60, minutes(t)), {});

  /* ==================================================================== THE NIGHT */
  function night(o) {
    o = o || {};
    const script = o.script || null;                            // the tutorial: nobody moves by himself, nobody catches you
    const seed = o.seed === undefined ? 1 : o.seed, R = rng(seed), mods = Object.assign({ dark: false, cold: false, deaf: false, easy: false, once: false }, o.mods);
    const dials = o.levels ? { backup: +o.levels.backup || 0, brace: +o.levels.brace || 0, case: +o.levels.case || 0, resurfacer: +o.levels.resurfacer || 0 } : null;
    const alone = !!dials && IDS.filter(id => dials[id] > 0).length === 1;
    const draw = p => p[0] + (p[1] - p[0]) * R();
    const EASY = mods.easy ? K.easy : { waits: 1, last: 1, spare: 0, stay: 1 };

    const one = id => ({
      id, i: 0, place: WAY[id][0], pose: POSE[id][WAY[id][0]], level: 0, since: 0, wait: 0, there: false, patience: 0, last: 0, lastOf: 0, need: 0, held: 0, slip: 0, lit: 0,
      isLit: false, shy: 0, bold: 0, grip: 0, sound: 0, pushes: 0, n: 0, visits: 0, lasts: 0, mercy: 0
    });
    const S = {
      seed, main: !dials, dials, mods, t: 0, len: K.hours * K.hourSecs, hour: 0, part: 0, storm: 0, hush: false, over: null,
      clock: clockAt(script ? -8 : 0, { h: 0, m: 0, text: '', face: '' }),
      you: { at: 'middle', spot: 'fire', p: 0, goal: 'middle', use: false, hold: null, held: 0, done: 0, beam: false, open: 1, lightFor: 0, next: null, nextFor: 0, lift: false, still: 0, grip: 0 },
      tablet: { up: false, want: false, k: 0, cam: 'pond', charge: 1, dead: 0, black: false, warned: false },
      fire: K.fire, wound: K.wound, bpm: 0, swing: 0,
      backup: one('backup'), brace: Object.assign(one('brace'), { ready: false, readyIn: 0, readyFor: 0 }),
      case: Object.assign(one('case'), { strings: 0, stopped: 0, out: 0, hide: null, watched: false, move: 0, comes: 0, creep: 0, heard: 0 }), resurfacer: one('resurfacer'),
      sees: { backup: false, brace: false, resurfacer: false, case: false }, scare: null, lesson: null
    };
    const F = [S.backup, S.brace, S.case, S.resurfacer], WALKERS = [S.backup, S.brace, S.resurfacer], you = S.you, tab = S.tablet, B = S.brace, C = S.case;

    /* ------------------------------------------------------- what happened */
    let ev = [], ev2 = [];
    const emit = (name, x) => { const e = x || {}; e.name = name; e.t = S.t; ev.push(e); };
    let calm = 0;                                               // s since the last thing worth reacting to
    const notable = () => { calm = 0; };
    let mins = script ? -8 : 0;
    const clock = m => { if (m !== mins) { mins = m; clockAt(m, S.clock); } };

    /* ------------------------------------------------------- levels */
    const levelOf = (id, h) => dials ? (dials[id] > 0 ? Math.min(alone ? K.alone[id] : K.most, Math.max(1, dials[id] * CURVE[h])) : 0) : MAIN[id][h];
    function newHour() { for (const f of F) f.level = script ? 0 : levelOf(f.id, S.hour); }
    newHour();
    const stay = f => between(K.stay[f.id][f.place], f.level) * EASY.stay * (1 - K.vary + 2 * K.vary * R());
    const give = v => 1 - v + 2 * v * R();                      // "give or take" v
    let kickIn = 0, unwinds = 0;                                // of the metronome, a second
    const newSpring = () => { unwinds = give(K.uneven); };
    newSpring();
    const nextKick = () => { kickIn = C.level > 0 ? between(K.kicks, C.level) * EASY.stay * give(K.vary) : 1e9; };
    nextKick();
    if (!script) for (const f of WALKERS) f.wait = f.level > 0 ? stay(f) * (0.6 + 0.5 * R()) : 0;

    /* ------------------------------------------------------- where you are */
    /** s from where you are now to that place */
    function walkTo(place) {
      const back = you.p * K.walk[you.spot];
      if (place === 'middle') return back;
      return place === you.spot ? (1 - you.p) * K.walk[place] : back + K.walk[place];
    }
    const where = () => you.at || (you.p > 0.5 ? you.spot : 'middle');
    function goTo(place) {
      if (place === you.goal) return;
      const from = you.at || you.goal, secs = walkTo(place);
      you.goal = place; you.still = 0;
      emit('go', { from, to: place, secs });
    }
    function arrive(place) {
      you.at = place; you.still = 0;
      emit('there', { place });
      /* the one way the Brace gets you: it was ready, and you turned your back on the door */
      if (B.ready && (place === 'window' || place === 'fire')) caught(B, 'left');
      /* whoever is there can be heard from here on, and doesn't make you wait for it */
      const f = place === 'door' ? B : place === 'window' ? S.backup : null; if (f && f.there) f.sound = Math.min(f.sound, 0.1);
    }
    function walk(dt) {
      if (you.at === you.goal) { you.still += dt; return; }
      you.at = null;
      let left = dt;
      if (you.p > 0 && you.goal !== you.spot) {                 // back towards the middle
        const w = K.walk[you.spot], need = you.p * w;
        if (left < need) { you.p -= left / w; return; }
        left -= need; you.p = 0;
        if (you.goal === 'middle') { arrive('middle'); return; }
      }
      if (you.goal === 'middle') { you.p = 0; arrive('middle'); return; }
      you.spot = you.goal;
      you.p += left / K.walk[you.spot];
      if (you.p >= 1 - 1e-9) { you.p = 1; arrive(you.spot); }
    }

    /* ------------------------------------------------------- your hands */
    const canUse = () => !tab.want && tab.k === 0;
    const winds = () => tab.want && tab.up && !tab.black && tab.cam === 'cabin' && C.i === 0 && !C.stopped;
    /** what "use" would do here */
    function does() {
      if (!canUse()) return winds() ? 'wind' : null;
      switch (you.at) {
        case 'door': return 'door';
        case 'window': return 'shutters';
        case 'fire': return S.resurfacer.there ? 'bellows' : 'log';
      }
      return null;
    }
    const heldBack = what => (what === 'door' && B.there) || (what === 'shutters' && S.backup.there) || (what === 'bellows' && S.resurfacer.there);
    function take() {
      const what = does();
      if (!what) return;
      if (what === 'log' && S.fire >= K.logFull) { if (you.done >= 0) emit('log', { what: 'full' }); you.done = -1; if (mods.once) you.use = false; return; }
      you.hold = what; you.held = 0; you.done = 0; you.grip = what === 'bellows' && slid ? K.slid : K.grip;
      emit('hold', { what, on: true, there: heldBack(what) });
      if (what === 'log') emit('log', { what: 'start' });
      if (what === 'wind') emit('wind', { on: true });
    }
    function drop() {
      const what = you.hold;
      if (!what) return;
      you.hold = null;
      if (what === 'log' && you.done < 1) emit('log', { what: 'drop' });
      if (what === 'wind') emit('wind', { on: false });
      emit('hold', { what, on: false, there: heldBack(what) });
      you.done = 0; you.held = 0;
      if (you.next && you.nextFor > 0) then();
    }
    function then() { const to = you.next; you.next = null; if (to === 'tablet') lift(true); else goTo(to); }         // what was asked for while the hands were full
    function lift(up) {
      if (!up) { you.lift = false; if (!tab.want) return; if (you.hold === 'wind') drop(); if (mods.once) you.use = false; tab.want = tab.up = tab.black = false; look(); emit('tablet', { what: 'down' }); return; }
      if (tab.want || tab.dead > 0) return;
      if (you.at !== 'middle' || you.goal !== 'middle') { you.lift = true; goTo('middle'); return; }                         // back to the middle first
      you.lift = false; you.next = null; tab.want = true; you.use = false;
      if (you.beam) { you.beam = false; emit('beam', { on: false, place: you.at }); }
      emit('tablet', { what: 'up' });
    }
    function press(a, v) {
      if (S.over) return;
      if (a === 'go') { v = v === 'left' ? 'door' : v === 'right' ? 'window' : v === 'up' ? 'fire' : v === 'down' ? 'middle' : v; if (!PLACES.includes(v)) return; }
      if (script && !script.may(a, v)) return;
      if (a === 'go' || a === 'tablet') {
        const up = a === 'tablet' && (v === undefined ? !(tab.want || you.lift) : !!v), to = a === 'go' ? v : 'tablet';
        if (a === 'tablet' && !up) { if (you.next === 'tablet') you.next = null; lift(false); return; }
        if (tab.want || (up && tab.dead > 0)) return;
        if (!canUse()) { you.next = to; you.nextFor = K.buffer; return; }                           // the tablet is still on its way down
        if (you.hold) { if (mods.once) { you.use = false; drop(); } else { you.next = to; you.nextFor = K.buffer; return; } }
        you.next = null;
        if (up) lift(true); else { you.lift = false; goTo(to); }
      } else if (a === 'use') {
        if (mods.once) {
          if (!v) return;
          if (you.use) { you.use = false; drop(); } else if (you.goal !== 'middle' || (tab.want && tab.cam === 'cabin' && !tab.black)) { you.use = true; you.done = 0; }
        } else { if (you.use !== !!v) you.done = 0; you.use = !!v; slid = false; if (!v) { spent = null; drop(); } }
      } else if (a === 'beam') {
        const on = !!v && !mods.dark;
        if (on !== you.beam) { you.beam = on; you.lightFor = 0; emit('beam', { on, place: you.at }); }
      } else if (a === 'cam') {
        const cam = typeof v === 'number' ? CAMS[(CAMS.indexOf(tab.cam) + v + CAMS.length) % CAMS.length] : v;
        if (!CAMS.includes(cam) || cam === tab.cam) return;
        if (you.hold === 'wind') { if (mods.once) you.use = false; drop(); }
        tab.cam = cam; camFor = 0; look(); emit('cam', { cam });
      }
    }
    /** what the tablet shows right now */
    let camFor = 0;                                             // s this camera has been on
    const shows = () => tab.up && !tab.black;
    function look() {
      const on = shows();
      for (const f of WALKERS) S.sees[f.id] = on && CAM_OF[f.id][f.place] === tab.cam;
      C.watched = S.sees.case = on && C.i === 1 && tab.cam === (C.hide || 'cabin');
    }

    /* ------------------------------------------------------- fairness: can both last chances still be met? */
    const LASTS = [S.backup, S.resurfacer];
    const anyLast = () => LASTS[0].last > 0 || LASTS[1].last > 0;
    const leaving = () => (tab.want || tab.k > 0 ? K.tablet.rise : 0);                              // the tablet has to go down first
    /** s from hearing it to being there: he goes on walking where he was going while he works out what it was */
    function reach(place) {
      const out = you.goal === you.spot && you.p < 1, back = out || you.goal === 'middle' && you.p === 0 ? 0 : you.p * K.walk[you.spot], away = you.goal === 'middle' || you.at === you.goal ? 0 : out ? (1 - you.p) * K.walk[you.spot] : K.walk[you.goal];
      const more = you.goal === place ? 0 : place === you.spot && !out ? Math.min(K.fair.react, back + away) : clamp(K.fair.react - back, 0, away);
      return walkTo(place) + K.fair.react + (you.at === you.goal ? 0 : more);
    }
    let takes = 0;                                              // s until all of it would be done, by the order that works
    /** s left over for you: less of them for every last chance it has had in a row */
    const left = f => K.fair.spare[Math.min(f.bold, K.fair.spare.length - 1)] + EASY.spare;
    function canMeet(f, secs) {
      const g = f === LASTS[0] ? LASTS[1] : LASTS[0], spare = left(f), p = COMES_TO[f.id], q = COMES_TO[g.id];
      let t = leaving();
      /* what you hold back has to be finished first, the door as well: nothing tells you whether the Brace outside is ready */
      if (g.held > 0) t = Math.max(t, g.need - g.held + 0.1); else if (B.held > 0) t = Math.max(t, B.need - B.held + 0.1);
      const first = t + reach(p);
      takes = first + f.need;
      if (!(g.last > 0) || g.held > 0) return first + spare <= secs;
      const across = K.walk[p] + K.walk[q] + K.fair.react, second = t + reach(q);
      takes = Math.max(first, second) + f.need + across + g.need;
      return (first + spare <= secs && first + f.need + 0.1 + across + spare <= g.last) || (second + spare <= g.last && second + g.need + 0.1 + across + spare <= secs);
    }
    /** s until the metronome stops, at the speed of the hour to come */
    const runsFor = () => (C.level > 0 && C.i === 0 && !C.stopped ? S.wound * between(K.runs, levelOf('case', Math.min(K.hours - 1, S.hour + 1))) / unwinds : 1e9);
    /** how long its last chance is, or 0: not yet. Nobody hides from a short one by standing far away: if only the way to it is too long, it lasts as long
        as the way takes, and what `fair` leaves over for you */
    function giving(f, secs) {
      /* behind you the Brace is ready: you have `grace` to find that out and clear the door */
      if (B.ready && B.readyFor < K.brace.grace + (you.goal === 'door' ? K.brace.linger : 0)) return 0;
      let ok = canMeet(f, secs) ? secs : 0;
      if (!ok && !anyLast() && !LASTS.some(g => g.held > 0) && !(B.held > 0)) {
        const way = reach(COMES_TO[f.id]) + left(f) + leaving() + 0.01;
        if (way > secs && canMeet(f, way)) ok = way;
      }
      /* the metronome would stop while you're at it: you have as long to wind it first */
      if (ok && f.mercy < K.fair.mercy && runsFor() < takes + K.walk[COMES_TO[f.id]] + K.tablet.rise + K.fair.react + 1.2) { f.mercy += 0.05; return 0; }
      return ok;
    }
    const lastSecs = f => EASY.last * Math.max(K.least, K.last.by[S.hour] * K.last[f.id] * (1 - K.last.per * (f.level - 10)) * Math.pow(K.bolder, f.bold));

    /* ------------------------------------------------------- the four */
    function caught(f, why) {
      if (script) { f.held = 0; f.slip = 0; f.since = 0; f.last = 0; f.n = 0; if (you.beam) { you.beam = false; emit('beam', { on: false, place: you.at }); } script.oops(f.id, why); return; }
      S.over = { won: false, by: f.id, why, at: where(), t: S.t, hour: S.hour };
      emit('caught', { id: f.id, why, at: S.over.at });
    }
    function put(f, i) {                                        // it is somewhere else now
      const from = f.place, was = f.i;
      if (S.sees[f.id]) emit('seen', { id: f.id, cam: tab.cam });
      f.i = i; f.place = WAY[f.id][i]; f.pose = POSE[f.id][f.place]; f.since = 0; f.lit = 0; f.held = 0; f.slip = 0; f.last = 0; f.sound = 0; f.n = 0; f.pushes = 0; f.mercy = 0;
      if (f.isLit) { f.isLit = false; emit('lit', { id: f.id, on: false }); }
      f.there = f.id !== 'case' && i === WAY[f.id].length - 1;
      if (f === B) { B.shy = 0; B.ready = false; B.readyFor = 0; B.readyIn = f.there ? K.brace.ready[S.hour] * give(K.brace.vary) * EASY.waits * Math.max(K.brace.least, 1 - K.brace.per * (f.level - 10)) : 0; }
      emit('moved', { id: f.id, from, to: f.place, near: f === C ? 1 : NEAR[f.place], back: i < was });
      if (f.there) { f.visits++; f.need = draw(K.need[f.id]); }
      look();
      if (S.sees[f.id]) emit('seen', { id: f.id, cam: tab.cam });
    }
    function forward(f) {
      put(f, f.i + 1);
      if (f !== S.resurfacer && f.there) { f.sound = 0.9; emit('here', { id: f.id }); }
      if (f === B) { legs.left = 0; f.wait = f.there ? 0 : stay(f); if (f.there) notable(); return; }          // not a sound on its way
      if (f.i > (f.id === 'resurfacer' ? 0 : 1)) notable();
      if (f.id === 'backup') emit('shuffle', { near: [0, 0.2, 0.5, 0.9][f.i], away: false });
      else {
        emit('engine', { near: NEAR[f.place], place: f.place, away: false });
        if (f.place === 'roof' && !script) { const by = Math.min(S.fire, draw(K.snow)), f0 = S.fire; S.fire -= by; emit('snow', { by }); if (f0 >= K.stone && S.fire < K.stone) emit('fire', { what: 'low' }); }
      }
      if (f.there) {
        f.patience = K.waits.by[S.hour] * K.waits[f.id] * EASY.waits * give(K.waits.vary) * Math.max(K.waits.least, 1 - K.waits.per * (f.level - 10));
        if (f.id === 'resurfacer' && S.fire <= 0) f.patience *= 0.4;
        if (f.id === 'resurfacer') f.sound = 0.35; f.wait = 0;
      } else f.wait = stay(f);
    }
    function home(f, how) {
      const met = f.last > 0, place = f.place;
      emit('gone', { id: f.id, how });
      if (met) emit('safe', { id: f.id }); else f.bold = how === 'held' ? Math.max(0, f.bold - 1) : 0;
      const after = f.id === 'resurfacer' ? K.after.resurfacer : (f === B ? K.after.brace : K.after)[how];
      put(f, script ? 0 : after.to);
      f.wait = script ? 0 : draw(after.rest) + (f.level > 0 ? stay(f) : 0);
      if (f === B) { legs.left = place === 'door' ? 6 : 3; legs.of = legs.left; legs.at = 0.15; legs.from = place === 'door' ? 0.9 : 0.5; }
      else if (f.id === 'backup') emit('shuffle', { near: place === 'glass' ? 0.8 : 0.4, away: true });
      else emit('engine', { near: NEAR[place], place, away: true });
      if (how !== 'held') return;
      /* with "press once" the hands let go by themselves when it is over */
      if (mods.once) { you.use = false; drop(); }
      else if (you.hold === HOLD_OF[f.id]) { const what = you.hold; you.hold = null; you.held = 0; you.done = -1; emit('hold', { what, on: false, there: false }); spent = you.at; if (you.next && you.nextFor > 0) then(); }
    }
    let slid = false;                                           // a log has just gone on, and the key is still down
    let spent = null;                                           // the hand is still down on a thing that is done with: nothing starts again there until it comes up

    const legs = { left: 0, of: 1, at: 0, from: 0 };            // the Brace's steps as it goes away, one after the other
    function limp(dt) {
      if (!legs.left) return;
      legs.at -= dt;
      if (legs.at > 0) return;
      const k = 1 - legs.left / legs.of, long = legs.left % 2 === 0;
      legs.left--;
      emit('step', { near: legs.from + (0.15 - legs.from) * k, long, away: true });
      legs.at = long ? 0.42 : 0.62;
    }

    /** your weight is against it */
    function leaning(f, dt) {
      if (f.held === 0) { f.pushes = draw(K.push); f.grip = you.grip; }
      f.held += dt; f.slip = 0;
      f.pushes -= dt;
      if (f.pushes <= 0) { f.pushes = 0.55 + 0.45 * R(); emit('push', { id: f.id }); }
      if (f.held >= f.need) home(f, 'held');
    }
    /** the Brace, right outside the door. It waits. After a while it is ready, and nothing says so. Letting go of the door costs you the time, and that's all */
    function behind(dt) {
      if (you.hold === 'door') { leaning(B, dt); return; }
      B.sound -= dt;
      if (B.sound <= 0) { B.sound = draw(K.hums); emit('motor'); }
      if (B.held > 0) {
        B.slip += dt;
        if (B.slip < K.slip) return;
        if (B.need - B.held <= K.almost) { home(B, 'held'); return; }
        const was = B.held; B.held = 0; B.slip = 0;
        if (script && was > K.grip) script.oops('brace', 'early');
      }
      if (script) return;
      if (B.ready) { B.readyFor += dt; return; }
      B.readyIn -= dt;
      if (B.readyIn <= 0 && sinceLast >= K.brace.after && !anyLast()) { B.ready = true; B.readyFor = 0; }
    }
    /** the other two are there: held back, waiting, or in their last chance */
    function standing(f, dt) {
      if (you.hold === HOLD_OF[f.id]) { leaning(f, dt); return; }
      if (f.held > 0) {                                         // you let go of it
        if (f.held > f.grip && f.since > K.fresh) {
          f.slip += dt;
          if (f.slip < K.slip) return;
          if (f.need - f.held <= K.almost) home(f, 'held'); else caught(f, 'early');
          return;
        }
        f.held = 0;
      }
      if (script) {                                             // the tutorial plays the last chances, too, but they don't end
        if (f.last > 0) { f.last = Math.max(f.lastOf * 0.25, f.last - dt); calls(f, dt); return; }
        quietSounds(f, dt);
        if (f.since >= script.warn()) lastOf(f, 3.5);
        return;
      }
      if (f.last > 0) {
        f.last -= dt;
        calls(f, dt);
        if (f.last <= 0) { f.last = 0; caught(f, 'late'); }
        return;
      }
      quietSounds(f, dt);
      f.patience -= dt;
      if (f.patience <= 0) {
        const secs = giving(f, lastSecs(f));
        if (secs) lastOf(f, secs); else f.patience = 0.05;                                         // asked again 20 times a second
      }
    }
    function lastOf(f, secs) { f.last = f.lastOf = secs; f.lasts++; if (f.id === 'resurfacer') f.bold++; f.n = 0; f.sound = 0; notable(); emit('last', { id: f.id, secs }); }
    /** what a last chance sounds like, again and again */
    function calls(f, dt) { f.sound -= dt; if (f.sound <= 0) { f.sound = 0.55; emit('alarm', { id: f.id, n: ++f.n }); } }
    function quietSounds(f, dt) {
      f.sound -= dt;
      if (f.sound > 0) return;
      if (f.id === 'backup') { emit('drag'); f.sound = 0.9 + 0.5 * R(); } else { emit('scrape'); f.sound = 1.4 + 1.2 * R(); }
    }

    /** does somebody see the Backup? Outside it's dark: at the window that takes the light */
    const watched = () => (shows() && CAM_OF.backup[S.backup.place] === tab.cam) || (you.at === 'window' && you.beam && !you.hold && tab.k === 0);

    function light(dt) {
      const at = you.at, out = you.beam && !you.hold && tab.k === 0 && (at === 'door' || at === 'window'), f = at === 'door' ? B : S.backup;
      if (out) you.lightFor += dt; else you.lightFor = 0;
      you.open = you.hold === 'door' ? Math.max(0, you.open - dt / 0.14) : Math.min(1, you.open + dt / 0.45);
      const on = out && you.lightFor >= K.crack[at] && (at !== 'door' || you.open >= 0.7);      // at the door he has to have his head out
      if (on && f.there) { caught(f, 'lit'); return; }            // right there: the first of the light is enough
      const hit = on && !f.there && (f === B ? f.place === 'path' : f.i > 0);
      for (let i = 0; i < 2; i++) {
        const g = i ? S.backup : B, h = hit && g === f;
        if (h !== g.isLit) { g.isLit = h; emit('lit', { id: g.id, on: h }); }
        if (h) { g.lit += dt / K.light[g.id]; if (g.lit >= 1) home(g, 'lit'); } else if (g.lit > 0) g.lit = Math.max(0, g.lit - dt / K.light[g.id] / 2);
      }
    }

    /* ------------------------------------------------------- the metronome, and the Case */
    let beat = 0, tock = false;
    function ticking(dt) {
      const w0 = S.wound;
      if (!script && C.level > 0 && !S.hush && !anyLast() && !(S.backup.held > 0) && !(S.resurfacer.held > 0) && !(B.ready && B.held > 0)) {          // not while you can't let go
        kickIn -= dt;
        if (kickIn <= 0) { nextKick(); const by = Math.min(draw(K.kick), Math.max(0, S.wound - K.kickLeast)); S.wound -= by; emit('kick', { by }); notable(); }
      }
      if (you.hold !== 'wind' && !script && C.level > 0) S.wound = Math.max(0, S.wound - dt / between(K.runs, C.level) * unwinds);
      if (w0 >= K.slow && S.wound < K.slow) { emit('slow'); notable(); }
      if (S.wound <= 0 && !script && C.level > 0) { C.stopped = 1e-9; S.bpm = 0; S.swing = 0; notable(); emit('stop'); return; }
      S.bpm = K.bpm[0] + (K.bpm[1] - K.bpm[0]) * S.wound;
      beat += dt * S.bpm / 60; S.swing = Math.sin(Math.PI * beat);
      if (beat >= 2) beat -= 2;
      if ((beat >= 1) !== tock) { tock = !tock; emit('tick', { tock, bpm: S.bpm, wound: S.wound }); }
    }
    function hideAt(cam) {
      const from = C.hide;
      if (from === cam) return;
      if (C.watched) emit('seen', { id: 'case', cam: tab.cam });
      C.hide = cam; C.move = draw(K.loose.moves); look();
      emit('hide', { cam, from });
      if (C.watched) emit('seen', { id: 'case', cam });
    }
    /** it has stopped: the strings, the lid, and then it's loose until the end of the night */
    function getsOut(dt) {
      const L = K.loose;
      if (C.i === 0) {
        C.stopped += dt;
        while (C.strings < 4 && C.stopped >= L.strings[C.strings]) { C.strings++; emit('string', { n: C.strings }); }
        if (C.stopped < L.lid) return;
        emit('lid', { open: true }); put(C, 1); C.out = 0; C.comes = draw(L.comes); C.creep = L.out + 0.6 * draw(L.creep); C.visits++;
        emit('loose'); notable(); return;
      }
      if (C.heard > 0) C.heard = Math.max(0, C.heard - dt);
      if (C.out < 1) { C.out = Math.min(1, C.out + dt / L.out); if (C.out === 1) hideAt('cabin'); }          // up into the rafters over the table
      else if (!C.watched) { C.move -= dt; if (C.move <= 0) { let n = Math.floor(R() * (HIDES.length - 1)); if (n >= HIDES.indexOf(C.hide)) n++; hideAt(HIDES[n]); } }
      if (C.comes >= L.mute) C.creep -= dt;
      if (C.creep <= 0 && C.comes >= L.mute) { C.creep = draw(L.creep); C.heard = 1.2; notable(); emit('creep', { cam: C.hide || 'cabin', kind: R() < 0.5 ? 'pluck' : 'claw', side: 2 * R() - 1 }); }
      if (!C.watched) { C.comes -= dt; if (C.comes <= 0) caught(C, 'loose'); }
    }

    /* ------------------------------------------------------- the small ones */
    const deck = ['knock', 'creak', 'knock', 'creak'];
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    let scareAt = draw(K.scares.first), scareFor = 0;
    /** a knock or a creak in the walls, and only when nobody is there: it must never be taken for one of them */
    function small(dt) {
      if (S.scare) { scareFor -= dt; if (scareFor <= 0) { const k = S.scare; S.scare = null; emit('scare', { kind: k, on: false }); } return; }
      if (!deck.length) return;
      scareAt -= dt;
      if (scareAt > 0) return;
      if (scareAt < -K.scares.wait) { scareAt = K.scares.wait; if (S.t > S.len - 20) deck.length = 0; return; }        // its moment never came
      if (anyLast() || B.there || S.backup.there || S.resurfacer.there || you.still <= 0.7 || tab.k > 0 || you.hold || you.at !== 'middle') return;
      S.scare = deck.shift(); scareAt = draw(K.scares.every); scareFor = 1.7;
      emit('scare', { kind: S.scare, on: true });
    }

    /* ------------------------------------------------------- one step */
    let hushAt = draw(K.hush.every), hushFor = 0, sinceLast = 1e9;
    function go(dt) {
      if (S.over) return;
      S.t += dt;
      if (!script) {
        const h = Math.min(K.hours, Math.floor(S.t / K.hourSecs + 1e-9));
        if (S.t >= S.len - 1e-6) { clock(K.hours * 60); S.over = { won: true, by: null, why: null, at: null, t: S.t, hour: 6 }; emit('won'); return; }
        clock(minutes(S.t));
        if (h !== S.hour) { S.hour = h; newHour(); emit('hour', { hour: h }); if (h === 5) emit('storm'); }
        S.part = S.t / K.hourSecs - S.hour;
        if (S.hour === 5 && S.storm < 1) S.storm = Math.min(1, S.storm + dt / K.storm);
      }
      sinceLast = anyLast() ? 0 : sinceLast + dt;

      /* you */
      if (you.nextFor > 0) { you.nextFor -= dt; if (you.nextFor <= 0) you.next = null; else if (you.next && !you.hold && canUse()) then(); }
      walk(dt);
      if (S.over) return;
      if (you.lift && you.at === 'middle' && you.goal === 'middle') lift(true);
      const here = tab.want ? 'tablet' : you.at;
      if (spent && (!you.use || here !== spent)) spent = null;
      if (you.use && !you.hold && !spent && here && here !== 'middle') take();
      if (you.hold) {
        you.held += dt;
        if (you.hold === 'log') {
          you.done += dt / K.log;
          if (you.done >= 1) {
            const f0 = S.fire;
            S.fire = Math.min(1, S.fire + K.logAdd); emit('log', { what: 'on' });
            if (f0 < K.stone && S.fire >= K.stone) emit('fire', { what: 'high' });
            if (mods.once) you.use = false;
            you.done = 1; drop(); slid = you.use;
          }
        } else if (you.hold === 'wind') {
          S.wound = Math.min(1, S.wound + dt / K.wind);
          if (S.wound >= 1) { emit('wound'); newSpring(); spent = 'tablet'; if (mods.once) you.use = false; drop(); }
        } else if (you.hold === 'bellows') S.fire = Math.min(1, S.fire + K.bellows * dt);
      }

      /* the tablet */
      if (tab.want && tab.k < 1) { tab.k = Math.min(1, tab.k + dt / K.tablet.rise); if (tab.k === 1) { tab.up = true; camFor = 0; } }
      else if (!tab.want && tab.k > 0) tab.k = Math.max(0, tab.k - dt / K.tablet.rise);
      if (tab.dead > 0) { tab.dead -= dt; if (tab.dead <= 0) { tab.dead = 0; tab.black = false; camFor = 0; emit('tablet', { what: 'ready' }); } }      // still up: the picture comes back
      if (shows()) {
        camFor += dt;
        if (!script) tab.charge -= dt / K.tablet.charge;
        if (!tab.warned && tab.charge < K.tablet.low) { tab.warned = true; emit('tablet', { what: 'low' }); }
        if (tab.charge <= 0) { tab.charge = 0; tab.black = true; tab.dead = K.tablet.dead; if (you.hold === 'wind') { if (mods.once) you.use = false; drop(); } emit('tablet', { what: 'dead' }); }
      } else if (!tab.want || tab.black) { tab.charge = Math.min(1, tab.charge + dt * K.tablet.back / K.tablet.charge); if (tab.charge > K.tablet.low) tab.warned = false; }
      look();

      /* the fire */
      if (!script) {
        const f0 = S.fire;
        S.fire = Math.max(0, S.fire - dt / K.lasts[S.hour] * (mods.cold ? K.cold : 1));
        if (f0 >= K.stone && S.fire < K.stone) { emit('fire', { what: 'low' }); if (S.resurfacer.level > 0) notable(); }
        if (f0 > 0 && S.fire <= 0) emit('fire', { what: 'out' });
      }

      /* the metronome and the Case */
      if (C.i === 0 && !C.stopped) ticking(dt); else { getsOut(dt); if (S.over) return; }

      /* quiet stretches */
      calm += dt;
      if (!script) {
        if (S.hush) { hushFor -= dt; if (hushFor <= 0) { S.hush = false; hushAt = draw(K.hush.every); emit('hush', { on: false }); } }
        else { hushAt -= dt; if (hushAt <= 0 && !anyLast() && !LASTS[0].there && !LASTS[1].there) { S.hush = true; hushFor = draw(K.hush.secs); emit('hush', { on: true }); } }
        /* too long with nothing: whoever was next comes now. The Brace doesn't count: nobody would notice */
        if (S.hour > 0 && calm > K.most_quiet) {
          let next = null;
          for (const f of LASTS) if (f.level > 0 && !f.there && (f.id !== 'backup' || !(f.shy > 0 || watched())) && !f.isLit && !(f.id === 'resurfacer' && f.i === 1 && S.fire >= K.stone) && (!next || f.wait < next.wait)) next = f;
          const come = next ? calm > K.most_quiet * Math.max(1, 8 / next.level) : C.level > 0 && (C.i === 1 || S.wound > K.slow);
          if (come && S.hush) { S.hush = false; hushAt = draw(K.hush.every); emit('hush', { on: false }); }
          if (come && !next) { if (C.i) C.creep = 0; else kickIn = 0; }
          if (come && next) {
            if (next.id === 'backup' && next.i === 0) put(next, 1);     // straight on to the snow: only that can be heard
            next.wait = 0; next.now = true;
          }
        }
      }

      /* the light, then the three who walk */
      light(dt);
      if (S.over) return;
      limp(dt);
      for (const f of WALKERS) {
        f.since += dt;
        if (f.there) { if (f === B) behind(dt); else standing(f, dt); if (S.over) return; continue; }
        if (script || !(f.level > 0)) continue;
        if (f.id === 'backup') { if (watched()) { if (tab.up) f.shy = K.shy.backup; continue; } if (f.shy > 0) { f.shy -= dt; if (!f.now) continue; } }
        if (f.isLit) continue;
        if (f === B && f.place === 'path') { if (S.sees.brace && !f.shy) f.shy = K.shy.brace; if (f.shy > 0) { f.shy = f.shy > dt ? f.shy - dt : -1; f.since -= dt; continue; } }          // seen on Path it stands still, on the picture as well: once each time it comes up the path, or nobody would ever have to go to the door
        if (f.wait > 0 && (!S.hush || f.now)) f.wait -= dt;
        if (f.id === 'resurfacer' && S.fire <= 0 && f.wait > 1.5) f.wait = 1.5;
        if (f.wait > 0) continue;
        if (f.id === 'resurfacer' && f.i === 1 && S.fire >= K.stone) { f.now = false; home(f, 'hot'); continue; }
        if (f.i === WAY[f.id].length - 2 && (anyLast() || (f === B && you.at === 'door' && you.beam && !you.hold))) continue;         // nobody comes up while a last chance is on
        f.now = false;
        forward(f);
      }
      if (!script) small(dt);
    }
    function step(dt) {
      go(dt);
      if (script) script.step(dt, ev);
      if (!ev.length) return NONE;
      const out = ev; ev = ev2; ev.length = 0; ev2 = out;
      return out;
    }

    /** the Brace is only heard at the door and the Backup only at the window */
    const hears = id => (id !== 'brace' && id !== 'backup') || (you.at === COMES_TO[id] && tab.k === 0);
    function near(id) {
      if (!hears(id)) return 0;                                 // nothing may give them away
      if (id === 'brace') return B.there ? NEAR.door : 0;
      if (id === 'case') return C.i ? 0.7 : C.level > 0 && S.wound < K.slow ? 0.7 * (1 - S.wound / K.slow) : 0;
      const f = S[id];
      return f.last > 0 ? 1 : NEAR[f.place];
    }
    const dread = () => 1 - (1 - 0.9 * near('backup')) * (1 - 0.9 * near('case')) * (1 - 0.9 * near('resurfacer'));
    function loud(id) {
      if (!hears(id)) return 0;
      const f = S[id], here = HEARD[where()][COMES_TO[id]];
      if (f.last > 0) return Math.max(0.75, here);              // the Resurfacer's last chance is heard everywhere
      if (f.there && f !== S.resurfacer) return 1;
      const own = id === 'brace' ? (legs.left > 0 ? 0.8 * legs.left / legs.of : 0) : id === 'case' ? (C.i ? 0.7 * Math.min(1, C.heard) : C.stopped ? 1 : 0.8)
        : f.there ? 0.7 : id === 'backup' ? [0, 0.08, 0.25][f.i] : [0.08, 0.5][f.i];
      return own * here * (tab.k > 0 ? HISS : 1) * (1 - (1 - STORMY) * S.storm);
    }
    return { S, press, step, near, hears, dread, loud, does, walkTo, clock, put: (id, i) => put(S[id], i), emit, forward: id => forward(S[id]), over: () => S.over };
  }

  /* ==================================================================== THE WORDS */
  /* {hold} and so on are filled in for the mouse, the arrow keys, touch, and "press once" (fill, below). With a capital they begin a sentence.
     The arrow keys go with F: on a Mac, Ctrl and an arrow is another desktop */
  const HANDS = {
    mouse: {
      door: 'Move the mouse to look around, and to the left edge to run to the door', window: 'Move the mouse to the bottom edge to go back, and then to the right edge for the window', fire: 'Go back, and then move the mouse to the top edge for the fire',
      lift: 'Move the mouse to the bottom edge to go back, and there again for the tablet', lower: 'Move the mouse to the bottom edge', again: 'Move the mouse to the left edge',
      hold: 'Hold Shift', shut: 'Hold Shift', cover: 'Hold Shift', light: 'Hold Ctrl', shine: 'Hold Ctrl', path: 'Click Path', cabin: 'Click Cabin', wind: 'Hold Shift, or the mouse button on Wind,'
    },
    keys: {
      door: 'Press ← to run to the door', window: 'Press ↓ to go back, and then → for the window', fire: 'Press ↓ to go back, and then ↑ for the fire',
      lift: 'Press ↓ to go back, and then T for the tablet', lower: 'Press T', again: 'Press ←',
      hold: 'Hold Shift', shut: 'Hold Shift', cover: 'Hold Shift', light: 'Hold F', shine: 'Hold F', path: 'Press → until you see the path', cabin: 'Press → until you see the cabin', wind: 'Hold Shift'
    },
    touch: {
      door: 'Tap the left edge to run to the door', window: 'Tap the bottom edge to go back, and then the right edge for the window', fire: 'Tap the bottom edge to go back, and then the top edge for the fire',
      lift: 'Tap the bottom edge to go back, and there again for the tablet', lower: 'Tap the bottom edge', again: 'Tap the left edge',
      hold: 'Hold a finger on the fire', shut: 'Hold a finger on the door itself', cover: 'Hold a finger on a shutter', light: 'Hold a finger on the dark', shine: 'Hold a finger on the glass', path: 'Tap Path', cabin: 'Tap Cabin', wind: 'Hold a finger on Wind'
    },
    once: { hold: 'Press Shift', shut: 'Press Shift', cover: 'Press Shift', light: 'Press Ctrl', shine: 'Press Ctrl', wind: 'Press Shift, or click Wind,' },
    onceKeys: { hold: 'Press Shift', shut: 'Press Shift', cover: 'Press Shift', light: 'Press F', shine: 'Press F', wind: 'Press Shift' },
    onceTouch: { hold: 'Tap the fire', shut: 'Tap the door itself', cover: 'Tap a shutter', light: 'Tap the dark', shine: 'Tap the glass', wind: 'Tap Wind' }
  };
  /** the words of a line for these hands: { touch, keys, once } */
  function fill(text, how) {
    how = how || {};
    const all = how.touch ? HANDS.touch : how.keys ? HANDS.keys : HANDS.mouse, one = !how.once ? null : how.touch ? HANDS.onceTouch : how.keys ? HANDS.onceKeys : HANDS.once;
    return text.replace(/\{(\w+)\}/g, (m, k) => { const n = k.toLowerCase(), w = (one && one[n]) || all[n]; return w === undefined ? m : k[0] === k[0].toUpperCase() ? w : w[0].toLowerCase() + w.slice(1); });
  }
  const words = {
    names: { backup: 'The Backup', brace: 'The Brace', case: 'The Case', resurfacer: 'The Resurfacer' },
    hours: ['12 a.m.', '1 a.m.', '2 a.m.', '3 a.m.', '4 a.m.', '5 a.m.', '6 a.m.'], before: '11 p.m.'
  };
  /* the ready-made nights. Home alone takes the one who isn't asleep: ready('alone', 'case') */
  const READY = [
    { id: 'twenty', name: 'All twenty', line: 'All four of them at 20.', levels: { backup: 20, brace: 20, case: 20, resurfacer: 20 }, mods: {} },
    { id: 'dark', name: 'Lights out', line: 'The flashlight doesn\'t work.', levels: { backup: 7, brace: 7, case: 7, resurfacer: 7 }, mods: { dark: true } },
    { id: 'cold', name: 'Cold snap', line: 'The fire burns twice as fast.', levels: { backup: 8, brace: 8, case: 8, resurfacer: 8 }, mods: { cold: true } },
    { id: 'deaf', name: 'Deaf ear', line: 'There is no sound at all. Visual cues are allowed.', levels: { backup: 10, brace: 10, case: 10, resurfacer: 10 }, mods: { deaf: true } },
    { id: 'alone', name: 'Home alone', line: 'One of them at 20. The other three stay asleep.', levels: { backup: 0, brace: 20, case: 0, resurfacer: 5 }, mods: {} }
  ];
  function ready(id, who) {
    const r = READY.find(x => x.id === id), o = { levels: Object.assign({}, r.levels), mods: Object.assign({}, r.mods) };
    /* the Brace only comes in when you walk away from the door. Without a reason to do that nobody could lose, so with it the Resurfacer is up as well, slowly */
    if (id === 'alone' && who) for (const k of IDS) o.levels[k] = k === who ? 20 : k === 'resurfacer' && who === 'brace' ? 5 : 0;
    return o;
  }

  /* ==================================================================== THE TUTORIAL
     One step after the other. say: the line. come: who comes one place nearer, and s after the step began. put: who stands where when it begins.
     set: fire or wound. need: s you have to hold in it. may: what works in it (everything else does nothing; letting go always works, and in the pause before a step,
     and in a step that only has `secs`, so does what the next one asks for, so nobody who is quick loses a key). want: the event that ends it (none: `secs`
     does). pause: s before the next. warn: s after somebody has come until its last chance starts (1.8), which never runs out here. wrong: the line for a
     mistake, by its why (nothing happens to you). */
  const TUTORIAL = [
    { id: 'clock', say: 'It\'s almost midnight. When the clock over the fire says 12 AM, four of my own things will come for you.', secs: 5, set: { fire: 0.4, wound: 0.3 } },
    { id: 'door', say: '{Door}.', put: { brace: 'path' }, may: ['door'], want: ['there', 'door'], pause: 0.4 },
    { id: 'path', say: 'The latch is broken, so the door never stays shut. If it\'s quiet outside, {light} to see who\'s out there.', may: ['beam'], want: ['gone', 'brace'], pause: 0.9 },
    { id: 'hold', say: 'That was the Brace, my knee exoskeleton, and it\'s already back. Those are its motors, right outside, and light would let it in. {Shut} to keep the door shut until it walks away.', put: { brace: 'path' }, come: ['brace', 0.1], need: 2, may: ['use', 'beam'], want: ['gone', 'brace'], pause: 0.5,
      wrong: { lit: 'Leave the light off, it\'s right there. {Shut} to keep the door shut.', early: 'It\'s still there. {Shut} to keep the door shut, and don\'t let go until it walks away.' } },
    { id: 'window', say: '{Window}.', put: { backup: 'snow' }, may: ['middle', 'window'], want: ['there', 'window'], pause: 0.4 },
    { id: 'snow', say: 'The Backup is my goalie gear, and it\'s too dark to see it coming. Listen first. If the glass is quiet, {shine} for two seconds to send it back.', may: ['beam'], want: ['gone', 'backup'], pause: 0.6 },
    { id: 'glass', say: 'Now it\'s breathing on the glass, and light would bring it in. {Cover} to close the shutters until the pounding stops.', put: { backup: 'snow' }, come: ['backup', 0.3], need: 2, may: ['use', 'beam'], want: ['gone', 'backup'], pause: 0.5,
      wrong: { lit: 'Leave the light off, it\'s right there. {Cover} to close the shutters.', early: 'That was too soon. Don\'t let go until the pounding stops.' } },
    { id: 'fire', say: '{Fire}.', may: ['middle', 'fire'], want: ['there', 'fire'], pause: 0.3 },
    { id: 'log', say: 'The fire is getting low. {Hold} to put a log on.', may: ['use'], want: ['log', 'on'], pause: 0.4 },
    { id: 'chimney', say: 'When it\'s low, the Resurfacer comes down the chimney. {Hold} to work the bellows until its engine is gone.', put: { resurfacer: 'roof' }, come: ['resurfacer', 0.1], need: 2.1, may: ['use'], want: ['gone', 'resurfacer'], pause: 0.5,
      wrong: { early: 'That was too soon. Don\'t stop until the engine is gone.' } },
    { id: 'tablet', say: '{Lift}.', put: { brace: 'door' }, may: ['middle', 'tablet up'], want: ['tablet', 'up'], pause: 0.5 },
    { id: 'silent', say: 'You can\'t hear the Brace from here, only at the door, so look for it on the cameras. {Path}.', may: ['cam'], want: ['cam', 'path'], pause: 0.5 },
    { id: 'behind', say: 'It\'s at the door again. If you go to the window or the fire now, it can come in behind you.', secs: 5, may: ['cam'] },
    { id: 'cabin', say: 'The metronome behind you keeps my viola case shut. {Cabin}.', may: ['cam'], want: ['cam', 'cabin'], pause: 0.5 },
    { id: 'wind', say: '{Wind} to wind it up. If it stops, the Case gets out, hides, and comes for you.', may: ['use'], want: ['wound'], pause: 0.5 },
    { id: 'lower', say: 'The tablet lasts {charge} seconds and charges while it\'s down. {Lower} to put it down.', may: ['cam', 'use', 'tablet down'], want: ['tablet', 'down'], pause: 0.4 },
    { id: 'last', say: 'The Brace is still at the door. {Again}, and hold the door shut.', need: 1.6, may: ['door', 'use', 'beam'], want: ['gone', 'brace'], pause: 0.6,
      wrong: { lit: 'Leave the light off, it\'s right there. {Shut} to keep the door shut.', early: 'It\'s still there. {Shut} to keep the door shut, and don\'t let go until it walks away.' } },
    { id: 'ready', say: 'You only hear the Backup at the window, too, so keep going back to check. Don\'t let any of the four get you before 6 a.m.', secs: 5.6 }
  ];
  const ENDING = { lamp: 0.9, strike: 2 };                    // s in the dark before the clock strikes; s from there to midnight

  function tutorial(o) {
    o = o || {};
    const how = Object.assign({ touch: false, keys: false, once: !!(o.mods && o.mods.once) }, o.say), words_ = t => fill(t.replace('{charge}', String(K.tablet.charge)), how);
    let i = -1, at = 0, after = -1, come = null, ending = 0, clock = 0, out = false; const early = { use: false, beam: false };
    const name = (a, v) => (a === 'go' ? v : a === 'tablet' ? 'tablet ' + ((v === undefined ? !N.S.tablet.want : !!v) ? 'up' : 'down') : a);
    const allows = (st, n) => !!st && !!st.may && st.may.includes(n);
    /** what this step asks for is so already */
    function so(st) {
      const w = st && st.want, S = N.S;
      return !!w && (w[0] === 'there' ? S.you.at === w[1] : w[0] === 'cam' ? S.tablet.cam === w[1] && S.tablet.up : w[0] === 'tablet' ? (w[1] === 'up' ? S.tablet.up : !S.tablet.want && S.tablet.k === 0) : false);
    }
    const script = {
      warn: () => { const st = TUTORIAL[i]; return st && st.warn !== undefined ? st.warn : 1.8; },
      may(a, v) {
        const once = N.S.mods.once, holds = (a === 'use' || a === 'beam') && !(once && a === 'use');       // "Press once" can change in a pause
        if (holds && !v) { early[a] = false; return true; }                                      // letting go always works
        const st = TUTORIAL[i], n = name(a, v), ok = (after < 0 && allows(st, n)) || ((after >= 0 || !!st && !st.want) && !(once && a === 'use') && allows(TUTORIAL[i + 1], n));
        if (holds) early[a] = !ok;                                                               // it's down before its time: it counts from the step it's meant for
        if (a === 'tablet' && ok) early.use = early.beam = false;
        return ok;
      },
      oops(id, why) { const st = TUTORIAL[i], w = st && st.wrong && st.wrong[why]; const text = w ? words_(w) : ''; if (text) N.S.lesson.text = text; N.emit('oops', { id, why, text }); },
      step(dt, ev) {
        if (out) return;
        if (ending) {
          clock += dt;
          if (ending === 1 && clock >= ENDING.lamp) { ending = 2; clock = 0; N.clock(0); N.emit('strike'); }
          else if (ending === 2 && clock >= ENDING.strike) { out = true; N.emit('midnight'); }
          return;
        }
        if (i < 0) { next(); return; }
        const st = TUTORIAL[i];
        at += dt;
        if (early.use) N.press('use', true);
        if (early.beam) N.press('beam', true);
        if (come && at >= come[1]) { const id = come[0]; come = null; N.forward(id); N.S[id].need = st.need; }
        if (after >= 0) { after -= dt; if (after < 0) next(); return; }
        if (st.want) {
          let met = so(st);
          for (let k = 0; k < ev.length && !met; k++) { const e = ev[k]; met = e.name === st.want[0] && (st.want[1] === undefined || e.id === st.want[1] || e.what === st.want[1] || e.place === st.want[1] || e.cam === st.want[1]); }
          if (met) { after = st.pause || 0; N.S.lesson.done = true; }
        } else if (at >= st.secs || (at > 1.5 && so(TUTORIAL[i + 1]))) next();
      }
    };
    const N = night({ seed: o.seed, mods: o.mods, script });
    N.S.lesson = { i: 0, id: '', text: '', of: TUTORIAL.length, done: false };
    function next() {
      i++; at = 0; after = -1; come = null;
      const st = TUTORIAL[i], S = N.S;
      if (!st) { end(); return; }
      N.clock(-8 + Math.floor(7 * i / (TUTORIAL.length - 1)));                                   // 11:52 to 11:59
      if (st.set) { if (st.set.fire !== undefined) S.fire = st.set.fire; if (st.set.wound !== undefined) S.wound = st.set.wound; }
      if (st.put) for (const id in st.put) N.put(id, WAY[id].indexOf(st.put[id]));
      if (st.need && st.want && S[st.want[1]] && S[st.want[1]].there) S[st.want[1]].need = st.need;
      come = st.come || null;
      S.lesson.i = i; S.lesson.id = st.id; S.lesson.text = words_(st.say); S.lesson.done = false;
      N.emit('say', { step: st.id, text: S.lesson.text });
    }
    function end() { if (N.S.tablet.want) { i = TUTORIAL.length - 1; after = -1; N.S.tablet.want = N.S.tablet.up = false; } ending = 1; clock = 0; N.S.lesson.text = ''; N.S.lesson.id = 'end'; i = TUTORIAL.length; N.emit('lamp'); }
    N.skip = () => { if (!ending) end(); };
    return N;
  }

  NIGHT.rules = { K, MAIN, CURVE, IDS, PLACES, CAMS, HIDES, WAY, POSE, CAM_OF, COMES_TO, SIDE, HOLD_OF, HEARD, NEAR, READY, ready, TUTORIAL, words, fill, rng, time, night, tutorial };
})();
