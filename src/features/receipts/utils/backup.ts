import { File, Paths } from 'expo-file-system';
import { Platform, Share } from 'react-native';

import type { Receipt } from '@/features/receipts/types/receipt';
import { shareFile } from '@/features/receipts/utils/documents';

interface BackupInput {
  receipts: Receipt[];
  defaultReturnDays: number;
  defaultWarrantyMonths: number;
}

/** Write every receipt and setting to a dated JSON file and open the share sheet for it. */
export async function exportBackup({ receipts, defaultReturnDays, defaultWarrantyMonths }: BackupInput): Promise<number> {
  const now = new Date();
  const backup = {
    app: 'ProofVault',
    format: 'proofvault-backup',
    version: 1,
    exportedAt: now.toISOString(),
    settings: { defaultReturnDays, defaultWarrantyMonths },
    count: receipts.length,
    // Reminder ids only mean something on this phone.
    receipts: receipts.map(({ returnNotificationId: _r, warrantyNotificationId: _w, ...r }) => r),
  };
  const json = JSON.stringify(backup, null, 2);

  if (Platform.OS === 'web') {
    await Share.share({ message: json });
    return receipts.length;
  }

  const file = new File(Paths.cache, `ProofVault-backup-${now.toISOString().slice(0, 10)}.json`);
  if (file.exists) file.delete();
  file.create();
  file.write(json);
  await shareFile(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'ProofVault backup' });
  return receipts.length;
}
