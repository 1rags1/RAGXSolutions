// Twilio "A call comes in" webhook for the business number.
// Rings the owner's cell; if nobody answers, Twilio calls voice-status.
const { env, parseForm, validRequest, twiml, xmlEsc, forbidden, isLoop } = require('../../lib/twilio');

exports.handler = async (event) => {
  const p = parseForm(event);
  if (!validRequest(event, p)) return forbidden();

  const forwardTo = env('FORWARD_TO');
  // Dialing the business line from itself would re-run this function for every leg, a billed loop.
  if (isLoop(p.From) || isLoop(forwardTo)) return twiml('<Hangup/>');
  if (!forwardTo) {
    return twiml('<Say>Sorry, we cannot take your call right now. Please text this number or visit ragx solutions dot com.</Say>');
  }
  const action = `${env('PUBLIC_BASE_URL', 'https://ragxsolutions.com')}/.netlify/functions/voice-status`;
  // callerId = the caller, so the owner sees who is calling. answerOnBridge keeps the caller hearing ringing.
  return twiml(
    `<Dial timeout="${Number(env('RING_SECONDS', '20'))}" answerOnBridge="true" callerId="${xmlEsc(p.From || env('TWILIO_NUMBER'))}" action="${xmlEsc(action)}" method="POST"><Number>${xmlEsc(forwardTo)}</Number></Dial>`
  );
};
