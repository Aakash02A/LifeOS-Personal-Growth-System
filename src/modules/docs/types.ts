import type { BaseRecord } from '../../types/common';

export interface DocCategory extends BaseRecord {
  name: string;
  description: string;
  sortOrder: number;
  isDefault: boolean;
}

export interface DocEntry extends BaseRecord {
  title: string;
  categoryId: string;
  content: string;
  isFavourite: boolean;
}
