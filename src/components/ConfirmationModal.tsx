import { useEffect } from 'react';

export interface ConfirmationModalOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  kind?: 'confirm' | 'notice';
  onConfirm?: () => void;
}

export function ConfirmationModal({
  options,
  onClose,
}: {
  options: ConfirmationModalOptions | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!options) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [options, onClose]);

  if (!options) return null;
  const isConfirmation = options.kind !== 'notice';

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role={isConfirmation ? 'alertdialog' : 'dialog'} aria-modal="true" aria-labelledby="confirmation-modal-title" aria-describedby="confirmation-modal-message" className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <h2 id="confirmation-modal-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">{options.title}</h2>
        <p id="confirmation-modal-message" className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600 dark:text-slate-300">{options.message}</p>
        <div className="mt-6 flex justify-end gap-2">
          {isConfirmation && <button type="button" onClick={onClose} className="min-h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">Cancel</button>}
          <button type="button" autoFocus onClick={() => { if (isConfirmation) options.onConfirm?.(); onClose(); }} className="min-h-10 rounded-lg bg-[#0E9F6E] px-4 text-sm font-semibold text-white hover:bg-[#0B7D56] dark:bg-[#34D399] dark:text-[#0A110E] dark:hover:bg-[#6EE7B7] transition-colors">{isConfirmation ? options.confirmLabel ?? 'Confirm' : 'OK'}</button>
        </div>
      </section>
    </div>
  );
}
