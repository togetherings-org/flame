/* Flame Music (Flame: Fundamentals of Learning and Applying Musical Elements). Each lesson is a package of its own (its own zip,
   Kolibri resource and scoreboard): EduGame.config.package.config.lesson names it. On the website and in the
   offline copy, the kit's menu (menu.html) lists the lessons.

   A lesson, like Lit Typing's: Learn (short pages, each with an example to listen to), then Try (practice with help,
   not scored), then Check (scored: questions right, and how much of each rhythm was tapped right; 80% passes).
   Two kinds of lesson: rhythm (Learn examples to listen to, rhythms to tap, questions about beats) and notes
   (the staff and the keyboard: a staff above a piano, questions answered with buttons or on the piano).
   js/lessons.js has the lessons, js/rhythm.js makes and judges rhythms, js/staffq.js makes the notes lessons'
   questions, DESIGN.md has the plan. */
(function () {
  "use strict";
  var R = window.FlameRhythm, Tune = window.FlameTune, M = window.FlameMusic, Q = window.FlameStaffQ, Sound = window.FlameSound, t = EduGame.t;
  var LESSONS = window.FlameLessons.LESSONS, find = window.FlameLessons.find;
  var $ = function (id) { return document.getElementById(id); };
  var PASS = 80, KNOWN = 90, TONE = 72;          // the note a tap sounds: C5

  var results = {};                  // board -> the learner's kept result
  var lesson = null, page = 0, phase = null, items = [], n = 0, points = 0, item = null, last = null;
  var delay = 0;                     // the device's delay, measured on each count-in (ms)
  var playing = null;                // the rhythm playing now: {notes, presses, ...}

  var showing = [];                  // Show me's timers, so a new page can stop them
  var rights = [];                   // the check's questions and tunes so far: right or not (the result's notes and rests)

  // ---- The page (style.css): burnt at its side for Learn, questions with answer buttons, and the result; at its
  // bottom for anything played, so the staff goes right across and the piano or Tap is in the dark part.
  function view(name) {
    var bottom = name === "bottom";
    $("stage").setAttribute("data-view", name);
    document.body.setAttribute("data-view", name);
    $(bottom ? "work-buttons" : "after-slot").insertBefore($("after"), bottom ? $("quit") : null);
  }
  /** Where you are: the words, and a note for each part done with a rest for each still to do (js/counter.js). */
  function whereNotes(done, total) {
    $("where-notes").textContent = "";
    if (total > 1 && total <= 12) $("where-notes").appendChild(window.FlameCounter(done, total));
  }

  // ---- The phoenix. On Learn pages and in practice he sings each right note that's played ("almost" is his surprised
  // face, mouth open), and looks confused at a wrong one. In the Check his face changes only once a question, tune, or
  // rhythm is done: any sooner would be distracting.
  function face(mood, still) { if (EduGame.look) EduGame.look.face($("mascot"), mood, still !== false); }
  var singing = null;
  function sing(ms) {
    if (phase === "check") return;
    clearTimeout(singing);
    face("almost");
    singing = setTimeout(function () { face("waiting"); }, ms || 600);
  }

  EduGame.addHelpOption();           // Options: Help - Until I know it / Always / Never
  // Options: the computer keyboard's letters on the piano's keys - once the learner uses the keyboard (any key: kept
  // on this device), always, or never. Until then a line under the piano says its letter keys play it.
  EduGame.addOption({ key: "letters", label: "option.letters", keep: "device", "default": "auto", choices: [
    { value: "auto", label: "option.letters_auto" }, { value: "on", label: "option.letters_on" },
    { value: "off", label: "option.letters_off" }] });
  var KEYBOARD_USED = "flame.keyboard_used";
  var keyboardUsed = false;
  try { keyboardUsed = window.localStorage.getItem(KEYBOARD_USED) === "1"; } catch (e) { /* storage blocked */ }
  function lettersOn() {
    var choice = EduGame.option("letters");
    if (choice === "on") return true;
    if (choice === "off") return false;
    return keyboardUsed;
  }
  // The learner has a keyboard: any key pressed (Tab, an arrow, a letter) shows the piano's letters from now on
  document.addEventListener("keydown", function () {
    if (keyboardUsed) return;
    keyboardUsed = true;
    try { window.localStorage.setItem(KEYBOARD_USED, "1"); } catch (e) { /* storage blocked */ }
    if (piano.active) piano.relabel();
  }, true);

  var piano = window.FlamePiano.create($("piano"), {
    onNote: function (midi, time) { pianoNote(midi, time); },
    onRelease: function (midi, time) { pianoRelease(midi, time); },
    hold: function () { return !!(playing && playing.tune); },   // a tune in time: keys sound while held
    letters: lettersOn,
    hint: function () { return EduGame.option("letters") !== "off"; }
  });
  EduGame.on("optionchange", function (e) {
    if (e.key === "letters" && piano.active) piano.relabel();
    if (e.key === "clef" && lesson && lesson.kind === "key") useClef(e.value);
  });
  // The key lessons are for every learner, in the clef they read: Options has the choice, kept on this device (and
  // the first Learn page says which it is). Only in a key lesson, where it means something.
  var opening = (function () {
    var pkg = EduGame.config.package;
    return find(pkg && pkg.config && pkg.config.lesson) || null;
  })();
  if (opening && opening.kind === "key") {
    EduGame.addOption({ key: "clef", label: "option.clef", keep: "device", "default": "treble", choices: [
      { value: "treble", label: "clef.treble" }, { value: "bass", label: "clef.bass" }] });
  }
  /** The learner chose a clef: the key lesson is drawn in it from here on (a page of Learn again at once; Practise
      and the Check with the next tune or question). */
  function useClef(clefName) {
    if (!lesson || lesson.kind !== "key" || lesson.clef === clefName) return;
    var base = find(lesson.id);
    var now = window.FlameLessons.forClef(base, clefName);
    Object.keys(now).forEach(function (k) { lesson[k] = now[k]; });
    if (!$("learn").hidden) showLearn(page);
  }

  // Questions answered with a note's name: the piano doesn't play from the computer keyboard then, and in a language
  // that names notes with letters (English: C D E F G A B), the key with that letter chooses the name.
  var STEPS = ["C", "D", "E", "F", "G", "A", "B"];
  function byName(q) { return !!q && (q.kind === "namekey" || q.kind === "readname"); }
  /** The letter key for each note name ({C: "c"}), or null in a language whose names aren't single letters (do ré mi). */
  function nameKeys() {
    var keys = {};
    for (var i = 0; i < STEPS.length; i++) {
      var name = t("note." + STEPS[i]);
      if (name.length !== 1 || name.toLowerCase() === name.toUpperCase()) return null;
      keys[STEPS[i]] = name.toLowerCase();
    }
    return keys;
  }
  var RHYTHM_ITEMS = { tap: true, bar: true, value: true, meter: true, symbol: true };
  function notesLesson() { return !!lesson && lesson.kind === "notes"; }
  function playLesson() { return !!lesson && lesson.kind === "play"; }
  function keyLesson() { return !!lesson && lesson.kind === "key"; }

  function screen(name) {
    ["learn", "work", "done"].forEach(function (id) { $(id).hidden = id !== name; });
    $("learn-buttons").hidden = $("learn-progress").hidden = name !== "learn";
    $("work-buttons").hidden = $("work-where").hidden = name !== "work";
    $("where").hidden = name === "done";
    document.body.classList.toggle("working", name === "work");
    if (name !== "work") view("side");
    hush();
    face("waiting");
  }
  function passed(id) { return !!(results[id] && results[id].score >= PASS); }
  function helpOn() {
    return phase === "try" || EduGame.helpOn(!!(results[lesson.id] && results[lesson.id].score >= KNOWN));
  }
  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), x = list[i];
      list[i] = list[j]; list[j] = x;
    }
    return list;
  }
  // A balanced deck: each item as often as the others, shuffled, never the same twice in a row.
  function deck(things, count) {
    var list = [];
    while (list.length < count) list = list.concat(shuffle(things.slice()));
    list = list.slice(0, count);
    for (var tries = 0; tries < 50; tries++) {
      var again = false;
      for (var i = 1; i < list.length; i++) if (list[i] === list[i - 1]) again = true;
      if (!again) break;
      shuffle(list);
    }
    return list;
  }
  /** Moves the keyboard to el, but only just after the learner tapped or pressed a key: Kolibri's frame refuses
      focus otherwise (Chromium allows it for a few seconds after one, and reports an error after that). A rhythm
      ends seconds after its Start tap, so if no key was pressed since, the focus stays where it is. */
  function focus(el) {
    if (navigator.userActivation && !navigator.userActivation.isActive) return false;
    el.focus();
    return document.activeElement === el;
  }
  /** Text with **bold**, as nodes: words never go in as HTML. */
  function rich(el, text) {
    el.textContent = "";
    text.split("\n\n").forEach(function (para) {
      var p = document.createElement("p");
      para.split("**").forEach(function (part, i) {
        if (!part) return;
        if (i % 2) { var b = document.createElement("strong"); b.textContent = part; p.appendChild(b); }
        else p.appendChild(document.createTextNode(part));
      });
      el.appendChild(p);
    });
  }
  /** A time signature as words can say it: "4/4", and "2/2" for ABC's "C|" (the ¢ sign is drawn, not written). */
  function meterText(m) { return m === "C" ? "4/4" : m === "C|" ? "2/2" : m; }
  function rhythmHint(q) {
    if (q.kind === "meter" || q.kind === "symbol") return t("hint." + q.kind);
    if (q.kind === "bar") return t(q.meter ? "hint.bar_cut" : "hint.bar");
    return t(q.eighths ? "hint.value_counts" : "hint.value");
  }
  function beatsText(b) {
    var whole = Math.floor(b), half = b % 1 !== 0;
    return half ? (whole ? whole + "½" : "½") : String(whole);
  }

  // ---- Drawing: ABC notation, drawn by abcjs
  function draw(el, abc, label, width, room) {
    el.textContent = "";
    // A phone: what's played goes on two lines, a bar on each, so its notes are big enough
    if (el.id === "music" && window.innerWidth < 600 && item && (item.kind === "tap" || item.kind === "tune")) {
      var two = abc.replace(/ \| (?=[^\n]*\n*$)/, " |\n");
      if (two !== abc) { abc = two; width = item.kind === "tune" ? 165 : 150; }
    }
    var holder = document.createElement("div");
    el.appendChild(holder);
    // Laid out narrow and then scaled up to fill the box, so notes are big; busy rhythms get more room.
    var count = (abc.split("\n").slice(-2)[0].match(/[Bz]/g) || []).length;
    function render(top, bottom) {
      holder.textContent = "";
      window.ABCJS.renderAbc(holder, abc, {
        add_classes: true, staffwidth: width || Math.max(count > 4 ? 230 : 165, 30 * count), scale: 1, paddingtop: top, paddingbottom: bottom,
        paddingleft: 0, paddingright: 0, responsive: "resize", selectTypes: false
      });
    }
    render(6, 6);
    // room: the space above and below the staff that the lesson's highest and lowest notes need. Given it, the
    // staff gets that much, so it stays the same height wherever its notes are.
    var now = room && el.getClientRects().length ? staffBox(holder) : null;
    if (now && (now.above < room.above - 0.5 || now.below < room.below - 0.5)) {
      render(6 + Math.max(0, room.above - now.above), 6 + Math.max(0, room.below - now.below));
    }
    staffOn(holder);
    el.classList.toggle("whole", /^L:1\/1$/m.test(abc));
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", label);
    el.setAttribute("data-abc", abc);
  }
  /** The staff's lines carry on past the drawing, to the page's edges where there's room (style.css cuts them off). */
  function staffOn(holder) {
    var svg = holder.querySelector("svg"), d = "";
    if (!svg || !svg.getClientRects().length) return;
    Array.prototype.forEach.call(svg.querySelectorAll(".abcjs-staff"), function (staff) {
      var b = staff.getBBox(), lines = b.height < 4 ? 1 : staff.querySelectorAll("path").length || 1;
      for (var i = 0; i < lines; i++) {
        var y = lines === 1 ? b.y + b.height / 2 : b.y + 0.35 + (b.height - 0.7) * i / (lines - 1);
        d += "M-3000 " + y + "H" + b.x + "M" + (b.x + b.width) + " " + y + "H3000";
      }
    });
    var more = document.createElementNS("http://www.w3.org/2000/svg", "path");
    more.setAttribute("d", d);
    more.setAttribute("class", "staff-on");
    svg.appendChild(more);
  }
  /** An arrow over a note: over its stem when that goes up, and over the note itself when it goes down. */
  function pointAt(el, note) {
    var svg = el.querySelector("svg"), old = el.querySelector(".marker");
    if (old) old.parentNode.removeChild(old);
    if (!svg || !note) return;
    var head = note.querySelector(".abcjs-notehead") || note, stem = note.querySelector(".abcjs-stem");
    var h = head.getBBox(), s = stem && stem.getBBox(), staff = null;
    Array.prototype.forEach.call(svg.querySelectorAll(".abcjs-staff"), function (st) {      // (the staff it's on)
      var b = st.getBBox(), far = staff ? staff.getBBox() : null;
      if (!far || Math.abs(b.y + b.height / 2 - h.y) < Math.abs(far.y + far.height / 2 - h.y)) staff = st;
    });
    var up = !!s && s.y < h.y - 4, x = up ? s.x + s.width / 2 : h.x + h.width / 2;
    var y = Math.min(up ? s.y : h.y, staff ? staff.getBBox().y : h.y) - 3.5;
    var arrow = document.createElementNS("http://www.w3.org/2000/svg", "path");
    arrow.setAttribute("d", "M" + (x - 5) + " " + (y - 7) + "h10l-5 7z");
    arrow.setAttribute("class", "marker");
    svg.appendChild(arrow);
  }
  /** A staff with no clef and notes at staff positions (0 is the bottom line), drawn at the treble clef's notes;
      labels (a word or a number for each note) go above them, as ABC annotations. */
  function drawStaff(el, positions, labels, label) {
    var body = positions.map(function (p, i) {
      var l = labels && labels[i] !== undefined ? labels[i] : null;
      var text = l === null ? "" : '"^' + (String(l).indexOf(".") > 0 ? t(l) : l).replace(/"/g, "") + '"';
      return text + M.abc(M.atPosition(p, "treble"));
    });
    draw(el, "X:1\nM:none\nL:1/1\n%%stretchlast 1\nK:C clef=none\nx " + (body.join(" ") || "x") + " x\n",
      label || t(positions.length === 1 ? "music.staff_one" : positions.length ? "music.staff_notes" : "music.staff"),
      90 + 30 * positions.length);       // narrow, so it scales up: notes on a staff need to be big to read
  }
  /** A staff with a clef and named notes ("G4"), labels above them as in drawStaff. In a clef lesson the staff
      always has room for the lesson's highest and lowest notes, so it doesn't jump as ledger lines come and go;
      width: the same for every question (they have one to three notes), so they're all drawn the same size. */
  function drawClef(el, clefName, notes, labels, label, width, key) {
    var written = M.spell(notes, key || "C");
    var body = written.map(function (w, i) {
      if (w === "|") return "|";
      var l = labels && labels[i] ? labels[i] : null;
      var text = l === null ? "" : '"^' + (String(l).indexOf(".") > 0 ? t(l) : l).replace(/"/g, "") + '"';
      return text + w;
    });
    draw(el, "X:1\nM:none\nL:1/1\n%%stretchlast 1\nK:" + (key || "C") + " clef=" + clefName + "\nx " + (body.join(" ") || "x") + " x\n",
      label || t(key ? (clefName === "bass" ? "music.bass_key" : "music.treble_key") : clefName === "bass" ? "music.bass" : "music.treble"),
      width || 96 + 34 * notes.length + (key ? 12 * Math.abs(M.KEY_SIGNS[key]) : 0), roomFor(clefName));
  }
  /** The circle of fifths: the twelve major keys round a circle, C at the top; clockwise each is a fifth higher
      with one more sharp, counter-clockwise a fifth lower with one more flat. At the bottom, two names share a
      place (B and C♭, F♯ and G♭, C♯ and D♭): the same keys on the piano. The lesson's key is filled in, and its
      section's keys before it are ringed, so each new key has a place to hang on. */
  var CIRCLE = [["C"], ["G"], ["D"], ["A"], ["E"], ["B", "Cb"], ["F#", "Gb"], ["Db", "C#"], ["Ab"], ["Eb"], ["Bb"], ["F"]];
  function drawCircle(el, key) {
    var signs = M.KEY_SIGNS[key], svgNS = "http://www.w3.org/2000/svg";
    function named(id) { return t("note." + id.charAt(0)) + ({ "#": "♯", "b": "♭" }[id.charAt(1)] || ""); }
    function count(id) { var k = M.KEY_SIGNS[id]; return k === 0 ? "" : Math.abs(k) + (k > 0 ? "♯" : "♭"); }
    var svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 340 340");
    svg.setAttribute("class", "circle-of-fifths");
    function add(tag, attrs, text) {
      var e = document.createElementNS(svgNS, tag);
      Object.keys(attrs).forEach(function (a) { e.setAttribute(a, attrs[a]); });
      if (text !== undefined) e.textContent = text;
      svg.appendChild(e);
      return e;
    }
    add("circle", { cx: 170, cy: 170, r: 128, style: "fill: none; stroke: var(--line); stroke-width: 2" });
    CIRCLE.forEach(function (ids, i) {
      var a = (i * 30 - 90) * Math.PI / 180, x = 170 + 128 * Math.cos(a), y = 170 + 128 * Math.sin(a);
      var here = ids.indexOf(key) >= 0;
      var before = ids.some(function (id) {
        var k = M.KEY_SIGNS[id];
        return id !== key && (k === 0 || (k > 0) === (signs > 0) && Math.abs(k) < Math.abs(signs));
      });
      add("circle", { cx: x, cy: y, r: 28, style: here ? "fill: var(--accent); stroke: var(--accent); stroke-width: 2"
        : before ? "fill: var(--card); stroke: var(--accent); stroke-width: 3" : "fill: var(--card); stroke: var(--line); stroke-width: 1.5" });
      var color = here ? "var(--on-accent)" : "var(--text)";
      ids.forEach(function (id, j) {
        add("text", { x: x, y: y + (ids.length === 2 ? (j === 0 ? -4 : 13) : 2), "text-anchor": "middle",
          style: "fill: " + color + "; font-size: " + (ids.length === 2 ? 14 : 18) + "px; font-weight: " + (here ? 700 : 500) }, named(id));
      });
      if (ids.length === 1 && count(ids[0])) add("text", { x: x, y: y + 18, "text-anchor": "middle", style: "fill: " + color + "; font-size: 11px" }, count(ids[0]));
    });
    add("text", { x: 170, y: 166, "text-anchor": "middle", style: "fill: var(--muted); font-size: 13px" }, t("circle.sharps"));
    add("text", { x: 170, y: 184, "text-anchor": "middle", style: "fill: var(--muted); font-size: 13px" }, t("circle.flats"));
    el.textContent = "";
    el.appendChild(svg);
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", t("music.circle", { key: keyName(key) }));
    el.removeAttribute("data-abc");
  }
  /** Where the staff sits in a drawing: the room above its top line and below its bottom line, in the drawing's
      own units (abcjs's, as its paddings are). */
  function staffBox(holder) {
    var svg = holder.querySelector("svg"), staff = svg && svg.querySelector(".abcjs-staff");
    if (!staff) return null;
    var r = staff.getBBox();
    return { above: r.y, below: svg.viewBox.baseVal.height - r.y - r.height };
  }
  /** The room a clef lesson's lowest and highest notes need: drawn once, out of sight, and kept. */
  var rooms = {};
  function roomFor(clefName) {
    if (!lesson || !lesson.notes || !lesson.notes.length || lesson.clef !== clefName) return null;
    var key = lesson.id + ":" + clefName;
    if (rooms[key] !== undefined) return rooms[key];
    var sorted = lesson.notes.slice().sort(function (a, b) { return M.diatonic(M.parse(a)) - M.diatonic(M.parse(b)); });
    var probe = document.createElement("div");
    probe.style.cssText = "position: absolute; left: -9999px; top: 0; width: 400px;";
    document.body.appendChild(probe);
    window.ABCJS.renderAbc(probe, "X:1\nM:none\nL:1/1\nK:C clef=" + clefName + "\nx " + M.abc(sorted[0]) + " " +
      M.abc(sorted[sorted.length - 1]) + " x\n", { add_classes: true, staffwidth: 240, scale: 1, paddingtop: 6,
      paddingbottom: 6, paddingleft: 0, paddingright: 0, responsive: "resize" });
    rooms[key] = staffBox(probe);
    document.body.removeChild(probe);
    return rooms[key];
  }
  /** The note a white key plays, by name ("G4"), or null for a black key. */
  function whiteName(midi) {
    if (!Q.isWhite(midi)) return null;
    return Q.nameOf(midi) + (Math.floor(midi / 12) - 1);
  }
  // The piano for a lesson: its range (clef lessons), or C4 to F5 (the staff and keyboard lessons). Learn pages
  // write the note names taught so far on their keys; Try and Check never do (questions ask for them).
  function showPiano() {
    var r = lesson.range, names = phase === "learn" ? lesson.names : [];
    piano.keys(true);
    if (r) piano.show(r.base, { low: r.low, high: r.high, names: names });
    else piano.show(60, { fixed: true, names: names });
  }
  function noteEls(el) { return el.querySelectorAll(".abcjs-note"); }
  function symbolEls(el) { return el.querySelectorAll(".abcjs-note, .abcjs-rest"); }
  function mark(el, index, cls, on) {
    var s = symbolEls(el)[index];
    if (s) s.classList.toggle(cls, on);
    if (cls === "now") pointAt(el, el.querySelector(".now"));
  }

  function open(ls, tapped) {
    lesson = ls.kind === "key" ? window.FlameLessons.forClef(ls, EduGame.option("clef") || "treble") : ls;
    ls = lesson;
    turnPage = null;
    $("lesson-title").textContent = t(ls.name);
    if (ls.learn.length) showLearn(0, tapped);
    else startCheck();                   // a review has no Learn pages and no practice: just the check
  }
  /** The lesson's own picture, at the top of the dark side (look/lessons/, one in each lesson's zip). */
  function picture() { $("picture").style.backgroundImage = 'url("look/lessons/' + lesson.id + '.svg")'; }

  // ---- Learn
  // tapped: a tap brought the learner here, so the keyboard may move to the page (never on opening: Kolibri's
  // frame refuses focus without a tap).
  function showLearn(p, tapped) {
    stop();
    phase = "learn";
    page = p;
    var pg = lesson.learn[p];
    screen("learn");
    picture();
    $("learn-title").textContent = t(lesson.name);
    $("learn-progress").textContent = t("learn_page", { n: p + 1, total: lesson.learn.length });
    whereNotes(p + 1, lesson.learn.length);
    var best = results[lesson.id];
    $("learn-best").textContent = best ? t(passed(lesson.id) ? "best_passed" : "best_short", { score: best.score }) : "";
    rich($("learn-text"), t(pg.text));
    var ex = pg.example;
    $("learn-example").hidden = !ex;
    document.querySelector(".learn-top").classList.toggle("alone", !ex);
    $("clef-line").hidden = !(keyLesson() && p === 0);
    if (keyLesson()) $("clef-now").textContent = t(lesson.clef === "bass" ? "clef.now_bass" : "clef.now_treble");
    $("listen").hidden = !(ex && (ex.bars || (ex.tune && !ex.play)));
    $("show-me").hidden = !(ex && (ex.play || ex.show));
    $("learn-count").textContent = "";
    $("learn-music").textContent = "";
    piano.hide();
    if (ex && ex.bars) draw($("learn-music"), R.toAbc(ex.bars, ex.meter), t("music.rhythm"));
    else if (ex && ex.tune) {
      draw($("learn-music"), Tune.toAbc(ex.tune, lesson.clef), t(lesson.clef === "bass" ? "music.tune_bass" : "music.tune_treble"), 290);
      $("learn-piano-slot").appendChild($("piano"));
      showPiano();
    } else if (ex) {
      if (ex.staff) drawStaff($("learn-music"), ex.staff, ex.labels);
      if (ex.notes) drawClef($("learn-music"), lesson.clef, ex.notes, ex.labels, null, null, ex.key);
      if (ex.circle) drawCircle($("learn-music"), ex.circle);
      if (ex.piano) {
        $("learn-piano-slot").appendChild($("piano"));
        showPiano();
      }
    }
    $("learn-back").hidden = p === 0;
    $("learn-next").textContent = t(pg.turn ? "your_turn" : p < lesson.learn.length - 1 ? "next_page" : practises() ? "start_try" : "start_check");
    if (tapped) focus($("learn-text"));
  }
  $("learn-back").addEventListener("click", function () { showLearn(page - 1, true); });
  $("learn-next").addEventListener("click", function () {
    if (lesson.learn[page].turn) startTurn(page); else afterPage(page);
  });
  /** After a Learn page (and its turn): the next page; after the last, Try (lessons that play: rhythms, tunes) or
      the Check (lessons about knowing something, whose turns were their practice). */
  function afterPage(p) {
    if (p < lesson.learn.length - 1) return showLearn(p + 1, true);
    if (practises()) return startTry();
    startCheck();
  }
  /** A lesson with a Try of its own: one that plays rhythms or tunes. */
  function practises() { return playLesson() || (!notesLesson() && !lesson.review); }
  $("clef-change").addEventListener("click", function () { EduGame.openOptions(); });
  $("learn-skip").addEventListener("click", startCheck);
  // Show me: plays the staff's notes in turn, each lit on the staff and on the piano, or lights groups of keys.
  $("show-me").addEventListener("click", function () {
    var ex = lesson.learn[page].example, steps = [];
    stopShowing();
    if (ex.play && ex.tune) ex.tune.pitches.forEach(function (n, i) { steps.push({ note: i, keys: [M.midi(n)] }); });
    else if (ex.play && ex.notes) ex.notes.filter(function (n) { return n !== "|"; })
      .forEach(function (n, i) { steps.push({ note: i, keys: [M.midi(n)] }); });
    else if (ex.play) ex.staff.forEach(function (p, i) { steps.push({ note: i, keys: [Q.midiAt(p)] }); });
    else ex.show.forEach(function (keys) { steps.push({ keys: keys }); });
    // Each note sounds on its own, one after another, never together (that would be a chord): a step with several
    // keys (a half step, a sharp and its white key) plays them in turn, each lit as it sounds and left lit, so the
    // keys can still be compared.
    var at = 0;
    steps.forEach(function (step) {
      showing.push(setTimeout(function () {
        Array.prototype.forEach.call(noteEls($("learn-music")), function (el, i) { el.classList.toggle("now", i === step.note); });
        pointAt($("learn-music"), $("learn-music").querySelector(".now"));
        piano.light([]);
      }, at));
      step.keys.forEach(function (m, j) {
        showing.push(setTimeout(function () {
          piano.light(step.keys.slice(0, j + 1));
          piano.flash(m, 0.5);
          sing(700);
        }, at + j * 550));
      });
      at += Math.max(1, step.keys.length) * 550 + 350;
    });
    showing.push(setTimeout(function () {
      Array.prototype.forEach.call(noteEls($("learn-music")), function (el) { el.classList.remove("now"); });
      pointAt($("learn-music"), null);
      piano.light([]);
    }, at + 300));
  });
  function stopShowing() {
    showing.forEach(clearTimeout);
    showing = [];
  }

  $("listen").addEventListener("click", function () {
    var ex = lesson.learn[page].example;
    if (ex.tune) return play(ex.tune, $("learn-music"), $("learn-count"), false);
    play({ bars: ex.bars, meter: ex.meter, bpm: ex.bpm, clicksOnly: ex.clicksOnly, click: ex.click, counting: ex.counting },
      $("learn-music"), $("learn-count"), false);
  });

  // ---- Making Try's and Check's items
  function specFor(i) {
    var s = lesson.rhythm;
    return Array.isArray(s) ? s[i % s.length] : s;
  }
  function tapItem(i) {
    var s = specFor(i);
    return { kind: "tap", bars: R.makeRhythm(s, 2, Math.random), meter: s.meter, bpm: s.tempos ? s.tempos[i % s.tempos.length] : s.bpm,
      counting: s.counting };
  }
  // Beats are counted as the time signature counts them: a half note is 1 beat in cut time, and in 6/8 the
  // counts are eighth notes (a dotted quarter note is 3). R.BEATS are quarter notes.
  function counts(s, quarters) { return quarters / R.meter(s.meter).count; }
  // How many beats a bar adds up to: one beat fewer than the time signature, the same, or one more. Where the
  // beat isn't a quarter note, the question says which time signature it's counted in.
  // (6/8 counts eighth notes, and its groups can't make a bar one count short or over: a review takes another.)
  function barItem(i, off) {
    var s = specFor(i), all = Array.isArray(lesson.rhythm) ? lesson.rhythm : [lesson.rhythm];
    var others = all.filter(function (x) { return R.meter(x.meter).count !== 0.5; });
    if (R.meter(s.meter).count === 0.5) s = others[i % others.length];
    var unit = R.meter(s.meter).count, n = counts(s, s.beats), wanted = n + off;
    var groups = s.groups.filter(function (g) { return R.GROUPS[g].length === 1 || g === "ee"; });
    var bar = R.makeBar(groups, wanted * unit, Math.random);
    return { kind: "bar", bars: [bar], answer: wanted, options: [n - 1, n, n + 1, n + 2],
      meter: unit === 1 ? null : s.meter };
  }
  // How many beats one note or rest lasts.
  // The bar comes from a rhythm that uses the value (a review mixes rhythms, and not all of them have rests).
  function valueItem(i, value) {
    var made = R.barWith(lesson.rhythm, value, Math.random), bars = made.bars, s = made.spec, where = made.at;
    var b = counts(s, R.BEATS[value]);
    var choices = [0.5, 1, 1.5, 2, 3, 4, 6].filter(function (x) {
      return knownBeats().map(function (k) { return counts(s, k); }).indexOf(x) >= 0 || x === b;
    });
    while (choices.length > 4) {       // keep the answer and the three nearest it
      var far = choices.reduce(function (a, x) { return Math.abs(x - b) > Math.abs(a - b) ? x : a; }, b);
      choices.splice(choices.indexOf(far), 1);
    }
    [1, 2, 4, 0.5].forEach(function (x) { if (choices.length < 3 && choices.indexOf(x) < 0) choices.push(x); });
    choices.sort(function (x, y) { return x - y; });
    return { kind: "value", bars: bars, meter: s.meter, at: where, rest: value.charAt(0) === "r", answer: b, options: choices,
      eighths: R.meter(s.meter).count === 0.5 };
  }
  // Which time signature a bar fits (shown with none): the lesson's time signatures, each a different length.
  function meterItem() {
    var all = lesson.meters, m = all[Math.floor(Math.random() * all.length)], quarters = R.meter(m).bar;
    var spec = { beats: quarters, meter: m, groups: ["q", "h", "ee", "rq"].concat(quarters >= 3 ? ["dh"] : []) };
    return { kind: "meter", bars: R.makeRhythm(spec, 1, Math.random), answer: m, options: all.slice() };
  }
  // What C and ¢ stand for: the same as 4/4 (common time) and 2/2 (cut time).
  function symbolItem(i) {
    var sign = i % 2 ? "C|" : "C";
    return { kind: "symbol", sign: sign, answer: sign === "C" ? "4/4" : "2/2", options: ["2/4", "4/4", "2/2"] };
  }
  // The note and rest values this lesson's questions can ask about (no eighths alone, no tied notes).
  function askable() {
    var out = [];
    (Array.isArray(lesson.rhythm) ? lesson.rhythm : [lesson.rhythm]).forEach(function (s) {
      s.groups.forEach(function (g) {
        R.GROUPS[g].forEach(function (v) { if (out.indexOf(v) < 0 && v !== "e") out.push(v); });
      });
    });
    return out;
  }
  function knownBeats() {
    var out = [];
    askable().concat(lesson.counting === "halves" ? ["e"] : []).forEach(function (v) {
      if (out.indexOf(R.BEATS[v]) < 0) out.push(R.BEATS[v]);
    });
    return out;
  }
  function questions(count) {
    var out = [], kinds = deck(lesson.questions, count);
    var values = deck(askable(), count), sizes = deck([-1, 0, 1], count);
    kinds.forEach(function (k, i) {
      out.push(k === "bar" ? barItem(i, sizes[i]) : k === "meter" ? meterItem(i)
        : k === "symbol" ? symbolItem(i) : valueItem(i, values[i]));
    });
    return out;
  }
  // A notes lesson's questions: kinds from a balanced deck, and each kind's answers from a balanced deck too.
  /** What js/staffq.js needs to know about the lesson: its clef and notes, and a key lesson's keys. */
  function questionCtx() {
    return lesson.clef ? { clef: lesson.clef, pool: lesson.notes, staff: window.FlameLessons.STAFF[lesson.clef], asks: lesson.asks,
      keys: lesson.keys, ladder: lesson.ladder } : null;
  }
  function noteQuestions(count) {
    var kinds = deck(lesson.questions, count), decks = {}, used = {};
    var ctx = questionCtx();
    lesson.questions.forEach(function (k) {
      var names = k === "findname" || k === "namekey" ? (lesson.newNames.length ? lesson.newNames : lesson.names) : lesson.names;
      decks[k] = deck(Q.wants(k, names, ctx), count);
      used[k] = 0;
    });
    return kinds.map(function (k) { return Q.make(k, decks[k][used[k]++], Math.random, lesson.names, ctx); });
  }
  // A Playing lesson's tunes: each made from the lesson's tunes, taken in turn
  // A key lesson's: its scale and a tune in the key, its hand on the key's 4th to 8th notes (a review takes a key
  // at random each time). from: which of the lesson's tunes comes first (Practise takes them in turn).
  function tuneItems(count, from) {
    var out = [];
    for (var i = 0; i < count; i++) {
      var spec = lesson.tunes[(i + (from || 0)) % lesson.tunes.length], tune, key = null;
      if (keyLesson()) {
        key = lesson.keys[Math.floor(Math.random() * lesson.keys.length)];
        var scale = window.FlameLessons.keyScale(key, lesson.clef);
        if (spec.scale) tune = { bars: [["q", "q", "q", "q"], ["q", "q", "q", "q"]], meter: spec.meter, pitches: scale };
        else {
          var handSpec = { notes: scale.slice(3) };
          Object.keys(spec).forEach(function (k) { if (k !== "notes") handSpec[k] = spec[k]; });
          tune = Tune.make(handSpec, Math.random);
        }
      } else tune = Tune.make(spec, Math.random);
      out.push({ kind: "tune", bars: tune.bars, pitches: tune.pitches, meter: tune.meter, bpm: spec.bpm,
        timed: !!spec.timed, hold: !!spec.hold, key: key, scale: !!spec.scale });
    }
    return out;
  }
  // Questions and tapping in turns: question, tapping, question, tapping...
  function mix(qs, taps) {
    var out = [];
    while (qs.length || taps.length) {
      if (qs.length) out.push(qs.shift());
      if (taps.length) out.push(taps.shift());
    }
    return out;
  }

  // ---- Your turn, Try, and Check
  // Your turn: a Learn page's own question or two (js/lessons.js's TURNS), unscored, the page's words still shown,
  // then on to the next page. It's the practice for what the page teaches.
  var turnPage = null;
  function startTurn(p) {
    stop();
    turnPage = p;
    phase = "try";
    var ctx = questionCtx();
    begin(lesson.learn[p].turn.map(function (q, i) {
      if (q[0] === "value") return valueItem(i, q[1]);
      if (q[0] === "bar") return barItem(i, q[1]);
      if (q[0] === "meter") return meterItem(i);
      if (q[0] === "symbol") return symbolItem(q[1] === "C" ? 0 : 1);
      return Q.make(q[0], q[1], Math.random, lesson.names, ctx);
    }));
  }
  function endTurn() {
    var p = turnPage;
    turnPage = null;
    if (p < lesson.learn.length - 1) return showLearn(p + 1, true);
    if (practises()) return startTry();
    endTry();                          // the last page's turn: ready for the Check?
  }
  // Try (lessons that play): one rhythm or tune at a time, as many as the learner likes: Listen, Try this again,
  // Another one, and Start the check whenever they're ready. After two good tries, it says they're ready.
  var goodTries = 0;
  function tryItem(i) { return playLesson() || keyLesson() ? tuneItems(1, i)[0] : tapItem(i); }
  function startTry() {
    phase = "try";
    goodTries = 0;
    begin([tryItem(0)]);
  }
  /** A rhythm or tune in Try is done: its buttons, and the nudge to the Check after two good ones. */
  function triedOne(score) {
    if (score >= 0.8) goodTries += 1;
    $("after").hidden = false;
    $("again-tap").hidden = false;
    $("go-on").textContent = t("another_one");
    $("to-check").hidden = false;
    if (goodTries >= 2) {
      $("feedback").textContent += " " + t("try_ready");
      focus($("to-check"));
    } else focus($("go-on"));
  }
  $("to-check").addEventListener("click", startCheck);
  function startCheck() {
    stop();
    turnPage = null;
    phase = "check";
    var taps = [], list;
    if (notesLesson()) list = noteQuestions(lesson.check.questions);
    else if (playLesson()) list = tuneItems(lesson.check.tunes);
    else if (keyLesson()) list = mix(noteQuestions(lesson.check.questions), tuneItems(lesson.check.tunes));
    else {
      for (var i = 0; i < lesson.check.taps; i++) taps.push(tapItem(i));
      list = mix(questions(lesson.check.questions), taps);
    }
    EduGame.start({ board: lesson.id }).then(function () { begin(list); });
  }
  function begin(list) {
    items = list; n = 0; points = 0; rights = [];
    phaseWords();
    var turn = turnPage !== null;
    $("turn-text").hidden = !turn;
    if (turn) rich($("turn-text"), t(lesson.learn[turnPage].text));
    screen("work");
    picture();
    next();
  }
  function phaseWords() {
    var turn = turnPage !== null;
    $("phase").textContent = t(turn ? "phase.turn" : phase === "try" ? "phase.try" : "phase.check");
    $("phase-about").textContent = t(turn ? "phase.turn_about" : phase === "try" ? "phase.try_about" : "phase.check_about");
  }

  function progressWords() {
    var tries = phase === "try" && turnPage === null;
    $("progress").textContent = tries ? t("try_count", { n: n }) : t("progress", { n: n, total: items.length });
    whereNotes(n, tries ? 0 : items.length);
    $("phase-about").hidden = n > 1;       // (said once, on the first)
  }
  function next() {
    stop();
    item = items[n];
    n += 1;
    progressWords();
    var plays = playedOn(item), shows = plays || !!(item.lit && item.lit.length);
    view(plays ? "bottom" : "side");
    hush();
    face("waiting");
    $("to-check").hidden = true;
    $("go-on").textContent = t("next");
    $("marks").textContent = "";
    $("answers").textContent = "";
    $("count").textContent = "";
    $("after").hidden = true;
    $("tap-box").hidden = item.kind !== "tap" && !(item.kind === "tune" && item.timed);
    $("tap").hidden = item.kind !== "tap";
    // The piano is there when it's what the learner plays, or has keys to look at: not for a question about the staff
    // alone. Played, it's in the dark part, under the staff.
    if ((notesLesson() || playLesson() || keyLesson()) && lesson.piano && shows) {
      $(plays ? "play" : "work-piano-slot").appendChild($("piano"));
      showPiano();
    } else piano.hide();
    if (item.kind === "tap") showTap();
    else if (item.kind === "tune") showTune();
    else if (RHYTHM_ITEMS[item.kind]) showQuestion();
    else showNoteQuestion();
    // Screen readers: the question is read (by the focus moving to it, or else EduGame.prompt), and it describes
    // the buttons and the piano, so their "where am I" key reads it again.
    var moved = focus($("question"));
    var controls = Array.prototype.slice.call($("answers").querySelectorAll("button"));
    if (piano.active) controls.push($("piano").querySelector(".piano-keys"));
    if (item.kind === "tap") controls.push($("tap"));
    if (item.kind === "tune" && item.timed) controls.push($("tap-start"));
    EduGame.prompt($("question"), { controls: controls, text: moved ? "" : null });
  }

  /** Is it played (the piano or Tap), or answered with a button? */
  function playedOn(q) { return q.kind === "tap" || q.kind === "tune" || !RHYTHM_ITEMS[q.kind] && !q.options; }

  function showQuestion() {
    var q = item;
    if (q.kind === "bar") {
      $("question").textContent = q.meter ? t("q.bar_in", { meter: meterText(q.meter) }) : t("q.bar");
      draw($("music"), R.toAbc(q.bars, "none"), t("music.bar"));
    } else if (q.kind === "meter") {
      $("question").textContent = t("q.meter");
      draw($("music"), R.toAbc(q.bars, "4/4", { hideMeter: true }), t("music.bar"));
    } else if (q.kind === "symbol") {
      $("question").textContent = t("q.symbol");
      draw($("music"), "X:1\nM:" + q.sign + "\nL:1/8\nK:C clef=perc stafflines=1\nx8 |]\n", t("music.time_signature"), 150);
    } else {
      $("question").textContent = t(q.eighths ? (q.rest ? "q.value_rest_counts" : "q.value_note_counts")
        : q.rest ? "q.value_rest" : "q.value_note");
      draw($("music"), R.toAbc(q.bars, q.meter, { mark: q.at }), t("music.rhythm_marked"));
      mark($("music"), q.at, "ask", true);
    }
    $("hint").textContent = helpOn() ? rhythmHint(q) : "";
    q.options.forEach(function (o, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "answer";
      b.setAttribute("data-answer", String(o));
      b.setAttribute("data-number", String(i + 1));
      b.textContent = typeof o === "string" ? meterText(o) : beatsText(o);
      b.addEventListener("click", function () { answer(o, b); });
      $("answers").appendChild(b);
    });
    $("music").setAttribute("data-answer", String(q.answer));   // for the tests
  }
  EduGame.arrowNav($("answers"), "button.answer", { numbers: true });

  function answer(value, button) {
    if (item.done) return;
    var rhythm = !!RHYTHM_ITEMS[item.kind];
    var ok = rhythm ? value === item.answer : Q.right(item, value);
    if (phase === "try" && !ok) {        // Try: say so, and let them try again
      button.disabled = true;
      button.classList.add("bad");
      hint(rhythm ? rhythmHint(item) : hintFor(item));
      say(t("not_quite"), "bad", rhythm ? rhythmHint(item) : hintFor(item));
      return;
    }
    item.done = true;
    if (ok) points += 1;
    rights.push(ok);
    button.classList.add(ok ? "good" : "bad");
    if (!ok) {
      Array.prototype.forEach.call($("answers").querySelectorAll("button.answer"), function (b) {
        if (b.getAttribute("data-answer") === String(item.answer)) b.classList.add("good");
      });
    }
    say(ok ? t("right") : rhythm ? t("wrong", { answer: typeof item.answer === "string" ? meterText(item.answer) : beatsText(item.answer) }) : t("wrong_answer", { answer: inSentence(item, item.answer) }), ok ? "good" : "bad");
    setTimeout(advance, ok ? 700 : 1800);
  }
  // ---- The notes lessons' questions
  function questionText(q) {
    switch (q.kind) {
      case "whichline": return t(q.say === "line" ? "q.whichline_line" : "q.whichline_space");
      case "group": return t(q.say === 2 ? "q.group_two" : "q.group_three");
      case "findname": return t("q.findname", { name: t("note." + q.say) });
      case "playhalf": return t("q.playhalf." + q.say);
      case "findnote": return t("q.findnote", { name: t("note." + q.say) });
      case "playacc": return t("q.playacc", { name: signedName(q.say) });
      case "keyplay": return t("q.keyplay", { key: keyName(q.key) });
      default: return t("q." + q.kind);
    }
  }
  /** A note's name with its sign, from js/staffq.js's ids: "F#" is F♯ (fa♯ in French), "Bb" B♭, "F=" F♮. */
  function signedName(id) { return t("note." + id.charAt(0)) + { "#": "♯", "b": "♭", "=": "♮" }[id.charAt(1)]; }
  /** A major key's name, "G major" (sol majeur), from its id ("G", "Bb", "F#"). */
  function keyName(id) {
    var letter = t("note." + id.charAt(0)), sign = { "#": "♯", "b": "♭" }[id.charAt(1)] || "";
    return t("key.major", { name: letter + sign });
  }
  function hintFor(q) {
    if (q.kind === "keyname") return t(M.KEY_SIGNS[q.key] > 0 ? "hint.keyname_sharps" : M.KEY_SIGNS[q.key] < 0 ? "hint.keyname_flats" : "hint.keyname_none");
    if (q.kind === "readplay" || q.kind === "readname" || q.kind === "findnote") return t("hint.read_" + q.clef);
    return t("hint." + q.kind);
  }
  function optionText(q, o) {
    if (q.kind === "whichgroup") return t(o === 2 ? "a.two" : "a.three");
    if (q.kind === "namekey" || q.kind === "readname") return t("note." + o);
    if (q.kind === "nameblack") return signedName(o);
    if (q.kind === "keyname") return keyName(o);
    if (q.kind === "findnote") return t(["a.first", "a.second", "a.third"][o - 1]);
    if (typeof o === "number") return String(o);
    return t("a." + o);
  }
  /** An answer in the middle of a sentence: "The answer is a whole step." (note and key names keep their capitals). */
  function inSentence(q, o) {
    var text = optionText(q, o);
    return /^(whichgroup|findnote)$/.test(q.kind) || (typeof o === "string" && t("a." + o) === text) ? text.charAt(0).toLowerCase() + text.slice(1) : text;
  }
  function showNoteQuestion() {
    var q = item;
    q.played = [];
    $("question").textContent = questionText(q);
    if (q.clef) {
      drawClef($("music"), q.clef, q.notes, null, null, 175, q.key);
      if (q.notes.length === 1) mark($("music"), 0, "ask", true);       // the note it asks about
    }
    else if (q.positions) drawStaff($("music"), q.positions);
    else { $("music").textContent = ""; $("music").removeAttribute("data-abc"); }
    piano.clearAll();
    piano.keys(!byName(q));
    piano.light(q.lit || []);
    $("hint").textContent = helpOn() ? hintFor(q) : "";
    (q.options || []).forEach(function (o, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "answer" + (optionText(q, o).length > 4 ? " long" : "");
      b.setAttribute("data-answer", String(o));
      b.setAttribute("data-number", String(i + 1));
      b.textContent = optionText(q, o);
      b.addEventListener("click", function () { answer(o, b); });
      $("answers").appendChild(b);
    });
    // For the tests: the right button, or keys that answer it.
    if (q.options) { $("music").setAttribute("data-answer", String(q.answer)); $("music").removeAttribute("data-play"); }
    else { $("music").setAttribute("data-play", JSON.stringify(q.example)); $("music").removeAttribute("data-answer"); }
  }

  /** A note played on the piano: shown on the staff on a Learn page that mirrors, a note of a tune, or an answer. */
  function pianoNote(midi, time) {
    if (phase === "learn") {
      var ex = lesson.learn[page].example;
      if (!ex || !ex.mirror) return;
      if (lesson.clef) {                                        // named notes on the clef's staff
        drawClef($("learn-music"), lesson.clef, whiteName(midi) ? [whiteName(midi)] : []);
        return;
      }
      for (var p = -2; p <= 10; p++) if (Q.midiAt(p) === midi) drawStaff($("learn-music"), [p]);
      if (!Q.isWhite(midi)) drawStaff($("learn-music"), []);   // black keys come later (sharps and flats)
      return;
    }
    if (!$("work").hidden && item && item.kind === "tune") return tuneNote(midi, time);
    if ($("work").hidden || !item || item.done || !item.answer || !item.answer.ok) return;
    item.played.push(midi);
    hush();
    sing();
    if (item.answer.notes > 2 && noteEls($("music"))[item.played.length - 1]) {   // a row of notes: where you are
      noteEls($("music"))[item.played.length - 1].classList.add("now");
      pointAt($("music"), noteEls($("music"))[item.played.length]);
    }
    if (item.played.length < item.answer.notes) return;
    var ok = item.answer.ok(item.played);
    item.played = [];
    Array.prototype.forEach.call(noteEls($("music")), function (el) { el.classList.remove("now"); });
    pointAt($("music"), null);
    if (phase === "try" && !ok) {
      hint(hintFor(item));
      say(t("not_quite"), "bad", hintFor(item));
      return;
    }
    item.done = true;
    if (ok) points += 1;
    else {                                                    // the right key, lit
      piano.light(item.example, "good");
      hint(t("right_key"));
    }
    rights.push(ok);
    say(ok ? t("right") : t("not_quite"), ok ? "good" : "bad", ok ? "" : t("right_key"));
    setTimeout(advance, ok ? 700 : 2000);
  }

  // ---- Tunes (the Playing lessons)
  // Untimed (read): the game waits for each right key, lighting the note to play next. A note played right the
  // first time counts; a wrong key is marked, and the right key lights in Try (and in Check with help on).
  // Timed: Start plays a count-in and the metronome (play(), as for rhythms), and the keys played are judged at
  // the end (js/tune.js's judge): each note's own key, on time, held for long notes.
  function showTune() {
    var q = item;
    q.done = false;
    q.at = 0;
    q.hits = 0;
    q.missed = {};
    q.notes = Tune.notes(q);
    $("question").textContent = q.scale ? t("q.scale", { key: keyName(q.key) }) : t(q.timed ? "q.tune_time" : "q.tune_read");
    draw($("music"), Tune.toAbc(q, lesson.clef, q.key), t(lesson.clef === "bass" ? "music.tune_bass" : "music.tune_treble"), 290);
    $("music").removeAttribute("data-answer");
    piano.clearAll();
    $("hint").textContent = helpOn() ? t(q.scale ? "hint.scale" : q.key ? "hint.tune_key" : q.timed ? (q.hold ? "hint.tune_hold" : "hint.tune_time") : "hint.tune_read") : "";
    if (q.timed) {
      $("music").removeAttribute("data-play");
      $("tap-start").hidden = false;
      $("tap-listen").hidden = phase !== "try";
    } else {
      $("music").setAttribute("data-play", JSON.stringify(q.notes.map(function (n) { return n.midi; })));   // for the tests
      mark($("music"), q.notes[0].symbols[0], "now", true);
    }
  }
  function tuneNote(midi, time) {
    var q = item;
    if (q.timed) {
      if (playing && playing.tapping && playing.tune) playing.presses.push({ midi: midi, down: time, up: null });
      return;
    }
    if (q.done) return;
    var want = q.notes[q.at];
    if (midi !== want.midi) {
      q.missed[q.at] = true;
      piano.light([midi], "bad");
      setTimeout(function () { piano.light([], "bad"); }, 400);
      if (phase === "try" || helpOn()) piano.light([want.midi]);
      say(t("tune.wrong_key"), "bad", "", true);
      return;
    }
    if (!q.missed[q.at]) q.hits += 1;
    mark($("music"), want.symbols[0], "now", false);
    mark($("music"), want.symbols[0], q.missed[q.at] ? "bad" : "good", true);
    piano.light([]);
    piano.light([midi], "good");
    setTimeout(function () { piano.light([], "good"); }, 450);
    q.at += 1;
    if (q.at < q.notes.length) {
      mark($("music"), q.notes[q.at].symbols[0], "now", true);
      if (phase === "try") { bubble(t("right"), "good"); sing(); } else hush();
      return;
    }
    q.done = true;
    var score = q.hits / q.notes.length;
    rights.push(score >= 0.8);
    q.score = score;
    if (phase === "check") points += score;
    $("marks").textContent = q.notes.map(function (n, i) { return q.missed[i] ? "✗" : "✓"; }).join(" ");
    $("hint").textContent = "";
    report(t("tune.first", { hits: q.hits, total: q.notes.length }), score >= 0.8);
    if (phase === "try") return triedOne(score);
    setTimeout(advance, 2200);
  }
  function pianoRelease(midi, time) {
    if (!playing || !playing.tapping || !playing.tune) return;
    for (var i = playing.presses.length - 1; i >= 0; i--) {
      var p = playing.presses[i];
      if (p.midi === midi && p.up === null) { p.up = time; return; }
    }
  }

  // The phoenix says only how an answer was, in a few words ("Right!", "Not that key."), in his bubble. Everything else is
  // on the page: hints, and how a whole tune or rhythm went (report).
  function bubble(text, kind) {
    $("speech").insertBefore($("feedback"), null);
    $("speech").hidden = false;
    $("speech").className = "speech " + kind;
    $("feedback").textContent = text;
    $("feedback").className = "feedback " + kind;
    $("picture").classList.add("quiet");         // (on a phone the bubble goes where the picture is)
  }
  function hush() {
    $("speech").hidden = true;
    $("picture").classList.remove("quiet");
    $("feedback").textContent = "";
    $("feedback").className = "feedback";
  }
  function hint(text) { $("hint").textContent = text; }
  /** more: what screen readers hear after it. midway: a tune isn't done yet, so in the Check his face stays as it is. */
  function say(text, kind, more, midway) {
    clearTimeout(singing);
    bubble(text, kind);
    if (!midway || phase !== "check") face(kind === "good" ? "right" : "wrong", false);
    EduGame.say(more ? text + " " + more : text);
  }
  function report(text, good) {
    clearTimeout(singing);
    hush();
    $("report").appendChild($("feedback"));
    $("feedback").textContent = text;
    face(good ? "right" : "wrong", false);
    EduGame.say(text);
  }

  // Tapping: Start plays a count-in (a bar of clicks), then the rhythm with the metronome.
  function showTap() {
    $("question").textContent = t(lesson.id === "rhythm-1" ? "q.beat" : "q.tap");
    draw($("music"), R.toAbc(item.bars, item.meter), t("music.rhythm"));
    $("music").removeAttribute("data-answer");
    $("hint").textContent = helpOn() ? t("hint.tap") : "";
    $("tap-start").hidden = false;
    $("tap-listen").hidden = phase !== "try";
    $("tap").disabled = true;
  }
  $("tap-start").addEventListener("click", function () {
    $("tap-start").hidden = true;
    $("tap-listen").hidden = true;
    $("tap").disabled = false;
    focus(item.kind === "tune" ? $("piano").querySelector(".piano-keys") : $("tap"));
    play(item, $("music"), $("count"), true);
  });
  $("tap-listen").addEventListener("click", function () { play(item, $("music"), $("count"), false); });

  /** Plays a rhythm: a bar of clicks to count in, then the rhythm with the metronome. With `tapping`, the
      learner's presses are judged at the end; without, the notes sound (Listen). */
  function play(r, musicEl, countEl, tapping) {
    stop();
    if (!Sound.start()) return;
    // bpm counts the time signature's beat (a half note in cut time, a dotted quarter in 6/8); ms is a quarter
    // note's length, since note lengths and places are in quarter notes. An example can click faster (r.click:
    // 6/8's eighth notes, to start with).
    var info = R.meter(r.meter), barQ = info.bar, beatMs = 60000 / r.bpm, ms = beatMs / info.beat;
    var syms = R.symbols(r.bars), notes = r.pitches ? Tune.notes(r) : R.notes(r.bars);
    var hold = r.pitches ? !!r.hold : !!lesson.hold;
    var total = r.bars.length * barQ, first = Sound.now() + 0.5;
    var t0 = Sound.toPageTime(first);                 // the first count-in click, on the page's clock
    var barClicks = R.clicks(r.meter, r.click);
    for (var b = 0; b <= r.bars.length; b++) {        // a bar to count in, then each bar
      barClicks.forEach(function (c) { Sound.click(first + (b * barQ + c.at) * ms / 1000, c.strong, c.accent); });
    }
    var start = t0 + barQ * ms;                       // the rhythm's first beat
    if (!tapping && !r.clicksOnly) {
      notes.forEach(function (nt) {
        var when = first + (barQ + nt.at) * ms / 1000;
        Sound.note(r.pitches ? nt.midi : TONE, nt.beats * ms / 1000 * 0.9, when);
        if (r.pitches && piano.active) {           // the key lights as its note sounds
          var on = (Sound.toPageTime(when) - performance.now());
          showing.push(setTimeout(function () { piano.light([nt.midi]); sing(nt.beats * ms); }, Math.max(0, on)));
          showing.push(setTimeout(function () { piano.light([]); }, Math.max(0, on + nt.beats * ms * 0.9)));
        }
      });
    }
    playing = {
      tapping: tapping, musicEl: musicEl, countEl: countEl, ms: ms, beatMs: beatMs, barQ: barQ, meter: r.meter, syms: syms,
      start: start, end: start + total * ms, countIn: [], presses: [], shown: null,
      halves: (r.counting || lesson.counting) === "halves",
      tune: !!r.pitches,
      notesMs: notes.map(function (nt) {
        var at = start + nt.at * ms;
        // a note of two beats or more is held into its last beat (in cut time a whole note, in 6/8 a dotted half)
        return { at: at, end: at + nt.beats * ms, hold: hold && nt.beats >= 2 * info.beat,
          holdUntil: R.holdUntil(at, nt.beats / info.beat, beatMs),
          symbols: nt.symbols, midi: nt.midi };
      })
    };
    R.clicks(r.meter).forEach(function (c) { playing.countIn.push(t0 + c.at * ms); });   // the count-in's beats
    $("work").setAttribute("data-notes", JSON.stringify(playing.notesMs.map(function (x) {
      return x.midi === undefined ? [Math.round(x.at), Math.round(x.end)] : [Math.round(x.at), Math.round(x.end), x.midi];
    })));                                            // for the tests: when each note starts and ends (and its key)
    $("work").setAttribute("data-base", String(piano.base));
    $("work").setAttribute("data-count-in", playing.countIn.map(Math.round).join(","));
    requestAnimationFrame(frame);
  }

  function stop() {
    stopShowing();
    if (playing && playing.release) playing.release();
    playing = null;
  }

  // Counts as it plays ("1 2 3 4", "1 + 2 +", or 6/8's "1 2 3 4 5 6"), and lights each note as it comes.
  function frame() {
    var p = playing;
    if (!p) return;
    var now = performance.now(), beat = (now - p.start) / p.ms, count = "";
    if (now < p.start) {
      var c = (now - p.countIn[0]) / p.ms;              // the count-in counts as the time signature does
      count = c >= 0 ? R.countAt(p.meter, c % p.barQ, false) : "";
    } else if (now < p.end && (!p.tapping || phase === "try" || helpOn())) {
      count = R.countAt(p.meter, beat % p.barQ, p.halves);
      if (count === "+") count = t("count_and");
    }
    if (count !== p.shown) { p.shown = count; p.countEl.textContent = count; }
    p.syms.forEach(function (s) {
      mark(p.musicEl, s.index, "now", now >= p.start && beat >= s.at && beat < s.at + s.beats);
    });
    if (now > p.end + p.ms * 0.5) return finishPlay(p);
    requestAnimationFrame(frame);
  }

  function finishPlay(p) {
    pressUp(performance.now());        // a key still held: let go of it (and its sound)
    playing = null;
    p.syms.forEach(function (s) { mark(p.musicEl, s.index, "now", false); });
    p.countEl.textContent = "";
    if (!p.tapping) return;
    $("tap").disabled = true;
    var split = p.start - p.beatMs / 2;
    var counted = p.presses.filter(function (x) { return x.down < split; }).map(function (x) { return x.down; });
    if (counted.length >= 2) delay = M.tapDelay(p.countIn, counted, p.beatMs);
    var later = p.presses.filter(function (x) { return x.down >= split; });
    var r = p.tune ? Tune.judge(p.notesMs, later, delay) : R.judge(p.notesMs, later, delay);
    $("work").setAttribute("data-judged", JSON.stringify({ delay: Math.round(delay), results: r.results,
      notes: p.notesMs.map(function (x) { return [Math.round(x.at), Math.round(x.end), x.hold]; }),
      presses: p.presses.map(function (x) { return [Math.round(x.down), x.up === null ? null : Math.round(x.up)]; }) }));   // for the tests
    r.results.forEach(function (res, i) {
      p.notesMs[i].symbols.forEach(function (s) { mark(p.musicEl, s, res === "ok" ? "good" : "bad", true); });
    });
    $("marks").textContent = r.results.map(function (res) { return res === "ok" ? "✓" : "✗"; }).join(" ");
    var parts = [t(p.tune ? "tune.result" : "tap.result", { hits: r.hits, total: p.notesMs.length })];
    if (r.wrong) parts.push(t("tune.wrong", { n: r.wrong }));
    var short = r.results.filter(function (res) { return res === "short"; }).length;
    if (short) parts.push(t("tap.short", { n: short }));
    if (r.extra) parts.push(t(p.tune ? "tune.extra" : "tap.extra", { n: r.extra }));
    report(parts.join(" "), r.score >= 0.8);
    rights.push(r.score >= 0.8);
    item.done = true;
    item.score = r.score;
    if (phase === "check") points += r.score;
    if (phase === "try" && turnPage === null) return triedOne(r.score);
    $("after").hidden = false;
    $("again-tap").hidden = phase !== "try";
    focus($("go-on"));
  }

  // Presses: the Tap button, Space, or any letter key of the piano rows; held keys hold the note.
  // A press ends only the way it started: a key press when the key comes up, a tap when the finger or mouse
  // lifts or leaves the button. (Pressing a key shrinks the button a little, which can make the mouse
  // "leave" it: that mustn't end a key press.)
  function pressDown(time, by) {
    if (!playing || !playing.tapping || playing.held) return;
    playing.presses.push({ down: time, up: null });
    playing.held = by;
    playing.release = Sound.hold(TONE);
    sing();
    $("tap").classList.add("down");
  }
  function pressUp(time, by) {
    if (!playing || !playing.held || (by && playing.held !== by)) return;
    playing.held = false;
    playing.presses[playing.presses.length - 1].up = time;
    if (playing.release) playing.release();
    playing.release = null;
    $("tap").classList.remove("down");
  }
  function tapKey(e) {
    return e.code === "Space" || M.keyNote(e.code, 60) !== null;
  }
  $("tap").addEventListener("pointerdown", function (e) { e.preventDefault(); pressDown(e.timeStamp, "pointer"); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) {
    $("tap").addEventListener(ev, function (e) { pressUp(e.timeStamp, "pointer"); });
  });
  document.addEventListener("keydown", function (e) {
    if (!playing || !playing.tapping || playing.tune || e.ctrlKey || e.altKey || e.metaKey || !tapKey(e)) return;
    e.preventDefault();
    if (!e.repeat) pressDown(e.timeStamp, "key");
  });
  document.addEventListener("keyup", function (e) {
    if (playing && !playing.tune && tapKey(e)) { e.preventDefault(); pressUp(e.timeStamp, "key"); }
  });
  window.addEventListener("blur", function () { pressUp(performance.now()); });

  $("again-tap").addEventListener("click", function () {
    item.done = false;
    var keep = n - 1;
    n = keep;
    next();
  });
  $("go-on").addEventListener("click", function () {
    if (phase === "tried") { $("go-on").textContent = t("next"); return startCheck(); }
    if (phase === "try" && turnPage === null) { items.push(tryItem(items.length)); return next(); }   // another one
    advance();
  });

  function advance() {
    if (n < items.length) return next();
    if (turnPage !== null) return endTurn();
    if (phase === "try") return endTry();
    finish();
  }

  function endTry() {
    stop();
    view("side");
    hush();
    piano.hide();
    $("turn-text").hidden = true;
    whereNotes(items.length, items.length);
    $("question").textContent = t("try_done");
    $("music").textContent = "";
    $("answers").textContent = "";
    $("tap-box").hidden = true;
    $("hint").textContent = "";
    $("marks").textContent = "";
    $("after").hidden = false;
    $("again-tap").hidden = true;
    phase = "tried";
    $("go-on").textContent = t("start_check");
    focus($("go-on"));
  }

  function finish() {
    stop();
    var id = lesson.id, hadOne = !!results[id];
    var score = Math.round(points / items.length * 100), pass = score >= PASS;
    // passed: false keeps a round below the pass mark off the scoreboard, and the platform's status as it was.
    EduGame.finish({ score: score }, { passed: pass }).then(function (r) {
      if (r && r.kept) results[id] = r.kept;
      if (pass) EduGame.complete();
      last = { score: score, passed: pass, newBest: hadOne && !!(r && r.newBest) };
      screen("done");
      picture();
      showDone();
      focus($(pass ? "next-lesson" : "again"));
    });
  }

  function showDone() {
    if (!last) return;
    $("done-title").textContent = t(lesson.name);
    $("result").textContent = last.score + "%";
    $("to-pass").textContent = PASS + "%";
    $("pass-text").textContent = last.passed ? t("passed") : t("not_passed", { pass: PASS });
    var good = rights.filter(function (r) { return r; }).length;
    $("right-words").textContent = t("right_of", { n: good, total: rights.length });
    $("right-notes").textContent = "";
    $("right-notes").appendChild(window.FlameCounter(rights, rights.length));
    $("badge").textContent = "";
    $("badge").hidden = !last.passed;
    if (last.passed && EduGame.look) $("badge").appendChild(EduGame.look.badge(true));
    face(last.passed ? "won" : "lost");
    $("new-best").hidden = !last.newBest;
    var nxt = find(lesson.next), site = EduGame.site();
    // On the website, a button to the next lesson; in Kolibri, where a lesson can't open another, its name.
    $("next-lesson").hidden = !(site && site.next);
    $("next-name").textContent = nxt && !(site && site.next) ? t("next_named", { name: t(nxt.name) }) : "";
  }

  $("again").addEventListener("click", startCheck);
  $("relearn").addEventListener("click", function () { open(lesson, true); });
  $("next-lesson").addEventListener("click", function () {
    var site = EduGame.site();
    if (site && site.next) EduGame.goTo(site.next);
  });
  $("quit").addEventListener("click", function () {
    stop();
    if (phase === "check") EduGame.abandon();
    if (turnPage !== null) { var p = turnPage; turnPage = null; return showLearn(p, true); }   // back to its page
    open(lesson, true);
  });

  // The keys, in the list the ⌨ button opens.
  EduGame.addKeys({ id: "tap", title: "keys.tap_title", when: function () { return !$("work").hidden && !!item && item.kind === "tap"; }, keys: [
    { label: "keys.k_tap", does: "keys.t_tap" },
    { label: "keys.k_hold", does: "keys.t_hold" },
    { help: true }
  ] });
  // Answers: 1-7 (EduGame.arrowNav), and a note name's letter when the answer is a name (made again in each language).
  function answerKeys() {
    var letters = nameKeys(), rows = [
      { label: function () { return "1–" + Math.max(2, $("answers").querySelectorAll("button.answer").length); },
        does: "keys.t_answers" }];
    if (letters) {
      rows.push({ keys: STEPS.map(function (s) { return letters[s]; }),
        label: function () { return STEPS.map(function (s) { return t("note." + s); }).join(" "); },
        does: "keys.t_names", when: function () { return byName(item) && !item.done; },
        run: function (e) {
          var key = (e.key || "").toLowerCase();
          Array.prototype.forEach.call($("answers").querySelectorAll("button.answer"), function (b) {
            if (letters[b.getAttribute("data-answer")] === key && !b.disabled) b.click();
          });
        } });
    }
    rows.push({ help: true });
    EduGame.addKeys({ id: "answers", title: "keys.answers_title", when: function () { return !$("work").hidden && !!item && item.kind !== "tap" && item.kind !== "tune"; }, keys: rows });
  }
  answerKeys();
  // The piano's letters play it, except while a question is answered by name
  EduGame.addKeys({ id: "piano", title: "keys.piano", when: function () { return piano.active && piano.keysOn; }, keys: [
    { label: "keys.k_white", does: "keys.t_white" },
    { label: "keys.k_black", does: "keys.t_black" },
    { help: true }
  ] });

  EduGame.ready().then(function (info) {
    answerKeys();                      // in the learner's language, now it's loaded
    results = info.results || {};
    var pkg = EduGame.config.package, id = pkg && pkg.config && pkg.config.lesson;
    open(find(id) || LESSONS[0]);
  });
  // The learner chose another language in Options: redo the words made here.
  EduGame.on("languagechange", function () {
    answerKeys();
    if (!lesson) return;
    $("lesson-title").textContent = t(lesson.name);
    piano.relabel();
    if (!$("work").hidden && item && !RHYTHM_ITEMS[item.kind] && !item.done) showNoteQuestion();
    if (!$("learn").hidden) return showLearn(page);
    if (!$("done").hidden) return showDone();
    phaseWords();
    progressWords();
    if (turnPage !== null) rich($("turn-text"), t(lesson.learn[turnPage].text));
  });
})();
