import React, { useState } from 'react';
import { Plus, Palette, Upload, Trash2 } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { useWorkspaceBundle } from '@/hooks/useWorkspaceData';
import {
  Card,
  PageHeader,
  Button,
  Badge,
  Modal,
  ConfirmDialog,
  Input,
  Select,
  Textarea,
  EmptyState,
} from '@/components/common/UI';
import { generateId } from '@/utils/id';
import { nowIso } from '@/utils/date';
import type { LocalAttachment, Moodboard, MoodboardItem } from '@/types/wedding';

const MOODBOARD_CATEGORIES = [
  'Color palette',
  'Flower inspiration',
  'Dress & attire inspiration',
  'Decoration inspiration',
  'Photography references',
  'Stationery & cake',
];

export function InspirationPage() {
  const activeWorkspaceId = useAppStore((s) => s.preferences.activeWorkspaceId);
  const runMutation = useAppStore((s) => s.runMutation);
  const { workspace, moodboards, moodboardItems } = useWorkspaceBundle(activeWorkspaceId);

  const attachments =
    useLiveQuery(
      () =>
        activeWorkspaceId
          ? db.attachments.where('workspaceId').equals(activeWorkspaceId).toArray()
          : [],
      [activeWorkspaceId]
    ) ?? [];

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteBoard, setDeleteBoard] = useState<Moodboard | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(MOODBOARD_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [colorsInput, setColorsInput] = useState('#F8F3ED, #E8D6D1, #D8C3A5, #D9DFD1');

  if (!workspace) return null;

  const getAttachmentUrl = (attachmentId?: string) =>
    attachments.find((a) => a.id === attachmentId)?.dataBase64;

  const handleCreateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const now = nowIso();
    const palette = colorsInput
      .split(',')
      .map((c) => c.trim())
      .filter((c) => /^#[0-9A-Fa-f]{3,8}$/.test(c));

    const board: Moodboard = {
      id: generateId('mb'),
      workspaceId: workspace.id,
      title: title.trim(),
      category,
      description: description.trim() || undefined,
      colorPalette: palette,
      createdAt: now,
      updatedAt: now,
    };
    await runMutation(() => db.moodboards.put(board));
    setTitle('');
    setDescription('');
    setModalOpen(false);
  };

  const handleUploadImage = async (moodboardId: string, file: File) => {
    if (!file.type.startsWith('image/')) return;
    if (file.size > 5 * 1024 * 1024) {
      alert('Please choose an image smaller than 5 MB for optimal local storage.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const now = nowIso();
      const attId = generateId('att');
      const att: LocalAttachment = {
        id: attId,
        workspaceId: workspace.id,
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        dataBase64: dataUrl,
        createdAt: now,
      };
      const item: MoodboardItem = {
        id: generateId('mbi'),
        workspaceId: workspace.id,
        moodboardId,
        title: file.name.replace(/\.[^.]+$/, ''),
        attachmentId: attId,
        createdAt: now,
      };
      await runMutation(async () => {
        await db.transaction('rw', [db.attachments, db.moodboardItems], async () => {
          await db.attachments.put(att);
          await db.moodboardItems.put(item);
        });
      });
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteItem = async (item: MoodboardItem) => {
    await runMutation(async () => {
      await db.transaction('rw', [db.attachments, db.moodboardItems], async () => {
        if (item.attachmentId) {
          await db.attachments.delete(item.attachmentId);
        }
        await db.moodboardItems.delete(item.id);
      });
    });
  };

  const handleDeleteBoard = async (board: Moodboard) => {
    await runMutation(async () => {
      const items = moodboardItems.filter((i) => i.moodboardId === board.id);
      await db.transaction('rw', [db.moodboards, db.moodboardItems, db.attachments], async () => {
        for (const it of items) {
          if (it.attachmentId) await db.attachments.delete(it.attachmentId);
          await db.moodboardItems.delete(it.id);
        }
        await db.moodboards.delete(board.id);
      });
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inspiration & Moodboards"
        subtitle="Curate local inspiration photos, floral ideas, attire references, and color palettes."
        actions={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> New Moodboard
          </Button>
        }
      />

      {moodboards.length === 0 ? (
        <EmptyState
          icon={<Palette className="w-6 h-6" />}
          title="No moodboards yet"
          description="Create moodboards for your color palette, florals, attire, and ceremony decor. All images are saved locally."
          action={
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="w-4 h-4" /> Create Moodboard
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {moodboards.map((board) => {
            const items = moodboardItems.filter((i) => i.moodboardId === board.id);
            return (
              <Card key={board.id} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <Badge variant="champagne">{board.category}</Badge>
                    <h2 className="font-serif text-xl font-semibold text-espresso mt-1.5">
                      {board.title}
                    </h2>
                    {board.description && (
                      <p className="text-sm text-warm-grey mt-1">{board.description}</p>
                    )}
                    {board.colorPalette.length > 0 && (
                      <div className="flex items-center gap-2 mt-3">
                        {board.colorPalette.map((hex, i) => (
                          <div key={i} className="flex items-center gap-1">
                            <span
                              className="w-6 h-6 rounded-full border border-espresso/20 shadow-sm"
                              style={{ backgroundColor: hex }}
                              title={hex}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-champagne bg-ivory text-xs font-medium text-espresso hover:bg-dusty-rose/30 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" /> Add Image
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUploadImage(board.id, f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteBoard(board)}
                      title="Delete moodboard"
                    >
                      <Trash2 className="w-4 h-4 text-warm-grey hover:text-red-700" />
                    </Button>
                  </div>
                </div>

                {items.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-2">
                    {items.map((item) => {
                      const src = getAttachmentUrl(item.attachmentId);
                      return (
                        <div
                          key={item.id}
                          className="group relative rounded-xl overflow-hidden border border-champagne/50 bg-ivory aspect-square"
                        >
                          {src && (
                            <img
                              src={src}
                              alt={item.title || 'Inspiration'}
                              className="w-full h-full object-cover"
                            />
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item)}
                            title="Remove image"
                            className="absolute top-2 right-2 p-1.5 rounded-full bg-cream/90 text-espresso opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-warm-grey py-4 text-center border border-dashed border-champagne/60 rounded-xl">
                    Upload local images (JPG, PNG, WEBP) to build this moodboard.
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Moodboard">
        <form onSubmit={handleCreateBoard} className="space-y-4">
          <Input
            label="Moodboard Title *"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Garden Ceremony Florals"
          />
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {MOODBOARD_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Input
            label="Color Palette Hex Codes (comma-separated)"
            value={colorsInput}
            onChange={(e) => setColorsInput(e.target.value)}
          />
          <Textarea
            label="Notes / Description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Moodboard</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteBoard)}
        onClose={() => setDeleteBoard(null)}
        onConfirm={() => (deleteBoard ? handleDeleteBoard(deleteBoard) : undefined)}
        title="Delete Moodboard"
        message={`Delete "${deleteBoard?.title}" and its attached images?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
