/* Tunes for the Playing lessons: making them, writing them as ABC notation with a clef, and judging what the
   learner played. No page in sight, so tests/unit.js runs it in Node.

   A tune is {bars, pitches, meter}: bars are rhythm codes as in js/rhythm.js (no ties), and pitches has a note
   name in scientific pitch notation ("E4") for each note, in order, rests left out. */
(function (root) {
  "use strict";

  var R = root.FlameRhythm || (typeof require === "function" ? require("./rhythm.js") : null);
  var M = root.FlameMusic || (typeof require === "function" ? require("./music.js") : null);

  // How far a tune moves from one note to the next, in steps of the notes it may use, and how often: mostly a
  // step, sometimes a skip, now and then the same note again. Beginners' tunes move like this.
  var MOVES = [-2, -1, -1, -1, 0, 1, 1, 1, 2];

  /** A tune for a lesson. spec: {notes: names it may use, low to high (a hand position: "C4" to "G4"), groups,
      must, beats, meter (as js/rhythm.js's makeRhythm), bars: how many, home and starts}. Every bar has a note in
      it. It starts on one of `starts` (the hand's notes, counted from 0: the first, third or fifth, C, E or G, if
      not given), ends on `home` (the first, C, if not given), and uses at least three different notes. A key
      lesson's hand is the key's 4th to 8th notes (G major: C D E F♯ G), so it has the key's new sharp or flat,
      and its home is the key note at the top. */
  function make(spec, random) {
    var top = spec.notes.length - 1, home = spec.home === undefined ? 0 : spec.home;
    var starts = spec.starts || [0, 2, 4];
    for (var tries = 0; tries < 500; tries++) {
      var bars = R.makeRhythm(spec, spec.bars, random);
      if (bars.some(function (bar) { return bar.every(function (code) { return R.symbol(code).rest; }); })) continue;
      var count = R.notes(bars).length, at = starts.filter(function (i) { return i <= top; });
      var walk = [at[Math.floor(random() * at.length)]];
      while (walk.length < count - 1) {
        var to = walk[walk.length - 1] + MOVES[Math.floor(random() * MOVES.length)];
        if (to >= 0 && to <= top) walk.push(to);
      }
      if (count > 1) {
        if (Math.abs(walk[walk.length - 1] - home) > 2) continue;   // home is a step or a skip away
        walk.push(home);
      }
      var used = walk.filter(function (w, i) { return walk.indexOf(w) === i; }).length;
      if (count > 2 && used < 3) continue;
      return { bars: bars, meter: spec.meter, pitches: walk.map(function (w) { return spec.notes[w]; }) };
    }
    throw new Error("no tune for " + JSON.stringify(spec));
  }

  /** The tune in ABC notation on a clef's staff ("treble" or "bass"), in L:1/8 lengths, two bars to a line (so
      the notes stay big enough to read on a phone). key: its key signature ("G"; C major if not given), with a
      sign only on notes the key and the bar don't already give (js/music.js's spell). */
  function toAbc(tune, clef, key) {
    var k = 0, j = 0, body = "", marked = [];
    tune.bars.forEach(function (bar) {
      bar.forEach(function (code) { if (!R.symbol(code).rest) marked.push(tune.pitches[j++]); });
      marked.push("|");
    });
    var written = M.spell(marked, key || "C").filter(function (x) { return x !== "|"; });
    tune.bars.forEach(function (bar, i) {
      body += bar.map(function (code) {
        var s = R.symbol(code), len = String(s.beats * 2);
        if (s.rest) return "z" + len;
        return written[k++] + len;
      }).join(" ");
      if (i < tune.bars.length - 1) body += i % 2 === 1 ? " |\n" : " | ";   // two bars to a line
    });
    return "X:1\nM:" + tune.meter + "\nL:1/8\n%%stretchlast 1\n%%staffsep 14\nK:" + (key || "C") + " clef=" + clef + "\n" + body + " |]\n";
  }

  /** The notes to play, with their MIDI notes: [{at, beats, symbols, midi}] (js/rhythm.js's notes). */
  function notes(tune) {
    return R.notes(tune.bars).map(function (n, i) {
      return { at: n.at, beats: n.beats, symbols: n.symbols, midi: M.midi(tune.pitches[i]) };
    });
  }

  /** Judges a tune played in time, as js/rhythm.js's judge does a rhythm, with keys. notesMs: [{at, end, hold,
      holdUntil, midi}]; presses: [{midi, down, up}]. Each note takes the nearest press of its own key within the
      window; if there's none, the nearest press of another key there makes it "wrong". Presses no note took are
      extra, and each takes a note away. Returns {results: ["ok" | "miss" | "short" | "wrong"], hits, wrong,
      extra, score (0 to 1)}. */
  function judge(notesMs, presses, delay, most) {
    var w = R.window(notesMs, most === undefined ? 150 : most);
    var used = presses.map(function () { return false; });
    function nearest(n, sameKey) {
      var best = -1;
      presses.forEach(function (p, i) {
        if (used[i] || (sameKey && p.midi !== n.midi)) return;
        var d = Math.abs(p.down - delay - n.at);
        if (d <= w && (best < 0 || d < Math.abs(presses[best].down - delay - n.at))) best = i;
      });
      return best;
    }
    var results = notesMs.map(function (n) {
      var best = nearest(n, true);
      if (best < 0) {
        var other = nearest(n, false);
        if (other < 0) return "miss";
        used[other] = true;
        return "wrong";
      }
      used[best] = true;
      var up = presses[best].up;
      var until = n.holdUntil !== undefined ? n.holdUntil : n.at + (n.end - n.at) * 0.75;
      if (n.hold && up !== null && up - delay < until) return "short";
      return "ok";
    });
    var hits = results.filter(function (r) { return r === "ok"; }).length;
    var extra = used.filter(function (u) { return !u; }).length;
    return { results: results, hits: hits, wrong: results.filter(function (r) { return r === "wrong"; }).length,
      extra: extra, score: notesMs.length ? Math.max(0, hits - extra) / notesMs.length : 0 };
  }

  var Tune = { make: make, toAbc: toAbc, notes: notes, judge: judge };
  if (typeof module !== "undefined" && module.exports) module.exports = Tune;
  else root.FlameTune = Tune;
})(this);
