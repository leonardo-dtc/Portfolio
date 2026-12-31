'use strict';
/* v6 · night-px.js: the pixel picture of Night Shift, its core (round eleven). V6.night.px
   The same night as night-set.js, drawn by hand like the rest of the site. It answers to the same calls (night-set.js's header is the long
   description). It keeps no time and knows no rules: tell it what the night looks like, step it, draw it.

   ==== 1. THE FILES THAT DRAW FOR IT      each one registers itself on V6.night.px:  const px = (V6.night.px = V6.night.px || {});
     px.room = { build(W, H), middle(g, v), door(g, v), window(g, v), fire(g, v) }       night-px-room.js: the four paintings, each fills W x H
     px.cams = { names, draw(id, g, x, y, w, h, v) }                                     night-px-cams.js: the five cameras, in full color
     px.figure(id, def)                                                                  night-px-a.js and -b.js (or V6.night.px.defs[id] = def)
     Until one of them is there, a plain stand-in is drawn. The files may load in any order: this one keeps whatever it finds on px.

   ==== 2. v, WHAT EVERY PAINTING IS GIVEN    (one object, the same one every frame: read it, never keep or change it)
     t       seconds, always running; frozen with motion off          W, H    the picture's size in art px (the room: the stage; a camera: its own w, h)
     head    [x, y] -1 .. 1 where he looks in the middle (x -1: the door comes into the picture, x 1: the window). Smoothed
     fire    0 .. 1 how high the flames are         stone   0 .. 1 the height of the pale stone on the same scale (0.45)
     storm   0 .. 1      dawn 0 .. 1 (it gets light outside)      dark 0 .. 1 (the core darkens the picture itself; a painting may ignore it)
     lamp    0 .. 1 the red bulbs on the string     stars 0 .. 5 how many hang from the beam over the fire       hour -1 .. 6
     clock   'h:mm' for the alarm clock             ring  true while it rings at 6
     crack   0 .. 1 the door, open a crack          door 0 .. 1 open all the way           beam 0 .. 1 the lantern's light is on
     lit     true: the beam really shines out of the door's crack, or onto the window (beam at that place and nothing in the way)
     shutters 0 .. 1 closed       feet 0 .. 1 two feet stand in the light under the door        push 0 .. 1 the door is pushed right now
     knock   0 .. 1 a blow on the shutters, the glass, or the chimney right now                 kick 0 .. 1 the case jumps right now
     soot    0 .. 1 it falls from the chimney       mask  true: the mask over the fire has turned           breath 0 .. 1 one in the cold that is not his (the core draws it)
     use, u  what his hands do ('door' 'shutters' 'log' 'bellows' 'wind' or null) and how far 0 .. 1. use 'log': u is the log's way into the fire
     lantern true: it is in his hand      charge 0 .. 1 the tablet's      cam  the camera that is on       wind 0 | 1 the winding motor's key turns
     wound   0 .. 1 the metronome's spring      swing -1 .. 1 its rod, or null when it has stopped          bpm
     loose   true: the Case is out: an empty place on the table, the lid's red plush on the floor          couch, extra   true: the two small scares on the cabin's camera
     place   'middle' 'door' 'window' 'fire'    p   0 .. 1 how far out there he is        lean 0 .. 1 he leans in to look
     figs    [{ id, place, u, light, k, face, t }] who is there now, everybody whom this picture can show, far ones first. Filled per picture:
             middle: 'after' ones, the backup 'asleep' (in the morning, by the fire) or 'ice' 'snow' 'glass' 'edge', the resurfacer 'chimney' (small, in the hearth)
             door: the brace on the 'path' or its 'face'          window: the backup 'ice' 'snow' 'glass' 'edge'          fire: the resurfacer 'chimney'
             pond: backup 'net' 'ice' 'snow', resurfacer 'rink', case 'net'       path: brace 'path' 'door', case 'tree'       lab: brace 'stand' 'floor', case 'lab'
             roof: resurfacer 'roof', case 'chimney'                              cabin: case 'shut' 'out' 'beam', backup 'couch'
             A painting loops over it and calls  px.draw(f.id, g, { place, x, y, h, t, u, light, face, k })  where it belongs in the order of things.
     WHO DRAWS WHAT IN THE ROOM (as px-room wrote it down, and so it is): the paintings draw everything that belongs to the room, also the log on its way into the
     fire and the bellows at work. The core draws over them his two hands and arms, the lantern in his hand, its cone of light, his breath (and the one that isn't his), and the tablet.
     The first time a painting is made it takes 30 to 50 ms: ahead() has them all made in the dark before midnight, one with each frame. For that px.room has
       boxes(place, v) -> { name: { x, y, w, h } }     where things are in the picture as it is now.  middle: door, window, fire, clock, only what is in the picture
             door: door, handle, crack (the opening, as wide as it is now)       window: window       fire: fire, basket, bellows
       marks(place, v) -> { hands: [[x, y], [x, y]] }  where his hands go for v.use        toward(place) -> [x, y]  what the walk pushes toward, in the middle
     In the middle, figs also has the Backup out there ('ice' 'snow' 'glass' 'edge'), small in the window.

   ==== 3. SHARED HELPERS     whole pixels, V6.PAL's colors (packed or '#hex'), g's clip and offset kept
     px.poly(g, pts, c, o)          a filled polygon. pts: [x0, y0, x1, y1, ...]. o.lvl 0 .. 1 fills only that share (ordered dither), o.c2: the rest gets this color
     px.stroke(g, pts, w, c, o)     a thick line through the points, round at its ends and corners. w: a number, or [w0, w1] from start to end. o.close, o.flat (no round ends)
     px.curve(pts, o)               the same points as a smooth curve, a new list: use it when a sprite is made, not every frame. o.close, o.n steps between two points (6)
     px.outline(g, c, draw, o)      draw(layer) draws something with the same coordinates as on g; it is put on g with a line one pixel wide round all of it.
                                    o.box [x, y, w, h]: where it can be (much faster than the whole picture). o.corners: the line is closed at the corners, too. o.col: all in one color
     px.light(ramp, light)          five packed colors, dark to light: [0] creases, [1] the side away, [2] the body, [3] the lit side, [4] the rim or a glint. Always the same list: don't change it
                                    ramp: 'steel' 'white' 'red' 'flame' 'plum' 'cloth' 'wood' 'skin' 'hair' 'plush' 'ice' 'violet' 'teal' 'green' 'rose' 'ink'
                                    light: 'dark' 'moon' 'beam' 'fire' 'cam' 'black'
     px.draw(id, g, o)              one figure, with what is missing filled in ({ t, u: 0, k: 0, face: 1, light: 'dark' }). A stand-in while its file is not there
     px.at(t, fps)                  t in steps: the time of the picture that is on now, for movement drawn 8 to 12 times a second
     px.scratch(w, h) / px.free(s)  a clean Surface to paint on for a moment, and its way back

   ==== 4. FOR THE GAME      the calls of night-set.js: ok, isBuilt, build, reset, snap, area, state, follow, event, step, draw, put, figs, boxes, camNames, jolt, glitch, onstep,
     onlog, scare, cam, portrait, rest. Section 3 of the design says what each one is. */
(function () {
  const V6 = window.V6 = window.V6 || {}, N = V6.night = V6.night || {};
  const px = N.px = N.px || {};
  const col = V6.col, PAL = V6.PAL, bay = V6.bay;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;

  /* ==================================================================== 1. SHARED HELPERS */

  /* ---- a filled polygon: the pixels whose middle lies inside it (even-odd) */
  const XS = new Float64Array(256);
  px.poly = function (g, pts, c, o) {
    const n = pts.length; if (n < 6) return;
    c = col(c); const lvl = o && o.lvl !== undefined ? o.lvl : 1, c2 = o && o.c2 !== undefined ? col(o.c2) : 0;
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 1; i < n; i += 2) { const y = pts[i]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const oy = g.oy, ox = g.ox, W = g.W, b = g.buf;
    let Y0 = Math.ceil(y0 - 0.5), Y1 = Math.ceil(y1 - 0.5); // rows Y0 .. Y1 - 1
    if (Y0 + oy < g.cy0) Y0 = g.cy0 - oy; if (Y1 + oy > g.cy1) Y1 = g.cy1 - oy;
    for (let y = Y0; y < Y1; y++) {
      const m = y + 0.5; let k = 0, px0 = pts[n - 2], py0 = pts[n - 1];
      for (let i = 0; i < n; i += 2) {
        const qx = pts[i], qy = pts[i + 1];
        if ((py0 <= m) !== (qy <= m) && k < 256) XS[k++] = px0 + (m - py0) * (qx - px0) / (qy - py0);
        px0 = qx; py0 = qy;
      }
      for (let i = 1; i < k; i++) { const v = XS[i]; let j = i - 1; while (j >= 0 && XS[j] > v) { XS[j + 1] = XS[j]; j--; } XS[j + 1] = v; }
      for (let i = 0; i + 1 < k; i += 2) {
        let a = Math.ceil(XS[i] - 0.5) + ox, e = Math.ceil(XS[i + 1] - 0.5) + ox;
        if (a < g.cx0) a = g.cx0; if (e > g.cx1) e = g.cx1;
        if (e <= a) continue;
        const row = (y + oy) * W;
        if (lvl >= 1) b.fill(c, row + a, row + e);
        else for (let x = a; x < e; x++) { if (bay(x, y + oy) < lvl) b[row + x] = c; else if (c2) b[row + x] = c2; }
      }
    }
  };

  /* ---- a disc with its middle anywhere, for the ends of thick lines */
  function disc(g, cx, cy, r, c) {
    const y0 = Math.ceil(cy - r - 0.5), y1 = Math.floor(cy + r - 0.5);
    for (let y = y0; y <= y1; y++) {
      const d = y + 0.5 - cy, h = Math.sqrt(Math.max(0, r * r - d * d)), a = Math.ceil(cx - h - 0.5), e = Math.ceil(cx + h - 0.5);
      if (e > a) g.r(a, y, e - a, 1, c);
    }
  }
  const QUAD = [0, 0, 0, 0, 0, 0, 0, 0];
  /* ---- a thick line */
  px.stroke = function (g, pts, w, c, o) {
    c = col(c);
    const n = pts.length >> 1, w0 = typeof w === 'number' ? w : w[0], w1 = typeof w === 'number' ? w : w[1], close = !!(o && o.close), flat = !!(o && o.flat), m = close ? n : n - 1;
    if (n === 1) { disc(g, pts[0], pts[1], w0 / 2, c); return; }
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % n, ax = pts[i * 2], ay = pts[i * 2 + 1], bx = pts[j * 2], by = pts[j * 2 + 1];
      const wa = lerp(w0, w1, i / m), wb = lerp(w0, w1, (i + 1) / m);
      if (Math.max(wa, wb) < 1.6) { g.line(ax, ay, bx, by, c); continue; }
      const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, nx = -dy / l / 2, ny = dx / l / 2;
      QUAD[0] = ax + nx * wa; QUAD[1] = ay + ny * wa; QUAD[2] = bx + nx * wb; QUAD[3] = by + ny * wb;
      QUAD[4] = bx - nx * wb; QUAD[5] = by - ny * wb; QUAD[6] = ax - nx * wa; QUAD[7] = ay - ny * wa;
      px.poly(g, QUAD, c);
      if (!flat || i > 0 || close) disc(g, ax, ay, wa / 2, c);
      if (!flat || i < m - 1) disc(g, bx, by, wb / 2, c);
    }
  };
  /* ---- a smooth curve through the points (Catmull-Rom) */
  px.curve = function (pts, o) {
    const n = pts.length >> 1, close = !!(o && o.close), s = (o && o.n) || 6, out = [], q = (i, k) => pts[(close ? (i + n) % n : clamp(i, 0, n - 1)) * 2 + k];
    for (let i = 0; i < (close ? n : n - 1); i++) for (let j = 0; j < s; j++) {
      const t = j / s, t2 = t * t, t3 = t2 * t;
      for (let k = 0; k < 2; k++) out.push(0.5 * (2 * q(i, k) + (q(i + 1, k) - q(i - 1, k)) * t + (2 * q(i - 1, k) - 5 * q(i, k) + 4 * q(i + 1, k) - q(i + 2, k)) * t2 + (3 * q(i, k) - q(i - 1, k) - 3 * q(i + 1, k) + q(i + 2, k)) * t3));
    }
    if (!close) out.push(pts[n * 2 - 2], pts[n * 2 - 1]);
    return out;
  };

  /* ---- surfaces to paint on for a moment */
  const POOL = [];
  px.scratch = function (w, h) {
    w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h));
    let s = POOL.pop();
    if (!s || s.room.length < w * h) { const room = new Uint32Array(Math.max(w * h, s ? s.room.length : 0)); s = V6.make(1, 1, () => {}); s.room = room; }
    s.W = w; s.H = h; s.buf = s.room.subarray(0, w * h); s.buf.fill(0);
    s.ox = s.oy = s.cx0 = s.cy0 = 0; s.cx1 = w; s.cy1 = h; s._stack.length = 0; s.ax = s.ay = 0;
    return s;
  };
  px.free = function (s) { if (s && s.room && POOL.length < 8 && POOL.indexOf(s) < 0) POOL.push(s); };

  /* ---- an outline round whatever draw() leaves on the layer */
  px.outline = function (g, c, draw, o) {
    o = o || {}; c = col(c);
    let x0 = g.cx0, y0 = g.cy0, x1 = g.cx1, y1 = g.cy1; const B = o.box;
    if (B) { x0 = Math.max(x0, Math.floor(B[0]) + g.ox - 1); y0 = Math.max(y0, Math.floor(B[1]) + g.oy - 1); x1 = Math.min(x1, Math.ceil(B[0] + B[2]) + g.ox + 1); y1 = Math.min(y1, Math.ceil(B[1] + B[3]) + g.oy + 1); }
    if (x1 <= x0 || y1 <= y0) return;
    const w = x1 - x0 + 2, h = y1 - y0 + 2, s = px.scratch(w, h);        // one more pixel all round, so that the line is right at the edge of the clip
    s.push(g.ox - x0 + 1, g.oy - y0 + 1); draw(s); s.pop();
    const a = s.buf, b = g.buf, solid = o.col !== undefined ? col(o.col) : 0, cn = !!o.corners;
    for (let y = 1; y < h - 1; y++) {
      let i = y * w + 1, d = (y0 + y - 1) * g.W + x0;
      for (let x = 1; x < w - 1; x++, i++, d++) {
        const v = a[i];
        if (v) b[d] = solid || v;
        else if (a[i - 1] || a[i + 1] || a[i - w] || a[i + w] || (cn && (a[i - w - 1] || a[i - w + 1] || a[i + w - 1] || a[i + w + 1]))) b[d] = c;
      }
    }
    px.free(s);
  };

  px.at = (t, fps) => Math.floor(t * (fps || 8) + 1e-6) / (fps || 8);

  /* ---- light: five colors for every stuff in every light */
  const pl = PAL.plum, sl = PAL.slate, fl = PAL.flame, gr = PAL.groton, wd = PAL.wood, sk = PAL.skin, hr = PAL.hair, tp = PAL.topic, ld = PAL.ladder.night;
  const DARK = [ld[0], ld[0], sl[0], sl[1], sl[5]], DARKW = [ld[0], sl[0], sl[1], sl[2], sl[6]], ALL = [ld[0], ld[0], ld[0], ld[0], ld[0]];
  const RAMP = {
    //         dark        moon                                beam                                fire                                   cam
    steel:  [DARK,  [sl[0], sl[1], sl[2], sl[4], sl[6]], [sl[1], sl[3], sl[5], sl[7], sl[9]], [pl[0], pl[1], pl[2], pl[4], fl[4]], [sl[1], sl[2], sl[4], sl[6], sl[8]]],
    white:  [DARKW, [sl[1], sl[2], sl[4], sl[6], sl[8]], [pl[2], pl[4], pl[6], pl[7], '#fee4e4'], [pl[1], pl[2], pl[4], fl[3], fl[5]], [pl[2], pl[4], pl[5], pl[6], pl[7]]],
    red:    [DARK,  [pl[0], PAL.flameDeep, gr[0], gr[1], gr[3]], [gr[0], gr[1], gr[2], gr[3], gr[4]], [pl[0], gr[0], gr[1], gr[3], fl[3]], [gr[0], gr[1], gr[2], gr[3], gr[4]]],
    flame:  [DARK,  [PAL.flameDeep, fl[0], fl[0], fl[1], fl[2]], [fl[0], fl[1], fl[2], fl[3], fl[4]], [fl[0], fl[1], fl[2], fl[3], fl[5]], [fl[0], fl[1], fl[2], fl[3], fl[4]]],
    plum:   [DARK,  [sl[0], pl[0], pl[1], pl[2], sl[5]], [pl[1], pl[2], pl[3], pl[4], pl[6]], [pl[0], pl[1], pl[2], pl[3], fl[3]], [pl[1], pl[2], pl[3], pl[4], pl[5]]],
    cloth:  [DARK,  [ld[1], sl[0], sl[1], sl[2], sl[4]], [pl[0], pl[1], pl[2], pl[3], pl[5]], [pl[0], pl[1], pl[2], wd[2], fl[2]], [pl[0], pl[1], pl[2], pl[3], pl[4]]],
    wood:   [DARK,  [pl[0], wd[0], wd[0], wd[1], pl[4]], [wd[0], wd[1], wd[2], wd[3], wd[4]], [pl[0], wd[0], wd[1], wd[3], fl[3]], [wd[0], wd[1], wd[2], wd[3], wd[4]]],
    skin:   [DARK,  [pl[1], pl[2], pl[3], pl[4], pl[6]], [pl[2], sk[0], sk[1], sk[2], sk[3]], [pl[1], pl[2], sk[0], sk[1], sk[2]], [pl[2], sk[0], sk[1], sk[2], sk[3]]],
    hair:   [DARK,  [sl[0], pl[0], hr[0], hr[1], hr[3]], [pl[0], hr[0], hr[1], hr[2], hr[3]], [pl[0], hr[0], hr[1], wd[2], fl[2]], [pl[0], hr[0], hr[1], hr[2], hr[3]]],
    plush:  [DARK,  [pl[0], PAL.flameDeep, gr[0], gr[1], gr[2]], [PAL.flameDeep, gr[0], fl[0], fl[1], fl[2]], [pl[0], PAL.flameDeep, gr[0], fl[1], fl[2]], [PAL.flameDeep, gr[0], gr[1], fl[1], fl[2]]],
    ice:    [DARK,  [sl[0], sl[1], tp.rink[0], tp.rink[1], tp.rink[2]], [tp.rink[0], tp.rink[1], tp.rink[2], tp.rink[3], sl[9]], [pl[0], sl[1], tp.rink[0], tp.rink[1], fl[4]], [tp.rink[0], tp.rink[0], tp.rink[1], tp.rink[2], tp.rink[3]]],
    violet: [DARK,  [sl[0], sl[1], tp.music[0], tp.music[1], tp.music[2]], [tp.music[0], tp.music[0], tp.music[1], tp.music[2], tp.music[3]], [pl[0], pl[1], tp.music[0], tp.music[1], fl[4]], [tp.music[0], tp.music[0], tp.music[1], tp.music[2], tp.music[3]]],
    teal:   [DARK,  [sl[0], sl[1], tp.research[0], tp.research[1], tp.research[2]], [tp.research[0], tp.research[0], tp.research[1], tp.research[2], tp.research[3]], [pl[0], pl[1], tp.research[0], tp.research[1], fl[4]], [tp.research[0], tp.research[0], tp.research[1], tp.research[2], tp.research[3]]],
    green:  [DARK,  [sl[0], sl[1], tp.build[0], tp.build[1], tp.build[2]], [tp.build[0], tp.build[0], tp.build[1], tp.build[2], tp.build[3]], [pl[0], pl[1], tp.build[0], tp.build[1], fl[4]], [tp.build[0], tp.build[0], tp.build[1], tp.build[2], tp.build[3]]],
    rose:   [DARK,  [sl[0], pl[1], tp.shared[0], tp.shared[1], tp.shared[2]], [tp.shared[0], tp.shared[0], tp.shared[1], tp.shared[2], tp.shared[3]], [pl[0], pl[1], tp.shared[0], tp.shared[1], fl[4]], [tp.shared[0], tp.shared[0], tp.shared[1], tp.shared[2], tp.shared[3]]],
    ink:    [DARK,  [ld[0], sl[0], pl[0], pl[1], sl[4]], [pl[0], pl[0], pl[1], pl[2], pl[4]], [pl[0], pl[0], pl[1], pl[2], fl[2]], [pl[0], pl[0], pl[1], pl[2], pl[3]]]
  };
  const LIGHTS = { dark: 0, moon: 1, beam: 2, fire: 3, cam: 4 }, ALLp = ALL.map(col);
  for (const k in RAMP) RAMP[k] = RAMP[k].map(a => a.map(col));
  px.light = function (ramp, light) {
    if (light === 'black') return ALLp;
    const r = RAMP[ramp] || RAMP.steel, i = LIGHTS[light];
    return r[i === undefined ? 0 : i];
  };

  /* ---- the figures */
  px.defs = px.defs || {};
  px.figure = function (id, def) { px.defs[id] = def; };
  const O = { place: '', x: 0, y: 0, h: 0, t: 0, u: 0, light: 'dark', face: 1, k: 0 };
  px.draw = function (id, g, o) {
    const d = px.defs[id];
    O.place = o.place; O.x = o.x; O.y = o.y; O.h = o.h; O.t = o.t === undefined ? 0 : o.t; O.u = o.u || 0; O.light = o.light || 'dark'; O.face = o.face || 1; O.k = o.k || 0;
    if (d && d.draw) d.draw(g, O); else standIn(id, g, O);
  };

  /* ---- plain shapes, until the figures' own files are there */
  const WIDE = { backup: 0.62, brace: 0.34, case: 0.4, resurfacer: 1.5 };
  function standIn(id, g, o) {
    const h = o.h, w = h * (WIDE[id] || 0.4), T = px.light(id === 'brace' ? 'steel' : id === 'case' ? 'ink' : id === 'backup' ? 'white' : 'ice', o.light);
    px.outline(g, PAL.deep, s => {
      const x = o.x, y = o.y;
      s.r(x - w / 2, y - h * 0.8, w, h * 0.8, T[2]); s.r(x - w / 2, y - h * 0.8, Math.max(1, w * 0.18), h * 0.8, T[3]);
      s.r(x - w * 0.22, y - h, w * 0.44, h * 0.24, T[2]); s.r(x - w * 0.22, y - h, w * 0.44, 1, T[4]);
      s.r(x - w * 0.12, y - h * 0.9, Math.max(1, w * 0.07), Math.max(1, h * 0.03), T[4]); s.r(x + w * 0.06, y - h * 0.9, Math.max(1, w * 0.07), Math.max(1, h * 0.03), T[4]);
    }, { box: [o.x - w / 2 - 1, o.y - h - 1, w + 2, h + 2] });
  }

  /* ==================================================================== 2. TONES
     Darker, lighter, and slate, always in the palette: every color knows the one below it and the one above it. A fade is a walk down these steps, and the
     lantern's cone one or two steps up. A table is filled as colors turn up. */
  const NI0 = col(ld[0]), INK = col(PAL.ink), DEEP = col(PAL.deep);
  const lab = v => { const f = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }, r = f(v & 255), g = f(v >>> 8 & 255), b = f(v >>> 16 & 255), l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.4072266 * m - 0.4328 * s]; };
  let POT = null; const OWN = new Map();
  function pot() {
    if (POT) return POT; const m = new Map(), add = a => a.forEach(h => { const c = col(h); if (!m.has(c)) m.set(c, lab(c)); });
    [pl, sl, fl, gr, wd, sk, ld, [PAL.flameDeep]].forEach(add); POT = [...m]; for (const k in tp) { const a = tp[k].map(col); a.forEach((c, i) => OWN.set(c, [i ? a[i - 1] : col(ld[2]), a[Math.min(i + 1, 3)]])); } return POT;
  }
  /** the palette's color nearest to v, by darker or lighter for d */
  function near(v, d) {
    const all = pot(), own = OWN.get(v); if (own) return own[d < 0 ? 0 : 1];
    const q = lab(v), L = q[0] + d, f = d < 0 ? 0.86 : 1.02; let best = v, far = 1e9;
    for (const [c, p] of all) { if (d < 0 ? p[0] > q[0] - 0.012 : p[0] < q[0] + 0.012) continue; const e = (p[0] - L) * (p[0] - L) * 1.6 + (p[1] - q[1] * f) * (p[1] - q[1] * f) * 2.4 + (p[2] - q[2] * f - (d > 0 ? 0.012 : 0)) * (p[2] - q[2] * f - (d > 0 ? 0.012 : 0)) * 3; if (e < far) { far = e; best = c; } }
    return best;
  }
  const TN = 1024;
  function table(fn) { return { K: new Uint32Array(TN), V: new Uint32Array(TN), n: 0, fn, get(v) { let i = (Math.imul(v, 2654435761) >>> 22); while (this.K[i] !== v) { if (!this.K[i]) { if (this.n > TN - 64) return this.fn(v); this.n++; this.K[i] = v; return (this.V[i] = this.fn(v)); } i = (i + 1) & (TN - 1); } return this.V[i]; } }; }
  const down1 = table(v => near(v, -0.07)), up1 = table(v => near(v, 0.075)), STEPS = 7, DOWN = [null, down1], UP = [null, up1];
  for (let i = 2; i <= STEPS; i++) DOWN[i] = table(v => (i === STEPS ? NI0 : down1.get(DOWN[i - 1].get(v))));
  UP[2] = table(v => up1.get(up1.get(v)));
  /** the whole picture darker by k 0 .. 1, in palette steps with a dithered way from one to the next */
  function darken(g, k) {
    if (k <= 0) return; const b = g.buf, n = b.length; if (k >= 1) { b.fill(NI0); return; }
    const s = k * STEPS, i = Math.floor(s), f = s - i, A = DOWN[i], B = DOWN[i + 1], w = g.W; let la = 0, ra = 0, lb = 0, rb = 0;
    for (let q = 0, y = 0; q < n; y++) for (let x = 0; x < w; x++, q++) { const v = b[q]; if (bay(x, y) < f) { if (v !== lb) { lb = v; rb = B.get(v); } b[q] = rb; } else if (A) { if (v !== la) { la = v; ra = A.get(v); } b[q] = ra; } }
  }
  /** a round light: everything in it by `by` steps lighter, its rim dithered over `rim` px. clip: { x, y, w, h } */
  function pool(g, cx, cy, rx, ry, by, rim, clip) {
    const T = UP[by], b = g.buf, w = g.W; let x0 = Math.max(0, Math.ceil(cx - rx)), x1 = Math.min(w, Math.floor(cx + rx) + 1), y0 = Math.max(0, Math.ceil(cy - ry)), y1 = Math.min(g.H, Math.floor(cy + ry) + 1), lv = 0, lr = 0;
    if (clip) { x0 = Math.max(x0, clip.x); x1 = Math.min(x1, clip.x + clip.w); y0 = Math.max(y0, clip.y); y1 = Math.min(y1, clip.y + clip.h); }
    const near_ = Math.max(0, 1 - rim * 1.03 / rx), in_ = Math.max(0.4, near_ * near_);                            // nearer than this it is all lit: nothing to work out
    for (let y = y0; y < y1; y++) {
      const dy = (y - cy) / ry, e = dy * dy; if (e >= 1) continue; const l = Math.sqrt(1 - e) * rx, a = Math.max(x0, Math.floor(cx - l)), z = Math.min(x1, Math.ceil(cx + l) + 1);
      for (let x = a, q = y * w + a; x < z; x++, q++) { const dx = (x - cx) / rx, d = dx * dx + e; if (d >= 1 || d > in_ && (1 - Math.sqrt(d)) * rx < rim * (bay(x, y) + 0.03)) continue; const v = b[q]; if (v !== lv) { lv = v; lr = T.get(v); } b[q] = lr; }
    }
  }
  /** the cone from the lantern (x, y) to the round light at (tx, ty): its two edges touch the pool */
  function cone(g, x, y, tx, ty, r, by, rim, clip, rp) {
    const dx = tx - x, dy = ty - y, l = Math.hypot(dx, dy); if (l < r + 4) return; const ux = dx / l, uy = dy / l, k = r / Math.sqrt(l * l - r * r), T = UP[by], b = g.buf, w = g.W, c = Math.sqrt(1 + k * k);
    let x0 = Math.max(0, Math.floor(Math.min(x, tx - r))), x1 = Math.min(w, Math.ceil(Math.max(x, tx + r))), y0 = Math.max(0, Math.floor(Math.min(y, ty - r))), y1 = Math.min(g.H, Math.ceil(Math.max(y, ty + r))), lv = 0, lr = 0;
    if (clip) { x0 = Math.max(x0, clip.x); x1 = Math.min(x1, clip.x + clip.w); y0 = Math.max(y0, clip.y); y1 = Math.min(y1, clip.y + clip.h); }
    const end = l - r * r / l, r2 = r * r, in_ = Math.max(0, r - rp * 1.03), i2 = in_ * in_, all = rim * 1.03;      // end: where the edges touch the circle
    for (let q = y0; q < y1; q++) {
      const ay = q - y, zy = (q - ty) * (q - ty);
      for (let p = x0, i = q * w + x0; p < x1; p++, i++) {
        const ax = p - x, a = ax * ux + ay * uy; if (a < 2 || a > end) continue; const m = ax * uy - ay * ux, e = (a * k - (m < 0 ? -m : m)) / c; if (e <= 0 || e < all && e < rim * (bay(p, q) + 0.03)) continue;
        const z = (p - tx) * (p - tx) + zy; if (z < r2 && (z <= i2 || r - Math.sqrt(z) >= rp * (bay(p, q) + 0.03))) continue;
        const v = b[i]; if (v !== lv) { lv = v; lr = T.get(v); } b[i] = lr;
      }
    }
  }

  /* ==================================================================== 3. THE STATE */
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, span = (v, a, b) => clamp((v - a) / (b - a), 0, 1), R_ = Math.round;
  const FRESH = {
    spot: 'fire', p: 0, goal: 'middle', lean: 0, look: null,
    use: null, u: 0, beam: 0, lantern: true, crack: 0, door: 0, push: 0, feet: 0, shutters: 0, knock: 0,
    fire: 0.85, wound: 0.9, bpm: 100, swing: 0, lamp: 0, wind: 0, tablet: 0, cam: 'cabin', charge: 1, dead: false, loose: false,
    storm: 0, hour: 0, clock: '12:00', dawn: 0, stars: 0, dark: 0, couch: false, extra: false, mask: false, breath: 0, soot: 0
  };
  const OLD = { stranger: 'extra', handle: '', lid: '', faced: '' };                          // names the 3D picture knows and this one doesn't need
  const st = px.now = Object.assign({}, FRESH), cur = {};
  const RATE = { lean: 5, beam: 26, crack: 12, door: 1.6, push: 12, feet: 5, shutters: 13, knock: 30, fire: 4, wound: 8, lamp: 7, storm: 0.6, soot: 2, breath: 3 };
  const pulse = { push: 0, knock: 0, kick: 0, feet: 0 }, LAST = { push: 0.42, knock: 0.42, kick: 0.3, feet: 0.42 };
  let W = 0, H = 0, K = 1, built = false, T0 = 2.3, backT = T0, rise = 0, jump = 0, blink = 1, ringT = 0, clockWas = '', walkP = 0, hx = 0, hy = 0, foot = 0, side = 1, bob = 0, thrown = false, camAge = 9, camWas = '', tabAge = 9, noiseN = 0;
  px.area = null; px.figs = {}; px.onstep = null; px.onlog = null;
  px.camNames = { pond: 'Pond', path: 'Path', lab: 'Lab', roof: 'Roof', cabin: 'Cabin' }; px.camList = ['pond', 'path', 'lab', 'roof', 'cabin'];
  const IDS = ['backup', 'brace', 'case', 'resurfacer'];
  for (const id of IDS) px.figs[id] = { id, hide: true, place: null, u: 0, k: 0, face: 1, pose: null };
  const F = px.figs, eye = { at: [0, 1.6, 0.6] }; px.cam = { eye, yaw: 0 };

  px.ok = () => true; px.isBuilt = () => built;
  px.build = function () { if (built) return px; built = true; for (const k in FRESH) cur[k] = FRESH[k]; pot(); px.step(0); return px; };
  px.state = function (o) {
    for (const k in o) {
      if (k === 'place') { st.spot = o.place === 'middle' ? 'fire' : o.place; st.p = o.place === 'middle' ? 0 : 1; st.goal = o.place; continue; }
      if (k in OLD) { if (OLD[k]) st[OLD[k]] = o[k]; continue; }
      if (!(k in FRESH)) { console.warn('night-px: no state called ' + k); continue; }
      st[k] = o[k];
    }
    return px;
  };
  px.reset = function () {
    Object.assign(st, FRESH); for (const k in FRESH) cur[k] = FRESH[k]; for (const k in pulse) pulse[k] = 0; rise = jump = ringT = hx = hy = bob = 0; blink = 1; leave.id = null; clockWas = ''; thrown = false;
    for (const id of IDS) px.put(id, null); for (const h of [HL, HR, HB]) h.on = 0; return px.step(0);
  };
  px.snap = function () { for (const k in RATE) cur[k] = +st[k]; rise = st.tablet ? 1 : 0; return px.step(0); };
  px.rest = function () { bufA = bufB = bufR = camC = camS = null; tabT = -1; LANT.clear(); POOL.length = 0; if (px.cams && px.cams.rest) px.cams.rest(); return px; };
  /** put(id, place, { u, k, face }): stands it there. place null: gone */
  px.put = function (id, place, o) { const f = F[id] || (F[id] = { id }); f.hide = !place; f.place = place || null; if (!place) return f; f.u = o && o.u !== undefined ? o.u : f.u && place === f.was ? f.u : 1; f.was = place; f.k = (o && o.k) || 0; f.face = (o && o.face) || 1; f.pose = (o && o.pose) || null; return f; };

  const hm = s => { const m = /^\s*(\d+:\d\d)/.exec(s || ''); return m ? m[1] : null; }, HOUR = h => (h < 0 ? '11:00' : (Math.floor(clamp(h, 0, 6)) || 12) + ':00');
  /** follow(S): the whole picture as night-rules.js has it */
  const fo = {};
  px.follow = function (R) {
    const y = R.you, tb = R.tablet, b = R.backup, k = R.brace, c = R.case, r = R.resurfacer, h = y.hold, f = h === 'door' ? k : h === 'shutters' ? b : h === 'bellows' ? r : null, o = fo;
    o.spot = y.spot; o.p = y.p; o.goal = y.goal; o.use = h; o.u = h === 'log' ? y.done : h === 'wind' ? R.wound : f && f.need ? clamp(f.held / f.need, 0, 1) : 0;
    o.beam = y.beam && !h && !tb.want ? 1 : 0; o.crack = y.open; o.shutters = h === 'shutters' ? 1 : 0; o.fire = R.fire; o.wound = R.wound; o.bpm = R.bpm; o.swing = c.place === 'loose' || c.strings > 0 || R.wound <= 0 ? null : R.swing; o.wind = h === 'wind' ? 1 : 0; o.loose = c.place === 'loose';
    o.tablet = tb.want ? 1 : 0; o.cam = tb.cam; o.charge = tb.charge; o.dead = !!tb.black; o.storm = R.storm; o.lamp = R.lesson && R.lesson.id !== 'end' ? 1 : 0; o.hour = R.lesson ? -1 : R.hour;
    o.clock = (R.clock && hm(R.clock.text)) || HOUR(o.hour); o.feet = k.place === 'door' ? 1 : 0; o.soot = r.place === 'chimney' ? 1 : r.place === 'roof' ? 0.18 : 0; o.couch = R.scare === 'couch'; o.extra = R.scare === 'extra'; o.mask = R.scare === 'mask'; o.breath = R.scare === 'breath' ? 1 : 0;
    px.state(o); mods = R.mods || null;
    const far = f => (f.wait > -1 ? f.since / Math.max(0.01, f.since + Math.max(0, f.wait)) : 1);
    if (!k.isLit) goneU = k.place === 'path' ? far(k) : 0;
    stand('backup', b.place, b.isLit ? b.lit : 0, b.last > 0 ? 0.5 : 0); stand('brace', k.place, k.place === 'path' ? goneU : 0, 0);
    stand('case', c.place === 'loose' ? (c.out < 1 ? 'out' : c.hide || 'hidden') : 'shut', c.place === 'loose' ? c.out : 0, clamp((c.strings || 0) * 0.25, 0, 1)); stand('resurfacer', r.place, r.place === 'rink' ? (V6.motion ? (T0 / 21) % 1 : 0.42) : r.place === 'chimney' ? (V6.motion ? smooth(r.since / 1.4) : 1) : clamp(r.since / 3, 0, 1), r.last > 0 ? 0.5 : 0);
    going(); return px;
  };
  let mods = null, goneU = 0; const SO = { u: 0, k: 0, face: 1 };
  function stand(id, place, u, k) { SO.u = u; SO.k = k; SO.face = id === 'resurfacer' && place === 'rink' && u > 0.5 ? -1 : 1; px.put(id, place, SO); }
  /* how one goes that he can see: the machine pulls itself back up the chimney; when the light has sent one away the lantern dies for a moment, and when it is back
     nobody is there. Without motion they are just gone */
  const leave = { id: null, at: 0, place: null, u: 0 };
  function going() {
    blink = 1; if (!leave.id) return; const u = T0 - leave.at; if (!V6.motion || u < 0 || u > 0.55) { leave.id = null; return; }
    if (leave.id === 'resurfacer') { SO.u = 1 - Math.pow(u / 0.55, 1.6); SO.k = 0; SO.face = 1; px.put('resurfacer', 'chimney', SO); return; }
    if (u < 0.14) { SO.u = leave.id === 'brace' ? leave.u : 1; SO.k = 0; SO.face = 1; px.put(leave.id, leave.place, SO); }
    blink = u < 0.05 ? 1 : u < 0.09 ? 0 : u < 0.14 ? 1 : u < 0.36 ? 0 : u < 0.41 ? 1 : u < 0.45 ? 0 : 1;
  }
  /** event(e): what one event of the rules moves in the picture. Everything it does not know it leaves alone */
  px.event = function (e) {
    const n = e.name;
    if (n === 'gone') { const f = F[e.id]; if (f && !f.hide && (e.how === 'lit' && f.place !== 'glass' || e.id === 'resurfacer' && f.place === 'chimney')) { leave.id = e.id; leave.at = T0; leave.place = f.place; leave.u = goneU; } }
    else if (n === 'push') px.jolt(e.id === 'brace' ? 'push' : 'knock'); else if (n === 'alarm') px.jolt('knock'); else if (n === 'kick' || n === 'string' || n === 'lid') px.jolt('kick', n === 'kick' ? 1 : 0.6);
    else if (n === 'face' && e.on) px.jolt('feet'); else if (n === 'seen' || n === 'cam') px.glitch(1); else if (n === 'hide') { if (st.tablet && (e.cam === st.cam || e.from === st.cam)) px.glitch(1); } else if (n === 'loose') px.glitch(1);
    else if (n === 'lamp') { st.lamp = 0; cur.lamp = 0; } else if (n === 'won') ringT = RING;
    return px;
  };
  px.jolt = (what, k) => { if (what in pulse) pulse[what] = Math.max(pulse[what], k === undefined ? 1 : k); return px; };
  px.glitch = k => { jump = Math.max(jump, k === undefined ? 1 : k); return px; };
  const RING = 4.2, STRIDE = 0.36;

  const POSE = { middle: [0, 1.6, 0.6, 0], door: [-1.7, 1.52, 0, -90], window: [1.6, 1.53, 0, 90], fire: [0, 1.1, -0.6, 0] }, SIDE = { door: -1, window: 1, fire: 0 };
  /** out on the ice it only moves when nobody looks: its own clock stops while the Pond camera shows it, as soon as the picture is clear, or while he stands at the window */
  const OUT = { net: 1, ice: 1, snow: 1 };
  function watched() { return !F.backup.hide && OUT[F.backup.place] === 1 && (st.tablet ? st.cam === 'pond' && rise >= 1 && jump < 0.5 && !st.dead : st.spot === 'window' && walkP >= 1 && cur.shutters < 0.9 && F.backup.place !== 'net'); }
  /** step(dt): once a frame, before draw */
  px.step = function (dt) {
    if (!built) return px; const calm = !V6.motion; if (!calm) { T0 += dt; if (!watched()) backT += dt; }
    for (const k in RATE) { const v = +st[k]; cur[k] = calm || dt === 0 ? v : Math.abs(v - cur[k]) < 0.004 ? v : cur[k] + (v - cur[k]) * (1 - Math.exp(-RATE[k] * dt)); }
    const up = st.tablet ? 1 : 0; rise = calm || dt === 0 && rise === up ? up : up ? Math.min(1, rise + dt / 0.3) : Math.max(0, rise - dt / 0.22); jump = calm ? 0 : Math.max(0, jump - dt / 0.36);
    for (const k in pulse) pulse[k] = Math.max(0, pulse[k] - dt / LAST[k]); ringT = Math.max(0, ringT - dt);
    if (st.clock !== clockWas) { if (st.clock === '6:00' && clockWas && st.dark < 0.5) ringT = Math.max(ringT, RING); clockWas = st.clock; }
    const back = st.goal !== st.spot; walkP = calm ? (back || st.p <= 0 ? 0 : 1) : clamp(st.p, 0, 1);
    const at = st.p >= 1 ? st.spot : st.p <= 0 ? 'middle' : null, walking = !calm && (st.p > 0 && st.p < 1 || st.goal !== (at || ''));
    if (walking) { foot += dt / STRIDE; if (foot >= 1) { foot %= 1; side = -side; if (px.onstep) px.onstep(side); } } else foot = 0.55;
    bob += ((walking ? Math.abs(Math.sin(foot * Math.PI)) : 0) - bob) * (calm ? 1 : Math.min(1, dt * 16));
    /* his head: the pointer turns it in the middle, a walk turns it to where he goes before his feet follow */
    const l = st.look, w = smooth(walkP / 0.5), lx = clamp(l ? l[0] : 0, -1, 1), ly = clamp(l ? l[1] : 0, -1, 1), tx = lerp(lx, SIDE[st.spot] || 0, w), ty = lerp(ly, 0, w), q = calm || dt === 0 ? 1 : 1 - Math.exp(-(walkP > 0 ? 16 : 9) * dt), fr = 1 - rise;
    hx += (tx * (walkP > 0 ? 1 : fr) - hx) * q; hy += (ty * fr - hy) * q; if (Math.abs(hx) < 0.002) hx = 0; if (Math.abs(hy) < 0.002) hy = 0;
    const a = POSE.middle, b = POSE[st.spot] || POSE.fire, e = smooth(walkP); for (let i = 0; i < 3; i++) eye.at[i] = lerp(a[i], b[i], e); px.cam.yaw = lerp(hx * 38, b[3], e);
    if (st.use === 'log' && st.u > 0.86) { if (!thrown) { thrown = true; if (px.onlog) px.onlog(); } } else if (st.use !== 'log' || st.u < 0.5) thrown = false;
    const ice = st.tablet || walking || st.use || st.beam || st.dawn > 0.4 ? 0 : at === 'door' ? 0.6 + 0.4 * cur.crack : at === 'window' ? 0.6 : 0; cold = calm || dt === 0 ? ice : cold + (ice - cold) * Math.min(1, dt * (ice ? 2 : 7));
    other = !st.breath ? -1 : calm ? 0 : other < 0 ? 0 : Math.min(1, other + dt / 1.7);
    if (W) reach(dt, at, calm);
    return px;
  };

  /* ==================================================================== 4. WHAT THE PAINTINGS ARE GIVEN */
  const V = { t: 0, W: 0, H: 0, head: [0, 0], figs: [] }, CV = { t: 0, W: 0, H: 0, head: [0, 0], figs: [] }, SEEN = [];
  function fill(v, w, h) {
    const m = V6.motion, k = Math.max(cur.push, m ? pulse.push : 0);
    v.t = T0; v.W = w; v.H = h; v.head[0] = hx; v.head[1] = hy; v.fire = cur.fire; v.stone = (N.rules && N.rules.K && N.rules.K.stone) || 0.45; v.storm = cur.storm; v.dawn = st.dawn; v.dark = st.dark; v.lamp = cur.lamp; v.stars = st.stars | 0; v.hour = st.hour; v.clock = st.clock; v.ring = ringT > 0;
    v.crack = cur.crack; v.door = cur.door; v.beam = cur.beam * blink; v.shutters = cur.shutters; v.feet = cur.feet; v.push = k; v.knock = Math.max(cur.knock, m ? pulse.knock : 0); v.kick = m ? pulse.kick : 0; v.shift = m ? pulse.feet : 0; v.soot = cur.soot; v.mask = !!st.mask; v.breath = cur.breath;
    v.use = st.use; v.u = clamp(st.u, 0, 1); v.lantern = !!st.lantern; v.charge = st.charge; v.cam = st.cam; v.wind = st.wind ? 1 : 0; v.wound = cur.wound; v.swing = st.swing; v.bpm = st.bpm; v.loose = !!st.loose; v.couch = !!st.couch; v.extra = !!st.extra;
    v.place = walkP >= 1 ? st.spot : 'middle'; v.p = walkP; v.lean = cur.lean; v.lit = v.beam > 0.5 && (v.place === 'window' || v.place === 'door' && v.crack > 0.35);
    return v;
  }
  /** who is in this picture. The entries are used again and again */
  function who(v, pic) {
    const L = v.figs; L.length = 0; const b = F.backup, k = F.brace, c = F.case, r = F.resurfacer, add = (f, place, light, u, kk) => { const o = SEEN[L.length] || (SEEN[L.length] = {}); o.id = f.id; o.place = place; o.light = light; o.u = u === undefined ? f.u : u; o.k = kk === undefined ? f.k : kk; o.face = f.face || 1; o.t = f === b ? backT : T0; L.push(o); };
    const is = (f, ...p) => !f.hide && p.indexOf(f.place) >= 0, lit = v.lit, warm = v.fire > 0.1 ? 'fire' : 'dark', cam = pic !== 'middle' && !POSE[pic];
    if (pic === 'middle' || pic === 'window') {
      if (is(b, 'ice', 'snow', 'glass', 'edge')) add(b, b.place, lit ? 'beam' : 'dark', b.u, Math.max(b.k, v.knock)); else if (v.mask) add(b, 'edge', 'dark', 1, 0);
    }
    if (pic === 'middle') { if (is(r, 'chimney')) add(r, 'chimney', warm, r.u, Math.max(r.k, v.knock)); for (const id of IDS) if (is(F[id], 'after', 'asleep')) add(F[id], F[id].place, F[id].place === 'asleep' ? 'moon' : warm); }
    if (pic === 'door') { if (is(k, 'path')) add(k, 'path', lit ? 'beam' : 'dark'); else if (is(k, 'door', 'face')) add(k, 'face', lit ? 'beam' : 'dark', 0, v.push); }
    if (pic === 'fire' && is(r, 'chimney')) add(r, 'chimney', v.fire > 0.06 ? 'fire' : 'dark', r.u, Math.max(r.k, v.knock));
    if (!cam) return L;
    const hid = is(c, pic) || is(c, { pond: 'net', path: 'tree', roof: 'chimney', cabin: 'beam', lab: 'lab' }[pic]) && c.place !== 'net';
    if (pic === 'pond') { if (is(r, 'rink') && r.u > 0.5) add(r, 'rink', 'cam'); if (hid || is(c, 'net')) add(c, 'net', 'dark'); if (is(b, 'net', 'ice', 'snow')) add(b, b.place, 'cam'); if (is(r, 'rink') && r.u <= 0.5) add(r, 'rink', 'cam'); }
    if (pic === 'path') { if (hid) add(c, 'tree', 'dark'); if (is(k, 'path', 'door')) add(k, k.place, 'dark'); }
    if (pic === 'lab') { if (hid) add(c, 'lab', 'dark'); if (is(k, 'stand', 'floor')) add(k, k.place, 'cam'); }
    if (pic === 'roof') { if (hid) add(c, 'chimney', 'dark'); if (is(r, 'roof')) add(r, 'roof', 'cam'); }
    if (pic === 'cabin') { if (st.couch) add(b, 'couch', 'cam', 0, 0); if (is(c, 'shut', 'out')) add(c, c.place, 'cam', c.u, c.place === 'shut' ? Math.max(c.k, v.kick) : 0); if (hid) add(c, 'beam', 'dark'); }
    return L;
  }

  /* ==================================================================== 5. THE ROOM, AND THE WALKS THROUGH IT */
  let bufA = null, bufB = null, ageA = 9, ageB = 9;
  const full = { x: 0, y: 0, w: 0, h: 0 };
  function size(w, h) { W = w; H = h; K = clamp(Math.min(w / 320, h / 218), 0.86, 4); bufA = bufB = camC = camS = null; TB.key = ''; LANT.clear(); ageA = ageB = tabAge = camAge = 9; warm = 0; warmN = 0; if (px.room && px.room.build) px.room.build(w, h); fill(V, w, h); for (const h of [HL, HR, HB]) h.on = 0; reach(0, walkP >= 1 ? st.spot : 'middle', true); }
  function paint(place, g, v) { who(v, place); v.place = place; const r = px.room; if (r && r[place]) r[place](g, v); else plain[place](g, v); }
  const boxOf = (place, name) => { const b = px.room && px.room.boxes ? px.room.boxes(place, V) : plainBoxes(place); return (b && b[name]) || null; };
  const surf = s => (s && s.W === W && s.H === H ? s : V6.make(W, H, () => {}));
  let ax = null, bxs = null, bxe = null;
  /** two pictures into one: A about a point at a scale, and B coming through it, its own point on the same place. m 0 .. 1 how much of B, soft is the width of its rim.
      Where A ends its wall goes on: the wl columns at its left end again and again, the wr ones at its right end, each time turned round */
  function mix(g, A, ax0, ay0, sA, B, bx0, by0, sB, cx, cy, m, soft, wl, wr) {
    if (!ax || ax.length !== W) { ax = new Int32Array(W); bxs = new Int32Array(W); bxe = new Float32Array(W); }
    wl = wl || W; wr = wr || W; const fold = (q, n) => { q %= 2 * n; return q < n ? q : 2 * n - 1 - q; };
    for (let x = 0; x < W; x++) { const o = Math.floor(ax0 + (x + 0.5 - cx) / sA); ax[x] = o < 0 ? fold(-1 - o, wl) : o >= W ? W - 1 - fold(o - W, wr) : o; if (B) { const q = bx0 + (x + 0.5 - cx) / sB; bxs[x] = clamp(Math.floor(q), 0, W - 1); bxe[x] = soft > 0 ? clamp(Math.min(q, W - q) * sB / soft, 0, 1) : 1; } }
    const b = g.buf, a = A.buf, c = B && B.buf;
    for (let y = 0; y < H; y++) {
      const ra = clamp(Math.floor(ay0 + (y + 0.5 - cy) / sA), 0, H - 1) * W, d = y * W; let ey = 0, rb = 0;
      if (B) { const q = by0 + (y + 0.5 - cy) / sB; rb = clamp(Math.floor(q), 0, H - 1) * W; ey = m * (soft > 0 ? clamp(Math.min(q, H - q) * sB / soft, 0, 1) : 1); }
      if (ey <= 0) { for (let x = 0; x < W; x++) b[d + x] = a[ra + ax[x]]; } else for (let x = 0; x < W; x++) b[d + x] = ey * bxe[x] > bay(x, y) ? c[rb + bxs[x]] : a[ra + ax[x]];
    }
  }
  const mid = b => [b.x + b.w / 2, b.y + b.h / 2];
  /** GO: the middle of the thing he walks to in the middle's picture as it was painted last, also while it is still outside; h: how high it is there. x: where it is
      when he looks straight at it, m: how far the picture moves as his head turns there; wl, wr: how much plain wall there is beside it then, to the edges of the picture */
  const GO = [0, 0]; GO.h = GO.x = GO.m = GO.wl = GO.wr = GO.a = 0; GO.far = 1; const LOOK = [0, 0];
  const turned = (sp, h) => GO.x + R_(GO.m + (SIDE[sp] || 0) * GO.m) - R_(GO.m + clamp(h, -GO.far, GO.far) * GO.m);
  function from(sp) {
    const side = SIDE[sp] || 0, h = V.head; LOOK[0] = side; LOOK[1] = h[1]; V.head = LOOK; const b = boxOf('middle', sp); V.head = h; if (px.room && px.room.turn) { GO.m = px.room.turn(); GO.far = px.room.most(); }
    if (!b) { GO.x = W / 2; GO[1] = H / 2; GO.h = GO.wl = GO.wr = 0; return; } const f = R_(b.h * 0.1) - R_((GO.far - 1) * GO.m); GO.x = b.x + b.w / 2; GO[1] = b.y + b.h / 2; GO.h = b.h; GO.wl = side < 0 ? Math.max(8, b.x - f) : 0; GO.wr = side > 0 ? Math.max(8, W - b.x - b.w - f) : 0;
  }
  function room(g) {
    const p = walkP, sp = POSE[st.spot] ? st.spot : 'fire', shake = V6.motion ? (st.use === 'door' ? pulse.push : st.use === 'shutters' || st.use === 'bellows' ? pulse.knock : 0) : 0;
    if (p <= 0 || p >= 1) {
      const place = p >= 1 ? sp : 'middle'; ageA = ageB = 9;
      if (shake > 0.05) { bufA = surf(bufA); paint(place, bufA, V); const n = Math.floor(T0 * 24), k = Math.max(1, R_(2.4 * K * shake)); mix(g, bufA, W / 2, H / 2, 1, null, 0, 0, 1, W / 2 + ((n * 7) % 3 - 1) * k, H / 2 + ((n * 5) % 3 - 1) * Math.ceil(k / 2), 0, 0); } else paint(place, g, V);
      return;
    }
    /* a walk: first his head turns, then the middle is pushed toward the place, and the picture of the place comes through it where the thing itself stands */
    const e = smooth(span(p, 0.12, 1)), m = smooth(span(p, 0.5, 0.8)); bufA = surf(bufA); bufB = surf(bufB);
    const T = GO, again = m < 1 && (p < 0.5 || ++ageA >= 5); if (again) { from(sp); T[0] = turned(sp, V.head[0]); }
    if (m > 0) { if (++ageB >= 5) { ageB = 0; paint(sp, bufB, V); } }
    const cb = boxOf(sp, sp), C = cb ? mid(cb) : [W / 2, H / 2];
    const r = clamp(cb && T.h ? cb.h / T.h : 2, 1.25, 3.2), sA = R_(Math.pow(r, e) * 16) / 16, sB = Math.max(1 / r, R_(Math.pow(r, e - 1) * 16) / 16), cx = R_(lerp(T[0], C[0], e)), cy = R_(lerp(T[1], C[1], e) + bob * 2.2 * K);
    if (again) {      // the walk moves this picture faster than his head turns: so the part of the wall that is painted lies further to that side, as much as it takes to fill the screen
      ageA = 0; const l = cx - T[0] * sA, q = W - cx - (W - T[0]) * sA, more = p < 0.5 ? 0 : Math.floor(W * (1 - 1 / sA)), d = l > 0 ? -Math.ceil(l / sA) - more : q > 0 ? Math.ceil(q / sA) + more : 0, h = V.head; LOOK[0] = T.m ? clamp(h[0] + d / T.m, -T.far, T.far) : h[0]; LOOK[1] = h[1]; V.head = LOOK; T.a = turned(sp, LOOK[0]) - T[0]; paint('middle', bufA, V); V.head = h;
    }
    mix(g, bufA, T[0] + T.a, T[1], sA, m > 0 ? bufB : null, C[0], C[1], sB, cx, cy, m * 1.07, 60 * K * (1 - e), T.wl, T.wr);
  }

  /* ==================================================================== 6. HIS HANDS, AND THE LANTERN
     Two hands in the sleeves of his dark jacket, and what they hold. HL and HR go to where they are wanted and out of the picture again; HB is the lantern.
     A piece has its own coordinates (u to the right, v down, 0 0 the wrist, the fingers up), and a frame puts them on the picture. */
  const HL = { x: 0, y: 0, ex: 0, ey: 0, rot: 0, on: 0, shape: 'grip', want: false, tx: 0, ty: 0, tex: 0, tey: 0, trot: 0 }, HR = Object.assign({}, HL), HB = { x: 0, y: 0, on: 0, want: false, tx: 0, ty: 0 };
  function reach(dt, at, calm) {
    const use = st.use, tab = rise > 0, foot = px.area ? Math.min(H, px.area.y + px.area.h + 8 * K) : H, c = cur.crack, near = at || (walkP > 0.6 ? st.spot : null);
    HL.want = HR.want = false; HB.want = !!st.lantern && !use && !tab;
    let m = null; if (use && use !== 'wind' && at) { m = px.room && px.room.marks ? px.room.marks(at, V) : null; m = m && m.hands && m.hands.length > 1 ? m.hands : plainMarks(use); }
    if (m) {
      const a = m[0][0] <= m[1][0] ? m[0] : m[1], b = a === m[0] ? m[1] : m[0], flat = use === 'door';
      const set = (h, p, s) => { h.want = true; h.shape = flat ? 'flat' : 'grip'; h.tx = p[0]; h.ty = p[1] + (flat ? 12 * K : 4 * K); h.tex = clamp(p[0] + s * (use === 'door' ? 44 : 34) * K, W * 0.1, W * 0.9) + s * 26 * K; h.tey = Math.max(H + 26 * K, h.ty + 80 * K); if (H - h.ty > 150 * K) { h.tex = s < 0 ? -20 * K : W + 20 * K; h.tey = h.ty + 118 * K; } h.trot = Math.atan2(h.tx - h.tex, h.tey - h.ty) * (flat ? 0.45 : 0.8); };
      set(HL, a, -1); set(HR, b, 1);
    } else if (near === 'door' && (c > 0.05 || st.crack > 0)) { const h = boxOf('door', 'handle'); /* he keeps behind the door and holds it by its bar: his arm comes up over the leaf from the right, and nothing of it is in the gap */
      if (h && !tab) { const e = boxOf('door', 'crack'); HL.want = true; HL.shape = 'grip'; HL.tx = Math.max(h.x + h.w / 2, e ? e.x + e.w + 15 * K : 0); HL.ty = h.y + h.h * 0.24; HL.tey = Math.max(H + 30 * K, HL.ty + 120 * K); HL.tex = HL.tx + (HL.tey - HL.ty) * 0.26; HL.trot = -0.24; } }
    /* the lantern: low at his right; at the crack in front of it; at the window up beside his face */
    if (HB.want) {
      let x = W - Math.max(40 * K, W * 0.145), y = foot - 60 * K; const wx = smooth(walkP);
      if (near === 'door' && c > 0) { const b = boxOf('door', 'handle') || boxOf('door', 'door'), k = smooth(c) * wx; if (b) { x = lerp(x, clamp(b.x + b.w / 2 + 60 * K, 40 * K, W - 26 * K), k); y = lerp(y, Math.min(foot - 58 * K, H * 0.66), k); } }
      else if (near === 'window') { const k = cur.beam * wx; x = lerp(x, W * 0.5 + Math.min(W * 0.2, 64 * K), k); y = lerp(y, Math.min(foot - 56 * K, H * 0.7), k); }
      else if (near !== 'fire' && hx < 0 && W > H) x = lerp(x, Math.max(x, W - 17 * K), smooth(-hx * 1.3) * (1 - wx));      // he looks to the left, and the fire is where the lantern hung: his arm goes out of the way
      HB.tx = x + hx * (near === 'middle' && (hx > 0 || W <= H) ? 5 : 0) * K; HB.ty = y + hy * 3 * K + st.dawn * 34 * K;      // by day he lets it hang: what sleeps by the fire is behind it
    }
    const q = calm || dt === 0 ? 1 : 1 - Math.exp(-17 * dt);
    for (const h of [HL, HR]) {
      if (h.want && h.on <= 0.02) { h.x = h.tx + (h.tex - h.tx) * 0.7; h.y = h.ty + (h.tey - h.ty) * 0.7; h.ex = h.tex; h.ey = h.tey + 30 * K; h.rot = h.trot; }
      h.on = calm || dt === 0 ? (h.want ? 1 : 0) : h.want ? Math.min(1, h.on + dt / 0.12) : Math.max(0, h.on - dt / 0.2);
      if (h.want) { h.x += (h.tx - h.x) * q; h.y += (h.ty - h.y) * q; h.ex += (h.tex - h.ex) * q; h.ey += (h.tey - h.ey) * q; h.rot += (h.trot - h.rot) * q; } else if (h.on > 0) { const d = (H + 70 * K - h.y) * q * 0.7; h.y += d; h.ey += d; }
    }
    if (HB.want && HB.on <= 0) { HB.x = HB.tx + 10 * K; HB.y = H + 10 * K; }
    HB.on = calm || dt === 0 ? (HB.want ? 1 : 0) : HB.want ? 1 : Math.max(0, HB.on - dt / 0.25); if (HB.want) { const z = calm || dt === 0 ? 1 : 1 - Math.exp(-13 * dt); HB.x += (HB.tx - HB.x) * z; HB.y += (HB.ty - HB.y) * z; } else if (HB.on > 0) HB.y += (H + 40 * K - HB.y) * q * 0.8;
  }

  const FR = { x: 0, y: 0, a: 1, b: 0, c: 0, d: 1 }, PTS = {};
  function frame(x, y, rot, k, flip) { const c = Math.cos(rot) * k, s = Math.sin(rot) * k, f = flip ? -1 : 1; FR.x = x; FR.y = y; FR.a = c * f; FR.b = -s; FR.c = s * f; FR.d = c; }
  function put_(p) { const n = p.length, o = PTS[n] || (PTS[n] = new Array(n)); for (let i = 0; i < n; i += 2) { o[i] = FR.x + FR.a * p[i] + FR.b * p[i + 1]; o[i + 1] = FR.y + FR.c * p[i] + FR.d * p[i + 1]; } return o; }
  const PO = (s, p, c) => px.poly(s, put_(p), c), ST = (s, p, w, c) => px.stroke(s, put_(p), w * K, c);

  /* the back of a right hand on a flat thing, the fingers up, the thumb to the left */
  function flat(s, T) {
    PO(s, [-7, 3, -9, -4, -10, -13, -8, -18, 8, -17, 10, -11, 8, -3, 6, 3], T[2]);
    ST(s, [-7, -15, -9.5, -29], 5.6, T[2]); ST(s, [-2, -17, -2.4, -33], 5.8, T[2]); ST(s, [3.2, -17, 4.4, -31], 5.6, T[2]); ST(s, [7.6, -14, 10.4, -25], 4.8, T[2]);
    ST(s, [-7, -5, -13, -10, -16.5, -16], 5.6, T[2]);
    PO(s, [6, 3, 8, -3, 10, -11, 8.4, -17, 6, -16, 6, -8, 4, 3], T[1]);                                     // the side away
    PO(s, [-7, 1, -9, -5, -9.6, -13, -8, -16, -5, -15, -6, -6], T[3]);
    for (const [x, y] of [[-6.4, -17], [-1.8, -19], [3.4, -18]]) { ST(s, [x - 1.4, y, x + 1.4, y], 1, T[1]); }     // the knuckles
    ST(s, [-10.8, -26, -10.9, -30], 1.7, T[3]); ST(s, [-3.8, -27, -3.9, -34], 1.7, T[3]); ST(s, [2.6, -26, 3, -32], 1.7, T[3]);
    ST(s, [-4.6, -17, -5.6, -27], 1, T[0]); ST(s, [0.7, -18, 1, -29], 1, T[0]); ST(s, [5.6, -17, 7.4, -26], 1, T[0]);
    ST(s, [-15, -12, -17.4, -16.5], 1.5, T[3]);
  }
  /* a right hand closed round something that lies across, seen from the back: four knuckles, the thumb underneath */
  function grip(s, T) {
    PO(s, [-7, 4, -9, -3, -10, -10, 10, -10, 9, -3, 7, 4], T[2]);
    PO(s, [-11, -9, -11, -16, -9, -18, 8, -18, 11, -15, 11, -8, 0, -7], T[2]);
    ST(s, [-8, -3, -13.4, -7, -14, -12], 5.2, T[2]);
    PO(s, [5, 4, 8, -3, 10, -8, 10.6, -15, 7.6, -17, 7, -8, 4, 0], T[1]);
    PO(s, [-10, -10, -10, -15.4, -8.6, -17, 6, -17, 6, -15, -8, -14.6, -8.4, -10], T[3]);
    ST(s, [-5.6, -8, -5.4, -17], 1, T[0]); ST(s, [0, -7.4, 0.2, -17.4], 1, T[0]); ST(s, [5.6, -8, 5.8, -17], 1, T[0]); ST(s, [-10, -8.4, 9, -8], 1, T[1]);
    ST(s, [-13, -7.6, -14.4, -11.6], 1.4, T[3]);
  }
  const L3 = [0, 0, 0, 0, 0, 0], line3 = (s, a, b, c, d, e, f, w, v) => { L3[0] = a; L3[1] = b; L3[2] = c; L3[3] = d; L3[4] = e; L3[5] = f; px.stroke(s, L3, w, v); };
  /** an arm: from the wrist to the elbow, which is out of the picture. The sleeve, its folds, and the cuff with one red line */
  const Q8 = [0, 0, 0, 0, 0, 0, 0, 0], QU = (s, a, b, c, d, e, f, g, h, v) => { Q8[0] = a; Q8[1] = b; Q8[2] = c; Q8[3] = d; Q8[4] = e; Q8[5] = f; Q8[6] = g; Q8[7] = h; px.poly(s, Q8, v); };
  function sleeve(s, x, y, ex, ey, C, R, lit) {
    const dx = ex - x, dy = ey - y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, nx = -uy, ny = ux, w0 = 9.4 * K, w1 = 17 * K, x0 = x + ux * 3 * K, y0 = y + uy * 3 * K, sg = nx * lit > 0 ? 1 : -1;
    const X = (a, b) => x0 + ux * a + nx * b, Y = (a, b) => y0 + uy * a + ny * b, wid = a => lerp(w0, w1, clamp(a / (90 * K), 0, 1));
    const band = (a0, a1, b0, b1, c) => { const p = wid(a0), q = wid(a1); QU(s, X(a0, p * b0), Y(a0, p * b0), X(a1, q * b0), Y(a1, q * b0), X(a1, q * b1), Y(a1, q * b1), X(a0, p * b1), Y(a0, p * b1), c); };
    band(5 * K, l, -1, 1, C[1]); band(5 * K, l, 0.3 * sg, sg, C[2]); band(5 * K, l, 0.86 * sg, sg, C[3]); band(5 * K, l, -sg, -0.6 * sg, C[0]);
    /* folds: the cloth bunches over the forearm, each one a dark crescent from the lit side with a little light on its edge */
    for (let i = 0, a = 14 * K; a < l - 4 && i < 6; i++, a += (11 + i * 4) * K) { const b = wid(a) * sg, e = i & 1 ? 0.1 : -0.5, z = 3.4 * K; for (let j = 0; j < 2; j++) { const o = j * Math.max(1, 1.2 * K); line3(s, X(a + o, b * 0.84), Y(a + o, b * 0.84), X(a + z + o, b * (0.84 + e) / 2), Y(a + z + o, b * (0.84 + e) / 2), X(a + z * 0.6 + o, b * e), Y(a + z * 0.6 + o, b * e), 1.1 * K, j ? C[2] : C[0]); } }
    band(0, 6.4 * K, -1.08, 1.08, C[0]); band(0, 6.4 * K, 0.3 * sg, 1.08 * sg, C[1]); band(2.4 * K, 4.2 * K, -1.08, 1.08, R[1]); band(2.4 * K, 4.2 * K, 0.3 * sg, 1.08 * sg, R[3]);
  }
  const BX = [0, 0, 0, 0];
  function hand(g, h, right, light, lit, skin) {
    if (h.on <= 0.02) return; const T = px.light('skin', skin || light), C = px.light('cloth', light), R = px.light('red', light), k = K, x = R_(h.x), y = R_(h.y), a = Math.min(x - 24 * k, h.ex - 24 * k), b = Math.max(x + 24 * k, h.ex + 24 * k);
    BX[0] = a; BX[1] = y - 44 * k; BX[2] = b - a; BX[3] = H - BX[1] + 4;
    px.outline(g, NI0, s => { sleeve(s, x, y, h.ex, h.ey, C, R, lit); frame(x, y, h.rot, k, !right); if (h.shape === 'flat') flat(s, T); else grip(s, T); }, { box: BX });
  }

  /* ---- the lantern: red metal, a wire over it, and a small flame behind its glass. Four drawings of the flame, for each way it can burn */
  const LANT = new Map(), LH = 49;
  function lantern(on, i, light) {
    const key = on + ' ' + i + ' ' + light; let s = LANT.get(key); if (s) return s; const k = K, w = R_(30 * k), h = R_((LH + 3) * k), cx = w / 2, R = px.light('red', light), P = px.light('steel', light), fc = PAL.flame.map(col), X = v => R_(cx + v * k), Y = v => R_(1 + v * k);
    s = V6.make(w, h, s => {
      const box = (x0, y0, x1, y1, c) => s.r(X(x0), Y(y0), X(x1) - X(x0), Math.max(1, Y(y1) - Y(y0)), c);
      px.stroke(s, [cx - 9 * k, Y(15), cx - 9 * k, Y(9), cx - 5.4 * k, Y(4), cx, Y(1.6), cx + 5.4 * k, Y(4), cx + 9 * k, Y(9), cx + 9 * k, Y(15)], 1.3 * k, P[2]);
      box(-3, 8, 3, 12, R[1]); box(-3, 8, -1, 12, R[2]);
      px.poly(s, [X(-4), Y(12), X(4), Y(12), X(9), Y(17), X(-9), Y(17)], R[2]); px.poly(s, [X(-4), Y(12), X(-1), Y(12), X(-4), Y(17), X(-9), Y(17)], R[3]); box(-10, 17, 10, 19, R[1]); box(-10, 17, 2, 18, R[3]);
      const gl = on ? [fc[2], fc[3], fc[4]] : [fc[0], fc[0], fc[1]]; px.poly(s, [X(-6), Y(19), X(6), Y(19), X(8.6), Y(24), X(8.6), Y(30), X(6), Y(35), X(-6), Y(35), X(-8.6), Y(30), X(-8.6), Y(24)], gl[0]); px.poly(s, [X(-4), Y(20), X(4), Y(20), X(6), Y(25), X(6), Y(30), X(4), Y(35), X(-4), Y(35), X(-6), Y(30), X(-6), Y(25)], gl[1]);
      const tip = [0, 1.2, -0.8, 0.5][i], up = (on ? 21 : 25) + [0, 1, 0.4, 1.6][i]; px.poly(s, [cx + tip * k, Y(up), cx + 3.4 * k, Y(29), cx + 2.6 * k, Y(34), cx - 2.6 * k, Y(34), cx - 3.4 * k, Y(29)], on ? fc[5] : fc[3]); px.poly(s, [cx + tip * 0.6 * k, Y(up + 4), cx + 1.8 * k, Y(30.5), cx + 1.4 * k, Y(34), cx - 1.4 * k, Y(34), cx - 1.8 * k, Y(30.5)], on ? col(PAL.white) : fc[5]);
      box(-6.6, 22, -5.4, 27, on ? fc[5] : fc[2]);                                                         // a glint on the glass
      box(-11, 19, -9.4, 36, R[2]); box(9.4, 19, 11, 36, R[1]); box(-10, 26, 10, 27, P[1]);
      box(-10, 35, 10, 37, R[1]); px.poly(s, [X(-9), Y(37), X(9), Y(37), X(12), Y(41), X(12), Y(46), X(-12), Y(46), X(-12), Y(41)], R[2]); px.poly(s, [X(3), Y(37), X(9), Y(37), X(12), Y(41), X(12), Y(46), X(6), Y(46), X(6), Y(41)], R[1]); px.poly(s, [X(-9), Y(38), X(-5), Y(38), X(-7.6), Y(41), X(-7.6), Y(45), X(-10.6), Y(45), X(-10.6), Y(41)], R[3]);
      box(-12, 45, 12, 46.4, R[1]); box(-9, 46.4, 9, 48.4, R[0]); box(6, 39.6, 8.4, 42, P[3]);
    });
    s = V6.outlined(s, NI0); s.ax = R_(cx) + 1; s.ay = 2; LANT.set(key, s); return s;
  }
  const flick = () => (V6.motion ? Math.floor(T0 * 9) % 4 : 0);
  /** where the light of the lantern comes from, and the round spot it makes */
  const SPOTL = { x: 0, y: 0, r: 0 };
  function aim(at) {
    const o = SPOTL, b = at === 'door' ? boxOf('door', 'crack') || boxOf('door', 'door') : at === 'window' ? boxOf('window', 'window') : null; let f = null;
    if (b) { o.x = b.x + b.w / 2; o.y = b.y + b.h * (at === 'door' ? 0.56 : 0.6); o.r = at === 'door' ? Math.max(b.w * 0.75, 22 * K) : Math.min(b.w, b.h) * 0.42; f = b; } else { o.x = W / 2 + hx * W * 0.3; o.y = H * 0.42 + hy * H * 0.2; o.r = 46 * K; }
    return f;
  }
  function light(g) {
    if (HB.on <= 0 || HB.y > H) return; const at = walkP >= 1 ? st.spot : walkP <= 0 ? 'middle' : null, on = V.beam > 0.5, x = HB.x, y = HB.y + 28 * K, w = V6.motion ? (flick() & 1) : 0;
    if (on && at && !(mods && mods.dark)) { const b = aim(at); const q = b && at === 'door' ? b : null; cone(g, x, y, SPOTL.x, SPOTL.y, SPOTL.r, 1, 4 * K, null, 7 * K); pool(g, SPOTL.x, SPOTL.y, SPOTL.r, SPOTL.r, 1, 7 * K, q); if (!b) pool(g, SPOTL.x, SPOTL.y, SPOTL.r * 0.62, SPOTL.r * 0.62, 1, 5 * K, q); }
    pool(g, x, y, (on ? 46 : 34) * K + w, (on ? 42 : 31) * K + w, 1, 9 * K, null);
  }
  /* ---- breath in the cold: three soft lumps that grow and thin out, drawn 10 times a second. k 0 .. 1 how thick */
  function puff(g, cx, cy, r, k, seed) {
    const T = UP[1], b = g.buf, x0 = Math.max(0, Math.floor(cx - r * 1.9)), x1 = Math.min(W, Math.ceil(cx + r * 1.9)), y0 = Math.max(0, Math.floor(cy - r * 1.2)), y1 = Math.min(H, Math.ceil(cy + r * 1.2)), a = Math.sin(seed) * 0.3; let lv = 0, lr = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const p = (x - cx) / r, q = (y - cy) / r, m = Math.max(1 - p * p - (q - a * 0.4) * (q - a * 0.4) * 1.5, 0.86 - (p + 0.85) * (p + 0.85) * 1.7 - (q - a) * (q - a) * 2.2, 0.8 - (p - 0.9) * (p - 0.9) * 1.8 - (q + a) * (q + a) * 2.4);
      if (m <= 0 || Math.min(1, m * 2.2) * k <= bay(x, y)) continue; const i = y * W + x, v = b[i]; if (v !== lv) { lv = v; lr = T.get(v); } b[i] = lr;
    }
  }
  let cold = 0, other = -1;
  /** his own, where it is cold: it comes up from below his chin at the door and the window. And one that is not his: it comes over his shoulder, from behind */
  function breath(g) {
    if (cold > 0.05) { const t = V6.motion ? px.at(T0, 10) : 1.1, n = Math.floor(t / 3.9), p = V6.motion ? (t / 3.9 - n) * 3 : 0.45; if (p < 1) { const s = 1 - p; puff(g, W * 0.46 + Math.sin(n * 2.3) * 9 * K + p * 7 * K, H * 0.92 - p * 34 * K, (7 + 20 * Math.sqrt(p)) * K, 0.62 * cold * s, n); } }
    if (other >= 0 && other < 1) { const p = V6.motion ? px.at(other, 17) : 0.45, s = Math.sin(Math.PI * Math.pow(p, 0.55)); for (let i = 0; i < 3; i++) { const q = p * 1.25 - i * 0.12; if (q > 0 && q < 1.1) puff(g, W * (0.05 + 0.3 * q) - i * 5 * K, H * 0.47 + q * 12 * K - i * 7 * K, (13 + 27 * q - i * 4) * K, 0.8 * s * (1 - i * 0.2), i * 2 + 1); } }
  }
  /** his two hands and the lantern, over everything in the room */
  function hands(g) {
    const lit = st.spot === 'window' && walkP > 0.5 ? 'moon' : cur.fire > 0.12 || cur.lamp > 0.3 ? 'fire' : 'moon', side = st.spot === 'door' && walkP > 0.5 ? 1 : st.spot === 'window' && walkP > 0.5 ? -1 : 0;
    const drop = R_(bob * 2.6 * K), near_ = V.beam > 0.5 ? 'beam' : 'fire', hold = HL.shape === 'grip' && st.spot === 'door';      // at the open door the lantern is beside his other hand, and lights both
    if (hold) hand(g, HL, false, lit, 1, near_);
    if (HB.on > 0) {
      const x = R_(HB.x), y = R_(HB.y) + drop, s = lantern(V.beam > 0.5 ? 1 : 0, flick(), near_), k = K, ex = x + 40 * k, ey = Math.max(H + 24 * k, y + 74 * k), T = px.light('skin', near_), C = px.light('cloth', lit), R = px.light('red', lit);
      BX[0] = x - 18 * k; BX[1] = y - 18 * k; BX[2] = 90 * k; BX[3] = H - BX[1] + 2;
      px.outline(g, NI0, q => { sleeve(q, x + 9 * k, y + 5 * k, ex, ey, C, R, -1); }, { box: BX });
      g.spr(s, x, y);
      px.outline(g, NI0, q => { frame(x + 4 * k, y + 4 * k, -0.62, k * 0.92, false); fist(q, T); }, { box: BX });
    }
    if (!hold) hand(g, HL, false, lit, side || 1); hand(g, HR, true, lit, side || -1);
  }
  /* a right hand round the lantern's wire, from the side: four fingers in a row, the thumb over them */
  function fist(s, T) {
    PO(s, [-6, 5, -9, -2, -8, -8, 3, -10, 8, -6, 8, 2, 4, 6], T[2]); PO(s, [2, 6, 8, 1, 8, -5, 5, -8, 4, -2, 0, 5], T[1]);
    for (let i = 0; i < 4; i++) ST(s, [-7.4 + i * 0.4, -7 + i * 3.7, -3 + i * 0.4, -7.4 + i * 3.7], 3.5, i ? T[2] : T[3]);
    for (let i = 0; i < 3; i++) ST(s, [-9 + i * 0.4, -5.2 + i * 3.7, -2 + i * 0.4, -5.6 + i * 3.7], 1, T[0]);
    ST(s, [3, -4, -1, -8.6], 4, T[3]);
  }

  /* ==================================================================== 7. THE TABLET
     Its case is a sprite, made once for a size; the camera's picture is painted in full color, then turned to slate and disturbed; the keys, the clock, the charge,
     and the Wind button are drawn over it, and his hands hold it at both sides. */
  const TB = { key: '', x: 0, y: 0, w: 0, h: 0, sx: 0, sy: 0, sw: 0, sh: 0, kh: 15, side: false, tall: false, keys: [], wind: { x: 0, y: 0, w: 0, h: 0 }, art: null };
  const textW = s => (V6.font && V6.font.measure ? Math.ceil(V6.font.measure(s, {})) : s.length * 6), word = () => (N.words && typeof N.words.wind === 'string' && N.words.wind) || 'Wind';
  function tablet() {
    const a = px.area || (full.w = W, full.h = H, full), b = TB, key = a.x + ' ' + a.y + ' ' + a.w + ' ' + a.h + ' ' + W + ' ' + H + ' ' + !!V6.font; if (b.key === key) return b; b.key = key; b.art = null;
    const tall = b.tall = a.h > a.w * 1.15, bar = tall ? 33 : 24, ids = px.camList, ks = ids.map((k, i) => b.keys[i] || (b.keys[i] = { id: k, x: 0, y: 0, w: 0, h: 0 })); b.side = !tall && a.h < 150 && a.w > a.h * 1.9;
    if (b.side) {                                 // a phone on its side: the picture as high as it goes, and the five keys in a column beside it
      let c = 0; for (const k of ids) c = Math.max(c, textW(px.camNames[k]) + 11); b.h = a.h - 2; b.sh = b.h - 22; b.sw = Math.min(R_(b.sh * 1.62), a.w - 72 - c); b.w = (b.sw + c + 22) & ~1; b.x = a.x + ((a.w - b.w) >> 1); b.y = a.y + 1; b.sx = b.x + 8; b.sy = b.y + 15; b.kh = Math.floor((b.h - 16) / 5) - 3;
      ks.forEach((q, i) => { q.x = b.sx + b.sw + 6; q.w = c; q.h = b.kh; q.y = b.sy + i * (b.kh + 3); });
    } else {
      b.kh = tall ? 23 : 15; b.w = Math.min(a.w - (tall ? 12 : 58), R_((a.h - 10) * 1.5), Math.max(380, R_(W * 0.6))) & ~1; b.h = tall ? Math.min(a.h - 60, R_(b.w * 1.18)) : Math.min(a.h - 8, R_(b.w * 0.74)); b.x = a.x + ((a.w - b.w) >> 1); b.y = a.y + ((a.h - b.h) >> 1);
      b.sx = b.x + 8; b.sy = b.y + 15; b.sw = b.w - 16; b.sh = b.h - 15 - bar; let n = 0, x; const ws = ids.map(k => { const v = textW(px.camNames[k]) + 9; n += v; return v; }), gap = Math.max(2, Math.min(7, Math.floor((b.sw - n) / 4))), more = Math.max(0, Math.min(14, Math.floor((b.sw - n - gap * 4) / 5))); n += more * 5; x = b.x + R_((b.w - n - gap * 4) / 2);
      ks.forEach((q, i) => { q.x = x; q.y = b.y + b.h - b.kh - 5; q.w = ws[i] + more; q.h = b.kh; x += q.w + gap; });
    }
    const w = b.wind; w.h = tall ? 24 : b.side ? 22 : 18; w.w = textW(word()) + (tall || b.side ? 26 : 22); w.x = b.sx + b.sw - w.w - 4; w.y = b.sy + b.sh - w.h - 4;
    if (px.cams && px.cams.free) { const f = px.cams.free('cabin', b.sw, b.sh); if (f) { w.x = clamp(b.sx + R_(f.x + (f.w - w.w) / 2), b.sx + 3, b.sx + b.sw - w.w - 3); w.y = clamp(b.sy + R_(f.y + (f.h - w.h) / 2), b.sy + 3, b.sy + b.sh - w.h - 3); } }
    return b;
  }
  const S_ = i => col(sl[i]);
  function caseArt(b) {
    if (b.art) return b.art; const w = b.w, h = b.h; b.art = V6.make(w, h, s => {
      s.rr(0, 0, w, h, NI0); s.rr(1, 1, w - 2, h - 2, S_(1)); s.hl(3, 1, w - 6, S_(3)); s.vl(1, 3, h - 6, S_(3)); s.hl(3, h - 2, w - 6, S_(0)); s.vl(w - 2, 3, h - 6, S_(0));
      for (const [x, y] of [[0, 0], [w - 13, 0], [0, h - 13], [w - 13, h - 13]]) { const l = x ? 1 : 0, t = y ? 1 : 0; s.rr(x, y, 13, 13, NI0); s.rr(x + 1, y + 1, 11, 11, S_(2)); s.r(x + (l ? 0 : 6), y + (t ? 0 : 6), 7, 7, S_(1)); if (!t) s.hl(x + 3, y + 1, 7, S_(4)); }      // rubber at the corners
      s.r(w >> 1, 5, 2, 2, NI0); s.p(w >> 1, 5, S_(5));                                                                     // its own little camera
      s.r(b.sx - b.x - 1, b.sy - b.y - 1, b.sw + 2, b.sh + 2, NI0); s.hl(b.sx - b.x, b.sy - b.y + b.sh + 1, b.sw, S_(3));
      /* white hockey tape round one side, two turns of it, the end coming loose */
      if (!b.side) { const y = R_(h * 0.3), P7 = col(pl[6]), P6 = col(pl[5]), P5 = col(pl[4]); s.r(1, y, 6, 15, P6); s.r(1, y, 6, 6, P7); s.hl(1, y + 7, 6, P5); s.hl(1, y + 14, 6, P5); s.p(6, y + 3, P5); s.p(6, y + 11, P5); s.r(2, y + 15, 3, 2, P6); }
    }); return b.art;
  }
  let camC = null, camS = null, camT = -1;
  const LUM = new Uint8Array(256), SLP = new Uint32Array(10); { const L = sl.map(h => { const v = col(h); return 0.299 * (v & 255) + 0.587 * (v >>> 8 & 255) + 0.114 * (v >>> 16 & 255); }); for (let i = 0; i < 256; i++) { let k = 0; for (let j = 1; j < 10; j++) if (Math.abs(L[j] - i) < Math.abs(L[k] - i)) k = j; LUM[i] = k; } sl.forEach((h, i) => { SLP[i] = col(h); }); }
  let NZ = 12345; const rnd = () => (NZ = (Math.imul(NZ, 1664525) + 1013904223) >>> 0) >>> 16;
  /** slate(from, to, { noise 0 .. 1, tear 0 .. 1, seed }): the tablet's look. Every color becomes the slate tone as light as it is, every third line is a step darker */
  px.slate = function (a, d, o) {
    const w = d.W, h = d.H, s = a.buf, q = d.buf, tear = (o && o.tear) || 0, nz = Math.min(65535, ((o && o.noise) || 0) * 65536) | 0, roll = o && o.roll !== undefined ? o.roll : -99; NZ = ((o && o.seed) || 1) * 2654435 >>> 0;
    let band = 0, sh = 0, st_ = 0;
    for (let y = 0; y < h; y++) {
      if (band-- <= 0) { band = 2 + rnd() % 13; sh = tear > 0 && rnd() % 100 < 74 * tear ? ((rnd() % 31) - 15) * Math.ceil(tear * w / 180) : 0; st_ = tear > 0.35 && rnd() % 100 < 34 * tear ? 1 : 0; }
      const line = y % 3 === 2 ? 1 : 0, up = y >= roll && y < roll + 3 ? 1 : 0, r = y * w; let last = 0, li = 0;
      for (let x = 0; x < w; x++) {
        let e = x + sh; if (e < 0) e += w; else if (e >= w) e -= w; const v = s[r + e]; if (v !== last) { last = v; li = LUM[((v & 255) * 77 + (v >>> 8 & 255) * 150 + (v >>> 16 & 255) * 29) >> 8]; }
        let i = li - line + up; const n = nz || st_ ? rnd() : 65535; if (st_ && n < 30000) i = n & 7; else if (n < nz) i += n & 1 ? 2 : -2; q[r + x] = SLP[i < 0 ? 0 : i > 9 ? 9 : i];
      }
    }
    return d;
  };
  const SLO = { noise: 0, tear: 0, seed: 1, roll: -99 };
  /** shoot(camera, surface): one of the five live pictures in the tablet's look, for a menu or a test */
  px.shoot = function (id, s, tear) {
    const w = s.W, h = s.H, out = id === 'pond' || id === 'path' || id === 'roof'; if (!camC || camC.W !== w || camC.H !== h) camC = V6.make(w, h, () => {});
    fill(CV, w, h); CV.cam = id; who(CV, id); const c = px.cams; if (c && c.draw) c.draw(id, camC, 0, 0, w, h, CV); else plainCam(id, camC, w, h, CV);
    SLO.noise = V6.motion ? 0.012 + 0.03 * cur.storm * (out ? 1 : 0.3) + (st.charge < 0.2 ? 0.03 : 0) + 0.1 * (tear || 0) : 0.006; SLO.tear = V6.motion ? tear || 0 : 0; SLO.seed = V6.motion ? 1 + ++noiseN % 997 : 1; SLO.roll = V6.motion ? Math.floor(T0 * 26 % (h * 2.4)) : -99; return px.slate(camC, s, SLO);
  };
  /* the small wing key of the winding motor, in four drawings as it turns */
  const KEYS = [['##...##', '#.#.#.#', '##...##', '...#...', '...#...'], ['.##.##.', '.#.#.#.', '.##.##.', '...#...', '...#...'], ['..###..', '..#.#..', '..###..', '...#...', '...#...'], ['.##.##.', '.#.#.#.', '.##.##.', '...#...', '...#...']];
  function windKey(g) {
    const q = tablet().wind, on = st.wind ? 1 : 0, off = st.loose || st.swing === null, y = q.y + on, h = q.h - on, F2 = PAL.flame, wd_ = clamp(cur.wound, 0, 1), low = wd_ < 0.34 && !off;
    g.rr(q.x - 1, q.y - 1, q.w + 2, q.h + 3, NI0); if (!on) g.rr(q.x, q.y + 1, q.w, q.h, S_(1)); g.rr(q.x, y, q.w, h - 1, on ? F2[3] : S_(2)); g.hl(q.x + 1, y, q.w - 2, on ? F2[4] : S_(off ? 2 : 4));
    const ty = y + ((h - 5 - 9) >> 1) + 1, k = KEYS[on && V6.motion ? Math.floor(T0 * 10) % 4 : 0], c = on ? col(PAL.ink) : S_(off ? 3 : 7), tw = textW(word()), x0 = q.x + ((q.w - tw - 10) >> 1); for (let r = 0; r < 5; r++) for (let i = 0; i < 7; i++) if (k[r][i] === '#') g.p(x0 + i, ty + 2 + r, c);
    g.text(word(), x0 + 10, ty, c);
    const n = Math.floor((q.w - 6) / 4), x1 = q.x + ((q.w - n * 4 + 1) >> 1), y1 = y + h - 5, f = off ? 0 : Math.ceil(wd_ * n - 0.001); for (let i = 0; i < n; i++) g.r(x1 + i * 4, y1, 3, 2, i < f ? (on ? PAL.ink : low ? F2[2] : S_(7)) : on ? F2[2] : S_(0));
  }
  /* a hand at the right side of the case (the left one is the same, turned round): the palm behind the edge, the thumb on the front */
  function holder(s, T, press) {
    PO(s, [-2, -13, 4, -16, 10, -11, 13, 0, 12, 12, 7, 19, -2, 17], T[2]); PO(s, [8, -12, 10.4, -10.6, 13, 0, 12, 12, 7, 19, 3, 18.4, 8, 10, 9, -2], T[1]);
    ST(s, [0, -8, 0, 15], 1.6, T[3]); ST(s, [3, 13, 6, 6, 6.4, -2], 1, T[1]); ST(s, [9.6, -4, 12.4, -4.6], 1, T[0]); ST(s, [10, 3, 12.8, 2.6], 1, T[0]); ST(s, [9.4, 9.6, 12, 9.8], 1, T[0]);
    if (press) { ST(s, [6, -1, -2, -5, -press, -4.6], 6, T[2]); ST(s, [3, -4.4, -2, -7, 1 - press, -6.6], 1.6, T[3]); ST(s, [-press, -5.4, -press - 1.6, -5], 2, T[4]); ST(s, [1, -1, -4, -2], 1, T[1]); return; }
    ST(s, [7, -1, 0, -10, -3.4, -18], 6.4, T[2]); ST(s, [3, -8.6, -1.6, -14, -4.6, -19.4], 1.6, T[3]); ST(s, [-3, -18.6, -3.8, -20.6], 2.2, T[4]); ST(s, [-1, -10, 1.6, -11], 1, T[1]);
  }
  function holdHands(g, b, dy) {
    const T = px.light('skin', 'moon'), C = px.light('cloth', 'moon'), R = px.light('red', 'moon'), k = K, y1 = b.y + dy + R_(b.h * 0.62), wx = b.x + b.w - b.wind.x - b.wind.w, press = st.wind && st.cam === 'cabin' && rise >= 1 && !b.side && wx < 26 * k, y2 = press ? b.wind.y + R_(b.wind.h / 2 + 4 * k) : y1;
    for (let i = 0; i < 2; i++) {
      const r = i === 1, x = r ? b.x + b.w - 1 : b.x + 1, y = r ? y2 : y1, s1 = r ? 1 : -1, ex = x + s1 * 26 * k, ey = Math.max(H + 30 * k, y + 76 * k), bx = r ? x - 24 * k : x - 46 * k;
      BX[0] = bx; BX[1] = y - 26 * k; BX[2] = 70 * k; BX[3] = H - BX[1] + 4; if (BX[1] >= H) continue;
      px.outline(g, NI0, s => { sleeve(s, x + s1 * 6 * k, y + 14 * k, ex, ey, C, R, -s1); frame(x, y, 0, k, !r); holder(s, T, r && press ? (wx - 2) / k : 0); }, { box: BX });
    }
  }
  function drawTablet(g) {
    const P = PAL, b = tablet(), e = 1 - Math.pow(1 - rise, 3), on = rise >= 1 && st.tablet, dy = on ? 0 : R_((1 - e) * (H - b.y + 6)), dead = st.dead || st.charge <= 0; g.blit(caseArt(b), b.x, b.y + dy);
    if (!on) { g.r(b.sx, b.sy + dy, b.sw, b.sh, S_(0)); for (const q of b.keys) g.rr(q.x, q.y + dy, q.w, q.h, NI0); holdHands(g, b, dy); return; }
    if (dead) { g.r(b.sx, b.sy, b.sw, b.sh, S_(0)); const x = b.sx + (b.sw >> 1) - 13, y = b.sy + (b.sh >> 1) - 7; if (!V6.motion || (T0 % 1.4) < 0.9) { g.box(x, y, 25, 13, P.flame[1]); g.r(x + 25, y + 4, 2, 5, P.flame[1]); g.r(x + 2, y + 2, 2, 9, P.flame[1]); } camWas = ''; }
    else {
      if (!camS || camS.W !== b.sw || camS.H !== b.sh) { camS = V6.make(b.sw, b.sh, () => {}); camT = -1; } if (camWas !== st.cam) { camWas = st.cam; if (V6.motion) jump = 1; camT = -1; }
      const n = V6.motion ? Math.floor(T0 * 12) : camT < 0 ? 0 : camT + (++camAge % 6 ? 0 : 1); if (n !== camT) { camT = n; px.shoot(st.cam, camS, jump); } g.blit(camS, b.sx, b.sy);
      if (st.cam === 'cabin') windKey(g);
    }
    for (let i = 0; i < 4; i++) g.p(b.sx + (i & 1 ? b.sw - 1 : 0), b.sy + (i & 2 ? b.sh - 1 : 0), NI0);
    /* the clock and the charge over the screen */
    const ty = b.y + 4, lit = dead ? S_(4) : S_(7), t = st.clock + (st.hour < 0 ? ' p.m.' : ' a.m.'); g.text(t, b.sx + 6, ty, lit); const n = 10, cw = n * 3 + 3, cx = b.sx + b.sw - cw - 9, c = clamp(st.charge, 0, 1), low = c < 0.25, fl2 = Math.ceil(c * n - 0.001); g.box(cx, ty, cw, 9, lit); g.r(cx + cw, ty + 2, 2, 5, lit); for (let i = 0; i < fl2; i++) if (!(low && V6.motion && (T0 % 0.5) < 0.25 && !dead)) g.r(cx + 2 + i * 3, ty + 2, 2, 5, low ? P.flame[2] : lit);
    /* five keys */
    for (const q of b.keys) { const me = q.id === st.cam && !dead, dn = me ? 1 : 0; g.rr(q.x, q.y, q.w, q.h + 1, NI0); if (!me) g.rr(q.x, q.y + 1, q.w, q.h - 1, S_(0)); g.rr(q.x, q.y + dn, q.w, q.h - 1 - dn, me ? P.flame[3] : S_(2)); g.hl(q.x + 1, q.y + dn, q.w - 2, me ? P.flame[4] : S_(3)); g.text(px.camNames[q.id], q.x + (q.w >> 1), q.y + ((q.h - 9) >> 1) + dn, me ? P.ink : dead ? S_(4) : S_(7), { align: 'center' }); }
    holdHands(g, b, 0);
  }

  /* ==================================================================== 8. THE WHOLE PICTURE */
  let bufR = null, tabT = -1, warm = 0, warmN = 0;
  /** a painting takes 30 to 50 ms the first time. So each is made before it is wanted: in the dark (midnight, and after a loss) one with every frame, where nobody
      can see it; without a dark before it (the title, a new size) one every quarter second, while he stands still in the middle */
  const FIRST = ['middle', 'door', 'window', 'fire'].concat(px.camList);
  function ahead(unseen) {
    if (warm >= FIRST.length || !unseen && (walkP > 0 || rise > 0 || ++warmN % 15)) return; const id = FIRST[warm++];
    if (id === 'middle' || POSE[id]) { bufB = surf(bufB); paint(id, bufB, V); } else { const b = tablet(), s = px.scratch(b.sw, b.sh); px.shoot(id, s); px.free(s); }
  }
  /** draw(g): what he sees. true when there is a picture */
  function picture(g) {
    if (!built) return false; if (g.W !== W || g.H !== H) size(g.W, g.H);
    const dark = clamp(st.dark, 0, 1); fill(V, W, H); if (dark >= 1) { ahead(true); g.clear(NI0); return true; }
    if (rise > 0) {                               // the tablet is the bright thing now: the room behind it is darker, and painted only a few times a second
      const n = Math.floor(T0 * 8), k = rise * 0.56; bufR = surf(bufR); if (n !== tabT || rise < 1 || !V6.motion) { tabT = n; room(bufR); darken(bufR, k); } g.buf.set(bufR.buf); hands(g); drawTablet(g);
    } else { tabT = -1; room(g); light(g); breath(g); hands(g); }
    if (dark > 0) darken(g, dark); ahead(false); return true;
  }
  /** draw(g): the whole picture, for the game. draw(id, g, o): one figure, for the paintings (it stands in section 1) */
  const oneFigure = px.draw; px.draw = (a, g, o) => (typeof a === 'string' ? oneFigure(a, g, o) : picture(a));

  /* ==================================================================== 9. BEING CAUGHT, THE PORTRAITS, THE BUTTONS */
  const SILENT = 0.25, BLACK = 0.4;
  /** scare(id, { from, sound, onend }): a quarter second of dark and nothing, the figure's own frames with its scream, then black. step(dt) is false when it is over */
  px.scare = function (id, o) {
    o = o || {}; const d = px.defs[id], sc = (d && d.scare) || { secs: 1, frame: (g, u, t, w, h) => lunge(id, g, u, t, w, h) }, secs = sc.secs || 1, still = !V6.motion; let t = 0, played = false, back = null;
    st.tablet = 0; rise = 0; st.use = null; st.beam = 0; for (const h of [HL, HR, HB]) h.on = 0; if (o.sound !== false && N.quiet) try { N.quiet(0.04); } catch (err) { /* it may not be there yet */ }
    /* the dark room behind it. At the fire it is darker: the two pale stones would float beside the figure there */
    const dim = () => { back = V6.make(W, H, () => {}); const had = IDS.map(q => F[q].hide), f = cur.fire, m = st.mask; IDS.forEach(q => { F[q].hide = true; }); cur.fire = Math.min(f, 0.12); st.mask = false; fill(V, W, H); const at = walkP >= 0.5 && POSE[st.spot] ? st.spot : 'middle'; paint(at, back, V); darken(back, at === 'fire' ? 0.88 : 0.5); IDS.forEach((q, i) => { F[q].hide = had[i]; }); cur.fire = f; st.mask = m; };
    const R = {
      over: false, id, get dark() { return t < SILENT || t >= SILENT + secs; },
      step(dt) { if (R.over) return false; t += dt; if (V6.motion) T0 += dt; if (t >= SILENT && !played) { played = true; if (o.sound !== false && V6.sound) { const s = [].concat(sc.scream || (d && d.scream) || ['night.scream.' + id, { secs }]); V6.sound.play(s[0], s[1]); } } return t >= SILENT + secs + BLACK ? R.end() : true; },
      draw(g) {
        if (g.W !== W || g.H !== H) { size(g.W, g.H); back = null; } if (!back && W) dim(); const a = t - SILENT; if (a >= secs || !back) { g.clear(NI0); return true; }
        g.buf.set(back.buf); if (a < 0) { darken(g, 0.45 + 0.4 * clamp(t / 0.1, 0, 1)); return true; } sc.frame(g, still ? (sc.still === undefined ? 0.6 : sc.still) : clamp(a / secs, 0, 1), still ? 0 : a, W, H); return true;
      },
      end() { if (R.over) return false; R.over = true; if (o.onend) o.onend(); return false; }
    };
    return R;
  };
  const PT = {};
  /** portrait(id, surface, { v, dt, i }): one of the four, looking back at you. v 0: asleep */
  px.portrait = function (id, s, o) { const p = PT[id] || (PT[id] = { t: IDS.indexOf(id) * 1.7 }), d = px.defs[id], v = (o && o.v) || 0; if (V6.motion && o && o.dt) p.t += o.dt; s.clear(S_(0)); if (d && d.portrait) d.portrait(s, s.W, s.H, p.t, v); else standIn(id, s, { x: s.W / 2, y: s.H * 1.35, h: s.H * 1.25, light: v ? 'moon' : 'dark' }); return true; };

  /** boxes(place): where things are right now, in art pixels, for real buttons. Without a place: where he is. 'lantern', 'tablet' */
  px.boxes = function (place) {
    const o = {}; if (!W) return o;
    if (place === 'lantern') { if (HB.on > 0 && HB.want) o.lantern = { x: R_(HB.x - 13 * K), y: R_(HB.y - 6 * K), w: R_(27 * K), h: R_((LH + 8) * K) }; return o; }
    if (place === 'tablet') {
      const b = tablet(); o.screen = { x: b.sx, y: b.sy, w: b.sw, h: b.sh }; o.case = { x: b.x, y: b.y, w: b.w, h: b.h }; for (const q of b.keys) o[q.id] = b.side ? { x: q.x - 2, y: q.y - 1, w: q.w + 8, h: q.h + 2 } : { x: q.x - 1, y: b.sy + b.sh, w: q.w + 2, h: Math.min(H, b.y + b.h + 4) - b.sy - b.sh };
      if (st.cam === 'cabin' && !st.dead) { const w = b.wind; o.wind = { x: w.x - 2, y: w.y - 3, w: w.w + 5, h: w.h + 6 }; } return o;
    }
    const at = place || (walkP >= 1 ? st.spot : 'middle'), q = px.room && px.room.boxes ? px.room.boxes(at, V) : plainBoxes(at); for (const k in q) if (q[k]) o[k] = q[k]; if (at === 'middle') { const l = px.boxes('lantern').lantern; if (l) o.lantern = l; } return o;
  };
  px.dawn = u => { st.dawn = clamp(u, 0, 1); return px; }; px.star = n => { st.stars = clamp(n | 0, 0, 5); return px; };
  Object.defineProperty(px, 'rise', { get: () => rise }); px.tones = { darken, pool, cone, down: down1, up: up1 }; px.spot = () => (walkP >= 1 ? st.spot : walkP <= 0 ? 'middle' : null);

  /* ==================================================================== 10. PLAIN STAND-INS, until the other files are there (and for tests without them) */
  const plainBoxes = p => { const B = (x, y, w, h) => ({ x: R_(W * x), y: R_(H * y), w: R_(W * w), h: R_(H * h) }), s = hx * 0.22; if (p === 'middle') { const o = { fire: B(0.38 - s, 0.46, 0.24, 0.3), clock: B(0.3 - s, 0.33, 0.07, 0.07) }; if (hx < -0.4) o.door = B(-0.14 - s, 0.2, 0.2, 0.6); if (hx > 0.4) o.window = B(0.9 - s, 0.24, 0.22, 0.34); return o; } return p === 'door' ? { door: B(0.3, 0.06, 0.4, 0.8), handle: B(0.62, 0.48, 0.05, 0.08), crack: { x: R_(W * 0.7 - W * 0.24 * cur.crack), y: R_(H * 0.06), w: R_(W * 0.24 * cur.crack), h: R_(H * 0.8) } } : p === 'window' ? { window: B(0.27, 0.14, 0.46, 0.56) } : { fire: B(0.26, 0.26, 0.48, 0.5), clock: B(0.12, 0.04, 0.14, 0.12) }; };
  const plainMarks = u => { const a = u === 'door' ? [[0.42, 0.44], [0.58, 0.44]] : u === 'shutters' ? [[0.46, 0.5], [0.54, 0.5]] : [[0.42, 0.62], [0.58, 0.62]]; return a.map(p => [W * p[0], H * p[1]]); };
  const wall = g => { g.clear(wd[0]); for (let x = 0; x < W; x += 24 * K) g.vl(x, 0, H, pl[0]); g.r(0, H * 0.82, W, H, pl[1]); }, rect = (g, b, c, d) => { if (!b) return; g.r(b.x - 2, b.y - 2, b.w + 4, b.h + 4, d || NI0); g.r(b.x, b.y, b.w, b.h, c); };
  const plain = {
    middle(g, v) { wall(g); const b = plainBoxes('middle'); rect(g, { x: b.fire.x - 20, y: 0, w: b.fire.w + 40, h: H * 0.8 }, sl[2]); rect(g, b.fire, pl[0]); const h = b.fire.h * v.fire; g.r(b.fire.x + b.fire.w * 0.25, b.fire.y + b.fire.h - h, b.fire.w * 0.5, h, fl[2]); rect(g, b.clock, sl[0]); g.text(v.clock, b.clock.x + b.clock.w / 2, b.clock.y + 4, fl[3], { align: 'center' }); if (b.door) rect(g, b.door, wd[2]); if (b.window) rect(g, b.window, ld[4], wd[3]); for (const f of v.figs) px.draw(f.id, g, Object.assign({}, f, { x: f.place === 'after' ? W * 0.72 : b.window ? b.window.x + 20 : -99, y: f.place === 'after' ? H * 0.84 : H * 0.5, h: f.place === 'after' ? H * 0.5 : H * 0.2 })); },
    door(g, v) { wall(g); const b = plainBoxes('door'); rect(g, b.door, wd[2]); if (b.crack.w > 2) { rect(g, b.crack, v.lit ? sl[5] : sl[1]); g.push(0, 0, [b.crack.x, b.crack.y, b.crack.w, b.crack.h]); for (const f of v.figs) px.draw(f.id, g, Object.assign({}, f, { x: b.crack.x + b.crack.w / 2, y: b.crack.y + b.crack.h * (f.place === 'face' ? 1 : 0.8), h: b.crack.h * (f.place === 'face' ? 1 : 0.3 + 0.3 * f.u) })); g.pop(); } rect(g, b.handle, sl[4]); if (v.feet > 0.5) { g.r(b.door.x + 20, b.door.y + b.door.h, b.door.w - 40, 3, sl[6]); g.r(b.door.x + 60, b.door.y + b.door.h, 10, 3, NI0); g.r(b.door.x + 90, b.door.y + b.door.h, 10, 3, NI0); } },
    window(g, v) { wall(g); const b = plainBoxes('window').window; rect(g, b, v.lit ? sl[3] : ld[4], wd[3]); g.ell(b.x + b.w * 0.7, b.y + b.h * 0.25, 9 * K, 9 * K, sl[8]); g.push(0, 0, [b.x, b.y, b.w, b.h]); for (const f of v.figs) px.draw(f.id, g, Object.assign({}, f, { x: b.x + b.w / 2, y: b.y + b.h * (f.place === 'glass' ? 1.1 : 0.9), h: b.h * (f.place === 'glass' ? 1 : f.place === 'snow' ? 0.5 : 0.25) })); g.pop(); const w = b.w / 2 * v.shutters; if (w > 1) { rect(g, { x: b.x, y: b.y, w, h: b.h }, wd[1]); rect(g, { x: b.x + b.w - w, y: b.y, w, h: b.h }, wd[1]); } },
    fire(g, v) { g.clear(sl[1]); const b = plainBoxes('fire'); rect(g, b.fire, pl[0]); const h = b.fire.h * v.fire * 0.9; g.r(b.fire.x + b.fire.w * 0.3, b.fire.y + b.fire.h - h, b.fire.w * 0.4, h, fl[2]); for (const f of v.figs) px.draw(f.id, g, Object.assign({}, f, { x: W / 2, y: b.fire.y + b.fire.h * f.u, h: b.fire.h * 0.6 })); rect(g, b.clock, sl[0]); g.text(v.clock, b.clock.x + b.clock.w / 2, b.clock.y + 6, fl[3], { align: 'center' }); }
  };
  function plainCam(id, g, w, h, v) { g.clear(sl[2]); g.r(0, h * 0.6, w, h, sl[4]); v.figs.forEach((f, i) => px.draw(f.id, g, Object.assign({}, f, { x: w * (0.3 + 0.2 * i), y: h * 0.8, h: h * 0.5 }))); if (id === 'cabin') { g.r(w * 0.5, h * 0.4, 12, 24, sl[1]); if (v.swing !== null) g.line(w * 0.5 + 6, h * 0.4 + 20, w * 0.5 + 6 + v.swing * 12, h * 0.4 - 6, sl[9]); } }
  function lunge(id, g, u, t, w, h) { const k = clamp(u / 0.35, 0, 1), s = lerp(h * 0.5, h * 2.6, k * k), q = Math.floor(t * 30); oneFigure(id, g, { place: 'after', x: w / 2 + ((q * 7) % 5 - 2) * k * 3, y: h * 0.8 + s * 0.4 * k, h: s, t, light: 'beam' }); }
})();
