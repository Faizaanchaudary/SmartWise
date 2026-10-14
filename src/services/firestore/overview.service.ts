import { doc, getDoc } from 'firebase/firestore'
import { CHART_COLORS } from '@/constants'
import { db } from '@/lib/firebase'
import type {
  OverviewStats,
  PickupTrendPoint,
  WasteTypeSlice,
} from '@/types/domain'

const DEFAULT_STATS: OverviewStats = {
  totalFacilities: 0,
  totalResidents: 0,
  totalDrivers: 0,
  totalPickups: 0,
  criticalAlerts: 0,
  criticalAlertsMessage: 'Sensors need attention',
}

export async function getOverviewStats(): Promise<OverviewStats> {
  const snap = await getDoc(doc(db, 'stats', 'overview'))
  if (!snap.exists()) return DEFAULT_STATS
  return { ...DEFAULT_STATS, ...(snap.data() as Partial<OverviewStats>) }
}

export async function getPickupTrends(
  range: 'daily' | 'weekly' | 'monthly' = 'weekly',
): Promise<PickupTrendPoint[]> {
  const snap = await getDoc(doc(db, 'stats', `pickupTrends_${range}`))
  if (!snap.exists()) return []
  const data = snap.data()
  return (data.points as PickupTrendPoint[]) ?? []
}

export async function getWasteDistribution(): Promise<WasteTypeSlice[]> {
  const snap = await getDoc(doc(db, 'stats', 'wasteDistribution'))
  if (!snap.exists()) {
    return [
      { name: 'General', value: 52, color: CHART_COLORS.general },
      { name: 'Recycling', value: 20, color: CHART_COLORS.recycling },
      { name: 'Canal Waste', value: 18, color: CHART_COLORS.canalWaste },
      { name: 'Maintenance', value: 10, color: CHART_COLORS.maintenance },
    ]
  }
  return (snap.data().slices as WasteTypeSlice[]) ?? []
}
