export type SensoneoReading = {
  /** Sensoneo sensorId / device identifier used to match Firestore sensors. */
  deviceId: string
  /** Optional container code from WMS. */
  containerCode?: string
  /** Optional numeric container id. */
  containerId?: number
  /** Fill level 0–100 (percentCalculated). */
  fillPercent: number
  /** Approximate battery percent when convertible; otherwise omitted. */
  batteryPercent?: number
  /** Raw battery voltage from Sensoneo batteryStatus. */
  batteryVoltage?: number
  online?: boolean
  temperatureC?: number
  /** Measurement time as UTC ISO-8601. */
  measuredAt?: string
  predictionFullAt?: string
  raw?: unknown
}

export type SensoneoSyncResult = {
  matched: number
  updated: number
  created: number
  notified: number
  unmatched: string[]
  errors: string[]
}
