"""Print a cached doc as compact plain text (for writing questions). Usage: readable.py <doc-id> [max_chars]"""
import re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from textutil import plain
root = Path(__file__).resolve().parent.parent
t = plain((root / "docs" / f"{sys.argv[1]}.md").read_text())
t = re.sub(r"(?s)Access requirements.*?(?=\n[A-Z][^\n]{3,80}\n\n)", "", t, count=1)
t = re.sub(r"\n\s*\n+", "\n", t)
print(t[: int(sys.argv[2]) if len(sys.argv) > 2 else 6000])
