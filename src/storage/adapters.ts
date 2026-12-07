import type { StorageBackend } from './storageClient';

export type StorageAdapterKind = 'browser' | 'file';

export interface StorageAdapter extends StorageBackend {
  readonly kind: StorageAdapterKind;
}

export class BrowserAdapter implements StorageAdapter {
  readonly kind = 'browser' as const;
  private readonly backend: StorageBackend;

  constructor(backend: StorageBackend) {
    this.backend = backend;
  }

  get length(): number {
    return this.backend.length;
  }

  key(index: number): string | null {
    return this.backend.key(index);
  }

  getItem(key: string): string | null {
    return this.backend.getItem(key);
  }

  setItem(key: string, value: string): void {
    this.backend.setItem(key, value);
  }

  removeItem(key: string): void {
    this.backend.removeItem(key);
  }
}

export class FileAdapter implements StorageAdapter {
  readonly kind = 'file' as const;
  private readonly cacheBackend: StorageAdapter;
  private readonly onMutate: () => void;
  private suppressNotify = false;

  constructor(cacheBackend: StorageAdapter, onMutate: () => void) {
    this.cacheBackend = cacheBackend;
    this.onMutate = onMutate;
  }

  setSuppressNotify(suppressed: boolean): void {
    this.suppressNotify = suppressed;
  }

  get length(): number {
    return this.cacheBackend.length;
  }

  key(index: number): string | null {
    return this.cacheBackend.key(index);
  }

  getItem(key: string): string | null {
    return this.cacheBackend.getItem(key);
  }

  setItem(key: string, value: string): void {
    this.cacheBackend.setItem(key, value);
    if (!this.suppressNotify) {
      this.onMutate();
    }
  }

  removeItem(key: string): void {
    this.cacheBackend.removeItem(key);
    if (!this.suppressNotify) {
      this.onMutate();
    }
  }
}
