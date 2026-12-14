/**
 * One-shot: pull Sensoneo measurements + containers into Firestore sensors.
 *
 * Usage (from Admin/):
 *   node scripts/sync-sensoneo-now.mjs
 *
 * Uses .env.local (Firebase web key) + functions/.env.waste-management-edcfd (Sensoneo).
 * Signs in as superadmin@gmail.com / Abcd@123 to write sensors.
 */
import { readFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')

function loadEnvFile(path) {
  if (!existsSync(path)) return {}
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

const local = loadEnvFile(resolve(root, '.env.local'))
const sensoneo = loadEnvFile(
  resolve(root, 'functions', '.env.waste-management-edcfd'),
)

const API_KEY = local.VITE_FIREBASE_API_KEY
const PROJECT_ID = local.VITE_FIREBASE_PROJECT_ID || 'waste-management-edcfd'
const FACILITY_ID = sensoneo.SENSONEO_DEFAULT_FACILITY_ID || 'inst_maple'
const FACILITY_NAME = 'Maple Senior Living'
const SENSONEO_KEY =
  sensoneo.SENSONEO_SUBSCRIPTION_KEY || sensoneo.SENSONEO_API_KEY
const BASE = (sensoneo.SENSONEO_BASE_URL || 'https://api.sensoneo.com').replace(
  /\/$/,
  '',
)

if (!API_KEY) throw new Error('Missing VITE_FIREBASE_API_KEY in .env.local')
if (!SENSONEO_KEY) throw new Error('Missing SENSONEO_SUBSCRIPTION_KEY')

const identityBase = 'https://identitytoolkit.googleapis.com/v1'
const firestoreBase = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`

function ts() {
  return { timestampValue: new Date().toISOString() }
}
function str(value) {
  return { stringValue: String(value ?? '') }
}
function num(value) {
  return { doubleValue: Number(value) || 0 }
}
function int(value) {
  return { integerValue: String(Math.round(Number(value) || 0)) }
}
function bool(value) {
  return { booleanValue: Boolean(value) }
}
function nil() {
  return { nullValue: null }
}

async function signIn() {
  const res = await fetch(
    `${identityBase}/accounts:signInWithPassword?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'superadmin@gmail.com',
        password: 'Abcd@123',
        returnSecureToken: true,
      }),
    },
  )
  const data = await res.json()
  if (data.error) throw new Error(data.error.message)
  return data.idToken
}

async function sensoneoFetch(path, init = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json; api-version=1.0',
      'Cache-Control': 'no-cache',
      'Ocp-Apim-Subscription-Key': SENSONEO_KEY,
      'x-api-key': SENSONEO_KEY,
      ...(init.headers || {}),
    },
  })
  const text = await res.text()
  const body = text ? JSON.parse(text) : null
  if (!res.ok) {
    throw new Error(
      `Sensoneo ${res.status}: ${body?.title || body?.message || text}`,
    )
  }
  return body
}

function latestBySensor(measurements) {
  const map = new Map()
  for (const row of measurements || []) {
    const id = row.sensorId
    if (!id) continue
    const prev = map.get(id)
    const prevTs = Date.parse(prev?.measuredAt || '') || 0
    const nextTs = Date.parse(row.measuredAt || '') || 0
    if (!prev || nextTs >= prevTs) map.set(id, row)
  }
  return [...map.values()]
}

async function patchSensor(token, docId, fields) {
  const fieldPaths = Object.keys(fields)
    .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
    .join('&')
  const res = await fetch(
    `${firestoreBase}/sensors/${encodeURIComponent(docId)}?${fieldPaths}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
    },
  )
  const data = await res.json()
  if (data.error) {
    // Create if missing
    if (data.error.code === 404 || /not found/i.test(data.error.message || '')) {
      const create = await fetch(
        `${firestoreBase}/sensors?documentId=${encodeURIComponent(docId)}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            fields: {
              ...fields,
              createdAt: ts(),
            },
          }),
        },
      )
      const created = await create.json()
      if (created.error) throw new Error(created.error.message)
      return 'created'
    }
    throw new Error(data.error.message)
  }
  return 'updated'
}

async function listResidents(token) {
  const res = await fetch(
    `${firestoreBase}/residents?pageSize=100`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  const data = await res.json()
  if (data.error) throw new Error(data.error.message)
  return data.documents || []
}

async function patchResidentBin(token, docPath, binSensorId) {
  const id = docPath.split('/').pop()
  const res = await fetch(
    `${firestoreBase}/residents/${id}?updateMask.fieldPaths=binSensorId&updateMask.fieldPaths=updatedAt`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fields: {
          binSensorId: str(binSensorId),
          updatedAt: ts(),
        },
      }),
    },
  )
  const data = await res.json()
  if (data.error) throw new Error(data.error.message)
}

async function main() {
  console.log('Pulling Sensoneo measurements…')
  const dateTo = new Date()
  const dateFrom = new Date(dateTo.getTime() - 24 * 60 * 60 * 1000)
  const measurements = await sensoneoFetch('/sensor/data/measurements', {
    method: 'POST',
    body: JSON.stringify({
      dateFrom: dateFrom.toISOString(),
      dateTo: dateTo.toISOString(),
    }),
  })
  const latest = latestBySensor(measurements)
  console.log(`Got ${measurements.length} rows, ${latest.length} unique sensors`)

  console.log('Pulling Sensoneo containers…')
  const containers = await sensoneoFetch('/master/data/containers?culture=en')
  const bySensor = new Map(
    (containers || [])
      .filter((c) => c.sensorId)
      .map((c) => [c.sensorId, c]),
  )

  const token = await signIn()
  console.log('Signed into Firebase as superadmin')

  for (const row of latest) {
    const meta = bySensor.get(row.sensorId) || {}
    const fill = Number(row.percentCalculated) || 0
    const location =
      meta.address ||
      (row.containerCode ? `Container ${row.containerCode}` : 'Sensoneo bin')
    const fields = {
      sensorId: str(row.sensorId),
      sensorIdLower: str(String(row.sensorId).toLowerCase()),
      externalDeviceId: str(row.sensorId),
      containerCode: row.containerCode ? str(row.containerCode) : nil(),
      containerId: row.containerId != null ? int(row.containerId) : nil(),
      location: str(location),
      address: meta.address ? str(meta.address) : nil(),
      latitude: meta.latitude != null ? num(meta.latitude) : nil(),
      longitude: meta.longitude != null ? num(meta.longitude) : nil(),
      battery: str(`${row.batteryStatus ?? ''}V`),
      batteryPercent: num(0),
      batteryVoltage:
        row.batteryStatus != null ? num(row.batteryStatus) : nil(),
      fillPercent: num(fill),
      binFillPercent: num(fill),
      temperatureC: row.temperature != null ? num(row.temperature) : nil(),
      predictionFullAt: row.prediction ? str(row.prediction) : nil(),
      status: bool(row.upturned) ? str('offline') : str('online'),
      enabled: bool(true),
      provider: str('sensoneo'),
      facilityId: str(FACILITY_ID),
      facility: str(FACILITY_NAME),
      lastMeasuredAt: row.measuredAt ? str(row.measuredAt) : nil(),
      lastSyncedAt: ts(),
      updatedAt: ts(),
    }

    const action = await patchSensor(token, row.sensorId, fields)
    console.log(
      `${action}: ${row.sensorId} fill=${fill}% location=${location}`,
    )
  }

  // Point Maple demo residents still on sen_1 to the live Sensoneo sensor.
  if (latest[0]?.sensorId) {
    const liveId = latest[0].sensorId
    const residents = await listResidents(token)
    let linked = 0
    for (const doc of residents) {
      const bin = doc.fields?.binSensorId?.stringValue
      const facility = doc.fields?.facilityId?.stringValue
      if (facility !== FACILITY_ID) continue
      if (bin && bin !== 'sen_1' && bin !== liveId) continue
      await patchResidentBin(token, doc.name, liveId)
      linked += 1
    }
    console.log(`Linked ${linked} residents → binSensorId=${liveId}`)
  }

  console.log('Done.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
