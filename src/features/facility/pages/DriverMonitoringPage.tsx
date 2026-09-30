import { useMemo, useState } from 'react'
import {
  DataTable,
  type Column,
  PageHeader,
  PageToolbar,
  RowActions,
  StatusBadge,
} from '@/components/ui'
import {
  monitoredDrivers as initialData,
  type MonitoredDriver,
} from '@/features/facility/data/drivers'
import styles from '@/styles/ManagementPage.module.css'

export function DriverMonitoringPage() {
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState(initialData)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return rows
    return rows.filter(
      (row) =>
        row.name.toLowerCase().includes(q) ||
        row.location.toLowerCase().includes(q) ||
        row.currentJob.toLowerCase().includes(q) ||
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

  const columns: Column<MonitoredDriver>[] = [
    {
      key: 'driver',
      header: 'Driver',
      render: (row) => <span className={styles.primaryCell}>{row.name}</span>,
    },
    { key: 'location', header: 'Location', render: (row) => row.location },
    { key: 'currentJob', header: 'Current Job', render: (row) => row.currentJob },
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
        title="Driver Monitoring"
        subtitle="Monitor assigned drivers and their current activity"
      />
      <PageToolbar
        searchPlaceholder="Search Sensors"
        searchValue={query}
        onSearchChange={setQuery}
      />
      <DataTable columns={columns} rows={filtered} rowKey={(row) => row.id} />
    </div>
  )
}
