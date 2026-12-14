import { logger } from 'firebase-functions'
import { getSensoneoConfig, type SensoneoConfig } from './config'
import type { SensoneoReading } from './types'

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function pickString(
  record: Record<string, unknown>,
  keys: string[],
): string | undefined {
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  }
  return undefined
}

function pickNumber(
  record: Record<string, unknown>,
  keys: string[],
): number | undefined {
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'number' && Number.isFinite(value)) return value
    if (typeof value === 'string' && value.trim()) {
      const parsed = Number(value)
      if (Number.isFinite(parsed)) return parsed
    }
  }
  return undefined
}

function normalizeFill(raw: number): number {
  const value = raw > 0 && raw <= 1 ? raw * 100 : raw
  return Math.max(0, Math.min(100, Math.round(value)))
}

/** Normalize one measurement object from Sensoneo (or a partner webhook). */
export function normalizeReading(input: unknown): SensoneoReading | null {
  const record = asRecord(input)
  if (!record) return null

  const nested =
    asRecord(record.measurement) ||
    asRecord(record.data) ||
    asRecord(record.sensor) ||
    asRecord(record.device) ||
    null
  const source = nested ? { ...nested, ...record } : record

  const deviceId = pickString(source, [
    'sensorId',
    'sensor_id',
    'deviceId',
    'device_id',
    'externalDeviceId',
    'containerDevEui',
    'containerCode',
    'external_id',
    'imei',
    'serialNumber',
    'serial',
  ])
  if (!deviceId) return null

  const fillRaw = pickNumber(source, [
    'percentCalculated',
    'fillPercent',
    'fill_percent',
    'binFillPercent',
    'fillLevel',
    'fill_level',
    'percentNow',
    'percentBefore',
    'level',
    'percentage',
    'percent',
    'filling',
  ])
  if (fillRaw == null) return null

  const batteryVoltage = pickNumber(source, [
    'batteryStatus',
    'batteryVoltage',
    'battery_voltage',
  ])
  const batteryPercentRaw = pickNumber(source, [
    'batteryPercent',
    'battery_percent',
    'batteryLevel',
  ])
  // Sensoneo batteryStatus is voltage; only treat as % when clearly 0–100.
  let batteryPercent: number | undefined
  if (batteryPercentRaw != null && batteryPercentRaw <= 100) {
    batteryPercent = Math.max(0, Math.min(100, Math.round(batteryPercentRaw)))
  } else if (batteryVoltage != null && batteryVoltage <= 100 && batteryVoltage >= 0) {
    // Some payloads may already send percent in batteryStatus.
    if (batteryVoltage > 5) {
      batteryPercent = Math.round(batteryVoltage)
    }
  }

  const temperatureC = pickNumber(source, [
    'temperature',
    'temperatureC',
    'temp',
  ])
  const measuredAt = pickString(source, [
    'measuredAt',
    'measured_at',
    'serverAt',
    'timestamp',
    'time',
    'updatedAt',
    'lastMeasurement',
    'pickedAt',
  ])
  const predictionFullAt = pickString(source, ['prediction', 'predictionFullAt'])
  const containerCode = pickString(source, ['containerCode', 'container_code'])
  const containerId = pickNumber(source, ['containerId', 'container_id'])

  let online: boolean | undefined
  const status = pickString(source, ['status', 'state', 'connectivity'])
  if (typeof source.online === 'boolean') online = source.online
  else if (typeof source.upturned === 'boolean') online = !source.upturned
  else if (status) {
    const lower = status.toLowerCase()
    if (lower.includes('offline') || lower.includes('inactive')) online = false
    else if (lower.includes('online') || lower.includes('active')) online = true
  }

  return {
    deviceId,
    containerCode,
    containerId:
      containerId != null && Number.isFinite(containerId)
        ? Math.round(containerId)
        : undefined,
    fillPercent: normalizeFill(fillRaw),
    batteryPercent,
    batteryVoltage,
    online,
    temperatureC,
    measuredAt,
    predictionFullAt,
    raw: input,
  }
}

export function normalizeReadings(payload: unknown): SensoneoReading[] {
  const list = extractList(payload)
  const readings = list
    .map(normalizeReading)
    .filter((item): item is SensoneoReading => Boolean(item))

  // Keep the newest reading per deviceId.
  const latest = new Map<string, SensoneoReading>()
  for (const reading of readings) {
    const prev = latest.get(reading.deviceId)
    if (!prev) {
      latest.set(reading.deviceId, reading)
      continue
    }
    const prevTs = Date.parse(prev.measuredAt || '') || 0
    const nextTs = Date.parse(reading.measuredAt || '') || 0
    if (nextTs >= prevTs) latest.set(reading.deviceId, reading)
  }
  return [...latest.values()]
}

function extractList(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload
  const record = asRecord(payload)
  if (!record) return []
  for (const key of [
    'items',
    'data',
    'sensors',
    'measurements',
    'results',
    'value',
  ]) {
    const candidate = record[key]
    if (Array.isArray(candidate)) return candidate
  }
  return [payload]
}

function buildHeaders(config: SensoneoConfig): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json; api-version=1.0',
    'Cache-Control': 'no-cache',
  }
  if (config.subscriptionKey) {
    headers['Ocp-Apim-Subscription-Key'] = config.subscriptionKey
  }
  if (config.apiKey) {
    headers['x-api-key'] = config.apiKey
  }
  if (config.bearerToken) {
    headers.Authorization = `Bearer ${config.bearerToken}`
  }
  return headers
}

function measurementsUrl(config: SensoneoConfig): string {
  const path = config.measurementsPath.startsWith('/')
    ? config.measurementsPath
    : `/${config.measurementsPath}`
  return `${config.baseUrl}${path}`
}

/** Pull latest sensor fill readings from Sensoneo WMS Sensor API. */
export async function fetchSensoneoReadings(
  config = getSensoneoConfig(),
): Promise<SensoneoReading[]> {
  if (!config.enabled) {
    throw new Error('Sensoneo sync is disabled (set SENSONEO_ENABLED=true)')
  }
  if (!config.subscriptionKey && !config.apiKey && !config.bearerToken) {
    throw new Error(
      'Missing SENSONEO_SUBSCRIPTION_KEY (or SENSONEO_API_KEY / SENSONEO_BEARER_TOKEN)',
    )
  }

  const dateTo = new Date()
  const dateFrom = new Date(
    dateTo.getTime() - config.lookbackHours * 60 * 60 * 1000,
  )

  const body: Record<string, unknown> = {
    dateFrom: dateFrom.toISOString(),
    dateTo: dateTo.toISOString(),
  }
  if (config.customerIds.length > 0) {
    body.customerIds = config.customerIds
  }

  const url = measurementsUrl(config)
  const response = await fetch(url, {
    method: 'POST',
    headers: buildHeaders(config),
    body: JSON.stringify(body),
  })

  const text = await response.text()
  let parsed: unknown = text
  try {
    parsed = text ? JSON.parse(text) : null
  } catch {
    // keep raw text for error logging
  }

  if (!response.ok) {
    logger.error('Sensoneo measurements poll failed', {
      status: response.status,
      url,
      body: typeof parsed === 'string' ? parsed.slice(0, 500) : parsed,
    })
    const title =
      asRecord(parsed)?.title ||
      asRecord(parsed)?.message ||
      `Sensoneo API ${response.status}`
    throw new Error(String(title))
  }

  const readings = normalizeReadings(parsed)
  logger.info('Sensoneo measurements pulled', {
    rawCount: Array.isArray(parsed) ? parsed.length : readings.length,
    uniqueDevices: readings.length,
  })
  return readings
}
