import React, { useState } from 'react';
import { Plus, Contact2, Phone, Mail, Edit2, Trash2 } from 'lucide-react';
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
import type { Contact } from '@/types/wedding';

const CONTACT_CATEGORIES = [
  "Bride's family",
  "Groom's family",
  'Bridesmaids',
  'Groomsmen',
  'Wedding party',
  'Coordinators',
  'Emergency contacts',
  'Transportation',
  'Other',
];

export function ContactsPage() {
  const activeWorkspaceId = useAppStore((s) => s.preferences.activeWorkspaceId);
  const runMutation = useAppStore((s) => s.runMutation);
  const { workspace, contacts } = useWorkspaceBundle(activeWorkspaceId);

  const [filterCat, setFilterCat] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null);

  const [form, setForm] = useState({
    name: '',
    category: 'Wedding party',
    role: '',
    phone: '',
    email: '',
    address: '',
    responsibilitiesText: '',
    notes: '',
  });

  if (!workspace) return null;

  const filtered = contacts.filter((c) =>
    filterCat === 'all' ? true : c.category === filterCat
  );

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      category: 'Wedding party',
      role: '',
      phone: '',
      email: '',
      address: '',
      responsibilitiesText: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (c: Contact) => {
    setEditing(c);
    setForm({
      name: c.name,
      category: c.category,
      role: c.role,
      phone: c.phone || '',
      email: c.email || '',
      address: c.address || '',
      responsibilitiesText: (c.responsibilities || []).join('\n'),
      notes: c.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = nowIso();
    const responsibilities = form.responsibilitiesText
      .split('\n')
      .map((r) => r.trim())
      .filter(Boolean);

    const record: Contact = {
      id: editing?.id || generateId('cnt'),
      workspaceId: workspace.id,
      name: form.name.trim(),
      category: form.category,
      role: form.role.trim(),
      phone: form.phone.trim() || undefined,
      email: form.email.trim() || undefined,
      address: form.address.trim() || undefined,
      responsibilities,
      notes: form.notes.trim() || undefined,
      createdAt: editing?.createdAt || now,
      updatedAt: now,
    };
    await runMutation(() => db.contacts.put(record));
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contacts & Wedding Party"
        subtitle="Directory of family, wedding party roles, coordinators, and emergency contacts."
        actions={
          <Button size="sm" onClick={openAdd}>
            <Plus className="w-3.5 h-3.5" /> Add Contact
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-champagne/60 bg-white text-xs"
        >
          <option value="all">All Categories</option>
          {CONTACT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Contact2 className="w-6 h-6" />}
          title="No contacts added yet"
          description="Keep wedding party roles, responsibilities, and emergency phone numbers handy."
          action={
            <Button onClick={openAdd}>
              <Plus className="w-4 h-4" /> Add Contact
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <Card key={c.id} className="flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge variant="ivory">{c.category}</Badge>
                    <h3 className="font-serif text-lg font-semibold text-espresso mt-1.5">
                      {c.name}
                    </h3>
                    <p className="text-xs font-medium text-warm-grey">{c.role}</p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="p-1.5 rounded-lg hover:bg-ivory text-warm-grey hover:text-espresso"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(c)}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-warm-grey hover:text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 space-y-1 text-xs text-warm-grey">
                  {c.phone && (
                    <p className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5" /> {c.phone}
                    </p>
                  )}
                  {c.email && (
                    <p className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5" /> {c.email}
                    </p>
                  )}
                </div>
                {c.responsibilities.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-champagne/30">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-warm-grey mb-1">
                      Responsibilities
                    </p>
                    <ul className="list-disc list-inside text-xs text-espresso/90 space-y-0.5">
                      {c.responsibilities.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Contact' : 'Add Contact'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Full Name *"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              label="Role *"
              required
              placeholder="e.g., Maid of Honor, Coordinator"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {CONTACT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Input
              label="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <Textarea
            label="Responsibilities (one per line)"
            rows={3}
            value={form.responsibilitiesText}
            onChange={(e) => setForm({ ...form, responsibilitiesText: e.target.value })}
          />
          <Textarea
            label="Notes"
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Contact</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() =>
          deleteTarget ? runMutation(() => db.contacts.delete(deleteTarget.id)) : undefined
        }
        title="Delete Contact"
        message={`Remove ${deleteTarget?.name} from contacts?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
