/* Daftar Pustaka · Baihe Book — rak sampul buku (tanpa dependensi luar). */
(function (global) {
  "use strict";
  var PAGE_SIZE = 30;
  var SHELF = global.SHELF || {};
  var app = document.getElementById("app");
  if (!app) return;
  var JJ = SHELF.mode === "jjwxc";
  var PALETTE = [
    ["#b85d72", "#9d4a5f"], ["#c06c52", "#a55a42"], ["#6e4b7a", "#5a3c65"], ["#4c6b8a", "#3d5873"], ["#4a7c6f", "#3b665b"],
    ["#b8843b", "#9a6d2e"], ["#8c3b4a", "#73303d"], ["#525e8c", "#434d75"], ["#657a4c", "#52653d"], ["#8e5c78", "#764b63"]
  ];
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmt(n) { return Number(n || 0).toLocaleString("id-ID"); }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function colorOf(b) { return PALETTE[hash(b.id || b.u || b.t) % PALETTE.length]; }

  var S = { q: "", f: "all", sort: JJ ? "asli" : "populer", tag: "", page: 1, seed: 7 };
  var BOOKS = [], VIEW = [];

  function prep(list) {
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      b._n = i + 1;
      b.tg = b.tg || [];
      b._blob = (b.t + " " + (b.o || "") + " " + b.a + " " + (b.g || "") + " " + b.tg.join(" ") + " " + (b.sy || "")).toLowerCase();
    }
    return list;
  }
  function shuffle(arr, seed) {
    var a = arr.slice(), s = seed;
    function rnd() { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function filtered() {
    var q = S.q.trim().toLowerCase();
    var list = BOOKS.filter(function (b) {
      if (S.f === "fav" && !b.f) return false;
      if (S.f === "qw" && !b.q) return false;
      if (S.tag && b.tg.indexOf(S.tag) < 0) return false;
      if (q && b._blob.indexOf(q) < 0) return false;
      return true;
    });
    if (S.sort === "acak") return shuffle(list, S.seed);
    var cmp = {
      populer: function (a, b) { return ((b.l || 0) - (a.l || 0)) || ((b.p || 0) - (a.p || 0)); },
      judul: function (a, b) { return a.t.localeCompare(b.t, "id"); },
      asli: function (a, b) { return a._n - b._n; }
    }[S.sort];
    return cmp ? list.slice().sort(cmp) : list;
  }

  function coverHtml(b, k) {
    var c = colorOf(b);
    var marks = "";
    if (JJ) marks += '<span class="bk-mk bk-jj">JJWXC</span>';
    if (b.f) marks += '<span class="bk-mk" title="Favorit Baihe Link">★</span>';
    if (b.q) marks += '<span class="bk-mk" title="Transmigrasi Cepat">⚡</span>';
    return '<button type="button" class="bk" data-i="' + k + '" style="--c1:' + c[0] + ';--c2:' + c[1] + '" aria-label="' + esc(b.t) + ' — ketuk untuk baca sinopsis">' +
      '<span class="bk-top"><span class="bk-mks">' + marks + '</span><span class="bk-no">No. ' + b._n + "</span></span>" +
      '<span class="bk-mid"><span class="bk-t">' + esc(b.t) + "</span>" + (b.o ? '<span class="bk-o">' + esc(b.o) + "</span>" : "") + "</span>" +
      '<span class="bk-bot"><span class="bk-a">' + esc(b.a) + '</span><span class="bk-rule"></span><span class="bk-hint">Ketuk untuk baca sinopsis</span></span>' +
      "</button>";
  }

  function renderShell() {
    var hasFav = BOOKS.some(function (b) { return b.f; }), hasQw = BOOKS.some(function (b) { return b.q; });
    var h = '<div class="gy-search"><div class="gy-searchbox"><span class="gy-ico">⌕</span>' +
      '<input class="gy-input" id="q" type="search" placeholder="Cari judul, penulis, tag, atau isi sinopsis…" autocomplete="off">' +
      '<button type="button" class="gy-clear" id="qx">Hapus</button></div></div>';
    h += '<div class="gy-filters"><div class="gy-frow"><span class="gy-flabel">Saring</span><div class="gy-chips">' +
      '<button type="button" class="gy-chip on" data-f="all">Semua · ' + fmt(BOOKS.length) + "</button>";
    if (hasFav) h += '<button type="button" class="gy-chip" data-f="fav">★ Favorit</button>';
    if (hasQw) h += '<button type="button" class="gy-chip" data-f="qw">⚡ Transmigrasi Cepat</button>';
    h += '</div></div><div class="gy-frow"><span class="gy-flabel">Urutan</span><div class="gy-chips">';
    var sorts = JJ ? [["asli", "Terbaru"], ["judul", "Judul A–Z"], ["acak", "Acak"]] : [["populer", "Paling Disukai"], ["judul", "Judul A–Z"], ["acak", "Acak"]];
    for (var i = 0; i < sorts.length; i++) h += '<button type="button" class="gy-chip' + (S.sort === sorts[i][0] ? " on" : "") + '" data-s="' + sorts[i][0] + '">' + sorts[i][1] + "</button>";
    h += "</div></div></div>";
    h += '<div class="gy-activetag" id="at" hidden></div><p class="gy-count" id="cnt"></p><div class="bk-grid" id="grid"></div><div class="gy-pager" id="pager"></div>';
    app.innerHTML = h;
    bind();
  }

  function renderList(scroll) {
    VIEW = filtered();
    var pages = Math.max(1, Math.ceil(VIEW.length / PAGE_SIZE));
    if (S.page > pages) S.page = pages;
    var start = (S.page - 1) * PAGE_SIZE, slice = VIEW.slice(start, start + PAGE_SIZE);
    var grid = document.getElementById("grid");
    grid.innerHTML = slice.length ? slice.map(function (b, k) { return coverHtml(b, start + k); }).join("") :
      '<div class="gy-empty">Belum ada judul yang cocok. Coba hapus pencarian atau filter.</div>';
    document.getElementById("cnt").textContent = VIEW.length ?
      "Menampilkan " + (start + 1) + "–" + (start + slice.length) + " dari " + fmt(VIEW.length) + " judul · total rak " + fmt(BOOKS.length) + " judul" :
      "0 dari " + fmt(BOOKS.length) + " judul";
    var at = document.getElementById("at");
    if (S.tag) { at.hidden = false; at.innerHTML = 'Tag aktif: <button type="button" id="atx">#' + esc(S.tag) + " ✕</button>"; }
    else { at.hidden = true; at.innerHTML = ""; }
    document.getElementById("pager").innerHTML = pages > 1 ? '<button type="button" data-p="prev"' + (S.page <= 1 ? " disabled" : "") + '>← Sebelumnya</button><span>Halaman ' + S.page + " / " + pages + '</span><button type="button" data-p="next"' + (S.page >= pages ? " disabled" : "") + ">Berikutnya →</button>" : "";
    if (scroll) { var top = document.getElementById("cnt").getBoundingClientRect().top + global.scrollY - 90; global.scrollTo(0, Math.max(0, top)); }
  }

  /* ---------- modal ---------- */
  var modal = document.createElement("div");
  modal.className = "md"; modal.hidden = true;
  modal.innerHTML = '<div class="md-back" data-close="1"></div><div class="md-sheet" role="dialog" aria-modal="true" aria-labelledby="mdT">' +
    '<button type="button" class="md-x" data-close="1" aria-label="Tutup">×</button><div class="md-body" id="mdB"></div></div>';
  document.body.appendChild(modal);
  var toast = document.createElement("div"); toast.className = "toast"; toast.hidden = true; document.body.appendChild(toast);
  var toastT = null;
  function showToast(msg) { toast.textContent = msg; toast.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { toast.hidden = true; }, 1800); }
  var lastFocus = null;

  function openBook(b) {
    var c = colorOf(b);
    var h = '<div class="md-head"><div class="md-mini" style="--c1:' + c[0] + ";--c2:" + c[1] + '"><span>' + esc((b.t || "").slice(0, 2)) + "</span></div><div class=\"md-hx\">" +
      '<h2 class="md-t" id="mdT">' + esc(b.t) + "</h2>" + (b.o ? '<div class="md-o">' + esc(b.o) + "</div>" : "") +
      '<div class="md-a">Penulis: <b>' + esc(b.a) + "</b></div></div></div>";
    h += '<div class="md-badges">';
    if (JJ) h += '<span class="gy-b md-jj">JJWXC</span>';
    if (b.f) h += '<span class="gy-b md-fav">★ Favorit Baihe Link · Sudah Dibaca</span>';
    if (b.q) h += '<span class="gy-b md-qw">⚡ Transmigrasi Cepat</span>';
    if (b.s) h += '<span class="gy-b md-st">' + esc(b.s) + "</span>";
    if (b.g) h += '<span class="gy-b md-g">' + esc(b.g) + "</span>";
    h += "</div>";
    var meta = [];
    if (b.p) meta.push(fmt(b.p) + " halaman");
    if (b.ch) meta.push(esc(b.ch));
    if (b.l) meta.push("♥ " + fmt(b.l) + " suka");
    if (b.d) meta.push(esc(b.dl || "Mulai") + ": " + esc(b.d));
    if (b.x) meta.push(esc(b.x));
    if (b.e) meta.push("Akhir: " + esc(b.e));
    if (meta.length) h += '<div class="md-meta">' + meta.join(" · ") + "</div>";
    if (b.tg.length) {
      h += '<div class="gy-tags">';
      for (var i = 0; i < b.tg.length; i++) h += '<button type="button" class="gy-tag' + (S.tag === b.tg[i] ? " on" : "") + '" data-tag="' + esc(b.tg[i]) + '">#' + esc(b.tg[i]) + "</button>";
      h += "</div>";
    }
    h += '<h3 class="md-sh">Sinopsis</h3><p class="md-syn">' + (b.sy ? esc(b.sy) : "Sinopsis belum tersedia.") + "</p>";
    h += '<div class="md-actions">';
    if (b.u) h += '<a class="gy-btn" href="' + esc(b.u) + '" target="_blank" rel="noopener noreferrer">Buka Tautan ↗</a>' +
      '<button type="button" class="gy-btn alt" data-copy="' + esc(b.u) + '">Salin Tautan</button>';
    h += "</div>";
    document.getElementById("mdB").innerHTML = h;
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.documentElement.classList.add("md-lock");
    document.getElementById("mdB").scrollTop = 0;
    modal.querySelector(".md-x").focus({ preventScroll: true });
  }
  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.documentElement.classList.remove("md-lock");
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function copyText(text) {
    function done(ok) { showToast(ok ? "Tautan tersalin ✓" : "Gagal menyalin tautan"); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallback(text)); });
    else done(fallback(text));
  }
  function fallback(text) {
    try { var ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); var ok = document.execCommand("copy"); document.body.removeChild(ta); return ok; } catch (e) { return false; }
  }
  modal.addEventListener("click", function (ev) {
    var el = ev.target.closest("[data-close],[data-copy],[data-tag]");
    if (!el) return;
    if (el.hasAttribute("data-close")) { closeModal(); return; }
    if (el.hasAttribute("data-copy")) { copyText(el.getAttribute("data-copy")); return; }
    var tag = el.getAttribute("data-tag");
    if (tag) { S.tag = tag; S.page = 1; closeModal(); renderList(true); }
  });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") closeModal(); });

  function bind() {
    var q = document.getElementById("q"), t = null;
    q.addEventListener("input", function () { clearTimeout(t); t = setTimeout(function () { S.q = q.value; S.page = 1; renderList(false); }, 160); });
    document.getElementById("qx").addEventListener("click", function () { q.value = ""; S.q = ""; S.page = 1; renderList(false); });
    app.addEventListener("click", function (ev) {
      var el = ev.target.closest("button");
      if (!el) return;
      var i = el.getAttribute("data-i");
      if (i != null) { openBook(VIEW[+i]); return; }
      var f = el.getAttribute("data-f");
      if (f) { S.f = f; S.page = 1; mark("data-f", f); renderList(false); return; }
      var s = el.getAttribute("data-s");
      if (s) { if (s === "acak") S.seed = (S.seed * 48271) % 2147483647; S.sort = s; S.page = 1; mark("data-s", s); renderList(false); return; }
      if (el.id === "atx") { S.tag = ""; S.page = 1; renderList(false); return; }
      var p = el.getAttribute("data-p");
      if (p) { S.page += p === "next" ? 1 : -1; renderList(true); }
    });
  }
  function mark(attr, val) {
    var btns = app.querySelectorAll("[" + attr + "]");
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle("on", btns[i].getAttribute(attr) === val);
  }

  app.innerHTML = '<div class="gy-loading">Memuat rak dan sinopsis lengkap…</div>';
  fetch(new URL(SHELF.data, location.href).href).then(function (r) {
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  }).then(function (list) {
    BOOKS = prep(list);
    renderShell();
    renderList(false);
  }).catch(function (err) {
    app.innerHTML = '<div class="gy-empty">Rak gagal dimuat: ' + esc(err.message) + "</div>";
  });
})(window);
