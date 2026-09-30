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
  pickupRequests as initialData,
  type PickupRequest,
} from '@/features/facility/data/pickupRequests'
import styles from '@/styles/ManagementPage.module.css'

const emptyForm = {
  requestId: '',
  address: '',
  wasteType: 'Recycling',
  driverName: '',
  date: '',
  status: 'active' as PickupRequest['status'],
}

export function PickupRequestsPage() {
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState(initialData)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return rows
    return rows.filter(
      (row) =>
        row.requestId.toLowerCase().includes(q) ||
        row.address.toLowerCase().includes(q) ||
        row.wasteType.toLowerCase().includes(q) ||
        row.driverName.toLowerCase().includes(q),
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
    if (!form.address.trim() || !form.driverName.trim()) return

    const newRow: PickupRequest = {
      id: crypto.randomUUID(),
      requestId: form.requestId.trim() || '000-000-000',
      address: form.address.trim(),
      wasteType: form.wasteType,
      driverName: form.driverName.trim(),
      date: form.date.trim() || new Date().toLocaleDateString('en-GB').replace(/\//g, '-'),
      status: form.status,
    }

    setRows((prev) => [newRow, ...prev])
    setModalOpen(false)
    setForm(emptyForm)
  }

  const columns: Column<PickupRequest>[] = [
    {
      key: 'requestId',
      header: 'Request ID',
      render: (row) => <span className={styles.primaryCell}>{row.requestId}</span>,
    },
    { key: 'address', header: 'Address', render: (row) => row.address },
    { key: 'wasteType', header: 'Waste Type', render: (row) => row.wasteType },
    { key: 'driverName', header: 'Driver Name', render: (row) => row.driverName },
    { key: 'date', header: 'Date', render: (row) => row.date },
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
          showView
          showEdit
          showDelete
          viewTone="green"
          onDelete={() => removeRow(row.id)}
        />
      ),
    },
  ]

  return (
    <div className={styles.page}>
      <PageHeader
        title="Pickup Requests"
        subtitle="View and manage all pickup requests"
      />
      <PageToolbar
        searchPlaceholder="Search Drivers"
        searchValue={query}
        onSearchChange={setQuery}
        primaryLabel="Add Requests"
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
        title="Add Pickup Request"
        subtitle="Create a new pickup request and assign a driver."
      >
        <form className={formStyles.form} onSubmit={handleSubmit}>
          <div className={formStyles.row}>
            <FormField
              label="Request ID"
              name="requestId"
              placeholder="000-000-000"
              value={form.requestId}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, requestId: e.target.value }))
              }
            />
            <FormField
              label="Date"
              name="date"
              placeholder="3-06-24"
              value={form.date}
              onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
            />
          </div>
          <FormField
            label="Address"
            name="address"
            placeholder="Maple Senior"
            value={form.address}
            onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
            required
          />
          <div className={formStyles.row}>
            <FormSelect
              label="Waste Type"
              name="wasteType"
              value={form.wasteType}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, wasteType: e.target.value }))
              }
            >
              <option value="Recycling">Recycling</option>
              <option value="General">General</option>
              <option value="Canal Waste">Canal Waste</option>
              <option value="Maintenance">Maintenance</option>
            </FormSelect>
            <FormField
              label="Driver Name"
              name="driverName"
              placeholder="Smith"
              value={form.driverName}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, driverName: e.target.value }))
              }
              required
            />
          </div>
          <FormSelect
            label="Status"
            name="status"
            value={form.status}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                status: e.target.value as PickupRequest['status'],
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
              Add Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
