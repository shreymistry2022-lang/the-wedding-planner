import Dexie, { type Table } from 'dexie';
import type {
  WeddingWorkspace,
  BudgetCategory,
  Expense,
  Payment,
  Household,
  Guest,
  Task,
  Vendor,
  WeddingEvent,
  SeatingRoom,
  SeatingTable,
  ShoppingItem,
  Contact,
  Moodboard,
  MoodboardItem,
  DocumentRecord,
  LocalAttachment,
  AppPreferences,
  BackupHistoryEntry,
} from '@/types/wedding';

export const APP_IDENTIFIER = 'THE_WEDDING_PLANNER_LOCAL_DB';
export const DB_SCHEMA_VERSION = 1;

export class WeddingPlannerDB extends Dexie {
  workspaces!: Table<WeddingWorkspace, string>;
  budgetCategories!: Table<BudgetCategory, string>;
  expenses!: Table<Expense, string>;
  payments!: Table<Payment, string>;
  households!: Table<Household, string>;
  guests!: Table<Guest, string>;
  tasks!: Table<Task, string>;
  vendors!: Table<Vendor, string>;
  events!: Table<WeddingEvent, string>;
  seatingRooms!: Table<SeatingRoom, string>;
  seatingTables!: Table<SeatingTable, string>;
  shoppingItems!: Table<ShoppingItem, string>;
  contacts!: Table<Contact, string>;
  moodboards!: Table<Moodboard, string>;
  moodboardItems!: Table<MoodboardItem, string>;
  documents!: Table<DocumentRecord, string>;
  attachments!: Table<LocalAttachment, string>;
  preferences!: Table<AppPreferences, string>;
  backupHistory!: Table<BackupHistoryEntry, string>;

  constructor() {
    super('TheWeddingPlannerDB');
    this.version(DB_SCHEMA_VERSION).stores({
      workspaces: 'id, isDemo, updatedAt',
      budgetCategories: 'id, workspaceId, sortOrder',
      expenses: 'id, workspaceId, categoryId, vendorId, eventId, paymentStatus',
      payments: 'id, workspaceId, vendorId, expenseId, status, dueDate',
      households: 'id, workspaceId, name',
      guests: 'id, workspaceId, householdId, rsvpStatus, tableId, group',
      tasks: 'id, workspaceId, timelineCategory, status, dueDate, priority',
      vendors: 'id, workspaceId, category, status',
      events: 'id, workspaceId, date, eventType',
      seatingRooms: 'id, workspaceId',
      seatingTables: 'id, workspaceId, roomId',
      shoppingItems: 'id, workspaceId, category, status',
      contacts: 'id, workspaceId, category',
      moodboards: 'id, workspaceId, category',
      moodboardItems: 'id, workspaceId, moodboardId',
      documents: 'id, workspaceId, category, uploadedAt',
      attachments: 'id, workspaceId',
      preferences: 'id',
      backupHistory: 'id, workspaceId, exportedAt',
    });
  }
}

export const db = new WeddingPlannerDB();

export async function checkStorageAvailability(): Promise<{
  available: boolean;
  quotaBytes?: number;
  usageBytes?: number;
  error?: string;
}> {
  try {
    if (typeof indexedDB === 'undefined') {
      return { available: false, error: 'IndexedDB is not supported in this browser context.' };
    }
    await db.open();
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const estimate = await navigator.storage.estimate();
      return {
        available: true,
        quotaBytes: estimate.quota,
        usageBytes: estimate.usage,
      };
    }
    return { available: true };
  } catch (err) {
    return {
      available: false,
      error: err instanceof Error ? err.message : 'Unable to access local IndexedDB storage.',
    };
  }
}

export async function getAllWorkspaceTables() {
  return [
    db.budgetCategories,
    db.expenses,
    db.payments,
    db.households,
    db.guests,
    db.tasks,
    db.vendors,
    db.events,
    db.seatingRooms,
    db.seatingTables,
    db.shoppingItems,
    db.contacts,
    db.moodboards,
    db.moodboardItems,
    db.documents,
    db.attachments,
  ] as const;
}

export async function deleteWorkspaceCascade(workspaceId: string): Promise<void> {
  const tables = await getAllWorkspaceTables();
  await db.transaction('rw', [db.workspaces, ...tables], async () => {
    for (const table of tables) {
      await table.where('workspaceId').equals(workspaceId).delete();
    }
    await db.workspaces.delete(workspaceId);
  });
}

export async function eraseAllApplicationData(): Promise<void> {
  const tables = await getAllWorkspaceTables();
  await db.transaction(
    'rw',
    [db.workspaces, db.preferences, db.backupHistory, ...tables],
    async () => {
      for (const table of tables) {
        await table.clear();
      }
      await db.workspaces.clear();
      await db.backupHistory.clear();
      await db.preferences.clear();
    }
  );
}
