import Dexie, { type Table } from 'dexie';
import type { Transaction, EvidenceFile, DcaPlan, AppSettings } from '../types';

// ============================================================
// Dexie Database Definition
// ============================================================

export class InvestmentLedgerDB extends Dexie {
  transactions!: Table<Transaction, string>;
  evidenceFiles!: Table<EvidenceFile, string>;
  dcaPlans!: Table<DcaPlan, string>;
  appSettings!: Table<AppSettings, string>;

  constructor() {
    super('InvestmentLedgerDB');

    this.version(1).stores({
      transactions: 'id, date, platform, assetType, assetSymbol, transactionType, dcaPlanId, createdAt',
      evidenceFiles: 'id, linkedTransactionId, createdAt',
      dcaPlans: 'id, isActive, createdAt',
      appSettings: 'id',
    });
  }
}

export const db = new InvestmentLedgerDB();

// ============================================================
// Default App Settings
// ============================================================

export const DEFAULT_APP_SETTINGS: AppSettings = {
  id: 'default',
  keepEvidenceImage: true,
  manualPrices: [],
  theme: 'system',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

// Initialize default settings if not present
export async function initializeAppSettings(): Promise<void> {
  const existing = await db.appSettings.get('default');
  if (!existing) {
    await db.appSettings.put(DEFAULT_APP_SETTINGS);
  }
}
