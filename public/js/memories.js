/*
 * Memories: small enhancements for the Composition theme.
 * - Light / dark toggle (remembered on this device).
 * - Floating photos: one random poster from each category on every visit.
 * - Keep exploring: three videos picked on every visit, one per category
 *   where possible, never the current, Previous or Next video, favouring
 *   videos this visitor has not opened yet on this device.
 * - Category tabs on phones.
 * Everything here is optional: without JavaScript the page still works.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  var THEME_KEY = "memories-theme";
  var WATCHED_KEY = "memories-watched";

  function store(key, value) {
    try {
      if (value === undefined) return window.localStorage.getItem(key);
      window.localStorage.setItem(key, value);
    } catch (e) {
      return null;
    }
    return null;
  }

  /* ---------- Theme ---------- */

  function currentTheme() {
    var set = root.getAttribute("data-theme");
    if (set === "light" || set === "dark") return set;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function labelToggles() {
    var label = currentTheme() === "dark" ? "Switch to light mode" : "Switch to dark mode";
    var buttons = document.querySelectorAll("[data-theme-toggle]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute("aria-label", label);
      buttons[i].setAttribute("title", label);
    }
  }

  document.addEventListener("click", function (e) {
    var button = e.target.closest && e.target.closest("[data-theme-toggle]");
    if (!button) return;
    var next = currentTheme() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    store(THEME_KEY, next);
    labelToggles();
  });

  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) mq.addEventListener("change", labelToggles);
  }
  labelToggles();

  /* ---------- Data ---------- */

  var memories = [];
  var dataEl = document.getElementById("memories-data");
  if (dataEl) {
    try { memories = JSON.parse(dataEl.textContent) || []; } catch (e) { memories = []; }
  }

  function randomItem(list) {
    return list.length ? list[Math.floor(Math.random() * list.length)] : null;
  }

  function inCategory(list, category) {
    return list.filter(function (m) { return m.category === category; });
  }

  function categories() {
    var seen = [];
    memories.forEach(function (m) { if (seen.indexOf(m.category) === -1) seen.push(m.category); });
    return seen;
  }

  /* ---------- Floating photos ---------- */

  var slots = document.querySelectorAll("[data-photo-slot]");
  for (var s = 0; s < slots.length; s++) {
    var pick = randomItem(inCategory(memories, slots[s].getAttribute("data-photo-slot")).filter(function (m) { return m.poster; }));
    if (!pick) continue;
    var img = document.createElement("img");
    img.src = pick.poster;
    img.alt = "";
    img.decoding = "async";
    slots[s].appendChild(img);
  }

  /* ---------- Watched videos (this device only) ---------- */

  var watched = [];
  try { watched = JSON.parse(store(WATCHED_KEY) || "[]"); } catch (e) { watched = []; }
  if (!Array.isArray(watched)) watched = [];

  /* ---------- Keep exploring ---------- */

  var explore = document.querySelector("[data-explore]");
  var template = document.getElementById("explore-card");
  if (explore && template && template.content) {
    var current = explore.getAttribute("data-current");
    var exclude = (explore.getAttribute("data-exclude") || "").split(" ");
    var pool = memories.filter(function (m) { return exclude.indexOf(m.url) === -1; });
    var unwatched = function (list) { return list.filter(function (m) { return watched.indexOf(m.url) === -1; }); };
    var picks = [];

    // One per category, in the site's category order, favouring unwatched.
    var cats = categories();
    var order = ["Together", "Chloe", "Brian"].filter(function (c) { return cats.indexOf(c) !== -1; })
      .concat(cats.filter(function (c) { return ["Together", "Chloe", "Brian"].indexOf(c) === -1; }));
    for (var c = 0; c < order.length && picks.length < 3; c++) {
      var inCat = inCategory(pool, order[c]);
      var choice = randomItem(unwatched(inCat)) || randomItem(inCat);
      if (choice) picks.push(choice);
    }
    // Fill any gaps from whatever is left.
    while (picks.length < 3) {
      var rest = pool.filter(function (m) { return picks.indexOf(m) === -1; });
      var extra = randomItem(unwatched(rest)) || randomItem(rest);
      if (!extra) break;
      picks.push(extra);
    }

    picks.forEach(function (m) {
      var card = template.content.firstElementChild.cloneNode(true);
      card.classList.add("k-" + (m.color || "red"));
      card.href = m.url;
      var im = card.querySelector("img");
      if (m.poster) {
        im.src = m.poster;
        im.alt = "Poster for " + m.title;
      } else {
        im.remove();
      }
      card.querySelector(".t").textContent = m.title;
      explore.appendChild(card);
    });

    // Remember this video as watched on this device.
    if (current && watched.indexOf(current) === -1) {
      watched.push(current);
      store(WATCHED_KEY, JSON.stringify(watched.slice(-200)));
    }
  }

  /* ---------- Category tabs (shown on phones) ---------- */

  var tabs = document.querySelectorAll("[data-tab]");
  function activate(id, focus) {
    var found = false;
    for (var t = 0; t < tabs.length; t++) {
      var on = tabs[t].getAttribute("data-tab") === id;
      if (on) found = true;
      tabs[t].setAttribute("aria-selected", on ? "true" : "false");
      tabs[t].tabIndex = on ? 0 : -1;
      if (on && focus) tabs[t].focus();
      var section = document.getElementById(tabs[t].getAttribute("data-tab"));
      if (section) section.classList.toggle("is-active", on);
    }
    return found;
  }
  if (tabs.length) {
    for (var t = 0; t < tabs.length; t++) {
      tabs[t].addEventListener("click", function () { activate(this.getAttribute("data-tab")); });
      tabs[t].addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        var list = Array.prototype.slice.call(tabs);
        var i = list.indexOf(this) + (e.key === "ArrowRight" ? 1 : -1);
        i = (i + list.length) % list.length;
        activate(list[i].getAttribute("data-tab"), true);
        e.preventDefault();
      });
    }
    var fromHash = function () {
      var id = window.location.hash.slice(1);
      if (id && activate(id)) {
        var tablist = document.querySelector(".tabs");
        if (tablist && window.getComputedStyle(tablist).display !== "none") tablist.scrollIntoView();
      }
    };
    window.addEventListener("hashchange", fromHash);
    fromHash();
    if (!window.location.hash) activate(tabs[0].getAttribute("data-tab"));
  }

  /* ---------- Long titles: shrink until every word fits on its line ---------- */
  var fitEls = document.querySelectorAll("[data-fit]");
  function fit() {
    for (var f = 0; f < fitEls.length; f++) {
      var el = fitEls[f];
      el.style.fontSize = "";
      var size = parseFloat(window.getComputedStyle(el).fontSize);
      while (el.scrollWidth > el.clientWidth + 1 && size > 16) {
        size -= 2;
        el.style.fontSize = size + "px";
      }
    }
  }
  if (fitEls.length) {
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    var fitTimer;
    window.addEventListener("resize", function () {
      clearTimeout(fitTimer);
      fitTimer = setTimeout(fit, 120);
    });
  }
})();
