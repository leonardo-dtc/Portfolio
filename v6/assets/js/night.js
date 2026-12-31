'use strict';
/* v6 · night.js: Night Shift, the hidden game (rebuilt in round ten, grown in round eleven: notes/round-eleven/night.md).
   While the sky over the pond is night, one more line flickers at the foot of the
   laptop's menu (room-terminal.js). It leads here: one night in the cabin, midnight to
   six, with four of his own things trying to get in. You walk to the door, the window,
   and the fire by touching the edges of the picture, and hold what is there. What is
   behind you is on the tablet. Winning opens the custom night.

   There are two pictures of the same night: '3d' and 'pixel' (V6.state.night3, the row
   "Night Shift" in the Variations, ?shift= in the URL, and the game's own settings).

   This file is always there: the words, and the game's place among the games
   (games.js: hidden, and its way back leads to the laptop). The rest comes with
   V6.load('night'):
     sound-night.js      what it sounds like
     night-gl.js         the 3D engine
     night-figures-a.js  the Backup and the Case      night-figures-b.js  the Brace and the Resurfacer
     night-set.js        the 3D picture: the cabin, the land around it, his hands, the tablet
     night-px.js         the pixel picture; night-px-room.js its four paintings, night-px-cams.js the five cameras,
                         night-px-a.js and night-px-b.js the four figures. Only the picture that was chosen is fetched with the game;
                         the other one comes when somebody changes to it, or when the first one can't be had
     night-rules.js      the rules and the tutorial
     night-game.js       all of it together: V6.night.create(api) */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.games || !V6.games.define) return;
  const N = V6.night = V6.night || {};
  const W0 = N.words = {
    door: { title: 'Night Shift', when: '12:00 a.m. to 6:00 a.m.' },          // the line at the foot of the laptop's menu
    title: 'Night Shift',
    line: 'I need somebody in my cabin from midnight to 6 a.m. Four of my own things will come for you, and one of them comes without a sound.',
    warning: 'This game has loud sounds and sudden scares.',
    /* only when the site's sound is off and there are no visual cues, either */
    silent: 'The sound is off, and you need it to hear most of them coming. You can turn it on, or play with visual cues.', soundOn: 'Turn the sound on', cuesOn: 'Use visual cues',
    /* the controls, for a mouse */
    keys: [['Mouse', 'Move it to the left, right, or top edge to walk there'], ['Bottom edge', 'Back to the middle, and from there the tablet'], ['Shift', 'Hold it to use what\'s in front of you'], ['Ctrl', 'Hold it for the lantern']],
    keysOnce: [['Mouse', 'Move it to the left, right, or top edge to walk there'], ['Bottom edge', 'Back to the middle, and from there the tablet'], ['Shift', 'Use what\'s in front of you, and let go'], ['Ctrl', 'Lantern on and off']],
    touch: 'Tap the edges of the picture to walk. Hold your finger on things to use them, and on the lantern for light. The small bar above the clock is the tablet.',
    touchOnce: 'Tap the edges of the picture to walk, and tap things to use them. The small bar above the clock is the tablet.',
    start: 'Start', tutorial: 'Tutorial', how: 'How to play', custom: 'Custom night', settings: 'Settings', back: 'Back', again: 'Try again', more: 'Play again',
    menu: 'Main menu', resume: 'Resume', restart: 'Restart', skip: 'Skip', skipAll: 'Skip the tutorial', out: 'Leave', outLabel: 'Leave, back to the menu',
    /* how to play: the controls again, and then who comes where */
    howKeys: 'The mouse buttons work, too: the left one uses things, and the right one is the lantern. Without a mouse, the arrow keys walk, Shift or Space uses things, F is the lantern, and T is the tablet. The keys 1 to 5 change the camera.',
    howKeysOnce: 'The mouse buttons work, too: the left one uses things, and the right one is the lantern. One press takes hold, and the next one lets go. Without a mouse, the arrow keys walk, Shift or Space uses things, F is the lantern, and T is the tablet. The keys 1 to 5 change the camera.',
    howTablet: 'The tablet lasts 12 seconds and charges while it\'s down, and you can\'t walk with it up.',
    howTabletMouse: 'The tablet lasts 12 seconds and charges while it\'s down. If you move the mouse to an edge, you put it down and walk there.',
    howFour: [
      ['The Brace', 'It comes to the door without a sound, so look for it on the Path camera. When that camera finds it on the path, it stands still for a few seconds, and light through the door sends it home. When it\'s at the door, hold the door shut until you hear it walk away. Once it has waited there long enough, it comes in behind you when you go to the window or the fire.'],
      ['The Backup', 'It comes to the window, and it only moves when nobody looks. Watching it on the Pond camera stops it for a few seconds. The lantern sends it back while it\'s out on the snow. Once it\'s at the glass, keep the light off and hold the shutters closed until the pounding stops.'],
      ['The Resurfacer', 'It comes down the chimney when the flames are lower than the pale stone, so put logs on. You can see it on the Roof camera before it comes down. If you hear its engine in there, hold the bellows until it\'s gone.'],
      ['The Case', 'My viola case is on the table behind you, and only the Cabin camera shows it. Hold Wind on that camera to wind the metronome. If the ticking stops, the Case gets out and hides, and you can\'t put it back.',
        'My viola case is on the table behind you, and only the Cabin camera shows it. Use Wind on that camera to wind the metronome. If the ticking stops, the Case gets out and hides, and you can\'t put it back.']      // with "Press once"
    ],
    /* the settings: name, what it does */
    set: {
      cues: ['Visual cues', 'Marks at the edges show where a sound is coming from.'],
      easy: ['Longer warnings', 'You get more time when something is about to get in.'],
      press: ['Press once', 'You don\'t have to keep a key, a button, or a finger down.']
    },
    later: 'This counts from the next night on.',
    picture: 'Picture', pictures: { '3d': '3D', pixel: 'Pixel' },
    pictureLine: 'You can change it in the middle of a night, too.',
    no3d: 'This browser can\'t draw the 3D one, because that needs WebGL 2. The night is the same in both.',
    noPixel: 'The pixel one didn\'t load. Reload the page to try it again.', notCome: 'The other one didn\'t load. Check your connection and try again.',
    paused: 'Paused',
    best: 'Your longest night ended at {t}',
    offer: 'You can turn on longer warnings in the settings.',
    /* after a night */
    won: '6 a.m.', wonLine: 'None of the four got you.', wonLoose: 'The Case got out, but it didn\'t get to you before 6 a.m.',
    wonFirst: 'You can now set up nights of your own and choose how hard each of the four tries.',
    starred: 'You beat {n}. I hung a star for it on the beam over the fireplace.',
    customWon: 'You made it to 6 a.m.',
    /* what got you, and what stops it. {at}: where you stood */
    places: { door: 'the door', window: 'the window', fire: 'the fire', middle: 'the middle' },
    caught: {
      brace: {
        left: ['The Brace was waiting at the door, and it came in when you went to {at}.', 'You can\'t hear it coming, so check the Path camera before you walk. If it\'s at the door, hold the door shut until you hear it walk away.']
      },
      backup: {
        lit: ['The Backup was right at the glass when you lit it.', 'Use the lantern while it\'s still out on the snow. At the glass, keep the light off and hold the shutters closed.'],
        early: ['You let go of the shutters while the Backup was still there.', 'Hold them until the pounding stops.'],
        late: ['The Backup came through the window.', 'When it pounds on the glass, get to the window and hold the shutters closed.']
      },
      resurfacer: {
        early: ['You stopped the bellows while the Resurfacer was still in the chimney.', 'Keep them going until its engine is gone.'],
        late: ['The Resurfacer came down the chimney.', 'Keep the flames above the pale stone. If you hear its engine in there, hold the bellows.']
      },
      case: {
        loose: ['The metronome stopped, and the Case got out.', 'Wind the metronome on the Cabin camera before the ticking gets slow. If the Case does get out, find it on the cameras. It can\'t get you while you\'re looking at it.']
      }
    },
    /* the custom night */
    pick: 'Set how hard each one tries, from 0 to 20.',
    asleep: 'asleep', own: 'Your own night', less: 'Less', plus: 'More', beaten: 'beaten',
    alone: '{n} is at 20. Press Home alone again for a different one.',
    aloneBrace: 'The Brace is at 20, and the Resurfacer is at 5, so you have to leave the door sometimes. Press Home alone again for a different one.',
    nobody: 'All four of them are asleep. Turn one up to start.',
    /* for buttons nobody sees a word on */
    labels: { door: 'Walk to the door', window: 'Walk to the window', fire: 'Walk to the fire', middle: 'Back to the middle', tablet: 'Lift the tablet', lower: 'Put the tablet down', lantern: 'Lantern' },
    use: { door: 'Hold the door shut', shutters: 'Hold the shutters closed', log: 'Put a log on', bellows: 'Work the bellows', wind: 'Wind the metronome' },
    /* read out, not shown */
    say: { dead: 'The tablet is out of charge.', ready: 'The tablet works again.', loose: 'The metronome has stopped, and the Case is out.' },
    cant: 'This browser can\'t draw the 3D picture, and the pixel one didn\'t load. Reload the page to try again.'
  };
  /* the bar's score is the clock, in minutes after midnight: 204 is 3:24 a.m., -8 is 11:52 p.m. */
  const clock = n => { const m = ((Math.round(n) % 1440) + 1440) % 1440, h = Math.floor(m / 60); return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' a.m.' : ' p.m.'); };
  V6.games.define('night', {
    title: W0.title, order: 50, hidden: true, line: W0.line + ' ' + W0.warning, quiet: true, hush: true, mods: true,
    out: { go: { view: 'topics', topic: 'build' }, word: W0.out, label: W0.outLabel },
    keys: W0.keys, touch: {}, scoreLabel: '', format: clock,
    create: api => N.create(api)
  });
})();
