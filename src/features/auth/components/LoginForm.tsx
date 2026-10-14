import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Button, Input, PasswordInput } from '@/components/ui'
import { ROUTES } from '@/constants'
import styles from './LoginForm.module.css'

export type LoginFormValues = {
  email: string
  password: string
}

type LoginFormProps = {
  onSubmit?: (values: LoginFormValues) => void | Promise<void>
  error?: string
  defaultEmail?: string
  loading?: boolean
}

export function LoginForm({
  onSubmit,
  error,
  defaultEmail = '',
  loading = false,
}: LoginFormProps) {
  const [email, setEmail] = useState(defaultEmail)
  const [password, setPassword] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    void onSubmit?.({ email, password })
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <Input
        name="email"
        type="email"
        autoComplete="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        disabled={loading}
      />

      <PasswordInput
        name="password"
        autoComplete="current-password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        disabled={loading}
      />

      <div className={styles.forgotRow}>
        <Link to={ROUTES.FORGOT_PASSWORD} className={styles.forgotLink}>
          Forget Password?
        </Link>
      </div>

      {error ? <p className={styles.error}>{error}</p> : null}

      <Button
        type="submit"
        fullWidth
        className={styles.submit}
        loading={loading}
      >
        Log In
      </Button>
    </form>
  )
}
