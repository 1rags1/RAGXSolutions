// Embedded Stripe Checkout for RAGX plans.
// POST {plan, step}  -> creates a Checkout Session (ui_mode embedded_page), returns {clientSecret, publishableKey}
// GET  ?session_id=  -> returns {status, email} for the thank-you page
// Env (Netlify, never in the repo): STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, nothing else.
const { modeFromKey, sessionPlan, formEncode } = require('../../lib/stripe-checkout');

const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(body)
});

async function stripe(path, { method = 'GET', params } = {}) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: params ? formEncode(params).toString() : undefined
  });
  const data = await res.json();
  if (!res.ok) {
    const err = new Error((data.error && data.error.message) || `Stripe error ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// Return to the site the customer is on (live site or a deploy preview), never an arbitrary host.
function baseUrl(event) {
  const h = event.headers || {};
  const host = String(h['x-forwarded-host'] || h.host || '').toLowerCase();
  if (/^(www\.)?ragxsolutions\.com$/.test(host) || /^[a-z0-9-]+--tourmaline-dusk-b3c003\.netlify\.app$/.test(host) || host === 'tourmaline-dusk-b3c003.netlify.app') {
    return `https://${host}`;
  }
  if (/^localhost(:\d+)?$/.test(host)) return `http://${host}`;
  return 'https://ragxsolutions.com';
}

exports.handler = async (event) => {
  const keyMode = modeFromKey(process.env.STRIPE_SECRET_KEY);
  if (!keyMode || !process.env.STRIPE_PUBLISHABLE_KEY) return json(503, { error: 'Online payment is not set up yet. Please call or text us.' });

  if (event.httpMethod === 'GET') {
    const id = (event.queryStringParameters || {}).session_id || '';
    if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return json(400, { error: 'Invalid session.' });
    try {
      const s = await stripe(`checkout/sessions/${id}`);
      return json(200, { status: s.status, email: (s.customer_details && s.customer_details.email) || null });
    } catch (e) {
      return json(404, { error: 'Session not found.' });
    }
  }

  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch (e) {
    return json(400, { error: 'Invalid request.' });
  }
  const { plan, step } = body;
  const sp = sessionPlan(plan, step, keyMode);
  if (sp.error) return json(400, { error: sp.error });

  const params = {
    ui_mode: 'embedded_page',
    mode: sp.mode,
    line_items: sp.line_items,
    return_url: `${baseUrl(event)}/checkout-complete?session_id={CHECKOUT_SESSION_ID}`,
    billing_address_collection: 'auto',
    metadata: { plan, step }
  };
  if (sp.mode === 'payment') params.customer_creation = 'always';
  if (sp.mode === 'subscription') params.subscription_data = { metadata: { plan } };

  try {
    let s;
    try {
      s = await stripe('checkout/sessions', { method: 'POST', params });
    } catch (e) {
      // Accounts pinned to an older API version call embedded mode 'embedded'.
      if (!/ui_mode/.test(e.message)) throw e;
      s = await stripe('checkout/sessions', { method: 'POST', params: { ...params, ui_mode: 'embedded' } });
    }
    return json(200, { clientSecret: s.client_secret, publishableKey: process.env.STRIPE_PUBLISHABLE_KEY });
  } catch (e) {
    console.error('Checkout session failed:', e.message);
    return json(502, { error: 'Could not start checkout. Please try again or call us.' });
  }
};
