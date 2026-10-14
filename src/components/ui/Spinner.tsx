import styles from './Spinner.module.css'

type SpinnerProps = {
  size?: 'sm' | 'md' | 'lg'
  className?: string
  /** Use on dark/primary buttons */
  tone?: 'brand' | 'light' | 'dark'
}

export function Spinner({
  size = 'md',
  className = '',
  tone = 'brand',
}: SpinnerProps) {
  return (
    <span
      className={`${styles.spinner} ${styles[size]} ${styles[tone]} ${className}`}
      role="status"
      aria-label="Loading"
    />
  )
}
