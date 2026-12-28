'use strict';
/* v6 · the pixel edition · world-trail.js: World B, the trail. Owner: trail.

   One long side-scrolling world, left to right in the order Leonardo lived in
   the places (V6.data.regions): Beijing, Ontario, South Florida, Groton. He
   starts at the Groton end, now, by a lantern, and you walk him back.

   Contract: v6/BUILD.md. Numbers: REFERENCES.md and the research notes
   (refs/03-ambient.md "B) The trail", refs/05-subjects.md sections 8 to 11,
   refs/02-interaction.md T6 / T20 / T23, refs/01-character.md T11).

   THE WORLD
     Five layers at the parallax of 03 T17 (Slynyrd Pixelblog 23, saint11
     Parallax): sky 0, far 0.25, mid 0.5, ground 1, a rare foreground 1.5.
     The far, mid and ground layers are drawn once as maps of roles (fill,
     lit, deep...) and coloured per sky (03 T19: time of day is a palette
     swap, not a repaint). Each region has its own palette for night, dusk and
     day (03 T20, 05 subject notes). Where two regions meet, every layer
     takes, column by column, the region of the ground in front of it, so the
     border is one line through the far, mid and near layers, crossing
     through a 4 x 4 Bayer dither over 48 world px (03 T19: keys inside the
     40 to 60 px around each boundary); the ground meets in patches. The sky,
     which does not move, dissolves to the next region's when the middle of
     the view crosses, so a camera at rest never holds two skies half and
     half. Far layers are paler and closer to the sky by day, a step lighter
     than the near silhouettes at night (03 T18).
   PLACES (05 subject notes; every light that is yellow or orange in the
     references is the flame ramp)
     Beijing: a grey hutong wall with a tiled coping, a red courtyard gate
       with knockers and a paper diamond, red lanterns on a line, two ginkgo
       trees, a chimney; a pagoda and hills far off; roofs and a pole midway.
     Ontario: a log cabin with chimney smoke, snowy pines in tiers, a frozen
       pond with a net, snowy hills.
     South Florida: palms, a boardwalk with a rope rail over water that
       mirrors the scene (Kingdom Two Crowns, rows wobbling 1 px), a bandshell
       with string lights, fireflies at dusk and night.
     Groton: red brick with cream trim, a chapel tower, lit windows, bare
       trees, a rink barn, lamp posts, snow.
   AMBIENT (03 "B) The trail": at most three systems and one event a region)
     Beijing: lanterns swaying, ginkgo leaves, chimney smoke; magpies.
     Ontario: snow, chimney smoke, ice glints; a gust.
     South Florida: fireflies (dusk, night), light and ripples on the water,
       string lights; palms that lean only in the gusts; a bird gliding.
     Groton: snow, lit windows (one switching every 20 to 40 s), lamp light
       and breath; a rare shooting star.
   POINTS OF INTERACTION
     A signpost for every entry, placed by year along the trail (an entry
     whose data states a place stands inside that region, the rest by year
     only), coloured by topic and carrying the entry's icon; a pennant for
     each team. A post never stands in front of a building: each building
     has a bay of its own between two posts, and posts stay 36 px apart or
     more. Hover or focus: ring and plate (title and when). The marker bobs
     over the post he stands at, or the nearest within 24 px (02 T6). Click
     or Enter: he walks over, reads it and the entry card opens, in trail
     order (in the topics view, that topic's posts in trail order); stepping
     through the card walks him from post to post. Arrow keys and A, D walk
     while held; clicking the path walks there; the place buttons take him
     to a region; a horizontal trackpad swipe pans. The wheel is never used
     for anything else. A second click on the post he is making for opens its
     card at once; he gets there behind it.
   HOW HE MOVES
     His lane is the path, his feet on GY + K.leoY. Everything on the path's
     far side stands on GY .. GY + 2 and is drawn before him; what is nearer
     than he is (the boardwalk's posts, the net out on the ice at GY + 26, the
     foreground) is drawn after him; nothing stands on the lane itself. Up to
     56 px he walks. Further, he runs (RUN: his own cycle, stepped by the
     scene, the planted foot never sliding) and walks the last few px. Further
     than 240 px and out of view, he runs a stride or two, the place dissolves
     into the next one round him (cutTo) and he runs the last strides in; the
     view does the same alone when Tab takes it far (lookTo). When the view
     has gone on without him he comes in from its edge. He reads a post from
     beside it, K.beside px from its middle, on the side he comes from, or on
     the other when a lamp, a tree or the palm stands there.

   Motion off: a still frame, every move snaps (an arrow key steps to the
   next post), hover and focus still work. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.scene || !V6.PAL || !V6.data) return;
  const col = V6.col, bay = V6.bay, hash = V6.hash;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const PAL = V6.PAL;
  const D = V6.data;
  const INK = PAL.ink;

  /* ------------------------------------------------------------- numbers */
  const K = {
    par: { far: 0.25, mid: 0.5, fg: 1.5 },   // 03 T17 (0 / 0.25 / 0.5 / 1 / 1.5)
    band: 48,                    // 03 T19: palette keys inside the 40 to 60 px around each boundary
    path: 9,                     // rows of path below the ground line
    leoY: 6,                     // Leonardo's feet below the ground line
    postY: 2,                    // a post's foot below the ground line
    near: 24,                    // 02 T6: the marker shows within 24 px of a signpost
    walk: 26,                    // px/s while a key is held (03 T17: 24 to 32 px/s)
    clickMax: 40,                // px/s at most for a walk to a click
    // 02 T11: a walk of at most about 1.2 s. Further than run.near he runs, a stride of 20 px
    // planted like his walk (no foot slides), and walks the last few px. Further than run.far
    // and out of view he runs a stride out, the place he leaves dissolves into the place he is
    // going to around him (8 Bayer steps, the shell's 320 ms) and he runs the last strides in
    run: { near: 56, far: 240, stride: 20, end: 8, ms: [50, 66], time: 1.3, out: 1, into: 3, cut: 0.32 },
    read: 0.55,                  // 01 T14: a key pose held 300 to 500 ms before the payoff
    beside: 18,                  // he reads a board from beside it: px from its middle to his
    cam: { lead: 0.1, rate: 3.2 },
    plate: 4.2,                  // s a place's name stays up
    breath: [3.2, 4.0],          // 03 T15: every 3.2 to 4 s in the cold
    prints: { stride: 8, life: 26 },   // 02 T20: footprints in the snow, drying away
    emoteGap: 3                  // 02 T8: at least 3 s between emotes
  };

  /* --------------------------------------------------------- the regions */
  const RK = D.regions.map(r => r.key);                 // beijing, ontario, florida, groton
  const RI = {}; RK.forEach((k, i) => { RI[k] = i; });
  const NR = RK.length;
  const SNOWY = RK.map(k => (k === 'ontario' || k === 'groton') ? 1 : 0);
  function yearRegion(y) { let r = 0; D.regions.forEach((g, i) => { if (y >= g.from) r = i; }); return r; }

  /* --------------------------------------------------------------- themes
     Role colours per region and sky, all from V6.PAL (05 subject notes: hutong
     grey and gate red, snow-blue Ontario, a mauve Florida dusk with
     silhouettes going near black first, Groton brick with cream trim; 03 T20:
     night hue toward blue-violet, value about a quarter of day, snow and ice
     the brightest surfaces, the only warm pixels the lights).
     Layer roles: far [_, fill, lit, light, alt], mid [_, fill, lit, deep, light],
     back, path, alt, fore and wet are [lit, base, shade, deep]. */
  const TH = {
    beijing: {
      night: {
        sky: ['#070712', '#0c0c1d', '#121227', '#171129', '#3b2146', '#66315c'],
        far: ['#2c1d25', '#3d2d40', '#b73b60', '#170f15'], mid: ['#170f15', '#2c1d25', '#0d0d19', '#7b1d4b'],
        back: ['#474a5a', '#343748', '#202131', '#0d0d19'], path: ['#474a5a', '#343748', '#202131', '#0d0d19'],
        alt: ['#474a5a', '#343748', '#202131', '#0d0d19'], fore: ['#343748', '#202131', '#0d0d19', '#070712'],
        wet: ['#343748', '#202131', '#0d0d19', '#070712'],
        wall: ['#0d0d19', '#202131', '#343748', '#474a5a'], tile: ['#070712', '#0d0d19', '#202131', '#343748'],
        red: ['#43102c', '#7b1d4b', '#b73b60', '#dd516d'], lamp: ['#7b1d4b', '#dd516d', '#f9807a', '#fdb5b2', '#fee4e4'], lit: 1,
        leaf: ['#43102c', '#591b38', '#7b1d4b', '#a13763'], bark: ['#170f15', '#2c1d25', '#4a3236'],
        stone: ['#202131', '#343748', '#474a5a'], wood: ['#170f15', '#2f2129', '#4a3236', '#6a4446']
      },
      dusk: {
        sky: ['#3b2146', '#66315c', '#9b4870', '#cc697b', '#e89898', '#f7cbc9'],
        far: ['#9b4870', '#cc697b', '#f9807a', '#66315c'], mid: ['#3b2146', '#66315c', '#2c1d25', '#dd516d'],
        back: ['#8a6b7c', '#634b5c', '#493441', '#2c1d25'], path: ['#8a6b7c', '#634b5c', '#493441', '#2c1d25'],
        alt: ['#8a6b7c', '#634b5c', '#493441', '#2c1d25'], fore: ['#634b5c', '#493441', '#2c1d25', '#170f15'],
        wet: ['#634b5c', '#493441', '#2c1d25', '#170f15'],
        wall: ['#2c1d25', '#493441', '#634b5c', '#8a6b7c'], tile: ['#170f15', '#2c1d25', '#3b2146', '#634b5c'],
        red: ['#43102c', '#7b1d4b', '#b73b60', '#dd516d'], lamp: ['#7b1d4b', '#dd516d', '#f9807a', '#fdb5b2', '#fee4e4'], lit: 1,
        leaf: ['#7b1d4b', '#b73b60', '#dd516d', '#f9807a'], bark: ['#170f15', '#2c1d25', '#4a3236'],
        stone: ['#493441', '#634b5c', '#8a6b7c'], wood: ['#2c1d25', '#4a3236', '#6a4446', '#8a5c58']
      },
      day: {
        sky: ['#71a5ca', '#9cc9de', '#cde7ed', '#e0ecef', '#eef7f8'],
        far: ['#b5c8d1', '#cadae0', '#b5c8d1', '#8e9faf'], mid: ['#8e9faf', '#b5c8d1', '#6d788b', '#8e9faf'],
        back: ['#cadae0', '#b5c8d1', '#8e9faf', '#6d788b'], path: ['#cadae0', '#b5c8d1', '#8e9faf', '#6d788b'],
        alt: ['#cadae0', '#b5c8d1', '#8e9faf', '#6d788b'], fore: ['#b5c8d1', '#8e9faf', '#6d788b', '#545665'],
        wet: ['#b5c8d1', '#8e9faf', '#6d788b', '#545665'],
        wall: ['#474a5a', '#545665', '#6d788b', '#8e9faf'], tile: ['#202131', '#343748', '#474a5a', '#6d788b'],
        red: ['#7b1d4b', '#b73b60', '#dd516d', '#f9807a'], lamp: ['#7b1d4b', '#b73b60', '#dd516d', '#f9807a', '#fdb5b2'], lit: 0,
        leaf: ['#b73b60', '#dd516d', '#f9807a', '#fdb5b2'], bark: ['#2f2129', '#4a3236', '#6a4446'],
        stone: ['#6d788b', '#8e9faf', '#b5c8d1'], wood: ['#4a3236', '#6a4446', '#8a5c58', '#a8766c']
      }
    },
    ontario: {
      night: {
        sky: ['#070712', '#0c0c1d', '#121227', '#181932', '#1d1f3c', '#242746', '#2a2e50'],
        far: ['#1d1f3c', '#474a5a', '#b73b60', '#1d1f3c'], mid: ['#0d0d19', '#474a5a', '#070712', '#7b1d4b'],
        back: ['#8e9faf', '#6d788b', '#545665', '#474a5a'], path: ['#8e9faf', '#6d788b', '#545665', '#474a5a'],
        alt: ['#8e9faf', '#6d788b', '#545665', '#474a5a'], fore: ['#8e9faf', '#6d788b', '#545665', '#474a5a'],
        wet: ['#465d89', '#2a2e50', '#242746', '#1d1f3c'],
        pine: ['#070712', '#0d0d19', '#202131', '#343748'], snow: ['#545665', '#6d788b', '#8e9faf', '#b5c8d1'],
        log: ['#170f15', '#2f2129', '#4a3236', '#6a4446'], stone: ['#202131', '#343748', '#474a5a'],
        glass: ['#7b1d4b', '#dd516d', '#f9807a', '#fdb5b2'], lit: 1, net: ['#7b1d4b', '#b73b60', '#8e9faf']
      },
      dusk: {
        sky: ['#171129', '#3b2146', '#66315c', '#9b4870', '#cc697b', '#e89898'],
        far: ['#66315c', '#9b4870', '#f9807a', '#66315c'], mid: ['#2c1d25', '#8a6b7c', '#170f15', '#dd516d'],
        back: ['#d6b8c0', '#b18f9d', '#8a6b7c', '#634b5c'], path: ['#d6b8c0', '#b18f9d', '#8a6b7c', '#634b5c'],
        alt: ['#d6b8c0', '#b18f9d', '#8a6b7c', '#634b5c'], fore: ['#d6b8c0', '#b18f9d', '#8a6b7c', '#634b5c'],
        wet: ['#cc697b', '#9b4870', '#66315c', '#3b2146'],
        pine: ['#170f15', '#2c1d25', '#3d2d40', '#493441'], snow: ['#634b5c', '#8a6b7c', '#b18f9d', '#d6b8c0'],
        log: ['#170f15', '#2f2129', '#4a3236', '#6a4446'], stone: ['#493441', '#634b5c', '#8a6b7c'],
        glass: ['#7b1d4b', '#dd516d', '#f9807a', '#fdb5b2'], lit: 1, net: ['#7b1d4b', '#b73b60', '#b18f9d']
      },
      day: {
        sky: ['#465d89', '#5680af', '#71a5ca', '#9cc9de', '#cde7ed'],
        far: ['#9cc9de', '#e0ecef', '#9cc9de', '#71a5ca'], mid: ['#465d89', '#cde7ed', '#343748', '#465d89'],
        back: ['#eef7f8', '#e0ecef', '#cadae0', '#b5c8d1'], path: ['#eef7f8', '#e0ecef', '#cadae0', '#b5c8d1'],
        alt: ['#eef7f8', '#e0ecef', '#cadae0', '#b5c8d1'], fore: ['#eef7f8', '#e0ecef', '#cadae0', '#b5c8d1'],
        wet: ['#cde7ed', '#a4dce8', '#9cc9de', '#71a5ca'],
        pine: ['#0d2a24', '#144322', '#235a33', '#357e3b'], snow: ['#b5c8d1', '#cadae0', '#e0ecef', '#eef7f8'],
        log: ['#2f2129', '#4a3236', '#6a4446', '#8a5c58'], stone: ['#545665', '#6d788b', '#8e9faf'],
        glass: ['#202131', '#343748', '#71a5ca', '#cde7ed'], lit: 0, net: ['#7b1d4b', '#b73b60', '#e0ecef']
      }
    },
    florida: {
      night: {
        sky: ['#070712', '#0c0c1d', '#121227', '#171129', '#1d1f3c', '#3e2457'],
        far: ['#121227', '#1d1f3c', '#f9807a', '#121227'], mid: ['#0c0c1d', '#121227', '#070712', '#7b1d4b'],
        back: ['#343748', '#202131', '#0d0d19', '#070712'], path: ['#634b5c', '#493441', '#3d2d40', '#2c1d25'],
        alt: ['#4a3236', '#2f2129', '#170f15', '#0d0d19'], fore: ['#493441', '#3d2d40', '#2c1d25', '#170f15'],
        wet: ['#2a2e50', '#242746', '#1d1f3c', '#121227'],
        trunk: ['#170f15', '#2f2129', '#4a3236'], frond: ['#070712', '#0d2a24', '#033e3b', '#144322'],
        shell: ['#202131', '#343748', '#474a5a', '#545665'], bulb: ['#43102c', '#f9807a', '#fdb5b2'], lit: 1,
        wood: ['#170f15', '#2f2129', '#4a3236', '#6a4446']
      },
      dusk: {
        sky: ['#3b2146', '#493441', '#634b5c', '#8a6b7c', '#b18f9d', '#e89898'],
        far: ['#634b5c', '#8a6b7c', '#f9807a', '#493441'], mid: ['#2c1d25', '#3d2d40', '#170f15', '#dd516d'],
        back: ['#493441', '#3d2d40', '#2c1d25', '#170f15'], path: ['#b18f9d', '#8a6b7c', '#634b5c', '#493441'],
        alt: ['#6a4446', '#4a3236', '#2f2129', '#170f15'], fore: ['#8a6b7c', '#634b5c', '#493441', '#2c1d25'],
        wet: ['#b18f9d', '#9b4870', '#66315c', '#3b2146'],
        trunk: ['#170f15', '#2c1d25', '#3d2d40'], frond: ['#170f15', '#2c1d25', '#3d2d40', '#493441'],
        shell: ['#493441', '#634b5c', '#8a6b7c', '#b18f9d'], bulb: ['#7b1d4b', '#f9807a', '#fdb5b2'], lit: 1,
        wood: ['#170f15', '#2f2129', '#4a3236', '#6a4446']
      },
      day: {
        sky: ['#287099', '#56abca', '#71a5ca', '#a4dce8', '#cde7ed'],
        far: ['#71a5ca', '#9cc9de', '#71a5ca', '#56abca'], mid: ['#0f796e', '#50b39b', '#033e3b', '#0f796e'],
        back: ['#77b868', '#357e3b', '#235a33', '#144322'], path: ['#f7e3cb', '#ebbb9b', '#c9876f', '#a8766c'],
        alt: ['#a8766c', '#8a5c58', '#6a4446', '#4a3236'], fore: ['#ebbb9b', '#c9876f', '#a8766c', '#8a5c58'],
        wet: ['#ade2cc', '#50b39b', '#0f796e', '#033e3b'],
        trunk: ['#6a4446', '#8a5c58', '#a8766c'], frond: ['#144322', '#235a33', '#357e3b', '#77b868'],
        shell: ['#b5c8d1', '#cadae0', '#e0ecef', '#eef7f8'], bulb: ['#8a6b7c', '#b18f9d', '#d6b8c0'], lit: 0,
        wood: ['#4a3236', '#6a4446', '#8a5c58', '#a8766c']
      }
    },
    groton: {
      night: {
        sky: ['#070712', '#0c0c1d', '#121227', '#181932', '#1d1f3c', '#242746'],
        far: ['#181932', '#343748', '#b73b60', '#121227'], mid: ['#0c0c1d', '#202131', '#070712', '#b73b60'],
        back: ['#8e9faf', '#6d788b', '#545665', '#474a5a'], path: ['#8e9faf', '#6d788b', '#545665', '#474a5a'],
        alt: ['#545665', '#474a5a', '#343748', '#202131'], fore: ['#8e9faf', '#6d788b', '#545665', '#474a5a'],
        wet: ['#8e9faf', '#6d788b', '#545665', '#474a5a'],
        brick: ['#170f15', '#2f2129', '#4a3236', '#6a4446'], trim: ['#474a5a', '#545665', '#6d788b', '#8e9faf'],
        roof: ['#0d0d19', '#202131', '#343748'], stone: ['#202131', '#343748', '#474a5a', '#545665'],
        glass: ['#7b1d4b', '#dd516d', '#f9807a', '#fdb5b2'], dark: ['#0d0d19', '#202131'], lit: 1,
        tree: ['#070712', '#170f15', '#2c1d25'], snow: ['#545665', '#6d788b', '#8e9faf', '#b5c8d1'],
        iron: ['#070712', '#0d0d19', '#202131'], wood: ['#170f15', '#2f2129', '#4a3236', '#6a4446']
      },
      dusk: {
        sky: ['#121227', '#171129', '#3b2146', '#66315c', '#9b4870', '#cc697b'],
        far: ['#3b2146', '#66315c', '#f9807a', '#2c1d25'], mid: ['#171129', '#2c1d25', '#0c0c1d', '#dd516d'],
        back: ['#d6b8c0', '#b18f9d', '#8a6b7c', '#634b5c'], path: ['#d6b8c0', '#b18f9d', '#8a6b7c', '#634b5c'],
        alt: ['#634b5c', '#493441', '#3d2d40', '#2c1d25'], fore: ['#d6b8c0', '#b18f9d', '#8a6b7c', '#634b5c'],
        wet: ['#d6b8c0', '#b18f9d', '#8a6b7c', '#634b5c'],
        brick: ['#2f2129', '#4a3236', '#6a4446', '#8a5c58'], trim: ['#8a6b7c', '#b18f9d', '#d6b8c0', '#f3e1e3'],
        roof: ['#170f15', '#2c1d25', '#493441'], stone: ['#2c1d25', '#493441', '#634b5c', '#8a6b7c'],
        glass: ['#7b1d4b', '#dd516d', '#f9807a', '#fdb5b2'], dark: ['#170f15', '#2c1d25'], lit: 1,
        tree: ['#170f15', '#2c1d25', '#3d2d40'], snow: ['#634b5c', '#8a6b7c', '#b18f9d', '#d6b8c0'],
        iron: ['#170f15', '#2c1d25', '#3d2d40'], wood: ['#170f15', '#2f2129', '#4a3236', '#6a4446']
      },
      day: {
        sky: ['#5680af', '#71a5ca', '#9cc9de', '#cde7ed', '#eef7f8'],
        far: ['#9cc9de', '#cde7ed', '#9cc9de', '#8e9faf'], mid: ['#8e9faf', '#cadae0', '#6d788b', '#8e9faf'],
        back: ['#eef7f8', '#e0ecef', '#cadae0', '#b5c8d1'], path: ['#eef7f8', '#e0ecef', '#cadae0', '#b5c8d1'],
        alt: ['#8e9faf', '#6d788b', '#545665', '#474a5a'], fore: ['#eef7f8', '#e0ecef', '#cadae0', '#b5c8d1'],
        wet: ['#eef7f8', '#e0ecef', '#cadae0', '#b5c8d1'],
        brick: ['#4a3236', '#6a4446', '#8a5c58', '#a8766c'], trim: ['#b18f9d', '#d6b8c0', '#f3e1e3', '#f3e1e3'],
        roof: ['#343748', '#474a5a', '#545665'], stone: ['#6d788b', '#8e9faf', '#b5c8d1', '#cadae0'],
        glass: ['#202131', '#343748', '#71a5ca', '#cde7ed'], dark: ['#202131', '#343748'], lit: 0,
        tree: ['#2f2129', '#4a3236', '#6a4446'], snow: ['#b5c8d1', '#cadae0', '#e0ecef', '#eef7f8'],
        iron: ['#0d0d19', '#202131', '#343748'], wood: ['#4a3236', '#6a4446', '#8a5c58', '#a8766c']
      }
    }
  };
  const theme = (r, sky) => TH[RK[r]][sky] || TH[RK[r]].night;

  /* ------------------------------------------------------------- the posts
     One signpost per entry and one pennant per team, placed by year. An entry
     whose data states a place stands in that region; the others by year only
     (data.js: the region boundaries come from the team years and are never
     printed). Teams name themselves on their plates; their card is the team
     history entry, which lists them. */
  const teamEntry = (() => {
    const e = D.entries.find(x => x.note && D.teams.every(tm => x.note.indexOf(tm.name) >= 0));
    return e ? e.i : D.entries.findIndex(x => x.d === 'rink');
  })();
  const POSTS = [];
  D.entries.forEach(e => POSTS.push({
    kind: 'entry', i: e.i, title: e.t, when: e.when, topic: e.d, icon: e.icon, year: e.y0,
    placed: !!e.place, r: e.place && RI[e.place] !== undefined ? RI[e.place] : yearRegion(e.y0)
  }));
  D.teams.forEach((tm, k) => POSTS.push({
    kind: 'team', k, i: teamEntry, title: tm.name, when: tm.when, topic: 'rink', icon: 'puck', year: tm.y,
    placed: !!tm.region, r: tm.region && RI[tm.region] !== undefined ? RI[tm.region] : yearRegion(tm.y)
  }));
  POSTS.sort((a, b) => a.r - b.r || a.year - b.year || (a.kind === b.kind ? a.i - b.i : a.kind === 'entry' ? -1 : 1) || (a.k || 0) - (b.k || 0));
  POSTS.forEach((p, n) => { p.n = n; p.key = 'trail-post-' + n; p.seed = 9100 + n * 7; });

  /* ------------------------------------------------------------ the layout
     World x runs left to right. Each region: a lead of scenery, its posts in
     year order, a tail. A post never stands in front of a building: every
     building has a bay of its own between two posts (its face and CLEAR px
     either side), so the posts gather in small groups between the buildings,
     the region's gap apart at least (36 px at Groton: the boards are 20 px
     wide, and he stands between two of them to read one), a little more where a lamp or a
     tree stands between two boards. The year order along the path is kept.
     Landmarks are placed from the posts they stand beside. */
  const CFG = {
    beijing: { lead: 300, gap: 40, tail: 0 },
    ontario: { lead: 150, gap: 46, tail: 96 },
    florida: { lead: 66, gap: 38, tail: 64 },
    groton: { lead: 80, gap: 36, tail: 0 }
  };
  const CLEAR = 14;                 // a board's middle to a building's face: 10 px of board, 4 of air
  const ROOM = { lamp: 38, tree: 38, palm: 38 };     // the gap when a lamp, a tree or a palm stands between two boards
  /* each building's face either side of its x (the sprite with its outline, from its anchor) */
  const FACE = { rink: [39, 39], chapel: [10, 56], school: [47, 47], dorm: [38, 38], hall: [33, 33], shell: [36, 36] };
  const REG = [];
  const LM = [];                    // landmarks: { kind, x, r, ... }
  let END = 0, LANTERN = 0, START = 0;
  /** what stands between the posts of a region: gaps[k] is the gap before post k,
      { b: a building kind } or { lamp } or { tree } or { palm } */
  function between(key, P) {
    const gaps = [], n = P.length;
    const put = (k, v) => { if (k > 0 && k < n && !gaps[k]) gaps[k] = v; };
    const idx = fn => P.findIndex(fn);
    if (key === 'groton') {
      // the rink barn before the varsity post, the chapel after the chamber orchestra's
      const varsity = idx(p => p.placed && p.topic === 'rink' && p.year < 2026);
      const chamber = idx(p => p.placed && p.topic === 'music');
      put(varsity, { b: 'rink' });
      if (chamber >= 0) put(chamber + 1, { b: 'chapel' });
      // the schoolhouse, a dorm and a hall spread over the posts after them
      const from = Math.max(varsity, chamber) + 1, m = n - from;
      ['school', 'dorm', 'hall'].forEach((b, j) => put(from + Math.round(m * (j + 1) / 4), { b }));
      // in each group of posts, from the last one back: a lamp, then a tree, by turns, in its middle gap
      const groups = [];
      let s = 0;
      for (let k = 1; k <= n; k++) if (k === n || (gaps[k] && gaps[k].b)) { groups.push([s, k - 1]); s = k; }
      groups.reverse().forEach(([a, z], j) => {
        if (z <= a) return;
        put(j === 0 ? z : a + Math.ceil((z - a) / 2), (j & 1) ? { tree: 1 } : { lamp: 1 });
      });
    }
    if (key === 'florida') {
      // the bandshell before OCAPEX, the music nonprofit; a palm further back between two boards
      const oc = idx(p => p.placed && p.topic === 'shared');
      put(oc, { b: 'shell' });
      put(Math.max(1, oc - 2), { palm: 1 });
    }
    return gaps;
  }
  (function layout() {
    let x = 0;
    RK.forEach((key, r) => {
      const cfg = CFG[key] || { lead: 120, gap: 40, tail: 60 };
      const R = { key, r, x0: x, posts: POSTS.filter(p => p.r === r), stand: [] };
      const gaps = between(key, R.posts);
      x += cfg.lead;
      R.posts.forEach((p, k) => {
        const s = k ? gaps[k] : null;
        if (k && s && s.b) {
          const f = FACE[s.b];
          R.stand.push({ kind: s.b, x: x + CLEAR + f[0] });
          x += CLEAR + f[0] + f[1] + CLEAR;
        } else if (k) {
          const w = s ? ROOM[s.lamp ? 'lamp' : s.tree ? 'tree' : 'palm'] : cfg.gap;
          if (s) R.stand.push({ kind: s.lamp ? 'lamp' : s.tree ? 'bare' : 'palm', x: x + (w >> 1) });
          x += w;
        }
        p.x = x;
      });
      x += cfg.tail;
      R.x1 = x;
      REG.push(R);
    });
    const G = REG[RI.groton] || REG[NR - 1];
    const last = G.posts.length ? G.posts[G.posts.length - 1].x : G.x0 + 60;
    LANTERN = last + 36;
    START = LANTERN - 13;
    END = LANTERN + 74;
    G.x1 = END;
  })();
  const BORDERS = REG.slice(0, -1).map(R => R.x1);       // world x of each boundary
  const WX0 = -260, WX1 = END + 340;                      // what is ever drawn

  /* region mix at world x: { a, b, s } (s = 0 .. 1 through the band) */
  const MIX = { a: 0, b: 0, s: 0 };
  function mixAt(wx) {
    for (let k = 0; k < BORDERS.length; k++) {
      const d = wx - BORDERS[k];
      if (d < -K.band / 2) { MIX.a = MIX.b = k; MIX.s = 0; return MIX; }
      if (d < K.band / 2) { MIX.a = k; MIX.b = k + 1; MIX.s = (d + K.band / 2) / K.band; return MIX; }
    }
    MIX.a = MIX.b = NR - 1; MIX.s = 0; return MIX;
  }
  function regionAt(wx) { let r = 0; for (let k = 0; k < BORDERS.length; k++) if (wx >= BORDERS[k]) r = k + 1; return r; }

  /* landmarks, from the layout */
  (function landmarks() {
    const R = k => REG[RI[k]];
    const find = (k, fn) => { const g = R(k); return g ? g.posts.find(fn) : null; };
    const b = R('beijing'), o = R('ontario'), f = R('florida'), g = R('groton');
    if (b) {
      LM.push({ kind: 'bjEnd', x: b.x0 + 2, r: b.r, z: 0 });
      LM.push({ kind: 'bjWall', x: b.x0 + 14, w: 110, r: b.r, z: 0 });
      LM.push({ kind: 'bjGate', x: b.x0 + 142, r: b.r, z: 0 });
      LM.push({ kind: 'bjWall', x: b.x0 + 160, w: b.x1 - b.x0 - 184, r: b.r, z: 0 });
      LM.push({ kind: 'bjHouse', x: b.x0 + 214, r: b.r, z: -1 });
      LM.push({ kind: 'ginkgo', x: b.x0 + 60, r: b.r, z: 1, seed: 1 });
      LM.push({ kind: 'lanterns', x: b.x0 + 172, w: 82, r: b.r, z: 1 });
      LM.push({ kind: 'ginkgo', x: b.x0 + 274, r: b.r, z: 1, seed: 2, small: 1 });
    }
    if (o) {
      const p0 = o.posts[0] ? o.posts[0].x : o.x0 + 150, pz = o.posts.length ? o.posts[o.posts.length - 1].x : p0;
      LM.push({ kind: 'pine', x: o.x0 + 20, h: 40, r: o.r, z: 0, seed: 3 });
      LM.push({ kind: 'pine', x: o.x0 + 40, h: 50, r: o.r, z: 0, seed: 4 });
      LM.push({ kind: 'cabin', x: o.x0 + 86, r: o.r, z: 0 });
      LM.push({ kind: 'pine', x: o.x0 + 128, h: 32, r: o.r, z: 0, seed: 5 });
      LM.push({ kind: 'pond', x: p0 - 34, w: pz - p0 + 104, r: o.r, z: -2 });
      LM.push({ kind: 'net', x: pz + 30, r: o.r, z: 3 });          // out on the ice, nearer than the path: drawn after him
      LM.push({ kind: 'pine', x: o.x1 - 40, h: 46, r: o.r, z: 0, seed: 6 });
      LM.push({ kind: 'pine', x: o.x1 - 22, h: 30, r: o.r, z: 0, seed: 7 });
    }
    if (f) {
      const shell = f.stand.find(s => s.kind === 'shell'), oc = find('florida', p => p.placed && p.topic === 'shared');
      const mid = shell ? shell.x : f.x0 + 170;
      LM.push({ kind: 'palm', x: f.x0 + 14, h: 56, r: f.r, z: 0, lean: 1, seed: 1 });
      LM.push({ kind: 'palm', x: f.x0 + 38, h: 42, r: f.r, z: 0, lean: -1, seed: 2 });
      LM.push({ kind: 'shell', x: mid, r: f.r, z: 0 });
      f.stand.filter(s => s.kind === 'palm').forEach((s, k) => LM.push({ kind: 'palm', x: s.x, h: 38, r: f.r, z: -1, lean: k & 1 ? -1 : 1, seed: 4 + k }));
      // the boardwalk runs out over the water from the post after OCAPEX's to a little past the
      // last one (whole bays of the rail, 9 px each); the palm stands on the sand beyond it
      const after = f.posts.filter(p => p.x > (oc ? oc.x : mid));
      const bw0 = after.length ? after[0].x - 26 : mid + 60, bw1 = f.x1 - 34;
      LM.push({ kind: 'boardwalk', x: bw0, w: Math.floor((bw1 - bw0) / 9) * 9 + 1, r: f.r, z: 0 });
      LM.push({ kind: 'palm', x: f.x1 - 18, h: 50, r: f.r, z: 0, lean: -1, seed: 3 });
    }
    if (g) {
      // the buildings in their bays, lamps and bare trees between boards, the lantern at the end
      LM.push({ kind: 'bare', x: g.x0 + 22, h: 46, r: g.r, z: 0, seed: 1 });
      LM.push({ kind: 'lamp', x: g.x0 + 46, r: g.r, z: 1, seed: 1 });
      const TREE = [[52, 2], [40, 3], [48, 5]];
      let nT = 0, nL = 1;
      g.stand.forEach(s => {
        if (s.kind === 'lamp') LM.push({ kind: 'lamp', x: s.x, r: g.r, z: 1, seed: 1 + nL++ });
        else if (s.kind === 'bare') { const [h, seed] = TREE[nT++ % TREE.length]; LM.push({ kind: 'bare', x: s.x, h, r: g.r, z: 0, seed }); }
        else LM.push({ kind: s.kind, x: s.x, r: g.r, z: 0 });
      });
      LM.push({ kind: 'bare', x: END - 26, h: 50, r: g.r, z: 0, seed: 4 });
      LM.push({ kind: 'lantern', x: LANTERN, r: g.r, z: 1 });
    }
  })();

  /* ---------------------------------------------------------------- utils */
  const PK = Object.create(null);
  const pk = h => (PK[h] !== undefined ? PK[h] : (PK[h] = col(h)));
  const luma = c => { c = col(c); return 0.299 * (c & 255) + 0.587 * ((c >>> 8) & 255) + 0.114 * ((c >>> 16) & 255); };

  /** a map of roles (Uint8) */
  function RMap(w, h) { this.w = w; this.h = h; this.a = new Uint8Array(w * h); }
  RMap.prototype.set = function (x, y, v) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; this.a[y * this.w + x] = v; };
  RMap.prototype.get = function (x, y) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0; return this.a[y * this.w + x]; };
  RMap.prototype.rect = function (x, y, w, h, v) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, v); };
  function paintOne(map, pal) {
    const out = new V6.Surface(map.w, map.h), a = map.a, b = out.buf;
    for (let i = 0; i < a.length; i++) { const v = a[i]; b[i] = v ? pal[v] : 0; }
    return out;
  }
  /* the far (0.25) and mid (0.5) layers take, column by column, the region of
     the ground in front of them, so a border is one line through every layer
     and a camera resting near it shows each place whole on its side; across
     the K.band px of the border they cross through the 4 x 4 Bayer matrix,
     anchored to the ground so the seam moves with it (03 T19, keys inside the
     40 to 60 px around each boundary). The sky, which does not move, changes
     in time instead: see drawSky. */
  const COLMIX = { a: new Uint8Array(1024), b: new Uint8Array(1024), s: new Uint8Array(1024) };
  function columnMix(cam, W) {
    for (let x = 0; x < W; x++) { const m = mixAt(cam + x); COLMIX.a[x] = m.a; COLMIX.b[x] = m.b; COLMIX.s[x] = Math.round(m.s * 16); }
  }

  /* ----------------------------------------------------- far layer (0.25)
     Hills and skylines, low detail, two tones (03 T18). Beijing: low hills,
     a pagoda, roofs; Ontario: snowy hills with a pine line; South Florida: a
     low line of trees and, at night, lights along a shore; Groton: rolling
     hills with a bare wood along the top. Roles: 1 fill, 2 lit or snow, 3 a
     light, 4 the nearer roofs. */
  const FOFF = 120, FH = 100;
  const FW = Math.ceil((WX1 - WX0) * K.par.far) + FOFF * 2;
  const lfx = wx => Math.round((wx - WX0) * K.par.far) + FOFF;     // world x -> far layer x
  function farH(r, lx) {
    switch (RK[r]) {
      case 'beijing': return 27 + 6 * Math.sin(lx * 0.047 + 0.7) + 3 * Math.sin(lx * 0.131 + 2.1);
      case 'ontario': return 36 + 10 * Math.sin(lx * 0.033 + 1.9) + 4 * Math.sin(lx * 0.093 + 0.4);
      case 'florida': return 9 + 1.4 * Math.sin(lx * 0.21 + 0.3) + Math.sin(lx * 0.53 + 1.0);
      default: return 31 + 8 * Math.sin(lx * 0.037 + 4.1) + 3 * Math.sin(lx * 0.121 + 2.7);
    }
  }
  const FARMAPS = [];
  function farMap(r) {
    if (FARMAPS[r]) return FARMAPS[r];
    const m = new RMap(FW, FH), key = RK[r];
    const hOf = new Int16Array(FW);
    for (let x = 0; x < FW; x++) hOf[x] = Math.round(farH(r, x));
    for (let x = 0; x < FW; x++) {
      const h = hOf[x], top = FH - h;
      for (let y = top; y < FH; y++) m.set(x, y, 1);
      // the crest catches the light where the slope faces it (upper left)
      if (h >= hOf[Math.max(0, x - 2)]) m.set(x, top, 2);
      if (key === 'ontario') { m.set(x, top + 1, 2); if (h > hOf[Math.max(0, x - 1)] - 1) m.set(x, top + 2, 2); }
    }
    for (let x = 0; x < FW; x++) {
      const top = FH - hOf[x];
      if (key === 'ontario' && hash(x, 3, 11) < 0.34) {
        // a pine on the ridge: 3 to 6 px, widening by one pixel every second row
        const th = 3 + Math.floor(hash(x, 4, 11) * 4);
        for (let j = 0; j < th; j++) { const hw = j >> 1; for (let i = -hw; i <= hw; i++) m.set(x + i, top - th + j + 1, 1); }
      }
      if (key === 'groton') {
        // the bare wood along the crest: a ragged band in a checker (twigs at this distance)
        const th = 2 + Math.floor(hash(x >> 1, 6, 13) * 3);
        for (let j = 1; j <= th; j++) if (((x + j) & 1) === 0 || j === 1) m.set(x, top - j, 1);
      }
      if (key === 'florida' && hash(x, 8, 17) < 0.07 && hash(x - 1, 8, 17) >= 0.07 && hash(x - 2, 8, 17) >= 0.07) {
        // a distant palm: a 1 px trunk and a small drooping crown
        const ph = 6 + Math.floor(hash(x, 9, 17) * 5), c = top - ph;
        for (let j = 0; j < ph; j++) m.set(x, top - j, 1);
        m.set(x, c - 1, 1); m.set(x - 1, c, 1); m.set(x + 1, c, 1); m.set(x - 2, c, 1); m.set(x + 2, c, 1);
        m.set(x - 3, c + 1, 1); m.set(x + 3, c + 1, 1); m.set(x - 1, c - 1, 1); m.set(x + 2, c - 1, 1);
      }
      // lights at night (role 3 is the fill by day): a shore in Florida, the city in Beijing
      if (key === 'florida' && hash(x, 31, 3) < 0.09) m.set(x, FH - 2 - Math.floor(hash(x, 32, 3) * 3), 3);
    }
    if (key === 'beijing') {
      // a five-tier pagoda over the hills, and a band of nearer roofs with upturned ends
      // (seen from under the lanterns it stands between the first ginkgo and the gate, not over his head)
      const b = REG[r], px = lfx(b.x0 + 196) - 94;
      pagoda(m, px, FH - Math.round(farH(r, px)) + 2);
      for (let x = 0; x < FW; x++) {
        const seg = Math.floor((x + 3) / 9), hh = 3 + Math.floor(hash(seg, 1, 21) * 4), sx = x - (seg * 9 - 3);
        if (sx === 8) continue;                                   // a gap between houses
        for (let y = FH - hh; y < FH; y++) m.set(x, y, 4);
        if (sx === 0 || sx === 7) m.set(x, FH - hh - 1, 4);
        if (hash(x, 33, 3) < 0.06) m.set(x, FH - 1 - Math.floor(hash(x, 34, 3) * 2), 3);
      }
    }
    return (FARMAPS[r] = m);
  }
  /* 15 px wide, five tiers, each a roof line with upturned ends over a body */
  function pagoda(m, cx, base) {
    let y = base, w = 13;
    for (let k = 0; k < 5; k++) {
      const bh = k === 0 ? 4 : 2;
      for (let j = 0; j < bh; j++) for (let i = -((w - 4) >> 1); i <= (w - 4) >> 1; i++) m.set(cx + i, y - j, 4);
      y -= bh;
      for (let i = -(w >> 1); i <= w >> 1; i++) m.set(cx + i, y, 4);
      m.set(cx - (w >> 1) - 1, y - 1, 4); m.set(cx + (w >> 1) + 1, y - 1, 4);
      y -= 1; w -= 2;
    }
    for (let j = 1; j <= 5; j++) m.set(cx, y - j + 1, 4);
  }

  /* ----------------------------------------------------- mid layer (0.5)
     Roles: 1 fill, 2 lit (snow, sunlit ridge), 3 deep (trunks, wires,
     gaps), 4 a lit window (night and dusk). */
  const MOFF = 120, MH = 66;
  const MW = Math.ceil((WX1 - WX0) * K.par.mid) + MOFF * 2;
  const MIDMAPS = [];
  function midMap(r) {
    if (MIDMAPS[r]) return MIDMAPS[r];
    const m = new RMap(MW, MH), B = MH - 1, key = RK[r], x0 = 0, x1 = MW;
    if (key === 'beijing') {
      // hutong roofs: walls, tiled slopes in stripes, a lit ridge with upturned ends
      let x = x0 - 10, n = 0;
      while (x < x1) {
        const w = 18 + Math.floor(hash(n, 1, 41) * 16), wh = 7 + Math.floor(hash(n, 2, 41) * 6), rh = 5 + Math.floor(hash(n, 3, 41) * 3);
        const y0 = B - wh;
        for (let i = 0; i < w; i++) for (let j = y0; j <= B; j++) m.set(x + i, j, 1);
        for (let j = 0; j < rh; j++) {
          const inset = Math.max(0, rh - 1 - j) - 1, y = y0 - rh + j;
          for (let i = inset; i < w - inset; i++) m.set(x + i, y, j === 0 ? 2 : ((i + n) % 3 === 0 ? 3 : 1));
        }
        m.set(x, y0 - rh, 2); m.set(x + w - 1, y0 - rh, 2);
        m.set(x - 1, y0 - rh - 1, 2); m.set(x + w, y0 - rh - 1, 2);
        if (hash(n, 4, 41) < 0.45) m.set(x + 4 + Math.floor(hash(n, 5, 41) * (w - 8)), y0 + 3, 4);
        x += w + 2 + Math.floor(hash(n, 6, 41) * 6); n++;
      }
      // utility poles with sagging wires (Eastward street kit, 05 T21)
      const poles = [];
      for (let px = x0 + 6; px < x1 - 8; px += 46 + Math.floor(hash(px, 1, 43) * 18)) poles.push(px);
      poles.forEach((px, k) => {
        for (let j = 0; j < 34; j++) m.set(px, B - j, 3);
        for (let i = -3; i <= 3; i++) m.set(px + i, B - 31, 3);
        const nx = poles[k + 1];
        if (nx) for (let i = 1; i < nx - px; i++) { const u = i / (nx - px), sag = Math.round(4 * Math.sin(Math.PI * u)); m.set(px + i, B - 31 + sag, 3); m.set(px + i, B - 28 + sag, 3); }
      });
    } else if (key === 'ontario') {
      // a pine wood: overlapping pines with snow on their tiers
      let x = x0 - 6, n = 0;
      while (x < x1 + 6) { midPine(m, x, B, 12 + Math.floor(hash(n, 1, 51) * 16)); x += 5 + Math.floor(hash(n, 2, 51) * 6); n++; }
    } else if (key === 'florida') {
      // scrub along the shore and a few palms
      for (let x = x0; x < x1; x++) {
        const h = 3 + Math.round(2 * Math.sin(x * 0.19) + 1.5 * Math.sin(x * 0.47 + 1));
        for (let j = 0; j < h; j++) m.set(x, B - j, 1);
      }
      let x = x0 + 8, n = 0;
      while (x < x1) { midPalm(m, x, B, 18 + Math.floor(hash(n, 1, 61) * 14), hash(n, 2, 61) < 0.5 ? -1 : 1); x += 22 + Math.floor(hash(n, 3, 61) * 26); n++; }
    } else {
      // Groton: a bare wood and the roofs of the campus beyond it
      let x = x0 + 10, n = 0;
      while (x < x1) {
        if (hash(n, 7, 71) < 0.3) { midHouse(m, x, B, n); x += 30; }
        midTree(m, x, B, 12 + Math.floor(hash(n, 1, 71) * 12), n);
        x += 9 + Math.floor(hash(n, 2, 71) * 9); n++;
      }
    }
    return (MIDMAPS[r] = m);
  }
  function midPine(m, cx, base, h) {
    const tiers = h > 22 ? 4 : 3, trunk = 2;
    for (let j = 0; j < trunk; j++) m.set(cx, base - j, 3);
    const top = base - h;
    for (let y = top; y <= base - trunk; y++) {
      const u = (y - top) / (h - trunk), tier = Math.min(tiers - 1, Math.floor(u * tiers)), v = u * tiers - tier;
      const hw = Math.round((tier + 1) * h / (tiers * 4.2) * (0.45 + 0.55 * v) + 0.2);
      for (let i = -hw; i <= hw; i++) m.set(cx + i, y, (v < 0.34 && i <= 0) ? 2 : 1);
    }
  }
  function midPalm(m, x, base, h, dir) {
    let tx = x;
    for (let j = 0; j < h; j++) { tx = x + Math.round(dir * 3 * (j / h) * (j / h)); m.set(tx, base - j, 3); }
    const cy = base - h;
    const F = [[-6, 1], [-5, -1], [-2, -2], [2, -2], [5, -1], [6, 1], [-3, 2], [3, 2]];
    F.forEach(([dx, dy]) => { const n = Math.max(Math.abs(dx), Math.abs(dy)); for (let k = 0; k <= n; k++) m.set(tx + Math.round(dx * k / n), cy + Math.round(dy * k / n) + (k > n * 0.6 ? 1 : 0), 1); });
  }
  function midTree(m, x, base, h, n) {
    // a winter tree at this distance: a trunk, a rounded mass of twigs lit on its upper
    // left, a few 1 px twigs above it (05 notes: bare trees; 03 T18: less detail far off)
    const R = V6.rng(1000 + n);
    const cw = Math.max(4, Math.round(h * 0.34)), ch = Math.max(6, Math.round(h * 0.58)), cy = base - h + (ch >> 1);
    for (let j = 0; j <= h - (ch >> 1); j++) m.set(x, base - j, 3);
    for (let y = cy - (ch >> 1); y <= cy + (ch >> 1); y++) for (let i = -cw; i <= cw; i++) {
      const dx = i / cw, dy = (y - cy) / (ch / 2);
      if (dx * dx + dy * dy > 1) continue;
      m.set(x + i, y, (dy < -0.45 && dx < 0.15 && dx * dx + dy * dy > 0.45) ? 2 : 1);
    }
    for (let k = 0; k < 4; k++) {
      const i = Math.round((R() - 0.5) * cw * 1.3), q = i / cw, top = cy - Math.round((ch / 2) * Math.sqrt(Math.max(0, 1 - q * q)));
      const tl = 1 + Math.floor(R() * 3);
      for (let j = 1; j <= tl; j++) m.set(x + i + (j === tl && k & 1 ? 1 : 0), top - j, 1);
    }
  }
  function midHouse(m, x, base, n) {
    const w = 26, wh = 12, y0 = base - wh;
    for (let i = 0; i < w; i++) for (let j = y0; j <= base; j++) m.set(x + i, j, 1);
    for (let j = 0; j < 6; j++) for (let i = j; i < w - j; i++) m.set(x + i, y0 - 1 - j, j === 0 || i === j ? 2 : 1);
    if (n % 2) { for (let j = 1; j <= 8; j++) m.set(x + 13, y0 - 6 - j, 1); m.set(x + 12, y0 - 9, 1); m.set(x + 14, y0 - 9, 1); }
    for (let k = 0; k < 4; k++) if (hash(n, k, 73) < 0.5) m.set(x + 4 + k * 6, y0 + 4, 4);
  }

  /* ---------------------------------------------- ground map (path and fore)
     Rows: GB rows behind the path (the back of the ground: snowbanks, grass),
     K.path rows of path, then the foreground band toward the viewer. Roles:
     1-4 back, 5-8 path, 9-12 the path's other surface (a boardwalk, a
     cleared path), 13-16 fore, 17-20 wet (ice or water), 21 the deepest. */
  const GB = 10, GD = 200;
  const GW = WX1 - WX0, GH = GB + K.path + GD;
  let GROUNDMAP = null;
  /* smooth value noise in two dimensions, 0..1 */
  function noise2(x, y, seed) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi, seed), b = hash(xi + 1, yi, seed), c = hash(xi, yi + 1, seed), d = hash(xi + 1, yi + 1, seed);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  }
  /* the region of a ground pixel. Near a boundary the two grounds meet in
     patches (snow lying on paving, sand on snow) rather than through the
     sky's even dither: value noise thresholded across 32 px, each row shifted a
     little so that no edge runs straight down */
  function groundRegion(wx, row) {
    for (let k = 0; k < BORDERS.length; k++) {
      const d = wx - BORDERS[k] + Math.round(2.4 * Math.sin(row * 0.8 + k * 2) + 3 * (hash(row, k, 63) - 0.5));
      if (d < -16) return k;
      if (d < 16) return noise2(wx / 5, row / 2.3, 61 + k) < (d + 16) / 32 ? k + 1 : k;
    }
    return NR - 1;
  }
  /* snow: a lit lip under the path, drifts every 11 rows waving across, a few glints.
     The drift rows of a column are worked out once per column (the map is built
     column by column) */
  const DRIFT = { wx: NaN, f: new Uint8Array(GD + 2), sand: new Uint8Array(GD + 2) };
  function driftRows(wx) {
    if (DRIFT.wx === wx) return DRIFT;
    DRIFT.wx = wx; DRIFT.f.fill(0); DRIFT.sand.fill(0);
    for (let k = 0; k < 20; k++) {
      const yd = 6 + k * 11 + Math.round(2.5 * Math.sin(wx * 0.043 + k * 1.9) + 1.5 * Math.sin(wx * 0.11 + k * 0.7));
      if (yd >= 0 && yd < GD) DRIFT.f[yd] = 1;
      if (yd - 1 >= 0 && yd - 1 < GD && !DRIFT.f[yd - 1]) DRIFT.f[yd - 1] = 2;
    }
    for (let k = 0; k < 24; k++) { const yd = 5 + k * 9 + Math.round(2 * Math.sin(wx * 0.07 + k)); if (yd >= 0 && yd < GD) DRIFT.sand[yd] = 1; }
    return DRIFT;
  }
  function snowRole(wx, x, j, seed) {
    if (j === 0) return 13;
    const f = driftRows(wx).f[j];
    if (f === 1) return 15;
    if (f === 2) return 13;
    if (hash(x, j, seed) < 0.004) return 13;
    return 14;
  }
  function groundRole(key, wx, x, y, pond, walk, w0, w1) {
    const P0 = GB, F0 = GB + K.path;
    if (y < P0) {
      /* behind the path: snowbanks, dune grass */
      const up = P0 - 1 - y;
      if (key === 'ontario' || key === 'groton') {
        const h = 2 + Math.round(1.5 + 1.5 * Math.sin(wx * 0.11) + Math.sin(wx * 0.31 + 1));
        return up >= h ? 0 : up === h - 1 ? 1 : 2;
      }
      if (key === 'florida') {
        const h = 2 + Math.round(1 + Math.sin(wx * 0.23) + Math.sin(wx * 0.61 + 2));
        if (up < h - 1) return 2;
        if (up === h - 1) return (x & 1) ? 0 : 1;
        if (up === h && (x & 1) === 0 && hash(x, 5, 81) < 0.3) return 1;
        return 0;
      }
      return 0;
    }
    if (y < F0) {
      /* the path */
      const j = y - P0;
      if (key === 'beijing') {
        // paving: three courses of slabs with staggered joints, a lit edge to each course
        const row = Math.floor(j / 3), sx = (wx + row * 4) % 9;
        if (j === 0) return 5;
        return j % 3 === 2 ? 7 : sx === 0 ? 7 : j % 3 === 0 ? 5 : 6;
      }
      if (key === 'ontario') {
        if (j === 0) return 5;
        if (j === K.path - 1) return 7;
        if (hash(x, j, 91) < 0.06) return 7;
        if ((j === 3 || j === 6) && hash(x >> 1, j, 92) < 0.5) return 5;
        return 6;
      }
      if (key === 'florida') {
        if (walk && wx >= walk.x && wx < walk.x + walk.w) {
          // the boardwalk deck: planks across the path, 4 px a plank, a lit front edge
          const sx = (wx - walk.x) % 4;
          if (j === 0) return 10;
          if (j === K.path - 1) return 12;
          return sx === 3 ? 11 : j === K.path - 2 ? 9 : 10;
        }
        if (j === 0) return 5;
        if (j === K.path - 1) return 7;
        if (hash(x, j, 93) < 0.08) return 7;
        if (hash(x, j, 94) < 0.04) return 5;
        return 6;
      }
      // Groton: fresh snow on the path, worn a little down its middle (he leaves prints in it)
      if (j === 0) return 5;
      if (j === K.path - 1) return 7;
      if (j > 2 && j < K.path - 2 && hash(x, j, 96) < 0.09) return 7;
      if (hash(x, j, 95) < 0.03) return 5;
      return 6;
    }
    /* toward the viewer, darkening at the bottom of the frame through the Bayer matrix */
    const j = y - F0;
    let v = 14;
    if (key === 'beijing') {
      // the lane's paving: wider slabs, fewer joints
      // courses that grow toward the viewer (3, 4, 5... rows), long slabs with a joint now
      // and then, each course lit along its top edge
      let c0 = 0, h = 3, k = 0;
      while (c0 + h <= j) { c0 += h; h = Math.min(9, h + 1); k++; }
      const jj = j - c0, len = 30 + k * 10, sx = (wx + k * 17) % len;
      v = jj === h - 1 ? 15 : jj === 0 ? 13 : sx === 0 ? 15 : 14;
    } else if (key === 'ontario') {
      v = snowRole(wx, x, j, 97);
      if (pond && wx >= pond.x && wx < pond.x + pond.w) {
        const e = Math.min(wx - pond.x, pond.x + pond.w - wx);
        const lip = 3 + (e < 24 ? Math.round((24 - e) * (24 - e) / 11) : 0) + Math.round(Math.sin(wx * 0.3));
        if (j === lip) v = 17;
        else if (j > lip) v = (hash(x >> 2, j, 98) < 0.06) ? 17 : (j - lip) % 7 === 3 && hash(x >> 3, j, 99) < 0.5 ? 19 : 18;
      }
    } else if (key === 'florida') {
      if (wx >= w0 && wx <= w1) {
        const e = Math.min(wx - w0, w1 - wx);
        let shore = 3 + Math.round(1 + Math.sin(wx * 0.17) + Math.sin(wx * 0.43));
        if (e < 26) shore += Math.round((26 - e) * (26 - e) / 8);
        if (j < shore) v = j === 0 ? 13 : hash(x, j, 98) < 0.12 ? 15 : 14;
        else v = j === shore ? 17 : 18;
      } else {
        v = j === 0 ? 13 : driftRows(wx).sand[j] ? 15 : 14;
      }
    } else {
      v = snowRole(wx, x, j, 101);
    }
    return v;
  }
  function groundMap() {
    if (GROUNDMAP) return GROUNDMAP;
    const m = new RMap(GW, GH);
    const pond = LM.find(l => l.kind === 'pond'), walk = LM.find(l => l.kind === 'boardwalk');
    const fl = REG[RI.florida], w0 = fl ? fl.x0 + 44 : 1e9, w1 = fl ? fl.x1 - 44 : -1e9;
    for (let x = 0; x < GW; x++) {
      const wx = x + WX0;
      for (let y = 0; y < GH; y++) {
        const r = groundRegion(wx, y), v = groundRole(RK[r], wx, x, y, pond, walk, w0, w1);
        if (v) m.a[y * GW + x] = r * 32 + v;
      }
    }
    return (GROUNDMAP = m);
  }
  /* the ground's codes carry their region: region * 32 + role */
  function paintGround(map, pals, out) {
    const a = map.a, b = out.buf;
    for (let i = 0; i < a.length; i++) { const v = a[i]; b[i] = v ? pals[v >> 5][v & 31] : 0; }
  }

  /* ------------------------------------------------------------- the sprites
     Hand-built once per sky from the region's roles. Light from the upper
     left; ink outline (BUILD.md), broken where things stand on the ground. */
  const mk = (w, h, fn) => V6.make(w, h, fn);
  const outline = (s, ax, ay) => { const o = V6.outlined(s, INK); o.ax = ax !== undefined ? ax : o.ax; o.ay = ay !== undefined ? ay : o.ay; return o; };

  /* the hutong wall: a tiled coping, a lit top course, mortar only in the top
     six rows (05 notes), a darker plinth */
  function bjWall(R, w) {
    const H = 25;
    const s = mk(w, H, g => {
      const T = R.tile, Wl = R.wall;
      g.r(0, 4, w, H - 4, Wl[2]);
      g.r(0, 4, w, 1, Wl[3]);
      for (let y = 6; y < 11; y += 2) for (let x = (y >> 1) % 2 ? 0 : 3; x < w; x += 6) { g.p(x, y, Wl[1]); g.hl(x + 1, y + 1, 5, Wl[1]); }
      g.r(0, H - 4, w, 4, Wl[1]);
      g.hl(0, H - 4, w, Wl[0]);
      // coping: ridge, tiles, eave
      g.hl(0, 0, w, T[3]);
      for (let x = 0; x < w; x++) { g.p(x, 1, x % 3 === 2 ? T[0] : T[2]); g.p(x, 2, x % 3 === 2 ? T[0] : T[1]); }
      g.hl(0, 3, w, T[0]);
    });
    return outline(s, 1, H);
  }
  function bjEnd(R) {
    // the end of the lane: a tall pier with a tiled cap
    const s = mk(16, 40, g => {
      const T = R.tile, Wl = R.wall;
      g.r(1, 6, 14, 34, Wl[2]); g.vl(1, 6, 34, Wl[3]); g.vl(14, 6, 34, Wl[1]);
      g.r(1, 34, 14, 6, Wl[1]); g.hl(1, 34, 14, Wl[0]);
      for (let y = 9; y < 20; y += 3) g.hl(2, y, 12, Wl[1]);
      g.hl(0, 1, 16, T[3]); g.r(0, 2, 16, 2, T[1]); for (let x = 2; x < 16; x += 3) g.vl(x, 2, 2, T[0]); g.hl(0, 4, 16, T[0]);
      g.p(0, 0, T[3]); g.p(15, 0, T[3]);
    });
    return outline(s, 1, 40);
  }
  /* the courtyard gate (05 notes, Eastward and Ecruteak): a small roof of
     semicircle tiles with upturned ends, a lintel and a plaque, red pillars
     and door leaves with pale knockers and a paper diamond, drum stones */
  function bjGate(R) {
    const w = 36, H = 44;
    const s = mk(w, H, g => {
      const T = R.tile, Rd = R.red, Wl = R.wall, St = R.stone, L = R.lamp;
      // roof
      g.hl(6, 1, 24, T[3]); g.p(4, 0, T[3]); g.p(5, 0, T[3]); g.p(31, 0, T[3]); g.p(30, 0, T[3]); g.p(5, 1, T[3]); g.p(30, 1, T[3]);
      g.hl(6, 2, 24, T[1]);
      for (let y = 3; y < 10; y++) {
        const ins = Math.max(0, 9 - y) - 1, x0 = 1 + ins, x1 = w - 1 - ins;
        for (let x = x0; x < x1; x++) g.p(x, y, (x % 3 === 0) ? T[0] : (y === 3 || (x % 3 === 1 && y % 2 === 0)) ? T[3] : T[2]);
      }
      g.hl(0, 10, w, T[0]); g.p(0, 9, T[3]); g.p(w - 1, 9, T[3]);
      // a brick pier either side, up to the roof: the wall runs into the gate
      for (const px of [0, 32]) { g.r(px, 11, 4, 31, Wl[2]); g.hl(px, 38, 4, Wl[0]); g.r(px, 39, 4, 3, Wl[1]); for (let y = 14; y < 24; y += 3) g.hl(px, y, 4, Wl[1]); }
      // lintel beam, the panel behind the plaque, the plaque
      g.r(7, 14, 22, 5, Rd[0]); for (let x = 8; x < 29; x += 2) g.vl(x, 15, 3, Rd[1]);
      g.r(3, 11, 30, 3, Rd[1]); g.hl(3, 11, 30, Rd[2]); g.hl(3, 13, 30, Rd[0]);
      for (let x = 5; x < 31; x += 4) g.p(x, 12, L[2]);
      g.r(12, 14, 12, 5, Wl[0]); g.r(13, 15, 10, 3, R.wood[1]);
      g.p(15, 16, L[3]); g.p(17, 16, L[3]); g.p(18, 16, L[3]); g.p(20, 16, L[3]);
      // pillars (lit left faces)
      for (const px of [4, 29]) { g.r(px, 14, 3, 26, Rd[1]); g.vl(px, 14, 26, Rd[2]); g.vl(px + 2, 14, 26, Rd[0]); }
      // the doorway and its two leaves
      g.r(7, 19, 22, 21, Rd[0]);
      for (const lx of [8, 18]) {
        g.r(lx, 20, 10, 20, Rd[1]); g.vl(lx, 20, 20, Rd[2]); g.vl(lx + 9, 20, 20, Rd[0]);
        for (let y = 23; y < 38; y += 4) g.hl(lx + 1, y, 8, Rd[0]);
      }
      // paper diamonds, a dark glyph in each
      for (const dx of [12, 22]) {
        for (let j = -3; j <= 3; j++) { const hw = 3 - Math.abs(j); g.hl(dx - hw, 25 + j, hw * 2 + 1, Rd[3]); }
        g.p(dx, 24, Rd[0]); g.p(dx - 1, 25, Rd[0]); g.p(dx + 1, 26, Rd[0]); g.p(dx, 26, Rd[0]);
      }
      // knockers: pale rings
      for (const kx of [16, 19]) { g.p(kx, 30, L[3]); g.p(kx - 1, 31, L[3]); g.p(kx + 1, 31, L[3]); g.p(kx, 32, L[3]); }
      // threshold and drum stones
      g.r(7, 40, 22, 2, St[1]); g.hl(7, 40, 22, St[2]);
      for (const sx of [2, 30]) { g.r(sx, 37, 4, 5, St[1]); g.hl(sx, 37, 4, St[2]); g.vl(sx, 37, 5, St[2]); g.p(sx + 3, 41, St[0]); }
      g.r(0, 42, w, 2, St[0]);
    });
    return outline(s, (w >> 1) + 1, 44);
  }
  /* a roof that shows over the wall, with a chimney: Beijing's smoke */
  function bjHouse(R) {
    const s = mk(58, 16, g => {
      const T = R.tile;
      g.hl(4, 6, 50, T[3]); g.p(2, 5, T[3]); g.p(3, 5, T[3]); g.p(54, 5, T[3]); g.p(55, 5, T[3]);
      for (let y = 7; y < 16; y++) for (let x = 1 + Math.max(0, 9 - y); x < 57 - Math.max(0, 9 - y); x++) g.p(x, y, x % 3 === 0 ? T[0] : y === 7 ? T[3] : T[2]);
      g.r(40, 0, 5, 7, R.wall[1]); g.vl(40, 0, 7, R.wall[3]); g.hl(39, 0, 7, T[3]);
    });
    return outline(s, 1, 16);
  }
  /* a ginkgo (05 notes): fan clusters in two or three tones of the flame ramp,
     lit up and left, the trunk splitting; the gold moved into salmon */
  function ginkgo(R, seed, small) {
    const w = small ? 34 : 42, H = small ? 46 : 56;
    // fan clumps, back to front: [cx, cy, rx, ry]
    const C = small
      ? [[17, 8, 7, 5], [10, 13, 6, 5], [24, 13, 6, 5], [17, 16, 8, 6], [8, 21, 6, 4], [26, 21, 6, 4], [17, 23, 8, 5]]
      : [[21, 8, 8, 6], [12, 13, 7, 5], [30, 13, 7, 5], [21, 17, 9, 6], [8, 23, 7, 5], [34, 23, 7, 5], [15, 27, 8, 5], [28, 27, 8, 5]];
    const s = mk(w, H, g => {
      const Lf = R.leaf, Bk = R.bark, cx = w >> 1, tTop = small ? 24 : 28;
      // the trunk, lit on its left, two limbs up into the crown
      g.r(cx - 1, tTop, 3, H - tTop, Bk[1]); g.vl(cx - 1, tTop, H - tTop, Bk[2]); g.vl(cx + 1, tTop, H - tTop, Bk[0]);
      g.p(cx - 2, H - 1, Bk[1]); g.p(cx + 2, H - 1, Bk[0]);
      g.line(cx, tTop + 4, cx - 8, tTop - 6, Bk[1]); g.line(cx + 1, tTop + 5, cx + 9, tTop - 5, Bk[1]);
      // each clump: a lit rim up and to the left, a shaded rim down and to the right; the
      // clumps in front overlap the ones behind, so every clump reads (saint11 foliage)
      const own = new Uint8Array(w * H);
      C.forEach(([bx, by, rx, ry], k) => {
        own.fill(0);
        for (let y = by - ry - 2; y <= by + ry + 2; y++) for (let x = bx - rx - 2; x <= bx + rx + 2; x++) {
          if (x < 0 || y < 0 || x >= w || y >= H) continue;
          const an = Math.atan2(y - by, x - bx), wob = 1 + 0.14 * Math.sin(an * 5 + k * 1.3 + seed);
          const dx = (x - bx) / (rx * wob), dy = (y - by) / (ry * wob);
          if (dx * dx + dy * dy <= 1) own[y * w + x] = 1;
        }
        const In = (x, y) => x >= 0 && y >= 0 && x < w && y < H && own[y * w + x] === 1;
        for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
          if (!In(x, y)) continue;
          let c = Lf[2];
          if (!In(x, y - 1) || (!In(x - 1, y) && !In(x - 1, y - 1))) c = Lf[3];
          else if (!In(x, y + 1) || (!In(x + 1, y) && !In(x + 1, y + 1))) c = Lf[1];
          g.p(x, y, c);
        }
      });
    });
    return outline(s, (w >> 1) + 1, H);
  }
  /* a red lantern, 5 x 8 (05 notes, Ecruteak): ink caps, a body with a salmon
     band and one pale core pixel, a 1 x 2 tassel. Lit at dusk and night. */
  function lanternSprite(R, f) {
    const L = R.lamp, lit = R.lit;
    const body = lit ? L[1] : L[0], band = lit ? (f ? L[3] : L[2]) : L[1], core = lit ? (f ? L[4] : L[3]) : L[2];
    return V6.sprite([
      '.kkk.',
      'kbbbk',
      'bBcBb',
      'bBcBb',
      'kbbbk',
      '.kkk.',
      '..t..',
      '..t..'
    ], { k: INK, b: body, B: band, c: core, t: L[0] });
  }

  /* a snowy pine in three or four tiers (05 notes, EarthBound and vierbit):
     snow on the top left of each tier, the dark needles showing in the gaps,
     a jagged lower edge */
  function pineSprite(R, h, seed) {
    const w = (Math.round(h * 0.62) | 1) + 2, cx = w >> 1, trunk = Math.max(3, Math.round(h * 0.1));
    const s = mk(w, h, g => {
      const N = R.pine, S = R.snow, Lg = R.log;
      const tiers = h < 36 ? 3 : 4, crown = h - trunk;
      g.r(cx - 1, h - trunk - 1, 3, trunk + 1, Lg[1]); g.vl(cx - 1, h - trunk - 1, trunk + 1, Lg[2]); g.vl(cx + 1, h - trunk - 1, trunk + 1, Lg[0]);
      // tiers from the bottom up, each upper tier overlapping the one under it
      for (let k = tiers - 1; k >= 0; k--) {
        const a = Math.round(k * crown / (tiers + 0.35));
        const b = Math.min(crown - 2, Math.round((k + 1.35) * crown / (tiers + 0.35)));
        const hb = Math.max(2, Math.round((k + 1) / tiers * (w / 2 - 1)));
        for (let y = a; y <= b; y++) {
          const u = (y - a) / Math.max(1, b - a), hw = Math.max(0, Math.round(u * hb));
          for (let x = cx - hw; x <= cx + hw; x++) {
            const rel = (x - (cx - hw)) / Math.max(1, 2 * hw);
            g.p(x, y, rel > 0.66 ? N[1] : (rel < 0.18 && u > 0.3) ? N[3] : N[2]);
          }
        }
        // the lower edge droops in teeth of two pixels, every third pixel left open
        for (let x = cx - hb + 1; x <= cx + hb - 1; x++) if ((x - (cx - hb)) % 3 !== 0) g.p(x, b + 1, (x - cx) / hb > 0.34 ? N[0] : N[1]);
        // snow: pillows along the tier's lower branches on the lit side, in clumps,
        // lit along their tops; the upper left slope dusted (saint11 Ice: snow sits on tops)
        for (let x = cx - hb + 1; x <= cx + Math.round(hb * 0.25); x++) {
          if ((x - (cx - hb)) % 5 === 0) continue;
          g.p(x, b - 1, S[2]); g.p(x, b - 2, S[3]);
        }
        const top = Math.round((b - a) * 0.5);
        for (let y = a + 1; y <= a + top; y++) {
          const hw = Math.round(((y - a) / Math.max(1, b - a)) * hb);
          g.p(cx - hw, y, S[3]); if (hw > 1) g.p(cx - hw + 1, y, S[2]);
        }
      }
      g.p(cx, 0, S[3]);
    });
    return outline(s, cx + 1, h);
  }
  /* the log cabin (05 notes, about 40 x 28): 3 px logs with 1 px gaps, round
     log ends at the corners, a snow cap 3 to 4 px thick with icicles, a stone
     chimney, a window with a cross mullion, a plank door */
  function cabinSprite(R) {
    const w = 46, H = 36;
    const s = mk(w, H, g => {
      const Lg = R.log, S = R.snow, St = R.stone, G = R.glass;
      // walls: five logs
      for (let k = 0; k < 5; k++) {
        const y = 16 + k * 4;
        g.r(3, y, 40, 3, Lg[2]); g.hl(3, y, 40, Lg[3]); g.hl(3, y + 2, 40, Lg[1]); g.hl(3, y + 3, 40, Lg[0]);
        for (const ex of [1, 42]) { g.r(ex, y, 3, 3, Lg[2]); g.p(ex + 1, y + 1, Lg[0]); g.p(ex, y, Lg[3]); }
      }
      // gable: a triangle of short logs under the roof
      for (let y = 6; y < 16; y++) { const hw = Math.round((y - 4) * 2); g.hl(23 - hw, y, hw * 2, y % 4 === 3 ? Lg[0] : Lg[2]); }
      // roof edge with snow, overhanging 2 px, icicles under the eaves
      for (let y = 2; y < 16; y++) {
        const hw = Math.round((y - 1) * 1.7) + 2, x0 = 23 - hw, x1 = 23 + hw;
        for (let t = 0; t < 3; t++) { g.p(x0 + t, y, t === 0 ? S[3] : S[2]); g.p(x1 - t, y, t === 0 ? S[1] : S[0]); }
        g.p(x0 + 3, y, Lg[0]); g.p(x1 - 3, y, Lg[0]);
      }
      g.hl(21, 1, 5, S[3]); g.hl(22, 0, 3, S[3]);
      for (const [ix, il] of [[2, 3], [5, 2], [40, 2], [43, 3]]) g.vl(ix, 16, il, S[2]);
      // window, lit from inside at dusk and night
      g.r(8, 21, 8, 8, Lg[0]); g.r(9, 22, 6, 6, G[R.lit ? 2 : 1]);
      if (R.lit) { g.r(9, 22, 3, 3, G[3]); g.r(12, 25, 3, 3, G[1]); } else { g.p(9, 22, G[3]); g.p(10, 22, G[2]); g.p(9, 23, G[2]); }
      g.vl(12, 22, 6, Lg[0]); g.hl(9, 25, 6, Lg[0]);
      g.hl(7, 29, 10, S[2]);
      // door
      g.r(28, 22, 8, 14, Lg[0]); g.r(29, 23, 6, 13, Lg[1]); g.vl(29, 23, 13, Lg[2]); g.vl(32, 23, 13, Lg[0]); g.p(33, 29, G[R.lit ? 3 : 2]);
      // chimney, stone, with a snow cap
      g.r(33, 0, 6, 11, St[1]); g.vl(33, 0, 11, St[2]); g.vl(38, 0, 11, St[0]); for (let y = 2; y < 11; y += 3) g.hl(34, y, 4, St[0]); g.hl(32, 0, 8, S[3]);
    });
    return outline(s, 24, H);
  }
  /* the net on the ice, from the side, its mouth to the left: the front post
     and the crossbar in red, the frame sloping back to the ice, the mesh a
     checker (Super Blood Hockey: a 2 px red frame, mesh as a 1 px checker) */
  function netSprite(R) {
    const w = 20, H = 14;
    const s = mk(w, H, g => {
      const N = R.net;
      for (let y = 1; y < H - 1; y++) {
        const back = 10 + Math.round((y / (H - 1)) * 8);
        for (let x = 3; x < back; x++) if (((x + y) & 1) === 0) g.p(x, y, N[2]);
      }
      g.line(10, 0, 18, H - 1, N[0]);
      g.hl(1, H - 1, 18, N[0]);
      g.r(1, 0, 2, H, N[1]); g.vl(2, 1, H - 2, N[0]);
      g.r(1, 0, 10, 2, N[1]); g.hl(3, 1, 8, N[0]);
    });
    return outline(s, 10, H);
  }
  /* a palm (05 notes, vierbit): a curved trunk with two-tone rings every
     2 px, fronds as arcs with a lit top edge and sawtooth leaflets beneath */
  const FRONDS = [
    [[0, 0], [-4, -3], [-9, -3], [-13, -1], [-15, 3]],
    [[0, 0], [4, -3], [9, -3], [13, -1], [15, 3]],
    [[0, 0], [-3, -5], [-6, -8], [-9, -9]],
    [[0, 0], [3, -5], [6, -8], [10, -8]],
    [[0, 0], [-5, 0], [-9, 3], [-11, 7]],
    [[0, 0], [5, 0], [9, 3], [11, 7]],
    [[0, 0], [0, -4], [-1, -8]]
  ];
  function palmTrunk(R, h, lean) {
    const s = mk(16, h, g => {
      const T = R.trunk;
      for (let j = 0; j < h; j++) {
        const u = j / h, x = 7 + Math.round(lean * 6 * u * u);
        const ring = (j >> 1) & 1;
        g.p(x - 1, h - 1 - j, T[2]); g.p(x, h - 1 - j, ring ? T[1] : T[2]); g.p(x + 1, h - 1 - j, T[0]);
        if (j < 3) { g.p(x - 2, h - 1 - j, T[1]); g.p(x + 2, h - 1 - j, T[0]); }
      }
    });
    const o = outline(s, 8, h);
    o.top = 7 + Math.round(lean * 6) + 1;     // the crown's x in the sprite
    return o;
  }
  function palmCrown(R) {
    const s = mk(34, 22, g => {
      const F = R.frond, T = R.trunk, cx = 17, cy = 10;
      const set = new Uint8Array(34 * 22);
      FRONDS.forEach(pts => {
        for (let k = 0; k < pts.length - 1; k++) {
          const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
          for (let q = 0; q <= n; q++) {
            const x = cx + Math.round(x0 + (x1 - x0) * q / n), y = cy + Math.round(y0 + (y1 - y0) * q / n);
            set[y * 34 + x] = 2; if (y + 1 < 22 && !set[(y + 1) * 34 + x]) set[(y + 1) * 34 + x] = 1;
            // leaflets: a 1 px sawtooth under the outer half of the frond
            if (k >= 1 && ((x + y) & 1) && y + 2 < 22 && !set[(y + 2) * 34 + x]) set[(y + 2) * 34 + x] = 3;
          }
        }
      });
      for (let i = 0; i < set.length; i++) if (set[i]) g.buf[i] = col([0, F[2], F[3], F[1]][set[i]]);
      g.r(cx - 1, cy, 3, 2, T[0]); g.p(cx - 1, cy, T[1]);
    });
    return outline(s, 18, 11);
  }
  /* the bandshell (05 notes, derived): a quarter dome as concentric bands, the
     outer one lit, a stage lip; bulbs on its rim are drawn live */
  function shellSprite(R) {
    const w = 70, H = 44, cx = 35, base = 38;
    const s = mk(w, H, g => {
      const S = R.shell, Wd = R.wood;
      for (let y = 0; y <= base; y++) for (let x = 0; x < w; x++) {
        const dx = (x - cx) / 33, dy = (base - y) / 37, d = Math.sqrt(dx * dx + dy * dy);
        if (d > 1) continue;
        const band = Math.floor((1 - d) * 37 / 4);
        let c = band === 0 ? S[3] : band % 2 ? S[1] : S[2];
        if (band >= 4) c = S[0];
        if (band === 0 && x > cx) c = S[2];
        g.p(x, y, c);
      }
      g.r(1, base, w - 2, 4, Wd[2]); g.hl(1, base, w - 2, Wd[3]); g.hl(1, base + 3, w - 2, Wd[0]);
      for (let x = 4; x < w - 2; x += 6) g.vl(x, base + 1, 2, Wd[1]);
      g.r(3, base + 4, 3, 2, Wd[0]); g.r(w - 6, base + 4, 3, 2, Wd[0]);
    });
    return outline(s, cx + 1, H);
  }

  /* Groton (05 notes, section 8): red brick in sparse 3 x 1 chips, a cream
     cornice and window frames, windows 4 x 6 with a cross mullion, panes lit
     at night, a white cupola; light from the upper left */
  function brickFace(g, R, x0, y0, w, h, seed) {
    const B = R.brick;
    g.r(x0, y0, w, h, B[2]);
    g.vl(x0 + w - 1, y0, h, B[1]); g.vl(x0 + w - 2, y0, h, B[1]);
    for (let y = y0 + 2; y < y0 + h - 1; y += 3) for (let x = x0 + ((y >> 1) % 2 ? 1 : 4); x < x0 + w - 4; x += 7) {
      if (hash(x, y, seed) < 0.35) g.hl(x, y, 3, B[3]);
      else if (hash(x, y, seed + 1) < 0.25) g.hl(x, y, 3, B[1]);
    }
  }
  function windowAt(g, R, x, y, lit, k) {
    const T = R.trim, G = R.glass, Dk = R.dark;
    g.r(x - 1, y - 1, 6, 8, T[2]); g.hl(x - 1, y + 6, 6, T[3]);
    if (lit) {
      g.r(x, y, 4, 6, (k % 3) === 1 ? G[1] : G[2]);
      g.p(x, y, G[3]); g.p(x + 2, y + 3, k % 3 === 1 ? G[2] : G[3]);
    } else if (R.lit) {
      g.r(x, y, 4, 6, Dk[0]);
    } else {
      g.r(x, y, 4, 6, G[1]); g.p(x, y, G[3]); g.p(x + 1, y, G[2]); g.p(x, y + 1, G[2]);
    }
    g.vl(x + 2, y, 6, T[1]); g.hl(x, y + 3, 4, T[1]);
  }
  /* the schoolhouse: brick, two floors of windows, a pediment over the door,
     a slate roof under snow and a white cupola with a vane */
  function schoolSprite(R) {
    const w = 92, H = 60, top = 22;
    const wins = [];
    const s = mk(w, H, g => {
      const T = R.trim, Rf = R.roof, S = R.snow;
      // roof: slate under snow
      for (let y = 14; y < top; y++) { const ins = top - y; g.hl(ins, y, w - ins * 2, y < 17 ? S[3 - (y - 14 > 1 ? 1 : 0)] : Rf[1]); }
      g.hl(6, 13, w - 12, S[3]);
      g.hl(0, top - 1, w, T[3]);
      // cupola
      const cx = w >> 1;
      g.r(cx - 6, 7, 12, 7, T[2]); g.vl(cx - 6, 7, 7, T[3]); g.vl(cx + 5, 7, 7, T[1]);
      for (let x = cx - 4; x < cx + 5; x += 2) g.vl(x, 9, 4, Rf[0]);
      g.hl(cx - 7, 6, 14, T[3]); g.hl(cx - 5, 5, 10, Rf[1]); g.hl(cx - 4, 4, 8, Rf[2]); g.hl(cx - 2, 3, 4, Rf[2]);
      g.vl(cx, 0, 3, INK); g.hl(cx - 2, 1, 5, INK);
      // brick
      brickFace(g, R, 0, top, w, H - top, 7);
      g.hl(0, top, w, T[3]); g.hl(0, top + 1, w, T[1]);
      // windows: two floors
      for (let row = 0; row < 2; row++) for (let k = 0; k < 8; k++) {
        const x = 6 + k * 11 + (k > 3 ? 4 : 0), y = top + 6 + row * 15;
        if (row === 1 && (k === 3 || k === 4)) continue;
        const lit = R.lit && hash(k, row, 5) < 0.62;
        windowAt(g, R, x, y, lit, k + row);
        wins.push([x, y, lit]);
      }
      // door and pediment
      g.r(cx - 5, H - 15, 10, 15, T[2]); g.r(cx - 3, H - 13, 6, 13, R.lit ? R.glass[1] : R.dark[1]);
      for (let j = 0; j < 4; j++) g.hl(cx - 7 + j, H - 19 + j, 14 - j * 2, T[3 - (j === 3 ? 1 : 0)]);
      g.hl(cx - 7, H - 16, 14, T[2]);
      g.hl(0, H - 2, w, R.stone[1]); g.hl(0, H - 1, w, R.stone[0]);
    });
    const o = outline(s, (w >> 1) + 1, H);
    o.wins = wins.map(([x, y, lit]) => [x + 1 - o.ax, y + 1 - o.ay, lit]);
    return o;
  }
  function dormSprite(R, w, floors, seed) {
    const H = 18 + floors * 13, top = 16;
    const wins = [];
    const s = mk(w, H, g => {
      const T = R.trim, Rf = R.roof, S = R.snow, B = R.brick;
      for (let y = 6; y < top; y++) { const ins = Math.round((top - y) * 1.6); g.hl(ins, y, w - ins * 2, y < 9 ? S[3] : y < 10 ? S[2] : Rf[1]); }
      // chimneys
      for (const cx of [10, w - 15]) { g.r(cx, 0, 5, 9, B[2]); g.vl(cx, 0, 9, B[3]); g.vl(cx + 4, 0, 9, B[1]); g.hl(cx - 1, 0, 7, S[3]); }
      brickFace(g, R, 0, top, w, H - top, seed);
      g.hl(0, top, w, T[3]); g.hl(0, top + 1, w, T[2]);
      for (let row = 0; row < floors; row++) for (let k = 0; k * 10 + 6 < w - 6; k++) {
        const x = 5 + k * 10, y = top + 5 + row * 13;
        const lit = R.lit && hash(k + seed, row, 9) < 0.55;
        windowAt(g, R, x, y, lit, k + row + seed);
        wins.push([x, y, lit]);
      }
      g.hl(0, H - 2, w, R.stone[1]); g.hl(0, H - 1, w, R.stone[0]);
    });
    const o = outline(s, (w >> 1) + 1, H);
    o.wins = wins.map(([x, y, lit]) => [x + 1 - o.ax, y + 1 - o.ay, lit]);
    return o;
  }
  /* the chapel (05 notes, Lik and Mis-BUG): a stone tower about 18 px wide,
     its lit face and shade face 60 / 40, crenels, a 1 px ledge overhanging
     each side, pointed openings; a nave with pointed windows that glow at
     night inside 1 px tracery; a cross */
  function chapelSprite(R) {
    const w = 64, H = 82, tw = 18;
    const s = mk(w, H, g => {
      const St = R.stone, Rf = R.roof, S = R.snow, G = R.glass, lit = R.lit;
      // nave
      const ny = 44;
      for (let y = 30; y < ny; y++) { const ins = Math.round((ny - y) * 0.5); g.hl(tw - 1 + ins, y, w - tw + 1 - ins, y < 33 ? S[3] : y < 35 ? S[2] : Rf[1]); }
      g.r(tw, ny, w - tw, H - ny, St[2]); g.vl(w - 1, ny, H - ny, St[1]); g.hl(tw, ny, w - tw, St[3]);
      for (let k = 0; k < 3; k++) {
        const x = tw + 7 + k * 13;
        g.r(x, ny + 6, 5, 16, St[0]);
        g.r(x + 1, ny + 8, 3, 14, lit ? G[2] : G[1]); g.p(x + 2, ny + 7, lit ? G[2] : G[1]);
        if (lit) { g.p(x + 1, ny + 9, G[3]); g.vl(x + 3, ny + 15, 6, G[1]); }
        else g.p(x + 1, ny + 9, G[3]);
        g.vl(x + 2, ny + 9, 13, St[0]); g.hl(x + 1, ny + 14, 3, St[0]);
        g.r(x - 4, ny + 4, 2, H - ny - 4, St[3]); g.vl(x - 3, ny + 4, H - ny - 4, St[1]);
      }
      // tower: lit face and shade face
      g.r(0, 6, tw, H - 6, St[2]); g.r(11, 6, tw - 11, H - 6, St[1]);
      g.vl(0, 6, H - 6, St[3]);
      for (let x = 0; x < tw; x += 4) g.r(x, 3, 2, 3, x < 11 ? St[2] : St[1]);
      g.hl(0, 3, 2, St[3]);
      for (const ly of [6, 30]) { g.hl(-1 < 0 ? 0 : -1, ly, tw, St[3]); g.hl(0, ly + 1, tw, St[0]); }
      // belfry openings, pointed
      for (const ox of [3, 9]) { g.r(ox, 12, 3, 8, St[0]); g.p(ox + 1, 11, St[0]); }
      // the tower window, glowing
      g.r(6, 38, 5, 12, St[0]); g.r(7, 39, 3, 11, lit ? G[2] : G[1]); g.p(8, 37, St[0]);
      if (lit) g.p(7, 40, G[3]);
      g.vl(8, 40, 10, St[0]);
      // door, pointed
      g.r(5, H - 12, 7, 12, St[0]); g.r(6, H - 11, 5, 11, Rf[0]); g.p(8, H - 13, St[0]);
      // the cross on the tower's crenel line
      g.vl(9, 0, 4, St[3]); g.hl(8, 1, 3, St[3]);
      g.hl(0, H - 1, w, St[0]);
    });
    return outline(s, 10, H);
  }
  /* the rink barn: a long barrel roof under snow, a board front, a big
     double door with light at its seams at night, high windows */
  function rinkSprite(R) {
    const w = 76, H = 46, cx = 38, base = H;
    const s = mk(w, H, g => {
      const Wd = R.wood, S = R.snow, G = R.glass, Rf = R.roof, lit = R.lit;
      for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
        const dx = (x - cx) / 38, wallTop = 20;
        let top = wallTop - Math.round(18 * Math.sqrt(Math.max(0, 1 - dx * dx)));
        if (y < top) continue;
        let c = (x % 4 === 0) ? Wd[1] : Wd[2];
        if (x % 4 === 1) c = Wd[3];
        if (y < top + 2) c = S[3]; else if (y < top + 3) c = S[2];
        if (y === wallTop && x > 1 && x < w - 2) c = Wd[0];
        g.p(x, y, c);
      }
      // high windows along the arch
      for (let k = 0; k < 5; k++) { const x = 12 + k * 12; g.r(x, 13, 4, 4, Wd[0]); g.r(x + 1, 14, 2, 2, lit ? G[2] : G[1]); }
      // the double door
      g.r(cx - 12, base - 20, 24, 20, Wd[0]);
      g.r(cx - 11, base - 19, 10, 19, Wd[1]); g.r(cx + 1, base - 19, 10, 19, Wd[1]);
      g.line(cx - 11, base - 19, cx - 2, base - 1, Wd[0]); g.line(cx + 1, base - 1, cx + 10, base - 19, Wd[0]);
      g.vl(cx - 1, base - 19, 19, lit ? G[2] : Wd[0]); g.vl(cx, base - 19, 19, lit ? G[3] : Wd[0]);
      g.hl(cx - 12, base - 21, 24, Rf[1]);
      g.hl(0, H - 1, w, Wd[0]);
    });
    return outline(s, cx + 1, H);
  }
  /* a bare tree (05 notes): trunk 3 to 5 px, branches 1 px splitting at 30 to
     45 degrees, a 1 px snow line on top of each branch */
  function bareSprite(R, h, seed) {
    const w = Math.round(h * 0.9) | 1, cx = w >> 1;
    const s = mk(w, h, g => {
      const T = R.tree, S = R.snow, Rr = V6.rng(seed * 977 + 13);
      const m = new Uint8Array(w * h);
      const set = (x, y, v) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h && v > m[y * w + x]) m[y * w + x] = v; };
      const branch = (x, y, ang, len, d) => {
        const n = Math.max(1, Math.round(len));
        let px = x, py = y;
        for (let k = 1; k <= n; k++) {
          px = x + Math.sin(ang) * k; py = y - Math.cos(ang) * k;
          set(px, py, d > 2 ? 3 : 2);
          if (d > 3) set(px + 1, py, 3);
        }
        if (d <= 0) return;
        const spread = 0.42 + Rr() * 0.22;
        branch(px, py, ang - spread, len * (0.62 + Rr() * 0.12), d - 1);
        branch(px, py, ang + spread * 0.9, len * (0.6 + Rr() * 0.12), d - 1);
        if (d === 3 && Rr() < 0.5) branch(px, py, ang + (Rr() - 0.5) * 0.3, len * 0.5, d - 2);
      };
      const tH = Math.round(h * 0.34);
      for (let y = h - 1; y > h - 1 - tH; y--) { set(cx - 1, y, 4); set(cx, y, 4); set(cx + 1, y, 4); }
      branch(cx, h - tH, -0.1, h * 0.3, 4);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const v = m[y * w + x];
        if (!v) continue;
        g.p(x, y, v === 4 ? (x === cx - 1 ? T[2] : T[1]) : v === 3 ? T[1] : T[0] === T[1] ? T[1] : T[1]);
        // snow sits on branches that are more level than steep
        if (y > 0 && !m[(y - 1) * w + x] && (m[y * w + x - 1] || m[y * w + x + 1]) && y < h - tH) g.p(x, y - 1, S[3]);
      }
    });
    return outline(s, cx + 1, h);
  }
  /* an iron lamp post; its glass is lit at dusk and night */
  function lampSprite(R, on) {
    const s = mk(7, 30, g => {
      const I = R.iron, G = R.glass;
      g.hl(2, 0, 3, I[2]); g.hl(1, 1, 5, I[1]);
      g.r(1, 2, 5, 5, on ? G[2] : R.dark[0]); if (on) { g.p(2, 3, G[3]); g.p(3, 3, G[3]); } else g.p(2, 3, G[3]);
      g.vl(1, 2, 5, I[1]); g.vl(5, 2, 5, I[1]);
      g.hl(1, 7, 5, I[1]); g.hl(2, 8, 3, I[2]);
      g.r(3, 9, 1, 18, I[2]); g.vl(2, 9, 18, I[1]); g.vl(4, 9, 18, I[0]);
      g.r(1, 27, 5, 3, I[1]); g.hl(1, 27, 5, I[2]);
    });
    return outline(s, 4, 30);
  }
  /* the lantern where he stands now: a post, a hook, a lantern with a flame */
  function nowLanternSprite(R, f) {
    const s = mk(11, 26, g => {
      const Wd = R.wood, G = R.glass, Fl = PAL.flame;
      g.r(1, 4, 2, 22, Wd[2]); g.vl(1, 4, 22, Wd[3]); g.hl(1, 4, 8, Wd[2]); g.p(8, 5, Wd[1]);
      // lantern 5 x 8 hanging at x 6..10
      g.hl(6, 6, 3, INK); g.r(5, 7, 5, 1, INK);
      g.r(5, 8, 5, 6, INK);
      g.r(6, 9, 3, 4, Fl[1]);
      const tongue = [[7, 9, 1, 4], [6, 10, 3, 3], [7, 10, 1, 3]][f % 3];
      g.r(tongue[0], tongue[1], tongue[2], tongue[3], Fl[3]);
      g.p(7, 11, f === 1 ? Fl[5] : Fl[4]); g.p(7, 12, Fl[4]);
      g.r(5, 14, 5, 1, INK); g.hl(6, 15, 3, INK);
    });
    return outline(s, 2, 26);
  }

  /* a signpost (02 T1: the hover ring sits outside the ink): a 20 x 20 board
     in the topic's ramp, lit on top and left, the entry's icon on it, on a
     wooden post; a snow cap where it snows (saint11: snow on horizontal tops) */
  function postSprite(p, sky, snowy, mode) {
    const T = PAL.topic[p.topic] || PAL.topic.rink, Wd = PAL.wood;
    const S = PAL.sky[sky] ? PAL.sky[sky].snow : PAL.sky.night.snow;
    const lit = mode === 'lit';
    const P = p.n % 2 ? 9 : 14, w = 20, H = 20 + P;
    const s = mk(w, H, g => {
      // pole and foot
      g.r(8, 18, 4, P - 1, INK); g.vl(9, 18, P - 1, Wd[3]); g.vl(10, 18, P - 1, Wd[2]);
      g.r(6, H - 3, 8, 3, INK); g.hl(7, H - 3, 6, Wd[2]); g.hl(7, H - 2, 6, Wd[1]);
      // board: the topic's ramp, lit on top and left (lit one step brighter when its topic is chosen)
      g.rr(0, 0, w, 20, INK);
      g.r(1, 1, w - 2, 18, T[lit ? 2 : 1]);
      g.hl(1, 1, w - 2, T[lit ? 3 : 2]); g.vl(1, 1, 18, T[lit ? 3 : 2]);
      g.hl(1, 18, w - 2, T[0]); g.vl(w - 2, 1, 18, T[0]);
      if (p.kind === 'entry' && V6.icons) {
        const ic = V6.icons.get(p.icon);
        if (ic) g.blit(ic, 1, 1);
      }
      // snow settles on the board's top edge where it snows (saint11 Ice)
      if (snowy) {
        g.hl(1, 0, w - 2, S[2]);
        for (let x = 2; x < w - 2; x++) if (hash(x, p.n, 3) < 0.4) g.p(x, 1, S[1]);
      }
    });
    s.ax = w >> 1; s.ay = H - 1;
    return s;
  }
  /* a team pennant: a pole and a triangular flag in the rink ramp; it lifts in
     a gust (fx.sway) */
  function pennantSprite(p, up) {
    const T = PAL.topic.rink, Wd = PAL.wood;
    const rows = up ? [
      'kkkkkkkkkkkk..',
      'kAAAAAAAAAAAkk',
      'kaaaaaaaaaaaaak',
      'kBBBBBBBBBkkk..',
      'kbbbbbbkkk.....',
      'kbbkkkk........',
      'kkk............'
    ] : [
      'kkkkkkkkk....',
      'kAAAAAAAAkk..',
      'kaaaaaaaaaak.',
      'kBBBBBBBBkk..',
      'kbbbbbbkk....',
      'kbbbbkk......',
      'kbbkk........',
      'kkk..........'
    ];
    const flag = V6.sprite(rows, { k: INK, A: T[3], a: T[2], B: T[1], b: T[0] });
    const s = mk(16, 34, g => {
      g.r(1, 0, 4, 32, INK); g.vl(2, 0, 32, Wd[3]); g.vl(3, 0, 32, Wd[2]);
      g.p(2, 0, PAL.slate[8]); g.p(3, 0, PAL.slate[6]);
      g.blit(flag, 3, 2);
      g.r(0, 31, 6, 3, INK); g.hl(1, 31, 4, Wd[2]); g.hl(1, 32, 4, Wd[1]);
    });
    s.ax = 3; s.ay = 33;
    return s;
  }

  /* ----------------------------------------------- the rare foreground (1.5)
     Near the viewer and so in shadow (03 T18): a parked bicycle in the lane
     (05 notes: 12 x 7), a snowy stump, sea oats on the sand, a rail fence under
     snow. A lit edge on top, the body a step darker than the ground. */
  function fgSprite(kind, R, sky) {
    const ink = INK;
    if (kind === 'bike') {
      // a parked bicycle, side on: ink wheels, the light along their upper left (they would
      // be lost on the paving at night), a red diamond frame lit along its top tube
      return mk(24, 15, g => {
        const F = R.red, d = R.stone[1], rim = sky === 'day' ? R.stone[0] : R.stone[2];
        for (const [cx, cy] of [[5, 9], [18, 9]]) {
          for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2; g.p(Math.round(cx + Math.cos(t) * 5), Math.round(cy + Math.sin(t) * 5), a > 19 && a < 33 ? rim : sky === 'day' ? ink : d); }
          g.p(cx, cy, rim);
        }
        g.line(5, 9, 10, 10, F[1]); g.line(5, 9, 9, 4, F[1]); g.line(9, 4, 10, 10, F[1]);
        g.line(9, 4, 16, 4, F[2]); g.line(16, 5, 10, 10, F[1]); g.line(16, 4, 18, 9, F[0]);
        g.hl(7, 3, 4, ink); g.line(16, 4, 15, 1, ink); g.hl(14, 1, 4, ink);
        g.p(10, 10, d);
      });
    }
    if (kind === 'stump') {
      return mk(14, 10, g => {
        const W = R.log || R.wood, S = R.snow;
        g.r(3, 3, 8, 7, W[1]); g.vl(3, 3, 7, W[2]); g.vl(10, 3, 7, W[0]);
        g.hl(2, 2, 10, S[3]); g.hl(3, 1, 8, S[3]); g.hl(1, 3, 2, S[2]); g.hl(11, 3, 2, S[1]);
        g.r(0, 8, 14, 2, S[1]); g.hl(0, 8, 14, S[2]);
      });
    }
    if (kind === 'oats') {
      return mk(15, 16, g => {
        const F = R.frond;
        const blades = [[2, 9, -1], [4, 13, 0], [6, 15, 1], [8, 11, 1], [10, 14, 0], [12, 8, 1], [13, 6, -1]];
        blades.forEach(([x, h, lean]) => {
          for (let j = 0; j < h; j++) g.p(x + Math.round(lean * (j / h) * (j / h) * 2), 15 - j, j > h - 3 ? F[2] : F[1]);
          const tx = x + lean * 2;
          if (h > 10) { g.p(tx, 15 - h, F[3]); g.p(tx, 14 - h, F[3]); }
        });
      });
    }
    // a run of rail fence under snow: four posts, two rails that go on a little past the
    // ends, one of them slipped from its post, snow on every top
    return mk(86, 17, g => {
      const S = R.snow, W = R.wood;
      const rail = (x, y, w, dy) => { for (let i = 0; i < w; i++) { const yy = y + (dy ? Math.round(i / w * dy) : 0); g.p(x + i, yy - 1, S[(i * 7 + y) % 11 === 0 ? 2 : 3]); g.p(x + i, yy, W[2]); g.p(x + i, yy + 1, W[1]); } };
      rail(0, 6, 33, 0); rail(29, 6, 28, 0); rail(55, 6, 31, 0);
      rail(1, 12, 31, 0); rail(30, 12, 27, 3); rail(56, 12, 28, 0);
      for (const px of [3, 28, 54, 78]) { g.r(px, 3, 4, 14, W[1]); g.vl(px, 3, 14, W[2]); g.vl(px + 3, 3, 14, W[0]); g.hl(px - 1, 2, 6, S[3]); g.hl(px, 1, 4, S[3]); g.p(px + 4, 2, S[1]); }
    });
  }
  const FG = (() => {
    const out = [], R = k => REG[RI[k]];
    const add = (kind, k, dx) => { const g = R(k); if (g) out.push({ kind, r: g.r, x: g.x0 + dx }); };
    add('bike', 'beijing', 104); add('bike', 'beijing', 236);
    add('stump', 'ontario', 70); add('stump', 'ontario', 324);     // on the snow either side of the pond
    add('oats', 'florida', 30); add('oats', 'florida', 402);      // on the sand at either shore
    const g = R('groton');
    // the last one stands in the opening view, between the shell's window and the places
    if (g) for (let x = g.x1 - 172; x > g.x0 + 60; x -= 210) out.push({ kind: 'fence', r: g.r, x });
    return out;
  })();

  /* ---------------------------------------------------- art per sky (cache) */
  const ART = {};
  function art(sky) {
    if (ART[sky]) return ART[sky];
    const A = { sky };
    const th = r => theme(r, sky);
    // layers
    const farPal = RK.map((k, r) => { const t = th(r); return [0, pk(t.far[0]), pk(t.far[1]), pk(sky === 'day' ? t.far[0] : t.far[2]), pk(t.far[3])]; });
    const midPal = RK.map((k, r) => { const t = th(r); return [0, pk(t.mid[0]), pk(t.mid[1]), pk(t.mid[2]), pk(sky === 'day' ? t.mid[0] : t.mid[3])]; });
    const gPal = RK.map((k, r) => {
      const t = th(r), a = [0];
      [t.back, t.path, t.alt, t.fore, t.wet].forEach(q => q.forEach(h => a.push(pk(h))));
      a.push(pk(t.fore[3]));
      return a;
    });
    A.far = RK.map((k, r) => paintOne(farMap(r), farPal[r]));
    A.mid = RK.map((k, r) => paintOne(midMap(r), midPal[r]));
    const gm = groundMap(); A.ground = new V6.Surface(gm.w, gm.h); paintGround(gm, gPal, A.ground);
    A.deep = RK.map((k, r) => pk(th(r).fore[3]));
    // sprites
    const S = A.spr = {};
    LM.forEach((l, n) => {
      const R = th(l.r), key = l.kind + (l.seed || '') + (l.h || '') + (l.w || '') + (l.small ? 's' : '');
      if (S[key]) { l.key = key; return; }
      let s = null;
      switch (l.kind) {
        case 'bjWall': s = bjWall(R, l.w); break;
        case 'bjEnd': s = bjEnd(R); break;
        case 'bjGate': s = bjGate(R); break;
        case 'bjHouse': s = bjHouse(R); break;
        case 'ginkgo': s = ginkgo(R, l.seed, l.small); break;
        case 'pine': s = pineSprite(R, l.h, l.seed); break;
        case 'cabin': s = cabinSprite(R); break;
        case 'net': s = netSprite(R); break;
        case 'palm': s = { trunk: palmTrunk(R, l.h, l.lean), crown: palmCrown(R) }; break;
        case 'shell': s = shellSprite(R); break;
        case 'school': s = schoolSprite(R); break;
        case 'dorm': s = dormSprite(R, 74, 2, 3); break;
        case 'hall': s = dormSprite(R, 64, 3, 11); break;
        case 'chapel': s = chapelSprite(R); break;
        case 'rink': s = rinkSprite(R); break;
        case 'bare': s = bareSprite(R, l.h, l.seed); break;
        case 'lamp': s = { on: lampSprite(R, true), off: lampSprite(R, false) }; break;
        case 'lantern': s = [0, 1, 2].map(f => nowLanternSprite(R, f)); break;
        case 'lanterns': s = { f: [lanternSprite(R, 0), lanternSprite(R, 1)], wood: R.wood }; break;
        default: s = null;
      }
      S[key] = s; l.key = key;
    });
    A.fg = {};
    FG.forEach(f => { const k = f.kind + f.r; if (!A.fg[k]) { const sp = fgSprite(f.kind, th(f.r), sky); A.fg[k] = f.kind === 'bike' || f.kind === 'oats' ? sp : outline(sp); } f.key = k; });
    // glow maps for light pools (fx.glow): snow, ground and paving take the sky's warm lights
    const P = V6.skyPal(sky);
    const bases = [];
    RK.forEach((k, r) => { const t = th(r); [t.path, t.back, t.fore, t.alt].forEach(q => q.forEach(h => { if (bases.indexOf(h) < 0) bases.push(h); })); });
    A.glowMap = V6.fx && V6.fx.lit ? V6.fx.lit(bases, [...P.light, ...P.snowLight]) : {};
    // reflections: each colour mirrored into the water's (or the ice's) own ramp by brightness;
    // lights stay warm, one flame step down (Kingdom Two Crowns: darkened toward the water)
    A.refl = RK.map((k, r) => reflMap(th(r).wet, sky, RK[r] === 'ontario'));
    /* the same maps as open-addressed tables (512 slots), for the per-pixel pass */
    A.reflFast = A.refl.map((m, r) => {
      const keys = new Uint32Array(512), vals = new Uint32Array(512);
      m.forEach((v, c) => { let h = Math.imul(c ^ (c >>> 15), 0x2c1b3c6d) >>> 23; while (keys[h] !== 0 && keys[h] !== c) h = (h + 1) & 511; keys[h] = c; vals[h] = v; });
      return { keys, vals, w: th(r).wet.map(pk) };
    });
    ART[sky] = A;
    return A;
  }
  /* each palette colour -> the next darker step of its own ramp */
  let DARK = null;
  function darker() {
    if (DARK) return DARK;
    DARK = new Map();
    const walk = o => {
      if (Array.isArray(o)) { for (let i = o.length - 1; i > 0; i--) if (typeof o[i] === 'string' && typeof o[i - 1] === 'string' && !DARK.has(pk(o[i]))) DARK.set(pk(o[i]), pk(o[i - 1])); }
      else if (o && typeof o === 'object') for (const k in o) if (k !== 'leo') walk(o[k]);
    };
    walk(PAL);
    return DARK;
  }
  let DARKFAST = null;
  function darkFast() {
    if (DARKFAST) return DARKFAST;
    const keys = new Uint32Array(512), vals = new Uint32Array(512);
    darker().forEach((v, c) => { let h = Math.imul(c ^ (c >>> 15), 0x2c1b3c6d) >>> 23; while (keys[h] !== 0 && keys[h] !== c) h = (h + 1) & 511; keys[h] = c; vals[h] = v; });
    return (DARKFAST = { keys, vals });
  }
  const FLAMES = new Set(PAL.flame.map(h => col(h)));
  function reflMap(wet, sky, ice) {
    const m = new Map(), ramp = wet.map(pk).slice().reverse().slice(ice ? 0 : 1);   // dark .. light (water: not the deepest)
    const all = new Set();
    const walk = o => { if (typeof o === 'string' && o[0] === '#') all.add(o); else if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') for (const k in o) walk(o[k]); };
    walk(PAL);
    all.forEach(h => {
      const c = pk(h);
      if (FLAMES.has(c)) { const i = PAL.flame.indexOf(h); m.set(c, pk(PAL.flame[Math.max(0, i - (ice ? 1 : 2))])); return; }
      const l = luma(c) / 255;
      const k = clamp(Math.floor((ice ? 0.35 + l * 0.65 : l * 0.9) * ramp.length), 0, ramp.length - 1);
      m.set(c, ramp[k]);
    });
    return m;
  }

  /* ------------------------------------------------------------- his run
     For the far posts and the places. Two strides of 20 px in six frames: he
     lands on the front foot, pushes off over it (it goes back the 8 px he
     moves), flies; then the other leg. The scene steps it itself (runStep):
     RUN.adv is what he moves on entering each frame, as leo.js's walk, so the
     planted foot stays where it landed. Its name says walk, so sound.js plays
     a step at each contact. */
  const RUN = { action: 'trail-runwalk', adv: [5, 8, 7, 5, 8, 7] };
  if (V6.leo && V6.leo.defineAction) {
    const AB = [[-4, 2], [-3, 5]], AF = [[1, 4], [4, 2]], AM = [[-1, 3], [1, 5]];     // his arms, bent: behind, ahead, passing
    const hipN = (x, y) => [-1 + x, y], hipF = (x, y) => [1 + x, y];
    // the leg that lands and pushes, the leg that swings through: [knee, ankle], the foot
    const LAND = [[4, -9], [4, -5]], KICK = [[0, -8], [-5, -9]];
    const PUSH = [[-1, -8], [-4, -5]], SWING = [[5, -10], [3, -7]];
    const OFF = [[-3, -8], [-7, -8]], REACH = [[5, -10], [7, -6]];
    const fr = (near, o, a, b) => {
      const h = o.b[1] - 12, L1 = [a, b].map((q, i) => [((i === 0) === near ? hipN : hipF)(1, h), q[0], q[1]]);
      const f = { d: 60, lean: 2, b: o.b, up: o.up || 0, fl: o.fl };
      f.ln = near ? L1[0] : L1[1]; f.lf = near ? L1[1] : L1[0];
      f.fn = near ? o.f[0] : o.f[1]; f.ff = near ? o.f[1] : o.f[0];
      f.an = near ? o.a[0] : o.a[1]; f.af = near ? o.a[1] : o.a[0];
      return f;
    };
    const three = near => [
      fr(near, { b: [0, 1], f: ['flat', 'up'], a: [AB, AF], fl: 'r1' }, LAND, KICK),
      fr(near, { b: [0, 0], f: ['toe', 'up'], a: [AM, AM], fl: 'r0' }, PUSH, SWING),
      fr(near, { b: [0, 0], up: 2, f: ['toe', 'heel'], a: [AF, AB], fl: 'r2' }, OFF, REACH)
    ];
    V6.leo.defineAction(RUN.action, { loop: true, still: 1, frames: three(true).concat(three(false)) });
  }

  /* ---------------------------------------------------------------- scene */
  V6.scene('trail', {
    kind: 'world', title: 'The trail', zoom: 1,
    create(ctx) { return makeScene(ctx); }
  });

  function makeScene(ctx) {
    const layer = ctx.layer;
    const st = {
      W: V6.stage.W, H: V6.stage.H, GY: 140, GYt: 140,
      view: 'home', topic: null, entry: null, entered: false,
      camX: 0, look: null, eye: null, pan: 0,
      hold: 0, job: null, run: null, cut: null, looking: false,
      near: null, at: null, target: null, hover: null, focusPost: null,
      textBottom: 0, textRight: 0, lines: 1, tight: false, eras: null,
      region: -1, named: -1, plateT: -1,
      pointer: null, waveAt: null,
      logo: 1, logoT: 1, hint: true,
      lastEmote: -9, breathT: 2,
      prints: [], lastPrint: null, printSide: 0,
      skyKey: null, now: 0, started: false
    };
    const L = V6.leo.make({ outfit: 'base', x: START, y: 0, facing: -1, case: true });
    let A = null;

    /* ambient systems */
    const fx = V6.fx;
    const SYS = {
      stars: fx.stars({ seed: 21, on: null }),
      snow: fx.snow({ seed: 23, density: 1.1 }),
      leaves: fx.leaves({ seed: 25, kind: 'ginkgo' }),
      flies: fx.fireflies({ seed: 27 }),
      birds: fx.birds({ seed: 29, size: 5 }),
      gusts: fx.gusts({ seed: 31 }),
      smokeCabin: fx.smoke({ seed: 33, lean: 4 }),
      smokeBj: fx.smoke({ seed: 35, lean: 3, every: 0.42 })
    };
    const scratch = { s: null };

    /* -------------------------------------------------------------- the UI */
    const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
    const intro = el('div', 'tr-intro');
    const introP = el('p', 'tr-line', D.person.intro || '');
    const moreP = el('p', 'tr-more', D.person.more || '');
    intro.append(introP, moreP);
    const hint = el('p', 'tr-hint');
    const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    hint.textContent = coarse ? 'Tap the path to walk back' : 'Walk back with the arrow keys or click the path';
    layer.append(intro, hint);

    const eras = el('div', 'tr-eras'); eras.setAttribute('role', 'group'); eras.setAttribute('aria-label', 'Places');
    const eraBtns = D.regions.map((g, r) => {
      const b = el('button', 'tr-era', g.name); b.type = 'button';
      b.addEventListener('click', () => goRegion(r));
      eras.appendChild(b);
      return b;
    });
    const chips = el('div', 'tr-chips'); chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Topics');
    const chipBtns = D.topics.map(tp => {
      const b = el('button', 'tr-chip'); b.type = 'button'; b.dataset.topic = tp.key;
      b.setAttribute('aria-pressed', 'false');
      const T = PAL.topic[tp.key];
      if (T) { b.style.setProperty('--c0', T[0]); b.style.setProperty('--c1', T[1]); b.style.setProperty('--c2', T[2]); b.style.setProperty('--c3', T[3]); }
      const im = el('img', 'tr-chip-icon'); im.alt = ''; im.decoding = 'async';
      b._icon = tp.icon; b.appendChild(im);
      b.appendChild(el('span', 'tr-chip-name', tp.name));
      b.addEventListener('click', () => V6.go(st.topic === tp.key && st.view === 'topics' ? { view: 'topics', topic: null } : { view: 'topics', topic: tp.key }));
      chips.appendChild(b);
      return b;
    });
    const plate = el('div', 'tr-place frame'); plate.setAttribute('aria-hidden', 'true');
    const plateName = el('p', 'tr-place-name'), plateLine = el('p', 'tr-place-line');
    plate.append(plateName, plateLine); plate.hidden = true;
    layer.append(chips, eras, plate);

    /* the posts: a real button each, in trail order */
    const trailList = [];
    POSTS.forEach(p => { if (trailList.indexOf(p.i) < 0) trailList.push(p.i); });
    trailList.sort((a, b) => postOf(a).x - postOf(b).x);
    function postOf(i) { return POSTS.find(p => p.kind === 'entry' && p.i === i) || POSTS.find(p => p.i === i); }
    POSTS.forEach(p => {
      const label = p.title + ', ' + p.when;
      const b = V6.ui.hotspot(layer, {
        x: -200, y: 0, w: 22, h: 36, label, plate: 'top', className: 'tr-post',
        onEnter: () => { st.hover = p; },
        onLeave: () => { if (st.hover === p) st.hover = null; },
        onActivate: () => activatePost(p)
      });
      if (b._plate) {
        b._plate.textContent = '';
        b._plate.append(el('span', 'tr-pt', p.title), el('span', 'tr-pw', p.when));
      }
      b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { st.focusPost = p; st.look = p.x; } });
      b.addEventListener('blur', () => { if (st.focusPost === p) { st.focusPost = null; st.look = null; } });
      V6.hot.track(b, p.key);
      p.btn = b; p.sx = null;
    });

    /* --------------------------------------------------------- layout */
    const stageEl = document.getElementById('stage');
    function safe() { return V6.ui && V6.ui.safe ? V6.ui.safe() : { top: 0, bottom: 0, right: 0 }; }
    function groundTarget() {
      const s = safe(), H = st.H;
      let gy = Math.round(H * (V6.stage.portrait ? 0.64 : 0.72));
      gy = Math.min(gy, H - s.bottom - 10);
      return Math.max(Math.min(gy, H - 24), Math.min(H - 24, s.top + (st.tight ? 46 : 70)));
    }
    /* the shell's own windows over the stage, in art px (hidden ones left out) */
    function hudBox(id) {
      const e = document.getElementById(id), px = V6.stage.px || 2;
      const r = e && e.getBoundingClientRect(), o = stageEl ? stageEl.getBoundingClientRect() : { left: 0, top: 0 };
      if (!r || !r.width || !r.height || getComputedStyle(e).visibility === 'hidden') return null;
      return { x0: Math.floor((r.left - o.left) / px), y0: Math.floor((r.top - o.top) / px), x1: Math.ceil((r.right - o.left) / px), y1: Math.ceil((r.bottom - o.top) / px) };
    }
    /* the name on one line, or on two where the tabs or the Variations button would cover its end */
    function countLines() {
      const px = V6.stage.px || 2, x = Math.max(4, Math.round(20 / px)), y = Math.max(5, Math.round(16 / px));
      const sz = V6.font && V6.font.logo ? V6.font.logo.size(1) : { w: 196, h: 20 };
      if (st.W < x * 2 + sz.w) return 2;
      return ['tabs', 'vars-toggle'].some(id => { const b = hudBox(id); return b && b.y0 < y + sz.h && b.x0 < x + sz.w + 4 && b.x1 > x; }) ? 2 : 1;
    }
    function lines() { return st.lines; }
    function logoBox() {
      const px = V6.stage.px || 2, sz = V6.font && V6.font.logo ? V6.font.logo.size(lines()) : { w: 196, h: 20 };
      const x = Math.max(4, Math.round(20 / px));
      return { x, y: Math.max(5, Math.round(16 / px)), w: sz.w, h: sz.h };
    }
    function layoutUI() {
      const s = safe(), W = st.W, px = V6.stage.px || 2, gut = Math.max(4, Math.round(16 / px));
      const home = st.view === 'home', narrow = W < 300 || V6.stage.portrait;
      st.lines = countLines();
      const lb = logoBox();
      // topic chips under the HUD, in as many rows as fit beside the panel; where the panel is a
      // sheet and leaves no room for them and the scene both, they wait until it closes
      V6.place(chips, gut, s.top + 3, W - gut * 2 - s.right);
      chips.hidden = false;
      const chipH = Math.ceil(chips.offsetHeight / px);
      st.tight = !home && V6.stage.portrait && V6.ui.panel.isOpen() && st.H - s.bottom - (s.top + 3 + chipH) < 52;
      chips.hidden = st.tight;
      st.GYt = groundTarget();
      // the intro under the name, the hint under that; its second line only where there is room
      const introW = Math.min(W - lb.x * 2, Math.max(236, lb.w + 40));
      V6.place(intro, lb.x + 1, lb.y + lb.h + 5, introW);
      const under = () => lb.y + lb.h + 5 + Math.ceil(intro.offsetHeight / px) + 3;
      const hh = Math.ceil(hint.offsetHeight / px);
      moreP.hidden = V6.stage.portrait;
      if (home && !moreP.hidden && under() + hh > st.GYt - 42) moreP.hidden = true;
      V6.place(hint, lb.x + 1, under(), Math.min(W - lb.x * 2, 220));
      // places: bottom right, clear of the variations window and the panel; put away where the
      // panel leaves them no place of their own
      eras.hidden = false;
      const ew = Math.ceil(eras.offsetWidth / px), eh = Math.ceil(eras.offsetHeight / px);
      let ex = W - s.right - ew - gut, ey = Math.max(st.GYt + K.path + 4, st.H - eh - gut - (narrow ? s.bottom : 0));
      if (narrow) ex = Math.round((W - ew) / 2);
      const vt = hudBox('vars-toggle'), vb = hudBox('vars-body');
      const over = b => !!b && ex < b.x1 + 3 && ex + ew > b.x0 - 3 && ey < b.y1 && ey + eh > b.y0;
      if (over(vt)) ey = vt.y0 - eh - 4;
      eras.hidden = ex < 2 && !narrow || ey < st.GYt + K.path + 3 || over(vb) || V6.stage.portrait && V6.ui.panel.isOpen();
      V6.place(eras, Math.max(2, ex), ey);
      st.eras = eras.hidden ? null : { x0: ex, y0: ey, x1: ex + ew, y1: ey + eh };
      st.textBottom = home ? under() + hh : chips.hidden ? s.top : s.top + 3 + chipH;
      st.textRight = home ? Math.max(lb.x + lb.w, inkRight(introP), moreP.hidden ? 0 : inkRight(moreP)) : gut + Math.ceil(chips.offsetWidth / px);
      placePlate();
    }
    /* where the words of a paragraph end, in art px (its box is wider) */
    function inkRight(p) {
      if (!p.firstChild) return 0;
      const q = document.createRange(); q.selectNodeContents(p.firstChild);
      return Math.ceil((q.getBoundingClientRect().right - (stageEl ? stageEl.getBoundingClientRect().left : 0)) / (V6.stage.px || 2));
    }
    /* a place's name: in the sky over the signs, else under the path beside whatever is open
       there, else in the sky at the right; where none of those is free it stays away (the place
       buttons say where he is) */
    function placePlate() {
      if (plate.hidden) return;
      const s = safe(), px = V6.stage.px || 2, W = st.W - s.right, GY = st.GYt;
      const pw = Math.ceil(plate.offsetWidth / px), ph = Math.ceil(plate.offsetHeight / px);
      const mid = Math.max(4, Math.round((W - pw) / 2)), low = GY + K.path + 4, right = W - pw - 5;
      const boxes = ['tabs', 'vars-toggle', 'vars-body'].map(hudBox).concat(st.eras).filter(Boolean);
      const free = (x, y) => x >= 3 && y >= 3 && x + pw <= W - 2 && y + ph <= st.H - 2
        && (y + ph <= GY - 42 || y >= GY + K.path + 3)
        && (y >= st.textBottom + 5 || x > st.textRight + 4)
        && !boxes.some(b => x < b.x1 + 3 && x + pw > b.x0 - 3 && y < b.y1 + 3 && y + ph > b.y0 - 3);
      const vb = hudBox('vars-body'), up = Math.min(GY - 78, GY - 46 - ph);
      const at = [[mid, Math.max(st.textBottom + 6, up)], [mid, low], [vb ? vb.x1 + 6 : mid, low], [right, Math.max(s.top + 5, up)]].find(q => free(q[0], q[1]));
      if (at) V6.place(plate, at[0], at[1]); else plate.hidden = true;
    }

    /* ---------------------------------------------------- the camera */
    const vis = () => st.W - safe().right;
    function camFor(x, facing) {
      const v = vis(), lead = Math.round(v * K.cam.lead) * (facing || 0);
      return clamp(x - v / 2 + lead, WX0 + 160, END + safe().right - st.W);
    }
    function camTarget() {
      if (st.look !== null) return camFor(st.look, 0);
      // he is coming in from outside the view: it waits for him where he will stand
      if (st.eye !== null) return camFor(st.eye, 0);
      // a trackpad swipe looks along the trail, never past either end of it (and does not pile up there)
      const base = camFor(L.x, st.run || L.busy ? L.facing : 0);
      const lo = WX0 + 160, hi = Math.max(lo, END + safe().right - st.W);
      const t = clamp(base + st.pan, lo, hi);
      st.pan = t - base;
      return t;
    }

    /* ------------------------------------------------------- moving him */
    function emote(kind) { if (st.now - st.lastEmote < K.emoteGap) return; st.lastEmote = st.now; L.emote(kind); }
    function stopAll() { st.run = null; st.job = null; st.eye = null; }
    /** walk, or run when it is further, to x; then onArrive */
    function moveTo(x, o) {
      o = o || {};
      x = clamp(Math.round(x), WX0 + 170, END - 8);
      st.run = null; st.at = null; st.eye = null;
      const seen = Math.round(st.camX);
      st.pan = 0; st.look = null;
      const arrive = () => { st.run = null; st.eye = null; if (o.face) L.facing = o.face; if (o.onArrive) o.onArrive(); };
      if (!V6.motion || x === L.x) { L.walkTo(x, { onArrive: arrive }); if (o.face) L.facing = o.face; return; }
      const dir = x > L.x ? 1 : -1, sx = x - seen, V = vis(), inView = sx > 0 && sx < V;
      // the view had gone on without him (a swipe, Tab along the posts) to where he is wanted:
      // he comes in from its edge on his side
      const edge = dir > 0 ? seen - 14 : seen + V + 14;
      if (inView && (edge - L.x) * dir > 0) { L.x = edge; st.eye = x; }
      const d = Math.abs(x - L.x), R = K.run;
      if (d <= R.near) { L.walkTo(x, { speed: clamp(d / 1.2, K.walk, K.clickMax), onArrive: arrive }); return; }
      // the run: strides of 20 px, the flight between two steps a little longer or shorter
      // so that the last one lands him R.end px from x
      const cut = d > R.far && !inView, len = cut ? R.into * R.stride : d - R.end - RUN_IN;
      const n = Math.max(1, Math.round(len / R.stride));
      const extra = cut ? 0 : len - n * R.stride;
      st.run = { to: x, dir, arrive, n, extra, cut: cut ? R.out : -1, k: 0, tk: 0, step: 0,
        ms: clamp(R.time * 1000 / ((n + (cut ? R.out : 0)) * 3), R.ms[0], R.ms[1]) };
      L.stop(); L.facing = dir;
      // the leg he starts on: the near one lands last, as his walk begins
      st.run.k = ((cut ? R.out : 0) + n) % 2 ? 3 : 0;
      L.x += dir * 3;
      runPose();
    }
    const RUN_IN = 6;                // the px of the first step out and of the last into the walk
    function runPose() { L.set(RUN.action, { hold: st.run.k, frame: st.run.k }); }
    /** the next frame of the run, and what it moves him */
    function runStep() {
      const r = st.run, R = K.run;
      if (r.k % 3 === 0) {
        // on a planted foot: the place changes round him, or the run is over and he walks the rest
        if (r.cut === 0) { r.cut = -1; cutTo(r.to - r.dir * (r.n * R.stride + R.end + 3)); }
        else if (r.cut < 0 && r.step >= r.n) {
          const { to, dir, arrive } = r;
          st.run = null;
          L.x += dir * 3;            // his walk begins with that foot 3 px further back under him
          L.walkTo(to, { speed: K.clickMax, onArrive: arrive });
          return;
        }
      }
      r.k = (r.k + 1) % 6;
      let adv = RUN.adv[r.k];
      if (r.k % 3 === 2 && r.cut < 0 && r.extra) {
        const a = Math.round(r.extra * (r.step + 1) / r.n) - Math.round(r.extra * r.step / r.n);
        adv += a;
      }
      L.x += r.dir * adv;
      if (r.k % 3 === 0) { if (r.cut > 0) r.cut--; else r.step++; footprint(L.x + r.dir * 4); }
      runPose();
    }
    /** the place dissolves into the one round x; he stays where he is on the screen */
    function cutTo(x) {
      const sx = L.x - st.camX, V = vis(), seen = sx > 0 && sx < V, was = Math.round(st.camX);
      L.x = x;
      st.camX = clamp(x - (seen ? Math.round(sx) : V / 2), WX0, WX1 - st.W);
      // by: from the new place's camera to the old one's, so both go by under the same steps
      st.cut = { by: was - Math.round(st.camX), t: 0, sky: SKY.cur, seen, still: false };
      SKY.cur = SKY.from = regionAt(st.camX + V / 2); SKY.u = 1;
      st.lastPrint = null;
    }
    /** the view alone goes to camera x cam; he stays where he is, in both */
    function lookTo(cam) {
      const was = Math.round(st.camX);
      st.camX = cam;
      st.cut = { by: was - Math.round(cam), t: 0, sky: SKY.cur, seen: false, still: true };
      SKY.cur = SKY.from = regionAt(cam + vis() / 2); SKY.u = 1;
    }
    /* where he stands to read a post: beside it, on the side he comes from, unless something
       stands there already (a lamp, a tree, the palm); then he goes on past it and turns */
    const STAND = LM.filter(l => l.kind === 'lamp' || l.kind === 'bare' || l.kind === 'palm' || l.kind === 'pine' || l.kind === 'ginkgo').map(l => l.x);
    const taken = x => STAND.some(q => Math.abs(q - x) < 13);
    function readSpot(p, side) {
      let from = side || (L.x < p.x ? -1 : 1);
      if (taken(p.x + from * K.beside) && !taken(p.x - from * K.beside)) from = -from;
      return { x: p.x + from * K.beside, face: -from };
    }
    function activatePost(p) {
      if (V6.hot.burst && V6.motion) V6.hot.burst(p.x, st.GY + K.postY - 26, { kind: 'sparkle', col: (PAL.topic[p.topic] || [])[2] });
      // a second click while he is on his way: the card opens now, and he gets there behind it
      if (st.job && st.job.post === p && st.job.kind === 'post') { finishJob(); return; }
      emote('!');
      const s = readSpot(p);
      st.job = { kind: 'post', post: p, phase: 'walk' };
      moveTo(s.x, {
        face: s.face,
        onArrive: () => {
          L.facing = s.face; st.at = p;
          if (!st.job || st.job.post !== p) { if (st.entry !== null) L.set('read'); return; }
          L.set('read');
          st.job.phase = 'read'; st.job.t = 0;
          if (!V6.motion) openCard(p);      // motion off: moveTo arrives at once, and the card opens
        }
      });
    }
    /* the card steps through the posts in trail order: in the topics view, the
       chosen topic's posts (when the entry is one of them), else all of them */
    function listFor(i) {
      if (st.view === 'topics' && st.topic) {
        const l = trailList.filter(j => D.entries[j] && D.entries[j].d === st.topic);
        if (l.indexOf(i) >= 0) return l;
      }
      return trailList.slice();
    }
    function openCard(p) {
      st.job = null;
      st.selfOpen = p.i;
      V6.ui.card.open(p.i, { list: listFor(p.i) });
    }
    function finishJob() {
      const j = st.job;
      if (j && j.kind === 'post') openCard(j.post);
    }
    /* where a place button takes him: under the lanterns by the gate, by the
       cabin's door, in front of the bandshell (clear of the posts), by the lantern now */
    function placeSpot(r) {
      const R = REG[r];
      if (!R) return START;
      return RK[r] === 'groton' ? START
        : RK[r] === 'beijing' ? R.x0 + 196
          : RK[r] === 'ontario' ? R.x0 + 108
            : (LM.find(l => l.kind === 'shell') || { x: R.x0 + 120 }).x + 4;
    }
    /* motion off: an arrow key steps him, at once, to the next post that way
       (beside it, facing it, the marker over it) or the next place */
    function stepTo(dir) {
      let best = null, bd = 1e9, post = null, face = dir;
      const consider = (tx, p, f) => {
        const d = (tx - L.x) * dir;
        // two posts can be read from (nearly) one spot between them: the nearer first, then he turns
        const turn = d >= 0 && p && st.at && (p.x - st.at.x) * dir > 0;
        if (!turn && d < 4 || d > bd || d === bd && !(p && post && (post.x - p.x) * dir > 0)) return;
        bd = d; best = tx; post = p || null; face = f || dir;
      };
      POSTS.forEach(p => { const s = readSpot(p, -dir); consider(s.x, p, s.face); });
      RK.forEach((k, r) => consider(placeSpot(r)));
      consider(REG[0].x0 + 24);
      if (best === null) return;
      stopAll(); st.pan = 0; st.look = null;
      L.walkTo(best, {}); L.facing = face;
      st.at = post;
      const r = regionAt(L.x);
      if (r !== st.region) { st.region = r; showPlate(r); }
    }
    function goRegion(r) {
      const R = REG[r];
      if (!R) return;
      const spot = placeSpot(r);
      st.job = { kind: 'era', r };
      moveTo(spot, { face: RK[r] === 'groton' ? -1 : 0, onArrive: () => { st.job = null; showPlate(r); } });
      if (!V6.motion) { st.job = null; showPlate(r); }
    }
    function goTopic(key) {
      const list = POSTS.filter(p => p.topic === key && p.kind === 'entry');
      if (!list.length) return;
      let best = list[0];
      list.forEach(p => { if (Math.abs(p.x - L.x) < Math.abs(best.x - L.x)) best = p; });
      st.target = best;
      const s = readSpot(best);
      emote(({ rink: '!', music: 'note', research: '?', build: 'dots', shared: 'heart' })[key] || '!');
      st.job = { kind: 'topic', post: best };
      moveTo(s.x, { face: s.face, onArrive: () => { st.job = null; L.facing = s.face; L.set('look'); st.at = best; } });
    }

    /* ---------------------------------------------------- the place plate */
    function showPlate(r) {
      const g = D.regions[r];
      if (!g) return;
      plateName.textContent = g.name; plateLine.textContent = g.line;
      plate.hidden = false;
      plate.classList.remove('pop'); void plate.offsetWidth; plate.classList.add('pop');
      st.plateT = st.now; st.named = r;
      placePlate();
      eraBtns.forEach((b, k) => { if (k === r) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current'); });
      if (V6.ui.say) V6.ui.say(g.name + '. ' + g.line);
    }

    /* ---------------------------------------------------------- routing */
    function syncChips() {
      chipBtns.forEach(b => b.setAttribute('aria-pressed', String(st.view === 'topics' && st.topic === b.dataset.topic)));
    }
    function applyView(view, params, info) {
      const prevView = st.view, prevTopic = st.topic, prevEntry = st.entry;
      st.view = view; st.topic = view === 'topics' ? params.topic || null : null; st.entry = params.entry === undefined ? null : params.entry;
      const first = info.enter || !st.started;
      st.started = true;
      layer.classList.toggle('tr-home', view === 'home');
      layer.classList.toggle('tr-topics', view === 'topics');
      st.logoT = view === 'home' ? 1 : 0;
      if (!V6.motion || first) st.logo = st.logoT;
      syncChips();
      if (first) {
        stopAll();
        st.cut = null;
        L.stop(); L.x = START; L.facing = -1; L.set('idle'); st.at = null;
        st.region = st.named = regionAt(L.x);
        eraBtns.forEach((b, k) => { if (k === st.region) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current'); });
      }
      // an entry: he stands at its post, reading
      if (st.entry !== null && st.entry !== prevEntry) {
        const p = postOf(st.entry);
        if (st.selfOpen === st.entry) { st.selfOpen = null; }
        else if (p) {
          const s = readSpot(p);
          if (first || !V6.motion) { stopAll(); L.walkTo(s.x, {}); L.x = s.x; L.facing = s.face; L.set('read'); st.at = p; }
          else { st.job = null; moveTo(s.x, { face: s.face, onArrive: () => { L.facing = s.face; L.set(st.entry !== null ? 'read' : 'idle'); st.at = p; } }); }
        }
      } else if (st.entry === null && prevEntry !== null && L.action === 'read') L.set('idle');
      // a topic: its posts lit, the others dimmed, the panel, a walk to the nearest
      if (view === 'topics' && st.topic && st.topic !== prevTopic) {
        if (st.entry === null) {
          if (first || !V6.motion) {
            const list = POSTS.filter(p => p.topic === st.topic && p.kind === 'entry');
            let best = list[0];
            list.forEach(p => { if (Math.abs(p.x - L.x) < Math.abs(best.x - L.x)) best = p; });
            if (best) { const s = readSpot(best); stopAll(); st.target = st.at = best; L.walkTo(s.x, {}); L.x = s.x; L.facing = s.face; L.set('look'); }
          } else goTopic(st.topic);
        }
        openPanelSoon(first);
      } else if (view === 'topics' && st.topic && !(V6.ui.panel.isOpen() && V6.ui.panel.topic() === st.topic)) openPanelSoon(first);
      // home again: back to now, by the lantern
      if (view === 'home' && prevView !== 'home' && !first && st.entry === null) {
        st.job = { kind: 'home' };
        moveTo(START, { face: -1, onArrive: () => { st.job = null; L.facing = -1; showPlate(RI.groton); } });
      }
      if (first) snapCamera();
      layoutUI();
    }
    let panelTimer = 0;
    /* the panel opens as he sets off (a direct load or motion off: at once) */
    function openPanelSoon(now) {
      clearTimeout(panelTimer);
      const t = st.topic;
      const go = () => { if (st.view === 'topics' && st.topic === t && V6.active() === 'trail' && !V6.ui.panel.isOpen()) V6.ui.panel.open({ topic: t }); };
      if (now || !V6.motion) { go(); return; }
      panelTimer = setTimeout(go, 220);
    }
    function snapCamera() { st.GY = st.GYt = groundTarget(); st.camX = camTarget(); }

    /* ---------------------------------------------------------- input */
    const HOLD = { ArrowLeft: -1, ArrowRight: 1, a: -1, d: 1 };
    /* a and A are one key (Shift can change between press and release) */
    const holdKey = ev => (ev.key && ev.key.length === 1 ? ev.key.toLowerCase() : ev.key);
    const held = new Set();
    function onKeyUp(ev) {
      // only the keys this scene took: an arrow pressed in the card or the panel is theirs
      const k = holdKey(ev);
      if (!HOLD[k] || !held.has(k)) return;
      held.delete(k);
      updateHold();
    }
    function releasePostFocus() {
      const a = document.activeElement;
      if (a && a.classList && a.classList.contains('tr-post')) a.blur();
      st.focusPost = null; st.look = null;
    }
    function updateHold() {
      let dir = 0;
      held.forEach(k => { dir = HOLD[k]; });
      st.hold = dir;
      if (!dir && !st.job && !st.run && (L.action === 'walk')) L.stop();
    }
    function onBlur() { held.clear(); updateHold(); }
    document.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    // a horizontal swipe on a trackpad pans; the vertical wheel is left alone
    function onWheel(ev) {
      if (V6.active() !== 'trail' || layer.hidden) return;
      if (Math.abs(ev.deltaX) <= Math.abs(ev.deltaY) * 1.2 || Math.abs(ev.deltaX) < 1) return;
      st.pan = clamp(st.pan + ev.deltaX / (V6.stage.px || 2), -900, 900);
    }
    if (stageEl) stageEl.addEventListener('wheel', onWheel, { passive: true });

    /* ------------------------------------------------------ the frame */
    function ensureArt() {
      const sky = V6.sky || 'night';
      if (!A || A.sky !== sky) { A = art(sky); st.skyKey = null; }
    }
    function update(dt, t) {
      st.now += dt;
      const motion = V6.motion;
      // the ground line follows the HUD and the panel
      st.GYt = groundTarget();
      if (!motion || Math.abs(st.GY - st.GYt) > 60 && !st.started) st.GY = st.GYt;
      else if (st.GY !== st.GYt) { const d = st.GYt - st.GY; st.GY += Math.sign(d) * Math.max(1, Math.round(Math.abs(d) * Math.min(1, dt * 9))); if (Math.abs(st.GYt - st.GY) < 1) st.GY = st.GYt; }
      L.y = st.GY + K.leoY;
      // walking while a key is held (motion off: the key steps him instead, see stepTo)
      if (st.hold && !st.job && motion) {
        const edge = st.hold < 0 ? WX0 + 170 : END - 8;
        if (!L.busy || L.action !== 'walk' || Math.sign(L.facing) !== st.hold) {
          st.run = null; st.look = null; st.eye = null; st.pan = 0; st.at = null;
          L.walkTo(edge, { speed: K.walk });
        }
      }
      if (st.hold && st.hint) { st.hint = false; hint.hidden = true; }
      // his run, a frame at a time
      if (st.run) {
        st.run.tk += dt * 1000;
        while (st.run && st.run.tk >= st.run.ms) { st.run.tk -= st.run.ms; runStep(); }
      }
      L.update(dt, t);
      if (st.cut && ((st.cut.t += dt) >= K.run.cut || !motion)) st.cut = null;
      // what his steps sound on (sound.js): the lane's paving, the boardwalk, snow (and sand)
      L.surface = onWalk(L.x) ? 'wood' : RK[regionAt(L.x)] === 'beijing' ? 'stone' : 'snow';
      // reading, then the card
      if (st.job && st.job.kind === 'post' && st.job.phase === 'read') {
        st.job.t += dt;
        if (st.job.t >= K.read) openCard(st.job.post);
      }
      // footprints in the snow (02 T20)
      if (motion && L.action === 'walk' && (st.lastPrint === null || Math.abs(L.x - st.lastPrint) >= K.prints.stride / 2)) footprint(L.x);
      // the region he is in
      const r = regionAt(L.x);
      if (r !== st.region) {
        const was = st.region;
        st.region = r;
        if (was >= 0 && !st.run && (!st.job || st.job.kind !== 'era')) showPlate(r);
        else {
          // passing through on the way somewhere: no plate, and the last place's goes
          plate.hidden = true;
          eraBtns.forEach((b, k) => { if (k === r) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current'); });
        }
      }
      // he has come to rest somewhere new (a run cut short, a card closed): its name now
      else if (r !== st.named && !st.run && !st.job && !st.cut && !L.busy && st.entry === null) showPlate(r);
      if (!plate.hidden && st.now - st.plateT > K.plate) plate.hidden = true;
      // breath in the cold (03 T15)
      if (motion && SNOWY[r] && L.action !== 'walk' && !st.run) {
        st.breathT -= dt;
        if (st.breathT <= 0) {
          st.breathT = K.breath[0] + Math.random() * (K.breath[1] - K.breath[0]);
          const hd = L.head();
          fx.breath(hd.x + L.facing * 4, hd.y + 11, { dir: L.facing, t, sky: V6.sky });
        }
      }
      // the camera: whole pixels, a little lead (03 pitfall 9: snap per layer)
      const target = camTarget();
      if (!motion) st.camX = target;
      // further than a view and a quarter (Tab to a post, and away again): no flight past
      // everything between, the one view dissolves into the other as on his run
      else if (!st.cut && !st.run && !st.pan && Math.abs(target - st.camX) > st.W * 1.25) lookTo(target);
      else st.camX = V6.approach(st.camX, target, st.look !== null ? 5 : K.cam.rate, dt);
      if (Math.abs(st.camX - target) < 0.4) st.camX = target;
      // the marker (02 T6): the post he stands at, else the nearest within 24 px, the one he
      // faces first (posts are 36 px apart, so two can be in reach)
      st.near = null;
      if (!st.run) {
        if (st.at && Math.abs(st.at.x - L.x) <= K.near) st.near = st.at;
        else {
          let bd = 1e9;
          for (const p of POSTS) {
            const dx = p.x - L.x, d = Math.abs(dx);
            if (d > K.near) continue;
            const w = d + (dx * L.facing < 0 ? 8 : 0);
            if (w < bd) { bd = w; st.near = p; }
          }
        }
      }
      // he looks at what you point at
      const look = st.hover || st.focusPost;
      if (look && !L.busy && !st.run) { L.lookAt(look.x, st.GY - 20); st.looking = true; }
      else if (st.looking) { st.looking = false; L.lookAt(null); }
      // the logo fades in and out through the dither
      if (st.logo !== st.logoT) st.logo = motion ? clamp(st.logo + Math.sign(st.logoT - st.logo) * dt / 0.24, 0, 1) : st.logoT;
      // keep the stage from scrolling to a focused button
      if (stageEl && (stageEl.scrollLeft || stageEl.scrollTop)) { stageEl.scrollLeft = 0; stageEl.scrollTop = 0; }
    }

    function footprint(x) {
      if (!SNOWY[regionAt(x)]) return;
      st.printSide ^= 1; st.lastPrint = L.x;
      st.prints.push({ x: x + (st.printSide ? -1 : 1), y: st.printSide ? 1 : 3, t: st.now });
      if (st.prints.length > 90) st.prints.shift();
    }
    const WALK = LM.find(l => l.kind === 'boardwalk');
    const onWalk = x => !!WALK && x >= WALK.x && x < WALK.x + WALK.w;

    /* the sky: each region's bands. When the middle of the view enters another
       region, its sky dissolves in through the Bayer matrix in 8 steps of
       60 ms (the shell's view dissolve, a little slower); a camera at rest
       never holds a sky half way. Motion off: it changes at once. */
    const SKY = { key: '', surf: [], cur: -1, from: -1, u: 1 };
    function drawSky(g, t, dt, only) {
      const W = g.W, GY = st.GY, horizon = GY - 16, top = Math.max(0, horizon - 140);
      const key = V6.sky + '|' + W + '|' + GY + '|' + moonPos().y;
      if (SKY.key !== key) {
        SKY.key = key;
        SKY.surf = RK.map((k, r) => {
          // the ladder runs down to just above the far hills, so the horizon's own colour
          // shows behind them (03 T18: the far layer reads against the glow)
          const ramp = theme(r, V6.sky).sky, s = new V6.Surface(W, GY + 4);
          s.clear(ramp[0]);
          fx.skyBands(s, ramp, top, horizon);
          s.r(0, horizon, W, GY + 4 - horizon, ramp[ramp.length - 1]);
          return s;
        });
        const all = new Set();
        RK.forEach((k, r) => theme(r, V6.sky).sky.forEach(h => all.add(pk(h))));
        SYS.stars.set({ on: Array.from(all), x: 0, y: 0, w: W, h: Math.max(20, GY - 24), avoid: moonPos() });
      }
      if (only >= 0) {
        g.buf.set(SKY.surf[only].buf.subarray(0, Math.min(g.buf.length, SKY.surf[only].buf.length)));
        if (GY + 4 < g.H) g.r(0, GY + 4, W, g.H - GY - 4, A.deep[only]);
        return;
      }
      const here = regionAt(st.camX + vis() / 2);
      if (SKY.cur < 0 || !V6.motion) { SKY.cur = SKY.from = here; SKY.u = 1; }
      else if (here !== SKY.cur) { SKY.from = SKY.cur; SKY.cur = here; SKY.u = 0; }
      else if (SKY.u < 1) SKY.u = Math.min(1, SKY.u + (dt || 0) / 0.48);
      const lv = Math.floor(SKY.u * 8) * 2;          // a Bayer level, 0 .. 16
      const a = SKY.surf[SKY.from].buf, b = SKY.surf[SKY.cur].buf, n = Math.min(g.buf.length, b.length);
      if (lv >= 16 || SKY.from === SKY.cur) g.buf.set(b.subarray(0, n));
      else {
        const buf = g.buf, BY = V6.BAYER;
        for (let y = 0, i = 0; y < GY + 4 && i < n; y++) {
          const r = (y & 3) << 2;
          for (let x = 0; x < W; x++, i++) buf[i] = BY[(x & 3) | r] < lv ? b[i] : a[i];
        }
      }
      if (GY + 4 < g.H) g.r(0, GY + 4, W, g.H - GY - 4, A.deep[here]);
    }
    /* no star behind the words under the name: a twinkle there reads as a stray letter */
    function clearWords(g) {
      const b = logoBox(), sb = SKY.surf[SKY.cur].buf, W = g.W;
      for (let y = b.y + b.h + 2; y < Math.min(st.textBottom + 1, st.GY - 40); y++) g.buf.set(sb.subarray(y * W + b.x, y * W + Math.min(W, st.textRight + 2)), y * W + b.x);
    }
    /* the moon at the top right, never behind the words: under them where they
       reach across (phones) */
    function moonPos() {
      const s = safe(), x = st.W - 46, r = 9;
      let y = Math.max(s.top + 24, 30);
      if ((st.textRight || 0) > x - r - 6) y = Math.max(y, (st.textBottom || 0) + r + 10);
      return { x, y, r };
    }

    /* clouds by day and at dusk: flat-bottomed, two tones, drifting slowly */
    const CLOUDS = [];
    function cloudSprites() {
      if (CLOUDS.length) return CLOUDS;
      for (let k = 0; k < 4; k++) {
        const R = V6.rng(500 + k), w = 26 + Math.floor(R() * 26), h = 7 + Math.floor(R() * 5);
        const bumps = []; for (let i = 0; i < 4; i++) bumps.push([4 + Math.floor(R() * (w - 8)), Math.floor(R() * 3), 4 + Math.floor(R() * 5)]);
        CLOUDS.push({ w, h, bumps });
      }
      return CLOUDS;
    }
    function drawClouds(g, t) {
      if (V6.sky === 'night') return;
      const cs = cloudSprites(), W = g.W, lit = pk(V6.sky === 'day' ? '#eef7f8' : '#f7cbc9'), base = pk(V6.sky === 'day' ? '#cde7ed' : '#e89898');
      // a slow parallax and a slower drift, a pixel every three seconds (03 T4: big soft things barely move)
      const off = st.camX * 0.06 + t * 0.35;
      for (let k = 0; k < 5; k++) {
        // five clouds spread evenly over the wrap, whatever the width, each a little off its place
        const c = cs[k % cs.length], span = W + 120;
        let x = Math.round(((k * span / 5 + (k * 53) % 29 + 40 - off) % span + span) % span) - 60;
        const lo = (st.textBottom || 0) + 6, hi = st.GY - 62;
        if (hi - lo < c.h + 4) return;
        const y = Math.round(lo + (hi - lo - c.h) * (((k * 37) % 5) / 4));
        for (let j = 0; j < c.h; j++) {
          let x0 = c.w, x1 = -1;
          c.bumps.forEach(([bx, by, br]) => { const dy = j - (c.h - br - by); if (dy >= 0 || -dy <= br) { const hw = Math.round(Math.sqrt(Math.max(0, br * br - dy * dy))); x0 = Math.min(x0, bx - hw); x1 = Math.max(x1, bx + hw); } });
          if (j >= c.h - 3) { x0 = Math.min(x0, 2); x1 = Math.max(x1, c.w - 3); }
          if (x1 < x0) continue;
          g.hl(x + x0, y + j, x1 - x0 + 1, j < c.h - 2 ? lit : base);
        }
      }
    }

    /* a layer strip: columns of the layer surface, skipping empty pixels */
    function blitLayer(g, S, lx0, y) {
      const W = g.W, sb = S.buf, SW = S.W, db = g.buf;
      let x0 = 0, x1 = W;
      if (lx0 < 0) x0 = -lx0;
      if (lx0 + x1 > SW) x1 = SW - lx0;
      for (let j = 0; j < S.H; j++) {
        const Y = y + j;
        if (Y < 0 || Y >= g.H) continue;
        const so = j * SW + lx0, d = Y * W;
        for (let x = x0; x < x1; x++) { const v = sb[so + x]; if (v) db[d + x] = v; }
      }
    }
    /* a parallax layer drawn column by column from the region of the ground in
       front of it (COLMIX, see columnMix); one region on screen: a plain blit */
    function blitCols(g, S, lx0, y, cam) {
      const W = g.W, A0 = COLMIX.a, B0 = COLMIX.b, S0 = COLMIX.s;
      let one = true;
      for (let x = 1; x < W && one; x++) if (A0[x] !== A0[0] || S0[x] !== 0) one = false;
      if (one && S0[0] === 0) { blitLayer(g, S[A0[0]], lx0, y); return; }
      const bufs = S.map(s => s.buf), SW = S[0].W, H = S[0].H, db = g.buf, BY = V6.BAYER;
      let x0 = 0, x1 = W;
      if (lx0 < 0) x0 = -lx0;
      if (lx0 + x1 > SW) x1 = SW - lx0;
      for (let j = 0; j < H; j++) {
        const Y = y + j;
        if (Y < 0 || Y >= g.H) continue;
        const so = j * SW + lx0, d = Y * W, r = (Y & 3) << 2;
        for (let x = x0; x < x1; x++) {
          const s = S0[x], k = s === 0 ? A0[x] : BY[((cam + x) & 3) | r] < s ? B0[x] : A0[x];
          const v = bufs[k][so + x];
          if (v) db[d + x] = v;
        }
      }
    }
    function blitGround(g, cam) {
      const S = A.ground, W = g.W, gx0 = cam - WX0, y0 = st.GY - GB, sb = S.buf, db = g.buf;
      const xa = Math.max(0, -gx0), xb = Math.min(W, S.W - gx0);
      for (let j = 0; j < S.H; j++) {
        const Y = y0 + j;
        if (Y < 0 || Y >= g.H) continue;
        const so = j * S.W + gx0, d = Y * W;
        if (j >= GB) { if (xb > xa) db.set(sb.subarray(so + xa, so + xb), d + xa); continue; }   // path and fore: opaque
        for (let x = xa; x < xb; x++) { const v = sb[so + x]; if (v) db[d + x] = v; }
      }
      // below the baked band: the deepest colour of the region under each column
      const yEnd = y0 + S.H;
      if (yEnd < g.H) for (let x = 0; x < W; x++) { const c = A.deep[regionAt(cam + x)]; for (let y = yEnd; y < g.H; y++) g.buf[y * W + x] = c; }
    }

    /* reflections: Florida's water (rows wobble 1 px, Kingdom Two Crowns,
       saint11: never more than one) and the Ontario pond's ice (still) */
    function reflect(g, cam, t) {
      const GY = st.GY, axis = GY + K.path, W = g.W, buf = g.buf, H = g.H;
      const step = V6.motion ? Math.floor(t * 1000 / 300) : 0;
      for (const sp of REFL_SPANS) {
        const x0 = Math.max(0, Math.round(sp.a - cam)), x1 = Math.min(W, Math.round(sp.b - cam));
        if (x1 <= x0) continue;
        const R = A.reflFast[sp.r], w0 = R.w[0], w1 = R.w[1], w2 = R.w[2], w3 = R.w[3], keys = R.keys, vals = R.vals, water = sp.water;
        for (let y = axis + 1; y < H; y++) {
          const src = 2 * axis - y + (water ? 1 : 2);
          if (src < 0) break;
          const row = y - axis;
          // water (Kingdom Two Crowns, 03 T10): bands of two rows offset 0, 1, 0, -1 px, so
          // the mirror is ragged; one band in six slips a further pixel, right then left,
          // as a slow wave runs down the water on a 300 ms step; the rows under the shore
          // stay still (03 T4: the motion budget). Ice: still, alternate rows offset (05 T4)
          let wob = row & 1;
          if (water) {
            const b = row >> 1, ph = (b + 30 - step % 15) % 15;
            wob = row <= 4 ? 0 : [0, 1, 0, -1][b & 3] + (row > 8 && b % 6 === 1 ? (ph === 0 ? 1 : ph === 7 ? -1 : 0) : 0);
            if (wob > 1) wob = 1; else if (wob < -1) wob = -1;
          }
          if (!water && row % 3 === 0) continue;            // the ice keeps every third row: streaks
          const so = src * W, d = y * W;
          for (let x = x0; x < x1; x++) {
            const cur = buf[d + x];
            if (cur !== w0 && cur !== w1 && cur !== w2 && cur !== w3) continue;
            let sx = x + wob;
            if (sx < 0) sx = 0; else if (sx >= W) sx = W - 1;
            const c = buf[so + sx];
            let h = Math.imul(c ^ (c >>> 15), 0x2c1b3c6d) >>> 23;
            while (keys[h] !== c && keys[h] !== 0) h = (h + 1) & 511;
            if (keys[h] === c) buf[d + x] = vals[h];
          }
        }
      }
    }
    const REFL_SPANS = (() => {
      const out = [], f = REG[RI.florida], pond = LM.find(l => l.kind === 'pond');
      if (f) out.push({ a: f.x0 + 44, b: f.x1 - 44, r: RI.florida, water: 1 });
      if (pond) out.push({ a: pond.x + 4, b: pond.x + pond.w - 4, r: RI.ontario, water: 0 });
      return out;
    })();

    /* the posts, Leonardo and what stands near the path */
    function drawPosts(g, cam, t) {
      const GY = st.GY, sky = V6.sky;
      const topic = st.view === 'topics' ? st.topic : null;
      for (const p of POSTS) {
        const sx = p.x - cam;
        if (sx < -30 || sx > g.W + 30) continue;
        const mode = topic ? (p.topic === topic ? 'lit' : 'dim') : 'base';
        const s = postArt(p, sky, mode);
        if (p.kind === 'team' && fx.sway(t, (p.x % 97) / 97, 1) !== 0) {
          V6.hot.object(g, s.up || s, p.x, GY + K.postY, t, { key: p.key, seed: p.seed });
        } else V6.hot.object(g, s, p.x, GY + K.postY, t, { key: p.key, seed: p.seed, glint: mode !== 'dim' });
      }
    }
    const POSTART = {};
    function postArt(p, sky, mode) {
      const key = p.n + '|' + sky + '|' + mode;
      let s = POSTART[key];
      if (s) return s;
      const snowy = SNOWY[p.r];
      if (p.kind === 'team') { s = pennantSprite(p, false); s.up = pennantSprite(p, true); }
      else s = postSprite(p, sky, snowy, mode);
      if (mode === 'dim') {
        const dk = darker(), ink = pk(INK);
        const dim = (src) => {
          const o = new V6.Surface(src.W, src.H); o.ax = src.ax; o.ay = src.ay;
          for (let y = 0; y < o.H; y++) for (let x = 0; x < o.W; x++) {
            const v = src.buf[y * o.W + x];
            if (!v) continue;
            o.buf[y * o.W + x] = bay(x, y) < 0.25 ? ink : (dk.get(v) || v);
          }
          return o;
        };
        const d = dim(s); if (s.up) d.up = dim(s.up); s = d;
      }
      POSTART[key] = s;
      return s;
    }

    function drawLandmarks(g, cam, t, z0, z1) {
      const GY = st.GY;
      for (const l of LM) {
        if (l.z < z0 || l.z > z1) continue;
        if (l.kind === 'boardwalk') { if (l.x - cam < g.W && l.x + l.w - cam > 0) drawRail(g, l); continue; }
        const s = A.spr[l.key];
        if (!s) continue;
        const wide = l.w || 120;
        if (l.x - cam > g.W + 80 || l.x + wide - cam < -80) continue;
        switch (l.kind) {
          case 'palm': {
            // still, but for a 1 px lean as each gust reaches it (03 T25: palms still except in gusts)
            const gust = fx.sway(t, (l.x % 89) / 89, 1);
            g.spr(s.trunk, l.x, GY);
            g.spr(s.crown, l.x - s.trunk.ax + s.trunk.top + gust, GY - s.trunk.H + 2);
            break;
          }
          case 'lanterns': drawLanternLine(g, l, s, t); break;
          case 'lamp': {
            const on = !!theme(l.r, V6.sky).lit;
            g.spr(on ? s.on : s.off, l.x, GY + 1);
            break;
          }
          case 'lantern': {
            const f = V6.motion ? ((Math.round(fx.flicker(t, 77) * 1.5) + 3) % 3) : 0;
            g.spr(s[f], l.x, GY + 2);
            break;
          }
          case 'pine': {
            const sw = fx.sway(t, (l.x % 131) / 131, 1);
            if (sw) { g.spr(s, l.x, GY, { sh: 6 }); g.blit(s, l.x - s.ax + sw, GY - s.ay, { sy: 0, sh: 6 }); g.blit(s, l.x - s.ax, GY - s.ay + 6, { sy: 6, sh: s.H - 6 }); }
            else g.spr(s, l.x, GY);
            break;
          }
          case 'net': drawNet(g, l, s); break;
          case 'bjWall': g.blit(s, l.x - 1, GY - s.H + 1); break;
          case 'bjHouse': g.spr(s, l.x, GY - 21); break;
          default: g.spr(s, l.x, GY + (l.kind === 'bjGate' ? 1 : 0));
        }
        // lights that change: a window switching in Groton (03 T21: every 20 to 40 s)
        if (s.wins && theme(l.r, V6.sky).lit) {
          const G = theme(l.r, V6.sky).glass, Dk = theme(l.r, V6.sky).dark;
          s.wins.forEach(([wx, wy, lit], k) => {
            if (k % 7 !== 3) return;
            const on = fx.blink(t, l.x + k * 13, { ms: [20000, 40000], still: lit ? 1 : 0 });
            if (on === (lit ? 1 : 0)) return;
            g.r(l.x + wx, GY + wy, 4, 6, on ? G[2] : Dk[0]);
            if (on) g.p(l.x + wx, GY + wy, G[3]);
            g.vl(l.x + wx + 2, GY + wy, 6, theme(l.r, V6.sky).trim[1]); g.hl(l.x + wx, GY + wy + 3, 4, theme(l.r, V6.sky).trim[1]);
          });
        }
      }
    }
    function drawRail(g, l) {
      const y = st.GY, Wd = theme(l.r, V6.sky).wood;
      for (let x = l.x; x <= l.x + l.w; x += 9) { g.r(x, y - 7, 1, 8, INK); g.p(x, y - 7, Wd[3]); }
      for (let x = l.x; x < l.x + l.w; x++) { const u = ((x - l.x) % 9) / 9, sag = Math.round(Math.sin(Math.PI * u) * 1.2); g.p(x, y - 5 + sag, Wd[2]); }
    }
    function drawLanternLine(g, l, s, t) {
      const y = st.GY - 46, x0 = l.x, x1 = l.x + l.w, Wd = s.wood;
      for (const px of [x0, x1]) { g.r(px - 1, y - 2, 3, 48, INK); g.vl(px, y - 1, 46, Wd[2]); }
      const pts = [];
      for (let x = x0 + 1; x < x1; x++) { const u = (x - x0) / (x1 - x0), sag = Math.round(5 * Math.sin(Math.PI * u)); g.p(x, y + sag, INK); pts.push(sag); }
      const lit = theme(l.r, V6.sky).lit;
      for (let x = x0 + 9, k = 0; x < x1 - 4; x += 11, k++) {
        const sag = pts[x - x0 - 1] || 0;
        // each lantern sways 1 px on its own slow loop, and leans in the gusts
        const sw = V6.motion ? (Math.round(Math.sin(t * (2.1 + (k % 3) * 0.37) + k * 1.7)) + fx.sway(t, x / 400, 1)) : 0;
        const f = lit && V6.motion ? (fx.flicker(t, 40 + k) > 0.35 ? 1 : 0) : 0;
        g.p(x, y + sag + 1, INK);
        g.blit(s.f[f], x - 2 + clamp(sw, -1, 1), y + sag + 2);
      }
    }
    function drawPrints(g, cam) {
      const GY = st.GY;
      for (let i = st.prints.length - 1; i >= 0; i--) {
        const p = st.prints[i], age = st.now - p.t;
        if (age > K.prints.life) { st.prints.splice(i, 1); continue; }
        const r = regionAt(p.x);
        const S = theme(r, V6.sky).path;
        const lvl = age < K.prints.life * 0.5 ? 1 : age < K.prints.life * 0.75 ? 0.5 : 0.25;
        const x = p.x - cam, y = GY + K.leoY - 3 + p.y;
        // the path's deepest tone, a step under its specks (02 T20, the pond's #474a5a skate marks)
        for (let k = 0; k < 2; k++) if (lvl >= 1 || V6.BAYER[((x + k) & 3) | ((y & 3) << 2)] / 16 < lvl) g.p(p.x + k, y, S[3]);
      }
    }

    /* glows: lamp pools in Groton, the lantern now, the cabin window, the gate's lanterns */
    function drawGlows(g, t) {
      if (!A.glowMap) return;
      const GY = st.GY;
      for (const l of LM) {
        if (!theme(l.r, V6.sky).lit) continue;
        let r = null, x = l.x, y = GY + 4, seed = l.x;
        if (l.kind === 'lamp') r = [6, 11, 17];
        else if (l.kind === 'lantern') { r = [10, 18, 28]; x = l.x + 6; }
        else if (l.kind === 'shell') r = [12, 22, 32];
        else if (l.kind === 'bjGate') r = [8, 14, 20];
        else if (l.kind === 'cabin') { r = [5, 9, 14]; x = l.x - 12; }
        else if (l.kind === 'lanterns') { r = [10, 18, 26]; x = l.x + l.w / 2; }
        if (!r) continue;
        const R = r[r.length - 1], sx = x - Math.round(st.camX);
        if (sx < -R - 2 || sx > st.W + R + 2) continue;
        // a flame's pool breathes; the bandshell's many bulbs make one that holds (its rings
        // alone were a third of what moved in South Florida: 03 T4, the motion budget)
        fx.glow(g, x, y, { t: l.kind === 'shell' ? 0 : t, seed, r, squash: 0.3, map: A.glowMap });
      }
    }
    function drawBulbs(g, t) {
      const sh = LM.find(l => l.kind === 'shell');
      if (!sh) return;
      const B = theme(sh.r, V6.sky).bulb, lit = theme(sh.r, V6.sky).lit;
      const base = st.GY - 38;
      for (let k = 0; k <= 12; k++) {
        const a = Math.PI * (k / 12), x = Math.round(sh.x + Math.cos(Math.PI - a) * 34), y = Math.round(base + 37 - Math.sin(a) * 38) - 1;
        const on = lit ? fx.blink(t, 300 + k, { ms: [400, 900] }) : 0;
        g.p(x, y, on ? B[1] : B[0]);
        if (on && k % 2 === 0) g.p(x, y - 1, B[2]);
      }
    }

    /* smoke, leaves, fireflies, snow (masked to the snowy regions) */
    /* snow falls only in Ontario and Groton: drawn straight in where a column is
       wholly snowy, and through a scratch buffer, thinned by the Bayer matrix, in
       the boundary band */
    function drawSnowMasked(g, cam, layers) {
      const W = g.W, H = g.H, rows = Math.min(H, st.GY + K.path + 34);
      const w = scratch.w || (scratch.w = new Float32Array(1024));
      for (let x = 0; x < W; x++) { const m = mixAt(cam + x); w[x] = SNOWY[m.a] + (SNOWY[m.b] - SNOWY[m.a]) * m.s; }
      let x = 0;
      while (x < W) {
        const full = w[x] >= 1, part = w[x] > 0 && !full;
        let e = x + 1;
        while (e < W && (w[e] >= 1) === full && (w[e] > 0 && w[e] < 1) === part) e++;
        if (full) { g.push(-cam, 0, [cam + x, 0, e - x, rows]); SYS.snow.draw(g, layers); g.pop(); }
        else if (part) {
          if (!scratch.s || scratch.s.W !== W || scratch.s.H !== H) scratch.s = new V6.Surface(W, H);
          const sc = scratch.s;
          for (let y = 0; y < rows; y++) sc.buf.fill(0, y * W + x, y * W + e);
          sc.push(-cam, 0, [cam + x, 0, e - x, rows]); SYS.snow.draw(sc, layers); sc.pop();
          const sb = sc.buf, db = g.buf, BY = V6.BAYER;
          for (let y = 0; y < rows; y++) {
            const r = (y & 3) << 2, o = y * W;
            for (let i = x; i < e; i++) { const v = sb[o + i]; if (v && BY[(i & 3) | r] / 16 < w[i]) db[o + i] = v; }
          }
        }
        x = e;
      }
    }

    function frame(g, t, dt) {
      ensureArt();
      update(dt || 0, t);
      if (g.W !== st.W || g.H !== st.H) { st.W = g.W; st.H = g.H; st.cut = null; resizeSystems(); }
      const cam = Math.round(st.camX);
      const c = st.cut;
      drawWorld(g, t, dt, -1, !c || !c.seen);
      if (c) {
        // the place he leaves, still going by at his pace, over the one he comes to, through
        // the Bayer matrix; he is drawn last, whole, the same steps in both
        const W = g.W, H = g.H;
        if (!CUT.s || CUT.s.W !== W || CUT.s.H !== H) CUT.s = new V6.Surface(W, H);
        const now = st.camX;
        st.camX = cam + c.by;
        drawWorld(CUT.s, t, 0, c.sky, c.still);
        st.camX = now;
        const lv = Math.floor(c.t / K.run.cut * 8) * 2, a = CUT.s.buf, buf = g.buf, BY = V6.BAYER;
        for (let y = 0, i = 0; y < H; y++) { const r = (y & 3) << 2; for (let x = 0; x < W; x++, i++) if (BY[(x & 3) | r] >= lv) buf[i] = a[i]; }
        if (c.seen) { g.push(-cam, 0); L.draw(g); g.pop(); }
      }
      g.push(-cam, 0);
      // the marker over the post he is near (02 T6), hidden on hover or focus
      const nearP = st.near;
      if (nearP && !(V6.hot.state(nearP.key).lit) && !st.job && !st.run && L.action !== 'walk') V6.hot.arrow(g, nearP.x, markY(nearP), t, { seed: nearP.n });
      else if (st.view === 'topics' && st.topic && st.target && st.target.topic === st.topic && !V6.hot.state(st.target.key).lit) V6.hot.arrow(g, st.target.x, markY(st.target), t, { seed: st.target.n });
      V6.hot.particles.update(dt); V6.hot.particles.draw(g);
      g.pop();
      // the name in the sky (home)
      drawLogo(g, t);
      placeHotspots(cam);
    }
    const CUT = { s: null };
    /* the world as st.camX sees it. sky: a region's own sky (the place he leaves), -1 = the
       sky of the middle of the view; him: draw him where he stands among the rest */
    function drawWorld(g, t, dt, only, him) {
      const W = g.W, GY = st.GY, cam = Math.round(st.camX);
      const sky = V6.sky;
      // 0: the sky, the stars and the moon, clouds
      drawSky(g, t, dt, only);
      if (sky === 'night') { SYS.stars.quiet = RK[regionAt(cam + vis() / 2)] !== 'groton' || !!st.job; SYS.stars.update(dt, t).draw(g); }
      else if (sky === 'dusk') SYS.stars.update(dt, t).draw(g);
      if (sky !== 'day' && st.view === 'home' && only < 0 && SKY.u >= 1) clearWords(g);
      if (sky === 'night') { const mp = moonPos(); fx.moon(g, mp.x, mp.y, { phase: 'gibbous' }); }
      drawClouds(g, t);
      // birds: magpies over Beijing, geese over Ontario, a glide over Florida, crows at Groton
      SYS.birds.quiet = !!st.job || !!st.run;
      SYS.birds.update(dt, t).draw(g);
      // 0.25: far, 0.5: mid, each column in the region of the ground in front of it
      const half = vis() / 2;
      columnMix(cam, W);
      blitCols(g, A.far, Math.round(FOFF + (cam + half - WX0) * K.par.far - half), GY - 3 - FH, cam);
      blitCols(g, A.mid, Math.round(MOFF + (cam + half - WX0) * K.par.mid - half), GY - MH + 1, cam);
      // 1: the ground band, its lights, then what stands on it, back to front: every base line
      // is higher on the screen than his (GY + K.leoY), so all of it is drawn before him
      blitGround(g, cam);
      g.push(-cam, 0);
      drawGlows(g, t);
      drawPrints(g, cam);
      drawLandmarks(g, cam, t, -2, -1);
      SYS.smokeBj.update(dt, t).draw(g);
      drawLandmarks(g, cam, t, 0, 0);
      SYS.smokeCabin.update(dt, t).draw(g);
      drawBulbs(g, t);
      g.pop();
      drawSnowMasked(g, cam, 1);
      g.push(-cam, 0);
      drawLandmarks(g, cam, t, 1, 2);
      drawPosts(g, cam, t);
      if (him) L.draw(g);
      fx.pool.update(dt, t).draw(g);
      g.pop();
      // the water and the pond mirror everything above them
      reflect(g, cam, t);
      g.push(-cam, 0);
      drawWaterLight(g, t);
      // nearer than he is, so drawn after him: the boardwalk's posts, the net on the ice
      drawBoardwalkPosts(g);
      drawLandmarks(g, cam, t, 3, 3);
      SYS.leaves.update(dt, t).draw(g);
      SYS.flies.update(dt, t).draw(g);
      g.pop();
      drawSnowMasked(g, cam, 6);
      if (RK[regionAt(cam + vis() / 2)] === 'ontario' && !st.job) SYS.gusts.update(dt, t).draw(g);
      drawForeground(g, cam);
      shadeBottom(g);
    }
    /* the net stands out on the ice, its mirror under it as the ice keeps them (two rows in
       three, every other one a pixel over) */
    function drawNet(g, l, s) {
      const y = st.GY + K.path + 17, m = A.refl[l.r], x0 = l.x - s.ax;
      for (let j = 0; j < s.H - 2; j++) {
        const Y = y + 1 + j;
        if (j % 3 === 2) continue;
        const so = (s.H - 2 - j) * s.W;
        for (let i = 0; i < s.W; i++) { const v = s.buf[so + i], c = v && m.get(v); if (c) g.p(x0 + i + (j & 1), Y, c); }
      }
      g.spr(s, l.x, y);
    }
    function drawBoardwalkPosts(g) {
      const l = LM.find(q => q.kind === 'boardwalk');
      if (!l) return;
      const Wd = theme(l.r, V6.sky).wood, y = st.GY + K.path;
      for (let x = l.x + 2; x < l.x + l.w; x += 16) { g.r(x - 1, y - 1, 5, 9, INK); g.r(x, y, 3, 7, Wd[2]); g.vl(x, y, 7, Wd[3]); g.vl(x + 2, y, 7, Wd[1]); g.hl(x, y + 6, 3, Wd[0]); }
    }

    /* light on the water and the ice: dashes on rest-heavy cycles (03 T11,
       T12), ripples at two places never in step, the moon's path at night */
    const WL = { key: '', water: null, ice: null };
    function drawWaterLight(g, t) {
      const sky = V6.sky, f = REG[RI.florida], pond = LM.find(l => l.kind === 'pond');
      if (WL.key !== sky) {
        const pale = { night: '#465d89', dusk: '#f7cbc9', day: '#eef7f8' }[sky];
        const wf = theme(RI.florida, sky).wet, wo = theme(RI.ontario, sky).wet;
        WL.key = sky;
        WL.water = { on: wf.map(pk), cols: [pk(wf[1]), pk(wf[0]), pk(pale)] };
        WL.ice = { on: wo.map(pk), cols: [pk(wo[1]), pk(wo[0]), pk(sky === 'night' ? '#6d788b' : pale)] };
      }
      const top = st.GY + K.path + 3, h = Math.max(1, g.H - top);
      if (f) {
        const x0 = f.x0 + 44, w = f.x1 - f.x0 - 88;
        fx.shimmer(g, x0, top, w, Math.min(h, 60), t, WL.water.cols, { mode: 'water', on: WL.water.on, seed: 41, density: 0.7 });
        fx.ripple(g, x0 + Math.round(w * 0.3), top + 14, t, { seed: 43, cols: [WL.water.cols[1], WL.water.cols[2]] });
        fx.ripple(g, x0 + Math.round(w * 0.72), top + 24, t, { seed: 47, cols: [WL.water.cols[1], WL.water.cols[2]] });
        if (sky === 'night') { const mp = moonPos(), mx = Math.round(st.camX) + mp.x; if (mx > x0 && mx < x0 + w) fx.shimmer(g, mx - 4, top + 2, 9, Math.min(h, 40), t, WL.water.cols, { mode: 'path', water: true, on: WL.water.on, seed: 53 }); }
      }
      if (pond) fx.shimmer(g, pond.x + 4, top, pond.w - 8, Math.min(h, 50), t, WL.ice.cols, { mode: 'ice', on: WL.ice.on, seed: 59 });
    }
    /* the last rows of the frame fall a step into shadow through the Bayer matrix */
    function shadeBottom(g) {
      const T = darkFast(), keys = T.keys, vals = T.vals, W = g.W, y1 = g.H, ya = Math.max(st.GY + K.path + 8, y1 - 14), buf = g.buf, BY = V6.BAYER;
      for (let Y = ya; Y < y1; Y++) {
        const lv = (Y - ya + 1) / (y1 - ya + 1), r = (Y & 3) << 2, d = Y * W;
        for (let x = 0; x < W; x++) {
          if (BY[(x & 3) | r] / 16 >= lv) continue;
          const c = buf[d + x];
          let h = Math.imul(c ^ (c >>> 15), 0x2c1b3c6d) >>> 23;
          while (keys[h] !== c && keys[h] !== 0) h = (h + 1) & 511;
          if (keys[h] === c) buf[d + x] = vals[h];
        }
      }
    }
    function drawForeground(g, cam) {
      const half = vis() / 2, y = g.H + 1;
      for (const f of FG) {
        const s = A.fg[f.key];
        if (!s) continue;
        const sx = Math.round(K.par.fg * (f.x - cam - half) + half);
        if (sx < -s.W || sx > g.W + s.W) continue;
        g.blit(s, sx - (s.W >> 1), y - s.H);
      }
    }

    const LOGO = { s: null };
    function drawLogo(g, t) {
      if (st.logo <= 0 || !V6.font || !V6.font.logo) return;
      const b = logoBox(), n = lines();
      const ptr = st.pointer && st.pointer.x > b.x - 20 && st.pointer.x < b.x + b.w + 20 && st.pointer.y > b.y - 20 && st.pointer.y < b.y + b.h + 20 ? st.pointer : null;
      if (st.logo >= 1) { V6.font.logo.draw(g, b.x, b.y, { t, pointer: ptr, waveAt: st.waveAt, lines: n, sky: V6.sky, id: 'trail' }); return; }
      // a Bayer dissolve, 8 steps (the shell's view dissolve, done on the logo alone)
      const w = b.w + 8, h = b.h + 10;
      if (!LOGO.s || LOGO.s.W !== w || LOGO.s.H !== h) LOGO.s = new V6.Surface(w, h);
      LOGO.s.buf.fill(0);
      V6.font.logo.draw(LOGO.s, 4, 6, { t, pointer: null, waveAt: st.waveAt, lines: n, sky: V6.sky, id: 'trail' });
      const lv = Math.floor(st.logo * 8) / 8, sb = LOGO.s.buf;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const v = sb[y * w + x];
        if (v && V6.BAYER[((b.x - 4 + x) & 3) | (((b.y - 6 + y) & 3) << 2)] / 16 < lv) g.p(b.x - 4 + x, b.y - 6 + y, v);
      }
    }

    function placeHotspots(cam) {
      const W = st.W, GY = st.GY;
      for (const p of POSTS) {
        const b = p.btn, spr = postArt(p, V6.sky, 'base');
        const bx = V6.hot.box(spr, p.x - cam, GY + K.postY);
        let sx = bx.x;
        const off = sx < -bx.w || sx > W;
        if (off) sx = clamp(sx, 0, W - bx.w);
        const key = sx + ',' + bx.y + ',' + bx.w + ',' + bx.h + (off ? 'o' : '');
        if (p.sx === key) continue;
        p.sx = key;
        V6.ui.move(b, sx, bx.y, bx.w, bx.h);
        b.classList.toggle('tr-off', off);
      }
    }
    /* the tip of the marker over a post: 3 px above its top */
    const markY = p => st.GY + K.postY - postArt(p, V6.sky, 'base').ay - 4;

    function resizeSystems() {
      const W = st.W, GY = st.GY;
      Object.values(SYS).forEach(s => s.resize && s.resize(W, st.H));
      const o = REG[RI.ontario], gr = REG[RI.groton], b = REG[RI.beijing], f = REG[RI.florida];
      if (o && gr) SYS.snow.set({ x: o.x0 - K.band, y: 0, w: gr.x1 - o.x0 + K.band * 2, h: GY + K.path + 30, horizon: GY + 2 });
      if (b) SYS.leaves.set({ x: b.x0 + 30, y: GY - 50, w: b.x1 - b.x0 - 40, h: 60, floor: GY + K.path - 2 });
      if (f) SYS.flies.set({ x: f.x0 + 20, y: GY - 40, w: f.x1 - f.x0 - 40, h: 60 });
      SYS.birds.set({ x: 0, y: 0, w: W, h: GY, y0: Math.max(safe().top + 30, GY * 0.3), y1: GY * 0.55 });
      SYS.gusts.set({ x: 0, y: GY - 60, w: W, h: 50 });
      const cab = LM.find(l => l.kind === 'cabin'), hs = LM.find(l => l.kind === 'bjHouse');
      if (cab) SYS.smokeCabin.set({ x: cab.x + 12, y: GY - 37 });
      if (hs) SYS.smokeBj.set({ x: hs.x + 18, y: GY - 21 - 16 });
      SKY.key = '';
    }

    /* ------------------------------------------------------- instance */
    const inst = {
      seamlessViews: true,
      ownsPanel: true,
      show(view, params, info) {
        ensureArt();
        st.W = V6.stage.W; st.H = V6.stage.H;
        if (info && info.enter) { SKY.cur = -1; resizeSystems(); chipBtns.forEach(b => { const im = b.querySelector('img'); if (im && !im.src) im.src = V6.icons.url(b._icon, Math.max(1, Math.round(V6.stage.dpr || 1))); }); }
        applyView(view, params || {}, info || {});
      },
      hide() {
        clearTimeout(panelTimer);
        held.clear(); st.hold = 0;
        stopAll(); st.cut = null;
        if (V6.hot.particles) V6.hot.particles.clear();
        if (fx.pool) fx.pool.clear();
        plate.hidden = true;
        st.started = false;
      },
      frame,
      /* a card opened by the route (a link, Back, Forward) steps in trail order too */
      cardList() { return listFor(V6.state ? V6.state.entry : null); },
      pointer(e) {
        if (e.type === 'leave') { st.pointer = null; return; }
        st.pointer = { x: e.x, y: e.y };
        if (e.type !== 'down' || e.ui) return;
        if (e.ev && e.ev.button !== undefined && e.ev.button !== 0) return;
        const b = logoBox();
        if (st.logo > 0.5 && e.x >= b.x - 4 && e.x <= b.x + b.w + 4 && e.y >= b.y - 4 && e.y <= b.y + b.h + 6) { st.waveAt = V6.t; return; }
        if (e.y < st.GY - 60) return;
        if (V6.leo.hit && V6.leo.hit(e.x, e.y, 0) === L) return;      // on him, not on the path (egg.js answers it)
        // a click on the path: walk there
        if (st.job && st.job.kind === 'post') { finishJob(); return; }
        st.job = null;
        const wx = Math.round(st.camX) + Math.round(e.x);
        if (V6.hot.burst && V6.motion) V6.hot.burst(wx, st.GY + K.leoY, { kind: SNOWY[regionAt(wx)] ? 'snow' : 'dust' });
        releasePostFocus();
        // near: a walk of at most about 1.2 s (02 T11); further: the run, as to a post
        moveTo(wx);
        if (st.hint) { st.hint = false; hint.hidden = true; }
      },
      key(ev) {
        const hk = holdKey(ev);
        if (HOLD[hk] && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
          if (!V6.motion) { releasePostFocus(); stepTo(HOLD[hk]); if (st.hint) { st.hint = false; hint.hidden = true; } return true; }
          if (!ev.repeat || !held.has(hk)) { held.add(hk); st.job = null; releasePostFocus(); updateHold(); }
          return true;
        }
        if (ev.key === 'Escape' && (st.job || st.run || (L.busy && L.action === 'walk'))) {
          stopAll(); L.stop(); return true;
        }
        if ((ev.key === 'Enter' || ev.key === ' ') && st.job && st.job.kind === 'post' && !(ev.target && ev.target.closest && ev.target.closest('button'))) { finishJob(); return true; }
        return false;
      },
      resize(W, H) {
        st.W = W; st.H = H;
        resizeSystems();
        st.GYt = groundTarget();
        if (!st.started || !V6.motion) st.GY = st.GYt;
        layoutUI();
        POSTS.forEach(p => { p.sx = null; });
      }
    };
    V6.on('safe', () => { if (!layer.hidden) { layoutUI(); POSTS.forEach(p => { p.sx = null; }); } });
    V6.on('sky', () => { SKY.key = ''; });
    // motion turned off while a held key walks him: stop there (a walk with motion off would jump to the end)
    V6.on('motion', on => {
      if (on || layer.hidden) return;
      held.clear(); st.hold = 0; if (!st.job && !st.run && L.action === 'walk') L.stop();
      // a run ends where it was going (as leo.js ends a walk), and a post he is reading opens
      const r = st.run;
      if (r) { st.run = null; L.stop(); L.x = r.to; r.arrive(); }
      else if (st.job && st.job.kind === 'post' && st.job.phase === 'read') openCard(st.job.post);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!layer.hidden) layoutUI(); });
    return inst;
  }
})();
