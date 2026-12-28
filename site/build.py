#!/usr/bin/env python3
"""Build the static SmolBrain site from its template and topic Markdown."""
from argparse import ArgumentParser
from html import escape
from pathlib import Path
import re
import shutil

ROOT = Path(__file__).resolve().parents[1]
SECTIONS = [
    ("reading", "Reading"),
    ("leetcode", "LeetCode"),
    ("system-design", "System design"),
    ("design-patterns", "Design patterns"),
    ("devops", "DevOps"),
]

def markdown(text: str) -> str:
    """Render the small safe Markdown subset used by the learning notes."""
    result, in_list = [], False
    def inline(s):
        return re.sub(r"`([^`]+)`", r"<code>\1</code>", escape(s))
    for line in text.splitlines():
        line = line.strip()
        if line.startswith("# "):
            continue  # detail page supplies its title
        if line.startswith("- "):
            if not in_list:
                result.append("<ul>")
                in_list = True
            result.append("<li>" + inline(line[2:]) + "</li>")
            continue
        if in_list:
            result.append("</ul>")
            in_list = False
        if line.startswith("## "):
            result.append("<h2>" + inline(line[3:]) + "</h2>")
        elif line:
            result.append("<p>" + inline(line) + "</p>")
    if in_list:
        result.append("</ul>")
    return "\n".join(result)

def build(out: Path):
    if out not in (ROOT / ".site", ROOT / "docs"):
        raise ValueError("Output must be .site or docs inside SmolBrain")
    out.mkdir(exist_ok=True)
    template = (ROOT / "site/index.template.html").read_text(encoding="utf-8")
    topics = []
    for slug, title in SECTIONS:
        content = (ROOT / "learning" / slug / "README.md").read_text(encoding="utf-8")
        topics.append(
            f'<div class="detail" id="learning-{slug}">'
            '<a class="back" href="#home">← Back to knowledge base</a>'
            f'<h1>{escape(title)}</h1><div class="panel">{markdown(content)}</div></div>'
        )
    marker = "<!-- LEARNING_PAGES -->"
    if template.count(marker) != 1:
        raise ValueError("Expected one learning page placeholder")
    (out / "index.html").write_text(template.replace(marker, "\n".join(topics)), encoding="utf-8")
    for name in ("style.css", "app.js"):
        shutil.copyfile(ROOT / "site" / name, out / name)
    shutil.copytree(ROOT / "site/assets", out / "assets", dirs_exist_ok=True)
    (out / ".nojekyll").touch()
    print(f"Built SmolBrain in {out.name}/")

if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--output", choices=[".site", "docs"], default=".site")
    build(ROOT / parser.parse_args().output)
