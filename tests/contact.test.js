const test = require('node:test');
const assert = require('node:assert/strict');
const nodemailer = require('nodemailer');
const { handleContact } = require('../lib/contact-handler');

const real = { name: 'Pat', phone: '(469) 555-0100', need: 'Website', message: 'Hi' };

async function post(body, over = {}, live = true) {
  const mails = [];
  const req = { method: 'POST', origin: 'https://ragxsolutions.com', raw: JSON.stringify(body), ...over };
  const res = await handleContact(req, { live, send: async (build) => { mails.push(build('to@example.com', 'from@example.com')); } });
  return { status: res.status, mails };
}

test('a real contact request is emailed', async () => {
  for (const origin of ['https://ragxsolutions.com', 'https://www.ragxsolutions.com']) {
    const { status, mails } = await post(real, { origin });
    assert.equal(status, 200);
    assert.equal(mails[0].to, 'to@example.com');
  }
});

test('requests from other sites and test copies are refused', async () => {
  for (const origin of [null, '', 'https://evil.example', 'https://ragxsolutions.com.evil.example', 'http://ragxsolutions.com']) {
    const { status, mails } = await post(real, { origin });
    assert.deepEqual([status, mails.length], [403, 0]);
  }
  const { status, mails } = await post(real, {}, false);
  assert.deepEqual([status, mails.length], [503, 0]);
  assert.equal((await post(real, { method: 'GET' })).status, 405);
});

test('strange input is refused without crashing', async () => {
  const bad = { toString: 1, valueOf: 1 };
  for (const body of [null, 5, [], bad, { ...real, name: bad }, { ...real, message: bad }, { ...real, email: 'a@b.co,c@d.co' }]) {
    const { status, mails } = await post(body);
    assert.deepEqual([status, mails.length], [400, 0], JSON.stringify(body));
  }
  assert.equal((await post(real, { raw: '{oops' })).status, 400);
});

test('nobody can add email headers or fake lines', async () => {
  const { mails } = await post({ ...real, name: 'Pat\r\nBcc: victim@example.com', business: 'A\nPhone: 000' });
  const out = await nodemailer.createTransport({ streamTransport: true, buffer: true }).sendMail(mails[0]);
  assert.ok(!/^Bcc:/im.test(out.message.toString()));
  assert.deepEqual(out.envelope.to, ['to@example.com']);
  assert.equal(mails[0].text.split('\n').filter((l) => l.startsWith('Phone:')).length, 1);
});
