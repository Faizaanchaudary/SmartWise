import { initializeApp } from 'firebase-admin/app'
import { setGlobalOptions } from 'firebase-functions/v2'
import { api } from './api'
import { onUserCreated } from './triggers/auth'
import { onNotificationCreated } from './triggers/notifications'
import { syncSensoneoSensors } from './triggers/sensoneoPoll'

initializeApp()

setGlobalOptions({
  region: 'us-central1',
  maxInstances: 20,
})

export { api, onUserCreated, onNotificationCreated, syncSensoneoSensors }
