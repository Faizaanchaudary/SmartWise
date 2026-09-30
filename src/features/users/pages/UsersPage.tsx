import { useMemo, useState, type FormEvent } from 'react'
import {
  Button,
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
import { users as initialData, type AppUser } from '@/features/users/data/users'
import styles from '@/styles/ManagementPage.module.css'

const emptyForm = {
  name: '',
  email: '',
  role: 'Facility Admin' as AppUser['role'],
  status: 'active' as AppUser['status'],
}

export function UsersPage() {
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState(initialData)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return rows
    return rows.filter(
      (row) =>
        row.name.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        row.role.toLowerCase().includes(q),
    )
  }, [query, rows])

  function toggleStatus(id: string) {
    setRows((prev) =>
      prev.map((row) =>
        row.id === id
          ? { ...row, status: row.status === 'active' ? 'inactive' : 'active' }
          : row,
      ),
    )
  }

  function removeRow(id: string) {
    setRows((prev) => prev.filter((row) => row.id !== id))
  }

  function openModal() {
    setForm(emptyForm)
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.name.trim() || !form.email.trim()) return

    const newRow: AppUser = {
      id: crypto.randomUUID(),
      name: form.name.trim(),
      email: form.email.trim(),
      role: form.role,
      status: form.status,
    }

    setRows((prev) => [newRow, ...prev])
    closeModal()
  }

  const columns: Column<AppUser>[] = [
    {
      key: 'user',
      header: 'User',
      render: (row) => <span className={styles.primaryCell}>{row.name}</span>,
    },
    {
      key: 'email',
      header: 'Email',
      render: (row) => row.email,
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => <span className={styles.roleCell}>{row.role}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusBadge status={row.status} onToggle={() => toggleStatus(row.id)} />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <RowActions showReset showDelete onDelete={() => removeRow(row.id)} />
      ),
    },
  ]

  return (
    <div className={styles.page}>
      <PageHeader
        title="User Role & Management"
        subtitle="Manage all sensors, their status and configuration."
      />
      <PageToolbar
        searchPlaceholder="Search Sensors"
        searchValue={query}
        onSearchChange={setQuery}
        primaryLabel="Add User"
        onPrimaryClick={openModal}
        showExport
      />
      <DataTable columns={columns} rows={filtered} rowKey={(row) => row.id} />

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="Add User"
        subtitle="Create a new user and assign their role."
      >
        <form className={formStyles.form} onSubmit={handleSubmit}>
          <FormField
            label="User Name"
            name="name"
            placeholder="Smith"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            required
          />
          <FormField
            label="Email"
            name="email"
            type="email"
            placeholder="user@email.com"
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            required
          />
          <div className={formStyles.row}>
            <FormSelect
              label="Role"
              name="role"
              value={form.role}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  role: e.target.value as AppUser['role'],
                }))
              }
            >
              <option value="Super Admin">Super Admin</option>
              <option value="Facility Admin">Facility Admin</option>
            </FormSelect>
            <FormSelect
              label="Status"
              name="status"
              value={form.status}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  status: e.target.value as AppUser['status'],
                }))
              }
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </FormSelect>
          </div>
          <div className={formStyles.actions}>
            <Button type="button" variant="export" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add User
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
