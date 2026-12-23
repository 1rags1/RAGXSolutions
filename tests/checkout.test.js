// Run: npm test
const test = require('node:test');
const assert = require('node:assert');
const { settings, sessionPlan, modeFromKey, formEncode, PRICES } = require('../lib/stripe-checkout');

const pausedOnSite = settings.paused;
settings.paused = false; // the tests below cover the payment flow itself

test('while paused, no payment can start and no page links to checkout', async () => {
  settings.paused = true;
  try {
    const { calls, handler } = withStripe(() => ({ ok: true, json: async () => ({ client_secret: 'x' }) }));
    const res = await handler(post('website', 'deposit'));
    assert.strictEqual(res.statusCode, 503);
    assert.strictEqual(calls.length, 0);
  } finally {
    settings.paused = false;
  }
  const fs = require('fs');
  const root = require('path').join(__dirname, '..');
  const linked = fs.readdirSync(root).filter((f) => f.endsWith('.html') && /href="\/checkout/.test(fs.readFileSync(`${root}/${f}`, 'utf8')));
  assert.strictEqual(linked.length > 0, !pausedOnSite, linked.join());
});

test('deposit is a one-time payment of half the build', () => {
  const sp = sessionPlan('growth', 'deposit', 'test');
  assert.strictEqual(sp.mode, 'payment');
  assert.deepStrictEqual(sp.line_items, [{ price: PRICES.test.buildHalf250, quantity: 1 }]);
});

test('launch is a subscription: monthly plus the second half', () => {
  const sp = sessionPlan('pro', 'launch', 'test');
  assert.strictEqual(sp.mode, 'subscription');
  assert.deepStrictEqual(sp.line_items.map((l) => l.price), [PRICES.test.proMonthly, PRICES.test.buildHalf125]);
  const web = sessionPlan('website', 'launch', 'test');
  assert.deepStrictEqual(web.line_items.map((l) => l.price), [PRICES.test.hostingMonthly, PRICES.test.buildHalf375]);
});

test('rejects unknown plans, steps and modes', () => {
  assert.ok(sessionPlan('toString', 'deposit', 'test').error);
  assert.ok(sessionPlan('starter', 'refund', 'test').error);
  assert.ok(sessionPlan('starter', 'deposit', null).error);
});

test('live prices cover the same keys as test and are live-account IDs', () => {
  assert.deepStrictEqual(Object.keys(PRICES.live).sort(), Object.keys(PRICES.test).sort());
  for (const id of Object.values(PRICES.live)) assert.match(id, /^price_\w+JU0kpf5HRt\w+$/);
  const sp = sessionPlan('starter', 'deposit', 'live');
  assert.deepStrictEqual(sp.line_items, [{ price: PRICES.live.buildHalf375, quantity: 1 }]);
});

test('key mode detection', () => {
  assert.strictEqual(modeFromKey('sk_test_x'), 'test');
  assert.strictEqual(modeFromKey('rk_live_x'), 'live');
  assert.strictEqual(modeFromKey('pk_test_x'), null);
  assert.strictEqual(modeFromKey(undefined), null);
});

test('form encoding matches Stripe nested params', () => {
  const s = formEncode({ line_items: [{ price: 'p1', quantity: 1 }], metadata: { plan: 'pro' } }).toString();
  assert.strictEqual(decodeURIComponent(s), 'line_items[0][price]=p1&line_items[0][quantity]=1&metadata[plan]=pro');
});

test('function creates an embedded session and never leaks the secret key', async () => {
  process.env.STRIPE_SECRET_KEY = 'sk_test_dummy';
  process.env.STRIPE_PUBLISHABLE_KEY = 'pk_test_dummy';
  const calls = [];
  global.fetch = async (url, opts) => {
    calls.push({ url, opts });
    return { ok: true, json: async () => ({ client_secret: 'cs_test_abc_secret_xyz' }) };
  };
  const { handler } = require('../netlify/functions/checkout');
  const res = await handler({ httpMethod: 'POST', headers: { host: 'deploy-preview-5--tourmaline-dusk-b3c003.netlify.app' }, body: JSON.stringify({ plan: 'starter', step: 'launch' }) });
  assert.strictEqual(res.statusCode, 200);
  const out = JSON.parse(res.body);
  assert.strictEqual(out.clientSecret, 'cs_test_abc_secret_xyz');
  assert.strictEqual(out.publishableKey, 'pk_test_dummy');
  assert.ok(!res.body.includes('sk_test'));
  const sent = new URLSearchParams(calls[0].opts.body);
  assert.strictEqual(sent.get('ui_mode'), 'embedded_page');
  assert.strictEqual(sent.get('mode'), 'subscription');
  assert.strictEqual(sent.get('return_url'), 'https://deploy-preview-5--tourmaline-dusk-b3c003.netlify.app/checkout-complete?session_id={CHECKOUT_SESSION_ID}');

  const bad = await handler({ httpMethod: 'POST', headers: {}, body: JSON.stringify({ plan: 'nope', step: 'deposit' }) });
  assert.strictEqual(bad.statusCode, 400);
  const badId = await handler({ httpMethod: 'GET', queryStringParameters: { session_id: '../x' } });
  assert.strictEqual(badId.statusCode, 400);
});

test('function says checkout is not set up when keys are missing', async () => {
  delete process.env.STRIPE_SECRET_KEY;
  const { handler } = require('../netlify/functions/checkout');
  const res = await handler({ httpMethod: 'POST', headers: {}, body: '{}' });
  assert.strictEqual(res.statusCode, 503);
});

const withStripe = (reply) => {
  process.env.STRIPE_SECRET_KEY = 'sk_test_dummy';
  process.env.STRIPE_PUBLISHABLE_KEY = 'pk_test_dummy';
  const calls = [];
  global.fetch = async (url, opts) => { calls.push({ url, opts }); return reply(calls.length, opts); };
  return { calls, handler: require('../netlify/functions/checkout').handler };
};
const post = (plan, step) => ({ httpMethod: 'POST', headers: {}, body: JSON.stringify({ plan, step }) });

test('checkout asks for phone and business name and links the terms', async () => {
  const { calls, handler } = withStripe(() => ({ ok: true, json: async () => ({ client_secret: 'x' }) }));
  await handler(post('growth', 'deposit'));
  const sent = new URLSearchParams(calls[0].opts.body);
  assert.strictEqual(sent.get('phone_number_collection[enabled]'), 'true');
  assert.strictEqual(sent.get('allowed_payment_method_types[0]'), 'card');
  assert.strictEqual(sent.get('adaptive_pricing[enabled]'), 'false');
  assert.strictEqual(sent.get('custom_fields[0][key]'), 'business');
  assert.match(sent.get('custom_text[submit][message]'), /ragxsolutions\.com\/terms/);
  assert.strictEqual(sent.get('payment_intent_data[metadata][plan]'), 'growth');
});

test('a rejected optional field does not block payment', async () => {
  const { calls, handler } = withStripe((n) => n === 1
    ? { ok: false, status: 400, json: async () => ({ error: { message: 'Invalid custom_fields' } }) }
    : { ok: true, json: async () => ({ client_secret: 'x' }) });
  const res = await handler(post('starter', 'deposit'));
  assert.strictEqual(res.statusCode, 200);
  const sent = new URLSearchParams(calls[1].opts.body);
  assert.strictEqual(sent.get('custom_fields[0][key]'), null);
  assert.ok(sent.get('line_items[0][price]'));
});

test('only the rejected field is dropped when Stripe names it', async () => {
  const { calls, handler } = withStripe((n) => n === 1
    ? { ok: false, status: 400, json: async () => ({ error: { message: 'Received unknown parameter', param: 'allowed_payment_method_types[0]' } }) }
    : { ok: true, json: async () => ({ client_secret: 'x' }) });
  const res = await handler(post('starter', 'launch'));
  assert.strictEqual(res.statusCode, 200);
  const sent = new URLSearchParams(calls[1].opts.body);
  assert.strictEqual(sent.get('allowed_payment_method_types[0]'), null);
  assert.strictEqual(sent.get('custom_fields[0][key]'), 'business');
});

test('status reports a bank payment that has not cleared as unpaid', async () => {
  const { handler } = withStripe(() => ({ ok: true, json: async () => ({ status: 'complete', payment_status: 'unpaid', metadata: { plan: 'pro', step: 'deposit' } }) }));
  const res = await handler({ httpMethod: 'GET', queryStringParameters: { session_id: 'cs_test_abc' } });
  assert.deepStrictEqual(JSON.parse(res.body), { status: 'complete', paid: false, email: null, plan: 'pro', step: 'deposit' });
});

test('prices shown on the site match the amounts in the Stripe price map', () => {
  const fs = require('fs');
  const path = require('path');
  const shown = JSON.parse(/id="co-data">([^<]+)</.exec(fs.readFileSync(path.join(__dirname, '../checkout.html'), 'utf8'))[1]);
  const src = fs.readFileSync(path.join(__dirname, '../lib/stripe-checkout.js'), 'utf8');
  const amount = (key) => Number(new RegExp(key + ": 'price_\\w+',? // \\$(\\d+)").exec(src)[1]);
  const { PLANS } = require('../lib/stripe-checkout');
  for (const [id, p] of Object.entries(PLANS)) {
    assert.strictEqual(shown[id].setup / 2, amount(p.half), id);
    assert.strictEqual(shown[id].monthly, amount(p.monthly), id);
  }
});
