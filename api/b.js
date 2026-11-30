// GET /b/:id — the short link. Shows a preview card to WhatsApp/iMessage etc.,
// then sends the visitor on to the real bouquet page.
const { redis, decode, ID_RE, siteUrl } = require("./_store");

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

module.exports = async (req, res) => {
  const id = String(req.query.id || "");
  const site = siteUrl(req);
  let code = null;
  if (ID_RE.test(id)) {
    try { code = await redis("GET", `b:${id}`); } catch (err) { console.error("lookup failed", err.message); }
  }
  const data = code && decode(code);
  if (!data) {
    res.statusCode = 302;
    res.setHeader("location", "/view.html"); // shows the friendly "this link didn't work" page
    return res.end();
  }

  const from = String(data.from || "Someone").slice(0, 40);
  const title = `${from} sent you flowers 💐`;
  const target = `/view.html#${code}`;
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.setHeader("cache-control", "public, max-age=300");
  res.end(`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="Tap to open your bouquet and the note that comes with it.">
<meta property="og:image" content="${site}/images/email-teaser.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="760">
<meta property="og:url" content="${site}/b/${id}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Bloom Box">
<meta name="twitter:card" content="summary_large_image">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f7f0e6;font:16px sans-serif;color:#87563e}</style>
</head><body>
<a href="${esc(target)}">Open your flowers 💐</a>
<script>location.replace(${JSON.stringify(target)});</script>
</body></html>`);
};
