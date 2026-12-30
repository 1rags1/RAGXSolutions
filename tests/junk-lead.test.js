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

test('the honeypot and wrong methods never send email', async () => {
  const { handler } = require('../netlify/functions/junk-lead');
  assert.equal((await handler({ httpMethod: 'GET' })).statusCode, 405);
  assert.equal((await handler({ httpMethod: 'POST', body: 'nope' })).statusCode, 400);
  const res = await handler({ httpMethod: 'POST', body: JSON.stringify({ ...good, website: 'spam.example' }) });
  assert.equal(res.statusCode, 200);
});

test('while the site is under maintenance, a complete request is refused and no email goes out', async () => {
  const { handler } = require('../netlify/functions/junk-lead');
  assert.equal((await handler({ httpMethod: 'POST', body: JSON.stringify(good) })).statusCode, 503);
});
