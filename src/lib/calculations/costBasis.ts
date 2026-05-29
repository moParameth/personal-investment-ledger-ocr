import type { Transaction, Position } from '../../types';

// ============================================================
// Cost Basis Calculations — Average Cost Method
// ============================================================

/**
 * Calculate the THB cost of a BUY transaction, including fees.
 */
export function calculateBuyCostTHB(tx: Transaction): number {
  const grossTHB = tx.grossAmount * tx.fxRateToTHB;
  const feeTHB = tx.feeCurrency === 'THB' ? tx.fee : tx.fee * tx.fxRateToTHB;
  return grossTHB + feeTHB;
}

/**
 * Calculate THB sell proceeds after deducting fees.
 */
export function calculateSellProceedsTHB(tx: Transaction): number {
  const grossTHB = tx.grossAmount * tx.fxRateToTHB;
  const feeTHB = tx.feeCurrency === 'THB' ? tx.fee : tx.fee * tx.fxRateToTHB;
  return grossTHB - feeTHB;
}

/**
 * Calculate fee in THB.
 */
export function calculateFeeTHB(tx: Transaction): number {
  return tx.feeCurrency === 'THB' ? tx.fee : tx.fee * tx.fxRateToTHB;
}

/**
 * Calculate realized gain for a SELL transaction given the current position.
 */
export function calculateRealizedGainForSell(
  tx: Transaction,
  currentPosition: Position
): {
  costBasisTHB: number;
  sellProceedsTHB: number;
  feeTHB: number;
  realizedGainTHB: number;
  gainPercentage: number;
} {
  if (tx.transactionType !== 'SELL') {
    throw new Error('Transaction must be a SELL');
  }

  const costBasisTHB = tx.quantity * currentPosition.averageCostTHB;
  const sellProceedsTHB = calculateSellProceedsTHB(tx);
  const feeTHB = calculateFeeTHB(tx);
  const realizedGainTHB = sellProceedsTHB - costBasisTHB;
  const gainPercentage = costBasisTHB > 0 ? (realizedGainTHB / costBasisTHB) * 100 : 0;

  return { costBasisTHB, sellProceedsTHB, feeTHB, realizedGainTHB, gainPercentage };
}

/**
 * Validate that a SELL quantity does not exceed current holding.
 */
export function validateSellQuantity(
  sellQuantity: number,
  currentPosition: Position
): { valid: boolean; error?: string } {
  if (sellQuantity <= 0) {
    return { valid: false, error: 'Sell quantity must be positive' };
  }
  // Allow tiny floating point tolerance
  if (sellQuantity > currentPosition.quantity + 1e-10) {
    return {
      valid: false,
      error: `Cannot sell ${sellQuantity} — only ${currentPosition.quantity} available`,
    };
  }
  return { valid: true };
}

/**
 * Calculate all positions from a chronologically-sorted list of transactions.
 * Uses Average Cost method.
 * 
 * Returns positions map AND a list of realized gain entries for SELL transactions.
 */
export function calculatePositions(transactions: Transaction[]): {
  positions: Map<string, Position>;
  realizedGains: Array<{
    transactionId: string;
    date: string;
    platform: string;
    assetSymbol: string;
    assetType: string;
    quantitySold: number;
    sellProceedsTHB: number;
    costBasisTHB: number;
    feeTHB: number;
    realizedGainTHB: number;
    gainPercentage: number;
  }>;
} {
  const positions = new Map<string, Position>();
  const realizedGains: Array<{
    transactionId: string;
    date: string;
    platform: string;
    assetSymbol: string;
    assetType: string;
    quantitySold: number;
    sellProceedsTHB: number;
    costBasisTHB: number;
    feeTHB: number;
    realizedGainTHB: number;
    gainPercentage: number;
  }> = [];

  // Sort by date ascending for chronological processing
  const sorted = [...transactions]
    .filter((t) => t.transactionType === 'BUY' || t.transactionType === 'SELL')
    .sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);
      if (dateCompare !== 0) return dateCompare;
      // BUYs before SELLs on same date
      if (a.transactionType === 'BUY' && b.transactionType === 'SELL') return -1;
      if (a.transactionType === 'SELL' && b.transactionType === 'BUY') return 1;
      return a.createdAt.localeCompare(b.createdAt);
    });

  for (const tx of sorted) {
    const key = tx.assetSymbol;
    const existing = positions.get(key) ?? {
      assetSymbol: tx.assetSymbol,
      assetType: tx.assetType,
      quantity: 0,
      totalCostTHB: 0,
      averageCostTHB: 0,
      realizedGainTHB: 0,
      lastUpdated: tx.date,
    };

    if (tx.transactionType === 'BUY') {
      const buyCostTHB = calculateBuyCostTHB(tx);
      existing.quantity += tx.quantity;
      existing.totalCostTHB += buyCostTHB;
      existing.averageCostTHB =
        existing.quantity > 0 ? existing.totalCostTHB / existing.quantity : 0;
    } else if (tx.transactionType === 'SELL') {
      const costBasisTHB = tx.quantity * existing.averageCostTHB;
      const sellProceedsTHB = calculateSellProceedsTHB(tx);
      const feeTHB = calculateFeeTHB(tx);
      const realizedGainTHB = sellProceedsTHB - costBasisTHB;
      const gainPercentage = costBasisTHB > 0 ? (realizedGainTHB / costBasisTHB) * 100 : 0;

      existing.quantity -= tx.quantity;
      existing.totalCostTHB -= costBasisTHB;
      existing.realizedGainTHB += realizedGainTHB;

      // Handle floating point near-zero
      if (Math.abs(existing.quantity) < 1e-10) {
        existing.quantity = 0;
        existing.totalCostTHB = 0;
        existing.averageCostTHB = 0;
      } else {
        existing.averageCostTHB =
          existing.quantity > 0 ? existing.totalCostTHB / existing.quantity : 0;
      }

      realizedGains.push({
        transactionId: tx.id,
        date: tx.date,
        platform: tx.platform,
        assetSymbol: tx.assetSymbol,
        assetType: tx.assetType,
        quantitySold: tx.quantity,
        sellProceedsTHB,
        costBasisTHB,
        feeTHB,
        realizedGainTHB,
        gainPercentage,
      });
    }

    existing.lastUpdated = tx.date;
    positions.set(key, existing);
  }

  return { positions, realizedGains };
}
