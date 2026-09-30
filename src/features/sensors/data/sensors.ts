export type Sensor = {
  id: string
  sensorId: string
  location: string
  battery: string
  status: 'online' | 'offline'
  enabled: boolean
}

export const sensors: Sensor[] = [
  {
    id: '1',
    sensorId: 'SEN-001',
    location: 'Pin-B1',
    battery: '90%',
    status: 'online',
    enabled: true,
  },
  {
    id: '2',
    sensorId: 'SEN-001',
    location: 'Pin-B1',
    battery: '90%',
    status: 'offline',
    enabled: true,
  },
  {
    id: '3',
    sensorId: 'SEN-001',
    location: 'Pin-B1',
    battery: '90%',
    status: 'online',
    enabled: true,
  },
  {
    id: '4',
    sensorId: 'SEN-001',
    location: 'Pin-B1',
    battery: '90%',
    status: 'offline',
    enabled: true,
  },
  {
    id: '5',
    sensorId: 'SEN-001',
    location: 'Pin-B1',
    battery: '90%',
    status: 'online',
    enabled: true,
  },
  {
    id: '6',
    sensorId: 'SEN-001',
    location: 'Pin-B1',
    battery: '90%',
    status: 'offline',
    enabled: true,
  },
]
