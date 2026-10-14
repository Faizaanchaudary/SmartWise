import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import formStyles from '@/components/ui/FormModal.module.css'

type ConfirmDialogProps = {
  open: boolean
  title?: string
  message: string
  confirmLabel?: string
  confirming?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title = 'Confirm delete',
  message,
  confirmLabel = 'Delete',
  confirming = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={confirming ? () => undefined : onCancel} title={title}>
      <p style={{ margin: '0 0 8px', color: 'var(--color-text-muted)', lineHeight: 1.5 }}>
        {message}
      </p>
      <div className={formStyles.actions}>
        <Button
          type="button"
          variant="export"
          onClick={onCancel}
          disabled={confirming}
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant="primary"
          onClick={onConfirm}
          loading={confirming}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
