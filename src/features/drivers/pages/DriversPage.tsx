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
import { drivers as initialData, type Driver } from '@/features/drivers/data/drivers'
import styles from '@/styles/ManagementPage.module.css'

const emptyForm = {
  name: '',
  phone: '',
  email: '',
  facility: '',
  status: 'active' as Driver['status'],
}

export function DriversPage() {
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
        row.phone.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        row.facility.toLowerCase().includes(q),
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
    if (!form.name.trim() || !form.phone.trim() || !form.facility.trim()) return

    const newRow: Driver = {
      id: crypto.randomUUID(),
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      facility: form.facility.trim(),
      status: form.status,
    }

    setRows((prev) => [newRow, ...prev])
    closeModal()
  }

  const columns: Column<Driver>[] = [
    {
      key: 'name',
      header: 'Driver Name',
      render: (row) => <span className={styles.primaryCell}>{row.name}</span>,
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (row) => row.phone,
    },
    {
      key: 'email',
      header: 'Email',
      render: (row) => row.email,
    },
    {
      key: 'facility',
      header: 'Facility',
      render: (row) => row.facility,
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
        <RowActions showDelete onDelete={() => removeRow(row.id)} />
      ),
    },
  ]

  return (
    <div className={styles.page}>
      <PageHeader
        title="Drivers"
        subtitle="Manage drivers, assign facilities and track their status."
      />
      <PageToolbar
        searchPlaceholder="Search Drivers"
        searchValue={query}
        onSearchChange={setQuery}
        primaryLabel="Add Drivers"
        onPrimaryClick={openModal}
        showExport
      />
      <DataTable columns={columns} rows={filtered} rowKey={(row) => row.id} />

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="Add Driver"
        subtitle="Add a new driver and assign them to a facility."
      >
        <form className={formStyles.form} onSubmit={handleSubmit}>
          <FormField
            label="Driver Name"
            name="name"
            placeholder="Robert Davis"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            required
          />
          <div className={formStyles.row}>
            <FormField
              label="Phone"
              name="phone"
              placeholder="000-000-000"
              value={form.phone}
              onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
              required
            />
            <FormField
              label="Email"
              name="email"
              type="email"
              placeholder="driver@email.com"
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            />
          </div>
          <FormField
            label="Facility"
            name="facility"
            placeholder="Maple Senior Living"
            value={form.facility}
            onChange={(e) => setForm((prev) => ({ ...prev, facility: e.target.value }))}
            required
          />
          <FormSelect
            label="Status"
            name="status"
            value={form.status}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                status: e.target.value as Driver['status'],
              }))
            }
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </FormSelect>
          <div className={formStyles.actions}>
            <Button type="button" variant="export" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add Driver
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
