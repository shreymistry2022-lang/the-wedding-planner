import { db } from '@/database/db';
import {
  BACKUP_APP_IDENTIFIER,
  BACKUP_FORMAT_VERSION,
  BackupPayloadSchema,
  type ValidatedBackupPayload,
} from './backupSchema';
import { generateId } from '@/utils/id';
import { format } from 'date-fns';

export interface ExportBackupResult {
  filename: string;
  jsonString: string;
  sizeBytes: number;
  recordCount: number;
  verified: boolean;
  payload: ValidatedBackupPayload;
}

export async function buildBackupPayload(workspaceId?: string): Promise<ValidatedBackupPayload> {
  const workspaces = workspaceId
    ? await db.workspaces.where('id').equals(workspaceId).toArray()
    : await db.workspaces.toArray();

  if (workspaces.length === 0) {
    throw new Error('No wedding workspace found to export.');
  }

  const wsIds = new Set(workspaces.map((w) => w.id));
  const filterWs = <T extends { workspaceId: string }>(items: T[]) =>
    items.filter((i) => wsIds.has(i.workspaceId));

  const [
    budgetCategories,
    expenses,
    payments,
    households,
    guests,
    tasks,
    vendors,
    events,
    seatingRooms,
    seatingTables,
    shoppingItems,
    contacts,
    moodboards,
    moodboardItems,
    documents,
    attachments,
    prefs,
  ] = await Promise.all([
    db.budgetCategories.toArray().then(filterWs),
    db.expenses.toArray().then(filterWs),
    db.payments.toArray().then(filterWs),
    db.households.toArray().then(filterWs),
    db.guests.toArray().then(filterWs),
    db.tasks.toArray().then(filterWs),
    db.vendors.toArray().then(filterWs),
    db.events.toArray().then(filterWs),
    db.seatingRooms.toArray().then(filterWs),
    db.seatingTables.toArray().then(filterWs),
    db.shoppingItems.toArray().then(filterWs),
    db.contacts.toArray().then(filterWs),
    db.moodboards.toArray().then(filterWs),
    db.moodboardItems.toArray().then(filterWs),
    db.documents.toArray().then(filterWs),
    db.attachments.toArray().then(filterWs),
    db.preferences.get('global'),
  ]);

  return {
    appIdentifier: BACKUP_APP_IDENTIFIER,
    backupFormatVersion: BACKUP_FORMAT_VERSION,
    appVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    scope: workspaceId ? 'single_workspace' : 'all_workspaces',
    workspaces: workspaces as unknown as ValidatedBackupPayload['workspaces'],
    data: {
      budgetCategories: budgetCategories as unknown as ValidatedBackupPayload['data']['budgetCategories'],
      expenses: expenses as unknown as ValidatedBackupPayload['data']['expenses'],
      payments: payments as unknown as ValidatedBackupPayload['data']['payments'],
      households: households as unknown as ValidatedBackupPayload['data']['households'],
      guests: guests as unknown as ValidatedBackupPayload['data']['guests'],
      tasks: tasks as unknown as ValidatedBackupPayload['data']['tasks'],
      vendors: vendors as unknown as ValidatedBackupPayload['data']['vendors'],
      events: events as unknown as ValidatedBackupPayload['data']['events'],
      seatingRooms: seatingRooms as unknown as ValidatedBackupPayload['data']['seatingRooms'],
      seatingTables: seatingTables as unknown as ValidatedBackupPayload['data']['seatingTables'],
      shoppingItems: shoppingItems as unknown as ValidatedBackupPayload['data']['shoppingItems'],
      contacts: contacts as unknown as ValidatedBackupPayload['data']['contacts'],
      moodboards: moodboards as unknown as ValidatedBackupPayload['data']['moodboards'],
      moodboardItems: moodboardItems as unknown as ValidatedBackupPayload['data']['moodboardItems'],
      documents: documents as unknown as ValidatedBackupPayload['data']['documents'],
      attachments: attachments as unknown as ValidatedBackupPayload['data']['attachments'],
    },
    preferences: prefs ? { ...prefs } : undefined,
  };
}

export function countBackupRecords(payload: ValidatedBackupPayload): number {
  const d = payload.data;
  return (
    payload.workspaces.length +
    d.budgetCategories.length +
    d.expenses.length +
    d.payments.length +
    d.households.length +
    d.guests.length +
    d.tasks.length +
    d.vendors.length +
    d.events.length +
    d.seatingRooms.length +
    d.seatingTables.length +
    d.shoppingItems.length +
    d.contacts.length +
    d.moodboards.length +
    d.moodboardItems.length +
    d.documents.length +
    d.attachments.length
  );
}

export async function exportBackup(workspaceId?: string): Promise<ExportBackupResult> {
  const payload = await buildBackupPayload(workspaceId);
  const jsonString = JSON.stringify(payload, null, 2);

  // Verify generated JSON is readable and structurally valid
  const parsed = JSON.parse(jsonString);
  const check = BackupPayloadSchema.safeParse(parsed);
  if (!check.success) {
    throw new Error('Generated backup failed structural verification.');
  }

  const datePart = format(new Date(), 'yyyy-MM-dd');
  const filename = `The-Wedding-Planner-Backup-${datePart}.json`;
  const sizeBytes = new Blob([jsonString]).size;
  const recordCount = countBackupRecords(payload);
  const workspaceName =
    payload.workspaces.length === 1
      ? payload.workspaces[0].title
      : `All Workspaces (${payload.workspaces.length})`;

  await db.backupHistory.put({
    id: generateId('bkp'),
    workspaceId,
    workspaceName,
    filename,
    exportedAt: payload.exportedAt,
    sizeBytes,
    status: 'verified',
    recordCount,
  });

  const existingPrefs = await db.preferences.get('global');
  if (existingPrefs) {
    await db.preferences.put({
      ...existingPrefs,
      lastBackupAt: payload.exportedAt,
      lastBackupFilename: filename,
    });
  }

  return {
    filename,
    jsonString,
    sizeBytes,
    recordCount,
    verified: true,
    payload,
  };
}

export function triggerJsonDownload(filename: string, jsonString: string): void {
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
