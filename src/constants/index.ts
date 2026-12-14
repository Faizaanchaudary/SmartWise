export const APP_NAME = 'SmartWise'

export type UserRole = 'super_admin' | 'facility_admin'

export const ROUTES = {
  LOGIN: '/login',
  FORGOT_PASSWORD: '/forgot-password',
  AUTH_ACTION: '/auth/action',
  HOME: '/',
  // Super Admin
  OVERVIEW: '/overview',
  INSTITUTIONS: '/institutions',
  DRIVERS: '/drivers',
  SENSORS: '/sensors',
  USER_ROLE: '/user-role',
  // Facility Admin
  FACILITY_OVERVIEW: '/facility/overview',
  FACILITY_RESIDENTS: '/facility/residents',
  FACILITY_PICKUP_REQUESTS: '/facility/pickup-requests',
  FACILITY_DRIVER_MONITORING: '/facility/driver-monitoring',
  FACILITY_REPORTS: '/facility/reports',
  FACILITY_ANNOUNCEMENTS: '/facility/announcements',
} as const

export const CHART_COLORS = {
  general: '#3C7A4E',
  canalWaste: '#C15B3C',
  recycling: '#E8A93C',
  maintenance: '#CECECE',
  completed: '#3C7A4E',
  pending: '#E8A93C',
} as const

export const AUTH_STORAGE_KEY = 'smartwise_role'
