# Qur'an Reader - Luminous

A quiet, beautiful reader for the Holy Qur'an - Arabic, transliteration, and English.
Features the "Luminous" verse mode: an animated, medallion verse-by-verse reading
experience with a progress ring, star-lattice background, and word-by-word reveal.

This repository is a deploy-ready static build of the reader.

It includes:

- the reader UI
- per-surah JSON data under `data/`
- no build step - the site deploys as-is

## Run locally

```bash
python3 -m http.server 8090
```

Then open [http://localhost:8090](http://localhost:8090). Any static file
server works (the site is also reachable over Tailscale for phone use).

## Presentation mode (masjid / big screen)

Toggle **Present on big screen** in the settings panel, or press `P`.
The reader goes fullscreen (where allowed), hides all chrome, enlarges
the type, scales verses up to fill the stage, dims the HUD and cursor
when idle, and holds a screen wake lock when available. Works in
Luminous and Verse-by-verse modes; pressing it from Scroll mode switches
to Luminous first.

Controls: `Space` / `→` next verse · `Shift+Space` / `←` previous ·
`Alt+← →` surahs · click the left/right side of the screen to step ·
`P` or `Esc` to exit.

Deep links address a verse directly, e.g. `http://<host>:8090/#2/255`
opens Ayat al-Kursi — handy for bringing up the right verse on the
projector from your phone.

The fonts (Amiri, Literata, Manrope, Scheherazade New) are self-hosted
under `fonts/`, so the reader works with no internet connection.

## Deploy to Firebase Hosting

This repo is configured for Firebase Hosting in the `quran-reader-live`
project (site `quran-reader-live`, target `quran`).

Live deploys happen automatically on pushes to `main` via GitHub Actions;
pull requests get a preview channel.

Manual deploy:

```powershell
firebase deploy --only hosting:quran --project quran-reader-live
```

Current hosting URL:

- [https://quran-reader-live.web.app](https://quran-reader-live.web.app)

## Source control

This static site is also tracked in GitHub:

- [https://github.com/lotetreel/quran-reader-luminous](https://github.com/lotetreel/quran-reader-luminous)

## Landing page

A bare visit to the site (no `#surah/verse`) opens on a landing page with
Continue reading, a surah picker, popular surahs, a verse of the day and an
Install button where the browser supports it. Deep links and the installed
app (`start_url` is `/#continue`) skip it and go straight to reading; the
title at the top of the chapter list brings it back.

## Go to, search, saved verses, juz

The magnifier in the top bar (or `G`, or tapping the surah name) opens one
box for everything. Pick a surah and verse from the two dropdowns and press
Go, or type `2:255`, a surah number, `juz 30`, or words to search the English,
transliteration or Arabic (diacritics are ignored). With the box empty it
lists your saved verses and a 1–30 juz grid. The bookmark button (or `B`)
saves the verse you're on; saved verses live in this browser only.

## Narrations on each verse (Tafsir Ahl al-Bayt)

25,000 narrations on 4,600 verses, from *Tafsir Ahl al-Bayt*, each in the
Arabic original with Persian and English translations, its book reference
and its sources.

The Qur'an stays first: a verse only carries a faint count (in Scroll mode at
the verse's end corner; in Luminous and Verse-by-verse beside the verse
number; and on the quotation-mark button in the top bar). Press **N** or tap
one to open the narrations panel:

- docked beside the reading on wide screens (≥1200px), sliding over it on
  tablets, rising as a sheet on phones
- it follows you: step to the next verse and it shows that verse's narrations
  (its own ‹ › arrows do the same, and move the reader with it)
- **العربية / English / فارسی** switches choose which languages show; at
  least one stays on, and the choice is remembered
- narrations about the surah as a whole (its virtues, the merit of reciting
  it) come first on verse 1
- the Prophet and his Household come before commentators (al-Qummi) and
  companions (Ibn Abbas), who are labelled; with many narrations a row of
  speakers filters them
- long narrations fold with "Continue reading"; Sources lists the hadith
  collections; Share / Copy on each; verse references like (73:4) are links

"Narrations on verses" in settings hides all of it for plain reading;
presentation mode never shows it. A wide screen remembers the panel open.

The data is `data/tafsir/` — `index.json` (counts per verse and chunk
starts) and each surah in ~350 KB chunks (`002-1.json` …) so the panel
opens quickly; they're cached for offline use as they're read. It's built
from the tafsir reader's surah files
(github.com/lotetreel/tafsir-ahlul-bayt-reader, `data/surahs`) by
`python3 tools/build-tafsir.py path/to/data/surahs`, which joins the many
spellings of each speaker, repairs the Arabic encoding of ة, and splits out
the book reference and sources.

## Narrations on the Qur'an

The chapter "The Qur'an" (ch. 327) of *Mizan al-Hikmah* — 54 narrations
from the Prophet and the Imams in 11 topics, Arabic and English — is woven
into the reader:

- in Scroll mode each surah ends with a narration on reciting the Qur'an
- the landing page shows a narration of the day
- search also finds narrations
- **On the Qur'an** in the chapter list (or `#on-quran`, `#on-quran/5187`)
  opens all of them on one page, with Share / Copy on each, and links to
  the verses each one quotes or explains

"Narration at end of surah" in settings turns the closing narration off.

The data is `data/narrations/quran.json`, built from the Mizan al-Hikmah
JSON (github.com/lotetreel/mizan-al-hikmah, `public/data`) by
`python3 tools/build-narrations.py path/to/mizan_al_hikmah_vol4.json`. The
script fixes scan artefacts and holds the curated verse links, the
end-of-surah pool and the narration-of-the-day pool.

## Majlis (nasheeds and laments)

### The Birth of Imam al-Jawad

Open the nasheed from the landing page or Majlis, or go directly to
[#majlis/al-jawad](https://quran-reader-live.web.app/#majlis/al-jawad).
The introduction opens on one slide. Four opening lines follow, one per slide,
starting at `#majlis/al-jawad/opening-1`. Each of the four original stanzas
then has three phrases followed by a ṣalawāt cue.
Each slide shows the Arabic, transliteration and English. Numbered links
still count from the first original stanza, so `#majlis/al-jawad/1` opens slide 6 of 21.

Use **Layout** to choose a font, relative size, position and fine adjustments
for each text block. Settings apply to every slide and stay in this browser.
The animated pixel scenery is drawn locally in `data/majlis/nasheed.js`.
It follows the device’s reduced motion preference by default.

Press **P** to present. Use Space, the arrows, a clicker, a tap or a swipe
to change slides. The first dot or **Home** returns to the introduction.
The second dot opens the new lines. The last four dots and keys **1–4** jump to stanza starts.

### Laments

**Majlis** in the chapter list (or the card on the landing page, or
`#majlis`) is a section of its own for a gathering: a lament goes up on a
screen one verse at a time while the reciter recites. Each verse shows the
original Arabic line by line with its English. Before every verse the chorus
gets a slide of its own (يا زهراء three times, large) for the gathering to
answer. The first is *Ya Zahra* (`#majlis/ya-zahra`), the
lament for Lady Fatimah al-Zahra (peace be upon her) by السيد احمد عبدالله
العبدالمحسن, themed for her: pearl and dusty rose on a plum-black night, an
eight-petalled rosette (zahra: a blossom) and a few slow-falling petals.

- **Present** (or `P`) fills the screen, keeps it awake, and fades the
  controls after a few idle seconds.
- Next: Space, →, Page Down (a presentation clicker), Enter, a tap, or a
  swipe. Back: Shift+Space, ←, Page Up, or a tap near the left edge.
  `Home` is the title, `End` the last verse, `1`–`9` a verse. Esc leaves.
- A deep link opens a verse directly: `#majlis/ya-zahra/3`, or the chorus
  before it: `#majlis/ya-zahra/chorus-3`. The number keys go to verses.
- The text is sized to fill the screen, and every verse of a lament shares
  one size so it holds still from verse to verse. On a tall screen each
  Arabic line has its English beneath it. On a short, wide one (a phone on
  its side, cast to a TV) they sit side by side when that lets the text be
  clearly larger.
- "Read the verses" on the Majlis page lists the whole lament; tap a verse to
  present from there.

The laments are `data/majlis/laments.json`. To add one, add an entry with an
`id` (its address), `title` / `title_ar`, `by_ar`, `about`, `refrain` (the
chorus in English), `chorus_ar` (its Arabic lines; with it, the chorus gets a
slide before each verse, and without it, `refrain_ar` and `refrain` show in a
small line under each verse), `theme`, and `verses` (each `{"ar": [lines],
"en": [lines]}`).
The theme is a class in `styles.css` (`.mj-theme-zahra`); a lament with
another theme name gets the plain mourning palette until one is written.

## Offline / install

`sw.js` caches the app, fonts and every surah after the first visit, so the
reader works with no connection and can be installed from the browser
menu ("Install app" / "Add to Home Screen"). Page, script and styles are
network-first, so a deploy shows on the next load; bump `VERSION` in
`sw.js` if surah data or fonts ever change.
