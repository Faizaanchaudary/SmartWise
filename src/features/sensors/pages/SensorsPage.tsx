import { useCallback, useState, type FormEvent } from 'react'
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
  PaginationBar,
  RowActions,
  StatusBadge,
} from '@/components/ui'
import formStyles from '@/components/ui/FormModal.module.css'
import { usePaginatedCollection } from '@/hooks/usePaginatedCollection'
import {
  createSensor,
  deleteSensor,
  listSensors,
  updateSensor,
} from '@/services/firestore/collections'
import { createNotification } from '@/services/firestore/notifications.service'
import type { Sensor } from '@/types/domain'
import { exportToCsv } from '@/utils/exportCsv'
import styles from '@/styles/ManagementPage.module.css'

type ModalMode = 'create' | 'edit' | 'view'

const emptyForm = {
  sensorId: '',
  location: '',
  battery: '',
  status: 'online' as Sensor['status'],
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

  const fetcher = useCallback(
    (args: { search: string; cursor: string | null }) =>
      listSensors({ search: args.search, cursor: args.cursor, withTotal: true }),
    [],
  )

  const {
    items,
    loading,
    loadingMore,
    error,
    hasMore,
    total,
    loadMore,
    refresh,
    patchItem,
    removeItem,
  } = usePaginatedCollection<Sensor>(fetcher, { search: query })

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
      location: row.location,
      battery: row.battery,
      status: row.status,
    })
    setModalOpen(true)
  }

  async function toggleStatus(row: Sensor) {
    const status = row.status === 'online' ? 'offline' : 'online'
    await updateSensor(row.id, { status })
    patchItem(row.id, { status })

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
      removeItem(deleteId)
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
      const payload = {
        sensorId: form.sensorId.trim(),
        location: form.location.trim(),
        battery: form.battery.trim() || '100%',
        status: form.status,
        enabled: true,
        facilityId: null as string | null,
      }
      if (mode === 'edit' && editingId) {
        await updateSensor(editingId, payload)
        patchItem(editingId, {
          ...payload,
          sensorIdLower: payload.sensorId.toLowerCase(),
          batteryPercent: Number.parseInt(payload.battery, 10) || 100,
        })
      } else {
        await createSensor(payload)
        void refresh()
      }
      setModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  function handleExport() {
    exportToCsv('sensors', items, [
      { key: 'sensorId', header: 'Sensor ID' },
      { key: 'location', header: 'Location' },
      { key: 'battery', header: 'Battery' },
      { key: 'status', header: 'Status' },
      { key: 'enabled', header: 'Enabled' },
    ])
  }

  const columns: Column<Sensor>[] = [
    {
      key: 'sensorId',
      header: 'Sensor ID',
      render: (row) => <span className={styles.primaryCell}>{row.sensorId}</span>,
    },
    { key: 'location', header: 'Location', render: (row) => row.location },
    { key: 'battery', header: 'Battery', render: (row) => row.battery },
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
      <PageHeader title="Sensors" subtitle="Monitor waste bin sensors across facilities." />
      <PageToolbar
        searchPlaceholder="Search Sensors"
        searchValue={query}
        onSearchChange={setQuery}
        primaryLabel="Add Sensor"
        onPrimaryClick={openCreate}
        showExport
        onExportClick={handleExport}
      />
      {!loading ? (
        <DataTable columns={columns} rows={items} rowKey={(row) => row.id} />
      ) : null}
      <PaginationBar
        loading={loading}
        loadingMore={loadingMore}
        hasMore={hasMore}
        total={total}
        loadedCount={items.length}
        onLoadMore={loadMore}
        error={error}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          mode === 'create' ? 'Add Sensor' : mode === 'edit' ? 'Edit Sensor' : 'Sensor Details'
        }
        subtitle="Register or update a sensor device."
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
            label="Location"
            name="location"
            placeholder="Pin-B1"
            value={form.location}
            onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
            required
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
