import nodemailer from 'nodemailer'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions'

function env(name: string): string {
  return (process.env[name] || '').trim()
}

function mailFrom(): string {
  return env('MAIL_FROM') || env('SMTP_FROM') || 'SmartWasteWise <noreply@smartwastewise.app>'
}

async function sendWithResend(to: string, subject: string, html: string, text: string) {
  const apiKey = env('RESEND_API_KEY')
  if (!apiKey) return false

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: mailFrom(),
      to: [to],
      subject,
      html,
      text,
    }),
  })

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`Resend failed (${response.status}): ${body}`)
  }
  return true
}

async function sendWithSmtp(to: string, subject: string, html: string, text: string) {
  const host = env('SMTP_HOST')
  const user = env('SMTP_USER')
  const pass = env('SMTP_PASS')
  if (!host || !user || !pass) return false

  const port = Number(env('SMTP_PORT') || '587')
  const secure = env('SMTP_SECURE') === 'true' || port === 465
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  })

  await transporter.sendMail({
    from: mailFrom(),
    to,
    subject,
    html,
    text,
  })
  return true
}

async function queueFirestoreMail(
  to: string,
  subject: string,
  html: string,
  text: string,
) {
  // Compatible with Firebase "Trigger Email from Firestore" extension.
  await getFirestore().collection('mail').add({
    to: [to],
    message: {
      subject,
      html,
      text,
    },
    createdAt: FieldValue.serverTimestamp(),
  })
  return true
}

export function otpEmailContent(code: string): { subject: string; html: string; text: string } {
  const subject = 'Your SmartWasteWise password reset code'
  const text =
    `Your SmartWasteWise password reset code is ${code}.\n\n` +
    `This code expires in 10 minutes. If you did not request a reset, ignore this email.`
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#1E1E1E">
    <h2 style="margin:0 0 12px;color:#3C7A4E">SmartWasteWise</h2>
    <p style="margin:0 0 16px;line-height:1.5">Use this one-time code to reset your password:</p>
    <p style="margin:0 0 20px;font-size:32px;letter-spacing:8px;font-weight:700;color:#1E1E1E">${code}</p>
    <p style="margin:0 0 8px;color:#61677D;font-size:14px">This code expires in <strong>10 minutes</strong>.</p>
    <p style="margin:0;color:#61677D;font-size:14px">If you did not request this, you can ignore this email.</p>
  </div>`
  return { subject, html, text }
}

export async function sendOtpEmail(to: string, code: string): Promise<void> {
  const { subject, html, text } = otpEmailContent(code)

  if (await sendWithResend(to, subject, html, text)) {
    logger.info('OTP email sent via Resend', { to })
    return
  }

  if (await sendWithSmtp(to, subject, html, text)) {
    logger.info('OTP email sent via SMTP', { to })
    return
  }

  // Last resort for projects with the Trigger Email extension installed.
  if (env('MAIL_QUEUE_ENABLED') === 'true') {
    await queueFirestoreMail(to, subject, html, text)
    logger.info('OTP email queued to Firestore mail collection', { to })
    return
  }

  throw new Error(
    'Email delivery is not configured. Set RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS for Cloud Functions.',
  )
}

export function isEmailConfigured(): boolean {
  return Boolean(
    env('RESEND_API_KEY') ||
      (env('SMTP_HOST') && env('SMTP_USER') && env('SMTP_PASS')) ||
      env('MAIL_QUEUE_ENABLED') === 'true',
  )
}

/** Firebase Auth built-in password-reset email (link). Uses the public web API key. */
export async function sendFirebasePasswordResetLink(email: string): Promise<void> {
  const apiKey = env('WEB_API_KEY') || env('VITE_FIREBASE_API_KEY')
  if (!apiKey) {
    throw new Error('WEB_API_KEY is not configured for Firebase Auth emails.')
  }

  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requestType: 'PASSWORD_RESET',
        email,
      }),
    },
  )

  const data = (await response.json()) as { error?: { message?: string } }
  if (!response.ok || data.error) {
    throw new Error(data.error?.message || 'Firebase password reset email failed')
  }
  logger.info('Firebase Auth password-reset link emailed', { email })
}
