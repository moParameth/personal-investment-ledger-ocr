import React, { useMemo, useState } from 'react';
import { TrendingUp, TrendingDown, BarChart3 } from 'lucide-react';
import { PageHeader } from '../common/PageHeader';
import { EmptyState } from '../common/EmptyState';
import { useTransactions } from '../../hooks/useData';
import { getRealizedGainRows } from '../../lib/calculations/portfolio';
import { formatTHB, formatDate, formatQuantity } from '../../lib/utils';

export function RealizedGainPage() {
  const transactions = useTransactions();
  const [filterYear, setFilterYear] = useState('');
  const [filterAsset, setFilterAsset] = useState('');

  const gainRows = useMemo(() => getRealizedGainRows(transactions), [transactions]);

  const years = useMemo(() => {
    const yrs = [...new Set(gainRows.map((r) => r.date.substring(0, 4)))].sort().reverse();
    return ['', ...yrs];
  }, [gainRows]);

  const assets = useMemo(() => {
    const syms = [...new Set(gainRows.map((r) => r.assetSymbol))].sort();
    return ['', ...syms];
  }, [gainRows]);

  const filtered = useMemo(() => {
    return gainRows.filter((row) => {
      if (filterYear && !row.date.startsWith(filterYear)) return false;
      if (filterAsset && row.assetSymbol !== filterAsset) return false;
      return true;
    });
  }, [gainRows, filterYear, filterAsset]);

  const totalGain = useMemo(
    () => filtered.reduce((sum, r) => sum + r.realizedGainTHB, 0),
    [filtered]
  );

  if (gainRows.length === 0) {
    return (
      <div>
        <PageHeader title="Realized Gain" />
        <EmptyState
          icon={BarChart3}
          title="No realized gains yet"
          description="Realized gains will appear here when you record SELL transactions."
        />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <PageHeader title="Realized Gain" subtitle={`${filtered.length} sell transactions`} />

      {/* Total Summary */}
      <div className={`glass-card p-4 mt-2 ${totalGain >= 0 ? 'stat-gradient-green' : 'stat-gradient-red'}`}>
        <p className="text-xs text-text-muted uppercase tracking-wider">
          Total Realized {filterYear || 'All Time'}
        </p>
        <p className={`text-2xl font-bold mt-1 ${totalGain >= 0 ? 'text-gain' : 'text-loss'}`}>
          {totalGain >= 0 ? '+' : ''}{formatTHB(totalGain)}
        </p>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mt-3">
        <select
          value={filterYear}
          onChange={(e) => setFilterYear(e.target.value)}
          className={`appearance-none rounded-lg px-2.5 py-1.5 text-xs font-medium border focus:outline-none ${
            filterYear ? 'bg-accent-muted border-accent text-accent' : 'bg-bg-card border-border text-text-muted'
          }`}
        >
          <option value="">All Years</option>
          {years.filter(Boolean).map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        <select
          value={filterAsset}
          onChange={(e) => setFilterAsset(e.target.value)}
          className={`appearance-none rounded-lg px-2.5 py-1.5 text-xs font-medium border focus:outline-none ${
            filterAsset ? 'bg-accent-muted border-accent text-accent' : 'bg-bg-card border-border text-text-muted'
          }`}
        >
          <option value="">All Assets</option>
          {assets.filter(Boolean).map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      </div>

      {/* Gain Rows */}
      <div className="mt-3 space-y-2 mb-4">
        {filtered.map((row) => (
          <div key={row.transactionId} className="glass-card p-4">
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                  row.realizedGainTHB >= 0 ? 'bg-success-muted' : 'bg-danger-muted'
                }`}>
                  {row.realizedGainTHB >= 0 ? (
                    <TrendingUp className="h-4 w-4 text-success" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-danger" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-text-primary">SELL {row.assetSymbol}</p>
                  <p className="text-xs text-text-muted">{formatDate(row.date)} · {row.platform}</p>
                </div>
              </div>
              <div className="text-right">
                <p className={`text-sm font-bold ${row.realizedGainTHB >= 0 ? 'text-gain' : 'text-loss'}`}>
                  {row.realizedGainTHB >= 0 ? '+' : ''}{formatTHB(row.realizedGainTHB)}
                </p>
                <p className={`text-xs font-medium ${row.gainPercentage >= 0 ? 'text-gain' : 'text-loss'}`}>
                  {row.gainPercentage >= 0 ? '+' : ''}{row.gainPercentage.toFixed(1)}%
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-border pt-2">
              <div>
                <p className="text-[10px] text-text-muted uppercase">Qty Sold</p>
                <p className="text-xs font-medium text-text-primary">
                  {formatQuantity(row.quantitySold, row.assetType)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-text-muted uppercase">Cost Basis</p>
                <p className="text-xs font-medium text-text-primary">{formatTHB(row.costBasisTHB)}</p>
              </div>
              <div>
                <p className="text-[10px] text-text-muted uppercase">Proceeds</p>
                <p className="text-xs font-medium text-text-primary">{formatTHB(row.sellProceedsTHB)}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
