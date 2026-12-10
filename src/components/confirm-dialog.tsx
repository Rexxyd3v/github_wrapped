'use client';
import { useEffect, useRef, type ReactNode } from 'react';
export function ConfirmDialog({
  children,
  onClose,
  title,
}: {
  children: ReactNode;
  onClose: () => void;
  title: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    const previous = document.activeElement as HTMLElement;
    return () => {
      dialog?.close();
      previous?.focus();
    };
  }, []);
  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <dialog
        ref={ref}
        className="confirm-dialog"
        aria-label={title}
        onCancel={(e) => {
          e.preventDefault();
          onClose();
        }}
      >
        <h2>{title}</h2>
        {children}
      </dialog>
    </div>
  );
}
