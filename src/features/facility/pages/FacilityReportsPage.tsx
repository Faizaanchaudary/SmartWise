import { PageHeader } from '@/components/ui'
import { AlertBanner } from '@/features/dashboard/components/AlertBanner'
import { PickupTrendsChart } from '@/features/dashboard/components/PickupTrendsChart'
import { StatCard } from '@/features/dashboard/components/StatCard'
import { WasteDistributionChart } from '@/features/dashboard/components/WasteDistributionChart'
import { overviewStats } from '@/features/dashboard/data/overview'
import overviewStyles from '@/features/dashboard/pages/OverviewPage.module.css'
import styles from '@/styles/ManagementPage.module.css'

export function FacilityReportsPage() {
  return (
    <div className={styles.page}>
      <PageHeader
        title="Facility Reports"
        subtitle="View detailed reports and analytics."
      />

      <div className={overviewStyles.stats}>
        {overviewStats.map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </div>

      <div style={{ marginTop: 20 }}>
        <AlertBanner />
      </div>

      <div className={overviewStyles.charts} style={{ marginTop: 20 }}>
        <PickupTrendsChart />
        <WasteDistributionChart />
      </div>
    </div>
  )
}
