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
import {
  residents as initialData,
  type Resident,
} from '@/features/facility/data/residents'
import styles from '@/styles/ManagementPage.module.css'

const emptyForm = {
  name: '',
  contact: '',
  apartment: '',
  building: '',
  status: 'active' as Resident['status'],
}

export function ResidentsPage() {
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
        row.contact.toLowerCase().includes(q) ||
        row.apartment.toLowerCase().includes(q) ||
        row.building.toLowerCase().includes(q),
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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.name.trim() || !form.contact.trim()) return

    const newRow: Resident = {
      id: crypto.randomUUID(),
      name: form.name.trim(),
      contact: form.contact.trim(),
      apartment: form.apartment.trim() || 'A-10',
      building: form.building.trim() || 'A-10 320',
      status: form.status,
    }

    setRows((prev) => [newRow, ...prev])
    setModalOpen(false)
    setForm(emptyForm)
  }

  const columns: Column<Resident>[] = [
    {
      key: 'resident',
      header: 'Resident',
      render: (row) => <span className={styles.primaryCell}>{row.name}</span>,
    },
    { key: 'contact', header: 'Contact', render: (row) => row.contact },
    { key: 'apartments', header: 'Apartments', render: (row) => row.apartment },
    { key: 'building', header: 'Building', render: (row) => row.building },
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
        <RowActions
          showToggle
          showView
          showDelete
          toggled={row.status === 'active'}
          onToggle={() => toggleStatus(row.id)}
          onDelete={() => removeRow(row.id)}
        />
      ),
    },
  ]

  return (
    <div className={styles.page}>
      <PageHeader
        title="Residents"
        subtitle="Manage Residents and their apartment assignments."
      />
      <PageToolbar
        searchPlaceholder="Search Institution."
        searchValue={query}
        onSearchChange={setQuery}
        primaryLabel="Add Residents"
        onPrimaryClick={() => {
          setForm(emptyForm)
          setModalOpen(true)
        }}
        showExport
      />
      <DataTable columns={columns} rows={filtered} rowKey={(row) => row.id} />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Resident"
        subtitle="Add a resident and assign their apartment."
      >
        <form className={formStyles.form} onSubmit={handleSubmit}>
          <FormField
            label="Resident Name"
            name="name"
            placeholder="Jhon Smith"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            required
          />
          <FormField
            label="Contact"
            name="contact"
            type="email"
            placeholder="Jhon@gmail.com"
            value={form.contact}
            onChange={(e) => setForm((prev) => ({ ...prev, contact: e.target.value }))}
            required
          />
          <div className={formStyles.row}>
            <FormField
              label="Apartment"
              name="apartment"
              placeholder="A-10"
              value={form.apartment}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, apartment: e.target.value }))
              }
            />
            <FormField
              label="Building"
              name="building"
              placeholder="A-10 320"
              value={form.building}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, building: e.target.value }))
              }
            />
          </div>
          <FormSelect
            label="Status"
            name="status"
            value={form.status}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                status: e.target.value as Resident['status'],
              }))
            }
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </FormSelect>
          <div className={formStyles.actions}>
            <Button type="button" variant="export" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add Resident
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
