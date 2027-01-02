'use strict';
/* v6 · night-px-room.js: the cabin at night, from inside, drawn by hand (rounds eleven and twelve). V6.night.px.room
   Four paintings for night-px.js: the middle, wide enough to turn the head over, and three close ones, the door, the window, and the fire.
   They know no rules. v says what the night looks like (night-px.js, part 2 of its header); they paint it.

   ==== 1. THE CALLS
     room.build(W, H)          a new size: every painting is made anew when it's first asked for. ahead() in night-px.js asks for all of them before they are wanted
     room.middle(g, v)         the whole room, seen from its middle: the fire ahead, the door at the left, the window at the right. v.head turns it
     room.door(g, v) · room.window(g, v) · room.fire(g, v)
     room.ground(g, v, o)      the floor under his feet on a run, when he looks down: o = { y0, d, side, sway, lift, far, away }
     room.boxes(place, v)      { name: { x, y, w, h } } in the picture as it is now.   middle: door, window, fire, clock, nose (all of the plush bear; what is in the picture, cut at its edge)
                               door: door (its leaf), handle, light (the opening)     window: window, light (the glass)     fire: fire, basket, bellows
     room.stand(id, place, v)  { x, y, h } where a figure stands in the picture of its place
     The log on its way into the fire and the bellows at work belong to the painting. Nobody's hands are ever seen.

   ==== 2. HOW A PAINTING IS MADE
     A painting isn't a picture but a plate: every pixel holds what it is made of (a ramp of up to 16 tones), how pale it is there (its base), how
     far the fire's light has to go to reach it, and which cold light can fall on it (the morning outside, the alarm clock's on what sits beside it). By night there is no moon: what is outside is black until a flashlight finds it.
     So a plate is painted once for a size, and lit again for every frame: tone = base + light. Stones and boards carry one number each, so they
     change their tone one by one as the fire goes down, like a palette that is cycled by hand. No pixel is ever blended.
     What moves (flames, digits, snow, the leaf of the door, the shutters) is painted over it, on the frame rates of the rest of the site.

   Metres, seen from the middle of the room: x to the right, y up from the floor, z ahead. The same numbers for every size of the picture. */
(function () {
  const V6 = window.V6 = window.V6 || {}, N = V6.night = V6.night || {};
  const px = N.px = N.px || {}, room = px.room = px.room || {};
  const col = V6.col, PAL = V6.PAL, bay = V6.bay, hash = V6.hash;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, R = Math.round, FL0 = Math.floor;
  const PL = PAL.plum, SL = PAL.slate, FL = PAL.flame, WD = PAL.wood, SK = PAL.skin, HR = PAL.hair, GR = PAL.groton, TP = PAL.topic, NI = PAL.ladder.night, DU = PAL.ladder.dusk;
  const K0 = NI[0], S0 = SL[0], DEEP = PAL.deep, INK = PAL.ink, ROSE = '#a8707e', MAUVE = '#7a5a6a';     // the hut's two steps between plum and rose (palette.js, sky.night.light)

  /* ==================================================================== 1. RAMPS
     [in the fire's light, in cold light], dark to light. The base of a pixel and the light on it are added up, and that is the step it takes. */
  const twice = a => [a, [a[0]].concat(a.slice(2, 9))];      // a color keeps a step more of itself in the dark, or by night it'd be gray like the rest
  const RAMPS = {
    line:  [[K0, K0, K0, DEEP, DEEP, INK, INK, INK, INK], [K0, K0, K0, S0, S0, DEEP, DEEP, INK]],
    wall:  [[K0, S0, DEEP, WD[0], WD[1], WD[2], WD[3], WD[4], SK[1], DU[5]], [K0, S0, NI[2], SL[1], HR[1], HR[2], HR[3], SL[5], SL[6]]],
    floor: [[K0, S0, DEEP, WD[0], WD[1], WD[2], WD[3], WD[4], SK[1], DU[5], DU[6]], [K0, S0, NI[2], SL[1], SL[2], SL[3], SL[4], SL[5], SL[6], SL[7]]],
    beam:  [[K0, DEEP, WD[0], WD[1], WD[2], WD[3], WD[4], SK[1], DU[5], DU[6]], [K0, S0, NI[2], SL[1], HR[1], HR[2], PL[3], SL[5], SL[6], SL[7]]],
    stone: [[K0, S0, SL[1], PL[2], PL[3], MAUVE, PL[4], ROSE, PL[5], DU[5], PL[6], DU[6], FL[5]], [K0, S0, SL[1], SL[2], SL[3], SL[4], SL[5], SL[6], SL[7], SL[8]]],
    slate: [[K0, S0, SL[1], SL[2], PL[2], PL[3], MAUVE, PL[4], ROSE, PL[5], DU[5], PL[6]], [K0, S0, NI[2], SL[1], SL[2], SL[3], SL[4], SL[5], SL[6]]],
    brick: [[K0, DEEP, INK, PAL.flameDeep, GR[0], FL[0], FL[0], FL[1]], [K0, K0, S0, SL[1], SL[2], SL[3]]],
    brass: [[K0, DEEP, WD[0], WD[1], WD[2], WD[3], SK[1], DU[5], FL[4], FL[5]], [K0, S0, SL[1], SL[2], SL[3], PL[4], SL[6]]],
    pale:  [[SL[2], PL[3], PL[4], PL[5], PL[6], PL[7], FL[5]], [SL[2], SL[4], SL[5], SL[6], SL[7], SL[8], SL[9]]],
    white: [[K0, S0, SL[1], PL[2], PL[3], PL[4], PL[5], PL[6], PL[7], FL[5]], [K0, S0, SL[1], SL[2], SL[3], SL[4], SL[5], SL[6], SL[7], SL[8], SL[9]]],
    red:   [[K0, DEEP, PAL.flameDeep, GR[0], GR[1], GR[2], GR[3], GR[4], FL[3], FL[4]], [K0, S0, PL[0], PAL.flameDeep, GR[0], TP.shared[0], GR[1], TP.shared[1], TP.shared[2]]],
    blue:  [[K0, S0, SL[1], TP.rink[0], TP.rink[0], TP.rink[1], TP.rink[2]], [K0, S0, SL[1], TP.rink[0], TP.rink[0], TP.rink[1], TP.rink[2]]],
    cloth: [[K0, S0, DEEP, INK, PL[2], PL[3], PL[4], ROSE, PL[5]], [K0, S0, NI[2], SL[1], HR[1], HR[2], HR[3], SL[5]]],
    iron:  [[K0, S0, SL[1], SL[2], PL[2], PL[3], PL[4], PL[5], DU[5], FL[4], FL[5]], [K0, S0, SL[1], SL[2], SL[3], SL[4], SL[5], SL[6], SL[7], SL[8], SL[9]]],
    snow:  [[K0, NI[2], SL[1], PL[2], PL[3], PL[4], PL[5], PL[6], PL[7], FL[5], FL[5]], [K0, NI[1], NI[2], NI[4], SL[1], SL[2], SL[3], SL[5], SL[6], SL[7], SL[8]]],
    fir:   [[K0, K0, S0, DEEP, INK, WD[0], PL[2], PL[3], PL[4]], [K0, K0, S0, DEEP, SL[1], SL[2], SL[3], SL[5]]],
    /* what has a color of its own in here: book covers, jars, cloth, and paper of different ages */
    teal:  twice([K0, DEEP, '#08262a', TP.research[0], '#085c55', TP.research[1], '#30967f', TP.research[2], '#7fcbb4', TP.research[3]]),
    green: twice([K0, DEEP, '#0e2417', TP.build[0], '#245f2d', TP.build[1], '#569c52', TP.build[2], '#9ccc8c', TP.build[3]]),
    violet: twice([K0, DEEP, '#211633', TP.music[0], '#573278', TP.music[1], '#8b60b1', TP.music[2], '#c095d6', TP.music[3]]),
    rose:  twice([K0, DEEP, '#2e1226', TP.shared[0], '#7d2a50', TP.shared[1], '#c0537a', TP.shared[2], '#ea98ab', TP.shared[3]]),
    navy:  twice([K0, S0, '#121a30', '#1a2744', TP.rink[0], '#22557a', TP.rink[1], '#3f8eb5', TP.rink[2], '#7dc5dd']),
    gold:  twice([K0, DEEP, '#2b1c12', '#5a3a1c', '#8a5a22', '#b57d2e', '#d9a441', '#efc15d', '#f8dd94', '#fdeec0']),
    paper: [[K0, S0, '#2b2228', '#4a3d3c', '#75625a', '#a08a78', '#c9b298', '#e6d3b4', '#f5e8cd', '#fdf5e0'], [K0, S0, SL[1], SL[2], SL[3], SL[4], '#9a968e', '#b9b2a2', '#d2cab6', '#e6dfcc']],
    felt:  [[K0, DEEP, WD[0], '#4a2f2a', '#70462f', '#9a643c', '#c98f58', '#e2b680', '#f2d6ae'], [K0, DEEP, WD[0], '#4a2f2a', '#70462f', '#9a643c', '#c98f58']],
    hide:  [[K0, DEEP, PL[1], PL[2], PL[3], PL[4], PL[5], PL[6]], [K0, DEEP, PL[1], PL[2], PL[3], PL[4], PL[5], PL[6]]]
  };
  const TONES = 16, LUT = new Uint32Array(512 * TONES * 2), ID = {}; let rows = 1;
  const row = (id, warm, cold) => { for (let i = 0; i < TONES; i++) { LUT[id * 32 + i] = col(warm[Math.min(i, warm.length - 1)]); LUT[id * 32 + 16 + i] = col(cold[Math.min(i, cold.length - 1)]); } };
  const night = a => [K0].concat(a);                                       // where no light falls, everything is a step darker than its own shade
  for (const k in RAMPS) { ID[k] = rows++; row(ID[k], RAMPS[k][0], night(RAMPS[k][1])); }
  const DAWNC = {                                                          // the same stuffs in the morning's light: what is cold at night is rose then
    wall: [K0, S0, INK, HR[1], PL[2], PL[3], MAUVE, ROSE, DU[5], DU[6]], floor: [K0, S0, INK, PL[2], PL[3], MAUVE, PL[4], ROSE, DU[5], DU[6]], beam: [K0, S0, INK, HR[1], PL[2], PL[3], MAUVE, ROSE, DU[5], DU[6]],
    stone: [K0, S0, SL[1], SL[2], PL[3], MAUVE, PL[4], ROSE, PL[5], DU[5]], slate: [K0, S0, SL[1], SL[2], PL[2], PL[3], PL[4], ROSE], snow: [K0, NI[2], DU[1], HR[2], HR[3], PL[4], PL[5], DU[5], DU[6], FL[5], FL[5]],
    white: [K0, S0, SL[1], PL[2], PL[3], PL[4], PL[5], PL[6], DU[6], FL[5]], fir: [K0, DEEP, DEEP, DU[0], INK, DU[1], PL[2], PL[3]], red: [K0, DEEP, PAL.flameDeep, GR[0], GR[1], GR[2], GR[3], GR[4], DU[5]]
  };
  /** a color that no light changes */
  const FIXED = new Map();
  const fix = c => { c = col(c); let id = FIXED.get(c); if (!id) { id = rows++; FIXED.set(c, id); row(id, [c], [c]); } return id; };
  /* the sky's steps are rows of their own: they turn from night to morning */
  const SKY = [0, 1, 2, 3, 4, 5].map(() => rows++), STARS = [0, 1, 2].map(() => rows++), MOONS = [0, 1, 2].map(() => rows++);
  const SKIES = [[NI[0], NI[0], NI[0], NI[0], NI[1], NI[1]], [NI[1], NI[2], DU[0], DU[0], DU[1], DU[1]], [DU[0], DU[1], DU[1], DU[2], DU[2], DU[3]], [DU[1], DU[2], DU[3], DU[4], DU[5], DU[6]]];
  let dawnNow = -1;
  function dawnTo(d) {
    const k = d <= 0.02 ? 0 : d < 0.4 ? 1 : d < 0.8 ? 2 : 3; if (k === dawnNow) return; dawnNow = k;
    SKY.forEach((id, i) => row(id, [SKIES[k][i]], [SKIES[k][i]]));
    [PL[3], PL[6], FL[3]].forEach((c, i) => { const q = k === 0 ? NI[1] : k === 1 ? [NI[3], PL[4], PL[4]][i] : SKIES[k][2]; row(STARS[i], [q], [q]); });
    [PL[7], SL[7], SL[6]].forEach((c, i) => { const q = k < 3 ? c : [DU[6], DU[5], DU[5]][i]; row(MOONS[i], [q], [q]); });
    for (const r in DAWNC) row(ID[r], RAMPS[r][0], k >= 2 ? DAWNC[r] : night(RAMPS[r][1]));
  }
  dawnTo(0);

  /* ==================================================================== 2. PLATES */
  const NO = 255;
  function Plate(W, H) { const n = W * H; this.W = W; this.H = H; this.A = new Uint16Array(n); this.F = new Uint8Array(n).fill(NO); this.C = new Uint8Array(n); this.D = null; this.ox = this.oy = 0; }
  const T = Plate.prototype;
  /* a pen: { m: ramp, b: base, f: the fire's way (a number or f(x, y)), c: a cold light's number (or c(x, y)), db: only this much paler, on: only on this ramp, k: only that share, dithered } */
  T.set = function (x, y, p) {
    const X = x + this.ox, Y = y + this.oy; if (X < 0 || Y < 0 || X >= this.W || Y >= this.H) return;
    const i = Y * this.W + X;
    if (p.k !== undefined && bay(x, y) >= p.k) return;
    if (p.on !== undefined && (this.A[i] >> 5) !== p.on) return;
    if (p.m !== undefined) this.A[i] = p.m << 5 | (p.b || 0);
    else if (p.b !== undefined && this.A[i]) this.A[i] = (this.A[i] & ~31) | p.b;
    if (p.db && this.A[i]) this.A[i] = (this.A[i] & ~31) | clamp((this.A[i] & 31) + p.db, 0, 12);
    if (p.f !== undefined) this.F[i] = typeof p.f === 'number' ? p.f : p.f(x, y);
    if (p.c !== undefined) this.C[i] = typeof p.c === 'number' ? p.c : p.c(x, y, this.C[i]);
  };
  T.r = function (x, y, w, h, p) { x = FL0(x); y = FL0(y); w = FL0(w); h = FL0(h); for (let j = Math.max(-this.oy, y); j < Math.min(this.H - this.oy, y + h); j++) for (let i = Math.max(-this.ox, x); i < Math.min(this.W - this.ox, x + w); i++) this.set(i, j, p); };
  T.hl = function (x, y, w, p) { this.r(x, y, w, 1, p); }; T.vl = function (x, y, h, p) { this.r(x, y, 1, h, p); };
  T.p = function (x, y, p) { this.set(FL0(x), FL0(y), p); };
  T.poly = function (pts, p) {
    const n = pts.length, xs = []; let y0 = Infinity, y1 = -Infinity;
    for (let i = 1; i < n; i += 2) { if (pts[i] < y0) y0 = pts[i]; if (pts[i] > y1) y1 = pts[i]; }
    for (let y = Math.max(-this.oy, Math.ceil(y0 - 0.5)), e = Math.min(this.H - this.oy, Math.ceil(y1 - 0.5)); y < e; y++) {
      const m = y + 0.5; xs.length = 0;
      for (let i = 0, j = n - 2; i < n; j = i, i += 2) { const ay = pts[j + 1], by = pts[i + 1]; if ((ay <= m) !== (by <= m)) xs.push(pts[j] + (m - ay) * (pts[i] - pts[j]) / (by - ay)); }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(-this.ox, Math.ceil(xs[i] - 0.5)), q = Math.min(this.W - this.ox, Math.ceil(xs[i + 1] - 0.5)); x < q; x++) this.set(x, y, p);
    }
  };
  T.line = function (x0, y0, x1, y1, p) {
    x0 = FL0(x0); y0 = FL0(y0); x1 = FL0(x1); y1 = FL0(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy, n = 0;
    while (n++ < 4000) { this.set(x0, y0, p); if (x0 === x1 && y0 === y1) break; const q = 2 * e; if (q >= dy) { e += dy; x0 += sx; } if (q <= dx) { e += dx; y0 += sy; } }
  };
  T.loop = function (pts, p) { for (let i = 0, n = pts.length; i < n; i += 2) this.line(pts[i], pts[i + 1], pts[(i + 2) % n], pts[(i + 3) % n], p); };
  T.ell = function (cx, cy, rx, ry, p) { for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) { const w = rx * Math.sqrt(Math.max(0, 1 - (y - cy) * (y - cy) / (ry * ry + 0.01))); for (let x = Math.ceil(cx - w); x <= cx + w; x++) this.set(x, y, p); } };
  /** a thick line */
  T.bar = function (x0, y0, x1, y1, w, p) { const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2; this.poly([x0 + nx, y0 + ny, x1 + nx, y1 + ny, x1 - nx, y1 - ny, x0 - nx, y0 - ny], p); };
  /** an outline round all that draw() paints: draw goes to a small plate of its own first */
  T.inked = function (box, draw) {
    const x0 = Math.max(-this.ox, FL0(box[0]) - 1), y0 = Math.max(-this.oy, FL0(box[1]) - 1), x1 = Math.min(this.W - this.ox, Math.ceil(box[0] + box[2]) + 1), y1 = Math.min(this.H - this.oy, Math.ceil(box[1] + box[3]) + 1);
    if (x1 <= x0 || y1 <= y0) return;
    const w = x1 - x0 + 2, h = y1 - y0 + 2, q = new Plate(w, h), W = this.W; q.ox = 1 - x0; q.oy = 1 - y0; draw(q);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, d = (y - 1 + y0 + this.oy) * W + x - 1 + x0 + this.ox;
      if (q.A[i]) { this.A[d] = q.A[i]; this.F[d] = q.F[i]; this.C[d] = q.C[i]; }
      else if (q.A[i - 1] || q.A[i + 1] || q.A[i - w] || q.A[i + w]) this.A[d] = ID.line << 5;
    }
  };
  /** put another plate on this one, its corner at x, y, where inside(x, y) says so; c: the number of its cold light from now on */
  T.paste = function (q, x, y, inside, c) {
    x = FL0(x); y = FL0(y);
    for (let j = 0; j < q.H; j++) for (let i = 0; i < q.W; i++) { const s = j * q.W + i, X = x + i, Y = y + j; if (!q.A[s] || X < 0 || Y < 0 || X >= this.W || Y >= this.H || (inside && !inside(X, Y))) continue; const d = Y * this.W + X; this.A[d] = q.A[s]; this.F[d] = q.F[s]; this.C[d] = c === undefined ? q.C[s] : c; }
  };
  /** is a point inside a polygon? */
  const within = pts => (x, y) => { let k = false; x += 0.5; y += 0.5; for (let i = 0, n = pts.length, j = n - 2; i < n; j = i, i += 2) if ((pts[i + 1] <= y) !== (pts[j + 1] <= y) && x < pts[j] + (y - pts[j + 1]) * (pts[i] - pts[j]) / (pts[i + 1] - pts[j + 1])) k = !k; return k; };
  /** light a plate and put it on g: the plate's (sx, sy) at g's (0, 0). TF: the fire's light by its way, TC: the cold lights by number, TD: the bulbs. over: empty pixels stay as they are */
  function show(g, P, sx, sy, TF, TC, TD, over) {
    const W = g.W, H = g.H, b = g.buf, A = P.A, F = P.F, C = P.C, D = TD ? P.D : null;
    const x0 = Math.max(g.cx0, 0, -sx), x1 = Math.min(g.cx1, W, P.W - sx), y0 = Math.max(g.cy0, 0, -sy), y1 = Math.min(g.cy1, H, P.H - sy);
    for (let y = y0; y < y1; y++) {
      let i = (y + sy) * P.W + sx + x0, o = y * W + x0; const e = y * W + x1;
      if (D && over) for (; o < e; o++, i++) { const a = A[i]; if (!a) continue; let f = TF[F[i]]; const d = TD[D[i]], c = TC[C[i]]; if (d > f) f = d; b[o] = f > c ? LUT[a + f] : LUT[a + 16 + c]; }
      else if (D) for (; o < e; o++, i++) { const a = A[i]; let f = TF[F[i]]; const d = TD[D[i]], c = TC[C[i]]; if (d > f) f = d; b[o] = f > c ? LUT[a + f] : LUT[a + 16 + c]; }
      else if (over) for (; o < e; o++, i++) { const a = A[i]; if (a) { const f = TF[F[i]], c = TC[C[i]]; b[o] = f > c ? LUT[a + f] : LUT[a + 16 + c]; } }
      else for (; o < e; o++, i++) { const a = A[i], f = TF[F[i]], c = TC[C[i]]; b[o] = f > c ? LUT[a + f] : LUT[a + 16 + c]; }
    }
  }

  /* the fire's light. A way is 24 for every halving of the light: near the hearth it's about 20, in a corner about 200 */
  const TF = new Uint8Array(256), TC = new Uint8Array(256), TD = new Uint8Array(256);
  const STEP = 24, FLICK = [0, 3, -3, 4, -1, -5, 2, -2];
  /** how high the fire looks. Under 0.45, where the chimney stops being safe, only small tongues are left, and the room goes dark with them: nobody needs a mark to see it */
  const seen = f => (f < 0.45 ? f * 0.6 : 0.27 + (f - 0.45) * 1.327);
  const reach = f => (f <= 0.015 ? 26 : 46 + 112 * Math.pow(seen(clamp(f, 0, 1)), 0.8));
  function lightFire(v, most) {
    const k = V6.motion ? FL0(v.t * 9) & 7 : 0, a = reach(v.fire), j = v.fire > 0.02 ? FLICK[k] : 0; most = most || 8;
    /* only what is near the fire flickers. On a wall far away one step of light is so wide that its edge would sweep up and down it */
    for (let i = 0; i < 255; i++) TF[i] = clamp(FL0((a + j * clamp((130 - i) / 70, 0, 1) - i) / STEP), 0, most); TF[NO] = 0;
  }
  const way = e => clamp(R(20 + (2 - Math.log2(Math.max(1e-5, e))) * STEP), 0, 250);
  const rim = (q, x, y, k) => clamp(q + R((bay(FL0(x), FL0(y)) - 0.47) * (k === undefined ? 3.4 : k)), 0, 250);     // the edge of a light, a few pixels of dither

  /* ==================================================================== 3. THINGS THAT ARE DRAWN MORE THAN ONCE */
  const ink = { m: ID.line, b: 0 }, hi = { db: 1 }, lo = { db: -1 }, lo2 = { db: -2 };

  /** one hewn stone: its corners cut, the edge that faces the light paler, the far one darker, a chip or two. light: [dx, dy] where the light is */
  function stone(P, x, y, w, h, pen, seed, light, u) {
    x = R(x); y = R(y); w = R(w); h = R(h); if (w < 2 || h < 2) return;
    const c = (k, m) => 1 + FL0(hash(k, seed, 7) * m), M = Math.max(1, Math.min(3, FL0(Math.min(w, h) / 5))), a = c(1, M), b = c(2, M), d = c(3, M), e = c(4, M);
    P.poly([x + a, y, x + w - b, y, x + w, y + b, x + w, y + h - d, x + w - d, y + h, x + e, y + h, x, y + h - e, x, y + a], pen);
    const lx = light[0], ly = light[1], t = Math.max(1, u >> 1);
    if (ly) { P.r(x + Math.max(a, e), ly < 0 ? y : y + h - t, w - Math.max(a, e) - Math.max(b, d), t, hi); P.r(x + Math.max(a, e), ly < 0 ? y + h - t : y, w - Math.max(a, e) - Math.max(b, d), t, lo); }
    if (lx) { P.r(lx < 0 ? x : x + w - t, y + Math.max(a, b), t, h - Math.max(a, b) - Math.max(d, e), hi); P.r(lx < 0 ? x + w - t : x, y + Math.max(a, b), t, h - Math.max(a, b) - Math.max(d, e), lo); }
    if (w > 9 && h > 6 && hash(seed, 5, 1) < 0.62) { const q = x + 3 + FL0(hash(seed, 6, 2) * (w - 8)), z = y + 2 + FL0(hash(seed, 7, 3) * (h - 5)), l = 1 + FL0(hash(seed, 8, 3) * 2.4); P.hl(q, z, l + t, lo); if (h > 9) P.p(q + l + t, z + 1, lo); }
    if (w > 16 && h > 12 && hash(seed, 9, 1) < 0.5) { const q = x + FL0(w * (0.25 + 0.4 * hash(seed, 2, 2))), z = y + FL0(h * 0.2); P.line(q, z, q + 2, z + h * 0.24, lo); P.line(q + 2, z + h * 0.24, q + 1, z + h * 0.5, lo); }
  }
  /** courses of stones over a rectangle, the last row at its foot */
  function courses(P, x, y, w, h, row, seed, pen, light, u, m) {
    P.r(x, y, w, h, { m: ID.line, b: 1, f: pen.f0 === undefined ? NO : pen.f0 });
    let yb = y + h, j = 0;
    while (yb > y + 1) {
      const rh = R(row * (0.82 + 0.4 * hash(j, 1, seed))), top = yb - rh < y + row * 0.3 ? y : yb - rh; let i = 0;
      for (let xx = x - R(hash(j, 2, seed) * row * 1.1); xx < x + w;) {
        const sw = R(row * (1.1 + 1.35 * hash(i, j * 3 + 3, seed))), a = Math.max(x, xx), b = Math.min(x + w, xx + sw); xx += sw; i++;
        if (b - a < 3) continue;
        const s = (seed * 71 + j * 13 + i * 7) | 0, cx = (a + b) / 2, cy = (top + yb) / 2, v = hash(i, j * 3 + 4, seed);
        const pp = { m: v > 0.8 ? ID.stone : m || ID.stone, b: v < 0.3 ? 1 : v < 0.92 ? 2 : 3, f: pen.f(cx, cy), c: pen.c || 0 };
        const L = typeof light === 'function' ? light(cx, cy) : light;
        stone(P, a, top, b - a - 1, yb - top - 1, pp, s, L, u);
      }
      yb = top; j++;
    }
  }
  /** a fir: tiers that spread and droop, snow on the side of the moon. pen {f, c} for the tree, snow {b, f, c} */
  function fir(P, x, foot, h, seed, o) {
    o = o || {}; const rnd = V6.rng(seed * 97 + 5), n = clamp(R(h / 9), 5, 11), side = o.side || -1, wide = o.wide || 0.23, f = o.f, c = o.c || 0, sb = o.sb === undefined ? 4 : o.sb; let y = foot - h, prev = 0.6;
    for (let i = 0; i < n; i++) {
      const u = (i + 1) / n, th = Math.max(2, h * 1.07 / n * (0.88 + 0.24 * rnd())), hw = Math.max(prev + 0.6, h * wide * Math.pow(u, 0.84) * (0.9 + 0.2 * rnd())), a = Math.max(0.6, prev * 0.62), Y0 = y, rowsN = Math.max(2, R(foot - h * 0.06 - y < th ? foot - h * 0.06 - y : th));
      for (let r = 0; r < rowsN; r++) {
        const q = r / (rowsN - 1), w = a + (hw - a) * Math.pow(q, 0.85), l = R(x - w + (hash(r, i, seed) < 0.3 ? 1 : 0)), e = R(x + w - (hash(r, i, seed + 3) < 0.3 ? 1 : 0)), yy = R(Y0) + r, last = r === rowsN - 1;
        for (let k = l; k <= e; k++) P.set(k, yy, { m: ID.fir, b: last ? 0 : side * (k - x) > 0.18 * w ? 2 : 1, f, c });
        if (o.snow !== false) {
          const cap = Math.max(1, R(rowsN * 0.36));
          if (r < cap) { const from = side < 0 ? l : R(x - w * 0.1 * r), to = side < 0 ? R(x + w * (0.12 - 0.5 * r / cap)) : e; for (let k = from; k <= to; k++) if (hash(k >> 1, i + r * 3, seed) < 0.9 - 0.3 * r / cap) P.set(k, yy, { m: ID.snow, b: r === 0 ? sb + 1 : sb, f, c }); }
          if (last && w > 3) { P.set(side < 0 ? l - 1 : e + 1, yy, { m: ID.snow, b: sb, f, c }); P.set(side < 0 ? l : e, yy + 1, { m: ID.fir, b: 1, f, c }); }
        }
      }
      y += rowsN - Math.max(1, rowsN * 0.12); prev = hw;
    }
    { const w = Math.max(1, h * 0.036); P.r(x - w / 2, R(y), w, Math.max(1, foot - R(y) + 1), { m: ID.fir, b: 1, f, c }); }
  }
  /** bands of a night sky with a few stars, over a rectangle. low: where the horizon is */
  function sky(P, x, y, w, h, seed, u, o) {
    const n = SKY.length;
    for (let j = 0; j < h; j++) { const q = Math.pow(j / h, 0.9) * n, k = Math.min(n - 1, FL0(q)), fr = q - k; for (let i = 0; i < w; i++) P.set(x + i, y + j, { m: SKY[Math.min(n - 1, fr > 0.86 && ((x + i + y + j) & 1) ? k + 1 : k)], b: 0, f: NO, c: 0 }); }
    const m = R(w * h / (150 * u * u) * ((o && o.stars) || 1));
    for (let i = 0; i < m; i++) { const sx = x + FL0(hash(i, 1, seed) * w), sy = y + FL0(Math.pow(hash(i, 2, seed), 1.3) * h * 0.86), v = hash(i, 3, seed); P.r(sx, sy, 1, 1, { m: STARS[v < 0.55 ? 0 : v < 0.94 ? 1 : 2], b: 0, f: NO, c: 0 }); }
  }
  /** the moon: a pale disc, three seas, and its shaded limb; the sky round it one step up in a checker */
  function moon(P, x, y, r) {
    const up = new Map(SKY.map((id, i) => [id, SKY[Math.min(SKY.length - 1, i + 1)]])), Ro = R(r * 1.75), Rr = Ro;
    for (let j = -Rr; j <= Rr; j++) for (let i = -Rr; i <= Rr; i++) {
      const d = Math.hypot(i, j), X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= P.W || Y >= P.H) continue;
      const id = P.A[(Y + P.oy) * P.W + X + P.ox] >> 5, to = up.get(id); if (!to) continue;
      if (d <= Ro && ((X + Y) & 1) === 0) P.set(X, Y, { m: to, b: 0 });
    }
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (i * i + j * j > r * r + r * 0.7) continue; const d = Math.hypot(i, j); let k = d > r - Math.max(1, r * 0.12) && i * 0.8 + j * 0.6 > r * 0.2 ? 1 : 0;
      for (const [a, b, c] of [[-0.3, -0.12, 0.27], [0.24, 0.14, 0.2], [-0.04, 0.5, 0.14], [0.36, -0.42, 0.11]]) if (Math.hypot(i / r - a, j / r - b) < c) k = 2;
      P.set(x + i, y + j, { m: MOONS[k], b: 0, f: NO, c: 0 });
    }
  }

  /** his mask, from the front or turned to the side, w wide: a white shell with Groton Red over the brow and on the chin, a cage, and nothing behind it */
  function mask(P, cx, y, w, h, f, turned) {
    const r = w / 2, x0 = R(cx - r);
    P.inked([x0 - 2, y - 1, w + 4, h + 2], q => {
      for (let j = 0; j < h; j++) {
        const v = (j + 0.5) / h, e = v < 0.42 ? Math.sqrt(Math.max(0, 1 - Math.pow((0.42 - v) / 0.42, 2))) : 1 - 0.52 * Math.pow((v - 0.42) / 0.58, 2.3), hw = Math.max(1, r * e);
        for (let i = Math.ceil(cx - hw); i < cx + hw; i++) {
          const s = (i + 0.5 - cx) / r, sh = turned ? s + 0.34 : s, as = Math.abs(sh), F = rim(f + R(26 * v * -1 + 14), i, y + j);
          const brow = v < 0.36, chin = v > 0.8, open = v > 0.36 && v < 0.79 && as < 0.74 - 0.5 * Math.pow(Math.abs(v - 0.56) / 0.24, 4);
          let m = ID.white, b = s > 0.62 ? 3 : 4;
          if (brow && as > 0.1 + v * 0.75) { m = ID.red; b = s > 0.5 ? 2 : 3; } if (chin && as > 0.16) { m = ID.red; b = s > 0.4 ? 2 : 3; }
          if (open) { m = ID.line; b = 0; }
          q.set(i, y + j, { m, b, f: F, c: 0 });
        }
      }
      /* the cage: bars that bend round a face that isn't there */
      const off = turned ? -0.34 * r : 0, bars = w >= 34 ? 5 : w >= 18 ? 4 : 3, bw = Math.max(1, FL0(w / 26)), t0 = y + h * 0.36, t1 = y + h * 0.79, bar = { m: ID.iron, b: 4, f: rim(f, cx, y), c: 0 };
      for (let k = 0; k < bars; k++) { const s = ((k + 0.5) / bars * 2 - 1) * 0.62; q.r(R(cx + off + s * r) - (bw >> 1), R(t0 + Math.abs(s) * h * 0.04), bw, R(t1 - t0 - Math.abs(s) * h * 0.1), bar); }
      for (const s of [0.34, 0.68]) q.r(R(cx + off - r * 0.7), R(t0 + (t1 - t0) * s), R(r * 1.4), bw, Object.assign({}, bar, { b: 5 }));
      if (turned) q.r(R(cx + r * 0.42), R(y + h * 0.4), Math.max(1, R(w * 0.1)), R(h * 0.26), { m: ID.iron, b: 1 });
    });
  }

  /** a red bulb on its wire, painted each frame */
  function bulb(g, x, y, u, lit, k) {
    const c = lit ? [FL[1], FL[3], FL[5]] : [GR[0], GR[1], GR[3]], w = u + 1;
    g.r(x, y - u, u, u, S0); g.r(x - (u >> 1), y, w, w + u, lit ? c[k ? 1 : 2] : c[1]); g.r(x - (u >> 1), y, u > 1 ? u >> 1 : 1, u, c[2]); if (!lit) g.r(x - (u >> 1), y + w + u - 1, w, 1, c[0]);
  }

  /* the digits of the alarm clock: 6 x 9, two pixels to a stroke */
  const SEG = {
    0: ['.####.', '##..##', '##..##', '##..##', '......', '##..##', '##..##', '##..##', '.####.'], 1: ['....##', '....##', '....##', '....##', '......', '....##', '....##', '....##', '....##'],
    2: ['.####.', '....##', '....##', '....##', '.####.', '##....', '##....', '##....', '.####.'], 3: ['.####.', '....##', '....##', '....##', '.####.', '....##', '....##', '....##', '.####.'],
    4: ['##..##', '##..##', '##..##', '##..##', '.####.', '....##', '....##', '....##', '....##'], 5: ['.####.', '##....', '##....', '##....', '.####.', '....##', '....##', '....##', '.####.'],
    6: ['.####.', '##....', '##....', '##....', '.####.', '##..##', '##..##', '##..##', '.####.'], 7: ['.####.', '....##', '....##', '....##', '......', '....##', '....##', '....##', '....##'],
    8: ['.####.', '##..##', '##..##', '##..##', '.####.', '##..##', '##..##', '##..##', '.####.'], 9: ['.####.', '##..##', '##..##', '##..##', '.####.', '....##', '....##', '....##', '.####.']
  };
  const SMALL = { A: ['.##.', '#..#', '#..#', '####', '#..#', '#..#'], P: ['###.', '#..#', '#..#', '###.', '#...', '#...'], M: ['#...#', '##.##', '#.#.#', '#...#', '#...#', '#...#'] };
  /** the hour and AM or PM, small, at its foot ('12 AM'). Its right end at x. n: whole pixels to a pixel */
  const digitsWide = t => { let w = -1; for (const c of String(t || '12 AM')) w += c === ' ' ? 2 : SMALL[c] ? SMALL[c][0].length + 1 : 7; return w; };
  function digits(g, text, x, y, n, c) {
    const s = String(text || '12 AM');
    for (let i = s.length - 1; i >= 0; i--) {
      if (s[i] === ' ') { x -= 2 * n; continue; } const m = SMALL[s[i]]; if (m) { x -= m[0].length * n; for (let j = 0; j < 6; j++) for (let k = 0; k < m[0].length; k++) if (m[j][k] === '#') g.r(x + k * n, y + (j + 3) * n, n, n, c); x -= n; continue; }
      const d = SEG[s[i]]; if (!d) continue; x -= 6 * n;
      for (let j = 0; j < 9; j++) for (let k = 0; k < 6; k++) if (d[j][k] === '#') g.r(x + k * n, y + j * n, n, n, c);
      x -= n;
    }
    return x;
  }

  /* ---------------------------------------------------------------- the fire
     Tongues of flame: each a body that tapers, leans, and stretches on its own beat, eight drawings at 9 a second. The tallest one's tip is at `h`. */
  const TONGUES = [[-0.72, 0.3, 0.4, 0.1], [-0.42, 0.36, 0.66, 0.46], [-0.02, 0.46, 0.95, 0.82], [0.36, 0.38, 0.72, 0.22], [0.68, 0.32, 0.46, 0.62], [-0.2, 0.3, 0.55, 0.3], [0.2, 0.28, 0.6, 0.94]];
  const FCOL = [FL[0], FL[1], FL[2], FL[3], FL[4], FL[5]].map(col), FC = [new Float64Array(7), new Float64Array(7)];
  const flames = {};
  /** key: one flame is kept for every place. half: half its width at the foot. A Surface; its foot's middle is s.ax, s.ay */
  function flame(key, half, h, k) {
    half = Math.max(3, R(half)); h = Math.max(2, R(h)); const old = flames[key], id = half + '|' + h + '|' + k; if (old && old.id === id) return old.s;
    const w = R(half * 2.5), H = R(h * 1.12) + 2; let s = old && old.s.W === w && old.s.H === H ? old.s : null; if (s) s.buf.fill(0); else s = new V6.Surface(w, H);
    const mid = w >> 1, b = s.buf, a = k / 8, cen = FC[0], wid = FC[1], sway = Math.min(half * 0.3, 3 + h * 0.06);
    for (let y = 0; y < H; y++) {
      const up = H - 1 - y; let n = 0;
      for (let i = 0; i < 7; i++) {
        const t = TONGUES[i], ph = 2 * Math.PI * (a + t[3]), hh = h * t[2] * (1 + (i === 2 ? 0.05 : 0.17) * Math.sin(ph)), u = up / hh; wid[i] = 0;
        if (u >= 1) continue; n++;
        cen[i] = mid + t[0] * half * (1 - 0.34 * u) + Math.sin(ph + up * 7 / (h + 8)) * sway * u + Math.sin(ph * 2 + up * 15 / (h + 8)) * sway * 0.3 * u;
        wid[i] = Math.max(0.7, half * t[1] * Math.pow(1 - u, 0.74) * (0.82 + 0.18 * Math.sin(ph + u * 6)) * (up < h * 0.06 ? 0.85 : 1)); FC[1][i] = wid[i]; FC[0][i] = cen[i];
        US[i] = 1 - u * 0.64;
      }
      if (!n) continue;
      const hot = up < h * 0.42;
      for (let x = 0; x < w; x++) {
        let v = 0; for (let i = 0; i < 7; i++) if (wid[i]) { const q = (1 - Math.abs(x + 0.5 - cen[i]) / wid[i]) * US[i]; if (q > v) v = q; }
        if (v > 0) b[y * w + x] = FCOL[v > 0.72 && hot ? 5 : v > 0.55 ? 4 : v > 0.33 ? 3 : v > 0.13 ? 2 : 1];
      }
    }
    /* pieces that break off the tips, and cool on their way up */
    for (const [tx, ph, y0, r] of [[0.08, 0, 0.8, 2], [-0.4, 0.5, 0.6, 2], [0.42, 0.3, 0.62, 1.6]]) {
      const u = (a + ph) % 1; if (u > 0.78 || h < 16) continue; const X = mid + tx * half + Math.sin(u * 5 + ph * 9) * sway, Y = H - 1 - h * (y0 + u * 0.3), q = Math.max(1, r * h / 60 * (1 - u));
      for (let j = -R(q * 1.6); j <= q; j++) for (let i = -R(q); i <= q; i++) if (Math.abs(i) / (q + 0.01) + Math.abs(j) / (q * 1.6 + 0.01) <= 1.05) s.p(X + i, Y + j, FCOL[u < 0.35 ? 2 : 1]);
    }
    s.ax = mid; s.ay = H - 1; flames[key] = { id, s }; return s;
  }
  const US = new Float64Array(7);
  const beat = v => (V6.motion ? FL0(v.t * 9) & 7 : 2);
  /** the fire in its hearth: the glow on what is behind it, the flames, the coals. h: how high its tallest tip is */
  function fire(g, key, x, y, half, h, v, u, clip) {
    const k = beat(v), on = V6.motion ? FL0(v.t * 5) : 0, f = v.fire; g.push(0, 0, clip);
    if (f > 0.02) {
      const s = flame(key, half * (0.55 + 0.45 * Math.min(1, f * 2.4)), h, k); g.blit(s, x - s.ax, y - s.ay);
    }
    g.pop();
  }
  /** embers along the logs: they stay when the flames are gone */
  function embers(g, x, y, half, v, u, seed) {
    const on = V6.motion ? FL0(v.t * 4) : 0, c = v.fire > 0.05 ? [FL[4], FL[3], FL[2], FL[1]] : [FL[2], FL[1], FL[0], PAL.flameDeep];
    for (let i = -half; i <= half; i += 2 * u) { const q = hash(i, on >> (hash(i, 3, seed) < 0.5 ? 0 : 1), seed), w = hash(i, 9, seed); if (w > (v.fire > 0.05 ? 0.92 : 0.62) - 0.3 * Math.abs(i) / half) continue; g.r(x + i, y - (w < 0.35 ? u : 0), u + (w < 0.5 ? u : 0), u, c[q < 0.2 ? 0 : q < 0.55 ? 1 : q < 0.85 ? 2 : 3]); }
  }
  /** sparks on their way up */
  function sparks(g, x, y, half, h, v, u, n) {
    if (!V6.motion || v.fire < 0.06) return;
    for (let q = 0; q < n; q++) { const r = v.t * (0.42 + 0.1 * (q % 3)) + q * 0.37, a = r % 1, j = FL0(r), X = x + (hash(j, q, 9) - 0.5) * half * 1.5 + Math.sin(a * 6 + q) * half * 0.12, Y = y - h * 0.4 - a * h * 0.95; if (a < 0.86) g.r(X, Y, u, u, a < 0.35 ? FL[4] : a < 0.65 ? FL[3] : FL[1]); }
  }

  /* ==================================================================== 4. THE MIDDLE
     Three walls: the fire's, straight ahead, and one at each side that opens toward us, so that what stands on them is seen almost from the front. A side
     wall is flat: L.K(t) says how large a metre is on it, t art px out from the middle, and L.at(side, t, metres up) where that is in the picture. */
  const ZB = 2.6, ZF = 2.14, YF = 1.15;                    // the fire's wall, the chimney's front, the height of his eyes
  let W = 0, H = 0, M = null, DO = null, DC = null, WI = null, FI = null;   // the size, and what was made for it
  const edge = () => Math.max(1, R(Math.min(W, H * 1.6) / 360));     // how thick a mark is: 1 up to about 540 art px of width

  function layMiddle() {
    const tall = H > W * 1.1, more = R(W * 0.12), PW = R(W * 1.7) + more * 2, pad = R(H * 0.03),      // more: wall that only a turn in a walk sees, at both ends
      PH = H + pad * 2, s = Math.min(H * 0.25, W * 0.285), f = s * ZB, cx = PW / 2, cy = pad + R(H * (tall ? 0.4 : 0.36));
    const xc = tall ? 0.475 * W : Math.max(0.345 * W, s * 2.1), HC = tall ? 3.05 : 2.52, u = edge(), n = Math.max(1, FL0(s / 56 + 0.3));
    const X = (x, z) => cx + x * f / z, Y = (y, z) => cy + (YF - y) * f / z, K = t => s * (1 + 1.15 * (t - xc) / W), at = (sd, t, h) => [cx + sd * t, cy + (YF - h) * K(t)];
    const L = { tall, PW, PH, more, pad, s, f, cx, cy, xc, HC, u, n, X, Y, K, at };
    const d0 = xc + (tall ? 0.17 : 0.74) * s, w0 = xc + (tall ? 0.36 : 0.74) * s;
    L.door = { t0: d0, t1: d0 + (tall ? 0.84 : 0.96) * s, h: 1.98 }; L.leafEnd = L.door.t1 + 0.6 * s;                      // the opening, and where the leaf ends that swings into the room
    L.win = { t0: w0, t1: w0 + (tall ? 0.84 : 1.12) * s, y0: 1.02, y1: 1.9 };
    L.couch = { t0: xc + (tall ? 0.1 : 0.3) * s, w: (tall ? 1.36 : 2.02) * s };
    L.fire = { x: cx, y: Y(0.1, 2.3), h: (Y(0.1, 2.3) - Y(0.84, 2.14)), half: 0.5 * f / 2.3 };
    /* the clock on the mantel */
    const cw = 41 * n, ch = 17 * n, my = R(Y(1.33, 1.99)); L.clock = { x: R(cx - cw / 2), y: my - ch, w: cw, h: ch };
    return L;
  }

  /** the light of the fire on a point of a surface that faces (nx, ny, nz): its way */
  const LX = 0, LY = 0.46, LZ = 1.8;
  function fireOn(x, y, z, nx, ny, nz) { const dx = LX - x, dy = LY - y, dz = LZ - z, d2 = dx * dx + dy * dy + dz * dz + 0.05, d = Math.sqrt(d2), c = (dx * nx + dy * ny + dz * nz) / d; return way(Math.max(0.02, c) / d2); }

  function paintMiddle() {
    const L = layMiddle(), P = new Plate(L.PW, L.PH), { cx, cy, f, X, Y, K, at, xc, HC, u, s } = L, PW = L.PW, PH = L.PH;
    /* how far the fire has to reach, on the floor, on a side wall, on what faces us at depth z */
    const onFloor = (x, y) => { const z = f * YF / Math.max(1, y + 0.5 - cy); return rim(fireOn((x + 0.5 - cx) * z / f, 0, z, 0, 1, 0), x, y); };
    const onSide = (x, y) => { const t = Math.abs(x + 0.5 - cx), k = K(t), sd = x < cx ? -1 : 1; return rim(fireOn(sd * t / k, YF - (y + 0.5 - cy) / k, f / k, -0.6 * sd, 0, -0.8) - 6, x, y, 0.9); };
    const facing = z => (x, y) => rim(fireOn((x + 0.5 - cx) * z / f, YF - (y + 0.5 - cy) * z / f, z, 0, 0, -1), x, y);
    const flat = (z, k) => (x, y) => clamp(fireOn((x - cx) * z / f, YF - (y - cy) * z / f, z, 0, 0, -1) + (k || 0), 0, 250);
    const BW = xc, yT = Y(HC, ZB), yB = Y(0, ZB), xl = cx - BW, xr = cx + BW, tn = PW / 2 + 4;
    const quad = (a, b, c, d) => [a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]], pt = (x, y, z) => [X(x, z), Y(y, z)];
    P.r(0, 0, PW, PH, { m: ID.wall, b: 0, f: 250, c: 0 });

    /* ---- the roof: boards across, and rafters that run toward us */
    const xw = tn / s;
    P.poly(quad(pt(-xw, HC, ZB), pt(xw, HC, ZB), pt(xw, HC, 0.5), pt(-xw, HC, 0.5)), { m: ID.beam, b: 0, f: (x, y) => { const z = f * (HC - YF) / Math.max(1, cy - y); return rim(fireOn((x - cx) * z / f, HC, z, 0, -1, 0) + 18, x, y); } });
    for (let z = ZB - 0.2; z > 0.6; z -= 0.22) { const y = Y(HC, z); if (y > 0) P.hl(0, y, PW, ink); }
    const roofN = L.tall ? 5 : 7;
    for (let i = 0; i < roofN; i++) {
      const x = lerp(-xw, xw, (i + 0.5) / roofN), w = 0.07, y0 = HC - 0.17, F = (xx, yy) => rim(fireOn(x, y0, f * (y0 - YF) / Math.max(1, cy - yy), 0, -1, 0), xx, yy);
      const side = x > 0 ? -1 : 1, near = 0.55;
      P.poly(quad(pt(x + side * w, y0, ZB), pt(x + side * w, HC, ZB), pt(x + side * w, HC, near), pt(x + side * w, y0, near)), { m: ID.beam, b: 1, f: (xx, yy) => clamp(F(xx, yy) + 14, 0, 250) });
      P.poly(quad(pt(x - w, y0, ZB), pt(x + w, y0, ZB), pt(x + w, y0, near), pt(x - w, y0, near)), { m: ID.beam, b: 2, f: F });
      for (const [q, h] of [[-w, y0], [w, y0], [side * w, HC]]) { const a = pt(x + q, h, ZB), b = pt(x + q, h, near); P.line(a[0], a[1], b[0], b[1], ink); }
    }

    /* ---- the wall with the fire: upright boards, a few butt joints, a rail along the top */
    const boards = (x0, x1, seed, w) => {
      let x = x0, i = 0; while (x < x1 - 1) {
        const bw = Math.min(x1 - x, R(w * (0.8 + 0.5 * hash(i, 1, seed)))), v = hash(i, 2, seed), b = v < 0.16 ? 0 : v < 0.86 ? 1 : 2;
        P.r(x, yT, bw, yB - yT, { m: ID.wall, b, f: facing(ZB) }); P.vl(x, yT, yB - yT, ink); if (v > 0.5) P.vl(x + 1, yT, yB - yT, hi);
        if (hash(i, 3, seed) < 0.6) { const y = R(lerp(yT, yB, 0.12 + 0.76 * hash(i, 4, seed))); P.hl(x, y, bw, ink); P.p(x + 2, y + 2, lo2); P.p(x + bw - 2, y + 2, lo2); }
        if (bw > 6 && hash(i, 5, seed) < 0.4) { const y = R(lerp(yT, yB, 0.1 + 0.8 * hash(i, 6, seed))); P.vl(x + (bw >> 1), y, R(s * 0.16), lo); P.p(x + (bw >> 1) + 1, y + 2, lo); }
        x += bw; i++;
      }
    };
    boards(R(xl), R(xr), 41, s * 0.17);
    P.r(xl, Y(HC - 0.02, ZB), BW * 2, R(0.11 * s), { m: ID.beam, b: 2, f: facing(ZB - 0.08) }); P.hl(xl, Y(HC - 0.02, ZB) + R(0.11 * s), BW * 2, ink);
    P.r(xl, yB - R(0.12 * s), BW * 2, R(0.12 * s), { m: ID.beam, b: 1, f: facing(ZB) }); P.hl(xl, yB - R(0.12 * s) - 1, BW * 2, ink);

    /* ---- the floor: boards that run away from us, their butt joints, and the light on them */
    const zf = f * YF / (PH - cy + 2);
    for (let y = FL0(yB); y < PH; y++) for (let x = 0; x < PW; x++) P.set(x, y, { m: ID.floor, b: 1, f: onFloor(x, y) });
    const fb = 0.21, nf = Math.ceil(xw * 1.4 / fb);
    for (let i = -nf; i <= nf; i++) {
      const x = i * fb, v = hash(i, 1, 63);
      if (v < 0.3 || v > 0.82) P.poly([X(x, ZB), yB, X(x + fb, ZB), yB, X(x + fb, zf), PH, X(x, zf), PH], { on: ID.floor, db: v < 0.3 ? -1 : 1 });
      P.line(X(x, ZB), yB, X(x, zf), PH, { m: ID.line, b: 0, on: ID.floor });
      for (let k = 0; k < 3; k++) { const z = lerp(ZB, zf, 0.1 + 0.3 * k + 0.24 * hash(i, k, 64)), y = R(Y(0, z)); P.hl(X(x, z), y, (X(x + fb, z) - X(x, z)), { m: ID.line, b: 0, on: ID.floor }); P.p(X(x, z) + 2 * u, y + 2, { on: ID.floor, db: -2 }); }
    }
    P.hl(xl, yB, BW * 2, ink);

    /* ---- the two side walls: upright boards that grow wider as they come toward us */
    for (const sd of [-1, 1]) {
      const q4 = (t0, t1, h0, h1, p) => P.poly(quad(at(sd, t0, h0), at(sd, t1, h0), at(sd, t1, h1), at(sd, t0, h1)), p);
      q4(xc, tn, 0, HC + 0.3, { m: ID.wall, b: 1, f: onSide, c: 0 });
      for (let i = 0, t = xc; t < tn; i++) {
        const t2 = t + 0.165 * K(t) * (0.84 + 0.36 * hash(i, sd, 51)), v = hash(i, sd, 52), x = R(cx + sd * t), a = at(sd, t, HC + 0.3), b = at(sd, t, 0);
        if (v < 0.24) q4(t, t2, 0, HC + 0.3, lo); else if (v > 0.84) q4(t, t2, 0, HC + 0.3, hi);
        P.vl(x, a[1], b[1] - a[1], ink); if (v > 0.4) P.vl(x + sd, a[1], b[1] - a[1], hi);
        if (hash(i, 3, 57 + sd) < 0.6) { const h = 0.2 + 2 * hash(i, 4, 58 + sd), c = at(sd, t, h), e = at(sd, t2, h); P.line(c[0], c[1], e[0], e[1], ink); P.p(c[0] + sd * 2, c[1] + 3, lo2); P.p(e[0] - sd * 2, e[1] + 3, lo2); }
        if (hash(i, 5, 59 + sd) < 0.5) { const c = at(sd, (t + t2) / 2, 0.3 + 1.7 * hash(i, 6, 58 + sd)); P.vl(c[0], c[1], s * 0.18, lo); P.p(c[0] + 1, c[1] + 2, lo); }
        t = t2;
      }
      /* a post in the corner and the board along the floor */
      P.r(sd < 0 ? cx - xc - R(0.07 * s) : cx + xc - R(0.05 * s), yT, R(0.12 * s), yB - yT, { m: ID.beam, b: 1, f: onSide }); P.vl(cx + sd * (xc - R(0.05 * s)), yT, yB - yT, ink); P.vl(cx + sd * (xc + R(0.07 * s)), yT, yB - yT, ink);
      q4(xc, tn, 0, 0.12, { m: ID.beam, b: 1, f: onSide }); const a = at(sd, xc, 0.12), b = at(sd, tn, 0.12), c = at(sd, xc, 0), e = at(sd, tn, 0); P.line(a[0], a[1], b[0], b[1], ink); P.line(c[0], c[1], e[0], e[1], ink);
    }

    onWalls(P, L, onSide, facing(ZB));
    /* ---- the chimney: its side, its front of hewn stones, and the shadow the mantel throws up it */
    const wb = 1.1, bx0 = X(-wb, ZF), bx1 = X(wb, ZF), by1 = Y(0, ZF), wo = 0.62, ho = 0.93, mY0 = 1.17, mY1 = 1.33;
    for (const sd of [-1, 1]) { P.poly([X(sd * wb, ZF), Y(HC, ZF), X(sd * wb, ZF), by1, X(sd * wb, ZB), yB, X(sd * wb, ZB), yT], { m: ID.stone, b: 1, f: 235 }); }
    const shade = (x, y) => { const h = YF - (y - cy) * ZF / f; return h > mY1 - 0.05 && h < 1.86 - 0.05 * Math.abs((x - cx) / f * ZF) ? 60 : 0; };
    const up = (x, y) => [x < cx - s * 0.5 ? 1 : x > cx + s * 0.5 ? -1 : 0, y < Y(0.5, ZF) ? 1 : -1];
    courses(P, bx0, 0, bx1 - bx0, by1, s * 0.235, 7, { f: (x, y) => clamp(flat(ZF)(x, y) + shade(x, y), 0, 250), f0: 235 }, up, u);
    P.vl(bx0 - 1, 0, by1, ink); P.vl(bx1, 0, by1, ink);

    /* ---- the opening: its sides, the bricks behind the fire, the floor of the hearth */
    const ox0 = X(-wo, ZF), ox1 = X(wo, ZF), oy0 = Y(ho, ZF), zi = 2.5, wi = 0.46, hot = (x, y) => rim(56 + 82 * Math.hypot((x - cx) / (s * 0.75), (y - Y(0.2, 2.3)) / (s * 0.85)), x, y);
    P.r(ox0, oy0, ox1 - ox0, by1 - oy0, { m: ID.brick, b: 0, f: hot });
    const ix0 = X(-wi, zi), ix1 = X(wi, zi), iy0 = Y(0.86, zi), iy1 = Y(0.05, zi), rowH = Math.max(4, R(s * 0.115));
    P.r(ix0, iy0, ix1 - ix0, iy1 - iy0, { m: ID.brick, b: 1, f: hot });
    for (let j = 0, y = R(iy1); y > iy0; j++, y -= rowH) { P.hl(ix0, y, ix1 - ix0, { m: ID.brick, b: 0 }); for (let x = ix0 + (j & 1 ? rowH : 0); x < ix1; x += rowH * 2) P.vl(x, y - rowH, rowH, { m: ID.brick, b: 0 }); }
    for (const sd of [-1, 1]) {                                                   // the splayed sides, five blocks each
      const a = X(sd * wo, ZF), b = X(sd * wi, zi);
      for (let j = 0; j < 5; j++) { const h0 = lerp(0.05, ho, j / 5), h1 = lerp(0.05, ho, (j + 1) / 5), q = [a, Y(h0, ZF), a, Y(h1, ZF), b, Y(h1, zi), b, Y(h0, zi)]; P.poly(q, { m: ID.stone, b: 1, f: 44 + j * 24 }); P.line(a, Y(h1, ZF), b, Y(h1, zi), ink); if (hash(j, sd, 5) < 0.6) P.line(lerp(a, b, 0.5), lerp(Y(h0, ZF), Y(h0, zi), 0.5), lerp(a, b, 0.5), lerp(Y(h1, ZF), Y(h1, zi), 0.5), ink); }
      P.vl(b, iy0, iy1 - iy0, ink);
    }
    P.poly([ox0, by1, ix0, iy1, ix1, iy1, ox1, by1], { m: ID.stone, b: 2, f: 24 }); P.hl(ix0, iy1, ix1 - ix0, ink);
    P.poly([ox0, oy0, ix0, iy0, ix1, iy0, ox1, oy0], { m: ID.line, b: 0 });
    /* the opening's own stones: jambs, and the ones that stand on end over it */
    const jw = R(0.2 * f / ZF), rowJ = (by1 - oy0) / 5;
    for (const sd of [-1, 1]) for (let j = 0; j < 5; j++) { const x = sd < 0 ? ox0 - jw - (j & 1 ? R(jw * 0.3) : 0) : ox1 + 1, ww = jw + (j & 1 ? R(jw * 0.3) : 0), y = R(oy0 + j * rowJ), hh = R(oy0 + (j + 1) * rowJ) - y; P.r(x - 1, y - 1, ww + 2, hh + 1, ink); stone(P, x, y, ww - 1, hh - 1, { m: ID.stone, b: 3, f: flat(ZF)(x + ww / 2, y + hh / 2) }, 900 + j * 3 + sd, [-sd, 1], u); }
    const arch = [ox0 - jw, ox1 + jw + 1], ay0 = R(Y(mY0, ZF)) - 1, aw = arch[1] - arch[0], na = 9;
    P.r(arch[0], ay0, aw, oy0 - ay0, ink);
    for (let i = 0; i < na; i++) {
      const a = lerp(arch[0], arch[1], i / na), b = lerp(arch[0], arch[1], (i + 1) / na), k = -(i - (na - 1) / 2) * s * 0.014, drop = i === 4 ? Math.max(1, R(s * 0.05)) : hash(i, 2, 8) < 0.4 ? 1 : 0, F = flat(ZF)((a + b) / 2, oy0 - 4);
      const q = [a - k + 1, ay0, b - k, ay0, b + k, oy0 + drop, a + k + 1, oy0 + drop]; P.poly(q, { m: ID.stone, b: i % 3 === 1 ? 2 : 3, f: F }); P.line(a + k + 1, oy0 + drop - 1, b + k - 1, oy0 + drop - 1, hi); P.line(b - k - 1, ay0, b + k - 1, oy0 + drop - 1, lo); P.line(a + k, oy0 + drop, b + k, oy0 + drop, ink);
      if (hash(i, 4, 8) < 0.5) P.vl((a + b) / 2, ay0 + R(s * 0.06), R(s * 0.07), lo);
    }

    /* ---- the hearthstone, and the mantel over all of it */
    const hz = 1.8, hw = 1.24, hy = 0.075; P.poly([X(-hw, ZF), Y(hy, ZF), X(hw, ZF), Y(hy, ZF), X(hw, hz), Y(hy, hz), X(-hw, hz), Y(hy, hz)], { m: ID.stone, b: 3, f: onFloor });
    const h0 = Y(hy, hz), h1 = Y(0, hz) + 1; P.r(X(-hw, hz), h0, X(hw, hz) - X(-hw, hz), h1 - h0, { m: ID.stone, b: 1, f: (x, y) => clamp(onFloor(x, h1) + 26, 0, 250) });
    P.loop([X(-hw, ZF), Y(hy, ZF), X(hw, ZF), Y(hy, ZF), X(hw, hz), h0, X(-hw, hz), h0], ink); P.hl(X(-hw, hz), h1, X(hw, hz) - X(-hw, hz), ink); P.vl(X(-hw, hz), h0, h1 - h0, ink); P.vl(X(hw, hz), h0, h1 - h0, ink);
    for (const q of [-0.62, 0.1, 0.78]) { P.line(X(q, ZF), Y(hy, ZF), X(q * 1.02, hz), h0, ink); P.vl(X(q * 1.02, hz), h0, h1 - h0, ink); }
    /* the inside of the opening again below the hearthstone's edge */
    P.hl(ox0, Y(hy, ZF), ox1 - ox0, ink);
    const mz = 1.99, mw = Math.min(1.36, (L.tall ? 0.46 * W : 99 * W) * mz / f), mx0 = R(X(-mw, mz)), mx1 = R(X(mw, mz)), my0 = R(Y(mY1, mz)), my1 = R(Y(mY0, mz)), md = my1 - my0;
    P.r(mx0 + R(s * 0.06), my1, mx1 - mx0 - R(s * 0.12), Math.max(1, R(s * 0.03)), { m: ID.line, b: 0 });
    P.r(mx0, my0, mx1 - mx0, md, { m: ID.beam, b: 3, f: (x, y) => rim(fireOn((x - cx) * mz / f, 1.1, mz, 0, 0, -1) + (y - my0 < md * 0.3 ? 14 : 0), x, y) });
    P.hl(mx0, my0, mx1 - mx0, hi); P.hl(mx0, my1 - 1, mx1 - mx0, hi); P.hl(mx0, my1 - 1 - u, mx1 - mx0, lo);
    for (let i = 0; i < 9; i++) { const x = lerp(mx0, mx1, 0.04 + 0.1 * i + 0.05 * hash(i, 1, 21)), y = my0 + 2 + FL0(hash(i, 2, 21) * (md - 5)), l = R(s * (0.12 + 0.24 * hash(i, 3, 21))); P.hl(x, y, l, lo); if (i % 2) P.hl(x + R(l * 0.4), y + u, R(l * 0.7), lo); }
    for (const q of [0.17, 0.81]) { P.ell(lerp(mx0, mx1, q), my0 + md * 0.55, Math.max(2, s * 0.045), Math.max(1, s * 0.026), lo2); }
    for (const x of [mx0, mx1 - 1]) { P.p(x, my0, { m: ID.wall, b: 0 }); P.p(x, my1 - 1, { m: ID.wall, b: 0 }); }
    P.hl(mx0 + 1, my0 - 1, mx1 - mx0 - 2, ink); P.hl(mx0 + 1, my1, mx1 - mx0 - 2, ink); P.vl(mx0 - 1, my0 + 1, md - 2, ink); P.vl(mx1, my0 + 1, md - 2, ink);
    L.mantel = { x0: mx0, x1: mx1, y0: my0, y1: my1 };

    /* ---- two sticks crossed on the chimney, his mask over them */
    const crY = Y(1.88, ZF), arm = 0.62 * f / ZF, dy = Math.min(arm * 0.62, crY - 6 + s * 0.1), F0 = flat(ZF, -6)(cx, crY + 10), mhh = R(0.44 * f / ZF), mww = R(mhh * 0.8), low = my0 - R(0.5 * s);
    for (const sd of [-1, 1]) {
      const a = [cx - sd * arm * 0.94, Math.max(3 * u, crY - dy)], b = [cx + sd * arm * 0.78, low - R(s * 0.05)], c = [cx + sd * arm * 1.08, low - R(s * 0.02)], th = Math.max(2, R(s * 0.05));
      P.bar(a[0], a[1] - 2 * u, b[0], b[1] - 2 * u, th, { db: -2 });                                                            // its shadow goes up the stones: the light is below
      P.inked([Math.min(a[0], c[0]) - 6, a[1] - 6, Math.abs(a[0] - c[0]) + 12, low - a[1] + 12], q => {
        const Fs = (x, y) => rim(F0 + (low - y) * 0.5 / u, x, y);
        q.bar(a[0], a[1], b[0], b[1], th, { m: ID.beam, b: 3, f: Fs }); q.bar(a[0], a[1] + th * 0.3, b[0], b[1] + th * 0.3, Math.max(1, th * 0.4), { m: ID.beam, b: 4, f: Fs });
        q.bar(a[0], a[1], lerp(a[0], b[0], 0.17), lerp(a[1], b[1], 0.17), th + 0.6, { m: ID.white, b: 3, f: Fs });
        q.poly([b[0] - sd * th, b[1] - th * 0.8, c[0], c[1] - th * 1.1, c[0] + sd, c[1] + th * 0.7, b[0] - sd * th, b[1] + th], { m: ID.beam, b: 3, f: Fs });
        q.poly([lerp(b[0], c[0], 0.3), b[1] - th * 0.9, lerp(b[0], c[0], 0.82), c[1] - th, lerp(b[0], c[0], 0.82), c[1] + th * 0.8, lerp(b[0], c[0], 0.3), b[1] + th], { m: ID.white, b: 4, f: Fs });
      });
    }
    const maskY = R(clamp(crY - mhh * 0.56, L.pad + 2, 1e9));
    mask(P, cx, maskY, mww, mhh, F0, false);


    /* ---- on the mantel: the four plush toys, two on each side of the clock, a mug, a candle that has burned down */
    const ms = Math.max(1, R(s / 56)), put = (x, w2, h2, draw) => { const x0 = R(x), y0 = my0 - h2; P.inked([x0, y0, w2, h2], q => draw(q, x0, y0)); }, Fm = 112;
    put(mx0 + s * 0.09, 9 * ms, 8 * ms, (q, x, y) => { q.r(x, y, 7 * ms, 8 * ms, { m: ID.white, b: 3, f: Fm }); q.r(x + 5 * ms, y, 2 * ms, 8 * ms, lo); q.r(x, y + 3 * ms, 7 * ms, 2 * ms, { m: ID.red, b: 2, f: Fm }); q.r(x + 7 * ms, y + 2 * ms, 2 * ms, ms, { m: ID.white, b: 2, f: Fm }); q.r(x + 8 * ms, y + 3 * ms, ms, 2 * ms, { m: ID.white, b: 2, f: Fm }); q.r(x + 7 * ms, y + 5 * ms, 2 * ms, ms, { m: ID.white, b: 2, f: Fm }); });
    put(mx1 - s * 0.18, 5 * ms, 9 * ms, (q, x, y) => { q.r(x, y + 7 * ms, 5 * ms, 2 * ms, { m: ID.iron, b: 2, f: Fm }); q.r(x + ms, y + ms, 3 * ms, 6 * ms, { m: ID.white, b: 4, f: Fm }); q.r(x + 3 * ms, y + 2 * ms, ms, 5 * ms, lo2); q.r(x + ms, y + ms, ms, ms, { m: ID.line, b: 0 }); q.r(x + 2 * ms, y, ms, ms, { m: ID.line, b: 0 }); });
    /* the toys: as big as the room's scale asks, smaller where the two of a side would not fit. Freddy has his nose pressed, so he is made three times */
    { const n = L.n, c = L.clock, D = V6.plush, wide = id => D[id].rows[0].length;
      const room_ = Math.min(cx - mx0, mx1 - cx) - c.w / 2 - (L.tall ? 1 : s * 0.09 + 9 * ms) - 3 * n;
      const k = Math.min(0.275 * n, 0.86 * room_ / Math.max(wide('bonnie') + wide('freddy'), wide('chica') + wide('foxy')));
      const made = (id, sx, sy) => toy(id, Math.round(wide(id) * k) + sx, Math.round(D[id].rows.length * k) + sy);
      const T = { bonnie: made('bonnie', 0, 0), freddy: made('freddy', 0, 0), chica: made('chica', 0, 0), foxy: made('foxy', 0, 0) };
      const half = c.w / 2 + n, fx = half + T.freddy.w / 2, hx = half + T.chica.w / 2;
      const at = (q, x) => ({ q, x: R(cx + x - q.w / 2), y: my0 - q.h });
      L.toys = [at(T.bonnie, -(fx + T.freddy.w / 2 + n + T.bonnie.w / 2)), at(T.chica, hx), at(T.foxy, hx + T.chica.w / 2 + n + T.foxy.w / 2)];
      L.boop = [T.freddy, made('freddy', 4 * n, -4 * n), made('freddy', -2 * n, 2 * n)].map(q => at(q, -fx));
      const f = L.boop[0]; L.nose = { x: f.x + R(0.435 * f.q.w), y: f.y + R(0.4 * f.q.h), w: Math.max(2, R(0.24 * f.q.w)), h: Math.max(2, R(0.095 * f.q.h)) }; }

    /* ---- the clock: an old alarm clock of dark plum with a button on top, its face lit from inside */
    const C = L.clock, n = L.n, cF = Fm - 8;
    P.inked([C.x, C.y - 3 * n, C.w, C.h + 3 * n], q => {
      q.r(C.x + n, C.y, C.w - 2 * n, C.h - 2 * n, { m: ID.cloth, b: 4, f: cF }); q.r(C.x, C.y + n, C.w, C.h - 4 * n, { m: ID.cloth, b: 4, f: cF }); q.r(C.x + n, C.y, C.w - 2 * n, n, { m: ID.cloth, b: 6, f: cF }); q.r(C.x, C.y + n, n, C.h - 4 * n, hi);
      q.r(C.x + n, C.y + C.h - 3 * n, C.w - 2 * n, n, lo2); q.r(C.x + 4 * n, C.y + C.h - 2 * n, 5 * n, 2 * n, { m: ID.iron, b: 1, f: cF }); q.r(C.x + C.w - 9 * n, C.y + C.h - 2 * n, 5 * n, 2 * n, { m: ID.iron, b: 1, f: cF });
      q.r(C.x + R(C.w / 2) - 6 * n, C.y - 2 * n, 12 * n, 2 * n, { m: ID.red, b: 4, f: cF });
    });
    P.r(C.x + 2 * n, C.y + 2 * n, C.w - 4 * n, C.h - 6 * n, { m: fix(K0), b: 0 });

    /* ---- left of the hearth: a basket of logs, and a poker against the stones */
    basket(P, X(L.tall ? -1.4 : -1.62, 2.12), Y(0, 2.1), R(0.46 * f / 2.12), R(0.27 * f / 2.12), u, fireOn(-1.5, 0.3, 2.05, 0.5, 0, -0.9), [1, 0]);
    if (!L.tall) { const x = X(1.27, 2.08), y0 = Y(0.94, 2.08), y1 = Y(0.02, 2.02), F = fireOn(1.2, 0.5, 2.05, -0.6, 0, -0.8); for (const [d, l] of [[0, 0], [0.13, 0.05]]) { const xx = x + d * s; P.inked([xx - 5, y0 - 2, 12, y1 - y0 + 4], q => { q.bar(xx, y0 + l * s, xx + 2 * u, y1, Math.max(1, u), { m: ID.iron, b: 3, f: F }); q.r(xx - u, y0 + l * s - u, 3 * u, 3 * u, { m: ID.beam, b: 4, f: F }); if (d) q.r(xx - u, y1 - 4 * u, 6 * u, 4 * u, { m: ID.iron, b: 2, f: F }); }); } }

    doorInMiddle(P, L, onSide); windowInMiddle(P, L, onSide); couchInMiddle(P, L); rug(P, L, onFloor); coat(P, L); onTheFloor(P, L, onFloor); bench(P, L, onSide);

    /* ---- the string of bulbs, and what it lights when it's on */
    const wire = [], nk = L.tall ? 5 : 7; L.bulbs = [];
    for (let i = -1; i <= nk + 1; i++) wire.push([L.more + (PW - L.more * 2) * i / nk, L.pad + (i & 1 ? H * 0.055 : H * 0.035)]);
    for (let i = 0; i < wire.length - 1; i++) { const a = wire[i], b = wire[i + 1], sag = H * 0.035; let py = null, pxx = null; for (let k = 0; k <= 24; k++) { const t = k / 24, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t) + sag * 4 * t * (1 - t); if (pxx !== null) P.line(pxx, py, x, y, { m: ID.line, b: 2 }); pxx = x; py = y; if (k % 6 === 3 && x > -4 && x < PW + 4) L.bulbs.push([R(x), R(y) + u]); } }
    P.D = new Uint8Array(PW * PH); for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { let d = 1e9; for (const b of L.bulbs) { const q = (x - b[0]) * (x - b[0]) + (y - b[1]) * (y - b[1]) * 0.7; if (q < d) d = q; } P.D[y * PW + x] = clamp(R(Math.sqrt(d) / s * 34 + (bay(x, y) - 0.5) * 8), 0, 254); }
    L.caseP.D = P.D; L.P = solid(P); return L;
  }

  /** a wicker basket full of logs: x its left, y its foot */
  function basket(P, x, y, w, h, u, f, light) {
    x = R(x); y = R(y); const r = Math.max(3, R(w * 0.17)), top = y - h;
    P.inked([x - r, top - r * 3, w + r * 2, h + r * 3], q => {
      for (const [dx, dy, k] of [[0.2, -0.1, 0], [0.52, -0.42, 1], [0.8, -0.05, 2], [0.4, 0.15, 3]]) {
        const cx = x + w * dx, cy = top + r * dy * 1.6 - r * 0.2;
        q.ell(cx, cy, r + 0.6, r + 0.6, { m: ID.line, b: 0 }); const W2 = [[ID.beam, 2, ID.felt, 4], [ID.white, 2, ID.gold, 4], [ID.beam, 2, ID.felt, 5], [ID.red, 1, ID.felt, 4]][k]; q.ell(cx, cy, r, r, { m: W2[0], b: W2[1], f }); q.ell(cx, cy, r - Math.max(1, r * 0.22), r - Math.max(1, r * 0.22), { m: W2[2], b: W2[3], f }); q.ell(cx, cy, r * 0.44, r * 0.44, { m: W2[2], b: W2[3] - 1, f }); q.ell(cx, cy, r * 0.16, r * 0.16, { m: W2[2], b: W2[3] - 2, f });
      }
      q.poly([x, top + r * 0.4, x + w, top + r * 0.4, x + w - w * 0.08, y, x + w * 0.08, y], { m: ID.felt, b: 3, f });
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = ((FL0(i / (2 * u)) + FL0(j / (2 * u)) * 1) & 1); if (a && j > r * 0.4 + u) q.set(x + i, top + j, { on: ID.felt, db: -1 }); }
      { const y1 = top + r * 0.4 + (h - r * 0.4) * 0.42; q.r(x + w * 0.035, y1, w * 0.93, Math.max(2, h * 0.16), { m: ID.red, b: 2, f }); q.hl(x + w * 0.035, y1, w * 0.93, { m: ID.gold, b: 3, f }); }
      q.r(x - u, top + r * 0.4, w + 2 * u, 2 * u, { m: ID.felt, b: 5, f });
    });
  }


  room.cloths = ['felt', 'hide'].map(k => RAMPS[k][0]);
  /* ---- the plush toys (night-px-plush.js): his pictures on the room's own pixels. A pixel takes the tone that fills most of it, never a mixture, so the edges stay sharp;
     dark lines count for more, or they'd break; the eyes are set by hand, or they'd be a smear. An ink line goes round them */
  function toy(id, w, h) {
    const D = V6.plush, m = D[id], W = m.rows[0].length, H = m.rows.length, rgb = []; for (let i = 0; i < m.pal.length; i += 6) { const v = parseInt(m.pal.substr(i, 6), 16); rgb.push([v >> 16, (v >> 8) & 255, v & 255]); }
    const ow = w + 2, oh = h + 2, on = new Uint8Array(ow * oh), c = new Uint8Array(ow * oh * 3), n = new Float32Array(rgb.length), set = (x, y, t) => { const d = (y + 1) * ow + x + 1; if (x < 0 || y < 0 || x >= w || y >= h) return; on[d] = 1; for (let i = 0; i < 3; i++) c[d * 3 + i] = rgb[t][i]; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const x0 = x * W / w, x1 = (x + 1) * W / w, y0 = y * H / h, y1 = (y + 1) * H / h; let all = 0; n.fill(0);
      for (let j = FL0(y0); j < Math.min(H, y1); j++) for (let i = FL0(x0); i < Math.min(W, x1); i++) { const t = D.CH.indexOf(m.rows[j][i]), part = (Math.min(i + 1, x1) - Math.max(i, x0)) * (Math.min(j + 1, y1) - Math.max(j, y0)); if (t >= 0) { n[t] += part * (t ? 1 : 1.15); all += part; } }
      if (all * 2 < (x1 - x0) * (y1 - y0)) continue; let best = 0; for (let t = 1; t < n.length; t++) if (n[t] > n[best]) best = t; set(x, y, best);
    }
    if (w * 3 < W) for (const [x, y, a, b, t] of m.marks) { const X = R(x * w / W), Y = R(y * h / H), e = Math.max(1, R(a * w / W)), f = Math.max(1, R(b * h / H)); for (let j = 0; j < f; j++) for (let i = 0; i < e; i++) set(X + i, Y + j, t); }
    /* an eye: white, its corners cut, the iris, one dark pixel in it, one light */
    for (const [ex, ey, r] of m.eyes) { const d = R(r * 2 * w / W); if (d > 6 || d < 3) continue; const X = R(ex * w / W - d / 2), Y = R(ey * h / H - d / 2), q = d > 4 ? 1 : 0;
      for (let y = -1; y <= d; y++) for (let x = -1; x <= d; x++) { const ex2 = x < 0 || x === d, ey2 = y < 0 || y === d; if (ex2 && ey2) continue; if (ex2 || ey2) { if (y < d && (x > 0 && x < d - 1 || y > 0 && y < d - 1)) set(X + x, Y + y, 0); continue; } set(X + x, Y + y, (x === 0 || x === d - 1) && (y === 0 || y === d - 1) && d > 3 ? 0 : m.white); }
      const k = d - 2; for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) set(X + 1 + x, Y + 1 + y, m.iris); set(X + 1 + (k >> 1), Y + 1 + (k >> 1), 0); if (d === 6) { set(X + 2, Y + 3, 0); set(X + 3, Y + 2, 0); set(X + 2, Y + 2, 0); } if (q) set(X + 1, Y + 1, m.white); }
    for (let d = 0; d < ow * oh; d++) if (!on[d]) { const x = d % ow; if (x && on[d - 1] === 1 || x < ow - 1 && on[d + 1] === 1 || on[d - ow] === 1 || on[d + ow] === 1) { on[d] = 2; c[d * 3] = 14; c[d * 3 + 1] = 9; c[d * 3 + 2] = 20; } }
    return { w, h, ow, oh, on, c, lit: [] };
  }
  /** one of them on the picture, in the room's light: k 0 .. 1, a little bluer the darker it is */
  function putToy(g, t, sx, sy, k) {
    const q = t.q, step = R(clamp(k, 0, 1) * 16);
    let lit = q.lit[step];
    if (!lit) { const a = step / 16; lit = q.lit[step] = new Uint32Array(q.ow * q.oh); for (let i = 0; i < lit.length; i++) if (q.on[i]) lit[i] = V6.pack(R(q.c[i * 3] * a * (0.9 + 0.1 * a)), R(q.c[i * 3 + 1] * a * (0.88 + 0.12 * a)), R(q.c[i * 3 + 2] * Math.min(1, a * 1.06))); }
    const X = t.x - 1 - sx, Y = t.y - 1 - sy;
    for (let y = Math.max(0, g.cy0 - Y), ye = Math.min(q.oh, g.cy1 - Y, g.H - Y); y < ye; y++) for (let x = Math.max(0, g.cx0 - X), xe = Math.min(q.ow, g.cx1 - X, g.W - X); x < xe; x++) { const v = lit[y * q.ow + x]; if (v) g.buf[(Y + y) * g.W + X + x] = v; }
  }
  const lin = (P, a, b, p) => P.line(a[0], a[1], b[0], b[1], p || ink), flat4 = (a, b, c, d) => [a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]];
  /* the cold lights of the paintings, by number: 5 the clock's on what sits beside it, 6 and 7 what faces the glass or the opening, 8 frost, 9 and 10 all that is outside (10: the firs), 11 the morning on the boards */

  /** the door, on the wall at the left. The latch is broken: it hangs open, and what is out there is black. Its leaf has swung into the room and catches the fire */
  function doorInMiddle(P, L, F) {
    const { u, s, cx, cy, K, at } = L, d = L.door, w = (q, h) => at(-1, lerp(d.t0, d.t1, q), h), q4 = (q0, q1, h0, h1, p) => P.poly(flat4(w(q0, h0), w(q1, h0), w(q1, h1), w(q0, h1)), p), po = 0.155 * s / (d.t1 - d.t0), e = 1.5 / (d.t1 - d.t0);
    q4(-po - e, 1 + po + e, 0, d.h + 0.18, ink); q4(-po, 0, 0, d.h + 0.16, { m: ID.beam, b: 2, f: F }); q4(1, 1 + po, 0, d.h + 0.16, { m: ID.beam, b: 2, f: F }); q4(-po, 1 + po, d.h, d.h + 0.16, { m: ID.beam, b: 2, f: F });
    lin(P, w(-po, d.h + 0.15), w(1 + po, d.h + 0.15), hi); lin(P, w(-po * 0.5, 0.4), w(-po * 0.5, 1.2), lo); lin(P, w(1 + po * 0.5, 0.9), w(1 + po * 0.5, 1.6), lo);
    /* outside: the path between the firs. By night nearly nothing of it can be seen */
    const hole = flat4(w(0, 0), w(1, 0), w(1, d.h), w(0, d.h)), x0 = FL0(Math.min(hole[0], hole[2])), y0 = FL0(Math.min(hole[5], hole[7])), ww = Math.ceil(Math.max(hole[0], hole[2])) - x0 + 1, hh = Math.ceil(Math.max(hole[1], hole[3])) - y0 + 1, hz = R(cy - y0) + 4, q = new Plate(ww, hh);
    sky(q, 0, 0, ww, hz + 2, 5, u, { stars: 0.5 }); q.r(0, hz, ww, hh - hz, { m: ID.snow, b: 2, f: NO, c: 9 });
    for (let i = 0, x = -4; x < ww + 6; i++) { const h = s * (0.36 + 0.24 * hash(i, 1, 61)); fir(q, x, hz + 1, h, 640 + i, { f: NO, c: 10, sb: 2, wide: 0.24, snow: h > 12 }); x += R(h * 0.36); }
    fir(q, ww * 0.08, hz + s * 0.18, s * 1.25, 655, { f: NO, c: 10, sb: 3, side: 1, wide: 0.2 }); fir(q, ww * 0.96, hz + s * 0.12, s * 0.98, 656, { f: NO, c: 10, sb: 3, wide: 0.2 });
    q.poly([ww * 0.46, hz + 1, ww * 0.54, hz + 1, ww * 0.95, hh, ww * 0.1, hh], { on: ID.snow, m: ID.snow, b: 1 }); for (let i = 0; i < 7; i++) { const t = Math.pow((i + 0.6) / 7, 1.5); q.ell(ww * lerp(0.5, i & 1 ? 0.64 : 0.42, t), lerp(hz + 2, hh, t), Math.max(1, s * 0.045 * t + 1), Math.max(0.8, s * 0.018 * t + 0.4), { m: ID.snow, b: 0 }); }
    P.paste(q, x0, y0, within(hole)); L.outDoor = { x: x0, y: y0, w: ww, h: hh }; P.loop(hole, ink);
    /* the wall's thickness, at the side that looks toward the fire's far end; the threshold */
    q4(0.94, 1, 0.02, d.h - 0.02, { m: ID.beam, b: 1, f: 118, c: 7 }); lin(P, w(0.94, 0), w(0.94, d.h)); q4(0, 1, 0, 0.035, { m: ID.beam, b: 2, f: F, c: 7 }); lin(P, w(0, 0.04), w(1, 0.04));
    /* the morning on the boards, when it comes */
    { const a = w(0, 0), b = w(1, 0); P.poly([a[0], a[1], b[0], b[1], b[0] + 0.62 * s, b[1] + 0.95 * s, a[0] + 0.7 * s, a[1] + 0.95 * s], { on: ID.floor, c: 11 }); }
    /* the leaf, hung at the side that is nearer to us: we see what was its outside. Frost has been at it */
    const k0 = K(d.t1), k1 = k0 * 1.34, lf = (t, h) => [cx - lerp(d.t1 + 1, L.leafEnd, t), cy + (YF - h) * lerp(k0, k1, t)], top = d.h - 0.03, Fl = (x, y) => rim(104 + 18 * (cx - d.t1 - x) / (0.6 * s) + 26 * clamp((cy - y) / s, 0, 1.4), x, y), pen = { m: ID.wall, b: 2, f: Fl, c: 6 };
    { const a = lf(0, 0), b = lf(1, 0); P.poly([a[0], a[1], b[0], b[1], b[0] - 0.4 * s, b[1] + 0.03 * s, a[0] - 0.4 * s, a[1]], { on: ID.floor, f: 245 }); }
    P.poly(flat4(lf(0, 0.03), lf(1, 0.03), lf(1, top), lf(0, top)), pen);
    for (let i = 0; i < 5; i++) { const v = hash(i, 1, 66); if (v < 0.4) P.poly(flat4(lf(i / 5, 0.03), lf((i + 1) / 5, 0.03), lf((i + 1) / 5, top), lf(i / 5, top)), lo); if (i) { lin(P, lf(i / 5, 0.03), lf(i / 5, top)); if (v > 0.5) { const a = lf(i / 5, 0.03), b = lf(i / 5, top); P.line(a[0] + 1, a[1], b[0] + 1, b[1], hi); } } }
    for (const h of [0.36, 1.62]) { P.poly(flat4(lf(0, h - 0.035), lf(0.62, h - 0.02), lf(0.62, h + 0.02), lf(0, h + 0.035)), { m: ID.iron, b: 2, f: Fl, c: 6 }); lin(P, lf(0, h - 0.045), lf(0.62, h - 0.03)); }
    { const A = lf(0.84, 0.95), B = lf(0.84, 0.72); P.r(A[0], A[1], Math.max(2, 2 * u), B[1] - A[1], { m: ID.iron, b: 5, f: Fl, c: 7 }); P.vl(A[0] - 1, A[1], B[1] - A[1], ink); }
    { const a = lf(0, 0.03), b = lf(1, 0.03); for (let x = R(b[0]); x < a[0]; x++) { const t = (a[0] - x) / Math.max(1, a[0] - b[0]), y1 = lerp(a[1], b[1], t), n = s * (0.04 + 0.12 * hash(x >> 1, 3, 67)); for (let y = R(y1 - n); y < y1; y++) if (bay(x, y) < 0.35 + 0.6 * (y - y1 + n) / n) P.set(x, y, { m: ID.snow, b: 1, f: Fl, c: 6 }); } }
    P.loop(flat4(lf(0, 0.03), lf(1, 0.03), lf(1, top), lf(0, top)), ink); { const a = lf(1, 0.03), b = lf(1, top); P.poly([a[0], a[1], a[0] - 3 * u, a[1] - u, b[0] - 3 * u, b[1] + u, b[0], b[1]], { m: ID.beam, b: 1, f: 170 }); P.line(a[0] - 3 * u, a[1] - u, b[0] - 3 * u, b[1] + u, ink); }
    const far = lf(1, 0); L.doorQ = [w(-po, d.h + 0.16), w(1 + po, d.h + 0.16), w(1 + po, 0), w(-po, 0), [far[0], lf(1, top)[1]], far];
  }

  /** the window, on the wall at the right: black glass, the frame, the shutters folded back, a short plaid curtain over it, frost */
  function windowInMiddle(P, L, F) {
    const { u, s, at } = L, w = L.win, tw = w.t1 - w.t0, pt = (q, h) => at(1, lerp(w.t0, w.t1, q), h), q4 = (q0, q1, h0, h1, p) => P.poly(flat4(pt(q0, h0), pt(q1, h0), pt(q1, h1), pt(q0, h1)), p), po = 0.1 * s / tw, e = 1.4 / tw;
    q4(-po - e, 1 + po + e, w.y0 - 0.12, w.y1 + 0.12, ink); q4(-po, 1 + po, w.y0 - 0.1, w.y1 + 0.1, { m: ID.beam, b: 2, f: F });
    const hole = flat4(pt(0, w.y0), pt(1, w.y0), pt(1, w.y1), pt(0, w.y1)), y0 = FL0(Math.min(hole[5], hole[7])), y1 = Math.ceil(Math.max(hole[1], hole[3])), x0 = FL0(hole[0]), x1 = Math.ceil(hole[2]), ww = x1 - x0 + 1, hh = y1 - y0 + 1, hz = R(hh * 0.56), q = new Plate(ww, hh), In = within(hole);
    sky(q, 0, 0, ww, hz + 2, 12, u, { stars: 1.4 }); q.r(0, hz, ww, hh - hz, { m: ID.snow, b: 2, f: NO, c: 9 });
    for (let i = 0, x = -4; x < ww + 6; i++) { const h = R(hh * (0.2 + 0.2 * hash(i, 1, 31))); fir(q, x, hz + 1, h, 300 + i, { f: NO, c: 10, sb: 3, wide: 0.24, snow: h > 12 }); x += R(h * (0.3 + 0.3 * hash(i, 2, 31))); }
    q.poly([0, hh, 0, hz + (hh - hz) * 0.5, ww * 0.5, hz + (hh - hz) * 0.34, ww, hz + (hh - hz) * 0.5, ww, hh], { m: ID.slate, b: 2, f: NO, c: 9 });
    P.paste(q, x0, y0, In); L.pane = { x: x0, y: y0, w: ww, h: hh, hz: y0 + hz };
    /* frost in the corners */
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (!In(x, y)) continue; const a = (x - x0) / ww, b = (y - y0) / hh, k = Math.min(a, 1 - a) * 1.1 + (1 - b) * 0.5; if (k < 0.16 + 0.12 * hash(x >> 1, y >> 1, 5) && hash(x, y, 9) < 0.86) P.set(x, y, { m: ID.white, b: 1, f: NO, c: 8 }); }
    /* the bars, the sill */
    const ym = (w.y0 + w.y1) / 2, bar = { m: ID.beam, b: 2, f: F, c: 7 }, bw = 0.035 * s / tw;
    q4(0.5 - bw, 0.5 + bw, w.y0, w.y1, bar); q4(0, 1, ym - 0.028, ym + 0.028, bar); lin(P, pt(0.5 - bw, w.y0), pt(0.5 - bw, w.y1)); lin(P, pt(0, ym - 0.03), pt(1, ym - 0.03)); P.loop(hole, ink); lin(P, pt(-po, w.y1 + 0.09), pt(1 + po, w.y1 + 0.09), hi);
    const sl = q => { const a = pt(q, w.y0 - 0.02); return [a, [a[0], a[1] + 0.06 * s]]; }, a = sl(-po * 1.7), b = sl(1 + po * 1.7), th = Math.max(2, R(0.05 * s)); P.poly(flat4(a[0], b[0], b[1], a[1]), { m: ID.beam, b: 3, f: F, c: 7 }); P.poly(flat4(a[1], b[1], [b[1][0], b[1][1] + th], [a[1][0], a[1][1] + th]), { m: ID.beam, b: 1, f: F }); P.loop(flat4(a[0], b[0], [b[1][0], b[1][1] + th], [a[1][0], a[1][1] + th]), ink); lin(P, a[1], b[1]);
    /* the shutters: folded back, a diamond cut out of each */
    const sw = (L.tall ? 0.22 : 0.33) * s / tw; for (const [q0, q1] of [[-po - e - sw, -po - e], [1 + po + e, 1 + po + e + sw]]) {
      q4(q0, q1, w.y0 - 0.06, w.y1 + 0.06, { m: ID.wall, b: 2, f: F }); P.loop(flat4(pt(q0, w.y0 - 0.06), pt(q1, w.y0 - 0.06), pt(q1, w.y1 + 0.06), pt(q0, w.y1 + 0.06)), ink);
      for (const h of [w.y0 + 0.1, w.y1 - 0.1]) { q4(q0 + e, q1 - e, h - 0.045, h + 0.045, { m: ID.beam, b: 2, f: F }); lin(P, pt(q0 + e, h - 0.05), pt(q1 - e, h - 0.05)); lin(P, pt(q0 + e, h + 0.05), pt(q1 - e, h + 0.05)); }
      const m = (q0 + q1) / 2, k = 0.09, dq = k * s / tw * 0.8; lin(P, pt(m, w.y0 - 0.06), pt(m, w.y1 + 0.06)); P.poly(flat4(pt(m, ym - k), pt(m + dq, ym), pt(m, ym + k), pt(m - dq, ym)), ink);
    }
    /* the curtain: a strip of plaid in gathers, its hem in points */
    for (let i = 0; i < 12; i++) { const q0 = lerp(-po * 1.3, 1 + po * 1.3, i / 12), q1 = lerp(-po * 1.3, 1 + po * 1.3, (i + 1) / 12), dr = 0.16 + 0.05 * (i & 1), h = w.y1 + 0.13; q4(q0, q1, h - dr, h, { m: ID.red, b: i & 1 ? 1 : 2, f: F }); lin(P, pt(q0, h - dr), pt(q1, h - dr)); if (i % 3 === 0) q4(q0, q1, h - dr, h, { m: ID.white, b: 2, f: F }); lin(P, pt(q0, h - 0.06), pt(q1, h - 0.06), lo); }
    lin(P, pt(-po * 1.5, w.y1 + 0.14), pt(1 + po * 1.5, w.y1 + 0.14));
    L.winQ = hole;
  }

  /** the red couch under the window, its back to the wall, seen almost from the front: the seat comes toward us, so everything on it is a little larger */
  function couchInMiddle(P, L) {
    const { u, s, cx, cy, K } = L, C = L.couch, back = q => C.t0 + C.w * q, kb = q => K(back(q)), tm = back(0.5), front = q => tm + 0.06 * s + (back(q) - tm) * 1.15, kf = q => kb(q) * 1.2, top = 0.86, seat = 0.44, arm = 0.63, aq = 0.11;
    /* a point: q along it, h metres up, dp 0 at the wall .. 1 at the front edge */
    const p = (q, h, dp) => { const k = lerp(kb(q), kf(q), dp); return [cx + lerp(back(q), front(q), dp), cy + (YF - h) * k]; };
    const lit = (o, q0) => (x, y) => rim(100 + o + 34 * clamp((x - cx - back(q0 || 0)) / C.w, -0.2, 1.1), x, y), red = (b, o) => ({ m: ID.red, b, f: lit(o || 0), c: 0 }), face = (a, b, c, d, pen) => { P.poly(flat4(a, b, c, d), pen); P.loop(flat4(a, b, c, d), ink); };
    P.poly([].concat(p(-0.03, 0, 0), p(1.03, 0, 0), p(1.03, 0, 1.12), p(-0.05, 0, 1.12)), { on: ID.floor, f: 245 });
    /* the back: three cushions with a button each, and the roll along its top */
    face(p(0.02, seat - 0.05, 0.25), p(0.98, seat - 0.05, 0.25), p(0.98, top, 0.25), p(0.02, top, 0.25), red(2, 4)); face(p(0.02, top, 0.25), p(0.98, top, 0.25), p(0.98, top - 0.02, 0), p(0.02, top - 0.02, 0), red(3, 0));
    const nc = L.tall ? 2 : 3; for (let i = 0; i < nc; i++) { const q0 = lerp(aq, 1 - aq, i / nc), q1 = lerp(aq, 1 - aq, (i + 1) / nc), c = p((q0 + q1) / 2, 0.66, 0.25); if (i) lin(P, p(q0, seat, 0.25), p(q0, top - 0.02, 0.25)); lin(P, p(q0 + 0.012, seat, 0.25), p(q0 + 0.012, top - 0.03, 0.25), hi); P.r(c[0], c[1], 2 * u, 2 * u, { m: ID.red, b: 0 }); P.line(c[0] - 4 * u, c[1] - 3 * u, c[0] - u, c[1], lo); P.line(c[0] + 5 * u, c[1] - 3 * u, c[0] + 2 * u, c[1], lo); }
    lin(P, p(0.03, top - 0.015, 0.25), p(0.97, top - 0.015, 0.25), hi);
    /* the seat, its cushions, and the front under them */
    face(p(aq, seat, 0.3), p(1 - aq, seat, 0.3), p(1 - aq, seat, 1), p(aq, seat, 1), red(2, -4)); face(p(aq, 0.24, 1), p(1 - aq, 0.24, 1), p(1 - aq, seat, 1), p(aq, seat, 1), red(2, 12)); face(p(aq, 0.09, 1), p(1 - aq, 0.09, 1), p(1 - aq, 0.24, 1), p(aq, 0.24, 1), red(1, 16));
    lin(P, p(aq, seat - 0.02, 1), p(1 - aq, seat - 0.02, 1), hi); for (let i = 1; i < nc; i++) { const q = lerp(aq, 1 - aq, i / nc); lin(P, p(q, seat, 0.3), p(q, seat, 1)); lin(P, p(q, 0.24, 1), p(q, seat, 1)); }
    /* the arms: the inner side that we see, the roll on top, and the round end that faces us */
    for (const [a, b, sd] of [[0, aq, 1], [1 - aq, 1, -1]]) {
      const inn = sd > 0 ? b : a; face(p(inn, seat, 0.25), p(inn, seat, 1), p(inn, arm, 1), p(inn, arm, 0.25), red(sd > 0 ? 1 : 3, sd > 0 ? 30 : -30));
      face(p(a, arm, 0.2), p(b, arm, 0.2), p(b, arm, 1), p(a, arm, 1), red(3, -4)); face(p(a, 0.09, 1), p(b, 0.09, 1), p(b, arm, 1), p(a, arm, 1), red(2, 8)); lin(P, p(a + 0.012, 0.12, 1), p(a + 0.012, arm - 0.03, 1), hi); lin(P, p(a, arm - 0.13, 1), p(b, arm - 0.13, 1), lo); lin(P, p(a, arm - 0.02, 1), p(b, arm - 0.02, 1), hi);
    }
    for (const q of [0.03, 0.95]) { const a = p(q, 0.09, 1), b = p(q, 0, 1); P.r(a[0], a[1], 3 * u, b[1] - a[1], { m: ID.beam, b: 2, f: 128 }); P.vl(a[0] - 1, a[1], b[1] - a[1], ink); P.vl(a[0] + 3 * u, a[1], b[1] - a[1], ink); }
    /* his plaid blanket, thrown over the back and down onto the seat */
    const B = [p(0.6, seat + 0.01, 0.62), p(0.79, seat + 0.01, 0.6), p(0.78, seat, 0.27), p(0.77, top + 0.015, 0.25), p(0.77, top, 0), p(0.61, top, 0), p(0.61, top + 0.015, 0.25), p(0.61, seat, 0.27)], In = within([].concat(...B)), bx = B[0][0], by = B[3][1];
    for (let y = FL0(by) - 3; y < B[0][1] + 2; y++) for (let x = FL0(bx) - 3; x < B[1][0] + 3; x++) if (In(x, y)) { const i = FL0((x - bx) / (0.055 * s)), j = FL0((y - by) / (0.055 * s)), va = ((i % 3) + 3) % 3 === 0, vb = ((j % 3) + 3) % 3 === 0; P.set(x, y, va && vb ? { m: ID.gold, b: 2, f: lit(4) } : va || vb ? { m: ID.paper, b: 2, f: lit(4) } : { m: ID.teal, b: 2, f: lit(4) }); }
    P.loop([].concat(...B), ink);
  }

  function rug(P, L, F) {
    const { X, Y, f, cx, cy, u } = L, z0 = 1.6, z1 = L.tall ? 0.94 : 1.02, hw = L.tall ? 0.98 : 1.0, a = [X(-hw, z0), Y(0, z0), X(hw, z0), Y(0, z0), X(hw, z1), Y(0, z1), X(-hw, z1), Y(0, z1)];
    P.poly(a, { m: ID.white, b: 2, f: F });
    for (let y = FL0(a[1]); y < Math.min(P.H, a[5]); y++) { const z = f * YF / (y + 0.5 - cy), v = (z0 - z) / (z0 - z1); if (v < 0 || v > 1) continue; for (let x = FL0(X(-hw, z)); x <= X(hw, z); x++) {
      const q = (x + 0.5 - cx) * z / f / hw, e = Math.abs(q); if (e > 1) continue;
      let m = ID.red, b = 1; const pat = ((q * 4.5 + 50.5) % 1 + 1) % 1, dia = Math.abs(pat - 0.5) * 2 + Math.abs(v - 0.5) * 3.4;
      if (e > 0.94 || v < 0.08 || v > 0.92) { m = ID.white; b = 1; } else if (e > 0.9 || v < 0.15 || v > 0.85) b = 0; else if (dia < 0.3) { m = ID.white; b = 1; } else if (dia < 0.52) b = 0; else if (dia < 0.78) { m = ID.white; b = 1; }
      if (e > 0.965 && (y & 1)) { m = ID.line; b = 1; }
      P.set(x, y, { m, b, f: clamp(P.F[Math.min(P.F.length - 1, y * P.W + x)] + 18, 0, 250) });
    } }
    P.line(a[0], a[1], a[2], a[3], ink); P.line(a[2], a[3], a[4], a[5], ink); P.line(a[6], a[7], a[0], a[1], ink); L.rug = { y0: a[1], y1: a[5], hw };
  }

  /* ---- what has piled up in here: books, pictures, and music everywhere. The cabin camera (night-px-cams.js) shows the same things in the same places:
     by the door, from the corner to the back: his coat, the door, the bench with the viola case and the metronome, a shelf and pinned music over it */
  /** a sheet of music. q(a, b): metres across and up from its middle -> a point of the picture */
  function sheet(P, q, w, h, turn, seed, f, o) {
    const c = Math.cos(turn), n = Math.sin(turn), pt = (a, b) => q(a * c - b * n, a * n + b * c), A = pt(-w / 2, -h / 2), B = pt(w / 2, -h / 2), C = pt(w / 2, h / 2), D = pt(-w / 2, h / 2), tone = (o && o.b) || 3 + (hash(seed, 1, 94) < 0.4 ? 1 : 0), tallPx = Math.abs(D[1] - A[1]) + Math.abs(D[0] - A[0]), rowsN = clamp(FL0(tallPx / 4), 2, 6);
    const age = hash(seed, 7, 94), old = age > 0.44, pencil = age < 0.16 ? 'red' : age > 0.86 ? 'navy' : age > 0.36 && age < 0.44 ? 'green' : '';
    P.poly(flat4(A, B, C, D), { m: old ? ID.paper : ID.white, b: age > 0.74 && age < 0.86 ? tone - 1 : tone, f });
    for (let i = 0; i < rowsN; i++) { const y = h / 2 - h * (i + 0.9) / (rowsN + 0.6); lin(P, pt(-w * 0.38, y), pt(w * (i === rowsN - 1 ? 0.1 : 0.38), y), lo); for (let k = 0; k < 4; k++) if (hash(i * 5 + k, seed, 95) < 0.55) { const e = pt(w * (-0.32 + 0.2 * k + 0.08 * hash(k, i, seed)), y + h * 0.03 * (hash(k, seed, 96) < 0.5 ? 1 : -1)); P.p(e[0], e[1], { db: -3 }); } }
    if (pencil && tallPx > 9) { const a = pt(-w * 0.3, h * (0.28 - 0.5 * hash(seed, 8, 94))), b = pt(w * 0.24, h * (0.3 - 0.5 * hash(seed, 8, 94))); lin(P, a, b, { m: ID[pencil], b: 4, f }); }
    P.loop(flat4(A, B, C, D), ink); if (o && o.pin) { const e = pt(0, h / 2 - 0.02); P.r(e[0], e[1], 2, 1, { m: ID[['red', 'gold', 'teal', 'navy'][FL0(hash(seed, 9, 94) * 4)]], b: 5, f }); }
  }
  const COVERS = ['red', 'teal', 'slate', 'gold', 'navy', 'green', 'red', 'violet', 'felt', 'rose', 'paper', 'navy', 'teal', 'red'];
  /** books on a shelf from a0 to a1, at height b: upright, a few that lean, a few that lie */
  function books(P, q, a0, a1, b, seed, f, most) {
    let a = a0, i = 0;
    while (a < a1 - 0.03) { const v = hash(i, 1, seed), w = Math.min(a1 - a, 0.035 + 0.035 * hash(i, 2, seed)), h = (most || 0.26) * (0.66 + 0.34 * hash(i, 3, seed)), pen = { m: ID[COVERS[FL0(hash(i, 4, seed) * COVERS.length)]], b: 2 + FL0(hash(i, 5, seed) * 2), f };
      if (v < 0.13 && a + 0.2 < a1) { for (let k = 0; k < 3; k++) { const y = b + 0.045 * k, x = a + 0.02 * hash(k, i, seed); const Q = flat4(q(x, y), q(x + 0.19, y), q(x + 0.19, y + 0.04), q(x, y + 0.04)); P.poly(Q, { m: ID[COVERS[FL0(hash(k, i, seed + 1) * COVERS.length)]], b: 3, f }); P.loop(Q, ink); } a += 0.23; }
      else if (v < 0.24) a += w * 1.4;
      else { const ln = v > 0.88 ? 0.06 : 0, Q = flat4(q(a, b), q(a + w, b), q(a + w + ln, b + h), q(a + ln, b + h)); P.poly(Q, pen); P.loop(Q, ink); const mark = hash(i, 6, seed); if (mark < 0.7) for (const e of mark < 0.3 ? [0.74, 0.24] : [0.72]) { const x = q(a + ln * e, b + h * e), y = q(a + w + ln * e, b + h * e); P.line(x[0] + 1, x[1], y[0] - 1, y[1], mark < 0.5 ? { m: ID.gold, b: 4, f } : { m: ID.paper, b: 4, f }); } a += w + ln; } i++; }
  }
  const plank = (P, q, a0, a1, b, th, f) => { const Q = flat4(q(a0, b - th), q(a1, b - th), q(a1, b), q(a0, b)); P.poly(flat4(q(a0 + 0.02, b - th - 0.05), q(a1 + 0.02, b - th - 0.05), q(a1, b - th), q(a0, b - th)), lo); P.poly(Q, { m: ID.beam, b: 3, f }); P.loop(Q, ink); lin(P, [q(a0, b)[0], q(a0, b)[1] + 1], [q(a1, b)[0], q(a1, b)[1] + 1], hi); };
  const thing = (P, q, a, b, w, h, pen, top) => { const Q = flat4(q(a - w / 2, b), q(a + w / 2, b), q(a + w / 2 * (top || 1), b + h), q(a - w / 2 * (top || 1), b + h)); P.poly(Q, pen); P.loop(Q, ink); };
  /** a picture in its frame, a little crooked. kind: 0 the pond, 1 two people, 2 a viola */
  function framed(P, q, a, b, w, h, turn, kind, f) {
    const c = Math.cos(turn), n = Math.sin(turn), pt = (x, y) => q(a + x * c - y * n, b + x * n + y * c), box = (x, y, k) => flat4(pt(-x, -y), pt(x, -y), pt(x, y), pt(-x, y)); P.poly(box(w / 2, h / 2), { m: kind === 1 ? ID.gold : kind === 2 ? ID.cloth : ID.beam, b: kind === 2 ? 2 : 4, f }); P.loop(box(w / 2, h / 2), ink); const x = w / 2 - 0.025, y = h / 2 - 0.025; P.poly(box(x, y), { m: ID.white, b: 3, f }); P.poly(box(x - 0.02, y - 0.02), { m: kind === 0 ? ID.navy : kind === 1 ? ID.teal : ID.gold, b: kind === 2 ? 2 : 3, f }); P.loop(box(x, y), ink);
    if (kind === 0) { P.poly(flat4(pt(-x + 0.02, -y + 0.02), pt(x - 0.02, -y + 0.02), pt(x - 0.02, -0.02), pt(-x + 0.02, 0.01)), { m: ID.white, b: 4, f }); const g = pt(0.02, 0); P.r(g[0], g[1], 2, 2, { m: ID.red, b: 4, f }); } else if (kind === 1) for (const d of [-0.045, 0.05]) { const e = pt(d, 0.02), g = pt(d, -y + 0.03); P.r(e[0] - 1, e[1], 3, Math.max(2, g[1] - e[1]), { m: d < 0 ? ID.red : ID.gold, b: 4, f }); P.r(e[0], e[1] - 2, 2, 2, { m: ID.brass, b: 6, f }); } else { const e = pt(0, -0.03), g = pt(0, y - 0.04); P.ell(e[0], e[1], 3, 4, { m: ID.brass, b: 4, f }); P.line(e[0], e[1], g[0], g[1], { m: ID.beam, b: 5, f }); }
  }
  /** on the walls, all behind what stands in front of them */
  function onWalls(P, L, Fs, Fb) {
    const { X, Y, K, at, s, u, more } = L, F = (x, y) => clamp(Fs(x, y) - 14, 0, 250), wall = (sd, t0) => (a, b) => at(sd, t0 + a * K(t0), b), back = (a, b) => [X(a, ZB), Y(b, ZB)], G = (x, y) => clamp(Fb(x, y) - 10, 0, 250);
    /* beside the chimney, at the left: a shelf of books over the basket, music pinned under it, two pictures */
    if (!L.tall) {
      plank(P, back, -2.14, -1.4, 1.62, 0.04, G); books(P, back, -2.1, -1.66, 1.62, 71, G, 0.24); thing(P, back, -1.56, 1.62, 0.1, 0.16, { m: ID.brass, b: 3, f: G }, 0.8); thing(P, back, -1.56, 1.78, 0.05, 0.05, { m: ID.iron, b: 3, f: G });
      framed(P, back, -1.96, 2.08, 0.27, 0.22, 0.06, 1, G); framed(P, back, -1.6, 2.1, 0.19, 0.24, -0.05, 2, G);
      for (const [a, b, t, n] of [[-1.98, 1.32, 0.08, 1], [-1.74, 1.2, -0.1, 2], [-1.52, 1.36, 0.05, 3], [-2.0, 0.94, -0.06, 4], [-1.76, 0.82, 0.12, 5]]) sheet(P, (x, y) => back(a + x, b + y), 0.2, 0.28, t, n, G, { pin: true });
      /* at the right: pictures up to the roof, a shelf with jars, a pennant */
      framed(P, back, 1.62, 2.02, 0.3, 0.24, -0.04, 0, G); framed(P, back, 1.97, 1.94, 0.2, 0.26, 0.05, 1, G); framed(P, back, 1.96, 1.58, 0.22, 0.2, -0.07, 2, G); sheet(P, (x, y) => back(1.68 + x, 1.62 + y), 0.19, 0.26, 0.06, 6, G, { pin: true });
      plank(P, back, 1.72, 2.16, 1.18, 0.04, G); for (const [a, m, h] of [[1.8, 'green', 0.14], [1.92, 'gold', 0.1], [2.05, 'rose', 0.16]]) { thing(P, back, a, 1.18, 0.09, h, { m: ID[m], b: 3, f: G }); thing(P, back, a, 1.18 + h, 0.07, 0.03, { m: ID.beam, b: 4, f: G }); } sheet(P, (x, y) => back(1.96 + x, 0.84 + y), 0.19, 0.26, -0.09, 7, G, { pin: true });
    }
    /* by the door, over the bench: pinned music in heaps, a shelf that has too much on it, and the school's pennant */
    { const t0 = L.door.t1 + 0.24 * s, q = wall(-1, t0), end = (PWof(L) - t0) / K(t0);
      for (let i = 0, a = 0.16; a < end; i++, a += 0.2 + 0.06 * hash(i, 1, 97)) for (const b of [1.3, 0.98]) { const n = i * 3 + (b > 1 ? 0 : 1); if (hash(n, 2, 97) < 0.12) continue; const x0 = a + 0.05 * hash(n, 3, 97), y0 = b + 0.09 * (hash(n, 4, 97) - 0.5); sheet(P, (x, y) => q(x0 + x, y0 + y), 0.21, 0.29, 0.34 * (hash(n, 5, 97) - 0.5), 20 + n, F, { pin: true }); }
      plank(P, q, 0.06, end + 0.2, 1.66, 0.045, F); books(P, q, 0.1, 0.52, 1.66, 73, F); thing(P, q, 0.6, 1.66, 0.13, 0.05, { m: ID.iron, b: 2, f: F }); thing(P, q, 0.6, 1.71, 0.1, 0.13, { m: ID.brass, b: 5, f: F }, 0.8); thing(P, q, 0.6, 1.84, 0.06, 0.05, { m: ID.iron, b: 3, f: F }); books(P, q, 0.72, end + 0.1, 1.66, 74, F);
      const A = q(0.12, 2.28), B = q(0.12, 2.0), C = q(0.74, 2.1); P.poly([A[0], A[1], B[0], B[1], C[0], C[1]], { m: ID.red, b: 2, f: F }); const B2 = q(0.19, 2.02), A2 = q(0.19, 2.265); P.poly(flat4(A, B, B2, A2), { m: ID.white, b: 3, f: F }); P.loop([A[0], A[1], B[0], B[1], C[0], C[1]], ink); framed(P, q, 1.0, 2.1, 0.3, 0.24, 0.07, 0, F); }
    /* on the other side, past the couch: a tall bookcase */
    { const t0 = L.win.t1 + (L.tall ? 0.26 : 0.5) * s, q = wall(1, t0), w = 0.86, Q = flat4(q(0, 0), q(w, 0), q(w, 1.98), q(0, 1.98)); P.poly(Q, { m: ID.beam, b: 1, f: F });
      for (let j = 0; j < 5; j++) { const b = 0.1 + 0.38 * j; P.poly(flat4(q(0.04, b), q(w - 0.04, b), q(w - 0.04, b + 0.33), q(0.04, b + 0.33)), { m: ID.line, b: 1, f: F }); books(P, q, 0.05, w - 0.05, b, 75 + j, F, 0.28); plank(P, q, 0.02, w - 0.02, b, 0.045, F); }
      for (const a of [0, w - 0.045]) { const E = flat4(q(a, 0), q(a + 0.045, 0), q(a + 0.045, 2), q(a, 2)); P.poly(E, { m: ID.beam, b: 3, f: F }); P.loop(E, ink); } plank(P, q, -0.03, w + 0.03, 2.02, 0.05, F); thing(P, q, 0.3, 2.02, 0.34, 0.09, { m: ID.cloth, b: 3, f: F }); for (const n of [0, 1, 2]) sheet(P, (x, y) => q(0.62 + x, 2.03 + 0.02 * n + y), 0.24, 0.025, 0.06 * n, 50 + n, F); }
  }
  const PWof = L => L.PW / 2 + 4;
  /** the bench by the door, half behind him. The viola case on it is a plate of its own: when its owner has gone there is an empty place */
  function bench(P, L, Fs) {
    const { s, u, cx, cy, K } = L, t0 = L.door.t1 + 0.3 * s, tE = PWof(L), F = (x, y) => clamp(Fs(x, y) - 10, 0, 250), top = 0.47, tm = t0 + 0.5 * s, q = (a, h, dp) => { const t = t0 + a * K(t0); return [cx - lerp(t, tm + 0.07 * s + (t - tm) * 1.16, dp), cy + (YF - h) * K(t) * (1 + 0.22 * dp)]; }, end = (tE - t0) / K(t0), Q = (a, b, c, d, pen) => face(P, a, b, c, d, pen);
    P.poly([].concat(q(-0.04, 0, 0), q(end, 0, 0), q(end, 0, 1.15), q(-0.06, 0, 1.15)), { on: ID.floor, f: 246 });
    /* under it: books, a heap of music, boots */
    Q(q(0.06, 0, 0.15), q(0.14, 0, 0.15), q(0.14, top, 0.15), q(0.06, top, 0.15), { m: ID.beam, b: 1, f: 246 });
    { const w = (a, b) => q(a, b, 0.55); for (let k = 0; k < 5; k++) { const a = 0.2 + 0.03 * hash(k, 1, 98), E = flat4(w(a, 0.05 * k), w(a + 0.3, 0.05 * k), w(a + 0.3, 0.05 * k + 0.045), w(a, 0.05 * k + 0.045)); P.poly(E, { m: ID[['navy', 'gold', 'red', 'teal', 'violet'][k]], b: 3, f: (x, y) => clamp(F(x, y) + 20, 0, 250) }); P.loop(E, ink); } books(P, w, 0.56, 0.96, 0, 79, (x, y) => clamp(F(x, y) + 22, 0, 250), 0.3); }
    /* the top, and the board at its front */
    Q(q(-0.02, top, 0), q(end, top, 0), q(end, top, 1), q(-0.02, top, 1), { m: ID.beam, b: 3, f: F }); Q(q(-0.02, top - 0.07, 1), q(end, top - 0.07, 1), q(end, top, 1), q(-0.02, top, 1), { m: ID.beam, b: 2, f: F }); lin(P, q(0, top - 0.008, 1), q(end, top - 0.008, 1), hi); lin(P, q(0, top, 0.5), q(end, top, 0.5), lo);
    Q(q(0.03, 0, 1), q(0.12, 0, 1), q(0.12, top - 0.07, 1), q(0.03, top - 0.07, 1), { m: ID.beam, b: 2, f: F });
    /* music all over it, some of it on its way down */
    const flatOn = (a, d) => (x, y) => q(a + x, top + 0.004, d + y * 2.2), over_ = a => (x, y) => q(a + x, top - 0.13 + y, 1.03);
    for (const [a, d, t, n] of [[0.1, 0.3, 0.5, 30], [0.26, 0.72, -0.3, 31], [0.6, 0.25, 0.2, 32], [1.0, 0.8, 0.7, 33], [1.3, 0.3, -0.5, 34]]) sheet(P, flatOn(a, d), 0.22, 0.3, t, n, F, { b: 4 });
    /* the place where the case lies: paler, where there's no dust */
    const prof = e => (e < 0.16 ? 0.6 + 2 * e : e < 0.34 ? 0.92 : e < 0.46 ? 0.92 - 2.2 * (e - 0.34) : e < 0.62 ? 0.66 + 1.3 * (e - 0.46) : 0.87 - 1.25 * (e - 0.62)), N = 14, c0 = 0.3, len = 1.16, row = (h, d) => { const o = []; for (let i = 0; i <= N; i++) { const e = i / N, w = 0.36 * Math.max(0.3, prof(1 - e)); o.push(q(c0 + len * e, h, 0.5 + d * w)); } return o; }, flat = (a, b) => [].concat(...a, ...b.slice().reverse());
    P.poly(flat(row(top, 1), row(top, -1)), { on: ID.beam, db: 1 });
    const B = L.caseP = new Plate(P.W, P.H), h1 = top + 0.17, side = flat(row(top, 1), row(h1, 1)), lid = flat(row(h1, 1), row(h1, -1)); B.poly(side, { m: ID.cloth, b: 2, f: F }); B.poly(lid, { m: ID.cloth, b: 4, f: F }); B.loop(side, ink); B.loop(lid, ink);
    { const e = row(top + 0.1, 1); for (let i = 0; i < N; i++) B.line(e[i][0], e[i][1], e[i + 1][0], e[i + 1][1], ink); const g = row(h1, 0.72); for (let i = 1; i < N - 1; i++) B.line(g[i][0], g[i][1], g[i + 1][0], g[i + 1][1], lo); for (const i of [3, 9]) { const a = e[i]; B.r(a[0] - 1, a[1] - 2 * u, 2 * u + 1, 3 * u + 1, { m: ID.brass, b: 5, f: F }); } const a = e[5], b = e[7]; B.bar(a[0], a[1] + 2 * u, b[0], b[1] + 2 * u, Math.max(1, 1.6 * u), { m: ID.felt, b: 4, f: F }); }
    sheet(B, (x, y) => q(0.62 + x, h1 + 0.004, 0.45 + y * 2), 0.2, 0.28, 0.9, 41, F, { b: 4 });
    for (const [a, n] of [[0.2, 35], [0.84, 36]]) sheet(P, over_(a), 0.2, 0.27, 0.1 * (n & 1 ? 1 : -1), n, F, { b: 3 });
  }
  /** on the boards: music that the draft has carried off, his boots, a pile of books that has become a table, a cushion before the fire */
  function onTheFloor(P, L, Fo) {
    const { X, Y, s, u } = L, flatOn = (x, z) => (a, b) => [X(x + a, z + b), Y(0, z + b)], F = (x, y) => clamp(Fo(x, y) - 12, 0, 250), up = (x, z) => (a, b) => [X(x + a, z), Y(b, z)], k = L.tall ? 0.56 : 1;
    for (const [x, z, t, n] of [[-1.52, 1.72, 0.4, 60], [-1.3, 1.5, -0.7, 61], [-1.72, 1.42, 1.1, 62], [-1.24, 1.22, 0.2, 63], [-1.62, 1.2, -0.3, 64], [1.34, 1.62, 0.9, 65], [1.2, 1.3, -0.4, 66]]) sheet(P, flatOn(x * k, z), 0.21, 0.29, t, n, F, { b: 3 });
    if (L.tall) return;
    { const w = up(-1.98, 2.2), G = (x, y) => clamp(F(x, y) + 4, 0, 250); let y = 0; for (let i = 0; i < 6; i++) { const h = 0.045 + 0.02 * hash(i, 1, 99), a = 0.03 * (hash(i, 2, 99) - 0.5); const E = flat4(w(a - 0.15, y), w(a + 0.15, y), w(a + 0.15, y + h), w(a - 0.15, y + h)); P.poly(E, { m: ID[['navy', 'gold', 'red', 'teal', 'paper', 'violet'][i]], b: 3, f: G });
        for (const e of i % 3 === 1 ? [-0.09, 0.07] : i % 3 === 2 ? [-0.02] : [-0.11, -0.08]) { const A = w(a + e, y), B = w(a + e + 0.022, y + h); P.r(A[0], B[1], Math.max(1, B[0] - A[0]), A[1] - B[1], { m: ID[['gold', 'red', 'paper', 'gold', 'rose', 'paper'][i]], b: 4, f: G }); } P.loop(E, ink); y += h; }
      thing(P, w, -0.02, y, 0.1, 0.11, { m: ID.navy, b: 4, f: G }); { const A = w(-0.065, y + 0.075), B = w(0.025, y + 0.045); P.r(A[0] + 1, A[1], B[0] - A[0] - 1, Math.max(1, B[1] - A[1]), { m: ID.white, b: 4, f: G }); } }
    { const w = up(1.52, 1.95), G = F; thing(P, w, 0, 0, 0.44, 0.14, { m: ID.green, b: 3, f: G }, 0.86); for (let i = 1; i < 5; i++) lin(P, w(-0.2 + 0.08 * i, 0.01), w(-0.18 + 0.075 * i, 0.13), { m: i & 1 ? ID.gold : ID.paper, b: 4, f: G }); lin(P, w(-0.2, 0.07), w(0.2, 0.07), { m: ID.paper, b: 4, f: G }); }
  }

  /** his coat on a peg between the corner and the door, a red scarf over it. From far away it's a person */
  function coat(P, L) {
    if (L.tall) return; const { s, u, cx, cy, K } = L, t = L.xc + 0.31 * s, k = K(t), x = cx - t, y = h => cy + (YF - h) * k, F = 126, w = 0.15 * k;
    P.inked([x - w * 1.6, y(1.72), w * 3.2, y(0.7) - y(1.72)], q => {
      q.poly([x - w * 0.35, y(1.62), x + w * 0.35, y(1.62), x + w * 1.05, y(1.5), x + w * 1.3, y(0.98), x + w * 0.95, y(0.96), x + w * 0.9, y(0.78), x - w * 0.95, y(0.76), x - w * 1.0, y(0.97), x - w * 1.35, y(0.95), x - w * 1.05, y(1.49)], { m: ID.navy, b: 2, f: F });
      q.poly([x + w * 0.5, y(1.55), x + w * 1.05, y(1.5), x + w * 1.3, y(0.98), x + w * 0.95, y(0.96)], { db: 1 }); q.line(x, y(1.56), x + w * 0.05, y(0.78), { m: ID.line, b: 0 }); for (const h of [1.38, 1.22, 1.06]) q.r(x + w * 0.12, y(h), u, u, { m: ID.gold, b: 4, f: F }); q.line(x - w * 0.75, y(1.4), x - w * 0.8, y(0.98), { m: ID.line, b: 0 }); q.line(x + w * 0.7, y(1.36), x + w * 0.86, y(0.98), { m: ID.line, b: 0 });
      q.poly([x - w * 0.42, y(1.63), x + w * 0.42, y(1.63), x + w * 0.5, y(1.55), x + w * 0.16, y(1.5), x - w * 0.12, y(1.5), x - w * 0.5, y(1.55)], { m: ID.red, b: 3, f: F }); for (const [a, b, e] of [[-0.5, -0.14, 1.1], [0.16, 0.46, 1.2]]) { q.poly([x + w * a, y(1.56), x + w * b, y(1.54), x + w * (b + 0.06), y(e), x + w * a, y(e - 0.02)], { m: ID.red, b: 2, f: F }); q.r(x + w * a, y(e + 0.08), w * (b - a) + 1, Math.max(1, u), { m: ID.white, b: 2, f: F }); }
    });
    P.r(x - u, y(1.7), 2 * u, y(1.62) - y(1.7), { m: ID.beam, b: 3, f: F });
  }

  /** logs on two iron dogs. front: only the ones that lie before the flames */
  function logs(P, x, y, half, u, front, f) {
    const r = Math.max(1.5, half * 0.13), log = (x0, y0, x1, y1, b, q) => { q.bar(x0, y0, x1, y1, r * 2, { m: ID.beam, b, f }); q.ell(x0, y0, r * 0.75, r, { m: ID.beam, b: b + 2, f }); q.ell(x0, y0, r * 0.32, r * 0.5, { m: ID.beam, b, f }); q.bar(x0 + r, y0 - r * 0.7, x1 - r * 0.3, y1 - r * 0.7, Math.max(1, u), { db: 1 }); for (let i = 1; i < 5; i++) q.bar(lerp(x0, x1, i / 5.2), lerp(y0, y1, i / 5.2) + r * (i & 1 ? 0.35 : -0.1), lerp(x0, x1, i / 5.2 + 0.11), lerp(y0, y1, i / 5.2 + 0.11) + r * (i & 1 ? 0.35 : -0.1), Math.max(1, u), { db: -2 }); };
    P.inked([x - half * 1.3, y - r * 7, half * 2.6, r * 8], q => {
      if (!front) { log(x - half * 0.62, y - r * 3.1, x + half * 0.72, y - r * 2.7, 0, q); return; }
      log(x - half * 0.95, y - r * 1.2, x + half * 0.28, y - r * 1.05, 1, q); log(x + half * 0.02, y - r * 1.1, x + half * 0.98, y - r * 1.6, 1, q);
    });
    if (front) for (const sd of [-1, 1]) { const X = R(x + sd * half * 1.12); P.inked([X - 4 * u, y - r * 4.4, 9 * u, r * 5], q => { q.r(X - (u >> 1), y - r * 3.2, Math.max(1, u), r * 3.2, { m: ID.iron, b: 2, f }); q.ell(X, y - r * 3.6, Math.max(1, r * 0.55), Math.max(1, r * 0.55), { m: ID.brass, b: 1, f }); q.r(X - r * 0.8, y - 1, r * 1.6, Math.max(1, u), { m: ID.iron, b: 2, f }); }); }
  }

  /* ---- the middle, for one frame */
  const STAR = ['....k....', '...kak...', 'kkkabkkkk', 'kaabbbbck', '.kabbbck.', '..kbbck..', '.kabkbck.', '.kbk.kck.', '.kk...kk.'];
  let star = null; const starOf = n => { if (!star || star.n !== n) { const a = V6.sprite(STAR, { k: INK, a: FL[5], b: FL[4], c: FL[3] }); star = V6.make(9 * n, 9 * n, q => { for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const c = a.get(x, y); if (c) q.r(x * n, y * n, n, n, c); } }); star.n = n; } return star; };
  /** how many pixels the middle's picture moves when his head goes from the front to one side; and how far a walk may turn it, where 1 is as far as he can look */
  room.turn = () => (R(W * 1.7) - W) / 2; room.most = () => 1 + R(W * 0.12) / room.turn();
  function pan(L, v) { const h = v.head || [0, 0], m = room.turn(), q = L.more / m; return [clamp(R(L.more + m + clamp(h[0], -1 - q, 1 + q) * m), 0, L.PW - W), R(L.pad + clamp(h[1] || 0, -1, 1) * L.pad)]; }
  /* where the ones who got in stand, by the embers: metres */
  const AFTER = { backup: [-1.28, 1.72, 1.86], brace: [1.12, 1.78, 1.84], case: [0.46, 1.42, 1.3], resurfacer: [0.05, 1.3, 1.2], asleep: [0.76, 1.76, 1.86] };
  room.middle = function (g, v) {
    room.build(g.W, g.H); if (!M) { M = paintMiddle(); finishMiddle(M); }
    const L = M, [sx, sy] = pan(L, v), u = L.u, n = L.n, P = L.P; dawnTo(v.dawn || 0); lightFire(v, 6);
    const day = v.dawn || 0, storm = v.storm || 0;
    TC.fill(0); TC[0] = day > 0.55 ? 1 : 0; TC[5] = 2; TC[6] = day > 0.4 ? 4 : 0; TC[7] = day > 0.4 ? 4 : 0; TC[8] = day > 0.4 ? 4 : 1; TC[9] = day > 0.4 ? 5 : 0; TC[10] = day > 0.4 ? 2 : 0; TC[11] = day > 0.4 ? 6 : 0;
    const lamp = v.lamp || 0; if (lamp > 0.02) for (let i = 0; i < 256; i++) TD[i] = i === 254 ? R(1.6 * lamp) : clamp(FL0((lamp * 4.6) - i / 34), 0, 5) || (lamp > 0.4 ? 1 : 0);
    show(g, P, sx, sy, TF, TC, lamp > 0.02 ? TD : null);
    /* the plush toys, lit by the clock, the fire, the bulbs, and the morning. Freddy's nose can be pressed: flat for a moment, then a little too tall, then himself again */
    { const b = v.boop || 0, k = !V6.motion ? 0 : b > 0.55 ? 1 : b > 0.2 ? 2 : 0, light = 0.36 + 0.2 * (v.fire || 0) + 0.34 * lamp + 0.35 * day;
      for (const t of L.toys) putToy(g, t, sx, sy, light);
      putToy(g, L.boop[k], sx, sy, light); }
    g.push(-sx, -sy);
    /* outside the window there's nearly nothing to see by night. Snow, when it's light. The morning */
    const pane = L.pane, isOut = (x, y) => { if (x < 0 || y < 0 || x >= P.W || y >= P.H) return false; const i = y * P.W + x, c = P.C[i], m = P.A[i] >> 5; return c > 8 && c < 11 || m >= SKY[0] && m <= MOONS[2]; };
    g.pop(); if (!v.loose) show(g, L.caseP, sx, sy, TF, TC, lamp > 0.02 ? TD : null, true); g.push(-sx, -sy);
    flakes(g, pane, isOut, v, u, storm); if (day > 0.4) flakes(g, L.outDoor, isOut, v, u, storm);
    /* the fire, and the logs before it */
    const fr = L.fire, clip = [L.open[0], L.open[1], L.open[2] - L.open[0], L.open[3] - L.open[1]];
    if (v.figs) for (const q of v.figs) if (q.place === 'chimney') { g.push(0, 0, clip); px.draw(q.id, g, { place: 'chimney', x: fr.x, y: L.open[1], h: R((L.open[3] - L.open[1]) * 1.06), t: q.t === undefined ? v.t : q.t, u: q.u, light: q.light || (v.fire > 0.12 ? 'fire' : 'dark'), face: q.face, k: q.k }); g.pop(); }
    embers(g, fr.x, fr.y - 2 * u, R(fr.half * 0.8), v, u, 62); fire(g, 'mid', fr.x, fr.y, fr.half, fr.h * seen(v.fire), v, u, clip); show(g, L.front, sx, sy, TF, TC, null, true); embers(g, fr.x, fr.y - u, R(fr.half * 0.7), v, u, 66); sparks(g, fr.x, fr.y, fr.half, fr.h, v, u, 3); if (v.soot > 0.02) soot(g, clip, v, u, 7);
    /* the clock */
    const C = L.clock, on = !v.ring || !V6.motion || (FL0(v.t * 5) & 1) === 0, jig = v.ring && V6.motion ? ((FL0(v.t * 14) & 1) * 2 - 1) * n : 0; glow(g, C.x + C.w / 2, C.y + C.h / 2, C.w * 0.72, C.h * 1.05, v);
    g.r(C.x + 2 * n + jig, C.y + 2 * n, C.w - 4 * n, C.h - 6 * n, S0); if (on) digits(g, v.clock, C.x + (C.w + R(digitsWide(v.clock) * n)) / 2 + jig, C.y + R((C.h - 4 * n - 9 * n) / 2) + n, n, FL[3]);
    /* one star for each of them that he beat */
    const hang = starOf(n), ns = Math.min(5, R(v.stars || 0)); for (let i = 0; i < ns; i++) { const x = R(L.cx + (i - 2) * (L.mantel.x1 - L.mantel.x0) * 0.17), l = [3, 6, 2, 7, 4][i] * n, sw = V6.motion ? R(Math.sin(v.t * 0.9 + i * 2) * 0.7) : 0; g.vl(x, L.mantel.y1 - n, l + n, PL[3]); g.blit(hang, x - 4 * n + sw, L.mantel.y1 + l); }
    /* the bulbs: only when they're on. In the dark there's a wire up there, no more */
    if (lamp > 0.3 || v.ring && on || day > 0.4) L.bulbs.forEach((b, i) => bulb(g, b[0], b[1], n, lamp > 0.3 || (v.ring && on), V6.motion ? Math.sin(v.t * 1.1 + i * 2.4) > -0.5 : 1));
    if (v.figs) for (const q of v.figs) if (q.place === 'after' || q.place === 'asleep') { const o = room.stand(q.place === 'asleep' ? 'asleep' : q.id, 'middle', v); px.draw(q.id, g, { place: q.place, x: o.x + sx, y: o.y + sy, h: o.h, t: q.t === undefined ? v.t : q.t, u: q.u, light: q.light || (v.fire > 0.15 ? 'fire' : 'dark'), face: q.face || (q.place === 'after' && AFTER[q.id][0] < 0 ? 1 : -1), k: q.k }); }
    g.pop();
  };
  function finishMiddle(L) {
    const P = L.P, fr = L.fire, u = L.u;
    L.open = [R(L.X(-0.62, ZF)), R(L.Y(0.93, ZF)) + 1, R(L.X(0.62, ZF)), R(L.Y(0.075, ZF))];
    logs(P, fr.x, fr.y, fr.half, u, false, 40); L.front = new Plate(L.PW, L.PH); logs(L.front, fr.x, fr.y, fr.half, u, true, 46);
  }
  /** draw something, but only where it's really outside: behind the bars, the frost, and the frame */
  function inside(g, b, isOut, draw) {
    const s = px.scratch(b.w, b.h); s.push(-b.x, -b.y); draw(s); s.pop();
    const X = b.x + g.ox, Y = b.y + g.oy, i0 = Math.max(0, g.cx0 - X), i1 = Math.min(b.w, g.cx1 - X);
    for (let j = Math.max(0, g.cy0 - Y), e = Math.min(b.h, g.cy1 - Y); j < e; j++) for (let i = i0, r = j * b.w + i0, d = (Y + j) * g.W + X + i0; i < i1; i++, r++, d++) { const c = s.buf[r]; if (c !== 0 && isOut(b.x + i, b.y + j)) g.buf[d] = c; }
    px.free(s);
  }
  /** snow past a window: a few flakes, or a storm that drives them sideways */
  function flakes(g, b, isOut, v, u, storm, P) {
    const n = R((b.w * b.h) / (420 * u * u) * (0.5 + 3.2 * storm)), C = v.dawn > 0.4 ? FL[5] : NI[4], t = V6.motion ? v.t : 3, lit = (x, y) => { const f = P.F[y * P.W + x]; return f >= LAMP && f < NO; };
    for (let i = 0; i < n; i++) { const sp = 7 + 9 * hash(i, 1, 81) + 26 * storm, dr = 3 + 60 * storm, a = hash(i, 2, 81), y = ((a * b.h + t * sp * u) % b.h), x = (((hash(i, 3, 81) * b.w - t * dr * u * (0.6 + a)) % b.w) + b.w) % b.w, X = R(b.x + x), Y = R(b.y + y), l = storm > 0.4 ? 1 + FL0(hash(i, 4, 81) * 3) : 1; for (let k = 0; k < l * u; k++) if (isOut(X + k, Y)) g.r(X + k, Y, 1, u, P && v.lit && lit(X + k, Y) ? SL[7] : C); }
  }
  /** soot that comes down the chimney: dark lumps, and dust that catches the light */
  function soot(g, b, v, u, seed) {
    if (!V6.motion) { for (let i = 0; i < 14; i++) g.r(b[0] + hash(i, 1, seed) * b[2], b[1] + hash(i, 2, seed) * b[3] * 0.8, u + (i & 1), u, i % 3 ? DEEP : PL[4]); return; }
    const n = R(10 + 26 * v.soot); for (let i = 0; i < n; i++) { const p = v.t * (1.1 + 0.8 * hash(i, 3, seed)) + hash(i, 4, seed), a = p % 1, j = FL0(p); if (hash(i, j, seed) > v.soot * 1.1) continue; const x = b[0] + b[2] * (0.14 + 0.72 * hash(i, j + 9, seed)), y = b[1] + b[3] * a * a, w = u * (hash(i, 5, seed) < 0.25 ? 2 : 1); g.r(x, y, w, w, i % 4 === 0 ? SL[5] : i % 4 === 1 ? PL[4] : S0); }
  }
  /** what a lit clock does to the dark round it */
  const DARKS = new Map([[col(K0), PAL.flameDeep], [col(S0), PAL.flameDeep], [col(DEEP), PAL.flameDeep], [col(NI[2]), PAL.flameDeep], [col(SL[1]), GR[0]], [col(SL[2]), GR[0]], [col(INK), GR[0]], [col(WD[0]), GR[0]], [col(PL[2]), FL[0]], [col(WD[1]), FL[0]]].map(e => [e[0], col(e[1])]));
  function glow(g, cx, cy, rx, ry) { for (let y = R(cy - ry); y <= cy + ry; y++) for (let x = R(cx - rx); x <= cx + rx; x++) { const d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (d >= 1 || bay(x, y) > (1 - d) * 1.5) continue; const c = DARKS.get(g.get(x, y)); if (c) g.p(x, y, c); } }
  /* ==================================================================== 5. WHAT THE CLOSE PICTURES SHARE
     Each looks straight at a wall: pm art px to a metre on it, D metres away, the eye at (vx, vy). The fire is out of the picture, to one side.
     Four more ways that aren't the fire's: 251 .. 254 are the flashlight's, from its brightest to its rim, on what is outside. Without it, outside is black. */
  const LAMP = 251;
  /** upright boards that face us. holes: what stands in front of them doesn't have to be painted */
  function planks(P, x0, x1, y0, y1, w, seed, F, u) {
    let x = x0, i = 0;
    while (x < x1 - 1) {
      const bw = Math.min(x1 - x, Math.max(5, R(w * (0.8 + 0.5 * hash(i, 1, seed))))), v = hash(i, 2, seed), b = v < 0.2 ? 0 : v < 0.84 ? 1 : 2;
      P.r(x, y0, bw, y1 - y0, { m: ID.wall, b, f: F }); P.vl(x, y0, y1 - y0, ink); if (v > 0.45) P.vl(x + 1, y0, y1 - y0, hi);
      for (let k = 0; k < 2; k++) if (hash(i, 3 + k, seed) < 0.55) { const y = R(lerp(y0, y1, 0.08 + 0.42 * (k + hash(i, 5 + k, seed)))); P.hl(x, y, bw, ink); P.hl(x + 1, y + 1, bw - 1, hi); for (const q of [x + 2 * u, x + bw - 3 * u]) { P.r(q, y + 3 * u, u, u, lo2); P.r(q, y - 4 * u, u, u, lo2); } }
      for (let k = 0; k < 3; k++) if (hash(i, 9 + k, seed) < 0.6) { const y = R(lerp(y0, y1, hash(i, 13 + k, seed))), l = R(w * (0.6 + 1.4 * hash(i, 17 + k, seed))), q = x + 2 + FL0(hash(i, 21 + k, seed) * (bw - 4)); P.vl(q, y, l, lo); if (k === 0 && bw > 9) { P.ell(q, y + l, u, u + 1, lo); P.vl(q + 1, y + l + 2 * u, l >> 1, lo); } }
      x += bw; i++;
    }
  }
  /** the leaf of a door or a shutter in space. o: { x: its hinge, dir: where its free edge is when it's shut, len, y0, y1, d: how far away in the picture's own px, vx, vy }. a: how far it's open, in degrees, toward us.
      -> (q 0 .. 1 from the hinge, y) -> [x, y] on the picture */
  function swing(o, a) { const c = Math.cos(a * Math.PI / 180), n = Math.sin(a * Math.PI / 180); return (q, y, out) => { const X = o.x + o.dir * o.len * q * c - o.dir * (out || 0) * n, dz = o.len * q * n - (out || 0) * c, k = o.d / Math.max(o.d * 0.2, o.d - dz); return [o.vx + (X - o.vx) * k, o.vy + (y - o.vy) * k]; }; }
  /** what the flashlight does outside: TF's last four numbers */
  function lantern(on) { TF[LAMP] = on ? 7 : 0; TF[LAMP + 1] = on ? 6 : 0; TF[LAMP + 2] = on ? 5 : 0; TF[LAMP + 3] = on ? 3 : 0; }
  const outTones = v => { const day = (v.dawn || 0) > 0.4; TC[9] = day ? 5 : 0; TC[10] = day ? 2 : 0; TC[8] = day ? 5 : 1; TC[7] = day ? 5 : 0; TC[6] = day ? 3 : 0; TC[2] = day ? 7 : 1; TC[12] = day ? 4 : 0; };
  const overs = {};
  /** a plate for what moves, painted again only when it has moved. key: whose, id: how it stands now */
  function over(key, id, draw) { let o = overs[key]; if (!o || o.P.W !== W || o.P.H !== H) o = overs[key] = { P: new Plate(W, H), id: null }; if (o.id !== id) { o.P.A.fill(0); o.P.C.fill(0); o.P.F.fill(NO); draw(o.P); o.id = id; } return o.P; }
  /** no holes: a pixel that nothing was painted on gets the line's dark */
  function solid(P) { const a = P.A; for (let i = 0; i < a.length; i++) if (!a[i]) a[i] = ID.line << 5; return P; }
  const face = (P, a, b, c, d, pen, line) => { P.poly(flat4(a, b, c, d), pen); if (line !== false) P.loop(flat4(a, b, c, d), ink); };

  /* ==================================================================== 6. THE DOOR
     It hangs open on its left side: the latch is broken, and only he can hold it shut. What was its outside catches the fire. Behind it a path runs down between the firs, and only the flashlight shows who is on it. */
  const lowFoot = () => { const a = px.area; return a && a.h < 160 && a.w > a.h * 1.9 ? a.y + a.h : 0; };
  /** the painted door. It is painted again when the free part of a low screen ends somewhere else */
  const doorway = () => { const f = lowFoot(); if (!DO || DO.low !== f) { DO = paintDoor(1); DO.low = f; DO.again = ++doors; } return DO; }; let doors = 0;
  /** the same door from right behind it, with his weight on it: he has stepped up to it to hold it shut */
  const CLOSE = 1.5, upClose = () => { if (!DC) { DC = paintDoor(H > W * 1.1 ? 1.34 : CLOSE); DC.again = ++doors; } return DC; };
  function layDoor(near) {
    /* on a low, wide screen the tablet's tab covers the foot of the picture: the sill ends above it */
    const tall = H > W * 1.1, low = lowFoot(), pm = low ? Math.min(H * 0.385, (low - 2) / 2.24) : Math.min(H * 0.385, W * 0.55), y1 = low ? R(low - 0.25 * pm) : R(H * (tall ? 0.72 : 0.835)), wd = 1.12 * pm, hd = 1.98 * pm, u = edge(), x0 = R(W * (tall ? 0.47 : 0.455) - wd / 2), D = 2.25;
    if (near > 1) { const p = pm * near, y = R(H * (tall ? 0.43 : 0.46) + 1.15 * p), w = 1.12 * p, x = R(W * 0.49 - w / 2); return { tall, pm: p, y1: y, y0: R(y - 1.98 * p), x0: x, x1: R(x + w), wd: w, hd: 1.98 * p, u, D: D / near, vx: x + w * 0.44, vy: y - 1.15 * p, corner: R(Math.min(W + 9, x + w + 1.02 * p)) }; }
    return { tall, pm, y1, y0: R(y1 - hd), x0, x1: R(x0 + wd), wd, hd, u, D, vx: x0 + wd * 0.44, vy: y1 - 1.15 * pm, corner: R(Math.min(W + 9, x0 + wd + 1.02 * pm)) };
  }
  function paintDoor(near) {
    const L = layDoor(near), P = new Plate(W, H), { pm, x0, x1, y0, y1, wd, hd, u, D, vx, vy, corner } = L, mid = (x0 + x1) / 2, post = R(0.15 * pm);
    /* the fire is behind us at the right. What is right of the coat stands in the chimney's shadow, with a hard edge */
    const lit = (X, Y2, Z, nx, ny, nz) => { const dx = 1.75 - X, dy = 0.5 - Y2, dz = 1.75 - Z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2); return way(2.9 * Math.max(0.03, (dx * nx + dy * ny + dz * nz) / d) / d2); };
    const cut = L.cut = corner - pm * 0.17, F = (x, y) => { const X = (x - mid) / pm, h = (y1 - y) / pm; return rim(lit(X, h, 0, 0, 0, 1) + (x > cut + (y1 - y) * 0.1 ? 62 : 0), x, y); };
    const floorAt = y => 1.15 * pm * D / Math.max(1, y + 0.5 - vy), Fl = (x, y) => { const z = floorAt(y), X = (x + 0.5 - vx) * z / (pm * D) + (vx - mid) / pm; return rim(lit(X, 0, D - z, 0, 1, 0) - 6, x, y); };
    planks(P, 0, Math.min(W, corner), 0, y1, 0.165 * pm, 83, F, u);

    /* ---- outside: the path, the firs that stand along it, the sky between them */
    const q = new Plate(x1 - x0, y1 - y0), ow = q.W, oh = q.H, hz = R(vy - y0 + pm * 0.04), gy = z => vy - y0 + 1.32 * pm * D / z, gx = (X, z) => vx - x0 + X * pm * D / z, bend = z => 0.26 * Math.sin(z * 0.62) - 0.1;
    sky(q, 0, 0, ow, hz + 2, 23, u, { stars: 0.5 });
    for (let y = hz; y < oh; y++) { const z = 1.32 * pm * D / Math.max(0.7, y + 0.5 - hz + pm * 0.04); for (let x = 0; x < ow; x++) q.set(x, y, { m: ID.snow, b: 2, f: NO, c: 9 }); }
    for (let i = 0, x = -3; x < ow + 5; i++) { const h = R(pm * (0.3 + 0.22 * hash(i, 1, 41))); fir(q, x, hz + 2, h, 420 + i, { f: NO, c: 10, sb: 2, snow: false }); x += h * 0.3; }
    /* the path: trodden, darker than the snow beside it, its edges banks */
    const edgeL = z => gx(bend(z) - 0.52, z), edgeR = z => gx(bend(z) + 0.5, z);
    for (let y = hz + 1; y < oh; y++) { const z = 1.32 * pm * D / Math.max(0.7, y + 0.5 - (vy - y0)); if (z > 26) continue; const a = R(edgeL(z)), b = R(edgeR(z)); for (let x = a; x <= b; x++) q.set(x, y, { m: ID.snow, b: 1, f: NO, c: 9 }); q.r(a - Math.max(1, R(3 / z * u)), y, Math.max(1, R(4 / z * u)), 1, { m: ID.snow, b: 3 }); q.r(b, y, Math.max(1, R(3 / z * u)), 1, { m: ID.snow, b: 0 }); }
    for (let i = 0, z = 2.5; z < 13; i++, z *= 1.13) { const X = bend(z) + (i & 1 ? 0.17 : -0.17), w = Math.max(1, 0.13 * pm * D / z), h = Math.max(1, 0.1 * pm * D / z * 0.6); q.ell(gx(X, z), gy(z), w, h, { m: ID.snow, b: 0 }); if (h > 1.5) q.hl(gx(X, z) - w, gy(z) + h, w * 2, { m: ID.snow, b: 3 }); }
    /* the firs: far ones first */
    [[13, -1.5, 5.4, 1], [12, 1.7, 5, 2], [9.4, 1.55, 5.6, 3], [8.4, -1.62, 6.2, 4], [6.2, 1.86, 5.2, 5], [5.2, -1.86, 6.4, 6]].forEach(([z, X, h, sd]) => fir(q, gx(X, z), gy(z), h * pm * D / z, 700 + sd, { f: NO, c: 10, sb: 4, side: X < 0 ? 1 : -1, wide: 0.2 }));
    /* where the flashlight's light falls: a round pool of it, bright on the snow that is near, weak on the firs, nothing beside it */
    { const lx = gx(0.02, 5), ly = vy - y0 + pm * 0.16, rx = pm * 0.57, ry = pm * 0.8;
      for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
        const i = y * ow + x, isG = (q.A[i] >> 5) === ID.snow && q.C[i] === 9; if (!isG && q.C[i] !== 10) continue;
        const d = Math.hypot((x + 0.5 - lx) / rx, (y + 0.5 - ly) / ry) + (bay(x, y) - 0.5) * 0.06; if (d > 1) continue;
        const z = 1.32 * pm * D / Math.max(0.7, y + 0.5 - (vy - y0)) * (1 + (bay(x, y) - 0.47) * 0.34), k = isG ? (z < 4.6 ? 0 : z < 8 ? 1 : z < 14 ? 2 : 3) : d < 0.7 ? 2 : 3; q.F[i] = LAMP + Math.min(3, k + (d > 0.84 ? 1 : 0));
      } }
    P.paste(q, x0, y0); L.out = { x: x0, y: y0, w: ow, h: oh }; L.at = (u2) => { const z = 12.5 * Math.pow(3.7 / 12.5, clamp(u2, 0, 1)); return { x: x0 + gx(bend(z), z), y: y0 + gy(z), h: 1.86 * pm * D / z }; };

    /* ---- the wall's thickness at the left of the opening, and the step */
    const rv = Math.max(3, R(0.07 * pm)); P.poly([x0, y0, x0 + rv, y0 + rv * 0.8, x0 + rv, y1 - rv * 0.4, x0, y1], { m: ID.beam, b: 1, f: LAMP + 2, c: 7 }); P.vl(x0 + rv, y0 + rv * 0.8, y1 - y0 - rv * 1.2, ink); P.poly([x0, y0, x1, y0, x1, y0 + rv * 0.8, x0 + rv, y0 + rv * 0.8], { m: ID.beam, b: 1, f: LAMP + 2, c: 6 }); P.hl(x0 + rv, y0 + rv * 0.8, ow - rv, ink);
    /* the frame: two posts and a heavy beam across them */
    const beamY = Math.max(-post, y0 - post);
    for (const [x, w] of [[x0 - post, post], [x1, post]]) { P.r(x, y0 - 2, w, y1 - y0 + 2, { m: ID.beam, b: 2, f: F }); P.vl(x, y0 - 2, y1 - y0 + 2, ink); P.vl(x + w, y0 - 2, y1 - y0 + 2, ink); P.vl(x + w - 1, y0, y1 - y0, hi); P.vl(x + w - 1 - 2 * u, y0 + pm * 0.5, pm * 0.7, lo); P.vl(x + 3 * u, y0 + pm * 0.2, pm * 0.5, lo); P.ell(x + w * 0.5, y0 + pm * 1.42, u, 2 * u, lo2); }
    P.vl(x0 - 1, y0, y1 - y0, ink); P.vl(x1, y0, y1 - y0, ink);
    P.r(x0 - post - 4 * u, beamY, wd + post * 2 + 8 * u, post, { m: ID.beam, b: 3, f: (x, y) => clamp(F(x, y) - 8, 0, 250) }); P.loop([x0 - post - 4 * u, beamY, x1 + post + 4 * u, beamY, x1 + post + 4 * u, y0, x0 - post - 4 * u, y0], ink); P.hl(x0 - post - 3 * u, y0 - 1, wd + post * 2 + 6 * u, hi); for (let i = 0; i < 6; i++) P.hl(x0 - post + (wd + post * 2) * (0.03 + 0.15 * i), beamY + 3 * u + FL0(hash(i, 1, 44) * (post - 6 * u)), pm * (0.15 + 0.2 * hash(i, 2, 44)), lo);
    for (const x of [x0 - post + 3 * u, x1 + post - 5 * u]) P.r(x, beamY + (post >> 1), 2 * u, 2 * u, { m: ID.iron, b: 3, f: F });
    P.hl(0, beamY - 1, 0, ink);

    /* ---- the floor: boards that lie along the wall, and the mat */
    for (let y = y1; y < H; y++) for (let x = 0; x < W; x++) P.set(x, y, { m: ID.floor, b: 1, f: Fl(x, y) });
    for (let i = 1, z = D; i < 12; i++) { const z0 = z; z -= 0.2; if (z < 0.5) break; const a = vy + 1.15 * pm * D / z0, b = vy + 1.15 * pm * D / z, v = hash(i, 1, 47); if (v < 0.3 || v > 0.75) P.r(0, a, W, Math.ceil(b - a), { db: v < 0.3 ? -1 : 1 }); P.hl(0, b, W, ink); for (let k = 0; k < 3; k++) { const x = R(W * (k + hash(i, 2 + k, 48)) / 3); P.vl(x, a + 1, b - a, ink); P.r(x + 2 * u, a + (b - a) * 0.4, u, u, lo2); } }
    P.r(0, y1 - R(0.1 * pm), x0 - post, R(0.1 * pm), { m: ID.beam, b: 1, f: F }); P.r(x1 + post + 1, y1 - R(0.1 * pm), Math.max(0, corner - x1 - post), R(0.1 * pm), { m: ID.beam, b: 1, f: F }); P.hl(0, y1 - R(0.1 * pm) - 1, x0 - post, ink); P.hl(x1 + post + 1, y1 - R(0.1 * pm) - 1, Math.max(0, corner - x1 - post), ink); P.hl(0, y1, W, ink);
    const fy = z => vy + 1.15 * pm * D / z, fx = (x, z) => vx + (x - vx) * D / z, m0 = fy(D - 0.16), m1 = fy(D - 0.62), mat = [fx(x0 + wd * 0.06, D - 0.16), m0, fx(x1 - wd * 0.06, D - 0.16), m0, fx(x1 - wd * 0.06, D - 0.62), m1, fx(x0 + wd * 0.06, D - 0.62), m1], inMat = within(mat);
    for (let y = FL0(m0); y <= m1 && y < H; y++) for (let x = 0; x < W; x++) if (inMat(x, y)) { const c = (FL0(x / (3 * u)) + FL0((y - m0) / (2 * u))) & 1; P.set(x, y, { m: ID.cloth, b: c ? 3 : 1, f: clamp(P.F[y * W + x] + 4, 0, 250) }); }
    P.loop(mat, ink);
    /* the morning that comes in, when it does */
    const fan = (dz, spread, c, soft) => { const a = [x0 + 2, y1, x1 - 2, y1, fx(x1 - 2 + spread * pm, D - dz), fy(D - dz), fx(x0 + 2 - spread * pm, D - dz), fy(D - dz)], In = within(a), yy = fy(D - dz); for (let y = y1; y < Math.min(H, yy); y++) for (let x = 0; x < W; x++) { const k = (y - y1) / (yy - y1); if (In(x, y) && (k < soft || bay(x, y) > (k - soft) / (1 - soft) * 1.05)) P.set(x, y, { c }); } };
    fan(1.2, 0.1, 11, 0.8);
    P.r(x0, y1 - Math.max(2, R(0.035 * pm)), ow, Math.max(2, R(0.035 * pm)), { m: ID.snow, b: 3, f: LAMP, c: 2 });

    /* ---- the fire's own wall, running toward us from the corner; the chimney's edge at the side of the picture */
    if (corner < W - 2) {
      const wx = z => vx + (corner - vx) * D / z, yy = (h, z) => vy + (1.15 - h) * pm * D / z, zn = D * (corner - vx) / (W - vx + 4), Fs = 210;
      P.poly([wx(D), yy(0, D), wx(D), yy(4, D), wx(zn), yy(4, zn), wx(zn), yy(0, zn)], { m: ID.wall, b: 1, f: Fs }); for (let i = 0; i < 6; i++) { const z = 1 / lerp(1 / D, 1 / zn, i / 6); P.vl(wx(z), 0, yy(0, z), ink); if (i & 1) P.vl(wx(z) + 1, 0, yy(0, z), hi); }
      P.r(wx(D) - u, 0, 2 * u + 1, y1, { m: ID.beam, b: 1, f: 205 }); P.vl(wx(D) - u - 1, 0, y1, ink); P.line(wx(D), y1, wx(zn), yy(0, zn), ink); P.line(wx(D), yy(0.1, D), wx(zn), yy(0.1, zn), ink);
      const sx = Math.max(wx(D) + 6 * u, W - R(0.13 * pm)); let y = -4, i = 0; while (y < H * 0.93) { const h = R(pm * (0.17 + 0.09 * hash(i, 1, 54))); P.r(sx - 1, y - 1, W - sx + 2, h + 1, ink); stone(P, sx + (i & 1 ? 0 : 2 * u), y, W - sx + 6, h - 1, { m: ID.stone, b: 1, f: 150 - 40 * clamp((y - H * 0.35) / H, 0, 1) }, 800 + i, [1, 1], u); y += h; i++; }
    }

    /* ---- his coat between the door and the corner, and its shadow */
    if (corner - x1 - post > pm * 0.25) {
      const cxx = (x1 + post + Math.min(corner, W)) / 2 + pm * 0.0, w = Math.min(0.2 * pm, (Math.min(corner, W) - x1 - post) * 0.36), y = h => y1 - h * pm, Fc = 118;
      P.r(x1 + post + 2, y(1.72), Math.min(corner, W) - x1 - post - 4, R(0.09 * pm), { m: ID.beam, b: 2, f: F }); P.hl(x1 + post + 2, y(1.72) - 1, Math.min(corner, W) - x1 - post - 4, ink); P.hl(x1 + post + 2, y(1.72) + R(0.09 * pm), Math.min(corner, W) - x1 - post - 4, ink);
      P.poly([cxx - w * 1.5, y(1.5), cxx - w * 0.6, y(1.62), cxx - w * 0.6, y(0.8), cxx - w * 1.7, y(0.86)], { db: -1 });
      P.inked([cxx - w * 1.7, y(1.68), w * 3.4, y(0.66) - y(1.68)], g => {
        g.poly([cxx - w * 0.36, y(1.6), cxx + w * 0.36, y(1.6), cxx + w * 1.05, y(1.48), cxx + w * 1.36, y(0.98), cxx + w * 0.98, y(0.94), cxx + w * 0.92, y(0.72), cxx - w * 0.96, y(0.7), cxx - w * 1.0, y(0.95), cxx - w * 1.38, y(0.96), cxx - w * 1.05, y(1.47)], { m: ID.navy, b: 2, f: Fc });
        g.poly([cxx + w * 0.55, y(1.55), cxx + w * 1.05, y(1.48), cxx + w * 1.36, y(0.98), cxx + w * 0.98, y(0.94), cxx + w * 0.82, y(1.3)], { db: 1 }); g.line(cxx, y(1.52), cxx + w * 0.04, y(0.74), { m: ID.line, b: 0 }); g.line(cxx - w * 0.78, y(1.36), cxx - w * 0.84, y(0.96), { m: ID.line, b: 0 }); g.line(cxx + w * 0.74, y(1.34), cxx + w * 0.92, y(0.95), { m: ID.line, b: 0 }); for (const h of [1.3, 1.12, 0.94]) g.r(cxx + 2 * u, y(h), u, u, { m: ID.iron, b: 4 });
        g.poly([cxx - w * 0.5, y(1.6), cxx + w * 0.5, y(1.6), cxx + w * 0.62, y(1.48), cxx + w * 0.2, y(1.42), cxx - w * 0.2, y(1.42), cxx - w * 0.62, y(1.48)], { m: ID.red, b: 3, f: Fc }); g.hl(cxx - w * 0.5, y(1.53), w, lo);
        for (const [a, b, e] of [[-0.58, -0.16, 0.98], [0.2, 0.56, 1.1]]) { g.poly([cxx + w * a, y(1.5), cxx + w * b, y(1.46), cxx + w * (b + 0.08), y(e), cxx + w * (a + 0.02), y(e - 0.03)], { m: ID.red, b: 2, f: Fc }); for (const t of [0.04, 0.1]) g.r(cxx + w * a, y(e + t), w * (b - a) + 2, Math.max(1, R(0.02 * pm)), { m: ID.white, b: 3, f: Fc }); }
      });
      P.r(cxx - u, y(1.68), 2 * u, y(1.6) - y(1.68), { m: ID.brass, b: 2, f: Fc });
    }
    /* ---- at the left what the middle shows there (onWalls, bench): the pinned music, the shelf over it, and the end of the bench */
    if (x0 - post > pm * 0.3) {
      const q = (a, h) => [x0 - post - (a + 0.02) * pm, y1 - h * pm], end = (x0 - post) / pm + 0.1, G = (x, y) => clamp(F(x, y) - 6, 0, 250);
      for (let i = 0, a = 0.16; a < end; i++, a += 0.2 + 0.06 * hash(i, 1, 97)) for (const b of [1.3, 0.98]) { const n = i * 3 + (b > 1 ? 0 : 1); if (hash(n, 2, 97) < 0.12) continue; const x = a + 0.05 * hash(n, 3, 97), y = b + 0.09 * (hash(n, 4, 97) - 0.5); sheet(P, (e, f) => q(x - e, y + f), 0.21, 0.29, 0.34 * (hash(n, 5, 97) - 0.5), 20 + n, G, { pin: true }); }
      plank(P, q, 0.06, end, 1.66, 0.045, G); books(P, q, 0.1, Math.min(0.52, end), 1.66, 73, G); if (end > 0.7) books(P, q, 0.72, end, 1.66, 74, G);
      const B = (a, b, c, d, pen) => face(P, q(a, b), q(c, b), q(c, d), q(a, d), pen); P.r(0, q(0, 0.3)[1], q(0.08, 0)[0], q(0, -0.07)[1] - q(0, 0.3)[1], { m: ID.line, b: 1, f: G });
      books(P, (a, h) => q(a, h - 0.05), 0.2, Math.min(0.62, end), 0, 79, G, 0.28); B(0.06, 0.39, end, 0.47, { m: ID.beam, b: 3, f: G }); B(0.06, 0.31, end, 0.39, { m: ID.beam, b: 2, f: G }); B(0.09, -0.08, 0.17, 0.31, { m: ID.beam, b: 2, f: G });
      sheet(P, (e, f) => q(0.34 - e, 0.26 + f), 0.2, 0.27, 0.1, 35, G, { b: 3 });
    }
    L.leaf = { x: x0, dir: 1, len: wd, y0: y0 + 1, y1: y1 - Math.max(2, R(0.035 * pm)), d: pm * D, vx, vy }; L.F = F; L.P = solid(P); return L;
  }
  /** the door itself, a degrees open. Wide open we see what was its outside: no battens, no bar, and frost */
  function leafOfDoor(P, L, a) {
    const { pm, wd, u, F } = L, o = L.leaf, at = swing(o, a), h = y => o.y1 - y * pm, w = (q, y, out) => at(q, h(y), out), top = (o.y1 - o.y0) / pm, f = a > 1 ? (x, y) => clamp(F(Math.min(x, L.cut - 2), y) - 10 - a * 0.5, 0, 250) : F, outer = a > 77;
    if (a > 1) { const t = 0.036 * pm; face(P, w(1, 0), w(1, top), w(1, top, t), w(1, 0, t), { m: ID.beam, b: 1, f: 176, c: 6 }); }
    P.poly(flat4(w(0, 0), w(1, 0), w(1, top), w(0, top)), { m: ID.wall, b: 2, f });
    for (let i = 0; i < 6; i++) { const q0 = i / 6, q1 = (i + 1) / 6, v = hash(i, 5, 73); if (v < 0.4) P.poly(flat4(w(q0, 0), w(q1, 0), w(q1, top), w(q0, top)), lo); if (i) { lin(P, w(q0, 0), w(q0, top)); lin(P, w(q0 + 0.012, 0), w(q0 + 0.012, top), hi); } for (let k = 0; k < 3; k++) if (hash(i, k, 74) < 0.7) { const y = 0.1 + 1.6 * hash(i, k, 75), q = lerp(q0, q1, 0.3 + 0.5 * hash(i, k, 76)); lin(P, w(q, y), w(q, y + 0.12 + 0.24 * hash(i, k, 77)), lo); } }
    if (outer) { const a0 = w(0, 0), a1 = w(1, 0), x0 = FL0(Math.min(a0[0], a1[0])), x1 = Math.max(a0[0], a1[0]); for (let x = Math.max(0, x0); x < x1; x++) { const t = (x - a0[0]) / ((a1[0] - a0[0]) || 1), yb = lerp(a0[1], a1[1], t), n = pm * (0.05 + 0.2 * hash(x >> 1, 3, 78)) * (1 + t); for (let y = Math.max(0, R(yb - n)); y < Math.min(H, yb); y++) if (bay(x, y) < 0.3 + 0.65 * (y - yb + n) / n) P.set(x, y, { m: ID.snow, b: 1, f, c: 6 }); } }
    else {
    const bat = (p0, p1, p2, p3) => { P.poly(flat4([p0[0], p0[1] + 2 * u], [p1[0], p1[1] + 2 * u], p1, p0), lo2); P.poly(flat4(p0, p1, p2, p3), { m: ID.beam, b: 3, f }); lin(P, p0, p1); lin(P, p3, p2); lin(P, [p3[0], p3[1] + 1], [p2[0], p2[1] + 1], hi); lin(P, p0, p3); lin(P, p1, p2); };
    bat(w(0.2, 0.46), w(0.97, 1.5), w(0.81, 1.5), w(0.04, 0.46)); bat(w(0.02, 0.26), w(0.98, 0.26), w(0.98, 0.46), w(0.02, 0.46)); bat(w(0.02, 1.5), w(0.98, 1.5), w(0.98, 1.7), w(0.02, 1.7));
    for (const y of [0.36, 1.6]) for (let i = 0; i < 6; i++) for (const s2 of [-0.045, 0.045]) { const p = w((i + 0.5) / 6, y + s2); P.r(p[0], p[1], u, u, { m: ID.iron, b: 2 }); P.p(p[0], p[1] - 1, hi); }
    for (const [q, y] of [[0.2, 0.36], [0.66, 1.6]]) { const p = w(q, y); P.r(p[0], p[1], 5 * u, u, lo); }
    }
    /* two iron straps from the hinges */
    for (const y of [0.36, 1.6]) { const a0 = w(0, y - 0.035), a1 = w(0.42, y - 0.012), a2 = w(0.42, y + 0.012), a3 = w(0, y + 0.035); P.poly(flat4(a0, a1, a2, a3), { m: ID.iron, b: 2, f }); lin(P, a0, a1); lin(P, a3, a2); for (const q of [0.06, 0.2, 0.34]) { const p = w(q, y); P.r(p[0], p[1], u, u, hi); } }
    /* the bar: square iron in two staples. It's in the frame while the door is shut */
    if (!outer) {
    const sl = a > 9 ? 0.2 : 0, e = a > 1 ? 1.02 - sl : 1.11, b0 = w(e, 0.985), b1 = w(0.22 - sl * 0.5, 0.985), b2 = w(0.22 - sl * 0.5, 1.045), b3 = w(e, 1.045);
    P.poly(flat4([b0[0], b0[1] + 2 * u], [b1[0], b1[1] + 2 * u], b1, b0), lo2); P.poly(flat4(b0, b1, b2, b3), { m: ID.iron, b: 3, f }); lin(P, [b3[0], b3[1] + 1], [b2[0], b2[1] + 1], hi); P.loop(flat4(b0, b1, b2, b3), ink);
    for (const q of [0.86, 0.36]) { const c0 = w(q + 0.03, 0.94), c1 = w(q - 0.03, 0.94), c2 = w(q - 0.03, 1.09), c3 = w(q + 0.03, 1.09); face(P, c0, c1, c2, c3, { m: ID.iron, b: 4, f }); const p = w(q, 1.07), p2 = w(q, 0.96); P.r(p[0], p[1], u, u, lo2); P.r(p2[0], p2[1], u, u, lo2); }
    const kn = w(0.6, 1.04), kb = w(0.6, 1.14); P.inked([kn[0] - 4 * u, kb[1] - 2 * u, 8 * u, 14 * u], g => { g.r(kn[0] - u, kb[1], 2 * u + 1, kn[1] - kb[1] + 1, { m: ID.iron, b: 5, f }); g.r(kn[0] - 2 * u, kb[1] - u, 4 * u + 1, 2 * u + 1, { m: ID.iron, b: 5, f }); });
    }
    /* the handle: a bow of iron on two plates */
    const g0 = w(0.85, 0.86), g1 = w(0.85, 0.66), bw = Math.max(2, R(0.03 * pm)), sw = R(0.055 * pm * Math.max(0.25, Math.cos(a * Math.PI / 180)));
    P.inked([g0[0] - sw - 3 * u, g0[1] - 3 * u, sw * 2 + 9 * u, g1[1] - g0[1] + 7 * u], g => { g.r(g0[0] - u, g0[1] - u, 4 * u, 4 * u, { m: ID.iron, b: 2, f }); g.r(g0[0] - u, g1[1] - 2 * u, 4 * u, 4 * u, { m: ID.iron, b: 2, f }); g.r(g0[0] - sw, g0[1] + 2 * u, bw, g1[1] - g0[1] - 4 * u, { m: ID.iron, b: 6, f }); g.r(g0[0] - sw, g0[1] + u, sw + 2 * u, Math.max(1, u), { m: ID.iron, b: 5, f }); g.r(g0[0] - sw, g1[1] - 2 * u, sw + 2 * u, Math.max(1, u), { m: ID.iron, b: 4, f }); });
    P.loop(flat4(w(0, 0), w(1, 0), w(1, top), w(0, top)), ink);
  }
  const doorAngle = v => { const o = Math.max(v.crack || 0, 0), d = v.door || 0, a = Math.max(o, d) * 92, n = a > 4 ? R(a / 5) * 5 : a > 1 ? R(a) : 0; return n + (n < 4 && v.push > 0.04 ? 1 + R(v.push * 5) : 0); };
  room.door = function (g, v) {
    room.build(g.W, g.H); const c = clamp(v.shut || 0, 0, 1); if (c > 0.55 || c > 0.02 && !V6.motion) { atDoor(g, v, upClose()); return; }
    if (c < 0.02) { atDoor(g, v, doorway()); return; }
    /* the step up to it: two or three frames of the picture that is there, made bigger toward where the near one has the door */
    const s = px.scratch(g.W, g.H), A = doorway(), B = upClose(), k = lerp(1, B.pm / A.pm, c / 0.55), fx = (B.x0 - A.x0 * B.pm / A.pm) / (1 - B.pm / A.pm), fy = (B.y1 - A.y1 * B.pm / A.pm) / (1 - B.pm / A.pm), b = g.buf; atDoor(s, v, A);
    for (let y = 0; y < H; y++) { const o = clamp(FL0(fy + (y - fy) / k), 0, H - 1) * W; for (let x = 0; x < W; x++) b[y * W + x] = s.buf[o + clamp(FL0(fx + (x - fx) / k), 0, W - 1)]; } px.free(s);
  };
  function atDoor(g, v, L) {
    const P = L.P, u = L.u, a = doorAngle(v), open = a > 8; dawnTo(v.dawn || 0); lightFire(v); lantern(open && !!v.lit);
    TC.fill(0); outTones(v); TC[0] = v.dawn > 0.55 ? 1 : 0; TC[11] = open && v.dawn > 0.4 ? 5 : 0;
    show(g, P, 0, 0, TF, TC, null);
    const b = L.out, near = open && v.figs && v.figs.some(q => q.place === 'face'); if (near && TF[LAMP]) { for (let i = 0; i < 4; i++) TF[LAMP + i] = Math.max(0, TF[LAMP + i] - 5); const e = Math.max(3, R(0.07 * L.pm)), x = b.x + e + 1, y = b.y + R(e * 0.8) + 1; g.push(0, 0, [x, y, b.x + b.w - x, b.y + b.h - Math.max(2, R(0.035 * L.pm)) - y]); show(g, P, 0, 0, TF, TC, null); g.pop(); lantern(true); }      // it stands in the light: what is behind it gets little of it
    const isOut = (x, y) => P.C[y * W + x] > 8 && P.C[y * W + x] < 11 || y < b.y + b.h && y >= b.y && x > b.x + 3 && x < b.x + b.w && (P.A[y * W + x] >> 5) >= SKY[0] && (P.A[y * W + x] >> 5) <= MOONS[2];
    if (a) {
      flakes(g, b, isOut, v, u, v.storm || 0, P);
      if (v.figs) for (const q of v.figs) if ((q.place === 'path' || q.place === 'face') && (v.lit || q.light || v.dawn > 0.4)) { const o = room.stand(q.id, q.place, q); { const e = Math.max(3, R(0.07 * L.pm)) + 1; g.push(0, 0, [b.x + e, b.y, b.w - e, b.h]); } px.draw(q.id, g, { place: q.place, x: o.x, y: o.y, h: o.h, t: q.t === undefined ? v.t : q.t, u: q.u, light: q.light || (open && v.lit ? 'beam' : 'dark'), face: q.face, k: q.k }); g.pop(); }
    }
    show(g, over(L === DC ? 'leafC' : 'leaf', a + L.again * 1000, q => leafOfDoor(q, L, a)), v.push > 0.3 && V6.motion && (FL0(v.t * 16) & 1) ? -1 : 0, 0, TF, TC, null, true);
  };

  /* ==================================================================== 7. THE WINDOW
     The pond, through four panes: black, until the flashlight is on. Two shutters fold in front of it, each with a diamond cut out */
  function layWindow() {
    const tall = H > W * 1.1, hh = R(tall ? Math.min(H * 0.44, W * 0.98) : H * 0.6), ww = R(tall ? W * 0.76 : Math.min(W * 0.5, hh * 1.24)), u = edge(), x0 = R(W * 0.5 - ww / 2), y0 = R(H * (tall ? 0.17 : 0.105)), pm = hh / 1.0;
    return { tall, ww, hh, u, x0, x1: x0 + ww, y0, y1: y0 + hh, pm, D: 1.5, vx: x0 + ww * 0.5, vy: y0 + hh * 0.44, sill: y0 + hh + R(0.05 * pm) };
  }
  function paintWindow() {
    const L = layWindow(), P = new Plate(W, H), { ww, hh, u, x0, x1, y0, y1, pm, vx, vy } = L, post = R(0.1 * pm), bot = L.bot = R(y1 + 0.3 * pm);
    /* the fire is behind us, at the left */
    const F = L.F = (x, y) => { const X = (x - vx) / pm + 1.75, h = (y1 - y) / pm + 0.35, d2 = X * X + h * h * 0.8 + 1.1; return rim(way(2.3 * 1.05 / Math.sqrt(d2) / d2), x, y); };
    planks(P, 0, W, 0, bot, 0.17 * pm, 211, F, u);

    /* ---- what is out there */
    const q = new Plate(ww, hh), hz = R(hh * 0.43), gy = k => hz + (hh - hz) * k;
    sky(q, 0, 0, ww, hz + 2, 31, u, { stars: 0.5 });
    q.r(0, hz, ww, hh - hz, { m: ID.snow, b: 2, f: NO, c: 9 });
    /* the far shore: hills of firs, low in the middle where the pond opens */
    for (let i = 0, x = -6; x < ww + 6; i++) { const a = Math.abs(x / ww - 0.5) * 2, h = R(hh * (0.05 + 0.045 * a * a + 0.045 * hash(i, 1, 33))); fir(q, x, hz + 2, h, 800 + i, { f: NO, c: 10, sb: 2, wide: 0.24, snow: h > 16 }); x += Math.max(3, h * (0.26 + 0.2 * hash(i, 2, 33))); }
    /* the pond: an ice sheet that starts at the far shore and comes to the bank, its edge pale with snow */
    const px0 = 0.5, prow = y => { const k = (y - hz) / (hh - hz); if (k < 0.05 || k > 0.7) return null; const e = Math.sqrt(Math.max(0, 1 - Math.pow((k - 0.375) / 0.325, 2))), w = ww * (0.36 + 0.42 * k) * e; return [ww * px0 - w, ww * px0 + w * 1.02]; };
    for (let y = hz; y < hh; y++) { const p = prow(y + 0.5); if (!p) continue; for (let x = Math.max(0, R(p[0])); x < Math.min(ww, p[1]); x++) q.set(x, y, { m: ID.slate, b: 1, f: NO, c: 9 }); if (p[0] > 0) q.r(p[0] - u, y, 2 * u, 1, { m: ID.snow, b: 3, c: 9 }); if (p[1] < ww) q.r(p[1] - u, y, 2 * u, 1, { m: ID.snow, b: 1, c: 9 }); }
    { let last = null; for (let y = hz; y < hh; y++) { const p = prow(y + 0.5); if (p) { if (!last) q.r(p[0], y - u, p[1] - p[0], u, { m: ID.snow, b: 3, c: 9 }); last = [p, y]; } } if (last) q.r(last[0][0], last[1] + 1, last[0][1] - last[0][0], u, { m: ID.snow, b: 4, c: 9 }); }
    /* swept in stripes, scratched by skates */
    for (let i = 0; i < 26; i++) { const k = 0.1 + 0.56 * Math.pow(hash(i, 1, 35), 0.8), y = gy(k), p = prow(y); if (!p) continue; const l = ww * (0.03 + 0.12 * hash(i, 2, 35)) * (0.4 + k), x = lerp(p[0] + 4, p[1] - l - 4, hash(i, 3, 35)); q.line(x, y, x + l, y + (hash(i, 4, 35) - 0.5) * 5 * k * u, { on: ID.slate, db: i % 3 ? 1 : -1 }); }
    /* the goal, far out: a red frame, a grey net, its shadow */
    { const k = 0.27, gx = ww * 0.3, y = R(gy(k)), h = Math.max(6, R(hh * 0.075)), w = R(h * 1.5); q.poly([gx, y, gx + w, y, gx + w + h * 0.6, y + h * 0.35, gx + h * 0.6, y + h * 0.35], { on: ID.slate, db: -1 }); for (let j = 1; j < h; j++) for (let i = 1; i < w; i++) if (((i + j) & 1) === 0) q.set(R(gx) + i, y - h + j, { m: ID.snow, b: 1, c: 9 }); q.r(gx, y - h, u, h + 1, { m: ID.red, b: 1, f: NO, c: 12 }); q.r(gx + w, y - h, u, h + 1, { m: ID.red, b: 1, f: NO, c: 12 }); q.r(gx, y - h, w + u, u, { m: ID.red, b: 1, f: NO, c: 12 }); L.goal = [x0 + gx + w / 2, y0 + y]; }
    /* the bank in front: one drift, one shadow, tracks that come up to the house */
    q.poly([0, hh, 0, gy(0.76), ww * 0.2, gy(0.7), ww * 0.52, gy(0.75), ww * 0.8, gy(0.71), ww, gy(0.78), ww, hh], { m: ID.snow, b: 3, f: NO, c: 9 }); for (const [a, b, c, d] of [[0, 0.76, 0.2, 0.7], [0.2, 0.7, 0.52, 0.75], [0.52, 0.75, 0.8, 0.71], [0.8, 0.71, 1, 0.78]]) q.line(ww * a, gy(b), ww * c, gy(d), { m: ID.snow, b: 5, c: 9 });
    q.poly([0, hh, 0, gy(0.9), ww * 0.34, gy(0.84), ww * 0.7, gy(0.93), ww, gy(0.88), ww, hh], { m: ID.snow, b: 2, f: NO, c: 9 });
    for (let i = 0; i < 9; i++) { const t = i / 8, x = ww * lerp(0.43, 0.54, t * t) + (i & 1 ? 1 : -1) * (1 + 3.4 * t) * u, y = gy(lerp(0.73, 0.99, t)); q.ell(x, y, 1 + 2.2 * t * u, 0.6 + 1.1 * t * u, { m: ID.snow, b: 0, c: 9 }); }
    /* two firs that frame it */
    fir(q, -ww * 0.01, gy(0.9), hh * 0.84, 850, { f: NO, c: 10, sb: 4, side: 1, wide: 0.2 }); fir(q, ww * 1.0, gy(0.86), hh * 0.5, 853, { f: NO, c: 10, sb: 4, side: -1, wide: 0.21 });
    /* the flashlight's light on it: a round pool, strong on the bank, weak on the far shore */
    for (let y = 0; y < hh; y++) for (let x = 0; x < ww; x++) { const i = y * ww + x, c = q.C[i]; if (c < 9 || c > 12) continue; const d = Math.hypot((x + 0.5 - ww * 0.5) / (ww * 0.37), (y + 0.5 - hh * 0.56) / (hh * 0.5)) + (bay(x, y) - 0.5) * 0.05; if (d > 1) continue; const k = (y - hz) / (hh - hz) + (bay(x, y) - 0.47) * 0.1, n = c === 10 ? (y < gy(0.06) ? 3 : 2) : k > 0.62 ? 0 : k > 0.3 ? 1 : 2; q.F[i] = LAMP + Math.min(3, n + (d > 0.84 ? 1 : 0)); }
    P.paste(q, x0, y0); L.out = { x: x0, y: y0, w: ww, h: hh }; L.gy = k => y0 + gy(k);

    /* ---- frost in the corners of each pane, thicker at the foot: ferns of it */
    const inPool = (x, y) => (Math.hypot((x + 0.5 - x0 - ww * 0.5) / (ww * 0.37), (y + 0.5 - y0 - hh * 0.56) / (hh * 0.5)) < 0.97 ? LAMP + 2 : NO), cx = x0 + ww / 2, cy = y0 + hh * 0.29, bw = Math.max(3, R(0.045 * pm)), panes = [[x0, y0, cx, cy], [cx, y0, x1, cy], [x0, cy, cx, y1], [cx, cy, x1, y1]];
    panes.forEach(([a, b, c, d], n) => { for (let y = R(b); y < d; y++) for (let x = R(a); x < c; x++) { const p = (x - a) / (c - a), r = (y - b) / (d - b), side = Math.min(p, 1 - p), e = side * 1.5 + (1 - r) * 0.9, e2 = side * 1.8 + r * 1.5, k = Math.min(e, n < 2 ? e2 + 0.12 : e2 + 0.2) + (n === 3 && p > 0.4 && r > 0.45 ? 0.2 : 0) /* thin where the one at the edge has its fingers */, v = hash(FL0(x / u) >> 1, FL0(y / u) + (FL0(x / u) >> 2), 5 + n); if (k < 0.12 + 0.16 * v) P.set(x, y, { m: ID.white, b: k < 0.1 ? 2 : 1, f: inPool, c: 8 }); else if (k < 0.34 + 0.1 * v && bay(x, y) < 0.3 && v > 0.45) P.set(x, y, { m: ID.white, b: 1, f: inPool, c: 8 }); } });

    /* ---- the frame and the bars */
    const bar = { m: ID.beam, b: 2, f: F, c: 6 };
    P.r(cx - bw / 2 - 1, y0, bw + 2, hh, ink); P.r(x0, cy - bw / 2 - 1, ww, bw + 2, ink); P.r(cx - bw / 2, y0, bw, hh, bar); P.r(x0, cy - bw / 2, ww, bw, bar); P.vl(cx - bw / 2, y0, hh, hi); P.hl(x0, cy - bw / 2, ww, hi); P.vl(cx + bw / 2 - 1, y0, hh, lo); P.hl(x0, cy + bw / 2 - 1, ww, lo);
    for (const [a, b, w, h] of [[x0 - post, y0 - post, post, hh + post], [x1, y0 - post, post, hh + post], [x0 - post, y0 - post, ww + 2 * post, post]]) { P.r(a - 1, b - 1, w + 2, h + 2, ink); P.r(a, b, w, h, { m: ID.beam, b: 3, f: F }); }
    P.vl(x0 - 1, y0, hh, ink); P.vl(x1, y0, hh, ink); P.hl(x0, y0 - 1, ww, ink); P.vl(x0 - post, y0 - post, hh + post, hi); P.vl(x1, y0, hh, hi); for (let i = 0; i < 5; i++) { P.vl(x0 - post + 2 * u + FL0(hash(i, 1, 39) * (post - 4 * u)), y0 + hh * hash(i, 2, 39) * 0.8, hh * 0.13, lo); P.vl(x1 + 2 * u + FL0(hash(i, 3, 39) * (post - 4 * u)), y0 + hh * hash(i, 4, 39) * 0.8, hh * 0.13, lo); }
    P.r(x0, y0, Math.max(1, u), hh, { db: -1 });
    /* the sill, deep */
    const so = R(0.055 * pm), sy = y1, sx = post + R(0.07 * pm); P.poly([x0 - post * 0.7, sy, x1 + post * 0.7, sy, x1 + sx, sy + so, x0 - sx, sy + so], { m: ID.beam, b: 3, f: F, c: 7 }); P.hl(x0 - post * 0.7, sy - 1, ww + post * 1.4, ink); P.r(x0 - sx, sy + so, ww + 2 * sx, so, { m: ID.beam, b: 2, f: F }); P.hl(x0 - sx, sy + so, ww + 2 * sx, hi); P.hl(x0 - sx, sy + 2 * so, ww + 2 * sx, ink); P.vl(x0 - sx - 1, sy + so, so, ink); P.vl(x1 + sx, sy + so, so, ink); P.line(x0 - post * 0.7, sy, x0 - sx, sy + so, ink); P.line(x1 + post * 0.7, sy, x1 + sx, sy + so, ink);
    P.r(x0 - sx + 2 * u, sy + 2 * so + 1, ww + 2 * sx - 4 * u, 2 * u, { db: -1 });

    /* ---- below: the wall, and the back of the red couch, his blanket over it */
    { const cb = bot, X0 = -4, X1 = W + 4; P.r(0, cb - R(0.1 * pm), W, 0, ink);
      for (let y = cb; y < H; y++) for (let x = 0; x < W; x++) P.set(x, y, { m: ID.red, b: y - cb < 0.055 * pm ? 2 : 1, f: clamp(F(x, y) + 8, 0, 250), c: y - cb < 0.055 * pm ? 7 : 0 });
      P.r(0, cb - 1, W, 1, ink); P.r(0, cb, W, Math.max(1, u), { db: 2 }); P.r(0, cb + 0.055 * pm, W, Math.max(1, u), ink); for (let i = 0; i < 5; i++) { const x = R(W * (0.1 + 0.2 * i)); P.vl(x, cb + 0.06 * pm, H - cb, ink); P.vl(x + 1, cb + 0.06 * pm, H - cb, hi); for (const y of [cb + 0.16 * pm]) { P.r(x + W * 0.1 - u, y, 2 * u, 2 * u, lo2); P.line(x + W * 0.1 - 4 * u, y - 3 * u, x + W * 0.1, y, lo); P.line(x + W * 0.1 + 4 * u, y - 3 * u, x + W * 0.1, y, lo); } }
      const a = R(W * 0.6), b = R(W * (L.tall ? 0.95 : 0.86)), c = 0.055 * pm, In = within([a, cb - 2 * u, b, cb - 2 * u, b + 0.03 * pm, H + 2, a - 0.03 * pm, H + 2]); for (let y = cb - 2 * u; y < H; y++) for (let x = a - 9; x < Math.min(W, b + 9); x++) if (In(x, y)) { const i = FL0((x - a) / c), j = FL0((y - cb) / c), va = i % 3 === 0, vb = ((j % 3) + 3) % 3 === 0, t = y - cb < c * 0.9; P.set(x, y, va || vb ? { m: ID.red, b: va && vb ? 3 : ((x + y) & 1) ? 3 : 1, f: P.F[y * W + x], c: t ? 7 : 0 } : { m: ID.white, b: t ? 3 : 2, f: P.F[y * W + x], c: t ? 7 : 0 }); } P.hl(a, cb - 2 * u - 1, b - a, ink); P.line(a, cb - 2 * u, a - 0.03 * pm, H, ink); P.line(b, cb - 2 * u, b + 0.03 * pm, H, ink); }
    /* ---- the curtain: a short plaid strip on a rod, in gathers */
    { const a = x0 - post - R(0.1 * pm), b = x1 + post + R(0.1 * pm), yy = y0 - post - R(0.035 * pm), n = L.tall ? 12 : 16; P.r(a - 3 * u, yy - 2 * u, b - a + 6 * u, Math.max(2, 2 * u), { m: ID.iron, b: 3, f: F }); P.hl(a - 3 * u, yy - 2 * u - 1, b - a + 6 * u, ink);
      for (let i = 0; i < n; i++) { const c = lerp(a, b, i / n), d = lerp(a, b, (i + 1) / n), h = pm * (0.155 + 0.02 * (i & 1)), w = d - c; for (let x = R(c); x < R(d); x++) { const t = (x - c) / w, dip = h + Math.sin(t * Math.PI) * 3 * u; for (let y = yy; y < yy + dip; y++) { const j = (y - yy) / (0.042 * pm), va = i % 3 === 0, vb = FL0(j) % 3 === 1, sh = t < 0.25 ? 1 : t > 0.72 ? -1 : 0; P.set(x, y, va || vb ? { m: ID.red, b: (va && vb ? 3 : 2) + sh, f: F, c: 0 } : { m: ID.white, b: 2 + sh, f: F, c: 0 }); } P.p(x, yy + dip, ink); } P.vl(c, yy, h, ink); } }

    /* the shutters turn on the frame's outer edges */
    const lw = ww / 2 + 1; L.leafs = [{ x: x0 - 1, dir: 1, len: lw, y0: y0 - R(0.03 * pm), y1: y1 + R(0.0 * pm), d: pm * L.D, vx, vy }, { x: x1 + 1, dir: -1, len: lw, y0: y0 - R(0.03 * pm), y1, d: pm * L.D, vx, vy }];
    L.P = solid(P); return L;
  }
  /** the two shutters, a degrees open */
  function shutters(P, L, a) {
    const { pm, u, F } = L, sign = a > 90;
    for (const o of L.leafs) {
      const at = swing(o, a), hgt = o.y1 - o.y0, w = (q, h) => at(q, o.y1 - h * hgt), f = sign || a < 3 ? F : (x, y) => clamp(F(x, y) + (o.dir > 0 ? 26 : -12), 0, 250), Q = (a0, b0, a1, b1, p) => P.poly(flat4(w(a0, b0), w(a1, b0), w(a1, b1), w(a0, b1)), p), c = a < 40 ? 0 : 6;
      if (a > 3 && a < 150) { const t = 0.03 * pm, e = (q, h) => at(q, o.y1 - h * hgt, t); P.poly(flat4(w(1, 0), w(1, 1), e(1, 1), e(1, 0)), { m: ID.beam, b: 2, f, c: 7 }); P.loop(flat4(w(1, 0), w(1, 1), e(1, 1), e(1, 0)), ink); }
      Q(0, 0, 1, 1, { m: ID.wall, b: 2, f, c }); for (let i = 1; i < 4; i++) { const q = i / 4; if (i === 2) Q(q, 0, q + 0.25, 1, lo); lin(P, w(q, 0), w(q, 1)); lin(P, w(q + 0.02, 0), w(q + 0.02, 1), hi); }
      for (let i = 0; i < 7; i++) { const q = 0.05 + 0.9 * hash(i, 1, 91), h = hash(i, 2, 91) * 0.8; lin(P, w(q, h), w(q, h + 0.1 + 0.08 * hash(i, 3, 91)), lo); }
      for (const h of [0.14, 0.86]) { Q(0.03, h - 0.055, 0.97, h + 0.055, { m: ID.beam, b: 3, f, c }); lin(P, w(0.03, h - 0.055), w(0.97, h - 0.055)); lin(P, w(0.03, h + 0.055), w(0.97, h + 0.055)); lin(P, w(0.03, h + 0.045), w(0.97, h + 0.045), hi); lin(P, w(0.03, h - 0.055), w(0.03, h + 0.055)); lin(P, w(0.97, h - 0.055), w(0.97, h + 0.055)); for (let i = 0; i < 4; i++) { const p = w(0.125 + 0.25 * i, h); P.r(p[0], p[1], u, u, { m: ID.iron, b: 2 }); } }
      /* the latch, where they meet: a hook on one, an eye on the other */
      { const p = w(0.93, 0.36); P.r(p[0] - 2 * u, p[1] - 2 * u, 4 * u, 4 * u, { m: ID.iron, b: 3, f }); P.r(p[0] - u, p[1] - u, 2 * u, 2 * u, ink); }
      if (o.dir > 0 && a < 3) { const p = w(0.93, 0.36); P.r(p[0], p[1] - u, ((1 - 0.93) * 2) * o.len + 2 * u, Math.max(1, 2 * u - 1), { m: ID.iron, b: 5, f }); }
      /* the diamond */
      const m = 0.5, cy = 0.56, dx = 0.17, dy = 0.17 * o.len / hgt * 1.3, dia = [].concat(w(m, cy - dy), w(m + dx, cy), w(m, cy + dy), w(m - dx, cy)); P.poly(dia, { m: ID.line, b: 0 });
      { const k = 0.8, D2 = [].concat(w(m, cy - dy * k), w(m + dx * k, cy), w(m, cy + dy * k), w(m - dx * k, cy)), In = within(D2); let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9; for (let i = 0; i < 8; i += 2) { bx0 = Math.min(bx0, D2[i]); bx1 = Math.max(bx1, D2[i]); by0 = Math.min(by0, D2[i + 1]); by1 = Math.max(by1, D2[i + 1]); } if (a < 150) for (let y = Math.max(0, FL0(by0)); y <= Math.min(P.H - 1, by1); y++) for (let x = Math.max(0, FL0(bx0)); x <= Math.min(P.W - 1, bx1); x++) if (In(x, y)) P.A[y * P.W + x] = 0; }
      P.loop(flat4(w(0, 0), w(1, 0), w(1, 1), w(0, 1)), ink);
    }
  }
  const shutAngle = v => { const c = clamp(v.shutters || 0, 0, 1); return c > 0.985 ? 0 : R(164 * (1 - c * c * (3 - 2 * c)) / 6) * 6; };
  room.window = function (g, v) {
    room.build(g.W, g.H); const L = WI || (WI = paintWindow()), P = L.P, u = L.u, a = shutAngle(v), b = L.out, lit = v.lit || 0, storm = v.storm || 0, knock = v.knock > 0.05, jolt = knock && V6.motion ? ((FL0(v.t * 18) & 1) * 2 - 1) : 0;
    dawnTo(v.dawn || 0); lightFire(v); lantern(lit && a > 20); TC.fill(0); outTones(v); TC[0] = v.dawn > 0.55 ? 1 : 0; if (a < 40) { TC[7] = 0; TC[6] = 0; }
    show(g, P, 0, 0, TF, TC, null);
    const isOut = (x, y) => { if (x < b.x || y < b.y || x >= b.x + b.w || y >= b.y + b.h) return false; const i = y * W + x, c = P.C[i], m = P.A[i] >> 5; return (c > 8 && c < 13) || (m >= SKY[0] && m <= MOONS[2]); };
    if (storm < 0.6) flakes(g, b, isOut, v, u, storm, P);
    /* who is out there can only be seen in the light */
    if (v.figs) for (const q of v.figs) if (q.place !== 'after' && (lit || q.light || v.dawn > 0.4)) { const o = room.stand(q.id, q.place, q, 'window'); if (!o) continue; inside(g, b, isOut, s => px.draw(q.id, s, { place: q.place, x: o.x, y: o.y, h: o.h, t: q.t === undefined ? v.t : q.t, u: q.u, light: q.light || (lit ? 'beam' : 'moon'), face: q.face, k: q.k })); }
    if (storm >= 0.6) flakes(g, b, isOut, v, u, storm, P);
    /* breath on the glass, from outside: in the dark it's all there is to see of it, and hardly that */
    const mist = v.mist || 0;
    if (mist > 0.03) { const cx = b.x + b.w * 0.42, cy = b.y + b.h * 0.56, rx = b.w * 0.13 * (0.5 + 0.5 * mist), ry = rx * 0.8, c = lit ? SL[6] : SL[2]; for (let y = R(cy - ry); y <= cy + ry; y++) for (let x = R(cx - rx); x <= cx + rx; x++) { const d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (d < 1 && isOut(x, y) && bay(x, y) < (1 - d) * 1.2 * mist) g.p(x, y, c); } }
    show(g, over('shut', a, q => shutters(q, L, a)), a < 60 ? jolt : 0, 0, TF, TC, null, true);
    /* a blow: snow comes off the frame, and the seam between the shutters jumps */
    if (knock) { const n = 16; if (a < 10) g.vl(R(b.x + b.w / 2) + (jolt > 0 ? 0 : -1), b.y + 4 * u, b.h - 8 * u, v.dawn > 0.4 ? FL[5] : SL[3]); for (let i = 0; i < n; i++) { const p = V6.motion ? (v.t * 1.7 + hash(i, 1, 93)) % 1 : hash(i, 1, 93), x = R(b.x + b.w * hash(i, 2, 93)), y = R(b.y + b.h * p * p); if (a > 20 ? isOut(x, y) : false) g.r(x, y, u, u, lit ? SL[7] : SL[3]); else if (a <= 20 && p < 0.7) g.r(x, R(b.y + b.h + p * 0.3 * L.pm), u, u, SL[6]); } }
  };

  /* ==================================================================== 8. THE FIRE
     He kneels in front of it. Nothing measures it: low flames, a dark hearth, and soot falling are the sign. */
  function layFire() {
    const tall = H > W * 1.1, u = edge(), bw = R(tall ? W * 0.74 : Math.min(W * 0.56, H * 1.02)), top = R(H * (tall ? 0.27 : 0.215)), y1 = R(H * (tall ? 0.68 : 0.775)), x0 = R(W * 0.5 - bw / 2), hh = y1 - top, row = R(Math.min(bw * 0.12, hh * 0.18)), dx = R(bw * 0.135), back = { x: x0 + dx, y: top - 2, w: bw - 2 * dx, y1: y1 - R(hh * 0.1) };
    return { tall, u, bw, x0, x1: x0 + bw, top, y1, hh, row, back, cx: R(W / 2), fy: y1 - R(hh * 0.055), max: R(hh * 0.8), half: R(bw * 0.27) };
  }
  function paintFire() {
    const L = layFire(), P = new Plate(W, H), { u, bw, x0, x1, top, y1, hh, row, back, cx, fy } = L;
    /* the way of the fire's light: rings round the hearth, near ones hot */
    const hot = L.hot = (k, o) => (x, y) => rim((o || 0) + k * Math.hypot((x - cx) / bw, (y - (fy - hh * 0.2)) / hh * 0.62), x, y), Fr = (x, y) => clamp(hot(118, 34)(x, y), 0, 250);
    const toward = (x, y) => [x < cx - bw * 0.2 ? 1 : x > cx + bw * 0.2 ? -1 : 0, y < fy - hh * 0.5 ? 1 : -1];

    /* ---- the chimney's stones, and the arch over the opening */
    courses(P, 0, 0, W, y1 + R(hh * 0.02), row, 57, { f: (x, y) => Fr(x, y) + (y < top ? 26 : 0), f0: NO }, toward, u);
    const ah = R(row * 1.45), n = L.tall ? 9 : 11, over2 = R(bw * 0.07); P.poly([x0 - over2 - 3, top - ah - 3, x1 + over2 + 3, top - ah - 3, x1 + 3, top + 2, x0 - 3, top + 2], ink);
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, t0 = lerp(x0 - over2, x1 + over2, a), t1 = lerp(x0 - over2, x1 + over2, b), b0 = lerp(x0, x1, a), b1 = lerp(x0, x1, b), key = i === n >> 1, up = key ? row * 0.26 : 0, v = hash(i, 1, 58), m = (t0 + t1) / 2, f = Fr(m, top - ah / 2) + 14, pen = { m: v > 0.7 ? ID.stone : ID.stone, b: v < 0.3 ? 1 : v < 0.8 ? 2 : 3, f }; const p = [t0 + 1, top - ah - up, t1 - 1, top - ah - up, b1 - 1, top + up * 0.5, b0 + 1, top + up * 0.5]; P.poly(p, pen); P.line(p[6], p[7] - 1, p[4], p[5] - 1, hi); P.line(p[6], p[7] - 2, p[4], p[5] - 2, hi); P.line(p[0], p[1], p[2], p[3], lo); P.line(m < cx ? p[2] - 1 : p[0], p[1], m < cx ? p[4] - 1 : p[6], p[5], hi); if (v > 0.4) P.line(lerp(p[0], p[2], 0.4), p[1] + ah * 0.3, lerp(p[0], p[2], 0.55), p[1] + ah * 0.5, lo); }

    /* ---- inside: brick, a splayed side left and right, the floor, and the dark throat over it */
    P.r(x0, top, bw, y1 - top, { m: ID.brick, b: 0, f: NO });
    const B = back, bh = Math.max(4, R(hh * 0.072)), bl = R(bh * 2.3);
    for (let j = 0, y = B.y1 - bh; y > top - bh; j++, y -= bh) for (let i = -1; i < B.w / bl + 1; i++) { const x = B.x + i * bl + (j & 1 ? bl >> 1 : 0), a = Math.max(B.x, x), b = Math.min(B.x + B.w, x + bl - 1), t = Math.max(top, y); if (b - a < 1) continue; const v = hash(i, j, 59), up = (B.y1 - y) / hh; for (let yy = t; yy < y + bh - 1; yy++) for (let xx = a; xx < b; xx++) P.set(xx, yy, { m: ID.brick, b: (v < 0.25 ? 1 : v < 0.85 ? 2 : 3) - (up > 0.62 + 0.2 * bay(xx, yy) ? 1 : 0), f: rim(64 + 92 * Math.hypot((xx - cx) / (B.w * 0.62), (yy - (fy - hh * 0.26)) / (hh * 0.62)), xx, yy) }); }
    for (const sd of [-1, 1]) {
      const ex = sd < 0 ? x0 : x1, ix = sd < 0 ? B.x : B.x + B.w, pt = (q, h) => [lerp(ex, ix, q), lerp(lerp(y1, B.y1, q), lerp(top, top - hh * 0.03, q), h)];
      P.poly(flat4(pt(0, 0), pt(1, 0), pt(1, 1.02), pt(0, 1.02)), { m: ID.brick, b: 1, f: 200 }); const rows = R(hh / bh * 0.92);
      for (let j = 0; j < rows; j++) for (let i = 0; i < 2; i++) { const o = j & 1 ? 0.28 : 0, a = Math.max(0.03, i * 0.62 - o), b = Math.min(0.98, i * 0.62 + 0.58 - o); if (b <= a) continue; const h0 = j / rows + 0.012, h1 = (j + 1) / rows - 0.006, v = hash(i, j, 60 + sd); P.poly(flat4(pt(a, h0), pt(b, h0), pt(b, h1), pt(a, h1)), { m: ID.stone, b: v < 0.4 ? 0 : 1, f: (x, y) => rim(58 + 74 * (1 - a) + 96 * Math.max(0, h0 - 0.2) + 6 * v, x, y) }); }
      lin(P, pt(1, 0), pt(1, 1)); lin(P, pt(0, 0), pt(1, 0));
    }
    /* the throat: the light doesn't get up there */
    for (let y = top; y < top + hh * 0.13; y++) for (let x = x0; x < x1; x++) if (bay(x, y) > (y - top) / (hh * 0.13) * 1.1) P.set(x, y, { m: ID.brick, b: 0, f: 200 });
    P.poly([x0, y1, x1, y1, B.x + B.w, B.y1, B.x, B.y1], { m: ID.stone, b: 1, f: (x, y) => rim(28 + 60 * Math.abs(x - cx) / (bw / 2), x, y) }); P.poly([cx - bw * 0.3, y1 - 1, cx + bw * 0.3, y1 - 1, cx + bw * 0.27, B.y1 + 1, cx - bw * 0.27, B.y1 + 1], { m: ID.brick, b: 1, f: 40, k: 0.75 });

    /* ---- the hearth: one slab that comes toward us, soot on it, a few coals that fell */
    const hy = L.hy = R(y1 + (H - y1) * (L.tall ? 0.3 : 0.52)), sl = R(bw * 0.17); P.poly([x0 - sl * 0.35, y1, x1 + sl * 0.35, y1, x1 + sl * 1.5, hy, x0 - sl * 1.5, hy], { m: ID.stone, b: 2, f: (x, y) => rim(38 + 120 * Math.hypot((x - cx) / bw, (y - y1) / (hh * 0.8)), x, y) });
    for (const k of [0.2, 0.41, 0.66, 0.86]) P.line(lerp(x0 - sl * 0.35, x1 + sl * 0.35, k), y1, lerp(x0 - sl * 1.5, x1 + sl * 1.5, k), hy, ink); P.line(0, y1 + R(hh * 0.02), x0 - sl * 0.35, y1 + R(hh * 0.02), ink); P.line(x1 + sl * 0.35, y1 + R(hh * 0.02), W, y1 + R(hh * 0.02), ink);
    const fh = Math.max(4, R(hh * 0.07)); P.r(x0 - sl * 1.5, hy, bw + sl * 3, fh, { m: ID.stone, b: 1, f: (x, y) => rim(110 + 90 * Math.abs(x - cx) / bw, x, y) }); P.hl(x0 - sl * 1.5, hy, bw + sl * 3, hi); P.hl(x0 - sl * 1.5, hy + fh, bw + sl * 3, ink); for (const k of [0.2, 0.41, 0.66, 0.86]) P.vl(lerp(x0 - sl * 1.5, x1 + sl * 1.5, k), hy, fh, ink); P.hl(x0 - sl * 0.35, y1, bw + sl * 0.7, ink);
    for (let i = 0; i < 40; i++) { const x = cx + (hash(i, 1, 63) - 0.5) * bw * 0.9, y = y1 + 2 + hash(i, 2, 63) * (hy - y1 - 3) * 0.7; P.r(x, y, u, u, lo2); }
    /* ---- the floor beside and before it, and the edge of the rug */
    const ground = (y0f, xa, xb) => { for (let y = R(y0f); y < H; y++) for (let x = R(xa); x < xb; x++) if (x >= 0 && x < W) P.set(x, y, { m: ID.floor, b: 1, f: rim(84 + 150 * Math.hypot((x - cx) / bw, (y - y1) / hh * 0.9), x, y) }); };
    const ly = y1 + R(hh * 0.02) + 1; for (let y = ly; y < H; y++) for (let x = 0; x < W; x++) { const e = lerp(sl * 0.35, sl * 1.5, clamp((y - y1) / Math.max(1, hy - y1), 0, 1)); if (y > hy + fh || x < x0 - e - 1 || x > x1 + e + 1) P.set(x, y, { m: ID.floor, b: 1, f: rim(78 + 150 * Math.hypot((x - cx) / bw, (y - y1) / hh * 0.9), x, y) }); }
    for (let i = -9; i <= 9; i++) { const a = cx + i * bw * 0.15, b = cx + i * bw * 0.27; for (let y = ly; y < H; y++) { const x = R(lerp(a, b, (y - ly) / (H - ly))), e = lerp(sl * 0.35, sl * 1.5, clamp((y - y1) / Math.max(1, hy - y1), 0, 1)); if (y > hy + fh || x < x0 - e - 1 || x > x1 + e + 1) { P.p(x, y, ink); P.p(x + 1, y, hi); } } }
    P.line(x0 - sl * 0.35, y1, x0 - sl * 1.5, hy, ink); P.line(x1 + sl * 0.35, y1, x1 + sl * 1.5, hy, ink); P.vl(x0 - sl * 1.5 - 1, hy, fh, ink); P.vl(x1 + sl * 1.5, hy, fh, ink);
    /* ---- the underside of the mantel, over our heads */
    { const mh = R(H * (L.tall ? 0.075 : 0.06)), a = R(x0 - bw * 0.3), b = R(x1 + bw * 0.3); P.r(a, 0, b - a, mh, { m: ID.beam, b: 2, f: (x, y) => rim(100 + 46 * Math.abs(x - cx) / bw, x, y) }); P.r(a, mh - Math.max(2, R(mh * 0.3)), b - a, Math.max(2, R(mh * 0.3)), hi); P.hl(a, mh, b - a, ink); P.vl(a - 1, 0, mh, ink); P.vl(b, 0, mh, ink); for (let i = 0; i < 9; i++) P.hl(a + (b - a) * hash(i, 1, 64) * 0.9, 2 + FL0(hash(i, 2, 64) * (mh - 4)), bw * 0.12, lo); P.r(a + 3 * u, mh + 1, b - a - 6 * u, Math.max(2, R(row * 0.32)), { db: -1 }); }

    /* ---- the basket at the left, the bellows at the right */
    const bw2 = R(L.tall ? W * 0.24 : Math.min(bw * 0.27, x0 - sl * 0.6 - 4 * u)), bh2 = R(bw2 * 0.62), by = R(L.tall ? H * 0.845 : Math.min(H * 0.9, y1 + hh * 0.17)), bx = L.tall ? R(W * 0.03) : Math.max(2 * u, R(x0 - sl * 0.75 - bw2)); L.basket = { x: bx, y: by - bh2 - R(bw2 * 0.24), w: bw2, h: bh2 + R(bw2 * 0.24) };
    P.poly([bx - 2 * u, by, bx + bw2, by, bx + bw2 * 0.86, by + 4 * u, bx - bw2 * 0.2, by + 4 * u], { on: ID.floor, f: 235 }); basket(P, bx, by, bw2, bh2, u, Fr(bx + bw2 * 0.8, by - bh2) + 8, 1);
    /* the bellows: on the floor on a tall picture, else on a nail in the chimney */
    const Lb = R(L.tall ? W * 0.27 : Math.min(hh * 0.5, (W - x1) * 1.05)), lx = R(L.tall ? W * 0.84 : x1 + (W - x1) * 0.52), lm = R(L.tall ? H * 0.845 - Lb * 0.62 : top + hh * 0.36); L.rest = new Plate(W, H);
    if (L.tall) { P.poly([lx - Lb * 0.1, lm + Lb * 0.62, lx + Lb * 0.24, lm + Lb * 0.62, lx + Lb * 0.5, lm + Lb * 0.62 + 3 * u, lx - Lb * 0.1, lm + Lb * 0.62 + 3 * u], { on: ID.floor, f: 235 }); bellows(L.rest, lx - Lb * 0.03, lm, Lb, -1.72, 0.25, u, Fr(lx, lm) + 6); }
    else { const n = R(lm - Lb * 0.74); L.rest.line(lx, n, lx - Lb * 0.07, lm - Lb * 0.52, { m: ID.white, b: 2, f: Fr(lx, lm) }); L.rest.line(lx, n, lx + Lb * 0.09, lm - Lb * 0.52, { m: ID.white, b: 2, f: Fr(lx, lm) }); L.rest.r(lx - u, n - u, 3 * u, 2 * u, { m: ID.iron, b: 4, f: Fr(lx, lm) }); P.poly([lx + Lb * 0.1, lm - Lb * 0.36, lx + Lb * 0.34, lm - Lb * 0.36, lx + Lb * 0.34, lm + Lb * 0.12, lx + Lb * 0.1, lm + Lb * 0.44], { db: -1 }); bellows(L.rest, lx, lm, Lb, 1.62, 0.2, u, Fr(lx, lm) + 6); }
    L.bellows = { x: R(lx - Lb * 0.36), y: R(lm - Lb * (L.tall ? 0.56 : 0.76)), w: R(Lb * 0.72), h: R(Lb * (L.tall ? 1.2 : 1.24)) };

    /* ---- the logs, the iron dogs */
    logs(P, cx, fy, L.half * 1.16, u, false, 40); L.front = new Plate(W, H); logs(L.front, cx, fy, L.half * 1.16, u, true, 46);
    /* a log: it comes up from below, where he is, turns, and comes to lie on the others. The bellows: their handles are in his hands, under the edge of the picture */
    L.logAt = k => { const e = 1 - Math.pow(1 - k, 2.2), drop = k > 0.8 ? Math.abs(Math.sin((k - 0.8) * 15.7)) * (1 - k) * hh * 0.12 : 0; return { x: lerp(W * 0.54, cx + L.half * 0.06, e), y: lerp(H * 1.14, fy - L.half * 0.4, e) - Math.sin(e * Math.PI) * hh * 0.14 - drop, l: lerp(bw * 1.02, L.half * 1.55, e), a: lerp(0.42, -0.1, e) }; };
    L.work = k => { const open = 0.5 + 0.5 * Math.cos(k * Math.PI * 4); return { x: cx + bw * (L.tall ? 0.42 : 0.66), y: fy + (H - fy) * (L.tall ? 0.34 : 0.46), l: bw * (L.tall ? 0.62 : 0.84), a: Math.PI + (L.tall ? 0.62 : 0.3), open }; };
    L.P = solid(P); return L;
  }
  /** his bellows, lying along an angle: two boards, leather between them, brass at the nose. (x, y): its middle, l: its length, open: how far the boards are apart */
  function bellows(P, x, y, l, ang, open, u, f) {
    const c = Math.cos(ang), n = Math.sin(ang), p = (a, b) => [x + (a * c - b * n) * l, y + (a * n + b * c) * l], poly = (pts, pen) => P0.poly([].concat(...pts), pen), k = 0.035 + 0.11 * open; let P0;
    P.inked([x - l * 0.75, y - l * 0.75, l * 1.5, l * 1.5], g => {
      P0 = g; const leaf = s2 => { const o = a => s2 * k * clamp((0.2 - a) / 0.6, 0, 1), w = 0.03; return { o, a: [p(-0.36, o(-0.36) + s2 * 0), p(0.2, 0)] }; };
      /* seen from the side and a little from over it: a pear of wood, folds of leather under it */
      poly([p(0.2, -0.05), p(0.06, -0.13), p(-0.14, -0.2), p(-0.3, -0.19), p(-0.4, -0.1), p(-0.4, 0.1 + k), p(-0.3, 0.17 + k * 1.5), p(-0.12, 0.17 + k), p(0.08, 0.1 + k * 0.4), p(0.2, 0.05)], { m: ID.beam, b: 1, f });
      for (let i = 0; i < 4; i++) { const t = i / 4; poly([p(0.18, 0.02 + 0.015 * i), p(-0.12, 0.03 + (0.12 + k) * t), p(-0.36, 0.02 + (0.12 + k * 1.3) * t), p(-0.36, 0.045 + (0.12 + k * 1.3) * t), p(-0.12, 0.06 + (0.12 + k) * t), p(0.18, 0.035 + 0.015 * i)], { m: ID.red, b: i & 1 ? 1 : 3, f }); }
      poly([p(0.2, -0.045), p(0.06, -0.13), p(-0.14, -0.2), p(-0.3, -0.19), p(-0.4, -0.1), p(-0.41, -0.02), p(-0.32, 0.035), p(-0.12, 0.05), p(0.08, 0.035), p(0.2, 0.02)], { m: ID.beam, b: 3, f });
      { const a = p(-0.12, -0.085); g.ell(a[0], a[1], l * 0.062, l * 0.062, ink); g.ell(a[0], a[1], l * 0.045, l * 0.045, { m: ID.brass, b: 3, f }); g.ell(a[0], a[1], l * 0.018, l * 0.018, ink); } for (const a of [-0.34, -0.24, -0.02, 0.09]) for (const b of [-0.15, 0]) { const q = p(a, b * (1 - Math.max(0, a) * 4)); g.r(q[0], q[1], u, u, { m: ID.brass, b: 4, f }); }
      g.line(...p(0.05, -0.115), ...p(-0.14, -0.185), hi); g.line(...p(-0.14, -0.185), ...p(-0.3, -0.175), hi); g.bar(...p(-0.38, -0.05), ...p(-0.58, -0.06), Math.max(2, l * 0.055), { m: ID.beam, b: 3, f }); g.bar(...p(-0.36, 0.08 + k), ...p(-0.57, 0.1 + k * 1.9), Math.max(2, l * 0.055), { m: ID.beam, b: 2, f });
      g.poly([].concat(p(0.19, -0.05), p(0.19, 0.05), p(0.44, 0.018), p(0.44, -0.018)), { m: ID.brass, b: 2, f }); g.line(...p(0.2, -0.035), ...p(0.44, -0.012), { m: ID.brass, b: 5, f }); g.bar(...p(0.2, -0.055), ...p(0.2, 0.055), Math.max(1, 2 * u), { m: ID.iron, b: 3, f });
    });
  }
  /** smoke from logs that have gone out: two strands that widen */
  function smoke(g, x, y, h, v, u, k) { const t = V6.motion ? v.t : 2; for (let j = 0; j < h; j += 1) { const q = j / h, c = q < 0.3 ? PL[4] : q < 0.65 ? PL[3] : PL[2]; for (const s2 of [-1, 1]) { const X = x + s2 * (4 + q * 10) * u + Math.sin(q * 7 - t * 1.4 + s2) * (2 + 7 * q) * u, w = 1 + q * 5 * u; for (let i = -w; i <= w; i++) if (bay(R(X + i), R(y - j)) < (1 - q) * k * (1 - Math.abs(i) / (w + 1)) * 0.95) g.p(R(X + i), R(y - j), c); } } }
  room.fire = function (g, v) {
    room.build(g.W, g.H); const L = FI || (FI = paintFire()), high = seen(v.fire), P = L.P, u = L.u, clip = [L.x0 + 1, L.top, L.bw - 2, L.y1 - L.top], use = v.use, k = v.u || 0; dawnTo(v.dawn || 0); lightFire(v); TC.fill(0); outTones(v); TC[0] = v.dawn > 0.55 ? 1 : 0;
    show(g, P, 0, 0, TF, TC, null);
    if (use !== 'bellows') show(g, L.rest, 0, 0, TF, TC, null, true);
    /* what comes down: behind the flames, out of the throat */
    if (v.figs) for (const q of v.figs) if (q.place === 'chimney') { const o = room.stand(q.id, 'chimney', q); g.push(0, 0, clip); px.draw(q.id, g, { place: 'chimney', x: o.x, y: o.y, h: o.h, t: q.t === undefined ? v.t : q.t, u: q.u, light: q.light || (v.fire > 0.12 ? 'fire' : 'dark'), face: q.face, k: q.k }); g.pop(); }
    const x = L.cx, y = L.fy; if (v.fire < 0.12) { g.push(0, 0, clip); smoke(g, x, y - 6 * u, L.hh * 0.66, v, u, 1 - v.fire * 6); g.pop(); }
    embers(g, x, y - 3 * u, R(L.half * 0.9), v, u, 72); embers(g, x, y - 8 * u, R(L.half * 0.62), v, u, 75);
    fire(g, 'near', x, y - 2 * u, L.half, L.max * high, v, u, clip); show(g, L.front, 0, 0, TF, TC, null, true); embers(g, x, y - u, R(L.half * 0.95), v, u, 78); if (high > 0.3) fire(g, 'front', x - L.half * 0.1, y, L.half * 0.72, L.max * high * 0.24, v, u, clip);
    sparks(g, x, y, L.half, L.max, v, u, use === 'bellows' && k > 0.45 ? 16 : 6); if (v.soot > 0.02) soot(g, clip, v, u, 17);
    /* a log goes on */
    if (use === 'log') { const o = L.logAt(R(k * 24) / 24); show(g, over('log', R(k * 24), q => aLog(q, o.x, o.y, o.l, o.a, u, 40)), 0, 0, TF, TC, null, true); }
    if (use === 'bellows') { const b = L.work(k); show(g, over('bel', R(b.open * 5), q => bellows(q, b.x, b.y, b.l, b.a, R(b.open * 5) / 5, u, 96)), 0, 0, TF, TC, null, true); if (b.open < 0.5) { const n = [b.x + Math.cos(b.a) * b.l * 0.46, b.y + Math.sin(b.a) * b.l * 0.46]; for (let i = 0; i < 9; i++) { const t = (i + (V6.motion ? v.t * 9 : 0) % 1) / 9; g.r(lerp(n[0], x, t) + (hash(i, 1, 79) - 0.5) * 10 * t * u, lerp(n[1], y - 5 * u, t) + (hash(i, 2, 79) - 0.5) * 8 * t * u, 2 * u, u, i & 1 ? FL[4] : PL[6]); } } }
  };
  function aLog(P, x, y, len, turn, u, f) { const c = Math.cos(turn), n = Math.sin(turn), r = Math.max(3, len * 0.085), a = [x - c * len / 2, y - n * len / 2], b = [x + c * len / 2, y + n * len / 2]; P.inked([x - len, y - len * 0.5, len * 2, len], q => { q.bar(a[0], a[1], b[0], b[1], r * 2, { m: ID.beam, b: 1, f }); q.ell(b[0], b[1], r * 0.6, r, { m: ID.beam, b: 1, f }); q.bar(a[0], a[1] - r * 0.6, b[0], b[1] - r * 0.6, Math.max(1, r * 0.35), { db: 1 }); q.bar(a[0], a[1] + r * 0.7, b[0], b[1] + r * 0.7, Math.max(1, r * 0.4), { db: -1 }); for (let i = 1; i < 7; i++) { const t = i / 7.4, l = 0.09, o = r * (hash(i, 1, 95) - 0.5) * 1.3; q.bar(lerp(a[0], b[0], t), lerp(a[1], b[1], t) + o, lerp(a[0], b[0], t + l), lerp(a[1], b[1], t + l) + o, Math.max(1, u), { db: -2 }); } q.ell(a[0], a[1], r * 0.66, r, { m: ID.beam, b: 4, f }); q.ell(a[0], a[1], r * 0.42, r * 0.64, { m: ID.beam, b: 3, f }); q.ell(a[0], a[1], r * 0.18, r * 0.28, { m: ID.beam, b: 2, f }); }); }

  /** the floor under him on a run: he looks down, and it rushes by. y0: its first row, d: how many metres he has run, side: -1 to the door, 1 to the window, 0 to the fire, sway: px to the right, lift: px he is higher, far: metres from the middle, away: he has the fire at his back.
      On the way to a side he runs across the boards; to the fire along them, over the rug and onto the stone */
  const BOARD = 0.19, TIL = []; for (let i = 0; i < 12; i++) TIL.push(new Uint32Array(0));
  room.ground = function (g, v, o) {
    room.build(g.W, g.H); dawnTo(v.dawn || 0); lightFire(v, 6); const c = 0.4407 * H, yh = -0.259 * H, f = c / 1.5, b = g.buf, side = o.side || 0, cold = v.dawn > 0.4 ? 3 : 1, y0 = Math.max(0, R(o.y0 || 0)), mx = W / 2 + (o.sway || 0), lift = o.lift || 0, far = o.far === undefined ? o.d : o.far, K_ = LUT[ID.line << 5];
    /* a board keeps its own shade in the dark, but hardly */
    const tone = (m, bb, w) => { const t = TF[clamp(FL0(w), 0, 250)]; return t > cold ? LUT[(m << 5) + bb + t] : LUT[(m << 5) + 16 + bb - 1 + cold]; }, dith = q => (q / 16 - 0.47) * 9, B4 = V6.BAYER, tint = i => { const h = hash(i, 1, 101); return h < 0.3 ? 1 : h > 0.76 ? 3 : 2; };
    const edge = (x0, x1, y, cc) => { x0 = Math.max(0, FL0(x0)); x1 = Math.min(W, FL0(x1)); if (x1 > x0) b.fill(cc, y * W + x0, y * W + x1); };
    if (side) {
      /* across the boards: what the light makes of each of three boards on each of four rows, once; then a row is a copy, and what lies on it is drawn over it */
      for (let bb = 0; bb < 3; bb++) for (let r = 0; r < 4; r++) { let t = TIL[bb * 4 + r]; if (t.length !== W) t = TIL[bb * 4 + r] = new Uint32Array(W); for (let x = 0; x < W; x++) t[x] = tone(ID.floor, bb + 1, 50 + 92 * (side < 0 ? 1 - x / W : x / W) + 9 * far + dith(B4[(x & 3) | (r << 2)])); }
      let was = null, Fp = 0;
      for (let y = y0; y < H; y++) {
        const z = c / (y - y0 + lift + 0.5 - yh), F = z + o.d, k = z / f, row = y * W, i = FL0(F / BOARD), fr = F / BOARD - i, X0 = -mx * k, X1 = (W - mx) * k, hit = at => was === i && Fp / BOARD - i > at && fr <= at;
        if (was !== null && i !== was) { b.fill(K_, row, row + W); was = i; Fp = F; continue; }
        const bb = tint(i) - 1; b.set(TIL[bb * 4 + (y & 3)], row);
        const half = hash(i, 2, 101), big = Math.max(1, R(0.012 / k)); for (let j = Math.ceil(X0 / 1.25 + half); j <= X1 / 1.25 + half; j++) { const x = mx + (j - half) * 1.25 / k; edge(x, x + 1, y, K_); if (hit(0.25) || hit(0.75)) { edge(x - 0.035 / k - big, x - 0.035 / k, y, K_); edge(x + 0.035 / k, x + 0.035 / k + big, y, K_); } }
        /* grain: a few thin dark streaks on every board, and a knot here and there */
        for (let s = 0; s < 4; s++) if (hit(0.14 + 0.21 * s + 0.1 * hash(i, s, 7))) for (let q = FL0(X0 / 0.7); q <= X1 / 0.7; q++) { const h = hash(i * 5 + s, q, 31); if (h < 0.62) { const a = (q + h) * 0.7, x0 = mx + a / k, x1 = x0 + (0.12 + 0.5 * hash(q, i, 13)) / k; for (let x = Math.max(0, FL0(x0)); x < Math.min(W, x1); x++) b[row + x] = bb ? TIL[(y & 3)][x] : K_; } }
        was = i; Fp = F;
      }
      return;
    }
    /* along the boards: the nearer to the fire, the lighter. On the way to it the rug, and the hearthstone at the end */
    let Fp = 1e9; const C4 = [0, 0, 0, 0];
    for (let y = y0; y < H; y++) {
      const yy = y - y0, z = c / (yy + lift + 0.5 - yh), F = z + o.d, k = z / f, row = y * W, w = o.away ? 52 + 56 * (1 - yy / H) + 22 * far : 34 + 42 * yy / H + 26 * far, pen = (m, bb) => { for (let q = 0; q < 4; q++) C4[q] = tone(m, bb, w + dith(B4[q | ((y & 3) << 2)])); };
      const seg = (a, e, m, bb) => { a = Math.max(0, FL0(a)); e = Math.min(W, FL0(e)); if (e <= a) return; pen(m, bb); for (let x = a; x < e; x++) b[row + x] = C4[x & 3]; };
      if (!o.away && F > 2.82) { const L0 = (0 - mx) * k; for (let j = FL0(L0 / 0.52 + 0.3); ; j++) { const a = mx + (j - 0.3) * 0.52 / k, e = a + 0.52 / k; if (a >= W) break; seg(a + 1, e, ID.stone, 2); edge(a, a + 1, y, K_); } if (Fp > 2.86 && F <= 2.86 || Fp === 1e9) edge(0, W, y, K_); Fp = F; continue; }
      for (let i = FL0(-mx * k / BOARD); ; i++) { const a = mx + i * BOARD / k, e = mx + (i + 1) * BOARD / k; if (a >= W) break; seg(a + 1, e, ID.floor, tint(i)); edge(a, a + 1, y, K_); const h = hash(i, 2, 101), cut = FL0(F / 0.9 + h); if (Fp < 1e8 && FL0(Fp / 0.9 + h) !== cut) edge(a, e, y, K_); else for (let s = 0; s < 3; s++) { const q = F / 0.45 + hash(i, s, 5), n = FL0(q); if (q - n < 0.5 && hash(i * 3 + s, n, 17) < 0.55) { const x = a + (0.2 + 0.28 * s) * (e - a); edge(x, x + 1, y, K_); } } }
      if (!o.away && F > 1.84 && F < 2.52) { const u = (F - 2.18) / 0.34, rim_ = Math.abs(u) > 0.84; seg(mx - 1 / k, mx + 1 / k, ID.red, rim_ ? 3 : 1); if (!rim_) { for (let q = -2; q <= 2; q++) { const wd = (1 - Math.abs(u) / 0.62) * 0.13; if (wd > 0) { seg(mx + (q * 0.38 - wd) / k, mx + (q * 0.38 + wd) / k, ID.line, 1); const w2 = wd - 0.05; if (w2 > 0) seg(mx + (q * 0.38 - w2) / k, mx + (q * 0.38 + w2) / k, ID.red, 3); } } seg(mx - 0.95 / k, mx - 0.9 / k, ID.red, 3); seg(mx + 0.9 / k, mx + 0.95 / k, ID.red, 3); } edge(mx - 1 / k - 1, mx - 1 / k, y, K_); edge(mx + 1 / k, mx + 1 / k + 1, y, K_); }
      Fp = F;
    }
  };

  /* ==================================================================== 9. THE CALLS */
  room.build = function (w, h) {
    if (w !== W || h !== H) { W = w; H = h; M = DO = DC = WI = FI = null; for (const k in flames) delete flames[k]; }
    return room;
  };
  const win = () => WI || (WI = paintWindow()), hearth = () => FI || (FI = paintFire());
  /* where they stand at the window and in the chimney */
  const L4 = {
    ice: (id, q) => { const L = win(), b = L.out, u = q.u || 0; return { x: R(b.x + b.w * (0.62 + 0.09 * u)), y: R(L.gy(0.26 + 0.2 * u)), h: R(b.h * (0.155 + 0.13 * u)) }; },
    snow: (id, q) => { const L = win(), b = L.out, u = q.u || 0; return { x: R(b.x + b.w * (0.7 - 0.02 * u)), y: R(L.gy(0.8 + 0.2 * u)), h: R(b.h * (0.42 + 0.3 * u)) }; },
    /* never wider than the glass: on an upright phone that, and not the height, says how large it is */
    glass: () => { const L = win(), b = L.out, h = Math.min(b.h * 1.34, b.w * 1.09); return { x: R(b.x + b.w * 0.5 - h * 0.13), y: b.y + b.h - 1, h: R(h) }; },
    edge: () => { const L = win(), b = L.out, h = Math.min(b.h * 1.3, b.w * 1.12); return { x: R(b.x + b.w - h * 0.1), y: b.y + b.h - 1, h: R(h) }; },
    chimney: (id, q) => { const L = hearth(); return { x: L.cx, y: L.top, h: R(L.hh * 1.06) }; },
  };
  const clipBox = (x0, y0, x1, y1) => { x0 = Math.max(0, R(x0)); y0 = Math.max(0, R(y0)); x1 = Math.min(W, R(x1)); y1 = Math.min(H, R(y1)); return x1 - x0 < 3 || y1 - y0 < 3 ? null : { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; };
  room.boxes = function (place, v) {
    const out = {}; v = v || {};
    if (!W) return out;
    if (!place || place === 'middle') {
      if (!M) { M = paintMiddle(); finishMiddle(M); } const L = M, [sx, sy] = pan(L, v), put = (k, x0, y0, x1, y1) => { const b = clipBox(x0 - sx, y0 - sy, x1 - sx, y1 - sy); if (b) out[k] = b; }, d = L.doorQ, w = L.winQ;
      put('door', d[1][0], d[1][1], d[0][0], d[2][1]); put('window', w[0], Math.min(w[5], w[7]), w[2], Math.max(w[1], w[3])); put('fire', L.open[0] - L.s * 0.3, L.mantel.y1, L.open[2] + L.s * 0.3, L.open[3] + L.s * 0.1); put('clock', L.clock.x, L.clock.y - 3 * L.n, L.clock.x + L.clock.w, L.clock.y + L.clock.h); { const f = L.boop[0]; put('nose', f.x, f.y, f.x + f.q.w, f.y + f.q.h); }      // all of the bear: his head turns after the pointer, and a nose alone would slide out from under it
    }
    /* the door: its leaf while it hangs open, all of it when it's shut. light: what a flashlight can look through */
    if (place === 'door') { const L = doorway(), a = doorAngle(v), at = swing(L.leaf, a), e = at(1, L.y1)[0], open = a > 8; out.light = clipBox(L.x0, L.y0, L.x1, L.y1); out.door = open ? clipBox(Math.min(e, L.x0), L.y0, Math.max(L.x0, Math.min(e, L.x1)), H) : out.light; const h0 = at(0.9, L.leaf.y1 - 1.1 * L.pm), h1 = at(0.74, L.leaf.y1 - 0.6 * L.pm); out.handle = clipBox(Math.min(h0[0], h1[0]), Math.min(h0[1], h1[1]), Math.max(h0[0], h1[0]), Math.max(h0[1], h1[1])); }
    if (place === 'window') { const b = win().out; out.window = { x: b.x, y: b.y, w: b.w, h: b.h }; out.light = { x: b.x, y: b.y, w: b.w, h: b.h }; }
    if (place === 'fire') { const L = hearth(), k = L.basket, l = L.bellows; out.fire = { x: L.x0, y: L.top, w: L.bw, h: L.y1 - L.top }; out.basket = clipBox(k.x - 3, k.y - 3, k.x + k.w + 3, k.y + k.h + 3); out.bellows = clipBox(l.x - 3, l.y - 3, l.x + l.w + 3, l.y + l.h + 3); }
    return out;
  };
  room.stand = function (id, place, v) {
    if (place === 'middle') { const L = M, a = AFTER[id] || AFTER.brace, [sx, sy] = pan(L, v), z = a[1], xx = L.tall ? a[0] * 0.52 : a[0]; return { x: R(L.X(xx, z)) - sx, y: R(L.Y(0, z)) - sy, h: R(a[2] * L.f / z) }; }
    if (L4[place]) return L4[place](id, v || {});
    if (place === 'path' && v) { const o = doorway().at(v.u || 0); return { x: R(o.x), y: R(o.y), h: R(o.h) }; }
    if (place === 'face') { const L = doorway(); return { x: R((L.x0 + L.x1) / 2 + L.pm * 0.04), y: L.y1 + R(L.pm * 0.02), h: R(L.hd * 0.98) }; }
    return null;
  };

  room._ = { get M() { return M; },  Plate, show, ID, fix, SKY, TF, TC, TD, lightFire, way, rim, stone, courses, fir, sky, moon, mask, bulb, digits, flame, fire, embers, sparks, beat, dawnTo, ink, hi, lo, lo2, NO, clamp, lerp, hash, bay, col, K0, S0, DEEP, INK, ROSE, MAUVE };
})();
