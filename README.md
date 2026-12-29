# Let's Read! — a phonics game for children learning English

A free, offline-capable **self-study phonics game** for Japanese children learning English.
Press Start and follow Mikan at your own pace. Tap Mikan on the home screen for the next
lesson or review. During a new sound or tricky word, tap Mikan to hear it again.
Progress stays in this browser. There are no accounts or profiles.

Follow the [content completion plan](CONTENT_COMPLETION.md) for the self-study release.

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

`docs/COURSE_PLAN.md` is generated from `curriculum/src/course.mjs` (`node tools/build_course_doc.mjs`). It lists all 47 units. Units 39–46 teach words for meaning and longer books, and follow [A1_PLAN.md](A1_PLAN.md).

## Storybook Grove

Use Play to continue, コース for the course browser and ほんだな to reread books.
The four map stops open after Unit 1. For a quick preview use a spare browser at
`/?teacher` and enable Unlock all in the gear menu. The existing gamepad opens
the older practice activities.

In Lily Pad Hop, tap the lily pad with the sound you hear to reach the flower. In Blossom Dash, tap or
press Space to jump and choose the fruit with the sound you heard. In Duck Pond,
tap a pond or guide the flock from behind. In Dragon Lake, choose sounds in order to row.

See [Adventure implementation notes](docs/ADVENTURE.md) for renderer origins,
assessment changes, temporary audio and browser test instructions.
