// Penerima kabar dari BuatQris (pembayaran lunas / kedaluwarsa). Wajib cek tanda tangan.
const crypto = require("crypto");
const { sb, tg } = require("./_sb");

function raw(req) {
  return new Promise((ok, no) => { const c = []; req.on("data", (d) => c.push(d)); req.on("end", () => ok(Buffer.concat(c))); req.on("error", no); });
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  const secret = process.env.BQ_SIGNING_SECRET;
  if (!secret) return res.status(503).end();
  let body;
  try { body = await raw(req); } catch (e) { return res.status(400).end(); }
  const calc = "sha256=" + crypto.createHmac("sha256", secret).update(body).digest("hex");
  const sig = String(req.headers["x-buatqris-signature"] || "");
  if (calc.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(sig))) return res.status(401).end();

  let d; try { d = JSON.parse(body.toString("utf8")); } catch (e) { return res.status(400).end(); }
  const ev = d.event, trx = String(d.transaction_id || "");
  if (!trx || !/^payment\./.test(String(ev))) return res.status(200).json({ ok: true });
  // transaksi uji coba hanya boleh berlaku kalau memang sedang mode uji (BQ_TEST=1)
  if (Boolean(d.is_test) !== (process.env.BQ_TEST === "1")) return res.status(200).json({ ok: true, ignored: "mode" });

  try {
    const rows = await sb("orders?trx_id=eq." + encodeURIComponent(trx) + "&select=code,status,total,note,service&limit=1");
    const o = rows && rows[0];
    if (!o) {
      if (ev === "payment.success") await tg("⚠️ Pembayaran QRIS masuk tapi order tidak ketemu.\nTrx: " + trx + "\nNominal: " + d.total_amount + "\nCek manual di dasbor BuatQris.");
      return res.status(200).json({ ok: true });
    }
    const now = new Date().toISOString();
    if (ev === "payment.success") {
      if (Number(d.amount) !== Number(o.total)) {
        await tg("⚠️ Nominal tidak cocok! Order " + o.code + " harusnya " + o.total + ", masuk " + d.amount + ". Order TIDAK diubah, cek manual.");
        return res.status(200).json({ ok: true });
      }
      // hanya ubah kalau belum dibayar (aman kalau webhook terkirim dobel)
      const upd = await sb("orders?code=eq." + encodeURIComponent(o.code) + "&status=in.(%22Menunggu%20dicek%22,%22Menunggu%22,%22Silakan%20bayar%22,%22Kedaluwarsa%22)", {
        method: "PATCH", prefer: "return=representation",
        body: JSON.stringify({ status: "Pembayaran diterima", paid_at: now, updated_at: now, note: ((o.note || "") + " | Lunas via QRIS otomatis").slice(0, 300) }),
      });
      if (upd && upd.length) await tg("✅ LUNAS " + o.code + "\n" + o.service + "\nRp" + Number(d.total_amount).toLocaleString("id-ID") + "\nBuka admin untuk diproses.");
    } else if (ev === "payment.expired" || ev === "payment.failed") {
      await sb("orders?code=eq." + encodeURIComponent(o.code) + "&status=eq.Silakan%20bayar", { method: "PATCH", body: JSON.stringify({ status: "Kedaluwarsa", updated_at: now }) });
    }
  } catch (e) {
    console.error("webhook error", e && e.message);
    return res.status(500).end(); // minta BuatQris coba kirim lagi
  }
  return res.status(200).json({ ok: true });
};
module.exports.config = { api: { bodyParser: false } };
