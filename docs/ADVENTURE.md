# Nagasaki adventure

The town is the default home. Existing profiles retain passed units, sticker collections, course access and teacher controls. A missing town record starts empty. The map uses passed content, or all content in teacher preview. Use a spare profile for preview because completing a practice game saves its results.

## Sources and integration

- [Megane Hop at adcc13c](https://github.com/nagasakimark/hop/tree/adcc13c) supplies the full river game in games/hop and the town cat. Read passes the active profile's listening questions and receives the completed run. Pause → メガネホップ 完全版 opens the original course, wardrobe and River Run from free play. Those activities follow Hop's own curriculum. The current Read profile stores their separate progress. The embedded game uses local fonts and the original audio files alongside Read's practice clips.
- [Flower Jump at f9be527](https://github.com/nagasakimark/flowerjump/tree/f9be527) supplies the hillside layers, hydrangeas and running cat in hills.js. Hydrangea Dash has its own movement and route logic in dash.js. Tap or use Space for the high path and coast for the low path. Tap a duck to select it and hear it. Select more to form a group or tap again to release it. Tap the grass to lead the group, then choose a pond.
- [Peiron at aec7430](https://github.com/nagasakimark/peiron/tree/aec7430) supplies the harbour, crews and camera in port.js. The renderer loads on entry. The original grammar sets and online leaderboard are outside this build.
- town.js draws the duck family, landmarks and the first two story interiors. pictures.js draws the 21 initial listening illustrations for Units 1 and 2. Later books and vocabulary still use the existing picture system.
- outing.js handles single-tap input, audio, practice scoring, exits and movement. outings.js selects taught spelling and sound contrasts. Lessons can push one short outing before a matching exercise. Use the forward arrow to skip it. Practice scores and assisted retries stay outside mastery. The lesson still asks its own question.

## Progress and audio

A first reading now saves help usage separately. Two picture-free blending choices must be answered correctly on the first attempt for decoding credit. These are a proxy for decoding and cannot measure oral reading accuracy. Comprehension requires a strict majority. Existing passes are preserved. Older in-progress books can need another check. Repeated practice can defer weaker skills only with sufficient recent evidence and the required book checks. The 75% cutoffs are provisional and need classroom testing.

The teacher effects switch leaves instructional speech on. A failed listening prompt offers a retry. Home remains available. The files draft0.mp3 through draft62.mp3 are temporary Microsoft Zira synthesis for missing words, edited story pages, questions and a sentence. Replace them during the recording pass. The service worker precaches the new modules along with the existing offline content. Allow the first installation to finish while online.

## Checks

Run `npm test` from the project root. For browser checks install Python Playwright and Chrome, then run `python tools/adventure_smoke.py`. Set SHOTS to an existing folder to save captures. Set OFFLINE=1 to install the service worker and reload with networking disabled. This test uses a clean browser context and exercises the bookshelf, muted prompt recovery, the four games, story checks and scene return. Physical Chromebook and classroom network tests are still outstanding. See [the updated plan](OVERHAUL.md).

Before rollout, observe whether pupils can find Play, sort an unfamiliar spoken word and repeat a sound without coaching. Compare choices against fresh words away from the games. Revisit timing, prompt clarity and feedback before extending custom illustrations across all units.
