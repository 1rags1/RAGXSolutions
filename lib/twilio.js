// Small Twilio helpers for Netlify functions. No SDK: signature check and REST calls by hand.
const crypto = require('crypto');
const nodemailer = require('nodemailer');

const env = (k, d = '') => process.env[k] || d;
const enabled = (k) => String(process.env[k] || '').toLowerCase() === 'true';

function parseForm(event) {
  const raw = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString('utf8') : event.body || '';
  return Object.fromEntries(new URLSearchParams(raw));
}

// https://www.twilio.com/docs/usage/webhooks/webhooks-security
function expectedSignature(authToken, url, params) {
  const data = Object.keys(params).sort().reduce((s, k) => s + k + params[k], url);
  return crypto.createHmac('sha1', authToken).update(Buffer.from(data, 'utf8')).digest('base64');
}

function validRequest(event, params) {
  const token = env('TWILIO_AUTH_TOKEN');
  if (!token) return false;
  const headers = Object.fromEntries(Object.entries(event.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
  const given = headers['x-twilio-signature'] || '';
  const url = event.rawUrl || '';
  const want = expectedSignature(token, url, params);
  const a = Buffer.from(given);
  const b = Buffer.from(want);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const xmlEsc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
const twiml = (inner) => ({
  statusCode: 200,
  headers: { 'Content-Type': 'text/xml' },
  body: `<?xml version="1.0" encoding="UTF-8"?><Response>${inner}</Response>`
});
const forbidden = () => ({ statusCode: 403, body: 'Invalid signature' });

async function twilioApi(path, { method = 'GET', form } = {}) {
  const sid = env('TWILIO_ACCOUNT_SID');
  const auth = Buffer.from(`${sid}:${env('TWILIO_AUTH_TOKEN')}`).toString('base64');
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}${path}`, {
    method,
    headers: { Authorization: `Basic ${auth}`, ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
    body: form ? new URLSearchParams(form).toString() : undefined
  });
  if (!res.ok) throw new Error(`Twilio ${method} ${path} failed: ${res.status}`);
  return res.json();
}

function sendSms(to, body) {
  if (isLoop(to)) return Promise.reject(new Error('Refusing to text the business line itself'));
  return twilioApi('/Messages.json', { method: 'POST', form: { To: to, From: env('TWILIO_NUMBER'), Body: body } });
}

// True if we already texted this number in the last `hours` hours (keeps text-back to one per caller).
async function textedRecently(to, hours = 12) {
  const since = new Date(Date.now() - hours * 3600e3).toISOString().slice(0, 10);
  const q = new URLSearchParams({ To: to, From: env('TWILIO_NUMBER'), 'DateSent>': since, PageSize: '20' });
  const data = await twilioApi(`/Messages.json?${q}`);
  const cutoff = Date.now() - hours * 3600e3;
  return (data.messages || []).some((m) => new Date(m.date_created).getTime() >= cutoff);
}

// True if this number has texted or called the business line before. Texting someone who never
// contacted us needs their prior written consent (TCPA), so owner-initiated texts check this first.
async function contactedUs(number) {
  const biz = env('TWILIO_NUMBER');
  const m = await twilioApi(`/Messages.json?${new URLSearchParams({ From: number, To: biz, PageSize: '1' })}`);
  if ((m.messages || []).length) return true;
  const c = await twilioApi(`/Calls.json?${new URLSearchParams({ From: number, To: biz, PageSize: '1' })}`);
  return (c.calls || []).length > 0;
}

// Every automated text says how to opt out, even if TEXTBACK_MESSAGE is edited in Netlify.
const withOptOut = (text) => (/\bSTOP\b/.test(text) ? text : `${text} Reply STOP to opt out.`);

// The business line must never forward to or text itself: Twilio would call the function again for
// each message or call, in a loop that bills every leg.
const isLoop = (number) => !!number && number === env('TWILIO_NUMBER');

// Last number (not the owner's) that texted the business line, for "R <message>" replies.
async function lastInboundSender() {
  const q = new URLSearchParams({ To: env('TWILIO_NUMBER'), PageSize: '20' });
  const data = await twilioApi(`/Messages.json?${q}`);
  const m = (data.messages || []).find((x) => x.direction === 'inbound' && x.from !== env('FORWARD_TO'));
  return m ? m.from : null;
}

async function emailOwner(subject, text) {
  if (!env('SMTP_USER') || !env('SMTP_PASS')) return;
  const t = nodemailer.createTransport({ service: 'gmail', auth: { user: env('SMTP_USER'), pass: env('SMTP_PASS') } });
  await t.sendMail({ from: `"RAGX Phone" <${env('SMTP_USER')}>`, to: env('CONTACT_RECEIVER', env('SMTP_USER')), subject, text });
}

const prettyPhone = (e164) => {
  const m = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(e164 || '');
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : e164 || 'unknown number';
};

module.exports = {
  env, enabled, parseForm, expectedSignature, validRequest, twiml, xmlEsc, forbidden,
  sendSms, textedRecently, lastInboundSender, contactedUs, withOptOut, isLoop, emailOwner, prettyPhone
};
