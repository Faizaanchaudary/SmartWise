export type AppUser = {
  id: string
  name: string
  email: string
  role: 'Super Admin' | 'Facility Admin'
  status: 'active' | 'inactive'
}

export const users: AppUser[] = [
  {
    id: '1',
    name: 'Smith',
    email: 'Pin-B1',
    role: 'Super Admin',
    status: 'active',
  },
  {
    id: '2',
    name: 'Smith',
    email: 'Pin-B1',
    role: 'Facility Admin',
    status: 'inactive',
  },
  {
    id: '3',
    name: 'Smith',
    email: 'Pin-B1',
    role: 'Super Admin',
    status: 'active',
  },
  {
    id: '4',
    name: 'Smith',
    email: 'Pin-B1',
    role: 'Facility Admin',
    status: 'inactive',
  },
  {
    id: '5',
    name: 'Smith',
    email: 'Pin-B1',
    role: 'Super Admin',
    status: 'active',
  },
  {
    id: '6',
    name: 'Smith',
    email: 'Pin-B1',
    role: 'Facility Admin',
    status: 'inactive',
  },
]
