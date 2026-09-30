export type NotificationItem = {
  id: string
  title: string
  message: string
  time: string
  type: 'critical' | 'warning' | 'info'
  unread: boolean
}

export const notifications: NotificationItem[] = [
  {
    id: '1',
    title: '3 Critical Alerts',
    message: 'Sensors need attention at Maple Senior Living.',
    time: '2 min ago',
    type: 'critical',
    unread: true,
  },
  {
    id: '2',
    title: 'Pickup Completed',
    message: 'Driver Robert Davis finished route #218.',
    time: '25 min ago',
    type: 'info',
    unread: true,
  },
  {
    id: '3',
    title: 'Low Battery',
    message: 'Sensor SEN-001 battery dropped to 18%.',
    time: '1 hr ago',
    type: 'warning',
    unread: true,
  },
  {
    id: '4',
    title: 'New Institution Added',
    message: 'Maple Senior Living was registered successfully.',
    time: 'Yesterday',
    type: 'info',
    unread: false,
  },
]
