import {
  getFirestore,
  type DocumentSnapshot,
  type QuerySnapshot,
} from 'firebase-admin/firestore'
import { getMessaging } from 'firebase-admin/messaging'
import { onDocumentCreated } from 'firebase-functions/v2/firestore'
import { logger } from 'firebase-functions'

type NotificationDoc = {
  title?: string
  message?: string
  audience?: string
  userId?: string
  facilityId?: string | null
  type?: string
}

async function collectTokens(input: {
  userId?: string
  audience?: string
  facilityId?: string | null
}): Promise<string[]> {
  const db = getFirestore()
  const tokens = new Set<string>()

  const addFromSnap = (snap: QuerySnapshot | DocumentSnapshot) => {
    if ('docs' in snap) {
      for (const doc of snap.docs) {
        const list = doc.get('fcmTokens')
        if (Array.isArray(list)) {
          for (const token of list) {
            if (typeof token === 'string' && token.trim()) tokens.add(token)
          }
        }
      }
      return
    }
    const list = snap.get('fcmTokens')
    if (Array.isArray(list)) {
      for (const token of list) {
        if (typeof token === 'string' && token.trim()) tokens.add(token)
      }
    }
  }

  if (input.userId) {
    addFromSnap(await db.doc(`users/${input.userId}`).get())
    // Targeted alerts (arrival, chat, calls) must not fan out to the whole role.
    return [...tokens]
  }

  const audience = (input.audience || '').toLowerCase()
  if (audience === 'all') {
    addFromSnap(await db.collection('users').limit(500).get())
  } else if (audience === 'resident' || audience === 'residents') {
    let q = db.collection('users').where('role', '==', 'resident')
    if (input.facilityId) {
      q = q.where('facilityId', '==', input.facilityId)
    }
    addFromSnap(await q.limit(500).get())
  } else if (audience === 'driver' || audience === 'drivers') {
    let q = db.collection('users').where('role', '==', 'driver')
    if (input.facilityId) {
      q = q.where('facilityId', '==', input.facilityId)
    }
    addFromSnap(await q.limit(500).get())
  }

  return [...tokens]
}

export const onNotificationCreated = onDocumentCreated(
  'notifications/{notificationId}',
  async (event) => {
    const data = event.data?.data() as NotificationDoc | undefined
    if (!data) return

    const title = (data.title || 'SmartWasteWise').trim()
    const body = (data.message || '').trim()
    if (!title && !body) return

    const tokens = await collectTokens({
      userId: data.userId,
      audience: data.audience,
      facilityId: data.facilityId,
    })

    if (tokens.length === 0) {
      logger.info('No FCM tokens for notification', {
        id: event.params.notificationId,
        audience: data.audience,
        userId: data.userId,
      })
      return
    }

    const response = await getMessaging().sendEachForMulticast({
      tokens,
      notification: {
        title,
        body,
      },
      data: {
        notificationId: event.params.notificationId,
        type: data.type || 'info',
        title,
        message: body,
      },
      android: {
        priority: 'high',
        notification: {
          channelId: 'smartwise_alerts',
          sound: 'default',
        },
      },
      apns: {
        payload: {
          aps: {
            sound: 'default',
          },
        },
      },
    })

    logger.info('FCM fan-out complete', {
      id: event.params.notificationId,
      success: response.successCount,
      failure: response.failureCount,
    })
  },
)
