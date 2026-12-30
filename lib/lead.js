// Shared by the Netlify function and the local Express server.
// Validates a contact-form lead and turns it into an email.
const clean = (v, max = 2000) => String(v == null ? '' : v).trim().slice(0, max);

const line = (v, max) => clean(v, 4000).replace(/\s+/g, ' ').slice(0, max); // One line, so nobody can fake extra lines in the email.

function parseLead(input) {
  const body = input && typeof input === 'object' ? input : {};
  const lead = {
    name: line(body.name, 120),
    business: line(body.business, 160),
    phone: line(body.phone, 40),
    email: line(body.email, 200),
    trade: line(body.trade, 80),
    need: line(body.need, 80),
    message: clean(body.message),
    smsConsent: body.smsConsent === true
  };

  // Older form version sent the name as "subject".
  if (!lead.name && body.subject) lead.name = line(body.subject, 120);

  if (!lead.name) return { error: 'Please add your name.' };
  if (!lead.phone && !lead.email) return { error: 'Please add a phone number or email.' };
  if (lead.email && !/^[^\s@,;:<>()\"]+@[^\s@,;:<>()\"]+\.[^\s@,;:<>()\"]+$/.test(lead.email)) return { error: 'That email address looks off.' };
  return { lead };
}

function leadEmail(lead, receiver, sender) {
  const lines = [
    `Name: ${lead.name}`,
    `Business: ${lead.business || '-'}`,
    `Phone: ${lead.phone || '-'}`,
    `Email: ${lead.email || '-'}`,
    `Trade: ${lead.trade || '-'}`,
    `Needs more: ${lead.need || '-'}`,
    `OK to text: ${lead.smsConsent ? 'YES (checked the SMS consent box)' : 'no'}`,
    '',
    'Message:',
    lead.message || '-'
  ];
  return {
    from: `"RAGX Website Lead" <${sender}>`,
    to: receiver,
    replyTo: lead.email || undefined,
    subject: `New lead: ${lead.name}${lead.business ? ` (${lead.business})` : ''} - ${lead.need || 'contact form'}`,
    text: lines.join('\n')
  };
}

module.exports = { parseLead, leadEmail };
