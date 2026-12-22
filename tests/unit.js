/* Tests of Flame Music's music basics (js/music.js) in Node: node tests/unit.js
   The Build workflow runs it (build.yml's "tests" input). */
"use strict";
var assert = require("assert");
var M = require("../js/music.js");
var R = require("../js/rhythm.js");
var L = require("../js/lessons.js");
var Q = require("../js/staffq.js");
var T = require("../js/tune.js");

var passed = 0;
function test(what, fn) { fn(); passed += 1; console.log("ok - " + what); }

test("MIDI numbers: middle C is 60, A4 is 69", function () {
  assert.strictEqual(M.midi("C4"), 60);
  assert.strictEqual(M.midi("A4"), 69);
  assert.strictEqual(M.midi("C-1"), 0);
  assert.strictEqual(M.midi("F#3"), 54);
  assert.strictEqual(M.midi("Bb3"), 58);
  assert.strictEqual(M.midi("B#3"), M.midi("C4"));      // spelled differently, played the same
});

test("names go both ways", function () {
  ["C4", "F#3", "Bb5", "G2", "E-1"].forEach(function (n) { assert.strictEqual(M.name(M.parse(n)), n); });
  assert.strictEqual(M.parse("H4"), null);
  assert.strictEqual(M.parse("C"), null);
});

test("ABC notation for every octave", function () {
  var cases = { C4: "C", B4: "B", C5: "c", B5: "b", C6: "c'", C7: "c''", B3: "B,", C3: "C,", C2: "C,,",
    "F#4": "^F", Bb3: "_B,", "G#5": "^g" };
  Object.keys(cases).forEach(function (n) { assert.strictEqual(M.abc(n), cases[n], n); });
});

test("the treble staff: E4 is the bottom line, F5 the top line, G4 the second line", function () {
  assert.deepStrictEqual(M.staffPlace("E4", "treble"), { position: 0, line: true });
  assert.deepStrictEqual(M.staffPlace("F4", "treble"), { position: 1, line: false });
  assert.deepStrictEqual(M.staffPlace("G4", "treble"), { position: 2, line: true });
  assert.deepStrictEqual(M.staffPlace("F5", "treble"), { position: 8, line: true });
  assert.deepStrictEqual(M.staffPlace("C4", "treble"), { position: -2, line: true });   // a ledger line
});

test("the bass staff: G2 is the bottom line, F3 the fourth line, A3 the top line", function () {
  assert.deepStrictEqual(M.staffPlace("G2", "bass"), { position: 0, line: true });
  assert.deepStrictEqual(M.staffPlace("F3", "bass"), { position: 6, line: true });
  assert.deepStrictEqual(M.staffPlace("A3", "bass"), { position: 8, line: true });
  assert.deepStrictEqual(M.staffPlace("C4", "bass"), { position: 10, line: true });     // a ledger line
});

test("every staff position comes back to the same note", function () {
  ["treble", "bass"].forEach(function (clef) {
    for (var p = -4; p <= 12; p++) assert.strictEqual(M.staffPlace(M.atPosition(p, clef), clef).position, p);
  });
  assert.strictEqual(M.name(M.atPosition(0, "treble")), "E4");
  assert.strictEqual(M.name(M.atPosition(-1, "treble")), "D4");
});

test("the computer keyboard plays like Ableton's: A is C, W is C#, K is the next C, ' is F", function () {
  assert.strictEqual(M.keyNote("KeyA", 60), 60);
  assert.strictEqual(M.keyNote("KeyW", 60), 61);
  assert.strictEqual(M.keyNote("KeyJ", 60), 71);
  assert.strictEqual(M.keyNote("KeyK", 60), 72);
  assert.strictEqual(M.keyNote("KeyP", 60), 75);
  assert.strictEqual(M.keyNote("Semicolon", 60), 76);
  assert.strictEqual(M.keyNote("Quote", 60), 77);
  assert.strictEqual(M.keyNote("KeyQ", 60), null);      // in a gap between black keys
  assert.strictEqual(M.keyNote("KeyR", 60), null);
  assert.strictEqual(M.keyNote("toString", 60), null);  // not fooled by an object's own names
  // White keys are the C major scale, and black keys are sharps.
  ["KeyA", "KeyS", "KeyD", "KeyF", "KeyG", "KeyH", "KeyJ", "KeyK", "KeyL", "Semicolon", "Quote"].forEach(function (k) {
    assert.ok([0, 2, 4, 5, 7, 9, 11].indexOf(M.pitchClass(M.keyNote(k, 48))) >= 0, k);
  });
  ["KeyW", "KeyE", "KeyT", "KeyY", "KeyU", "KeyO", "KeyP"].forEach(function (k) {
    assert.ok([1, 3, 6, 8, 10].indexOf(M.pitchClass(M.keyNote(k, 48))) >= 0, k);
  });
});

test("Z and X move an octave, from C1 to C7 at most", function () {
  assert.strictEqual(M.shiftOctave(60, -1), 48);
  assert.strictEqual(M.shiftOctave(60, 1), 72);
  assert.strictEqual(M.shiftOctave(24, -1), 24);
  assert.strictEqual(M.shiftOctave(96, 1), 96);
});

test("the count-in measures a device's delay", function () {
  var beats = [0, 750, 1500, 2250];
  assert.strictEqual(M.tapDelay(beats, [80, 830, 1590, 2320], 750), 80);
  assert.strictEqual(M.tapDelay(beats, [], 750), 0);                     // no taps: no delay
  assert.strictEqual(M.tapDelay(beats, [600, 1350, 2100], 750), -150);  // early taps
  assert.strictEqual(M.tapDelay(beats, [330, 1080], 750), 250);          // kept within 250 ms
  assert.strictEqual(M.tapDelay(beats, [0], 750), 0);                    // 0 is a value
});

// ---- Rhythms (js/rhythm.js)

test("note and rest lengths in beats", function () {
  assert.strictEqual(R.barBeats(["q", "q", "h"]), 4);
  assert.strictEqual(R.barBeats(["dq", "e", "rh"]), 4);
  assert.strictEqual(R.barBeats(["dh"]), 3);
  assert.strictEqual(R.barBeats(["e", "e", "q", "rq", "q"]), 4);
  assert.throws(function () { R.symbol("x"); });
});

test("rhythms in ABC: lengths, rests, beamed eighth notes, ties, and a marked note", function () {
  var abc = R.toAbc([["q", "e", "e", "h"], ["dq", "e", "q-"], ["q", "rq", "rh"]], "4/4", { mark: 4 });
  assert.ok(abc.indexOf("M:4/4\nL:1/8\n") > 0, abc);
  assert.ok(abc.indexOf("clef=perc stafflines=1") > 0);
  assert.ok(abc.endsWith("B2 BB B4 | \"^▼\"B3B B2- | B2 z2 z4 |]\n"), abc);
});

test("tied notes are one note to tap", function () {
  var bars = [["q", "q", "h-"], ["h", "rq", "q"]];
  var ns = R.notes(bars);
  assert.deepStrictEqual(ns.map(function (x) { return [x.at, x.beats]; }), [[0, 1], [1, 1], [2, 4], [7, 1]]);
  assert.deepStrictEqual(ns[2].symbols, [2, 3]);
  assert.strictEqual(R.symbols(bars).length, 6);
});

test("judging: on time, held long enough, extra taps", function () {
  // Two quarter notes and a held half note, at 60 beats a minute (1000 ms a beat).
  var notes = [{ at: 0, end: 1000, hold: false }, { at: 1000, end: 2000, hold: false }, { at: 2000, end: 4000, hold: true }];
  var r = R.judge(notes, [{ down: 40, up: 200 }, { down: 1100, up: 1300 }, { down: 2060, up: 3700 }], 50);
  assert.deepStrictEqual(r.results, ["ok", "ok", "ok"]);
  assert.strictEqual(r.score, 1);
  var short = R.judge(notes, [{ down: 0, up: 100 }, { down: 1000, up: 1100 }, { down: 2000, up: 2600 }], 0);
  assert.deepStrictEqual(short.results, ["ok", "ok", "short"]);
  var still = R.judge(notes, [{ down: 0, up: 100 }, { down: 1000, up: 1100 }, { down: 2000, up: null }], 0);
  assert.strictEqual(still.hits, 3);                    // held to the end: fine
  var extra = R.judge(notes, [{ down: 0, up: 50 }, { down: 500, up: 550 }, { down: 1000, up: 1050 }, { down: 2000, up: 4000 }], 0);
  assert.strictEqual(extra.extra, 1);
  assert.strictEqual(Math.round(extra.score * 3), 2);   // 3 hits, 1 extra
  var late = R.judge(notes, [{ down: 400, up: 500 }], 0);
  assert.deepStrictEqual(late.results, ["miss", "miss", "miss"]);
});

test("a long note counts once held into its last beat, with 150 ms to spare", function () {
  // A half note at 80 beats a minute (750 ms a beat) must be held past 750 - 150 = 600 ms; a whole note past 2100 ms.
  assert.strictEqual(R.holdUntil(0, 2, 750), 600);
  assert.strictEqual(R.holdUntil(1000, 4, 750), 3100);
  var half = [{ at: 0, end: 1500, hold: true, holdUntil: R.holdUntil(0, 2, 750) }];
  assert.deepStrictEqual(R.judge(half, [{ down: 0, up: 650 }], 0).results, ["ok"]);    // let go well before the end
  assert.deepStrictEqual(R.judge(half, [{ down: 0, up: 500 }], 0).results, ["short"]);  // still in the first beat
  assert.deepStrictEqual(R.judge(half, [{ down: 100, up: 750 }], 100).results, ["ok"]); // the device's delay is taken off too
});

test("a question about a note or rest gets a bar that has it, even in the review's mix of rhythms", function () {
  var random = R.seeded(3);
  L.LESSONS.filter(function (l) { return l.rhythm; }).forEach(function (lesson) {
    var specs = Array.isArray(lesson.rhythm) ? lesson.rhythm : [lesson.rhythm];
    var values = [];
    specs.forEach(function (s) { s.groups.forEach(function (g) { R.GROUPS[g].forEach(function (v) { if (values.indexOf(v) < 0 && v !== "e") values.push(v); }); }); });
    values.forEach(function (v) {
      for (var k = 0; k < 20; k++) {
        var made = R.barWith(lesson.rhythm, v, random);
        assert.ok(made.at >= 0 && made.bars[0][made.at] === v, lesson.id + ": " + v + " in " + made.bars[0].join(" "));
        assert.strictEqual(R.barBeats(made.bars[0]), made.spec.beats);
      }
    });
  });
});

test("the window for eighth notes is narrower, so one tap can't count for two notes", function () {
  var eighths = [{ at: 0 }, { at: 455 }, { at: 910 }];
  assert.strictEqual(R.window(eighths, 150), 150);
  var fast = [{ at: 0 }, { at: 200 }];
  assert.strictEqual(R.window(fast, 150), 80);
});

test("every lesson makes bars that add up, with what it teaches", function () {
  var random = R.seeded(7);
  L.LESSONS.filter(function (l) { return l.rhythm; }).forEach(function (lesson) {
    (Array.isArray(lesson.rhythm) ? lesson.rhythm : [lesson.rhythm]).forEach(function (spec) {
      for (var k = 0; k < 40; k++) {
        var bars = R.makeRhythm(spec, 2, random);
        bars.forEach(function (bar) { assert.strictEqual(R.barBeats(bar), spec.beats, lesson.id + " " + bar.join(" ")); });
        assert.ok(R.notes(bars).length > 0, lesson.id + ": a rhythm with notes");
        var flat = " " + [].concat.apply([], bars).join(" ") + " ";
        if (spec.must) assert.ok(spec.must.some(function (g) { return flat.indexOf(" " + R.GROUPS[g].join(" ") + " ") >= 0; }) ||
          (spec.tie && flat.indexOf("-") >= 0), lesson.id + " has what it teaches: " + flat);
        bars.forEach(function (bar) {                    // halves and longer start on a strong beat
          var at = 0;
          bar.forEach(function (code) {
            var b = R.symbol(code).beats;
            if (b >= 2 && spec.beats === 4) assert.ok(at % 2 === 0, lesson.id + ": " + bar.join(" "));
            at += b;
          });
        });
      }
    });
  });
});

test("every lesson's Learn examples add up to whole bars", function () {
  L.LESSONS.forEach(function (lesson) {
    lesson.learn.forEach(function (page) {
      if (!page.example || !page.example.bars) return;
      var beats = R.meter(page.example.meter).bar;
      page.example.bars.forEach(function (bar) { assert.strictEqual(R.barBeats(bar), beats, lesson.id + " " + bar.join(" ")); });
    });
  });
});

test("every lesson's next lesson exists (or none, at the end of what's built)", function () {
  L.LESSONS.forEach(function (lesson) {
    assert.ok(L.find(lesson.next) || (lesson.next === null && /^time-/.test(lesson.id)), lesson.id + " -> " + lesson.next);
  });
});

// ---- The staff and the keyboard (js/staffq.js)

test("staff places sound as the treble clef's notes, and the piano's keys line up", function () {
  assert.strictEqual(Q.midiAt(0), 64);    // the bottom line: E4
  assert.strictEqual(Q.midiAt(-2), 60);   // a ledger line below: middle C
  assert.strictEqual(Q.midiAt(8), 77);    // the top line: F5, the piano's last key
  assert.deepStrictEqual(Q.blacks(), [61, 63, 66, 68, 70, 73, 75]);
  assert.strictEqual(Q.nameOf(65), "F");
  assert.strictEqual(Q.groupOf(63), 2);
  assert.strictEqual(Q.groupOf(70), 3);
});

test("every kind of question, made 50 times for each answer, is right about its own answer", function () {
  var random = R.seeded(11), names = ["C", "D", "E", "F", "G", "A", "B"];
  function onPiano(m) { return m >= Q.LOW && m <= Q.HIGH; }
  ["linespace", "whichline", "higher", "direction", "stepskip", "playstep", "group", "whichgroup", "findname",
   "namekey", "middlec", "halfwhole", "playhalf", "playacc", "nameblack"].forEach(function (kind) {
    Q.wants(kind, names).forEach(function (want) {
      for (var k = 0; k < 50; k++) {
        var q = Q.make(kind, want, random, names), what = kind + " " + want + " " + JSON.stringify(q);
        (q.lit || []).forEach(function (m) { assert.ok(onPiano(m), "lit on the piano: " + what); });
        if (q.example) {
          q.example.forEach(function (m) { assert.ok(onPiano(m), "answer on the piano: " + what); });
          assert.ok(q.answer.ok(q.example), "its example answers it: " + what);
        }
        if (q.options) assert.ok(q.options.map(String).indexOf(String(q.answer)) >= 0, "its answer is a choice: " + what);
        var p = q.positions;
        switch (kind) {
          case "linespace":
            assert.ok(p[0] >= 0 && p[0] <= 8 && (p[0] % 2 === 0 ? "line" : "space") === q.answer, what); break;
          case "whichline":
            assert.strictEqual(q.answer, Math.floor(p[0] / 2) + 1, what); break;
          case "higher":
            assert.strictEqual(q.answer, p[1] > p[0] ? "higher" : "lower", what); break;
          case "direction":
            assert.strictEqual(want === "up", p[1] > p[0], what);
            assert.ok(!q.answer.ok([q.example[1], q.example[0]]), "the other way is wrong: " + what);
            assert.ok(!q.answer.ok([65, 65]), "the same key twice is wrong: " + what); break;
          case "stepskip":
            assert.strictEqual(Math.abs(p[1] - p[0]), q.answer === "step" ? 1 : 2, what); break;
          case "playstep":
            assert.strictEqual(q.lit[0], Q.midiAt(p[0]), what);
            assert.strictEqual(q.example[0], Q.midiAt(p[1]), what);
            assert.ok(Q.isWhite(q.example[0]), what);
            assert.ok(!q.answer.ok([q.lit[0]]), "the lit key isn't the answer: " + what); break;
          case "group":
            assert.ok(!Q.isWhite(q.example[0]) && Q.groupOf(q.example[0]) === want, what);
            assert.ok(!q.answer.ok([60]), "a white key is wrong: " + what); break;
          case "whichgroup":
            assert.strictEqual(Q.groupOf(q.lit[0]), q.answer, what); break;
          case "findname":
            assert.strictEqual(Q.nameOf(q.example[0]), want, what);
            Q.whites().forEach(function (m) { assert.strictEqual(q.answer.ok([m]), Q.nameOf(m) === want, what); }); break;
          case "namekey":
            assert.strictEqual(Q.nameOf(q.lit[0]), q.answer, what); break;
          case "middlec":
            assert.ok(q.answer.ok([60]) && !q.answer.ok([72]), what); break;
          case "halfwhole":
            assert.strictEqual(q.lit[1] - q.lit[0], q.answer === "half" ? 1 : 2, what); break;
          case "playhalf":
            assert.strictEqual(q.example[0] - q.lit[0], (want.indexOf("whole") === 0 ? 2 : 1) * (want.indexOf("up") > 0 ? 1 : -1), what); break;
          case "playacc":
            var base = Q.whites().filter(function (m) { return Q.nameOf(m) === q.say.charAt(0); })[0];
            var by = { "#": 1, "b": -1, "=": 0 }[q.say.charAt(1)];
            assert.strictEqual(((q.example[0] - by) % 12 + 12) % 12, base % 12, "the white key moved by its sign: " + what);
            assert.strictEqual(Q.isWhite(q.example[0]), want === "natural", what);
            assert.ok(q.answer.ok([q.example[0] + 12 <= Q.HIGH ? q.example[0] + 12 : q.example[0]]), "any octave: " + what);
            assert.ok(!q.answer.ok([q.example[0] + 1]) && !q.answer.ok([q.example[0] - 1]), "a key either side is wrong: " + what); break;
          case "nameblack":
            assert.ok(!Q.isWhite(q.lit[0]), what);
            assert.strictEqual(q.answer, Q.blackName(q.lit[0], want), what);
            assert.strictEqual(q.options.length, 3, what);
            q.options.forEach(function (o) {
              assert.strictEqual(o.charAt(1), want === "sharp" ? "#" : "b", "every choice the same sign: " + what);
              var key = Q.blacks().filter(function (m) { return Q.blackName(m, want) === o; });
              assert.strictEqual(key.length > 0, true, "a real black key's name: " + what);
              if (o !== q.answer) assert.ok(key.indexOf(q.lit[0]) < 0, "the others name other keys: " + what);
            }); break;
        }
      }
    });
  });
});

test("every notes lesson asks only kinds of question that exist, about names it has taught", function () {
  L.LESSONS.filter(function (l) { return l.kind === "notes" && !l.clef; }).forEach(function (lesson) {
    lesson.questions.forEach(function (k) { Q.wants(k, lesson.names); });
    lesson.newNames.forEach(function (n) { assert.ok(lesson.names.indexOf(n) >= 0, lesson.id + ": " + n); });
    if (lesson.questions.indexOf("namekey") >= 0 || lesson.questions.indexOf("findname") >= 0) assert.ok(lesson.names.length, lesson.id);
    lesson.learn.forEach(function (page) {
      var ex = page.example;
      if (!ex) return;
      (ex.staff || []).forEach(function (p) { var m = Q.midiAt(p); assert.ok(m >= Q.LOW && m <= Q.HIGH, lesson.id + ": staff note on the piano"); });
      (ex.show || []).forEach(function (keys) { keys.forEach(function (m) { assert.ok(m >= Q.LOW && m <= Q.HIGH, lesson.id); }); });
      if (ex.play) assert.ok(ex.staff && ex.staff.length && ex.piano, lesson.id + ": Show me plays staff notes on the piano");
    });
  });
});

// ---- The treble and bass clefs

test("the clefs' staves: treble E4 to F5, bass G2 to A3, and middle C between them", function () {
  assert.deepStrictEqual(L.STAFF.treble, ["E4", "F4", "G4", "A4", "B4", "C5", "D5", "E5", "F5"]);
  assert.deepStrictEqual(L.STAFF.bass, ["G2", "A2", "B2", "C3", "D3", "E3", "F3", "G3", "A3"]);
  assert.strictEqual(M.staffPlace("G4", "treble").position, 2);   // the treble clef's line
  assert.strictEqual(M.staffPlace("F3", "bass").position, 6);     // the bass clef's line
});

test("the treble and bass paths go side by side: same number of lessons, same kinds of question", function () {
  for (var i = 1; i <= 8; i++) {
    var tr = L.find("treble-" + i), ba = L.find("bass-" + i);
    assert.deepStrictEqual(tr.questions, ba.questions, "lesson " + i);
    assert.strictEqual(tr.learn.length, ba.learn.length, "lesson " + i + "'s Learn pages");
  }
  assert.ok(L.find("treble-r").review && L.find("bass-r").review);
});

test("every clef lesson's questions, made 30 times for each note it asks about, are right, on its piano", function () {
  var random = R.seeded(5);
  L.LESSONS.filter(function (l) { return l.clef && l.kind === "notes"; }).forEach(function (lesson) {
    var ctx = { clef: lesson.clef, pool: lesson.notes, staff: L.STAFF[lesson.clef], asks: lesson.asks };
    function onPiano(m) { return m >= lesson.range.low && m <= lesson.range.high; }
    lesson.asks.forEach(function (n) { assert.ok(lesson.notes.indexOf(n) >= 0, lesson.id + " asks about " + n + ", which it taught"); });
    lesson.notes.forEach(function (n) { assert.ok(onPiano(M.midi(n)), lesson.id + ": " + n + " on its piano"); });
    lesson.learn.forEach(function (page) {
      (page.example && page.example.notes || []).forEach(function (n) { if (n !== "|") assert.ok(onPiano(M.midi(n)), lesson.id + ": " + n); });
    });
    assert.strictEqual(lesson.range.base % 12, 0, lesson.id + ": the letter keys start on a C");
    lesson.questions.forEach(function (kind) {
      Q.wants(kind, lesson.names, ctx).forEach(function (want) {
        for (var k = 0; k < 30; k++) {
          var q = Q.make(kind, want, random, lesson.names, ctx), what = lesson.id + " " + kind + " " + JSON.stringify(q);
          assert.strictEqual(q.clef, lesson.clef, what);
          if (q.example) {
            q.example.forEach(function (m) { assert.ok(onPiano(m), "on the piano: " + what); });
            assert.ok(q.answer.ok(q.example), what);
            assert.ok(!q.answer.ok([q.example[0] + 12]) && !q.answer.ok([q.example[0] + 1]), "only its own key: " + what);
          }
          if (q.options) assert.ok(q.options.map(String).indexOf(String(q.answer)) >= 0, what);
          if (kind === "barrule") {
            var plays = q.notes.filter(function (x) { return x !== "|"; });
            assert.deepStrictEqual(q.example, plays.map(function (x) { return M.midi(x); }), what);
            assert.ok(!q.answer.ok(q.example.slice().reverse()) || q.example[0] === q.example[2], "in order: " + what);
            var shown = M.spell(q.notes, "C");
            assert.strictEqual(shown[0].charAt(0), q.notes[0].charAt(1) === "#" ? "^" : "_", "the first note has its sign: " + what);
            if (want === "lasts") assert.ok(/^[A-Ga-g]/.test(shown[2]), "no sign again in the bar: " + what);
            if (want === "natural") assert.strictEqual(shown[2].charAt(0), "=", "a natural: " + what);
            if (want === "barline") assert.ok(shown[2] === "|" && /^[A-Ga-g]/.test(shown[3]), "a bar line ends it: " + what);
          }
          if (kind === "readacc") {
            assert.ok(!Q.isWhite(q.example[0]), "a sign makes a white key black here: " + what);
            assert.ok(/^[\^_]/.test(M.spell(q.notes, "C")[0]), what);
          }
          if (kind === "readplay") assert.strictEqual(q.example[0], M.midi(q.notes[0]), what);
          if (kind === "readname") assert.strictEqual(q.answer, M.parse(q.notes[0]).step, what);
          if (kind === "findnote") {
            assert.strictEqual(M.parse(q.notes[q.answer - 1]).step, q.say, what);
            assert.strictEqual(q.notes.filter(function (n) { return M.parse(n).step === q.say; }).length, 1, "one note by that name: " + what);
          }
          if (kind === "staffhalf") {
            var lo = Math.min(M.midi(q.notes[0]), M.midi(q.notes[1])), hi = Math.max(M.midi(q.notes[0]), M.midi(q.notes[1]));
            assert.strictEqual(Math.abs(M.diatonic(q.notes[0]) - M.diatonic(q.notes[1])), 1, "a step: " + what);
            assert.strictEqual(hi - lo === 1 ? "half" : "whole", q.answer, what);
            q.notes.forEach(function (n) { assert.ok(lesson.notes.indexOf(n) >= 0, "taught: " + what); });
          }
        }
      });
    });
  });
});

test("the clef lessons 1 to 4 bring two new notes each, and never a note again as if it were new", function () {
  ["treble", "bass"].forEach(function (c) {
    var known = [];
    [1, 2, 3, 4].forEach(function (n, i) {
      var lesson = L.find(c + "-" + n), asks = lesson.asks.filter(function (a, k) { return lesson.asks.indexOf(a) === k; });
      var fresh = asks.filter(function (a) { return known.indexOf(a) < 0; });
      assert.strictEqual(fresh.length, 2, lesson.id + " " + fresh);
      assert.strictEqual(fresh.length, asks.length, lesson.id + " asks about a note an earlier lesson taught: " + asks);
      assert.ok(lesson.notes.length >= 2, lesson.id);
      known = known.concat(fresh);
    });
  });
});

test("Your turn: every Learn page's questions are about the lesson, made right, and the two clef paths match", function () {
  var random = R.seeded(5);
  var each = [];
  Object.keys(L.TURNS).forEach(function (id) {
    var l = L.find(id);
    if (l.kind === "key") each.push(L.forClef(l, "treble"), L.forClef(l, "bass"));
    else each.push(l);
  });
  each.forEach(function (lesson) {
    var id = lesson.id, turns = L.TURNS[id];
    assert.strictEqual(turns.length, lesson.learn.length, id + ": a turn (or null) for each Learn page");
    turns.forEach(function (turn) {
      (turn || []).forEach(function (q) {
        assert.ok(lesson.questions.indexOf(q[0]) >= 0, id + " asks " + q[0] + ", a kind the lesson has");
        if (q[0] === "value") { assert.ok(R.BEATS[q[1]] > 0, id + " " + q[1]); return; }
        if (q[0] === "bar") { assert.ok([-1, 0, 1].indexOf(q[1]) >= 0, id); return; }
        if (q[0] === "meter") { assert.ok(lesson.meters.length >= 2, id); return; }
        if (q[0] === "symbol") { assert.ok(["C", "C|"].indexOf(q[1]) >= 0, id); return; }
        var ctx = lesson.clef ? { clef: lesson.clef, pool: lesson.notes, staff: L.STAFF[lesson.clef], asks: lesson.asks,
          keys: lesson.keys, ladder: lesson.ladder } : null;
        if (lesson.kind === "key") assert.ok(lesson.keys.indexOf(String(q[1]).split(":")[0]) >= 0, id + ": " + q[1] + " is the lesson's key");
        else if (ctx && ["staffhalf", "readacc", "barrule"].indexOf(q[0]) < 0) assert.ok(lesson.notes.indexOf(q[1]) >= 0, id + ": " + q[1] + " is taught by then");
        for (var k = 0; k < 20; k++) {
          var made = Q.make(q[0], q[1], random, lesson.names, ctx), what = id + " " + JSON.stringify(made);
          if (made.options) assert.ok(made.options.map(String).indexOf(String(made.answer)) >= 0, what);
          if (made.example) assert.ok(made.answer.ok(made.example), what);
        }
      });
    });
  });
  for (var n = 1; n <= 8; n++) {
    var kinds = function (id) { return L.TURNS[id].map(function (t) { return (t || []).map(function (q) { return q[0]; }).join(); }); };
    assert.deepStrictEqual(kinds("treble-" + n), kinds("bass-" + n), "lesson " + n + "'s turns");
  }
  // Reviews and the Playing lessons have no turns: reviews have no Learn pages, and playing is practised in Try.
  L.LESSONS.forEach(function (l) { if (l.review || l.kind === "play") assert.ok(!L.TURNS[l.id], l.id); });
});

test("Playing: every lesson's tunes stay in the hand, start on C, E or G, end on C, and move by steps and skips", function () {
  var random = R.seeded(7);
  L.LESSONS.filter(function (l) { return l.kind === "play"; }).forEach(function (lesson) {
    assert.strictEqual(lesson.hand.length, 5, lesson.id);
    lesson.tunes.forEach(function (spec) {
      for (var k = 0; k < 40; k++) {
        var tune = T.make(spec, random), what = lesson.id + " " + JSON.stringify(tune);
        assert.strictEqual(tune.pitches.length, R.notes(tune.bars).length, "a pitch for each note: " + what);
        tune.pitches.forEach(function (p) { assert.ok(lesson.hand.indexOf(p) >= 0, "in the hand: " + what); });
        assert.ok(["C", "E", "G"].indexOf(tune.pitches[0].charAt(0)) >= 0, "starts on C, E or G: " + what);
        assert.strictEqual(tune.pitches[tune.pitches.length - 1], lesson.hand[0], "ends on C: " + what);
        for (var i = 1; i < tune.pitches.length; i++) {
          assert.ok(Math.abs(M.diatonic(tune.pitches[i]) - M.diatonic(tune.pitches[i - 1])) <= 2, "a step or a skip: " + what);
        }
        assert.strictEqual(tune.bars.length, spec.bars, what);
        tune.bars.forEach(function (bar) {
          assert.strictEqual(R.barBeats(bar), 4, what);
          assert.ok(bar.some(function (code) { return !R.symbol(code).rest; }), "a note in every bar: " + what);
        });
        T.notes(tune).forEach(function (n) {
          assert.ok(n.midi >= lesson.range.low && n.midi <= lesson.range.high, "on the piano: " + what);
          assert.ok(n.midi - lesson.range.base >= 0 && n.midi - lesson.range.base <= 7, "the first letter keys play it: " + what);
        });
      }
    });
    assert.ok(L.find(lesson.next) || lesson.next === "keys-1", lesson.id + "'s next lesson exists");
  });
});

test("Playing: treble and bass go side by side, and every Learn tune is whole bars with a pitch for each note", function () {
  [1, 2, 3, 4, "r"].forEach(function (n) {
    var tr = L.find("play-t" + n), ba = L.find("play-b" + n);
    assert.ok(tr && ba, "play-t" + n + " and play-b" + n);
    assert.strictEqual(tr.learn.length, ba.learn.length, "Learn pages: " + n);
    assert.deepStrictEqual(tr.check, ba.check);
    assert.strictEqual(tr.tunes.length, ba.tunes.length);
    [tr, ba].forEach(function (lesson) {
      lesson.learn.forEach(function (pg) {
        var tune = pg.example && pg.example.tune;
        if (!tune) return;
        tune.bars.forEach(function (bar) { assert.strictEqual(R.barBeats(bar), 4, lesson.id); });
        assert.strictEqual(tune.pitches.length, R.notes(tune.bars).length, lesson.id);
        tune.pitches.forEach(function (p) { assert.ok(lesson.hand.indexOf(p) >= 0, lesson.id + " " + p); });
      });
    });
  });
  assert.strictEqual(L.find("treble-r").next, "play-t1");
  assert.strictEqual(L.find("bass-r").next, "play-b1");
});

test("Playing: a tune's ABC has its clef, its pitches, and its rests", function () {
  var tune = { bars: [["q", "q", "h"], ["rq", "q", "rh"]], meter: "4/4", pitches: ["C4", "D4", "E4", "G4"] };
  assert.strictEqual(T.toAbc(tune, "treble"), "X:1\nM:4/4\nL:1/8\n%%stretchlast 1\n%%staffsep 14\nK:C clef=treble\nC2 D2 E4 | z2 G2 z4 |]\n");
  var bass = { bars: [["w"]], meter: "4/4", pitches: ["C3"] };
  assert.ok(T.toAbc(bass, "bass").indexOf("clef=bass\nC,8 |]") > 0);
  assert.deepStrictEqual(T.notes(tune).map(function (n) { return [n.at, n.beats, n.midi]; }), [[0, 1, 60], [1, 1, 62], [2, 2, 64], [5, 1, 67]]);
});

test("Playing: judging keys played in time", function () {
  var notes = [{ at: 1000, end: 1500, midi: 60 }, { at: 1500, end: 2000, midi: 62 }, { at: 2000, end: 3000, midi: 64, hold: true, holdUntil: 2350 }];
  function press(midi, down, up) { return { midi: midi, down: down, up: up }; }
  var all = T.judge(notes, [press(60, 1010, 1300), press(62, 1490, 1800), press(64, 2020, 2900)], 0);
  assert.deepStrictEqual(all.results, ["ok", "ok", "ok"]);
  assert.strictEqual(all.score, 1);
  // The wrong key on time is "wrong", not a miss; a key let go too soon is "short"; a key nowhere near is extra.
  var some = T.judge(notes, [press(64, 1010, 1300), press(62, 1490, 1800), press(64, 2020, 2100), press(67, 2600, 2700)], 0);
  assert.deepStrictEqual(some.results, ["wrong", "ok", "short"]);
  assert.strictEqual(some.wrong, 1);
  assert.strictEqual(some.extra, 1);
  assert.strictEqual(some.score, 0);
  // The right key a little late, after the device's delay is taken off, is on time.
  assert.deepStrictEqual(T.judge(notes, [press(60, 1100, 1300), press(62, 1600, 1800), press(64, 2100, 2900)], 100).results, ["ok", "ok", "ok"]);
});


// ---- Key signatures

test("keys: each one's sharps or flats, in their order, and its scale's whole and half steps", function () {
  assert.deepStrictEqual(M.keyAlters("D"), { F: 1, C: 1 });
  assert.deepStrictEqual(M.keyAlters("Eb"), { B: -1, E: -1, A: -1 });
  assert.deepStrictEqual(M.keyAlters("C"), {});
  assert.deepStrictEqual(Object.keys(M.keyAlters("C#")), ["F", "C", "G", "D", "A", "E", "B"]);
  assert.deepStrictEqual(Object.keys(M.keyAlters("Cb")), ["B", "E", "A", "D", "G", "C", "F"]);
  Object.keys(M.KEY_SIGNS).forEach(function (key) {
    var sc = M.scale(key, 4), steps = [];
    for (var i = 1; i < 8; i++) steps.push(M.midi(sc[i]) - M.midi(sc[i - 1]));
    assert.deepStrictEqual(steps, [2, 2, 1, 2, 2, 2, 1], key + " major: whole, whole, half, whole, whole, whole, half");
    assert.strictEqual(sc.slice(0, 7).map(function (n) { return n.charAt(0); }).sort().join(""), "ABCDEFG", key + ": each letter once");
    assert.strictEqual(sc[0].replace(/\d/, ""), key, key + " starts on its key note");
  });
  assert.strictEqual(M.midi(M.scale("Cb", 4)[0]), 59, "C♭4 is the key for B3");
  assert.strictEqual(M.midi(M.scale("C#", 4)[6]), 72, "B♯4 is the key for C5");
});

test("notes as the staff writes them: the key signature, signs to the end of the bar, naturals, and bar lines", function () {
  assert.deepStrictEqual(M.spell(["F#4", "G4", "F#4", "|", "F#4", "F4"], "C"), ["^F", "G", "F", "|", "^F", "=F"]);
  assert.deepStrictEqual(M.spell(["F#4", "F#5", "F4", "F#4"], "G"), ["F", "f", "=F", "^F"], "the key's F♯ needs no sign, F♮ does");
  assert.deepStrictEqual(M.spell(["Bb4", "B4", "|", "Bb4"], "F"), ["B", "=B", "|", "B"]);
  assert.deepStrictEqual(M.spell(["F#4", "F#5"], "C"), ["^F", "^f"], "a sign is for its own octave only");
  assert.deepStrictEqual(M.spell(["E#4", "Cb5"], "C"), ["^E", "_c"]);
  var tune = { bars: [["q", "q", "h"], ["q", "q", "h"]], pitches: ["G4", "F#4", "E4", "F#4", "F4", "G4"], meter: "4/4" };
  var abc = T.toAbc(tune, "treble", "G");
  assert.ok(abc.indexOf("K:G clef=treble") >= 0, abc);
  assert.ok(abc.indexOf("G2 F2 E4 | F2 =F2 G4 |]") >= 0, abc);
});

test("key lessons: two sections of 7 keys, a review after the 4th, keys 5 to 7 optional, and every key's turns", function () {
  ["sharps", "flats"].forEach(function (section) {
    var ids = L.LESSONS.filter(function (l) { return l.id.indexOf(section + "-") === 0; }).map(function (l) { return l.id; });
    assert.deepStrictEqual(ids, [1, 2, 3, 4, "r", 5, 6, 7].map(function (n) { return section + "-" + n; }));
    [1, 2, 3, 4, 5, 6, 7].forEach(function (n) {
      var l = L.find(section + "-" + n), signs = M.KEY_SIGNS[l.keys[0]];
      assert.strictEqual(Math.abs(signs), n, l.id + ": " + n + " sharps or flats");
      assert.strictEqual(signs > 0, section === "sharps", l.id);
      assert.strictEqual(!!l.optional, n > 4, l.id + " optional?");
      assert.ok(!l.review && l.learn.length >= 2, l.id);
      assert.ok(l.learn.some(function (p) { return p.example && p.example.circle; }), l.id + ": the circle of fifths");
    });
    assert.ok(L.find(section + "-1").learn[0].example.signature, section + "-1 starts with what a key signature is");
    assert.deepStrictEqual(L.find(section + "-r").keys.length, 4);
  });
});

test("key lessons in each clef: every question right, every note on the piano, tunes in the hand ending on the key note", function () {
  var random = R.seeded(3);
  L.LESSONS.filter(function (l) { return l.kind === "key"; }).forEach(function (base) {
    ["treble", "bass"].forEach(function (clefName) {
      var lesson = L.forClef(base, clefName), what0 = lesson.id + " (" + clefName + ")";
      function onPiano(m) { return m >= lesson.range.low && m <= lesson.range.high; }
      var ctx = { clef: clefName, pool: lesson.notes, staff: L.STAFF[clefName], keys: lesson.keys, ladder: lesson.ladder };
      lesson.questions.forEach(function (kind) {
        Q.wants(kind, lesson.names, ctx).forEach(function (want) {
          for (var k = 0; k < 10; k++) {
            var q = Q.make(kind, want, random, lesson.names, ctx), what = what0 + " " + JSON.stringify(q);
            assert.ok(lesson.keys.indexOf(q.key) >= 0, what);
            if (kind === "keyname") {
              assert.strictEqual(q.options.length, 3, what);
              assert.ok(q.options.indexOf(q.key) >= 0 && q.answer === q.key, what);
              q.options.forEach(function (o) { assert.ok(lesson.ladder.indexOf(o) >= 0, "another key from the section: " + what); });
            } else {
              var note = M.parse(q.notes[0]);
              assert.ok(L.STAFF[clefName].indexOf(note.step + note.octave) >= 0, "on the staff: " + what);
              assert.strictEqual(note.alter, M.keyAlters(q.key)[note.step] || 0, "as the key has it: " + what);
              assert.ok(/^[A-Ga-g]/.test(M.spell(q.notes, q.key)[0]), "no sign of its own: " + what);
              assert.ok(onPiano(q.example[0]) && q.answer.ok(q.example) && !q.answer.ok([q.example[0] + 1]), what);
            }
          }
        });
      });
      lesson.keys.forEach(function (key) {
        var sc = L.keyScale(key, clefName);
        sc.forEach(function (n) { assert.ok(onPiano(M.midi(n)), what0 + " " + key + ": " + n + " on the piano"); });
        var hand = sc.slice(3);
        lesson.tunes.filter(function (s) { return !s.scale; }).forEach(function (spec) {
          var handSpec = { notes: hand };
          Object.keys(spec).forEach(function (k) { if (k !== "notes") handSpec[k] = spec[k]; });
          for (var k = 0; k < 20; k++) {
            var tune = T.make(handSpec, random);
            tune.pitches.forEach(function (n) { assert.ok(hand.indexOf(n) >= 0, what0 + " in the hand: " + n); });
            assert.strictEqual(tune.pitches[tune.pitches.length - 1], sc[7], what0 + ": ends on the key note");
          }
        });
        assert.ok(hand.some(function (n) { return /[#b]/.test(n); }) || key === "C", what0 + ": the hand has the key's sharp or flat");
      });
      lesson.learn.forEach(function (page) {
        (page.example && page.example.notes || []).forEach(function (n) { assert.ok(onPiano(M.midi(n)), what0 + ": " + n); });
      });
      assert.strictEqual(lesson.range.base % 12, 0, what0);
    });
  });
});

test("the menu: every lesson a package in its card and section, a review the whole row, keys 5 to 7 optional", function () {
  var game = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "..", "edugame.json"), "utf8"));
  assert.strictEqual(game.pages.menu.numbers, "heading");
  var byId = {};
  game.packages.forEach(function (p) { byId[p.id] = p; });
  assert.deepStrictEqual(game.packages.map(function (p) { return p.id; }), L.LESSONS.map(function (l) { return l.id; }));
  L.LESSONS.forEach(function (l) {
    var menu = byId[l.id].config.menu;
    assert.strictEqual(byId[l.id].config.lesson, l.id);
    assert.strictEqual(!!menu.review, !!l.review, l.id);
    assert.strictEqual(!!menu.optional, !!l.optional, l.id);
    assert.ok(game.scoring.boards.names[l.id], l.id + "'s scoreboard");
    if (["clefs", "playing", "keys"].indexOf(menu.group) >= 0) assert.ok(menu.heading, l.id + ": a section");
  });
});

// ---- Time signatures

test("time signatures: where the metronome clicks, and what the count says", function () {
  function at(m, every) { return R.clicks(m, every).map(function (c) { return c.at + (c.strong ? "!" : c.accent ? ">" : ""); }).join(" "); }
  assert.strictEqual(at("4/4"), "0! 1 2 3");
  assert.strictEqual(at("C"), "0! 1 2 3", "common time is 4/4");
  assert.strictEqual(at("2/4"), "0! 1");
  assert.strictEqual(at("C|"), "0! 2", "cut time clicks on the half notes");
  assert.strictEqual(at("2/2"), "0! 2");
  assert.strictEqual(at("6/8"), "0! 1.5", "6/8 felt in two: on the dotted quarter notes");
  assert.strictEqual(at("6/8", 0.5), "0! 0.5 1 1.5 2 2.5", "or on every eighth note, to start with");
  assert.strictEqual(at("5/4"), "0! 1 2 3> 4", "5/4 as 3 + 2: beat 4 accented");
  assert.deepStrictEqual([0, 0.5, 1, 1.5, 2].map(function (q) { return R.countAt("4/4", q, true); }), ["1", "+", "2", "+", "3"]);
  assert.deepStrictEqual([0, 1, 2, 3].map(function (q) { return R.countAt("C|", q, true); }), ["1", "+", "2", "+"], "cut time: 1 + 2 +");
  assert.deepStrictEqual([0, 0.5, 1, 1.5, 2, 2.5].map(function (q) { return R.countAt("6/8", q, false); }), ["1", "2", "3", "4", "5", "6"]);
  assert.throws(function () { R.meter("7/8"); });
});

test("6/8 beams its eighth notes in threes; 4/4 in twos; ABC writes C and C| as signs", function () {
  assert.ok(R.toAbc([["e", "e", "e", "e", "e", "e"]], "6/8").indexOf("BBB BBB |]") >= 0);
  assert.ok(R.toAbc([["q", "e", "dq"]], "6/8").indexOf("B2B B3 |]") >= 0);
  assert.ok(R.toAbc([["e", "e", "e", "e", "h"]], "4/4").indexOf("BB BB B4 |]") >= 0);
  assert.ok(R.toAbc([["h", "h"]], "C|").indexOf("M:C|") >= 0);
  assert.ok(R.toAbc([["h", "h"]], "4/4", { hideMeter: true }).indexOf("M:none") >= 0);
});

test("time signature lessons: bars that fit, 5/4's long notes inside their group, and what each lesson teaches", function () {
  var random = R.seeded(11);
  for (var k = 0; k < 200; k++) {
    var bar = R.makeBar(["q", "h", "dh", "ee", "rq"], 5, random, "5/4"), at = 0;
    bar.forEach(function (code) {
      var b = R.symbol(code).beats;
      if (b >= 2) assert.ok((at + b <= 3) || at >= 3, "inside 3 + 2: " + bar.join(" "));
      at += b;
    });
  }
  var time = L.LESSONS.filter(function (l) { return /^time-/.test(l.id); });
  assert.deepStrictEqual(time.map(function (l) { return l.id; }), ["time-1", "time-2", "time-3", "time-r", "time-4"]);
  assert.ok(L.find("time-4").optional && L.find("time-r").review);
  var meters = [];
  time.forEach(function (l) {
    (Array.isArray(l.rhythm) ? l.rhythm : [l.rhythm]).forEach(function (sp) {
      if (meters.indexOf(sp.meter) < 0) meters.push(sp.meter);
      assert.strictEqual(sp.beats, R.meter(sp.meter).bar, l.id + ": " + sp.meter);
    });
    (l.meters || []).forEach(function (m) { R.meter(m); });
  });
  ["2/4", "C|", "2/2", "6/8", "5/4"].forEach(function (m) { assert.ok(meters.indexOf(m) >= 0, m + " is taught"); });
  assert.ok(L.find("time-2").learn.some(function (p) { return p.example && p.example.meter === "C"; }), "C, common time");
});

test("a lesson that asks how many beats a bar adds up to has a rhythm that can make those bars (not only 6/8)", function () {
  var random = R.seeded(13);
  L.LESSONS.filter(function (l) { return l.questions && l.questions.indexOf("bar") >= 0; }).forEach(function (l) {
    var fit = (Array.isArray(l.rhythm) ? l.rhythm : [l.rhythm]).filter(function (sp) { return R.meter(sp.meter).count !== 0.5; });
    assert.ok(fit.length, l.id);
    fit.forEach(function (sp) {
      var unit = R.meter(sp.meter).count, n = sp.beats / unit;
      var groups = sp.groups.filter(function (g) { return R.GROUPS[g].length === 1 || g === "ee"; });
      [-1, 0, 1].forEach(function (off) {
        for (var k = 0; k < 10; k++) assert.strictEqual(R.barBeats(R.makeBar(groups, (n + off) * unit, random)), (n + off) * unit, l.id);
      });
    });
  });
});

console.log(passed + " tests passed.");
