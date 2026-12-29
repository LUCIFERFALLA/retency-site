// Emails each "3 free ad ideas" lead from the site's Gmail to the team.
// Needs two Vercel environment variables: GMAIL_USER and GMAIL_APP_PASSWORD
// (a Gmail app password, never the account password). Optional: LEAD_TO,
// a comma-separated list of addresses; defaults to GMAIL_USER.
// The form still saves every lead to Airtable first, so a mail failure
// never loses a lead.
import nodemailer from 'nodemailer';

const ALLOWED = /^https:\/\/(www\.)?retency\.in$|^https:\/\/[a-z0-9-]+\.vercel\.app$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const clean = (v, max = 300) => String(v ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const origin = req.headers.origin || '';
  if (origin && !ALLOWED.test(origin)) return res.status(403).json({ ok: false });

  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return res.status(503).json({ ok: false, error: 'mail not set up' });

  let d = req.body;
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch { d = {}; } }
  d = d || {};
  if (d.website) return res.status(200).json({ ok: true }); // honeypot: pretend success

  const f = {
    name: clean(d.name, 120), email: clean(d.email, 160), whatsapp: clean(d.whatsapp, 40),
    link: clean(d.link), best_ad: clean(d.best_ad), spend: clean(d.spend, 60),
    sells: clean(d.sells, 40), currency: clean(d.currency, 8), page: clean(d.page, 200),
  };
  if (!f.name || !EMAIL.test(f.email)) return res.status(400).json({ ok: false, error: 'name and email needed' });

  const text = [
    'New request for 3 free ad ideas', '',
    'Name: ' + f.name,
    'Email: ' + f.email,
    'WhatsApp: ' + (f.whatsapp || 'not given'),
    'Product or website: ' + (f.link || 'not given'),
    'Best current ad: ' + (f.best_ad || 'not given'),
    'Monthly ad spend: ' + (f.spend || 'not given') + (f.currency ? ' (' + f.currency + ')' : ''),
    'Sells: ' + (f.sells || 'not given'),
    'Page: ' + (f.page || '/'),
    '', 'Reply to this email to answer the lead directly. The lead is also saved in Airtable.',
  ].join('\n');

  const transport = process.env.MAIL_DRY_RUN === '1'
    ? nodemailer.createTransport({ jsonTransport: true })
    : nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });

  try {
    const info = await transport.sendMail({
      from: `"Retency website" <${user}>`,
      to: process.env.LEAD_TO || user,
      replyTo: `"${f.name.replace(/"/g, '')}" <${f.email}>`,
      subject: `New lead: ${f.name}${f.sells ? ' · ' + f.sells : ''}${f.spend ? ' · ' + f.spend : ''}`,
      text,
    });
    if (process.env.MAIL_DRY_RUN === '1') return res.status(200).json({ ok: true, dry: JSON.parse(info.message) });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('mail failed', err && err.message);
    return res.status(502).json({ ok: false, error: 'mail failed' });
  }
}
