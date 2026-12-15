import { z } from 'zod';

export const BACKUP_APP_IDENTIFIER = 'THE_WEDDING_PLANNER_BACKUP';
export const BACKUP_FORMAT_VERSION = 1;
export const MAX_BACKUP_FILE_BYTES = 50 * 1024 * 1024; // 50 MB

const recordWithIdSchema = z.object({ id: z.string().min(1) }).passthrough();

export const BackupPayloadSchema = z.object({
  appIdentifier: z.literal(BACKUP_APP_IDENTIFIER),
  backupFormatVersion: z.number().int().min(1),
  appVersion: z.string().optional(),
  exportedAt: z.string().min(1),
  scope: z.enum(['single_workspace', 'all_workspaces']),
  workspaces: z.array(
    z.object({
      id: z.string().min(1),
      title: z.string().min(1),
      coupleFirstName: z.string(),
      partnerFirstName: z.string(),
      weddingDate: z.string(),
      currency: z.string(),
    }).passthrough()
  ).min(1, 'Backup must contain at least one wedding workspace.'),
  data: z.object({
    budgetCategories: z.array(recordWithIdSchema).default([]),
    expenses: z.array(recordWithIdSchema).default([]),
    payments: z.array(recordWithIdSchema).default([]),
    households: z.array(recordWithIdSchema).default([]),
    guests: z.array(recordWithIdSchema).default([]),
    tasks: z.array(recordWithIdSchema).default([]),
    vendors: z.array(recordWithIdSchema).default([]),
    events: z.array(recordWithIdSchema).default([]),
    seatingRooms: z.array(recordWithIdSchema).default([]),
    seatingTables: z.array(recordWithIdSchema).default([]),
    shoppingItems: z.array(recordWithIdSchema).default([]),
    contacts: z.array(recordWithIdSchema).default([]),
    moodboards: z.array(recordWithIdSchema).default([]),
    moodboardItems: z.array(recordWithIdSchema).default([]),
    documents: z.array(recordWithIdSchema).default([]),
    attachments: z.array(recordWithIdSchema).default([]),
  }),
  preferences: z.record(z.unknown()).optional(),
});

export type ValidatedBackupPayload = z.infer<typeof BackupPayloadSchema>;
