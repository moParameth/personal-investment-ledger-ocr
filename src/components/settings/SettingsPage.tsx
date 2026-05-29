import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Settings as SettingsIcon,
  DollarSign,
  Image,
  Trash2,
  Database,
  AlertTriangle,
  Save,
  ChevronRight,
  FileSpreadsheet,
  Shield,
  CalendarClock,
} from 'lucide-react';
import { PageHeader } from '../common/PageHeader';
import { useAppStore } from '../../hooks/useAppStore';
import { useAppSettings, useTransactions } from '../../hooks/useData';
import { updateAppSettings } from '../../db/repositories';
import { clearAllData } from '../../db/repositories';
import { getHoldings } from '../../lib/calculations/portfolio';
import type { ManualPrice } from '../../types';

export function SettingsPage() {
  const navigate = useNavigate();
  const settings = useAppSettings();
  const transactions = useTransactions();
  const { showConfirm, addToast } = useAppStore();
  const holdings = React.useMemo(() => getHoldings(transactions), [transactions]);

  const [keepImages, setKeepImages] = useState(true);
  const [manualPrices, setManualPrices] = useState<ManualPrice[]>([]);

  useEffect(() => {
    if (settings) {
      setKeepImages(settings.keepEvidenceImage);
      setManualPrices(settings.manualPrices ?? []);
    }
  }, [settings]);

  // Ensure all held assets have a price entry
  useEffect(() => {
    if (holdings.length > 0) {
      setManualPrices((prev) => {
        const updated = [...prev];
        for (const pos of holdings) {
          if (!updated.find((p) => p.assetSymbol === pos.assetSymbol)) {
            updated.push({
              assetSymbol: pos.assetSymbol,
              price: 0,
              currency: pos.assetType === 'ETF' ? 'USD' : 'THB',
              fxRateToTHB: pos.assetType === 'ETF' ? 35 : 1,
              updatedAt: new Date().toISOString(),
            });
          }
        }
        return updated;
      });
    }
  }, [holdings]);

  const handleSavePrices = async () => {
    await updateAppSettings({ manualPrices, keepEvidenceImage: keepImages });
    addToast('success', 'Settings saved');
  };

  const handleClearAll = () => {
    showConfirm({
      title: 'Clear All Data',
      message: 'This will permanently delete ALL transactions, evidence files, DCA plans, and settings. This cannot be undone.',
      confirmLabel: 'Delete Everything',
      variant: 'danger',
      onConfirm: async () => {
        await clearAllData();
        addToast('success', 'All data cleared');
        navigate('/');
      },
    });
  };

  const updatePrice = (symbol: string, field: keyof ManualPrice, value: string) => {
    setManualPrices((prev) =>
      prev.map((p) =>
        p.assetSymbol === symbol
          ? { ...p, [field]: field === 'assetSymbol' ? value : parseFloat(value) || 0, updatedAt: new Date().toISOString() }
          : p
      )
    );
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Settings" />

      <div className="mt-2 space-y-4 mb-4">
        {/* Quick Links */}
        <div className="space-y-2">
          <button
            onClick={() => navigate('/reports')}
            className="glass-card glass-card-hover w-full p-4 flex items-center gap-3"
          >
            <FileSpreadsheet className="h-5 w-5 text-success" />
            <span className="flex-1 text-sm font-medium text-text-primary text-left">Reports & Export</span>
            <ChevronRight className="h-4 w-4 text-text-muted" />
          </button>
          <button
            onClick={() => navigate('/dca')}
            className="glass-card glass-card-hover w-full p-4 flex items-center gap-3"
          >
            <CalendarClock className="h-5 w-5 text-accent" />
            <span className="flex-1 text-sm font-medium text-text-primary text-left">DCA Plans</span>
            <ChevronRight className="h-4 w-4 text-text-muted" />
          </button>
          <button
            onClick={() => navigate('/holdings')}
            className="glass-card glass-card-hover w-full p-4 flex items-center gap-3"
          >
            <DollarSign className="h-5 w-5 text-warning" />
            <span className="flex-1 text-sm font-medium text-text-primary text-left">Holdings</span>
            <ChevronRight className="h-4 w-4 text-text-muted" />
          </button>
        </div>

        {/* Manual Prices */}
        {manualPrices.length > 0 && (
          <div className="glass-card p-4">
            <h3 className="text-sm font-semibold text-text-secondary mb-3 flex items-center gap-2">
              <DollarSign className="h-4 w-4" /> Manual Current Prices
            </h3>
            <p className="text-xs text-text-muted mb-3">
              Set current market prices to calculate unrealized gain on the dashboard.
            </p>
            <div className="space-y-3">
              {manualPrices.map((mp) => (
                <div key={mp.assetSymbol} className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-text-primary w-14">{mp.assetSymbol}</span>
                  <input
                    type="number"
                    value={mp.price || ''}
                    onChange={(e) => updatePrice(mp.assetSymbol, 'price', e.target.value)}
                    placeholder="Price"
                    className="flex-1 rounded-lg border border-border bg-bg-input px-2 py-1.5 text-xs text-text-primary focus:border-border-focus focus:outline-none"
                  />
                  <span className="text-xs text-text-muted w-8">{mp.currency}</span>
                  {mp.currency !== 'THB' && (
                    <input
                      type="number"
                      value={mp.fxRateToTHB || ''}
                      onChange={(e) => updatePrice(mp.assetSymbol, 'fxRateToTHB', e.target.value)}
                      placeholder="FX"
                      className="w-16 rounded-lg border border-border bg-bg-input px-2 py-1.5 text-xs text-text-primary focus:border-border-focus focus:outline-none"
                    />
                  )}
                </div>
              ))}
            </div>
            <button
              onClick={handleSavePrices}
              className="w-full mt-3 flex items-center justify-center gap-2 rounded-xl bg-accent py-2.5 text-sm font-semibold text-white transition-all hover:bg-accent-hover active:scale-[0.98]"
            >
              <Save className="h-4 w-4" /> Save Prices
            </button>
          </div>
        )}

        {/* Image Storage */}
        <div className="glass-card p-4">
          <h3 className="text-sm font-semibold text-text-secondary mb-3 flex items-center gap-2">
            <Image className="h-4 w-4" /> Evidence Storage
          </h3>
          <label className="flex items-center justify-between">
            <div>
              <p className="text-sm text-text-primary">Keep evidence images</p>
              <p className="text-xs text-text-muted">Store uploaded images in browser. Disabling saves storage.</p>
            </div>
            <button
              onClick={async () => {
                const newValue = !keepImages;
                setKeepImages(newValue);
                await updateAppSettings({ keepEvidenceImage: newValue });
                addToast('info', newValue ? 'Images will be kept' : 'Images will not be stored');
              }}
              className={`relative h-6 w-11 rounded-full transition-colors ${keepImages ? 'bg-success' : 'bg-border'}`}
            >
              <div className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform shadow ${keepImages ? 'translate-x-5.5' : 'translate-x-0.5'}`} />
            </button>
          </label>
        </div>

        {/* Privacy */}
        <div className="glass-card p-4">
          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-text-primary">Privacy</p>
              <ul className="mt-1.5 space-y-1 text-xs text-text-muted">
                <li>• All data stays in your browser (IndexedDB)</li>
                <li>• No data is sent to any server</li>
                <li>• OCR runs entirely client-side</li>
                <li>• No login or account required</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="glass-card p-4 border-danger/20">
          <h3 className="text-sm font-semibold text-danger mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" /> Danger Zone
          </h3>
          <button
            onClick={handleClearAll}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-danger bg-danger-muted py-2.5 text-sm font-semibold text-danger transition-all hover:bg-danger hover:text-white"
          >
            <Trash2 className="h-4 w-4" /> Clear All Data
          </button>
        </div>

        {/* App Info */}
        <div className="text-center py-4">
          <p className="text-xs text-text-muted">Personal Investment Ledger v1.0.0</p>
          <p className="text-xs text-text-muted mt-0.5">Local-first · Privacy-first · No backend</p>
        </div>
      </div>
    </div>
  );
}
