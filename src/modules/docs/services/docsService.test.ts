import { describe, expect, it } from 'vitest';
import {
  STORAGE_KEYS,
  createMemoryStorageBackend,
  createStorageClient,
  runMigrations,
} from '../../../storage';
import { DEFAULT_DOC_CATEGORIES } from '../constants';
import {
  docsService,
  filterDocs,
  getRecentlyUpdatedDocs,
  searchDocs,
  seedDefaultDocCategories,
} from './docsService';
import { isSafeLinkUrl, parseAssetReferences, parseMarkdownBlocks } from './markdown';

describe('docsService & markdown', () => {
  it('seeds all 15 default categories idempotently without duplicating or overwriting user edits', () => {
    const client = createStorageClient(createMemoryStorageBackend());
    runMigrations(client);

    const initial = docsService.getCategories(client);
    expect(initial).toHaveLength(15);
    expect(initial.map((c) => c.name)).toContain('Physical Appearance');
    expect(initial.map((c) => c.name)).toContain('Values & Character');

    // Rename a default category
    const physicalId = DEFAULT_DOC_CATEGORIES[0].id;
    docsService.renameCategory(physicalId, 'Grooming & Style', 'custom description', client);

    // Re-run seeding multiple times
    seedDefaultDocCategories(client);
    const afterReseed = docsService.getCategories(client);

    expect(afterReseed).toHaveLength(15);
    const renamed = afterReseed.find((c) => c.id === physicalId);
    expect(renamed?.name).toBe('Grooming & Style');
    expect(renamed?.description).toBe('custom description');

    // Default categories cannot be deleted
    expect(() => docsService.deleteCategory(physicalId, client)).toThrow(
      /Default categories cannot be deleted/i,
    );

    // Custom categories can be added and deleted when empty
    const withCustom = docsService.addCategory('Craftsmanship', 'woodworking, repair', client);
    expect(withCustom).toHaveLength(16);
    const custom = withCustom.find((c) => c.name === 'Craftsmanship')!;
    expect(custom.isDefault).toBe(false);

    const afterDelete = docsService.deleteCategory(custom.id, client);
    expect(afterDelete).toHaveLength(15);
  });

  it('supports document creation, search by title & content, favourites filtering, and recently updated', () => {
    const client = createStorageClient(createMemoryStorageBackend());
    runMigrations(client);
    const cat1 = DEFAULT_DOC_CATEGORIES[0].id;
    const cat2 = DEFAULT_DOC_CATEGORIES[2].id;

    const d1 = docsService.saveDoc(
      {
        title: 'Skincare Checklist',
        categoryId: cat1,
        content: 'Wash face morning and night.',
        isFavourite: true,
      },
      client,
    );
    const d2 = docsService.saveDoc(
      {
        title: 'Active Listening',
        categoryId: cat2,
        content: 'Pause two seconds before replying.',
        isFavourite: false,
      },
      client,
    );
    const d3 = docsService.saveDoc(
      {
        title: 'Posture Drill',
        categoryId: cat1,
        content: 'Wall angels and chin tucks for alignment.',
        isFavourite: true,
      },
      client,
    );

    const docs = [d1, d2, d3];
    expect(searchDocs(docs, 'skincare').map((d) => d.id)).toEqual([d1.id]);
    expect(searchDocs(docs, 'chin tucks').map((d) => d.id)).toEqual([d3.id]);
    expect(filterDocs(docs, { favouritesOnly: true }).length).toBe(2);
    expect(filterDocs(docs, { categoryId: cat2 }).map((d) => d.id)).toEqual([d2.id]);
    expect(getRecentlyUpdatedDocs(docs, 2)).toHaveLength(2);
    expect(client.hasKey(STORAGE_KEYS.DOCS)).toBe(true);
  });

  it('extracts asset: references and blocks unsafe links & external image URLs in Markdown', () => {
    const md = [
      '# Heading One',
      '![first](asset:11111111-1111-4111-8111-111111111111)',
      '![dup](asset:11111111-1111-4111-8111-111111111111)',
      '![ext](https://example.com/pic.png)',
      '[Safe](https://example.com) and [Evil](javascript:alert(1))',
      '- Bullet item',
    ].join('\n');

    expect(parseAssetReferences(md)).toEqual(['11111111-1111-4111-8111-111111111111']);
    expect(isSafeLinkUrl('https://example.com')).toBe(true);
    expect(isSafeLinkUrl('javascript:alert(1)')).toBe(false);

    const blocks = parseMarkdownBlocks(md);
    expect(blocks[0]?.type).toBe('heading');
    expect(blocks[1]?.type).toBe('image');
    expect(blocks[3]?.type).toBe('blockedExternalImage');

    const linkPara = blocks[4];
    expect(linkPara?.type).toBe('paragraph');
    if (linkPara?.type === 'paragraph') {
      const links = linkPara.tokens.filter((t) => t.type === 'link');
      expect(links).toHaveLength(1);
      expect(links[0]).toMatchObject({ href: 'https://example.com' });
    }
  });
});
