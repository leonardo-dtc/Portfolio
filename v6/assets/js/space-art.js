'use strict';
/* v6 · space-art.js: what every place in space is drawn with (round seven;
   the drawing itself is round six's). V6.space.art:

     ball(g, cx, cy, r, tex, lon, { tilt, roll, light: [x, y, z], clouds, cloudLon, air })
              a lit sphere: per radius a table of latitude, longitude and normal
              for each pixel (cached), then a lookup in the body's own map, lit in
              four steps through the Bayer matrix. lon: degrees in the middle.
     tex(name)   the maps: earth, clouds, moon, mercury, venus, mars, jupiter,
              saturn, uranus, neptune: { w, h, d: class per texel, ramps: class
              -> [night, dusk, day, noon] }. The Earth's map is rasterized once
              from the coastlines in LAND, written by hand in degrees.
     sun(g, cx, cy, r, t)            a pale core, warmer rims, rays that breathe
     rings(g, cx, cy, r, front, col) Saturn's, the half behind it or in front
     noise(x, y, period, seed)       smooth value noise, 0..1, wraps in x
     ramp(...hex) -> packed colours  norm([x, y, z])
     sky(W, H, { seed, haze, stars, cols }) -> a Surface with .draw(g, t): the
              dithered nebula and stars every view of space sits on
     BODIES, body(key)   the planets: a orbit, r size, T year, d day, tilt, roll
     AT       the stars, [longitude, latitude]
   Colours: palette.js only. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.Surface) return;
  const { col, clamp, lerp, hash, rng, bay } = V6;
  const P = V6.PAL, TAU = Math.PI * 2, RAD = Math.PI / 180;
  const SL = P.slate, PL = P.plum, FL = P.flame, SK = P.skin, TP = P.topic, LN = P.ladder.night, LD = P.ladder.dusk, LY = P.ladder.day;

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
  /* where the stars stand */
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
    { key: 'jupiter', a: 0.6, r: 8, T: 62, d: 5, at: 1.15 }, { key: 'saturn', a: 0.75, r: 7.4, T: 88, d: 6, at: 3.35, tilt: 0.3 },
    { key: 'uranus', a: 0.88, r: 5.6, T: 120, d: 9, at: 5.5, roll: 1.45 }, { key: 'neptune', a: 1, r: 5.4, T: 150, d: 9, at: 2.45, tilt: 0.3 }
  ];
  const body = k => BODIES.find(b => b.key === k);

  function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

  /* ------------------------------------------------------------------ the sky */
  const SKIES = new Map();
  function sky(W, H, o) {
    o = o || {};
    const seed = o.seed || 12, haze = o.haze === undefined ? 0.56 : o.haze, dens = o.stars || 260, key = [W, H, seed, haze, dens, o.key || ''].join();
    if (SKIES.has(key)) return SKIES.get(key);
    const s = new V6.Surface(W, H), N = o.cols ? ramp(...o.cols) : ramp(LN[0], LN[1], LD[0], TP.music[0]), R = rng(seed);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const wx = x + noise(x / 26, y / 26, 999, 6) * 34, wy = y + noise(x / 26, y / 26, 999, 7) * 34;      // warped, so no grid shows
      const n = noise(wx / 52, wy / 38, 999, 3) * 0.56 + noise(wx / 21, wy / 17, 999, 4) * 0.28 + noise(x / 8, y / 7, 999, 5) * 0.16;
      s.buf[y * W + x] = N[clamp(Math.floor((n - 1 + haze) * 7 + bay(x, y)), 0, N.length - 1)];
    }
    const tw = [];
    for (let i = 0, count = Math.round(W * H / dens); i < count; i++) {
      const x = Math.floor(R() * W), y = Math.floor(R() * H), k = R();
      s.buf[y * W + x] = col(k < 0.5 ? PL[3] : k < 0.78 ? SL[5] : k < 0.93 ? PL[5] : PL[7]);
      if (k > 0.965) tw.push({ x, y, p: R() * 9 });
    }
    /** the whole sky, its brightest stars twinkling (t frozen: still) */
    s.draw = (g, t) => {
      if (g.W === W && g.H === H) g.buf.set(s.buf); else g.blit(s, 0, 0);
      for (const q of tw) if (Math.sin(t * 1.6 + q.p) > 0.5) { g.p(q.x - 1, q.y, PL[4]); g.p(q.x + 1, q.y, PL[4]); g.p(q.x, q.y - 1, PL[4]); g.p(q.x, q.y + 1, PL[4]); }
    };
    s.tw = tw;
    if (SKIES.size > 14) SKIES.clear();
    SKIES.set(key, s);
    return s;
  }

  V6.space = V6.space || {};
  V6.space.art = { ball, tex, sun, rings, noise, ramp, norm, sky, paint, inPoly, BODIES, body, AT, TAU, RAD, AIR };
})();
