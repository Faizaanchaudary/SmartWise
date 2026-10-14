import styles from './AlertBanner.module.css'

type AlertBannerProps = {
  count?: number
  message?: string
  onViewAlerts?: () => void
}

export function AlertBanner({
  count = 0,
  message = 'Sensors need attention',
  onViewAlerts,
}: AlertBannerProps) {
  if (count <= 0) return null

  return (
    <div className={styles.banner} role="status">
      <div className={styles.text}>
        <p className={styles.title}>{count} Critical Alerts</p>
        <p className={styles.subtitle}>{message}</p>
      </div>
      <button type="button" className={styles.button} onClick={onViewAlerts}>
        View Alerts
      </button>
    </div>
  )
}
