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
  createDriver,
  deleteDriver,
  listDrivers,
  updateDriver,
} from '@/services/firestore/collections'
import type { Driver } from '@/types/domain'
import { exportToCsv } from '@/utils/exportCsv'
import styles from '@/styles/ManagementPage.module.css'

type ModalMode = 'create' | 'edit' | 'view'

const emptyForm = {
  name: '',
  phone: '',
  email: '',
  facility: '',
  status: 'active' as Driver['status'],
}

export function DriversPage() {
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
      listDrivers({ search: args.search, cursor: args.cursor, withTotal: true }),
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
  } = usePaginatedCollection<Driver>(fetcher, { search: query })

  const readOnly = mode === 'view'

  function openCreate() {
    setMode('create')
    setEditingId(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  function openEdit(row: Driver, nextMode: 'edit' | 'view') {
    setMode(nextMode)
    setEditingId(row.id)
    setForm({
      name: row.name,
      phone: row.phone,
      email: row.email,
      facility: row.facility,
      status: row.status,
    })
    setModalOpen(true)
  }

  async function toggleStatus(row: Driver) {
    const status = row.status === 'active' ? 'inactive' : 'active'
    await updateDriver(row.id, { status })
    patchItem(row.id, { status })
  }

  async function confirmDelete() {
    if (!deleteId) return
    setDeleting(true)
    try {
      await deleteDriver(deleteId)
      removeItem(deleteId)
      setDeleteId(null)
    } finally {
      setDeleting(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (readOnly) return
    if (!form.name.trim() || !form.phone.trim() || !form.facility.trim()) return
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        facility: form.facility.trim(),
        status: form.status,
        facilityId: null as string | null,
      }
      if (mode === 'edit' && editingId) {
        await updateDriver(editingId, payload)
        patchItem(editingId, { ...payload, nameLower: payload.name.toLowerCase() })
      } else {
        await createDriver(payload)
        void refresh()
      }
      setModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  function handleExport() {
    exportToCsv('drivers', items, [
      { key: 'name', header: 'Driver Name' },
      { key: 'phone', header: 'Phone' },
      { key: 'email', header: 'Email' },
      { key: 'facility', header: 'Facility' },
      { key: 'status', header: 'Status' },
    ])
  }

  const columns: Column<Driver>[] = [
    {
      key: 'name',
      header: 'Driver Name',
      render: (row) => <span className={styles.primaryCell}>{row.name}</span>,
    },
    { key: 'phone', header: 'Phone', render: (row) => row.phone },
    { key: 'email', header: 'Email', render: (row) => row.email },
    { key: 'facility', header: 'Facility', render: (row) => row.facility },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusBadge status={row.status} onToggle={() => void toggleStatus(row)} />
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
          toggled={row.status === 'active'}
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
      <PageHeader title="Drivers" subtitle="Manage drivers across all facilities." />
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
          mode === 'create' ? 'Add Driver' : mode === 'edit' ? 'Edit Driver' : 'Driver Details'
        }
        subtitle="Create or update a driver profile."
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
          <div className={formStyles.row}>
            <FormField
              label="Phone"
              name="phone"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              required
              disabled={readOnly}
            />
            <FormField
              label="Email"
              name="email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              disabled={readOnly}
            />
          </div>
          <FormField
            label="Facility"
            name="facility"
            value={form.facility}
            onChange={(e) => setForm((p) => ({ ...p, facility: e.target.value }))}
            required
            disabled={readOnly}
          />
          <FormSelect
            label="Status"
            name="status"
            value={form.status}
            onChange={(e) =>
              setForm((p) => ({ ...p, status: e.target.value as Driver['status'] }))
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
                {mode === 'edit' ? 'Save Changes' : 'Add Driver'}
              </Button>
            ) : null}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        message="Delete this driver? This cannot be undone."
        confirming={deleting}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  )
}
