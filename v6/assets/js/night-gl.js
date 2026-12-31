'use strict';
/* v6 · night-gl.js: the small 3D engine of Night Shift (round ten). Raw WebGL 2, no library.   V6.night.gl = G
   It draws a scene at the stage's own art pixels, lights it, casts real shadows, and gives back a picture in which every pixel is
   a colour of V6.PAL, dithered in order. The picture is written into a V6.Surface (V6.screen, a portrait, the tablet), so the
   HUD, words, and the site's transitions work on it like on any other scene.

   This is the CONTRACT for the four files built on it: night-figures-a.js and -b.js (the figures), night-set.js (the places),
   night-game.js (the game). See it work: dev/night-lab.html (a room, all lights, one figure) and dev/figures.html (every
   registered figure). dev/night-dummy.js is the short worked example of a figure AND of a room: copy from there.
   A wrong name (a joint, ramp, texture, pose) warns once in the console as "night-gl: ..." and draws something; it never throws.

   ==== 1. WHERE THINGS ARE
   Metres. y is up. Angles are degrees, always. rot = [rx, ry, rz], turned z first, then x, then y.
     rx > 0  nods a head down, bends a back forward, swings a hanging arm or leg BACK.   rx < 0  lifts an arm or leg forward
     ry > 0  turns to the figure's own left (from +z towards +x)                          rz > 0  leans to its own right (from +y towards -x)
   A figure is built standing on y = 0, facing +z. Its own LEFT is +x. G.facing(a, b) is the rot[1] with which a thing at a faces b.
   A camera with yaw 0 looks to -z, 90 to +x, -90 to -x, 180 to +z. pitch up is +, roll to the right is +.
   THE CABIN (agreed): x -2.5 .. 2.5, z -2 .. 2, the floor is y 0, the roof about 2.6. Eye (0, 1.6, 0).
     fire at z -2 (yaw 0) · door at x -2.5 (yaw -90) · window at x 2.5 (yaw 90) · table at z 2 (yaw 180)
   Walls need THICKNESS (0.1 or more) and must overlap at the corners, or the moon shines in through the cracks.

   ==== 2. MATERIALS
   Never write a colour. A surface has a ramp (a material) and a shade (1 as it is, 0 .. 2), and the light does the rest.
     ink (a hole: black in any light) · slate (stone) · snow · bone (white gear, paper) · plum (cloth) · wood · dark (rubber, leather,
     black cloth, iron) · steel · rust · brass · tape (old tape, straw, rope) · varnish (the viola) · groton (his red) · plush (red
     velvet) · flame (use with glow) · ice · sky (night air) · rink · music · research · build · shared (the site's topic colours)
   G.ramp(name, { cool: [colours dark to light], warm: [...], albedo: 0.4 })   a new one. Only colours that are in V6.PAL; cool is for the
                                             moon, warm for fire and lantern. 64 at most, albedo: how much light it gives back
   G.tex(name, w, h, (t, ink) => {...})      a texture. Sides 8, 16, 32, 64, 128. t is a V6.Surface (t.r, t.hl, t.vl, t.line, t.ell, t.p, t.text ...).
     ink(null, 0.8)                          the surface's own ramp, darker: planks, stitches, dirt
     ink('groton', 1), ink('flame', 1, { glow: 0.8 })     another material there: a stripe, a lamp
     G.hole                                  cuts through: a net, a cage, a broken pane. A pixel you leave empty changes nothing

   ==== 3. SHAPES     each gives a Mesh round 0, 0, 0
   G.box(w, h, d, bevel)                     a bevel of 0.01 to 0.03 catches light on the edges: worth it on anything near
   G.plane(w, h, nx, ny)  faces +z    G.floor(w, d, nx, nz)  faces up    G.quad(a, b, c, d)  G.tri(a, b, c)  against the clock from outside
   G.cyl(r, h, seg, { top: r2, open, flat })   G.cone(r, h, seg)   G.ball(r, seg, rings)   G.capsule(r, length without the ends, seg)      along y
   G.lathe([[r, y], ... from the bottom up], seg, { from: 0, to: 360, flat, smooth: deg })                      round the y axis
   G.tube([[x, y, z], ...], r or t => r, seg, { closed, open })      a pipe, a cable, a cage bar, a finger
   G.strap(points, width, thickness, up)     a flat band along a path     G.ring(R, r, seg, seg2)  in the x, y plane
   G.sag(a, b, drop, n)                      the points of something hanging from a to b, for tube and strap
   G.loft([{ at: [x, y, z], w, d, round: 1 oval .. 0 square, turn: [rx, ry, rz], bend }, ... from the bottom up], seg, { caps, flat, smooth })
                                             a body through cross-sections: pads, boots, a glove, a mask, a torso. The best tool for figures
   G.extrude([[x, y], ... against the clock], depth, { bevel })      an outline with thickness, its face to +z: a blade, a scroll
   G.mesh() an empty one    G.merge(a, b, ...) one of many (ONE mesh is one draw: merge everything that never moves on its own)
   What a mesh can do; each changes the mesh and gives it back, so they chain:
     .move(x, y, z)  .turn(rx, ry, rz)  .scale(x, y, z)  .mirror('x') a mirrored copy  .both('x') this and its mirror image  .clone()  .add(...meshes)
     .paint(ramp, shade, { glow: 0..1, gloss: 0..1, edge: false, only: (x, y, z, nx, ny, nz) => bool })      edge false: no dark outline (rugs, stains)
     .tint((x, y, z, nx, ny, nz) => times)   shade corner by corner: dirt at the foot, dark under an arm    .glow(n or (x, y, z) => n)
     .tex(name, { map: 'box' | 'fit' | 'x' | 'y' | 'z', px: 40 texels a metre, n: [1, 1], at: [0, 0], only })
                                             box: thrown on from the nearest side. x, y, z: along that axis, good for a face. fit: the shape's own 0 .. 1
     .rough(metres, seed) hewn, not made  .warp((x, y, z) => [x, y, z])  .flat()  .smooth(deg)  .inside() a room from a box  .twoSided()  .bounds() [x0, y0, z0, x1, y1, z1]  .tris

   ==== 4. THINGS IN A SCENE
   S.add(mesh, { at, rot, scale, ... })  gives a node. Change its fields whenever you like; nothing has to be told.
     at [x, y, z] · rot · scale (a number or three) · hide · fade 0 .. 1 (dithered away) · shade · glow (added) · glowing (times the mesh's own) ·
     ramp (another material for all of it) · warm 0 .. 1 (the colour of its glow) · cast (a shadow, true) · edge · tag (for camera.hide) ·
     view: true (held in front of the eye: [right, up, -forward]; no shadow) · picture (a G.picture: the tablet's screen) · kids
   G.group({ at, rot }, ...nodes)   moves together (a door with its handle)     node.add(mesh or node, o)     node.world([x, y, z]) where that point is
   S.add(G.fire({ at, w: 0.7, h: 0.8, high: 0 .. 1 how high it burns, bright, wild, seed, ramp }))                  flames
   S.add(G.motes({ kind: 'snow' | 'dust' | 'ember', n, at: the middle (ember: where they rise from), size: [w, h, d], speed, lit, streak: seconds (a storm: each flake is as long as the way it goes in that time) }))

   ==== 5. FIGURES
     const R = G.rig({ hips: [null, 0, 0.9, 0], chest: ['hips', 0, 0.3, 0], armL: ['chest', 0.2, 0.2, 0], ... });      parent first; [parent, x, y, z from it, (rx, ry, rz)]
     R.on('chest', mesh, ...)                a stiff part, made in the JOINT's own space (the joint is 0, 0, 0; an arm hangs down to -y)
     R.bend(mesh, 'armL', 'foreL', (x, y, z) => 0 .. 1)     one skin over two joints, made in the FIGURE's own space; R.rest('foreL') is where the joint is
     return R.model();                       at most 48 joints. A whole figure is one draw, whatever it is made of
   Register it:
     V6.night.figure('backup', {
       name: 'The Backup', line: 'One plain sentence about it.',                                   shown in the viewer and in the custom night
       build(G) { ... return R.model(); },
       poses: { stand: { head: [8, 0, 4], armL: [-20, 0, 6] }, glass: { like: 'stand', hips: [0, 0, 0, 0, -0.1, 0] } },
                                             joint: [rx, ry, rz, (x, y, z)] from the rest pose. like: start from another. hidden: true keeps it out of the viewer
       clips: { walk: { len: 1.2, loop: true, keys: [[0, 'stepA'], [0.6, 'stepB', 'inOutQuad']] } },
       names: { glass: 'At the glass' },     labels for the viewer's buttons; without one the key is turned into words
       idle(m, t, G) { m.add('head', G.wave(t * 0.5, 1) * 4, 0, 0); },      called every step, on top of whatever pose: breath, twitches, sway
       rest: 'stand', fps: 0 (8 to 12: it moves in jerks, like stop motion), face: ['head', [0, 0.1, 0.1]] the middle of its face, for the camera
       tall, wide (metres; the viewer measures it if you don't say),
       scare(cx) { ... }, scareSecs: 1 (0.8 to 1.2), scareStill: 0.6 (the moment shown with motion off), scream: 'a sound' or ['a sound', { options }]
     });
   Ids, so that everybody means the same: backup, brace, case, resurfacer. Poses the game will ask for by name:
     backup: stand, net, ice, path, glass, back, lunge      brace: stand, lab, path, door, recoil, lunge
     case: shut, ajar, open, lunge                          resurfacer: rink, roof, chimney, lunge       (more is welcome)
   V6.night.figures.make('backup') gives a new Model; S.add(model). V6.night.figures.list / .get(id).
   What a Model can do:
     m.at, m.rot, m.scale, m.hide, m.fade, m.shade, m.fps, m.idling (0 .. 1: how much of idle), m.name (the pose or clip it is in)
     m.set(pose)   at once        m.to(pose, secs, { ease: 'outQuart', lag: { head: 0.15, handL: 0.2 } })   from wherever it is. lag: that joint comes later
     m.play(clip, { fade: 0.2, rate: 1, from: 0, again })        m.done()   the pose is reached, the clip has ended
     m.reach('handL', [x, y, z] or null, { room: true, k: 1, pole: [0, 0, 1], keep, secs })   two joints above it bend so that it gets there: a hand on
                                             the pane, feet on the ground. pole: the way the elbow or knee points. It holds until null
     m.look('head', [x, y, z] or null, { room: true, most: 70, rate: 5, k: 1 })               the joint's +z turns there
     m.where('head', [x, y, z] in the joint) the place in the room      m.hold('handR', mesh or node, { at, rot })   it carries a thing
     m.add(joint, rx, ry, rz, x, y, z)       in idle only
     S.step(dt) steps every figure in the scene that isn't hidden. m.step(0) after set() if you need where() at once.
   Budget: 300 to 1,200 triangles is the design's wish; up to 3,000 costs nothing you can measure. What counts at 320 x 200 is the outline: the
   head, the hands, and one thing that is wrong. Details under 1.5 cm vanish beyond 2 m; paint those as a texture.

   ==== 6. LIGHT
     const S = G.scene({
       ambient: { up: 0.012, down: 0.006, warm: 0 },                                  keep it near nothing: black is what scares
       moon: { to: [x, y, z] towards it, power: 0.5, shadow: { at: [0, 1, 0] the middle of what it covers, size: 9 metres } },
       spot: { at, dir, cone: 17, core: 7 (degrees from the middle), power: 5, reach: 12, warm: 0.62, shadow: true },                 the lantern
       fog: { from: 4, by: 0.05, level: 0, ramp: 'sky' },                             level 0 is to black; 0.2 is a grey night
       sky: { top: 0.17, low: 0.29, stars: 0 .. 1, moon: { to, size: 5 degrees, light: 1 } }        or null (indoors without a window)
     });
     const hearth = S.add(G.light({ at, power: 1.5, reach: 9, warm: 1, flick: 0.3, shake: 0.035, shadow: { dir: [0, 0.08, 1], fov: 140 } }));
   At most three point lights in one scene, ONE of them with a shadow (it throws it one way: dir, fov up to 150). shake makes the shadows move with the fire.
   Every light: .to(0 or 1, secs) fades it, .out() kills it now, .on is how much of it there is. power is read each frame: tie the hearth's to the fire's height.
   Powers that look right: hearth 1.5 to 3, lantern 5 to 6, moon through a window 0.5, moon outside 0.75, a lamp far off 0.5.
   S.step(dt) once a frame, before drawing, even if several cameras look at the scene. S.remove(thing). S.list, S.lights.

   ==== 7. CAMERA
     const cam = G.camera({ at: [0, 1.6, 0], yaw: 0, pitch: 0, lens: 58, sway: 1 });      cam.step(dt) once a frame
     lens: degrees from top to bottom. wide (50): it sees at least that much sideways, so a phone held upright isn't a slit
     cam.walk = 1    the steps' bob and lean while you move cam.at; stride 0.52 s, bob 1, onstep(side) when a foot lands (-1, 1): play the step there. lead 0 .. 1: how much of the first stride is behind him already
     cam.sway 0 .. 1 breath · cam.shake(how much 0 .. 3, secs) · cam.still() · cam.lookAt([x, y, z]) · cam.hide = { me: true } leaves out nodes with that tag
     cam.eye         where it really is with bob and shake. After cam.aim(w, h) (draw does it):
     cam.project([x, y, z]) { x, y, z: metres away, on }    cam.rect([x0, y0, z0], [x1, y1, z1]) { x, y, w, h } in art pixels, for the button over a thing
     cam.ray(x, y) { at, dir }     cam.dir(out)     cam.from(right, up, forward, out)     a place given from the eye: the lantern is at cam.from(0.24, -0.3, 0.1, S.spot.at).
                     Let the hand follow the pointer a little (a quarter metre): it is the lamp's PLACE that moves the shadows on the wall, not where it points
   Everything held in the hand: a node with view: true. It is drawn at [right, up, -forward] from the eye.

   ==== 8. DRAWING
     G.draw(S, cam, g, look)   true if there is a picture. g is any V6.Surface: in the game's draw(g, t, mode) just give g, then write the HUD on it
     look: G.looks.night · G.looks.camera (the tablet: one ramp, lines, grain) · G.looks.portrait (nothing where there is nothing: blit it)
       G.look({ exposure, contrast, dither, outline, haze, vignette, dark: 0 .. 1 to black, flash: 0 .. 1, camera: { noise: 0.25, jump: 0 .. 1, ramp, accent } })
       A look is a plain object: keep one and change its fields. jump: the picture tears; let it die away in 0.3 s after something moved
     THE TABLET   draw the camera's scene into G.surface(w, h) and g.blit() it into the frame you drew; only draw the one that is looked at.
                  For a tablet that lies in the scene, or the Cabin camera showing yourself with it: const pic = G.picture(96, 60);
                  G.draw(S, cam2, pic, G.looks.camera); node.picture = pic (a G.plane, unlit, it shows the picture colour by colour)
     PORTRAITS    G.draw(S, cam, G.surface(60, 72), G.looks.portrait), each with its own surface; every other frame is enough
   The picture you get is the one of the frame before (about 16 ms late, two when the computer is busy), because then nobody waits for it. After a pause of
   120 ms, at the first draw, and with motion off, it is the one you asked for. A cut from one place to another therefore needs nothing special.
   Keep all scenes you need; a scene that isn't drawn costs nothing. Build them once (a figure takes a few ms), before midnight and not in the night.

   ==== 9. THE JUMPSCARE
     const s = G.scare('backup', { scene: S, cam, from: [x, y, z] where it was, onend });      without scene and cam: in black, on its own (the viewer)
     each frame: if (s.step(dt)) s.draw(g);      s.over when done; s.end() ends it now (somebody leaves). 0.25 s of dark and silence, the scare, 0.4 s of black. It hides the other figures, puts
     out the lights, calls V6.night.quiet(0.04), plays def.scream as the figure appears, and puts everything back at the end.
     scare(cx), called every frame:  cx.u 0 .. 1, cx.t secs, cx.dt, cx.still (motion off: called once) · cx.model, cx.cam, cx.look, cx.light (one point light,
       power 0 until you light it) · cx.eye, cx.dir, cx.far (metres) · cx.place(metres away, right, up) stands it there facing the eye · cx.face() where its
       face is · cx.shake(by, secs) · cx.ease, cx.clamp, cx.lerp
     G.lunge(cx) is the plain one (out of the dark into the face, shaking): start with it, then add what only this figure does. It uses the pose 'lunge'.
     At most one flash (cx.look.flash) and no strobing: never more than three changes from dark to bright in a second.

   ==== 10. WHEN IT CAN'T, AND WHEN IT ENDS
     G.ok       false: no WebGL 2 (or lost just now). G.why() is '', 'no webgl2', or 'lost'. No WebGL 2: show the plain window with a way back.
                Lost: draw() gives false and leaves the surface alone; clear it to V6.PAL.slate[0]. It comes back by itself, all of it.
     G.wake()   makes the context and the shaders ahead of time (call it when the game loads; the first picture is then ready at once)
     G.rest()   gives the big buffers back. Call it when the game is left; the next draw makes them again.
     A hidden tab costs nothing: nothing runs unless you draw. Resizing: give draw the new surface, that's all.
     V6.motion false: no bob, sway, flicker, shake, or falling snow; to() and look() arrive at once; clips stand at their start; a scare is one still.

   ==== 11. WHAT IT COSTS (M4 MacBook, Chrome, measured 2026-12-30; G.stats has { ms, read, tris, draws, waits } of the last draw)
     320 x 200 with 41,000 triangles, 120 draws, moon, fire, and beam shadows: 1.2 ms a frame, 60 a second. 480 x 300: 1.3 ms. With the processor slowed
     four times: 3.1 and 2.5 ms, 60 a second. A room and a figure: under 1 ms. Keep a scene under 40,000 triangles and 100 draws, one main camera and
     one tablet camera a frame. Shadows are made once a step for the scene, and again for each other scene drawn in the same frame.

   Helpers: G.clamp, G.lerp, G.wave(t, seed) smooth noise -1 .. 1, G.hash(a, b) 0 .. 1, G.ease (V6.ease, outQuart, inCubic, inOutQuart, hold), G.facing(a, b). */
(function () {
  const V6 = window.V6 = window.V6 || {};
  const N = V6.night = V6.night || {};
  const G = N.gl = {};
  const RAD = Math.PI / 180, DEG = 180 / Math.PI;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const warned = {};
  const warn = m => { if (!warned[m]) { warned[m] = 1; console.warn('night-gl: ' + m); } };

  /* ================================================================ sums
     Matrices are Float32Array(16), columns first. Quaternions are [x, y, z, w].
     Angles that builders write are degrees: [rx, ry, rz], turned Z first, then X, then Y. */
  const M4 = () => { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; };
  function mul(o, a, b) {
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      for (let r = 0; r < 4; r++) T16[c * 4 + r] = a[r] * b0 + a[r + 4] * b1 + a[r + 8] * b2 + a[r + 12] * b3;
    }
    o.set(T16); return o;
  }
  const T16 = new Float32Array(16);
  /** the inverse of a matrix made of a turn, an even or uneven scale, and a move */
  function invert(o, m) {
    const a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10];
    const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C, k = D ? 1 / D : 0;
    const x = m[12], y = m[13], z = m[14];
    const r0 = A * k, r1 = (c * h - b * i) * k, r2 = (b * f - c * e) * k, r3 = B * k, r4 = (a * i - c * g) * k, r5 = (c * d - a * f) * k, r6 = C * k, r7 = (b * g - a * h) * k, r8 = (a * e - b * d) * k;
    o[0] = r0; o[1] = r1; o[2] = r2; o[3] = 0; o[4] = r3; o[5] = r4; o[6] = r5; o[7] = 0; o[8] = r6; o[9] = r7; o[10] = r8; o[11] = 0;
    o[12] = -(r0 * x + r3 * y + r6 * z); o[13] = -(r1 * x + r4 * y + r7 * z); o[14] = -(r2 * x + r5 * y + r8 * z); o[15] = 1;
    return o;
  }
  /** any 4 x 4 (for the camera: from the picture back into the room) */
  function invert4(o, m) {
    const s = [], a = m;
    const b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5], b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6];
    const b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12], b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
    let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; d = d ? 1 / d : 0;
    s[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d; s[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d; s[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d; s[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d;
    s[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d; s[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d; s[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d; s[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d;
    s[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d; s[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d; s[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d; s[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d;
    s[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d; s[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d; s[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d; s[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d;
    o.set(s); return o;
  }
  function qEuler(q, rx, ry, rz) {            // Y after X after Z
    const a = rx * RAD / 2, b = ry * RAD / 2, c = rz * RAD / 2, sx = Math.sin(a), cx = Math.cos(a), sy = Math.sin(b), cy = Math.cos(b), sz = Math.sin(c), cz = Math.cos(c);
    q[0] = cy * sx * cz + sy * cx * sz; q[1] = sy * cx * cz - cy * sx * sz; q[2] = cy * cx * sz - sy * sx * cz; q[3] = cy * cx * cz + sy * sx * sz; return q;
  }
  function qMul(o, a, b) {
    const x = a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], y = a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], z = a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], w = a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2];
    o[0] = x; o[1] = y; o[2] = z; o[3] = w; return o;
  }
  function qSlerp(o, a, b, t) {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0) { d = -d; s = -1; }
    let ka = 1 - t, kb = t;
    if (d < 0.9995) { const w = Math.acos(d), n = 1 / Math.sin(w); ka = Math.sin(ka * w) * n; kb = Math.sin(t * w) * n; }
    kb *= s; const x = a[0] * ka + b[0] * kb, y = a[1] * ka + b[1] * kb, z = a[2] * ka + b[2] * kb, w = a[3] * ka + b[3] * kb, l = 1 / Math.hypot(x, y, z, w);
    o[0] = x * l; o[1] = y * l; o[2] = z * l; o[3] = w * l; return o;
  }
  function qBetween(o, ax, ay, az, bx, by, bz) {   // the shortest turn from one direction to another
    const la = Math.hypot(ax, ay, az) || 1, lb = Math.hypot(bx, by, bz) || 1; ax /= la; ay /= la; az /= la; bx /= lb; by /= lb; bz /= lb;
    const d = ax * bx + ay * by + az * bz;
    if (d < -0.9999) { let x = -ay, y = ax, z = 0; const l = Math.hypot(x, y); if (l < 0.01) { x = 0; y = -az; z = ay; } const n = 1 / Math.hypot(x, y, z); o[0] = x * n; o[1] = y * n; o[2] = z * n; o[3] = 0; return o; }
    o[0] = ay * bz - az * by; o[1] = az * bx - ax * bz; o[2] = ax * by - ay * bx; o[3] = 1 + d;
    const n = 1 / Math.hypot(o[0], o[1], o[2], o[3]); o[0] *= n; o[1] *= n; o[2] *= n; o[3] *= n; return o;
  }
  function qOf(o, m) {                         // the turn in a matrix (no scale in it)
    const t = m[0] + m[5] + m[10];
    if (t > 0) { const s = Math.sqrt(t + 1) * 2; o[3] = s / 4; o[0] = (m[6] - m[9]) / s; o[1] = (m[8] - m[2]) / s; o[2] = (m[1] - m[4]) / s; }
    else if (m[0] > m[5] && m[0] > m[10]) { const s = Math.sqrt(1 + m[0] - m[5] - m[10]) * 2; o[3] = (m[6] - m[9]) / s; o[0] = s / 4; o[1] = (m[4] + m[1]) / s; o[2] = (m[8] + m[2]) / s; }
    else if (m[5] > m[10]) { const s = Math.sqrt(1 + m[5] - m[0] - m[10]) * 2; o[3] = (m[8] - m[2]) / s; o[0] = (m[4] + m[1]) / s; o[1] = s / 4; o[2] = (m[9] + m[6]) / s; }
    else { const s = Math.sqrt(1 + m[10] - m[0] - m[5]) * 2; o[3] = (m[1] - m[4]) / s; o[0] = (m[8] + m[2]) / s; o[1] = (m[9] + m[6]) / s; o[2] = s / 4; }
    return o;
  }
  /** a matrix from a place, a turn, and a scale (a number or three) */
  function compose(o, x, y, z, q, sx, sy, sz) {
    const a = q[0], b = q[1], c = q[2], d = q[3];
    o[0] = (1 - 2 * (b * b + c * c)) * sx; o[1] = 2 * (a * b + c * d) * sx; o[2] = 2 * (a * c - b * d) * sx; o[3] = 0;
    o[4] = 2 * (a * b - c * d) * sy; o[5] = (1 - 2 * (a * a + c * c)) * sy; o[6] = 2 * (b * c + a * d) * sy; o[7] = 0;
    o[8] = 2 * (a * c + b * d) * sz; o[9] = 2 * (b * c - a * d) * sz; o[10] = (1 - 2 * (a * a + b * b)) * sz; o[11] = 0;
    o[12] = x; o[13] = y; o[14] = z; o[15] = 1; return o;
  }
  const point = (o, m, x, y, z) => { o[0] = m[0] * x + m[4] * y + m[8] * z + m[12]; o[1] = m[1] * x + m[5] * y + m[9] * z + m[13]; o[2] = m[2] * x + m[6] * y + m[10] * z + m[14]; return o; };
  function perspective(o, fovY, asp, n, f) { const t = 1 / Math.tan(fovY * RAD / 2); o.fill(0); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
  function ortho(o, w, h, n, f) { o.fill(0); o[0] = 2 / w; o[5] = 2 / h; o[10] = -2 / (f - n); o[14] = -(f + n) / (f - n); o[15] = 1; return o; }
  /** the matrix that looks from a place along a direction */
  function lookDir(o, px, py, pz, dx, dy, dz) {
    const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    let ux = 0, uy = 1, uz = 0; if (Math.abs(dy) > 0.98) { uy = 0; uz = dy > 0 ? 1 : -1; }
    let rx = dy * uz - dz * uy, ry = dz * ux - dx * uz, rz = dx * uy - dy * ux; const r = 1 / Math.hypot(rx, ry, rz); rx *= r; ry *= r; rz *= r;
    ux = ry * dz - rz * dy; uy = rz * dx - rx * dz; uz = rx * dy - ry * dx;
    o[0] = rx; o[1] = ux; o[2] = -dx; o[3] = 0; o[4] = ry; o[5] = uy; o[6] = -dy; o[7] = 0; o[8] = rz; o[9] = uz; o[10] = -dz; o[11] = 0;
    o[12] = -(rx * px + ry * py + rz * pz); o[13] = -(ux * px + uy * py + uz * pz); o[14] = dx * px + dy * py + dz * pz; o[15] = 1; return o;
  }
  const hash = (a, b) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 1013, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  /** smooth noise over time, -1 .. 1 (sways, flickers, twitches) */
  const wave = (t, seed) => { const i = Math.floor(t), f = t - i, k = f * f * (3 - 2 * f); return lerp(hash(i, seed), hash(i + 1, seed), k) * 2 - 1; };
  const EASE = Object.assign({ outQuart: t => 1 - Math.pow(1 - t, 4), inCubic: t => t * t * t, inOutQuart: t => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2), hold: t => (t < 1 ? 0 : 1) }, V6.ease || {});
  const easing = e => (typeof e === 'function' ? e : EASE[e] || EASE.inOutCubic || (t => t));

  /* ============================================================ materials
     A material is a ramp of V6.PAL colours, dark to light, once for cold light (moon, sky)
     and once for warm light (fire, lantern), and how much light it gives back (albedo). */
  const PAL = V6.PAL, NIGHT = PAL.ladder.night, SL = PAL.slate, PL = PAL.plum, FL = PAL.flame, WD = PAL.wood, SK = PAL.skin, GR = PAL.groton, HR = PAL.hair, TP = PAL.topic;
  const K0 = NIGHT[0], K1 = NIGHT[1];
  const RAMPS = [], RAMP = {};
  const known = new Set(); (function walk(o) { if (typeof o === 'string') { if (o[0] === '#') known.add(o); } else for (const k in o) walk(o[k]); })(PAL);
  function ramp(name, d) {
    for (const c of d.cool.concat(d.warm || [])) if (!known.has(c)) warn('ramp ' + name + ': ' + c + ' is not in V6.PAL');
    const r = { name, cool: d.cool, warm: d.warm || d.cool, albedo: d.albedo === undefined ? 0.5 : d.albedo };
    if (RAMP[name] !== undefined) RAMPS[RAMP[name]] = r;
    else { if (RAMPS.length >= 64) { warn('no room for ramp ' + name); return 0; } RAMP[name] = RAMPS.length; RAMPS.push(r); }
    lutOld = true; return RAMP[name];
  }
  let lutOld = true;
  const cold = [K0, SL[0], SL[1], SL[2], SL[3], SL[4], SL[5], SL[6], SL[7], SL[8], SL[9]];
  ramp('ink', { cool: [K0, SL[0]], warm: [K0, PAL.deep], albedo: 0.02 });                                              // a hole, the dark behind the cage: it stays black in any light
  ramp('slate', { cool: cold, warm: [K0, PAL.deep, PL[1], PL[2], PL[3], PL[4], PL[5], PL[6], PL[7]], albedo: 0.42 });   // stone, ground, ice in the dark
  ramp('snow', { cool: cold, warm: [K0, PAL.deep, PL[1], PL[2], '#7a5a6a', PL[5], PL[6], '#f7cbc9', FL[5]], albedo: 0.95 });
  ramp('bone', { cool: cold, warm: [K0, PAL.deep, WD[0], PL[2], '#7a5a6a', '#a8707e', PL[5], PL[6], '#f7cbc9', FL[5]], albedo: 0.8 });   // the white of gear, paint, paper
  ramp('plum', { cool: [K0, SL[0], PL[1], HR[1], HR[2], HR[3], PL[4], PL[5], PL[6]], warm: [K0].concat(PL), albedo: 0.4 });   // cloth. Every ramp begins with the same black, or its things would still be there when all is dark
  ramp('wood', { cool: [K0, SL[0], SL[1], HR[1], HR[2], HR[3], PL[4], PL[5], PL[6]], warm: [K0, PAL.deep, WD[0], WD[1], WD[2], WD[3], WD[4], SK[1], SK[2], SK[3]], albedo: 0.42 });
  ramp('dark', { cool: [K0, SL[0], SL[1], SL[2], SL[3], SL[4], SL[5], SL[6]], warm: [K0, PAL.deep, PL[1], PL[2], PL[3], PL[4], PL[5]], albedo: 0.11 });   // black cloth, rubber, leather, iron
  ramp('steel', { cool: cold, warm: [K0, SL[0], SL[1], SL[2], PL[3], PL[4], PL[5], PL[6], FL[5]], albedo: 0.4 });
  ramp('rust', { cool: [K0, SL[0], SL[1], HR[1], PL[3], PL[4], PL[5]], warm: [K0, PAL.deep, WD[0], WD[1], WD[2], SK[0], SK[1], SK[2]], albedo: 0.3 });
  ramp('brass', { cool: [K0, SL[0], WD[0], WD[1], WD[2], WD[3], SK[1], SK[2], SK[3]], warm: [K0, PAL.deep, WD[0], WD[1], SK[0], SK[1], SK[2], SK[3]], albedo: 0.5 });
  ramp('tape', { cool: [K0, SL[0], WD[0], WD[1], WD[2], PL[4], PL[5], PL[6], PL[7]], warm: [K0, PAL.deep, WD[0], WD[1], WD[2], SK[0], SK[1], SK[2], SK[3]], albedo: 0.68 });   // old tape, straw, rope
  ramp('varnish', { cool: [K0, SL[0], PL[1], HR[1], PL[3], WD[3], WD[4], SK[1]], warm: [K0, PAL.deep, WD[0], '#591b38', WD[2], SK[0], SK[1], SK[2]], albedo: 0.36 });
  ramp('groton', { cool: [K0, SL[0], '#171129', '#3b2146', '#591b38', FL[0], TP.shared[1], TP.shared[2], TP.shared[3]], warm: [K0, PAL.deep, PAL.flameDeep, GR[0], GR[1], GR[2], GR[3], GR[4], FL[4]], albedo: 0.34 });
  ramp('plush', { cool: [K0, SL[0], '#171129', '#3b2146', '#66315c', '#9b4870', TP.shared[2]], warm: [K0, PAL.deep, PAL.flameDeep, '#591b38', FL[0], TP.shared[1], FL[1], FL[2], FL[3]], albedo: 0.26 });
  ramp('flame', { cool: [K0, PAL.deep, PAL.flameDeep, FL[0], FL[1], FL[2], FL[3], FL[4], FL[5]], albedo: 0.6 });         // fire, embers, lamps, coals: use it with glow
  ramp('ice', { cool: [K0, SL[0], SL[1], TP.rink[0], TP.rink[1], '#5680af', '#71a5ca', TP.rink[3], '#cde7ed'], warm: [K0, PAL.deep, PL[1], HR[2], PL[4], PL[5], PL[6], PL[7]], albedo: 0.6 });
  ramp('sky', { cool: NIGHT.concat(['#465d89']), warm: [K0, PAL.deep, PL[1], PL[2]], albedo: 0.3 });                      // the air at night, fog
  for (const k of ['rink', 'music', 'research', 'build', 'shared']) ramp(k, { cool: [K0, SL[0], k === 'music' || k === 'shared' ? '#171129' : SL[1]].concat(TP[k], FL[5]), albedo: 0.4 });
  G.ramp = ramp; G.ramps = RAMP;
  const rampNo = n => { if (typeof n === 'number') return n; const i = RAMP[n]; if (i === undefined) { warn('no ramp called ' + n); return RAMP.slate; } return i; };

  /* ============================================================= textures
     Drawn once into a V6.Surface, in "inks" and not in colours: an ink says which ramp and
     how light, so a scuff is lit like the thing it is on. A pixel left empty changes nothing. */
  const LAYER = 128, TEX = {}, TEXL = [];
  let texOld = true;
  /** ink(ramp or null (as the surface), shade (1 = as it is, 0 .. 2), { glow: 0..1 }) -> what to draw with */
  G.ink = (name, shade, o) => ((255 << 24) | (Math.round(clamp((o && o.glow) || 0, 0, 1) * 255) << 16) | (Math.round(clamp(shade === undefined ? 1 : shade, 0, 1.99) * 128) << 8) | (name === null || name === undefined ? 0 : rampNo(name) + 1)) >>> 0;
  G.hole = (128 << 24) >>> 0;                     // cuts through (a cage, a lace, a broken pane)
  /** tex(name, w, h, (t, ink) => ...): w and h of 8, 16, 32, 64, 128. t is a V6.Surface */
  G.tex = function (name, w, h, draw) {
    if (LAYER % w || LAYER % h) { warn('texture ' + name + ': the sides must be 8, 16, 32, 64, or 128'); return; }
    const s = new V6.Surface(w, h); draw(s, G.ink);
    const t = { name, w, h, s, no: TEX[name] ? TEX[name].no : TEXL.length };
    TEX[name] = t; TEXL[t.no] = t; texOld = true; return name;
  };
  const texNo = n => { if (!n) return 0; const t = TEX[n]; if (!t) { warn('no texture called ' + n); return 0; } return t.no + 1; };

  /* =============================================================== meshes
     Triangles, each corner with 14 numbers: place 3, normal 3, texture 2, ramp, shade, glow,
     layer, edge, gloss. Every method changes the mesh and gives it back, so they chain. */
  const ST = 14;
  function Mesh() { this.d = []; this._b = null; this._r = 0; }
  const P = Mesh.prototype;
  const PEN = { ramp: 'slate', shade: 1, glow: 0, gloss: 0, edge: 1 };
  function corner(m, x, y, z, nx, ny, nz, u, v) { m.d.push(x, y, z, nx, ny, nz, u, v, RAMP.slate, 1, 0, 0, 1, 0); }
  function tri(m, a, b, c, ua, ub, uc) {
    let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const l = Math.hypot(nx, ny, nz); if (l < 1e-12) return; nx /= l; ny /= l; nz /= l;
    corner(m, a[0], a[1], a[2], nx, ny, nz, ua[0], ua[1]); corner(m, b[0], b[1], b[2], nx, ny, nz, ub[0], ub[1]); corner(m, c[0], c[1], c[2], nx, ny, nz, uc[0], uc[1]);
  }
  /* a, b, c, d go round against the clock, seen from outside: bottom left, bottom right, top right, top left */
  function quad(m, a, b, c, d, u0, v0, u1, v1) {
    const A = [u0, v1], B = [u1, v1], C = [u1, v0], D = [u0, v0];
    if (u0 === undefined) { A[0] = D[0] = 0; B[0] = C[0] = 1; A[1] = B[1] = 1; C[1] = D[1] = 0; }
    tri(m, a, b, c, A, B, C); tri(m, a, c, d, A, C, D);
  }
  Object.defineProperty(P, 'tris', { get() { return this.d.length / ST / 3; } });
  P.touch = function () { this._b && (this._b.old = true); this._r = 0; return this; };
  P.clone = function () { const m = new Mesh(); m.d = this.d.slice(); return m; };
  P.add = function (...ms) { for (const m of ms) { if (!m) continue; const s = m.d, d = this.d; for (let i = 0; i < s.length; i++) d.push(s[i]); } return this.touch(); };
  /** warp((x, y, z) => [x, y, z] ) moves every corner; the normals are made again, flat or smooth as they were */
  P.warp = function (fn, deg) { const d = this.d; for (let i = 0; i < d.length; i += ST) { const p = fn(d[i], d[i + 1], d[i + 2]); d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; } this.flat(); if (deg === undefined ? this._s : deg) this.smooth(deg === undefined ? this._s : deg); return this.touch(); };
  P.move = function (x, y, z) { const d = this.d; for (let i = 0; i < d.length; i += ST) { d[i] += x; d[i + 1] += y || 0; d[i + 2] += z || 0; } return this.touch(); };
  P.turn = function (rx, ry, rz) {
    const m = compose(M4(), 0, 0, 0, qEuler([0, 0, 0, 1], rx || 0, ry || 0, rz || 0), 1, 1, 1), d = this.d, o = [0, 0, 0];
    for (let i = 0; i < d.length; i += ST) { point(o, m, d[i], d[i + 1], d[i + 2]); d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; point(o, m, d[i + 3], d[i + 4], d[i + 5]); d[i + 3] = o[0]; d[i + 4] = o[1]; d[i + 5] = o[2]; }
    return this.touch();
  };
  P.scale = function (x, y, z) {
    if (y === undefined) y = z = x; const d = this.d;
    for (let i = 0; i < d.length; i += ST) { d[i] *= x; d[i + 1] *= y; d[i + 2] *= z; const a = d[i + 3] / x, b = d[i + 4] / y, c = d[i + 5] / z, l = 1 / (Math.hypot(a, b, c) || 1); d[i + 3] = a * l; d[i + 4] = b * l; d[i + 5] = c * l; }
    if (x * y * z < 0) flipFaces(d); return this.touch();
  };
  function flipFaces(d) { for (let i = 0; i < d.length; i += ST * 3) for (let k = 0; k < ST; k++) { const t = d[i + ST + k]; d[i + ST + k] = d[i + ST * 2 + k]; d[i + ST * 2 + k] = t; } }
  /** a mirrored copy ('x': left and right change places); both(axis): this and its mirror image in one */
  P.mirror = function (ax) { return this.clone().scale(ax === 'x' || !ax ? -1 : 1, ax === 'y' ? -1 : 1, ax === 'z' ? -1 : 1); };
  P.both = function (ax) { return this.add(this.mirror(ax)); };
  P.inside = function () { const d = this.d; flipFaces(d); for (let i = 0; i < d.length; i += ST) { d[i + 3] *= -1; d[i + 4] *= -1; d[i + 5] *= -1; } return this.touch(); };   // turned inside out: a room from a box
  /** a second skin, facing the other way: for cloth, a lid, a pane seen from both sides */
  P.twoSided = function () { return this.add(this.clone().inside()); };
  /** paint(ramp, shade, { glow, gloss, edge, only: (x, y, z, nx, ny, nz) => bool }): only looks at a triangle's middle */
  P.paint = function (name, shade, o) {
    o = o || {}; const d = this.d, r = name === null || name === undefined ? -1 : rampNo(name);
    for (let i = 0; i < d.length; i += ST * 3) {
      if (o.only) { const j = i + ST, k = j + ST; if (!o.only((d[i] + d[j] + d[k]) / 3, (d[i + 1] + d[j + 1] + d[k + 1]) / 3, (d[i + 2] + d[j + 2] + d[k + 2]) / 3, d[i + 3], d[i + 4], d[i + 5])) continue; }
      for (let c = 0; c < 3; c++) { const q = i + c * ST; if (r >= 0) d[q + 8] = r; if (shade !== undefined) d[q + 9] = shade; if (o.glow !== undefined) d[q + 10] = o.glow; if (o.gloss !== undefined) d[q + 13] = o.gloss; if (o.edge !== undefined) d[q + 12] = o.edge ? 1 : 0; }
    }
    return this.touch();
  };
  /** tint((x, y, z, nx, ny, nz) => times): shades corner by corner: dirt at the foot, the dark under an arm */
  P.tint = function (fn) { const d = this.d; for (let i = 0; i < d.length; i += ST) d[i + 9] = clamp(d[i + 9] * fn(d[i], d[i + 1], d[i + 2], d[i + 3], d[i + 4], d[i + 5]), 0, 1.99); return this.touch(); };
  P.glow = function (fn) { const d = this.d; for (let i = 0; i < d.length; i += ST) d[i + 10] = clamp(typeof fn === 'number' ? fn : fn(d[i], d[i + 1], d[i + 2]), 0, 1); return this.touch(); };
  /** tex(name, { map: 'box' (default), 'fit', 'x' | 'y' | 'z' (thrown on along that axis), px: 40, n: [1, 1], at: [0, 0], only })
      box: px texels a metre, whatever the face. fit: the shape's own 0..1, n times across and down */
  P.tex = function (name, o) {
    o = o || {}; const no = texNo(name), t = TEX[name], d = this.d, px = o.px || 40, n = o.n || [1, 1], at = o.at || [0, 0], map = o.map || 'box';
    for (let i = 0; i < d.length; i += ST * 3) {
      if (o.only) { const j = i + ST, k = j + ST; if (!o.only((d[i] + d[j] + d[k]) / 3, (d[i + 1] + d[j + 1] + d[k + 1]) / 3, (d[i + 2] + d[j + 2] + d[k + 2]) / 3, d[i + 3], d[i + 4], d[i + 5])) continue; }
      const ax = Math.abs(d[i + 3]), ay = Math.abs(d[i + 4]), az = Math.abs(d[i + 5]);
      const face = map === 'box' ? (ay > ax && ay >= az ? 'y' : ax > az ? 'x' : 'z') : map;
      for (let c = 0; c < 3; c++) {
        const q = i + c * ST; d[q + 11] = no; if (!t) continue;
        if (map === 'fit') { d[q + 6] = (d[q + 6] * n[0] * t.w + at[0]) / LAYER; d[q + 7] = (d[q + 7] * n[1] * t.h + at[1]) / LAYER; continue; }
        const x = d[q], y = d[q + 1], z = d[q + 2];
        d[q + 6] = ((face === 'x' ? (d[i + 3] < 0 ? z : -z) : face === 'z' && d[i + 5] < 0 && map === 'box' ? -x : x) * px + at[0]) / LAYER;
        d[q + 7] = ((face === 'y' ? z : -y) * px + at[1]) / LAYER;
      }
    }
    return this.touch();
  };
  P.flat = function () {
    const d = this.d;
    for (let i = 0; i < d.length; i += ST * 3) {
      const b = i + ST, c = b + ST, ux = d[b] - d[i], uy = d[b + 1] - d[i + 1], uz = d[b + 2] - d[i + 2], vx = d[c] - d[i], vy = d[c + 1] - d[i + 1], vz = d[c + 2] - d[i + 2];
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = 1 / (Math.hypot(x, y, z) || 1); x *= l; y *= l; z *= l;
      for (let k = i; k <= c; k += ST) { d[k + 3] = x; d[k + 4] = y; d[k + 5] = z; }
    }
    this._s = 0; return this.touch();
  };
  /** smooth(deg): faces that meet at less than deg share their light (default 50) */
  P.smooth = function (deg) {
    this.flat(); deg = deg === undefined ? 50 : deg; const d = this.d, map = new Map(), lim = Math.cos(deg * RAD), n = d.length / ST;
    const key = i => Math.round(d[i] * 2000) + '_' + Math.round(d[i + 1] * 2000) + '_' + Math.round(d[i + 2] * 2000);
    const F = new Float32Array(n * 3), A = new Float32Array(n);
    for (let v = 0; v < n; v++) {
      const i = v * ST; F[v * 3] = d[i + 3]; F[v * 3 + 1] = d[i + 4]; F[v * 3 + 2] = d[i + 5];
      const t = v - v % 3, e = (t + (v + 1) % 3) * ST, f = (t + (v + 2) % 3) * ST;                             // weighed by the corner's angle, so the cut of the triangles does not show
      const ax = d[e] - d[i], ay = d[e + 1] - d[i + 1], az = d[e + 2] - d[i + 2], bx = d[f] - d[i], by = d[f + 1] - d[i + 1], bz = d[f + 2] - d[i + 2];
      A[v] = Math.acos(clamp((ax * bx + ay * by + az * bz) / ((Math.hypot(ax, ay, az) * Math.hypot(bx, by, bz)) || 1), -1, 1));
      const k = key(i); let l = map.get(k); if (!l) map.set(k, l = []); l.push(v);
    }
    for (const l of map.values()) for (const v of l) {
      let x = 0, y = 0, z = 0;
      for (const w of l) if (F[v * 3] * F[w * 3] + F[v * 3 + 1] * F[w * 3 + 1] + F[v * 3 + 2] * F[w * 3 + 2] >= lim) { x += F[w * 3] * A[w]; y += F[w * 3 + 1] * A[w]; z += F[w * 3 + 2] * A[w]; }
      const s = 1 / (Math.hypot(x, y, z) || 1), i = v * ST; d[i + 3] = x * s; d[i + 4] = y * s; d[i + 5] = z * s;
    }
    this._s = deg; return this.touch();
  };
  /** rough(by, seed): every corner off its place by up to that much: hewn, not made. Corners that touch stay together */
  P.rough = function (by, seed) { const r = (x, y, z, k) => (hash(Math.round(x * 500) + Math.round(y * 500) * 7919, Math.round(z * 500) * 31 + k + (seed || 0) * 977) * 2 - 1) * by; return this.warp((x, y, z) => [x + r(x, y, z, 1), y + r(x, y, z, 2), z + r(x, y, z, 3)]); };
  P.bounds = function () { const d = this.d, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < d.length; i += ST) for (let k = 0; k < 3; k++) { if (d[i + k] < b[k]) b[k] = d[i + k]; if (d[i + k] > b[k + 3]) b[k + 3] = d[i + k]; } return b; };

  /* the shapes. Metres, y up, round their own middle unless it says otherwise. The front is +z. */
  G.mesh = () => new Mesh();
  G.merge = (...a) => { const m = new Mesh(); m.add(...[].concat(...a)); return m; };
  G.tri = (a, b, c) => { const m = new Mesh(); tri(m, a, b, c, [0, 1], [1, 1], [0.5, 0]); return m; };
  G.quad = (a, b, c, d) => { const m = new Mesh(); quad(m, a, b, c, d); return m; };
  /** plane(w, h, nx, ny): upright, facing +z.  floor(w, d, nx, nz): lying, facing up */
  G.plane = (w, h, nx, ny) => { const m = new Mesh(); nx = nx || 1; ny = ny || 1; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x0 = (i / nx - 0.5) * w, x1 = ((i + 1) / nx - 0.5) * w, y0 = (0.5 - (j + 1) / ny) * h, y1 = (0.5 - j / ny) * h; quad(m, [x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], i / nx, j / ny, (i + 1) / nx, (j + 1) / ny); } return m; };
  G.floor = (w, d, nx, nz) => G.plane(w, d, nx, nz).turn(-90, 0, 0);
  /** box(w, h, d, bevel): a bevel gives the edges a face of their own, and that face catches the light */
  G.box = function (w, h, d, bevel) {
    const m = new Mesh(), x = w / 2, y = h / 2, z = d / 2, b = bevel || 0, X = x - b, Y = y - b, Z = z - b;
    quad(m, [-X, -Y, z], [X, -Y, z], [X, Y, z], [-X, Y, z]); quad(m, [X, -Y, -z], [-X, -Y, -z], [-X, Y, -z], [X, Y, -z]);
    quad(m, [x, -Y, Z], [x, -Y, -Z], [x, Y, -Z], [x, Y, Z]); quad(m, [-x, -Y, -Z], [-x, -Y, Z], [-x, Y, Z], [-x, Y, -Z]);
    quad(m, [-X, y, Z], [X, y, Z], [X, y, -Z], [-X, y, -Z]); quad(m, [-X, -y, -Z], [X, -y, -Z], [X, -y, Z], [-X, -y, Z]);
    if (b) for (const s of [-1, 1]) for (const t of [-1, 1]) {
      const e = (a, bb, c, dd) => { if (s * t > 0) quad(m, a, bb, c, dd); else quad(m, bb, a, dd, c); };
      e([X * s, -Y, z * t], [x * s, -Y, Z * t], [x * s, Y, Z * t], [X * s, Y, z * t]);
      e([-X, y * s, Z * t], [-X, Y * s, z * t], [X, Y * s, z * t], [X, y * s, Z * t]);
      e([x * s, Y * t, -Z], [X * s, y * t, -Z], [X * s, y * t, Z], [x * s, Y * t, Z]);
      for (const r of [-1, 1]) { const A = [x * s, Y * r, Z * t], B = [X * s, y * r, Z * t], C = [X * s, Y * r, z * t]; if (s * t * r > 0) tri(m, A, B, C, [0, 0], [1, 0], [0, 1]); else tri(m, A, C, B, [0, 0], [1, 0], [0, 1]); }
    }
    return m;
  };
  /** lathe([[r, y], ...] from the bottom up, segments, { from: 0, to: 360 }): round the y axis */
  G.lathe = function (prof, seg, o) {
    o = o || {}; seg = seg || 10; const m = new Mesh(), a0 = (o.from || 0) * RAD, a1 = (o.to === undefined ? 360 : o.to) * RAD, n = prof.length - 1;
    for (let j = 0; j < n; j++) for (let i = 0; i < seg; i++) {
      const a = a0 + (a1 - a0) * i / seg, b = a0 + (a1 - a0) * (i + 1) / seg, p = prof[j], q = prof[j + 1];
      const at = (r, y, t) => [Math.sin(t) * r, y, Math.cos(t) * r];
      quad(m, at(p[0], p[1], a), at(p[0], p[1], b), at(q[0], q[1], b), at(q[0], q[1], a), i / seg, 1 - (j + 1) / n, (i + 1) / seg, 1 - j / n);
    }
    return o.flat ? m : m.smooth(o.smooth);
  };
  /** cyl(r, h, segments, { top: the radius up there, open: no lids, flat }).  cone(r, h, segments).  ball(r, segments, rings) */
  G.cyl = (r, h, seg, o) => { o = o || {}; const t = o.top === undefined ? r : o.top; return G.lathe((o.open ? [] : [[0, -h / 2]]).concat([[r, -h / 2], [t, h / 2]], o.open ? [] : [[0, h / 2]]), seg || 8, o); };
  G.cone = (r, h, seg, o) => G.cyl(r, h, seg, Object.assign({ top: 0 }, o));
  G.ball = (r, seg, rings, o) => { rings = rings || 6; const p = []; for (let i = 0; i <= rings; i++) { const a = Math.PI * (i / rings - 0.5); p.push([Math.cos(a) * r, Math.sin(a) * r]); } p[0][0] = p[rings][0] = 0; return G.lathe(p, seg || 8, o); };
  /** capsule(r, length between the two round ends, segments) */
  G.capsule = (r, len, seg, o) => { const p = [], k = 3; for (let i = 0; i <= k; i++) { const a = Math.PI / 2 * (i / k - 1); p.push([i ? Math.cos(a) * r : 0, Math.sin(a) * r - len / 2]); } for (let i = 0; i <= k; i++) { const a = Math.PI / 2 * (i / k); p.push([i < k ? Math.cos(a) * r : 0, Math.sin(a) * r + len / 2]); } return G.lathe(p, seg || 8, o); };
  function frames(pts, up) {                    // a steady frame along a path
    const n = pts.length, F = []; let u = up || null;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const l = 1 / (Math.hypot(tx, ty, tz) || 1); tx *= l; ty *= l; tz *= l;
      if (!u) u = Math.abs(ty) < 0.9 ? [0, 1, 0] : [0, 0, 1];
      const base = up || u, d = base[0] * tx + base[1] * ty + base[2] * tz; let x = base[0] - tx * d, y = base[1] - ty * d, z = base[2] - tz * d; const k = 1 / (Math.hypot(x, y, z) || 1); u = [x * k, y * k, z * k];
      F.push({ p: pts[i], u, s: [ty * u[2] - tz * u[1], tz * u[0] - tx * u[2], tx * u[1] - ty * u[0]] });
    }
    return F;
  }
  function skin(m, rings, closed, caps) {       // rings of the same number of points, one after another
    const n = rings.length, k = rings[0].length, last = closed ? n : n - 1;
    for (let j = 0; j < last; j++) for (let i = 0; i < k; i++) { const A = rings[j], B = rings[(j + 1) % n], i2 = (i + 1) % k; quad(m, A[i], A[i2], B[i2], B[i], i / k, 1 - (j + 1) / last, (i + 1) / k, 1 - j / last); }
    if (!closed && caps !== false) for (const e of [0, 1]) {
      const R = rings[e ? n - 1 : 0], c = [0, 0, 0]; for (const p of R) { c[0] += p[0] / k; c[1] += p[1] / k; c[2] += p[2] / k; }
      for (let i = 0; i < k; i++) { const i2 = (i + 1) % k; if (e) tri(m, R[i], R[i2], c, [0, 1], [1, 1], [0.5, 0]); else tri(m, R[i2], R[i], c, [0, 1], [1, 1], [0.5, 0]); }
    }
    return m;
  }
  /** tube([[x, y, z], ...], r or (0..1) => r, segments, { closed, open }): a bent pipe, a cable, an arm, a cage bar */
  G.tube = function (pts, r, seg, o) {
    o = o || {}; seg = seg || 6; const F = frames(o.closed ? [pts[pts.length - 1]].concat(pts, [pts[0]]) : pts), n = pts.length, R = [];
    const use = o.closed ? F.slice(1, -1) : F;
    use.forEach((f, j) => { const q = typeof r === 'function' ? r(j / (n - 1)) : r, ring = []; for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a) * q, s = Math.sin(a) * q; ring.push([f.p[0] + f.u[0] * c + f.s[0] * s, f.p[1] + f.u[1] * c + f.s[1] * s, f.p[2] + f.u[2] * c + f.s[2] * s]); } R.push(ring); });
    const m = skin(new Mesh(), R, o.closed, !o.open); return o.flat ? m : m.smooth(o.smooth);
  };
  /** strap(points, width, thickness, up): a flat band along a path: a belt, a stick's shaft, tape. up is the way its flat side faces */
  G.strap = function (pts, w, t, up) { const R = frames(pts, up || [0, 0, 1]).map(f => [[w / 2, t / 2], [w / 2, -t / 2], [-w / 2, -t / 2], [-w / 2, t / 2]].map(q => [0, 1, 2].map(k => f.p[k] + f.s[k] * q[0] + f.u[k] * q[1]))); return skin(new Mesh(), R); };
  G.ring = (R, r, seg, seg2, o) => { const p = []; seg = seg || 12; for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2; p.push([Math.cos(a) * R, Math.sin(a) * R, 0]); } return G.tube(p, r, seg2 || 5, Object.assign({ closed: true }, o)); };
  /** the points of something that hangs from a to b and sags by drop */
  G.sag = (a, b, drop, n) => { const p = []; n = n || 6; for (let i = 0; i <= n; i++) { const t = i / n; p.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) - drop * 4 * t * (1 - t), lerp(a[2], b[2], t)]); } return p; };
  /** loft([{ at: [x, y, z], w, d, round: 1 (oval) .. 0 (a box), turn: [rx, ry, rz] }, ...] from the bottom up, segments, { caps, flat, smooth }):
      a body through cross-sections: pads, boots, a glove, a jersey, a mask. w is across x, d across z */
  G.loft = function (rings, seg, o) {
    o = o || {}; seg = seg || 8;
    const R = rings.map(g => {
      const e = 2 / lerp(9, 2, g.round === undefined ? 1 : g.round), out = [], q = g.turn ? compose(M4(), 0, 0, 0, qEuler([0, 0, 0, 1], g.turn[0] || 0, g.turn[1] || 0, g.turn[2] || 0), 1, 1, 1) : null, at = g.at || [0, 0, 0];
      for (let i = 0; i < seg; i++) { const a = (i + 0.5) / seg * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), p = [Math.sign(s) * Math.pow(Math.abs(s), e) * g.w / 2, 0, Math.sign(c) * Math.pow(Math.abs(c), e) * g.d / 2]; if (g.bend) p[1] += g.bend * (1 - Math.pow(p[0] * 2 / g.w, 2)); if (q) point(p, q, p[0], p[1], p[2]); out.push([p[0] + at[0], p[1] + at[1], p[2] + at[2]]); }
      return out;
    });
    const m = skin(new Mesh(), R, false, o.caps); return o.flat ? m : m.smooth(o.smooth);
  };
  /** extrude([[x, y], ...] against the clock, depth, { bevel }): an outline with thickness, its face to +z */
  G.extrude = function (pts, depth, o) {
    o = o || {}; let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; }); if (area < 0) pts = pts.slice().reverse();
    const m = new Mesh(), z = depth / 2, n = pts.length, T = ears(pts), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), W = Math.max(...xs) - x0 || 1, H = Math.max(...ys) - y0 || 1;
    const uv = p => [(p[0] - x0) / W, 1 - (p[1] - y0) / H], b = o.bevel || 0;
    const inn = b ? pts.map((p, i) => { const a = pts[(i + n - 1) % n], c = pts[(i + 1) % n]; let ax = p[1] - a[1], ay = a[0] - p[0], bx = c[1] - p[1], by = p[0] - c[0]; const la = 1 / (Math.hypot(ax, ay) || 1), lb = 1 / (Math.hypot(bx, by) || 1); ax *= la; ay *= la; bx *= lb; by *= lb; let x = ax + bx, y = ay + by; const l = Math.hypot(x, y) || 1, k = b / Math.max(0.35, (l / 2)) / l; return [p[0] - x * k, p[1] - y * k]; }) : pts;
    for (const t of T) { const A = inn[t[0]], B = inn[t[1]], C = inn[t[2]]; tri(m, [A[0], A[1], z], [B[0], B[1], z], [C[0], C[1], z], uv(A), uv(B), uv(C)); tri(m, [B[0], B[1], -z], [A[0], A[1], -z], [C[0], C[1], -z], uv(B), uv(A), uv(C)); }
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n], pi = inn[i], qi = inn[(i + 1) % n], Z = z - b;
      quad(m, [q[0], q[1], -Z], [q[0], q[1], Z], [p[0], p[1], Z], [p[0], p[1], -Z]); if (!b) continue;
      quad(m, [p[0], p[1], Z], [q[0], q[1], Z], [qi[0], qi[1], z], [pi[0], pi[1], z]); quad(m, [q[0], q[1], -Z], [p[0], p[1], -Z], [pi[0], pi[1], -z], [qi[0], qi[1], -z]);
    }
    return m;
  };
  function ears(p) {
    const idx = p.map((_, i) => i), out = []; let guard = 0;
    const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    while (idx.length > 3 && guard++ < 4000) {
      let cut = false;
      for (let i = 0; i < idx.length; i++) {
        const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length], A = p[a], B = p[b], C = p[c];
        if (cr(A, B, C) <= 1e-12) continue;
        if (idx.some(k => k !== a && k !== b && k !== c && cr(A, B, p[k]) >= 0 && cr(B, C, p[k]) >= 0 && cr(C, A, p[k]) >= 0)) continue;
        out.push([a, b, c]); idx.splice(i, 1); cut = true; break;
      }
      if (!cut) { idx.splice(0, 1); }
    }
    if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
    return out;
  }

  /* =================================================================== GL */
  let gl = null, cv = null, tried = false, lost = false, gen = 1, prog = null;
  const HEAD = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DShadow;\n';
  const BAY = 'const int B4[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);\nfloat bay(ivec2 p){ return (float(B4[(p.x & 3) | ((p.y & 3) << 2)]) + .5) / 16.; }\n';
  const MAXJ = 48;
  const VS = HEAD + `
layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aU; layout(location=3) in vec4 aC; layout(location=4) in vec4 aJ;
uniform vec4 uB[${MAXJ * 3}]; uniform mat4 uVP;
out vec3 vP; out vec3 vN; out vec2 vU; out vec3 vS; flat out ivec3 vR;
void main(){
  int a = int(aJ.x * 255. + .5) * 3, b = int(aJ.y * 255. + .5) * 3; float w = aJ.z;
  vec4 r0 = uB[a], r1 = uB[a+1], r2 = uB[a+2];
  if (w > 0.) { r0 = mix(r0, uB[b], w); r1 = mix(r1, uB[b+1], w); r2 = mix(r2, uB[b+2], w); }
  vec4 p = vec4(aP, 1.); vP = vec3(dot(r0, p), dot(r1, p), dot(r2, p));
  vN = vec3(dot(r0.xyz, aN.xyz), dot(r1.xyz, aN.xyz), dot(r2.xyz, aN.xyz));
  vU = aU; vS = vec3(aC.y * 2., aC.z, aJ.w); vR = ivec3(int(aC.x * 255. + .5), int(aC.w * 255. + .5), aN.w > .5 ? 1 : 0);
  gl_Position = uVP * vec4(vP, 1.);
}`;
  const FS_DEPTH = HEAD + 'in vec2 vU; flat in ivec3 vR; uniform sampler2DArray uT;\nvoid main(){ if (vR.y > 0) { float a = texture(uT, vec3(vU, float(vR.y - 1))).a; if (a > .3 && a < .8) discard; } }';
  /* the light of the scene, shared by everything that is lit */
  const LIGHT = `
uniform vec4 uAmb;                      // from above, from below, how warm
uniform vec4 uMoonD, uMoonC;            // towards the moon; light, how warm, has a shadow map
uniform vec4 uPt[3], uPc[3];            // place, reach; light, how warm, has the shadow map
uniform vec4 uSpP, uSpD, uSpC;          // place, reach; direction, cos of the edge; light, how warm, cos of the core, has a shadow map
uniform mat4 uShM, uShP, uShS; uniform vec3 uShT;
uniform sampler2DShadow uZM, uZP, uZS; uniform vec3 uEye;
float shade3(sampler2DShadow z, mat4 m, vec3 p, vec3 n, float off, float bias){
  vec4 s = m * vec4(p + n * off, 1.); if (s.w <= 0.) return 1.;
  vec3 q = s.xyz / s.w * .5 + .5; if (q.x <= .002 || q.y <= .002 || q.x >= .998 || q.y >= .998 || q.z >= 1.) return 1.;
  return smoothstep(.25, .75, texture(z, vec3(q.xy, q.z - bias)));
}
/* a fire is no point: its shadows get softer edges, and in this picture soft means dithered */
float shadeF(sampler2DShadow z, mat4 m, vec3 p, vec3 n, float off, float bias){
  vec4 s = m * vec4(p + n * off * 2., 1.); if (s.w <= 0.) return 1.;
  vec3 q = s.xyz / s.w * .5 + .5; if (q.x <= .01 || q.y <= .01 || q.x >= .99 || q.y >= .99 || q.z >= 1.) return 1.;
  float a = bay(ivec2(gl_FragCoord.xy)) * 6.2832, f = 0.; vec2 e = vec2(cos(a), sin(a)) * .0075; q.z -= bias * 1.6;
  f += texture(z, vec3(q.xy + e, q.z)) + texture(z, vec3(q.xy - e, q.z)) + texture(z, vec3(q.xy + vec2(-e.y, e.x) * .5, q.z)) + texture(z, vec3(q.xy + vec2(e.y, -e.x) * .5, q.z)); return f * .25;
}
float reach(float d, float r){ float k = clamp(1. - pow(d / r, 4.), 0., 1.); return k * k / (d * d + .35); }
float spotAt(vec3 p, vec3 n, float nl, out float a){                      // the lantern: a soft edge, a bright core, a ring round it
  vec3 l = uSpP.xyz - p; float d = length(l); l /= d; float c = dot(-l, uSpD.xyz);
  a = smoothstep(uSpD.w, mix(uSpD.w, uSpC.z, .55), c) * (.55 + .45 * smoothstep(uSpC.z, 1., c)) * reach(d, uSpP.w) * uSpC.x;
  if (a <= 0.) return 0.;
  if (nl > .5) a *= max(dot(n, l), 0.);
  if (uSpC.w > .5 && a > 0.) a *= shade3(uZS, uShS, p, n * nl, d * uShT.z, .0004);
  return a;
}
/* -> light, warm light. nl 1: a surface; 0: something in the air. spec: the light that a wet or polished thing throws back */
vec2 lightAt(vec3 p, vec3 n, float nl, float gloss, out float spec){
  vec3 v = normalize(uEye - p); spec = 0.; float pw = mix(18., 90., gloss);
  float e = nl > .5 ? mix(uAmb.y, uAmb.x, n.y * .5 + .5) : (uAmb.x + uAmb.y) * .5; vec2 y = vec2(e, e * uAmb.z);
  if (uMoonC.x > 0.) { float k = nl > .5 ? max(dot(n, uMoonD.xyz), 0.) : .5;
    if (k > 0.) { k *= uMoonC.x; if (uMoonC.z > .5) k *= shade3(uZM, uShM, p, n * nl, uShT.x, .0012); y += vec2(k, k * uMoonC.y); if (gloss > 0.) spec += k * pow(max(dot(n, normalize(uMoonD.xyz + v)), 0.), pw); } }
  for (int i = 0; i < 3; i++) { if (uPc[i].x <= 0.) continue;
    vec3 l = uPt[i].xyz - p; float d = length(l); l /= d; float a = reach(d, uPt[i].w) * uPc[i].x * (nl > .5 ? max(dot(n, l) * .92 + .08, 0.) : .6);
    if (a <= .0002) continue; if (uPc[i].z > .5) a *= shadeF(uZP, uShP, p, n * nl, d * uShT.y, .0006);
    y += vec2(a, a * uPc[i].y); if (gloss > 0.) spec += a * pow(max(dot(n, normalize(l + v)), 0.), pw); }
  if (uSpC.x > 0.) { float a; spotAt(p, n, nl, a); y += vec2(a, a * uSpC.y); if (gloss > 0. && a > 0.) spec += a * pow(max(dot(n, normalize(normalize(uSpP.xyz - p) + v)), 0.), pw); }
  return y;
}`;
  const OUTS = 'layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;\n';      // how light (as the eye sees it), ramp, how warm, outline | normal seen from the eye, glow
  const FS = HEAD + BAY + LIGHT + OUTS + `
in vec3 vP; in vec3 vN; in vec2 vU; in vec3 vS; flat in ivec3 vR;
uniform sampler2DArray uT; uniform sampler2D uInfo, uPic; uniform vec4 uNode, uNod2; uniform vec4 uFog; uniform mat3 uView; uniform float uExp;
void main(){
  if (uNode.w < 1. && bay(ivec2(gl_FragCoord.xy)) >= uNode.w) discard;
  float ramp = float(vR.x), sh = vS.x * uNode.y, gw = vS.y, gl = vS.z;
  if (vR.y > 0) { vec4 t = texture(uT, vec3(vU, float(vR.y - 1)));
    if (t.a > .8) { if (t.r > 0.) ramp = floor(t.r * 255. + .5) - 1.; sh *= t.g * 1.9922; gw = max(gw, t.b); } else if (t.a > .3) discard; }
  if (uNode.x >= 0.) ramp = uNode.x;
  gw = clamp(gw * uNod2.y + uNode.z, 0., 1.);
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  if (uNod2.x > .5) { o0 = vec4(texture(uPic, vU).a, 254. / 255., 1., 0.); o1 = vec4(uView * n * .5 + .5, 1.); return; }        // a picture of another camera, colour by colour
  float spec; vec2 y = lightAt(vP, n, 1., gl, spec);
  float alb = texelFetch(uInfo, ivec2(int(ramp), 0), 0).r;
  float warm = y.x > 0. ? y.y / y.x : 0., Y = y.x * alb * sh + spec * gl * 1.6;
  float d = length(uEye - vP), f = 1. - exp(-pow(max(d - uFog.x, 0.) * uFog.y, 2.));
  Y *= uExp; float L = pow(Y, 1. / 3.);
  L = mix(L, uFog.z, f); if (f > .6) { ramp = uFog.w; }
  float g = gw * (1. - f * .6); if (g > L) { L = g; warm = max(warm, uNod2.z); }
  o0 = vec4(clamp(L, 0., 1.), ramp / 255., warm, float(vR.z) * uNod2.w); o1 = vec4(uView * n * .5 + .5, g);
}`;
  const VS_SKY = HEAD + 'out vec2 vQ; void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vQ = p; gl_Position = vec4(p, 1., 1.); }';
  /* the sky: a gradient, stars that stay on their pixels, a moon with a few seas */
  const FS_SKY = HEAD + BAY + OUTS + `
in vec2 vQ; uniform mat4 uInv; uniform vec4 uSky, uSk2, uMd, uFog; uniform float uTime; uniform vec2 uSize; uniform mat3 uView;
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec4 a = uInv * vec4(vQ, 1., 1.), b = uInv * vec4(vQ, -1., 1.); vec3 d = normalize(a.xyz / a.w - b.xyz / b.w);
  float k = clamp(d.y * 1.6, 0., 1.), L = mix(uSky.y, uSky.x, sqrt(k)), ramp = uSky.z, warm = 0., g = 0.;
  vec3 m = uMd.xyz; float c = dot(d, m), r = uMd.w;
  if (r > 0.) { float q = acos(clamp(c, -1., 1.)) / r; L += .16 * uSk2.y * exp(-max(q - 1., 0.) * 1.1);
    if (q < 1.) { vec3 x = normalize(cross(vec3(0., 1., 0.), m)), y = cross(m, x); vec2 p = vec2(dot(d, x), dot(d, y)) / sin(r); float s = 0.;
      s += smoothstep(.42, .3, length(p - vec2(-.28, .22))) + smoothstep(.34, .22, length(p - vec2(.18, .38))) + smoothstep(.3, .2, length(p - vec2(.3, -.1))) + smoothstep(.2, .12, length(p - vec2(-.35, -.38)));
      L = uSk2.y * (.93 - .11 * min(s, 1.) - .1 * smoothstep(.75, 1., length(p))); ramp = uSk2.z; g = L; } }
  if (g <= 0. && uSky.w > 0. && d.y > 0.) { vec2 uv = vec2(atan(d.x, d.z) * 40., asin(d.y) * 46.), i = floor(uv), f = fract(uv); float e = h2(i);
    vec2 w = vec2(h2(i + 7.1), h2(i + 3.7)) * .8 + .1; vec2 px = fwidth(uv);
    if (e < uSky.w * .22 && abs(f.x - w.x) < px.x * .5 && abs(f.y - w.y) < px.y * .5) { float t = h2(i + 1.3); L = .5 + .4 * t * t + .08 * sin(uTime * (1. + t * 2.) + e * 400.); ramp = uSk2.z; g = L; } }
  if (uSk2.w > 0. && g <= 0.) L = max(L, uFog.z * uSk2.w * (1. - k));
  o0 = vec4(clamp(L, 0., 1.), ramp / 255., warm, 0.); o1 = vec4(.5, .5, 1., g);
}`;
  /* flames: one upright card that turns to the eye; seven tongues, each with a root, a sway, and a point, drawn at 12 pictures a second.
     Now and then a tip comes off and rises. Nothing gets near the edges of the card, so it never looks cut out. The tallest tip is as high as uFl.x says */
  const VS_FLAME = HEAD + 'uniform mat4 uVP; uniform vec4 uF, uFs; uniform vec3 uFr; out vec2 vQ; void main(){ vec2 q = vec2(float(gl_VertexID & 1) * 2. - 1., float(gl_VertexID >> 1)); vQ = q; gl_Position = uVP * vec4(uF.xyz + uFr * q.x * uFs.x * .5 + vec3(0., q.y * uFs.y, 0.), 1.); }';
  const FS_FLAME = HEAD + OUTS + `
in vec2 vQ; uniform vec4 uF, uFs, uFl;                                    // uFs: w, h, seed, time   uFl: how high 0..1, ramp, how bright, how wild
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main(){
  float hw = uFs.x / uFs.y * .5, t = uFs.w, sd = uFs.z, H = min(uFl.x, .97), wild = uFl.w; vec2 p = vec2(vQ.x * hw, vQ.y); if (p.y > H) discard;
  float f = 0., ed = (ns(vec2(p.x * 16. + sd, p.y * 9. - t * 3.4)) - .5) * .05 * smoothstep(0., .12, p.y);
  for (int i = 0; i < 7; i++) {
    float k = float(i), r = h2(vec2(k * 1.7 + .3, sd)), s = t * (.55 + .5 * r) + r * 9., n = floor(s), ph = s - n, tall, x0;
    if (i == 0) { tall = H * (.93 + .05 * sin(t * 5. + sd) + .02 * sin(t * 13.)); x0 = hw * .16 * sin(t * .9 + sd * 5.); }              // one always reaches up to where the fire stands
    else { x0 = (h2(vec2(n + k * 7.3, sd + 2.)) * 2. - 1.) * hw * .6; tall = H * (1. - .5 * abs(x0) / hw) * (.62 + .3 * h2(vec2(n, k + sd))) * smoothstep(0., .3, ph) * (1. - .75 * smoothstep(.6, 1., ph)); }
    float y = p.y / max(tall, .02), up = min(y, 1.), w = hw * (i == 0 ? .5 : .34) * pow(max(1. - y, 0.), .82) * (.72 + .28 * smoothstep(0., .25, y)) * (.55 + .45 * min(tall / .4, 1.));
    float cx = x0 * (1. - .4 * up) + sin(t * 4.1 + k * 2.3 - p.y * 8.) * .05 * up * up * (.5 + wild) + ed;
    if (y < 1.) f = max(f, (1. - abs(p.x - cx) / max(w, .001)) * (1. - .3 * y));
    float a = (ph - .5) / .5; if (a > 0. && i > 0 && i < 5) {                                                                          // the tip that came off
      float top = H * (1. - .5 * abs(x0) / hw) * .8, rr = .05 * (1. - a) * (.5 + H); vec2 q = p - vec2(x0 * .6 + sin(t * 3. + k) * .02, min(top * (.86 + .3 * a), H - rr)); q /= vec2(rr * .62, rr * 1.25); f = max(f, (1. - dot(q, q)) * .7);
    }
  }
  float low = 1. - p.y / (.16 + .1 * H); if (low > 0.) f = max(f, (1. - abs(p.x + ed) / (hw * .74)) * min(low * 1.6, 1.));               // the bed they stand on
  if (f < .05) discard;
  float L = clamp(.4 + min(f, .8) * .74 * uFl.z - .12 * p.y / H, 0., 1.);
  o0 = vec4(L, uFl.y / 255., 1., 0.); o1 = vec4(.5, .5, 1., L);
}`;
  /* motes: snow, embers, dust in the beam. Where each one is follows from its number and the time */
  const VS_MOTE = HEAD + `uniform mat4 uVP; uniform vec4 uMb, uMs, uMv, uMk; uniform float uPx; uniform vec2 uHalf; out float vA; out vec3 vP; flat out float vI; flat out vec4 vD;
float h1(float n){ return fract(sin(n * 91.3458) * 47453.5453); }
void main(){ float i = float(gl_VertexID), t = uMk.x; vec3 r = vec3(h1(i + 1.), h1(i + 57.3), h1(i + 113.7)), s = uMs.xyz; float sp = .6 + .8 * h1(i + 31.);
  vec3 p; if (uMk.y > .5) { float life = fract(r.y + t * uMv.y * sp / s.y); p = vec3((r.x - .5) * s.x * (.4 + life), life * s.y, (r.z - .5) * s.z * (.4 + life)); p.x += sin(t * 2.3 * sp + i) * uMv.w * life; p.z += cos(t * 1.9 * sp + i * 2.) * uMv.w * life; vA = (1. - life) * smoothstep(0., .08, life); }
  else { p = (fract(r + uMv.xyz * t * sp / s) - .5) * s; p.x += sin(t * .9 * sp + i) * uMv.w; p.z += cos(t * .7 * sp + i * 1.7) * uMv.w; vA = 1.; }
  vP = p + uMb.xyz; vI = h1(i + 7.); gl_Position = uVP * vec4(vP, 1.); gl_PointSize = clamp(uMs.w * uPx / max(gl_Position.w, .05), 1., uMk.z); vD = vec4(0.);
  if (uMk.w > 0. && gl_Position.w > .1) { vec4 q = uVP * vec4(vP - uMv.xyz * sp * uMk.w, 1.); if (q.w > .1) { vec2 d = (gl_Position.xy / gl_Position.w - q.xy / q.w) * uHalf; float l = min(length(d), 13.); if (l > 1.5) { gl_PointSize = l + 1.; vD = vec4(normalize(d), l * .5, l + 1.); } } } }`;      // in a storm a flake is as long as the way it goes in uMk.w seconds
  const FS_MOTE = HEAD + BAY + LIGHT + OUTS + `in float vA; in vec3 vP; flat in float vI; flat in vec4 vD; uniform vec4 uMc; uniform float uExp; uniform vec4 uFog;
void main(){ if (vD.w > 0.) { vec2 g = (gl_PointCoord - .5) * vec2(vD.w, -vD.w); if (abs(g.x * vD.y - g.y * vD.x) > .5 || abs(dot(g, vD.xy)) > vD.z) discard; }
  float spec, L = uMc.y * vA, w = 1.; if (uMc.z > 0.) { vec2 y = lightAt(vP, vec3(0., 1., 0.), 0., 0., spec); float d = length(uEye - vP), f = 1. - exp(-pow(max(d - uFog.x, 0.) * uFog.y, 2.)); L = max(L, pow(y.x * uMc.z * uExp * (.5 + vI * .5), 1. / 3.) * (1. - f)); w = y.x > 0. ? y.y / y.x : 0.; }
  if (L < uMc.w) discard; o0 = vec4(clamp(L, 0., 1.), uMc.x / 255., w, 0.); o1 = vec4(.5, .5, 1., uMc.z > 0. ? .32 : L); }`;
  /* THE PALETTE PASS. The corners of a thing get an outline in its own darkest colour, corners between things
     get their dark, the beam shows in the air; then the ramp of the material and the light pick two
     neighbouring colours, and the ordered dither picks one of the two. */
  const FS_POST = HEAD + BAY + LIGHT + `
in vec2 vQ; uniform sampler2D uG0, uG1, uZ, uLut, uPal; uniform mat4 uInv, uVP; uniform vec4 uL1, uL2, uL3, uC1, uC2, uPrj; uniform ivec2 uDim; uniform float uExp; out vec4 oC;
float zl(ivec2 p){ p = clamp(p, ivec2(0), uDim - 1); return uPrj.x / (uPrj.y - (texelFetch(uZ, p, 0).r * 2. - 1.)); }        // metres from the eye
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 vpos(ivec2 p, float z){ vec2 q = (vec2(p) + .5) / vec2(uDim) * 2. - 1.; return vec3(q * uPrj.zw * z, -z); }
void main(){
  ivec2 out2 = ivec2(gl_FragCoord.xy), c = ivec2(out2.x, uDim.y - 1 - out2.y); float roll = 0.;
  if (uC1.x > .5) {                                                       // the tablet: its picture tears sideways when something moves
    float band = floor(float(out2.y) / 5.), r = h2(vec2(band, floor(uC1.w * 14.)));
    if (r < uC1.z) c.x += int((h2(vec2(band, floor(uC1.w * 14.) + 9.)) - .5) * (6. + 40. * uC1.z));
    roll = fract(uC1.w * .11); roll = smoothstep(.06, 0., abs(float(out2.y) / float(uDim.y) - roll)); c.x = clamp(c.x, 0, uDim.x - 1);
  }
  vec4 a = texelFetch(uG0, c, 0), b = texelFetch(uG1, c, 0); float L = a.r, warm = a.b, glow = b.a; int ramp = int(a.g * 255. + .5);
  if (ramp == 254 && uC1.x < .5) { oC = vec4(texelFetch(uPal, ivec2(int(a.r * 255. + .5), 0), 0).rgb, 1.); return; }
  float zr = texelFetch(uZ, c, 0).r, z = zl(c);
  bool air = zr >= 1.; if (air && uL3.z > .5 && glow <= 0.) { oC = vec4(0.); return; }
  if (!air && uL2.x > 0.) {                                               // the dark in corners and under things
    vec3 p = vpos(c, z), n = b.xyz * 2. - 1.; float rad = clamp(uL2.y / z / uPrj.w * float(uDim.y) * .5, 2., 22.), s = 0.;
    for (int i = 0; i < 10; i++) { float t = (float(i) + .5) / 10., an = float(i) * 2.39996; ivec2 q = c + ivec2(round(vec2(cos(an), sin(an)) * rad * sqrt(t))); if (q.x < 0 || q.y < 0 || q.x >= uDim.x || q.y >= uDim.y) continue;
      vec3 v = vpos(q, zl(q)) - p; float d = length(v); s += max(dot(n, v / max(d, .001)) - .12, 0.) * smoothstep(uL2.y * 1.6, uL2.y * .3, d); }
    L *= pow(1. - min(s / 10. * 1.9, 1.) * uL2.x * (1. - glow), .5);
  }
  if (uL2.z > 0. && uSpC.x > 0.) {                                        // the beam in the air
    vec4 w = uInv * vec4((vec2(c) + .5) / vec2(uDim) * 2. - 1., zr * 2. - 1., 1.); vec3 p = w.xyz / w.w, d = p - uEye; float len = min(length(d), 7.); d = normalize(d); float sum = 0.;
    for (int i = 0; i < 14; i++) { float s = (float(i) + .5) / 14. * len; vec3 q = uEye + d * s, l = q - uSpP.xyz; float r = length(l), e = pow(smoothstep(uSpD.w, 1., dot(l / r, uSpD.xyz)), 1.7) * uSpC.x / (r * r * .6 + .9) * smoothstep(uSpP.w * .28, .6, r);      // soft at its sides, and gone before it gets to what it shines on
      if (e > .001 && uSpC.w > .5) e *= shade3(uZS, uShS, q, vec3(0.), 0., .0004); sum += e * smoothstep(.1, 1.1, s); }
    float y = L * L * L, h = sum * len / 14. * uL2.z * .03; warm = mix(warm, uSpC.y, h / (y + h + .0001)); L = pow(y + h, 1. / 3.);
  }
  if (uL1.z > 0.) {                                                       // outlines: a pixel beside something nearer. 1 / depth runs straight along a flat wall, so its bend is an edge
    float w0 = 1. / z, k = 0.;
    for (int i = 0; i < 4; i++) { ivec2 o = i == 0 ? ivec2(1, 0) : i == 1 ? ivec2(-1, 0) : i == 2 ? ivec2(0, 1) : ivec2(0, -1), q = clamp(c + o, ivec2(0), uDim - 1);
      float w1 = 1. / zl(q), w2 = 1. / zl(c - o), bend = min(w1 - w0, w1 + w2 - 2. * w0) / w0; if (bend > .05 + .012 * z && texelFetch(uG0, q, 0).a > .5) k = max(k, smoothstep(0., .06, bend - .05)); }
    if (glow < .3) L = mix(L, min(L, max(L * .45, .12)), k * uL1.z);
    if (uL1.w > 0. && !air && glow <= 0.) { vec3 n0 = b.xyz * 2. - 1.; ivec2 q = c + ivec2(0, -1), r = c + ivec2(1, 0); float e = 0.;      // an edge that turns to the light from above left gets one step of light
      vec3 n1 = texelFetch(uG1, clamp(q, ivec2(0), uDim - 1), 0).xyz * 2. - 1., n2 = texelFetch(uG1, clamp(r, ivec2(0), uDim - 1), 0).xyz * 2. - 1.;
      if (abs(zl(q) - z) < .05 * z && dot(n0, n1) < .85 && n0.y > n1.y) e = 1.; if (abs(zl(r) - z) < .05 * z && dot(n0, n2) < .85 && n0.x < n2.x) e = 1.; if (k <= 0.) L += e * uL1.w * smoothstep(.2, .45, L); }
  }
  vec2 v = (vec2(out2) + .5) / vec2(uDim) - .5; L *= 1. - uL2.w * smoothstep(.45, .95, length(v * vec2(1.05, 1.15)) * 1.35);
  L = clamp((L - uL3.w) * uL1.x + uL3.w, 0., 1.);
  L = mix(L * (1. - uL3.x), 1., uL3.y); if (uL3.y > 0.) warm = mix(warm, 1., uL3.y);
  if (uC1.x > .5) {                                                       // the tablet's own look: one ramp, one accent, lines, grain
    if (ramp == 254) L = .3; float g = h2(vec2(out2) + floor(uC1.w * 18.) * 7.31) - .5, big = h2(vec2(float(out2.x / 3), float(out2.y)) + floor(uC1.w * 18.) * 3.77);
    bool hot = glow > .34 && L > .4; L = L * .9 + .12 + (abs(g) > .5 - uC1.y * .5 ? sign(g) * (.05 + uC1.y * .16) : 0.) + roll * .09; if (big < uC1.z * .35) L += .3; if ((out2.y & 1) == 1) L -= .06; ramp = int(hot ? uC2.y : uC2.x); warm = 0.; L = clamp(L, .16, 1.);
  }
  if (ramp > 63) ramp = 1;
  float th = bay(out2);
  int row = ramp * 2 + (clamp((warm - .5) * 2.2 + .5, 0., 1.) > th * .5 + .25 ? 1 : 0);
  vec4 t = texelFetch(uLut, ivec2(int(clamp(L, 0., 1.) * 255. + .5), row), 0);
  float f = clamp((t.b - .5) / max(uL1.y, .001) + .5, 0., 1.); f = floor(f * 4. + .5) / 4.;       // four densities only: each is an even pattern
  int ix = int((f > th ? t.g : t.r) * 255. + .5);
  oC = vec4(texelFetch(uPal, ivec2(ix, 0), 0).rgb, uC2.z > .5 ? float(ix) / 255. : 1.);
}`;

  function shader(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  function program(vs, fs) { const p = gl.createProgram(), a = shader(gl.VERTEX_SHADER, vs), b = shader(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); return { p, a, b, u: null }; }
  function use(P) {
    if (!P.u) {
      if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.error('night-gl: ' + (gl.getShaderInfoLog(P.a) || '') + (gl.getShaderInfoLog(P.b) || '') + (gl.getProgramInfoLog(P.p) || '')); throw new Error('night-gl: a shader did not compile'); }
      P.u = {}; const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(P.p, i).name; P.u[a.replace('[0]', '')] = gl.getUniformLocation(P.p, a); }
      gl.useProgram(P.p); for (const k in UNIT) if (P.u[k]) gl.uniform1i(P.u[k], UNIT[k]);
    }
    gl.useProgram(P.p); return P.u;
  }
  const UNIT = { uT: 0, uInfo: 1, uZM: 2, uZP: 3, uZS: 4, uPic: 5, uG0: 6, uG1: 7, uZ: 8, uLut: 9, uPal: 10 };

  function context() {
    if (tried) return !!gl && !lost;
    tried = true;
    try { cv = document.createElement('canvas'); cv.width = cv.height = 1; gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch (e) { gl = null; }
    if (!gl) return false;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; G.stats.lost++; });
    cv.addEventListener('webglcontextrestored', () => { lost = false; gen++; setup(); });
    return setup();
  }
  let texArr = null, texRoom = 0, lut = null, info = null, palTex = null, noneTex = null, shadow = null, vaoNone = null;
  const pools = new Map();
  function setup() {
    try {
      prog = { scene: program(VS, FS), depth: program(VS, FS_DEPTH), sky: program(VS_SKY, FS_SKY), flame: program(VS_FLAME, FS_FLAME), mote: program(VS_MOTE, FS_MOTE), post: program(VS_SKY, FS_POST) };
      texArr = lut = info = palTex = null; texRoom = 0; texOld = lutOld = true; shadow = null; pools.clear(); vaoNone = gl.createVertexArray();
      noneTex = tex2(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4), gl.NEAREST);
      return true;
    } catch (e) { console.error(e); gl = null; return false; }
  }
  function tex2(w, h, inner, fmt, type, data, filter) {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, fmt, type, data || null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  }
  /* the ramps as a table: 256 lights across, two rows (cold, warm) a ramp: the colour below, the colour above, how far between.
     A colour stands where its own lightness is (OKLab), so equal light looks equally light on every material */
  const COLS = [], COLNO = {};
  function lightness(hex) { const c = [1, 3, 5].map(i => { const v = parseInt(hex.substr(i, 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2104542553 * Math.cbrt(0.4122214708 * c[0] + 0.5363325363 * c[1] + 0.0514459929 * c[2]) + 0.793617785 * Math.cbrt(0.2119034982 * c[0] + 0.6806995451 * c[1] + 0.1073969566 * c[2]) - 0.0040720468 * Math.cbrt(0.0883024619 * c[0] + 0.2817188376 * c[1] + 0.6299787005 * c[2]); }
  const colNo = c => { if (COLNO[c] === undefined) { COLNO[c] = COLS.length; COLS.push(c); } return COLNO[c]; };
  function bakeLut() {
    const D = new Uint8Array(256 * 128 * 4), I = new Uint8Array(64 * 4);
    RAMPS.forEach((r, k) => {
      I[k * 4] = Math.round(clamp(r.albedo, 0, 1) * 255); I[k * 4 + 3] = 255;
      [r.cool, r.warm].forEach((list, w) => {
        const S = list.map(c => ({ n: colNo(c), l: lightness(c) })).sort((a, b) => a.l - b.l);
        for (let i = 0; i < 256; i++) {
          const L = i / 255; let j = 0; while (j < S.length - 1 && S[j + 1].l <= L) j++;
          const a = S[j], b = S[Math.min(j + 1, S.length - 1)], f = b === a ? 0 : clamp((L - a.l) / (b.l - a.l), 0, 1), o = ((k * 2 + w) * 256 + i) * 4;
          D[o] = a.n; D[o + 1] = b.n; D[o + 2] = Math.round(f * 255); D[o + 3] = 255;
        }
      });
    });
    const C = new Uint8Array(256 * 4); COLS.forEach((c, i) => { const p = V6.rgbOf(c); C[i * 4] = p[0]; C[i * 4 + 1] = p[1]; C[i * 4 + 2] = p[2]; C[i * 4 + 3] = 255; });
    for (const t of [lut, info, palTex]) if (t) gl.deleteTexture(t);
    lut = tex2(256, 128, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, D, gl.NEAREST); info = tex2(64, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, I, gl.NEAREST); palTex = tex2(256, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, C, gl.NEAREST);
    lutOld = false;
  }
  /* all the textures in one array, so a mesh with ten of them is still one draw. The smaller levels take every second
     ink instead of a mean: a mean of two inks would be a third one */
  function bakeTex() {
    const n = Math.max(1, TEXL.length), room = Math.ceil(n / 16) * 16;
    gl.activeTexture(gl.TEXTURE0);
    if (!texArr || room > texRoom) {
      if (texArr) gl.deleteTexture(texArr); texArr = gl.createTexture(); texRoom = room; gl.bindTexture(gl.TEXTURE_2D_ARRAY, texArr);
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 4, gl.RGBA8, LAYER, LAYER, room);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
      for (const t of TEXL) t.up = 0;
    } else gl.bindTexture(gl.TEXTURE_2D_ARRAY, texArr);
    for (const t of TEXL) {
      if (t.up === gen) continue; t.up = gen;
      let S = LAYER, d = new Uint32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) d[y * S + x] = t.s.buf[(y % t.h) * t.w + x % t.w];
      for (let l = 0; l < 4; l++) {
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, l, 0, 0, t.no, S, S, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(d.buffer));
        const s = S >> 1, e = new Uint32Array(s * s);
        for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const a = d[y * 2 * S + x * 2], b = d[y * 2 * S + x * 2 + 1], c = d[(y * 2 + 1) * S + x * 2], f = d[(y * 2 + 1) * S + x * 2 + 1]; e[y * s + x] = a === b || a === c || a === f ? a : b === c || b === f ? b : c === f ? c : ((x ^ y) & 1 ? a : f); }
        S = s; d = e;
      }
    }
    texOld = false;
  }
  /** a mesh in the card's memory: 32 bytes a corner. J: the joints of a figure (from its rig), or none */
  function buffer(m, J) {
    let b = m._b; if (b && b.gen === gen && !b.old) return b;
    if (b && b.gen === gen) { gl.deleteBuffer(b.vb); gl.deleteVertexArray(b.vao); }
    const d = m.d, n = d.length / ST, buf = new ArrayBuffer(n * 32), f = new Float32Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf);
    let r = 0, cx = 0, cy = 0, cz = 0; const B = m.bounds(); if (n) { cx = (B[0] + B[3]) / 2; cy = (B[1] + B[4]) / 2; cz = (B[2] + B[5]) / 2; }
    for (let v = 0; v < n; v++) {
      const i = v * ST, o = v * 8, c = v * 32; f[o] = d[i]; f[o + 1] = d[i + 1]; f[o + 2] = d[i + 2];
      r = Math.max(r, Math.hypot(d[i] - cx, d[i + 1] - cy, d[i + 2] - cz));
      i8[c + 12] = Math.round(d[i + 3] * 127); i8[c + 13] = Math.round(d[i + 4] * 127); i8[c + 14] = Math.round(d[i + 5] * 127); i8[c + 15] = d[i + 12] ? 127 : 0;
      f[o + 4] = d[i + 6]; f[o + 5] = d[i + 7]; u8[c + 24] = d[i + 8]; u8[c + 25] = Math.round(clamp(d[i + 9], 0, 1.99) * 127.5); u8[c + 26] = Math.round(clamp(d[i + 10], 0, 1) * 255); u8[c + 27] = d[i + 11];
      if (J) { u8[c + 28] = J[v * 3]; u8[c + 29] = J[v * 3 + 1]; u8[c + 30] = Math.round(J[v * 3 + 2] * 255); } u8[c + 31] = Math.round(clamp(d[i + 13], 0, 1) * 255);
    }
    const vao = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
    const at = (l, k, t, norm, off) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, t, norm, 32, off); };
    at(0, 3, gl.FLOAT, false, 0); at(1, 4, gl.BYTE, true, 12); at(2, 2, gl.FLOAT, false, 16); at(3, 4, gl.UNSIGNED_BYTE, true, 24); at(4, 4, gl.UNSIGNED_BYTE, true, 28); gl.bindVertexArray(null);
    return (m._b = { vao, vb, n, gen, old: false, c: [cx, cy, cz], r });
  }
  /* shadow maps: the moon's, one fire's, the lantern's */
  function shadows() {
    if (shadow && shadow.gen === gen && shadow.size === G.shadowSize) return shadow;
    if (shadow && shadow.gen === gen) for (const s of shadow.maps) { gl.deleteTexture(s.t); gl.deleteFramebuffer(s.f); }
    const S = G.shadowSize, maps = [];
    for (let i = 0; i < 3; i++) {
      const t = tex2(S, S, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); maps.push({ t, f });
    }
    return (shadow = { gen, size: S, maps });
  }
  /* what a picture of w x h needs; the last eight sizes stay */
  function pool(w, h) {
    const k = w + 'x' + h; let p = pools.get(k); if (p) { pools.delete(k); pools.set(k, p); return p; }
    const N_ = gl.NEAREST, T = gl.TEXTURE_2D, F = gl.FRAMEBUFFER;
    p = { w, h, g0: tex2(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, N_), g1: tex2(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, N_), z: tex2(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null, N_), c: tex2(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, N_), f: gl.createFramebuffer(), f2: gl.createFramebuffer() };
    gl.bindFramebuffer(F, p.f); gl.framebufferTexture2D(F, gl.COLOR_ATTACHMENT0, T, p.g0, 0); gl.framebufferTexture2D(F, gl.COLOR_ATTACHMENT1, T, p.g1, 0); gl.framebufferTexture2D(F, gl.DEPTH_ATTACHMENT, T, p.z, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.bindFramebuffer(F, p.f2); gl.framebufferTexture2D(F, gl.COLOR_ATTACHMENT0, T, p.c, 0);
    pools.set(k, p); if (pools.size > 8) { const o = pools.keys().next().value; drop(pools.get(o)); pools.delete(o); }
    return p;
  }
  function drop(p) { if (!gl || lost) return; for (const t of [p.g0, p.g1, p.z, p.c]) gl.deleteTexture(t); gl.deleteFramebuffer(p.f); gl.deleteFramebuffer(p.f2); }

  /* ================================================================ things
     A node: a mesh (or none, a group) with a place. { at, rot, scale, kids } move it; { hide, fade, shade, glow,
     ramp, tag, cast, edge } change how it shows; on: a joint of a figure it is held by; view: true: it is held in front of the eye. */
  const Q = [0, 0, 0, 1], V = [0, 0, 0];
  function Node(mesh, o) {
    this.mesh = mesh || null; this.at = [0, 0, 0]; this.rot = [0, 0, 0]; this.scale = 1; this.kids = null;
    this.hide = false; this.fade = 1; this.shade = 1; this.glow = 0; this.glowing = 1; this.ramp = null; this.tag = null; this.cast = true; this.edge = true; this.view = false; this.on = null; this.picture = null; this.warm = 1;
    this.m = M4(); Object.assign(this, o || {});
  }
  G.node = (mesh, o) => new Node(mesh, o);
  G.group = (o, ...kids) => new Node(null, Object.assign({ kids: [].concat(...kids) }, o || {}));
  Node.prototype.add = function (n, o) { n = n instanceof Mesh ? new Node(n, o) : n; (this.kids = this.kids || []).push(n); return n; };
  /** the place in the room of a point of the node (after a draw or a step) */
  Node.prototype.world = function (p, o) { return point(o || [0, 0, 0], this.m, p ? p[0] : 0, p ? p[1] : 0, p ? p[2] : 0); };

  /* ---------------------------------------------------------------- figures
     A rig is a table of joints: { hips: [null, 0, .9, 0], chest: ['hips', 0, .3, 0], ... }: the joint it hangs on, and
     where it is from there, in metres (three more numbers: how it is turned there, in degrees). Parents come first. */
  G.rig = function (table) {
    const names = Object.keys(table), n = names.length, no = {}; names.forEach((k, i) => { no[k] = i; });
    if (n > MAXJ) warn('a rig has ' + n + ' joints; at most ' + MAXJ);
    const par = names.map(k => (table[k][0] === null || table[k][0] === undefined ? -1 : no[table[k][0]]));
    names.forEach((k, i) => { if (par[i] === undefined || par[i] >= i) warn('joint ' + k + ': its parent ' + table[k][0] + ' must come before it'); });
    const restT = names.map(k => [table[k][1] || 0, table[k][2] || 0, table[k][3] || 0]), restQ = names.map(k => qEuler([0, 0, 0, 1], table[k][4] || 0, table[k][5] || 0, table[k][6] || 0));
    const bind = names.map((k, i) => { const m = compose(M4(), restT[i][0], restT[i][1], restT[i][2], restQ[i], 1, 1, 1); return par[i] >= 0 ? mul(M4(), bindOf(par[i]), m) : m; });
    function bindOf(i) { let m = compose(M4(), restT[i][0], restT[i][1], restT[i][2], restQ[i], 1, 1, 1); for (let p = par[i]; p >= 0; p = par[p]) m = mul(M4(), compose(M4(), restT[p][0], restT[p][1], restT[p][2], restQ[p], 1, 1, 1), m); return m; }
    const R = { names, no, par, restT, restQ, bind, inv: bind.map(m => invert(M4(), m)), mesh: new Mesh(), J: [] };
    const idx = k => { if (no[k] === undefined) { warn('no joint called ' + k); return 0; } return no[k]; };
    /** on(joint, mesh, ...): stiff parts, each made in the joint's own space (the joint is at 0, 0, 0) */
    R.on = function (k, ...ms) {
      const j = idx(k), b = bind[j], o = [0, 0, 0];
      for (const m of [].concat(...ms)) { const d = m.d; for (let i = 0; i < d.length; i += ST) { const a = d.slice(i, i + ST); point(o, b, a[0], a[1], a[2]); a[0] = o[0]; a[1] = o[1]; a[2] = o[2]; const x = a[3], y = a[4], z = a[5]; a[3] = b[0] * x + b[4] * y + b[8] * z; a[4] = b[1] * x + b[5] * y + b[9] * z; a[5] = b[2] * x + b[6] * y + b[10] * z; for (const v of a) R.mesh.d.push(v); R.J.push(j, j, 0); } }
      return R;
    };
    /** bend(mesh, a, b, (x, y, z) => 0..1): one skin over two joints, cloth over an elbow. The mesh stands where it is in the
        figure's rest pose, in the figure's own space; the number says how far a corner goes with b instead of a */
    R.bend = function (m, a, b, w) { const A = idx(a), B = idx(b), d = m.d; for (let i = 0; i < d.length; i += ST) { for (let k = 0; k < ST; k++) R.mesh.d.push(d[i + k]); R.J.push(A, B, clamp(w(d[i], d[i + 1], d[i + 2]), 0, 1)); } return R; };
    R.model = o => new Model(R, o || {});
    /** where a joint is in the rest pose, in the figure's own space: for bend() */
    R.rest = k => { const b = bind[idx(k)]; return [b[12], b[13], b[14]]; };
    return R;
  };
  function Model(R, o) {
    const n = R.names.length; this.rig = R; this.mesh = R.mesh; this.J = R.J; this.poses = o.poses || {}; this.clips = o.clips || {}; this.idle = o.idle || null;
    this.at = [0, 0, 0]; this.rot = [0, 0, 0]; this.scale = 1; this.hide = false; this.fade = 1; this.shade = 1; this.glow = 0; this.glowing = 1; this.ramp = null; this.tag = null; this.cast = true; this.edge = true; this.warm = 1; this.fps = o.fps || 0; this.idling = 1;
    this.m = M4(); this.t = 0; this.kids = null; this.r = o.reach || 0;
    const q = () => R.restQ.map(() => [0, 0, 0, 1]), v = () => R.restT.map(() => [0, 0, 0]);
    this.Q0 = q(); this.T0 = v(); this.Q = q(); this.T = v(); this.Qx = q(); this.Tx = v();                          // where a change started, now, and with what was added on top
    this.A = new Float32Array(n * 6); this.W = R.names.map(M4); this.bones = new Float32Array(n * 12);
    this.goal = { kind: 'pose', q: q(), t: v() }; this.k = 1; this.secs = 1; this.ease = EASE.linear; this.lag = null; this.arms = {}; this.eyes = {}; this.acc = 0; this.name = null;
    fk(this);
  }
  G.Model = Model; const D = Model.prototype;
  Object.defineProperty(D, 'tris', { get() { return this.mesh.tris; } });
  function read(M, pose, q, t) {                       // a pose table into turns
    const R = M.rig; let p = pose; if (typeof pose === 'string') { p = M.poses[pose]; if (!p) { warn('no pose called ' + pose); p = {}; } }
    const base = p.like ? (read(M, p.like, q, t), true) : false;
    if (!base) for (let i = 0; i < q.length; i++) { q[i][0] = q[i][1] = q[i][2] = 0; q[i][3] = 1; t[i][0] = t[i][1] = t[i][2] = 0; }
    for (const k in p) { if (k === 'like' || k === 'name' || k === 'hidden') continue; const i = R.no[k]; if (i === undefined) { warn('a pose turns ' + k + ', which is not a joint'); continue; } const a = p[k]; qEuler(q[i], a[0] || 0, a[1] || 0, a[2] || 0); t[i][0] = a[3] || 0; t[i][1] = a[4] || 0; t[i][2] = a[5] || 0; }
  }
  const copyQ = (a, b) => { for (let i = 0; i < a.length; i++) { a[i][0] = b[i][0]; a[i][1] = b[i][1]; a[i][2] = b[i][2]; if (b[i].length > 3) a[i][3] = b[i][3]; } };
  /** set(pose): at once.  to(pose, seconds, { ease, lag: { joint: seconds later } }): from wherever it is now */
  D.set = function (pose) { this.goal = this.goal.kind === 'pose' ? this.goal : { kind: 'pose', q: this.rig.restQ.map(() => [0, 0, 0, 1]), t: this.rig.restT.map(() => [0, 0, 0]) }; read(this, pose, this.goal.q, this.goal.t); this.k = 1; copyQ(this.Q, this.goal.q); copyQ(this.T, this.goal.t); this.name = typeof pose === 'string' ? pose : null; fk(this); return this; };
  D.to = function (pose, secs, o) {
    if (!V6.motion || !(secs === undefined ? 0.4 : secs)) return this.set(pose);
    o = o || {}; copyQ(this.Q0, this.Q); copyQ(this.T0, this.T); this.goal = { kind: 'pose', q: this.rig.restQ.map(() => [0, 0, 0, 1]), t: this.rig.restT.map(() => [0, 0, 0]) }; read(this, pose, this.goal.q, this.goal.t);
    this.k = 0; this.secs = secs === undefined ? 0.4 : secs; this.ease = easing(o.ease || 'inOutCubic'); this.lag = o.lag || null; this.name = typeof pose === 'string' ? pose : null; return this;
  };
  /** play(clip, { fade: 0.2, rate: 1, from: 0 }). A clip: { len, loop: true, keys: [[seconds, pose, ease], ...] } or the name of one in clips */
  D.play = function (clip, o) {
    o = o || {}; const c = typeof clip === 'string' ? this.clips[clip] : clip; if (!c) { warn('no clip called ' + clip); return this; }
    if (this.goal.kind === 'clip' && this.goal.c === c && !o.again) { this.goal.rate = o.rate === undefined ? this.goal.rate : o.rate; return this; }
    if (!c.K) c.K = c.keys.map(k => { const q = this.rig.restQ.map(() => [0, 0, 0, 1]), t = this.rig.restT.map(() => [0, 0, 0]); read(this, k[1], q, t); return { s: k[0], q, t, e: easing(k[2] || 'inOutSine') }; });
    copyQ(this.Q0, this.Q); copyQ(this.T0, this.T); this.goal = { kind: 'clip', c, s: o.from || 0, rate: o.rate === undefined ? 1 : o.rate }; this.k = o.fade === 0 || !V6.motion ? 1 : 0; this.secs = o.fade === undefined ? 0.2 : o.fade || 1; this.ease = EASE.inOutQuad || EASE.linear; this.lag = null; this.name = typeof clip === 'string' ? clip : null; return this;
  };
  /** the clip has run to its end (a clip without loop), or the pose is reached */
  D.done = function () { return this.goal.kind === 'clip' ? !this.goal.c.loop && this.goal.s >= this.goal.c.len : this.k >= 1; };
  /** add(joint, rx, ry, rz, x, y, z): on top of the pose, for this step only (in idle) */
  D.add = function (k, rx, ry, rz, x, y, z) { const i = this.rig.no[k]; if (i === undefined) { warn('no joint called ' + k); return this; } const A = this.A, o = i * 6, w = this.idling; A[o] += (rx || 0) * w; A[o + 1] += (ry || 0) * w; A[o + 2] += (rz || 0) * w; A[o + 3] += (x || 0) * w; A[o + 4] += (y || 0) * w; A[o + 5] += (z || 0) * w; return this; };
  /** reach(end joint, [x, y, z] or null, { k: 0..1, pole: [x, y, z], room: true, keep: true, secs }): bends the two joints above
      the end so that it gets there. pole: the way the elbow or knee points. room: the place is the room's, not the figure's.
      keep: the end keeps the turn it has in the figure's rest pose (a foot stays flat). It holds until reach(end, null) */
  D.reach = function (end, p, o) { o = o || {}; const a = this.arms[end]; if (!p) { if (a) { a.want = 0; a.secs = V6.motion ? (o.secs === undefined ? 0.2 : o.secs) : 0; } return this; } const i = this.rig.no[end]; if (i === undefined || this.rig.par[i] < 0 || this.rig.par[this.rig.par[i]] < 0) { warn('reach: ' + end + ' has no two joints above it'); return this; } const n = a || (this.arms[end] = { i, k: 0, p: [0, 0, 0] }); n.p[0] = p[0]; n.p[1] = p[1]; n.p[2] = p[2]; n.pole = o.pole || n.pole || [0, 0, 1]; n.room = !!o.room; n.keep = !!o.keep; n.want = o.k === undefined ? 1 : o.k; n.secs = V6.motion ? (o.secs === undefined ? 0.2 : o.secs) : 0; if (!n.secs) n.k = n.want; return this; };
  /** look(joint, [x, y, z] or null, { k, most: degrees, rate, room }): turns a joint so that its +z points there */
  D.look = function (k, p, o) { o = o || {}; const i = this.rig.no[k]; if (i === undefined) { warn('no joint called ' + k); return this; } const e = this.eyes[k] || (this.eyes[k] = { i, q: [0, 0, 0, 1], p: null }); e.p = p ? [p[0], p[1], p[2]] : null; e.k = o.k === undefined ? 1 : o.k; e.most = o.most === undefined ? 70 : o.most; e.rate = V6.motion ? (o.rate === undefined ? 5 : o.rate) : 1e9; e.room = !!o.room; return this; };
  /** where a point of a joint is in the room now: a lamp in a head, the tip of a stick */
  D.where = function (k, p, o) { const i = this.rig.no[k]; const v = point(V, this.W[i === undefined ? 0 : i], p ? p[0] : 0, p ? p[1] : 0, p ? p[2] : 0); place(this); return point(o || [0, 0, 0], this.m, v[0], v[1], v[2]); };
  D.hold = function (k, n, o) { n = n instanceof Mesh ? new Node(n, o) : n; n.on = { model: this, i: this.rig.no[k] }; (this.kids = this.kids || []).push(n); return n; };
  const Qa = [0, 0, 0, 1], Qb = [0, 0, 0, 1], Qc = [0, 0, 0, 1], Va = [0, 0, 0], Vb = [0, 0, 0], Vc = [0, 0, 0], Ma = M4(), Mb = M4();
  D.step = function (dt) {
    if (!V6.motion) dt = 0;
    if (this.fps && dt) { this.acc += dt; const f = 1 / this.fps; if (this.acc < f) return this; dt = Math.floor(this.acc / f) * f; this.acc -= dt; }      // stop-motion: it only moves so often
    this.t += dt; const g = this.goal, R = this.rig, n = R.names.length; this.k = this.k < 1 ? Math.min(1, this.k + dt / Math.max(this.secs, 0.001)) : 1;
    let q = g.q, t = g.t;
    if (g.kind === 'clip') {
      g.s += dt * g.rate; const c = g.c; if (c.loop) g.s = ((g.s % c.len) + c.len) % c.len; else g.s = Math.min(g.s, c.len);
      const K = c.K; let a = K.length - 1; for (let i = 0; i < K.length; i++) if (K[i].s <= g.s) a = i; const b = a + 1 < K.length ? a + 1 : c.loop ? 0 : a, sa = K[a].s, sb = b > a ? K[b].s : c.loop ? K[b].s + c.len : sa + 1, w = b === a ? 0 : K[a].e(clamp((g.s - sa) / (sb - sa || 1), 0, 1));
      q = this.Qx; t = this.Tx; for (let i = 0; i < n; i++) { qSlerp(q[i], K[a].q[i], K[b].q[i], w); for (let v = 0; v < 3; v++) t[i][v] = lerp(K[a].t[i][v], K[b].t[i][v], w); }
    }
    for (let i = 0; i < n; i++) {
      let k = this.k; if (k < 1) { const l = this.lag && this.lag[R.names[i]]; k = this.ease(l ? clamp((k * this.secs - l) / Math.max(this.secs - l, 0.02), 0, 1) : k); }
      if (k >= 1) { const a = this.Q[i], b = q[i], c = this.T[i], d = t[i]; a[0] = b[0]; a[1] = b[1]; a[2] = b[2]; a[3] = b[3]; c[0] = d[0]; c[1] = d[1]; c[2] = d[2]; }
      else { qSlerp(this.Q[i], this.Q0[i], q[i], k); for (let v = 0; v < 3; v++) this.T[i][v] = lerp(this.T0[i][v], t[i][v], k); }
    }
    this.A.fill(0); if (this.idle && this.idling > 0) this.idle(this, this.t, G);
    fk(this);
    for (const k in this.eyes) eye(this, this.eyes[k], dt);
    for (const k in this.arms) { const a = this.arms[k]; if (a.k !== a.want) { const s = a.secs ? dt / a.secs : 1; a.k = a.k < a.want ? Math.min(a.want, a.k + s) : Math.max(a.want, a.k - s); } if (a.k > 0) bendTo(this, a); }
    place(this); return this;
  };
  function local(M, i) {                                // rest, then the pose, then what idle adds
    const R = M.rig, A = M.A, o = i * 6; Qa[0] = M.Q[i][0]; Qa[1] = M.Q[i][1]; Qa[2] = M.Q[i][2]; Qa[3] = M.Q[i][3];
    if (A[o] || A[o + 1] || A[o + 2]) qMul(Qa, Qa, qEuler(Qb, A[o], A[o + 1], A[o + 2])); qMul(Qa, R.restQ[i], Qa);
    const t = M.T[i], r = R.restT[i]; return compose(Ma, r[0] + t[0] + A[o + 3], r[1] + t[1] + A[o + 4], r[2] + t[2] + A[o + 5], Qa, 1, 1, 1);
  }
  function fk(M) { const R = M.rig; for (let i = 0; i < R.names.length; i++) { const m = local(M, i); if (R.par[i] >= 0) mul(M.W[i], M.W[R.par[i]], m); else M.W[i].set(m); } }
  const isUnder = (R, i, j) => { for (let p = R.par[i]; p >= 0; p = R.par[p]) if (p === j) return true; return false; };
  function swing(M, j, q) {                             // turn a joint and all that hangs on it round the joint, in the figure's space
    const R = M.rig, x = M.W[j][12], y = M.W[j][13], z = M.W[j][14]; compose(Mb, 0, 0, 0, q, 1, 1, 1);
    for (let i = j; i < R.names.length; i++) { if (i !== j && !isUnder(R, i, j)) continue; const w = M.W[i]; w[12] -= x; w[13] -= y; w[14] -= z; mul(w, Mb, w); w[12] += x; w[13] += y; w[14] += z; }
  }
  function toOwn(M, p, room) { Va[0] = p[0]; Va[1] = p[1]; Va[2] = p[2]; if (room) { place(M); point(Va, invert(Ma, M.m), p[0], p[1], p[2]); } return Va; }
  function eye(M, e, dt) {
    const w = M.W[e.i], want = Qc; want[0] = want[1] = want[2] = 0; want[3] = 1;
    if (e.p) { const p = toOwn(M, e.p, e.room); qBetween(want, w[8], w[9], w[10], p[0] - w[12], p[1] - w[13], p[2] - w[14]); const a = 2 * Math.acos(clamp(Math.abs(want[3]), 0, 1)) * DEG, k = e.k * (a > e.most ? e.most / a : 1); Qa[0] = Qa[1] = Qa[2] = 0; Qa[3] = 1; qSlerp(want, Qa, want, k); }
    if (dt || e.rate > 1e8) qSlerp(e.q, e.q, want, e.rate > 1e8 ? 1 : 1 - Math.exp(-e.rate * dt)); swing(M, e.i, e.q);
  }
  function bendTo(M, a) {
    const R = M.rig, c = a.i, b = R.par[c], s = R.par[b], S = M.W[s], E = M.W[b], H = M.W[c], T = toOwn(M, a.p, a.room);
    const l1 = Math.hypot(E[12] - S[12], E[13] - S[13], E[14] - S[14]), l2 = Math.hypot(H[12] - E[12], H[13] - E[13], H[14] - E[14]); qOf(Qc, R.bind[c]);
    let tx = lerp(H[12], T[0], a.k), ty = lerp(H[13], T[1], a.k), tz = lerp(H[14], T[2], a.k), dx = tx - S[12], dy = ty - S[13], dz = tz - S[14], d = Math.hypot(dx, dy, dz) || 1e-4; dx /= d; dy /= d; dz /= d;
    d = clamp(d, Math.abs(l1 - l2) + 0.002, l1 + l2 - 0.002); tx = S[12] + dx * d; ty = S[13] + dy * d; tz = S[14] + dz * d;
    let px = a.pole[0], py = a.pole[1], pz = a.pole[2]; const o = px * dx + py * dy + pz * dz; px -= dx * o; py -= dy * o; pz -= dz * o; let l = Math.hypot(px, py, pz); if (l < 1e-4) { px = 0; py = 0; pz = 1; l = 1; } px /= l; py /= l; pz /= l;
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), ex = S[12] + dx * x + px * h, ey = S[13] + dy * x + py * h, ez = S[14] + dz * x + pz * h;
    swing(M, s, qBetween(Qb, E[12] - S[12], E[13] - S[13], E[14] - S[14], ex - S[12], ey - S[13], ez - S[14]));
    swing(M, b, qBetween(Qb, H[12] - E[12], H[13] - E[13], H[14] - E[14], tx - E[12], ty - E[13], tz - E[14]));
    if (a.keep) { const q = qOf(Qa, H); q[0] *= -1; q[1] *= -1; q[2] *= -1; qMul(Qb, Qc, q); Qa[0] = Qa[1] = Qa[2] = 0; Qa[3] = 1; swing(M, c, qSlerp(Qb, Qa, Qb, a.k)); }
  }
  function place(M) { const s = M.scale, k = s.length ? s : null; compose(M.m, M.at[0], M.at[1], M.at[2], qEuler(Q, M.rot[0], M.rot[1], M.rot[2]), k ? k[0] : s, k ? k[1] : s, k ? k[2] : s); return M.m; }
  function pack(M) {
    place(M); const R = M.rig, B = M.bones;
    for (let i = 0; i < R.names.length; i++) { const w = mul(Mb, mul(Ma, M.m, M.W[i]), R.inv[i]), o = i * 12; B[o] = w[0]; B[o + 1] = w[4]; B[o + 2] = w[8]; B[o + 3] = w[12]; B[o + 4] = w[1]; B[o + 5] = w[5]; B[o + 6] = w[9]; B[o + 7] = w[13]; B[o + 8] = w[2]; B[o + 9] = w[6]; B[o + 10] = w[10]; B[o + 11] = w[14]; }
  }

  /* ---------------------------------------------------- fire, motes, lights */
  /** fire({ at, w, h, high: 0..1, bright: 1, wild: 0..1, seed }): flames that stand on at. high is how high they burn */
  G.fire = o => Object.assign({ kind: 'fire', at: [0, 0, 0], w: 0.7, h: 0.8, high: 0.8, bright: 1, wild: 0.4, seed: 1, hide: false, tag: null, ramp: 'flame', behind: 0.12 }, o);
  /** motes({ n, at: the middle, size: [w, h, d], kind: 'snow' | 'ember' | 'dust', ... }): ember: at is where they rise from */
  const MOTES = { snow: { ramp: 'snow', level: 0.42, lit: 0.9, v: [0.12, -0.9, 0], sway: 0.12, px: 0.018, rise: 0, big: 2 }, dust: { ramp: 'bone', level: 0, lit: 0.55, v: [0.02, -0.025, 0.01], sway: 0.05, px: 0.004, rise: 0, big: 1 }, ember: { ramp: 'flame', level: 0.8, lit: 0, v: [0, 0.6, 0], sway: 0.07, px: 0.008, rise: 1, big: 2 } };
  G.motes = o => { const k = MOTES[(o && o.kind) || 'snow'] || MOTES.snow; return Object.assign({ n: 200, at: [0, 0, 0], size: [6, 3, 6], hide: false, tag: null, speed: 1, streak: 0 }, k, o, { kind: 'motes' }); };
  function Light(o) { this.at = [0, 0, 0]; this.power = 1; this.reach = 8; this.warm = 1; this.flick = 0; this.shake = 0; this.seed = 1; this.shadow = null; this.on = 1; this._w = 1; this._s = 0; this.l = 1; this.p = [0, 0, 0]; this.j = [0, 0, 0]; Object.assign(this, o || {}); }
  /** to(on, seconds): brings a light up or down. out(): dead, at once */
  Light.prototype.to = function (v, secs) { if (!secs || !V6.motion) { this.on = v; this._s = 0; } else { this._w = v; this._s = (v - this.on) / secs; } return this; };
  Light.prototype.out = function () { this.on = 0; this._s = 0; return this; };
  Light.prototype.step = function (t, dt) {
    if (this._s) { this.on += this._s * dt; if ((this._s > 0) === (this.on >= this._w)) { this.on = this._w; this._s = 0; } }
    const f = V6.motion ? this.flick : 0, s = this.seed * 131; this.l = this.on * (1 - f * (0.5 + 0.28 * wave(t * 9, s) + 0.22 * wave(t * 3.1, s + 7)));
    const k = V6.motion ? this.shake : 0; for (let i = 0; i < 3; i++) this.j[i] = k * wave(t * 5.3, s + 20 + i) + k * 0.5 * wave(t * 11, s + 30 + i);
  };
  G.light = o => new Light(o);

  /** scene({ ambient, moon, fog, sky }) */
  G.scene = function (o) {
    const S = {
      list: [], t: 0, tick: 0,
      ambient: { up: 0.012, down: 0.006, warm: 0 },                                                                    // the last light in the dark
      moon: new Light({ to: [0.4, 0.7, 0.5], power: 0, warm: 0, shadow: null }),                                       // to: from the room towards it. shadow: { at: the middle of what it covers, size: metres }
      lights: [],                                                                                                       // up to three; one may have shadow: { dir: [x, y, z], fov }
      spot: new Light({ dir: [0, 0, -1], cone: 17, core: 7, power: 0, reach: 12, warm: 0.62, shadow: true }),           // the lantern's beam: cone and core in degrees from its middle
      fog: { from: 4, by: 0.05, level: 0, ramp: 'sky' },                                                                // by 0.05: half gone 17 m further on
      sky: null,                                                                                                        // { top, low, stars, moon: { to, size: degrees, light } }
      add(n, p) { if (n instanceof Mesh) n = new Node(n, p); if (n instanceof Light) { S.lights.push(n); return n; } S.list.push(n); return n; },
      remove(n) { let i = S.list.indexOf(n); if (i >= 0) S.list.splice(i, 1); i = S.lights.indexOf(n); if (i >= 0) S.lights.splice(i, 1); return n; },
      /** step(dt): the figures in it, the fire, the flicker. Once a frame */
      step(dt) { const d = V6.motion ? dt : 0; S.t += d; S.tick++; for (const n of S.list) stepAll(n, d); for (const l of S.lights) l.step(S.t, d); S.moon.step(S.t, d); S.spot.step(S.t, d); return S; }
    };
    if (o) for (const k in o) { if (k === 'moon' || k === 'spot') Object.assign(S[k], o[k]); else if (k === 'ambient' || k === 'fog') Object.assign(S[k], o[k]); else S[k] = o[k]; }
    S.step(0); return S;
  };
  function stepAll(n, dt) { if (n.hide) return; if (n.step && n instanceof Model) n.step(dt); if (n.kids) for (const k of n.kids) stepAll(k, dt); }

  /* ---------------------------------------------------------------- camera */
  /** camera({ at: [x, y, z], yaw, pitch, roll, lens }): degrees. yaw 0 looks to -z, 90 to +x (right), -90 to -x (left), 180 back.
      pitch up is positive, roll to the right is positive. lens: how much it sees from top to bottom, 58; wide: at least that much
      from left to right, so a phone held upright sees more above and below, not a slit */
  G.camera = function (o) {
    const C = Object.assign({ at: [0, 1.6, 0], yaw: 0, pitch: 0, roll: 0, lens: 58, wide: 50, near: 0.05, far: 80, hide: null, sway: 0, walk: 0, stride: 0.52, lead: 0, bob: 1, onstep: null }, o);
    const S = { ph: 0, side: 1, t: 0, sh: 0, sd: 0, sl: 1, w: 0 }; C.eye = { at: [0, 0, 0], yaw: 0, pitch: 0, roll: 0 }; C.V = M4(); C.P = M4(); C.VP = M4(); C.I = M4(); C.W = M4(); C.w = 0; C.h = 0;
    /** step(dt): the walk (walk: 0..1, a step every stride seconds; onstep(side) when a foot lands), the breath (sway: 0..1), the shake */
    C.step = function (dt) {
      const m = V6.motion ? 1 : 0; S.t += dt * m; S.w += (C.walk - S.w) * Math.min(1, dt * 9);
      if (C.walk > 0.02) { if (S.w < 0.2 && S.ph === Math.floor(S.ph)) S.ph += C.lead; const was = Math.floor(S.ph); S.ph += dt / C.stride; if (Math.floor(S.ph) !== was) { S.side = -S.side; if (C.onstep) C.onstep(S.side); } } else if (S.w < 0.02) S.ph = Math.floor(S.ph);
      const e = C.eye, k = S.w * C.bob * m, f = S.ph - Math.floor(S.ph), a = f * Math.PI, s = S.side, y = -Math.abs(Math.cos(a)) * 0.034 * k, x = Math.sin(a) * s * 0.026 * k, b = C.sway * m, ya = C.yaw * RAD;
      S.sh = Math.max(0, S.sh - dt / S.sl); const q = S.sh * S.sd * m, tick = Math.floor(S.t * 30);
      e.at[0] = C.at[0] + Math.cos(ya) * x + (hash(tick, 3) - 0.5) * q * 0.03; e.at[1] = C.at[1] + y + Math.sin(S.t * 1.5) * 0.006 * b + (hash(tick, 5) - 0.5) * q * 0.03; e.at[2] = C.at[2] + Math.sin(ya) * x;
      e.yaw = C.yaw + wave(S.t * 0.45, 11) * 0.7 * b + (hash(tick, 7) - 0.5) * q * 3; e.pitch = C.pitch + wave(S.t * 0.38, 12) * 0.5 * b + Math.sin(S.t * 1.5) * 0.12 * b + Math.cos(a * 2) * 0.25 * k + (hash(tick, 9) - 0.5) * q * 3; e.roll = C.roll + Math.sin(a) * s * 0.75 * k + (hash(tick, 11) - 0.5) * q * 4;
      return C;
    };
    /** shake(how much 0..3, seconds) */
    C.shake = function (by, secs) { S.sh = 1; S.sd = by; S.sl = secs || 0.4; return C; };
    C.still = function () { S.sh = 0; S.w = 0; S.ph = 0; return C.step(0); };
    /** what the picture needs; draw() calls it. aim(w, h) by hand if you ask where things are before the first draw */
    C.aim = function (w, h) {
      const e = C.eye, a = e.yaw * RAD, p = e.pitch * RAD, r = e.roll * RAD, asp = w / h; C.w = w; C.h = h; C.fov = Math.min(100, Math.max(C.lens, 2 * Math.atan(Math.tan(Math.min(C.wide, 150) * RAD / 2) / asp) * DEG));
      const fx = Math.sin(a) * Math.cos(p), fy = Math.sin(p), fz = -Math.cos(a) * Math.cos(p); let rx = Math.cos(a), ry = 0, rz = Math.sin(a), ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
      if (r) { const c = Math.cos(r), s = Math.sin(r), X = rx * c - ux * s, Y = ry * c - uy * s, Z = rz * c - uz * s; ux = ux * c + rx * s; uy = uy * c + ry * s; uz = uz * c + rz * s; rx = X; ry = Y; rz = Z; }
      const W = C.W; W[0] = rx; W[1] = ry; W[2] = rz; W[4] = ux; W[5] = uy; W[6] = uz; W[8] = -fx; W[9] = -fy; W[10] = -fz; W[12] = e.at[0]; W[13] = e.at[1]; W[14] = e.at[2]; W[15] = 1;
      invert(C.V, W); perspective(C.P, C.fov, asp, C.near, C.far); mul(C.VP, C.P, C.V); invert4(C.I, C.VP); return C;
    };
    /** project([x, y, z]) -> { x, y } in the picture's pixels, z: metres away, on: is it in the picture */
    C.project = function (p) { const m = C.VP, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15], x = (m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, y = (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w; return { x: (x * 0.5 + 0.5) * C.w, y: (0.5 - y * 0.5) * C.h, z: w, on: w > 0 && Math.abs(x) <= 1 && Math.abs(y) <= 1 }; };
    /** rect([x0, y0, z0], [x1, y1, z1]) -> { x, y, w, h } of a box in the picture, or null: for the button over a thing */
    C.rect = function (a, b) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0; for (let i = 0; i < 8; i++) { const q = C.project([i & 1 ? b[0] : a[0], i & 2 ? b[1] : a[1], i & 4 ? b[2] : a[2]]); if (q.z <= C.near) continue; n++; x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); } if (!n) return null; x0 = clamp(Math.floor(x0), 0, C.w); x1 = clamp(Math.ceil(x1), 0, C.w); y0 = clamp(Math.floor(y0), 0, C.h); y1 = clamp(Math.ceil(y1), 0, C.h); return x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null; };
    /** ray(x, y in the picture) -> { at, dir } */
    C.ray = function (x, y) { const u = x / C.w * 2 - 1, v = 1 - y / C.h * 2, m = C.I, f = z => { const w = m[3] * u + m[7] * v + m[11] * z + m[15]; return [(m[0] * u + m[4] * v + m[8] * z + m[12]) / w, (m[1] * u + m[5] * v + m[9] * z + m[13]) / w, (m[2] * u + m[6] * v + m[10] * z + m[14]) / w]; }, a = f(-1), b = f(1), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]); return { at: C.eye.at.slice(), dir: d.map(k => k / l) }; };
    /** the direction it looks in: for the lantern */
    C.dir = function (o) { o = o || [0, 0, 0]; o[0] = -C.W[8]; o[1] = -C.W[9]; o[2] = -C.W[10]; return o; };
    /** a place given from the eye ([right, up, forward]) in the room: where the lantern hangs */
    C.from = function (r, u, f, o) { const W = C.W; o = o || [0, 0, 0]; for (let i = 0; i < 3; i++) o[i] = W[12 + i] + W[i] * r + W[4 + i] * u - W[8 + i] * f; return o; };
    /** lookAt([x, y, z]): turns yaw and pitch there */
    C.lookAt = function (p) { const x = p[0] - C.at[0], y = p[1] - C.at[1], z = p[2] - C.at[2]; C.yaw = Math.atan2(x, -z) * DEG; C.pitch = Math.atan2(y, Math.hypot(x, z)) * DEG; return C; };
    C.step(0); C.aim(320, 200); return C;
  };
  /** the turn (rot[1]) that makes a thing at a face b */
  G.facing = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]) * DEG;

  /* ================================================================= looks */
  const LOOK = {
    exposure: 1,          // times all the light
    contrast: 1.12,       // round pivot: more: fewer middle tones
    pivot: 0.42,
    dither: 0.35,         // how wide the dithered seam between two colours is: 0 none, 1 all the way
    outline: 0.85,        // the dark line a thing draws on what is behind it
    crease: 0.05,         // the step of light on edges that turn up or to the left
    corners: 0.75, cornerSize: 0.28,   // the dark in corners, and how far it reaches in metres
    haze: 1,              // the beam in the air
    vignette: 0.34,
    dark: 0,              // 1: black, colour by colour
    flash: 0,             // 1: white
    clear: false,         // true: nothing where there is nothing (portraits)
    camera: null          // the tablet: { noise: 0..1, jump: 0..1, ramp: 'slate', accent: 'flame' }
  };
  G.look = o => Object.assign({}, LOOK, o || {});
  G.looks = {
    night: G.look(),
    camera: G.look({ exposure: 2.2, contrast: 1.2, haze: 0.4, vignette: 0.5, camera: { noise: 0.25, jump: 0, ramp: 'slate', accent: 'flame' } }),
    portrait: G.look({ exposure: 1.25, vignette: 0, haze: 0, clear: true })
  };

  /* ================================================================== draw */
  G.stats = { ms: 0, read: 0, tris: 0, draws: 0, lost: 0, waits: 0 };
  G.shadowSize = 1024;
  const JOBS = [], FIRES = [], MOTESL = []; let jobN = 0;
  function job() { if (jobN >= JOBS.length) JOBS.push({ n: null, m: null, mesh: null, J: null, bones: new Float32Array(12), count: 1, x: 0, y: 0, z: 0, r: 0, see: true, cast: true, near: false }); return JOBS[jobN++]; }
  const Wn = [M4(), M4(), M4(), M4(), M4(), M4(), M4(), M4()];
  function walk(n, parent, deep, cam, see) {
    if (n.hide || n.fade === 0) return;
    if (n.tag && cam.hide && cam.hide[n.tag]) see = false;
    if (n.kind === 'fire') { if (see) FIRES.push(n); return; } if (n.kind === 'motes') { if (see) MOTESL.push(n); return; }
    let world;
    if (n instanceof Model) {
      pack(n); if (parent) { warn('a figure inside a group: put it into the scene itself'); }
      const j = job(); j.n = n; j.mesh = n.mesh; j.J = n.J; j.B = n.bones; j.count = n.rig.names.length; j.see = see; j.cast = n.cast; j.near = false;
      const b = buffer(n.mesh, n.J), s = typeof n.scale === 'number' ? n.scale : Math.max(...n.scale); point(V, n.m, b.c[0], b.c[1], b.c[2]); j.x = V[0]; j.y = V[1]; j.z = V[2]; j.r = (n.r || b.r * 1.7) * s; world = n.m;
    } else {
      const s = n.scale, k = s.length ? s : null; compose(Wn[deep], n.at[0], n.at[1], n.at[2], qEuler(Q, n.rot[0], n.rot[1], n.rot[2]), k ? k[0] : s, k ? k[1] : s, k ? k[2] : s);
      if (n.on) mul(n.m, mul(Ma, n.on.model.m, n.on.model.W[n.on.i]), Wn[deep]); else if (n.view) mul(n.m, cam.W, Wn[deep]); else if (parent) mul(n.m, parent, Wn[deep]); else n.m.set(Wn[deep]);
      if (n.mesh && n.mesh.d.length) {
        const j = job(), b = buffer(n.mesh, null), w = n.m; j.n = n; j.mesh = n.mesh; j.J = null; j.B = j.bones; j.count = 1; j.see = see; j.cast = n.cast && !n.view; j.near = n.view;
        for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) j.bones[r * 4 + c] = w[c * 4 + r];
        point(V, w, b.c[0], b.c[1], b.c[2]); j.x = V[0]; j.y = V[1]; j.z = V[2]; j.r = b.r * Math.max(Math.hypot(w[0], w[1], w[2]), Math.hypot(w[4], w[5], w[6]), Math.hypot(w[8], w[9], w[10]));
      }
      world = n.m;
    }
    if (n.kids) { if (deep > 6) { warn('groups are at most seven deep'); return; } for (const c of n.kids) walk(c, c.on ? null : world, deep + 1, cam, see); }
  }
  function inside(m, j) {                                          // is any of the ball in front of all six sides?
    for (let i = 0; i < 6; i++) { const s = i & 1 ? -1 : 1, k = i >> 1, a = m[3] + s * m[k], b = m[7] + s * m[4 + k], c = m[11] + s * m[8 + k], d = m[15] + s * m[12 + k]; if (a * j.x + b * j.y + c * j.z + d < -j.r * Math.hypot(a, b, c)) return false; }
    return true;
  }
  const VPM = M4(), VPP = M4(), VPS = M4(), VPt = M4(), PRt = M4(), F9 = new Float32Array(9), PT = new Float32Array(12), PC = new Float32Array(12); let shStamp = '', shScene = null, texel = [0, 0, 0];
  function drawDepth(P, vp, map, S) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, map.f); gl.viewport(0, 0, S, S); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(P.uVP, false, vp);
    for (let i = 0; i < jobN; i++) { const j = JOBS[i]; if (!j.cast || !inside(vp, j)) continue; const b = buffer(j.mesh, j.J); gl.uniform4fv(P.uB, j.B, 0, j.count * 12); gl.bindVertexArray(b.vao); gl.drawArrays(gl.TRIANGLES, 0, b.n); G.stats.draws++; }
  }
  function own(g, w, h) { if (!g._p || g._p.gen !== gen) { const k = w + 'x' + h, was = pools.get(k); pools.delete(k); g._p = pool(w, h); g._p.gen = gen; pools.delete(k); if (was) pools.set(k, was); } return g._p; }
  function lit(S) { for (const l of S.lights) at3(l); at3(S.moon); at3(S.spot); }
  function at3(l) { l.p[0] = l.at[0] + l.j[0]; l.p[1] = l.at[1] + l.j[1]; l.p[2] = l.at[2] + l.j[2]; }
  const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  function setLights(U, S, eye) {
    const a = S.ambient; gl.uniform4f(U.uAmb, a.up, a.down, a.warm || 0, 0); if (U.uEye) gl.uniform3f(U.uEye, eye[0], eye[1], eye[2]);
    const m = S.moon, d = norm(m.to); gl.uniform4f(U.uMoonD, d[0], d[1], d[2], 0); gl.uniform4f(U.uMoonC, m.power * m.l, m.warm, m.shadow ? 1 : 0, 0);
    PT.fill(0); PC.fill(0); for (let i = 0; i < Math.min(3, S.lights.length); i++) { const l = S.lights[i]; PT.set(l.p, i * 4); PT[i * 4 + 3] = l.reach; PC[i * 4] = l.power * l.l; PC[i * 4 + 1] = l.warm; PC[i * 4 + 2] = l === S._sh ? 1 : 0; }
    if (U.uPt) gl.uniform4fv(U.uPt, PT); if (U.uPc) gl.uniform4fv(U.uPc, PC); setSpot(U, S);
    gl.uniformMatrix4fv(U.uShM, false, VPM); gl.uniformMatrix4fv(U.uShP, false, VPP); gl.uniform3f(U.uShT, texel[0], texel[1], texel[2]);
  }
  function setSpot(U, S) { const s = S.spot, d = norm(s.dir); gl.uniform4f(U.uSpP, s.p[0], s.p[1], s.p[2], s.reach); gl.uniform4f(U.uSpD, d[0], d[1], d[2], Math.cos(s.cone * RAD)); gl.uniform4f(U.uSpC, s.power * s.l, s.warm, Math.cos(s.core * RAD), s.shadow ? 1 : 0); gl.uniformMatrix4fv(U.uShS, false, VPS); }
  const bindT = (u, target, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(target, t); };

  /** draw(scene, camera, g, look) -> true when there is a picture. g: a V6.Surface of any size (the stage's frame, a portrait), or a
      G.picture() for a screen inside the scene. Every colour it writes is one of V6.PAL's. */
  G.draw = function (S, cam, g, look) {
    if (!G.ok) return false; look = look || G.looks.night; const t0 = performance.now(), w = g.W, h = g.H, st = G.stats; st.tris = st.draws = 0;
    try {
      cam.aim(w, h); jobN = 0; FIRES.length = MOTESL.length = 0; for (const n of S.list) walk(n, null, 0, cam, true);
      if (lutOld) bakeLut(); if (texOld) bakeTex(); const sh = shadows(), p = g._pic ? own(g, w, h) : pool(w, h); lit(S);
      gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.bindVertexArray(null); gl.disable(gl.CULL_FACE);
      bindT(0, gl.TEXTURE_2D_ARRAY, texArr); bindT(1, gl.TEXTURE_2D, info); bindT(5, gl.TEXTURE_2D, noneTex);
      /* shadows, once a step for each scene however many cameras look at it */
      const stamp = S.tick + ':' + gen + ':' + S.spot.p.join() + S.spot.dir.join() + S.spot.l; S._sh = null; for (const l of S.lights.slice(0, 3)) if (l.shadow && l.l > 0 && !S._sh) S._sh = l;
      if (shScene !== S || shStamp !== stamp) {
        shScene = S; shStamp = stamp; for (const u of [2, 3, 4]) bindT(u, gl.TEXTURE_2D, null);
        const P = use(prog.depth), z = G.shadowSize; gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
        if (S.moon.shadow && S.moon.l * S.moon.power > 0) { const q = S.moon.shadow, d = norm(S.moon.to), a = q.at || [0, 1, 0], s = q.size || 8; lookDir(VPt, a[0] + d[0] * 20, a[1] + d[1] * 20, a[2] + d[2] * 20, -d[0], -d[1], -d[2]); mul(VPM, ortho(PRt, s, s, 1, 45), VPt); texel[0] = s / z * 1.5; drawDepth(P, VPM, sh.maps[0], z); }
        if (S._sh) { const l = S._sh, q = l.shadow, d = q.dir || [0, 0, 1], f = q.fov || 130; lookDir(VPt, l.p[0], l.p[1], l.p[2], d[0], d[1], d[2]); mul(VPP, perspective(PRt, f, 1, q.near || 0.12, l.reach * 1.2), VPt); texel[1] = 2 * Math.tan(f * RAD / 2) / z * 1.5; drawDepth(P, VPP, sh.maps[1], z); }
        if (S.spot.shadow && S.spot.l * S.spot.power > 0) { const l = S.spot, f = Math.min(l.cone * 2 + 4, 120); lookDir(VPt, l.p[0], l.p[1], l.p[2], l.dir[0], l.dir[1], l.dir[2]); mul(VPS, perspective(PRt, f, 1, 0.15, l.reach * 1.1), VPt); texel[2] = 2 * Math.tan(f * RAD / 2) / z * 1.5; drawDepth(P, VPS, sh.maps[2], z); }
        gl.disable(gl.POLYGON_OFFSET_FILL);
      }
      for (let i = 0; i < 3; i++) bindT(2 + i, gl.TEXTURE_2D, sh.maps[i].t);
      /* what is where, how light, of what */
      for (const u of [6, 7, 8]) bindT(u, gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, p.f); gl.viewport(0, 0, w, h); gl.clearBufferfv(gl.COLOR, 0, [S.sky ? 0 : S.fog.level, rampNo(S.fog.ramp) / 255, 0, 0]); gl.clearBufferfv(gl.COLOR, 1, [0.5, 0.5, 1, 0]); gl.clearBufferfi(gl.DEPTH_STENCIL, 0, 1, 0);
      const V_ = cam.V, e = cam.eye.at; F9[0] = V_[0]; F9[1] = V_[1]; F9[2] = V_[2]; F9[3] = V_[4]; F9[4] = V_[5]; F9[5] = V_[6]; F9[6] = V_[8]; F9[7] = V_[9]; F9[8] = V_[10];
      const fog = U => gl.uniform4f(U.uFog, S.fog.from, S.fog.by, S.fog.level, rampNo(S.fog.ramp));
      if (S.sky) { const P = use(prog.sky), k = S.sky, m = k.moon, d = m ? norm(m.to || S.moon.to) : [0, 1, 0]; gl.depthMask(false); gl.uniformMatrix4fv(P.uInv, false, cam.I); gl.uniform4f(P.uSky, k.top === undefined ? 0.17 : k.top, k.low === undefined ? 0.29 : k.low, rampNo(k.ramp || 'sky'), k.stars || 0); gl.uniform4f(P.uSk2, 0, m ? (m.light === undefined ? 1 : m.light) : 0, rampNo((m && m.ramp) || 'slate'), 0); gl.uniform4f(P.uMd, d[0], d[1], d[2], m ? (m.size || 3) * RAD : 0); gl.uniform1f(P.uTime, S.t); fog(P); gl.bindVertexArray(vaoNone); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); }
      const P = use(prog.scene); gl.uniformMatrix4fv(P.uVP, false, cam.VP); gl.uniformMatrix3fv(P.uView, false, F9); gl.uniform1f(P.uExp, look.exposure); fog(P); setLights(P, S, e);
      for (let i = 0; i < jobN; i++) {
        const j = JOBS[i], n = j.n; if (!j.see || !(j.near || inside(cam.VP, j))) continue; const b = buffer(j.mesh, j.J), pic = n.picture && n.picture !== g && n.picture._p && n.picture._p.gen === gen ? n.picture._p.c : null;
        if (pic) bindT(5, gl.TEXTURE_2D, pic); gl.uniform4f(P.uNode, n.ramp === null || n.ramp === undefined ? -1 : rampNo(n.ramp), n.shade, n.glow, n.fade); gl.uniform4f(P.uNod2, pic ? 1 : 0, n.glowing, n.warm, n.edge ? 1 : 0);
        gl.uniform4fv(P.uB, j.B, 0, j.count * 12); gl.bindVertexArray(b.vao); gl.drawArrays(gl.TRIANGLES, 0, b.n); st.draws++; st.tris += b.n / 3;
      }
      if (FIRES.length) { const P2 = use(prog.flame); gl.uniformMatrix4fv(P2.uVP, false, cam.VP); gl.bindVertexArray(vaoNone); for (const f of FIRES) { if (f.high <= 0.02) continue; const x = f.at[0] - e[0], z = f.at[2] - e[2], l = 1 / (Math.hypot(x, z) || 1); gl.uniform4f(P2.uF, f.at[0], f.at[1], f.at[2], 0); gl.uniform4f(P2.uFs, f.w, f.h, f.seed, Math.floor(S.t * 12) / 12 + f.seed * 3.7); gl.uniform4f(P2.uFl, Math.min(1.1, f.high), rampNo(f.ramp), f.bright, f.wild); gl.uniform3f(P2.uFr, -z * l, 0, x * l); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); st.draws++; } }
      if (MOTESL.length) { const P3 = use(prog.mote); gl.uniformMatrix4fv(P3.uVP, false, cam.VP); gl.uniform1f(P3.uPx, h * cam.P[5] * 0.5); gl.uniform2f(P3.uHalf, w * 0.5, h * 0.5); gl.uniform1f(P3.uExp, look.exposure); fog(P3); setLights(P3, S, e); gl.bindVertexArray(vaoNone); for (const m of MOTESL) { gl.uniform4f(P3.uMb, m.at[0], m.at[1], m.at[2], 0); gl.uniform4f(P3.uMs, m.size[0], m.size[1], m.size[2], m.px); gl.uniform4f(P3.uMv, m.v[0] * m.speed, m.v[1] * m.speed, m.v[2] * m.speed, m.sway); gl.uniform4f(P3.uMk, S.t, m.rise, m.big, m.streak); gl.uniform4f(P3.uMc, rampNo(m.ramp), m.level, m.lit, 0.2); gl.drawArrays(gl.POINTS, 0, m.n); st.draws++; } }
      /* the palette pass */
      const O = use(prog.post), L = look, c = L.camera, spot = S.spot.power * S.spot.l > 0; for (const u of [5]) bindT(u, gl.TEXTURE_2D, noneTex);
      gl.bindFramebuffer(gl.FRAMEBUFFER, p.f2); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); bindT(6, gl.TEXTURE_2D, p.g0); bindT(7, gl.TEXTURE_2D, p.g1); bindT(8, gl.TEXTURE_2D, p.z); bindT(9, gl.TEXTURE_2D, lut); bindT(10, gl.TEXTURE_2D, palTex);
      gl.uniform4f(O.uL1, L.contrast, L.dither, L.outline, L.crease); gl.uniform4f(O.uL2, L.corners, L.cornerSize, spot ? L.haze * L.exposure : 0, L.vignette); gl.uniform4f(O.uL3, L.dark, L.flash, L.clear ? 1 : 0, L.pivot);
      gl.uniform4f(O.uC1, c ? 1 : 0, c ? c.noise || 0 : 0, c ? c.jump || 0 : 0, S.t); gl.uniform4f(O.uC2, rampNo((c && c.ramp) || 'slate'), rampNo((c && c.accent) || 'flame'), g._pic ? 1 : 0, 0);
      const m = cam.P; gl.uniform4f(O.uPrj, -m[14], -m[10], 1 / m[0], 1 / m[5]); gl.uniform2i(O.uDim, w, h); gl.uniformMatrix4fv(O.uInv, false, cam.I); setSpot(O, S); gl.uniform3f(O.uEye, e[0], e[1], e[2]); gl.uniform3f(O.uShT, texel[0], texel[1], texel[2]);
      gl.bindVertexArray(vaoNone); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
      if (g._pic) { st.ms = performance.now() - t0; return true; }
      const ok = fetchTo(p, g); st.ms = performance.now() - t0; return ok;
    } catch (err) { if (!lost && !(gl && gl.isContextLost())) { console.error(err); gl = null; } return false; }
  };
  /* ONTO THE STAGE. The picture is read back into the Surface, so everything of the site (the fx canvas, the HUD, words on top, the
     tablet round a picture) goes on working on it. 'late': two buffers take turns, and a fence tells which picture has arrived, so the
     one of the frame before is copied while this one is being made and nobody waits; on a busy computer it is the one before that.
     The first picture, one after a gap, and every one with motion off is read at once.
     So what is drawn on top by hand can sit exactly on a thing in it: give the Surface a g.tag before draw(), and g.shown is the tag of the
     picture that is in it afterwards. */
  const LATE = [];
  function forget(l) { if (l.gen === gen) for (const o of l.two) { gl.deleteBuffer(o.b); if (o.s) gl.deleteSync(o.s); } l.gen = -1; }
  function late(g, n) {
    let l = g._late; if (l && l.gen === gen && l.n === n) return l; if (l) forget(l);
    l = g._late = { two: [{ b: gl.createBuffer(), s: null, full: false }, { b: gl.createBuffer(), s: null, full: false }], n, gen, at: -1e9 };
    LATE.push(l); if (LATE.length > 24) forget(LATE.shift()); return l;
  }
  function fetchTo(p, g) {
    if (G.way === 'none') return true;                                                                          // for measuring only
    const n = p.w * p.h * 4, t = performance.now(); if (!g._u8 || g._u8.buffer !== g.buf.buffer || g._u8.length !== n) g._u8 = new Uint8Array(g.buf.buffer, g.buf.byteOffset, n);
    gl.bindFramebuffer(gl.FRAMEBUFFER, p.f2);
    if (G.way === 'late' && V6.motion) {
      const l = late(g, n), had = t - l.at < 120; if (!had) l.two[0].full = l.two[1].full = false; const fresh = l.two[0], old = l.two[1];
      if (had) { const slow = old.full && gl.getSyncParameter(fresh.s, gl.SYNC_STATUS) !== gl.SIGNALED; if (slow) G.stats.waits++; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, slow ? old.b : fresh.b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, g._u8); g.shown = (slow ? old : fresh).tag; }
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, old.b); gl.bufferData(gl.PIXEL_PACK_BUFFER, n, gl.STREAM_READ);                    // (fresh room each time, or Chrome warns)
      gl.readPixels(0, 0, p.w, p.h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      if (old.s) gl.deleteSync(old.s); old.s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); old.full = true; old.tag = g.tag; l.two[0] = old; l.two[1] = fresh; l.at = t;
      if (!had) { gl.readPixels(0, 0, p.w, p.h, gl.RGBA, gl.UNSIGNED_BYTE, g._u8); g.shown = g.tag; }
    } else { g.shown = g.tag; if (g._late) g._late.at = -1e9; gl.readPixels(0, 0, p.w, p.h, gl.RGBA, gl.UNSIGNED_BYTE, g._u8); }
    G.stats.read = performance.now() - t; return true;
  }
  G.way = 'late';                                                   // or 'sync'

  /** picture(w, h): a small screen that lives in the scene: draw a camera into it, then give it to a node: G.node(G.plane(.4, .25), { picture: pic }).
      It shows on the tablet colour by colour, unlit */
  G.picture = (w, h) => ({ _pic: true, W: w, H: h, _p: null });
  /** surface(w, h): a V6.Surface to draw into and blit */
  G.surface = (w, h) => new V6.Surface(w, h);
  Object.defineProperty(G, 'ok', { get() { return context(); } });
  G.why = () => (context() ? '' : !gl ? 'no webgl2' : 'lost');
  /** wake(): makes the context and starts the shaders before they are needed.  rest(): gives the big things back when the game is left */
  G.wake = () => context();
  G.rest = function () { if (!gl || lost) return; for (const p of pools.values()) drop(p); pools.clear(); for (const l of LATE) forget(l); LATE.length = 0; if (shadow && shadow.gen === gen) for (const s of shadow.maps) { gl.deleteTexture(s.t); gl.deleteFramebuffer(s.f); } shadow = null; shScene = null; gl.flush(); };
  G._gl = () => gl; G._pool = (w, h) => pools.get(w + "x" + h);                       // for checks
  G.clamp = clamp; G.lerp = lerp; G.wave = wave; G.hash = hash; G.ease = EASE;

  /* =============================================================== figures */
  const F = N.figures = { list: [], def: {} };
  /** figure(id, def): puts a figure on the list (the viewer and the game read it from there) */
  F.figure = N.figure = function (id, def) { if (!F.def[id]) F.list.push(id); F.def[id] = Object.assign({ id, name: id, line: '', poses: {}, clips: {}, idle: null, scare: null, scareSecs: 1, scream: null, face: null, names: {} }, def); return F.def[id]; };
  F.get = id => F.def[id] || null;
  /** make(id): a new one of it, in its rest pose */
  F.make = function (id) {
    const d = typeof id === 'string' ? F.def[id] : id; if (!d) { warn('no figure called ' + id); return null; }
    const m = d.build(G); m.def = d; m.id = d.id; if (!Object.keys(m.poses).length) m.poses = d.poses || {}; if (!Object.keys(m.clips).length) m.clips = d.clips || {}; if (!m.idle) m.idle = d.idle || null; if (d.fps && !m.fps) m.fps = d.fps;
    const first = d.rest || Object.keys(m.poses)[0]; if (first) m.set(first); m.step(0); return m;
  };

  /** scare(id or def, { from, scene, cam, sound: true, floor: 0, secs }) -> { step(dt) -> still running, draw(g), over }
      The whole of it: the light dies, a quarter second of nothing, then the figure's own scare(cx), then black. The viewer and
      the game both use this one, so what he sees there is what the player gets. */
  G.scare = function (id, o) {
    o = o || {}; const d = typeof id === 'string' ? F.def[id] : id, own = !o.scene, S = o.scene || G.scene({ ambient: { up: 0.002, down: 0.001 }, fog: { from: 6, by: 0.2, level: 0 } }), cam = G.camera({ at: o.cam ? o.cam.eye.at.slice() : [0, (o.floor || 0) + 1.6, 0], lens: 58, near: 0.03, hide: o.cam ? o.cam.hide : null });
    const model = o.model || F.make(d), from = o.from || [0, 0, -3], had = o.scene ? { up: S.ambient.up, down: S.ambient.down, moon: S.moon.on, spot: S.spot.on, L: S.lights.slice(), hide: S.list.filter(n => n instanceof Model && !n.hide) } : null;
    const light = G.light({ at: [0, 1, 0], power: 0, reach: 9, warm: 0.7, flick: 0.35, seed: 5, shadow: null }), look = G.look(Object.assign({ vignette: 0.2, haze: 0, contrast: 1.2 }, o.look)), DARK = d.scareDark === undefined ? 0.25 : d.scareDark, BLACK = 0.4;
    if (had) { S.ambient.up = 0.002; S.ambient.down = 0.001; S.moon.out(); S.spot.out(); S.lights = []; for (const n of had.hide) n.hide = true; }
    S.lights.unshift(light); S.add(model); model.hide = true;
    const e = cam.at, dx = from[0] - e[0], dz = from[2] - e[2], l = Math.hypot(dx, dz) || 1, dir = [dx / l, 0, dz / l], secs = o.secs || d.scareSecs || 1;
    cam.yaw = Math.atan2(dir[0], -dir[2]) * DEG;
    const cx = {
      G, u: 0, t: 0, dt: 0, secs, still: !V6.motion, model, scene: S, cam, light, look, eye: e, dir, was: o.cam ? { yaw: o.cam.eye.yaw, pitch: o.cam.eye.pitch } : null, far: Math.max(1.6, Math.min(4, l)), floor: o.floor || 0,
      /** place(metres away, metres to the right, metres up): stands the figure there, its front to the eye */
      place(m, x, y) { model.at[0] = e[0] + dir[0] * m - dir[2] * (x || 0); model.at[1] = cx.floor + (y || 0); model.at[2] = e[2] + dir[2] * m + dir[0] * (x || 0); model.rot[1] = Math.atan2(-dir[0], -dir[2]) * DEG; return model; },
      /** turn(u, yaw, pitch): he turns to it, from where he was looking (was) to there; u 0 .. 1. For whatever comes from behind him */
      turn(u, yaw, pitch) { const k = cx.was && !cx.still ? Math.pow(1 - clamp(u, 0, 1), 3) : 0; let d = k ? (cx.was.yaw - yaw) % 360 : 0; d = clamp(d > 180 ? d - 360 : d < -180 ? d + 360 : d, -140, 140); cam.yaw = yaw + d * k; cam.pitch = pitch + (k ? cx.was.pitch - pitch : 0) * k; },
      /** face() -> where the middle of its face is in the room (def.face: [joint, [x, y, z]]) */
      face(p) { const f = d.face || [model.rig.no.head !== undefined ? 'head' : model.rig.names[model.rig.names.length - 1], [0, 0, 0]]; return model.where(f[0], f[1], p); },
      /** prop(mesh, metres away, metres to the right, metres up): something else that stands there for as long as the jumpscare lasts */
      prop(mesh, m, x, y) { const n = S.add(mesh, { cast: false, edge: false, warm: 0, at: [e[0] + dir[0] * m - dir[2] * (x || 0), cx.floor + (y || 0), e[2] + dir[2] * m + dir[0] * (x || 0)], rot: [0, Math.atan2(-dir[0], -dir[2]) * DEG, 0] }); props.push(n); return n; },
      shake(by, s) { cam.shake(by, s || 0.2); }, ease: EASE, clamp, lerp,
      /** jolt(seconds since the blow) -> 1 .. -1: the picture is thrown once and swings back, and that is all of it. What is large and pale may change direction
          three times a second and no more, or the picture flashes: so no shake() of more than 0.12 once a figure is near, no light that goes off and on, no white frame */
      jolt(x) { return cx.still || x < 0 ? 0 : Math.exp(-x * 8) * Math.sin(Math.min(x, 0.36) * 17.4); }
    };
    let t = 0, played = false, last = -1; const props = [];
    if (o.sound !== false && N.quiet) try { N.quiet(0.04); } catch (err) { /* it may not be there yet */ }
    const R = {
      cx, over: false, get dark() { return t < DARK || t >= DARK + secs; },
      step(dt) {
        if (R.over) return false; t += dt; const a = t - DARK;
        if (a < 0) { look.dark = 1; return true; }
        if (!played) { played = true; if (o.sound !== false && d.scream && V6.sound) { const s = [].concat(d.scream); V6.sound.play(s[0], s[1]); } }
        if (a >= secs) { look.dark = 1; model.hide = true; for (const n of props) n.hide = true; if (a >= secs + BLACK) return R.end(); return true; }
        model.hide = false; look.dark = 0; look.flash = 0; cx.dt = cx.still ? 0 : dt; cx.t = a; cx.u = cx.still ? (d.scareStill === undefined ? 0.6 : d.scareStill) : a / secs; if (cx.still && last >= 0) return true; last = 1;
        (d.scare || G.lunge)(cx); S.step(cx.dt); cam.step(cx.dt); return true;
      },
      draw(g) { return G.draw(S, cam, g, look); },
      /** over now: the lights and the others are put back, onend is called */
      end() {
        if (R.over) return false; R.over = true;
        if (had) { S.ambient.up = had.up; S.ambient.down = had.down; S.moon.on = had.moon; S.spot.on = had.spot; S.lights = had.L; for (const n of had.hide) n.hide = false; }
        S.remove(model); S.remove(light); for (const n of props) S.remove(n); if (o.onend) o.onend(); return false;
      }
    };
    return R;
  };
  /** lunge(cx): what a figure without a scare of its own does, and a start for one that has: out of the dark, into the face, and it stays there */
  G.lunge = function (cx) {
    const u = cx.u, k = clamp(u / 0.34, 0, 1), d = lerp(cx.far, 0.62, k * k * k), P = cx.model.poses;
    if (P.lunge && cx.model.name !== 'lunge') cx.model.to('lunge', 0.22, { ease: 'outQuart' });
    cx.place(d, wave(cx.t * 2.4, 3) * 0.05 * k, 0); cx.model.rot[2] = wave(cx.t * 2.2, 4) * 7 * k; cx.model.step(0);
    const f = cx.face(), e = cx.eye; cx.cam.lookAt([f[0], f[1], f[2]]); cx.cam.at[1] = lerp(cx.cam.at[1], clamp(f[1], cx.floor + 0.5, cx.floor + 2.2), 0.5);
    cx.light.at[0] = e[0] + cx.dir[0] * 0.05; cx.light.at[1] = f[1] - 0.45; cx.light.at[2] = e[2] + cx.dir[2] * 0.05; cx.light.power = lerp(0.5, 1.1, k) * (d + 0.4);
    cx.cam.roll = 5 * cx.jolt((u - 0.34) * cx.secs); if (k > 0.75) cx.shake(0.12);
  };
})();
