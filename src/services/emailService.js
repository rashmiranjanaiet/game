const nodemailer = require("nodemailer");

function getTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

async function sendPasswordResetEmail({ to, name, resetLink }) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error("SMTP credentials are missing. Check SMTP_USER and SMTP_PASS.");
  }

  const transporter = getTransporter();
  const from = process.env.MAIL_FROM || process.env.SMTP_USER;

  await transporter.sendMail({
    from,
    to,
    subject: "Reset your THE SECRET CLOUD password",
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.5;">
        <h2>THE SECRET CLOUD Password Reset</h2>
        <p>Hello ${name || "User"},</p>
        <p>Click the link below to reset your password. This link expires in 1 hour.</p>
        <p><a href="${resetLink}" target="_blank">${resetLink}</a></p>
        <p>If you did not request this, you can ignore this email.</p>
      </div>
    `
  });
}

module.exports = {
  sendPasswordResetEmail
};
