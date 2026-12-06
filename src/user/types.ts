import type { useWorkspace } from '../services/userWorkspace';

export type Page =
  | 'dashboard' | 'leads' | 'templates' | 'account' | 'tasks' | 'activity'
  | 'notifications' | 'settings' | 'profile' | 'help' | 'add' | 'import'
  | 'bulk' | 'ocr' | 'picker';

export type Workspace = ReturnType<typeof useWorkspace>;

export interface Nav {
  go: (page: Page) => void;
  openLead: (id: string) => void;
}

export const PAGE_TITLES: Record<Page, string> = {
  dashboard: 'Dashboard',
  leads: 'Leads',
  templates: 'Templates',
  account: 'Account',
  tasks: 'Tasks',
  activity: 'Activity',
  notifications: 'Notifications',
  settings: 'Settings',
  profile: 'Profile',
  help: 'Help & Support',
  add: 'Add Lead',
  import: 'Bulk Import',
  bulk: 'Bulk Numbers',
  ocr: 'Screenshot OCR',
  picker: 'Template Picker',
};
