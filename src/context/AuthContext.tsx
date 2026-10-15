import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { AUTH_STORAGE_KEY, type UserRole } from '@/constants'
import { auth, connectFirebaseEmulators } from '@/lib/firebase'
import {
  getUserProfile,
  login as loginService,
  logout as logoutService,
  type UserProfile,
} from '@/services/auth.service'

type AuthContextValue = {
  user: User | null
  profile: UserProfile | null
  role: UserRole | null
  loading: boolean
  login: (
    email: string,
    password: string,
  ) => Promise<{ success: boolean; message?: string; profile?: UserProfile }>
  logout: () => Promise<void>
  /** @deprecated Prefer profile.role — kept for existing callers */
  setRole: (role: UserRole) => void
  clearRole: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

connectFirebaseEmulators()

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!nextUser) {
        setUser(null)
        setProfile(null)
        localStorage.removeItem(AUTH_STORAGE_KEY)
        setLoading(false)
        return
      }

      try {
        const nextProfile = await getUserProfile(nextUser.uid)

        // Inactive / missing profile must not keep a session (prevents blank refresh)
        if (!nextProfile || nextProfile.status !== 'active') {
          await logoutService()
          setUser(null)
          setProfile(null)
          localStorage.removeItem(AUTH_STORAGE_KEY)
          setLoading(false)
          return
        }

        setUser(nextUser)
        setProfile(nextProfile)
        localStorage.setItem(AUTH_STORAGE_KEY, nextProfile.role)
      } catch {
        setUser(null)
        setProfile(null)
        localStorage.removeItem(AUTH_STORAGE_KEY)
      } finally {
        setLoading(false)
      }
    })

    return unsubscribe
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const result = await loginService(email, password)
    if (!result.success) {
      return { success: false, message: result.message }
    }

    setUser(result.data.user)
    setProfile(result.data.profile)
    localStorage.setItem(AUTH_STORAGE_KEY, result.data.profile.role)
    return { success: true, profile: result.data.profile }
  }, [])

  const logout = useCallback(async () => {
    await logoutService()
    setUser(null)
    setProfile(null)
    localStorage.removeItem(AUTH_STORAGE_KEY)
  }, [])

  const setRole = useCallback((role: UserRole) => {
    localStorage.setItem(AUTH_STORAGE_KEY, role)
    setProfile((prev) => (prev ? { ...prev, role } : prev))
  }, [])

  const clearRole = useCallback(() => {
    void logout()
  }, [logout])

  const value = useMemo(
    () => ({
      user,
      profile,
      role: profile?.role ?? null,
      loading,
      login,
      logout,
      setRole,
      clearRole,
    }),
    [user, profile, loading, login, logout, setRole, clearRole],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
