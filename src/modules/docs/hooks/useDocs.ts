import { useCallback, useState } from 'react';
import { useSettings } from '../../../app/useSettings';
import { docsService, type SaveDocInput } from '../services/docsService';
import type { DocCategory, DocEntry } from '../types';

export function useDocs() {
  const { refreshUsage } = useSettings();
  const [categories, setCategories] = useState<DocCategory[]>(() =>
    docsService.getCategories(),
  );
  const [docs, setDocs] = useState<DocEntry[]>(() => docsService.getDocs());

  const addCategory = useCallback(
    (name: string, description: string) => {
      const next = docsService.addCategory(name, description);
      setCategories(next);
      refreshUsage();
      return next;
    },
    [refreshUsage],
  );

  const renameCategory = useCallback(
    (categoryId: string, name: string, description?: string) => {
      const next = docsService.renameCategory(categoryId, name, description);
      setCategories(next);
      refreshUsage();
      return next;
    },
    [refreshUsage],
  );

  const deleteCategory = useCallback(
    (categoryId: string) => {
      const next = docsService.deleteCategory(categoryId);
      setCategories(next);
      refreshUsage();
      return next;
    },
    [refreshUsage],
  );

  const saveDoc = useCallback(
    (input: SaveDocInput) => {
      const saved = docsService.saveDoc(input);
      setDocs(docsService.getDocs());
      refreshUsage();
      return saved;
    },
    [refreshUsage],
  );

  const toggleFavourite = useCallback(
    (docId: string) => {
      const next = docsService.toggleFavouriteDoc(docId);
      setDocs(next);
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteDoc = useCallback(
    async (docId: string) => {
      const next = await docsService.deleteDoc(docId);
      setDocs(next);
      refreshUsage();
    },
    [refreshUsage],
  );

  return {
    categories,
    docs,
    addCategory,
    renameCategory,
    deleteCategory,
    saveDoc,
    toggleFavourite,
    deleteDoc,
  };
}
