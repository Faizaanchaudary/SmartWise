import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  applyActionCode,
  confirmPasswordReset,
  verifyPasswordResetCode,
} from 'firebase/auth'
import loginIcon from '@/assets/icons/login-icon.svg'
import { Button, Input } from '@/components/ui'
import { ROUTES } from '@/constants'
import { auth } from '@/lib/firebase'
import pageStyles from './LoginPage.module.css'
import styles from './AuthActionPage.module.css'

type Mode = 'resetPassword' | 'verifyEmail' | 'recoverEmail' | 'unknown'

export function AuthActionPage() {
  const [params] = useSearchParams()
  const mode = (params.get('mode') || 'unknown') as Mode
  const oobCode = params.get('oobCode') || ''

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [verifiedEmail, setVerifiedEmail] = useState(false)

  const title = useMemo(() => {
    if (mode === 'resetPassword') return 'Set a new password'
    if (mode === 'verifyEmail') return 'Verify your email'
    if (mode === 'recoverEmail') return 'Recover email'
    return 'Account action'
  }, [mode])

  useEffect(() => {
    let active = true
    async function boot() {
      setLoading(true)
      setError('')
      try {
        if (!oobCode) {
          throw new Error('This reset link is missing or incomplete.')
        }
        if (mode === 'resetPassword') {
          const accountEmail = await verifyPasswordResetCode(auth, oobCode)
          if (!active) return
          setEmail(accountEmail)
        } else if (mode === 'verifyEmail') {
          await applyActionCode(auth, oobCode)
          if (!active) return
          setVerifiedEmail(true)
          setDone(true)
        } else if (mode === 'recoverEmail') {
          await applyActionCode(auth, oobCode)
          if (!active) return
          setDone(true)
        } else {
          throw new Error('Unsupported or expired action link.')
        }
      } catch (err) {
        if (!active) return
        const message =
          err instanceof Error
            ? err.message
            : 'This link is invalid or has expired. Request a new one.'
        setError(
          message.includes('auth/')
            ? 'This link is invalid or has expired. Request a new reset email.'
            : message,
        )
      } finally {
        if (active) setLoading(false)
      }
    }
    void boot()
    return () => {
      active = false
    }
  }, [mode, oobCode])

  async function handleReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (password.length < 6) {
      setError('Use at least 6 characters for your new password.')
      return
    }
    if (password !== confirm) {
      setError('Password and confirmation do not match.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await confirmPasswordReset(auth, oobCode, password)
      setDone(true)
    } catch {
      setError('Could not update your password. Request a new reset link.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className={`${pageStyles.page} ${styles.shell}`}>
      <div className={styles.panel}>
        <div className={styles.brandRow}>
          <img
            src={loginIcon}
            alt="SmartWasteWise"
            className={styles.logo}
            width={56}
            height={56}
          />
          <div>
            <p className={styles.eyebrow}>SmartWasteWise</p>
            <h1 className={styles.heading}>{title}</h1>
          </div>
        </div>

        {loading ? (
          <p className={styles.muted}>Validating your secure link…</p>
        ) : null}

        {!loading && error && !done ? (
          <div className={styles.stateCard} data-tone="error">
            <p className={styles.stateTitle}>Link unavailable</p>
            <p className={styles.stateText}>{error}</p>
            <Link to={ROUTES.FORGOT_PASSWORD} className={styles.primaryLink}>
              Request a new reset link
            </Link>
          </div>
        ) : null}

        {!loading && !error && mode === 'resetPassword' && !done ? (
          <form className={styles.form} onSubmit={handleReset} noValidate>
            <p className={styles.muted}>
              Resetting password for <strong>{email}</strong>
            </p>
            <Input
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="New password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={submitting}
            />
            <Input
              name="confirm"
              type="password"
              autoComplete="new-password"
              placeholder="Confirm new password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              disabled={submitting}
            />
            {error ? <p className={styles.error}>{error}</p> : null}
            <Button
              type="submit"
              fullWidth
              className={styles.submit}
              loading={submitting}
            >
              Update password
            </Button>
          </form>
        ) : null}

        {!loading && done ? (
          <div className={styles.stateCard} data-tone="success">
            <p className={styles.stateTitle}>
              {verifiedEmail ? 'Email verified' : 'Password updated'}
            </p>
            <p className={styles.stateText}>
              {verifiedEmail
                ? 'Your email is confirmed. You can sign in to SmartWasteWise.'
                : 'Your password has been changed. Sign in with your new password.'}
            </p>
            <Link to={ROUTES.LOGIN} className={styles.primaryLink}>
              Back to Sign In
            </Link>
          </div>
        ) : null}
      </div>
    </main>
  )
}
