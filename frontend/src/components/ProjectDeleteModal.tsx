import { Modal } from '../libs/ui/Modal'
import { Button } from '../libs/ui/Button'
import { Alert } from '../libs/ui/Alert'

type Props = {
  open: boolean
  projectName: string
  onClose: () => void
  onConfirm: () => void | Promise<void>
  deleting: boolean
  error: string | null
}

export function ProjectDeleteModal({
  open,
  projectName,
  onClose,
  onConfirm,
  deleting,
  error,
}: Props) {
  return (
    <Modal
      open={open}
      onClose={() => {
        if (!deleting) onClose()
      }}
      title="Delete project"
      footer={
        <>
          <Button type="button" $variant="secondary" onClick={onClose} disabled={deleting}>
            Cancel
          </Button>
          <Button
            type="button"
            $variant="danger"
            onClick={() => void onConfirm()}
            disabled={deleting}
          >
            {deleting ? 'Deleting…' : 'Delete'}
          </Button>
        </>
      }
    >
      {error ? (
        <Alert $tone="error" style={{ marginBottom: '1rem' }}>
          {error}
        </Alert>
      ) : null}
      <p style={{ margin: 0, fontSize: '0.9375rem', lineHeight: 1.5 }}>
        Delete <strong>{projectName}</strong>? All tasks in this project will be removed. This
        cannot be undone.
      </p>
    </Modal>
  )
}
