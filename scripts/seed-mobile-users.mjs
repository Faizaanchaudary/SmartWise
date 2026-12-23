/**
 * Seeds mobile Auth users and links them to Maple facility records.
 *
 * Usage (from Admin/):
 *   node scripts/seed-mobile-users.mjs
 *
 * Requires .env.local with VITE_FIREBASE_API_KEY and VITE_FIREBASE_PROJECT_ID.
 * Signs in as superadmin@gmail.com / Abcd@123 when that account exists so
 * existing drv_1 and Maple residents can be linked.
 */
import { readFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')

function loadEnvLocal() {
  const path = resolve(root, '.env.local')
  if (!existsSync(path)) {
    throw new Error('Missing .env.local — copy from .env.example')
  }
  const env = {}
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const i = trimmed.indexOf('=')
    if (i === -1) continue
    env[trimmed.slice(0, i)] = trimmed.slice(i + 1)
  }
  return env
}

const env = loadEnvLocal()
const API_KEY = env.VITE_FIREBASE_API_KEY
const PROJECT_ID = env.VITE_FIREBASE_PROJECT_ID
const FACILITY_ID = 'inst_maple'
const FACILITY_NAME = 'Maple Senior Living'
const PASSWORD = 'Abcd@123'

if (!API_KEY || !PROJECT_ID) {
  throw new Error('VITE_FIREBASE_API_KEY and VITE_FIREBASE_PROJECT_ID required')
}

const identityBase = 'https://identitytoolkit.googleapis.com/v1'
const firestoreBase = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`

async function signUp(email, password) {
  const res = await fetch(`${identityBase}/accounts:signUp?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  })
  const data = await res.json()
  if (data.error) {
    if (data.error.message === 'EMAIL_EXISTS') {
      const login = await fetch(
        `${identityBase}/accounts:signInWithPassword?key=${API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, returnSecureToken: true }),
        },
      )
      const loginData = await login.json()
      if (loginData.error) throw new Error(`${email}: ${loginData.error.message}`)
      return loginData
    }
    throw new Error(`${email}: ${data.error.message}`)
  }
  return data
}

function ts() {
  return { timestampValue: new Date().toISOString() }
}

function str(value) {
  return { stringValue: String(value ?? '') }
}

function num(value) {
  return { doubleValue: Number(value) }
}

function bool(value) {
  return { booleanValue: Boolean(value) }
}

function nullVal() {
  return { nullValue: null }
}

function fieldStr(fields, key) {
  const field = fields?.[key]
  if (!field) return ''
  return field.stringValue ?? ''
}

async function patchDoc(collection, id, fields, idToken) {
  const mask = Object.keys(fields)
    .map((name) => `updateMask.fieldPaths=${encodeURIComponent(name)}`)
    .join('&')
  const res = await fetch(`${firestoreBase}/${collection}/${id}?${mask}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ fields }),
  })
  const data = await res.json()
  if (data.error) {
    throw new Error(`${collection}/${id}: ${data.error.message}`)
  }
  return data
}

async function getDoc(collection, id, idToken) {
  const res = await fetch(`${firestoreBase}/${collection}/${id}`, {
    headers: { Authorization: `Bearer ${idToken}` },
  })
  if (res.status === 404) return null
  const data = await res.json()
  if (data.error) {
    if (data.error.status === 'NOT_FOUND') return null
    throw new Error(`${collection}/${id}: ${data.error.message}`)
  }
  return { id, fields: data.fields || {} }
}

async function listDocs(collection, idToken) {
  const res = await fetch(`${firestoreBase}/${collection}?pageSize=200`, {
    headers: { Authorization: `Bearer ${idToken}` },
  })
  const data = await res.json()
  if (data.error) throw new Error(`list ${collection}: ${data.error.message}`)
  return (data.documents || []).map((doc) => ({
    id: doc.name.split('/').pop(),
    fields: doc.fields || {},
  }))
}

function todayLabel() {
  const date = new Date()
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const yy = String(date.getFullYear()).slice(-2)
  return `${dd}-${mm}-${yy}`
}

async function adminToken() {
  const login = await fetch(
    `${identityBase}/accounts:signInWithPassword?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'superadmin@gmail.com',
        password: PASSWORD,
        returnSecureToken: true,
      }),
    },
  )
  const data = await login.json()
  if (data.error) {
    console.warn(`Super admin login failed: ${data.error.message}`)
    return ''
  }
  return data.idToken
}

async function seedResident(token) {
  const email = 'faizaanchaudary@gmail.com'
  const auth = await signUp(email, PASSWORD)
  const uid = auth.localId
  let residentId = `res_${uid}`
  let name = 'Sarah Johnson'
  let apartment = '205'
  let building = FACILITY_NAME

  if (token) {
    const residents = await listDocs('residents', token)
    const maple = residents.filter(
      (doc) => fieldStr(doc.fields, 'facilityId') === FACILITY_ID,
    )
    const linked =
      maple.find((doc) => fieldStr(doc.fields, 'authUid') === uid) ||
      maple.find((doc) => !fieldStr(doc.fields, 'authUid'))
    if (linked) {
      residentId = linked.id
      name = fieldStr(linked.fields, 'name') || name
      apartment = fieldStr(linked.fields, 'apartment') || apartment
      building = fieldStr(linked.fields, 'building') || building
      const patch = {
        authUid: str(uid),
        updatedAt: ts(),
      }
      if (!fieldStr(linked.fields, 'binSensorId')) {
        patch.binSensorId = str('SS7000E9C1')
      }
      await patchDoc('residents', residentId, patch, token)
    } else {
      await patchDoc(
        'residents',
        residentId,
        {
          name: str(name),
          nameLower: str(name.toLowerCase()),
          contact: str(email),
          apartment: str(apartment),
          building: str(building),
          status: str('active'),
          facilityId: str(FACILITY_ID),
          authUid: str(uid),
          binSensorId: str('SS7000E9C1'),
          phone: str('555-0101'),
          createdAt: ts(),
          updatedAt: ts(),
        },
        token,
      )
    }
  }

  await patchDoc(
    'users',
    uid,
    {
      uid: str(uid),
      name: str(name),
      nameLower: str(name.toLowerCase()),
      displayName: str(name),
      email: str(email),
      emailLower: str(email.toLowerCase()),
      role: str('resident'),
      roleLabel: str('Resident'),
      status: str('active'),
      facilityId: str(FACILITY_ID),
      residentId: str(residentId),
      driverId: nullVal(),
      phone: str('555-0101'),
      photoUrl: nullVal(),
      createdAt: ts(),
      updatedAt: ts(),
    },
    token || auth.idToken,
  )

  if (!token) {
    await patchDoc(
      'residents',
      residentId,
      {
        name: str(name),
        nameLower: str(name.toLowerCase()),
        contact: str(email),
        apartment: str(apartment),
        building: str(building),
        status: str('active'),
        facilityId: str(FACILITY_ID),
        authUid: str(uid),
        binSensorId: str('SS7000E9C1'),
        phone: str('555-0101'),
        createdAt: ts(),
        updatedAt: ts(),
      },
      auth.idToken,
    )
  }

  console.log(`Resident: ${email} / ${PASSWORD} (uid=${uid}, residentId=${residentId})`)
  return { uid, residentId, name, apartment, building, token: auth.idToken }
}

async function seedDriver(token) {
  const email = 'driver@gmail.com'
  const auth = await signUp(email, PASSWORD)
  const uid = auth.localId
  const driverId = 'drv_1'
  const existing = token ? await getDoc('drivers', driverId, token) : null
  const name = existing ? fieldStr(existing.fields, 'name') || 'John Smith' : 'John Smith'

  const driverFields = {
    authUid: str(uid),
    email: str(email),
    facility: str(FACILITY_NAME),
    facilityId: str(FACILITY_ID),
    status: str('active'),
    updatedAt: ts(),
  }
  if (!existing || !fieldStr(existing.fields, 'name')) {
    driverFields.name = str(name)
    driverFields.nameLower = str(name.toLowerCase())
  }
  if (!existing || !fieldStr(existing.fields, 'phone')) driverFields.phone = str('555-0202')
  if (!existing || !fieldStr(existing.fields, 'truckNumber')) {
    driverFields.truckNumber = str('Truck #3')
  }
  if (!existing || !fieldStr(existing.fields, 'truckPlate')) {
    driverFields.truckPlate = str('ABC 1234')
  }
  if (!existing || !fieldStr(existing.fields, 'shiftStart')) {
    driverFields.shiftStart = str('8:00 AM')
  }
  if (!existing || !fieldStr(existing.fields, 'shiftEnd')) {
    driverFields.shiftEnd = str('4:00 PM')
  }
  if (!existing || !fieldStr(existing.fields, 'photoUrl')) {
    driverFields.photoUrl = str('https://randomuser.me/api/portraits/men/32.jpg')
  }
  if (!existing) {
    driverFields.rating = num(4.9)
    driverFields.earningsToday = num(48)
    driverFields.jobsToday = num(8)
    driverFields.completedToday = num(5)
    driverFields.isOnline = bool(false)
    driverFields.createdAt = ts()
  }

  const writer = token || auth.idToken
  await patchDoc(
    'users',
    uid,
    {
      uid: str(uid),
      name: str(name),
      nameLower: str(name.toLowerCase()),
      displayName: str(name),
      email: str(email),
      emailLower: str(email.toLowerCase()),
      role: str('driver'),
      roleLabel: str('Driver'),
      status: str('active'),
      facilityId: str(FACILITY_ID),
      residentId: nullVal(),
      driverId: str(driverId),
      phone: str('555-0202'),
      photoUrl: str('https://randomuser.me/api/portraits/men/32.jpg'),
      createdAt: ts(),
      updatedAt: ts(),
    },
    writer,
  )

  if (existing && !token) {
    console.warn('drv_1 exists but super admin login failed, so authUid was not updated.')
  } else {
    await patchDoc('drivers', driverId, driverFields, writer)
  }

  console.log(`Driver: ${email} / ${PASSWORD} (uid=${uid}, driverId=${driverId})`)
  return { uid, driverId, name }
}

async function seedSamplePickup(token, resident) {
  if (!token) return
  await patchDoc(
    'pickupRequests',
    'pickup_demo_pending',
    {
      requestId: str('REQ-9001'),
      address: str(`Apartment ${resident.apartment} · ${resident.building}`),
      wasteType: str('General'),
      driverName: str('Unassigned'),
      driverId: nullVal(),
      residentId: str(resident.residentId),
      residentName: str(resident.name),
      apartment: str(resident.apartment),
      building: str(resident.building),
      phone: str('555-0101'),
      date: str(todayLabel()),
      status: str('pending'),
      facilityId: str(FACILITY_ID),
      createdByUid: str(resident.uid),
      binFillPercent: num(92),
      binCapacity: str('240L'),
      etaMinutes: num(15),
      distanceKm: num(1.2),
      createdAt: ts(),
      updatedAt: ts(),
    },
    token,
  )
  await patchDoc(
    'sensors',
    'SS7000E9C1',
    {
      updatedAt: ts(),
    },
    token,
  )
  console.log('Sample pending pickup: pickup_demo_pending')
}

async function main() {
  console.log(`Seeding mobile users for ${PROJECT_ID}...`)
  const token = await adminToken()
  const resident = await seedResident(token)
  await seedDriver(token)
  await seedSamplePickup(token, resident)
  console.log('\nDemo mobile logins:')
  console.log('  faizaanchaudary@gmail.com / Abcd@123')
  console.log('  driver@gmail.com / Abcd@123')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
