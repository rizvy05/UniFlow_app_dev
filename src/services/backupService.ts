import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';

import { storageService } from './storageService';
import type { StoredData } from './storageService';

/**
 * Backup Service
 *
 * Exports/imports the complete local dataset as versioned JSON.
 */
export class BackupService {
  async exportToJson(): Promise<string> {
    return storageService.exportData();
  }

  async shareExport(): Promise<boolean> {
    const json = await this.exportToJson();
    const fileName = `uniflow-backup-${new Date().toISOString().split('T')[0]}.json`;
    const file = new File(Paths.cache, fileName);
    if (!file.exists) file.create();
    await file.write(json);

    if (!(await Sharing.isAvailableAsync())) return false;
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Export UniFlow Backup',
      UTI: 'public.json',
    });
    return true;
  }

  async importFromJson(jsonString: string): Promise<StoredData> {
    return storageService.importData(jsonString);
  }

  async importFromFileUri(uri: string): Promise<StoredData> {
    const file = new File(uri);
    return this.importFromJson(await file.text());
  }

  async resetAllData(): Promise<void> {
    await storageService.resetAll();
  }
}

export const backupService = new BackupService();
