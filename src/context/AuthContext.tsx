import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { AUTH_STORAGE_KEY, type UserRole } from '@/constants'

type AuthContextValue = {
  role: UserRole | null
  setRole: (role: UserRole) => void
  clearRole: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readStoredRole(): UserRole | null {
  const value = localStorage.getItem(AUTH_STORAGE_KEY)
  if (value === 'super_admin' || value === 'facility_admin') return value
  return null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<UserRole | null>(() => readStoredRole())

  const setRole = useCallback((next: UserRole) => {
    localStorage.setItem(AUTH_STORAGE_KEY, next)
    setRoleState(next)
  }, [])

  const clearRole = useCallback(() => {
    localStorage.removeItem(AUTH_STORAGE_KEY)
    setRoleState(null)
  }, [])

  const value = useMemo(
    () => ({ role, setRole, clearRole }),
    [role, setRole, clearRole],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
