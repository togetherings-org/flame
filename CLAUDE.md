# Notes for working on this repository

- Flame Music (FLAME until 0.6.0; Flame stands for Fundamentals of Learning and Applying Musical Elements) is a **Scored Game** made with Edugame Kit (github.com/togetherings-org/edugame-kit). **Each lesson is a package**
  (its own zip, Kolibri resource and scoreboard; `edugame.json` "packages", config `{"lesson": id}`): ids like
  `rhythm-3` are the scoreboards' names, so never change one after a release. A score in %, 80% passes. A lesson
  can't open another in Kolibri: the result names the next one; on the website, `EduGame.site().next` is a button.
  Read the kit's docs/MAKING_GAMES.md, docs/HELPER.md (saving) and docs/SCORING.md (scores) before changing saving
  or scoring. **DESIGN.md** has the plan for the lessons, the standards used, and the keyboard layout: keep it up to
  date.
- **No formats of our own** when a standard exists (owner's rule): music is ABC notation (drawn by abcjs in
  `vendor/abcjs/`), written pitch is step/alter/octave in scientific pitch notation, played pitch is a MIDI note
  number, computer keys are KeyboardEvent `code` values.
- `js/lessons.js` has the lessons (Learn pages, what rhythms and questions they use); `js/rhythm.js` makes, writes
  (ABC) and judges rhythms; `js/staffq.js` makes the pitch, clef, and key lessons' questions; `js/tune.js` makes, writes
  (ABC with a clef) and judges the Playing lessons' tunes; `js/music.js` the music basics; all five run in Node
  (`tests/unit.js`). `js/sound.js` is sound and timing, `js/piano.js` the piano (keys
  carry data-midi; lit keys get a mark as well as a colour; the computer's letters show on them only once the
  learner has pressed a key on the computer keyboard, or as Options say; note names only on Learn pages), `game.js` Learn (with each page's turn: `TURNS` in js/lessons.js), Try (lessons that play) and Check for both kinds of
  lesson ("notes" lessons, with or without a clef, and rhythm ones). `menu.html` and `menu/` are the website's menu,
  never in a zip: `menu/menu.js` and `menu/menu.css` are the kit's, unchanged (update them by copying the kit's), and
  `menu.html`, `menu/units.js` (one unit at a time), and `menu/look.css` are ours. Each unit is a card
  (`config.menu.group`); a unit with paths has a section for each (`config.menu.heading`), and each section (or card
  with none) is numbered from 1 with its own "x of y done" (`"numbers": "heading"` in `pages.menu`); a review has
  `"review": true` (the whole row, a ★, not counted), and a lesson to take or leave after it `"optional": true`.
- A new lesson needs: its data in `js/lessons.js`, its package in `edugame.json` (with `config.menu.group`, its
  unit's card, and `heading`, its section), its board name in `scoring.boards.names`, its picture (docs/PICTURES.md),
  and its words in every `lang/*.json`.
- **The look** (DESIGN.md, "The look") was approved by the owner: ask before changing it. The phoenix's bubble (`bubble()` in
  game.js) has only right and wrong, in a few words; everything else is on the page. Two layouts, `side` and `bottom`: look at both,
  in both themes, on a phone and in a short window (1000 × 600, as in Kolibri).
- **Pictures** (the icon, the wide logos, and a wide one for each lesson and unit): `docs/PICTURES.md`.
  `python tools/pictures.py` draws them all; never edit them by hand. **A new lesson needs a line in `lessons()` there**
  (its picture may be waiting in `planned()`), and GitHub's checks fail without it. The owner approved how they look: ask
  before changing a template, and show a new lesson's picture first. The F is a bass clef, so it never goes with a treble clef.
- The browser test answers questions from `#music`'s `data-answer` (a button) or `data-play` (keys to play): keep
  them when changing questions.
- Focus moves only just after the learner tapped or pressed a key (`focus()` in game.js,
  `navigator.userActivation.isActive`): Kolibri's frame refuses it otherwise, and the browser test fails on the error. A press ends only the way it started (key or pointer).
- The game's files are at the top of the repository; `exclude` in `edugame.json` keeps the README, tests and other
  repository files out of the zip.
- Plain JavaScript that runs on old phones: no build step, no libraries loaded from other servers.
- Games run in sandboxed frames (Kolibri): no forms that submit, `alert()`, pop-ups or downloads, and no
  `focus()` without a tap. Save as the learner plays: a save made as they leave may never arrive.
- 0 is a value: never test a time, index, level or score for truth (`if (!value)`).
- Every word players see is in `lang/*.json`, in every language (English and French; no other language without the
  owner's permission). Sentence case for everything (titles, buttons, labels too), plain words, active voice, and the
  Oxford comma in English lists. Note names: letters in English, do ré mi in French.
- **Run `edugame review .` whenever words change**, and save `docs/translations/fr.csv`: GitHub's checks fail when it's out of date. French is
  a draft (`"_draft"` in `lang/fr.json`) until a fluent speaker has checked it. Players never see that. Give short words a note in
  `lang/en.json`'s `_notes` (the kit's docs/LANGUAGES.md, "The standard for every game").
- **This project's `status` issue has only its version, what's next, and what's done**, in under 2,000 characters.
  Anything still to do gets its own issue, and reference goes in `docs/` (togetherings-org/plans' README, "Current
  progress").
- **New issues** get the labels in togetherings-org/plans' README: `planned` or `idea`, `from-owner` or `from-claude`,
  and a kind when one fits (`bug`, `accessibility`, `translation`, `documentation`, `help wanted`).
- **Test pictures never go in the repository or the game's zip** (`screenshots/`, `kolibri-screenshots/`,
  `games-page-screenshots/`).
- **The version changes only in the first pull request after a release is published**, never again before the next
  release (check the latest release first): a significant update bumps the minor number (0.6.0 to 0.7.0), a smaller
  one only the patch (0.6.0 to 0.6.1). Later pull requests add to that version's CHANGELOG section (a plain
  `## X.Y.Z` heading).
- Every update: run `edugame check .`, `node tests/unit.js` and `python -m tests.e2e_browser` (over 20 minutes: it plays
  every lesson's check in real time; `--only lessons` and so on runs a part, and each part prints its time). GitHub
  runs it in 4 jobs at once (`browser-jobs`; `EDUGAME_PART=2/4` runs one job's share): a new part needs the seconds
  it takes in its entry, so the jobs stay even. GitHub also plays it in a real Kolibri and on the Edugame Hub games
  page.
- **ACCESSIBILITY.md** says what the game does for the keyboard, screen readers, colour, text size, motion, and
  touch, and its known gaps. Keep it true: when a change adds or breaks one of these, update it in the same
  pull request.
- Changes reach `main` through pull requests only; the owner merges and publishes releases (tag `vX.Y.Z`).
