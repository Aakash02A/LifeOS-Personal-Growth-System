import { assetStore, STORAGE_KEYS, storageClient, type AssetStore, type StorageClient } from '../../../storage';
import { getIsoTimestamp } from '../../../utils/date';
import { generateId } from '../../../utils/id';
import { mergeDefaultDocCategories } from '../constants';
import { docCategoriesArraySchema, docsArraySchema } from '../schemas';
import type { DocCategory, DocEntry } from '../types';

export interface SaveDocInput {
  id?: string;
  title: string;
  categoryId: string;
  content: string;
  isFavourite: boolean;
}

export interface DocFilterOptions {
  query?: string;
  favouritesOnly?: boolean;
  categoryId?: string;
}

export function sortCategories(categories: DocCategory[]): DocCategory[] {
  return [...categories].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.name.localeCompare(b.name);
  });
}

export function searchDocs(docs: DocEntry[], query: string): DocEntry[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return docs;
  return docs.filter(
    (doc) =>
      doc.title.toLowerCase().includes(normalized) ||
      doc.content.toLowerCase().includes(normalized),
  );
}

export function filterDocs(docs: DocEntry[], options: DocFilterOptions = {}): DocEntry[] {
  let result = docs;
  if (options.categoryId) {
    result = result.filter((doc) => doc.categoryId === options.categoryId);
  }
  if (options.favouritesOnly) {
    result = result.filter((doc) => doc.isFavourite);
  }
  if (options.query?.trim()) {
    result = searchDocs(result, options.query);
  }
  return [...result].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getRecentlyUpdatedDocs(docs: DocEntry[], limit = 5): DocEntry[] {
  return [...docs]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, limit);
}

export function countDocsByCategory(docs: DocEntry[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const doc of docs) {
    counts[doc.categoryId] = (counts[doc.categoryId] ?? 0) + 1;
  }
  return counts;
}

export function seedDefaultDocCategories(
  client: StorageClient = storageClient,
): DocCategory[] {
  const existing = client.get(STORAGE_KEYS.DOC_CATEGORIES, docCategoriesArraySchema, []);
  const { categories, changed } = mergeDefaultDocCategories(existing, getIsoTimestamp());
  if (changed || !client.hasKey(STORAGE_KEYS.DOC_CATEGORIES)) {
    client.set(STORAGE_KEYS.DOC_CATEGORIES, docCategoriesArraySchema, categories);
  }
  return sortCategories(categories);
}

export const docsService = {
  getCategories(client: StorageClient = storageClient): DocCategory[] {
    return seedDefaultDocCategories(client);
  },

  addCategory(
    name: string,
    description: string,
    client: StorageClient = storageClient,
  ): DocCategory[] {
    const cleanedName = name.trim();
    if (!cleanedName) {
      throw new Error('Category name is required.');
    }

    const existing = seedDefaultDocCategories(client);
    if (existing.some((c) => c.name.trim().toLowerCase() === cleanedName.toLowerCase())) {
      throw new Error('A category with this name already exists.');
    }

    const now = getIsoTimestamp();
    const maxOrder = existing.reduce((max, c) => Math.max(max, c.sortOrder), 0);
    const created: DocCategory = {
      id: generateId(),
      name: cleanedName.slice(0, 120),
      description: description.trim().slice(0, 300),
      sortOrder: maxOrder + 1,
      isDefault: false,
      createdAt: now,
      updatedAt: now,
    };

    const next = [...existing, created];
    client.set(STORAGE_KEYS.DOC_CATEGORIES, docCategoriesArraySchema, next);
    return sortCategories(next);
  },

  renameCategory(
    categoryId: string,
    name: string,
    description?: string,
    client: StorageClient = storageClient,
  ): DocCategory[] {
    const cleanedName = name.trim();
    if (!cleanedName) {
      throw new Error('Category name is required.');
    }

    const existing = seedDefaultDocCategories(client);
    if (
      existing.some(
        (c) =>
          c.id !== categoryId &&
          c.name.trim().toLowerCase() === cleanedName.toLowerCase(),
      )
    ) {
      throw new Error('Another category already uses this name.');
    }

    const now = getIsoTimestamp();
    const next = existing.map((cat) =>
      cat.id === categoryId
        ? {
            ...cat,
            name: cleanedName.slice(0, 120),
            description:
              description !== undefined ? description.trim().slice(0, 300) : cat.description,
            updatedAt: now,
          }
        : cat,
    );
    client.set(STORAGE_KEYS.DOC_CATEGORIES, docCategoriesArraySchema, next);
    return sortCategories(next);
  },

  deleteCategory(categoryId: string, client: StorageClient = storageClient): DocCategory[] {
    const existing = seedDefaultDocCategories(client);
    const target = existing.find((c) => c.id === categoryId);
    if (!target) return existing;
    if (target.isDefault) {
      throw new Error('Default categories cannot be deleted.');
    }

    const docs = this.getDocs(client);
    if (docs.some((d) => d.categoryId === categoryId)) {
      throw new Error('Move or delete all documents in this category before deleting it.');
    }

    const next = existing.filter((c) => c.id !== categoryId);
    client.set(STORAGE_KEYS.DOC_CATEGORIES, docCategoriesArraySchema, next);
    return sortCategories(next);
  },

  getDocs(client: StorageClient = storageClient): DocEntry[] {
    const docs = client.get(STORAGE_KEYS.DOCS, docsArraySchema, []);
    return [...docs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  getDocById(docId: string, client: StorageClient = storageClient): DocEntry | null {
    const docs = this.getDocs(client);
    return docs.find((d) => d.id === docId) ?? null;
  },

  saveDoc(input: SaveDocInput, client: StorageClient = storageClient): DocEntry {
    const cleanedTitle = input.title.trim();
    if (!cleanedTitle) {
      throw new Error('Document title is required.');
    }

    const now = getIsoTimestamp();
    const existing = this.getDocs(client);
    const existingDoc = input.id ? existing.find((d) => d.id === input.id) : undefined;

    const saved: DocEntry = existingDoc
      ? {
          ...existingDoc,
          title: cleanedTitle.slice(0, 180),
          categoryId: input.categoryId,
          content: input.content,
          isFavourite: input.isFavourite,
          updatedAt: now,
        }
      : {
          id: input.id || generateId(),
          title: cleanedTitle.slice(0, 180),
          categoryId: input.categoryId,
          content: input.content,
          isFavourite: input.isFavourite,
          createdAt: now,
          updatedAt: now,
        };

    const next = existingDoc
      ? existing.map((d) => (d.id === saved.id ? saved : d))
      : [saved, ...existing];

    client.set(STORAGE_KEYS.DOCS, docsArraySchema, next);
    return saved;
  },

  toggleFavouriteDoc(
    docId: string,
    client: StorageClient = storageClient,
  ): DocEntry[] {
    const now = getIsoTimestamp();
    const docs = this.getDocs(client);
    const next = docs.map((d) =>
      d.id === docId
        ? { ...d, isFavourite: !d.isFavourite, updatedAt: now }
        : d,
    );
    client.set(STORAGE_KEYS.DOCS, docsArraySchema, next);
    return next;
  },

  async deleteDoc(
    docId: string,
    client: StorageClient = storageClient,
    assets: AssetStore = assetStore,
  ): Promise<DocEntry[]> {
    const docs = this.getDocs(client);
    const next = docs.filter((d) => d.id !== docId);
    client.set(STORAGE_KEYS.DOCS, docsArraySchema, next);
    await assets.deleteByDoc(docId).catch(() => {});
    return next;
  },
};
