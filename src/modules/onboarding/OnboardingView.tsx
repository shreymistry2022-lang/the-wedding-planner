import React, { useState } from 'react';
import { Heart, Sparkles, ShieldCheck, Upload, ArrowRight } from 'lucide-react';
import { Button, Card, Input, Select } from '@/components/common/UI';
import { createWeddingWorkspace, loadDemoWedding } from '@/database/repositories/workspaceRepo';
import { useAppStore } from '@/store/useAppStore';
import type { CurrencyCode } from '@/types/wedding';
import { ALL_CURRENCIES } from '@/utils/currencies';
import { inspectBackupJson, restoreBackup } from '@/services/restore/restoreService';

export function OnboardingView({
  onComplete,
  canCancel,
  onCancel,
}: {
  onComplete: () => void;
  canCancel?: boolean;
  onCancel?: () => void;
}) {
  const setActiveWorkspace = useAppStore((s) => s.setActiveWorkspace);
  const runMutation = useAppStore((s) => s.runMutation);

  const [coupleFirstName, setCoupleFirstName] = useState('');
  const [partnerFirstName, setPartnerFirstName] = useState('');
  const [title, setTitle] = useState('');
  const [weddingDate, setWeddingDate] = useState('');
  const [location, setLocation] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [estimatedBudget, setEstimatedBudget] = useState('');
  const [weddingType, setWeddingType] = useState('Classic Celebration');
  const [guestTarget, setGuestTarget] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupleFirstName.trim() || !partnerFirstName.trim()) {
      setError('Please enter both partner first names to personalize your workspace.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const ws = await runMutation(() =>
        createWeddingWorkspace({
          coupleFirstName,
          partnerFirstName,
          title,
          weddingDate,
          location,
          currency,
          estimatedBudget: Number(estimatedBudget) || 0,
          weddingType,
          guestTarget: Number(guestTarget) || 0,
        })
      );
      await setActiveWorkspace(ws.id);
      onComplete();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create workspace.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoadDemo = async () => {
    setSubmitting(true);
    try {
      const demo = await runMutation(() => loadDemoWedding());
      await setActiveWorkspace(demo.id);
      onComplete();
    } finally {
      setSubmitting(false);
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      const inspection = inspectBackupJson(text, file.size);
      if (!inspection.valid || !inspection.payload) {
        setError(inspection.errors.join(' '));
        return;
      }
      const res = await restoreBackup(inspection.payload, { mode: 'replace' });
      if (res.success && res.restoredWorkspaceIds[0]) {
        await setActiveWorkspace(res.restoredWorkspaceIds[0]);
        onComplete();
      } else {
        setError(res.errors.join(' ') || 'Restore failed.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read backup file.');
    }
  };

  return (
    <div className="min-h-screen bg-ivory flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-3xl space-y-6">
        {/* Editorial Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-dusty-rose/50 border border-dusty-rose text-xs font-medium text-espresso">
            <Heart className="w-3.5 h-3.5" />
            Private · Offline-First · No Account Required
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-espresso tracking-tight">
            THE WEDDING PLANNER
          </h1>
          <p className="text-sm sm:text-base text-warm-grey max-w-xl mx-auto">
            Everything you need to plan your perfect day. Create your private wedding workspace
            stored securely in your browser on this device.
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Partner 1 First Name *"
                placeholder="e.g., Emily"
                value={coupleFirstName}
                onChange={(e) => setCoupleFirstName(e.target.value)}
                required
              />
              <Input
                label="Partner 2 First Name *"
                placeholder="e.g., Michael"
                value={partnerFirstName}
                onChange={(e) => setPartnerFirstName(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Wedding Title (optional)"
                placeholder="e.g., Emily & Michael's Wedding"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <Input
                label="Wedding Date (optional)"
                type="date"
                value={weddingDate}
                onChange={(e) => setWeddingDate(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Location / City (optional)"
                placeholder="e.g., Hudson Valley, New York"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
              <Select
                label="Wedding Type"
                value={weddingType}
                onChange={(e) => setWeddingType(e.target.value)}
              >
                <option value="Classic Celebration">Classic Celebration</option>
                <option value="Garden / Outdoor">Garden / Outdoor</option>
                <option value="Destination Wedding">Destination Wedding</option>
                <option value="Intimate / Elopement">Intimate / Elopement</option>
                <option value="Multi-Day / Cultural">Multi-Day / Cultural</option>
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Select
                label="Currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              >
                {ALL_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </Select>
              <Input
                label="Estimated Budget (optional)"
                type="number"
                min="0"
                step="100"
                placeholder="e.g., 35000"
                value={estimatedBudget}
                onChange={(e) => setEstimatedBudget(e.target.value)}
              />
              <Input
                label="Expected Guests (optional)"
                type="number"
                min="0"
                placeholder="e.g., 120"
                value={guestTarget}
                onChange={(e) => setGuestTarget(e.target.value)}
              />
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {error}
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleLoadDemo}
                  disabled={submitting}
                >
                  <Sparkles className="w-4 h-4" />
                  Load Demo Wedding
                </Button>
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-champagne bg-cream text-sm font-medium text-espresso hover:bg-ivory cursor-pointer transition-colors">
                  <Upload className="w-4 h-4" />
                  Restore Backup
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportBackup}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex items-center gap-2">
                {canCancel && onCancel && (
                  <Button type="button" variant="ghost" onClick={onCancel}>
                    Cancel
                  </Button>
                )}
                <Button type="submit" disabled={submitting} className="justify-center">
                  Create Wedding Workspace
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </form>
        </Card>

        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-cream/80 border border-champagne/40 text-xs text-warm-grey">
          <ShieldCheck className="w-4 h-4 text-espresso shrink-0 mt-0.5" />
          <p>
            <strong>Privacy & Storage Notice:</strong> Your wedding information is stored in this
            browser on this device. Clearing browser data, losing the device, or browser storage
            restrictions can result in data loss. Export regular backups from Settings to protect
            your information.
          </p>
        </div>
      </div>
    </div>
  );
}
