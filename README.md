# Leonardo Carvalho · Portfolio

The front page is a web designer's portfolio, made to move. Behind it sit five side sites, each built to try one idea, and the résumé, which has six editions. HTML, CSS and JavaScript, with no build step.

## Preview

```sh
python3 tools/serve.py 8778
```

Open <http://127.0.0.1:8778>. The preview server disables caching.

## What lives where

| Address | What it is |
| --- | --- |
| `/` | The front page: `index.html`, with its files in `motion/` |
| `/splash/` | Splash page. Six moments from fiction, inked live from 3D scenes. Fan-made, not affiliated with their owners |
| `/tempad/` | TemPad. A fan-made, working time-door remote. Not affiliated with Marvel or Disney |
| `/attic/` | Attic. Twelve old games rebuilt from scratch, run from a terminal |
| `/music-box/` | Music Box. A drum of blocks that plays a tune, or a name |
| `/four-deep/` | DIVA String Quartet. Four posters pasted over each other; tear one to hear its player |
| `/resume/` | Sends visitors to the résumé edition in use, now `v6/`. Change it in `resume/index.html` |
| `/v1/` to `/v6/` | The résumé editions: terminal, editorial, poster, dim room, glass, pixel. Each has its own README |
| `/low-detail.html` | Sends the old address on to `v1/low-detail.html` |

Two rules hold it together. The front page is the only place that links to the side sites; a side site never links to another, and has one quiet way home (`href="../"`). Every path is relative, so the same files work at the root of a domain and under `/Portfolio/`.

The [front page notes](docs/front-page.md) explain how the pieces fit, what to check after a change, and what is still open.

## Published

Every push to `main` publishes to GitHub Pages through `.github/workflows/pages.yml`. The address is `https://leonardo-carvalho.online/`, set in the repository under Settings, Pages (a `CNAME` file is ignored for this kind of publishing). Every path is relative, so the site also works under `https://leonardo-dtc.github.io/Portfolio/`. The workflow copies a fixed list of folders: a new site has to be added to that list or it will not go out. Sources, references, tools, tests and notes stay in the repository. Each page keeps its `noindex`, so search engines leave it alone for now.

## Checks

```sh
node tests/front/links.mjs                                  # every page opens, every door leads somewhere, every site leads home
node --test tests/v3/unit/*.mjs tests/v5/unit/*.mjs         # the editions' unit tests
```

The first needs Playwright and the preview running on port 8778.

## The résumé editions

The [decision matrix](docs/editions/decision-matrix.md) scores the five editions against each other, and the [foundation](docs/editions/foundation.md) records what each one does well, as the base for the final portfolio. The family's favourites, v3 and v5, are the finalists. [Round three](docs/editions/round-3.md) records what worked where, the design elements Leonardo named and how each finalist matches them, the open questions of taste, and a method for a desktop of "apps".
