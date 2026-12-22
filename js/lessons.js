/* Flame Music's lessons. Each is a package of its own (edugame.json "packages"), so its own zip, Kolibri resource and
   scoreboard; the package's config names the lesson ({"lesson": "rhythm-3"}). DESIGN.md has the whole plan.

   A lesson:
     id         its scoreboard: never change it after a release
     name       the word for its title
     next       the lesson that follows it in its path (named on the result screen)
     learn      its Learn pages: [{text: word, example: {bars, meter, bpm}}]. A page's text is a word in
                lang/*.json; **bold** works. An example is drawn and can be played ("Listen").
     rhythm     what its rhythms are made of: {groups, must, beats (in a bar), meter, bpm, tie}
     hold       letting go of a long note (2 beats or more) too soon counts
     counting   what the counting shows as it plays: "beats" (1 2 3 4) or "halves" (1 and 2 and)
     questions  the kinds of question (Your turn and Check), besides tapping: "bar" (how many beats in this bar),
                "value" (how many beats does this note or rest last)
     (Try has no count: one rhythm at a time, as many as the learner likes. The questions are practised on the
     Learn pages: see TURNS below. A review has no Learn pages: it goes straight to its check.)
     check      how many questions and rhythms to tap Check has */
(function (root) {
  "use strict";

  var FOUR = { beats: 4, meter: "4/4" }, THREE = { beats: 3, meter: "3/4" };
  // A rhythm's beats are quarter notes, however the time signature counts (js/rhythm.js's METERS): a bar of cut
  // time is 4, of 6/8 is 3. bpm counts the time signature's beat: a half note in cut time, a dotted quarter in 6/8.
  var TWO = { beats: 2, meter: "2/4" }, CUT = { beats: 4, meter: "C|" }, TWO_TWO = { beats: 4, meter: "2/2" },
    SIX_EIGHT = { beats: 3, meter: "6/8", counting: "beats" }, FIVE = { beats: 5, meter: "5/4" };
  function Mus() { return root.FlameMusic || (typeof require === "function" ? require("./music.js") : null); }
  function spec(base, more) {
    var out = {};
    [base, more].forEach(function (o) { Object.keys(o).forEach(function (k) { out[k] = o[k]; }); });
    return out;
  }

  var LESSONS = [
    { id: "rhythm-1", name: "lesson.rhythm-1", next: "rhythm-2", counting: "beats", questions: [],
      check: { questions: 0, taps: 4 },
      rhythm: spec(FOUR, { groups: ["q"], bpm: 80, tempos: [70, 80, 90, 100, 76] }),
      learn: [
        { text: "learn.rhythm-1.1", example: { bars: [["q", "q", "q", "q"], ["q", "q", "q", "q"]], meter: "4/4", bpm: 80, clicksOnly: true } },
        { text: "learn.rhythm-1.2" },
        { text: "learn.tapping" }
      ] },
    { id: "rhythm-2", name: "lesson.rhythm-2", next: "rhythm-3", counting: "beats", questions: ["bar"],
      check: { questions: 2, taps: 3 },
      rhythm: spec(FOUR, { groups: ["q"], bpm: 80 }),
      learn: [
        { text: "learn.rhythm-2.1", example: { bars: [["q", "q", "q", "q"]], meter: "4/4", bpm: 80 } },
        { text: "learn.rhythm-2.2", example: { bars: [["q", "q", "q", "q"], ["q", "q", "q", "q"]], meter: "4/4", bpm: 80 } },
        { text: "learn.rhythm-2.3" }
      ] },
    { id: "rhythm-3", name: "lesson.rhythm-3", next: "rhythm-4", counting: "beats", hold: true, questions: ["value", "bar"],
      check: { questions: 2, taps: 3 },
      rhythm: spec(FOUR, { groups: ["q", "h"], must: ["h"], bpm: 80 }),
      learn: [
        { text: "learn.rhythm-3.1", example: { bars: [["h", "h"]], meter: "4/4", bpm: 80 } },
        { text: "learn.rhythm-3.2", example: { bars: [["q", "q", "h"], ["h", "q", "q"]], meter: "4/4", bpm: 80 } },
        { text: "learn.holding" }
      ] },
    { id: "rhythm-4", name: "lesson.rhythm-4", next: "rhythm-5", counting: "beats", hold: true, questions: ["value", "bar"],
      check: { questions: 2, taps: 3 },
      rhythm: spec(FOUR, { groups: ["q", "h", "w"], must: ["w"], bpm: 80 }),
      learn: [
        { text: "learn.rhythm-4.1", example: { bars: [["w"], ["h", "h"]], meter: "4/4", bpm: 80 } },
        { text: "learn.rhythm-4.2", example: { bars: [["h", "q", "q"], ["w"]], meter: "4/4", bpm: 80 } }
      ] },
    { id: "rhythm-5", name: "lesson.rhythm-5", next: "rhythm-6", counting: "beats", hold: true, questions: ["value", "bar"],
      check: { questions: 2, taps: 3 },
      rhythm: spec(FOUR, { groups: ["q", "h", "rq", "rh", "rw"], must: ["rq", "rh"], bpm: 80 }),
      learn: [
        { text: "learn.rhythm-5.1", example: { bars: [["q", "rq", "q", "rq"], ["q", "q", "rh"]], meter: "4/4", bpm: 80 } },
        { text: "learn.rhythm-5.2", example: { bars: [["h", "q", "q"], ["rw"]], meter: "4/4", bpm: 80 } }
      ] },
    { id: "rhythm-6", name: "lesson.rhythm-6", next: "rhythm-7", counting: "halves", hold: true, questions: ["value", "bar"],
      check: { questions: 2, taps: 3 },
      rhythm: spec(FOUR, { groups: ["q", "ee", "h", "rq"], must: ["ee"], bpm: 66 }),
      learn: [
        { text: "learn.rhythm-6.1", example: { bars: [["e", "e", "e", "e", "e", "e", "e", "e"]], meter: "4/4", bpm: 66 } },
        { text: "learn.rhythm-6.2", example: { bars: [["q", "e", "e", "q", "e", "e"], ["e", "e", "q", "h"]], meter: "4/4", bpm: 66 } }
      ] },
    { id: "rhythm-7", name: "lesson.rhythm-7", next: "rhythm-8", counting: "halves", hold: true, questions: ["value", "bar"],
      check: { questions: 2, taps: 3 },
      rhythm: spec(THREE, { groups: ["q", "h", "dh", "ee", "rq"], must: ["dh", "h"], bpm: 80 }),
      learn: [
        { text: "learn.rhythm-7.1", example: { bars: [["q", "q", "q"], ["q", "q", "q"]], meter: "3/4", bpm: 80 } },
        { text: "learn.rhythm-7.2", example: { bars: [["dh"], ["h", "q"]], meter: "3/4", bpm: 80 } }
      ] },
    { id: "rhythm-8", name: "lesson.rhythm-8", next: "rhythm-r", counting: "halves", hold: true, questions: ["value", "bar"],
      check: { questions: 2, taps: 3 },
      rhythm: spec(FOUR, { groups: ["q", "h", "ee", "dqe"], must: ["dqe"], tie: true, bpm: 66 }),
      learn: [
        { text: "learn.rhythm-8.1", example: { bars: [["dq", "e", "q", "q"], ["dq", "e", "h"]], meter: "4/4", bpm: 66 } },
        { text: "learn.rhythm-8.2", example: { bars: [["q", "q", "h-"], ["h", "q", "q"]], meter: "4/4", bpm: 66 } }
      ] },
    { id: "rhythm-r", name: "lesson.rhythm-r", next: "pitch-1", counting: "halves", hold: true, review: true, questions: ["value", "bar"],
      check: { questions: 4, taps: 6 },
      rhythm: [
        spec(FOUR, { groups: ["q", "h", "w", "rq", "rh"], bpm: 80 }),
        spec(FOUR, { groups: ["q", "ee", "h", "rq"], must: ["ee"], bpm: 66 }),
        spec(THREE, { groups: ["q", "h", "dh", "ee", "rq"], bpm: 80 }),
        spec(FOUR, { groups: ["q", "h", "ee", "dqe"], must: ["dqe"], tie: true, bpm: 66 })
      ],
      learn: [] }
  ];

  // ---- The staff and the keyboard: no clef yet. A Learn example here is {staff: [positions], labels, piano,
  // mirror (keys played show on the staff), play (Show me plays the staff's notes in turn), show (Show me lights
  // these groups of keys in turn)}. "notes" lessons ask questions from js/staffq.js; piano: the piano shows in
  // Try and Check. names: the note names taught so far; newNames: the ones this lesson asks most about.
  function notes(id, name, next, questions, learn, more) {
    var lesson = { id: id, name: name, next: next, kind: "notes", questions: questions, learn: learn,
      check: { questions: 6 }, piano: true, names: [], newNames: [] };
    Object.keys(more || {}).forEach(function (k) { lesson[k] = more[k]; });
    return lesson;
  }
  var CDE = ["C", "D", "E"], ALL = ["C", "D", "E", "F", "G", "A", "B"];
  LESSONS.push(
    notes("pitch-1", "lesson.pitch-1", "pitch-2", ["linespace", "whichline"], [
      { text: "learn.pitch-1.1", example: { staff: [0, 2, 4, 6, 8], labels: ["1", "2", "3", "4", "5"] } },
      { text: "learn.pitch-1.2", example: { staff: [1, 3, 5, 7], labels: ["1", "2", "3", "4"] } },
      { text: "learn.pitch-1.3", example: { staff: [2, 5], labels: ["learn.on_line", "learn.in_space"] } },
      { text: "learn.mirror", example: { staff: [], piano: true, mirror: true } }
    ], { piano: false }),
    notes("pitch-2", "lesson.pitch-2", "pitch-3", ["higher", "direction"], [
      { text: "learn.pitch-2.1", example: { staff: [0, 2, 4, 6, 8], play: true, piano: true } },
      { text: "learn.pitch-2.2", example: { staff: [8, 6, 4, 2, 0], play: true, piano: true } },
      { text: "learn.pitch-2.3", example: { staff: [], piano: true, mirror: true } }
    ]),
    notes("pitch-3", "lesson.pitch-3", "pitch-4", ["stepskip", "playstep"], [
      { text: "learn.pitch-3.1", example: { staff: [0, 1, 2, 3, 4], play: true, piano: true } },
      { text: "learn.pitch-3.2", example: { staff: [0, 2, 4, 6, 8], play: true, piano: true } },
      { text: "learn.pitch-3.3", example: { staff: [2, 3, 2, 4], play: true, piano: true } }
    ]),
    notes("pitch-4", "lesson.pitch-4", "pitch-5", ["group", "whichgroup"], [
      { text: "learn.pitch-4.1", example: { piano: true, show: [[61, 63], [66, 68, 70], [73, 75]] } },
      { text: "learn.pitch-4.2", example: { piano: true, mirror: false } }
    ]),
    notes("pitch-5", "lesson.pitch-5", "pitch-6", ["findname", "namekey", "middlec"], [
      { text: "learn.pitch-5.1", example: { piano: true, show: [[60], [72]] } },
      { text: "learn.pitch-5.2", example: { piano: true, show: [[60]] } },
      { text: "learn.pitch-5.3", example: { piano: true, show: [[60], [62], [64], [72], [74], [76]] } }
    ], { names: CDE, newNames: CDE }),
    notes("pitch-6", "lesson.pitch-6", "pitch-7", ["findname", "namekey"], [
      { text: "learn.pitch-6.1", example: { piano: true, show: [[65], [67], [69], [71]] } },
      { text: "learn.pitch-6.2", example: { piano: true, show: [[60], [62], [64], [65], [67], [69], [71], [72]] } }
    ], { names: ALL, newNames: ["F", "G", "A", "B", "F", "G", "A", "B", "C", "D", "E"] }),
    notes("pitch-7", "lesson.pitch-7", "pitch-8", ["halfwhole", "playhalf"], [
      { text: "learn.pitch-7.1", example: { piano: true, show: [[60, 61], [61, 62], [64, 65]] } },
      { text: "learn.pitch-7.2", example: { piano: true, show: [[60, 62], [62, 64], [65, 67]] } },
      { text: "learn.pitch-7.3", example: { piano: true, show: [[64, 65], [71, 72]] } },
      { text: "learn.pitch-7.4", example: { staff: [-1, 0, 1], play: true, piano: true } }
    ], { names: ALL }),
    // Sharps, flats and naturals: on the keyboard only, since a note on a staff with no clef has no name. Reading
    // them on a staff, and how long a sign lasts, come with a clef (the keys unit).
    notes("pitch-8", "lesson.pitch-8", "pitch-r", ["playacc", "nameblack"], [
      { text: "learn.pitch-8.1", example: { piano: true, show: [[65, 66], [60, 61]] } },
      { text: "learn.pitch-8.2", example: { piano: true, show: [[71, 70], [64, 63]] } },
      { text: "learn.pitch-8.3", example: { piano: true, show: [[65, 66, 67], [60, 61, 62]] } },
      { text: "learn.pitch-8.4", example: { piano: true, show: [[66], [65]] } },
      { text: "learn.paths" }
    ], { names: ALL }),
    notes("pitch-r", "lesson.pitch-r", "treble-1", ["linespace", "whichline", "higher", "stepskip", "playstep",
      "whichgroup", "findname", "namekey", "halfwhole", "playhalf", "playacc", "nameblack"], [], {
      review: true, check: { questions: 12 }, names: ALL, newNames: ALL })
  );

  // ---- The treble clef and the bass clef: two paths side by side, each lesson's purpose and pace the same as its
  // partner's. "notes" lessons with a clef: notes are named ("G4"). notes: every note taught so far on this staff
  // (staffhalf's pairs come from them); asks: the notes the lesson asks most about; range: the piano's keys, and
  // where the letter keys start. A Learn example: {notes, labels, play, piano, mirror} on the lesson's clef.
  function clef(id, name, next, clefName, notesTaught, asks, questions, range, learn, more) {
    return notes(id, name, next, questions, learn, (function () {
      var o = { clef: clefName, notes: notesTaught, asks: asks, names: ALL, range: range };
      Object.keys(more || {}).forEach(function (k) { o[k] = more[k]; });
      return o;
    })());
  }
  function span(from, to) {          // the white keys' notes from one to another, "C4" to "C5"
    var steps = ["C", "D", "E", "F", "G", "A", "B"], out = [];
    var d = steps.indexOf(from[0]) + 7 * Number(from.slice(1)), end = steps.indexOf(to[0]) + 7 * Number(to.slice(1));
    for (; d <= end; d++) out.push(steps[d % 7] + Math.floor(d / 7));
    return out;
  }
  var STEPS_LABELS = ["", "1", "1", "½", "1", "1", "1", "½"];   // whole steps (1) and half steps (½) of a major scale
  var T_RANGE = { low: 60, high: 77, base: 60 }, T_WIDE = { low: 57, high: 84, base: 60 };
  var B_RANGE = { low: 48, high: 65, base: 48 }, B_WIDE = { low: 40, high: 64, base: 48 };
  var T = "treble", B = "bass", READ = ["readname", "readplay"], READ_HALF = ["readname", "readplay", "staffhalf"];
  LESSONS.push(
    // New notes in lessons 1 to 4: two each (G and middle C; D and E; F and A; B and C)
    clef("treble-1", "lesson.treble-1", "treble-2", T, ["C4", "G4"], ["G4", "C4"], ["findnote", "readplay", "readname"], T_RANGE, [
      { text: "learn.treble-1.1", example: { notes: ["G4"], play: true, piano: true } },
      { text: "learn.treble-1.2", example: { notes: ["E4", "G4", "B4"], labels: ["", "note.G", ""], play: true, piano: true } },
      { text: "learn.treble-2.1", example: { notes: ["C4", "G4"], labels: ["note.C", "note.G"], play: true, piano: true } },
      { text: "learn.mirror_clef", example: { notes: [], piano: true, mirror: true } }
    ]),
    clef("treble-2", "lesson.treble-2", "treble-3", T, span("C4", "E4").concat(["G4"]), ["D4", "E4"], READ, T_RANGE, [
      { text: "learn.treble-2.2", example: { notes: ["C4", "D4", "E4"], labels: ["note.C", "note.D", "note.E"], play: true, piano: true } }
    ]),
    clef("treble-3", "lesson.treble-3", "treble-4", T, span("C4", "A4"), ["F4", "A4"], READ_HALF, T_RANGE, [
      { text: "learn.treble-3.1", example: { notes: ["E4", "F4"], labels: ["note.E", "note.F"], play: true, piano: true } },
      { text: "learn.treble-3.2", example: { notes: ["F4", "G4", "A4"], labels: ["note.F", "note.G", "note.A"], play: true, piano: true } }
    ]),
    clef("treble-4", "lesson.treble-4", "treble-5", T, span("C4", "C5"), ["B4", "C5"], READ_HALF, T_RANGE, [
      { text: "learn.treble-4.1", example: { notes: ["A4", "B4", "C5"], labels: ["note.A", "note.B", "note.C"], play: true, piano: true } },
      { text: "learn.treble-4.2", example: { notes: ["B4", "C5"], labels: ["note.B", "note.C"], play: true, piano: true } }
    ]),
    clef("treble-5", "lesson.treble-5", "treble-6", T, span("C4", "C5"), span("C4", "C5"), ["readplay", "staffhalf", "readname"], T_RANGE, [
      { text: "learn.treble-5.1", example: { notes: span("C4", "C5"), play: true, piano: true } },
      { text: "learn.scale_steps", example: { notes: span("C4", "C5"), labels: STEPS_LABELS, play: true, piano: true } }
    ]),
    clef("treble-6", "lesson.treble-6", "treble-7", T, span("C4", "F5"), ["D5", "E5", "F5"], READ_HALF, T_RANGE, [
      { text: "learn.treble-6.1", example: { notes: ["C5", "D5", "E5", "F5"], labels: ["note.C", "note.D", "note.E", "note.F"], play: true, piano: true } },
      { text: "learn.treble-6.2", example: { notes: ["E4", "G4", "B4", "D5", "F5", "F4", "A4", "C5", "E5"], play: true, piano: true } }
    ]),
    clef("treble-7", "lesson.treble-7", "treble-8", T, span("A3", "C6"), ["A3", "B3", "C4", "G5", "A5", "B5", "C6"], READ, T_WIDE, [
      { text: "learn.treble-7.1", example: { notes: ["C4", "B3", "A3"], labels: ["note.C", "note.B", "note.A"], play: true, piano: true } },
      { text: "learn.treble-7.2", example: { notes: ["F5", "G5", "A5", "B5", "C6"], labels: ["note.F", "note.G", "note.A", "note.B", "note.C"], play: true, piano: true } },
      { text: "learn.mirror_clef", example: { notes: [], piano: true, mirror: true } }
    ]),
    // Sharps, flats, and naturals on the staff: before the note, on its line or space; to the end of the bar
    clef("treble-8", "lesson.treble-8", "treble-r", T, span("C4", "C5"), ["C4"], ["readacc", "barrule"], T_RANGE, [
      { text: "learn.acc.1", example: { notes: ["F#4", "|", "Bb4", "|", "C#5"], play: true, piano: true } },
      { text: "learn.acc.2", example: { notes: ["F#4", "G4", "F#4", "|", "F4"], play: true, piano: true } },
      { text: "learn.acc.3", example: { notes: ["Bb4", "A4", "B4"], play: true, piano: true } }
    ]),
    clef("treble-r", "lesson.treble-r", "play-t1", T, span("A3", "C6"), span("A3", "C6"), ["readname", "readplay", "findnote", "staffhalf", "readacc", "barrule"], T_WIDE, [],
      { review: true, check: { questions: 12 } }),

    // New notes in lessons 1 to 4: two each (F and middle C; B and A; G and E; D and C)
    clef("bass-1", "lesson.bass-1", "bass-2", B, ["F3", "C4"], ["F3", "C4"], ["findnote", "readplay", "readname"], B_RANGE, [
      { text: "learn.bass-1.1", example: { notes: ["F3"], play: true, piano: true } },
      { text: "learn.bass-1.2", example: { notes: ["D3", "F3", "A3"], labels: ["", "note.F", ""], play: true, piano: true } },
      { text: "learn.bass-2.1", example: { notes: ["F3", "C4"], labels: ["note.F", "note.C"], play: true, piano: true } },
      { text: "learn.mirror_clef", example: { notes: [], piano: true, mirror: true } }
    ]),
    clef("bass-2", "lesson.bass-2", "bass-3", B, ["A3", "B3", "C4", "F3"], ["B3", "A3"], READ, B_RANGE, [
      { text: "learn.bass-2.2", example: { notes: ["C4", "B3", "A3"], labels: ["note.C", "note.B", "note.A"], play: true, piano: true } }
    ]),
    clef("bass-3", "lesson.bass-3", "bass-4", B, span("E3", "C4"), ["G3", "E3"], READ_HALF, B_RANGE, [
      { text: "learn.bass-3.1", example: { notes: ["A3", "G3"], labels: ["note.A", "note.G"], play: true, piano: true } },
      { text: "learn.bass-3.2", example: { notes: ["G3", "F3", "E3"], labels: ["note.G", "note.F", "note.E"], play: true, piano: true } }
    ]),
    clef("bass-4", "lesson.bass-4", "bass-5", B, span("C3", "C4"), ["D3", "C3"], READ_HALF, B_RANGE, [
      { text: "learn.bass-4.1", example: { notes: ["E3", "D3", "C3"], labels: ["note.E", "note.D", "note.C"], play: true, piano: true } },
      { text: "learn.bass-4.2", example: { notes: span("C3", "C4").reverse(), play: true, piano: true } }
    ]),
    clef("bass-5", "lesson.bass-5", "bass-6", B, span("C3", "C4"), span("C3", "C4"), ["readplay", "staffhalf", "readname"], B_RANGE, [
      { text: "learn.bass-5.1", example: { notes: span("C3", "C4"), play: true, piano: true } },
      { text: "learn.scale_steps", example: { notes: span("C3", "C4"), labels: STEPS_LABELS, play: true, piano: true } }
    ]),
    clef("bass-6", "lesson.bass-6", "bass-7", B, span("G2", "C4"), ["B2", "A2", "G2"], READ_HALF, B_WIDE, [
      { text: "learn.bass-6.1", example: { notes: ["C3", "B2", "A2", "G2"], labels: ["note.C", "note.B", "note.A", "note.G"], play: true, piano: true } },
      { text: "learn.bass-6.2", example: { notes: ["G2", "B2", "D3", "F3", "A3", "A2", "C3", "E3", "G3"], play: true, piano: true } }
    ]),
    clef("bass-7", "lesson.bass-7", "bass-8", B, span("E2", "E4"), ["F2", "E2", "G2", "C4", "D4", "E4"], READ, B_WIDE, [
      { text: "learn.bass-7.1", example: { notes: ["G2", "F2", "E2"], labels: ["note.G", "note.F", "note.E"], play: true, piano: true } },
      { text: "learn.bass-7.2", example: { notes: ["B3", "C4", "D4", "E4"], labels: ["note.B", "note.C", "note.D", "note.E"], play: true, piano: true } },
      { text: "learn.mirror_clef", example: { notes: [], piano: true, mirror: true } }
    ]),
    clef("bass-8", "lesson.bass-8", "bass-r", B, span("C3", "C4"), ["C3"], ["readacc", "barrule"], B_RANGE, [
      { text: "learn.acc.1", example: { notes: ["F#3", "|", "Bb3", "|", "C#3"], play: true, piano: true } },
      { text: "learn.acc.2", example: { notes: ["F#3", "G3", "F#3", "|", "F3"], play: true, piano: true } },
      { text: "learn.acc.3", example: { notes: ["Bb3", "A3", "B3"], play: true, piano: true } }
    ]),
    clef("bass-r", "lesson.bass-r", "play-b1", B, span("E2", "E4"), span("E2", "E4"), ["readname", "readplay", "findnote", "staffhalf", "readacc", "barrule"], B_WIDE, [],
      { review: true, check: { questions: 12 } })
  );

  // ---- Playing (in the learner's clef): tunes read from the staff and played on the piano, with one hand on five
  // white keys from C (thumb on middle C, right hand, for treble; little finger on the C below, left hand, for
  // bass), which the first five letter keys of the middle row play too. js/tune.js makes the tunes.
  //   kind   "play"
  //   tunes  what each tune of Try and Check is (taken in turn): {notes (the hand's five), groups, must, beats,
  //          meter, bars, bpm, timed (played with the metronome; untimed, the game waits for each right key),
  //          hold (long notes must be held)}
  //   learn  pages as the clef lessons'; an example with a tune ({tune: {bars, pitches, meter, bpm}}) can be
  //          shown note by note (Show me, untimed lessons) or played with its count-in (Listen)
  //   check  {tunes: how many} (Try: one tune at a time, as many as the learner likes)
  function octave(names, o) { return names.map(function (n) { return n.replace(/\d$/, String(o)); }); }
  function play(c, n, next, tunes, learn, more) {
    var clefName = c === "t" ? T : B, o = c === "t" ? 4 : 3;
    var lesson = { id: "play-" + c + n, name: "lesson.play-" + c + n, next: next, kind: "play", clef: clefName,
      piano: true, range: c === "t" ? T_RANGE : B_RANGE, names: ["C", "D", "E", "F", "G", "A", "B"],
      hand: octave(["C4", "D4", "E4", "F4", "G4"], o),
      tunes: tunes.map(function (x) { return spec(x, { notes: octave(["C4", "D4", "E4", "F4", "G4"], o) }); }),
      learn: learn.map(function (pg) {
        var ex = pg.example, out = { text: pg.text.replace("{clef}", clefName) };
        if (ex && ex.tune) out.example = { tune: spec(ex.tune, { pitches: octave(ex.tune.pitches, o) }), piano: true, play: ex.play };
        else if (ex && ex.notes) out.example = { notes: octave(ex.notes, o), labels: ex.labels, play: true, piano: true };
        return out;
      }),
      check: { tunes: 3 } };
    return more ? spec(lesson, more) : lesson;
  }
  var HAND = ["C4", "D4", "E4", "F4", "G4"], HAND_LABELS = ["note.C", "note.D", "note.E", "note.F", "note.G"];
  var READ_TUNE = spec(FOUR, { groups: ["q"], bars: 2, bpm: 72, timed: false });
  var TIME_TUNE = spec(READ_TUNE, { timed: true });
  var LONG_TUNE = spec(TIME_TUNE, { groups: ["q", "h", "w"], must: ["h", "w"], hold: true });
  // (A group listed more than once comes up more often: mostly notes, now and then a rest.)
  var WHOLE_TUNE = spec(LONG_TUNE, { groups: ["q", "q", "q", "q", "q", "h", "h", "rq", "rh"], must: ["rq", "rh"], bars: 8 });
  var REVIEW_TUNES = [READ_TUNE, TIME_TUNE, LONG_TUNE, spec(WHOLE_TUNE, { bars: 4 })];
  ["t", "b"].forEach(function (c) {
    var id = function (n) { return "play-" + c + n; };
    LESSONS.push(
      play(c, 1, id(2), [READ_TUNE], [
        { text: "learn.play-1.hand_{clef}", example: { notes: HAND, labels: HAND_LABELS } },
        { text: "learn.play-1.read", example: { play: true, tune: { bars: [["q", "q", "q", "q"], ["q", "q", "q", "q"]], meter: "4/4", bpm: 72,
          pitches: ["C4", "D4", "E4", "F4", "G4", "E4", "D4", "C4"] } } }
      ]),
      play(c, 2, id(3), [TIME_TUNE], [
        { text: "learn.play-2.1", example: { tune: { bars: [["q", "q", "q", "q"], ["q", "q", "q", "q"]], meter: "4/4", bpm: 72,
          pitches: ["C4", "E4", "D4", "F4", "E4", "D4", "D4", "C4"] } } },
        { text: "learn.play-2.2" }
      ]),
      play(c, 3, id(4), [LONG_TUNE], [
        { text: "learn.play-3.1", example: { tune: { bars: [["h", "q", "q"], ["w"]], meter: "4/4", bpm: 72,
          pitches: ["E4", "D4", "E4", "C4"] } } },
        { text: "learn.holding" }
      ]),
      play(c, 4, id("r"), [WHOLE_TUNE], [
        { text: "learn.play-4.1", example: { tune: { bars: [["q", "q", "q", "rq"], ["h", "rh"]], meter: "4/4", bpm: 72,
          pitches: ["C4", "E4", "D4", "C4"] } } },
        { text: "learn.play-4.2" }
      ], { check: { tunes: 2 } }),
      play(c, "r", "sharps-1", REVIEW_TUNES, [], { review: true, check: { tunes: 4 } })
    );
  });

  // Every note on each clef's staff, bottom line to top line: findnote's other notes come from these.
  var STAFF = { treble: span("E4", "F5"), bass: span("G2", "A3") };

  // ---- Key signatures: two sections, sharps and flats, in either order. Every learner takes them, in their own
  // clef: the learner chooses it (Options, or the first Learn page), so a key lesson has no clef of its own until
  // it opens (forClef below). Lessons 1 to 4 have a review; 5 to 7 are optional, after it.
  //   kind     "key"
  //   keys     the keys it asks about; ladder: its section's keys from C (other answers for "keyname")
  //   tunes    Practise and Check play these, taken in turn: the key's scale, up from its key note, and a short
  //            tune with the hand on the key's 4th to 8th notes (G major: C D E F♯ G), so it has the new sharp or
  //            flat and comes home to the key note at the top. Both are read at the learner's own pace.
  //   learn    a page's example names what to draw, worked out once the clef is known: {scale: key, labels},
  //            {signature: key, step: the note name to show on every line or space it has}, {circle: key}
  var SHARP_KEYS = ["G", "D", "A", "E", "B", "F#", "C#"], FLAT_KEYS = ["F", "Bb", "Eb", "Ab", "Db", "Gb", "Cb"];
  var KEY_SCALE = spec(FOUR, { scale: true, groups: ["q"], bars: 2, bpm: 72, timed: false });
  var KEY_TUNE = spec(FOUR, { groups: ["q", "q", "q", "h"], bars: 4, bpm: 72, timed: false, home: 4, starts: [1, 4] });
  var K_RANGE = { treble: { low: 57, high: 84, base: 60 }, bass: { low: 40, high: 64, base: 48 } };
  /** The octave a key's scale starts in: on the treble staff from the 4th octave (G4 to G5); on the bass staff
      from the 3rd for C, D, and E, and the 2nd for the others (G2 to G3), so it stays near the staff. */
  function keyOctave(key, clefName) {
    return clefName === "treble" ? 4 : "CDE".indexOf(key.charAt(0)) >= 0 ? 3 : 2;
  }
  function keyScale(key, clefName) { return Mus().scale(key, keyOctave(key, clefName)); }
  function key(section, n, keyName, learn) {
    var keys = section === "sharps" ? SHARP_KEYS : FLAT_KEYS;
    var id = section + "-" + n, nextId = n === 4 ? section + "-r" : n === 7 ? (section === "sharps" ? "flats-1" : "sharps-1") : section + "-" + (n + 1);
    return { id: id, name: "lesson." + id, next: nextId, kind: "key", keys: [keyName], ladder: ["C"].concat(keys),
      questions: ["keyname", "keyplay"], tunes: [KEY_SCALE, KEY_TUNE], piano: true, names: ALL, newNames: [],
      optional: n > 4, check: { questions: 6, tunes: 2 }, learn: learn };
  }
  function keyReview(section) {
    var keys = (section === "sharps" ? SHARP_KEYS : FLAT_KEYS).slice(0, 4);
    return { id: section + "-r", name: "lesson." + section + "-r", next: section === "sharps" ? "flats-1" : "sharps-1",
      kind: "key", keys: keys, ladder: ["C"].concat(section === "sharps" ? SHARP_KEYS : FLAT_KEYS).slice(0, 6),
      questions: ["keyname", "keyplay"], tunes: [KEY_SCALE, KEY_TUNE], piano: true, names: ALL, newNames: [],
      review: true, check: { questions: 8, tunes: 2 }, learn: [] };
  }
  var SCALE_STEPS = { labels: STEPS_LABELS };
  ["sharps", "flats"].forEach(function (section) {
    var keys = section === "sharps" ? SHARP_KEYS : FLAT_KEYS, w = "learn." + section;
    var list = keys.map(function (k, i) {
      var n = i + 1, learn = [];
      if (n === 1) learn.push({ text: w + "-1.signature", example: { signature: k, step: section === "sharps" ? "F" : "B" } });
      learn.push({ text: w + "-" + n + ".scale", example: spec(SCALE_STEPS, { scale: k }) });
      learn.push({ text: w + "-" + n + ".circle", example: { circle: k } });
      return key(section, n, k, learn);
    });
    list.splice(4, 0, keyReview(section));
    list.forEach(function (l) { LESSONS.push(l); });
  });

  LESSONS.push(

    // ---- Time signatures: after Key signatures, though they need no pitch (percussion can come straight from
    // Rhythm). meters: the time signatures a "meter" question chooses from (each a different length of bar).
    { id: "time-1", name: "lesson.time-1", next: "time-2", counting: "halves", hold: true, questions: ["value", "bar", "meter"],
      meters: ["2/4", "3/4", "4/4"], check: { questions: 3, taps: 3 },
      rhythm: spec(TWO, { groups: ["q", "h", "ee", "rq", "dqe"], bpm: 80 }),
      learn: [
        { text: "learn.time-1.1", example: { bars: [["q", "q"], ["h"], ["q", "e", "e"], ["h"]], meter: "2/4", bpm: 80 } },
        { text: "learn.time-1.2", example: { bars: [["e", "e", "q"], ["dq", "e"], ["q", "rq"], ["h"]], meter: "2/4", bpm: 80 } }
      ] },
    { id: "time-2", name: "lesson.time-2", next: "time-3", counting: "halves", hold: true, questions: ["value", "bar", "symbol"],
      check: { questions: 3, taps: 3 },
      rhythm: [spec(CUT, { groups: ["h", "w", "q", "rh"], must: ["h"], bpm: 60 }),
        spec(TWO_TWO, { groups: ["h", "w", "q", "rh"], must: ["h"], bpm: 60 })],
      learn: [
        { text: "learn.time-2.1", example: { bars: [["q", "q", "h"], ["w"]], meter: "C", bpm: 80 } },
        { text: "learn.time-2.2", example: { bars: [["h", "h"], ["q", "q", "h"], ["w"]], meter: "C|", bpm: 60 } },
        { text: "learn.time-2.3", example: { bars: [["h", "q", "q"], ["rh", "h"], ["w"]], meter: "2/2", bpm: 60 } }
      ] },
    { id: "time-3", name: "lesson.time-3", next: "time-r", counting: "beats", hold: true, questions: ["value"],
      check: { questions: 2, taps: 3 },
      rhythm: spec(SIX_EIGHT, { groups: ["eee", "dq", "qe", "dh"], must: ["eee", "qe"], bpm: 50 }),
      learn: [
        { text: "learn.time-3.1", example: { bars: [["e", "e", "e", "e", "e", "e"], ["e", "e", "e", "e", "e", "e"]], meter: "6/8", bpm: 50, click: 0.5 } },
        { text: "learn.time-3.2", example: { bars: [["q", "e", "q", "e"], ["dq", "dq"], ["dh"]], meter: "6/8", bpm: 50, click: 0.5 } },
        { text: "learn.time-3.3", example: { bars: [["e", "e", "e", "q", "e"], ["dq", "dq"]], meter: "6/8", bpm: 50 } }
      ] },
    { id: "time-r", name: "lesson.time-r", next: null, counting: "halves", hold: true, review: true,
      questions: ["value", "bar", "meter", "symbol"], meters: ["2/4", "3/4", "4/4"], check: { questions: 4, taps: 5 },
      rhythm: [
        spec(TWO, { groups: ["q", "h", "ee", "rq", "dqe"], bpm: 80 }),
        spec(CUT, { groups: ["h", "w", "q", "rh"], must: ["h"], bpm: 60 }),
        spec(SIX_EIGHT, { groups: ["eee", "dq", "qe", "dh"], must: ["eee", "qe"], bpm: 50 }),
        spec(THREE, { groups: ["q", "h", "dh", "ee", "rq"], bpm: 80 }),
        spec(TWO_TWO, { groups: ["h", "w", "q", "rh"], must: ["h"], bpm: 60 })
      ],
      learn: [] },
    { id: "time-4", name: "lesson.time-4", next: null, counting: "halves", hold: true, optional: true,
      questions: ["value", "bar", "meter"], meters: ["3/4", "4/4", "5/4"], check: { questions: 3, taps: 3 },
      rhythm: spec(FIVE, { groups: ["q", "h", "dh", "ee", "rq"], must: ["dh", "h"], bpm: 80 }),
      learn: [
        { text: "learn.time-4.1", example: { bars: [["q", "q", "q", "q", "q"], ["dh", "h"]], meter: "5/4", bpm: 80 } },
        { text: "learn.time-4.2", example: { bars: [["q", "e", "e", "q", "h"], ["h", "q", "q", "q"]], meter: "5/4", bpm: 80 } }
      ] }
  );

  /** A key lesson in the learner's clef: clef, range, every note it may show (so the staff keeps its height), and
      its Learn examples drawn as notes. A copy: the lesson itself stays as it is. */
  function forClef(lesson, clefName) {
    var M = Mus(), out = spec(lesson, { clef: clefName, range: K_RANGE[clefName] }), all = STAFF[clefName].slice();
    lesson.keys.forEach(function (k) { all = all.concat(keyScale(k, clefName)); });
    out.notes = all;
    out.learn = lesson.learn.map(function (pg) {
      var ex = pg.example, page = spec(pg, {});
      if (ex && ex.scale) page.example = { notes: keyScale(ex.scale, clefName), key: ex.scale, labels: ex.labels, play: true, piano: true };
      else if (ex && ex.signature) {
        var alter = M.keyAlters(ex.signature)[ex.step] || 0;
        page.example = { key: ex.signature, play: true, piano: true,
          notes: STAFF[clefName].filter(function (n) { return n.charAt(0) === ex.step; })
            .map(function (n) { return M.name({ step: ex.step, alter: alter, octave: Number(n.slice(1)) }); }) };
      }
      return page;
    });
    return out;
  }

  function find(id) {
    for (var i = 0; i < LESSONS.length; i++) if (LESSONS[i].id === id) return LESSONS[i];
    return null;
  }

  // ---- Your turn: a question or two at the end of a Learn page, about that page only, unscored, with the page's
  // words still shown. Lessons about knowing something (rhythm's note values and bars, the staff, the clefs) have
  // no Practise of their own: the turns are it, then the Check. Each turn is [kind, want], as js/staffq.js's
  // make() (or game.js's rhythm questions: ["value", a note value], ["bar", beats more or fewer than a whole bar])
  // takes them. null: no turn on that page (a page to play with, or one that teaches nothing to ask about).
  var TURNS = {
    "rhythm-2": [null, [["bar", 0], ["bar", -1]], null],
    "rhythm-3": [[["value", "h"]], [["bar", 0]], null],
    "rhythm-4": [[["value", "w"]], [["bar", 1]]],
    "rhythm-5": [[["value", "rq"]], [["value", "rw"], ["bar", 0]]],
    "rhythm-6": [[["bar", 0]], [["bar", 1]]],
    "time-1": [[["bar", 0]], [["meter"]]],
    "time-2": [[["symbol", "C"]], [["value", "w"]], [["symbol", "C|"], ["bar", 0]]],
    "time-3": [[["value", "dq"]], [["value", "q"]], null],
    "time-4": [[["bar", 0]], [["meter"]]],
    "rhythm-7": [[["bar", 0]], [["value", "dh"]]],
    "rhythm-8": [[["value", "dq"]], [["bar", 0]]],
    "pitch-1": [[["linespace", "line"]], [["linespace", "space"]], [["whichline", 4], ["whichline", 3]], null],
    "pitch-2": [[["higher", "higher"]], [["higher", "lower"]], [["direction", "up"]]],
    "pitch-3": [[["stepskip", "step"]], [["stepskip", "skip"]], [["playstep", "step-up"], ["playstep", "skip-down"]]],
    "pitch-4": [[["group", 2], ["group", 3]], [["whichgroup", 3]]],
    "pitch-5": [[["findname", "C"]], [["middlec", 60]], [["namekey", "D"], ["findname", "E"]]],
    "pitch-6": [[["findname", "F"], ["namekey", "A"]], [["namekey", "B"]]],
    "pitch-7": [[["halfwhole", "half"]], [["halfwhole", "whole"]], [["playhalf", "half-up"]], null],
    "pitch-8": [[["playacc", "sharp"]], [["playacc", "flat"]], [["nameblack", "flat"]], [["playacc", "natural"]], null],
    "treble-1": [[["readplay", "G4"]], [["findnote", "G4"]], [["readplay", "C4"], ["readname", "C4"]], null],
    "treble-2": [[["readname", "D4"], ["readplay", "E4"]]],
    "treble-3": [[["readname", "F4"]], [["readplay", "A4"], ["staffhalf", "half"]]],
    "treble-4": [[["readname", "B4"], ["readplay", "C5"]], [["staffhalf", "half"]]],
    "treble-5": [[["readplay", "F4"]], [["staffhalf", "half"], ["staffhalf", "whole"]]],
    "treble-6": [[["readname", "D5"], ["readplay", "F5"]], [["readname", "E5"]]],
    "treble-7": [[["readplay", "A3"], ["readname", "B3"]], [["readplay", "A5"], ["readname", "C6"]], null],
    "treble-8": [[["readacc", "sharp"], ["readacc", "flat"]], [["barrule", "lasts"], ["barrule", "barline"]], [["barrule", "natural"]]],
    "bass-8": [[["readacc", "sharp"], ["readacc", "flat"]], [["barrule", "lasts"], ["barrule", "barline"]], [["barrule", "natural"]]],
    "bass-1": [[["readplay", "F3"]], [["findnote", "F3"]], [["readplay", "C4"], ["readname", "C4"]], null],
    "bass-2": [[["readname", "B3"], ["readplay", "A3"]]],
    "bass-3": [[["readname", "G3"]], [["readplay", "E3"], ["staffhalf", "half"]]],
    "bass-4": [[["readname", "D3"], ["readplay", "C3"]], [["staffhalf", "whole"]]],
    "bass-5": [[["readplay", "G3"]], [["staffhalf", "half"], ["staffhalf", "whole"]]],
    "bass-6": [[["readname", "A2"], ["readplay", "G2"]], [["readname", "B2"]]],
    "bass-7": [[["readplay", "E2"], ["readname", "F2"]], [["readplay", "D4"], ["readname", "E4"]], null]
  };
  // The key lessons' turns: play the note the signature changes, then the key's newest sharp or flat (G major's
  // F♯, D major's C♯), and name the key from its signature.
  LESSONS.forEach(function (l) {
    if (l.kind !== "key" || l.review) return;
    var k = l.keys[0], n = Mus().KEY_SIGNS[k], newest = (n > 0 ? "FCGDAEB" : "BEADGCF").charAt(Math.abs(n) - 1);
    TURNS[l.id] = l.learn.map(function (pg) {
      if (pg.example.signature) return [["keyplay", k + ":" + pg.example.step]];
      if (pg.example.scale) return [["keyplay", k + ":" + newest]];
      return [["keyname", k]];
    });
  });
  Object.keys(TURNS).forEach(function (id) {
    var lesson = find(id);
    TURNS[id].forEach(function (turn, i) { if (turn) lesson.learn[i].turn = turn; });
  });

  var Lessons = { LESSONS: LESSONS, STAFF: STAFF, find: find, TURNS: TURNS, forClef: forClef, keyOctave: keyOctave,
    keyScale: keyScale, SHARP_KEYS: SHARP_KEYS, FLAT_KEYS: FLAT_KEYS };
  if (typeof module !== "undefined" && module.exports) module.exports = Lessons;
  else root.FlameLessons = Lessons;
})(this);
