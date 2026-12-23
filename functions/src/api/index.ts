import cors from 'cors'
import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { onRequest } from 'firebase-functions/v2/https'
import { authRouter } from './routes/auth'
import { authSetupRouter } from './routes/auth-setup'
import { healthRouter } from './routes/health'
import {
  reconcileSensoneoHandler,
  sensoneoRouter,
  syncSensoneoHandler,
} from './routes/sensoneo'
import { usersRouter } from './routes/users'

const app = express()

app.use(cors({ origin: true }))
app.use(express.json({ limit: '1mb' }))

export type AuthedRequest = Request & {
  uid?: string
  role?: string
  facilityId?: string | null
}

async function requireAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ success: false, message: 'Missing bearer token' })
    return
  }

  try {
    const token = header.slice('Bearer '.length)
    const decoded = await getAuth().verifyIdToken(token)
    const userSnap = await getFirestore().doc(`users/${decoded.uid}`).get()
    const profile = userSnap.data()

    req.uid = decoded.uid
    req.role = (profile?.role as string | undefined) ?? 'facility_admin'
    req.facilityId = (profile?.facilityId as string | null | undefined) ?? null
    next()
  } catch {
    res.status(401).json({ success: false, message: 'Invalid auth token' })
  }
}

app.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'SmartWise API',
    version: '1.0.0',
  })
})

app.use('/health', healthRouter)
app.use('/auth', authRouter)
app.use('/auth', authSetupRouter)
app.use('/users', requireAuth, usersRouter)
app.use('/sensoneo', sensoneoRouter)
app.post('/sensoneo/sync', requireAuth, (req, res) => {
  void syncSensoneoHandler(req, res)
})
app.post('/sensoneo/reconcile', requireAuth, (req, res) => {
  void reconcileSensoneoHandler(req, res)
})

app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Not found' })
})

app.use(
  (
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    console.error(err)
    res.status(500).json({ success: false, message: 'Internal server error' })
  },
)

export const api = onRequest(
  {
    cors: true,
    invoker: 'public',
    timeoutSeconds: 60,
    memory: '512MiB',
  },
  app,
)
