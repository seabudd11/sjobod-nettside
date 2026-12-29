// Sender e-post via Gmail med et app-passord (ikke det vanlige passordet).
// Miljøvariabler hos Netlify: GMAIL_USER og GMAIL_APP_PASSWORD.
import nodemailer from 'nodemailer';

let transport;
function getTransport() {
  if (!transport) {
    transport = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user: process.env.GMAIL_USER, pass: (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '') }
    });
  }
  return transport;
}

export function emailConfigured() {
  return !!(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

export async function sendMail({ to, replyTo, subject, text, html, fromName }) {
  return getTransport().sendMail({
    from: { name: fromName, address: process.env.GMAIL_USER },
    to,
    replyTo,
    subject,
    text,
    html
  });
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Enkel, ryddig e-post som ser lik ut i Gmail, Outlook og på mobil.
export function layout({ title, intro, rows, lines, totalLabel, total, outro }) {
  const rowHtml = (rows || []).map(([k, v]) =>
    `<tr><td style="padding:4px 12px 4px 0;color:#5A6266;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:4px 0;white-space:pre-line">${esc(v)}</td></tr>`).join('');
  const lineHtml = (lines || []).map(([l, a]) =>
    `<tr><td style="padding:6px 12px 6px 0;border-bottom:1px solid #E1E4E2">${esc(l)}</td><td style="padding:6px 0;border-bottom:1px solid #E1E4E2;text-align:right;white-space:nowrap">${esc(a)}</td></tr>`).join('');
  const html = `<!doctype html><html><body style="margin:0;background:#F2F3F1;font-family:Arial,Helvetica,sans-serif;color:#15191B">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
<div style="background:#FFFFFF;border:1px solid #D5D8D6;padding:24px 20px">
<h1 style="margin:0 0 12px;font-size:22px;font-weight:normal">${esc(title)}</h1>
${intro ? `<p style="margin:0 0 16px;font-size:15px;line-height:1.6">${esc(intro)}</p>` : ''}
${rowHtml ? `<table style="border-collapse:collapse;font-size:14px;margin:0 0 16px">${rowHtml}</table>` : ''}
${lineHtml ? `<table style="border-collapse:collapse;width:100%;font-size:15px">${lineHtml}<tr><td style="padding:10px 12px 0 0;font-weight:bold">${esc(totalLabel)}</td><td style="padding:10px 0 0;font-weight:bold;text-align:right;white-space:nowrap">${esc(total)}</td></tr></table>` : ''}
${outro ? `<p style="margin:16px 0 0;font-size:14px;line-height:1.6;color:#4A5256;white-space:pre-line">${esc(outro)}</p>` : ''}
</div></div></body></html>`;
  const text = [
    title, '', intro || '',
    ...(rows || []).map(([k, v]) => `${k}: ${v}`), '',
    ...(lines || []).map(([l, a]) => `${l}: ${a}`),
    lines && lines.length ? `${totalLabel}: ${total}` : '', '',
    outro || ''
  ].join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return { html, text };
}
