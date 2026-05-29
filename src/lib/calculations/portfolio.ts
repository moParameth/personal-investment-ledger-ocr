import type { Transaction, Position, ManualPrice, DashboardSummary, RealizedGainRow } from '../../types';
import { calculatePositions } from './costBasis';

// ============================================================
// Portfolio Calculations
// ============================================================

/**
 * Get all holdings (positions with quantity > 0).
 */
export function getHoldings(transactions: Transaction[]): Position[] {
  const { positions } = calculatePositions(transactions);
  return Array.from(positions.values()).filter((p) => p.quantity > 0);
}

/**
 * Get all positions including zero-quantity ones.
 */
export function getAllPositions(transactions: Transaction[]): Position[] {
  const { positions } = calculatePositions(transactions);
  return Array.from(positions.values());
}

/**
 * Get realized gain rows for all SELL transactions.
 */
export function getRealizedGainRows(transactions: Transaction[]): RealizedGainRow[] {
  const { realizedGains } = calculatePositions(transactions);
  return realizedGains.map((rg) => ({
    transactionId: rg.transactionId,
    date: rg.date,
    platform: rg.platform,
    assetSymbol: rg.assetSymbol,
    assetType: rg.assetType,
    quantitySold: rg.quantitySold,
    sellProceedsTHB: rg.sellProceedsTHB,
    costBasisTHB: rg.costBasisTHB,
    feeTHB: rg.feeTHB,
    realizedGainTHB: rg.realizedGainTHB,
    gainPercentage: rg.gainPercentage,
  }));
}

/**
 * Calculate estimated value of a position using manual prices.
 */
function getEstimatedValueTHB(position: Position, manualPrices: ManualPrice[]): number {
  const priceEntry = manualPrices.find((p) => p.assetSymbol === position.assetSymbol);
  if (!priceEntry) return position.totalCostTHB; // fallback to cost basis
  return position.quantity * priceEntry.price * priceEntry.fxRateToTHB;
}

/**
 * Calculate the full dashboard summary.
 */
export function calculateDashboardSummary(
  transactions: Transaction[],
  manualPrices: ManualPrice[]
): DashboardSummary {
  const holdings = getHoldings(transactions);
  const allPositions = getAllPositions(transactions);

  let totalCostTHB = 0;
  let estimatedValueTHB = 0;
  let totalRealizedGainTHB = 0;

  for (const pos of allPositions) {
    totalRealizedGainTHB += pos.realizedGainTHB;
  }

  const allocationByType: Map<string, number> = new Map();

  for (const pos of holdings) {
    totalCostTHB += pos.totalCostTHB;
    const estValue = getEstimatedValueTHB(pos, manualPrices);
    estimatedValueTHB += estValue;

    const existing = allocationByType.get(pos.assetType) ?? 0;
    allocationByType.set(pos.assetType, existing + estValue);
  }

  const unrealizedGainTHB = estimatedValueTHB - totalCostTHB;

  const allocationArray = Array.from(allocationByType.entries()).map(([assetType, valueTHB]) => ({
    assetType,
    valueTHB,
    percentage: estimatedValueTHB > 0 ? (valueTHB / estimatedValueTHB) * 100 : 0,
  }));

  return {
    totalCostTHB,
    estimatedValueTHB,
    unrealizedGainTHB,
    realizedGainTHB: totalRealizedGainTHB,
    positions: holdings,
    allocationByType: allocationArray,
  };
}
