import { ROUTES, type UserRole } from '@/constants'

export type DemoAccount = {
  email: string
  password: string
  role: UserRole
  redirectTo: string
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    email: 'admin@gmail.com',
    password: 'Abcd@123',
    role: 'facility_admin',
    redirectTo: ROUTES.FACILITY_OVERVIEW,
  },
  {
    email: 'superadmin@gmail.com',
    password: 'Abcd@123',
    role: 'super_admin',
    redirectTo: ROUTES.OVERVIEW,
  },
]

export function authenticate(
  email: string,
  password: string,
): DemoAccount | null {
  const normalizedEmail = email.trim().toLowerCase()
  return (
    DEMO_ACCOUNTS.find(
      (account) =>
        account.email === normalizedEmail && account.password === password,
    ) ?? null
  )
}
