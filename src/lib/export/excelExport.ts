import * as XLSX from 'xlsx';
import type { Transaction, Position, DcaPlan } from '../../types';
import { getHoldings, getRealizedGainRows } from '../calculations/portfolio';

/**
 * Export all data as an Excel workbook with multiple sheets.
 */
export function exportExcel(
  transactions: Transaction[],
  dcaPlans: DcaPlan[]
): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Transactions
  const txData = transactions.map((tx) => ({
    Date: tx.date,
    Platform: tx.platform,
    'Asset Type': tx.assetType,
    Symbol: tx.assetSymbol,
    Type: tx.transactionType,
    Quantity: tx.quantity,
    Price: tx.price,
    Currency: tx.currency,
    'FX Rate': tx.fxRateToTHB,
    Fee: tx.fee,
    'Fee Currency': tx.feeCurrency,
    'Gross Amount': tx.grossAmount,
    'Net Amount': tx.netAmount,
    Source: tx.source,
    Note: tx.note ?? '',
    'Created At': tx.createdAt,
  }));
  const txSheet = XLSX.utils.json_to_sheet(txData);
  XLSX.utils.book_append_sheet(wb, txSheet, 'Transactions');

  // Sheet 2: Holdings
  const holdings = getHoldings(transactions);
  const holdingsData = holdings.map((h) => ({
    Symbol: h.assetSymbol,
    'Asset Type': h.assetType,
    Quantity: h.quantity,
    'Total Cost (THB)': h.totalCostTHB,
    'Average Cost (THB)': h.averageCostTHB,
    'Realized Gain (THB)': h.realizedGainTHB,
    'Last Updated': h.lastUpdated,
  }));
  const holdingsSheet = XLSX.utils.json_to_sheet(holdingsData);
  XLSX.utils.book_append_sheet(wb, holdingsSheet, 'Holdings');

  // Sheet 3: Realized Gain
  const gainRows = getRealizedGainRows(transactions);
  const gainData = gainRows.map((r) => ({
    Date: r.date,
    Platform: r.platform,
    Symbol: r.assetSymbol,
    'Qty Sold': r.quantitySold,
    'Sell Proceeds (THB)': r.sellProceedsTHB,
    'Cost Basis (THB)': r.costBasisTHB,
    'Fee (THB)': r.feeTHB,
    'Realized Gain (THB)': r.realizedGainTHB,
    'Gain %': r.gainPercentage,
  }));
  const gainSheet = XLSX.utils.json_to_sheet(gainData);
  XLSX.utils.book_append_sheet(wb, gainSheet, 'Realized Gain');

  // Sheet 4: DCA Plans
  const dcaData = dcaPlans.map((p) => ({
    Name: p.name,
    Platform: p.platform,
    'Asset Type': p.assetType,
    Symbol: p.assetSymbol,
    'Amount/Round': p.amountPerRound,
    Currency: p.currency,
    Frequency: p.frequency,
    'Day 1': p.dayOfMonth1,
    'Day 2': p.dayOfMonth2 ?? '',
    Active: p.isActive ? 'Yes' : 'No',
  }));
  const dcaSheet = XLSX.utils.json_to_sheet(dcaData);
  XLSX.utils.book_append_sheet(wb, dcaSheet, 'DCA Plans');

  // Sheet 5: Metadata
  const metaSheet = XLSX.utils.json_to_sheet([{
    'Export Date': new Date().toISOString(),
    'App Name': 'Personal Investment Ledger',
    'Total Transactions': transactions.length,
    'Total Holdings': holdings.length,
    'Total DCA Plans': dcaPlans.length,
  }]);
  XLSX.utils.book_append_sheet(wb, metaSheet, 'Metadata');

  // Download
  const fileName = `investment-ledger-${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, fileName);
}
