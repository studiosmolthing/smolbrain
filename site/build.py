#!/usr/bin/env python3
"""Build the static SmolBrain site from its template and topic Markdown."""
from argparse import ArgumentParser
from base64 import b64encode
from datetime import date
from urllib.parse import urlsplit
from html import escape
from hashlib import sha256
import json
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

TOPICS = {"mobile": "mobile app", "ai": "AI", "reliability": "Reliability", "design": "System design", "devops": "DevOps", "leetcode": "LeetCode", "patterns": "Design patterns", "leadership": "Leadership", "reading": "Reading"}

def safe_url(raw: str, image=False) -> str | None:
    """Only verified public asset paths, safe hash routes and HTTPS links."""
    if raw.startswith("assets/") and not any(c in raw for c in ("..", "\\", "?", "#")):
        return raw if (ROOT / "site" / raw).is_file() else None
    if not image and raw.startswith("#") and re.fullmatch(r"#[a-zA-Z0-9/_-]+", raw):
        return raw
    if not image and urlsplit(raw).scheme == "https" and urlsplit(raw).netloc:
        return raw
    return None

def inline(value: str) -> str:
    """Escape raw HTML; support only the small content-format subset."""
    pattern = re.compile(r"(!?\[([^\]]+)\]\(([^)]+)\)|`([^`]+)`|\*\*([^*]+)\*\*)")
    result, pos = [], 0
    for match in pattern.finditer(value):
        result.append(escape(value[pos:match.start()]))
        token, label, target, code, bold = match.groups()
        if label is not None:
            is_image = token.startswith("!")
            url = safe_url(target, is_image)
            if not url:
                raise ValueError(f"Unsupported or missing link: {target}")
            if is_image:
                result.append(f'<img class="note-image" src="{escape(url, quote=True)}" alt="{escape(label, quote=True)}" loading="lazy">')
            else:
                result.append(f'<a href="{escape(url, quote=True)}">{escape(label)}</a>')
        elif code is not None:
            result.append("<code>" + escape(code) + "</code>")
        else:
            result.append("<strong>" + escape(bold) + "</strong>")
        pos = match.end()
    result.append(escape(value[pos:]))
    return "".join(result)

def markdown(text: str, prefix="note") -> str:
    """Render trusted Markdown source as escaped, styled HTML."""
    lines = text.splitlines()
    result, i, code_count = [], 0, 0
    def cells(line):
        return [cell.strip() for cell in line.strip().strip("|").split("|")]
    def is_separator(line):
        return "|" in line and all(re.fullmatch(r":?-{3,}:?", c) for c in cells(line))
    def list_item(line):
        return re.match(r"^( *)(?:- |\* )(.*)$", line)
    def render_list(index, depth):
        out = ["<ul>"]
        while index < len(lines):
            item = list_item(lines[index])
            if not item or len(item[1]) < depth:
                break
            if len(item[1]) > depth:
                raise ValueError("Nested list must follow a parent bullet")
            out.append("<li>" + inline(item[2]))
            index += 1
            if index < len(lines) and (child := list_item(lines[index])) and len(child[1]) > depth:
                nested, index = render_list(index, len(child[1]))
                out.append(nested)
            out.append("</li>")
        out.append("</ul>")
        return "".join(out), index
    while i < len(lines):
        line = lines[i]
        if match := re.fullmatch(r"\{\{figure:([a-z0-9-]+)\}\}", line):
            figure = ROOT / "site/blog-figures" / (match[1] + ".html")
            result.append(figure.read_text(encoding="utf-8"))
            i += 1; continue
        if line.startswith("# "):
            i += 1; continue
        if line.startswith("```"):
            language = line[3:].strip() or "text"
            if not re.fullmatch(r"[A-Za-z0-9_+-]+", language):
                raise ValueError("Invalid code language")
            i += 1; code = []
            while i < len(lines) and lines[i].strip() != "```":
                code.append(lines[i]); i += 1
            if i == len(lines):
                raise ValueError("Unclosed fenced code block")
            code_count += 1
            cid = f"{prefix}-code-{code_count}"
            result.append(f'<div class="code-lang">{escape(language)}</div><div class="code-sample"><button type="button" class="copy-btn" data-copy="{cid}">Copy</button><pre class="syntax language-{escape(language)}"><code id="{cid}">{escape(chr(10).join(code))}</code></pre></div>')
        elif i + 1 < len(lines) and "|" in line and is_separator(lines[i+1]):
            headers = cells(line); i += 2
            rows = ["<div class='tablewrap'><table><thead><tr>" + "".join("<th>" + inline(c) + "</th>" for c in headers) + "</tr></thead><tbody>"]
            while i < len(lines) and "|" in lines[i]:
                row = cells(lines[i])
                if len(row) != len(headers):
                    raise ValueError("Table row has wrong number of cells")
                rows.append("<tr>" + "".join(f'<td data-label="{escape(h, quote=True)}">' + inline(c) + "</td>" for h, c in zip(headers, row)) + "</tr>")
                i += 1
            rows.append("</tbody></table></div>")
            result.append("".join(rows)); continue
        elif re.match(r"^\d+\. ", line):
            ordered = ["<ol>"]
            while i < len(lines) and (number := re.match(r"^\d+\. (.*)$", lines[i])):
                ordered.append("<li>" + inline(number[1]) + "</li>"); i += 1
            result.append("".join(ordered) + "</ol>"); continue
        elif (item := list_item(line)):
            nested, i = render_list(i, len(item[1])); result.append(nested); continue
        elif line.startswith("## "):
            result.append("<h2>" + inline(line[3:]) + "</h2>")
        elif line.startswith("### "):
            result.append("<h3>" + inline(line[4:]) + "</h3>")
        elif line.strip():
            result.append("<p>" + inline(line.strip()) + "</p>")
        i += 1
    return "\n".join(result)

def blog_posts():
    posts = []
    allowed = {"title","date","topic","emoji","summary","intro","status","read_minutes","order","layout"}
    for file in sorted((ROOT / "blog/posts").glob("*.md")):
        slug = file.stem
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
            raise ValueError(f"Invalid blog slug: {slug}")
        raw = file.read_text(encoding="utf-8")
        if not raw.startswith("---\n") or "\n---\n" not in raw[4:]:
            raise ValueError(f"Missing front matter: {file.name}")
        front, body = raw[4:].split("\n---\n",1)
        meta = dict(line.split(": ", 1) for line in front.splitlines())
        if set(meta) - allowed or not {"title","date","topic","emoji","summary","status","read_minutes"} <= set(meta):
            raise ValueError(f"Invalid blog metadata: {file.name}")
        day = date.fromisoformat(meta["date"])
        if meta["topic"] not in TOPICS or meta["status"] not in ("Draft","Published") or int(meta["read_minutes"]) < 1:
            raise ValueError(f"Invalid topic, status or read time: {file.name}")
        meta.update(slug=slug, day=day, order=int(meta.get("order", 0)), body=body)
        posts.append(meta)
    return sorted(posts, key=lambda p: (-p["day"].toordinal(),p["order"],p["slug"]))

AI_SKILLS = (
    ("morning", "☀", "Morning digest", "PRs + alerts → daily digest"),
    ("buddy", "⇄", "Independent review", "Second agent → fresh feedback"),
    ("improve", "↻", "Learn from mistakes", "Reflect → refine the workflow"),
    ("review", "✓", "Code review", "PR diff → actionable fixes"),
    ("rfc", "▤", "Engineering RFCs", "Requirement → proposed design"),
)


def skill_cards(skills):
    return '<div class="skill-grid">' + "".join(
        f'<a class="skill-button" href="#skill/{slug}"><span class="skill-symbol" aria-hidden="true">{escape(icon)}</span>'
        f'<span><strong>/{slug}</strong><small>{escape(purpose)}</small><span class="skill-example">{escape(example)}</span></span>'
        '<span class="skill-next" aria-hidden="true">›</span></a>'
        for slug, icon, purpose, example in skills
    ) + '</div>'


def post_icon(post):
    """Metadata icon: a checked local SVG, or the post's existing emoji."""
    path = ROOT / "site/blog-icons" / (post["slug"] + ".svg")
    icon = path.read_text(encoding="utf-8").strip() if path.is_file() else escape(post["emoji"])
    return f'<span class="meta-pixel" aria-hidden="true">{icon}</span>'


def post_card(post):
    title, summary = (escape(post[k]) for k in ("title","summary"))
    slug, topic, day = post["slug"], post["topic"], post["day"]
    display_date = f"{day.day} {day.strftime('%b %Y')}"
    status = escape(post["status"])
    minutes = int(post["read_minutes"])
    return (f'<a class="post-card post-{topic}" href="#post-{slug}" data-date="{day.isoformat()}" data-topic="{topic}">'
            f'<div class="post-info"><div class="post-copy"><div class="post-title-line"><h3>{title}</h3></div>'
            f'<div class="post-tag-row">{post_icon(post)}<span class="post-tag">{TOPICS[topic]}</span></div><p>{summary}</p><div class="post-meta"><span class="byline">Written by CEO</span><span>·</span><time datetime="{day.isoformat()}">{display_date}</time><span>·</span><span>Est. {minutes} min read</span><span>·</span><span>{status}</span></div></div></div></a>')

def article_header(post, title, intro, status, display_date):
    topic = post["topic"]
    return (f'<div class="article-heading"><div class="article-heading-row">'
            f'<h1>{title}</h1>'
            '<button type="button" class="bookmark" aria-label="Bookmark article" aria-pressed="false">♡ Save</button></div>'
            f'<div class="article-heading-meta">{post_icon(post)}<span class="post-tag post-{topic}">{TOPICS[topic]}</span>'
            f'<p class="post-meta article-meta"><span class="byline">Written by CEO</span>'
            f'<time datetime="{post["day"].isoformat()}">{display_date}</time>'
            f'<span>Est. {int(post["read_minutes"])} min read</span><span class="chip">{status}</span></p></div>'
            f'<p class="article-intro">{intro}</p></div>')


def post_detail(post):
    slug, day = post["slug"], post["day"]
    title, intro, status = (escape(post.get(k, post["summary"] if k == "intro" else "")) for k in ("title","intro","status"))
    display_date = f"{day.day} {day.strftime('%b %Y')}"
    if post.get("layout") == "cards":
        return card_article(post, title, intro, status, display_date)
    return (f'<div class="detail" id="post-{slug}"><a class="back" href="#blog">← Back to blog</a>'
            + article_header(post, title, intro, status, display_date)
            + f'<div class="panel note-body" id="story-{slug}">{markdown(post["body"],"post-"+slug)}</div></div>')


def compare_code_examples(html):
    """Render adjacent, explicitly labelled Before/After fences in a two-column row."""
    code = r'<div class="code-lang">[^<]+</div>\s*<div class="code-sample">.*?</pre></div>'
    before = r'<p><strong>Before:[^<]+</strong></p>\s*' + code
    after = r'<p><strong>After:[^<]+</strong></p>\s*' + code
    return re.sub(
        r'(' + before + r')\s*(' + after + r')',
        lambda m: '<div class="comparison-pair"><div class="compare-before">' + m[1] +
                  '</div><div class="compare-after">' + m[2] + '</div></div>',
        html, flags=re.S)


def card_article(post, title, intro, status, display_date):
    """Article layout using the existing SmolBrain section components."""
    slug = post["slug"]
    page = f"post-{slug}"
    sections = []
    fenced = False
    for line in post["body"].splitlines():
        if line.startswith("```"):
            fenced = not fenced
        if not fenced and line.startswith("## "):
            sections.append([line[3:].strip(), []])
        elif sections:
            sections[-1][1].append(line)
    palette = ("#B2E0D4", "#DFF0C4", "#F7D3B5", "#BFDCE8", "#EFA9A6")
    blocks = []
    for i, (heading, lines) in enumerate(sections):
        anchor = f"{page}-section-{i+1}"
        color = palette[i % len(palette)]
        label = re.sub(r"^\d+\s*·\s*", "", heading)
        content = chr(10).join(lines)
        content = compare_code_examples(markdown(content, anchor))
        blocks.append(f'<section class="article-section" id="{anchor}" style="--section-color:{color}">'
                      f'<h2 class="section-anchor"><span class="article-number">{i+1:02d}</span>{escape(label)}</h2>'
                      f'<div class="panel note-body">{content}</div></section>')
    return (f'<div class="detail article-home-style" id="{page}">'
            '<a class="back" href="#blog">← Back to blog</a>'
            + article_header(post, title, intro, status, display_date)
            + f'<div class="article-sections" id="story-{slug}">{"".join(blocks)}</div></div>')


def learning_note(note, note_id, topic_slug, topic_title, heading):
    """Build the reusable work-style learning page from plain Markdown sections."""
    intro, sections, current, fenced = [], [], None, False
    for line in note.splitlines():
        if line.startswith("```"):
            fenced = not fenced
        if not fenced and line.startswith("# "):
            continue
        if not fenced and line.startswith("## "):
            current = [line[3:].strip(), []]
            sections.append(current)
        elif current is None:
            intro.append(line)
        else:
            current[1].append(line)
    palette = ("#B2E0D4","#DFF0C4","#F7D3B5","#EFA9A6","#BFDCE8","#E67F8C")
    links, blocks = [], []
    for index, (title, lines) in enumerate(sections):
        anchor = f"{note_id}-section-{index+1}"
        links.append(f'<a class="note-shortcut" style="--note-color:{palette[index%len(palette)]}" href="#{note_id}/{anchor}">{escape(title)}</a>')
        blocks.append(f'<section class="learning-section" id="{anchor}"><h2 class="section-anchor">{escape(title)}</h2><div class="note-body">{markdown(chr(10).join(lines),anchor)}</div></section>')
    return (f'<div class="detail learning-note" id="{note_id}"><a class="back" href="#learning-{topic_slug}">← Learning / {escape(topic_title)}</a>'
            f'<h1>{escape(heading)} <span class="learning-badge">Learning</span></h1><div class="learning-lede">{markdown(chr(10).join(intro),note_id+"-intro")}</div>'
            f'<div class="note-shortcuts">{"".join(links)}</div>{"".join(blocks)}</div>')

def smolpet_frames():
    """Pack the shared sprite timings inline so file previews work without fetch."""
    path = ROOT / "site/assets/tiny-ceo/motion-studio/sprites/v12/manifest.json"
    birds = json.loads(path.read_text(encoding="utf-8"))["birds"]
    actions = {"idle", "sleep", "seed", "scritch", "wiggleBack", "stretch",
               "water", "front", "ticket", "wiggleSide", "melt"}
    data = []
    for name in ("lulu", "coco", "dudu", "bibi", "crow", "myna", "lovebird", "pigeon"):
        bird = birds[name]
        motions = {
            key: [[bird["frames"][str(frame)], ms] for frame, ms in sequence]
            for key, sequence in bird["motions"].items() if key in actions
        }
        data.append({"atlas": bird["atlas"], "motions": motions})
    return json.dumps(data, separators=(",", ":"))


def build(out: Path):
    if out not in (ROOT / ".site", ROOT / "docs"):
        raise ValueError("Output must be .site or docs inside SmolBrain")
    out.mkdir(exist_ok=True)
    template = (ROOT / "site/index.template.html").read_text(encoding="utf-8")
    topics = []
    for slug, title in SECTIONS:
        content = (ROOT / "learning" / slug / "README.md").read_text(encoding="utf-8")
        note_cards, note_pages = [], []
        for path in sorted((ROOT / "learning" / slug / "notes").glob("*.md")):
            if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", path.stem):
                raise ValueError(f"Invalid note slug: {path.name}")
            note = path.read_text(encoding="utf-8")
            heading = next((line[2:].strip() for line in note.splitlines() if line.startswith("# ")), path.stem)
            note_id = f"note-{slug}-{path.stem}"
            note_cards.append(f'<a class="card" href="#{note_id}"><div class="t">{escape(heading)}</div></a>')
            note_pages.append(learning_note(note,note_id,slug,title,heading))
        note_index = '<h2>Notes</h2><div class="grid">' + "".join(note_cards) + "</div>" if note_cards else ""
        topics.append(
            f'<div class="detail" id="learning-{slug}">'
            '<a class="back" href="#home">← Back to knowledge base</a>'
            f'<h1>{escape(title)}</h1><div class="panel note-body">{markdown(content, "learning-"+slug)}</div>{note_index}</div>'
            + "".join(note_pages)
        )
    marker = "<!-- LEARNING_PAGES -->"
    if template.count(marker) != 1:
        raise ValueError("Expected one learning page placeholder")
    template = template.replace(marker, "\n".join(topics))
    posts = blog_posts()
    for name, value in {
        "SMOLPET_FRAMES": smolpet_frames(),
        "BLOG_FILTERS": "".join(
            f'<button type="button" class="topic-filter filter-{key}" data-topic="{key}" aria-pressed="false">{label}</button>'
            for key, label in TOPICS.items() if any(post["topic"] == key for post in posts)
        ),
        "BLOG_HOME_CARDS": "".join(post_card(post) for post in posts[:6]),
        "BLOG_COUNT": str(len(posts)),
        "AI_HOME_SKILLS": skill_cards(AI_SKILLS[:4]),
        "AI_ALL_SKILLS": skill_cards(AI_SKILLS),
        "BLOG_LIST_CARDS": "".join(post_card(post) for post in posts),
        "BLOG_DETAIL_PAGES": "".join(post_detail(post) for post in posts),
    }.items():
        marker = f"<!-- {name} -->"
        if template.count(marker) != 1:
            raise ValueError(f"Expected one {name} placeholder")
        template = template.replace(marker, value)
    (out / "index.html").write_text(template, encoding="utf-8")
    for name in ("style.css", "app.js", "pwa.js", "search.js", "analytics-config.js", "analytics.js", "manifest.webmanifest"):
        shutil.copyfile(ROOT / "site" / name, out / name)
    shutil.copytree(ROOT / "site/assets", out / "assets", dirs_exist_ok=True)
    # Version all public resources so any content change produces a new service worker.
    files = ["index.html", "style.css", "app.js", "pwa.js", "search.js", "analytics-config.js", "analytics.js", "manifest.webmanifest"]
    files += sorted(str(path.relative_to(ROOT / "site")).replace("\\", "/")
                    for path in (ROOT / "site/assets").rglob("*") if path.is_file())
    sw_template = (ROOT / "site/sw.template.js").read_text(encoding="utf-8")
    digest = sha256(sw_template.encode("utf-8"))
    integrity = {}
    for name in files:
        content = (out / name).read_bytes()
        digest.update(name.encode("utf-8"))
        digest.update(content)
        integrity[name] = "sha256-" + b64encode(sha256(content).digest()).decode("ascii")
    worker = sw_template.replace("__CACHE_VERSION__", json.dumps(digest.hexdigest()[:20]))
    optional = [name for name in files if name.startswith("assets/tiny-ceo/motion-studio/sprites/") and name.endswith(".webp")]
    worker = worker.replace("__PRECACHE_FILES__", json.dumps([name for name in files if name not in optional], indent=2))
    worker = worker.replace("__OPTIONAL_FILES__", json.dumps(optional, indent=2))
    worker = worker.replace("__FILE_INTEGRITY__", json.dumps(integrity, indent=2))
    (out / "sw.js").write_text(worker, encoding="utf-8")
    (out / ".nojekyll").touch()
    print(f"Built SmolBrain in {out.name}/")

if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--output", choices=[".site", "docs"], default=".site")
    build(ROOT / parser.parse_args().output)
