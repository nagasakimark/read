# Read • From self-study prototype to content freeze

The course now goes on to Unit 46. That work has its own list, [A1_PLAN.md](A1_PLAN.md). The counts below describe Units 0–38.

**Goal** A Japanese child can start without English reading skills, learn with Mikan, recover from mistakes, stop and return, and finish by reading unfamiliar decodable texts independently. No teacher, account or adult explanation should be required for ordinary play.

**Milestones 1 to 9 complete · 27 of 30 original criteria checked.** The 30 top-level checkboxes are unchanged. Indented steps show the evidence behind each criterion. This count is not a percentage of the app.

**Audit results** The [course report](docs/CONTENT_AUDIT.md) covers all 39 units. The [skill trace](docs/SKILL_AUDIT.md) lists the model, independent opportunity and later review for each target. The [Mikan inventory](docs/MIKAN_GUIDANCE.md) and [overhaul notes](docs/OVERHAUL.md) track related work.

**What is left** Three boxes, and all of them need people: watching children use the app on two days, freezing the scripts after that, and recording. Letter sounds g, th, w and the schwa are still synthetic, so record the 53 letter sounds first.

## Working agreement

- Work in order unless a later issue blocks an earlier check. Keep fixes in the authored curriculum and regenerate the runtime files. Add a regression check for each class of defect.
- Mark a box only when its stated check passes. Record the evidence and remaining exceptions below. A passing validator cannot establish whether a child understands a lesson.
- Freeze words, dialogue, interactions and picture meanings before final recording or art. Use provisional audio and simple functional visuals until then. Keep Megane Hop intact and keep games optional.

## 1. Audit every unit

- [x] Generate a repeatable report for all units covering planned lessons, sounds, vocabulary, tricky words, reading passes, comprehension, dictation and audio references.
- [x] Verify authored and shipped content agree. Identify orphaned or duplicated items, missing cues, misleading Japanese glosses and ambiguous answer choices.
  - [x] Rebuilt and compared all ten authored and shipped JSON files at 0ba2369.
  - [x] Checked duplicate IDs across units, lessons, sounds, words, tricky words and stories, plus referenced audio files in `tools/content_audit.mjs`.
  - [x] Check unreachable and repeated content, missing learning cues, gloss meanings and ambiguous choices by ID.
- [x] Resolve each of the 18 baseline warnings or document a specific teaching reason and test the alternative. Keep validation thresholds intact.
- [x] Check every new skill gets an introduction, guided example, independent attempt and delayed review. Inspect generated activities as well as lesson definitions.
  - [x] Exercised 137 introduction blocks and 148 targets in `tools/test_coaching.mjs`. Checked retrieval at release for all 52 tricky words in `tools/test_review.mjs`.
  - [x] Trace the entire sequence for every skill through delayed independent use.

## 2. Make Mikan teach independently

- [x] Inventory every activity, including placement, story modes and games. Give each a short Japanese explanation, a non-scored demonstration, guided try, independent try and replay.
  - [x] Inventory 17 question families, placement, four reading modes and four games in the Mikan guide.
  - [x] Exercise unscored practice, placement and game demonstrations in Chrome.
  - [x] Verify every interaction has the full sequence, including guided and solo use in story modes.
- [x] Add a consistent わからない action. Explain the chosen error, model a correction, then try a different example. Hints and corrected answers must never earn first-try credit.
  - [x] Verify requested help in all 17 practice families and link all 162 comprehension questions to evidence passages.
  - [x] Check fresh dictation and ordered chain follow-ups, and protect first-try scoring.
  - [x] Check error-specific explanations and fresh examples for remaining activities, including exhausted queues.
- [x] Test missing audio, repeated taps, three mistakes, no response and leaving during feedback for each interaction family. Script all spoken help now.
  - [x] Test missing sound and retry in introductions, repeated placement confirmation and interrupted page narration.
  - [x] Cover the five failure scenarios across all families and finish spoken scripts.

## 3. Adapt the next session

- [x] Separate recognition, recall, blending, spelling, transfer and retention in learner evidence. Reproduce a learner who recognises a sound but cannot spell it.
  - [x] Test each strand weak on its own, helped completions, a later solo answer and saves without the new fields in `tools/test_evidence.mjs`.
  - [x] Play the weak-spelling block with real taps in `tools/evidence_smoke.py`.
- [x] Combine due review, one weak skill, new material, optional play and reading into short visits. Use ten minutes as an initial budget. Resume safely after breaks.
  - [x] Protect overdue review in crowded warm-ups and test delays of 1, 7 and 28 days.
  - [x] Verify the full ten-minute session mix and safe resumption across breaks in `tools/test_visits.mjs` and `tools/visit_smoke.py`.
- [x] Test placement beyond picture matching. Simulate accurate, struggling, guessing and returning learners. Verify no permanent loops, premature passes or lost work.
  - [x] Test all ten picture placement outcomes and simulate accurate, struggling and guessing learners.
  - [x] Add placement beyond pictures and test returning learners over longer gaps in `tools/test_placement.mjs` and `tools/placement_smoke.py`.

## 4. Complete vocabulary and phonics

- [x] Check pronunciation, example banks, distractors, vocabulary meaning and pictures at the point of first use. Give every picture-dependent question distinct, recognisable options.
- [x] Map r/l, b/v, s/th, f/h, short and long vowels, final consonants, clusters, inserted vowels and syllable timing to actual lessons and correction scripts. Test new examples.
- [x] Verify later spelling patterns, syllables and word parts get meaningful practice. Check the generated audio script against each sound sequence.

## 5. Finish the books

- [x] Review all 135 books for natural language, decodability, plot, continuity and page-level illustration briefs. Track review by book ID.
- [x] Expand beyond literal recall into order, cause, inference and evidence as appropriate. Aim for 350–450 usable questions, checking each against the text and plausible alternatives. Update selection and scoring to use the bank.
  - [x] Link existing questions to replayable passages and exclude guided answers from first-try credit.
  - [x] Author and review nonliteral questions, then update selection and scoring. The bank now has 440 questions, 162 of them literal.
- [x] Space rereads across sessions. Test that checks reflect the actual book and that illustrations cannot supply answers on their own. Avoid claiming to measure oral fluency from taps.

## 6. Integrate the four outings

- [x] Megane Hop uses taught contrasts and keeps separate progress for the original game.
- [x] Duck Pond teaches grouping by sound and explains wrong ponds. Hydrangea Dash gives enough listening and decision time at each speed. Peiron teaches word segmentation and retries missed spellings.
  - [x] Model jumping and waiting in Dash and a whole word in Peiron. Verify a missed stroke queues the word without revealing later letters.
  - [x] Verify group feedback in Duck Pond, decision time at each speed and later retrieval of missed words.
- [x] For each game, verify first-run guidance, audio recovery, skip, difficulty, completion and return to the lesson. Document later-unit exclusions. Confirm learning with a fresh question outside the game.
  - [x] Walk through four game tutorials and completions. Test lesson return and document excluded sounds in the Mikan guide.
  - [x] Verify audio recovery, difficulty, skip and fresh transfer for each game.

## 7. Remove self-study dead ends

- [x] Test first launch, separate profiles, help, hard questions, device sleep, offline restart, interrupted saving, updates and return after several weeks. Confirm recovery on a small touch device.
  - [x] Exercise initial launch, profile switching, interrupted placement and an offline reload after a simulated cache upgrade.
  - [x] Test device sleep, interrupted saves, longer absences and recovery on a small touch device.
- [x] Verify a learner can tell what comes next and why something is locked. Offer a route back to a worked example from every repeated failure.

## 8. Finish rewards and the end of the course

- [x] Link books, stickers and Mikan accessories to understandable achievements. Keep breaks penalty-free.
- [x] Complete Unit 38 in the browser. Provide graduation, a personal reading collection, voluntary rereading and ongoing weak-skill review after graduation.

## 9. Freeze scripts and asset requirements

- [x] Export a deduplicated recording list with stable IDs, spoken text, pronunciation notes, language, context, file destinations and all aliases. Include Japanese coaching, games and feedback.
- [x] Track placeholder, recorded, reviewed, revision needed and verified in app. Test import with disposable clips, including pauses and retakes. Preserve originals.
- [x] Inventory every necessary picture, pose and animation by learning purpose, including acceptable temporary assets. No unexplained missing cue or illustration.

## 10. Release gate for polish

- [x] Run the full test suite, regenerate the audit, test every activity family online and offline, and play a representative path through each stage. Record failing cases and close each blocker.
  - [x] Run the automated suite and check the generated course report for drift at 0ba2369.
  - [x] Repeat at release with all online and offline routes, representative stage runs and blocker closure.
- [ ] Observe children using the app independently on two separate days. Check starting, asking for help, correcting a mistake, resuming and applying learning to an unseen example. Record anonymous findings.
- [ ] Tag the reviewed curriculum, scripts and asset list together. Any later script change reopens the affected recording and regression tests.

## 11. After freeze

- [ ] Record approved scripts and replace temporary visuals. Verify timing, intelligibility, artwork, device performance and offline packaging without changing the teaching sequence.

## Next work session

Read [HANDOVER.md](HANDOVER.md) before making changes. The next step is watching children, Milestone 10, second box.

## Evidence log

### Tracing and the recorder, 22 December

- A child writes each new letter twice with a finger, after hearing its sound. All 52 letters can be practised from town. `tools/test_tracing.mjs` writes every letter neatly, untidily and fast. `tools/trace_smoke.py` does it in Chrome with a mouse and with touch at three sizes. It is never scored.
- The recorder shows one item at a time and moves on when the speaker stops. `tools/recorder_smoke.py` records with a pretend microphone, listens back, saves one file and imports it into a copy.
- **Writing the hints found two content faults**, now fixed. Four made-up words (dation, plation, vation, zation) were taught with a short a, although station and nation have a long one. “They read the plan” was in the past but was spoken as “reed”, so it is now “They looked at the plan.”
- Stroke order follows common classroom practice and has not been checked against New Horizon.

### Visual pass, 22 December

- Every screen was photographed before and after, at 1366×598 and 1366×768. The gallery finds no overlapping or cut-off buttons in 100 screens. The last row of tricky words used to be cut off and locked game text ran out of its card.
- Same or different is now two ducks who each say a word. The answers show a matching pair and a mixed pair, with no red or green, so neither answer looks wrong. Answers in one question share one text size.
- Full screen uses the whole height. The visual pass changed no lesson content, questions or scoring.

### Milestone 10: release checks, 22 December

- The full Node suite and 14 Chrome walkthroughs pass. The route check plays whole units from every stage (0, 1, 8, 13, 19, 25, 34 and 38) through the real buttons at 92% accuracy. It ran online and again with the server switched off. It met 18 activity types.
- The help, book, game, placement and resume walkthroughs also pass offline.
- **An update could wait for a long download to finish.** The download now stops for it and continues afterwards.
- Under the test tool, a load during an update sometimes stalled and worked when the tab was opened again. Plain Chrome did not stall in 20 loads across five version changes.
- All of this is automated and used one computer. **No real Chromebook, school network or child has been part of it.** The freeze tag waits for the children's sessions, because their findings may change the scripts.

### Milestone 9: scripts and assets

- [Recording list](docs/RECORDING.md): 3,328 recordings cover all 5,260 clip names. Words that sound the same share one recording, as do letters with the same sound. It includes 237 Japanese lines: Mikan's cues, contrast tips and tricky word notes.
- The test imports disposable clips into a copy of the project. It checks trimmed ends, a pause kept inside a line, a better second take, one clip filling several files, a refused silent take, undo, and a script that changed after recording.
- **The test found two faults**, now fixed: importing a Japanese line broke the list, and undo after a second import brought back the first take instead of the placeholder.
- Japanese cues are text only until recorded. The app plays them as soon as the files exist.
- [Pictures, poses and animation](docs/ASSETS.md): 554 word pictures, 589 book pages, ten mouth shapes. None is missing. Sixteen book pages are painted. The rest use Noto Emoji.

### Milestone 8: rewards and the end of the course

- One lesson gives one sticker, a picture of a word from that unit. The album is worked out from finished lessons. Stickers used to be random and ran out after 72. Older stickers are kept on their own page.
- Hats open after Units 1, 4, 7, 10, 16, 22, 31 and 38. Before, all seven were won by Unit 7. Hats already won stay.
- The run of days in a row is gone. The count of days practised only goes up.
- The shelf marks books read alone. A child can choose to read alone or with Mikan. Neither is scored.
- Chrome played Unit 38 to its end, then graduation, review and a chosen book. Review continues while sounds are fading or a skill is weak, with a different book each time.

### Milestone 7: self-study dead ends

- **Sleep** The visit clock counts only time in use. Ten minutes with the lid closed used to end a lesson. After half an hour away the app returns to town and the lesson waits.
- **Saving** A dropped database connection is reopened. If storage fails, the copy is kept elsewhere and taken back later. A record that cannot be read is never overwritten. An older tab takes up newer progress.
- **Offline** The next lessons download first, so a child who loses the network after 690 of 3,630 clips can restart and finish a lesson with sound. This also fixes the offline test that used to time out.
- **Updates** Clips have their own store. An update used to download all 24 MB again. Now only changed clips are fetched.
- **Missing sound** After two failed tries a question can be passed without a score.
- **What is next, and why** A locked unit or game names the unit that opens it. Practice shows its reason, such as a sound or a book still needed. 1,218 closed units were checked.
- **Repeated failure** Two misses in a row bring a worked example and then a solo turn, once per activity. After a hard visit the same activities open with an example next time.
- **Small screens** A near miss counts for the closest button. Held upright, the app asks to be turned.
- Sleep, storage failure and the phone were simulated in Chrome. **They have not been tried on a real Chromebook or phone.**

### Milestone 6: the four outings

- `tools/test_games.mjs` and `tools/game_return_smoke.py` cover the four games. Every excluded sound is listed with its reason in the [Mikan guide](docs/MIKAN_GUIDANCE.md).
- Megane Hop now offers taught sounds that are easily confused, starting with the ones this child mixes up. Its own progress stays under its own save key. The only change to its files is a two-line hook that reports a missed round.
- Duck Pond says which sound the duck has and which sound the pond has. Dash gives 2.9, 2.0 or 1.5 seconds to decide after the sound ends, starts at a speed that suits the child, and remembers it. Peiron never offers words with doubled letters, because its oars are one sound each.
- A sound missed in any game leads the next warm-up. After a game inside a lesson, Mikan asks one fresh question outside it. A lost sound and an early exit were played in all four games.

### Milestone 5: books and questions

- [Book review](docs/BOOK_REVIEW.md) lists all 135 books by ID with page text, picture brief and questions. Twenty-five were rewritten because pages did not belong together or the English was not natural. **A native speaker who teaches these children should read them before recording.**
- The bank has 440 questions: 162 recall, 105 order, 79 inference, 46 cause, 32 "which sentence tells you" and 16 feeling. Each reading asks up to three of different kinds. Later readings prefer ones not yet asked. Every answer points at a page, and `tools/test_books.mjs` checks that.
- Sentence questions have no pictures, so pictures cannot answer them. No reading speed is claimed from taps.
- No lesson reads one book more than twice. Before, 59 lessons did.

### Milestone 4: vocabulary and phonics

- **Fixed wrong answers that could be rude words.** Swapping one letter could make a swear word or a slur. This was live. `src/learn/safety.js` now filters every generated card, word chain, joined part and split piece. `tools/test_safety.mjs` tries 2.37 million swaps, 8,388 chain links and 26,000 questions.
- Some word chains had one choice, because nearby letters were filtered out after picking. Each now has at least two.
- Sound sequences were compared with the CMU dictionary. Eighteen were wrong, including phone, echo, played, ankle and puppies. About forty made-up words were real words or sounded like one. `lead` was one of them.
- **The provisional voice was British.** It dropped the r in car, bird and her, which contradicts the lessons. About 3,100 words and sentences were made again in American English. `audio_src/voice.json` records the sounds each clip was made from.
- A speech recogniser listened to 1,063 of the sentences and marked 234 as unlike the text. Most are its own mistakes on short sentences, but short a often reads as e. Listen for that when recording. Letter sounds g, th, w and the schwa are still eSpeak.
- Every picture is now drawn from a bundled Noto Emoji subset, so all devices show the same one. Six misleading pictures were removed. 40,750 picture questions have distinct pictures and distinct meanings.
- [Contrasts](docs/CONTRASTS.md) maps r/l, b/v, s/th, f/h, vowel length, final consonants, clusters, inserted vowels and beats to units and scripts. There are 45 listening packs, up from 26. Clapping beats returns from Unit 8.
- Spelling patterns from earlier units now return in later lessons, and `tools/test_patterns.mjs` checks each one.

### Placement, visits and profiles, 22 December

- The owner does not want profiles. The app opens the most recently played record. Other records on the device are kept, not deleted.
- Placement forgives one missed picture per level. A simulated Unit 18 reader who is right 93% of the time now starts at 17.2 on average, previously 10. Guessing still starts at Unit 0.
- Everyone has ten-minute visits. Simulated visits have a median of 9.4 minutes, with 9% over eleven, because books now ask more questions.

### Placement and returning learners

- Placement still climbs with pictures. The highest band is then confirmed with up to four questions without pictures: made-up words and one spelling, after an unscored spelling example. Three right confirm it. Two misses try a lower band, in growing steps. Placement asks at most 43 questions.
- In 300 simulated runs, guessing averaged a start at Unit 0. A child who knows every picture word but no letter sounds averaged Unit 5.4, previously 32. Weak spelling alone did not lower a reader. Exact readers of every band were placed directly after it.
- **Still too cautious for real readers.** A simulated Unit 18 reader who is right 93% of the time starts at Unit 10 on average, because one missed picture ends the climb. That threshold was left alone, since the plan says to check it with children first. The new confirmation makes it safer to allow one miss per band.
- **Fixed a block after placement.** The unit gate asked for review of sounds in skipped units, but warm-ups never offered them. A placed child who answered everything correctly was still held for extra practice. Skipped sounds now count as known until an answer says otherwise. At most one unseen sound appears in each warm-up. A sound that proves unknown is practised again.
- Learners at Units 4, 12, 22 and 30 returned after 21, 60 and 200 days. All kept their place and evidence, started with review and passed the unit within eight lessons of the same child without a break. A child with faded memory did not pass early and recovered.
- `OFFLINE=1 python tools/resume_smoke.py` times out here with and without these changes. It goes offline while optional audio is still downloading. The new files do load offline. Offline routes stay open under Milestone 10.
- For Milestone 4: `lead` is listed as a made-up word in Unit 30 but is a real word.

### Ten-minute visits and resuming

- `src/learn/visit.js` holds the pause and resume rules. The game and the simulation share it. New profiles start with ten minutes. Existing profiles keep their saved session length, since a teacher may have chosen it.
- Order within a lesson is review, one weak skill, new material, building and reading words, then a book. Teaching lessons had no book. They now finish by rereading the earlier book left longest, never one read the same day.
- A visit pauses between activities once the next one would pass the budget, unless the lesson is nearly done. Long activities can run three minutes over. The optional game is skipped late in a visit.
- **Fixed two dead ends.** A lesson only resumed when a newly generated plan was identical, so many consolidation lessons started over. Practice lessons never resumed, and their books come last, so a slow reader could run out of time before reaching them on every visit. The saved plan is now reused.
- Returning after a night adds a warm-up before the remaining steps. After two weeks the lesson starts again and earlier answers stay. A plan that no longer matches the course starts again. An activity that stops a child on two visits is passed over, while the unit gate still applies.
- Simulated visits for the whole course at the estimated pace had a median of 9.1 minutes, with 4% over eleven. A child 1.6 times slower had a median of 9.8 and paused in 54% of visits. Seconds per activity are estimates and must be replaced with times from real children.
- Chrome covered leaving and returning in teaching, consolidation and practice lessons on the same day and the next, a month away, and the ten-minute stop. Device sleep and interrupted writes stay open under Milestone 7.

### Separate learner evidence

- Before this change every word-level activity shared one window. A simulated child who recognised, blended and read at 97% but spelled at 10% needed about 13 lessons per unit and was still in Unit 5 after 60. Misspellings also put mastered sounds on the reteach list, which filled the warm-up and starved new sounds of recall turns.
- `strandOf` in `src/learn/mastery.js` reads six strands from the activity recorded with each answer. Older saves already hold the activity, so spelling and reading history separates without migration. Only retention starts empty, since it needs the new marker for the first answer on a later day.
- A wrong tile blames the sounds that were misplaced. A wrong word card blames the part that differed. Dictation arranges whole words, so it counts as reading, not spelling.
- Each plan has at most one weak skill, placed after the warm-up. Mikan models the first example and the child does the rest. The last three practised skills wait while others are weak.
- Thresholds are unchanged. The blueprint says not to hold reading back on spelling, so rungs 3 and 4 and spelling patterns accept either the mixed window or reading alone. The same simulated child now finishes Units 0 to 6 in 62 lessons with 27 of the sounds still flagged for spelling. **A mastered sound therefore no longer implies secure spelling.** The class report lists spelling separately.
- Random, always-first and always-last guessers still never reach rung 4 or pass a unit. The perfect learner is unchanged at 294 lessons. The seeded 85% learner took 400 lessons, previously 386.
- These are simulations. Whether three examples per visit is enough to improve a child's spelling is unknown.

### Milestone 2 closeout

- The [Mikan guide](docs/MIKAN_GUIDANCE.md) lists the interaction checks. The [recording sheet](docs/MIKAN_LINES.md) has 78 Japanese cues. Recording remains deferred.
- Chrome passed all 17 guided practice families, their recovery scenarios, placement, four game tutorials, four reading modes and comprehension. The reader now has a separate replayable example and a manual reading option. A rejected choice can be tapped again without recording another miss. Non-scored reading has no incorrect answer to count.
- Practice help from edffb05 preserves the first miss and offers a bounded follow-up. Chrome verified cup versus cups and a separate solo result. If only one example exists, card or tile positions can change. A block ends when no valid follow-up remains. Independent assessments are excluded.
- These are automated checks with simulated failures. Child comprehension, real device testing, recording and in-game transfer remain separate tasks.

### Milestone 1 closeout

- All ten generated files match the authored sources. `npm test` now checks this without overwriting shipped files. `npm run audit` regenerates both reports. Validation has zero errors and eight documented warnings. Earlier results below are historical.
- All 135 books have scheduled readings. Unit 2 repeated “Tim sat in it.” and now uses “Tim sits.” in one slot. All 220 dictations are distinct. The two pairs of repeated book titles were differentiated at s20d and s27d. Repeated readings of the same book are tracked separately under Milestone 5.
- The dictionary audit identified `as`, `sunday` and `sue` outside authored text, example banks and listening contrasts. Retained as dictionary entries, not counted as teaching targets. All 30 extra-vowel distractors are used in listening packs. Blank pictures are counted in the course report and are not used as picture targets.
- Reviewed the Japanese word list and checked captions against question options. Revised 49 glosses across the course, including crew, playful, wheel, paw, multiple verb forms and comparisons. Differentiated cap and hat in s4a. In s36d, Kim both ran and helped, so replaced the competing “ran” answer. Added missing story captions and linked the thin pen in s9b to both the description and the owner.
- Restored examples for 43 vowel-bank introductions. Fixed highlighting of split spellings and capitalised words. Updated ff, ss, air, ear, e_e and ch_k example banks. Recall choices now filter duplicate words and pictures. Tests check complete authored pools and seeded generated samples. Child recognition of provisional artwork and full pronunciation review remain under Milestone 4.
- Traced 96 letter-sound targets, 52 tricky words, 54 patterns, 26 listening contrasts and three oral skills. The 231 rows cover all explicit new targets, with the three past-tense endings counted as patterns and silent e taught within split spellings. All 17 question formats also have separate model, solo and later-use checks. The scheduling check uses a subsequent unit, not a guaranteed interval in days.
- The runner was exercised with and without repeated requests for help. Models award no credit. Chrome checked examples for ff, ee and a-e, the r/l contrast, past-tense endings and consonant doubling, including an independent attempt and the next unit’s review. Run `python tools/milestone1_smoke.py` and `python tools/help_smoke.py` from the repository root with Chrome and Playwright installed.
- Scored progression is slower in the seeded 85% simulation. It completed all 39 units in 386 lessons. This is a simulation, not a forecast for a child. Retention, pacing and testing on real devices are separate criteria.

### Checklist reconciliation at 0ba2369

- Rechecked the original 30 criteria against the plan introduced in d9c2051. The report was already checked in that commit. Only the validator warning criterion closed afterward.
- Ran `npm test` successfully. Rebuilt the curriculum in an isolated directory and compared the parsed JSON for every generated file against the shipped set. All ten matched. Neither check verifies that every item is reachable or that Japanese meanings are appropriate.

### First visits to the four games

- Added skippable demonstrations, replay from town and a return to the waiting lesson. Original Megane Hop files are unchanged. Dash models jumping and waiting. Peiron models a complete spelling. Correcting a stroke no longer reveals the remaining letters.
- Chrome covered four tutorials and four full games. The lesson-return portion was rerun separately after correcting its setup. The separate `tools/game_return_smoke.py` covers cancelling all four introductions, replay from town, and completing a race during a lesson. A Node test checks that a missed word remains in review after correcting it.
- These checks verify interaction and scoring. They do not establish learning transfer or cover every combination of failure, difficulty and unit.



### Story reading and comprehension

- Linked 162 questions across 135 books to passages. Mikan shows and replays the passage on request in practice or after a miss. A guided or corrected response cannot earn first-try credit. Checkpoints withhold the passage until after a response.
- Whole-page narration counts as reading support. Timed reading with support ends as practice and preserves the independent best. Read-along now allows going back. A failed page narration shows retry guidance.
- Run `python tools/story_help_smoke.py` for four reading modes and comprehension routes in Chrome. Automated checks verify evidence words and audio keys for all questions. They do not establish whether each picture and explanation makes sense to children. Still open are child testing and review of story variety.


### First launch and placement

- A new reader can start at the beginning or try a picture check. Mikan models one unscored cat example. The nine assessed bands exclude that target and have no answer hints before an attempt.
- Children can stop without guessing. A missed item still offers correction. Only fully completed bands determine the recommendation. A new reader can decline it. Closing the site before choosing returns to the start choice on the next launch.
- Tested all ten possible starting recommendations and repeated confirmation taps in Node. Run `python tools/placement_smoke.py` in Chrome for the initial choice, unscored practice, stopping after an error, interrupted preview and confirmed start after reload.
- Still open is whether a single missed picture ends placement too early for real readers. Check with children before changing that threshold.


### Word chains and dictation

- After help or a missed practice sentence, offer one different sentence. Prefer the latest available unit and a shared word. The automated check found a different eligible sentence for each of the 220 authored sentences.
- Continue a word chain in order. If the last answer needed help or correction, offer one more single-tile change when a new word is reachable. In a seeded sample, 310 of 370 chains could extend. The rest end without revisiting words. The tests check that each completed board spells its target, including split vowels.
- Checkpoints keep their original questions. The Chrome walkthrough checks a demonstration followed by an unaided correct answer in each activity. Test retention separately.


### Independent turns and delayed review

- Exercised 137 introduction blocks covering 148 distinct sound and tricky-word targets. The runner offers one extra turn per activity and target when every attempt was guided. A first miss still counts and asking again cannot create an endless loop.
- Warm-ups of six or more questions now prioritize up to two overdue mastered items alongside the first priority. Four or five questions still reserve one. Tested a crowded warm-up, a known sound confusion and retrieval at release for all 52 tricky words. These checks cover scheduling, not retention.


### Mikan practice guidance

- Added requested help and unscored demonstrations to practice. Checked one example from each of 17 families in Chrome. The spelling test starts with a misplaced tile. A second listening check confirmed a fresh unaided answer earns credit after help.
- Added tests for assessment exclusions, duplicate prompts, activity boundaries and follow-up ordering. Fresh examples depend on the existing lesson queue.


**Milestone 1, pass 2** • Validation now reports zero errors and eight documented warnings. No thresholds were relaxed. The course has 1,938 word entries. Run `node tools/test_review.mjs` for transfer and return-session regression checks.

- Added nin and mip in Unit 2, cug and heg in Unit 4, lom and leck in Unit 5, and jup, yut and zup in Unit 6. Each has a distinct sound sequence in the course and a tested three-choice transfer exercise.
- Added eve to practise split e in Unit 24. Shortened the last page of *The Little Kitten* to 12 words, preserving both events. These ten word clips and one page clip use provisional Microsoft Zira audio. Replace all `draft_*.mp3` clips in the recording pass.
- One remaining warning concerns hard c in Unit 3. Keep cag as the first invented example. Delay cug until Unit 4 introduces short u so the child never has to decode an untaught vowel. Test coverage requires two examples by Unit 4. The other seven warnings are the hand-picked alternatives from pass 1.
- Previously a warm-up could spend every turn on new or difficult sounds. For four or more turns the highest priority remains first and one overdue mastered item moves up. Simulations cover a sound and a tricky word after 1, 7 and 28 days. This does not yet establish retention in children.
- Chrome completed the ten new word exercises and played the revised story ending. This checks playback, not pronunciation quality. The full automated suite passed. Simulated perfect and 85% learners completed all 39 units. Guessing did not pass any unit.


**Milestone 1, pass 1** • Rebuilding from source reproduced the starting curriculum. After fixes, the audit found introductions for all declared new sounds and tricky words, and all three main reading passes for each book. It samples 2,764 questions across 17 activities. Run `npm run build:curriculum`, then `npm run audit`, then `npm test` from the repository root.

- Two early syllable prompts lacked audio keys. Lemon and astronaut replace monkey and dinosaur. The audit checks the entire syllable bank even when a sample does not draw every word.
- Filled 31 missing common-word glosses. Corrected verb *use* to final /z/ as in *Use your nose, Rex!* in s24d. Listen to draft27.mp3 before recording its replacement. Meanings and pronunciation still require editorial review.
- Seven words cannot form enough single-tile alternatives under the existing spelling rules. Use taught real words sharing a beginning or ending for air, ear, apple, uncle, ankle, eagle and action. The audit tests 20 generated sets per target. Keep all seven diagnostic warnings visible because these are easier contrasts.
- The 18 existing validator warnings remain. The generated report lists all 59 lessons that schedule at least three readings of one story. Rescheduling and question authoring remain open.


Baseline at dac5fa6 covered 39 units, 235 planned lessons, 1,928 word entries, 52 tricky words, 135 books and 220 dictation sentences. Validation reported 18 warnings. Final voice recording, cosmetic art, new games and classroom features are outside the current pass.
