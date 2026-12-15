import React, { useState } from 'react';
import {
  Download,
  Upload,
  ShieldCheck,
  Database,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Plus,
  Palette,
  Moon,
  Sun,
} from 'lucide-react';
import {
  COLOR_THEMES,
  DEFAULT_CUSTOM_SWATCHES,
  getThemeById,
  type ThemeId,
  type ThemeSwatches,
} from '@/styles/themes';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import {
  DEMO_WORKSPACE_ID,
  loadDemoWedding,
  removeWorkspace,
  resetDemoWedding,
} from '@/database/repositories/workspaceRepo';
import { useAppStore } from '@/store/useAppStore';
import { useActiveWorkspace, useAllWorkspaces } from '@/hooks/useWorkspaceData';
import {
  Card,
  PageHeader,
  Button,
  Badge,
  Select,
  ConfirmDialog,
} from '@/components/common/UI';
import { formatBytes } from '@/utils/format';
import { formatLocalDate } from '@/utils/date';
import { ALL_CURRENCIES } from '@/utils/currencies';
import { updateWeddingWorkspace } from '@/database/repositories/workspaceRepo';
import { IS_DEMO_SITE } from '@/config/appMode';
import { exportBackup, triggerJsonDownload } from '@/services/backup/backupService';
import {
  inspectBackupJson,
  restoreBackup,
  type BackupInspectionResult,
  type MergeConflictStrategy,
  type RestoreMode,
  type RestoreResult,
} from '@/services/restore/restoreService';
import type { DateFormatOption } from '@/types/wedding';

export function SettingsPage({ onNewWedding }: { onNewWedding: () => void }) {
  const workspace = useActiveWorkspace();
  const allWorkspaces = useAllWorkspaces();
  const preferences = useAppStore((s) => s.preferences);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const setActiveWorkspace = useAppStore((s) => s.setActiveWorkspace);
  const storageUsageBytes = useAppStore((s) => s.storageUsageBytes);
  const storageQuotaBytes = useAppStore((s) => s.storageQuotaBytes);
  const refreshStorageInfo = useAppStore((s) => s.refreshStorageInfo);
  const runMutation = useAppStore((s) => s.runMutation);
  const eraseAllData = useAppStore((s) => s.eraseAllData);
  const openDemoUpgradeModal = useAppStore((s) => s.openDemoUpgradeModal);

  const backupHistory =
    useLiveQuery(() => db.backupHistory.orderBy('exportedAt').reverse().toArray(), []) ?? [];

  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [inspection, setInspection] = useState<BackupInspectionResult | null>(null);
  const [restoreMode, setRestoreMode] = useState<RestoreMode>('replace');
  const [conflictStrategy, setConflictStrategy] =
    useState<MergeConflictStrategy>('keep_newer');
  const [restoreResult, setRestoreResult] = useState<RestoreResult | null>(null);
  const [confirmRestoreOpen, setConfirmRestoreOpen] = useState(false);
  const [confirmEraseAllOpen, setConfirmEraseAllOpen] = useState(false);
  const [deleteWsTarget, setDeleteWsTarget] = useState<{ id: string; title: string } | null>(null);
  const hasDemoWorkspace = allWorkspaces.some((w) => w.id === DEMO_WORKSPACE_ID);

  const handleExportSingle = async () => {
    if (IS_DEMO_SITE) {
      openDemoUpgradeModal('Download Full Wedding Backup');
      return;
    }
    if (!workspace) return;
    const res = await exportBackup(workspace.id);
    triggerJsonDownload(res.filename, res.jsonString);
    await updatePreferences({
      lastBackupAt: res.payload.exportedAt,
      lastBackupFilename: res.filename,
    });
    setExportStatus(
      `Exported & verified "${res.filename}" (${res.recordCount} records, ${formatBytes(
        res.sizeBytes
      )}).`
    );
  };

  const handleExportAll = async () => {
    const res = await exportBackup(undefined);
    triggerJsonDownload(res.filename, res.jsonString);
    await updatePreferences({
      lastBackupAt: res.payload.exportedAt,
      lastBackupFilename: res.filename,
    });
    setExportStatus(
      `Exported all workspaces to "${res.filename}" (${res.recordCount} records, ${formatBytes(
        res.sizeBytes
      )}).`
    );
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (IS_DEMO_SITE) {
      e.target.value = '';
      openDemoUpgradeModal('Upload & Restore Backup');
      return;
    }
    setRestoreResult(null);
    const text = await file.text();
    const res = inspectBackupJson(text, file.size);
    setInspection(res);
    e.target.value = '';
  };

  const executeRestore = async () => {
    if (!inspection?.valid || !inspection.payload) return;
    const res = await restoreBackup(inspection.payload, {
      mode: restoreMode,
      targetWorkspaceId: workspace?.id,
      conflictStrategy,
    });
    setRestoreResult(res);
    if (res.success && res.restoredWorkspaceIds[0]) {
      await setActiveWorkspace(res.restoredWorkspaceIds[0]);
      await refreshStorageInfo();
    }
    setInspection(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Data Management"
        subtitle="Backup & restore your wedding data, manage multiple workspaces, and customize preferences."
      />

      {/* Mandatory Data Storage Warning */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-champagne/25 border border-champagne text-sm text-espresso">
        <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold">Local Browser Storage Notice</p>
          <p className="text-xs text-espresso/85 leading-relaxed">
            Your wedding information is stored in this browser on this device. Clearing browser
            data, losing the device, or browser storage restrictions can result in data loss. Export
            regular backups to protect your information.
          </p>
        </div>
      </div>

      {/* Backup & Restore Section */}
      <Card className="space-y-5">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 text-espresso" />
          <h2 className="font-serif text-xl font-semibold text-espresso">
            Data Management · Backup & Restore
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Export */}
          <div className="p-4 rounded-xl bg-ivory border border-champagne/50 space-y-3">
            <h3 className="font-serif text-base font-semibold">A. Export Backup</h3>
            <p className="text-xs text-warm-grey">
              Generates a verified JSON backup containing all wedding records, seating charts,
              expenses, guests, and locally stored attachments.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={handleExportSingle} disabled={!workspace}>
                <Download className="w-4 h-4" />
                Download Full Wedding Backup
              </Button>
              {allWorkspaces.length > 1 && (
                <Button variant="outline" onClick={handleExportAll}>
                  Export All Workspaces
                </Button>
              )}
            </div>
            {exportStatus && (
              <p className="text-xs text-emerald-800 flex items-center gap-1.5 pt-1">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {exportStatus}
              </p>
            )}
          </div>

          {/* Import */}
          <div className="p-4 rounded-xl bg-ivory border border-champagne/50 space-y-3">
            <h3 className="font-serif text-base font-semibold">B. Upload & Restore Backup</h3>
            <p className="text-xs text-warm-grey">
              Select a previously exported JSON backup. Every file is validated before modifying
              your existing database.
            </p>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cream border border-champagne text-sm font-medium text-espresso hover:bg-dusty-rose/30 cursor-pointer transition-colors">
              <Upload className="w-4 h-4" />
              Upload Backup File
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileSelected}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Inspection Preview */}
        {inspection && (
          <div
            className={`p-4 rounded-xl border space-y-3 ${
              inspection.valid
                ? 'bg-cream border-champagne'
                : 'bg-red-50 border-red-200'
            }`}
          >
            {!inspection.valid ? (
              <div className="space-y-1.5 text-xs text-red-800">
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> Invalid Backup File
                </p>
                {inspection.errors.map((err, i) => (
                  <p key={i}>{err}</p>
                ))}
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm text-espresso">
                      Backup Verified: {inspection.weddingNames.join(', ')}
                    </p>
                    <p className="text-xs text-warm-grey">
                      Exported {inspection.exportedAt?.slice(0, 10)} · {inspection.totalRecords}{' '}
                      total records
                    </p>
                  </div>
                  <Badge variant="sage">Valid Structure</Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <Select
                    label="Restore Mode"
                    value={restoreMode}
                    onChange={(e) => setRestoreMode(e.target.value as RestoreMode)}
                  >
                    <option value="replace">
                      Replace Existing Data (creates safety backup first)
                    </option>
                    <option value="merge">Merge Data (keep existing & resolve conflicts)</option>
                  </Select>

                  {restoreMode === 'merge' && (
                    <Select
                      label="Conflict Resolution"
                      value={conflictStrategy}
                      onChange={(e) =>
                        setConflictStrategy(e.target.value as MergeConflictStrategy)
                      }
                    >
                      <option value="keep_newer">Keep Newer Record (Recommended)</option>
                      <option value="skip_existing">Skip Existing Records</option>
                      <option value="overwrite_all">Overwrite With Backup</option>
                    </Select>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="outline" size="sm" onClick={() => setInspection(null)}>
                    Cancel
                  </Button>
                  <Button size="sm" onClick={() => setConfirmRestoreOpen(true)}>
                    Proceed With Restore
                  </Button>
                </div>
              </>
            )}
          </div>
        )}

        {restoreResult && (
          <div className="p-4 rounded-xl bg-sage/40 border border-sage text-xs text-espresso space-y-2">
            <p className="font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Restore Complete ({restoreResult.mode} mode)
            </p>
            <p>
              Added: {restoreResult.addedCount} · Updated: {restoreResult.updatedCount} · Skipped:{' '}
              {restoreResult.skippedCount} · Verified: {restoreResult.verifiedRecordCount} records.
            </p>
            {restoreResult.safetySnapshotJson && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  triggerJsonDownload(
                    `Safety-Snapshot-Before-Restore.json`,
                    restoreResult.safetySnapshotJson!
                  )
                }
              >
                Download Pre-Restore Safety Snapshot
              </Button>
            )}
          </div>
        )}

        {/* Backup History */}
        <div>
          <h3 className="font-serif text-base font-semibold mb-2">C. Local Backup History</h3>
          {backupHistory.length === 0 ? (
            <p className="text-xs text-warm-grey">
              No backup exports recorded on this device yet.
            </p>
          ) : (
            <div className="overflow-x-auto border border-champagne/40 rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-ivory text-warm-grey uppercase">
                  <tr>
                    <th className="px-3 py-2">Filename</th>
                    <th className="px-3 py-2">Workspace</th>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Size</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-champagne/30">
                  {backupHistory.slice(0, 8).map((b) => (
                    <tr key={b.id}>
                      <td className="px-3 py-2 font-medium">{b.filename}</td>
                      <td className="px-3 py-2 text-warm-grey">{b.workspaceName}</td>
                      <td className="px-3 py-2 text-warm-grey">
                        {formatLocalDate(b.exportedAt.slice(0, 10), preferences.dateFormat)}
                      </td>
                      <td className="px-3 py-2">{formatBytes(b.sizeBytes)}</td>
                      <td className="px-3 py-2">
                        <Badge variant="sage">{b.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>

      {/* Workspaces & Demo */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold">Wedding Workspaces</h2>
            <p className="text-xs text-warm-grey">
              Manage multiple separate weddings or explore the Emily & Michael demo workspace.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                const demo = await runMutation(() => loadDemoWedding());
                await setActiveWorkspace(demo.id);
              }}
            >
              <Sparkles className="w-3.5 h-3.5" /> Load Demo Wedding
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                const demo = await runMutation(() => resetDemoWedding());
                await setActiveWorkspace(demo.id);
              }}
            >
              <RefreshCw className="w-3.5 h-3.5" /> Reset Demo Data
            </Button>
            {hasDemoWorkspace && (
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  await runMutation(() => removeWorkspace(DEMO_WORKSPACE_ID));
                  const remaining = allWorkspaces.filter((w) => w.id !== DEMO_WORKSPACE_ID);
                  await setActiveWorkspace(remaining[0]?.id ?? null);
                }}
              >
                <Trash2 className="w-3.5 h-3.5" /> Remove Demo
              </Button>
            )}
            <Button
              variant="danger"
              size="sm"
              onClick={() => setConfirmEraseAllOpen(true)}
            >
              <Trash2 className="w-3.5 h-3.5" /> Erase All &amp; Start Fresh
            </Button>
            <Button
              size="sm"
              onClick={() =>
                IS_DEMO_SITE
                  ? openDemoUpgradeModal('Create New Private Wedding')
                  : onNewWedding()
              }
            >
              <Plus className="w-3.5 h-3.5" /> New Wedding
            </Button>
          </div>
        </div>

        <div className="divide-y divide-champagne/30 border border-champagne/40 rounded-xl">
          {allWorkspaces.map((ws) => (
            <div key={ws.id} className="p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-medium text-sm">
                  {ws.title}{' '}
                  {ws.id === workspace?.id && <Badge variant="espresso">Active</Badge>}{' '}
                  {ws.isDemo && <Badge variant="champagne">Demo</Badge>}
                </p>
                <p className="text-xs text-warm-grey">
                  {ws.weddingDate || 'No date'} · {ws.currency}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {ws.id !== workspace?.id && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveWorkspace(ws.id)}
                  >
                    Switch
                  </Button>
                )}
                {allWorkspaces.length > 1 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteWsTarget({ id: ws.id, title: ws.title })}
                  >
                    <Trash2 className="w-4 h-4 text-warm-grey hover:text-red-700" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Color Combination & Theme */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-espresso" />
            <div>
              <h2 className="font-serif text-lg font-semibold">Color Combination & Theme</h2>
              <p className="text-xs text-warm-grey">
                Customize the overall editorial palette and light/dark appearance.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => updatePreferences({ darkMode: !preferences.darkMode })}
          >
            {preferences.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {preferences.darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          </Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {COLOR_THEMES.map((t) => {
            const active = (preferences.themeId || 'classic_editorial') === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => updatePreferences({ themeId: t.id as ThemeId })}
                className={`text-left p-3.5 rounded-xl border transition-all ${
                  active
                    ? 'border-espresso bg-ivory ring-2 ring-champagne'
                    : 'border-champagne/50 bg-cream hover:bg-ivory/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-serif text-sm font-semibold text-espresso">{t.name}</span>
                  {active && <Badge variant="espresso">Active</Badge>}
                </div>
                <div className="flex items-center gap-1.5 mb-2">
                  {Object.values(t.swatches).map((hex, i) => (
                    <span
                      key={i}
                      className="w-5 h-5 rounded-full border border-espresso/15 shadow-sm"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-warm-grey">{t.description}</p>
              </button>
            );
          })}
        </div>

        {/* Custom Color Palette Builder */}
        <div className="p-4 rounded-xl bg-ivory border border-champagne/60 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif text-base font-semibold text-espresso flex items-center gap-2">
                Custom Color Palette
                {preferences.themeId === 'custom' && <Badge variant="espresso">Active</Badge>}
              </h3>
              <p className="text-xs text-warm-grey">
                Pick your own colors below — updates every page and chart live.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const base = getThemeById(
                    preferences.themeId === 'custom' ? 'classic_editorial' : preferences.themeId
                  ).swatches;
                  updatePreferences({
                    themeId: 'custom',
                    customThemeColors: { ...base },
                  });
                }}
              >
                Copy Current Preset
              </Button>
              {preferences.themeId !== 'custom' && (
                <Button
                  size="sm"
                  onClick={() =>
                    updatePreferences({
                      themeId: 'custom',
                      customThemeColors: preferences.customThemeColors || DEFAULT_CUSTOM_SWATCHES,
                    })
                  }
                >
                  Apply Custom Palette
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {(
              [
                { key: 'ivory', label: 'Background' },
                { key: 'cream', label: 'Cards & Sidebar' },
                { key: 'espresso', label: 'Text & Buttons' },
                { key: 'champagne', label: 'Accent & Borders' },
                { key: 'dustyRose', label: 'Soft Highlight' },
                { key: 'sage', label: 'Success / Sage' },
                { key: 'warmGrey', label: 'Muted Text' },
              ] as { key: keyof ThemeSwatches; label: string }[]
            ).map(({ key, label }) => {
              const currentColors =
                preferences.customThemeColors ||
                getThemeById(preferences.themeId).swatches;
              const value = currentColors[key];
              return (
                <label
                  key={key}
                  className="flex flex-col gap-1.5 p-2.5 rounded-xl bg-cream border border-champagne/50 cursor-pointer hover:border-espresso/50 transition-colors"
                >
                  <span className="text-[11px] font-medium text-espresso">{label}</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={value}
                      onChange={(e) => {
                        const nextSwatches: ThemeSwatches = {
                          ...currentColors,
                          [key]: e.target.value,
                        };
                        updatePreferences({
                          themeId: 'custom',
                          customThemeColors: nextSwatches,
                        });
                      }}
                      className="w-8 h-8 rounded-lg border border-champagne cursor-pointer bg-transparent p-0"
                    />
                    <span className="text-[11px] font-mono text-warm-grey uppercase">
                      {value}
                    </span>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      </Card>

      {/* App Preferences & Storage Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <h2 className="font-serif text-lg font-semibold">Application Preferences</h2>
          {workspace && (
            <Select
              label="Active Wedding Currency"
              value={workspace.currency}
              onChange={(e) =>
                runMutation(() =>
                  updateWeddingWorkspace(workspace.id, { currency: e.target.value })
                )
              }
            >
              {ALL_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </option>
              ))}
            </Select>
          )}
          <Select
            label="Date Display Format"
            value={preferences.dateFormat}
            onChange={(e) =>
              updatePreferences({ dateFormat: e.target.value as DateFormatOption })
            }
          >
            <option value="MM/dd/yyyy">MM/DD/YYYY (US)</option>
            <option value="dd/MM/yyyy">DD/MM/YYYY (UK/EU)</option>
            <option value="yyyy-MM-dd">YYYY-MM-DD (ISO)</option>
          </Select>
          <Select
            label="First Day of Week"
            value={String(preferences.firstDayOfWeek)}
            onChange={(e) =>
              updatePreferences({ firstDayOfWeek: Number(e.target.value) as 0 | 1 })
            }
          >
            <option value="0">Sunday</option>
            <option value="1">Monday</option>
          </Select>
        </Card>

        <Card className="space-y-3">
          <h2 className="font-serif text-lg font-semibold">Offline Desktop App &amp; About</h2>
          <div className="text-xs space-y-1.5 text-warm-grey">
            <p>
              <strong>Application:</strong> THE WEDDING PLANNER · Version 1.0.0
            </p>
            <p>
              <strong>Storage Engine:</strong> Local IndexedDB (Dexie.js)
            </p>
            <p>
              <strong>Estimated Usage:</strong> {formatBytes(storageUsageBytes)}
              {storageQuotaBytes > 0 ? ` of ${formatBytes(storageQuotaBytes)} quota` : ''}
            </p>
            <p>
              <strong>Privacy:</strong> 100% local-first. No personal wedding data is transmitted to
              external servers. Hosted demo and offline ZIP use separate browser storage origins —
              use Backup &amp; Restore to transfer data between devices or versions.
            </p>
          </div>
          <div className="pt-2">
            {IS_DEMO_SITE ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => openDemoUpgradeModal('Download Offline Desktop App (.ZIP)')}
              >
                <Download className="w-4 h-4" />
                Download Offline Desktop App (.ZIP)
              </Button>
            ) : (
              <a
                href="./downloads/The-Wedding-Planner-Offline.zip"
                download="The-Wedding-Planner-Offline.zip"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-espresso text-cream text-xs font-medium hover:bg-espresso/90 shadow-sm transition-colors"
              >
                <Download className="w-4 h-4" />
                Download Offline Desktop App (.ZIP)
              </a>
            )}
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmRestoreOpen}
        onClose={() => setConfirmRestoreOpen(false)}
        onConfirm={executeRestore}
        title="Confirm Backup Restore"
        message={
          restoreMode === 'replace'
            ? `This will replace the matching workspace(s) (${inspection?.weddingNames.join(
                ', '
              )}) with the uploaded backup. A pre-restore safety snapshot will be available to download.`
            : `This will merge records from "${inspection?.weddingNames.join(
                ', '
              )}" into your local database using "${conflictStrategy.replace('_', ' ')}" conflict handling.`
        }
        confirmLabel="Restore Now"
        danger={restoreMode === 'replace'}
      />

      <ConfirmDialog
        open={Boolean(deleteWsTarget)}
        onClose={() => setDeleteWsTarget(null)}
        onConfirm={async () => {
          if (!deleteWsTarget) return;
          await runMutation(() => removeWorkspace(deleteWsTarget.id));
          const remaining = allWorkspaces.filter((w) => w.id !== deleteWsTarget.id);
          await setActiveWorkspace(remaining[0]?.id ?? null);
        }}
        title="Delete Wedding Workspace"
        message={`Permanently delete "${deleteWsTarget?.title}" and all of its guests, budget, vendors, and seating data?`}
        confirmLabel="Delete Workspace"
      />

      <ConfirmDialog
        open={confirmEraseAllOpen}
        onClose={() => setConfirmEraseAllOpen(false)}
        onConfirm={async () => {
          await eraseAllData();
          await refreshStorageInfo();
        }}
        title="Erase All Data & Start Fresh"
        message="This will permanently delete ALL wedding workspaces, demo data, guests, budgets, vendors, photos, documents, and backup history on this device so you can start completely fresh. Export a backup first if you want to keep anything."
        confirmLabel="Erase Everything"
      />
    </div>
  );
}
