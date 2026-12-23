import {
  FieldValue,
  Timestamp,
  getFirestore,
  type DocumentReference,
  type QueryDocumentSnapshot,
} from 'firebase-admin/firestore'
import { logger } from 'firebase-functions'
import { getSensoneoConfig } from './config'
import {
  LIVE_CONTAINER_ID,
  LIVE_SENSOR_ID,
  LIVE_SENSOR_LOCATION,
  TEST_SENSOR_IDS,
  batteryPercentFrom,
  formatBatteryLabel,
  isTestSensorId,
  parseUtcDate,
} from './normalize'
import type { SensoneoReading, SensoneoSyncResult } from './types'

async function findSensorDocs(reading: SensoneoReading) {
  const db = getFirestore()
  const candidates = [
    reading.deviceId,
    reading.containerCode,
    reading.containerId != null ? String(reading.containerId) : undefined,
  ].filter((v): v is string => Boolean(v && v.trim()))

  for (const key of [...new Set(candidates)]) {
    const byDoc = await db.collection('sensors').doc(key).get()
    if (byDoc.exists) return [byDoc as QueryDocumentSnapshot]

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
    const isLive =
      reading.deviceId === (config.liveSensorId || LIVE_SENSOR_ID) ||
      reading.containerId === LIVE_CONTAINER_ID
    if (!config.autoCreateSensors && !isLive) {
      result.unmatched.push(reading.deviceId)
      return
    }
    // Stable doc id = Sensoneo sensorId so residents.binSensorId can match.
    const ref = db.collection('sensors').doc(reading.deviceId)
    const batteryPercent =
      batteryPercentFrom({
        batteryPercent: reading.batteryPercent,
        batteryVoltage: reading.batteryVoltage,
      }) ?? 0
    const measuredAt = parseUtcDate(reading.measuredAt)
    await ref.set({
      sensorId: reading.deviceId,
      sensorIdLower: reading.deviceId.toLowerCase(),
      externalDeviceId: reading.deviceId,
      containerCode: reading.containerCode || null,
      containerId: reading.containerId ?? null,
      location: isLive
        ? config.liveSensorLocation || LIVE_SENSOR_LOCATION
        : reading.containerCode
          ? `Container ${reading.containerCode}`
          : 'Unassigned bin',
      battery: formatBatteryLabel({
        batteryPercent,
        batteryVoltage: reading.batteryVoltage,
      }),
      batteryPercent,
      batteryVoltage: reading.batteryVoltage ?? null,
      fillPercent: reading.fillPercent,
      binFillPercent: reading.fillPercent,
      status: reading.online === false ? 'offline' : 'online',
      enabled: true,
      provider: 'sensoneo',
      facilityId: config.defaultFacilityId || null,
      facility: 'Maple Senior Living',
      predictionFullAt: reading.predictionFullAt || null,
      lastSyncedAt: FieldValue.serverTimestamp(),
      lastMeasuredAt: measuredAt ? Timestamp.fromDate(measuredAt) : null,
      lastMeasuredAtUtc: measuredAt ? measuredAt.toISOString() : null,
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
    const storedVoltage =
      reading.batteryVoltage ??
      (typeof doc.get('batteryVoltage') === 'number'
        ? (doc.get('batteryVoltage') as number)
        : undefined)
    const batteryPercent =
      batteryPercentFrom({
        batteryPercent:
          reading.batteryPercent ??
          (typeof doc.get('batteryPercent') === 'number'
            ? (doc.get('batteryPercent') as number)
            : undefined),
        batteryVoltage: storedVoltage ?? reading.batteryVoltage,
      }) ?? 0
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
      battery: formatBatteryLabel({
        batteryPercent,
        batteryVoltage: storedVoltage,
      }) || `${batteryPercent}%`,
      status,
      provider: 'sensoneo',
      externalDeviceId: doc.get('externalDeviceId') || reading.deviceId,
      lastSyncedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }
    const measuredAt = parseUtcDate(reading.measuredAt)
    if (measuredAt) {
      payload.lastMeasuredAt = Timestamp.fromDate(measuredAt)
      payload.lastMeasuredAtUtc = measuredAt.toISOString()
    }
    if (
      reading.deviceId === (config.liveSensorId || LIVE_SENSOR_ID) ||
      reading.containerId === LIVE_CONTAINER_ID
    ) {
      payload.location = config.liveSensorLocation || LIVE_SENSOR_LOCATION
      payload.facility = 'Maple Senior Living'
      payload.facilityId = config.defaultFacilityId || 'inst_maple'
    }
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

  try {
    await reconcileLiveSensor()
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    result.errors.push(`reconcile:${message}`)
    logger.error('Live sensor reconcile failed', { error: message })
  }

  return result
}

/** Delete demo bins, relink Maple residents, and backfill battery/timestamps. */
export async function reconcileLiveSensor(): Promise<{
  deleted: number
  relinked: number
  repaired: number
}> {
  const db = getFirestore()
  const config = getSensoneoConfig()
  const liveId = config.liveSensorId || LIVE_SENSOR_ID
  let deleted = 0
  let relinked = 0
  let repaired = 0

  for (const id of TEST_SENSOR_IDS) {
    const ref = db.collection('sensors').doc(id)
    const snap = await ref.get()
    if (snap.exists) {
      await ref.delete()
      deleted += 1
    }
  }

  const leftover = await db.collection('sensors').limit(200).get()
  for (const doc of leftover.docs) {
    const sensorId = String(doc.get('sensorId') || doc.id)
    if (isTestSensorId(doc.id) || isTestSensorId(sensorId)) {
      await doc.ref.delete()
      deleted += 1
    }
  }

  const liveRef = db.collection('sensors').doc(liveId)
  const liveSnap = await liveRef.get()
  if (!liveSnap.exists) {
    await liveRef.set({
      sensorId: liveId,
      sensorIdLower: liveId.toLowerCase(),
      externalDeviceId: liveId,
      containerId: LIVE_CONTAINER_ID,
      location: config.liveSensorLocation || LIVE_SENSOR_LOCATION,
      battery: '',
      batteryPercent: 0,
      fillPercent: 0,
      binFillPercent: 0,
      status: 'online',
      enabled: true,
      provider: 'sensoneo',
      facilityId: config.defaultFacilityId || 'inst_maple',
      facility: 'Maple Senior Living',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
  } else {
    const voltage =
      typeof liveSnap.get('batteryVoltage') === 'number'
        ? (liveSnap.get('batteryVoltage') as number)
        : undefined
    const percent = batteryPercentFrom({
      batteryPercent:
        typeof liveSnap.get('batteryPercent') === 'number'
          ? (liveSnap.get('batteryPercent') as number)
          : undefined,
      batteryVoltage: voltage,
    })
    const measured = parseUtcDate(
      liveSnap.get('lastMeasuredAtUtc') ?? liveSnap.get('lastMeasuredAt'),
    )
    const patch: Record<string, unknown> = {
      location: config.liveSensorLocation || LIVE_SENSOR_LOCATION,
      facility: 'Maple Senior Living',
      facilityId: config.defaultFacilityId || 'inst_maple',
      containerId: liveSnap.get('containerId') ?? LIVE_CONTAINER_ID,
      updatedAt: FieldValue.serverTimestamp(),
    }
    if (percent != null && (liveSnap.get('batteryPercent') === 0 || voltage)) {
      patch.batteryPercent = percent
      patch.battery = formatBatteryLabel({
        batteryPercent: percent,
        batteryVoltage: voltage,
      })
      repaired += 1
    }
    if (measured) {
      patch.lastMeasuredAt = Timestamp.fromDate(measured)
      patch.lastMeasuredAtUtc = measured.toISOString()
    }
    await liveRef.update(patch)
  }

  const residents = await db
    .collection('residents')
    .where('facilityId', '==', config.defaultFacilityId || 'inst_maple')
    .limit(300)
    .get()
  for (const resident of residents.docs) {
    const bin = String(resident.get('binSensorId') || '')
    if (!bin || isTestSensorId(bin) || bin === liveId) {
      if (bin !== liveId) {
        await resident.ref.update({
          binSensorId: liveId,
          updatedAt: FieldValue.serverTimestamp(),
        })
        relinked += 1
      }
    }
  }

  logger.info('Live sensor reconcile complete', {
    liveId,
    deleted,
    relinked,
    repaired,
  })
  return { deleted, relinked, repaired }
}
