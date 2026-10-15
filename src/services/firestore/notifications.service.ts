import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { UserRole } from '@/constants'

export type NotificationType = 'critical' | 'warning' | 'info'
export type NotificationAudience = 'all' | 'super_admin' | 'facility_admin'

export type AppNotification = {
  id: string
  title: string
  message: string
  type: NotificationType
  audience: NotificationAudience
  facilityId: string | null
  readBy: string[]
  createdAt?: { seconds: number; nanoseconds: number } | null
}

export type NotificationItem = {
  id: string
  title: string
  message: string
  time: string
  type: NotificationType
  unread: boolean
}

function formatRelativeTime(createdAt?: AppNotification['createdAt']): string {
  if (!createdAt?.seconds) return 'Just now'
  const diffMs = Date.now() - createdAt.seconds * 1000
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} hr ago`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'Yesterday'
  return `${days} days ago`
}

function isVisibleToUser(
  n: AppNotification,
  role: UserRole,
  facilityId: string | null,
): boolean {
  if (n.audience === 'all') {
    if (role === 'super_admin') return true
    return !n.facilityId || n.facilityId === facilityId
  }
  if (n.audience !== role) return false
  if (role === 'facility_admin' && n.facilityId && n.facilityId !== facilityId) {
    return false
  }
  return true
}

export function subscribeToNotifications(
  input: {
    uid: string
    role: UserRole
    facilityId: string | null
  },
  onChange: (items: NotificationItem[]) => void,
): Unsubscribe {
  const q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'))

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => {
          const data = d.data()
          return {
            id: d.id,
            title: String(data.title ?? ''),
            message: String(data.message ?? ''),
            type: (data.type as NotificationType) ?? 'info',
            audience: (data.audience as NotificationAudience) ?? 'all',
            facilityId: (data.facilityId as string | null | undefined) ?? null,
            readBy: Array.isArray(data.readBy) ? (data.readBy as string[]) : [],
            createdAt: (data.createdAt as AppNotification['createdAt']) ?? null,
          } satisfies AppNotification
        })
        .filter((n) => isVisibleToUser(n, input.role, input.facilityId))
        .slice(0, 40)
        .map(
          (n): NotificationItem => ({
            id: n.id,
            title: n.title,
            message: n.message,
            type: n.type,
            time: formatRelativeTime(n.createdAt),
            unread: !n.readBy.includes(input.uid),
          }),
        )

      onChange(items)
    },
    () => onChange([]),
  )
}

export async function createNotification(input: {
  title: string
  message: string
  type?: NotificationType
  audience?: NotificationAudience
  facilityId?: string | null
}): Promise<string> {
  const ref = await addDoc(collection(db, 'notifications'), {
    title: input.title,
    message: input.message,
    type: input.type ?? 'info',
    audience: input.audience ?? 'all',
    facilityId: input.facilityId ?? null,
    readBy: [],
    createdAt: serverTimestamp(),
  })
  return ref.id
}

async function appendReadBy(notificationId: string, uid: string) {
  const snap = await getDoc(doc(db, 'notifications', notificationId))
  if (!snap.exists()) return
  const readBy = Array.isArray(snap.data().readBy)
    ? (snap.data().readBy as string[])
    : []
  if (readBy.includes(uid)) return
  await updateDoc(doc(db, 'notifications', notificationId), {
    readBy: [...readBy, uid],
  })
}

export async function markAllNotificationsRead(
  items: NotificationItem[],
  uid: string,
): Promise<void> {
  const unread = items.filter((item) => item.unread)
  await Promise.all(unread.map((item) => appendReadBy(item.id, uid)))
}
