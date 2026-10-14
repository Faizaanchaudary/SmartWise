import { useEffect, useState } from 'react'
import { AlertBanner } from '@/features/dashboard/components/AlertBanner'
import { PickupTrendsChart } from '@/features/dashboard/components/PickupTrendsChart'
import { StatCard } from '@/features/dashboard/components/StatCard'
import { WasteDistributionChart } from '@/features/dashboard/components/WasteDistributionChart'
import type { StatCardData } from '@/features/dashboard/data/overview'
import { getOverviewStats } from '@/services/firestore/overview.service'
import styles from './OverviewPage.module.css'

type OverviewPageProps = {
  greeting?: string
}

export function OverviewPage({
  greeting = 'Good Morning Super Admin 👋',
}: OverviewPageProps) {
  const [stats, setStats] = useState<StatCardData[]>([])
  const [alertCount, setAlertCount] = useState(0)
  const [alertMessage, setAlertMessage] = useState('Sensors need attention')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const data = await getOverviewStats()
        if (cancelled) return
        setStats([
          {
            label: 'Total Facilities',
            value: String(data.totalFacilities),
            valueColor: 'gold',
          },
          {
            label: 'Total Residents',
            value: String(data.totalResidents),
            valueColor: 'gold',
          },
          {
            label: 'Total Drivers',
            value: String(data.totalDrivers),
            valueColor: 'green',
          },
          {
            label: 'Total Pickups',
            value: String(data.totalPickups),
            valueColor: 'gold',
          },
        ])
        setAlertCount(data.criticalAlerts)
        setAlertMessage(data.criticalAlertsMessage)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className={styles.page}>
      <h1 className={styles.greeting}>{greeting}</h1>

      <div className={styles.stats}>
        {(loading
          ? [
              { label: 'Total Facilities', value: '—', valueColor: 'gold' as const },
              { label: 'Total Residents', value: '—', valueColor: 'gold' as const },
              { label: 'Total Drivers', value: '—', valueColor: 'green' as const },
              { label: 'Total Pickups', value: '—', valueColor: 'gold' as const },
            ]
          : stats
        ).map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </div>

      <AlertBanner count={alertCount} message={alertMessage} />

      <div className={styles.charts}>
        <PickupTrendsChart />
        <WasteDistributionChart />
      </div>
    </div>
  )
}
