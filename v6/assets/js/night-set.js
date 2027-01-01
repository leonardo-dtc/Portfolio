'use strict';
/* v6 · night-set.js: the places of Night Shift in three dimensions. V6.night.set
   The cabin at night, the land around it, the lab, the roof, the tablet, and his own hands, in one scene of night-gl.js. It keeps no time and
   knows no rules: tell it what the night looks like, step it, draw it. It is one of the two pictures of the game; night-px.js is the other, and
   both answer to the same calls, so night-game.js can put either of them on.

   ==== 1. EACH FRAME
     set.ok()                       can this browser draw it (WebGL 2)?
     set.build()                    once, about 0.1 s; do it before midnight, not in the first frame of the night      set.isBuilt()
     set.reset()                    as at midnight, at once; every figure gone. Also for "again" and for leaving
     set.area = api.area            the free part of the screen { x, y, w, h }, so the tablet stays clear of the bars. null: all of it
     for (const e of N.step(1 / 60)) set.event(e);      what the rules' events move: a blow on the door, a kick, a camera that tears, the clock that rings
     set.follow(N.S);               the rest of the rules' state: where he is, his hands, the clock, the fire, the pendulum, the tablet, all four figures
     set.step(dt); set.draw(g);     draw is false while there is no picture yet. The HUD goes on top
     set.rest()                     he has left, or the other picture is on. The engine's own big things go with N.gl.rest()
     So a night needs nothing more than this. What follows is for the title, the morning, tests, and other games.

   ==== 2. set.state({ ... })       give only what changed. Numbers glide there by themselves; with motion off they are there at once.
     place: 'middle' | 'door' | 'window' | 'fire'       stand there. Short for the next three
     spot, p, goal                  a walk: which place it belongs to, how far out he is 0 (the middle) .. 1 (there), and where he is going
     look: [x, y] -1 .. 1 or null   the pointer: he turns his head after it. From the middle x -1 is the door with the gap at its foot, x 1 the window; at a
                                    place it is only a little
     lean 0 .. 1                    he leans in to look
     use, u                         what his hands do, and how far: 'door' 'shutters' 'log' 'bellows' or null
     beam 0 | 1                     the flashlight's beam                                                   lamp 0 .. 1  the bulbs on the wall (the tutorial)
     crack 0 .. 1                   how far the door stands open. Its latch is broken: 1 unless somebody holds it shut     door 0 .. 1  open all the way             shutters 0 .. 1  closed
     fire 0 .. 1                    under set.PALE the flames are small, and the chimney isn't safe
     clock: '3:24'                  what the alarm clock on the mantel says, and the tablet with a.m. or p.m. after it. '6:00' after another time: it rings
     hour -1 (11 p.m.) .. 6         p.m. or a.m., and for the tablet if there is no clock
     tablet 0 | 1, cam, charge 0 .. 1, dead        the tablet is up; 'pond' 'path' 'lab' 'roof' 'cabin'; its charge; nothing on the screen
     swing -1 .. 1 or null, wound 0 .. 1, wind 0 | 1        on the table, which only the Cabin camera sees: the metronome's rod (null: it has stopped), what is
                                    left in its spring (the red gauge on the small motor), and the button that winds it, held down
     storm, dawn, dark 0 .. 1       weather, morning, and a black picture in which only the clock is still lit
     stars 0 .. 5                   how many hang from the beam over the fireplace
     feet, push, knock 0 .. 1       somebody stands outside the door: two dark places in the light under it; pushes; hits the shutters
     soot 0 .. 1                    it falls from the chimney
     couch, stranger                the small scares of the Cabin camera: somebody on the couch; a fifth one in the room
     mask, breath                   and of the room: the mask over the fireplace has turned, with another at the edge of the window; a breath that is not his
     set.snap() puts all of it in place at once.   set.now is the state (read it).   set.at is the place he stands at, null on the way.

   ==== 3. THE FIGURES              set.put(id, place, { u, pose, secs })      stands it there, in the pose that belongs there. place null: gone
     backup       'net' 'ice' 'snow' 'glass'  and 'edge' (it looks round the window's frame) 'couch' 'asleep' (in the morning, by the fire)
     brace        'stand' 'floor' 'path' (u 0 .. 1, from between the firs to some steps before the door, beside its light) 'door' (against it, seen from behind on the Path
                  camera) 'face' (right behind the crack, bent down to it)
     case         'shut'   'out' (u 0 .. 1: it opens, stands up on the table, and pulls itself up into the rafters)
                  and where it hides, each named after the camera that sees it: 'cabin' under a beam over his head, and on end with its lid open 'lab' before
                  the pale door · 'path' on the wall beside the door · 'roof' on the snow before the chimney · 'pond' on the near end of the ice
     resurfacer   'rink' (u 0 .. 1 is one lap) 'roof' (u 0 .. 1) 'chimney' (u 0 .. 1 comes down)
     all four     'after': beside the embers, seen from the middle (behind the window after a loss, and behind the title for a moment)
     set.fig(id) is the model (set.figs[id]), set.where(id, place, u) is { at, rot, scale, pose, seen: [cameras] }, set.spots() lists all places.
     While night-figures-a.js or -b.js is missing a plain shape stands in.

   ==== 4. OTHER CALLS
     set.boxes(place)               { name: { x, y, w, h } } in art pixels, for real buttons; what is not in the picture now is not there. Without a place:
                                    where he is.   middle: door, window, fire, clock (they move with his head)
                                    door: door, handle   window: window   fire: fire, basket, bellows
                                    'tablet': screen, case, pond, path, lab, roof, cabin, and wind while the Cabin camera is on
     set.camNames                   { pond: 'Pond', ... }
     set.jolt(what, k)              one blow that settles again: 'push' 'knock' 'kick' (the Case on the table, and the metronome hops) 'feet'
     set.glitch(k)                  the tablet's picture tears     set.sparks(secs)  a shower of them in the fireplace
     set.shoot(camera, surface)     one of the five live pictures, for the title or a menu
     set.scare(id, { from, sound, look, onend })      the engine's jumpscare, in this room. from: a place's name. The Brace has come in by the door behind him
                                    and he turns round to it; the Case is over him, wherever he stands. It is over when s.step(dt) is false;
                                    until then only s.step and s.draw(g), not set.step and set.draw. Everything is put back at the end
     set.portrait(id, surface, { v: 0 .. 20, dt })      one of the four for the custom night. v 0: it is off, a dark shape
     set.dawn(u), set.star(n)       the same as state({ dawn }), state({ stars })
     set.onstep(side)               if it is there: a foot comes down while he walks.   set.onlog()  if it is there: a log has landed

   Metres, y up. The fire is at -z, the door at -x, the window at +x, the table at +z, behind his back. The lab is far below, the cameras cannot see that. */
(function () {
  const V6 = window.V6 = window.V6 || {}, N = V6.night = V6.night || {};
  let G = null, S = null;
  const set = N.set = {}, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, DEG = 180 / Math.PI;
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, span = (v, a, b) => clamp((v - a) / (b - a), 0, 1);

  /* ================================================================ materials and textures */
  function materials() {
    const P = V6.PAL, NI = P.ladder.night, DU = P.ladder.dusk, K0 = NI[0], S0 = P.slate[0], D = P.deep, W = P.wood, K = P.skin, H = P.hair;
    G.ramp('skin', { cool: [K0, S0, H[1], P.plum[3], P.plum[4], P.plum[5], P.plum[6]], warm: [K0, D, W[0], W[1], K[0], K[1], K[2], K[3]], albedo: 0.46 });
    G.ramp('hair', { cool: [K0, S0, H[0], H[1], H[2], H[3]], warm: [K0, D, H[0], H[1], H[2], P.plum[4]], albedo: 0.3 });
    G.ramp('dawn', { cool: [K0, NI[1], NI[2], NI[3], NI[4], NI[5], DU[1], DU[2], DU[3], DU[4], DU[5], DU[6]], albedo: 0.3 });
    G.ramp('fir', { cool: [K0, S0, NI[2], P.slate[1], P.slate[2], P.slate[3]], warm: [K0, D, P.ink, P.plum[2], P.plum[3]], albedo: 0.2 });
    G.ramp('hut', { cool: [K0, S0, NI[2], P.slate[1], H[1], H[2], P.plum[4], P.plum[5]], warm: [K0, D, W[0], W[1], W[2], W[3], W[4], K[1], K[2]], albedo: 0.36 });     // the cabin's own boards

    G.ramp('pond', { cool: [K0, S0, NI[2], NI[5], NI[6], P.slate[3], P.slate[4], P.slate[5], P.slate[6], P.slate[7]], warm: [K0, D, P.ink, H[1], P.plum[3], P.plum[4], P.plum[5]], albedo: 0.5 });            // ice at night

    /* walls: upright boards, as by day. One tile is 1.6 m at px 40 */
    const boards = (name, seed, lo, hi, seams) => G.tex(name, 64, 64, (t, ink) => {
      const r = V6.rng(seed), at = [0, 10, 21, 32, 42, 53, 64];
      for (let i = 0; i < 6; i++) {
        const x = at[i], w = at[i + 1] - x, s = lerp(lo, hi, r()); t.r(x, 0, w, 64, ink(null, s));
        for (let k = 0; k < 9; k++) { const gx = x + 2 + Math.floor(r() * (w - 3)), gy = Math.floor(r() * 64), l = 5 + Math.floor(r() * 16); for (let y = gy; y < gy + l; y++) t.p(gx, y % 64, ink(null, s * (k & 1 ? 0.8 : 1.14))); }
        if (r() > 0.45) { const ky = Math.floor(r() * 60); t.ell(x + w / 2, ky, 2, 1, ink(null, s * 0.55)); t.hl(x + 3, ky - 2, w - 5, ink(null, s * 0.78)); t.hl(x + 3, ky + 2, w - 5, ink(null, s * 0.78)); }
        for (let k = 0; k < seams; k++) { const y = Math.floor(r() * 64); t.hl(x, y, w, ink(null, 0.34)); t.p(x + 2, (y + 2) % 64, ink('steel', 0.7)); t.p(x + w - 2, (y + 2) % 64, ink('steel', 0.7)); }
        t.vl(x, 0, 64, ink(null, 0.3)); t.vl(x + 1, 0, 64, ink(null, s * 1.2));
      }
    });
    boards('set-wall', 4, 0.78, 1.12, 1); boards('set-floor', 11, 0.7, 1.16, 1); boards('set-out', 23, 0.6, 1, 0);
    G.tex('set-grain', 32, 32, (t, ink) => { const r = V6.rng(5); for (let y = 0; y < 32; y += 1) if (r() > 0.45) { const x = Math.floor(r() * 32), l = 6 + Math.floor(r() * 18), s = r() > 0.5 ? 0.8 : 1.16; for (let i = 0; i < l; i++) t.p((x + i) % 32, y, ink(null, s)); } });
    G.tex('set-stone', 32, 32, (t, ink) => { const r = V6.rng(9); for (let i = 0; i < 46; i++) t.p(Math.floor(r() * 32), Math.floor(r() * 32), ink(null, r() > 0.5 ? 0.76 : 1.2)); t.line(3, 20, 12, 26, ink(null, 0.66)); t.line(20, 4, 25, 11, ink(null, 0.7)); });
    G.tex('set-soot', 32, 32, (t, ink) => { const r = V6.rng(19); for (let y = 0; y < 32; y += 8) { t.hl(0, y, 32, ink(null, 0.4)); for (let x = (y & 8 ? 0 : 8); x < 32; x += 16) t.vl(x, y, 8, ink(null, 0.4)); for (let i = 0; i < 7; i++) t.p(Math.floor(r() * 32), y + Math.floor(r() * 8), ink(null, r() > 0.6 ? 1.3 : 0.7)); } });
    G.tex('set-masonry', 64, 64, (t, ink) => { const r = V6.rng(31); t.r(0, 0, 64, 64, ink(null, 0.34)); for (let y = 0; y < 64; y += 8) { let x = Math.floor(r() * 8); const x0 = x; while (x < 64 + x0) { const w = Math.min(7 + Math.floor(r() * 8), 64 + x0 - x), plum = r() > 0.78, s = 0.7 + r() * 0.5; for (let i = 0; i < w - 1; i++) for (let j = 1; j < 8; j++) { if ((i === 0 || i === w - 2) && (j === 1 || j === 7)) continue; t.p((x + i) % 64, y + j, ink(plum ? 'plum' : null, j === 1 ? s * 1.2 : s)); } x += w; } } });

    /* the rug: his, with the white border and the chain of diamonds */
    G.tex('set-rug', 128, 64, (t, ink) => {
      const w = ink('bone', 0.92), w2 = ink('bone', 0.7), red = ink('groton', 1.2), dk = ink('groton', 0.7);
      t.r(0, 0, 128, 64, w); for (let x = 0; x < 128; x += 4) { t.vl(x, 0, 3, w2); t.vl(x, 61, 3, w2); } t.r(0, 9, 128, 46, red); t.hl(0, 5, 128, dk); t.hl(0, 58, 128, dk); t.hl(0, 9, 128, dk); t.hl(0, 54, 128, dk);
      for (let c = 0; c < 8; c++) { const x = c * 16 + 8; for (let y = 12; y < 52; y++) { const d = Math.abs(y - 32), h = 7 - Math.abs(((d + 7) % 14) - 7); if (d < 20) { t.p(x - h, y, w); t.p(x + h - 1, y, w); if (h > 4) t.p(x, y, dk); } } t.r(x - 2, 31, 4, 3, w); t.hl(x - 8, 32, 4, w); t.hl(x + 5, 32, 3, w); }
    });
    G.tex('set-plaid', 32, 32, (t, ink) => { t.r(0, 0, 32, 32, ink('bone', 0.95)); for (const [p, w, k, s] of [[3, 5, 'groton', 0.95], [17, 3, 'rink', 1.3], [25, 1, 'groton', 0.7]]) { for (let y = 0; y < 32; y++) for (let i = 0; i < w; i++) { if ((y + i) & 1) t.p(p + i, y, ink(k, s)); if ((y + i) % 3) t.p(y, p + i, ink(k, s)); } } });
    G.tex('set-sweater', 32, 32, (t, ink) => { t.r(0, 0, 32, 32, ink('groton', 0.95)); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const a = (x >> 3) & 1, b = (y >> 3) & 1; if (a && b) t.p(x, y, ink('dark', 0.7)); else if ((a || b) && ((x + y) & 1)) t.p(x, y, ink('dark', 0.9)); } for (let y = 1; y < 32; y += 4) for (let x = (y >> 2) & 1; x < 32; x += 2) if (((x >> 3) & 1) !== ((y >> 3) & 1)) t.p(x, y, ink(null, 0.8)); });
    G.tex('set-couch', 32, 32, (t, ink) => { const r = V6.rng(3); for (let i = 0; i < 60; i++) t.p(Math.floor(r() * 32), Math.floor(r() * 32), ink(null, r() > 0.5 ? 0.84 : 1.14)); });
    G.tex('set-log', 16, 16, (t, ink) => { t.r(0, 0, 16, 16, ink('hut', 1.5)); for (const q of [7, 5, 3, 1]) t.ell(8, 8, q, q, ink('hut', q & 2 ? 1.1 : 1.6)); t.line(8, 8, 13, 4, ink('hut', 0.6)); });
    G.tex('set-bark', 32, 32, (t, ink) => { const r = V6.rng(7); for (let i = 0; i < 26; i++) { const x = Math.floor(r() * 32), y = Math.floor(r() * 32), l = 3 + Math.floor(r() * 9); for (let k = 0; k < l; k++) t.p((x + k) % 32, y, ink(null, i & 1 ? 0.55 : 1.3)); } });
    G.tex('set-wicker', 16, 16, (t, ink) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.p(x, y, ink(null, ((x >> 2) + (y >> 1)) & 1 ? 1.1 : 0.62)); });

    /* the five games on their shelf */
    G.tex('set-cards', 128, 32, (t, ink) => ['rink', 'research', 'music', 'build', 'groton'].forEach((k, i) => {
      const x = i * 25 + 1; t.r(x, 0, 23, 32, ink('slate', 0.7)); t.r(x + 2, 2, 19, 21, ink(k, 1.1)); const w = ink('bone', 1), d = ink('dark', 0.8);
      if (i === 0) { t.r(x + 9, 6, 4, 8, w); t.r(x + 9, 11, 8, 3, w); t.hl(x + 7, 16, 11, w); } if (i === 1) { t.r(x + 6, 6, 11, 11, w); t.r(x + 8, 9, 7, 4, d); for (let q = 0; q < 4; q++) t.vl(x + 7 + q * 3, 18, 3, d); } if (i === 2) { t.r(x + 5, 7, 13, 12, ink('ice', 1.2)); t.ell(x + 11, 13, 3, 3, ink('rink', 0.6)); }
      if (i === 3) { t.r(x + 5, 15, 13, 6, w); t.line(x + 11, 4, x + 7, 14, d); t.line(x + 11, 4, x + 15, 14, d); t.r(x + 9, 9, 5, 5, d); } if (i === 4) { t.box(x + 5, 6, 13, 13, w); for (let q = 0; q < 5; q++) { t.vl(x + 7 + q * 2, 8, 9, ink('bone', 0.6)); } t.r(x + 9, 13, 4, 4, d); }
      t.hl(x + 7, 27, 9, ink('slate', 1.2));
    }));
    G.tex('set-screen', 32, 32, (t, ink) => { t.r(0, 0, 32, 32, ink('ink', 1)); for (let y = 0; y < 32; y += 3) t.hl(0, y, 32, ink('slate', 0.12)); });

    /* outside */
    G.tex('set-snow', 64, 64, (t, ink) => { const r = V6.rng(41); for (let i = 0; i < 70; i++) { const x = Math.floor(r() * 64), y = Math.floor(r() * 64), l = 1 + Math.floor(r() * 5); for (let k = 0; k < l; k++) t.p((x + k) % 64, y, ink(null, r() > 0.45 ? 0.82 : 1.12)); } });
    G.tex('set-trail', 64, 32, (t, ink) => { const r = V6.rng(43); for (let i = 0; i < 120; i++) t.p(Math.floor(r() * 64), Math.floor(r() * 32), ink(null, r() > 0.5 ? 0.7 : 1.1)); for (const [x, y] of [[4, 8], [20, 20], [36, 9], [52, 21]]) { t.r(x, y, 7, 4, ink(null, 0.52)); t.r(x + 8, y, 3, 4, ink(null, 0.56)); t.hl(x, y + 4, 11, ink(null, 1.25)); } });
    G.tex('set-ice', 128, 128, (t, ink) => { const r = V6.rng(47); for (let i = 0; i < 34; i++) { const x = r() * 128, y = r() * 128, a = r() * 6.3, l = 10 + r() * 34, c = ink(null, r() > 0.4 ? 1.28 : 0.74); let px = x, py = y; for (let k = 0; k < l; k += 2) { const q = a + Math.sin(k * 0.06 + i) * 0.7; px += Math.cos(q) * 2; py += Math.sin(q) * 2; t.p(((px | 0) % 128 + 128) % 128, ((py | 0) % 128 + 128) % 128, c); } } for (let i = 0; i < 90; i++) t.p(r() * 128, r() * 128, ink('snow', 0.8)); });
    G.tex('set-fir', 64, 32, (t, ink) => {
      const r = V6.rng(53); for (let x = 0; x < 64; x++) { const cut = 26 + Math.round(3 * Math.sin(x * 1.05) + r() * 2.6); for (let y = 0; y < 32; y++) t.p(x, y, y > cut ? G.hole : ink(null, r() > 0.62 ? 0.6 : 1.06)); }
      for (let i = 0; i < 15; i++) { const x = Math.floor(r() * 64), y = 6 + Math.floor(r() * 18), l = 3 + Math.floor(r() * 7); for (let k = 0; k < l; k++) { const q = (x + k) % 64; if (t.get(q, y) !== G.hole) t.p(q, y, ink('snow', 0.55)); if (k > 0 && k < l - 1 && t.get(q, y - 1) !== G.hole) t.p(q, y - 1, ink('snow', 0.7)); } }
    });
    G.tex('set-far', 128, 32, (t, ink) => { const r = V6.rng(59), top = new Array(128).fill(26); for (let i = 0; i < 26; i++) { const x = Math.floor(r() * 128), h = 7 + Math.floor(r() * 17), w = 3 + h * 0.24; for (let k = -Math.ceil(w); k <= w; k++) { const q = (x + k + 128) % 128; top[q] = Math.min(top[q], 32 - h + Math.round(Math.abs(k) / w * h + ((k & 1) ? 1.4 : 0))); } } for (let x = 0; x < 128; x++) for (let y = 0; y < 32; y++) t.p(x, y, y < top[x] ? G.hole : ink(null, y > 27 ? 1.2 : r() > 0.8 ? 0.8 : 1)); });
    G.tex('set-net', 16, 16, (t, ink) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.p(x, y, (x + y) % 8 === 0 || (x - y + 16) % 8 === 0 ? ink(null, 0.9) : G.hole); });
    G.tex('set-frost', 64, 64, (t, ink) => { const r = V6.rng(61); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const e = Math.min(x, 63 - x) / 32, f = (63 - y) / 64, d = Math.min(e * 1.2, f * 0.9 + 0.05, y / 26 + 0.12) + (Math.sin(x * 0.7 + y * 0.31) + Math.sin(x * 0.23 - y * 0.6)) * 0.035; t.p(x, y, d < 0.1 + r() * 0.13 ? ink(null, r() > 0.4 ? 1 : 0.7) : G.hole); } });
    G.tex('set-heart', 32, 64, (t, ink) => { const r = V6.rng(67); t.r(0, 0, 32, 64, ink(null, 0.92)); for (const x of [0, 11, 21]) { t.vl(x, 0, 64, ink(null, 0.34)); t.vl(x + 1, 0, 64, ink(null, 1.14)); } for (let i = 0; i < 16; i++) t.vl(Math.floor(r() * 32), Math.floor(r() * 50), 6 + r() * 9, ink(null, r() > 0.5 ? 0.76 : 1.1)); for (let y = -5; y <= 5; y++) { const w = 5 - Math.abs(y); t.r(16 - w, 17 + y, w * 2 + 1, 1, G.hole); } });

    /* the lab */
    G.tex('set-tiles', 64, 64, (t, ink) => { const r = V6.rng(71); for (let y = 0; y < 64; y += 16) for (let x = 0; x < 64; x += 16) { const s = 0.72 + r() * 0.4; t.r(x, y, 16, 16, ink(null, s)); t.hl(x, y, 16, ink(null, 0.36)); t.vl(x, y, 16, ink(null, 0.36)); } });
    G.tex('set-clock', 32, 32, (t, ink) => { t.ell(16, 16, 15, 15, ink('dark', 0.9)); t.ell(16, 16, 12, 12, ink('bone', 0.95)); for (let i = 0; i < 12; i++) t.p(Math.round(15.5 + Math.sin(i / 6 * Math.PI) * 10), Math.round(15.5 - Math.cos(i / 6 * Math.PI) * 10), ink('dark', 0.6)); });
    G.tex('set-monitor', 32, 32, (t, ink) => { t.r(0, 0, 32, 32, ink('research', 0.6, { glow: 0.16 })); const h = [9, 14, 11, 18, 13, 20, 16]; h.forEach((v, i) => t.r(3 + i * 4, 28 - v, 3, v, ink('research', 1.3, { glow: 0.5 }))); });
    G.tex('set-scale', 16, 32, (t, ink) => { t.r(0, 0, 16, 32, ink('dark', 0.5)); for (let y = 4; y < 28; y += 3) t.hl(y % 2 ? 2 : 11, y, 3, ink('bone', 0.6)); });
  }

  /* ================================================================ the cabin
     x -2.5 .. 2.5, z -2 .. 2. Everything that never moves is one mesh (W); what moves is a node in `it`. */
  const it = {};                                  // the things that move, by name
  const B = (w, h, d, x, y, z, b) => G.box(w, h, d, b).move(x || 0, y || 0, z || 0);
  /** a wall of stones between x0 and x1, y0 and y1, their faces at z: hewn blocks with dark between them */
  function stones(x0, x1, y0, y1, z, deep, row, seed, o) {
    const m = G.mesh(), r = V6.rng(seed), n = Math.max(1, Math.round((y1 - y0) / row)), h = (y1 - y0) / n; o = o || {};
    m.add(B(x1 - x0 - 0.02, y1 - y0 - 0.01, deep - 0.03, (x0 + x1) / 2, (y0 + y1) / 2, z - deep / 2 - 0.022).paint('dark', 0.7, { edge: false }));
    for (let j = 0; j < n; j++) {
      let x = x0; const cut = [];
      while (x1 - x > 0.02) { let w = lerp(o.min || 0.15, o.max || 0.33, r()); if (x1 - x - w < (o.min || 0.15) * 0.8) w = x1 - x; cut.push([x, w]); x += w; }
      for (const [q, w] of cut) { const s = 0.62 + r() * 0.62, k = r(), out = r() * 0.03; m.add(G.box(w - 0.014, h - 0.014, deep, 0.018).rough(0.007, seed + j * 17 + Math.round(q * 50)).move(q + w / 2, y0 + (j + 0.5) * h, z - deep / 2 + out).paint(k > 0.8 ? 'plum' : 'slate', k > 0.8 ? s * 1.05 : s).tex('set-stone', { px: 60, at: [Math.floor(r() * 32), Math.floor(r() * 32)] })); }
    }
    return m;
  }
  function stickOf(flip) {                        // a hockey stick, 1.25 m, its foot at 0, 0, 0
    const m = G.strap([[0, 0.02, 0], [0, 1.2, 0]], 0.032, 0.022).paint('wood', 1.25).tex('set-grain', { px: 50 });
    m.add(G.strap([[0.005, 0.02, 0], [0.05, -0.015, 0], [0.24, -0.02, 0.02]], 0.02, 0.07, [0, 1, 0]).paint('bone', 0.9), G.strap([[0, 1.06, 0], [0, 1.22, 0]], 0.038, 0.028).paint('bone', 0.75));
    return flip ? m.mirror('x') : m;
  }

  function cabin() {
    const W = G.mesh(), wall = m => m.paint('hut', 0.86).tex('set-wall', { px: 40 }), T = 0.16;
    /* four walls with thick corners, and their holes: the firebox, the door, the window */
    const inner = G.mesh();
    inner.add(B(2.14, 2.9, T, -1.69, 1.25, -2 - T / 2), B(2.14, 2.9, T, 1.69, 1.25, -2 - T / 2), B(1.3, 0.4, T, 0, 2.5, -2 - T / 2));
    const K = G.mesh(); K.add(wall(B(5.5, 2.9, T, 0, 1.25, 2 + T / 2)), B(5, 0.13, 0.03, 0, 0.06, 1.985).paint('hut', 0.6));                       // the wall behind him: the Cabin camera looks through it
    inner.add(B(T, 2.9, 1.7, -2.5 - T / 2, 1.25, -1.35), B(T, 2.9, 1.7, -2.5 - T / 2, 1.25, 1.35), B(T, 0.7, 1.02, -2.5 - T / 2, 2.35, 0));
    inner.add(B(T, 2.9, 1.58, 2.5 + T / 2, 1.25, -1.41), B(T, 2.9, 1.58, 2.5 + T / 2, 1.25, 1.41), B(T, 1.18, 1.26, 2.5 + T / 2, 0.39, 0), B(T, 0.7, 1.26, 2.5 + T / 2, 2.37, 0));
    W.add(wall(inner));
    W.add(B(5.4, 0.2, 4.4, 0, -0.1, 0).paint('hut', 0.72).tex('set-floor', { px: 36 }), B(5.4, 0.16, 4.4, 0, 2.68, 0).paint('hut', 0.5).tex('set-out', { px: 40 }));
    for (const [x, y, z, w, d] of [[-2.485, 0.06, -1.25, 0.03, 1.5], [-2.485, 0.06, 1.25, 0.03, 1.5], [2.485, 0.06, 0, 0.03, 4], [-1.7, 0.06, -1.985, 1.6, 0.03], [1.7, 0.06, -1.985, 1.6, 0.03]]) W.add(B(w, 0.13, d, x, y, z).paint('hut', 0.6));
    for (const x of [-1.62, 0, 1.62]) W.add(B(0.15, 0.17, 4, x, 2.52, 0, 0.02).rough(0.006, x).paint('hut', 0.78).tex('set-grain', { px: 50, map: 'x' }));
    for (const x of [-2.44, 2.44]) for (const z of [-1.94, 1.94]) W.add(B(0.13, 2.6, 0.13, x, 1.3, z, 0.015).paint('hut', 0.66).tex('set-grain', { px: 50 }));

    /* --- the fireplace: the firebox and the way up are one dark shaft behind the wall */
    W.add(G.merge(G.plane(1.24, 3.4).move(0, 1.72, -2.57), G.plane(0.74, 3.4).turn(0, 90, 0).move(-0.61, 1.72, -2.21), G.plane(0.74, 3.4).turn(0, -90, 0).move(0.61, 1.72, -2.21), G.plane(1.24, 2.3).turn(0, 180, 0).move(0, 2.27, -1.87)).paint('dark', 0.62, { edge: false }).tex('set-soot', { px: 40 }).tint((x, y) => (y > 1.1 ? 0.3 : y > 0.6 ? 0.62 : 0.9)));
    const F = G.mesh();
    F.add(stones(-1, -0.6, 0.07, 0.98, -1.7, 0.34, 0.182, 3, { min: 0.16, max: 0.24 }), stones(0.6, 1, 0.07, 0.98, -1.7, 0.34, 0.182, 8, { min: 0.16, max: 0.24 }));
    /* over the opening: stones on end, as a flat arch */
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.222; F.add(G.box(0.206, 0.31, 0.36, 0.02).rough(0.008, i + 40).turn(0, 0, -(i - 4) * 1.8).move(x, 1.13, -1.88).paint(i === 4 ? 'plum' : 'slate', 0.75 + ((i * 37) % 10) * 0.05).tex('set-stone', { px: 60, at: [i * 5, i * 9] })); }
    F.add(B(1.9, 0.3, 0.3, 0, 1.13, -1.9).paint('dark', 0.7));
    F.tint((x, y, z, nx) => lerp(0.2, 1, smooth((Math.hypot(x, y - 0.4, z + 2.1) - 0.5) / 0.62)) * (Math.abs(nx) > 0.5 && Math.abs(x) < 0.66 ? 0.4 : 1));                                                          // soot, near the fire
    F.add(B(2.16, 0.075, 0.62, 0, 0.037, -1.5, 0.014).paint('slate', 0.42).tex('set-stone', { px: 44 }), B(1.2, 0.05, 0.8, 0, 0.035, -2.15).paint('dark', 0.6).tex('set-soot', { px: 40 }));
    F.add(G.box(2.3, 0.13, 0.36, 0.02).rough(0.008, 12).move(0, 1.355, -1.8).paint('hut', 1.15).tex('set-grain', { px: 46 }));                     // the beam
    F.add(stones(-0.72, 0.72, 1.42, 2.62, -1.84, 0.2, 0.2, 21, { min: 0.2, max: 0.36 }));
    /* his crossed sticks, and the red mask over them */
    F.add(stickOf(false).turn(0, 0, 38).move(0.44, 1.56, -1.79), stickOf(true).turn(0, 0, -38).move(-0.44, 1.56, -1.775));
    const mask = G.loft([{ at: [0, -0.15, 0], w: 0.1, d: 0.06 }, { at: [0, -0.1, 0.01], w: 0.17, d: 0.15 }, { at: [0, 0.02, 0.01], w: 0.22, d: 0.2 }, { at: [0, 0.12, 0], w: 0.19, d: 0.16 }, { at: [0, 0.17, 0], w: 0.09, d: 0.07 }], 10).paint('groton', 1.35);
    mask.add(G.loft([{ at: [0, -0.085, 0.09], w: 0.12, d: 0.05 }, { at: [0, -0.02, 0.1], w: 0.16, d: 0.05 }, { at: [0, 0.055, 0.092], w: 0.15, d: 0.05 }], 8).paint('ink', 1, { edge: false }));
    for (let i = -2; i <= 2; i++) mask.add(G.tube([[i * 0.03, -0.09, 0.115], [i * 0.034, -0.02, 0.137], [i * 0.031, 0.06, 0.117]], 0.0045, 4).paint('bone', 1)); for (const y of [-0.055, -0.015, 0.03]) mask.add(G.tube([[-0.082, y, 0.09], [0, y, 0.138], [0.082, y, 0.09]], 0.0045, 4).paint('bone', 1));
    it.face = S.add(mask, { at: [0, 1.99, -1.76] });
    /* on the beam: a small red lantern, a candle, two pucks */
    F.add(G.cyl(0.045, 0.03, 8).move(-0.92, 1.435, -1.78).paint('groton', 1), G.cyl(0.034, 0.075, 8).move(-0.92, 1.485, -1.78).paint('flame', 0.5), G.cone(0.046, 0.05, 8).move(-0.92, 1.55, -1.78).paint('groton', 1), G.cyl(0.02, 0.1, 7).move(0.93, 1.47, -1.79).paint('bone', 0.9), G.cyl(0.036, 0.012, 9).move(0.93, 1.426, -1.79).paint('brass', 0.9));
    for (const [x, y] of [[0.62, 1.432], [0.625, 1.456]]) F.add(G.cyl(0.038, 0.024, 10).move(x, y, -1.76).paint('dark', 0.8));
    /* the alarm clock in the middle of it: two bells, a hammer between them, a dark face. Its digits are drawn on top of the picture (digits()) */
    const Cl = G.mesh(), cw = set.clockW, ch = set.clockH; Cl.add(G.box(cw, ch, 0.12, 0.034).move(0, 0.03 + ch / 2, 0).paint('groton', 1.45, { gloss: 0.5 }), G.box(cw - 0.036, ch - 0.042, 0.012, 0.005).move(0, 0.03 + ch / 2, 0.058).paint('bone', 0.8), G.box(cw - 0.056, ch - 0.06, 0.012, 0.003).move(0, 0.03 + ch / 2, 0.061).paint('ink', 1, { edge: false }));
    for (const s of [-1, 1]) Cl.add(G.cyl(0.016, 0.04, 6).move(s * (cw / 2 - 0.07), 0.018, 0.02).paint('brass', 0.9), G.cyl(0.007, 0.03, 5).move(s * 0.105, ch + 0.04, 0).paint('steel', 1), G.lathe([[0, 0.05], [0.036, 0.042], [0.056, 0.018], [0.06, 0], [0.05, 0]], 10).turn(0, 0, -s * 12).move(s * 0.107, ch + 0.05, 0).paint('brass', 1.3, { gloss: 0.7 })); Cl.add(G.tube([[-0.16, ch + 0.02, -0.03], [-0.12, ch + 0.14, -0.03], [0, ch + 0.165, -0.03], [0.12, ch + 0.14, -0.03], [0.16, ch + 0.02, -0.03]], 0.007, 5).paint('steel', 1.1, { gloss: 0.5 }));
    it.hammer = G.node(G.tube([[0, 0, 0], [0, 0.07, 0]], 0.006, 4).paint('steel', 1.2).add(G.ball(0.017, 7, 5).move(0, 0.076, 0).paint('steel', 1.4, { gloss: 0.7 })), { at: [0, ch + 0.02, 0.01] }); it.clock = S.add(G.group({ at: set.clockAt.slice() }, G.node(Cl, { glow: 0.06 }), it.hammer));
    /* the irons, the poker, the basket with the wood */
    for (const s of [-0.3, 0.3]) F.add(G.tube([[s, 0.06, -1.98], [s, 0.3, -1.92], [s, 0.34, -1.9]], 0.014, 5).paint('dark', 1.6), B(0.02, 0.02, 0.5, s, 0.13, -2.16).paint('dark', 1.6), G.ball(0.026, 7, 5).move(s, 0.36, -1.9).paint('brass', 1, { gloss: 0.6 }));
    F.add(G.tube([[-1.12, 0.06, -1.6], [-1.16, 0.78, -1.93]], 0.008, 5).paint('dark', 1.8), G.ring(0.028, 0.006, 8, 4).move(-1.163, 0.81, -1.94).paint('brass', 1));
    W.add(F);
    const bx = 1.46, bz = -1.62; W.add(G.loft([{ at: [bx, 0.02, bz], w: 0.5, d: 0.36, round: 0.5 }, { at: [bx, 0.3, bz], w: 0.58, d: 0.42, round: 0.5 }], 10, { caps: false }).twoSided().paint('tape', 0.62).tex('set-wicker', { px: 48 }), G.ring(0.27, 0.017, 12, 5).turn(90, 0, 0).scale(1.06, 1, 0.78).move(bx, 0.31, bz).paint('tape', 0.75));
    const logs = [[bx - 0.12, 0.26, bz, 8], [bx + 0.05, 0.28, bz + 0.06, -14], [bx + 0.16, 0.27, bz - 0.04, 22], [bx - 0.02, 0.38, bz, 6], [bx + 0.09, 0.4, bz - 0.02, -30]];
    for (const [x, y, z, a] of logs) W.add(logOf().scale(0.86).turn(0, a + 78, 0).turn(14, 0, 0).move(x, y, z));

    /* --- the wall with the door: its frame, the coat on its hooks, the clock */
    const D = G.mesh(); D.add(B(0.24, 2.1, 0.09, -2.5, 1.05, -0.545, 0.012), B(0.24, 2.1, 0.09, -2.5, 1.05, 0.545, 0.012), B(0.24, 0.1, 1.18, -2.5, 2.06, 0, 0.012)); W.add(D.paint('hut', 1.08).tex('set-grain', { px: 50, map: 'x' }));
    W.add(B(0.3, 0.05, 1, -2.55, -0.01, 0).paint('hut', 0.9), G.floor(0.62, 0.86).move(-2.08, 0.008, 0).paint('tape', 0.5, { edge: false }).tex('set-wicker', { px: 36 }));
    W.add(B(0.03, 0.1, 0.9, -2.475, 1.72, -1.25, 0.008).paint('hut', 1.1)); for (const z of [-1.55, -1.25, -0.97]) W.add(G.tube([[-2.46, 1.72, z], [-2.4, 1.7, z], [-2.385, 1.74, z]], 0.008, 4).paint('brass', 0.9));
    /* a coat that hangs like somebody with his back turned */
    W.add(G.loft([{ at: [-2.38, 0.62, -1.25], w: 0.22, d: 0.5, round: 0.8 }, { at: [-2.37, 0.95, -1.25], w: 0.2, d: 0.46, round: 0.8 }, { at: [-2.37, 1.36, -1.25], w: 0.2, d: 0.47, round: 0.7 }, { at: [-2.385, 1.56, -1.25], w: 0.17, d: 0.4, round: 0.7 }, { at: [-2.4, 1.68, -1.25], w: 0.08, d: 0.12 }], 10).paint('plum', 0.62).tint((x, y) => 0.7 + y * 0.25));
    for (const s of [-1, 1]) W.add(G.tube([[-2.38, 1.54, -1.25 + s * 0.2], [-2.36, 1.2, -1.25 + s * 0.27], [-2.34, 0.92, -1.25 + s * 0.26]], t => 0.062 - t * 0.016, 7).paint('plum', 0.55)); W.add(G.strap([[-2.36, 1.62, -1.32], [-2.28, 1.55, -1.25], [-2.3, 1.2, -1.2], [-2.31, 0.96, -1.21]], 0.09, 0.02, [1, 0, 0]).paint('groton', 1));
    /* skates by their laces */
    for (const [z, y] of [[-0.98, 1.28], [-0.9, 1.2]]) W.add(G.loft([{ at: [-2.4, y - 0.02, z], w: 0.075, d: 0.2 }, { at: [-2.4, y + 0.07, z + 0.02], w: 0.08, d: 0.15 }, { at: [-2.4, y + 0.19, z + 0.04], w: 0.085, d: 0.1 }], 8).paint('dark', 1.1), B(0.012, 0.03, 0.25, -2.4, y - 0.065, z).paint('steel', 1.4, { gloss: 0.7 }), G.tube([[-2.4, y + 0.18, z + 0.04], [-2.4, 1.7, -0.97]], 0.004, 3).paint('bone', 0.8));
    W.add(G.cyl(0.15, 0.05, 16).turn(0, 0, -90).move(-2.47, 1.86, 1.12).paint('hut', 1.2), G.plane(0.26, 0.26).turn(0, 90, 0).move(-2.44, 1.86, 1.12).paint('bone', 0.9).tex('set-clock', { map: 'fit' }));

    /* --- the wall with the window */
    const wd = G.mesh(); for (const z of [-0.68, 0.68]) wd.add(B(0.22, 1.24, 0.1, 2.52, 1.5, z, 0.012)); wd.add(B(0.22, 0.1, 1.46, 2.52, 2.07, 0, 0.012), B(0.34, 0.055, 1.56, 2.5, 0.955, 0, 0.014), B(0.045, 1.06, 0.034, 2.56, 1.5, 0), B(0.045, 0.034, 1.28, 2.56, 1.27, 0));
    W.add(wd.paint('hut', 1.12).tex('set-grain', { px: 50, map: 'x' })); W.add(B(0.2, 0.06, 1.4, 2.72, 0.985, 0, 0.02).rough(0.012, 5).paint('snow', 0.9));
    W.add(G.plane(1.28, 1.06).turn(0, -90, 0).move(2.575, 1.5, 0).paint('ice', 0.95, { edge: false }).tex('set-frost', { map: 'fit' }));
    W.add(G.tube([[2.4, 2.17, -0.95], [2.4, 2.17, 0.95]], 0.014, 5).paint('hut', 1.2));
    /* the little curtain over it: folds side by side, one lit and one in the shade, and a hem. In one tone the light would eat its upper edge, and it would look like fire */
    for (let i = 0; i < 26; i++) { const a = -0.91 + i * 0.07, b = a + 0.07, o = i & 1, x0 = o ? 2.4 : 2.372, x1 = o ? 2.372 : 2.4, sh = o ? 0.62 : 1.2; W.add(G.quad([x0, 2.0, b], [x1, 2.0, a], [2.4, 2.17, a], [2.4, 2.17, b]).twoSided().paint('plush', sh, { edge: false }), G.quad([x0, 1.975, b], [x1, 1.975, a], [x1, 2.0, a], [x0, 2.0, b]).twoSided().paint('tape', sh * 0.75, { edge: false })); }

    /* a mask that is not his, leaning in at the edge of the glass, once in a while */
    it.peek = S.add(N.maskMesh ? N.maskMesh() : mask, { at: [2.86, 1.62, 0.6], rot: [-6, -96, 24], hide: true });

    /* --- behind him: the couch, the television, the games on their shelf, the table */
    const cx = -1.6, cz = 1.22, C = G.mesh();
    C.add(G.box(1.36, 0.2, 0.74, 0.04).move(cx, 0.32, cz), G.box(1.5, 0.62, 0.22, 0.05).turn(-8, 0, 0).move(cx, 0.6, cz + 0.3)); for (const s of [-1, 1]) C.add(G.box(0.2, 0.42, 0.8, 0.05).move(cx + s * 0.72, 0.38, cz)); for (const s of [-1, 1]) C.add(G.box(0.62, 0.13, 0.66, 0.05).move(cx + s * 0.325, 0.45, cz - 0.03));
    W.add(C.paint('groton', 0.92).tex('set-couch', { px: 40 })); for (const x of [-0.66, 0.66]) for (const z of [-0.3, 0.3]) W.add(B(0.06, 0.2, 0.06, cx + x, 0.1, cz + z).paint('hut', 0.7));
    it.blanket = S.add(G.strap([[cx - 0.36, 0.53, cz - 0.24], [cx - 0.36, 0.56, cz + 0.12], [cx - 0.36, 0.92, cz + 0.2], [cx - 0.36, 0.945, cz + 0.33], [cx - 0.36, 0.6, cz + 0.42]], 0.42, 0.02, [0, 0.7, -0.7]).paint('bone', 1).tex('set-plaid', { px: 60, map: 'z' }));
    /* what sits under the blanket, once in a while */
    it.sitter = S.add(G.loft([{ at: [cx + 0.12, 0.44, cz - 0.3], w: 0.78, d: 0.24, round: 0.8 }, { at: [cx + 0.12, 0.56, cz - 0.14], w: 0.76, d: 0.6, round: 0.8 }, { at: [cx + 0.11, 0.7, cz + 0.02], w: 0.58, d: 0.44 }, { at: [cx + 0.1, 0.98, cz + 0.08], w: 0.52, d: 0.36 }, { at: [cx + 0.09, 1.14, cz + 0.07], w: 0.4, d: 0.3 }, { at: [cx + 0.07, 1.22, cz + 0.04], w: 0.23, d: 0.24 }, { at: [cx + 0.05, 1.36, cz + 0.01], w: 0.27, d: 0.29 }, { at: [cx + 0.04, 1.47, cz], w: 0.2, d: 0.22 }, { at: [cx + 0.04, 1.5, cz], w: 0.06, d: 0.06 }], 14).rough(0.012, 9).paint('bone', 0.95).tex('set-plaid', { px: 50 }), { at: [0.32, 0, 0] }); it.sitter.hide = true; it.sitter.shade = 1.2;      // at the end of the couch the Cabin camera sees on every screen
    const tx = 1.72, tz = 1.6; W.add(B(1.02, 0.4, 0.5, tx, 0.24, tz, 0.012).paint('hut', 0.95).tex('set-grain', { px: 46 }), B(0.86, 0.66, 0.46, tx, 0.78, tz + 0.05, 0.02).paint('hut', 1.2).tex('set-grain', { px: 46 }), B(0.6, 0.5, 0.02, tx + 0.09, 0.79, tz - 0.185).paint('dark', 1), G.box(0.54, 0.44, 0.04, 0.018).move(tx + 0.09, 0.79, tz - 0.2).paint('ink', 1, { gloss: 1 }).tex('set-screen', { px: 40 }));
    for (const y of [0.94, 0.84]) W.add(G.cyl(0.03, 0.03, 8).turn(90, 0, 0).move(tx - 0.32, y, tz - 0.19).paint('slate', 1.3)); for (let i = 0; i < 6; i++) W.add(B(0.11, 0.012, 0.01, tx - 0.32, 0.72 - i * 0.03, tz - 0.183).paint('dark', 1)); for (const s of [-1, 1]) W.add(G.tube([[tx, 1.11, tz + 0.05], [tx + s * 0.24, 1.44, tz + 0.12]], 0.005, 4).paint('steel', 1.2));
    K.add(B(1.7, 0.035, 0.2, 0.1, 1.56, 1.9, 0.008).paint('hut', 1.15).tex('set-grain', { px: 46 })); for (const x of [-0.6, 0.8]) K.add(G.extrude([[0, 0], [0.13, 0.13], [0, 0.13]], 0.03).turn(0, 90, 0).move(x, 1.41, 1.99).paint('hut', 0.9)); K.add(G.box(1.56, 0.27, 0.03).turn(8, 0, 0).move(0.1, 1.72, 1.93).paint('slate', 0.8).tex('set-cards', { map: 'fit', n: [0.984, 1], only: (x, y, z, nx, ny, nz) => nz < -0.8 }));
    const Tm = G.mesh(); Tm.add(G.box(1.86, 0.05, 0.64, 0.012).move(0.07, set.tableY - 0.025, 1.6), B(1.7, 0.1, 0.52, 0.07, set.tableY - 0.1, 1.6)); for (const x of [-1, 1]) for (const z of [-1, 1]) Tm.add(G.box(0.07, 0.7, 0.07, 0.01).move(0.07 + x * 0.85, 0.35, 1.6 + z * 0.25)); W.add(Tm.paint('hut', 0.42).tex('set-grain', { px: 50 }));      // dark, so that the Case and the gauge stand out against it
    W.add(G.floor(0.2, 0.27).turn(0, 16, 0).move(-0.62, set.tableY + 0.004, 1.44).paint('bone', 0.85, { edge: false }), G.floor(0.2, 0.27).turn(0, -8, 0).move(-0.55, set.tableY + 0.008, 1.47).paint('bone', 1, { edge: false }));
    W.add(G.lathe([[0, 0], [0.034, 0], [0.036, 0.085], [0.029, 0.085], [0.029, 0.02], [0, 0.02]], 10).move(0.1, set.tableY, 1.83).paint('groton', 1.2), G.ring(0.022, 0.006, 8, 4).move(0.144, set.tableY + 0.045, 1.83).paint('groton', 1.2));

    W.add(G.floor(2.6, 1.36).move(0, 0.01, -0.42).paint('bone', 0.9, { edge: false }).tex('set-rug', { map: 'fit' }));
    it.room = S.add(W); it.back = S.add(K); it.back.tag = 'back';
    /* what the Cabin camera sees on this side of that wall: the room goes on for as long as its picture does */
    const Ap = G.mesh(); Ap.add(B(6.4, 0.2, 2.6, 0, -0.1, 3.5).paint('hut', 0.72).tex('set-floor', { px: 36 }), B(6.4, 0.16, 2.6, 0, 2.68, 3.5).paint('hut', 0.5).tex('set-out', { px: 40 }), B(T, 2.9, 2.6, -2.58, 1.25, 3.5).paint('hut', 0.7).tex('set-wall', { px: 40 }), B(T, 2.9, 2.6, 2.58, 1.25, 3.5).paint('hut', 0.7).tex('set-wall', { px: 40 })); for (const x of [-1.62, 0, 1.62]) Ap.add(B(0.15, 0.17, 2.6, x, 2.52, 3.3).paint('hut', 0.78).tex('set-grain', { px: 50, map: 'x' }));
    it.apron = S.add(Ap, { cast: false, tag: 'apron' });

    /* --- the fire: logs with coals in them, flames, embers */
    const L = G.mesh(); for (const [x, y, z, a, s] of [[-0.04, 0.2, -2.24, 4, 1], [0.06, 0.2, -2.06, -7, 0.95], [-0.02, 0.31, -2.15, 12, 0.9]]) L.add(logOf().scale(s).turn(0, a, 0).move(x, y, z));
    L.paint('dark', 0.8).glow((x, y, z) => clamp(0.62 - Math.abs(x) * 1.25, 0, 1) * (y < 0.24 ? 1 : 0.62) * (0.7 + 0.3 * Math.sin(x * 41 + z * 17))); it.logs = S.add(L); it.logs.warm = 1;
    const co = G.mesh(), r = V6.rng(77); for (let i = 0; i < 26; i++) co.add(G.box(0.05 + r() * 0.05, 0.03, 0.05, 0.01).turn(r() * 40, r() * 90, r() * 30).move((r() - 0.5) * 0.74, 0.075 + r() * 0.02, -2.15 + (r() - 0.5) * 0.34).paint('flame', 0.7, { edge: false }).glow(0.34 + r() * 0.42)); it.coals = S.add(co);
    it.fire = S.add(G.fire({ at: [0, 0.13, -2.2], w: 0.9, h: 0.98, high: 0.6, seed: 1 })); it.fire2 = S.add(G.fire({ at: [-0.1, 0.12, -2.02], w: 0.52, h: 0.72, high: 0.5, seed: 4.3, wild: 0.6 })); it.fire3 = S.add(G.fire({ at: [0.2, 0.12, -2.05], w: 0.36, h: 0.56, high: 0.5, seed: 8.1, wild: 0.7 }));
    it.embers = S.add(G.motes({ kind: 'ember', n: 16, at: [0, 0.3, -2.1], size: [0.6, 1.1, 0.2] })); it.sparks = S.add(G.motes({ kind: 'ember', n: 70, at: [0, 0.2, -2], size: [0.7, 1.1, 0.5], speed: 2.4 })); it.sparks.hide = true;
    it.dust = S.add(G.motes({ kind: 'dust', n: 220, at: [0, 1.3, 0], size: [5, 2.6, 4] }));
    it.flue = S.add(G.motes({ kind: 'snow', n: 26, at: [0, 0.85, -2.1], size: [0.9, 1.5, 0.4], speed: 0.6, lit: 1 })); it.flue.hide = true;

    /* --- the door: it hangs on its left side and opens inwards */
    const dm = G.mesh(); dm.add(G.box(0.05, 1.94, 0.96).move(0, 1.015, -0.48).paint('hut', 1).tex('set-wall', { px: 40, map: 'x', at: [4, 0] })); for (const y of [0.28, 1.72]) dm.add(G.box(0.03, 0.14, 0.9, 0.008).move(0.038, y, -0.48).paint('hut', 1.24).tex('set-grain', { px: 50, map: 'x' }));
    dm.add(G.strap([[0.038, 0.36, -0.08], [0.038, 1.64, -0.88]], 0.13, 0.028, [1, 0, 0]).paint('hut', 1.18).tex('set-grain', { px: 50, map: 'x' })); for (const y of [0.28, 1.72]) dm.add(B(0.012, 0.045, 0.4, 0.058, y, -0.22, 0.004).paint('dark', 1.6), G.cyl(0.02, 0.1, 6).move(0.05, y, -0.01).paint('dark', 1.6));
    dm.add(B(0.014, 0.2, 0.075, 0.033, 1.02, -0.86, 0.004).paint('dark', 1.7), G.tube([[0.03, 1.1, -0.86], [0.085, 1.09, -0.86], [0.09, 1.02, -0.86], [0.085, 0.95, -0.86], [0.03, 0.94, -0.86]], 0.011, 5).paint('dark', 2));
    it.latch = G.node(G.box(0.02, 0.028, 0.15, 0.004).move(0, 0, 0.02).paint('brass', 1, { gloss: 0.5 }), { at: [0.052, 1.17, -0.84] });
    it.door = S.add(G.group({ at: [-2.47, 0, 0.485] }, G.node(dm), it.latch));
    /* the light under the door, and two feet in it */
    it.gap = S.add(G.box(0.1, 0.01, 0.94).move(-2.455, 0.022, 0).paint('ice', 1, { edge: false })); it.gap.cast = false; it.gap.glow = 0; const step = (w, z) => S.add(G.merge(G.box(0.1, 0.014, w).move(-2.455, 0.024, 0), G.quad([-2.41, 0.0235, w / 2], [-2.12, 0.0235, w * 0.9], [-2.12, 0.0235, -w * 0.9], [-2.41, 0.0235, -w / 2])).paint('tape', 0.3, { edge: false }), { at: [0, 0, z], cast: false, hide: true }); it.foot1 = step(0.15, 0.2); it.foot2 = step(0.11, -0.17);
    it.under = S.add(G.floor(0.24, 1).move(-2.29, 0.019, 0).paint('ice', 0.9, { edge: false }), { cast: false, edge: false, hide: true, warm: 0 });

    /* --- the shutters: two leaves inside the window, folded back on the wall */
    for (const s of [-1, 1]) {
      const m = G.box(0.032, 1.09, 0.635).paint('hut', 1.06).tex('set-heart', { map: 'x', px: 50, at: [16, 28], only: (x, y, z, nx) => Math.abs(nx) > 0.5 }).move(0, 0, -s * 0.318);
      for (const y of [-0.42, 0.42]) m.add(G.box(0.024, 0.09, 0.6, 0.006).move(-0.026, y, -s * 0.318).paint('hut', 1.3).tex('set-grain', { px: 50, map: 'x' })); m.add(G.tube([[-0.02, 0.06, -s * 0.575], [-0.07, 0.05, -s * 0.575], [-0.07, -0.05, -s * 0.575], [-0.02, -0.06, -s * 0.575]], 0.01, 5).paint('dark', 2));
      it[s < 0 ? 'leafL' : 'leafR'] = S.add(m, { at: [2.4, 1.5, s * 0.64] });
    }

    /* --- on the table: the metronome on its winding motor, and the gauge beside it. Only the Cabin camera sees them, so their front is to that */
    const M = G.mesh(); M.add(G.loft([{ at: [0, 0, 0], w: 0.2, d: 0.16, round: 0 }, { at: [0, 0.035, 0], w: 0.2, d: 0.16, round: 0 }, { at: [0, 0.04, 0], w: 0.176, d: 0.136, round: 0 }, { at: [0, 0.31, 0], w: 0.08, d: 0.075, round: 0 }, { at: [0, 0.335, 0], w: 0.05, d: 0.045, round: 0 }], 4, { flat: true }).paint('varnish', 1.15, { gloss: 0.25 }).tex('set-grain', { px: 90 }));
    M.add(G.extrude([[-0.062, 0.05], [0.062, 0.05], [0.027, 0.3], [-0.027, 0.3]], 0.008).turn(-11, 0, 0).move(0, 0.012, 0.076).paint('ink', 1), G.quad([-0.022, 0.06, 0.092], [0.022, 0.06, 0.092], [0.016, 0.3, 0.046], [-0.016, 0.3, 0.046]).paint('bone', 1).tex('set-scale', { map: 'fit' }));
    it.rod = G.node(G.tube([[0, 0, 0], [0, 0.27, 0]], 0.0052, 5).paint('steel', 1.8, { gloss: 0.8, glow: 0.3 }).add(G.extrude([[-0.03, -0.026], [0.03, -0.026], [0.021, 0.029], [-0.021, 0.029]], 0.018).move(0, 0.19, 0).paint('bone', 1.3, { gloss: 0.9, glow: 0.52 })), { at: [0, 0.055, 0.108], rot: [-9, 0, 0] });
    const q = set.motor, Mo = G.mesh(); Mo.add(G.box(q.w, q.h, q.d, 0.012).move(q.x, q.h / 2, 0).paint('dark', 1.7, { gloss: 0.3 }), G.box(q.w + 0.016, 0.014, q.d + 0.016, 0.004).move(q.x, 0.008, 0).paint('steel', 0.9)); for (let i = 0; i < 5; i++) Mo.add(B(0.018, q.h * 0.5, 0.006, q.x - q.w / 2 + 0.05 + i * 0.03, q.h * 0.52, q.d / 2 + 0.001).paint('ink', 1));
    Mo.add(G.cyl(0.05, 0.16, 12).turn(0, 0, 90).move(q.key - 0.02, q.h + 0.052, -0.02).paint('steel', 1.1, { gloss: 0.6 }), G.cyl(0.056, 0.02, 12).turn(0, 0, 90).move(q.key + 0.05, q.h + 0.052, -0.02).paint('groton', 1.2), G.tube([[q.key - 0.1, q.h + 0.05, -0.02], [q.key - 0.13, q.h + 0.02, 0], [q.key - 0.14, q.h - 0.02, 0.02]], 0.007, 4).paint('dark', 1.6));
    it.key = G.node(G.tube([[0, 0, 0], [0.07, 0, 0]], 0.008, 5).paint('brass', 1.2, { gloss: 0.7 }).add(G.ring(0.028, 0.009, 9, 4).turn(0, 90, 0).move(0.045, 0.03, 0).paint('brass', 1.4, { gloss: 0.7 }), G.ring(0.028, 0.009, 9, 4).turn(0, 90, 0).move(0.045, -0.03, 0).paint('brass', 1.4, { gloss: 0.7 })), { at: [q.key + 0.06, q.h + 0.052, -0.02] });
    /* the gauge: a glass with brass ends and four marks behind it. What stands in it is how far the spring is wound: the one warm thing in that picture */
    const Ga = G.mesh(), gx = q.gauge, g0 = q.h + 0.03, gh = q.full; Ga.add(G.box(0.21, gh + 0.09, 0.02, 0.006).move(gx, g0 + gh / 2, -0.045).paint('bone', 1.15), G.box(0.154, 0.03, 0.08, 0.008).move(gx, g0 - 0.014, 0).paint('brass', 1.1, { gloss: 0.6 }), G.box(0.154, 0.03, 0.08, 0.008).move(gx, g0 + gh + 0.014, 0).paint('brass', 1.1, { gloss: 0.6 }), B(0.12, gh, 0.02, gx, g0 + gh / 2, -0.026).paint('ink', 1)); for (let i = 0; i <= 4; i++) for (const s of [-1, 1]) Ga.add(B(0.026, 0.018, 0.006, gx + s * 0.088, g0 + gh * i / 4, -0.034).paint('ink', 1)); for (const s of [-1, 1]) Ga.add(B(0.008, gh, 0.012, gx + s * 0.064, g0 + gh / 2, 0.006).paint('steel', 1.5, { gloss: 0.8 }));
    it.fill = G.node(G.box(0.12, 1, 0.03).move(0, 0.5, 0).paint('flame', 0.9, { edge: false }).glow(0.8), { at: [gx, g0, -0.004], scale: [1, gh, 1] });
    it.metro = S.add(G.group({ at: set.metroAt.slice() }, G.node(M, { at: [0, q.h, 0], scale: q.big }), G.group({ at: [0, q.h, 0], scale: q.big }, it.rod), G.node(Mo), it.key, G.node(Ga), it.fill));
    /* the red lining of the lid, torn out: it lies on the floor when the Case has gone */
    it.plush = S.add(G.strap([[-0.42, 0.012, 0], [-0.2, 0.05, 0.03], [0.02, 0.02, -0.02], [0.2, 0.07, 0.02], [0.4, 0.014, 0.05]], 0.3, 0.014, [0, 1, 0]).rough(0.012, 4).twoSided().paint('flame', 0.7, { edge: false }).glow((x, y) => 0.42 + y * 4), { at: [-1.1, 0.02, -0.1], rot: [0, 20, 0], hide: true, cast: false, tag: 'apron' });
    it.trace = S.add(G.floor(0.98, 0.34).move(set.caseAt[0], set.tableY + 0.004, set.caseAt[2]).paint('bone', 0.5, { edge: false }), { hide: true, cast: false, edge: false, tag: 'apron' });      // where it lay for years, the wood is paler

    /* --- the string of bulbs, round the room under the ceiling. Only the lamp of the evening lights them */
    const wire = G.mesh(), bulbs = G.mesh(), hang = [[-2.4, -1.75], [-1.2, -1.86], [0, -1.7], [1.2, -1.86], [2.4, -1.75], [2.38, -0.6], [2.38, 0.6], [2.4, 1.8], [1.2, 1.9], [0, 1.9], [-1.2, 1.9], [-2.4, 1.8], [-2.38, 0.6], [-2.38, -0.6], [-2.4, -1.75]];
    for (let i = 0; i < hang.length - 1; i++) { const a = [hang[i][0], 2.36, hang[i][1]], b = [hang[i + 1][0], 2.36, hang[i + 1][1]], p = G.sag(a, b, 0.11, 6); wire.add(G.tube(p, 0.005, 3).paint('dark', 1)); for (let k = 1; k < 6; k += 1) if ((k + i) % 2) { const q = p[k]; wire.add(G.cyl(0.012, 0.03, 5).move(q[0], q[1] - 0.02, q[2]).paint('dark', 1.2)); bulbs.add(G.ball(0.026, 6, 4).scale(1, 1.4, 1).move(q[0], q[1] - 0.065, q[2]).paint((k + i) % 4 ? 'flame' : 'bone', 0.8, { gloss: 0.8 }).glow(0.92)); } }
    it.wire = S.add(wire); it.wire.cast = false; it.bulbs = S.add(bulbs); it.bulbs.cast = false; it.bulbs.glowing = 0;

    /* --- stars on the beam, one for every custom night that was beaten */
    it.stars = []; for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.4, l = [0.13, 0.19, 0.11, 0.18, 0.14][i], p = []; for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, q = k & 1 ? 0.024 : 0.055; p.push([Math.cos(a) * q, Math.sin(a) * q]); } const n = S.add(G.extrude(p, 0.014, { bevel: 0.004 }).move(0, -l, 0).paint('brass', 1.5, { gloss: 0.9 }).add(G.tube([[0, 0, 0], [0, -l + 0.05, 0]], 0.002, 3).paint('tape', 0.8)), { at: [x, 1.31, -1.595] }); n.hide = true; n.cast = false; it.stars.push(n); }

    /* --- lights: the fire (with moving shadows), what the room gives back of it, the lamp of the evening, the tablet's glow */
    it.hearth = G.light({ at: [0, 0.46, -1.96], power: 2, reach: 9, warm: 1, flick: 0.34, shake: 0.04, seed: 1, shadow: { dir: [0, 0.12, 1], fov: 146, near: 0.1 } });
    it.spill = G.light({ at: [0, 0.8, -0.95], power: 0.2, reach: 3.4, warm: 1, flick: 0.34, seed: 1 });
    it.lampL = G.light({ at: [0, 2.1, 0.1], power: 1.5, reach: 8, warm: 0.85 }); it.lampL.on = 0; it.lampL.l = 0;
    it.tabL = G.light({ at: [0, 1.2, 0], power: 0.13, reach: 2.2, warm: 0, flick: 0.12, seed: 9 }); it.tabL.on = 0; it.tabL.l = 0;
    it.eyeL = G.light({ at: [0.1, 2.2, 2.8], power: 0.95, reach: 4, warm: 0 });                 // what the Cabin camera sees by: a lamp of its own, that no other eye notices
  }
  function logOf() {                              // a split log, 0.62 m, lying along x
    const m = G.cyl(0.062, 0.62, 8, { open: true }).turn(0, 0, 90).rough(0.006, 3).paint('hut', 0.7).tex('set-bark', { px: 60 });
    for (const s of [-1, 1]) m.add(G.cyl(0.0615, 0.004, 8).turn(0, 0, 90).move(s * 0.308, 0, 0).paint('hut', 1.4).tex('set-log', { map: 'x', px: 128, at: [8, 8] }));
    return m;
  }

  /* ================================================================ the land
     The pond lies to the right of the cabin (+x), the path goes up to the left (-x). The moon stands over the pond. */
  const POND = { x: 14.5, z: 0.2, rx: 9.6, rz: 7.8, y: -0.42 };
  const n2 = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = smooth(x - i), g = smooth(z - j); return lerp(lerp(G.hash(i, j * 57 + 11), G.hash(i + 1, j * 57 + 11), f), lerp(G.hash(i, j * 57 + 68), G.hash(i + 1, j * 57 + 68), f), g) * 2 - 1; };
  const pathZ = x => { const d = Math.max(0, -x - 2.6); return 0.0072 * d * d + 0.22 * Math.sin(d * 0.52) * smooth(d / 4) - 0.05 * smooth(d / 3); };                     // where the middle of the path is
  const shore = (x, z) => Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz);                // 1 at the edge of the ice
  function ground(x, z) {
    let y = -0.13 + 0.16 * n2(x * 0.31 + 3, z * 0.31) + 0.1 * n2(x * 0.83, z * 0.83 + 9);
    const near = Math.max(Math.abs(x) - 2.9, Math.abs(z) - 2.4); y = lerp(-0.13 + 0.05 * n2(x * 1.4, z * 1.4), y, smooth(near / 2.4));
    const e = shore(x, z); if (x > 2) { y = lerp(POND.y - 0.12, y, smooth((e - 0.95) / 0.22)); if (e > 1.4) y += (e - 1.4) * 1.5; if (x > 2.7) y += 0.36 * Math.exp(-(x - 4.35) * (x - 4.35) / 0.75 - (z - 0.4) * (z - 0.4) / 1.5); }      // and a drift of snow under the window: who stands on it stands against the sky
    if (x < -3.4) { const up = (-x - 3.4) * 0.058, d = Math.abs(z - pathZ(x)); y += up + 0.24 * smooth((d - 0.55) / 1.1); if (d > 3) y += (d - 3) * 0.16; }
    return y;
  }
  const pathY = x => -0.13 + (x < -3.4 ? (-x - 3.4) * 0.058 : 0);
  function fir(h, seed, tiers, seg) {             // a fir with snow on it, its foot at 0
    const m = G.cyl(h * 0.022, h * 0.2, 5, { open: true }).move(0, h * 0.08, 0).paint('hut', 0.5), r = V6.rng(seed);
    for (let i = 0; i < tiers; i++) { const k = i / tiers, w = h * lerp(0.235, 0.05, k) * (0.9 + r() * 0.2), y = h * lerp(0.13, 0.86, k), t = h * lerp(0.31, 0.16, k); m.add(G.cone(w, t, seg, { open: true, flat: true }).turn((r() - 0.5) * 9, r() * 90, (r() - 0.5) * 9).move(0, y + t / 2, 0).paint('fir', 0.85 + r() * 0.3).tex('set-fir', { map: 'fit', n: [1, 1], at: [Math.floor(r() * 64), 0] })); }
    return m;
  }
  function landScape() {
    const field = (x0, x1, z0, z1, step) => {
      const m = G.mesh(), nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step), H = [];
      for (let i = 0; i <= nx; i++) { H.push([]); for (let j = 0; j <= nz; j++) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz; H[i].push([x, ground(x, z), z]); } }
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = H[i][j + 1], b = H[i + 1][j + 1], c = H[i + 1][j], d = H[i][j]; if (Math.max(a[0], b[0]) < 2.55 && Math.min(a[0], b[0]) > -2.55 && Math.max(a[2], c[2]) < 2.05 && Math.min(a[2], c[2]) > -2.05) continue; if (shore((a[0] + b[0]) / 2, (a[2] + d[2]) / 2) < 0.8) continue; m.add(G.quad(a, b, c, d)); }
      return m.smooth(80);
    };
    const tone = (x, y, z) => { const d = Math.abs(z - pathZ(x)); let s = 1; if (x < -2.4) s = lerp(0.6, 1, smooth((d - 0.35) / 0.5)); return s * (0.93 + 0.07 * n2(x * 0.6, z * 0.6)); };
    const snow = m => m.paint('snow', 0.94, { edge: false }).tex('set-snow', { map: 'y', px: 26 }).tint(tone);
    it.landR = S.add(snow(field(1.5, 29, -15, 15, 0.92))); it.landL = S.add(snow(field(-26, 1.5, -13, 13, 0.75)));
    /* the trodden path lies on the snow as a strip of its own */
    const tr = []; for (let x = -2.7; x > -25; x -= 0.6) tr.push(x); const T = G.mesh(); for (let i = 0; i < tr.length - 1; i++) { const a = tr[i], b = tr[i + 1], za = pathZ(a), zb = pathZ(b), w = 0.42, up = 0.022, q = (x, z) => [x, ground(x, z) + up, z]; T.add(G.quad(q(b, zb), q(a, za), q(a, za - w), q(b, zb - w)), G.quad(q(b, zb + w), q(a, za + w), q(a, za), q(b, zb))); } it.trail = S.add(T.smooth(80).paint('snow', 0.62, { edge: false }).tex('set-trail', { map: 'y', px: 34 }));
    /* the ice */
    const I = G.mesh(), n = 40; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, p = (t, k) => [POND.x + Math.cos(t) * POND.rx * k, POND.y, POND.z + Math.sin(t) * POND.rz * k]; for (const [k0, k1] of [[0, 0.35], [0.35, 0.7], [0.7, 1.05]]) if (k0) I.add(G.quad(p(b, k0), p(b, k1), p(a, k1), p(a, k0))); else I.add(G.tri(p(b, k1), p(a, k1), p(a, 0))); }
    it.ice = S.add(I.paint('pond', 0.8, { edge: false, gloss: 0.34 }).tex('set-ice', { map: 'y', px: 20 }));
    /* the net: it looks at the cabin */
    const N1 = G.mesh(), red = m => m.paint('groton', 1.5), w = 0.92, h = 1.22, dp = 0.86, nx = set.net[0], ny = POND.y, nz = set.net[1];
    N1.add(red(G.tube([[0, 0, -w], [0, h, -w], [0, h, w], [0, 0, w]], 0.034, 6)), red(G.tube([[0, 0.02, -w], [dp, 0.02, -w * 0.82], [dp, 0.02, w * 0.82], [0, 0.02, w]], 0.022, 5)));
    const net = m => m.paint('bone', 0.8, { edge: false }).tex('set-net', { map: 'fit', n: [2, 2] }), tb = 0.4; N1.add(net(G.quad([dp, 0, w * 0.82], [dp, 0, -w * 0.82], [tb, h, -w], [tb, h, w])), net(G.quad([0, 0, w], [dp, 0, w * 0.82], [tb, h, w], [0, h, w])), net(G.quad([dp, 0, -w * 0.82], [0, 0, -w], [0, h, -w], [tb, h, -w])), net(G.quad([tb, h, w], [tb, h, -w], [0, h, -w], [0, h, w])));
    it.net = S.add(N1, { at: [nx, ny, nz], rot: [0, -6, 0] });
    /* the bench and the post with the lantern on the shore */
    const bn = G.mesh(), by = ground(4.6, 3.1); bn.add(G.box(1.5, 0.05, 0.36, 0.01).move(0, 0.44, 0), G.box(1.5, 0.12, 0.04, 0.01).turn(-10, 0, 0).move(0, 0.66, -0.2), G.box(1.5, 0.12, 0.04, 0.01).turn(-10, 0, 0).move(0, 0.83, -0.23)); for (const s of [-1, 1]) bn.add(B(0.08, 0.46, 0.34, s * 0.6, 0.22, 0), B(0.06, 0.5, 0.05, s * 0.6, 0.66, -0.2)); bn.paint('hut', 1).tex('set-grain', { px: 40 }); bn.add(G.box(1.52, 0.05, 0.36, 0.015).rough(0.01, 6).move(0, 0.485, 0.01).paint('snow', 0.9));
    it.bench = S.add(bn, { at: [4.6, by, 3.1], rot: [0, 72, 0] }); const px = 6.2, pz = 3.3, py = ground(px, pz); it.post = S.add(G.merge(B(0.09, 2.1, 0.09, 0, 1, 0, 0.01).paint('hut', 0.9), B(0.4, 0.06, 0.06, 0.15, 1.92, 0).paint('hut', 0.9), G.cyl(0.075, 0.18, 7).move(0.3, 1.72, 0).paint('groton', 1), G.cone(0.1, 0.09, 7).move(0.3, 1.85, 0).paint('groton', 1.2), B(0.14, 0.05, 0.14, 0, 2.07, 0, 0.012).paint('snow', 0.9)), { at: [px, py, pz], rot: [0, 30, 0] });

    /* firs: some stand on their own and sway, the rest are one mesh */
    const kinds = [fir(4.6, 3, 6, 9), fir(6.2, 8, 7, 9), fir(3.2, 14, 5, 8)]; it.firs = [];
    const lone = [[-5.6, 2.7, 0], [-6.6, -2.6, 1], [-8.4, 3.9, 1], [-9.4, -1.7, 2], [-11.6, 3.5, 0], [-12.6, -1.6, 1], [-14.4, 3.7, 1], [3.9, -4.6, 1], [8.6, 8.8, 1], [0.6, 5.4, 2], [6.6, -7.3, 0]];
    for (const [x, z, k] of lone) it.firs.push(S.add(kinds[k], { at: [x, ground(x, z) - 0.1, z], rot: [0, (x * 53) % 360, 0], scale: 0.92 + G.hash(x * 10, 3) * 0.25 }));
    const woodsL = G.mesh(), woodsR = G.mesh(), r = V6.rng(101), put = (m, x, z, k, s) => m.add(kinds[k].clone().scale(s).turn(0, r() * 360, 0).move(x, ground(x, z) - 0.15, z));
    for (let i = 0; i < 46; i++) { const x = -4.6 - r() * 20, side = i & 1 ? 1 : -1, z = pathZ(x) + side * (3.3 + r() * 7.5); if (Math.abs(z) > 12.4) continue; put(woodsL, x, z, Math.floor(r() * 3), 0.8 + r() * 0.5); }
    for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2 + r() * 0.1, k = 1.24 + r() * 0.42, x = POND.x + Math.cos(a) * POND.rx * k, z = POND.z + Math.sin(a) * POND.rz * k; if (x < 6.4 && Math.abs(z) < 7) continue; if (Math.abs(z) > 14.6 || x > 28) continue; if (x < 8.5 && z > 5) { r(); r(); r(); continue; }      /* the Pond camera hangs here */ put(woodsR, x, z, Math.floor(r() * 3), 0.7 + r() * 0.5); }
    for (const [x, z, k, s] of [[-2.2, -6, 1, 1], [0.6, -7.2, 0, 1.1], [2.4, -6.4, 1, 0.9], [-1, 6.6, 1, 1], [0.6, 8.2, 0, 1.1], [-3.6, 5.4, 0, 1]]) put(woodsL, x, z, k, s);
    it.woodsL = S.add(woodsL); it.woodsR = S.add(woodsR);
    /* and the edge of the woods all round, two rows deep */
    const far = G.mesh(); for (const [R, h, sh, no] of [[31, 7.5, 0.62, 34], [26, 5.2, 0.9, 28]]) for (let i = 0; i < no; i++) { const a = i / no * Math.PI * 2, b = (i + 1) / no * Math.PI * 2, p = (t, y) => [1.5 + Math.cos(t) * R, y, Math.sin(t) * R * 0.78]; far.add(G.quad(p(a, -0.6), p(b, -0.6), p(b, h), p(a, h)).paint('fir', sh, { edge: false }).tex('set-far', { map: 'fit', n: [0.5, 1], at: [(i * 64) % 128, 0] })); } it.far = S.add(far); it.far.cast = false;

    /* --- the cabin from outside: two slopes with snow on them, two gables, the chimney */
    const O = G.mesh(); for (const s of [-1, 1]) { const a = 29 * s, z = s * 1.33, y = 3.31; O.add(G.box(6, 0.09, 3.06).turn(a, 0, 0).move(0, y, z).paint('hut', 0.6).tex('set-out', { px: 30 }), G.box(6.04, 0.2, 3.1, 0.05).rough(0.035, s + 4).turn(a, 0, 0).move(0, y + 0.15, z).paint('snow', 0.92, { edge: false }).tex('set-snow', { px: 26 })); }
    for (const x of [-2.6, 2.6]) O.add(G.extrude([[-2.3, 0], [2.3, 0], [0, 1.3]], 0.1).turn(0, 90, 0).move(x, 2.68, 0).paint('hut', 0.8).tex('set-out', { px: 40 }));
    O.add(G.merge(B(1.5, 3.7, 0.3, 0, 1.6, -2.78), B(0.17, 3.7, 0.8, -0.71, 1.6, -2.4), B(0.17, 3.7, 0.8, 0.71, 1.6, -2.4), G.box(1.5, 1.36, 0.86, 0.03).move(0, 4.1, -2.5)).paint('slate', 0.95).tex('set-masonry', { px: 46 }), G.box(1.66, 0.12, 1.02, 0.03).move(0, 4.78, -2.5).paint('slate', 1.1).tex('set-stone', { px: 40 }), G.box(1.62, 0.1, 0.98, 0.03).rough(0.02, 8).move(0, 4.89, -2.5).paint('snow', 0.95), G.box(1.14, 0.04, 0.5).move(0, 4.945, -2.5).paint('ink', 1, { edge: false }));
    O.add(B(0.8, 0.12, 1.3, -3.02, -0.12, 0, 0.02).rough(0.01, 4).paint('hut', 0.7), G.box(0.78, 0.05, 1.28, 0.02).rough(0.02, 6).move(-3.05, -0.045, 0).paint('snow', 0.7)); for (let i = 0; i < 17; i++) { const x = -2.8 + i * 0.35, l = 0.1 + G.hash(i, 5) * 0.2; for (const s of [-1, 1]) O.add(G.cone(0.02, l, 4, { open: true }).turn(180, 0, 0).move(x, 2.58 - l / 2, s * 2.68).paint('ice', 1.1, { gloss: 0.6 })); }
    it.outside = S.add(O); it.outside.tag = 'roof';
    it.chimneyL = G.light({ at: [0, 5.3, -2.5], power: 0.5, reach: 3.4, warm: 1, flick: 0.4, seed: 1 }); it.chimneyL.on = 0.6;
    it.porchL = G.light({ at: [-3.05, 2.2, 0.1], power: 0.62, reach: 4.2, warm: 0.5 });      // a lamp over the door. Only the Path camera is far enough away to see it
    it.porch = S.add(G.merge(G.tube([[-2.66, 2.36, 0], [-2.84, 2.42, 0], [-2.9, 2.34, 0]], 0.012, 4).paint('dark', 1.4), G.cone(0.09, 0.07, 8).move(-2.9, 2.31, 0).paint('dark', 1.6), G.ball(0.05, 7, 5).move(-2.9, 2.25, 0).paint('bone', 1).glow(0.95),
      G.merge(B(0.06, 2.12, 0.13, -2.69, 1.02, -0.56), B(0.06, 2.12, 0.13, -2.69, 1.02, 0.56), B(0.06, 0.13, 1.25, -2.69, 2.09, 0)).paint('bone', 0.8), B(0.03, 2.02, 1, -2.675, 1.0, 0).paint('hut', 0.55).tex('set-out', { px: 40, map: 'x' }), G.strap([[-2.7, 0.3, 0.42], [-2.7, 1.72, -0.42]], 0.14, 0.02, [1, 0, 0]).paint('hut', 0.9), B(0.03, 0.14, 0.96, -2.695, 0.24, 0).paint('hut', 0.9), B(0.03, 0.14, 0.96, -2.695, 1.76, 0).paint('hut', 0.9)), { cast: false, tag: 'lamp' });
    it.smoke = S.add(G.motes({ kind: 'ember', n: 26, at: [0, 4.9, -2.5], size: [0.7, 1.9, 0.4], speed: 0.8 }));
    it.beamL = G.light({ at: [0, -9, 0], power: 0.3, reach: 5, warm: 0.1, seed: 6 }); it.headL = G.light({ at: [0, -9, 0], power: 1.3, reach: 9, warm: 0.5, seed: 8 });      // the lamp of the brace, the headlights of the machine

    /* snow in the air, only where there is no room under a roof */
    it.snowR = S.add(G.motes({ kind: 'snow', n: 620, at: [9.2, 2.6, 0], size: [12.6, 7, 15] })); it.snowL = S.add(G.motes({ kind: 'snow', n: 560, at: [-9.6, 3, 0], size: [13.6, 7, 11] })); it.snowT = S.add(G.motes({ kind: 'snow', n: 260, at: [0, 6.3, -1.5], size: [9, 4.6, 8] }));
  }

  /* ================================================================ the lab: a room of its own, far below everything (y -30) */
  const LAB = -30;
  function lab() {
    const W = G.mesh(), wall = m => m.paint('slate', 0.95), y = LAB;
    W.add(wall(G.merge(B(5.8, 3.2, 0.16, 0, 1.4, -2.08), B(5.8, 3.2, 0.16, 0, 1.4, 2.08), B(0.16, 3.2, 4.4, 2.68, 1.4, 0), B(0.16, 1.1, 4.4, -2.68, 0.35, 0), B(0.16, 0.9, 4.4, -2.68, 2.55, 0), B(0.16, 1.3, 1.5, -2.68, 1.5, -1.45), B(0.16, 1.3, 1.5, -2.68, 1.5, 1.45))));
    W.add(B(5.6, 0.2, 4.4, 0, -0.1, 0).paint('slate', 0.62).tex('set-tiles', { px: 32 }), B(5.6, 0.2, 4.4, 0, 2.9, 0).paint('slate', 0.5));
    W.add(B(5.2, 0.8, 0.02, 0, 0.4, -1.99).paint('slate', 0.8).tex('set-masonry', { px: 40 }), B(5.2, 0.05, 0.03, 0, 0.83, -1.985).paint('research', 1.1));
    /* the bench with what is on it */
    W.add(B(4.1, 0.8, 0.55, 0.45, 0.42, -1.68).paint('hut', 1.05), B(4.2, 0.05, 0.64, 0.45, 0.85, -1.66, 0.01).paint('dark', 1.6)); for (let i = 0; i < 7; i++) W.add(B(0.54, 0.62, 0.02, -1.3 + i * 0.58, 0.44, -1.4, 0.008).paint('hut', 1.2), B(0.12, 0.015, 0.02, -1.3 + i * 0.58, 0.68, -1.38).paint('steel', 1.4));
    const ms = G.merge(B(0.17, 0.025, 0.2, 0, 0.012, 0, 0.005).paint('steel', 1.1), G.tube([[0, 0.02, -0.07], [0, 0.17, -0.09], [0, 0.27, -0.04]], 0.017, 6).paint('bone', 0.9), G.cyl(0.019, 0.17, 7).turn(-24, 0, 0).move(0, 0.28, 0.02).paint('bone', 1), G.cyl(0.013, 0.05, 6).turn(-24, 0, 0).move(0, 0.38, -0.025).paint('dark', 1.2), B(0.13, 0.012, 0.13, 0, 0.12, 0.02).paint('steel', 1.2)); W.add(ms.scale(1.3).turn(0, 30, 0).move(-1.05, 0.875, -1.6));
    W.add(G.lathe([[0, 0], [0.075, 0], [0.028, 0.13], [0.028, 0.2], [0.034, 0.2]], 9).move(-0.42, 0.875, -1.62).paint('research', 1.2, { gloss: 0.8 }), G.cyl(0.045, 0.13, 8).move(-0.2, 0.94, -1.6).paint('ice', 1, { gloss: 0.8 }));
    W.add(B(0.56, 0.4, 0.05, 0.35, 1.16, -1.72, 0.012).paint('dark', 1.4), B(0.08, 0.12, 0.05, 0.35, 0.93, -1.74).paint('dark', 1.4), B(0.24, 0.02, 0.16, 0.35, 0.885, -1.7).paint('dark', 1.4)); it.monitor = S.add(G.plane(0.5, 0.34).move(0.35, y + 1.16, -1.69).paint('research', 1).tex('set-monitor', { map: 'fit' }));
    for (const [sy, seed] of [[1.55, 5], [1.98, 6]]) { W.add(B(1.7, 0.035, 0.2, 1.5, sy, -1.9).paint('hut', 1.1)); const r = V6.rng(seed); for (let i = 0; i < 9; i++) { const h = 0.1 + r() * 0.12, x = 0.8 + i * 0.17, k = Math.floor(r() * 4); W.add(k ? G.cyl(0.034 + r() * 0.012, h, 7).move(x, sy + 0.018 + h / 2, -1.9).paint(['hut', 'research', 'bone', 'plum'][k], 0.8 + r() * 0.4, { gloss: 0.6 }) : B(0.05, h + 0.06, 0.13, x, sy + 0.05 + h / 2, -1.9).paint(r() > 0.5 ? 'groton' : 'research', 1)); } }
    W.add(G.cyl(0.2, 0.05, 16).turn(90, 0, 0).move(-0.55, 2.1, -1.97).paint('dark', 1.2), G.plane(0.36, 0.36).move(-0.55, 2.1, -1.94).paint('bone', 0.9).tex('set-clock', { map: 'fit' }));
    /* the window on the left: only the moon comes in */
    for (const z of [-0.36, 0.36, 0]) W.add(B(0.1, 1.3, 0.05, -2.66, 1.5, z).paint('steel', 1)); for (const yy of [0.88, 1.5, 2.12]) W.add(B(0.1, 0.05, 1.4, -2.66, yy, 0).paint('steel', 1));
    /* the stand: a steel arch with a hook, straps and a cable that hang loose when nothing is in it. set.where('brace', 'stand') */
    const st = G.mesh(), sx = set.stand[0], sz = set.stand[1]; st.add(B(1.1, 0.05, 0.9, 0, 0.025, 0, 0.01), G.tube([[-0.5, 0.05, -0.2], [-0.5, 2.3, -0.2], [0.5, 2.3, -0.2], [0.5, 0.05, -0.2]], 0.032, 6), G.tube([[0, 2.3, -0.2], [0, 2.32, 0.12], [0, 2.2, 0.16]], 0.02, 5)); for (const s of [-1, 1]) st.add(G.tube([[s * 0.5, 0.6, -0.2], [s * 0.5, 0.05, 0.35]], 0.018, 5));
    st.paint('steel', 1.15, { gloss: 0.3 }); W.add(st.move(sx, 0, sz)); it.straps = S.add(G.merge(G.strap([[-0.14, 2.24, 0], [-0.16, 1.8, 0.02], [-0.1, 1.42, 0]], 0.05, 0.008), G.strap([[0.16, 2.24, 0], [0.13, 1.9, -0.02], [0.2, 1.55, 0]], 0.05, 0.008), G.tube(G.sag([-0.4, 2.26, -0.18], [0.42, 1.2, -0.16], 0.5, 8), 0.011, 4)).paint('dark', 1.5), { at: [sx, y, sz] });
    /* a door that stands open on a black corridor when the stand is empty */
    W.add(B(0.05, 2.1, 0.95, 2.585, 1.05, 0.95).paint('ink', 1, { edge: false }), B(0.09, 2.2, 0.08, 2.58, 1.1, 0.42).paint('steel', 0.9), B(0.09, 2.2, 0.08, 2.58, 1.1, 1.48).paint('steel', 0.9), B(0.09, 0.08, 1.14, 2.58, 2.16, 0.95).paint('steel', 0.9));
    it.labDoor = S.add(G.box(0.05, 2.08, 0.96, 0.01).move(0, 1.05, -0.48).paint('slate', 1.3).add(B(0.03, 0.03, 0.14, -0.04, 1.02, -0.84).paint('steel', 1.6)), { at: [2.55, y, 1.44] });
    W.add(B(0.34, 0.03, 0.34, -1.55, 0.56, -0.95, 0.01).paint('dark', 1.3)); for (const [x, z] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) W.add(G.tube([[-1.55 + x, 0.55, -0.95 + z], [-1.55 + x * 1.4, 0, -0.95 + z * 1.4]], 0.012, 4).paint('steel', 1));
    it.lab = S.add(W, { at: [0, y, 0] });
    /* the lamp on its cord: it swings, and the shadows of the room with it */
    it.labLamp = S.add(G.merge(G.tube([[0, 0, 0], [0, -0.42, 0]], 0.007, 4).paint('dark', 1), G.lathe([[0.17, -0.54], [0.05, -0.42], [0, -0.42]], 10).paint('steel', 0.9).twoSided(), G.ball(0.045, 7, 5).move(0, -0.5, 0).paint('bone', 1).glow(0.95)), { at: [0.25, y + 2.8, 0.8], cast: false });
    it.labL = G.light({ at: [0.25, y + 2.25, 0.8], power: 1.6, reach: 7, warm: 0.2, flick: 0, seed: 3, shadow: { dir: [0, -1, 0.01], fov: 150, near: 0.12 } });
  }

  /* ================================================================ himself: his hands and what they hold, and the whole of him for the Cabin camera
     (the same body throws his shadow in the room; the first-person camera leaves it out by its tag) */
  const FACE = [0, 0, 0.03], hands = {};
  /** shine(mesh, a, b): a little light of its own by which way each face looks, a everywhere and b more from the upper left, in front. Between him and the fire
      a thing in his hand is a black hole; with this it keeps its shape and its colour, and nothing else in the room gets any lighter */
  function shine(m, a, b) { const d = m.d; for (let i = 0; i < d.length; i += 14) d[i + 10] = Math.max(d[i + 10], clamp((a + b * Math.max(0, -0.5 * d[i + 3] + 0.6 * d[i + 4] + 0.62 * d[i + 5])) * Math.min(1.25, 0.5 + 0.5 * d[i + 9]), 0, 1)); return m.touch(); }
  function handMesh(shape) {                      // a right hand: the wrist at 0, the fingers to -z, the palm down, the thumb to -x
    const m = G.loft([{ at: [0, 0, 0.012], w: 0.058, d: 0.044, turn: [-90, 0, 0] }, { at: [0, 0.002, -0.03], w: 0.078, d: 0.036, turn: [-90, 0, 0], round: 0.7 }, { at: [0, 0, -0.088], w: 0.084, d: 0.028, turn: [-90, 0, 0], round: 0.5 }], 8), len = [0.92, 1.06, 1, 0.8];
    for (let i = 0; i < 4; i++) { const x = -0.031 + i * 0.0205, l = len[i], p = shape === 'flat' ? [[x, 0, -0.08], [x * 1.2, 0.006, -0.08 - 0.042 * l], [x * 1.36, 0, -0.08 - 0.082 * l]] : [[x, 0.002, -0.08], [x, -0.004, -0.08 - 0.03 * l], [x, -0.034, -0.084 - 0.034 * l], [x, -0.05, -0.09]]; m.add(G.tube(p, t => 0.0112 - t * 0.0028, 6)); }
    m.add(G.tube(shape === 'flat' ? [[-0.03, -0.002, -0.022], [-0.058, -0.004, -0.052], [-0.076, -0.002, -0.084]] : [[-0.03, -0.004, -0.022], [-0.05, -0.022, -0.05], [-0.026, -0.046, -0.078]], t => 0.0135 - t * 0.003, 6));
    return m.paint('skin', 1.42).tint((x, y, z) => (z < -0.07 && z > -0.092 ? 0.84 : 1) * (y < -0.02 ? 0.78 : 1));
  }
  function holdMesh() {                           // the left hand round the left edge of the tablet: the edge is x 0, the thumb lies on the front (+z)
    /* the back of the hand and the ball of the thumb, two fingers that come round the edge from behind, and a thumb with a joint and a nail */
    const m = G.loft([{ at: [-0.03, -0.115, -0.014], w: 0.044, d: 0.04 }, { at: [-0.027, -0.075, -0.01], w: 0.052, d: 0.044 }, { at: [-0.022, -0.035, -0.01], w: 0.044, d: 0.04 }, { at: [-0.016, 0.004, -0.018], w: 0.03, d: 0.026 }], 9);
    for (let i = 0; i < 4; i++) { const y = 0.03 - i * 0.024; m.add(G.tube([[-0.02, y - 0.012, -0.022], [-0.019 - (i < 2 ? 0.004 : 0), y - 0.002, -0.028], [0.014, y + 0.006, -0.034], [0.034, y + 0.008, -0.03]], t => 0.0112 - t * 0.002, 6)); }
    m.add(G.tube([[-0.026, -0.072, 0.004], [-0.017, -0.036, 0.021], [0.004, -0.008, 0.029]], t => 0.0165 - t * 0.0035, 8), G.tube([[0.003, -0.01, 0.029], [0.019, 0.006, 0.027], [0.034, 0.012, 0.021]], t => 0.0135 - t * 0.0035, 8));
    m.paint('skin', 1.3).tint((x, y, z) => (z < -0.016 ? 0.72 : 1) * (Math.hypot(x - 0.004, y + 0.009) < 0.006 ? 0.86 : 1));
    return m.add(G.ball(0.0075, 7, 5).scale(1.25, 0.85, 0.35).turn(0, 24, 22).move(0.0275, 0.0105, 0.0345).paint('skin', 2.1, { gloss: 0.4 }));
  }
  function sleeveMesh() {                         // from the wrist (0) back to the elbow at +z
    const m = G.loft([{ at: [0, 0, 0.004], w: 0.078, d: 0.066, turn: [90, 0, 0] }, { at: [0, 0, 0.05], w: 0.083, d: 0.073, turn: [90, 0, 0] }, { at: [0, 0, 0.056], w: 0.094, d: 0.084, turn: [90, 0, 0] }, { at: [0, 0, 0.3], w: 0.118, d: 0.108, turn: [90, 0, 0] }, { at: [0, 0, 0.62], w: 0.142, d: 0.13, turn: [90, 0, 0] }], 9);
    return m.paint('groton', 0.9).tex('set-sweater', { px: 95 }).paint('dark', 1.1, { only: (x, y, z) => z < 0.054 });
  }
  function makeHand(side) {
    const flip = m => (side < 0 ? m.mirror('x') : m), g = G.group({ view: true, tag: 'hands' }), o = { side, node: g, p: [side * 0.4, -0.9, -0.3], r: [0, 0, 0], e: [side * 0.5, -1.2, 0], shape: 'grip', out: true };
    o.flat = g.add(flip(handMesh('flat')), { cast: false }); o.grip = g.add(side > 0 ? shine(handMesh('grip'), 0.16, 0.26) : flip(handMesh('grip')), { cast: false }); o.hold = g.add(side > 0 ? holdMesh().mirror('x') : holdMesh(), { cast: false }); o.arm = g.add(side > 0 ? shine(sleeveMesh(), 0.1, 0.15) : sleeveMesh(), { cast: false }); return o;
  }
  /** puts a hand somewhere in front of the eye: p the wrist, r its turn, e the elbow */
  function poseHand(h) {
    const n = h.node; n.hide = h.p[1] < -0.85; if (n.hide) return; n.at[0] = h.p[0]; n.at[1] = h.p[1]; n.at[2] = h.p[2]; h.flat.hide = h.shape !== 'flat'; h.grip.hide = h.shape !== 'grip'; const hold = h.shape === 'hold'; h.hold.hide = !hold;
    const f = hold ? h.hold : h.shape === 'flat' ? h.flat : h.grip; h.arm.at[0] = hold ? h.side * 0.036 : 0; h.arm.at[1] = hold ? -0.092 : 0; f.rot[0] = h.r[0]; f.rot[1] = h.r[1]; f.rot[2] = h.r[2];
    const x = h.e[0] - h.p[0], y = h.e[1] - h.p[1], z = h.e[2] - h.p[2], l = Math.hypot(x, y, z) || 1; h.arm.rot[0] = -Math.asin(clamp(y / l, -1, 1)) * DEG; h.arm.rot[1] = Math.atan2(x, z) * DEG; h.arm.rot[2] = 0; h.arm.scale = l > 0.54 ? [1, 1, (l + 0.08) / 0.62] : 1;      // an arm stretched out ends outside the picture, too
  }
  function props() {
    hands.L = makeHand(-1); hands.R = makeHand(1); S.add(hands.L.node); S.add(hands.R.node);
    /* the lantern: a red foot and cap, a glass between them with a small flame that never goes out, four wires round it, and a round lens in front of the
       flame. The beam comes from the lens */
    const T = G.mesh(); T.add(G.lathe([[0.05, -0.066], [0.054, -0.06], [0.052, -0.03], [0.036, -0.02], [0, -0.02]], 12).paint('groton', 1.25, { gloss: 0.35 }), G.cyl(0.0555, 0.008, 12).move(0, -0.058, 0).paint('steel', 0.8), G.cyl(0.02, 0.012, 8).move(0, -0.012, 0).paint('brass', 0.9));
    T.add(G.cyl(0.044, 0.01, 12).move(0, 0.057, 0).paint('groton', 0.9), G.cone(0.05, 0.034, 12).move(0, 0.079, 0).paint('groton', 1.2, { gloss: 0.3 }), G.cyl(0.02, 0.026, 8).move(0, 0.102, 0).paint('dark', 1.6), G.cyl(0.027, 0.006, 8).move(0, 0.118, 0).paint('groton', 1.1));
    for (let i = 0; i < 4; i++) { const a = (i / 4 + 0.125) * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); T.add(G.tube([[x * 0.048, -0.028, z * 0.048], [x * 0.057, 0.018, z * 0.057], [x * 0.044, 0.06, z * 0.044]], 0.0032, 4).paint('steel', 1)); } T.add(G.ring(0.0555, 0.0028, 14, 4).turn(90, 0, 0).move(0, 0.018, 0).paint('steel', 0.9));
    T.add(G.cyl(0.036, 0.03, 12).turn(90, 0, 0).move(0, 0.018, -0.056).paint('brass', 1, { gloss: 0.5 }), G.tube([[0, 0.052, 0.042], [0, 0.047, 0.1], [0, -0.034, 0.1], [0, -0.044, 0.05]], 0.0075, 5).paint('dark', 1.8), G.ring(0.031, 0.0035, 10, 4).move(0, 0.142, 0).paint('steel', 1.4));
    const V = G.mesh(); for (let i = 0; i < 7; i++) { const a = (i - 3) / 7 * Math.PI, b = (i - 2) / 7 * Math.PI, r = 0.035; V.add(G.quad([Math.sin(a) * r, -0.018, -Math.cos(a) * r], [Math.sin(b) * r, -0.018, -Math.cos(b) * r], [Math.sin(b) * r, 0.052, -Math.cos(b) * r], [Math.sin(a) * r, 0.052, -Math.cos(a) * r]).twoSided()); }
    V.paint('flame', 0.8, { edge: false }).glow((x, y) => 0.6 + 0.24 * Math.max(0, 1 - Math.hypot(x * 1.2, y - 0.012) / 0.044)); const Fl = G.lathe([[0.004, -0.008], [0.0105, 0.002], [0.0095, 0.014], [0.004, 0.03], [0, 0.042]], 7).paint('flame', 1, { edge: false }).glow(1);
    const l = hands.lamp = { node: G.group({ view: true, tag: 'hands', scale: 0.8 }), p: [0.3, -0.5, -0.5] }; l.body = l.node.add(shine(T, 0.2, 0.3), { cast: false }); l.vent = l.node.add(V, { cast: false, edge: false }); l.flame = l.node.add(Fl, { cast: false, edge: false }); l.lens = l.node.add(G.cyl(0.031, 0.006, 12).turn(90, 0, 0).move(0, 0.018, -0.072).paint('flame', 1).glow(1), { cast: false }); S.add(l.node);
    hands.log = S.add(logOf(), { view: true, tag: 'hands', hide: true, cast: false }); it.flying = S.add(logOf(), { hide: true });
    /* the bellows: two boards on a hinge, leather between them, the nozzle to -z */
    const board = s => { const p = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; p.push([Math.cos(a) * 0.1, 0.13 + Math.sin(a) * 0.1]); } p.push([-0.022, -0.09], [0.022, -0.09]); return G.extrude(p, 0.016, { bevel: 0.003 }).turn(90, 0, 0).add(G.box(0.03, 0.018, 0.15, 0.006).move(0, 0, 0.3)).turn(0, 0, 90).paint('hut', 1.35).tex('set-grain', { px: 60 }).add(G.cyl(0.03, 0.006, 8).turn(0, 0, 90).move(s * 0.012, 0, 0.14).paint('brass', 1)); };
    const b = hands.bellows = { node: S.add(G.group({ view: true, tag: 'hands', hide: true })) }; b.a = b.node.add(board(-1), { cast: false, at: [-0.012, 0, -0.1] }); b.b = b.node.add(board(1), { cast: false, at: [0.012, 0, -0.1] });
    b.skin = b.node.add(G.loft([{ at: [0, 0, -0.09], w: 0.02, d: 0.05, turn: [-90, 0, 0], round: 0.3 }, { at: [0, 0, 0.05], w: 0.5, d: 0.12, turn: [-90, 0, 0], round: 0.4 }, { at: [0, 0, 0.13], w: 0.86, d: 0.18, turn: [-90, 0, 0], round: 0.4 }, { at: [0, 0, 0.21], w: 1, d: 0.12, turn: [-90, 0, 0], round: 0.6 }], 10, { flat: true }).paint('plum', 0.8), { cast: false, at: [0, 0, -0.1] });
    b.node.add(G.cyl(0.022, 0.05, 8).turn(90, 0, 0).move(0, 0, -0.21).paint('brass', 0.9).add(G.cyl(0.009, 0.24, 7, { top: 0.013 }).turn(90, 0, 0).move(0, 0, -0.33).paint('dark', 1.8)), { cast: false });
    /* where the bellows hang when nobody uses them */
    it.bellows = S.add(shine(G.merge(board(-1).move(-0.02, 0, 0), board(1).move(0.02, 0, 0), G.box(0.03, 0.12, 0.2).move(0, 0, 0.13).paint('plum', 0.7), G.cyl(0.01, 0.24, 7).turn(90, 0, 0).move(0, 0, -0.2).paint('dark', 1.8)).turn(90, 0, 0).turn(0, 60, 0), 0.24, 0.26), { at: [-1.13, 0.42, -1.42], rot: [-12, 0, -8] });
    /* breath in the cold: three soft clouds */
    it.puffs = [0, 1, 2].map(i => S.add(G.ball(0.5, 9, 6).rough(0.14, i * 7 + 2).paint('bone', 0.4, { edge: false }), { view: true, tag: 'hands', cast: false, edge: false, hide: true, warm: 0 })); it.other = [0, 1, 2].map(i => S.add(G.ball(0.5, 9, 6).rough(0.05, i * 9 + 5).paint('bone', 1, { edge: false }), { view: true, tag: 'hands', cast: false, edge: false, hide: true, warm: 0 }));
    /* somebody who should not be there: tall, thin, its head to one side. Only ever seen on the Cabin camera */
    it.stranger = S.add(G.merge(G.loft([{ at: [0, 0, 0], w: 0.3, d: 0.22 }, { at: [0, 0.9, 0], w: 0.3, d: 0.2 }, { at: [0, 1.5, 0.02], w: 0.44, d: 0.2, round: 0.8 }, { at: [0, 1.7, 0.03], w: 0.3, d: 0.15 }, { at: [0.01, 1.78, 0.04], w: 0.1, d: 0.1 }], 9), G.ball(0.12, 9, 7).scale(0.85, 1.2, 1).move(0.05, 1.95, 0.05), G.tube([[-0.21, 1.6, 0], [-0.27, 1.1, 0.02], [-0.25, 0.55, 0.05]], 0.034, 6), G.tube([[0.21, 1.6, 0], [0.28, 1.1, 0.02], [0.27, 0.5, 0.06]], 0.034, 6)).paint('ink', 1), { at: [1.42, 0, -0.35], rot: [0, 8, 0], hide: true, tag: 'odd' });
  }

  const LEO = { hips: [null, 0, 0.93, 0], spine: ['hips', 0, 0.12, 0], chest: ['spine', 0, 0.18, 0], neck: ['chest', 0, 0.28, 0], head: ['neck', 0, 0.07, 0.01], armL: ['chest', 0.19, 0.2, 0], foreL: ['armL', 0, -0.27, 0], handL: ['foreL', 0, -0.25, 0], armR: ['chest', -0.19, 0.2, 0], foreR: ['armR', 0, -0.27, 0], handR: ['foreR', 0, -0.25, 0], legL: ['hips', 0.09, -0.02, 0], shinL: ['legL', 0, -0.42, 0], footL: ['shinL', 0, -0.42, 0], legR: ['hips', -0.09, -0.02, 0], shinR: ['legR', 0, -0.42, 0], footR: ['shinR', 0, -0.42, 0] };
  function leo() {
    const R = G.rig(LEO), knit = m => m.paint('groton', 1).tex('set-sweater', { px: 60 });
    R.on('hips', G.loft([{ at: [0, -0.12, 0], w: 0.3, d: 0.2 }, { at: [0, 0.04, 0], w: 0.31, d: 0.2 }, { at: [0, 0.12, 0], w: 0.28, d: 0.18 }], 9).paint('slate', 0.6)); R.on('spine', knit(G.loft([{ at: [0, -0.06, 0], w: 0.31, d: 0.22 }, { at: [0, 0.2, 0], w: 0.32, d: 0.22 }], 9)));
    R.on('chest', knit(G.loft([{ at: [0, -0.02, 0], w: 0.32, d: 0.22 }, { at: [0, 0.14, 0], w: 0.39, d: 0.23, round: 0.8 }, { at: [0, 0.25, 0], w: 0.34, d: 0.18 }, { at: [0, 0.3, 0], w: 0.14, d: 0.13 }], 10))); R.on('neck', G.cyl(0.048, 0.12, 7).move(0, 0.02, 0).paint('skin', 0.9), G.strap([[-0.08, 0.02, 0.05], [0, 0, 0.09], [0.08, 0.02, 0.05]], 0.07, 0.03).paint('groton', 1.3), G.ring(0.075, 0.03, 10, 5).turn(90, 0, 0).move(0, 0, 0).paint('groton', 1.25));
    R.on('head', G.loft([{ at: [0, 0, 0.02], w: 0.11, d: 0.12 }, { at: [0, 0.07, 0.02], w: 0.17, d: 0.19 }, { at: [0, 0.17, 0.01], w: 0.18, d: 0.2 }, { at: [0, 0.24, 0], w: 0.1, d: 0.12 }], 10).paint('skin', 1)); const h = G.loft([{ at: [0, 0.05, -0.05], w: 0.15, d: 0.1 }, { at: [0, 0.12, -0.03], w: 0.22, d: 0.2 }, { at: [0, 0.22, -0.01], w: 0.23, d: 0.25 }, { at: [0, 0.29, 0], w: 0.14, d: 0.15 }], 11); const r = V6.rng(13);
    for (let i = 0; i < 17; i++) { const a = r() * 6.3, k = 0.3 + r() * 0.7, x = Math.sin(a) * 0.09 * k, z = Math.cos(a) * 0.1 * k - 0.01; h.add(G.cone(0.034, 0.1, 4, { open: true }).turn(z * 340, 0, -x * 420).move(x, 0.285 - k * 0.05, z)); } for (let i = 0; i < 7; i++) h.add(G.cone(0.03, 0.09, 4, { open: true }).turn(160, 0, (i - 3) * 6).move((i - 3) * 0.028, 0.06, -0.075)); R.on('head', h.paint('hair', 1.3));
    R.on('head', G.tube([[-0.118, 0.13, 0], [-0.1, 0.27, 0], [0, 0.325, 0], [0.1, 0.27, 0], [0.118, 0.13, 0]], 0.014, 5).paint('groton', 1.5)); for (const s of [-1, 1]) R.on('head', G.cyl(0.056, 0.05, 10).turn(0, 0, 90).move(s * 0.122, 0.11, 0.01).paint('groton', 1.7), G.cyl(0.036, 0.056, 8).turn(0, 0, 90).move(s * 0.126, 0.11, 0.01).paint('shared', 1.2));
    for (const s of ['L', 'R']) { R.on('arm' + s, knit(G.capsule(0.058, 0.23, 8).move(0, -0.12, 0))); R.on('fore' + s, knit(G.capsule(0.049, 0.19, 8).move(0, -0.11, 0))); R.on('hand' + s, G.box(0.04, 0.09, 0.075, 0.014).move(0, -0.045, 0).paint('skin', 1)); R.on('leg' + s, G.capsule(0.078, 0.3, 8).move(0, -0.2, 0).paint('slate', 0.62)); R.on('shin' + s, G.capsule(0.06, 0.32, 8).move(0, -0.2, 0).paint('slate', 0.55)); R.on('foot' + s, G.box(0.1, 0.09, 0.25, 0.024).move(0, -0.02, 0.05).paint('dark', 1.4)); }
    R.on('handL', G.box(0.36, 0.25, 0.016, 0.004).turn(-52, 0, 0).move(-0.19, -0.03, 0.055).paint('dark', 1.2), G.plane(0.31, 0.19).turn(0, 180, 0).move(0, 0, -0.0095).turn(-52, 0, 0).move(-0.19, -0.03, 0.055).paint('research', 1).glow(0.72));
    const m = R.model({ reach: 1.2 });
    m.poses = { stand: { head: [4, 0, 0], armL: [4, 0, 7], armR: [-16, 0, -8], foreR: [-46, 0, 0], foreL: [-10, 0, 0] }, tablet: { spine: [4, 0, 0], neck: [10, 0, 0], head: [16, 0, 0], armL: [-22, 0, 8], foreL: [-82, -18, 0], armR: [-22, 0, -8], foreR: [-82, 18, 0] }, use: { spine: [8, 0, 0], armL: [-62, 0, 6], foreL: [-32, 0, 0], armR: [-62, 0, -6], foreR: [-32, 0, 0] }, kneel: { hips: [0, 0, 0, 0, -0.4, 0], spine: [12, 0, 0], legL: [-92, 0, 6], shinL: [100, 0, 0], legR: [-14, 0, -4], shinR: [106, 0, 0], footR: [30, 0, 0], armL: [-52, 0, 8], foreL: [-40, 0, 0], armR: [-52, 0, -8], foreR: [-40, 0, 0] }, a: { like: 'stand', legL: [-24, 0, 0], shinL: [8, 0, 0], legR: [18, 0, 0], shinR: [22, 0, 0], armL: [16, 0, 7] }, b: { like: 'stand', legR: [-24, 0, 0], shinR: [8, 0, 0], legL: [18, 0, 0], shinL: [22, 0, 0], armL: [-16, 0, 7] } };
    m.clips = { walk: { len: 1.04, loop: true, keys: [[0, 'a'], [0.52, 'b']] } }; m.idle = (q, t) => { q.add('chest', Math.sin(t * 1.5) * 1.2, 0, 0); q.add('head', G.wave(t * 0.4, 2) * 3, G.wave(t * 0.3, 3) * 6, 0); };
    m.set('stand'); m.step(0); m.tag = 'me'; return m;
  }

  /* plain shapes for a figure whose own model is not there (yet): so that a place can be looked at */
  function dummyOf(id) {
    const R = G.rig({ root: [null, 0, 0, 0], head: ['root', 0, 1.5, 0] }), m = G.mesh();
    if (id === 'backup') { m.add(G.loft([{ at: [0, 0, 0], w: 0.6, d: 0.3 }, { at: [0, 0.75, 0], w: 0.56, d: 0.3 }, { at: [0, 1.35, 0], w: 0.7, d: 0.34, round: 0.8 }, { at: [0, 1.52, 0], w: 0.3, d: 0.2 }], 10).paint('dark', 1), G.ball(0.15, 9, 7).move(0, 1.66, 0.04).paint('bone', 1), G.ball(0.1, 8, 6).move(0, 1.65, 0.12).paint('ink', 1)); for (const s of [-1, 1]) m.add(G.box(0.27, 0.8, 0.16, 0.03).move(s * 0.17, 0.42, 0.18).paint('bone', 0.9), G.capsule(0.08, 0.7, 7).turn(0, 0, s * 14).move(s * 0.42, 1, 0.06).paint('dark', 1)); }
    else if (id === 'brace') { for (const s of [-1, 1]) m.add(G.tube([[s * 0.17, 0, 0.05], [s * 0.2, 0.55, 0.12], [s * 0.16, 1.1, 0], [s * 0.26, 1.75, 0]], 0.035, 6).paint('steel', 1), G.cyl(0.09, 0.08, 10).turn(0, 0, 90).move(s * 0.22, 0.55, 0.12).paint('research', 1), G.tube([[s * 0.26, 1.75, 0], [s * 0.42, 1.25, 0.1], [s * 0.36, 0.75, 0.2]], 0.026, 5).paint('steel', 1)); m.add(G.tube([[-0.26, 1.75, 0], [0.26, 1.75, 0]], 0.03, 6).paint('steel', 1), G.ball(0.075, 8, 6).move(0, 2, 0.05).paint('bone', 1).glow(0.8)); }
    else if (id === 'case') { m.add(G.loft([{ at: [0, 0.16, 0], w: 0.24, d: 0.12 }, { at: [0, 0.34, 0], w: 0.26, d: 0.13 }, { at: [0, 0.52, 0], w: 0.18, d: 0.12 }, { at: [0, 0.8, 0], w: 0.16, d: 0.1 }], 10).paint('varnish', 1)); for (const s of [-1, 1]) for (const z of [-1, 1]) m.add(G.tube([[s * 0.06, 0.2, z * 0.03], [s * 0.15, 0.12, z * 0.08], [s * 0.13, 0, z * 0.09]], 0.007, 4).paint('wood', 1)); }
    else { m.add(G.box(1.7, 1.1, 2.6, 0.08).move(0, 0.75, 0).paint('bone', 0.9), G.box(1.1, 0.7, 0.7, 0.05).move(0, 1.6, -0.6).paint('groton', 0.9)); for (const s of [-1, 1]) m.add(G.cyl(0.32, 0.2, 10).turn(0, 0, 90).move(s * 0.8, 0.32, 0.8).paint('dark', 1), G.cyl(0.32, 0.2, 10).turn(0, 0, 90).move(s * 0.8, 0.32, -0.8).paint('dark', 1), G.cyl(0.09, 0.03, 8).turn(90, 0, 0).move(s * 0.5, 0.95, 1.32).paint('bone', 1).glow(0.9)); }
    R.on('root', m); const q = R.model(); q.poses = { stand: {} }; q.name = 'stand'; q.id = id; q.stand = true; return q;
  }

  /* ================================================================ the places, the state, a frame */
  const VIEW = {
    middle: { at: [0, 1.6, 0.6], yaw: 0, pitch: -15, lens: 62, aim: [0, 1.1, -1.7] },
    door: { at: [-0.66, 1.56, 0.03], yaw: -90, pitch: -22.5, lens: 64, aim: [-2.5, 1.35, -0.1] },
    window: { at: [1.24, 1.53, 0], yaw: 90, pitch: -1, aim: [2.95, 1.74, 0.02] },
    fire: { at: [0, 1.06, -0.42], yaw: 0, pitch: -15, aim: [0, 0.8, -2.1] }
  };
  const CAMS = {
    pond: { at: [3.1, 4.1, 7.5], to: [9.5, 0.1, -0.2], lens: 50, moon: { at: [11, 0, 0], size: 26 } },
    path: { at: [-14.2, 3.9, 2.6], to: [-4.4, 0.95, 0.1], lens: 36, moon: { at: [-8, 1, 0], size: 20 } },      // it hangs in a fir and looks down the path at the door: what comes, comes from under it
    lab: { at: [-2.4, LAB + 2.5, 1.78], to: [0.75, LAB + 0.9, -0.62], lens: 62, moon: { at: [0, LAB + 1, 0], size: 9 } },
    roof: { at: [2.8, 6.6, -6.2], to: [0.9, 4.1, -1.3], lens: 36, moon: { at: [0, 3, -1], size: 14 } },
    cabin: { at: [0.3, 2.06, 3.25], to: [0.16, 1.36, 0.9], lens: 60, wide: 66, moon: { at: [0, 1, 0], size: 9 }, hide: { hands: true, back: true, roof: true } }      // over the table, at his back
  };
  set.cams = ['pond', 'path', 'lab', 'roof', 'cabin'];
  const FRESH = {
    spot: 'fire', p: 0, goal: 'middle', lean: 0, look: null,                               // where he is: p 0 the middle .. 1 at the spot
    use: null, u: 0, beam: 0, crack: 1, door: 0, push: 0, feet: 0, shutters: 0, knock: 0,
    fire: 0.85, swing: 0, wound: 1, wind: 0, lamp: 0, tablet: 0, cam: 'pond', charge: 1, dead: false, clock: '',
    storm: 0, hour: 0, dawn: 0, stars: 0, dark: 0, couch: false, stranger: false, mask: false, breath: 0, soot: 0
  };
  const st = set.now = Object.assign({}, FRESH), cur = {}, RATE = { lean: 5, beam: 22, crack: 12, door: 1.6, push: 12, feet: 5, shutters: 13, knock: 30, fire: 4, lamp: 7, storm: 0.6, soot: 2, breath: 3, wound: 14 }, GONE = { lid: 1, handle: 1, lantern: 1 };      // GONE: what earlier rounds had and is no more. Nobody has to hear about it
  let cam = null, camT = null, look = null, lookT = null, W = 320, H = 200, T0 = 0, jump = 0, rise = 0, legs = null, camSurf = null, camAge = 9, camWas = '';
  let yMid = 0, yMidTo = 0, yEnd = null, spotWas = '', inward = 0, thru = 0; const pulse = { push: 0, knock: 0, kick: 0, feet: 0 };       // things that jump once and settle again
  const moonTo = [0.86, 0.46, 0.1], moonSky = [0.95, 0.2, 0.115];

  set.tableY = 0.77; set.metroAt = [0.55, 0.77, 1.5]; set.caseAt = [-0.36, 0.77, 1.6]; set.motor = { x: 0.04, w: 0.78, h: 0.09, d: 0.24, key: -0.28, gauge: 0.29, full: 0.46, big: 1.62 }; set.clockAt = [0, 1.42, -1.72]; set.clockW = 0.5; set.clockH = 0.208; set.paleTop = 0.66; set.PALE = 0.45; set.stand = [1.05, -0.35]; set.net = [12.2, 0.7];
  set.figs = {};

  /** build(G): everything, once. Takes about 0.2 s: do it before midnight */
  set.build = function (g) {
    if (S) return set; G = g || N.gl; materials();
    S = set.S = G.scene({ ambient: { up: 0.006, down: 0.0025, warm: 0.15 }, moon: { to: moonTo, power: 0.34, shadow: { at: [0, 1, 0], size: 9 } }, spot: { cone: 16, core: 6, power: 6, reach: 13, warm: 0.62 }, fog: { from: 7, by: 0.032, level: 0.13, ramp: 'sky' }, sky: { top: 0.13, low: 0.24, stars: 0.8, moon: { to: moonSky, size: 3.6, light: 1 } } });
    cabin(); landScape(); lab(); props(); legs = set.me = S.add(leo());
    it.stormR = S.add(G.motes({ kind: 'snow', n: 0, at: [8.6, 2.6, 0], size: [11.6, 7, 14], v: [-3.4, -1.7, 1.1], sway: 0.2, px: 0.022, level: 0.5, streak: 0.034 })); it.stormL = S.add(G.motes({ kind: 'snow', n: 0, at: [-9.6, 3, 0], size: [13.6, 7, 12], v: [-3.6, -1.6, 0.8], sway: 0.2, px: 0.022, level: 0.5, streak: 0.034 })); it.stormT = S.add(G.motes({ kind: 'snow', n: 0, at: [0, 6.4, -1.5], size: [10, 4.8, 9], v: [-3.4, -1.6, 1], sway: 0.2, px: 0.022, level: 0.5, streak: 0.034 }));
    for (const n of [it.stormR, it.stormL, it.stormT]) n.hide = true;
    it.slab = S.add(G.box(1, 1, 0.02).paint('dark', 1.25, { gloss: 0.12 }), { view: true, tag: 'hands', cast: false, hide: true }); it.glassy = S.add(G.plane(1, 1).paint('ink', 1, { gloss: 0.7, edge: false }), { view: true, tag: 'hands', cast: false, hide: true });
    cam = set.cam = G.camera({ sway: 1, stride: 0.4, lead: 0.7, hide: { me: true, odd: true, apron: true, lamp: true }, onstep: s => { if (set.onstep) set.onstep(s); } }); camT = G.camera({ sway: 0, hide: { hands: true } });
    look = set.look = G.look({ vignette: 0.42 }); lookT = G.look(Object.assign({}, G.looks.camera, { camera: Object.assign({}, G.looks.camera.camera) }));
    for (const k in FRESH) cur[k] = FRESH[k]; set.step(0); return set;
  };
  /** state({ ... }): what the night looks like now. Give only what changed; numbers glide there by themselves (at once with motion off) */
  set.state = function (o) {
    for (const k in o) { if (k === 'place') { st.spot = o.place === 'middle' ? 'fire' : o.place; st.p = o.place === 'middle' ? 0 : 1; st.goal = o.place; continue; } if (!(k in FRESH)) { if (!GONE[k]) console.warn('night-set: no state called ' + k); continue; } if (k === 'clock' && o.clock === '6:00' && st.clock && st.clock !== '6:00') ringAt = T0; st[k] = o[k]; } return set;
  };
  let ringAt = -99, caseOut = false; const ringing = () => T0 - ringAt < 5;                      // six o'clock: five seconds of it
  /** reset(): as at midnight, at once */
  set.reset = function () { Object.assign(st, FRESH); for (const k in FRESH) cur[k] = FRESH[k]; rise = jump = 0; leave.id = null; blink = 1; lkx = lky = lkvx = lkvy = 0; ringAt = -99; caseOut = false; for (const k in pulse) pulse[k] = 0; yMid = yMidTo = 0; inward = thru = 0; yEnd = null; for (const id in set.figs) set.figs[id].hide = true; if (cam) { cam.still(); set.step(0); } return set; };
  set.snap = function () { for (const k in RATE) cur[k] = +st[k]; rise = st.tablet ? 1 : 0; yEnd = null; lkx = st.look ? st.look[0] : 0; lky = st.look ? st.look[1] : 0; lkvx = lkvy = 0; set.step(0); return set; };

  const turnTo = (a, b) => { let d = b - a; while (d > 180) d -= 360; while (d <= -180) d += 360; return a + d; };
  set.place = id => VIEW[id] || VIEW.middle;
  set.places = Object.keys(VIEW); const viewO = {};
  /* The way out to a place and back is one line: p 0 in the middle, 1 there. He turns first, then his feet follow, in both directions;
     the head dips a little and leans into the turn. Straight on from one place to another he does not stop in the middle and does not
     turn to the fire on the way. It can be turned round at any point without a jump, because all of this is eased. */
  function walkView(dt, calm) {
    const back = st.goal !== st.spot, p = walkP = calm ? (back || st.p <= 0 ? 0 : 1) : clamp(st.p, 0, 1), a = VIEW.middle, b = VIEW[st.spot] || VIEW.fire,      // without motion a walk is a cut: he sees the place he is going to at once
      on = st.goal !== 'middle' && back, q = calm || dt === 0 ? 1 : 1 - Math.exp(-11 * dt);
    if (yEnd === null) { yFirst = true; yMid = yMidTo = 0; yEnd = turnTo(0, b.yaw); spotWas = st.spot; inward = back ? 1 : 0; thru = 0; }
    if (spotWas !== st.spot) { spotWas = st.spot; yEnd = turnTo(yMid, b.yaw); if (Math.abs(Math.abs(yEnd - yMid) - 180) < 1) yEnd = yMid - 180; thruIn = thru > 0.4 ? 1 : 0; inward = 0; }
    if (on) { const g = turnTo(yEnd, (VIEW[st.goal] || a).yaw), half = (yEnd + g) / 2; yMidTo = Math.abs(g - yEnd) > 170 ? Math.round(yEnd / 360) * 360 : half; } else if (back) yMidTo = Math.abs(yEnd % 360) === 180 ? yEnd + (yMid > yEnd ? 180 : -180) : Math.round(yEnd / 360) * 360;
    if (p <= 0 && !on && st.goal === 'middle') { const n = Math.round(yMid / 360) * 360; yMid -= n; yMidTo = 0; yEnd = turnTo(0, b.yaw); }
    yMid += (yMidTo - yMid) * q; inward += ((back ? 1 : 0) - inward) * q; thru += ((on ? 1 : p >= 1 ? 0 : thruIn) - thru) * q; if (p >= 1) thruIn = 0;
    const hs = Math.abs(yEnd - yMid) > 120 ? 1.08 : 1.25, out = smooth(p * hs), home = smooth(1 - hs * (1 - p)), fast = p * (2 - p), turn = lerp(lerp(out, home, inward), fast, thru), k = lerp(smooth(p), fast, thru), arc = Math.sin(Math.PI * p), o = viewO; o.at = o.at || [0, 0, 0];
    { const lim = calm || dt === 0 || yFirst ? 99 : 6 * dt; let far = 0; for (let i = 0; i < 3; i++) { tmp[i] = lerp(a.at[i], b.at[i], k) - o.at[i]; far += tmp[i] * tmp[i]; } far = Math.sqrt(far); const m = far > lim ? lim / far : 1; for (let i = 0; i < 3; i++) o.at[i] += tmp[i] * m; yFirst = false; } { const y = lerp(yMid, yEnd, turn), n = Math.round((y - yawIs) / 360) * 360; yawIs += n; yawIs = calm || dt === 0 ? y : yawIs + clamp(y - yawIs, -840 * dt, 840 * dt); o.yaw = yawIs; } o.pitch = lerp(a.pitch, b.pitch, turn) - arc * 4.5; o.lens = lerp(a.lens || 58, b.lens || 58, turn); o.roll = arc * (yEnd > yMid ? 1 : -1) * Math.min(1, Math.abs(yEnd - yMid) / 90) * lerp(1, -1, inward) * 2.4; return o;
  }
  let thruIn = 0, yawIs = 0, yFirst = true, walkP = 0;

  /* the light for one place. The same scene is drawn by six cameras, each with its own lamps and its own piece of moon shadow */
  const IN = [], OUT = [], IN2 = [], IN3 = [];
  let skyAt = null;
  function dress(where) {
    if (where === 'cabin') { const L = IN3; L.length = 0; L.push(it.hearth, it.eyeL); if (it.lampL.l > 0.01) L.push(it.lampL); else if (it.tabL.l > 0) L.push(it.tabL); }
    const out = where === 'pond' || where === 'path' || where === 'roof', c = CAMS[where], sh = S.moon.shadow, m = c ? c.moon : CAMS.cabin.moon, d = cur.dawn, sm = cur.storm; sh.at = m.at; sh.size = m.size;
    if (where === 'lab') { IN2.length = 0; IN2.push(it.labL); S.lights = IN2; } else if (out) { OUT.length = 0; { const l = where === 'path' ? it.beamL : it.headL; if (l.l > 0) OUT.push(l); if (where === 'path') OUT.push(it.porchL); } if (where === 'roof') OUT.push(it.chimneyL); S.lights = OUT; } else if (where === 'cabin') S.lights = IN3; else { IN.length = 0; IN.push(it.hearth, it.spill); if (it.lampL.l > 0.01) IN.push(it.lampL); else if (it.headL.l > 0 && !(rise > 0) && set.figs.resurfacer.place === 'chimney') IN.push(it.headL); else if (it.beamL.l > 0 && cur.crack + cur.door > 0.02 && !(rise > 0)) IN.push(it.beamL); else if (it.tabL.l > 0) IN.push(it.tabL); S.lights = IN; }
    const dk = where === 'main' && set.at === 'door' ? 2.2 : 1, am = where === 'lab' ? 0.004 : out ? 0.006 : 0.0055 * (0.5 + 0.5 * cur.fire); S.ambient.up = am * dk + d * d * 0.09 + cur.lamp * 0.02; S.ambient.down = am * 0.45 * dk + d * d * 0.04 + cur.lamp * 0.014; S.ambient.warm = out ? d * 0.4 : 0.15 + 0.5 * cur.lamp;
    /* from inside it's too dark to see out without the flashlight. The five cameras still see by the little light there is */
    { const k = where === 'main' ? lerp(0.14, 1, d) : 1, q = S.sky; if (skyAt) { q.top = skyAt[0] * k; q.low = skyAt[1] * k; q.stars = skyAt[2] * k; q.moon.light = skyAt[3] * (k < 1 ? k * k : 1); } }
    S.moon.power = lerp(out ? 0.3 : where === 'main' ? 0.035 : 0.4, 1.1, d) * (1 - 0.55 * sm * (1 - d)); S.moon.warm = d * 0.62; S.spot.shadow = true;
  }

  /** step(dt): once a frame, before draw */
  set.step = function (dt) {
    if (!S) return set; const calm = !V6.motion; T0 += calm ? 0 : dt;
    for (const k in RATE) { if (st[k] === null) continue; const v = +st[k]; cur[k] = calm || dt === 0 ? v : Math.abs(v - cur[k]) < 0.002 ? v : cur[k] + (v - cur[k]) * (1 - Math.exp(-RATE[k] * dt)); }
    const up = st.tablet ? 1 : 0; rise = calm ? up : up ? Math.min(1, rise + dt / 0.3) : Math.max(0, rise - dt / 0.22); jump = Math.max(0, jump - dt / 0.32); cur.dawn = st.dawn;
    for (const k in pulse) pulse[k] = calm ? 0 : Math.max(0, pulse[k] - dt / (k === 'kick' ? 0.55 : 0.42));
    const t = T0, V = walkView(dt, calm), at = st.p >= 1 ? st.spot : st.p <= 0 ? 'middle' : null, walking = st.p > 0 && st.p < 1 || st.goal !== (st.p >= 1 ? st.spot : 'middle');
    set.at = at; cam.at[0] = V.at[0]; cam.at[1] = V.at[1]; cam.at[2] = V.at[2]; cam.yaw = V.yaw; cam.pitch = V.pitch; cam.roll = V.roll; cam.lens = V.lens; cam.walk = walking && !calm ? 1 : 0;
    /* leaning in, looking through the crack, bracing against something. It fades with the first steps away, so it never jumps */
    const nr = smooth((walkP - 0.45) / 0.55), sp = st.spot, l = cur.lean * nr; for (const k of HOLDS) holdK(k, dt);
    if (sp === 'door') { const c = cur.crack * nr, h = held.door * nr; cam.lens -= 13 * c; cam.at[0] -= 1.1 * l + 0.62 * c + 0.96 * h; cam.at[2] -= 0.42 * c; cam.at[2] += 0.1 * l; cam.yaw += -5 * c - 34 * l; cam.roll += -11 * l - 3 * h; cam.pitch += 18.5 * h + 8 * l + 15.5 * c; cam.at[1] -= 0.06 * h + 0.04 * l; const ps = Math.max(cur.push, pulse.push) * h; if (ps > 0.02 && !calm) { cam.at[0] += 0.055 * ps * (0.5 + 0.5 * G.wave(t * 6, 3)); cam.roll += G.wave(t * 7, 4) * 1.8 * ps; } }
    if (sp === 'window') { const h = held.shutters * nr; cam.at[0] += 0.5 * l + 0.16 * h; cam.yaw -= 7 * l; const kn = Math.max(cur.knock, pulse.knock) * h; if (kn > 0.02 && !calm) { cam.at[0] -= 0.035 * kn; cam.roll += G.wave(t * 9, 5) * 1.6 * kn; } }
    if (sp === 'fire') { const h = held.bellows * nr; cam.at[2] -= 0.1 * l + 0.06 * h; cam.pitch += 13 * l; cam.at[1] -= 0.16 * l; }
    if (set.area) cam.pitch -= Math.max(0, 0.85 - (set.area.y + set.area.h) / H) * 30;                      // on a low screen the bar hides more of the floor: he looks down as much
    if (W < H) cam.pitch += 5 * (1 - smooth(walkP)); head(dt, calm, V.yaw, sp);
    cam.step(dt); cam.aim(W, H);
    room(dt, t, at); body(dt, t, at, walking); S.step(dt); for (const l of ALL()) if (!S.lights.includes(l)) l.step(S.t, calm ? 0 : dt); return set;
  };
  /* the head: in the middle the pointer turns it, about a quarter of a second behind the hand, as far as the door (the whole of it, and the gap at its foot) on
     one side and the window on the other, however wide the picture is. On a walk that turn goes over into the walk's own; at a place it is only a glance */
  let lkx = 0, lky = 0, lkvx = 0, lkvy = 0, turned = 0;
  const bend = x => { x = clamp(x / 0.94, -1, 1); return x * (0.8 + 0.2 * x * x); };
  function head(dt, calm, yaw, sp) {
    const lk = st.look, x = lk ? clamp(lk[0], -1, 1) : 0, y = lk ? clamp(lk[1], -1, 1) : 0, w = 13;
    if (calm || dt === 0) { lkx = x; lky = y; lkvx = lkvy = 0; } else for (let i = 0, n = Math.ceil(dt / 0.02), h = dt / n; i < n; i++) { lkvx += (w * w * (x - lkx) - 2 * w * lkvx) * h; lkx += lkvx * h; lkvy += (w * w * (y - lky) - 2 * w * lkvy) * h; lky += lkvy * h; }
    const free = 1 - rise * 0.86, ya = Math.abs(turnTo(0, yaw)), mid = (1 - clamp(ya / 90, 0, 1)) * (sp === 'fire' ? 1 - smooth(walkP * 1.3) : 1), half = Math.atan(Math.tan(Math.max(cam.lens / 2 / DEG, Math.atan(Math.tan(cam.wide / 2 / DEG) * H / W))) * W / H) * DEG;
    turned = bend(lkx) * clamp(91 - half, 46, 76) * free * mid; cam.yaw += turned + lkx * 5 * free * (1 - mid); cam.pitch -= lky * lerp(3, 8, mid) * free + Math.abs(turned) * 0.05;
  }
  const held = { door: 0, shutters: 0, bellows: 0 }, HOLDS = Object.keys(held); let ALLs = null; const ALL = () => ALLs || (ALLs = [it.hearth, it.spill, it.lampL, it.tabL, it.labL, it.chimneyL, it.beamL, it.headL, it.eyeL, it.porchL]);
  const holdK = (k, dt) => { const v = st.use === k ? 1 : 0; return (held[k] = !V6.motion ? v : (held[k] || 0) + (v - (held[k] || 0)) * (1 - Math.exp(-12 * dt))); };

  let pumpAt = 0;
  /** how high the flames stand for a fire of f. The tallest tip is at set.paleTop for a fire of set.PALE, under it whenever the fire is lower,
      and it grows and falls fastest round there, so that one look tells which it is */
  const FLAMES = [[0, 0.05], [0.28, 0.28], [0.45, 0], [0.6, 0.82], [1, 0.97]];
  function flames(f) { FLAMES[2][1] = (set.paleTop - it.fire.at[1]) / it.fire.h; let i = 1; while (i < 4 && f > FLAMES[i][0]) i++; const a = FLAMES[i - 1], b = FLAMES[i]; return lerp(a[1], b[1], clamp((f - a[0]) / (b[0] - a[0]), 0, 1)); }
  function room(dt, t, at) {
    if (st.use === 'bellows') pumpAt = V6.motion ? (pumpAt + dt * 1.15) % 1 : 0.4; else if (dt) pumpAt = 0;
    const f = cur.fire, s = cur.storm, d = cur.dawn, bel = st.use === 'bellows' ? 1 : 0, gust = s * Math.max(0, G.wave(t * 0.7, 21)), blow = (held.bellows || 0) * (0.5 + 0.5 * Math.sin(pumpAt * Math.PI * 2 - 1.2));
    /* fire: how high it stands says how long it lasts */
    const high = flames(f) * (1 - 0.12 * gust) + 0.2 * blow; it.fire.high = high; it.fire2.high = high * 0.92; it.fire3.high = f > 0.12 ? high * 0.86 : 0; it.fire.wild = 0.35 + 0.7 * gust + 0.6 * blow; it.fire2.wild = 0.6 + gust; it.fire.bright = 0.92 + 0.14 * blow;
    it.hearth.power = (0.22 + 2.7 * Math.pow(f, 1.3)) * (1 + 0.5 * blow) * (1 - 0.35 * gust); it.hearth.at[1] = 0.3 + 0.3 * f; { /* the small light without a shadow: at the hearth it is what the slab throws back; anywhere else the lantern's own faint glow, near him, so that his hands can be seen */
      const sp = st.spot, wk = sp === 'fire' ? Math.max(held.bellows || 0, st.use === 'log' ? 1 : 0) : 0, tb = sp === 'fire' ? wk * 0.4 : smooth(walkP * 1.6 - 0.6), lp = it.spill, busy = Math.max(held.door || 0, held.shutters || 0), ya = cam.yaw / DEG, e = cam.at; lp.power = lerp(it.hearth.power * 0.2, (sp === 'fire' ? 0.16 : (sp === 'door' ? 0.05 : 0.014) + 0.13 * busy) * (st.lantern ? 1 : 0.5), tb); lp.reach = lerp(3.4, 1.9, tb);
      const rx = Math.cos(ya) * 0.34 - Math.sin(ya) * 0.1, rz = Math.sin(ya) * 0.34 + Math.cos(ya) * 0.1; lp.at[0] = lerp(0, e[0] + rx, tb); lp.at[1] = lerp(0.8, e[1] + 0.1, tb); lp.at[2] = lerp(-0.95, e[2] + rz, tb); lp.flick = lerp(0.34, 0.1, tb);
      if (cur.crack > 0.01 && sp === 'door') { const c = cur.crack * (0.4 + 0.6 * cur.beam); lp.power = lerp(lp.power, 0.55, c); lp.reach = lerp(lp.reach, 2.6, c); lp.at[0] = lerp(lp.at[0], -1.25, c); lp.at[1] = lerp(lp.at[1], 1.15, c); lp.at[2] = lerp(lp.at[2], 0.62, c); } }      // what falls back off the snow lights the whole inside of the open door, and the floor before it
     it.hearth.flick = 0.3 + 0.24 * s + 0.2 * (1 - f); it.bellows.glowing = 0.4 + 0.6 * f; it.logs.glowing = 0.35 + 0.6 * f + 0.3 * blow; it.coals.glowing = 0.55 + 0.4 * f + 0.4 * blow + G.wave(t * 1.3, 8) * 0.07; it.sparks.hide = !(bel || blow > 0.1 || sparkT > t); it.embers.hide = f < 0.06; it.chimneyL.on = 0.25 + 0.6 * f; it.smoke.hide = f < 0.1;
    it.flue.hide = cur.soot < 0.03; it.flue.n = Math.round(70 * cur.soot);
    /* door: the crack, somebody pushing, the feet in the light underneath. The handle never turns by itself */
    const ps = Math.max(cur.push, pulse.push), sh = ps * (G.wave(t * 13, 2) * 0.5 + 0.5) * (st.use === 'door' ? 1.1 : 1.8); it.door.rot[1] = -(44 * cur.crack + 112 * Math.max(cur.door, 0) * (1 - 0.3 * cur.crack) + sh) + (cur.crack > 0.03 ? G.wave(t * 0.8, 31) * 1.2 * (0.4 + s) : 0); it.latch.rot[0] = 30 * Math.min(1, cur.crack * 4 + cur.door * 6); it.latch.at[1] = 1.17 + 0.02 * Math.min(1, cur.crack * 4);
    const ft = cur.feet, fs = pulse.feet; it.gap.glow = 0.46 + 0.04 * ft * (1 - 0.45 * fs) + 0.3 * d; it.gap.hide = cur.crack > 0.3 || cur.door > 0.2; it.under.hide = it.gap.hide || ft < 0.05; it.under.fade = 0.5 * ft; it.under.glow = 0.3 * ft; it.foot1.hide = it.foot2.hide = ft < 0.4 || it.gap.hide; const sf = G.wave(t * 0.34, 41); it.foot1.at[2] = 0.17 + (sf > 0.35 ? 0.035 : 0) + 0.07 * fs; it.foot2.at[2] = -0.16 + (sf < -0.35 ? -0.045 : 0) + 0.04 * fs;
    /* shutters: two leaves; a knock drives them inwards */
    const kn = Math.max(cur.knock, pulse.knock) * (0.5 + 0.5 * G.wave(t * 17, 6)) * 5, open = 163 * (1 - cur.shutters), rattle = s * (0.5 + 0.5 * G.wave(t * 8, 9)) * 1.4 * cur.shutters; it.leafL.rot[1] = -(open + kn + rattle); it.leafR.rot[1] = open + kn * 0.8 + rattle;
    /* the metronome: swing is where its rod stands, -1 .. 1; null: it has stopped and leans to one side. The gauge is what is left in its spring; near the end it blinks */
    const sw = st.swing === null ? 1.08 : V6.motion ? st.swing : st.swing >= 0 ? 0.8 : -0.8; it.rod.rot[2] += (sw * 23 - it.rod.rot[2]) * (st.swing === null && V6.motion && dt ? Math.min(1, dt * 5) : 1); { const k = pulse.kick; it.metro.at[1] = set.metroAt[1] + 0.05 * k * Math.abs(Math.sin(t * 22)); it.metro.rot[2] = k * 8 * Math.sin(t * 26); }
    const wd = clamp(cur.wound, 0, 1), few = wd < 0.25 && V6.motion && (t % 0.5) < 0.2; it.fill.scale[1] = Math.max(0.004, set.motor.full * wd); it.fill.glowing = few ? 0.55 : 1; it.fill.hide = wd <= 0.002; if (st.wind) it.key.rot[0] = V6.motion ? it.key.rot[0] + dt * 420 : 45;
    { const r = ringing(), h = V6.motion && r ? Math.sin(t * 70) : r ? 0.6 : 0; it.hammer.rot[2] = h * 34; it.clock.at[1] = set.clockAt[1] + (r && V6.motion ? 0.007 * Math.abs(Math.sin(t * 47)) : 0); it.clock.rot[2] = r && V6.motion ? Math.sin(t * 61) * 1.6 : 0; }
    it.bulbs.glowing = cur.lamp; it.lampL.on = cur.lamp; it.lampL.power = 1.5; for (let i = 0; i < 5; i++) { const n = it.stars[i]; n.hide = i >= st.stars; n.rot[2] = G.wave(t * 0.4, 60 + i) * 5; n.rot[1] = G.wave(t * 0.23, 70 + i) * 26; }
    it.sitter.hide = !st.couch; it.blanket.hide = !!st.couch; it.stranger.hide = !st.stranger; it.peek.hide = !st.mask; { const f = it.face.rot, m = st.mask ? 1 : 0; f[0] = -4 * m; f[1] = 47 * m; f[2] = -13 * m; }
    loose(t, dt);
    /* weather: quiet snow, and from 5 on the storm */
    const calmS = 1 - s; it.snowR.n = Math.round(620 * calmS); it.snowL.n = Math.round(560 * calmS); it.snowT.n = Math.round(260 * calmS); for (const [n, c] of [[it.stormR, 2100], [it.stormL, 1700], [it.stormT, 800]]) { n.n = Math.round(c * s); n.hide = s < 0.01; }
    for (let i = 0; i < it.firs.length; i++) { const n = it.firs[i]; n.rot[2] = G.wave(t * (0.35 + 0.5 * s), i) * (0.7 + 3.2 * s) + 2.4 * s; n.rot[0] = G.wave(t * 0.4, i + 40) * (0.5 + 1.6 * s); }
    S.fog.level = lerp(lerp(0.13, 0.2, s), 0.5, d); S.fog.by = lerp(0.032, 0.075, s) * (1 - 0.4 * d); S.fog.from = lerp(7, 5, s); S.fog.ramp = S.sky.ramp = d > 0 ? 'dawn' : 'sky';
    const sky = S.sky; sky.top = lerp(lerp(0.13, 0.17, s), 0.42, d); sky.low = lerp(lerp(0.24, 0.23, s), 0.86, d); sky.stars = d > 0.3 ? 0 : 0.8 * (1 - s) * (1 - d * 3); sky.moon.light = lerp(1, 0.55, s); skyAt = [sky.top, sky.low, sky.stars, sky.moon.light]; sky.moon.to = [moonSky[0], lerp(moonSky[1], -0.25, clamp(d * 1.6, 0, 1)), moonSky[2]]; S.moon.to = d > 0 ? [lerp(moonTo[0], 0.8, d), lerp(moonTo[1], 0.31, d), lerp(moonTo[2], 0.46, d)] : moonTo;
    it.labLamp.rot[2] = Math.sin(t * 1.7) * 9; it.labLamp.rot[0] = Math.sin(t * 1.31 + 1) * 5; { const a = it.labLamp.rot[2] / DEG, b = it.labLamp.rot[0] / DEG; it.labL.at[0] = 0.25 + Math.sin(a) * 0.54; it.labL.at[1] = LAB + 2.8 - 0.56; it.labL.at[2] = 0.8 - Math.sin(b) * 0.54; } it.labL.on = G.wave(t * 1.1, 77) > 0.72 ? 0.25 + 0.6 * G.hash(Math.floor(t * 18), 7) : 1; it.straps.rot[2] = Math.sin(t * 1.2) * 1.5;
    lights(t);
  }
  /* the light a figure carries: the lamp of the brace, the headlights of the machine */
  function lights(t) {
    let L = it.headL; const a = set.figs.brace, b = set.figs.resurfacer; it.beamL.on = L.on = 0;
    if (b && !b.hide && b.place && b.place !== 'chimney') { const y = b.rot[1] / DEG; L.at[0] = b.at[0] + Math.sin(y) * 2.3; L.at[1] = b.at[1] + 0.8; L.at[2] = b.at[2] + Math.cos(y) * 2.3; L.power = 1.3; L.reach = 9; L.warm = 0.5; L.on = 1; }
    if (b && !b.hide && b.place === 'chimney') { L.at[0] = 0; L.at[1] = 0.86; L.at[2] = -2.05; L.power = 0.12; L.reach = 2.4; L.warm = 0.2; L.on = 1; }
    L = it.beamL; if (a && !a.hide && (a.place === 'path' || a.place === 'door' || a.place === 'face')) { const y = a.rot[1] / DEG; L.at[0] = a.at[0] + Math.sin(y) * 0.5; L.at[1] = a.at[1] + 1.8; L.at[2] = a.at[2] + Math.cos(y) * 0.5; L.power = 0.3 * (rise > 0 ? 1 : clamp(cur.beam + cur.dawn, 0.06, 1)); L.reach = 5; L.warm = 0.1; L.on = 1; }
  }

  let sparkT = 0;
  /** sparks(): a shower of them, when a log has landed (the log of `use: 'log'` does it by itself) */
  set.sparks = (secs) => { sparkT = T0 + (secs || 0.7); return set; };
  const view = (p, o) => { const m = cam.V; o = o || [0, 0, 0]; o[0] = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]; o[1] = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]; o[2] = m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]; return o; };
  const want = { L: { p: [0, 0, 0], r: [0, 0, 0], e: [0, 0, 0], s: 'grip' }, R: { p: [0, 0, 0], r: [0, 0, 0], e: [0, 0, 0], s: 'grip' } };
  const put3 = (o, a, b, c) => { o[0] = a; o[1] = b; o[2] = c; };
  function body(dt, t, at, walking) {
    const L = want.L, R = want.R, u = clamp(st.u, 0, 1), use = st.use, tab = rise > 0; let lampOn = false;
    put3(L.p, -0.34, -0.95, -0.3); put3(L.r, 0, 0, 0); put3(L.e, -0.42, -1.3, 0); L.s = 'grip'; put3(R.p, 0.34, -0.95, -0.3); put3(R.r, 0, 0, 0); put3(R.e, 0.42, -1.3, 0); R.s = 'grip'; hands.log.hide = true; hands.bellows.node.hide = true; it.flying.hide = true; it.bellows.hide = use === 'bellows';
    if (at === 'door' && use === 'door') { view([-2.365, 1.46 + G.wave(t * 5, 1) * 0.008 * cur.push, 0.21], L.p); put3(L.r, 82, 14, 0); put3(L.e, -0.34, -0.42, -0.12); L.s = 'flat'; view([-2.365, 1.27, -0.2], R.p); put3(R.r, 80, -12, 0); put3(R.e, 0.36, -0.46, -0.1); R.s = 'flat'; lampOn = false; }
    else if (at === 'door' && (cur.crack > 0.02 || st.crack > 0)) { const a = it.door.rot[1] / DEG; view([-2.47 - Math.sin(a) * 0.86 + Math.cos(a) * 0.1, 1.02, 0.485 - Math.cos(a) * 0.86 - Math.sin(a) * -0.1], L.p); L.p[1] -= 0.005; put3(L.r, 0, -90, -90); put3(L.e, -0.3, -0.6, -0.1); }
    if (use === 'shutters') { const g = (leaf, s, o) => { const a = leaf.rot[1] / DEG, z = -s * 0.575, x = -0.085; return view([leaf.at[0] + Math.cos(a) * x + Math.sin(a) * z, 1.48, leaf.at[2] - Math.sin(a) * x + Math.cos(a) * z], o); }; g(it.leafL, -1, L.p); g(it.leafR, 1, R.p); L.p[0] -= 0.045; R.p[0] += 0.045; L.p[2] += 0.03; R.p[2] += 0.03; put3(L.r, 0, -70, -90); put3(R.r, 0, 70, 90); put3(L.e, -0.36, -0.5, -0.1); put3(R.e, 0.36, -0.5, -0.1); lampOn = false; }
    if (use === 'log') {                          // out of the basket, across, in
      const a = smooth(span(u, 0, 0.26)), b = smooth(span(u, 0.32, 0.74)), c = smooth(span(u, 0.8, 1)), x = lerp(0.5, 0, a), y = lerp(-0.56, -0.235, a) + 0.02 * b - 0.55 * c, z = lerp(-0.42, -0.5, a) - 0.3 * b + 0.25 * c; if (u < 0.78) { hands.log.hide = false; put3(hands.log.at, x, y, z); put3(hands.log.rot, 0, lerp(-24, 4, a), lerp(-18, 3, a)); }
      put3(L.p, x - 0.16, y + 0.045, z + 0.075); put3(R.p, x + 0.17, y + 0.05, z + 0.08); put3(L.r, -8, -12, 8); put3(R.r, -8, 12, -8); put3(L.e, -0.34, -0.62, 0); put3(R.e, 0.36, -0.62, 0); lampOn = false;
      if (u >= 0.78 && u < 1) { const k = span(u, 0.78, 0.93), q = it.flying; q.hide = false; const s = cam.from(0, -0.22, 0.82, tmp); q.at[0] = lerp(s[0], 0.03, k); q.at[1] = lerp(s[1], 0.34, k * k); q.at[2] = lerp(s[2], -2.06, k); q.rot[1] = 14 * k; q.rot[2] = 12 * Math.sin(k * 3); if (k >= 1 && !thrown) { thrown = true; set.sparks(0.8); if (set.onlog) set.onlog(); } } else thrown = u >= 1 ? thrown : false;
    }
    if (use === 'bellows') {
      const p = 0.5 - 0.5 * Math.cos(pumpAt * Math.PI * 2), a = 3 + 15 * p, b = hands.bellows; b.node.hide = false; put3(b.node.at, 0, -0.225, -0.8); put3(b.node.rot, -2, 0, 24); b.a.rot[1] = -a; b.b.rot[1] = a; const s = Math.sin(a / DEG); b.skin.scale = [Math.max(0.03, s * 0.42), 1, 1]; b.skin.at[2] = -0.1;
      for (const [w, sd] of [[L, -1], [R, 1]]) { const x = sd * (0.03 + s * 0.35), z = 0.33, n = b.node.rot, cz = Math.cos(n[2] / DEG), sz = Math.sin(n[2] / DEG), cx = Math.cos(n[0] / DEG), sx = Math.sin(n[0] / DEG), cy = Math.cos(n[1] / DEG), sy = Math.sin(n[1] / DEG), X = x * cz, Y0 = x * sz, Y = Y0 * cx - z * sx, Z = Y0 * sx + z * cx; put3(w.p, b.node.at[0] + X * cy + Z * sy, b.node.at[1] + Y + sd * 0.02, b.node.at[2] - X * sy + Z * cy); }
      put3(L.r, 0, -8, 112); put3(R.r, 0, 8, -66); put3(L.e, -0.36, -0.55, 0.1); put3(R.e, 0.42, -0.42, 0.12); lampOn = false;
    }
    if (tab) { const B_ = tabletAt(); const y = B_.y - B_.h * 0.14, z = B_.z - 0.14 * B_.h * Math.sin(B_.tilt / DEG) + 0.012; put3(L.p, B_.x0, y, z); put3(R.p, B_.x1, y, z); put3(L.r, B_.tilt, 0, 0); put3(R.r, B_.tilt, 0, 0); put3(L.e, B_.x0 - 0.16, y - 0.5, -0.12); put3(R.e, B_.x1 + 0.16, y - 0.5, -0.12); L.s = R.s = 'hold'; }
    /* no hands in the picture, but for the wood. What they would hold works by itself */
    if (use !== 'log') { put3(L.p, -0.34, -0.95, -0.3); put3(R.p, 0.34, -0.95, -0.3); } lampOn = false;
    for (const k of ['L', 'R']) { const h = hands[k], w = want[k], low = w.p[1] < -0.9; if (!low && h.p[1] < -0.8 && !tab) put3(h.p, w.p[0] * 1.2, w.p[1] - 0.5, w.p[2] + 0.12), put3(h.e, w.e[0], w.e[1] - 0.4, w.e[2]); const q = !V6.motion || dt === 0 || tab ? 1 : 1 - Math.exp(-(low ? 9 : 17) * dt); for (let i = 0; i < 3; i++) { h.p[i] += (w.p[i] - h.p[i]) * q; h.e[i] += (w.e[i] - h.e[i]) * q; h.r[i] = w.s === h.shape && !low ? h.r[i] + (w.r[i] - h.r[i]) * q : low ? h.r[i] : w.r[i]; } if (!low) h.shape = w.s; poseHand(h); }

    /* the flashlight: only its light is seen. It comes from a little under the eyes and follows the pointer, so the shadows on the wall move with it */
    const l = hands.lamp, c = at === 'door' ? cur.crack : 0, by = walking && V6.motion ? 1 : 0, q = !V6.motion || dt === 0 ? 1 : 1 - Math.exp(-12 * dt); swingL += ((by ? Math.sin(t * 6.04) * 0.02 : 0) - swingL) * Math.min(1, dt * 8 + (dt ? 0 : 1));
    const cw = at === 'window' ? cur.beam : 0, hh = 0.52 * Math.tan(cam.fov / 2 / DEG), lx = lerp(lerp(Math.min(0.31, hh * W / H * 0.7), 0.03, c), 0.2, cw) + lkx * 0.2 + swingL, foot = set.area ? hh * (1 - 2 * (set.area.y + set.area.h + 6) / H) + 0.062 : -9, ly = (lampOn ? lerp(lerp(Math.max(-Math.max(0.235, hh * 0.62), Math.min(-0.12, foot)), -0.29, c), -0.215, cw) - lky * 0.09 : -0.78) + (by ? Math.abs(Math.sin(t * 6.04)) * -0.012 : 0), lz = lerp(lerp(-0.52, -0.62, c), -0.66, cw); l.p[0] += (lx - l.p[0]) * q; l.p[1] += (ly - l.p[1]) * q; l.p[2] += (lz - l.p[2]) * q; l.node.hide = true; put3(l.node.at, l.p[0], l.p[1], l.p[2]); l.node.rot[1] = lerp(14, 4, c) - lkx * 14; l.node.rot[2] = swingL * 240; l.node.rot[0] = 4 + lky * 6;
    if (!l.node.hide && hands.R.p[1] < -0.8) { const h = hands.R; h.lamp = true; put3(h.p, l.p[0] + 0.012, l.p[1] - 0.02, l.p[2] + 0.185); put3(h.r, 0, 6, 86); h.shape = 'grip'; put3(h.e, l.p[0] + 0.16, l.p[1] - 0.42, 0.06); poseHand(h); put3(h.p, h.side * 0.34, -0.95, -0.3); }
    const spot = S.spot, on = cur.beam * (V6.motion ? 0.94 + 0.06 * G.wave(t * 8, 15) : 1) * blink; spot.on = on; l.lens.glowing = on; { const w = V6.motion ? G.wave(t * 3.1, 17) * 0.09 : 0; l.vent.glowing = 0.62 + w + 0.8 * on; l.flame.glowing = 0.8 + w + 0.2 * on; l.flame.scale = [1, 0.8 + 0.5 * on + w, 1]; } l.body.glowing = 0.74 + 0.26 * (1 - smooth(st.p * 1.5)) + 0.12 * on; hands.R.grip.glowing = hands.R.arm.glowing = hands.R.p[1] < -0.8 && !l.node.hide ? l.body.glowing : 0; const P = VIEW[at] || VIEW.middle, far = at === 'door' && c > 0.3 ? 9 : at === 'window' ? 4 : 2.2; const bk = set.figs.backup, br = set.figs.brace, out = at === 'window' && bk && !bk.hide && bk.place && bk.place !== 'glass' && bk.place !== 'couch' ? bk : at === 'door' && br && !br.hide && (br.place === 'path' || br.place === 'face') ? br : null; spot.power = at === 'door' ? lerp(1.2, 15, c * c) : at === 'window' ? (bk && !bk.hide && bk.place === 'glass' ? 1.6 : 5.5) : 5; spot.reach = at === 'door' || at === 'window' ? 26 : 16; spot.cone = at === 'door' ? 13 + 11 * c : 16;
    cam.from(0.14 + lkx * 0.1, -0.2, 0.3, spot.at); if (at && P.aim && !lkOn()) { put3(tmp, P.aim[0], P.aim[1], P.aim[2]); if (out && out.place === 'face') { out.where('head', FACE, tmp); spot.cone = 15; } else if (out) put3(tmp, out.at[0], out.at[1] + 1.1, out.at[2]); else if (at === 'window') put3(tmp, 9, 0.2, 0.5); else if (c > 0.05) put3(tmp, -9, 0.9, pathZ(-9) * 0.4 - 0.1); } else { cam.dir(tmp2); const h = Math.tan(cam.fov / 2 / DEG), rx = lkx * h * W / H * 0.75, uy = -lky * h * 0.75; cam.from(rx * far, uy * far, far, tmp); } spot.dir[0] = tmp[0] - spot.at[0]; spot.dir[1] = tmp[1] - spot.at[1]; spot.dir[2] = tmp[2] - spot.at[2];
    if (at === 'window' && spot.dir[0] > 0.5 && spot.at[0] < 2.72) { const k2 = (2.72 - spot.at[0]) / spot.dir[0]; for (let i = 0; i < 3; i++) spot.at[i] += spot.dir[i] * k2; const d = Math.hypot(tmp[0] - spot.at[0], tmp[1] - spot.at[1], tmp[2] - spot.at[2]); spot.cone = out ? clamp(Math.atan(1.05 / d) * DEG + 3, 14, 36) : 20; spot.core = spot.cone * 0.4; } else spot.core = 6;      // it shines from the pane on: what is lit is outside, and not the frost and the frame
    if (out && c + cur.beam > 0.5) { const d2 = (tmp[0] - spot.at[0]) ** 2 + (tmp[1] - spot.at[1]) ** 2 + (tmp[2] - spot.at[2]) ** 2; spot.power = Math.min(spot.power, (at === 'door' ? 0.3 : 0.27) * (d2 + 0.35)); }      // no more than makes a white thing pale: a face in the beam has to be read

    /* the tablet comes up out of his lap */
    const G2 = it.slab, GL = it.glassy; G2.hide = GL.hide = !tab; if (tab) { const B_ = tabletAt(); put3(G2.at, B_.x, B_.y, B_.z); G2.scale = [B_.w, B_.h, 1]; G2.rot[0] = B_.tilt; const s = Math.sin(B_.tilt / DEG), k = Math.cos(B_.tilt / DEG); put3(GL.at, B_.sx, B_.y + (B_.sy * k - 0.012 * s), B_.z + (B_.sy * s + 0.012 * k)); GL.scale = [B_.sw, B_.sh, 1]; GL.rot[0] = B_.tilt; G2.glow = 0.42 * (1 - rise); G2.shade = 1 - 0.82 * cur.lamp; }      // on its way up it lies in the dark: its rim shows a little, so it is a thing and not a hole
    it.tabL.on = rise > 0.25 && !st.dead ? 1 : 0; cam.from(0, -0.06, 0.24, it.tabL.at);
    /* his breath, where it is cold (not while the lamp is lit: there its dots would show) */
    const cold = tab ? 0 : at === 'door' ? 0.55 + 0.45 * Math.max(cur.crack, cur.door) : at === 'window' ? 0.5 : 0; breathK += ((use || walking ? 0 : cold) - breathK) * (dt ? Math.min(1, dt * (use || walking ? 7 : 2)) : 1); it.puffs.forEach((n, i) => { const p = ((t + 0.5) / 3.9 % 1) * 3.4 - i * 0.2; n.hide = breathK < 0.05 || p <= 0.02 || p >= 1; if (n.hide) return; put3(n.at, -0.02 + (i - 1) * 0.03 + p * (i - 1) * 0.05, -0.24 + p * 0.15 + i * 0.014, -0.36 - p * 0.16); const big = breathK * (1 - cur.beam) * (1 - cur.lamp), k = (0.035 + 0.14 * Math.sqrt(p)) * (1 - i * 0.18) * Math.min(1, big * 2.2); n.scale = [k * 1.2, k * 0.9, k]; n.rot[1] = i * 80 + p * 40; n.hide = big < 0.1; n.fade = 0.25 * (1 - p); n.glow = 0.05; });      // it comes up from under his chin, gets larger and thinner, and is gone in a second; every fourth pixel at most
    /* and one that is not his: it comes over his shoulder from behind */
    it.other.forEach((n, i) => { const b = cur.breath, go = othK = i ? othK : b > 0.02 ? Math.min(1, othK + dt / 1.7) : 0, q = go * 1.35 - i * 0.12; n.hide = b < 0.02 || q <= 0 || q >= 1; if (n.hide) return; put3(n.at, -0.4 + q * 0.3 + i * 0.03, -0.03 - q * 0.05 + i * 0.02, -0.3 - q * 0.2); const k = (0.06 + 0.17 * q) * (1 - i * 0.14); n.scale = [k * 1.3, k * 0.8, k]; n.rot[1] = i * 70 + q * 50; n.fade = 0.4 * Math.sin(Math.PI * Math.pow(q, 0.55)); n.glow = 0.24; });
    /* the whole of him: for his shadow, and for the Cabin camera */
    const ya = cam.yaw / DEG, back = at === 'fire' ? 0.2 : 0.13; legs.at[0] = cam.at[0] - Math.sin(ya) * back; legs.at[2] = cam.at[2] + Math.cos(ya) * back; legs.at[1] = 0; legs.rot[1] = 180 - cam.yaw; const pose = walking ? 'walk' : tab ? 'tablet' : at === 'fire' ? 'kneel' : use ? 'use' : 'stand'; if (legs.name !== pose) { if (pose === 'walk' && V6.motion) legs.play('walk'); else legs.to(pose === 'walk' ? 'stand' : pose, 0.25); }
  }
  const tmp = [0, 0, 0], tmp2 = [0, 0, 0], lkOn = () => !!st.look; let swingL = 0, breathK = 0, othK = 0, thrown = false;
  /* ================================================================ where a figure stands
     where(figure, place, u) -> { at, rot, scale, pose, seen: the cameras that have it in view, eye: seen from the window or the door } */
  const to2 = (at, x, z) => G.facing(at, [x, 0, z]), on = (x, z, up) => [x, ground(x, z) + (up || 0), z];
  const SPOT = {
    backup: {
      net: () => { const at = [set.net[0] - 0.42, POND.y, set.net[1] - 0.05]; return { at, rot: [0, to2(at, 2.5, 0), 0], pose: 'net', seen: ['pond'] }; },
      ice: () => { const at = [8.5, POND.y, -1.35]; return { at, rot: [0, to2(at, 2.5, 0) - 6, 0], pose: 'ice', seen: ['pond'] }; },
      shore: () => { const at = on(4.3, 0.36, -0.06); return { at, rot: [0, to2(at, 2.5, 0.1), 0], pose: 'path', seen: ['pond'] }; },
      glass: () => ({ at: [2.98, 0.02, 0.05], rot: [0, -90, 0], pose: 'glass', seen: ['cabin'] }),
      edge: () => ({ at: [3.06, 0.14, 0.85], rot: [0, -90, 0], pose: 'peek', seen: [] }),
      couch: () => ({ at: [-1.5, 0, 1.06], rot: [0, 168, 0], pose: 'couch', seen: ['cabin'] }),
      asleep: () => ({ at: [1.34, 0, -1.06], rot: [0, -30, 0], pose: 'asleep', seen: ['cabin'] })
    },
    brace: {
      stand: () => { const at = [set.stand[0], LAB + 0.05, set.stand[1] + 0.12]; return { at, rot: [0, to2(at, CAMS.lab.at[0], CAMS.lab.at[2]) + 16, 0], pose: 'lab', seen: ['lab'] }; },
      lab: () => { const at = [-0.75, LAB, 0.5]; return { at, rot: [0, to2(at, CAMS.lab.at[0], CAMS.lab.at[2]), 0], pose: 'stand', seen: ['lab'] }; },
      door: () => ({ at: [-3.3, -0.03, 0.04], rot: [0, 90, 0], scale: 1.12, pose: 'door', seen: ['path'] }),
      face: () => ({ at: [-3.02, -0.03, -0.32], rot: [0, 90, 0], pose: 'face', seen: [] })                    // right behind the crack, with its face in it
    },
    /* the Case: shut on the table; 'out' (u 0 .. 1) it opens, stands up on the table, and pulls itself up into the rafters; then the five places it hides at */
    case: {
      shut: () => ({ at: set.caseAt.slice(), rot: [0, 0, 0], pose: 'shut', seen: ['cabin'] }),
      out: u => { const k = u === undefined ? 1 : clamp(u, 0, 1), c = set.caseAt, up = smooth(span(k, 0.72, 1)); return { at: [lerp(c[0], 0, smooth(span(k, 0.36, 0.6))), c[1] + 0.42 * up, c[2] - 0.06], rot: [0, 0, 0], pose: k < 0.12 ? 'ajar' : k < 0.38 ? 'open' : k < 0.66 ? 'stand' : 'climb', seen: ['cabin'] }; },
      cabin: () => ({ at: [0, 2.44, 1.15], rot: [0, 0, 13], pose: 'beam', seen: ['cabin'] }),
      /* the other four: on end, its lid a hand wide open and turned to the camera, before something pale. A black thing with a row of teeth down its front is all there is to see of it from
         up there, so nothing may stand before that, and the picture has to be light behind it. (Behind the net, behind the stand, and up in the fir nobody found it) */
      lab: () => ({ at: [1.75, LAB, 1.0], rot: [0, -78, 0], pose: 'rear', seen: ['lab'] }),
      path: () => ({ at: [-3.4, -0.05, -1.0], rot: [0, -70, 0], scale: 1.4, pose: 'rear', seen: ['path'] }),
      roof: () => ({ at: [2.35, 3.15, -2.2], rot: [0, 170, 0], pose: 'rear', seen: ['roof'] }),
      pond: () => ({ at: [5.4, POND.y, 2.2], rot: [0, -24, 0], scale: 1.3, pose: 'rear', seen: ['pond'] })
    },
    resurfacer: {
      rink: u => { const a = (u || 0) * Math.PI * 2, x = 15.6 + Math.cos(a) * 5.3, z = -0.2 + Math.sin(a) * 5, dx = -Math.sin(a) * 5.3, dz = Math.cos(a) * 5; return { at: [x, POND.y, z], rot: [0, Math.atan2(dx, dz) * DEG, 0], pose: 'rink', seen: ['pond'] }; },
      roof: u => { const k = u === undefined ? 1 : u, z = lerp(-0.5, -1.2, k); return { at: [lerp(2, 1.5, k), 4.36 + z * 0.554, z], rot: [29, 215, 0], scale: 0.66, pose: 'roof', seen: ['roof'] }; },
      chimney: u => { const k = u === undefined ? 1 : u; return { at: [0, lerp(1.25, 0.1, k), -2.2], rot: [0, 0, 0], scale: 0.62, pose: k < 0.85 ? 'lintel' : 'chimney', seen: [] }; }
    }
  };
  /* the names the rules use. path: u 0 .. 1 from up between the firs to a few steps before the door */
  SPOT.backup.snow = SPOT.backup.shore; SPOT.brace.floor = SPOT.brace.lab; { const c = SPOT.case; c.table = c.shut; c.open = () => Object.assign(c.shut(), { pose: 'open' }); c.beam = c.cabin; c.tree = c.path; c.chimney = c.roof; c.net = c.pond; }
  /* it stops well before the door, to the left of its light: on the Path camera 'nearly there' has to look different from 'it's at the door', which is a black shape in the lit frame */
  SPOT.brace.path = u => { const k = u === undefined ? 0.5 : clamp(u, 0, 1), x = lerp(-8.8, -6, k), z = pathZ(x) - 0.55 * smooth(k), at = on(x, z); return { at, rot: [0, to2(at, x + 3, z * 0.4), 0], pose: 'path', seen: ['path'] }; };
  /* after a loss: whoever it was stands by what is left of the fire. On a tall screen nearer to the middle, where it can be seen */
  { const by = (x, z, r, pose) => () => { const t = W < H, a = [t ? Math.min(x, 0.54) : x, 0, t ? z - 0.2 : z]; return { at: a, rot: [0, to2(a, 0, 0.5) + r, 0], pose, seen: [] }; };
    SPOT.backup.after = by(0.86, -1.05, 6, 'stand'); SPOT.brace.after = () => Object.assign(by(1, -1.32, -8, 'stand')(), { scale: 0.88 }); SPOT.case.after = by(0.66, -1.35, 10, 'stand'); SPOT.resurfacer.after = () => SPOT.resurfacer.chimney(1); }
  set.spots = () => { const o = {}; for (const k in SPOT) o[k] = Object.keys(SPOT[k]); return o; };
  set.where = function (id, place, u) { const f = SPOT[id] && SPOT[id][place]; if (!f) { console.warn('night-set: no place called ' + place + ' for ' + id); return null; } const o = f(u); if (o.scale === undefined) o.scale = 1; return o; };
  /** fig(id): the model that walks in this scene. Made once; a plain shape while the figure's own file is not there */
  set.fig = function (id) { if (set.figs[id]) return set.figs[id]; const m = N.figures && N.figures.get(id) ? N.figures.make(id) : dummyOf(id); m.hide = true; m.place = null; set.figs[id] = S.add(m); return m; };
  /** put(id, place or null, { u, pose, secs, still }): stands it there, in its pose. null takes it away. Gives the model back */
  set.put = function (id, place, o) {
    const m = set.fig(id); o = o || {}; if (!place) { m.hide = true; m.place = null; return m; } const w = set.where(id, place, o.u); if (!w) return m; const was = m.place; m.hide = false; m.place = place;
    m.at[0] = w.at[0]; m.at[1] = w.at[1]; m.at[2] = w.at[2]; m.rot[0] = w.rot[0]; m.rot[1] = w.rot[1]; m.rot[2] = w.rot[2]; m.scale = w.scale;
    const pose = o.pose || w.pose; if (!m.stand && pose && m.name !== pose) { if (m.clips[pose]) m.play(pose); else if (m.poses[pose]) { if (was === place && o.secs !== 0) m.to(pose, o.secs || 0.5); else m.set(pose); } } return m;
  };
  /** follow(S): the whole room as night-rules.js has it (N.S): where he is, his hands, the clock, the fire, the pendulum and its spring, the tablet, the
      storm, the small things, and all four where they stand. Once a frame before step. Whatever you set with state() afterwards wins */
  const fo = {}, gone = { brace: 0 }, cu = { u: 0 };
  set.follow = function (R) {
    const y = R.you, tb = R.tablet, b = R.backup, k = R.brace, c = R.case, r = R.resurfacer, h = y.hold, wind = h === 'wind', f = h === 'door' ? k : h === 'shutters' ? b : h === 'bellows' ? r : null, o = fo; o.spot = y.spot; o.p = y.p; o.goal = y.goal; o.use = wind ? null : h; o.u = h === 'log' ? y.done : f && f.need ? clamp(f.held / f.need, 0, 1) : 0; o.wind = wind ? 1 : 0;
    o.beam = y.beam && !h && !tb.want ? 1 : 0; o.crack = y.open; o.shutters = h === 'shutters' ? 1 : 0; o.fire = R.fire; o.swing = R.wound <= 0 ? null : R.swing; o.wound = R.wound; o.tablet = tb.want ? 1 : 0; o.cam = tb.cam; o.charge = tb.charge; o.dead = tb.black; o.storm = R.storm; o.hour = R.clock ? R.clock.h : R.lesson ? -1 : R.hour; if (R.clock) o.clock = R.clock.face; o.lamp = R.lesson && R.lesson.id !== 'end' ? 1 : 0;
    o.feet = k.place === 'door' ? 1 : 0; o.soot = r.there ? 1 : r.place === 'roof' ? 0.18 : 0; o.couch = R.scare === 'couch'; o.mask = R.scare === 'mask'; o.stranger = R.scare === 'extra'; o.breath = R.scare === 'breath' ? 1 : 0; set.state(o);
    if (!k.isLit) gone.brace = k.place === 'path' && k.wait > -1 ? k.since / Math.max(0.01, k.since + Math.max(0, k.wait)) : 0; const back = b.isLit ? (b.lit > 0.74 ? 'back' : 'lit') : null, rec = k.isLit && k.place === 'path' ? (k.lit < 0.42 ? 'seen' : 'recoil') : null;
    stand('backup', b.place, back); stand('brace', k.place === 'door' && y.spot === 'door' ? 'face' : k.place, rec, gone.brace); stand('resurfacer', r.place, null, r.place === 'rink' ? (T0 / 21) % 1 : r.there ? smooth(r.since / 1.4) : 1);
    caseOut = c.place === 'loose'; cu.u = c.out; if (!caseOut) set.put('case', 'shut'); else set.put('case', c.out < 1 ? 'out' : c.hide, cu); going(); return set;
  };
  /* how one goes that he can see: the machine pulls itself back up the chimney; and when the light has sent one away, the light dies for a moment, and
     when it is back nobody is there. Without motion they are just gone */
  const leave = { id: null, at: 0, place: null, pose: null }, goes = { u: 1, pose: 'recoil', secs: 0.34 }; let blink = 1;
  function going() {
    blink = 1; if (!leave.id) return; const u = T0 - leave.at, m = set.figs[leave.id]; if (!V6.motion || u < 0 || u > 0.55 || !m) { leave.id = null; return; }
    if (leave.id === 'resurfacer') { set.put('resurfacer', 'chimney', goes); m.at[1] += Math.pow(u / 0.55, 2.2) * 2.4; return; }
    if (leave.id === 'backup') { if (u < 0.36) { set.put('backup', leave.place, leave); const k = u / 0.36, y = m.rot[1] / DEG; m.at[0] -= Math.sin(y) * 1.5 * k; m.at[2] -= Math.cos(y) * 1.5 * k; m.at[1] += 0.05 * Math.abs(Math.sin(k * 9.4)) - 0.04 * k; } blink = u < 0.17 ? 1 : u < 0.21 ? 0.3 : u < 0.25 ? 0.9 : u < 0.42 ? 0 : u < 0.47 ? 0.7 : u < 0.5 ? 0.2 : 1; return; }      // backwards, with its face to the window all the way
    if (u < 0.09) set.put(leave.id, leave.place, leave); blink = u < 0.04 ? 0.4 : u < 0.3 ? 0 : u < 0.35 ? 0.7 : u < 0.41 ? 0.15 : 1;
  }
  const stands = { u: 0, pose: null };
  function stand(id, place, pose, u) { stands.u = u; stands.pose = pose || null; const m = set.put(id, place, stands); const lit = clamp(cur.beam + cur.dawn, 0, 1); if (id === 'brace') m.shade = place === 'path' ? lerp(rise > 0 ? 0.35 : 0.08, 0.35, lit) : place === 'face' || place === 'door' ? lerp(0.1, 1, lit) : 1; else if (id === 'backup') m.shade = place === 'snow' ? lerp(0.1, 1.4, lit) : place === 'glass' ? lerp(0.16, 1, lit) : 1; }      // on the path it is a dark thing on pale snow, from the door and from the camera. The Backup on the snow has black firs behind it: the moon gets on its mask and its shoulders until the lantern does

  /* the Case on the table: a kick from inside lifts it, and the metronome beside it jumps; when it has gone there is a pale place, and the red lining on the floor */
  function loose(t) {
    const c = set.figs.case, k = pulse.kick; it.trace.hide = it.plush.hide = !caseOut; if (!c || c.hide || c.place !== 'shut') return;
    const y = set.caseAt[1]; c.at[1] = y + 0.11 * k * Math.abs(Math.sin(t * 19)); c.rot[2] = k * 9 * Math.sin(t * 24); c.rot[1] = k * 6 * Math.sin(t * 17 + 1);
  }

  /** jolt(what, how much 0 .. 1): one blow that settles again. 'push' the door jumps under his hands · 'knock' the shutters · 'kick' the case, and the metronome hops · 'feet' whoever stands outside the door shifts its weight */
  set.jolt = (what, k) => { if (what in pulse) pulse[what] = Math.max(pulse[what], k === undefined ? 1 : k); return set; };
  /** event(e): what one event of night-rules.js moves in this room (N.step's list, one after the other). Everything it does not know it leaves alone */
  const BLOW = { brace: 'push', backup: 'knock' };
  set.event = function (e) {
    const n = e.name; if (n === 'gone') { const m = set.figs[e.id]; if (m && !m.hide && (e.how === 'lit' || e.id === 'resurfacer' && m.place === 'chimney')) { leave.id = e.id; leave.at = T0; leave.place = m.place; leave.pose = m.name; leave.u = gone.brace; } }
    if (n === 'push') { if (BLOW[e.id]) set.jolt(BLOW[e.id]); else set.sparks(0.4); } else if (n === 'alarm') { if (e.id === 'resurfacer') set.sparks(0.3); else if (e.id === 'backup') set.jolt('knock'); }
    else if (n === 'kick') set.jolt('kick'); else if (n === 'string') set.jolt('kick', 0.45); else if (n === 'snow') set.sparks(0.5); else if (n === 'seen') set.glitch(1); else if (n === 'won') ringAt = T0; else if (n === 'lamp') { st.lamp = 0; cur.lamp = 0; } return set;
  };
  /** glitch(how much 0 .. 1): the tablet's picture tears; call it when something moved in front of a camera, or the camera was changed */
  set.glitch = k => { jump = Math.max(jump, k === undefined ? 1 : k); return set; };

  /* ================================================================ the tablet
     Its case and the hands are real things in the room; the screen, the keys, the clock, and the charge are drawn on top, pixel by pixel. */
  set.camAt = CAMS; set.spotAt = SPOT;
  const NOHANDS = { hands: true, apron: true }, TONE = { pond: { backup: 1, case: 1.6 }, path: { brace: 0.02, case: 1.6 }, lab: { case: 0.8 }, roof: { case: 1.3 }, cabin: { me: 0.34, case: 0.26 } };      // the light on them in these pictures: the Brace is a shape, and of the Case it is the teeth that have to be light
  set.toneAt = TONE;
  set.camNames = { pond: 'Pond', path: 'Path', lab: 'Lab', roof: 'Roof', cabin: 'Cabin' };
  const TB = { x: 0, y: 0, w: 0, h: 0, sx: 0, sy: 0, sw: 0, sh: 0, keys: [] };
  function tabletPx() {
    const a = set.area || (full.w = W, full.h = H, full), b = TB, tall = a.h > a.w * 1.15, bar = tall ? 33 : 24; if (b.ax === a.x && b.ay === a.y && b.aw === a.w && b.ah === a.h && b.W === W && b.H === H && b.font === !!V6.font) return b;      // worked out once for each size
    if (!b.wind) b.wind = { x: 0, y: 0, w: 0, h: 0 }; b.ax = a.x; b.ay = a.y; b.aw = a.w; b.ah = a.h; b.W = W; b.H = H; b.font = !!V6.font; b.side = !tall && a.h < 150 && a.w > a.h * 1.9;
    if (b.side) {                                 // a phone on its side: the picture as high as it goes, and the five keys in a column beside it
      let c = 0; for (const k of set.cams) c = Math.max(c, Math.ceil(V6.font ? textW(set.camNames[k]) : 30) + 11); b.h = a.h - 2; b.sh = b.h - 22; b.sw = Math.min(Math.round(b.sh * 1.62), a.w - 72 - c); b.w = (b.sw + c + 22) & ~1; b.x = a.x + ((a.w - b.w) >> 1); b.y = a.y + 1; b.sx = b.x + 8; b.sy = b.y + 15; b.kh = Math.floor((b.h - 16) / 5) - 3;
      set.cams.forEach((k, i) => { const q = b.keys[i] || (b.keys[i] = {}); q.id = k; q.x = b.sx + b.sw + 6; q.w = c; q.h = b.kh; q.y = b.sy + i * (b.kh + 3); }); windPx(b); return b;
    }
    b.kh = tall ? 23 : 15; b.w = Math.min(a.w - (tall ? 12 : 58), Math.round((a.h - 10) * 1.5), 380) & ~1; b.h = tall ? Math.min(a.h - 60, Math.round(b.w * 1.18)) : Math.min(a.h - 8, Math.round(b.w * 0.74)); b.x = a.x + ((a.w - b.w) >> 1); b.y = a.y + ((a.h - b.h) >> 1);
    b.sx = b.x + 8; b.sy = b.y + 15; b.sw = b.w - 16; b.sh = b.h - 15 - bar; let n = 0, x; const ws = set.cams.map(k => { const v = Math.ceil(V6.screen || V6.font ? textW(set.camNames[k]) : 24) + 9; n += v; return v; }), gap = Math.max(2, Math.min(7, Math.floor((b.sw - n) / 4))); const more = Math.max(0, Math.min(14, Math.floor((b.sw - n - gap * 4) / 5))); n += more * 5; x = b.x + Math.round((b.w - n - gap * 4) / 2);
    set.cams.forEach((k, i) => { const q = b.keys[i] || (b.keys[i] = {}); q.id = k; q.x = x; q.y = b.y + b.h - b.kh - 5; q.w = ws[i] + more; q.h = b.kh; x += q.w + gap; }); windPx(b); return b;
  }
  /* the button that winds the metronome: on the Cabin camera's picture, in its corner */
  function windPx(b) { const q = b.wind; q.w = Math.ceil(V6.font ? textW('Wind') : 24) + 27; q.h = b.side ? 21 : Math.max(21, b.kh); q.x = b.sx + b.sw - q.w - (b.side ? 3 : 5); q.y = b.sy + b.sh - q.h - (b.side ? 3 : 5); }
  const full = { x: 0, y: 0, w: 0, h: 0 }, textW = s => (V6.font ? V6.font.measure(s, {}) : s.length * 6), TV_ = {};
  function tabletAt() {                           // the same rectangle, in metres before the eye; while it rises it is lower and tipped
    const b = tabletPx(), D = 0.46, k = 2 * D * Math.tan(cam.fov / 2 / DEG) / H, e = 1 - Math.pow(1 - rise, 3), o = TV_; o.w = b.w * k; o.h = b.h * k; o.x = (b.x + b.w / 2 - W / 2) * k; o.y = (H / 2 - b.y - b.h / 2) * k - (1 - e) * (o.h * 0.75 + H * k * 0.42); o.z = -D; o.tilt = -62 * (1 - e); o.x0 = o.x - o.w / 2; o.x1 = o.x + o.w / 2; o.sx = (b.sx + b.sw / 2 - W / 2) * k; o.sw = b.sw * k; o.sh = b.sh * k; o.sy = (b.y + b.h / 2 - b.sy - b.sh / 2) * k; return o;
  }
  const hourWord = h => { if (h < 0) return '11 PM'; const n = Math.floor(clamp(h, 0, 6)); return (n === 0 ? 12 : n) + ' AM'; };
  function drawTablet(g) {
    const P = V6.PAL, b = tabletPx(), sl = P.slate, dead = st.dead || st.charge <= 0; if (!camSurf || camSurf.W !== b.sw || camSurf.H !== b.sh) { camSurf = G.surface(b.sw, b.sh); camAge = 9; }
    if (dead) { g.r(b.sx, b.sy, b.sw, b.sh, sl[0]); const x = b.sx + (b.sw >> 1) - 13, y = b.sy + (b.sh >> 1) - 7; if (!V6.motion || (T0 % 1.4) < 0.9) { g.box(x, y, 25, 13, P.flame[1]); g.r(x + 25, y + 4, 2, 5, P.flame[1]); g.r(x + 2, y + 2, 2, 9, P.flame[1]); } camWas = ''; }
    else {
      if (camWas !== st.cam) { camWas = st.cam; jump = 1; camAge = 9; } if (++camAge >= (V6.motion ? set.camEvery || 2 : 12)) { camAge = 0; shootCam(st.cam, camSurf); }
      g.blit(camSurf, b.sx, b.sy);
    }
    if (st.cam === 'cabin' && !dead) {            // a key and a word. Held down it lies a pixel lower and is lit
      const q = b.wind, out = caseOut, dn = st.wind && !out ? 1 : 0, ink = dn ? P.ink : out ? sl[4] : sl[8], x = q.x + 6, y = q.y + ((q.h - 6) >> 1) + dn; g.rr(q.x, q.y, q.w, q.h + 1, sl[0]); if (!dn) g.rr(q.x, q.y + 1, q.w, q.h - 1, sl[1]); g.rr(q.x, q.y + dn, q.w, q.h - 1 - dn, dn ? P.flame[3] : sl[2]); g.hl(q.x + 1, q.y + dn, q.w - 2, dn ? P.flame[4] : out ? sl[3] : sl[4]);
      const rw = dn && V6.motion && (T0 % 0.3) < 0.15 ? 3 : 7, rx = x + ((7 - rw) >> 1); g.rr(rx, y - 3, rw, 7, ink); if (rw > 3) g.r(rx + 2, y - 1, 3, 3, dn ? P.flame[3] : sl[2]); g.hl(rx + rw, y, x + 12 - rx - rw, ink); g.vl(x + 9, y + 1, 2, ink); g.vl(x + 11, y + 1, 3, ink);      // a key: its ring, and two teeth. While it turns the ring is seen from the side
      g.text('Wind', q.x + 20, q.y + ((q.h - 14) >> 1) + dn, ink);
      const n = 8, sw = Math.floor((q.w - 10) / n), sx = q.x + ((q.w - n * sw + 1) >> 1), sy = q.y + q.h - 5 + dn, full = Math.ceil(clamp(cur.wound, 0, 1) * n - 0.001), low = full <= 2 && V6.motion && !dn && !out && (T0 % 0.5) < 0.2; for (let i = 0; i < n; i++) g.r(sx + i * sw, sy, sw - 1, 2, i >= full || low ? (dn ? P.flame[1] : sl[0]) : out ? sl[3] : dn ? P.ink : full <= 2 ? P.flame[3] : sl[7]);
    }
    for (const [x, y] of [[b.sx, b.sy], [b.sx + b.sw - 1, b.sy], [b.sx, b.sy + b.sh - 1], [b.sx + b.sw - 1, b.sy + b.sh - 1]]) g.p(x, y, sl[0]);
    /* the clock and the charge over the screen */
    const ty = b.y + 5, lit = dead ? sl[3] : sl[6]; g.text(st.clock || hourWord(st.hour), b.sx + 1, ty, lit); const n = 10, cw = n * 3 + 3, cx = b.sx + b.sw - cw - 3, c = clamp(st.charge, 0, 1), low = c < 0.25; g.box(cx, ty - 1, cw, 9, lit); g.r(cx + cw, ty + 1, 2, 5, lit); const full = Math.ceil(c * n - 0.001); for (let i = 0; i < full; i++) if (!(low && V6.motion && (T0 % 0.5) < 0.25 && !dead)) g.r(cx + 2 + i * 3, ty + 1, 2, 5, low ? P.flame[2] : lit);
    /* five keys */
    for (const q of b.keys) { const me = q.id === st.cam && !dead, dn = me ? 1 : 0; g.rr(q.x, q.y, q.w, q.h + 1, sl[0]); if (!me) g.rr(q.x, q.y + 1, q.w, q.h - 1, sl[1]); g.rr(q.x, q.y + dn, q.w, q.h - 1 - dn, me ? P.flame[3] : sl[2]); g.hl(q.x + 1, q.y + dn, q.w - 2, me ? P.flame[4] : sl[3]); g.text(set.camNames[q.id], q.x + (q.w >> 1), q.y + ((q.h - 9) >> 1) + dn, me ? P.ink : dead ? sl[4] : sl[7], { align: 'center' }); }
  }
  /** shoot(camera, surface): the live picture of one of the five cameras, in the tablet's own look (the title window can use it, too). In the storm it shows fewer flakes
      than there are: whoever is out there has to be found */
  function shootCam(id, g) {
    const c = CAMS[id] || CAMS.pond, dx = c.to[0] - c.at[0], dy = c.to[1] - c.at[1], dz = c.to[2] - c.at[2], pan = V6.motion ? Math.sin(T0 * 0.23 + c.lens) * 2.6 : 0; camT.at[0] = c.at[0]; camT.at[1] = c.at[1]; camT.at[2] = c.at[2]; camT.yaw = Math.atan2(dx, -dz) * DEG + pan; camT.pitch = Math.atan2(dy, Math.hypot(dx, dz)) * DEG; const near = id === 'path' && g.W < g.H * 1.25 ? 0.72 : 1; camT.lens = c.lens * near; camT.wide = c.wide || Math.min(88, c.lens * 1.35); camT.far = 80; camT.hide = c.hide || NOHANDS; camT.step(0);
    dress(id); const under = it.gap.glow, puff = it.bellows.glowing, sr = it.stormR.n, sl = it.stormL.n; it.stormR.n = Math.round(sr * 0.3); it.stormL.n = Math.round(sl * 0.3); if (id === 'cabin') { it.gap.glow *= 0.12; it.dust.hide = true; it.bellows.glowing = 0; } const tone = TONE[id]; TONE.cabin.case = set.figs.case && set.figs.case.place === 'shut' ? 3 : 0.26; for (const k in tone) { const m = k === 'me' ? legs : set.figs[k]; if (m) { m._was = m.shade; m.shade = tone[k]; } } S.tick += 0.25; const stars = S.sky.stars; S.sky.stars = stars * 0.4; const k = lookT.camera; k.jump = jump; k.noise = (id === 'cabin' ? 0.1 : 0.2) + 0.1 * cur.storm * (id === 'pond' || id === 'path' || id === 'roof' ? 1 : 0.4) + (st.charge < 0.2 ? 0.25 : 0); lookT.exposure = id === 'cabin' ? 2 + 1.7 * (1 - cur.fire) : id === 'lab' ? 1.9 : id === 'roof' ? 1.7 : 2.6;
    const h = S.spot.on, l = S.spot.l; if (id !== 'cabin') { S.spot.on = S.spot.l = 0; } const ok = G.draw(S, camT, g, lookT); S.sky.stars = stars; S.spot.on = h; S.spot.l = l; it.gap.glow = under; it.bellows.glowing = puff; it.stormR.n = sr; it.stormL.n = sl; it.dust.hide = false; dress('main'); for (const k in tone) { const m = k === 'me' ? legs : set.figs[k]; if (m) m.shade = m._was; } return ok;
  }
  set.shoot = (id, g) => (S ? shootCam(id, g) : false);

  /** draw(g): what he sees, and the tablet over it. true when there is a picture. The HUD goes on top of it */
  set.draw = function (g) {
    if (!S) return false; if (g.W !== W || g.H !== H) { W = g.W; H = g.H; for (const k in set.figs) if (set.figs[k].place === 'after') set.put(k, 'after'); set.step(0); } dress('main');
    look.dark = clamp(st.dark, 0, 1); look.exposure = 1 + 0.35 * (1 - cur.fire) * (1 - cur.dawn); look.vignette = 0.42 * (1 - 0.7 * cur.dawn); look.haze = st.dawn ? 0 : 1 - 0.8 * cur.crack;
    const n = g.tag = ++frames; mark(MARKS[n & 3], n); if (!G.draw(S, cam, g, look)) return false; if (st.dark >= 1) g.clear(V6.PAL.ladder.night[0]); const m = MARKS[g.shown & 3]; if (m.n === g.shown) digits(g, m); if (rise >= 1 && st.tablet && st.dark < 0.5) drawTablet(g); return true;
  };

  /* THE ALARM CLOCK'S DIGITS are not in the scene: thin lines would come and go there with every breath. They are drawn on the picture, always whole pixels, on
     the clock's face. The picture is a frame or two old when it gets here, so where the face was is noted for each one (mark) and looked up again. */
  const MARKS = [0, 1, 2, 3].map(() => ({ n: -1, on: false, x: 0, y: 0, rx: 0, ry: 0, ux: 0, uy: 0, top: 0 })), DIG = [119, 36, 93, 109, 46, 107, 123, 37, 127, 111], q3 = [0, 0, 0]; let frames = 0;
  function mark(m, n) {
    m.n = n; m.on = false; if (rise >= 1 || !st.clock) return; cam.aim(W, H); const c = it.clock.at; put3(q3, c[0], c[1] + 0.03 + set.clockH / 2, c[2] + 0.068); const a = cam.project(q3); if (!(a.z > 0.2) || a.x < -40 || a.x > W + 40 || a.y < -20 || a.y > H) return; q3[0] += 0.1; const r = cam.project(q3); q3[0] -= 0.1; q3[1] += 0.05; const u = cam.project(q3);
    m.on = true; m.x = a.x; m.y = a.y; m.rx = (r.x - a.x) * 10; m.ry = (r.y - a.y) * 10; m.ux = (u.x - a.x) * 20; m.uy = (a.y - u.y) * 20; m.top = H;
    if (rise > 0) { const b = tabletAt(), s = b.tilt / DEG, z = -b.z - b.h / 2 * Math.sin(s); if (z > 0.05) m.top = H / 2 - (b.y + b.h / 2 * Math.cos(s)) / z * H / 2 / Math.tan(cam.fov / 2 / DEG); }      // the tablet on its way up goes in front of it
  }
  function digits(g, m) {
    if (!m.on) return; const s = String(parseInt(st.clock, 10) || 12), pm = /p/i.test(st.clock), ring = ringing(), P = V6.PAL.flame; if (ring && V6.motion && (T0 % 0.5) > 0.32) return;
    const h = Math.max(7, Math.round(m.uy * 0.118)), k = m.rx / m.uy, t = Math.max(1, Math.round(h / 8.5)), tx = Math.max(1, Math.round(h * 0.17 * k)), c = V6.col(ring ? P[4] : P[3]), mid = (h - t) >> 1, room = m.rx * (set.clockW - 0.056) - 4;
    /* the hour, and after it a small AM or PM if there's room for it. The 1 of 10, 11, and 12 has only its own width */
    const w = Math.max(3, Math.round(h * 0.6 * k)), gap = Math.max(1, Math.round(h * 0.2 * k)), one = i => s[i] === '1', num = [...s].reduce((a, _, i) => a + (one(i) ? tx : w) + (i ? gap : 0), 0), q = Math.max(1, Math.round(h / 12)), lw = 9 * q, lh = Math.max(5, Math.round(h * 0.5)), small = num + 2 * gap + lw <= room, wide = num + (small ? 2 * gap + lw : 0);
    const x0 = Math.round(m.x - wide / 2), y0 = Math.round(m.y - h / 2), sl = m.ry / m.rx, sk = -m.ux / m.uy;
    const bar = (u, v, a, b) => { for (let i = 0; i < a; i++) { const x = u + i, dy = Math.round((x - wide / 2) * sl); for (let j = 0; j < b; j++) { const y = y0 + v + j + dy; if (y < m.top) g.p(x0 + x + Math.round((v + j - h / 2) * sk), y, c); } } };
    let u = 0; for (let i = 0; i < s.length; i++) {
      if (one(i)) { bar(u, 0, tx, h); u += tx + gap; continue; } const d = DIG[s.charCodeAt(i) - 48];
      if (d & 1) bar(u, 0, w, t); if (d & 8) bar(u, mid, w, t); if (d & 64) bar(u, h - t, w, t); if (d & 2) bar(u, 0, tx, mid + t); if (d & 4) bar(u + w - tx, 0, tx, mid + t); if (d & 16) bar(u, mid, tx, h - mid); if (d & 32) bar(u + w - tx, mid, tx, h - mid); u += w + gap;
    }
    if (small) { const a = num + 2 * gap, v = h - lh, hm = lh >> 1; bar(a, v, 3 * q, q); bar(a, v, q, lh); bar(a + 2 * q, v, q, pm ? hm + q : lh); bar(a, v + hm, 3 * q, q); bar(a + 4 * q, v, 5 * q, q); for (const e of [0, 2, 4]) bar(a + (4 + e) * q, v, q, e === 2 ? hm + q : lh); }
  }

  /* ================================================================ for mouse and finger
     boxes(place) -> { name: { x, y, w, h } } in art pixels, for the things that can be held there. boxes('tablet'): its keys and its screen */
  const THINGS = {
    middle: () => { const c = set.clockAt, w = set.clockW / 2; return { door: [[-2.45, 0, -0.47], [-2.45, 2, 0.47]], window: [[2.5, 0.96, -0.66], [2.5, 2.06, 0.66]], fire: [[-0.62, 0.05, -1.7], [0.62, 1, -1.7]], clock: [[c[0] - w, c[1], c[2] + 0.06], [c[0] + w, c[1] + set.clockH + 0.13, c[2] + 0.06]] }; },
    door: () => ({ door: [[-2.45, 0.2, -0.47], [-2.45, 2, 0.47]], handle: [[-2.42, 0.86, -0.5], [-2.38, 1.24, -0.26]] }),
    window: () => ({ window: [[2.5, 0.96, -0.66], [2.5, 2.06, 0.66]] }),
    fire: () => ({ fire: [[-0.6, 0.06, -1.72], [0.6, 0.98, -1.72]], basket: [[1.16, 0, -1.4], [1.76, 0.5, -1.4]], bellows: [[-1.28, 0.05, -1.5], [-0.96, 0.8, -1.3]] })
  };
  set.boxes = function (place) {
    const o = {}; if (!S) return o; if (place === 'tablet') { const b = tabletPx(); o.screen = { x: b.sx, y: b.sy, w: b.sw, h: b.sh }; for (const q of b.keys) o[q.id] = b.side ? { x: q.x - 2, y: q.y - 1, w: q.w + 8, h: q.h + 2 } : { x: q.x - 1, y: b.sy + b.sh, w: q.w + 2, h: Math.min(H, b.y + b.h + 4) - b.sy - b.sh }; if (st.cam === 'cabin' && !st.dead && st.charge > 0) { const q = b.wind; o.wind = { x: q.x - 3, y: q.y - 3, w: q.w + 6, h: q.h + 6 }; } o.case = { x: b.x, y: b.y, w: b.w, h: b.h }; return o; }
    const T = (THINGS[place || set.at] || THINGS.middle)(); for (const k in T) { const r = cam.rect(T[k][0], T[k][1]); if (r && r.w > 3 && r.h > 3) o[k] = r; } return o;
  };

  /* ================================================================ the beginning, the end, and being caught */
  /** dawn(u 0 .. 1): the sky over the pond gets light, the first sun lies on the floor, and outside the door the snow is pink */
  set.dawn = u => { st.dawn = clamp(u, 0, 1); return set; };
  /** star(n): that many stars hang on the beam over the fireplace */
  set.star = n => { st.stars = clamp(n | 0, 0, 5); return set; };
  /** scare(id, { from: a place's name or [x, y, z], onend, sound }): the engine's jumpscare in this room. His hands and the tablet are gone for as long as
      it lasts. Each frame: if (s.step(dt)) s.draw(g). Leave set.step and set.draw alone meanwhile */
  set.scare = function (id, o) {
    o = Object.assign({}, o); const m = set.figs[id], w = typeof o.from === 'string' ? set.where(id, o.from) : null, from = Array.isArray(o.from) ? o.from : w ? w.at : m && !m.hide ? m.at.slice() : null; dress('main'); rise = 0; st.tablet = 0;
    const hid = S.list.filter(n => n.tag === 'hands' && !n.hide); for (const n of hid) n.hide = true; const fires = [it.fire, it.fire2, it.fire3, it.embers, it.sparks].filter(n => !n.hide); for (const n of fires) n.hide = true; const lg = it.logs.glowing, cg = it.coals.glowing; it.logs.glowing *= 0.2; it.coals.glowing *= 0.35; const e = cam.eye.at, y = (cam.eye.yaw + (id === 'case' ? 24 : 0)) / DEG; const f = id !== 'case' && from && Math.hypot(from[0] - e[0], from[2] - e[2]) > 0.3 ? from : [e[0] + Math.sin(y) * 2, 0, e[2] - Math.cos(y) * 2];      // the Case comes from over him, wherever he stands
    const dr = it.door.rot[1], gp = it.gap.hide, un = it.under.hide; if (id === 'brace') { it.door.rot[1] = -106; it.gap.hide = it.under.hide = it.foot1.hide = it.foot2.hide = true; }                    // it has the door open
    const s = G.scare(id, { scene: S, cam, from: f, sound: o.sound, look: o.look, onend() { it.door.rot[1] = dr; it.gap.hide = gp; it.under.hide = un; for (const n of hid) n.hide = false; for (const n of fires) n.hide = false; it.logs.glowing = lg; it.coals.glowing = cg; if (o.onend) o.onend(); } }); return s;
  };
  /* ================================================================ the four in the custom night
     portrait(id, surface, { v: 0 .. 20, dt, i }): one of them, head and shoulders, where there is nothing else. v is how much it wants to come: at 0 it is off,
     a dark shape with a thin light along one side; above that a lamp is on it, it breathes, and it turns to and fro, the faster the higher. The picture is one
     call old, so each of them keeps its own. false: none yet. surface: any V6.Surface, already cleared; what is not the figure is left as it is */
  const POSED = { backup: ['stand', 8, 1.36, 0.92, 0, 35], brace: ['stand', 0, 1.74, 1, 0, 22], case: ['gape', -4, 1.06, 1.02, 0, 24], resurfacer: ['rink', 26, 1.08, 2.7, 0.35, 20] };      // its pose, which way it stands, the middle of it, how many metres of it, to one side, how far it turns
  let gal = null;
  set.portrait = function (id, g, o) {
    const E = G || N.gl, p = POSED[id], def = p && N.figures.get(id), v = o && o.v || 0, dt = o && o.dt || 0; if (!def || !E.ok) return false;
    if (!gal) { const s = E.scene({ ambient: { up: 0.02, down: 0.008, warm: 0.1 }, moon: { to: [-0.7, 0.55, -0.45], power: 0.5, shadow: { at: [0, 1, 0], size: 5 } }, fog: { from: 9, by: 0.1, level: 0 }, sky: null }); gal = { S: s, cam: E.camera({ lens: 30, wide: 1, sway: 0 }), key: s.add(E.light({ at: [1.3, 0.5, 2], power: 2, reach: 9, warm: 1, flick: 0.25, shadow: null })), look: E.look(Object.assign({}, E.looks.portrait, { exposure: 1.5 })), m: {} }; }
    let c = gal.m[id]; if (!c) { c = gal.m[id] = { m: gal.S.add(N.figures.make(id)), sf: null, swing: 0 }; c.m.set(p[0]); } if (!c.sf || c.sf.W !== g.W || c.sf.H !== g.H) c.sf = E.surface(g.W, g.H);
    for (const k in gal.m) gal.m[k].m.hide = k !== id; c.m.idling = v ? 1 : 0; c.m.glowing = v ? 1 : 0; if (V6.motion && v) c.swing += dt * (0.4 + v * 0.035); c.m.rot[1] = p[1] + p[5] * Math.sin(c.swing); gal.key.power = v ? 1.1 + v * 0.04 : 0.02; gal.S.moon.power = v ? 0.5 : 0.62;
    const cm = gal.cam; cm.at[0] = p[4]; cm.at[1] = p[2] - 0.1; cm.at[2] = Math.max(p[3], p[3] * 0.9 * g.H / g.W) / 2 / Math.tan(15 / DEG) + (def.wide || 1) * 0.3; q3[0] = p[4]; q3[1] = p[2]; q3[2] = 0; cm.lookAt(q3); cm.step(0); gal.S.step(dt);
    if (!E.draw(gal.S, cm, c.sf, gal.look)) return false; g.blit(c.sf, 0, 0); return true;
  };

  /** ok(): this browser can draw it (WebGL 2). isBuilt(): it has been made. rest(): the game is left, or the other picture is on; the engine's own big things go with N.gl.rest() */
  set.ok = () => !!(N.gl && N.gl.ok);
  set.rest = function () { if (S) { for (const k in cur) if (k in st) cur[k] = +st[k]; rise = 0; } camSurf = null; camWas = ''; if (gal) for (const k in gal.m) gal.m[k].sf = null; return set; };
  set.isBuilt = () => !!S; set.things = it; set.dress = dress; set.VIEW = VIEW; set.CAMS = CAMS; set.ground = ground; Object.defineProperty(set, 'rise', { get: () => rise });
})();
