'use strict';
/* v6 · the pixel edition · sound.js: every sound of the site.
   Owner: the sound builder (rounds three, four and seven). Contract: v6/BUILD.md,
   "Round three", "Sound", "Round four", "The player", and "Round seven", "The
   sounds of space" (all synthesized). Round four plays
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
     hush(name, fade) what still sounds of a one-shot goes, over fade (default 0.4 s):
                      for a long one whose picture has closed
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
                      out (to measure its NORM). opt.rate: a one-shot's rate.
                      Seeded, so a level repeats (to 1 dB in the peak of a click).
                      It fetches and decodes what it needs, with or without a context.
     _catalogue       [[group, [names]]] as in BUILD.md, plus the extras and the pieces
     _class(name)     'ui' | 'tick' | 'him' | 'game' | 'bed' | 'music' (its level target)
     _dur(name)       how long to render it for (s): a recorded name its longest
                      take's window, a recorded bed 1.2 s and one turn of its loop
     _source(name)    { kind: 'recorded', title, by, licence, takes, ready } or
                      { kind: 'synthesized' }
     _play(name, o, how), _loop(name, o, how)   how 'rec' | 'synth': only that version
     _piece(name)     a piece's whole entry, strokes and rests included
     _addPieces(json, base)   more pieces (dev/audio/alt.json), for music() only
     _duck(kind)      'term' | 'game' | 'film' | 'none': the ducking, by hand; without an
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
     dips 12 dB; under a film of space 18 dB, so that the film's own sound is
     heard, and its silence; each eases over 0.4 s and back, following
     V6.on('route'), V6.on('transition') and V6.active(). The laptop's own
     whirr (amb.term, OWN) is not ducked by its own screen: it would sit 6 dB
     under the beds' level there, its only place.
     The pond stops its beds as it hides, so its wind is kept on behind the
     laptop's screen (behind), dipped and muffled, until he is back; the hut and
     the games have no bed, so a game has nothing to dip.
     Space: a film's sound (film.*, started by main.js) ends with the film: a
     click that skips it fades it in 0.25 s, a film over it in 0.1 s. A place's
     own one-shots (PLACE) fade in 0.4 s as he leaves it; the Tesseract's may
     ring on into the way home. The three stars' animals take turns: one fades
     as the next is woken.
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
   the part that sounds; 148 names, one flag: the interface's spread is 6.5 dB
   since round six, by space.fall at -36.6): the interface RMS -43.1 (ui.page)
   to -38.0 (term.on) but for that one, peaks -24.1 at most (ui.wipe); ticks
   -46.5 and -45.8; him -41.8 (page.flip) to -36.1 (glove.save), peaks -20.2 at most
   (hut.door.open); games -36.0 to -31.0, peaks -19.1 at most; beds -42.5
   (amb.lantern) to -39.5 (amb.stage), peaks -30.3 at most (amb.venus); the pieces peak at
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
     push.in, push.out  into a room and back out of it: air rising past, and falling
                    away, as long as the move (1.05 s, 0.86 s)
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
     term.on        the laptop wakes: a soft thunk, a smooth rising tone, a faint chime
     term.off       a falling tone and a click
     term.key       a key on the laptop: a small clean tick, 15 ms (a tick: 6 dB under)
     term.move      the menu's cursor: a 30 ms triangle blip, one per 60 ms at most (a tick)
     term.select    a choice: two triangle blips rising a fifth
     amb.term   [R] (bed) the laptop's fan, very soft, and a low hum
   space (round seven, all synthesized; bus him but where it says ui). No
   tune of anyone's: what is tuned is tuned to the viola's open strings
     space.in, space.out, space.fall (ui) round six's zooms and fall (no longer called)
     space.pick (ui) something out there chosen: two small notes
     amb.space      (bed) the quiet between: a low open fifth and a breath of noise
     amb.hole       (bed) an open fifth that sinks and never lands, and what is on
                    its way in, going round from ear to ear
     sun.flare      a loop of fire: a slow roar, a low swell under it, sparks
     ship.lift      his ship goes up, 1.25 s: a thump, a crackling push that brightens
     suit.step, suit.jump, suit.land   him in his suit, short and soft, three of
                    each: a sole and the cloth of the leg; a push and a breath; a
                    thud and what hangs on the pack
   the films (as long as they are in ms, and in step with them)
     film.launch    2200: lit behind the trees, past us at .8 s, then quiet and a fifth
     film.reentry   2000: fire to .9 s, the clouds, down at 1.8 s
     film.moon      2400: a push, a glide past from side to side, the lander's jet, its feet at 2 s
     film.pull      1900 (1500 out of the hole): a pitch that falls back, eight small lights
     film.dive      1700: down the rail and round, loudest at .95 s
     film.approach  2400: the crossing to 1 s, then a place's own air, slowing
     film.ascent    2000: goes on from ship.lift; the air thins, a spark at 1.5 s
     film.hyper     2800: it gathers, jumps at .54 s, the rush, out at 2.22 s with a soft ring
     film.spiral    2200: round and round, faster and lower
     film.fall      3200: faster and faster to 1.7 s, nothing to 2 s, then thread after
                    thread of light, high up
     film.light     2400: a warm chord opens over .8 s, then grains as soft as snow
     film.home      1100: a zip, left to right, and two notes
   the Earth and the Voyagers
     pin.dragon     a cymbal's swell, a small gong that bends up, wooden blocks and
                    a small drum in a figure of their own, the gong once more
     pin.geese      seven honks a long way off, left to right, wings, and an echo
     pin.gator      drops, a splash, a low growl, the jaws at 3.07 s, under again (not played since round nine: the
                    small alligator uses lab.bubble and puck.hit)
     voyager.ping   a thin tone sent; 1.2 s after its end a fainter one comes back
     voyager.record the cover off, the needle down at 2.4 s, crackle, and G and D
                    bowed plainly together on the phrase's viola (no vibrato), 6.9 s
   the Moon
     amb.moon       (bed) no air: his own slow breath, the suit's fan, a radio's hiss
     flag.plant     two pushes .8 s apart, and a flutter that dies away
     puck.space     a slap felt in the stick, and a tone that goes on and on, up
   Mercury
     amb.mercury    (bed) a low hum, and the dry ticks of metal cooling and warming
     mercury.sizzle, mercury.frost   the lit side; the dark one, crystal by crystal
   Venus
     amb.venus      (bed) a heavy rumble, pressed down, and steel that creaks
     venus.hiss     a shower that never lands: a dull hiss and drops, 4.4 s
     venus.thunder  no crack, a weight that rolls
     venus.erupt    a grumble, the burst at .9 s, what it threw landing from 3.3 s
     umbrella       the catch, the cloth filling, tight at .33 s
   Mars
     amb.mars       (bed) a thin, high wind that comes and goes, with grit in it
     mars.rover     2 s of motors and sand; again within 1.5 s it runs on without a seam
     mars.heli      3.5 s of rotor (19 beats a second); again within 2.2 s, the same
     mars.devil     three turns round him, up and down again, 3.5 s
     mars.dusk      a warm third that sinks to a cool open fifth as the Sun goes, 5.5 s
   Jupiter
     amb.jupiter    (bed) deep, wide: two winds, one up as the other is down
     jupiter.burner the balloon's burner (at a low rate, its vent)
     jupiter.thunder  a crack, and three rolls that part to both sides
     jupiter.swirl  round the storm's edge, from ear to ear
   Saturn
     amb.saturn     (bed) glass that hardly sounds, and now and then a long quiet chime
     saturn.ice, saturn.skate   two pieces of ring meet; one long edge, and the slab hums
     saturn.chime   the rings plucked, seven notes from the outside in
   Uranus
     amb.uranus     (bed) breath over the neck of something very large
     uranus.visor, uranus.whiff   the seal and the glass; a sniff, and a sinking wobble
     uranus.winter  the Sun goes down for 21 years: a tick for each, and the cold, 6.6 s
   Neptune
     amb.neptune    (bed) a roaring wind a long way off, in gusts
     neptune.gust, neptune.catch, neptune.line   one gust from side to side; a diamond
                    in the glove (at a low rate, off the helmet); the reel runs
   the Tesseract
     amb.tesseract  (bed) C G D A, each string coming and going by itself, all of
                    it breathing: noise through very narrow filters
     tess.strand    a plucked string, C3 at rate 1 (1.498 G3, 2.245 D4, 3.364 A4), 4 s
     tess.knock, tess.light   two soft raps on wood and glass; a slow bell on C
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
    'push.in': -22, 'push.out': -22, 'term.on': -22.4, 'term.off': -23.7, 'term.key': -20.9, 'term.move': -20.7,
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
    /* space (round seven): RMS -41.5 (his steps in the suit) to -37 (the launch); where a sound has one sharp peak, that sets it */
    'sun.flare': -25.7, 'ship.lift': -24.8, 'suit.step': -17.5, 'suit.jump': -17.5, 'suit.land': -21.7,
    'film.launch': -23.9, 'film.reentry': -23.0, 'film.moon': -20.5, 'film.pull': -24.0, 'film.dive': -23.9, 'film.approach': -22.7, 'film.ascent': -23.2, 'film.hyper': -23.1, 'film.spiral': -23.0, 'film.fall': -21.9, 'film.light': -22.2, 'film.home': -14.5,
    'pin.dragon': -17.4, 'pin.geese': -17.7, 'pin.gator': -20.6, 'voyager.ping': -20.1, 'voyager.record': -25.1,
    'flag.plant': -16.3, 'puck.space': -14.3,
    'mercury.sizzle': -14.8, 'mercury.frost': -13.3,
    'venus.hiss': -16.2, 'venus.thunder': -22.2, 'venus.erupt': -22.7, 'umbrella': -24.3,
    'mars.rover': -24.1, 'mars.heli': -23.5, 'mars.devil': -14.5, 'mars.dusk': -22.4,
    'jupiter.burner': -27.2, 'jupiter.thunder': -21.2, 'jupiter.swirl': -21.4,
    'saturn.ice': -18.0, 'saturn.skate': -16.6, 'saturn.chime': -22.0,
    'uranus.visor': -16.7, 'uranus.whiff': -22.8, 'uranus.winter': -23.8,
    'neptune.gust': -20.8, 'neptune.catch': -16.1, 'neptune.line': -16.1,
    'tess.strand': -22.5, 'tess.knock': -19.6, 'tess.light': -22.5,
    /* games: RMS -36 (the move tick) to -31 (the jingles) */
    'game.start': -19.5, 'game.pause': -22.1, 'game.over': -22.4, 'game.win': -19.5, 'game.best': -19.8,
    'run.jump': -9.6, 'run.duck': -11.9, 'run.land': -11.5, 'run.hit': -12.6, 'resurface.pick': -18.3, 'resurface.turn': -9.8,
    'resurface.crash': -13.9, 'icehouse.move': -3.3, 'icehouse.rotate': -10.8, 'icehouse.drop': -11.8, 'icehouse.clear': -16.7,
    'thinice.test': -10.6, 'thinice.mark': -10, 'thinice.crack': -9.4, 'thinice.clear': -22.1,
    'butterfly.shot': -10.3, 'butterfly.save': -14.2, 'butterfly.goal': -21.9, 'butterfly.post': -13.5,
    /* beds: RMS about -40.5 (the lantern's flame and the laptop's fan a little under,
       the fire's pops need the room); the clipper bounds every peak under -30 */
    'amb.wind': -31.2, 'amb.lantern': -33.2, 'amb.stage': -31.3, 'amb.lab': -28.4, 'amb.fire': -31.2, 'amb.term': -32.4, 'amb.space': -31.8,
    'amb.hole': -30.7, 'amb.moon': -31.1, 'amb.mercury': -31.8, 'amb.venus': -30.6, 'amb.mars': -33.2, 'amb.jupiter': -30.8, 'amb.saturn': -31.4, 'amb.uranus': -31.1, 'amb.neptune': -30.7, 'amb.tesseract': -31.2,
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
    ['interface', ['ui.press', 'ui.hover', 'ui.open', 'ui.close', 'ui.page', 'ui.resolve', 'ui.dissolve', 'ui.wipe', 'push.in', 'push.out', 'ui.toggle']],
    ['him', ['step.snow', 'step.ice', 'step.wood', 'step.tile', 'step.stone', 'skate.stride', 'skate.stop', 'poof', 'sit',
      'pad.save', 'glove.save', 'puck.hit', 'write', 'type', 'page.flip', 'case.open', 'lantern.lift', 'emote']],
    ['pond', ['amb.wind', 'amb.lantern', 'hut.door.open', 'hut.door.close', 'ice.crack', 'puck.slide']],
    ['stage', ['stage.spot.on', 'stage.spot.off', 'amb.stage', 'music:summer']],
    ['lab', ['lab.knob', 'lab.slide', 'lab.bubble', 'amb.lab']],
    ['camp', ['amb.fire', 'fire.pop', 'fire.log']],
    ['terminal', ['term.on', 'term.off', 'term.key', 'term.move', 'term.select', 'amb.term']],
    ['space', ['space.in', 'space.out', 'space.pick', 'space.fall', 'amb.space', 'amb.hole', 'sun.flare', 'ship.lift', 'suit.step', 'suit.jump', 'suit.land']],
    ['the films', ['film.launch', 'film.reentry', 'film.moon', 'film.pull', 'film.dive', 'film.approach', 'film.ascent', 'film.hyper', 'film.spiral', 'film.fall', 'film.light', 'film.home']],
    ['the Earth and the Voyagers', ['pin.dragon', 'pin.geese', 'pin.gator', 'voyager.ping', 'voyager.record']],
    ['the Moon', ['amb.moon', 'flag.plant', 'puck.space']],
    ['Mercury', ['amb.mercury', 'mercury.sizzle', 'mercury.frost']],
    ['Venus', ['amb.venus', 'venus.hiss', 'venus.thunder', 'venus.erupt', 'umbrella']],
    ['Mars', ['amb.mars', 'mars.rover', 'mars.heli', 'mars.devil', 'mars.dusk']],
    ['Jupiter', ['amb.jupiter', 'jupiter.burner', 'jupiter.thunder', 'jupiter.swirl']],
    ['Saturn', ['amb.saturn', 'saturn.ice', 'saturn.skate', 'saturn.chime']],
    ['Uranus', ['amb.uranus', 'uranus.visor', 'uranus.whiff', 'uranus.winter']],
    ['Neptune', ['amb.neptune', 'neptune.gust', 'neptune.catch', 'neptune.line']],
    ['the Tesseract', ['amb.tesseract', 'tess.strand', 'tess.knock', 'tess.light']],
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
     1 kHz; while a game is, they dip 12 dB; under a film of space, 18, for its
     own sound (and its silences). Each eases over 0.4 s and back. The route says
     which (V6.active() once V6.emit('route') has fired), and a film's start and end. */
  const DUCK = { none: [0, 0], term: [-6, 1000], game: [-12, 0], film: [-18, 0] };
  let duckWant = 'none', filming = false;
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
    duckTo(filming ? 'film' : duckOf(id));
    const here = V6.state ? V6.state.place : null;
    fadeOut(n => { const p = placeOf(n); return !!p && p !== here; }, 0.4, 0.1);
    if (id === 'terminal') { if (sceneWas === 'pond' && !behind) behind = loop('amb.wind'); }
    else if (behind) { if (id !== 'pond') behind.stop(0.6); behind = null; }
    sceneWas = id;
  }
  /* a film's sound is as long as the film: a click that skips it, or a new film over it, ends both */
  function onTransition(e) {
    if (!e || e.kind !== 'film') return;
    filming = e.phase === 'start';
    fadeOut(n => n.indexOf('film.') === 0, filming ? 0.1 : 0.25, 0.12);
    duckTo(filming ? 'film' : duckOf(V6.active ? V6.active() : null));
  }
  if (typeof V6.on === 'function') { V6.on('route', onRoute); V6.on('transition', onTransition); }
  /* the place of a journey a sound belongs to: what still sounds of it as he leaves goes with it (the
     Tesseract's bell may ring on into the way home) */
  const PLACE = { pin: 'earth', voyager: 'solar', flag: 'moon', umbrella: 'venus' };
  ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'].forEach(p => { PLACE[p] = p; });
  const placeOf = name => (name === 'puck.space' ? 'moon' : PLACE[name.split('.')[0]]);
  /** the voices of every name that passes test, if they have more than left s to go: out over fade s */
  function fadeOut(test, fade, left) {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (const n in voices) if (test(n)) for (const v of voices[n]) if (v.end > t + left) steal(v, t, fade);
  }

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
  /** a voice cut short: out over fade s (15 ms, to make room for the next, when it is not given) */
  function steal(v, t, fade) {
    if (!v || v.stolen) return;
    v.stolen = true;
    fade = fade || 0.015;
    const g = v.out.gain;
    try { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + fade); } catch (e) { /* ended */ }
    for (const s of v.srcs) try { s.stop(t + fade + 0.005); } catch (e) { /* ended */ }
    v.end = t + fade + 0.005;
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
  /* the push into a room and back out of it (main.js): air going past, rising into it and falling away from it, as long as the move */
  def('push.in', 'ui', 1, 1.15, (c, v, t, o, r) => M(
    N(c, v, t, { k: 'pink', f0: 260 * r, f1: 1500 * r, q: 0.9, a: 0.42, h: 0.12, p: 0.34, d: 0.55 }),
    T(c, v, t, { f0: 147 * r, f1: 294 * r, g: 0.7, a: 0.3, h: 0.2, p: 0.12, d: 0.55 })));
  def('push.out', 'ui', 1, 0.95, (c, v, t, o, r) => M(
    N(c, v, t, { k: 'pink', f0: 1500 * r, f1: 240 * r, q: 0.9, a: 0.24, h: 0.1, p: 0.34, d: 0.55 }),
    T(c, v, t, { f0: 294 * r, f1: 147 * r, g: 0.55, a: 0.18, h: 0.15, p: 0.12, d: 0.5 })));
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
  /* space (round seven). What the films and the places need beside the blocks
     above: Sw, a voice drawn with lines of points [s, value], and Rg, a struck
     thing: partials that ring down each in its own time. */
  /** a line through points on a param, from t: by ratio (exp) for pitches; k scales it */
  function line(p, t, a, exp, k) {
    k = k || 1;
    if (!Array.isArray(a)) { p.setValueAtTime(a * k, t); return; }
    p.setValueAtTime(a[0][1] * k, t + a[0][0]);
    for (let i = 1; i < a.length; i++) p[exp ? 'exponentialRampToValueAtTime' : 'linearRampToValueAtTime'](a[i][1] * k, t + a[i][0]);
  }
  /** a swell: noise { k, f: filter type, q } or a tone { w, det (cents), lp: its lowpass }, with
      hz, g (its first and last points are where it starts and ends), pan as lines, r the rate,
      am: { hz, d, pan } a flutter of depth d that may also swing it from side to side */
  function Sw(c, v, t, s) {
    const r = s.r || 1, e = amp(c, 0), t0 = t + s.g[0][0], end = t + s.g[s.g.length - 1][0];
    let n, head, off;
    if (s.k) {
      const f = bq(c, s.f || 'bandpass', 1000, s.q === undefined ? 0.8 : s.q);
      n = c.createBufferSource(); n.buffer = noise(c, s.k); n.loop = true; off = rand() * n.buffer.duration * 0.8;
      line(f.frequency, t, s.hz, true, r); n.connect(f); head = f;
      if (s.f === 'lowpass') { head = bq(c, 'highpass', 80, 0.6); f.connect(head); }   // what no small speaker can play would only eat the headroom
    } else {
      n = osc(c, s.w || 'sine', 440); if (s.det) n.detune.value = s.det;
      line(n.frequency, t, s.hz, true, r); head = n;
      if (s.lp) { const f = bq(c, 'lowpass', 1000, 0.7); line(f.frequency, t, s.lp, true, r); head.connect(f); head = f; }
    }
    line(e.gain, t, s.g);
    head.connect(e); head = e;
    let side = null;
    if ((s.pan || (s.am && s.am.pan)) && c.createStereoPanner) { side = c.createStereoPanner(); if (s.pan) line(side.pan, t, s.pan); }
    if (s.am) {
      const o = osc(c, 'sine', 1), g = amp(c, 1 - s.am.d / 2), a = amp(c, s.am.d / 2);
      line(o.frequency, t, s.am.hz, true); o.connect(a); a.connect(g.gain); head.connect(g); head = g;
      if (side && s.am.pan) { const b = amp(c, s.am.pan); o.connect(b); b.connect(side.pan); }
      v.src(o, t0, end + 0.005);
    }
    if (side) { head.connect(side); head = side; }
    head.connect(v.out);
    v.src(n, t0, end + 0.005, off);
    return end;
  }
  /** a struck thing: f its pitch, parts [[ratio, gain, s to fall 60 dB], ...], a the attack, p times every gain, f1 a pitch it bends to in g s */
  function Rg(c, v, t, s) {
    let end = t;
    for (const [k, p, d] of s.parts) end = M(end, T(c, v, t, { w: s.w, f0: s.f * k, f1: s.f1 ? s.f1 * k : 0, g: s.g, a: s.a === undefined ? 0.003 : s.a, p: p * (s.p || 1), d: d * (s.d || 1), dt: s.dt }));
    return end;
  }
  const GLASS = [[1, 1, 1], [2.76, 0.28, 0.5], [5.4, 0.08, 0.22]];              // a glass bar's partials
  const GONG = [[1, 1, 1], [1.47, 0.6, 0.8], [2.09, 0.5, 0.62], [2.56, 0.3, 0.5], [3.39, 0.2, 0.34], [4.08, 0.12, 0.25]];
  const any = a => a[Math.floor(rand() * a.length)];

  /* him in his suit: heard all the time, so short, soft and never twice the same (three of each) */
  def('suit.step', 'him', 2, 0.13, (c, v, t, o, r) => {
    const [k, f, d] = any([[1, 1500, 0.012], [0.92, 1250, 0.022], [1.08, 1800, 0.006]]);
    return M(
      N(c, v, t, { k: 'pink', f: 'lowpass', f0: 560 * r * k, q: 0.7, a: 0.006, p: 0.6, d: 0.08 }),
      T(c, v, t, { f0: 165 * r * k, f1: 115 * r * k, g: 0.05, a: 0.005, p: 0.22, d: 0.07 }),
      N(c, v, t, { k: 'pink', f0: f * r, q: 1.1, lin: true, a: 0.018, h: 0.01, p: 0.16, d: 0.06, dt: d }));   // the cloth of the leg
  });
  def('suit.jump', 'him', 2, 0.36, (c, v, t, o, r) => {
    const k = any([1, 0.94, 1.07]);
    return M(
      N(c, v, t, { k: 'pink', f0: 480 * r * k, f1: 1250 * r * k, q: 1, lin: true, a: 0.07, h: 0.02, p: 0.42, d: 0.24 }),
      T(c, v, t, { f0: 120 * r * k, f1: 205 * r * k, g: 0.12, a: 0.012, p: 0.26, d: 0.15 }),
      N(c, v, t, { k: 'pink', f: 'lowpass', f0: 420 * r, q: 0.7, a: 0.004, p: 0.4, d: 0.07 }));
  });
  def('suit.land', 'him', 2, 0.24, (c, v, t, o, r) => {
    const [k, n, f] = any([[1, 2, 2100], [0.93, 3, 1800], [1.07, 1, 2400]]);
    return M(
      T(c, v, t, { f0: 128 * r * k, f1: 78 * r * k, g: 0.09, a: 0.005, p: 0.5, d: 0.16 }),
      N(c, v, t, { k: 'pink', f: 'lowpass', f0: 620 * r * k, q: 0.7, a: 0.004, p: 0.6, d: 0.12 }),
      Gr(c, v, t, { n, span: 0.07, f0: f * r, q: 3, p: 0.12, gd: 0.014, dt: 0.035 }));                        // what hangs on the pack
  });

  /* his ship, the Sun */
  def('ship.lift', 'him', 1, 1.26, (c, v, t, o, r) => M(
    T(c, v, t, { f0: 105 * r, f1: 58 * r, g: 0.18, a: 0.006, p: 0.4, d: 0.3 }),
    Sw(c, v, t, { r, k: 'brown', f: 'lowpass', q: 0.7, hz: [[0, 260], [0.3, 420], [1.25, 1500]], g: [[0, 0], [0.04, 0.5], [0.3, 0.55], [0.85, 0.9], [1.05, 0.8], [1.25, 0]], am: { hz: 27, d: 0.35 } }),
    Sw(c, v, t, { r, k: 'pink', q: 0.7, hz: [[0, 700], [1.25, 2100]], g: [[0, 0], [0.3, 0.1], [0.95, 0.3], [1.25, 0]] }),
    Sw(c, v, t, { r, w: 'sawtooth', hz: [[0, 58], [0.3, 62], [1.25, 104]], lp: [[0, 260], [1.25, 620]], g: [[0, 0], [0.2, 0.14], [0.95, 0.2], [1.25, 0]] })));
  def('sun.flare', 'him', 1, 2.42, (c, v, t, o, r) => M(
    Sw(c, v, t, { r, k: 'pink', f: 'lowpass', q: 0.8, hz: [[0, 220], [0.5, 1500], [1.2, 700], [2.4, 240]], g: [[0, 0], [0.12, 0.3], [0.42, 0.75], [1.1, 0.42], [1.8, 0.14], [2.4, 0]], am: { hz: [[0, 9], [2.4, 4]], d: 0.3 } }),
    Sw(c, v, t, { r, hz: [[0, 98], [0.5, 165], [2.4, 110]], g: [[0, 0], [0.4, 0.26], [1.1, 0.14], [2.3, 0]] }),
    Sw(c, v, t, { r, w: 'triangle', hz: [[0, 294], [0.6, 440], [2.4, 330]], g: [[0.1, 0], [0.6, 0.06], [1.4, 0.03], [2.3, 0]] }),
    Gr(c, v, t, { n: 16, span: 1.3, f0: 2600 * r, q: 1, p: 0.09, gd: 0.02, dt: 0.3 })));

  /* the films: as long as they are, and in step with what they show */
  def('film.launch', 'him', 1, 2.22, (c, v, t, o, r) => M(             // lit behind the trees, past us at .8 s, then the Earth comes up
    T(c, v, t, { f0: 98 * r, f1: 52 * r, g: 0.25, a: 0.012, p: 0.5, d: 0.5, dt: 0.04 }),
    Sw(c, v, t, { r, k: 'brown', f: 'lowpass', q: 0.7, hz: [[0, 200], [0.35, 380], [0.8, 1700], [1.2, 620], [2.2, 240]], g: [[0, 0], [0.1, 0.5], [0.4, 0.5], [0.8, 1], [1.15, 0.45], [1.7, 0.1], [2.2, 0]], am: { hz: [[0, 24], [2.2, 18]], d: 0.35 } }),
    Sw(c, v, t, { r, k: 'pink', q: 0.9, hz: [[0, 420], [0.8, 2300], [1.4, 800]], g: [[0, 0], [0.4, 0.08], [0.8, 0.42], [1.1, 0.14], [1.6, 0]], pan: [[0, 0.25], [0.8, 0], [1.6, -0.25]] }),
    Sw(c, v, t, { r, w: 'sawtooth', hz: [[0, 58], [0.8, 92], [1.6, 66]], lp: [[0, 240], [0.8, 700], [1.6, 200]], g: [[0, 0], [0.2, 0.12], [0.8, 0.22], [1.6, 0]] }),
    Sw(c, v, t, { r, hz: 196, g: [[0.95, 0], [1.6, 0.13], [1.9, 0.1], [2.2, 0]] }),
    Sw(c, v, t, { r, hz: 293.7, g: [[1.1, 0], [1.7, 0.1], [1.9, 0.08], [2.2, 0]] }),
    Sw(c, v, t, { r, hz: 587.3, g: [[1.25, 0], [1.8, 0.035], [2.2, 0]] })));
  def('film.reentry', 'him', 1, 2.02, (c, v, t, o, r) => M(            // fire at .9 s, the clouds, down behind the pines at 1.85 s
    Sw(c, v, t, { r, k: 'pink', q: 0.7, hz: [[0, 340], [0.86, 1700], [1.35, 620], [2, 280]], g: [[0, 0], [0.2, 0.12], [0.86, 0.6], [1.3, 0.2], [1.8, 0.07], [2, 0]] }),
    Sw(c, v, t, { r, k: 'brown', f: 'lowpass', q: 0.7, hz: [[0, 240], [0.86, 1100], [1.4, 420], [2, 260]], g: [[0, 0], [0.35, 0.3], [0.86, 1], [1.25, 0.35], [1.5, 0.34], [1.82, 0.3], [2, 0]], am: { hz: [[0, 14], [0.9, 23], [2, 19]], d: 0.45 } }),
    Sw(c, v, t, { r, hz: [[0.1, 660], [1.45, 165]], g: [[0.1, 0], [0.4, 0.07], [1, 0.08], [1.45, 0]] }),
    N(c, v, t, { k: 'pink', f: 'lowpass', f0: 520 * r, q: 0.7, a: 0.012, p: 0.4, d: 0.15, dt: 1.8 }),
    T(c, v, t, { f0: 96 * r, f1: 70 * r, g: 0.1, a: 0.01, p: 0.3, d: 0.16, dt: 1.8 })));
  def('film.moon', 'him', 1, 2.42, (c, v, t, o, r) => M(               // a push, a glide round the Earth, the lander down at 2 s
    Sw(c, v, t, { r, k: 'brown', f: 'lowpass', q: 0.7, hz: [[0, 260], [0.3, 760], [1, 240]], g: [[0, 0], [0.08, 0.4], [0.32, 0.6], [0.7, 0.12], [1, 0]], am: { hz: 24, d: 0.3 } }),
    Sw(c, v, t, { r, hz: [[0.15, 294], [1.4, 196]], g: [[0.15, 0], [0.7, 0.13], [1.2, 0.09], [1.7, 0]], pan: [[0.15, -0.4], [1.2, 0.4]] }),
    Sw(c, v, t, { r, hz: [[0.25, 441], [1.4, 294]], g: [[0.25, 0], [0.8, 0.07], [1.2, 0.05], [1.7, 0]], pan: [[0.25, 0.4], [1.2, -0.3]] }),
    Sw(c, v, t, { r, k: 'pink', q: 0.8, hz: [[0.1, 500], [0.65, 1300], [1.2, 420]], g: [[0.1, 0], [0.6, 0.16], [1.2, 0]], pan: [[0.1, -0.5], [1.2, 0.5]] }),
    Sw(c, v, t, { r, k: 'brown', f: 'lowpass', q: 0.8, hz: [[1.25, 300], [1.8, 620], [2, 380]], g: [[1.25, 0], [1.45, 0.35], [1.85, 0.6], [1.98, 0.4], [2.03, 0]], am: { hz: 31, d: 0.4 } }),
    T(c, v, t, { f0: 122 * r, f1: 82 * r, g: 0.1, a: 0.006, p: 0.4, d: 0.24, dt: 2 }),
    N(c, v, t, { k: 'pink', f: 'lowpass', f0: 600 * r, q: 0.7, a: 0.005, p: 0.35, d: 0.14, dt: 2.02 }),
    T(c, v, t, { f0: 150 * r, f1: 104 * r, g: 0.08, a: 0.006, p: 0.2, d: 0.2, dt: 2.13 })));
  def('film.pull', 'him', 1, 1.92, (c, v, t, o, r) => {                // we fall back, and the worlds come out one after the other
    let end = M(
      Sw(c, v, t, { r, k: 'pink', q: 0.8, hz: [[0, 1200], [0.3, 1800], [1.1, 480], [1.9, 230]], g: [[0, 0], [0.1, 0.18], [0.4, 0.5], [1, 0.2], [1.6, 0.05], [1.9, 0]] }),
      Sw(c, v, t, { r, hz: [[0, 392], [0.25, 420], [1.2, 98]], g: [[0, 0], [0.12, 0.16], [0.7, 0.2], [1.2, 0]] }),
      Sw(c, v, t, { r, hz: [[0.6, 98], [1.9, 98]], g: [[0.6, 0], [1.1, 0.16], [1.9, 0]] }));
    [392, 440, 587.3, 659.3, 784, 880, 1174.7, 1318.5].forEach((f, i) => { end = M(end, T(c, v, t, { f0: f * r, a: 0.004, p: 0.12 - i * 0.008, d: 0.3, dt: 0.95 + 0.093 * i })); });
    return end;
  });
  def('film.dive', 'him', 1, 1.72, (c, v, t, o, r) => M(               // down the orbit's rail, round the globe from 1 s, and still
    T(c, v, t, { f0: 880 * r, a: 0.004, p: 0.08, d: 0.25 }),
    Sw(c, v, t, { r, k: 'pink', q: 0.9, hz: [[0, 260], [0.95, 2100], [1.25, 760], [1.7, 280]], g: [[0, 0], [0.3, 0.1], [0.92, 0.6], [1.2, 0.22], [1.5, 0.07], [1.7, 0]], pan: [[0, -0.5], [0.8, 0.35], [1.7, 0]] }),
    Sw(c, v, t, { r, hz: [[0, 110], [0.95, 392], [1.3, 196], [1.7, 196]], g: [[0, 0], [0.5, 0.12], [0.95, 0.24], [1.3, 0.13], [1.7, 0]] }),
    Sw(c, v, t, { r, w: 'sawtooth', hz: [[0, 55], [0.95, 147], [1.3, 98]], lp: [[0, 260], [0.95, 1100], [1.3, 240]], g: [[0, 0], [0.8, 0.16], [0.98, 0.16], [1.35, 0]] }),
    Sw(c, v, t, { r, hz: 293.7, g: [[1, 0], [1.3, 0.08], [1.7, 0]] })));
  def('film.approach', 'him', 1, 2.42, (c, v, t, o, r) => M(           // the crossing to 1 s, the air of the place at 1.35 s, slower and slower
    Sw(c, v, t, { r, k: 'pink', q: 0.9, hz: [[0, 300], [0.6, 1500], [1, 700]], g: [[0, 0], [0.15, 0.08], [0.65, 0.32], [1.05, 0]], pan: [[0, -0.4], [1, 0.4]] }),
    Sw(c, v, t, { r, w: 'sawtooth', hz: [[0, 73.4], [0.7, 110], [1.4, 98], [2.4, 65]], lp: [[0, 260], [0.7, 760], [1.4, 520], [2.4, 180]], g: [[0, 0], [0.4, 0.14], [1.4, 0.2], [2, 0.08], [2.4, 0]] }),
    Sw(c, v, t, { r, k: 'brown', f: 'lowpass', q: 0.7, hz: [[0.9, 260], [1.38, 1500], [1.8, 520], [2.4, 240]], g: [[0.9, 0], [1.36, 1], [1.7, 0.42], [2.1, 0.22], [2.4, 0]], am: { hz: [[0.9, 24], [2.4, 15]], d: 0.35 } }),
    Sw(c, v, t, { r, k: 'pink', q: 0.8, hz: [[0.95, 700], [1.36, 1900], [2.3, 360]], g: [[0.95, 0], [1.36, 0.32], [1.75, 0.12], [2.3, 0]] }),
    Sw(c, v, t, { r, hz: [[0, 220], [0.8, 330], [1.5, 220]], g: [[0, 0], [0.5, 0.09], [1.1, 0.05], [1.5, 0]] })));
  def('film.ascent', 'him', 1, 2.02, (c, v, t, o, r) => M(             // on from ship.lift: up, the air thins out by 1 s, a spark at 1.5 s
    Sw(c, v, t, { r, k: 'brown', f: 'lowpass', q: 0.7, hz: [[0, 1300], [0.4, 1700], [1, 520], [2, 200]], g: [[0, 0], [0.06, 0.75], [0.45, 0.9], [1, 0.26], [1.5, 0.07], [2, 0]], am: { hz: [[0, 27], [2, 18]], d: 0.35 } }),
    Sw(c, v, t, { r, k: 'pink', q: 0.8, hz: [[0, 1500], [0.4, 2300], [1.1, 600]], g: [[0, 0], [0.08, 0.2], [0.4, 0.36], [1.1, 0]] }),
    Sw(c, v, t, { r, w: 'sawtooth', hz: [[0, 104], [0.6, 147], [1.2, 156]], lp: [[0, 620], [0.6, 700], [1.2, 200]], g: [[0, 0], [0.08, 0.18], [0.6, 0.16], [1.2, 0]] }),
    Sw(c, v, t, { r, hz: [[0.5, 196], [1.3, 294]], g: [[0.5, 0], [1.2, 0.12], [1.6, 0.08], [2, 0]] }),
    T(c, v, t, { f0: 1174.7 * r, a: 0.006, p: 0.07, d: 0.46, dt: 1.5 }),
    T(c, v, t, { f0: 1760 * r, a: 0.006, p: 0.035, d: 0.4, dt: 1.54 })));
  def('film.hyper', 'him', 1, 2.82, (c, v, t, o, r) => {               // gathers, jumps at .54 s, the rush, out of it at 2.22 s
    let end = M(
      Sw(c, v, t, { r, w: 'sawtooth', hz: [[0, 73.4], [0.54, 196]], lp: [[0, 220], [0.54, 1900]], g: [[0, 0], [0.3, 0.08], [0.5, 0.24], [0.54, 0]] }),
      Sw(c, v, t, { r, k: 'pink', q: 1.3, hz: [[0, 320], [0.54, 3000]], g: [[0, 0], [0.3, 0.09], [0.5, 0.4], [0.54, 0]] }),
      T(c, v, t, { f0: 196 * r, f1: 55 * r, g: 0.5, a: 0.008, p: 0.34, d: 0.9, dt: 0.54 }),
      N(c, v, t, { k: 'pink', f: 'lowpass', f0: 4200 * r, f1: 320 * r, q: 0.7, a: 0.008, p: 0.34, d: 0.7, dt: 0.54 }),
      Sw(c, v, t, { r, k: 'pink', q: 0.7, hz: [[0.54, 620], [0.9, 1500], [2.05, 1250], [2.22, 380]], g: [[0.54, 0], [0.66, 0.42], [1, 0.38], [2.1, 0.42], [2.22, 0]], am: { hz: 12.5, d: 0.35 }, pan: [[0.54, -0.35], [1.3, 0.35], [2.22, 0]] }),
      Sw(c, v, t, { r, w: 'sawtooth', det: 7, hz: [[0.54, 98], [2.05, 110], [2.22, 55]], lp: [[0.54, 900], [1, 520], [2.22, 460]], g: [[0.54, 0], [0.64, 0.16], [2.1, 0.15], [2.22, 0]] }),
      Sw(c, v, t, { r, w: 'sawtooth', det: -7, hz: [[0.54, 147], [2.05, 165], [2.22, 82]], lp: [[0.54, 900], [1, 520], [2.22, 460]], g: [[0.54, 0], [0.64, 0.1], [2.1, 0.1], [2.22, 0]] }),
      T(c, v, t, { f0: 150 * r, f1: 62 * r, g: 0.2, a: 0.006, p: 0.24, d: 0.34, dt: 2.21 }),
      Sw(c, v, t, { r, hz: 392, g: [[2.22, 0], [2.235, 0.15], [2.36, 0.085], [2.55, 0.035], [2.8, 0]] }),
      Sw(c, v, t, { r, hz: 587.3, g: [[2.22, 0], [2.235, 0.1], [2.36, 0.06], [2.55, 0.026], [2.8, 0]] }),
      T(c, v, t, { f0: 1174.7 * r, a: 0.01, p: 0.033, d: 0.4, dt: 2.22 }));
    for (let i = 0; i < 5; i++) {                                      // stars go by
      const at = 0.78 + i * 0.28 + rand() * 0.05, k = i & 1 ? 1 : -1;
      end = M(end, Sw(c, v, t, { r, k: 'white', q: 1.6, hz: [[at, 3200], [at + 0.26, 900]], g: [[at, 0], [at + 0.07, 0.09], [at + 0.26, 0]], pan: [[at, -0.7 * k], [at + 0.26, 0.7 * k]] }));
    }
    return end;
  });
  def('film.spiral', 'him', 1, 2.22, (c, v, t, o, r) => M(             // round and round, lower and nearer
    Sw(c, v, t, { r, k: 'pink', q: 1, hz: [[0, 1100], [2.2, 300]], g: [[0, 0], [0.3, 0.3], [1.7, 0.6], [2, 0.36], [2.2, 0]], am: { hz: [[0, 1.6], [2.2, 7]], d: 0.7, pan: 0.6 } }),
    Sw(c, v, t, { r, w: 'triangle', hz: [[0, 440], [2.2, 82]], g: [[0, 0], [0.3, 0.12], [1.5, 0.2], [2.2, 0]], am: { hz: [[0, 1.6], [2.2, 7]], d: 0.5, pan: -0.5 } }),
    Sw(c, v, t, { r, w: 'triangle', hz: [[0, 293.7], [2.2, 55]], g: [[0, 0], [0.4, 0.09], [1.6, 0.2], [2.2, 0]] }),
    Sw(c, v, t, { r, k: 'brown', f: 'lowpass', q: 0.8, hz: [[0.5, 200], [2, 480]], g: [[0.5, 0], [1.85, 0.6], [2.2, 0]] })));
  def('film.fall', 'him', 1, 3.22, (c, v, t, o, r) => {                // faster and faster to 1.7 s, nothing, then thread after thread of light from 2 s
    let end = M(
      Sw(c, v, t, { r, k: 'pink', q: 0.8, hz: [[0, 280], [1, 800], [1.66, 2900], [1.7, 1800]], g: [[0, 0], [0.25, 0.16], [1, 0.32], [1.62, 0.62], [1.7, 0]] }),
      Sw(c, v, t, { r, w: 'sawtooth', det: 6, hz: [[0, 55], [1.7, 220]], lp: [[0, 200], [1, 420], [1.7, 1800]], g: [[0, 0], [0.4, 0.12], [1.6, 0.2], [1.7, 0]] }),
      Sw(c, v, t, { r, w: 'sawtooth', det: -6, hz: [[0, 82.4], [1.7, 330]], lp: [[0, 200], [1, 420], [1.7, 1800]], g: [[0, 0], [0.4, 0.08], [1.6, 0.14], [1.7, 0]] }));
    [0.12, 0.46, 0.74, 0.96, 1.13, 1.265, 1.37, 1.455, 1.525, 1.585].forEach((at, i) => {     // the rings go by
      const k = i & 1 ? 1 : -1;
      end = M(end, Sw(c, v, t, { r, k: 'brown', f: 'lowpass', q: 1, hz: [[at, 500 + i * 60], [at + 0.2, 200]], g: [[at, 0], [at + 0.03, 0.55], [at + 0.1, 0.22], [at + 0.2, 0]], pan: [[at, 0.6 * k], [at + 0.2, -0.6 * k]] }));
    });
    /* the viola's fifths, high up: D A G C, over and over */
    [1174.7, 1760, 1568, 2093, 1174.7, 2349.3, 1760, 1568, 2637].forEach((f, i) => {
      const at = 2 + i * 0.115, k = ((i * 5) % 9) / 4 - 1;
      end = M(end, Sw(c, v, t, { r, hz: [[at, f * 0.985], [at + 0.06, f]], g: [[at, 0], [at + 0.035, 0.115 - i * 0.005], [at + 0.2, 0.045], [3.2, 0]], pan: [[at, k * 0.7], [3.2, k * 0.2]] }));
    });
    return M(end, Sw(c, v, t, { r, hz: 392, g: [[2.1, 0], [2.8, 0.05], [3.2, 0]] }), Sw(c, v, t, { r, hz: 587.3, g: [[2.2, 0], [2.9, 0.04], [3.2, 0]] }));
  });
  def('film.light', 'him', 1, 2.42, (c, v, t, o, r) => {               // a warm chord opens over .8 s, then it is as soft as snow
    let end = M(
      Sw(c, v, t, { r, k: 'pink', q: 0.6, hz: [[0, 700], [0.8, 1900], [2.4, 1100]], g: [[0, 0], [0.7, 0.07], [1.4, 0.05], [2.1, 0.03], [2.4, 0]] }),
      Gr(c, v, t, { n: 22, span: 1.3, f0: 3000 * r, q: 1.4, p: 0.045, gd: 0.03, dt: 0.95 }));
    [[130.8, 0.16], [196, 0.15], [261.6, 0.11], [329.6, 0.12], [392, 0.08], [587.3, 0.07], [784, 0.035]].forEach(([f, p], i) => {
      const a = i * 0.05, L = { r, w: 'triangle', hz: f, lp: [[a, 320], [0.8, 2400], [1.5, 1200], [2.4, 600]], g: [[a, 0], [0.8, p], [1.15, p * 0.72], [1.8, p * 0.2], [2.4, 0]] };
      end = M(end, Sw(c, v, t, Object.assign({ det: 5, pan: 0.3 }, L)), Sw(c, v, t, Object.assign({ det: -5, pan: -0.3 }, L)));
    });
    return end;
  });
  def('film.home', 'him', 1, 1.12, (c, v, t, o, r) => {                // the picture opens like a zip, left to right
    const along = [[0, -0.45], [0.75, 0.45]];
    return M(
      Sw(c, v, t, { r, k: 'white', q: 1.6, hz: [[0, 1700], [0.5, 3300], [0.75, 2600]], g: [[0, 0], [0.05, 0.16], [0.5, 0.26], [0.74, 0]], am: { hz: [[0, 34], [0.45, 96], [0.74, 70]], d: 1 }, pan: along }),
      Sw(c, v, t, { r, k: 'pink', q: 1, hz: [[0, 700], [0.55, 2600], [1.1, 900]], g: [[0, 0], [0.1, 0.16], [0.5, 0.4], [0.8, 0.12], [1.1, 0]], pan: along }),
      T(c, v, t, { w: 'triangle', f0: 392 * r, a: 0.008, p: 0.13, d: 0.5, dt: 0.58 }),
      T(c, v, t, { w: 'triangle', f0: 587.3 * r, a: 0.008, p: 0.12, d: 0.44, dt: 0.66 }));
  });

  /* the stars wake their animals about .5 s after the click (space-creatures.js) */
  const block = (c, v, t, f, p, dt) => M(T(c, v, t, { f0: f * 1.06, f1: f, g: 0.02, a: 0.001, p, d: 0.1, dt }), T(c, v, t, { f0: f * 2.7, a: 0.001, p: p * 0.2, d: 0.04, dt }), N(c, v, t, { f0: f * 2, q: 2, a: 0.0008, p: p * 0.4, d: 0.014, dt }));
  const skin = (c, v, t, f, p, dt) => M(T(c, v, t, { f0: f * 1.5, f1: f, g: 0.06, a: 0.002, p, d: 0.24, dt }), N(c, v, t, { k: 'pink', f: 'lowpass', f0: 900, q: 0.7, a: 0.002, p: p * 0.5, d: 0.06, dt }));
  def('pin.dragon', 'him', 1, 6.3, (c, v, t, o, r) => {                // a swell, a small gong that bends up, then wood and a small drum while it swims
    let end = M(
      Sw(c, v, t, { r, k: 'white', q: 0.7, hz: [[0, 2600], [0.56, 4800], [1.6, 3000]], g: [[0, 0], [0.3, 0.05], [0.55, 0.13], [0.9, 0.06], [2.6, 0]] }),
      Rg(c, v, t, { f: 392 * r, f1: 421 * r, g: 0.3, a: 0.012, p: 0.13, d: 3.6, dt: 0.55, parts: GONG }),
      Rg(c, v, t, { f: 294 * r, f1: 311 * r, g: 0.3, a: 0.012, p: 0.12, d: 1.2, dt: 5.05, parts: GONG }));
    '.....hhL..H.H.L..H.hHL..L.H.'.split('').forEach((k, i) => {
      const at = 0.55 + i * 0.164 + (i & 1 ? 0.015 : 0), w = 0.8 + 0.2 * rand();
      if (k === 'H') end = M(end, block(c, v, t, 830 * r, 0.22 * w, at)); else if (k === 'h') end = M(end, block(c, v, t, 700 * r, 0.17 * w, at)); else if (k === 'L') end = M(end, skin(c, v, t, 132 * r, 0.27 * w, at));
    });
    return end;
  });
  /** one goose, far off: a break upward in the middle of the note, through its nose */
  function honk(c, v, t, f, p, dt, pan) {
    const w = { out: v.out, src: v.src }, m = amp(c, 1), b1 = bq(c, 'bandpass', 780, 2.2), b2 = bq(c, 'bandpass', 1500, 3), a2 = amp(c, 0.5);
    let to = v.out;
    if (c.createStereoPanner) { to = c.createStereoPanner(); to.pan.value = pan; to.connect(v.out); }
    m.connect(b1); m.connect(b2); b1.connect(to); b2.connect(a2); a2.connect(to);
    w.out = m;
    const say = (d, k) => Sw(c, w, t, { w: 'sawtooth', hz: [[d, f * 0.72], [d + 0.07, f * 0.76], [d + 0.1, f * 1.22], [d + 0.2, f * 1.16], [d + 0.27, f * 0.95]], g: [[d, 0], [d + 0.02, 0.5 * p * k], [d + 0.09, 0.45 * p * k], [d + 0.12, p * k], [d + 0.2, 0.75 * p * k], [d + 0.28, 0]] });
    return M(say(dt, 1), say(dt + 0.17, 0.22), say(dt + 0.31, 0.08));   // and the sky gives it back
  }
  def('pin.geese', 'him', 1, 5.4, (c, v, t, o, r) => {                 // a skein goes over, talking
    let end = Sw(c, v, t, { r, k: 'pink', q: 0.8, hz: [[0.2, 500], [2.4, 900], [5, 450]], g: [[0.2, 0], [2.2, 0.04], [5, 0]], am: { hz: 6.2, d: 0.7 }, pan: [[0.2, -0.5], [5, 0.5]] });
    [[0.45, 392, 0.4], [1.02, 440, 0.55], [1.3, 370, 0.45], [2.2, 415, 0.8], [2.52, 494, 0.6], [3.3, 392, 0.5], [4.25, 440, 0.28]].forEach(([at, f, p], i) => {
      end = M(end, honk(c, v, t, f * r * (0.98 + 0.04 * rand()), p, at + rand() * 0.04, -0.55 + i * 0.18));
    });
    return end;
  });
  const drop = (c, v, t, f, p, dt) => T(c, v, t, { f0: f, f1: f * 2.1, g: 0.06, a: 0.004, p, d: 0.08, dt });
  def('pin.gator', 'him', 1, 5.3, (c, v, t, o, r) => {                 // two eyes come up, then all of it; a growl; the jaws at 3.07 s; down again
    let end = M(
      Sw(c, v, t, { r, k: 'pink', f: 'lowpass', q: 0.7, hz: [[1.75, 500], [1.98, 2200], [2.6, 500]], g: [[1.75, 0], [1.95, 0.6], [2.15, 0.22], [2.7, 0]] }),
      Gr(c, v, t, { n: 9, span: 0.5, f0: 2300 * r, q: 1.4, p: 0.16, gd: 0.02, dt: 2.0 }),
      Sw(c, v, t, { r, w: 'sawtooth', hz: [[1.95, 62], [2.4, 74], [3.02, 58]], lp: [[1.95, 420], [2.4, 760], [3.02, 380]], g: [[1.95, 0], [2.25, 0.32], [2.8, 0.38], [3.04, 0]], am: { hz: [[1.95, 21], [3.02, 28]], d: 0.75 } }),
      block(c, v, t, 330 * r, 0.42, 3.06), N(c, v, t, { f0: 1250 * r, q: 1.2, a: 0.0015, p: 0.45, d: 0.06, dt: 3.06 }),
      Sw(c, v, t, { r, k: 'pink', f: 'lowpass', q: 0.7, hz: [[4.35, 900], [5.2, 260]], g: [[4.35, 0], [4.55, 0.24], [5.2, 0]] }));
    for (const [f, p, at] of [[240, 0.12, 0.5], [320, 0.12, 0.66], [270, 0.1, 0.92], [380, 0.09, 1.1], [420, 0.1, 3.3], [300, 0.1, 4.6], [250, 0.12, 4.78], [340, 0.08, 4.95]]) end = M(end, drop(c, v, t, f * r * (0.95 + 0.1 * rand()), p, at));
    return end;
  });

  /* the Voyagers */
  def('voyager.ping', 'him', 1, 3.2, (c, v, t, o, r) => {              // sent, .5 s long; the answer comes 1.2 s after its end
    const tone = (at, d, f, p, pan) => Sw(c, v, t, { r, hz: f, g: [[at, 0], [at + 0.012, p], [at + d - 0.06, p * 0.8], [at + d, 0]], pan });
    return M(
      tone(0, 0.5, 1318.5, 0.3, -0.3), tone(0.2, 0.5, 1318.5, 0.05, 0.1), tone(0.42, 0.5, 1318.5, 0.018, 0.3),
      tone(1.7, 0.42, 1312, 0.085, 0.5), tone(1.9, 0.42, 1312, 0.02, 0.3),
      Sw(c, v, t, { k: 'pink', q: 2.5, hz: 1500, g: [[1.45, 0], [1.68, 0.06], [2.2, 0.05], [2.7, 0]], pan: 0.5 }));   // through the hiss of a day's distance
  });
  def('voyager.record', 'him', 1, 6.95, (c, v, t, o, r) => {           // the cover comes off, the needle finds the groove at 2.4 s, an open fifth
    const body = violaBody(c, v.out);
    body.out.gain.value = 0.42;
    for (const [m, p] of [[55, 0], [62, 0.16]]) violaNote(c, body.input, m, t + 2.85 + p, 3.35 - p, null, true).srcs.forEach(s => v.srcs.push(s));
    return M(
      Sw(c, v, t, { r, k: 'pink', q: 1.6, hz: [[0, 900], [1.4, 1500], [2.3, 1000]], g: [[0, 0], [0.25, 0.05], [1.5, 0.11], [2.3, 0]], pan: [[0, -0.1], [2.3, 0.25]] }),
      Rg(c, v, t, { f: 1046.5 * r, p: 0.05, dt: 1.1, parts: GLASS }),
      T(c, v, t, { f0: 130 * r, f1: 84 * r, g: 0.06, a: 0.004, p: 0.22, d: 0.12, dt: 2.38 }),
      Gr(c, v, t, { n: 58, span: 4.3, f0: 2300 * r, q: 0.8, p: 0.17, gd: 0.004, dt: 2.4 }),
      Sw(c, v, t, { r, k: 'pink', q: 0.6, hz: 2100, g: [[2.36, 0], [2.5, 0.05], [6.2, 0.045], [6.9, 0]], am: { hz: 0.56, d: 0.4 } }));
  });

  /* the Moon: no air, so what one hears came up through his boots and gloves */
  def('flag.plant', 'him', 1, 2.7, (c, v, t, o, r) => {                // two pushes, .8 s apart; let go, the rod shakes the cloth and stops
    const push = (dt, k) => M(
      T(c, v, t, { f0: 150 * r * k, f1: 92 * r * k, g: 0.07, a: 0.006, p: 0.16, d: 0.2, dt }),
      N(c, v, t, { k: 'pink', f: 'lowpass', f0: 760 * r * k, q: 0.8, a: 0.006, p: 0.2, d: 0.13, dt }),
      Gr(c, v, t, { n: 5, span: 0.07, f0: 1500 * r, q: 1.2, p: 0.09, gd: 0.014, dt }));
    return M(push(0.06, 1), push(0.86, 0.86),
      Sw(c, v, t, { r, k: 'pink', q: 1.1, hz: [[0.95, 900], [2.6, 520]], g: [[0.95, 0], [1.02, 0.72], [1.5, 0.52], [2.1, 0.24], [2.6, 0]], am: { hz: [[0.95, 13], [2.6, 6]], d: 0.8 } }),
      T(c, v, t, { f0: 420 * r, f1: 400 * r, g: 0.4, a: 0.004, p: 0.05, d: 0.7, dt: 0.95 }));
  });
  def('puck.space', 'him', 2, 1.3, (c, v, t, o, r) => M(               // a slap felt in the stick, and it goes, and goes
    N(c, v, t, { f0: 1300 * r, q: 1.6, a: 0.002, p: 0.5, d: 0.05 }),
    T(c, v, t, { f0: 215 * r, f1: 140 * r, g: 0.05, a: 0.003, p: 0.3, d: 0.14 }),
    T(c, v, t, { f0: 720 * r, a: 0.002, p: 0.12, d: 0.09 }),
    Sw(c, v, t, { r, hz: [[0.05, 392], [1.25, 1174.7]], g: [[0.05, 0], [0.18, 0.085], [0.7, 0.05], [1.25, 0]], pan: [[0.05, 0], [1.25, 0.6]] })));

  /* Mercury */
  def('mercury.sizzle', 'him', 1, 1.5, (c, v, t, o, r) => M(
    Sw(c, v, t, { r, k: 'white', q: 0.8, hz: [[0, 2000], [0.3, 3200], [1.45, 2300]], g: [[0, 0], [0.12, 0.13], [0.4, 0.17], [0.9, 0.09], [1.45, 0]], am: { hz: 19, d: 0.4 } }),
    Gr(c, v, t, { n: 34, span: 1.15, f0: 2700 * r, q: 1.2, p: 0.34, gd: 0.012, dt: 0.03 }),
    Sw(c, v, t, { r, k: 'brown', f: 'lowpass', q: 0.7, hz: 320, g: [[0, 0], [0.25, 0.12], [1.2, 0]] })));
  def('mercury.frost', 'him', 1, 1.6, (c, v, t, o, r) => {             // it creeps over the glass, crystal by crystal
    let end = M(
      Sw(c, v, t, { r, k: 'pink', q: 1, hz: [[0, 1500], [1.3, 600]], g: [[0, 0], [0.2, 0.1], [0.8, 0.07], [1.4, 0]] }),
      Gr(c, v, t, { n: 16, span: 1.1, f0: 3400 * r, q: 2, p: 0.22, gd: 0.008, dt: 0.05 }));
    for (let i = 0; i < 11; i++) { const u = i / 10; end = M(end, T(c, v, t, { f0: any([1760, 2093, 2349, 2637, 3136, 3520]) * r * (1 + 0.012 * rand()), a: 0.002, p: 0.11 * (1 - 0.5 * u), d: 0.1 + 0.16 * rand(), dt: 0.04 + 1.05 * Math.pow(u, 0.75) + rand() * 0.04 })); }
    return end;
  });

  /* Venus: a sound in air as thick as that is close, low and slow */
  def('venus.hiss', 'him', 1, 4.5, (c, v, t, o, r) => M(               // a shower, 4.6 s of it, that never lands
    Sw(c, v, t, { r, k: 'pink', q: 0.7, hz: [[0, 1900], [0.8, 2700], [4.4, 2100]], g: [[0, 0], [0.7, 0.24], [2.2, 0.21], [3.4, 0.18], [4.4, 0]], am: { hz: 2.3, d: 0.25 } }),
    Gr(c, v, t, { n: 64, span: 3.9, f0: 1500 * r, q: 1.6, p: 0.2, gd: 0.014, dt: 0.15 }),
    Sw(c, v, t, { r, k: 'brown', f: 'lowpass', q: 0.7, hz: 420, g: [[0, 0], [0.7, 0.14], [3.4, 0.12], [4.4, 0]] })));
  def('venus.thunder', 'him', 2, 2.9, (c, v, t, o, r) => M(            // under all those clouds: no crack, a weight that rolls
    T(c, v, t, { f0: 120 * r, f1: 62 * r, g: 0.4, a: 0.015, p: 0.6, d: 0.8 }),
    Sw(c, v, t, { r, k: 'brown', f: 'lowpass', q: 0.8, hz: [[0, 620], [0.3, 380], [1.2, 260], [2.8, 170]], g: [[0, 0], [0.03, 0.9], [0.22, 0.5], [0.42, 0.85], [0.8, 0.36], [1.12, 0.6], [1.7, 0.22], [2.1, 0.26], [2.8, 0]] }),
    Sw(c, v, t, { r, k: 'pink', q: 1, hz: [[0, 420], [1.5, 230]], g: [[0, 0], [0.05, 0.3], [0.4, 0.16], [0.5, 0.24], [1.5, 0]] })));
  def('venus.erupt', 'him', 1, 5.6, (c, v, t, o, r) => {               // it grumbles, goes at .9 s, and what it threw comes down from 3.3 s
    let end = M(
      Sw(c, v, t, { r, k: 'brown', f: 'lowpass', q: 0.8, hz: [[0, 220], [0.88, 420], [1, 1300], [2.2, 620], [5.5, 220]], g: [[0, 0], [0.12, 0.3], [0.85, 0.55], [1.05, 0.8], [1.6, 0.66], [3.2, 0.4], [5.5, 0]], am: { hz: [[0, 11], [5.5, 7]], d: 0.45 } }),
      T(c, v, t, { f0: 140 * r, f1: 62 * r, g: 0.5, a: 0.02, p: 0.22, d: 1.1, dt: 0.9 }),
      N(c, v, t, { k: 'pink', f: 'lowpass', f0: 2600 * r, f1: 380 * r, q: 0.7, a: 0.04, p: 0.26, d: 1.8, dt: 0.9 }),
      Gr(c, v, t, { n: 26, span: 3, f0: 1500 * r, q: 1, p: 0.24, gd: 0.02, dt: 1.1 }));
    for (const [at, k] of [[3.3, 1], [3.8, 0.8], [4.4, 1.1], [4.8, 0.7], [5.1, 0.9]]) end = M(end, T(c, v, t, { f0: 130 * r * k, f1: 84 * r * k, g: 0.08, a: 0.006, p: 0.3 * k, d: 0.2, dt: at }));
    return end;
  });
  def('umbrella', 'him', 1, 0.62, (c, v, t, o, r) => M(                // the catch, the cloth filling, tight at .34 s
    latch(c, v, t + 0.01, r * 0.8, 0.4),
    Sw(c, v, t, { r, k: 'pink', f: 'lowpass', q: 0.9, hz: [[0.06, 380], [0.32, 1500], [0.42, 700]], g: [[0.06, 0], [0.28, 0.42], [0.35, 0.5], [0.44, 0]] }),
    N(c, v, t, { k: 'pink', f0: 640 * r, q: 1, a: 0.003, p: 0.7, d: 0.12, dt: 0.33 }),
    T(c, v, t, { f0: 185 * r, f1: 120 * r, g: 0.06, a: 0.004, p: 0.42, d: 0.16, dt: 0.33 }),
    Gr(c, v, t, { n: 4, span: 0.1, f0: 2600 * r, q: 3, p: 0.16, gd: 0.012, dt: 0.38 })));

  /* Mars. The rover plays every 1.5 s while it rolls, the helicopter every 2.2 s
     while it flies: each comes in as the one before goes, and the helicopter's
     beat is kept on the audio clock, so together they are one machine. */
  def('mars.rover', 'him', 2, 2.05, (c, v, t, o, r) => {
    const g = k => [[0, 0], [0.5, k], [1.5, k], [2, 0]];
    let end = M(
      Sw(c, v, t, { r, w: 'triangle', hz: 147, g: g(0.2), am: { hz: 7.3, d: 0.3 } }),
      Sw(c, v, t, { r, w: 'sawtooth', hz: 294.5, lp: 900, g: g(0.06), am: { hz: 14.6, d: 0.5 } }),
      Sw(c, v, t, { r, k: 'pink', q: 0.8, hz: 900, g: g(0.22), am: { hz: 5.1, d: 0.5 } }));
    return M(end, Gr(c, v, t, { n: 20, span: 1.75, f0: 1900 * r, q: 1.2, p: 0.14, gd: 0.016, dt: 0.1 }));      // sand under six wheels
  });
  def('mars.heli', 'him', 2, 3.56, (c, v, t, o, r) => {
    const up = c === ctx && (voices['mars.heli'] || []).some(x => !x.stolen && x.end > t + 0.5) ? 1 : 0.55;   // it only spins up from a standstill
    const g = k => [[0, 0], [0.12, k * 0.3], [1.3, k], [2.2, k], [3.5, 0]], f = 19 * r, late = Math.ceil(t * f) / f - t;
    const beat = amp(c, 0.5), o1 = osc(c, 'sine', f), d1 = amp(c, 0.5), w = { out: beat, src: v.src };
    if (up < 1) { o1.frequency.setValueAtTime(f * up, t); o1.frequency.linearRampToValueAtTime(f, t + 0.8); }
    o1.connect(d1); d1.connect(beat.gain); beat.connect(v.out);
    v.src(o1, t + (up < 1 ? 0 : late), t + 3.5);
    return M(
      Sw(c, w, t, { r, k: 'pink', q: 0.9, hz: [[0, 620 * up], [0.8, 820]], g: g(0.7) }),
      Sw(c, w, t, { r, w: 'triangle', hz: [[0, 152 * up], [0.8, 152]], g: g(0.26) }),
      Sw(c, v, t, { r, w: 'triangle', hz: [[0, 456 * up], [0.8, 456]], g: g(0.05) }));
  });
  def('mars.devil', 'him', 1, 3.62, (c, v, t, o, r) => {               // round him three times, up and down again in 3.5 s
    const spin = [[0, 1.6], [1.7, 3.4], [3.5, 1.4]];
    return M(
      Sw(c, v, t, { r, k: 'pink', q: 1.2, hz: [[0, 460], [1.7, 1350], [3.5, 420]], g: [[0, 0], [0.18, 0.4], [1.7, 0.6], [2.9, 0.3], [3.5, 0]], am: { hz: spin, d: 0.6, pan: 0.65 } }),
      Sw(c, v, t, { r, k: 'pink', q: 5, hz: [[0, 700], [1.7, 1900], [3.5, 620]], g: [[0, 0], [0.4, 0.14], [1.7, 0.26], [3.4, 0]], am: { hz: spin, d: 0.7, pan: -0.5 } }),
      Gr(c, v, t, { n: 60, span: 3.2, f0: 2900 * r, q: 1, p: 0.14, gd: 0.01, dt: 0.12 }));
  });
  def('mars.dusk', 'him', 1, 5.6, (c, v, t, o, r) => {                 // the Sun goes down in 5 s: the warm third sinks to a cool open fifth
    let end = Sw(c, v, t, { r, k: 'pink', q: 0.8, hz: [[0, 900], [5.5, 380]], g: [[0, 0], [1.2, 0.06], [4, 0.05], [5.5, 0]] });
    for (const [a, b, p, d] of [[196, 196, 0.17, 4], [196, 196, 0.12, -5], [247, 220, 0.12, 3], [294, 294, 0.11, -3], [494, 440, 0.05, 4], [740, 587, 0.022, 0]]) {
      end = M(end, Sw(c, v, t, { r, w: 'triangle', det: d, hz: [[0, a], [2, a], [3.6, b], [5.5, b]], lp: [[0, 700], [1.5, 1800], [5.5, 380]], g: [[0, 0], [1.3, p], [3, p * 0.85], [5.5, 0]], pan: d / 12 }));
    }
    return end;
  });

  /* Jupiter */
  def('jupiter.burner', 'him', 1, 1.75, (c, v, t, o, r) => M(          // the balloon's burner; at a low rate, its vent
    Sw(c, v, t, { r, k: 'pink', f: 'lowpass', q: 0.8, hz: [[0, 700], [0.12, 1700], [1.2, 1300], [1.7, 420]], g: [[0, 0], [0.03, 0.35], [0.14, 0.8], [1.1, 0.62], [1.35, 0.25], [1.7, 0]], am: { hz: 31, d: 0.25 } }),
    Sw(c, v, t, { r, k: 'brown', f: 'lowpass', q: 0.8, hz: 300, g: [[0, 0], [0.1, 0.5], [1.1, 0.42], [1.7, 0]] }),
    T(c, v, t, { f0: 150 * r, f1: 96 * r, g: 0.1, a: 0.004, p: 0.26, d: 0.18 })));
  def('jupiter.thunder', 'him', 2, 3.7, (c, v, t, o, r) => {           // a crack, and then a planet eleven Earths wide to roll in
    const roll = (p, seat, a, k) => Sw(c, v, t, { r, k: 'brown', f: 'lowpass', q: 0.8, hz: [[a, 900 * k], [a + 0.7, 420 * k], [3.6, 180]], g: [[a, 0], [a + 0.05, p], [a + 0.4, p * 0.5], [a + 0.75, p * 0.8], [a + 1.4, p * 0.34], [3.6, 0]], pan: seat });
    return M(
      N(c, v, t, { k: 'pink', f0: 1500 * r, f1: 500 * r, q: 0.7, a: 0.003, p: 0.7, d: 0.22 }),
      T(c, v, t, { f0: 130 * r, f1: 55 * r, g: 0.4, a: 0.01, p: 0.5, d: 0.9 }),
      roll(0.9, [[0, -0.2], [3.6, -0.7]], 0.02, 1), roll(0.7, [[0, 0.2], [3.6, 0.75]], 0.45, 0.8), roll(0.4, 0, 1.3, 0.6));
  });
  def('jupiter.swirl', 'him', 2, 2.5, (c, v, t, o, r) => M(            // round the edge of the storm
    Sw(c, v, t, { r, k: 'pink', q: 1.4, hz: [[0, 300], [1, 780], [2.4, 280]], g: [[0, 0], [0.15, 0.3], [1, 0.6], [2.4, 0]], am: { hz: [[0, 1.1], [1, 2.2], [2.4, 0.9]], d: 0.45, pan: 0.7 } }),
    Sw(c, v, t, { r, k: 'brown', f: 'lowpass', q: 0.8, hz: [[0, 240], [1, 460], [2.4, 200]], g: [[0, 0], [0.2, 0.4], [1.1, 0.6], [2.4, 0]] })));

  /* Saturn */
  def('saturn.ice', 'him', 2, 0.75, (c, v, t, o, r) => {               // two pieces of ring meet
    const f = any([1760, 1568, 2093]) * r * (0.98 + 0.04 * rand());
    return M(
      Rg(c, v, t, { f, a: 0.0015, p: 0.2, d: 0.6, parts: GLASS }), Rg(c, v, t, { f: f * 1.335, a: 0.0015, p: 0.1, d: 0.42, dt: 0.055, parts: GLASS }),
      T(c, v, t, { f0: 330 * r, f1: 250 * r, g: 0.04, a: 0.002, p: 0.34, d: 0.08 }),
      Gr(c, v, t, { n: 9, span: 0.3, f0: 3300 * r, q: 1.6, p: 0.24, gd: 0.01, dt: 0.01 }));
  });
  def('saturn.skate', 'him', 1, 0.82, (c, v, t, o, r) => M(            // one long edge, and the slab hums with it
    Sw(c, v, t, { r, k: 'white', q: 1.5, hz: [[0, 1900], [0.3, 3000], [0.8, 2200]], g: [[0, 0], [0.12, 0.2], [0.34, 0.24], [0.8, 0]] }),
    Sw(c, v, t, { r, hz: [[0, 587], [0.35, 660], [0.8, 622]], g: [[0, 0], [0.2, 0.03], [0.45, 0.024], [0.8, 0]] }),
    N(c, v, t, { f: 'lowpass', f0: 340 * r, q: 0.7, a: 0.004, p: 0.25, d: 0.06 })));
  def('saturn.chime', 'him', 2, 4.3, (c, v, t, o, r) => {              // the rings, plucked from the outside in
    let end = t;
    [294, 440, 587.3, 880, 1174.7, 1318.5, 1760].forEach((f, i) => { end = M(end, Rg(c, v, t, { f: f * r, a: 0.006, p: 0.17 - i * 0.017, d: 4 - i * 0.36, dt: i * 0.072, parts: GLASS })); });
    return end;
  });

  /* Uranus */
  def('uranus.visor', 'him', 2, 0.5, (c, v, t, o, r) => M(             // the seal lets go, the glass slides
    N(c, v, t, { k: 'pink', f0: 1900 * r, f1: 900 * r, q: 1, a: 0.004, p: 0.5, d: 0.2 }),
    T(c, v, t, { f0: 240 * r, f1: 190 * r, g: 0.03, a: 0.002, p: 0.4, d: 0.06 }),
    Sw(c, v, t, { r, w: 'triangle', hz: [[0.05, 294], [0.34, 392]], g: [[0.05, 0], [0.1, 0.07], [0.3, 0.07], [0.36, 0]] }),
    N(c, v, t, { f0: 2000 * r, q: 2.5, a: 0.001, p: 0.3, d: 0.025, dt: 0.36 }), T(c, v, t, { f0: 300 * r, a: 0.002, p: 0.18, d: 0.05, dt: 0.36 })));
  def('uranus.whiff', 'him', 1, 1.25, (c, v, t, o, r) => M(            // one sniff, and then he knows
    N(c, v, t, { k: 'pink', f0: 900 * r, f1: 1500 * r, q: 1.6, lin: true, a: 0.12, h: 0.02, p: 0.3, d: 0.05 }),
    Sw(c, v, t, { r, w: 'triangle', hz: [[0.32, 233], [0.5, 247], [1.2, 139]], lp: [[0.32, 500], [0.5, 1500], [1.2, 320]], g: [[0.32, 0], [0.4, 0.34], [0.8, 0.24], [1.2, 0]], am: { hz: [[0.32, 6], [1.2, 11]], d: 0.6 } }),
    Sw(c, v, t, { r, k: 'pink', q: 1.4, hz: [[0.32, 520], [1.2, 260]], g: [[0.32, 0], [0.45, 0.24], [1.2, 0]] })));
  def('uranus.winter', 'him', 1, 6.7, (c, v, t, o, r) => {             // the Sun goes; twenty-one ticks from 1.5 s, a year each; the cold comes up
    let end = M(
      Sw(c, v, t, { r, w: 'triangle', hz: [[0, 294], [1.8, 147], [6.6, 147]], g: [[0, 0], [0.4, 0.2], [1.8, 0.12], [5.6, 0.1], [6.6, 0]] }),
      Sw(c, v, t, { r, hz: [[0, 440], [1.8, 220.6], [6.6, 220.6]], g: [[0, 0], [0.5, 0.12], [2, 0.08], [5.6, 0.07], [6.6, 0]] }),
      Sw(c, v, t, { r, k: 'pink', q: 3, hz: [[0.4, 700], [3.5, 440], [6.6, 520]], g: [[0.4, 0], [3, 0.32], [5.4, 0.36], [6.6, 0]], am: { hz: 0.45, d: 0.5, pan: 0.5 } }),
      Gr(c, v, t, { n: 30, span: 3.6, f0: 3200 * r, q: 2, p: 0.07, gd: 0.008, dt: 2 }));
    const one = osc(c, 'sine', 1174.7 * r), g = amp(c, 0);             // the years, on one voice
    one.connect(g); g.connect(v.out); g.gain.setValueAtTime(0, t);
    for (let i = 0; i < 21; i++) { const at = t + 1.5 + 4.7 * Math.pow(i / 21, 0.72); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.075, at + 0.003); g.gain.exponentialRampToValueAtTime(0.0008, at + 0.075); g.gain.linearRampToValueAtTime(0, at + 0.08); }
    v.src(one, t + 1.49, t + 6.4);
    return end;
  });

  /* Neptune */
  def('neptune.gust', 'him', 1, 2.75, (c, v, t, o, r) => M(
    Sw(c, v, t, { r, k: 'pink', q: 0.8, hz: [[0, 380], [1, 1250], [2.7, 420]], g: [[0, 0], [0.35, 0.25], [1, 0.75], [1.7, 0.42], [2.7, 0]], am: { hz: [[0, 3], [1, 6.5], [2.7, 3]], d: 0.3 }, pan: [[0, -0.55], [2.7, 0.55]] }),
    Sw(c, v, t, { r, k: 'pink', q: 9, hz: [[0, 520], [1.05, 1180], [2.6, 560]], g: [[0, 0], [1.05, 0.55], [2.6, 0]], pan: [[0, -0.3], [2.6, 0.6]] }),
    Sw(c, v, t, { r, k: 'brown', f: 'lowpass', q: 0.7, hz: 380, g: [[0, 0], [0.9, 0.6], [2.7, 0]] })));
  def('neptune.catch', 'him', 3, 0.7, (c, v, t, o, r) => M(            // a diamond in the glove; at a low rate, off the helmet
    N(c, v, t, { f0: 1000 * r, q: 1.4, a: 0.001, p: 0.6, d: 0.05 }),
    T(c, v, t, { f0: 175 * r, f1: 125 * r, g: 0.04, a: 0.002, p: 0.45, d: 0.08 }),
    Rg(c, v, t, { f: 1318.5 * r, a: 0.002, p: 0.15, d: 0.65, dt: 0.012, parts: [[1, 1, 1], [1.5, 0.5, 0.8], [2.76, 0.25, 0.4]] })));
  def('neptune.line', 'him', 2, 1.05, (c, v, t, o, r) => {             // the reel runs
    let end = M(
      Sw(c, v, t, { r, hz: [[0, 330], [0.3, 494], [1, 392]], g: [[0, 0], [0.12, 0.07], [0.5, 0.05], [1, 0]] }),
      Sw(c, v, t, { r, k: 'pink', q: 2, hz: [[0, 1300], [0.3, 2400], [1, 1700]], g: [[0, 0], [0.12, 0.14], [0.5, 0.1], [1, 0]] }));
    for (let i = 0, at = 0.01; i < 19; i++) { end = M(end, N(c, v, t, { f0: 2300 * r, q: 4, a: 0.001, p: 0.42 * (1 - i / 30), d: 0.018, dt: at })); at += (0.032 + 0.0026 * i) / r; }
    return end;
  });

  /* the Tesseract: the viola's four strings, wood and glass, a light */
  def('tess.strand', 'him', 8, 4.4, (c, v, t, o, r) => {               // C3 at rate 1: ten partials of a string plucked a fifth of the way along, the high ones gone first
    const f = 130.81 * r, long = 4 * Math.pow(r, -0.3), top = Math.min(10, Math.floor(6500 / f));
    let end = M(
      N(c, v, t, { k: 'pink', f0: 420 * Math.sqrt(r), q: 1, a: 0.002, p: 0.3, d: 0.05 }),
      Sw(c, v, t, { hz: f * 2, g: [[0.05, 0], [0.7, 0.07], [long * 0.6, 0.02], [long, 0]], pan: any([-0.4, 0.4]) }));     // and the air of the place answers
    for (let n = 1; n <= top; n++) {
      const k = n * Math.sqrt(1 + 0.00012 * n * n);
      end = M(end, T(c, v, t, { f0: f * k * 1.004, f1: f * k, g: 0.09, a: 0.003, p: 0.62 * Math.sin(n * Math.PI * 0.21) / Math.pow(n, 1.25), d: long / (1 + 0.42 * (n - 1)) }));
    }
    return end;
  });
  def('tess.knock', 'him', 2, 0.75, (c, v, t, o, r) => {
    const rap = (dt, k) => M(
      T(c, v, t, { f0: 262 * r, f1: 220 * r, g: 0.03, a: 0.002, p: 0.5 * k, d: 0.11, dt }),
      N(c, v, t, { k: 'pink', f0: 700 * r, q: 1.4, a: 0.001, p: 0.6 * k, d: 0.045, dt }),
      Rg(c, v, t, { f: 1174.7 * r, a: 0.002, p: 0.085 * k, d: 0.45, dt, parts: GLASS }));
    return M(rap(0, 1), rap(0.2, 0.8));
  });
  def('tess.light', 'him', 1, 5.2, (c, v, t, o, r) =>
    Rg(c, v, t, { f: 261.6 * r, a: 0.035, p: 0.3, d: 5, parts: [[0.5, 0.5, 1], [1, 1, 0.8], [1.5, 0.42, 0.62], [2, 0.4, 0.5], [2.52, 0.14, 0.34], [3, 0.12, 0.28], [4.05, 0.06, 0.18]] }));

  /* the laptop wakes and sleeps */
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
  const NORM = { 'amb.wind': 1.416, 'amb.lantern': 3.117, 'amb.stage': 1.241, 'amb.lab': 0.35, 'amb.fire': 1.1, 'amb.term': 1.809, 'amb.space': 0.903,
    'amb.hole': 0.631, 'amb.moon': 2.7, 'amb.mercury': 1.288, 'amb.venus': 1.004, 'amb.mars': 3.466, 'amb.jupiter': 1.317, 'amb.saturn': 4.342, 'amb.uranus': 2.024, 'amb.neptune': 1.54, 'amb.tesseract': 4.475 };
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

  /* space (round seven): each place its own air, or none. A few of them play
     loops written by hand, kept per context like the noise above. */
  /** a loop of secs s at sr Hz (a low rate does for what is low or slow); fill(d, sr) writes it */
  function tape(c, key, secs, sr, fill) {
    const m = store(c);
    if (!m[key]) { const b = c.createBuffer(1, Math.floor(secs * sr), sr); fill(b.getChannelData(0), sr); m[key] = b; }
    return m[key];
  }
  /** one ringing partial at `at` s into a loop, on round its end: f Hz, a loud, 60 dB down in s s */
  function ringInto(d, sr, at, f, a, s) {
    const n = Math.floor(s * sr), k = Math.pow(0.001, 1 / n), w = 2 * Math.PI * f / sr, c1 = 2 * k * Math.cos(w), c2 = k * k, L = d.length;
    let y1 = 0, y2 = -a * Math.sin(w) / k, i = Math.floor(at * sr) % L;
    for (let j = 0; j < n; j++) { const y = c1 * y1 - c2 * y2; y2 = y1; y1 = y; d[i] += y; if (++i === L) i = 0; }
  }
  /** a gust: a line 0 .. 1 eased between points a to b s apart, seamless */
  const gusts = (c, key, secs, a, b) => tape(c, key, secs, 8000, (d, sr) => {
    let at = 0, v = 0.4; const first = v;
    while (at < secs) {
      const len = a + rand() * (b - a), last = at + len > secs - a, to = last ? secs : at + len, w = last ? first : Math.pow(rand(), 1.3);
      for (let i = Math.floor(at * sr), i0 = i, n = Math.floor(to * sr); i < n; i++) d[i] = v + (w - v) * (0.5 - 0.5 * Math.cos(Math.PI * (i - i0) / (n - i0)));
      at = to; v = w;
    }
  });
  /** src, k times, added to a param */
  function drive(c, src, k, param) { const a = amp(c, k); src.connect(a); a.connect(param); }
  /** noise n through a filter at a level, into out: { f, g } to move them */
  function band(c, n, type, hz, q, k, out, pan) {
    const f = bq(c, type, hz, q), g = amp(c, k);
    n.connect(f); f.connect(g);
    if (pan !== undefined && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out);
    return { f, g };
  }
  const hiss = (c, k, L) => { const n = loopSrc(c, noise(c, k)); L.push(n); return n; };

  /* a fall that never ends: an open fifth sinking an octave every 16 s, each
     voice fading in at the top as another goes under, and what is on its way
     in, going round */
  bed('amb.hole', (c, out, L) => {
    const T0 = 16, s = loopSrc(c, tape(c, 'fall', T0, 8000, (d, sr) => {
      for (const [base, k] of [[52, 1], [78, 0.7]]) for (let o = 4, th = 0; o >= 0; o--) {
        const f0 = base * Math.pow(2, o), A = 2 * Math.PI * f0 * T0 / Math.LN2;
        const turn = u => th + A * (1 - Math.pow(2, -u)), loud = u => k * 0.4 * Math.pow(Math.sin(Math.PI * (o + 1 - u) / 5), 4);
        for (let i = 0; i < d.length; i += 64) {               // 8 ms at a time, each a steady sine: a sin() a sample would hold up the film
          const u = i / d.length, u2 = (i + 64) / d.length, p = turn(u), s = (turn(u2) - p) / 64, c1 = 2 * Math.cos(s), da = (loud(u2) - loud(u)) / 64;
          let y1 = Math.sin(p - s), y2 = Math.sin(p - 2 * s), a = loud(u);
          for (let j = i; j < i + 64; j++) { const y = c1 * y1 - y2; y2 = y1; y1 = y; d[j] += a * y; a += da; }
        }
        th += A * 0.5;                                          // the voice under it goes on from here
      }
    })), g = amp(c, 0.8);
    s.connect(g); g.connect(out); L.push(s); lfo(c, 0.09, 0.2, g.gain, L);
    const n = hiss(c, 'pink', L), a = band(c, n, 'bandpass', 420, 0.9, 0.34, out, -0.45), b = band(c, n, 'bandpass', 330, 0.9, 0.34, out, 0.45), o = lfo(c, 0.21, 0.24, a.g.gain, L);
    drive(c, o, -0.24, b.g.gain); drive(c, o, 130, a.f.frequency); drive(c, o, -100, b.f.frequency);
  });
  /* the viola's open strings, C G D A, bowed by nothing: noise through the
     narrowest of filters at each pitch, so every one comes and goes by itself */
  bed('amb.tesseract', (c, out, L) => {
    const n = hiss(c, 'white', L), all = amp(c, 1);
    all.connect(out); lfo(c, 0.085, 0.3, all.gain, L);
    [[130.8, 1], [196, 1.1], [293.7, 1], [440, 0.9], [587.3, 0.5], [880, 0.4], [1318.5, 0.2]].forEach(([f, k], i) => {
      const b = band(c, n, 'bandpass', f, f / 1.6, k * 5, all, i ? (i & 1 ? 0.4 : -0.4) : 0);
      lfo(c, 0.05 + 0.023 * ((i * 3) % 7), k * 3, b.g.gain, L);
    });
  });
  /* no air on the Moon: this is the inside of his helmet */
  bed('amb.moon', (c, out, L) => {
    const s = loopSrc(c, tape(c, 'breath', 16.2, 12000, (d, sr) => {
      let lo = 0, bp = 0, dull = 0;
      const breathe = (at, len, hz, k, soft) => {
        const f = 2 * Math.sin(Math.PI * hz / sr), n = Math.floor(len * sr), i0 = Math.floor(at * sr);
        for (let i = 0, e = 0; i < n; i++) {
          if (!(i & 15)) e = Math.pow(Math.sin(Math.PI * Math.pow(i / n, soft)), 1.5);
          lo += f * bp; bp += f * ((rand() * 2 - 1) - lo - 0.9 * bp);
          dull += 0.35 * (bp * e * k - dull); d[i0 + i] = dull;
        }
      };
      [0, 5.2, 10.9].forEach((at, i) => { breathe(at + 0.2, 1.6 + i * 0.1, 900, 0.34, 1); breathe(at + 2.15 + i * 0.1, 2.2, 520, 0.5, 0.6); });   // in; out, longer and lower
    })), g = amp(c, 1);
    s.connect(g); g.connect(out); L.push(s);
    const n = hiss(c, 'pink', L), a = band(c, n, 'bandpass', 300, 1.1, 0.3, out);       // the suit's fan
    lfo(c, 0.11, 0.03, a.g.gain, L);
    [[183, 0.035], [366.5, 0.014]].forEach(([f, k]) => { const o = osc(c, 'sine', f), q = amp(c, k); o.connect(q); q.connect(out); L.push(o); });
    lfo(c, 0.07, 0.03, band(c, n, 'bandpass', 3300, 0.9, 0.06, out).g.gain, L);          // and a radio far away
  });
  /* metal that is hot on one side and frozen on the other */
  bed('amb.mercury', (c, out, L) => {
    const lp = bq(c, 'lowpass', 520, 0.5), g = amp(c, 0.7);
    lp.connect(g); g.connect(out);
    [[98, 0.2], [98.25, 0.16], [147.2, 0.2], [220.7, 0.12], [294.6, 0.12]].forEach(([f, k]) => { const o = osc(c, 'triangle', f), a = amp(c, k); o.connect(a); a.connect(lp); L.push(o); });
    lfo(c, 0.05, 0.18, g.gain, L);
    band(c, hiss(c, 'brown', L), 'bandpass', 210, 0.7, 0.22, out);
    const s = loopSrc(c, tape(c, 'ticks', 23, 24000, (d, sr) => {
      for (let at = 0.5; at < 22;) {                            // each run slows as the metal comes to rest
        const n = 1 + Math.floor(rand() * 6), f = 1500 + rand() * 1900, a = 0.3 + rand() * 0.4; let gap = 0.09 + rand() * 0.22;
        for (let i = 0; i < n; i++) {
          const q = f * (0.97 + 0.06 * rand()), k = a * (0.5 + 0.5 * rand());
          ringInto(d, sr, at, q, k, 0.05); ringInto(d, sr, at, q * 1.53, k * 0.5, 0.03); ringInto(d, sr, at, q * 0.41, k * 0.4, 0.04);
          at += gap; gap *= 1.25 + rand() * 0.3;
        }
        at += 0.5 + rand() * 1.5;
      }
    })), a = amp(c, 0.9);
    s.connect(a); a.connect(out); L.push(s);
  });
  /* ninety-three times the air of home, on the hull */
  bed('amb.venus', (c, out, L) => {
    const n = hiss(c, 'brown', L), a = band(c, n, 'lowpass', 230, 0.6, 0.6, out), b = band(c, hiss(c, 'pink', L), 'bandpass', 210, 0.9, 0.75, out);
    lfo(c, 0.047, 0.25, a.g.gain, L); lfo(c, 0.071, 0.22, b.g.gain, L); lfo(c, 0.031, 45, b.f.frequency, L);
    const s = loopSrc(c, tape(c, 'creaks', 27, 12000, (d, sr) => {
      for (const at of [1.4, 6.8, 13.1, 17.2, 23]) {            // steel that sticks and slips
        const len = 0.6 + rand() * 0.9, f = 250 + rand() * 170, up = rand() < 0.5 ? 1.6 : 0.6;
        for (let t = 0; t < len;) {
          const u = t / len, a = 0.2 * Math.sin(Math.PI * u) * (0.6 + 0.4 * rand());
          for (const [k, q] of [[1, 1], [1.72, 0.6], [2.9, 0.35]]) ringInto(d, sr, at + t, f * k * (1 + (up - 1) * 0.12 * u), a * q, 0.08);
          t += 1 / (26 * Math.pow(up, u) * (0.85 + 0.3 * rand()));
        }
      }
    })), g = amp(c, 1.6);
    s.connect(g); g.connect(out); L.push(s);
  });
  /* a hundredth of the air of home: thin, high, and full of dust */
  bed('amb.mars', (c, out, L) => {
    const w = loopSrc(c, gusts(c, 'marsgust', 23, 1.4, 4)), n = hiss(c, 'pink', L), a = band(c, n, 'bandpass', 900, 1.3, 0.3, out), b = band(c, n, 'bandpass', 1500, 7, 0.1, out);
    L.push(w);
    drive(c, w, 700, a.f.frequency); drive(c, w, 0.5, a.g.gain); drive(c, w, 1000, b.f.frequency); drive(c, w, 0.7, b.g.gain);
    const s = loopSrc(c, crackle(c, 9.7, 30)), g = band(c, s, 'bandpass', 3800, 0.8, 0.12, out);
    L.push(s); drive(c, w, 0.6, g.g.gain);
  });
  /* two winds that blow against each other, one up as the other is down, over a floor that is not there */
  bed('amb.jupiter', (c, out, L) => {
    band(c, hiss(c, 'brown', L), 'lowpass', 260, 0.6, 0.55, out);
    const a = band(c, hiss(c, 'pink', L), 'bandpass', 260, 1.3, 0.62, out, -0.65), b = band(c, hiss(c, 'pink', L), 'bandpass', 430, 1.3, 0.55, out, 0.65), o = lfo(c, 0.068, 0.4, a.g.gain, L);
    drive(c, o, -0.36, b.g.gain); drive(c, o, 90, a.f.frequency); drive(c, o, -140, b.f.frequency);
    const p = loopSrc(c, gusts(c, 'jovian', 19, 2, 5)); L.push(p); drive(c, p, 0.25, a.g.gain); drive(c, p, 0.2, b.g.gain);
  });
  /* ice, and a long way between one sound and the next */
  bed('amb.saturn', (c, out, L) => {
    const n = hiss(c, 'white', L);
    [[293.7, 1.5], [440, 1.1], [659.3, 0.7], [880, 0.5], [1318.5, 0.24]].forEach(([f, k], i) => { const b = band(c, n, 'bandpass', f, f / 3, k * 2.4, out, i & 1 ? 0.5 : -0.5); lfo(c, 0.04 + 0.017 * i, k * 1.5, b.g.gain, L); });
    const s = loopSrc(c, tape(c, 'rings', 29, 24000, (d, sr) => {
      const F = [587.3, 880, 1174.7, 1318.5, 1760, 2349.3];
      for (let at = 0.4, i = 0; at < 28; at += 1.6 + rand() * 2.6, i++) {
        const f = F[Math.floor(rand() * F.length)] * (1 + 0.004 * rand()), a = 0.06 + 0.08 * rand();
        for (const [k, q, x] of GLASS) ringInto(d, sr, at, f * k, a * q, 4.4 * x);
        if (rand() < 0.4) ringInto(d, sr, at + 0.16 + 0.2 * rand(), f * 1.4983, a * 0.6, 3.6);
      }
      for (let i = 0; i < 40; i++) ringInto(d, sr, rand() * 28.9, 2600 + rand() * 1600, 0.02 + 0.05 * rand() * rand(), 0.03);   // grains on grains
    })), g = amp(c, 1);
    s.connect(g); g.connect(out); L.push(s);
  });
  /* breath over the neck of something very large */
  bed('amb.uranus', (c, out, L) => {
    const n = hiss(c, 'pink', L);
    [[147, 1.4, 12], [441, 1.3, 16], [735, 0.5, 18]].forEach(([f, k, q], i) => { const b = band(c, n, 'bandpass', f, q, k, out, i ? (i & 1 ? 0.3 : -0.3) : 0); lfo(c, 0.029 + 0.011 * i, k * 0.6, b.g.gain, L); lfo(c, 0.023, f * 0.03, b.f.frequency, L); });
    lfo(c, 0.05, 0.12, band(c, hiss(c, 'brown', L), 'lowpass', 300, 0.5, 0.3, out).g.gain, L);
  });
  /* the fastest wind there is, a long way down the line */
  bed('amb.neptune', (c, out, L) => {
    const w = loopSrc(c, gusts(c, 'gust', 21, 0.8, 3)), n = hiss(c, 'pink', L), a = band(c, n, 'bandpass', 360, 0.7, 0.18, out), b = band(c, n, 'bandpass', 700, 8, 0.05, out, 0.3);
    L.push(w);
    drive(c, w, 560, a.f.frequency); drive(c, w, 1, a.g.gain); drive(c, w, 460, b.f.frequency); drive(c, w, 0.7, b.g.gain);
    lfo(c, 0.06, 0.2, band(c, hiss(c, 'brown', L), 'lowpass', 340, 0.6, 0.35, out).g.gain, L);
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
  function violaNote(c, dest, midi, t, dur, prev, open) {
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
    depth.gain.setValueAtTime(0, t); depth.gain.setValueAtTime(0, t + vd); depth.gain.linearRampToValueAtTime(open ? 0 : 15, t + vd + 0.3);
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
  let ctx = null, G = null, resumingAt = -1e9, offTimer = 0, gestured = false, plain = !(AC && 'setSinkId' in AC.prototype);
  let on = (function () { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } })();
  const live = () => !!(ctx && on && !document.hidden && (ctx.state === 'running' || performance.now() - resumingAt < 500));
  const allowed = () => (navigator.userActivation ? navigator.userActivation.hasBeenActive : gestured);

  function resume() {
    if (!ctx || ctx.state === 'closed' || ctx.state === 'running') return;
    resumingAt = performance.now();
    try { const p = ctx.resume(); if (p && p.then) p.then(wake, noop); } catch (e) { /* not allowed yet */ }
  }
  /* Opening the speakers takes a new context 0.3 to 1.4 s, and the page stands
     still for it: on the first click, as he sets off. Where the browser can
     (AudioContext.setSinkId), the context is made with no speakers and runs
     unheard while they open in the background. */
  function speakers() {
    const c = ctx;
    let p; try { p = c.setSinkId(''); } catch (e) { p = Promise.reject(e); }
    p.catch(() => {                                     // refused: made the plain way, as elsewhere
      if (c !== ctx) return;
      plain = true; ctx = G = null;
      try { c.close().catch(noop); } catch (e) { /* closed */ }
      start();
    });
  }
  /** make the context (inside a gesture, or once the page has had one) and wake it */
  function start() {
    if (!AC) return false;
    if (!ctx) {
      if (!on || !allowed()) return false;
      const how = { latencyHint: 'interactive' };
      if (!plain) how.sinkId = { type: 'none' };
      try { ctx = new AC(how); } catch (e) { plain = true; try { ctx = new AC(); } catch (e2) { ctx = null; return false; } }
      G = graph(ctx);
      if (!plain) speakers();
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
    if (name.indexOf('pin.') === 0) fadeOut(n => n !== name && n.indexOf('pin.') === 0, 0.25, 0.1);   // one animal at a time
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
        R[name].fn(oc, v, 0.02, {}, clamp(+opt.rate || 1, 0.25, 4));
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
  S.hush = (name, fade) => fadeOut(n => n === name, clamp(fade === undefined ? 0.4 : +fade || 0, 0.02, 2), 0);
  S.loop = loop;
  S.music = (name, o) => music(name, o);
  S.pieces = pieces;
  S.credits = credits;
  S.set = set;
  /** more sounds, from a file that comes with a journey or the hidden game (sound-micro.js, sound-dive.js,
      sound-night.js): fn(kit) adds its own with the blocks above. LEVEL and NORM as in this file;
      CATALOGUE.push([group, names]); PLACE[prefix] = the place of a journey its names belong to */
  S.extend = fn => {
    fn({ def, bed, M, T, N, Gr, Ch, Sw, Rg, osc, amp, bq, shape, noise, crackle, flicker, gusts, band, hiss, drive, lfo, loopSrc, hz, dB, clamp,
      rand: () => rand(), LEVEL, NORM, CATALOGUE, GAP, TICKS, PLACE });
  };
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
