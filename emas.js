/* Hero karakter berputar + latar partikel emas. Tidak mengubah fitur lain. */
(function () {
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DATA = [
    ["JOKI RANK", "Dari Epic sampai Immortal. Bisa per bintang atau paket.", "BUKA JOKI →", "joki"],
    ["TOP UP DIAMOND", "Diamond dan item spesial ML, harganya jelas.", "TOP UP SEKARANG →", "topup"],
    ["JUAL BELI AKUN", "Akun ML pilihan, rank dan jumlah skin kelihatan jelas.", "LIHAT AKUN →", "akun"],
    ["CEK TRANSAKSI", "Punya kode order? Cek status pesananmu di sini.", "CEK PESANAN →", "trx"]
  ];

  function bg() {
    if (document.getElementById("fxParticles")) return;
    var n = document.createElement("div"); n.className = "neb"; n.setAttribute("aria-hidden", "true"); document.body.prepend(n);
    if (reduce) return;
    var cv = document.createElement("canvas"); cv.id = "fxParticles"; cv.setAttribute("aria-hidden", "true"); document.body.prepend(cv);
    var x = cv.getContext("2d"), P = [], run = true;
    function size() { cv.width = innerWidth; cv.height = innerHeight; }
    size(); addEventListener("resize", size);
    for (var i = 0; i < 40; i++) P.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: Math.random() * 1.8 + 0.5, v: Math.random() * 0.4 + 0.15 });
    document.addEventListener("visibilitychange", function () { run = !document.hidden; if (run) frame(); });
    function frame() {
      if (!run) return;
      x.clearRect(0, 0, cv.width, cv.height);
      for (var k = 0; k < P.length; k++) {
        var p = P[k]; p.y -= p.v; if (p.y < -5) { p.y = cv.height + 5; p.x = Math.random() * cv.width; }
        x.fillStyle = "rgba(240,180,58," + (0.2 + p.r / 6) + ")"; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill();
      }
      requestAnimationFrame(frame);
    }
    frame();
  }

  function hero() {
    var root = document.getElementById("home");
    if (!root || !root.classList.contains("eh")) return;
    var cards = [].slice.call(root.querySelectorAll(".eh-card")), dots = [].slice.call(root.querySelectorAll(".eh-dots i"));
    var T = document.getElementById("ehT"), Pp = document.getElementById("ehP"), B = document.getElementById("ehB");
    var i = 0, timer = null, hover = false, visible = true;
    function W() { return innerWidth > 900 ? 300 : Math.min(150, innerWidth * 0.38); }
    function layout(initial) {
      var w = W();
      cards.forEach(function (c, k) {
        var o = (k - i + 4) % 4; if (o > 2) o -= 4; var a = Math.abs(o);
        c.style.transform = "translateX(-50%) translateX(" + (o * w) + "px) scale(" + (1 - a * 0.3) + ")";
        c.style.opacity = a > 1 ? 0 : 1 - a * 0.55;
        c.style.zIndex = 10 - a;
        c.style.filter = a ? "brightness(.45) saturate(.7)" : "none";
        c.style.pointerEvents = a > 1 ? "none" : "auto";
        c.tabIndex = a === 0 ? 0 : -1;
      });
      dots.forEach(function (d, k) { d.classList.toggle("on", k === i); });
      var d = DATA[i];
      if (initial || reduce) { T.textContent = d[0]; Pp.textContent = d[1]; B.textContent = d[2]; return; }
      T.style.opacity = Pp.style.opacity = B.style.opacity = 0;
      setTimeout(function () { T.textContent = d[0]; Pp.textContent = d[1]; B.textContent = d[2]; T.style.opacity = Pp.style.opacity = B.style.opacity = 1; }, 220);
    }
    function set(n) { i = (n + 4) % 4; layout(); restart(); }
    function restart() { clearInterval(timer); if (!reduce) timer = setInterval(function () { if (!hover && visible && !document.hidden) { i = (i + 1) % 4; layout(); } }, 3200); }
    function open(kind) {
      if (kind === "trx") {
        var more = document.querySelector('.dock__btn[data-page="more"]'); if (more) more.click();
        setTimeout(function () { var b = [].slice.call(document.querySelectorAll(".more-list button")).filter(function (x) { return /transaksi/i.test(x.textContent); })[0]; if (b) b.click(); }, 40);
        return;
      }
      var btn = document.querySelector('.dock__btn[data-page="' + kind + '"]'); if (btn) btn.click();
    }
    cards.forEach(function (c, k) { c.addEventListener("click", function () { if (k === i) open(DATA[i][3]); else set(k); }); });
    dots.forEach(function (d, k) { d.addEventListener("click", function () { set(k); }); });
    B.addEventListener("click", function () { open(DATA[i][3]); });
    root.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hover = true; });
    root.addEventListener("pointerleave", function () { hover = false; });
    var sx = null;
    root.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    root.addEventListener("touchend", function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 40) set(i + (dx < 0 ? 1 : -1)); }, { passive: true });
    addEventListener("resize", function () { layout(true); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(root);
    layout(true); restart();
  }

  function run() { bg(); hero(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
