// POST /api/save {code} -> {url}: keeps a bouquet for a year and returns a short link like /b/x7k2p9q
const crypto = require("crypto");
const { redis, decode, CODE_RE, siteUrl } = require("./_store");

const ABC = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no look-alikes (l/1, O/0)
const YEAR = 60 * 60 * 24 * 365;
const recent = new Map(); // max 20 saves per 10 minutes per visitor

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const code = String(body.code || "");
  if (!CODE_RE.test(code) || !decode(code)) return res.status(400).json({ error: "That bouquet isn't valid." });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0] || "unknown";
  const now = Date.now();
  const times = (recent.get(ip) || []).filter(t => now - t < 10 * 60 * 1000);
  if (times.length >= 20) return res.status(429).json({ error: "Too many bouquets at once. Try again in a few minutes." });
  recent.set(ip, [...times, now]);

  try {
    for (let tries = 0; tries < 5; tries++) {
      const id = Array.from(crypto.randomBytes(7), b => ABC[b % ABC.length]).join("");
      if (await redis("SET", `b:${id}`, code, "EX", YEAR, "NX")) {
        return res.status(200).json({ url: `${siteUrl(req)}/b/${id}` });
      }
    }
    throw new Error("no free id");
  } catch (err) {
    console.error("save failed", err.message);
    return res.status(503).json({ error: "Short links aren't available right now." });
  }
};
