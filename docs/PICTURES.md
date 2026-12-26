# The pictures

Flame Music has a square icon, two wide logos, and a wide (16:9) picture for each lesson and each unit. Kolibri shows the wide
ones on its cards, and everywhere else uses the square one.

| File | What it is |
|---|---|
| `icon.svg` | the square icon: the F on a staff |
| `art/wide.svg` | the wide logo with the phoenix coming out of a burnt corner: for the whole game, and wherever it's on its own |
| `art/wide-page.svg` | the wide logo on the lessons' page: for places where it's beside them |
| `art/wide/<lesson>.svg` | each lesson's picture (`"icon_wide"` in `edugame.json`) |
| `art/units/<unit>.svg` | each unit's picture: for its folder in Kolibri |
| `art/planned/<name>.svg` | pictures ready for lessons that aren't made yet |
| `art/phoenix/<face>.svg` | the phoenix: smiling, surprised, excited, confused, and winking |

The game itself is drawn from the same parts:

| File | What it is |
|---|---|
| `look/*.svg` | the burnt edges, for each side, for phones (`-small`), and for the dark theme (`-dark`) |
| `look/lessons/<lesson>.svg` | the lesson's picture for the top of the burnt side (only its own is in its zip) |
| `menu/name.svg`, `menu/pictures/<lesson>.svg` | the name and the lessons' pictures on the website's menu |
| `js/signs.js` | Bravura's clefs, sharps, flats, naturals, and rests, for abcjs to draw the staff with |

`python tools/pictures.py` draws all of them but the phoenix, which it uses. **Never edit them by hand:** change
`tools/pictures.py` and run it again. It only needs Python. The logos and the wide pictures are never in the game's zips. The lessons' ones and the
whole game's are in each release's icons zip, as PNGs to upload to Kolibri Studio.

## Adding a lesson's picture

1. **Look in `planned()`** in `tools/pictures.py`: its picture may be there. If so, move its line to `lessons()`, with the
   lesson's id, and delete the old file from `art/planned/`.
2. **If not, add a line to `lessons()`** with one of the templates below. Try it first:

   ```bash
   python tools/pictures.py --try "page('[K:D clef=bass] D, F, A, D')"
   ```

   This draws `try.svg`. Look at it large, and at about 160 pixels wide. (Delete it afterwards.)
3. **Run `python tools/pictures.py`.** It draws the picture and adds `"icon_wide"` to the lesson in `edugame.json`.
4. **Show the owner** before it's merged.

GitHub's checks (`python tools/pictures.py --check`) fail when a lesson has no picture, or a picture is out of date.

## The templates

| Template | What it looks like | Use it for |
|---|---|---|
| `page(...)` | burnt along the bottom, with a small phoenix | **anything on a staff with a clef:** clefs, tunes, keys, time signatures, and marks on notes |
| `side(...)` | burnt down the left, with the F and the phoenix in the dark | **anything else:** a rhythm on one line, a piano, signs on their own, or a staff with no clef |
| `unit(...)` | a big phoenix coming out of a burnt corner | **a unit** |

`review=True` gives `page` and `side` a gold star and an excited phoenix. `page(..., beside=metronome())` puts a metronome after the
music, and `unit(..., under=piano("C E G"))` puts a piano below it.

### What goes in them

| Write | For | Example |
|---|---|---|
| ABC notation | music on a staff | `page("[K:clef=bass] F,2 C2")` |
| `staff(abc, spread=1)` | the same, with the notes closer (0.8) or further apart (1.3) | `page(staff("[K:clef=treble] C E G c", spread=.9))` |
| `rhythm(abc)` | a rhythm on one line; every note is `B` | `side(rhythm("[M:4/4] B B B B \|"))` |
| `piano(gold, joined=[])` | one octave, with some keys in gold, and curves joining pairs | `side(piano("E F A B", joined=["E F", "A B"]))` |
| `signs([...], [...])` | signs or tempo words on their own, a list for each row | `side(signs(["dynamicPiano", "<", "dynamicForte"]))` |
| `metronome()` | a metronome | `side(metronome())` |

**The music is written in [ABC notation](https://abcnotation.com/wiki/abc:standard),** as in the game. The pictures understand
this much of it:

- **Notes:** `C` is middle C, `c` the C above, and `C,` the C below. Unlike most ABC, **a plain letter is a quarter note**: `C2` is a
  half note, `C4` a whole note, `C3/2` a dotted quarter, and `C/2` an eighth. `[L:1/8]` makes a plain letter an eighth instead.
- **Beams:** short notes with no space between them share one: `C/2D/2 E/2F/2` is two pairs. `(3` starts a triplet.
- **Signs:** `^F` is F sharp, `_B` B flat, and `=F` F natural. `z` is a rest.
- **Clefs, keys, and time signatures** go in brackets, in the order they're drawn: `[K:Bb clef=bass] [M:6/8]`. `[M:C]` is common time
  and `[M:C|]` cut time. They can come again after a bar line: `[K:clef=treble] C2 | [K:clef=bass] C2`.
- **Bar lines:** `|`, `|:`, and `:|`, with `!segno!` or `!coda!` over them.
- **Marks:** `.C` is staccato, `!accent!C`, `!tenuto!C`, `!fermata!C`, a tie is `C- C`, and a slur `(C D)`.
- **`y`** leaves a wider space.

The size and the place on the page are worked out for you. A sign on its own goes by its name in
[SMuFL](https://w3c.github.io/smufl/latest/), the standard for music fonts. If `tools/pictures.py` says there's no such sign, add it to
`tools/picture_parts.py`, which explains how.

## How they look

- **Show only what the lesson teaches,** as big as it fits, in standard notation. Everything on the staff is in the same dark ink:
  nothing faded, and no colours.
- **The F is a bass clef.** On a staff it's always the clef, with music that's right for the bass clef. **It never goes with a treble
  clef.** Where a picture needs both clefs, the bass clef is an ordinary one: `pictures.py` sees to it.
- **Notes that aren't about rhythm:** one is a whole note, two are half notes, three are eighth notes under one beam, and four are
  quarter notes. In a lesson about rhythm, tunes, or time signatures, they're the notes it teaches.
- **A bar line** comes at the end of a full bar, and between two time signatures or clefs.
- **A scale or a key** shows the 1st, 3rd, 5th, and 8th notes of its scale.
- **Gold is only for piano keys** and a review's star. Black keys stay black, but for one or two to notice.
- **No words, note names, or lesson numbers,** so one picture works in every language. Tempo words like *Allegro* are the same
  everywhere, so they're fine.
- **The name isn't translated.** "Music" is, so it isn't in the logos.
- **The burnt edges are dark brown,** soft and scorched, with no glow and no sparks.
- **The icon is softer than [Edugame Kit's guide](https://github.com/togetherings-org/edugame-kit/blob/main/docs/ICONS.md) asks:** it
  has blurs, so `edugame check` has a note about it and about each wide picture. The owner chose this look.
