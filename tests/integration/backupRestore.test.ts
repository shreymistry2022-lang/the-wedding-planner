import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '@/database/db';
import { createWeddingWorkspace } from '@/database/repositories/workspaceRepo';
import { exportBackup } from '@/services/backup/backupService';
import { inspectBackupJson, restoreBackup } from '@/services/restore/restoreService';

describe('Backup & Restore System Integration', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('exports a verified backup and restores it cleanly', async () => {
    const ws = await createWeddingWorkspace({
      coupleFirstName: 'Clara',
      partnerFirstName: 'Julian',
      weddingDate: '2027-06-12',
      estimatedBudget: 40000,
    });

    await db.guests.put({
      id: 'gst_test_1',
      workspaceId: ws.id,
      firstName: 'Nora',
      lastName: 'Vance',
      group: 'mutual',
      ageGroup: 'adult',
      invitationStatus: 'sent',
      rsvpStatus: 'attending',
      plusOneAllowed: false,
      vip: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });

    const exported = await exportBackup(ws.id);
    expect(exported.verified).toBe(true);
    expect(exported.recordCount).toBeGreaterThan(5);

    const inspection = inspectBackupJson(exported.jsonString, exported.sizeBytes);
    expect(inspection.valid).toBe(true);
    expect(inspection.weddingNames).toContain('Clara & Julian');

    // Clear DB and restore
    await db.workspaces.clear();
    await db.guests.clear();

    const restored = await restoreBackup(inspection.payload!, { mode: 'replace' });
    expect(restored.success).toBe(true);

    const wsAfter = await db.workspaces.get(ws.id);
    const guestAfter = await db.guests.get('gst_test_1');
    expect(wsAfter?.coupleFirstName).toBe('Clara');
    expect(guestAfter?.firstName).toBe('Nora');
  });

  it('rejects invalid JSON without touching existing database', async () => {
    const ws = await createWeddingWorkspace({
      coupleFirstName: 'Ava',
      partnerFirstName: 'Liam',
    });

    const bad = inspectBackupJson('{not valid json', 100);
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThan(0);

    const stillThere = await db.workspaces.get(ws.id);
    expect(stillThere?.coupleFirstName).toBe('Ava');
  });

  it('rejects incompatible backup identifier', () => {
    const wrongApp = JSON.stringify({
      appIdentifier: 'SOME_OTHER_APP',
      backupFormatVersion: 1,
      exportedAt: '2026-01-01',
      scope: 'single_workspace',
      workspaces: [],
      data: {},
    });
    const res = inspectBackupJson(wrongApp, wrongApp.length);
    expect(res.valid).toBe(false);
    expect(res.errors[0]).toContain('Unrecognized backup file');
  });

  it('handles merge restore with keep_newer conflict strategy', async () => {
    const ws = await createWeddingWorkspace({
      coupleFirstName: 'Maya',
      partnerFirstName: 'Noah',
    });

    await db.guests.put({
      id: 'gst_merge_1',
      workspaceId: ws.id,
      firstName: 'UpdatedName',
      lastName: 'Guest',
      group: 'mutual',
      ageGroup: 'adult',
      invitationStatus: 'sent',
      rsvpStatus: 'attending',
      plusOneAllowed: false,
      vip: false,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2027-01-01T00:00:00.000Z', // Newer!
    });

    const olderBackup = await exportBackup(ws.id);
    // Simulate older timestamp in backup payload
    const guestInPayload = olderBackup.payload.data.guests.find((g) => g.id === 'gst_merge_1')!;
    guestInPayload.firstName = 'OlderName';
    guestInPayload.updatedAt = '2026-02-01T00:00:00.000Z';

    const mergeRes = await restoreBackup(olderBackup.payload, {
      mode: 'merge',
      conflictStrategy: 'keep_newer',
    });
    expect(mergeRes.success).toBe(true);
    const guestNow = await db.guests.get('gst_merge_1');
    expect(guestNow?.firstName).toBe('UpdatedName');
  });
});
