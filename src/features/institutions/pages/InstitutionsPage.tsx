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
  institutions as initialData,
  type Institution,
} from '@/features/institutions/data/institutions'
import styles from '@/styles/ManagementPage.module.css'

const emptyForm = {
  name: '',
  location: '',
  facilityAdmin: '',
  residents: '',
  status: 'active' as Institution['status'],
}

export function InstitutionsPage() {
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
        row.location.toLowerCase().includes(q) ||
        row.facilityAdmin.toLowerCase().includes(q),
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
    if (!form.name.trim() || !form.location.trim() || !form.facilityAdmin.trim()) return

    const newRow: Institution = {
      id: crypto.randomUUID(),
      name: form.name.trim(),
      location: form.location.trim(),
      facilityAdmin: form.facilityAdmin.trim(),
      residents: Number(form.residents) || 0,
      status: form.status,
    }

    setRows((prev) => [newRow, ...prev])
    closeModal()
  }

  const columns: Column<Institution>[] = [
    {
      key: 'name',
      header: 'Institution Name',
      render: (row) => <span className={styles.primaryCell}>{row.name}</span>,
    },
    {
      key: 'location',
      header: 'Location',
      render: (row) => row.location,
    },
    {
      key: 'admin',
      header: 'Facility Admin',
      render: (row) => row.facilityAdmin,
    },
    {
      key: 'residents',
      header: 'Residents',
      render: (row) => row.residents,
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
        title="Institutions"
        subtitle="Manage all instituions and their facility administrators."
      />
      <PageToolbar
        searchPlaceholder="Search Institution."
        searchValue={query}
        onSearchChange={setQuery}
        primaryLabel="Add Institution"
        onPrimaryClick={openModal}
        showExport
      />
      <DataTable columns={columns} rows={filtered} rowKey={(row) => row.id} />

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="Add Institution"
        subtitle="Create a new institution and assign a facility admin."
      >
        <form className={formStyles.form} onSubmit={handleSubmit}>
          <FormField
            label="Institution Name"
            name="name"
            placeholder="Maple Senior Living"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            required
          />
          <FormField
            label="Location"
            name="location"
            placeholder="New York, USA"
            value={form.location}
            onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
            required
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
            />
            <FormField
              label="Residents"
              name="residents"
              type="number"
              min={0}
              placeholder="320"
              value={form.residents}
              onChange={(e) => setForm((prev) => ({ ...prev, residents: e.target.value }))}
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
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </FormSelect>
          <div className={formStyles.actions}>
            <Button type="button" variant="export" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add Institution
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
