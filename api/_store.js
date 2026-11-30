// Saves bouquets in Supabase (table "bouquets") so links can be short.
// Settings on Vercel (never in the code): SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
// accepts the plain project URL or the Data API one (ending in /rest/v1)
const SB_URL = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

function sb(path, init = {}) {
  if (!SB_URL || !SB_KEY) throw new Error("no database");
  return fetch(`${SB_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SB_KEY,
      // older "service_role" keys are JWTs and also go here; newer sb_secret_ keys only need apikey
      ...(SB_KEY.startsWith("eyJ") && { authorization: `Bearer ${SB_KEY}` }),
      "content-type": "application/json",
      ...init.headers,
    },
  });
}

// true = saved, false = that id is already taken
async function saveBouquet(id, code) {
  const r = await sb("bouquets", { method: "POST", headers: { prefer: "return=minimal" }, body: JSON.stringify({ id, code }) });
  if (r.status === 409) return false;
  if (!r.ok) throw new Error(`database ${r.status} ${await r.text()}`);
  return true;
}

async function loadBouquet(id) {
  const r = await sb(`bouquets?id=eq.${id}&select=code`);
  if (!r.ok) throw new Error(`database ${r.status}`);
  return (await r.json())[0]?.code || null;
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

module.exports = { saveBouquet, loadBouquet, decode, ID_RE, CODE_RE, siteUrl };
