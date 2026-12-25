"""
picture_parts.py - puts music signs and tempo words into tools/picture_parts.json, which tools/pictures.py draws with.

Only needed when a picture wants a sign or a word that isn't there yet: add it to SIGNS or WORDS below, then

    pip install fonttools
    npm install --prefix /tmp/fonts @vexflow-fonts/bravura @vexflow-fonts/academico @fontsource/norican @fontsource/old-standard-tt
    python tools/picture_parts.py /tmp/fonts/node_modules

Signs come from Bravura, the music font by Steinberg, by their names and numbers in SMuFL, the standard for music fonts
(https://w3c.github.io/smufl/latest/). The F and the burnt edges, also in the file, were drawn once for Flame Music and are
left as they are.
"""
import json
import os
import sys

SIGNS = {
    "gClef": 0xE050, "cClef": 0xE05C, "fClef": 0xE062,
    "timeSig0": 0xE080, "timeSig1": 0xE081, "timeSig2": 0xE082, "timeSig3": 0xE083, "timeSig4": 0xE084,
    "timeSig5": 0xE085, "timeSig6": 0xE086, "timeSig7": 0xE087, "timeSig8": 0xE088, "timeSig9": 0xE089,
    "timeSigCommon": 0xE08A, "timeSigCutCommon": 0xE08B,
    "noteheadWhole": 0xE0A2, "noteheadHalf": 0xE0A3, "noteheadBlack": 0xE0A4, "metNoteQuarterUp": 0xECA5,
    "augmentationDot": 0xE1E7, "flag8thUp": 0xE240, "flag8thDown": 0xE241, "flag16thUp": 0xE242, "flag16thDown": 0xE243,
    "accidentalFlat": 0xE260, "accidentalNatural": 0xE261, "accidentalSharp": 0xE262,
    "accidentalDoubleSharp": 0xE263, "accidentalDoubleFlat": 0xE264,
    "restWhole": 0xE4E3, "restHalf": 0xE4E4, "restQuarter": 0xE4E5, "rest8th": 0xE4E6, "rest16th": 0xE4E7,
    "tuplet2": 0xE882, "tuplet3": 0xE883, "tuplet4": 0xE884, "tuplet5": 0xE885, "tuplet6": 0xE886,
    "articAccentAbove": 0xE4A0, "articAccentBelow": 0xE4A1, "articStaccatoAbove": 0xE4A2, "articStaccatoBelow": 0xE4A3,
    "articTenutoAbove": 0xE4A4, "articTenutoBelow": 0xE4A5, "articMarcatoAbove": 0xE4AC, "fermataAbove": 0xE4C0,
    "breathMarkComma": 0xE4CE, "ornamentTrill": 0xE566, "ornamentMordent": 0xE56D, "ornamentTurn": 0xE567,
    "dynamicPPP": 0xE52A, "dynamicPP": 0xE52B, "dynamicPiano": 0xE520, "dynamicMP": 0xE52C, "dynamicMF": 0xE52D,
    "dynamicForte": 0xE522, "dynamicFF": 0xE52F, "dynamicFFF": 0xE530, "dynamicSforzato": 0xE539,
    "repeatLeft": 0xE040, "repeatRight": 0xE041, "dalSegno": 0xE045, "daCapo": 0xE046, "segno": 0xE047, "coda": 0xE048,
}
WORDS = {                                       # what's written: which font it's in
    "lame": "@fontsource/norican/files/norican-latin-400-normal.woff2",     # the rest of the name, after the F
    "Allegro": "@vexflow-fonts/academico/academico-bold.otf",
    "= 120": "@vexflow-fonts/academico/academico-bold.otf",
    "rit.": "@fontsource/old-standard-tt/files/old-standard-tt-latin-400-italic.woff2",
}
BRAVURA = "@vexflow-fonts/bravura/bravura.otf"
FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "picture_parts.json")


def outline(font, text):
    """The text as one path in the font's own units (y goes up), its width, and the box round it."""
    from fontTools.pens.boundsPen import BoundsPen
    from fontTools.pens.svgPathPen import SVGPathPen
    from fontTools.pens.transformPen import TransformPen
    glyphs, names = font.getGlyphSet(), font.getBestCmap()
    x, box, pen = 0, None, SVGPathPen(glyphs, ntos=lambda v: "%g" % round(v))
    for ch in text:
        g = glyphs[names[ord(ch)]]
        g.draw(TransformPen(pen, (1, 0, 0, 1, x, 0)))
        b = BoundsPen(glyphs)
        g.draw(b)
        if b.bounds:
            x0, y0, x1, y1 = b.bounds
            box = (x0 + x, y0, x1 + x, y1) if box is None else (min(box[0], x0 + x), min(box[1], y0), max(box[2], x1 + x),
                                                                max(box[3], y1))
        x += g.width
    return {"path": pen.getCommands(), "width": round(x), "box": [round(v) for v in box], "units": font["head"].unitsPerEm}


def main(folder):
    from fontTools.ttLib import TTFont
    parts = {}
    if os.path.exists(FILE):
        with open(FILE, encoding="utf-8") as f:
            parts = json.load(f)
    font = TTFont(os.path.join(folder, BRAVURA))
    parts["signs"] = {name: outline(font, chr(code)) for name, code in SIGNS.items()}
    parts["words"] = {text: outline(TTFont(os.path.join(folder, path)), text) for text, path in WORDS.items()}
    with open(FILE, "w", encoding="utf-8", newline="\n") as f:
        json.dump(parts, f, ensure_ascii=False, indent=0, sort_keys=True)
        f.write("\n")


if __name__ == "__main__":
    main(sys.argv[1])
