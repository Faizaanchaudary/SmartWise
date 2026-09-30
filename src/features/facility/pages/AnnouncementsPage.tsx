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
  announcements as initialData,
  type Announcement,
} from '@/features/facility/data/announcements'
import styles from '@/styles/ManagementPage.module.css'

const emptyForm = {
  title: '',
  message: '',
  audience: 'Residents',
  status: 'active' as Announcement['status'],
}

export function AnnouncementsPage() {
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState(initialData)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return rows
    return rows.filter(
      (row) =>
        row.title.toLowerCase().includes(q) ||
        row.message.toLowerCase().includes(q) ||
        row.audience.toLowerCase().includes(q),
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
    if (!form.title.trim() || !form.message.trim()) return

    const newRow: Announcement = {
      id: crypto.randomUUID(),
      title: form.title.trim(),
      message: form.message.trim(),
      audience: form.audience,
      status: form.status,
    }

    setRows((prev) => [newRow, ...prev])
    setModalOpen(false)
    setForm(emptyForm)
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
        title="Annoucments"
        subtitle="Create and manage facility annoucements."
      />
      <PageToolbar
        searchPlaceholder="Search Sensors"
        searchValue={query}
        onSearchChange={setQuery}
        primaryLabel="New Annoucement"
        onPrimaryClick={() => {
          setForm(emptyForm)
          setModalOpen(true)
        }}
      />
      <DataTable columns={columns} rows={filtered} rowKey={(row) => row.id} />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New Annoucement"
        subtitle="Create a new facility announcement."
      >
        <form className={formStyles.form} onSubmit={handleSubmit}>
          <FormField
            label="Title"
            name="title"
            placeholder="Water Shutdown"
            value={form.title}
            onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
            required
          />
          <FormField
            label="Message"
            name="message"
            placeholder="Maintenance scheduled for tomorrow"
            value={form.message}
            onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
            required
          />
          <div className={formStyles.row}>
            <FormSelect
              label="Audience"
              name="audience"
              value={form.audience}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, audience: e.target.value }))
              }
            >
              <option value="Residents">Residents</option>
              <option value="Drivers">Drivers</option>
              <option value="All">All</option>
            </FormSelect>
            <FormSelect
              label="Status"
              name="status"
              value={form.status}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  status: e.target.value as Announcement['status'],
                }))
              }
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </FormSelect>
          </div>
          <div className={formStyles.actions}>
            <Button type="button" variant="export" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Create Annoucement
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
