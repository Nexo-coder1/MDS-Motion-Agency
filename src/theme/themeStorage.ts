/*
 * Theme preference helpers shared by the User App and the Admin Panel.
 *
 * Rules (predictable, no silent overwrites):
 * - This device keeps the theme the user last chose, under one local key ('mds.theme').
 * - The User App reads that key on load and writes it when the user changes the theme in Settings.
 * - The Admin Panel applies the Owner's saved Firestore preference (settings/{OWNER_UID}) once it has loaded.
 *   Choosing a theme in the Admin Panel saves it to Firestore AND to the local key.
 * - Reading never writes. Only an explicit user choice writes.
 * - All storage access is wrapped: if storage is blocked, the theme still applies for the session.
 */
import type { Theme } from '../services/userWorkspace';

export const THEME_KEY = 'mds.theme';
export const THEMES: Theme[] = ['dark', 'light', 'reading', 'system'];

export function readStoredTheme(): Theme {
  try {
    const v = window.localStorage.getItem(THEME_KEY) as Theme | null;
    return v && THEMES.includes(v) ? v : 'system';
  } catch {
    return 'system';
  }
}

export function storeTheme(t: Theme): void {
  try {
    window.localStorage.setItem(THEME_KEY, t);
  } catch {
    /* storage unavailable (private mode or blocked): theme still applies for this session */
  }
}
