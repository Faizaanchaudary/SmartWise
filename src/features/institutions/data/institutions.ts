export type Institution = {
  id: string
  name: string
  location: string
  facilityAdmin: string
  residents: number
  status: 'active' | 'inactive'
}

export const institutions: Institution[] = [
  {
    id: '1',
    name: 'Maple Senior Living',
    location: 'New York, USA',
    facilityAdmin: 'Jhon Smith',
    residents: 320,
    status: 'active',
  },
  {
    id: '2',
    name: 'Maple Senior Living',
    location: 'New York, USA',
    facilityAdmin: 'Jhon Smith',
    residents: 320,
    status: 'inactive',
  },
  {
    id: '3',
    name: 'Maple Senior Living',
    location: 'New York, USA',
    facilityAdmin: 'Jhon Smith',
    residents: 320,
    status: 'active',
  },
  {
    id: '4',
    name: 'Maple Senior Living',
    location: 'New York, USA',
    facilityAdmin: 'Jhon Smith',
    residents: 320,
    status: 'inactive',
  },
  {
    id: '5',
    name: 'Maple Senior Living',
    location: 'New York, USA',
    facilityAdmin: 'Jhon Smith',
    residents: 320,
    status: 'active',
  },
  {
    id: '6',
    name: 'Maple Senior Living',
    location: 'New York, USA',
    facilityAdmin: 'Jhon Smith',
    residents: 320,
    status: 'inactive',
  },
]
