"""Copy the prep-guide source pages (Markdown) into docs/ and write docs/index.json."""
import json, re, sys, urllib.request
from pathlib import Path
root = Path(__file__).resolve().parent.parent
repo = root / "downloads" / "workfront.en"
sections, cur = {}, None
for line in (root / "study-resources.md").read_text().splitlines():
    m = re.match(r"## Section (\d)", line)
    if m: cur = int(m.group(1))
    for u in re.findall(r"\]\((https://experienceleague[^)]+)\)", line):
        if cur: sections.setdefault(u, cur)
index = []
for line in (root / "scratch" / "url_map.tsv").read_text().splitlines():
    url, gh = line.split("\t")
    slug = url.rstrip("/").split("/")[-1]
    m = re.match(r"https://github.com/AdobeDocs/([^/]+)/(.+)", gh)
    name, path = m.groups()
    if name == "workfront.en":
        text = (repo / path).read_text()
    else:
        raw = f"https://raw.githubusercontent.com/AdobeDocs/{name}/main/{path}"
        text = urllib.request.urlopen(raw).read().decode()
    (root / "docs" / f"{slug}.md").write_text(f"<!-- source: {url} -->\n" + text)
    index.append({"id": slug, "url": url, "section": sections.get(url), "file": f"docs/{slug}.md"})
json.dump(index, open(root / "docs" / "index.json", "w"), indent=1)
print(len(index), "docs;", sum(1 for d in index if d["section"] is None), "without section")
