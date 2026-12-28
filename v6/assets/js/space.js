'use strict';
/* v6 · space.js: the way up from the moon. An easter egg.
   Leonardo, 2026-12-27: "make clicking the moon bring you to an animated,
   orbiting, interactive orbit around earth, then if another action is done to
   an animated, orbiting, interactive solar system that is clickable, then to
   the galaxy, which you can only click on the black hole or the star cluster."

   One scene, 'space', with five places (V6.state.place, #space/<place>):
     earth    the globe turns (drag it, or the arrow keys), the Moon goes
              round it, he floats beside it; four pins from V6.data.regions;
              the Sun, or Zoom out, leads on
     solar    eight planets, the belt and the Sun, laid out after the picture
              he sent (tilted blue orbits, a bright Sun, a grey belt, a faint
              violet nebula), drawn here from nothing; each can be clicked for
              a close-up and a fact; Earth leads back down
     galaxy   a turning spiral; only the black hole and the star cluster are
              targets
     hole     the black hole up close; falling in lands on the pond
     cluster  the 25 entries of the archive as stars, one constellation per
              topic; a star opens its page (#space/cluster:<slug>)

   THE WORDS a visitor reads are all in W0 (V6.space.words). The numbers were
   checked on 2026-12-27 against NASA's planetary fact sheet
   (nssdc.gsfc.nasa.gov/planetary/factsheet: diameters, days, years, the
   Moon's distance and period), science.nasa.gov/sun/facts (the Sun's
   diameter, 1.4 million km) and science.nasa.gov/universe/black-holes
   (Sagittarius A*, 4 million Suns). Moon counts are left out: they change.

   HOW IT IS DRAWN. ball() is a sphere: per radius a table of latitude,
   longitude and normal for each pixel (cached), then a lookup in the body's
   own map, lit in four steps through the Bayer matrix. The Earth's map is
   rasterized once from the coastlines in LAND, written by hand in degrees.
   The galaxy and the black hole are fields: per pixel an arm phase or a disc
   angle is worked out once per layout, and a frame only looks it up, shifted.
   Colours: palette.js only.

   MOVING BETWEEN PLACES is main.js's whole-pixel zoom, into and out of
   zoomRect(place). Motion off: no zoom, nothing turns by itself, a close-up
   snaps; dragging still turns the globe. The wheel does nothing. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.scene || !V6.Surface) return;
  const { col, clamp, lerp, hash, rng, bay } = V6;
  const P = V6.PAL, TAU = Math.PI * 2, RAD = Math.PI / 180;
  const SL = P.slate, PL = P.plum, FL = P.flame, SK = P.skin, TP = P.topic, LN = P.ladder.night, LD = P.ladder.dusk, LY = P.ladder.day;
  const INK = P.deep;

  /* --------------------------------------------------------------- words */
  const W0 = {
    title: 'Space',
    moonButton: 'The moon',                                    // the button on the pond (read out, not shown)
    earth: { title: 'Earth', line: 'The pins mark where I am from, and Groton. Drag the globe to turn it.' },
    solar: { title: 'Solar system', line: 'Pick a planet to see it up close.' },
    galaxy: { title: 'Milky Way', line: 'Two places are open from here: the black hole in the middle and the star cluster.' },
    hole: { title: 'Black hole', line: 'Sagittarius A*, at the center of the Milky Way. It holds as much mass as 4 million Suns. Falling in takes you back to the pond.' },
    cluster: { title: 'Star cluster', line: 'Each star is a page from the archive, and each constellation is a topic.' },
    moon: { title: 'Moon', line: 'The same moon as the one over the pond. It is 384,000 km away and goes around us in 27.3 days.' },
    sun: { title: 'Sun', line: 'About 109 Earths would fit side by side across it.' },
    mercury: { title: 'Mercury', line: 'A year there is 88 days. From one noon to the next takes 176.' },
    venus: { title: 'Venus', line: 'It turns backward, and one turn takes 243 days, longer than its year of 225.' },
    mars: { title: 'Mars', line: 'A day there is 24.7 hours, close to ours. A year is 687 days.' },
    jupiter: { title: 'Jupiter', line: 'Eleven times as wide as Earth, and it turns once every 9.9 hours.' },
    saturn: { title: 'Saturn', line: 'About nine times as wide as Earth without the rings. One year there is 29 of ours.' },
    uranus: { title: 'Uranus', line: 'It turns on its side. One year there is 84 of ours.' },
    neptune: { title: 'Neptune', line: 'One trip around the Sun takes it 164 of our years.' },
    himself: 'Leonardo, floating',
    keys: { pond: 'Back to the pond', out: 'Zoom out', toEarth: 'Back to Earth', toSolar: 'Back to the solar system', toGalaxy: 'Back to the galaxy', all: 'All planets', fall: 'Fall in' }
  };

  const K = {
    spin: 5,                    // degrees a second the globe turns by itself
    hold: 7,                    // s it stays on a place that was picked
    moonT: 26,                  // s for the Moon to go round
    zoom: 0.7,                  // s to a planet's close-up
    galaxy: 0.075               // radians a second
  };

  /* ---------------------------------------------------------- the Earth's map
     Coastlines in degrees (longitude, latitude), written by hand, coarse:
     the globe is at most 140 px across, so a pixel is about a degree. */
  const LAND = [
    // North and Central America
    [-168,66,-156,71,-140,70,-125,70,-110,68,-95,68,-94,72,-85,69,-82,67,-87,64,-94,61,-94,58,-85,55,-82,52,-79,52,-79,55,-77,57,-78,62,-73,62,-69,59,-65,60,-62,57,-56,52,-60,50,-66,50,-65,48,-61,46,-66,44,-70,43,-70,41.5,-74,40.5,-76,37,-76,35,-81,31.5,-80,27,-80.5,25,-82,26.5,-83,29.5,-85,30,-89,30,-94,29.5,-97,27,-97.5,22,-95,18.5,-91,18.5,-90.5,21,-87,21.5,-88,17,-86,15.5,-83,15,-83.5,11,-82,9,-79.5,9.5,-77.5,8.5,-78,7.5,-80.5,7.5,-83,8.5,-86,11,-88,13,-92,14.5,-95,16,-100,17,-105.5,20,-106,23,-109,26,-112.5,30,-114.5,31.5,-112,27,-110,23,-112,25,-115,28.5,-117,32.5,-120.5,34.5,-122.5,37.5,-124.3,41,-124,46,-123,49,-128,51,-131,55,-136,58.5,-142,60,-150,60,-154,58,-160,55.5,-164,54.8,-158,58.5,-162,60,-165,62,-162,64.5],
    [-62,66,-65,62.5,-72,64,-78,65,-73,68,-80,70,-88,71,-85,73.5,-78,73,-68,70], [-117,73,-105,73,-102,69,-115,69], [-92,81,-75,83,-62,82.5,-75,78,-88,76,-95,77], [-125,72,-116,74,-123,75.5],
    [-59,47.6,-53,46.7,-53,49,-56,51.5], [-73,78,-60,82,-32,83.5,-12,81.5,-20,75,-22,70.5,-32,68,-40,65,-43,60,-48,61,-53,66,-54,70,-58,75.5],
    [-85,22,-80,23.2,-74,20.4,-78,19.8], [-74,19.8,-69,19.5,-69,18,-74,18],
    // South America
    [-77.5,8.5,-72,12,-62,10.5,-52,5,-50,0,-44,-2.5,-35,-6,-37,-11,-39,-17,-41,-22,-48,-26,-49,-29,-53.5,-34,-58,-35,-57,-38,-62,-39,-65,-42,-67,-46,-69,-51,-66,-55,-71,-54.5,-74.5,-50,-74,-42,-73,-37,-71.5,-31,-70.3,-20,-76,-14,-81,-6,-80,-2.5,-80,1,-77.5,4],
    // Africa, Madagascar
    [-6,35.8,10,37,11,33.5,20,31,25,32,32,31,34.5,28,37,21,39,15.5,43,11.5,51,12,48,5,41,-2,39,-7,40.5,-15,35,-20,35.5,-24,32.5,-28.5,27,-33.8,18.5,-34.5,15,-27,12,-17,13.5,-9,9,-1,9.5,4,4,6.3,-4,5.2,-8,4.4,-13,8.5,-17,14.5,-16.5,21,-13,27.5,-9.5,31], [49.5,-12.5,50,-16,47,-25,44,-24.5,44,-17],
    // Europe and Asia
    [-9,37,-9,43,-1.5,43.5,-1.5,46.5,-4.5,48.5,1.5,50.5,5,53,8.5,54,8.3,57,10.5,57.5,10.5,54.5,14,54,19,54.5,21,57,24,59.2,30,60,22,60.5,21.5,63,25,65.5,22,65.8,17.5,61.5,18.5,60,16.5,57,13,55.5,11,59,7.5,58,5,61,12,66,18,69.5,26,71,33,69.3,41,67,38,65,33,66.5,37,64,44,66,45,68,54,68.5,60,69,68,69,70,73,80,73,90,75.5,104,77.5,113,74,130,71.5,140,72.5,160,70,180,68.8,180,65,177,62.5,170,60,163,59.5,162,56,157,51.2,156,57,163,62,155,59.5,143,59.3,135,54.7,141,53,140,48,132,43.2,128,40,129.5,36,126.5,34.5,126,37.5,122,39.5,118,39,122,37,119,35,122,30,118,24.5,110,21,106,19.5,109,13,105,8.8,100.5,13.5,99.5,10,103.5,1.5,101,3,98.5,8,97.5,16.5,94,16,91.5,22.5,87,21.5,80,15,80,11,77.5,8,73,16,72.5,21,69,22.3,66.5,25,57,25.5,50,30,48,30,51.5,25,56.3,26,59.8,22.5,52,15.5,43.5,12.7,39,21,35,28,34.5,31.5,36,36.5,30.5,36.5,27,37,26.5,40,35,42,41.5,41.5,38,45,35,45,31,46.5,28,43.5,28.5,41.2,24,40.8,23.5,38,22,36.5,19.5,41,13.5,45.5,18.5,40,16,38,12.5,41.8,8.8,44.3,3.5,43.3,-0.5,38.5,-5.5,36],
    [-180,68.8,-170,66,-173,64.3,-180,65],
    [-5.5,50,1.3,51,1.5,52.8,-2,55.8,-2,57.6,-5,58.5,-6,56.5,-3,54.5,-5,52], [-10,52,-6.2,52.2,-6,54.5,-8.5,55.2,-10,54], [-24,65.5,-22,64,-18.5,63.4,-13.8,65,-16,66.5], [52,71,57,71,68,76.5,60,76], [12,79,22,80,24,78.5,15,77],
    [130,31.5,135,33.5,140,35,142,39.5,140,41.4,139,38,133,35.5], [140,42,145,43.3,142,45.4], [142,46,143.5,49,142.5,54,141.8,50], [120,23,122,25,121,22],
    [120.5,14,122,18.5,124,13], [122,7,126.5,7,125,10.5], [109,1.5,117,7,119,5,116,-4,110,-3], [95.3,5.5,104,-2,106,-6,101,-3], [105.5,-6.5,114.5,-7.5,114,-8.9,106,-7.8], [119,-5,120,0.5,125,1.5,121,-1,122,-4.5], [131,-1,141,-2.7,147.5,-6,150.5,-10.5,143,-9,138,-8,133,-4], [80,9.6,81.8,7,80.5,6],
    // Australia, New Zealand
    [114,-22,122,-18,129,-15,132,-11.5,137,-12,136,-15,140.5,-17.5,142.5,-11,146,-19,153,-25.5,153,-31,150,-37.5,144,-38.5,138,-35,131,-31.5,124,-33.5,115.5,-34,115,-29], [145,-41,148,-41,147,-43.5], [173,-35,178,-38,175,-41.5], [172.5,-41,174,-42,169,-46.5,167,-45.5],
    // Antarctica
    [-180,-90,-180,-78,-150,-77,-120,-74,-100,-73,-75,-73,-68,-68,-58,-63.5,-61,-69,-60,-75,-35,-78,-12,-71,10,-70,40,-69,55,-66,90,-66,130,-66,150,-68.5,170,-71.5,165,-78,180,-78,180,-90]
  ];
  const LAKES = [[47,45,53,46.8,52,41,54,37,49,37.5,50,41], [-92,47,-87,49,-84.5,47,-88,46.6], [-88,42,-87.8,45.5,-85.3,45.8,-86.3,42], [-84,46,-80.2,45,-82,43], [-83.2,41.8,-79,43.2,-79,42.6]];
  const SAND = [[-17,15,-15,30,10,34,33,31,38,18,30,15], [35,30,48,31,57,24,52,16,43,14], [46,38,60,43,75,42,68,36,60,27,52,29], [78,38,90,41,112,44,106,39,90,36], [116,-20,142,-20,142,-29,122,-31], [-118,36,-110,38,-103,32,-104,26,-112,30], [12,-18,20,-20,22,-28,16,-29], [-71,-18,-68,-22,-69,-28,-72,-26]];
  const JUNGLE = [[-78,6,-52,5,-46,-3,-52,-14,-66,-15,-78,-4], [9,5,28,5,30,-5,12,-6], [95,20,109,20,106,8,98,8], [94,6,120,8,152,-4,148,-11,105,-9]];
  /* a few large cities, for the night side */
  const CITY = [-74,40.7,-71,42.4,-79.4,43.7,-87.6,41.9,-84.4,33.8,-80.2,25.8,-95.4,29.8,-96.8,32.8,-118.2,34,-122.4,37.8,-122.3,47.6,-99.1,19.4,-46.6,-23.5,-43.2,-22.9,-58.4,-34.6,-70.7,-33.4,-74.1,4.7,-77,-12,-0.1,51.5,2.4,48.9,13.4,52.5,4.4,50.8,-3.7,40.4,12.5,41.9,37.6,55.8,29,41,31.2,30,3.4,6.5,28,-26.2,36.8,-1.3,51.4,35.7,55.3,25.2,67,24.9,72.9,19.1,77.2,28.6,88.4,22.6,90.4,23.8,100.5,13.7,106.8,-6.2,103.8,1.3,114.1,22.3,121.5,31.2,116.4,39.9,113.3,23.1,104,30.6,127,37.6,139.7,35.7,135.5,34.7,121,14.6,151.2,-33.9,145,-37.8,30.3,59.9,30.5,50.5];
  /* where the pins stand */
  const AT = { beijing: [116.4, 39.9], ontario: [-79.6, 43.6], florida: [-80.2, 26.1], groton: [-71.6, 42.6] };

  function inPoly(p, x, y) {
    let c = false;
    for (let i = 0, n = p.length, j = n - 2; i < n; j = i, i += 2) {
      const yi = p[i + 1], yj = p[j + 1];
      if ((yi > y) !== (yj > y) && x < ((p[j] - p[i]) * (y - yi)) / (yj - yi) + p[i]) c = !c;
    }
    return c;
  }
  /** paint class k over the polygons (only where the map holds `on`, if given) */
  function raster(d, w, h, polys, k, on) {
    for (const p of polys) {
      let x0 = 999, x1 = -999, y0 = 99, y1 = -99;
      for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
      for (let r = Math.max(0, Math.floor(90 - y1)); r < Math.min(h, Math.ceil(90 - y0)); r++) for (let c = Math.max(0, Math.floor(x0 + 180)); c < Math.min(w, Math.ceil(x1 + 180)); c++) {
        if (on !== undefined && !on(d[r * w + c])) continue;
        if (inPoly(p, c - 179.5, 89.5 - r)) d[r * w + c] = k;
      }
    }
  }
  const ramp = (...a) => a.map(c => col(c));
  /** smooth value noise that wraps round in x (period px cells) */
  function noise(x, y, px, seed) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, m = v => ((v % px) + px) % px;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return lerp(lerp(hash(m(xi), yi, seed), hash(m(xi + 1), yi, seed), sx), lerp(hash(m(xi), yi + 1, seed), hash(m(xi + 1), yi + 1, seed), sx), sy);
  }

  /* a body's map: { w, h, d: class per texel, ramps: class -> [night, dusk, day, noon] } */
  const TEX = {};
  function tex(name) { return TEX[name] || (TEX[name] = MAKE[name]()); }
  function paint(w, h, ramps, fn) { const d = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = fn(x, y); return { w, h, d, ramps }; }
  const MAKE = {
    earth() {
      const w = 360, h = 180, d = new Uint8Array(w * h);
      const land = v => v >= 2;
      raster(d, w, h, LAND, 3);
      raster(d, w, h, LAKES, 1);
      raster(d, w, h, SAND, 4, land);
      raster(d, w, h, JUNGLE, 2, land);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, lat = 90 - y, n = noise(x / 9, y / 9, 40, 5);
        if (land(d[i])) {
          if (lat < -60 || lat > 74 + n * 5 || (lat > 59.5 && x > 106 && x < 168 && inPoly(LAND[6], x - 179.5, 89.5 - y))) d[i] = 6;   // ice
          else if (lat > 60 + n * 8) d[i] = 5;                                             // tundra
          else if (d[i] === 3 && n > 0.56) d[i] = 2;                                       // forest among the grass
        } else if (lat > 80 + n * 6) d[i] = 6;                                             // the pack ice
      }
      const s = d.slice();                                                                 // shallow water round the coasts
      for (let y = 1; y < h - 1; y++) for (let x = 0; x < w; x++) if (s[y * w + x] === 0) {
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0]]) if (land(s[(y + b) * w + ((x + a + w) % w)])) { d[y * w + x] = 1; break; }
      }
      const lamps = new Uint8Array(w * h);
      for (let i = 0; i < CITY.length; i += 2) { const x = Math.round(CITY[i] + 179.5), y = Math.round(89.5 - CITY[i + 1]); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [-1, 0]]) lamps[(y + b) * w + ((x + a + w) % w)] = a || b ? 1 : 2; }
      return { w, h, d, lamps, ramps: [
        ramp(LN[1], TP.rink[0], TP.rink[1], TP.rink[1]), ramp(LN[2], TP.rink[0], TP.rink[1], TP.rink[2]),
        ramp(SL[0], TP.build[0], TP.build[0], TP.build[1]), ramp(SL[0], TP.build[0], TP.build[1], TP.build[2]),
        ramp(PL[0], P.wood[2], SK[1], SK[2]), ramp(SL[0], SL[2], SL[5], SL[6]), ramp(SL[1], SL[5], SL[7], SL[9])] };
    },
    clouds() {
      return paint(180, 90, [null, ramp(SL[1], SL[5], SL[8], P.white)], (x, y) => {
        const lat = 90 - y * 2, n = noise(x / 9 + y / 9, y / 3.4, 20, 21) * 0.6 + noise(x / 4 - y / 7, y / 1.8, 45, 22) * 0.4;
        const belt = 0.7 - 0.07 * Math.cos(lat * RAD * 6) + (Math.abs(lat) > 68 ? 0.2 : 0);
        return n > belt ? 1 : 0;
      });
    },
    moon() {
      const spots = []; const R = rng(4);
      for (let i = 0; i < 9; i++) spots.push([R() * 64, 6 + R() * 18, 2.5 + R() * 4.5]);
      return paint(64, 32, [ramp(LN[3], PL[3], PL[6], PL[7]), ramp(LN[2], PL[2], PL[4], PL[5])], (x, y) => (spots.some(s => { const dx = Math.min(Math.abs(x - s[0]), 64 - Math.abs(x - s[0])); return dx * dx + (y - s[1]) * (y - s[1]) * 1.4 < s[2] * s[2]; }) ? 1 : 0));
    },
    mercury() { return paint(64, 32, [ramp(SL[0], SL[2], SL[5], SL[7]), ramp(SL[0], SL[2], SL[4], SL[5]), ramp(SL[1], SL[4], SL[6], SL[8])], (x, y) => { const n = noise(x / 3, y / 3, 21, 31), m = noise(x / 6, y / 6, 11, 32); return n > 0.7 ? 2 : m < 0.4 ? 1 : 0; }); },
    venus() { return paint(64, 32, [ramp(PL[1], SK[0], SK[1], SK[2]), ramp(PL[1], SK[0], SK[2], SK[3])], (x, y) => (noise(x / 10 + y * 0.25, y / 2.2, 6, 41) > 0.5 ? 1 : 0)); },
    mars() { return paint(64, 32, [ramp(PL[1], P.wood[2], '#cc697b', SK[1]), ramp(PL[0], P.wood[1], P.wood[3], '#cc697b'), ramp(SL[1], SL[5], SL[8], SL[9])], (x, y) => (y < 2 + noise(x / 4, 1, 16, 53) * 2 || y > 30 ? 2 : noise(x / 7, y / 4, 9, 51) > 0.56 ? 1 : 0)); },
    jupiter() {
      const band = [1, 1, 0, 0, 2, 2, 0, 0, 0, 3, 3, 2, 2, 0, 0, 1, 1, 0, 0, 0, 2, 3, 3, 2, 0, 0, 0, 2, 2, 1, 1, 1];
      return paint(96, 32, [ramp(PL[1], SK[0], SK[2], SK[3]), ramp(PL[0], P.wood[2], P.wood[4], SK[1]), ramp(PL[1], P.wood[2], SK[1], SK[2]), ramp(PL[0], P.wood[1], SK[0], SK[1]), ramp(P.flameDeep, FL[0], FL[1], LD[4])], (x, y) => {
        const dx = (x - 30) / 7, dy = (y - 21.5) / 2.6;
        if (dx * dx + dy * dy < 1) return 4;
        if (dx * dx + dy * dy < 1.9) return 0;
        return band[clamp(Math.round(y + (noise(x / 6, y / 2, 16, 61) - 0.5) * 2.6), 0, 31)];
      });
    },
    saturn() { const band = [1, 1, 1, 0, 0, 2, 0, 0, 0, 1, 0, 0, 2, 2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1]; return paint(64, 32, [ramp(PL[1], SK[0], SK[2], SK[3]), ramp(PL[0], P.wood[2], SK[1], SK[2]), ramp(PL[1], P.wood[3], SK[2], P.white)], (x, y) => band[y]); },
    uranus() { return paint(64, 32, [ramp(LN[3], TP.rink[1], TP.rink[2], TP.rink[3]), ramp(LN[3], TP.rink[1], TP.rink[3], LY[4])], (x, y) => (noise(x / 14 + y * 0.1, y / 5, 4, 71) > 0.62 ? 1 : 0)); },
    neptune() { return paint(64, 32, [ramp(LN[2], LN[6], LY[0], LY[1]), ramp(LN[1], LN[5], LN[6], LY[0]), ramp(LN[4], LY[0], LY[2], LY[4])], (x, y) => { const dx = (x - 20) / 6, dy = (y - 19) / 2.4; if (dx * dx + dy * dy < 1) return 1; const n = noise(x / 8, y / 1.6, 8, 81); return n > 0.8 ? 2 : n < 0.3 ? 1 : 0; }); }
  };

  /* ---------------------------------------------------------------- a sphere */
  const TAB = new Map();
  function table(r, tilt, roll) {
    const key = r + '|' + Math.round(tilt * 100) + '|' + Math.round(roll * 100);
    let T = TAB.get(key);
    if (T) return T;
    const X = [], Y = [], LA = [], LO = [], NX = [], NY = [], NZ = [], s = 1 / (r + 0.35);
    const ct = Math.cos(tilt), st = Math.sin(tilt), cr = Math.cos(roll), sr = Math.sin(roll);
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      if (x * x + y * y > r * r + r * 0.7) continue;
      const nx = x * s, ny = -y * s, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const ux = nx * cr + ny * sr, uy = -nx * sr + ny * cr;
      const yy = uy * ct + nz * st, zz = -uy * st + nz * ct;
      X.push(x); Y.push(y); NX.push(nx); NY.push(ny); NZ.push(nz);
      LA.push(0.5 - Math.asin(clamp(yy, -1, 1)) / Math.PI); LO.push(Math.atan2(ux, zz) / TAU);
    }
    T = { n: X.length, X: Int16Array.from(X), Y: Int16Array.from(Y), LA: Float32Array.from(LA), LO: Float32Array.from(LO), NX: Float32Array.from(NX), NY: Float32Array.from(NY), NZ: Float32Array.from(NZ) };
    if (TAB.size > 90) TAB.clear();
    TAB.set(key, T);
    return T;
  }
  /** draw body t at (cx, cy); lon: the longitude in the middle (degrees); o: tilt, roll, light [x, y, z], clouds, cloudLon, air */
  function ball(g, cx, cy, r, t, lon, o) {
    r = Math.max(1, Math.round(r)); cx = Math.round(cx); cy = Math.round(cy);
    const W = g.W, H = g.H, b = g.buf;
    if (cx + r + 2 < 0 || cy + r + 2 < 0 || cx - r - 2 >= W || cy - r - 2 >= H) return;
    const T = table(r, o.tilt || 0, o.roll || 0), L = o.light || [0.6, 0.45, 0.66], c2 = o.clouds;
    const base = lon / 360 + 0.5 + 8, cb = c2 ? o.cloudLon / 360 + 0.5 + 8 : 0;
    for (let i = 0; i < T.n; i++) {
      const x = cx + T.X[i], y = cy + T.Y[i];
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const dot = T.NX[i] * L[0] + T.NY[i] * L[1] + T.NZ[i] * L[2];
      let lv = Math.floor(dot * 2.7 + 0.72 + bay(x, y));
      lv = lv < 0 ? 0 : lv > 3 ? 3 : lv;
      const u = (T.LO[i] + base) % 1, row = Math.min(t.h - 1, (T.LA[i] * t.h) | 0) * t.w, q = row + ((u * t.w) | 0);
      let c = t.ramps[t.d[q]][lv];
      if (t.lamps && !lv && t.lamps[q]) c = t.lamps[q] > 1 ? LAMP[1] : LAMP[0];
      if (c2) {
        const k = c2.d[Math.min(c2.h - 1, (T.LA[i] * c2.h) | 0) * c2.w + (((T.LO[i] + cb) % 1) * c2.w | 0)];
        if (k) c = c2.ramps[k][lv];
      }
      b[y * W + x] = c;
    }
    if (o.air) for (let a = 0; a < 360; a += 0.5) {                       // a thin line of air on the lit side
      const nx = Math.cos(a * RAD), ny = Math.sin(a * RAD), k = nx * L[0] + ny * L[1];
      if (k < 0.05) continue;
      const x = Math.round(cx + nx * (r + 1)), y = Math.round(cy - ny * (r + 1));
      if (x >= 0 && y >= 0 && x < W && y < H && k + 0.2 > bay(x, y)) b[y * W + x] = k > 0.5 ? AIR[1] : AIR[0];
    }
  }
  const LAMP = ramp(FL[2], FL[4]), AIR = ramp(TP.rink[1], TP.rink[3]);

  /** the Sun: a pale core, two warmer rims and rays that breathe */
  function sun(g, cx, cy, r, t) {
    cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
    const R = Math.round(r * 2.1), pulse = 0.06 * Math.sin(t * 1.3);
    const x0 = Math.max(0, cx - R), x1 = Math.min(g.W, cx + R + 1), y0 = Math.max(0, cy - R), y1 = Math.min(g.H, cy + R + 1);
    const C = ramp(P.flameDeep, FL[0], FL[1], FL[2], FL[3], FL[4], FL[5]);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const dx = x - cx, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy) / r;
      if (d <= 1.04) { const n = noise((dx + t * 2) / 4 + 40, dy / 4 + 40, 999, 91); g.buf[y * g.W + x] = d > 0.93 ? C[4] : d > 0.76 || (n > 0.68 && d > 0.25) ? C[5] : C[6]; continue; }
      const a = Math.atan2(dy, dx), ray = 0.16 * Math.sin(a * 7 + t * 0.35) + 0.1 * Math.sin(a * 12 - t * 0.5);
      const k = (1 - (d - 1) / (1.02 + ray + pulse)) * 3.4 - 0.55 + bay(x, y);
      if (k >= 1) g.buf[y * g.W + x] = C[Math.min(3, Math.floor(k)) - (d > 1.55 ? 1 : 0)] || C[0];
    }
  }
  /** Saturn's rings, the half behind it or in front */
  function rings(g, cx, cy, r, front, col2) {
    const R = Math.ceil(r * 2.25), ca = Math.cos(-0.32), sa = Math.sin(-0.32), C = col2;
    for (let y = Math.max(0, Math.round(cy) - R); y < Math.min(g.H, Math.round(cy) + R); y++) for (let x = Math.max(0, Math.round(cx) - R); x < Math.min(g.W, Math.round(cx) + R); x++) {
      const dx = x - cx, dy = y - cy, u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
      if ((v > 0) !== front) continue;
      const e = Math.sqrt(u * u + (v / 0.3) * (v / 0.3)) / r;
      if (e < 1.28 || e > 2.18 || (e > 1.78 && e < 1.86)) continue;
      g.buf[y * g.W + x] = e < 1.42 ? C[0] : e < 1.78 ? C[(e > 1.6 ? 1 : 2)] : C[1];
    }
  }

  /* ------------------------------------------------------------- the planets
     a: its orbit's size as a share of Neptune's; r: px at the front of the
     orbit; T: s for one trip (Kepler's order, squeezed); d: s for one turn */
  const BODIES = [
    { key: 'mercury', a: 0.15, r: 2.4, T: 11, d: 16, at: 2.2 }, { key: 'venus', a: 0.225, r: 3.6, T: 17, d: -20, at: 5.2 },
    { key: 'earth', a: 0.31, r: 4, T: 24, d: 8, at: 0.6, tilt: 0.35 }, { key: 'mars', a: 0.39, r: 3, T: 34, d: 8, at: 3.7, tilt: 0.3 },
    { key: 'jupiter', a: 0.6, r: 10.5, T: 62, d: 5, at: 1.15 }, { key: 'saturn', a: 0.75, r: 8, T: 88, d: 6, at: 3.35, tilt: 0.3 },
    { key: 'uranus', a: 0.88, r: 5.6, T: 120, d: 9, at: 5.5, roll: 1.45 }, { key: 'neptune', a: 1, r: 5.4, T: 150, d: 9, at: 2.45, tilt: 0.3 }
  ];
  const body = k => BODIES.find(b => b.key === k);
  /* the constellations: one per topic, a star per entry, drawn as a hockey
     stick, two beamed notes, a dipper, a short line and a heart */
  const FIGURES = {
    rink: { s: [0.1, 0, 0.36, 0.4, 0.62, 0.8, 1, 1], l: [0, 1, 1, 2, 2, 3], wide: [0.13, 0.3, 0.15, 0.42], tall: [0.24, 0.14, 0.32, 0.18] },
    music: { s: [0, 1, 0.27, 0.86, 0.27, 0.44, 0.27, 0.06, 0.95, 0, 0.95, 0.4, 0.95, 0.8, 0.66, 0.94], l: [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7], wide: [0.4, 0.3, 0.2, 0.46], tall: [0.7, 0.22, 0.4, 0.26] },
    build: { s: [0, 0.1, 0.2, 0, 0.38, 0.2, 0.56, 0.42, 0.62, 0.96, 0.97, 1, 1, 0.5], l: [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 3], wide: [0.77, 0.28, 0.32, 0.36], tall: [0.4, 0.52, 0.62, 0.17] },
    research: { s: [0, 1, 1, 0], l: [0, 1], wide: [0.22, 0.84, 0.16, 0.16], tall: [0.24, 0.8, 0.28, 0.08] },
    shared: { s: [0.5, 1, 0, 0.2, 0.5, 0.42, 1, 0.12], l: [0, 1, 1, 2, 2, 3, 3, 0], wide: [0.6, 0.82, 0.16, 0.28], tall: [0.72, 0.8, 0.32, 0.17] }
  };
  const PLACES = ['earth', 'solar', 'galaxy', 'hole', 'cluster'];

  V6.space = { words: W0, places: PLACES };

  /* ================================================================ scene */
  V6.scene('space', { kind: 'space', title: W0.title, create });

  function create(ctx) {
    const layer = ctx.layer, D = V6.data || { regions: [], entries: [], topics: [], byTopic: () => [] };
    const doc = document;
    const st = {
      place: 'earth', pick: null, f: 0, ft: 0,              // the close-up: whose, how far in
      lon: -62, vel: 0, drag: null, to: null, holdT: 0, pin: null, moonPick: false,
      clock: 0, slow: 1, hover: null, spinT: -1, ptr: null, fallT: -1
    };
    let lo = null, sky = null, skyKey = '', gal = null, hol = null, stars = [], beds = null, on = false;

    /* ---------------------------------------------------------- the window */
    const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    const bar = el('section', 'space-bar frame'), txt = el('div', 'space-text'), h2 = el('h2', 'space-title'), line = el('p', 'space-line'), keys = el('div', 'space-keys');
    bar.setAttribute('aria-label', W0.title);
    h2.tabIndex = -1;
    txt.append(h2, line); bar.append(txt, keys);
    const button = (text, fn, go) => { const b = el('button', 'btn' + (go ? ' btn--go' : ''), text); b.type = 'button'; b.addEventListener('click', fn); keys.appendChild(b); return b; };
    const go = (place, o) => V6.go({ view: 'space', place }, o);
    const home = () => V6.go({ view: 'home' });
    let barKey = '';
    function words() {
      if (st.place === 'earth' && st.pin) { const r = D.regions.find(x => x.key === st.pin); if (r) return { title: r.name, line: r.line }; }
      if (st.place === 'earth' && st.moonPick) return W0.moon;
      if (st.place === 'solar' && st.pick) return W0[st.pick];
      return W0[st.place];
    }
    function syncBar(speak) {
      const w = words();
      h2.textContent = w.title; line.textContent = w.line;
      const k = st.place + (st.place === 'solar' && st.pick ? '+' : '');
      if (k !== barKey) {
        const had = keys.contains(doc.activeElement);
        barKey = k; keys.textContent = '';
        if (st.place === 'earth') {
          for (const r of D.regions) if (AT[r.key]) { const b = button(r.name, () => lookAt(r.key)); b.dataset.pin = r.key; }
          button(W0.keys.out, () => go('solar'), true); button(W0.keys.pond, home);
        } else if (st.place === 'solar') {
          if (st.pick) button(W0.keys.all, () => unpick(), true); else button(W0.keys.out, () => go('galaxy'), true);
          button(W0.keys.toEarth, () => go('earth'));
        } else if (st.place === 'galaxy') button(W0.keys.toSolar, () => go('solar'));
        else if (st.place === 'hole') { button(W0.keys.fall, fall, true); button(W0.keys.toGalaxy, () => go('galaxy')); }
        else button(W0.keys.toGalaxy, () => go('galaxy'));
        if (had && keys.firstChild) keys.firstChild.focus({ preventScroll: true });
      }
      keys.querySelectorAll('[data-pin]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pin === st.pin)));
      if (speak && V6.ui.say) V6.ui.say(w.title + '. ' + w.line);
    }

    /* ---------------------------------------------------------- the targets */
    const hot = {};
    const spot = (key, label, fn, o) => {
      const b = V6.ui.hotspot(layer, Object.assign({ x: 0, y: 0, w: 10, h: 10, label, plate: 'top', onActivate: fn, onEnter: () => { st.hover = key; }, onLeave: () => { if (st.hover === key) st.hover = null; } }, o || {}));
      b.hidden = true; hot[key] = b; return b;
    };
    spot('e:sun', W0.sun.title, () => go('solar'));
    spot('e:moon', W0.moon.title, () => { st.pin = null; st.moonPick = !st.moonPick; play('space.pick'); syncBar(true); });
    for (const r of D.regions) if (AT[r.key]) spot('e:' + r.key, r.name, () => lookAt(r.key)).tabIndex = -1;   // the window's buttons are the keyboard's way
    spot('e:him', W0.himself, () => { st.spinT = 0; play('space.pick', { rate: 0.8 }); }, { plate: 'none' });
    spot('s:sun', W0.sun.title, () => pick('sun'));
    for (const b of BODIES) spot('s:' + b.key, b.key === 'earth' ? W0.earth.title : W0[b.key].title, () => (b.key === 'earth' ? go('earth') : pick(b.key)));
    spot('g:hole', W0.hole.title, () => go('hole'));
    spot('g:cluster', W0.cluster.title, () => go('cluster'));
    spot('h:hole', W0.keys.fall, fall, { plate: 'none' });
    const labels = {};
    for (const tp of D.topics) {
      if (!FIGURES[tp.key]) continue;
      const s = el('span', 'space-topic', tp.name); s.style.color = TP[tp.key][3]; s.hidden = true; layer.appendChild(s); labels[tp.key] = s;
      const list = D.byTopic(tp.key).map(e => e.i);
      list.forEach((i, k) => spot('c:' + i, D.entries[i].t, () => V6.go({ entry: i }, { list }), { className: 'hot--star' }));
    }
    layer.appendChild(bar);                                 // after the targets in Tab order

    const play = (n, o) => { if (V6.sound && V6.sound.play) V6.sound.play(n, o); };
    function lookAt(key) {
      st.pin = st.pin === key && !st.to ? null : key; st.moonPick = false;
      if (st.pin) { st.to = AT[key][0]; st.vel = 0; st.holdT = K.hold; if (!V6.motion) { st.lon = st.to; st.to = null; } play('space.pick'); }
      syncBar(true);
    }
    function pick(key) { if (st.pick === key) return; st.pick = key; st.f = V6.motion ? 0 : 1; st.ft = 1; play('space.pick'); syncBar(true); const had = layer.contains(doc.activeElement); placeHot(); if (had) h2.focus({ preventScroll: true }); }
    function unpick() { const k = st.pick; st.ft = 0; if (!V6.motion) { st.f = 0; st.pick = null; } else st.closing = true; syncClose(k); }
    function syncClose(k) { const p = st.pick; st.pick = null; syncBar(false); st.pick = p; if (k && hot['s:' + k] && V6.ui.recentInput) st.refocus = k; }
    function fall() {
      if (st.fallT >= 0) return;
      if (!V6.motion) { home(); return; }
      st.fallT = 0; play('space.fall');
    }

    /* -------------------------------------------------------------- layout */
    function layout() {
      const W = V6.stage.W, H = V6.stage.H, px = V6.stage.px, s = V6.ui.safe();
      const top = s.top + 2, br = bar.getBoundingClientRect();
      const bot = Math.min(H, br.height ? Math.floor(br.top / px) - 2 : H - 24);
      const fw = W, fh = Math.max(60, bot - top), tall = fh > fw * 0.95;
      lo = { W, H, top, bot, fw, fh, tall, mx: Math.round(W / 2), my: Math.round(top + fh / 2) };
      /* Earth */
      const R = Math.round(clamp(Math.min(fh * (tall ? 0.27 : 0.4), W * (tall ? 0.33 : 0.23)), 24, 72));
      const e = lo.earth = { R, x: lo.mx + (tall ? 0 : Math.round(W * 0.02)), y: lo.my + (tall ? -Math.round(fh * 0.03) : 2) };
      e.moonA = Math.min(R * 2.05, W / 2 - 9); e.moonB = R * (tall ? 0.62 : 0.42); e.moonR = Math.max(5, Math.round(R * 0.14));
      e.sun = { x: W - (tall ? 24 : 30), y: top + (tall ? 20 : 18), r: tall ? 7 : 8 };
      e.him = tall ? { x: Math.round(W * 0.2), y: Math.round(bot - Math.max(22, fh * 0.12)) } : { x: Math.round(Math.max(28, e.x - R - (e.x - R) * 0.55)), y: lo.my - Math.round(fh * 0.16) };
      /* the solar system: tilted, and stood on end on a tall stage */
      const roll = tall ? -1.02 : -0.13, ratio = tall ? 0.5 : 0.44, cr = Math.cos(roll), sr = Math.sin(roll);
      const ex = Math.sqrt(cr * cr + ratio * ratio * sr * sr), ey = Math.sqrt(sr * sr + ratio * ratio * cr * cr);
      lo.solar = { A: Math.min((fw / 2 - 9) / ex, (fh / 2 - 8) / ey), ratio, cr, sr, x: lo.mx, y: lo.my };
      lo.solar.k = clamp(lo.solar.A / 150, 0.72, 1.25);
      lo.solar.sun = Math.round(9.5 * lo.solar.k);
      lo.big = Math.round(clamp(Math.min(fh * 0.34, W * 0.26), 22, 58));
      /* the galaxy */
      const gr = tall ? 0.62 : 0.44;
      lo.gal = { a: Math.round(Math.min(W * (tall ? 0.47 : 0.4), fh * 0.5 / gr * 0.92)), ratio: gr, roll: tall ? -0.5 : -0.22, x: lo.mx - (tall ? 0 : Math.round(W * 0.05)), y: lo.my + (tall ? Math.round(fh * 0.05) : 4) };
      lo.clu = tall ? { x: Math.round(W * 0.78), y: top + Math.round(fh * 0.1) + 4 } : { x: Math.round(W * 0.88), y: top + Math.round(fh * 0.3) };
      gal = hol = null;
      lo.hole = { R: Math.round(clamp(Math.min(fh * 0.21, W * 0.135), 14, 40)), x: lo.mx, y: lo.my };
      layStars();
      buildSky();
      placeHot();
    }
    function buildSky() {
      const key = [lo.W, lo.H, st.place === 'galaxy' ? 'g' : 's'].join();
      if (key === skyKey && sky) return;
      skyKey = key;
      const { W, H } = lo, s = sky = new V6.Surface(W, H), far = st.place === 'galaxy';
      const N = ramp(LN[0], LN[1], LD[0], TP.music[0]), R = rng(12);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const wx = x + noise(x / 26, y / 26, 999, 6) * 34, wy = y + noise(x / 26, y / 26, 999, 7) * 34;      // warped, so no grid shows
        const n = noise(wx / 52, wy / 38, 999, 3) * 0.56 + noise(wx / 21, wy / 17, 999, 4) * 0.28 + noise(x / 8, y / 7, 999, 5) * 0.16;
        const v = (n - (far ? 0.56 : 0.44)) * 7 + bay(x, y);
        s.buf[y * W + x] = N[clamp(Math.floor(v), 0, 3)];
      }
      s.tw = [];
      const count = Math.round(W * H / 260);
      for (let i = 0; i < count; i++) {
        const x = Math.floor(R() * W), y = Math.floor(R() * H), k = R();
        s.buf[y * W + x] = col(k < 0.5 ? PL[3] : k < 0.78 ? SL[5] : k < 0.93 ? PL[5] : PL[7]);
        if (k > 0.965) s.tw.push({ x, y, p: R() * 9 });
      }
    }
    function layStars() {
      stars = []; lo.fig = {};
      const pad = 9, x0 = pad, y0 = lo.top + pad + 8, w = lo.W - pad * 2, h = lo.bot - pad - y0;
      for (const key in FIGURES) {
        const F = FIGURES[key], b = lo.tall ? F.tall : F.wide, list = D.byTopic(key);
        const cx = x0 + b[0] * w, cy = y0 + b[1] * h, fw = b[2] * w, fh = b[3] * h, pts = [];
        list.forEach((e, k) => {
          if (F.s[k * 2] === undefined) return;
          const p = { i: e.i, key, x: Math.round(cx + (F.s[k * 2] - 0.5) * fw), y: Math.round(cy + (F.s[k * 2 + 1] - 0.5) * fh), p: hash(e.i, 3, 8) * 9 };
          stars.push(p); pts.push(p);
        });
        lo.fig[key] = pts;
        const lb = labels[key];
        if (lb) { const by = Math.min.apply(null, pts.map(p => p.y)); V6.place(lb, Math.round(cx - fw / 2), by - 6); }
      }
    }

    /* ----------------------------------------------------------- positions */
    const EARTH_TILT = 0.38, EARTH_ROLL = -0.14, SUN_L = norm([0.7, 0.42, 0.58]);
    function norm(v) { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
    /** a place on the globe, in the frame: { x, y, z } (z > 0: on this side) */
    function onGlobe(ll) {
      const e = lo.earth, d = (ll[0] - st.lon) * RAD, la = ll[1] * RAD, X = Math.cos(la) * Math.sin(d), Y = Math.sin(la), Z = Math.cos(la) * Math.cos(d);
      const y1 = Y * Math.cos(EARTH_TILT) - Z * Math.sin(EARTH_TILT), z1 = Y * Math.sin(EARTH_TILT) + Z * Math.cos(EARTH_TILT);
      const cr = Math.cos(EARTH_ROLL), sr = Math.sin(EARTH_ROLL), x2 = X * cr - y1 * sr, y2 = X * sr + y1 * cr;
      return { x: Math.round(e.x + x2 * e.R), y: Math.round(e.y - y2 * e.R), z: z1 };
    }
    function moonAt() {
      const e = lo.earth, a = st.clock / K.moonT * TAU + 2.6, u = Math.cos(a) * e.moonA, v = Math.sin(a) * e.moonB, c = Math.cos(-0.22), s = Math.sin(-0.22);
      return { x: Math.round(e.x + u * c - v * s), y: Math.round(e.y + u * s + v * c), front: Math.sin(a) > 0 };
    }
    /** a planet on its orbit, in px from the Sun: x, y, depth -1 (far) .. 1 (near) */
    function orbit(a, ang) {
      const S = lo.solar, u = Math.cos(ang) * a * S.A, v = Math.sin(ang) * a * S.A * S.ratio;
      return { x: u * S.cr - v * S.sr, y: u * S.sr + v * S.cr, z: Math.sin(ang) };
    }
    const angle = b => b.at + st.clock / b.T * TAU;
    const bodyR = (b, z) => b.r * lo.solar.k * (1 + 0.22 * z);
    /** the camera: whose place holds still, where it is in the frame, how much everything grows */
    function camera() {
      const S = lo.solar;
      if (!st.pick || st.f <= 0) return { px: 0, py: 0, sx: S.x, sy: S.y, k: 1, f: 0 };
      const f = st.f, b = body(st.pick), q = b ? orbit(b.a, angle(b)) : { x: 0, y: 0, z: 0 }, r = b ? bodyR(b, q.z) : S.sun;
      const big = st.pick === 'saturn' ? lo.big * 0.72 : st.pick === 'sun' ? lo.big * 0.8 : lo.big;
      const k = Math.exp(Math.log(Math.max(1, big / r)) * f);
      return { px: q.x, py: q.y, sx: lerp(S.x + q.x, lo.mx, f), sy: lerp(S.y + q.y, lo.my, f), k, f };
    }

    /* ------------------------------------------------- targets on the frame */
    function seat(key, x, y, w, h, show) {
      const b = hot[key];
      if (!b) return;
      if (b.hidden === show) b.hidden = !show;
      if (!show) return;
      x = Math.round(x - w / 2); y = Math.round(y - h / 2);
      const k = x + ',' + y + ',' + w + ',' + h;
      if (b._at !== k) { b._at = k; V6.ui.move(b, x, y, w, h); }
    }
    function placeHot() {
      if (!lo) return;
      const p = st.place, e = lo.earth, S = lo.solar;
      const E = p === 'earth', O = p === 'solar', far = O && !st.pick;
      seat('e:sun', e.sun.x, e.sun.y, 24, 24, E);
      const m = moonAt(), hid = !m.front && Math.hypot(m.x - e.x, m.y - e.y) < e.R;
      seat('e:moon', m.x, m.y, e.moonR * 2 + 4, e.moonR * 2 + 4, E && !hid);
      for (const k in AT) { const q = onGlobe(AT[k]); seat('e:' + k, q.x, q.y - 4, 9, 12, E && q.z > 0.2); }
      seat('e:him', e.him.x, e.him.y, 24, 40, E);
      seat('s:sun', S.x, S.y, S.sun * 2, S.sun * 2, far);
      for (const b of BODIES) { const q = orbit(b.a, angle(b)), r = Math.max(5, Math.round(bodyR(b, q.z)) + 2); seat('s:' + b.key, S.x + q.x, S.y + q.y, r * 2, r * 2, far); }
      const G = p === 'galaxy';
      seat('g:hole', lo.gal.x, lo.gal.y, 22, 20, G);
      seat('g:cluster', lo.clu.x, lo.clu.y, 26, 26, G);
      seat('h:hole', lo.hole.x, lo.hole.y, lo.hole.R * 4, lo.hole.R * 3, p === 'hole');
      const C = p === 'cluster';
      for (const s of stars) seat('c:' + s.i, s.x, s.y, 11, 11, C);
      for (const k in labels) if (labels[k].hidden === C) labels[k].hidden = !C;
    }

    /* --------------------------------------------------------------- Earth */
    const PIN = {};
    function pinSprite(key, lit) {
      const k = key + lit;
      return PIN[k] || (PIN[k] = V6.sprite(['ffff.', 'fFFFF', 'ffff.', 'p....', 'p....', 'p....'], { f: key === 'groton' ? P.groton[2] : FL[2], F: key === 'groton' ? P.groton[3] : FL[3], p: P.white }, { outline: lit ? P.cream : INK, ax: 0, ay: 5 }));
    }
    function drawEarth(g, t) {
      const e = lo.earth, m = moonAt();
      sun(g, e.sun.x, e.sun.y, e.sun.r + (st.hover === 'e:sun' ? 1 : 0), t);
      for (let i = 0; i < 90; i++) {                                    // the Moon's path, dotted, behind and in front
        const a = i / 90 * TAU, u = Math.cos(a) * e.moonA, v = Math.sin(a) * e.moonB, c = Math.cos(-0.22), s = Math.sin(-0.22);
        const x = e.x + u * c - v * s, y = e.y + u * s + v * c;
        if (Math.sin(a) > 0 || Math.hypot(x - e.x, y - e.y) > e.R + 1) g.p(x, y, Math.sin(a) > 0 ? LN[6] : LN[4]);
      }
      const front = [];
      for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; if (Math.sin(a) > 0) front.push(a); }
      const moon = () => {
        if (st.hover === 'e:moon' || st.moonPick) g.ell(m.x, m.y, e.moonR + 2, e.moonR + 2, P.cream), g.ell(m.x, m.y, e.moonR + 1, e.moonR + 1, LN[0]);
        ball(g, m.x, m.y, e.moonR, tex('moon'), 20, { light: SUN_L });
      };
      if (!m.front) moon();
      ball(g, e.x, e.y, e.R, tex('earth'), st.lon, { tilt: EARTH_TILT, roll: EARTH_ROLL, light: SUN_L, clouds: tex('clouds'), cloudLon: st.lon - st.clock * 1.4, air: true });
      for (const a of front) { const u = Math.cos(a) * e.moonA, v = Math.sin(a) * e.moonB, c = Math.cos(-0.22), s = Math.sin(-0.22); g.p(e.x + u * c - v * s, e.y + u * s + v * c, LN[6]); }
      for (const k in AT) {
        const q = onGlobe(AT[k]);
        if (q.z < 0.12) continue;
        const lit = st.pin === k || st.hover === 'e:' + k;
        g.spr(pinSprite(k, lit), q.x, q.y - (lit && V6.motion ? V6.fx.bump ? (Math.floor(t * 3) & 1) : 0 : 0));
      }
      if (m.front) moon();
      drawHim(g, t);
    }
    /* he floats beside it: his own sprite in a bubble helmet, on a slow drift;
       clicked, he turns head over heels (quarter turns, so no pixel is resampled) */
    let suit = null, suitKey = '';
    function himSprite(k) {
      const key = V6.state.look + '|' + k;
      if (key === suitKey) return suit;
      suitKey = key;
      const s = suit = new V6.Surface(56, 56);
      const f = V6.leo.pose(s, 28, 47, { outfit: 'base', action: 'hop', frame: k, facing: 1 });
      const h = f && f.meta && f.meta.head ? f.meta.head : [0, -34];
      const cx = 28 + h[0] + 1, cy = 47 + h[1] + 7, r = 12, gl = ramp(SL[7], SL[9], TP.rink[2]);
      for (let a = 0; a < 360; a += 2) { const x = Math.round(cx + Math.cos(a * RAD) * r), y = Math.round(cy + Math.sin(a * RAD) * r); s.p(x, y, a > 190 && a < 280 ? gl[1] : a < 90 ? gl[2] : gl[0]); }
      for (const [x, y] of [[-7, -6], [-6, -7], [-8, -5], [-5, -8], [-8, -4]]) s.p(cx + x, cy + y, gl[1]);
      return s;
    }
    function drawHim(g, t) {
      const e = lo.earth.him, s = himSprite(4);
      let turn = 0;
      if (st.spinT >= 0 && st.spinT < 0.96) turn = Math.floor(st.spinT / 0.12) % 4;
      const x0 = e.x - 28 + Math.round(Math.sin(t * 0.33) * 5), y0 = e.y - 28 + Math.round(Math.sin(t * 0.52 + 1) * 4), n = 56, lit = st.hover === 'e:him';
      const at = (x, y) => (turn === 0 ? s.buf[y * n + x] : turn === 1 ? s.buf[(n - 1 - x) * n + y] : turn === 2 ? s.buf[(n - 1 - y) * n + n - 1 - x] : s.buf[x * n + n - 1 - y]);
      if (lit) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (at(x, y)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.p(x0 + x + a, y0 + y + b, P.cream);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = at(x, y); if (v) g.p(x0 + x, y0 + y, v); }
    }

    /* -------------------------------------------------------- solar system */
    const ROCK = (function () { const R = rng(77), a = []; for (let i = 0; i < 190; i++) a.push({ a: 0.465 + (R() + R() - 1) * 0.036, at: R() * TAU, s: R(), T: 44 + R() * 8 }); return a; })();
    const ORBIT = ramp(TP.rink[0], TP.rink[1]), ROCKS = ramp(PL[3], SL[5], PL[4], SL[6]), RING = ramp(PL[3], PL[5], PL[6]);
    function drawSolar(g, t) {
      const S = lo.solar, C = camera();
      const X = p => C.sx + (p.x - C.px) * C.k, Y = p => C.sy + (p.y - C.py) * C.k;
      const fade = 1 - clamp(C.f * 1.6, 0, 1);
      if (fade > 0) for (const b of BODIES) {
        const n = Math.max(60, Math.round(b.a * S.A * 7.4 * Math.min(C.k, 2.5))), lit = st.hover === 's:' + b.key;
        for (let i = 0; i < n; i++) {
          const p = orbit(b.a, i / n * TAU), x = Math.round(X(p)), y = Math.round(Y(p));
          if (x < 0 || y < 0 || x >= g.W || y >= g.H || fade <= bay(x, y)) continue;
          g.buf[y * g.W + x] = lit ? AIR[1] : ORBIT[p.z > -0.15 ? 1 : 0];
        }
      }
      const items = [];
      if (fade > 0) for (const q of ROCK) { const p = orbit(q.a, q.at + st.clock / q.T * TAU), x = Math.round(X(p)), y = Math.round(Y(p)); if (fade > bay(x, y)) items.push({ z: p.z, rock: q, x, y }); }
      const s0 = { x: 0, y: 0 };
      items.push({ z: 0, sun: true, x: X(s0), y: Y(s0) });
      for (const b of BODIES) { const p = orbit(b.a, angle(b)); items.push({ z: p.z, b, p, x: X(p), y: Y(p) }); }
      items.sort((a, b) => a.z - b.z);
      for (const it of items) {
        if (it.rock) { const c = ROCKS[Math.floor(it.rock.s * 4)]; g.p(it.x, it.y, c); if (it.rock.s > 0.72) { g.p(it.x + 1, it.y, c); g.p(it.x, it.y + 1, PL[2]); } continue; }
        if (it.sun) { const r = S.sun * C.k; if (st.pick && st.pick !== 'sun' && C.f > 0.2 && it.y - r * 2.1 < lo.top) continue;   // never behind his name
          if (r < 130) sun(g, it.x, it.y, r + (st.hover === 's:sun' ? 1 : 0), t); continue; }
        const b = it.b, r = bodyR(b, it.z) * C.k;
        if (st.pick && st.pick !== b.key && (r > 70 || C.f > 0.9)) continue;
        const d = Math.hypot(it.p.x, it.p.y) || 1, L = norm([-it.p.x / d * 0.8, it.p.y / d * 0.8, 0.62]);
        planet(g, b, it.x, it.y, r, t, L, st.hover === 's:' + b.key);
      }
    }
    function planet(g, b, x, y, r, t, L, lit) {
      if (lit) { g.ell(x, y, Math.round(r) + 2, Math.round(r) + 2, P.cream); g.ell(x, y, Math.round(r) + 1, Math.round(r) + 1, LN[0]); }
      if (b.key === 'saturn' && r >= 4) rings(g, x, y, r, false, RING);
      const o = { tilt: b.tilt || 0.12, roll: b.roll || -0.12, light: L };
      if (b.key === 'earth') { o.clouds = tex('clouds'); o.cloudLon = 20 - t / b.d * 360; o.air = r > 14; }
      ball(g, x, y, r, tex(b.key), -(st.clock / b.d * 360) % 360, o);
      if (b.key === 'saturn' && r >= 4) rings(g, x, y, r, true, RING);
    }

    /* -------------------------------------------------------------- galaxy */
    const RAMPS = [ramp(LD[1], LD[2], LD[3], LD[4], LD[5], LD[6], FL[5]), ramp(LD[0], LD[1], TP.music[0], TP.music[1], TP.music[2], TP.music[3], PL[7]), ramp(LN[2], LN[4], LN[6], LY[0], LY[1], LY[3], LY[5])];
    function buildGalaxy() {
      const G = lo.gal, a = G.a, cr = Math.cos(G.roll), sr = Math.sin(G.roll), px = [], q = [];
      for (let y = Math.max(0, G.y - a); y < Math.min(lo.H, G.y + a); y++) for (let x = Math.max(0, G.x - a); x < Math.min(lo.W, G.x + a); x++) {
        const dx = x - G.x, dy = y - G.y, u = (dx * cr + dy * sr) / a, v = (-dx * sr + dy * cr) / a / G.ratio, r = Math.sqrt(u * u + v * v);
        if (r > 1) continue;
        const th = Math.atan2(v, u), arm = (th * 2 - Math.log(r + 0.05) * 4.7) / TAU;
        const fall = Math.pow(1 - r, 0.55), core = Math.exp(-r * r * 60) * 6 + Math.exp(-r * 7) * 3.2;
        px.push(y * lo.W + x); q.push(((arm % 1) + 2) % 1, ((th / TAU) + 1) % 1, r, fall, core, r < 0.2 + bay(x, y) * 0.16 ? 0 : r < 0.5 + bay(x, y) * 0.3 ? 1 : 2, bay(x, y));
      }
      const R = rng(9), dots = [];
      for (let i = 0; i < 340; i++) {
        const r = 0.1 + Math.pow(R(), 0.8) * 0.85, arm = R() < 0.5 ? 0 : 1, th = (Math.log(r + 0.05) * 4.7 + (R() - 0.5) * 2.1) / 2 + arm * Math.PI;
        dots.push({ r, th, c: col(R() < 0.22 ? FL[3] : R() < 0.5 ? P.white : LY[3]) });
      }
      const cl = [], C = rng(31);
      for (let i = 0; i < 70; i++) { const r = Math.pow(C(), 1.6) * 11, a2 = C() * TAU; cl.push({ x: Math.round(Math.cos(a2) * r), y: Math.round(Math.sin(a2) * r * 0.9), c: col(r < 4 ? P.white : C() < 0.5 ? LY[3] : FL[4]), p: C() * 9 }); }
      gal = { px: Int32Array.from(px), q: Float32Array.from(q), dots, cl };
    }
    const ARM = (function () { const a = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = Math.cos(i / 256 * TAU); a[i] = Math.pow((x + 1) / 2, 1.25); } return a; })();
    const GN = (function () { const a = new Float32Array(128 * 48); for (let y = 0; y < 48; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = noise(x / 4, y / 3, 32, 14) * 0.6 + noise(x / 1.6, y / 1.4, 80, 15) * 0.4; return a; })();
    function drawGalaxy(g, t) {
      if (!gal) buildGalaxy();
      const G = lo.gal, turn = (t * K.galaxy / TAU) % 1, q = gal.q, n = gal.px.length, b = g.buf;
      for (let i = 0, j = 0; i < n; i++, j += 7) {
        const r = q[j + 2], arm = ARM[((q[j] - turn * 2 + 4) % 1 * 256) | 0], nz = GN[((r * 47) | 0) * 128 + (((q[j + 1] - turn + 1) % 1 * 128) | 0)];
        const v = q[j + 4] + q[j + 3] * (arm * 5.2 + 0.5) * (0.4 + nz * 1.15) - 0.6 + q[j + 6];
        if (v >= 1) b[gal.px[i]] = RAMPS[q[j + 5]][Math.min(6, (v | 0) - 1)];
      }
      const cr = Math.cos(G.roll), sr = Math.sin(G.roll), w = turn * TAU;
      for (const d of gal.dots) { const u = Math.cos(d.th + w) * d.r * G.a, v = Math.sin(d.th + w) * d.r * G.a * G.ratio; g.p(G.x + u * cr - v * sr, G.y + u * sr + v * cr, d.c); }
      /* the black hole, small: a dark disc in a bright ring */
      const lit = st.hover === 'g:hole', hx = G.x, hy = G.y;
      if (lit) g.ell(hx, hy, 9, 8, P.cream);
      g.ell(hx, hy, 8, 7, '#070712'); g.ell(hx, hy, 6, 6, FL[3]); g.ell(hx, hy, 5, 5, FL[5]); g.ell(hx, hy, 4, 4, '#070712');
      g.hl(hx - 11, hy + 1, 23, FL[5]); g.hl(hx - 9, hy + 2, 19, FL[3]);
      /* the cluster */
      const c = lo.clu;
      if (st.hover === 'g:cluster') for (let a = 0; a < 360; a += 5) g.p(Math.round(c.x + Math.cos(a * RAD) * 13), Math.round(c.y + Math.sin(a * RAD) * 13), P.cream);
      for (const d of gal.cl) g.p(c.x + d.x, c.y + d.y, V6.motion && Math.sin(t * 2 + d.p) > 0.93 ? P.cream : d.c);
      for (const [x, y] of [[0, 0], [-5, 3], [4, -4], [5, 5], [-3, -6]]) { g.p(c.x + x, c.y + y, P.white); g.p(c.x + x + 1, c.y + y, LY[3]); g.p(c.x + x - 1, c.y + y, LY[3]); g.p(c.x + x, c.y + y + 1, LY[3]); g.p(c.x + x, c.y + y - 1, LY[3]); }
    }

    /* ---------------------------------------------------------- black hole
       The look Kip Thorne's team worked out for Interstellar, by eye: the disc
       crosses in front of the shadow, its far side is bent up over the top and
       under the bottom, a thin bright ring hugs the shadow, and the side that
       turns toward us is the brighter one. */
    const HOT = ramp(P.flameDeep, FL[0], FL[1], FL[2], FL[3], FL[4], FL[5]);
    function buildHole() {
      const Q = lo.hole, R = Q.R, out = 3.5, cr = Math.cos(-0.16), sr = Math.sin(-0.16), px = [], q = [], A = Math.ceil(R * out);
      for (let y = Math.max(0, Q.y - Math.round(R * 2.1)); y < Math.min(lo.H, Q.y + Math.round(R * 2.1)); y++) for (let x = Math.max(0, Q.x - A); x < Math.min(lo.W, Q.x + A); x++) {
        const dx = x - Q.x, dy = y - Q.y, u = (dx * cr + dy * sr) / R, v = (-dx * sr + dy * cr) / R, d = Math.sqrt(u * u + v * v), e = Math.sqrt(u * u + (v / 0.19) * (v / 0.19));
        let I = 0, rad = 0, an = 0, dark = d < 0.985;
        if (e > 1.4 && e < out && (v > 0 || d > 1.05)) { const k = (e - 1.4) / (out - 1.4); I = Math.min(1, k * 9) * Math.pow(1 - k, 1.25) * 6.6; rad = e; an = Math.atan2(v / 0.19, u); dark = false; }
        const top = v < 0 ? 1.82 : 1.36;
        if (d >= 1 && d < top) { const k = (d - 1) / (top - 1), J = Math.pow(1 - k, 0.9) * (v < 0 ? 6 : 4.4); if (J > I) { I = J; rad = 1.4 + k * 1.4; an = -Math.atan2(v, u); } }
        if (d >= 0.985 && d < 1.045 && !(v > 0 && rad > 1.4 && e > 1.4 && I > 3)) { I = 7.5; rad = 0; }
        if (!I && !dark) continue;
        px.push(y * lo.W + x); q.push(dark ? -1 : I * (1 - 0.34 * u / Math.max(1, Math.abs(u) + 0.5)), clamp(Math.floor((rad - 1.4) / (out - 1.4) * 24), 0, 47), (an / TAU + 1) % 1, rad ? 1 : 0, bay(x, y));
      }
      hol = { px: Int32Array.from(px), q: Float32Array.from(q), bits: Array.from({ length: 26 }, (_, i) => ({ a: hash(i, 1, 6) * TAU, r: 1.5 + hash(i, 2, 6) * 2, s: hash(i, 3, 6) })) };
    }
    function drawHole(g, t) {
      if (!hol) buildHole();
      const Q = lo.hole, q = hol.q, b = g.buf, pull = st.fallT > 0 ? st.fallT * 3 : 0;
      const shift = new Float32Array(48);
      for (let i = 0; i < 48; i++) shift[i] = (t + pull) * (0.2 / Math.pow(1 + i * 0.09, 1.5));
      for (let i = 0, j = 0; i < hol.px.length; i++, j += 5) {
        if (q[j] < 0) { b[hol.px[i]] = BLACK; continue; }
        const k = q[j + 1] | 0, nz = q[j + 3] ? 0.5 + GN[k * 128 + (((q[j + 2] - shift[k] + 9) % 1 * 128) | 0)] : 1;
        const v = q[j] * nz + q[j + 4] - 0.4;
        if (v >= 1) b[hol.px[i]] = HOT[Math.min(6, (v | 0) - 1)];
      }
      const cr = Math.cos(-0.16), sr = Math.sin(-0.16);
      for (const m of hol.bits) {                                       // what is on its way in
        const life = ((t * 0.05 * (1 + m.s) + m.s * 7) % 1), r = lerp(m.r + 1.4, 1.35, life * life), a = m.a + life * 9 / r;
        const u = Math.cos(a) * r, v = Math.sin(a) * r * 0.19;
        if (v < 0 && Math.hypot(u, v) < 1.1) continue;
        g.p(Q.x + (u * cr - v * sr) * Q.R, Q.y + (u * sr + v * cr) * Q.R, m.s > 0.5 ? FL[5] : LY[3]);
      }
      if (st.hover === 'h:hole') for (let a = 0; a < 360; a += 3) g.p(Math.round(Q.x + Math.cos(a * RAD) * (Q.R - 2)), Math.round(Q.y + Math.sin(a * RAD) * (Q.R - 2)), P.cream);
    }
    const BLACK = col('#070712');

    /* ------------------------------------------------------------- cluster */
    const DUST = (function () { const R = rng(55), a = []; for (let i = 0; i < 230; i++) { const r = Math.pow(R(), 0.7), th = R() * TAU; a.push([Math.cos(th) * r, Math.sin(th) * r, R()]); } return a; })();
    function drawCluster(g, t) {
      for (const d of DUST) g.p(lo.mx + d[0] * lo.W * 0.52, lo.my + d[1] * lo.fh * 0.52, d[2] < 0.6 ? SL[3] : d[2] < 0.9 ? SL[5] : PL[5]);
      const h = st.hover && st.hover.slice(0, 2) === 'c:' ? stars.find(s => 'c:' + s.i === st.hover) : null;
      for (const key in lo.fig) {
        const pts = lo.fig[key], l = FIGURES[key].l, C = TP[key], lit = h && h.key === key;
        for (let i = 0; i < l.length; i += 2) { const a = pts[l[i]], b = pts[l[i + 1]]; if (a && b) dashes(g, a, b, col(lit ? C[2] : C[1]), lit); }
      }
      for (const s of stars) star(g, s.x, s.y, TP[s.key], s === h, !!V6.motion && Math.sin(t * 1.4 + s.p) > 0.8);
    }
    function dashes(g, a, b, c, solid) {
      const n = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
      for (let i = 5; i < n - 4; i++) if (solid || i % 3) g.p(Math.round(lerp(a.x, b.x, i / n)), Math.round(lerp(a.y, b.y, i / n)), c);
    }
    function star(g, x, y, C, lit, tw) {
      const n = lit ? 4 : tw ? 3 : 2, c = lit ? P.cream : C[2];
      g.hl(x - n, y, n * 2 + 1, c); g.vl(x, y - n, n * 2 + 1, c);
      g.r(x - 1, y - 1, 3, 3, C[3]); g.p(x, y, P.white);
      if (lit) for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) g.p(x + a, y + b, P.cream);
    }

    /* --------------------------------------------------------------- frame */
    function step(dt) {
      const mv = V6.motion;
      if (st.hover && st.place === 'solar') st.slow = V6.approach(st.slow, 0.12, 9, dt);      // it waits for the pointer
      else st.slow = V6.approach(st.slow, st.pick ? 0.35 : 1, 5, dt);
      if (mv) st.clock += dt * (st.place === 'solar' ? st.slow : st.hover === 'e:moon' ? 0.15 : 1);
      if (st.pick) {
        st.f = mv ? clamp(st.f + (st.ft ? dt : -dt) / K.zoom, 0, 1) : st.ft;
        if (!st.ft && st.f <= 0) { const k = st.refocus; st.pick = null; st.closing = false; st.refocus = null; placeHot(); if (k && hot['s:' + k] && (doc.activeElement === doc.body || !doc.activeElement)) hot['s:' + k].focus({ preventScroll: true }); }
      }
      if (st.place === 'earth') {
        if (st.to !== null) {
          const d = ((st.to - st.lon + 540) % 360) - 180;
          st.lon += d * (1 - Math.exp(-5 * dt));
          if (Math.abs(d) < 0.3) { st.lon = st.to; st.to = null; }
        } else if (!st.drag) {
          st.lon += st.vel * dt; st.vel *= Math.exp(-2.2 * dt);
          if (st.pin) st.holdT = K.hold; else if (st.holdT > 0) st.holdT -= dt;
          const over = st.hover && st.hover.indexOf('e:') === 0 && AT[st.hover.slice(2)];
          if (mv && st.holdT <= 0 && !over && Math.abs(st.vel) < 4) st.lon -= K.spin * dt;
        }
        st.lon = ((st.lon + 540) % 360) - 180;
        if (st.spinT >= 0) { st.spinT += dt; if (st.spinT > 1) st.spinT = -1; }
      }
      if (st.fallT >= 0) { st.fallT += dt; if (st.fallT > 0.9) { st.fallT = -1; home(); return false; } }
      return true;
    }
    const ease = f => f * f * (3 - 2 * f);
    function frame(g, t, dt) {
      if (!lo) layout();
      if (!step(dt || 0)) return;
      g.buf.set(sky.buf);
      for (const s of sky.tw) if (Math.sin(t * 1.6 + s.p) > 0.5) { g.p(s.x - 1, s.y, PL[4]); g.p(s.x + 1, s.y, PL[4]); g.p(s.x, s.y - 1, PL[4]); g.p(s.x, s.y + 1, PL[4]); }
      const f = st.f; st.f = ease(f);
      if (st.place === 'earth') drawEarth(g, t);
      else if (st.place === 'solar') drawSolar(g, t);
      else if (st.place === 'galaxy') drawGalaxy(g, t);
      else if (st.place === 'hole') drawHole(g, t);
      else drawCluster(g, t);
      st.f = f;
      placeHot();
    }

    /* --------------------------------------------------------------- input */
    const stage = () => doc.getElementById('stage');
    const overGlobe = e => st.place === 'earth' && lo && Math.hypot(e.x - lo.earth.x, e.y - lo.earth.y) <= lo.earth.R + 1;
    function pointer(e) {
      if (st.place !== 'earth' || !lo) return;
      if (e.type === 'down' && !e.ui && overGlobe(e)) { st.drag = { x: e.x, t: performance.now() }; st.to = null; st.vel = 0; st.holdT = 2.5; if (e.ev && e.ev.pointerId !== undefined) try { stage().setPointerCapture(e.ev.pointerId); } catch (x) { /* fine */ } }
      else if (e.type === 'move' && st.drag) {
        const dx = e.x - st.drag.x, now = performance.now(), dl = -dx / lo.earth.R / RAD;
        st.lon += dl; st.vel = lerp(st.vel, dl / Math.max(0.008, (now - st.drag.t) / 1000), 0.4);
        st.drag.x = e.x; st.drag.t = now; if (st.pin) { st.pin = null; syncBar(false); }
      } else if ((e.type === 'up' || e.type === 'leave') && st.drag) { if (performance.now() - st.drag.t > 90 || !V6.motion) st.vel = 0; st.vel = clamp(st.vel, -260, 260); st.drag = null; }
      const s = stage();
      if (s) s.style.cursor = st.drag ? 'grabbing' : !e.ui && e.type !== 'leave' && overGlobe(e) ? 'grab' : '';
    }
    /** the targets of this place, left to right, for the arrow keys */
    function row() { return Object.keys(hot).filter(k => !hot[k].hidden && hot[k].tabIndex >= 0).map(k => hot[k]); }
    function key(ev) {
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return false;
      if (ev.key === 'Escape') {
        if (st.place === 'solar' && st.pick) unpick();
        else if (st.place === 'earth' && (st.pin || st.moonPick)) { st.pin = null; st.moonPick = false; syncBar(true); }
        else if (st.place === 'earth') V6.leave({ view: 'home', place: null });
        else V6.leave({ view: 'space', place: st.place === 'solar' ? 'earth' : st.place === 'galaxy' ? 'solar' : 'galaxy', entry: null });
        return true;
      }
      const d = ev.key === 'ArrowRight' || ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' ? -1 : 0;
      if (!d) return false;
      if (st.place === 'earth') { if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return false; st.to = null; st.pin = null; st.holdT = 3; if (V6.motion) st.vel = clamp(st.vel + d * 60, -200, 200); else st.lon += d * 15; syncBar(false); return true; }
      const r = row(), i = r.indexOf(doc.activeElement);
      if (!r.length) return false;
      r[i < 0 ? 0 : (i + d + r.length) % r.length].focus();
      return true;
    }

    /* ---------------------------------------------------------------- show */
    function show(view, params, info) {
      const place = PLACES.indexOf(params.place) >= 0 ? params.place : 'earth', moved = place !== st.place || (info && info.enter);
      on = true;
      st.place = place;
      if (!moved) return;
      const back = doc.activeElement && layer.contains(doc.activeElement);
      for (const k in hot) if (!hot[k].hidden && V6.ui.release) V6.ui.release(hot[k]);
      Object.assign(st, { pick: null, f: 0, ft: 0, closing: false, refocus: null, hover: null, pin: null, moonPick: false, drag: null, to: null, vel: 0, spinT: -1, fallT: -1, holdT: 0 });
      if (place === 'earth') st.lon = -62;
      const s = stage(); if (s) s.style.cursor = '';
      if (!beds && V6.sound && V6.sound.loop) beds = V6.sound.loop('amb.space', { gain: 1 });
      if (beds && beds.set) beds.set({ gain: place === 'hole' ? 1.5 : 1 });
      syncBar(!(info && info.enter) || !!(info && info.from));
      layout();
      if ((back || (V6.ui.recentInput && V6.ui.recentInput())) && !V6.ui.card.isOpen()) h2.focus({ preventScroll: true });
    }
    function hide() {
      on = false;
      if (beds) { beds.stop(); beds = null; }
      st.hover = null; st.drag = null; st.place = '';
      const s = stage(); if (s) s.style.cursor = '';
    }
    V6.on('safe', () => { if (on) layout(); });
    V6.on('look', () => { suitKey = ''; });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(() => { if (on) layout(); });

    /** what the zoom goes into or comes out of, in the frame's px (main.js) */
    function zoomRect(to) {
      if (!lo) return null;
      const R = (x, y, w, h) => ({ x: Math.round(x - w / 2), y: Math.round(y - (h || w) / 2), w, h: h || w });
      if (to === 'pond') { if (st.place === 'hole') return R(lo.hole.x, lo.hole.y, 8); const q = onGlobe(AT.groton); return q.z > 0.1 ? R(q.x, q.y, 4) : R(lo.earth.x, lo.earth.y, 12); }
      if (to === 'earth') { const b = body('earth'), q = orbit(b.a, angle(b)); return R(lo.solar.x + q.x, lo.solar.y + q.y, 6); }
      if (to === 'solar') return R(lo.gal.x + lo.gal.a * 0.45, lo.gal.y + lo.gal.a * 0.12, 4);
      if (to === 'hole') return R(lo.gal.x, lo.gal.y, 8, 6);
      if (to === 'cluster') return R(lo.clu.x, lo.clu.y, 16);
      return null;
    }
    return { seamlessViews: true, show, hide, frame, pointer, key, resize: () => { if (on) layout(); }, zoomRect, _st: st, _lo: () => lo, _stars: () => stars, _hot: hot };
  }
})();
