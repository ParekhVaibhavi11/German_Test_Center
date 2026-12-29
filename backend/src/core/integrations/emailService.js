import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const logoPath = path.resolve(__dirname, '../../../assets/email-logo.png');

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

function renderOtpEmailHtml({ subject, heading, intro, otp, hasLogo }) {
  const digits = String(otp).trim().split('');
  const digitBoxesHtml = digits
    .map(
      (digit) => `
    <td style="padding: 0 4px;">
      <div style="
        width: 44px;
        height: 52px;
        line-height: 52px;
        text-align: center;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
        font-size: 26px;
        font-weight: 800;
        color: #1e1b4b;
        background-color: #f8faff;
        border: 2px solid #e0e7ff;
        border-radius: 12px;
      ">${digit}</div>
    </td>
  `
    )
    .join('');

  const brandHeader = hasLogo
    ? `<img src="cid:bff-logo" alt="Bright Future Foundation" width="240" style="display: block; width: 240px; max-width: 100%; height: auto; border: 0; outline: none; text-decoration: none;" />`
    : `<div style="font-size: 22px; font-weight: 800; color: #b91c1c; letter-spacing: 0.04em;">BFF <span style="color: #0f172a; font-weight: 700;">| Bright Future Foundation</span></div>`;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f8fafc; padding: 40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 540px; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 28px rgba(15, 23, 42, 0.05); border: 1px solid #e2e8f0;">
          <tr>
            <td align="center" style="padding: 36px 32px 24px 32px; background-color: #ffffff; border-bottom: 1px solid #f1f5f9;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
                <tr>
                  <td align="center">
                    ${brandHeader}
                  </td>
                </tr>
              </table>
              <p style="margin: 12px 0 0 0; font-size: 13px; font-weight: 700; color: #4338ca; letter-spacing: 0.08em; text-transform: uppercase;">
                German Computer-Delivered Testing
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding: 36px 36px 30px 36px;">
              <h2 style="margin: 0 0 10px 0; font-size: 20px; font-weight: 800; color: #0f172a; text-align: center; letter-spacing: -0.02em;">
                ${heading}
              </h2>
              <p style="margin: 0 0 28px 0; font-size: 14.5px; line-height: 24px; color: #475569; text-align: center;">
                ${intro}
              </p>

              <table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin: 0 auto 28px auto;">
                <tr>
                  ${digitBoxesHtml}
                </tr>
              </table>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #fffbeb; border: 1px solid #fef3c7; border-radius: 12px; margin-bottom: 26px;">
                <tr>
                  <td style="padding: 12px 16px; text-align: center;">
                    <span style="font-size: 13px; font-weight: 600; color: #b45309;">
                      &#9201; Valid for <strong>10 minutes</strong>. Do not share this code.
                    </span>
                  </td>
                </tr>
              </table>

              <p style="margin: 0 0 8px 0; font-size: 13px; line-height: 20px; color: #64748b; text-align: center;">
                Bright Future Foundation staff will never ask you for your verification code.
              </p>
              <p style="margin: 0; font-size: 12.5px; line-height: 18px; color: #94a3b8; text-align: center;">
                If you did not initiate this request, you can safely disregard this email or notify your academy administrator.
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding: 22px 36px 26px 36px; text-align: center; background-color: #f8fafc; border-top: 1px solid #f1f5f9;">
              <p style="margin: 0 0 4px 0; font-size: 12px; font-weight: 600; color: #64748b;">
                Bright Future Foundation &middot; German CBT Platform
              </p>
              <p style="margin: 0; font-size: 11px; color: #94a3b8; line-height: 16px;">
                This automated security email was sent to your registered account.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

export async function sendOtpEmail({ to, name, otp, purpose }) {
  const isReset = purpose === 'password_reset';
  const subject = isReset
    ? 'Reset Your Password - Bright Future Foundation'
    : 'Your Verification Code - Bright Future Foundation';

  const heading = isReset ? 'Password Reset Code' : 'Verification Code';
  const intro = isReset
    ? 'Use the following 6-digit one-time password (OTP) to reset your password for the German CBT testing system:'
    : 'Use the following 6-digit one-time password (OTP) to complete your registration for the German CBT testing system:';

  const text = [
    `Hello ${name || 'Student'},`,
    '',
    intro,
    '',
    `Verification Code: ${otp}`,
    '',
    'Valid for 10 minutes. Do not share this code.',
    'If you did not initiate this request, you can safely disregard this email or notify your academy administrator.',
    '',
    'Bright Future Foundation · German CBT Platform',
  ].join('\n');

  const hasLogo = fs.existsSync(logoPath);
  const html = renderOtpEmailHtml({ subject, heading, intro, otp, hasLogo });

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
      ...(hasLogo
        ? {
            attachments: [
              {
                filename: 'bright-future-foundation-logo.png',
                path: logoPath,
                cid: 'bff-logo',
              },
            ],
          }
        : {}),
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
