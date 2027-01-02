(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  let WHATSAPP = "6282289148143";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const revealEls = $$("[data-reveal]");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach((el) => io.observe(el));
  }

  const intro = $("#intro");
  if (intro) {
    const introBar = $("#introBar");
    const introFill = $("#introFill");
    const introPct = $("#introPct");
    const introStatus = $("#introStatus");
    let introDone = false;

    const finishIntro = (instant) => {
      if (introDone) return;
      introDone = true;
      document.body.classList.remove("has-intro");
      document.body.classList.add("is-entered");
      if (instant) { intro.remove(); return; }
      intro.classList.add("is-leaving");
      window.setTimeout(() => intro.remove(), 720);
    };

    let introSeen = false;
    try { introSeen = sessionStorage.getItem("rzIntro") === "1"; } catch (e) {}

    if (reduceMotion || introSeen) {
      finishIntro(true);
    } else {
      try { sessionStorage.setItem("rzIntro", "1"); } catch (e) {}

      const STATUS = ["Menyiapkan layanan…", "Memuat pricelist…", "Menghubungkan admin…", "Siap masuk."];
      let progress = 0;
      const timer = window.setInterval(() => {
        progress = Math.min(100, progress + 6 + Math.random() * 12);
        const pct = Math.floor(progress);
        introFill.style.width = pct + "%";
        introPct.textContent = pct + "%";
        introBar.setAttribute("aria-valuenow", String(pct));
        introStatus.textContent = STATUS[Math.min(STATUS.length - 1, Math.floor(pct / 26))];
        if (progress >= 100) {
          window.clearInterval(timer);
          window.setTimeout(() => finishIntro(false), 420);
        }
      }, 150);

      window.setTimeout(() => finishIntro(false), 6500);
    }
  }

  let audioCtx = null;

  function tick(kind) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = audioCtx || new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const t = audioCtx.currentTime;
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      const hi = kind === "confirm" ? 880 : kind === "open" ? 700 : 560;
      const lo = kind === "confirm" ? 1240 : kind === "open" ? 470 : 400;
      o.type = "triangle";
      o.frequency.setValueAtTime(hi, t);
      o.frequency.exponentialRampToValueAtTime(lo, t + 0.07);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.09, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t); o.stop(t + 0.12);
    } catch (e) {}
  }

  document.addEventListener("pointerdown", (e) => {
    const hit = e.target.closest && e.target.closest("a[href], button:not([disabled])");
    if (hit) tick();
  }, { passive: true });

  const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const visibleFocusables = (modal) =>
    $$(FOCUSABLE, modal).filter((el) => el.offsetWidth || el.offsetHeight || el.getClientRects().length);

  let lastFocused = null;

  const openModal = (id) => {
    const modal = document.getElementById(id);
    if (!modal) return;
    lastFocused = document.activeElement;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("has-modal");
    const focusable = visibleFocusables(modal)[0];
    if (focusable) focusable.focus();
  };
  const closeModal = (id) => {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    if (!$(".modal.is-open")) {
      document.body.classList.remove("has-modal");

      if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
      lastFocused = null;
    }
  };
  const closeAllModals = () => $$(".modal.is-open").forEach((m) => closeModal(m.id));

  $$("[data-open-modal]").forEach((btn) =>
    btn.addEventListener("click", () => openModal(btn.getAttribute("data-open-modal"))));
  $$("[data-close-modal]").forEach((btn) =>
    btn.addEventListener("click", () => closeModal(btn.getAttribute("data-close-modal"))));
  $$(".modal").forEach((modal) =>
    modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(modal.id); }));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeAllModals(); return; }
    if (e.key !== "Tab") return;
    const modal = $(".modal.is-open");
    if (!modal) return;
    const items = visibleFocusables(modal);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || !modal.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !modal.contains(active))) {
      e.preventDefault();
      first.focus();
    }
  });

  const IDR = (v) => "Rp " + Math.round(v).toLocaleString("id-ID");
  const MYR = (v) =>
    (Math.round(v * 100) / 100).toLocaleString("id-ID", { maximumFractionDigits: 2 }) + " RM";
  const priceText = (v, region) => (region === "MY" ? MYR(v) : IDR(v));

  const PRICING = {
    "Joki Mobile Legend": {
      qtyLabel: "Jumlah bintang",
      packages: {
        ID: [["EPIC", 3000], ["LEGEND", 5000], ["MYTHIC", 7000], ["HONOR", 10000], ["GLORY", 12000], ["IMMO", 15000]],
        MY: [["EPIC", 0.6], ["LEGEND", 1.15], ["MYTHIC", 1.6], ["HONOR", 2.29], ["GLORY", 2.75], ["IMMO", 3.44]],
      },
    },
    "Joki Gendong": {
      qtyLabel: "Jumlah bintang",
      packages: {
        ID: [["EPIC", 5000], ["LEGEND", 7000], ["MYTHIC", 9000], ["HONOR", 12000], ["GLORY", 15000], ["IMMO", 18000]],
        MY: [["EPIC", 1.15], ["LEGEND", 1.6], ["MYTHIC", 2.06], ["HONOR", 2.75], ["GLORY", 3.44], ["IMMO", 4.12]],
      },
    },
    "Joki Montage": {
      qtyLabel: "Jumlah paket",
      packages: {
        ID: [["InGame · 30 detik", 20000], ["InGame · 40 detik", 25000], ["InGame · 1 menit", 35000], ["Replay · 30 detik", 30000], ["Replay · 40 detik", 35000], ["Replay · 1 menit", 45000]],
        MY: [["InGame · 30 detik", 4.5], ["InGame · 40 detik", 5.6], ["InGame · 1 menit", 7.9], ["Replay · 30 detik", 6.8], ["Replay · 40 detik", 7.9], ["Replay · 1 menit", 10.3]],
      },
    },
    "Joki Classic / CLWR": {
      qtyLabel: "Jumlah paket",
      packages: {
        ID: [["Classic / Win — Honor", 5000], ["Classic / Win — Glory", 6000], ["Classic 10x Wins", 40000], ["Classic 10x Wins — Honor", 47000], ["Classic 10x Wins — Glory", 50000]],
        MY: [],
      },
    },
  };

  let presetOrder = null;

  const orderForm = $("#orderForm");
  if (orderForm) {
    const serviceSel = $("#orderService");
    const regionSel = $("#orderRegion");
    const packageSel = $("#orderPackage");
    const qtyInput = $("#orderQty");
    const qtyLabel = $("#orderQtyLabel");
    const totalEl = $("#orderTotal");
    const orderPanel = orderForm.closest(".panel");

    const currentList = () => {
      const cfg = PRICING[serviceSel.value];
      return cfg ? cfg.packages[regionSel.value] || [] : [];
    };

    function updateTotal() {
      const cfg = PRICING[serviceSel.value];
      const unit = currentList().find(([name]) => name === packageSel.value);
      if (!cfg || !unit) {
        totalEl.textContent = serviceSel.value ? "Pilih paket" : "Pilih layanan & paket";
        return;
      }
      const qty = Math.max(1, Math.floor(Number(qtyInput.value) || 1));
      let text = priceText(unit[1] * qty, regionSel.value);
      if (qty > 1) text += "  ·  " + priceText(unit[1], regionSel.value) + " × " + qty;
      totalEl.textContent = text;
    }

    function fillPackages() {
      const cfg = PRICING[serviceSel.value];
      packageSel.innerHTML = "";
      qtyLabel.textContent = cfg ? cfg.qtyLabel : "Jumlah";
      if (!cfg) {
        packageSel.disabled = true;
        packageSel.appendChild(new Option("Pilih layanan dulu", ""));
        return updateTotal();
      }
      const list = currentList();
      if (!list.length) {
        packageSel.disabled = true;
        packageSel.appendChild(new Option("Harga belum tersedia — tanya admin", ""));
        return updateTotal();
      }
      packageSel.disabled = false;
      packageSel.appendChild(new Option("Pilih paket", ""));
      list.forEach(([name]) => packageSel.appendChild(new Option(name, name)));
      updateTotal();
    }

    serviceSel.addEventListener("change", fillPackages);
    regionSel.addEventListener("change", () => {
      const keep = packageSel.value;
      fillPackages();
      if ([...packageSel.options].some((o) => o.value === keep)) packageSel.value = keep;
      updateTotal();
    });
    packageSel.addEventListener("change", updateTotal);
    qtyInput.addEventListener("input", updateTotal);

    fillPackages();

    orderForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!orderForm.reportValidity()) return;

      const val = (id) => (document.getElementById(id)?.value || "").trim();
      const qty = Math.max(1, Math.floor(Number(qtyInput.value) || 1));
      const unit = currentList().find(([name]) => name === packageSel.value);
      const lines = [
        "Halo RizzzStore.id, saya mau order.",
        "",
        "Layanan: " + val("orderService"),
        "Region: " + (regionSel.value === "MY" ? "Malaysia" : "Indonesia"),
        unit ? "Paket: " + unit[0] : "",
        unit && qty > 1 ? qtyLabel.textContent + ": " + qty : "",
        unit ? "Estimasi total: " + priceText(unit[1] * qty, regionSel.value) + " (konfirmasi admin)" : "",
        "Nama/Nick: " + val("orderName"),
        val("orderHero") ? "Req Hero: " + val("orderHero") : "",
        val("orderNote") ? "Catatan: " + val("orderNote") : "",
      ].filter(Boolean);

      window.open(
        `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.join("\n"))}`,
        "_blank", "noopener"
      );
    });

    function applyPreset(service, pkg, region, qty) {
      if (service && PRICING[service]) serviceSel.value = service;
      if (region) regionSel.value = region;
      fillPackages();
      if (pkg) {
        const has = () => [...packageSel.options].some((o) => o.value === pkg);
        if (!has() && !region) {
          const other = regionSel.value === "MY" ? "ID" : "MY";
          const cfg = PRICING[serviceSel.value];
          if (cfg && (cfg.packages[other] || []).some(([n]) => n === pkg)) {
            regionSel.value = other;
            fillPackages();
          }
        }
        if (has()) packageSel.value = pkg;
      }
      qtyInput.value = String(Math.max(1, Math.floor(Number(qty) || 1)));
      updateTotal();

      closeAllModals();
      const target = document.getElementById("order");
      if (target) target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      if (orderPanel) {
        orderPanel.classList.add("is-flash");
        window.setTimeout(() => orderPanel.classList.remove("is-flash"), 1400);
      }
    }
    presetOrder = applyPreset;
    const _applyPreset = applyPreset;
    presetOrder = (...a) => { if (window.setJokiMode) window.setJokiMode("bintang"); return _applyPreset(...a); };

    $$(".price-row__pick").forEach((btn) => {
      btn.addEventListener("click", () => {
        const modal = btn.closest(".modal");
        const block = btn.closest(".price-block");
        applyPreset(
          modal && modal.getAttribute("data-service"),
          btn.getAttribute("data-package"),
          (block && block.getAttribute("data-region")) || null
        );
      });
    });

    $$("[data-order-cta]").forEach((cta) => {
      cta.addEventListener("click", (event) => {
        event.preventDefault();
        const modal = cta.closest(".modal");
        applyPreset(modal && modal.getAttribute("data-service"), null, null);
      });
    });
  }

  const SUPABASE_URL = "https://rxjtlfqhannwlcxbalny.supabase.co";
  const SUPABASE_KEY = "sb_publishable_PizOBYcrKA5DilDZw_JEcg_VtgKN6wN";

  const reviewForm = $("#reviewForm");
  const reviewList = $("#reviewList");
  const averageRating = $("#averageRating");
  const reviewStatus = $("#reviewStatus");
  const starButtons = $$(".star-btn");
  let selectedRating = 0;

  const SUPA_HEADERS = {
    apikey: SUPABASE_KEY,
    Authorization: "Bearer " + SUPABASE_KEY,
    "Content-Type": "application/json",
  };
  async function supabaseSelectReviews() {
    const res = await fetch(
      SUPABASE_URL + "/rest/v1/reviews?select=*&order=created_at.desc&limit=30",
      { headers: SUPA_HEADERS, cache: "no-store" }
    );
    if (!res.ok) throw new Error("Supabase REST HTTP " + res.status);
    return res.json();
  }
  async function supabaseInsertReview(row) {
    const res = await fetch(SUPABASE_URL + "/rest/v1/reviews", {
      method: "POST",
      headers: Object.assign({ Prefer: "return=minimal" }, SUPA_HEADERS),
      body: JSON.stringify(row),
    });
    if (!res.ok) throw new Error("Supabase REST HTTP " + res.status);
  }

  const REVIEW_CACHE_KEY = "rzReviewsCache";
  function readReviewCache() {
    try {
      const v = JSON.parse(localStorage.getItem(REVIEW_CACHE_KEY) || "null");
      if (v && Array.isArray(v.rows)) return v.rows;
    } catch (e) {  }
    return null;
  }
  function writeReviewCache(rows) {
    try {
      localStorage.setItem(REVIEW_CACHE_KEY, JSON.stringify({ t: Date.now(), rows }));
    } catch (e) {  }
  }

  const stars = (n) => "★".repeat(n) + "☆".repeat(Math.max(0, 5 - n));

  function updateRatingLd(rows) {
    const el = document.getElementById("ldRating");
    if (!el) return;
    const list = (rows || []).filter(
      (r) => !isToxic(r.name) && !isToxic(r.text) && Number(r.rating) >= 1
    );
    if (!list.length) { el.textContent = ""; return; }
    const avg = list.reduce((s, r) => s + Number(r.rating), 0) / list.length;
    el.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": "https://rizzzstore.my.id/#org",
      name: "RizzzStore.id",
      url: "https://rizzzstore.my.id/",
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: Number(avg.toFixed(1)),
        reviewCount: list.length,
        bestRating: 5,
        worstRating: 1,
      },
    });
  }

  const TOXIC_WORDS = [
    "puki", "pukimak", "puk1", "kontol", "kntl", "memek", "mmk", "pepek",
    "ngentot", "ngentod", "ngntd", "entot",
    "tai", "tahi", "bangsat", "bangke", "bajingan", "keparat", "kampret",
    "anjing", "anjeng", "anjg", "anjir", "asu", "babi", "kunyuk",
    "goblok", "goblog", "tolol", "bego", "idiot", "bodoh", "dungu",
    "jancok", "jancuk", "jancik", "cok", "kimak", "setan",
    "fuck", "fuk", "shit", "bitch", "bastard", "asshole", "dick", "pussy",
    "bokep", "colmek", "coli", "sex", "ngaceng", "sange",
  ];
  const toxicRe = new RegExp(
    "(^|[^a-z0-9])(" + TOXIC_WORDS.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")([^a-z0-9]|$)",
    "i"
  );
  const isToxic = (value) => toxicRe.test(String(value || "").toLowerCase());

  function renderReviews(rows) {
    rows = (Array.isArray(rows) ? rows : []).filter(
      (row) => !isToxic(row.name) && !isToxic(row.text)
    );
    updateRatingLd(rows);
    reviewList.innerHTML = "";
    if (!rows.length) {
      const empty = document.createElement("p");
      empty.className = "review-empty mono";
      empty.textContent = "Belum ada ulasan. Jadilah yang pertama!";
      reviewList.appendChild(empty);
      averageRating.textContent = "★ 0.0";
      return;
    }

    const avg = rows.reduce((sum, row) => sum + Number(row.rating || 0), 0) / rows.length;
    averageRating.textContent = "★ " + avg.toFixed(1);

    rows.slice(0, 8).forEach((row) => {
      const item = document.createElement("div");
      item.className = "review-item";

      const top = document.createElement("div");
      top.className = "review-item__top";

      const name = document.createElement("span");
      name.className = "review-item__name";
      name.textContent = row.name ?? "Anonim";

      const rate = document.createElement("span");
      rate.className = "review-item__stars";
      rate.textContent = stars(Number(row.rating) || 0);

      top.append(name, rate);

      const text = document.createElement("p");
      text.className = "review-item__text";
      text.textContent = row.text ?? "";

      item.append(top, text);
      reviewList.appendChild(item);
    });
  }

  async function loadReviews() {

    const cached = readReviewCache();
    if (cached && cached.length) renderReviews(cached);

    try {
      const data = await supabaseSelectReviews();
      if (Array.isArray(data)) {
        renderReviews(data);
        writeReviewCache(data);
      }
    } catch (err) {
      console.error("RizzzStore review error:", err);

      if (!cached || !cached.length) {
        reviewList.innerHTML =
          '<p class="review-empty mono">Ulasan belum dapat dimuat.<br>Silakan coba lagi nanti.</p>';
      }
    }
  }

  if (reviewForm) {
    const setRating = (value, moveFocus) => {
      selectedRating = Math.max(0, Math.min(5, value));
      starButtons.forEach((b, i) => {
        const on = i < selectedRating;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-checked", String(on));
        if (moveFocus && i === selectedRating - 1) b.focus();
      });
    };
    starButtons.forEach((btn, i) => {
      btn.addEventListener("click", () => setRating(Number(btn.dataset.star), false));
      btn.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          e.preventDefault(); setRating(selectedRating + 1, true);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
          e.preventDefault(); setRating(selectedRating - 1, true);
        }
      });
    });

    reviewForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const honeypot = $("#reviewWebsite");
      if (honeypot && honeypot.value.trim()) {
        reviewForm.reset();
        reviewStatus.textContent = "Ulasan berhasil dikirim. Terima kasih!";
        return;
      }

      let lastSent = 0;
      try { lastSent = Number(localStorage.getItem("rzReviewAt") || 0); } catch (e) {  }
      if (Date.now() - lastSent < 60000) {
        reviewStatus.textContent = "Tunggu sebentar sebelum mengirim ulasan lagi.";
        return;
      }

      if (!selectedRating) { reviewStatus.textContent = "Pilih rating bintang dulu."; return; }

      const name = $("#reviewName").value.trim();
      const text = $("#reviewText").value.trim();
      if (!name || !text) { reviewStatus.textContent = "Isi nama dan ulasan."; return; }
      if (isToxic(name) || isToxic(text)) {
        reviewStatus.textContent = "Ulasan mengandung kata yang tidak pantas. Mohon gunakan bahasa yang sopan.";
        return;
      }
      reviewForm.style.opacity = ".6";
      reviewStatus.textContent = "Mengirim ulasan...";

      try {
        await supabaseInsertReview({ name, rating: selectedRating, text });
      } catch (error) {
        reviewForm.style.opacity = "";
        reviewStatus.textContent = "Gagal mengirim. Coba lagi.";
        console.error(error);
        return;
      }

      reviewForm.style.opacity = "";

      try { localStorage.setItem("rzReviewAt", String(Date.now())); } catch (e) {  }
      reviewForm.reset();
      setRating(0, false);
      reviewStatus.textContent = "Ulasan berhasil dikirim. Terima kasih!";
      await loadReviews();
    });

    loadReviews();
  }

  const mainEl = $("main");
  const footerEl = $(".site-footer");
  const toolsPage = $("#gamingToolsPage");
  const simplePage = $("#simpleAppPage");
  const simpleContent = $("#simplePageContent");
  const dockButtons = $$(".dock__btn");
  const catalog = $("#toolsCatalog");
  const screens = $$(".tool-screen");

  const helpGroups = [
    { name: "Umum", items: [
      ["Apa itu RizzzStore.id?", "Toko joki rank, top up, dan jual beli akun Mobile Legends. Daftar layanan dan harganya ada di menu Joki dan Top Up."],
      ["Gimana cara hubungi admin?", "Chat lewat tombol WhatsApp di pojok layar atau tombol Kirim pesan di bawah halaman ini. Bisa juga DM Instagram @rizzzjoki.id atau TikTok @rizzzstore.joki."],
      ["Ada biaya tambahan nggak?", "Harga ikut daftar yang tampil di website. Kalau ada biaya khusus, admin kasih tahu dulu sebelum kamu setuju."],
    ]},
    { name: "Cara order", items: [
      ["Cara ordernya gimana?", "Pilih layanan di menu Joki atau Top Up, isi datanya, lalu tekan tombol pesan. Detail pesananmu langsung kebuka di WhatsApp admin."],
      ["Bingung pilih layanan yang mana?", "Cek pricelist tiap layanan dulu. Masih bingung? Tanya admin aja, nanti dibantu."],
      ["Berapa lama prosesnya?", "Tergantung jenis layanan dan antrean. Tanya estimasinya ke admin sebelum order."],
      ["Boleh request hero?", "Boleh. Isi kolom Req Hero di form order."],
    ]},
    { name: "Pembayaran", items: [
      ["Habis isi form, lanjutnya gimana?", "Tekan tombol order, WhatsApp kebuka bawa detail pesananmu. Admin cek dulu, baru kasih arahan bayar."],
      ["Bayarnya bisa pakai apa?", "QRIS, DANA, OVO, dan GoPay. Transfer bank belum ada. Nomor tujuan dikonfirmasi admin dulu."],
      ["Kapan harus bayar?", "Setelah admin konfirmasi pesananmu. Jangan transfer sebelum rinciannya jelas."],
      ["Habis bayar ngapain?", "Kirim bukti bayar ke admin, terus tunggu konfirmasi."],
    ]},
    { name: "Refund", items: [
      ["Bisa refund nggak?", "Tergantung status pesananmu. Kasih tahu admin detail pesanannya, nanti dicek."],
      ["Cara ajukan refund?", "Chat admin di WhatsApp, ceritakan masalahnya, lalu kirim detail pesanan dan bukti bayar kalau ada."],
    ]},
    { name: "Keamanan", items: [
      ["Datakku aman?", "Kirim data seperlunya aja. Jangan pernah bagikan OTP atau kata sandi ke siapa pun."],
      ["Perlu kasih kode OTP?", "Nggak. OTP, kata sandi, dan kode pemulihan jangan dikasih ke admin atau siapa pun."],
      ["Biar detail pesanan nggak salah gimana?", "Cek lagi layanan, paket, nama, hero, dan catatan sebelum tekan tombol order."],
      ["Kalau ada kendala?", "Hubungi admin lewat kontak resmi yang ada di website, lalu ceritakan masalahnya. Jangan kirim kata sandi atau kode keamanan."],
    ]},
  ];

  function trxCard(r) {
    const esc = (t) => String(t == null ? "" : t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const st = r.status === "Menunggu" ? "Menunggu dicek" : r.status;
    const steps = ["Pesanan masuk", "Silakan bayar", "Diproses", "Selesai"];
    const at = { "Menunggu dicek": 0, "Silakan bayar": 1, "Pembayaran diterima": 2, "Diproses": 2, "Selesai": 3 }[st];
    const bad = at === undefined;
    const doneAll = st === "Selesai";
    const stepper = bad ? "" : '<div class="trx-st">' + steps.map((n, k) =>
      '<div class="trx-s' + (k < at || doneAll ? " ok" : k === at ? " now" : "") + '"><i>' + (k < at || doneAll ? "✓" : k + 1) + "</i>" + n + "</div>").join("") + "</div>";
    const tm = (d) => d ? new Date(d).toLocaleString("id-ID", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short", year: "numeric" }) + " WIB" : "";
    const row = (k, v) => v ? '<div class="trx-r"><span>' + k + "</span><span>" + esc(v) + "</span></div>" : "";
    const hint = { "Menunggu dicek": "Pesananmu sudah masuk. Admin lagi cek dulu, jadi belum perlu bayar ya. Biar cepat, kabari admin lewat tombol Chat admin.", "Silakan bayar": "Admin sudah cek. Bayar sebelum batas waktu, lalu kirim bukti ke admin.", "Pembayaran diterima": "Pembayaran sudah masuk, sebentar lagi diproses.", "Diproses": "Pesananmu lagi dikerjakan admin.", "Selesai": "Pesanan sudah selesai. Makasih ya!", "Dibatalkan": "Pesanan ini dibatalkan. Hubungi admin kalau ada yang kurang jelas.", "Kedaluwarsa": "Batas waktu bayar sudah lewat. Hubungi admin kalau masih mau lanjut." }[st] || "";
    return '<div class="trx">' + stepper +
      '<div class="trx-box"><strong>' + esc(r.service) + "</strong>" +
      row("No. Transaksi", r.code) + row("Status", st) +
      (r.total ? row("Total bayar", IDR(r.total)) : "") + row("Dipesan", tm(r.created_at)) +
      (st === "Silakan bayar" && r.pay_by ? row("Bayar sebelum", tm(r.pay_by)) : "") +
      row("Catatan", r.note) +
      (hint ? '<p class="trx-hint">' + hint + "</p>" : "") +
      (st === "Silakan bayar" ? '<button type="button" class="btn btn--primary btn--block" data-trx-qris>Lihat QRIS</button>' : "") +
      '<a class="btn btn--ghost btn--block" style="margin-top:8px" target="_blank" rel="noopener" href="https://wa.me/' + WHATSAPP + "?text=" + encodeURIComponent("Halo, saya mau tanya order " + r.code) + '">Chat admin</a></div></div>';
  }

  // ===== Bayar QRIS otomatis (butuh /api/pay di Vercel). Kalau belum aktif, tampilan lama tetap jalan. =====
  let payOn = null;
  function payEnabled() {
    if (payOn === null) payOn = fetch("/api/pay").then((r) => (r.ok ? r.json() : { enabled: false })).then((j) => !!j.enabled).catch(() => false);
    return payOn;
  }
  async function payBox(out, row, refresh) {
    const st = row.status === "Menunggu" ? "Menunggu dicek" : row.status;
    if (!["Menunggu dicek", "Silakan bayar", "Kedaluwarsa"].includes(st)) return;
    if (!(await payEnabled())) return;
    const old = out.querySelector("[data-trx-qris]"); if (old) old.remove();
    const hint = out.querySelector(".trx-hint"); if (hint) hint.textContent = st === "Kedaluwarsa" ? "QRIS sebelumnya sudah kedaluwarsa. Tekan tombol di bawah untuk bikin yang baru." : "Bayar langsung pakai QRIS di bawah. Pembayaran kedeteksi otomatis, nggak perlu kirim bukti.";
    const box = document.createElement("div"); box.className = "trx-pay";
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "btn btn--primary btn--block"; btn.textContent = st === "Kedaluwarsa" ? "Buat QRIS baru" : "Bayar pakai QRIS";
    const info = document.createElement("div"); info.className = "trx-pay__info";
    box.append(btn, info);
    const anchor = out.querySelector(".trx-box a.btn"); anchor.parentNode.insertBefore(box, anchor);
    let timer = null, tick = null;
    const stop = () => { clearInterval(timer); clearInterval(tick); };
    const done = () => { stop(); refresh(); };
    const show = (j) => {
      const exp = j.expires ? new Date(j.expires).getTime() : 0;
      info.innerHTML = '<img class="trx-pay__qr" alt="QRIS pembayaran" width="240" height="240"><p class="trx-pay__amt">Bayar tepat <b></b></p><p class="trx-pay__sub">Sudah termasuk kode unik. Jangan dibulatkan ya.</p><p class="trx-pay__cd" aria-live="polite"></p><p class="trx-pay__sub">Buka aplikasi bank atau e-wallet, pilih Scan, lalu arahkan ke QR ini. Halaman ini otomatis berubah kalau sudah lunas.</p>';
      info.querySelector("img").src = j.qr;
      info.querySelector("b").textContent = IDR(j.total);
      const cd = info.querySelector(".trx-pay__cd");
      const upd = () => { if (!exp) return; const s = Math.max(0, Math.round((exp - Date.now()) / 1000)); cd.textContent = s ? "Berlaku " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") + " lagi" : "QR kedaluwarsa, buat yang baru."; if (!s) { stop(); btn.textContent = "Buat QRIS baru"; btn.disabled = false; btn.style.display = ""; } };
      upd(); tick = setInterval(upd, 1000);
      btn.style.display = "none";
      timer = setInterval(async () => {
        if (!document.body.contains(box)) return stop();
        try {
          const r = await fetch(SUPABASE_URL + "/rest/v1/rpc/cek_order", { method: "POST", headers: SUPA_HEADERS, body: JSON.stringify({ kode: row.code }) });
          const x = (await r.json())[0];
          if (x && x.status !== "Silakan bayar" && x.status !== "Menunggu dicek") done();
        } catch (e) {}
      }, 5000);
    };
    const go = async () => {
      btn.disabled = true; info.textContent = "Membuat QRIS...";
      try {
        const r = await fetch("/api/pay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: row.code }) });
        const j = await r.json();
        if (!r.ok || !j.ok) { info.textContent = j.message || "Gagal membuat QRIS. Coba lagi atau chat admin."; btn.disabled = false; return; }
        show(j);
      } catch (e) { info.textContent = "Koneksi bermasalah. Coba lagi."; btn.disabled = false; }
    };
    btn.addEventListener("click", go);
    if (st === "Silakan bayar" && row.pay_by && new Date(row.pay_by).getTime() > Date.now()) go(); // QR masih berlaku: langsung tampilkan
  }

  let trxPrefill = "";
  window.openTrx = (code) => { trxPrefill = code || ""; setPage("transactions"); };
  function renderTransactions() {
    simpleContent.innerHTML =
      '<p class="eyebrow">RizzzStore.id</p><h2 class="section-title">Cek Transaksi</h2>' +
      '<p class="section-lead">Masukkan kode order dari admin.</p>' +
      '<form><input class="input" required maxlength="20" placeholder="Contoh: RZ-AB12CD34" aria-label="Kode order">' +
      '<button class="btn btn--primary btn--block" type="submit" style="margin-top:12px">Cek status</button></form>' +
      '<p class="section-lead" aria-live="polite" style="white-space:pre-line"></p>';
    const form = simpleContent.querySelector("form");
    const out = simpleContent.lastElementChild;
    const codeInput = form.querySelector("input");
    let last = ""; try { last = localStorage.getItem("rz_last_order") || ""; } catch (e) {}
    const pre = trxPrefill || last; trxPrefill = ""; if (pre) codeInput.value = pre;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      out.textContent = "Mencari...";
      try {
        const res = await fetch(SUPABASE_URL + "/rest/v1/rpc/cek_order", {
          method: "POST", headers: SUPA_HEADERS,
          body: JSON.stringify({ kode: form.querySelector("input").value }),
        });
        if (!res.ok) throw new Error(res.status);
        const row = (await res.json())[0];
        out.style.whiteSpace = "normal";
        if (!row) { out.textContent = "Kode tidak ditemukan. Periksa lagi atau hubungi admin."; return; }
        out.innerHTML = trxCard(row);
        payBox(out, row, () => { try { form.requestSubmit(); } catch (x) {} });
        const q = out.querySelector("[data-trx-qris]"); if (q) q.addEventListener("click", () => window.showQris && window.showQris());
      } catch (e) {
        out.textContent = "Gagal mengecek. Coba lagi nanti.";
      }
    });
    if (pre && pre === (codeInput.value)) { try { form.requestSubmit(); } catch (x) {} }
  }

  function renderHelp() {
    simpleContent.innerHTML = "";
    const intro = document.createElement("div");
    intro.className = "help__intro";
    intro.innerHTML =
      '<p class="eyebrow">RizzzStore.id · Pusat Bantuan</p>' +
      '<h2>Pusat Bantuan</h2>' +
      '<p>Pilih kategori atau cari pertanyaan di bawah. Soal order, pembayaran, refund, dan keamanan akun ada di sini.</p>';
    simpleContent.appendChild(intro);

    const search = document.createElement("label");
    search.className = "help-search";
    search.innerHTML = '<span class="mono">⌕</span><input type="search" placeholder="Cari pertanyaan..." aria-label="Cari pertanyaan">';
    const input = search.querySelector("input");

    const cats = document.createElement("div");
    cats.className = "help-cats";

    const faqArea = document.createElement("div");

    const contact = document.createElement("div");
    contact.className = "help-contact";
    contact.innerHTML =
      '<h3>Masih butuh bantuan?</h3>' +
      '<p>Chat admin lewat WhatsApp. Kami juga aktif di Instagram dan TikTok.</p>' +
      `<a class="btn btn--primary" href="https://wa.me/${WHATSAPP}" target="_blank" rel="noopener">Kirim pesan</a>` +
      '<p class="help-contact__meta mono">Instagram @rizzzjoki.id · TikTok @rizzzstore.joki</p>';

    simpleContent.append(search, cats, faqArea, contact);

    let active = "Umum";

    function draw() {
      const query = input.value.trim().toLowerCase();

      cats.innerHTML = "";
      helpGroups.forEach((group) => {
        const count = query
          ? group.items.filter((it) => (`${group.name} ${it[0]} ${it[1]}`).toLowerCase().includes(query)).length
          : group.items.length;
        if (query && count === 0) return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "help-cat" + (!query && group.name === active ? " is-active" : "");
        btn.textContent = group.name + " (" + count + ")";
        btn.addEventListener("click", () => { active = group.name; input.value = ""; draw(); });
        cats.appendChild(btn);
      });

      const groups = helpGroups
        .map((group) => ({
          name: group.name,
          items: group.items.filter((it) =>
            !query ? group.name === active : (`${group.name} ${it[0]} ${it[1]}`).toLowerCase().includes(query)),
        }))
        .filter((g) => g.items.length);

      faqArea.innerHTML = "";

      if (!groups.length) {
        const empty = document.createElement("p");
        empty.className = "help-empty";
        empty.textContent = "Pertanyaan tidak ditemukan. Coba kata kunci lain atau hubungi admin.";
        faqArea.appendChild(empty);
        return;
      }

      groups.forEach((group) => {
        const card = document.createElement("div");
        card.className = "help-faq";
        group.items.forEach((item, i) => {
          const row = document.createElement("div");
          row.className = "help-faq__item" + (!query && i === 0 ? " is-open" : "");

          const q = document.createElement("button");
          q.type = "button";
          q.className = "help-faq__q";
          q.innerHTML = `<span></span><span class="chev">⌄</span>`;
          q.firstChild.textContent = item[0];

          const a = document.createElement("div");
          a.className = "help-faq__a";
          a.textContent = item[1];

          q.addEventListener("click", () => row.classList.toggle("is-open"));
          row.append(q, a);
          card.appendChild(row);
        });
        faqArea.appendChild(card);
      });
    }

    input.addEventListener("input", draw);
    draw();
  }

  function showCatalog() {
    if (catalog) catalog.hidden = false;
    screens.forEach((s) => (s.hidden = true));
  }

  const VIEW_NAMES = ["home", "joki", "topup", "akun"];
  const HASH_VIEW = { home: "home", joki: "joki", layanan: "joki", order: "joki", topup: "topup", akun: "akun", ulasan: "home", pembayaran: "home" };

  function renderMore() {
    simpleContent.replaceChildren();
    const eyebrow = document.createElement("p");
    eyebrow.className = "eyebrow";
    eyebrow.textContent = "RizzzStore.id";
    const title = document.createElement("h2");
    title.className = "section-title";
    title.textContent = "Menu lainnya";
    const list = document.createElement("div");
    list.className = "more-list";
    [["transactions", "Cek Transaksi"], ["help", "Bantuan"], ["calculator", "Kalkulator Gaming"]].forEach(([page, label]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn btn--ghost btn--block";
      b.textContent = label;
      b.addEventListener("click", () => setPage(page));
      list.append(b);
    });
    simpleContent.append(eyebrow, title, list);
  }

  function setPage(name, keepScroll) {
    const isView = VIEW_NAMES.includes(name);
    const dockName = isView ? name : (name === "transactions" || name === "help" || name === "calculator" || name === "more" ? "more" : name);
    dockButtons.forEach((b) => b.classList.toggle("is-active", b.dataset.page === dockName));

    if (isView) {
      document.body.dataset.view = name;
      mainEl.hidden = false;
      footerEl.hidden = false;
      toolsPage.hidden = true;
      simplePage.hidden = true;
      if (!keepScroll) window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      return;
    }

    mainEl.hidden = true;
    footerEl.hidden = true;

    if (name === "calculator") {
      simplePage.hidden = true;
      toolsPage.hidden = false;
      showCatalog();
    } else {
      toolsPage.hidden = true;
      simplePage.hidden = false;
      if (name === "transactions") renderTransactions();
      else if (name === "help") renderHelp();
      else renderMore();
    }
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }

  function goTo(name) {
    if (VIEW_NAMES.includes(name) && location.hash !== "#" + name) history.pushState(null, "", "#" + name);
    setPage(name);
  }

  function applyHash() {
    let id = "";
    try { id = decodeURIComponent(location.hash.replace(/^#\/?/, "")); } catch (e) { return; }
    if (!id) { setPage("home", true); return; }
    const view = HASH_VIEW[id];
    if (!view) return;
    if ((id === "layanan" || id === "order") && window.setJokiMode) window.setJokiMode("bintang");
    const isMenu = VIEW_NAMES.includes(id);
    setPage(view, !isMenu);
    const el = document.getElementById(id);
    if (!isMenu && el) window.requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
  }

  dockButtons.forEach((btn) => btn.addEventListener("click", () => goTo(btn.dataset.page)));
  window.addEventListener("hashchange", applyHash);
  applyHash();

  $$("[data-tool]").forEach((btn) => btn.addEventListener("click", () => {
    const target = "screen-" + btn.dataset.tool;
    catalog.hidden = true;
    screens.forEach((s) => (s.hidden = s.id !== target));
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }));
  $$("[data-back]").forEach((btn) => btn.addEventListener("click", () => {
    showCatalog();
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }));

  const num = (id) => Math.max(0, Number(document.getElementById(id)?.value) || 0);
  const money = (v) => "Rp" + Math.round(v).toLocaleString("id-ID");

  function calcWinrate() {
    const m = Number($("#wrMatches").value);
    const now = Number($("#wrCurrent").value);
    const t = Number($("#wrTarget").value);
    const box = $("#wrResultBox");
    const out = $("#wrNow");
    const ex = $("#wrExplain");

    if (!Number.isFinite(m) || !Number.isFinite(now) || !Number.isFinite(t) || m < 1 || now < 0 || now > 100 || t <= 0 || t > 100) {
      box.hidden = true; return;
    }
    box.hidden = false;
    out.textContent = now.toFixed(2) + "%";
    if (t <= now) { ex.textContent = "Target sudah tercapai. Tidak perlu menambah kemenangan."; return; }
    if (t >= 100) { ex.textContent = "Target 100% tidak dapat dicapai jika sudah ada kekalahan. Perlu WR sempurna."; return; }

    const estimatedWins = m * now / 100;
    const needed = Math.max(0, Math.ceil((t * m / 100 - estimatedWins) / (1 - t / 100) - 1e-10));
    const totalAfter = m + needed;
    const projected = (estimatedWins + needed) / totalAfter * 100;
    ex.textContent =
      "Butuh sekitar " + needed.toLocaleString("id-ID") + " kemenangan beruntun. Total pertandingan menjadi sekitar " +
      totalAfter.toLocaleString("id-ID") + " match, dengan WR sekitar " + projected.toFixed(2) + "%.";
  }

  function calcSpin(prefix) {
    const prog = num(prefix + "Progress");
    const target = num(prefix + "Target");
    const single = num(prefix + "Single");
    const five = num(prefix + "Five");
    const free = num(prefix + "Free");

    let spins;
    if (prefix === "z") {
      const avg = Math.max(1, Math.min(5, num("zAverage") || 3));
      spins = Math.max(0, Math.ceil((target - prog) / avg) - free);
    } else {
      spins = Math.max(0, target - prog - free);
    }
    const fives = Math.floor(spins / 5);
    const ones = spins % 5;
    const cost = fives * five + ones * single;
    const label = prefix === "mw" ? "mw" : "z";
    document.getElementById(label + "Result").textContent = Math.round(cost).toLocaleString("id-ID") + " 💎";
    document.getElementById(label + "Explain").textContent = spins === 0
      ? "Berdasarkan input, progres target sudah tercukupi oleh progres dan spin gratis."
      : "Estimasi " + spins + " spin berbayar: " + fives + " paket 5x + " + ones + " spin 1x. Hasil aktual bisa berbeda.";
  }

  function calcPrice() {
    const total = num("priceUnit") * num("priceQty");
    const d = Math.min(100, num("priceDiscount"));
    const disc = total * d / 100;
    const final = total - disc;
    const rm = num("priceConvert") * num("priceRm");
    $("#priceResult").textContent = money(final);
    $("#priceExplain").textContent = "Diskon " + money(disc) + " · Total sebelum diskon " + money(total);
    $("#priceConversion").textContent = "Konversi RM: " + money(rm);
  }

  const RANK_TIERS = ["EPIC", "LEGEND", "MYTHIC", "HONOR", "GLORY", "IMMO"];
  const RANK_LABEL = {
    EPIC: "Epic", LEGEND: "Legend", MYTHIC: "Mythic",
    HONOR: "Mythic Honor", GLORY: "Mythic Glory", IMMO: "Immortal",
  };

  function calcRank() {
    const fromSel = $("#rankFrom");
    if (!fromSel) return;
    const from = RANK_TIERS.indexOf(fromSel.value);
    const to = RANK_TIERS.indexOf($("#rankTo").value);
    const region = $("#rankRegion").value;
    const per = Math.max(1, Math.floor(num("rankPerTier") || 5));
    const out = $("#rankResult");
    const ex = $("#rankExplain");
    const orderBtn = $("#rankOrder");

    if (to <= from) {
      out.textContent = "—";
      ex.textContent = "Rank tujuan harus lebih tinggi dari rank sekarang.";
      orderBtn.disabled = true;
      return;
    }
    const stars = (to - from) * per;
    const entry = (PRICING["Joki Mobile Legend"].packages[region] || [])[to];
    if (!entry) {
      out.textContent = "—";
      ex.textContent = "Harga untuk region ini belum tersedia.";
      orderBtn.disabled = true;
      return;
    }
    out.textContent = priceText(entry[1] * stars, region);
    ex.textContent = stars + " bintang · " + priceText(entry[1], region) + "/bintang (" +
      RANK_LABEL[RANK_TIERS[to]] + ") · " + RANK_LABEL[RANK_TIERS[from]] + " → " + RANK_LABEL[RANK_TIERS[to]];
    orderBtn.disabled = false;
    orderBtn.dataset.pkg = entry[0];
    orderBtn.dataset.stars = String(stars);
    orderBtn.dataset.region = region;
  }

  const rankOrder = $("#rankOrder");
  if (rankOrder) {
    rankOrder.addEventListener("click", () => {
      const pkg = rankOrder.dataset.pkg;
      const stars = rankOrder.dataset.stars;
      const region = rankOrder.dataset.region;
      if (!pkg || !presetOrder) return;
      setPage("joki", true);
      presetOrder("Joki Mobile Legend", pkg, region, stars);
    });
  }

  const wrCalc = $("#wrCalculate");
  if (wrCalc) {
    wrCalc.addEventListener("click", calcWinrate);
    ["wrMatches", "wrCurrent", "wrTarget"].forEach((id) =>
      document.getElementById(id).addEventListener("input", () => { $("#wrResultBox").hidden = true; }));
    ["mwProgress", "mwTarget", "mwSingle", "mwFive", "mwFree"].forEach((id) =>
      document.getElementById(id).addEventListener("input", () => calcSpin("mw")));
    ["zProgress", "zTarget", "zSingle", "zFive", "zFree", "zAverage"].forEach((id) =>
      document.getElementById(id).addEventListener("input", () => calcSpin("z")));
    ["priceUnit", "priceQty", "priceDiscount", "priceRm", "priceConvert"].forEach((id) =>
      document.getElementById(id).addEventListener("input", calcPrice));

    ["rankFrom", "rankTo", "rankRegion", "rankPerTier"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", calcRank);
        el.addEventListener("change", calcRank);
      }
    });

    calcWinrate(); calcSpin("mw"); calcSpin("z"); calcPrice(); calcRank();
  }

  const rankTrack = $("#rankTrack");
  const rankFill = $("#rankFill");

  if (rankTrack && rankFill) {
    const nodes = $$(".rank-node", rankTrack);
    const total = nodes.length;

    const setStep = (step) => {
      nodes.forEach((node, i) => node.classList.toggle("is-on", i < step));
      rankFill.style.width = ((step / total) * 100).toFixed(4) + "%";
    };

    if (reduceMotion) {
      setStep(total);
    } else {
      let step = 0;
      let timer = 0;
      const advance = () => {
        step += 1;
        setStep(step);
        if (step >= total) {
          window.clearInterval(timer);
          timer = 0;
        }
      };
      const start = () => {
        if (timer || step >= total) return;
        timer = window.setInterval(advance, 1100);
      };
      const stop = () => {
        if (!timer) return;
        window.clearInterval(timer);
        timer = 0;
      };
      start();
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) stop();
        else start();
      });
    }
  }

  // Harga dari halaman admin (Supabase). Kalau gagal dimuat, harga bawaan tetap dipakai.
  fetch(SUPABASE_URL + "/rest/v1/settings?id=eq.1&select=data", { headers: SUPA_HEADERS, cache: "no-store" })
    .then((r) => (r.ok ? r.json() : []))
    .then((rows) => {
      const saved = rows[0] && rows[0].data;
      if (!saved) return;
      if (saved._wa) {
        WHATSAPP = String(saved._wa);
        $$('a[href^="https://wa.me/"]').forEach((a) => (a.href = a.href.replace(/wa\.me\/\d+/, "wa.me/" + WHATSAPP)));
      }
      if (saved._bannerOn && saved._bannerText) {
        const banner = document.createElement("div");
        banner.className = "shell";
        banner.id = "promoBanner";
        const box = document.createElement("p");
        box.textContent = saved._bannerText;
        box.style.cssText = "margin:16px 0 0;padding:12px 16px;border:1px solid #3b7bff;border-radius:12px;background:#111a2e;color:#fff;text-align:center;font-weight:600";
        banner.append(box);
        $("main").prepend(banner);
      }
      const modals = { "Joki Mobile Legend": "rankModal", "Joki Gendong": "gendongModal", "Joki Montage": "montageModal", "Joki Classic / CLWR": "classicModal" };
      Object.keys(modals).forEach((service, n) => {
        ["ID", "MY"].forEach((region) => {
          PRICING[service].packages[region].forEach((item) => {
            const v = Number(saved[service + "|" + region + "|" + item[0]]);
            if (v > 0) item[1] = v;
          });
        });
        const ids = PRICING[service].packages.ID;
        $$("#" + modals[service] + " .price-row__pick").forEach((btn) => {
          const block = btn.closest(".price-block");
          const region = (block && block.dataset.region) || "ID";
          const find = (r) => PRICING[service].packages[r].find((x) => x[0] === btn.dataset.package);
          const price = btn.parentElement.querySelector(".price");
          const item = find(region);
          if (!item) return;
          price.firstChild.textContent = priceText(item[1], region);
          const extra = price.querySelector("em");
          if (service === "Joki Montage" && extra) extra.textContent = "· RM " + find("MY")[1].toLocaleString("id-ID");
        });
        const card = $$(".service__price")[n];
        if (card) card.firstChild.textContent = "dari " + IDR(Math.min(...ids.map((x) => x[1])));
      });
      const rank = PRICING["Joki Mobile Legend"].packages.ID;
      $$(".rank-node__price").forEach((el, i) => (el.textContent = IDR(rank[i][1])));
      $(".hero__badge-price").firstChild.textContent = IDR(Math.min(...rank.map((x) => x[1])));
      ["orderPackage", "rankFrom"].forEach((id) => document.getElementById(id).dispatchEvent(new Event("change")));
      calcPrice();
    })
    .catch(() => {});

  // Katalog jual beli akun. Bagian ini hanya muncul kalau ada akun yang ditambahkan admin.
  fetch(SUPABASE_URL + "/rest/v1/accounts?select=*&order=sold.asc,created_at.desc&limit=40", { headers: SUPA_HEADERS, cache: "no-store" })
    .then((r) => (r.ok ? r.json() : []))
    .then((rows) => {
      if (!rows.length) return;
      const make = (tag, text, css) => {
        const node = document.createElement(tag);
        if (text) node.textContent = text;
        if (css) node.style.cssText = css;
        return node;
      };
      const section = make("section");
      section.className = "section shell";
      section.id = "akun";
      section.dataset.viewIn = "akun";
      const akunHolder = document.getElementById("akunEmpty");
      if (akunHolder) akunHolder.remove();
      const grid = make("div", "", "display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(240px,1fr))");
      // Menu bagikan bawaan HP (status WA, Instagram, dll). Kalau tidak didukung, buka WhatsApp.
      const catalogUrl = location.origin + "/#akun";
      const share = async (text, photoUrl) => {
        const message = text + "\n" + catalogUrl;
        if (!navigator.share) {
          window.open("https://wa.me/?text=" + encodeURIComponent(message), "_blank", "noopener");
          return;
        }
        let data = { text: message };
        try {
          if (photoUrl) {
            const blob = await (await fetch(photoUrl)).blob();
            const file = new File([blob], "akun." + (blob.type.split("/")[1] || "jpg"), { type: blob.type });
            if (navigator.canShare && navigator.canShare({ files: [file] })) data = { files: [file], text: message };
          }
          await navigator.share(data);
        } catch (e) {
          if (e.name !== "AbortError") window.open("https://wa.me/?text=" + encodeURIComponent(message), "_blank", "noopener");
        }
      };
      // Gambar poster 1080x1920 berisi foto + spesifikasi, supaya terbaca langsung di Status.
      const makePoster = async (a, photoUrl) => {
        const c = document.createElement("canvas");
        c.width = 1080; c.height = 1920;
        const g = c.getContext("2d");
        g.fillStyle = "#0A0B0D"; g.fillRect(0, 0, 1080, 1920);
        g.fillStyle = "#3b7bff"; g.fillRect(0, 0, 1080, 14);
        g.fillStyle = "#fff"; g.textAlign = "center";
        g.font = "700 54px sans-serif"; g.fillText("RIZZZPEDIA", 540, 120);
        g.fillStyle = "#9aa3ad"; g.font = "500 34px sans-serif"; g.fillText("JUAL BELI AKUN MOBILE LEGENDS", 540, 175);
        let y = 230;
        if (photoUrl) {
          try {
            const img = await createImageBitmap(await (await fetch(photoUrl)).blob());
            const w = 960, h = Math.min(900, Math.round(img.height * (w / img.width)));
            g.drawImage(img, 60, y, w, h);
            y += h + 70;
          } catch (e) { y += 20; }
        }
        const fit = (text, size, weight) => { g.font = weight + " " + size + "px sans-serif"; while (g.measureText(text).width > 960 && size > 28) { size -= 2; g.font = weight + " " + size + "px sans-serif"; } return text; };
        g.fillStyle = "#fff"; g.fillText(fit(a.title, 64, 700), 540, y); y += 90;
        g.fillStyle = "#cfd6dd"; g.fillText(fit("Rank: " + a.rank, 52, 500), 540, y); y += 76;
        g.fillText(fit("Skin: " + a.skins, 52, 500), 540, y); y += 120;
        g.fillStyle = "#3b7bff"; g.fillText(fit(IDR(a.price), 96, 800), 540, y);
        g.fillStyle = "#9aa3ad"; g.font = "500 34px sans-serif";
        g.fillText("Order via WhatsApp · rizzzstore.my.id", 540, 1840);
        return new Promise((resolve) => c.toBlob(resolve, "image/jpeg", 0.9));
      };
      const shareButton = (label, text, photoUrl, account) => {
        const btn = make("button", label, "margin-top:10px");
        btn.type = "button";
        btn.className = "btn btn--ghost btn--block";
        btn.addEventListener("click", async () => {
          if (account) {
            try {
              const blob = await makePoster(account, photoUrl);
              const file = new File([blob], "akun-" + account.id + ".jpg", { type: "image/jpeg" });
              if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({ files: [file], text: text + "\n" + catalogUrl });
                return;
              }
            } catch (e) { if (e.name === "AbortError") return; }
          }
          share(text, account ? "" : photoUrl);
        });
        return btn;
      };
      rows.forEach((a) => {
        const card = make("div", "", a.sold ? "opacity:.5" : "");
        card.className = "panel";
        if (a.photo) {
          const img = make("img", "", "width:100%;height:auto;border-radius:10px");
          img.src = SUPABASE_URL + "/storage/v1/object/public/akun/" + encodeURIComponent(a.photo);
          img.alt = a.title;
          img.loading = "lazy";
          card.append(img);
        }
        card.append(
          make("h3", a.title),
          make("p", "Rank: " + a.rank + " · Skin: " + a.skins),
          make("p", a.description, "white-space:pre-line;opacity:.8"),
          make("p", IDR(a.price), "font-weight:700;font-size:20px;margin:8px 0")
        );
        if (a.sold) card.append(make("strong", "TERJUAL"));
        else {
          const link = make("a", "Tanya admin");
          link.className = "btn btn--primary btn--block";
          link.target = "_blank";
          link.rel = "noopener";
          link.addEventListener("click", () => {
            link.href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent("Halo, saya mau tanya akun #" + a.id + " " + a.title + " (" + IDR(a.price) + ")");
          });
          link.href = "https://wa.me/" + WHATSAPP;
          card.append(link);
        }
        if (!a.sold) card.append(shareButton("Bagikan",
          "RIZZZPEDIA\n" + a.title + "\nRank: " + a.rank + " · Skin: " + a.skins + "\nHarga: " + IDR(a.price),
          a.photo ? SUPABASE_URL + "/storage/v1/object/public/akun/" + encodeURIComponent(a.photo) : "", a));
        grid.append(card);
      });
      section.append(make("p", "Jual beli akun · Katalog", ""), make("h2", "RIZZZPEDIA"),
        make("p", "Sebelum bayar, sepakati dulu aturan transaksinya sama admin.", "margin-bottom:16px"), grid);
      section.children[0].className = "eyebrow";
      section.children[1].className = "section-title";
      section.append(shareButton("Bagikan katalog", "Cek katalog akun RIZZZPEDIA"));
      $("main").insertBefore(section, $("#order"));
      if (location.hash === "#akun") section.scrollIntoView();
    })
    .catch(() => {});

  // Banner geser di bagian atas beranda. Tidak muncul kalau admin belum menambah banner.
  fetch(SUPABASE_URL + "/rest/v1/banners?select=*&order=sort.asc,id.asc&limit=10", { headers: SUPA_HEADERS, cache: "no-store" })
    .then((r) => (r.ok ? r.json() : []))
    .then((rows) => {
      if (!rows.length) return;
      const style = document.createElement("style");
      style.textContent = "#bannerTrack::-webkit-scrollbar{display:none}";
      document.head.append(style);
      const wrap = document.createElement("section");
      wrap.className = "shell";
      wrap.id = "bannerSlider";
      wrap.dataset.viewIn = "home";
      wrap.style.cssText = "margin-top:16px";
      const track = document.createElement("div");
      track.id = "bannerTrack";
      track.style.cssText = "display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;border-radius:16px";
      rows.forEach((row, i) => {
        const safe = /^https?:\/\//i.test(row.link || "");
        const slide = document.createElement(safe ? "a" : "div");
        slide.style.cssText = "flex:0 0 100%;scroll-snap-align:start;display:block";
        if (safe) { slide.href = row.link; slide.target = "_blank"; slide.rel = "noopener"; }
        const img = document.createElement("img");
        img.src = SUPABASE_URL + "/storage/v1/object/public/banner/" + encodeURIComponent(row.photo);
        img.alt = "Banner " + (i + 1);
        img.style.cssText = "width:100%;aspect-ratio:16/6;object-fit:cover;display:block";
        if (i) img.loading = "lazy";
        slide.append(img);
        track.append(slide);
      });
      wrap.append(track);
      if (rows.length > 1) {
        const dots = document.createElement("div");
        dots.style.cssText = "display:flex;justify-content:center;gap:8px;margin-top:10px";
        const buttons = rows.map((_, i) => {
          const b = document.createElement("button");
          b.type = "button";
          b.setAttribute("aria-label", "Banner " + (i + 1));
          b.style.cssText = "width:10px;height:10px;padding:0;border:0;border-radius:50%;background:#3a4048;cursor:pointer";
          b.addEventListener("click", () => track.scrollTo({ left: i * track.clientWidth, behavior: reduceMotion ? "auto" : "smooth" }));
          dots.append(b);
          return b;
        });
        const mark = () => {
          const now = Math.round(track.scrollLeft / track.clientWidth);
          buttons.forEach((b, i) => (b.style.background = i === now ? "#3b7bff" : "#3a4048"));
        };
        track.addEventListener("scroll", mark, { passive: true });
        mark();
        wrap.append(dots);
        let paused = false;
        ["pointerdown", "mouseenter", "focusin"].forEach((n) => wrap.addEventListener(n, () => (paused = true)));
        ["pointerup", "pointercancel", "mouseleave", "focusout"].forEach((n) => wrap.addEventListener(n, () => (paused = false)));
        if (!reduceMotion) {
          window.setInterval(() => {
            if (paused || document.hidden) return;
            const now = Math.round(track.scrollLeft / track.clientWidth);
            track.scrollTo({ left: ((now + 1) % rows.length) * track.clientWidth, behavior: "smooth" });
          }, 4500);
        }
      }
      $("main").prepend(wrap);
    })
    .catch(() => {});

  // Top Up Mobile Legends (manual): 3 langkah, pesanan dikirim ke WhatsApp admin.
  fetch(SUPABASE_URL + "/rest/v1/topup_items?select=*&active=eq.true&order=game.asc,price.asc&limit=500", { headers: SUPA_HEADERS, cache: "no-store" })
    .then((r) => (r.ok ? r.json() : []))
    .then((rows) => {
      if (!rows.length) return;
      const nowMs = Date.now();
      rows.forEach((r) => {
        r.price_normal = r.price;
        r.flashOn = r.flash_price > 0 && r.flash_price < r.price && !!r.flash_end && new Date(r.flash_end).getTime() > nowMs;
        if (r.flashOn) r.price = r.flash_price;
      });
      const offPct = (r) => Math.round((1 - r.price / r.price_normal) * 100);
      const css = document.createElement("style");
      css.textContent =
        ".tu-card__old{font-size:12px;color:var(--faint);font-family:var(--mono)}.tu-card{position:relative}.tu-card__off{position:absolute;top:8px;right:8px;background:#ff5d8f;color:#fff;border:2px solid var(--text);border-radius:999px;padding:1px 8px;font-size:11px;font-weight:900}" +
        ".flash{position:relative;z-index:1;margin:26px 0 6px}.flash__head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}.flash__head h2{margin:0;font-size:1.35rem}.flash__time{background:var(--text);color:#fff;border-radius:999px;padding:4px 12px;font-family:var(--mono);font-weight:800;font-size:13px}.flash__row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}@media(min-width:760px){.flash__row{grid-template-columns:repeat(3,minmax(0,1fr))}}.flash__card{font:inherit;color:var(--text);text-align:left;position:relative;display:grid;gap:2px;padding:14px;background:#fff7d6;border:3px solid var(--text);border-radius:18px;box-shadow:0 5px 0 var(--text);cursor:pointer}.flash__card:active{transform:translateY(4px);box-shadow:0 1px 0 var(--text)}.flash__card b{font-size:1.02rem;padding-right:40px}.flash__card strong{font-family:var(--mono);font-size:1.15rem;margin-top:8px}.flash__card s{color:var(--faint);font-size:12px;font-family:var(--mono)}.flash__card .tu-card__off{top:10px;right:10px}" +
        ".tu-step{margin-bottom:16px}.tu-step__head{display:flex;align-items:center;gap:12px;margin-bottom:16px}" +
        ".tu-num{display:grid;place-items:center;width:32px;height:32px;border-radius:8px;background:var(--accent);color:#061225;font-weight:800;font-family:var(--mono)}" +
        ".tu-step__title{font-weight:700;font-size:1.05rem}" +
        ".tu-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}" +
        ".tu-tab{padding:9px 16px;border-radius:999px;border:1px solid var(--line-2);background:transparent;color:var(--text);font:inherit;font-weight:600;cursor:pointer}" +
        ".tu-tab[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:#061225}" +
        ".tu-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}" +
        ".tu-card{text-align:left;padding:14px;border-radius:var(--radius-lg);border:1px solid var(--line-2);background:var(--panel-2);color:var(--text);font:inherit;cursor:pointer;display:flex;flex-direction:column;gap:10px;min-height:92px;justify-content:space-between}" +
        ".tu-card:hover{border-color:var(--accent)}.tu-card[aria-checked=true]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent);background:#14213a}" +
        ".tu-card__name{font-weight:600;line-height:1.3}.tu-card__price{font-family:var(--mono);font-weight:700;color:var(--accent)}" +
        ".tu-pay{display:flex;align-items:center;gap:12px;text-align:left;padding:12px 14px;border-radius:var(--radius-lg);border:1px solid var(--line-2);background:var(--panel-2);color:var(--text);font:inherit;cursor:pointer;width:100%}" +
        ".tu-pay[aria-checked=true]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent);background:#14213a}.tu-pay img{width:40px;height:40px}" +
        ".tu-pays{display:grid;gap:10px}.tu-sum{display:grid;gap:8px;margin-bottom:16px}.tu-sum div{display:flex;justify-content:space-between;gap:16px}" +
        ".tu-sum span{color:var(--dim)}.tu-sum strong{text-align:right;word-break:break-word}.tu-msg{margin-top:12px;color:var(--danger);font-size:14px;min-height:1.2em}" +
        "@media(min-width:720px){.tu-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.tu-pays{grid-template-columns:repeat(2,minmax(0,1fr))}}";
      document.head.append(css);
      const mk = (tag, text, cls) => {
        const node = document.createElement(tag);
        if (text) node.textContent = text;
        if (cls) node.className = cls;
        return node;
      };
      const games = [...new Set(rows.map((r) => r.game))];
      const state = { game: games[0], category: "", item: null, pay: "" };
      const section = mk("section", "", "section shell");
      section.id = "topup";
      section.dataset.viewIn = "topup";
      const topupHolder = document.getElementById("topupEmpty");
      if (topupHolder) topupHolder.remove();
      const head = mk("div", "", "section-head");
      const title = mk("h2", "", "section-title");
      head.append(mk("p", "Top Up", "eyebrow"), title,
        mk("p", "Isi ID, pilih nominal, pilih pembayaran. Pesananmu masuk ke WhatsApp admin dan dicek dulu sebelum kamu bayar.", "section-lead"));
      section.append(head);

      const step = (n, label) => {
        const box = mk("div", "", "panel tu-step");
        const h = mk("div", "", "tu-step__head");
        h.append(mk("span", String(n), "tu-num"), mk("span", label, "tu-step__title"));
        box.append(h);
        return box;
      };
      const field = (label, control) => {
        const wrap = mk("label", "", "field");
        wrap.append(mk("span", label, "field__label"), control);
        return wrap;
      };

      const gameTabs = mk("div", "", "tu-tabs");
      let state_nick = "";
      const userId = mk("input"); userId.placeholder = "User ID"; userId.maxLength = 30; userId.autocomplete = "off"; userId.inputMode = "numeric";
      const zoneId = mk("input"); zoneId.placeholder = "Zone ID"; zoneId.maxLength = 10; zoneId.autocomplete = "off"; zoneId.inputMode = "numeric";
      const zoneField = field("Zone ID / Server", zoneId);
      const grid1 = mk("div", "", "field-grid");
      grid1.append(field("User ID", userId), zoneField);
      const s1 = step(1, "Masukkan ID akun");
      const nickBtn = mk("button", "Cek Nickname", "btn btn--ghost");
      nickBtn.type = "button";
      const nickOut = mk("p", "", "field-note");
      nickOut.setAttribute("aria-live", "polite");
      let nickGone = false;
      state_nick = "";
      nickBtn.addEventListener("click", () => {
        const id = userId.value.trim(), zone = zoneId.value.trim();
        state_nick = "";
        if (!/^\d{5,14}$/.test(id) || !/^\d{1,6}$/.test(zone)) { nickOut.textContent = "Isi User ID dan Zone ID dulu (angka saja)."; return; }
        nickBtn.disabled = true; nickOut.textContent = "Mengecek...";
        fetch("/api/nick?id=" + encodeURIComponent(id) + "&zone=" + encodeURIComponent(zone), { cache: "no-store" })
          .then((r) => { if (r.status === 404) { nickGone = true; nickBtn.style.display = "none"; nickOut.textContent = ""; throw new Error("off"); } return r.json(); })
          .then((j) => {
            if (j && j.ok) { state_nick = j.nick; nickOut.textContent = "Nickname: " + j.nick + " \u2713 (pastikan ini akunmu)"; }
            else nickOut.textContent = "Nickname nggak ketemu. Cek lagi ID-nya, atau lanjut aja, nanti admin yang cek.";
          })
          .catch(() => { if (!nickGone) nickOut.textContent = "Cek nickname lagi bermasalah. Lanjut aja, nanti admin yang cek."; })
          .finally(() => { nickBtn.disabled = false; });
      });
      [userId, zoneId].forEach((i) => i.addEventListener("input", () => { state_nick = ""; nickOut.textContent = ""; }));
      s1.append(grid1, nickBtn, nickOut, mk("p", "Cek User ID dan Zone ID di menu Profil game. Kalau salah, diamond bisa masuk ke akun orang lain.", "field-note"));

      const catTabs = mk("div", "", "tu-tabs");
      const cards = mk("div", "", "tu-grid");
      cards.setAttribute("role", "radiogroup");
      cards.setAttribute("aria-label", "Pilih nominal");
      const s2 = step(2, "Pilih nominal");
      s2.append(catTabs, cards);

      const PAY = [["QRIS", "qris.svg", "Scan dari e-wallet atau m-banking"], ["DANA", "dana.svg", "Kirim ke nomor admin"], ["OVO", "ovo.svg", "Kirim ke nomor admin"], ["GoPay", "gopay.svg", "Kirim ke nomor admin"]];
      const pays = mk("div", "", "tu-pays");
      pays.setAttribute("role", "radiogroup");
      pays.setAttribute("aria-label", "Pilih pembayaran");
      const s3 = step(3, "Pilih pembayaran");
      PAY.forEach(([name, file, desc]) => {
        const b = mk("button", "", "tu-pay");
        b.type = "button";
        b.setAttribute("role", "radio");
        b.setAttribute("aria-checked", "false");
        const img = mk("img"); img.src = "assets/pay/" + file; img.alt = ""; img.width = 40; img.height = 40;
        const txt = mk("span");
        txt.append(mk("strong", name), document.createElement("br"), mk("small", desc));
        b.append(img, txt);
        b.addEventListener("click", () => {
          state.pay = name;
          [...pays.children].forEach((c) => c.setAttribute("aria-checked", String(c === b)));
          draw();
          goStep(s4);
        });
        pays.append(b);
      });
      s3.append(pays, mk("p", "Nomor tujuan dan nominal akhir dikonfirmasi admin lewat WhatsApp. Jangan kasih OTP atau kata sandi ke siapa pun.", "field-note"));

      const goStep = (el) => {
        const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const go = () => {
          const top = el.getBoundingClientRect().top + window.scrollY - 80;
          if (Math.abs(top - window.scrollY) > 24) window.scrollTo({ top, behavior: calm ? "auto" : "smooth" });
        };
        setTimeout(go, 80);
        setTimeout(go, 900);
      };
      const sum = mk("div", "", "tu-sum");
      const s4 = mk("div", "", "panel");
      const submit = mk("button", "Pesan Sekarang", "btn btn--primary btn--block");
      submit.type = "button";
      const msg = mk("p", "", "tu-msg");
      msg.setAttribute("aria-live", "polite");
      const sumTitle = mk("h3", "Ringkasan pesanan", "panel__title");
      sumTitle.style.margin = "0 0 16px";
      s4.append(sumTitle, sum, submit, msg);
      section.append(gameTabs, s1, s2, s3, s4);

      const itemsNow = () => rows.filter((r) => r.game === state.game);
      const cats = () => [...new Set(itemsNow().map((r) => r.category || "Diamond"))];
      const needZone = () => itemsNow().some((r) => r.needs_zone);
      const row = (label, value) => { const d = mk("div"); d.append(mk("span", label), mk("strong", value)); return d; };

      function draw() {
        title.textContent = state.game;
        gameTabs.replaceChildren();
        gameTabs.style.display = games.length > 1 ? "" : "none";
        games.forEach((g) => {
          const b = mk("button", g, "tu-tab"); b.type = "button"; b.setAttribute("aria-pressed", String(g === state.game));
          b.addEventListener("click", () => { state.game = g; state.category = ""; state.item = null; draw(); });
          gameTabs.append(b);
        });
        zoneField.style.display = needZone() ? "" : "none";
        const list = cats();
        if (!list.includes(state.category)) state.category = list[0];
        catTabs.replaceChildren();
        catTabs.style.display = list.length > 1 ? "" : "none";
        list.forEach((c) => {
          const b = mk("button", c, "tu-tab"); b.type = "button"; b.setAttribute("aria-pressed", String(c === state.category));
          b.addEventListener("click", () => { state.category = c; draw(); });
          catTabs.append(b);
        });
        cards.replaceChildren();
        itemsNow().filter((r) => (r.category || "Diamond") === state.category).forEach((r) => {
          const b = mk("button", "", "tu-card");
          b.type = "button";
          b.setAttribute("role", "radio");
          b.setAttribute("aria-checked", String(!!state.item && state.item.id === r.id));
          b.append(mk("span", r.label, "tu-card__name"), mk("span", IDR(r.price), "tu-card__price"));
          if (r.flashOn) { b.append(mk("span", IDR(r.price_normal), "tu-card__old"), mk("span", "-" + offPct(r) + "%", "tu-card__off")); b.lastChild.previousSibling.style.textDecoration = "line-through"; }
          b.addEventListener("click", () => { state.item = r; draw(); goStep(s3); });
          cards.append(b);
        });
        sum.replaceChildren(
          row("Game", state.game),
          row("ID", (userId.value.trim() || "-") + (needZone() ? " (" + (zoneId.value.trim() || "-") + ")" : "")),
          row("Nominal", state.item ? state.item.label : "-"),
          row("Pembayaran", state.pay || "-"),
          row("Total", state.item ? IDR(state.item.price) : "-")
        );
      }
      [userId, zoneId].forEach((i) => i.addEventListener("input", draw));

      submit.addEventListener("click", () => {
        const id = userId.value.trim();
        const zone = zoneId.value.trim();
        const item = state.item;
        let problem = "";
        if (!/^[A-Za-z0-9._-]{3,30}$/.test(id)) problem = "User ID belum benar (3-30 huruf atau angka).";
        else if (needZone() && !/^[A-Za-z0-9]{1,10}$/.test(zone)) problem = "Isi Zone ID dengan benar.";
        else if (!item) problem = "Pilih nominal dulu.";
        else if (!state.pay) problem = "Pilih metode pembayaran.";
        msg.textContent = problem;
        if (problem) return;
        const lines = ["Halo, saya mau top up.", "", "Game: " + item.game, "User ID: " + id, needZone() ? "Zone ID: " + zone : "", "Nominal: " + item.label, "Harga: " + IDR(item.price) + " (konfirmasi admin)", "Pembayaran: " + state.pay].filter((l, i) => l || i === 1);
        const fallback = () => window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(lines.join("\n")), "_blank", "noopener");
        submit.disabled = true; msg.textContent = "Membuat pesanan...";
        fetch(SUPABASE_URL + "/rest/v1/rpc/buat_order", {
          method: "POST", headers: SUPA_HEADERS,
          body: JSON.stringify(Object.assign({ p_item: item.id, p_uid: id, p_zone: needZone() ? zone : "", p_pay: state.pay }, state_nick ? { p_nick: state_nick } : {})),
        })
          .then((r) => {
            if (!r.ok && state_nick) {
              return fetch(SUPABASE_URL + "/rest/v1/rpc/buat_order", { method: "POST", headers: SUPA_HEADERS, body: JSON.stringify({ p_item: item.id, p_uid: id, p_zone: needZone() ? zone : "", p_pay: state.pay }) });
            }
            return r;
          })
          .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
          .then((code) => {
            try { localStorage.setItem("rz_last_order", code); } catch (e) {}
            msg.textContent = "";
            window.openTrx(code);
          })
          .catch(() => { msg.textContent = "Pesanan online lagi bermasalah, lanjut lewat WhatsApp ya."; fallback(); })
          .finally(() => { submit.disabled = false; });
      });

      window.pickTopup = (id) => {
        const r = rows.find((x) => x.id === id); if (!r) return;
        state.game = r.game; state.category = r.category || "Diamond"; state.item = r; draw(); goStep(s3);
      };
      $("main").insertBefore(section, document.getElementById("akun") || $("#order"));
      const fl = rows.filter((r) => r.flashOn).sort((a, b) => offPct(b) - offPct(a)).slice(0, 6);
      const home = document.getElementById("home");
      if (fl.length && home) {
        const wrap = document.createElement("section"); wrap.className = "flash shell"; wrap.setAttribute("data-view-in", "home");
        const head = document.createElement("div"); head.className = "flash__head";
        const h = document.createElement("h2"); h.textContent = "\u26a1 Flash Sale";
        const tm = document.createElement("span"); tm.className = "flash__time";
        head.append(h, tm);
        const row = document.createElement("div"); row.className = "flash__row";
        fl.forEach((r) => {
          const c = document.createElement("button"); c.type = "button"; c.className = "flash__card";
          const n = document.createElement("b"); n.textContent = r.label;
          const p = document.createElement("strong"); p.textContent = IDR(r.price);
          const o = document.createElement("s"); o.textContent = IDR(r.price_normal);
          const off = document.createElement("span"); off.className = "tu-card__off"; off.textContent = "-" + offPct(r) + "%";
          c.append(n, p, o, off);
          c.addEventListener("click", () => {
            const d = document.querySelector('.dock__btn[data-page="topup"]'); if (d) d.click();
            setTimeout(() => window.pickTopup && window.pickTopup(r.id), 350);
          });
          row.append(c);
        });
        wrap.append(head, row);
        const anchor = home.querySelector(".kw-cats");
        if (anchor) anchor.parentNode.insertBefore(wrap, anchor.previousElementSibling || anchor); else home.append(wrap);
        const endAt = Math.min(...fl.map((r) => new Date(r.flash_end).getTime()));
        const tick = () => {
          const left = endAt - Date.now();
          if (left <= 0) { wrap.remove(); clearInterval(iv); return; }
          const t = Math.floor(left / 1000), hh = Math.floor(t / 3600), mm = Math.floor((t % 3600) / 60), ss = t % 60;
          tm.textContent = "Berakhir " + String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0") + ":" + String(ss).padStart(2, "0");
        };
        const iv = setInterval(tick, 1000); tick();
      }
      draw();
    })
    .catch(() => {});

  // Joki paket rank (opsi C): tab "Paket Rank" dan "Per Bintang"; pesanan dikirim ke WhatsApp.
  fetch(SUPABASE_URL + "/rest/v1/joki_packages?select=*&active=eq.true&order=id.asc&limit=500", { headers: SUPA_HEADERS, cache: "no-store" })
    .then((r) => (r.ok ? r.json() : []))
    .then((rows) => {
      if (!rows.length) return;
      const css = document.createElement("style");
      css.textContent =
        'body[data-joki="paket"] .rank-rail,body[data-joki="paket"] #layanan,body[data-joki="paket"] #order{display:none!important}' +
        'body[data-joki="bintang"] #paketBody,body[data-joki="bintang"] #paketBar{display:none!important}' +
        ".jp-tabs{display:flex;gap:4px;padding:4px;border-radius:12px;background:var(--panel);border:1px solid var(--line);margin-bottom:16px}" +
        ".jp-tab{flex:1;padding:11px 0;border:0;border-radius:9px;background:transparent;color:var(--dim);font:inherit;font-weight:700;cursor:pointer}" +
        ".jp-tab[aria-pressed=true]{background:var(--accent);color:#061225}" +
        ".jp-group{margin:18px 2px 10px;font-weight:700;color:var(--text)}" +
        ".jp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}" +
        ".jp-card{text-align:left;padding:14px;border-radius:var(--radius-lg);border:1px solid var(--line-2);background:var(--panel-2);color:var(--text);font:inherit;cursor:pointer;display:flex;flex-direction:column;gap:6px;justify-content:space-between;min-height:104px}" +
        ".jp-card:hover{border-color:var(--accent)}.jp-card[aria-checked=true]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent);background:#14213a}" +
        ".jp-name{font-weight:600;line-height:1.3}.jp-price{font-family:var(--mono);font-weight:700;color:var(--accent)}.jp-est{font-size:12px;color:var(--dim)}" +
        ".jp-form{margin-top:22px}.jp-msg{margin-top:10px;color:var(--danger);font-size:14px;min-height:1.2em}" +
        "#paketPage{padding-bottom:150px}" +
        "#paketBar{position:fixed;left:0;right:0;bottom:calc(66px + env(safe-area-inset-bottom));z-index:90;background:var(--bg);border-top:1px solid var(--line);padding:12px 16px}" +
        ".jp-sum{display:flex;justify-content:space-between;align-items:center;gap:12px;border:1px dashed var(--line-2);border-radius:12px;padding:10px 14px;margin:0 auto 10px;max-width:640px}" +
        ".jp-sum b{display:block}.jp-sum small{color:var(--dim)}.jp-sum em{font-style:normal;font-weight:800;color:var(--accent);font-family:var(--mono)}" +
        "#paketBar .btn{display:block;max-width:640px;margin:0 auto;width:100%}" +
        "@media(min-width:720px){.jp-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}";
      document.head.append(css);
      const mk = (tag, text, cls) => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
      const field = (label, control) => { const w = mk("label", "", "field"); w.append(mk("span", label, "field__label"), control); return w; };

      const section = mk("section", "", "section shell");
      section.id = "paketPage";
      section.dataset.viewIn = "joki";
      const tabs = mk("div", "", "jp-tabs");
      const tabPaket = mk("button", "Paket Rank", "jp-tab"); tabPaket.type = "button";
      const tabStar = mk("button", "Per Bintang", "jp-tab"); tabStar.type = "button";
      tabs.append(tabPaket, tabStar);

      const body = mk("div", "", "");
      body.id = "paketBody";
      const state = { item: null };
      const bar = mk("div", "", "");
      bar.id = "paketBar"; bar.hidden = true;
      const sumName = mk("b"), sumSub = mk("small", "Joki Mobile Legends"), sumPrice = mk("em");
      const sumL = mk("div"); sumL.append(sumName, sumSub);
      const sum = mk("div", "", "jp-sum"); sum.append(sumL, sumPrice);
      const go = mk("button", "Pesan Sekarang via WhatsApp", "btn btn--primary"); go.type = "button";
      bar.append(sum, go);

      const cards = [];
      const groups = [];
      rows.forEach((r) => { const g = r.grup || "Paket"; if (!groups.includes(g)) groups.push(g); });
      const step1 = mk("div", "", "panel");
      groups.forEach((g) => {
        step1.append(mk("p", g, "jp-group"));
        const grid = mk("div", "", "jp-grid");
        rows.filter((r) => (r.grup || "Paket") === g).forEach((r) => {
          const c = mk("button", "", "jp-card"); c.type = "button"; c.setAttribute("role", "radio"); c.setAttribute("aria-checked", "false");
          c.append(mk("span", r.label, "jp-name"), mk("span", IDR(r.price), "jp-price"));
          if (r.est) c.append(mk("span", "Est. " + r.est, "jp-est"));
          c.addEventListener("click", () => {
            state.item = r;
            cards.forEach((x) => x.setAttribute("aria-checked", String(x === c)));
            sumName.textContent = r.label; sumPrice.textContent = IDR(r.price);
            bar.hidden = false; msg.textContent = "";
          });
          cards.push(c); grid.append(c);
        });
        step1.append(grid);
      });

      const uid = mk("input"); uid.placeholder = "User ID"; uid.maxLength = 30; uid.inputMode = "numeric"; uid.autocomplete = "off";
      const zid = mk("input"); zid.placeholder = "Zone ID"; zid.maxLength = 10; zid.inputMode = "numeric"; zid.autocomplete = "off";
      const nick = mk("input"); nick.placeholder = "Nickname (boleh kosong)"; nick.maxLength = 40;
      const note = mk("textarea"); note.placeholder = "Catatan / req hero (boleh kosong)"; note.maxLength = 200; note.rows = 2;
      const grid2 = mk("div", "", "field-grid"); grid2.append(field("User ID", uid), field("Zone ID", zid));
      const msg = mk("p", "", "jp-msg");
      const step2 = mk("div", "", "panel jp-form");
      step2.append(mk("p", "Data akun", "jp-group"), grid2, field("Nickname", nick), field("Catatan", note),
        mk("p", "Jangan tulis password di sini ya. Kalau butuh data login, admin yang minta lewat WhatsApp.", "field-note"), (() => { const q = mk("button", "Lihat QRIS pembayaran", "btn btn--ghost"); q.type = "button"; q.style.marginTop = "12px"; q.addEventListener("click", () => window.showQris && window.showQris()); return q; })(), msg);
      body.append(step1, step2);
      section.append(tabs, body, bar);

      go.addEventListener("click", () => {
        if (!state.item) { msg.textContent = "Pilih paket dulu."; return; }
        if (!uid.value.trim() || !zid.value.trim()) { msg.textContent = "Isi User ID dan Zone ID dulu."; step2.scrollIntoView({ block: "center" }); return; }
        const lines = [
          "Halo RizzzStore.id, saya mau order joki paket.",
          "",
          "Paket: " + state.item.label,
          "Harga: " + IDR(state.item.price) + " (konfirmasi admin)",
          "User ID: " + uid.value.trim() + " (" + zid.value.trim() + ")",
          nick.value.trim() ? "Nickname: " + nick.value.trim() : "",
          note.value.trim() ? "Catatan: " + note.value.trim() : "",
        ].filter((x) => x !== "");
        window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(lines.join("\n")), "_blank", "noopener");
      });

      window.setJokiMode = (mode) => {
        document.body.dataset.joki = mode;
        tabPaket.setAttribute("aria-pressed", String(mode === "paket"));
        tabStar.setAttribute("aria-pressed", String(mode === "bintang"));
      };
      tabPaket.addEventListener("click", () => window.setJokiMode("paket"));
      tabStar.addEventListener("click", () => window.setJokiMode("bintang"));
      const preset = !!(location.hash === "#layanan" || location.hash === "#order");
      window.setJokiMode(preset ? "bintang" : "paket");
      const back = $(".backrow");
      if (back) back.after(section); else $("main").prepend(section);
    })
    .catch(() => {});

  // Popup QRIS: tekan kartu QRIS di Pembayaran, atau tombol "Lihat QRIS" di form pesanan.
  (function () {
    const QRIS_SRC = "assets/pay/qris-rizzzstore.jpg";
    let overlay = null;
    function build() {
      const css = document.createElement("style");
      css.textContent =
        ".qr-ov{position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.78);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto}" +
        ".qr-box{width:min(420px,100%);background:var(--panel);border:1px solid var(--line-2);border-radius:var(--radius-lg);padding:18px;display:grid;gap:12px;max-height:100%;overflow:auto}" +
        ".qr-box h3{font-size:1.1rem;font-weight:700}.qr-box img{width:100%;height:auto;border-radius:12px;background:#fff;display:block}" +
        ".qr-box p{color:var(--dim);font-size:14px}.qr-actions{display:grid;gap:8px}";
      document.head.append(css);
      overlay = document.createElement("div");
      overlay.className = "qr-ov"; overlay.hidden = true;
      overlay.setAttribute("role", "dialog"); overlay.setAttribute("aria-modal", "true"); overlay.setAttribute("aria-label", "QRIS pembayaran");
      const box = document.createElement("div"); box.className = "qr-box";
      const h3 = document.createElement("h3"); h3.textContent = "Bayar dengan QRIS";
      const img = document.createElement("img"); img.src = QRIS_SRC; img.alt = "QRIS RizzzStore.id";
      const p = document.createElement("p");
      p.textContent = "Bayar setelah pesananmu dikonfirmasi admin. Ketik nominal sesuai total, lalu kirim bukti transfer ke WhatsApp.";
      const act = document.createElement("div"); act.className = "qr-actions";
      const save = document.createElement("a"); save.className = "btn btn--ghost"; save.href = QRIS_SRC; save.download = "QRIS-RizzzStore.jpg"; save.textContent = "Simpan gambar";
      const wa = document.createElement("a"); wa.className = "btn btn--primary"; wa.target = "_blank"; wa.rel = "noopener"; wa.textContent = "Kirim bukti ke WhatsApp"; wa.id = "qrisWa";
      const close = document.createElement("button"); close.type = "button"; close.className = "btn btn--ghost"; close.textContent = "Tutup";
      act.append(wa, save, close);
      box.append(h3, img, p, act); overlay.append(box); document.body.append(overlay);
      const hide = () => { overlay.hidden = true; document.body.style.overflow = ""; };
      close.addEventListener("click", hide);
      overlay.addEventListener("click", (e) => { if (e.target === overlay) hide(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !overlay.hidden) hide(); });
    }
    window.showQris = function () {
      if (!overlay) build();
      document.getElementById("qrisWa").href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent("Halo RizzzStore.id, saya sudah bayar via QRIS. Ini bukti transfernya.");
      overlay.hidden = false; document.body.style.overflow = "hidden";
    };
    document.querySelectorAll('.pay-card[data-pay="qris"]').forEach((c) => {
      c.addEventListener("click", () => window.showQris());
      c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); window.showQris(); } });
    });
  })();

/* Popup order terbaru (data asli dari order yang sudah Selesai, ID disamarkan di database) */
(function () {
  "use strict";
  try { if (sessionStorage.getItem("rz_proof_off")) return; } catch (e) {}
  const css = document.createElement("style");
  css.textContent = ".proof{position:fixed;left:12px;bottom:84px;z-index:60;max-width:min(320px,calc(100vw - 90px));display:flex;gap:10px;align-items:center;padding:10px 12px;background:var(--panel,#fff);color:var(--text,#111);border:3px solid var(--text,#111);border-radius:16px;box-shadow:0 4px 0 var(--text,#111);font-size:13px;line-height:1.35;opacity:0;transform:translateY(14px);pointer-events:none;transition:opacity .35s,transform .35s}.proof.on{opacity:1;transform:none;pointer-events:auto}.proof b{display:block;font-size:13px}.proof small{color:var(--dim,#666)}.proof i{font-style:normal;font-size:20px}.proof button{all:unset;cursor:pointer;margin-left:4px;padding:4px 6px;color:var(--dim,#666);font-size:16px}@media(prefers-reduced-motion:reduce){.proof{transition:none}}";
  document.head.append(css);
  const box = document.createElement("div");
  box.className = "proof"; box.setAttribute("role", "status"); box.setAttribute("aria-live", "polite");
  const ico = document.createElement("i"); ico.textContent = "\u2728";
  const txt = document.createElement("div");
  const x = document.createElement("button"); x.type = "button"; x.textContent = "\u00d7"; x.setAttribute("aria-label", "Tutup");
  box.append(ico, txt, x); document.body.append(box);
  let stop = false;
  x.addEventListener("click", () => { stop = true; box.classList.remove("on"); try { sessionStorage.setItem("rz_proof_off", "1"); } catch (e) {} });
  const ago = (d) => {
    const m = Math.max(1, Math.round((Date.now() - new Date(d).getTime()) / 60000));
    if (m < 60) return m + " menit lalu";
    if (m < 1440) return Math.round(m / 60) + " jam lalu";
    return Math.round(m / 1440) + " hari lalu";
  };
  fetch(SUPABASE_URL + "/rest/v1/rpc/order_terbaru", { method: "POST", headers: SUPA_HEADERS, body: "{}" })
    .then((r) => (r.ok ? r.json() : []))
    .then((rows) => {
      if (!Array.isArray(rows) || !rows.length) return;
      let i = 0;
      const show = () => {
        if (stop) return;
        const r = rows[i % rows.length]; i++;
        txt.replaceChildren();
        const b = document.createElement("b");
        b.textContent = r.uid + (r.zone ? " (" + r.zone + ")" : "") + " baru top up";
        const s = document.createElement("small");
        s.textContent = r.produk + " \u00b7 " + ago(r.kapan);
        txt.append(b, s);
        box.classList.add("on");
        setTimeout(() => { box.classList.remove("on"); setTimeout(show, 3500); }, 5000);
      };
      setTimeout(show, 2500);
    })
    .catch(() => {});
})();

/* Popup promo jasa pembuatan website: muncul sekali per hari per pengunjung */
(function () {
  "use strict";
  const KEY = "rz_promo_web";
  try { if (localStorage.getItem(KEY) === new Date().toDateString()) return; } catch (e) {}
  const css = document.createElement("style");
  css.textContent = ".promo{position:fixed;inset:0;z-index:200;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(8,20,40,.72);opacity:0;transition:opacity .3s}.promo.on{display:flex}.promo.show{opacity:1}.promo__box{position:relative;width:min(92vw,520px);max-height:92vh;transform:scale(.94);transition:transform .3s}.promo.show .promo__box{transform:none}.promo__box a{display:block;line-height:0}.promo__box img{width:100%;max-height:86vh;object-fit:contain;border-radius:18px;box-shadow:0 18px 50px #0008;background:#0a2fd0}.promo__x{position:absolute;top:-14px;right:-8px;width:40px;height:40px;border-radius:50%;border:3px solid #fff;background:#0f2740;color:#fff;font-size:22px;line-height:1;cursor:pointer;display:grid;place-items:center}.promo__hint{margin:10px 0 0;text-align:center;color:#fff;font-size:13px}@media(prefers-reduced-motion:reduce){.promo,.promo__box{transition:none}}";
  document.head.append(css);
  const wrap = document.createElement("div");
  wrap.className = "promo"; wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true"); wrap.setAttribute("aria-label", "Promo jasa pembuatan website");
  const box = document.createElement("div"); box.className = "promo__box";
  const a = document.createElement("a");
  a.href = "https://wa.me/6282289148143?text=" + encodeURIComponent("Halo, saya mau tanya jasa pembuatan website.");
  a.target = "_blank"; a.rel = "noopener";
  const img = document.createElement("img"); img.src = "assets/promo-web.webp"; img.alt = "Jasa pembuatan website mulai Rp299.000, order lewat WhatsApp 0822-8914-8143"; img.decoding = "async";
  a.append(img);
  const x = document.createElement("button"); x.type = "button"; x.className = "promo__x"; x.textContent = "\u00d7"; x.setAttribute("aria-label", "Tutup");
  const hint = document.createElement("p"); hint.className = "promo__hint"; hint.textContent = "Tekan gambar untuk chat WhatsApp";
  box.append(a, x, hint); wrap.append(box); document.body.append(wrap);
  const close = () => {
    wrap.classList.remove("show");
    setTimeout(() => wrap.classList.remove("on"), 300);
    try { localStorage.setItem(KEY, new Date().toDateString()); } catch (e) {}
    document.removeEventListener("keydown", onKey);
  };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  x.addEventListener("click", close);
  wrap.addEventListener("click", (e) => { if (e.target === wrap) close(); });
  a.addEventListener("click", () => setTimeout(close, 100));
  const open = () => {
    wrap.classList.add("on");
    requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add("show")));
    document.addEventListener("keydown", onKey);
    x.focus({ preventScroll: true });
  };
  img.addEventListener("load", () => setTimeout(open, 4200), { once: true });
  img.addEventListener("error", () => wrap.remove(), { once: true });
  const pre = new Image(); pre.src = img.src;
})();

/* Banner download aplikasi Android: tampil terus di bawah (HP Android saja, bukan di dalam aplikasinya) */
(function () {
  "use strict";
  const ua = navigator.userAgent || "";
  if (!/Android/i.test(ua) || /\bwv\b|; wv\)/i.test(ua) || /RizzzStore/i.test(ua)) return;
  const APK = "assets/rizzzstore.apk";
  try { if (sessionStorage.getItem("rz_dl_off")) return; } catch (e) {}
  const css = document.createElement("style");
  css.textContent = ".dlbar{position:fixed;left:10px;right:10px;bottom:76px;z-index:58;display:flex;align-items:center;gap:10px;padding:8px 8px 8px 10px;background:var(--panel,#fff);color:var(--text,#111);border:3px solid var(--text,#111);border-radius:18px;box-shadow:0 4px 0 var(--text,#111);max-width:460px;margin:0 auto;transform:translateY(20px);opacity:0;transition:transform .35s,opacity .35s}.dlbar.on{transform:none;opacity:1}.dlbar img{width:38px;height:38px;border-radius:10px;border:2px solid var(--text,#111);background:#fff;object-fit:cover;flex:none}.dlbar div{flex:1;min-width:0;line-height:1.25}.dlbar b{display:block;font-size:14px}.dlbar small{color:var(--dim,#666);font-size:12px}.dlbar a{flex:none;padding:9px 14px;border-radius:999px;border:2px solid var(--text,#111);background:var(--accent,#19a7e8);color:#04243a;font-weight:900;font-size:13px;text-decoration:none}.dlbar button{all:unset;cursor:pointer;flex:none;padding:6px 8px;color:var(--dim,#666);font-size:18px}body.has-dl .proof{bottom:150px}body.has-dl .wa-float{bottom:150px!important}@media(prefers-reduced-motion:reduce){.dlbar{transition:none}}";
  document.head.append(css);
  const bar = document.createElement("div"); bar.className = "dlbar"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Download aplikasi RizzzStore");
  const logo = document.createElement("img"); logo.src = "assets/logo.png"; logo.alt = "";
  const tx = document.createElement("div");
  const b = document.createElement("b"); b.textContent = "Aplikasi RizzzStore";
  const sm = document.createElement("small"); sm.textContent = "Android \u00b7 9,7 MB";
  tx.append(b, sm);
  const dl = document.createElement("a"); dl.href = APK; dl.setAttribute("download", "RizzzStore.apk"); dl.textContent = "Download";
  const x = document.createElement("button"); x.type = "button"; x.textContent = "\u00d7"; x.setAttribute("aria-label", "Tutup");
  bar.append(logo, tx, dl, x); document.body.append(bar);
  x.addEventListener("click", () => {
    bar.classList.remove("on"); document.body.classList.remove("has-dl");
    setTimeout(() => bar.remove(), 350);
    try { sessionStorage.setItem("rz_dl_off", "1"); } catch (e) {}
  });
  setTimeout(() => { bar.classList.add("on"); document.body.classList.add("has-dl"); }, 2500);
})();
})();
