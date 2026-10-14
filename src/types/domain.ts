export type EntityStatus = 'active' | 'inactive'
export type OnlineStatus = 'online' | 'offline'
export type WasteType = 'General' | 'Recycling' | 'Canal Waste' | 'Maintenance'
export type UserRoleLabel = 'Super Admin' | 'Facility Admin'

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
  status: OnlineStatus
  enabled: boolean
  facilityId: string | null
  facility?: string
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
  role: 'super_admin' | 'facility_admin'
  roleLabel?: UserRoleLabel
  status: EntityStatus
  facilityId: string | null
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
  status: EntityStatus | 'pending' | 'completed' | 'cancelled'
  facilityId: string | null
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
