export type MonitoredDriver = {
  id: string
  name: string
  location: string
  currentJob: string
  status: 'online' | 'offline'
  enabled: boolean
}

export const monitoredDrivers: MonitoredDriver[] = [
  {
    id: '1',
    name: 'Smith',
    location: '1.2 KM Away',
    currentJob: 'Maple Senior',
    status: 'online',
    enabled: true,
  },
  {
    id: '2',
    name: 'Smith',
    location: '1.2 KM Away',
    currentJob: 'Maple Senior',
    status: 'offline',
    enabled: true,
  },
  {
    id: '3',
    name: 'Smith',
    location: '1.2 KM Away',
    currentJob: 'Maple Senior',
    status: 'online',
    enabled: true,
  },
  {
    id: '4',
    name: 'Smith',
    location: '1.2 KM Away',
    currentJob: 'Maple Senior',
    status: 'offline',
    enabled: true,
  },
  {
    id: '5',
    name: 'Smith',
    location: '1.2 KM Away',
    currentJob: 'Maple Senior',
    status: 'online',
    enabled: true,
  },
  {
    id: '6',
    name: 'Smith',
    location: '1.2 KM Away',
    currentJob: 'Maple Senior',
    status: 'offline',
    enabled: true,
  },
]
