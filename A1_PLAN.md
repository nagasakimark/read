# Plan: from sounding out to reading alone (A1)

**Goal.** A child who finishes the course can read a short, simple English text of 80–150 words alone and say what it was about, and knows the letter names and the everyday words of Let's Try and New Horizon.

This continues [the first plan](CONTENT_COMPLETION.md), whose last three boxes still need children and a recording. "A1" here means reading only. Listening, speaking and writing need lessons with people. A box is ticked when its check passes, not when the content exists.

## What was missing on 22 December 2026

| | Then | Target |
|---|---|---|
| Letter names | none | all 26, capital and small |
| Entries of the New Horizon picture dictionary a child could read | 334 of 891 | at least 500 |
| Words taught for meaning because the textbooks use them | none | at least 220 |
| Longest book | under 50 words | 24 books of 80–150 words |
| *because*, *when*, *but*, *have* in books | 0, 0, 2, 2 | at least 10 each |
| Everyday questions and answers | none | at least 40 |

## How it is taught

- **Meaning first.** A new word is heard and seen with its Japanese meaning before it is read. Then the child reads it, hears it, uses it in a sentence and meets it in a book.
- **Decoding still counts.** Each long book uses only words that can be sounded out, special words already taught, words from its own or earlier units, and their regular endings. The build fails otherwise.
- **Names after sounds.** Letter names start in Unit 7, when all the sounds are known, four at a time. A child who is already further on meets them in the next lessons.
- **A book must be understood, not tapped through.** Every reading ends with a fact, a reason and a sentence to find.
- **Nothing is lost.** Units 1–38 keep their order and every saved record stays valid.

## Milestones

### A. Letter names
- [x] A1. All 26 names are introduced, practised capital and small, and come back in review.
- [x] A2. The writing page says the name as well as the sound.

### B. Textbook words and phrases (Units 39–46)
- [x] B1. At least 220 words with Japanese, sound and practice, in eight topics that follow Let's Try and New Horizon.
- [x] B2. At least 500 of the 891 picture dictionary entries can be read.
- [x] B3. At least 40 everyday questions with answers to choose.
- [x] B4. Each word is met in a lesson, comes back later and counts towards finishing the unit.

### C. Longer books
- [x] C1. 24 books of 80–150 words, three for each topic, including fact books.
- [x] C2. Every word in them is one the child has been taught.
- [x] C3. *because*, *when*, *but* and *have* each appear at least ten times, and past tense is used from Unit 44.
- [x] C4. Five questions for each book, with the page that proves the answer.

### D. It works
- [x] D1. All automatic checks pass, and a simulated learner can finish the new units.
- [x] D2. Whole new units are played in Chrome through the real buttons, also offline.
- [x] D3. No overlapping or cut-off screens at both Chromebook sizes.

### E. Needs people
- [ ] E1. A fluent speaker reads the 24 books, and a Japanese speaker checks the new Japanese.
- [ ] E2. Children who have finished Unit 38 read a new 100-word book alone and retell it.
- [ ] E3. The words are compared with the 2024 textbooks. The list used here comes from the picture dictionary in the Connections game.

## Evidence

### 22 December 2026

- **A.** `tools/test_topics.mjs` finds all 26 names introduced between Units 7 and 9, and every name asked in both simulated courses. `tools/trace_smoke.py` presses the sound and the name on the writing page.
- **B.** 239 words in eight topics, 48 everyday questions, 72 gap sentences. `tools/textbook_coverage.mjs` counts 568 of 891 entries after Unit 46, against 334 after Unit 38. 220 of the 239 words are used again in a book, sentence or question. A simulated learner who is right nine times in ten meets 193 of them on two or more days.
- **C.** 24 books of 81–112 words, 216 pages and 120 questions. `tools/validate.mjs` stops at any untaught word. *because*, *when*, *but* and *have* are each on at least ten pages.
- **D.** `npm test` passes. A simulated learner right nine times in ten finishes Units 39–46 in 61 lessons, and one right six times in ten in 150. All 16 Chrome walkthroughs pass, with Units 39, 43 and 46 played through the real buttons, and Units 8, 39 and 45 with the network gone. The gallery has 326 screens at 1366×598 and 1366×768 with no overlap or cut-off button reported.

Simulations show that lessons end, score and return as planned. They say nothing about what children learn. That is E2.

The new pages use emoji, not paintings, and provisional voices.
