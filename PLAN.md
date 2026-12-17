# Station WF-907 — gamified study app for AD0-E907

Goal: pass AD0-E907 (53 questions, 35 to pass, 106 min) in 2–3 months by studying on an iPhone, using Adobe's exact wording.

## Theme
Retro pixel space station. You are the new admin of *Station WF-907*, and each exam section is a deck to repair:

| Deck | Section | Boss |
|---|---|---|
| Command Deck | 1 Admin & setup 17% | The Permission Kraken |
| Intake Bay | 2 Intake & forms 13% | Calculated-Field Gremlin |
| Strategy Bridge | 3 Portfolio/program/resource 13% | Overallocation Ogre + Scope Creep |
| Proof Lab | 4 Docs & proofing 13% | The Orphaned Proof Ghost |
| Sensor Array | 5 Reporting 11% | Report Hydra |
| Engine Room | 6 Methodology 22% | Governance Golem |
| Diplomacy Deck | 7 Consulting 11% | The Change-Resistant Yeti |

Ranks: Cadet → Requestor → Contributor → Planner → Group Admin → System Admin → Core Developer Expert.

## Game loop
- **Daily mission:** 10 cards (reviews due + new), with XP, streaks and 1 streak freeze per week.
- **Card types:**
  - *Word Duel:* pick the exact Workfront term or best-practice sentence.
  - *Scenario:* "Given a scenario…", medium-hard, with plausible distractors.
  - *Multi-select:* "choose 2", like the real exam.
- **After each answer:** why it is right, why each distractor is wrong, a quote from the doc and a link.
- **Spaced repetition (Leitner boxes)** per card, mastery per objective, and a **predicted score out of 53** on the home screen.
- **Bosses:**
  - Each deck has a boss with 7–12 questions. Score at least 66% twice and the deck is repaired.
  - The final boss is a full 53-question mock, timed at 106 min and weighted by section.
- **Missed-questions pile:** every wrong answer goes into a pile ("Hull breaches") you have to clear.

## Content
- Sources: the 59 prep-guide pages (study-resources.md), plus related Experience League pages where needed.
- The bank is weighted toward Workfront project/portfolio/resource management: Section 3, plus Section 6 financials, approvals and campaign tracking.
- Target: about 500 questions. Every question stores a doc link and a quoted source sentence. A script checks that each quote really appears in the cached doc text, so no made-up wording slips in.
- No exam braindumps (NDA).
- Flag button on every card, so I can fix bad questions.

## Tech
- Static web app (vanilla JS, no build step), added to the iPhone home screen and working offline.
- Hosted on GitHub Pages from a personal public repo.
- Progress is saved on the phone, with an export/import backup button.

## Phases
1. Cache the doc pages as text (docs/).
2. App with about 40 sample questions → you try it on the phone and give feedback on feel and difficulty.
3. Full question bank in batches (weakest sections first), verified by the quote checker.
4. Mock exam, bosses, polish. Then the official Adobe practice test as a check.
