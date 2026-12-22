# Nagasaki adventure

The default home puts Mikan and the next activity in the centre, with four optional games on the sides. Existing profiles retain passed units, sticker collections, course access and teacher controls. A missing town record starts empty. The games use passed content, or all content in teacher preview. Use a spare profile for preview because completing a practice game saves its results.

## Sources and integration

- [Megane Hop at adcc13c](https://github.com/nagasakimark/hop/tree/adcc13c) supplies the full river game in games/hop. Read passes the active profile's listening questions and receives the completed run. Pause → メガネホップ 完全版 opens the original course, wardrobe and River Run from free play. Those activities follow Hop's own curriculum. The current Read profile stores their separate progress. The embedded game uses local fonts and the original audio files alongside Read's practice clips.
- Hydrangea Dash is a run on one continuous line of points. dashtrack.js bends the line into slopes, loops, bridges and gaps and draws it with Nagasaki behind it. dash.js moves the cat: slopes and pads change its speed, a tap jumps, and hurdles cost speed only. A singing hydrangea says the sound before each ramp. In the air time slows and the learner taps a lantern. Nothing is chosen for them. The right lantern leads to a fast route and the wrong one to a slow, muddy one, and that sound comes back later in the run. The speed button is kept per learner.
- Duck Pond follows the idea of herding escaped ducks into the pond with the right letter. flock.js moves the ducks as a flock: they run from the cat, keep together and never enter a pond unless chased. The cat runs to a held finger or the arrow keys. A wrong pond says its own sound and sends the duck back out, and closes after two. A round that drags on gets easier.
- Both are drawn in code by inkart.js in the ink-line style of Megane Hop. They have no separate practice screen: the first round teaches the game.
- [Peiron at aec7430](https://github.com/nagasakimark/peiron/tree/aec7430) supplies the harbour, crews and camera in port.js. The renderer loads on entry. The original grammar sets and online leaderboard are outside this build.
- The original AI-generated WebP illustrations in assets/paint include Mikan, character poses and story sheets. Live screens use simple canvas scenery. Story illustrations are optional and load independently of the lesson path. paint.js draws the first four books and the first page of the next two. Text, speech prompts and scoring remain independent of these assets. The service worker stores all illustrations for offline play. pictures.js draws the 21 initial listening illustrations for Units 1 and 2. Later books and vocabulary still use the existing picture system.
- outing.js handles single-tap input, audio, practice scoring, exits and movement. outings.js selects taught spelling and sound contrasts. Lessons can push one short outing before a matching exercise. Use the forward arrow to skip it. Practice scores and assisted retries stay outside mastery. The lesson still asks its own question.

## Progress and audio

A first reading now saves help usage separately. Two picture-free blending choices must be answered correctly on the first attempt for decoding credit. These are a proxy for decoding and cannot measure oral reading accuracy. Comprehension requires a strict majority. Existing passes are preserved. Older in-progress books can need another check. Repeated practice can defer weaker skills only with sufficient recent evidence and the required book checks. The 75% cutoffs are provisional and need independent use testing.

The teacher effects switch leaves instructional speech on. A failed listening prompt offers a retry. Home remains available. The files draft0.mp3 through draft62.mp3 and draft_*.mp3 are temporary Microsoft Zira synthesis for missing words, edited story pages, questions and a sentence. They have since been replaced by the provisional voice described in audio_src/CREDITS.md. The service worker precaches the new modules along with the existing offline content. Allow the first installation to finish while online.

## Checks

Run `npm test` from the project root. For browser checks install Python Playwright and Chrome, then run `python tools/adventure_smoke.py`. Set SHOTS to an existing folder to save captures. Set OFFLINE=1 to install the service worker and reload with networking disabled. This test uses a clean browser context and exercises the bookshelf, muted prompt recovery, the four games, story checks and scene return. Physical Chromebook and independent use network tests are still outstanding. See [the updated plan](OVERHAUL.md).

Before rollout, observe whether children can find Play, sort an unfamiliar spoken word and repeat a sound without coaching. Compare choices against fresh words away from the games. Revisit timing, prompt clarity and feedback before extending custom illustrations across all units.

## First lessons

The two numbered speakers replay both sounds in order. Tap Mikan to repeat a new sound or tricky word. The next button waits for one completed playback except for a silent letter. A failed clip shows a retry prompt. The separate mouth diagram demonstrates articulation. Demonstrations count as seen only after the child completes the interaction. Pending profile updates flush on page hide or when the document becomes hidden.

## Studying alone

Tap Mikan in the centre to start the next lesson. On listening questions, the speaker beside Mikan repeats the prompt. After a mistake, use it to repeat the correction. Matching shapes mean the two sounds are the same. Different shapes mean they differ. In spelling, the green tiles stay put while the learner fixes the gaps. A second miss switches on guided tapping. Correcting an answer never changes its original score.

Use Home to leave a lesson. The app remembers the current activity in an ordinary course lesson, including after a break. Questions in that activity may repeat. A changed lesson plan starts from the beginning. Placement, checkpoints and generated practice do not use this bookmark.

Run `python tools/resume_smoke.py` to check returning after a reload and taking a timed break. Run `python tools/adventure_smoke.py` for a wrong listening answer, replay, two spelling mistakes, guided correction, games and book checks.
