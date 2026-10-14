import { httpsCallable, type HttpsCallableResult } from 'firebase/functions'
import { functions } from '@/lib/firebase'
import { getIdToken } from './auth.service'

const functionsBase =
  import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true'
    ? `http://127.0.0.1:5001/${import.meta.env.VITE_FIREBASE_PROJECT_ID}/us-central1/api`
    : `https://us-central1-${import.meta.env.VITE_FIREBASE_PROJECT_ID}.cloudfunctions.net/api`

type ApiClientOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  auth?: boolean
}

export async function apiRequest<T>(
  path: string,
  options: ApiClientOptions = {},
): Promise<{ success: boolean; data?: T; message?: string }> {
  const { method = 'GET', body, auth: needsAuth = true } = options
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (needsAuth) {
    const token = await getIdToken()
    if (!token) {
      return { success: false, message: 'Not authenticated' }
    }
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${functionsBase}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  return (await response.json()) as {
    success: boolean
    data?: T
    message?: string
  }
}

export async function callCallable<TData, TResult>(
  name: string,
  data?: TData,
): Promise<HttpsCallableResult<TResult>> {
  const callable = httpsCallable<TData, TResult>(functions, name)
  return callable(data)
}
