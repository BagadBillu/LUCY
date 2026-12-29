// Sends email when SMTP_URL is set in server/.env, for example
//   SMTP_URL=smtps://you%40gmail.com:app-password@smtp.gmail.com
// Without it, enquiries and password requests still appear in the admin panel.
import nodemailer from 'nodemailer';

export function createMailer({ url, from }) {
  if (!url) return null;
  const transport = nodemailer.createTransport(url);
  return ({ to, subject, text }) => transport.sendMail({ from: from || undefined, to, subject: subject.replace(/[\r\n]+/g, ' '), text });
}
