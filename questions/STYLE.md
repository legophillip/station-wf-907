# Question writing guide (AD0-E907)

The goal is to train for an Adobe exam that rewards **knowing Adobe's exact terms and best-practice wording**, at a **medium-hard** level for someone with roughly 2 years of hands-on Workfront experience.

## Rules
1. **Base every question on a cached doc** in `docs/` (see `docs/index.json`). Read it with `python3 -I tools/readable.py <doc-id> [chars]`. Do not rely on memory for facts.
   - If a needed page isn't cached, add it from the local clone: `python3 -I tools/add_doc.py <section> quicksilver/...md`. Search for pages with `grep -ril` under `downloads/workfront.en/help`.
2. **`quote`** must be 40 or more characters copied verbatim from the source doc (one or two sentences). It must prove the correct answer. Markdown and whitespace differences are fine, because the checker normalizes them. Don't quote from inside tables, since those rarely match.
3. **Use Adobe's terms exactly** as the docs write them: Kick-Starts, Access Level, Layout Template, Request Queue, Queue Topic, Routing Rule, Business Case, Portfolio Optimizer, Resource Planner, Workload Balancer, Baseline, Change Order, Milestone Path, Approval Process, Job Role, Billing Rate, Group administrator, and so on.
4. **Make the distractors plausible**: real Workfront features or settings, used in the wrong place. Mix up near-synonyms (Resource Planner vs Workload Balancer, Baseline vs Change Order, group status vs system status, Team vs Group). No joke answers, and no "All/None of the above".
5. **Mix of types:**
   - `scenario`: "Given a scenario…" style, 2–4 sentences of business context. 4 options, 1 answer. About 60% of questions.
   - `duel`: short. Pick the exact term, setting or best-practice sentence. 4 options, 1 answer. About 25%.
   - `multi`: 5 options, 2 answers, and the prompt ends with "(Choose two.)". About 15%.
6. **Difficulty** goes from 1 to 3. Aim for mostly 2, with about 30% at 3. No 1s unless it's a pure vocabulary check.
7. **`explain`** (1–2 sentences) says why the answer is right. **`distractors`** has an entry for every wrong option index (as a string key) with a short reason it's wrong. This is where the learning happens.
8. **Options should be similar in length.** The correct one must not be the longest or the most detailed. Vary which index is correct; the app shuffles options anyway.
9. **`objective`** is the 1-based number of the objective within its section in `objectives.md`.
10. **IDs** look like `s<section>-<topic>-<nnn>`, e.g. `s3-po-001`, and must be unique.
11. **Never** reproduce real exam questions or braindumps. Write original questions from the docs only.
12. **Reply in plain language:** no em dashes, no filler.

Look at `questions/s1-examples.json` for the expected format and tone.
Run `python3 -I tools/check_questions.py questions/<yourfile>.json` and fix any errors before you finish.

## Beginner content: briefing cards + short questions (added 2026-12-17)
The learner found the scenario questions too long and wants to **learn first**. Beginner content has two parts:

**Briefing cards** go in `questions/learn-<name>.json`. See `questions/learn-examples.json`.
- `term`: the Adobe term as the docs write it (≤45 characters).
- `plain`: the teaching text, in your own simple words: **2–4 sentences, 150–560 characters**. Say what it is, how it works or where you find it in Workfront, and the rule, limit or common mix-up the exam likes to test. Use the exact Adobe terms and avoid other jargon.
- `fact`: one or two sentences copied verbatim from the doc (40–280 characters). This is "the exam wording" the learner should recognise.
- One card = one idea. Prefer the terms and rules the exam objectives touch.

**Short questions** test a briefing card right after the learner reads it. They are `difficulty: 1`, `type: "duel"`, and have a `"learn": "<card id>"` field.
- The prompt is one short question (≤140 characters, ideally under 80). No story or scenario.
- 4 options of 2–8 words each (≤60 characters). Distractors are real Workfront terms or plausible wrong rules.
- `explain` is 1 sentence. Each `distractors` entry is ≤1 short sentence.
- Every briefing card gets 1 or 2 short questions, worded differently (e.g. term → meaning, and meaning → term).

See `s1-ks-b01` in `questions/s1-examples.json`.

## Learning path (added 2026-12-18)
The app now has a **path** that goes topic by topic. One topic = one exam objective (see `objectives.md`), in order S1 obj 1 → S7 obj 5.
- For each topic, the briefing cards with that `section` + `objective` are shown **in file order**. Order them as a lesson: basics first, then rules, then exceptions and mix-ups.
- The cards for a topic together must **teach everything needed to answer that objective's exam questions**, usually 4–8 cards per objective. One card = one idea.
- After the cards, the learner takes the topic quiz: the short questions (`learn` linked) plus the objective's scenario questions.
- Files: `questions/learn-s<N>.json` (cards) and `questions/s<N>.json` (questions). Each section has its own files.
