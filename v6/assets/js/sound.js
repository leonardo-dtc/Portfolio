'use strict';
/* v6 · the pixel edition · sound.js: every sound of the site.
   Owner: the sound builder (rounds three and four). Contract: v6/BUILD.md,
   "Round three", "Sound", and "Round four", "The player". Round four plays
   recordings: the effects and beds tools/v6-audio-build.py cut into
   assets/audio/ (sounds.json; SOURCES.md says where each came from) and the
   two pieces tools/v6-music-build.py made (music.json). Every other sound, and
   every sound whose file is missing, late or broken, is synthesized here with
   Web Audio as in round three. Same-origin files only, no libraries. engine.js
   defines a silent stand-in (V6.sound); this file fills that same object in,
   so a call made before it loads, or if it fails, still does nothing harmful.

   THE API (V6.sound)
     play(name, o)    a one-shot. o = { gain (times, default 1, at most 2),
                      pan (-1 .. 1), rate (pitch and speed, default 1), delay (s),
                      x (art px across V6.stage.W: pans it, gently, by half) }.
                      An unknown name is silent.
     loop(name, o)    a bed -> { set({ gain, x, pan }), stop(fade) }. It fades in
                      over 0.45 s and out over fade (default 0.45 s); set() eases
                      the gain (a gust) in about 0.3 s. One bed per name: asking
                      for a bed that is already playing returns its handle.
     music(name, o)   'bach', 'bruch' (music.json's pieces): a recording played
                      once -> { stop(fade), piece, state, dur, pos() } (THE PIECES).
                      'summer': the synthesized phrase -> { stop(fade) } (THE PHRASE).
     pieces()         music.json's pieces in its order, without the strokes ([]
                      before it loads): { name, title, short, recording, year,
                      licence, licenceUrl, source, credit, changes, dur, rests, ... }
     credits()        every source of sounds.json and music.json, the CC BY ones
                      first: { id, kind ('sound' | 'music'), title, by, url, licence,
                      licenceUrl, credit ('required' | 'courtesy'), names, and a
                      sound's note or a piece's year and changes when there are any }
     on               the visitor's choice; localStorage 'v6.sound' = 'on' | 'off',
                      on by default (set when this file loads; main.js reads it)
     set(on)          saves it, applies it (a 150 ms fade, then the context
                      sleeps; on again: a soft ui.toggle) and emits V6.emit('sound', on)
     stub             false (engine.js's stand-in says true)
   THE EVENTS (V6.emit)
     'sound'          on, from set()
     'sound:note'     { name, i, midi, dur } as each note of a phrase, or each bow
                      stroke of a piece, starts (midi null for a recording; dur in s)
     'sound:music'    { name, phase } for a piece: 'wait'; 'start' (dur); 'rest'
                      (until: the soloist rests until that many s from the start);
                      'solo'; 'end' (why: 'done' | 'stop' | 'off'); 'fail' (then
                      the phrase plays under the same handle)
     'sound:ready'    { what, name } as something becomes ready: 'manifest'
                      ('sounds' or 'music'), 'sprite' ('ui', 'world', 'rooms'), 'bed'
                      ('amb.wind' ...) or 'piece' ('bach' ...)
   Checking aids (dev/sound.html, tools/v6-sound-levels.mjs):
     _render(name, seconds, seed, raw, opt) -> Promise of a Float32Array: the
                      sound rendered offline in a fresh context at 48 kHz through
                      the same buses (the left channel, then the right). A recorded
                      name: one take (opt.take, else one picked by the seed) read
                      from 0.02 s at rate 1, the window and gain the site uses; a
                      recorded bed: its loop from loop[0], faded in; 'music:bach':
                      the start of the piece; 'music:summer': the phrase.
                      'synth:' + name renders the synthesized version of a recorded
                      name. raw: a synthesized bed's own mix, unscaled and straight
                      out (to measure its NORM). Seeded, so a level repeats. It
                      fetches and decodes what it needs, with or without a context.
     _catalogue       [[group, [names]]] as in BUILD.md, plus the extras and the pieces
     _class(name)     'ui' | 'tick' | 'him' | 'game' | 'bed' | 'music' (its level target)
     _dur(name)       how long to render it for (s): a recorded name its longest
                      take's window, a recorded bed 1.2 s and one turn of its loop
     _source(name)    { kind: 'recorded', title, by, licence, takes, ready } or
                      { kind: 'synthesized' }
     _play(name, o, how), _loop(name, o, how)   how 'rec' | 'synth': only that version
     _piece(name)     a piece's whole entry, strokes and rests included
     _addPieces(json, base)   more pieces (dev/audio/alt.json), for music() only
     _duck(kind)      'term' | 'game' | 'none': the ducking, by hand; without an
                      argument, what it is: { want, gain, hz }
     _loaded()        a promise: both manifests have arrived or failed
     _files()         every file asked for: { url, what, name, state, bytes }
     _stats           { started, recorded, synth: { name: n }, skipped: n } since load
     _takes()         the take each recorded name played last: { name: index }
     _beds()          the beds asked for and what each is playing, phrases, the piece

   THE BEHAVIOUR
     One AudioContext, made and resumed inside the first pointerdown, keydown,
     touchend or click (listeners on window, capture phase, kept for later
     resumes: iOS interrupts). Nothing plays before it: a one-shot asked for
     earlier is dropped; a bed asked for earlier starts when the context does,
     if it is still wanted; a phrase keeps its time silently; a piece waits.
     Sound off: no context is made, or the running one fades and sleeps. The
     tab hidden: the context sleeps (the phrase's clock and a piece stop too)
     and wakes when it shows. Motion off does not mute.
     Files: sounds.json and music.json are fetched when this file loads, from
     assets/audio/ next to this file's own folder (its URL, captured as it
     loads), same origin only. If either fails, what it would have described
     stays synthesized, without an error. When the context starts, the sprites
     are fetched and decoded, the interface's first; a bed's file when loop()
     asks for it, a piece's when music() does, once there is a context (asked
     for before the first click, it waits for it: nothing but the two manifests
     loads until then); each is decoded once, in the live context, and its
     AudioBuffer reused.
     One-shots: a recorded name whose sprite is ready plays one of its takes,
     at random but never the one it played last (names with steps go by step:
     ui.resolve's four bell-tree notes climb as the synthesized tink does), at
     rate x (1 + vary x u), u in -1 .. 1, reading its window from 30 ms before
     the take to 60 ms after it (clamped to the buffer); ui.wipe is panned left
     to right over its length, with the machine. Not ready, or failed: the
     synthesized sound plays. Polyphony: each one-shot has a cap (3 by
     default; footsteps and strides 1, so they never overlap themselves): the
     oldest is cut in 15 ms to make room. The same name at the same pitch
     inside 30 ms is one sound (several photos resolving at once); a few names
     also keep a least gap (GAP: term.move one per 60 ms, term.key 25 ms,
     ui.hover 60 ms). At most 40 voices in all. An egg.N note silences a
     bubble's emote blip within 120 ms of it, either way round (egg.js does
     both on one click). No hover sounds: ui.hover is only played by hand (the
     dev page); the laptop's menu keeps its term.move tick (room-terminal.js).
     Beds: a recorded bed loops its decoded buffer between loop[0] and loop[1],
     from a random place in the loop, through its gain straight to the amb bus
     (no NORM, no clipper: the files are levelled already). Until it is ready
     the synthesized bed plays, and crossfades to it over 1 s when it is. A
     bed is panned only when it is given x or pan (the lantern); unpanned, it
     plays at the level the levels tool measures.
     Ducking: while the laptop's screen (scene 'terminal') is on, the amb bus
     dips 6 dB through a lowpass at 1 kHz; while a game ('game-...') is, it
     dips 12 dB; each eases over 0.4 s and back, following V6.on('route') and
     V6.active(). The laptop's own whirr (amb.term, OWN) is not ducked by its
     own screen: it would sit 6 dB under the beds' level there, its only place.
     The pond stops its beds as it hides, so its wind is kept on behind the
     laptop's screen (behind), dipped and muffled, until he is back; the hut and
     the games have no bed, so a game has nothing to dip.
     The graph: each voice -> its group's bus -> the master -> a 9 kHz
     lowpass (nothing stings up there) -> a gentle compressor (-18 dB, 3:1,
     knee 12) -> the speakers. The game bus has its own 5.2 kHz lowpass (chip
     waves, softened); the music bus a dry path and a 1.6 s room for the
     phrase, and a dry path only for the pieces (the recordings carry their own
     room); the amb bus the ducking; each synthesized bed a normalizing gain
     and a soft clipper (see the beds).

   THE PIECES: V6.sound.music('bach' | 'bruch')
     music.json's recordings: the Bach Prelude (a CC0 recording by Chris) and
     the opening of Bruch's first concerto (Albert Sammons, 1925, public
     domain). A piece waits (state 'wait') until sound is on, the context runs
     and its file is decoded, then plays once from the start through the dry
     music path at its gain and ends (state 'end'); it never loops. One piece
     at a time: asking for the one that is waiting or playing returns its
     handle; asking for another stops it over 0.6 s ('end', why 'stop').
     Sound turned off fades a playing piece out over 0.15 s and ends it (why
     'off'); turning sound on again does not restart it (the stage asks
     again); a piece still waiting keeps waiting. The tab hidden: it pauses
     with the context and goes on where it was. Its bow strokes (notes: [t, d])
     and rests ([t0, t1]) are timed on the audio clock from the moment the
     source starts, scheduled 120 ms ahead by the pump the phrase uses, and
     each 'sound:note' (or 'rest', 'solo') is emitted as it is heard (the
     output latency allowed for). A file that fails, or is not ready after 8 s
     of sound on and running: 'fail', and the synthesized phrase plays once in
     its place under the same handle (its notes carry the piece's name), then
     'end'. If music.json itself fails, music('bach') and music('bruch') play
     the phrase in a loop, as round three did, until they are stopped.

   THE LEVELS (tools/v6-sound-levels.mjs renders each sound offline and checks
   them against BUILD.md: the interface peaks at or under -24 dBFS, his steps
   and actions -20, beds near -40 RMS with peaks under -30, the phrase and the
   pieces -12, the pieces within 3 dB of each other in RMS, the games -18; and
   within a group about 6 dB RMS of each other). Ticks (the laptop's key and cursor
   ticks, which come in runs) are a class of their own, peaks at or under -30,
   out of the interface's spread. A recorded name's level is its gain in
   sounds.json (dB at its bus; a piece's in music.json, at the dry path; the
   audio and music builders set them, measured the way _render reads a take:
   a fresh context, the window from 0.02 s, rate 1). A synthesized one's is
   BUS below (each group's trim) and LEVEL (each sound's own), both in dB, in
   one place. The compressor starts cold in a fresh context, so in the running
   site a one-shot plays some 4 to 7 dB over what the tool reports, recorded
   or not. Measured as the site plays them (the worst take or seed, RMS over
   the part that sounds; 84 names, none flagged): the interface RMS -43.1
   (ui.page) to -38.1 (term.on), peaks -24.1 at most (ui.wipe); ticks -46.5 and
   -45.8; him -41.8 (page.flip) to -36.1 (glove.save), peaks -20.2 at most
   (hut.door.open); games -36.0 to -31.0, peaks -19.1 at most; beds -42.5
   (amb.lantern) to -39.5 (amb.stage), peaks -31.0 at most; the pieces peak at
   -12.0 (bach) and -15.3 (bruch), RMS -31.4 both, and the phrase, which
   stands in for a piece whose file fails, is as loud (peaks -22.9, RMS -31.3).

   HIS ACTIONS (V6.leo.onFrame, for instances drawn in the last two frames,
   panned by where he was drawn, L.drawn.ax):
     walk     the contact frames 0 and 3 (the heel lands; 180 ms frames) -> 'step.' + L.surface
     glide    the pushes, frames 0 and 2 -> skate.stride; leaving the glide -> skate.stop
     butterfly  frame 2 (the pads hit the ice) -> pad.save
     glove    frame 1 (the catch) -> glove.save; blocker frame 1 -> glove.save, lower
     write    as it starts -> page.flip (the notebook opens); the strokes, frames 0
              to 3 -> write; type: the burst, frames 0 to 7 -> type (a tick a frame,
              now and then a second, softer one)
     raise    frame 1 (the lantern comes up) -> lantern.lift
     sitdown  frame 1 (onto the seat) -> sit
     emote    a bubble -> emote, its pitch by the kind ('!' highest, 'dots' lowest)
     poof     L.dress() with a poof (leo.js calls the hook as fn(L, 'poof', outfit))
     poses from other files (V6.leo.defineAction): the pond's pond-type
              (keystrokes, frames 0 to 5) -> type; pond-sit frame 1 -> sit;
              pond-lift (the case off the snow) -> a soft case.open; the camp's
              setdown frame 2 (the lantern on the snow) -> a soft lantern.lift,
              toss frame 0 (a log off the pile) -> a soft, low step.wood knock;
              the trail's trail-runwalk (his run to a far sign) as a walk.
              A pose added later whose name says walk (an even number of
              frames: contacts at the first and the middle) or sit (a one-shot:
              its last frame) is heard the same way.
     Steps, strokes and keys get a little random pitch and level when they
     are synthesized; a recorded one has its takes and its vary instead.
   THE INTERFACE (a listener here, so no part calls it): a click on a button
   or link (.btn .tab .opt .row .hot button a) -> ui.press, or ui.toggle for
   a button with aria-pressed; not the on-screen game buttons, nothing on the
   stage while a game is on screen.

   THE NAMES (every one in BUILD.md's catalogue). [R] marks a name recorded in
   round four (sounds.json: its sprite, takes, gain and vary; SOURCES.md: the
   file, the cut and the licence); the description is its synthesized
   version, which plays until the recording is ready or if it fails. The
   others are only synthesized.
   interface (bus ui)
     ui.press   [R] a soft keycap tick: a sine blip falling from 1.25 kHz and a breath of noise
     ui.hover       quieter and higher: one short sine "tk" (not played by the site any more)
     ui.open    [R] two soft triangle blips rising a fifth (D5, A5) over a hint of paper
     ui.close   [R] the same pair falling (A5, D5)
     ui.page    [R] paper: a swish of noise that rises, a few crinkles, a soft landing
     ui.resolve [R] one tiny sine "tink"; called again within 0.3 s with no rate it
                    climbs a step (E6, F#6, G#6, B6), so a photo's four steps shimmer up
                    (recorded: four bell-tree notes, C5 D5 E5 F#5, by step)
     ui.dissolve [R] a very quiet hush, 0.3 s of falling filtered noise
     ui.wipe    [R] the Zamboni: a low two-oscillator motor that chugs, a wet hiss
                    under it, panned left to right with the machine, 1.5 s
     ui.toggle  [R] a keycap pressed and let go: two small clicks with a low thock
   him (bus him)
     step.snow  [R] a crunch: a handful of tiny noise grains and a soft low thump
     step.ice       a hard boot "tock" with a thin scrape
     step.wood  [R] a hollow knock, its pitch dropping
     step.tile  [R] a hard tap with a faint ping
     step.stone [R] a dull scuff with a little grit
     skate.stride   a swell of filtered noise, "shhk", rising in pitch
     skate.stop     a hockey stop: a longer scrape that falls, with a spray of grains
     poof       [R] a soft puff of noise and a low whump
     sit        [R] a soft thud
     pad.save   [R] pads on the ice: a low thump and a spray of shavings
     glove.save     a leathery pop
     puck.hit   [R] a stick on a puck: a short clack with a wooden ring
     write      [R] a pencil stroke: a few scratchy grains
     type       [R] one key: a tiny click and a low tock
     page.flip  [R] a page turned: a longer swish with flutter, then it lands
     case.open  [R] two latches snapping (small metallic clicks), then the lid
     lantern.lift [R] a tin clink and a little rattle
     emote          a quiet blip that turns up at its end
   pond
     amb.wind   [R] (bed) low pink noise breathing through a moving filter, two slow
                    cycles out of step, and a hollow lower voice; set({ gain }) swells it
     amb.lantern    (bed) the flame: a soft low flutter, flickering, and a faint hiss
     hut.door.open [R] a latch, then a woody creak (a slow sawtooth through a narrow resonance)
     hut.door.close [R] a soft wooden thud and the latch
     ice.crack  [R] a crack, then the falling "pew" a frozen pond sings
     puck.slide     a long soft swish that falls
   stage
     stage.spot.on [R] the spotlight's clunk: a low thump with a short metallic ring
     stage.spot.off [R] the same, lower and softer, with a small falling tink
     amb.stage      (bed) a hall's room tone: dark low air and a little breath
     music:summer   the phrase, V6.sound.music('summer') (below)
     music:bach, music:bruch   the pieces (above)
   lab
     lab.knob   [R] a knob's detent: a tiny tick
     lab.slide  [R] glass on glass: two inharmonic sines ringing briefly
     lab.bubble [R] a bubble: a short sine that rises
     amb.lab    [R] (bed) a soft low hum (100, 200, 300 Hz, nothing higher) and a fan
   camp
     amb.fire   [R] (bed) random short pops (two loops of different lengths, so it
                    never repeats in a way you hear) over a low rumble that breathes
     fire.pop   [R] one bigger pop and its crackle
     fire.log   [R] a log settling: a low thud, a burst of crackle, a hiss of sparks
   terminal (bus ui)
     term.zoom      a short rising sweep (triangle, 300 Hz to 1.1 kHz) with a whoosh
     term.zoomout   the same, falling
     term.on        the laptop wakes: a soft thunk, a smooth rising tone, a faint chime
     term.off       a falling tone and a click
     term.key       a key on the laptop: a small clean tick, 15 ms (a tick: 6 dB under)
     term.move      the menu's cursor: a 30 ms triangle blip, one per 60 ms at most (a tick)
     term.select    a choice: two triangle blips rising a fifth
     amb.term   [R] (bed) the laptop's fan, very soft, and a low hum
   games (bus game; square, pulse, triangle and noise, short; all synthesized)
     game.start     a quick pulse arpeggio up (C5 E5 G5 C6)
     game.pause     two triangle blips falling; resume plays it a step higher
     game.over      four square notes falling (G4 Eb4 C4 G3)
     game.win       a pulse fanfare up (C5 E5 G5 C6, G5, C6)
     game.best      a triangle sparkle (G5 B5 D6 G6), after the over or the win
     run.jump       a pulse sweep up, "bwip"
     run.duck       a short triangle dip
     run.land       a soft thump; louder for a harder landing
     run.hit        a crash: falling noise and a square dropping
     resurface.pick two pulse notes up (B5, E6), a little higher with each puck
     resurface.turn a tiny triangle tick
     resurface.crash a splash: noise falling and a low square drop, and a spray
     icehouse.move  a tiny narrow-pulse click
     icehouse.rotate a short triangle blip up
     icehouse.drop  a block of ice landing: a low thunk with an icy edge
     icehouse.clear rows sliding out: a rising swish and a pulse arpeggio (higher for four)
     thinice.test   the stick taps the ice: a short tok
     thinice.mark   a sprig planted: a soft fwip and a pluck (lower when pulled up)
     thinice.crack  the ice gives: a crack, a falling square "pew", a splash
     thinice.clear  the pond cleared: a triangle arpeggio up
     butterfly.shot a stick slap (the pass before a one-timer: softer, higher; a slapshot lower)
     butterfly.save a muffled thump and a small blip up (glove higher, blocker lower);
                    his drop into the butterfly also lands pad.save, as on the pond
     butterfly.goal a soft low two-note horn and the net's swish
   his page
     egg.1 .. egg.5 [R] one soft note (triangle and its octave), a step higher each
                    click: G4 A4 Bb4 C5 D5 (recorded: a music box, G#4 A#4 C5 C#5 D#5)
   extras (not in the catalogue; called from the files this builder owns)
     butterfly.post off the post: a short metallic ting (game-butterfly.js)
     arcade.channel [R] the set changing channel: a breath of soft static (arcade.js)

   THE PHRASE: V6.sound.music('summer')
     A soft bowed tone: a sawtooth (and a quieter one 6 cents up) through three
     band filters for a viola's body (300 Hz, 1 kHz, 2.5 kHz) and some of the
     lowpassed sound itself; a 90 ms attack and a 160 ms release; vibrato from
     about 200 ms in, 5.2 to 5.8 Hz, +-15 cents, easing in over 0.3 s; a
     little bow noise, more at each stroke's start; a short slide into a step;
     the music bus's 1.6 s generated room (a convolver, a darkening tail).
     It plays the phrase (14.8 s), rests 2.8 s and plays it again until
     stopped (never more than 5.2 s between two notes), and emits 'sound:note'
     { name, i, midi, dur } as each note starts (i its place in the phrase).
     The notes keep time even when nothing can be heard (sound off, before the
     first click). One phrase per name. Round four's stage plays the pieces;
     the phrase stays for a piece whose file fails, and for the dev page.
     STAND-IN, NOT VIVALDI. The brief asked for a passage of Summer (L'estate,
     RV 315) confirmed from two sources readable as text. One was found: the
     Mutopia Project's LilyPond source of the solo violin part (summer2.ly,
     github.com/MutopiaProject/MutopiaProject, ftp/VivaldiA/O8/summer/
     summer-lys; Mutopia piece 336, from Performers' Facsimiles; CC BY-SA 3.0).
     A listening guide (geocities.ws/cecilian.geo/Vivaldi.htm) agrees with its
     rhythm for the Adagio's opening ("Ta-a-ai-ti Ta-a tai-ti teemri ta") but
     names no pitches, and no second text source for the pitches was found
     (no ABC; Wikipedia's scores of Summer, in French, have only the Presto;
     CCARH's Humdrum edition did not load). So the site plays an original
     phrase in G minor, Summer's key, in the viola's range (STAND_IN below),
     and the Adagio's first three bars from the Mutopia source wait beside it
     (ADAGIO, music('summer-adagio') for listening in dev/sound.html only):
     once Leonardo, who plays Summer, or a second source confirms them, set
     SUMMER_CONFIRMED = true. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  const S = V6.sound = V6.sound || {};
  const AC = window.AudioContext || window.webkitAudioContext;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const KEY = 'v6.sound';
  const noop = () => {};
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const dB = d => Math.pow(10, d / 20);
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  let rand = Math.random;   // seeded while _render builds a graph, so a level repeats
  /* where the files are: assets/audio/, beside this file's folder, from this
     file's own URL as it loads (so the site and dev/sound.html agree) */
  const SELF = (function () {
    const cs = document.currentScript;
    if (cs && cs.src) return cs.src;
    const all = document.getElementsByTagName('script');
    for (let i = all.length - 1; i >= 0; i--) if (/\/sound\.js(?:[?#]|$)/.test(all[i].src)) return all[i].src;
    return '';
  })();
  const AUDIO = (function () { try { return SELF ? new URL('../audio/', SELF).href : ''; } catch (e) { return ''; } })();

  /* ------------------------------------------------------------ levels
     BUS: each group's trim. LEVEL: each sound's own level at its bus (beds:
     at the amb bus), tuned with tools/v6-sound-levels.mjs. */
  const MASTER = 0;
  const BUS = { ui: 0, him: 0, amb: 0, music: 0, game: 0 };
  const LEVEL = {
    /* interface: RMS -42.5 (the hover) to -37 (the wipe); the press, hover, hush and resolve the quietest */
    'ui.press': -21.7, 'ui.hover': -22.1, 'ui.open': -20.8, 'ui.close': -22, 'ui.page': -16, 'ui.resolve': -19.8,
    'ui.dissolve': -16.5, 'ui.wipe': -26.9, 'ui.toggle': -15,
    'term.zoom': -25.8, 'term.zoomout': -25.8, 'term.on': -22.4, 'term.off': -23.7, 'term.key': -20.9, 'term.move': -20.7,
    'term.select': -26.2, 'arcade.channel': -20.3,
    'egg.1': -19.5, 'egg.2': -19.5, 'egg.3': -19.5, 'egg.4': -19.5, 'egg.5': -19.5,
    /* him and the world: RMS -41 (snow) to -35 (the spotlight); steps the quietest, they come often */
    'step.snow': -9.9, 'step.ice': -13.7, 'step.wood': -19.7, 'step.tile': -16.5, 'step.stone': -16.1,
    'skate.stride': -15.3, 'skate.stop': -17.5, 'poof': -17.1, 'sit': -18.8, 'pad.save': -17.4, 'glove.save': -14.9,
    'puck.hit': -14.1, 'write': -8.2, 'type': -13.6, 'page.flip': -11.8, 'case.open': -16, 'lantern.lift': -11.9, 'emote': -17.1,
    'hut.door.open': -10.2, 'hut.door.close': -17.9, 'ice.crack': -16.3, 'puck.slide': -7.4,
    'stage.spot.on': -19.3, 'stage.spot.off': -17.3, 'lab.knob': -11.3, 'lab.slide': -16, 'lab.bubble': -17.1,
    'fire.pop': -11.4, 'fire.log': -17,
    /* space (round six): the zooms and the pick with the interface, the fall with the world */
    'space.in': -22, 'space.out': -22, 'space.pick': -19, 'space.fall': -22,
    /* games: RMS -36 (the move tick) to -31 (the jingles) */
    'game.start': -19.5, 'game.pause': -22.1, 'game.over': -22.4, 'game.win': -19.5, 'game.best': -19.8,
    'run.jump': -9.6, 'run.duck': -11.9, 'run.land': -11.5, 'run.hit': -12.6, 'resurface.pick': -18.3, 'resurface.turn': -9.8,
    'resurface.crash': -13.9, 'icehouse.move': -3.3, 'icehouse.rotate': -10.8, 'icehouse.drop': -11.8, 'icehouse.clear': -16.7,
    'thinice.test': -10.6, 'thinice.mark': -10, 'thinice.crack': -9.4, 'thinice.clear': -22.1,
    'butterfly.shot': -10.3, 'butterfly.save': -14.2, 'butterfly.goal': -21.9, 'butterfly.post': -13.5,
    /* beds: RMS about -40.5 (the lantern's flame and the laptop's fan a little under,
       the fire's pops need the room); the clipper bounds every peak under -30 */
    'amb.wind': -31.2, 'amb.lantern': -33.2, 'amb.stage': -31.3, 'amb.lab': -28.4, 'amb.fire': -31.2, 'amb.term': -32.4, 'amb.space': -31.8,
    /* the phrase: as loud as the pieces it stands in for (RMS -31.3) */
    'music:summer': -24.5
  };
  const lvl = name => dB(LEVEL[name] === undefined ? -24 : LEVEL[name]);

  /* ---------------------------------------------------------- the phrase
     [midi, beats]. STAND_IN is original (see the header): G minor, 4/4,
     a pickup, three bars and a held tonic; D4 to Eb5. */
  const SUMMER_CONFIRMED = false;
  /* rest: the silence after the last note. The longest wait between two
     'sound:note' events (the last note and the rest) stays under the stage's
     5.5 s sync (room-stage.js): 5.2 s here, 4.95 s for the Adagio. */
  const STAND_IN = { bpm: 63, rest: 2.8, notes: [
    [62, 1],
    [67, 1.5], [69, 0.5], [70, 1], [74, 1],
    [75, 1.5], [74, 0.5], [72, 1], [70, 1],
    [69, 1], [70, 0.75], [69, 0.25], [67, 1], [66, 1],
    [67, 2.5]
  ] };
  /* The Adagio e piano's solo line, bars 1 to 3, from the Mutopia source
     (G5 Bb5 C5 A5 D5 Bb5 A5 G5 on the violin), an octave down for the viola;
     the 8notes editions mark it crotchet = c. 52. Single-sourced for its
     pitches: not played on the site until confirmed. */
  const ADAGIO = { bpm: 52, rest: 3.8, notes: [
    [67, 3.5], [70, 0.5],
    [60, 2], [69, 1.5], [62, 0.5],
    [70, 0.75], [69, 0.25], [67, 1]
  ] };
  const PHRASES = { summer: SUMMER_CONFIRMED ? ADAGIO : STAND_IN, 'summer-adagio': ADAGIO };
  for (const k in PHRASES) {
    const p = PHRASES[k];
    let b = 0; p.at = p.notes.map(n => { const s = b; b += n[1]; return s; }); p.len = b;
  }

  /* ---------------------------------------------------------- the catalogue */
  const CATALOGUE = [
    ['interface', ['ui.press', 'ui.hover', 'ui.open', 'ui.close', 'ui.page', 'ui.resolve', 'ui.dissolve', 'ui.wipe', 'ui.toggle']],
    ['him', ['step.snow', 'step.ice', 'step.wood', 'step.tile', 'step.stone', 'skate.stride', 'skate.stop', 'poof', 'sit',
      'pad.save', 'glove.save', 'puck.hit', 'write', 'type', 'page.flip', 'case.open', 'lantern.lift', 'emote']],
    ['pond', ['amb.wind', 'amb.lantern', 'hut.door.open', 'hut.door.close', 'ice.crack', 'puck.slide']],
    ['stage', ['stage.spot.on', 'stage.spot.off', 'amb.stage', 'music:summer']],
    ['lab', ['lab.knob', 'lab.slide', 'lab.bubble', 'amb.lab']],
    ['camp', ['amb.fire', 'fire.pop', 'fire.log']],
    ['terminal', ['term.zoom', 'term.zoomout', 'term.on', 'term.off', 'term.key', 'term.move', 'term.select', 'amb.term']],
    ['space', ['space.in', 'space.out', 'space.pick', 'space.fall', 'amb.space']],
    ['games', ['game.start', 'game.pause', 'game.over', 'game.win', 'game.best', 'run.jump', 'run.duck', 'run.land', 'run.hit',
      'resurface.pick', 'resurface.turn', 'resurface.crash', 'icehouse.move', 'icehouse.rotate', 'icehouse.drop', 'icehouse.clear',
      'thinice.test', 'thinice.mark', 'thinice.crack', 'thinice.clear', 'butterfly.shot', 'butterfly.save', 'butterfly.goal']],
    ['his page', ['egg.1', 'egg.2', 'egg.3', 'egg.4', 'egg.5']],
    ['extras', ['butterfly.post', 'arcade.channel']]
  ];

  /* ---------------------------------------------------------- buffers
     Noise (white 2 s; pink and brown 5 s, made seamless), crackle trains,
     a flicker control and the room's impulse, made once per context. */
  const BUFS = new WeakMap();
  function store(c) { let m = BUFS.get(c); if (!m) BUFS.set(c, m = {}); return m; }
  function seamless(d) { const n = d.length, gap = d[n - 1] - d[0]; for (let i = 0; i < n; i++) d[i] -= gap * (i / (n - 1)); }
  function noise(c, k) {
    const m = store(c);
    if (m[k]) return m[k];
    const sr = c.sampleRate, n = Math.floor(sr * (k === 'white' ? 2 : 5));
    const b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
    if (k === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < n; i++) {
        const w = rand() * 2 - 1;
        b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
        d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.22;
      }
    } else if (k === 'brown') {
      let l = 0;
      for (let i = 0; i < n; i++) { l = (l + 0.02 * (rand() * 2 - 1)) / 1.02; d[i] = l * 3.5; }
    } else for (let i = 0; i < n; i++) d[i] = rand() * 2 - 1;
    if (k !== 'white') seamless(d);
    return (m[k] = b);
  }
  /** a train of pops: rate a second (Poisson), mostly small, a few loud, some in clusters */
  function crackle(c, secs, rate) {
    const m = store(c), key = 'crackle' + secs;
    if (m[key]) return m[key];
    const sr = c.sampleRate, n = Math.floor(sr * secs), b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
    const pop = (i0, a) => {
      const L = Math.floor(sr * (0.0006 + rand() * 0.0035));
      for (let k = 0; k < L && i0 + k < n; k++) d[i0 + k] += (rand() * 2 - 1) * a * Math.exp(-k / (L * 0.3));
    };
    let t = rand() * 0.2;
    for (;;) {
      t += -Math.log(1 - rand() * 0.999) / rate;
      const i0 = Math.floor(t * sr);
      if (i0 >= n - sr * 0.05) break;
      const a = 0.08 + 0.92 * Math.pow(rand(), 2.4);
      pop(i0, a);
      if (rand() < 0.28) { const k = 1 + Math.floor(rand() * 3); for (let j = 0; j < k; j++) pop(i0 + Math.floor(sr * (0.004 + rand() * 0.03)), a * (0.25 + rand() * 0.4)); }
    }
    return (m[key] = b);
  }
  /** a slow random wobble, -1 .. 1, eased between points 60 to 160 ms apart, seamless */
  function flicker(c) {
    const m = store(c);
    if (m.flicker) return m.flicker;
    const sr = c.sampleRate, n = Math.floor(sr * 6), b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
    const pts = [0]; let at = 0;
    while (at < 6) { at += 0.06 + rand() * 0.1; pts.push(at); }
    const val = pts.map(() => rand() * 2 - 1); val[val.length - 1] = val[0];
    const scale = 6 / pts[pts.length - 1];
    let j = 0;
    for (let i = 0; i < n; i++) {
      const tt = (i / sr) / scale;
      while (j < pts.length - 2 && tt > pts[j + 1]) j++;
      const u = clamp((tt - pts[j]) / (pts[j + 1] - pts[j]), 0, 1), e = 0.5 - 0.5 * Math.cos(Math.PI * u);
      d[i] = val[j] + (val[j + 1] - val[j]) * e;
    }
    return (m.flicker = b);
  }
  /** the music bus's room: 1.6 s of stereo noise decaying 60 dB, its tail darkening */
  function impulse(c) {
    const sr = c.sampleRate, n = Math.floor(sr * 1.6), b = c.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const x = i / n, tt = i / sr, k = 0.15 + 0.75 * x;
        lp = lp * k + (rand() * 2 - 1) * (1 - k);
        d[i] = lp * Math.exp(-4.4 * tt) * (1 - x) * (tt < 0.008 ? tt / 0.008 : 1);
      }
    }
    return b;
  }
  const WAVES = new WeakMap();
  /** a pulse wave of the given duty (0.25, 0.125): the chip games' voice */
  function pulse(c, duty) {
    let m = WAVES.get(c); if (!m) WAVES.set(c, m = {});
    if (m[duty]) return m[duty];
    const n = 40, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    return (m[duty] = c.createPeriodicWave(re, im));
  }

  /* ---------------------------------------------------------- the graph */
  function amp(c, v) { const g = c.createGain(); g.gain.value = v === undefined ? 1 : v; return g; }
  function bq(c, type, f, q) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q !== undefined) b.Q.value = q; return b; }
  function graph(c) {
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.25;
    const top = bq(c, 'lowpass', 9000, 0.5), master = amp(c, dB(MASTER));
    master.connect(top); top.connect(comp); comp.connect(c.destination);
    const bus = {};
    for (const k in BUS) bus[k] = amp(c, dB(BUS[k]));
    bus.ui.connect(master); bus.him.connect(master);
    /* the beds' bus dips (duck) and muffles (a lowpass, open at the Nyquist
       frequency, where it passes everything untouched) while a screen asks */
    const muffle = bq(c, 'lowpass', c.sampleRate / 2, 0.707), duck = amp(c, 1);
    bus.amb.connect(muffle); muffle.connect(duck); duck.connect(master);
    const own = amp(c, dB(BUS.amb)); own.connect(master);        // a screen's own bed (OWN): never ducked by it
    const glp = bq(c, 'lowpass', 5200, 0.6); bus.game.connect(glp); glp.connect(master);
    const rev = c.createConvolver(), wet = amp(c, 0.3);
    rev.buffer = impulse(c);
    bus.music.connect(master); bus.music.connect(rev); rev.connect(wet); wet.connect(master);
    const dry = amp(c, dB(BUS.music)); dry.connect(master);     // the pieces: dry, the recordings carry their own room
    const g = { c, master, comp, bus, muffle, duck, own, dry };
    if (c === ctx) ducking(g, true);                            // a fresh offline graph stays open
    return g;
  }

  /* ---------------------------------------------------------- ducking
     While the laptop's screen is on, the beds dip 6 dB through a lowpass at
     1 kHz; while a game is, they dip 12 dB. Each eases over 0.4 s and back.
     The route says which (V6.active() once V6.emit('route') has fired). */
  const DUCK = { none: [0, 0], term: [-6, 1000], game: [-12, 0] };
  let duckWant = 'none';
  const duckOf = id => (id === 'terminal' ? 'term' : typeof id === 'string' && id.indexOf('game-') === 0 ? 'game' : 'none');
  /* what a ramp planned { a, b, t0, d } has reached at t (exp: a ratio a second, as exponentialRampToValueAtTime) */
  const planAt = (p, t) => { const u = p.d > 0 ? clamp((t - p.t0) / p.d, 0, 1) : 1; return p.exp ? p.a * Math.pow(p.b / p.a, u) : p.a + (p.b - p.a) * u; };
  function ducking(g, once) {
    const c = g.c, d = DUCK[duckWant] || DUCK.none, t = c.currentTime, top = c.sampleRate / 2;
    const gain = dB(d[0]), f = d[1] || top, gp = g.duck.gain, fp = g.muffle.frequency;
    /* the value now is reckoned, not read: while no bed plays the bus is asleep and its params do not move (param.value would be stale) */
    const cg = g.plan ? planAt(g.plan.gain, t) : 1, cf = g.plan ? planAt(g.plan.hz, t) : top;
    gp.cancelScheduledValues(t); fp.cancelScheduledValues(t);
    if (once) {
      gp.setValueAtTime(gain, t); fp.setValueAtTime(f, t);
      g.plan = { gain: { a: gain, b: gain, t0: t, d: 0 }, hz: { a: f, b: f, t0: t, d: 0 } };
      return;
    }
    gp.setValueAtTime(cg, t); gp.linearRampToValueAtTime(gain, t + 0.4);
    fp.setValueAtTime(cf, t); fp.exponentialRampToValueAtTime(f, t + 0.4);
    g.plan = { gain: { a: cg, b: gain, t0: t, d: 0.4 }, hz: { a: cf, b: f, t0: t, d: 0.4, exp: true } };
  }
  function duckTo(k) {
    if (!DUCK[k] || k === duckWant) return;
    duckWant = k;
    if (G) ducking(G, false);
  }
  /* the world goes on behind the laptop's screen: the pond stops its beds as it
     hides, so the wind it had is kept here, ducked and muffled, while the screen
     is on; coming back, the pond's own loop('amb.wind') gets the same handle */
  let behind = null, sceneWas = null;
  function onRoute() {
    const id = V6.active ? V6.active() : null;
    duckTo(duckOf(id));
    if (id === 'terminal') { if (sceneWas === 'pond' && !behind) behind = loop('amb.wind'); }
    else if (behind) { if (id !== 'pond') behind.stop(0.6); behind = null; }
    sceneWas = id;
  }
  if (typeof V6.on === 'function') V6.on('route', onRoute);

  /* ---------------------------------------------------------- voices
     v.out is where a recipe plays into; v.src(node, t0, t1, offset, len)
     starts and stops a source (len: a recorded take's window, in the
     buffer's seconds), and the voice lets go of the graph when its last
     source has ended (on the audio clock, so a sleeping context keeps it). */
  let nVoices = 0;
  const MAX_VOICES = 40;
  function voice(c, dest, gain, pan, offline) {
    const out = amp(c, gain);
    let tail = out;
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); out.connect(p); tail = p; }
    tail.connect(dest);
    let n = 0, done = false;
    if (!offline) nVoices++;
    const v = {
      out, end: 0, srcs: [], stolen: false,
      src(s, t0, t1, off, len) {
        n++; v.srcs.push(s);
        s.onended = () => { if (--n <= 0 && !done) { done = true; try { tail.disconnect(); } catch (e) { /* gone */ } if (!offline) nVoices--; } };
        if (len !== undefined) s.start(t0, off, len); else if (off !== undefined) s.start(t0, off); else s.start(t0);
        s.stop(Math.max(t0 + 0.001, t1));
        return s;
      }
    };
    return v;
  }
  function steal(v, t) {
    if (!v || v.stolen) return;
    v.stolen = true;
    const g = v.out.gain;
    try { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + 0.015); } catch (e) { /* ended */ }
    for (const s of v.srcs) try { s.stop(t + 0.02); } catch (e) { /* ended */ }
    v.end = t + 0.02;
  }

  /* ---------------------------------------------------------- building blocks
     Envelopes (shape): perc, a linear attack of a s to the peak p, then 60 dB
     down over d s; or lin: true, a swell: a up, h held, d down, all linear.
     Each block returns its end time; dt delays it inside the sound. */
  function shape(p, t, s) {
    const a = s.a || 0, pk = s.p, d = s.d || 0.05;
    p.setValueAtTime(0, t);
    if (s.lin) {
      const a2 = Math.max(0.001, a), h = s.h || 0;
      p.linearRampToValueAtTime(pk, t + a2);
      p.setValueAtTime(pk, t + a2 + h);
      p.linearRampToValueAtTime(0, t + a2 + h + d);
      return t + a2 + h + d;
    }
    if (a > 0) p.linearRampToValueAtTime(pk, t + a); else p.setValueAtTime(pk, t);
    p.exponentialRampToValueAtTime(pk * 0.001, t + a + d);
    p.setValueAtTime(0, t + a + d + 0.001);
    return t + a + d + 0.001;
  }
  function osc(c, w, f) {
    const o = c.createOscillator();
    if (w === 'pulse25') o.setPeriodicWave(pulse(c, 0.25));
    else if (w === 'pulse12') o.setPeriodicWave(pulse(c, 0.125));
    else o.type = w;
    o.frequency.value = f;
    return o;
  }
  /** a tone: { w, f0, f1 (glide over g s), a, p, d, lin, h, dt, flt: [type, f, q] } */
  function T(c, v, t, s) {
    t += s.dt || 0;
    const o = osc(c, s.w || 'sine', s.f0), e = amp(c, 0);
    if (s.f1 && s.f1 !== s.f0) { o.frequency.setValueAtTime(s.f0, t); o.frequency.exponentialRampToValueAtTime(s.f1, t + (s.g || 0.05)); }
    let head = o;
    if (s.flt) { const f = bq(c, s.flt[0], s.flt[1], s.flt[2]); o.connect(f); head = f; }
    head.connect(e); e.connect(v.out);
    const end = shape(e.gain, t, s);
    v.src(o, t, end + 0.005);
    return end;
  }
  /** noise: { k: 'white' | 'pink' | 'brown', f: filter type, f0, f1 (a sweep over the sound), q, a, p, d, lin, h, dt } */
  function N(c, v, t, s) {
    t += s.dt || 0;
    const n = c.createBufferSource(); n.buffer = noise(c, s.k || 'white'); n.loop = true;
    const f = bq(c, s.f || 'bandpass', s.f0, s.q === undefined ? 1 : s.q), e = amp(c, 0);
    n.connect(f); f.connect(e); e.connect(v.out);
    const end = shape(e.gain, t, s);
    if (s.f1 && s.f1 !== s.f0) { f.frequency.setValueAtTime(s.f0, t); f.frequency.exponentialRampToValueAtTime(s.f1, end); }
    v.src(n, t, end + 0.005, rand() * n.buffer.duration * 0.8);
    return end;
  }
  /** grains: n tiny bursts of filtered noise inside span s, on one source: { n, span, k, f, f0, q, p, gd, dt } */
  function Gr(c, v, t, s) {
    t += s.dt || 0;
    const n = c.createBufferSource(); n.buffer = noise(c, s.k || 'white'); n.loop = true;
    const f = bq(c, s.f || 'bandpass', s.f0, s.q === undefined ? 1 : s.q), e = amp(c, 0), g = e.gain;
    n.connect(f); f.connect(e); e.connect(v.out);
    const at = []; for (let i = 0; i < s.n; i++) at.push(rand() * s.span);
    at.sort((x, y) => x - y);
    let tt = t; g.setValueAtTime(0, t);
    for (const k of at) {
      const t0 = Math.max(tt + 0.001, t + k), pk = s.p * (0.4 + 0.6 * rand()), d = s.gd * (0.6 + 0.8 * rand());
      g.setValueAtTime(0, t0); g.linearRampToValueAtTime(pk, t0 + 0.0008); g.exponentialRampToValueAtTime(pk * 0.003, t0 + 0.0008 + d);
      tt = t0 + 0.0008 + d;
    }
    g.setValueAtTime(0, tt + 0.001);
    v.src(n, t, tt + 0.005, rand() * n.buffer.duration * 0.8);
    return tt + 0.005;
  }
  /** chip notes on one oscillator: { w, seq: [[midi (0 rests), beats in s], ...], p, r (rate), dt } */
  function Ch(c, v, t, s) {
    t += s.dt || 0;
    const r = s.r || 1, first = s.seq.find(q => q[0] > 0);
    const o = osc(c, s.w || 'pulse25', first ? hz(first[0]) * r : 440), e = amp(c, 0), g = e.gain;
    o.connect(e); e.connect(v.out);
    let tt = t; g.setValueAtTime(0, t);
    for (const q of s.seq) {
      const d = q[1];
      if (q[0] > 0) {
        o.frequency.setValueAtTime(hz(q[0]) * r, tt);
        g.setValueAtTime(0, tt); g.linearRampToValueAtTime(s.p, tt + 0.003);
        g.setValueAtTime(s.p, tt + d * 0.55); g.linearRampToValueAtTime(0, tt + d * 0.97);
      }
      tt += d;
    }
    g.setValueAtTime(0, tt);
    v.src(o, t, tt + 0.01);
    return tt;
  }
  const M = Math.max;

  /* ---------------------------------------------------------- the recipes
     def(name, bus, cap, seconds, fn(c, v, t, o, rate) -> end time) */
  const R = {};
  function def(name, g, max, dur, fn) { R[name] = { g, max, dur, fn }; }
  /* the least time between two of a name (s): a later call inside it is dropped */
  const GAP = { 'term.move': 0.06, 'term.key': 0.025, 'ui.hover': 0.06 };
  /* ticks: interface sounds that come in quick runs, kept 6 dB under the
     interface (peaks at or under -30) and out of its spread */
  const TICKS = { 'term.key': 1, 'term.move': 1 };

  /* interface */
  def('ui.press', 'ui', 3, 0.07, (c, v, t, o, r) => M(
    T(c, v, t, { f0: 1250 * r, f1: 820 * r, g: 0.03, a: 0.001, p: 0.55, d: 0.045 }),
    N(c, v, t, { f0: 2300 * r, q: 1.4, a: 0.0005, p: 0.35, d: 0.012 })));
  def('ui.hover', 'ui', 1, 0.06, (c, v, t, o, r) =>
    T(c, v, t, { f0: 1650 * r, f1: 1480 * r, g: 0.03, a: 0.002, p: 0.5, d: 0.05 }));
  def('ui.open', 'ui', 2, 0.32, (c, v, t, o, r) => M(
    T(c, v, t, { w: 'triangle', f0: 587 * r, a: 0.004, p: 0.5, d: 0.16 }),
    T(c, v, t, { w: 'triangle', f0: 880 * r, a: 0.004, p: 0.42, d: 0.2, dt: 0.065 }),
    N(c, v, t, { k: 'pink', f0: 1400 * r, f1: 2600 * r, q: 1, a: 0.03, p: 0.1, d: 0.12 })));
  def('ui.close', 'ui', 2, 0.32, (c, v, t, o, r) => M(
    T(c, v, t, { w: 'triangle', f0: 880 * r, a: 0.004, p: 0.42, d: 0.14 }),
    T(c, v, t, { w: 'triangle', f0: 587 * r, a: 0.004, p: 0.5, d: 0.2, dt: 0.065 }),
    N(c, v, t, { k: 'pink', f0: 2600 * r, f1: 1400 * r, q: 1, a: 0.03, p: 0.1, d: 0.12 })));
  def('ui.page', 'ui', 2, 0.3, (c, v, t, o, r) => M(
    N(c, v, t, { k: 'pink', f0: 900 * r, f1: 2600 * r, q: 0.9, lin: true, a: 0.07, h: 0.03, p: 0.36, d: 0.1 }),
    Gr(c, v, t, { n: 4, span: 0.12, f0: 2800 * r, q: 1.2, p: 0.1, gd: 0.012, dt: 0.02 }),
    N(c, v, t, { k: 'pink', f: 'lowpass', f0: 500, q: 0.7, a: 0.003, p: 0.22, d: 0.06, dt: 0.17 })));
  const RESOLVE = [1, 1.122, 1.26, 1.498];   // E6, F#6, G#6, B6
  def('ui.resolve', 'ui', 3, 0.12, (c, v, t, o, r) => M(
    T(c, v, t, { f0: 1319 * r, a: 0.002, p: 0.4, d: 0.09 }),
    T(c, v, t, { f0: 2638 * r, a: 0.002, p: 0.07, d: 0.05 })));
  def('ui.dissolve', 'ui', 1, 0.42, (c, v, t, o, r) =>
    N(c, v, t, { k: 'pink', f0: 1900 * r, f1: 1100 * r, q: 0.6, lin: true, a: 0.12, h: 0.04, p: 0.3, d: 0.22 }));
  def('ui.wipe', 'ui', 1, 1.7, (c, v, t, o, r) => {
    let out = v.out;
    if (c.createStereoPanner) {   // with the machine, left to right
      const pn = c.createStereoPanner(); pn.pan.setValueAtTime(-0.5, t); pn.pan.linearRampToValueAtTime(0.5, t + 1.4);
      pn.connect(v.out); out = pn;
    }
    const w = { out, src: v.src };
    const body = amp(c, 0), lp = bq(c, 'lowpass', 380, 0.8), beat = amp(c, 0.85);
    lp.connect(beat); beat.connect(body); body.connect(out);
    const f = 62 * r;
    const o1 = osc(c, 'sawtooth', f * 0.92), o2 = osc(c, 'sawtooth', f * 0.93);
    o1.frequency.setValueAtTime(f * 0.92, t); o1.frequency.linearRampToValueAtTime(f, t + 0.4);
    o2.frequency.setValueAtTime(f * 0.93, t); o2.frequency.linearRampToValueAtTime(f * 1.012, t + 0.4);
    o1.connect(lp); o2.connect(lp);
    const chug = osc(c, 'sine', 8.5), cg = amp(c, 0.15);   // the engine's chug: 0.7 to 1
    chug.connect(cg); cg.connect(beat.gain);
    const end = shape(body.gain, t, { lin: true, a: 0.18, h: 1.07, p: 0.5, d: 0.35 });
    v.src(o1, t, end + 0.01); v.src(o2, t, end + 0.01); v.src(chug, t, end + 0.01);
    return M(end, N(c, w, t, { k: 'pink', f0: 1400 * r, q: 0.7, lin: true, a: 0.25, h: 0.95, p: 0.1, d: 0.35 }));
  });
  def('ui.toggle', 'ui', 2, 0.1, (c, v, t, o, r) => M(
    N(c, v, t, { f0: 1600 * r, q: 1.6, a: 0.0005, p: 0.35, d: 0.012 }),
    T(c, v, t, { f0: 320 * r, a: 0.001, p: 0.35, d: 0.03 }),
    N(c, v, t, { f0: 2200 * r, q: 1.6, a: 0.0005, p: 0.25, d: 0.01, dt: 0.045 }),
    T(c, v, t, { f0: 380 * r, a: 0.001, p: 0.22, d: 0.025, dt: 0.045 })));

  /* him */
  def('step.snow', 'him', 1, 0.11, (c, v, t, o, r) => M(
    Gr(c, v, t, { n: 7, span: 0.075, f0: 1700 * r, q: 0.9, p: 0.55, gd: 0.012 }),
    N(c, v, t, { f: 'lowpass', f0: 380 * r, q: 0.7, a: 0.004, p: 0.4, d: 0.07 })));
  def('step.ice', 'him', 1, 0.11, (c, v, t, o, r) => M(
    N(c, v, t, { f0: 1600 * r, q: 1.5, a: 0, p: 0.5, d: 0.014 }),
    T(c, v, t, { f0: 230 * r, f1: 170 * r, g: 0.03, a: 0.001, p: 0.3, d: 0.04 }),
    N(c, v, t, { f0: 3000 * r, q: 2, a: 0.008, p: 0.15, d: 0.08 })));
  def('step.wood', 'him', 1, 0.1, (c, v, t, o, r) => M(
    T(c, v, t, { f0: 185 * r, f1: 150 * r, g: 0.04, a: 0.002, p: 0.5, d: 0.07 }),
    N(c, v, t, { f0: 900 * r, q: 2, a: 0, p: 0.35, d: 0.03 }),
    T(c, v, t, { f0: 520 * r, a: 0.001, p: 0.12, d: 0.05 })));
  def('step.tile', 'him', 1, 0.07, (c, v, t, o, r) => M(
    N(c, v, t, { f0: 3000 * r, q: 1.2, a: 0, p: 0.45, d: 0.012 }),
    T(c, v, t, { f0: 1350 * r, a: 0, p: 0.12, d: 0.035 }),
    T(c, v, t, { f0: 140 * r, a: 0.001, p: 0.3, d: 0.03 })));
  def('step.stone', 'him', 1, 0.09, (c, v, t, o, r) => M(
    N(c, v, t, { f: 'lowpass', f0: 900 * r, q: 0.7, a: 0.002, p: 0.45, d: 0.05 }),
    N(c, v, t, { f0: 2200 * r, q: 1, a: 0.002, p: 0.2, d: 0.035, dt: 0.008 }),
    T(c, v, t, { f0: 110 * r, a: 0.001, p: 0.3, d: 0.035 })));
  def('skate.stride', 'him', 1, 0.32, (c, v, t, o, r) => M(
    N(c, v, t, { f0: 1800 * r, f1: 2600 * r, q: 1.4, lin: true, a: 0.09, h: 0, p: 0.4, d: 0.2 }),
    N(c, v, t, { f: 'lowpass', f0: 300 * r, q: 0.7, a: 0.003, p: 0.25, d: 0.05 })));
  def('skate.stop', 'him', 1, 0.42, (c, v, t, o, r) => M(
    N(c, v, t, { f0: 2400 * r, f1: 1500 * r, q: 1.1, lin: true, a: 0.025, h: 0.15, p: 0.45, d: 0.2 }),
    Gr(c, v, t, { n: 8, span: 0.22, f0: 3400 * r, q: 1, p: 0.3, gd: 0.01 })));
  def('poof', 'him', 2, 0.3, (c, v, t, o, r) => M(
    N(c, v, t, { k: 'pink', f: 'lowpass', f0: 2200 * r, f1: 500 * r, q: 0.7, a: 0.012, p: 0.5, d: 0.25 }),
    T(c, v, t, { f0: 115 * r, f1: 70 * r, g: 0.1, a: 0.005, p: 0.35, d: 0.14 })));
  def('sit', 'him', 1, 0.15, (c, v, t, o, r) => M(
    T(c, v, t, { f0: 95 * r, f1: 68 * r, g: 0.08, a: 0.004, p: 0.55, d: 0.12 }),
    N(c, v, t, { f: 'lowpass', f0: 320 * r, q: 0.7, a: 0.003, p: 0.4, d: 0.09 })));
  def('pad.save', 'him', 2, 0.3, (c, v, t, o, r) => M(
    T(c, v, t, { f0: 86 * r, f1: 58 * r, g: 0.1, a: 0.003, p: 0.6, d: 0.16 }),
    N(c, v, t, { f: 'lowpass', f0: 650 * r, q: 0.7, a: 0.002, p: 0.45, d: 0.09 }),
    N(c, v, t, { f0: 3200 * r, q: 0.8, a: 0.01, p: 0.25, d: 0.25 })));
  def('glove.save', 'him', 2, 0.09, (c, v, t, o, r) => M(
    N(c, v, t, { f0: 1100 * r, q: 1.5, a: 0, p: 0.6, d: 0.045 }),
    T(c, v, t, { f0: 165 * r, f1: 120 * r, g: 0.04, a: 0.002, p: 0.45, d: 0.07 }),
    N(c, v, t, { f0: 2400 * r, q: 3, a: 0, p: 0.25, d: 0.012 })));
  def('puck.hit', 'him', 2, 0.07, (c, v, t, o, r) => M(
    N(c, v, t, { f0: 2200 * r, q: 3, a: 0, p: 0.6, d: 0.025 }),
    T(c, v, t, { f0: 1450 * r, a: 0, p: 0.25, d: 0.05 }),
    T(c, v, t, { f0: 210 * r, f1: 150 * r, g: 0.03, a: 0.001, p: 0.3, d: 0.04 })));
  def('write', 'him', 2, 0.09, (c, v, t, o, r) => M(
    Gr(c, v, t, { n: 4, span: 0.06, f0: 3200 * r, q: 1.8, p: 0.4, gd: 0.018 }),
    N(c, v, t, { f0: 3000 * r, q: 1.5, lin: true, a: 0.012, h: 0.025, p: 0.1, d: 0.03 })));
  def('type', 'him', 3, 0.03, (c, v, t, o, r) => M(
    N(c, v, t, { f0: 2600 * r, q: 2, a: 0, p: 0.4, d: 0.008 }),
    T(c, v, t, { f0: 430 * r, a: 0.0005, p: 0.25, d: 0.018 })));
  def('page.flip', 'him', 2, 0.36, (c, v, t, o, r) => M(
    N(c, v, t, { k: 'pink', f0: 700 * r, f1: 2800 * r, q: 0.9, lin: true, a: 0.12, h: 0.04, p: 0.3, d: 0.12 }),
    Gr(c, v, t, { n: 5, span: 0.22, f0: 2600 * r, q: 1.2, p: 0.2, gd: 0.015 }),
    N(c, v, t, { k: 'pink', f: 'lowpass', f0: 600, q: 0.7, a: 0.002, p: 0.25, d: 0.06, dt: 0.27 })));
  const latch = (c, v, t, r, k) => M(
    N(c, v, t, { f0: 2800 * r, q: 4, a: 0, p: 0.5 * k, d: 0.012 }),
    T(c, v, t, { f0: 2100 * r, a: 0, p: 0.18 * k, d: 0.04 }),
    T(c, v, t, { f0: 900 * r, a: 0, p: 0.15 * k, d: 0.025 }));
  def('case.open', 'him', 1, 0.45, (c, v, t, o, r) => M(
    latch(c, v, t, r, 1), latch(c, v, t + 0.11, r * 0.94, 0.85),
    N(c, v, t, { k: 'pink', f: 'lowpass', f0: 600 * r, q: 0.7, lin: true, a: 0.04, h: 0.05, p: 0.25, d: 0.1, dt: 0.22 })));
  def('lantern.lift', 'him', 1, 0.28, (c, v, t, o, r) => M(
    T(c, v, t, { f0: 1900 * r, a: 0.001, p: 0.2, d: 0.22 }),
    T(c, v, t, { f0: 2650 * r, a: 0.001, p: 0.12, d: 0.18, dt: 0.004 }),
    Gr(c, v, t, { n: 3, span: 0.08, f0: 3000 * r, q: 2, p: 0.25, gd: 0.006, dt: 0.02 })));
  def('emote', 'him', 1, 0.15, (c, v, t, o, r) =>
    T(c, v, t, { f0: 740 * r, f1: 850 * r, g: 0.05, a: 0.004, p: 0.4, d: 0.09 }));

  /* pond, stage, lab, camp: the world's one-shots ride the him bus */
  def('hut.door.open', 'him', 1, 0.62, (c, v, t, o, r) => M(
    N(c, v, t, { f0: 2600 * r, q: 3, a: 0, p: 0.5, d: 0.02 }),
    T(c, v, t, { f0: 1800 * r, a: 0, p: 0.15, d: 0.05 }),
    T(c, v, t, { w: 'sawtooth', f0: 46 * r, f1: 72 * r, g: 0.45, flt: ['bandpass', 650 * r, 5], lin: true, a: 0.05, h: 0.3, p: 0.5, d: 0.1, dt: 0.06 })));
  def('hut.door.close', 'him', 1, 0.3, (c, v, t, o, r) => M(
    T(c, v, t, { f0: 110 * r, f1: 70 * r, g: 0.08, a: 0.003, p: 0.6, d: 0.16 }),
    N(c, v, t, { f: 'lowpass', f0: 500 * r, q: 0.7, a: 0.002, p: 0.4, d: 0.1 }),
    N(c, v, t, { f0: 2600 * r, q: 3, a: 0, p: 0.35, d: 0.02, dt: 0.07 }),
    T(c, v, t, { f0: 1750 * r, a: 0, p: 0.12, d: 0.06, dt: 0.07 })));
  def('ice.crack', 'him', 2, 0.55, (c, v, t, o, r) => M(
    N(c, v, t, { f0: 1300 * r, q: 0.8, a: 0, p: 0.5, d: 0.05 }),
    T(c, v, t, { f0: 2400 * r, f1: 380 * r, g: 0.35, a: 0.002, p: 0.3, d: 0.4 }),
    T(c, v, t, { f0: 1800 * r, f1: 300 * r, g: 0.4, a: 0.002, p: 0.18, d: 0.45, dt: 0.04 })));
  def('puck.slide', 'him', 1, 0.55, (c, v, t, o, r) =>
    N(c, v, t, { f0: 1500 * r, f1: 1000 * r, q: 1, a: 0.02, p: 0.35, d: 0.5 }));
  const clunk = (c, v, t, r, k) => M(
    T(c, v, t, { f0: 70 * r, f1: 48 * r, g: 0.12, a: 0.003, p: 0.7 * k, d: 0.2 }),
    N(c, v, t, { f0: 600 * r, q: 1, a: 0.001, p: 0.45 * k, d: 0.07 }),
    T(c, v, t, { f0: 1240 * r, a: 0.001, p: 0.12 * k, d: 0.25 }),
    T(c, v, t, { f0: 1860 * r, a: 0.001, p: 0.07 * k, d: 0.18, dt: 0.005 }));
  def('stage.spot.on', 'him', 1, 0.3, (c, v, t, o, r) => clunk(c, v, t, r, 1));
  def('stage.spot.off', 'him', 1, 0.34, (c, v, t, o, r) => M(
    clunk(c, v, t, r * 0.85, 0.75),
    T(c, v, t, { f0: 1500 * r, f1: 1100 * r, g: 0.1, a: 0.002, p: 0.06, d: 0.12, dt: 0.05 })));
  def('lab.knob', 'him', 4, 0.03, (c, v, t, o, r) => M(
    N(c, v, t, { f0: 3000 * r, q: 3, a: 0, p: 0.4, d: 0.008 }),
    T(c, v, t, { f0: 1900 * r, a: 0, p: 0.2, d: 0.02 })));
  def('lab.slide', 'him', 2, 0.32, (c, v, t, o, r) => M(
    T(c, v, t, { f0: 2300 * r, a: 0.0005, p: 0.35, d: 0.3 }),
    T(c, v, t, { f0: 3550 * r, a: 0.0005, p: 0.18, d: 0.22 }),
    N(c, v, t, { f0: 4000 * r, q: 2, a: 0, p: 0.15, d: 0.006 })));
  def('lab.bubble', 'him', 3, 0.11, (c, v, t, o, r) =>
    T(c, v, t, { f0: 380 * r, f1: 900 * r, g: 0.06, a: 0.004, p: 0.45, d: 0.09 }));
  def('fire.pop', 'him', 3, 0.14, (c, v, t, o, r) => M(
    N(c, v, t, { f0: 1900 * r, q: 0.8, a: 0, p: 0.55, d: 0.03 }),
    T(c, v, t, { f0: 180 * r, f1: 120 * r, g: 0.03, a: 0.001, p: 0.3, d: 0.035 }),
    Gr(c, v, t, { n: 3, span: 0.08, f0: 2600 * r, q: 1, p: 0.4, gd: 0.008, dt: 0.012 })));
  def('fire.log', 'him', 1, 0.45, (c, v, t, o, r) => M(
    T(c, v, t, { f0: 78 * r, f1: 55 * r, g: 0.15, a: 0.004, p: 0.6, d: 0.25 }),
    N(c, v, t, { f: 'lowpass', f0: 350 * r, q: 0.7, a: 0.003, p: 0.45, d: 0.18 }),
    Gr(c, v, t, { n: 9, span: 0.35, f0: 2200 * r, q: 1, p: 0.35, gd: 0.008, dt: 0.03 }),
    N(c, v, t, { f0: 3200 * r, q: 1, a: 0.02, p: 0.08, d: 0.35, dt: 0.05 })));

  /* terminal: the laptop's screen, on the ui bus */
  def('term.zoom', 'ui', 1, 0.36, (c, v, t, o, r) => M(
    T(c, v, t, { w: 'triangle', f0: 300 * r, f1: 1100 * r, g: 0.28, lin: true, a: 0.03, h: 0.15, p: 0.3, d: 0.12 }),
    N(c, v, t, { f0: 500 * r, f1: 2400 * r, q: 1, a: 0.05, p: 0.12, d: 0.3 })));
  def('term.zoomout', 'ui', 1, 0.36, (c, v, t, o, r) => M(
    T(c, v, t, { w: 'triangle', f0: 1100 * r, f1: 300 * r, g: 0.28, lin: true, a: 0.03, h: 0.15, p: 0.3, d: 0.12 }),
    N(c, v, t, { f0: 2400 * r, f1: 500 * r, q: 1, a: 0.05, p: 0.12, d: 0.3 })));
  /* space (round six): a soft swoop out and in, a small glass note, a long fall */
  def('space.in', 'ui', 1, 0.8, (c, v, t, o, r) => M(
    N(c, v, t, { k: 'pink', f0: 380 * r, f1: 1700 * r, q: 0.8, a: 0.12, h: 0.2, p: 0.34, d: 0.32 }),
    T(c, v, t, { f0: 196 * r, f1: 392 * r, g: 0.5, a: 0.1, h: 0.2, p: 0.22, d: 0.4 })));
  def('space.out', 'ui', 1, 0.8, (c, v, t, o, r) => M(
    N(c, v, t, { k: 'pink', f0: 1700 * r, f1: 340 * r, q: 0.8, a: 0.12, h: 0.2, p: 0.34, d: 0.32 }),
    T(c, v, t, { f0: 392 * r, f1: 196 * r, g: 0.5, a: 0.1, h: 0.2, p: 0.22, d: 0.4 })));
  def('space.pick', 'ui', 2, 0.7, (c, v, t, o, r) => M(
    T(c, v, t, { f0: 880 * r, a: 0.004, p: 0.3, d: 0.4 }),
    T(c, v, t, { f0: 1318.5 * r, a: 0.004, p: 0.14, d: 0.5, dt: 0.05 }),
    T(c, v, t, { f0: 2640 * r, a: 0.002, p: 0.03, d: 0.25 })));
  def('space.fall', 'ui', 1, 1.2, (c, v, t, o, r) => M(
    T(c, v, t, { f0: 330 * r, f1: 55 * r, g: 0.9, a: 0.08, h: 0.5, p: 0.42, d: 0.4 }),
    N(c, v, t, { k: 'brown', f: 'lowpass', f0: 900 * r, f1: 140 * r, q: 0.7, a: 0.2, h: 0.4, p: 0.4, d: 0.4 })));
  def('term.on', 'ui', 1, 0.8, (c, v, t, o, r) => M(
    T(c, v, t, { f0: 90 * r, f1: 60 * r, g: 0.08, a: 0.002, p: 0.55, d: 0.12 }),
    N(c, v, t, { f: 'lowpass', f0: 400 * r, q: 0.7, a: 0.002, p: 0.3, d: 0.06 }),
    T(c, v, t, { f0: 220 * r, f1: 660 * r, g: 0.35, lin: true, a: 0.06, h: 0.2, p: 0.18, d: 0.2, dt: 0.04 }),
    T(c, v, t, { f0: 880 * r, a: 0.01, p: 0.08, d: 0.4, dt: 0.38 })));
  def('term.off', 'ui', 1, 0.32, (c, v, t, o, r) => M(
    T(c, v, t, { f0: 660 * r, f1: 180 * r, g: 0.25, lin: true, a: 0.01, h: 0.12, p: 0.2, d: 0.12 }),
    N(c, v, t, { f: 'lowpass', f0: 1200 * r, q: 0.7, a: 0, p: 0.25, d: 0.03, dt: 0.24 })));
  /* the menu's lines come in with a key each (12, 33 to 50 ms apart) and the
     cursor moves on every hover: both ticks, short and well under the rest */
  def('term.key', 'ui', 3, 0.02, (c, v, t, o, r) => M(
    T(c, v, t, { f0: 1150 * r, a: 0, p: 0.3, d: 0.01 }),
    N(c, v, t, { f0: 2800 * r, q: 2, a: 0, p: 0.25, d: 0.005 })));
  def('term.move', 'ui', 1, 0.04, (c, v, t, o, r) =>
    T(c, v, t, { w: 'triangle', f0: 660 * r, a: 0.002, p: 0.35, d: 0.03 }));
  def('term.select', 'ui', 1, 0.13, (c, v, t, o, r) =>
    Ch(c, v, t, { w: 'triangle', seq: [[76, 0.045], [83, 0.08]], p: 0.35, r }));
  def('arcade.channel', 'ui', 1, 0.14, (c, v, t, o, r) =>
    N(c, v, t, { f0: 2400 * r, q: 0.5, lin: true, a: 0.01, h: 0.09, p: 0.25, d: 0.03 }));

  /* games: chip voices on the game bus */
  def('game.start', 'game', 1, 0.34, (c, v, t, o, r) =>
    Ch(c, v, t, { w: 'pulse25', seq: [[72, 0.06], [76, 0.06], [79, 0.06], [84, 0.14]], p: 0.4, r }));
  def('game.pause', 'game', 1, 0.18, (c, v, t, o, r) =>
    Ch(c, v, t, { w: 'triangle', seq: [[76, 0.07], [69, 0.1]], p: 0.5, r }));
  def('game.over', 'game', 1, 0.72, (c, v, t, o, r) =>
    Ch(c, v, t, { w: 'square', seq: [[67, 0.13], [63, 0.13], [60, 0.13], [55, 0.32]], p: 0.32, r }));
  def('game.win', 'game', 1, 0.66, (c, v, t, o, r) =>
    Ch(c, v, t, { w: 'pulse25', seq: [[72, 0.07], [76, 0.07], [79, 0.07], [84, 0.1], [0, 0.03], [79, 0.07], [84, 0.24]], p: 0.38, r }));
  def('game.best', 'game', 1, 0.48, (c, v, t, o, r) => M(
    Ch(c, v, t, { w: 'triangle', seq: [[79, 0.05], [83, 0.05], [86, 0.05], [91, 0.12]], p: 0.45, r }),
    Ch(c, v, t, { w: 'triangle', seq: [[86, 0.05], [91, 0.14]], p: 0.18, r, dt: 0.28 })));
  def('run.jump', 'game', 2, 0.18, (c, v, t, o, r) =>
    T(c, v, t, { w: 'pulse25', f0: 280 * r, f1: 640 * r, g: 0.1, a: 0.003, p: 0.4, d: 0.16 }));
  def('run.duck', 'game', 1, 0.12, (c, v, t, o, r) =>
    T(c, v, t, { w: 'triangle', f0: 330 * r, f1: 180 * r, g: 0.07, a: 0.002, p: 0.5, d: 0.1 }));
  def('run.land', 'game', 2, 0.1, (c, v, t, o, r) => M(
    N(c, v, t, { f: 'lowpass', f0: 900 * r, q: 0.7, a: 0.001, p: 0.5, d: 0.07 }),
    T(c, v, t, { w: 'triangle', f0: 150 * r, f1: 90 * r, g: 0.05, a: 0.001, p: 0.4, d: 0.08 })));
  def('run.hit', 'game', 1, 0.4, (c, v, t, o, r) => M(
    N(c, v, t, { f: 'lowpass', f0: 1600 * r, f1: 250 * r, q: 0.8, a: 0.002, p: 0.6, d: 0.35 }),
    T(c, v, t, { w: 'square', f0: 240 * r, f1: 70 * r, g: 0.25, a: 0.002, p: 0.3, d: 0.3 })));
  def('resurface.pick', 'game', 2, 0.18, (c, v, t, o, r) =>
    Ch(c, v, t, { w: 'pulse25', seq: [[83, 0.05], [88, 0.12]], p: 0.35, r }));
  def('resurface.turn', 'game', 2, 0.05, (c, v, t, o, r) =>
    T(c, v, t, { w: 'triangle', f0: 520 * r, a: 0.002, p: 0.35, d: 0.04 }));
  def('resurface.crash', 'game', 1, 0.5, (c, v, t, o, r) => M(
    N(c, v, t, { f: 'lowpass', f0: 2600 * r, f1: 200 * r, q: 0.8, a: 0.003, p: 0.6, d: 0.45 }),
    T(c, v, t, { w: 'square', f0: 200 * r, f1: 60 * r, g: 0.3, a: 0.002, p: 0.28, d: 0.35 }),
    Gr(c, v, t, { n: 6, span: 0.25, f0: 2500 * r, q: 1, p: 0.3, gd: 0.012, dt: 0.03 })));
  def('icehouse.move', 'game', 2, 0.04, (c, v, t, o, r) =>
    T(c, v, t, { w: 'pulse12', f0: 233 * r, a: 0.001, p: 0.35, d: 0.03 }));
  def('icehouse.rotate', 'game', 2, 0.08, (c, v, t, o, r) =>
    T(c, v, t, { w: 'triangle', f0: 440 * r, f1: 660 * r, g: 0.035, a: 0.002, p: 0.4, d: 0.07 }));
  def('icehouse.drop', 'game', 2, 0.12, (c, v, t, o, r) => M(
    N(c, v, t, { f: 'lowpass', f0: 700 * r, q: 0.7, a: 0.001, p: 0.55, d: 0.09 }),
    T(c, v, t, { w: 'triangle', f0: 120 * r, f1: 70 * r, g: 0.06, a: 0.001, p: 0.5, d: 0.1 }),
    N(c, v, t, { f0: 1800 * r, q: 1.5, a: 0, p: 0.15, d: 0.03 })));
  def('icehouse.clear', 'game', 1, 0.42, (c, v, t, o, r) => M(
    N(c, v, t, { f0: 900 * r, f1: 3000 * r, q: 1, a: 0.05, p: 0.3, d: 0.3 }),
    Ch(c, v, t, { w: 'pulse25', seq: [[72, 0.05], [76, 0.05], [79, 0.05], [84, 0.1]], p: 0.3, r, dt: 0.06 })));
  def('thinice.test', 'game', 2, 0.07, (c, v, t, o, r) => M(
    T(c, v, t, { w: 'triangle', f0: 880 * r, f1: 700 * r, g: 0.02, a: 0.001, p: 0.4, d: 0.05 }),
    N(c, v, t, { f0: 2000 * r, q: 2, a: 0, p: 0.3, d: 0.015 })));
  def('thinice.mark', 'game', 2, 0.12, (c, v, t, o, r) => M(
    N(c, v, t, { f0: 1600 * r, f1: 900 * r, q: 1, a: 0.01, p: 0.3, d: 0.06 }),
    T(c, v, t, { w: 'triangle', f0: 784 * r, a: 0.002, p: 0.3, d: 0.08, dt: 0.02 })));
  def('thinice.crack', 'game', 1, 0.6, (c, v, t, o, r) => M(
    N(c, v, t, { f0: 1200 * r, q: 0.8, a: 0.001, p: 0.6, d: 0.04 }),
    T(c, v, t, { w: 'square', f0: 1400 * r, f1: 160 * r, g: 0.4, a: 0.002, p: 0.25, d: 0.45 }),
    N(c, v, t, { f: 'lowpass', f0: 900 * r, q: 0.7, a: 0.02, p: 0.3, d: 0.4, dt: 0.12 })));
  def('thinice.clear', 'game', 1, 0.5, (c, v, t, o, r) =>
    Ch(c, v, t, { w: 'triangle', seq: [[72, 0.045], [76, 0.045], [79, 0.045], [84, 0.045], [88, 0.06], [84, 0.25]], p: 0.45, r }));
  def('butterfly.shot', 'game', 2, 0.06, (c, v, t, o, r) => M(
    N(c, v, t, { f0: 1800 * r, q: 1.2, a: 0.0005, p: 0.6, d: 0.03 }),
    T(c, v, t, { w: 'triangle', f0: 190 * r, a: 0.001, p: 0.35, d: 0.04 })));
  def('butterfly.save', 'game', 2, 0.2, (c, v, t, o, r) => M(
    T(c, v, t, { w: 'triangle', f0: 150 * r, f1: 90 * r, g: 0.05, a: 0.002, p: 0.5, d: 0.08 }),
    N(c, v, t, { f: 'lowpass', f0: 800 * r, q: 0.7, a: 0.001, p: 0.4, d: 0.06 }),
    Ch(c, v, t, { w: 'pulse25', seq: [[76, 0.045], [81, 0.08]], p: 0.22, r, dt: 0.05 })));
  def('butterfly.goal', 'game', 1, 0.5, (c, v, t, o, r) => M(
    T(c, v, t, { w: 'square', f0: 147 * r, lin: true, a: 0.03, h: 0.3, p: 0.22, d: 0.12 }),
    T(c, v, t, { w: 'square', f0: 175 * r, lin: true, a: 0.03, h: 0.3, p: 0.18, d: 0.12 }),
    N(c, v, t, { f0: 2200 * r, q: 1, a: 0.002, p: 0.3, d: 0.2 })));
  def('butterfly.post', 'game', 1, 0.36, (c, v, t, o, r) => M(
    T(c, v, t, { f0: 1660 * r, a: 0.001, p: 0.4, d: 0.35 }),
    T(c, v, t, { f0: 2490 * r, a: 0.001, p: 0.15, d: 0.2 }),
    N(c, v, t, { f0: 3000 * r, q: 2, a: 0, p: 0.2, d: 0.01 })));

  /* his page: one soft note a step higher each click */
  [67, 69, 70, 72, 74].forEach((m, i) => def('egg.' + (i + 1), 'ui', 2, 0.7, (c, v, t, o, r) => M(
    T(c, v, t, { w: 'triangle', f0: hz(m) * r, a: 0.006, p: 0.45, d: 0.6 }),
    T(c, v, t, { f0: hz(m + 12) * r, a: 0.004, p: 0.12, d: 0.35 }))));

  /* ---------------------------------------------------------- the beds
     bed(name, fn(c, out, list)): fn builds the bed into out and pushes its
     sources (not yet started) onto list. Beds play into the amb bus through
     bedChain: NORM[name] brings each bed's own mix to an RMS of about 0.22,
     a soft clipper (0.65 tanh) keeps its rare peaks within about 9 dB of
     that (filtered noise otherwise peaks some 14 dB over its RMS in a few
     seconds), then its level. NORM is measured: _render(name, 8, 7, true)
     renders a bed's own mix, unscaled. */
  const BEDS = {};
  /* the lab's hum is sines (its crest is 7 dB): kept low so the clipper leaves it
     alone; the fire's pops keep a little more room (an RMS of about 0.15) */
  const NORM = { 'amb.wind': 1.416, 'amb.lantern': 3.117, 'amb.stage': 1.241, 'amb.lab': 0.35, 'amb.fire': 1.1, 'amb.term': 1.809, 'amb.space': 0.903 };
  function bed(name, fn) { BEDS[name] = fn; }
  const CLIP = (function () {
    const n = 2049, a = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; a[i] = 0.65 * Math.tanh(x / 0.65); }
    return a;
  })();
  /** mix (NORM) -> clip -> out (the bed's level, faded): returns { mix, out } */
  function bedChain(c, name) {
    const mix = amp(c, NORM[name] || 1), clip = c.createWaveShaper(), out = amp(c, 0);
    clip.curve = CLIP;
    mix.connect(clip); clip.connect(out);
    return { mix, out };
  }
  function loopSrc(c, buf) { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; return s; }
  /** a slow sine at rate Hz, depth deep, added to param, starting at a random phase */
  function lfo(c, rate, depth, param, list) {
    const ph = rand() * Math.PI * 2, o = c.createOscillator();
    try { o.setPeriodicWave(c.createPeriodicWave(new Float32Array([0, Math.sin(ph)]), new Float32Array([0, Math.cos(ph)]), { disableNormalization: true })); }
    catch (e) { o.type = 'sine'; }
    o.frequency.value = rate;
    const g = amp(c, depth); o.connect(g); g.connect(param);
    list.push(o);
    return o;
  }
  bed('amb.wind', (c, out, L) => {
    const n = loopSrc(c, noise(c, 'pink')), hp = bq(c, 'highpass', 120, 0.5), lp = bq(c, 'lowpass', 480, 0.6), g = amp(c, 0.75);
    n.connect(hp); hp.connect(lp); lp.connect(g); g.connect(out); L.push(n);
    lfo(c, 0.052, 220, lp.frequency, L);          // the filter breathes
    lfo(c, 0.087, 0.3, g.gain, L);                // and the level, out of step
    const m = loopSrc(c, noise(c, 'brown')), bp = bq(c, 'bandpass', 260, 1.2), g2 = amp(c, 0.6);
    m.connect(bp); bp.connect(g2); g2.connect(out); L.push(m);
    lfo(c, 0.067, 80, bp.frequency, L);           // a hollow lower voice, never a whistle
  });
  bed('amb.lantern', (c, out, L) => {
    const n = loopSrc(c, noise(c, 'brown')), bp = bq(c, 'bandpass', 420, 0.8), g = amp(c, 0.6);
    n.connect(bp); bp.connect(g); g.connect(out); L.push(n);
    const fl = loopSrc(c, flicker(c)), fd = amp(c, 0.35);   // the flame flutters
    fl.connect(fd); fd.connect(g.gain); L.push(fl);
    const h = loopSrc(c, noise(c, 'pink')), hb = bq(c, 'bandpass', 2400, 0.7), hg = amp(c, 0.05);
    h.connect(hb); hb.connect(hg); hg.connect(out); L.push(h);
  });
  bed('amb.stage', (c, out, L) => {
    const n = loopSrc(c, noise(c, 'brown')), lp = bq(c, 'lowpass', 260, 0.5), g = amp(c, 0.8);
    n.connect(lp); lp.connect(g); g.connect(out); L.push(n);
    lfo(c, 0.04, 0.15, g.gain, L);
    const a = loopSrc(c, noise(c, 'pink')), bp = bq(c, 'bandpass', 900, 0.5), ga = amp(c, 0.06);
    a.connect(bp); bp.connect(ga); ga.connect(out); L.push(a);
  });
  bed('amb.lab', (c, out, L) => {
    const lp = bq(c, 'lowpass', 700, 0.5), g = amp(c, 1);
    lp.connect(g); g.connect(out);
    [[100, 0.5], [200, 0.22], [300, 0.08]].forEach(([f, k]) => { const o = osc(c, 'sine', f), a = amp(c, k); o.connect(a); a.connect(lp); L.push(o); });
    lfo(c, 0.17, 0.08, g.gain, L);
    const fan = loopSrc(c, noise(c, 'pink')), fl = bq(c, 'lowpass', 1000, 0.5), fh = bq(c, 'highpass', 150, 0.5), fg = amp(c, 0.25);
    fan.connect(fh); fh.connect(fl); fl.connect(fg); fg.connect(out); L.push(fan);
  });
  bed('amb.fire', (c, out, L) => {
    const n = loopSrc(c, noise(c, 'brown')), lp = bq(c, 'lowpass', 220, 0.6), g = amp(c, 0.9);   // the low rumble
    n.connect(lp); lp.connect(g); g.connect(out); L.push(n);
    lfo(c, 0.23, 0.3, g.gain, L);
    const b = loopSrc(c, noise(c, 'pink')), bp = bq(c, 'bandpass', 650, 0.6), gb = amp(c, 0.12);   // its breath
    b.connect(bp); bp.connect(gb); gb.connect(out); L.push(b);
    lfo(c, 0.31, 0.06, gb.gain, L);
    const cp = bq(c, 'bandpass', 2000, 0.6), cl = bq(c, 'lowpass', 5000, 0.6), cg = amp(c, 0.5);  // the pops
    cp.connect(cl); cl.connect(cg); cg.connect(out);
    const a1 = loopSrc(c, crackle(c, 7.3, 5)), a2 = loopSrc(c, crackle(c, 11.1, 3));
    a1.connect(cp); a2.connect(cp); L.push(a1, a2);
  });
  bed('amb.term', (c, out, L) => {
    const n = loopSrc(c, noise(c, 'pink')), bp = bq(c, 'bandpass', 700, 0.6), lp = bq(c, 'lowpass', 1600, 0.5), g = amp(c, 0.5);
    n.connect(bp); bp.connect(lp); lp.connect(g); g.connect(out); L.push(n);
    const h = osc(c, 'sine', 120), hg = amp(c, 0.12);
    h.connect(hg); hg.connect(out); L.push(h);
  });

  /* space (round six): two low fifths that drift against each other, and a breath of air */
  bed('amb.space', (c, out, L) => {
    const lp = bq(c, 'lowpass', 620, 0.4), g = amp(c, 0.9);
    lp.connect(g); g.connect(out);
    [[110, 0.3], [110.4, 0.26], [165, 0.18], [220.7, 0.09]].forEach(([f, k]) => { const o = osc(c, 'sine', f), a = amp(c, k); o.connect(a); a.connect(lp); L.push(o); });
    lfo(c, 0.06, 0.25, g.gain, L);
    const n = loopSrc(c, noise(c, 'pink')), bp = bq(c, 'bandpass', 800, 0.4), a = amp(c, 0.12);
    n.connect(bp); bp.connect(a); a.connect(out); L.push(n);
    lfo(c, 0.043, 260, bp.frequency, L);
  });

  /* ---------------------------------------------------------- the viola
     body(c, dest): the shared resonances a phrase plays through; note() one
     bowed note into it, sliding in from prev (midi) when it is a step away. */
  function violaBody(c, dest) {
    const input = amp(c, 1), out = amp(c, 1), top = bq(c, 'lowpass', 5000, 0.5);
    [[300, 1.0, 1.0], [1000, 1.3, 0.55], [2500, 2.2, 0.3]].forEach(([f, q, k]) => {
      const b = bq(c, 'bandpass', f, q), a = amp(c, k); input.connect(b); b.connect(a); a.connect(out);
    });
    const lp = bq(c, 'lowpass', 1700, 0.7), la = amp(c, 0.45); input.connect(lp); lp.connect(la); la.connect(out);
    out.connect(top); top.connect(dest);
    return { c, input, out };
  }
  function violaNote(c, dest, midi, t, dur, prev) {
    const f = hz(midi), A = 0.09, REL = 0.16, end = t + dur, stop = end + REL * 3;
    const env = amp(c, 0); env.connect(dest);
    const o1 = osc(c, 'sawtooth', f), o2 = osc(c, 'sawtooth', f), g2 = amp(c, 0.35);
    o2.detune.value = 6;
    o1.connect(env); o2.connect(g2); g2.connect(env);
    if (prev && Math.abs(prev - midi) <= 2) {   // a short slide into a step
      const f0 = hz(prev);
      o1.frequency.setValueAtTime(f0, t); o1.frequency.exponentialRampToValueAtTime(f, t + 0.035);
      o2.frequency.setValueAtTime(f0, t); o2.frequency.exponentialRampToValueAtTime(f, t + 0.035);
    }
    // vibrato: 5.2 to 5.8 Hz, +-15 cents, from about 200 ms in
    const lfoN = osc(c, 'sine', 5.2 + rand() * 0.6), depth = amp(c, 0);
    lfoN.connect(depth); depth.connect(o1.detune); depth.connect(o2.detune);
    const vd = Math.min(0.2, dur * 0.4);
    depth.gain.setValueAtTime(0, t); depth.gain.setValueAtTime(0, t + vd); depth.gain.linearRampToValueAtTime(15, t + vd + 0.3);
    // the bow: a little noise, more as the stroke starts
    const n = c.createBufferSource(); n.buffer = noise(c, 'white'); n.loop = true;
    const nb = bq(c, 'bandpass', 2600, 0.9), ng = amp(c, 0);
    n.connect(nb); nb.connect(ng); ng.connect(env);
    ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(0.09, t + 0.03); ng.gain.setTargetAtTime(0.02, t + 0.05, 0.06);
    // the stroke: a slow attack, a little swell through a long note, a soft release
    const g = env.gain, pk = 0.5;
    g.setValueAtTime(0, t);
    g.linearRampToValueAtTime(pk * 0.9, t + A);
    if (dur > 0.6) { g.linearRampToValueAtTime(pk, t + dur * 0.55); g.linearRampToValueAtTime(pk * 0.82, end); }
    else g.linearRampToValueAtTime(pk * 0.86, end);
    g.setTargetAtTime(0, end, REL / 3);
    const srcs = [o1, o2, lfoN, n];
    o1.start(t); o2.start(t); lfoN.start(t); n.start(t, rand() * 1.5);
    srcs.forEach(s => s.stop(stop));
    return { srcs, end: stop };
  }

  /* ---------------------------------------------------------- state */
  const stats = { started: {}, recorded: {}, synth: {}, skipped: 0 };
  const count = (m, name) => { m[name] = (m[name] || 0) + 1; };
  let ctx = null, G = null, resumingAt = -1e9, offTimer = 0, gestured = false;
  let on = (function () { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } })();
  const live = () => !!(ctx && on && !document.hidden && (ctx.state === 'running' || performance.now() - resumingAt < 500));
  const allowed = () => (navigator.userActivation ? navigator.userActivation.hasBeenActive : gestured);

  function resume() {
    if (!ctx || ctx.state === 'closed' || ctx.state === 'running') return;
    resumingAt = performance.now();
    try { const p = ctx.resume(); if (p && p.then) p.then(wake, noop); } catch (e) { /* not allowed yet */ }
  }
  /** make the context (inside a gesture, or once the page has had one) and wake it */
  function start() {
    if (!AC) return false;
    if (!ctx) {
      if (!on || !allowed()) return false;
      try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { ctx = null; return false; } }
      G = graph(ctx);
      ctx.onstatechange = () => { if (ctx.state === 'running') wake(); };
      try {   // iOS: a silent sample inside the gesture unlocks the output
        const b = ctx.createBuffer(1, 1, ctx.sampleRate), s = ctx.createBufferSource();
        s.buffer = b; s.connect(ctx.destination); s.start(0);
      } catch (e) { /* fine */ }
      loadSprites();      // the sprites, the interface's first
      decodeWaiting();    // a bed's or a piece's file fetched before this first click
    }
    if (on && !document.hidden) resume();
    if (ctx.state === 'running') wake();
    return true;
  }
  function gesture(e) {
    if (e.type === 'keydown' && (e.key === 'Escape' || e.repeat)) return;
    if (e.type === 'pointerdown' && e.pointerType && e.pointerType !== 'mouse') return;   // touch and pen: on release
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    gestured = true;
    if (!on) return;
    if (!ctx || ctx.state !== 'running') start();
  }
  ['pointerdown', 'pointerup', 'keydown', 'touchend', 'click'].forEach(t => addEventListener(t, gesture, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) { if (ctx.state === 'running') ctx.suspend().catch(noop); }
    else if (on) resume();
  });

  /* ---------------------------------------------------------- the files
     sounds.json and music.json come when this file loads. Every other file
     is fetched once and decoded once (decodeAudioData, its promise and its
     callbacks both, for older Safari), in the live context, once there is one
     (the first click, with sound on): the sprites when it starts, the
     interface's first; a bed's or a piece's file when it is asked for, or then,
     if it was asked for before. The AudioBuffers are kept
     and reused; an OfflineAudioContext resamples them. A file that fails is
     marked and left, quietly: its sounds stay synthesized (a piece's file that
     failed on the network is fetched again when the piece is asked for again).
     The checking aids
     may decode without a live context (need(f, dec)). */
  let MAN = null, MUS = null;               // sounds.json and music.json as read (readSounds, readMusic)
  const settled = { sounds: false, music: false };
  const EXTRA = {};                         // pieces a checking page adds (dev/audio/alt.json)
  const FILES = new Map();                  // url -> { url, what, name, bytes, state, buf, got }
  const num = v => (typeof v === 'number' && isFinite(v) ? v : NaN);
  /** a file named in a manifest, resolved against it; '' unless it is on this origin */
  function here(file, base) {
    try { const u = new URL(file, base); return u.origin === location.origin ? u.href : ''; } catch (e) { return ''; }
  }
  function readSounds(j, base) {
    if (!j || typeof j !== 'object' || !j.sprites || !j.names) throw new Error('sounds.json');
    const out = { sprites: {}, names: {}, beds: {}, sources: [] };
    for (const k of Object.keys(j.sprites)) {
      const s = j.sprites[k], url = s && typeof s.file === 'string' ? here(s.file, base) : '';
      if (url) out.sprites[k] = { key: k, url, bytes: num(s.bytes) || 0, dur: num(s.dur) || 0 };
    }
    for (const n of Object.keys(j.names)) {
      const e = j.names[n];
      if (!e || !out.sprites[e.sprite] || !Array.isArray(e.takes)) continue;
      const takes = e.takes.filter(t => Array.isArray(t) && num(t[0]) >= 0 && num(t[1]) > 0).map(t => [t[0], t[1]]);
      if (!takes.length) continue;
      out.names[n] = { name: n, sprite: e.sprite, takes, gain: isFinite(num(e.gain)) ? e.gain : -30,
        vary: clamp(num(e.vary) || 0, 0, 0.25), steps: e.steps === true, source: null };
    }
    for (const n of Object.keys(j.beds || {})) {
      const e = j.beds[n], url = e && typeof e.file === 'string' ? here(e.file, base) : '';
      if (!url || !Array.isArray(e.loop) || !(num(e.loop[1]) > num(e.loop[0]))) continue;
      out.beds[n] = { name: n, url, bytes: num(e.bytes) || 0, loop: [e.loop[0], e.loop[1]], gain: isFinite(num(e.gain)) ? e.gain : -40, source: null };
    }
    for (const s of Array.isArray(j.sources) ? j.sources : []) {
      if (!s || typeof s.title !== 'string') continue;
      const c = JSON.parse(JSON.stringify(s));
      out.sources.push(c);
      (Array.isArray(s.names) ? s.names : []).forEach(n => { if (out.names[n]) out.names[n].source = c; if (out.beds[n]) out.beds[n].source = c; });
    }
    return out;
  }
  function readMusic(j, base) {
    if (!j || typeof j !== 'object' || !j.pieces || typeof j.pieces !== 'object') throw new Error('music.json');
    const out = { order: [], pieces: {} };
    for (const k of Array.isArray(j.order) ? j.order : Object.keys(j.pieces)) {
      const p = j.pieces[k], url = p && typeof p.file === 'string' ? here(p.file, base) : '';
      if (!url || !(num(p.dur) > 0) || out.pieces[k]) continue;
      const notes = (Array.isArray(p.notes) ? p.notes : []).filter(n => Array.isArray(n) && num(n[0]) >= 0 && num(n[1]) > 0)
        .map(n => [n[0], n[1]]).sort((a, b) => a[0] - b[0]);
      const rests = (Array.isArray(p.rests) ? p.rests : []).filter(r => Array.isArray(r) && num(r[0]) >= 0 && num(r[1]) > num(r[0]))
        .map(r => [r[0], r[1]]);
      const info = JSON.parse(JSON.stringify(p));
      delete info.notes;
      out.pieces[k] = { name: k, url, bytes: num(p.bytes) || 0, dur: p.dur, gain: isFinite(num(p.gain)) ? p.gain : -20, notes, rests, info };
      out.order.push(k);
    }
    return out;
  }
  function decode(c, data) {
    return new Promise((res, rej) => {
      let done = false;
      const ok = b => { if (!done && b) { done = true; res(b); } };
      const no = e => { if (!done) { done = true; rej(e || new Error('decode')); } };
      try { const p = c.decodeAudioData(data, ok, no); if (p && typeof p.then === 'function') p.then(ok, no); } catch (e) { no(e); }
    });
  }
  function fileOf(url, what, name, bytes) {
    let f = FILES.get(url);
    if (!f) FILES.set(url, f = { url, what, name, bytes: bytes || 0, state: 'idle', data: null, buf: null, dec: null, got: 0, waiters: [] });
    return f;
  }
  function fetchFile(f) {
    if (f.state !== 'idle') return;
    f.state = 'fetch';
    let p;
    try { p = fetch(f.url); } catch (e) { p = Promise.reject(e); }
    p.then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
      .then(ab => { f.data = ab; f.got = ab.byteLength; f.state = 'fetched'; decodeFile(f); }, () => failFile(f, 'net'))
      .catch(e => console.error(e));
  }
  function decodeFile(f) {
    const c = ctx || f.dec;
    if (f.state !== 'fetched' || !c) return;
    f.state = 'decode';
    const data = f.data;
    f.data = null;
    decode(c, data).then(b => { f.buf = b; f.state = 'ready'; readyFile(f); }, () => failFile(f, 'decode')).catch(e => console.error(e));
  }
  function readyFile(f) {
    f.waiters.splice(0).forEach(w => w[0](f.buf));
    announce({ what: f.what, name: f.name });
    kick();
  }
  function failFile(f, why) {   // why: 'net' (fetched again if it is asked for again: piece()) or 'decode' (left)
    f.state = 'fail'; f.why = why; f.data = null;
    f.waiters.splice(0).forEach(w => w[1](new Error('v6 sound: no ' + f.url)));
    kick();
  }
  /** a promise of f's buffer; dec: a context to decode in when there is no live one (the checking aids) */
  function need(f, dec) {
    if (f.state === 'ready') return Promise.resolve(f.buf);
    if (f.state === 'fail') return Promise.reject(new Error('v6 sound: no ' + f.url));
    return new Promise((res, rej) => {
      f.waiters.push([res, rej]);
      if (dec && !f.dec) f.dec = dec;
      if (f.state === 'idle') fetchFile(f); else decodeFile(f);
    });
  }
  function decodeWaiting() { for (const f of FILES.values()) if (f.state === 'fetched') decodeFile(f); }
  let OFF = null;
  const offDecoder = () => OFF || (OFF = OAC ? new OAC(1, 1, 48000) : null);
  const spriteFile = k => { const s = MAN.sprites[k]; return fileOf(s.url, 'sprite', k, s.bytes); };
  function spriteBuf(k) { const s = MAN && MAN.sprites[k], f = s && FILES.get(s.url); return f && f.state === 'ready' ? f.buf : null; }
  let spritesAsked = false;
  /** the sprites, once there is a context and a manifest: the interface's first, then the rest */
  function loadSprites() {
    if (spritesAsked || !MAN || !ctx) return;
    spritesAsked = true;
    const keys = Object.keys(MAN.sprites).sort((a, b) => (b === 'ui') - (a === 'ui'));
    if (!keys.length) return;
    const first = keys.shift(), rest = () => keys.forEach(k => fetchFile(spriteFile(k)));
    need(spriteFile(first)).then(rest, rest);
  }

  /* 'sound:ready', never before the page's scripts have run and main.js has
     booted (so a scene made at boot hears it) */
  let domDone = document.readyState === 'complete';
  const early = [];
  function announce(e) {
    if (domDone) setTimeout(() => { if (V6.emit) V6.emit('sound:ready', e); }, 0);
    else early.push(e);
  }
  if (!domDone) {
    const fin = () => { if (domDone) return; domDone = true; early.splice(0).forEach(announce); };
    document.addEventListener('DOMContentLoaded', fin);
    addEventListener('load', fin);
  }
  const loadWaiters = [];
  function settle(which) {
    settled[which] = true;
    if (settled.sounds && settled.music) loadWaiters.splice(0).forEach(r => r());
  }
  function getJSON(url) {
    return fetch(url).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  if (AUDIO && typeof fetch === 'function') {
    getJSON(AUDIO + 'sounds.json').then(j => readSounds(j, AUDIO)).then(m => { MAN = m; }, noop).then(() => {
      settle('sounds');
      if (!MAN) { kick(); return; }
      announce({ what: 'manifest', name: 'sounds' });
      loadSprites();
      kick();
    }).catch(e => console.error(e));
    getJSON(AUDIO + 'music.json').then(j => readMusic(j, AUDIO)).then(m => { MUS = m; }, noop).then(() => {
      settle('music');
      if (MUS) announce({ what: 'manifest', name: 'music' });
      kick();
    }).catch(e => console.error(e));
  } else { settle('sounds'); settle('music'); }

  /** everything waiting on a file, a manifest or the context looks again */
  function kick() {
    for (const h of beds.values()) if (h.wanted) fetchBed(h);
    if (current) pieceKick(current);
    if (!live()) return;
    for (const h of beds.values()) {
      if (!h.wanted) continue;
      if (!h.live) { buildBed(h); continue; }
      if (h.live.kind === 'synth' && h.how !== 'synth') {   // the recording is ready: over to it in 1 s
        const buf = bedBuf(h);
        if (buf) { const old = h.live; h.live = recLayer(h, buf, XFADE); dropLayer(old, XFADE); }
      }
    }
  }

  /* ---------------------------------------------------------- one-shots */
  const voices = {}, lastAt = {}, lastTake = {}, stepAt = {};
  let eggAt = -1e9;
  function panOf(o) {
    if (o.pan !== undefined && o.pan !== null) return clamp(+o.pan || 0, -1, 1);
    const W = V6.stage && V6.stage.W;
    if (o.x !== undefined && o.x !== null && W) return clamp((o.x / W) * 2 - 1, -1, 1) * 0.5;
    return 0;
  }
  /** a name's bus: its recipe's, or by its group for a name that is only recorded */
  function busOf(name) {
    const rc = R[name];
    if (rc) return rc.g;
    return /^(ui|term|egg|arcade)\./.test(name) ? 'ui' : /^(game|run|resurface|icehouse|thinice|butterfly)\./.test(name) ? 'game' : 'him';
  }
  /** a take's window in its sprite: from 30 ms before it to 60 ms after it, clamped to the buffer -> [offset, length] */
  function windowOf(e, k, buf) {
    const tk = e.takes[k], off = clamp(tk[0] - 0.03, 0, buf.duration), len = Math.min(tk[1] + 0.09, buf.duration - off);
    return len > 0.005 ? [off, len] : null;
  }
  /** which take: by step for names that climb, else at random and never the one played last */
  function pickTake(e, step) {
    const n = e.takes.length;
    if (e.steps || step >= 0) return clamp(step >= 0 ? step : 0, 0, n - 1);
    const last = lastTake[e.name];
    if (n > 1 && last !== undefined && last < n) { const k = Math.floor(rand() * (n - 1)); return k >= last ? k + 1 : k; }
    return Math.floor(rand() * n);
  }
  /** a take's window w into the voice at t, at rate r; returns its end */
  function takeInto(c, v, t, e, buf, w, r) {
    const s = c.createBufferSource(), end = t + w[1] / r;
    s.buffer = buf; s.playbackRate.value = r;
    let dest = v.out;
    if (e.name === 'ui.wipe' && c.createStereoPanner) {   // with the machine, left to right over its length, as the synthesized wipe
      const pn = c.createStereoPanner(); pn.pan.setValueAtTime(-0.5, t); pn.pan.linearRampToValueAtTime(0.5, end);
      pn.connect(v.out); dest = pn;
    }
    s.connect(dest);
    v.src(s, t, end + 0.01, w[0], w[1]);
    return end;
  }
  function play(name, o) { playAs(name, o, null); }
  /** how: null plays the recording once its sprite is ready, else the synthesized sound; 'rec' or 'synth' only that version (dev/sound.html) */
  function playAs(name, o, how) {
    const rc = R[name], e = how !== 'synth' && MAN ? MAN.names[name] || null : null;
    if (!rc && !e) return;
    if (!live()) { stats.skipped++; return; }
    o = o || {};
    const buf = e ? spriteBuf(e.sprite) : null;
    const now = ctx.currentTime, t = now + 0.006 + clamp(+o.delay || 0, 0, 10);
    let rate = clamp(+o.rate || 1, 0.25, 4), step = -1;
    const la = lastAt[name];
    if (name === 'ui.resolve' || (buf && e.steps)) {   // one photo's steps climb; photos resolving together are one shimmer
      if (la && Math.abs(la.t - t) < 0.04) return;
      if (!o.rate) {
        const w = performance.now(), sa = stepAt[name] || (stepAt[name] = { i: 0, at: -1e9 });
        const top = (buf ? e.takes.length : RESOLVE.length) - 1;
        sa.i = w - sa.at < 300 ? Math.min(top, sa.i + 1) : 0; sa.at = w; step = sa.i;
        if (!buf && name === 'ui.resolve') rate = RESOLVE[Math.min(step, RESOLVE.length - 1)];
      }
    } else if (la && Math.abs(la.t - t) < 0.03 && Math.abs(la.r - rate) < 0.01) return;
    if (GAP[name] && la && t - la.t < GAP[name]) return;
    let k = -1, win = null;
    if (buf) { k = how && o.take !== undefined ? clamp(o.take | 0, 0, e.takes.length - 1) : pickTake(e, step); win = windowOf(e, k, buf); }
    const rec = !!win;
    if (!rec && (how === 'rec' || !rc)) { stats.skipped++; return; }
    lastAt[name] = { t, r: rate };
    const list = voices[name] || (voices[name] = []);
    for (let i = list.length - 1; i >= 0; i--) if (list[i].end <= now) list.splice(i, 1);
    const cap = rc ? rc.max : 3;
    while (list.length >= cap) steal(list.shift(), t);
    if (nVoices >= MAX_VOICES) { stats.skipped++; return; }
    const wall = performance.now();
    if (name.indexOf('egg.') === 0) {   // his page's note is the one sound of that click: a bubble's blip makes way
      eggAt = wall;
      (voices.emote || []).forEach(x => { if (wall - x.wall < 120) steal(x, t); });
    }
    const g = clamp(o.gain === undefined || o.gain === null ? 1 : +o.gain, 0, 2);
    const v = voice(ctx, G.bus[busOf(name)], (rec ? dB(e.gain) : lvl(name)) * g, panOf(o));
    v.wall = wall;
    try {
      if (rec) {
        lastTake[name] = k;
        v.end = takeInto(ctx, v, t, e, buf, win, clamp(rate * (1 + e.vary * (rand() * 2 - 1)), 0.25, 4));
      } else v.end = rc.fn(ctx, v, t, o, rate) || t + rc.dur;
    } catch (err) { console.error(err); return; }
    list.push(v);
    count(stats.started, name);
    count(rec ? stats.recorded : stats.synth, name);
  }

  /* ---------------------------------------------------------- beds
     A bed's handle has one layer playing (h.live): the recording, looped from
     its decoded buffer between loop[0] and loop[1] (its gain straight to the
     amb bus: no NORM, no clipper, the file is levelled already), or the
     synthesized bed (bedChain). Until the recording is ready the synthesized
     one plays, and crossfades to it over 1 s when it is (kick). A layer is
     panned only when the bed was given x or pan: an unpanned mono layer
     through a StereoPannerNode would lose 3 dB against what the tool measures. */
  const QUIET = { set() { return QUIET; }, stop() {} };
  const FADE = 0.45, XFADE = 1;
  const OWN = { 'amb.term': 1 };   // a screen's own bed: the laptop's whirr is not ducked by its own screen
  const beds = new Map();
  const recBed = h => (h.how !== 'synth' && MAN ? MAN.beds[h.name] || null : null);
  function bedBuf(h) { const rb = recBed(h), f = rb && FILES.get(rb.url); return f && f.state === 'ready' ? f.buf : null; }
  /** a wanted bed's recording: fetched as loop() asks for it, once there is a context (so nothing but the manifests loads before the first click) */
  function fetchBed(h) { const rb = recBed(h); if (rb && on && ctx && h.wanted) fetchFile(fileOf(rb.url, 'bed', h.name, rb.bytes)); }
  function loop(name, o) { return loopAs(name, o, null); }
  /** how: null as the site plays it; 'rec' or 'synth' only that version (dev/sound.html; its own handle) */
  function loopAs(name, o, how) {
    if (!BEDS[name] && !(MAN && MAN.beds[name])) return QUIET;
    if (how === 'synth' && !BEDS[name]) return QUIET;
    o = o || {};
    const key = how ? name + ' ' + how : name;
    let h = beds.get(key);
    if (h) { h.set(o); return h; }
    h = { name, key, how, gain: 1, pan: 0, panned: false, wanted: true, live: null };
    h.set = so => {
      so = so || {};
      const gi = so.gain !== undefined && so.gain !== null, pi = so.pan !== undefined || so.x !== undefined;
      if (gi) h.gain = clamp(+so.gain || 0, 0, 3);
      if (pi) { h.pan = panOf(so); h.panned = true; }
      const L = h.live;
      if (L && ctx) {
        const t = ctx.currentTime;
        if (gi && !L.fading) { const g = L.out.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setTargetAtTime(L.level * h.gain, t, 0.12); }
        if (pi && L.pan) L.pan.pan.setTargetAtTime(h.pan, t, 0.1);
      }
      return h;
    };
    h.stop = fade => {
      if (!h.wanted) return;
      h.wanted = false;
      if (beds.get(key) === h) beds.delete(key);
      stopBed(h, fade);
    };
    h.set(o);
    beds.set(key, h);
    fetchBed(h);
    if (live()) buildBed(h);
    return h;
  }
  function buildBed(h) {
    if (h.live || !h.wanted || !ctx) return;
    const buf = bedBuf(h);
    if (buf) h.live = recLayer(h, buf, FADE);
    else if (h.how !== 'rec' && BEDS[h.name]) h.live = synthLayer(h, FADE);
  }
  /** where a layer plays into: its panner (only when asked for) and the amb bus, or OWN's own path */
  function bedOut(h, out) {
    const dest = OWN[h.name] ? G.own : G.bus.amb;
    if (h.panned && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = h.pan; out.connect(p); p.connect(dest); return p; }
    out.connect(dest);
    return null;
  }
  function synthLayer(h, fade) {
    const c = ctx, ch = bedChain(c, h.name), out = ch.out, list = [], pan = bedOut(h, out);
    try { BEDS[h.name](c, ch.mix, list); } catch (e) { console.error(e); try { (pan || out).disconnect(); } catch (e2) { /* gone */ } return null; }
    const t = c.currentTime;
    for (const s of list) { if (s.buffer) s.start(t, rand() * s.buffer.duration); else s.start(t); }
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(lvl(h.name) * h.gain, t + fade);
    count(stats.synth, h.name);
    return { kind: 'synth', out, pan, list, fading: false, level: lvl(h.name) };
  }
  const loopSpan = (rb, buf) => { const d = buf.duration, a = clamp(rb.loop[0], 0, d), b = clamp(rb.loop[1], 0, d); return b - a > 0.05 ? [a, b] : [0, d]; };
  function recLayer(h, buf, fade) {
    const c = ctx, rb = recBed(h), out = amp(c, 0), pan = bedOut(h, out), s = c.createBufferSource(), ab = loopSpan(rb, buf);
    s.buffer = buf; s.loop = true; s.loopStart = ab[0]; s.loopEnd = ab[1];
    s.connect(out);
    const t = c.currentTime, level = dB(rb.gain);
    s.start(t, ab[0] + rand() * (ab[1] - ab[0]));   // from anywhere in the loop
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(level * h.gain, t + fade);
    count(stats.recorded, h.name);
    return { kind: 'rec', out, pan, list: [s], fading: false, level };
  }
  /** a layer's way out: its gain to 0 over fade, its sources stopped, the graph let go */
  function dropLayer(L, fade) {
    const tail = L.pan || L.out;
    const kill = () => { for (const s of L.list) try { s.stop(); } catch (e) { /* stopped */ } try { tail.disconnect(); } catch (e) { /* gone */ } };
    if (!ctx || ctx.state !== 'running') { kill(); return; }
    fade = clamp(fade === undefined || fade === null ? FADE : +fade || 0, 0.05, 2);
    const t = ctx.currentTime, g = L.out.gain;
    L.fading = true;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + fade);
    for (const s of L.list) try { s.stop(t + fade + 0.05); } catch (e) { /* stopped */ }
    setTimeout(() => { try { tail.disconnect(); } catch (e) { /* gone */ } }, (fade + 0.4) * 1000);
  }
  function stopBed(h, fade) {
    const L = h.live;
    h.live = null;
    if (L) dropLayer(L, fade);
  }
  /** the context is running: decode what came before it, build what is wanted and not yet playing */
  function wake() {
    if (!ctx || ctx.state !== 'running' || !on) return;
    decodeWaiting();
    kick();
  }

  /* ---------------------------------------------------------- phrases
     Each phrase keeps its own clock (the audio clock while the context runs,
     the wall clock otherwise, stopped while the tab is hidden) and looks
     120 ms ahead: notes that can be heard are scheduled on the audio clock,
     and every note's 'sound:note' is emitted when it starts. music('summer')
     loops; a piece's stand-in (once) plays it one time under the piece's name. */
  const phrases = new Set(), named = new Map();
  let pumpTimer = 0;
  const LOOKAHEAD = 0.12;
  function phrase(name) {
    let h = named.get(name);
    if (h) return h;
    h = runPhrase(PHRASES[name], name, null);
    named.set(name, h);
    return h;
  }
  function runPhrase(ph, name, once) {
    const h = { name, ph, pt: 0, idx: 0, loop0: 0.05, lastWall: performance.now(), lastCtx: null, prev: null,
      timers: new Set(), notes: [], body: null, stopped: false, once, endAt: Infinity };
    h.stop = fade => {
      if (h.stopped) return;
      h.stopped = true;
      phrases.delete(h);
      if (named.get(name) === h) named.delete(name);
      h.timers.forEach(clearTimeout); h.timers.clear();
      if (h.body && ctx) {
        fade = clamp(fade === undefined || fade === null ? 0.4 : +fade || 0, 0.05, 2);
        const t = ctx.currentTime, g = h.body.out.gain, body = h.body;
        g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + fade);
        h.notes.forEach(n => n.srcs.forEach(s => { try { s.stop(t + fade + 0.05); } catch (e) { /* stopped */ } }));
        setTimeout(() => { try { body.out.disconnect(); } catch (e) { /* gone */ } }, (fade + 0.6) * 1000);
      }
    };
    phrases.add(h);
    pumpOn();
    pump();
    return h;
  }
  function pumpOn() { if (!pumpTimer) pumpTimer = setInterval(pump, 40); }
  function pump() {
    if (!phrases.size && !current) { clearInterval(pumpTimer); pumpTimer = 0; return; }
    const wall = performance.now();
    for (const h of Array.from(phrases)) step(h, wall);
    if (current) pieceTick(current);
  }
  function step(h, wall) {
    const running = !!(ctx && ctx.state === 'running');
    let dt = 0;
    if (!document.hidden) dt = running && h.lastCtx !== null ? ctx.currentTime - h.lastCtx : (wall - h.lastWall) / 1000;
    h.lastWall = wall; h.lastCtx = running ? ctx.currentTime : null;
    h.pt += clamp(dt, 0, 0.25);
    if (document.hidden) return;
    if (h.pt >= h.endAt) { h.stop(0.1); if (h.once) h.once.done(); return; }
    const ph = h.ph, spb = 60 / ph.bpm;
    for (let guard = 0; guard < 32 && h.idx < ph.notes.length; guard++) {
      const n = ph.notes[h.idx], s = h.loop0 + ph.at[h.idx] * spb;
      if (s > h.pt + LOOKAHEAD) break;
      const dur = n[1] * spb, lead = s - h.pt;
      /* a late tick (the page busy, the first click building the graph) still
         sounds what is left of a note when most of it is ahead, and always
         emits its event, so the stage's bow never misses a note */
      if (live() && running && lead > -dur * 0.5) {
        if (!h.body || h.body.c !== ctx) { h.body = violaBody(ctx, G.bus.music); h.body.out.gain.value = lvl('music:summer'); }
        const nv = violaNote(ctx, h.body.input, n[0], ctx.currentTime + Math.max(0, lead), dur + Math.min(0, lead), h.prev);
        h.notes.push(nv);
        const now = ctx.currentTime;
        for (let i = h.notes.length - 1; i >= 0; i--) if (h.notes[i].end < now) h.notes.splice(i, 1);
      }
      const i = h.idx, midi = n[0];
      const id = setTimeout(() => { h.timers.delete(id); if (!h.stopped) V6.emit('sound:note', { name: h.name, i, midi, dur }); }, Math.max(0, lead * 1000));
      h.timers.add(id);
      h.prev = n[0];
      h.idx++;
      if (h.idx >= ph.notes.length) {
        if (h.once) { h.endAt = h.loop0 + ph.len * spb + 0.3; break; }   // played once: done when its last note has rung
        h.idx = 0; h.loop0 += ph.len * spb + ph.rest; h.prev = null;
      }
    }
  }

  /* ---------------------------------------------------------- the pieces
     THE PIECES in the header. h._ev is a piece's timeline (strokes, rests and
     solos in time order, in s from the source's start, h._t0 on the audio
     clock); pieceTick hands each event to a timer 120 ms ahead. */
  const KNOWN = { bach: 1, bruch: 1 };   // the stage's two: if music.json fails, the phrase stands in for them
  let current = null;                    // the piece waiting or playing (one at a time)
  const pieceDef = name => (MUS && MUS.pieces[name]) || EXTRA[name] || null;
  const latency = c => { const l = (num(c.baseLatency) || 0) + (num(c.outputLatency) || 0); return clamp(l, 0, 0.5); };
  /** 'sound:music' events go out in order, after the call that caused them has returned */
  function sayMusic(h, phase, extra) {
    const e = Object.assign({ name: h.piece, phase }, extra || {});
    Promise.resolve().then(() => { if (V6.emit) V6.emit('sound:music', e); });
  }
  function music(name, o) {
    if (PHRASES[name]) return phrase(name);
    if (pieceDef(name) || (KNOWN[name] && !MUS)) return piece(name);
    return QUIET;
  }
  function piece(name) {
    if (current && current.piece === name && current.state !== 'end') return current;
    if (current) end(current, 'stop', 0.6);
    const p = pieceDef(name), pf = p && FILES.get(p.url);
    if (pf && pf.state === 'fail' && pf.why === 'net') pf.state = 'idle';   // a dropped connection: ask again
    const h = { piece: name, state: 'wait', why: null, dur: p ? p.dur : 0, fallback: false,
      _c: null, _src: null, _g: null, _t0: 0, _ev: null, _k: 0, _wait: 0, _w: 0, _ph: null, _at: 0, _timers: new Set() };
    h.stop = fade => end(h, 'stop', fade);
    h.pos = () => {
      if (h.state === 'end') return h._at;
      if (h._src && h._c) return clamp(h._c.currentTime - h._t0, 0, h.dur);
      if (h._ph) return clamp(h._ph.pt - 0.05, 0, h.dur);
      return 0;
    };
    current = h;
    sayMusic(h, 'wait');
    pumpOn();
    pieceKick(h);
    return h;
  }
  /** a waiting piece looks again: its manifest, its file, the context */
  function pieceKick(h) {
    if (h.state !== 'wait') return;
    if (h.fallback) { if (live()) startFallback(h); return; }
    const p = pieceDef(h.piece);
    if (!p) { if (settled.music) fallback(h); return; }
    const f = fileOf(p.url, 'piece', h.piece, p.bytes);
    if (f.state === 'fail') { fallback(h); return; }
    if (on && ctx && f.state === 'idle') fetchFile(f);
    if (ctx && f.state === 'fetched') decodeFile(f);
    if (f.state === 'ready' && live() && ctx.state === 'running') startPiece(h, p, f.buf);
  }
  /** the file failed, or was not ready after 8 s: 'fail', then the phrase once, under the same handle */
  function fallback(h) {
    if (h.fallback || h.state !== 'wait') return;
    const ph = PHRASES.summer;
    h.fallback = true;
    h.dur = 0.05 + ph.len * 60 / ph.bpm;
    sayMusic(h, 'fail');
    if (live()) startFallback(h);
  }
  function startFallback(h) {
    if (h.state !== 'wait') return;
    h.state = 'play';
    /* once, unless music.json itself failed (no card can ask again): then it loops, as in round three */
    h._ph = runPhrase(PHRASES.summer, h.piece, settled.music && !MUS ? null : { done: () => end(h, 'done') });
  }
  function startPiece(h, p, buf) {
    const c = ctx, t0 = c.currentTime + 0.05, s = c.createBufferSource(), g = amp(c, 0);
    s.buffer = buf; s.connect(g); g.connect(G.dry);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(dB(p.gain), t0 + 0.02);
    s.start(t0);
    s.onended = () => { if (h._src === s) end(h, 'done'); };
    h.dur = Math.min(p.dur, buf.duration) || buf.duration;
    h._c = c; h._src = s; h._g = g; h._t0 = t0; h._k = 0; h._ev = timeline(p, h.dur);
    h.state = 'play';
    count(stats.started, 'music:' + h.piece);
    count(stats.recorded, 'music:' + h.piece);
    sayMusic(h, 'start', { dur: h.dur });
    pumpOn();
    pieceTick(h);
  }
  function timeline(p, dur) {
    const ev = [];
    p.notes.forEach((n, i) => { if (n[0] < dur) ev.push({ at: n[0], o: 1, i, d: n[1] }); });
    p.rests.forEach(r => {
      if (r[0] >= dur) return;
      ev.push({ at: r[0], o: 2, until: r[1] });
      if (r[1] < dur) ev.push({ at: r[1], o: 0, solo: true });
    });
    return ev.sort((a, b) => a.at - b.at || a.o - b.o);
  }
  function pieceTick(h) {
    if (h.state === 'wait') {
      const w = performance.now();
      if (live() && !h.fallback) {   // 8 s of sound on and running without the file: the phrase instead
        h._wait += clamp((w - (h._w || w)) / 1000, 0, 0.25);
        if (h._wait >= 8) { fallback(h); return; }
      }
      h._w = w;
      pieceKick(h);
      return;
    }
    if (h.state !== 'play' || !h._src) return;
    const c = h._c;
    if (c.state !== 'running') return;   // asleep (the tab hidden): the piece and its clock wait together
    const now = c.currentTime, lat = latency(c);
    while (h._k < h._ev.length) {
      const ev = h._ev[h._k], at = h._t0 + ev.at;
      if (at > now + LOOKAHEAD) break;
      h._k++;
      const id = setTimeout(() => {
        h._timers.delete(id);
        if (h.state !== 'play') return;
        if (ev.solo) sayMusic(h, 'solo');
        else if (ev.until !== undefined) sayMusic(h, 'rest', { until: ev.until });
        else if (V6.emit) V6.emit('sound:note', { name: h.piece, i: ev.i, midi: null, dur: ev.d });
      }, Math.max(0, (at - now + lat) * 1000));
      h._timers.add(id);
    }
    if (now > h._t0 + h.dur + 0.25) end(h, 'done');   // its onended late or lost
  }
  function end(h, why, fade) {
    if (h.state === 'end') return;
    h._at = h.pos();
    h.state = 'end'; h.why = why;
    h._timers.forEach(clearTimeout); h._timers.clear();
    if (h._ph) { const ph = h._ph; h._ph = null; ph.stop(why === 'done' ? 0.1 : fade === undefined || fade === null ? 0.4 : fade); }
    if (h._src) {
      const s = h._src, g = h._g, c = h._c;
      h._src = null; s.onended = null;
      if (why === 'done' || c !== ctx || c.state !== 'running') { try { s.stop(); } catch (e) { /* ended */ } try { g.disconnect(); } catch (e) { /* gone */ } }
      else {
        const f = clamp(fade === undefined || fade === null ? 0.6 : +fade || 0, 0.02, 3), t = c.currentTime;
        g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + f);
        try { s.stop(t + f + 0.05); } catch (e) { /* ended */ }
        setTimeout(() => { try { g.disconnect(); } catch (e) { /* gone */ } }, (f + 0.4) * 1000);
      }
    }
    if (current === h) current = null;
    sayMusic(h, 'end', { why });
  }
  /** music.json's pieces in order, without the strokes */
  function pieces() {
    return MUS ? MUS.order.map(k => Object.assign(JSON.parse(JSON.stringify(MUS.pieces[k].info)), { name: k })) : [];
  }
  /** every source of both files, the CC BY ones first */
  function credits() {
    const out = [];
    if (MUS) for (const k of MUS.order) {
      const p = MUS.pieces[k].info, c = { id: 'music:' + k, kind: 'music', title: p.title, by: p.by || p.recording, url: p.source,
        licence: p.licence, licenceUrl: p.licenceUrl, credit: p.credit, names: ['music:' + k] };
      if (p.year !== undefined) c.year = p.year;
      if (p.changes !== undefined) c.changes = p.changes;
      out.push(c);
    }
    if (MAN) for (const s of MAN.sources) out.push(Object.assign({ kind: 'sound' }, JSON.parse(JSON.stringify(s))));
    return out.sort((a, b) => (b.credit === 'required') - (a.credit === 'required'));
  }

  /* ---------------------------------------------------------- on and off */
  function set(v) {
    on = !!v; S.on = on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { /* private window */ }
    clearTimeout(offTimer);
    if (on) {
      if (start() && ctx) {
        const t = ctx.currentTime, g = G.master.gain;
        g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(dB(MASTER), t + 0.08);
        wake();
        play('ui.toggle', { delay: 0.06 });
      }
      kick();   // the files of beds and pieces asked for while sound was off
    } else {
      if (current && current.state === 'play') end(current, 'off', 0.15);
      if (ctx) {
        const t = ctx.currentTime, g = G.master.gain;
        g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + 0.15);
        offTimer = setTimeout(() => { if (!on && ctx && ctx.state === 'running') ctx.suspend().catch(noop); }, 260);
      }
    }
    V6.emit('sound', on);
  }

  /* ---------------------------------------------------------- his actions */
  const EMOTE = { '!': 1.26, '?': 1.12, note: 1, heart: 0.89, dots: 0.84, star: 1.33 };
  const SURFACE = { snow: 1, ice: 1, wood: 1, tile: 1, stone: 1 };
  const prevAction = new WeakMap();
  const fresh = L => !!(L && L.drawn && L.drawn.n >= (V6.frameCount | 0) - 2);
  const recNow = name => !!(MAN && MAN.names[name] && spriteBuf(MAN.names[name].sprite));
  /* a little random level, and pitch when the sound is synthesized (a recorded
     one has its takes and its vary already) */
  const vary = (x, k, name) => ({ x, rate: name && recNow(name) ? 1 : 1 + (rand() - 0.5) * 0.1, gain: 1 - rand() * (k || 0.2) });
  const stepOf = L => 'step.' + (SURFACE[L.surface] ? L.surface : 'snow');
  function onLeo(L, action, frame) {
    if (action === 'emote') {   // a bubble: a quiet blip, unless an egg note just played for the same click (egg.js)
      if (fresh(L) && performance.now() - eggAt >= 120) play('emote', { x: L.drawn.ax, rate: EMOTE[frame] || 1 });
      return;
    }
    if (action === 'poof') {    // L.dress() with a poof (leo.js calls the hook with the new outfit)
      if (fresh(L)) play('poof', { x: L.drawn.ax });
      return;
    }
    const prev = prevAction.get(L);
    if (prev !== action) prevAction.set(L, action);
    if (!live() || !fresh(L)) return;
    const x = L.drawn.ax;
    switch (action) {
      case 'walk': if (frame === 0 || frame === 3) play(stepOf(L), vary(x, 0, stepOf(L))); break;
      case 'glide': if (frame === 0 || frame === 2) play('skate.stride', vary(x)); break;
      case 'butterfly': if (frame === 2) play('pad.save', { x }); break;
      case 'glove': if (frame === 1) play('glove.save', { x }); break;
      case 'blocker': if (frame === 1) play('glove.save', { x, rate: 0.82 }); break;
      case 'write':
        if (prev !== action) play('page.flip', { x });   // the notebook opens
        if (frame <= 3) play('write', vary(x, frame & 1 ? 0.45 : 0.15, 'write'));
        break;
      case 'type':
        if (frame <= 7) {
          play('type', vary(x, 0.35, 'type'));
          if (rand() < 0.3) play('type', { x, rate: 0.9 + rand() * 0.2, gain: 0.45, delay: 0.035 + rand() * 0.02 });
        }
        break;
      case 'raise': if (frame === 1) play('lantern.lift', { x }); break;
      case 'sitdown': case 'pond-sit': if (frame === 1) play('sit', { x }); break;
      /* poses from other files (V6.leo.defineAction): the pond's laptop burst
         (six keystrokes, frames 0 to 5), the case lifted off the snow, the
         camp's lantern stood on the snow */
      case 'pond-type': if (frame <= 5) { play('type', vary(x, 0.35, 'type')); if (rand() < 0.3) play('type', { x, rate: 0.9 + rand() * 0.2, gain: 0.45, delay: 0.035 + rand() * 0.02 }); } break;
      case 'pond-lift': if (frame === 0) play('case.open', { x, gain: 0.55, rate: 0.92 }); break;
      case 'setdown': if (frame === 2) play('lantern.lift', { x, gain: 0.55, rate: 0.85 }); break;
      case 'toss': if (frame === 0) play('step.wood', { x, gain: 0.6, rate: 0.88 }); break;   // a log taken up off the pile (it lands with the camp's fire.log)
      default: guess(L, action, frame, x); break;
    }
    if (prev === 'glide' && action !== 'glide') play('skate.stop', { x });
  }
  /* a pose added later that is clearly a walk or a sit: a walk's contacts at
     its first and middle frames, a one-shot sit as it lands (its last frame) */
  const GUESS = {};
  function guess(L, action, frame, x) {
    let k = GUESS[action];
    if (k === undefined) {
      const d = V6.leo && V6.leo._A && V6.leo._A[action], n = d && d.frames ? d.frames.length : 0;
      k = GUESS[action] = !n ? null
        : /walk/.test(action) && n >= 4 && n % 2 === 0 ? { walk: [0, n / 2] }
        : /(^|-)sit(down)?$|sitdown/.test(action) && !d.loop ? { sit: n - 1 } : null;
    }
    if (!k) return;
    if (k.walk && k.walk.indexOf(frame) >= 0) play(stepOf(L), vary(x, 0, stepOf(L)));
    else if (k.sit === frame) play('sit', { x });
  }
  if (V6.leo && typeof V6.leo.onFrame === 'function') V6.leo.onFrame(onLeo);

  /* ---------------------------------------------------------- the interface
     Clicks only: round four has no hover sounds in the world (ui.hover stays
     a name, for the dev page; the laptop's menu plays its own term.move). */
  const PRESS = '.btn, .tab, .opt, .row, .hot, button, a[href], [role="button"]';
  function panAt(el, e) {
    const vw = window.innerWidth || 1;
    let x = e && e.clientX ? e.clientX : null;
    if (x === null) { const r = el.getBoundingClientRect(); x = r.left + r.width / 2; }
    return clamp((x / vw) * 2 - 1, -1, 1) * 0.35;
  }
  document.addEventListener('click', e => {
    if (!e.isTrusted || !on || !ctx) return;
    const t = e.target && e.target.closest ? e.target.closest(PRESS) : null;
    if (!t || t.disabled || t.getAttribute('aria-disabled') === 'true') return;
    if (t.closest('.game-pad')) return;   // a game's own buttons sound as the game
    const a = V6.active ? V6.active() : null;
    if (a && a.indexOf('game-') === 0 && !t.closest('.game-ui')) return;
    play(t.hasAttribute('aria-pressed') ? 'ui.toggle' : 'ui.press', { pan: panAt(t, e) });
  }, true);

  /* ---------------------------------------------------------- checking aids */
  const unsynth = name => (/^synth:/.test(name) ? [name.slice(6), true] : [name, false]);
  function classOf(name) {
    name = unsynth(name)[0];
    if (BEDS[name] || (MAN && MAN.beds[name])) return 'bed';
    if (/^music:/.test(name)) return 'music';
    if (TICKS[name]) return 'tick';
    if (R[name]) return R[name].g;
    return MAN && MAN.names[name] ? busOf(name) : null;
  }
  function durOf(name) {
    const u = unsynth(name), n = u[0], synth = u[1];
    const e = !synth && MAN ? MAN.names[n] : null, rb = !synth && MAN ? MAN.beds[n] : null;
    if (e) return Math.max.apply(null, e.takes.map(t => t[1])) + 0.11;
    if (rb) return 1.2 + (rb.loop[1] - rb.loop[0]);
    if (BEDS[n]) return 8;
    if (/^music:/.test(n)) { const p = pieceDef(n.slice(6)); return p ? p.dur + 0.3 : PHRASES[n.slice(6)] ? 16 : 0; }
    return R[n] ? R[n].dur : 0;
  }
  function sourceOf(name) {
    const e = MAN && MAN.names[name], rb = MAN && MAN.beds[name], s = (e || rb || {}).source || null;
    const credit = s ? { title: s.title, by: s.by, licence: s.licence, url: s.url, licenceUrl: s.licenceUrl, credit: s.credit } : {};
    if (e) return Object.assign({ kind: 'recorded', takes: e.takes.length, sprite: e.sprite, gain: e.gain, vary: e.vary, steps: e.steps, ready: !!spriteBuf(e.sprite) }, credit);
    if (rb) { const f = FILES.get(rb.url); return Object.assign({ kind: 'recorded', takes: 1, bed: true, gain: rb.gain, loop: rb.loop.slice(), ready: !!(f && f.state === 'ready') }, credit); }
    if (/^music:/.test(name)) {
      const p = pieceDef(name.slice(6));
      if (p) { const f = FILES.get(p.url); return { kind: 'recorded', piece: true, title: p.info.title, by: p.info.recording, licence: p.info.licence, takes: 1, gain: p.gain, ready: !!(f && f.state === 'ready') }; }
      return PHRASES[name.slice(6)] ? { kind: 'synthesized' } : null;
    }
    return R[name] || BEDS[name] ? { kind: 'synthesized' } : null;
  }
  function catalogue() {
    const extra = MUS ? MUS.order.map(k => 'music:' + k) : [];
    return CATALOGUE.map(([g, n]) => [g, g === 'stage' ? n.concat(extra) : n.slice()]);
  }
  /** render a sound offline (see the header): fetches and decodes what it needs first */
  function render(name, secs, seed, raw, opt) {
    if (!OAC) return Promise.reject(new Error('no OfflineAudioContext'));
    const u = unsynth(name), n = u[0], synth = u[1];
    const x = { e: null, rb: null, pc: null, buf: null };
    if (!synth && MAN) { x.e = MAN.names[n] || null; x.rb = !raw ? MAN.beds[n] || null : null; }
    if (/^music:/.test(n)) x.pc = pieceDef(n.slice(6));
    const f = x.e ? spriteFile(x.e.sprite) : x.rb ? fileOf(x.rb.url, 'bed', n, x.rb.bytes) : x.pc ? fileOf(x.pc.url, 'piece', x.pc.name, x.pc.bytes) : null;
    const got = f ? need(f, ctx || offDecoder()) : Promise.resolve(null);
    return got.then(buf => { x.buf = buf; return draw(n, secs, seed, raw, opt || {}, x); });
  }
  function draw(name, secs, seed, raw, opt, x) {
    secs = clamp(+secs || 2, 0.05, 180);
    const sr = 48000, n = Math.ceil(sr * secs), oc = new OAC(2, n, sr);
    const keep = rand;
    rand = V6.rng ? V6.rng(seed || 7) : keep;
    let ok = true;
    try {
      const g = graph(oc);
      if (x.e && x.buf) {          // one take: a fresh context, its window from 0.02 s, rate 1 (the gains assume this)
        const e = x.e, k = opt.take !== undefined ? clamp(opt.take | 0, 0, e.takes.length - 1) : Math.floor(rand() * e.takes.length);
        const w = windowOf(e, k, x.buf);
        if (w) takeInto(oc, voice(oc, g.bus[busOf(name)], dB(e.gain), 0, true), 0.02, e, x.buf, w, 1); else ok = false;
      } else if (x.rb && x.buf) {  // a recorded bed: its loop from loop[0], faded in as the site does, unpanned
        const out = amp(oc, 0), s = oc.createBufferSource(), ab = loopSpan(x.rb, x.buf);
        out.connect(OWN[name] ? g.own : g.bus.amb);
        s.buffer = x.buf; s.loop = true; s.loopStart = ab[0]; s.loopEnd = ab[1]; s.connect(out); s.start(0, ab[0]);
        out.gain.setValueAtTime(0, 0); out.gain.linearRampToValueAtTime(dB(x.rb.gain), FADE);
      } else if (x.pc && x.buf) {  // a piece: from its start, dry, at its gain
        const out = amp(oc, 0), s = oc.createBufferSource();
        out.connect(g.dry); s.buffer = x.buf; s.connect(out);
        out.gain.setValueAtTime(0, 0.02); out.gain.linearRampToValueAtTime(dB(x.pc.gain), 0.04);
        s.start(0.02);
      } else if (BEDS[name] && raw) {   // the bed's own mix, unscaled, straight out (to measure NORM)
        const mix = amp(oc, 1), list = [];
        mix.connect(oc.destination);
        BEDS[name](oc, mix, list);
        for (const s of list) { if (s.buffer) s.start(0, rand() * s.buffer.duration); else s.start(0); }
      } else if (BEDS[name]) {
        const ch = bedChain(oc, name), out = ch.out, list = [];
        out.connect(OWN[name] ? g.own : g.bus.amb);
        BEDS[name](oc, ch.mix, list);
        for (const s of list) { if (s.buffer) s.start(0, rand() * s.buffer.duration); else s.start(0); }
        out.gain.setValueAtTime(0, 0); out.gain.linearRampToValueAtTime(lvl(name), FADE);
      } else if (/^music:/.test(name) && PHRASES[name.slice(6)]) {
        const ph = PHRASES[name.slice(6)], spb = 60 / ph.bpm, body = violaBody(oc, g.bus.music);
        body.out.gain.value = lvl('music:summer');
        let t = 0.05, i = 0, prev = null;
        while (t < secs) {
          const nn = ph.notes[i], d = nn[1] * spb;
          violaNote(oc, body.input, nn[0], t, d, prev);
          prev = nn[0]; t += d; i++;
          if (i >= ph.notes.length) { i = 0; t += ph.rest; prev = null; }
        }
      } else if (R[name]) {
        const v = voice(oc, g.bus[R[name].g], lvl(name), 0, true);
        R[name].fn(oc, v, 0.02, {}, 1);
      } else ok = false;
    } finally { rand = keep; }
    if (!ok) return Promise.resolve(new Float32Array(2 * n));
    return oc.startRendering().then(buf => {
      const out = new Float32Array(2 * n);
      out.set(buf.getChannelData(0)); out.set(buf.getChannelData(1), n);
      return out;
    });
  }

  /* ---------------------------------------------------------- export */
  S.play = play;
  S.loop = loop;
  S.music = (name, o) => music(name, o);
  S.pieces = pieces;
  S.credits = credits;
  S.set = set;
  S.on = on;
  S.stub = false;
  S._render = render;
  Object.defineProperty(S, '_catalogue', { configurable: true, enumerable: true, get: catalogue });
  S._class = classOf;
  S._dur = durOf;
  S._source = sourceOf;
  S._stats = stats;
  S._takes = () => Object.assign({}, lastTake);
  S._play = (name, o, how) => playAs(name, o, how === 'rec' || how === 'synth' ? how : null);
  S._loop = (name, o, how) => loopAs(name, o, how === 'rec' || how === 'synth' ? how : null);
  S._piece = name => {
    const p = pieceDef(name);
    return p ? { name, url: p.url, dur: p.dur, gain: p.gain, notes: p.notes.map(a => a.slice()), rests: p.rests.map(a => a.slice()), info: JSON.parse(JSON.stringify(p.info)) } : null;
  };
  S._addPieces = (json, base) => {
    const m = readMusic(json, base || location.href);
    m.order.forEach(k => { EXTRA[k] = m.pieces[k]; });
    return m.order.slice();
  };
  S._duck = k => {
    if (k !== undefined) duckTo(k);
    const t = G ? G.c.currentTime : 0;
    return { want: duckWant, gain: G && G.plan ? planAt(G.plan.gain, t) : 1, hz: G && G.plan ? planAt(G.plan.hz, t) : 0 };
  };
  S._loaded = () => (settled.sounds && settled.music ? Promise.resolve() : new Promise(r => loadWaiters.push(r)));
  S._files = () => Array.from(FILES.values()).map(f => ({ url: f.url, what: f.what, name: f.name, state: f.state, bytes: f.got }));
  S._phrase = name => (PHRASES[name] ? { bpm: PHRASES[name].bpm, rest: PHRASES[name].rest, notes: PHRASES[name].notes.map(n => n.slice()) } : null);
  S._beds = () => Array.from(beds.values()).map(h => h.name + (h.how ? ' (' + h.how + ')' : '') + (h.live ? (h.live.kind === 'rec' ? ' playing the recording' : ' playing synthesized') : ' wanted'))
    .concat(Array.from(named.keys()).map(k => 'music:' + k))
    .concat(current ? ['music:' + current.piece + ' ' + current.state + (current.fallback ? ' (the phrase)' : '')] : []);
  S._context = () => ctx;
})();
