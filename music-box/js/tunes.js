// Every tune is written one step at a time: a note name, or "." for nothing. "|" is only there to read by.
// All of these are out of copyright, or my own. The bass lines are plain arrangements of mine.
const rep = (s, n) => Array(n).fill(s).join(' ');
const broken = b => b.map(([a, c, d, e, f]) => rep(`${a} ${c} ${d} ${e} ${f} ${d} ${e} ${f}`, 2)).join(' ');
export const TUNES = [
  { id: 'elise', name: 'Für Elise', by: 'Beethoven', rate: 6.6, voice: 'box', ramp: ['#2347ff', '#8a5cff', '#ff5c39'], lines: [
    'E5 D#5 E5 B4 D5 C5 | A4 . . C4 E4 A4 | B4 . . E4 G#4 B4 | C5 . . E4 E5 D#5 | E5 D#5 E5 B4 D5 C5 | A4 . . C4 E4 A4 | B4 . . E4 C5 B4 | A4 . . B4 C5 D5 | E5 . . G4 F5 E5 | D5 . . F4 E5 D5 | C5 . . E4 D5 C5 | B4 . E4 E5 . E5 | E6 . . D#5 E5 . | . D#5 E5 D#5 E5 D#5',
    '. . . . . . | A2 E3 A3 . . . | E2 E3 G#3 . . . | A2 E3 A3 . . . | . . . . . . | A2 E3 A3 . . . | E2 E3 G#3 . . . | A2 E3 A3 . . . | C3 G3 C4 . . . | G2 G3 B3 . . . | A2 E3 A3 . . . | E2 E3 . . . . | . . . . . . | . . . . . .'] },
  { id: 'prelude', name: 'Prelude in C', by: 'Bach', rate: 6.4, voice: 'piano', ramp: ['#0a7c86', '#23b58f', '#a4d63a'], lines: [
    broken([['C4', 'E4', 'G4', 'C5', 'E5'], ['C4', 'D4', 'A4', 'D5', 'F5'], ['B3', 'D4', 'G4', 'D5', 'F5'], ['C4', 'E4', 'G4', 'C5', 'E5'], ['C4', 'E4', 'A4', 'E5', 'A5'], ['C4', 'D4', 'F#4', 'A4', 'D5'], ['B3', 'D4', 'G4', 'D5', 'G5'], ['B3', 'C4', 'E4', 'G4', 'C5']])] },
  { id: 'canon', name: 'Canon in D', by: 'Pachelbel', rate: 4.1, voice: 'box', ramp: ['#7a1fa2', '#e0418a', '#ffb23e'], lines: [
    'F#5 . . . E5 . . . D5 . . . C#5 . . . B4 . . . A4 . . . B4 . . . C#5 . . . | D5 . . . C#5 . . . B4 . . . A4 . . . G4 . . . F#4 . . . G4 . . . E4 . . . | D5 . F#5 . A5 . G5 . F#5 . D5 . F#5 . E5 . D5 . B4 . D5 . A5 . G5 . B5 . A5 . G5 .',
    '. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . | F#5 . . . E5 . . . D5 . . . C#5 . . . B4 . . . A4 . . . B4 . . . C#5 . . . | D4 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .',
    rep('D3 A3 D4 A3 A2 E3 A3 E3 B2 F#3 B3 F#3 F#2 C#3 F#3 C#3 G2 D3 G3 D3 D3 A3 D4 A3 G2 D3 G3 D3 A2 E3 A3 E3', 3)] },
  { id: 'gymnopedie', name: 'Gymnopédie No. 1', by: 'Satie', rate: 2.7, voice: 'piano', ramp: ['#2f4858', '#5f8aa6', '#f2a7a0'], lines: [
    rep('. . . . . .', 4) + ' . . F#5 . A5 . | G5 . F#5 . C#5 . | B4 . C#5 . D5 . | A4 . . . . . | F#4 . . . . . | . . . . . . | . . . . . . | . . . . . .',
    rep('G2 . . . . . D2 . . . . .', 6), rep('. . B3 . . . . . A3 . . .', 6), rep('. . D4 . . . . . C#4 . . .', 6), rep('. . F#4 . . . . . F#4 . . .', 6)] },
  { id: 'king', name: 'Mountain King', by: 'Grieg', rate: 5, faster: 1.7, voice: 'glass', ramp: ['#0f7a3d', '#8fbf1f', '#ff7a1a'], lines: [
    'A3 B3 C4 D4 E4 C4 E4 . | D#4 B3 D#4 . D4 A#3 D4 . | A3 B3 C4 D4 E4 C4 E4 A4 | G4 E4 C4 E4 G4 . . . | A4 B4 C5 D5 E5 C5 E5 . | D#5 B4 D#5 . D5 A#4 D5 . | A4 B4 C5 D5 E5 C5 E5 A5 | G5 E5 C5 E5 G5 . . .',
    rep('A2 . E3 . A2 . E3 . | A2 . D#3 . A2 . D3 . | A2 . E3 . A2 . E3 . | C3 . G3 . C3 . G3 .', 2)] },
  { id: 'korobeiniki', name: 'Korobeiniki', by: 'Russian folk song', rate: 5.6, voice: 'box', ramp: ['#d11f3a', '#ff7a45', '#ffd23f'], lines: [
    'E5 . B4 C5 D5 . C5 B4 | A4 . A4 C5 E5 . D5 C5 | B4 . . C5 D5 . E5 . | C5 . A4 . A4 . . . | . D5 . F5 A5 . G5 F5 | E5 . . C5 E5 . D5 C5 | B4 . B4 C5 D5 . E5 . | C5 . A4 . A4 . . .',
    'E3 . B3 . E3 . B3 . | A2 . E3 . A2 . E3 . | E3 . G#3 . E3 . B3 . | A2 . E3 . A2 . E3 . | D3 . A3 . D3 . A3 . | C3 . G3 . C3 . G3 . | E3 . G#3 . E3 . B3 . | A2 . E3 . A2 . . .'] },
  { id: 'joy', name: 'Ode to Joy', by: 'Beethoven', rate: 4.6, voice: 'glass', ramp: ['#1246c9', '#d6388f', '#ffc93d'], lines: [
    'E5 . E5 . F5 . G5 . | G5 . F5 . E5 . D5 . | C5 . C5 . D5 . E5 . | E5 . . D5 D5 . . . | E5 . E5 . F5 . G5 . | G5 . F5 . E5 . D5 . | C5 . C5 . D5 . E5 . | D5 . . C5 C5 . . . | D5 . D5 . E5 . C5 . | D5 . E5 F5 E5 . C5 . | D5 . E5 F5 E5 . D5 . | C5 . D5 . G4 . . . | E5 . E5 . F5 . G5 . | G5 . F5 . E5 . D5 . | C5 . C5 . D5 . E5 . | D5 . . C5 C5 . . .',
    'C3 . G3 . C4 . G3 . | G2 . D3 . G3 . D3 . | A2 . E3 . A3 . E3 . | G2 . D3 . G3 . . . | C3 . G3 . C4 . G3 . | G2 . D3 . G3 . D3 . | A2 . E3 . F2 . C3 . | G2 . D3 . C3 . . . | G2 . D3 . G3 . D3 . | G2 . D3 . C3 . G3 . | G2 . D3 . C3 . G3 . | A2 . E3 . G2 . D3 . | C3 . G3 . C4 . G3 . | G2 . D3 . G3 . D3 . | A2 . E3 . F2 . C3 . | G2 . D3 . C3 . . .'] },
  { id: 'daybreak', name: 'Daybreak', by: 'written for this box', rate: 2.5, voice: 'piano', ramp: ['#33469c', '#8d6bb0', '#ffb48f'], lines: [
    '. . . . Bb4 . . . C5 . . . . . F4 . | . . . . . . Eb5 . . . D5 . . . . . | . . G4 . . . . . Bb4 . . . C5 . . . | F5 . . . . . . . . . Eb5 . . . . . | . . . . G5 . . F5 . . . . C5 . . . | . . . . . . . . . . . . . . . .',
    'Eb3 . . Bb3 . . G4 . . . . . . . . . | C3 . . G3 . . Bb3 . . . . . . . . . | Ab2 . . Eb3 . . C4 . . . . . . . . . | F2 . . C3 . . Ab3 . . . . . . . . . | Ab2 . . Eb3 . . Bb3 . . . . . . . . . | Bb2 . . F3 . . C4 . . . Bb3 . . . . .'] },
  { id: 'yours', name: 'Your own', by: 'an empty drum', rate: 5, voice: 'box', ramp: ['#ff3d6e', '#7a5cff', '#12b5cb'], steps: 64, comb: [48, 50, 52, 55, 57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84], lines: [] },
  { id: 'name', name: 'A name', by: 'engraved', rate: 5, voice: 'box', ramp: ['#ff5c39', '#d6388f', '#3d5bff'], text: 'Leonardo', lines: [] }
];
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = n => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); if (!m) throw Error('note ' + n); return SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
// A real music box only has teeth for the notes it needs. So does each drum: its own notes, plus the rest of the scale between them
export function read(t) {
  const L = t.lines.map(s => s.split(/\s+/).filter(x => x && x !== '|')), steps = t.steps || L[0].length; L.forEach((l, i) => { if (l.length !== steps) throw Error(`${t.id} line ${i + 1}: ${l.length} steps, not ${steps}`); });
  const notes = L.flatMap(l => l.flatMap((n, y) => n === '.' ? [] : [[midi(n), y]])), used = new Set(notes.map(n => n[0])), lo = Math.min(...used), hi = Math.max(...used), pcs = new Set([...used].map(m => m % 12));
  let comb = t.comb || Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter(m => used.has(m) || m >= lo + 12 && pcs.has(m % 12)); const lane = new Map(comb.map((m, i) => [m, i]));
  return { comb, steps, notes: [...new Set(notes.map(([m, y]) => y * comb.length + lane.get(m)))] };
}
