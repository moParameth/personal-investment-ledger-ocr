import { db, DEFAULT_APP_SETTINGS } from './db';
import type { Transaction, EvidenceFile, DcaPlan, AppSettings } from '../types';

// ============================================================
// Transaction Repository
// ============================================================

export async function addTransaction(tx: Transaction): Promise<string> {
  return db.transactions.put(tx);
}

export async function updateTransaction(tx: Transaction): Promise<string> {
  return db.transactions.put({ ...tx, updatedAt: new Date().toISOString() });
}

export async function deleteTransaction(id: string): Promise<void> {
  await db.transactions.delete(id);
}

export async function getTransaction(id: string): Promise<Transaction | undefined> {
  return db.transactions.get(id);
}

export async function getTransactions(): Promise<Transaction[]> {
  return db.transactions.orderBy('date').reverse().toArray();
}

export async function getTransactionsByAsset(assetSymbol: string): Promise<Transaction[]> {
  return db.transactions
    .where('assetSymbol')
    .equals(assetSymbol)
    .sortBy('date');
}

export async function getTransactionsByDcaPlan(dcaPlanId: string): Promise<Transaction[]> {
  return db.transactions
    .where('dcaPlanId')
    .equals(dcaPlanId)
    .sortBy('date');
}

// ============================================================
// Evidence File Repository
// ============================================================

export async function addEvidenceFile(ev: EvidenceFile): Promise<string> {
  return db.evidenceFiles.put(ev);
}

export async function getEvidenceFile(id: string): Promise<EvidenceFile | undefined> {
  return db.evidenceFiles.get(id);
}

export async function getEvidenceFiles(): Promise<EvidenceFile[]> {
  return db.evidenceFiles.orderBy('createdAt').reverse().toArray();
}

export async function deleteEvidenceFile(id: string): Promise<void> {
  await db.evidenceFiles.delete(id);
}

export async function linkEvidenceToTransaction(
  evidenceId: string,
  transactionId: string
): Promise<void> {
  await db.evidenceFiles.update(evidenceId, { linkedTransactionId: transactionId });
}

// ============================================================
// DCA Plan Repository
// ============================================================

export async function addDcaPlan(plan: DcaPlan): Promise<string> {
  return db.dcaPlans.put(plan);
}

export async function updateDcaPlan(plan: DcaPlan): Promise<string> {
  return db.dcaPlans.put({ ...plan, updatedAt: new Date().toISOString() });
}

export async function deleteDcaPlan(id: string): Promise<void> {
  await db.dcaPlans.delete(id);
}

export async function getDcaPlan(id: string): Promise<DcaPlan | undefined> {
  return db.dcaPlans.get(id);
}

export async function getDcaPlans(): Promise<DcaPlan[]> {
  return db.dcaPlans.orderBy('createdAt').reverse().toArray();
}

export async function getActiveDcaPlans(): Promise<DcaPlan[]> {
  return db.dcaPlans.where('isActive').equals(1).toArray();
}

// ============================================================
// App Settings Repository
// ============================================================

export async function getAppSettings(): Promise<AppSettings> {
  const settings = await db.appSettings.get('default');
  return settings ?? DEFAULT_APP_SETTINGS;
}

export async function updateAppSettings(
  updates: Partial<Omit<AppSettings, 'id'>>
): Promise<void> {
  const current = await getAppSettings();
  await db.appSettings.put({
    ...current,
    ...updates,
    id: 'default',
    updatedAt: new Date().toISOString(),
  });
}

// ============================================================
// Bulk Operations (for backup restore)
// ============================================================

export async function clearAllData(): Promise<void> {
  await db.transactions.clear();
  await db.evidenceFiles.clear();
  await db.dcaPlans.clear();
  await db.appSettings.clear();
}

export async function importAllData(data: {
  transactions: Transaction[];
  evidenceFiles: EvidenceFile[];
  dcaPlans: DcaPlan[];
  appSettings: AppSettings;
}): Promise<void> {
  await clearAllData();
  await db.transactions.bulkPut(data.transactions);
  await db.evidenceFiles.bulkPut(data.evidenceFiles);
  await db.dcaPlans.bulkPut(data.dcaPlans);
  await db.appSettings.put(data.appSettings);
}

export async function getAllDataForExport(): Promise<{
  transactions: Transaction[];
  evidenceFiles: EvidenceFile[];
  dcaPlans: DcaPlan[];
  appSettings: AppSettings;
}> {
  const [transactions, evidenceFiles, dcaPlans, appSettings] = await Promise.all([
    db.transactions.toArray(),
    db.evidenceFiles.toArray(),
    db.dcaPlans.toArray(),
    getAppSettings(),
  ]);
  return { transactions, evidenceFiles, dcaPlans, appSettings };
}
