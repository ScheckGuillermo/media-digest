import { useRef, useEffect } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onCancel}
      className="max-w-sm rounded-lg border border-surface-600 bg-surface-800 p-0 text-surface-100 backdrop:bg-black/60"
    >
      <div className="p-6">
        <h2 className="mb-2 font-serif text-lg text-surface-50">{title}</h2>
        <p className="text-sm text-surface-300">{message}</p>
      </div>
      <div className="flex justify-end gap-3 border-t border-surface-700 px-6 py-4">
        <button
          onClick={onCancel}
          className="rounded-md bg-surface-700 px-4 py-2 text-sm font-medium text-surface-100 transition-colors hover:bg-surface-600"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          className="rounded-md bg-status-failed px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-status-failed/80"
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
