/* Daftar Pustaka · Baihe Book — Etalase Penulis. */
(function (global) {
  "use strict";
  var PAGE = 24;
  var PAL = ["var(--cover-1)", "var(--cover-2)", "var(--cover-3)", "var(--cover-4)", "var(--cover-5)", "var(--cover-6)", "var(--cover-7)", "var(--cover-8)", "var(--cover-9)", "var(--cover-10)"];
  var A = [], S = { q: "", sort: "count", page: 1 }, cache = {}, listScroll = 0, cur = null;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(n) { return Number(n || 0).toLocaleString("id-ID"); }
  function range(a) { return a.pmax ? (a.pmin === a.pmax ? fmt(a.pmin) : fmt(a.pmin) + "–" + fmt(a.pmax)) + " hal." : "—"; }
  function filtered() {
    var q = S.q.trim().toLowerCase();
    var l = q ? A.filter(function (a) { return a._b.indexOf(q) >= 0; }) : A.slice();
    l.sort(S.sort === "likes" ? function (x, y) { return (y.l - x.l) || (y.c - x.c); } : function (x, y) { return (y.c - x.c) || (y.l - x.l); });
    return l;
  }
  function card(a) {
    var sp = a.sp.map(function (i, k) { return '<i style="--sc:' + PAL[i] + ";--sh:" + (78 + (k * 37) % 22) + '%"></i>'; }).join("");
    return '<button type="button" class="au" data-k="' + a.k + '"><span class="au-sp" aria-hidden="true">' + sp + '</span><span class="au-b"><span class="au-n">' + esc(a.n) + "</span>" +
      '<span class="au-m"><b>' + fmt(a.c) + " novel</b> · ♥ " + fmt(a.l) + " · " + range(a) + "</span>" +
      '<span class="au-tags">' + a.top.map(function (t) { return '<span class="au-tag">' + esc(t) + "</span>"; }).join("") + "</span></span><span class=\"gy-go\">›</span></button>";
  }
  function render(scroll) {
    var l = filtered(), pages = Math.max(1, Math.ceil(l.length / PAGE));
    if (S.page > pages) S.page = pages;
    var st = (S.page - 1) * PAGE, sl = l.slice(st, st + PAGE);
    $("alist").innerHTML = sl.length ? sl.map(card).join("") : '<div class="gy-empty">Tidak ada penulis yang cocok.</div>';
    $("acnt").textContent = l.length ? "Menampilkan " + (st + 1) + "–" + (st + sl.length) + " dari " + fmt(l.length) + " penulis" : "0 penulis cocok";
    $("apager").innerHTML = pages > 1 ? '<button type="button" data-ap="prev"' + (S.page <= 1 ? " disabled" : "") + '>← Sebelumnya</button><span>Halaman ' + S.page + " / " + pages + '</span><button type="button" data-ap="next"' + (S.page >= pages ? " disabled" : "") + ">Berikutnya →</button>" : "";
    if (scroll) global.scrollTo(0, Math.max(0, $("acnt").getBoundingClientRect().top + global.scrollY - 90));
  }
  function byKey(k) { for (var i = 0; i < A.length; i++) if (A[i].k === k) return A[i]; return null; }
  function showListView() {
    cur = null;
    $("pvMini").hidden = true; $("pvList").hidden = false;
    global.scrollTo(0, listScroll);
  }
  function openAuthor(k) {
    var a = byKey(k);
    if (!a) { showListView(); return; }
    cur = k;
    $("pvList").hidden = true; $("pvMini").hidden = false;
    $("pmName").textContent = a.n;
    $("pmMeta").textContent = fmt(a.c) + " novel · ♥ " + fmt(a.l) + " suka · " + range(a) + (a.top.length ? " · " + a.top.join(", ") : "");
    $("app").innerHTML = '<div class="gy-loading">Memuat rak mini…</div>';
    global.scrollTo(0, Math.max(0, $("pvMini").getBoundingClientRect().top + global.scrollY - 8));
    var got = cache[a.bk] ? Promise.resolve(cache[a.bk]) : fetch("data/penulis/" + a.bk + ".json").then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).then(function (j) { cache[a.bk] = j; return j; });
    got.then(function (j) {
      if (cur !== k) return;
      global.BBShelf.show((j[k] || []).map(function (b) { return Object.assign({}, b); }), "Rak Mini · " + a.n);
    }).catch(function (e) { $("app").innerHTML = '<div class="gy-empty">Rak mini gagal dimuat: ' + esc(e.message) + "</div>"; });
  }
  function route() {
    var m = /^#penulis=([a-z0-9]+)$/.exec(location.hash);
    if (m) openAuthor(m[1]); else if (cur) showListView();
  }
  function init() {
    var t = null;
    $("aq").addEventListener("input", function () { clearTimeout(t); t = setTimeout(function () { S.q = $("aq").value; S.page = 1; render(false); }, 150); });
    $("aqx").addEventListener("click", function () { $("aq").value = ""; S.q = ""; S.page = 1; render(false); });
    document.querySelector("#pvList .gy-filters").addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-as]"); if (!b) return;
      S.sort = b.getAttribute("data-as"); S.page = 1;
      var all = document.querySelectorAll("[data-as]"); for (var i = 0; i < all.length; i++) all[i].classList.toggle("on", all[i] === b);
      render(false);
    });
    $("alist").addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-k]"); if (!b) return;
      listScroll = global.scrollY;
      location.hash = "penulis=" + b.getAttribute("data-k");
    });
    $("apager").addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-ap]"); if (!b || b.disabled) return;
      S.page += b.getAttribute("data-ap") === "next" ? 1 : -1; render(true);
    });
    $("pmBack").addEventListener("click", function () {
      if (history.length > 1 && /^#penulis=/.test(location.hash)) history.back(); else { location.hash = ""; showListView(); }
    });
    global.addEventListener("hashchange", route);
  }
  init();
  fetch("data/penulis.json").then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).then(function (j) {
    A = j.map(function (a) { a._b = (a.n + " | " + a.ts + " | " + a.gs).toLowerCase(); return a; });
    render(false);
    route();
  }).catch(function (e) { $("alist").innerHTML = '<div class="gy-empty">Etalase gagal dimuat: ' + esc(e.message) + "</div>"; });
})(window);
