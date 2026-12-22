# Read handover

Units 0–38 follow [the completion plan](CONTENT_COMPLETION.md). Letter names and Units 39–46 follow [the A1 plan](A1_PLAN.md), which holds its own checklist and evidence. The completion plan's 30 original top-level boxes are the source of truth. Twenty-seven are checked, closing Milestones 1 to 9 and the first box of Milestone 10. Indented evidence never increases the count.

## Product decisions to preserve

- A Japanese-speaking child should be able to use the app alone, including a child who cannot yet read English. Mikan the kitten shows what to do, helps after mistakes and gives the child another chance without adult intervention. Keep Japanese cues short and concrete. There are no profiles to choose. Each device follows one learner.
- Finish content and behavior before polish. The owner plans to record audio last. Keep provisional audio working. Simple coded backgrounds are preferred to detailed generated Nagasaki scenery. Preserve Mikan and the full Megane Hop implementation. Games are optional practice. Keep Peiron, Duck Pond as real herding, and a very fast Hydrangea Dash with loops and drops. Do not replace the games with tutorial screens.
- Preserve earned progress and the distinction between help and independent evidence. Never award first-try credit after a hint or correction. A model is free. A miss remains a miss. A new solo answer is scored separately. A retry must terminate even if the child asks for help again. Do not introduce future-unit material just to find a new example.
- Reading may run ahead of spelling (blueprint, mastery table). Mastered means reading is secure. Weak spelling is tracked and practised separately and does not block a unit.

## Work already in the branch

1. Milestones 1 and 2 closed at 74f25ed and 6de9188. See [course coverage](docs/CONTENT_AUDIT.md), [skill trace](docs/SKILL_AUDIT.md), [Mikan guidance](docs/MIKAN_GUIDANCE.md) and [the voice sheet](docs/MIKAN_LINES.md). Edit authored curriculum sources and regenerate runtime data. Never hand-edit an audit to make checks green.
2. **Evidence.** `strandOf` and `weakSkills` in src/learn/mastery.js derive six strands from each answer's activity. A new activity must be added to `STRAND_OF` or its answers belong to no strand. Attempts may carry `i` (says nothing about this sound) and `d` (first answer on a later day). Saves without them still load.
3. **Visits.** src/learn/visit.js decides when to pause and how to resume. The bookmark holds the whole plan, so a step type must stay serialisable. A changed or damaged plan starts the lesson again. `SECONDS` are estimates.
4. **Placement.** src/learn/placement.js confirms a band without pictures. `assumed` in mastery.js treats sounds from skipped units as known until an answer says otherwise.
5. **Words and voice.** Change a sound sequence or a sentence, then run `python tools/make_voice.py`. It makes only the changed clips. It needs the Piper LJSpeech model. Any new way of generating letters must pass through `isUnsafe` in src/learn/safety.js.
6. **Books.** Extra questions are in curriculum/src/questions.mjs. Run `node tools/test_books.mjs` to refresh docs/BOOK_REVIEW.md. Run `tools/subset_emoji.py` when a new picture is used.
7. **Games.** src/learn/outings.js chooses rounds and `noteGame` records what was missed.
8. **Sleep, saving and updates.** `eng.active` in src/game/engine.js counts time in use. src/game/store.js repairs records and survives lost storage. Clips live in their own cache, keyed by audio/sums.json. After changing any clip run `node tools/audio_sums.mjs`.
9. **Rewards.** Stickers, hats and graduation are in src/game/rewards.js. They are worked out from finished lessons, so never store them separately.
10. **Recording.** [docs/RECORDING.md](docs/RECORDING.md) explains the list, the recorder and the import. Run `node tools/recording_list.mjs` after changing a word, sentence or Mikan line, and `node tools/asset_list.mjs` after changing a picture.
11. **Screens.** Lessons share one board, `BOARD` and `drawBoard` in src/game/ui.js. Place prompts, tiles and answers from `BOARD.cx` so that they line up. Layouts fit 598 px. `view.top` and `view.bottom` give the extra height in full screen, which backgrounds must fill. After any visual change run `python3 tools/gallery.py OUTDIR 1366x598` and again with `1366x768`. It saves over 300 screens and reports buttons that overlap or leave the stage.
12. **Tracing.** src/game/letterpaths.js holds the strokes of all 52 letters and the logic that follows a finger. To change a stroke order or shape, edit only that table. src/game/trace.js draws it, both after a new letter in a lesson (two turns, 26 letters) and from もじを かく in town. Tracing never gives evidence for a sound, and the arrow opens after 25 seconds for a child who cannot do it.
13. **Recorder.** tools/recorder.html works from the live site. Its hints are in tools/recording_cues.mjs: a written cue for each sound, a rhyme for each made-up word and American notes for a British reader. A new made-up word without a rhyme stops the build until a hint is written.
14. **Units 39–46.** curriculum/src/topics.mjs holds everything for a topic: three word lists, nine sentences, six everyday questions and three books of 80–150 words. The build turns them into curriculum/topics.json, stories and sentences, and stops at any word a child has not been taught. A topic word is taught by meaning and scored under `voc:`. Two right answers of the last three make it known, and four in five words open the next unit. Regular endings of known words count as readable from Unit 39 (`FORMS_FROM`).
15. **Letter names.** `addNames` in src/learn/lessonplan.js adds four new names to each lesson from Unit 7. A child already past Unit 7 meets them in the next lessons. They never hold back a unit. The writing page has a second button for the name.
16. **Textbook words.** curriculum/src/picture_dictionary.json is a copy of the category lists in the Connections game. `node tools/textbook_coverage.mjs --missing` lists the entries a child still cannot read.
17. **The two arcade games.** Duck Pond (flock.js) and Hydrangea Dash (dash.js, dashtrack.js) were rebuilt on 22 December and share inkart.js. `tools/test_motion.mjs` plays hundreds of rounds without a screen and fails if a round cannot be finished, so run it after any change to speeds, forces, ponds or track pieces. See [Adventure](docs/ADVENTURE.md).

## Verification from the repository root

All passed on this submission with Node, Python Playwright and installed Chrome.

```sh
npm test
sh tools/smoke_all.sh
OFFLINE=1 python3 tools/route_smoke.py
OFFLINE=1 sh tools/smoke_all.sh help_smoke story_help_smoke game_return_smoke placement_smoke resume_smoke
```

The simulations check scheduling, scoring and termination. They do not establish that a child learns, that ten minutes suits a class, or that the time estimates are right. Do not claim that the product is ready for recording or release.

## Owner decisions, 22 December 2026

- Placement forgives one missed picture per level.
- Everyone has ten-minute visits, and profiles are gone.
- The owner is British and records in American English.
- Push nagasaki-adventure each time a milestone is finished.

## What is left

1. Watch children use the app alone on two separate days. Note whether they can start, ask for help, fix a mistake, come back the next day and read a word they have not seen. Write down what happened without names.
2. Have a fluent English speaker read the 159 books in docs/BOOK_REVIEW.md, and a Japanese speaker read docs/MIKAN_LINES.md and the Japanese in curriculum/src/topics.mjs.
3. Fix what those two steps find. Then tag the curriculum, scripts and asset list together. Record nothing before this tag, except the 53 letter sounds and 26 letter names, which do not depend on the scripts.
4. Record with tools/recorder.html, import the zip, listen in the app, and replace the pictures you want replaced.

## Publishing

Use nagasakimark/read branch nagasaki-adventure, which GitHub Pages serves at https://nagasakimark.github.io/read/ . Check git status and the branch first. A push is live for students. This submission changes sw.js from lre-v44 to lre-v45. Bump the worker cache version with subsequent runtime changes and include any new runtime assets. Verify the served sw.js and changed JavaScript directly with cache-busting query strings. An already open tab may still have an older worker. Do not clear saved progress to fix a stale build.
