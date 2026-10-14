import { initializeApp } from 'firebase-admin/app'
import { setGlobalOptions } from 'firebase-functions/v2'
import { api } from './api'
import { onUserCreated } from './triggers/auth'

initializeApp()

setGlobalOptions({
  region: 'us-central1',
  maxInstances: 20,
})

export { api, onUserCreated }
