"""Validate question files and verify every quote appears verbatim in its source doc.
Usage: check_questions.py [questions/*.json]   (default: all)  -> exit 1 on any error."""
import json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from textutil import norm
root = Path(__file__).resolve().parent.parent
OBJ_COUNT = {1: 7, 2: 6, 3: 6, 4: 5, 5: 6, 6: 8, 7: 5}
TYPES = {"duel": (4, 1), "scenario": (4, 1), "multi": (5, 2)}  # options, answers
docs = {d["id"]: d for d in json.load(open(root / "docs" / "index.json"))}
doc_text = {}
files = [Path(a) for a in sys.argv[1:]] or sorted((root / "questions").glob("*.json"))
errors, seen, total = [], set(), 0
for f in files:
    try: qs = json.load(open(f))
    except Exception as e: errors.append(f"{f.name}: invalid JSON: {e}"); continue
    for q in qs:
        total += 1
        qid = q.get("id", "?"); e = lambda m: errors.append(f"{f.name} {qid}: {m}")
        if qid in seen: e("duplicate id")
        seen.add(qid)
        for k in ["id", "section", "objective", "type", "difficulty", "prompt", "options", "answer", "explain", "distractors", "quote", "source"]:
            if k not in q: e(f"missing {k}")
        if any(k not in q for k in ["section", "type", "options", "answer", "source", "quote"]): continue
        if q["section"] not in OBJ_COUNT: e("bad section"); continue
        if not 1 <= q.get("objective", 0) <= OBJ_COUNT[q["section"]]: e("bad objective")
        if q["type"] not in TYPES: e("bad type"); continue
        n_opt, n_ans = TYPES[q["type"]]
        if len(q["options"]) != n_opt: e(f"needs {n_opt} options")
        if len(set(q["answer"])) != n_ans or not all(0 <= a < len(q["options"]) for a in q["answer"]): e(f"needs {n_ans} valid answer index(es)")
        if q.get("difficulty") not in (1, 2, 3): e("difficulty must be 1-3")
        if q["type"] == "multi" and "choose two" not in q["prompt"].lower(): e("multi prompt must say (Choose two.)")
        wrong = {str(i) for i in range(len(q["options"])) if i not in q["answer"]}
        if set(q.get("distractors", {})) != wrong: e(f"distractors must explain exactly options {sorted(wrong)}")
        if any(re.search(r"all of the above|none of the above", o, re.I) for o in q["options"]): e("no all/none of the above")
        if q["source"] not in docs: e(f"unknown source {q['source']}"); continue
        if q["source"] not in doc_text: doc_text[q["source"]] = norm((root / docs[q["source"]]["file"]).read_text())
        if len(q["quote"]) < 40: e("quote too short (<40 chars)")
        elif norm(q["quote"]) not in doc_text[q["source"]]: e(f"quote not found in {q['source']}: {q['quote'][:70]}…")
print(f"{total} questions in {len(files)} files, {len(errors)} errors")
for x in errors: print("  -", x)
sys.exit(1 if errors else 0)
