import { logger } from 'firebase-functions'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import { fetchSensoneoReadings } from '../sensoneo/client'
import { getSensoneoConfig } from '../sensoneo/config'
import { applySensoneoReadings, reconcileLiveSensor } from '../sensoneo/sync'

/**
 * Periodic pull from Sensoneo Azure APIM.
 * Enable with SENSONEO_ENABLED=true + subscription key once PM grants API access.
 */
export const syncSensoneoSensors = onSchedule(
  {
    schedule: 'every 15 minutes',
    timeZone: 'UTC',
    timeoutSeconds: 120,
    memory: '512MiB',
  },
  async () => {
    const config = getSensoneoConfig()
    try {
      await reconcileLiveSensor()
    } catch (error) {
      logger.error('Live sensor reconcile failed', {
        error: error instanceof Error ? error.message : String(error),
      })
    }
    if (!config.enabled || !config.pollEnabled) {
      logger.info('Sensoneo poll skipped (disabled)')
      return
    }

    try {
      const readings = await fetchSensoneoReadings(config)
      const result = await applySensoneoReadings(readings)
      logger.info('Sensoneo scheduled sync complete', {
        pulled: readings.length,
        ...result,
      })
    } catch (error) {
      logger.error('Sensoneo scheduled sync failed', {
        error: error instanceof Error ? error.message : String(error),
      })
    }
  },
)
