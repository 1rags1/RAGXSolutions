const nodemailer = require('nodemailer');
const { parseLead, leadEmail } = require('../../lib/lead');

const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body)
});

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch (e) {
    return json(400, { error: 'Invalid request.' });
  }

  const { lead, error } = parseLead(body);
  if (error) return json(400, { error });

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });
    const receiver = process.env.CONTACT_RECEIVER || process.env.SMTP_USER;
    await transporter.sendMail(leadEmail(lead, receiver, process.env.SMTP_USER));
    return json(200, { ok: true });
  } catch (err) {
    console.error('Lead email failed:', err && err.message);
    return json(500, { error: 'Email delivery failed.' });
  }
};
