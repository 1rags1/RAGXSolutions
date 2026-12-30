// IR Junk photo-quote form. Emails the request to JUNK_RECEIVER (comma-separate for more than one person),
// or to the RAGX contact inbox if that isn't set.
import nodemailer from 'nodemailer';
import handler from '../../lib/junk-handler.js';

// Set to true to turn the form off (for example during maintenance).
const PAUSED = false;

function send(build) {
  const user = process.env.SMTP_USER;
  const receiver = process.env.JUNK_RECEIVER || process.env.CONTACT_RECEIVER || user;
  return nodemailer.createTransport({ service: 'gmail', auth: { user, pass: process.env.SMTP_PASS } }).sendMail(build(receiver, user));
}

export default async (req, context) => {
  const { status, body } = await handler.handleJunkLead(
    { method: req.method, origin: req.headers.get('origin'), raw: req.method === 'POST' ? await req.text() : '' },
    { live: context.deploy?.context === 'production', paused: PAUSED, send }
  );
  return Response.json(body, { status });
};

// One person can send 5 requests in 3 minutes. Netlify answers the rest with 429 before this code runs.
export const config = {
  path: '/api/junk-lead',
  rateLimit: { windowLimit: 5, windowSize: 180, aggregateBy: ['ip', 'domain'] }
};
