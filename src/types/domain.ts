export type EntityStatus = 'active' | 'inactive'
export type OnlineStatus = 'online' | 'offline'
export type WasteType = 'General' | 'Recycling' | 'Canal Waste' | 'Maintenance'
export type UserRoleLabel =
  | 'Super Admin'
  | 'Facility Admin'
  | 'Resident'
  | 'Driver'

export type PickupStatus =
  | 'pending'
  | 'assigned'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'declined'

export type Institution = {
  id: string
  name: string
  nameLower: string
  location: string
  facilityAdmin: string
  facilityAdminId?: string | null
  residents: number
  status: EntityStatus
  createdAt?: string
  updatedAt?: string
}

export type Driver = {
  id: string
  name: string
  nameLower: string
  phone: string
  email: string
  facility: string
  facilityId: string | null
  status: EntityStatus
  authUid?: string | null
  isOnline?: boolean
  rating?: number
  truckNumber?: string
  truckPlate?: string
  shiftStart?: string
  shiftEnd?: string
  earningsToday?: number
  jobsToday?: number
  completedToday?: number
  photoUrl?: string | null
  createdAt?: string
  updatedAt?: string
}

export type Sensor = {
  id: string
  sensorId: string
  sensorIdLower: string
  location: string
  battery: string
  batteryPercent: number
  batteryVoltage?: number | null
  /** Live fill level 0–100 from Sensoneo (or manual). */
  fillPercent?: number | null
  binFillPercent?: number | null
  /** Sensoneo / hardware device id used for API matching. */
  externalDeviceId?: string | null
  provider?: 'sensoneo' | 'manual' | string | null
  status: OnlineStatus
  enabled: boolean
  facilityId: string | null
  facility?: string
  lastSyncedAt?: string | null
  lastMeasuredAt?: string | { seconds?: number; toDate?: () => Date } | null
  lastMeasuredAtUtc?: string | null
  createdAt?: string
  updatedAt?: string
}

export type AppUser = {
  id: string
  name: string
  nameLower: string
  displayName?: string | null
  email: string
  emailLower: string
  role: 'super_admin' | 'facility_admin' | 'resident' | 'driver'
  roleLabel?: UserRoleLabel
  status: EntityStatus
  facilityId: string | null
  residentId?: string | null
  driverId?: string | null
  phone?: string | null
  dateOfBirth?: string | null
  photoUrl?: string | null
  createdAt?: string
  updatedAt?: string
}

export type Resident = {
  id: string
  name: string
  nameLower: string
  contact: string
  apartment: string
  building: string
  status: EntityStatus
  facilityId: string
  /** Firestore sensor doc id or sensorId linked to this home bin. */
  binSensorId?: string | null
  authUid?: string | null
  createdAt?: string
  updatedAt?: string
}

export type PickupRequest = {
  id: string
  requestId: string
  address: string
  wasteType: WasteType | string
  driverName: string
  driverId?: string | null
  date: string
  status: EntityStatus | PickupStatus
  facilityId: string | null
  residentId?: string | null
  createdByUid?: string | null
  apartment?: string
  building?: string
  phone?: string
  residentName?: string
  binFillPercent?: number
  etaMinutes?: number | null
  requestedAt?: string
  assignedAt?: string
  startedAt?: string
  completedAt?: string
  cancelledAt?: string
  declinedAt?: string
  feedbackRating?: number | null
  feedbackComment?: string | null
  createdAt?: string
  updatedAt?: string
}

export type Review = {
  id: string
  pickupId?: string
  residentId: string
  driverId?: string | null
  rating: number
  comment?: string
  createdByUid: string
  facilityId?: string | null
  createdAt?: string
  updatedAt?: string
}

export type Announcement = {
  id: string
  title: string
  titleLower: string
  message: string
  audience: string
  status: EntityStatus
  facilityId: string | null
  createdAt?: string
  updatedAt?: string
}

export type MonitoredDriver = {
  id: string
  name: string
  nameLower: string
  location: string
  currentJob: string
  status: OnlineStatus
  enabled: boolean
  facilityId: string | null
  driverId?: string | null
  createdAt?: string
  updatedAt?: string
}

export type Alert = {
  id: string
  severity: 'critical' | 'warning' | 'info'
  type: string
  message: string
  status: 'active' | 'resolved'
  facilityId: string | null
  createdAt?: string
}

export type OverviewStats = {
  totalFacilities: number
  totalResidents: number
  totalDrivers: number
  totalPickups: number
  criticalAlerts: number
  criticalAlertsMessage: string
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

export type PageResult<T> = {
  items: T[]
  nextCursor: string | null
  hasMore: boolean
  total?: number
}
