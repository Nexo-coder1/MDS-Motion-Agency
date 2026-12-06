import type { useAdminStore } from '../services/adminStore';

export type Section = 'overview' | 'users' | 'activity' | 'templates' | 'categories' | 'settings';

export type Store = ReturnType<typeof useAdminStore>;

export const SECTION_LABELS: Record<Section, string> = {
  overview: 'Overview',
  users: 'Users',
  activity: 'Activity',
  templates: 'Templates',
  categories: 'Categories',
  settings: 'App Settings',
};
