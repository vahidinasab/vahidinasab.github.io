# Clean Energy Skills: how it is put together

Plain HTML, CSS and JavaScript. No framework and no build step for the app itself: GitHub Pages serves the files as they are. GitHub Pages does not publish this `_build` folder.

## Where things live

| What | File |
| --- | --- |
| The 19 jobs: pay, ways in, official profile links | `data/jobs.js` |
| What GCSEs do I need: each job's entry requirements, word for word from its official profile | `data/entry.js` |
| The 9 GCSE subjects and the topics, with the Department for Education wording | `data/subjects.js` |
| The home picture: its 9 parts and where each dot sits | `data/home.js` |
| Everything else: settings, the four questions, key dates, next steps, Near you, Good to know, Words explained, sources, teacher mode, and the "information checked" date | `data/guide.js` |
| The screens (welcome, questions, roadmap, job, home, Near you, More, teacher mode) | `js/app.js` |
| Search or ask: the written answers, worked out on the device from the data files | `js/ask.js` |
| Keeps the page and its saved scripts in step after an update (see Offline copy) | `js/fresh.js` |
| The matching rules, saved answers, share links, the email and copied text, the visit counter | `js/core.js` |
| The two PDFs (loaded only when someone asks for a PDF) | `js/pdf.js` and `vendor/pdf-lib-1.17.1.min.js` |
| The QR code of a pupil's own roadmap (loaded only when someone asks for it) | `vendor/qrcode-generator-1.4.4.js`, drawn in `js/app.js` |
| The page frame, the welcome screen and all the styles | `index.html` |
| The roadmap's logo, and the app icons made from it | `assets/logo.svg`, `assets/icon-*.png` |
| The QR code picture, in the brand colours with the logo at its centre (written by a script, see below) | `assets/qr.svg` |
| The banner at the top of the designed email | `assets/email-banner.png` |
| The user guide, a 19-page PDF linked from the teacher page and About (not saved for offline use) | `assets/guide/` |
| The 1-minute intro video, its English captions and poster (never saved for offline use: `sw.js` leaves this folder alone) | `assets/video/` |
| The picture shown when the tool's link is shared (1200 x 630), from `_build/og-image.html` (see "The sharing picture" below) | `og-image-2026-12.png`, and `og-image.png` for old links |
| The home picture: one small file for phones, one large file for tablets and laptops, each in a day and a night version | `images/home-scene-*.jpg` |
| Offline use and "add to home screen" | `sw.js`, `manifest.webmanifest`, `assets/icon-*.png` |
| Teacher pack, privacy and accessibility pages | `teachers.html`, `slides.html`, `worksheet.html`, `poster.html`, `privacy.html`, `accessibility.html` |
| Job and subject pages, and the families page, for search engines (written by a script, see below) | `jobs/`, `subjects/`, `families/`, `sitemap.xml` |

## Updating a fact

1. Change it in the data file. Each file starts with a short note on its fields.
2. From this tool's folder, run:

```bash
node _build/build-pages.mjs
```

This rewrites the job pages, the subject pages, the families page, `sitemap.xml`, and two parts of `index.html`: the "join the dots" picture at the top of the welcome screen (the example roadmap drawn as lines) and the "Browse every job and subject" list. All of it is copied from the data files. It needs Node 18 or later and nothing else. Do not edit the pages in `jobs/` or `subjects/` by hand: the next run overwrites them.

3. Commit the data file together with the pages the script rewrote.

Entry requirements in `data/entry.js` are copied word for word from each job's official profile (the "How to become" section). When you re-check them, copy the wording exactly and change `D.entryChecked` at the top of that file.

When you re-check the facts, change `D.checked` near the top of `data/guide.js` (for example `"October 2026"`). The screens, the PDFs and the job pages all read it from there.

The app, the PDFs, the email, the copied text and the job pages all read the same data files, so a fact is changed once.

## Colours, and light or dark

The colours are the University of Salford brand: navy `#032A3B`, Salford red `#D71A20` and stone `#D8D2C4`. On dark grounds coral `#F3665C` stands in for red, so small marks still show clearly. They are set once, as named values at the top of the styles in `index.html`, and again in `assets/pages.css` for the job, subject, privacy and teacher pages.

The page follows the device's light or dark setting. A person can pick Light or Dark instead, with the button in the top bar or under More, Appearance. The choice is kept on their device and the other pages follow it.

One line of script near the top of `index.html` applies a saved choice before the page is drawn. The security line above it allows that one line by its `sha256` value. If you ever change the line, work out the new value and put it in the security line:

```bash
python3 - <<'PY'
import re, hashlib, base64
s = open('index.html', encoding='utf-8').read()
line = re.search(r'<script>(try\{var t=localStorage.*?)</script>', s).group(1)
print('sha256-' + base64.b64encode(hashlib.sha256(line.encode()).digest()).decode())
PY
```

## The QR code

`node _build/build-pages.mjs` also writes `assets/qr.svg` from `D.qr` in `data/guide.js`, with `assets/logo.svg` at its centre. The app, the teacher pack and the PDFs all use it. It only needs remaking if the tool's public address changes: `_build/make-qr.mjs` explains how.

## The sharing picture

Social media sites show a picture when someone shares the tool's link. To remake it, open `_build/og-image.html` in Chrome at 1200 x 630 and take a screenshot. Save it under a new file name (for example `og-image-2027-03.png`; the current one is `og-image-2026-12.png`), because LinkedIn, WhatsApp and others keep the picture they saved for an address for days. Then change `OG_IMAGE` near the top of `_build/build-pages.mjs` and the `og:image` lines in `index.html`, `teachers.html`, `slides.html`, `worksheet.html`, `poster.html`, `privacy.html` and `accessibility.html`, and run `node _build/build-pages.mjs`. Copy the new picture over `og-image.png` too, for old links.

## The designed email

"Email it" shows a designed email: the banner, the four jobs, next steps, key dates, and links to the tool, the author's page and the University. A link can only carry plain words into an email, so the person copies the designed email and pastes it into a new message. The plain version still opens ready to send if they skip that step. Both are built from the same data, in `js/app.js` (`emailHtml`) and `js/core.js` (`emailBody`).

## Search or ask

One screen, opened from the magnifier in the top bar, the "Got a question?" box on the welcome screen, the roadmap and More. Typing shows the pages that match; pressing Ask (or Enter) adds a short written answer above them. Old `#/ask` links open the same screen.

Search reads the data files, so new jobs, topics and words are found without any extra step. Small words such as "how" and "do" are left out, so a typed question still finds pages.

The answers (`js/ask.js`) also reads only the data files, on the device. It recognises the common kinds of question (pay, ways in, GCSE topics, words, parts of the home, next steps, dates, local help, "jobs that fit me") and copies its facts from the data, so a change to the data changes its answers too. Nothing typed is saved or sent. When it does not understand, it says so and points to the closest pages and to a careers adviser. A question that suggests a pupil is upset or unsafe gets a short, kind reply pointing to a trusted adult and Childline.

## Your route

A screen at `#/route/<job>` that sets out the stops from the pupil's year to one job, with their own dates: find out, choose options (Years 7 to 9), get the grades and apply, start at 16, move up at 18, the job and its pay. The roadmap shows a small version for its four jobs, and each job screen shows one for its job. The full route is the only screen with the local courses and contacts, each with its source.

**To take home.** The two-page PDF, the email and the copied text carry the route to one job: the one picked on the roadmap or opened last, else the best fit. It stands in for the timeline there. It holds the stops, the dates and the official ways in, and links to the full route for local courses, so nothing that is still a test version is printed. The large, plain version (`#/print`) shows the whole route for all four jobs, with the test note. The full teacher PDF has the route and the timeline.

**Scotland and Northern Ireland.** School years and exams are different there, so no screen, PDF, email or answer gives those pupils dates or year names in a route or timeline. `ownYears` and `noDatesNote` in `js/core.js` decide this and hold the sentence shown instead.

| What | Where |
| --- | --- |
| The stops, the dates and the short plan (no page code, so the tests run in Node) | `routeFor`, `routeAge` and `planFor` in `js/core.js` |
| The route to take home, and which job it is for | `routeHome` and `routePick` in `js/core.js`; `routeSection` in `js/pdf.js` |
| The screen, the small routes, the plain version and the plan ticks | `V.route`, `routeStrip`, `jobRoute`, `routePrint` and `planHtml` in `js/app.js` |
| The apprentice pay rate and the job advert services | `D.route` in `data/guide.js` |
| Tests | `_build/route.test.mjs` |

It adds no new facts about the jobs. The ways in come from `data/jobs.js`, the entry requirements from `data/entry.js`, and the local links and the apprenticeship search from `data/pathways.js`, so it carries the same test-version note as the pathways. The dates use the same sums as the timeline.

**When a way in starts.** Level 2 and 3 apprenticeships, T Levels, college courses and A levels are shown at 16. Level 4 and above, degrees, degree apprenticeships and routes that need a qualification or experience first are shown at 18. The rule is `routeAge` in `js/core.js`; a test checks every way in of every job falls on one side.

**Every April.** The apprentice minimum wage changes. Check <https://www.gov.uk/national-minimum-wage-rates> and change `rate`, `next` and `nextFrom` in `D.route.wage`.

**The plan ticks** are saved on the device only (key `gcse-clean-energy-roadmap-plan`), are never sent anywhere, and are cleared by Start again. `privacy.html` says so.

```bash
node --test _build/route.test.mjs
```

## Options evening kit

Three pages for GCSE options evening, all written by one script from the data files, so their figures match the tool.

| What | Where |
|---|---|
| The kit page for careers leaders | `options-evening.html` |
| One A4 handout for families | `options-handout.html` |
| One slide for assembly or the hall screen | `options-slide.html` |
| The script that writes all three | `_build/build-options.mjs` |
| Tests | `_build/options.test.mjs` |

- **Do not edit the three pages by hand.** Change the script or the data, then run it.
- **Once a year**, before options season, change `OPTIONS_YEAR` at the top of the script to the new spring.
- **After changing jobs, subjects, topics or apprentice pay**, run the script again. The tests fail if the pages are out of date.
- The table "Where each optional subject is used" counts the jobs with a GCSE topic from each subject in `data/subjects.js`.
- The handout takes its look from `poster.html` and the slide from `slides.html`, so a change to either style carries over.
- The kit pages store nothing and load nothing from other sites.

```bash
node _build/build-options.mjs
node --test _build/options.test.mjs
```

## Pathway sign-off

Every pathway shows "Test version: please use with caution" until a careers adviser has checked it. The note comes off one job and one area at a time.

| What | Where |
|---|---|
| The record of checks, by job and area | `D.pathwaySignoff` in `data/pathways.js` |
| The test note's words | `D.pathwayTest` in `data/pathways.js` |
| Which note a pathway shows | `pathwayCheck` and `pathwayNote` in `js/core.js` |
| The note on the job screen, the route and Near you | `pathwayNote` and `nearPaths` in `js/app.js` |
| The note on the static job pages | `_build/build-pages.mjs` |
| The review sheet for careers advisers | `pathway-review.html` and `js/review.js` |
| Tests | `_build/signoff.test.mjs` |

**Asking for a check.** Send a careers adviser the link to the review sheet with the job and area on the end, for example `pathway-review.html#/electrician/gm`. They check each part, press "Copy my review" and send you the words. The sheet saves and sends nothing, asks for no names, and counts no visit. It is not in the sitemap and asks search engines not to list it.

**Recording a check.** When a review says every part is right, its last line is the record to add. Put it in `D.pathwaySignoff`, then run the page build:

```js
D.pathwaySignoff = {
  electrician: { gm: { date: '2027-01' } }
};
```

```bash
node _build/build-pages.mjs
node --test _build/signoff.test.mjs
```

- `date` is the month of the check. `by` is a role if it is not "a careers adviser". `org` is the organisation, only if it agreed to be named.
- **Never put a person's name in the record.** The site shows the role and the month only.
- With no area chosen, a pathway counts as checked only when every area has been checked.
- **If you change a pathway's steps, courses or contacts after a check, remove its record** and ask for a new check.
- Keep the review you were sent, outside this repository, as the evidence for the check.

## Energy Street

A 3D street at `energy-street/` where pupils take one house, Number 12, from gas heating to near net zero in six upgrades, and meet the jobs and GCSE subjects behind each one. It reuses `data/jobs.js` and `data/subjects.js`, so job and subject names and links always match the rest of the tool.

| What | File |
| --- | --- |
| Every figure, with its source, link, date and kind (official, worked out, or example value) | `energy-street/assumptions.json` |
| The sums for Number 12 after 0 to 6 upgrades. No page code, so it also runs in Node | `energy-street/model.js` |
| The six upgrades: words, jobs, GCSE topics and the "Try it" questions | `energy-street/upgrades.js` |
| The page: dashboard, cards, list view and end screen | `energy-street/index.html`, `street.js`, `street.css` |
| The 3D street, drawn from simple shapes (no model files or pictures). Number 12 is a cutaway house: its front slides down and its roof lifts to show the rooms, pipes and wiring, with coloured dots for gas, heat and electricity | `energy-street/scene.js` |
| The shared pieces the street is built from: houses, upgrades, the drawing loop and the energy flows | `energy-street/kit.js` |
| three.js 0.187.0, minified once, with its MIT licence and a note of how it was made | `vendor/three/` |
| "Where the numbers come from", written from the assumptions | `energy-street/sources.html` (by `_build/build-street.mjs`) |
| Tests for the numbers, the jobs and topics, and the "Try it" answers | `_build/street-model.test.mjs` |
| The training pack: case study, teacher guide, worksheet, answers and a 10-slide outline, with every figure from `model.js`, as Markdown files and as one page in the site's style (`index.html`, linked from the teachers page), plus ten designed training slides with speaker notes (`slides.html`, in the style of the classroom slides) | `energy-street/training/` (by `_build/build-training.mjs`) |

**Sources.** Ofgem (typical use and the price cap), DESNZ (greenhouse gas conversion factors, fuel prices, smart meter savings, community batteries), the Energy Saving Trust (insulation, heat pump and solar savings, and the prices behind them), PVGIS (solar yield for Manchester), the Department for Transport (car mileage) and a BEIS storage report (battery efficiency). Where there is no official figure, the value is marked "example value" in the file and on the page.

**Updating the numbers.** Change `assumptions.json` (value, source, link, dates), then:

```bash
node --test _build/street-model.test.mjs     # the tests say what moved; update the expected values only if the change is right
node _build/build-street.mjs                  # rewrites sources.html
node _build/build-training.mjs                # rewrites the training pack
```

Check the prices at least every three months, when Ofgem changes the price cap. Results are rounded for display (100 kWh, £10, 10 kg) and always called estimates for a typical home.

**No tracking.** Energy Street has no cookies, saves nothing on the device, sends nothing anywhere and does not load the visit counter. Its security line (`Content-Security-Policy` in `energy-street/index.html`) allows only the site's own files. The inline import map is allowed by its sha256 value: if you change the import map, change that value too. Do not add the counter, analytics or files from other websites.

## Things to keep as they are

- `D.config.toolUrl` and `D.config.statsUrl` in `data/guide.js`: the public address and the visit counter. The counter only runs when the page is open at the public address, so previews and local copies count nothing.
- The saved-answer keys and the `#r=` share-link format in `js/core.js`. Changing them would lose people's saved answers and break links already shared.
- The security line near the top of `index.html` (`Content-Security-Policy`). It lets the page load only its own files, plus the counter. Do not add scripts, fonts or pictures from other websites.
- The styles sit inside `index.html` on purpose, so the first screen appears after one request on a slow connection.

## Offline copy

`sw.js` saves the tool on the device the first time it opens. A page is fetched fresh whenever there is a connection, and the other files refresh in the background once per visit.

On the first visit after an update, the fresh page can meet last version's saved scripts. `js/fresh.js` spots this and, when there is a connection, fetches the scripts again and reloads the page once. It compares two version stamps, which must match:

- `S.build` near the top of `js/app.js`
- `<meta name="sles-build">` near the top of `index.html`

**When you publish a change to any file in `data/` or `js/`, set both to the same new value (today's date, for example `2026-12-15`).** `node _build/build-pages.mjs` warns if they differ.

The PDF maker, the teacher pack and the job and subject pages are saved a little later, one file at a time, so that saving them never slows down what the person is looking at.

If you add a new file the app needs on first load, add it to the `CORE` list at the top of `sw.js`.

## Previewing on your computer

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/` in a browser. Offline use and "add to home screen" only work on `localhost` or on the published `https` address.

## Preview pictures for the job pages

```bash
node _build/build-previews.mjs
```

This draws one picture per job (`jobs/img/`, 1200 x 630) for link previews. It needs Playwright with Chromium (`npm install playwright`), used only on your computer. Run `build-pages.mjs` again afterwards so each job page points at its picture.

## Before publishing a change

- Answer the four questions on a phone-sized window and a laptop-sized one, in light and dark mode.
- Download both PDFs, and try Copy text, Email it and Share a link.
- Open an old share link, for example `?src=share#r=9.make-planet.c.geography-dt.hands`, and check it shows a roadmap.
- British English, plain words, no em dashes.
