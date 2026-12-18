const path = require('path');
const fs = require('fs');
const express = require('express');
const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
const { parseLead, leadEmail } = require('./lib/lead');

const envPath = fs.existsSync(path.join(__dirname, '.env'))
  ? path.join(__dirname, '.env')
  : path.join(__dirname, 'pass.env');
dotenv.config({ path: envPath });

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname)));

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

transporter.verify((error) => {
  if (error) {
    console.error('SMTP configuration error:', error?.message || error);
  } else {
    console.log('SMTP connection verified.');
  }
});

app.post('/api/contact', async (req, res) => {
  const { lead, error } = parseLead(req.body || {});
  if (error) return res.status(400).json({ error });

  const receiver = process.env.CONTACT_RECEIVER || process.env.SMTP_USER;
  try {
    await transporter.sendMail(leadEmail(lead, receiver, process.env.SMTP_USER));
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Lead email failed:', err?.message);
    return res.status(500).json({ error: 'Email delivery failed.' });
  }
});

// Same handler as the Netlify function, for local testing.
const checkout = require('./netlify/functions/checkout');
app.all('/api/checkout', async (req, res) => {
  const out = await checkout.handler({
    httpMethod: req.method,
    headers: { host: req.get('host') },
    queryStringParameters: req.query,
    body: JSON.stringify(req.body || {})
  });
  res.status(out.statusCode).set(out.headers).send(out.body);
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
