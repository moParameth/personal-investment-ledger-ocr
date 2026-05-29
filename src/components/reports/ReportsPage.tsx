import React, { useRef, useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Upload,
  FileJson,
  AlertTriangle,
  CheckCircle,
  Loader2,
} from 'lucide-react';
import { PageHeader } from '../common/PageHeader';
import { useAppStore } from '../../hooks/useAppStore';
import { useTransactions, useDcaPlans } from '../../hooks/useData';
import { exportExcel } from '../../lib/export/excelExport';
import { exportJsonBackup, importJsonBackup } from '../../lib/export/backup';

export function ReportsPage() {
  const addToast = useAppStore((s) => s.addToast);
  const { showConfirm } = useAppStore();
  const transactions = useTransactions();
  const dcaPlans = useDcaPlans();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

  const handleExcelExport = () => {
    try {
      exportExcel(transactions, dcaPlans);
      addToast('success', 'Excel exported successfully');
    } catch {
      addToast('error', 'Failed to export Excel');
    }
  };

  const handleJsonExport = async () => {
    try {
      await exportJsonBackup();
      addToast('success', 'JSON backup exported');
    } catch {
      addToast('error', 'Failed to export backup');
    }
  };

  const handleJsonImport = (file: File) => {
    showConfirm({
      title: 'Import Backup',
      message: 'This will REPLACE all current data with the backup data. This cannot be undone. Are you sure?',
      confirmLabel: 'Replace All Data',
      variant: 'danger',
      onConfirm: async () => {
        setImporting(true);
        const result = await importJsonBackup(file);
        setImporting(false);
        if (result.success) {
          addToast('success', `Imported ${result.counts?.transactions} transactions and ${result.counts?.dcaPlans} DCA plans`);
        } else {
          addToast('error', result.error ?? 'Import failed');
        }
      },
    });
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Reports" subtitle="Export & Backup" showBack />

      <div className="mt-2 space-y-3">
        {/* Excel Export */}
        <button
          onClick={handleExcelExport}
          className="glass-card glass-card-hover w-full p-4 text-left flex items-center gap-4"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success-muted">
            <FileSpreadsheet className="h-6 w-6 text-success" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-text-primary">Export Excel</p>
            <p className="text-xs text-text-muted">
              Workbook with Transactions, Holdings, Realized Gain, DCA Plans
            </p>
          </div>
          <Download className="h-5 w-5 text-text-muted" />
        </button>

        {/* JSON Export */}
        <button
          onClick={handleJsonExport}
          className="glass-card glass-card-hover w-full p-4 text-left flex items-center gap-4"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-muted">
            <FileJson className="h-6 w-6 text-accent" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-text-primary">Export JSON Backup</p>
            <p className="text-xs text-text-muted">
              Full data backup including evidence files
            </p>
          </div>
          <Download className="h-5 w-5 text-text-muted" />
        </button>

        {/* JSON Import */}
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={importing}
          className="glass-card glass-card-hover w-full p-4 text-left flex items-center gap-4 disabled:opacity-50"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning-muted">
            {importing ? (
              <Loader2 className="h-6 w-6 text-warning animate-spin" />
            ) : (
              <Upload className="h-6 w-6 text-warning" />
            )}
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-text-primary">Import JSON Backup</p>
            <p className="text-xs text-text-muted">
              Restore from a previous backup file
            </p>
          </div>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleJsonImport(file);
            e.target.value = '';
          }}
        />

        {/* Data Summary */}
        <div className="glass-card p-4 mt-4">
          <h3 className="text-sm font-semibold text-text-secondary mb-3">Data Summary</h3>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-text-muted">Transactions</span>
              <span className="font-medium text-text-primary">{transactions.length}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-text-muted">DCA Plans</span>
              <span className="font-medium text-text-primary">{dcaPlans.length}</span>
            </div>
          </div>
        </div>

        {/* Warning */}
        <div className="glass-card p-4 border-warning/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-warning">Backup Warning</p>
              <p className="text-xs text-text-muted mt-1">
                Your data is stored locally in this browser. If you clear browser data or change
                devices without a backup, your records will be lost. Export a JSON backup regularly.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="h-4" />
    </div>
  );
}
