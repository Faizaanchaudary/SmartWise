import { AlertBanner } from '@/features/dashboard/components/AlertBanner'
import { PickupTrendsChart } from '@/features/dashboard/components/PickupTrendsChart'
import { StatCard } from '@/features/dashboard/components/StatCard'
import { WasteDistributionChart } from '@/features/dashboard/components/WasteDistributionChart'
import { overviewStats } from '@/features/dashboard/data/overview'
import styles from './OverviewPage.module.css'

type OverviewPageProps = {
  greeting?: string
}

export function OverviewPage({
  greeting = 'Good Morning Super Admin 👋',
}: OverviewPageProps) {
  return (
    <div className={styles.page}>
      <h1 className={styles.greeting}>{greeting}</h1>

      <div className={styles.stats}>
        {overviewStats.map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </div>

      <AlertBanner />

      <div className={styles.charts}>
        <PickupTrendsChart />
        <WasteDistributionChart />
      </div>
    </div>
  )
}
