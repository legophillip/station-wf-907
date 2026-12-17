"""Shared helpers: turn Adobe doc Markdown into plain comparable text."""
import re

def plain(md: str) -> str:
    md = re.sub(r"<!--.*?-->", "", md, flags=re.S)
    md = re.sub(r"\[!(?:DNL|UICONTROL)\s+([^\]]*)\]", r"\1", md)        # Adobe UI/brand markers
    md = md.replace("&nbsp;", " ")
    md = re.sub(r"^\s*---.*?\n---", "", md, count=1, flags=re.S)    # frontmatter
    md = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", md)                     # images
    md = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", md)                 # links
    md = re.sub(r"\{[#.][^}]*\}", "", md)                            # {#anchor} {.class}
    md = re.sub(r"<[^>]+>", " ", md)                                  # html
    md = re.sub(r">\s*\[!\w+\]", "", md)                              # >[!NOTE]
    md = md.replace("**", "").replace("`", "")
    md = re.sub(r"(?m)^\s*[>#*\-|]+\s?", "", md)
    return md

def norm(s: str) -> str:
    s = plain(s).lower()
    s = s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"').replace("–", "-").replace("—", "-")
    s = re.sub(r"[_*]", "", s)
    return re.sub(r"\s+", " ", s).strip()
