// Embedded Stripe Checkout for RAGX plans.
// POST {plan, step}  -> creates a Checkout Session (ui_mode embedded_page), returns {clientSecret, publishableKey}
// GET  ?session_id=  -> returns {status, paid, email, plan, step} for the thank-you page
// Env (Netlify, never in the repo): STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, nothing else.
const { settings, modeFromKey, sessionPlan, formEncode } = require('../../lib/stripe-checkout');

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
    err.param = (data.error && data.error.param) || '';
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

const submitText = (step) => {
  const terms = '[terms and refund policy](https://ragxsolutions.com/terms)';
  return step === 'deposit'
    ? `This deposit is refunded in full if design work has not started. By paying you agree to our ${terms}.`
    : `Monthly plans have a 3-month minimum, then cancel any time with 30 days' notice. By paying you agree to our ${terms}.`;
};

// A rejected optional field must never stop someone from paying, so on a bad-request error
// drop just the field Stripe names (or all extras if it names none of them) and try again.
async function createSession(params, extras) {
  const create = async (p) => {
    try {
      return await stripe('checkout/sessions', { method: 'POST', params: p });
    } catch (e) {
      // Accounts pinned to an older API version call embedded mode 'embedded'.
      if (!/ui_mode/.test(e.message)) throw e;
      return stripe('checkout/sessions', { method: 'POST', params: { ...p, ui_mode: 'embedded' } });
    }
  };
  let left = { ...extras };
  for (;;) {
    try {
      return await create({ ...params, ...left });
    } catch (e) {
      if (e.status !== 400 || !Object.keys(left).length) throw e;
      const field = e.param.split('[')[0];
      console.error(`Checkout field rejected (${field || 'unnamed'}), retrying without it:`, e.message);
      if (field in left) delete left[field];
      else left = {};
    }
  }
}

exports.handler = async (event) => {
  const keyMode = modeFromKey(process.env.STRIPE_SECRET_KEY);
  if (!keyMode || !process.env.STRIPE_PUBLISHABLE_KEY) return json(503, { error: 'Online payment is not available right now.' });

  if (event.httpMethod === 'GET') {
    const id = (event.queryStringParameters || {}).session_id || '';
    if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return json(400, { error: 'Invalid session.' });
    try {
      const s = await stripe(`checkout/sessions/${id}`);
      const md = s.metadata || {};
      return json(200, {
        status: s.status,
        paid: s.payment_status !== 'unpaid', // bank debits complete checkout before the money clears
        email: (s.customer_details && s.customer_details.email) || null,
        plan: md.plan || null,
        step: md.step || null
      });
    } catch (e) {
      return json(404, { error: 'Session not found.' });
    }
  }

  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  if (settings.paused) return json(503, { error: 'Online payment is not open yet. Please book a call.' });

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
  // Who paid and how to reach them, plus the terms next to the Pay button.
  const extras = {
    // Replaces payment_method_types, which Stripe removed in Sept 2026.
    allowed_payment_method_types: ['card'], // includes Apple Pay and Google Pay; hides crypto, Klarna and slow bank debits
    adaptive_pricing: { enabled: false }, // always show US dollars
    phone_number_collection: { enabled: true },
    custom_fields: [{ key: 'business', label: { type: 'custom', custom: 'Business name' }, type: 'text' }],
    custom_text: { submit: { message: submitText(step) } }
  };
  if (sp.mode === 'payment') {
    params.customer_creation = 'always';
    params.payment_intent_data = { description: `${sp.name}: website deposit (first 50%)`, metadata: { plan, step } };
  }
  if (sp.mode === 'subscription') params.subscription_data = { metadata: { plan } };

  try {
    const s = await createSession(params, extras);
    return json(200, { clientSecret: s.client_secret, publishableKey: process.env.STRIPE_PUBLISHABLE_KEY });
  } catch (e) {
    console.error('Checkout session failed:', e.message);
    return json(502, { error: 'Could not start checkout.' });
  }
};
