import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import loginIcon from '@/assets/icons/login-icon.svg'
import { LoginForm, type LoginFormValues } from '@/features/auth/components/LoginForm'
import { authenticate } from '@/features/auth/data/credentials'
import { useAuth } from '@/context/AuthContext'
import styles from './LoginPage.module.css'

export function LoginPage() {
  const navigate = useNavigate()
  const { setRole } = useAuth()
  const [error, setError] = useState('')

  function handleLogin(values: LoginFormValues) {
    const account = authenticate(values.email, values.password)

    if (!account) {
      setError('Invalid email or password')
      return
    }

    setError('')
    setRole(account.role)
    navigate(account.redirectTo)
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

        <LoginForm onSubmit={handleLogin} error={error} />
      </div>
    </main>
  )
}
