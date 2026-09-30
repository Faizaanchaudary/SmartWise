import { EditIcon, EyeIcon, ResetIcon, TrashIcon } from '@/components/icons'
import styles from './RowActions.module.css'

type RowActionsProps = {
  onView?: () => void
  onDelete?: () => void
  onReset?: () => void
  onToggle?: () => void
  onEdit?: () => void
  toggled?: boolean
  showToggle?: boolean
  showView?: boolean
  showReset?: boolean
  showDelete?: boolean
  showEdit?: boolean
  viewTone?: 'gold' | 'green'
}

export function RowActions({
  onView,
  onDelete,
  onReset,
  onToggle,
  onEdit,
  toggled = true,
  showToggle = false,
  showView = false,
  showReset = false,
  showDelete = true,
  showEdit = false,
  viewTone = 'gold',
}: RowActionsProps) {
  return (
    <div className={styles.actions}>
      {showToggle ? (
        <button
          type="button"
          className={`${styles.toggle} ${toggled ? styles.on : styles.off}`}
          onClick={onToggle}
          aria-label={toggled ? 'Disable' : 'Enable'}
        >
          <span className={styles.knob} />
        </button>
      ) : null}

      {showView ? (
        <button
          type="button"
          className={`${styles.view} ${viewTone === 'green' ? styles.viewGreen : ''}`}
          onClick={onView}
          aria-label="View"
        >
          <EyeIcon />
        </button>
      ) : null}

      {showEdit ? (
        <button type="button" className={styles.edit} onClick={onEdit} aria-label="Edit">
          <EditIcon />
        </button>
      ) : null}

      {showReset ? (
        <button type="button" className={styles.reset} onClick={onReset} aria-label="Reset">
          <ResetIcon />
        </button>
      ) : null}

      {showDelete ? (
        <button type="button" className={styles.delete} onClick={onDelete} aria-label="Delete">
          <TrashIcon />
        </button>
      ) : null}
    </div>
  )
}
