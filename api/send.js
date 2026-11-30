// POST /api/send  — sends the "you've got flowers" email through Brevo.
// Runs on the server (Vercel), so the Brevo key never reaches the browser.
//
// Settings needed on the host (never put these in the code):
//   BREVO_API_KEY  — from brevo.com → SMTP & API → API keys
//   SENDER_EMAIL   — the Gmail address you verified in Brevo
//   SITE_URL       — the site's address, e.g. https://bloombox-eight.vercel.app

const { bouquetEmail } = require("./_email");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const recent = new Map(); // simple per-visitor limit: max 5 emails per 10 minutes

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });

  const { BREVO_API_KEY, SENDER_EMAIL } = process.env;
  const SITE_URL = (process.env.SITE_URL || "").replace(/\/$/, "");
  if (!BREVO_API_KEY || !SENDER_EMAIL || !SITE_URL) {
    return res.status(500).json({ error: "Email isn't set up yet on the server." });
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const to = String(body.to || "").trim();
  const from = String(body.from || "").trim().slice(0, 40);
  const link = String(body.link || "");

  if (!EMAIL_RE.test(to) || to.length > 120) return res.status(400).json({ error: "That email doesn't look right." });
  if (!from) return res.status(400).json({ error: "Add your name." });
  // only send links to our own bouquet page, so this can't be used to email random links
  const isShort = new RegExp(`^${SITE_URL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/b/[A-Za-z0-9]{7}$`).test(link);
  if (!(isShort || link.startsWith(`${SITE_URL}/view.html#`)) || link.length > 4000) {
    return res.status(400).json({ error: "That bouquet link isn't valid." });
  }

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0] || "unknown";
  const now = Date.now();
  const times = (recent.get(ip) || []).filter(t => now - t < 10 * 60 * 1000);
  if (times.length >= 5) return res.status(429).json({ error: "Too many bouquets at once. Try again in a few minutes." });
  recent.set(ip, [...times, now]);

  const { subject, html, text } = bouquetEmail({ from, link, siteUrl: SITE_URL });

  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: `${from} via Bloom Box`, email: SENDER_EMAIL },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
      tags: ["bouquet"],
    }),
  });

  if (!r.ok) {
    console.error("Brevo error", r.status, await r.text());
    return res.status(502).json({ error: "The email couldn't be sent. Please try again." });
  }
  return res.status(200).json({ ok: true });
};
