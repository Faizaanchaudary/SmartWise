import { criticalAlerts } from '@/features/dashboard/data/overview'
import styles from './AlertBanner.module.css'

type AlertBannerProps = {
  onViewAlerts?: () => void
}

export function AlertBanner({ onViewAlerts }: AlertBannerProps) {
  return (
    <div className={styles.banner} role="status">
      <div className={styles.text}>
        <p className={styles.title}>{criticalAlerts.count} Critical Alerts</p>
        <p className={styles.subtitle}>{criticalAlerts.message}</p>
      </div>
      <button type="button" className={styles.button} onClick={onViewAlerts}>
        View Alerts
      </button>
    </div>
  )
}
