const test = require('node:test');
const assert = require('node:assert');
const { parseJunkLead, junkLeadEmail, LIMITS } = require('../lib/junk-lead');

const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(20)]).toString('base64');
const good = { name: 'Sam Lee', phone: '(469) 555-0100', zip: '75070', city: 'McKinney', items: 'Old couch', stairs: 'No stairs', carry: 'Right by the truck', date: '2027-01-05', contact: 'text', photos: [JPEG] };

test('a complete request parses and normalizes the phone', () => {
  const { lead, error } = parseJunkLead(good);
  assert.equal(error, undefined);
  assert.equal(lead.phone, '(469) 555-0100');
  assert.equal(parseJunkLead({ ...good, phone: '1-469-555-0100' }).lead.phone, '(469) 555-0100');
  assert.equal(lead.photos.length, 1);
});

test('photos are optional', () => {
  assert.equal(parseJunkLead({ ...good, photos: undefined }).error, undefined);
});

test('missing or bad required fields name the field to fix', () => {
  assert.equal(parseJunkLead({ ...good, name: ' ' }).field, 'name');
  assert.equal(parseJunkLead({ ...good, phone: '555' }).field, 'phone');
  assert.equal(parseJunkLead({ ...good, zip: '7507' }).field, 'zip');
  assert.equal(parseJunkLead({ ...good, items: '' }).field, 'items');
  assert.equal(parseJunkLead(null).field, 'name');
});

test('rejects non-images, too many photos and oversized uploads', () => {
  assert.equal(parseJunkLead({ ...good, photos: [Buffer.from('<script>').toString('base64')] }).field, 'photos');
  assert.equal(parseJunkLead({ ...good, photos: [{ evil: true }] }).field, 'photos');
  assert.equal(parseJunkLead({ ...good, photos: Array(LIMITS.photos + 1).fill(JPEG) }).field, 'photos');
  const big = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(LIMITS.totalBytes)]).toString('base64');
  assert.equal(parseJunkLead({ ...good, photos: [big] }).field, 'photos');
});

test('an unknown choice or malformed date is dropped, not trusted', () => {
  const { lead } = parseJunkLead({ ...good, contact: 'fax', date: 'soon' });
  assert.equal(lead.contact, 'call');
  assert.equal(lead.date, '');
});

test('email carries every answer, the photos, and no line breaks in the subject', () => {
  const { lead } = parseJunkLead({ ...good, name: 'Sam\r\nBcc: x@y.z' });
  const mail = junkLeadEmail(lead, 'to@example.com', 'from@example.com');
  assert.ok(!/[\r\n]/.test(mail.subject));
  for (const s of ['(469) 555-0100', '75070', 'McKinney', 'Old couch', 'No stairs', 'Right by the truck', '2027-01-05', 'text']) assert.ok(mail.text.includes(s), s);
  assert.equal(mail.attachments[0].filename, 'junk-1.jpg');
  assert.ok(Buffer.isBuffer(mail.attachments[0].content));
});

test('a request with a link carries a warning', () => {
  const text = (items) => junkLeadEmail(parseJunkLead({ ...good, items }).lead, 'to@example.com', 'from@example.com').text;
  assert.ok(text('see https://x.example').includes('WATCH OUT'));
  assert.ok(!text('Old couch').includes('WATCH OUT'));
});

const { handleJunkLead } = require('../lib/junk-handler');
async function post(body, over = {}, paused = false, live = true) {
  let sent = 0;
  const req = { method: 'POST', origin: 'https://junk.ragxsolutions.com', raw: JSON.stringify(body), ...over };
  const res = await handleJunkLead(req, { live, paused, send: async (build) => { build('to@example.com', 'from@example.com'); sent += 1; } });
  return [res.status, sent];
}
const real = { ...good, elapsed: 20000 };

test('a real request sends exactly one email', async () => {
  assert.deepEqual(await post(real), [200, 1]);
  assert.deepEqual(await post(real, {}, false, false), [503, 0]); // test copies of the site never send email
});

test('bots, other sites, bad input and wrong methods never send email', async () => {
  assert.deepEqual(await post(real, { method: 'GET' }), [405, 0]);
  assert.deepEqual(await post(real, { raw: 'nope' }), [400, 0]);
  assert.deepEqual(await post(real, { raw: 'null' }), [400, 0]);
  assert.deepEqual(await post({ ...real, website: 'spam.example' }), [200, 0]);
  assert.deepEqual(await post({ ...real, elapsed: 200 }), [400, 0]);
  assert.deepEqual(await post(good), [400, 0]);
  for (const origin of [null, '', 'https://deploy-preview-16--tourmaline-dusk-b3c003.netlify.app', 'https://evil.example', 'https://junk.ragxsolutions.com.evil.example', 'http://junk.ragxsolutions.com']) assert.deepEqual(await post(real, { origin }), [403, 0]);
});

test('while the site is under maintenance, a complete request is refused and no email goes out', async () => {
  assert.deepEqual(await post(real, {}, true), [503, 0]);
});

test('strange input is refused without crashing or emailing', async () => {
  const bad = { toString: 1, valueOf: 1 };
  for (const body of [null, 5, 'x', [], bad, { ...real, name: bad }, { ...real, items: bad }, { ...real, photos: [bad] }, { ...real, photos: ['PHN2Zz4='] }, { ...real, elapsed: bad }]) {
    assert.deepEqual(await post(body), [400, 0], JSON.stringify(body));
  }
});
