import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Bitcoin, Gem, TrendingUp, Edit3 } from 'lucide-react';
import { PageHeader } from '../common/PageHeader';
import { EmptyState } from '../common/EmptyState';
import { useTransactions, useAppSettings } from '../../hooks/useData';
import { getHoldings } from '../../lib/calculations/portfolio';
import { formatTHB, formatQuantity, getAssetTypeColor } from '../../lib/utils';
import type { ManualPrice } from '../../types';

export function HoldingsPage() {
  const navigate = useNavigate();
  const transactions = useTransactions();
  const settings = useAppSettings();
  const manualPrices = settings?.manualPrices ?? [];

  const holdings = useMemo(() => getHoldings(transactions), [transactions]);

  if (holdings.length === 0) {
    return (
      <div>
        <PageHeader title="Holdings" showBack />
        <EmptyState
          icon={Briefcase}
          title="No holdings"
          description="Your holdings will appear here once you add BUY transactions."
          action={{ label: 'Add Transaction', onClick: () => navigate('/add') }}
        />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <PageHeader title="Holdings" subtitle="Current positions" showBack />

      <div className="mt-2 space-y-3 mb-4">
        {holdings.map((pos) => {
          const mp = manualPrices.find((p: ManualPrice) => p.assetSymbol === pos.assetSymbol);
          const currentValueTHB = mp
            ? pos.quantity * mp.price * mp.fxRateToTHB
            : pos.totalCostTHB;
          const unrealized = currentValueTHB - pos.totalCostTHB;
          const unrealizedPct = pos.totalCostTHB > 0
            ? (unrealized / pos.totalCostTHB) * 100
            : 0;

          return (
            <div key={pos.assetSymbol} className="glass-card p-4">
              {/* Header */}
              <div className="flex items-center justify-between mb-3">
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
                    <p className="text-base font-bold text-text-primary">{pos.assetSymbol}</p>
                    <p className="text-xs text-text-muted">{pos.assetType}</p>
                  </div>
                </div>
                <div className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                  unrealized >= 0 ? 'bg-success-muted text-success' : 'bg-danger-muted text-danger'
                }`}>
                  {unrealized >= 0 ? '+' : ''}{unrealizedPct.toFixed(1)}%
                </div>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 gap-y-2 gap-x-4">
                <DetailRow label="Quantity" value={formatQuantity(pos.quantity, pos.assetType)} />
                <DetailRow label="Avg Cost" value={formatTHB(pos.averageCostTHB)} />
                <DetailRow label="Total Cost" value={formatTHB(pos.totalCostTHB)} />
                <DetailRow
                  label="Current Value"
                  value={formatTHB(currentValueTHB)}
                  highlight
                />
                <DetailRow
                  label="Unrealized"
                  value={`${unrealized >= 0 ? '+' : ''}${formatTHB(unrealized)}`}
                  valueColor={unrealized >= 0 ? 'text-gain' : 'text-loss'}
                />
                <DetailRow
                  label="Realized"
                  value={`${pos.realizedGainTHB >= 0 ? '+' : ''}${formatTHB(pos.realizedGainTHB)}`}
                  valueColor={pos.realizedGainTHB >= 0 ? 'text-gain' : 'text-loss'}
                />
              </div>

              {!mp && (
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-warning-muted px-3 py-2">
                  <Edit3 className="h-3.5 w-3.5 text-warning flex-shrink-0" />
                  <p className="text-xs text-warning">
                    Set current price in Settings to see unrealized gain
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DetailRow({
  label,
  value,
  highlight,
  valueColor,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  valueColor?: string;
}) {
  return (
    <div>
      <p className="text-[10px] text-text-muted uppercase tracking-wider">{label}</p>
      <p className={`text-sm font-medium ${valueColor ?? (highlight ? 'text-accent' : 'text-text-primary')}`}>
        {value}
      </p>
    </div>
  );
}
