import { getFirestore, FieldValue } from 'firebase-admin/firestore'
import { auth } from 'firebase-functions/v1'

/**
 * Ensures every Auth user gets a Firestore profile on creation.
 * Role defaults to facility_admin; elevate via Admin SDK / Console.
 */
export const onUserCreated = auth.user().onCreate(async (user) => {
  const ref = getFirestore().doc(`users/${user.uid}`)
  const existing = await ref.get()
  if (existing.exists) return

  // Mobile signup writes a resident or driver profile immediately.
  // Wait so that write wins, then only backfill accounts that never got one.
  await new Promise((resolve) => setTimeout(resolve, 12000))
  const again = await ref.get()
  if (again.exists) return

  await ref.set({
    email: user.email ?? null,
    displayName: user.displayName ?? null,
    role: 'facility_admin',
    facilityId: null,
    status: 'active',
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  })
})
