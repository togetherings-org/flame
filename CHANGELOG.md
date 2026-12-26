# Changelog

## 0.6.0

- **Edugame Kit 0.7.0:** the menu page has the kit's footer, with the page's views on the website, and the header has
  the icon beside the name and How to play (?) in place of the list of keys.
- The website moved to **faya.games** (it was faya.togetherings.org, which still leads there), so links to it changed.
- **Edugame Kit 0.8.1** (was 0.7.0): each release also gets a ZIM file of the whole game, for Kiwix.
- A word that nothing used (`piano.octave`) is gone.
- **Edugame Kit 0.10.0** (was 0.8.1), which can use a game's own wide pictures.
- The README starts with the icon beside the name, and links to what's next.
- **Edugame Kit 0.11.1** (was 0.10.0): its bold look, its fonts for reading, a tidier About panel, and its standard for
  translations.
- **A spreadsheet for translators** (`docs/translations/fr.csv`): every French word beside the English, with notes on where the short
  ones are shown. The French is marked as a draft there and in its file, never in the game.

### A new look

- **Flame Music looks like its logos:** parchment with burnt edges, brown and gold buttons, and the phoenix, in light and
  dark themes. Learn pages and questions with answer buttons are burnt down the left, with the lesson's own picture; for
  anything played, the staff goes right across the page and the piano or Tap is on the burnt part below.
- **The phoenix says how an answer was,** in a speech bubble: "Right!", "Not that key.", or "Not quite. The answer is A."
  While learning and practising, he sings the right notes and looks confused at wrong ones. In a check, his face changes
  only after an answer.
- **The note to play next is gold, with an arrow over it** (it was orange, which looked like a mistake). Right is green and
  wrong is red-orange, always with ✓ or ✗ too, in colours chosen to differ for colour-blind players.
- **How far you are is shown in music:** a quarter note for each page or question done, and a quarter rest for each to come.
- **The website's menu shows one unit at a time,** each lesson with its own picture, and a gold seal on finished ones.
- **Easier to read:** the words are in Atkinson Hyperlegible Next, made for readers with low vision, and the note names on
  the piano are bigger. ♯, ♭, and ♮ are the same signs in the words as on the staff (Bravura).
- The results page shows the score, the score to pass, and how many were right.
- On phones, a tune is on two lines, so its notes are bigger.
- How to play has what the scores mean, which was in About.

### New pictures

- **A new icon:** an F that is also a bass clef, on a scorched page of music.
- **A wide picture for each lesson,** for its card in Kolibri: what it teaches, in standard notation, with the F and the
  phoenix, Flame Music's new mascot. On a staff, the F is the bass clef. A review has a gold star and an excited phoenix.
- **The name as a wide logo,** in two versions (`art/wide.svg` and `art/wide-page.svg`), and a picture for each unit
  (`art/units/`). Pictures for some planned lessons are ready too (`art/planned/`).
- **Templates for new lessons' pictures** (docs/PICTURES.md): a line in `tools/pictures.py`, with the music in ABC
  notation. GitHub's checks say when a lesson has no picture.
- **The phoenix has five faces** (`art/phoenix/`): smiling, surprised, excited, confused, and winking.

### FLAME is now Flame Music

- **The new name:** Flame Music ("Musique Flame" in French), in the header, the title, the About panel, the README,
  and the docs. The About panel says that Flame stands for Fundamentals of Learning and Applying Musical Elements.
  The game's id, its saves, and its website's address don't change.
- The page's own title (before the game starts) and the code's comments say Flame Music too, and the design notes
  say Lit Typing (togetherings-org/plans#19).

### Key signatures, sharps and flats on the staff, and units with sections

- **Key signatures** (`sharps-1` to `sharps-7`, `flats-1` to `flats-7`, and a review for each), for everyone, in
  either order: G, D, A, and E major, then a review, then B, F♯, and C♯ major as optional lessons; and F, B♭, E♭, and
  A♭ major, a review, then D♭, G♭, and C♭ major. Each shows the key's scale with its key signature and its place on
  the **circle of fifths**; each section's first lesson says what a key signature is, its second gives the shortcut
  for naming the key, and its third the order sharps or flats come in. Questions: which major key has this key
  signature; play a note as the key signature says. Practise and the Check also play the key's **scale** and a
  **short tune in the key**, with the hand on the key's 4th to 8th notes, so it has the newest sharp or flat.
- **Your clef for key signatures:** a choice in Options ("Clef for key signatures", kept on this device, treble
  by default). A key lesson's first page says which clef it is on, with a link to choose.
- **Sharps and flats on the staff** (`treble-8`, `bass-8`), each clef's last lesson before its review: a sign goes
  just before its note, lasts to the end of the bar, and a natural or the bar line ends it. Questions: play a note
  with a sign; play a few notes in a bar where a sign is repeated, cancelled by a natural, or ended by a bar line
  (each note is marked on the staff as it's played). The clef reviews ask about them too (twelve questions).
- **Notes are written as an engraver writes them:** a sign only where the key signature and the bar don't already
  give the note (`spell` in `js/music.js`), in questions, Learn pages, and tunes.
- **The staff and the keyboard is now Pitch** (ids `pitch-1` to `pitch-8` and `pitch-r`, which were `staff-1` and
  so on). It was never in a release, so no scoreboards change.
- **The menu's cards:** Rhythm, Pitch, Clefs (Treble clef, Bass clef), Playing (Treble clef, Bass clef), and Key
  signatures (Sharps, Flats). Each section is numbered from 1 and has its own "x of y done", and the keys with 5 to
  7 sharps or flats say "Optional", aren't counted, and are never "Next". Edugame Kit 0.6.4 (was 0.6.2), with its
  `menu/menu.js` and `menu/menu.css`.
- The Playing reviews now name G major as next. CLAUDE.md has the kit's rule for version numbers: only in the
  first pull request after a release.

### Time signatures

- **A Time signatures unit** (`time-1` to `time-3`, a review, and `time-4`, optional), after Key signatures; it needs
  no pitch, so percussion can take it straight after Rhythm: **2/4 time**; **common time and cut time** (C is 4/4;
  ¢ and 2/2 give the half note the beat, and the metronome clicks on half notes); **6/8 time** (six eighth-note
  counts beamed in threes, then felt in two); and **5/4 time** (optional), felt as 3 + 2 with a higher click on
  beat 4. New questions: which time signature fits a bar, and which means the same as C or ¢. A note's length and
  a bar's beats are asked in the time signature's own counts.
- **Time signatures are data** (`METERS` in `js/rhythm.js`): a bar's length, what gets the beat, what the count
  counts, and any grouping. The metronome, the count, beams, the questions, and which long notes must be held all
  follow it.
- **Counting shows + for "and"**: 1 + 2 + (said "one and two and"), in the Learn pages' words too.

### Faster checks

- **The browser test runs in 4 jobs at once** (Edugame Kit 0.6.8's `browser-jobs`), so a pull request's checks take
  about 6 minutes instead of 22. Each part of `tests/e2e_browser.py` has the seconds it usually takes, and
  `edugame.testing.part` gives each job a share of about the same length; on your own computer the test still runs
  every part (`EDUGAME_PART=2/4` runs one job's). Each part prints how long it took.

### Practice on the Learn pages

- **Practice moves onto the Learn pages.** A page that teaches something ends with **Your turn**: one or two
  questions about that page only, with its words still shown above them, not scored (a wrong answer is crossed off
  and tried again), then the next page. Lessons about knowing something (the staff, the clefs, sharps and flats)
  have no separate Practise any more: after the last page, the check.
- **Try is open-ended in lessons that play** (rhythms and tunes): one at a time, as many as the learner likes, with
  Listen, Try this again, Another one, and Start the check whenever they're ready. After two good ones, it says
  they're ready.
- Edugame Kit 0.6.5 (was 0.6.4): the kit's addresses after the move to the togetherings-org organization.
- Edugame Kit 0.6.6 (its games page check now opens the game a second time for real). ACCESSIBILITY.md says what Flame Music does so that everyone can play it, and its known gaps. For the website: a `catalogue` section in edugame.json (a lesson) and a `subtitle` word.
- Edugame Kit 0.6.7 (was 0.6.6): each zip has a picture of the icon for RACHEL's home page, the website has a tab
  icon and an icon for phones' home screens, and each release has the icon's sizes in `<game>-<version>-icons.zip` (with a
  wide picture for Kolibri Studio). The Faya Games website now builds again by itself when the game's site is published
  (`secrets: inherit` in `pages.yml`).

## 0.5.0

- **Playing**, two paths side by side (treble clef and bass clef), in English and French, each a card of its own on
  the menu. Tunes are read from the staff and played on the piano with one hand on C to G (on a computer, the first
  five letter keys of the middle row):
  1. **Play what you see:** one note at a time, untimed; the game waits for each right key.
  2. **Play in time:** each note on its beat, with the metronome.
  3. **Longer notes:** half notes and whole notes, held.
  4. **A whole tune:** eight bars, two to a line, with rests.
  5. **Review.**
  Tunes are made at random: they start on C, E, or G, move by steps and skips, and end on C. A tune in time is
  judged note by note: the right key, on time, held long enough; a key on time but wrong is said as such.
- **The piano holds a note as long as its key is held** while a tune plays, and tells the game when each key is let
  go, so long notes can be judged.
- The treble and bass clef reviews now name the Playing lessons as next.
- Edugame Kit 0.6.2: the menu shows each Playing lesson's short name ("Play what you see"), since its card already
  says which clef.
- **Sharps, flats, and naturals** (`staff-8`), the last lesson of the staff and the keyboard: ♯ raises a note a half
  step, ♭ lowers it, so each black key has two names (F♯ is G♭), and ♮ is the plain note. Questions: play F♯, B♭, or
  F♮ (and so on, in any octave), and choose a lit black key's name. "Which path is yours?" moves to the end of it,
  and the review asks about it too (twelve questions).
- **Clef lessons 1 to 4 bring two new notes each,** and never a note again as if it were new: the treble clef, G, and
  middle C; D and E; F and A; B and C. In bass: the bass clef, F, and middle C; B and A; G and E; D and C. So the
  very first questions have something to tell apart.
- **The piano stays put from question to question** in a clef lesson: every staff has room for the lesson's highest
  and lowest notes (ledger lines or not), every question's staff is drawn the same size, and the answer buttons sit
  below the piano.
- **Show me plays the notes of a step one after another**, never together: a half step, or a sharp and its white
  key, sounds as two notes, each key lit as it sounds.
- The plan: the unit after Playing is now **Keys** (sharps and flats on the staff, then key signatures and the
  circle of fifths), since sharps, flats, and naturals come earlier.

## 0.4.0

- **The treble clef and the bass clef**, two paths side by side (DESIGN.md), in English and French: the clef and its
  line (G or F); middle C and the two notes next to it; on to five notes in a row; an octave, C to C; the C major
  scale and its whole and half steps; the rest of the staff; ledger lines; a review each. Questions: play the note
  shown, name it, find the note named among three, and a half or a whole step between two notes.
- **The piano shows each lesson's range**, up to A3 to C6 (treble) and E2 to E4 (bass). The letter keys play 18
  keys; Z and X (or Lower and Higher) move them an octave where the piano shows more, and it says which they play.
- **The website's menu has a card for each unit**, each numbered from 1. Reviews have a ★ and always take a whole
  row of their own, below their unit's lessons. "Next" is the lesson after the last one done, a review too, and the
  number keys 1-9 open the lessons in the card you're in. These are EduGame Kit 0.5.2's menu settings (`"numbers":
  "card"`, `"review": true`), and `menu/menu.js` is the kit's again.
- **No computer letters on the piano's keys until the learner uses the keyboard:** a beginner could take the A on the
  key that plays C for its name. Any key pressed (Tab, an arrow, a letter) shows them from then on (kept on the
  device), and Options can show them always or never. Until then, a line under the piano says a computer's letter
  keys play it too (not on phones and tablets). Learn pages also show the names of the notes taught so far on their
  keys, never in questions, which ask for them (not to screen readers either).
- **Note names by their letter:** a question answered with a note's name takes the key with that letter (C for C),
  in a language that names notes with letters, like English; French (do ré mi) keeps 1-7. Meanwhile the piano
  doesn't play from the computer keyboard. Questions answered on the piano are still played on it, since they
  teach where each note is.
- **Screen readers:** each question is read out (`EduGame.prompt`) and describes the answer buttons and the piano,
  so their "where am I" key reads it again; feedback is read once, not twice; the piano is an application while it
  plays, so its letters reach it in their browse mode too.
- **Fixed:** after the list of keys (⌨, ? or /) had been opened once, the computer keyboard stopped playing the
  piano: its closed panel was taken for an open dialog. The piano asks `EduGame.panelOpen` where the kit has it
  (0.6.1), and otherwise looks for a dialog that shows.
- Edugame Kit 0.6.0 (Edugame Hub is Kolibri Games' new name).

## 0.3.0

- **The staff and the keyboard**, the second unit (DESIGN.md), in English and French: lines and spaces; up and down;
  steps and skips; black keys in twos and threes; C, D, and E (and middle C); F, G, A, and B; half steps and whole
  steps (and which path to take next: treble or bass clef); a review. A staff above a piano: **Show me** plays the
  staff's notes on both, keys played show on the staff, and questions are answered with buttons or on the piano (the
  screen's, or the computer keyboard).
- **Fewer questions in the rhythm lessons:** Practise is one question and one rhythm (lesson 1: two rhythms), and
  the check two questions and three rhythms (lesson 1: four rhythms). The review's check is unchanged.
- **More leeway letting go of long notes:** a long note counts once it's held into its last beat (a half note past
  its first beat, a whole note past its third), less 150 ms, since learners let go early to be ready for the next note.
- **Fixed:** the rhythm review could ask how long a rest lasts in a bar with no rests. A question's bar now always
  comes from a rhythm that has what it asks about.

## 0.2.0

- **The rhythm unit**, the first of the new plan (DESIGN.md): nine lessons (keep the beat; quarter notes and bars;
  half, whole, and eighth notes; rests; 3/4 and dotted half notes; dotted quarter notes and ties; a review), in
  English and French.
- **Each lesson is its own package**: its own zip, Kolibri resource, and scoreboard. On the website, the kit's menu
  lists them, and a lesson's result has a Next lesson button; in Kolibri, the result names the next lesson.
- **Learn, then Try, then Check**, like LIT: short pages with examples to listen to, practice with hints that
  doesn't count, then a check (80% passes).
- Rhythms are made at random from what each lesson taught and drawn on a one-line staff; long notes must be held;
  the count shows as they play; each tapped note sounds while it's held.
- 0.1.x's lessons (The staff, Landmark notes, Keep the beat) are gone: the staff lessons come next, in the new plan.
- **EduGame Kit 0.5.1:** the header's buttons are symbols (⌨ keys, ⓘ About, ⚙ Options), with a new **About** panel
  (what FLAME is, and abcjs in its credits, in English and French) and a **text size** choice in Options; FLAME's
  text grows with it. The website's download section is "Download FLAME" (FLAME's "Get FLAME" is gone), and the
  website's menu is the kit's newest: text at the top of each button, its number or tick in the middle, and
  darker edges.
- **Colours that are easier to see:** "Right" and "wrong" in darker green and orange in the light theme (lighter in
  the dark theme), the note playing now in a darker orange on the staff, and the note asked about in a lighter blue
  in the dark theme.
- **The licence is MIT**, as in LICENSE (edugame.json said CC BY 4.0), and each zip has the LICENSE file.
- The README links to "Play it" and "Download FLAME".

## 0.1.1

- The dark theme shows every word again: outlined buttons (Lessons, Options, Lower, and Higher) and the lesson
  names had dark text on the dark page.
- Balanced questions: in The staff, as many lines as spaces and as many "higher" as "lower"; in Landmark notes,
  each landmark 2 or 3 times in 10, never the same one twice in a row.

## 0.1.0

- The first version: a Scored Game with three lessons, The staff, Landmark notes, and Keep the beat, in English
  and French.
- A piano on the screen, and the computer keyboard played like a piano (Ableton Live's layout, by key position).
- Music drawn from ABC notation with abcjs; sound and metronome made with Web Audio.
