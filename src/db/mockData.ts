import { generateId } from '../lib/utils';
import type { Transaction, DcaPlan } from '../types';
import { addTransaction, addDcaPlan, getTransactions } from '../db/repositories';

/**
 * Seed the database with mock data for development.
 * Only seeds if the database is empty.
 */
export async function seedMockData(): Promise<boolean> {
  const existing = await getTransactions();
  if (existing.length > 0) return false;

  const now = new Date().toISOString();

  // Mock Transactions
  const mockTransactions: Transaction[] = [
    // BTC BUY via Binance TH
    {
      id: generateId(),
      date: '2025-01-15',
      platform: 'Binance TH',
      assetType: 'Crypto',
      assetSymbol: 'BTC',
      transactionType: 'BUY',
      quantity: 0.005,
      price: 3200000,
      currency: 'THB',
      fxRateToTHB: 1,
      fee: 25,
      feeCurrency: 'THB',
      grossAmount: 16000,
      netAmount: 16025,
      source: 'MANUAL',
      note: 'Monthly DCA — January',
      createdAt: now,
      updatedAt: now,
    },
    // BTC BUY #2 via Binance TH
    {
      id: generateId(),
      date: '2025-02-15',
      platform: 'Binance TH',
      assetType: 'Crypto',
      assetSymbol: 'BTC',
      transactionType: 'BUY',
      quantity: 0.004,
      price: 3500000,
      currency: 'THB',
      fxRateToTHB: 1,
      fee: 20,
      feeCurrency: 'THB',
      grossAmount: 14000,
      netAmount: 14020,
      source: 'MANUAL',
      note: 'Monthly DCA — February',
      createdAt: now,
      updatedAt: now,
    },
    // BTC SELL via Binance TH
    {
      id: generateId(),
      date: '2025-03-20',
      platform: 'Binance TH',
      assetType: 'Crypto',
      assetSymbol: 'BTC',
      transactionType: 'SELL',
      quantity: 0.002,
      price: 3800000,
      currency: 'THB',
      fxRateToTHB: 1,
      fee: 15,
      feeCurrency: 'THB',
      grossAmount: 7600,
      netAmount: 7585,
      source: 'MANUAL',
      note: 'Partial sell — profit taking',
      createdAt: now,
      updatedAt: now,
    },
    // ETF BUY via Webull in USD
    {
      id: generateId(),
      date: '2025-02-01',
      platform: 'Webull',
      assetType: 'ETF',
      assetSymbol: 'VOO',
      transactionType: 'BUY',
      quantity: 2,
      price: 480,
      currency: 'USD',
      fxRateToTHB: 35.5,
      fee: 0,
      feeCurrency: 'USD',
      grossAmount: 960,
      netAmount: 960,
      source: 'MANUAL',
      note: 'S&P 500 ETF — February',
      createdAt: now,
      updatedAt: now,
    },
    // Gold BUY via GoldNow
    {
      id: generateId(),
      date: '2025-01-05',
      platform: 'GoldNow',
      assetType: 'Gold',
      assetSymbol: 'GOLD',
      transactionType: 'BUY',
      quantity: 1,
      price: 38500,
      currency: 'THB',
      fxRateToTHB: 1,
      fee: 50,
      feeCurrency: 'THB',
      grossAmount: 38500,
      netAmount: 38550,
      source: 'MANUAL',
      note: 'Gold bar 1 unit — January',
      createdAt: now,
      updatedAt: now,
    },
    // Gold BUY #2
    {
      id: generateId(),
      date: '2025-01-20',
      platform: 'GoldNow',
      assetType: 'Gold',
      assetSymbol: 'GOLD',
      transactionType: 'BUY',
      quantity: 1,
      price: 39200,
      currency: 'THB',
      fxRateToTHB: 1,
      fee: 50,
      feeCurrency: 'THB',
      grossAmount: 39200,
      netAmount: 39250,
      source: 'MANUAL',
      note: 'Gold bar 1 unit — January DCA #2',
      createdAt: now,
      updatedAt: now,
    },
  ];

  // Mock DCA Plans
  const btcPlanId = generateId();
  const goldPlanId = generateId();

  const mockDcaPlans: DcaPlan[] = [
    {
      id: btcPlanId,
      name: 'Monthly BTC',
      platform: 'Binance TH',
      assetType: 'Crypto',
      assetSymbol: 'BTC',
      amountPerRound: 15000,
      currency: 'THB',
      frequency: 'MONTHLY',
      dayOfMonth1: 15,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: goldPlanId,
      name: 'Twice-Monthly Gold',
      platform: 'GoldNow',
      assetType: 'Gold',
      assetSymbol: 'GOLD',
      amountPerRound: 39000,
      currency: 'THB',
      frequency: 'TWICE_MONTHLY',
      dayOfMonth1: 5,
      dayOfMonth2: 20,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  // Link DCA plan IDs to relevant transactions
  mockTransactions[0].dcaPlanId = btcPlanId;
  mockTransactions[1].dcaPlanId = btcPlanId;
  mockTransactions[4].dcaPlanId = goldPlanId;
  mockTransactions[5].dcaPlanId = goldPlanId;

  // Save to database
  for (const tx of mockTransactions) {
    await addTransaction(tx);
  }
  for (const plan of mockDcaPlans) {
    await addDcaPlan(plan);
  }

  return true;
}
