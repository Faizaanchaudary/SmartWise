type CsvColumn<T> = {
  key: keyof T | string
  header: string
  value?: (row: T) => string | number | boolean | null | undefined
}

function escapeCell(value: unknown): string {
  const text = value == null ? '' : String(value)
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

export function exportToCsv<T extends object>(
  filename: string,
  rows: T[],
  columns: CsvColumn<T>[],
) {
  const header = columns.map((col) => escapeCell(col.header)).join(',')
  const body = rows
    .map((row) =>
      columns
        .map((col) => {
          const raw = col.value
            ? col.value(row)
            : (row as Record<string, unknown>)[col.key as string]
          return escapeCell(raw)
        })
        .join(','),
    )
    .join('\n')

  const csv = `${header}\n${body}`
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
