# Flame Music design

**Flame Music** (Flame stands for Fundamentals of Learning and Applying Musical Elements; it was called FLAME until
0.6.0) teaches beginners to read standard music
notation: anyone learning an instrument, singing from written music, or playing percussion. It also teaches them to
play what they read on a piano. It isn't ear training: it never asks learners to name a pitch they hear.

It's a **Scored Game** made with [Edugame Kit](https://github.com/togetherings-org/edugame-kit). **Each lesson is a
package of its own**, like Lit Typing's: its own zip and its own Kolibri resource, with its own scoreboard. A round's score is
a percentage (questions right, or beats on time). The learner's best round counts (most %, then the fastest), and 80%
passes a lesson.

## Standards, not formats of our own

Flame Music uses existing standards wherever one exists, and invents no data format.

| What | Standard | Where |
|---|---|---|
| Music shown to learners | **ABC notation** ([abcnotation.com](https://abcnotation.com/wiki/abc:standard)): plain text, short, easy to write by hand and to read in a pull request | `game.js` makes it; `#music[data-abc]` holds the tune on screen |
| Drawing it | **abcjs** (MIT), which reads ABC and draws it as SVG | `vendor/abcjs/` |
| A note as written | Spelled the way **MusicXML** spells it: step (C to B), alter (−1, 0, +1), and octave, in **scientific pitch notation** (middle C is C4) | `js/music.js` (`parse`, `name`) |
| A note as played | **MIDI note numbers** (middle C is 60). They lose the spelling (F♯ and G♭ are both 66), so they're only used to compare what was played | `js/music.js` (`midi`), the piano |
| Keys on a computer keyboard | **W3C KeyboardEvent `code` values** (UI Events), which name a key by where it is, not by the letter printed on it | `js/music.js` (`KEYS`) |
| Saves and scores | Edugame Kit's save format and `scoring` | `edugame.json` |
| Times | Milliseconds on the page's clock (`performance.now()`, `event.timeStamp`) | `js/sound.js`, `game.js` |

If real pieces are wanted later that only exist as MusicXML, converters to ABC exist, so ABC stays the only format
inside the game.

## The piano

Learners answer and play on a piano: keys on the screen (tap or click), or the computer keyboard played like one,
the way Ableton Live's "Computer MIDI Keyboard" works, without velocity.

```
 W E   T Y U   O P          black keys:  C♯ D♯   F♯ G♯ A♯   C♯ D♯
A S D F G H J K L ; '       white keys: C  D  E  F  G  A  B  C  D  E  F
Z X                         an octave lower, higher
```

- The keys are matched by `event.code`, so a French (AZERTY) keyboard plays the same notes from the same places:
  its keys read Q S D F G H J K L M Ù, Z E T Y U O P, and W X. Each language's `lang/*.json` writes the letters
  its usual keyboard shows (`piano.white`, `piano.black`).
- **The letters show on the piano's keys only once the learner has pressed a key on the computer keyboard** (any
  key: Tab, an arrow, a letter; kept on the device, `flame.keyboard_used`), or always or never as Options say
  ("Letters on the piano"). A beginner tapping the screen never sees them, so the A on the key that plays C is never
  taken for its name. Until they show, a line under the piano says a computer's letter keys play it too (hidden on
  phones and tablets: `hover: none` and `pointer: coarse`, and with "Never"). Learn pages show the names of the
  notes the lesson has taught (its `names`) on their keys, above the letters; Try and Check never show names, not
  even to screen readers, since questions ask for them.
- **Questions answered with a note's name** (`namekey`, `readname`) take the key with that name's letter (C for
  C), in a language whose note names are single letters (English; `nameKeys()` in game.js checks the words), as
  well as 1-7. French names notes do ré mi, so it keeps 1-7 only. Meanwhile the piano doesn't play from the
  computer keyboard. Questions answered on the piano are played on it, since finding a note's key is the skill
  they teach: a letter would skip it, has no octave, and can't say which black key.
- It starts at middle C (C4), so it plays C4 to F5; Z and X move it an octave, from C1 to C7 at most.
- Q, R, and I sit in the gaps between black keys and play nothing.
- A held key plays once (`event.repeat` is ignored); keys with Ctrl, Alt, or Cmd held are left to the browser;
  every key handled calls `preventDefault()` (Firefox opens Quick Find on `'`); every key is let go when the page
  loses the keyboard, so no note gets stuck.
- Melodies only: many computer keyboards can't register some combinations of three or more keys at once, so chords
  aren't asked for on it.
- A computer keyboard reaches the game in Kolibri only after a tap inside it (Kolibri's frame doesn't give the
  game the keyboard by itself).

MIDI instruments and the microphone aren't used for now: browsers only allow them on secure (HTTPS) pages, and
Kolibri is often served over plain HTTP on a school network. Web MIDI also doesn't work in Safari. Either could be
added later as another way to play, using the same MIDI numbers.

## Sound and timing

Sound is made with Web Audio, with no sound files (a soft triangle-wave note, and clicks for the metronome), so
there's nothing to license and the zip stays small. abcjs's own player isn't used: it would load instrument samples
from the web.

- Metronome clicks are put on the sound card's clock ahead of time, so they never drift (a `setInterval` metronome
  drifts audibly within a few bars).
- Each click's time is turned into the page's clock, adding the sound card's own delay (`outputLatency`), and taps
  are measured on the page's clock (`event.timeStamp`).
- **The count-in measures the device's delay.** Learners tap along with four clicks before the bars start. The
  median of how early or late those taps were (at most 250 ms either way) is taken off every later tap, so a slow
  touchscreen or Bluetooth speaker doesn't make every tap "late".
- **Judging:** each beat takes the nearest tap within 150 ms that no other beat has taken. Taps left over are
  extra, and each takes a hit away, so tapping all the time scores nothing.

## How a lesson works

Like Lit Typing: first teach one small thing, then practise it, then check it. Each lesson only uses what earlier lessons
taught.

1. **Learn:** one to five short pages, each teaching one idea. Pages about notes show **a staff above a piano**:
   tapping a key shows its note on the staff, and tapping a note lights its key, so learners read the staff and learn
   the piano together.
   - **Your turn:** a page that teaches something ends with one or two questions about **that page only**
     (js/lessons.js's `TURNS`), with the page's words still shown above them. Not scored: a wrong answer is crossed
     off, a hint shows, and it's tried again. Then the next page. "Back to the lesson" goes back to the page.
2. **Try**, only in lessons that **play** (rhythms and tunes): one rhythm or tune at a time, as many as the learner
   likes. Listen first, Try this again, Another one, and Start the check whenever they're ready; after two good ones
   (80% or more), it says they're ready. Not scored. Lessons about **knowing** something (the staff, the clefs, sharps
   and flats) have no Try: the turns were their practice, and after the last page comes the check.
3. **Check:** scored. 80% passes. On a wrong answer, the right note shows on the staff and its key lights, then the
   round goes on.

Practice used to be a separate round of questions before the check, too much like the check itself. If the turns and
the open Try don't work out, **guided practice** is the idea to try next: a Practise round again, but stepping from
help to none (the first question shows its answer, the second its hint, the third is on the learner's own).

**Questions come from a balanced set:** each answer as often as the others, shuffled, and never the same question
twice in a row. Answers are mostly played **on the piano** (on the screen, or the computer keyboard), so naming a note
and finding its key become one skill. Name buttons appear only where the lesson is about names.

**Help that steps back:** hints show in Check until the learner knows the lesson (a best of 90%), or as they choose
in Options (**Help: Until I know it / Always / Never**, the kit's `EduGame.addHelpOption`).

**Reviews** close each unit, like Lit Typing's checkpoints: recommended, not required, with no Learn pages.

**Note names** follow the language: letters (C D E F G A B) in English, do ré mi fa sol la si in French. The lessons
teach landmarks and stepping, which work in every language. English mnemonics ("Every Good Boy Does Fine", "FACE")
can be an extra tip on the English pages.

## Paths

Different players need different things. A violinist needs the treble clef, a cellist the bass clef, a drummer only
rhythm, and a pianist both clefs. So after the shared start, the lessons split into paths that don't depend on each
other.

```
Rhythm ─▶ Pitch ─▶ Clefs ─┬─ Treble clef ─┐ ─▶ Playing (your clef) ─▶ Key signatures ─┬─ Sharps ─┐ either order,
(everyone;                └─ Bass clef ───┘                         (in your clef)       └─ Flats ──┘ then the other
 percussion: Rhythm ─▶ Time signatures ─▶ Marks and terms)
                                                                     ─▶ Time signatures ─▶ Marks and terms
                     Later: More clefs (grand staff, alto clef, tenor clef), Choir, Tonic sol-fa, Drum kit
```

- **Rhythm comes first.** It's simpler than pitch, needs nothing else, and is all many percussion players need.
- **Treble and bass are parallel paths.** Each bass lesson mirrors a treble lesson in purpose and pace, so a learner
  can take either one without the other. **Treble is the default** for anyone who isn't sure.
- **Sharps and flats are two sections that everyone takes**, one after the other, in either order. Each section
  stays together, so every new key visibly builds on the one before (one more sharp, or one more flat).
- **Playing units follow the learner's clef.**

### Who takes which path

| Treble clef | Bass clef |
|---|---|
| Violin, flute, oboe, clarinet, all saxophones, trumpet, French horn (mostly), recorder | Cello, double bass, bassoon, trombone, euphonium, tuba |
| Guitar, ukulele, mandolin, and xylophone and glockenspiel | Bass guitar, timpani |
| Soprano, alto, and tenor voices | Baritone and bass voices |
| Piano, right hand | Piano, left hand |

- Guitar, tenor voice, double bass, and bass guitar sound an octave lower than written. They read the same notes, so
  the lessons don't change; a Learn page explains the small 8 under the treble clef in tenor parts.
- **Tenors who sing from hymnals** also read the bass clef: hymnals print the tenor part on the bass staff.
- The viola reads the **alto clef**, and the cello, bassoon, and trombone read the **tenor clef** for high passages:
  an optional unit.
- Euphonium and baritone parts in British-style brass bands are written in the treble clef.

**Keys by kind of music**, for the Learn pages' examples and for which ladder the menu suggests first:

| Tends to use | Who |
|---|---|
| Sharp keys (G, D, A, E) | String instruments (their open strings are G, D, A, E, and C) |
| Sharp keys (E, A, D, G) | Guitar, bass guitar, ukulele, mandolin; folk, rock, country, and bluegrass |
| Flat keys (F, B♭, E♭, A♭) | Concert and brass bands, jazz, and most wind and brass music (many of the instruments are pitched in B♭ or E♭); gospel music often too |
| Both | Piano, choirs, and orchestras. Singing music chooses keys to suit the voices, so singers meet both |

**Transposing instruments:** a trumpet or clarinet in B♭ sounds B♭ when it reads C, and an alto saxophone in E♭ sounds
E♭. Flame Music teaches reading written notes, so the lessons don't change. A Learn page in B♭ major explains it, and
later an option could play the note the instrument actually sounds.

### In Kolibri, on the website, and offline

- **In Kolibri**, each lesson is a resource of its own: it can't open another lesson or see another lesson's results.
  The paths are the channel's folders ("Start here: rhythm", "Pitch", "Clefs: treble clef", "Clefs: bass clef",
  "Playing", "Key signatures: sharps", "Key signatures: flats", and the later units), and coaches can make
  lesson plans from them. A lesson's result screen names the next lesson in its path ("Next: D and E"), with
  no button. The channel's description says which path suits which instrument or voice.
- The shared lesson **"Which path is yours?"** (a Learn page at the end of Pitch) lists instruments and voices
  and the folder each should take next.
- **The website's menu** shows one unit at a time, with the units down the side (`menu/units.js`, over the kit's menu). It has a card for each unit (`group` in each package's `config.menu`, in edugame.json): Rhythm,
  Pitch, Clefs, Playing, and Key signatures. A unit with paths has a **section** for each (`heading`: Treble clef
  and Bass clef; Sharps and Flats), and with `"numbers": "heading"` in `pages.menu` each section (or a card with
  none) is numbered from 1, with its own "x of y done" by its heading, and no total for the card: a treble-only
  learner never sees "8 of 16". A review (`"review": true`) has a ★, isn't counted, and takes a whole row of its own
  below its section's lessons. **Optional** lessons (`"optional": true`: keys with 5 to 7 sharps or flats) come
  after the review, say "Optional", aren't counted, and are never "Next". These are the kit's menu settings (0.6.4),
  and `menu/menu.js` and `menu/menu.css` are the kit's own (`menu/units.js` and `menu/look.css` are ours).
- **On the website and in the offline all-lessons copy** (the kit's menu, as Lit Typing has), the menu starts with **"What do
  you play or sing?"**: instruments, voices, "Piano", "Drums and percussion", and "Not sure yet" (treble). The answer
  highlights a path and suggests which key ladder to take first (sharps for strings and guitar, flats for band
  instruments, either for piano and voices). It's only a suggestion: every lesson stays open, and the answer can be
  changed. Results show a **Next lesson** button there.
- Review lessons stand alone, since in Kolibri they can't know what a learner got wrong in earlier lessons.

## Lessons

Ids are the scoreboards' names: never change one after a release. (0.1.x's lessons `staff`, `landmarks`, and `beat`
were removed in 0.2.0, before any release; `pitch-1`, `pitch-2`, and `rhythm-1` take their place.) Each lesson's
data is in `js/lessons.js`.

### Rhythm (everyone, first) — built in 0.2.0

On a one-line percussion staff (ABC `clef=perc stafflines=1`). Rhythms are tapped: Space, the big Tap button, or
any letter key of the piano rows. From `rhythm-3` on, notes of two beats or more must be held into their last beat
(less 150 ms of leeway: a half note past its first beat, a whole note past its third), since learners let go early
to be ready for the next note. Each rhythm is two bars, made at random from what the lesson has taught (`js/rhythm.js`): halves and
longer start on a strong beat, and every rhythm has at least one of the lesson's new note or rest. A tapped note sounds
while it's held.

- **Learn:** two or three pages, each with an example to **Listen** to (a bar of clicks to count in, then the
  rhythm, with each note lit as it plays and the count shown).
- **Your turn** on the Learn pages: how long a note lasts, and whether a bar adds up (rhythm 1 has none).
- **Try:** rhythms, one at a time, as many as the learner likes (above).
- **Check:** two questions and three rhythms (rhythm 1: four rhythms at different tempos; the review: four
  questions and six rhythms, with no Learn or Try). A question is a point, and a rhythm is the share of its notes
  tapped right (an extra tap takes a note away). The count shows while playing until the learner knows the lesson.
- **Questions:** "How many beats does the note (or rest) marked ▼ last?" (an ABC annotation marks it), and "How
  many beats does this bar add up to?" (a bar one beat short, right, or one beat over).

| Id | Lesson | Learn |
|---|---|---|
| `rhythm-1` | Keep the beat | The beat is a steady pulse; tap along with the metronome, after a count-in that measures the device's delay |
| `rhythm-2` | Quarter notes and bars | One beat each, four to a bar of 4/4, counted "1 2 3 4" |
| `rhythm-3` | Half notes | Two beats: press and hold |
| `rhythm-4` | Whole notes | Four beats |
| `rhythm-5` | Rests | Count the beat, but don't play |
| `rhythm-6` | Eighth notes | Two to a beat, counted "1 and 2 and" |
| `rhythm-7` | 3/4 and dotted half notes | Three beats to a bar; a dot adds half again |
| `rhythm-8` | Dotted quarter notes and ties | A tie joins two notes into one longer one |
| `rhythm-r` | Review: rhythm | |

### Time signatures (everyone; percussion can come straight from Rhythm) — built in 0.6.0

On the rhythm lessons' one-line staff, so no clef or pitch is needed. A time signature is data in `js/rhythm.js`
(`METERS`): how long a bar is, what **gets the beat** (the metronome clicks on it, and bpm counts it), what the
**count** counts, and any grouping. Note lengths stay in quarter notes inside the code; questions turn them into the
time signature's own counts. ABC writes common time as `M:C` and cut time as `M:C|`, and abcjs draws the signs.

| Time signature | Bar (quarter notes) | Beat (clicks) | Counted | Long notes held |
|---|---|---|---|---|
| 4/4, C | 4 | quarter | 1 + 2 + 3 + 4 + | half notes and longer |
| 2/4 | 2 | quarter | 1 + 2 + | half notes |
| 2/2, ¢ | 4 | half | 1 + 2 + (the + on the quarter notes) | whole notes |
| 6/8 | 3 | dotted quarter (an example can click every eighth) | 1 2 3 4 5 6 | dotted half notes |
| 5/4 | 5 | quarter, beat 4 a higher click (3 + 2) | 1 2 3 4 5 | half notes and longer |

- Counting shows **+** for "and" (said "and", "et" in French). 6/8's eighth notes are beamed in threes; in 5/4 a
  long note never crosses from the 3 into the 2.
- **Questions:** how long a note or rest lasts, in the time signature's counts (in cut time a half note is 1 beat;
  in 6/8 a dotted quarter note is 3 counts); how many beats a bar adds up to (in cut time, the question says so);
  which time signature fits a bar shown with none (from the lesson's own, each a different length); and which
  time signature means the same as C or ¢.

| Id | Lesson | Learn |
|---|---|---|
| `time-1` | 2/4 time | Two quarter-note beats to a bar: marches and polkas. Every note lasts as in 4/4; a whole note doesn't fit in a bar |
| `time-2` | Common time and cut time | C is common time, 4/4. ¢ is cut time, 2/2: the half note gets the beat, counted 1 + 2 +, and the metronome clicks on half notes. Music that moves fast |
| `time-3` | 6/8 time | Six eighth-note counts, beamed in threes, 1 and 4 strongest (the metronome on every eighth); a quarter note is 2, a dotted quarter 3, a dotted half 6; then felt in two, the dotted quarter note getting the beat (Practise and the check click in two, and count six) |
| `time-r` | Review: time signatures | 2/4, cut time, 2/2, 6/8, and 3/4 |
| `time-4` | 5/4 time (optional) | Five beats, felt as 3 + 2: beats 1 and 4 stronger, a long note inside its group |

### Marks and terms (planned; percussion can take it after Time signatures)

On the one-line rhythm staff too. Four sections, each with its own review, in this order:

| Section | Teaches | Practised by |
|---|---|---|
| Dynamics | pp to ff, crescendo and decrescendo (words and hairpins), sfz | Questions only (a tap or key carries no loudness); Listen plays them louder and softer |
| Articulation | Staccato, tenuto, legato and slurs (a slur isn't a tie), accents | Tapping: staccato let go early, tenuto held its full length (the game already times how long a key is held); accents are questions |
| Tempo | Largo to presto, ritardando, accelerando, a tempo, fermata, metronome marks | Tapping with a metronome that slows down or speeds up, and a fermata held until the next count-in; the words are questions (slowest to fastest) |
| Repeats and roadmaps | Repeat signs, first and second endings, D.C., D.S., Coda, Fine | Tapping a rhythm that repeats, in the right order; "which bar comes next?" |

Listening only ever shows what a mark means: it's never the question, since Flame Music isn't ear training.

### Rhythm: more to come

- **Eighth rests** with the eighth notes (`rhythm-6`), so a note can come on the + alone.
- Optional, after the review: **sixteenth notes and rests** (counted 1 e + a: "one ee and uh"), slower; and
  **triplets** (counted "one puh let, two puh let", three to a beat), which lead into 6/8.

### Pitch: the staff and the keyboard (everyone) — built in 0.3.0, named Pitch in 0.6.0

No clef yet, so no note names on the staff. A staff sits above a piano of C4 to F5, fixed (no octave buttons, and
no note names shown on it). A staff with no clef draws its notes where the treble clef would, so a key played lines
up with the staff: the bottom line sounds E4, and middle C is the ledger line below. Black keys don't show on the
staff yet (sharps and flats are taught on the keyboard here; on the staff, with a clef, in each clef's lesson 8). Questions
come from `js/staffq.js`.

- **Learn:** pages with a staff, a piano, or both. **Show me** plays the staff's notes in turn, each lit on the staff
  and on the piano, or lights groups of keys. Some pages let the learner play: each white key played shows on the
  staff.
- **Your turn** on the Learn pages, no Try. **Check:** six questions (the review: twelve, with no Learn pages). Answers are buttons, or keys played on the piano (the screen's, or the computer keyboard).
  On a wrong key in the check, the right key is marked ✓.

| Id | Lesson | Learn | Questions |
|---|---|---|---|
| `pitch-1` | Lines and spaces | Five lines and four spaces, counted from the bottom; a note sits on a line or in a space; play and see | Line or space? Which line, or which space? |
| `pitch-2` | Up and down | Higher on the staff sounds higher, and is further right on the piano | Higher or lower? Play two notes going the same way as these |
| `pitch-3` | Steps and skips | Line to the next space is a step, line to line a skip; on the piano, the next white key, or jumping one | Step or skip? The first note is lit: play the second |
| `pitch-4` | Black keys in twos and threes | The repeating pattern, which is how you find your place | Tap a black key in a group of two (or three); is the lit key in a group of two or three? |
| `pitch-5` | C, D, and E | The white keys' names; C just left of two black keys; middle C; D between them, E just right | Play a C (any octave); name the lit key; play middle C |
| `pitch-6` | F, G, A, and B | F just left of three black keys, G and A between, B just right; C to C | Play an F (and so on); name the lit key (asking about F, G, A, and B twice as often) |
| `pitch-7` | Half steps and whole steps | A half step is the very next key, black or white; a whole step has a key between. **E–F and B–C have no black key between them, so they're half steps**, though the staff draws every step the same | Half or whole step? Play a half (or whole) step up (or down) from the lit key |
| `pitch-8` | Sharps, flats, and naturals | ♯ raises a note a half step (the next key to the right), ♭ lowers it (the next key to the left), so each black key has two names: F♯ is G♭. ♮ is the plain note, the white key; a note with no sign is natural too. On the keyboard only: a staff with no clef can't name its notes. Then: **which path is yours?** | Play F♯ (or B♭, or F♮: a natural now and then), in any octave; which of three names is the lit black key's (all sharps, or all flats)? |
| `pitch-r` | Review: the staff and the keyboard | | All of these, twelve questions |

The note names took two lessons, not one (C, D, and E, then F, G, A, and B), for beginners' sake.

### Treble clef and bass clef (parallel; treble is the default) — built in 0.4.0

Each lesson reads notes on the staff and plays them on the piano at once. From the first lesson, playing a note asks
for the right octave. Lessons work as in the staff and keyboard unit (Learn with Show me and "Try it" pages, a turn
after the pages that teach, six questions in the check, ten in a review), with a clef on the staff and notes named ("G4").

- **Questions** (`js/staffq.js`): play the note shown (its own key, in its own octave); name it (the seven name
  buttons); which of three notes is the one named; a half step or a whole step between two notes taught. Each
  lesson asks most about its new notes (`asks`), and pairs and review questions come from every note taught.
- **The piano** shows each lesson's range: treble C4 to F5, then A3 to C6 for ledger lines and the review; bass C3
  to F4, then E2 to E4 from the bottom of the staff on. The letter keys play 18 keys from a C (C4 treble, C3 bass);
  where the piano shows more, **Z and X** (or the Lower and Higher buttons) move them an octave, and the piano says
  which keys they play.
- **The C major scale** lessons label each step 1 (whole) or ½ (half). The English pages give the mnemonics for the
  lines and spaces ("Every Good Boy Does Fine", "FACE", "Good Boys Do Fine Always", "All Cows Eat Grass"); the French
  pages list the names instead.
- The two paths match lesson for lesson (a test checks they ask the same kinds of question and have as many Learn
  pages).

| Treble id | Treble lesson | Bass id | Bass lesson | Learn (both) |
|---|---|---|---|---|
| `treble-1` | The treble clef, G, and middle C | `bass-1` | The bass clef, F, and middle C | The clef marks one line: treble curls round G above middle C; bass's two dots sit either side of F below middle C. Then middle C on its own short line: two notes, so the very first questions have something to tell apart |
| `treble-2` | D and E | `bass-2` | B and A | Step away from middle C. Treble steps up, two whole steps. Bass steps down, and B is only a **half step** below C: the staff looks the same, the piano shows the difference |
| `treble-3` | F and A | `bass-3` | G and E | Treble: E to F is a **half step**, the first on the way up; then A, a skip past G (the clef's line, known from lesson 1). Bass: G a whole step below A; then E, a skip past F (the clef's line), and F to E is the **half step** on the way down |
| `treble-4` | B and C | `bass-4` | D and C | An octave: middle C to the C above it (treble, passing the half step B–C), or middle C to the C below it (bass) |
| `treble-5` | The C major scale | `bass-5` | The C major scale | You've just read and played C to C. Its pattern is whole, whole, half, whole, whole, whole, half, which is what makes it sound major. All white keys, so no sharps or flats |
| `treble-6` | The top of the staff | `bass-6` | The bottom of the staff | The rest of the staff: D, E, F (treble), or B, A, G (bass) |
| `treble-7` | Ledger lines | `bass-7` | Ledger lines | Notes above and below the staff |
| `treble-8` | Sharps and flats on the staff | `bass-8` | Sharps and flats on the staff | The sign goes just before its note, on its line or space; it lasts to the end of the bar, for that line or space; the bar line ends it, and ♮ cancels it. Questions: play a note with a sign; play a few notes in a bar where a sign is repeated, cancelled by a natural, or ended by a bar line (each note marked on the staff as it's played) |
| `treble-r` | Review: the treble clef | `bass-r` | Review: the bass clef | |

Notes are written the way an engraver writes them (`spell` in `js/music.js`): from the notes as played ("F#4") and
the key, a sign only where the key signature and the bar so far don't already give the note. Lesson data and
questions list the notes as played, so the staff and what the piano wants can't disagree.

### Playing (in the learner's clef) — built in 0.5.0

Each has a treble and a bass version (`play-t1`, `play-b1`, and so on), side by side as the clef paths are, with a
section of its own in the Playing card (Treble clef, Bass clef; each lesson's short name there, such as
"Play what you see", is `menu.play-1` and so on). Tunes are read from the clef's staff and played on the piano.

- **One hand on five white keys, C to G:** thumb on middle C, right hand (treble), or little finger on the C below
  it, left hand (bass). On a computer, the first five letter keys of the middle row play the same five notes (the
  letters start at C4 in treble and C3 in bass).
- **Tunes are made at random** (`js/tune.js`): rhythms from the lesson's note values (js/rhythm.js), and pitches
  that start on C, E, or G, move by steps and skips (mostly steps, now and then the same note again), use at least
  three notes, and end on C.
- **Read** (lesson 1, untimed): the next note to play is lit on the staff, and the game waits for its key. A wrong
  key is marked; the right key lights in Try (and in Check with help on). A note right the first time counts.
- **In time** (lessons 2 to 4): **Start** plays a bar of clicks to count in, then the metronome, as for rhythms
  (72 a minute). The keys played are judged at the end (`js/tune.js`'s `judge`): each note needs its own key on
  time (the rhythm lessons' window), and long notes held into their last beat. A key on time but wrong is "on the
  wrong key"; keys no note took are extra, and each takes a note away. While a tune plays, a key sounds as long as
  it's held. **Listen** (Learn, and Try) plays the tune, each key lit as its note sounds.
- **Try:** one tune at a time, as many as the learner likes, as for rhythms. No turns: playing is practised in Try.
  **Check:** three tunes (A whole tune: two; the review: four,
  one of each lesson's kind, the last four bars long). A tune scores the share of its notes played right.

| Treble id | Bass id | Lesson | Tunes |
|---|---|---|---|
| `play-t1` | `play-b1` | Play what you see | Two bars of quarter notes, untimed. Learn: the hand's five keys (Show me), and a tune shown note by note |
| `play-t2` | `play-b2` | Play in time | Two bars of quarter notes, with the metronome. Learn: Listen; look ahead |
| `play-t3` | `play-b3` | Longer notes | Two bars with half notes or whole notes, held |
| `play-t4` | `play-b4` | A whole tune | Eight bars, two to a line (so the notes stay big on a phone), mostly notes with quarter and half rests now and then |
| `play-tr` | `play-br` | Review: playing | Four tunes, one of each kind |

### Key signatures (everyone, in their own clef; sharps and flats in either order) — built in 0.6.0

Two sections, **Sharps** and **Flats**. Each key lesson is one key (`kind: "key"` in `js/lessons.js`). A key lesson
has no clef of its own: every learner takes these, so the learner chooses (Options: "Clef for key signatures",
kept on this device, treble by default). The first Learn page says which clef it is, with a link to Options, and
the lesson is drawn in that clef from then on (`forClef` in `js/lessons.js`). On the treble staff a scale starts in
the 4th octave (G4 to G5); on the bass staff in the 3rd for C, D, and E, and the 2nd for the others (G2 to G3), so it
stays near the staff.

Every key is taught as the major-scale pattern (whole, whole, half, whole, whole, whole, half) starting on a new
note, which is why it needs one more sharp or flat.

- **Learn:** the key's scale with its key signature (steps labelled 1 and ½, Show me plays it), and the **circle of
  fifths**: the twelve major keys round a circle, C at the top, the lesson's key filled in and its section's keys
  before it ringed, so each key has a place to hang on (a reference, not something to memorize). Each section's
  first lesson starts with what a key signature is (every note of that name, in every octave, all through the
  music). Turns: play the note the signature changes, and the key's newest sharp or flat; name the key.
- **Questions:** which major key has this key signature (three keys from the section to choose from); play a note
  on the staff as the key signature says (the key's sharps or flats twice as often as its other notes).
- **Practise and Check also play:** the key's **scale**, up from its key note, and a **short tune in the key** (four
  bars, read at your own pace), with the hand on the key's 4th to 8th notes (G major: C D E F♯ G), so it has the
  key's newest sharp (the 7th note) or flat (the 4th) and comes home to the key note at the top. Check: six
  questions, then the scale and a tune; a review: eight questions and two tunes, in its four keys.
- Each section teaches its shortcut: with sharps, the key is a half step above the last sharp; with flats, it's the
  next-to-last flat (F major, with one flat, is the one to remember). Learn pages name who plays in that key a lot,
  and B♭ major explains instruments in B♭ (they read the same written notes; Flame Music teaches reading them).

| Sharps id | Lesson | Flats id | Lesson |
|---|---|---|---|
| `sharps-1` | G major (1 sharp): what a key signature is | `flats-1` | F major (1 flat): what a key signature is |
| `sharps-2` | D major (2 sharps): the shortcut | `flats-2` | B♭ major (2 flats): the shortcut; instruments in B♭ |
| `sharps-3` | A major (3 sharps): the order of sharps | `flats-3` | E♭ major (3 flats): the order of flats |
| `sharps-4` | E major (4 sharps) | `flats-4` | A♭ major (4 flats) |
| `sharps-r` | Review: key signatures with sharps | `flats-r` | Review: key signatures with flats |
| `sharps-5` | B major (5 sharps), optional | `flats-5` | D♭ major (5 flats), optional |
| `sharps-6` | F♯ major (6 sharps), optional | `flats-6` | G♭ major (6 flats), optional |
| `sharps-7` | C♯ major (7 sharps), optional | `flats-7` | C♭ major (7 flats), optional |

Keys that share a place on the circle (B and C♭, F♯ and G♭, C♯ and D♭) say so. Minor keys (each major key's relative
minor) are for later.

### Later units

| Unit | For | Lessons |
|---|---|---|
| More clefs | Pianists, organists, some tenors; viola; cello, bassoon, and trombone | Three sections, each with its own review: **Grand staff** (the two staves meeting at middle C; reading across them, and some playing, but never two notes at once), **Alto clef** (viola), and **Tenor clef** (cello, bassoon, and trombone). Most learners need only one of alto and tenor |
| Choir: four parts | Choir singers | The hymn layout (soprano and alto on the treble staff, tenor and bass on the bass staff); finding your own part (stems up or down); following it while the other parts are there |
| Tonic sol-fa | Choirs that read sol-fa (many in West Africa) | Do is the first note of the key, wherever the key signature puts it |
| Drum kit | Drummers | Each line and space is a drum or cymbal; notes with an x for cymbals |

## How it's tested

- `node tests/unit.js`: `js/music.js` (MIDI numbers, ABC for each octave, staff places on both clefs, the keyboard
  layout, the count-in delay) and `js/rhythm.js` with `js/lessons.js` (lengths, ABC with beams, ties, and a marked
  note; tied notes as one tap; judging on time, held long enough, and extra taps; every lesson's rhythms, made 40
  times each, add up to whole bars, start long notes on strong beats, and have what the lesson teaches), and
  `js/tune.js` (every Playing lesson's tunes, made 40 times each, stay in the hand, start on C, E, or G, end on C,
  and move by steps and skips; ABC with a clef and rests; judging keys in time), and every Learn page's turn (a
  turn or none for each page, only kinds the lesson has, about notes taught by then, made right; the two clef paths
  match page for page). Keys: every key's sharps or flats in their order and its scale's whole and half steps; notes
  written as the staff writes them (key signatures, signs to the end of the bar, naturals, bar lines); the key
  lessons' sections, reviews, and optional keys; every key lesson in both clefs (questions right, notes on the
  piano, tunes in the hand ending on the key note); the menu's packages, sections, reviews, and optional lessons.
- `python -m tests.e2e_browser` (`--only` runs some parts; GitHub runs it in 4 jobs at once, `EDUGAME_PART=2/4` one job's share): each lesson served as its own package, as learners get
  it. Both languages open and fit a phone; every word reads 4.5:1 in both themes. Rhythm 1 the whole way (Learn
  with Listen, a missed exercise and Try this again, Another one, ready after two good ones, Check at 100%); turns
  (the page's words shown, a wrong answer crossed off and tried again, back to the page, ready for the check after
  the last page's turn, Try after a rhythm lesson's), and the checks of rhythm 3, 5, 6, 7, 8, and
  the review at 100% (by key presses sent when each note is due). A long note held with a key while the mouse rests
  on the Tap button's edge. A check done badly scores 0%. French Learn pages. Every Playing lesson's check at 100%
  (tunes read by tapping each key, tunes in time by each note's own computer key when it's due), and a tune read
  with a wrong key, and one in time with a wrong key and a long note let go too soon. Every clef and key lesson's
  check at 100%. A key lesson's clef changed in Options (the staff redrawn on the bass clef), its turns, Practise's
  scale and tune in the key, and its check. The website's menu: its cards, sections with their own counts, reviews,
  and optional lessons.
- `tests/kolibri_play.py`: the steps the kit's real-Kolibri and games page tests play (the first lesson's check).

## The look

Approved by the owner in December 2026, from the logos (docs/PICTURES.md): parchment with burnt edges. It's the kit's bold look
(`look` in edugame.json) with `style.css` over it.

- **Two layouts** (`#stage`'s `data-view`, set by `view()` in `game.js`). `side`: burnt down the left, for Learn pages, questions
  answered with buttons, and results. `bottom`: the staff right across, and the piano or Tap on the burnt part, for anything played.
  On phones, `side` is a band at the top and one at the bottom.
- **The burnt side shows the lesson's own picture** (`look/lessons/`), then the phoenix in the middle of the space.
- **The phoenix's bubble has only right and wrong,** in a few words ("Not that key."). Hints and how a whole tune went are on the page.
  While learning and practising he's surprised (singing) at a right note and confused at a wrong one; in a check his face changes only
  after an answer, so he isn't a distraction.
- **Buttons:** gold for the main one, tan for Listen and Show me, and brown for the header's and for going back. In the dark
  theme, tan and brown swap on the parchment, but not on the burnt part.
- **How far you are** (`js/counter.js`): a quarter note for each one done and a quarter rest for each to come, in bars of 4 (of 3
  when there are 3, 6, 9 ...), with a double bar at the end. It's a picture of "Page 2 of 4" beside it.
- **The note to play next** is gold with an arrow: over the note, or over the end of its stem when the stem goes up.
- **Fonts:** Atkinson Hyperlegible Next (the kit's) for everything read, Besley for lesson titles and the units' buttons, Norican for the
  unit's name at the top of the menu only, and Bravura for the staff and for ♯, ♭, and ♮ in words. ✓ and ✗ are always the kit's symbol font.
- **Finished cards** on the menu have the logos' gold seal, and their own yellower green, not the green for a right answer.

## Accessibility

Lessons can be played with the keyboard alone (1-7 or a note name's letter choose an answer, the arrows move
between buttons, Space taps), and the ⌨ button lists the keys. Screen readers: each question is read out
(`EduGame.prompt`, or the keyboard moving to it) and is the description of the answer buttons and the piano, so
their "where am I" key (NVDA+Tab) reads it again; feedback is said once with `EduGame.say`. The piano is
`role="application"` while it plays, so screen readers in browse mode let its letters through. Green marks right and red-orange wrong, always with a word or a mark too, and gold (with an arrow) the note to play.
Reading notation is a visual skill: the staff is drawn as a picture whose description never gives the answer away,
so this game can't teach it to someone who can't see the staff.

## Licences

- Flame Music: see `LICENSE` and `edugame.json`.
- abcjs: MIT, © Paul Rosen and Gregory Dyke (`vendor/abcjs/LICENSE.txt`).
- The pictures: see `CREDITS.md` (`docs/PICTURES.md` says how they're made).
