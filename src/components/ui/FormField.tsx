import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import styles from './FormField.module.css'

type FormFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  error?: string
}

export function FormField({ label, error, id, className = '', ...props }: FormFieldProps) {
  const fieldId = id ?? props.name

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={fieldId}>
        {label}
      </label>
      <input id={fieldId} className={`${styles.input} ${className}`} {...props} />
      {error ? <p className={styles.error}>{error}</p> : null}
    </div>
  )
}

type FormSelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string
  error?: string
  children: ReactNode
}

export function FormSelect({
  label,
  error,
  id,
  children,
  className = '',
  ...props
}: FormSelectProps) {
  const fieldId = id ?? props.name

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={fieldId}>
        {label}
      </label>
      <div className={styles.selectWrap}>
        <select id={fieldId} className={`${styles.select} ${className}`} {...props}>
          {children}
        </select>
      </div>
      {error ? <p className={styles.error}>{error}</p> : null}
    </div>
  )
}
