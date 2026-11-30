// Email template for "you've got flowers".
// Email apps block scripts and most CSS, so this is plain tables + inline styles.
// The files starting with "_" are helpers, not web addresses.

const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function bouquetEmail({ from, link, siteUrl }) {
  const name = esc(from);
  const url = esc(link);
  const img = esc(`${siteUrl}/images/email-teaser.jpg`);
  const serif = "'Cormorant Garamond', Georgia, 'Times New Roman', serif";
  const sans = "'Helvetica Neue', Arial, sans-serif";

  const subject = `${from} sent you flowers 💐`;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${esc(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#f6efe4;">
  <!-- preview line shown in the inbox list -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">A hand-tied bouquet and a little note are waiting for you.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6efe4;">
    <tr><td align="center" style="padding:32px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fffaf1;border-radius:12px;">
        <tr><td style="padding:36px 32px 8px;text-align:center;">
          <p style="margin:0 0 6px;font:500 12px ${sans};letter-spacing:2px;text-transform:uppercase;color:#8a7a6a;">You've got flowers</p>
          <h1 style="margin:0;font:600 34px/1.15 ${serif};color:#3b2f27;">
            <span style="color:#8a5a3c;font-style:italic;">${name}</span> sent you<br>something special
          </h1>
        </td></tr>
        <tr><td style="padding:22px 24px 6px;">
          <a href="${url}" style="text-decoration:none;">
            <img src="${img}" width="512" alt="A wrapped bouquet of flowers" style="display:block;width:100%;max-width:512px;height:auto;border:0;border-radius:8px;">
          </a>
        </td></tr>
        <tr><td style="padding:18px 32px 0;text-align:center;font:400 16px/1.55 ${sans};color:#5c4d40;">
          ${name} picked these flowers by hand and wrote you a note.<br>Open it to watch your bouquet come together.
        </td></tr>
        <tr><td align="center" style="padding:26px 32px 36px;">
          <!-- button that works in Outlook too -->
          <table role="presentation" cellpadding="0" cellspacing="0"><tr>
            <td style="border-radius:999px;background:#8a5a3c;">
              <a href="${url}" style="display:inline-block;padding:15px 34px;font:600 16px ${sans};color:#ffffff;text-decoration:none;border-radius:999px;">Open your bouquet &rarr;</a>
            </td>
          </tr></table>
        </td></tr>
      </table>
      <p style="max-width:520px;margin:18px auto 0;font:400 12px/1.5 ${sans};color:#8a7a6a;text-align:center;">
        Sent with Bloom Box because ${name} entered your email address.<br>
        Button not working? <a href="${url}" style="color:#8a5a3c;word-break:break-all;">${url.length > 60 ? "Open your bouquet here" : url}</a>
      </p>
    </td></tr>
  </table>
</body>
</html>`;

  const text = `${from} sent you something special.

${from} picked flowers by hand and wrote you a note. Open your bouquet here:
${link}

Sent with Bloom Box because ${from} entered your email address.`;

  return { subject, html, text };
}

module.exports = { bouquetEmail };
