/* How far the learner is, in music: a quarter note for each one done, and a quarter rest for each one still to do, on one line.
   Bars of four, or of three when that fits the number, and a double bar at the end. Decoration: the words beside it
   ("3 of 8 done") say the same, so it's hidden from screen readers.

   FlameCounter(done, total) -> an <svg>. done: how many, or a list of true and false (which questions were right).
   The two signs are Bravura's (SIL Open Font License), as in tools/picture_parts.json. */
(function (root) {
  "use strict";
  var NOTE = "M97 -125C186 -125 295 -43 295 42C295 93 255 125 198 125C88 125 0 44 0 -42C0 -94 43 -125 97 -125Z";
  var REST = "M78 -38C94 -58 108 -77 121 -98C123 -102 127 -110 127 -112C127 -113 127 -115 126 -116C124 -120 120 -121 115 -121C111 -121 103 -119 99 -118C98 -118 96 -118 95 -118L87 -115C35 -115 1 -162 1 -211C1 -261 44 -310 117 -366C125 -372 135 -375 143 -375C150 -375 157 -373 158 -369C159 -366 160 -364 160 -362C160 -353 152 -345 144 -338C131 -338 120 -311 118 -302C115 -294 114 -285 114 -276C114 -235 135 -203 177 -203C206 -203 239 -214 256 -220L257 -221C261 -222 263 -222 265 -222C268 -222 270 -221 270 -218C270 -206 244 -173 233 -161C195 -115 164 -78 164 -22C164 -21 164 -20 164 -19L165 -12C165 -11 165 -10 165 -9C169 49 205 97 231 138C234 143 235 148 235 153C235 163 231 172 231 172C231 172 83 348 66 365C61 370 54 373 48 373C38 373 28 366 28 352C28 347 29 342 32 336C36 325 93 274 93 202C93 165 78 122 33 75C23 65 19 54 19 46C19 32 29 22 29 22Z";
  root.FlameCounter = function (done, total) {
    var per = total % 4 && total % 3 === 0 ? 3 : 4, x = 46, d = "", signs = "";
    for (var i = 0; i < total; i++) {
      var on = typeof done === "number" ? i < done : !!done[i];
      // (the signs are drawn at 250 units to a staff space; .24 of that here)
      signs += '<path transform="translate(' + (x - (on ? 35 : 32)) + ' 0) scale(.24 -.24)" d="' + (on ? NOTE : REST) + '"/>';
      if (on) d += "M" + (x + 32) + " -10V-180";
      x += 102;
      if ((i + 1) % per === 0 && i + 1 < total) { d += "M" + (x - 47) + " -60V60"; x += 14; }
    }
    var end = x - 43, w = end + 26, svg = document.createElement("span");
    svg.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" class="counter" aria-hidden="true" viewBox="0 -192 ' + w + ' 290" style="aspect-ratio: ' +
      w + ' / 290" fill="currentColor"><path d="M0 0H' + (w - 2) + '" stroke="currentColor" stroke-width="5" opacity=".6"/><path d="' + d +
      '" stroke="currentColor" stroke-width="8" fill="none"/><path d="M' + end + ' -60V60" stroke="currentColor" stroke-width="6"/><path d="M' +
      (end + 17) + ' -60V60" stroke="currentColor" stroke-width="13"/>' + signs + "</svg>";
    return svg.firstChild;
  };
})(this);
