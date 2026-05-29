import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Plus,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Bitcoin,
  Gem,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { PageHeader } from '../common/PageHeader';
import { StatCard } from '../common/StatCard';
import { EmptyState } from '../common/EmptyState';
import { useTransactions, useAppSettings, useDcaPlans } from '../../hooks/useData';
import { calculateDashboardSummary } from '../../lib/calculations/portfolio';
import { formatTHB, formatDate, formatQuantity, getAssetTypeColor } from '../../lib/utils';
import { getCurrentYearMonth } from '../../lib/utils';

export function DashboardPage() {
  const navigate = useNavigate();
  const transactions = useTransactions();
  const settings = useAppSettings();
  const dcaPlans = useDcaPlans();
  const manualPrices = settings?.manualPrices ?? [];

  const summary = useMemo(
    () => calculateDashboardSummary(transactions, manualPrices),
    [transactions, manualPrices]
  );

  const recentTransactions = useMemo(
    () => transactions.slice(0, 5),
    [transactions]
  );

  const { year, month } = getCurrentYearMonth();

  // DCA status for current month
  const dcaStatus = useMemo(() => {
    return dcaPlans
      .filter((p) => p.isActive)
      .map((plan) => {
        const monthTxs = transactions.filter(
          (tx) =>
            tx.dcaPlanId === plan.id &&
            tx.date.startsWith(`${year}-${String(month).padStart(2, '0')}`)
        );
        const expectedRounds = plan.frequency === 'TWICE_MONTHLY' ? 2 : 1;
        return {
          plan,
          completed: monthTxs.length,
          expected: expectedRounds,
          totalInvested: monthTxs.reduce((s, tx) => s + tx.netAmount * tx.fxRateToTHB, 0),
        };
      });
  }, [dcaPlans, transactions, year, month]);

  if (transactions.length === 0) {
    return (
      <div>
        <PageHeader title="Dashboard" />
        <EmptyState
          icon={Wallet}
          title="No transactions yet"
          description="Start by adding your first investment transaction to see your portfolio summary."
          action={{ label: 'Add Transaction', onClick: () => navigate('/add') }}
        />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <PageHeader title="Dashboard" subtitle="Portfolio Overview" />

      {/* Stat Cards Grid */}
      <div className="grid grid-cols-2 gap-3 mt-2">
        <StatCard
          label="Total Cost"
          value={formatTHB(summary.totalCostTHB)}
          icon={Wallet}
          gradient="purple"
        />
        <StatCard
          label="Est. Value"
          value={formatTHB(summary.estimatedValueTHB)}
          icon={BarChart3}
          gradient="amber"
          subValue={manualPrices.length === 0 ? 'Set prices →' : undefined}
          subValueColor="muted"
        />
        <StatCard
          label="Unrealized"
          value={formatTHB(summary.unrealizedGainTHB)}
          icon={summary.unrealizedGainTHB >= 0 ? TrendingUp : TrendingDown}
          gradient={summary.unrealizedGainTHB >= 0 ? 'green' : 'red'}
          subValue={
            summary.totalCostTHB > 0
              ? `${summary.unrealizedGainTHB >= 0 ? '+' : ''}${((summary.unrealizedGainTHB / summary.totalCostTHB) * 100).toFixed(1)}%`
              : undefined
          }
          subValueColor={summary.unrealizedGainTHB >= 0 ? 'gain' : 'loss'}
        />
        <StatCard
          label="Realized"
          value={formatTHB(summary.realizedGainTHB)}
          icon={summary.realizedGainTHB >= 0 ? TrendingUp : TrendingDown}
          gradient={summary.realizedGainTHB >= 0 ? 'green' : 'red'}
          subValueColor={summary.realizedGainTHB >= 0 ? 'gain' : 'loss'}
        />
      </div>

      {/* Allocation Chart */}
      {summary.allocationByType.length > 0 && (
        <div className="glass-card p-4 mt-4">
          <h2 className="text-sm font-semibold text-text-secondary mb-3">Allocation</h2>
          <div className="flex items-center gap-4">
            <div className="w-24 h-24 flex-shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={summary.allocationByType}
                    dataKey="valueTHB"
                    nameKey="assetType"
                    cx="50%"
                    cy="50%"
                    innerRadius={25}
                    outerRadius={42}
                    strokeWidth={0}
                  >
                    {summary.allocationByType.map((entry, i) => (
                      <Cell key={i} fill={getAssetTypeColor(entry.assetType)} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-2">
              {summary.allocationByType.map((entry) => (
                <div key={entry.assetType} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: getAssetTypeColor(entry.assetType) }}
                    />
                    <span className="text-xs text-text-secondary">{entry.assetType}</span>
                  </div>
                  <span className="text-xs font-medium text-text-primary">
                    {entry.percentage.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Asset Cards */}
      {summary.positions.length > 0 && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-text-secondary">Holdings</h2>
            <button
              onClick={() => navigate('/holdings')}
              className="flex items-center gap-1 text-xs text-accent font-medium"
            >
              View all <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-2">
            {summary.positions.map((pos) => {
              const mp = manualPrices.find((p) => p.assetSymbol === pos.assetSymbol);
              const currentValueTHB = mp
                ? pos.quantity * mp.price * mp.fxRateToTHB
                : pos.totalCostTHB;
              const unrealized = currentValueTHB - pos.totalCostTHB;
              return (
                <button
                  key={pos.assetSymbol}
                  onClick={() => navigate('/holdings')}
                  className="glass-card glass-card-hover w-full p-4 text-left"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-10 w-10 items-center justify-center rounded-xl"
                        style={{ backgroundColor: getAssetTypeColor(pos.assetType) + '20' }}
                      >
                        {pos.assetType === 'Crypto' ? (
                          <Bitcoin className="h-5 w-5" style={{ color: getAssetTypeColor(pos.assetType) }} />
                        ) : pos.assetType === 'Gold' ? (
                          <Gem className="h-5 w-5" style={{ color: getAssetTypeColor(pos.assetType) }} />
                        ) : (
                          <TrendingUp className="h-5 w-5" style={{ color: getAssetTypeColor(pos.assetType) }} />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-text-primary">{pos.assetSymbol}</p>
                        <p className="text-xs text-text-muted">
                          {formatQuantity(pos.quantity, pos.assetType)} units
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-text-primary">
                        {formatTHB(currentValueTHB)}
                      </p>
                      <p className={`text-xs font-medium ${unrealized >= 0 ? 'text-gain' : 'text-loss'}`}>
                        {unrealized >= 0 ? '+' : ''}{formatTHB(unrealized)}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* DCA Status */}
      {dcaStatus.length > 0 && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-text-secondary">DCA This Month</h2>
            <button
              onClick={() => navigate('/dca')}
              className="flex items-center gap-1 text-xs text-accent font-medium"
            >
              Plans <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-2">
            {dcaStatus.map(({ plan, completed, expected }) => (
              <div key={plan.id} className="glass-card p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-text-primary">{plan.name}</p>
                    <p className="text-xs text-text-muted">{plan.assetSymbol} · {plan.platform}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      {Array.from({ length: expected }).map((_, i) => (
                        <div
                          key={i}
                          className={`h-2.5 w-2.5 rounded-full ${
                            i < completed ? 'bg-success' : 'bg-border'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-text-muted">
                      {completed}/{expected}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Transactions */}
      <div className="mt-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-text-secondary">Recent Transactions</h2>
          <button
            onClick={() => navigate('/ledger')}
            className="flex items-center gap-1 text-xs text-accent font-medium"
          >
            View all <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="space-y-2">
          {recentTransactions.map((tx) => (
            <div key={tx.id} className="glass-card p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                    tx.transactionType === 'BUY' ? 'bg-success-muted' : 'bg-danger-muted'
                  }`}>
                    {tx.transactionType === 'BUY' ? (
                      <ArrowDownRight className="h-4 w-4 text-success" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4 text-danger" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-text-primary">
                      {tx.transactionType} {tx.assetSymbol}
                    </p>
                    <p className="text-xs text-text-muted">
                      {formatDate(tx.date)} · {tx.platform}
                    </p>
                  </div>
                </div>
                <p className="text-sm font-semibold text-text-primary">
                  {formatTHB(tx.netAmount * tx.fxRateToTHB)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
