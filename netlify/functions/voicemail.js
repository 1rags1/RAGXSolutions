// Twilio recordingStatusCallback: emails the owner a link to the voicemail.
const { parseForm, validRequest, forbidden, emailOwner, prettyPhone, env } = require('../../lib/twilio');

exports.handler = async (event) => {
  const p = parseForm(event);
  if (!validRequest(event, p)) return forbidden();
  if (p.RecordingStatus && p.RecordingStatus !== 'completed') return { statusCode: 204, body: '' };

  // The recording URL needs Twilio login, so the email points to the call in the Twilio console too.
  const consoleLink = `https://console.twilio.com/us1/monitor/logs/calls/${p.CallSid || ''}`;
  await emailOwner(
    `New voicemail (${p.RecordingDuration || '?'}s)`,
    `Voicemail on the RAGX line.\nCall: ${consoleLink}\nRecording: ${p.RecordingUrl || '-'}.mp3\nNumber in Twilio: ${prettyPhone(env('TWILIO_NUMBER'))}`
  ).catch((e) => console.error('Voicemail email failed:', e.message));
  return { statusCode: 204, body: '' };
};
