import type { ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { SearchField } from '@/components/ui/SearchField'
import styles from './PageToolbar.module.css'

type PageToolbarProps = {
  searchPlaceholder: string
  searchValue: string
  onSearchChange: (value: string) => void
  primaryLabel?: string
  onPrimaryClick?: () => void
  showExport?: boolean
  onExportClick?: () => void
  extra?: ReactNode
}

export function PageToolbar({
  searchPlaceholder,
  searchValue,
  onSearchChange,
  primaryLabel,
  onPrimaryClick,
  showExport = false,
  onExportClick,
}: PageToolbarProps) {
  return (
    <div className={styles.toolbar}>
      <SearchField
        placeholder={searchPlaceholder}
        value={searchValue}
        onChange={onSearchChange}
        className={styles.search}
      />
      <div className={styles.actions}>
        {primaryLabel ? (
          <Button variant="primary" size="sm" onClick={onPrimaryClick}>
            {primaryLabel}
          </Button>
        ) : null}
        {showExport ? (
          <Button variant="export" size="sm" onClick={onExportClick}>
            Export
          </Button>
        ) : null}
      </div>
    </div>
  )
}
