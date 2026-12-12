import { layout, h1, esc, codeBlock } from './layout.js';

export function otpEmail({ name, otp }) {
  const bodyHtml = `${h1('Confirm your email')}
<p>Hi ${esc(name)}, use this code to finish creating your SignBridge account.</p>${codeBlock(otp)}
<p style="color:#69736B;">The code works for 5 minutes. If you did not sign up, you can ignore this email.</p>`;
  return {
    subject: 'Your SignBridge verification code',
    html: layout({ title: 'Confirm your email', bodyHtml }),
    text: `Hi ${name},\n\nYour SignBridge verification code is ${otp}. It works for 5 minutes.\nIf you did not sign up, ignore this email.`,
  };
}

export function resetEmail({ name, otp }) {
  const bodyHtml = `${h1('Reset your password')}
<p>Hi ${esc(name)}, use this code to choose a new SignBridge password.</p>${codeBlock(otp)}
<p style="color:#69736B;">The code works for 5 minutes. If you did not ask for this, your password is unchanged and you can ignore this email.</p>`;
  return {
    subject: 'Your SignBridge password reset code',
    html: layout({ title: 'Reset your password', bodyHtml }),
    text: `Hi ${name},\n\nYour SignBridge password reset code is ${otp}. It works for 5 minutes.\nIf you did not ask for this, ignore this email.`,
  };
}

export function welcomeEmail({ name, clientUrl }) {
  const bodyHtml = `${h1('Welcome to SignBridge!')}
<p>Hi ${esc(name)},</p>
<p>We're glad you're here.</p>
<p>SignBridge is a place where communication goes beyond spoken words. We're building a world where gestures bring people closer and everyone deserves to be understood.</p>
<p>Explore, connect with friends, and communicate through the power of Indian Sign Language.</p>
<p><strong>Your voice matters.</strong></p>
<p style="margin:26px 0;"><a href="${esc(clientUrl)}/app" style="background:#C47B55;color:#172D29;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:6px;display:inline-block;">Open SignBridge</a></p>
<p>With warmth,<br>Team SignBridge.</p>`;
  return {
    subject: 'Welcome to SignBridge — Communication Beyond Words.',
    html: layout({ title: 'Welcome to SignBridge', bodyHtml, footer: 'You are receiving this because you created an SignBridge account.' }),
    text: `Welcome to SignBridge!\n\nWe're glad you're here.\n\nSignBridge is a place where communication goes beyond spoken words. We're building a world where gestures bring people closer and everyone deserves to be understood.\n\nExplore, connect with friends, and communicate through the power of Indian Sign Language.\n\nYour voice matters.\n\nWith warmth,\nTeam SignBridge.`,
  };
}
