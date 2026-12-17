# Station WF-907

A gamified study app for the **Adobe Workfront Core Developer Expert (AD0-E907)** exam, built for the iPhone home screen.

- `app/`: the web app (static files, works offline). Published to GitHub Pages.
- `questions/*.json`: the question bank. `questions/STYLE.md` has the writing rules.
- `docs/`: cached Adobe Experience League source pages (Markdown from AdobeDocs/workfront.en), plus `index.json`.
- `objectives.md`, `study-resources.md`: the exam objectives and the reading list from the official prep guide.
- `tools/`:
  - `check_questions.py` checks every question's format and verifies its quote against the source doc.
  - `build_app.py` builds `app/bank.json`.
  - `add_doc.py` caches extra doc pages.

Rebuild after editing questions: `python3 -I tools/build_app.py`
Local test: `cd app && python3 -m http.server 8907`

The questions are original and based only on the public Adobe documentation. They are not exam questions.
