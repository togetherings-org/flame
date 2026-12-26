"""
pictures.py - draws Flame Music's pictures: a wide (16:9) one for each lesson and each unit, the icon, and the two wide logos.

    python tools/pictures.py               draw them all again (run it after changing lessons() below, or edugame.json)
    python tools/pictures.py --check       say which are missing or out of date, and change nothing (GitHub's checks run this)
    python tools/pictures.py --try "page('[K:D clef=bass] D, F, A, D')"      draw one picture to try.svg, to look at

To add a lesson's picture, give it a line in lessons(): choose a template (page, side, or unit) and write its music in ABC
notation, the standard that the game itself uses. docs/PICTURES.md explains the templates, with examples and the rules.

Python's standard library only. The music signs, the F, and the burnt edges are outlines in tools/picture_parts.json
(tools/picture_parts.py adds a sign), and the phoenix is in art/phoenix/, so the pictures look the same on every device.
"""
import json
import math
import os
import random
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with open(os.path.join(ROOT, "tools", "picture_parts.json"), encoding="utf-8") as _f:
    PARTS = json.load(_f)

WIDTH, HEIGHT = 640, 360                                 # a wide picture's own units
INK, PAPER, CREAM = "#3a1016", "#fdf3df", "#fbe9c8"
GOLD, STAR = "#f0b545", "#fbbf24"                         # piano keys to notice, and a review's star


class PictureError(Exception):
    pass


# ================================================================ small shapes

def n(value):
    text = "%.2f" % value
    return text.rstrip("0").rstrip(".") if "." in text else text


def path(d, fill=INK, **more):
    return '<path d="%s" fill="%s"%s/>' % (d, fill, "".join(' %s="%s"' % (k.replace("_", "-"), v) for k, v in more.items()))


def line(d, width, colour=INK, cap="butt"):
    return path(d, "none", stroke=colour, stroke_width=n(width), stroke_linecap=cap, stroke_linejoin="round")


def group(inside, x=0, y=0, scale=1):
    return '<g transform="translate(%s %s) scale(%s)">%s</g>' % (n(x), n(y), ("%.4f" % scale).rstrip("0").rstrip("."), inside)


def outline(part, x, y, scale, colour=INK):
    """A sign or a word with its starting point at x, y."""
    return '<path transform="translate(%s %s) scale(%s %s)" d="%s" fill="%s"/>' % (
        n(x), n(y), "%.4f" % scale, "%.4f" % -scale, part["path"], colour)


SIGN = 0.24                                              # Bravura draws a staff space as 250 units, and we as 60


def sign(name, x, y, size=1, middle=False):
    if name not in PARTS["signs"]:
        raise PictureError("There's no sign called %s yet: add it with tools/picture_parts.py." % name)
    part = PARTS["signs"][name]
    s = SIGN * size
    return outline(part, x - (part["box"][0] + part["box"][2]) / 2 * s if middle else x, y, s)


def sign_width(name):
    return PARTS["signs"][name]["width"] * SIGN


# ================================================================ music, from ABC notation
#
# Everything here is in staff units: 60 to a space, the top line at 0, the middle line at 120, and the bottom line at 240.

MIDDLE = {"treble": ("B", 4), "bass": ("D", 3), "alto": ("C", 4), "tenor": ("A", 3), None: ("B", 4)}
SHARPS, FLATS = "FCGDAEB", "BEADGCF"
KEYS = {"C": 0, "G": 1, "D": 2, "A": 3, "E": 4, "B": 5, "F#": 6, "C#": 7,
        "F": -1, "Bb": -2, "Eb": -3, "Ab": -4, "Db": -5, "Gb": -6, "Cb": -7}
SIGNATURE = {1: [("F", 3), ("C", 3), ("G", 3), ("D", 3), ("A", 2), ("E", 3), ("B", 2)],     # in the bass clef
             -1: [("B", 2), ("E", 3), ("A", 2), ("D", 3), ("G", 2), ("C", 3), ("F", 2)]}
MARKS = {".": "articStaccato", "!accent!": "articAccent", "!>!": "articAccent", "!tenuto!": "articTenuto"}
ACCIDENTALS = {"^": "accidentalSharp", "_": "accidentalFlat", "=": "accidentalNatural"}
TOKENS = re.compile(r"""\s*(?:
      \[(?P<field>[KML]):\s*(?P<value>[^\]]*)\]
    | (?P<bar>\|:|:\||\|)
    | (?P<mark>![^!]+!|\.)
    | (?P<triplet>\(3)
    | (?P<slur>[()])
    | (?P<note>(?P<acc>[_^=]?)(?P<step>[A-Ga-gz])(?P<octave>[,']*)(?P<num>\d*)(?P<den>/?\d*))(?P<tie>-?)
    | (?P<space>y)
    )""", re.X)


def height_of(step, octave, clef):
    """Where a note sits: 0 is the top line, and each step down is 30."""
    middle, at = MIDDLE[clef]
    return 120 - 30 * (("CDEFGAB".index(step) + 7 * octave) - ("CDEFGAB".index(middle) + 7 * at))


class Music:
    """A line of music: what it draws, how wide it is, and how far up and down it reaches."""

    def __init__(self, abc, one_line=False, spread=1.0, arrow=False):
        self.one_line = one_line
        self.lines = [0] if one_line else [0, 60, 120, 180, 240]
        self.out, self.reach = [], ([-62, 62] if one_line else [-14, 254])
        self.x, self.lead, self.width = 0, 40, 0         # where the last thing ended, and the space before the next note
        self.clef, self.ours, self.treble = None, False, False
        self.unit, self.spread, self.arrow = 1.0, spread, arrow       # lengths are in quarter notes
        self.last = None                                  # the last note or rest: (middle, space after it)
        self.with_treble, self.reading = "clef=treble" in abc, None
        self.read(abc)

    def add(self, drawing, *heights):
        self.out.append(drawing)
        self.reach = [min([self.reach[0]] + list(heights)), max([self.reach[1]] + list(heights))]

    # ------------------------------------------------ reading

    def read(self, abc):
        items, at, marks, triplet, fresh = [], 0, [], 0, True
        while at < len(abc.rstrip()):
            m = TOKENS.match(abc, at)
            if not m:
                raise PictureError("Can't read this part of the ABC: %r" % abc[at:])
            gap = abc[at:m.start() + len(m.group(0)) - len(m.group(0).lstrip())] != ""
            fresh, at = fresh or gap, m.end()          # ABC joins notes under one beam when there's no space between them
            if m.group("field"):
                items.append((m.group("field"), m.group("value").strip()))
                if m.group("field") == "L":
                    a, b = m.group("value").split("/")
                    self.unit = 4.0 * int(a) / int(b)
                if m.group("field") == "K":
                    clef = re.search(r"clef=(\w+)", m.group("value"))
                    self.reading = clef.group(1) if clef else self.reading
            elif m.group("bar"):
                items.append(("bar", m.group("bar"), marks))
                marks = []
            elif m.group("mark"):
                marks.append(m.group("mark"))
            elif m.group("triplet"):
                triplet = 3
            elif m.group("slur"):
                items.append(("slur", m.group("slur")))
            elif m.group("space"):
                items.append(("space",))
            else:
                num, den = m.group("num"), m.group("den")
                length = float(num or 1) / (int(den[1:]) if len(den) > 1 else 2 if den else 1) * self.unit
                step, octave = m.group("step"), 4
                if step.islower() and step != "z":
                    octave = 5
                octave += m.group("octave").count("'") - m.group("octave").count(",")
                note = {"rest": step == "z", "length": length, "marks": marks, "tie": bool(m.group("tie")), "acc": m.group("acc"),
                        "triplet": triplet > 0, "y": 0 if self.one_line else
                        120 if step == "z" else height_of(step.upper(), octave, self.reading)}
                marks, triplet = [], max(0, triplet - 1)
                beamed = length < 1 and not note["rest"] and items and items[-1][0] == "beam" and not fresh
                if beamed:
                    items[-1][1].append(note)
                else:
                    items.append(("beam" if length < 1 and not note["rest"] else "note", [note]))
                fresh = False
        slur_from, tie_from, notes_before = None, None, 0
        for item in items:
            kind = item[0]
            if kind == "K":
                self.key(item[1])
            elif kind == "M":
                self.meter(item[1])
            elif kind == "bar":
                self.bar(item[1], item[2])
            elif kind == "space":
                if self.last:
                    self.last = (self.last[0], self.last[1] * 1.55)
            elif kind == "slur":
                if item[1] == "(":
                    slur_from = "next"
                elif self.placed:
                    self.slur(slur_from, self.placed[-1])
            elif kind in ("note", "beam"):
                self.placed = self.notes(item[1])
                if self.arrow and notes_before == 1:
                    self.draw_arrow(first, self.placed[0])
                first, notes_before = self.placed[0], notes_before + 1
                if slur_from == "next":
                    slur_from = self.placed[0]
                if tie_from:
                    self.tie(tie_from, self.placed[0])
                tie_from = self.placed[-1] if item[1][-1]["tie"] else None

    # ------------------------------------------------ clefs, keys, and time signatures

    def key(self, value):
        clef = re.search(r"clef=(\w+)", value)
        name = value.split()[0] if value and not value.startswith("clef=") else None
        if clef:
            self.clef = clef.group(1)
            self.x += 50 if self.x else 0                 # after a bar line
            if self.one_line:
                raise PictureError("Rhythms are on one line, with no clef.")
            if self.clef == "treble":
                self.treble = True
                self.add(sign("gClef", self.x, 180), -92, 325)
                self.x += 170
            elif self.clef == "bass" and self.x == 0 and not self.with_treble:
                self.ours = True                          # our F: the page draws it, lined up with the staff
                self.x = 185
            elif self.clef == "bass":
                self.add(sign("fClef", self.x, 60))
                self.x += 185
            elif self.clef in ("alto", "tenor"):
                y = 120 if self.clef == "alto" else 60
                self.add(sign("cClef", self.x, y), y - 126, y + 126)
                self.x += 185
            else:
                raise PictureError("There's no clef called %s." % self.clef)
            self.lead, self.last = 130, None
        if name:
            if name not in KEYS:
                raise PictureError("There's no major key called %s." % name)
            count = KEYS[name]
            if count > 0 and self.clef == "tenor":
                raise PictureError("Sharps make a different shape in the tenor clef, which isn't here yet: add it to key().")
            way = 1 if count > 0 else -1
            step = 68 if way > 0 else 62
            for i in range(abs(count)):
                letter, octave = SIGNATURE[way][i]
                y = height_of(letter, octave, "bass") - {"treble": 60, "alto": 30, "tenor": 90}.get(self.clef, 0)     # the same shape, higher
                self.add(sign(ACCIDENTALS["^" if way > 0 else "_"], self.x + 37 + i * step, y), y - 80, y + 42)
            if count:
                self.x += 37 + abs(count) * step
                self.lead = 80
            self.last = None
        self.width = self.x

    def meter(self, value):
        top, bottom = (-60, 60) if self.one_line else (60, 180)
        x = self.x + (50 if self.x == 0 else 100)
        if value in ("C", "C|"):
            self.add(sign("timeSigCommon" if value == "C" else "timeSigCutCommon", x + 20, 120, 1.1, middle=True))
            self.x, self.lead = x + 75, 105
        else:
            a, b = value.split("/")
            if len(a) == 2:                               # 12 is two digits side by side
                x += 29
                self.add(sign("timeSig" + a[0], x - 52, top, middle=True) + sign("timeSig" + a[1], x + 44, top, middle=True))
            else:
                self.add(sign("timeSig" + a, x, top, middle=True))
            self.add(sign("timeSig" + b, x, bottom, middle=True), *((-122, 122) if self.one_line else ()))
            self.x, self.lead = x + (84 if len(a) == 2 else 48), 105
        self.last, self.width = None, self.x + 20

    # ------------------------------------------------ bar lines, notes, and rests

    def bar(self, kind, marks):
        x = self.last[0] + max(98, self.last[1] * 0.75) if self.last else self.x + (57 if self.x else 0)
        if kind == "|":
            a, b = (-60, 60) if self.one_line else (0, 240)
            self.add(line("M%s %dV%d" % (n(x), a, b), 6))
            self.x = x + 6
        else:
            name = "repeatLeft" if kind == "|:" else "repeatRight"
            x += 15 if kind == "|:" else -10
            self.add(sign(name, x, 240))
            self.x = x + sign_width(name)
        for mark in marks:
            if mark not in ("!segno!", "!coda!"):
                raise PictureError("%s can't go over a bar line." % mark)
            self.add(fitted(mark.strip("!"), x + sign_width("repeatLeft") / 2, -85, 130), -158)
        self.lead, self.last, self.width = 92, None, self.x

    def next_x(self, note):
        x = self.last[0] + self.last[1] if self.last else self.x + self.lead
        return x + (48 if note["acc"] else 0)

    def space_after(self, note, inside):
        length = note["length"]
        if inside:                                        # to the next note under the same beam
            space = 83 if length < 0.5 else 105 if self.one_line else 92
        elif length < 1:
            space = 140 if self.one_line else 132
        else:
            space = {1: 125, 2: 200, 3: 230, 4: 200}.get(int(length), 200) if self.one_line else 135 if length < 2 else 210
            if length == 1.5:
                space = 140
        return space * self.spread

    def notes(self, notes):
        """Draws a note, a rest, or a group under one beam, and returns where each was put."""
        heights = [note["y"] for note in notes]
        up = True if self.one_line else sum(heights) / len(heights) > 120
        xs = []
        for i, note in enumerate(notes):
            x = self.next_x(note)
            xs.append(x)
            self.last = (x, self.space_after(note, i < len(notes) - 1))
        if len(notes) == 1:
            ends = [None]
        else:                                             # the beam slopes gently the way the notes go
            slope = max(-26, min(26, (heights[-1] - heights[0]) / 2))
            base = 205 if not slope else 165
            middle = min(heights) - base if up else max(heights) + base
            ends = [middle + slope * (float(i) / (len(notes) - 1) - 0.5) for i in range(len(notes))]
        for x, note, end in zip(xs, notes, ends):
            self.rest(x, note) if note["rest"] else self.note(x, note, up, end)
        if len(notes) > 1:
            self.beam(xs[0], ends[0], xs[-1], ends[-1], up)
            if notes[0]["length"] < 0.5:
                shift = 45 if up else -45
                self.beam(xs[0], ends[0] + shift, xs[-1], ends[-1] + shift, up)
            if notes[0]["triplet"]:
                self.add(sign("tuplet3", (xs[0] + xs[-1]) / 2 + 31, min(ends) - 17, 1.15, middle=True), min(ends) - 75)
        self.x = self.width = xs[-1] + 40
        return [{"x": x, "y": note["y"], "up": up} for x, note in zip(xs, notes)]

    def rest(self, x, note):
        name = {4: "restWhole", 2: "restHalf", 1: "restQuarter", 0.5: "rest8th", 0.25: "rest16th"}[note["length"]]
        y = 60 if name == "restWhole" and not self.one_line else note["y"]
        self.add(sign(name, x, y, 1.15 if note["length"] >= 2 else 1, middle=True), y - 90, y + 90)

    def note(self, x, note, up, end):
        beamed = end is not None
        y, length = note["y"], note["length"]
        head = "noteheadWhole" if length >= 4 else "noteheadHalf" if length >= 2 else "noteheadBlack"
        w = sign_width(head)
        out = ""
        for ledger in ([] if self.one_line else [k for k in (-60, -120, -180) if y <= k] + [k for k in (300, 360, 420) if y >= k]):
            out += path("M%s %dh%s" % (n(x - w / 2 - 24), ledger, n(w + 48)), "none", stroke=INK, stroke_width="7.6", opacity=".75")
        out += sign(head, x - w / 2, y)
        if note["acc"]:
            name = ACCIDENTALS[note["acc"]]
            out += sign(name, x - w / 2 - sign_width(name) - 10, y)
        if length < 4:
            if end is None:                               # a stem reaches the middle line, however far the note is from it
                reach = 205 if self.one_line else max(205, abs(y - 120))
                end = y - reach if up else y + reach
            sx = x + (w / 2 - 3.6 if up else 3.6 - w / 2)
            out += line("M%s %sV%s" % (n(sx), n(y - 10 if up else y + 10), n(end)), 8)
            if length < 1 and not beamed:                 # a note on its own has a flag
                out += sign(("flag8th" if length >= 0.5 else "flag16th") + ("Up" if up else "Down"), sx - 3.6, end)
        if length in (0.75, 1.5, 3, 6):
            out += sign("augmentationDot", x + w / 2 + 16, y - (30 if y % 60 == 0 else 0))
        for mark in note["marks"]:                        # on the other side from the stem
            if mark == "!fermata!":
                over = min(0 if not self.one_line else y, y - 34, end if length < 4 else y) - 26
                out += sign("fermataAbove", x, over, 1.25, middle=True)
                self.reach[0] = min(self.reach[0], over - 85)
            elif mark in MARKS:
                out += sign(MARKS[mark] + ("Below" if up else "Above"), x, y + (54 if up else -54), 1.25, middle=True)
            else:
                raise PictureError("%s isn't a mark that notes can have here." % mark)
        self.add(out, y - 34, y + 34, *([end - 8, end + 8] if length < 4 else []))

    def beam(self, x1, y1, x2, y2, up):
        w, t = sign_width("noteheadBlack") / 2, 30 if up else -30
        a, b = (x1 + w - 7.4, x2 + w) if up else (x1 - w, x2 - w + 7.4)
        self.add(path("M%s %sL%s %sV%sL%s %sz" % (n(a), n(y1), n(b), n(y2), n(y2 + t), n(a), n(y1 + t))))

    def curve(self, a, b, ya, yb, bend):
        edge = min(ya, yb) if bend < 0 else max(ya, yb)
        d = "M%s %sQ%s %s %s %sQ%s %s %s %sz" % (n(a), n(ya), n((a + b) / 2), n(edge + bend), n(b), n(yb),
                                                n((a + b) / 2), n(edge + bend * 0.72), n(a), n(ya))
        self.add(path(d, stroke=INK, stroke_width="2.6", stroke_linejoin="round"), edge + bend / 2)

    def tie(self, a, b):
        side = 1 if a["up"] else -1                       # on the other side from the stems
        self.curve(a["x"], b["x"], a["y"] + 46 * side, b["y"] + 46 * side, 66 * side)

    def slur(self, a, b):
        if a["up"]:
            self.curve(a["x"], b["x"], a["y"] + 48, b["y"] + 48, 62)
        else:
            self.curve(a["x"] + 2, b["x"] + 2, a["y"] - 48, b["y"] - 48, -62)

    def draw_arrow(self, a, b):
        """Up and down: an arrow with a head at each end, between two notes."""
        x1, y1, x2, y2 = a["x"] + 120, a["y"] - 40, b["x"] - 120, b["y"] + 50
        turn = math.atan2(y2 - y1, x2 - x1)

        def head(x, y, t):
            return "M%s %sL%s %sL%s %s" % (n(x - 40 * math.cos(t - .5)), n(y - 40 * math.sin(t - .5)), n(x), n(y),
                                          n(x - 40 * math.cos(t + .5)), n(y - 40 * math.sin(t + .5)))
        self.add(line("M%s %sL%s %s%s%s" % (n(x1), n(y1), n(x2), n(y2), head(x2, y2, turn), head(x1, y1, turn + math.pi)), 11,
                      cap="round"))


def fitted(name, x, y, height):
    """A sign of a given height, centred on a point."""
    if name not in PARTS["signs"]:
        raise PictureError("There's no sign called %s yet: add it with tools/picture_parts.py." % name)
    part = PARTS["signs"][name]
    x0, y0, x1, y1 = part["box"]
    s = float(height) / (y1 - y0)
    return outline(part, x - (x0 + x1) / 2 * s, y + (y0 + y1) / 2 * s, s)


# ================================================================ what goes on a picture

class Thing:
    """Something to fit on a picture: a drawing `width` wide that reaches from `top` to `bottom`, over some staff lines."""

    def __init__(self, drawing, width, top, bottom, lines=(), ours=False, treble=False, most=9.0, fixed=False):
        self.drawing, self.width, self.top, self.bottom = drawing, width, top, bottom
        self.lines, self.ours, self.treble, self.most, self.fixed = list(lines), ours, treble, most, fixed


def staff(abc, spread=1.0, arrow=False):
    """Music on a staff. A bass clef at the start is Flame Music's F, unless there's a treble clef too."""
    m = Music(abc, spread=spread, arrow=arrow)
    return Thing("".join(m.out), m.width, m.reach[0], m.reach[1], m.lines, m.ours, m.treble)


def rhythm(abc, spread=1.0):
    """A rhythm on the rhythm lessons' one line. Every note is B, as in the game."""
    m = Music(abc, one_line=True, spread=spread)
    return Thing("".join(m.out), m.width, m.reach[0], m.reach[1], m.lines, most=.8)


def piano(gold, joined=()):
    """One octave of a piano from C, with the keys to notice in gold ("C", "F#", or "Bb"). Pairs in `joined` get a curve."""
    white, black = "CDEFGAB", {"C#": 0, "Db": 0, "D#": 1, "Eb": 1, "F#": 2, "Gb": 2, "G#": 3, "Ab": 3, "A#": 4, "Bb": 4}
    gold = gold.split()
    for key in gold:
        if key not in black and key not in white:
            raise PictureError("There's no piano key called %s." % key)
    w, out, gold_black = 54, "", [black[k] for k in gold if k in black]
    for i, name in enumerate(white):
        out += path("M%d 0h54v168q0 8-8 8h-38q-8 0-8-8z" % (i * w), GOLD if name in gold else "#fffaf0", stroke=INK, stroke_width="4")
    for j, i in enumerate((1, 2, 4, 5, 6)):
        out += path("M%s 0h33.5v103q0 6-6 6h-21.5q-6 0-6-6z" % n(i * w - 16.7), GOLD if j in gold_black else INK, stroke=INK,
                    stroke_width="4")
    for pair in joined:
        a, b = [(white.index(k) + .5) * w for k in pair.split()]
        out += line("M%s -10Q%s -52 %s -10" % (n(a), n((a + b) / 2), n(b)), 6, cap="round")
    return Thing(out, 7 * w, -34 if joined else 0, 176, most=1, fixed=True)


def metronome():
    return Thing('<path d="M38 10h76l34 180H4z" fill="#a86a3a" stroke="%s" stroke-width="6" stroke-linejoin="round"/>'
                 '<path d="M47 38h58l20 108H27z" fill="%s" stroke="%s" stroke-width="4" stroke-linejoin="round"/>'
                 '<path d="M76 150L118 0" stroke="%s" stroke-width="7" stroke-linecap="round"/>'
                 '<path d="M95 32l28 8-7 24-28-8z" fill="%s" stroke="%s" stroke-width="4" stroke-linejoin="round"/>'
                 '<path d="M0 190h152" stroke="%s" stroke-width="11" stroke-linecap="round"/>'
                 % (INK, CREAM, INK, INK, GOLD, INK, INK), 152, -4, 196, most=1.2, fixed=True)


def signs(*rows, **options):
    """Signs and tempo words on their own, with no staff, in one row or more. Each is a SMuFL name (or a word in
    picture_parts.py), or a pair with its height; "<" and ">" are hairpins, and "a/b" puts one sign over another."""
    size, gap = options.get("size", 1.45), options.get("gap", 80)
    drawn, tops = [], options.get("row", 235)
    for r, row in enumerate(rows):
        x, out = 0, ""
        for item in row:
            name, tall = item if isinstance(item, tuple) else (item, None)
            y, words = r * tops, any((i[0] if isinstance(i, tuple) else i) in PARTS["words"] for i in row)
            if name in ("<", ">"):
                a, b = (200, 0) if name == "<" else (0, 200)
                out += line("M%d %dL%d %dL%d %d" % (x + a, y - 80, x + b, y - 38, x + a, y + 4), 8, cap="round")
                x += 200 + gap
            elif "/" in name:
                over, under = [PARTS["signs"][p]["box"] for p in name.split("/")]
                w = max((over[2] - over[0]), (under[2] - under[0])) * SIGN * 1.3
                out += sign(name.split("/")[0], x + w / 2, y - 62, 1.3, middle=True) + sign(name.split("/")[1], x + w / 2, y - 12, 1.25,
                                                                                           middle=True)
                x += w + gap
            else:
                word = name in PARTS["words"]
                if not word and name not in PARTS["signs"]:
                    raise PictureError("There's no sign or word called %s yet: add it with tools/picture_parts.py." % name)
                part = PARTS["words" if word else "signs"][name]
                x0, y0, x1, y1 = part["box"]
                s = float(tall) / part["units"] if word and tall else 140.0 / part["units"] if word else \
                    float(tall) / (y1 - y0) if tall else SIGN * size
                centred = tall and not word
                out += outline(part, x - x0 * s, y + (0 if not centred else y0 * s if words else -45 + (y0 + y1) / 2 * s), s)
                x += (x1 - x0) * s + gap
        drawn.append((out, x - gap))
    width = max(w for _, w in drawn)
    left = options.get("left", False)
    body = "".join(group(out, 0 if left else (width - w) / 2) for out, w in drawn)
    return Thing(body, width, options.get("top", -125), (len(rows) - 1) * tops + options.get("bottom", 40), most=options.get("most", .8))


# ================================================================ the paper, the burnt edges, and the phoenix

FACES = ("smiling", "surprised", "excited", "confused", "winking")
_faces = {}


def phoenix(face, x, y, width):
    """The phoenix, centred on x, y. The drawing is 1,016 across and shown small, so whole numbers are fine enough."""
    if face not in _faces:
        with open(os.path.join(ROOT, "art", "phoenix", face + ".svg"), encoding="utf-8") as f:
            inside = re.sub(r"</?svg[^>]*>|<title>.*?</title>|\s+id=\"[^\"]*\"", "", f.read())
        inside = re.sub(r' d="([^"]*)"', lambda m: ' d="%s"' % re.sub(r"-?\d+\.\d+", lambda v: "%.0f" % float(v.group(0)), m.group(1)), inside)
        _faces[face] = re.sub(r">\s+<", "><", inside).strip()
    s = width / 750.0
    return group(_faces[face], x - 512 * s, y - 512 * s, s)


def star(x, y, size):
    points = []
    for i in range(10):
        r = size if i % 2 == 0 else size * .46
        points.append("%s %s" % (n(x + r * math.sin(i * math.pi / 5)), n(y - r * math.cos(i * math.pi / 5))))
    return path("M" + " ".join(points) + "z", STAR, stroke=INK, stroke_width="3", stroke_linejoin="round")


def paper(edge, dark_from, inside, lines="", over="", size=(WIDTH, HEIGHT), k=1.0, shift=0):
    """The scorched page. `edge` names the burnt part, and `lines` go under the scorching, as if on the paper."""
    w, h = size
    out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d">' % size, '<defs>']
    for name, blur in (("s1", 26), ("s2", 11), ("b1", 24), ("b2", 13), ("b3", 6.5), ("b4", 2.6)):
        out.append('<filter id="%s" x="-30%%" y="-30%%" width="160%%" height="160%%"><feGaussianBlur stdDeviation="%s"/></filter>'
                   % (name, n(blur * k)))
    out.append('<path id="burnt" d="%s"%s/>' % (PARTS["burnt"][edge], ' transform="translate(0 %d)"' % shift if shift else ""))
    out.append('<clipPath id="hole"><use href="#burnt"/></clipPath><linearGradient id="dark" gradientUnits="userSpaceOnUse" '
               'x1="0" y1="%d" x2="0" y2="%d"><stop offset="0" stop-color="#3b2015"/><stop offset="1" stop-color="#24120b"/>'
               '</linearGradient></defs>' % (dark_from, h + 2))
    out.append('<rect width="%d" height="%d" fill="%s"/>%s' % (w, h, PAPER, lines))
    for name, colour, width, seen in (("s1", "#d99a55", 46, ".74"), ("s2", "#8a4a20", 15, ".56")):
        # Everything but a soft-edged middle. (A blurred frame round the outside looks right in browsers, but rsvg-convert,
        # which makes the PNGs for Kolibri, leaves out whatever is off the picture, and its edges come out pale.)
        inset = width * k / 2.0
        out.append('<mask id="%sm" maskUnits="userSpaceOnUse" x="0" y="0" width="%d" height="%d"><rect width="%d" height="%d" '
                   'fill="#fff"/><rect x="%s" y="%s" width="%s" height="%s" filter="url(#%s)"/></mask><rect width="%d" height="%d" '
                   'fill="%s" opacity="%s" mask="url(#%sm)"/>' % (name, w, h, w, h, n(inset), n(inset), n(w - 2 * inset),
                                                                 n(h - 2 * inset), name, w, h, colour, seen, name))
    for name, colour, width, seen in (("b1", "#e9b878", 46, ".75"), ("b2", "#c07a3c", 26, ".8"), ("b3", "#6b3417", 12, ".51")):
        out.append('<use href="#burnt" fill="%s" stroke="%s" stroke-width="%s" stroke-linejoin="round" opacity="%s" filter="url(#%s)"/>'
                   % (colour, colour, n(width * k), seen, name))
    out.append('<g clip-path="url(#hole)"><rect width="%d" height="%d" fill="url(#dark)"/></g>' % (w, h))
    return "".join(out) + inside + over + "</svg>\n"


def the_f(x, y, scale, colour=INK):
    """Flame Music's F, which is a bass clef too: with y at the staff's top line, it sits on the staff just right."""
    return group(path(PARTS["F"], colour), x, y + 4 * scale, scale)


def placed(thing, box, most, on_staff=True):
    """The thing's lines and drawing, as big as fits in the box: (lines, drawing, x, y, scale)."""
    x0, y0, x1, y1 = box
    s = min((x1 - x0) / float(thing.width), (y1 - y0) / float(thing.bottom - thing.top), min(most, thing.most))
    x = (x0 + x1) / 2.0 - thing.width / 2.0 * s
    y = (y0 + y1) / 2.0 - (thing.top + thing.bottom) / 2.0 * s
    if on_staff and len(thing.lines) == 5:                # keep the staff itself in the middle where there's room
        y = min(max((y0 + y1) / 2.0 - 120 * s, y0 - thing.top * s), y1 - thing.bottom * s)
    ruled = "".join('<path d="M%s %dH%s"/>' % (n(-x / s - 9), k, n((WIDTH - x) / s + 9)) for k in thing.lines)
    if ruled:
        ruled = group('<g stroke="%s" stroke-width="5" opacity=".38">%s</g>' % (INK, ruled), x, y, s)
    return ruled, group(thing.drawing, x, y, s), x, y, s


# ================================================================ the templates

def as_thing(what):
    return staff(what) if isinstance(what, str) else what


def page(what, review=False, beside=None):
    """Music on a page with a burnt bottom edge, where a small phoenix sits. For anything on a staff.
    `beside` is something to show after the music, such as metronome()."""
    thing = as_thing(what)
    face = phoenix("excited" if review else "smiling", 576, 290, 92) + (star(476, 290, 46) if review else "")
    box = (44, 20, 536, 260) if thing.treble else (44, 34, 596, 234)
    if beside:
        box = (52, box[1], 440, box[3])
    lines, drawing, x, y, s = placed(thing, box, .66 if thing.treble else .68)
    if beside:                                            # the music starts at the left, and the other thing is in the middle of what's left
        lines, drawing, x, y, s = placed(thing, (52, box[1], 52 + thing.width * s, box[3]), s)
        last = x + (thing.width - 4) * s
        tall = min(250 * s, 150) / (beside.bottom + 4)
        middle = (last + WIDTH - 12) / 2
        drawing += group(beside.drawing, middle - beside.width / 2 * tall, y + 240 * s + 2 - 196 * tall, tall)
    return paper("bottom", 255, (the_f(x, y, s) if thing.ours else "") + drawing + face, lines)


def side(what, review=False):
    """A page burnt at its left side, with the F and the phoenix in the dark. For a one-line rhythm, a piano, signs, or a
    staff with no clef: never with a treble clef, since our F is a bass clef."""
    thing = as_thing(what)
    if thing.ours or thing.treble:
        raise PictureError("A staff with a clef goes on page(), not side().")
    lines, drawing, _, _, _ = placed(thing, (196, 36, 580, 324) if not thing.fixed else (200, 50, 594, 310),
                                     .66 if len(thing.lines) == 5 else 9, on_staff=False)
    ruled = '<g stroke="%s" stroke-width="2.2" opacity=".28" clip-path="url(#hole)">%s</g>' % (
        CREAM, "".join('<path d="M-5 %sH200"/>' % n(38.5 + k * .62) for k in (-4, 56, 116, 176, 236)))
    face = phoenix("excited" if review else "smiling", 72, 272, 118) + (star(146, 304, 42) if review else "")
    return paper("side", 0, drawing + ruled + the_f(12, 38.5 - 4 * .62, .62, CREAM) + face, lines)


def unit(what, under=None):
    """A unit's picture: a big phoenix coming out of the burnt corner, beside one big idea. `under` goes below the music."""
    thing = as_thing(what)
    lines, drawing, x, y, s = placed(thing, (222, 28, 604, 166) if under else (222, 34, 604, 278), 1.1 if not thing.lines else .86,
                                     on_staff=False)
    if under:
        drawing += group(under.drawing, 413 - under.width * .33, 184, .66)
    return paper("corner", 200, (the_f(x, y, s) if thing.ours else "") + drawing + phoenix("smiling", 104, 186, 176), lines)


# ================================================================ the name

def name_on_staff(x, y, scale):
    """Flame on its staff, with the bourrée's two eighth notes over it, a bar line, and a C in the next bar."""
    word = PARTS["words"]["lame"]
    size = 60.0 / 840                                     # the small letters are one space tall
    end = 192 + word["width"] * size
    out = [the_f(0, 0, 1), '<g stroke="%s" stroke-width="2.4">%s</g>' % (INK, outline(word, 192, 180, size)
           .replace("/>", ' vector-effect="non-scaling-stroke" stroke-width="%s"/>' % n(2.4 * scale)))]
    lines = "".join('<path d="M%s %dH%s"/>' % (n(-x / scale - 9), k, n((WIDTH - x) / scale + 9)) for k in (0, 60, 120, 180, 240))

    def small(note_x, note_y, stem_to):
        w = sign_width("noteheadBlack") * .68
        o = "".join(path("M%s %dh%s" % (n(note_x - w / 2 - 16), k, n(w + 32)), "none", stroke=INK, stroke_width="5.4", opacity=".75")
                    for k in (-60, -120) if note_y <= k)
        return o + sign("noteheadBlack", note_x - w / 2, note_y, .68) + line(
            "M%s %sV%s" % (n(note_x - w / 2 + 2.5), n(note_y + 7), n(stem_to)), 5.6)
    a, e = PARTS["name"]["a"], PARTS["name"]["e"]         # over those two letters
    w = sign_width("noteheadBlack") * .68 / 2
    out += [small(a, 0, 60), small(e, -120, 38), path("M%s 60L%s 38v-20.4L%s 39.6z" % (n(a - w), n(e - w + 5), n(a - w))),
            line("M%s 0V240" % n(end + 42), 5.4), small(end + 116, -60, 79)]
    ruled = group('<g stroke="%s" stroke-width="4.2" opacity=".34">%s</g>' % (INK, lines), x, y, scale)
    return ruled, group("".join(out), x, y, scale)


def wide_logo(corner):
    lines, drawing = name_on_staff(222, 119.3, .665)
    if corner:
        return paper("corner", 200, drawing + phoenix("smiling", 104, 186, 176), lines)
    return paper("bottom", 200, drawing + phoenix("smiling", 114, 178, 176), lines, shift=29)


def icon():
    """The square icon: the F on the staff, on a page burnt at the bottom."""
    s = .76
    y = 128 - 100 * s - 16 - 4 * s
    lines = '<g stroke="%s" stroke-width="2.4" opacity=".34">%s</g>' % (
        INK, "".join('<path d="M-5 %sH261"/>' % n(y + k * s) for k in (0, 60, 120, 180, 240)))
    svg = paper("square", 206, the_f(128 - 102 * s, y, s), lines, size=(256, 256), k=.62)
    head, rest = svg.split("</defs>", 1)
    # Rounded corners, as every icon has, and a brown edge, so the pale paper shows on a white page
    rest = rest.replace('<rect width="256" height="256" fill="%s"/>' % PAPER, "", 1).rsplit("</svg>", 1)[0]
    return (head + '<clipPath id="corners"><rect width="256" height="256" rx="56"/></clipPath></defs>'
            '<rect width="256" height="256" rx="56" fill="%s"/><g clip-path="url(#corners)">%s</g>'
            '<rect x="1.5" y="1.5" width="253" height="253" rx="54.5" fill="none" stroke="#8a4a20" stroke-width="3"/></svg>\n' % (PAPER, rest))


# ================================================================ THE PICTURES
#
# One line for each lesson (its package id in edugame.json), each unit (its card's id in the menu), and each lesson that's
# planned. When a planned lesson is made, move its line to lessons() under the lesson's own id.

def lessons():
    out = {
        "rhythm-1": side(metronome()),
        "rhythm-2": side(rhythm("[M:4/4] B B B B |")),
        "rhythm-3": side(rhythm("[M:4/4] B2 B2 |")),
        "rhythm-4": side(rhythm("[M:4/4] B4 |")),
        "rhythm-5": side(rhythm("z z2 z4", spread=1.25)),
        "rhythm-6": side(rhythm("[M:4/4] B/2B/2 B/2B/2", spread=1.12)),
        "rhythm-7": side(rhythm("[M:3/4] B3 |")),
        "rhythm-8": side(rhythm("[M:4/4] B3/2 B/2 B- B |")),
        "rhythm-r": side(rhythm("B B/2B/2 B2 | B4", spread=.95), review=True),
        "pitch-1": side("G2 c2"),
        "pitch-2": side(staff("E2 f2", spread=2.1, arrow=True)),
        "pitch-3": side("E F y E G"),
        "pitch-4": side(piano("Eb Bb")),
        "pitch-5": side(piano("C D E")),
        "pitch-6": side(piano("F G A B")),
        "pitch-7": side(piano("E F A B", joined=["E F", "A B"])),
        "pitch-8": side(signs([("accidentalSharp", 250), ("accidentalFlat", 215), ("accidentalNatural", 245)], gap=110, top=-170, bottom=80, most=.95)),
        "pitch-r": side(piano("C D E F G A B"), review=True),
        "time-1": page("[K:clef=bass] [M:2/4] B,, B,, |"),
        "time-2": page("[K:clef=bass] [M:C] | [M:C|]"),
        "time-3": page("[K:clef=bass] [M:6/8] [L:1/8] B,,B,,B,, B,,B,,B,, |"),
        "time-r": page("[K:clef=bass] [M:2/4] | [M:3/4] | [M:6/8]", review=True),
        "time-4": page("[K:clef=bass] [M:5/4] B,, B,, B,, B,, B,, |"),
    }
    # The two clefs, lesson for lesson
    for clef, notes in (("treble", ("G2 C2", "D2 E2", "F2 A2", "B2 c2", "C E G c", "d/2e/2f/2", "A,2 a2", "^F2 _B2", "B, F B f")),
                        ("bass", ("F,2 C2", "B,2 A,2", "G,2 E,2", "D,2 C,2", "C, E, G, C", "B,,/2A,,/2G,,/2", "E,,2 C2", "^F,2 _B,,2",
                                  "F,, C, F, C"))):
        for name, abc in zip("12345678r", notes):
            out["%s-%s" % (clef, name)] = page(staff("[K:clef=%s] %s" % (clef, abc), spread=1.35 if name == "6" else 1), review=name == "r")
    for name, clef, low in (("t", "treble", ""), ("b", "bass", ",")):
        for which, abc in (("1", "C D E G | E"), ("3", "G F E2 | G4"), ("4", "C E G z | F2 D2"), ("r", "E2 G F | F2 E2")):
            out["play-%s%s" % (name, which)] = page(
                staff("[K:clef=%s] %s" % (clef, re.sub("([A-G])", r"\1" + low, abc)), spread=.8 if which in "4r" else .88), review=which == "r")
        out["play-%s2" % name] = page(staff("[K:clef=%s] %s" % (clef, re.sub("([A-G])", r"\1" + low, "E C D E")), spread=.88),
                                      beside=metronome())
    # Each key, with the 1st, 3rd, 5th, and 8th notes of its scale; the reviews ask which key it is
    for which, keys in (("sharps", ("G", "D", "A", "E", "B", "F#", "C#")), ("flats", ("F", "Bb", "Eb", "Ab", "Db", "Gb", "Cb"))):
        notes = {"G": "G,, B,, D, G,", "D": "D, F, A, D", "A": "A,, C, E, A,", "E": "E,, G,, B,, E,", "B": "B,, D, F, B,",
                 "F": "F,, A,, C, F,", "C": "C, E, G, C"}
        for i, key in enumerate(keys):
            out["%s-%d" % (which, i + 1)] = page(staff("[K:%s clef=bass] %s" % (key, notes[key[0]]), spread=.93))
        out["%s-r" % which] = page("[K:%s clef=bass]" % keys[3], review=True)
    return out


def planned():
    return {
        "sixteenth-notes": side(rhythm("[M:4/4] B/4B/4B/4B/4 B/4B/4B/4B/4")),
        "triplets": side(rhythm("[M:4/4] (3B/2B/2B/2 (3B/2B/2B/2")),
        "time-12-8": page("[K:clef=bass] [M:12/8] [L:1/8] B,,B,,B,, B,,B,,B,, B,,B,,B,, B,,B,,B,, |"),
        "time-7-8": page("[K:clef=bass] [M:7/8] [L:1/8] B,,B,, B,,B,, B,,B,,B,, |"),
        "grand-staff": page("[K:clef=treble] C2 | [K:clef=bass] C2"),
        "alto-clef": page("[K:clef=alto] C2 F,2"),
        "tenor-clef": page("[K:clef=tenor] C2 F,2"),
        "dynamics": side(signs(["dynamicPiano", "<", "dynamicForte"], ["dynamicMF", "dynamicSforzato"], top=-160, bottom=75)),
        "articulation": page("[K:clef=bass] .C, !accent!B,, !tenuto!C, (D, F,)"),
        "tempo": side(signs([("Allegro", 140)], [("metNoteQuarterUp", 170), ("= 120", 140)],
                            ["fermataAbove/noteheadWhole", ("rit.", 190)], row=212, gap=55, left=True, top=-115, bottom=22)),
        "repeats": page("[K:clef=bass] !segno!|: C, E, D, !coda!:|"),
    }


def units():
    return {
        "rhythm": unit(rhythm("B B/2B/2 B2", spread=1.15)),
        "pitch": unit("E G B d"),
        "clefs": unit("[K:clef=treble] | [K:clef=bass]"),
        "playing": unit("[K:clef=bass] C, E, G,", under=piano("C E G")),
        "keys": unit("[K:D clef=bass] | [K:Bb]"),
        "time": unit("[K:clef=bass] [M:4/4] | [M:6/8]"),
        "marks": unit(signs([("dynamicForte", 270), ("fermataAbove", 120), ("segno", 230)], gap=45, top=-185, bottom=95, most=1.1)),
    }



# ================================================================ the game's own pages (style.css, menu/)
#
# The burnt edges, each lesson's picture in cream for the dark side of the page (look/lessons/, one in each lesson's zip) and
# for the menu (menu/pictures/), the name, and the music signs the staff is drawn with (js/signs.js).

#: The dark theme's paper is charred black at its edges: nothing burnt is lighter than the page.
NIGHT = {"#e9b878": "#2f1c11", "#c07a3c": "#1f110a", "#6b3417": "#130904", "#3b2015": "#130a06", "#24120b": "#0a0503"}


def rough(points, amount, seed, step=7):
    """A burnt edge through some points: each stretch is broken in the middle, a little to one side, again and again."""
    r, out = random.Random(seed), []
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        length = math.hypot(x1 - x0, y1 - y0)
        a, nx, ny, part = min(amount, length * .12), -(y1 - y0) / length, (x1 - x0) / length, [(x0, y0), (x1, y1)]
        while length / (len(part) - 1) > step:
            new = [part[0]]
            for p, q in zip(part, part[1:]):
                d = r.uniform(-a, a)
                new += [((p[0] + q[0]) / 2 + nx * d, (p[1] + q[1]) / 2 + ny * d), q]
            part, a = new, a * .56
        out += part[:-1]
    return out + [points[-1]]


def burnt_edge(size, points, outside, seed, k, stretch=False):
    """A strip of the burnt part alone, with the scorching beside it and nothing where the paper is."""
    w, h = size
    edge = "L".join("%.1f %.1f" % p for p in rough(points, 16 * k, seed, 7 if k > 1 else 5))
    out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d"%s><defs>' % (w, h, ' preserveAspectRatio="none"' if stretch else "")]
    for name, blur in (("b1", 24), ("b2", 13), ("b3", 6.5)):
        out.append('<filter id="%s" x="-30%%" y="-30%%" width="160%%" height="160%%"><feGaussianBlur stdDeviation="%s"/></filter>'
                   % (name, n(blur * k)))
    out.append('<path id="burnt" d="M%s%sz"/><linearGradient id="dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" '
               'stop-color="#3b2015"/><stop offset="1" stop-color="#24120b"/></linearGradient></defs>' % (edge, outside))
    for name, colour, width, seen in (("b1", "#e9b878", 46, ".75"), ("b2", "#c07a3c", 26, ".8"), ("b3", "#6b3417", 12, ".51")):
        out.append('<use href="#burnt" fill="%s" stroke="%s" stroke-width="%s" opacity="%s" filter="url(#%s)"/>'
                   % (colour, colour, n(width * k), seen, name))
    return "".join(out) + '<use href="#burnt" fill="url(#dark)"/></svg>\n'


def edges():
    """look/: burnt at the side (menu, Learn, and questions), at the bottom (playing), and both ends of a phone's page."""
    out = {
        "side": burnt_edge((440, 800), [(340, -40), (316, 176), (342, 400), (322, 624), (344, 840)], "L-60 840L-60 -40", 9, 1.15, True),
        "bottom": burnt_edge((1200, 420), [(-40, 110), (240, 130), (500, 112), (720, 138), (960, 118), (1240, 104)], "L1240 480L-40 480", 7, 1.15, True),
        "top-small": burnt_edge((360, 220), [(400, 153), (250, 163), (120, 151), (-40, 159)], "L-40 -40L400 -40", 8, .62, True),
        "bottom-small": burnt_edge((360, 130), [(-40, 66), (110, 74), (240, 60), (400, 69)], "L400 190L-40 190", 9, .62, True),
    }
    for name, svg in list(out.items()):
        for day, night in NIGHT.items():
            svg = svg.replace(day, night)
        out[name + "-dark"] = svg
    return out


def things():
    """{lesson: (its music or other drawing, what's beside it)}: lessons(), before a page is put round each."""
    keep = page, side
    globals().update(page=lambda what, review=False, beside=None: (as_thing(what), beside), side=lambda what, review=False: (as_thing(what), None))
    try:
        return lessons()
    finally:
        globals().update(page=keep[0], side=keep[1])


def cream(thing, beside, size, margin, reach=0):
    """A lesson's drawing in cream, with its staff running `reach` past both sides."""
    w, h = size
    wide = thing.width + (210 if beside else 0)
    s = min((w - 2 * margin[0]) / float(wide), (h - 2 * margin[1]) / float(thing.bottom - thing.top), 9 if thing.fixed else .62)
    x, y = (w - wide * s) / 2, (h - (thing.bottom - thing.top) * s) / 2 - thing.top * s
    drawing = (the_f(0, 0, 1) if thing.ours else "") + thing.drawing
    if not thing.fixed:
        drawing = drawing.replace(INK, CREAM)
    else:                                                 # (a piano keeps its colours; only its arcs are cream)
        drawing = re.sub(r'(d="M[^"]*Q[^"]*" fill="none" stroke=")' + INK, r"\1" + CREAM, drawing)
    if beside:
        drawing += group(beside.drawing, thing.width + 60, 40)
    ruled = "".join('<path d="M%s %sH%s"/>' % (n((-reach - x) / s - 9), k, n((w + reach - x) / s + 9)) for k in thing.lines)
    if ruled:
        ruled = '<g stroke="%s" stroke-width="5" opacity=".38">%s</g>' % (CREAM, ruled)
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="%d 0 %d %d">%s</svg>\n' % (-reach, w + 2 * reach, h, group(ruled + drawing, x, y, s))


def menu_name():
    """The name for the menu's dark side: bigger than the logo's, its C over a little, and the staff running past both sides."""
    end = 192 + PARTS["words"]["lame"]["width"] * 60.0 / 840
    _, drawing = name_on_staff(0, 0, 1)
    at = drawing.index("".join([line("M%s 0V240" % n(end + 42), 5.4)]))
    w = sign_width("noteheadBlack") * .68
    x = end + 138
    last = path("M%s -60h%s" % (n(x - w / 2 - 16), n(w + 32)), "none", stroke=INK, stroke_width="5.4", opacity=".75") + \
        sign("noteheadBlack", x - w / 2, -60, .68) + line("M%s -53V79" % n(x - w / 2 + 2.5), 5.6)
    drawing = drawing[:at] + line("M%s 0V240" % n(end + 42), 5.4) + last + "</g>"
    ruled = '<g stroke="%s" stroke-width="4" opacity=".38">%s</g>' % (INK, "".join('<path d="M-2000 %dH2600"/>' % k for k in (0, 60, 120, 180, 240)))
    width = end + 138 + 36 + 74
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="%s -160 %s 425">%s%s</svg>\n' % (n(-36 - 1400), n(width + 2800), ruled, drawing)).replace(INK, CREAM)


#: abcjs's name for each sign, and Bravura's
SIGNS_ON_THE_STAFF = (
    ("clefs.G", "gClef"), ("clefs.F", "fClef"), ("noteheads.quarter", "noteheadBlack"), ("noteheads.half", "noteheadHalf"),
    ("noteheads.whole", "noteheadWhole"), ("rests.whole", "restWhole"), ("rests.half", "restHalf"), ("rests.quarter", "restQuarter"),
    ("accidentals.sharp", "accidentalSharp"), ("accidentals.flat", "accidentalFlat"), ("accidentals.nat", "accidentalNatural"),
    ("timesig.common", "timeSigCommon"), ("timesig.cut", "timeSigCutCommon")) + tuple((str(i), "timeSig%d" % i) for i in range(10))


def staff_signs():
    """js/signs.js: the music signs of these pictures (Bravura's), for abcjs to draw the game's staffs with."""
    out = {}
    for theirs, ours in SIGNS_ON_THE_STAFF:
        part = PARTS["signs"][ours]
        size, moves, at = 31.0 / part["units"], [], (0.0, 0.0)          # a staff space is 7.75 in abcjs, and a quarter of the em here
        for command, numbers in re.findall(r"([MLHVCZ])([^MLHVCZ]*)", part["path"]):
            v = [float(x) * size for x in re.findall(r"-?\d*\.?\d+", numbers)]
            # (a font's y goes up, and a picture's down)
            v = [-x for x in v] if command == "V" else v if command == "H" else [x if i % 2 == 0 else -x for i, x in enumerate(v)]
            if command == "Z":
                moves.append(["z"])
                continue
            if command in "HV":
                v = sum(([x, at[1]] if command == "H" else [at[0], x] for x in v), [])
            step = 6 if command == "C" else 2
            for i in range(0, len(v), step):
                xy = v[i:i + step]
                rel = [round(c - at[j % 2], 2) + 0 for j, c in enumerate(xy)]
                if command == "M" and i == 0:
                    moves.append(["M" if not moves else "m"] + ([round(c, 2) + 0 for c in xy] if not moves else rel))
                else:
                    moves.append(["c" if command == "C" else "l"] + rel)
                at = (at[0] + rel[-2], at[1] + rel[-1]) if moves[-1][0] != "M" else (moves[-1][1], moves[-1][2])
        x0, y0, x1, y1 = part["box"]
        out[theirs] = {"d": moves, "w": round(part["width"] * size, 2), "h": round((y1 - y0) * size, 2)}
    rows = ",\n".join('  "%s": %s' % (k, json.dumps(v, separators=(",", ":"))) for k, v in out.items())
    return ("/* The music signs on the game's staffs: Bravura's (SIL Open Font License), the same as in its pictures.\n"
            "   Made by tools/pictures.py: don't edit. */\n"
            "(function (signs) { Object.keys(signs).forEach(function (k) { window.ABCJS.setGlyph(k, signs[k]); }); })({\n%s\n});\n" % rows)


def game_files():
    files = {"look/%s.svg" % name: svg for name, svg in edges().items()}
    for name, (thing, beside) in things().items():
        files["look/lessons/%s.svg" % name] = cream(thing, beside, (320, 150), (34, 8), 1000)
        files["menu/pictures/%s.svg" % name] = cream(thing, beside, (132, 84), (9, 9))
    files["menu/name.svg"] = menu_name()
    files["js/signs.js"] = staff_signs()
    return files


# ================================================================ drawing them all

def everything():
    files = {"icon.svg": icon(), "art/wide.svg": wide_logo(True), "art/wide-page.svg": wide_logo(False)}
    for folder, pictures in (("art/wide", lessons()), ("art/planned", planned()), ("art/units", units())):
        for name, svg in pictures.items():
            files["%s/%s.svg" % (folder, name)] = svg
    files.update(game_files())
    return files


def problems(files, settings):
    """What's wrong with edugame.json's side of it: a lesson with no picture, a picture for no lesson, or no "icon_wide"."""
    out, ids = [], [p["id"] for p in settings["packages"]]
    drawn = [os.path.basename(f)[:-4] for f in files if f.startswith("art/wide/")]
    for name in ids:
        if name not in drawn:
            out.append("%s has no picture: add a line for it in lessons(), in tools/pictures.py (docs/PICTURES.md)." % name)
    for name in drawn:
        if name not in ids:
            out.append("%s has a picture, but isn't a lesson in edugame.json." % name)
    for p in settings["packages"]:
        if p["id"] in drawn and p.get("icon_wide") != "art/wide/%s.svg" % p["id"]:
            out.append("%s needs \"icon_wide\" in edugame.json: run python tools/pictures.py." % p["id"])
    return out


def main(args):
    if args[:1] == ["--try"]:
        svg = eval(args[1], globals())                    # only ever what you typed yourself
        with open("try.svg", "w", encoding="utf-8", newline="\n") as f:
            f.write(svg)
        print("Drew try.svg: open it in a browser, and look at it small too.")
        return 0
    files = everything()
    settings_file = os.path.join(ROOT, "edugame.json")
    with open(settings_file, encoding="utf-8") as f:
        settings = json.load(f)
    drawn = [f for f in files if f.startswith("art/wide/")]
    if args[:1] == ["--check"]:
        wrong = problems(files, settings)
        for name, svg in sorted(files.items()):
            there = os.path.join(ROOT, name)
            if not os.path.exists(there):
                wrong.append("%s is missing: run python tools/pictures.py." % name)
            else:
                with open(there, encoding="utf-8") as f:
                    if f.read() != svg:
                        wrong.append("%s is out of date: run python tools/pictures.py." % name)
        for folder in ("art/wide", "art/planned", "art/units", "look/lessons", "menu/pictures"):
            for f in sorted(os.listdir(os.path.join(ROOT, folder))):
                if "%s/%s" % (folder, f) not in files:
                    wrong.append("%s/%s isn't in tools/pictures.py: delete it, or add it there." % (folder, f))
        print("\n".join(wrong) if wrong else "All %d pictures are up to date." % len(files))
        return 1 if wrong else 0
    with open(settings_file, encoding="utf-8") as f:
        text = f.read()                                   # changed as text, so the rest of the file stays as it's written
    for p in settings["packages"]:
        name = "art/wide/%s.svg" % p["id"]
        if name in drawn and "icon_wide" not in p:
            text = re.sub(r'(\n( *)"id": "%s",\n *"title": "[^"]*",)' % re.escape(p["id"]),
                          lambda m: '%s\n%s"icon_wide": "%s",' % (m.group(1), m.group(2), name), text)
    settings = json.loads(text)
    with open(settings_file, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
    for name, svg in files.items():
        there = os.path.join(ROOT, name)
        if not os.path.isdir(os.path.dirname(there)):
            os.makedirs(os.path.dirname(there))
        with open(there, "w", encoding="utf-8", newline="\n") as f:
            f.write(svg)
    print("Drew %d pictures." % len(files))
    for problem in problems(files, settings):
        print(problem)
    return 1 if problems(files, settings) else 0


if __name__ == "__main__":
    try:
        sys.exit(main(sys.argv[1:]))
    except PictureError as error:
        sys.exit("pictures.py: %s" % error)
