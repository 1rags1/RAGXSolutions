// Run: npm test
const test = require('node:test');
const assert = require('node:assert');

process.env.TWILIO_AUTH_TOKEN = '12345';
process.env.TWILIO_ACCOUNT_SID = 'ACtest';
process.env.TWILIO_NUMBER = '+14695550100';
process.env.FORWARD_TO = '+14695559999';
process.env.PUBLIC_BASE_URL = 'https://ragxsolutions.com';
delete process.env.SMTP_USER;

const tw = require('../lib/twilio');

const calls = [];
global.fetch = async (url, opts = {}) => {
  calls.push({ url, opts });
  return { ok: true, json: async () => ({ messages: [] }) };
};

function signedEvent(path, params) {
  const rawUrl = `https://ragxsolutions.com/.netlify/functions/${path}`;
  return {
    rawUrl,
    headers: { 'X-Twilio-Signature': tw.expectedSignature('12345', rawUrl, params) },
    body: new URLSearchParams(params).toString(),
    isBase64Encoded: false
  };
}

test('signature: URL + sorted params, HMAC-SHA1, base64 (vector computed independently in Python)', () => {
  const sig = tw.expectedSignature('12345', 'https://example.com/myapp.php?foo=1&bar=2', {
    CallSid: 'CA1234567890ABCDE', Caller: '+12349013030', Digits: '1234', From: '+12349013030', To: '+18005551212'
  });
  assert.strictEqual(sig, 'vNe7KK2kJwCsxc9K3OLkkKB3qqI=');
});

test('rejects unsigned requests', async () => {
  const voice = require('../netlify/functions/voice');
  const res = await voice.handler({ rawUrl: 'https://ragxsolutions.com/.netlify/functions/voice', headers: {}, body: 'From=%2B1' });
  assert.strictEqual(res.statusCode, 403);
});

test('incoming call forwards to owner cell', async () => {
  const voice = require('../netlify/functions/voice');
  const res = await voice.handler(signedEvent('voice', { From: '+12145550123', To: '+14695550100' }));
  assert.match(res.body, /<Dial [^>]*timeout="20"/);
  assert.match(res.body, /<Number>\+14695559999<\/Number>/);
  assert.match(res.body, /voice-status/);
});

test('answered call just hangs up', async () => {
  const vs = require('../netlify/functions/voice-status');
  const res = await vs.handler(signedEvent('voice-status', { From: '+12145550123', DialCallStatus: 'completed' }));
  assert.match(res.body, /<Hangup\/>/);
});

test('missed call with texting off: voicemail, no SMS', async () => {
  delete process.env.SMS_ENABLED;
  calls.length = 0;
  const vs = require('../netlify/functions/voice-status');
  const res = await vs.handler(signedEvent('voice-status', { From: '+12145550123', DialCallStatus: 'no-answer' }));
  assert.match(res.body, /<Record /);
  assert.strictEqual(calls.filter((c) => c.opts.method === 'POST').length, 0);
});

test('missed call with texting on: one text-back plus owner alert', async () => {
  process.env.SMS_ENABLED = 'true';
  calls.length = 0;
  const vs = require('../netlify/functions/voice-status');
  await vs.handler(signedEvent('voice-status', { From: '+12145550123', DialCallStatus: 'busy' }));
  const posts = calls.filter((c) => c.opts.method === 'POST').map((c) => new URLSearchParams(c.opts.body));
  assert.deepStrictEqual(posts.map((p) => p.get('To')).sort(), ['+12145550123', '+14695559999']);
  assert.ok(posts.find((p) => p.get('To') === '+12145550123').get('Body').includes('Reply STOP'));
});

test('no second text-back within 12 hours', async () => {
  process.env.SMS_ENABLED = 'true';
  calls.length = 0;
  global.fetch = async (url, opts = {}) => {
    calls.push({ url, opts });
    return { ok: true, json: async () => ({ messages: [{ date_created: new Date().toUTCString() }] }) };
  };
  const vs = require('../netlify/functions/voice-status');
  await vs.handler(signedEvent('voice-status', { From: '+12145550123', DialCallStatus: 'no-answer' }));
  const posts = calls.filter((c) => c.opts.method === 'POST').map((c) => new URLSearchParams(c.opts.body).get('To'));
  assert.deepStrictEqual(posts, ['+14695559999']);
});

test('owner reply with a number sends from the business line', async () => {
  process.env.SMS_ENABLED = 'true';
  calls.length = 0;
  global.fetch = async (url, opts = {}) => { calls.push({ url, opts }); return { ok: true, json: async () => ({}) }; };
  const sms = require('../netlify/functions/sms');
  const res = await sms.handler(signedEvent('sms', { From: '+14695559999', Body: '+12145550123 Can do Thursday at 10' }));
  const post = new URLSearchParams(calls[0].opts.body);
  assert.strictEqual(post.get('To'), '+12145550123');
  assert.strictEqual(post.get('From'), '+14695550100');
  assert.match(res.body, /Sent to \(214\) 555-0123/);
});
