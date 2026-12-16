// Runs when the forwarded call ends. If the owner did not answer:
// 1. caller can leave a voicemail,
// 2. owner gets an email (and a text once texting is on),
// 3. caller gets one text-back, only when SMS_ENABLED=true (after A2P approval) and not texted in 12 hours.
const { env, enabled, parseForm, validRequest, twiml, forbidden, sendSms, textedRecently, emailOwner, prettyPhone } = require('../../lib/twilio');

const MISSED = new Set(['no-answer', 'busy', 'failed', 'canceled']);
const TEXTBACK_DEFAULT =
  "Hi, this is Raghav at RAGX Solutions. Sorry I missed your call! What can I help you with? I'll call you back shortly. Reply STOP to opt out.";

async function handleMissed(caller) {
  const tasks = [];
  const who = prettyPhone(caller);
  let texted = false;

  if (enabled('SMS_ENABLED') && /^\+1\d{10}$/.test(caller || '')) {
    try {
      if (!(await textedRecently(caller))) {
        await sendSms(caller, env('TEXTBACK_MESSAGE', TEXTBACK_DEFAULT));
        texted = true;
      }
    } catch (e) {
      console.error('Text-back failed:', e.message);
    }
    tasks.push(sendSms(env('FORWARD_TO'), `Missed call from ${who}.${texted ? ' They got your text-back.' : ''}`).catch((e) => console.error(e.message)));
  }
  tasks.push(
    emailOwner(
      `Missed call from ${who}`,
      `Missed call from ${who} at ${new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' })}.\n` +
        (texted ? 'They were sent the text-back message.\n' : 'No text-back sent (texting off, or already texted in the last 12 hours).\n') +
        'If they leave a voicemail you will get a second email with the recording.'
    ).catch((e) => console.error('Missed-call email failed:', e.message))
  );
  await Promise.all(tasks);
}

exports.handler = async (event) => {
  const p = parseForm(event);
  if (!validRequest(event, p)) return forbidden();

  if (!MISSED.has(p.DialCallStatus)) return twiml('<Hangup/>');

  await handleMissed(p.From);
  const cb = `${env('PUBLIC_BASE_URL', 'https://ragxsolutions.com')}/.netlify/functions/voicemail`;
  return twiml(
    `<Say voice="Polly.Joanna">Sorry we missed you. Please leave your name and what you need after the tone, and we'll call you back soon.</Say>` +
      `<Record maxLength="120" playBeep="true" recordingStatusCallback="${cb}" recordingStatusCallbackMethod="POST"/>`
  );
};

exports._handleMissed = handleMissed;
