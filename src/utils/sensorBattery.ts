const EMPTY_VOLTAGE = 3.0
const FULL_VOLTAGE = 3.6

export function batteryPercentFrom(input: {
  batteryPercent?: number | null
  batteryVoltage?: number | null
  battery?: string | null
}): number | null {
  const voltage =
    typeof input.batteryVoltage === 'number'
      ? input.batteryVoltage
      : parseVoltage(input.battery)

  if (
    typeof input.batteryPercent === 'number' &&
    Number.isFinite(input.batteryPercent) &&
    input.batteryPercent > 0
  ) {
    return Math.max(0, Math.min(100, Math.round(input.batteryPercent)))
  }

  if (voltage != null) {
    if (voltage > 5 && voltage <= 100) return Math.round(voltage)
    if (voltage <= 5) {
      const ratio = (voltage - EMPTY_VOLTAGE) / (FULL_VOLTAGE - EMPTY_VOLTAGE)
      return Math.max(0, Math.min(100, Math.round(ratio * 100)))
    }
  }

  if (typeof input.batteryPercent === 'number') {
    return Math.max(0, Math.min(100, Math.round(input.batteryPercent)))
  }
  return null
}

export function formatBattery(input: {
  batteryPercent?: number | null
  batteryVoltage?: number | null
  battery?: string | null
}): string {
  const percent = batteryPercentFrom(input)
  const voltage =
    typeof input.batteryVoltage === 'number'
      ? input.batteryVoltage
      : parseVoltage(input.battery)
  if (percent != null && voltage != null && voltage <= 5) {
    return `${percent}% · ${voltage.toFixed(2)}V`
  }
  if (percent != null) return `${percent}%`
  if (voltage != null) return `${voltage.toFixed(2)}V`
  return input.battery?.trim() || '—'
}

function parseVoltage(value?: string | null): number | null {
  if (!value) return null
  const match = value.match(/([0-9]+(?:\.[0-9]+)?)\s*V/i)
  if (!match) return null
  const parsed = Number(match[1])
  return Number.isFinite(parsed) ? parsed : null
}

export function isDemoSensor(id?: string | null, sensorId?: string | null) {
  const values = [id, sensorId]
    .filter((value): value is string => Boolean(value && value.trim()))
    .map((value) => value.trim().toLowerCase())
  return values.some(
    (value) => /^sen[_-]?\d{1,2}$/.test(value) || /^sen-\d{3}$/.test(value),
  )
}
