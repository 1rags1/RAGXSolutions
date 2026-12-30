// RAGX contact form: decides whether a request is real enough to email. The mailer is passed in so tests never send anything.
const { parseLead, leadEmail } = require('./lead');

const ALLOWED_ORIGIN = /^https:\/\/(www\.)?ragxsolutions\.com$/;

// Returns { status, body }.
async function handleContact({ method, origin, raw }, { live, send }) {
  if (method !== 'POST') return { status: 405, body: { error: 'Method not allowed' } };
  if (!live) return { status: 503, body: { error: 'This is a test copy, so the form is off.' } };
  if (!ALLOWED_ORIGIN.test(origin || '')) return { status: 403, body: { error: 'Please use the form on our site.' } };

  let lead, error;
  try { ({ lead, error } = parseLead(JSON.parse(raw || '{}'))); } catch (e) { return { status: 400, body: { error: 'Invalid request.' } }; }
  if (error) return { status: 400, body: { error } };

  try {
    await send((receiver, sender) => leadEmail(lead, receiver, sender));
    return { status: 200, body: { ok: true } };
  } catch (err) {
    console.error('Lead email failed:', err && err.message);
    return { status: 500, body: { error: 'Email delivery failed.' } };
  }
}

module.exports = { handleContact };
