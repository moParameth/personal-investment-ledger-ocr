import React from 'react';
import { useAppStore } from '../../hooks/useAppStore';
import { AlertTriangle } from 'lucide-react';

export function ConfirmDialog() {
  const { confirmDialog, hideConfirm } = useAppStore();

  if (!confirmDialog?.isOpen) return null;

  const handleConfirm = () => {
    confirmDialog.onConfirm();
    hideConfirm();
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={hideConfirm}
      />

      {/* Dialog */}
      <div className="animate-slide-up relative w-full max-w-sm rounded-2xl border border-border bg-bg-modal p-6 shadow-elevated">
        <div className="flex flex-col items-center text-center">
          <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-full ${
            confirmDialog.variant === 'danger' ? 'bg-danger-muted' : 'bg-accent-muted'
          }`}>
            <AlertTriangle className={`h-6 w-6 ${
              confirmDialog.variant === 'danger' ? 'text-danger' : 'text-accent'
            }`} />
          </div>

          <h3 className="text-lg font-semibold text-text-primary">
            {confirmDialog.title}
          </h3>
          <p className="mt-2 text-sm text-text-secondary">
            {confirmDialog.message}
          </p>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={hideConfirm}
            className="flex-1 rounded-xl border border-border bg-bg-card px-4 py-2.5 text-sm font-medium text-text-secondary transition-colors hover:bg-bg-card-hover"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-all active:scale-[0.98] ${
              confirmDialog.variant === 'danger'
                ? 'bg-danger hover:bg-red-600'
                : 'bg-accent hover:bg-accent-hover'
            }`}
          >
            {confirmDialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
