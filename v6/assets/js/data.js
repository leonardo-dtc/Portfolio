'use strict';
/* v6 · data.js: the person, the five topics, the record of 20 entries, the
   places on the globe, and his teams. The words are his own, from the text he
   sent on December 30, 2026 (parts 1 to 3 of it), sentence for sentence.
   Nothing here is invented: if he did not write it, it is not here. */
(function () {
  const V6 = window.V6 = window.V6 || {};

  const person = {
    name: 'Leonardo Carvalho',
    intro: 'Groton School, Class of 2028.', // his first line
    more: 'I’m a student-athlete with a broad range of interests. Alongside hockey and music, I research drug safety and rehabilitation, founded a student-led music nonprofit, and build software and other projects with friends.', // his second line; both together are the page's description
    updated: 'December 2026',
    /* hockey measurables: drawn into the goalie, never printed as stats on a landing */
    goalie: { style: 'Butterfly', catches: 'left', number: 1 } // "Style: Butterfly", "Catches: Left", "Number: #1 in 2026-27"
  };

  /* colour is the topic accent (see palette.js); line is his own sentence. The
     keys (rink, build, shared) are the site's inner names and stay in the
     links; the names a visitor reads are Athletics, Projects and Service. */
  const topics = [
    { key: 'rink', name: 'Athletics', icon: 'mask', line: 'In the net, my style is built around reading the play, positioning, reflexes, and skating. I also row in the spring and run cross country in the fall.' },
    { key: 'music', name: 'Music', icon: 'viola', line: 'On the viola, I read music not just to play the notes, but to tell the story behind them.' },
    { key: 'research', name: 'Research', icon: 'knee', line: 'My research explores how the human body can fail and how engineering and medicine can help it recover.' },
    { key: 'build', name: 'Projects', icon: 'bubble', line: 'I love turning ideas into real projects, especially when I can build them with other people.' },
    { key: 'shared', name: 'Service', icon: 'heart', line: 'Outside of school, I’ve spent lots of time giving back to the community.' }
  ];

  /* y0 / y1 are decimal years for timelines; y1 null = a single moment, 'now' = ongoing.
     place: only where a page states it ('groton', 'florida').
     slug: the entry's name in links (#archive:genuvalens, #log/genuvalens); stable:
     a slug that changes goes into MOVED below, so its old address still works.
     note: his short line. *...* in it is a title in italics: note itself is plain
     for the lists, noteRich keeps the marks for the page and the record. */
  const entries = [
    { slug: 'groton-hockey', t: 'Groton School Boys’ Varsity, goaltender', d: 'rink', when: '2025 to Present', y0: 2025.7, y1: 'now', icon: 'mask', place: 'groton',
      note: 'Varsity goaltender for the 2026-27 season, wearing #1.' },
    { slug: 'chamber-orchestra', t: 'Groton School Chamber Orchestra, principal violist', d: 'music', when: '2025 to Present', y0: 2025.7, y1: 'now', icon: 'viola', place: 'groton',
      note: '' },
    { slug: 'select-chamber', t: 'Select Chamber, viola', d: 'music', when: '2025 to Present', y0: 2025.7, y1: 'now', icon: 'note',
      note: '' },
    { slug: 'loquar', t: 'Loquar, a language-learning web app', d: 'build', when: 'In development', y0: 2026.1, y1: 'now', icon: 'bubble',
      note: 'Co-founder and CTO.' },
    { slug: 'daedalus', t: 'Daedalus, a cooperative survival-horror game', d: 'build', when: 'In early development', y0: 2026.3, y1: 'now', icon: 'maze',
      note: 'A labyrinth that changes while you are in it. A design document with two endings, in early development.' },
    { slug: 'freecode', t: 'FreeCode Juniors', d: 'shared', when: 'Since June 2026', y0: 2026.45, y1: 'now', icon: 'book',
      note: 'Free coding classes for children with limited access.' },
    { slug: 'aducanumab', t: 'Aducanumab’s post-marketing record', d: 'research', when: '2026, published', y0: 2026.83, y1: null, icon: 'pill', // published October 30, 2026
      note: 'I analyzed 486 FDA adverse-event reports for aducanumab from 2016 to 2024. The paper is published in *Scholarly Review Journal*; I was a finalist for the American Academy of Neurology Neuroscience Research Prize, and the winner will be announced in January 2027.' },
    { slug: 'genuvalens', t: 'Genuvalens, an assist-as-needed knee exoskeleton', d: 'research', when: 'Summer 2026', y0: 2026.55, y1: null, icon: 'knee',
      note: 'An assist-as-needed knee exoskeleton for ACL-reconstruction rehabilitation, so far a design and a simulation developed with guidance from Georgia Tech’s EPIC Lab. Building a physical one is a plan for the future.' },
    { slug: 'arrangement', t: 'Arrangement', d: 'music', when: '2025 to 2026', y0: 2025.3, y1: 2026.8, icon: 'sheet',
      note: 'An arrangement for string quartet.' },
    { slug: 'maqupellas', t: 'Maqupellas, baritone', d: 'music', when: '2026', y0: 2026.42, y1: null, icon: 'note',
      note: 'Baritone vocalist in Groton’s student a cappella group.' },
    { slug: 'crew-and-cross-country', t: 'Groton Varsity Crew and Varsity Cross Country', d: 'rink', when: '2026', y0: 2026.3, y1: null, icon: 'oar', place: 'groton',
      note: '' },
    { slug: 'congressional-award', t: 'Congressional Award', d: 'shared', when: 'In progress', y0: 2026.6, y1: null, icon: 'medal',
      note: 'Bronze received. Silver in progress.' },
    { slug: 'carnegie-hall', t: 'Carnegie Hall, Weill Recital Hall, violin', d: 'music', when: 'November 2025', y0: 2025.85, y1: null, icon: 'viola',
      note: '' },
    { slug: 'prep-hockey', t: 'Prep teams, showcases, and camps', d: 'rink', when: '2025 to 2026', y0: 2025.0, y1: 2026.8, icon: 'puck',
      note: '' },
    { slug: 'imagina', t: 'Imagina Children’s Foundation', d: 'shared', when: '2025 to Present', y0: 2025.2, y1: 'now', icon: 'heart',
      note: '' },
    { slug: 'ocapex', t: 'OCAPEX, a student-led music nonprofit', d: 'shared', when: '2022 to Present', y0: 2022.0, y1: 'now', icon: 'note', place: 'florida',
      note: 'Founder and president since 2022. A student-led 501(c)(3) music nonprofit founded in South Florida and now active in Massachusetts.' },
    { slug: 'robotics', t: 'Robotics and engineering', d: 'build', when: '2021 to 2025', y0: 2021.0, y1: 2025.3, icon: 'robot',
      note: 'FRC and FTC robots, in Java; the FRC team reached the state championship.' }, // his title and his short line for the robots, in one
    { slug: 'florida-youth-orchestra', t: 'Florida Youth Orchestra', d: 'music', when: '2020 to 2024', y0: 2020.0, y1: 2024.6, icon: 'viola', place: 'florida',
      note: '' },
    { slug: 'competitions', t: 'Competitions and festivals', d: 'music', when: '2019 to 2025', y0: 2019.0, y1: 2025.9, icon: 'medal',
      note: '' },
    { slug: 'team-history', t: 'Team history', d: 'rink', when: '2014 to 2024', y0: 2014.0, y1: 2024.6, icon: 'skate',
      note: 'House league, Ontario (from 2014); Heartland Dragons, Mississauga (2016); Brampton 45s AAA (2017 to 2018); Florida Alliance AAA (2019 to 2021); NJ Rockets AAA (2022 to 2023); Palm Beach Breakers U16 AA (2024).' }
  ];
  entries.forEach((e, i) => { e.i = i; e.noteRich = e.note; e.note = e.note.replace(/\*([^*]+)\*/g, '$1'); });

  /* pages with an address that are not entries of the record: no topic, no place
     in the archive, the lists or the count. The sound credits: the licences ask
     that they stay reachable, so every page links them at its foot. */
  const extra = [
    { slug: 'credits', t: 'Sound credits', d: null, when: '', icon: 'note', note: 'Night Shift is my thank-you to Scott Cawthon, whose Five Nights at Freddy\'s gave me the idea. The four who come in the night are my own, and the four plush toys on the mantel are his characters. Apart from the honk of the bear\'s nose, the recordings I used are in this list, and the game isn\'t connected with him or his games.', noteRich: 'Night Shift is my thank-you to Scott Cawthon, whose Five Nights at Freddy\'s gave me the idea. The four who come in the night are my own, and the four plush toys on the mantel are his characters. Apart from the honk of the bear\'s nose, the recordings I used are in this list, and the game isn\'t connected with him or his games.' }
  ];
  const pages = entries.concat(extra);
  pages.forEach((e, i) => { e.i = i; });

  /* old addresses: a slug that moved, and the numbers of the first links (the
     order of the 25 entries then) */
  const MOVED = {
    'vivaldi-summer': 'arrangement', 'phantom-quartet': 'arrangement', 'music-video': 'maqupellas', 'amora-quartet': 'select-chamber',
    'crew-and-soccer': 'crew-and-cross-country', rocketry: 'robotics', 'this-site': 'credits'
  };
  const FIRST = ['groton-hockey', 'chamber-orchestra', 'amora-quartet', 'loquar', 'daedalus', 'freecode', 'aducanumab', 'genuvalens', 'vivaldi-summer',
    'phantom-quartet', 'music-video', 'ap-cs-games', 'composite-index', 'this-site', 'crew-and-soccer', 'congressional-award', 'carnegie-hall',
    'prep-hockey', 'imagina', 'rocketry', 'ocapex', 'robotics', 'florida-youth-orchestra', 'competitions', 'team-history'];
  /** the index in pages of a name from a link (a slug, an old slug, an old number), or null */
  function find(v) {
    const was = /^\d+$/.test(v) ? FIRST[+v] : v, now = Object.prototype.hasOwnProperty.call(MOVED, was) ? MOVED[was] : was;
    const e = pages.find(x => x.slug === now);
    return e ? e.i : null;
  }

  /* the stars on the globe, and the strip over the strata archive. Each line says only
     what his public pages say; Beijing's is about its dragon (space-creatures.js).
     from: the year a place starts along the strata, from the public entries (Ontario
     and South Florida from Team history, Groton from the hockey and the orchestra) */
  const regions = [
    { key: 'beijing', name: 'Beijing', line: 'There\'s a small red dragon asleep in this star.' },
    { key: 'ontario', name: 'Ontario', line: 'I started playing hockey here in 2014.', from: 2014 },
    { key: 'florida', name: 'South Florida', line: 'I founded OCAPEX here in 2022.', from: 2019 },
    { key: 'groton', name: 'Groton', line: 'This is where I go to school.', from: 2025 }
  ];
  /* his teams (Team history), for signposts along the Trail (dev/retired); nothing on the site reads them now */
  const teams = [
    { name: 'Heartland Dragons, Mississauga', when: '2016', y: 2016, region: 'ontario' },
    { name: 'Brampton 45s AAA', when: '2017 to 2018', y: 2017, region: 'ontario' },
    { name: 'Florida Alliance AAA', when: '2019 to 2021', y: 2019, region: 'florida' },
    { name: 'NJ Rockets AAA', when: '2022 to 2023', y: 2022, region: null }, // a New Jersey team: no region claims it
    { name: 'Palm Beach Breakers U16 AA', when: '2024', y: 2024, region: 'florida' }
  ];

  /* "now" as a decimal year, for timelines */
  const d = new Date();
  const NOW = d.getFullYear() + (d - new Date(d.getFullYear(), 0, 1)) / (365.25 * 864e5);

  V6.data = {
    person, topics, entries, pages, find, regions, teams, NOW,
    topic: key => topics.find(t => t.key === key) || null,
    byTopic: key => entries.filter(e => e.d === key),
    end: e => (e.y1 === 'now' ? NOW : e.y1 === null ? e.y0 : e.y1)
  };
})();
