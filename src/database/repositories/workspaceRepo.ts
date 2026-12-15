import { db, deleteWorkspaceCascade } from '@/database/db';
import {
  createDefaultBudgetCategories,
  createDefaultEvents,
  createDefaultTasks,
} from '@/database/defaults';
import { createOrResetDemoWorkspace, DEMO_WORKSPACE_ID } from '@/database/demoData';
import type { CurrencyCode, WeddingWorkspace } from '@/types/wedding';
import { generateId } from '@/utils/id';
import { nowIso } from '@/utils/date';

export interface CreateWorkspaceInput {
  coupleFirstName: string;
  partnerFirstName: string;
  title?: string;
  weddingDate?: string;
  location?: string;
  venue?: string;
  currency?: CurrencyCode;
  estimatedBudget?: number;
  weddingType?: string;
  guestTarget?: number;
}

export async function createWeddingWorkspace(input: CreateWorkspaceInput): Promise<WeddingWorkspace> {
  const now = nowIso();
  const id = generateId('wed');
  const couple = input.coupleFirstName.trim() || 'Partner 1';
  const partner = input.partnerFirstName.trim() || 'Partner 2';
  const title = input.title?.trim() || `${couple} & ${partner}`;
  const weddingDate = input.weddingDate?.trim() || '';

  const workspace: WeddingWorkspace = {
    id,
    title,
    coupleFirstName: couple,
    partnerFirstName: partner,
    weddingDate,
    weddingTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    venue: input.venue?.trim() || '',
    location: input.location?.trim() || '',
    style: '',
    theme: '',
    weddingType: input.weddingType?.trim() || 'Traditional',
    currency: input.currency || 'USD',
    estimatedBudget: Number(input.estimatedBudget) || 0,
    guestTarget: Number(input.guestTarget) || 0,
    notes: '',
    preferences: '',
    isDemo: false,
    createdAt: now,
    updatedAt: now,
  };

  const categories = createDefaultBudgetCategories(id, workspace.estimatedBudget);
  const tasks = createDefaultTasks(id, weddingDate);
  const events = weddingDate ? createDefaultEvents(workspace) : [];

  await db.transaction(
    'rw',
    [db.workspaces, db.budgetCategories, db.tasks, db.events],
    async () => {
      await db.workspaces.put(workspace);
      await db.budgetCategories.bulkPut(categories);
      await db.tasks.bulkPut(tasks);
      if (events.length > 0) {
        await db.events.bulkPut(events);
      }
    }
  );

  return workspace;
}

export async function updateWeddingWorkspace(
  workspaceId: string,
  patch: Partial<WeddingWorkspace>
): Promise<void> {
  const existing = await db.workspaces.get(workspaceId);
  if (!existing) throw new Error('Wedding workspace not found.');
  await db.workspaces.put({
    ...existing,
    ...patch,
    id: workspaceId,
    updatedAt: nowIso(),
  });
}

export async function loadDemoWedding(): Promise<WeddingWorkspace> {
  return createOrResetDemoWorkspace();
}

export async function resetDemoWedding(): Promise<WeddingWorkspace> {
  return createOrResetDemoWorkspace();
}

export async function removeWorkspace(workspaceId: string): Promise<void> {
  await deleteWorkspaceCascade(workspaceId);
}

export { DEMO_WORKSPACE_ID };
