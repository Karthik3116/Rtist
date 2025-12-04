const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

async function sendVerificationEmail(to, token) {
  const url = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/verify-email?token=${token}`;
  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to,
    subject: 'Rtist — Verify your email',
    html: `Please verify your email by clicking <a href="${url}">here</a>.`
  });
}

module.exports = { sendVerificationEmail };
