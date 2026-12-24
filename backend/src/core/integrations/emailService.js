import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!env.smtp.host || !env.smtp.user || !env.smtp.pass) {
    return null;
  }
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });
  return transporter;
}

export async function sendOtpEmail({ to, name, otp, purpose }) {
  const isReset = purpose === 'password_reset';
  const subject = isReset
    ? 'Reset Your Password - BFF German CBT'
    : 'Your Verification Code - Bright Future Foundation';

  const heading = isReset ? 'Password Reset Request' : 'Verify Your Email Address';
  const intro = isReset
    ? 'We received a request to reset your password for your BFF German CBT account. Use the 6-digit code below to set a new password:'
    : 'Thank you for registering with Bright Future Foundation (BFF) German CBT. Please use the 6-digit verification code below to complete your sign-up:';

  const text = [
    `Hello ${name || 'Student'},`,
    '',
    intro,
    '',
    `Verification Code: ${otp}`,
    '',
    'This code will expire in 10 minutes. If you did not request this, you can safely ignore this email.',
    '',
    'Regards,',
    'Bright Future Foundation - German CBT Team',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2937;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f5f7;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">
          <tr>
            <td style="padding:24px 32px;background-color:#4f46e5;color:#ffffff;">
              <div style="font-size:20px;font-weight:700;letter-spacing:0.5px;">BFF | Bright Future Foundation</div>
              <div style="font-size:13px;opacity:0.9;margin-top:4px;">German CBT Test Center</div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h2 style="margin:0 0 12px 0;font-size:20px;font-weight:600;color:#111827;">${heading}</h2>
              <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#4b5563;">Hello ${name || 'Student'},</p>
              <p style="margin:0 0 24px 0;font-size:14px;line-height:1.6;color:#4b5563;">${intro}</p>
              <div style="background-color:#f5f3ff;border:1px solid #ddd6fe;border-radius:10px;padding:20px;text-align:center;margin:0 0 24px 0;">
                <div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#6d28d9;margin-bottom:8px;font-weight:600;">6-Digit Code</div>
                <div style="font-size:32px;font-weight:700;letter-spacing:8px;color:#4f46e5;font-family:monospace;">${otp}</div>
              </div>
              <p style="margin:0 0 8px 0;font-size:13px;line-height:1.5;color:#6b7280;">This code expires in <strong>10 minutes</strong>.</p>
              <p style="margin:0;font-size:13px;line-height:1.5;color:#6b7280;">If you did not request this, please ignore this email.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 32px;background-color:#f9fafb;border-top:1px solid #e5e7eb;font-size:12px;color:#9ca3af;text-align:center;">
              Bright Future Foundation &bull; German A1 &amp; A2 CBT Platform
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  if (!env.isProduction) {
    console.log(`[OTP] ${to} (${purpose}): ${otp}`);
  }

  const mailTransport = getTransporter();
  if (!mailTransport) {
    if (env.isProduction) {
      console.warn(`[Email] SMTP not configured; OTP email for ${purpose} was not delivered.`);
      return { delivered: false };
    }
    return { delivered: false, devOtp: otp };
  }

  try {
    await mailTransport.sendMail({
      from: env.smtp.from,
      to,
      subject,
      text,
      html,
    });

    return { delivered: true };
  } catch (err) {
    console.error(`[Email] Failed to send OTP (${purpose}) to ${to}:`, err?.code || '', err?.message || err);
    if (env.isProduction) {
      throw new Error('Failed to send verification email. Please try again later.');
    }
    return { delivered: false, devOtp: otp };
  }
}
