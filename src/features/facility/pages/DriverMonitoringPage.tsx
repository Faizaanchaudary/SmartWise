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
import { useAuth } from '@/context/AuthContext'
import { usePaginatedCollection } from '@/hooks/usePaginatedCollection'
import {
  createMonitoredDriver,
  deleteMonitoredDriver,
  listMonitoredDrivers,
  updateMonitoredDriver,
} from '@/services/firestore/collections'
import type { MonitoredDriver } from '@/types/domain'
import { exportToCsv } from '@/utils/exportCsv'
import styles from '@/styles/ManagementPage.module.css'

type ModalMode = 'create' | 'edit' | 'view'

const emptyForm = {
  name: '',
  location: '',
  currentJob: '',
  status: 'online' as MonitoredDriver['status'],
}

export function DriverMonitoringPage() {
  const { profile } = useAuth()
  const facilityId = profile?.facilityId ?? null
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [mode, setMode] = useState<ModalMode>('create')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const fetcher = useCallback(
    (args: {
      search: string
      cursor: string | null
      facilityId?: string | null
    }) =>
      listMonitoredDrivers({
        search: args.search,
        cursor: args.cursor,
        facilityId: args.facilityId,
        withTotal: true,
      }),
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
  } = usePaginatedCollection<MonitoredDriver>(fetcher, {
    search: query,
    facilityId,
  })

  const readOnly = mode === 'view'

  function openCreate() {
    setMode('create')
    setEditingId(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  function openEdit(row: MonitoredDriver, nextMode: 'edit' | 'view') {
    setMode(nextMode)
    setEditingId(row.id)
    setForm({
      name: row.name,
      location: row.location,
      currentJob: row.currentJob,
      status: row.status,
    })
    setModalOpen(true)
  }

  async function toggleEnabled(row: MonitoredDriver) {
    await updateMonitoredDriver(row.id, { enabled: !row.enabled })
    patchItem(row.id, { enabled: !row.enabled })
  }

  async function confirmDelete() {
    if (!deleteId) return
    setDeleting(true)
    try {
      await deleteMonitoredDriver(deleteId)
      removeItem(deleteId)
      setDeleteId(null)
    } finally {
      setDeleting(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (readOnly || !form.name.trim()) return
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        location: form.location.trim(),
        currentJob: form.currentJob.trim(),
        status: form.status,
        enabled: true,
        facilityId,
        driverId: null as string | null,
      }
      if (mode === 'edit' && editingId) {
        await updateMonitoredDriver(editingId, payload)
        patchItem(editingId, {
          ...payload,
          nameLower: payload.name.toLowerCase(),
        })
      } else {
        await createMonitoredDriver(payload)
        void refresh()
      }
      setModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  function handleExport() {
    exportToCsv('driver-monitoring', items, [
      { key: 'name', header: 'Driver' },
      { key: 'location', header: 'Location' },
      { key: 'currentJob', header: 'Current Job' },
      { key: 'status', header: 'Status' },
      { key: 'enabled', header: 'Enabled' },
    ])
  }

  const columns: Column<MonitoredDriver>[] = [
    {
      key: 'name',
      header: 'Driver',
      render: (row) => <span className={styles.primaryCell}>{row.name}</span>,
    },
    { key: 'location', header: 'Location', render: (row) => row.location },
    { key: 'currentJob', header: 'Current Job', render: (row) => row.currentJob },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} showToggle={false} />,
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
          toggled={row.enabled}
          onToggle={() => void toggleEnabled(row)}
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
        title="Driver Monitoring"
        subtitle="Live status of drivers assigned to your facility."
      />
      <PageToolbar
        searchPlaceholder="Search Drivers"
        searchValue={query}
        onSearchChange={setQuery}
        primaryLabel="Add Driver"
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
          mode === 'create'
            ? 'Add Monitored Driver'
            : mode === 'edit'
              ? 'Edit Monitored Driver'
              : 'Driver Details'
        }
        subtitle="Track a driver’s live location and job."
      >
        <form className={formStyles.form} onSubmit={(e) => void handleSubmit(e)}>
          <FormField
            label="Driver Name"
            name="name"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            required
            disabled={readOnly}
          />
          <FormField
            label="Location"
            name="location"
            placeholder="1.2 KM Away"
            value={form.location}
            onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
            disabled={readOnly}
          />
          <FormField
            label="Current Job"
            name="currentJob"
            value={form.currentJob}
            onChange={(e) => setForm((p) => ({ ...p, currentJob: e.target.value }))}
            disabled={readOnly}
          />
          <FormSelect
            label="Status"
            name="status"
            value={form.status}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                status: e.target.value as MonitoredDriver['status'],
              }))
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
                {mode === 'edit' ? 'Save Changes' : 'Add Driver'}
              </Button>
            ) : null}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        message="Remove this monitored driver? This cannot be undone."
        confirming={deleting}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  )
}
