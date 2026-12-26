# <img src="icon.svg" alt="" width="32" height="32"> Flame Music

Learn to read music, from rhythms to notes on the staff and key signatures, and play what you read.

**[Play it](https://faya.games/flame/)** · [Download Flame Music](https://github.com/togetherings-org/flame/releases/latest) · [What's next](https://faya.games/plans/#flame)

Flame stands for Fundamentals of Learning and Applying Musical Elements (it was called FLAME until version 0.6.0).

A game for learning to read music: rhythms, the staff and clefs, note names, and key signatures, and playing what you read
on a piano, on the screen or on your computer keyboard. It's for anyone learning an instrument, on their own or
with a teacher.

Flame Music works in Kolibri (through Kolibri Studio), Moodle and other learning systems, RACHEL, Sugarizer, and Kiwix,
and on its own web page. It's made with [Edugame Kit](https://github.com/togetherings-org/edugame-kit). English and
French.

## Lessons so far

Each lesson is its own zip: in Kolibri, its own resource. Each teaches one thing, with a question or two after each page to try it (and, for rhythms and tunes, as many to play as you like), then checks
it; 80% in the check passes. On the website, a menu lists them, one unit at a time; a unit with paths (Clefs, Playing, Key signatures) has a
section for each, numbered from 1 with its own count of lessons done.

**Rhythm**
1. **Keep the beat:** tap along with a metronome.
2. **Quarter notes and bars:** bars, the 4/4 time signature, and counting.
3. **Half notes:** press and hold for two beats.
4. **Whole notes:** four beats.
5. **Rests:** counted silence.
6. **Eighth notes:** counted 1 and 2 and.
7. **3/4 and dotted half notes.**
8. **Dotted quarter notes and ties.**
9. **Review: rhythm.**

**Pitch** (the staff and the keyboard)
1. **Lines and spaces.**
2. **Up and down:** higher on the staff, further right on the piano.
3. **Steps and skips.**
4. **Black keys in twos and threes.**
5. **C, D, and E,** and middle C.
6. **F, G, A, and B.**
7. **Half steps and whole steps.**
8. **Sharps, flats, and naturals,** and which path to take next.
9. **Review: pitch.**

**Clefs: treble clef** (violin, flute, guitar, higher voices, and others) **or bass clef** (cello, trombone, bass guitar,
lower voices, and others): two sections side by side, lesson for lesson. Not sure? Start with the treble clef.
1. **The treble clef, G, and middle C** / **The bass clef, F, and middle C.**
2. **D and E** / **B and A.**
3. **F and A** / **G and E.**
4. **B and C** / **D and C.**
5. **The C major scale.**
6. **The top of the staff** / **The bottom of the staff.**
7. **Ledger lines.**
8. **Sharps and flats on the staff:** a sign goes before its note and lasts to the end of the bar; a natural cancels it.
9. **Review.**

**Playing** (in your clef): tunes read from the staff and played on the piano, one hand on C to G.
1. **Play what you see:** one note at a time; the game waits for each right key.
2. **Play in time:** each note on its beat, with the metronome.
3. **Longer notes:** half notes and whole notes, held.
4. **A whole tune:** eight bars, two to a line, with rests.
5. **Review.**

**Key signatures** (everyone, in their own clef): two sections, **sharps** and **flats**, in either order. Each key
lesson shows the key's scale, its place on the circle of fifths, and a short tune in the key to play.
1. **G major (1 sharp)** / **F major (1 flat)**, and what a key signature is.
2. **D major (2 sharps)** / **B♭ major (2 flats)**, and the shortcut for naming the key.
3. **A major (3 sharps)** / **E♭ major (3 flats)**.
4. **E major (4 sharps)** / **A♭ major (4 flats)**.
5. **Review.**
6. Optional, after the review: **B, F♯, and C♯ major** (5 to 7 sharps) / **D♭, G♭, and C♭ major** (5 to 7 flats).

**Time signatures** (everyone; percussion can take it straight after Rhythm):
1. **2/4 time.**
2. **Common time and cut time:** C is 4/4; in cut time (¢ or 2/2) the half note gets the beat.
3. **6/8 time:** six eighth-note counts, then felt in two.
4. **Review.**
5. Optional, after the review: **5/4 time**, felt as 3 + 2.

[DESIGN.md](DESIGN.md) has the plan for the lessons to come (marks and terms, sixteenth notes and triplets, more clefs, choir, tonic sol-fa, drum kit), the standards the game uses (ABC notation, MIDI note numbers), and how the computer keyboard plays like a
piano.

## Accessibility

[ACCESSIBILITY.md](ACCESSIBILITY.md) says what it does so that everyone can play it (the keyboard, screen
readers, colour, text size, motion, and touch), and what it doesn't do yet.

## Playing the piano on a computer keyboard

The middle row of letters plays the white keys, starting from middle C, and the row above plays the black keys;
Z and X move an octave (on a French keyboard, the same keys: Q to Ù, Z to P, W and X).

```
 W E   T Y U   O P
A S D F G H J K L ; '
```

## Languages

English and French. **Do you speak French well?** The French hasn't been checked by a fluent speaker yet. Every word is in a spreadsheet,
[docs/translations/fr.csv](docs/translations/fr.csv), beside the English. Open it in Excel, Google Sheets, or LibreOffice, write anything
you'd change under **Suggestion**, and send it back in an [issue](https://github.com/togetherings-org/flame/issues).

## Download Flame Music

- **To try a change:** the **Actions** tab, the latest **Build** run, then **game-zips** at the bottom.
- **To use it:** download the bundle from the latest release: a zip of every lesson's zip, in one language or all.
  To put a lesson in Kolibri, upload its zip to a channel in Kolibri Studio as an HTML5 app, in the order of the
  lessons above.

## Working on it

Install the kit (`pip install git+https://github.com/togetherings-org/edugame-kit.git`), then:

```bash
edugame preview .               # play it as you change it
edugame check .                 # problems, and missing words
node tests/unit.js              # the music basics
python tools/pictures.py        # draws the lessons' pictures (docs/PICTURES.md)
python -m tests.e2e_browser     # plays every lesson in Chromium (pip install playwright)
```

GitHub runs these on every pull request, and also plays the game in a real Kolibri and on the Edugame Hub games
page. [CLAUDE.md](CLAUDE.md) has the rules the code follows.

## Licences

Flame Music's code and content are under the MIT licence ([LICENSE](LICENSE)). It includes
[abcjs](https://github.com/paulrosen/abcjs) (MIT) to draw music. [CREDITS.md](CREDITS.md) says where the pictures come from.

---

A resource in [Faya Games](https://faya.games/), a project by [Togetherings](https://github.com/togetherings-org).
