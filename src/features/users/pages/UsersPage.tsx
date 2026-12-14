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
import { createManagedUser } from '@/services/auth.service'
import {
  deleteUserProfile,
  listUsers,
  updateUserProfile,
} from '@/services/firestore/collections'
import type { AppUser } from '@/types/domain'
import type { UserRole } from '@/constants'
import { exportToCsv } from '@/utils/exportCsv'
import styles from '@/styles/ManagementPage.module.css'

type ModalMode = 'create' | 'edit' | 'view'

const emptyForm = {
  name: '',
  email: '',
  password: 'Abcd@123',
  role: 'facility_admin' as UserRole,
  status: 'active' as AppUser['status'],
}

export function UsersPage() {
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [mode, setMode] = useState<ModalMode>('create')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const fetcher = useCallback(
    (args: { search: string; cursor: string | null }) =>
      listUsers({ search: args.search, cursor: args.cursor, withTotal: true }),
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
  } = usePaginatedCollection<AppUser>(fetcher, { search: query })

  const readOnly = mode === 'view'

  function openCreate() {
    setMode('create')
    setEditingId(null)
    setForm(emptyForm)
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(row: AppUser, nextMode: 'edit' | 'view') {
    setMode(nextMode)
    setEditingId(row.id)
    setFormError('')
    setForm({
      name: row.name || row.displayName || '',
      email: row.email,
      password: '',
      role:
        row.role === 'super_admin' || row.role === 'facility_admin'
          ? row.role
          : 'facility_admin',
      status: row.status,
    })
    setModalOpen(true)
  }

  async function toggleStatus(row: AppUser) {
    const status = row.status === 'active' ? 'inactive' : 'active'
    await updateUserProfile(row.id, { status })
    patchItem(row.id, { status })
  }

  async function confirmDelete() {
    if (!deleteId) return
    setDeleting(true)
    try {
      await deleteUserProfile(deleteId)
      removeItem(deleteId)
      setDeleteId(null)
    } finally {
      setDeleting(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (readOnly) return
    if (!form.name.trim() || !form.email.trim()) return
    setSaving(true)
    setFormError('')

    try {
      if (mode === 'edit' && editingId) {
        await updateUserProfile(editingId, {
          name: form.name.trim(),
          nameLower: form.name.trim().toLowerCase(),
          displayName: form.name.trim(),
          role: form.role,
          roleLabel: form.role === 'super_admin' ? 'Super Admin' : 'Facility Admin',
          status: form.status,
        })
        patchItem(editingId, {
          name: form.name.trim(),
          role: form.role,
          roleLabel: form.role === 'super_admin' ? 'Super Admin' : 'Facility Admin',
          status: form.status,
        })
        setModalOpen(false)
      } else {
        if (!form.password) {
          setFormError('Password is required')
          return
        }
        const result = await createManagedUser({
          email: form.email.trim(),
          password: form.password,
          name: form.name.trim(),
          role: form.role,
        })
        if (!result.success) {
          setFormError(result.message ?? 'Failed to create user')
          return
        }
        setModalOpen(false)
        void refresh()
      }
    } finally {
      setSaving(false)
    }
  }

  function handleExport() {
    exportToCsv('users', items, [
      { key: 'name', header: 'Name' },
      { key: 'email', header: 'Email' },
      {
        key: 'role',
        header: 'Role',
        value: (row) =>
          row.roleLabel ||
          (row.role === 'super_admin' ? 'Super Admin' : 'Facility Admin'),
      },
      { key: 'status', header: 'Status' },
    ])
  }

  const columns: Column<AppUser>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (row) => (
        <span className={styles.primaryCell}>
          {row.name || row.displayName || '—'}
        </span>
      ),
    },
    { key: 'email', header: 'Email', render: (row) => row.email },
    {
      key: 'role',
      header: 'Role',
      render: (row) =>
        row.roleLabel ||
        (row.role === 'super_admin' ? 'Super Admin' : 'Facility Admin'),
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
      <PageHeader title="User Role" subtitle="Manage admin users and their roles." />
      <PageToolbar
        searchPlaceholder="Search Users"
        searchValue={query}
        onSearchChange={setQuery}
        primaryLabel="Add User"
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
        title={mode === 'create' ? 'Add User' : mode === 'edit' ? 'Edit User' : 'User Details'}
        subtitle="Create or update an admin account."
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
            label="Email"
            name="email"
            type="email"
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            required
            disabled={readOnly || mode === 'edit'}
          />
          {mode === 'create' ? (
            <FormField
              label="Temporary Password"
              name="password"
              type="password"
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              required
            />
          ) : null}
          <FormSelect
            label="Role"
            name="role"
            value={form.role}
            onChange={(e) => setForm((p) => ({ ...p, role: e.target.value as UserRole }))}
            disabled={readOnly}
          >
            <option value="facility_admin">Facility Admin</option>
            <option value="super_admin">Super Admin</option>
          </FormSelect>
          {mode !== 'create' ? (
            <FormSelect
              label="Status"
              name="status"
              value={form.status}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  status: e.target.value as AppUser['status'],
                }))
              }
              disabled={readOnly}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </FormSelect>
          ) : null}
          {formError ? <p className={styles.error}>{formError}</p> : null}
          <div className={formStyles.actions}>
            <Button type="button" variant="export" onClick={() => setModalOpen(false)}>
              {readOnly ? 'Close' : 'Cancel'}
            </Button>
            {!readOnly ? (
              <Button type="submit" loading={saving}>
                {mode === 'edit' ? 'Save Changes' : 'Add User'}
              </Button>
            ) : null}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        message="Delete this user profile? Auth login may still exist until removed in Firebase Console."
        confirming={deleting}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  )
}
