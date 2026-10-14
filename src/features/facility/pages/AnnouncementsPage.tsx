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
  createAnnouncement,
  deleteAnnouncement,
  listAnnouncements,
  updateAnnouncement,
} from '@/services/firestore/collections'
import type { Announcement } from '@/types/domain'
import { exportToCsv } from '@/utils/exportCsv'
import styles from '@/styles/ManagementPage.module.css'

type ModalMode = 'create' | 'edit' | 'view'

const emptyForm = {
  title: '',
  message: '',
  audience: 'Residents',
  status: 'active' as Announcement['status'],
}

export function AnnouncementsPage() {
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
      listAnnouncements({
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
  } = usePaginatedCollection<Announcement>(fetcher, {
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

  function openEdit(row: Announcement, nextMode: 'edit' | 'view') {
    setMode(nextMode)
    setEditingId(row.id)
    setForm({
      title: row.title,
      message: row.message,
      audience: row.audience,
      status: row.status,
    })
    setModalOpen(true)
  }

  async function toggleStatus(row: Announcement) {
    const status = row.status === 'active' ? 'inactive' : 'active'
    await updateAnnouncement(row.id, { status })
    patchItem(row.id, { status })
  }

  async function confirmDelete() {
    if (!deleteId) return
    setDeleting(true)
    try {
      await deleteAnnouncement(deleteId)
      removeItem(deleteId)
      setDeleteId(null)
    } finally {
      setDeleting(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (readOnly || !form.title.trim()) return
    setSaving(true)
    try {
      const payload = {
        title: form.title.trim(),
        message: form.message.trim(),
        audience: form.audience,
        status: form.status,
        facilityId,
      }
      if (mode === 'edit' && editingId) {
        await updateAnnouncement(editingId, payload)
        patchItem(editingId, {
          ...payload,
          titleLower: payload.title.toLowerCase(),
        })
      } else {
        await createAnnouncement(payload)
        void refresh()
      }
      setModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  function handleExport() {
    exportToCsv('announcements', items, [
      { key: 'title', header: 'Title' },
      { key: 'message', header: 'Message' },
      { key: 'audience', header: 'Audience' },
      { key: 'status', header: 'Status' },
    ])
  }

  const columns: Column<Announcement>[] = [
    {
      key: 'title',
      header: 'Title',
      render: (row) => <span className={styles.primaryCell}>{row.title}</span>,
    },
    { key: 'message', header: 'Message', render: (row) => row.message },
    { key: 'audience', header: 'Audience', render: (row) => row.audience },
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
        title="Announcements"
        subtitle="Broadcast updates to residents and staff."
      />
      <PageToolbar
        searchPlaceholder="Search Announcements"
        searchValue={query}
        onSearchChange={setQuery}
        primaryLabel="New Announcement"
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
            ? 'New Announcement'
            : mode === 'edit'
              ? 'Edit Announcement'
              : 'Announcement Details'
        }
        subtitle="Create or update a facility announcement."
      >
        <form className={formStyles.form} onSubmit={(e) => void handleSubmit(e)}>
          <FormField
            label="Title"
            name="title"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            required
            disabled={readOnly}
          />
          <FormField
            label="Message"
            name="message"
            value={form.message}
            onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
            required
            disabled={readOnly}
          />
          <FormField
            label="Audience"
            name="audience"
            value={form.audience}
            onChange={(e) => setForm((p) => ({ ...p, audience: e.target.value }))}
            disabled={readOnly}
          />
          <FormSelect
            label="Status"
            name="status"
            value={form.status}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                status: e.target.value as Announcement['status'],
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
                {mode === 'edit' ? 'Save Changes' : 'Publish'}
              </Button>
            ) : null}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        message="Delete this announcement? This cannot be undone."
        confirming={deleting}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  )
}
