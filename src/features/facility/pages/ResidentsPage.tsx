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
  createResident,
  deleteResident,
  listResidents,
  updateResident,
} from '@/services/firestore/collections'
import type { Resident } from '@/types/domain'
import { exportToCsv } from '@/utils/exportCsv'
import styles from '@/styles/ManagementPage.module.css'

type ModalMode = 'create' | 'edit' | 'view'

const emptyForm = {
  name: '',
  contact: '',
  apartment: '',
  building: '',
  binSensorId: '',
  status: 'active' as Resident['status'],
}

export function ResidentsPage() {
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
      listResidents({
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
  } = usePaginatedCollection<Resident>(fetcher, {
    search: query,
    facilityId,
    enabled: Boolean(facilityId),
  })

  const readOnly = mode === 'view'

  function openCreate() {
    setMode('create')
    setEditingId(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  function openEdit(row: Resident, nextMode: 'edit' | 'view') {
    setMode(nextMode)
    setEditingId(row.id)
    setForm({
      name: row.name,
      contact: row.contact,
      apartment: row.apartment,
      building: row.building,
      binSensorId: row.binSensorId || '',
      status: row.status,
    })
    setModalOpen(true)
  }

  async function toggleStatus(row: Resident) {
    const status = row.status === 'active' ? 'inactive' : 'active'
    await updateResident(row.id, { status })
    patchItem(row.id, { status })
  }

  async function confirmDelete() {
    if (!deleteId) return
    setDeleting(true)
    try {
      await deleteResident(deleteId)
      removeItem(deleteId)
      setDeleteId(null)
    } finally {
      setDeleting(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (readOnly || !facilityId || !form.name.trim()) return
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        contact: form.contact.trim(),
        apartment: form.apartment.trim(),
        building: form.building.trim(),
        binSensorId: form.binSensorId.trim() || null,
        status: form.status,
        facilityId,
      }
      if (mode === 'edit' && editingId) {
        await updateResident(editingId, payload)
        patchItem(editingId, { ...payload, nameLower: payload.name.toLowerCase() })
      } else {
        await createResident(payload)
        void refresh()
      }
      setModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  function handleExport() {
    exportToCsv('residents', items, [
      { key: 'name', header: 'Resident' },
      { key: 'contact', header: 'Contact' },
      { key: 'apartment', header: 'Apartment' },
      { key: 'building', header: 'Building' },
      { key: 'binSensorId', header: 'Bin Sensor' },
      { key: 'status', header: 'Status' },
    ])
  }

  const columns: Column<Resident>[] = [
    {
      key: 'name',
      header: 'Resident',
      render: (row) => <span className={styles.primaryCell}>{row.name}</span>,
    },
    { key: 'contact', header: 'Contact', render: (row) => row.contact },
    { key: 'apartment', header: 'Apartments', render: (row) => row.apartment },
    { key: 'building', header: 'Building', render: (row) => row.building },
    {
      key: 'binSensorId',
      header: 'Bin Sensor',
      render: (row) => row.binSensorId || '—',
    },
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
      <PageHeader title="Residents" subtitle="Manage residents in your facility." />
      <PageToolbar
        searchPlaceholder="Search Residents"
        searchValue={query}
        onSearchChange={setQuery}
        primaryLabel="Add Resident"
        onPrimaryClick={openCreate}
        showExport
        onExportClick={handleExport}
      />
      {!facilityId ? (
        <p className={styles.error}>No facility assigned to this admin account.</p>
      ) : (
        <>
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
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          mode === 'create'
            ? 'Add Resident'
            : mode === 'edit'
              ? 'Edit Resident'
              : 'Resident Details'
        }
        subtitle="Create or update a resident record."
      >
        <form className={formStyles.form} onSubmit={(e) => void handleSubmit(e)}>
          <FormField
            label="Name"
            name="name"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            required
            disabled={readOnly}
          />
          <FormField
            label="Contact"
            name="contact"
            value={form.contact}
            onChange={(e) => setForm((p) => ({ ...p, contact: e.target.value }))}
            disabled={readOnly}
          />
          <div className={formStyles.row}>
            <FormField
              label="Apartment"
              name="apartment"
              value={form.apartment}
              onChange={(e) => setForm((p) => ({ ...p, apartment: e.target.value }))}
              disabled={readOnly}
            />
            <FormField
              label="Building"
              name="building"
              value={form.building}
              onChange={(e) => setForm((p) => ({ ...p, building: e.target.value }))}
              disabled={readOnly}
            />
          </div>
          <FormField
            label="Bin Sensor ID"
            name="binSensorId"
            placeholder="Firestore sensor id or SEN-001"
            value={form.binSensorId}
            onChange={(e) =>
              setForm((p) => ({ ...p, binSensorId: e.target.value }))
            }
            disabled={readOnly}
          />
          <FormSelect
            label="Status"
            name="status"
            value={form.status}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                status: e.target.value as Resident['status'],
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
                {mode === 'edit' ? 'Save Changes' : 'Add Resident'}
              </Button>
            ) : null}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        message="Delete this resident? This cannot be undone."
        confirming={deleting}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  )
}
