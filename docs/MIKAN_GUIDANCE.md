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

## Reading a book

| Reading | What a child can do |
| --- | --- |
| じぶんで よむ | Tap a word or replay a page. Each word heard counts once toward the help rate. Separate decoding checks stay independent. |
| いっしょに よむ | Listen to the current page, replay it, or turn back and hear the previous page. |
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

The tutorial uses the same eligible sounds as the game and gives no points or mastery. Current pools omit silent letters, split spellings, suffixes, endings, schwa and multi-phoneme entries. Race words use two to five eligible parts. Duck Pond also requires two available picture cues per initial sound.
