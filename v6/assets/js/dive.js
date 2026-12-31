'use strict';
/* v6 · dive.js: under the ice. A hidden journey (round eight, Leonardo,
   2026-12-28: "make it like an ocean almost, with animals and stuff, but make it
   a krillion.io reference with seven prompts and answers"). Knock on the same
   spot of the pond until it cracks, and he falls through into an ocean 10,935
   meters deep.

   THE DIVE is a nod to krillion.io (studied live on 2026-12-28; its rules, not
   its art, its name or its lists), and says so where all the answers are:
   seven prompts, 25 seconds each, one answer to each, and the rarer the answer
   the deeper it takes you. Ours sinks his small submarine PER meters a point,
   past the animals that live at each depth, and says how far he came. Anyone
   who would rather not type can just look around.

   One scene, 'dive', one place, 'water' (#dive/water); journey.js is the shell.
   This file holds the numbers, the depth scale and the words. The rest is
   fetched when somebody knocks (V6.load('dive')):
     dive-water.js     the water, the light, the ice from below, the walls and the floor
     dive-animals.js   the animals from the ice to 200 m      dive-dusk.js     200 to 1,000 m
     dive-deep.js      1,000 to 4,000 m                       dive-abyss.js    4,000 to 6,000 m
     dive-trench.js    and below
     dive-answers.js   the ten lists of answers and their tiers (written by tools/v6-answers.mjs from KRILLION.md)
     dive-game.js      seven of the ten prompts: the draw, the matching, the clock, the windows, all the answers
     dive-scene.js     the place: him in the submarine, the camera, the films, all of it together

   THE DEPTH SCALE. The real ocean is nearly all dark: at one scale the sunlit
   part would be two hundredths of the way. So the picture gives the top more
   room: STOPS pairs a depth in meters with a row of the world (art px from the
   underside of the ice), straight lines between. The numbers on the ruler are
   true; only their spacing is not even.
     y(m) -> row        m(row) -> meters */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.journey) return;
  const N = V6.dive = V6.dive || {};
  N.FLOOR = 10935;                 // the Challenger Deep, meters (give or take 6: REFERENCES.md)
  N.PER = 25;                      // meters a point
  N.CLOCK = 25;                    // seconds a prompt
  N.STOPS = [[0, 0], [200, 240], [1000, 760], [4000, 1460], [6000, 1900], [10935, 2600]];
  N.y = m => { const S = N.STOPS; let i = 1; while (i < S.length - 1 && m > S[i][0]) i++; const a = S[i - 1], b = S[i]; return a[1] + (m - a[0]) / (b[0] - a[0]) * (b[1] - a[1]); };
  N.m = y => { const S = N.STOPS; let i = 1; while (i < S.length - 1 && y > S[i][1]) i++; const a = S[i - 1], b = S[i]; return a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]); };

  const W0 = {
    title: 'Under the ice',
    click: 'Click to', tap: 'Tap again to', tapNow: 'Tap to',
    ice: 'The ice',                                                   // the thin spot's button on the pond (read out, not shown)
    knocks: ['The ice cracks.', 'The crack is growing.', 'It\'s about to give.', 'I fell through.'],   // read out, not shown
    water: { title: 'Under the ice', line: 'It was supposed to be a pond.',
      /* a card: its title, a line, and "Click to interact", the same for all of them but the hole, which leads home. `more` takes the line's place once it
         has been clicked (by a finger, whose first tap opens the card, at the second one) */
      spots: {
        me: { title: 'Me', line: 'I fell in.', act: 'interact' },
        krill: { title: 'A krill', line: 'I\'m a krill, 6 cm (2.4 in) long, and when I\'m scared I shoot off backward.', act: 'interact', more: 'Thousands of us can fit in one cubic meter of water.' },
        up: { title: 'The hole', line: 'The way home.', act: 'go home' },
        rise: { title: 'Up' }, sink: { title: 'Down' },
        /* sunlight, 0 to 200 m */
        seal: { title: 'Weddell seal', line: 'It gnaws at the ice with its teeth to keep its breathing hole open.', act: 'interact', more: 'It can hold its breath for up to 96 minutes.' },
        puffer: { title: 'Porcupinefish', line: 'When it\'s scared, it swallows water until its spines stand up.', act: 'interact' },
        turtle: { title: 'Leatherback sea turtle', line: 'It eats jellyfish and can hold its breath for up to 85 minutes.', act: 'interact' },
        mane: { title: 'Lion\'s mane jelly', line: 'It has eight bunches of tentacles, with about 150 in each.', act: 'interact', more: 'It gets above the fish, spreads its tentacles, and sinks.' },
        angel: { title: 'Sea angel', line: 'It\'s a slug with wings, and it eats almost nothing but sea butterflies.', act: 'interact' },
        narwhal: { title: 'Narwhal', line: 'The tusk is actually a tooth, and it can grow to 3 m (9.8 ft) long.', act: 'interact', more: 'It finds its food by sound, and cracks in the ice too.' },
        blue: { title: 'Blue whale', line: 'On a dive, its heart can slow to two beats a minute.', act: 'interact', more: 'It can eat 16 tons of krill in a day. The krill would like to wait over here.' },
        /* twilight, 200 to 1,000 m */
        firefly: { title: 'Firefly squid', line: 'Its lights can flash together or take turns in patterns.', act: 'interact' },
        hatchet: { title: 'Hatchetfish', line: 'Lights on its belly match the glow from above, which hides its shadow.', act: 'interact' },
        strawberry: { title: 'Strawberry squid', line: 'Its big eye looks up for shadows, and the small one looks down for flashes.', act: 'interact' },
        barreleye: { title: 'Barreleye', line: 'Its head is see-through, and the eyes inside can turn from up to forward.', act: 'interact' },
        comb: { title: 'Bloody-belly comb jelly', line: 'Its red stomach hides the glow of whatever it just ate.', act: 'interact' },
        vampire: { title: 'Vampire squid', line: 'It has no ink, so it turns its cloak inside out and glows instead.', act: 'interact', more: 'Despite the name, it doesn\'t hunt. It eats marine snow.' },
        /* midnight, 1,000 to 4,000 m */
        yeti: { title: 'Yeti crabs', line: 'They grow bacteria on their claws, wave them in the flow, and eat what grows.', act: 'interact' },
        crown: { title: 'Deep-sea crown jelly', line: 'Its blue flashes may call in something big enough to scare off an attacker.', act: 'interact' },
        gulper: { title: 'Gulper eel', line: 'Its mouth opens into a huge pouch, but it mostly eats shrimp and their relatives.', act: 'interact' },
        beaked: { title: 'Cuvier\'s beaked whale', line: 'No other mammal is known to dive for longer. Its record is 3 hours 42 minutes.', act: 'interact' },
        tubeworm: { title: 'Giant tubeworms', line: 'They don\'t eat, because bacteria inside them turn vent chemicals into food.', act: 'interact' },
        vent: { title: 'Hydrothermal vent', line: 'The water here can pass 400 °C (750 °F), and only the pressure keeps it from boiling.', act: 'interact' },
        pearl: { title: 'Pearl octopus', line: 'At a warm spring off California, mothers like her guard their eggs for nearly two years.', act: 'interact' },
        bones: { title: 'A whale fall', line: 'The bones of one whale can feed a neighborhood for decades.', act: 'interact' },
        dumbo: { title: 'Dumbo octopus', line: 'It swims with two fins that look like ears. One was seen at 6,957 m, deeper than any other octopus.', act: 'interact' },
        /* the abyss, 4,000 to 6,000 m */
        casper: { title: 'Casper octopus', line: 'It was first seen in 2016 and still doesn\'t have a scientific name.', act: 'interact' },
        tripod: { title: 'Tripod fish', line: 'It stands on three long fin rays, faces the current, and waits for food.', act: 'interact' },
        bigfin: { title: 'Bigfin squid', line: 'Its arms bend like elbows into threads up to 20 times as long as its body.', act: 'interact' },
        cucumber: { title: 'Swimming sea cucumber', line: 'It glows if you touch it, and it leaves its glowing skin behind if you grab it.', act: 'interact' },
        seapig: { title: 'Sea pigs', line: 'They walk on long tube feet that they pump up with water.', act: 'interact' },
        /* the trench, below 6,000 m */
        snailfish: { title: 'Mariana snailfish', line: 'It has soft bones, see-through skin, and no scales, and nothing down here hunts it.', act: 'interact' },
        elpidia: { title: 'Trench sea cucumbers', line: 'It takes them an hour to walk about seven times their own length.', act: 'interact' },
        giant: { title: 'Supergiant amphipod', line: 'The largest amphipod there is, up to 34 cm (13 in) long.', act: 'interact' },
        lily: { title: 'Sea lilies', line: 'They look like flowers, but they\'re animals. Over 1,500 were seen in one meadow.', act: 'interact' },
        xeno: { title: 'Xenophyophore', line: 'This whole thing is one cell, and many are more than 10 cm (4 in) across.', act: 'interact' },
        crumbs: { title: 'Trench amphipods', line: 'At 10,897 m (35,751 ft), baited traps caught 185 of these.', act: 'interact', more: 'They have an enzyme that can turn wood into sugar.' }
      },
      /* lines beside the ruler: [meters, words]. Keep them about 50 rows apart (V6.dive.y) */
      marks: [
        [150, 'Red light ran out near 40 m, so without a lamp a red fish looks black here.'],
        [268, 'Purple algae live here off the Bahamas, among the deepest plant life known.'],
        [1344, 'A leatherback got this deep on her way from the Solomon Islands, a turtle record.'],
        [2500, 'Hydrothermal vents were first seen here, near the Galápagos, in 1977.'],
        [2992, 'The deepest dive by a whale: a Cuvier\'s beaked whale off California.'],
        [3682, 'On average, the ocean is this deep.'],
        [4960, 'The deepest vents known, in the Cayman Trough.'],
        [6500, 'As deep as the submersible Alvin can go. About 99% of the seafloor is above this.'],
        [8336, 'The deepest fish ever filmed: a young snailfish near Japan, in 2022.'],
        [8849, 'Mount Everest would fit above me here, with 2,086 m still to go.'],
        [9533, 'The deepest animals known to live on chemicals: tube worms and clams.'],
        [10935, 'The bottom. Give or take 6 m.']
      ]
    },
    /* the seven prompts, drawn from ten. {n} {m} {a} {b} are filled in: a number, meters, an answer or two */
    game: {
      title: 'How deep can you go?',
      line: 'Name one answer for each prompt, and the rarer the answer, the deeper we sink.',
      need: 'There are seven prompts, and you get 25 seconds for each.',
      start: 'Dive', around: 'Look around',
      count: 'Prompt {n} of 7', field: 'Your answer', go: 'Sink', skip: 'Skip', left: '{n} seconds left',
      asks: {
        sea: 'Name an animal that lives in the sea.',
        hockey: 'Name a hockey player.',
        strings: 'Name an instrument you could find in an orchestra.',
        cell: 'Name a part of a cell.',
        space: 'Name a planet or a moon in our solar system.',
        language: 'Name a language people speak today.',
        composer: 'Name a composer.',
        bone: 'Name a bone or a tendon in the human body.',
        myth: 'Name a god, hero, or monster from Greek myth.',
        code: 'Name a programming language.'
      },
      short: { sea: 'Sea animal', hockey: 'Hockey player', strings: 'Instrument', cell: 'Cell part', space: 'Planet or moon', language: 'Language', composer: 'Composer', bone: 'Bone or tendon', myth: 'Greek myth', code: 'Code language' },
      unknown: 'I don\'t have that one. Try another.',
      /* answers that deserve a reply of their own: the word list is in dive-answers.js (REPLY) */
      replies: {
        latin: 'Nobody grows up speaking Latin anymore, so try a living one.',
        dead: 'Nobody grows up speaking that one anymore, so try a living one.',
        invented: 'Somebody made that one up for a story. Try a real language.',
        fresh: 'That one lives in fresh water. Try one from the sea.',
        bird: 'That one lives over the sea, not in it. Try another.',
        sun: 'The Sun is a star. Try something that goes around it.',
        section: 'That\'s a whole section. Name one instrument in it.',
        me: 'That\'s me. Try somebody else.',
        nerve: 'The funny bone is a nerve. Try a real bone.',
        tooth: 'A tooth isn\'t a bone. Try another.',
        joint: 'That\'s a joint. Name one of the bones that meet there.',
        soft: 'That one isn\'t a bone or a tendon. Try another.',
        many: 'There\'s more than one bone in there. Name one.',
        part: 'That\'s only a part of a bone. Name the whole bone.',
        beast: 'People don\'t have that one. Try a human bone.',
        kraken: 'The kraken is a Norwegian legend. The movies put it in Greece.',
        abroad: 'That one isn\'t from Greek myth. Try another.',
        books: 'That one is from the books. Name somebody from the myths.',
        history: 'That\'s somebody from history. Name somebody from the myths.',
        which: 'Which one? I need a name.',
        frame: 'That one is built with a language. Name the language.',
        muscle: 'That\'s a muscle. Name its tendon and it counts.',
        team: 'That\'s a team. Name somebody who plays for one.',
        boss: 'He runs the NHL, but he never played in it. Name a player.',
        story: 'That\'s a character. Try a real player.'
      },
      empty: 'Type an answer first.',
      /* nearly an answer. {a} and {b} are keys to press */
      mean: 'Did you mean {a}?', either: 'Did you mean {a}, or {b}?',
      enter: 'Press Enter for yes, or keep typing.', enters: 'Press Enter for the first one, or keep typing.',
      typed: 'You typed {a}.',
      points: '+{n} points', sinks: '{m} m deeper',
      /* the six tiers, from the surface down: [what an answer of it is worth, name, line]. dive-game.js and the sound of an answer read the points here */
      tiers: [
        [10, 'Plankton', 'Right, and in very good company.'],
        [15, 'Too Clever', 'It sounds rare, which is why so many people say it.'],
        [30, 'Schooler', 'Not the first thing people say, but they get there.'],
        [60, 'Rare', 'You had to think about that one.'],
        [85, 'Deep Cut', 'Somebody paid attention in class.'],
        [100, 'One in a Krillion', 'Even the krill had to look that up.']
      ],
      ladder: 'The six tiers, from the surface down',                      // read out, not shown
      late: 'Out of time', lateLine: 'The clock ran out, so we stay here.',
      skipped: 'Skipped', skippedLine: 'We stay here for now.',
      /* the One in a Krillion of each prompt: [the answer, a line about it]. Shown with all the answers, never during a dive. tools/v6-answers.mjs writes these from KRILLION.md; a line changed here stays */
      rare: {
        sea: [['Headless chicken monster', 'It\'s a sea cucumber with fins, and it can swim 1,000 m (3,300 ft) up from the sea floor.']],
        hockey: [['Taro Tsujimoto', 'The Buffalo Sabres drafted him in 1974, but their general manager had made him up.']],
        strings: [['Cheese grater', 'Ravel really did write a part for one in an opera. You scrape it with a triangle beater.']],
        cell: [['Nitroplast', 'It takes nitrogen from the air for one kind of alga, and it only got its name in 2024.']],
        space: [['Petit-Prince', 'It\'s an asteroid\'s moon, named for an empress\'s son and for the Little Prince.']],
        language: [['Guugu Yimithirr', 'It gave English the word kangaroo, and it says north or south where we\'d say left or right.']],
        composer: [['William Herschel', 'He wrote 24 symphonies, and then he found Uranus.']],
        bone: [['Os styloideum', 'It\'s an extra wrist bone. A study of 16 NHL players found it in 13 of them.']],
        myth: [['Perdix', 'He invented the saw, so his uncle Daedalus threw him off a temple. He became a partridge.']],
        code: [['HAL/S', 'About 85% of the Space Shuttle\'s software was written in it.']]
      },
      next: 'Next prompt', last: 'See how deep we got',
      end: '{m} m deep', total: '{n} points, {m} m each.', sum: '{n} points.', best: 'Your deepest: {m} m', record: 'Your deepest so far.',
      /* [from this many meters, line], the last that fits */
      zones: [
        [0, 'We\'re still in the sunlight, and the hole is right there.'],
        [200, 'This is the twilight zone, where the last of the light goes.'],
        [1000, 'We made it to the midnight zone. Any light down here is made by something alive.'],
        [4000, 'This is the abyss. It\'s near freezing, and most of the deep seafloor is here.'],
        [6000, 'We\'re in the trench now, and few people have been this deep.'],
        [10935, 'That\'s the bottom. There\'s no more down.']
      ],
      again: 'Dive again', look: 'Look around', home: 'Go up', none: 'No answer',
      /* all the answers, opened from the end of a dive */
      all: 'All the answers', back: 'Back', tabs: 'The ten prompts', spare: 'Not in this dive', before: 'Previous prompt',
      said: 'You said {a}.', passed: 'You skipped this one.', ranOut: 'You ran out of time on this one.', undrawn: 'This one wasn\'t in your dive.',
      find: 'Find an answer', nowhere: 'That one isn\'t in my list.', mine: 'your answer', each: '{n} points', many: '{n} answers',
      nod: 'This game is a nod to {a}.'
    }
  };
  N.words = W0;
  V6.journey('dive', { object: N, words: W0, places: ['water'], first: 'water', gate: 'ice', from: 'pond', bed: 'amb.water' });
})();
