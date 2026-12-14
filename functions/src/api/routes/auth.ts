import { createHash, randomBytes, randomInt, timingSafeEqual } from 'crypto'
import { Router } from 'express'
import { getAuth } from 'firebase-admin/auth'
import {
  FieldValue,
  Timestamp,
  getFirestore,
  type DocumentReference,
} from 'firebase-admin/firestore'
import { logger } from 'firebase-functions'
import {
  isEmailConfigured,
  sendFirebasePasswordResetLink,
  sendOtpEmail,
} from '../../services/email'

export const authRouter = Router()

const OTP_TTL_MS = 10 * 60 * 1000
const RESEND_COOLDOWN_MS = 60 * 1000
const MAX_ATTEMPTS = 5
const MAX_REQUESTS_PER_HOUR = 5

function readBody(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object') return {}
  return body as Record<string, unknown>
}

function readEmail(body: unknown): string | null {
  const email = readBody(body).email
  if (typeof email !== 'string') return null
  const trimmed = email.trim().toLowerCase()
  if (!trimmed.includes('@') || trimmed.includes('/') || trimmed.length > 320) {
    return null
  }
  return trimmed
}

function readCode(body: unknown): string | null {
  const code = readBody(body).code
  if (typeof code !== 'string') return null
  const trimmed = code.trim()
  if (!/^\d{6}$/.test(trimmed)) return null
  return trimmed
}

function otpDocId(email: string): string {
  return createHash('sha256').update(email).digest('hex')
}

function hashCode(salt: string, code: string): string {
  return createHash('sha256').update(`${salt}:${code}`).digest('hex')
}

function hashesMatch(left: string, right: string): boolean {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

type OtpFailure = { ok: false; status: number; message: string }
type OtpSuccess = {
  ok: true
  ref: DocumentReference
}

async function checkOtp(
  email: string,
  code: string,
  options?: { requireVerified?: boolean },
): Promise<OtpFailure | OtpSuccess> {
  const ref = getFirestore().doc(`authOtps/${otpDocId(email)}`)
  const snap = await ref.get()
  if (!snap.exists) {
    return { ok: false, status: 400, message: 'That code is invalid or expired.' }
  }

  const data = snap.data() ?? {}
  if (data.purpose !== 'password_reset' || data.email !== email) {
    return { ok: false, status: 400, message: 'That code is invalid or expired.' }
  }

  if (data.consumed === true) {
    return {
      ok: false,
      status: 400,
      message: 'That code was already used. Request a new one.',
    }
  }

  const attempts = typeof data.attempts === 'number' ? data.attempts : 0
  if (attempts >= MAX_ATTEMPTS) {
    await ref.delete()
    return {
      ok: false,
      status: 429,
      message: 'Too many incorrect attempts. Request a new code.',
    }
  }

  const expiresAt = data.expiresAt
  const expiry =
    expiresAt instanceof Timestamp ? expiresAt.toDate().getTime() : 0
  if (!expiry || expiry < Date.now()) {
    await ref.delete()
    return {
      ok: false,
      status: 400,
      message: 'That code has expired. Request a new one.',
    }
  }

  const salt = typeof data.salt === 'string' ? data.salt : ''
  const codeHash = typeof data.codeHash === 'string' ? data.codeHash : ''
  if (!salt || !codeHash || !hashesMatch(hashCode(salt, code), codeHash)) {
    const nextAttempts = attempts + 1
    await ref.set(
      {
        attempts: nextAttempts,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
    const left = MAX_ATTEMPTS - nextAttempts
    return {
      ok: false,
      status: 400,
      message:
        left > 0
          ? `That code is incorrect. ${left} attempt${left === 1 ? '' : 's'} left.`
          : 'Too many incorrect attempts. Request a new code.',
    }
  }

  if (options?.requireVerified && data.verified !== true) {
    return {
      ok: false,
      status: 400,
      message: 'Verify your email code before resetting the password.',
    }
  }

  return { ok: true, ref }
}

authRouter.post('/request-otp', async (req, res) => {
  const email = readEmail(req.body)
  if (!email) {
    res.status(400).json({ success: false, message: 'Enter a valid email.' })
    return
  }

  const genericMessage =
    'If an account exists for that email, password reset instructions were sent.'

  let userExists = true
  try {
    await getAuth().getUserByEmail(email)
  } catch (error) {
    const code = (error as { code?: string }).code
    if (code === 'auth/user-not-found') {
      userExists = false
    } else {
      throw error
    }
  }

  if (!userExists) {
    res.json({ success: true, message: genericMessage, delivery: 'none' })
    return
  }

  // Prefer emailed 6-digit OTP when a provider is configured.
  if (isEmailConfigured()) {
    const ref = getFirestore().doc(`authOtps/${otpDocId(email)}`)
    const existing = await ref.get()
    if (existing.exists) {
      const data = existing.data() ?? {}
      const createdAt =
        data.createdAt instanceof Timestamp
          ? data.createdAt.toDate().getTime()
          : 0
      if (createdAt && Date.now() - createdAt < RESEND_COOLDOWN_MS) {
        const waitSec = Math.ceil(
          (RESEND_COOLDOWN_MS - (Date.now() - createdAt)) / 1000,
        )
        res.status(429).json({
          success: false,
          message: `Please wait ${waitSec}s before requesting another code.`,
        })
        return
      }

      const requestCount =
        typeof data.requestCount === 'number' ? data.requestCount : 0
      const windowStart =
        data.windowStart instanceof Timestamp
          ? data.windowStart.toDate().getTime()
          : 0
      const inWindow = windowStart && Date.now() - windowStart < 60 * 60 * 1000
      if (inWindow && requestCount >= MAX_REQUESTS_PER_HOUR) {
        res.status(429).json({
          success: false,
          message: 'Too many reset requests. Try again in an hour.',
        })
        return
      }
    }

    const otp = randomInt(0, 1_000_000).toString().padStart(6, '0')
    const salt = randomBytes(16).toString('hex')
    const prev = existing.exists ? existing.data() ?? {} : {}
    const prevWindowStart =
      prev.windowStart instanceof Timestamp
        ? prev.windowStart.toDate().getTime()
        : 0
    const sameWindow =
      prevWindowStart && Date.now() - prevWindowStart < 60 * 60 * 1000
    const requestCount = sameWindow
      ? (typeof prev.requestCount === 'number' ? prev.requestCount : 0) + 1
      : 1

    await ref.set({
      email,
      purpose: 'password_reset',
      salt,
      codeHash: hashCode(salt, otp),
      attempts: 0,
      verified: false,
      consumed: false,
      requestCount,
      windowStart: sameWindow
        ? prev.windowStart
        : Timestamp.fromDate(new Date()),
      expiresAt: Timestamp.fromDate(new Date(Date.now() + OTP_TTL_MS)),
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })

    try {
      await sendOtpEmail(email, otp)
    } catch (error) {
      await ref.delete()
      logger.error('Failed to send OTP email', error)
      res.status(503).json({
        success: false,
        message:
          'Could not send the reset email right now. Please try again shortly.',
      })
      return
    }

    res.json({
      success: true,
      message: 'A 6-digit reset code was sent to your email.',
      delivery: 'email_otp',
    })
    return
  }

  // Fallback: Firebase Auth built-in reset link (no OTP exposed to the client).
  try {
    await sendFirebasePasswordResetLink(email)
    res.json({
      success: true,
      message:
        'A password reset link was sent to your email. Open it to set a new password.',
      delivery: 'firebase_link',
    })
  } catch (error) {
    logger.error('Firebase password reset email failed', error)
    res.status(503).json({
      success: false,
      message:
        'Could not send the reset email right now. Please try again shortly.',
    })
  }
})

authRouter.post('/verify-otp', async (req, res) => {
  const email = readEmail(req.body)
  const code = readCode(req.body)
  if (!email || !code) {
    res.status(400).json({
      success: false,
      message: 'Enter your email and the 6-digit code from your inbox.',
    })
    return
  }

  const result = await checkOtp(email, code)
  if (!result.ok) {
    res.status(result.status).json({ success: false, message: result.message })
    return
  }

  await result.ref.set(
    {
      verified: true,
      verifiedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  )

  res.json({ success: true, message: 'Code verified.' })
})

authRouter.post('/reset-with-otp', async (req, res) => {
  const email = readEmail(req.body)
  const code = readCode(req.body)
  const newPassword = readBody(req.body).newPassword
  if (!email || !code || typeof newPassword !== 'string') {
    res.status(400).json({
      success: false,
      message: 'Email, code, and a new password are required.',
    })
    return
  }
  if (newPassword.length < 6) {
    res.status(400).json({
      success: false,
      message: 'Use a password with at least 6 characters.',
    })
    return
  }

  const result = await checkOtp(email, code, { requireVerified: true })
  if (!result.ok) {
    res.status(result.status).json({ success: false, message: result.message })
    return
  }

  const user = await getAuth().getUserByEmail(email)
  await getAuth().updateUser(user.uid, { password: newPassword })
  await result.ref.delete()
  res.json({ success: true, message: 'Password updated successfully.' })
})
