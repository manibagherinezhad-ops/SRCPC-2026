# SRCPC 2026

The website of **SRCPC**, the programming contest of the Science and Research Branch (دانشگاه آزاد اسلامی، واحد علوم و تحقیقات). Contestants read the problems, submit code and follow the standings here, and the home page tells the story of one submission as a 3D scroll film.

**[Live demo](https://srcpc-2026.netlify.app)**

![Home page](docs/hero.jpg)

## سفر یک کد · The journey of a line of code

Scroll into the star on the home page and you follow one submission through the judge: into its isolated room, across 28 tests, to a wrong answer on test 17 caused by a single extra `=`, back to the editor, and on to Accepted. It ends with the people of the contest and the award ceremony.

![Test 17: wrong answer](docs/story.jpg)

- The story is real-time WebGL (Three.js), driven by scroll.
- Press <kbd>P</kbd> for presentation mode: one turn of the wheel, or one arrow key, plays to the next title and waits there.
- Without WebGL2, or with reduced motion turned on, visitors get the still home page.
- It switches off while a contest is running, so nothing heavy sits between a team and its problems.

## What the site does

- **Arena:** problem statements, a code editor with local drafts, and submissions in 7 languages (C++17, Python 3, Java 17, C#, JavaScript, Go, Rust).
- **Submissions:** each problem as a body in the team's sky, with its verdicts.
- **Standings:** teams on orbits by score, with a freeze before the end.
- **Management:** live contest view, first solves, and a comparison of submissions with AI reference answers.
- Persian and right to left throughout, with light and dark themes.

## Live demo and this repository

This repository holds the front end. Without a back end it runs as a **demo**: every page opens without signing in, management and the AI comparison included, on a made-up contest (`src/demo`). The teams, problems and code in it are invented, and everything that would save, grade, rejudge or export is switched off. The music player is left out, because the songs are not ours to publish.

The back end is a separate private project: Django and PostgreSQL, plus a judge that runs every submission in a disposable Docker container with no network, a read-only file system and limits on memory and processes. It is not published because it contains the contest's tests and the teams' data.

## Run it

Needs Node.js 22.13 or newer.

```bash
npm ci
npm run dev
```

Open <http://127.0.0.1:3000>. This is the demo. To use a real back end instead, set `API_INTERNAL_URL` (for example `http://127.0.0.1:3001`) before `npm run dev` or `npm run build`.

The YekanBakh and Morabba fonts are commercial and are not included, so a fresh clone shows a fallback font. `npm run build` also needs `YekanBakh-Regular.woff` and `YekanBakh-Black.woff` in `public/fonts`.

## Structure

```text
app/                 Next.js routes
src/contexts/        contest, submissions, standings, identity, integrity, administration
src/demo/            the made-up contest behind the demo
src/shared/          shared interface, music player, theme
src/shared/journey/  scroll, star portal and presentation mode
public/story/        the 3D story, as a built bundle
```

Built with Next.js 16, React 19 and Three.js.

## Credits and rights

Made by the IT team of باشگاه پژوهشگران جوان، واحد علوم و تحقیقات. Design and front-end development of this edition: [LeMani](https://github.com/manibagherinezhad-ops).

All rights reserved. The code, logo and photographs may not be reused without permission. Third-party packages keep their own licences.
