'use strict';
/* v6 · palette.js: every colour the art may use.

   Built from the CodePen campfire (ground #545665, shadow #474a5a, ink #2c1d25,
   cloth #634b5c, flame #b73b60 to #f9807a; kept exactly) and extended into
   ramps in OKLCH with lightness rising monotonically and hue shifting as it
   goes: shadows toward violet, lights toward warm, and never through orange or
   yellow (warm hues stay between 345 and 25 degrees; nothing saturated between
   35 and 110). See REFERENCES.md, "Type and palette".

   Arrays run dark to light. Keep the keys and lengths stable: other parts
   index into them. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  V6.PAL = {
    ink: '#2c1d25',          // outlines and frames everywhere (the campfire's darkest colour)
    deep: '#170f15',         // panel outlines, the name's extrusion
    cream: '#ffe3dc',        // THE interaction colour: hover outlines, focus, selection (5.96:1 on #545665)
    white: '#f3e1e3',        // paper: reading text on ink (12.7:1)

    // ink-plum: hair, wood, cloth, panels, paper
    plum: ['#170f15', '#2c1d25', '#493441', '#634b5c', '#8a6b7c', '#b18f9d', '#d6b8c0', '#f3e1e3'],
    // slate: ground, snow, ice, stone
    slate: ['#0d0d19', '#202131', '#343748', '#474a5a', '#545665', '#6d788b', '#8e9faf', '#b5c8d1', '#cadae0', '#e0ecef'],
    // flame: the lantern and every warm light (core palest)
    flame: ['#7b1d4b', '#b73b60', '#dd516d', '#f9807a', '#fdb5b2', '#fee4e4'],
    flameDeep: '#43102c',
    cloth: ['#2c1d25', '#493441', '#634b5c', '#8a6b7c', '#b18f9d'],
    wood: ['#2f2129', '#4a3236', '#6a4446', '#8a5c58', '#a8766c'],
    skin: ['#94565c', '#c9876f', '#ebbb9b', '#f7e3cb'],
    hair: ['#2c1d25', '#3d2d40', '#493e57', '#5e5975'],

    // Groton Red, the school colour, for his jersey and goalie gear: #a6093d
    // (--groton-red in Groton School's own app colours, @groton/colors 0.4.4,
    // vars.css; white on it). Built into a ramp in OKLCH like the rest:
    // deep, shade, Groton Red, lit, highlight (H 357 to 19, L .30 to .67).
    groton: ['#530d2e', '#7d0336', '#a6093d', '#cb304e', '#e7626a'],

    // topic accents: deep, mid, light, pale
    topic: {
      rink: ['#1a395b', '#287099', '#56abca', '#a4dce8'],     // ice
      music: ['#3e2457', '#70459a', '#a678c7', '#dabae4'],    // violet
      research: ['#033e3b', '#0f796e', '#50b39b', '#ade2cc'], // teal
      build: ['#144322', '#357e3b', '#77b868', '#c2e3b1'],    // green
      shared: ['#591b38', '#a13763', '#dc718f', '#f7bbc5']    // rose
    },

    // dither ladders: neighbouring steps about 3 L apart, for skies
    ladder: {
      night: ['#070712', '#0c0c1d', '#121227', '#181932', '#1d1f3c', '#242746', '#2a2e50'],
      dusk: ['#171129', '#3b2146', '#66315c', '#9b4870', '#cc697b', '#e89898', '#f7cbc9'],
      day: ['#465d89', '#5680af', '#71a5ca', '#9cc9de', '#cde7ed', '#eef7f8']
    },

    // per time of day; sky runs top to horizon
    sky: {
      night: {
        sky: ['#0c0c1d', '#121227', '#181932', '#1d1f3c', '#242746'],
        ground: ['#343748', '#474a5a', '#545665', '#6d788b'],
        snow: ['#6d788b', '#8e9faf', '#b5c8d1'],
        ice: ['#474a5a', '#545665', '#6d788b'],
        tree: ['#0d0d19', '#170f15', '#202131', '#343748'],
        light: ['#634b5c', '#7a5a6a', '#8a6b7c', '#a8707e'],
        snowLight: ['#b18f9d', '#d6b8c0', '#f3e1e3'],
        star: ['#634b5c', '#8a6b7c', '#d6b8c0', '#f9807a'],
        text: '#f3e1e3', sub: '#d6b8c0'
      },
      dusk: {
        sky: ['#3b2146', '#66315c', '#9b4870', '#cc697b', '#e89898'],
        ground: ['#493441', '#634b5c', '#8a6b7c', '#b18f9d'],
        snow: ['#8a6b7c', '#b18f9d', '#d6b8c0'],
        ice: ['#634b5c', '#8a6b7c', '#b18f9d'],
        tree: ['#170f15', '#2c1d25', '#3b2146', '#493441'],
        light: ['#8a6b7c', '#a8707e', '#cc697b', '#e89898'],
        snowLight: ['#e89898', '#f7cbc9', '#fee4e4'],
        star: ['#9b4870', '#cc697b', '#f7cbc9', '#fee4e4'],
        text: '#f3e1e3', sub: '#f7cbc9'
      },
      day: {
        sky: ['#5680af', '#71a5ca', '#9cc9de', '#cde7ed', '#eef7f8'],
        ground: ['#6d788b', '#8e9faf', '#b5c8d1', '#e0ecef'],
        snow: ['#b5c8d1', '#e0ecef', '#eef7f8'],
        ice: ['#9cc9de', '#cde7ed', '#eef7f8'],
        tree: ['#0d2a24', '#144322', '#235a33', '#357e3b'],
        light: [],
        snowLight: [],
        star: [],
        text: '#2c1d25', sub: '#493441'
      }
    },

    // interface frames (9-slice): dark panel and paper page; keycap toggles
    ui: {
      panel: '#493441', outline: '#170f15', hiEdge: '#634b5c', loEdge: '#2c1d25',
      edge: '#634b5c', hi: '#ffe3dc', text: '#f3e1e3', sub: '#d6b8c0', em: '#f9807a',
      paper: '#f3e1e3', paperHi: '#fee4e4', paperLo: '#d6b8c0', paperText: '#2c1d25',
      key: { face: '#f9807a', rim: '#fee4e4', depth: '#b73b60', hover: '#fdb5b2', down: '#dd516d' }
    }
  };
  /** the colours for a sky: V6.skyPal() uses the current one */
  V6.skyPal = k => V6.PAL.sky[k || V6.sky] || V6.PAL.sky.night;
})();
