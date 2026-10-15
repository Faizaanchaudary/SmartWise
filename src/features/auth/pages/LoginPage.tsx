import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import loginIcon from '@/assets/icons/login-icon.svg'
import { PageLoader } from '@/components/ui'
import { useToast } from '@/components/ui/Toast'
import { LoginForm, type LoginFormValues } from '@/features/auth/components/LoginForm'
import { ROUTES } from '@/constants'
import { useAuth } from '@/context/AuthContext'
import styles from './LoginPage.module.css'

export function LoginPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { login, user, role, loading } = useAuth()
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (loading) {
    return <PageLoader fullPage label="Loading" />
  }

  if (user && role) {
    return (
      <Navigate
        to={role === 'super_admin' ? ROUTES.OVERVIEW : ROUTES.FACILITY_OVERVIEW}
        replace
      />
    )
  }

  async function handleLogin(values: LoginFormValues) {
    setSubmitting(true)
    setError('')

    const result = await login(values.email.trim(), values.password)

    if (!result.success || !result.profile) {
      const message = result.message ?? 'Invalid email or password'
      setError(message)
      toast.error(message)
      setSubmitting(false)
      return
    }

    const redirectTo =
      result.profile.role === 'super_admin'
        ? ROUTES.OVERVIEW
        : ROUTES.FACILITY_OVERVIEW

    navigate(redirectTo)
    setSubmitting(false)
  }

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <img
          src={loginIcon}
          alt="SmartWise"
          className={styles.logo}
          width={80}
          height={80}
        />

        <h1 className={styles.title}>Sign In</h1>

        <LoginForm
          onSubmit={handleLogin}
          error={submitting ? undefined : error}
          loading={submitting}
        />
      </div>
    </main>
  )
}
