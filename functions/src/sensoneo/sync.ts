import {
  FieldValue,
  getFirestore,
  type DocumentReference,
  type QueryDocumentSnapshot,
} from 'firebase-admin/firestore'
import { logger } from 'firebase-functions'
import { getSensoneoConfig } from './config'
import type { SensoneoReading, SensoneoSyncResult } from './types'

async function findSensorDocs(reading: SensoneoReading) {
  const db = getFirestore()
  const candidates = [
    reading.deviceId,
    reading.containerCode,
    reading.containerId != null ? String(reading.containerId) : undefined,
  ].filter((v): v is string => Boolean(v && v.trim()))

  for (const key of [...new Set(candidates)]) {
    const byExternal = await db
      .collection('sensors')
      .where('externalDeviceId', '==', key)
      .limit(5)
      .get()
    if (!byExternal.empty) return byExternal.docs

    const bySensorId = await db
      .collection('sensors')
      .where('sensorId', '==', key)
      .limit(5)
      .get()
    if (!bySensorId.empty) return bySensorId.docs

    const byIdLower = await db
      .collection('sensors')
      .where('sensorIdLower', '==', key.toLowerCase())
      .limit(5)
      .get()
    if (!byIdLower.empty) return byIdLower.docs

    const byContainerCode = await db
      .collection('sensors')
      .where('containerCode', '==', key)
      .limit(5)
      .get()
    if (!byContainerCode.empty) return byContainerCode.docs
  }

  return []
}

async function notifyFillThreshold(input: {
  sensorId: string
  sensorDocId: string
  location: string
  facilityId: string | null
  fillPercent: number
  previousFill: number | null
  almostFull: number
  full: number
}): Promise<number> {
  const crossedAlmost =
    input.previousFill != null &&
    input.previousFill < input.almostFull &&
    input.fillPercent >= input.almostFull
  const crossedFull =
    input.previousFill != null &&
    input.previousFill < input.full &&
    input.fillPercent >= input.full

  // First reading at/above threshold still notifies (no previous value).
  const firstAlmost =
    input.previousFill == null && input.fillPercent >= input.almostFull
  const firstFull =
    input.previousFill == null && input.fillPercent >= input.full

  if (!crossedAlmost && !crossedFull && !firstAlmost && !firstFull) {
    return 0
  }

  const isFull = crossedFull || firstFull || input.fillPercent >= input.full
  const title = isFull ? 'Bin Full' : 'Bin Almost Full'
  const message = isFull
    ? `${input.sensorId} at ${input.location} is ${input.fillPercent}% full. Dispatch a pickup.`
    : `${input.sensorId} at ${input.location} reached ${input.fillPercent}% fill.`

  const db = getFirestore()
  let notified = 0

  // Facility staff / drivers
  await db.collection('notifications').add({
    title,
    message,
    type: isFull ? 'critical' : 'warning',
    audience: 'drivers',
    facilityId: input.facilityId,
    sensorId: input.sensorDocId,
    fillPercent: input.fillPercent,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  })
  notified += 1

  // Linked residents (home bins)
  const ids = [...new Set([input.sensorDocId, input.sensorId].filter(Boolean))]
  const residents =
    ids.length === 1
      ? await db
          .collection('residents')
          .where('binSensorId', '==', ids[0])
          .limit(20)
          .get()
      : await db
          .collection('residents')
          .where('binSensorId', 'in', ids)
          .limit(20)
          .get()

  for (const resident of residents.docs) {
    const authUid = resident.get('authUid')
    if (typeof authUid !== 'string' || !authUid) continue
    await db.collection('notifications').add({
      title,
      message: `Your bin is ${input.fillPercent}% full. Request a pickup when ready.`,
      type: isFull ? 'critical' : 'warning',
      audience: 'resident',
      userId: authUid,
      facilityId: resident.get('facilityId') ?? input.facilityId,
      sensorId: input.sensorDocId,
      residentId: resident.id,
      fillPercent: input.fillPercent,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    notified += 1
  }

  return notified
}

function previousFillOf(doc: QueryDocumentSnapshot): number | null {
  const raw = doc.get('fillPercent') ?? doc.get('binFillPercent')
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null
  return raw > 1 ? raw : raw * 100
}

async function upsertReading(
  reading: SensoneoReading,
  result: SensoneoSyncResult,
): Promise<void> {
  const config = getSensoneoConfig()
  const db = getFirestore()
  const matches = await findSensorDocs(reading)

  let docs = matches
  if (docs.length === 0) {
    if (!config.autoCreateSensors) {
      result.unmatched.push(reading.deviceId)
      return
    }
    // Stable doc id = Sensoneo sensorId so residents.binSensorId can match.
    const ref = db.collection('sensors').doc(reading.deviceId)
    await ref.set({
      sensorId: reading.deviceId,
      sensorIdLower: reading.deviceId.toLowerCase(),
      externalDeviceId: reading.deviceId,
      containerCode: reading.containerCode || null,
      containerId: reading.containerId ?? null,
      location: reading.containerCode
        ? `Container ${reading.containerCode}`
        : 'Unassigned bin',
      battery:
        reading.batteryPercent != null
          ? `${reading.batteryPercent}%`
          : reading.batteryVoltage != null
            ? `${reading.batteryVoltage}V`
            : '',
      batteryPercent: reading.batteryPercent ?? 0,
      batteryVoltage: reading.batteryVoltage ?? null,
      fillPercent: reading.fillPercent,
      binFillPercent: reading.fillPercent,
      status: reading.online === false ? 'offline' : 'online',
      enabled: true,
      provider: 'sensoneo',
      facilityId: config.defaultFacilityId || null,
      facility: null,
      predictionFullAt: reading.predictionFullAt || null,
      lastSyncedAt: FieldValue.serverTimestamp(),
      lastMeasuredAt: reading.measuredAt || null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    result.created += 1
    result.matched += 1
    const createdSnap = await ref.get()
    docs = [createdSnap as QueryDocumentSnapshot]
  } else {
    result.matched += 1
  }

  for (const doc of docs) {
    const prev = previousFillOf(doc)
    const batteryPercent =
      reading.batteryPercent ??
      (typeof doc.get('batteryPercent') === 'number'
        ? doc.get('batteryPercent')
        : 0)
    const status =
      reading.online === false
        ? 'offline'
        : reading.online === true
          ? 'online'
          : doc.get('status') === 'offline'
            ? 'offline'
            : 'online'

    const payload: Record<string, unknown> = {
      fillPercent: reading.fillPercent,
      binFillPercent: reading.fillPercent,
      batteryPercent,
      battery:
        reading.batteryPercent != null
          ? `${reading.batteryPercent}%`
          : reading.batteryVoltage != null
            ? `${reading.batteryVoltage}V`
            : `${batteryPercent}%`,
      status,
      provider: 'sensoneo',
      externalDeviceId: doc.get('externalDeviceId') || reading.deviceId,
      lastSyncedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }
    if (reading.measuredAt) payload.lastMeasuredAt = reading.measuredAt
    if (reading.temperatureC != null) {
      payload.temperatureC = reading.temperatureC
    }
    if (reading.batteryVoltage != null) {
      payload.batteryVoltage = reading.batteryVoltage
    }
    if (reading.containerCode) payload.containerCode = reading.containerCode
    if (reading.containerId != null) payload.containerId = reading.containerId
    if (reading.predictionFullAt) {
      payload.predictionFullAt = reading.predictionFullAt
    }

    await (doc.ref as DocumentReference).update(payload)
    result.updated += 1

    try {
      result.notified += await notifyFillThreshold({
        sensorId: String(doc.get('sensorId') || reading.deviceId),
        sensorDocId: doc.id,
        location: String(doc.get('location') || 'bin'),
        facilityId: (doc.get('facilityId') as string | null) ?? null,
        fillPercent: reading.fillPercent,
        previousFill: prev,
        almostFull: config.almostFullPercent,
        full: config.fullPercent,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      result.errors.push(`notify:${reading.deviceId}:${message}`)
      logger.error('Fill threshold notify failed', {
        deviceId: reading.deviceId,
        error: message,
      })
    }
  }
}

/** Apply normalized Sensoneo readings into Firestore sensors + notifications. */
export async function applySensoneoReadings(
  readings: SensoneoReading[],
): Promise<SensoneoSyncResult> {
  const result: SensoneoSyncResult = {
    matched: 0,
    updated: 0,
    created: 0,
    notified: 0,
    unmatched: [],
    errors: [],
  }

  for (const reading of readings) {
    try {
      await upsertReading(reading, result)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      result.errors.push(`${reading.deviceId}:${message}`)
      logger.error('Sensoneo reading upsert failed', {
        deviceId: reading.deviceId,
        error: message,
      })
    }
  }

  return result
}
