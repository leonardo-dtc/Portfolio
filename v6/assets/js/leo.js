'use strict';
/* v6 · leo.js · Leonardo, the character.

   One boy, 34 art pixels from hair top to sole, drawn the way a pixel artist
   draws a three-quarter sprite: hand-placed head, hair, torso, boot and prop
   grids; arms and legs laid from joint points as 2 px and 3 px strips with a
   lit and a shaded edge; one exterior ink outline; every frame composed once,
   cached, and blitted. Numbers come from REFERENCES.md and the character
   notes behind it:
     head 13 px; 1x2 ink eyes 3 px apart with a skin-shadow brow; a fringe
     that sweeps across the brow in a 3-3-2-1 step, flicks outside the
     silhouette and has a 1 px skin-shadow row under it (saint11 Fundamentals
     2, Silhouette, bangs); hair one step lighter than the ink (saint11 face);
     far limbs one ramp step darker (saint11 walk); the outline broken where
     the soles meet the ground and a 10 x 2 shadow instead (Lospec); idle
     6 x 180 ms in body > head > face > fringe order (saint11 idle); walk
     6 x 160 ms (contacts 180) with a 1 px bob, the anchor stepping with the
     planted foot (saint11 6-frame walk, Slynyrd 50); the hop from saint11
     Squash and Jump; holds from Sea of Stars (Garl); the scarf end as a
     Celeste node chain; blink, look and emote timing from the notes.

   Facing left mirrors the body, but the hair is drawn per facing (his part
   does not flip, Slynyrd 50) and his hands keep their sides: the catching
   glove stays on his left hand and the viola on his left shoulder. Goalie
   front poses (ready, butterfly, glove, blocker, beaten) face the viewer,
   are never mirrored and always show the goalie gear: one of the sets in
   GEARS ("the goalie's gear" below), picked with the look's 'gear' row.

   Contract: v6/BUILD.md, "The character". Conventions for the other parts:
     anchor   (x, y) = between the feet on the ground row. The soles sit on
              row y - 1 with no outline under them; the shadow darkens rows
              y and y + 1 one step within the ground's own palette ramp.
     head()   the point 1 px above his hair, centred on his head: the tail
              tip for V6.hot.bubble.
     bounds() the current frame's box, for hotspots (changes with actions).
     seat     V6.leo.seat = { y, x0, x1 }: seated ('sit', 'lace'), his
              thighs' lowest row is y - 7; put the bench top on row y + seat.y
              from x + seat.x0 to x + seat.x1 (facing right; mirror for left).
     options  make({ case: true }) the viola case on his back (the trail);
              make({ look: 'eyes' }) eyes-only looking (the kit);
              make({ skates: true }) or pose(.., { skates: true }): any outfit
              on skates for any action (L.opts.skates switches it later);
              set(action, { hold: k }) play up to frame k and hold ('raise'
              with hold 1 = the lantern at chest height);
              walkTo(x, { speed, onArrive, gait: 'walk' | 'glide', then });
              draw(g, { outline, shadow: false });
              pose(g, x, y, { outfit, action, frame, facing, shadow, case,
              skates, appearance, scarf: false, outline }).
     outfits  V6.leo.outfits[k] = { name, topic, sig } (sig: its signature
              action). Dressing into the rink outfit while idle goes to
              'ready'; out of it from a front pose goes to 'idle'.
     games    duck (a held tuck on skates, 24 px from hair to sole in his
              own look; a quiff, messy hair or a hat add up to 4; read
              L.bounds()), fall (feet out from under him, lands on his seat
              and slides; holds the last frame until the next action),
              blocker (front: the blocker-side high save, the glove's
              counterpart), beaten (front: the puck is in, head down, holds).
              V6.leo.actions[k] = { frames, ms, loop, front, loopFrom, still,
              skates }; V6.leo._A is the live table (pose() plays what is
              added to it).
     motion   off: walkTo teleports and calls onArrive, one-shot actions end
              at once, dress has no poof, every action shows its still frame,
              no blinking, the scarf rests.

   THE LOOK (BUILD.md, "The look"): the appearance he wears, chosen in the
   look editor (look.js). Inside this file "look" still means where he looks
   (make({ look: 'eyes' }), lookAt, applyLook); his appearance is "ap".
     V6.leo.options   the categories in order: [{ key, code, group, label,
                      choices: [{ id, label, swatch }] }]; V6.leo.groups the
                      four groups (Body, Hair, Clothes, Accessories). The
                      first choice of every category is round one's.
     V6.leo.decode(code) -> { skin, eyes, brows, outline, hair, hairColour,
                      top, topColour, trousers, shoes, headwear, hatColour,
                      glasses, scarf, case } (ids; anything unknown falls back)
     V6.leo.encode(appearance) -> code: a letter per category and its choice
                      in base 36, defaults left out, so round one is '':
                      s skin, e eyes, b brows, o outline, h hair, c hair
                      colour, t top, k top colour, p trousers, f shoes,
                      w headwear, a headwear colour, g glasses, r scarf,
                      v viola case ('h3c1g1' = quiff, brown, round glasses)
     V6.leo.setLook(appearance | code) the look every draw uses; clears the
                      frame cache. leo.js also listens to V6.on('look', code)
                      (main.js emits it at boot and on every change).
     V6.leo.code, V6.leo.appearance   the current one
     V6.leo.colours() its ramps, dark to light: { skin, hair, top, legs,
                      scarf, hat } (for parts that draw him themselves)
     one call     pose(.., { appearance }), frame(.., { appearance }) and
                  make({ appearance }) take a look of their own (code or
                  object); the cache key carries it.
   Layers, in the LPC generator's order (body 10, feet 15, legs 20, torso 35
   to 59, neck 90, face 101, eyes 105, brows 106, glasses 115, hair 120,
   hats 130): the viola case, legs and shoes, the far arm, the torso, the
   scarf, the skull and face, the hair and its lagging tip, a beanie or cap,
   the brows, nose, blush, mouth and eyes on the bare skin, the glasses, the
   outfit's own goggles or headphones, the near arm. Then the outline: ink,
   or soft (sel-out, see finish()).
   Rules for the outfits: every outfit takes the body (skin, eyes, brows,
   outline), the hair (style, colour) and the glasses. Only the everyday
   clothes ('base') take the top, its colour, the trousers, the shoes, the
   headwear, the scarf and the viola case ('Always'; 'Trail only' leaves it
   to the trail, which asks for it). The goalie mask covers the hair, eyes,
   brows and glasses (no headwear under it, no glasses over it); the skin
   shows through its cage, and a flow shows below the helmet at the back.
   The build hoodie keeps its own headphones, the lab coat its goggles (worn
   up, over the glasses), the concert suit and the sweater their own
   clothes: a hat is for the pond.
   References for the look, read live on 2026-11-21 (nothing copied; every
   grid here is drawn from scratch):
     LPC generator, liberatedpixelcup.github.io/Universal-LPC-Spritesheet-
       Character-Generator and its scripts/zPositioning/z_positions.csv: the
       layer order above; 26 hair colours, 7 base skins (light, amber,
       olive, taupe, bronze, brown, black); glasses plain, round, nerd ...
     Habitica, github.com/HabitRPG/habitica content/appearance: tabs Body,
       Skin, Hair, Extra; 8 free skins, 5 free hair colours.
     Stardew Valley, stardewvalleywiki.com/The_Player and /Hats: rows with
       arrows; 24 skins, 74 hairstyles; Beanie, Earmuffs, Sports Cap; the
       Letterman Jacket among the shirts.
     saint11.art/img/pixel-tutorials/Outlines.gif and Lospec, "Pixel Art
       Outlines" parts 1 and 2 (lospec.com/articles/pixel-art-outlines-part-2-
       using-color): the soft outline.
     Slynyrd, Pixelblog 1 (ramps: up to 20 degrees of hue a step, warming
       as they light) and 29 (slynyrd.com/blog/2020/7/28/pixelblog-29-anime-
       faces-and-hair: hair blocked in one tone, locks following the flow).
     pixnote.net/en/learn/character: eyes 1 x 1 at 8 to 16 px, 1 x 2 at 16,
       2 x 2 with a highlight at 32: the four eye styles.
     Lospec palettes Endesga 32, Apollo and the LPC skin and hair palettes
       (lospec.com/palette-list/endesga-32, /apollo): skin and hair ramps
       run from 330 to 15 degrees in the shadows to 35 to 75 in the lights,
       chroma highest mid-ramp; ours stay under palette.js's limits. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  const PAL = V6.PAL;
  const col = V6.col;

  /* ------------------------------------------------------------- ramps
     Everything comes from V6.PAL (skin and hair are the 01-character ramps,
     hue-shifted: shadows toward violet, lights warm). One extra tone, in
     PAL.leo: the jersey's shaded side (now Groton Red's shade step). The
     goalie's jersey runs PAL.groton (Groton Red, #a6093d, at its mid tone)
     with a white 1, except in the road and viola sets (GEARS). The
     hoodie and sweater use palette colours that already sit between their
     topic steps (sky.day.tree[2], flame[0]). Cream is the interaction colour,
     so it never appears in the art. */
  const RED = PAL.groton || ['#530d2e', '#7d0336', '#a6093d', '#cb304e', '#e7626a'];
  PAL.leo = { rink: RED[1] };
  const INK = PAL.ink;
  const INKC = col(INK);
  const SL = PAL.slate, TP = PAL.topic;
  const GEAR = { W: SL[9], w: SL[8], s: SL[7], d: SL[6] };       // goalie whites, lit to shade
  const STEEL = [SL[6], SL[8], SL[9]];                            // blades, laptop shell
  const DARK = { K: PAL.plum[0], k: SL[1], l: SL[2], L: SL[3] };  // black shoes and skates
  const GLOW = [TP.rink[2], TP.rink[3], SL[9]];                   // the laptop screen, cycling
  const GOALIE = (V6.data && V6.data.person && V6.data.person.goalie) || {};
  const CATCHES_LEFT = GOALIE.catches !== 'right';                 // data.js: "Catches Left"

  /* ------------------------------------------------------------ canvas
     Frames are composed on CW x CH with the anchor (between the feet, on
     the ground row) at (AX, AY). Rig coordinates are relative to the anchor:
     x right, y down; the soles sit on row y = -1, the hair top on y = -34. */
  const CW = 112, CH = 88, AX = 56, AY = 78;

  /* ----------------------------------------------------------- outfits
     Grids use one code per tone; each outfit resolves the codes.
       G g f F E  the top garment, deep .. highlight
       X x y Y    its accent (scarf, collar, number, trim)
       legs       [lit, base, shade, deep] for trousers (or pads)
       K k l L    shoes, deep .. light; m blade */
  const BOOT = { K: PAL.wood[0], k: PAL.wood[1], l: PAL.wood[2], L: PAL.wood[3] };
  const TROUSER = [SL[5], SL[4], SL[3], SL[2]];
  const OUTFITS = {
    base: {
      name: 'Winter coat', topic: null,
      top: { G: PAL.cloth[0], g: PAL.cloth[1], f: PAL.cloth[2], F: PAL.cloth[3], E: PAL.cloth[4] },
      acc: { X: PAL.flame[0], x: PAL.flame[1], y: PAL.flame[2], Y: PAL.flame[3], Z: PAL.flame[4] },
      legs: TROUSER, feet: BOOT, shoes: 'boot', torso: 'coat', scarf: true, sig: 'hop'
    },
    rink: {
      name: 'Goaltender', topic: 'rink',
      top: { G: RED[0], g: RED[1], f: RED[2], F: RED[3], E: RED[4] },
      acc: { X: SL[7], x: SL[8], y: SL[9], Y: SL[9], Z: SL[9] },
      legs: [SL[9], SL[9], SL[8], SL[7]],
      feet: DARK, shoes: 'skate', torso: 'jersey', mask: true, pads: true, gear: true, sig: 'butterfly'
    },
    music: {
      name: 'Concert black', topic: 'music',
      top: { G: PAL.plum[0], g: SL[1], f: SL[2], F: SL[3], E: SL[4] },
      acc: { X: SL[6], x: SL[8], y: SL[9], Y: PAL.white, Z: PAL.white },
      legs: [SL[3], SL[2], SL[2], SL[1]],
      feet: DARK, shoes: 'shoe', torso: 'suit', sig: 'play'
    },
    research: {
      name: 'Lab coat', topic: 'research',
      top: { G: SL[6], g: SL[7], f: SL[8], F: SL[9], E: PAL.white },
      acc: { X: TP.research[0], x: TP.research[1], y: TP.research[2], Y: TP.research[3], Z: PAL.white },
      legs: TROUSER, feet: DARK, shoes: 'shoe', torso: 'labcoat', goggles: true, sig: 'write'
    },
    build: {
      name: 'Hoodie', topic: 'build',
      top: { G: TP.build[0], g: PAL.sky.day.tree[2], f: TP.build[1], F: TP.build[2], E: TP.build[3] },
      acc: { X: SL[2], x: SL[4], y: SL[7], Y: SL[9], Z: PAL.white },
      legs: TROUSER, feet: { K: SL[6], k: SL[8], l: SL[9], L: SL[9] }, shoes: 'sneaker', torso: 'hoodie', phones: true, sig: 'type'
    },
    shared: {
      name: 'Sweater', topic: 'shared',
      top: { G: TP.shared[0], g: PAL.flame[0], f: TP.shared[1], F: TP.shared[2], E: TP.shared[3] },
      acc: { X: PAL.wood[3], x: PAL.plum[6], y: PAL.white, Y: PAL.white, Z: PAL.white },
      legs: TROUSER, feet: BOOT, shoes: 'boot', torso: 'sweater', sig: 'wave'
    }
  };

  /* -------------------------------------------------------- the look's ramps
     The appearance (his choice of look, see "the look" below) picks ramps by
     name. His own ramps from round one come first in every list; the new
     ones are built in OKLCH the way palette.js builds its ramps (lightness
     rising, shadows toward violet, lights warm, nothing saturated between
     hue 35 and 110) and matched in lightness to the ramp they stand in for,
     so a swap keeps the values: skins against PAL.skin (L .53 .68 .83 .93,
     hue 14 > 72), hair against PAL.hair (L .25 > .48), tops against the
     coat's PAL.cloth (L .25 .35 .44 .56 .69), trousers against the slate
     trousers. Lospec's skin and hair ramps (Endesga 32, Apollo, the LPC
     generator's palettes) set the hue path: shadows at 330 to 15 degrees,
     lights at 35 to 75, chroma highest mid-ramp. They live in PAL.leo.ramps,
     which the ground-shadow walks skip (they skip PAL.leo). */
  const LR = PAL.leo.ramps = {
    skin: {
      peach: PAL.skin,                                        // his own (round one)
      ivory: ['#a66f75', '#d69e91', '#f2d4c2', '#fbf0e4'],    // L .60 .75 .89 .96
      tan: ['#794348', '#a96b58', '#cf9674', '#e5c4a3'],      // L .45 .59 .72 .84
      brown: ['#552d32', '#7e4b41', '#a46f55', '#c19878'],    // L .35 .47 .59 .71
      dark: ['#381d22', '#57312e', '#764c3d', '#987157']      // L .27 .36 .46 .58
    },
    blush: { peach: PAL.flame[3], ivory: PAL.flame[3], tan: PAL.flame[2], brown: PAL.flame[1], dark: PAL.flame[0] },
    hair: {
      black: PAL.hair,                                        // his own
      brown: ['#301e23', '#4d2f2b', '#6a4538', '#89624a'],    // L .26 .34 .43 .53
      auburn: ['#3e1c28', '#662930', '#8e3f3a', '#ae5d4c'],   // L .28 .37 .47 .57, hue 359 > 33
      sandy: ['#5e3e3e', '#8f6756', '#b0896a', '#cbb08a']     // L .40 .55 .66 .77, chroma <= .065
    },
    top: {
      plum: PAL.cloth,                                        // the winter coat (round one)
      red: RED,                                               // Groton Red, PAL.groton
      navy: ['#1c1d32', '#263150', '#2d4870', '#396791', '#528eb1'],
      green: ['#0c281d', '#18412c', '#2b5c3a', '#487d4c', '#78a369'],
      grey: [SL[1], SL[2], SL[3], SL[5], SL[6]],
      black: [PAL.plum[0], SL[1], SL[2], SL[3], SL[4]]       // the concert suit's
    },
    legs: {
      grey: TROUSER,                                          // round one
      blue: ['#52799a', '#3b5a7d', '#304666', '#242f4a'],     // denim, L .56 > .31
      black: [SL[3], SL[2], SL[1], PAL.plum[0]],
      khaki: ['#a38f76', '#8a725e', '#775d4f', '#5a413c']     // chroma <= .043
    },
    acc: {
      salmon: PAL.flame.slice(0, 5),                          // the scarf (round one)
      red: RED,
      blue: [TP.rink[0], TP.rink[1], TP.rink[2], TP.rink[3], SL[9]],
      green: [TP.build[0], PAL.sky.day.tree[2], TP.build[1], TP.build[2], TP.build[3]],
      grey: [SL[3], SL[4], SL[5], SL[6], SL[7]]
    }
  };
  const SNEAKER = { K: SL[6], k: SL[8], l: SL[9], L: SL[9] };    // the build outfit's

  /* ------------------------------------------------------------- the look
     V6.leo.options lists the categories in order, each with its choices;
     the first choice of every category is round one's character, so the
     empty code '' draws him exactly as before. Category order and grouping
     follow the character creators looked at (BUILD.md, "The look"): the LPC
     generator's layer order (body 10, shoes 15, legs 20, torso 35 to 59,
     neck 90, face 101, eyes 105, brows 106, glasses 115, hair 120, hats
     130), Habitica's Body, Skin, Hair, Extra tabs and Stardew Valley's rows
     with an arrow either side. */
  const C = (id, label, swatch) => ({ id, label, swatch: swatch || null });
  const OPTIONS = [
    { key: 'skin', code: 's', group: 'body', label: 'Skin', choices: [
      C('peach', 'Peach', LR.skin.peach[2]), C('ivory', 'Ivory', LR.skin.ivory[2]), C('tan', 'Tan', LR.skin.tan[2]),
      C('brown', 'Brown', LR.skin.brown[2]), C('dark', 'Dark brown', LR.skin.dark[2])] },
    { key: 'eyes', code: 'e', group: 'body', label: 'Eyes', choices: [
      C('simple', 'Simple'), C('shiny', 'Shiny'), C('small', 'Small'), C('lashes', 'Lashes')] },
    { key: 'brows', code: 'b', group: 'body', label: 'Brows', choices: [
      C('faint', 'Faint'), C('dark', 'Dark'), C('thick', 'Thick')] },
    { key: 'outline', code: 'o', group: 'body', label: 'Outline', choices: [
      C('ink', 'Ink'), C('soft', 'Soft')] },
    { key: 'hair', code: 'h', group: 'hair', label: 'Style', choices: [
      C('fringe', 'Fringe'), C('crop', 'Crop'), C('curtains', 'Curtains'), C('quiff', 'Quiff'),
      C('buzz', 'Buzz cut'), C('flow', 'Flow'), C('messy', 'Messy')] },
    { key: 'hairColour', code: 'c', group: 'hair', label: 'Color', choices: [
      C('black', 'Black', LR.hair.black[2]), C('brown', 'Brown', LR.hair.brown[2]),
      C('auburn', 'Auburn', LR.hair.auburn[2]), C('sandy', 'Sandy', LR.hair.sandy[2])] },
    { key: 'top', code: 't', group: 'clothes', label: 'Top', choices: [
      C('coat', 'Winter coat'), C('puffer', 'Puffer'), C('hoodie', 'Hoodie'), C('sweater', 'Sweater'), C('varsity', 'Varsity jacket')] },
    { key: 'topColour', code: 'k', group: 'clothes', label: 'Color', choices: [
      C('plum', 'Plum', LR.top.plum[3]), C('red', 'Groton red', LR.top.red[2]), C('navy', 'Navy', LR.top.navy[3]),
      C('green', 'Green', LR.top.green[3]), C('grey', 'Gray', LR.top.grey[3]), C('black', 'Black', LR.top.black[2])] },
    { key: 'trousers', code: 'p', group: 'clothes', label: 'Trousers', choices: [
      C('grey', 'Gray', LR.legs.grey[1]), C('blue', 'Blue', LR.legs.blue[1]), C('black', 'Black', LR.legs.black[1]), C('khaki', 'Khaki', LR.legs.khaki[1])] },
    { key: 'shoes', code: 'f', group: 'clothes', label: 'Shoes', choices: [
      C('boots', 'Boots'), C('sneakers', 'Sneakers')] },
    { key: 'headwear', code: 'w', group: 'accessories', label: 'Headwear', choices: [
      C('none', 'None'), C('beanie', 'Beanie'), C('cap', 'Cap'), C('earmuffs', 'Earmuffs'), C('headphones', 'Headphones')] },
    { key: 'hatColour', code: 'a', group: 'accessories', label: 'Color', choices: [
      C('salmon', 'Salmon', LR.acc.salmon[3]), C('red', 'Groton red', LR.acc.red[2]), C('blue', 'Blue', LR.acc.blue[2]),
      C('green', 'Green', LR.acc.green[3]), C('grey', 'Gray', LR.acc.grey[3])] },
    { key: 'glasses', code: 'g', group: 'accessories', label: 'Glasses', choices: [
      C('none', 'None'), C('round', 'Round'), C('square', 'Square')] },
    { key: 'scarf', code: 'r', group: 'accessories', label: 'Scarf', choices: [
      C('salmon', 'Salmon', LR.acc.salmon[3]), C('red', 'Groton red', LR.acc.red[2]), C('blue', 'Blue', LR.acc.blue[2]),
      C('green', 'Green', LR.acc.green[3]), C('grey', 'Gray', LR.acc.grey[3]), C('none', 'None')] },
    { key: 'case', code: 'v', group: 'accessories', label: 'Viola case', choices: [
      C('trail', 'Trail only'), C('always', 'Always')] },
    { key: 'gear', code: 'm', group: 'goalie', label: 'Gear', choices: [
      C('groton', 'Groton Red', RED[2]), C('zebra', 'Zebra', SL[2]), C('whiteout', 'White', SL[9]), C('blackout', 'Black', SL[3]),
      C('road', 'Road white', RED[3]), C('viola', 'Viola', TP.music[2]), C('vintage', 'Vintage', PAL.wood[3])] }
  ];
  const GROUPS = [{ key: 'body', label: 'Body' }, { key: 'hair', label: 'Hair' }, { key: 'clothes', label: 'Clothes' }, { key: 'accessories', label: 'Accessories' }, { key: 'goalie', label: 'Goalie' }];
  const BY_CODE = {};
  OPTIONS.forEach(c => { BY_CODE[c.code] = c; c.ids = c.choices.map(ch => ch.id); });
  /** a full appearance from a partial one (ids or indices); unknown values fall back to round one's */
  function normalAp(a) {
    const o = {};
    for (const c of OPTIONS) {
      let v = a ? a[c.key] : undefined;
      if (typeof v === 'number') v = c.ids[v];
      o[c.key] = c.ids.indexOf(v) >= 0 ? v : c.ids[0];
    }
    return o;
  }
  /** the code: one letter per category and its choice in base 36, defaults left out
      (so round one's look is ''). Only A-Z a-z 0-9, short: 'h3c1g1' */
  function encode(a) {
    a = normalAp(a);
    let s = '';
    for (const c of OPTIONS) { const i = c.ids.indexOf(a[c.key]); if (i > 0) s += c.code + i.toString(36); }
    return s;
  }
  function decode(code) {
    const o = {};
    if (typeof code === 'string') for (let i = 0; i + 1 < code.length; i += 2) {
      const c = BY_CODE[code[i]], v = parseInt(code[i + 1], 36);
      if (c && v >= 0 && v < c.ids.length) o[c.key] = c.ids[v];
    }
    return normalAp(o);
  }
  let AP = normalAp(null), AP_CODE = '';   // the appearance every draw uses unless told otherwise

  /* -------------------------------------------------------------- head
     14 x 13, three-quarter view facing right, blank face (features are laid
     on top so they can lag and look). Column 6 sits on x = 0. */
  const HEAD_R = [
    '...hhhhhhh....',
    '..hiiiiiiihh..',
    '.hiIIIiiiiiih.',
    'hiiiiIIiiiIiih',
    'hiihssshhiiIih',
    'hhihTTTssshhih',
    'hhhhTTTTTTss..',
    'hhhtTTTTTTtt..',
    'hhhsTTTTTttt..',
    'hhhsTTTTtttt..',
    '..hhsTTttttt..',
    '...hsstttttt..',
    '.......sss....'
  ];
  /* facing left, drawn facing right and mirrored: his part is on the far
     side now, so the fringe falls from the front across the near brow */
  const HEAD_L = [
    '...hhhhhhh....',
    '..hiiiiiiihh..',
    '.hiiiiIIIiiih.',
    'hiiiIIiiiihhih',
    'hiiIiiihhhsshh',
    'hhiihhhsssTTh.',
    'hhhihsssTTTsh.',
    'hhhhtTTTTTtt..',
    'hhhsTTTTTttt..',
    'hhhsTTTTtttt..',
    '..hhsTTttttt..',
    '...hsstttttt..',
    '.......sss....'
  ];
  /* the fringe flick: rest, lifted 1 px, dropped 1 px (lags the head) */
  const FLICK_R = { r0: [12, 6, ['hh', '.h']], r1: [12, 6, ['hh']], r2: [12, 6, ['hh', '.h', '.h']] };
  const FLICK_L = { r0: [4, 6, ['h']], r1: [4, 6, ['s']], r2: [4, 6, ['h', 'h']] };
  const FEAT_R = { eN: [6, 7], eF: [10, 7], bN: [6, 6], bF: null, nose: [9, 9], blush: [5, 9] };
  const FEAT_L = { eN: [6, 7], eF: [10, 7], bN: null, bF: [10, 6], nose: [9, 9], blush: [5, 9] };
  /* every other style leaves both brows to the skin (they show where it is bare) */
  const FEAT_ALL = { eN: [6, 7], eF: [10, 7], bN: [6, 6], bF: [10, 6], nose: [9, 9], blush: [5, 9] };

  /* ------------------------------------------------------- hair, by layer
     The fringe above is round one's head, kept whole (style 'fringe'). The
     other styles are drawn over a bald head (SKULL: the cranium, his face
     and the near ear, the same face rows as HEAD_R) in the same 14 x 13
     frame; a style may reach outside it (ox, oy: its grid's top left in
     that frame). Codes as HEAD_R: h base, i mid, I lit, s skin shadow.
     Hair is one step lighter than the ink so the shape keeps its edge
     (saint11), blocked in one tone, then lit as strands from the upper left
     following the flow from the crown (Slynyrd, Pixelblog 29). A style with
     a side part (crop, flow) has its own grid per facing so the part never
     flips (Slynyrd 50); the others are symmetric and share one. flick: the
     tip that lags the head (r0 rest, r1 lifted, r2 dropped). hat: the
     highest row a beanie or cap lets through. */
  const SKULL = [
    '..............',
    '....tTTTTt....',
    '..tTTTTTTTTt..',
    '.tTTTTTTTTTt..',
    '.tTTTTTTTTTt..',
    '.tTTTTTTTTTt..',
    '.tTTTTTTTTTt..',
    '.tTtTTTTTTtt..',
    '.tssTTTTTttt..',
    '.stsTTTTtttt..',
    '..sssTTttttt..',
    '...ssstttttt..',
    '.......sss....'
  ];
  const HAIRS = {
    fringe: { full: true, R: HEAD_R, L: HEAD_L, flick: { R: FLICK_R, L: FLICK_L }, feat: { R: FEAT_R, L: FEAT_L } },
    /* crop: short and tidy, a textured top, a short ragged fringe on the
       brow, the ear and both brows clear */
    crop: { R: [
      '....hhhhh.....',
      '..hhiiIIihh...',
      '.hiIIIiiiiih..',
      '.hiiiIIiiiiih.',
      'hiiiiiiiIiih..',
      'hihhihhihhh...',
      'hhhh..........',
      'h.............',
      'h.............',
      'h.............'
    ] },
    /* curtains: a middle part, the two sides falling either way over the
       brow, the near tip lagging */
    curtains: { R: [
      '...hhhhhhh....',
      '..hiiIIiiiih..',
      '.hiIIiiiIiiih.',
      'hiIiiiihIiiih.',
      'hiiiiih.hiiihh',
      'hiiiih...hiiih',
      'hhiih.....hih.',
      'hhh...........',
      'hh............',
      'hh............',
      '.h............'
    ], flick: { R: { r0: [4, 7, ['h']], r1: [4, 6, ['h']], r2: [4, 7, ['h', 'h']] } } },
    /* quiff: the front lifted and swept back over a short back and sides,
       a shadow under its edge; the tip lags */
    quiff: { oy: -3, R: [
      '........hhh...',
      '......hhiIIh..',
      '.....hiIIiiih.',
      '...hhiIIiiiiih',
      '..hiIIiiiiiih.',
      '.hiIiiiiiiih..',
      '.hiiiiiiiiih..',
      'hiiiiiihhhhh..',
      'hih..ttttt....',
      'hhhh..........',
      'h.............',
      'h.............',
      'h.............'
    ], flick: { R: { r0: [12, -2, ['.']], r1: [11, -3, ['hh']], r2: [12, -2, ['h']] } } },
    /* buzz cut: one short layer over the skull, lit from the upper left,
       the hairline soft (mid tone) */
    buzz: { R: [
      '....hhhhh.....',
      '..hhiiiiihh...',
      '.hiIIiiiiiih..',
      '.hiIiiiiiiih..',
      'hiiiiiiiii....',
      'hii...........',
      'hii...........',
      'h.............',
      'h.............',
      'h.............'
    ] },
    /* flow: swept back on top, long at the back to the collar, the ends
       flipping out and lagging like the fringe tip */
    flow: { ox: -2, helmet: 9, R: [
      '.....hhhhhhh....',
      '....hiiIIIiihh..',
      '...hiIIiiiiiiih.',
      '..hiiiiiIIiiiih.',
      '..hiiiiiiiihhh..',
      '..hiIiihhh......',
      '..hiih..........',
      '..hih...........',
      '..hih...........',
      '..hih...........',
      '..hiih..........',
      '.hiih...........',
      'hih.............'
    ], flick: { R: { r0: [-3, 12, ['h']], r1: [-3, 11, ['h']], r2: [-3, 12, ['h', 'h']] } } },
    /* messy: tousled clusters, strands loose over the brow */
    messy: { oy: -2, R: [
      '....h..h......',
      '...hih.hih.h..',
      '..hiiihiiihih.',
      '.hiIIiiiIiiih.',
      'hiIiiiIIiiiiih',
      'hiiiIiiiiiIiih',
      'hiiiihiihiiihh',
      'hhih.hh.hh.h..',
      'hhh...........',
      'hh............',
      'hh............',
      'hh............',
      '.h............'
    ], flick: { R: { r0: [12, 5, ['h']], r1: [12, 4, ['h']], r2: [12, 5, ['h', 'h']] } } }
  };

  /* -------------------------------------------------- headwear and glasses
     Drawn over the hair (LPC: hats 130 over hair 120), facing right, mirrored
     with the frame (the brim and the near ear follow him). A beanie or a cap
     hides the hair above its row hat; under earmuffs and headphones the
     hair shows whole. Codes: X x y Y Z the
     colour ramp deep to light; b a band (slate); the headphones are the
     build hoodie's own. Stardew's hats (Beanie, Earmuffs, Sports Cap) and
     the LPC generator's caps are the reference for what reads at this size. */
  const HATS = {
    beanie: { ox: -1, oy: -2, hat: 4, rows: [
      '......xYx......',
      '.....xYZYx.....',
      '...xyyYYyyyx...',
      '..xyYYyyyyyyx..',
      '.xyYYyyyyyyyyx.',
      '.xyYyyyyyyyyyx.',
      'xYyYyYyYyYyYyx.',
      'xyxyxyxyxyxyxx.'
    ] },
    cap: { ox: 0, oy: -2, hat: 4, rows: [
      '....yyyyy.......',
      '..xyYYYYYyx.....',
      '.xyYYYyyyyyx....',
      '.xyYyyyyyyyyx...',
      'xyyyyyyyyyyyx...',
      'xyyyyyyyyyyyx...',
      'xxxxxxxxxYYYYYY.',
      '.........xxxxxxx'
    ] },
    earmuffs: { ox: 0, oy: 0, rows: [
      '...xxxxxxx....',
      '..x.......x...',
      '.x............',
      '.x............',
      'x.............',
      '.xyx..........',
      'xyYyx.........',
      'xYZYx.........',
      'xyYyx.........',
      '.xyx..........'
    ] },
    headphones: { phones: true }
  };
  /* glasses, in a mid slate so the ink eyes still read through them:
     round, a thin ring tight round each eye with the bridge and the arm
     back to the ear; square, a bold frame, the near lens three wide, the
     far lens foreshortened to one (three-quarter view). Laid on bare skin
     only, so a fringe falls in front of them. Grid from face column 3,
     row 6 (the brow row) to row 9. */
  const GLASSES = {
    round: ['...o...o.', 'ooo.ooo.o', '..o.o.o.o', '...o...o.'],
    square: ['.ooooo.oo', 'oo...oo.o', '.o...oo.o', '.ooooo.oo']
  };

  /* goalie mask, three-quarter: white shell, a dark cage over the face */
  const MASK_R = [
    '...wwwwwww....',
    '..wWWnnnWWww..',
    '.wWWWWnnnWWWw.',
    'wWWWWWWWnnWWWw',
    'wsWWWWWWWWWWWw',
    'wsWWWWWccccccw',
    'wwsWWWcTceTcec',
    'wwsWWWcTceTcec',
    'wwwsWWcccccccc',
    '.wwwWWcTctTctc',
    '..wwWWcccccc.c',
    '...wwwwcccc...',
    '.......cc.....'
  ];
  /* goalie mask, front */
  const MASK_F = [
    '...wWWWw...',
    '..wWWWWWw..',
    '.wWWnnnWWw.',
    '.WWWWWWWWWs',
    'wWWWWWWWWWs',
    'wWcccccccWs',
    'wWcecTcecWs',
    'wWcecTcecWs',
    'wwcccccccws',
    '.wctcTctcw.',
    '.wcccccccw.',
    '..wcTcTcw..',
    '...wcccw...'
  ];
  const MASK_PAL = { w: GEAR.w, W: GEAR.W, s: GEAR.s, c: SL[2], T: PAL.skin[2], t: PAL.skin[1], e: INK, n: RED[2] };

  /* ------------------------------------------------------------ torsos
     Row 0 is y = -21 (the neck row); x0 is the rig x of column 0. Light from
     the upper left: lit near shoulder, the zip or placket right of centre
     (the chest faces right), the far side in shade. n / f are the shoulder
     joints of the near and far arm. */
  const TORSO = {
    /* a hip-length puffer: two baffle lines, a front zip, a hem band */
    coat: { x0: -5, n: [-5, -19], f: [2, -19], rows: [
      '....ggg...',
      '..EFFFfgg.',
      '.EFFFfGfg.',
      '.FFFffGfg.',
      '.ggggggGG.',
      '.FFfffGfg.',
      '.FffffGfg.',
      '.ggggggGG.',
      '.fffffGfg.',
      '.GggggGGG.'
    ] },
    /* goalie jersey over the chest protector: wide caps, the 1, a hem stripe */
    jersey: { x0: -6, n: [-6, -19], f: [3, -19], rows: [
      '.....gggg...',
      '..EFFFFFffg.',
      '.EFFFFFfffgg',
      '.FFFFFfyffgg',
      '.FFFFfyyffgg',
      '.FFFfffyffGg',
      '.FFffffyffGg',
      '.FfffffyffGg',
      '.yyyyyyyyyyg',
      '.ffffffffffg',
      '.GgggggggGGg'
    ] },
    /* concert black: jacket, white shirt, bow tie */
    suit: { x0: -5, n: [-5, -19], f: [2, -19], rows: [
      '....YYY...',
      '..FFYoYf..',
      '.FFFxYxfg.',
      '.FFffYfGg.',
      '.FfffxfGg.',
      '.FffffEGg.',
      '.FfffffGg.',
      '.ffffffGg.',
      '.ffffffGg.',
      '.GgggggGG.'
    ] },
    /* lab coat, open over a research-teal shirt, to the knee */
    labcoat: { x0: -5, n: [-5, -19], f: [3, -19], rows: [
      '....Fyy....',
      '..EFFEyyf..',
      '.EFFFFyxfg.',
      '.FFFfFyxfg.',
      '.FFffFyxfg.',
      '.FfffFxxfg.',
      '.FfffFxxfg.',
      '.FfggFxxfg.',
      '.fffffxxfg.',
      '.fffff..fg.',
      '.fffff..fgg',
      '.fffff..ffg',
      '.fffff...fg',
      '.gffff...fg',
      '.GgggG...GG'
    ], sit: [
      '....Fyy....',
      '..EFFEyyf..',
      '.EFFFFyxfg.',
      '.FFFfFyxfg.',
      '.FFffFyxfg.',
      '.FfffFxxfg.',
      '.FfffFxxfg.',
      '.FfggFxxfg.',
      '.ffffffffffff',
      '.gfffffffffgg',
      '.GgggggggGGG.'
    ] },
    /* hoodie: the hood bunched at the nape, drawstring, kangaroo pocket */
    hoodie: { x0: -6, n: [-5, -19], f: [2, -19], rows: [
      '.gFffgggg...',
      '.gfEFFFffg..',
      '..EFFFFYfg..',
      '..FFFffYGg..',
      '..FFfffffGg.',
      '..FfgggggGg.',
      '..FfgfffgGg.',
      '..ffgggggGg.',
      '..fffffffGg.',
      '..GgGgGgGGG.'
    ], hood: ['..gggg..', '.gFFffg.'] },
    /* sweater: shirt collar points, crew rib, a knit band, ribbed hem */
    sweater: { x0: -5, n: [-5, -19], f: [2, -19], rows: [
      '....xYYx..',
      '..EFggggf.',
      '.EFFFFffg.',
      '.FFFffffGg',
      '.EgEgEgEgg',
      '.gEgEgEgGg',
      '.FffffffGg',
      '.ffffffGg.',
      '.fffffffg.',
      '.GgGgGgGG.'
    ] },
    /* everyday tops (the look): a puffer, one size bigger than the coat, a
       stand-up collar and three baffles, each lit on its upper edge (the
       quilting reads as light catching rounded tubes); */
    puffer: { x0: -6, n: [-6, -19], f: [3, -19], armW: 4, rows: [
      '....gGGGg...',
      '..gEFFFfGg..',
      '.EEFFFFfGfg.',
      '.FFFFfffGfg.',
      '.ggggggfGgg.',
      '.EFFFfffGfg.',
      '.FFfffffGfg.',
      '.ggggggfGgg.',
      '.EFfffffGfg.',
      '.FfffffGGfg.',
      '..GgggggGGg.'
    ] },
    /* a varsity jacket: wool body, white sleeves, snaps down the front, a
       striped rib collar and hem (no letter: nothing is claimed) */
    varsity: { x0: -5, n: [-5, -19], f: [2, -19], sleeve: 'white', rows: [
      '....GWWG..',
      '..EFGWWGf.',
      '.EFFFfGfg.',
      '.FFFffwfg.',
      '.FFfffGfg.',
      '.FffffwGg.',
      '.FffffGfg.',
      '.fffffwGg.',
      '.WWWWWWWW.',
      '.GWGWGWGW.'
    ] }
  };
  /* the everyday tops: which torso, and the colours of their own trims */
  const TOPS = {
    coat: { torso: 'coat', acc: OUTFITS.base.acc },
    puffer: { torso: 'puffer', acc: OUTFITS.base.acc },
    hoodie: { torso: 'hoodie', acc: OUTFITS.build.acc },
    sweater: { torso: 'sweater', acc: OUTFITS.shared.acc },
    varsity: { torso: 'varsity', acc: { W: SL[9], w: SL[8] } }
  };
  const SLEEVES = { white: { G: SL[6], g: SL[7], f: SL[8], F: SL[9], E: SL[9] } };
  /* the scarf wrap (base outfit): a band round the neck, the knot, one end
     down the chest; the other end is the node chain behind */
  const SCARF = { x0: -5, rows: [
    '...xyYYy..',
    '..xyyYYyx.',
    '.......Yx.',
    '.......yx.',
    '.......yX.',
    '.......X..'
  ] };

  /* front-view goalie parts */
  const JERSEY_F = [
    '....gggggg.....',
    '..FEEEFFEEEfg..',
    '.EFFFFFFFFffGg.',
    'EFFFFFFyFFfffGg',
    'FFFFFFyyffffGGg',
    '.FFFFFFyffffGg.',
    '.FFFfffyfffGGg.',
    '..FFfffyffffg..',
    '..yyyyyyyyyyy..',
    '..fffffffffff..',
    '..Gggggggggggg.'
  ];
  /* pads in the ready stance: knee rolls together, a narrow five-hole */
  const PADS_READY = [
    '.wWWWWwWWWWw.',
    '.wnnnnwnnnnw.',
    'wWWWWWwWWWWWw',
    'wWWWWWwWWWWWw',
    'wWWWWw.wWWWWw',
    'wnnnnw.wnnnnw',
    'wWWWWw.wWWWWw',
    'wWWWWw.wWWWWw',
    'wsWWWw.wWWWsw',
    'KKKKKK.KKKKKK',
    'mmmmm...mmmmm'
  ];
  /* the butterfly: knees together on the ice, both pads flared flat */
  const PADS_BFLY = [
    '..........wwWWWww..........',
    '.wwwwwwwwwWWWWWWWwwwwwwwww.',
    'wWWnWWWWnWWWWWWWWWnWWWWnWWw',
    'wWWnWWWWnWWWWWWWWWnWWWWnWWw',
    'wWWnWWWWnWWWsssWWWnWWWWnWWw',
    'sssssssssssss...sssssssssss'
  ];
  /* half way down: the left pad flared, the right still on its edge */
  const PADS_HALF = [
    '..........wWWWWw.',
    '.wwwwwwwwwWWWWWWw',
    'wWWnWWWWnWWWWWWWw',
    'wWWnWWWWnWWwWWWWw',
    'sssssssssss.wnnnw',
    '...........wWWWWw',
    '...........wsWWWw',
    '...........KKKKKK',
    '...........mmmmm.'
  ];
  const PADS_PAL = { w: GEAR.w, W: GEAR.W, n: RED[2], s: GEAR.s, K: DARK.k, m: STEEL[1] };

  /* shoes, rows -4..-1 (ground) at the leg centre */
  const SHOES = {
    boot: { flat: ['lkk..', 'lkkk.', 'LlkkL', 'KKKKK'], heel: ['lkk..', 'lkkk.', 'Llkk.', 'KKKKK'], toe: ['.lkk.', '.lkkk', '.Llkk', '..KKK'], up: ['lkk..', 'lkkkk', 'KKKKK'] },
    shoe: { flat: ['.....', 'lkk..', 'LkkkL', 'KKKKK'], heel: ['.....', 'lkk..', 'Lkkkk', 'KKKK.'], toe: ['.....', '.lkk.', '.Lkkk', '..KKK'], up: ['lkk..', 'Lkkkk', 'KKKKK'] },
    sneaker: { flat: ['.....', 'lkk..', 'Llkkk', 'KKKKK'], heel: ['.....', 'lkk..', 'Llkkk', 'KKKK.'], toe: ['.....', '.lkk.', '.Llkk', '..KKK'], up: ['lkk..', 'Llkkk', 'KKKKK'] },
    skate: { flat: ['lkk..', 'lkkk.', 'kkkkk', 'mmmmm'], heel: ['lkk..', 'lkkk.', 'kkkkk', 'mmmm.'], toe: ['.lkk.', '.lkkk', '.kkkk', '..mmm'], up: ['lkk..', 'kkkkk', 'mmmmm'] }
  };
  /* 'out': the leg lies along the ice and the toe points up (the fall). The
     flat shoe turned a quarter and lit again from the upper left: the sole
     (or the blade) is the right-hand column, the heel rests on the ice.
     Drawn with its left column on the ankle and its bottom row on y = -1. */
  SHOES.boot.out = ['.lK', 'llK', 'lkK', 'kkK', 'kkK'];
  SHOES.shoe.out = ['.lK', 'lkK', 'kkK', 'kkK'];
  SHOES.sneaker.out = ['.lK', 'LkK', 'lkK', 'kkK'];
  SHOES.skate.out = ['.lm', 'lkm', 'lkm', 'kkm', 'kk.'];

  /* --------------------------------------------------------------- props
     Small grids, anchored where a hand holds them (hx, hy). */
  const WOOD = { K: PAL.wood[0], k: PAL.wood[1], l: PAL.wood[2], L: PAL.wood[3], M: PAL.wood[4], A: PAL.flame[4], o: INK, w: PAL.white, s: STEEL[1], S: STEEL[0] };
  /* viola, body under the chin, neck and scroll forward */
  const VIOLA = { rows: [
    '...........K',
    '.LMML....kkK',
    'LMAAMLkkkk..',
    'lLMMLl......',
    '.llll.......'
  ] };
  const LANTERN = { ax: 2, ay: 0, rows: ['.ooo.', 'o...o', '.ooo.', 'oKKKo', 'oFfFo', 'ofYfo', 'oFfFo', 'oKKKo'] };
  const NOTEBOOK = { rows: ['xwwxwwx', 'xwpxwpx', 'XxxXxxX'] };
  const CASE = { ax: 3, ay: 0, rows: ['..kk..', '.kKKk.', '.kKKk.', '.kkkk.', 'kKKKKk', 'kKllKk', 'kKKKKk', '.kKKk.', '.kKKk.', 'kKKKKk', 'kKKKKk', 'kKllKk', 'kKKKKk', 'kKKKKk', '.kkkk.'] };

  /* ------------------------------------------------------------ painter */
  let CUR = null; // the surface being composed
  let RS = null;  // the dress being composed: the outfit and the look, resolved (resolve())
  function put(x, y, c) { if (c) CUR.p(AX + x, AY + y, c); }
  function get(x, y) { return CUR.get(AX + x, AY + y); }
  function grid(rows, x, y, pal, flip) {
    for (let j = 0; j < rows.length; j++) {
      const r = rows[j];
      for (let i = 0; i < r.length; i++) {
        const ch = r[i];
        if (ch === '.' || ch === ' ') continue;
        const c = pal[ch];
        if (c !== undefined) put(x + (flip ? r.length - 1 - i : i), y + j, c);
      }
    }
  }
  /** a limb strip from a to b, w px wide, tones from the lit edge to the
      shaded one. A tone given as { c, over: true } is an inner line: it is
      laid only where something is already drawn (one step darker than the
      part it separates from, Lospec). lo = first offset of the span. */
  function strip(a, b, w, tones, lo) {
    let x0 = a[0], y0 = a[1];
    const x1 = b[0], y1 = b[1];
    const vert = Math.abs(y1 - y0) >= Math.abs(x1 - x0);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    if (lo === undefined) lo = -Math.floor((w - 1) / 2);
    for (;;) {
      for (let k = 0; k < w; k++) {
        const t = tones[Math.min(tones.length - 1, w === 1 ? 0 : Math.round(k * (tones.length - 1) / (w - 1)))];
        const X = vert ? x0 + lo + k : x0, Y = vert ? y0 : y0 + lo + k;
        if (t && t.over) { if (get(X, Y) && !INNER.has(X + ',' + Y)) put(X, Y, t.c); }
        else { put(X, Y, t); if (INNER) INNER.add(X + ',' + Y); }
      }
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }
  let INNER = null; // pixels of the limb being drawn (so its own inner line skips it)
  function line(a, b, c) { strip(a, b, 1, [c]); }

  /* ------------------------------------------------------------- the rig
     A pose is plain data in rig coordinates (facing right):
       b    [dx, dy]  torso offset; arms and head ride on it
       hip  dy        hip offset (default b[1]); legs bend to fit
       h    [dx, dy]  head offset on top of b
       fc   [dx, dy]  face features on top of h (they lag the silhouette)
       fl   'r0' | 'r1' | 'r2'   fringe flick
       ey   'o' open, 'c' closed, 'h' half, 'd' down (lids), 'u' up
       an, af   [elbow, wrist] offsets from the near / far shoulder
       hn, hf   hand: 'fist' | 'open' | 'none' | 'glove' | 'blocker'
       ln, lf   [hip, knee, ankle] absolute; fn, ff foot: flat|heel|toe|up
       lean     px the top of the torso leans forward (a shear)
       wide     shoulders 1 px wider (the idle's mass-keeping squash)
       up       whole figure lifted (the hop)
       props    [{ id, ... }]   */
  const ARM = {
    hang: [[0, 3], [0, 6]], back: [[-1, 3], [-2, 6]], fwd: [[1, 3], [2, 6]],
    back1: [[0, 3], [-1, 6]], fwd1: [[0, 3], [1, 6]]
  };
  const LEG_N = [[-2, -12], [-2, -8], [-2, -5]], LEG_F = [[2, -12], [2, -8], [2, -5]];

  const DEF = {
    b: [0, 0], h: [0, 0], fc: [0, 0], fl: 'r0', ey: 'o', es: [0, 0],
    an: ARM.hang, af: ARM.hang, hn: 'fist', hf: 'fist',
    ln: null, lf: null, fn: 'flat', ff: 'flat', lean: 0, wide: 0, up: 0, props: null
  };
  function pose(o) { return Object.assign({}, DEF, o); }

  /* default legs for a body offset (feet planted, knees take up the drop) */
  function legsFor(p, near) {
    const base = near ? LEG_N : LEG_F;
    const hy = p.hip !== undefined ? p.hip : p.b[1];
    const kneeDx = hy > 1 ? 1 : 0;
    return [[base[0][0] + p.b[0], base[0][1] + hy], [base[1][0] + kneeDx + Math.round(p.b[0] / 2), base[1][1] + Math.round(hy / 2)], base[2]];
  }

  /* --------------------------------------------------------- compose */
  function compose(R, p, facing, opts) {
    RS = R;
    const O = R.O;
    const left = facing < 0;
    if (left && p.left) p = Object.assign({}, p, p.left);
    CUR = new V6.Surface(CW, CH);
    const meta = { head: null, neck: null, hand: null, light: null };
    if (p.front) { frontPose(O, p, meta); return meta; }
    const up = p.up || 0;
    const bx = p.b[0], by = p.b[1] - up;
    const top = O.top, acc = O.acc;
    const TA = Object.assign({ o: INK }, top, acc);
    const T = TORSO[O.torso];
    const SLV = T.sleeve ? SLEEVES[T.sleeve] : top;   // the varsity's white sleeves
    const lift = q => [q[0], q[1] - up];
    const ln = (p.ln || legsFor(p, true)).map(lift), lf = (p.lf || legsFor(p, false)).map(lift);
    /* which hand holds what: goalie gear keeps his real sides. He catches
       left (V6.data.person.goalie), so the glove is on his left hand: the
       far hand facing right, the near hand facing left. */
    const glN = CATCHES_LEFT ? left : !left;
    const gear = O.gear ? (glN ? { n: 'glove', f: 'blocker' } : { n: 'blocker', f: 'glove' }) : null;
    const hn = gear && (p.hn === 'fist' || p.hn === 'open') ? gear.n : p.hn;
    const hf = gear && (p.hf === 'fist' || p.hf === 'open') ? gear.f : p.hf;
    const wide = p.wide || 0;
    const shN = [T.n[0] + bx - wide + p.lean, T.n[1] + by], shF = [T.f[0] + bx + wide + p.lean, T.f[1] + by];
    const armPts = (sh, a) => [sh, [sh[0] + a[0][0], sh[1] + a[0][1]], [sh[0] + a[1][0], sh[1] + a[1][1]]];
    const bend = (sh, w, out) => [Math.round((sh[0] + w[0]) / 2 + out[0]), Math.round((sh[1] + w[1]) / 2 + out[1])];
    const AN = p.anAt ? [shN, bend(shN, p.anAt, [-1, 1]), p.anAt] : armPts(shN, p.an);
    const AF = p.afAt ? [shF, bend(shF, p.afAt, [1, 1]), p.afAt] : armPts(shF, p.af);
    meta.hand = { n: AN[2], f: AF[2] };
    meta.neck = [bx + p.lean - 3, by - 20];

    /* back props (the viola case: the trail's, or always when the look says so) */
    if ((opts && opts.case) || R.caseOn) grid(CASE.rows, bx + p.lean - 9, by - 21, WOOD);
    propsLayer(O, p, meta, 'back', left, AN, AF);
    /* legs: far, then near (both under the hem, unless seated) */
    if (!p.thighs) { leg(O, lf, p.ff, true); leg(O, ln, p.fn, false); }
    /* far arm, behind the torso (a puffer's sleeves are one pixel fuller) */
    arm(O, AF, T.armW ? [SLV.g, SLV.g, SLV.G] : [SLV.g, SLV.G], hf, true, p);
    propsLayer(O, p, meta, 'far', left, AN, AF);
    /* torso; lean shears the rows so the top moves forward */
    const rows = (p.sit && T.sit) || T.rows;
    for (let j = 0; j < rows.length; j++) {
      const sh = p.lean ? Math.round(p.lean * (rows.length - 1 - j) / (rows.length - 1)) : 0;
      grid([rows[j]], T.x0 + bx + sh, -21 + by + j, TA);
    }
    if (T.hood) grid(T.hood, T.x0 + bx + p.lean, -23 + by, TA);
    if (p.thighs) { leg(O, lf, p.ff, true); leg(O, ln, p.fn, false); }
    if (R.scarfMap) grid(SCARF.rows, SCARF.x0 + bx + p.lean, -21 + by, R.scarfMap);
    propsLayer(O, p, meta, 'chest', left, AN, AF);
    /* head */
    const hx = bx + p.lean + p.h[0], hy = by + p.h[1];
    head(O, p, hx, hy, left, meta);
    propsLayer(O, p, meta, 'mid', left, AN, AF);
    /* near arm, in front, with an inner line where it crosses the body */
    arm(O, AN, T.armW ? [SLV.F, SLV.F, SLV.f, { c: SLV.G, over: true }] : [SLV.F, SLV.f, { c: SLV.G, over: true }], hn, false, p);
    propsLayer(O, p, meta, 'front', left, AN, AF);
    return meta;
  }

  /* the head, in layers (LPC order: face 101, eyes 105, brows 106, glasses
     115, hair 120, hats 130): the skull and face, the hair (and its lagging
     tip), a beanie or cap, then the features on whatever skin is left bare,
     the glasses, and the outfit's own goggles or headphones */
  function head(O, p, hx, hy, left, meta) {
    const R = RS;
    const x0 = -6 + hx, y0 = -34 + hy;
    meta.head = [hx, y0];
    const pal = R.headPal, st = R.style, hat = R.hat;
    if (O.mask) {
      if (R.gear) lay(maskPx(R.gear, R.gear.R, CAGE_R, x0, y0)); else grid(MASK_R, x0, y0, R.maskPal);
      /* hockey flow: what reaches below the helmet shows behind it */
      if (st.helmet !== undefined) {
        const rows = st.R, ox = x0 + (st.ox || 0), oy = y0 + (st.oy || 0);
        const fl = st.flick && st.flick.R[p.fl || 'r0'];
        behind(rows.slice(st.helmet), ox, oy + st.helmet, pal);
        if (fl) behind(fl[2], x0 + fl[0], y0 + fl[1], pal);
      }
      return;
    }
    const clip = hat && hat.hat !== undefined ? y0 + hat.hat : null; // a beanie or a cap
    if (!st.full) grid(SKULL, x0, y0, pal);
    hairGrid((left && st.L) || st.R, x0 + (st.ox || 0), y0 + (st.oy || 0), pal, clip);
    const fls = st.flick ? ((left && st.flick.L) || st.flick.R) : null;
    const fl = fls && fls[p.fl || 'r0'];
    if (fl) hairGrid(fl[2], x0 + fl[0], y0 + fl[1], pal, clip);
    if (hat && hat.rows) grid(hat.rows, x0 + hat.ox, y0 + hat.oy, R.hatPal);
    const F = st.feat ? (left ? st.feat.L : st.feat.R) : FEAT_ALL;
    const fx = x0 + p.fc[0], fy = y0 + p.fc[1];
    const SK = R.skin, skin = R.skinC, bare = R.bareC;
    const onSkin = (x, y) => skin.indexOf(get(x, y)) >= 0;
    const feat = (pt, c) => { if (pt && onSkin(fx + pt[0], fy + pt[1])) put(fx + pt[0], fy + pt[1], c); };
    /* brows: round one's fringe keeps its own rule; the other styles show a
       brow only where the skin is bare (not under a fringe or its shadow) */
    const brow = st.full ? feat : (pt, c) => { if (pt && bare.indexOf(get(fx + pt[0], fy + pt[1])) >= 0) put(fx + pt[0], fy + pt[1], c); };
    const bc = R.brows === 'faint' ? SK.s : R.hair.h;
    brow(F.bN, bc); brow(F.bF, bc);
    if (R.brows === 'thick') { if (F.bN) brow([F.bN[0] - 1, F.bN[1]], bc); if (F.bF) brow([F.bF[0] + 1, F.bF[1]], bc); }
    feat(F.nose, SK.s); feat(F.blush, SK.r);
    const ex = p.es[0], ey = p.es[1];
    if (p.lit !== undefined) { const c = GLOW[p.lit % 3]; feat(F.nose, c); feat(F.bN || F.bF, c); feat([10, 6], c); }
    if (p.mouth === 'smile') { feat([8, 10], SK.S); feat([9, 10], SK.S); }
    else if (p.mouth === 'open') { feat([8, 10], SK.S); feat([9, 10], PAL.flame[3]); feat([9, 11], SK.S); }
    eye([F.eN[0] + ex, F.eN[1] + ey], p.ey, feat, false);
    eye([F.eF[0] + ex, F.eF[1] + ey], p.ey, feat, true);
    if (R.glasses) {
      const G = GLASSES[R.glasses];
      for (let j = 0; j < G.length; j++) for (let i = 0; i < G[j].length; i++) if (G[j][i] === 'o') feat([3 + i, 6 + j], R.glassC);
    }
    if (O.goggles) {
      const g = { o: TP.research[0], l: TP.research[2], L: TP.research[3], w: PAL.white, b: TP.research[0] };
      grid(['bbbbo...o...', '....oLwoLwo.', '.....llolll.', '......o..o..'], x0, y0 + 3, g);
    }
    if (O.phones || (hat && hat.phones)) {
      const g = O.phones ? { a: PAL.slate[2], b: PAL.slate[4], c: PAL.slate[6], d: PAL.topic.build[2] } : R.phonePal;
      grid(['..aaaaa..', '.a.....a.', 'a.......a'], x0 + 1, y0 - 1, g);
      grid(['bc', 'bd', 'bc', 'ab'], x0 + 1, y0 + 6, g);
    }
  }
  /** a grid drawn only where nothing is yet (behind what is there) */
  function behind(rows, x, y, pal) {
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
      const c = pal[rows[j][i]];
      if (c !== undefined && !get(x + i, y + j)) put(x + i, y + j, c);
    }
  }
  /** hair rows; under a beanie or cap (clip) nothing above its line is drawn */
  function hairGrid(rows, x, y, pal, clip) {
    if (clip === null || clip === undefined) { grid(rows, x, y, pal); return; }
    for (let j = 0; j < rows.length; j++) if (y + j >= clip) grid([rows[j]], x, y + j, pal);
  }
  /* eyes (pixnote's sizes for heads this small: 1 x 1, 1 x 2, or 2 x 2 with
     a highlight): 'simple' 1 x 2 ink (round one), 'shiny' the near eye
     2 x 2 with a catch-light toward the light and the far eye foreshortened
     to 1 x 2, 'small' a 1 px dot, 'lashes' 1 x 2 with a lash at the outer
     corner. Every one closes, half closes and looks up the same way. */
  function eye(pt, st, feat, far) {
    const S = RS.skin.S, kind = RS.eyes;
    const top = [pt[0], pt[1]], bot = [pt[0], pt[1] + 1];
    if (kind === 'small') {
      if (st === 'c') { feat(bot, S); return; }
      if (st === 'u') { feat(top, INK); return; }
      feat(bot, INK); return;
    }
    if (kind === 'shiny' && !far) {
      const r = [pt[0] + 1, pt[1]], rb = [pt[0] + 1, pt[1] + 1];
      if (st === 'c') { feat(bot, S); feat(rb, S); return; }
      if (st === 'z') { feat(bot, INK); feat(rb, INK); return; }
      if (st === 'h' || st === 'd') { feat(top, S); feat(r, S); feat(bot, INK); feat(rb, INK); return; }
      if (st === 'u') { feat([pt[0], pt[1] - 1], PAL.white); feat([pt[0] + 1, pt[1] - 1], INK); feat(top, INK); feat(r, INK); return; }
      feat(top, PAL.white); feat(r, INK); feat(bot, INK); feat(rb, INK); return;
    }
    if (kind === 'lashes') {
      const ox = far ? pt[0] + 1 : pt[0] - 1;
      feat([ox, st === 'c' ? pt[1] + 1 : st === 'u' ? pt[1] - 1 : pt[1]], INK);
    }
    if (st === 'c') { feat(bot, S); return; }
    if (st === 'z') { feat(bot, INK); return; }
    if (st === 'h') { feat(top, S); feat(bot, INK); return; }
    if (st === 'd') { feat(bot, INK); feat(top, S); return; }
    if (st === 'u') { feat([pt[0], pt[1] - 1], INK); feat(top, INK); return; }
    feat(top, INK); feat(bot, INK);
  }

  function arm(O, pts, tones, hand, far, p) {
    INNER = new Set();
    const w3 = tones.length;
    strip(pts[0], pts[1], w3, tones, 0);
    strip(pts[1], pts[2], w3, tones, 0);
    INNER = null;
    const w = pts[2], e = pts[1];
    if (hand === 'none') return;
    /* the hand continues the forearm: below, above, or beside the wrist;
       a gripping hand closes over the wrist point (a handle runs through it) */
    const dx = w[0] - e[0], dy = w[1] - e[1];
    let hx, hy;
    if (hand === 'grip') { hx = w[0]; hy = w[1]; }
    else if (Math.abs(dy) >= Math.abs(dx)) { hx = w[0]; hy = dy >= 0 ? w[1] + 1 : w[1] - 2; }
    else { hx = dx > 0 ? w[0] + 1 : w[0] - 2; hy = w[1]; }
    if (RS.gear && (hand === 'blocker' || hand === 'glove')) {
      const g = RS.gear;
      if (hand === 'blocker') piece(g, far ? ['aba', 'aba', 'aba', 'aaa'] : ['aaaa', 'abba', 'abca', 'abba', 'abaa', 'aaaa'], hx - 1, hy - 2);
      else piece(g, far ? ['.aaa', 'abka', 'akka', '.aa.'] : ['.aaa.', 'abkba', 'akkka', 'abkba', '.ccc.'], hx - 1, hy - 2);
      return;
    }
    if (hand === 'blocker') {
      const c = { w: GEAR.w, W: GEAR.W, n: RED[2] };
      grid(far ? ['wwW', 'wnW', 'wnW', 'www'] : ['WWw', 'WnW', 'WnW', 'wWw'], hx - 1, hy - 1, c);
      return;
    }
    if (hand === 'glove') {
      const c = { w: GEAR.w, W: GEAR.W, n: RED[2] };
      grid(far ? ['.www', 'wWnw', 'wWWw', '.ww.'] : ['WWW.', 'WnWW', 'WWWw', '.Ww.'], hx - 1, hy - 1, c);
      return;
    }
    const SK = RS.skin;
    const hs = far ? [SK.t, SK.s, SK.s, SK.S] : [SK.T, SK.t, SK.t, SK.s];
    put(hx, hy, hs[0]); put(hx + 1, hy, hs[1]);
    put(hx, hy + 1, hs[2]); put(hx + 1, hy + 1, hs[3]);
    if (hand === 'open') put(dx >= 0 ? hx + 2 : hx - 1, hy, hs[1]);
  }

  /** the stick from the side: the shaft from the blocker, the paddle, the blade ahead on the ice */
  function stickSide(set, hd, tip) {
    const dk = set.stick === 'k', s1 = dk ? SL[4] : SL[9], s2 = dk ? SL[3] : SL[7], tape = dk ? SL[8] : SL[5], px = [];
    const x0 = hd[0] + 1, y0 = hd[1] + 3, n = Math.max(1, tip[1] - y0);
    for (let y = y0; y <= tip[1]; y++) {
      const x = Math.round(x0 + (tip[0] - x0) * (y - y0) / n), k = tip[1] - y, c = k === 5 ? set.b[1] : s1;
      px.push([x, y, c]); px.push([x + 1, y, k === 5 ? set.b[2] : s2]);
    }
    for (let i = 1; i <= 7; i++) for (let j = 0; j < 2; j++) if (j || (i > 1 && i < 7)) px.push([tip[0] + i, tip[1] + j, i > 2 && i < 6 ? tape : j ? s2 : s1]);
    lay(px);
  }
  /** a modern pad from the side: flat-faced, from over the knee to the toe, its
      painting running down it, the pants above */
  function padSide(set, O, pts, far) {
    const L4 = O.legs;
    strip(pts[0], pts[1], 4, [L4[1], L4[1], L4[2], L4[3]]);
    const k0 = [pts[1][0], pts[1][1] - 4], toe = [pts[2][0] + 1, pts[2][1] + 3], n = toe[1] - k0[1], P = set.pad, px = [];
    for (let j = 0; j <= n; j++) {
      const y = k0[1] + j, a = pts[2], x = y <= a[1] ? Math.round(k0[0] + (a[0] - k0[0]) * j / Math.max(1, a[1] - k0[1])) : a[0] + Math.round((toe[0] - a[0]) * (y - a[1]) / 3);
      const r = P[Math.min(P.length - 1, Math.round(j * (P.length - 1) / Math.max(1, n)))];
      for (let i = 0; i < 6; i++) {
        const c = gearCol(set, r[i] === '.' ? (j ? r[i] : '.') : r[i], Math.min(2, (far ? 1 : 0) + (i > 3 ? 1 : 0)));
        if (c) px.push([x - 2 + i, y, c]);
      }
    }
    lay(px);
    for (let k = -1; k <= 3; k++) put(toe[0] + k, toe[1] + 1, far ? STEEL[0] : STEEL[1]);
  }
  function leg(O, pts, foot, far) {
    const L4 = O.legs;
    if (O.pads && foot === 'out' && RS.gear) {
      /* the modern pad lying along the ice (the fall): its face to us, the toe up */
      const g = RS.gear, L = O.legs, k = pts[1], a = pts[2], n = Math.max(6, a[0] - k[0] + 3), px = [];
      strip(pts[0], pts[1], 4, [L[1], L[1], L[2], L[3]]);
      for (let x = 0; x < n; x++) for (let i = 0; i < 6; i++) {
        const c = gearCol(g, g.pad[Math.min(g.pad.length - 1, Math.floor(x * g.pad.length / n))][i], Math.min(2, (far ? 1 : 0) + (i === 5 ? 2 : i === 4 ? 1 : 0)));
        if (c) px.push([k[0] - 1 + x, a[1] - 4 + i, c]);
      }
      lay(px);
      for (let j = 0; j < 5; j++) put(k[0] - 1 + n, a[1] - 4 + j, far ? STEEL[0] : STEEL[1]);
      return;
    }
    if (O.pads && foot === 'out') {
      /* the pad lying along the ice (the fall): its outer face, 6 tall, the
         knee roll and the boot band as upright Groton Red bands, the blade
         end on at the toe */
      const W = far ? GEAR.w : GEAR.W, w = far ? GEAR.s : GEAR.w, d = far ? GEAR.d : GEAR.s;
      strip(pts[0], pts[1], 4, [W, W, w, d]);
      const k = pts[1], a = pts[2], tones = [W, W, w, W, w, d], y0 = a[1] - 4;
      for (let x = k[0] - 1; x <= a[0] + 1; x++) for (let j = 0; j < 6; j++) put(x, y0 + j, tones[j]);
      const band = RED[far ? 1 : 2], band2 = RED[far ? 2 : 3];
      for (let j = 0; j < 6; j++) { put(k[0], y0 + j, band2); put(k[0] + 1, y0 + j, band); put(a[0], y0 + j, band); }
      for (let j = 0; j < 5; j++) put(a[0] + 2, y0 + j, far ? STEEL[0] : STEEL[1]);
      return;
    }
    if (O.pads && RS.gear) {
      padSide(RS.gear, O, pts, far);
      return;
    }
    if (O.pads) {
      const W = far ? GEAR.w : GEAR.W, w = far ? GEAR.s : GEAR.w, d = far ? GEAR.d : GEAR.s;
      strip(pts[0], pts[1], 4, [W, W, w, d]);
      /* the pad: 6 px with a centre channel, a white knee roll over a
         Groton Red band, a band at the boot, running past the ankle to the blade */
      const k0 = [pts[1][0], pts[1][1] - 2], toe = [pts[2][0] + 1, pts[2][1] + 3];
      strip(k0, pts[2], 6, [W, W, w, W, w, d]);
      strip(pts[2], toe, 6, [W, W, w, W, w, d]);
      const band = RED[far ? 1 : 2], band2 = RED[far ? 2 : 3];
      for (let k = -2; k <= 3; k++) { put(k0[0] + k, k0[1], W); put(k0[0] + k, k0[1] + 1, band2); put(k0[0] + k, k0[1] + 2, band); }
      for (let k = -2; k <= 3; k++) put(pts[2][0] + k, pts[2][1] + 1, band);
      for (let k = -1; k <= 3; k++) put(toe[0] + k, toe[1] + 1, far ? STEEL[0] : STEEL[1]);
      return;
    }
    const t = far ? [L4[1], L4[2], L4[3]] : [L4[0], L4[1], L4[2]];
    strip(pts[0], pts[1], 3, t);
    strip(pts[1], pts[2], 3, t);
    const a = pts[2];
    const shoes = SHOES[O.shoes];
    const rows = shoes[foot] || shoes.flat;
    const f = O.feet;
    const pal = far ? { K: f.K, k: f.K, l: f.k, L: f.l, m: STEEL[0] } : { K: f.K, k: f.k, l: f.l, L: f.L, m: STEEL[1] };
    if (foot === 'out') grid(rows, a[0], a[1] + 2 - rows.length, pal);
    else grid(rows, a[0] - 1, a[1] + 5 - rows.length, pal);
  }

  /* ---------------------------------------------------- props by layer */
  const STICK = [{ id: 'stick' }];
  function propsLayer(O, p, meta, layer, left, AN, AF) {
    const list = p.props || (O.gear ? STICK : null);
    if (!list) return;
    for (const pr of list) {
      const fn = PROPS[pr.id];
      if (fn) fn(pr, layer, O, p, meta, left, AN, AF);
    }
  }
  const PROPS = {
    /* goalie stick in three-quarter view: shaft from the blocker hand, the
       wide paddle, the blade along the ice ahead */
    stick(pr, layer, O, p, meta, left, AN, AF) {
      if (!O.gear) return;
      const holdN = CATCHES_LEFT ? !left : left; // the blocker hand is near when facing right
      if ((holdN && layer !== 'front') || (!holdN && layer !== 'far')) return;
      const hd = holdN ? AN[2] : AF[2];
      /* the blade rests on the ice, or hangs 12 px below the hand when he is off it */
      const tip = [hd[0] + (pr.dx || 6), Math.min(-2, hd[1] + 12)];
      if (RS.gear) { stickSide(RS.gear, hd, tip); return; }
      const c1 = PAL.wood[3], c2 = PAL.wood[2], tape = GEAR.W;
      line([hd[0] + 1, hd[1] + 2], [tip[0] - 1, tip[1] - 5], c1);
      line([hd[0] + 2, hd[1] + 2], [tip[0], tip[1] - 5], c2);
      strip([tip[0] - 1, tip[1] - 4], [tip[0], tip[1]], 2, [c1, c2]);
      line([tip[0] + 1, tip[1] + 1], [tip[0] + 5, tip[1] + 1], tape);
      put(tip[0] + 6, tip[1], tape);
    },
    /* the viola rests on his left shoulder: far side facing right, near
       side facing left (drawn here before the mirror) */
    viola(pr, layer, O, p, meta, left, AN, AF) {
      if (layer !== 'mid') return;
      const hx = meta.head[0];
      grid(VIOLA.rows, left ? hx - 5 : hx + 1, -21 + p.b[1], WOOD);
    },
    /* the bow, in his right hand: from the frog up across the strings,
       behind the chin. slide moves it along its own line */
    bow(pr, layer, O, p, meta, left, AN, AF) {
      if (layer !== 'chest') return;
      const hd = left ? AF[2] : AN[2];
      const f = [hd[0] + 1, hd[1] + 1], dir = left ? -1 : 1;
      const z = [f[0] + dir * 9, f[1] - 9];
      line(f, z, PAL.wood[1]);
      line([f[0] + dir, f[1]], [z[0] + dir, z[1]], PAL.slate[8]);
    },
    notebook(pr, layer, O, p, meta, left, AN, AF) {
      if (layer !== 'mid') return;
      const hd = AF[2];
      grid(NOTEBOOK.rows, hd[0] - 5, hd[1] - 1, { x: TP.research[1], X: TP.research[0], w: PAL.white, p: SL[6] });
    },
    pencil(pr, layer, O, p, meta, left, AN, AF) {
      if (layer !== 'front') return;
      const hd = AN[2];
      line([hd[0] + 2, hd[1]], [hd[0] + 3, hd[1] - 2], PAL.flame[3]);
      put(hd[0] + 2, hd[1] + 1, INK);
    },
    /* laptop held at the waist, the screen turned toward us so it reads */
    laptop(pr, layer, O, p, meta, left, AN, AF) {
      if (layer !== 'mid') return;
      const x = 0 + p.b[0], y = -18 + p.b[1];
      const c = GLOW[(pr.glow || 0) % 3], d = GLOW[((pr.glow || 0) + 1) % 3];
      grid(['.aaaaaa.', '.accccA.', '.adcdcA.', '.accccA.', '.aaaaaA.', 'bbbbbbbb'], x, y, { a: STEEL[1], A: STEEL[0], b: STEEL[0], c, d });
      meta.light = [x + 4, y + 2, c];
    },
    lantern(pr, layer, O, p, meta, left, AN, AF) {
      if (layer !== 'front') return;
      const hd = AN[2];
      const fl = pr.f ? { F: PAL.flame[2], f: PAL.flame[3], Y: PAL.flame[5] } : { F: PAL.flame[3], f: PAL.flame[4], Y: PAL.flame[5] };
      /* hanging from the hand, or held up by its base like a torch */
      const x = hd[0] - 1, y = pr.up ? hd[1] - 9 : hd[1] + 2;
      grid(pr.up ? LANTERN.rows.slice(2) : LANTERN.rows, x, pr.up ? y + 2 : y, Object.assign({ o: INK, K: PAL.wood[1] }, fl));
      meta.light = [x + 2, y + 5, PAL.flame[3]];
    },
    /* shovel: the handle runs through both hands, the blade at the low end */
    shovel(pr, layer, O, p, meta, left, AN, AF) {
      if (layer !== 'mid') return;
      const a = pr.a, z = pr.z;
      line(a, z, PAL.wood[3]);
      const s2 = { s: STEEL[1], S: STEEL[0], w: STEEL[2], d: PAL.wood[1], D: PAL.wood[2] };
      grid(pr.blade, z[0] + pr.bx, z[1] + pr.by, s2);
    }
  };

  /* ---------------------------------------------------- the goalie's gear
     Modern gear (27 December 2026), after his note that the first goalie
     looked like one from the 1900s: a dome of a helmet with dark bars, short
     rolled pads and a wooden stick. What changed, and what each part was
     measured from (looked at that day, nothing copied):
     - The stance. Commons, "Category:Connor Hellebuyck" (warm-ups, five
       photos): the pads splay into an upside-down V, knees in and skates far
       out, about as wide as he is tall; the glove is held out open at knee
       height, the blocker the same on the other side, the blade flat on the
       ice in the middle, the dark pants showing in the V. Ours: pads 7 px wide
       and 14 tall, 6 px further out at the skate than at the knee.
     - The mask. Commons, "Category:Joel Blomqvist (ice hockey)" (AHL All-Star
       Classic, February 2024): narrower than tall, tapering to a painted
       chin; the cage light steel with a wide opening for the eyes, the face
       easy to see behind it; paint over the crown and the chin. Ours: 11 x
       14, a light cage, the eyes and the skin behind it.
     - The pads. NHL.com, "Unmasked: Evolution of leg pads" and Commons,
       "Category:Igor Shesterkin": flat-faced and boxy with no knee rolls,
       white with a graphic across them; flat on the ice in the butterfly they
       make one low wall. NHL.com, "Colorful pads remain contentious topic":
       most are white, because white is thought to look bigger; a few go black.
     - The stick: a white composite with a wide paddle, black tape on the blade.
     The zebra: Groton's teams are the Zebras (groton.org, "Zebra Tales").
     A set is a jersey, three ramps [lit, mid, shade] and paintings of the
     same shapes: a base, b and c its colours, d the base in shade; C the cage,
     T and t the face, e the eyes, k black. The pad is his right one as we see
     it (outer edge at the left), mirrored for the other; the same painting is
     sheared for the stance and laid on its side for the butterfly. */
  const WHT = [SL[9], SL[8], SL[7]], BLK = [SL[3], SL[2], SL[1]], REDS = [RED[3], RED[2], RED[1]];
  const VID = [TP.music[2], TP.music[1], TP.music[0]];
  const TOP_RED = { G: RED[0], g: RED[1], f: RED[2], F: RED[3], E: RED[4] };
  const TOP_WHT = { G: SL[6], g: SL[7], f: SL[8], F: SL[9], E: SL[9] };
  const TOP_BLK = { G: PAL.plum[0], g: SL[1], f: SL[2], F: SL[3], E: SL[4] };
  const ON_RED = { X: SL[7], x: SL[8], y: SL[9], Y: SL[9], Z: SL[9] }, ON_WHT = { X: RED[1], x: RED[2], y: RED[2], Y: RED[2], Z: RED[3] };
  const GEARS = {
    /* white with a Groton Red blade across the shin: the home set */
    groton: { a: WHT, b: REDS, c: [RED[2], RED[1], RED[0]], top: TOP_RED, acc: ON_RED,
      pad: ['.bbbba.', 'bbbbaaa', 'cbbaaaa', 'aaaaaaa', 'aaaaaab', 'aaaabbb', 'aabbbbc', 'bbbbcca', 'bbccaaa', 'ccaaaaa', 'aaaaaaa', 'aaaaaab', 'baaaabb', '.bbbbb.'],
      blk: ['.aaaaa', 'aabbba', 'abbbca', 'abbcaa', 'abcaaa', 'aaaaba', 'aaabba', '.aaaa.'],
      F: ['...bbabb...', '..bbbabbb..', '.bbbaaabbb.', '.bbaaaaabb.', 'baaaaaaaaab', 'aaaaaaaaaaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa', '.aaaaaaaaa.', '.bbaaaaabb.', '..bbbabbb..', '..cbbabbc..', '...cbbbc...'],
      R: ['....aaaaaa....', '..bbbbaaaaaa..', '.bbbbbbbaaaab.', '.abbbbbbbaabbb', 'aaaabbbbaaaaaa', 'aaaaaabaaaaaaa', 'daaaaaaaaaaaaa', 'daaaaaaaaaaaaa', '.daaaaaaaaaaaa', '.ddaaabaaaaaaa', '..ddabbbaaaaa.', '...dbbbbaaaa..', '.....cbbbbb...'] },
    /* almost all white, a thin line of the jersey's red: what most wear now */
    whiteout: { a: WHT, b: REDS, c: [SL[8], SL[7], SL[6]], top: TOP_RED, acc: ON_RED,
      pad: ['.aaaaa.', 'aaaaaaa', 'caaaaaa', 'accaaaa', 'aaaccaa', 'aaaaacc', 'aaaaaaa', 'aaaaaab', 'aaaaaab', 'aaaaacc', 'aaaccaa', 'accaaaa', 'caaaaaa', '.aaaaa.'],
      blk: ['.aaaaa', 'aaaaaa', 'aaccca', 'accaaa', 'acaaaa', 'aaaaba', 'aaaaba', '.aaaa.'],
      F: ['...aabaa...', '..aaabaaa..', '.aaacbcaaa.', '.aaacacaaa.', 'aaaaaaaaaaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa', '.aaaaaaaaa.', '.aaaaaaaaa.', '..acaaaca..', '..aacacaa..', '...aacaa...'],
      R: ['....aabbba....', '..aaabbbaaaa..', '.aaaaccaaaaaa.', '.aaaaaaaaaccaa', 'aaaaaaaaaaaaaa', 'aaaaaaaaaaaaaa', 'daaaaaaaaaaaaa', 'daaaaaaaaaaaaa', '.daaaaaaaaaaaa', '.ddaaaaaaaaaaa', '..ddaaaaaaaaa.', '...daaabaaaa..', '.....daaaaa...'] },
    /* black pads and mask, the red cutting through */
    blackout: { a: BLK, b: REDS, c: [SL[5], SL[4], SL[3]], top: TOP_RED, acc: ON_RED, stick: 'k',
      pad: ['.aaaaa.', 'aaaaaaa', 'baaaaaa', 'bbaaaaa', 'abbaaac', 'aabbacc', 'aaabbca', 'aaaabba', 'caaaabb', 'ccaaaab', 'acaaaaa', 'aaaaaaa', 'baaaaab', '.bbbbb.'],
      blk: ['.aaaaa', 'aacaaa', 'aabcaa', 'abbaaa', 'abbaaa', 'aabbaa', 'aaabba', '.aaaa.'],
      F: ['...aabaa...', '..aaabaaa..', '.aaabbbaaa.', '.caabababac', 'aaaaaaaaaaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa', '.aaaaaaaaa.', '.aaaaaaaaa.', '..baaaaab..', '..bbaaabb..', '...bbbbb...'],
      R: ['....aaaaaa....', '..aaaabbbaaa..', '.aaaaaaabbbaa.', '.caaaaaaaabbaa', 'ccaaaaaaaaaaaa', 'acaaaaaaaaaaaa', 'daaaaaaaaaaaaa', 'daaaaaaaaaaaaa', '.daaaaaaaaaaaa', '.ddaaaaaaaaaaa', '..ddaabbaaaaa.', '...dabbbaaaa..', '.....abbbbb...'] },
    /* Groton's Zebras */
    zebra: { a: WHT, b: BLK, c: [SL[2], SL[1], SL[1]], top: TOP_RED, acc: ON_RED,
      pad: ['.aabba.', 'aaaabbb', 'bbaaaab', 'bbbbaaa', 'aabbbaa', 'aaaaaaa', 'aaaabbb', 'abbbbba', 'bbbaaaa', 'aaaaaaa', 'aaaaabb', 'bbbabbb', 'aabbbaa', '.aaaaa.'],
      blk: ['.aabba', 'bbaaab', 'abbbaa', 'aaabba', 'bbaaaa', 'abbbab', 'aaabba', '.aaaa.'],
      F: ['...bbabb...', '..aabbbaa..', '.bbaabaabb.', '.abbababba.', 'aaaaaaaaaaa', 'baaaaaaaaab', 'aaaaaaaaaaa', 'baaaaaaaaab', 'aaaaaaaaaaa', '.baaaaaaab.', '.aaaaaaaaa.', '..bbaaabb..', '..aabbbaa..', '...aabaa...'],
      R: ['....abbabb....', '..abbaabbaab..', '.abbaabbaabba.', '.bbaabbaabbaab', 'abaabbaaaaaaaa', 'aaabbaaaaaaaaa', 'baabbaaaaaaaaa', 'bbaabbaaaaaaaa', '.bbaabbaaaaaaa', '.abbaabaaaaaaa', '..abbaabaaaaa.', '...abbaaaaaa..', '.....abbaab...'] },
    /* the road set: a white jersey, the pads mostly red */
    road: { a: REDS, b: WHT, c: [RED[2], RED[1], RED[0]], top: TOP_WHT, acc: ON_WHT,
      pad: ['.bbbbb.', 'bbbbbbb', 'bbbbbba', 'bbbbaaa', 'bbaaaaa', 'aaaaaaa', 'aaaaaaa', 'aaaaaab', 'aaaabbb', 'aabbbbb', 'bbbbbbb', 'bbbbbbb', 'cbbbbbc', '.aaaaa.'],
      blk: ['.bbbbb', 'bbbbba', 'bbbaaa', 'bbaaaa', 'aaaaab', 'aaabbb', 'abbbbb', '.bbbb.'],
      F: ['...bbbbb...', '..bbababb..', '.bbaababbb.', '.baaababab.', 'baaaaaaaaab', 'aaaaaaaaaaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa', '.aaaaaaaaa.', '.abaaaaaba.', '..abbbbba..', '..aabbbaa..', '...aabaa...'],
      R: ['....bbbbbb....', '..bbaaabbbbb..', '.bbaaaaaabbbb.', '.baaaaaaaaabbb', 'aaaaaaaaaaaaaa', 'aaaaaaaaaaaaaa', 'daaaaaaaaaaaaa', 'daaaaaaaaaaaaa', '.daaaaaaaaaaaa', '.ddaaabaaaaaaa', '..ddabbbaaaaa.', '...dbbbbaaaa..', '.....abbbbb...'] },
    /* his viola on the ice: an f-hole down each pad, so the pair of them make
       the front of the instrument, its strings over the crown of the mask */
    viola: { a: WHT, b: VID, c: [TP.music[1], TP.music[0], TP.music[0]], top: TOP_BLK, acc: { X: TP.music[1], x: TP.music[2], y: TP.music[3], Y: TP.music[3], Z: SL[9] },
      pad: ['.bbbbb.', 'bbbbbbb', 'bbbaabb', 'bbabbab', 'bbabbbb', 'bbabbbb', 'bbbabbb', 'bbbbabb', 'bbbbbab', 'babbbab', 'bbaabbb', 'bbbbbbb', 'aaaaaaa', '.bbbbb.'],
      blk: ['.bbbbb', 'bbaabb', 'babbbb', 'bbabbb', 'bbbabb', 'bbbbab', 'bbaabb', '.bbbb.'],
      F: ['...ababa...', '..bababab..', '.bbabababb.', '.bbababbbb.', 'bbbbbbbbbbb', 'bbbbbbbbbbb', 'bbbbbbbbbbb', 'bbbbbbbbbbb', 'bbbbbbbbbbb', '.bbbbbbbbb.', '.bbbbbbbbb.', '..bbaaabb..', '..bbbabbb..', '...bbabb...'],
      R: ['....bababa....', '..bbababababb.', '.bbbabababbbb.', '.bbbabababbbbb', 'bbbbbbbbbbbbbb', 'bbbbbbbbbbbbbb', 'bbbbbbbbbbbbbb', 'bbbbbbbbbbbbbb', '.bbbbbbbbbbbbb', '.bbbbbbbbbbbbb', '..bbbbbbbbbbb.', '...bbbbaaabb..', '.....bbbbbb...'] }
  };
  /* the cage, laid on every mask: light bars over a dark opening, wide at the
     eyes, the face between them ('.' keeps the mask's own paint) */
  const CAGE_F = { y: 4, rows: ['..kkkkkkk..', '.kCTTCTTCk.', '.kCeTCTeCk.', '.CCCCCCCCC.', '..CtCtCtC..', '..CkCtCkC..', '...CCCCC...'] };
  const CAGE_R = { y: 4, rows: ['........kkkkkk', '.......kCTTCTC', '.......kCeTCeC', '.......CCCCCCC', '.......kCtCtCk', '........CkCtC.', '.........CCC..'] };
  /* the glove: held open to us, laced web over a dark pocket, the cuff under it;
     closed on the puck */
  const GLOVE_OPEN = ['..bbbbb..', '.bakakab.', 'aakakakaa', 'abkakakba', 'abkkkkkba', 'abkkkkbba', '.aabkbba.', '..aaaaa..', '...ccc...'];
  const GLOVE_SHUT = ['...bbbb..', '..abccba.', '.aabbbbaa', '.aabkkbaa', '.aabkkbaa', '..aabbaa.', '...ccc...'];
  /* the jersey over a chest protector: broad and square, a dark collar */
  const JERSEY_M = [
    '.....fKKKKKg.....',
    '..EEEFFKKKFFffg..',
    '.EEEFFFFyFFFffgg.',
    'EEFFFFFyyFFFfffgG',
    'EFFFFFFFyFFFfffgG',
    'FFFFFFFFyFFffffGG',
    '.FFFFFFyyyFfffgG.',
    '.FFFFFFFfffffggG.',
    '..YYYYYYYYYYYYx..',
    '..ffffffffffggg..'
  ];
  const GEAR_IDS = ['groton', 'zebra', 'whiteout', 'blackout', 'road', 'viola', 'vintage'];
  /** a painting letter in tone 0 (lit) to 2 (shade) */
  function gearCol(set, ch, tone) {
    if (ch === 'a' || ch === 'b' || ch === 'c') return set[ch][tone];
    if (ch === 'd') return set.a[2];
    return ch === 'k' ? SL[1] : null;
  }
  /** lay a piece over what is drawn: an ink line where it overlaps, then its pixels [x, y, colour] */
  function lay(px) {
    const has = new Set(px.map(p => p[0] * 1000 + p[1]));
    for (const p of px) for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = p[0] + d[0], y = p[1] + d[1];
      if (!has.has(x * 1000 + y) && get(x, y)) put(x, y, INK);
    }
    for (const p of px) put(p[0], p[1], p[2]);
  }
  function piece(set, rows, x, y, flip) {
    const px = [];
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) {
      const c = gearCol(set, r[i], (i >= r.length - 1 ? 1 : 0) + (j >= rows.length - 2 ? 1 : 0));
      if (c) px.push([x + (flip ? r.length - 1 - i : i), y + j, c]);
    } });
    lay(px);
  }
  /** a pad on its edge: side -1 his right (our left) or 1; its inner edge at
      x0 at the top row y0 and x1 at the bottom row y1 */
  function padStand(set, side, x0, y0, x1, y1) {
    const P = set.pad, n = y1 - y0 + 1, px = [];
    for (let j = 0; j < n; j++) {
      const r = P[Math.min(P.length - 1, Math.floor(j * P.length / n))], e = Math.round(x0 + (x1 - x0) * j / (n - 1));
      for (let i = 0; i < 7; i++) {                       // i = 0 at the outer edge
        const x = side < 0 ? e - 6 + i : e + 6 - i;
        const c = gearCol(set, r[i], side < 0 ? (i === 6 ? 1 : 0) : (i === 0 ? 2 : i === 1 ? 1 : 0));
        if (c) px.push([x, y0 + j, c]);
      }
    }
    lay(px);
    const e = side < 0 ? x1 - 5 : x1 + 1;                 // the skate under it: boot and blade
    for (let i = 0; i < 5; i++) put(e + i, y1 + 1, i === 0 && side < 0 ? STEEL[2] : STEEL[1]);
  }
  /** a pad flat on the ice, its face to us: from the knee at x0 out to the skate at x1, its top row y0 */
  function padFlat(set, side, x0, x1, y0) {
    const P = set.pad, n = Math.abs(x1 - x0) + 1, px = [];
    for (let k = 0; k < n; k++) {
      const r = P[Math.min(P.length - 1, Math.floor(k * P.length / n))];
      for (let i = 0; i < 7; i++) {                       // the outer edge of the pad is up
        const c = gearCol(set, r[i], i === 6 ? 2 : i === 5 ? 1 : 0);
        if (c) px.push([x0 + side * k, y0 + i, c]);
      }
    }
    lay(px);
    for (let i = 2; i < 6; i++) put(x1 + side, y0 + i, STEEL[1]);
  }
  /** the front view in modern gear */
  function frontModern(O, p, meta, set) {
    const TA = Object.assign({ K: SL[1] }, O.top, O.acc);
    const by = p.b[1], bx = p.b[0], PT = [SL[3], SL[2], SL[1]];
    /* the pants in the V of the pads */
    const flat = p.pads === 'bfly', half = p.pads === 'half';
    if (!flat) for (let y = -14 + by; y <= (half ? -7 : -9); y++) for (let x = -4; x <= 4; x++) if (y < (half ? -8 : -10) || x !== 0) put(x, y, x < -1 ? PT[0] : x < 2 ? PT[1] : PT[2]);
    /* the jersey, and its sleeves out to the hands */
    const bl = p.blk || [-10, -13], gl = p.glv || [7, -16];
    const bh = [bl[0] - 5, bl[1] - 1 + by], gh = [gl[0] + 2, gl[1] - 1 + by];
    const T = O.top;
    const sleeve = (a, b, t) => { strip(a, b, 4, t); const m = [Math.round(a[0] + (b[0] - a[0]) * 0.72), Math.round(a[1] + (b[1] - a[1]) * 0.72)]; strip(m, m, 4, [O.acc.y, O.acc.y, O.acc.y, O.acc.x]); };
    sleeve([-7 + bx, -18 + by], [bh[0] + 4, bh[1] + 2], [T.F, T.F, T.f, T.g]);
    sleeve([7 + bx, -18 + by], [gh[0] + 2, gh[1] + 4], [T.f, T.f, T.g, T.G]);
    grid(JERSEY_M, -8 + bx, -21 + by, TA);
    /* the pads over it */
    if (flat) { padFlat(set, -1, -1, -16, -7); padFlat(set, 1, 1, 16, -7); }
    else if (half) { padStand(set, -1, -1, -11, -8, -2); padStand(set, 1, 1, -11, 8, -2); }
    else { padStand(set, -1, -2, -15, -8, -2); padStand(set, 1, 2, -15, 8, -2); }
    /* the stick: the shaft from the blocker, the wide paddle, the blade flat on the ice */
    const dark = set.stick === 'k', s1 = dark ? SL[4] : SL[9], s2 = dark ? SL[3] : SL[7], tape = dark ? SL[8] : SL[5];
    const st = p.stick || [-5, -2], sb = [bh[0] + 3, bh[1] + 6], px = [], n = Math.max(1, st[1] - sb[1]);
    for (let y = sb[1]; y <= st[1]; y++) {
      const x = Math.round(sb[0] + (st[0] - sb[0]) * (y - sb[1]) / n), k = st[1] - y;
      const c = k === 5 || k === 4 ? set.b[1] : s1;       // a band of the set's colour where the paddle starts
      px.push([x, y, c]); px.push([x + 1, y, k > 5 ? s2 : c]); if (k < 6) px.push([x + 2, y, k > 3 ? set.b[2] : s2]);
    }
    const len = (p.bladeLen || 7) + 2;
    for (let i = 1; i <= len; i++) for (let j = 0; j < 2; j++) if (j || (i > 1 && i < len)) px.push([st[0] + i, st[1] + j, i > 3 && i < len - 1 ? tape : j ? s2 : s1]);
    lay(px);
    /* the hands: his blocker at our left, his glove at our right */
    piece(set, set.blk, bh[0], bh[1]);
    piece(set, p.gc ? GLOVE_SHUT : GLOVE_OPEN, gh[0], gh[1]);
    if (p.spray) for (const [x, y] of [[-18, -3], [-19, -5], [-17, -7], [-20, -2], [18, -3], [19, -5], [17, -7], [20, -2]]) put(x, y, GEAR.W);
    /* the mask, and the guard under its chin */
    const hx = p.h ? p.h[0] : 0, hy = p.h ? p.h[1] : 0;
    lay(maskPx(set, set.F, CAGE_F, -5 + bx + hx, -34 + by + hy));
    meta.head = [bx + hx, -34 + by + hy];
    meta.neck = [bx, -20 + by];
  }
  function maskPx(set, rows, cage, x, y) {
    const M = RS.maskPal, px = [];
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) {
      const cg = cage.rows[j - cage.y], ch = cg && cg[i] !== '.' ? cg[i] : r[i];
      if (ch === '.') continue;
      const lit = i + j < 4 ? 0 : i > r.length - 3 || j > rows.length - 3 ? 1 : 0;
      px.push([x + i, y + j, ch === 'C' ? (j > 8 ? SL[7] : SL[8]) : ch === 'T' ? M.T : ch === 't' ? M.t : ch === 'e' ? INK : gearCol(set, ch, lit)]);
    } });
    return px;
  }

  /* ----------------------------------------------------- front view (goalie) */
  function frontPose(O, p, meta) {
    if (RS.gear) { frontModern(O, p, meta, RS.gear); return; }
    /* the vintage set: round one's goalie */
    const top = O.top, acc = O.acc;
    const TA = Object.assign({}, top, acc);
    const by = p.b[1], bx = p.b[0];
    const PP = PADS_PAL;
    const G = { W: GEAR.W, w: GEAR.w, n: RED[2], s: GEAR.s };
    /* pads and skates */
    if (p.pads === 'bfly') grid(PADS_BFLY, -13, -6, PP);
    else if (p.pads === 'half') grid(PADS_HALF, -10, -9, PP);
    else grid(PADS_READY, -6, -11, PP);
    /* jersey with the 1 over the chest protector */
    grid(JERSEY_F, -7 + bx, -20 + by, TA);
    /* blocker arm and blocker (his right hand, the viewer's left) */
    const bl = p.blk || [-10, -13];
    strip([-6 + bx, -17 + by], [bl[0] + 2, bl[1] + by], 2, [top.F, top.g]);
    grid(['WWWs', 'WnWs', 'WnWs', 'WnWs', 'wwws'], bl[0], bl[1] + by, G);
    /* the stick: shaft from the blocker, the paddle, the taped blade on the ice */
    const c1 = PAL.wood[3], c2 = PAL.wood[2];
    const sb = [bl[0] + 1, bl[1] + by + 5];
    const st = p.stick || [-5, -2];
    line(sb, [st[0] - 1, st[1] - 3], c1);
    strip([st[0] - 1, st[1] - 3], st, 2, [c1, c2], 0);
    line([st[0] + 1, st[1] + 1], [st[0] + (p.bladeLen || 7), st[1] + 1], GEAR.W);
    /* glove arm and catching glove (his left hand, the viewer's right) */
    const gl = p.glv || [7, -16];
    strip([5 + bx, -17 + by], [gl[0], gl[1] + 3 + by], 2, [top.f, top.G]);
    grid(p.gc ? ['.WWWs', 'WWnWs', 'WnnWs', 'WWWWs', '.sss.'] : ['WW.Ws', 'WnWWs', 'WnnWs', 'WWWWs', '.sss.'], gl[0], gl[1] + by, G);
    /* one frame of ice spray off the pad ends */
    if (p.spray) for (const [x, y] of [[-15, -3], [-16, -5], [-14, -6], [-17, -2], [15, -3], [16, -5], [14, -6], [17, -2]]) put(x, y, GEAR.W);
    /* mask */
    const hx = p.h ? p.h[0] : 0, hy = p.h ? p.h[1] : 0;
    grid(MASK_F, -5 + bx + hx, -32 + by + hy, RS.maskPal);
    meta.head = [bx + hx, -32 + by + hy];
    meta.neck = [bx, -20 + by];
  }

  /* ------------------------------------------------------- finishing
     The exterior outline: ink (round one), or soft, the selective outline
     (sel-out) where each outline pixel takes a darker step of the colour it
     encloses (saint11, Outlines: a dark colour instead of black, the line
     reinforcing the shading; skeddles, Pixel Art Outlines part 2: darker
     where the sprite is dark, lighter where it is lit, always adding
     contrast). With the light at the upper left, a top or left edge takes
     the colour two steps down its ramp and a bottom or right edge three
     steps (or the ramp's darkest). */
  let SOFT = null;
  function softMap() {
    if (SOFT) return SOFT;
    SOFT = new Map();
    SOFT.set(INKC, [INKC, INKC]);
    const add = ramp => { for (let i = 0; i < ramp.length; i++) { const k = col(ramp[i]); if (!SOFT.has(k)) SOFT.set(k, [col(ramp[Math.max(0, i - 2)]), col(ramp[Math.max(0, i - 3)])]); } };
    const each = o => { for (const k in o) add(o[k]); };
    add(PAL.slate); add(PAL.plum);
    each(LR.skin); each(LR.hair); each(LR.top); each(LR.acc);
    for (const k in LR.legs) add(LR.legs[k].slice().reverse());
    add(PAL.wood); add(PAL.flame); add(RED); each(TP);
    return SOFT;
  }
  function finish(meta, light, soft) {
    const W = CW, H = CH, b = CUR.buf;
    const o = new V6.Surface(W, H);
    const lx = light ? AX + light[0] : 0, ly = light ? AY + light[1] : 0;
    const rim = light ? col(light[2]) : 0;
    const SM = soft ? softMap() : null;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = b[y * W + x];
      if (v) { o.buf[y * W + x] = v; continue; }
      if (y >= AY) continue; // no outline where the soles meet the ground
      const l = x > 0 && b[y * W + x - 1], r = x < W - 1 && b[y * W + x + 1];
      const u = y > 0 && b[(y - 1) * W + x], d = y < H - 1 && b[(y + 1) * W + x];
      if (!(l || r || u || d)) continue;
      let c = INKC;
      if (SM) { // shade side (fill above or left) first, then the lit side
        const n = u || l || d || r, e = SM.get(n);
        if (e) c = (u || l) ? e[1] : e[0];
      }
      if (light) { // edges that face the light take its colour (HLD rim, notes T5)
        const dx = lx - x, dy = ly - y;
        if (dx * dx + dy * dy < 160 && ((dx > 0 && l && !r) || (dx < 0 && r && !l) || (dy > 0 && u && !d) || (dy < 0 && d && !u))) c = rim;
      }
      o.buf[y * W + x] = c;
    }
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (o.buf[y * W + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) { const e = new V6.Surface(1, 1); e.ax = 0; e.ay = 0; return e; }
    const c = new V6.Surface(x1 - x0 + 1, y1 - y0 + 1);
    for (let y = y0; y <= y1; y++) c.buf.set(o.buf.subarray(y * W + x0, y * W + x1 + 1), (y - y0) * c.W);
    c.ax = AX - x0; c.ay = AY - y0;
    return c;
  }
  function mirror(s) {
    const m = new V6.Surface(s.W, s.H);
    for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) m.buf[y * s.W + x] = s.buf[y * s.W + (s.W - 1 - x)];
    m.ax = s.W - 1 - s.ax; m.ay = s.ay;
    return m;
  }

  /* -------------------------------------------------------- actions
     Each frame: { d: ms, ...pose }. Tables from the 01-character notes:
     idle T7, walk T11, hop T13, holds T14, type T15, write T16, lace T17,
     wave T18. still = the frame shown when motion is off. */
  const A = {};
  const F = (d, o) => Object.assign({ d }, o || {});

  /* idle: 6 x 180 ms; torso, then head, then face, then the fringe tip */
  A.idle = { loop: true, blink: true, look: true, still: 0, frames: [
    F(180, {}),
    F(180, { b: [0, 1], h: [0, -1], wide: 1 }),
    F(180, { b: [0, 1], fc: [0, -1], wide: 1 }),
    F(180, { b: [0, 1], fl: 'r1', wide: 1 }),
    F(180, { h: [0, 1], fl: 'r2' }),
    F(180, { fc: [0, 1] })
  ] };

  /* walk: 6 frames, contact 180 ms, others 160 (Slynyrd's +20 ms on contacts).
     adv = px the anchor moves on entering the frame; the planted foot moves
     back by the same amount, so nothing slides. */
  const W_ADV = [2, 3, 3, 2, 3, 3];
  function walkFrame(k) {
    const s = k < 3 ? 1 : -1; // which leg leads
    const ph = k % 3;
    const bob = ph === 1 ? 1 : 0;
    const lead = [[4, 'heel'], [1, 'flat'], [-2, 'flat']][ph];
    const trail = [[-4, 'toe'], [-1, 'up'], [1, 'up']][ph];
    const trailLift = [0, 2, 2][ph];
    const mk = (hipX, ft, lift, swing) => {
      const hip = [hipX, -12 + bob];
      const ank = [ft, -5 - lift];
      const kx = swing ? Math.round((hip[0] + ank[0]) / 2) + 2 : Math.round((hip[0] + ank[0]) / 2) + (ft > hipX ? 1 : 0);
      const ky = swing ? -9 + bob : -8 + bob;
      return [hip, [kx, ky], ank];
    };
    const N = s > 0 ? mk(-1, lead[0], 0, false) : mk(-1, trail[0], trailLift, ph > 0);
    const Fl = s > 0 ? mk(1, trail[0], trailLift, ph > 0) : mk(1, lead[0], 0, false);
    const fn = s > 0 ? lead[1] : trail[1], ff = s > 0 ? trail[1] : lead[1];
    /* arms opposite the legs, hands travel 2 px */
    const swing = [ARM.back, ARM.back1, ARM.hang][ph];
    const swingF = [ARM.fwd, ARM.fwd1, ARM.hang][ph];
    return {
      b: [0, bob], ln: N, lf: Fl, fn, ff,
      an: s > 0 ? swing : swingF, af: s > 0 ? swingF : swing,
      fl: ['r0', 'r1', 'r2'][ph]
    };
  }
  A.walk = { loop: true, still: 1, adv: W_ADV, frames: [0, 1, 2, 3, 4, 5].map(k => F(k % 3 === 0 ? 180 : 160, walkFrame(k))) };

  /* sit on a bench: the thighs lie on the seat (the outline under them is
     row y - 6), shins down, feet on the ground, hands on the knees. The
     thighs are drawn in front of the jacket hem so the lap reads. */
  const SIT_LEGS = { ln: [[-6, -8], [-1, -8], [-1, -5]], lf: [[-4, -8], [2, -8], [2, -5]], thighs: 1 };
  const SIT = Object.assign({ b: [-5, 4], hip: 4, sit: 1, an: [[1, 3], [6, 5]], af: [[1, 3], [5, 5]] }, SIT_LEGS);
  const sitf = o => Object.assign({}, SIT, o);
  A.sit = { loop: true, blink: true, look: true, still: 0, frames: [
    F(320, SIT),
    F(320, sitf({ b: [-5, 5], an: [[1, 3], [6, 4]], af: [[1, 3], [5, 4]] })),
    F(320, sitf({ b: [-5, 5], an: [[1, 3], [6, 4]], af: [[1, 3], [5, 4]], fl: 'r2' })),
    F(320, sitf({ fl: 'r1' }))
  ] };

  /* lace a skate (T17): the foot up on the bench edge, lean in, cross and
     pull x3, tug and hold, tie x2 */
  const LACE = sitf({ ln: [[-6, -8], [-2, -11], [0, -8]], lean: 3, h: [1, 2], ey: 'd' });
  const lace = (an, af, o) => Object.assign({}, LACE, { anAt: an, afAt: af }, o || {});
  const LC = lace([0, -9], [1, -9]), LP2 = lace([-2, -10], [3, -10]);
  A.lace = { loop: true, still: 1, skates: true, frames: [
    F(140, LC), F(140, LP2), F(140, LC), F(140, LP2), F(140, LC), F(140, LP2),
    F(260, lace([-2, -12], [3, -12], { lean: 2, h: [1, 1] })),
    F(120, lace([0, -10], [2, -9])), F(120, lace([1, -9], [1, -10]))
  ] };

  /* sit to stand (notes: 3 x 100 ms): lean and push on the knees, rise
     with a 1 px overshoot, settle into the idle */
  A.stand = { loop: false, then: 'idle', still: 2, frames: [
    F(100, sitf({ lean: 3, h: [1, 0], anAt: [-3, -9], afAt: [0, -9] })),
    F(100, { b: [-2, 2], hip: 2, lean: 2, ln: [[-4, -10], [0, -8], [-1, -5]], lf: [[-2, -10], [2, -8], [2, -5]], anAt: [-2, -10], afAt: [1, -10] }),
    F(100, { b: [0, -1], hip: -1, fl: 'r2' })
  ] };
  /* stand to sit (3 x 100 ms): bend, drop onto the seat with a 1 px squash */
  A.sitdown = { loop: false, then: 'sit', still: 2, frames: [
    F(100, { b: [-2, 2], hip: 2, lean: 2, ln: [[-4, -10], [0, -8], [-1, -5]], lf: [[-2, -10], [2, -8], [2, -5]], anAt: [-2, -10], afAt: [1, -10], fl: 'r1' }),
    F(100, sitf({ b: [-5, 5], lean: 1, fl: 'r1', anAt: [-4, -9], afAt: [1, -9] })),
    F(100, sitf({ fl: 'r2' }))
  ] };

  /* hop (T13): anticipation 80 + 80, stretch 60, rise 80, apex 120, fall
     80, land squash 80, recover 80, overshoot 80, settle */
  const HOPL = (dy, kx) => [[[-2, -12 + dy], [-2 + kx, -8 + Math.round(dy / 2)], [-2, -5]], [[2, -12 + dy], [2 + kx, -8 + Math.round(dy / 2)], [2, -5]]];
  const hop = (o, dy, kx) => { const L2 = HOPL(dy, kx || 0); return Object.assign({ ln: L2[0], lf: L2[1] }, o); };
  const AIR = { ln: [[-2, -12], [-1, -9], [-2, -6]], lf: [[2, -12], [3, -9], [2, -6]], fn: 'up', ff: 'up' };
  A.hop = { loop: false, then: 'idle', still: 4, frames: [
    F(80, hop({ b: [0, 1], wide: 1 }, 1)),
    F(80, hop({ b: [0, 3], wide: 1, an: ARM.back, af: ARM.back1 }, 3, 1)),
    F(60, { up: 3, b: [0, -1], ln: [[-2, -13], [-2, -9], [-2, -5]], lf: [[2, -13], [2, -9], [2, -5]], fn: 'toe', ff: 'toe', an: [[-1, -3], [-2, -6]], af: [[1, -3], [1, -6]], hn: 'open', fl: 'r2' }),
    F(80, Object.assign({ up: 6, an: [[-1, -3], [-2, -6]], af: [[1, -3], [1, -6]], hn: 'open', fl: 'r2' }, AIR)),
    F(120, Object.assign({ up: 7, an: [[-2, -2], [-3, -5]], af: [[2, -2], [3, -5]], hn: 'open', fl: 'r0', mouth: 'open' }, AIR)),
    F(80, { up: 4, ln: [[-2, -12], [-2, -8], [-2, -5]], lf: [[2, -12], [2, -8], [2, -5]], fn: 'toe', ff: 'toe', an: [[-1, 2], [-3, 3]], af: [[1, 2], [3, 3]], fl: 'r1' }),
    F(80, hop({ b: [0, 3], wide: 1, an: [[-1, 3], [-2, 5]], af: [[1, 3], [2, 5]], fl: 'r2' }, 3, 1)),
    F(80, hop({ b: [0, 1], wide: 1, fl: 'r2' }, 1)),
    F(80, hop({ b: [0, -1], fl: 'r0', mouth: 'smile' }, -1))
  ] };

  /* wave (T18): shoulder dip 80, raise 80 + 80, hand +-2 px at 140 x3, lower 80 + 80 */
  const WUP = [[-1, -3], [-1, -7]], WOUT = [[-1, -3], [-3, -6]];
  A.wave = { loop: false, then: 'idle', still: 3, blink: true, frames: [
    F(80, { b: [0, 1], wide: 1 }),
    F(80, { an: [[-2, -1], [-3, -3]], hn: 'open' }),
    F(80, { an: [[-2, -3], [-2, -6]], hn: 'open', fl: 'r1' }),
    F(140, { an: WUP, hn: 'open', es: [-1, 0], mouth: 'smile' }), F(140, { an: WOUT, hn: 'open', es: [-1, 0], mouth: 'smile' }),
    F(140, { an: WUP, hn: 'open', es: [-1, 0], mouth: 'smile' }), F(140, { an: WOUT, hn: 'open', es: [-1, 0], mouth: 'smile' }),
    F(140, { an: WUP, hn: 'open', es: [-1, 0], mouth: 'smile' }), F(140, { an: WOUT, hn: 'open', es: [-1, 0], mouth: 'smile' }),
    F(80, { an: [[-2, -1], [-3, -3]], hn: 'open', fl: 'r2' }),
    F(80, { an: ARM.back1 })
  ] };

  /* blink (T9): closed 100 ms, half 100 ms. Instances blink on their own
     every 2.5 to 5.5 s while idle or seated; this is for calling it on cue. */
  A.blink = { loop: false, then: 'idle', still: 0, frames: [F(100, { ey: 'c' }), F(100, { ey: 'h' })] };

  /* look: a held glance back (saint11 look-around: eyes, then the face) */
  A.look = { loop: true, blink: true, look: true, still: 1, frames: [
    F(90, { es: [-1, 0] }), F(500, { es: [-1, 0], fc: [-1, 0] }), F(400, { es: [-1, 0], fc: [-1, 0], fl: 'r1' })
  ] };

  /* read a sign above him: chin up, hand to chin, a small nod */
  const RD = { an: [[2, 2], [5, -1]], h: [0, -1], es: [0, -1] };
  A.read = { loop: true, blink: true, still: 1, frames: [
    F(300, Object.assign({}, RD, { h: [0, 0] })), F(600, RD), F(200, Object.assign({}, RD, { h: [0, 0], es: [0, 0] })), F(600, RD)
  ] };

  /* lift the lantern: at the side, to the chest (hold 1 for chest height),
     up beside his head like a torch, the flame flickering */
  A.raise = { loop: true, loopFrom: 2, still: 2, frames: [
    F(120, { props: [{ id: 'lantern' }] }),
    F(160, { an: [[2, 2], [6, 0]], props: [{ id: 'lantern' }], es: [1, 1] }),
    F(300, { an: [[0, -3], [1, -6]], props: [{ id: 'lantern', up: 1 }], es: [0, -1], h: [0, -1] }),
    F(300, { an: [[0, -3], [1, -6]], props: [{ id: 'lantern', up: 1, f: 1 }], es: [0, -1], h: [0, -1] })
  ] };

  /* play the viola: on his left shoulder, the bow in his right hand moving
     along its own line, chin on the rest, eyes on the strings */
  const PLAY = (sl, o) => Object.assign({
    an: [[1, 4], [3 + sl, 5 - sl]], af: [[3, 1], [6, -1]], h: [1, 1], ey: 'd',
    props: [{ id: 'viola' }, { id: 'bow' }],
    left: { an: [[4, 1], [9, -1]], af: [[3, 4], [3 + sl, 6 - sl]] }
  }, o || {});
  A.play = { loop: true, still: 2, frames: [
    F(140, PLAY(-3)), F(120, PLAY(-2, { fl: 'r1' })), F(120, PLAY(0)), F(130, PLAY(2, { h: [1, 2] })),
    F(140, PLAY(3, { h: [1, 2], fl: 'r2' })), F(120, PLAY(2)), F(120, PLAY(0, { fl: 'r1' })), F(130, PLAY(-2, { fl: 'r2' }))
  ] };

  /* write in the notebook (T16): four pen strokes moving right, a line return */
  const WR = (k, v, o) => Object.assign({ h: [1, 1], ey: 'd', af: [[2, 3], [4, 3]], an: [[2, 4], [6 + k, 3 + v]], props: [{ id: 'notebook' }, { id: 'pencil' }] }, o || {});
  A.write = { loop: true, still: 1, frames: [
    F(120, WR(0, 0)), F(120, WR(1, -1)), F(120, WR(2, 0)), F(120, WR(3, -1)), F(100, WR(0, 1)), F(240, WR(0, 1, { fl: 'r1' }))
  ] };

  /* type on the laptop (T15): hands alternate 1 px in a burst, then a pause
     with a nod; the screen glow steps between two values */
  const TY = (a2, b2, o) => Object.assign({ h: [1, 1], ey: 'd', an: [[2, 4], [6, 5 + a2]], af: [[1, 4], [3, 5 + b2]], lit: (o && o.g) || 0, props: [{ id: 'laptop', glow: o && o.g }] }, o || {});
  A.type = { loop: true, still: 0, frames: [
    F(100, TY(0, 1)), F(100, TY(1, 0)), F(100, TY(0, 1, { g: 1 })), F(100, TY(1, 0, { g: 1 })), F(100, TY(0, 1, { g: 1 })), F(100, TY(1, 0, { g: 2 })),
    F(100, TY(0, 1, { g: 2 })), F(100, TY(1, 0, { g: 2 })), F(500, TY(0, 0, { h: [1, 2], fl: 'r2' })), F(400, TY(0, 0, { g: 1, fl: 'r1' }))
  ] };

  /* dig: lift, thrust the blade in, lever, toss. The handle runs through
     both hands (hand points are a third and two thirds down it). */
  const BLADE_D = ['.ss.', 'sSSs', 'sSSs', '.ss.'], BLADE_L = ['dDdD', 'sSSs', '.ss.'], BLADE_T = ['.dD', 'sSs', 'ss.'];
  const DIG = (T, Bn, blade, bx, by, o) => {
    const h1 = [Math.round(T[0] + (Bn[0] - T[0]) * 0.28), Math.round(T[1] + (Bn[1] - T[1]) * 0.28)];
    const h2 = [Math.round(T[0] + (Bn[0] - T[0]) * 0.6), Math.round(T[1] + (Bn[1] - T[1]) * 0.6)];
    return Object.assign({ anAt: h1, afAt: h2, hn: 'grip', hf: 'grip', props: [{ id: 'shovel', a: T, z: Bn, blade, bx, by }] }, o || {});
  };
  A.dig = { loop: true, still: 1, frames: [
    F(160, DIG([-4, -21], [6, -13], BLADE_D, -1, 0, { b: [0, 1] })),
    F(120, DIG([-2, -18], [7, -5], BLADE_D, -1, 0, { b: [0, 2], lean: 2, hip: 2 })),
    F(200, DIG([-5, -15], [8, -7], BLADE_L, -1, 0, { b: [-1, 1], hip: 1 })),
    F(160, DIG([-3, -13], [7, -20], BLADE_T, -1, -2, { fl: 'r2', es: [1, -1] }))
  ] };

  /* glide on skates (goalie gear, three-quarter): push, glide, push, glide */
  const GL = (n, f, fnn, ffn, o) => Object.assign({ b: [1, 2], lean: 1, hip: 2, ln: n, lf: f, fn: fnn, ff: ffn, an: [[1, 3], [3, 5]], af: [[1, 2], [3, 4]], props: [{ id: 'stick', dx: 7 }] }, o || {});
  A.glide = { loop: true, still: 1, skates: true, frames: [
    F(160, GL([[-1, -10], [-4, -7], [-7, -4]], [[2, -10], [3, -7], [2, -5]], 'toe', 'flat')),
    F(200, GL([[-1, -10], [-1, -7], [-1, -5]], [[2, -10], [3, -7], [2, -5]], 'flat', 'flat', { fl: 'r2' })),
    F(160, GL([[-1, -10], [0, -7], [-1, -5]], [[2, -10], [-1, -7], [-3, -4]], 'flat', 'toe')),
    F(200, GL([[-1, -10], [-1, -7], [-1, -5]], [[2, -10], [3, -7], [2, -5]], 'flat', 'flat', { fl: 'r1' }))
  ] };

  /* duck (games): a low tuck while gliding, held. One 60 ms frame going
     down (saint11 Squash: short anticipation on anything the visitor
     controls), then a held tuck that breathes on 2 x 240 ms (the idle's
     fringe lag: Slynyrd's 1 px on alternate frames). Hips down to the
     heels, the torso leaning in 4, the head tucked low and forward over the
     knees, hands on the knees: 24 px from hair to sole instead of 34 (Pond
     Run's low branches hang in the band above). Always on skates. */
  const DK = (o) => Object.assign({ b: [0, 6], hip: 6, lean: 4, h: [3, 4], wide: 1,
    ln: [[-2, -6], [2, -6], [0, -5]], lf: [[1, -6], [5, -6], [3, -5]],
    an: [[1, 3], [3, 5]], af: [[1, 2], [3, 4]], props: [{ id: 'stick', dx: 8 }] }, o || {});
  A.duck = { loop: true, loopFrom: 1, still: 1, skates: true, frames: [
    F(60, { b: [0, 2], hip: 2, lean: 1, an: [[1, 3], [3, 5]], af: [[1, 2], [3, 4]], fl: 'r1', props: [{ id: 'stick', dx: 7 }] }),
    F(240, DK({ fl: 'r2' })),
    F(240, DK({ fl: 'r0', fc: [0, 1] }))
  ] };

  /* fall (games): he catches an edge, his feet go out from under him, he
     lands on his seat and slides on with his legs along the ice. 80 ms
     frames up to the landing squash (saint11 Squash and Jump: mass kept,
     width for height, no overshoot), then the slide, held until the next
     action (a key pose held, Sea of Stars). Legs out: shoes 'out'. */
  const SLIDE = { thighs: 1, fn: 'out', ff: 'out',
    ln: [[-3, -3], [1, -2], [5, -2]], lf: [[0, -3], [4, -2], [7, -2]] };
  A.fall = { loop: false, still: 3, frames: [
    F(80, { b: [0, 1], lean: -2, h: [-1, 0], an: [[-1, -3], [-1, -6]], af: [[1, -3], [3, -5]], hn: 'open', hf: 'open',
      ln: [[-2, -12], [0, -8], [3, -5]], lf: [[2, -12], [1, -8], [0, -5]], fn: 'heel', ey: 'u', mouth: 'open', fl: 'r2' }),
    F(80, { up: 3, b: [-1, 5], lean: -3, h: [-1, 0], an: [[-2, -2], [-4, -4]], af: [[0, -3], [2, -6]], hn: 'open', hf: 'open',
      ln: [[-3, -7], [1, -7], [5, -8]], lf: [[0, -7], [4, -7], [8, -8]], fn: 'out', ff: 'out', ey: 'u', mouth: 'open', fl: 'r1' }),
    F(100, Object.assign({ b: [-2, 11], wide: 1, lean: -1, h: [0, 1], an: [[-1, 3], [-3, 5]], af: [[1, 3], [-1, 5]], hn: 'open', hf: 'open', ey: 'c', fl: 'r2' }, SLIDE)),
    F(400, Object.assign({ b: [-2, 10], lean: -2, h: [-1, 0], an: [[-2, 3], [-4, 6]], af: [[0, 3], [-2, 6]], hn: 'open', hf: 'open', ey: 'h', fl: 'r0' }, SLIDE))
  ] };

  /* goalie, front view (never mirrored): ready stance breathing, the
     butterfly (anticipation, half, impact squash, hold, recover), the glove save */
  const FR = o => Object.assign({ front: true, b: [0, 0] }, o || {});
  /* ready: a 2 x 300 ms breath */
  A.ready = { loop: true, still: 0, front: true, look: true, frames: [
    F(300, FR()), F(300, FR({ b: [0, 1], h: [0, 1] }))
  ] };
  /* butterfly: an 80 ms crouch, a 2 x 60 ms drop with the pads flaring and
     one frame of ice spray, a 500 ms hold, 2 x 120 ms back up */
  const BF = { pads: 'bfly', blk: [-13, -12], glv: [9, -15], stick: [-7, -2], bladeLen: 11 };
  const HALF = { pads: 'half', blk: [-12, -12], glv: [8, -15], stick: [-6, -2], bladeLen: 9 };
  A.butterfly = { loop: false, then: 'ready', still: 3, front: true, frames: [
    F(80, FR({ b: [0, 1], h: [0, -1] })),
    F(60, FR(Object.assign({}, HALF, { b: [0, 3] }))),
    F(60, FR(Object.assign({}, BF, { b: [0, 6], spray: 1 }))),
    F(500, FR(Object.assign({}, BF, { b: [0, 5] }))),
    F(120, FR(Object.assign({}, HALF, { b: [0, 3], glv: [8, -16] }))),
    F(120, FR({ b: [0, 1] }))
  ] };
  /* glove save: a 50 ms reach, an 80 ms catch, a 400 ms hold, back */
  A.glove = { loop: false, then: 'ready', still: 2, front: true, frames: [
    F(50, FR({ b: [0, 0], glv: [10, -21] })),
    F(80, FR({ b: [0, 0], glv: [11, -25], gc: 1, h: [1, 0] })),
    F(400, FR({ b: [0, 0], glv: [10, -23], gc: 1, h: [1, 0] })),
    F(120, FR({ b: [0, 1], glv: [8, -17], gc: 1 }))
  ] };
  /* blocker save (games), the glove's counterpart: his right hand, on the
     viewer's left since he faces us, punches up and out and the stick comes
     off the ice with it. The same table as the glove: a 50 ms reach, an
     80 ms save, a 400 ms hold, 120 ms back to the ready stance. */
  A.blocker = { loop: false, then: 'ready', still: 2, front: true, frames: [
    F(50, FR({ blk: [-12, -17], stick: [-8, -3] })),
    F(80, FR({ blk: [-15, -24], stick: [-12, -9], bladeLen: 4, h: [-1, 0] })),
    F(400, FR({ blk: [-14, -22], stick: [-11, -7], bladeLen: 5, h: [-1, 0] })),
    F(120, FR({ b: [0, 1], blk: [-11, -15], stick: [-6, -2] }))
  ] };
  /* beaten (games): the puck is in. He sags, his head drops to his chest,
     a slow shake, and he holds there, stick down, until the next action
     (holds of 190 to 630 ms, Sea of Stars). */
  const SAG = { b: [0, 2], h: [0, 2], blk: [-9, -11], glv: [6, -13], stick: [-5, -2] };
  A.beaten = { loop: false, still: 5, front: true, frames: [
    F(100, FR({ b: [0, 1], h: [0, 1], blk: [-10, -12], glv: [7, -15] })),
    F(160, FR(SAG)),
    F(500, FR(SAG)),
    F(180, FR(Object.assign({}, SAG, { h: [-1, 2] }))),
    F(180, FR(Object.assign({}, SAG, { h: [1, 2] }))),
    F(600, FR(SAG))
  ] };

  /* turn (2 x 80 ms, played by instances when they change facing): the face
     arrives a frame after the body, the fringe tip after the face */
  A.turn = { loop: false, then: 'idle', still: 1, frames: [
    F(80, { fc: [-1, 0], es: [-1, 0], fl: 'r1', wide: 1 }),
    F(80, { fl: 'r2' })
  ] };

  /* names and timing, exported */
  const ACTIONS = {};
  for (const k in A) ACTIONS[k] = { frames: A[k].frames.length, ms: A[k].frames.map(f => f.d), loop: !!A[k].loop, front: !!A[k].front,
    loopFrom: A[k].loopFrom || 0, still: A[k].still || 0, skates: !!A[k].skates };

  /* ----------------------------------------------------------- cache */
  /* ------------------------------------------------------------ the dress
     An outfit and a look resolved into what compose() draws, once per pair.
     The rules for the topic outfits: they keep their own clothes and take
     the body (skin, eyes, brows, outline), the hair (style, colour) and the
     glasses from the look. The goalie mask covers the hair, eyes, brows
     and glasses (the skin shows through its cage); no headwear goes under
     it. Headwear, the scarf and the viola case belong to the everyday
     clothes only: a concert, a lab or a party is no place for a beanie, the
     build hoodie keeps its own headphones and the lab coat its goggles. */
  const DRESS = new Map();
  function resolve(ok, sk, ap, apKey) {
    const key = ok + (sk ? '+s' : '') + '|' + apKey;
    let R = DRESS.get(key);
    if (R) return R;
    const everyday = ok === 'base';
    let O = OUTFITS[ok];
    if (everyday) {
      const T = TOPS[ap.top], tr = LR.top[ap.topColour], sn = ap.shoes === 'sneakers';
      O = Object.assign({}, O, {
        top: { G: tr[0], g: tr[1], f: tr[2], F: tr[3], E: tr[4] }, acc: T.acc, torso: T.torso,
        legs: LR.legs[ap.trousers], feet: sn ? SNEAKER : BOOT, shoes: sn ? 'sneaker' : 'boot'
      });
    }
    if (sk && O.shoes !== 'skate') O = Object.assign({}, O, { shoes: 'skate', feet: DARK });
    const set = O.gear && ap.gear !== 'vintage' ? GEARS[ap.gear] : null;   // the goalie's gear; null: the vintage one
    if (set) O = Object.assign({}, O, { top: set.top, acc: set.acc, legs: [SL[4], SL[3], SL[2], SL[1]] });
    const sr = LR.skin[ap.skin], hr = LR.hair[ap.hairColour];
    const skin = { S: sr[0], s: sr[1], t: sr[2], T: sr[3], r: LR.blush[ap.skin] };
    const hair = { H: hr[0], h: hr[1], i: hr[2], I: hr[3] };
    const sc = everyday && ap.scarf !== 'none' ? LR.acc[ap.scarf] : null;
    const hw = everyday && ap.headwear !== 'none' ? HATS[ap.headwear] : null;
    const hc = LR.acc[ap.hatColour];
    R = {
      O, skin, hair, gear: set,
      headPal: Object.assign({}, skin, hair),
      skinC: [col(skin.T), col(skin.t), col(skin.s)], bareC: [col(skin.T), col(skin.t)],
      maskPal: Object.assign({}, MASK_PAL, { T: sr[2], t: sr[1] }),
      style: HAIRS[ap.hair], eyes: ap.eyes, brows: ap.brows,
      glasses: O.mask || ap.glasses === 'none' ? null : ap.glasses, glassC: SL[5],
      hat: hw, hatPal: { X: hc[0], x: hc[1], y: hc[2], Y: hc[3], Z: hc[4], b: SL[2] },
      phonePal: { a: SL[2], b: hc[1], c: hc[3], d: hc[2] },
      scarf: sc, scarfMap: sc ? { X: sc[0], x: sc[1], y: sc[2], Y: sc[3], Z: sc[4] } : null,
      caseOn: everyday && ap.case === 'always',
      soft: ap.outline === 'soft'
    };
    DRESS.set(key, R);
    return R;
  }
  /* a look given to one call (pose, frame, make): an appearance or a code */
  const DECODED = new Map();
  function apFor(x) {
    if (x === undefined || x === null) return [AP, AP_CODE];
    if (typeof x === 'string') {
      let d = DECODED.get(x);
      if (!d) { const a = decode(x); d = [a, encode(a)]; DECODED.set(x, d); }
      return d;
    }
    const a = normalAp(x);
    return [a, encode(a)];
  }

  const CACHE = new Map();
  function frameOf(ok, act, k, facing, look, opts) {
    const def = A[act] || A.idle;
    const fr = def.frames[((k % def.frames.length) + def.frames.length) % def.frames.length];
    const front = !!def.front;
    if (front) ok = 'rink'; // the goalie poses are always in his gear
    const f = front ? 1 : (facing < 0 ? -1 : 1);
    const lk = look || '';
    const cs = opts && opts.case ? 1 : 0;
    const sk1 = !front && opts && opts.skates ? 1 : 0; // make({ skates: true }), pose(.., { skates: true })
    const apc = apFor(opts && opts.appearance);
    const key = ok + '|' + act + '|' + k + '|' + f + '|' + lk + '|' + cs + '|' + sk1 + '|' + apc[1];
    let s = CACHE.get(key);
    if (s) return s;
    const p = pose(fr);
    if (look) applyLook(p, look);
    const sk = (def.skates || sk1) && OUTFITS[ok].shoes !== 'skate';
    const R = resolve(ok, sk, apc[0], apc[1]);
    const meta = compose(R, p, f, opts);
    // the lantern's light on him: 'raise', or an action defined with light: true (the camp's 'torch')
    s = finish(meta, meta.light && (act === 'raise' || def.light) ? meta.light : null, R.soft);
    meta.up = p.up || 0;
    if (f < 0) s = mirror(s);
    s.meta = meta; s.front = front; s.dress = R;
    CACHE.set(key, s);
    return s;
  }
  /* look codes: 'c' closed, 'h' half, or 'L<dx><dy><stage>' */
  function applyLook(p, look) {
    if (look === 'c' || look === 'h') { if (p.ey === 'o') p.ey = look; return; }
    const dx = +look[1] - 1, dy = +look[2] - 1, st = +look[3];
    p.es = [p.es[0] + dx, p.es[1] + dy];
    if (p.front) { if (st > 1) p.h = [(p.h ? p.h[0] : 0) + dx, (p.h ? p.h[1] : 0) + (dy < 0 ? -1 : 0)]; return; }
    if (st > 1) { p.fc = [p.fc[0] + dx, p.fc[1]]; p.h = [p.h[0] + (dx > 0 ? 1 : 0), p.h[1] + (dy < 0 ? -1 : 0)]; }
    if (st > 2) p.fl = dy < 0 ? 'r1' : 'r2';
  }

  /* ------------------------------------------------------ the scarf chain
     Celeste Classic hair mapped to the scarf end (notes T20): nodes of 2, 2,
     2, 1, 1 px; every 33 ms tick each node closes 1/1.5 of the gap to the
     node before it plus a downwind offset (-1.3 x facing, +1.2); a sin(8t)
     wobble while he moves, a slow breeze sway while he stands. */
  const CHAIN = [2, 2, 2, 1, 1];
  function chainStep(ch, ax, ay, facing, wob) {
    let px0 = ax, py0 = ay;
    for (let i = 0; i < ch.length; i++) {
      const n = ch[i];
      const tx = px0 - facing * 1.3 + (i > 0 ? wob : 0), ty = py0 + 1.2;
      n.x += (tx - n.x) / 1.5; n.y += (ty - n.y) / 1.5;
      px0 = n.x; py0 = n.y;
    }
  }
  function chainRest(ax, ay, facing) {
    const ch = CHAIN.map(() => ({ x: ax, y: ay }));
    for (let i = 0; i < 30; i++) chainStep(ch, ax, ay, facing, 0);
    return ch;
  }
  /* pixels of the scarf end, a continuous strip from the knot through the
     nodes: 2 px wide tapering to 1, the top edge lit, the tip darker */
  function chainPixels(ch, ox, oy, ax, ay, ramp) {
    const map = new Map();
    const rp = ramp || PAL.flame; // the scarf's colour (the look), salmon in round one
    const lit = rp[3], base = rp[2], tip = rp[1];
    let px0 = Math.round(ax), py0 = Math.round(ay);
    for (let i = 0; i < ch.length; i++) {
      const n = ch[i], sz = CHAIN[i];
      const x1 = Math.round(n.x), y1 = Math.round(n.y);
      let x = px0, y = py0;
      const dx = Math.abs(x1 - x), dy = -Math.abs(y1 - y), sx = x < x1 ? 1 : -1, sy = y < y1 ? 1 : -1;
      let e = dx + dy;
      for (;;) {
        for (let j = 0; j < sz; j++) for (let k = 0; k < sz; k++) {
          const c = i === ch.length - 1 ? tip : (j === 0 && sz > 1 ? lit : base);
          const key = (x + k) + ',' + (y + j);
          if (!map.has(key) || c === lit) map.set(key, c);
        }
        if (x === x1 && y === y1) break;
        const e2 = 2 * e;
        if (e2 >= dy) { e += dy; x += sx; }
        if (e2 <= dx) { e += dx; y += sy; }
      }
      px0 = x1; py0 = y1;
    }
    const out = [];
    map.forEach((c, k) => { const i = k.indexOf(','); out.push([+k.slice(0, i) + ox, +k.slice(i + 1) + oy, c]); });
    return out;
  }
  function drawChain(g, px2, ring, line) {
    const set = new Set(px2.map(p => p[0] + ',' + p[1]));
    const edge = ring || line || INK; // line: the soft outline's colour
    for (const p of px2) for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = (p[0] + d[0]) + ',' + (p[1] + d[1]);
      if (!set.has(k)) g.p(p[0] + d[0], p[1] + d[1], edge);
    }
    if (ring) return;
    for (const p of px2) g.p(p[0], p[1], p[2]);
  }

  /* ------------------------------------------------------- poof and emotes */
  const POOF_MS = 70, POOF_N = 5;
  const POOF = [];
  function poofFrame(k) {
    if (POOF[k]) return POOF[k];
    const s = V6.make(40, 48, g => {
      const W = PAL.white, w = PAL.plum[6], d = PAL.plum[5], st = PAL.flame[4];
      const blobs = [
        [[20, 34, 3], [15, 37, 2], [25, 37, 2], [20, 28, 2]],
        [[20, 38, 6], [13, 34, 6], [27, 34, 6], [20, 29, 7], [14, 24, 6], [26, 24, 6], [20, 18, 6], [16, 12, 4], [24, 12, 4], [12, 41, 4], [28, 41, 4]],
        [[10, 36, 5], [30, 36, 5], [12, 24, 5], [28, 24, 5], [20, 12, 5], [20, 40, 4], [20, 28, 4], [14, 14, 3], [26, 14, 3]],
        [[5, 35, 3], [35, 35, 3], [7, 20, 3], [33, 20, 3], [20, 4, 2], [14, 44, 2], [26, 44, 2]],
        [[3, 33, 1], [37, 33, 1], [5, 16, 1], [35, 17, 1], [20, 1, 1]]
      ][k];
      for (const [x, y, r] of blobs) g.ell(x, y, r + 1, r + 1, INK);
      for (const [x, y, r] of blobs) g.ell(x, y, r, r, w);
      for (const [x, y, r] of blobs) if (r > 1) g.ell(x - 1, y - 1, r - 1, r - 1, W);
      /* shade under the lowest puffs only: a line under each made the cloud a stack of towels */
      for (const [x, y, r] of blobs) if (r > 2 && !blobs.some(b => b[1] > y + 1 && Math.abs(b[0] - x) < r + 3 && b[1] - y < r * 2 + 2)) g.ell(x + 1, y + Math.ceil(r / 2), Math.max(1, r - 2), 1, d);
      const stars = [[[11, 22], [30, 26]], [[6, 10], [34, 22], [20, 4]], [[4, 22], [36, 10], [12, 44]], [[2, 8], [38, 40]], []][k];
      for (const [x, y] of stars) { g.p(x, y, st); g.p(x - 1, y, st); g.p(x + 1, y, st); g.p(x, y - 1, st); g.p(x, y + 1, st); g.p(x, y, PAL.flame[5]); }
    });
    s.ax = 20; s.ay = 46;
    POOF[k] = s;
    return s;
  }
  const ICONS = {
    '!': ['..o..', '..o..', '..o..', '.....', '..o..'],
    '?': ['.ooo.', '...o.', '..o..', '.....', '..o..'],
    note: ['..rrr', '..r.r', '..r.r', 'rrr.r', 'rr.rr'],
    heart: ['.r.r.', 'rRrrr', 'rrrrr', '.rrr.', '..r..'],
    dots: ['.....', '.....', 'o.o.o', '.....', '.....'],
    star: ['..y..', '.yYy.', 'yyYyy', '.yyy.', '.y.y.']
  };
  const ICON_PAL = { o: INK, r: PAL.flame[1], R: PAL.flame[3], y: PAL.flame[2], Y: PAL.flame[4] };
  const BUBBLE_FILL = PAL.white;
  /* fallback emote, used only when hot.js (V6.hot.bubble) is not loaded.
     (x, y) is the tail tip, 1 px above his hair. Pop in 60 + 60 ms (a dot,
     then a 1 px overshoot), hold, the icon wiggling every 280 ms, pop out
     2 x 60 ms; 1.52 s in all (notes T19). Motion off: no pop, no wiggle. */
  function drawBubble(g, kind, x, y, age) {
    const T = age * 1000, motion = V6.motion;
    if (T > 1520) return false;
    let w = 11, h = 8;
    if (motion) {
      if (T < 60) { w = 5; h = 4; } else if (T < 120) { w = 12; h = 9; }
      else if (T > 1460) { w = 5; h = 4; } else if (T > 1400) { w = 9; h = 6; }
    }
    x = Math.round(x);
    const x0 = x - (w >> 1), y0 = Math.round(y) - h - 2;
    g.rr(x0 - 1, y0 - 1, w + 2, h + 2, INK);
    g.rr(x0, y0, w, h, BUBBLE_FILL);
    /* the tail */
    g.p(x - 1, y0 + h, BUBBLE_FILL); g.p(x, y0 + h, BUBBLE_FILL);
    g.p(x - 2, y0 + h, INK); g.p(x + 1, y0 + h, INK); g.p(x - 1, y0 + h + 1, INK); g.p(x, y0 + h + 1, INK);
    if (w < 9) return true;
    const ic = ICONS[kind] || ICONS['!'];
    const wig = motion ? Math.floor(T / 280) % 2 : 0;
    const ix = x0 + ((w - 5) >> 1), iy = y0 + 1 + ((kind === 'note' || kind === 'heart') ? wig : 0) - (kind === 'dots' ? wig : 0);
    for (let j = 0; j < ic.length; j++) for (let i = 0; i < 5; i++) { const c = ICON_PAL[ic[j][i]]; if (c) g.p(ix + i, iy + j, c); }
    return true;
  }

  /* ------------------------------------------------------------ shadow
     A 10 x 2 shadow under his feet (REFERENCES): the ground pixels there are
     swapped for the next darker colour of their own palette ramp, so the
     shadow suits snow, ice, trail or stage without a new colour. */
  let DARKER = null;
  function darker() {
    if (DARKER) return DARKER;
    DARKER = {};
    const walk = o => {
      if (Array.isArray(o)) { for (let i = o.length - 1; i > 0; i--) { const a = col(o[i]); if (DARKER[a] === undefined && typeof o[i] === 'string') DARKER[a] = col(o[i - 1]); } }
      else if (o && typeof o === 'object') for (const k in o) if (k !== 'leo') walk(o[k]);
    };
    walk(PAL);
    return DARKER;
  }
  function shadow(g, x, y, w, air) {
    const m = darker();
    if (air > 4) { g.remap(x - 3, y, 7, 1, m); return; }
    const h = w >> 1;
    g.remap(x - h, y, w, 1, m);
    g.remap(x - h + 1, y + 1, w - 2, 1, m);
  }

  /* ----------------------------------------------------------- drawing */
  function blitFrame(g, s, x, y, outline) {
    if (outline) g.ring(s, x, y, outline);
    g.spr(s, x, y);
  }

  /** stateless draw: the Zamboni driver, previews, sheets */
  function poseDraw(g, x, y, o) {
    o = o || {};
    const ok = OUTFITS[o.outfit] ? o.outfit : 'base';
    const act = A[o.action] ? o.action : 'idle';
    const facing = o.facing < 0 ? -1 : 1;
    const s = frameOf(ok, act, o.frame | 0, facing, o.look || '', o);
    x = Math.round(x); y = Math.round(y);
    if (o.shadow) shadow(g, x, y, s.front ? Math.min(28, s.W - 2) : 10, s.meta.up);
    const R = s.dress;
    if (R.scarf && !s.front && o.scarf !== false) {
      const nk = s.meta.neck, f2 = facing;
      const ax = x + (f2 > 0 ? nk[0] : -nk[0]), ay = y + nk[1];
      const ch = chainRest(0, 0, f2);
      const px2 = chainPixels(ch, ax, ay, 0, 0, R.scarf);
      if (o.outline) drawChain(g, px2, o.outline);
      drawChain(g, px2, null, R.soft ? R.scarf[0] : null);
    }
    blitFrame(g, s, x, y, o.outline);
    return s;
  }

  /* --------------------------------------------------------- instances */
  function make(o) {
    o = o || {};
    const L = {
      x: Math.round(o.x || 0), y: Math.round(o.y || 0),
      facing: o.facing < 0 ? -1 : 1,
      outfit: OUTFITS[o.outfit] ? o.outfit : 'base',
      action: 'idle', busy: false,
      opts: { case: !!o.case, skates: !!o.skates, appearance: o.appearance },
      lookEyes: o.look === 'eyes',
      /* what he walks on, for his footsteps (sound.js): 'snow' | 'ice' | 'wood' | 'tile' | 'stone' */
      surface: o.surface || 'snow',
      /* where he was last drawn, in the frame's own pixels (after any camera):
         { x, y, w, h, n } with n = V6.frameCount then; V6.leo.hit reads it */
      drawn: null
    };
    let hookKey = '';
    let k = 0, tk = 0, loop = true, then = null, onDone = null, hold = -1;
    let walk = null, emote = null, poof = null, poofTo = null;
    let look = null, lookZone = null, lookStage = 0, lookT = 0, lookIdle = 0, lookCool = 0;
    let blinkT = 2.5 + Math.random() * 3, blinkPhase = 0, blinkLeft = 0, blinkTwice = false;
    let chain = null, chainAcc = 0, chainFacing = L.facing;
    let lastT = 0;

    function def() { return A[L.action] || A.idle; }
    L.set = function (action, so) {
      so = so || {};
      if (!A[action]) action = 'idle';
      L.action = action; k = 0; tk = 0;
      const d = A[action];
      loop = so.loop !== undefined ? !!so.loop : !!d.loop;
      then = so.then !== undefined ? so.then : (d.then || null);
      onDone = so.onDone || null;
      hold = so.hold !== undefined ? so.hold : -1;
      if (so.frame > 0 && so.frame < d.frames.length) k = so.frame | 0;   // start part way in (set('raise', { hold: 1, frame: 1 }))
      if (!V6.motion) k = hold >= 0 ? hold : (d.still || 0);
      walk = null;
      L.busy = !loop;
      if (!V6.motion && !loop) finishAction();
      return L;
    };
    function finishAction() {
      const cb = onDone; onDone = null;
      L.busy = false;
      // in his goalie gear, "back to idle" means back to the ready stance
      if (then) { let t = then; then = null; if (t === 'idle' && OUTFITS[L.outfit] && OUTFITS[L.outfit].gear) t = 'ready'; L.set(t); }
      if (cb) cb(L);
    }
    L.walkTo = function (x, wo) {
      wo = wo || {};
      x = Math.round(x);
      const done = () => { const cb = wo.onArrive; walk = null; L.busy = false; L.set(wo.then || (L.outfit === 'rink' ? 'ready' : 'idle')); if (cb) cb(L); };
      if (x === L.x) { done(); return L; }
      L.facing = x > L.x ? 1 : -1;
      if (!V6.motion) { L.x = x; done(); return L; }
      const gait = wo.gait || (L.outfit === 'rink' ? 'glide' : 'walk');
      L.action = gait; k = 1; tk = 0; loop = true; then = null; onDone = null;
      walk = { to: x, speed: wo.speed || (gait === 'glide' ? 34 : 16.7), done, gait, acc: 0 };
      L.busy = true;
      return L;
    };
    L.stop = function () { walk = null; L.busy = false; L.set(L.outfit === 'rink' && A[L.action] && A[L.action].front ? 'ready' : 'idle'); return L; };
    L.lookAt = function (x, y) { look = x === null || x === undefined ? null : { x, y }; lookIdle = 0; return L; };
    L.emote = function (kind) {
      if (kind === null) { emote = null; return L; }   // clears a bubble
      emote = { kind: kind || '!', age: 0 };
      // the frame hook hears bubbles too, as the action 'emote' with the kind for frame
      if (V6.motion) for (const fn of HOOKS) { try { fn(L, 'emote', emote.kind, null); } catch (e) { console.error(e); } }
      return L;
    };
    L.dress = function (outfit, dop) {
      if (!OUTFITS[outfit] || outfit.indexOf('+') >= 0) return L;
      const usePoof = (!dop || dop.poof !== false) && V6.motion;
      if (!usePoof) { poof = null; poofTo = null; L.outfit = outfit; afterDress(); return L; }   // also cancels a pending poof
      poof = { age: 0 }; poofTo = outfit; L.busy = true;
      // the frame hook hears the poof too, as the action 'poof' with the new outfit for frame
      for (const fn of HOOKS) { try { fn(L, 'poof', outfit, null); } catch (e) { console.error(e); } }
      return L;
    };
    function afterDress() {
      if (A[L.action] && A[L.action].front && !OUTFITS[L.outfit].gear) L.set('idle');
      else if (OUTFITS[L.outfit].gear && L.action === 'idle' && !walk) L.set('ready');
    }
    L.bounds = function () {
      const s = current();
      const f = s.front ? 1 : 1;
      return { x: L.x - s.ax * f, y: L.y - s.ay, w: s.W, h: s.H };
    };
    L.head = function () {
      const s = current();
      const m = s.meta;
      const hx = m.head ? m.head[0] : 0, hy = m.head ? m.head[1] : -34;
      const fx = s.front ? hx : (L.facing > 0 ? hx + 1 : -hx - 1);
      return { x: L.x + fx, y: L.y + hy - 1 };
    };

    /* his outfit with the look (his own, or the visitor's choice): the scarf */
    function dressNow() { const apc = apFor(L.opts.appearance); return resolve(L.outfit, false, apc[0], apc[1]); }
    function lookCode() {
      if (blinkPhase === 1) return 'c';
      if (blinkPhase === 2) return 'h';
      const d = def();
      if (!d.look || !lookZone) return '';
      return 'L' + (lookZone[0] + 1) + (lookZone[1] + 1) + lookStage;
    }
    function current() {
      /* motion off: every action shows its representative still frame */
      const kk = V6.motion ? k : (hold >= 0 ? hold : (def().still || 0));
      return frameOf(L.outfit, L.action, kk, L.facing, lookCode(), L.opts);
    }

    L.update = function (dt, t) {
      dt = Math.min(0.1, Math.max(0, dt || 0));
      const motion = V6.motion;
      /* poof: the outfit swaps under the biggest cloud (frame 1) */
      if (poof) {
        poof.age += dt;
        if (poofTo && poof.age * 1000 >= POOF_MS * 1.5) { L.outfit = poofTo; poofTo = null; afterDress(); }
        if (poof.age * 1000 >= POOF_MS * POOF_N || !motion) { if (poofTo) { L.outfit = poofTo; poofTo = null; afterDress(); } poof = null; L.busy = !!walk || !loop; }
      }
      if (emote) { emote.age += dt; if (emote.age > 1.6) emote = null; }
      /* walking: frame-locked steps, so the planted foot never slides */
      if (walk) {
        if (!motion) { L.x = walk.to; walk.done(); }
        else {
          const d = A[walk.gait];
          if (walk.gait === 'walk') {
            const frameMs = d.frames[k].d * (16.7 / walk.speed);
            tk += dt * 1000;
            while (walk && tk >= frameMs) {
              tk -= frameMs;
              k = (k + 1) % d.frames.length;
              const adv = d.adv[k];
              const rem = Math.abs(walk.to - L.x);
              L.x += L.facing * Math.min(adv, rem);
              if (L.x === walk.to) walk.done();
            }
          } else {
            walk.acc += walk.speed * dt;
            const step = Math.floor(walk.acc);
            if (step > 0) {
              walk.acc -= step;
              const rem = Math.abs(walk.to - L.x);
              L.x += L.facing * Math.min(step, rem);
            }
            tk += dt * 1000;
            while (tk >= d.frames[k].d) { tk -= d.frames[k].d; k = (k + 1) % d.frames.length; }
            if (L.x === walk.to) walk.done();
          }
        }
      } else if (motion) {
        const d = def();
        tk += dt * 1000;
        let guard = 0;
        while (tk >= d.frames[k].d && guard++ < 50) {
          tk -= d.frames[k].d;
          if (hold >= 0 && k >= hold) { tk = 0; break; }
          if (k + 1 < d.frames.length) k++;
          else if (loop) k = d.loopFrom || 0;
          else { tk = 0; finishAction(); break; }
        }
      }
      /* blink (T9): closed 100 ms, half 100 ms, every 2.5 to 5.5 s, and a
         15 % chance of a second blink after a 180 ms gap */
      if (motion && def().blink && !walk) {
        if (blinkPhase) {
          blinkLeft -= dt;
          if (blinkLeft <= 0) {
            if (blinkPhase === 1) { blinkPhase = 2; blinkLeft = 0.1; }
            else if (blinkPhase === 2) {
              if (!blinkTwice && Math.random() < 0.15) { blinkPhase = 3; blinkLeft = 0.18; blinkTwice = true; }
              else { blinkPhase = 0; blinkTwice = false; blinkT = 2.5 + Math.random() * 3; }
            } else { blinkPhase = 1; blinkLeft = 0.1; }
          }
        } else if ((blinkT -= dt) <= 0) { blinkPhase = 1; blinkLeft = 0.1; }
      } else { blinkPhase = 0; blinkTwice = false; }
      /* look (T10): eyes first, then the face after 300 ms, the fringe a frame later */
      if (look && def().look && !walk) {
        const hd = L.head();
        const dx = look.x - hd.x, dy = look.y - (hd.y + 8);
        const isFront = !!A[L.action].front;
        const fwd = isFront ? dx : dx * L.facing; // front poses look in screen space
        let zx = Math.abs(dx) < 10 ? 0 : (fwd > 0 ? 1 : -1);
        const zy = dy < -14 ? -1 : (dy > 30 ? 1 : 0);
        /* the pointer well behind him: he turns (not in goalie poses) */
        if (fwd < -24 && !isFront && motion && (L.action === 'idle' || L.action === 'look')) { L.facing = -L.facing; zx = 1; L.set('turn', { then: L.action }); }
        const z = [zx, zy];
        lookCool -= dt;
        if (!lookZone || (lookZone[0] !== z[0] || lookZone[1] !== z[1])) {
          if (lookCool <= 0) { lookZone = z; lookStage = 1; lookT = 0; lookCool = 0.15; }
        } else {
          lookT += dt;
          if (lookStage === 1 && lookT > 0.3) lookStage = 2;
          else if (lookStage === 2 && lookT > 0.4) lookStage = 3;
        }
        if (!motion || L.lookEyes) lookStage = Math.min(lookStage, 1);
        lookIdle = 0;
      } else {
        lookIdle += dt;
        if (lookZone && (lookIdle > 1.2 || walk)) { lookZone = null; lookStage = 0; }
      }
      if (lookZone && lookZone[0] === 0 && lookZone[1] === 0 && lookStage > 1) lookStage = 1;
      /* scarf chain at 30 Hz */
      if (dressNow().scarf) {
        const s = current();
        const nk = s.meta.neck || [-2, -20];
        const ax = L.facing > 0 ? nk[0] : -nk[0], ay = nk[1];
        if (!chain || chainFacing !== L.facing) { chain = chainRest(ax, ay, L.facing); chainFacing = L.facing; }
        if (motion) {
          chainAcc += dt;
          const moving = !!walk || L.action === 'hop';
          let n = 0;
          while (chainAcc >= 1 / 30 && n++ < 6) {
            chainAcc -= 1 / 30;
            lastT += 1 / 30;
            const wob = moving ? Math.sin(lastT * 8) * 0.5 : Math.sin(lastT * 2.2) * 0.35;
            chainStep(chain, ax - (moving ? L.facing : 0), ay, L.facing, wob);
          }
        }
      } else chain = null;
      /* the frame hook: every change of action or frame (footsteps and the
         other sounds of his actions, sound.js) */
      if (HOOKS.length && motion) {
        const hk = L.action + ':' + k;
        if (hk !== hookKey) {
          hookKey = hk;
          for (const fn of HOOKS) { try { fn(L, L.action, k, walk ? walk.gait : null); } catch (e) { console.error(e); } }
        }
      }
    };

    L.draw = function (g, dop) {
      const ring = dop && dop.outline ? dop.outline : null;
      const s = current();
      if (!dop || dop.shadow !== false) shadow(g, L.x, L.y, s.front ? Math.min(28, s.W - 2) : 10, s.meta.up);
      let px2 = null;
      const R = dressNow();
      if (chain && !s.front && R.scarf) { const nk = s.meta.neck || [-2, -20]; px2 = chainPixels(chain, L.x, L.y, L.facing > 0 ? nk[0] : -nk[0], nk[1], R.scarf); }
      if (ring) { if (px2) drawChain(g, px2, ring); g.ring(s, L.x, L.y, ring); }
      if (px2) drawChain(g, px2, null, R.soft ? R.scarf[0] : null);
      g.spr(s, L.x, L.y);
      L.drawn = { x: (g.ox | 0) + L.x - s.ax, y: (g.oy | 0) + L.y - s.ay, w: s.W, h: s.H, n: V6.frameCount | 0, spr: s, ax: (g.ox | 0) + L.x, ay: (g.oy | 0) + L.y };
      LIVE.add(L);
      if (poof) {
        const pk = Math.min(POOF_N - 1, Math.floor(poof.age * 1000 / POOF_MS));
        g.spr(poofFrame(pk), L.x, L.y + 2);
      }
      if (emote) {
        const hd = L.head();
        if (V6.hot && V6.hot.bubble) { if (V6.hot.bubble(g, emote.kind, hd.x, hd.y, emote.age) === false) emote = null; }
        else if (!drawBubble(g, emote.kind, hd.x, hd.y, V6.motion ? emote.age : Math.min(emote.age, 0.5))) emote = null;
      }
    };
    return L;
  }

  /* ---------------------------------------------------------- the look, set */
  /** the look every draw uses (an appearance or a code); clears the frames */
  function setAppearance(x) {
    const a = typeof x === 'string' ? decode(x) : normalAp(x);
    const code = encode(a);
    if (code !== AP_CODE) { AP = a; AP_CODE = code; CACHE.clear(); }
    return code;
  }
  /** the current look's ramps, dark to light, as '#hex' (for parts that draw
      him themselves, like Resurface's driver): skin, hair, the everyday top,
      trousers, the scarf (null when off) and the headwear colour */
  function colours() {
    const a = AP, g = GEARS[a.gear] || null;
    return {
      gear: g ? { a: g.a.slice(), b: g.b.slice(), c: g.c.slice(), dark: g.stick === 'k' } : null,   // his goalie set's three ramps, lit to shade (null: vintage)
      skin: LR.skin[a.skin].slice(), hair: LR.hair[a.hairColour].slice(), top: LR.top[a.topColour].slice(),
      legs: LR.legs[a.trousers].slice().reverse(), scarf: a.scarf === 'none' ? null : LR.acc[a.scarf].slice(), hat: LR.acc[a.hatColour].slice()
    };
  }
  /** the front of the mask he has on, empty (the pond hangs it on its stick): 11 x
      14 rows and their palette, or null for the vintage one */
  function gearMask() {
    const g = GEARS[AP.gear];
    if (!g) return null;
    const rows = g.F.map((r, j) => r.split('').map((ch, i) => {
      const cg = CAGE_F.rows[j - CAGE_F.y], c = cg && cg[i] !== '.' ? cg[i] : ch;
      return /[Tte]/.test(c) ? 'k' : /[abc]/.test(c) && (i > 7 || j > 11) ? c.toUpperCase() : c === 'C' ? (i > 6 || j > 8 ? 'y' : 'Y') : c;
    }).join(''));
    return { rows, pal: { a: g.a[0], A: g.a[1], b: g.b[0], B: g.b[1], c: g.c[0], C: g.c[1], d: g.a[2], Y: SL[8], y: SL[7], k: SL[1] } };
  }
  /* main.js emits 'look' once at boot (before any scene draws) and on every change */
  if (V6.on) V6.on('look', code => setAppearance(typeof code === 'string' ? code : ''));

  /* ------------------------------------------------------- round three hooks
     defineAction(name, def)  an action from another file (a room's pose):
                              def = { loop, then, still, front, skates, blink,
                              look, loopFrom, light, frames: [{ d: ms, ...pose }] }
                              (light: true lights him from a lantern he holds, as 'raise'),
                              the same shape as the table above (A.play, A.write
                              and A.type are the closest models). Returns true.
     onFrame(fn)              fn(L, action, frame, gait) whenever an instance's
                              action or frame changes while motion is on
                              (sound.js maps frames to footsteps and the rest);
                              a bubble calls it as fn(L, 'emote', kind, null),
                              a poof as fn(L, 'poof', outfit, null).
                              L.surface ('snow' by default; make({ surface }))
                              says what he walks on, L.drawn where he was drawn.
     hit(x, y, pad)           the instance drawn in the last two frames whose
                              box (grown by pad px, default 2) holds the point,
                              in the frame's own pixels, or null (egg.js). */
  const HOOKS = [];
  const LIVE = new Set();
  function defineAction(name, d) {
    if (!name || !d || !Array.isArray(d.frames) || !d.frames.length) return false;
    A[name] = d;
    ACTIONS[name] = { frames: d.frames.length, ms: d.frames.map(f => f.d), loop: !!d.loop, front: !!d.front,
      loopFrom: d.loopFrom || 0, still: d.still || 0, skates: !!d.skates };
    CACHE.clear();
    return true;
  }
  function hit(x, y, pad) {
    pad = pad === undefined ? 2 : pad;
    const n = V6.frameCount | 0;
    let best = null;
    for (const L of LIVE) {
      const d = L.drawn;
      if (!d || d.n < n - 2) continue;
      if (x >= d.x - pad && x < d.x + d.w + pad && y >= d.y - pad && y < d.y + d.h + pad) best = L;
    }
    return best;
  }

  /* ------------------------------------------------------------ export */
  const standing = () => frameOf('base', 'idle', 0, 1, '', {});
  V6.leo = {
    make,
    pose: poseDraw,
    frame: (outfit, action, frame, facing, o) => frameOf(OUTFITS[outfit] ? outfit : 'base', A[action] ? action : 'idle', frame | 0, facing < 0 ? -1 : 1, (o && o.look) || '', o || {}),
    outfits: Object.keys(OUTFITS).filter(k => k.indexOf('+') < 0).reduce((m, k2) => { m[k2] = { name: OUTFITS[k2].name, topic: OUTFITS[k2].topic, sig: OUTFITS[k2].sig }; return m; }, {}),
    actions: ACTIONS,
    get size() { const s = standing(); return { w: s.W, h: s.H }; },
    seat: { y: -6, x0: -10, x1: 1 },
    bubble: drawBubble,
    /* the look: the categories and their choices in order, the code, and
       the current one (V6.state.look holds the same code in the shell) */
    options: OPTIONS,
    groups: GROUPS,
    decode,
    encode,
    setLook: setAppearance,
    colours,
    gearMask,
    get appearance() { return Object.assign({}, AP); },
    get code() { return AP_CODE; },
    defineAction,
    onFrame: fn => { if (typeof fn === 'function') HOOKS.push(fn); },
    hit,
    /** the instances drawn in the last two frames (tests, the egg's keyboard button) */
    live: () => Array.from(LIVE).filter(L => L.drawn && L.drawn.n >= (V6.frameCount | 0) - 2),
    _A: A, _OUTFITS: OUTFITS
  };
})();
