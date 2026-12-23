function env(name: string, fallback = ''): string {
  return (process.env[name] || fallback).trim()
}

function envBool(name: string, fallback = false): boolean {
  const raw = env(name).toLowerCase()
  if (!raw) return fallback
  return raw === '1' || raw === 'true' || raw === 'yes' || raw === 'on'
}

/**
 * Sensoneo WMS Azure APIM settings.
 * Auth: Ocp-Apim-Subscription-Key + x-api-key (often the same subscription key).
 * Live pull: POST {baseUrl}/sensor/data/measurements
 */
export function getSensoneoConfig() {
  const subscriptionKey = env('SENSONEO_SUBSCRIPTION_KEY')
  return {
    enabled: envBool('SENSONEO_ENABLED', false),
    baseUrl: env('SENSONEO_BASE_URL', 'https://api.sensoneo.com').replace(
      /\/$/,
      '',
    ),
    /** Azure APIM product subscription key. */
    subscriptionKey,
    /**
     * Backend API key header (x-api-key).
     * Defaults to the APIM subscription key when not set separately.
     */
    apiKey: env('SENSONEO_API_KEY') || subscriptionKey,
    /** Optional Bearer token if Sensoneo issues one. */
    bearerToken: env('SENSONEO_BEARER_TOKEN'),
    /** Relative path for fill-level measurements (POST). */
    measurementsPath: env(
      'SENSONEO_MEASUREMENTS_PATH',
      '/sensor/data/measurements',
    ),
    /** Relative path for container master data (GET). */
    containersPath: env(
      'SENSONEO_CONTAINERS_PATH',
      '/master/data/containers',
    ),
    containersCulture: env('SENSONEO_CONTAINERS_CULTURE', 'en'),
    /** Look-back window for measurements (max 7 days per Sensoneo). */
    lookbackHours: Math.min(
      168,
      Math.max(1, Number(env('SENSONEO_LOOKBACK_HOURS', '24')) || 24),
    ),
    /** Optional customer filter (Sensoneo customerIds). */
    customerIds: env('SENSONEO_CUSTOMER_IDS')
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean)
      .map((v) => Number(v))
      .filter((v) => Number.isFinite(v)),
    webhookSecret: env('SENSONEO_WEBHOOK_SECRET'),
    pollEnabled: envBool('SENSONEO_POLL_ENABLED', true),
    autoCreateSensors: envBool('SENSONEO_AUTO_CREATE_SENSORS', false),
    defaultFacilityId: env('SENSONEO_DEFAULT_FACILITY_ID', 'inst_maple'),
    liveSensorId: env('SENSONEO_LIVE_SENSOR_ID', 'SS7000E9C1'),
    liveSensorLocation: env(
      'SENSONEO_LIVE_SENSOR_LOCATION',
      'Bin2, Maple Senior Living',
    ),
    almostFullPercent: Number(env('SENSONEO_ALMOST_FULL_PERCENT', '90')) || 90,
    fullPercent: Number(env('SENSONEO_FULL_PERCENT', '100')) || 100,
  }
}

export type SensoneoConfig = ReturnType<typeof getSensoneoConfig>
