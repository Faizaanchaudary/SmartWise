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
  createInstitution,
  deleteInstitution,
  listInstitutions,
  updateInstitution,
} from '@/services/firestore/collections'
import type { Institution } from '@/types/domain'
import { exportToCsv } from '@/utils/exportCsv'
import styles from '@/styles/ManagementPage.module.css'

type ModalMode = 'create' | 'edit' | 'view'

const emptyForm = {
  name: '',
  location: '',
  facilityAdmin: '',
  residents: '',
  status: 'active' as Institution['status'],
}

export function InstitutionsPage() {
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
      listInstitutions({
        search: args.search,
        cursor: args.cursor,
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
  } = usePaginatedCollection<Institution>(fetcher, { search: query })

  const readOnly = mode === 'view'

  function openCreate() {
    setMode('create')
    setEditingId(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  function openEdit(row: Institution, nextMode: 'edit' | 'view') {
    setMode(nextMode)
    setEditingId(row.id)
    setForm({
      name: row.name,
      location: row.location,
      facilityAdmin: row.facilityAdmin,
      residents: String(row.residents ?? 0),
      status: row.status,
    })
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setEditingId(null)
  }

  async function toggleStatus(row: Institution) {
    const status = row.status === 'active' ? 'inactive' : 'active'
    await updateInstitution(row.id, { status })
    patchItem(row.id, { status })
  }

  async function confirmDelete() {
    if (!deleteId) return
    setDeleting(true)
    try {
      await deleteInstitution(deleteId)
      removeItem(deleteId)
      setDeleteId(null)
    } finally {
      setDeleting(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (readOnly) return
    if (!form.name.trim() || !form.location.trim() || !form.facilityAdmin.trim()) return

    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        location: form.location.trim(),
        facilityAdmin: form.facilityAdmin.trim(),
        residents: Number(form.residents) || 0,
        status: form.status,
      }

      if (mode === 'edit' && editingId) {
        await updateInstitution(editingId, payload)
        patchItem(editingId, {
          ...payload,
          nameLower: payload.name.toLowerCase(),
        })
      } else {
        await createInstitution({ ...payload, facilityAdminId: null })
        void refresh()
      }
      closeModal()
    } finally {
      setSaving(false)
    }
  }

  function handleExport() {
    exportToCsv('institutions', items, [
      { key: 'name', header: 'Institution Name' },
      { key: 'location', header: 'Location' },
      { key: 'facilityAdmin', header: 'Facility Admin' },
      { key: 'residents', header: 'Residents' },
      { key: 'status', header: 'Status' },
    ])
  }

  const columns: Column<Institution>[] = [
    {
      key: 'name',
      header: 'Institution Name',
      render: (row) => <span className={styles.primaryCell}>{row.name}</span>,
    },
    { key: 'location', header: 'Location', render: (row) => row.location },
    { key: 'admin', header: 'Facility Admin', render: (row) => row.facilityAdmin },
    { key: 'residents', header: 'Residents', render: (row) => row.residents },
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
      <PageHeader
        title="Institutions"
        subtitle="Manage all instituions and their facility administrators."
      />
      <PageToolbar
        searchPlaceholder="Search Institution."
        searchValue={query}
        onSearchChange={setQuery}
        primaryLabel="Add Institution"
        onPrimaryClick={openCreate}
        showExport
        onExportClick={handleExport}
      />
      <DataTable columns={columns} rows={items} rowKey={(row) => row.id} />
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
        onClose={closeModal}
        title={
          mode === 'create'
            ? 'Add Institution'
            : mode === 'edit'
              ? 'Edit Institution'
              : 'Institution Details'
        }
        subtitle={
          mode === 'view'
            ? 'View institution details.'
            : 'Create or update an institution and assign a facility admin.'
        }
      >
        <form className={formStyles.form} onSubmit={(e) => void handleSubmit(e)}>
          <FormField
            label="Institution Name"
            name="name"
            placeholder="Maple Senior Living"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            required
            disabled={readOnly}
          />
          <FormField
            label="Location"
            name="location"
            placeholder="New York, USA"
            value={form.location}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, location: e.target.value }))
            }
            required
            disabled={readOnly}
          />
          <div className={formStyles.row}>
            <FormField
              label="Facility Admin"
              name="facilityAdmin"
              placeholder="Jhon Smith"
              value={form.facilityAdmin}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, facilityAdmin: e.target.value }))
              }
              required
              disabled={readOnly}
            />
            <FormField
              label="Residents"
              name="residents"
              type="number"
              min={0}
              placeholder="320"
              value={form.residents}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, residents: e.target.value }))
              }
              disabled={readOnly}
            />
          </div>
          <FormSelect
            label="Status"
            name="status"
            value={form.status}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                status: e.target.value as Institution['status'],
              }))
            }
            disabled={readOnly}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </FormSelect>
          <div className={formStyles.actions}>
            <Button type="button" variant="export" onClick={closeModal}>
              {readOnly ? 'Close' : 'Cancel'}
            </Button>
            {!readOnly ? (
              <Button type="submit" variant="primary" disabled={saving}>
                {saving
                  ? 'Saving…'
                  : mode === 'edit'
                    ? 'Save Changes'
                    : 'Add Institution'}
              </Button>
            ) : null}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        message="Delete this institution? This cannot be undone."
        confirming={deleting}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  )
}
