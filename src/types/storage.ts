export type StorageKey = `lifeos:${string}`;

export interface StorageMeta {
  schemaVersion: number;
  updatedAt: string;
  lastExportAt?: string | null;
}

export interface CorruptedEntry {
  key: StorageKey;
  rawValue: string;
  error: string;
  detectedAt: string;
}

export interface KeyUsageEntry {
  key: StorageKey;
  label: string;
  bytes: number;
}

export interface StorageUsageReport {
  usedBytes: number;
  quotaBytes: number;
  percentUsed: number;
  keys: KeyUsageEntry[];
}

export type ImportMode = 'replace' | 'merge';

export interface ExportedAsset {
  id: string;
  docId: string;
  mimeType: string;
  width: number;
  height: number;
  sizeBytes: number;
  createdAt: string;
  dataBase64: string;
}

export interface BackupPayload {
  app: 'LifeOS Local Edition';
  schemaVersion: number;
  exportedAt: string;
  data: Record<string, unknown>;
  assets?: ExportedAsset[];
}

export interface ImportCollectionSummary {
  key: StorageKey;
  label: string;
  kind: 'collection' | 'settings' | 'meta';
  incomingCount: number;
  existingCount: number;
  valid: boolean;
  error?: string;
}

export interface ImportPreview {
  schemaVersion: number;
  exportedAt: string;
  summaries: ImportCollectionSummary[];
  validData: Record<string, unknown>;
  validAssets: ExportedAsset[];
  existingAssetsCount: number;
  warnings: string[];
}
