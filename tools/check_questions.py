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
def doc(src):
    if src not in doc_text: doc_text[src] = norm((root / docs[src]["file"]).read_text())
    return doc_text[src]
# Briefing (learn) cards: questions/learn-*.json
learn_ids = set()
for f in sorted((root / "questions").glob("learn-*.json")):
    try: cards = json.load(open(f))
    except Exception as e: errors.append(f"{f.name}: invalid JSON: {e}"); continue
    for c in cards:
        cid = c.get("id", "?"); e = lambda m: errors.append(f"{f.name} {cid}: {m}")
        if cid in learn_ids or cid in seen: e("duplicate id")
        learn_ids.add(cid)
        for k in ["id", "section", "objective", "term", "plain", "fact", "source"]:
            if k not in c: e(f"missing {k}")
        if c.get("section") not in OBJ_COUNT or not 1 <= c.get("objective", 0) <= OBJ_COUNT.get(c.get("section"), 0): e("bad section/objective")
        if len(c.get("term", "")) > 45: e("term too long (>45)")
        pl = c.get("plain", "")
        if not 150 <= len(pl) <= 560: e(f"plain must be 150-560 chars, 2-4 sentences ({len(pl)})")
        elif len(re.findall(r"[.!?](?:\s|$)", pl)) < 2: e("plain needs at least 2 sentences")
        fact = c.get("fact", "")
        if not 40 <= len(fact) <= 280: e("fact must be 40-280 chars")
        elif c.get("source") not in docs: e(f"unknown source {c.get('source')}")
        elif norm(fact) not in doc(c["source"]): e(f"fact not found in {c['source']}: {fact[:70]}…")
files = [f for f in files if not f.name.startswith("learn-")]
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
        if q.get("difficulty") == 1:   # beginner cards must stay short
            if len(q["prompt"]) > 140: e(f"difficulty 1 prompt too long ({len(q['prompt'])}>140)")
            if any(len(o) > 60 for o in q["options"]): e("difficulty 1 options must be <=60 chars")
            if q["type"] == "multi": e("difficulty 1 cannot be multi")
        if "learn" in q and q["learn"] not in learn_ids: e(f"unknown learn card {q['learn']}")
        if q["source"] not in docs: e(f"unknown source {q['source']}"); continue
        if len(q["quote"]) < 40: e("quote too short (<40 chars)")
        elif norm(q["quote"]) not in doc(q["source"]): e(f"quote not found in {q['source']}: {q['quote'][:70]}…")
print(f"{len(learn_ids)} briefing cards, {total} questions in {len(files)} files, {len(errors)} errors")
for x in errors: print("  -", x)
sys.exit(1 if errors else 0)
