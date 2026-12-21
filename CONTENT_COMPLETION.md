# Read • From self-study prototype to content freeze

**Goal** A Japanese child can start without English reading skills, learn with Mikan, recover from mistakes, stop and return, and finish by reading unfamiliar decodable texts independently. No teacher, account or adult explanation should be required for ordinary play.

**Current work** Milestone 1 is in progress. Use this file as the checklist. The [course audit](docs/CONTENT_AUDIT.md) tracks structural coverage. [Overhaul notes](docs/OVERHAUL.md) describe earlier design decisions. Keep the app playable across all 39 units throughout.

## Working agreement

- Work in order unless a later issue blocks an earlier check. Keep fixes in the authored curriculum and regenerate the runtime files. Add a regression check for each class of defect.
- Mark a box only when its stated check passes. Record the evidence and remaining exceptions below. A passing validator cannot establish whether a child understands a lesson.
- Freeze words, dialogue, interactions and picture meanings before final recording or art. Use provisional audio and simple functional visuals until then. Keep Megane Hop intact and keep games optional.

## 1. Audit every unit

- [x] Generate a repeatable report for all units covering planned lessons, sounds, vocabulary, tricky words, reading passes, comprehension, dictation and audio references.
- [ ] Verify authored and shipped content agree. Identify orphaned or duplicated items, missing cues, misleading Japanese glosses and ambiguous answer choices.
- [ ] Resolve each of the 18 baseline warnings or document a specific teaching reason and test the alternative. Keep validation thresholds intact.
- [ ] Check every new skill gets an introduction, guided example, independent attempt and delayed review. Inspect generated activities as well as lesson definitions.

## 2. Make Mikan teach independently

- [ ] Inventory every activity, including placement, story modes and games. Give each a short Japanese explanation, a non-scored demonstration, guided try, independent try and replay.
- [ ] Add a consistent わからない action. Explain the chosen error, model a correction, then try a different example. Hints and corrected answers must never earn first-try credit.
- [ ] Test missing audio, repeated taps, three mistakes, no response and leaving during feedback for each interaction family. Script all spoken help now.

## 3. Adapt the next session

- [ ] Separate recognition, recall, blending, spelling, transfer and retention in learner evidence. Reproduce a learner who recognises a sound but cannot spell it.
- [ ] Combine due review, one weak skill, new material, optional play and reading into short visits. Use ten minutes as an initial budget. Resume safely after breaks.
- [ ] Test placement beyond picture matching. Simulate accurate, struggling, guessing and returning learners. Verify no permanent loops, premature passes or lost work.

## 4. Complete vocabulary and phonics

- [ ] Check pronunciation, example banks, distractors, vocabulary meaning and pictures at the point of first use. Give every picture-dependent question distinct, recognisable options.
- [ ] Map r/l, b/v, s/th, f/h, short and long vowels, final consonants, clusters, inserted vowels and syllable timing to actual lessons and correction scripts. Test new examples.
- [ ] Verify later spelling patterns, syllables and word parts get meaningful practice. Check the generated audio script against each sound sequence.

## 5. Finish the books

- [ ] Review all 135 books for natural language, decodability, plot, continuity and page-level illustration briefs. Track review by book ID.
- [ ] Expand beyond literal recall into order, cause, inference and evidence as appropriate. Aim for 350–450 usable questions, checking each against the text and plausible alternatives. Update selection and scoring to use the bank.
- [ ] Space rereads across sessions. Test that checks reflect the actual book and that illustrations cannot supply answers on their own. Avoid claiming to measure oral fluency from taps.

## 6. Integrate the four outings

- [ ] Megane Hop uses taught contrasts and keeps separate progress for the original game.
- [ ] Duck Pond teaches grouping by sound and explains wrong ponds. Hydrangea Dash gives enough listening and decision time at each speed. Peiron teaches word segmentation and retries missed spellings.
- [ ] For each game, verify first-run guidance, audio recovery, skip, difficulty, completion and return to the lesson. Document later-unit exclusions. Confirm learning with a fresh question outside the game.

## 7. Remove self-study dead ends

- [ ] Test first launch, separate profiles, help, hard questions, device sleep, offline restart, interrupted saving, updates and return after several weeks. Confirm recovery on a small touch device.
- [ ] Verify a learner can tell what comes next and why something is locked. Offer a route back to a worked example from every repeated failure.

## 8. Finish rewards and the end of the course

- [ ] Link books, stickers and Mikan accessories to understandable achievements. Keep breaks penalty-free.
- [ ] Complete Unit 38 in the browser. Provide graduation, a personal reading collection, voluntary rereading and ongoing weak-skill review after graduation.

## 9. Freeze scripts and asset requirements

- [ ] Export a deduplicated recording list with stable IDs, spoken text, pronunciation notes, language, context, file destinations and all aliases. Include Japanese coaching, games and feedback.
- [ ] Track placeholder, recorded, reviewed, revision needed and verified in app. Test import with disposable clips, including pauses and retakes. Preserve originals.
- [ ] Inventory every necessary picture, pose and animation by learning purpose, including acceptable temporary assets. No unexplained missing cue or illustration.

## 10. Release gate for polish

- [ ] Run the full test suite, regenerate the audit, test every activity family online and offline, and play a representative path through each stage. Record failing cases and close each blocker.
- [ ] Observe children using the app independently on two separate days. Check starting, asking for help, correcting a mistake, resuming and applying learning to an unseen example. Record anonymous findings.
- [ ] Tag the reviewed curriculum, scripts and asset list together. Any later script change reopens the affected recording and regression tests.

## 11. After freeze

- [ ] Record approved scripts and replace temporary visuals. Verify timing, intelligibility, artwork, device performance and offline packaging without changing the teaching sequence.

## Next work session

1. Fill the thin transfer banks for n, p, c, h, l, ck, j, y and z. Check for accidental real words, supply temporary audio and rerun the simulations.
2. Add one usable e_e example. Review the two-sentence final page in s38e for pacing and split it only with matching provisional audio.
3. Trace delayed practice across profiles. Inspect a first-time walkthrough for each of the 17 sampled activity types. Start with the first three units and log correction scripts for Mikan.

## Evidence log

**Milestone 1, pass 1** • Rebuilding from source reproduced the starting curriculum. After fixes, the audit found introductions for all declared new sounds and tricky words, and all three main reading passes for each book. It samples 2,764 questions across 17 activities. Run `npm run build:curriculum`, then `npm run audit`, then `npm test` from the repository root.

- Two early syllable prompts lacked audio keys. Lemon and astronaut replace monkey and dinosaur. The audit checks the entire syllable bank even when a sample does not draw every word.
- Filled 31 missing common-word glosses. Corrected verb *use* to final /z/ as in *Use your nose, Rex!* in s24d. Listen to draft27.mp3 before recording its replacement. Meanings and pronunciation still require editorial review.
- Seven words cannot form enough single-tile alternatives under the existing spelling rules. Use taught real words sharing a beginning or ending for air, ear, apple, uncle, ankle, eagle and action. The audit tests 20 generated sets per target. Keep all seven diagnostic warnings visible because these are easier contrasts.
- The 18 existing validator warnings remain. The generated report lists all 59 lessons that schedule at least three readings of one story. Rescheduling and question authoring remain open.


Baseline at dac5fa6 covered 39 units, 235 planned lessons, 1,928 word entries, 52 tricky words, 135 books and 220 dictation sentences. Validation reported 18 warnings. Final voice recording, cosmetic art, new games and classroom features are outside the current pass.
