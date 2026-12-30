// Miss Minutes, drawn by hand after the TemPad's own picture of her: mostly clock, short legs, big shoes, big gloves. A fan drawing of the character from Loki.
// The tube has three channels: red is its own colour, blue is white. s is the height; angles are measured from straight down, in radians.
import { mix, clamp } from './core.js';
const TAU = Math.PI * 2;
export const REST = { l: [.62, .10], r: [.62, .10], h: ['rest', 'rest'], lean: 0, hop: 0, eye: 1, lit: 1, mouth: 1, look: 0 }; // mouth: 1 is a closed smile, 2 an open one, below nought a frown
export function pose(name, t, still) { // still frames hold the clearest moment of each
  const w = still ? .5 : Math.sin(t * 9), b = still ? 0 : Math.sin(t * 2.4), blink = !still && (t % 3.7) < .12 ? .06 : 1, p = { ...REST, eye: blink, hop: Math.max(0, b) * .012 };
  if (name === 'sleep') return { ...p, l: [.30, .04], r: [.30, .04], eye: .04, lit: .22, mouth: .45, lean: -.05, hop: 0 };
  if (name === 'wave') return { ...p, r: [2.0, 2.65 + w * .34], h: ['rest', 'open'], mouth: 2, lean: .03 };
  if (name === 'point') return { ...p, l: [.8, .55], r: [1.95, 2.2 + b * .05], h: ['open', 'point'], look: 1, lean: .02 };
  if (name === 'shrug') return { ...p, l: [.42, 2.0], r: [.42, 2.0], h: ['open', 'open'], mouth: .2 };
  if (name === 'worry') return { ...p, l: [2.1, 3.0], r: [2.1, 3.0], h: ['open', 'open'], mouth: -1, lean: still ? 0 : Math.sin(t * 30) * .02 };
  if (name === 'cheer') return { ...p, l: [2.2, 2.6 - w * .1], r: [2.2, 2.6 + w * .1], h: ['open', 'open'], mouth: 2, hop: still ? 0 : Math.abs(Math.sin(t * 7)) * .07 };
  if (name === 'key') return { ...p, l: [2.05, 2.55], r: [1.15, .75], h: ['point', 'open'], hop: 0, eye: 1 }; // the way the wide key has her
  return p;
}
export const between = (a, b, k) => { const o = {}; for (const n in a) o[n] = n === 'h' ? (k > .5 ? b : a)[n] : Array.isArray(a[n]) ? a[n].map((v, i) => mix(v, b[n][i], k)) : mix(a[n], b[n], k); return o; };

const R = 34, CY = -59.5, DEEP = [0, 3, 6, 9]; // the clock: its radius and the height of its middle, in hundredths of her height
// One drawing for the tube and for the key. Every part is laid twice, first a little larger in ink, so parts that touch keep one clean outline.
export function figure(g, p, { body, boot = body, white, ink, line = 1.3, lashes = false, few = false, erase = false }) {
  g.lineCap = g.lineJoin = 'round'; const st = (q, w, c) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); q.forEach((v, i) => i ? g.lineTo(...v) : g.moveTo(...v)); g.stroke(); };
  const ov = (x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fillStyle = c; g.fill(); };
  const lay = (fn, fill) => { fn(ink, line); if (erase) g.globalCompositeOperation = 'destination-out'; fn(erase ? '#000' : fill, 0); g.globalCompositeOperation = 'source-over'; };
  const arms = [[-1, p.l, p.h[0]], [1, p.r, p.h[1]]].map(([d, [a, b], h]) => { const S = [d * (R - 4), CY + 4], E = [S[0] + d * Math.sin(a) * 13, S[1] + Math.cos(a) * 13], H = [E[0] + d * Math.sin(b) * 10, E[1] + Math.cos(b) * 10]; return { d, b, h, q: [S, E, H], H }; });
  lay((c, o) => { for (const d of [-1, 1]) st([[d * 9, CY + R - 6], [d * 9.6, -7]], 4.2 + o * 2, c); for (const m of arms) st(m.q, 3.8 + o * 2, c); }, body);
  for (const d of [-1, 1]) lay((c, o) => { ov(d * 13.6, -5.2, 10 + o, 5 + o, c, d * .10); ov(d * 9, -7.4, 4.6 + o, 4 + o, c); }, boot);
  // the clock and its marks: twelve, the four quarters heavy
  ov(0, CY, R, R, ink); if (erase) g.globalCompositeOperation = 'destination-out'; ov(0, CY, R - line * 1.35, R - line * 1.35, erase ? '#000' : body); g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 12; i++) { const deep = DEEP.includes(i); if (few && !deep) continue; const a = i / 12 * TAU, r0 = deep ? 23.5 : 26.4, r1 = 29.2; st([[Math.sin(a) * r0, CY - Math.cos(a) * r0], [Math.sin(a) * r1, CY - Math.cos(a) * r1]], few ? line : deep ? 2.7 : 1.3, ink); }
  // tall eyes that lean together, their pupils settled in the lower inner corner
  const open = clamp(p.eye), ey = CY - 6.5, k = p.look * 1.3, fine = few ? line : Math.max(1.5, line);
  for (const d of [-1, 1]) {
    g.save(); g.translate(d * 6.6, ey); g.rotate(-d * .15); if (open < .3) { g.lineWidth = 1.8; g.strokeStyle = ink; g.beginPath(); g.arc(0, 1, 5, .3, Math.PI - .3); g.stroke(); if (lashes) for (const q of [-.5, 0, .5]) st([[Math.sin(q) * 6, 1 + Math.cos(q) * 6], [Math.sin(q) * 8.4, 1 + Math.cos(q) * 8.4]], 1.1, ink); g.restore(); continue; }
    const h = 10.4 * open; if (lashes) for (const q of [.35, .9]) st([[d * Math.sin(q) * 5, -Math.cos(q) * h], [d * Math.sin(q) * 8.4, -Math.cos(q) * (h + 3.4)]], 1.2, ink); ov(0, 0, 5.4 + fine * .5, h + fine * .5, ink); if (erase) g.globalCompositeOperation = 'destination-out'; ov(0, 0, 5.4 - fine * .5, h - fine * .5, erase ? '#000' : white); g.globalCompositeOperation = 'source-over';
    g.beginPath(); g.ellipse(0, 0, 5.4, h, 0, 0, TAU); g.clip(); ov(-d * 1.5 + k, h * .52, 4.1, h * .68, ink); g.restore();
  }
  if (!few) ov(0, CY + 5.6, 1.5, 1.3, ink);
  // the mouth is one curved line with a tick at each cheek; for a wave it opens
  const m = p.mouth, o = clamp(m - 1), my = CY + 10.2, c = Math.min(1, m), hw = mix(7, 11.5, clamp(c)), dip = c * 10.5; g.beginPath(); g.moveTo(-hw, my - c); g.quadraticCurveTo(0, my - c + dip * (1 - o * .62), hw, my - c); if (o > .05) { g.bezierCurveTo(hw * .82, my + 6 + o * 6.5, -hw * .82, my + 6 + o * 6.5, -hw, my - c); g.closePath(); g.fillStyle = white; if (!erase) g.fill(); } g.lineWidth = few ? line : 2; g.strokeStyle = ink; g.stroke();
  if (c > .6 && !few) for (const d of [-1, 1]) st([[d * (hw + 1.5), my - 2.6], [d * (hw - 1.3), my + .5]], 1.6, ink);
  // gloves: an open hand, a pointing one, or one at ease
  for (const { d, b, h, H } of arms) {
    const th = b > 1.6 ? 1 : -1; g.save(); g.translate(...H); g.rotate(-d * b); g.scale(d * 1.22, 1.22); const F = { open: [[[-2.4, 7], [-6.2, 12.6]], [[0, 7], [-.5, 14.6]], [[2.4, 7], [5.2, 12.8]], [[th * 3, 4.6], [th * 8.6, 5.4]]], point: [[[th * -.8, 7], [th * -1.2, 16.4]], [[th * 2.6, 7], [th * 3, 9]], [[th * 3, 4.4], [th * 6.4, 7.2]]], rest: [[[-2.5, 7], [-2.9, 10.8]], [[0, 7], [0, 12]], [[2.5, 7], [2.9, 10.8]], [[th * 3, 4], [th * 5.4, 7.2]]] }[h];
    lay((c, o) => { ov(0, 5.6, 4.9 + o, 4.9 + o, c); for (const f of F) st(f, 3.7 + o * 2, c); st([[-3, .6], [3, .6]], 2.6 + o * 2, c); }, white); if (!few) { st([[-3, 2.6], [3, 2.6]], .9, ink); if (h === 'rest') for (const x of [-1.3, 1.3]) st([[x, 8.6], [x * 1.1, 11]], .9, ink); if (h === 'point') st([[th * 1.4, 8], [th * 3.8, 6.8]], .9, ink); } g.restore();
  }
}
export function minutes(a, x, y, s, p = REST, v = 1, wire = false) { // x is the middle, y is the floor
  const g = a.x, u = s / 100, L = clamp(p.lit * v), n = Math.round(255 * L), on = `rgb(${n},0,0)`; g.save(); g.translate(Math.round(x), y - p.hop * s); g.transform(u, 0, -p.lean * u, u, 0, 0);
  figure(g, p, wire ? { body: '#000', white: '#000', ink: on, line: 2 / u, few: true } : { body: `rgb(${Math.round(n * .66)},0,0)`, boot: `rgb(${Math.round(n * .9)},0,0)`, white: `rgb(0,0,${n})`, ink: '#000', lashes: true }); g.restore();
}
// Her face alone, for the corner of every page: set in whole pixels, black on a lit block
const FACE = ['', '', '', '............#', '............#', '..........................', '.........##...##', '........#..#.#..#', '.......#...#.#...#', '.......#...#.#...#', '.......#.###.###.#', '.......#.###.###.#', '..###..#####.#####..###', '.......#####.#####', '........###...###', '............#', '......#...........#', '.......#.........#', '........##.....##', '..........#####', '............#', '............#'];
export function face(a, x, y, w, h) { a.bar(x, y, w, h, .86); const x0 = x + Math.floor((w - 25) / 2), y0 = y + Math.floor((h - 24) / 2); FACE.forEach((r, j) => { for (let i = 0; i < 25; i++) if (r[i] === '#') a.bar(x0 + i, y0 + j, 1, 1, 0); }); for (let j = 0; j < 24; j++) for (let i = 0; i < 25; i++) { const d = Math.hypot(i - 12, j - 11.5); if (d < 12.3 && d > 10.3) a.bar(x0 + i, y0 + j, 1, 1, 0); } }
