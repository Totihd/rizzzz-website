const hits = new Map();
const cache = new Map();

function pick(o, depth = 0) {
  if (!o || typeof o !== "object" || depth > 3) return "";
  for (const k of ["nickname", "username", "name", "nick", "ign"]) {
    if (typeof o[k] === "string" && o[k].trim()) return o[k].trim();
  }
  for (const v of Object.values(o)) {
    const r = pick(v, depth + 1);
    if (r) return r;
  }
  return "";
}

async function ask(url, headers) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 6000);
  try {
    const r = await fetch(url, { signal: c.signal, headers: { accept: "application/json", ...headers } });
    if (!r.ok) return "";
    const j = await r.json();
    if (j && (j.success === false || j.error === true || j.status === false)) return "";
    const n = pick(j);
    return n && n.length <= 40 ? n : "";
  } catch (e) {
    return "";
  } finally {
    clearTimeout(t);
  }
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const id = String(req.query.id || "");
  const zone = String(req.query.zone || "");
  if (!/^\d{5,14}$/.test(id) || !/^\d{1,6}$/.test(zone)) return res.status(400).json({ ok: false, reason: "format" });

  const ip = String(req.headers["x-forwarded-for"] || "x").split(",")[0].trim();
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((x) => now - x < 60000);
  if (list.length >= 12) return res.status(429).json({ ok: false, reason: "pelan" });
  list.push(now); hits.set(ip, list);
  if (hits.size > 2000) hits.clear();

  const key = id + ":" + zone;
  const hit = cache.get(key);
  if (hit && now - hit.t < 600000) return res.status(200).json({ ok: true, nick: hit.n });

  const urls = [];
  if (process.env.NICK_API_URL) {
    urls.push([process.env.NICK_API_URL.replace("{id}", id).replace("{zone}", zone), process.env.NICK_API_KEY ? { "x-api-key": process.env.NICK_API_KEY } : {}]);
  }
  urls.push(["https://api.isan.eu.org/nickname/ml?id=" + id + "&zone=" + zone, {}]);

  for (const [u, h] of urls) {
    const n = await ask(u, h);
    if (n) {
      cache.set(key, { n, t: now });
      if (cache.size > 2000) cache.clear();
      return res.status(200).json({ ok: true, nick: n });
    }
  }
  return res.status(200).json({ ok: false, reason: "tidak ketemu" });
};
