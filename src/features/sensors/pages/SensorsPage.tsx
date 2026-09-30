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
import { sensors as initialData, type Sensor } from '@/features/sensors/data/sensors'
import styles from '@/styles/ManagementPage.module.css'

const emptyForm = {
  sensorId: '',
  location: '',
  battery: '',
  status: 'online' as Sensor['status'],
}

export function SensorsPage() {
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState(initialData)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return rows
    return rows.filter(
      (row) =>
        row.sensorId.toLowerCase().includes(q) ||
        row.location.toLowerCase().includes(q) ||
        row.status.toLowerCase().includes(q),
    )
  }, [query, rows])

  function toggleEnabled(id: string) {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, enabled: !row.enabled } : row)),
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
    if (!form.sensorId.trim() || !form.location.trim()) return

    const batteryValue = form.battery.trim()
    const battery = batteryValue
      ? batteryValue.endsWith('%')
        ? batteryValue
        : `${batteryValue}%`
      : '100%'

    const newRow: Sensor = {
      id: crypto.randomUUID(),
      sensorId: form.sensorId.trim(),
      location: form.location.trim(),
      battery,
      status: form.status,
      enabled: true,
    }

    setRows((prev) => [newRow, ...prev])
    closeModal()
  }

  const columns: Column<Sensor>[] = [
    {
      key: 'sensorId',
      header: 'Sensor ID',
      render: (row) => <span className={styles.primaryCell}>{row.sensorId}</span>,
    },
    {
      key: 'location',
      header: 'Location',
      render: (row) => row.location,
    },
    {
      key: 'battery',
      header: 'Battery',
      render: (row) => row.battery,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} showToggle={false} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <RowActions
          showToggle
          showView
          showDelete
          toggled={row.enabled}
          onToggle={() => toggleEnabled(row.id)}
          onDelete={() => removeRow(row.id)}
        />
      ),
    },
  ]

  return (
    <div className={styles.page}>
      <PageHeader
        title="Sensors"
        subtitle="Manage all sensors, their status and configuration."
      />
      <PageToolbar
        searchPlaceholder="Search Sensors"
        searchValue={query}
        onSearchChange={setQuery}
        primaryLabel="Register"
        onPrimaryClick={openModal}
      />
      <DataTable columns={columns} rows={filtered} rowKey={(row) => row.id} />

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="Register Sensor"
        subtitle="Register a new sensor and set its initial configuration."
      >
        <form className={formStyles.form} onSubmit={handleSubmit}>
          <FormField
            label="Sensor ID"
            name="sensorId"
            placeholder="SEN-001"
            value={form.sensorId}
            onChange={(e) => setForm((prev) => ({ ...prev, sensorId: e.target.value }))}
            required
          />
          <div className={formStyles.row}>
            <FormField
              label="Location"
              name="location"
              placeholder="Pin-B1"
              value={form.location}
              onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
              required
            />
            <FormField
              label="Battery"
              name="battery"
              placeholder="90"
              value={form.battery}
              onChange={(e) => setForm((prev) => ({ ...prev, battery: e.target.value }))}
            />
          </div>
          <FormSelect
            label="Status"
            name="status"
            value={form.status}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                status: e.target.value as Sensor['status'],
              }))
            }
          >
            <option value="online">Online</option>
            <option value="offline">Offline</option>
          </FormSelect>
          <div className={formStyles.actions}>
            <Button type="button" variant="export" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Register Sensor
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
