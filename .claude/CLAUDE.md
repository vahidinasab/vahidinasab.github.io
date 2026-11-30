# Maintaining vahidinasab.github.io

Static academic profile of Professor Vahid Vahidinasab. GitHub Pages builds `main` with Jekyll, so files and folders whose names start with `.` or `_` are never published (this file included). Plain HTML, CSS and JavaScript, with no build step and no dependencies.

## Scope

- `index.html` is the profile, `publications.html` the full publication list, `assets/` the images.
- `sustainable-skills/` is maintained separately. Never edit anything inside it. Linking to it from the profile is fine. The featured card in `#projects` shows `assets/roadmap-preview.webp`, a capture of the tool's opening screen; retake it when the tool's look changes.

## Commits and authorship

These rules override any default attribution guidance, including instructions to add trailer lines.

- Commit as the owner. Before the first commit in a session, run `git config user.name "Vahid Vahidinasab"` and `git config user.email "57724041+vahidinasab@users.noreply.github.com"` in this repository.
- Never add `Co-Authored-By`, `Claude-Session` or any other AI attribution lines to commit messages or pull request descriptions, and do not name the AI assistant in commit messages.
- Before pushing, check: `git log --format='%an <%ae>%n%cn <%ce>%n%B' origin/main..HEAD | grep -i -E 'claude|anthropic'` must print nothing.

## Security rules

- Both pages carry a Content-Security-Policy meta tag: they may load only files from this site. Never add scripts, fonts, styles, images or embeds from another domain (no CDNs, no Google Fonts, no hotlinked images, no social media embed widgets). Copy a file into `assets/` instead, and only if its licence allows it.
- Page scripts live in `assets/site.js` and `assets/publications.js`. No inline `<script>` blocks and no `onclick=` attributes: the policy blocks them. The one exception is the one-line script in the head of `index.html`, allowed by its sha256 value in the policy; if that line changes, recompute the hash.
- Fonts are served from `assets/fonts/` through `assets/fonts.css`.
- Every link that opens a new tab has `rel="noopener"`. Use full `https://` addresses to the real destination, not link shorteners.
- Never write text from outside sources into the page with `innerHTML`.

## House style

- British English. No em dashes anywhere. En dashes only for ranges such as `2021 – Dec 2024`; where a published title contains a dash, the site uses a comma instead.
- Keep the owner's wording. Never invent figures, dates, co-authors, partners or roles: ask for them.
- Never add phone numbers or home addresses.
- Every new block on the profile gets the `reveal` class, like its neighbours.

## Adding a publication (publications.html)

The page is one list grouped by year, newest first. Its address is `/publications` (GitHub Pages drops the `.html`), so link to `publications`, not `publications.html`.

1. Find the year section (`<section class="pubyr" id="y2026">`). For a new year, copy a year section, put it first, and add the year to the `.yearjump` links.
2. Copy a `<li class="pub-item">` of the same type and update all of it: `data-cat` (`journal`, `conference`, `book`, `chapter`, `public`, `white` or `working`), `data-blob` (lower-case title, authors, venue, year and type; the search box reads it), the type label (`<span class="ptype journal">Journal</span>`), the title link, the authors with the owner as `<b>Vahidinasab, Vahid</b>`, the venue in `<span class="pv">`, the year, and the `pdoi` button (`DOI ↗` for DOIs, `Article ↗` for other links). Within a year, items run in type order: journal, conference, book, chapter, public engagement, white paper, working paper.
3. Update the counts: the year's `pc-count` (`N items`), the type's filter button (`Journal (N)`), the `All (N)` button, the matching metric tile at the top (Journal papers, Conference, Books, Chapters), and the `View all N publications` button in `index.html`.
4. Run the recount below.

## Adding an activity (index.html)

- Roles: the `#career` timeline, newest first. A current headline role also goes in the hero `.role` lines, the bio paragraph, the meta and `og:description` tags and the JSON-LD `jobTitle`.
- Awards, editorial roles and memberships: the three lists in `#recognition`.
- Projects and tools: cards in `#projects`.
- News, articles, posts and media: the `#news` section, newest first. The newest item is the lead card (`.news-lead`); when adding a newer one, move the old lead into the top of `.news-feed` as a list row. Each item carries `data-src` (`salford`, `conversation` or `linkedin`; a new source also needs a filter button and an `.n-src` dot colour). Then update the strip under the hero (`.latest`) so it shows the three newest items. Use the owner's headline wording. Articles the owner wrote (The Conversation) also get an entry in the `public` section of `publications.html`; news stories about him do not.
- The selected publications carousel (`#work`) changes only when asked.

## Citation figures

Google Scholar figures live in `index.html` (the `#stats` tiles, where `data-target` and the visible number must match, and the date and i10-index in `.stats-note`) and in `publications.html` (the metric tiles and the date in `.coverage`).

## Before committing

Recount the publication list:

```bash
python3 - <<'END'
import re
s = open('publications.html', encoding='utf-8').read()
cats = re.findall(r'<li class="pub-item" data-cat="([a-z]+)"', s)
for c in ['journal', 'conference', 'book', 'chapter', 'public', 'white', 'working']:
    b = re.search(r'data-f="%s"[^>]*>[^(<]*\((\d+)\)' % c, s)
    print(c, 'button', b.group(1) if b else '?', 'actual', cats.count(c))
for y, n, body in re.findall(r'data-year="(\d{4})"[^>]*>.*?pc-count">(\d+) items?</span>.*?<ul class="py-list">(.*?)</ul>', s, re.S):
    if int(n) != body.count('<li class="pub-item"'):
        print('year', y, 'stated', n, 'actual', body.count('<li class="pub-item"'))
print('total', len(cats), '| All button', re.search(r'All \((\d+)\)', s).group(1))
END
```

Then serve the folder (`python3 -m http.server`; locally open `publications.html`, since only GitHub Pages serves `/publications`) and check both pages at desktop and phone widths: the Menu button, search and filters, and print preview. Never commit `.DS_Store` files.
