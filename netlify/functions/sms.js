// Twilio "A message comes in" webhook for the business number.
// - Texts from customers are forwarded to the owner's cell (and email).
// - The owner replies from their cell with "R your message" (goes to the last customer who texted)
//   or "+14695550100 your message" (goes to that number). Replies come from the business number.
// All outbound texts wait for SMS_ENABLED=true (A2P approval). Until then customer texts arrive by email only.
// STOP/HELP are handled by Twilio's built-in opt-out handling before this runs.
const { env, enabled, parseForm, validRequest, twiml, xmlEsc, forbidden, sendSms, lastInboundSender, emailOwner, prettyPhone } = require('../../lib/twilio');

const ok = (msg) => twiml(msg ? `<Message>${xmlEsc(msg)}</Message>` : '');

exports.handler = async (event) => {
  const p = parseForm(event);
  if (!validRequest(event, p)) return forbidden();

  const from = p.From || '';
  const body = (p.Body || '').trim();
  const owner = env('FORWARD_TO');

  const smsOn = enabled('SMS_ENABLED');

  if (owner && from === owner) {
    if (!smsOn) return ok('');
    const direct = /^(\+1\d{10})\s+([\s\S]+)$/.exec(body);
    const reply = /^R\s+([\s\S]+)$/i.exec(body);
    try {
      if (direct) {
        await sendSms(direct[1], direct[2]);
        return ok(`Sent to ${prettyPhone(direct[1])}.`);
      }
      if (reply) {
        const to = await lastInboundSender();
        if (!to) return ok('No recent customer text to reply to.');
        await sendSms(to, reply[1]);
        return ok(`Sent to ${prettyPhone(to)}.`);
      }
    } catch (e) {
      console.error('Owner reply failed:', e.message);
      return ok('That did not send. Try again or reply from the Twilio console.');
    }
    return ok('To reply: "R your message" for the last customer, or "+1XXXXXXXXXX your message".');
  }

  const forward = owner && smsOn ? sendSms(owner, `${prettyPhone(from)}: ${body}`.slice(0, 1500)).catch((e) => console.error(e.message)) : null;
  const mail = emailOwner(`Text from ${prettyPhone(from)}`, `${prettyPhone(from)} texted the RAGX line:\n\n${body}`).catch((e) => console.error(e.message));
  await Promise.all([forward, mail]);
  return ok('');
};
