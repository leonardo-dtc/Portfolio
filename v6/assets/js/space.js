'use strict';
/* v6 · space.js: the way up from the moon over the pond. An easter egg.
   Round six built it; round seven (Leonardo, 2026-12-27) rebuilt how it is
   moved through: "Instead of labels at the bottom, make it so moving around
   requires hovering and clicking, but there is always an option to return
   home", a surface or an atmosphere for the Moon and every planet, a film
   between every two places, the Tesseract, and the Voyagers.

   One scene, 'space', with a place for each spot on the map
   (V6.state.place, #space/<place>). This file holds its map and its words;
   the shell the places share is journey.js (round eight lifted it out, and the
   contract of a place, a spot and a film is in its header). Each place is a
   file of its own that registers itself here, fetched when somebody is about
   to go up (V6.load('space')).

     pond > earth > moon            space-earth.js, space-moon.js
            earth > solar           space-solar.js
                    solar > mercury venus mars jupiter saturn uranus neptune
                    solar > galaxy  space-galaxy.js
                            galaxy > hole > tesseract > pond
                            galaxy > solar (the star cluster)

   THE WORDS a visitor reads are all in W0 (V6.space.words), so TEXT.md can
   list them; a place takes its words from there and adds none of its own. The
   facts were checked on 2026-12-27 (REFERENCES.md, "Round seven: space").

   V6.space                 what V6.journey gives (journey.js), and
     art, astronaut, helmet, ship, lander   space-art.js, space-suit.js, space-ship.js */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.journey) return;
  const N = V6.space = V6.space || {};

  /* --------------------------------------------------------------- words */
  const SHIP = 'My ship';
  const W0 = {
    title: 'Space',
    moonButton: 'The moon',                                    // the button on the pond (read out, not shown)
    click: 'Click to', tap: 'Tap again to', tapNow: 'Tap to',  // the last line of a card: a mouse, a finger where the second tap travels, a finger
    earth: { title: 'Earth', line: 'Drag the globe to turn it, and pick a star to see what it does.', spots: {
      sun: { title: 'Sun', line: 'Its light takes about eight minutes to get here.', act: 'see the solar system' },
      moon: { title: 'Moon', line: 'It\'s 384,000 km (239,000 miles) away and takes 27.3 days to go around us.', act: 'land on it' },
      beijing: { act: 'wake the dragon' },                     // the stars' names and lines are in data.js (regions)
      ontario: { act: 'find the goose' },
      florida: { act: 'feed the alligator' },
      groton: { act: 'go back to the pond' },
      me: { title: 'Me', act: 'spin me' }
    } },
    solar: { title: 'Solar system', line: 'Pick a planet and I\'ll go there. The band of light leads out to the galaxy.', spots: {
      sun: { title: 'Sun', line: 'You could line up about 109 Earths across it.', act: 'set off a flare' },
      mercury: { title: 'Mercury', line: 'A year there is 88 days, but you\'d wait 176 days from one noon to the next.', act: 'land there' },
      venus: { title: 'Venus', line: 'It turns backward, and so slowly that one turn (243 days) outlasts a year (225).', act: 'land there' },
      earth: { title: 'Earth', line: 'Third from the Sun, and where the pond is.', act: 'go back' },
      mars: { title: 'Mars', line: 'It\'s about half as wide as Earth, and a year there takes 687 days.', act: 'land there' },
      jupiter: { title: 'Jupiter', line: 'It\'s eleven times as wide as Earth and still turns once every 9.9 hours.', act: 'fly into the clouds' },
      saturn: { title: 'Saturn', line: 'Without the rings it\'s about nine times as wide as Earth, and a year is 29 of ours.', act: 'fly to the rings' },
      uranus: { title: 'Uranus', line: 'It turns on its side and takes 84 of our years to go around the Sun.', act: 'fly into the clouds' },
      neptune: { title: 'Neptune', line: 'A year there is 165 of ours, so I\'d never turn one.', act: 'fly into the clouds' },
      galaxy: { title: 'Milky Way', line: 'That band of light is our own galaxy, seen from the inside.', act: 'jump out of it' },
      voyager1: { title: 'Voyager 1', line: 'It left on September 5, 1977, and no spacecraft has gone farther.', act: 'send it a signal' },
      voyager2: { title: 'Voyager 2', line: 'It left on August 20, 1977, and is the only spacecraft to visit Uranus and Neptune.', act: 'play its golden record' }
    },
      signal: 'The signal needs about a day to get there.',
      recordTitle: 'Golden Record',
      record: 'Voyager 2 carries greetings in 55 languages, 115 images, and 90 minutes of music, three pieces of it by Bach.' },
    galaxy: { title: 'Milky Way', line: 'The black hole is in the middle, and our Sun is about halfway out, in the star cluster.', spots: {
      hole: { title: 'Black hole', line: 'This is Sagittarius A*, and it has as much mass as 4 million Suns.', act: 'go closer' },
      cluster: { title: 'Star cluster', line: 'Our Sun is in here somewhere, about 26,000 light-years from the middle.', act: 'jump back to the solar system' }
    } },
    hole: { title: 'Black hole', line: 'Sagittarius A*, at the center of the Milky Way.', spots: {
      hole: { title: 'The horizon', line: 'Past this line, not even light comes back.', act: 'fall in' }
    } },
    tesseract: { title: 'Tesseract', line: 'Every moment at the pond is here, side by side. The light at the end leads home.', spots: {
      light: { title: 'The light', line: 'The pond is on the other side of it.', act: 'go home' },
      strand: { title: 'A strand', line: 'There are four, tuned like my viola: C, G, D, and A.', act: 'pluck it' },
      night: { title: 'The pond at night', act: 'knock' },
      dusk: { title: 'The pond at dusk', act: 'knock' },
      day: { title: 'The pond by day', act: 'knock' }
    } },
    moon: { title: 'Moon', line: 'Up here I weigh one sixth of what I do on Earth. The lander takes me back.', spots: {
      ship: { title: 'Lunar lander', line: 'The way back to Earth.', act: 'lift off' },
      me: { title: 'Me', act: 'jump' },
      flag: { title: 'Flag', line: 'With no wind to hold it out, it needs a rod along the top.', act: 'shake it' },
      prints: { title: 'Footprints', line: 'There\'s no wind or rain here, so they could last for millions of years.', act: 'light them up' },
      earth: { title: 'Earth', line: 'That\'s home, 384,000 km (239,000 miles) away.', act: 'look up at it' },
      puck: { title: 'Puck', act: 'take a shot' }
    } },
    mercury: { title: 'Mercury', line: 'I landed on the line between day and night. My ship takes me back.', spots: {
      ship: { title: SHIP, line: 'Back to the solar system.', act: 'take off' },
      me: { title: 'Me', act: 'jump' },
      day: { title: 'Day side', line: 'Up to 430 °C (800 °F).', act: 'walk into the light' },
      night: { title: 'Night side', line: 'Down to -180 °C (-290 °F).', act: 'walk into the dark' },
      sun: { title: 'Sun', line: 'From here it looks more than three times as large as it does from Earth.', act: 'set off a flare' }
    } },
    venus: { title: 'Venus', line: 'This is the hottest planet, and the air presses about 93 times as hard as on Earth.', spots: {
      ship: { title: SHIP, line: 'It\'s 467 °C (872 °F) out here, so I probably shouldn\'t stay long.', act: 'take off' },
      me: { title: 'Me', act: 'open the umbrella' },
      rain: { title: 'Acid rain', line: 'It falls from clouds of sulfuric acid but dries up before it reaches the ground.', act: 'bring a shower' },
      volcano: { title: 'Volcano', line: 'Venus has thousands of them.', act: 'set it off' }
    } },
    mars: { title: 'Mars', line: 'A day here lasts 24.6 hours, almost like home. My ship takes me back.', spots: {
      ship: { title: SHIP, line: 'Back to the solar system.', act: 'take off' },
      me: { title: 'Me', act: 'jump' },
      rover: { title: 'Rover', act: 'take a ride', off: 'hop off' },
      heli: { title: 'Ingenuity', line: 'It made the first powered flight on another planet in 2021 and flew 72 times in all.', act: 'fly it' },
      devil: { title: 'Dust devil', act: 'step into it' },
      sun: { title: 'Sun', line: 'Sunsets here look blue because of the fine dust in the air.', act: 'watch it set' }
    } },
    jupiter: { title: 'Jupiter', line: 'There\'s no ground here, only clouds, so a balloon is holding me up.', spots: {
      ship: { title: SHIP, line: 'Back to the solar system.', act: 'take off' },
      up: { title: 'The band above', line: 'Bands next to each other blow in opposite directions.', act: 'rise into it' },
      down: { title: 'The band below', line: 'This one blows the opposite way from the one above it.', act: 'sink into it' },
      storm: { title: 'Great Red Spot', line: 'It\'s one storm, and it\'s bigger than Earth.', act: 'ride around it' },
      cloud: { title: 'Storm cloud', line: 'Jupiter has lightning too.', act: 'set it off' },
      me: { title: 'Me', act: 'wave' }
    } },
    saturn: { title: 'Saturn', line: 'I\'m standing in the rings, because Saturn itself has no ground.', spots: {
      ship: { title: SHIP, line: 'Back to the solar system.', act: 'take off' },
      me: { title: 'Me', act: 'spin' },
      ice: { title: 'Ring ice', line: 'The rings are billions of pieces of ice and rock, from dust to the size of a house.', act: 'jump to it' },
      saturn: { title: 'Saturn', line: 'It\'s less dense than water, and no other planet is.' },
      rings: { title: 'The rings', line: 'The main ones are only about 10 meters (30 feet) thick.', act: 'pluck them' }
    } },
    uranus: { title: 'Uranus', line: 'It turns on its side, so I\'m sideways too.', spots: {
      ship: { title: SHIP, line: 'Back to the solar system.', act: 'take off' },
      me: { title: 'Me', act: 'roll' },
      cloud: { title: 'Cloud', line: 'It has hydrogen sulfide in it, the gas that makes rotten eggs smell.', act: 'open my visor' },
      sun: { title: 'Sun', line: 'Winter lasts 21 years here, and half of the planet spends it in the dark.', act: 'wait it out' }
    } },
    neptune: { title: 'Neptune', line: 'This is the windiest planet, with gusts past 2,000 km/h (1,200 mph).', spots: {
      ship: { title: SHIP, line: 'Back to the solar system.', act: 'take off' },
      me: { title: 'Me', act: 'let out the line' },
      diamond: { title: 'Diamonds', line: 'Experiments suggest they form deep inside Neptune and sink, so I brought my glove.', act: 'catch some' },
      sun: { title: 'Sun', line: 'Its light takes 4 hours to get here.', act: 'make it shine' }
    } }
  };
  const PLACES = ['earth', 'moon', 'solar', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'galaxy', 'hole', 'tesseract'];

  V6.journey('space', {
    object: N, words: W0, places: PLACES, first: 'earth', gate: 'moon', from: 'pond', bed: 'amb.space',
    alias: { cluster: 'solar' },                                             // round six's star cluster
    keep: ['me', 'hole', 'cluster'],                                         // no card lies over him, or over the two in the galaxy
    blank: (g, t) => N.art.sky(g.W, g.H).draw(g, t),
    api: { astronaut: o => N.astronaut(o) }
  });
})();
