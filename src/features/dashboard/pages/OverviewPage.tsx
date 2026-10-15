import { useEffect, useMemo, useState } from 'react'
import { PageLoader } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { AlertBanner } from '@/features/dashboard/components/AlertBanner'
import { PickupTrendsChart } from '@/features/dashboard/components/PickupTrendsChart'
import { StatCard } from '@/features/dashboard/components/StatCard'
import { WasteDistributionChart } from '@/features/dashboard/components/WasteDistributionChart'
import type { StatCardData } from '@/features/dashboard/data/overview'
import { getOverviewStats } from '@/services/firestore/overview.service'
import { getTimeOfDayGreeting, resolveDisplayName } from '@/utils/userDisplay'
import styles from './OverviewPage.module.css'

type OverviewPageProps = {
  greeting?: string
}

export function OverviewPage({ greeting }: OverviewPageProps) {
  const { profile, user } = useAuth()
  const [stats, setStats] = useState<StatCardData[]>([])
  const [alertCount, setAlertCount] = useState(0)
  const [alertMessage, setAlertMessage] = useState('Sensors need attention')
  const [loading, setLoading] = useState(true)

  const resolvedGreeting = useMemo(() => {
    if (greeting) return greeting
    const name = resolveDisplayName({
      displayName: profile?.displayName || user?.displayName,
      email: profile?.email ?? user?.email,
      fallback: 'there',
    })
    return `${getTimeOfDayGreeting()} ${name} 👋`
  }, [greeting, profile?.displayName, profile?.email, user?.displayName, user?.email])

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

  if (loading) {
    return (
      <div className={styles.page}>
        <h1 className={styles.greeting}>{resolvedGreeting}</h1>
        <PageLoader label="Loading overview" />
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.greeting}>{resolvedGreeting}</h1>

      <div className={styles.stats}>
        {stats.map((stat) => (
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
