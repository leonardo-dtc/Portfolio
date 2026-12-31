# The front page and its side sites

Written 2026-12-30, when the new front page moved into this repository. For Leonardo, and for whoever works here next.

## What moved

- The terminal edition went from the root to `v1/`, whole. Git records it as a move, so its history follows.
- The front page took its place: `index.html`, with everything else it needs in `motion/`.
- Five side sites came in as folders: `splash/`, `tempad/`, `attic/`, `music-box/`, `four-deep/`.
- `resume/` is new, and is one small redirect.
- `v2/` to `v5/` were not touched, by a single byte. `v6/` has been worked on since (below).

Old addresses still work: `/low-detail.html` goes to `v1/low-detail.html`, and the terminal edition's deep links, such as `/#research/genuvalens`, go to `v1/`.

## The pixel edition

`v6/` is what "My résumé" opens. It is the main record of what Leonardo does, and a part of this site: a signpost at the left end of its shore leads back to `../`, and its Variations box starts folded, so a visitor meets the pond first.

Its working notes (`BUILD.md`, `TEXT.md`, `CONTENT.md`, `REFERENCES.md`, `AUDIO-PLAN.md`, `KRILLION.md`, `notes/`, `dev/`), its scripts (`tools/v6-*`), and `private/` stay on Leonardo's computer. `v6/README.md` says so. `.gitignore` keeps `v6/private/`, `v6/TEXT.md`, and `v6/CONTENT.md` out of any commit.

The front page shows a picture of v6 (`motion/img/resume.jpg`, 1536 by 960) and describes it in `index.html`, under `case-resume`. If v6 changes its look, retake the picture: open `v6/?sky=night#home` in a window of that size. If it changes its name for things, change the words.

## Changing something

- **A new Three.js name.** Each 3D site ships a trimmed Three.js that holds only the parts its own code names as `T.Something`. After using a new one, run `node tools/three.mjs <folder>`; the top of that file says what to install.
- **A window on the front page.** Each side site has a small live scene in `motion/js/w-*.js`, and a still in `motion/img/w-*.jpg` for browsers without 3D. If a site changes its look, both should follow.
- **A new side site.** Add its folder, a door in `index.html`, a window in `motion/js/`, its name in `.github/workflows/pages.yml`, and its line in `tests/front/links.mjs`.

## Still open

- **DIVA.** The posters use no names, photographs or recordings of the players, because those are still placeholders in the quartet's own project. The music is played by the page, not recorded.
- **Attic.** Every sound is made in the page to resemble the old hardware. None is a recording from a game.
- **Not checked yet:** sound by ear, and a real phone. Everything was tested in headless Chromium with software graphics, so smoothness on real hardware is unmeasured.
- **`noindex`** is still on every page. Take it off when the site is meant to be found.
