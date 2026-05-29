import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { Transaction, DcaPlan, AppSettings } from '../types';
import { getAppSettings } from '../db/repositories';

/**
 * Live-query hook for all transactions.
 */
export function useTransactions(): Transaction[] {
  const transactions = useLiveQuery(
    () => db.transactions.orderBy('date').reverse().toArray(),
    []
  );
  return transactions ?? [];
}

/**
 * Live-query hook for a single transaction.
 */
export function useTransaction(id: string | undefined): Transaction | undefined {
  const transaction = useLiveQuery(
    () => (id ? db.transactions.get(id) : undefined),
    [id]
  );
  return transaction;
}

/**
 * Live-query hook for all DCA plans.
 */
export function useDcaPlans(): DcaPlan[] {
  const plans = useLiveQuery(
    () => db.dcaPlans.orderBy('createdAt').reverse().toArray(),
    []
  );
  return plans ?? [];
}

/**
 * Live-query hook for app settings.
 */
export function useAppSettings(): AppSettings | undefined {
  const settings = useLiveQuery(() => getAppSettings(), []);
  return settings;
}
