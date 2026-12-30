// IR Junk photo-quote form: validates a request and turns it into an email with the photos attached.
const LIMITS = { photos: 6, totalBytes: 4 * 1024 * 1024 }; // Netlify caps a function request at 6 MB, base64 included.

const line = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);

function parsePhone(v) {
  const m = /^1?(\d{3})(\d{3})(\d{4})$/.exec(String(v == null ? '' : v).replace(/\D/g, ''));
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : '';
}

// The page sends JPEGs it has already shrunk. Check the bytes, not the claimed type.
function readPhoto(v) {
  if (typeof v !== 'string') return null;
  const buf = Buffer.from(v, 'base64');
  return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff ? buf : null;
}

function parseJunkLead(input) {
  const body = input && typeof input === 'object' ? input : {};
  const lead = {
    name: line(body.name, 120),
    phone: parsePhone(body.phone),
    zip: line(body.zip, 10),
    city: line(body.city, 80),
    items: String(body.items == null ? '' : body.items).trim().slice(0, 2000),
    stairs: line(body.stairs, 60),
    carry: line(body.carry, 60),
    date: /^\d{4}-\d{2}-\d{2}$/.test(body.date) ? body.date : '',
    contact: body.contact === 'text' ? 'text' : 'call',
    photos: []
  };

  if (!lead.name) return { field: 'name', error: 'Please add your name.' };
  if (!lead.phone) return { field: 'phone', error: 'Please add a 10-digit phone number.' };
  if (!/^\d{5}$/.test(lead.zip)) return { field: 'zip', error: 'Please add your 5-digit ZIP.' };
  if (!lead.items) return { field: 'items', error: 'Please tell us what needs to go.' };

  const photos = Array.isArray(body.photos) ? body.photos : [];
  if (photos.length > LIMITS.photos) return { field: 'photos', error: `Please send up to ${LIMITS.photos} photos.` };
  lead.photos = photos.map(readPhoto);
  if (lead.photos.includes(null)) return { field: 'photos', error: "One of those photos didn't upload right. Please remove it and try again." };
  if (lead.photos.reduce((n, p) => n + p.length, 0) > LIMITS.totalBytes) return { field: 'photos', error: 'Those photos are too large together. Please remove one or two.' };
  return { lead };
}

function junkLeadEmail(lead, receiver, sender) {
  return {
    from: `"IR Junk Website" <${sender}>`,
    to: receiver,
    subject: `Junk request: ${lead.name}, ${lead.city ? `${lead.city} ` : ''}${lead.zip}`,
    text: [
      `Name: ${lead.name}`,
      `Phone: ${lead.phone}`,
      `Reach them by: ${lead.contact === 'text' ? 'text (they chose text on the form)' : 'phone call'}`,
      `ZIP / city: ${lead.zip} ${lead.city}`.trim(),
      `Preferred date: ${lead.date || 'flexible'}`,
      `Stairs: ${lead.stairs || '-'}`,
      `Carry distance: ${lead.carry || '-'}`,
      `Photos: ${lead.photos.length || 'none sent'}`,
      '',
      "What's going:",
      lead.items,
      '',
      ...(/https?:|www\./i.test([lead.name, lead.city, lead.items].join(' ')) ? ['WATCH OUT: this request has a link in it. Real customers rarely send one, so don\'t open it.', ''] : []),
      'Before quoting: check the city allows private junk hauling.',
      'Never send money, a refund or a code to a customer. If they want to overpay, it is a scam.'
    ].join('\n'),
    attachments: lead.photos.map((content, i) => ({ filename: `junk-${i + 1}.jpg`, content, contentType: 'image/jpeg' }))
  };
}

module.exports = { parseJunkLead, junkLeadEmail, LIMITS };
