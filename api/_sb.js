// Pembantu kecil untuk bicara ke Supabase dari server (pakai kunci rahasia di Vercel, TIDAK di GitHub).
const URL_ = (process.env.SUPABASE_URL || "https://rxjtlfqhannwlcxbalny.supabase.co").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_KEY || "";

function headers(extra) {
  const h = { apikey: KEY, "Content-Type": "application/json" };
  if (KEY.startsWith("eyJ")) h.Authorization = "Bearer " + KEY; // kunci lama (JWT)
  return Object.assign(h, extra || {});
}
async function sb(path, opt) {
  const r = await fetch(URL_ + "/rest/v1/" + path, Object.assign({ headers: headers(opt && opt.prefer ? { Prefer: opt.prefer } : {}) }, opt && { method: opt.method, body: opt.body }));
  const t = await r.text();
  let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
  if (!r.ok) throw new Error("supabase " + r.status + " " + t.slice(0, 200));
  return j;
}
async function tg(text) {
  const t = process.env.TG_BOT_TOKEN, c = process.env.TG_CHAT_ID || "7450455247";
  if (!t) return;
  try { await fetch("https://api.telegram.org/bot" + t + "/sendMessage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: c, text }) }); } catch (e) {}
}
module.exports = { sb, tg, ready: () => Boolean(KEY) };
