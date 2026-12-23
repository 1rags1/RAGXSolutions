// On-site (embedded) Stripe Checkout: which prices make up each plan's deposit and launch payment.
// Price IDs are not secret. Test IDs come from the RagxSolutions sandbox; live IDs from the live account
// (Stripe's sandbox-to-live copy gives the same product IDs but new price IDs).
// Keys never go in this file: STRIPE_SECRET_KEY and STRIPE_PUBLISHABLE_KEY live in Netlify env vars.

// The one switch for taking payments on the site. While paused, the site hides its pay buttons and
// /api/checkout refuses to start new payments. Paused Dec 23, 2026 until the Texas sales tax permit arrives;
// add sales tax to checkout before setting this to false, then run `npm run build`.
const settings = { paused: true };

const PRICES = {
  test: {
    starterMonthly: 'price_1UnjvQJg7O5ZPbXSTG9kjYKt', // $119/mo
    growthMonthly: 'price_1UnjviJg7O5ZPbXSGy8gJ0TH', // $209/mo
    proMonthly: 'price_1UnjvsJg7O5ZPbXSeTwEkAvv', // $479/mo
    hostingMonthly: 'price_1Unjw2Jg7O5ZPbXSQQ808OIq', // $49/mo
    buildHalf375: 'price_1UnjwBJg7O5ZPbXSfuK0fg5s', // $375 (half of $750)
    buildHalf250: 'price_1UnjwLJg7O5ZPbXSL0KOeMsR', // $250 (half of $500)
    buildHalf125: 'price_1UnjwTJg7O5ZPbXSsg7XPol3' // $125 (half of $250)
  },
  // Live RagxSolutions account (activated Dec 19, 2026; copied from the sandbox).
  live: {
    starterMonthly: 'price_1UoTzEJU0kpf5HRtmxLcjCcP', // $119/mo
    growthMonthly: 'price_1UoTzEJU0kpf5HRt5qefw5TL', // $209/mo
    proMonthly: 'price_1UoTzDJU0kpf5HRtNbJ6Y0uH', // $479/mo
    hostingMonthly: 'price_1UoTzDJU0kpf5HRtjjCS8VIj', // $49/mo
    buildHalf375: 'price_1UoTzDJU0kpf5HRtQCINtGCV', // $375 (half of $750)
    buildHalf250: 'price_1UoTzDJU0kpf5HRtCLJvoAHb', // $250 (half of $500)
    buildHalf125: 'price_1UoTzDJU0kpf5HRtoARMjhzP' // $125 (half of $250)
  }
};

// Each plan: the build half (paid twice: deposit, then at launch) and the monthly that starts at launch.
const PLANS = {
  starter: { name: 'Starter', half: 'buildHalf375', monthly: 'starterMonthly' },
  growth: { name: 'Growth', half: 'buildHalf250', monthly: 'growthMonthly' },
  pro: { name: 'Pro', half: 'buildHalf125', monthly: 'proMonthly' },
  website: { name: 'Website only', half: 'buildHalf375', monthly: 'hostingMonthly' }
};

const STEPS = ['deposit', 'launch'];

function modeFromKey(key) {
  if (!key) return null;
  if (/^(sk|rk)_test_/.test(key)) return 'test';
  if (/^(sk|rk)_live_/.test(key)) return 'live';
  return null;
}

// Returns { mode, name, line_items } for Checkout, or { error }.
function sessionPlan(plan, step, keyMode) {
  const p = Object.prototype.hasOwnProperty.call(PLANS, plan) ? PLANS[plan] : null;
  if (!p) return { error: 'Unknown plan.' };
  if (!STEPS.includes(step)) return { error: 'Unknown payment step.' };
  const ids = PRICES[keyMode];
  if (!ids) return { error: 'Checkout is not set up yet.' };
  if (step === 'deposit') {
    return { mode: 'payment', name: p.name, line_items: [{ price: ids[p.half], quantity: 1 }] };
  }
  // Launch: second half of the build plus the first month, then monthly billing.
  return {
    mode: 'subscription',
    name: p.name,
    line_items: [
      { price: ids[p.monthly], quantity: 1 },
      { price: ids[p.half], quantity: 1 }
    ]
  };
}

// Flattens nested params into Stripe's form encoding: line_items[0][price]=...
function formEncode(obj, prefix, out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') formEncode(v, key, out);
    else out.append(key, String(v));
  }
  return out;
}

module.exports = { settings, PRICES, PLANS, STEPS, modeFromKey, sessionPlan, formEncode };
