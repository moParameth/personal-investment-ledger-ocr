import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle,
  FileText,
  Save,
  ChevronDown,
  Calendar,
  Building2,
  Tag,
  Hash,
  DollarSign,
  ArrowRightLeft,
} from 'lucide-react';
import { PageHeader } from '../common/PageHeader';
import { useAppStore } from '../../hooks/useAppStore';
import { useTransactions } from '../../hooks/useData';
import { addTransaction, linkEvidenceToTransaction } from '../../db/repositories';
import { transactionFormSchema } from '../../lib/validation/schemas';
import { generateId, todayISO } from '../../lib/utils';
import { calculatePositions, validateSellQuantity } from '../../lib/calculations/costBasis';
import type { OcrResult, Transaction } from '../../types';

const PLATFORMS = ['Webull', 'Binance TH', 'GoldNow', 'Manual'];
const ASSET_TYPES = ['ETF', 'Crypto', 'Gold', 'Cash'];
const CURRENCIES = ['THB', 'USD', 'USDT'];

export function OcrReviewPage() {
  const navigate = useNavigate();
  const addToast = useAppStore((s) => s.addToast);
  const allTransactions = useTransactions();
  const [ocrResult, setOcrResult] = useState<OcrResult | null>(null);
  const [evidenceId, setEvidenceId] = useState<string>('');
  const [showRawText, setShowRawText] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    date: todayISO(),
    platform: 'Manual',
    assetType: '',
    assetSymbol: '',
    transactionType: 'BUY',
    quantity: '',
    price: '',
    currency: 'THB',
    fxRateToTHB: '1',
    fee: '0',
    feeCurrency: 'THB',
    note: '',
  });

  // Load OCR result from sessionStorage
  useEffect(() => {
    const stored = sessionStorage.getItem('ocrResult');
    const eid = sessionStorage.getItem('evidenceId');
    if (stored && eid) {
      const result: OcrResult = JSON.parse(stored);
      setOcrResult(result);
      setEvidenceId(eid);

      // Pre-fill form with OCR suggestions
      const f = result.extractedFields;
      setForm((prev) => ({
        ...prev,
        date: f.date ?? prev.date,
        platform: f.platform ?? result.detectedPlatform ?? prev.platform,
        assetType: f.assetType ?? prev.assetType,
        assetSymbol: f.assetSymbol ?? prev.assetSymbol,
        transactionType: f.transactionType ?? prev.transactionType,
        quantity: f.quantity !== undefined ? String(f.quantity) : prev.quantity,
        price: f.price !== undefined ? String(f.price) : prev.price,
        currency: f.currency ?? prev.currency,
        fxRateToTHB: f.currency === 'THB' ? '1' : f.currency === 'USD' ? '35' : prev.fxRateToTHB,
        fee: f.fee !== undefined ? String(f.fee) : prev.fee,
        feeCurrency: f.currency ?? prev.feeCurrency,
      }));

      // Clean up sessionStorage
      sessionStorage.removeItem('ocrResult');
      sessionStorage.removeItem('evidenceId');
    } else {
      // No OCR data — redirect back
      navigate('/ocr');
    }
  }, [navigate]);

  const quantity = parseFloat(form.quantity) || 0;
  const price = parseFloat(form.price) || 0;
  const fee = parseFloat(form.fee) || 0;
  const fxRate = parseFloat(form.fxRateToTHB) || 1;
  const grossAmount = quantity * price;
  const netAmount = form.transactionType === 'BUY' ? grossAmount + fee : grossAmount - fee;

  const setField = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => { const next = { ...prev }; delete next[key]; return next; });
    }
  };

  const handleSubmit = async () => {
    setErrors({});

    const parsed = transactionFormSchema.safeParse({
      date: form.date,
      platform: form.platform,
      assetType: form.assetType,
      assetSymbol: form.assetSymbol.toUpperCase(),
      transactionType: form.transactionType,
      quantity,
      price,
      currency: form.currency,
      fxRateToTHB: fxRate,
      fee,
      feeCurrency: form.feeCurrency,
      note: form.note || undefined,
    });

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]?.toString() ?? 'general';
        fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    if (form.transactionType === 'SELL') {
      const { positions } = calculatePositions(allTransactions);
      const pos = positions.get(form.assetSymbol.toUpperCase());
      if (pos) {
        const validation = validateSellQuantity(quantity, pos);
        if (!validation.valid) {
          setErrors({ quantity: validation.error! });
          return;
        }
      } else {
        setErrors({ quantity: `No position for ${form.assetSymbol.toUpperCase()}` });
        return;
      }
    }

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const txId = generateId();
      const tx: Transaction = {
        id: txId,
        date: form.date,
        platform: form.platform,
        assetType: form.assetType,
        assetSymbol: form.assetSymbol.toUpperCase(),
        transactionType: form.transactionType as Transaction['transactionType'],
        quantity,
        price,
        currency: form.currency,
        fxRateToTHB: fxRate,
        fee,
        feeCurrency: form.feeCurrency,
        grossAmount,
        netAmount,
        source: 'OCR',
        evidenceId,
        ocrConfidence: ocrResult?.confidence,
        note: form.note || undefined,
        createdAt: now,
        updatedAt: now,
      };

      await addTransaction(tx);
      await linkEvidenceToTransaction(evidenceId, txId);
      addToast('success', 'Transaction saved from OCR');
      navigate('/ledger');
    } catch {
      addToast('error', 'Failed to save transaction');
    } finally {
      setSaving(false);
    }
  };

  if (!ocrResult) return null;

  const confidence = ocrResult.confidence;
  const isLowConfidence = confidence < 60;

  return (
    <div className="animate-fade-in">
      <PageHeader title="Review OCR" subtitle="Verify extracted data" showBack />

      {/* Confidence Badge */}
      <div className={`glass-card p-3 mt-2 flex items-center gap-3 ${
        isLowConfidence ? 'border-warning/30' : 'border-success/30'
      }`}>
        {isLowConfidence ? (
          <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0" />
        ) : (
          <CheckCircle className="h-5 w-5 text-success flex-shrink-0" />
        )}
        <div className="flex-1">
          <p className="text-sm font-medium text-text-primary">
            OCR Confidence: {confidence.toFixed(0)}%
          </p>
          {isLowConfidence && (
            <p className="text-xs text-warning">Low confidence — please verify all fields carefully</p>
          )}
        </div>
        <button
          onClick={() => setShowRawText(!showRawText)}
          className="text-xs text-accent font-medium"
        >
          {showRawText ? 'Hide' : 'Raw Text'}
        </button>
      </div>

      {/* Raw Text */}
      {showRawText && (
        <div className="glass-card p-3 mt-2 max-h-40 overflow-y-auto">
          <p className="text-xs text-text-muted font-mono whitespace-pre-wrap">{ocrResult.rawText}</p>
        </div>
      )}

      {/* Form Fields */}
      <div className="mt-4 space-y-4">
        {/* Transaction Type */}
        <div className="grid grid-cols-2 gap-2">
          {(['BUY', 'SELL'] as const).map((type) => (
            <button
              key={type}
              onClick={() => setField('transactionType', type)}
              className={`rounded-xl py-2.5 text-sm font-semibold transition-all ${
                form.transactionType === type
                  ? type === 'BUY' ? 'bg-success text-white' : 'bg-danger text-white'
                  : 'bg-bg-card text-text-muted border border-border'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        <FormInput label="Date" icon={Calendar} type="date" value={form.date} onChange={(v) => setField('date', v)} error={errors.date} />
        <FormSelect label="Platform" icon={Building2} value={form.platform} options={PLATFORMS} onChange={(v) => setField('platform', v)} error={errors.platform} />
        <FormSelect label="Asset Type" icon={Tag} value={form.assetType} options={ASSET_TYPES} onChange={(v) => setField('assetType', v)} error={errors.assetType} />
        <FormInput label="Asset Symbol" icon={Hash} value={form.assetSymbol} onChange={(v) => setField('assetSymbol', v)} error={errors.assetSymbol} placeholder="e.g. BTC" />

        <div className="grid grid-cols-2 gap-3">
          <FormInput label="Quantity" icon={Hash} type="number" value={form.quantity} onChange={(v) => setField('quantity', v)} error={errors.quantity} placeholder="0.00" />
          <FormInput label="Price" icon={DollarSign} type="number" value={form.price} onChange={(v) => setField('price', v)} error={errors.price} placeholder="0.00" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <FormSelect label="Currency" icon={DollarSign} value={form.currency} options={CURRENCIES} onChange={(v) => { setField('currency', v); setField('feeCurrency', v); if (v === 'THB') setField('fxRateToTHB', '1'); }} error={errors.currency} />
          <FormInput label="FX Rate → THB" icon={ArrowRightLeft} type="number" value={form.fxRateToTHB} onChange={(v) => setField('fxRateToTHB', v)} error={errors.fxRateToTHB} disabled={form.currency === 'THB'} />
        </div>

        <FormInput label="Fee" icon={DollarSign} type="number" value={form.fee} onChange={(v) => setField('fee', v)} error={errors.fee} placeholder="0" />

        {/* Computed Amounts */}
        <div className="glass-card p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-text-muted">Gross</span>
            <span className="text-text-primary font-medium">{grossAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} {form.currency}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-text-muted">Net</span>
            <span className="text-text-primary font-semibold">{netAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} {form.currency}</span>
          </div>
          {form.currency !== 'THB' && (
            <div className="flex justify-between text-sm border-t border-border pt-2">
              <span className="text-text-muted">Net THB</span>
              <span className="font-semibold text-accent">{(netAmount * fxRate).toLocaleString('en-US', { minimumFractionDigits: 2 })} THB</span>
            </div>
          )}
        </div>

        <FormInput label="Note" icon={FileText} value={form.note} onChange={(v) => setField('note', v)} placeholder="Optional notes..." />

        {/* Save Button */}
        <button
          onClick={handleSubmit}
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent py-3.5 text-sm font-semibold text-white transition-all hover:bg-accent-hover active:scale-[0.98] disabled:opacity-50 shadow-lg"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Confirm & Save'}
        </button>

        <div className="h-4" />
      </div>
    </div>
  );
}

// Typed form components for this page
function FormInput({ label, icon: Icon, error, onChange, value, type, placeholder, disabled }: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  error?: string;
  onChange: (v: string) => void;
  value: string;
  type?: string;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <div>
      <label className="flex items-center gap-2 text-xs font-medium text-text-secondary mb-1.5">
        <Icon className="h-3.5 w-3.5" /> {label}
      </label>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        className={`w-full rounded-xl border bg-bg-input px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none transition-colors ${
          error ? 'border-danger' : 'border-border focus:border-border-focus'
        } ${disabled ? 'opacity-50' : ''}`}
      />
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}

function FormSelect({ label, icon: Icon, value, options, onChange, error }: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  value: string;
  options: string[];
  onChange: (v: string) => void;
  error?: string;
}) {
  return (
    <div>
      <label className="flex items-center gap-2 text-xs font-medium text-text-secondary mb-1.5">
        <Icon className="h-3.5 w-3.5" /> {label}
      </label>
      <div className="relative">
        <select value={value} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => onChange(e.target.value)}
          className={`w-full appearance-none rounded-xl border bg-bg-input px-3 py-2.5 pr-8 text-sm text-text-primary focus:outline-none ${
            error ? 'border-danger' : 'border-border focus:border-border-focus'
          }`}>
          <option value="">Select...</option>
          {options.map((o: string) => <option key={o} value={o}>{o}</option>)}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted pointer-events-none" />
      </div>
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
