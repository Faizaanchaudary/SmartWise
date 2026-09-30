import type { StatCardData } from '@/features/dashboard/data/overview'
import styles from './StatCard.module.css'

type StatCardProps = {
  stat: StatCardData
}

export function StatCard({ stat }: StatCardProps) {
  return (
    <article className={styles.card}>
      <p className={styles.label}>{stat.label}</p>
      <p className={`${styles.value} ${styles[stat.valueColor]}`}>{stat.value}</p>
    </article>
  )
}
