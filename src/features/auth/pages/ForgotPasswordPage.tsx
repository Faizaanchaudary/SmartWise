import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import loginIcon from '@/assets/icons/login-icon.svg'
import { Button, Input } from '@/components/ui'
import { ROUTES } from '@/constants'
import { resetPassword } from '@/services/auth.service'
import pageStyles from './LoginPage.module.css'
import styles from './ForgotPasswordPage.module.css'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!email.trim()) return

    setSubmitting(true)
    setError('')
    const result = await resetPassword(email)
    setSubmitting(false)

    if (!result.success) {
      setError(result.message ?? 'Unable to send reset email')
      return
    }

    setSubmitted(true)
  }

  return (
    <main className={pageStyles.page}>
      <div className={pageStyles.card}>
        <img
          src={loginIcon}
          alt="SmartWise"
          className={pageStyles.logo}
          width={80}
          height={80}
        />

        <h1 className={pageStyles.title}>Forgot Password</h1>
        <p className={styles.subtitle}>
          Enter your email and Firebase will send a secure password reset link.
        </p>

        {submitted ? (
          <div className={styles.success}>
            <p className={styles.successTitle}>Check your email</p>
            <p className={styles.successText}>
              If an account exists for <strong>{email}</strong>, you will receive
              a password reset link shortly.
            </p>
            <Link to={ROUTES.LOGIN} className={styles.backLink}>
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <Input
              name="email"
              type="email"
              autoComplete="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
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
              Send Reset Link
            </Button>

            <Link to={ROUTES.LOGIN} className={styles.backLink}>
              Back to Sign In
            </Link>
          </form>
        )}
      </div>
    </main>
  )
}
