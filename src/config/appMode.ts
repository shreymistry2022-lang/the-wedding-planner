export const IS_DEMO_SITE = import.meta.env.VITE_DEMO_MODE === 'true';

export const MAX_DEMO_CHANGES = 15;

export const ETSY_LISTING_URL =
  import.meta.env.VITE_ETSY_LISTING_URL || 'https://www.etsy.com/';

const DEMO_CHANGES_KEY = 'twp_demo_changes_used';

export function getDemoChangesUsed(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(DEMO_CHANGES_KEY);
    const num = Number(raw);
    return Number.isFinite(num) && num >= 0 ? num : 0;
  } catch {
    return 0;
  }
}

export function incrementDemoChanges(): number {
  const next = getDemoChangesUsed() + 1;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DEMO_CHANGES_KEY, String(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export const DEMO_RESTRICTION_MESSAGE =
  'This feature (Full Backup & Restore, PDF/CSV Exports, Document Uploads, and Unlimited Private Wedding Workspaces) is unlocked in the Full Offline Edition.';
