# v6 · the pixel edition

A prototype of the portfolio as a small pixel world, with every variation
behind a toggle so they can be compared side by side: three archives of the full
record (the logbook, the strata, the chest), the sky (Groton right now, night, dusk, day) and motion
(on, off). One page, static HTML, CSS and vanilla JavaScript; no framework, no
build step, no requests beyond its own files.

Round two (2026-11-21), after he chose the pond: five games in a warming hut on
the pond (and behind a Games tab), a look editor for the character, the goalie
gear in Groton Red, and a full page for every entry with photos and the long
descriptions from his pages.

Round three (2026-11-22): Leonardo's own look (messy hair, black trousers,
earmuffs) is everyone's default; on the pond, Music, Research, Shared and
Build open places of their own (a stage, a lab, a campfire in the pines, and a
zoom into the laptop's screen); quiet sound everywhere, made in the page; and
five clicks on the character open a page of Leonardo's own (`#me`).

Round four (2026-11-23 and 24): the sounds of the world come from free sound
libraries, most of them recordings, and the stage plays two real pieces, the Prelude of Bach's first
Cello Suite and the opening of Bruch's first Violin Concerto, whose first
movement he played at Carnegie Hall ("Sound and music", below).

Round five (2026-12-27): a full run through the site, with every walk going
round things instead of through them, and a modern goalie with six sets of gear
to choose from in the look editor.

Round six (2026-12-27): Leonardo chose the pond and Groton Red. The games
cabin has a stone hearth with a large fire, a red couch and a mug of hot
chocolate in his hands; Pond Run is harder; and a click on the moon leads up
into space ("Space", below). `TEXT.md` holds every word on the site, page by
page, for him to edit ("Editing the words", below).

Round seven (2026-12-27): space was rebuilt. Moving around is pointing and
clicking, with Home always at hand; the Moon and all seven other planets can be
landed on or flown into, each with things to do; three of the stars wake a
creature; the solar system and the galaxy are a hyperdrive apart; and the black
hole leads into a tesseract whose light leads home. The Trail and the Kit came
off the site (kept in `dev/retired/`).

Round eight (2026-12-28): four more secrets. The microscope in the lab leads into a
living cell, where every part can be opened and its work watched one step at a
time, and on down to a single atom. Knocking on the pond's ice leads into an
ocean 10,935 meters deep, with animals at every depth and seven prompts: the
rarer the answer, the deeper the dive. When it is night at Groton, the laptop
offers Night Shift, a game of six hours in the dark cabin. And a shelf in the cabin
keeps a trinket for every secret somebody has found ("The secrets", below).

Round nine (2026-12-30): his own text for the entries and his page, stars on the globe with
small animals, one of him at a time in every film, a plain way down to the carbon atom, ten
prompts in the ocean. Night Shift is being thought over again.

Round ten (2026-12-30): his own page is behind a lock with three questions, and its words are
in nothing that is published; photographs and timelines on the entry pages; one camera move
into every place on the pond; cards that stay put; computed orbitals in the carbon atom, and
a hydrogen atom that somebody can try to split; new lists of answers in the ocean.

Round eleven (2026-12-30): photographs for Daedalus and FreeCode. Night Shift is walked with
the mouse, its cameras have work to do, an alarm clock shows the time, and it's drawn in
pixels, like the rest of the site. This edition
is now a part of a larger site: the signpost at the left end of the shore leads back to
the front page (`../`), and the Variations start folded.

Round twelve (2026-12-31): Night Shift again. The room is darker, and outside there is nothing to
see without the flashlight. The door stands open until it is held shut, the clock shows the hour and
no minutes, walking is a turn and then a run, and the bar under the game is gone. Four plush toys from
Five Nights at Freddy's sit on the mantel, and the bear's nose honks.

Round thirteen (2027-01-02): Night Shift once more. The 3D picture is gone. You stand right up
against the door while you hold it shut. The flashlight lets in whoever is right there, and you only
hear the exoskeleton at the door and the backup goalie at the window. The night can be paused between
midnight and 6 a.m., and at no other time. The cabin is full of books, pictures, and sheet music in
many colors, and the Cabin camera looks at the whole room from a corner and shows it as it is.

`BUILD.md` is the contract
between the parts; `REFERENCES.md` records the online pixel art each choice
comes from; `AUDIO-PLAN.md` is round four's plan, with every download.
These notes, `TEXT.md`, `CONTENT.md`, `KRILLION.md`, `notes/`, `dev/`, `private/`, and the
`tools/v6-*` scripts are on Leonardo's computer and not in the public repository.

## Preview

```
python3 tools/serve.py 8778
```

then open <http://127.0.0.1:8778/v6/>. The server sends everything `no-store`,
so a reload always shows the files as they are on disk.

## The toggles and the URL

The variation bar sits at the bottom left (on a phone it folds into the
**Variations** button at the top right and opens as a sheet). It starts folded on
a first visit; opening it is remembered.

| Group | Options | Notes |
| --- | --- | --- |
| Archive | Logbook, Strata, Chest | Choosing one shows the archive view. |
| Sky | Groton now, Night, Dusk, Day | Groton now follows the clock in Groton, rechecked every minute. |
| Motion | On, Off | Starts from the system's reduced-motion setting. Off means no transitions and still frames. |
| Look | Edit look | Opens the look editor (below). The chosen look is kept in the URL and remembered. |

The tabs at the top right (Home, Topics, Archive, Games) are the views; the name
at the top left goes home. The speaker key after the tabs turns the sound off
and on (remembered; on by default, silent until the first click or key).

Everything is in the URL, so any state can be linked and a reload restores it:

```
/v6/?world=pond&archive=strata&sky=now&motion=on&look=h3c1#topics/music:chamber-orchestra
       variations and the look (query)                   view / topic : entry (hash)
```

- The **query** holds the variations. It is rewritten in place, never adding a
  history entry, and the last choice is remembered in `localStorage` for visits
  without a query.
- The **hash** is `view[/topic][:entry]`: `#home`, `#topics`, `#topics/music`
  (the music panel open), `#topics/music:chamber-orchestra` (that entry's page
  open over it; entries are named by the slugs in `data.js`, and old numeric
  links still work), `#archive/rink` (the archive filtered to one topic),
  `#log/genuvalens` (an entry's page over the archive), `#games` (the games
  room), `#games/run` (one game) and `#me` (Leonardo's own page). On the pond,
  `#topics/music`, `#topics/research`, `#topics/shared` and `#topics/build` are
  the four places. Each change is a history entry, so Back and Forward step
  through views, places, panels, pages and games while the variations stay as
  they are.
- The **look** is left out of the URL when it is the default (`h6p2w3`,
  Leonardo's pick); any other look is written as `look=`, round one's as an
  empty `look=`.
- A link can always turn motion off. It turns motion on only when the visitor's
  system does not ask for reduced motion, or when the visitor chose On here
  before.

Keyboard: Tab reaches every point of interaction (the HUD, then the scene's
objects, then the panel, then the variations); Enter or Space acts; Esc closes
the entry page, then the panel; the arrow keys step through the page's entries
and move between options in the variation bar.

Without JavaScript the page is the record: the name, the intro and the five
topics with every entry as plain lists. The same record is what prints.

## The games

The warming hut at the right end of the pond's shore is the way in (or the
Games tab, anywhere): he walks over and goes inside, and the room is the
choice: five cartridges on a shelf, an old television playing the pointed one,
his best score on each. All five are new for this edition: the genres' rules,
his world's look.

| Game | Like | What you do | Keys (touch: on-screen buttons) |
| --- | --- | --- | --- |
| **Pond Run** | the dino runner | Skate across the pond at night; jump pucks, sticks, snowbanks and cracks, duck a low bough, and jump or duck the pucks shot at him. Distance in metres. Round six made it harder and started a new best score. | Space or ↑ jump (hold for higher), ↓ duck |
| **Resurface** | Snake | Drive the resurfacer, pick up pucks; each one makes the wet strip longer; the boards and wet ice end it. | Arrows or WASD, swipes |
| **Ice House** | falling blocks | Stack blocks of pond ice in the ice house; full rows slide out the door. | ← → move, ↓ faster, ↑ or X turn, Space drop |
| **Thin Ice** | Minesweeper | Test the pond square by square; numbers count the thin squares around; mark them with juniper sprigs. Every board can be solved without a guess. Best time per board size. | Click, right-click (long press, Mark) or arrows, Space, X |
| **Butterfly** | a shootout from the goalie's side | He is in goal in Groton Red; read each shot and pick glove, blocker or butterfly. Three goals end the run. | → glove, ← blocker, ↓ butterfly, or click that side |

Every game has a title, pause (Esc or P), restart (R), a game over that says
why, a best score kept in the browser, and plays with motion off (no shake or
flashes). `games.js` is the shared frame; each game is one file.

## The places (round three)

On the pond, choosing one of four things on the shore walks the character
over, plays a short lead-in, and then opens a place of its own; closing its
panel (or Esc) walks back to the bench. The rink stays on the pond.

| Topic | The lead-in on the shore | The place |
| --- | --- | --- |
| **Music** | slings the viola case on his back | **A stage.** It opens dark; a spotlight clunks on and he plays in concert black, notes rising as he plays, the house dim round him. A small program beside him has the two pieces ("The music on the stage", below). |
| **Research** | writes a line in the notebook | **A lab at night.** On a tall stool, in the lab coat and goggles, he leans into a microscope and turns the focus knob; a round view of the slide sharpens a step per turn. A monitor with a bar chart (the aducanumab analysis) and a knee in an exoskeleton (Genuvalens) open their entries. |
| **Shared** | lifts the lantern off its post | **A campfire in the pines**, under the pond's own sky. He sets the lantern down, sits on a log, throws a log on and warms his hands; now and then he pokes the fire. The fire is a button too: "Add a log". |
| **Build** | sits at the laptop and types; its screen lights | **Inside the laptop.** The view moves into its screen until that fills the window, then a green pixel menu types itself in: the topic and its projects. Arrows, Enter or a click open one; Esc folds the picture to a line and a dot, and the view moves back out to the pond. It is a menu in Crease, not a command line. |

Deep links go straight to a place. With motion off every place is a still
frame with its panel open.

## Sound and music (round four)

Until round four every sound was made in the page. Now the sounds of the world
are files from free sources, most of them recordings, cut and leveled into
small MP3 files in `assets/audio/`, and the stage plays two real pieces. The rest, and any sound
whose file is late or missing, is still made in the page with Web Audio
(`assets/js/sound.js`), so nothing goes silent. Only the site's own files are
fetched. Sound is on by default, quiet, and silent until the first click or key
(browsers require one); the speaker key after the tabs turns it off and on, and
a hidden tab is silent.

### What is recorded, and from where

Everything is CC0 or public domain except the wind, which is CC BY 3.0 and
credited on the site. `assets/audio/SOURCES.md` gives the file, the cut, the
page and the licence of every sound.

Not every one is a recording. At least eleven of the 41 names were generated,
by their own tags or pages: the nine from Kenney's Impact Sounds (steps on
snow, wood and stone, sitting down, the pads, the puck, the lantern's clink,
the glass slide, a log landing) were made with GameSynth, a sound generator;
the wind was made on a synthesizer; and the hut's set is computer noise. Below,
"recorded" means played from a file.

| Where | Recorded | From |
| --- | --- | --- |
| The interface | the click of keys and buttons; the toggles; the panel opening and closing like a book; the turn of an entry's page; four bell-tree notes as a photo sharpens; the hush of a change of view; the motor under the Zamboni wipe | Kenney: UI Audio, Interface Sounds, RPG Audio. BigSoundBank: Turned Page (DavidGreck), Whoosh #6 and Small Tractor (Joseph SARDIN). Versilian Community Sample Library: the bell tree |
| Him | steps on snow, wood, tile and stone; sitting down; the rustle of a change of clothes; the pads on the ice; the puck off a stick; the pencil; the keys; the notebook's page; the viola case's latches; the lantern's clink | Kenney: Impact Sounds, RPG Audio. OpenGameArt: Pencil Sounds (AntumDeluge, the writing by NachtmahrTV), typing soundeffect (johndekale) |
| The pond | the wind; the hut's door; the ice cracking in the distance | OpenGameArt: Wind Loop (AntumDeluge, from a synthesized wind by Jonathan Shaw, InspectorJ; **CC BY 3.0**). Kenney: RPG Audio. BigSoundBank: Cracking ice #1 to #4 (Joseph SARDIN) |
| The stage | the spotlight's clunk, on and off; the two pieces | OpenGameArt: Circuit breaker (CleytonKauffman). The pieces: "The music on the stage", below |
| The lab | the hum; the focus knob; the glass slide; the flask's bubbles | OpenGameArt: Fridge Loop 1 (Kresiek The Furry), Bubble Sound Effects (BMacZero). Wikimedia Commons: Metal rotary knob (stephan, PDSounds; public domain). Kenney: Impact Sounds |
| The campfire | the crackle; the pops; a log landing | OpenGameArt: Fireplace Sound loop (PagDev), Fire Crackling (AntumDeluge). Kenney: Impact Sounds |
| The laptop | its whirr | OpenGameArt: Electronic device loop (qubodup) |
| The hut | the set changing channel | BigSoundBank: Zapping (Joseph SARDIN) |
| The easter egg | five music-box notes | BigSoundBank: Music box (Joseph SARDIN) |

The steps on tile have a file, but nobody walks on it yet: he sits in the lab.
On the rink the stick on the puck plays as
a shot leaves it.

### What is still made in the page, and why

- The five games: chip sounds are the genre's own.
- The laptop's screen (the power, the menu's ticks), the move into a place and back
  out of it, and the blip of a speech bubble: record the world, synthesize the screen (`REFERENCES.md`).
- Steps on ice, skate strides and the hockey stop, the puck sliding, the glove
  catch: no free recording that downloads without an account. `AUDIO-PLAN.md`
  lists the ones that need a Freesound account.
- The stage's room tone and the lantern's flutter, which have no recording.
- A short phrase in G minor, which plays only when a piece's recording cannot.
  (The Adagio from Summer still waits beside it, unconfirmed: `dev/sound.html`
  plays it, and `SUMMER_CONFIRMED = true` in `sound.js` would put it there.)

Nothing sounds on hover any more; the laptop's menu keeps its tick.

### How it plays

- A sound that comes often has three to five takes. One is picked at random,
  never the one it played last, and its pitch moves by up to 5 % (steps,
  clicks) or 10 % (impacts). Nothing musical is moved: the bell tree and the
  music box climb by step.
- The beds (the wind, the fire, the hum, the whirr) loop without a seam. While
  the laptop's screen is open the wind goes on behind it, 6 dB down and
  muffled.
- The two lists of files (19 KB) load with the page. No sound file loads before
  the first click or key, or with sound off: then 439 KB of effects, each
  place's own bed (32 to 294 KB) as he gets there, and a piece (0.9 or 0.6 MB)
  only when the stage plays it.
- `../tools/v6-sound-levels.mjs` renders every sound offline and checks its
  level; `dev/sound.html` plays each recording beside its synthesized version.
  The numbers are in `BUILD.md`, "As built (round four)".

### The music on the stage

| Piece | Recording | What plays | Licence |
| --- | --- | --- | --- |
| Bach, Prelude from Cello Suite No. 1 | played by Chris, released by Fopseh, 2024 (Wikimedia Commons) | from the start to the D of bar 22, 78 s | CC0 |
| Bruch, Violin Concerto No. 1, first movement | Albert Sammons, violin; Hamilton Harty, conductor; 1925 (archive.org) | the opening to the end of the second recitative, 58 s: the orchestra to 17 s, the violin to 33 s, the orchestra to 47 s, the violin to the end | public domain |

- Arriving plays the piece chosen last on this visit (the first time, the
  Bach), once; it never loops, and silence follows. The bow follows the
  recording's own strokes (found once, offline); while the orchestra plays
  alone he waits with the bow at the frog, and at the end he lowers it.
- The program is a small card in the free part of the stage: the two pieces as
  buttons, the one that is on marked, and under them the credit of its
  recording (performer, year, licence). A button plays its piece, again if it
  has ended; with sound off, it turns sound on. Under the Bruch is a line to
  the Carnegie Hall entry, "I played this movement at Carnegie Hall". On a
  phone the card is one row, "Program" and the two composers, and "Program"
  opens the credit; on a small phone the row is "Program" alone.
- With sound off he plays silently, as in round three. A recording that fails,
  or is not ready after 8 s, gives way to the phrase, and the card says so.
- The Bach is on cello, at its own pitch; he still holds the viola.
- A second free recording of the Bach (Lud and Schlatts Musical Emporium,
  conducted by Philip Milman, CC BY 3.0) is in `dev/audio/`, cut the same way: `dev/sound.html` plays both,
  to compare by ear. `CONTENT.md` says how the choice was made.

### The credits

The stage credits the piece it plays. "Sound credits" (`#log/credits`, linked at
the foot of an entry's page) names every source, the CC BY wind
first with the whole notice its licence asks for, each with its page, its maker
and its licence. The list is built from `sounds.json` and `music.json`, so it
follows the files.

### The listen-through

Open <http://127.0.0.1:8778/v6/?world=pond&sky=night#home> with sound on and
click once. (R) plays a file from a free source (most of them recordings), (S)
is made in the page.

- **The pond.** The wind (R), swelling every 12 to 20 s; the lantern's flutter
  (S); now and then the ice cracks (R). Buttons click and toggles snap (R).
  Hovering is silent.
- **The rink** (the mask). Steps in snow and a cloth rustle (R); skate strides,
  the stop, the puck sliding (S); the stick on the puck as a shot comes (R); pads
  on the ice (R); 7 to 11 s later a glove catch (S). The panel opens and closes like a book (R).
- **The hut's door.** It opens and shuts, steps on planks, the bench (R). Point
  at each game: the set zaps (R).
- **Research.** The notebook's page, then four pencil strokes (R). In the lab:
  the hum, the glass slide, the knob, now and then a bubble (R).
- **Shared.** The lantern's clink, steps in snow, the log seat, a log landing,
  the fire and its pops (R). Click the fire for another log.
- **Build.** Sitting down, then keys (R); the move into the screen (S). Inside: the whirr, and
  the wind muffled behind it (R); the menu's ticks (S). Esc: the power going
  off and the move back out (S), and the wind opens again.
- **Music.** The case's latch and the spotlight's clunk (R), the room (S), then
  the Bach (78 s); he lowers the bow at the end. Choose the Bruch: the
  orchestra to 17 s, the violin to 33 s, the orchestra to 47 s, the violin to
  58 s. Turn sound off: he plays silently. Leave: it fades, and the spotlight
  clunks off.
- **An entry's page** (`#log/genuvalens`). A page turns, then four bell-tree
  notes as the photos sharpen (R).
- **A change of view.** A short hush (R).
- **Five clicks on him.** Five music-box notes climbing (R), then his page.
- **A game.** Chip sounds (S); Butterfly's pads play a file.
- **`dev/sound.html`.** Each recording against its synthesized version, and
  both Bach recordings.

### Rebuilding the audio

1. Download the files of `AUDIO-PLAN.md`'s table (and the Bach by Chris named
   at its top) outside the repository, each into its own folder under one root.
   The folders and files are named as the two tools read them (`oga-wind`,
   `bach-chris/bach-prelude-chris.ogg` and so on); a zip is extracted into a
   sibling folder ending in `-x`. They are untrusted: the tools read them with
   ffmpeg only, and nothing in them is run.
2. From the repository root (Python 3.9 with numpy, the audio tool also scipy,
   in the user site-packages; ffmpeg, ffprobe and lame from Homebrew):

   ```
   python3 -I tools/v6-audio-build.py <download root> v6/assets/audio
   python3 -I tools/v6-music-build.py <download root> v6/assets/audio v6/dev/audio
   ```

   The first writes the effects, the beds, `sounds.json` and `SOURCES.md`; the
   second the two pieces, `music.json` and the second Bach. Both print what
   they made and their checks, and write the same files every time.
3. Run `node tools/v6-sound-levels.mjs --synth` with the preview server up: no
   name should be flagged.

## Space (the second easter egg)

A click on the moon over the pond (or Tab to it, then Enter) launches his ship.
There are no buttons at the bottom: point at something and a card says what it
is and what a click does. On a phone the first tap shows the card and the second
one goes. Home (top right), his name and Esc always lead back. A film plays
between every two places; a click skips it.

| Place | What is there | Link |
| --- | --- | --- |
| Earth | A globe to drag or turn with ← →. Beijing wakes a small red dragon, Ontario sends up Canada geese, South Florida an alligator, Groton leads home. The Moon is a landing, the Sun leads on. | `#space/earth` |
| Moon | He plants a Groton Red flag, bounds about and leaves footprints. There is a puck to shoot. The lander is the way back. | `#space/moon` |
| Solar system | Every planet can be visited. The two Voyagers drift past Neptune. The band of light in the corner is the way out to the galaxy, by hyperdrive. | `#space/solar` |
| Mercury | The line between day and night: walk into the heat or the cold. | `#space/mercury` |
| Venus | Acid rain that dries up in the air, an umbrella that does not last, a volcano. | `#space/venus` |
| Mars | A rover to ride, a small helicopter, a dust devil, a blue sunset. | `#space/mars` |
| Jupiter | A balloon between bands of cloud, the Great Red Spot, lightning. | `#space/jupiter` |
| Saturn | On skates, from one piece of ring ice to the next. | `#space/saturn` |
| Uranus | Everything lies on its side. A cloud that smells, a winter of 21 years. | `#space/uranus` |
| Neptune | He flies on a line in the wind and catches diamonds with his glove. | `#space/neptune` |
| Milky Way | The black hole leads on; the star cluster leads back to the solar system. | `#space/galaxy` |
| Black hole | A click falls in. | `#space/hole` |
| Tesseract | The pond at night, at dusk and by day, side by side; four strands tuned like a viola; the light at the end leads home. | `#space/tesseract` |

Every word is in `V6.space.words` (`space.js`), but the stars' names and lines,
which are in `data.js` (`regions`). `BUILD.md`, "Round seven", says
how a place, a film and a creature are made.

## The secrets (round eight)

Two journeys more, a hidden game, and the shelf that counts them. All move like
space: point, click, Esc or the glass at the upper left one step back, Home always.

**Through the microscope.** In the lab, click the microscope (or the round picture
over it).

| Place | What is there | Link |
| --- | --- | --- |
| On the slide | Living cells in a drop of water, a white blood cell to feed. | `#micro/slide` |
| Cell division | One cell becomes two, seven clicks. | `#micro/division` |
| Inside a cell | Every part of it; each one shows what it does or opens. | `#micro/cell` |
| The nucleus | Transcription, six clicks, and out through a pore with the message. | `#micro/nucleus` |
| DNA | Pairs to pull apart, and copying the DNA, five clicks. A carbon atom leads on. | `#micro/dna` |
| A ribosome | Translation, letter by letter, five clicks. | `#micro/ribosome` |
| The Golgi | Sorting proteins and shipping them. | `#micro/golgi` |
| A mitochondrion | The chain that pumps protons, and the motor they turn. A water molecule leads on. | `#micro/mito` |
| Water | One molecule and its hydrogen bonds. Either hydrogen leads on. | `#micro/water` |
| A proton | The nucleus of that hydrogen in a clamp, a hammer, and a button. It ends in the lab, with soot on his face. | `#micro/proton` |
| The membrane | A pump, a channel, and how a cell takes something in. | `#micro/membrane` |
| A lysosome | A worn-out part is taken apart and used again. | `#micro/lysosome` |
| A microtubule | Two motors that walk opposite ways with their loads. | `#micro/skeleton` |
| A carbon atom | Its orbitals, computed, one at a time or all together; a second atom to bond it with; the nucleus. The last place down. | `#micro/atom` |

**Under the ice.** Click the same spot on the pond's open ice until it breaks (five
clicks; with a keyboard, Tab to "The ice" and press Enter five times). He sinks in a
small submarine, a krill beside him: seven prompts drawn from ten, 25 seconds each, and the
rarer the answer (Plankton, Too Clever, Schooler, Rare, Deep Cut, One in a Krillion) the deeper
it goes, down to 10,935 m. `KRILLION.md` has every prompt and answer, to be edited. At the end, "All the answers" shows
the lists of all ten prompts. "Look around" opens the whole ocean without the game: the arrow keys, a drag, or the two buttons. `#dive`

**Night Shift.** When the sky over the pond is night, one more line flickers at the
foot of the laptop's menu. Midnight to 6 a.m. alone in the cabin, four and a half minutes,
with something at the door, something at the window, something in the chimney, and a viola
case that shouldn't move. The first visit starts with a tutorial that runs into midnight by
itself; a night won opens the custom night, where each of the four goes from 0 to 20.
The mouse walks (touch an edge of the window), Ctrl is the flashlight, Shift is to use what is
there, and Esc pauses the night, or leaves before it starts; keys and touch work, too. It's too dark to see outside without
the flashlight. What is at the door is only heard at the door, and what is at the window only at the
window. Light sends home whoever is still on
the way, and lets in whoever is already there. The door doesn't stay shut by itself, so at the door you either hold it shut or
shine the light out. The clock only tells the hour. The tablet has five cameras, and one of
them winds the metronome. The mantel has four plush toys from Five Nights at Freddy's, and the bear's
nose honks.
`#games/night`; `?night=1&seed=7#games/night` starts a night directly (`night=tutorial`,
or `night=custom&levels=20,0,5,10`).

**The shelf** hangs in the cabin of the games. It holds a trinket for each of thirteen
secrets; a gap shows a hint. What has been found stays in the visitor's own browser
(`localStorage`: `v6.secrets`, and `v6.dive`, `v6.night2` for the best dive and the nights won). Nothing is sent.

The words are in `micro.js`, `dive.js`, `night.js` and `secrets.js`; the facts and their
sources in `notes/round-eight/`.

## Leonardo's page (the easter egg)

Click or tap the character five times in a row (each within about a second of
the last): each click gets a reaction and a note a step higher, and the fifth
opens "About me". Keyboard: Tab to "Leonardo" and press Enter five times. It
works anywhere he stands (the pond, the places, the hut, the landings in space),
not inside a game or the laptop's screen. `#me` links to it.

The page is locked. Three questions about the public pages open it, small slips in
the spelling are forgiven, and the browser remembers it until "Lock it again". Its
words and the answers are only in `private/about-me.json` on his computer, which git
ignores: never publish that folder. The site holds them encrypted (`me-text.js`), and
the no-script record leaves the page out. After a change to the words or the answers:

```
node tools/v6-me-lock.mjs            # lock them again
node tools/v6-me-lock.mjs --check    # it opens, and nothing of it stands anywhere else
```

It keeps the page from search engines and from anyone who only reads the source, not from
somebody who has read the site.

## The look editor

Variations, Look, "Edit look" opens a character creator beside the scene. A
preview of him turns (← →) and tries Walk, Hop, Wave and the butterfly; six
keys show the look in each outfit; sixteen rows pick the look, and every
change shows in the scene at once:

- Body: skin (Peach, Ivory, Tan, Brown, Dark brown), eyes (Simple, Shiny,
  Small, Lashes), brows (Faint, Dark, Thick), outline (Ink, Soft)
- Hair: style (Bangs, Crop, Curtains, Quiff, Buzz cut, Flow, Messy), colour
  (Black, Brown, Auburn, Sandy)
- Clothes: top (Winter coat, Puffer, Hoodie, Sweater, Varsity jacket), its
  colour (Plum, Groton red, Navy, Green, Grey, Black), trousers, shoes
- Accessories: headwear (None, Beanie, Cap, Earmuffs, Headphones) and its
  colour, glasses (None, Round, Square), scarf colour or none, the viola case
- Goalie: the gear. Six modern sets: Groton Red (the default: white and red),
  Zebra (Groton's teams are the Zebras), White (nearly all white, what most
  goalies wear now), Black, Road white (a white jersey, red pads) and Viola
  (an f-hole down each pad, strings over the mask, a black jersey); and
  Vintage, the first goalie, with its dome of a helmet and wooden stick. The
  mask on the stick by the pond follows the set

The first choice in each row is round one's look (the goalie's apart), so an
empty look is the character as he was. Since round three the default is Leonardo's pick,
`h6p2w3`: messy hair, black trousers, earmuffs. Random, Reset (back to that
default), Copy link (the link carries the look) and Done. The topic outfits keep their clothes and take the skin, hair and
glasses; the goalie mask covers the head. Groton Red is #a6093d, from Groton
School's own colours; the 1 is his number.

## Entry pages

Every entry opens as a page: a large window (all of the screen on a phone)
with the photos, the full description, facts, tables, and links in his own words
(the text he sent on December 30, 2026), then the other entries of its topic.
Photographs hang side by side; a click makes one large, and another click enlarges it. Eight pages have a
timeline to drag, swipe, click, or step through with the arrow keys. Entries without
photos show their icon in front of a wall of their topic. The sound credits are a page
of their own, linked at the foot of every page.
`CONTENT.md` lists, entry by entry, what each page has and what is missing
(photos, longer text) for him to send.

## Editing the words

`TEXT.md` is every word a visitor reads, page by page, written from the running
site by `node tools/v6-text.mjs`. After he edits it,

```
node tools/v6-text.mjs --diff
```

prints each change with the old words, the new words, and every file and line
that holds the old ones (many sentences live in two or three places). Put them
in, run `node tools/v6-noscript.mjs` for the plain record in `index.html`, and
`--diff` again: it should say 0 changes. Without `--force` the tool never
writes over an edited `TEXT.md`. Part 4, his own page, is changed in
`private/about-me.json` and then locked again (above). `TEXT.md` and `CONTENT.md` are
his working notes and may hold words of that page, so git ignores both.

## Where things live

| Path | What |
| --- | --- |
| `index.html` | the shell, the HUD, the variation bar, the panel and card markup, the no-script record |
| `assets/css/v6.css` | font face, the frame, plates, marker, HUD, panel, card, phone layout, print |
| `assets/css/<scene>.css` | each scene's overlay styles |
| `assets/js/engine.js` | the renderer, stage, scenes, loop and input |
| `assets/js/palette.js`, `data.js` | every colour the art may use; the facts |
| `assets/js/font.js`, `assets/fonts/crease.woff2` | the Crease pixel font, canvas and HTML |
| `assets/js/leo.js` | the character |
| `assets/js/fx.js`, `hot.js`, `icons.js` | ambient life; points of interaction and cursors; the entry icons |
| `assets/js/world-pond.js`, `archive-*.js` | the pond (with the warming hut) and the three archives |
| `assets/js/journey.js`, `assets/css/journey.css` | the shell space, the microscope and the ocean share, and the loader (`GROUPS`) that fetches their files when they are needed |
| `assets/js/space*.js` | space, one file per place; `BUILD.md`, "Round seven", lists them |
| `assets/js/micro*.js`, `dive*.js`, `night*.js`, `secrets.js` | round eight's secrets and the shelf; `BUILD.md`, "Round eight" |
| `notes/` | the research behind them, by round: facts with their sources, the look, Night Shift's rules, the answer lists. Not published |
| `dev/retired/` | the Trail and the Kit, taken off on 2026-12-27, and round six's space; nothing loads them |
| `assets/js/games.js`, `assets/css/games.css` | the games' shared frame: windows, bar, scores, input, touch buttons |
| `assets/js/game-run.js`, `game-resurface.js`, `game-icehouse.js`, `game-thinice.js`, `game-butterfly.js` | the five games |
| `assets/js/arcade.js`, `assets/css/arcade.css` | the games room inside the hut |
| `assets/js/look.js`, `assets/css/look.css` | the look editor (the layers are in `leo.js`) |
| `assets/js/page.js`, `content.js`, `assets/css/page.css`, `assets/img/` | the entry page (and the sound credits), the long form of every entry, the photos |
| `assets/js/room-stage.js`, `room-lab.js`, `room-camp.js`, `room-terminal.js` (and their CSS) | the pond's four places (round three); the stage's program (round four) |
| `assets/js/sound.js` | every sound: the player of the recordings and the two pieces, and the sounds made in the page; `dev/sound.html` plays each one |
| `assets/audio/` | the recordings: effects (`fx-*.mp3`), beds (`bed-*.mp3`), the two pieces (`music-*.mp3`), their lists (`sounds.json`, `music.json`) and where each sound came from (`SOURCES.md`) |
| `dev/audio/` | the second Bach recording, for `dev/sound.html` only |
| `assets/js/egg.js`, `me.js`, `me-text.js`, `assets/css/me.css` | the five clicks, the lock, and Leonardo's page (`me-text.js` is written by the lock's tool) |
| `private/` | the words of his page and the answers. Ignored by git, never published |
| `CONTENT.md` | what each entry's page has and still needs, and the stage's music |
| `AUDIO-PLAN.md` | round four's plan: the research, the sounds and pieces, every download |
| `assets/js/main.js` | boot, state and URL, routing, HUD, transitions, `V6.ui` (its header documents the API) |
| `../tools/v6-noscript.mjs` | regenerates the no-script record from `data.js` and `content.js` (his own page is not in it) (`--check` to verify it) |
| `../tools/v6-me-lock.mjs` | locks the words of his page, and checks that they stand nowhere else |
| `../tools/v6-answers.mjs` | the ocean's prompts and answers: from the lists in `notes/` to `dive-answers.js`, `dive.js`, and `KRILLION.md` |
| `../tools/v6-capture.mjs` | drives the page in headless Chrome for screenshots |
| `../tools/v6-smoke.mjs` | every world, archive, game, page, place, push, and the lock, with console errors, requests to other sites, failed sound files and frame times (`--quick`, `--phone`, `--only=rooms,egg`) |
| `../tools/v6-sound-levels.mjs` | renders every sound offline and prints its level (`--synth`: the synthesized versions too) |
| `../tools/v6-audio-build.py`, `../tools/v6-music-build.py` | cut the effects and beds, and the two pieces, from the downloads |

After changing `data.js`, run `node tools/v6-noscript.mjs` so the record and the
page description match it.

## Variations

The pond carries the same character everywhere, Leonardo at about 34 art pixels in six
outfits (`assets/js/leo.js`), the same name, drawn as a title, and the same five
topics: Athletics, Music, Research, Projects, Service. The default is the pond with the
strata, Groton's sky and motion following the system.

**The world** (Home and Topics):

| World | Home | Topics |
| --- | --- | --- |
| **The pond** | A frozen pond at night. He laces his skates on a bench; the mask and stick, the viola case, a notebook, the lantern and a laptop are the menu. The mask sends him on a lap round the net into the butterfly; the other four lead into their places (above). | The same shore with all five labelled; the rink plays its scene and opens the panel, the other four open their places. |

**Archives** (the full record, all 20 entries, filterable by topic):

| Archive | What it is |
| --- | --- |
| **The logbook** | An open book on a desk under a lantern; rows grouped Now, by year, then Before Groton; tabs filter; pages turn. |
| **The strata** | A cut through the ground under the four places: one layer per topic, veins for what lasted, gems for single moments. Choosing one makes him dig it up. |
| **The chest** | An inventory: the chest opens, every entry flies out as its icon into the grid, and a description box reads the hovered one. |

**Sky** is Groton's real hour by default (sunrise and sunset by month), or night,
dusk or day. **Motion off** gives still frames and instant changes everywhere.

Developer previews of the shared parts (not linked from the site) are in `dev/`:
`leo.html` (every outfit and action, and a sprite sheet), `look.html` (every
look option in every outfit), `sound.html` (every sound, each recording beside
its synthesized version, the beds, the pieces with their strokes, both Bach
recordings, the sources), `font.html`, `fx.html`, `hot.html`.

## References

`REFERENCES.md` lists the online pixel art each choice comes from, with the
numbers taken from it: Pedro Medeiros's tutorials and Celeste for the character,
Slynyrd's Pixelblog for walks and idles, Mark Ferrari's colour-cycling scenes for
the ambient life, the classic hockey games for the goalie, pixel fonts people
read (m5x7, monogram) for Crease, and pixel games and pixel résumés online for
the points of interaction. The shell's own choices come from:

- Window frames (BUILD.md, "Shared look"): an outline with the corner pixel
  removed, a highlight on the top and left edges, a shadow on the bottom and
  right, a 1 px drop shadow at (+1, +1): monogram's notch and offset shadow,
  NES.css's one-pixel notch, saint11's UI 9-slice (lines in whole font pixels).
- Toggles are keycaps (saint11's keycap, NES.css): a light rim, a face, a depth
  band. Only the chosen key is lit (the salmon face, pressed one pixel lower);
  the others are quiet plum keys, so the current variation reads at a glance.
- Windows open from their middle in four steps of about 33 ms: RPG Maker MV's
  8-tick open.
- Label plates open in two frames of 50 ms, sit 3 art px from the object with a
  3 x 2 tail, and stay 4 art px inside the screen (02 notes, T7).
- The selection marker breathes one pixel on a two-state cycle, 500 ms a state:
  RPG Maker's cursor pulse done as position.
- Buttons press onto their drop shadow and stay pressed at least 50 ms; Enter
  flashes them for 80 ms (NES.css, 02 notes T13).
- The name in the HUD has a one-pixel outline around every letter so it reads
  over any sky (Cong Xu's legible pixel fonts, 04 notes).
- The Zamboni wipe: Zamboni Mayhem (PICO-8) for the build of the machine (cross
  hubs, a checkered box at the rear, specks of spray), the 05 notes for the wet
  trail that dries in three dither steps; the seat high at the back, as on the
  real machine.
- The Bayer dissolve: the 4 x 4 ordered dither, 8 steps over 320 ms.
