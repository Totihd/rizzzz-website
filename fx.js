/* RizzzStore tampilan baru. Tidak mengubah data atau fitur; hanya menambah gambar dan gerakan. */
(function () {
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var UID = 0;
  function h(html) { var t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; }

  /* ---------- SVG asli buatan sendiri ---------- */
  function diamond(c1, c2) {
    var id = "dg" + (++UID);
    return '<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs>' +
      '<path d="M12 6h24l9 12-21 25L3 18z" fill="url(#' + id + ')"/><path d="M3 18h42M17 6l-5 12 12 25 12-25-5-12M24 43 17 18M24 43l7-25" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  }
  var RANK = { epic: ["#3ddc97", "#127a55"], legend: ["#ffd25a", "#b97a10"], mythic: ["#c07bff", "#5b21b6"], honor: ["#ff7aa8", "#a3195b"], glory: ["#ffb35a", "#c2410c"], immortal: ["#e3c9ff", "#7c3aed"], grand: ["#9fc2ff", "#2c5db8"] };
  function rankIcon(label) {
    var l = (label || "").toLowerCase(), found = null, pos = -1;
    Object.keys(RANK).forEach(function (k) { var i = l.lastIndexOf(k === "grand" ? "grand" : k); if (i > pos) { pos = i; found = k; } });
    var c = RANK[found || "grand"], id = "rk" + (++UID);
    return '<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient></defs>' +
      '<path d="M24 3 42 10v14c0 10-7.5 17.5-18 21C13.500 41.500 6 34 6 24V10z" fill="url(#' + id + ')"/><path d="M24 3 42 10v14c0 10-7.500 17.500-18 21" fill="#fff" fill-opacity=".14"/>' +
      '<path d="M15 25l9-8 9 8M15 33l9-8 9 8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".92"/></svg>';
  }
  function ticketIcon() {
    return '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 14h38v7a3 3 0 0 0 0 6v7H5v-7a3 3 0 0 0 0-6z" fill="#ffb35a"/><path d="M5 14h38v7a3 3 0 0 0 0 6v7H5v-7a3 3 0 0 0 0-6z" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.4"/><path d="M17 17v14" stroke="#7a3a00" stroke-width="2" stroke-dasharray="3 3"/><path d="m30 19 2 4 4 .5-3 3 .8 4.200L30 28.500 26.200 30.700 27 26.500l-3-3 4-.5z" fill="#fff" fill-opacity=".9"/></svg>';
  }
  function sparkles(n) {
    var s = "";
    for (var i = 0; i < n; i++) { var x = 20 + (i * 53) % 260, y = 14 + (i * 37) % 110; s += '<circle class="spark" cx="' + x + '" cy="' + y + '" r="' + (1.5 + i % 3) + '" fill="#9cc2ff" style="transform-origin:' + x + 'px ' + y + 'px"/>'; }
    return s;
  }
  function topupArt() {
    return '<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + sparkles(12) +
      '<g transform="translate(150 70)"><g transform="translate(-92 14) rotate(-14) scale(1.1)">' + diamond("#7fe0ff", "#1c6fb8").replace('<svg viewBox="0 0 48 48" aria-hidden="true">', "<svg viewBox='0 0 48 48' width='48' height='48' x='-24' y='-24' aria-hidden='true'>") + '</g>' +
      '<g transform="translate(0 -4) scale(1.9)"><svg viewBox="0 0 48 48" width="48" height="48" x="-24" y="-24">' + diamond("#9be8ff", "#2178d4").replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "") + '</svg></g>' +
      '<g transform="translate(88 20) rotate(12) scale(1.2)"><svg viewBox="0 0 48 48" width="48" height="48" x="-24" y="-24">' + diamond("#b3a1ff", "#4a2fb0").replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "") + '</svg></g></g></svg>';
  }

  /* ---------- gambar per kartu kategori beranda ---------- */
  var MEDIA = { "#joki": "assets/chars/char2.webp", "#akun": "assets/chars/char4.webp", "#topup": null };
  function decorateCats() {
    document.querySelectorAll("a.cat").forEach(function (a) {
      if (a.querySelector(".cat__media")) return;
      var key = a.getAttribute("href"), box = h('<div class="cat__media"></div>');
      if (MEDIA[key]) { var im = new Image(); im.src = MEDIA[key]; im.alt = ""; im.loading = "lazy"; im.decoding = "async"; box.append(im); }
      else box.innerHTML = topupArt();
      a.prepend(box);
    });
  }

  /* ---------- banner di atas halaman Joki / Top Up / Akun ---------- */
  var HERO = {
    joki: ["Joki Mobile Legends", "Rank naik, kamu tinggal santai", "Epic sampai Immortal. Region ID dan MY.", "assets/chars/char2.webp"],
    topup: ["Top Up Diamond", "Isi diamond dan item spesial", "Pesan lewat WhatsApp, dikonfirmasi admin dulu.", null],
    akun: ["Jual Beli Akun", "RIZZZPEDIA", "Rank dan skin jelas, bisa dibagikan ke status.", "assets/chars/char4.webp"]
  };
  function addPageHeroes() {
    var back = document.querySelector(".backrow");
    if (!back || document.querySelector(".pagehero")) return;
    Object.keys(HERO).forEach(function (v) {
      var d = HERO[v], el = h('<div class="pagehero shell" data-view-in="' + v + '"><div class="pagehero__txt"><p></p><h2></h2><span></span></div></div>');
      el.querySelector("p").textContent = d[1]; el.querySelector("h2").textContent = d[0]; el.querySelector("span").textContent = d[2];
      if (d[3]) { var im = new Image(); im.src = d[3]; im.alt = ""; im.decoding = "async"; el.append(im); }
      else el.insertAdjacentHTML("beforeend", topupArt());
      back.after(el);
    });
  }

  function heroFirst() {
    var back = document.querySelector(".backrow");
    if (!back || (back.nextElementSibling && back.nextElementSibling.classList.contains("pagehero"))) return;
    document.querySelectorAll(".pagehero").forEach(function (el) { back.after(el); });
  }

  /* ---------- ticker ---------- */
  function addTicker() {
    var hero = document.getElementById("home");
    if (!hero || document.querySelector(".ticker")) return;
    var items = ["Joki Rank", "Epic <b>→</b> Immortal", "Top Up Diamond", "Jual Beli Akun", "Order via WhatsApp", "Admin 24/7"];
    var row = items.concat(items).map(function (t) { return "<span>" + t + "</span>"; }).join("<span><b>◆</b></span>");
    var t = h('<div class="ticker" data-view-in="home" aria-hidden="true"><div class="ticker__row">' + row + '<span><b>◆</b></span></div></div>');
    hero.after(t);
  }

  /* ---------- ikon pada kartu paket joki dan top up (dibuat dinamis) ---------- */
  function decorateCards(root) {
    (root || document).querySelectorAll(".jp-card:not([data-ico])").forEach(function (c) {
      c.dataset.ico = "1";
      var name = c.querySelector(".jp-name"); if (!name) return;
      var top = h('<span class="jp-top"></span>'), ico = h('<span class="jp-ico">' + rankIcon(name.textContent) + "</span>");
      c.prepend(top); top.append(ico, name);
    });
    (root || document).querySelectorAll(".tu-card:not([data-ico])").forEach(function (c) {
      c.dataset.ico = "1";
      var name = c.querySelector(".tu-card__name"); if (!name) return;
      var t = name.textContent.toLowerCase(), special = /weekly|elite|epic bundle|pass|bundle|starlight|twilight/.test(t);
      var n = parseInt((t.match(/\d+/) || [0])[0], 10);
      var col = n >= 500 ? ["#b3a1ff", "#4a2fb0"] : n >= 100 ? ["#9be8ff", "#2178d4"] : ["#7fe0ff", "#1c6fb8"];
      var top = h('<span class="tu-top"></span>'), ico = h('<span class="tu-ico">' + (special ? ticketIcon() : diamond(col[0], col[1])) + "</span>");
      c.prepend(top); top.append(ico, name);
    });
  }

  /* ---------- muncul bertahap saat discroll ---------- */
  var io = null;
  function observeFx() {
    if (reduce || !("IntersectionObserver" in window)) return;
    if (!io) io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("fx-in"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    document.querySelectorAll(".cat,.pay-card,.jp-card,.tu-card,.service,.trust > *,.acc-card,.pagehero").forEach(function (el) {
      if (el.dataset.fx) return;
      el.dataset.fx = "1";
      var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty("--fi", Math.min(sib, 6));
      el.classList.add("fx");
      io.observe(el);
    });
  }

  function sweep() {
    document.querySelectorAll(".fx:not(.fx-in)").forEach(function (el) {
      if (!el.offsetParent) return;
      var r = el.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) el.classList.add("fx-in");
    });
  }

  /* ---------- miring halus kartu saat kursor lewat (desktop) ---------- */
  function tilt() {
    if (reduce || !matchMedia("(hover:hover) and (pointer:fine)").matches) return;
    document.addEventListener("pointermove", function (e) {
      var c = e.target.closest && e.target.closest("a.cat");
      if (!c) return;
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      c.style.transform = "perspective(800px) rotateY(" + x * 6 + "deg) rotateX(" + -y * 6 + "deg) translateY(-2px)";
    });
    document.addEventListener("pointerout", function (e) { var c = e.target.closest && e.target.closest("a.cat"); if (c) c.style.transform = ""; });
  }

  /* ---------- progress scroll + parallax hero ---------- */
  function scrollFx() {
    var bar = h('<div class="fx-progress" aria-hidden="true"></div>'); document.body.append(bar);
    var art = document.querySelector(".hero__art img, .hero img"), tick = false;
    function upd() {
      tick = false;
      var max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, scrollY / max) : 0) + ")";
      if (art && !reduce && scrollY < 900) art.style.translate = "0 " + (scrollY * 0.08) + "px";
    }
    addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }

  /* ---------- transisi saat pindah menu ---------- */
  function viewAnim() {
    if (reduce) return;
    var main = document.getElementById("main"); if (!main) return;
    new MutationObserver(function () {
      main.classList.remove("view-anim"); void main.offsetWidth; main.classList.add("view-anim");
      setTimeout(observeFx, 50); setTimeout(sweep, 120); setTimeout(sweep, 700);
    }).observe(document.body, { attributes: true, attributeFilter: ["data-view"] });
  }

  function run() {
    decorateCats(); addPageHeroes(); addTicker(); decorateCards(); observeFx(); tilt(); scrollFx(); viewAnim();
    var pending = false;
    new MutationObserver(function () {
      if (pending) return; pending = true;
      requestAnimationFrame(function () { pending = false; heroFirst(); decorateCards(); observeFx(); });
    }).observe(document.getElementById("main") || document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
