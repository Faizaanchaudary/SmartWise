/**
 * Seeds real-time notification docs (uses existing Auth admin user).
 * Usage: node scripts/seed-notifications.mjs
 */
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')

function loadEnv() {
  const text = readFileSync(resolve(root, '.env.local'), 'utf8')
  const env = {}
  for (const line of text.split('\n')) {
    const m = line.match(/^([^#=]+)=(.*)$/)
    if (m) env[m[1].trim()] = m[2].trim()
  }
  return env
}

const env = loadEnv()
const API_KEY = env.VITE_FIREBASE_API_KEY
const PROJECT_ID = env.VITE_FIREBASE_PROJECT_ID
const FACILITY_ID = 'inst_maple'

function toFirestoreValue(value) {
  if (value === null) return { nullValue: null }
  if (typeof value === 'string') return { stringValue: value }
  if (typeof value === 'boolean') return { booleanValue: value }
  if (typeof value === 'number') {
    return Number.isInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value }
  }
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(toFirestoreValue) } }
  }
  if (typeof value === 'object') {
    const fields = {}
    for (const [k, v] of Object.entries(value)) fields[k] = toFirestoreValue(v)
    return { mapValue: { fields } }
  }
  return { stringValue: String(value) }
}

async function signIn(email, password) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  )
  const data = await res.json()
  if (data.error) throw new Error(data.error.message)
  return data
}

async function upsertDoc(idToken, collection, docId, data) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/${collection}/${docId}`
  const fields = {}
  for (const [k, v] of Object.entries(data)) fields[k] = toFirestoreValue(v)
  fields.createdAt = { timestampValue: new Date().toISOString() }

  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields }),
  })
  if (!res.ok) throw new Error(await res.text())
}

const notifications = [
  {
    id: 'notif_1',
    data: {
      title: '3 Critical Alerts',
      message: 'Sensors need attention at Maple Senior Living.',
      type: 'critical',
      audience: 'all',
      facilityId: FACILITY_ID,
      readBy: [],
    },
  },
  {
    id: 'notif_2',
    data: {
      title: 'Pickup Completed',
      message: 'Driver Robert Davis finished route #218.',
      type: 'info',
      audience: 'all',
      facilityId: FACILITY_ID,
      readBy: [],
    },
  },
  {
    id: 'notif_3',
    data: {
      title: 'Low Battery',
      message: 'Sensor SEN-001 battery dropped to 18%.',
      type: 'warning',
      audience: 'facility_admin',
      facilityId: FACILITY_ID,
      readBy: [],
    },
  },
  {
    id: 'notif_4',
    data: {
      title: 'New Institution Added',
      message: 'Maple Senior Living was registered successfully.',
      type: 'info',
      audience: 'super_admin',
      facilityId: null,
      readBy: [],
    },
  },
]

const auth = await signIn('superadmin@gmail.com', 'Abcd@123')
for (const row of notifications) {
  await upsertDoc(auth.idToken, 'notifications', row.id, row.data)
  console.log(`✓ ${row.id}`)
}
console.log('Notifications seeded.')
