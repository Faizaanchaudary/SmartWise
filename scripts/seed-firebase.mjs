/**
 * Seeds Auth users + Firestore demo data for SmartWise.
 * Usage: node scripts/seed-firebase.mjs
 */
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execSync } from 'node:child_process'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')

function loadEnv() {
  const envPath = resolve(root, '.env.local')
  const text = readFileSync(envPath, 'utf8')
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

if (!API_KEY || !PROJECT_ID) {
  console.error('Missing Firebase env in .env.local')
  process.exit(1)
}

const OPEN_RULES = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
`

const USERS = [
  {
    email: 'superadmin@gmail.com',
    password: 'Abcd@123',
    profile: {
      name: 'Faizan Abbas',
      nameLower: 'faizan abbas',
      email: 'superadmin@gmail.com',
      emailLower: 'superadmin@gmail.com',
      role: 'super_admin',
      roleLabel: 'Super Admin',
      status: 'active',
      facilityId: null,
      displayName: 'Faizan Abbas',
    },
  },
  {
    email: 'admin@gmail.com',
    password: 'Abcd@123',
    profile: {
      name: 'Facility Admin',
      nameLower: 'facility admin',
      email: 'admin@gmail.com',
      emailLower: 'admin@gmail.com',
      role: 'facility_admin',
      roleLabel: 'Facility Admin',
      status: 'active',
      facilityId: 'inst_maple',
      displayName: 'Facility Admin',
    },
  },
]

async function authSignUp(email, password) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  )
  const data = await res.json()
  if (data.error) {
    if (data.error.message === 'EMAIL_EXISTS') {
      return authSignIn(email, password)
    }
    throw new Error(`${email}: ${data.error.message}`)
  }
  return data
}

async function authSignIn(email, password) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  )
  const data = await res.json()
  if (data.error) throw new Error(`${email}: ${data.error.message}`)
  return data
}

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
    return {
      arrayValue: { values: value.map(toFirestoreValue) },
    }
  }
  if (typeof value === 'object') {
    const fields = {}
    for (const [k, v] of Object.entries(value)) {
      fields[k] = toFirestoreValue(v)
    }
    return { mapValue: { fields } }
  }
  return { stringValue: String(value) }
}

async function deleteDoc(idToken, collection, docId) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/${collection}/${docId}`
  const res = await fetch(url, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${idToken}` },
  })
  if (!res.ok && res.status !== 404) {
    const err = await res.text()
    throw new Error(`Firestore delete ${collection}/${docId}: ${err}`)
  }
}

async function upsertDoc(idToken, collection, docId, data) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/${collection}/${docId}`
  const fields = {}
  for (const [k, v] of Object.entries(data)) {
    fields[k] = toFirestoreValue(v)
  }
  const now = new Date().toISOString()
  fields.createdAt = { timestampValue: now }
  fields.updatedAt = { timestampValue: now }

  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields }),
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Firestore ${collection}/${docId}: ${err}`)
  }
}

function deployRules(content) {
  const rulesPath = resolve(root, 'firestore.rules')
  const backupPath = resolve(root, 'firestore.rules.backup')
  const original = readFileSync(rulesPath, 'utf8')
  writeFileSync(backupPath, original)
  writeFileSync(rulesPath, content)
  try {
    execSync(
      `npx firebase deploy --only firestore:rules --project ${PROJECT_ID}`,
      { cwd: root, stdio: 'inherit' },
    )
  } finally {
    writeFileSync(rulesPath, original)
    try {
      unlinkSync(backupPath)
    } catch {
      /* ignore */
    }
  }
}

const FACILITY_ID = 'inst_maple'

const seedData = {
  institutions: [
    {
      id: FACILITY_ID,
      data: {
        name: 'Maple Senior Living',
        nameLower: 'maple senior living',
        location: 'New York, USA',
        facilityAdmin: 'Facility Admin',
        facilityAdminId: null,
        residents: 320,
        status: 'active',
      },
    },
    {
      id: 'inst_oak',
      data: {
        name: 'Oak Grove Residences',
        nameLower: 'oak grove residences',
        location: 'Boston, USA',
        facilityAdmin: 'Jane Cooper',
        facilityAdminId: null,
        residents: 210,
        status: 'active',
      },
    },
    {
      id: 'inst_pine',
      data: {
        name: 'Pine Valley Care',
        nameLower: 'pine valley care',
        location: 'Chicago, USA',
        facilityAdmin: 'Robert Fox',
        facilityAdminId: null,
        residents: 145,
        status: 'inactive',
      },
    },
  ],
  drivers: Array.from({ length: 12 }, (_, i) => ({
    id: `drv_${i + 1}`,
    data: {
      name: `Robert Davis ${i + 1}`,
      nameLower: `robert davis ${i + 1}`,
      phone: '000-000-000',
      email: `driver${i + 1}@smartwise.app`,
      facility: 'Maple Senior Living',
      facilityId: FACILITY_ID,
      status: i % 2 === 0 ? 'active' : 'inactive',
    },
  })),
  sensors: [
    {
      id: 'SS7000E9C1',
      data: {
        sensorId: 'SS7000E9C1',
        sensorIdLower: 'ss7000e9c1',
        externalDeviceId: 'SS7000E9C1',
        containerId: 2803548,
        containerCode: 'Bin2',
        location: 'Bin2, Maple Senior Living',
        battery: '100%',
        batteryPercent: 100,
        batteryVoltage: 3.62,
        fillPercent: 46,
        binFillPercent: 46,
        status: 'online',
        enabled: true,
        provider: 'sensoneo',
        facilityId: FACILITY_ID,
        facility: 'Maple Senior Living',
      },
    },
  ],
  residents: Array.from({ length: 12 }, (_, i) => ({
    id: `res_${i + 1}`,
    data: {
      name: `Jhon Smith ${i + 1}`,
      nameLower: `jhon smith ${i + 1}`,
      contact: `jhon${i + 1}@gmail.com`,
      apartment: `A-${10 + i}`,
      building: `A-${10 + i} 320`,
      status: i % 2 === 0 ? 'active' : 'inactive',
      facilityId: FACILITY_ID,
      binSensorId: 'SS7000E9C1',
    },
  })),
  pickupRequests: Array.from({ length: 12 }, (_, i) => ({
    id: `pickup_${i + 1}`,
    data: {
      requestId: `REQ-${1000 + i}`,
      address: 'Maple Senior',
      wasteType: ['Recycling', 'General', 'Canal Waste', 'Maintenance'][i % 4],
      driverName: 'Smith',
      driverId: `drv_${(i % 6) + 1}`,
      date: '03-06-24',
      status: i % 2 === 0 ? 'active' : 'inactive',
      facilityId: FACILITY_ID,
    },
  })),
  announcements: Array.from({ length: 8 }, (_, i) => ({
    id: `ann_${i + 1}`,
    data: {
      title: 'Water Shutdown',
      titleLower: 'water shutdown',
      message: '1.2 KM Away',
      audience: 'Residents',
      status: 'active',
      facilityId: FACILITY_ID,
    },
  })),
  driverMonitoring: Array.from({ length: 8 }, (_, i) => ({
    id: `mon_${i + 1}`,
    data: {
      name: `Robert Davis ${i + 1}`,
      nameLower: `robert davis ${i + 1}`,
      location: `${(1.2 + i * 0.3).toFixed(1)} KM Away`,
      currentJob: i % 2 === 0 ? 'Pickup in progress' : 'En route',
      status: i % 2 === 0 ? 'online' : 'offline',
      enabled: true,
      facilityId: FACILITY_ID,
      driverId: `drv_${i + 1}`,
    },
  })),
  notifications: [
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
  ],
  alerts: [
    {
      id: 'alert_1',
      data: {
        severity: 'critical',
        type: 'sensor',
        message: 'Sensors need attention',
        status: 'active',
        facilityId: FACILITY_ID,
      },
    },
    {
      id: 'alert_2',
      data: {
        severity: 'critical',
        type: 'sensor',
        message: 'Battery low on SEN-002',
        status: 'active',
        facilityId: FACILITY_ID,
      },
    },
    {
      id: 'alert_3',
      data: {
        severity: 'critical',
        type: 'sensor',
        message: 'Offline sensor cluster Pin-B3',
        status: 'active',
        facilityId: null,
      },
    },
  ],
  stats: [
    {
      id: 'overview',
      data: {
        totalFacilities: 18,
        totalResidents: 6789,
        totalDrivers: 124,
        totalPickups: 218,
        criticalAlerts: 3,
        criticalAlertsMessage: 'Sensors need attention',
      },
    },
    {
      id: 'pickupTrends_weekly',
      data: {
        points: [
          { date: '1 Mar', completed: 420, pending: 80 },
          { date: '2 Mar', completed: 510, pending: 140 },
          { date: '3 Mar', completed: 390, pending: 60 },
          { date: '4 Mar', completed: 560, pending: 180 },
          { date: '5 Mar', completed: 470, pending: 110 },
          { date: '6 Mar', completed: 530, pending: 95 },
          { date: '7 Mar', completed: 490, pending: 150 },
        ],
      },
    },
    {
      id: 'pickupTrends_daily',
      data: {
        points: [
          { date: '6 AM', completed: 40, pending: 12 },
          { date: '9 AM', completed: 95, pending: 28 },
          { date: '12 PM', completed: 150, pending: 45 },
          { date: '3 PM', completed: 180, pending: 38 },
          { date: '6 PM', completed: 130, pending: 52 },
          { date: '9 PM', completed: 70, pending: 22 },
        ],
      },
    },
    {
      id: 'pickupTrends_monthly',
      data: {
        points: [
          { date: 'Week 1', completed: 320, pending: 90 },
          { date: 'Week 2', completed: 410, pending: 120 },
          { date: 'Week 3', completed: 380, pending: 75 },
          { date: 'Week 4', completed: 460, pending: 140 },
        ],
      },
    },
    {
      id: 'wasteDistribution',
      data: {
        slices: [
          { name: 'General', value: 52, color: '#3C7A4E' },
          { name: 'Recycling', value: 20, color: '#E8A93C' },
          { name: 'Canal Waste', value: 18, color: '#C15B3C' },
          { name: 'Maintenance', value: 10, color: '#CECECE' },
        ],
      },
    },
  ],
}

async function main() {
  console.log('1/4 Opening Firestore rules for seed…')
  deployRules(OPEN_RULES)

  console.log('2/4 Creating Auth users…')
  const tokens = {}
  for (const user of USERS) {
    const auth = await authSignUp(user.email, user.password)
    tokens[user.email] = auth
    console.log(`  ✓ ${user.email} (${auth.localId})`)
  }

  const adminToken = tokens['superadmin@gmail.com'].idToken
  const adminUid = tokens['superadmin@gmail.com'].localId
  const facilityUid = tokens['admin@gmail.com'].localId

  console.log('3/4 Writing Firestore documents…')

  await upsertDoc(adminToken, 'users', adminUid, {
    ...USERS[0].profile,
    uid: adminUid,
  })
  await upsertDoc(adminToken, 'users', facilityUid, {
    ...USERS[1].profile,
    uid: facilityUid,
    facilityAdminId: facilityUid,
  })

  // Link institution admin id
  seedData.institutions[0].data.facilityAdminId = facilityUid

  for (const [collection, rows] of Object.entries(seedData)) {
    for (const row of rows) {
      await upsertDoc(adminToken, collection, row.id, row.data)
    }
    console.log(`  ✓ ${collection} (${rows.length})`)
  }

  for (let i = 1; i <= 12; i += 1) {
    await deleteDoc(adminToken, 'sensors', `sen_${i}`)
  }
  console.log('  ✓ removed demo sensors sen_1–sen_12')

  console.log('4/4 Restoring production Firestore rules…')
  execSync(
    `npx firebase deploy --only firestore:rules --project ${PROJECT_ID}`,
    { cwd: root, stdio: 'inherit' },
  )

  console.log('\nSeed complete.')
  console.log('Login:')
  console.log('  superadmin@gmail.com / Abcd@123')
  console.log('  admin@gmail.com / Abcd@123')
}

main().catch((err) => {
  console.error(err)
  console.error('\nAttempting to restore production rules…')
  try {
    execSync(
      `npx firebase deploy --only firestore:rules --project ${PROJECT_ID}`,
      { cwd: root, stdio: 'inherit' },
    )
  } catch {
    /* ignore */
  }
  process.exit(1)
})
