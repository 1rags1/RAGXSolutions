// RAGX contact form. Emails the request to CONTACT_RECEIVER.
import nodemailer from 'nodemailer';
import handler from '../../lib/contact-handler.js';

function send(build) {
  const user = process.env.SMTP_USER;
  const receiver = process.env.CONTACT_RECEIVER || user;
  return nodemailer.createTransport({ service: 'gmail', auth: { user, pass: process.env.SMTP_PASS } }).sendMail(build(receiver, user));
}

export default async (req, context) => {
  const { status, body } = await handler.handleContact(
    { method: req.method, origin: req.headers.get('origin'), raw: req.method === 'POST' ? await req.text() : '' },
    { live: context.deploy?.context === 'production', send }
  );
  return Response.json(body, { status });
};

// One person can send 5 requests in 3 minutes. Netlify answers the rest with 429 before this code runs.
export const config = {
  path: '/api/contact',
  rateLimit: { windowLimit: 5, windowSize: 180, aggregateBy: ['ip', 'domain'] }
};
