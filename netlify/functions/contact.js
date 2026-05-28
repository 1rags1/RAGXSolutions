const nodemailer = require('nodemailer');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    const { subject = '', email = '', message = '' } = JSON.parse(event.body || '{}');

    const cleanSubject = String(subject).trim();
    const cleanEmail = String(email).trim();
    const cleanMessage = String(message).trim();

    if (!cleanSubject || !cleanEmail || !cleanMessage) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'All fields are required.' })
      };
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });

    const receiver = process.env.CONTACT_RECEIVER || process.env.SMTP_USER;

    await transporter.sendMail({
      from: `"RAGX Website Contact" <${process.env.SMTP_USER}>`,
      to: receiver,
      replyTo: cleanEmail,
      subject: `Website Contact: ${cleanSubject}`,
      text: [`From: ${cleanEmail}`, '', 'Message:', cleanMessage].join('\n')
    });

    return {
      statusCode: 200,
      body: JSON.stringify({ ok: true })
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Email delivery failed.' })
    };
  }
};
