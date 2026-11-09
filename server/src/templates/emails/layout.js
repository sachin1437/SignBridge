export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Shared SignBridge email shell: ivory background, forest green headings, terracotta accent. */
export function layout({ title, bodyHtml, footer = 'You are receiving this email because of activity on your SignBridge account.' }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#E8E5DC;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#E8E5DC;padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#F8F5ED;border:1px solid #D8D6CC;border-radius:8px;">
<tr><td style="padding:28px 36px 0 36px;font-family:Manrope,Helvetica,Arial,sans-serif;font-size:24px;font-weight:800;letter-spacing:-0.3px;color:#172D29;">
SignBridge<span style="color:#C47B55;">.</span></td></tr>
<tr><td style="padding:20px 36px 8px 36px;font-family:Inter,Helvetica,Arial,sans-serif;color:#172D29;font-size:16px;line-height:1.65;">
${bodyHtml}</td></tr>
<tr><td style="padding:20px 36px 28px 36px;font-family:Inter,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:#69736B;border-top:1px solid #D8D6CC;">
${esc(footer)}<br>Communication Beyond Words.</td></tr>
</table></td></tr></table></body></html>`;
}

export const h1 = (t) =>
  `<h1 style="margin:0 0 14px 0;font-family:Manrope,Helvetica,Arial,sans-serif;font-size:26px;line-height:1.25;color:#172D29;">${esc(t)}</h1>`;

export const codeBlock = (code) =>
  `<p style="margin:22px 0;"><span style="display:inline-block;padding:14px 22px;background:#172D29;color:#F8F5ED;border-radius:6px;font-family:'Courier New',monospace;font-size:30px;letter-spacing:8px;">${esc(code)}</span></p>`;
