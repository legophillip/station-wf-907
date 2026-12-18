"""Merge questions/*.json + objectives into app/bank.json and bump the service-worker cache version.
--skip-check builds without validating (local testing only)."""
import json, re, subprocess, sys, time
from pathlib import Path
root = Path(__file__).resolve().parent.parent
if "--skip-check" not in sys.argv and subprocess.run([sys.executable, "-I", str(root / "tools" / "check_questions.py")]).returncode:
    sys.exit("fix question errors first")
docs = {d["id"]: d["url"] for d in json.load(open(root / "docs" / "index.json"))}
DECKS = {
 1: ("Command Deck", "The Permission Kraken", "kraken"),
 2: ("Intake Bay", "Calculated-Field Gremlin", "gremlin"),
 3: ("Strategy Bridge", "The Overallocation Ogre", "ogre"),
 4: ("Proof Lab", "The Orphaned Proof Ghost", "ghost"),
 5: ("Sensor Array", "The Report Hydra", "hydra"),
 6: ("Engine Room", "The Governance Golem", "golem"),
 7: ("Diplomacy Deck", "The Change-Resistant Yeti", "yeti"),
}
# Short titles for the learning path, one per objective (same order as objectives.md).
TOPICS = {
 1: ["Sharing & access", "Group vs system statuses", "Kick-Starts", "Auto-provisioning users", "Groups & Teams in a profile", "Boards configuration", "Group administration"],
 2: ["Setting up work allocation", "Passing values to project forms", "Fixing report & calc errors", "Template building blocks", "Access & logic on multiple forms", "Multi-object calculated fields"],
 3: ["Capturing scope changes", "Portfolio scorecard views", "Managing risk", "Resourcing top priorities", "Fully staffing projects", "Why a user is overallocated"],
 4: ["Documents vs proofing", "Proof viewer & markup", "File editing & permissions", "External document storage", "Connecting AEM"],
 5: ["Combining columns", "Wildcard filters", "Parent-child reporting", "Reports that drive work", "Adoption reporting", "Field types in reports"],
 6: ["Campaign deliverables", "Prioritizing & justifying work", "Financials & billing rates", "Workflows & approvals", "Admin governance when expanding", "Expanding to new teams", "Boards progress", "System & group admin governance"],
 7: ["Cross-functional rollout", "Adapting in-flight workflows", "Hard-to-change settings", "Change management", "Multi-team efficiency"],
}
sections, cur = [], None
for line in (root / "objectives.md").read_text().splitlines():
    m = re.match(r"## Section (\d): (.+) \((\d+)%\)", line)
    if m:
        n = int(m.group(1)); deck, boss, sprite = DECKS[n]
        cur = {"n": n, "name": m.group(2), "weight": int(m.group(3)), "deck": deck, "boss": boss, "sprite": sprite, "objectives": [], "topics": TOPICS[n]}
        sections.append(cur)
    elif cur and line.startswith("- "):
        cur["objectives"].append(line[2:].strip())
questions, learn = [], []
for f in sorted((root / "questions").glob("*.json")):
    for q in json.load(open(f)):
        q["url"] = docs[q["source"]]
        (learn if f.name.startswith("learn-") else questions).append(q)
version = time.strftime("%Y%m%d-%H%M%S")
json.dump({"version": version, "sections": sections, "questions": questions, "learn": learn}, open(root / "app" / "bank.json", "w"), separators=(",", ":"))
sw = root / "app" / "sw.js"
sw.write_text(re.sub(r'const VERSION = "[^"]*";', f'const VERSION = "{version}";', sw.read_text()))
print(f"bank.json: {len(questions)} questions, {len(learn)} briefings, version {version}")
for s in sections:
    print(f"  S{s['n']} {s['deck']:16} {sum(q['section']==s['n'] for q in questions):4} q ({sum(q['section']==s['n'] and q['difficulty']==1 for q in questions)} short), {sum(c['section']==s['n'] for c in learn):3} briefings")
