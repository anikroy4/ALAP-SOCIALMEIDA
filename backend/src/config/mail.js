import nodemailer from 'nodemailer';

let cachedTransporter = null;
let isEthereal = false;

async function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS } = process.env;

  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    cachedTransporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT) || 587,
      secure: SMTP_SECURE === 'true',
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    });
    isEthereal = false;
    console.log(`[Mail] Nodemailer configured with SMTP host ${SMTP_HOST}`);
    return cachedTransporter;
  }

  // Development fallback: auto-provision an Ethereal test inbox if reachable,
  // otherwise use Nodemailer's JSON transport so emails never crash offline flows.
  try {
    const testAccount = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    isEthereal = true;
    console.log(`[Mail] Nodemailer using Ethereal dev inbox: ${testAccount.user}`);
    return cachedTransporter;
  } catch {
    cachedTransporter = nodemailer.createTransport({ jsonTransport: true });
    isEthereal = false;
    console.log('[Mail] Nodemailer using local JSON transport (no external SMTP configured)');
    return cachedTransporter;
  }
}

function renderEmailShell({ title, eyebrow, bodyHtml, ctaLabel, ctaUrl, footerNote }) {
  return `
    <!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <title>${title}</title>
      </head>
      <body style="margin:0;padding:32px 16px;background:#f7f6f3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#18181b;">
        <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e7e5e0;border-radius:16px;padding:32px;">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:20px;">
            <span style="display:inline-block;width:32px;height:32px;line-height:32px;text-align:center;border-radius:10px;background:#161618;color:#ffffff;font-weight:800;font-size:16px;">A</span>
            <span style="font-size:18px;font-weight:800;letter-spacing:-0.02em;color:#161618;">alap</span>
          </div>
          <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#2563eb;font-weight:700;margin-bottom:8px;">
            ${eyebrow || 'Alap Social'}
          </div>
          <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#18181b;">${title}</h1>
          <div style="font-size:15px;line-height:1.6;color:#3f3f46;">${bodyHtml}</div>
          ${
            ctaUrl
              ? `<div style="margin:28px 0 20px;">
                  <a href="${ctaUrl}" style="display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 22px;border-radius:10px;">
                    ${ctaLabel}
                  </a>
                </div>`
              : ''
          }
          <hr style="border:none;border-top:1px solid #e7e5e0;margin:24px 0 16px;" />
          <p style="margin:0;font-size:12px;color:#71717a;line-height:1.5;">
            ${footerNote || 'If you did not request this email from Alap, you can safely ignore it.'}
          </p>
        </div>
      </body>
    </html>
  `;
}

export async function sendMail({ to, subject, html, text }) {
  const transporter = await getTransporter();
  const from = process.env.SMTP_FROM || '"Alap Social" <no-reply@alap.social>';

  const info = await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
  });

  const previewUrl = isEthereal ? nodemailer.getTestMessageUrl(info) : null;
  if (previewUrl) {
    console.log(`[Mail] Preview URL for ${to}: ${previewUrl}`);
  }

  return {
    messageId: info.messageId,
    previewUrl,
  };
}

export async function sendVerificationEmail({ to, name, otp, verifyUrl }) {
  const html = renderEmailShell({
    eyebrow: 'Verify your account',
    title: `Welcome to Alap, ${name}`,
    bodyHtml: `
      <p style="margin:0 0 14px;">Confirm your email address to unlock your full Alap profile and keep your account secure.</p>
      <div style="background:#f7f6f3;border:1px solid #e7e5e0;border-radius:12px;padding:16px;text-align:center;margin:20px 0;">
        <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.1em;color:#71717a;margin-bottom:6px;">Verification Code</div>
        <div style="font-size:28px;font-weight:700;letter-spacing:0.28em;color:#18181b;">${otp}</div>
      </div>
      <p style="margin:0;">You can enter the 6-digit code above or click the button below. This link expires in 24 hours.</p>
    `,
    ctaLabel: 'Verify Email Address',
    ctaUrl: verifyUrl,
  });

  return sendMail({
    to,
    subject: `${otp} is your Alap verification code`,
    text: `Welcome to Alap, ${name}! Your verification code is ${otp}. Or verify here: ${verifyUrl}`,
    html,
  });
}

export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const html = renderEmailShell({
    eyebrow: 'Password reset',
    title: 'Reset your Alap password',
    bodyHtml: `
      <p style="margin:0 0 14px;">Hi ${name}, we received a request to reset the password for your Alap account.</p>
      <p style="margin:0;">Click the button below to choose a new password. This link is valid for 30 minutes.</p>
    `,
    ctaLabel: 'Reset Password',
    ctaUrl: resetUrl,
  });

  return sendMail({
    to,
    subject: 'Reset your Alap password',
    text: `Hi ${name}, reset your Alap password using this link (valid for 30 minutes): ${resetUrl}`,
    html,
  });
}

export async function sendWelcomeEmail({ to, name }) {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const html = renderEmailShell({
    eyebrow: 'Welcome',
    title: `You're all set on Alap, ${name}`,
    bodyHtml: `
      <p style="margin:0 0 14px;">Your email is verified and your space is ready. Share thoughts, post stories, join communities, and chat in real time.</p>
    `,
    ctaLabel: 'Open Alap',
    ctaUrl: clientUrl,
  });

  return sendMail({
    to,
    subject: 'Welcome to Alap',
    text: `Welcome to Alap, ${name}! Visit ${clientUrl} to get started.`,
    html,
  });
}
