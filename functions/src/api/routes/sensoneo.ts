import { Router, type Request, type Response } from 'express'
import { logger } from 'firebase-functions'
import { fetchSensoneoReadings, normalizeReadings } from '../../sensoneo/client'
import { getSensoneoConfig } from '../../sensoneo/config'
import { applySensoneoReadings, reconcileLiveSensor } from '../../sensoneo/sync'

type SensoneoRequest = Request & {
  uid?: string
  role?: string
}

export const sensoneoRouter = Router()

function unauthorized(res: Response, message: string) {
  res.status(401).json({ success: false, message })
}

function assertWebhookAuth(req: SensoneoRequest, res: Response): boolean {
  const config = getSensoneoConfig()
  if (!config.webhookSecret) {
    // Allow open webhook only in explicitly enabled + no-secret setups is risky;
    // require a secret in production.
    unauthorized(res, 'SENSONEO_WEBHOOK_SECRET is not configured')
    return false
  }

  const header =
    (req.headers['x-sensoneo-secret'] as string | undefined) ||
    (req.headers['x-webhook-secret'] as string | undefined) ||
    ''
  const bearer = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice('Bearer '.length)
    : ''
  const provided = (header || bearer).trim()
  if (provided !== config.webhookSecret) {
    unauthorized(res, 'Invalid webhook secret')
    return false
  }
  return true
}

/** Health / config status (no secrets). */
sensoneoRouter.get('/status', (_req, res) => {
  const config = getSensoneoConfig()
  res.json({
    success: true,
    enabled: config.enabled,
    pollEnabled: config.pollEnabled,
    baseUrl: config.baseUrl,
    measurementsPath: config.measurementsPath,
    containersPath: config.containersPath,
    lookbackHours: config.lookbackHours,
    hasSubscriptionKey: Boolean(config.subscriptionKey),
    hasApiKey: Boolean(config.apiKey),
    hasBearerToken: Boolean(config.bearerToken),
    hasWebhookSecret: Boolean(config.webhookSecret),
    almostFullPercent: config.almostFullPercent,
    fullPercent: config.fullPercent,
  })
})

/**
 * Inbound webhook from Sensoneo / partner middleware.
 * POST /api/sensoneo/webhook
 * Header: X-Sensoneo-Secret: <SENSONEO_WEBHOOK_SECRET>
 *
 * Body can be one reading, `{ items: [...] }`, or a raw Sensoneo list.
 */
sensoneoRouter.post('/webhook', async (req: SensoneoRequest, res) => {
  if (!assertWebhookAuth(req, res)) return

  try {
    const readings = normalizeReadings(req.body)
    if (readings.length === 0) {
      res.status(400).json({
        success: false,
        message: 'No recognizable sensor readings in body',
      })
      return
    }

    const result = await applySensoneoReadings(readings)
    logger.info('Sensoneo webhook applied', result)
    res.json({ success: true, ...result })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    logger.error('Sensoneo webhook failed', { error: message })
    res.status(500).json({ success: false, message })
  }
})

/**
 * Manual pull from Sensoneo API (admin).
 * Mounted at POST /api/sensoneo/sync with Firebase requireAuth.
 */
export async function syncSensoneoHandler(
  req: SensoneoRequest,
  res: Response,
): Promise<void> {
  const role = (req.role || '').toLowerCase()
  if (role !== 'super_admin' && role !== 'facility_admin') {
    res.status(403).json({ success: false, message: 'Admin role required' })
    return
  }

  try {
    const readings = await fetchSensoneoReadings()
    const result = await applySensoneoReadings(readings)
    logger.info('Sensoneo manual sync applied', {
      uid: req.uid,
      count: readings.length,
      ...result,
    })
    const reconcile = await reconcileLiveSensor()
    res.json({ success: true, pulled: readings.length, ...result, reconcile })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    logger.error('Sensoneo manual sync failed', { error: message })
    res.status(502).json({ success: false, message })
  }
}

export async function reconcileSensoneoHandler(
  req: SensoneoRequest,
  res: Response,
): Promise<void> {
  const role = (req.role || '').toLowerCase()
  if (role !== 'super_admin' && role !== 'facility_admin') {
    res.status(403).json({ success: false, message: 'Admin role required' })
    return
  }
  try {
    const reconcile = await reconcileLiveSensor()
    res.json({ success: true, ...reconcile })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    logger.error('Sensoneo reconcile failed', { error: message })
    res.status(500).json({ success: false, message })
  }
}
