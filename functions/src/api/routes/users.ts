import { Router } from 'express'
import { getFirestore } from 'firebase-admin/firestore'
import type { AuthedRequest } from '../index'

export const usersRouter = Router()

usersRouter.get('/me', async (req: AuthedRequest, res) => {
  if (!req.uid) {
    res.status(401).json({ success: false, message: 'Unauthorized' })
    return
  }

  const snap = await getFirestore().doc(`users/${req.uid}`).get()
  if (!snap.exists) {
    res.status(404).json({ success: false, message: 'User profile not found' })
    return
  }

  res.json({
    success: true,
    data: { id: snap.id, ...snap.data() },
  })
})

usersRouter.get('/', async (req: AuthedRequest, res) => {
  if (req.role !== 'super_admin') {
    res.status(403).json({ success: false, message: 'Forbidden' })
    return
  }

  const snap = await getFirestore().collection('users').limit(100).get()
  const users = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }))

  res.json({ success: true, data: users })
})
