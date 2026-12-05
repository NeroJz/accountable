import { Dialog } from './Dialog'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  name: string
  consequences: string | null
  onConfirm: () => void
  pending?: boolean
  error?: string | null
}

/** Asks before deleting, naming the record and saying what happens to linked records (T5). */
export function ConfirmDelete({
  open,
  onOpenChange,
  name,
  consequences,
  onConfirm,
  pending,
  error,
}: Props) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Delete ${name}?`}
      description={consequences ?? 'Checking linked records…'}
    >
      {error && <p className="error-banner">{error}</p>}
      <div className="dialog-actions">
        <button type="button" className="btn ghost" onClick={() => onOpenChange(false)}>
          Cancel
        </button>
        <button
          type="button"
          className="btn danger"
          onClick={onConfirm}
          disabled={pending || consequences === null}
        >
          Delete
        </button>
      </div>
    </Dialog>
  )
}
