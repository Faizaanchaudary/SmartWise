import { initializeApp, getApps, deleteApp } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  type User,
} from 'firebase/auth'
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db } from '@/lib/firebase'
import type { UserRole } from '@/constants'
import type { ApiResponse } from '@/types'

export type UserProfile = {
  uid: string
  email: string | null
  role: UserRole
  facilityId: string | null
  displayName: string | null
  status: string
}

function mapFirebaseAuthError(code: string): string {
  switch (code) {
    case 'auth/invalid-email':
      return 'Invalid email address'
    case 'auth/user-disabled':
      return 'This account has been disabled'
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password'
    case 'auth/too-many-requests':
      return 'Too many attempts. Try again later'
    default:
      return 'Authentication failed'
  }
}

export async function login(
  email: string,
  password: string,
): Promise<ApiResponse<{ user: User; profile: UserProfile }>> {
  try {
    const credential = await signInWithEmailAndPassword(auth, email, password)
    const profile = await getUserProfile(credential.user.uid)

    if (!profile) {
      await firebaseSignOut(auth)
      return {
        success: false,
        data: null as never,
        message: 'User profile not found. Contact an administrator.',
      }
    }

    if (profile.status !== 'active') {
      await firebaseSignOut(auth)
      return {
        success: false,
        data: null as never,
        message: 'Your account is inactive. Please contact an administrator.',
      }
    }

    return {
      success: true,
      data: { user: credential.user, profile },
    }
  } catch (error) {
    const code =
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code: string }).code)
        : 'unknown'

    return {
      success: false,
      data: null as never,
      message: mapFirebaseAuthError(code),
    }
  }
}

export async function logout(): Promise<void> {
  await firebaseSignOut(auth)
}

const RESET_CONTINUE_URL =
  'https://waste-management-edcfd.firebaseapp.com/auth/action'

export async function resetPassword(email: string): Promise<ApiResponse<null>> {
  try {
    await sendPasswordResetEmail(auth, email.trim(), {
      url: RESET_CONTINUE_URL,
      handleCodeInApp: false,
    })
    return {
      success: true,
      data: null,
      message: 'Password reset email sent',
    }
  } catch {
    return {
      success: false,
      data: null,
      message: 'Unable to send password reset email',
    }
  }
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, 'users', uid))
  if (!snap.exists()) return null

  const data = snap.data()
  const role = data.role
  if (role !== 'super_admin' && role !== 'facility_admin') return null

  return {
    uid,
    email: (data.email as string | null | undefined) ?? null,
    role,
    facilityId: (data.facilityId as string | null | undefined) ?? null,
    displayName:
      (data.displayName as string | null | undefined) ??
      (data.name as string | null | undefined) ??
      null,
    status: (data.status as string | undefined) ?? 'active',
  }
}

export async function getIdToken(forceRefresh = false): Promise<string | null> {
  const user = auth.currentUser
  if (!user) return null
  return user.getIdToken(forceRefresh)
}

/**
 * Creates an Auth user without switching the current session (secondary app).
 * Caller must be signed in as super_admin to write the Firestore profile.
 */
export async function createManagedUser(input: {
  email: string
  password: string
  name: string
  role: UserRole
  facilityId?: string | null
}): Promise<ApiResponse<{ uid: string }>> {
  const appName = `secondary-${Date.now()}`
  const secondary = initializeApp(
    {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    },
    appName,
  )

  try {
    const secondaryAuth = getAuth(secondary)
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      input.email.trim(),
      input.password,
    )
    const uid = credential.user.uid
    await firebaseSignOut(secondaryAuth)

    await setDoc(doc(db, 'users', uid), {
      uid,
      name: input.name.trim(),
      nameLower: input.name.trim().toLowerCase(),
      displayName: input.name.trim(),
      email: input.email.trim(),
      emailLower: input.email.trim().toLowerCase(),
      role: input.role,
      roleLabel: input.role === 'super_admin' ? 'Super Admin' : 'Facility Admin',
      status: 'active',
      facilityId: input.facilityId ?? null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })

    return { success: true, data: { uid } }
  } catch (error) {
    const code =
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code: string }).code)
        : 'unknown'
    return {
      success: false,
      data: null as never,
      message: mapFirebaseAuthError(code),
    }
  } finally {
    const apps = getApps().filter((a) => a.name === appName)
    await Promise.all(apps.map((a) => deleteApp(a)))
  }
}
