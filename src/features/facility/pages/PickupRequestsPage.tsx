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
  createPickupRequest,
  deletePickupRequest,
  listPickupRequests,
  updatePickupRequest,
} from '@/services/firestore/collections'
import type { PickupRequest } from '@/types/domain'
import { exportToCsv } from '@/utils/exportCsv'
import styles from '@/styles/ManagementPage.module.css'

type ModalMode = 'create' | 'edit' | 'view'

const emptyForm = {
  requestId: '',
  address: '',
  wasteType: 'Recycling',
  driverName: '',
  date: '',
  status: 'active' as Extract<PickupRequest['status'], 'active' | 'inactive'>,
}

export function PickupRequestsPage() {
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
      listPickupRequests({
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
  } = usePaginatedCollection<PickupRequest>(fetcher, {
    search: query,
    facilityId,
    enabled: Boolean(facilityId),
  })

  const filtered = query.trim()
    ? items.filter((row) => {
        const q = query.trim().toLowerCase()
        return (
          row.requestId.toLowerCase().includes(q) ||
          row.address.toLowerCase().includes(q) ||
          row.wasteType.toLowerCase().includes(q) ||
          row.driverName.toLowerCase().includes(q)
        )
      })
    : items

  const readOnly = mode === 'view'

  function openCreate() {
    setMode('create')
    setEditingId(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  function openEdit(row: PickupRequest, nextMode: 'edit' | 'view') {
    setMode(nextMode)
    setEditingId(row.id)
    setForm({
      requestId: row.requestId,
      address: row.address,
      wasteType: row.wasteType,
      driverName: row.driverName,
      date: row.date,
      status: row.status === 'active' ? 'active' : 'inactive',
    })
    setModalOpen(true)
  }

  async function toggleStatus(row: PickupRequest) {
    const status = row.status === 'active' ? 'inactive' : 'active'
    await updatePickupRequest(row.id, { status })
    patchItem(row.id, { status })
  }

  async function confirmDelete() {
    if (!deleteId) return
    setDeleting(true)
    try {
      await deletePickupRequest(deleteId)
      removeItem(deleteId)
      setDeleteId(null)
    } finally {
      setDeleting(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (readOnly || !facilityId) return
    setSaving(true)
    try {
      const today =
        form.date ||
        new Date().toLocaleDateString('en-GB').replace(/\//g, '-')
      const payload = {
        requestId: form.requestId.trim() || `REQ-${Date.now()}`,
        address: form.address.trim() || 'Maple Senior',
        wasteType: form.wasteType,
        driverName: form.driverName.trim() || 'Unassigned',
        date: today,
        status: form.status,
        facilityId,
        driverId: null as string | null,
      }
      if (mode === 'edit' && editingId) {
        await updatePickupRequest(editingId, payload)
        patchItem(editingId, payload)
      } else {
        await createPickupRequest(payload)
        void refresh()
      }
      setModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  function handleExport() {
    exportToCsv('pickup-requests', filtered, [
      { key: 'requestId', header: 'Request ID' },
      { key: 'address', header: 'Address' },
      { key: 'wasteType', header: 'Waste Type' },
      { key: 'driverName', header: 'Driver Name' },
      { key: 'date', header: 'Date' },
      { key: 'status', header: 'Status' },
    ])
  }

  const columns: Column<PickupRequest>[] = [
    {
      key: 'requestId',
      header: 'Request ID',
      render: (row) => <span className={styles.primaryCell}>{row.requestId}</span>,
    },
    { key: 'address', header: 'Address', render: (row) => row.address },
    { key: 'wasteType', header: 'Waste Type', render: (row) => row.wasteType },
    { key: 'driverName', header: 'Driver Name', render: (row) => row.driverName },
    { key: 'date', header: 'Date', render: (row) => row.date },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusBadge
          status={row.status === 'active' ? 'active' : 'inactive'}
          onToggle={() => void toggleStatus(row)}
        />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <RowActions
          showView
          showEdit
          showDelete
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
        title="Pickup Requests"
        subtitle="Track and assign waste pickup requests."
      />
      <PageToolbar
        searchPlaceholder="Search Pickup Requests"
        searchValue={query}
        onSearchChange={setQuery}
        primaryLabel="Add Request"
        onPrimaryClick={openCreate}
        showExport
        onExportClick={handleExport}
      />
      {!loading ? (
        <DataTable columns={columns} rows={filtered} rowKey={(row) => row.id} />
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
            ? 'Add Pickup Request'
            : mode === 'edit'
              ? 'Edit Pickup Request'
              : 'Request Details'
        }
        subtitle="Create or update a pickup request."
      >
        <form className={formStyles.form} onSubmit={(e) => void handleSubmit(e)}>
          <FormField
            label="Request ID"
            name="requestId"
            placeholder="REQ-1001"
            value={form.requestId}
            onChange={(e) => setForm((p) => ({ ...p, requestId: e.target.value }))}
            disabled={readOnly}
          />
          <FormField
            label="Address"
            name="address"
            value={form.address}
            onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
            disabled={readOnly}
          />
          <FormSelect
            label="Waste Type"
            name="wasteType"
            value={form.wasteType}
            onChange={(e) => setForm((p) => ({ ...p, wasteType: e.target.value }))}
            disabled={readOnly}
          >
            <option value="General">General</option>
            <option value="Recycling">Recycling</option>
            <option value="Canal Waste">Canal Waste</option>
            <option value="Maintenance">Maintenance</option>
          </FormSelect>
          <FormField
            label="Driver Name"
            name="driverName"
            value={form.driverName}
            onChange={(e) => setForm((p) => ({ ...p, driverName: e.target.value }))}
            disabled={readOnly}
          />
          <FormField
            label="Date"
            name="date"
            placeholder="03-06-24"
            value={form.date}
            onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
            disabled={readOnly}
          />
          <FormSelect
            label="Status"
            name="status"
            value={form.status}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                status: e.target.value as 'active' | 'inactive',
              }))
            }
            disabled={readOnly}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </FormSelect>
          <div className={formStyles.actions}>
            <Button type="button" variant="export" onClick={() => setModalOpen(false)}>
              {readOnly ? 'Close' : 'Cancel'}
            </Button>
            {!readOnly ? (
              <Button type="submit" loading={saving}>
                {mode === 'edit' ? 'Save Changes' : 'Add Request'}
              </Button>
            ) : null}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        message="Delete this pickup request? This cannot be undone."
        confirming={deleting}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  )
}
