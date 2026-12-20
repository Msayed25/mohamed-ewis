# HANDOFF: Mohamed Ewis portfolio (shared between devices)

This file is the shared memory between the Claude sessions that work on this site from different computers.
**Every session reads it before doing anything, and updates it in the same commit as any change.**
This repo is public: never put passwords, tokens, prices, payment notes, emails or private links in this file.
Private details (Drive link, sign-in notes) stay in each computer's own `CLAUDE.local.md`, which git ignores.

---

## 1. Start of every session (do this first)
1. `git pull` (the other computer may have pushed since your last session).
2. Read this whole file, especially **5. Current state** and **7. Log**.
3. If the user says Ewis "added/sent something", list his Google Drive folder (`tools/drive_list.py`, see 4) before anything else.

## 2. End of every change (do this every time)
1. Update **5. Current state** (what is live, what is waiting) and add a line to **7. Log** (date, device, what changed, commit).
2. Commit the change and this file together, as Mohamed Sayed (rules in 3).
3. Run the checks (4), then ask the user before pushing. After the push, confirm the live site serves the new version.
4. If you stop before pushing, write that in the log ("local only, not pushed") so the other device knows.

## 3. Rules from the user (always)
- **Never push without the user's OK for that specific push.** A change request is not push approval. "Push it when the checks pass" counts as OK for that one push.
- Every commit's author is **Mohamed Sayed**. No `Co-Authored-By` lines and no "Generated with Claude Code" lines, in commits or PRs.
- Never commit secrets (`.pem` keys, tokens, pgpass, `.env`).
- Answer questions first; explain before making changes the user did not ask for.
- Ask before downloading files, unless the user's message plainly asks to use the new files.
- Use Ewis's original image files first. Crop from his layouts only if the result is sharp; otherwise ask the user to get the file from Ewis, giving the size needed (about 2x the displayed width).
- The user writes short messages and voice notes; when a request can be read two ways, ask (for example "keep as they are now" once meant the live version, not the local preview).
- Talk to the user in plain words. Show a screenshot or comparison before asking them to choose.

## 4. How to work
**Site:** https://mohamedewis.com (GitHub Pages, Jekyll, branch `main`, built from the repo root; usually live 1 to 2 minutes after a push).
**Admin:** https://mohamedewis.com/admin/ (Sveltia CMS; "Sign In Using Access Token" with a fine-grained GitHub token for this repo, Contents read/write). Saving in the admin publishes straight to the live site. There is deliberately no link to /admin on the site.

**Files**
- `index.html` home, `about.html` About, `_layouts/project.html` project page, `_projects/*.md` one file per project.
- `_data/site.json` site-wide text (landing, services, Personal carousel, CV, contacts).
- `assets/site.css`, `assets/site.js` design and motion (Lenis smooth scrolling in `assets/vendor/`).
- `admin/config.yml` the admin's fields. Add a field there whenever you add a new option.
- `_data/img2x.json` + `_includes/img2x.html` give Retina `@2x` files. `_data/imgsize.json` + `_includes/imgsize.html` give each project image its width/height so the page keeps its place while pictures load.
- `tools/` the local build and check scripts (not served on the site).

**Images**
- Regular file: about 1400 px wide, JPG quality ~86. Add a `name@2x.jpg` at the source width (quality ~80), an entry in `_data/img2x.json`, and its size in `_data/imgsize.json`.
- Admin uploads do not get @2x automatically.

**Project front matter options:** `kind` (case / film / link), `logo`, `logo_wide`, `logo_text` (a word in place of a logo), `logo_colour`, `dark_body`, `always_dark` (page stays dark in light mode, no theme switch), `motion` (e.g. `mix`), `featured`, `hide_in_index`. Section types: image, text, headline, pair, split, video, with `full`, `join`, `dark`, `width`.

**Local preview** (no Ruby needed)
```
pip install pyyaml markdown python-liquid pillow numpy websocket-client playwright==1.61.0
python -m playwright install chromium webkit
python tools/jk.py . ../ewis-site            # build into a folder outside the repo
cd ../ewis-site && python -m http.server 8811 --bind 127.0.0.1
```
Then open http://127.0.0.1:8811/ . Rebuild after each edit.

**Checks before every push** (run against the local preview; all must pass)
```
python tools/fullcheck3.py http://127.0.0.1:8811 ../chk-light          # 10 sizes, light (needs Chrome installed)
python tools/fullcheck3.py http://127.0.0.1:8811 ../chk-dark dark       # 10 sizes, dark
python tools/ovl.py        http://127.0.0.1:8811 ../chk-ovl             # expect landing=ok sections=ok
python tools/clipchk.py    http://127.0.0.1:8811 ../chk-clip            # expect CLIP OK
python tools/wk.py         http://127.0.0.1:8811 ../chk-wk              # iPhone/WebKit: expect "screens: 38 errors: 0"
```
Expected: overflow all 0, broken=[], hiddenAtEnd all 0, errors=1 (only the local favicon 404).
WebKit on Windows checks correctness, not real iPhone speed: ask the user to look on their iPhone after big motion changes.
After pushing: `gh api repos/Msayed25/mohamed-ewis/pages/builds/latest` must show `built <commit>`, then fetch the live page to confirm.

**Ewis's Google Drive** ("WEBSITE CONTENT"): the link is in `CLAUDE.local.md` on each computer (not here, the repo is public).
`python -I tools/drive_list.py <folder id>` lists every file with its date. He replaces files in place, so compare dates with the log below.

## 5. Current state (update this every time)
_Last updated: 2026-12-20_
- **Live:** everything in the log below is on mohamedewis.com (`git log -1` shows the latest commit).
- **Local only, not pushed:** nothing.
- **Projects:** Gold's Gym and Nike are the finished case studies. Fujairah, DAMAC, STEM Racing are updated. New in Dec: MBRSC - Cospar and Arrogante Dubai (both always dark, "mix" picture motion). All other projects will get new content from Ewis; don't polish their old images.
- **Home Works** shows 4 projects; DAMAC is in the Index only.
- **Personal carousel** (home page): 3:4 frames. Four photos are hidden with the admin's "Hide this photo" switch (personal-2 beach walk, personal-5 Malta, personal-6 bike, personal-7 tram) until Ewis sends replacements. Ask him for **3:4 portrait, at least 1200 x 1600 px, JPG**. When they arrive: replace the files (+@2x), turn the switch off, keep the titles.

## 6. Waiting on Ewis
- 4 new Personal photos (3:4, 1200 x 1600 px or more).
- **Rafal** project: title, client, discipline, team, year, description and logo, before the page can be built (his Drive folder has only pictures).
- **Nike:** the RUN picture with a white background.
- Optional: MBRSC logo file and Arrogante logo (now shown as text).
- Films: no YouTube/Vimeo links yet. CV: real roles and dates. "Infosys pitch" name to confirm.

## 7. Log (newest first; one line per change: date, device, what, commit)
- 2026-12-20, PC 1: added this HANDOFF.md, CLAUDE.md and `tools/` so a second computer can continue.
- 2026-12-19, PC 1: Personal carousel: 4 photos hidden (admin "Hide this photo" switch); a short carousel keeps its photos close together. Compared 3:4 vs 4:5 frames; user chose to keep 3:4. `0ead40d`
- 2026-12-18, PC 1: solid strip above the project bar (no pictures showing through); brighter text on MBRSC's first render. `ebcddde`
- 2026-12-18, PC 1: project pages use the same smooth scrolling as home; pictures keep their size before loading (fixes a reload showing the wrong picture). `f6cd20d`
- 2026-12-18, PC 1: new projects MBRSC - Cospar and Arrogante Dubai; admin options `always_dark`, `logo_text`, motion "mix". `e33b077`
- 2026-12-11, PC 1: Fujairah 3D renders panel dark in both themes; DAMAC new app picture edge to edge. `744deb4`
- Earlier history: see `git log`.
