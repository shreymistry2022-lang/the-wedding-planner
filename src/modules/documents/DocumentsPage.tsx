import React, { useState } from 'react';
import { FileText, Upload, Download, Trash2, Eye, AlertTriangle } from 'lucide-react';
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
  Select,
  EmptyState,
} from '@/components/common/UI';
import { formatBytes } from '@/utils/format';
import { formatLocalDate, nowIso } from '@/utils/date';
import { generateId } from '@/utils/id';
import { IS_DEMO_SITE } from '@/config/appMode';
import type { DocumentRecord, LocalAttachment } from '@/types/wedding';

const DOC_CATEGORIES = [
  'Vendor contracts',
  'Receipts',
  'Venue documents',
  'Wedding confirmations',
  'Invitations',
  'Other',
];

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const MAX_DOC_BYTES = 10 * 1024 * 1024; // 10 MB per file

export function DocumentsPage() {
  const activeWorkspaceId = useAppStore((s) => s.preferences.activeWorkspaceId);
  const dateFormat = useAppStore((s) => s.preferences.dateFormat);
  const runMutation = useAppStore((s) => s.runMutation);
  const refreshStorageInfo = useAppStore((s) => s.refreshStorageInfo);
  const openDemoUpgradeModal = useAppStore((s) => s.openDemoUpgradeModal);
  const { workspace, documents } = useWorkspaceBundle(activeWorkspaceId);

  const [selectedCategory, setSelectedCategory] = useState(DOC_CATEGORIES[0]);
  const [filterCategory, setFilterCategory] = useState('all');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{ doc: DocumentRecord; dataUrl: string } | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<DocumentRecord | null>(null);

  if (!workspace) return null;

  const totalSize = documents.reduce((s, d) => s + d.sizeBytes, 0);
  const filtered = documents.filter((d) =>
    filterCategory === 'all' ? true : d.category === filterCategory
  );

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (IS_DEMO_SITE) {
      e.target.value = '';
      openDemoUpgradeModal('Document Vault Uploads');
      return;
    }
    setErrorMsg(null);

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setErrorMsg('Unsupported file type. Please upload PDF, JPG, PNG, or WEBP files.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_DOC_BYTES) {
      setErrorMsg('File exceeds the 10 MB per-document limit for browser IndexedDB storage.');
      e.target.value = '';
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
      const doc: DocumentRecord = {
        id: generateId('doc'),
        workspaceId: workspace.id,
        name: file.name,
        category: selectedCategory,
        mimeType: file.type,
        sizeBytes: file.size,
        attachmentId: attId,
        uploadedAt: now,
      };
      await runMutation(async () => {
        await db.transaction('rw', [db.attachments, db.documents], async () => {
          await db.attachments.put(att);
          await db.documents.put(doc);
        });
      });
      await refreshStorageInfo();
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePreview = async (doc: DocumentRecord) => {
    const att = await db.attachments.get(doc.attachmentId);
    if (!att) {
      setErrorMsg('Attachment data could not be found in local storage.');
      return;
    }
    setPreviewDoc({ doc, dataUrl: att.dataBase64 });
  };

  const handleDownload = async (doc: DocumentRecord) => {
    const att = await db.attachments.get(doc.attachmentId);
    if (!att) return;
    const a = document.createElement('a');
    a.href = att.dataBase64;
    a.download = doc.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDelete = async (doc: DocumentRecord) => {
    await runMutation(async () => {
      await db.transaction('rw', [db.documents, db.attachments], async () => {
        await db.attachments.delete(doc.attachmentId);
        await db.documents.delete(doc.id);
      });
    });
    await refreshStorageInfo();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Document Vault"
        subtitle="Store vendor contracts, receipts, and confirmations locally in IndexedDB."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-xs py-1.5"
            >
              {DOC_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-espresso text-cream text-xs font-medium hover:bg-espresso/90 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Upload Document
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={handleUpload}
                className="hidden"
              />
            </label>
          </div>
        }
      />

      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-ivory border border-champagne/60 text-xs text-warm-grey">
        <AlertTriangle className="w-4 h-4 text-espresso shrink-0 mt-0.5" />
        <span>
          Documents are stored locally in your browser ({documents.length} files ·{' '}
          {formatBytes(totalSize)} total). Large files increase backup size; remove unneeded files
          to conserve browser storage.
        </span>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
          {errorMsg}
        </div>
      )}

      <div>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-champagne/60 bg-white text-xs"
        >
          <option value="all">All Categories</option>
          {DOC_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-6 h-6" />}
          title="No documents stored"
          description="Upload PDF contracts, receipts, or venue confirmations (up to 10 MB each)."
        />
      ) : (
        <Card padding={false} className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory/80 border-b border-champagne/40 text-xs uppercase text-warm-grey">
              <tr>
                <th className="px-4 py-3">File Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Uploaded</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-champagne/30">
              {filtered.map((doc) => (
                <tr key={doc.id} className="hover:bg-ivory/40">
                  <td className="px-4 py-3 font-medium">{doc.name}</td>
                  <td className="px-4 py-3">
                    <Badge variant="ivory">{doc.category}</Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-warm-grey">{formatBytes(doc.sizeBytes)}</td>
                  <td className="px-4 py-3 text-xs text-warm-grey">
                    {formatLocalDate(doc.uploadedAt.slice(0, 10), dateFormat)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => handlePreview(doc)}
                        title="View"
                        className="p-1.5 rounded-lg hover:bg-ivory text-warm-grey hover:text-espresso"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownload(doc)}
                        title="Download"
                        className="p-1.5 rounded-lg hover:bg-ivory text-warm-grey hover:text-espresso"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(doc)}
                        title="Delete"
                        className="p-1.5 rounded-lg hover:bg-red-50 text-warm-grey hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.doc.name || 'Document Preview'}
        size="xl"
      >
        {previewDoc &&
          (previewDoc.doc.mimeType === 'application/pdf' ? (
            <iframe
              src={previewDoc.dataUrl}
              title={previewDoc.doc.name}
              className="w-full h-[65vh] rounded-lg border border-champagne/40"
            />
          ) : (
            <img
              src={previewDoc.dataUrl}
              alt={previewDoc.doc.name}
              className="max-h-[65vh] mx-auto rounded-lg"
            />
          ))}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => (deleteTarget ? handleDelete(deleteTarget) : undefined)}
        title="Delete Document"
        message={`Permanently delete "${deleteTarget?.name}" from local storage?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
