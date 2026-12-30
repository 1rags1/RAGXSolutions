// IR Junk quote form: decides whether a request is real enough to email. The mailer is passed in so tests never send anything.
const { parseJunkLead, junkLeadEmail } = require('./junk-lead');

const MIN_FILL_MS = 3000; // Nobody fills in the form in under 3 seconds.
const ALLOWED_ORIGIN = /^https:\/\/((junk|www)\.)?ragxsolutions\.com$|^https:\/\/deploy-preview-\d+--tourmaline-dusk-b3c003\.netlify\.app$/;

// Returns { status, body }.
async function handleJunkLead({ method, origin, raw }, { paused, send }) {
  if (method !== 'POST') return { status: 405, body: { error: 'Method not allowed' } };
  if (!ALLOWED_ORIGIN.test(origin || '')) return { status: 403, body: { error: 'Please use the form on our site.' } };
  if (paused) return { status: 503, body: { error: 'The form is paused. Please text us instead.' } };

  let body;
  try { body = JSON.parse(raw || '{}'); } catch (e) { return { status: 400, body: { error: 'Invalid request.' } }; }

  if (body && body.website) return { status: 200, body: { ok: true } }; // Hidden field: only bots fill it in.
  if (!body || !(Number(body.elapsed) >= MIN_FILL_MS)) return { status: 400, body: { error: 'Please try again in a moment.' } };

  const { lead, error, field } = parseJunkLead(body);
  if (error) return { status: 400, body: { error, field } };

  try {
    await send((receiver, sender) => junkLeadEmail(lead, receiver, sender));
    return { status: 200, body: { ok: true } };
  } catch (err) {
    console.error('Junk lead email failed:', err && err.message);
    return { status: 500, body: { error: 'Email delivery failed.' } };
  }
}

module.exports = { handleJunkLead };
