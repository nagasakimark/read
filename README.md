# Let's Read! — a phonics game for children learning English

A free, static, offline-capable HTML5 **canvas game** that takes a child from zero
letter-sound knowledge to independent reading. Built for Japanese elementary EFL
learners (school Chromebooks, 1366×598 usable screen) and usable anywhere.

**The source of truth for what to teach, when, and why is [`docs/BLUEPRINT.md`](docs/BLUEPRINT.md).**
Research notes behind it are in `docs/research-notes/`. Build status against the
blueprint is tracked in [`docs/BUILD_LOG.md`](docs/BUILD_LOG.md).

Run locally: `npx serve .` (or any static server), open `index.html`.
No build step is needed to run; `npm run build:curriculum` regenerates
`curriculum/*.json` from `curriculum/src/`.

## Run it

```
npx serve .        # then open http://localhost:3000
npm test           # validator + guess-bot simulations
```

See `docs/BUILD_LOG.md` for status against the blueprint and `tools/recorder.html` to record real voices.

## Course plan

`docs/COURSE_PLAN.md` is generated from `curriculum/src/course.mjs` (`node tools/build_course_doc.mjs`). It lists all 39 units and which are authored.

## Nagasaki adventure

Use Play to continue, コース for the course browser and ほんだな to reread books.
The four map stops open after Unit 1. For a quick preview use a spare profile at
`/?teacher` and enable Unlock all in the gear menu. The existing gamepad opens
the older practice activities.

Megane Hop includes the original river and full game through the free-play pause menu. Hydrangea Dash uses tap or Space to take the upper path. Coast for the lower path. Tap several ducks to lead a flock.

See [Adventure implementation notes](docs/ADVENTURE.md) for renderer origins,
assessment changes, temporary audio and browser test instructions.
