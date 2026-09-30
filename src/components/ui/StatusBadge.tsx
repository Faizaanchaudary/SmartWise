import styles from './StatusBadge.module.css'

type StatusBadgeProps = {
  status: 'active' | 'inactive' | 'online' | 'offline'
  showToggle?: boolean
  onToggle?: () => void
}

const LABELS = {
  active: 'Active',
  inactive: 'Inactive',
  online: 'Online',
  offline: 'Offline',
} as const

export function StatusBadge({
  status,
  showToggle = true,
  onToggle,
}: StatusBadgeProps) {
  const isOn = status === 'active' || status === 'online'

  return (
    <button
      type="button"
      className={`${styles.badge} ${styles[status]}`}
      onClick={onToggle}
      aria-pressed={isOn}
    >
      {showToggle ? (
        <span className={`${styles.toggle} ${isOn ? styles.on : styles.off}`} aria-hidden>
          <span className={styles.knob} />
        </span>
      ) : null}
      <span>{LABELS[status]}</span>
    </button>
  )
}
