import fs from 'fs/promises';
import path from 'path';
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { User } from '../models/User.js';
import { otpEmail, resetEmail, welcomeEmail } from '../templates/emails/index.js';

let transporter;
function getTransporter() {
  if (transporter) return transporter;
  if (!env.SMTP_HOST) return null;
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_PORT === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
  return transporter;
}

async function deliver({ to, subject, html, text }) {
  if (env.DEV_MAIL_TO_FILE) {
    // Development only: lets you read the OTP without SMTP. Never enabled in production (see env.js).
    const dir = path.resolve('.dev-mails');
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, `${Date.now()}-${to.replace(/[^a-z0-9@.]/gi, '_')}.txt`), `To: ${to}\nSubject: ${subject}\n\n${text}\n`);
    return;
  }
  const t = getTransporter();
  if (!t) throw new Error('Email is not configured (set SMTP_* variables).');
  await t.sendMail({ from: env.EMAIL_FROM, to, subject, html, text });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function sendWithRetry(message, attempts = 3) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try { return await deliver(message); } catch (err) { lastErr = err; await sleep(1000 * 2 ** i); }
  }
  throw lastErr;
}

/** OTP emails: the user is waiting on it, so failures surface as an error. */
export async function sendOtpEmail({ to, name, otp }) {
  try { await deliver({ to, ...otpEmail({ name, otp }) }); }
  catch (err) { console.error('OTP email failed:', err.message); throw new AppError(502, 'We could not send the verification email. Please try again.', 'EMAIL_FAILED'); }
}
export async function sendResetEmail({ to, name, otp }) {
  try { await deliver({ to, ...resetEmail({ name, otp }) }); }
  catch (err) { console.error('Reset email failed:', err.message); }
}

/** Welcome email: background job that never affects account creation. Sent at most once per user. */
export function queueWelcomeEmail(user) {
  (async () => {
    const claimed = await User.findOneAndUpdate(
      { _id: user._id, welcomeEmailSentAt: { $exists: false } },
      { welcomeEmailSentAt: new Date() }
    );
    if (!claimed) return;
    try {
      await sendWithRetry({ to: user.email, ...welcomeEmail({ name: user.name, clientUrl: env.CLIENT_URL }) });
    } catch (err) {
      console.error('Welcome email failed after retries:', err.message);
      await User.updateOne({ _id: user._id }, { $unset: { welcomeEmailSentAt: 1 } }); // allow a later retry
    }
  })().catch((e) => console.error('Welcome email job error:', e.message));
}
