import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';

export default function ModalDialog({
  open,
  onClose,
  title,
  size = 'default', // 'default' | 'lg' | 'story'
  hideHeader = false,
  children,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose?.();
    };

    dialog.addEventListener('close', handleClose);

    // Fallback light-dismiss for browsers without native closedby support
    let removePointerFallback = null;
    if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      const onPointerDown = (e) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e) => {
        if (pressedOutside && isOutside(e)) dialog.close();
      };
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      removePointerFallback = () => {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      removePointerFallback?.();
    };
  }, [onClose]);

  const sizeClass =
    size === 'lg'
      ? 'alap-dialog-lg'
      : size === 'story'
      ? 'alap-dialog-story'
      : size === 'sheet'
      ? 'alap-dialog-sheet'
      : '';

  return (
    <dialog
      ref={dialogRef}
      {...{ closedby: 'any' }}
      aria-labelledby={hideHeader ? undefined : titleId}
      aria-label={hideHeader ? title : undefined}
      className={`alap-dialog ${sizeClass}`}
    >
      {!hideHeader && (
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h1 id={titleId} className="text-base font-bold tracking-tight text-ink">
            {title}
          </h1>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-subtle hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      <div className="overflow-y-auto">{children}</div>
    </dialog>
  );
}
