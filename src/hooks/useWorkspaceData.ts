import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';

export function useAllWorkspaces() {
  return useLiveQuery(() => db.workspaces.orderBy('updatedAt').reverse().toArray(), []) ?? [];
}

export function useActiveWorkspace() {
  const activeId = useAppStore((s) => s.preferences.activeWorkspaceId);
  return useLiveQuery(
    () => (activeId ? db.workspaces.get(activeId) : undefined),
    [activeId]
  );
}

export function useWorkspaceBundle(workspaceId: string | null | undefined) {
  const workspace = useLiveQuery(
    () => (workspaceId ? db.workspaces.get(workspaceId) : undefined),
    [workspaceId]
  );
  const budgetCategories =
    useLiveQuery(
      () =>
        workspaceId
          ? db.budgetCategories.where('workspaceId').equals(workspaceId).sortBy('sortOrder')
          : [],
      [workspaceId]
    ) ?? [];
  const expenses =
    useLiveQuery(
      () =>
        workspaceId ? db.expenses.where('workspaceId').equals(workspaceId).toArray() : [],
      [workspaceId]
    ) ?? [];
  const payments =
    useLiveQuery(
      () =>
        workspaceId ? db.payments.where('workspaceId').equals(workspaceId).toArray() : [],
      [workspaceId]
    ) ?? [];
  const households =
    useLiveQuery(
      () =>
        workspaceId ? db.households.where('workspaceId').equals(workspaceId).toArray() : [],
      [workspaceId]
    ) ?? [];
  const guests =
    useLiveQuery(
      () =>
        workspaceId ? db.guests.where('workspaceId').equals(workspaceId).toArray() : [],
      [workspaceId]
    ) ?? [];
  const tasks =
    useLiveQuery(
      () => (workspaceId ? db.tasks.where('workspaceId').equals(workspaceId).toArray() : []),
      [workspaceId]
    ) ?? [];
  const vendors =
    useLiveQuery(
      () =>
        workspaceId ? db.vendors.where('workspaceId').equals(workspaceId).toArray() : [],
      [workspaceId]
    ) ?? [];
  const events =
    useLiveQuery(
      () =>
        workspaceId ? db.events.where('workspaceId').equals(workspaceId).sortBy('date') : [],
      [workspaceId]
    ) ?? [];
  const seatingRooms =
    useLiveQuery(
      () =>
        workspaceId ? db.seatingRooms.where('workspaceId').equals(workspaceId).toArray() : [],
      [workspaceId]
    ) ?? [];
  const seatingTables =
    useLiveQuery(
      () =>
        workspaceId ? db.seatingTables.where('workspaceId').equals(workspaceId).toArray() : [],
      [workspaceId]
    ) ?? [];
  const shoppingItems =
    useLiveQuery(
      () =>
        workspaceId ? db.shoppingItems.where('workspaceId').equals(workspaceId).toArray() : [],
      [workspaceId]
    ) ?? [];
  const contacts =
    useLiveQuery(
      () =>
        workspaceId ? db.contacts.where('workspaceId').equals(workspaceId).toArray() : [],
      [workspaceId]
    ) ?? [];
  const moodboards =
    useLiveQuery(
      () =>
        workspaceId ? db.moodboards.where('workspaceId').equals(workspaceId).toArray() : [],
      [workspaceId]
    ) ?? [];
  const moodboardItems =
    useLiveQuery(
      () =>
        workspaceId
          ? db.moodboardItems.where('workspaceId').equals(workspaceId).toArray()
          : [],
      [workspaceId]
    ) ?? [];
  const documents =
    useLiveQuery(
      () =>
        workspaceId ? db.documents.where('workspaceId').equals(workspaceId).toArray() : [],
      [workspaceId]
    ) ?? [];

  return {
    workspace,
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
  };
}
