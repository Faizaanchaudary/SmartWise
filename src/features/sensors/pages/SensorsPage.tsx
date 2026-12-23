import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { collection, limit, onSnapshot, query as fsQuery } from 'firebase/firestore'
import {
  Button,
  ConfirmDialog,
  DataTable,
  type Column,
  FormField,
  FormSelect,
  Modal,
  PageHeader,
  PageToolbar,
  RowActions,
  StatusBadge,
} from '@/components/ui'
import formStyles from '@/components/ui/FormModal.module.css'
import { db } from '@/lib/firebase'
import {
  createSensor,
  deleteSensor,
  listInstitutions,
  updateSensor,
} from '@/services/firestore/collections'
import { createNotification } from '@/services/firestore/notifications.service'
import { apiRequest } from '@/services/api.client'
import type { Institution, Sensor } from '@/types/domain'
import { formatLocalDateTime } from '@/utils/datetime'
import { exportToCsv } from '@/utils/exportCsv'
import { formatBattery, isDemoSensor } from '@/utils/sensorBattery'
import styles from '@/styles/ManagementPage.module.css'

type ModalMode = 'create' | 'edit' | 'view'

const emptyForm = {
  sensorId: '',
  externalDeviceId: '',
  location: '',
  battery: '',
  fillPercent: '',
  facilityId: 'inst_maple',
  provider: 'sensoneo',
  status: 'online' as Sensor['status'],
}

function formatFill(value?: number | null) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—'
  return `${Math.round(value)}%`
}

export function SensorsPage() {
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [mode, setMode] = useState<ModalMode>('create')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [facilities, setFacilities] = useState<Institution[]>([])
  const [allItems, setAllItems] = useState<Sensor[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    const sensorsQuery = fsQuery(collection(db, 'sensors'), limit(200))
    const unsub = onSnapshot(
      sensorsQuery,
      (snap) => {
        const rows = snap.docs
          .map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }) as Sensor)
          .filter((row) => !isDemoSensor(row.id, row.sensorId))
        rows.sort((a, b) => a.sensorId.localeCompare(b.sensorId))
        setAllItems(rows)
        setLoading(false)
        setError(null)
      },
      (err) => {
        setError(err.message)
        setLoading(false)
      },
    )
    return unsub
  }, [])

  const items = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return allItems
    return allItems.filter((row) => {
      const haystack = [
        row.sensorId,
        row.externalDeviceId,
        row.location,
        row.facility,
        row.facilityId,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(needle)
    })
  }, [allItems, query])

  useEffect(() => {
    void listInstitutions({ pageSize: 100 })
      .then((page) => setFacilities(page.items))
      .catch(() => setFacilities([]))
  }, [])

  const readOnly = mode === 'view'

  function openCreate() {
    setMode('create')
    setEditingId(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  function openEdit(row: Sensor, nextMode: 'edit' | 'view') {
    setMode(nextMode)
    setEditingId(row.id)
    setForm({
      sensorId: row.sensorId,
      externalDeviceId: row.externalDeviceId || '',
      location: row.location,
      battery: row.battery,
      fillPercent:
        typeof row.fillPercent === 'number' ? String(row.fillPercent) : '',
      facilityId: row.facilityId || 'inst_maple',
      provider: row.provider || 'sensoneo',
      status: row.status,
    })
    setModalOpen(true)
  }

  async function toggleStatus(row: Sensor) {
    const status = row.status === 'online' ? 'offline' : 'online'
    await updateSensor(row.id, { status })

    if (status === 'offline') {
      void createNotification({
        title: 'Sensor Offline',
        message: `${row.sensorId} at ${row.location} went offline.`,
        type: 'critical',
        audience: 'all',
        facilityId: row.facilityId,
      })
    }
  }

  async function confirmDelete() {
    if (!deleteId) return
    setDeleting(true)
    try {
      await deleteSensor(deleteId)
      setDeleteId(null)
    } finally {
      setDeleting(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (readOnly) return
    if (!form.sensorId.trim() || !form.location.trim()) return
    setSaving(true)
    try {
      const fillParsed = form.fillPercent.trim()
        ? Number.parseFloat(form.fillPercent)
        : null
      const fillPercent =
        fillParsed != null && Number.isFinite(fillParsed)
          ? Math.max(0, Math.min(100, Math.round(fillParsed)))
          : null
      const facility = facilities.find((item) => item.id === form.facilityId)
      const payload = {
        sensorId: form.sensorId.trim(),
        externalDeviceId:
          form.externalDeviceId.trim() || form.sensorId.trim(),
        location: form.location.trim(),
        battery: form.battery.trim() || '100%',
        fillPercent,
        status: form.status,
        enabled: true,
        provider: form.provider.trim() || 'sensoneo',
        facilityId: form.facilityId || null,
        facility: facility?.name,
      }
      if (mode === 'edit' && editingId) {
        await updateSensor(editingId, payload)
      } else {
        await createSensor(payload)
      }
      setModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  function handleExport() {
    exportToCsv('sensors', items, [
      { key: 'sensorId', header: 'Sensor ID' },
      { key: 'externalDeviceId', header: 'External Device ID' },
      { key: 'location', header: 'Location' },
      { key: 'fillPercent', header: 'Fill %' },
      { key: 'battery', header: 'Battery' },
      { key: 'facilityId', header: 'Facility' },
      { key: 'status', header: 'Status' },
      { key: 'provider', header: 'Provider' },
    ])
  }

  const columns: Column<Sensor>[] = [
    {
      key: 'sensorId',
      header: 'Sensor ID',
      render: (row) => <span className={styles.primaryCell}>{row.sensorId}</span>,
    },
    { key: 'location', header: 'Location', render: (row) => row.location },
    {
      key: 'fillPercent',
      header: 'Fill',
      render: (row) => formatFill(row.fillPercent ?? row.binFillPercent),
    },
    {
      key: 'battery',
      header: 'Battery',
      render: (row) =>
        formatBattery({
          battery: row.battery,
          batteryPercent: row.batteryPercent,
          batteryVoltage: row.batteryVoltage,
        }),
    },
    {
      key: 'lastMeasuredAt',
      header: 'Measured',
      render: (row) =>
        formatLocalDateTime(row.lastMeasuredAtUtc || row.lastMeasuredAt),
    },
    {
      key: 'facilityId',
      header: 'Facility',
      render: (row) => row.facility || row.facilityId || '—',
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusBadge
          status={row.status}
          onToggle={() => void toggleStatus(row)}
        />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <RowActions
          showToggle
          showView
          showEdit
          showDelete
          toggled={row.status === 'online'}
          onToggle={() => void toggleStatus(row)}
          onView={() => openEdit(row, 'view')}
          onEdit={() => openEdit(row, 'edit')}
          onDelete={() => setDeleteId(row.id)}
        />
      ),
    },
  ]

  return (
    <div className={styles.page}>
      <PageHeader
        title="Sensors"
        subtitle="Live Sensoneo fill levels, battery, and measurement times."
      />
      <PageToolbar
        searchPlaceholder="Search Sensors"
        searchValue={query}
        onSearchChange={setQuery}
        primaryLabel="Add Sensor"
        onPrimaryClick={openCreate}
        showExport
        onExportClick={handleExport}
      />
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <Button
          variant="outline"
          size="sm"
          loading={syncing}
          onClick={() => {
            void (async () => {
              setSyncing(true)
              try {
                const result = await apiRequest('/sensoneo/sync', {
                  method: 'POST',
                })
                if (!result.success) {
                  setError(result.message || 'Could not sync Sensoneo data')
                }
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Sync failed')
              } finally {
                setSyncing(false)
              }
            })()
          }}
        >
          Sync from WMS
        </Button>
      </div>
      {loading ? (
        <p className={styles.error}>Loading live sensors…</p>
      ) : (
        <DataTable columns={columns} rows={items} rowKey={(row) => row.id} />
      )}
      {error ? <p className={styles.error}>{error}</p> : null}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          mode === 'create' ? 'Add Sensor' : mode === 'edit' ? 'Edit Sensor' : 'Sensor Details'
        }
        subtitle="Map a Sensoneo device to a facility bin."
      >
        <form className={formStyles.form} onSubmit={(e) => void handleSubmit(e)}>
          <FormField
            label="Sensor ID"
            name="sensorId"
            placeholder="SEN-001"
            value={form.sensorId}
            onChange={(e) => setForm((p) => ({ ...p, sensorId: e.target.value }))}
            required
            disabled={readOnly}
          />
          <FormField
            label="Sensoneo Device ID"
            name="externalDeviceId"
            placeholder="Same as Sensoneo serial / device id"
            value={form.externalDeviceId}
            onChange={(e) =>
              setForm((p) => ({ ...p, externalDeviceId: e.target.value }))
            }
            disabled={readOnly}
          />
          <FormField
            label="Location"
            name="location"
            placeholder="Home bin / Pin-B1"
            value={form.location}
            onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
            required
            disabled={readOnly}
          />
          <FormSelect
            label="Facility"
            name="facilityId"
            value={form.facilityId}
            onChange={(e) => setForm((p) => ({ ...p, facilityId: e.target.value }))}
            disabled={readOnly}
          >
            {facilities.length === 0 ? (
              <option value="inst_maple">inst_maple</option>
            ) : (
              facilities.map((facility) => (
                <option key={facility.id} value={facility.id}>
                  {facility.name}
                </option>
              ))
            )}
          </FormSelect>
          <FormField
            label="Fill %"
            name="fillPercent"
            placeholder="Updated live by Sensoneo"
            value={form.fillPercent}
            onChange={(e) => setForm((p) => ({ ...p, fillPercent: e.target.value }))}
            disabled={readOnly}
          />
          <FormField
            label="Battery"
            name="battery"
            placeholder="90%"
            value={form.battery}
            onChange={(e) => setForm((p) => ({ ...p, battery: e.target.value }))}
            disabled={readOnly}
          />
          <FormSelect
            label="Provider"
            name="provider"
            value={form.provider}
            onChange={(e) => setForm((p) => ({ ...p, provider: e.target.value }))}
            disabled={readOnly}
          >
            <option value="sensoneo">Sensoneo</option>
            <option value="manual">Manual</option>
          </FormSelect>
          <FormSelect
            label="Status"
            name="status"
            value={form.status}
            onChange={(e) =>
              setForm((p) => ({ ...p, status: e.target.value as Sensor['status'] }))
            }
            disabled={readOnly}
          >
            <option value="online">Online</option>
            <option value="offline">Offline</option>
          </FormSelect>
          <div className={formStyles.actions}>
            <Button type="button" variant="export" onClick={() => setModalOpen(false)}>
              {readOnly ? 'Close' : 'Cancel'}
            </Button>
            {!readOnly ? (
              <Button type="submit" loading={saving}>
                {mode === 'edit' ? 'Save Changes' : 'Add Sensor'}
              </Button>
            ) : null}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        message="Delete this sensor? This cannot be undone."
        confirming={deleting}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  )
}
