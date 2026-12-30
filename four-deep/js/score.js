// The parts. One token is one step: a note, or "." for nothing. "|" is only there to read by.
// Both pieces are long out of copyright; these quartet versions are my own, for plucked strings.
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = n => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); if (!m) throw Error('note ' + n); return SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
const row = s => s.split(/\s+/).filter(x => x && x !== '|').map(n => n === '.' ? 0 : midi(n)), slow = (s, k) => row(s).flatMap(n => [n, ...Array(k - 1).fill(0)]), down = (r, k = 12) => r.map(n => n && n - k), chord = s => s.split(' ').map(n => SEMI[n[0]] + (n[1] === '#' ? 1 : 0));

// Canon in D: the first violin leads, the second follows eight beats behind, the viola eight behind that, over the cello's eight notes
const P = [slow('F#5 E5 D5 C#5 B4 A4 B4 C#5', 8), slow('D5 C#5 B4 A4 G4 F#4 G4 E4', 8), slow('D5 F#5 A5 G5 F#5 D5 F#5 E5 D5 B4 D5 A5 G5 B5 A5 G5', 4),
  slow('D5 C#5 D5 D4 C#4 A4 E4 F#4 D4 D5 C#5 B4 C#5 F#5 A5 B5 G5 F#5 E5 G5 F#5 E5 D5 C#5 B4 A4 G4 F#4 E4 G4 F#4 E4', 2),
  row('A5 . F#5 G5 A5 . F#5 G5 | A5 A4 B4 C#5 D5 E5 F#5 G5 | F#5 . D5 E5 F#5 . F#4 G4 | A4 B4 A4 G4 A4 F#4 G4 A4 | G4 . B4 A4 G4 . F#4 E4 | F#4 E4 D4 E4 F#4 G4 A4 B4 | G4 . B4 A4 B4 . C#5 D5 | A4 B4 C#5 D5 E5 F#5 G5 A5')], N = P.length, order = k => P.flatMap((_, s) => P[(s - k + N) % N]);
const canon = { id: 'canon', name: 'Canon in D', by: 'Johann Pachelbel', bill: ['Canon', 'in D'], step: .142, parts: [order(0), order(1), down(order(2)), P.flatMap(() => slow('D3 A2 B2 F#2 G2 D2 G2 A2', 8))], every: 8, chords: ['D F# A', 'A C# E', 'B D F#', 'F# A C#', 'G B D', 'D F# A', 'G B D', 'A C# E'].map(chord) };

// Eine kleine Nachtmusik: everyone together, then a tune over quick quavers
const top = row('G5 . . D5 G5 . . D5 | G5 D5 G5 B5 D6 . . . | C6 . . A5 C6 . . A5 | C6 A5 F#5 A5 D5 . . . | G5 . G5 . . B5 A5 G5 | G5 F#5 F#5 . . A5 C6 F#5 | A5 G5 G5 . . B5 A5 G5 | G5 F#5 F#5 . . A5 C6 F#5 | G5 . D5 . B4 . D5 . | G5 . B4 . G4 . . .');
const four = row('G5 . . D5 G5 . . D5 | G5 D5 G5 B5 D6 . . . | C6 . . A5 C6 . . A5 | C6 A5 F#5 A5 D5 . . .');
const night = { id: 'night', name: 'Eine kleine Nachtmusik', by: 'W. A. Mozart', bill: ['Eine', 'kleine', 'Nachtmusik'], step: .205, parts: [top, [...down(four), ...row('B4 G4 B4 G4 B4 G4 B4 G4 | C5 A4 C5 A4 C5 A4 C5 A4 | B4 G4 B4 G4 B4 G4 B4 G4 | C5 A4 C5 A4 C5 A4 C5 A4 | B4 . B4 . G4 . B4 . | B4 . G4 . D4 . . .')], [...down(four), ...row('D4 D4 D4 D4 D4 D4 D4 D4 | D4 D4 D4 D4 D4 D4 D4 D4 | D4 D4 D4 D4 D4 D4 D4 D4 | D4 D4 D4 D4 D4 D4 D4 D4 | D4 . G3 . D4 . G3 . | D4 . D4 . B3 . . .')], [...down(four, 24), ...row('G2 . . . G2 . . . | D3 . . . D3 . . . | G2 . . . G2 . . . | D3 . . . D3 . . . | G2 . . . G3 . . . | G2 . D3 . G2 . . .')]], every: 8, chords: ['G B D', 'G B D', 'D F# A', 'D F# A', 'G B D', 'D F# A', 'G B D', 'D F# A', 'G B D', 'G B D'].map(chord) };
export const PIECES = [canon, night];
for (const p of PIECES) { p.len = p.parts[0].length; p.parts.forEach((r, i) => { if (r.length !== p.len) throw Error(`${p.id}: part ${i + 1} has ${r.length} steps, not ${p.len}`); }); }
export const OPEN = [[55, 62, 69, 76], [55, 62, 69, 76], [48, 55, 62, 69], [36, 43, 50, 57]];
