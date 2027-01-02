/* Daftar Pustaka · Baihe 52shuku — Galeri "Katalog Tanpa Sekat": seluruh sampul 52shuku; sinopsis utuh dimuat per bagian saat buku dibuka. */
(function (global) {
  "use strict";
  var PAGE_SIZE = 30;
  var CMP_KEY = "bb-bandingkan-v1";
  var SHELF = global.SHELF || {};
  var app = document.getElementById("app");
  if (!app) return;
  var JJ = false;
  var PALETTE = [
    ["var(--cover-1)", "var(--cover-1-end)"], ["var(--cover-2)", "var(--cover-2-end)"], ["var(--cover-3)", "var(--cover-3-end)"], ["var(--cover-4)", "var(--cover-4-end)"], ["var(--cover-5)", "var(--cover-5-end)"],
    ["var(--cover-6)", "var(--cover-6-end)"], ["var(--cover-7)", "var(--cover-7-end)"], ["var(--cover-8)", "var(--cover-8-end)"], ["var(--cover-9)", "var(--cover-9-end)"], ["var(--cover-10)", "var(--cover-10-end)"]
  ];
  function synHTML(t) {
    t = String(t || "").replace(/\r/g, "").trim();
    var parts = t.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (parts.length <= 1 && t.length > 320) {
      var sents = t.match(/[^.!?…]+[.!?…]+["”’)]*\s*|[^.!?…]+$/g) || [t], cur = "";
      parts = [];
      sents.forEach(function (s) { cur += s; if (cur.length >= 260) { parts.push(cur.trim()); cur = ""; } });
      cur = cur.trim();
      if (cur) { if (parts.length && cur.length < 80) parts[parts.length - 1] += " " + cur; else parts.push(cur); }
    }
    return parts.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
  }
  function bookURL(b) {
    var u = String(b.u || "");
    var m = /jjwxc\.net\/(?:book2\/|onebook\.php\?novelid=)(\d+)/i.exec(u);
    return m ? "https://m.jjwxc.net/book2/" + m[1] : u;
  }
  function bookTwo(b) {
    if (!b.u) return "";
    var u = esc(bookURL(b));
    return '<a class="gy-btn" href="' + u + '" target="_blank" rel="noopener noreferrer">' + (/jjwxc\.net/i.test(String(u)) ? "Baca di JJWXC" : (/52shuku\.net/i.test(String(u)) ? "Baca di 52shuku" : "Baca")) + '</a>' +
      '<button type="button" class="gy-btn alt" data-book-copy="' + u + '">Salin Tautan</button>';
  }
  var bookStyle = document.createElement("style");
  bookStyle.textContent = ".book-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin-top:6px;width:100%;box-sizing:border-box}.book-two .gy-btn{display:flex;align-items:center;justify-content:center;min-width:0;box-sizing:border-box;padding:6px 3px;font-size:12px;line-height:1.25;text-align:center;white-space:normal;border-radius:8px;min-height:36px}.md-actions.book-two,.md-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.md-actions .gy-btn{font-size:14px;white-space:nowrap}.md .gy-tags span.gy-tag{display:inline-block}";
  document.head.appendChild(bookStyle);
  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest && ev.target.closest("[data-book-copy]");
    if (!btn) return;
    ev.preventDefault(); ev.stopPropagation();
    copyText(btn.getAttribute("data-book-copy"));
  });

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmt(n) { return Number(n || 0).toLocaleString("id-ID"); }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function colorOf(b) { return PALETTE[hash(b.id || b.u || b.t) % PALETTE.length]; }
  function sizeLabel(b) { return b.p ? fmt(b.p) + " hal." : (b.ch ? String(b.ch) : ""); }

  /* ---------- sinopsis utuh per bagian (dimuat saat dibutuhkan + latar belakang untuk pencarian) ---------- */
  var NB = 64, SYN = {}, SYN_DONE = 0, BYID = {};
  function bucketOf(id) { return hash(id) % NB; }
  function loadBucket(bk) {
    if (SYN[bk]) return SYN[bk];
    SYN[bk] = fetch(new URL("data/galeri-syn/" + bk + ".json", location.href).href).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (j) {
      for (var id in j) { var b = BYID[id]; if (b) { b.sy = j[id] || ""; b._syLoaded = true; b._blob = b._meta + " " + b.sy.toLowerCase(); } }
      return j;
    }).catch(function (e) { delete SYN[bk]; throw e; });
    return SYN[bk];
  }
  function ensureSyn(b) {
    if (!b || b._syLoaded || !BYID[b.id]) return Promise.resolve(b);
    return loadBucket(bucketOf(b.id)).then(function () { return b; }, function () { return b; });
  }
  function ensureCmpSyn() {
    return Promise.all(CMP.map(function (c) {
      if (c.sy || !BYID[c.id]) return Promise.resolve();
      return ensureSyn(BYID[c.id]).then(function (b) { if (b && b.sy) { c.sy = b.sy; saveCmp(); } });
    }));
  }
  function backgroundSyn() {
    var order = [], i;
    for (i = 0; i < NB; i++) order.push(i);
    var next = 0, active = 0;
    function pump() {
      while (active < 3 && next < order.length) {
        (function (bk) {
          active++;
          loadBucket(bk).then(function () {}, function () {}).then(function () {
            active--; SYN_DONE++;
            if (SYN_DONE === NB) { synNote(); if (S.q || exTerms().length) renderList(false); }
            pump();
          });
        })(order[next++]);
      }
    }
    pump();
  }
  function synNote() {
    var n = document.getElementById("synnote");
    if (n) n.textContent = SYN_DONE >= NB ? "Pencarian mencakup judul, judul Mandarin, penulis, tag, dan isi sinopsis utuh." : "Pencarian mencakup judul, judul Mandarin, penulis, dan tag · isi sinopsis sedang disiapkan di latar belakang…";
  }

  var S = { q: "", f: "all", sort: JJ ? "asli" : "populer", tag: "", page: 1, seed: 7, ex: [], exq: "" };
  var BOOKS = [], VIEW = [];

  /* ---------- pilihan bandingkan (localStorage, lintas rak) ---------- */
  function loadCmp() {
    try { var a = JSON.parse(localStorage.getItem(CMP_KEY) || "[]"); return Array.isArray(a) ? a.filter(function (x) { return x && x.id; }).slice(0, 2) : []; }
    catch (e) { return []; }
  }
  var CMP = [];
  function saveCmp() { try { localStorage.setItem(CMP_KEY, JSON.stringify(CMP)); } catch (e) {} }
  function inCmp(id) { for (var i = 0; i < CMP.length; i++) if (CMP[i].id === id) return true; return false; }
  function snap(b) {
    return { id: b.id, t: b.t, o: b.o || "", a: b.a, g: b.g || "", p: b.p || 0, l: b.l || 0, s: b.s || "", ch: b.ch || "",
      d: b.d || "", dl: b.dl || "", tg: (b.tg || []).slice(), u: b.u || "", sy: b.sy || "", f: !!b.f, q: !!b.q, jj: JJ,
      shelf: SHELF.name || "Galeri Katalog Tanpa Sekat", shelfUrl: "galeri.html" };
  }
  /* returns message */
  function toggleCmp(b) {
    if (inCmp(b.id)) { CMP = CMP.filter(function (x) { return x.id !== b.id; }); saveCmp(); syncCmp(); return "Dilepas dari perbandingan"; }
    var msg;
    if (CMP.length < 2) { CMP.push(snap(b)); msg = CMP.length === 2 ? "2 buku siap dibandingkan" : "Buku 1 dipilih · pilih 1 buku lagi"; }
    else { CMP[1] = snap(b); msg = "Sudah 2 buku: buku ke-2 diganti judul ini"; }
    saveCmp(); syncCmp(); return msg;
  }

  function prep(list) {
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      b._n = i + 1;
      b.tg = b.tg || [];
      b._meta = (b.t + " " + (b.o || "") + " " + b.a + " " + (b.g || "") + " " + b.tg.join(" ")).toLowerCase();
      b._blob = b._meta;
    }
    return list;
  }
  function shuffle(arr, seed) {
    var a = arr.slice(), s = seed;
    function rnd() { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  /* ---------- filter pengecualian ("Tanpa Tag Ini") ---------- */
  function exTerms() {
    var out = S.ex.slice();
    String(S.exq || "").split(/[,，;]/).forEach(function (t) { t = t.trim().toLowerCase(); if (t && out.indexOf(t) < 0) out.push(t); });
    return out;
  }
  function excluded(b, terms) {
    for (var i = 0; i < terms.length; i++) if (b._blob.indexOf(terms[i]) >= 0) return true;
    return false;
  }
  /* ---------- filter lanjutan: genre, tag, ketebalan, rentang (dihitung dari data yang dimuat) ---------- */
  var AF_UNIT = "p";
  var AF_GENRES = [], AF_TAGS = [], AF_STATUS = [], AF_THICK = [];
  function afInit() {
    S.genre = ""; S.tags = []; S.match = "all"; S.thick = ""; S.pmin = ""; S.pmax = ""; S.author = ""; S.status = ""; S.tagq = "";
  }
  function afHasTag(b, t) {
    if (b.tg && b.tg.indexOf(t) >= 0) return true;
    if (b.gt && b.gt.indexOf(t) >= 0) return true;
    return b.g === t;
  }
  function afTagsOk(b) {
    if (S.tag && b.tg.indexOf(S.tag) < 0) return false;
    var sel = S.tags || [];
    if (!sel.length) return true;
    var i;
    if (S.match === "any") {
      for (i = 0; i < sel.length; i++) if (afHasTag(b, sel[i])) return true;
      return false;
    }
    for (i = 0; i < sel.length; i++) if (!afHasTag(b, sel[i])) return false;
    return true;
  }
  function afSize(b) { return AF_UNIT === "wc" ? (Number(b.wc) || 0) : (Number(b.p) || 0); }
  function afThickOk(b, v) {
    if (!v) return true;
    var n = afSize(b);
    if (!n) return false;
    var m;
    if (v.indexOf("lt") === 0) { m = +v.slice(2); return n < m; }
    if (v.indexOf("ge") === 0) { m = +v.slice(2); return n >= m; }
    return true;
  }
  function afNum(v) { v = String(v == null ? "" : v).trim().replace(/[^0-9.]/g, ""); if (!v) return NaN; var n = parseFloat(v); return isFinite(n) ? n : NaN; }
  function afRangeOk(b) {
    var mn = afNum(S.pmin), mx = afNum(S.pmax);
    if (isNaN(mn) && isNaN(mx)) return true;
    var n = afSize(b);
    if (!n) return false;
    if (!isNaN(mn) && n < mn) return false;
    if (!isNaN(mx) && n > mx) return false;
    return true;
  }
  /* semua syarat kecuali pengurutan; skip = faset yang diabaikan saat menghitung jumlah */
  function afPass(b, skip) {
    if (skip !== "f") {
      if (S.f === "fav" && !b.f) return false;
      if (S.f === "qw" && !b.q) return false;
      if (S.f && S.f.indexOf("st:") === 0 && b.s !== S.f.slice(3)) return false;
    }
    if (S.pick && (b.mt || []).indexOf(S.pick) < 0 && (b.gt || []).indexOf(S.pick) < 0 && b.tg.indexOf(S.pick) < 0) return false;
    var q = S.q.trim().toLowerCase();
    if (q && b._blob.indexOf(q) < 0) return false;
    var terms = skip === "ex" ? [] : exTerms();
    if (terms.length && excluded(b, terms)) return false;
    if (skip !== "status" && S.status && b.s !== S.status) return false;
    if (skip !== "genre" && S.genre && b.g !== S.genre) return false;
    if (skip !== "tags" && !afTagsOk(b)) return false;
    if (skip !== "thick" && !afThickOk(b, S.thick)) return false;
    if (skip !== "range" && !afRangeOk(b)) return false;
    if (skip !== "author") {
      var aq = String(S.author || "").trim().toLowerCase();
      if (aq && String(b.a || "").toLowerCase().indexOf(aq) < 0) return false;
    }
    return true;
  }
  function afBase(skip) {
    var out = [];
    for (var i = 0; i < BOOKS.length; i++) if (afPass(BOOKS[i], skip)) out.push(BOOKS[i]);
    return out;
  }
  function afCount(list, fn) { var n = 0; for (var i = 0; i < list.length; i++) if (fn(list[i])) n++; return n; }
  function afPrepare() {
    var i, j, b, np = 0, nw = 0, gc = {}, go = [], tc = {}, to = [], sc = {}, so = [];
    for (i = 0; i < BOOKS.length; i++) {
      b = BOOKS[i];
      if (b.p) np++;
      if (b.wc) nw++;
      var g = String(b.g || "").trim();
      if (g) { if (!(g in gc)) { gc[g] = 0; go.push(g); } gc[g]++; }
      var st = String(b.s || "").trim();
      if (st) { if (!(st in sc)) { sc[st] = 0; so.push(st); } sc[st]++; }
      var seen = {}, all = (b.tg || []).concat(b.gt || []);
      for (j = 0; j < all.length; j++) {
        var t = String(all[j] || "").trim();
        if (!t || seen[t]) continue;
        seen[t] = 1;
        if (!(t in tc)) { tc[t] = 0; to.push(t); }
        tc[t]++;
      }
    }
    AF_UNIT = (np === 0 && nw > 0) ? "wc" : "p";
    go.sort(function (x, y) { return gc[y] - gc[x] || x.localeCompare(y, "id"); });
    AF_GENRES = go.map(function (g) { return [g, gc[g]]; });
    to.sort(function (x, y) { return tc[y] - tc[x] || x.localeCompare(y, "id"); });
    AF_TAGS = to.filter(function (t) { return tc[t] < BOOKS.length || BOOKS.length < 4; }).map(function (t) { return [t, tc[t]]; });
    so.sort(function (x, y) { return sc[y] - sc[x]; });
    AF_STATUS = so.length > 1 ? so.map(function (s) { return [s, sc[s]]; }) : [];
    var cand = AF_UNIT === "wc" ?
      [["lt150000", "< 150 ribu karakter"], ["ge150000", "≥ 150 ribu karakter"], ["ge300000", "≥ 300 ribu karakter"], ["ge400000", "≥ 400 ribu karakter"], ["ge600000", "≥ 600 ribu karakter"], ["ge1000000", "≥ 1 juta karakter"]] :
      [["lt50", "< 50 halaman"], ["lt100", "< 100 halaman"], ["ge50", "≥ 50 halaman"], ["ge100", "≥ 100 halaman"], ["ge150", "≥ 150 halaman"], ["ge200", "≥ 200 halaman"], ["ge300", "≥ 300 halaman"], ["ge500", "≥ 500 halaman"]];
    var sized = afCount(BOOKS, function (x) { return afSize(x) > 0; });
    AF_THICK = [];
    if (sized > 0) {
      for (i = 0; i < cand.length; i++) {
        (function (c) {
          var n = afCount(BOOKS, function (x) { return afThickOk(x, c[0]); });
          if (n > 0 && n < sized) AF_THICK.push(c);
        })(cand[i]);
      }
    }
  }
  function afChip(attr, val, label, on, extra) {
    return '<button type="button" class="gy-chip' + (extra ? " " + extra : "") + (on ? " on" : "") + '" ' + attr + '="' + esc(val) + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(label) + ' <small class="af-n"></small></button>';
  }
  function afBarsHtml() {
    var h = "", i;
    if (AF_GENRES.length > 1 && !document.getElementById("jjbar") && !(typeof JJ !== "undefined" && JJ)) {
      h += '<div class="gy-frow af-row" id="afGenreRow"><span class="gy-flabel">Genre</span><div class="gy-chips af-scroll" role="group" aria-label="Saring berdasarkan genre">';
      h += afChip("data-genre", "", "Semua", !S.genre);
      var top = AF_GENRES.slice(0, 12);
      if (S.genre && !top.some(function (g) { return g[0] === S.genre; })) top.push([S.genre, 0]);
      for (i = 0; i < top.length; i++) h += afChip("data-genre", top[i][0], top[i][0], S.genre === top[i][0]);
      h += "</div></div>";
    }
    if (AF_TAGS.length > 1) {
      h += '<div class="gy-frow af-row" id="afTagRow"><span class="gy-flabel">' + ((typeof JJ !== "undefined" && JJ) ? "Tag Lain" : "Tag") + '</span><div class="gy-chips af-scroll" role="group" aria-label="Saring berdasarkan tag populer">';
      h += afChip("data-itag", "", "Semua", !(S.tags || []).length);
      var tt = AF_TAGS.slice(0, 14).map(function (t) { return t[0]; });
      for (i = 0; i < (S.tags || []).length; i++) if (tt.indexOf(S.tags[i]) < 0) tt.push(S.tags[i]);
      for (i = 0; i < tt.length; i++) h += afChip("data-itag", tt[i], tt[i], (S.tags || []).indexOf(tt[i]) >= 0);
      h += "</div></div>";
    }
    return h ? '<div class="gy-filters af-bars">' + h + "</div>" : "";
  }
  function afUnitWord() { return AF_UNIT === "wc" ? "karakter" : "halaman"; }
  function afAdvHtml() {
    var unit = afUnitWord(), i;
    var h = '<details class="af-adv" id="afAdv"><summary><span class="af-caret" aria-hidden="true">▶</span> Filter lanjutan <span class="af-advn" id="afAdvN"></span></summary><div class="af-grid">';
    if (AF_GENRES.length > 1) {
      h += '<label>Genre<select id="afGenre"><option value="">Semua genre</option>';
      for (i = 0; i < AF_GENRES.length; i++) h += '<option value="' + esc(AF_GENRES[i][0]) + '">' + esc(AF_GENRES[i][0]) + "</option>";
      h += "</select></label>";
    }
    if (AF_STATUS.length > 1) {
      h += '<label>Status<select id="afStatus"><option value="">Semua status</option>';
      for (i = 0; i < AF_STATUS.length; i++) h += '<option value="' + esc(AF_STATUS[i][0]) + '">' + esc(AF_STATUS[i][0]) + "</option>";
      h += "</select></label>";
    }
    if (AF_THICK.length || afCount(BOOKS, function (x) { return afSize(x) > 0; }) > 0) {
      h += '<label>Jumlah ' + unit + ' minimal<input id="afMin" type="number" inputmode="numeric" min="0" placeholder="mis. 50" autocomplete="off"></label>';
      h += '<label>Jumlah ' + unit + ' maksimal<input id="afMax" type="number" inputmode="numeric" min="0" placeholder="mis. 300" autocomplete="off"></label>';
    }
    h += '<label>Penulis<input id="afAuthor" type="search" placeholder="Nama penulis…" autocomplete="off"></label>';
    if ((S.tags || []).length >= 0 && AF_TAGS.length > 1) {
      h += '<label>Gabungkan tag<select id="afMatch"><option value="all">Semua tag terpilih (DAN)</option><option value="any">Salah satu tag (ATAU)</option></select></label>';
    }
    h += "</div>";
    if (AF_TAGS.length > 1) {
      h += '<div class="af-tagbox"><div class="af-tagtools"><label class="af-taglab" for="afTagQ">Pilih beberapa tag</label><input id="afTagQ" type="search" placeholder="Cari tag…" autocomplete="off"></div>' +
        '<div class="af-tagopts" id="afTagOpts" role="group" aria-label="Pilih tag yang harus ada"></div><p class="af-tagmore" id="afTagMore"></p></div>';
    }
    h += '<div class="af-end"><span class="af-note" id="afNote"></span><button type="button" class="af-reset" id="afReset">Reset filter</button></div></details>';
    return h;
  }
  function afThickHtml() {
    if (!AF_THICK.length) return "";
    var h = '<div class="af-thick"><label for="afThick">Ketebalan</label><select id="afThick"><option value="">Semua ketebalan</option>';
    for (var i = 0; i < AF_THICK.length; i++) h += '<option value="' + AF_THICK[i][0] + '">' + esc(AF_THICK[i][1]) + "</option>";
    return h + "</select></div>";
  }
  function afSummaryHtml() { return '<div class="af-sum" id="afSum" hidden></div>'; }
  function afRenderTagOpts() {
    var box = document.getElementById("afTagOpts");
    if (!box) return;
    var q = String(S.tagq || "").trim().toLowerCase(), sel = S.tags || [];
    var list = AF_TAGS.map(function (t) { return t[0]; });
    list.sort(function (a, b) { return (sel.indexOf(b) >= 0) - (sel.indexOf(a) >= 0); });
    if (q) list = list.filter(function (t) { return sel.indexOf(t) >= 0 || t.toLowerCase().indexOf(q) >= 0; });
    var limit = q ? 80 : 48;
    var base = afBase("tags"), cnt = {};
    for (var k = 0; k < base.length; k++) {
      var bb = base[k], seen = {}, all = (bb.tg || []).concat(bb.gt || []).concat(bb.g ? [bb.g] : []);
      for (var j = 0; j < all.length; j++) { var t = String(all[j] || "").trim(); if (!t || seen[t]) continue; seen[t] = 1; cnt[t] = (cnt[t] || 0) + 1; }
    }
    box.innerHTML = list.slice(0, limit).map(function (t) {
      var on = sel.indexOf(t) >= 0;
      return '<button type="button" class="af-topt' + (on ? " on" : "") + '" data-itag="' + esc(t) + '" aria-pressed="' + (on ? "true" : "false") + '">' + (on ? "✓ " : "") + esc(t) + ' <small>' + fmt(cnt[t] || 0) + "</small></button>";
    }).join("") || '<p class="af-tagmore">Tidak ada tag yang cocok.</p>';
    var more = document.getElementById("afTagMore");
    if (more) more.textContent = list.length > limit ? "Menampilkan " + limit + " dari " + fmt(list.length) + " tag. Ketik di kotak cari tag untuk menemukan lainnya." : "";
  }
  function afSetChip(btn, on, n) {
    btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", on ? "true" : "false");
    var sm = btn.querySelector(".af-n");
    if (sm && n != null) sm.textContent = "· " + fmt(n);
  }
  function afRelabel(sel, base, fn) {
    if (!sel) return;
    for (var i = 0; i < sel.options.length; i++) {
      var o = sel.options[i], lab = o.textContent.replace(/ \([0-9.]+\)$/, "");
      o.textContent = lab + " (" + fmt(fn(o.value, base)) + ")";
    }
  }
  function afActive() {
    var a = [];
    if (S.q.trim()) a.push(["q", "Cari: " + S.q.trim()]);
    if (S.f === "fav") a.push(["f", "★ Favorit"]);
    if (S.f === "qw") a.push(["f", "⚡ Transmigrasi Cepat"]);
    if (S.f && S.f.indexOf("st:") === 0) a.push(["f", S.f.slice(3)]);
    if (S.pick) a.push(["pick", S.pick]);
    if (S.status) a.push(["status", "Status: " + S.status]);
    if (S.genre) a.push(["genre", "Genre: " + S.genre]);
    var sel = S.tags || [];
    for (var i = 0; i < sel.length; i++) a.push(["tag:" + sel[i], "#" + sel[i]]);
    if (S.tag && sel.indexOf(S.tag) < 0) a.push(["stag", "#" + S.tag]);
    if (sel.length > 1) a.push(["", S.match === "any" ? "Tag: salah satu (ATAU)" : "Tag: semua (DAN)", true]);
    var ex = exTerms();
    for (var e = 0; e < ex.length; e++) a.push(["", "Tanpa: " + ex[e], true]);
    if (S.thick) {
      for (var k = 0; k < AF_THICK.length; k++) if (AF_THICK[k][0] === S.thick) a.push(["thick", "Ketebalan " + AF_THICK[k][1]]);
    }
    var unit = afUnitWord();
    if (!isNaN(afNum(S.pmin))) a.push(["pmin", "≥ " + fmt(afNum(S.pmin)) + " " + unit]);
    if (!isNaN(afNum(S.pmax))) a.push(["pmax", "≤ " + fmt(afNum(S.pmax)) + " " + unit]);
    if (String(S.author || "").trim()) a.push(["author", "Penulis: " + S.author.trim()]);
    return a;
  }
  function afSync() {
    var i, btns;
    /* Saring */
    var fb = afBase("f");
    btns = app.querySelectorAll("[data-f]");
    for (i = 0; i < btns.length; i++) {
      var fv = btns[i].getAttribute("data-f");
      var n = fv === "all" ? fb.length : fv === "fav" ? afCount(fb, function (b) { return b.f; }) : fv === "qw" ? afCount(fb, function (b) { return b.q; }) : afCount(fb, function (b) { return b.s === fv.slice(3); });
      btns[i].classList.toggle("on", S.f === fv);
      var lab = btns[i].getAttribute("data-lab");
      if (!lab) { lab = btns[i].textContent.replace(/ · [0-9.]+$/, ""); btns[i].setAttribute("data-lab", lab); }
      btns[i].textContent = lab + " · " + fmt(n);
    }
    /* Genre */
    var gb = afBase("genre");
    btns = app.querySelectorAll("[data-genre]");
    for (i = 0; i < btns.length; i++) {
      var gv = btns[i].getAttribute("data-genre");
      afSetChip(btns[i], (S.genre || "") === gv, gv ? afCount(gb, function (b) { return b.g === gv; }) : gb.length);
    }
    var gs = document.getElementById("afGenre");
    if (gs) { gs.value = S.genre || ""; afRelabel(gs, gb, function (v, base) { return v ? afCount(base, function (b) { return b.g === v; }) : base.length; }); }
    /* Tag */
    var tb = afBase("tags"), sel = S.tags || [];
    btns = app.querySelectorAll("[data-itag]");
    for (i = 0; i < btns.length; i++) {
      if (btns[i].classList.contains("af-topt")) continue;
      var tv = btns[i].getAttribute("data-itag");
      if (!tv) afSetChip(btns[i], !sel.length, tb.length);
      else afSetChip(btns[i], sel.indexOf(tv) >= 0, afCount(tb, function (b) { return afHasTag(b, tv); }));
    }
    afRenderTagOpts();
    /* Status */
    var ss = document.getElementById("afStatus");
    if (ss) { var sb = afBase("status"); ss.value = S.status || ""; afRelabel(ss, sb, function (v, base) { return v ? afCount(base, function (b) { return b.s === v; }) : base.length; }); }
    /* Ketebalan */
    var th = document.getElementById("afThick");
    if (th) { var hb = afBase("thick"); th.value = S.thick || ""; afRelabel(th, hb, function (v, base) { return v ? afCount(base, function (b) { return afThickOk(b, v); }) : base.length; }); }
    var mt = document.getElementById("afMatch");
    if (mt) mt.value = S.match || "all";
    /* ringkasan */
    var act = afActive();
    var advN = (S.genre ? 1 : 0) + (S.status ? 1 : 0) + sel.length + (!isNaN(afNum(S.pmin)) ? 1 : 0) + (!isNaN(afNum(S.pmax)) ? 1 : 0) + (String(S.author || "").trim() ? 1 : 0);
    var an = document.getElementById("afAdvN");
    if (an) an.textContent = advN ? "(" + advN + " aktif)" : "";
    var note = document.getElementById("afNote");
    if (note) note.textContent = fmt(VIEW.length) + " judul cocok dari " + fmt(BOOKS.length);
    var sum = document.getElementById("afSum");
    if (sum) {
      var real = act.filter(function (x) { return x[0]; });
      if (!act.length) { sum.hidden = true; sum.innerHTML = ""; }
      else {
        sum.hidden = false;
        sum.innerHTML = '<span class="af-sumlab">Filter aktif:</span>' + act.map(function (x) {
          return x[0] ? '<button type="button" class="af-spill" data-rmf="' + esc(x[0]) + '" aria-label="Hapus filter ' + esc(x[1]) + '">' + esc(x[1]) + " ✕</button>" : '<span class="af-spill info">' + esc(x[1]) + "</span>";
        }).join("") + (real.length || act.length ? '<button type="button" class="af-spill af-clearall" data-rmf="all">Reset semua</button>' : "");
      }
    }
  }
  function afToggleTag(t) {
    if (!t) { S.tags = []; return; }
    var i = S.tags.indexOf(t);
    if (i >= 0) S.tags.splice(i, 1); else S.tags.push(t);
    if (S.tag === t && i >= 0) S.tag = "";
  }
  function afClearOne(k) {
    if (k === "all") {
      S.q = ""; S.f = "all"; S.tag = ""; S.ex = []; S.exq = ""; if ("pick" in S) S.pick = "";
      afInit();
      var q = document.getElementById("q"); if (q) q.value = "";
      var ei = document.getElementById("exq"); if (ei) ei.value = "";
    } else if (k === "q") { S.q = ""; var q2 = document.getElementById("q"); if (q2) q2.value = ""; }
    else if (k === "f") S.f = "all";
    else if (k === "pick") S.pick = "";
    else if (k === "stag") S.tag = "";
    else if (k.indexOf("tag:") === 0) { var t = k.slice(4); S.tags = S.tags.filter(function (x) { return x !== t; }); if (S.tag === t) S.tag = ""; }
    else if (k in S) S[k] = "";
    ["afMin", "afMax", "afAuthor", "afTagQ"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      if (id === "afMin") el.value = S.pmin; if (id === "afMax") el.value = S.pmax; if (id === "afAuthor") el.value = S.author; if (id === "afTagQ") el.value = S.tagq;
    });
  }
  function afClick(el) {
    var g = el.getAttribute("data-genre");
    if (g != null) { S.genre = (S.genre === g) ? "" : g; S.page = 1; renderList(false); return true; }
    var t = el.getAttribute("data-itag");
    if (t != null) { afToggleTag(t); S.page = 1; renderList(false); return true; }
    var rf = el.getAttribute("data-rmf");
    if (rf != null) { afClearOne(rf); S.page = 1; renderList(false); return true; }
    if (el.id === "afReset") { afClearOne("all"); S.page = 1; renderList(false); return true; }
    return false;
  }
  function afBind() {
    var t1 = null;
    function on(id, ev, fn) { var el = document.getElementById(id); if (el) el.addEventListener(ev, fn); }
    on("afGenre", "change", function (e) { S.genre = e.target.value; S.page = 1; renderList(false); });
    on("afStatus", "change", function (e) { S.status = e.target.value; S.page = 1; renderList(false); });
    on("afMatch", "change", function (e) { S.match = e.target.value; S.page = 1; renderList(false); });
    on("afThick", "change", function (e) { S.thick = e.target.value; S.page = 1; renderList(false); });
    on("afMin", "input", function (e) { S.pmin = e.target.value; clearTimeout(t1); t1 = setTimeout(function () { S.page = 1; renderList(false); }, 200); });
    on("afMax", "input", function (e) { S.pmax = e.target.value; clearTimeout(t1); t1 = setTimeout(function () { S.page = 1; renderList(false); }, 200); });
    on("afAuthor", "input", function (e) { S.author = e.target.value; clearTimeout(t1); t1 = setTimeout(function () { S.page = 1; renderList(false); }, 200); });
    on("afTagQ", "input", function (e) { S.tagq = e.target.value; afRenderTagOpts(); });
  }
  var EX_HIDDEN = 0;
  function filtered() {
    var q = S.q.trim().toLowerCase();
    var list = BOOKS.filter(function (b) {
      if (S.f === "fav" && !b.f) return false;
      if (S.f === "qw" && !b.q) return false;
      if (S.tag && b.tg.indexOf(S.tag) < 0) return false;
      if (q && b._blob.indexOf(q) < 0) return false;
      if (!afPass(b, "ex")) return false;
      return true;
    });
    var terms = exTerms();
    EX_HIDDEN = 0;
    if (terms.length) {
      var keep = list.filter(function (b) { return !excluded(b, terms); });
      EX_HIDDEN = list.length - keep.length;
      list = keep;
    }
    if (S.sort === "acak") return shuffle(list, S.seed);
    var cmp = {
      populer: function (a, b) { return ((b.l || 0) - (a.l || 0)) || ((b.p || 0) - (a.p || 0)); },
      panjang: function (a, b) { return ((b.p || 0) - (a.p || 0)) || ((b.l || 0) - (a.l || 0)); },
      pendek: function (a, b) { return ((a.p || 1e9) - (b.p || 1e9)) || ((b.l || 0) - (a.l || 0)); },
      judul: function (a, b) { return a.t.localeCompare(b.t, "id"); }
    }[S.sort];
    return cmp ? list.slice().sort(cmp) : list;
  }

  function coverHtml(b, k) {
    var c = colorOf(b);
    var marks = "";
    if (JJ) marks += '<span class="bk-mk bk-jj">JJWXC</span>';
    if (b.f) marks += '<span class="bk-mk" title="Favorit Baihe Link">★</span>';
    if (b.q) marks += '<span class="bk-mk" title="Transmigrasi Cepat">⚡</span>';
    var sel = inCmp(b.id), size = sizeLabel(b);
    return '<div class="bk-cell" style="--c1:' + c[0] + ';--c2:' + c[1] + '">' +
      '<button type="button" class="bk" data-i="' + k + '" aria-label="' + esc(b.t) + (size ? " · " + esc(size) : "") + ' — ketuk untuk baca sinopsis">' +
      '<span class="bk-top"><span class="bk-mks">' + marks + '</span><span class="bk-no">No. ' + b._n + "</span></span>" +
      '<span class="bk-mid"><span class="bk-t">' + esc(b.t) + "</span>" + (b.o ? '<span class="bk-o">' + esc(b.o) + "</span>" : "") + "</span>" +
      '<span class="bk-bot"><span class="bk-a">' + esc(b.a) + '</span><span class="bk-rule"></span>' +
      '<span class="bk-foot"><span class="bk-pg">' + (size ? esc(size) : "Sinopsis ›") + "</span></span></span>" +
      "</button>" +
      (b.u ? '<div class="book-two">' + bookTwo(b) + "</div>" : "") +
       "</div>";
  }

  function topTags() {
    var cnt = {}, order = [];
    for (var i = 0; i < BOOKS.length; i++) {
      var seen = {}, tg = BOOKS[i].tg.concat(BOOKS[i].g ? [BOOKS[i].g] : []);
      for (var j = 0; j < tg.length; j++) {
        var t = String(tg[j] || "").trim();
        if (!t || seen[t.toLowerCase()]) continue;
        seen[t.toLowerCase()] = 1;
        if (!(t in cnt)) { cnt[t] = 0; order.push(t); }
        cnt[t]++;
      }
    }
    order.sort(function (a, b) { return cnt[b] - cnt[a]; });
    return order.filter(function (t) { return cnt[t] < BOOKS.length || BOOKS.length < 3; }).slice(0, 8);
  }
  function exBarHtml() {
    var top = topTags();
    var h = '<div class="ex-bar" id="exbar"><div class="ex-top">' +
      '<button type="button" class="ex-toggle" id="exToggle" aria-expanded="true" aria-controls="exBody"><span class="ex-ico">⊘</span> Tanpa Tag / Kata <span class="ex-caret" aria-hidden="true">▾</span></button>' +
      '<span class="ex-sum" id="exSum" aria-live="polite"></span>' +
      '<button type="button" class="ex-reset" id="exReset" hidden>Reset</button></div>' +
      '<div class="ex-body" id="exBody">';
    if (top.length) {
      h += '<div class="ex-chips" id="exChips" role="group" aria-label="Ketuk tag untuk menyembunyikannya">';
      for (var i = 0; i < top.length; i++) h += '<button type="button" class="ex-chip" data-ex="' + esc(top[i]) + '" aria-pressed="false"><span class="ex-x">✕</span> ' + esc(top[i]) + "</button>";
      h += "</div>";
    }
    h += '<input class="ex-input" id="exq" type="text" placeholder="Kecualikan tag/kata, pisahkan koma…" aria-label="Kecualikan tag atau kata, pisahkan dengan koma" autocomplete="off"></div></div>';
    return h;
  }
  function syncEx() {
    var terms = exTerms(), active = terms.length > 0;
    var chips = app.querySelectorAll("[data-ex]");
    for (var i = 0; i < chips.length; i++) {
      var on = S.ex.indexOf(chips[i].getAttribute("data-ex").toLowerCase()) >= 0;
      chips[i].classList.toggle("on", on); chips[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
    var sum = document.getElementById("exSum"), rs = document.getElementById("exReset"), tg = document.getElementById("exToggle");
    if (sum) sum.textContent = active ? "Menyembunyikan " + fmt(EX_HIDDEN) + " judul" : "";
    if (rs) rs.hidden = !active;
    if (tg) tg.classList.toggle("active", active);
    var bar = document.getElementById("exbar");
    if (bar) bar.classList.toggle("has-ex", active);
  }

  function renderShell() {
    var hasFav = BOOKS.some(function (b) { return b.f; }), hasQw = BOOKS.some(function (b) { return b.q; });
    var h = '<div class="gy-search"><div class="gy-searchbox"><span class="gy-ico">⌕</span>' +
      '<input class="gy-input" id="q" type="search" placeholder="Cari judul, judul Mandarin, penulis, tag, atau isi sinopsis…" autocomplete="off">' +
      '<button type="button" class="gy-clear" id="qx">Hapus</button></div></div>';
    h += '<p class="gy-note gl-synnote" id="synnote"></p>';
    h += '<div class="gy-filters"><div class="gy-frow"><span class="gy-flabel">Saring</span><div class="gy-chips">' +
      '<button type="button" class="gy-chip on" data-f="all">Semua · ' + fmt(BOOKS.length) + "</button>";
    if (hasFav) h += '<button type="button" class="gy-chip" data-f="fav">★ Favorit</button>';
    if (hasQw) h += '<button type="button" class="gy-chip" data-f="qw">⚡ Transmigrasi Cepat</button>';
    for (var si = 0; si < AF_STATUS.length; si++) h += '<button type="button" class="gy-chip" data-f="st:' + esc(AF_STATUS[si][0]) + '">' + esc(AF_STATUS[si][0]) + "</button>";
    h += '</div></div><div class="gy-frow"><span class="gy-flabel">Urutan</span><div class="gy-chips">';
    var sorts = [["populer", "Terpopuler"], ["panjang", "Terpanjang"], ["pendek", "Terpendek"], ["acak", "🎲 Acak Urutan"], ["judul", "Judul A–Z"]];
    for (var i = 0; i < sorts.length; i++) h += '<button type="button" class="gy-chip' + (S.sort === sorts[i][0] ? " on" : "") + '" data-s="' + sorts[i][0] + '">' + sorts[i][1] + "</button>";
    h += "</div></div></div>";
    h += afBarsHtml();
    h += exBarHtml();
    h += afAdvHtml();
    h += afThickHtml();
    h += '<div class="kc-row"><button type="button" class="kc-btn" id="kc">🎲 Kocok Sampul Global</button><span class="kc-note" id="kcn">Pilih 1 buku acak dari daftar yang sedang tampil</span></div>';
    h += '<div class="af-sum" id="afSum" hidden></div><div class="gy-activetag" id="at" hidden></div><p class="gy-count" id="cnt"></p><div class="bk-grid" id="grid"></div><div class="gy-pager" id="pager"></div>';
    app.innerHTML = h;
    bind();
    afBind();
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
      "Menampilkan " + (start + 1) + "–" + (start + slice.length) + " dari " + fmt(VIEW.length) + " judul · total galeri " + fmt(BOOKS.length) + " judul" :
      "0 dari " + fmt(BOOKS.length) + " judul";
    var kb = document.getElementById("kc"), kn = document.getElementById("kcn");
    if (kb) { kb.disabled = !VIEW.length; kn.textContent = VIEW.length ? (VIEW.length === 1 ? "Hanya 1 judul cocok — langsung dibuka" : "Pilih 1 buku acak dari " + fmt(VIEW.length) + " judul yang tampil") : "Tidak ada judul untuk dikocok — hapus pencarian atau filter dulu"; }
    syncEx();
    afSync();
    var at = document.getElementById("at");
    if (S.tag) { at.hidden = false; at.innerHTML = 'Tag aktif: <button type="button" id="atx">#' + esc(S.tag) + " ✕</button>"; }
    else { at.hidden = true; at.innerHTML = ""; }
    document.getElementById("pager").innerHTML = pages > 1 ? '<button type="button" data-p="prev"' + (S.page <= 1 ? " disabled" : "") + '>← Sebelumnya</button><span>Halaman ' + S.page + " / " + pages + '</span><button type="button" data-p="next"' + (S.page >= pages ? " disabled" : "") + ">Berikutnya →</button>" : "";
    if (scroll) { var top = document.getElementById("cnt").getBoundingClientRect().top + global.scrollY - 90; global.scrollTo(0, Math.max(0, top)); }
  }

  /* ---------- modal detail ---------- */
  function mkModal(extraCls, bodyId, labelId) {
    var m = document.createElement("div");
    m.className = "md " + extraCls; m.hidden = true;
    m.innerHTML = '<div class="md-back" data-close="1"></div><div class="md-sheet" role="dialog" aria-modal="true" aria-labelledby="' + labelId + '">' +
      '<button type="button" class="md-x" data-close="1" aria-label="Tutup">×</button><div class="md-body" id="' + bodyId + '"></div></div>';
    document.body.appendChild(m);
    return m;
  }
  var modal = mkModal("md-book", "mdB", "mdT");
  var cmodal = mkModal("md-cmp", "cmB", "cmT");
  var toast = document.createElement("div"); toast.className = "toast"; toast.hidden = true; toast.setAttribute("role", "status"); document.body.appendChild(toast);
  var tray = document.createElement("div"); tray.className = "cmp-tray"; tray.hidden = true; document.body.appendChild(tray);
  var toastT = null, current = null, lastFocus = null;
  function showToast(msg) { toast.textContent = msg; toast.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { toast.hidden = true; }, 2000); }
  function lock() { document.documentElement.classList.toggle("md-lock", !modal.hidden || !cmodal.hidden || (kov && !kov.hidden)); }

  function cmpActions(b) {
    var sel = inCmp(b.id);
    var h = '<button type="button" class="gy-btn alt md-cmpbtn' + (sel ? " ok" : "") + '" data-cmp="1">' + (sel ? "✓ Dipilih untuk Bandingkan" : "⇄ Bandingkan") + "</button>";
    if (CMP.length === 2 && sel) h += '<button type="button" class="gy-btn md-view" data-view="1">Lihat Perbandingan</button>';
    else if (CMP.length === 2) h += '<p class="md-cmpnote">Sudah 2 buku dipilih — ketuk Bandingkan untuk mengganti buku ke-2, atau <button type="button" class="md-link" data-view="1">lihat perbandingan</button>.</p>';
    else if (CMP.length === 1 && !sel) h += '<p class="md-cmpnote">Buku 1 sudah dipilih: <b>' + esc(CMP[0].t) + "</b>. Pilih judul ini sebagai buku ke-2.</p>";
    return h;
  }
  function openBook(b, fromKocok) {
    current = b;
    var c = colorOf(b);
    var h = '<div class="md-head"><div class="md-mini" style="--c1:' + c[0] + ";--c2:" + c[1] + '"><span>' + esc((b.t || "").slice(0, 2)) + "</span></div><div class=\"md-hx\">" +
      '<h2 class="md-t" id="mdT">' + esc(b.t) + "</h2>" + (b.o ? '<div class="md-o">' + esc(b.o) + "</div>" : "") +
      '<div class="md-a">Penulis: <b>' + esc(b.a) + "</b>" + "</div></div></div>";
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
      for (var i = 0; i < b.tg.length; i++) h += '<span class="gy-tag">#' + esc(b.tg[i]) + "</span>";
      h += "</div>";
    }
    h += '<h3 class="md-sh">Sinopsis</h3><div class="md-syn">' + (b.sy ? synHTML(b.sy) : "<p>Sinopsis belum tersedia.</p>") + "</div>";
    if (b.u) h += '<div class="md-actions">' + bookTwo(b) + "</div>";
     document.getElementById("mdB").innerHTML = h;
    lastFocus = document.activeElement;
    modal.hidden = false; lock();
    document.getElementById("mdB").scrollTop = 0;
    modal.querySelector(".md-x").focus({ preventScroll: true });
  }
  function closeModal(m) {
    if (m.hidden) return;
    m.hidden = true; lock();
    if (m === modal) current = null;
    if (lastFocus && lastFocus.focus && modal.hidden && cmodal.hidden) lastFocus.focus({ preventScroll: true });
  }

  /* ---------- bandingkan berdampingan ---------- */
  function badgesOf(b) {
    var out = [];
    if (b.jj) out.push('<span class="gy-b md-jj">JJWXC</span>');
    if (b.f) out.push('<span class="gy-b md-fav">★ Favorit</span>');
    if (b.q) out.push('<span class="gy-b md-qw">⚡ Transmigrasi Cepat</span>');
    if (b.s) out.push('<span class="gy-b md-st">' + esc(b.s) + "</span>");
    return out.join("") || '<span class="cm-none">—</span>';
  }
  function openCompare() {
    if (CMP.length < 2) { showToast("Pilih 2 buku dulu untuk dibandingkan"); return; }
    var A = CMP[0], B = CMP[1];
    function row(label, fa, fb) { return '<div class="cm-lab">' + label + '</div><div class="cm-c">' + fa + '</div><div class="cm-c">' + fb + "</div>"; }
    function head(b, n) {
      var c = colorOf(b);
      return '<div class="cm-c cm-head"><div class="cm-cover" style="--c1:' + c[0] + ";--c2:" + c[1] + '"><span class="cm-n">Buku ' + n + '</span><span class="cm-ct">' + esc(b.t) + "</span></div>" +
        '<div class="cm-t">' + esc(b.t) + "</div>" + (b.o ? '<div class="cm-o">' + esc(b.o) + "</div>" : "") +
        '<div class="cm-a">' + esc(b.a) + "</div>" + (b.shelf ? '<div class="cm-sh">Rak: ' + esc(b.shelf) + "</div>" : "") + "</div>";
    }
    function num(v, unit) { return v ? fmt(v) + (unit ? " " + unit : "") : '<span class="cm-none">—</span>'; }
    function pagesOf(b) { return b.p ? fmt(b.p) + " hal." : (b.ch ? esc(b.ch) : '<span class="cm-none">—</span>'); }
    function tags(b) { return b.tg && b.tg.length ? '<div class="cm-tags">' + b.tg.map(function (t) { return '<span class="cm-tag">#' + esc(t) + "</span>"; }).join("") + "</div>" : '<span class="cm-none">—</span>'; }
    function acts(b, n) {
      var h = '<div class="cm-acts">';
      if (b.u) h += bookTwo(b);
      h += '</div>';
      return h;
    }
    var h = '<h2 class="cm-title" id="cmT">Bandingkan 2 Buku Berdampingan</h2>';
    h += '<div class="cm-grid"><div class="cm-lab cm-lab0"></div>' + head(A, 1) + head(B, 2);
    h += row("Halaman", pagesOf(A), pagesOf(B));
    h += row("Suka", num(A.l, "♥"), num(B.l, "♥"));
    h += row("Genre", A.g ? esc(A.g) : '<span class="cm-none">—</span>', B.g ? esc(B.g) : '<span class="cm-none">—</span>');
    h += row("Status / Badge", '<div class="cm-badges">' + badgesOf(A) + "</div>", '<div class="cm-badges">' + badgesOf(B) + "</div>");
    h += row("Tag / Trope", tags(A), tags(B));
    h += '<div class="cm-lab"></div><div class="cm-c">' + acts(A, 0) + '</div><div class="cm-c">' + acts(B, 1) + "</div></div>";
    h += '<div class="cm-synhead"><h3 class="md-sh">Sinopsis Lengkap</h3><div class="cm-view" role="group" aria-label="Tampilan sinopsis">' +
      '<button type="button" class="gy-chip on" data-sv="both">Berdampingan</button><button type="button" class="gy-chip" data-sv="a">Buku 1</button><button type="button" class="gy-chip" data-sv="b">Buku 2</button></div></div>';
    h += '<div class="cm-syns" id="cmSyn" data-v="both"><div class="cm-syn cm-sa"><div class="cm-synt">Buku 1 · ' + esc(A.t) + '</div><p>' + (A.sy ? esc(A.sy) : "Sinopsis belum tersedia.") + '</p></div>' +
      '<div class="cm-syn cm-sb"><div class="cm-synt">Buku 2 · ' + esc(B.t) + '</div><p>' + (B.sy ? esc(B.sy) : "Sinopsis belum tersedia.") + "</p></div></div>";
    document.getElementById("cmB").innerHTML = h;
    if (modal.hidden) lastFocus = document.activeElement;
    modal.hidden = true; current = null;
    cmodal.hidden = false; lock();
    document.getElementById("cmB").scrollTop = 0;
    cmodal.querySelector(".md-x").focus({ preventScroll: true });
  }

  function renderTray() {
    if (SHELF.mode === "beranda") return;
    var n = CMP.length;
    tray.hidden = n === 0;
    document.documentElement.classList.toggle("has-tray", n > 0);
    if (!n) { tray.innerHTML = ""; return; }
    var h = '<div class="cmp-in"><div class="cmp-txt"><b>' + n + "/2 dipilih</b>: " + esc(CMP[0].t) + (n === 2 ? " <span class=\"cmp-vs\">vs</span> " + esc(CMP[1].t) : ' <span class="cmp-hint">· pilih 1 buku lagi</span>') + "</div>";
    h += '<div class="cmp-btns">' + (n === 2 ? '<button type="button" class="gy-btn" data-view="1">Bandingkan 2 Buku</button>' : "") + '<button type="button" class="gy-btn alt" data-clear="1">Hapus</button></div></div>';
    tray.innerHTML = h;
  }
  function syncCmp() {
    renderTray();
    var pills = app.querySelectorAll(".bk-cmp");
    for (var i = 0; i < pills.length; i++) {
      var b = VIEW[+pills[i].getAttribute("data-c")], on = !!(b && inCmp(b.id));
      pills[i].classList.toggle("on", on); pills[i].setAttribute("aria-pressed", on ? "true" : "false"); pills[i].textContent = on ? "✓ Dipilih" : "⇄ Banding";
    }
    if (current && !modal.hidden) { var box = document.getElementById("mdCmp"); if (box) box.innerHTML = cmpActions(current); }
  }

  function copyText(text) {
    function done(ok) { showToast(ok ? "Tautan disalin" : "Gagal menyalin tautan"); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallback(text)); });
    else done(fallback(text));
  }
  function fallback(text) {
    try { var ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); var ok = document.execCommand("copy"); document.body.removeChild(ta); return ok; } catch (e) { return false; }
  }
  function onShared(ev, m) {
    var el = ev.target.closest("[data-close],[data-copy],[data-tag],[data-cmp],[data-view],[data-rm],[data-sv],[data-clear],[data-kocok]");
    if (!el) return;
    if (el.hasAttribute("data-kocok")) { closeModal(modal); kocok(); return; }
    if (el.hasAttribute("data-close")) { closeModal(m); return; }
    if (el.hasAttribute("data-copy")) { copyText(el.getAttribute("data-copy")); return; }
    if (el.hasAttribute("data-view")) { ensureCmpSyn().then(openCompare); return; }
    if (el.hasAttribute("data-clear")) { CMP = []; saveCmp(); syncCmp(); showToast("Pilihan perbandingan dihapus"); return; }
    if (el.hasAttribute("data-cmp")) { if (current) { var cb = current; ensureSyn(cb).then(function () { showToast(toggleCmp(cb)); }); } return; }
    if (el.hasAttribute("data-rm")) {
      var gone = CMP.splice(+el.getAttribute("data-rm"), 1)[0]; saveCmp(); syncCmp(); closeModal(cmodal);
      showToast("Dilepas: " + (gone ? gone.t : "")); return;
    }
    if (el.hasAttribute("data-sv")) {
      var v = el.getAttribute("data-sv"); document.getElementById("cmSyn").setAttribute("data-v", v);
      var cs = cmodal.querySelectorAll("[data-sv]"); for (var i = 0; i < cs.length; i++) cs[i].classList.toggle("on", cs[i] === el); return;
    }
    var tag = el.getAttribute("data-tag");
    if (tag && m === modal) { if (S.tags.indexOf(tag) < 0) S.tags.push(tag); S.page = 1; closeModal(modal); renderList(true); }
  }
  modal.addEventListener("click", function (ev) { onShared(ev, modal); });
  cmodal.addEventListener("click", function (ev) { onShared(ev, cmodal); });
  tray.addEventListener("click", function (ev) { onShared(ev, null); });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && !kcBusy) { if (!cmodal.hidden) closeModal(cmodal); else closeModal(modal); } });
  global.addEventListener("storage", function (ev) { if (ev.key === CMP_KEY) { CMP = loadCmp(); syncCmp(); } });
  global.addEventListener("pageshow", function () { CMP = loadCmp(); syncCmp(); });

  function bind() {
    var q = document.getElementById("q"), t = null;
    q.addEventListener("input", function () { clearTimeout(t); t = setTimeout(function () { S.q = q.value; S.page = 1; renderList(false); }, 160); });
    document.getElementById("qx").addEventListener("click", function () { q.value = ""; S.q = ""; S.page = 1; renderList(false); });
    var exq = document.getElementById("exq"), et = null;
    if (exq) exq.addEventListener("input", function () { clearTimeout(et); et = setTimeout(function () { S.exq = exq.value; S.page = 1; renderList(false); }, 160); });
    if (app._bb) return; app._bb = true;
    app.addEventListener("click", function (ev) {
      var el = ev.target.closest("button");
      if (!el) return;
      if (el.id === "kc") { kocok(); return; }
      if (afClick(el)) return;
      if (el.id === "exToggle") {
        var body = document.getElementById("exBody"), open = el.getAttribute("aria-expanded") !== "true";
        el.setAttribute("aria-expanded", open ? "true" : "false"); if (body) body.hidden = !open; return;
      }
      if (el.id === "exReset") {
        S.ex = []; S.exq = ""; var ei = document.getElementById("exq"); if (ei) ei.value = ""; S.page = 1; renderList(false); return;
      }
      var ex = el.getAttribute("data-ex");
      if (ex != null) {
        var key = ex.toLowerCase(), at2 = S.ex.indexOf(key);
        if (at2 >= 0) S.ex.splice(at2, 1); else S.ex.push(key);
        S.page = 1; renderList(false); return;
      }
      var c = el.getAttribute("data-c");
      if (c != null) { ev.stopPropagation(); var bk = VIEW[+c]; if (bk) ensureSyn(bk).then(function () { showToast(toggleCmp(bk)); }); return; }
      var i = el.getAttribute("data-i");
      if (i != null) { var ob = VIEW[+i]; if (ob) ensureSyn(ob).then(function () { openBook(ob); }); return; }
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

  /* ---------- kocok sampul ---------- */
  var kov = document.createElement("div");
  kov.className = "kc-ov"; kov.hidden = true;
  kov.innerHTML = '<div class="kc-box" role="status" aria-live="polite"><div class="kc-lab">🎲 Mengocok sampul…</div><div class="kc-stage" id="kcc"></div></div>';
  document.body.appendChild(kov);
  var kcBusy = false;
  function kcCard(b) {
    var c = colorOf(b), size = sizeLabel(b);
    return '<div class="kc-cv" style="--c1:' + c[0] + ";--c2:" + c[1] + '"><span class="kc-t">' + esc(b.t) + '</span><span class="kc-a">' + esc(b.a) + '</span><span class="kc-p">' + esc(size || "") + "</span></div>";
  }
  function kocok() {
    if (kcBusy) return;
    var pool = VIEW;
    if (!pool.length) { showToast("Tidak ada judul untuk dikocok — hapus pencarian atau filter dulu"); return; }
    if (pool.length === 1) { ensureSyn(pool[0]).then(function () { openBook(pool[0], true); }); return; }
    kcBusy = true;
    var pick = pool[Math.floor(Math.random() * pool.length)], frames = [], last = null, guard = 0;
    while (frames.length < 7 && guard++ < 60) {
      var b = pool[Math.floor(Math.random() * pool.length)];
      if (b === last || b === pick || (pool.length > 8 && frames.indexOf(b) >= 0)) continue;
      frames.push(b); last = b;
    }
    frames.push(pick);
    kov.hidden = false; kov.classList.remove("kc-done"); lock();
    var stage = document.getElementById("kcc"), i = 0;
    (function step() {
      stage.innerHTML = kcCard(frames[i]);
      i++;
      if (i < frames.length) { setTimeout(step, 112); return; }
      kov.classList.add("kc-done");
      setTimeout(function () {
        kov.hidden = true; kov.classList.remove("kc-done"); kcBusy = false;
        var at = VIEW.indexOf(pick), start = (S.page - 1) * PAGE_SIZE;
        if (at >= start && at < start + PAGE_SIZE) {
          var cell = document.getElementById("grid").children[at - start];
          if (cell) { cell.classList.add("bk-hl"); setTimeout(function () { cell.classList.remove("bk-hl"); }, 1800); }
        }
        ensureSyn(pick).then(function () { openBook(pick, true); });
      }, 430);
    })();
  }

  function showList(list, name) {
    S = { q: "", f: "all", sort: JJ ? "asli" : "populer", tag: "", page: 1, seed: 7, ex: [], exq: "" };
    if (name) SHELF.name = name;
    BOOKS = prep(list);
    afInit();
    afPrepare();
    renderShell();
    renderList(false);
  }
  global.BBShelf = { show: showList };

  if (SHELF.mode === "beranda") {
    var drawHome = function () {
      var counts = SHELF.homeCounts || [], left = [], groups = [];
      counts.forEach(function (n, i) { if (n > 0) left.push(i); });
      while (groups.length < 3 && left.length) {
        var weight = left.reduce(function (sum, i) { return sum + counts[i]; }, 0);
        var draw = Math.random() * weight, j = 0;
        while (j < left.length - 1 && draw >= counts[left[j]]) { draw -= counts[left[j]]; j++; }
        groups.push(left.splice(j, 1)[0]);
      }
      var mix = function (list) {
        for (var i = list.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1)), t = list[i];
          list[i] = list[j]; list[j] = t;
        }
        return list;
      };
      Promise.all(groups.map(function (i) {
        return fetch(new URL("data/beranda/" + String(i).padStart(3, "0") + ".json?v=pisah20270102", location.href)).then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        }).then(function (rows) {
          return rows.map(function (r) {
            return Object.assign({ id: r[0], t: r[1], o: r[2], a: r[3], g: r[4], p: r[5], l: r[6], s: r[7], tg: r[8] || [], u: r[9], sy: "" }, r[10] || {});
          });
        });
      })).then(function (parts) {
        var selected = [], previous = "";
        try { previous = sessionStorage.getItem("baihe-book-beranda-acak") || ""; } catch (e) {}
        parts.forEach(function (part) { selected = selected.concat(mix(part.slice()).slice(0, 4)); });
        mix(selected);
        var key = function (list) { return list.map(function (b) { return b.id; }).sort().join("|"); };
        if (key(selected) === previous) {
          var alternatives = [].concat.apply([], parts).filter(function (b) { return selected.indexOf(b) < 0; });
          if (alternatives.length) selected[0] = alternatives[Math.floor(Math.random() * alternatives.length)];
        }
        try { sessionStorage.setItem("baihe-book-beranda-acak", key(selected)); } catch (e) {}
        BYID = {};
        selected.forEach(function (b) {
          b._syLoaded = !b._bucket;
          if (b._bucket) BYID[b.id] = b;
        });
        BOOKS = VIEW = prep(selected);
        app.innerHTML = '<div class="bk-grid" id="grid">' + VIEW.map(function (b, k) { return coverHtml(b, k); }).join("") + "</div>";
        app.setAttribute("data-ready", "1");
      }).catch(function () {
        app.innerHTML = '<div class="gy-empty">Novel gagal dimuat. Muat ulang halaman atau <a href="galeri.html">buka Galeri</a>.</div>';
      });
    };
    app.addEventListener("click", function (ev) {
      var cover = ev.target.closest(".bk[data-i]");
      if (!cover) return;
      var b = VIEW[+cover.getAttribute("data-i")];
      if (b) ensureSyn(b).then(function () { openBook(b); });
    });
    drawHome();
    global.addEventListener("pageshow", function (ev) { if (ev.persisted) drawHome(); });
    return;
  }

  renderTray();
  app.innerHTML = '<div class="gy-loading">Memuat galeri seluruh katalog…</div>';
  fetch(new URL(SHELF.data || "data/galeri.json", location.href).href).then(function (r) {
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  }).then(function (J) {
    NB = J.nb || 64;
    var list = (J.books || []).map(function (r) {
      return { id: r[0], t: r[1] || "", o: r[2] || "", a: r[3] || "Tidak tercatat", g: r[4] || "", p: r[5] || 0, l: r[6] || 0, s: r[7] || "", tg: r[8] || [], u: r[9] || "", f: !!r[10], q: !!r[11], sy: "" };
    }).filter(function (b) { return !/jjwxc/i.test(b.u); });
    for (var i = 0; i < list.length; i++) BYID[list[i].id] = list[i];
    showList(list, "Galeri Katalog Tanpa Sekat");
    synNote();
    ensureCmpSyn().then(function () { syncCmp(); });
    setTimeout(backgroundSyn, 300);
    global.BBGaleri = { total: list.length, synDone: function () { return SYN_DONE; }, buckets: NB };
  }).catch(function (err) {
    app.innerHTML = '<div class="gy-empty">Galeri gagal dimuat: ' + esc(err.message) + "</div>";
  });
})(window);
