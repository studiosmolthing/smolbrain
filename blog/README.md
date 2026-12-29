# Blog

One Markdown file per post in `posts/`. The build generates the homepage carousel, blog list and article page from the same file. Newest dates appear first. Keep drafts here public-safe: drafts are visibly labelled, not private.

## Create a post

Copy an existing post. Choose a unique short filename (the permanent URL slug); set its title, date, topic (`ai`, `reliability`, `design`, `devops`, `leetcode`, `patterns`, `leadership` or `reading`), emoji, one-line summary, status and read time. Use `order` only to break ties on the same date.

Use the [blog writing format](../templates/formats/write-blog.md).

- Context and takeaway
- Before → after, and why
- Approach, example/code or numbered diagram
- Impact, trade-offs, learning and further reading

Use short Markdown headings, bullets, bold keywords, compact tables, fenced code and links. Diagram images live under `site/assets/` with their Mermaid source; reference them as `assets/name.png`.

Run `python3 site/build.py --output docs` and review the result. Ask before publishing.
