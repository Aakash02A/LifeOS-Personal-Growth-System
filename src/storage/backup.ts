import type {
  BackupPayload,
  ImportCollectionSummary,
  ImportMode,
  ImportPreview,
  StorageKey,
} from '../types/storage';
import { getIsoTimestamp, getLocalDateString } from '../utils/date';
import { CURRENT_SCHEMA_VERSION, getKeyLabel, STORAGE_KEYS, STORAGE_PREFIX } from './keys';
import { runMigrations } from './migrations';
import {
  backupPayloadSchema,
  collectionArraySchema,
  createDefaultMeta,
  getSchemaForKey,
  metaSchema,
} from './schemas';
import { storageClient, type StorageClient } from './storageClient';

interface RecordLike {
  id: string;
  updatedAt: string;
  [key: string]: unknown;
}

export function createBackupPayload(client: StorageClient = storageClient): BackupPayload {
  const keys = client.listKeys();
  const data: Record<string, unknown> = {};

  for (const key of keys) {
    const descriptor = getSchemaForKey(key);
    if (descriptor) {
      const result = client.readResult(key, descriptor.schema, descriptor.fallback());
      if (!result.corrupted) {
        data[key] = result.data;
      }
    } else {
      const raw = client.getRaw(key);
      if (raw !== null) {
        try {
          data[key] = JSON.parse(raw);
        } catch {
          // Skip unparseable unknown keys during export
        }
      }
    }
  }

  const meta = client.get(STORAGE_KEYS.META, metaSchema, createDefaultMeta());

  return {
    app: 'LifeOS Local Edition',
    schemaVersion: meta.schemaVersion,
    exportedAt: getIsoTimestamp(),
    data,
  };
}

export function exportAll(client: StorageClient = storageClient): BackupPayload {
  const payload = createBackupPayload(client);
  const json = JSON.stringify(payload, null, 2);
  const filename = `lifeos-backup-${getLocalDateString()}.json`;

  if (typeof document !== 'undefined' && typeof URL !== 'undefined') {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  client.update(STORAGE_KEYS.META, metaSchema, createDefaultMeta(), (meta) => ({
    ...meta,
    lastExportAt: payload.exportedAt,
    updatedAt: payload.exportedAt,
  }));

  return payload;
}

function countItems(value: unknown, kind: 'collection' | 'settings' | 'meta'): number {
  if (kind === 'collection' && Array.isArray(value)) {
    return value.length;
  }
  return value ? 1 : 0;
}

export function previewImportText(
  jsonText: string,
  client: StorageClient = storageClient,
): ImportPreview {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    throw new Error(
      err instanceof Error ? `Invalid JSON file: ${err.message}` : 'Invalid JSON file',
    );
  }

  const envelope = backupPayloadSchema.safeParse(parsed);
  if (!envelope.success) {
    const details = envelope.error.issues
      .map((i) => `${i.path.join('.') || 'root'}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid backup format: ${details}`);
  }

  const summaries: ImportCollectionSummary[] = [];
  const validData: Record<string, unknown> = {};
  const warnings: string[] = [];

  if (envelope.data.schemaVersion > CURRENT_SCHEMA_VERSION) {
    warnings.push(
      `Backup schema version (${envelope.data.schemaVersion}) is newer than this app (${CURRENT_SCHEMA_VERSION}).`,
    );
  }

  for (const [rawKey, value] of Object.entries(envelope.data.data)) {
    if (!rawKey.startsWith(STORAGE_PREFIX)) {
      warnings.push(`Ignored non-LifeOS key "${rawKey}".`);
      continue;
    }

    const key = rawKey as StorageKey;
    const descriptor = getSchemaForKey(key);
    if (!descriptor) {
      warnings.push(`Ignored unrecognized key "${key}".`);
      continue;
    }

    const validation = descriptor.schema.safeParse(value);
    const existingValue = client.hasKey(key)
      ? client.get(key, descriptor.schema, descriptor.fallback())
      : descriptor.kind === 'collection'
        ? []
        : null;

    if (!validation.success) {
      const errorText = validation.error.issues
        .map((i) => `${i.path.join('.') || 'root'}: ${i.message}`)
        .join('; ');
      warnings.push(`Skipped "${getKeyLabel(key)}": ${errorText}`);
      summaries.push({
        key,
        label: getKeyLabel(key),
        kind: descriptor.kind,
        incomingCount: countItems(value, descriptor.kind),
        existingCount: countItems(existingValue, descriptor.kind),
        valid: false,
        error: errorText,
      });
      continue;
    }

    validData[key] = validation.data;
    if (key !== STORAGE_KEYS.META) {
      summaries.push({
        key,
        label: getKeyLabel(key),
        kind: descriptor.kind,
        incomingCount: countItems(validation.data, descriptor.kind),
        existingCount: countItems(existingValue, descriptor.kind),
        valid: true,
      });
    }
  }

  return {
    schemaVersion: envelope.data.schemaVersion,
    exportedAt: envelope.data.exportedAt,
    summaries,
    validData,
    warnings,
  };
}

export async function importAll(
  file: File,
  client: StorageClient = storageClient,
): Promise<ImportPreview> {
  const text = await file.text();
  return previewImportText(text, client);
}

function mergeRecords(existing: RecordLike[], incoming: RecordLike[]): RecordLike[] {
  const map = new Map<string, RecordLike>();
  for (const item of existing) {
    map.set(item.id, item);
  }
  for (const item of incoming) {
    const prev = map.get(item.id);
    if (!prev || Date.parse(item.updatedAt) >= Date.parse(prev.updatedAt)) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

export function applyImport(
  preview: ImportPreview,
  mode: ImportMode,
  client: StorageClient = storageClient,
): void {
  if (mode === 'replace') {
    client.clearAllLifeosKeys();
    for (const [rawKey, value] of Object.entries(preview.validData)) {
      const key = rawKey as StorageKey;
      const descriptor = getSchemaForKey(key);
      if (descriptor) {
        client.set(key, descriptor.schema, value);
      }
    }
    runMigrations(client);
    return;
  }

  // Merge mode
  for (const [rawKey, value] of Object.entries(preview.validData)) {
    const key = rawKey as StorageKey;
    if (key === STORAGE_KEYS.META) {
      continue;
    }

    const descriptor = getSchemaForKey(key);
    if (!descriptor) {
      continue;
    }

    if (descriptor.kind === 'collection') {
      const existing = client.get(
        key,
        collectionArraySchema,
        [],
      ) as RecordLike[];
      const incoming = value as RecordLike[];
      const merged = mergeRecords(existing, incoming);
      client.set(key, collectionArraySchema, merged);
    } else if (descriptor.kind === 'settings') {
      client.set(key, descriptor.schema, value);
    }
  }

  runMigrations(client);
}
