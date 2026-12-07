import type { DocCategory } from './types';

export interface DefaultDocCategorySeed {
  id: string;
  name: string;
  description: string;
  sortOrder: number;
}

export const DEFAULT_DOC_CATEGORIES: readonly DefaultDocCategorySeed[] = [
  {
    id: 'd0c00000-0000-4000-8000-000000000001',
    name: 'Physical Appearance',
    description: 'grooming, dressing, hygiene, skincare',
    sortOrder: 1,
  },
  {
    id: 'd0c00000-0000-4000-8000-000000000002',
    name: 'Posture & Body Language',
    description: 'standing, sitting, walking, gestures, eye contact',
    sortOrder: 2,
  },
  {
    id: 'd0c00000-0000-4000-8000-000000000003',
    name: 'Communication',
    description: 'speaking clearly, listening, vocabulary, expressing thoughts',
    sortOrder: 3,
  },
  {
    id: 'd0c00000-0000-4000-8000-000000000004',
    name: 'Behaviour',
    description: 'patience, respect, discipline, emotional control',
    sortOrder: 4,
  },
  {
    id: 'd0c00000-0000-4000-8000-000000000005',
    name: 'Personality',
    description: 'confidence, independence, decision-making, social skills',
    sortOrder: 5,
  },
  {
    id: 'd0c00000-0000-4000-8000-000000000006',
    name: 'Mental Strength',
    description: 'handling stress, overthinking, focus, self-awareness',
    sortOrder: 6,
  },
  {
    id: 'd0c00000-0000-4000-8000-000000000007',
    name: 'Intellectual Growth',
    description: 'reading, general knowledge, critical thinking, creativity',
    sortOrder: 7,
  },
  {
    id: 'd0c00000-0000-4000-8000-000000000008',
    name: 'Physical Fitness',
    description: 'strength, stamina, flexibility, mobility',
    sortOrder: 8,
  },
  {
    id: 'd0c00000-0000-4000-8000-000000000009',
    name: 'Nutrition & Sleep',
    description: 'food habits, hydration, sleep quality',
    sortOrder: 9,
  },
  {
    id: 'd0c00000-0000-4000-8000-000000000010',
    name: 'Financial Management',
    description: 'budgeting, saving, spending habits',
    sortOrder: 10,
  },
  {
    id: 'd0c00000-0000-4000-8000-000000000011',
    name: 'Digital Discipline',
    description: 'screen time, social media, distractions',
    sortOrder: 11,
  },
  {
    id: 'd0c00000-0000-4000-8000-000000000012',
    name: 'Lifestyle & Environment',
    description: 'cleanliness, room organisation, time management',
    sortOrder: 12,
  },
  {
    id: 'd0c00000-0000-4000-8000-000000000013',
    name: 'Career & Skills',
    description: 'technical skills, practical knowledge, professional development',
    sortOrder: 13,
  },
  {
    id: 'd0c00000-0000-4000-8000-000000000014',
    name: 'Relationships & Social Life',
    description: 'family, friendships, boundaries, empathy',
    sortOrder: 14,
  },
  {
    id: 'd0c00000-0000-4000-8000-000000000015',
    name: 'Values & Character',
    description: 'honesty, responsibility, consistency, integrity',
    sortOrder: 15,
  },
] as const;

export const DOC_STARTER_TEMPLATE = `## Why it matters

## What to do

## Daily practice

## Mistakes to avoid

## Notes
`;

/**
 * Pure idempotent seeder: ensures all 15 default categories exist without
 * duplicating defaults or overwriting user-edited names/descriptions.
 */
export function mergeDefaultDocCategories(
  existing: DocCategory[],
  timestamp: string,
): { categories: DocCategory[]; changed: boolean } {
  const result = [...existing];
  let changed = false;

  for (const seed of DEFAULT_DOC_CATEGORIES) {
    const matchById = result.some((cat) => cat.id === seed.id);
    const matchByDefaultName = result.some(
      (cat) => cat.isDefault && cat.name.trim().toLowerCase() === seed.name.toLowerCase(),
    );

    if (!matchById && !matchByDefaultName) {
      result.push({
        id: seed.id,
        name: seed.name,
        description: seed.description,
        sortOrder: seed.sortOrder,
        isDefault: true,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      changed = true;
    }
  }

  return { categories: result, changed };
}
