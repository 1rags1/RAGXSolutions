// IR Junk photo-quote form. Emails the request to JUNK_RECEIVER (comma-separate for more than one person),
// or to the RAGX contact inbox if that isn't set.
const nodemailer = require('nodemailer');
const { parseJunkLead, junkLeadEmail } = require('../../lib/junk-lead');

// The owner paused the form on 2026-12-29 while the site is under maintenance. False turns it back on.
const PAUSED = true;

const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body)
});

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });

  let body;
  try {
    const raw = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString('utf8') : event.body;
    body = JSON.parse(raw || '{}');
  } catch (e) {
    return json(400, { error: 'Invalid request.' });
  }

  if (body && body.website) return json(200, { ok: true }); // Hidden field: only bots fill it in.

  const { lead, error, field } = parseJunkLead(body);
  if (error) return json(400, { error, field });

  if (PAUSED) return json(503, { error: 'The form is paused. Please text us instead.' });

  try {
    const user = process.env.SMTP_USER;
    const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user, pass: process.env.SMTP_PASS } });
    await transporter.sendMail(junkLeadEmail(lead, process.env.JUNK_RECEIVER || process.env.CONTACT_RECEIVER || user, user));
    return json(200, { ok: true });
  } catch (err) {
    console.error('Junk lead email failed:', err && err.message);
    return json(500, { error: 'Email delivery failed.' });
  }
};
