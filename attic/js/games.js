// The shelf: what is on each monitor, how to play it, and the few facts on its card
import { Tetris } from './g-tetris.js'; import { Dino } from './g-dino.js'; import { Mines } from './g-mines.js'; import { Snake } from './g-snake.js'; import { Two } from './g-2048.js'; import { Breakout } from './g-breakout.js';
import { Invaders } from './g-invaders.js'; import { Asteroids } from './g-asteroids.js'; import { Pong } from './g-pong.js'; import { Maze } from './g-maze.js'; import { Frog } from './g-frog.js'; import { Chase } from './g-chase.js';
import { Frame, C } from './fb.js';

export const GAMES = [
  { id: 'tetris', quick: 1, name: 'Tetris', year: 1984, make: Tetris, tint: null, keys: ['Arrows move, up turns', 'Space drops'], touch: ['Slide to move, tap to turn', 'Flick down to drop'], also: ['blocks'], info: ['Alexey Pajitnov, Moscow. Written on an', 'Electronika 60 that had no graphics, so', 'the blocks were drawn with characters.'] },
  { id: 'dino', quick: 1, name: 'Dino', year: 2014, make: Dino, tint: 'white', keys: ['Space or up jumps', 'Down ducks'], touch: ['Tap to jump', 'Swipe down to duck'], also: ['trex', 'dinosaur', 'chrome', 'jumper'], info: ['Google Chrome design team: Sebastien', 'Gabriel, Alan Bettes and Edward Jung.', 'Hidden on Chrome\'s offline page.'] },
  { id: 'minesweeper', name: 'Minesweeper', year: 1990, make: Mines, tint: null, keys: ['Click digs, right click flags', 'Or arrows, Space and F'], touch: ['Tap digs, hold to flag'], also: ['mines', 'sweeper'], info: ['Curt Johnson and Robert Donner,', 'Microsoft. Came in the Windows', 'Entertainment Pack.'] },
  { id: 'snake', quick: 1, name: 'Snake', year: 1976, make: Snake, tint: 'green', keys: ['Arrows steer'], touch: ['Swipe to steer'], also: ['blockade', 'worm', 'nokia'], info: ['Goes back to Blockade, 1976, by', 'Gremlin.'] },
  { id: '2048', name: '2048', year: 2014, make: Two, tint: null, keys: ['Arrows slide the tiles'], touch: ['Swipe to slide the tiles'], also: ['tiles', 'threes'], info: ['Gabriele Cirulli built it in a weekend,', 'at 19.'] },
  { id: 'breakout', name: 'Breakout', year: 1976, make: Breakout, tint: null, keys: ['Mouse or arrows move', 'Click or Space serves'], touch: ['Slide a finger to move'], also: ['bricks', 'arkanoid'], info: ['Atari, from an idea by Nolan Bushnell', 'and Steve Bristow. Steve Wozniak built', 'the prototype.'] },
  { id: 'invaders', quick: 1, name: 'Invaders', year: 1978, make: Invaders, tint: null, keys: ['Arrows move', 'Space fires'], touch: ['Slide to move, hold to fire'], also: ['space', 'spaceinvaders', 'aliens'], info: ['Space Invaders, by Taito.'] },
  { id: 'asteroids', quick: 1, name: 'Asteroids', year: 1979, make: Asteroids, tint: 'white', keys: ['Left, right turn, up pushes', 'Space fires, down jumps away'], touch: ['Drag sideways turns, up pushes', 'Tap fires, drag down jumps away'], also: ['rocks', 'roids'], info: ['By Atari.'] },
  { id: 'pong', name: 'Pong', year: 1972, make: Pong, tint: 'amber', keys: ['Mouse or arrows move'], touch: ['Slide a finger to move'], also: ['tennis', 'paddle'], info: ['By Atari.'] },
  { id: 'maze', quick: 1, name: 'Maze', year: 1973, make: Maze, tint: 'green', keys: ['Arrows walk and turn', 'Find the door before the torch dies', 'Batteries refill the torch'], touch: ['Swipe and hold to walk or turn', 'Find the door before the torch dies'], also: ['mazewar', 'fps', 'labyrinth'], info: ['Steve Colley, Greg Thompson and Howard', 'Palmer, at NASA Ames. Often called the', 'first first-person shooter.'] },
  { id: 'frogger', quick: 1, name: 'Frogger', year: 1981, make: Frog, tint: null, keys: ['Arrows hop'], touch: ['Swipe to steer'], also: ['frog', 'road'], info: ['By Konami.'] },
  { id: 'pacman', name: 'Pac-Man', year: 1980, make: Chase, tint: null, keys: ['Arrows steer'], touch: ['Swipe to steer'], also: ['pac', 'puckman', 'ghosts'], info: ['By Namco.'] },
];

export const blank = () => ({ held: {}, hit: {}, p: { x: 160, y: 120, on: false, down: false, hit: false, tap: false, alt: false, moved: false } });
const none = () => { };

// One monitor's worth of game: someone's left it running, or you have taken over
export class Cab {
  constructor(def, store) { this.def = def; this.store = store; this.game_ = new Frame(); this.f = new Frame(); this.mode = 'demo'; this.acc = 0; this.t = 0; this.start('demo'); }
  start(mode, s = none) { this.mode = mode; this.g = new this.def.make({ s, demo: mode === 'demo' }); this.g.demo = mode === 'demo'; this.g.best = this.store.best(this.def.id); this.wait = 0; this.grace = 0; this.t = 0; this.fresh = false; this.held = mode === 'ready'; this.sfx = s; }
  // another go: straight back in, with half a second to get your hands ready where things move at once
  again(s = this.sfx) { this.start('play', s); this.grace = this.def.quick ? .5 : 0; }
  // takes one step of a sixtieth of a second; returns 'over' once when a game you were playing ends
  step(i, dt = 1 / 60) {
    this.t += dt; const g = this.g;
    if (this.mode === 'demo') { if (g.over) { if ((this.wait += dt) > 2.4) this.start('demo'); return; } const j = blank(); g.ai(j, dt); g.step(j, dt); return; }
    if (this.mode === 'ready') { if (Object.keys(i.hit).some(k => i.hit[k]) || i.p.tap || i.p.hit || i.p.alt) { this.mode = 'play'; if (this.def.id !== 'dino') i.hit.a = 0; } else return; }
    if (this.mode === 'play') { if (this.grace > 0) { this.grace -= dt; return; } g.step(i, dt); if (g.over) { this.mode = 'over'; this.wait = 0; this.fresh = g.score > g.best && g.score > 0; this.store.save(this.def.id, g.score); return 'over'; } return; }
    if (this.mode === 'over') { this.wait += dt; if (this.wait > .7 && (i.hit.a || i.hit.go || i.p.tap)) this.again(); }
  }
  banner(lines, y, bg = C.ink, on = true) { const f = this.f, w = Math.max(...lines.map(l => l[0].length)) * 8 + 24, h = lines.reduce((a, l) => a + (l[2] || 1) * 8 + 6, 0) + 12; f.round(160 - w / 2 - 2, y - 2, w + 4, h + 4, C.light, 5); f.round(160 - w / 2, y, w, h, bg, 4); let q = y + 9; for (const [s, c, k = 1] of lines) { f.mid(s, 160, q, c, k); q += k * 8 + 6; } }
  draw(touch, paused) {
    this.g.draw(this.game_); this.f.d.set(this.game_.d);
    // one notice at a time, and being paused comes first
    if (paused) this.banner([['Paused', C.light], ...(touch && this.def.touch || this.def.keys).map(l => [l, C.white]), [touch ? 'Tap to go on' : 'Press a key to go on', C.yellow], [touch ? 'Tap above the glass to leave' : 'Esc leaves, R restarts, M sound', C.light]], 92);
    else if (this.mode === 'ready') this.banner([...(touch && this.def.touch || this.def.keys).map(l => [l, C.white]), [touch ? 'Tap to start' : 'Press a key to start', (this.t * 2 | 0) & 1 ? C.yellow : C.orange], [touch ? 'Tap above the glass to leave' : 'Esc goes back to the terminal', C.light]], 86);
    else if (this.mode === 'over' && this.wait > .5) { const g = this.g, n = g.score; this.banner([[g.why || 'Game over', C.white, 1], [n + (this.fresh ? ', a new best' : n === 1 ? ' point' : ' points'), this.fresh ? C.yellow : C.light], ...(!this.fresh && g.best ? [['Best ' + g.best, C.light]] : []), [touch ? 'Tap to play again' : 'Space to play again', (this.wait * 2 | 0) & 1 ? C.yellow : C.orange]], 92); }
  }
}
