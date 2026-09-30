export type StatCardData = {
  label: string
  value: string
  valueColor: 'gold' | 'green'
}

export type PickupTrendPoint = {
  date: string
  completed: number
  pending: number
}

export type WasteTypeSlice = {
  name: string
  value: number
  color: string
}

export const overviewStats: StatCardData[] = [
  { label: 'Total Facilities', value: '18', valueColor: 'gold' },
  { label: 'Total Residents', value: '6789', valueColor: 'gold' },
  { label: 'Total Drivers', value: '124', valueColor: 'green' },
  { label: 'Total Pickups', value: '218', valueColor: 'gold' },
]

export const pickupTrends: PickupTrendPoint[] = [
  { date: '1 Mar', completed: 420, pending: 80 },
  { date: '2 Mar', completed: 510, pending: 140 },
  { date: '3 Mar', completed: 390, pending: 60 },
  { date: '4 Mar', completed: 560, pending: 180 },
  { date: '5 Mar', completed: 470, pending: 110 },
  { date: '6 Mar', completed: 530, pending: 95 },
  { date: '7 Mar', completed: 490, pending: 150 },
]

export type PickupRange = 'daily' | 'weekly' | 'monthly'

export const pickupTrendsByRange: Record<PickupRange, PickupTrendPoint[]> = {
  daily: [
    { date: '6 AM', completed: 40, pending: 12 },
    { date: '9 AM', completed: 95, pending: 28 },
    { date: '12 PM', completed: 150, pending: 45 },
    { date: '3 PM', completed: 180, pending: 38 },
    { date: '6 PM', completed: 130, pending: 52 },
    { date: '9 PM', completed: 70, pending: 22 },
  ],
  weekly: pickupTrends,
  monthly: [
    { date: 'Week 1', completed: 320, pending: 90 },
    { date: 'Week 2', completed: 410, pending: 120 },
    { date: 'Week 3', completed: 380, pending: 75 },
    { date: 'Week 4', completed: 460, pending: 140 },
  ],
}

export const PICKUP_RANGE_OPTIONS: { value: PickupRange; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
]

export const wasteDistribution: WasteTypeSlice[] = [
  { name: 'General', value: 52, color: '#3C7A4E' },
  { name: 'Recycling', value: 20, color: '#E8A93C' },
  { name: 'Canal Waste', value: 18, color: '#C15B3C' },
  { name: 'Maintenance', value: 10, color: '#CECECE' },
]

export const criticalAlerts = {
  count: 3,
  message: 'Sensors need attention',
}
