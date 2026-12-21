# Let's Read! • Nagasaki adventure
## Implementation plan for nagasakimark/read

**Self-study comes first.** A child should be able to start, practise, recover from mistakes and return another day without an adult explaining the controls. Mikan gives the next step. Games and books are optional. The existing preview tools are for troubleshooting only.

## Independent practice

The home screen centres the next lesson and keeps the four outings optional. Tap Mikan’s speaker to repeat a prompt. After a mistake, Mikan compares the two sounds, marks the number of beats, or points out which part of the answer to check. The first attempt remains the evidence for progress. For tile activities, correct parts stay in place. After two misses, the learner follows the hand to complete each remaining gap.

Check whether a child can recover from a missed prompt, distinguish the two sound symbols, and fix a word without help. The written Japanese and English tips still need spoken guidance for children who cannot yet read those instructions. Check later units on small touchscreens. Ordinary lessons resume at the current activity when the lesson plan still matches. A changed plan, a placement test or a practice session starts fresh.

**First milestone** • A child can start a profile, learn a sound, use it to cross the river, read a short book and see a change in the town. A returning child can reach the next recommended lesson from town in one tap. The current activity can repeat after an interruption. Build this for Units 0–2 before producing art for the remaining course. Keep all 39 units playable throughout.

### Revision • Gameplay and graphics priorities

Keep the existing town navigation. The first implementation flattened three games into static choices. The next builds must preserve the player's ability to move, anticipate and act within each scene. Review moving footage as well as stills.

| Problem | Implemented on nagasaki-adventure | Remaining acceptance checks |
|---|---|---|
| Lost Megane Hop depth and gameplay | Original perspective renderer, changing camera, stone jumps, slips, rival cats, koi, landmarks and themes. Full game available from Pause in free play. | Compare an actual run to the standalone on the same Chromebook. Confirm the wardrobe, courses, settings and River Run across profile switches. Test the recovery animation after a wrong stone. |
| Runner used two static cards | Hydrangea Dash runs automatically on rolling paths. Tap anywhere in the playfield or press Space to jump. Coast to take the low route. Three speeds, buffered input, pickups, replay and speed bursts. | Film ten forks on a home device. Check that repeated taps never trigger a second route, both signs can be read at speed, upper landings feel connected and replay buys time. Tune after observing actual children. |
| Duck sorting lacked movement | A riverside meadow with two ponds. Select multiple ducks, lead them with the cat, and send a group to water. Incorrect ducks return. | Watch a child discover group selection without coaching. Check flock spacing and mis-taps on a trackpad. Replace later ambiguous emoji, add more duck poses and improve scenery depth. |
| Harbour animation depended on clip length | Stroke distance now depends on choices. Visible race positions, a finish line, spelling slots, rank and missed-word review. | Test different voice lengths and full race pacing. Observe whether children focus on blending or only the position bar. |
| Inconsistent artwork | The simple canvas town now links the bridge, pond, hillside and harbour to their games. The title, lessons and first four books use a shared picture-book style. | Keep backgrounds simple. Prioritise first-lesson clarity, recording reliability, progress recovery and Mikan’s cues before illustrating later stories. Check the contrast of moving letter signs outdoors, and test the run cycle and Peiron skyline on a home device. Review emoji and small word pictures with children. |

**Release checks** • Keep the existing profile and all 39 units. Test offline, delayed and missing audio, wrong answers, hidden tabs, accidental double presses and early exits. Compare the mobile experience and a real low-cost laptop. Leave final voice recording until scripts and feedback settle. No external reference artwork is bundled.

### 1. The place and the player

Use Nagasaki as the connective tissue. Mikan, a tabby with gold glasses and a teal scarf, guides lessons and runs along the coast. Megane Hop retains its original cast. Check whether children can follow the separate mouth diagram and recognise their colour on the profile screen. A riverside path leads from the bridge past a duck pond and hydrangea terraces to the harbour. The library holds stories. A main button takes the child straight into the next planned lesson. The four landmarks launch optional practice. Teacher tools remain separate.

Give the child a small job on each visit. For the first outing, bring a lost duckling from the bridge to the pond. It stays there on later visits. A child who needs another lesson can still finish that job. Mastery opens new teaching material. Participation changes the scenery. Save these separately. Avoid extra currencies, public rankings and compulsory races.

**Sample 10-minute visit** • 1 minute of familiar sounds, 2 minutes of explicit teaching, 2 minutes of play, 2 minutes building and reading words, 2 minutes with a book, 1 minute of independent retrieval and the pond reveal. Use existing lesson eligibility and stop rules. Substitute an oral activity when no book is due. Replace a matching practice block with play so the lesson does not grow. Never force all four games into a session.

### 2. Four activities with different jobs

#### Megane Hop • Listen and locate
Source [hop/js/game.js](https://github.com/nagasakimark/hop/blob/main/js/game.js) and its cats and world renderers. Preserve the cat, stone rows, jump arcs, ripple effects and corrective return. Replace COURSE, separate progress and question selection with the current lesson's eligible items.

- Start with a spoken sound and two large stones. After the child lands, let the stone echo the sound. Introduce three choices only with enough distinct taught options.
- Later, hear a familiar word and locate its first or last sound. Teach the operation with one demonstrated jump. Separate initial and final prompts into short runs.
- An incorrect hop gets a safe recovery, a spoken contrast and a retry. Resurface the missed skill on a different word. Keep rivals optional. Use a short river with two listening prompts in lessons.
- Verify other positions stay plausible, replay never moves the cat, and one rapid double tap cannot jump two rows.

#### Duck pond • Sort by ear
New original activity. Ducklings carry illustrated objects. Tap a duck to hear its name, then tap a reed gate to guide it. The duck swims around the bank, leaves a wake and joins the flock. The child chooses the order of rescue. Newly arrived ducks copy the leader's movements.

- In the oral version each gate plays a familiar anchor word on tap before the round. Show an anchor picture on each gate. In the print version show letters. Use one contrast per flock.
- Example once the vocabulary is familiar: sun and sock share an initial sound, as do moon and map. Use only items tagged and available for the current task. Derive sound groups from phoneme data, including digraphs. Reject ambiguous pictures and multiple valid gates.
- Keep gates stable within a flock. Swap sides between flocks and introduce unfamiliar examples to check transfer. A wrong gate models both beginnings and gently redirects. Mark the last forced choice as assisted.
- Provide a stationary selection mode, generous hit areas and a visible selected duck. No chasing or dragging. Test whether children can sort a new spoken item when the object picture is hidden.

#### Hydrangea Dash • Remember a sound while moving
Reuse the user's [Flower Jump](https://github.com/nagasakimark/flowerjump/blob/main/js/game.js) cat, terraces, flower cue, fork logic and animation where compatible. Keep the hydrangea hillside and give the route its own local destination. Avoid importing third-party artwork or layouts.

- The flower cues a sound automatically. Run along the lower route or jump to the elevated path. Use one action for both lesson and practice runs. Keep the speed selector visible and begin slowly for reduced motion.
- The route cannot close while the cue is missing. Replay repeats the prompt. Neither route generates mastery evidence. Use a separate independent prompt.
- Correct choices reveal a string of stars. Misses model the sound and queue another attempt. Keep turns continuous and avoid stopping at a question screen.

#### Peiron • Build and blend as a crew
Reuse [Peiron's race scene](https://github.com/nagasakimark/peiron/blob/main/js/scene.js), boat colours, harbour, wake and crew boosts. Replace its grammar menus and question sets. Leave the online leaderboard, QR flow and independent profile system out of Read.

- Hear a whole word. Choose each successive spelling from two plausible alternatives. Each chosen chunk drives one stroke. The whole crew blends the finished word and surges forward. Example after the relevant sounds are taught: /s/ /a/ /t/ → sat. Treat a digraph as one choice.
- Allow unhurried thinking. Rival progress advances by completed word in lesson mode. Three clean words earn a synchronized burst. A miss triggers a model and another supported stroke. Everyone finishes.
- Score the first independent whole-word attempt once. Never award three separate mastery wins for one word. Test repeated letters, digraphs, alternative valid spellings and insufficient distractors. Skip ambiguous words.

### 3. Shared implementation

1. **Baseline and recovery.** Run npm test, tools/minitest.mjs and the existing browser smoke tests with their required local setup. Capture title, home, a lesson, story and results at 1366×598. Preserve a sample existing profile and its next lesson for migration tests. Keep new modes behind per-game switches until each passes.
2. **Shared activity interface.** Add src/game/activities/ with a registry and a host providing enter, update, draw, input, pause and dispose. Use Read's engine clock, canvas coordinates, audio, seeded randomization, save system and Home button. Isolate globals and DOM controls from the source games. Prototype a separate offscreen surface for Peiron if the renderer needs it. Check asset credits and font licences before porting. Bundle locally and document source revisions.
3. **Curriculum adapter.** The lesson planner supplies the skill, allowed items and review targets. Free play draws from passed material. In lessons allow explicitly introduced items from the current unit, even before the first gate. Use existing question generators where possible. Reject duplicate visible options, equivalent sounds and spelling ambiguities. Fall back to the current lesson activity if the pool is too small.
4. **Evidence.** Return skill, target, activity, first response, assistance, audio status and completion to one host. Games start as practice only. Queue misses for review without lowering mastery for motor errors. Use an independent prompt with a fresh arrangement or word to establish transfer. Keep existing first-attempt scoring for valid lesson checks. No duplicated writes on retry, exit or resume.
5. **Audio now, recording last.** Keep temporary clips. Distinguish played, unavailable, muted and cancelled playback. Disable scored listening until the prompt has played. Retry failures or offer another suitable task without a penalty. Separate instructional voice from effects. Stop old clips and callbacks on scene exit. Preflight required clip keys and offline coverage.
6. **Story evidence.** Preserve historical passes. Display help taps as help usage. Stop treating untouched words as correct. Replace that gate condition with a short untimed decoding check on eligible material. Keep comprehension separate. With two questions, a split result prompts a fresh check rather than certifying success. For a single question, aggregate across stories where available. Provide a fallback check when material is sparse. Update guessbot and practice scheduling together so no unit becomes impossible to exit.
7. **Offline and performance.** Update sw.js and the asset inventory. Cache the core and starter content first. Let learners prefetch all activities and see offline readiness. Test after reload in airplane mode. Measure frame time, memory and download size before and after each port on a low-cost laptop. Avoid loading four worlds at startup.

### 4. Art, stories and language

- First art review: a town map, one playable bridge screen and one two-page spread at actual Chromebook size. Borrow the cat silhouette and riverside palette from Hop. Keep Andika for reading, Japanese guidance short and one primary action per screen. Reserve saturated colour for interactive elements. Use shape and motion as well as colour.
- Build a small reusable kit first: cat poses, guide expressions, duck family, riverbank, bridge, reeds, hydrangeas, boat, replay and feedback states. Use layered scenery and readable silhouettes. Keep answer labels still during decisions.
- Audit early vocabulary by meaning. Prioritize pictures that change answers, especially verbs and easily confused objects. Give each recurring child an identifiable design. Check picture comprehension with children before scaling production.
- Story pilot: Sam sits on a bench. A duck squeezes in. With each repeated “sat”, another duck joins until Sam has almost no room. Preserve the decodable text. Give the next book a visual callback. Keep illustrations out of independent checks that would reveal the answer.
- For Japanese learners, begin with clear initial versus final sound tasks. Add final consonant and extra-vowel listening contrasts when appropriate clips exist. Later introduce targeted contrasts such as /r/ and /l/ only after both sounds are available. Report listening, decoding and spelling separately.

### 5. Delivery sequence and exit checks

| Order | Deliverable | Ready when |
|---|---|---|
| 1 | Baseline, audio failure handling, story evidence and simulation fixes | Existing saves resume, silent prompts cannot hurt a child, skipping pages cannot prove decoding, simulated capable learners can complete all units |
| 2 | Shared host, Megane Hop and a small riverside home | A new learner plays within the first eligible lesson, finishes, exits and resumes offline without duplicate scoring |
| 3 | Duck pond, first two illustrated books and permanent pond reward | Children understand the two-tap interaction and can classify fresh examples without relying on position |
| 4 | Hydrangea Dash and Peiron, each separately switchable | Timing errors stay out of mastery, Peiron handles whole words and digraphs, all four games can exit cleanly |
| 5 | Classroom pilot and content rollout | Review actual child behaviour, fix confusing prompts, then expand in curriculum order. Retire old games only once their teaching functions are covered |
| 6 | Final recording and mix | Freeze scripts, export deduplicated clip list, record phonemes, blends, words and narration, check levels, pronunciation and offline playback, then repeat listening tests |

### 6. Pilot and decision rules

Test two short solo sessions on different days. Give no instructions outside the app. Record who starts without help, who can explain a mistake through their next action, which pictures cause disputes, who returns voluntarily, and performance on a few fresh examples away from the game. Review each activity separately. Compare an equivalent regular exercise to identify cases where movement hides knowledge or guessing wins. Treat this as usability evidence, not proof of learning efficacy.

Provisional targets: four of the first five children can start and replay a prompt independently. No child should need an explanation of the same control twice. If a child succeeds by always choosing one side, investigate item generation before adding more levels. If children succeed in play but fail fresh examples, keep the activity practice-only and revise its cues. Repeat sound-specific checks after final recording.

**Scope boundary** • Keep the static HTML5 architecture, curriculum and optional support tools. Defer a full 39-unit art pass, new currencies, online competition and new recording sessions until the early experience is validated.
