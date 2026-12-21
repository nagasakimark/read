# Read handover after Milestone 2

Start with [the completion plan](CONTENT_COMPLETION.md). Its 30 original top-level boxes are the source of truth. Seven are checked, four in Milestone 1 and three in Milestone 2. Indented evidence never increases the count. The owner asked to stop and submit here. No Milestone 3 implementation was made in this pass.

## Product decisions to preserve

- A Japanese-speaking child should be able to use the app alone, including a child who cannot yet read English. Mikan the kitten shows what to do, helps after mistakes and gives the child another chance without adult intervention. Keep Japanese cues short and concrete. Keep progress on the child's profile.
- Finish content and behavior before polish. The owner plans to record audio last. Keep provisional audio working. Simple coded backgrounds are preferred to detailed generated Nagasaki scenery. Preserve Mikan and the full Megane Hop implementation. Games are optional practice. Keep Peiron, Duck Pond and the fast jump-or-wait Hydrangea Dash. Do not replace the games with tutorial screens.
- Preserve earned progress and the distinction between help and independent evidence. Never award first-try credit after a hint or correction. A model is free. A miss remains a miss. A new solo answer is scored separately. A retry must terminate even if the child asks for help again. Do not introduce future-unit material just to find a new example.

## Work already in the branch

1. Milestone 1 closed at 74f25ed. See [course coverage](docs/CONTENT_AUDIT.md) and [skill trace](docs/SKILL_AUDIT.md). There are 39 units, 135 stories and 162 comprehension questions. The audit proves coverage, not comprehension quality. The literal-only questions and repetitive reading schedules remain later content work. Edit authored curriculum sources and regenerate runtime data. Never hand-edit an audit to make checks green.
2. edffb05 added targeted comparisons and bounded solo practice. Read src/game/coaching.js and LessonScene.runQuestions, askPlanned, ask, record and freshPractice in src/game/lesson.js. Keep separate handling for introductions, ordered word chains and dictation. Preserve placement and checkpoint restrictions. Story help links to evidence pages. Changing page order requires checking storyClue and the audio references.
3. This submission finishes the Milestone 2 interaction checklist. src/game/storybook.js uses profile seenActs keys book-1 through book-4. Each first cover models cat. Children can tap the word, read along, choose the cat or say it aloud. おてほん replays it. Opening the book skips the example. The timer and help count start outside the example. The read-along cover offers ひとりで よむ to suppress automatic narration while leaving the speaker available. Failed playback can be retried. Successful word or page help in modes 1 and 4 counts once per word position. An assisted fluency run cannot replace a personal best. No microphone or pronunciation judgment is involved.
4. LessonScene invalidates speech on exit, ignores repeated hidden help actions, guards delayed tile feedback and gently pulses available help after 15 seconds. See [Mikan guidance](docs/MIKAN_GUIDANCE.md) and [the voice sheet](docs/MIKAN_LINES.md). The 78 Japanese lines are written for future recording. They are not recorded or wired to new voice files. Keep visible instructions available without audio.

## Verification from the repository root

All commands below passed locally on this submission using Node and Python Playwright with installed Chrome. The browser scripts start their own local server. The RECOVERY switch changes the practice walkthrough, so run both variants.

```powershell
npm test
python tools/help_smoke.py
$env:RECOVERY='1'
try { python tools/help_smoke.py } finally { Remove-Item Env:RECOVERY }
python tools/story_help_smoke.py
python tools/placement_smoke.py
python tools/game_return_smoke.py
```

- npm test checks the curriculum, 231 skill paths, sequencing, cue coverage, reviews and learner simulations. The browser checks are separate. tools/recovery_smoke.py is the earlier picture comparison test.
- The failure tests simulate unavailable audio, repeated input, three wrong taps, paused input and leaving during feedback. On a two-choice question repeated rejected taps are ignored. Reading pages have no wrong-answer state. Quiz and picture choices supply that case. The game tests exercise the tutorials and return to the pending lesson. Full game learning transfer and interruption coverage still belong to Milestone 6.
- These checks use representative activities and synthetic inputs. They do not establish that a real child understands every cue, or verify device audio, touch ergonomics or every offline path. Keep those checks open. Do not claim that the product is ready for recording or release.

## Next authorized implementation session

Start at Milestone 3, first box. Existing subchecks for delayed reviews and picture placement are partial evidence only.

1. Trace question evidence and credits in src/learn/questions.js through LessonScene.record and Q.applyResult into src/learn/mastery.js. Inspect src/learn/lessonplan.js for how that evidence affects later selection. Read tools/test_review.mjs and tools/guessbot.mjs before changing thresholds.
2. Write a deterministic failing regression for one child who repeatedly recognizes a sound but cannot spell it. Use the same target and controlled timestamps. Assert that recognition remains strong, spelling stays weak and the next plan provides spelling practice. Include a helped completion and a later unassisted answer. Check that existing saved profiles without any new fields still load.
3. Separate recognition, recall, blending, spelling, transfer and delayed retention evidence where the trace shows conflation. Test all six before checking the first box. Then address the ten-minute mix and safe resumption, followed by placement beyond pictures and returning learners. Keep the tests for overdue reviews after 1, 7 and 28 days.
4. Update the plan and evidence log in the same commit as each completed criterion. Avoid changing the denominator or equating partial checks with milestone completion.

## Publishing

Use nagasakimark/read branch nagasaki-adventure. Check git status and the branch first. The public site is https://nagasakimark.github.io/read/ . This submission changes sw.js from lre-v34 to lre-v35. Bump the worker cache version with subsequent runtime changes and include any new runtime assets. Verify the served sw.js and changed JavaScript directly with cache-busting query strings. An already open tab may still have an older worker. Do not clear saved profiles to fix a stale build.
