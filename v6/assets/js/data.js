'use strict';
/* v6 · data.js: the person, the five topics, the record of 25 entries, and the
   places on the globe, and his teams. Every visitor-facing string is
   copied from the v5 pages (sources in comments: v5/index.html = home,
   v5/about, v5/resume, v5/hockey, v5/work/*). Nothing here is invented: if a
   page does not say it, it is not here. */
(function () {
  const V6 = window.V6 = window.V6 || {};

  const person = {
    name: 'Leonardo Carvalho',
    intro: 'Goaltender at Groton School, Class of 2028.', // home lede
    more: 'Outside the rink I do research on drug safety and rehabilitation, run a student music nonprofit and build software with friends.', // home lede
    from: ['Beijing', 'Ontario', 'South Florida'], // home "From"
    born: { year: 2009, place: 'Beijing' }, // about: "2009, Beijing"
    story: 'I was born in Beijing and grew up in Ontario and then South Florida, in a house with a Chinese mother and a Brazilian father where three languages were spoken.', // about
    groton: 'Since 2025 I have boarded at Groton School in Massachusetts, where my week moves between the rink, the classroom and rehearsal.', // about
    updated: 'September 2026', // home footer
    /* hockey measurables (v5/hockey): drawn into the goalie, never printed as stats on a landing */
    goalie: { style: 'Butterfly', catches: 'left', number: 1 } // "Style Butterfly", "Catches Left", "Number #1"
  };

  /* colour is the topic accent (see palette.js); line is his own sentence from the pages */
  const topics = [
    { key: 'rink', name: 'Rink', icon: 'mask', line: 'In goal I rely on reading the play early, and on positioning, reflexes and skating rather than size.' }, // home, hockey
    { key: 'music', name: 'Music', icon: 'viola', line: 'On the viola, the part I like is being inside a story and telling it from my own perspective.' }, // home, about
    { key: 'research', name: 'Research', icon: 'knee', line: 'In research, the question I keep coming back to is how the body fails and how it recovers.' }, // home, about
    { key: 'build', name: 'Build', icon: 'bubble', line: 'Loquar and Daedalus are the projects with friends, a language app and a game, and both are still being built. This site I build alone.' }, // home
    { key: 'shared', name: 'Shared', icon: 'heart', line: 'Most of what I make outside class is shared.' } // home, about
  ];

  /* y0 / y1 are decimal years for timelines; y1 null = a single moment, 'now' = ongoing.
     place: only where a page states it ('groton', 'florida').
     slug: the entry's name in links (#archive:genuvalens, #log/genuvalens); stable. */
  const entries = [
    { slug: 'groton-hockey', t: 'Groton School Boys’ Varsity, goaltender', d: 'rink', when: '2025 to now', y0: 2025.7, y1: 'now', icon: 'mask', place: 'groton',
      note: 'Goaltender for the 2026-27 varsity season, wearing #1.' }, // home row; about, hockey
    { slug: 'chamber-orchestra', t: 'Groton School Chamber Orchestra, principal violist', d: 'music', when: '2025 to now', y0: 2025.7, y1: 'now', icon: 'viola', place: 'groton',
      note: '' }, // home row
    { slug: 'amora-quartet', t: 'Amora string quartet, viola', d: 'music', when: '2026 to now', y0: 2026.1, y1: 'now', icon: 'note',
      note: 'Arranging Summer from The Four Seasons for the Amora quartet.' }, // resume, about
    { slug: 'loquar', t: 'Loquar, a language-learning web app', d: 'build', when: 'In development', y0: 2026.1, y1: 'now', icon: 'bubble',
      note: 'Co-founder and CTO. Built with friends.' }, // home card, home line
    { slug: 'daedalus', t: 'Daedalus, a cooperative survival-horror game', d: 'build', when: 'In development', y0: 2026.3, y1: 'now', icon: 'maze',
      note: 'A labyrinth that changes while you are in it. A design document with two endings, in development.' }, // home
    { slug: 'freecode', t: 'FreeCode Juniors, free coding classes', d: 'shared', when: 'Since June 2026', y0: 2026.45, y1: 'now', icon: 'book',
      note: 'Free coding classes for children who do not have access to them.' }, // work/freecode
    { slug: 'aducanumab', t: 'Aducanumab’s post-marketing record', d: 'research', when: '2026, submitted', y0: 2026.3, y1: null, icon: 'pill',
      note: 'I analyzed the 486 FDA adverse-event cases filed for aducanumab from 2016 to 2024. Submitted; publication pending.' }, // resume
    { slug: 'genuvalens', t: 'Genuvalens, a simulated knee exoskeleton', d: 'research', when: 'Summer 2026', y0: 2026.55, y1: null, icon: 'knee',
      note: 'An assist-as-needed knee exoskeleton for ACL-reconstruction rehabilitation, designed and simulated with guidance from Georgia Tech’s EPIC Lab.' }, // work/genuvalens
    { slug: 'vivaldi-summer', t: 'Vivaldi’s Summer, arranged for Amora', d: 'music', when: '2026', y0: 2026.4, y1: null, icon: 'sheet',
      note: 'One season per player; mine is Summer.' }, // home
    { slug: 'phantom-quartet', t: 'The Phantom of the Opera, for string quartet', d: 'music', when: '2026', y0: 2026.25, y1: null, icon: 'sheet',
      note: 'An arrangement for four classmates.' }, // home
    { slug: 'music-video', t: 'A cover with its own music video', d: 'music', when: '2026', y0: 2026.42, y1: null, icon: 'note',
      note: 'A Calculus BC final.' }, // home
    { slug: 'ap-cs-games', t: 'Snake, minesweeper and a dinosaur runner', d: 'build', when: '2026', y0: 2026.2, y1: null, icon: 'snake',
      note: 'Rebuilt from scratch in Python and Java, AP Computer Science.' }, // home
    { slug: 'composite-index', t: 'Ten sports, one composite index', d: 'build', when: '2026', y0: 2026.38, y1: null, icon: 'chart',
      note: 'Five categories, AP Statistics.' }, // home
    { slug: 'this-site', t: 'This site', d: 'build', when: '2026', y0: 2026.7, y1: null, icon: 'heart',
      note: 'This site I build alone.' }, // home
    { slug: 'crew-and-soccer', t: 'Groton Varsity Crew and JV Soccer', d: 'rink', when: '2026', y0: 2026.3, y1: null, icon: 'oar', place: 'groton',
      note: '' }, // home row
    { slug: 'congressional-award', t: 'Congressional Award', d: 'shared', when: 'In progress', y0: 2026.6, y1: null, icon: 'medal',
      note: 'Bronze submitted. Silver in progress.' }, // home
    { slug: 'carnegie-hall', t: 'Carnegie Hall, Weill Recital Hall, violin', d: 'music', when: 'November 2025', y0: 2025.85, y1: null, icon: 'viola',
      note: '' }, // home row
    { slug: 'prep-hockey', t: 'Prep teams, showcases and camps', d: 'rink', when: '2025 to 2026', y0: 2025.0, y1: 2026.6, icon: 'puck',
      note: '' }, // home row
    { slug: 'imagina', t: 'Imagina Children’s Foundation, volunteer', d: 'shared', when: '2025 to now', y0: 2025.2, y1: 'now', icon: 'heart',
      note: '' }, // home row
    { slug: 'rocketry', t: 'An American Rocketry Challenge entry', d: 'build', when: '2025', y0: 2025.3, y1: null, icon: 'rocket',
      note: 'The team did not qualify for nationals.' }, // home
    { slug: 'ocapex', t: 'OCAPEX, a student-led music nonprofit', d: 'shared', when: '2022 to now', y0: 2022.0, y1: 'now', icon: 'note', place: 'florida',
      note: 'Founder, since 2022. A student-led 501(c)(3) music nonprofit in South Florida.' }, // home card, resume
    { slug: 'robotics', t: 'FRC and FTC robots, in Java', d: 'build', when: '2021 to 2025', y0: 2021.0, y1: 2025.0, icon: 'robot',
      note: 'Programmer on both teams; the FRC team reached the state championship.' }, // home
    { slug: 'florida-youth-orchestra', t: 'Florida Youth Orchestra', d: 'music', when: '2020 to 2024', y0: 2020.0, y1: 2024.6, icon: 'viola', place: 'florida',
      note: '' }, // home row
    { slug: 'competitions', t: 'Competitions and festivals', d: 'music', when: '2019 to 2025', y0: 2019.0, y1: 2025.4, icon: 'medal',
      note: '' }, // home row
    { slug: 'team-history', t: 'Team history, Ontario to Florida', d: 'rink', when: '2016 to 2024', y0: 2016.0, y1: 2024.6, icon: 'skate',
      note: 'Heartland Dragons, Mississauga (2016); Brampton 45s AAA (2017 to 2018); Florida Alliance AAA (2019 to 2021); NJ Rockets AAA (2022 to 2023); Palm Beach Breakers U16 AA (2024).' } // resume
  ];
  entries.forEach((e, i) => { e.i = i; });

  /* the pins on the globe: regions in the order he lived in them, with his own
     sentences. "from" only orders them; the 2016 and 2019 boundaries are read off the
     team years, not stated as move dates, so they are never printed. */
  const regions = [
    { key: 'beijing', name: 'Beijing', line: 'I was born in Beijing.', from: 2009 }, // about: "I was born in Beijing", "2009, Beijing"
    { key: 'ontario', name: 'Ontario', line: 'Skating in Ontario and in the crease since 2016.', from: 2016 }, // resume
    { key: 'florida', name: 'South Florida', line: 'I grew up in Ontario and then South Florida.', from: 2019 }, // about (shortened from the story sentence)
    { key: 'groton', name: 'Groton', line: 'Since 2025 I have boarded at Groton School in Massachusetts.', from: 2025 } // about
  ];
  /* his teams, from the résumé, for signposts along the Trail (dev/retired); nothing on the site reads them now */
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
    person, topics, entries, regions, teams, NOW,
    topic: key => topics.find(t => t.key === key) || null,
    byTopic: key => entries.filter(e => e.d === key),
    end: e => (e.y1 === 'now' ? NOW : e.y1 === null ? e.y0 : e.y1)
  };
})();
