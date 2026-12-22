# Learning with Mikan

## Practice

The welcome tutorial introduces わからない. A first encounter shows where to tap. On later questions the child can ask before guessing. Mikan gives a Japanese cue, points to the answer or next tile and offers replay. The Japanese prompts are on screen. Audio recording is still pending.

| Activity | What Mikan models |
| --- | --- |
| same-different | Compare two sounds and show whether they match. |
| syllable | Clap the number of beats. |
| initial-sound and recall-flash | Identify the target word and the part to listen for. |
| listen-pick | Replay the sound. After a wrong choice, contrast the chosen sound with the target. |
| minimal-pair | Listen for the change between similar words. |
| blend-choose and pseudo | Follow the sounds in order. |
| read-match | Find the picture for the printed word. |
| word-chain | Identify the position and replacement. Keep the chain in order. |
| tricky-choose | Draw attention to unexpected letters. |
| syllable-chop | Split the word into beats. |
| word-sum | Join the parts from the left. |
| spell-tiles, heart-build and affix-build | Keep correct pieces and model one missing piece at a time. |
| dictation | Replay the sentence and name the word for the next gap. |

The live correction scripts are in [coaching.js](../src/game/coaching.js). The next question is drawn from the same activity block when a different example is available. For new sound and tricky-word blocks, the runner tracks each target and activity. If all answers were modelled, it offers one more turn for that combination. Recall uses a different picture word when available. Recognition moves the correct card and spelling changes the tray. The child can still request help and move on. These immediate turns are practice, not evidence of long-term retention. After a model or miss, dictation offers one different sentence. A word chain continues from the word just built, with at most one extra link if a new word is available. Asking for help again on the extra question never adds another turn. Checkpoints do not add follow-ups.

After a picture mistake, Mikan plays the chosen word before the target. Spelling choices show the first difference. Tile feedback compares the misplaced piece with the piece needed there. A miss or demonstration at the end of a regular practice block can add one solo example using available material. Word selection favors a matching pattern and unused words. When no suitable alternative exists, the block can end. Run `python tools/recovery_smoke.py` to check picture playback, the solo handoff and scoring in Chrome.

## Evidence and boundaries

- A demonstration or help before the first answer earns no mastery credit. A first miss remains a miss even if the child asks for help and finishes correctly.
- Placement, checkpoints and independent questions do not offer answer demonstrations before a response.
- Run `npm test` for sequencing and scoring rules. Run `python tools/help_smoke.py` with Playwright and Chrome to exercise one sample per family, including a partly built spelling answer.
- Still to check with children and devices are comprehension of the cues, long pauses, interruptions, repeated errors, and the transition back to independent reading. Game transfer and interruption checks remain open.


## Starting independently

The first choice recommends the beginning when unsure. Placement opens with the word cat and a pointing hand. Tap Mikan to hear the model again. The practice turn does not count and cat is excluded from the scored targets.

During the check the child reads a word and chooses a picture. Tap わからない to finish without guessing. After a miss the child can tap the correction or finish there. The recommendation uses only completed groups of three. For new profiles, the left button starts from the beginning and the right one accepts the named unit when a higher start was recommended. Leaving the website before confirming returns to the choice screen.

When the pictures stop, Mikan models spelling cat once. The child then hears made-up words and spells one real word without pictures. After a spelling miss つぎへ moves on. This part can lower the recommendation but never raise it.

## Ten-minute visits

A lesson pauses between activities when about ten minutes are used. The end screen says つぎは この つづきから！ and the next visit continues from the same place. After a night it opens with a short review. One weak skill comes after the warm-up. Mikan models the first example and the child does the rest alone.

## Writing a letter

Mikan shows the strokes once. Then the child follows them with a finger or a mouse from the orange dot, twice. The ink stops when the finger leaves the letter and carries on from the same place. Tap Mikan to see the example again. Nothing is marked wrong and nothing is scored.

## Reading a book

Each mode opens with a short example the first time. Mikan says “cat”. Tap the word, read along, pick the cat instead of the dog, or say the word before tapping, depending on the mode. Use おてほん to repeat the example. Open the book to leave practice at any time. The example never starts the clock or changes reading evidence. The app does not evaluate pronunciation.

| Reading | What a child can do |
| --- | --- |
| じぶんで よむ | Tap a word or replay a page. Each word heard counts once toward the help rate. Separate decoding checks stay independent. |
| いっしょに よむ | Listen as pages turn or choose ひとりで よむ on the cover for manual playback only. |
| よんで こたえる | Tap the question speaker to hear it again. Ask Mikan with わからない to see and hear the passage. Tap the passage to hear it again. |
| すらすら よむ | Read aloud. Using narration or tapping a word makes this run practice. Only unaided runs can save a time. |

During comprehension, the first miss brings up the passage without preselecting an answer. For example, “What fell in the oil?” needs two sentences because “It” refers to a coin on the previous page. Update the evidence pages in coaching.js when changing a story or reordering questions.

## Game practice

Mikan offers a free practice turn before each first visit. Tap きく to hear the cue again, スキップ to start playing, or もういちど after success to repeat. After launching the game, the question mark on its town card reopens the guide. The upper left control returns to the lesson or town. Leaving the guide before launch keeps it available next time.

| Game | Worked example |
| --- | --- |
| Megane Hop | Hear a sound and tap its matching stone before entering the full river game. |
| Duck Pond | Tap a duck to hear a word. Match its first sound to a pond. The game also allows several ducks together. |
| Hydrangea Dash | Jump for the upper sound. Listen to the lower sound and wait without tapping. A tap resets the practice wait. |
| Peiron | Hear the word and each sound. Tap one oar per sound until the word is complete. |

The tutorial uses the same eligible sounds as the game and gives no points or mastery.

**Choices.** The wrong choice is a taught sound that is easily confused with the right one, starting with this learner's own mix-ups. A duck in the wrong pond comes back. Mikan plays that pond's sound, the word, then its first sound. Hydrangea Dash gives 2.9, 2.0 or 1.5 seconds to think after the sound, at the three speeds. It starts slow and remembers a speed the child picks.

**Afterwards.** A missed sound opens the next warm-up. It does not lower a score, since a late tap is not proof that a sound is unknown. Inside a lesson, one new question without the game follows: a new word to spell after Peiron, a new picture after the others. Leaving early skips it.

**Not in the games.** Some spellings need the whole word and stay in lessons: `a_e` `i_e` `o_e` `u_e` `e_e` and the silent `e`, the endings `ed` `le` `tion` `sion` `ture`, the weak `a`, and spellings of two sounds, `x` `qu` `nk` `wor`. From Unit 23 the games therefore review earlier sounds while the lesson teaches these. Race words use two to five eligible parts. Duck Pond also requires two available picture cues per initial sound.


## Recording and recovery checks

The [Japanese recording sheet](MIKAN_LINES.md) contains 41 pairs of cues. The app uses text and existing English clips until the Japanese voice is recorded. Run `npm test` to check script coverage and curriculum sequencing. Run each Python script from the repository root with Playwright and Chrome installed.

| Interaction | Walkthrough | Failure cases |
| --- | --- | --- |
| 17 practice families | `python tools/help_smoke.py` | Repeat with the RECOVERY environment variable set to 1. Simulate unavailable playback, repeated help taps, 30 seconds of waiting, three wrong inputs under guidance and exit during feedback. Check that the model stays unscored. |
| Placement | `python tools/placement_smoke.py` | Fail the example sound, pause, tap the wrong picture three times, reload during replay and confirm the recommendation only once. |
| Four reading modes and comprehension | `python tools/story_help_smoke.py` | Repeat the example, fail page audio, retry, wait and leave during narration. Read again without help. Try the wrong picture three times in the sample quiz and the real quiz. |
| Four game tutorials | `python tools/game_return_smoke.py` | Fail and retry the cue, advance time, repeat a wrong input three times, leave during playback and verify the pending lesson returns. For the running game, tapping during the lower cue is the error. |

Open reading has no wrong-tap score. The audio and navigation checks apply there. In choice activities an already rejected card is ignored and a guided tile must match the next gap. Three incorrect taps therefore need not produce three recorded mistakes. Automated tests simulate elapsed time and unavailable clips. They cannot establish whether a child understands a cue or can use it on every device.
