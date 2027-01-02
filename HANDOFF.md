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
**Publishing:** every push to `main` runs `.github/workflows/pages.yml`, which builds with Jekyll and adds the Formula Condensed font (small labels, HOME) from the private repo `mohamed-ewis-fonts`, read with the `FONTS_KEY` secret. Never commit the font here (its licence; `assets/fonts/` is git-ignored). On a new PC copy the two `.otf` files from that repo into `assets/fonts/` to see the font locally. To go back to the old way: repo Settings > Pages > Source > Deploy from a branch (main, root); the labels then fall back to Big Shoulders Display (free, Google), the backup he chose. The user decided on 2027-01-01 to use the free personal version without writing to the font maker; if they object, buy the web licence or remove the font.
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
Expected: overflow all 0, broken=[], hiddenAtEnd all 0, errors=0.
WebKit on Windows checks correctness, not real iPhone speed: ask the user to look on their iPhone after big motion changes.
After pushing: `gh api repos/Msayed25/mohamed-ewis/pages/builds/latest` must show `built <commit>`, then fetch the live page to confirm.

**Ewis's Google Drive** ("WEBSITE CONTENT"): the link is in `CLAUDE.local.md` on each computer (not here, the repo is public).
`python -I tools/drive_list.py <folder id>` lists every file with its date. He replaces files in place, so compare dates with the log below.

## 5. Current state (update this every time)
_Last updated: 2027-01-01_
- **Live:** everything in the log below is on mohamedewis.com (`git log -1` shows the latest commit).
- **Local only, not pushed:** nothing.
- **New on 2027-01-01:** three project pages, DOTS Cafe (new), Sacha Jafri and Etisalat (both were hidden), with three new section types: `film` (dark panel: film, text, credits, storyboard that opens large), `mosaic` (photo and video wall, positions in %) and `panel` (pictures and text in a row, optional colour).
- **Stand-ins on those pages:** the DOTS logo and tumbler (and the small summer stickers) are cut from his 1280 px layout (a bit soft on big screens). Two wall photos from his layout are not in his files, so the matcha cups clip and the pool drink picture stand in. His layout showed Summer Finale twice; the first slot has Scream for DOTS. Etisalat has no layout or text from him, so the page is a simple one. The old joined films (`summer/women/smile*.mp4`, Etisalat `film*.mp4`) are still in the repo but not used.
- **Projects:** Gold's Gym and Nike are the finished case studies. Fujairah, DAMAC, STEM Racing are updated. New in Dec: MBRSC - Cospar and Arrogante Dubai (both always dark, "mix" picture motion). All other projects will get new content from Ewis; don't polish their old images.
- **Home "Selected"** (was Works) shows 4 projects; DAMAC is in the Library (was Index) only.
- **Personal carousel** (home page): 3:4 frames, 5 photos: 2 of the first ones and 3 new artworks from Ewis (personal-8, 9, 10; 4:5, 1080 x 1350). Titles are hidden for now (admin switch "Hide the titles under the Personal photos"). Five old photos are hidden with "Hide this photo" (personal-3 red dress by the sea, personal-2 beach walk, personal-5 Malta, personal-6 bike, personal-7 tram).

## 6. Waiting on Ewis
- **DOTS:** original files for the logo and tumbler; the orange-pattern cup and red dress photos; project team and year (his layout had MBRSC's details); spelling of "Maria Dvasaokfa".
- **Sacha Jafri:** OK to publish the paragraph saying the project was stopped.
- **Etisalat:** text, credits, year and logo, or a layout.
- (Decided 2027-01-01: the About text stays as it is; the new wording in his picture is not used.)
- **Rafal:** logo (the name shows as text); OK on the moodboard going first.
- **Nike:** the RUN picture with a white background.
- Optional: MBRSC logo file and Arrogante logo (now shown as text).
- Films: no YouTube/Vimeo links yet. CV: real roles and dates. "Infosys pitch" name to confirm.

## 7. Log (newest first; one line per change: date, device, what, commit)
- 2027-01-02, PC 1: no more black or empty flash on iPhones when a clip starts. Safari drops a video's poster before its first picture is drawn, so site.js (`firstFrame`, `still`) keeps the poster on top (`.vstill`) until a frame is really on the screen; covers carousels, photo-wall clips and the films started by a tap.
- 2027-01-01, PC 1: Rafal shows discipline, project team and year, the same as MBRSC - Cospar; client is RAFAL Real Estate Development - Saudi. `98732df`
- 2027-01-01, PC 1: "Creative/Art Director" under his photo on the home page is bigger (16 px on phones, up to 24 px on big screens). All small labels are bigger too, because Formula is narrow: 10-12 px became 13-15 px, the top bars 16 px (15 on phones), HOME 27 px. The time in the bar is as thin as the words around it. The opening photo starts exactly on the last grid line (third on phones), on computers it runs to the right end of the line across, and HELLO starts on the first. Fixed: "HELLO, I'M" fades again when scrolling (it had stopped on computers in `5ba59b1`). `d132521`
- 2027-01-01, PC 1: Ewis's round of Jan 2027: About line in small letters, its text extra light, his photo replaced by his name in Arabic (`about_mark`, turns light in dark mode); "Let's Work Together" is one line of squeezed letters that opens on hover (on touch: when it comes into view); thin grid lines (`.gl`) behind the About title and the opening name, drawn from his picture; the About title, lines, Arabic name and text sit where they do in his picture; small labels and HOME in Formula Condensed; the About page opens with an animation (grid draws, About rises, his name is written right to left, text fades in; CSS only, off with reduced motion); tab icon from his ME logo (`favicon.ico`, `icon-192.png`, `apple-touch-icon.png`); section names Works > Selected, Index > Library, Services > Things I do (links and ids unchanged). `5ba59b1`
- 2027-01-01, PC 1: new project page Rafal (Index, after Sacha Jafri), from his full layout `1.png`: moodboard, his text, five pictures edge to edge, always black. Names shown in place of a logo (Etisalat, Arrogante, Rafal) now shrink to fit their box on phones. `1de7582`
- 2027-01-01, PC 1: Personal: 3 new artworks added, the red dress by the sea hidden (5 photos now), titles hidden; with an even number of photos the farthest one fades out so both sides stay equal.
- 2027-01-01, PC 1: Etisalat discipline is Art Direction only ("Concept" also taken out of its tags and summary), and the description line under the header is removed.
- 2027-01-01, PC 1: DOTS client is now Trace Hospitality, discipline Strategy / Creative Direction / Film Direction / Design / Photography. `5d673ea`
- 2027-01-01, PC 1: carousels (`reel`): a click or tap on a shot no longer pauses it, and the "1 / 9" counter is gone. The slide from one shot to the next is slower (1.2 s, was 0.7). `358dc9c`
- 2027-01-01, PC 1: from Ewis's voice notes: new section type `reel` (a film as short shots: one large in the middle, neighbours dimmed, arrows / swipe / moves on by itself, silent). DOTS Summer, Women's Day and Smile (9 shots each) and Etisalat (5) use it; Scream stays a normal film. On DOTS the shots sit inside his zigzag layout (`side`, `flip` on the section; Scream is `stack`: in the middle, text under it); Etisalat's go across the page. DOTS summer part: the lemon and pool pictures are clips now (`video` / `video_phone` on panel pictures), post and float from his sharp files. DOTS last block is his new layout (a `mosaic`, which can now hold a `text` tile) with the umbrella. Café clip added to the photo wall (`grid-12`). `ffc49df`
- 2027-01-01, PC 1: phones load faster: lighter copies of the 7 DOTS wall clips (`video_phone` on a wall item, `grid-*-phone.mp4`, 11 MB to 5.4 MB), photos on the screen load before the clips, a clip scrolled past before it arrived stops loading, and case-study photos are fetched three at a time. At 8 Mbps, late photos on DOTS went from 18 of 24 to 4. `ddc437b`
- 2027-01-01, PC 1: DOTS, Sacha Jafri and Etisalat play the same picture animations on phones (`motion_phone`); the DOTS labels lift one after another there and on a tap. On phones, videos load only while the page is still, one at a time (they caused stutters). `0243a26`
- 2027-01-01, PC 1: DOTS Cafe, Sacha Jafri and Etisalat pages; section types `film`, `mosaic`, `panel`; `label` on videos; one film plays at a time; DOTS coffee labels lift on hover (`pieces` on an image: outlines in %, tied to that exact picture); DOTS, Sacha Jafri and Etisalat are light only (`always_light`, the opposite of `always_dark`); `tools/fullcheck3.py` and `clipchk.py` take `CHK_SIZES` (and `CHK_PORT`) to run sizes in parallel.
- 2026-12-20, PC 1: added this HANDOFF.md, CLAUDE.md and `tools/` so a second computer can continue.
- 2026-12-19, PC 1: Personal carousel: 4 photos hidden (admin "Hide this photo" switch); a short carousel keeps its photos close together. Compared 3:4 vs 4:5 frames; user chose to keep 3:4. `0ead40d`
- 2026-12-18, PC 1: solid strip above the project bar (no pictures showing through); brighter text on MBRSC's first render. `ebcddde`
- 2026-12-18, PC 1: project pages use the same smooth scrolling as home; pictures keep their size before loading (fixes a reload showing the wrong picture). `f6cd20d`
- 2026-12-18, PC 1: new projects MBRSC - Cospar and Arrogante Dubai; admin options `always_dark`, `logo_text`, motion "mix". `e33b077`
- 2026-12-11, PC 1: Fujairah 3D renders panel dark in both themes; DAMAC new app picture edge to edge. `744deb4`
- Earlier history: see `git log`.
