import { db, deleteWorkspaceCascade } from '@/database/db';
import {
  BACKUP_APP_IDENTIFIER,
  BACKUP_FORMAT_VERSION,
  BackupPayloadSchema,
  MAX_BACKUP_FILE_BYTES,
  type ValidatedBackupPayload,
} from '@/services/backup/backupSchema';
import { buildBackupPayload, countBackupRecords } from '@/services/backup/backupService';
import type { WeddingWorkspace } from '@/types/wedding';

export interface BackupInspectionResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  weddingNames: string[];
  exportedAt?: string;
  scope?: 'single_workspace' | 'all_workspaces';
  recordCounts?: Record<string, number>;
  totalRecords?: number;
  payload?: ValidatedBackupPayload;
}

export type RestoreMode = 'replace' | 'merge';
export type MergeConflictStrategy = 'skip_existing' | 'keep_newer' | 'overwrite_all';

export interface RestoreResult {
  success: boolean;
  mode: RestoreMode;
  restoredWorkspaceIds: string[];
  addedCount: number;
  updatedCount: number;
  skippedCount: number;
  conflictsResolved: number;
  safetySnapshotJson?: string;
  verifiedRecordCount: number;
  errors: string[];
}

export function inspectBackupJson(rawText: string, fileSizeBytes?: number): BackupInspectionResult {
  if (fileSizeBytes !== undefined && fileSizeBytes > MAX_BACKUP_FILE_BYTES) {
    return {
      valid: false,
      errors: ['Backup file exceeds the 50 MB safety limit.'],
      warnings: [],
      weddingNames: [],
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      valid: false,
      errors: ['The selected file is not valid JSON. Your existing data has not been modified.'],
      warnings: [],
      weddingNames: [],
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return {
      valid: false,
      errors: ['Invalid backup file structure.'],
      warnings: [],
      weddingNames: [],
    };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.appIdentifier !== BACKUP_APP_IDENTIFIER) {
    return {
      valid: false,
      errors: [
        'Unrecognized backup file. This file does not appear to be exported from THE WEDDING PLANNER.',
      ],
      warnings: [],
      weddingNames: [],
    };
  }

  if (
    typeof obj.backupFormatVersion !== 'number' ||
    obj.backupFormatVersion > BACKUP_FORMAT_VERSION
  ) {
    return {
      valid: false,
      errors: [
        `Incompatible backup version (${String(obj.backupFormatVersion)}). Please update the application to restore this file.`,
      ],
      warnings: [],
      weddingNames: [],
    };
  }

  const result = BackupPayloadSchema.safeParse(parsed);
  if (!result.success) {
    const issues = result.error.issues.slice(0, 6).map((i) => `${i.path.join('.')}: ${i.message}`);
    return {
      valid: false,
      errors: ['Backup validation failed:', ...issues],
      warnings: [],
      weddingNames: [],
    };
  }

  const payload = result.data;
  const warnings: string[] = [];
  if (payload.data.attachments.length > 0) {
    warnings.push(
      `Includes ${payload.data.attachments.length} locally stored file/image attachment(s).`
    );
  }

  const recordCounts: Record<string, number> = {
    Workspaces: payload.workspaces.length,
    'Budget Categories': payload.data.budgetCategories.length,
    Expenses: payload.data.expenses.length,
    Payments: payload.data.payments.length,
    Guests: payload.data.guests.length,
    Households: payload.data.households.length,
    Tasks: payload.data.tasks.length,
    Vendors: payload.data.vendors.length,
    Events: payload.data.events.length,
    'Seating Tables': payload.data.seatingTables.length,
    'Shopping Items': payload.data.shoppingItems.length,
    Contacts: payload.data.contacts.length,
    Moodboards: payload.data.moodboards.length,
    Documents: payload.data.documents.length,
    Attachments: payload.data.attachments.length,
  };

  return {
    valid: true,
    errors: [],
    warnings,
    weddingNames: payload.workspaces.map((w) => w.title),
    exportedAt: payload.exportedAt,
    scope: payload.scope,
    recordCounts,
    totalRecords: countBackupRecords(payload),
    payload,
  };
}

export async function restoreBackup(
  payload: ValidatedBackupPayload,
  options: {
    mode: RestoreMode;
    targetWorkspaceId?: string; // used in 'replace' mode when replacing active workspace
    conflictStrategy?: MergeConflictStrategy;
  }
): Promise<RestoreResult> {
  const { mode, targetWorkspaceId, conflictStrategy = 'keep_newer' } = options;

  // Create a safety backup snapshot of current database before modifying anything
  let safetySnapshotJson: string | undefined;
  try {
    const existingWorkspaces = await db.workspaces.toArray();
    if (existingWorkspaces.length > 0) {
      const safetyPayload = await buildBackupPayload();
      safetySnapshotJson = JSON.stringify(safetyPayload);
    }
  } catch {
    // Non-fatal if DB is currently empty
  }

  let addedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  let conflictsResolved = 0;
  const restoredWorkspaceIds = payload.workspaces.map((w) => w.id);

  const allTables = [
    db.workspaces,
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

  if (mode === 'replace') {
    // If replacing a single active workspace or all workspaces from the backup
    if (payload.scope === 'single_workspace' && targetWorkspaceId) {
      await deleteWorkspaceCascade(targetWorkspaceId);
    }
    for (const ws of payload.workspaces) {
      await deleteWorkspaceCascade(ws.id);
    }

    await db.transaction('rw', [...allTables], async () => {
      await db.workspaces.bulkPut(payload.workspaces as unknown as WeddingWorkspace[]);
      await db.budgetCategories.bulkPut(payload.data.budgetCategories as never[]);
      await db.expenses.bulkPut(payload.data.expenses as never[]);
      await db.payments.bulkPut(payload.data.payments as never[]);
      await db.households.bulkPut(payload.data.households as never[]);
      await db.guests.bulkPut(payload.data.guests as never[]);
      await db.tasks.bulkPut(payload.data.tasks as never[]);
      await db.vendors.bulkPut(payload.data.vendors as never[]);
      await db.events.bulkPut(payload.data.events as never[]);
      await db.seatingRooms.bulkPut(payload.data.seatingRooms as never[]);
      await db.seatingTables.bulkPut(payload.data.seatingTables as never[]);
      await db.shoppingItems.bulkPut(payload.data.shoppingItems as never[]);
      await db.contacts.bulkPut(payload.data.contacts as never[]);
      await db.moodboards.bulkPut(payload.data.moodboards as never[]);
      await db.moodboardItems.bulkPut(payload.data.moodboardItems as never[]);
      await db.documents.bulkPut(payload.data.documents as never[]);
      await db.attachments.bulkPut(payload.data.attachments as never[]);
    });

    addedCount = countBackupRecords(payload);
  } else {
    // Merge mode: compare by stable ID and resolve conflicts explicitly
    const mergeTable = async <T extends { id: string; updatedAt?: string }>(
      table: { get: (id: string) => Promise<T | undefined>; put: (item: T) => Promise<string> },
      items: T[]
    ) => {
      for (const item of items) {
        const existing = await table.get(item.id);
        if (!existing) {
          await table.put(item);
          addedCount++;
        } else {
          conflictsResolved++;
          if (conflictStrategy === 'skip_existing') {
            skippedCount++;
          } else if (conflictStrategy === 'overwrite_all') {
            await table.put(item);
            updatedCount++;
          } else {
            // keep_newer
            const existingTime = existing.updatedAt ? Date.parse(existing.updatedAt) : 0;
            const incomingTime = item.updatedAt ? Date.parse(item.updatedAt) : 0;
            if (incomingTime > existingTime) {
              await table.put(item);
              updatedCount++;
            } else {
              skippedCount++;
            }
          }
        }
      }
    };

    await db.transaction('rw', [...allTables], async () => {
      await mergeTable(db.workspaces, payload.workspaces as unknown as WeddingWorkspace[]);
      await mergeTable(db.budgetCategories as never, payload.data.budgetCategories as never[]);
      await mergeTable(db.expenses as never, payload.data.expenses as never[]);
      await mergeTable(db.payments as never, payload.data.payments as never[]);
      await mergeTable(db.households as never, payload.data.households as never[]);
      await mergeTable(db.guests as never, payload.data.guests as never[]);
      await mergeTable(db.tasks as never, payload.data.tasks as never[]);
      await mergeTable(db.vendors as never, payload.data.vendors as never[]);
      await mergeTable(db.events as never, payload.data.events as never[]);
      await mergeTable(db.seatingRooms as never, payload.data.seatingRooms as never[]);
      await mergeTable(db.seatingTables as never, payload.data.seatingTables as never[]);
      await mergeTable(db.shoppingItems as never, payload.data.shoppingItems as never[]);
      await mergeTable(db.contacts as never, payload.data.contacts as never[]);
      await mergeTable(db.moodboards as never, payload.data.moodboards as never[]);
      await mergeTable(db.moodboardItems as never, payload.data.moodboardItems as never[]);
      await mergeTable(db.documents as never, payload.data.documents as never[]);
      await mergeTable(db.attachments as never, payload.data.attachments as never[]);
    });
  }

  // Verify restored workspaces exist in IndexedDB
  const verifiedWorkspaces = await db.workspaces.bulkGet(restoredWorkspaceIds);
  const validWorkspacesCount = verifiedWorkspaces.filter(Boolean).length;
  if (validWorkspacesCount === 0) {
    return {
      success: false,
      mode,
      restoredWorkspaceIds,
      addedCount,
      updatedCount,
      skippedCount,
      conflictsResolved,
      safetySnapshotJson,
      verifiedRecordCount: 0,
      errors: ['Verification failed: restored workspaces could not be read back from IndexedDB.'],
    };
  }

  return {
    success: true,
    mode,
    restoredWorkspaceIds,
    addedCount,
    updatedCount,
    skippedCount,
    conflictsResolved,
    safetySnapshotJson,
    verifiedRecordCount: addedCount + updatedCount,
    errors: [],
  };
}
