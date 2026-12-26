"""
The game's browser test: plays it in Chromium on Edugame Kit's test page, which pretends to be a learning
system (Kolibri). The Build workflow runs it (game.yml's "browser-tests" input):

    python -m tests.e2e_browser [--screenshots DIR]

Needs Edugame Kit and Playwright: pip install playwright && python -m playwright install chromium.
Each lesson is a package, so each is served on its own, as a learner gets it. It checks every language
opens and fits a phone, every word can be read in both themes, the play steps in tests/kolibri_play.py
work, and plays lessons through Learn, Try, and Check. It fails on any error or warning in the browser.
"""
import argparse
import json
import time
import os
import sys

from playwright.sync_api import sync_playwright

from edugame import project, testing

from tests import kolibri_play
from tests.kolibri_play import AFTER, DONE, ITEM_READY

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = project.load(ROOT)
LESSONS = [p["id"] for p in GAME.data["packages"]]


def shot(page, shots, name):
    if shots:
        page.screenshot(path=os.path.join(shots, name + ".png"))


class Play:
    """kolibri_play's `game`, on a frame of the test page."""

    def __init__(self, page, frame, package):
        self.page, self.frame, self.package, self.data = page, frame, package, {}

    def js(self, expression):
        return self.frame.evaluate(expression)

    def wait_for(self, expression, timeout=30):
        try:
            self.frame.wait_for_function(expression, timeout=timeout * 1000)
            return True
        except Exception:
            return False

    def click(self, selector):
        self.frame.locator(selector).first.click()

    def text(self, selector):
        return self.frame.locator(selector).first.inner_text()

    def check(self, condition, what):
        assert condition, what


CONTRAST = """() => {
  function rgb(c) { var m = c.match(/[\\d.]+/g).map(Number); return m.length > 3 && m[3] === 0 ? null : m.slice(0, 3); }
  function lum(c) { return c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); })
    .reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  // What's behind the words: every colour of a gradient (the worst counts), or the burnt part's darkest and lightest browns
  function back(el) {
    for (; el; el = el.parentElement) {
      // (where you are, "Check · 1 of 6", is in #dark, but up on the parchment when something's played)
      if (el.id === "where" && el.closest("[data-view=bottom]")) { el = document.getElementById("paper"); }
      if (el.id === "dark") return [[59, 32, 21], [36, 18, 11]];
      var s = getComputedStyle(el), g = s.backgroundImage.indexOf("gradient") >= 0 && s.backgroundImage.match(/rgba?\\([^)]*\\)/g);
      if (g) return g.map(rgb);
      if (rgb(s.backgroundColor)) return [rgb(s.backgroundColor)];
    }
    return [[255, 255, 255]];
  }
  var bad = [];
  document.querySelectorAll("button, span, p, li, h1, h2, strong").forEach(function (el) {
    var own = Array.prototype.some.call(el.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
    if (!own || !el.offsetParent) return;
    var a = lum(rgb(getComputedStyle(el).color));
    var ratio = Math.min.apply(null, back(el).map(function (c) { var b = lum(c); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }));
    if (ratio < 4.5) bad.push(el.textContent.trim().slice(0, 30) + " (" + ratio.toFixed(1) + ")");
  });
  return bad;
}"""


def check_languages(page, base, shots):
    """Each language opens on the lesson's first Learn page, the page says which it is, and it fits a phone."""
    for code in GAME.languages:
        frame = testing.open_game(page, base, lang=code)
        frame.wait_for_selector("#learn:not([hidden])")
        assert frame.evaluate("document.documentElement.lang") == code, code
        shot(page, shots, "lessons-%s" % code)
        page.set_viewport_size({"width": 390, "height": 800})
        assert testing.fits(frame), "%s: the game is wider than a phone" % code
        page.set_viewport_size({"width": 1100, "height": 900})


server_for_theme = None


def check_themes(page, base, shots):
    """Every word on a Learn page and on a question stands out from what's behind it (4.5:1), in both themes."""
    for theme in ("light", "dark"):
        frame = testing.open_game(page, base)
        frame.evaluate("document.documentElement.setAttribute('data-theme', %r)" % theme)
        frame.wait_for_selector("#learn:not([hidden])")
        bad = frame.evaluate(CONTRAST)
        shot(page, shots, "learn-%s" % theme)
        frame.click("#learn-skip")
        frame.wait_for_function(ITEM_READY)
        bad += frame.evaluate(CONTRAST)
        shot(page, shots, "check-%s" % theme)
        # Questions come in any order: go on until both layouts (answer buttons, and something played) were looked at
        game, seen = Play(page, frame, "theme"), set()
        while len(seen) < 2 and frame.evaluate("!document.getElementById('work').hidden"):
            seen.add(frame.evaluate("document.getElementById('stage').getAttribute('data-view')"))
            bad += frame.evaluate(CONTRAST)
            kolibri_play.do_item(game)
            frame.wait_for_function(ITEM_READY + " || !document.getElementById('done').hidden")
        assert len(seen) == 2, seen
        frame = testing.open_game(page, server_for_theme("pitch-7"))
        frame.evaluate("document.documentElement.setAttribute('data-theme', %r)" % theme)
        frame.wait_for_selector("#learn:not([hidden])")
        frame.click("#learn-skip")
        frame.wait_for_function("document.querySelector('#piano .key.lit') !== null")
        bad += frame.evaluate(CONTRAST)
        shot(page, shots, "staff-check-%s" % theme)
        assert not bad, "%s theme: hard to read: %s" % (theme, ", ".join(bad))


def open_lesson(page, server_for, lesson, lang=None):
    """A lesson as a learner gets it: its own package, fresh."""
    frame = testing.open_game(page, server_for(lesson), lang=lang)
    return Play(page, frame, lesson)


def next_page(game):
    """Next on a Learn page; if the page has a turn, its questions answered right, back to the next page (or, after
    the last page's turn, on to what comes next: Try, or the ready-for-the-check screen)."""
    turn = game.text("#learn-next") == "Your turn"
    game.click("#learn-next")
    while turn:
        game.wait_for(ITEM_READY + " || !document.getElementById('learn').hidden || " + AFTER)
        if not game.js("!document.getElementById('learn').hidden || !document.getElementById('after').hidden"
                       " || document.getElementById('phase').textContent !== 'Your turn'"):
            kolibri_play.do_item(game)
        else:
            break


def play_try(game):
    """One rhythm in Try, tapped right, its buttons left as they are (do_item goes on to another)."""
    game.wait_for(ITEM_READY)
    game.click("#tap-start")
    game.wait_for("document.getElementById('work').hasAttribute('data-notes')")
    game.js(kolibri_play.AUTOPLAY)
    game.wait_for(AFTER, 40)
    game.js("document.getElementById('work').removeAttribute('data-notes')")
    return game.text("#feedback")


def turns(page, server_for, shots):
    """Your turn: a Learn page's own questions, the page's words shown above them, unscored (a wrong answer is
    tried again), then the next page; Back to the lesson goes back to the page. A lesson about knowing something
    has no Practise: after its last page's turn, it's ready for the check. A lesson that plays has Try after."""
    game = open_lesson(page, server_for, "pitch-1")
    game.wait_for("!document.getElementById('learn').hidden")
    first_words = game.text("#learn-text")[:30]
    assert game.text("#learn-next") == "Your turn", game.text("#learn-next")
    game.click("#learn-next")
    game.wait_for(ITEM_READY)
    assert game.text("#phase") == "Your turn" and game.text("#progress") == "1 of 1", (game.text("#phase"), game.text("#progress"))
    assert game.text("#turn-text").startswith(first_words), game.text("#turn-text")
    want = game.js("document.getElementById('music').getAttribute('data-answer')")
    assert want == "line", "page 1 is about lines"
    game.click("#answers button.answer:not([data-answer='line'])")
    game.wait_for("document.getElementById('feedback').textContent.indexOf('Not quite') === 0")
    assert game.js("document.querySelector('#answers button.answer[disabled]') !== null"), "the wrong answer is crossed off"
    assert game.js("document.getElementById('learn').hidden"), "and the question stays, to try again"
    shot(page, shots, "your-turn")
    game.click("#answers button.answer[data-answer='line']")
    game.wait_for("!document.getElementById('learn').hidden")
    assert game.text("#learn-progress") == "Page 2 of 4", game.text("#learn-progress")
    game.click("#learn-next")                                       # page 2's turn, then back to page 2
    game.wait_for(ITEM_READY)
    game.click("#quit")
    game.wait_for("!document.getElementById('learn').hidden")
    assert game.text("#learn-progress") == "Page 2 of 4", game.text("#learn-progress")

    game = open_lesson(page, server_for, "treble-2")               # one page, with a turn: then the check
    game.wait_for("!document.getElementById('learn').hidden")
    next_page(game)
    game.wait_for(AFTER)
    assert game.text("#question") == "That's everything this lesson teaches. Ready for the check?", game.text("#question")
    game.click("#go-on")
    game.wait_for(ITEM_READY)
    assert game.text("#phase") == "Check" and game.js("document.getElementById('turn-text').hidden")

    game = open_lesson(page, server_for, "rhythm-3")               # turns, then Try (it plays)
    game.wait_for("!document.getElementById('learn').hidden")
    while game.text("#learn-next") != "Practise":
        next_page(game)
    game.click("#learn-next")
    game.wait_for(ITEM_READY)
    assert game.text("#phase") == "Practise" and game.text("#progress") == "Try 1"
    assert game.js("!document.getElementById('tap-box').hidden"), "Try is rhythms only"


def learn_and_try(page, server_for, shots):
    """Rhythm 1 the whole way: every Learn page (with Listen); Try, one rhythm at a time (one missed, Try this
    again, then another), told after two good ones that they're ready; then the check."""
    game = open_lesson(page, server_for, "rhythm-1")
    game.wait_for("!document.getElementById('learn').hidden")
    pages = 0
    while game.js("!document.getElementById('learn').hidden"):
        pages += 1
        assert game.text("#learn-progress") == "Page %d of 3" % pages, game.text("#learn-progress")
        if game.js("!document.getElementById('learn-example').hidden"):
            assert game.frame.locator("#learn-music svg").count() == 1
            game.click("#listen")
            assert game.wait_for("document.querySelector('#learn-music .now') !== null", 10), "notes light up"
            shot(page, shots, "learn-listen")
        game.click("#learn-next")
    assert pages == 3
    assert "Practise" in game.text("#phase") and game.text("#progress") == "Try 1", game.text("#progress")
    # Try: one exercise not tapped at all, then again, right.
    game.wait_for(ITEM_READY)
    game.click("#tap-start")
    game.wait_for(AFTER, 40)
    assert "0 of 8" in game.text("#feedback"), game.text("#feedback")
    assert game.text("#marks").count("✗") == 8
    assert game.text("#go-on") == "Another one" and game.js("!document.getElementById('to-check').hidden")
    shot(page, shots, "try-missed")
    game.click("#again-tap")
    said = play_try(game)              # the first again: one good one
    assert "8 of 8 notes right" in said and "ready" not in said, said
    game.click("#go-on")               # another one
    assert game.text("#progress") == "Try 2", game.text("#progress")
    said = play_try(game)              # two good ones: ready
    assert said.endswith("You're ready for the check."), said
    assert game.js("!document.getElementById('to-check').hidden")
    game.click("#to-check")
    game.wait_for(ITEM_READY)
    assert "Check" in game.text("#phase")
    for _ in range(4):                 # Check: four rhythms
        kolibri_play.do_item(game)
    game.wait_for(DONE)
    assert "100%" in game.text("#result"), game.text("#result")
    assert game.js("document.getElementById('next-lesson').hidden"), "no website here: no Next lesson button"
    assert game.text("#next-name") == "Next lesson: Quarter notes and bars", game.text("#next-name")
    shot(page, shots, "done")
    cmi, record = testing.saved(page, GAME.id)
    assert record["rhythm-1"][0] == 100, record


def check_lessons(page, server_for, shots, lessons):
    """Each lesson's check, done right, scores 100%: its questions and its rhythms (held notes, rests,
    eighth notes, 3/4, dotted notes, and ties)."""
    for lesson in lessons:
        game = open_lesson(page, server_for, lesson)
        kolibri_play.do_check(game)
        game.wait_for(DONE)
        assert "100%" in game.text("#result"), "%s: %s" % (lesson, game.text("#result"))
        shot(page, shots, "done-%s" % lesson)


def staff_lesson(page, server_for, shots):
    """Lines and spaces the whole way: the Learn pages and their turns (the piano drawing what's played on the
    staff on the last), then straight to the check, at 100%."""
    game = open_lesson(page, server_for, "pitch-1")
    game.wait_for("!document.getElementById('learn').hidden")
    assert game.frame.locator("#learn-music svg").count() == 1, "a staff on the first page"
    while game.js("document.getElementById('learn-next').textContent") != "Start the check":
        next_page(game)
    assert game.js("!document.getElementById('piano').hidden"), "the last page has a piano"
    game.click("#piano .key[data-midi='67']")                       # G4: the second line
    assert "G" in game.js("document.getElementById('learn-music').getAttribute('data-abc')"), "the key shows on the staff"
    game.click("#piano .key[data-midi='61']")                       # a black key: none yet
    shot(page, shots, "staff-mirror")
    game.click("#learn-next")
    game.wait_for(ITEM_READY)
    assert "Check" in game.text("#phase"), "no Practise: the turns were the practice"
    for _ in range(6):
        said = kolibri_play.do_item(game)
        assert said == "Right!", said
    game.wait_for(DONE)
    assert "100%" in game.text("#result"), game.text("#result")
    assert game.text("#next-name") == "Next lesson: Up and down", game.text("#next-name")


def wrong_key(page, server_for, shots):
    """A question answered on the piano, wrong in the check: the right key is marked ✓."""
    game = open_lesson(page, server_for, "pitch-5")
    game.click("#learn-skip")
    game.wait_for(ITEM_READY)
    while not game.js("document.getElementById('music').hasAttribute('data-play')"):
        kolibri_play.do_item(game)
        game.wait_for(ITEM_READY)
    right = json.loads(game.js("document.getElementById('music').getAttribute('data-play')"))[0]
    game.click("#piano .key[data-midi='%d']" % (right + 2 if right < 75 else right - 2))
    game.wait_for("document.getElementById('feedback').textContent !== ''")
    assert game.text("#speech") == "Not quite.", game.text("#speech")
    assert game.text("#hint") == "The right key is marked ✓.", game.text("#hint")
    assert game.js("document.getElementById('mascot').getAttribute('data-face')") == "wrong"
    assert game.js("document.querySelectorAll('#piano .key.good').length") >= 1
    shot(page, shots, "staff-wrong-key")


def show_me(page, server_for, shots):
    """Show me lights the keys, and the staff's notes in turn."""
    game = open_lesson(page, server_for, "pitch-7")
    game.wait_for("!document.getElementById('learn').hidden")
    game.js("""(() => { window.heard = []; var note = FlameSound.note;
      FlameSound.note = function (m) { heard.push([m, performance.now()]); return note.apply(this, arguments); }; })()""")
    game.click("#show-me")
    assert game.wait_for("document.querySelectorAll('#piano .key.lit').length === 2", 5), "two keys lit, to compare"
    heard = game.js("heard")
    assert len(heard) == 2 and heard[1][1] - heard[0][1] > 400, "a half step's two notes one after another: %s" % heard
    for _ in range(3):
        next_page(game)
    game.click("#show-me")
    assert game.wait_for("document.querySelector('#learn-music .abcjs-note.now') !== null", 5), "a staff note lit"
    shot(page, shots, "staff-show-me")


def play_by_keyboard(game, midi):
    """Plays a note with the computer key that plays it (the piano's letters start at its C)."""
    code = game.js("(() => { var p = document.querySelector('#piano .key[data-midi]'), off = %d - 60;"
                   " return Object.keys(FlameMusic.KEYS).filter(c => FlameMusic.KEYS[c] === off)[0]; })()" % midi)
    game.page.keyboard.press(code)


def playing(page, server_for, shots):
    """Playing: the hand's five keys and a tune shown note by note (Show me) on the Learn pages; in Try, a tune read
    at the learner's pace (a wrong key is marked and the right one lights, and the note counts as missed); then a
    tune in time with a wrong key and a long note let go too soon, judged as such."""
    game = open_lesson(page, server_for, "play-t1")
    game.wait_for("!document.getElementById('learn').hidden")
    assert game.js("!document.getElementById('show-me').hidden"), "Show me on the hand's page"
    assert game.text("#piano .key[data-midi='60']") == "C", "the keys' names on a Learn page"
    game.click("#learn-next")
    assert "clef=treble" in game.js("document.getElementById('learn-music').getAttribute('data-abc')")
    game.click("#show-me")
    game.wait_for("document.querySelector('#learn-music .abcjs-note.now') !== null")
    game.wait_for("document.querySelector('#piano .key.lit[data-midi=\"60\"]') !== null")
    shot(page, shots, "play-learn")
    game.click("#learn-next")                                       # Try: one tune read at your own pace
    game.wait_for(ITEM_READY)
    keys = json.loads(game.js("document.getElementById('music').getAttribute('data-play')"))
    assert len(keys) == 8 and game.js("document.querySelectorAll('#music .abcjs-note.now').length") == 1
    wrong = 62 if keys[0] != 62 else 64
    game.click("#piano .key[data-midi='%d']" % wrong)
    assert game.text("#speech") == "Not that key.", game.text("#speech")
    assert game.js("document.getElementById('stage').getAttribute('data-view')") == "bottom", "what's played goes right across"
    assert game.js("document.querySelectorAll('#music .marker').length") == 1, "an arrow over the note to play"
    assert game.js("document.getElementById('mascot').getAttribute('data-face')") == "wrong"
    assert game.js("document.querySelector('#piano .key.lit[data-midi=\"%d\"]') !== null" % keys[0]), "the right key lit"
    shot(page, shots, "play-wrong-key")
    game.click("#piano .key[data-midi='%d']" % keys[0])
    assert game.text("#speech") == "Right!" and game.js("document.getElementById('mascot').getAttribute('data-face')") == "almost", "he sings it"
    for midi in keys[1:]:
        game.click("#piano .key[data-midi='%d']" % midi)
    assert game.js("document.getElementById('speech').hidden"), "how a whole tune went is on the page, not in the bubble"
    assert game.text("#feedback") == "7 of 8 notes right the first time.", game.text("#feedback")
    assert game.text("#marks").startswith("✗ ✓"), game.text("#marks")

    # A tune in time: a note on the wrong key, and a long note let go after a beat
    game = open_lesson(page, server_for, "play-b3")
    game.wait_for("!document.getElementById('learn').hidden")
    game.click("#learn-skip")
    game.wait_for(ITEM_READY)
    assert game.js("document.getElementById('tap').hidden"), "no Tap button: the piano plays"
    game.click("#tap-start")
    game.wait_for("document.getElementById('work').hasAttribute('data-notes')")
    notes = json.loads(game.js("document.getElementById('work').getAttribute('data-notes')"))
    long_note = next(i for i, n in enumerate(notes) if n[1] - n[0] > 1200)
    wrong_note = 0 if long_note else 1
    game.js("""(() => {
      var w = document.getElementById('work'), base = Number(w.getAttribute('data-base'));
      var notes = JSON.parse(w.getAttribute('data-notes'));
      function code(midi) { return Object.keys(FlameMusic.KEYS).filter(c => FlameMusic.KEYS[c] === midi - base)[0]; }
      function at(time, fn) { setTimeout(fn, Math.max(0, time - performance.now())); }
      function key(type, c) { document.dispatchEvent(new KeyboardEvent(type, { code: c, bubbles: true })); }
      notes.forEach(function (n, i) {
        var c = code(i === %d ? (n[2] === 52 ? 50 : 52) : n[2]);     // one note: D3 or E3, whichever it isn't
        var up = i === %d ? n[0] + (n[1] - n[0]) / 4 : n[1] - 60;       // the long note: let go after a beat
        at(n[0], function () { key('keydown', c); });
        at(up, function () { key('keyup', c); });
      });
    })()""" % (wrong_note, long_note))
    game.wait_for(AFTER, timeout=40)
    said = game.text("#feedback")
    total = len(notes)
    assert said == "%d of %d notes right and on time. 1 on the wrong key. 1 note let go too soon." % (total - 2, total), said
    shot(page, shots, "play-in-time")


def steady(page, server_for):
    """In a lesson with ledger lines, every question's staff has room for the lesson's highest and lowest notes: what's
    played has its piano in the same place each time, and a question with buttons has them in the same place."""
    for lesson in ("treble-7", "bass-7"):
        game = open_lesson(page, server_for, lesson)
        game.wait_for("!document.getElementById('learn').hidden")
        game.click("#learn-skip")
        tops, notes = {"side": set(), "bottom": set()}, set()
        for _ in range(6):
            game.wait_for(ITEM_READY)
            view = game.js("document.getElementById('stage').getAttribute('data-view')")
            assert game.js("document.querySelector('#answers button') !== null") == (view == "side"), view
            what = "piano" if view == "bottom" else "answers"
            tops[view].add(round(game.js("document.getElementById('%s').getBoundingClientRect().top"
                                         " - document.getElementById('stage').getBoundingClientRect().top" % what)))   # (not scrolling)
            notes.add(game.js("document.getElementById('music').getAttribute('data-abc')"))
            kolibri_play.do_item(game)
        assert len(notes) > 2 and all(len(t) <= 1 for t in tops.values()), (lesson, tops)


def clef_letters(page, server_for, shots):
    """The treble clef's ledger lines: a wider piano, and X moves the letter keys up an octave to reach C6. Learn
    pages show the note names on the keys; the computer's letters show once a key has been pressed (until then, a
    line under the piano says they play it), and in Try and Check, which notes they reach."""
    game = open_lesson(page, server_for, "treble-7")
    game.wait_for("!document.getElementById('learn').hidden")
    for _ in range(2):
        next_page(game)
    assert game.js("document.querySelector('.piano-top').hidden"), "no letters, so no letter range, on a Learn page"
    assert game.text("#piano .key[data-midi='60']") == "C", game.text("#piano .key[data-midi='60']")
    assert game.js("!document.querySelector('.piano-hint').hidden"), "the line saying the letter keys play it"
    game.click("#learn-text")                                       # the learner taps the game
    page.keyboard.press("KeyX")
    page.keyboard.press("KeyK")                                     # K is the C an octave above A's
    assert "c'" in game.js("document.getElementById('learn-music').getAttribute('data-abc')"), "C6 on the staff"
    assert game.js("document.querySelector(\"#piano .key[data-midi='72']\").textContent") == "CA", "the name, then the letter"
    assert game.js("document.querySelector('.piano-hint').hidden"), "no need for the line now"
    shot(page, shots, "treble-ledger")
    game.click("#learn-skip")
    while True:                                                     # a question played on the piano
        game.wait_for(ITEM_READY)
        if game.js("document.getElementById('music').hasAttribute('data-play')"):
            break
        kolibri_play.do_item(game)
    assert game.text(".piano-range") == "Letter keys: C4 to F5", game.text(".piano-range")
    assert game.text("#piano .key[data-midi='60']") == "A", "the letters, once the keyboard has played"
    assert not game.js("document.querySelector('#piano .key-name')"), "no names in a question"


def name_keys(page, server_for, shots):
    """Questions answered with a name: the letter key chooses it (English names notes with letters), and the piano
    doesn't play from the keyboard meanwhile. Its letters stay off the keys until a key has been pressed."""
    game = open_lesson(page, server_for, "treble-3")
    game.wait_for("!document.getElementById('learn').hidden")
    assert game.text("#piano .key[data-midi='60']") == "C", "the names taught, on a Learn page"
    game.click("#learn-skip")
    named = played = 0
    pressed = False                                                 # no key pressed yet: no letters on the piano
    while True:
        game.wait_for(ITEM_READY + " || " + DONE)
        if game.js(DONE):
            break
        want = game.js("document.getElementById('music').getAttribute('data-answer')")
        keys = game.js("document.getElementById('music').getAttribute('data-play')")
        if want in ("C", "D", "E", "F", "G", "A", "B"):
            assert game.js("document.querySelector('#piano .piano-keys').getAttribute('role')") == "group"
            if not named:
                rows = testing.check_keys_list(page, where=game.frame)
                assert ("C D E F G A B", "Choose the note with that name") in rows, rows
                assert not [r for r in rows if r[1] == "Play the white keys"], "the piano's keys aren't in use"
            pressed = True
            page.keyboard.press(want.lower())
            named += 1
        elif keys:
            assert game.js("document.querySelector('#piano .piano-keys').getAttribute('role')") == "application"
            letter = game.text("#piano .key[data-midi='60']")
            assert letter == ("A" if pressed else ""), (pressed, letter)
            assert game.js("document.querySelector('.piano-hint').hidden") == pressed
            pressed = True
            play_by_keyboard(game, json.loads(keys)[0])
            played += 1
        else:
            kolibri_play.do_item(game)
            continue
        game.wait_for("document.getElementById('feedback').textContent !== ''")
        said = game.text("#feedback")
        assert "Not quite" not in said, said
    assert named and played > 1, (named, played)
    shot(page, shots, "name-keys")


def time_lesson(page, server_for, shots):
    """Common time's C and cut time's ¢ (ABC's M:C and M:C|) on the Learn pages, and 6/8 counted in six as it
    plays, its eighth notes beamed in threes."""
    game = open_lesson(page, server_for, "time-2")
    game.wait_for("!document.getElementById('learn').hidden")
    assert "M:C\n" in game.js("document.getElementById('learn-music').getAttribute('data-abc')")
    next_page(game)
    assert "M:C|\n" in game.js("document.getElementById('learn-music').getAttribute('data-abc')")
    game = open_lesson(page, server_for, "time-3")
    game.wait_for("!document.getElementById('learn').hidden")
    assert "BBB BBB" in game.js("document.getElementById('learn-music').getAttribute('data-abc')")
    game.click("#listen")
    seen = game.js("""new Promise(r => { var o = []; var i = setInterval(() => {
        var c = document.getElementById('learn-count').textContent; if (c && o[o.length - 1] !== c) o.push(c); }, 40);
        setTimeout(() => { clearInterval(i); r(o.join(' ')); }, 6000); })""")
    assert "1 2 3 4 5 6 1 2 3 4 5 6" in seen, seen
    shot(page, shots, "six-eight")


def key_lesson(page, server_for, shots):
    """A key lesson in the learner's clef: the first page says which, and Options changes it (the staff redraws
    with the same key signature on the other clef). Its turns, then Practise: the key's scale, then a tune in the
    key, each with the key signature and no signs of their own. Then the Check, done right."""
    game = open_lesson(page, server_for, "sharps-1")
    game.wait_for("!document.getElementById('learn').hidden")
    assert game.text("#clef-now") == "These key signatures are on the treble clef.", game.text("#clef-now")
    abc = game.js("document.getElementById('learn-music').getAttribute('data-abc')")
    assert "K:G clef=treble" in abc and "^" not in abc, abc                    # every F is F♯, with no sign
    game.click("#clef-change")
    game.frame.get_by_label("Bass clef").check()
    game.frame.get_by_role("button", name="Apply").click()
    game.wait_for("document.getElementById('learn-music').getAttribute('data-abc').indexOf('clef=bass') > 0")
    assert game.text("#clef-now") == "These key signatures are on the bass clef."
    shot(page, shots, "key-bass")
    for _ in range(3):
        next_page(game)
    game.wait_for(ITEM_READY)
    assert game.text("#question") == "Play the scale of G major on the piano, one note at a time, up from its key note."
    abc = game.js("document.getElementById('music').getAttribute('data-abc')")
    assert "K:G clef=bass" in abc and "G,,2 A,,2 B,,2 C,2 | D,2 E,2 F,2 G,2" in abc, abc
    kolibri_play.do_item(game)
    game.wait_for(AFTER)
    game.click("#go-on")                                            # Another one: a tune in G major
    game.wait_for(ITEM_READY)
    assert game.text("#question") != "", "a tune"
    keys = json.loads(game.js("document.getElementById('music').getAttribute('data-play')"))
    assert keys[-1] == 55, "home on G3, the key note: %s" % keys
    shot(page, shots, "key-tune")
    kolibri_play.do_item(game)
    game.wait_for(AFTER)
    game.click("#to-check")
    while not game.js(DONE):
        game.wait_for(ITEM_READY + " || " + DONE)
        if game.js(DONE):
            break
        said = kolibri_play.do_item(game)
        assert "Not quite" not in said, said
    assert "100%" in game.text("#result"), game.text("#result")


def check_menu(page, shots):
    """The website's menu: a unit at a time, its lessons with their pictures, numbered from 1, and a review on a row of its own."""
    import functools
    import http.server
    import subprocess
    import tempfile
    import threading
    site = tempfile.mkdtemp()
    subprocess.run(["edugame", "pages", ROOT, "-o", site], check=True, stdout=subprocess.DEVNULL)
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass
    handler = functools.partial(Quiet, directory=site)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        page.goto("http://127.0.0.1:%d/en/" % server.server_port)
        page.wait_for_selector(".unit[aria-current]")
        units = page.eval_on_selector_all(".unit-name", "us => us.map(u => u.textContent)")
        assert units == ["Rhythm", "Pitch", "Clefs", "Playing", "Key signatures", "Time signatures"], units
        counts = page.eval_on_selector_all(".unit-done", "us => us.map(u => u.textContent)")
        assert counts == ["0 of 8", "0 of 8", "0 of 16", "0 of 8", "0 of 8", "0 of 3"], counts

        def unit(k):
            """Opens a unit: its title and its lessons' names (as they're numbered), and every lesson has its picture."""
            page.locator(".unit").nth(k).click()
            assert page.locator(".eg-menu-card").count() == 1, "one unit at a time"
            page.wait_for_function("Array.from(document.querySelectorAll('.tile img')).every(i => i.complete && i.naturalWidth > 0)")
            return (page.locator(".eg-menu-card h2").inner_text(),
                    page.eval_on_selector_all(".eg-menu-name", "ns => ns.map(n => Array.from(n.childNodes).filter(c => c.nodeType === 3).map(c => c.data).join(''))"))
        title, names = unit(1)
        assert title == "Pitch" and names[0] == "1. Lines and spaces" and names[-1] == "Review: pitch", names
        assert page.locator(".tile").count() == 8 and page.locator(".eg-menu-item.review").count() == 1
        # The review goes on a row of its own, after the last lesson.
        last, review = page.locator("li:not([data-review])").last.bounding_box(), page.locator("li[data-review]").bounding_box()
        assert review["y"] > last["y"] + last["height"] - 1 and review["width"] > last["width"] * 1.8, (last, review)
        # Clefs, Playing, and Key signatures: a section for each heading, numbered from 1, each with its own "x of y done"
        heads = "hs => hs.map(h => h.querySelector('.eg-menu-heading-name').textContent + ' ' + h.querySelector('.eg-menu-done').textContent)"
        unit(2)
        assert page.eval_on_selector_all(".eg-menu-heading", heads) == ["Treble clef 0 of 8 done", "Bass clef 0 of 8 done"]
        assert page.locator(".eg-menu-heading .counter").count() == 2, "a note or a rest for each lesson"
        names = unit(3)[1]
        assert names[:2] == ["1. Play what you see", "2. Play in time"], names    # short: its section says which clef
        names = unit(4)[1]
        assert page.eval_on_selector_all(".eg-menu-heading", heads) == ["Sharps 0 of 4 done", "Flats 0 of 4 done"]
        assert [n.split(".")[0] for n in names if n[0].isdigit()] == list("1234567") * 2, names
        assert page.locator(".eg-menu-optional").count() == 6, "keys 5 to 7: optional"
        srcs = page.eval_on_selector_all(".tile img:first-child", "is => is.map(i => i.getAttribute('src').split('/').pop())")
        assert srcs[0] == "sharps-1.svg" and srcs[7] == "flats-1.svg", srcs
        names = unit(5)[1]
        assert names[3].startswith("Review") and names[4].startswith("4. 5/4"), names
        # The number keys open a lesson of the unit that shows
        page.keyboard.press("2")
        page.wait_for_url("**/en/time-2/")
        page.locator(".eg-menu-link").click()                          # Lessons: back to the same unit
        page.wait_for_selector(".unit[aria-current]")
        assert page.locator(".unit[aria-current] .unit-name").inner_text() == "Time signatures"
        page.set_viewport_size({"width": 390, "height": 800})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "the menu is wider than a phone"
        page.set_viewport_size({"width": 1100, "height": 900})
        if shots:
            page.screenshot(path=os.path.join(shots, "menu.png"), full_page=True)
    finally:
        server.shutdown()


def check_mouse_on_button(page, server_for):
    """Long notes held with a key while the mouse rests on the Tap button's edge: pressing shrinks the button,
    which moves its edge from under the mouse. That mustn't let go of the note (it used to)."""
    game = open_lesson(page, server_for, "rhythm-4")
    game.click("#learn-skip")
    while True:
        game.wait_for(ITEM_READY)
        if game.js("!document.getElementById('tap-box').hidden"):
            break
        kolibri_play.do_item(game)
    game.click("#tap-start")
    box = game.frame.locator("#tap").bounding_box()
    page.mouse.move(box["x"] + 2, box["y"] + box["height"] / 2)
    game.wait_for("document.getElementById('work').hasAttribute('data-notes')")
    game.js(kolibri_play.AUTOPLAY)
    game.wait_for(AFTER, 40)
    said = game.text("#feedback")
    assert "too soon" not in said and "✗" not in game.text("#marks"), said


def check_wrong(page, server_for):
    """A check done badly: rhythms not tapped, and wrong answers. It doesn't pass."""
    game = open_lesson(page, server_for, "rhythm-3")
    game.click("#learn-skip")
    while True:
        game.wait_for(ITEM_READY + " || " + DONE)
        if game.js(DONE):
            break
        if game.js("!document.getElementById('tap-box').hidden"):
            game.click("#tap-start")
            game.wait_for(AFTER, 40)
            game.click("#go-on")
        else:
            want = game.js("document.getElementById('music').getAttribute('data-answer')")
            game.click("#answers button.answer:not([data-answer='%s'])" % want)
            game.wait_for("document.getElementById('feedback').textContent.indexOf('Not quite') === 0")
            game.page.wait_for_timeout(1900)
    assert "0%" in game.text("#result"), game.text("#result")
    assert "Practise, then try again" in game.text("#pass-text")


def check_french(page, server_for, shots):
    game = open_lesson(page, server_for, "rhythm-6", lang="fr")
    game.wait_for("!document.getElementById('learn').hidden")
    assert "croche" in game.text("#learn-text"), game.text("#learn-text")
    shot(page, shots, "learn-fr")
    game = open_lesson(page, server_for, "pitch-6", lang="fr")
    game.wait_for("!document.getElementById('learn').hidden")
    assert game.text("#piano .key[data-midi='60']") == "do", "the names taught on the keys, in French"
    game.click("#learn-skip")
    named = played = 0
    while not (named and played > 1):  # a question that names a key, and two played on the piano
        game.wait_for(ITEM_READY)
        keys = game.js("document.getElementById('music').getAttribute('data-play')")
        if game.js("document.querySelector('#answers button.answer') !== null"):
            names = game.frame.eval_on_selector_all("#answers button.answer", "bs => bs.map(b => b.textContent)")
            assert names == ["do", "ré", "mi", "fa", "sol", "la", "si"], names
            rows = testing.check_keys_list(page, where=game.frame)
            assert not [r for r in rows if r[1] == "Choisir la note qui porte ce nom"], "do ré mi: no letter keys"
            named += 1
            kolibri_play.do_item(game)
        elif keys:
            if played:
                assert game.text("#piano .key[data-midi='60']") == "Q", "AZERTY letters on the piano"
            play_by_keyboard(game, json.loads(keys)[0])
            played += 1
            game.wait_for("document.getElementById('feedback').textContent !== ''")
        else:
            kolibri_play.do_item(game)
    shot(page, shots, "staff-fr")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--screenshots", help="a folder for screenshots")
    parser.add_argument("--only", help="run only these parts, by name, separated by commas (for working on it)")
    args = parser.parse_args()
    if args.screenshots:
        os.makedirs(args.screenshots, exist_ok=True)
    servers = {}

    def server_for(package):
        if package not in servers:
            servers[package] = testing.serve(ROOT, package=package)
        return servers[package][1]

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
            context = browser.new_context(viewport={"width": 1100, "height": 900})
            errors = testing.watch(context)
            page = context.new_page()
            base, shots = server_for("rhythm-3"), args.screenshots
            global server_for_theme
            server_for_theme = server_for
            # (name, the seconds it usually takes, the check). game.yml's browser-jobs runs the test in several jobs
            # at once: testing.part gives this job's share (EDUGAME_PART, like "2/3"), the jobs about the same length.
            parts = [
                ("languages", 1, lambda: check_languages(page, base, shots)),
                ("themes", 1, lambda: check_themes(page, base, shots)),
                ("staff", 10, lambda: staff_lesson(page, server_for, shots)),
                ("wrong-key", 1, lambda: wrong_key(page, server_for, shots)),
                ("show-me", 3, lambda: show_me(page, server_for, shots)),
                ("staff-checks", 54, lambda: check_lessons(page, server_for, shots,
                                                       ["pitch-2", "pitch-3", "pitch-4", "pitch-5", "pitch-6", "pitch-7", "pitch-8", "pitch-r"])),
                ("clef-checks", 124, lambda: check_lessons(page, server_for, shots,
                                                      ["treble-%s" % i for i in "12345678r"] + ["bass-%s" % i for i in "12345678r"])),
                ("key-checks", 186, lambda: check_lessons(page, server_for, shots,
                                                     ["sharps-%s" % i for i in "1234r567"] + ["flats-%s" % i for i in "1234r567"])),
                ("keys", 17, lambda: key_lesson(page, server_for, shots)),
                ("time-checks", 150, lambda: check_lessons(page, server_for, shots, ["time-1", "time-2", "time-3", "time-r", "time-4"])),
                ("time", 7, lambda: time_lesson(page, server_for, shots)),
                ("play-checks", 361, lambda: check_lessons(page, server_for, shots,
                                                      ["play-t%s" % i for i in "1234r"] + ["play-b%s" % i for i in "1234r"])),
                ("playing", 12, lambda: playing(page, server_for, shots)),
                ("clef-letters", 4, lambda: clef_letters(page, server_for, shots)),
                ("steady", 12, lambda: steady(page, server_for)),
                ("name-keys", 5, lambda: name_keys(page, server_for, shots)),
                ("menu", 3, lambda: check_menu(page, shots)),
                ("play-steps", 32, lambda: testing.play_steps(page, server_for("rhythm-2"), ROOT, shots=shots)),
                ("learn-and-try", 75, lambda: learn_and_try(page, server_for, shots)),
                ("turns", 6, lambda: turns(page, server_for, shots)),
                ("lessons", 235, lambda: check_lessons(page, server_for, shots,
                                                  ["rhythm-3", "rhythm-5", "rhythm-6", "rhythm-7", "rhythm-8", "rhythm-r"])),
                ("mouse-on-button", 11, lambda: check_mouse_on_button(page, server_for)),
                ("wrong", 34, lambda: check_wrong(page, server_for)),
                ("french", 2, lambda: check_french(page, server_for, shots)),
            ]
            mine = testing.part([(name, seconds) for name, seconds, _ in parts])
            for name, _, run in parts:
                if name in mine and (not args.only or name in args.only.split(",")):
                    began = time.time()
                    run()
                    print("ok   %s (%d s)" % (name, time.time() - began), flush=True)
            browser.close()
    finally:
        for server, _ in servers.values():
            server.shutdown()
    if errors:
        sys.exit("Problems in the browser:\n  " + "\n  ".join(errors))
    print("%s: the browser test passed." % GAME.title)


if __name__ == "__main__":
    main()
