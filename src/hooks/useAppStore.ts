import { create } from 'zustand';

// ============================================================
// App Store — Transient UI State (Zustand)
// ============================================================

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

interface AppState {
  // Toast
  toasts: ToastMessage[];
  addToast: (type: ToastMessage['type'], message: string) => void;
  removeToast: (id: string) => void;

  // Confirm Dialog
  confirmDialog: {
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    variant: 'danger' | 'default';
    onConfirm: () => void;
  } | null;
  showConfirm: (opts: {
    title: string;
    message: string;
    confirmLabel?: string;
    variant?: 'danger' | 'default';
    onConfirm: () => void;
  }) => void;
  hideConfirm: () => void;

  // OCR State
  ocrProgress: number;
  ocrStatus: string;
  setOcrProgress: (progress: number, status: string) => void;
  resetOcr: () => void;

  // Filter state for ledger
  ledgerFilters: {
    search: string;
    platform: string;
    assetType: string;
    transactionType: string;
    year: string;
  };
  setLedgerFilter: (key: string, value: string) => void;
  resetLedgerFilters: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  // Toast
  toasts: [],
  addToast: (type, message) => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    set((state) => ({
      toasts: [...state.toasts, { id, type, message }],
    }));
    // Auto-remove after 4 seconds
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, 4000);
  },
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),

  // Confirm Dialog
  confirmDialog: null,
  showConfirm: (opts) =>
    set({
      confirmDialog: {
        isOpen: true,
        title: opts.title,
        message: opts.message,
        confirmLabel: opts.confirmLabel ?? 'Confirm',
        variant: opts.variant ?? 'default',
        onConfirm: opts.onConfirm,
      },
    }),
  hideConfirm: () => set({ confirmDialog: null }),

  // OCR
  ocrProgress: 0,
  ocrStatus: '',
  setOcrProgress: (progress, status) =>
    set({ ocrProgress: progress, ocrStatus: status }),
  resetOcr: () =>
    set({ ocrProgress: 0, ocrStatus: '' }),

  // Ledger Filters
  ledgerFilters: {
    search: '',
    platform: '',
    assetType: '',
    transactionType: '',
    year: '',
  },
  setLedgerFilter: (key, value) =>
    set((state) => ({
      ledgerFilters: { ...state.ledgerFilters, [key]: value },
    })),
  resetLedgerFilters: () =>
    set({
      ledgerFilters: {
        search: '',
        platform: '',
        assetType: '',
        transactionType: '',
        year: '',
      },
    }),
}));
