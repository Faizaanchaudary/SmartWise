/** Shared Sensoneo field normalization (voltage, timestamps, demo ids). */

export const LIVE_SENSOR_ID = 'SS7000E9C1'
export const LIVE_SENSOR_LOCATION = 'Bin2, Maple Senior Living'
export const LIVE_CONTAINER_ID = 2803548
export const TEST_SENSOR_IDS = Array.from({ length: 12 }, (_, i) => `sen_${i + 1}`)

const EMPTY_VOLTAGE = 3.0
const FULL_VOLTAGE = 3.6

export function isTestSensorId(value: string | null | undefined): boolean {
  if (!value) return false
  const id = value.trim().toLowerCase()
  if (TEST_SENSOR_IDS.includes(id)) return true
  return /^sen[-_]?\d{1,2}$/.test(id)
}

/** Convert Sensoneo batteryStatus (volts) or a 0–100 reading into percent. */
export function batteryPercentFrom(input: {
  batteryPercent?: number
  batteryVoltage?: number
}): number | undefined {
  const voltage = input.batteryVoltage
  const fromVoltage = voltageToPercent(voltage)

  const rawPercent = input.batteryPercent
  // A stored 0% with a healthy cell voltage is the old "voltage treated as %" bug.
  if (
    rawPercent != null &&
    Number.isFinite(rawPercent) &&
    rawPercent > 0 &&
    rawPercent <= 100
  ) {
    return Math.max(0, Math.min(100, Math.round(rawPercent)))
  }
  if (fromVoltage != null) return fromVoltage
  if (rawPercent === 0) return 0
  return undefined
}

function voltageToPercent(voltage: number | undefined): number | undefined {
  if (voltage == null || !Number.isFinite(voltage) || voltage < 0) {
    return undefined
  }
  if (voltage > 5 && voltage <= 100) {
    return Math.max(0, Math.min(100, Math.round(voltage)))
  }
  if (voltage <= 5) {
    const ratio = (voltage - EMPTY_VOLTAGE) / (FULL_VOLTAGE - EMPTY_VOLTAGE)
    return Math.max(0, Math.min(100, Math.round(ratio * 100)))
  }
  return undefined
}

export function formatBatteryLabel(input: {
  batteryPercent?: number
  batteryVoltage?: number
}): string {
  if (input.batteryPercent != null) return `${input.batteryPercent}%`
  if (input.batteryVoltage != null) return `${input.batteryVoltage}V`
  return ''
}

/**
 * Parse a Sensoneo / Firestore timestamp into a UTC Date.
 * Naive ISO strings (no zone) are treated as UTC, matching Sensoneo WMS.
 */
export function parseUtcDate(value: unknown): Date | null {
  if (value == null) return null
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    const ms = value < 1e12 ? value * 1000 : value
    const date = new Date(ms)
    return Number.isNaN(date.getTime()) ? null : date
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return null
    const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed)
    const iso = hasZone || !trimmed.includes('T') ? trimmed : `${trimmed}Z`
    const date = new Date(iso)
    return Number.isNaN(date.getTime()) ? null : date
  }
  if (typeof value === 'object') {
    const record = value as {
      toDate?: () => Date
      seconds?: number
      _seconds?: number
    }
    if (typeof record.toDate === 'function') {
      const date = record.toDate()
      return Number.isNaN(date.getTime()) ? null : date
    }
    const seconds = record.seconds ?? record._seconds
    if (typeof seconds === 'number') {
      return new Date(seconds * 1000)
    }
  }
  return null
}

export function toUtcIso(value: unknown): string | undefined {
  const date = parseUtcDate(value)
  return date ? date.toISOString() : undefined
}
