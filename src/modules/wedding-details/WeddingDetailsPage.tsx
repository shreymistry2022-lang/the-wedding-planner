import React, { useEffect, useState } from 'react';
import { Save, Check, Camera, Upload, Trash2, Star, Heart } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { useActiveWorkspace } from '@/hooks/useWorkspaceData';
import { updateWeddingWorkspace } from '@/database/repositories/workspaceRepo';
import { Card, PageHeader, Button, Input, Select, Textarea } from '@/components/common/UI';
import { processLocalImageFile } from '@/utils/image';
import { generateId } from '@/utils/id';
import { ALL_CURRENCIES } from '@/utils/currencies';
import type { CouplePhoto, CurrencyCode } from '@/types/wedding';

export function WeddingDetailsPage() {
  const workspace = useActiveWorkspace();
  const runMutation = useAppStore((s) => s.runMutation);

  const [form, setForm] = useState({
    title: '',
    coupleFirstName: '',
    partnerFirstName: '',
    weddingDate: '',
    weddingTimeZone: 'UTC',
    venue: '',
    location: '',
    style: '',
    theme: '',
    weddingType: '',
    currency: 'USD' as CurrencyCode,
    estimatedBudget: 0,
    guestTarget: 0,
    notes: '',
    preferences: '',
  });
  const [savedToast, setSavedToast] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  useEffect(() => {
    if (!workspace) return;
    setForm({
      title: workspace.title,
      coupleFirstName: workspace.coupleFirstName,
      partnerFirstName: workspace.partnerFirstName,
      weddingDate: workspace.weddingDate,
      weddingTimeZone: workspace.weddingTimeZone || 'UTC',
      venue: workspace.venue,
      location: workspace.location,
      style: workspace.style,
      theme: workspace.theme,
      weddingType: workspace.weddingType,
      currency: workspace.currency,
      estimatedBudget: workspace.estimatedBudget,
      guestTarget: workspace.guestTarget,
      notes: workspace.notes,
      preferences: workspace.preferences,
    });
  }, [workspace]);

  if (!workspace) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await runMutation(() =>
      updateWeddingWorkspace(workspace.id, {
        ...form,
        estimatedBudget: Number(form.estimatedBudget) || 0,
        guestTarget: Number(form.guestTarget) || 0,
      })
    );
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  const handlePortraitUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    try {
      const dataUrl = await processLocalImageFile(file, 900, 0.85);
      await runMutation(() =>
        updateWeddingWorkspace(workspace.id, { couplePhotoDataUrl: dataUrl })
      );
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Failed to upload photo.');
    }
    e.target.value = '';
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setPhotoError(null);
    try {
      const newPhotos: CouplePhoto[] = [];
      for (const file of files.slice(0, 6)) {
        const dataUrl = await processLocalImageFile(file, 1200, 0.84);
        newPhotos.push({
          id: generateId('cph'),
          dataUrl,
          caption: file.name.replace(/\.[^.]+$/, ''),
        });
      }
      const existing = workspace.coupleGallery || [];
      await runMutation(() =>
        updateWeddingWorkspace(workspace.id, {
          coupleGallery: [...existing, ...newPhotos],
          couplePhotoDataUrl: workspace.couplePhotoDataUrl || newPhotos[0]?.dataUrl,
        })
      );
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Failed to upload gallery photos.');
    }
    e.target.value = '';
  };

  const removeGalleryPhoto = async (photoId: string) => {
    const next = (workspace.coupleGallery || []).filter((p) => p.id !== photoId);
    await runMutation(() => updateWeddingWorkspace(workspace.id, { coupleGallery: next }));
  };

  const setAsCoverPortrait = async (dataUrl: string) => {
    await runMutation(() =>
      updateWeddingWorkspace(workspace.id, { couplePhotoDataUrl: dataUrl })
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Wedding Details"
        subtitle="Manage couple details, wedding photos, date, venue, theme, and key targets."
      />

      {/* Couple Portrait & Photo Gallery */}
      <Card className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg font-semibold text-espresso">
              Couple Portrait & Photo Gallery
            </h2>
            <p className="text-xs text-warm-grey">
              Add your engagement or couple photos. Saved locally in IndexedDB and included in backups.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-champagne bg-ivory text-xs font-medium text-espresso hover:bg-dusty-rose/30 cursor-pointer transition-colors">
              <Camera className="w-3.5 h-3.5" />
              {workspace.couplePhotoDataUrl ? 'Change Main Portrait' : 'Upload Main Portrait'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePortraitUpload}
                className="hidden"
              />
            </label>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-espresso text-cream text-xs font-medium hover:bg-espresso/90 cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5" />
              Add Gallery Photos
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleGalleryUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {photoError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            {photoError}
          </div>
        )}

        <div className="flex flex-col md:flex-row gap-5 items-start">
          {/* Main Portrait */}
          <div className="w-full md:w-52 shrink-0 space-y-2">
            <div className="aspect-[4/5] rounded-2xl border-2 border-champagne/70 bg-ivory overflow-hidden flex items-center justify-center relative shadow-editorial">
              {workspace.couplePhotoDataUrl ? (
                <>
                  <img
                    src={workspace.couplePhotoDataUrl}
                    alt={`${workspace.coupleFirstName} & ${workspace.partnerFirstName}`}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      runMutation(() =>
                        updateWeddingWorkspace(workspace.id, { couplePhotoDataUrl: undefined })
                      )
                    }
                    title="Remove portrait"
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-cream/90 text-espresso hover:text-red-700 shadow-sm"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <div className="text-center p-4 space-y-1.5">
                  <Heart className="w-7 h-7 text-champagne mx-auto" />
                  <p className="text-xs font-medium text-espresso">Main Portrait</p>
                  <p className="text-[11px] text-warm-grey">Featured on your Dashboard</p>
                </div>
              )}
            </div>
          </div>

          {/* Gallery Grid */}
          <div className="flex-1 w-full">
            {(workspace.coupleGallery || []).length === 0 ? (
              <div className="h-full min-h-[180px] rounded-2xl border border-dashed border-champagne/70 bg-ivory/60 flex flex-col items-center justify-center p-6 text-center">
                <Camera className="w-6 h-6 text-warm-grey mb-2" />
                <p className="text-sm font-medium text-espresso">No couple gallery photos yet</p>
                <p className="text-xs text-warm-grey mt-1 max-w-sm">
                  Upload engagement photos, venue visits, or favorite moments together.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {(workspace.coupleGallery || []).map((photo) => {
                  const isCover = workspace.couplePhotoDataUrl === photo.dataUrl;
                  return (
                    <div
                      key={photo.id}
                      className="group relative aspect-square rounded-xl overflow-hidden border border-champagne/60 bg-ivory"
                    >
                      <img
                        src={photo.dataUrl}
                        alt={photo.caption || 'Couple photo'}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/60 to-transparent flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => setAsCoverPortrait(photo.dataUrl)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-cream/95 text-[10px] font-medium text-espresso"
                        >
                          <Star className="w-3 h-3" />
                          {isCover ? 'Portrait' : 'Set Portrait'}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeGalleryPhoto(photo.id)}
                          className="p-1 rounded bg-cream/95 text-red-700"
                          title="Delete photo"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </Card>

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <h2 className="font-serif text-lg font-semibold text-espresso mb-4">Couple & Title</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Partner 1 First Name"
              value={form.coupleFirstName}
              onChange={(e) => setForm({ ...form, coupleFirstName: e.target.value })}
              required
            />
            <Input
              label="Partner 2 First Name"
              value={form.partnerFirstName}
              onChange={(e) => setForm({ ...form, partnerFirstName: e.target.value })}
              required
            />
            <Input
              label="Wedding Workspace Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
        </Card>

        <Card>
          <h2 className="font-serif text-lg font-semibold text-espresso mb-4">
            Date, Time Zone & Location
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Input
              label="Wedding Date"
              type="date"
              value={form.weddingDate}
              onChange={(e) => setForm({ ...form, weddingDate: e.target.value })}
            />
            <Input
              label="Time Zone"
              value={form.weddingTimeZone}
              onChange={(e) => setForm({ ...form, weddingTimeZone: e.target.value })}
              placeholder="e.g., America/New_York"
            />
            <Input
              label="Primary Venue"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              placeholder="Venue name"
            />
            <Input
              label="City / Location"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="City, State/Country"
            />
          </div>
          <p className="mt-2 text-xs text-warm-grey">
            Dates are stored as exact calendar dates (YYYY-MM-DD) so UTC time zone offsets never
            shift your wedding date.
          </p>
        </Card>

        <Card>
          <h2 className="font-serif text-lg font-semibold text-espresso mb-4">
            Style, Budget & Targets
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Input
              label="Wedding Style"
              value={form.style}
              onChange={(e) => setForm({ ...form, style: e.target.value })}
              placeholder="e.g., Classic Editorial Garden"
            />
            <Input
              label="Color Palette / Theme"
              value={form.theme}
              onChange={(e) => setForm({ ...form, theme: e.target.value })}
              placeholder="e.g., Warm Ivory & Champagne"
            />
            <Input
              label="Wedding Type"
              value={form.weddingType}
              onChange={(e) => setForm({ ...form, weddingType: e.target.value })}
            />
            <Select
              label="Currency"
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value as CurrencyCode })}
            >
              {ALL_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </option>
              ))}
            </Select>
            <Input
              label="Estimated Total Budget"
              type="number"
              min="0"
              value={form.estimatedBudget}
              onChange={(e) => setForm({ ...form, estimatedBudget: Number(e.target.value) })}
            />
            <Input
              label="Target Guest Count"
              type="number"
              min="0"
              value={form.guestTarget}
              onChange={(e) => setForm({ ...form, guestTarget: Number(e.target.value) })}
            />
          </div>
        </Card>

        <Card>
          <h2 className="font-serif text-lg font-semibold text-espresso mb-4">
            Notes & Important Preferences
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Textarea
              label="Important Preferences"
              rows={4}
              value={form.preferences}
              onChange={(e) => setForm({ ...form, preferences: e.target.value })}
              placeholder="Ceremony preferences, rain backup plan, key priorities..."
            />
            <Textarea
              label="General Wedding Notes"
              rows={4}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Additional notes for your wedding workspace..."
            />
          </div>
        </Card>

        <div className="flex items-center justify-end gap-3">
          {savedToast && (
            <span className="inline-flex items-center gap-1.5 text-sm text-emerald-800 font-medium">
              <Check className="w-4 h-4" /> Wedding details saved
            </span>
          )}
          <Button type="submit">
            <Save className="w-4 h-4" /> Save Wedding Details
          </Button>
        </div>
      </form>
    </div>
  );
}
