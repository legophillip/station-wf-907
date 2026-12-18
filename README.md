# Station WF-907

A gamified study app for the **Adobe Workfront Core Developer Expert (AD0-E907)** exam, built for the iPhone home screen.

- `app/`: the web app (static files, works offline). Published to GitHub Pages.
- `questions/learn-s<N>.json` (briefing cards) and `questions/s<N>.json` (questions), one pair per exam section. `questions/STYLE.md` has the writing rules.
- In the app:
  - **Learning path:** one topic per exam objective. Each topic has lesson cards (in file order) and then a quiz, and 66% clears it. Topic titles are in `TOPICS` in `tools/build_app.py`.
  - **Companion:** a critter that levels with total XP and evolves at Lv 10 and 25. Correct answers raise the stat of their section (+2 in training). Cleared topics teach it moves.
  - **Flags:** flags are saved through an in-app form, not `prompt()`, which iOS home-screen apps suppress. They are listed in Settings.
- `docs/`: cached Adobe Experience League source pages (Markdown from AdobeDocs/workfront.en), plus `index.json`.
- `objectives.md`, `study-resources.md`: the exam objectives and the reading list from the official prep guide.
- `tools/`:
  - `check_questions.py` checks every question's format and verifies its quote against the source doc.
  - `build_app.py` builds `app/bank.json`.
  - `add_doc.py` caches extra doc pages.

Rebuild after editing questions: `python3 -I tools/build_app.py`
Local test: `cd app && python3 -m http.server 8907` (`build_app.py --skip-check` builds without validation)

The questions are original and based only on the public Adobe documentation. They are not exam questions.
