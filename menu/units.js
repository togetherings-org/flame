/* Flame Music's menu: after the kit's menu.js has listed the lessons, a card for each unit, this shows one unit at a time, with a
   button for each in the dark part, a note or a rest for each lesson (js/counter.js), and each lesson's picture
   (menu/pictures/, drawn by tools/pictures.py), with the badge on it once the lesson's passed.

   The units that aren't showing are taken out of the page, so the kit's keys (1-9, the arrows) only reach the one that is. */
(function () {
  "use strict";
  var t = EduGame.t, KEEP = "flame.unit";
  function el(id) { return document.getElementById(id); }
  function make(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  /** "3 of 8 done" for some lessons, as the kit counts them (not reviews, or lessons to take or leave). */
  function count(lessons) {
    var list = lessons.filter(function (p) { var m = p.config.menu; return !m.review && !m.optional; });
    return { done: list.filter(function (p) { return p.done; }).length, total: list.length };
  }

  EduGame.ready().then(function () {
    var site = EduGame.site(), holder = el("egMenuCards");
    if (!site) return;
    var groups = site.menu.groups.map(function (g) { return g.id; }), units = {};
    var cards = Array.prototype.filter.call(holder.children, function (c) { return c.className.indexOf("eg-menu-card") >= 0; });

    // Each lesson's button is in the menu's order; its address says which lesson it is
    groups.forEach(function (id, i) {
      var lessons = site.packages.filter(function (p) { return p.config.menu.group === id; }), card = cards[i], n = count(lessons);
      units[id] = { card: card, lessons: lessons, next: !!card.querySelector(".eg-menu-item.next") };
      var order = lessons.slice();                 // the card has them by section, as pages.menu.headings orders those
      var headings = site.menu.headings || [];
      order.sort(function (a, b) {
        return (headings.indexOf(a.config.menu.heading) - headings.indexOf(b.config.menu.heading)) || (lessons.indexOf(a) - lessons.indexOf(b));
      });
      Array.prototype.forEach.call(card.querySelectorAll(".eg-menu-item"), function (button, k) { dress(button, order[k]); });
      // the unit's notes and rests, in its heading: or a section's own, where it has sections
      var sections = card.querySelectorAll(".eg-menu-heading");
      if (!sections.length) notes(card.querySelector(".eg-menu-top"), n);
      Array.prototype.forEach.call(sections, function (h, k) {
        var ids = headings.filter(function (x) { return order.some(function (p) { return p.config.menu.heading === x; }); });
        notes(h, count(order.filter(function (p) { return p.config.menu.heading === ids[k]; })));
      });
      var b = make("button", "unit");
      b.type = "button";
      b.appendChild(make("span", "unit-name", t("menu." + id + "_heading")));
      b.appendChild(make("span", "unit-done", t("progress", { n: n.done, total: n.total })));
      b.addEventListener("click", function () { show(id, true); });
      units[id].button = b;
      el("units").appendChild(b);
    });

    function notes(line, n) {
      var words = line.querySelector(".eg-menu-done");
      if (words) words.parentNode.insertBefore(window.FlameCounter(n.done, n.total), words);
    }
    /** A lesson's picture, its number before its name, and the badge once it's passed. */
    function dress(button, pkg) {
      var mark = button.querySelector(".eg-menu-mark"), name = button.querySelector(".eg-menu-name");
      var number = button.getAttribute("data-number"), box = make("span", "tile"), img = make("img");
      if (pkg.config.menu.review) { button.className += " review"; return; }      // (a review keeps its star)
      img.alt = "";
      img.src = "menu/pictures/" + pkg.id + ".svg";
      box.appendChild(img);
      if (pkg.done && EduGame.look) box.appendChild(EduGame.look.badge());
      if (mark) {
        number = number || mark.textContent;
        mark.parentNode.replaceChild(box, mark);
      }
      if (number && name) name.insertBefore(document.createTextNode(number + ". "), name.firstChild);
    }

    function show(id, chosen) {
      while (holder.firstChild) holder.removeChild(holder.firstChild);
      holder.appendChild(units[id].card);
      groups.forEach(function (g) {
        if (g === id) units[g].button.setAttribute("aria-current", "true"); else units[g].button.removeAttribute("aria-current");
      });
      if (!chosen) return;
      try { window.sessionStorage.setItem(KEEP, id); } catch (e) { /* storage blocked */ }
      window.scrollTo(0, 0);
    }
    // On a phone the header's buttons go under the units, however tall those are (menu/look.css)
    function measure() { document.body.style.setProperty("--band", el("units").getBoundingClientRect().bottom + window.pageYOffset + 12 + "px"); }
    window.addEventListener("resize", measure);
    document.addEventListener("edugame:textsizechange", measure);
    setTimeout(measure, 0);
    // First the unit they were looking at, then the one with "Next"
    var last = null;
    try { last = window.sessionStorage.getItem(KEEP); } catch (e) { /* storage blocked */ }
    show(units[last] ? last : groups.filter(function (g) { return units[g].next; })[0] || groups[0]);
    if (EduGame.look) EduGame.look.face(el("mascot"), "waiting", true);
  });
})();
