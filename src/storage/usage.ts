import type { KeyUsageEntry, StorageUsageReport } from '../types/storage';
import { getKeyLabel, STORAGE_QUOTA_BYTES } from './keys';
import { storageClient, type StorageClient } from './storageClient';

/**
 * Estimates UTF-16 byte footprint in localStorage (2 bytes per UTF-16 code unit).
 */
export function getStorageUsage(client: StorageClient = storageClient): StorageUsageReport {
  const keys = client.listKeys();
  const entries: KeyUsageEntry[] = [];
  let usedBytes = 0;

  for (const key of keys) {
    const raw = client.getRaw(key) ?? '';
    const bytes = (key.length + raw.length) * 2;
    usedBytes += bytes;
    entries.push({
      key,
      label: getKeyLabel(key),
      bytes,
    });
  }

  entries.sort((a, b) => b.bytes - a.bytes);

  const percentUsed = Math.min(100, (usedBytes / STORAGE_QUOTA_BYTES) * 100);

  return {
    usedBytes,
    quotaBytes: STORAGE_QUOTA_BYTES,
    percentUsed,
    keys: entries,
  };
}
