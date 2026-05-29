import { backupFileSchema } from '../validation/schemas';
import { getAllDataForExport, importAllData } from '../../db/repositories';
import type { BackupFile } from '../../types';

const BACKUP_VERSION = '1.0.0';

/**
 * Export all data as a JSON backup file and trigger download.
 */
export async function exportJsonBackup(): Promise<void> {
  const data = await getAllDataForExport();

  const backup: BackupFile = {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    ...data,
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `investment-ledger-backup-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Validate and import a JSON backup file.
 * Returns success/error information.
 */
export async function importJsonBackup(
  file: File
): Promise<{ success: boolean; error?: string; counts?: { transactions: number; dcaPlans: number } }> {
  try {
    const text = await file.text();
    let json: unknown;

    try {
      json = JSON.parse(text);
    } catch {
      return { success: false, error: 'Invalid JSON file' };
    }

    // Validate with Zod
    const result = backupFileSchema.safeParse(json);
    if (!result.success) {
      const firstError = result.error.issues[0];
      return {
        success: false,
        error: `Invalid backup format: ${firstError?.path.join('.')} — ${firstError?.message}`,
      };
    }

    const backup = result.data;

    // Version check
    if (backup.version !== BACKUP_VERSION) {
      // Allow import but warn — for now we accept any version
      console.warn(`Backup version ${backup.version} differs from current ${BACKUP_VERSION}`);
    }

    // Import data
    await importAllData({
      transactions: backup.transactions,
      evidenceFiles: backup.evidenceFiles,
      dcaPlans: backup.dcaPlans,
      appSettings: backup.appSettings,
    });

    return {
      success: true,
      counts: {
        transactions: backup.transactions.length,
        dcaPlans: backup.dcaPlans.length,
      },
    };
  } catch (err) {
    return { success: false, error: 'Failed to read backup file' };
  }
}
