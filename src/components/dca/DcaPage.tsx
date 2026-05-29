import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarClock,
  Plus,
  Pencil,
  Trash2,
  ToggleLeft,
  ToggleRight,
  CheckCircle,
  Circle,
  X,
  Save,
  ChevronDown,
} from 'lucide-react';
import { PageHeader } from '../common/PageHeader';
import { EmptyState } from '../common/EmptyState';
import { useAppStore } from '../../hooks/useAppStore';
import { useDcaPlans, useTransactions } from '../../hooks/useData';
import { addDcaPlan, updateDcaPlan, deleteDcaPlan } from '../../db/repositories';
import { generateId, getCurrentYearMonth, formatTHB } from '../../lib/utils';
import type { DcaPlan } from '../../types';

const PLATFORMS = ['Webull', 'Binance TH', 'GoldNow'];
const ASSET_TYPES = ['ETF', 'Crypto', 'Gold'];
const CURRENCIES = ['THB', 'USD'];

export function DcaPage() {
  const navigate = useNavigate();
  const dcaPlans = useDcaPlans();
  const transactions = useTransactions();
  const { showConfirm, addToast } = useAppStore();
  const [editingPlan, setEditingPlan] = useState<DcaPlan | null>(null);
  const [showForm, setShowForm] = useState(false);

  const { year, month } = getCurrentYearMonth();
  const monthStr = `${year}-${String(month).padStart(2, '0')}`;

  const planStatuses = useMemo(() => {
    return dcaPlans.map((plan) => {
      const monthTxs = transactions.filter(
        (tx) => tx.dcaPlanId === plan.id && tx.date.startsWith(monthStr)
      );
      const expectedRounds = plan.frequency === 'TWICE_MONTHLY' ? 2 : 1;
      const totalInvested = monthTxs.reduce((s, tx) => s + tx.netAmount * tx.fxRateToTHB, 0);
      return { plan, completed: monthTxs.length, expected: expectedRounds, totalInvested };
    });
  }, [dcaPlans, transactions, monthStr]);

  const handleDelete = (plan: DcaPlan) => {
    showConfirm({
      title: 'Delete DCA Plan',
      message: `Delete "${plan.name}"? This won't delete existing transactions.`,
      confirmLabel: 'Delete',
      variant: 'danger',
      onConfirm: async () => {
        await deleteDcaPlan(plan.id);
        addToast('success', 'DCA plan deleted');
      },
    });
  };

  const handleToggle = async (plan: DcaPlan) => {
    await updateDcaPlan({ ...plan, isActive: !plan.isActive });
    addToast('info', `${plan.name} ${!plan.isActive ? 'activated' : 'paused'}`);
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="DCA Plans"
        subtitle={`${dcaPlans.length} plan${dcaPlans.length !== 1 ? 's' : ''}`}
        showBack
        rightAction={
          <button
            onClick={() => { setEditingPlan(null); setShowForm(true); }}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent transition-all hover:bg-accent-hover active:scale-95"
          >
            <Plus className="h-5 w-5 text-white" />
          </button>
        }
      />

      {planStatuses.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No DCA plans"
          description="Create a DCA plan to track your regular investment schedule."
          action={{ label: 'Create Plan', onClick: () => setShowForm(true) }}
        />
      ) : (
        <div className="mt-2 space-y-3 mb-4">
          {planStatuses.map(({ plan, completed, expected, totalInvested }) => (
            <div key={plan.id} className={`glass-card p-4 ${!plan.isActive ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-text-primary">{plan.name}</h3>
                    {!plan.isActive && (
                      <span className="text-[10px] bg-bg-card border border-border px-1.5 py-0.5 rounded text-text-muted">
                        Paused
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-text-muted mt-0.5">
                    {plan.assetSymbol} · {plan.platform} · {plan.frequency === 'TWICE_MONTHLY' ? 'Twice/month' : 'Monthly'}
                  </p>
                  <p className="text-xs text-text-secondary mt-1">
                    {formatTHB(plan.amountPerRound)} per round
                    {plan.frequency === 'TWICE_MONTHLY'
                      ? ` · Day ${plan.dayOfMonth1} & ${plan.dayOfMonth2}`
                      : ` · Day ${plan.dayOfMonth1}`}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <button onClick={() => handleToggle(plan)} className="p-1.5 rounded-lg hover:bg-bg-card">
                    {plan.isActive
                      ? <ToggleRight className="h-5 w-5 text-success" />
                      : <ToggleLeft className="h-5 w-5 text-text-muted" />
                    }
                  </button>
                  <button onClick={() => { setEditingPlan(plan); setShowForm(true); }} className="p-1.5 rounded-lg hover:bg-bg-card">
                    <Pencil className="h-4 w-4 text-text-muted" />
                  </button>
                  <button onClick={() => handleDelete(plan)} className="p-1.5 rounded-lg hover:bg-danger-muted">
                    <Trash2 className="h-4 w-4 text-text-muted" />
                  </button>
                </div>
              </div>

              {/* Monthly Status */}
              {plan.isActive && (
                <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-text-muted">This month:</span>
                    <div className="flex gap-1.5">
                      {Array.from({ length: expected }).map((_, i) => (
                        i < completed
                          ? <CheckCircle key={i} className="h-4 w-4 text-success" />
                          : <Circle key={i} className="h-4 w-4 text-border" />
                      ))}
                    </div>
                  </div>
                  {totalInvested > 0 && (
                    <span className="text-xs font-medium text-success">{formatTHB(totalInvested)}</span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* DCA Form Modal */}
      {showForm && (
        <DcaPlanForm
          plan={editingPlan}
          onClose={() => { setShowForm(false); setEditingPlan(null); }}
          onSave={async (plan) => {
            if (editingPlan) {
              await updateDcaPlan(plan);
              addToast('success', 'DCA plan updated');
            } else {
              await addDcaPlan(plan);
              addToast('success', 'DCA plan created');
            }
            setShowForm(false);
            setEditingPlan(null);
          }}
        />
      )}
    </div>
  );
}

// DCA Plan Form Modal
function DcaPlanForm({
  plan,
  onClose,
  onSave,
}: {
  plan: DcaPlan | null;
  onClose: () => void;
  onSave: (plan: DcaPlan) => Promise<void>;
}) {
  const [name, setName] = useState(plan?.name ?? '');
  const [platform, setPlatform] = useState(plan?.platform ?? 'Binance TH');
  const [assetType, setAssetType] = useState(plan?.assetType ?? 'Crypto');
  const [assetSymbol, setAssetSymbol] = useState(plan?.assetSymbol ?? 'BTC');
  const [amount, setAmount] = useState(plan?.amountPerRound?.toString() ?? '');
  const [currency, setCurrency] = useState(plan?.currency ?? 'THB');
  const [frequency, setFrequency] = useState<'MONTHLY' | 'TWICE_MONTHLY'>(plan?.frequency ?? 'MONTHLY');
  const [day1, setDay1] = useState(plan?.dayOfMonth1?.toString() ?? '15');
  const [day2, setDay2] = useState(plan?.dayOfMonth2?.toString() ?? '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name || !amount) return;
    setSaving(true);
    const now = new Date().toISOString();
    await onSave({
      id: plan?.id ?? generateId(),
      name,
      platform,
      assetType,
      assetSymbol: assetSymbol.toUpperCase(),
      amountPerRound: parseFloat(amount) || 0,
      currency,
      frequency,
      dayOfMonth1: parseInt(day1) || 15,
      dayOfMonth2: frequency === 'TWICE_MONTHLY' ? parseInt(day2) || undefined : undefined,
      isActive: plan?.isActive ?? true,
      createdAt: plan?.createdAt ?? now,
      updatedAt: now,
    });
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="animate-slide-up relative w-full max-w-md rounded-t-2xl sm:rounded-2xl border border-border bg-bg-modal p-5 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-text-primary">{plan ? 'Edit' : 'New'} DCA Plan</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-bg-card"><X className="h-5 w-5 text-text-muted" /></button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Plan Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Monthly BTC"
              className="w-full rounded-xl border border-border bg-bg-input px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-border-focus focus:outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-text-secondary mb-1 block">Platform</label>
              <select value={platform} onChange={(e) => setPlatform(e.target.value)} className="w-full appearance-none rounded-xl border border-border bg-bg-input px-3 py-2.5 text-sm text-text-primary focus:outline-none">
                {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-text-secondary mb-1 block">Asset Symbol</label>
              <input value={assetSymbol} onChange={(e) => setAssetSymbol(e.target.value)} className="w-full rounded-xl border border-border bg-bg-input px-3 py-2.5 text-sm text-text-primary focus:outline-none" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-text-secondary mb-1 block">Amount/Round</label>
              <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00"
                className="w-full rounded-xl border border-border bg-bg-input px-3 py-2.5 text-sm text-text-primary focus:outline-none" />
            </div>
            <div>
              <label className="text-xs font-medium text-text-secondary mb-1 block">Currency</label>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full appearance-none rounded-xl border border-border bg-bg-input px-3 py-2.5 text-sm text-text-primary focus:outline-none">
                {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Frequency</label>
            <div className="grid grid-cols-2 gap-2">
              {(['MONTHLY', 'TWICE_MONTHLY'] as const).map((f) => (
                <button key={f} onClick={() => setFrequency(f)}
                  className={`rounded-xl py-2.5 text-xs font-semibold border transition-all ${
                    frequency === f ? 'bg-accent text-white border-accent' : 'bg-bg-card text-text-muted border-border'
                  }`}>
                  {f === 'MONTHLY' ? 'Monthly' : 'Twice/Month'}
                </button>
              ))}
            </div>
          </div>
          <div className={`grid gap-3 ${frequency === 'TWICE_MONTHLY' ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <div>
              <label className="text-xs font-medium text-text-secondary mb-1 block">Day of Month</label>
              <input type="number" min="1" max="31" value={day1} onChange={(e) => setDay1(e.target.value)}
                className="w-full rounded-xl border border-border bg-bg-input px-3 py-2.5 text-sm text-text-primary focus:outline-none" />
            </div>
            {frequency === 'TWICE_MONTHLY' && (
              <div>
                <label className="text-xs font-medium text-text-secondary mb-1 block">2nd Day</label>
                <input type="number" min="1" max="31" value={day2} onChange={(e) => setDay2(e.target.value)}
                  className="w-full rounded-xl border border-border bg-bg-input px-3 py-2.5 text-sm text-text-primary focus:outline-none" />
              </div>
            )}
          </div>
        </div>

        <button onClick={handleSave} disabled={saving || !name || !amount}
          className="w-full mt-5 flex items-center justify-center gap-2 rounded-xl bg-accent py-3 text-sm font-semibold text-white transition-all hover:bg-accent-hover disabled:opacity-50 shadow-lg">
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : plan ? 'Update Plan' : 'Create Plan'}
        </button>
      </div>
    </div>
  );
}
