import { create } from 'zustand';
import { db, checkStorageAvailability, eraseAllApplicationData } from '@/database/db';
import type { AppPreferences, SaveStatus } from '@/types/wedding';
import { applyColorTheme } from '@/styles/themes';
import {
  DEMO_COUPLE_GALLERY,
  DEMO_COUPLE_PORTRAIT,
  DEMO_WORKSPACE_ID,
  createOrResetDemoWorkspace,
} from '@/database/demoData';
import {
  IS_DEMO_SITE,
  MAX_DEMO_CHANGES,
  getDemoChangesUsed,
  incrementDemoChanges,
} from '@/config/appMode';

interface AppState {
  initialized: boolean;
  saveStatus: SaveStatus;
  lastSavedAt: string | null;
  storageError: string | null;
  storageAvailable: boolean;
  storageUsageBytes: number;
  storageQuotaBytes: number;
  preferences: AppPreferences;
  mobileMenuOpen: boolean;
  demoUpgradeModalOpen: boolean;
  demoUpgradeFeature: string | null;
  demoChangesUsed: number;

  initializeApp: () => Promise<void>;
  setActiveWorkspace: (workspaceId: string | null) => Promise<void>;
  updatePreferences: (patch: Partial<AppPreferences>) => Promise<void>;
  refreshStorageInfo: () => Promise<void>;
  setMobileMenuOpen: (open: boolean) => void;
  openDemoUpgradeModal: (featureName: string) => void;
  closeDemoUpgradeModal: () => void;
  eraseAllData: () => Promise<void>;
  runMutation: <T>(fn: () => Promise<T>) => Promise<T>;
}

const DEFAULT_PREFS: AppPreferences = {
  id: 'global',
  activeWorkspaceId: null,
  dateFormat: 'MM/dd/yyyy',
  firstDayOfWeek: 0,
  compactMode: false,
  darkMode: false,
  themeId: 'classic_editorial',
};

export const useAppStore = create<AppState>((set, get) => ({
  initialized: false,
  saveStatus: 'idle',
  lastSavedAt: null,
  storageError: null,
  storageAvailable: true,
  storageUsageBytes: 0,
  storageQuotaBytes: 0,
  preferences: DEFAULT_PREFS,
  mobileMenuOpen: false,
  demoUpgradeModalOpen: false,
  demoUpgradeFeature: null,
  demoChangesUsed: IS_DEMO_SITE ? getDemoChangesUsed() : 0,

  initializeApp: async () => {
    const storage = await checkStorageAvailability();
    if (!storage.available) {
      set({
        initialized: true,
        storageAvailable: false,
        saveStatus: 'error',
        storageError: storage.error ?? 'IndexedDB is unavailable.',
      });
      return;
    }

    let prefs = await db.preferences.get('global');
    if (!prefs) {
      prefs = DEFAULT_PREFS;
      await db.preferences.put(prefs);
    }

    // In Demo Website build, always auto-load and lock onto the Emily & Michael demo workspace
    if (IS_DEMO_SITE) {
      const existingDemo = await db.workspaces.get(DEMO_WORKSPACE_ID);
      if (!existingDemo) {
        await createOrResetDemoWorkspace();
      }
      prefs = { ...prefs, activeWorkspaceId: DEMO_WORKSPACE_ID };
      await db.preferences.put(prefs);
    } else if (prefs.activeWorkspaceId) {
      // Ensure activeWorkspaceId still exists in DB
      const ws = await db.workspaces.get(prefs.activeWorkspaceId);
      if (!ws) {
        const first = await db.workspaces.orderBy('updatedAt').reverse().first();
        prefs = { ...prefs, activeWorkspaceId: first?.id ?? null };
        await db.preferences.put(prefs);
      }
    } else {
      const first = await db.workspaces.orderBy('updatedAt').reverse().first();
      if (first) {
        prefs = { ...prefs, activeWorkspaceId: first.id };
        await db.preferences.put(prefs);
      }
    }

    applyColorTheme(prefs.themeId, prefs.customThemeColors, Boolean(prefs.darkMode));

    // Backfill demo couple photos if user already had the demo workspace loaded
    const existingDemo = await db.workspaces.get(DEMO_WORKSPACE_ID);
    if (existingDemo && !existingDemo.couplePhotoDataUrl) {
      await db.workspaces.update(DEMO_WORKSPACE_ID, {
        couplePhotoDataUrl: DEMO_COUPLE_PORTRAIT,
        coupleGallery: DEMO_COUPLE_GALLERY,
      });
    }

    const lastBackup = prefs.lastBackupAt ? new Date(prefs.lastBackupAt).getTime() : 0;
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const needsBackupReminder = prefs.activeWorkspaceId && (!lastBackup || Date.now() - lastBackup > sevenDaysMs);

    set({
      initialized: true,
      storageAvailable: true,
      storageUsageBytes: storage.usageBytes ?? 0,
      storageQuotaBytes: storage.quotaBytes ?? 0,
      preferences: prefs,
      saveStatus: needsBackupReminder ? 'backup_recommended' : 'saved',
    });
  },

  setActiveWorkspace: async (workspaceId) => {
    const nextPrefs: AppPreferences = {
      ...get().preferences,
      activeWorkspaceId: workspaceId,
    };
    await db.preferences.put(nextPrefs);
    set({ preferences: nextPrefs });
  },

  updatePreferences: async (patch) => {
    const nextPrefs: AppPreferences = {
      ...get().preferences,
      ...patch,
      id: 'global',
    };
    await get().runMutation(async () => {
      await db.preferences.put(nextPrefs);
    });
    if (patch.themeId || patch.customThemeColors || patch.darkMode !== undefined) {
      applyColorTheme(nextPrefs.themeId, nextPrefs.customThemeColors, Boolean(nextPrefs.darkMode));
    }
    set({ preferences: nextPrefs });
  },

  refreshStorageInfo: async () => {
    const storage = await checkStorageAvailability();
    set({
      storageAvailable: storage.available,
      storageUsageBytes: storage.usageBytes ?? 0,
      storageQuotaBytes: storage.quotaBytes ?? 0,
      storageError: storage.error ?? null,
    });
  },

  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
  openDemoUpgradeModal: (featureName) =>
    set({ demoUpgradeModalOpen: true, demoUpgradeFeature: featureName }),
  closeDemoUpgradeModal: () =>
    set({ demoUpgradeModalOpen: false, demoUpgradeFeature: null }),

  eraseAllData: async () => {
    await eraseAllApplicationData();
    await db.preferences.put(DEFAULT_PREFS);
    applyColorTheme(DEFAULT_PREFS.themeId, undefined, false);
    set({
      preferences: DEFAULT_PREFS,
      saveStatus: 'idle',
      lastSavedAt: null,
      storageError: null,
    });
  },

  runMutation: async <T,>(fn: () => Promise<T>): Promise<T> => {
    if (IS_DEMO_SITE) {
      const used = getDemoChangesUsed();
      if (used >= MAX_DEMO_CHANGES) {
        set({
          demoChangesUsed: used,
          demoUpgradeModalOpen: true,
          demoUpgradeFeature: `15-Change Preview Limit (${used}/${MAX_DEMO_CHANGES})`,
        });
        throw new Error('Demo preview change limit reached.');
      }
    }

    set({ saveStatus: 'saving', storageError: null });
    try {
      const result = await fn();
      const nextUsed = IS_DEMO_SITE ? incrementDemoChanges() : get().demoChangesUsed;
      const prefs = get().preferences;
      const lastBackup = prefs.lastBackupAt ? new Date(prefs.lastBackupAt).getTime() : 0;
      const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
      const recommendBackup = !lastBackup || Date.now() - lastBackup > sevenDaysMs;

      set({
        demoChangesUsed: nextUsed,
        saveStatus: recommendBackup ? 'backup_recommended' : 'saved',
        lastSavedAt: new Date().toISOString(),
        storageError: null,
      });
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save changes to local database.';
      set({
        saveStatus: 'error',
        storageError: message,
      });
      throw err;
    }
  },
}));
