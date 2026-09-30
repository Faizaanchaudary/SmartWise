export type PickupRequest = {
  id: string
  requestId: string
  address: string
  wasteType: string
  driverName: string
  date: string
  status: 'active' | 'inactive'
}

export const pickupRequests: PickupRequest[] = [
  {
    id: '1',
    requestId: '000-000-000',
    address: 'Maple Senior',
    wasteType: 'Recycling',
    driverName: 'Smith',
    date: '3-06-24',
    status: 'active',
  },
  {
    id: '2',
    requestId: '000-000-000',
    address: 'Maple Senior',
    wasteType: 'Recycling',
    driverName: 'Smith',
    date: '3-06-24',
    status: 'inactive',
  },
  {
    id: '3',
    requestId: '000-000-000',
    address: 'Maple Senior',
    wasteType: 'Recycling',
    driverName: 'Smith',
    date: '3-06-24',
    status: 'active',
  },
  {
    id: '4',
    requestId: '000-000-000',
    address: 'Maple Senior',
    wasteType: 'Recycling',
    driverName: 'Smith',
    date: '3-06-24',
    status: 'inactive',
  },
  {
    id: '5',
    requestId: '000-000-000',
    address: 'Maple Senior',
    wasteType: 'Recycling',
    driverName: 'Smith',
    date: '3-06-24',
    status: 'active',
  },
  {
    id: '6',
    requestId: '000-000-000',
    address: 'Maple Senior',
    wasteType: 'Recycling',
    driverName: 'Smith',
    date: '3-06-24',
    status: 'inactive',
  },
]
