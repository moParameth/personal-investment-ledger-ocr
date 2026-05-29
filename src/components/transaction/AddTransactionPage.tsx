import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Building2,
  Tag,
  DollarSign,
  Hash,
  ArrowRightLeft,
  FileText,
  Save,
  ChevronDown,
} from 'lucide-react';
import { PageHeader } from '../common/PageHeader';
import { useAppStore } from '../../hooks/useAppStore';
import { useTransactions } from '../../hooks/useData';
import { addTransaction, updateTransaction, getTransaction } from '../../db/repositories';
import { transactionFormSchema } from '../../lib/validation/schemas';
import { generateId, todayISO } from '../../lib/utils';
import { calculatePositions } from '../../lib/calculations/costBasis';
import { validateSellQuantity } from '../../lib/calculations/costBasis';
import type { Transaction } from '../../types';

const PLATFORMS = ['Webull', 'Binance TH', 'GoldNow', 'Manual'];
const ASSET_TYPES = ['ETF', 'Crypto', 'Gold', 'Cash'];
const CURRENCIES = ['THB', 'USD', 'USDT'];
const TX_TYPES = ['BUY', 'SELL', 'FEE', 'DIVIDEND'] as const;

// Platform presets
const PLATFORM_DEFAULTS: Record<string, { assetType: string; currency: string; fxRate: number; assetSymbol: string }> = {
  'Webull': { assetType: 'ETF', currency: 'USD', fxRate: 35, assetSymbol: '' },
  'Binance TH': { assetType: 'Crypto', currency: 'THB', fxRate: 1, assetSymbol: 'BTC' },
  'GoldNow': { assetType: 'Gold', currency: 'THB', fxRate: 1, assetSymbol: 'GOLD' },
  'Manual': { assetType: 'Cash', currency: 'THB', fxRate: 1, assetSymbol: '' },
};

interface FormData {
  date: string;
  platform: string;
  assetType: string;
  assetSymbol: string;
  transactionType: string;
  quantity: string;
  price: string;
  currency: string;
  fxRateToTHB: string;
  fee: string;
  feeCurrency: string;
  note: string;
  dcaPlanId: string;
}

const emptyForm: FormData = {
  date: todayISO(),
  platform: 'Binance TH',
  assetType: 'Crypto',
  assetSymbol: 'BTC',
  transactionType: 'BUY',
  quantity: '',
  price: '',
  currency: 'THB',
  fxRateToTHB: '1',
  fee: '0',
  feeCurrency: 'THB',
  note: '',
  dcaPlanId: '',
};

export function AddTransactionPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const addToast = useAppStore((s) => s.addToast);
  const allTransactions = useTransactions();

  const [form, setForm] = useState<FormData>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Load transaction for editing
  useEffect(() => {
    if (editId) {
      getTransaction(editId).then((tx) => {
        if (tx) {
          setForm({
            date: tx.date,
            platform: tx.platform,
            assetType: tx.assetType,
            assetSymbol: tx.assetSymbol,
            transactionType: tx.transactionType,
            quantity: String(tx.quantity),
            price: String(tx.price),
            currency: tx.currency,
            fxRateToTHB: String(tx.fxRateToTHB),
            fee: String(tx.fee),
            feeCurrency: tx.feeCurrency,
            note: tx.note ?? '',
            dcaPlanId: tx.dcaPlanId ?? '',
          });
        }
      });
    }
  }, [editId]);

  // Apply platform defaults when platform changes
  const handlePlatformChange = (platform: string) => {
    const defaults = PLATFORM_DEFAULTS[platform] ?? PLATFORM_DEFAULTS['Manual'];
    setForm((prev) => ({
      ...prev,
      platform,
      assetType: defaults.assetType,
      currency: defaults.currency,
      fxRateToTHB: String(defaults.fxRate),
      feeCurrency: defaults.currency,
      assetSymbol: defaults.assetSymbol || prev.assetSymbol,
    }));
  };

  // Computed gross and net
  const quantity = parseFloat(form.quantity) || 0;
  const price = parseFloat(form.price) || 0;
  const fee = parseFloat(form.fee) || 0;
  const grossAmount = quantity * price;
  const netAmount = form.transactionType === 'BUY' ? grossAmount + fee : grossAmount - fee;
  const fxRate = parseFloat(form.fxRateToTHB) || 1;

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
      dcaPlanId: form.dcaPlanId || undefined,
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

    // Validate sell quantity
    if (form.transactionType === 'SELL') {
      const { positions } = calculatePositions(
        allTransactions.filter((t) => !editId || t.id !== editId)
      );
      const pos = positions.get(form.assetSymbol.toUpperCase());
      if (pos) {
        const validation = validateSellQuantity(quantity, pos);
        if (!validation.valid) {
          setErrors({ quantity: validation.error! });
          return;
        }
      } else if (quantity > 0) {
        setErrors({ quantity: `No position for ${form.assetSymbol.toUpperCase()} — cannot sell` });
        return;
      }
    }

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const tx: Transaction = {
        id: editId ?? generateId(),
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
        source: editId ? (await getTransaction(editId))?.source ?? 'MANUAL' : 'MANUAL',
        note: form.note || undefined,
        dcaPlanId: form.dcaPlanId || undefined,
        createdAt: editId ? (await getTransaction(editId))?.createdAt ?? now : now,
        updatedAt: now,
      };

      if (editId) {
        await updateTransaction(tx);
        addToast('success', 'Transaction updated');
      } else {
        await addTransaction(tx);
        addToast('success', 'Transaction saved');
      }
      navigate('/ledger');
    } catch (err) {
      addToast('error', 'Failed to save transaction');
    } finally {
      setSaving(false);
    }
  };

  const setField = (key: keyof FormData, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title={editId ? 'Edit Transaction' : 'Add Transaction'}
        showBack
      />

      <div className="mt-2 space-y-4">
        {/* Transaction Type Selector */}
        <div className="grid grid-cols-4 gap-2">
          {TX_TYPES.map((type) => (
            <button
              key={type}
              onClick={() => setField('transactionType', type)}
              className={`rounded-xl py-2.5 text-xs font-semibold transition-all ${
                form.transactionType === type
                  ? type === 'BUY'
                    ? 'bg-success text-white shadow-lg'
                    : type === 'SELL'
                    ? 'bg-danger text-white shadow-lg'
                    : 'bg-accent text-white shadow-lg'
                  : 'bg-bg-card text-text-muted border border-border hover:border-text-muted'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        {/* Date */}
        <InputField
          label="Date"
          icon={Calendar}
          type="date"
          value={form.date}
          onChange={(v) => setField('date', v)}
          error={errors.date}
        />

        {/* Platform */}
        <SelectField
          label="Platform"
          icon={Building2}
          value={form.platform}
          options={PLATFORMS}
          onChange={handlePlatformChange}
          error={errors.platform}
        />

        {/* Asset Type */}
        <SelectField
          label="Asset Type"
          icon={Tag}
          value={form.assetType}
          options={ASSET_TYPES}
          onChange={(v) => setField('assetType', v)}
          error={errors.assetType}
        />

        {/* Asset Symbol */}
        <InputField
          label="Asset Symbol"
          icon={Hash}
          placeholder="e.g. BTC, VOO, GOLD"
          value={form.assetSymbol}
          onChange={(v) => setField('assetSymbol', v)}
          error={errors.assetSymbol}
        />

        {/* Quantity & Price */}
        <div className="grid grid-cols-2 gap-3">
          <InputField
            label="Quantity"
            icon={Hash}
            type="number"
            placeholder="0.00"
            value={form.quantity}
            onChange={(v) => setField('quantity', v)}
            error={errors.quantity}
          />
          <InputField
            label="Price"
            icon={DollarSign}
            type="number"
            placeholder="0.00"
            value={form.price}
            onChange={(v) => setField('price', v)}
            error={errors.price}
          />
        </div>

        {/* Currency & FX Rate */}
        <div className="grid grid-cols-2 gap-3">
          <SelectField
            label="Currency"
            icon={DollarSign}
            value={form.currency}
            options={CURRENCIES}
            onChange={(v) => {
              setField('currency', v);
              setField('feeCurrency', v);
              if (v === 'THB') setField('fxRateToTHB', '1');
            }}
            error={errors.currency}
          />
          <InputField
            label="FX Rate → THB"
            icon={ArrowRightLeft}
            type="number"
            placeholder="1.00"
            value={form.fxRateToTHB}
            onChange={(v) => setField('fxRateToTHB', v)}
            error={errors.fxRateToTHB}
            disabled={form.currency === 'THB'}
          />
        </div>

        {/* Fee */}
        <div className="grid grid-cols-2 gap-3">
          <InputField
            label="Fee"
            icon={DollarSign}
            type="number"
            placeholder="0.00"
            value={form.fee}
            onChange={(v) => setField('fee', v)}
            error={errors.fee}
          />
          <SelectField
            label="Fee Currency"
            icon={DollarSign}
            value={form.feeCurrency}
            options={CURRENCIES}
            onChange={(v) => setField('feeCurrency', v)}
            error={errors.feeCurrency}
          />
        </div>

        {/* Computed Amounts */}
        <div className="glass-card p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-text-muted">Gross Amount</span>
            <span className="font-medium text-text-primary">
              {grossAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} {form.currency}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-text-muted">Net Amount</span>
            <span className="font-semibold text-text-primary">
              {netAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} {form.currency}
            </span>
          </div>
          {form.currency !== 'THB' && (
            <div className="flex justify-between text-sm border-t border-border pt-2">
              <span className="text-text-muted">Net in THB</span>
              <span className="font-semibold text-accent">
                {(netAmount * fxRate).toLocaleString('en-US', { minimumFractionDigits: 2 })} THB
              </span>
            </div>
          )}
        </div>

        {/* Note */}
        <div>
          <label className="flex items-center gap-2 text-xs font-medium text-text-secondary mb-1.5">
            <FileText className="h-3.5 w-3.5" /> Note (optional)
          </label>
          <textarea
            value={form.note}
            onChange={(e) => setField('note', e.target.value)}
            placeholder="Additional notes..."
            rows={2}
            className="w-full rounded-xl border border-border bg-bg-input px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-border-focus focus:outline-none transition-colors resize-none"
          />
        </div>

        {/* Save Button */}
        <button
          onClick={handleSubmit}
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent py-3.5 text-sm font-semibold text-white transition-all hover:bg-accent-hover active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : editId ? 'Update Transaction' : 'Save Transaction'}
        </button>

        <div className="h-4" />
      </div>
    </div>
  );
}

// ============================================================
// Reusable Form Field Components
// ============================================================

function InputField({
  label,
  icon: Icon,
  error,
  value,
  onChange,
  type,
  placeholder,
  disabled,
}: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  error?: string;
  value: string;
  onChange: (v: string) => void;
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
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-xl border bg-bg-input px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none transition-colors ${
          error ? 'border-danger focus:border-danger' : 'border-border focus:border-border-focus'
        } ${disabled ? 'opacity-50' : ''}`}
      />
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}

function SelectField({
  label,
  icon: Icon,
  value,
  options,
  onChange,
  error,
}: {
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
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full appearance-none rounded-xl border bg-bg-input px-3 py-2.5 pr-8 text-sm text-text-primary focus:outline-none transition-colors ${
            error ? 'border-danger focus:border-danger' : 'border-border focus:border-border-focus'
          }`}
        >
          {options.map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted pointer-events-none" />
      </div>
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
