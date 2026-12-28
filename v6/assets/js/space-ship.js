'use strict';
/* v6 · space-ship.js: the two craft he flies, drawn here so the places and the
   films show the same ones. Both stand at (x, y) = the middle of their feet, on
   the ground row.

     V6.space.ship.draw(g, x, y, { flame, t, face, door, fins, outline })
        his own ship: a white rocket with Groton Red nose, band and fins.
        ship.W 38, ship.H 66; flame 0..1 (how hard it burns, t moves it);
        face: he looks out of the porthole; door: 0..1 open, a ladder down
     V6.space.ship.mini(g, x, y, ang, { flame, t })   12 px of it, its middle at
        (x, y), nose toward ang (radians, 0 = right, clockwise on screen)
     V6.space.lander.draw(g, x, y, { flame, t, face, part: 'all' | 'up' | 'base', outline })
        the lunar lander: a foil base on four legs with a ladder, the cabin on
        top. part 'up' is the cabin alone (it leaves the base behind, as the real
        one did), its anchor the same. lander.W 54, lander.H 50, lander.cut 25
     ship.flame(g, x, y, k, t, w)   the exhaust alone, down from (x, y)

   And how he gets out of one and leaves in it, the same on every landing:

     const C = V6.space.craft(api, { kind: 'ship' | 'lander', him, board })
       makes the place's 'ship' spot itself; a click on it is C.leave()
       C.x, C.y            where it stands (set them in layout())
       C.aboard            he is inside: do not draw him yourself
       C.arrive(x, done)   in enter(): he is inside; once the place can be seen the
                           door opens, he steps out and goes to x, then done()
       C.leave()           he goes to it, gets in, it lifts off, api.up(). A second
                           click goes at once. Motion off: at once
       C.draw(g, t, dt)    every frame, before him (it seats its spot too)
       C.bob               (t) => px, for a ship that hovers in a sky
       C.onLift(k)         0..1 while it lifts off (blow the dust away)
       board(done)         your own way of bringing him to the door, for a place
                           without a floor; default: him.goTo(C.x) */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.space || !V6.Surface) return;
  const N = V6.space, P = V6.PAL, SL = P.slate, RED = P.groton, FL = P.flame, SK = P.skin, TP = P.topic, INK = P.ink, LN = P.ladder.night;
  const { col, hash, clamp } = V6, RAD = Math.PI / 180;

  const cache = {};
  const cached = (k, w, h, fn) => cache[k] || (cache[k] = V6.make(w, h, fn));
  V6.on('look', () => { for (const k in cache) if (/face/.test(k)) delete cache[k]; });
  function ringed(g, s, x, y, c) {
    if (!c) return;
    const k = col(c);
    for (let j = -1; j <= s.H; j++) for (let i = -1; i <= s.W; i++) {
      const at = (a, b) => a >= 0 && b >= 0 && a < s.W && b < s.H && s.buf[b * s.W + a];
      if (!at(i, j) && (at(i + 1, j) || at(i - 1, j) || at(i, j + 1) || at(i, j - 1))) g.p(x + i, y + j, k);
    }
  }
  /** his face behind a round pane, r px */
  function pane(g, cx, cy, r, face) {
    g.ell(cx, cy, r + 1, r + 1, SL[4]); g.ell(cx, cy, r, r, face ? LN[4] : LN[2]);
    if (face) {
      const c = V6.leo.colours();
      g.r(cx - 3, cy - 2, 7, 5, c.skin[2]); g.r(cx - 2, cy + 3, 5, 1, c.skin[1]);
      g.r(cx - 3, cy - 4, 7, 2, c.hair[1]); g.hl(cx - 3, cy - 2, 2, c.hair[1]); g.hl(cx + 1, cy - 2, 3, c.hair[1]); g.vl(cx - 4, cy - 3, 4, c.hair[0]); g.vl(cx + 4, cy - 3, 3, c.hair[0]);
      g.vl(cx - 1, cy, 2, INK); g.vl(cx + 2, cy, 2, INK);
    }
    g.p(cx - r + 2, cy - 2, SL[9]); g.p(cx - r + 1, cy - 1, SL[9]); g.p(cx - r + 3, cy - 3, SL[9]);
  }
  function flame(g, x, y, k, t, w) {
    if (!(k > 0)) return;
    const n = Math.round((8 + 20 * k) * (0.85 + 0.15 * Math.sin(t * 41))), C = [FL[5], FL[4], FL[3], FL[2], FL[1], FL[0]];
    w = w || 7;
    for (let j = 0; j < n; j++) {
      const u = j / n, half = (w / 2) * (1 - u * u) * (0.8 + 0.35 * Math.sin(u * 9 - t * 30));
      for (let i = -Math.ceil(half); i <= Math.ceil(half); i++) {
        const q = Math.abs(i) / Math.max(0.6, half), v = u * 3.2 + q * 1.9 + V6.bay(x + i, y + j) * 1.2 - 0.6;
        if (q > 1.05 || v > 5.6) continue;
        g.p(x + i, y + j, C[clamp(Math.floor(v), 0, 5)]);
      }
    }
  }

  /* ------------------------------------------------------------ his ship */
  const SH = { W: 38, H: 66 };
  function hull(o) {
    return cached('ship' + (o.face ? 'face' : '') + (o.door ? 'door' : ''), SH.W, SH.H, s => {
      const cx = 19, half = y => (y < 24 ? 11 * Math.sin(Math.min(1, (y + 1.5) / 25) * Math.PI / 2) : y < 44 ? 11 : 11 - (y - 44) * 0.36);
      /* the fins behind, then the hull, then the front fin */
      const fin = d => { for (let y = 36; y < 65; y++) { const w = y < 56 ? (y - 36) * 0.52 : 10.5 - (y - 56) * 0.1; const x0 = d < 0 ? cx - 7 - Math.round(w) : cx + 7; g2(s, x0, y, Math.round(w) + 1, d < 0 ? (y < 48 ? RED[3] : RED[2]) : (y < 48 ? RED[2] : RED[1])); } s.r(d < 0 ? cx - 19 : cx + 14, 64, 6, 2, SL[5]); };
      const g2 = (q, x, y, w, c) => q.hl(x, y, w, c);
      fin(-1); fin(1);
      for (let y = 0; y < 56; y++) {
        const w = Math.round(half(y));
        for (let i = -w; i <= w; i++) {
          const u = i / Math.max(1, w), nose = y < 13, band = y >= 45 && y < 48;
          const k = u < -0.62 ? 1 : u < -0.1 ? 0 : u < 0.42 ? 1 : u < 0.8 ? 2 : 3;
          s.p(cx + i, y, nose ? [RED[4], RED[3], RED[2], RED[1]][k] : band ? [RED[3], RED[2], RED[2], RED[1]][k] : [SL[9], SL[8], SL[7], SL[5]][k]);
        }
        if (y === 13 || y === 32) for (let i = -w + 1; i < w; i++) if ((i + y) % 2) s.p(cx + i, y, SL[6]);      // a seam
      }
      s.r(cx - 5, 56, 11, 3, SL[4]); s.r(cx - 4, 59, 9, 3, SL[2]); s.hl(cx - 5, 56, 5, SL[6]);                 // the engine
      s.r(cx - 2, 48, 5, 16, RED[2]); s.vl(cx - 2, 48, 16, RED[3]); s.vl(cx + 2, 49, 15, RED[1]); s.r(cx - 2, 64, 5, 2, SL[5]);
      pane(s, cx, 23, 6, o.face);
      s.box(cx - 4, 33, 9, 12, SL[6]); if (o.door) s.r(cx - 3, 34, 7, 11, FL[4]), s.r(cx - 3, 34, 2, 11, FL[5]);
      else s.p(cx + 2, 39, SL[4]);
    });
  }
  const outlined = {};
  function skin(key, raw) { return outlined[key] && outlined[key].raw === raw ? outlined[key].s : (outlined[key] = { raw, s: V6.outlined(raw, INK) }).s; }
  SH.draw = (g, x, y, o) => {
    o = o || {};
    x = Math.round(x); y = Math.round(y);
    const raw = hull(o), s = skin('ship' + !!o.face + !!o.door, raw), dx = (s.W - raw.W) / 2, dy = (s.H - raw.H) / 2;
    if (o.flame) flame(g, x, y - 5, o.flame, o.t || 0, 9);
    if (o.outline) ringed(g, s, x - 19 - dx, y - SH.H - dy, o.outline);
    g.blit(s, x - 19 - dx, y - SH.H - dy);
    if (o.door) for (let j = 0; j < 20; j++) { if (j % 4 === 0) g.hl(x - 3, y - 21 + j, 7, SL[6]); g.p(x - 4, y - 21 + j, SL[4]); g.p(x + 4, y - 21 + j, SL[4]); }
  };
  const MINI = V6.sprite(['...rr.......', '..rRRr......', 'rrwwwwwwrr..', 'RRwwbbwwwRRr', 'rrwwwwwwrr..', '..rRRr......', '...rr.......'], { r: RED[2], R: RED[3], w: SL[9], b: TP.rink[2] }, {});
  SH.mini = (g, x, y, ang, o) => {
    o = o || {};
    if (o.flame) { const c = Math.cos(ang), q = Math.sin(ang), n = Math.round(3 + 5 * o.flame + 2 * Math.sin((o.t || 0) * 40)); for (let i = 0; i < n; i++) { const d = 6 + i, c2 = i < n * 0.35 ? FL[5] : i < n * 0.7 ? FL[3] : FL[1]; g.p(Math.round(x - c * d), Math.round(y - q * d), c2); if (i < n * 0.5) { g.p(Math.round(x - c * d - q), Math.round(y - q * d + c), FL[2]); g.p(Math.round(x - c * d + q), Math.round(y - q * d - c), FL[2]); } } }
    N.spin(g, MINI, x, y, ang, o);
  };
  SH.flame = flame;
  N.ship = SH;

  /* ------------------------------------------------------------ the lander */
  const LA = { W: 54, H: 50, cut: 25 };
  const FOIL = [SK[3], SK[2], SK[1], SK[0], P.wood[2]];
  function base() {
    return cached('base', LA.W, LA.H, s => {
      const leg = (x0, y0, x1, y1, c) => { s.line(x0, y0, x1, y1, c); s.line(x0 + 1, y0, x1 + 1, y1, c); };
      leg(17, 30, 5, 47, SL[6]); leg(36, 30, 48, 47, SL[4]); leg(16, 40, 6, 46, SL[5]); leg(37, 40, 47, 46, SL[4]);
      s.r(1, 48, 10, 2, SL[7]); s.r(43, 48, 10, 2, SL[5]); s.hl(2, 47, 8, SL[8]); s.hl(44, 47, 8, SL[6]);
      for (let y = 25; y < 41; y++) for (let x = 13; x < 41; x++) {                          // crinkled foil in panels
        if ((y < 27 || y > 38) && (x < 15 || x > 38)) continue;
        const pn = Math.floor((x - 13) / 7), lit = 1 + pn * 0.62 + hash(Math.floor(x / 2) + y, y >> 1, 9) * 1.5 - (y < 28 ? 0.8 : 0);
        s.p(x, y, FOIL[clamp(Math.floor(lit), 0, 4)]);
      }
      s.hl(13, 33, 28, P.wood[1]); for (let k = 1; k < 4; k++) s.vl(13 + k * 7, 26, 14, P.wood[2]);
      s.r(23, 41, 9, 2, SL[5]); s.r(22, 43, 11, 3, SL[3]); s.hl(22, 45, 11, SL[2]);            // the engine bell
      for (let y = 28; y < 48; y += 3) s.hl(6 + Math.round((47 - y) * 0.62), y, 5, SL[9]);      // the ladder, down the near leg
    });
  }
  function cabin(face) {
    return cached('cabin' + (face ? 'face' : ''), LA.W, LA.H, s => {
      for (let y = 5; y < 25; y++) {
        const in0 = y < 9 ? 9 - y : y > 20 ? y - 20 : 0;
        for (let x = 14 + in0; x < 40 - in0; x++) { const u = (x - 14) / 26; s.p(x, y, u < 0.12 ? SL[8] : u < 0.46 ? SL[9] : u < 0.74 ? SL[7] : SL[5]); }
      }
      s.r(9, 11, 6, 9, SL[6]); s.r(39, 11, 6, 9, SL[4]); s.hl(9, 11, 6, SL[8]);                 // tanks
      s.r(20, 5, 14, 1, SL[9]); s.vl(31, 7, 16, SL[4]); s.hl(16, 21, 22, SL[5]);
      pane(s, 23, 13, 5, face);
      s.r(33, 9, 4, 4, LN[3]); s.box(33, 9, 4, 4, SL[4]);
      s.vl(36, 0, 5, SL[6]); s.ell(36, 1, 3, 1, SL[8]); s.vl(18, 1, 4, SL[6]); s.p(18, 0, RED[3]);   // the dish and the beacon
      s.r(7, 9, 2, 2, SL[8]); s.r(45, 9, 2, 2, SL[5]); s.r(7, 20, 2, 2, SL[8]); s.r(45, 20, 2, 2, SL[5]);   // thrusters
      s.r(23, 25, 8, 1, SL[3]);
    });
  }
  LA.draw = (g, x, y, o) => {
    o = o || {};
    x = Math.round(x) - 27; y = Math.round(y) - LA.H;
    const parts = [];
    if (o.part !== 'up') parts.push(skin('base', base()));
    if (o.part !== 'base') parts.push(skin('cabin' + !!o.face, cabin(o.face)));
    if (o.flame) flame(g, x + 27, y + (o.part === 'up' ? 27 : 46), o.flame, o.t || 0, o.part === 'up' ? 7 : 9);
    if (o.outline) parts.forEach(s => ringed(g, s, x - (s.W - LA.W) / 2, y - (s.H - LA.H) / 2, o.outline));
    parts.forEach(s => g.blit(s, x - (s.W - LA.W) / 2, y - (s.H - LA.H) / 2));
  };
  N.lander = LA;

  /* ---------------------------------------------------- out, and away again */
  N.craft = function (api, o) {
    const lunar = o.kind === 'lander', art = lunar ? LA : SH, him = o.him;
    const C = { x: 0, y: 0, aboard: false, mode: 'stand', t: 0, lift: 0, bob: null, onLift: null, door: 0 };
    let to = null, done = null;
    const S = C.spot = api.spot('ship', { travel: true, on: () => C.leave() });
    C.arrive = (x, fn) => {
      to = x; done = fn || null; C.t = 0; C.lift = 0;
      if (!V6.motion) { C.aboard = false; C.mode = 'stand'; C.door = 0; if (him.mode !== 'free') him.land(x); if (done) done(); return; }
      C.aboard = true; C.mode = 'arrive';
    };
    C.leave = () => {
      if (!V6.motion || C.mode === 'board' || C.mode === 'lift') { api.up(); return; }
      C.mode = 'board'; C.t = 0; C.door = 1;
      if (!C.pace) C.pace = him.o.speed;
      him.set({ speed: C.pace * 1.7 });                      // no dawdling on the way back
      const inside = () => { if (C.mode !== 'board') return; C.aboard = true; C.mode = 'close'; C.t = 0; };
      if (C.aboard) inside(); else if (o.board) o.board(inside);
      else if (him.air) { const was = him.done; him.done = () => { if (was) was(him); him.goTo(C.x, inside); }; }
      else him.goTo(C.x, inside);
    };
    (N.crafts = N.crafts || {})[api.id] = C;                 // the films ask a place for its picture without him (space-travel.js)
    C.reset = () => { if (C.pace) him.set({ speed: C.pace }); C.mode = 'stand'; C.aboard = false; C.lift = 0; C.door = 0; C.t = 0; };
    C.draw = (g, t, dt) => {
      C.t += dt;
      if (!V6.motion && /^(board|close|lift)$/.test(C.mode)) { C.mode = 'gone'; api.up(); }     // motion went off on the way
      if (C.mode === 'arrive') {
        C.door = C.t > 0.35 ? 1 : 0;
        if (C.t > 0.7) { C.aboard = false; C.mode = 'out'; C.t = 0; if (him.mode !== 'free') { him.land(C.x); him.goTo(to, () => { if (done) done(); }); } else if (done) done(); }
      } else if (C.mode === 'out' && C.t > 1.4) { C.mode = 'stand'; C.door = 0; }
      else if (C.mode === 'close' && C.t > 0.3) { C.mode = 'lift'; C.door = 0; C.t = 0; api.play('ship.lift'); }
      else if (C.mode === 'lift') { const k = Math.min(1, C.t / 1.25); C.lift = k < 0.25 ? 0 : Math.pow((k - 0.25) / 0.75, 2.2) * (C.y + 30); if (C.onLift) C.onLift(k); if (k >= 1) { C.mode = 'gone'; api.up(); } }
      const x = C.x + (C.mode === 'lift' && C.lift < 6 ? (Math.floor(t * 30) % 2) : 0), y = C.y - C.lift + (C.bob ? Math.round(C.bob(t)) : 0);
      const face = C.aboard, line = S.on ? P.cream : null, burn = C.mode === 'lift' ? 1 : C.bob ? 0.25 : 0;
      if (C.mode !== 'gone') {
        if (lunar && C.mode === 'lift') { LA.draw(g, C.x, C.y, { part: 'base' }); LA.draw(g, x, y, { part: 'up', face, flame: burn, t }); }
        else art.draw(g, x, y, { face, door: !lunar && C.door, flame: burn, t, outline: line });
      }
      S.seat(C.x, y - art.H / 2, art.W, art.H, C.mode !== 'lift' && C.mode !== 'gone');
    };
    return C;
  };
})();
