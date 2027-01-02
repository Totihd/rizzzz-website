// Buat QRIS otomatis (BuatQris) untuk satu order. Jalan di server Vercel.
// GET  /api/pay           -> { enabled: true/false }
// POST /api/pay {code}    -> { ok, qr, total, expires }
const { sb, ready } = require("./_sb");

const API = "https://api.buatqris.site";
const hits = new Map();
const busy = new Set();

function limited(ip) {
  const now = Date.now(), a = (hits.get(ip) || []).filter((t) => now - t < 60000);
  a.push(now); hits.set(ip, a);
  if (hits.size > 500) hits.clear();
  return a.length > 10;
}
const enabled = () => Boolean(process.env.BQ_ACCOUNT_ID && process.env.BQ_SECRET_TOKEN && process.env.BQ_SIGNING_SECRET && ready());

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") return res.status(200).json({ enabled: enabled() });
  if (req.method !== "POST") return res.status(405).json({ ok: false, message: "Metode salah" });
  if (!enabled()) return res.status(503).json({ ok: false, message: "Pembayaran otomatis belum aktif" });
  const ip = String(req.headers["x-forwarded-for"] || "x").split(",")[0].trim();
  if (limited(ip)) return res.status(429).json({ ok: false, message: "Terlalu sering, tunggu sebentar ya" });

  let code = "";
  try { code = String((req.body && req.body.code) || "").trim().toUpperCase(); } catch (e) {}
  if (!/^[A-Z0-9-]{4,24}$/.test(code)) return res.status(400).json({ ok: false, message: "Kode order tidak valid" });
  if (busy.has(code)) return res.status(429).json({ ok: false, message: "Lagi diproses, coba lagi sebentar" });
  busy.add(code);
  try {
    const rows = await sb("orders?code=eq." + encodeURIComponent(code) + "&select=code,status,total,service,trx_id,qr_url,pay_total,pay_expires&limit=1");
    const o = rows && rows[0];
    if (!o) return res.status(404).json({ ok: false, message: "Kode order tidak ditemukan" });
    if (!["Menunggu dicek", "Menunggu", "Silakan bayar", "Kedaluwarsa"].includes(o.status))
      return res.status(409).json({ ok: false, message: "Order ini tidak bisa dibayar lagi (status: " + o.status + ")" });
    const total = Math.round(Number(o.total));
    if (!(total >= 1000)) return res.status(422).json({ ok: false, message: "Nominal belum siap, hubungi admin" });

    // QR lama masih berlaku? pakai lagi, jangan bikin dobel
    if (o.trx_id && o.qr_url && o.status === "Silakan bayar" && o.pay_expires && new Date(o.pay_expires).getTime() > Date.now() + 30000)
      return res.status(200).json({ ok: true, qr: o.qr_url, total: o.pay_total, expires: o.pay_expires });

    const f = new URLSearchParams({
      action: "api_create_qris",
      account_id: process.env.BQ_ACCOUNT_ID,
      secret_token: process.env.BQ_SECRET_TOKEN,
      amount: String(total),
      description: ("Order " + code).slice(0, 100),
      fee_by: process.env.BQ_FEE_BY === "buyer" ? "buyer" : "user",
      app_name: "RizzzStore", app_url: "https://rizzzstore.my.id",
    });
    if (process.env.BQ_TEST === "1") f.set("test", "1");
    const c = new AbortController(); const tm = setTimeout(() => c.abort(), 12000);
    let j;
    try {
      const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "RizzzStore/1.0" }, body: f, signal: c.signal });
      j = await r.json();
    } finally { clearTimeout(tm); }
    if (!j || !j.success || !j.data) {
      console.error("buatqris gagal:", j && j.message);
      return res.status(502).json({ ok: false, message: "Gagal membuat QRIS, coba lagi atau chat admin" });
    }
    const d = j.data;
    const qr = d.qr_url || d.qris_image;
    if (!qr || !d.transaction_id) return res.status(502).json({ ok: false, message: "QRIS tidak terbaca, chat admin" });
    const patch = { trx_id: String(d.transaction_id), qr_url: d.qr_url || null, pay_total: Number(d.total_amount) || total, pay_expires: d.expired_at || null, pay_by: d.expired_at || null, status: "Silakan bayar", updated_at: new Date().toISOString() };
    await sb("orders?code=eq." + encodeURIComponent(code), { method: "PATCH", body: JSON.stringify(patch) });
    return res.status(200).json({ ok: true, qr, total: patch.pay_total, expires: patch.pay_expires });
  } catch (e) {
    console.error("pay error", e && e.message);
    return res.status(500).json({ ok: false, message: "Ada gangguan, coba lagi sebentar" });
  } finally { busy.delete(code); }
};
