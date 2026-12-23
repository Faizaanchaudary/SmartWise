import { where, type QueryConstraint } from 'firebase/firestore'
import type {
  Announcement,
  AppUser,
  Driver,
  Institution,
  MonitoredDriver,
  PickupRequest,
  Resident,
  Sensor,
} from '@/types/domain'
import { createDoc, deleteDocById, updateDocById } from './crud'
import {
  clearCursors,
  listPage,
  prefixSearchConstraints,
  DEFAULT_PAGE_SIZE,
} from './pagination'

export { DEFAULT_PAGE_SIZE }

type ListArgs = {
  search?: string
  cursor?: string | null
  pageSize?: number
  facilityId?: string | null
  withTotal?: boolean
}

function facilityFilter(facilityId?: string | null): QueryConstraint[] {
  if (!facilityId) return []
  return [where('facilityId', '==', facilityId)]
}

function searchOrder(field: string, search?: string) {
  return search?.trim()
    ? { orderField: field, orderDirection: 'asc' as const }
    : { orderField: 'createdAt', orderDirection: 'desc' as const }
}

/* ── Institutions ── */
export async function listInstitutions(args: ListArgs = {}) {
  const order = searchOrder('nameLower', args.search)
  return listPage<Institution>({
    collectionName: 'institutions',
    cursorKey: args.cursor,
    pageSize: args.pageSize,
    withTotal: args.withTotal,
    ...order,
    filters: prefixSearchConstraints('nameLower', args.search ?? ''),
  })
}

export async function createInstitution(
  data: Omit<Institution, 'id' | 'nameLower' | 'createdAt' | 'updatedAt'>,
) {
  return createDoc('institutions', {
    ...data,
    nameLower: data.name.toLowerCase(),
  })
}

export async function updateInstitution(
  id: string,
  data: Partial<Institution>,
) {
  const payload = { ...data }
  if (data.name) payload.nameLower = data.name.toLowerCase()
  await updateDocById('institutions', id, payload)
}

export async function deleteInstitution(id: string) {
  await deleteDocById('institutions', id)
}

/* ── Drivers ── */
export async function listDrivers(args: ListArgs = {}) {
  const order = searchOrder('nameLower', args.search)
  return listPage<Driver>({
    collectionName: 'drivers',
    cursorKey: args.cursor,
    pageSize: args.pageSize,
    withTotal: args.withTotal,
    ...order,
    filters: [
      ...facilityFilter(args.facilityId),
      ...prefixSearchConstraints('nameLower', args.search ?? ''),
    ],
  })
}

export async function createDriver(
  data: Omit<Driver, 'id' | 'nameLower' | 'createdAt' | 'updatedAt'>,
) {
  clearCursors('drivers:')
  return createDoc('drivers', {
    ...data,
    nameLower: data.name.toLowerCase(),
  })
}

export async function updateDriver(id: string, data: Partial<Driver>) {
  const payload = { ...data }
  if (data.name) payload.nameLower = data.name.toLowerCase()
  await updateDocById('drivers', id, payload)
}

export async function deleteDriver(id: string) {
  await deleteDocById('drivers', id)
}

/* ── Sensors ── */
export async function listSensors(args: ListArgs = {}) {
  const order = searchOrder('sensorIdLower', args.search)
  return listPage<Sensor>({
    collectionName: 'sensors',
    cursorKey: args.cursor,
    pageSize: args.pageSize,
    withTotal: args.withTotal,
    ...order,
    filters: [
      ...facilityFilter(args.facilityId),
      ...prefixSearchConstraints('sensorIdLower', args.search ?? ''),
    ],
  })
}

export async function createSensor(
  data: Omit<
    Sensor,
    'id' | 'sensorIdLower' | 'batteryPercent' | 'createdAt' | 'updatedAt'
  > & { batteryPercent?: number },
) {
  const batteryPercent =
    data.batteryPercent ??
    (String(data.battery).includes('%')
      ? Number.parseInt(String(data.battery).replace('%', ''), 10) || 0
      : 0)
  const fillPercent =
    typeof data.fillPercent === 'number' ? data.fillPercent : null
  return createDoc('sensors', {
    ...data,
    batteryPercent,
    fillPercent,
    binFillPercent: fillPercent,
    externalDeviceId: data.externalDeviceId?.trim() || data.sensorId,
    provider: data.provider || 'manual',
    sensorIdLower: data.sensorId.toLowerCase(),
  })
}

export async function updateSensor(id: string, data: Partial<Sensor>) {
  const payload: Partial<Sensor> & { binFillPercent?: number | null } = {
    ...data,
  }
  if (data.sensorId) payload.sensorIdLower = data.sensorId.toLowerCase()
  if (data.battery && String(data.battery).includes('%')) {
    payload.batteryPercent =
      Number.parseInt(String(data.battery).replace('%', ''), 10) || 0
  }
  if (typeof data.fillPercent === 'number') {
    payload.binFillPercent = data.fillPercent
  }
  if (data.externalDeviceId !== undefined) {
    payload.externalDeviceId = data.externalDeviceId?.trim() || null
  }
  await updateDocById('sensors', id, payload)
}

export async function deleteSensor(id: string) {
  await deleteDocById('sensors', id)
}

/* ── Users (profiles) ── */
export async function listUsers(args: ListArgs = {}) {
  const order = searchOrder('nameLower', args.search)
  return listPage<AppUser>({
    collectionName: 'users',
    cursorKey: args.cursor,
    pageSize: args.pageSize,
    withTotal: args.withTotal,
    ...order,
    filters: prefixSearchConstraints('nameLower', args.search ?? ''),
  })
}

export async function updateUserProfile(id: string, data: Partial<AppUser>) {
  const payload: Partial<AppUser> = { ...data }
  if (data.name) payload.nameLower = data.name.toLowerCase()
  if (data.email) payload.emailLower = data.email.toLowerCase()
  await updateDocById('users', id, payload)
}

export async function deleteUserProfile(id: string) {
  await deleteDocById('users', id)
}

/* ── Residents ── */
export async function listResidents(args: ListArgs = {}) {
  const order = searchOrder('nameLower', args.search)
  return listPage<Resident>({
    collectionName: 'residents',
    cursorKey: args.cursor,
    pageSize: args.pageSize,
    withTotal: args.withTotal,
    ...order,
    filters: [
      ...facilityFilter(args.facilityId),
      ...prefixSearchConstraints('nameLower', args.search ?? ''),
    ],
  })
}

export async function createResident(
  data: Omit<Resident, 'id' | 'nameLower' | 'createdAt' | 'updatedAt'>,
) {
  return createDoc('residents', {
    ...data,
    nameLower: data.name.toLowerCase(),
  })
}

export async function updateResident(id: string, data: Partial<Resident>) {
  const payload = { ...data }
  if (data.name) payload.nameLower = data.name.toLowerCase()
  await updateDocById('residents', id, payload)
}

export async function deleteResident(id: string) {
  await deleteDocById('residents', id)
}

/* ── Pickup requests ── */
export async function listPickupRequests(args: ListArgs = {}) {
  return listPage<PickupRequest>({
    collectionName: 'pickupRequests',
    cursorKey: args.cursor,
    pageSize: args.pageSize,
    withTotal: args.withTotal,
    filters: facilityFilter(args.facilityId),
  })
}

export async function createPickupRequest(
  data: Omit<PickupRequest, 'id' | 'createdAt' | 'updatedAt'>,
) {
  return createDoc('pickupRequests', data)
}

export async function updatePickupRequest(
  id: string,
  data: Partial<PickupRequest>,
) {
  await updateDocById('pickupRequests', id, data)
}

export async function deletePickupRequest(id: string) {
  await deleteDocById('pickupRequests', id)
}

/* ── Announcements ── */
export async function listAnnouncements(args: ListArgs = {}) {
  const order = searchOrder('titleLower', args.search)
  return listPage<Announcement>({
    collectionName: 'announcements',
    cursorKey: args.cursor,
    pageSize: args.pageSize,
    withTotal: args.withTotal,
    ...order,
    filters: [
      ...facilityFilter(args.facilityId),
      ...prefixSearchConstraints('titleLower', args.search ?? ''),
    ],
  })
}

export async function createAnnouncement(
  data: Omit<Announcement, 'id' | 'titleLower' | 'createdAt' | 'updatedAt'>,
) {
  return createDoc('announcements', {
    ...data,
    titleLower: data.title.toLowerCase(),
  })
}

export async function updateAnnouncement(
  id: string,
  data: Partial<Announcement>,
) {
  const payload = { ...data }
  if (data.title) payload.titleLower = data.title.toLowerCase()
  await updateDocById('announcements', id, payload)
}

export async function deleteAnnouncement(id: string) {
  await deleteDocById('announcements', id)
}

/* ── Driver monitoring ── */
export async function listMonitoredDrivers(args: ListArgs = {}) {
  const order = searchOrder('nameLower', args.search)
  return listPage<MonitoredDriver>({
    collectionName: 'driverMonitoring',
    cursorKey: args.cursor,
    pageSize: args.pageSize,
    withTotal: args.withTotal,
    ...order,
    filters: [
      ...facilityFilter(args.facilityId),
      ...prefixSearchConstraints('nameLower', args.search ?? ''),
    ],
  })
}

export async function createMonitoredDriver(
  data: Omit<MonitoredDriver, 'id' | 'nameLower' | 'createdAt' | 'updatedAt'>,
) {
  return createDoc('driverMonitoring', {
    ...data,
    nameLower: data.name.toLowerCase(),
  })
}

export async function updateMonitoredDriver(
  id: string,
  data: Partial<MonitoredDriver>,
) {
  const payload = { ...data }
  if (data.name) payload.nameLower = data.name.toLowerCase()
  await updateDocById('driverMonitoring', id, payload)
}

export async function deleteMonitoredDriver(id: string) {
  await deleteDocById('driverMonitoring', id)
}
