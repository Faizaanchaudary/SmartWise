type TimestampLike = {
  toDate?: () => Date
  seconds?: number
  _seconds?: number
}

/** Parse Firestore / ISO values. Naive ISO strings are treated as UTC. */
export function parseUtcDate(value: unknown): Date | null {
  if (value == null || value === '') return null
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
    const record = value as TimestampLike
    if (typeof record.toDate === 'function') {
      const date = record.toDate()
      return Number.isNaN(date.getTime()) ? null : date
    }
    const seconds = record.seconds ?? record._seconds
    if (typeof seconds === 'number') return new Date(seconds * 1000)
  }
  return null
}

/** Show a stored UTC instant in the viewer's local timezone. */
export function formatLocalDateTime(value: unknown): string {
  const date = parseUtcDate(value)
  if (!date) return '—'
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}
