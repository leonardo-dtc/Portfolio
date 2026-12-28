'use strict';
/* v6 · the pixel edition · icons.js: the 18 entry icons.
   Owner: interaction. Contract: v6/BUILD.md, "Points of interaction".

   V6.icons.names                 the 18 names, in a stable order:
       mask viola note pill knee bubble maze book heart snake chart sheet oar puck
       rocket medal robot skate
   V6.icons.get(name) -> sprite   16 x 16 art plus the 1 px ink outline (18 x 18).
       Built once, cached. The anchor (ax, ay) is the art's top left, so
       g.spr(icon, x, y) puts the art at (x, y) and the outline at x - 1, y - 1;
       g.blit(icon, x, y) puts the outlined box at (x, y). null for an unknown name.
   V6.icons.url(name, scale) -> PNG data URL at a whole scale (cached), for HTML.
       For an image k CSS px per icon pixel, crisp on this screen:
         img.src = V6.icons.url(name, Math.round(k * devicePixelRatio));
         img.width = img.height = 18 * k;     (and image-rendering: pixelated)
   V6.icons.draw(g, name, x, y, o) -> sprite   draws with its art centred on (x, y)
       when o.center, else with the art's top left at (x, y). o.flip mirrors it.
   V6.icons.src                   the rows and colour roles, for previews.

   How they are drawn (refs/04-type-palette.md and refs/02-interaction.md):
   light from the upper left; 3 to 4 tones per material, hue shifted (shadows
   toward violet, lights toward warm or cool white), a 1 px lit edge on the top
   and left inner sides (Stardew's plank letters); inner lines one step darker,
   never ink (Lospec, saint11); no pillow shading, no dithering, no orphan pixels.
   Subjects at icon size follow refs/05-subjects.md (the violin and bow of
   Drazile's "Tiny Instruments": 1 px waist notches, scroll with pegs, a bridge,
   a bow with a hair line and a frog).

   Each icon names its colours by palette role ('slate.8', 'topic.rink.2'), so the
   icons follow palette.js; a role the palette does not have falls back to slate. */
(function () {
  const V6 = window.V6 = window.V6 || {};

  /* --------------------------------------------------------------- the art
     Rows are 16 characters; '.' is empty. Letters map to palette roles. */
  const DEF = {
    /* his goalie mask, the modern one he wears (leo.js, the 'groton' set): the
       white and Groton Red shell tapering to a painted chin, light cage bars
       over a dark opening that is widest at the eyes */
    mask: {
      pal: { a: 'slate.9', A: 'slate.8', C: 'slate.8', c: 'slate.7', k: 'slate.1', b: 'groton.3', B: 'groton.2', R: 'groton.1' },
      rows: [
        '.....bbaaBB.....',
        '...bbbbaABBBB...',
        '..bbbbaaAABBBB..',
        '.bbbbaaaAAABBBR.',
        '.bbbaaaaAAAABBR.',
        '.baakkkkkkkkAAR.',
        'aakkCkkCckkckkAA',
        'aakkCkkCckkckkAA',
        'aCCCCCCCcccccccA',
        'aakkCkkCckkckkAA',
        '.aaCkkCCcckkcAA.',
        '.baaCCkCckccAAR.',
        '..bbaCCCcccABR..',
        '..bbbbaaAABBRR..',
        '...bbbbaABBRR...',
        '.....bbBBRR.....'
      ]
    },
    /* a viola with its bow: scroll and pegs, the dark fingerboard, waist notches,
       bridge and tailpiece; the bow beside it with a hooked head and a frog */
    viola: {
      pal: { h: 'skin.1', W: 'wood.4', S: 'wood.3', D: 'wood.2', p: 'wood.1', n: 'hair.1', b: 'skin.2', f: 'wood.1', L: 'plum.6', k: 'hair.1' },
      rows: [
        '....hS.......SS.',
        '...pSDp......SD.',
        '...pSDp......SL.',
        '....hnS......SL.',
        '....hnS......SL.',
        '....hnS......SL.',
        '...hWnSD.....SL.',
        '..hWWnWSD....SL.',
        '..hWWnWSD....SL.',
        '...hWnSD.....SL.',
        '...hWnSD.....SL.',
        '..hfWnWfD....SL.',
        '.hWWbbbSSD...kL.',
        '.hWWWnWSSD...kk.',
        '..SWWnSSD....kk.',
        '...SSDDD.....D..'
      ]
    },
    /* two beamed quavers */
    note: {
      pal: { H: 'topic.music.3', L: 'topic.music.2', M: 'topic.music.1', D: 'topic.music.0' },
      rows: [
        '...........LLLL.',
        '.......LLLLLLLL.',
        '....LLLLLLLMMMM.',
        '....LLLMMMM..M..',
        '....MMM......M..',
        '....M........M..',
        '....M........M..',
        '....M........M..',
        '....M........M..',
        '....M.....HLLM..',
        '....M....LLLLD..',
        '..HLM....LLLDD..',
        '.LLLL....MMD....',
        'LLLLD...........',
        'LMMD............',
        '................'
      ]
    },
    /* a capsule, half flame and half white, lit along its upper left side */
    pill: {
      pal: { h: 'slate.9', w: 'slate.8', g: 'slate.7', G: 'slate.6', s: 'slate.5', H: 'flame.4', L: 'flame.3', M: 'flame.2', D: 'flame.1', E: 'flame.0' },
      rows: [
        '................',
        '..........hhww..',
        '.........hhwwgg.',
        '........hwwwggG.',
        '.......Hwwwgggs.',
        '......HLLwggGs..',
        '.....HLLMMgGs...',
        '....HLLMMMDs....',
        '...HLLMMMDE.....',
        '..HLMMMMDE......',
        '.HLMMMMDE.......',
        '.LMMMMDE........',
        '.LMMMDE.........',
        '.MMMDE..........',
        '..DE............',
        '................'
      ]
    },
    /* a bent leg in a knee exoskeleton: straps on thigh and shin, a strut, and
       the round joint at the knee with its hub */
    knee: {
      pal: { L: 'cloth.3', M: 'cloth.2', D: 'cloth.1', s: 'slate.8', a: 'slate.9', j: 'slate.8', J: 'slate.6', c: 'topic.research.3', C: 'topic.research.1', g: 'topic.research.2', G: 'topic.research.1', E: 'topic.research.0' },
      rows: [
        '.LLMMD..........',
        '.gggGGE.........',
        '..LgGGGE........',
        '...LsMMD........',
        '....LsMMD.......',
        '.....LajjJ......',
        '.....ajjjjJ.....',
        '.....jjcCjJD....',
        '.....jjCCJJD....',
        '.....LjjJJD.....',
        '....LLsJJD......',
        '...LLsMMD.......',
        '..gggGGE........',
        '.LgGGGE.........',
        '.LLLMMMMD.......',
        '.MMMMDDDDD......'
      ]
    },
    /* two speech bubbles, one behind the other: a conversation (Loquar) */
    bubble: {
      pal: { w: 'white', a: 'topic.build.3', b: 'topic.build.2', c: 'topic.build.1', d: 'topic.build.0' },
      rows: [
        '.......cccccccc.',
        '......cccccccccc',
        '......ccbbbbbccc',
        '......ccccccccdc',
        '.wwwwwwwwwwcccc.',
        'wwaaaaaaaaab.d..',
        'waaaaaaaaaabd...',
        'waddddddaaab....',
        'waaaaaaaaaab....',
        'waddddaaaaab....',
        'waaaaaaaaaab....',
        'aaaaaaaaaabb....',
        '.abbbbbbbbb.....',
        '..ab............',
        '..b.............',
        '................'
      ]
    },
    /* a labyrinth tile seen from above, walls lit on top and left, a flame at
       its centre and the way in at the bottom (Daedalus) */
    maze: {
      pal: { a: 'topic.build.3', b: 'topic.build.2', c: 'topic.build.1', f: 'topic.build.0', F: 'slate.1', r: 'flame.3' },
      rows: [
        'aaaaaaaaaaaaaaab',
        'affffffffffffffb',
        'afaaaaaaFaaaaafb',
        'afbFFFFFfFFFFbfb',
        'afbfaaaaaaabfbfb',
        'afbfbFFFFFFbfbfb',
        'afbfbfafbfbfbfbc',
        'afbfbfbrbfbfbfbc',
        'afbfbfbbbfbfbfbc',
        'afbfbFfFFfbfbfbc',
        'afbfbbbfbbbfbfbc',
        'afbfFFFfFFFFbfbc',
        'afbbbbbbbbbbbfbc',
        'afFFFFFFFFFFFfbc',
        'bbbbbbbfbbbbbbbc',
        'ccccccccccccccc.'
      ]
    },
    /* an open book with lines of code in the topic colours (FreeCode Juniors) */
    book: {
      pal: { w: 'white', p: 'plum.6', P: 'plum.5', s: 'topic.shared.1', S: 'topic.shared.0', r: 'topic.rink.1', m: 'topic.music.1', g: 'topic.research.1', v: 'topic.build.1' },
      rows: [
        '................',
        '................',
        '.ww..........ww.',
        '.wwwww....wwwpp.',
        '.wwwwwwppwwwwwp.',
        '.wrrrwwpPwrrrwP.',
        '.wwwwwwpPwwwwwP.',
        '.wwmmmwpPwwmmmP.',
        '.wwwwwwpPwwwwwP.',
        '.wwgggwpPwgggpP.',
        '.wwwwwwpPwwwwwP.',
        '.wvvvwwpPwwwwPP.',
        '.wwwwwwpPwwwPPP.',
        'ssssssspPssssssS',
        '.SSSSSSSSSSSSSS.',
        '................'
      ]
    },
    /* a heart, lit on its left lobe */
    heart: {
      pal: { h: 'topic.shared.3', L: 'topic.shared.2', m: 'flame.2', M: 'topic.shared.1', D: 'topic.shared.0' },
      rows: [
        '................',
        '................',
        '..LLLL....LLmm..',
        '.LhhLLL..LLmmmM.',
        '.LhLLmmmmmmmmmM.',
        '.LLLmmmmmmmmmMM.',
        '.LLmmmmmmmmmMMM.',
        '..LmmmmmmmmMMM..',
        '...mmmmmmmMMM...',
        '....mmmmmMMM....',
        '.....mmmMMD.....',
        '......mMMD......',
        '.......DD.......',
        '................',
        '................',
        '................'
      ]
    },
    /* Snake on a small screen: the snake, its head and tongue, and the apple */
    snake: {
      pal: { Q: 'slate.3', q: 'slate.2', E: 'slate.1', h: 'topic.build.3', l: 'topic.build.2', m: 'topic.build.1', d: 'topic.build.0', e: 'slate.1', t: 'flame.3', a: 'flame.4', A: 'flame.3', B: 'flame.2', C: 'flame.1', f: 'topic.build.2', w: 'wood.2' },
      rows: [
        '................',
        '.QQQQQQQQQQQQQQ.',
        'QqqqqqqqqqqqqqqE',
        'QqqqwfqqqqqqqqqE',
        'QqqaAAqqqqhhllqE',
        'QqqABBqqqqlmeltE',
        'QqqBBCqqqqlmmmqE',
        'QqqqqqqqqqlmqqqE',
        'QqqqqqqqqqlmqqqE',
        'QqhhlllldllmqqqE',
        'QqlmmmmdmmmmqqqE',
        'QqqqqqqqqqqqqqqE',
        'QqqqqqqqqqqqqqqE',
        'QqqqqqqqqqqqqqqE',
        '.EEEEEEEEEEEEEE.',
        '................'
      ]
    },
    /* five bars on an axis (five categories, one composite index) */
    chart: {
      pal: { h: 'topic.rink.3', l: 'topic.rink.2', m: 'topic.rink.1', d: 'topic.rink.0', a: 'slate.8', b: 'slate.6' },
      rows: [
        '................',
        '.............hh.',
        '.............lm.',
        '..........hh.lm.',
        '..........lm.lm.',
        '....hh....lm.lm.',
        '....lm.hh.lm.lm.',
        '....lm.lm.lm.lm.',
        '.hh.lm.lm.lm.lm.',
        '.lm.lm.lm.lm.lm.',
        '.lm.lm.lm.lm.lm.',
        '.lm.lm.lm.lm.lm.',
        '.lm.lm.lm.lm.lm.',
        '.dd.dd.dd.dd.dd.',
        'aaaaaaaaaaaaaaab',
        '................'
      ]
    },
    /* a page of music: five staff lines, beamed notes, the corner folded */
    sheet: {
      pal: { w: 'white', p: 'plum.6', P: 'plum.5', l: 'plum.5', n: 'hair.2' },
      rows: [
        '..wwwwwwwwwPp...',
        '..wwwwwwwwwPPp..',
        '..wwwwwwwwwPPPp.',
        '..wwwwwwwwwwwwp.',
        '..llllllllllnlp.',
        '..wwwwwwwwwwnwp.',
        '..lllllnnnnnnlp.',
        '..wwwwwnwwwwnwp.',
        '..lllllnllnnnlp.',
        '..wwwwwnwwnnnwp.',
        '..lllnnnllllllp.',
        '..wwnnnwwwwwwwp.',
        '..llnnllllllllp.',
        '..wwwwwwwwwwwwp.',
        '..wwwwwwwwwwwwp.',
        '..ppppppppppppp.'
      ]
    },
    /* a rowing oar: the blade, the shaft, the collar and the grip */
    oar: {
      pal: { a: 'slate.9', b: 'slate.8', c: 'slate.7', d: 'slate.6', S: 'slate.5', s: 'slate.3', w: 'slate.9', W: 'wood.3', D: 'wood.2' },
      rows: [
        '............aab.',
        '...........abbbc',
        '..........abbbc.',
        '.........abbcd..',
        '........abcd....',
        '.......Sbc......',
        '......Ss........',
        '.....Ss.........',
        '....Ss..........',
        '...ww...........',
        '..Ss............',
        '.WD.............',
        'WD..............',
        'D...............',
        '................',
        '................'
      ]
    },
    /* a puck: the top face lit at the back, the bright front rim, the gripped side */
    puck: {
      pal: { h: 'slate.5', l: 'slate.4', m: 'slate.3', r: 'slate.6', e: 'slate.2', E: 'slate.3', g: 'slate.1' },
      rows: [
        '................',
        '................',
        '................',
        '................',
        '....hhhhllll....',
        '..hhllllllllmm..',
        '.hllllllllllmmm.',
        '.hllllllllllmmm.',
        '.Errrrrrrrrrrrm.',
        '.EEeeeeeeeeeeeg.',
        '.EgegegegegegeE.',
        '..eeeeeeeeeeeg..',
        '....gggggggg....',
        '................',
        '................',
        '................'
      ]
    },
    /* a model rocket: flame nose and fins, a window, the exhaust */
    rocket: {
      pal: { w: 'slate.9', a: 'slate.8', b: 'slate.7', c: 'slate.6', r: 'flame.3', R: 'flame.2', E: 'flame.1', u: 'topic.rink.3', U: 'topic.rink.2', y: 'flame.4', Y: 'flame.5' },
      rows: [
        '..............rR',
        '............rrRR',
        '...........rRRRE',
        '..........wwaaE.',
        '.........wwuUab.',
        '........wwuUUbc.',
        '.......wwaUUbc..',
        '...rr.wwaaabc...',
        '...rRwwaaabc....',
        '....wwaaabc.....',
        '...wwaaabcR.....',
        '..rwaaabcRE.....',
        '..rRabbcRE......',
        '.yYRccc.E.......',
        'yYy.RE..........',
        'yy..............'
      ]
    },
    /* a medal on a ribbon, bronze, with a star struck in it */
    medal: {
      pal: { r: 'topic.rink.2', R: 'topic.rink.1', S: 'topic.rink.0', h: 'skin.3', l: 'skin.1', m: 'wood.4', d: 'wood.3', e: 'wood.2' },
      rows: [
        '..rRR......RSS..',
        '...rRR....RRS...',
        '....rRR..RSS....',
        '.....rRRRRS.....',
        '......RSSS......',
        '.....llllmm.....',
        '....lhllllmm....',
        '...lhmmhmmmmd...',
        '...lmmhhhmmmd...',
        '...lmhhhhhmmd...',
        '...lmmhhhmmmd...',
        '...lmmhmhmmdd...',
        '....mmmmmmdd....',
        '.....ddddde.....',
        '................',
        '................'
      ]
    },
    /* a robot's head: antenna, two lit eyes, a grille, side bolts */
    robot: {
      pal: { a: 'slate.9', b: 'slate.8', c: 'slate.7', d: 'slate.6', k: 'slate.2', u: 'topic.rink.3', U: 'topic.rink.2', r: 'flame.3', R: 'flame.2' },
      rows: [
        '.......rr.......',
        '.......rR.......',
        '........d.......',
        '...aaaabbbbbb...',
        '..abbbbbbbbbbc..',
        '..abkkkkkkkkbc..',
        'cdabkuUkkuUkbcdc',
        'cdabkUUkkUUkbcdc',
        'cdabkkkkkkkkbcdc',
        '..abkdkddkdkbc..',
        '..abkkkkkkkkbc..',
        '..bbbbbbbbbbcc..',
        '...cccccccccc...',
        '....dddddddd....',
        '................',
        '................'
      ]
    },
    /* a hockey skate: boot, tongue and laces, the holder and the steel */
    skate: {
      pal: { h: 'slate.5', l: 'slate.4', m: 'slate.3', d: 'slate.2', T: 'slate.5', w: 'slate.9', W: 'slate.7', a: 'slate.9', b: 'slate.8', c: 'slate.7', s: 'slate.9', S: 'slate.7' },
      rows: [
        '................',
        '..hhhh..........',
        '..hlllmT........',
        '..hlllWmT.......',
        '..hllllwm.......',
        '..hlllllWm......',
        '..hllllllwmm....',
        '..hlllllllWmmm..',
        '..hllllllllmmmd.',
        '..lmmmmmmmmmmmd.',
        '...ddddddddddd..',
        '...abbbbbbbbbc..',
        '....bc....bc....',
        '...abbbbbbbbbc..',
        '..sssssssssssS..',
        '................'
      ]
    }
  };

  const NAMES = ['mask', 'viola', 'note', 'pill', 'knee', 'bubble', 'maze', 'book', 'heart', 'snake',
    'chart', 'sheet', 'oar', 'puck', 'rocket', 'medal', 'robot', 'skate'];

  /* a palette role -> colour; never undefined */
  function pick(path) {
    const v = path.split('.').reduce((o, k) => (o == null ? o : o[k]), V6.PAL);
    if (typeof v === 'string' || typeof v === 'number') return v;
    const s = V6.PAL && V6.PAL.slate;
    return s ? s[Math.min(s.length - 1, 5)] : '#545665';
  }
  const cache = {}, urls = {};
  function get(name) {
    if (cache[name]) return cache[name];
    const d = DEF[name];
    if (!d) return null;
    const pal = {};
    for (const k in d.pal) pal[k] = pick(d.pal[k]);
    return (cache[name] = V6.sprite(d.rows, pal, { outline: V6.PAL.ink }));
  }
  function url(name, scale) {
    scale = Math.max(1, Math.round(scale || 1));
    const k = name + '@' + scale;
    if (urls[k] === undefined) { const s = get(name); urls[k] = s ? V6.toDataURL(s, scale) : ''; }
    return urls[k];
  }
  function draw(g, name, x, y, o) {
    const s = get(name);
    if (!s) return null;
    o = o || {};
    if (o.center) g.blit(s, Math.round(x) - (s.W >> 1), Math.round(y) - (s.H >> 1), o);
    else g.spr(s, x, y, o);
    return s;
  }
  V6.icons = { names: NAMES, get, url, draw, src: DEF };
})();
