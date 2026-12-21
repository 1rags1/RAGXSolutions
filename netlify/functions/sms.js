// Twilio "A message comes in" webhook for the business number.
// - Texts from customers are forwarded to the owner's cell (and email).
// - The owner replies from their cell with "R your message" (goes to the last customer who texted)
//   or "+14695550100 your message" (goes to that number). Replies come from the business number.
// All outbound texts wait for SMS_ENABLED=true (A2P approval). Until then customer texts arrive by email only.
// "+1XXXXXXXXXX msg" only works for numbers that texted or called the line first. For anyone else (for example a
// web lead who checked the SMS consent box) the owner sends "C +1XXXXXXXXXX msg" to confirm they have written consent.
// STOP/HELP are handled by Twilio's built-in opt-out handling before this runs.
const { env, enabled, parseForm, validRequest, twiml, xmlEsc, forbidden, sendSms, lastInboundSender, contactedUs, isLoop, emailOwner, prettyPhone } = require('../../lib/twilio');

const ok = (msg) => twiml(msg ? `<Message>${xmlEsc(msg)}</Message>` : '');

exports.handler = async (event) => {
  const p = parseForm(event);
  if (!validRequest(event, p)) return forbidden();

  const from = p.From || '';
  const body = (p.Body || '').trim();
  const owner = env('FORWARD_TO');

  const smsOn = enabled('SMS_ENABLED');
  // A text from the business line itself means a misconfigured loop. Answer nothing so it ends here.
  if (isLoop(from) || isLoop(owner)) return ok('');

  if (owner && from === owner) {
    if (!smsOn) return ok('');
    const direct = /^(C\s+)?(\+1\d{10})\s+([\s\S]+)$/i.exec(body);
    const reply = /^R\s+([\s\S]+)$/i.exec(body);
    try {
      if (direct) {
        const [, confirmed, to, text] = direct;
        if (!confirmed && !(await contactedUs(to))) {
          return ok(`${prettyPhone(to)} has not texted or called this line. Texting them needs their written consent. If they gave it (e.g. the SMS box on your form), send "C ${to} your message".`);
        }
        await sendSms(to, text);
        return ok(`Sent to ${prettyPhone(to)}.`);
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
