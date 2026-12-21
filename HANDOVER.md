# Read handover after Milestone 3

Start with [the completion plan](CONTENT_COMPLETION.md). Its 30 original top-level boxes are the source of truth. Ten are checked: four in Milestone 1, three in Milestone 2 and three in Milestone 3. Indented evidence never increases the count.

## Product decisions to preserve

- A Japanese-speaking child should be able to use the app alone, including a child who cannot yet read English. Mikan the kitten shows what to do, helps after mistakes and gives the child another chance without adult intervention. Keep Japanese cues short and concrete. Keep progress on the child's profile.
- Finish content and behavior before polish. The owner plans to record audio last. Keep provisional audio working. Simple coded backgrounds are preferred to detailed generated Nagasaki scenery. Preserve Mikan and the full Megane Hop implementation. Games are optional practice. Keep Peiron, Duck Pond and the fast jump-or-wait Hydrangea Dash. Do not replace the games with tutorial screens.
- Preserve earned progress and the distinction between help and independent evidence. Never award first-try credit after a hint or correction. A model is free. A miss remains a miss. A new solo answer is scored separately. A retry must terminate even if the child asks for help again. Do not introduce future-unit material just to find a new example.
- Reading may run ahead of spelling (blueprint, mastery table). Mastered means reading is secure. Weak spelling is tracked and practised separately and does not block a unit.

## Work already in the branch

1. Milestones 1 and 2 closed at 74f25ed and 6de9188. See [course coverage](docs/CONTENT_AUDIT.md), [skill trace](docs/SKILL_AUDIT.md), [Mikan guidance](docs/MIKAN_GUIDANCE.md) and [the voice sheet](docs/MIKAN_LINES.md). Edit authored curriculum sources and regenerate runtime data. Never hand-edit an audit to make checks green.
2. **Evidence.** `strandOf` and `weakSkills` in src/learn/mastery.js derive six strands from each answer's activity. A new activity must be added to `STRAND_OF` or its answers belong to no strand. Attempts may carry `i` (says nothing about this sound) and `d` (first answer on a later day). Saves without them still load.
3. **Visits.** src/learn/visit.js decides when to pause and how to resume. The bookmark holds the whole plan, so a step type must stay serialisable. A changed or damaged plan starts the lesson again. `SECONDS` are estimates.
4. **Placement.** src/learn/placement.js confirms a band without pictures. `assumed` in mastery.js treats sounds from skipped units as known until an answer says otherwise.

## Verification from the repository root

All passed on this submission with Node, Python Playwright and installed Chrome.

```powershell
npm test
python tools/help_smoke.py
$env:RECOVERY='1'
try { python tools/help_smoke.py } finally { Remove-Item Env:RECOVERY }
python tools/story_help_smoke.py
python tools/placement_smoke.py
python tools/game_return_smoke.py
python tools/evidence_smoke.py
python tools/visit_smoke.py
python tools/resume_smoke.py
```

The simulations check scheduling, scoring and termination. They do not establish that a child learns, that ten minutes suits a class, or that the time estimates are right. Do not claim that the product is ready for recording or release.

## Decisions waiting for the owner

- Placement ends at the first missed picture, which places careful but imperfect readers too low. Allowing one miss per band is now safer. Check with children first.
- Existing profiles keep their saved session length, usually twelve minutes. New ones start at ten.

## Next implementation session

Start at Milestone 4, first box. Review pronunciation, example banks, distractors, meanings and pictures at first use. `lead` in Unit 30 is a real word listed as made-up. Then map the Japanese-learner contrasts to lessons and correction scripts. Update the plan and evidence log in the same commit as each completed criterion.

## Publishing

Use nagasakimark/read branch nagasaki-adventure, which GitHub Pages serves at https://nagasakimark.github.io/read/ . Check git status and the branch first. A push is live for students. This submission changes sw.js from lre-v35 to lre-v38. Bump the worker cache version with subsequent runtime changes and include any new runtime assets. Verify the served sw.js and changed JavaScript directly with cache-busting query strings. An already open tab may still have an older worker. Do not clear saved profiles to fix a stale build.
