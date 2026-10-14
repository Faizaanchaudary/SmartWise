import { Spinner } from '@/components/ui/Spinner'
import styles from './PageLoader.module.css'

type PageLoaderProps = {
  label?: string
  fullPage?: boolean
  className?: string
}

export function PageLoader({
  label = 'Loading',
  fullPage = false,
  className = '',
}: PageLoaderProps) {
  return (
    <div
      className={`${styles.wrap} ${fullPage ? styles.fullPage : ''} ${className}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className={styles.orb}>
        <Spinner size="lg" />
      </div>
      <p className={styles.label}>{label}</p>
    </div>
  )
}
