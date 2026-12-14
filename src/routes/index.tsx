import { Navigate, Route, Routes } from 'react-router-dom'
import {
  AuthActionPage,
  ForgotPasswordPage,
  LoginPage,
} from '@/features/auth'
import { OverviewPage } from '@/features/dashboard'
import { DriversPage } from '@/features/drivers'
import {
  AnnouncementsPage,
  DriverMonitoringPage,
  FacilityOverviewPage,
  FacilityReportsPage,
  PickupRequestsPage,
  ResidentsPage,
} from '@/features/facility'
import { InstitutionsPage } from '@/features/institutions'
import { SensorsPage } from '@/features/sensors'
import { UsersPage } from '@/features/users'
import { DashboardLayout } from '@/layouts/DashboardLayout'
import { ROUTES } from '@/constants'
import { ProtectedRoute } from './ProtectedRoute'

export function AppRouter() {
  return (
    <Routes>
      <Route path={ROUTES.LOGIN} element={<LoginPage />} />
      <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
      <Route path={ROUTES.AUTH_ACTION} element={<AuthActionPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route element={<ProtectedRoute roles={['super_admin']} />}>
            <Route path={ROUTES.OVERVIEW} element={<OverviewPage />} />
            <Route path={ROUTES.INSTITUTIONS} element={<InstitutionsPage />} />
            <Route path={ROUTES.DRIVERS} element={<DriversPage />} />
            <Route path={ROUTES.SENSORS} element={<SensorsPage />} />
            <Route path={ROUTES.USER_ROLE} element={<UsersPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={['facility_admin']} />}>
            <Route
              path={ROUTES.FACILITY_OVERVIEW}
              element={<FacilityOverviewPage />}
            />
            <Route path={ROUTES.FACILITY_RESIDENTS} element={<ResidentsPage />} />
            <Route
              path={ROUTES.FACILITY_PICKUP_REQUESTS}
              element={<PickupRequestsPage />}
            />
            <Route
              path={ROUTES.FACILITY_DRIVER_MONITORING}
              element={<DriverMonitoringPage />}
            />
            <Route
              path={ROUTES.FACILITY_REPORTS}
              element={<FacilityReportsPage />}
            />
            <Route
              path={ROUTES.FACILITY_ANNOUNCEMENTS}
              element={<AnnouncementsPage />}
            />
          </Route>
        </Route>
      </Route>

      <Route path={ROUTES.HOME} element={<Navigate to={ROUTES.LOGIN} replace />} />
      <Route path="*" element={<Navigate to={ROUTES.LOGIN} replace />} />
    </Routes>
  )
}
