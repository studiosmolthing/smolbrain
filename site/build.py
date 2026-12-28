#!/usr/bin/env python3
"""Build the local knowledge site from Markdown; no external dependencies."""
from pathlib import Path
from html import escape
import re
import shutil

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / ".site"
SECTIONS = [
    ("reading", "Reading", "Source notes and takeaways", "01", "mint"),
    ("leetcode", "Algorithms", "Practical problem-solving", "02", "peach"),
    ("system-design", "System design", "Architecture and trade-offs", "03", "green"),
    ("design-patterns", "Design patterns", "Reusable solutions", "04", "rose"),
    ("ai", "AI & workflows", "Learning and experiments", "05", "mint"),
    ("leadership", "Leadership", "Grow teams and decisions", "06", "green"),
    ("devops", "DevOps", "Delivery and reliability", "07", "peach"),
]

def markdown(text):
    """Render the small, safe Markdown subset used in starter learning notes."""
    result, in_list = [], False
    def inline(s):
        s = escape(s)
        return re.sub(r"`([^`]+)`", r"<code>\1</code>", s)
    for line in text.splitlines():
        line = line.strip()
        if line.startswith("- "):
            if not in_list:
                result.append("<ul>"); in_list = True
            result.append("<li>" + inline(line[2:]) + "</li>")
            continue
        if in_list:
            result.append("</ul>"); in_list = False
        if line.startswith("# "):
            result.append("<h1>" + inline(line[2:]) + "</h1>")
        elif line.startswith("## "):
            result.append("<h2>" + inline(line[3:]) + "</h2>")
        elif line:
            result.append("<p>" + inline(line) + "</p>")
    if in_list:
        result.append("</ul>")
    return "\n".join(result)

def chrome(content, title, active=None, depth=0):
    prefix = "../" if depth else ""
    root_link = prefix + "index.html"
    sidebar = f'<a class="nav-overview {"active" if not active else ""}" href="{root_link}">⌂ &nbsp; Overview</a>'
    sidebar += '<p class="nav-heading">LEARNING</p>'
    for slug, name, _, num, _ in SECTIONS:
        sidebar += f'<a class="nav-item {"active" if active == slug else ""}" href="{prefix}learning/{slug}.html"><span>{num}</span>{escape(name)}</a>'
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><title>{escape(title)} | SmolBrain</title>
<link rel="stylesheet" href="{prefix}style.css"></head>
<body><a class="skip" href="#content">Skip to content</a><header class="topbar">
<a class="brand" href="{root_link}"><span class="logo" aria-hidden="true">s</span><span><b>smolbrain</b><small>STUDIO SMOLTHING</small></span></a>
<div class="top-actions"><span class="tag">Knowledge base</span><button id="theme" aria-label="Toggle color theme">☾ <span>Theme</span></button></div></header>
<div class="layout"><aside class="sidebar"><nav aria-label="Learning topics">{sidebar}</nav><div class="side-note"><span class="dot"></span> Local starter<br><small>Learn · apply · share</small></div></aside>
<main id="content">{content}<footer>StudioSmolthing · Original learning notes and experiments</footer></main></div>
<script>(()=>{{const key='smolbrain-theme';const saved=localStorage.getItem(key);let theme=saved||'light';document.documentElement.dataset.theme=theme;const button=document.querySelector('#theme');function label(){{button.innerHTML=theme==='dark'?'☀ <span>Light</span>':'☾ <span>Dark</span>';button.setAttribute('aria-pressed',theme==='dark')}}label();button.addEventListener('click',()=>{{theme=theme==='dark'?'light':'dark';document.documentElement.dataset.theme=theme;localStorage.setItem(key,theme);label()}})}})();</script></body></html>"""

def build():
    OUT.mkdir(exist_ok=True)
    (OUT / "learning").mkdir(exist_ok=True)
    shutil.copyfile(ROOT / "site" / "style.css", OUT / "style.css")
    cards = ""
    for slug, name, desc, num, tone in SECTIONS:
        cards += f'<a class="card {tone}" href="learning/{slug}.html"><span class="card-num">{num}</span><div><h2>{escape(name)}</h2><p>{escape(desc)}</p></div><span class="card-arrow" aria-hidden="true">→</span></a>'
        text = (ROOT / "learning" / slug / "README.md").read_text(encoding="utf-8")
        detail = f'<a class="back" href="../index.html">← All topics</a><div class="breadcrumb">LEARNING / {escape(name).upper()}</div><article class="article">{markdown(text)}</article>'
        (OUT / "learning" / f"{slug}.html").write_text(chrome(detail, name, slug, 1), encoding="utf-8")
    home = f"""<div class="breadcrumb">STUDIO / LEARNING</div>
<section class="hero"><div><span class="eyebrow">A SMALL SPACE FOR BIG IDEAS</span><h1>Learn by building<span>.</span></h1><p>Reading notes, engineering patterns and experiments. Turn curiosity into code, then share what you learned.</p><a class="cta" href="learning/reading.html">Start with reading <span>→</span></a></div><div class="hero-art" aria-hidden="true"><span class="chip mint-art">learn</span><span class="chip peach-art">apply</span><span class="chip rose-art">share</span><span class="sparkle">✦</span></div></section>
<div class="section-title"><div><h2>Explore learning</h2><p>Seven areas to grow your engineering craft.</p></div><span class="count">7 topics</span></div>
<div class="cards">{cards}</div><section class="wide-note"><span>YOUR WORKFLOW</span><b>Read → take notes → practice → build → explain → improve</b><p>This is a starter knowledge base. Add your own source links, examples and takeaways as you learn.</p></section>"""
    (OUT / "index.html").write_text(chrome(home, "Overview"), encoding="utf-8")
    print(f"Built {len(SECTIONS) + 1} pages in {OUT.name}/")

if __name__ == "__main__":
    build()
