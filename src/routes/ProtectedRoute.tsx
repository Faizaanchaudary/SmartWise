import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { PageLoader } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { ROUTES, type UserRole } from '@/constants'

type ProtectedRouteProps = {
  roles?: UserRole[]
}

export function ProtectedRoute({ roles }: ProtectedRouteProps) {
  const { user, role, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <PageLoader fullPage label="Signing you in" />
  }

  if (!user || !role) {
    return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />
  }

  if (roles && !roles.includes(role)) {
    const fallback =
      role === 'super_admin' ? ROUTES.OVERVIEW : ROUTES.FACILITY_OVERVIEW
    return <Navigate to={fallback} replace />
  }

  return <Outlet />
}
