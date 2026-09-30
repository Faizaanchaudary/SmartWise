import type { ComponentType, SVGProps } from 'react'
import { ROUTES, type UserRole } from '@/constants'
import {
  AnnouncementsIcon,
  DriversIcon,
  FacilityReportsIcon,
  InstitutionsIcon,
  OverviewIcon,
  PickupRequestsIcon,
  ResidentsIcon,
  SensorsIcon,
  UserRoleIcon,
  DriverMonitoringIcon,
} from '@/components/icons'

type IconProps = SVGProps<SVGSVGElement>

export type NavItem = {
  label: string
  to: string
  icon: ComponentType<IconProps>
}

export type ProfileInfo = {
  initials: string
  name: string
}

export const SUPER_ADMIN_NAV: NavItem[] = [
  { label: 'Overview', to: ROUTES.OVERVIEW, icon: OverviewIcon },
  { label: 'Institutions', to: ROUTES.INSTITUTIONS, icon: InstitutionsIcon },
  { label: 'Drivers', to: ROUTES.DRIVERS, icon: DriversIcon },
  { label: 'Sensors', to: ROUTES.SENSORS, icon: SensorsIcon },
  { label: 'User Role', to: ROUTES.USER_ROLE, icon: UserRoleIcon },
]

export const FACILITY_ADMIN_NAV: NavItem[] = [
  { label: 'Overview', to: ROUTES.FACILITY_OVERVIEW, icon: OverviewIcon },
  { label: 'Residents', to: ROUTES.FACILITY_RESIDENTS, icon: ResidentsIcon },
  {
    label: 'Pickup Requests',
    to: ROUTES.FACILITY_PICKUP_REQUESTS,
    icon: PickupRequestsIcon,
  },
  {
    label: 'Driver Monitoring',
    to: ROUTES.FACILITY_DRIVER_MONITORING,
    icon: DriverMonitoringIcon,
  },
  {
    label: 'Facility Reports',
    to: ROUTES.FACILITY_REPORTS,
    icon: FacilityReportsIcon,
  },
  {
    label: 'Annoucments',
    to: ROUTES.FACILITY_ANNOUNCEMENTS,
    icon: AnnouncementsIcon,
  },
]

export const PROFILE_BY_ROLE: Record<UserRole, ProfileInfo> = {
  super_admin: { initials: 'SA', name: 'Super Admin' },
  facility_admin: { initials: 'FA', name: 'Facility Admin' },
}

export const PAGE_TITLES: Record<string, string> = {
  [ROUTES.OVERVIEW]: 'Overview',
  [ROUTES.INSTITUTIONS]: 'Institutions',
  [ROUTES.DRIVERS]: 'Drivers',
  [ROUTES.SENSORS]: 'Sensors',
  [ROUTES.USER_ROLE]: 'User Role',
  [ROUTES.FACILITY_OVERVIEW]: 'Overview',
  [ROUTES.FACILITY_RESIDENTS]: 'Residents',
  [ROUTES.FACILITY_PICKUP_REQUESTS]: 'Pickup Requests',
  [ROUTES.FACILITY_DRIVER_MONITORING]: 'Driver Monitoring',
  [ROUTES.FACILITY_REPORTS]: 'Facility Reports',
  [ROUTES.FACILITY_ANNOUNCEMENTS]: 'Annoucments',
}
