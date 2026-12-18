"""Copy extra pages from the Adobe docs clone into docs/ and register them. Usage: add_doc.py <section> <path-under-help/> ..."""
import fcntl, json, sys
from pathlib import Path
root = Path(__file__).resolve().parent.parent
repo = root / "downloads" / "workfront.en"
idx_path = root / "docs" / "index.json"
lock = open(root / "docs" / ".lock", "w"); fcntl.flock(lock, fcntl.LOCK_EX)  # several writers may run at once
index = json.load(open(idx_path)); known = {d["id"] for d in index}
section = int(sys.argv[1])
for rel in sys.argv[2:]:
    rel = rel.removeprefix("help/")
    src = repo / "help" / rel
    slug = src.stem
    if slug in known: print("exists", slug); continue
    url = f"https://github.com/AdobeDocs/workfront.en/blob/main/help/{rel}"
    (root / "docs" / f"{slug}.md").write_text(f"<!-- source: {url} -->\n" + src.read_text())
    index.append({"id": slug, "url": url, "section": section, "file": f"docs/{slug}.md"}); known.add(slug)
    print("added", slug)
json.dump(index, open(idx_path, "w"), indent=1)
