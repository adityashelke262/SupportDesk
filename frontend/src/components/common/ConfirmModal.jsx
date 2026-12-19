import { useEffect, useId, useRef } from 'react';
import { useAction } from '../../hooks/useAction.js';
import Button from './Button.jsx';
import ErrorMessage from './ErrorMessage.jsx';

// The native dialog element provides the backdrop, focus handling and the Escape key.
export default function ConfirmModal({ title, message, confirmLabel, onConfirm, onClose }) {
  const dialog = useRef(null);
  const titleId = useId();
  const { run, error, isPending } = useAction(async () => {
    await onConfirm();
    onClose();
  });

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  function handleCancel(event) {
    event.preventDefault();
    if (!isPending) onClose();
  }

  return (
    <dialog ref={dialog} className="modal" aria-labelledby={titleId} onCancel={handleCancel}>
      <h2 id={titleId}>{title}</h2>
      <p>{message}</p>
      {error && <ErrorMessage message={error.message} />}
      <div className="modal__actions">
        <Button variant="secondary" onClick={onClose} disabled={isPending}>
          Cancel
        </Button>
        <Button variant="danger" onClick={run} isLoading={isPending}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
