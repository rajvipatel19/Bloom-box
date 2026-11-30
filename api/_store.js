// Tiny helper for the Upstash Redis database (added in Vercel → Storage).
// Vercel fills in these settings itself when the database is connected to the project.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(...cmd) {
  if (!URL_ || !TOKEN) throw new Error("no database");
  const r = await fetch(URL_, {
    method: "POST",
    headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify(cmd),
  });
  if (!r.ok) throw new Error(`database ${r.status}`);
  return (await r.json()).result;
}

// bouquet code -> its JSON (or null if it isn't a real bouquet)
function decode(code) {
  try {
    const data = JSON.parse(Buffer.from(code.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
    return Array.isArray(data.stems) && data.stems.length ? data : null;
  } catch {
    return null;
  }
}

const ID_RE = /^[A-Za-z0-9]{7}$/;
const CODE_RE = /^[A-Za-z0-9_-]{20,4000}$/;
const siteUrl = req => (process.env.SITE_URL || `https://${req.headers.host}`).replace(/\/$/, "");

module.exports = { redis, decode, ID_RE, CODE_RE, siteUrl };
