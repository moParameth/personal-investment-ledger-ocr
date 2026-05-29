import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Filter,
  ArrowDownRight,
  ArrowUpRight,
  Pencil,
  Trash2,
  ListFilter,
  X,
} from 'lucide-react';
import { PageHeader } from '../common/PageHeader';
import { EmptyState } from '../common/EmptyState';
import { useTransactions } from '../../hooks/useData';
import { useAppStore } from '../../hooks/useAppStore';
import { deleteTransaction } from '../../db/repositories';
import { formatTHB, formatDate, formatQuantity } from '../../lib/utils';

const PLATFORMS = ['', 'Webull', 'Binance TH', 'GoldNow', 'Manual'];
const ASSET_TYPES = ['', 'ETF', 'Crypto', 'Gold', 'Cash'];
const TX_TYPES = ['', 'BUY', 'SELL', 'FEE', 'DIVIDEND'];

export function LedgerPage() {
  const navigate = useNavigate();
  const transactions = useTransactions();
  const { ledgerFilters, setLedgerFilter, resetLedgerFilters } = useAppStore();
  const { showConfirm, addToast } = useAppStore();

  const years = useMemo(() => {
    const yrs = [...new Set(transactions.map((t) => t.date.substring(0, 4)))].sort().reverse();
    return ['', ...yrs];
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (ledgerFilters.search) {
        const q = ledgerFilters.search.toLowerCase();
        if (
          !tx.assetSymbol.toLowerCase().includes(q) &&
          !(tx.note ?? '').toLowerCase().includes(q) &&
          !tx.platform.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (ledgerFilters.platform && tx.platform !== ledgerFilters.platform) return false;
      if (ledgerFilters.assetType && tx.assetType !== ledgerFilters.assetType) return false;
      if (ledgerFilters.transactionType && tx.transactionType !== ledgerFilters.transactionType) return false;
      if (ledgerFilters.year && !tx.date.startsWith(ledgerFilters.year)) return false;
      return true;
    });
  }, [transactions, ledgerFilters]);

  const hasActiveFilters = Object.values(ledgerFilters).some((v) => v !== '');

  const handleDelete = (id: string, symbol: string) => {
    showConfirm({
      title: 'Delete Transaction',
      message: `Are you sure you want to delete this ${symbol} transaction? This will recalculate your holdings.`,
      confirmLabel: 'Delete',
      variant: 'danger',
      onConfirm: async () => {
        await deleteTransaction(id);
        addToast('success', 'Transaction deleted');
      },
    });
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Ledger"
        subtitle={`${filteredTransactions.length} transaction${filteredTransactions.length !== 1 ? 's' : ''}`}
      />

      {/* Search */}
      <div className="relative mt-2">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
        <input
          type="text"
          placeholder="Search by symbol, platform, or note..."
          value={ledgerFilters.search}
          onChange={(e) => setLedgerFilter('search', e.target.value)}
          className="w-full rounded-xl border border-border bg-bg-input pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-border-focus focus:outline-none"
        />
      </div>

      {/* Filters */}
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        <FilterPill
          label="Platform"
          value={ledgerFilters.platform}
          options={PLATFORMS}
          onChange={(v) => setLedgerFilter('platform', v)}
        />
        <FilterPill
          label="Type"
          value={ledgerFilters.transactionType}
          options={TX_TYPES}
          onChange={(v) => setLedgerFilter('transactionType', v)}
        />
        <FilterPill
          label="Asset"
          value={ledgerFilters.assetType}
          options={ASSET_TYPES}
          onChange={(v) => setLedgerFilter('assetType', v)}
        />
        <FilterPill
          label="Year"
          value={ledgerFilters.year}
          options={years}
          onChange={(v) => setLedgerFilter('year', v)}
        />
        {hasActiveFilters && (
          <button
            onClick={resetLedgerFilters}
            className="flex items-center gap-1 rounded-lg bg-danger-muted px-2.5 py-1.5 text-xs text-danger font-medium flex-shrink-0"
          >
            <X className="h-3 w-3" /> Clear
          </button>
        )}
      </div>

      {/* Transaction List */}
      {filteredTransactions.length === 0 ? (
        <EmptyState
          icon={ListFilter}
          title={transactions.length === 0 ? 'No transactions yet' : 'No matching transactions'}
          description={
            transactions.length === 0
              ? 'Add your first investment transaction to get started.'
              : 'Try adjusting your search or filters.'
          }
          action={
            transactions.length === 0
              ? { label: 'Add Transaction', onClick: () => navigate('/add') }
              : undefined
          }
        />
      ) : (
        <div className="mt-3 space-y-2 mb-4">
          {filteredTransactions.map((tx) => (
            <div key={tx.id} className="glass-card p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    tx.transactionType === 'BUY' ? 'bg-success-muted' : 
                    tx.transactionType === 'SELL' ? 'bg-danger-muted' : 'bg-accent-muted'
                  }`}>
                    {tx.transactionType === 'BUY' ? (
                      <ArrowDownRight className="h-4.5 w-4.5 text-success" />
                    ) : tx.transactionType === 'SELL' ? (
                      <ArrowUpRight className="h-4.5 w-4.5 text-danger" />
                    ) : (
                      <ArrowDownRight className="h-4.5 w-4.5 text-accent" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        tx.transactionType === 'BUY' ? 'bg-success-muted text-success' :
                        tx.transactionType === 'SELL' ? 'bg-danger-muted text-danger' :
                        'bg-accent-muted text-accent'
                      }`}>
                        {tx.transactionType}
                      </span>
                      <span className="text-sm font-semibold text-text-primary">{tx.assetSymbol}</span>
                    </div>
                    <p className="text-xs text-text-muted mt-0.5">
                      {formatDate(tx.date)} · {tx.platform}
                    </p>
                    <p className="text-xs text-text-muted">
                      {formatQuantity(tx.quantity, tx.assetType)} × {tx.price.toLocaleString()} {tx.currency}
                    </p>
                    {tx.note && (
                      <p className="text-xs text-text-muted mt-1 italic">📝 {tx.note}</p>
                    )}
                  </div>
                </div>
                <div className="text-right flex flex-col items-end">
                  <p className="text-sm font-bold text-text-primary">
                    {formatTHB(tx.netAmount * tx.fxRateToTHB)}
                  </p>
                  {tx.fee > 0 && (
                    <p className="text-[10px] text-text-muted">
                      fee: {tx.fee.toLocaleString()} {tx.feeCurrency}
                    </p>
                  )}
                  <div className="flex gap-1 mt-2">
                    <button
                      onClick={() => navigate(`/add?edit=${tx.id}`)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-bg-card border border-border transition-colors hover:bg-bg-card-hover"
                    >
                      <Pencil className="h-3.5 w-3.5 text-text-muted" />
                    </button>
                    <button
                      onClick={() => handleDelete(tx.id, tx.assetSymbol)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-bg-card border border-border transition-colors hover:bg-danger-muted"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-text-muted" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Filter Pill Component
function FilterPill({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`appearance-none rounded-lg px-2.5 py-1.5 text-xs font-medium border flex-shrink-0 focus:outline-none transition-colors ${
        value
          ? 'bg-accent-muted border-accent text-accent'
          : 'bg-bg-card border-border text-text-muted'
      }`}
    >
      <option value="">{label}</option>
      {options.filter(Boolean).map((opt) => (
        <option key={opt} value={opt}>{opt}</option>
      ))}
    </select>
  );
}
