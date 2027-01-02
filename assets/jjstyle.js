/* Baihe Book — header & tab ala Baihe JJWXC, mode terang/gelap. */
(function () {
  "use strict";
  var KEY = "baihe-book-theme";
  var root = document.documentElement;
  var script = document.currentScript;
  var base = script ? new URL("../", script.src) : new URL("./", location.href);
  var inRak = /\/rak\/[^\/]*$/.test(location.pathname);
  var pre = inRak ? "../" : "./";

  function apply(theme) {
    var dark = theme === "dark";
    root.setAttribute("data-theme", dark ? "dark" : "light");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#171214" : "#82304a");
    var b = document.getElementById("bb-theme-toggle");
    if (b) {
      var label = dark ? "Aktifkan mode terang" : "Aktifkan mode gelap";
      b.setAttribute("aria-label", label); b.setAttribute("title", label);
      b.setAttribute("aria-pressed", dark ? "true" : "false");
    }
  }
  var saved = "light";
  try { if (localStorage.getItem(KEY) === "dark") saved = "dark"; } catch (e) {}
  apply(saved);
  window.addEventListener("storage", function (e) { if (e.key === KEY || e.key === null) { var t = "light"; try { if (localStorage.getItem(KEY) === "dark") t = "dark"; } catch (x) {} apply(t); } });

  function pageInput() {
    var list = document.querySelectorAll('#q, #aq, .gy-wrap input[type="search"]');
    for (var i = 0; i < list.length; i++) if (list[i].id !== "bb-query" && !list[i].disabled) return list[i];
    return null;
  }
  function setValue(input, v) {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, v);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function headerH() { var h = document.querySelector(".bb-top"); return h ? h.getBoundingClientRect().height : 0; }
  function reveal(input) {
    var hh = headerH();
    var top = input.getBoundingClientRect().top;
    if (top < hh + 8 || top > window.innerHeight - 100) window.scrollTo({ top: Math.max(0, top + window.scrollY - hh - 14), behavior: "auto" });
  }

  function mount() {
    if (document.querySelector(".bb-top")) return;
    var file = location.pathname.split("/").pop() || "index.html";
    if (inRak) file = "rak";
    var cur = file === "penulis.html" ? "penulis" : file === "galeri.html" ? "galeri" : file === "rak" ? "rak" : "beranda";
    var tabs = [["beranda", "index.html", "Beranda"], ["rak", "index.html#daftar-rak", "Rak Tematik"], ["penulis", "penulis.html", "Penulis"], ["galeri", "galeri.html", "Galeri"]];
    var nav = tabs.map(function (t) { return '<a href="' + pre + t[1] + '"' + (t[0] === cur ? ' aria-current="page"' : "") + (t[0] === "rak" ? ' id="bb-tab-rak"' : "") + '>' + t[2] + '</a>'; }).join("");
    var moon = '<svg class="bb-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"/></svg>';
    var sun = '<svg class="bb-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    var ph = cur === "beranda" || cur === "rak" ? "Cari nama rak…" : cur === "penulis" ? "Cari penulis…" : "Cari judul, penulis…";
    var el = document.createElement("header");
    el.className = "bb-top";
    el.innerHTML = '<div class="bb-top-in">' +
      '<a class="bb-brand" href="' + pre + 'index.html"><span class="bb-logo" aria-hidden="true"><img src="' + pre + 'favicon.svg?v=2" alt="" width="33" height="33"></span><span class="bb-name">Baihe <em>Book</em></span></a>' +
      '<form class="bb-search" id="bb-form" role="search"><label class="bb-sr" for="bb-query">Cari</label><input id="bb-query" type="search" placeholder="' + ph + '" autocomplete="off"><button type="submit" aria-label="Cari">Cari</button></form>' +
      '<button type="button" class="bb-toggle" id="bb-theme-toggle">' + moon + sun + '</button>' +
      '</div><nav class="bb-nav" aria-label="Navigasi utama">' + nav + '</nav>';
    document.body.insertBefore(el, document.body.firstChild);
    apply(root.getAttribute("data-theme"));

    document.getElementById("bb-theme-toggle").addEventListener("click", function () {
      var t = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      apply(t);
      try { localStorage.setItem(KEY, t); } catch (e) {}
    });

    var form = document.getElementById("bb-form"), query = document.getElementById("bb-query");
    function run(v, focus) {
      var input = pageInput();
      if (!input) return false;
      setValue(input, v);
      if (focus) reveal(input);
      return true;
    }
    query.addEventListener("input", function () { run(query.value, false); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (run(query.value, true)) { query.blur(); return; }
      try { sessionStorage.setItem("baihe-book-cari", query.value); } catch (x) {}
      location.href = pre + "galeri.html";
    });
    document.addEventListener("input", function (e) { if (e.target !== query && e.target === pageInput()) query.value = e.target.value; });

    var rakTab = document.getElementById("bb-tab-rak");
    function markRak(on) {
      var links = el.querySelectorAll(".bb-nav a");
      for (var i = 0; i < links.length; i++) links[i].removeAttribute("aria-current");
      links[on ? 1 : 0].setAttribute("aria-current", "page");
    }
    if (cur === "beranda" && rakTab) {
      rakTab.addEventListener("click", function (e) {
        var t = document.getElementById("daftar-rak");
        if (!t) return;
        e.preventDefault();
        window.scrollTo({ top: Math.max(0, t.getBoundingClientRect().top + window.scrollY - headerH() - 6), behavior: "auto" });
        try { history.replaceState(null, "", "#daftar-rak"); } catch (x) {}
        markRak(true);
      });
      el.querySelectorAll(".bb-nav a")[0].addEventListener("click", function (e) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "auto" });
        try { history.replaceState(null, "", location.pathname); } catch (x) {}
        markRak(false);
      });
      if (location.hash === "#daftar-rak") setTimeout(function () { rakTab.click(); }, 50);
    }

    var pending = null;
    try { pending = sessionStorage.getItem("baihe-book-cari"); } catch (x) {}
    if (pending !== null) {
      try { sessionStorage.removeItem("baihe-book-cari"); } catch (x) {}
      var tries = 0, timer = setInterval(function () {
        tries++;
        if (pageInput()) { clearInterval(timer); query.value = pending; run(pending, true); }
        else if (tries > 50) clearInterval(timer);
      }, 100);
    }
    var pq = /[?&]q=([^&]*)/.exec(location.search);
    if (pq && pageInput()) { var v = decodeURIComponent(pq[1].replace(/\+/g, " ")); query.value = v; run(v, false); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
