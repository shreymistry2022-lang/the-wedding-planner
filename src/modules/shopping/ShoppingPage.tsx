import React, { useState } from 'react';
import { Plus, ShoppingBag, Edit2, Trash2 } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { useWorkspaceBundle } from '@/hooks/useWorkspaceData';
import {
  Card,
  PageHeader,
  StatCard,
  Button,
  Badge,
  Modal,
  ConfirmDialog,
  Input,
  Select,
  Textarea,
  EmptyState,
} from '@/components/common/UI';
import { formatCurrency } from '@/utils/format';
import { formatLocalDate, nowIso } from '@/utils/date';
import { generateId } from '@/utils/id';
import type { ShoppingItem, ShoppingStatus } from '@/types/wedding';

const SHOPPING_CATEGORIES = [
  'Wedding dress',
  'Groom attire',
  'Jewellery',
  'Shoes',
  'Accessories',
  'Decorations',
  'Gifts',
  'Emergency kit',
  'Other',
];

export function ShoppingPage() {
  const activeWorkspaceId = useAppStore((s) => s.preferences.activeWorkspaceId);
  const dateFormat = useAppStore((s) => s.preferences.dateFormat);
  const runMutation = useAppStore((s) => s.runMutation);
  const { workspace, shoppingItems } = useWorkspaceBundle(activeWorkspaceId);

  const [filterCategory, setFilterCategory] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ShoppingItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ShoppingItem | null>(null);

  const [form, setForm] = useState({
    item: '',
    category: 'Accessories',
    quantity: 1,
    estimatedPrice: 0,
    actualPrice: 0,
    store: '',
    purchaseDate: '',
    returnDeadline: '',
    status: 'needed' as ShoppingStatus,
    notes: '',
  });

  if (!workspace) return null;

  const filtered = shoppingItems.filter((i) =>
    filterCategory === 'all' ? true : i.category === filterCategory
  );

  const totalEstimated = shoppingItems.reduce(
    (s, i) => s + (i.estimatedPrice || 0) * (i.quantity || 1),
    0
  );
  const totalActual = shoppingItems.reduce(
    (s, i) => s + (i.actualPrice || 0) * (i.quantity || 1),
    0
  );
  const purchasedCount = shoppingItems.filter((i) => i.status === 'purchased').length;

  const openAdd = () => {
    setEditing(null);
    setForm({
      item: '',
      category: 'Accessories',
      quantity: 1,
      estimatedPrice: 0,
      actualPrice: 0,
      store: '',
      purchaseDate: '',
      returnDeadline: '',
      status: 'needed',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (i: ShoppingItem) => {
    setEditing(i);
    setForm({
      item: i.item,
      category: i.category,
      quantity: i.quantity,
      estimatedPrice: i.estimatedPrice,
      actualPrice: i.actualPrice,
      store: i.store || '',
      purchaseDate: i.purchaseDate || '',
      returnDeadline: i.returnDeadline || '',
      status: i.status,
      notes: i.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = nowIso();
    const record: ShoppingItem = {
      id: editing?.id || generateId('shp'),
      workspaceId: workspace.id,
      item: form.item.trim(),
      category: form.category,
      quantity: Math.max(1, Number(form.quantity) || 1),
      estimatedPrice: Number(form.estimatedPrice) || 0,
      actualPrice: Number(form.actualPrice) || 0,
      store: form.store.trim() || undefined,
      purchaseDate: form.purchaseDate || undefined,
      returnDeadline: form.returnDeadline || undefined,
      status: form.status,
      notes: form.notes.trim() || undefined,
      createdAt: editing?.createdAt || now,
      updatedAt: now,
    };
    await runMutation(() => db.shoppingItems.put(record));
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shopping List"
        subtitle="Track attire, accessories, decor items, gifts, and return deadlines."
        actions={
          <Button size="sm" onClick={openAdd}>
            <Plus className="w-3.5 h-3.5" /> Add Item
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Items"
          value={shoppingItems.length}
          subtext={`${purchasedCount} purchased`}
        />
        <StatCard
          label="Total Estimated Cost"
          value={formatCurrency(totalEstimated, workspace.currency)}
          accent="champagne"
        />
        <StatCard
          label="Actual Shopping Spend"
          value={formatCurrency(totalActual, workspace.currency)}
          accent="sage"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-champagne/60 bg-white text-xs"
        >
          <option value="all">All Categories</option>
          {SHOPPING_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="w-6 h-6" />}
          title="Your shopping list is empty"
          description="Keep track of attire, shoes, decor pieces, gifts, and emergency kit supplies."
          action={
            <Button onClick={openAdd}>
              <Plus className="w-4 h-4" /> Add Shopping Item
            </Button>
          }
        />
      ) : (
        <Card padding={false} className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory/80 border-b border-champagne/40 text-xs uppercase text-warm-grey">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-center">Qty</th>
                <th className="px-4 py-3 text-right">Estimated</th>
                <th className="px-4 py-3 text-right">Actual</th>
                <th className="px-4 py-3">Store / Return</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-champagne/30">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-ivory/40">
                  <td className="px-4 py-3 font-medium">{item.item}</td>
                  <td className="px-4 py-3 text-xs text-warm-grey">{item.category}</td>
                  <td className="px-4 py-3 text-center">{item.quantity}</td>
                  <td className="px-4 py-3 text-right">
                    {formatCurrency(item.estimatedPrice * item.quantity, workspace.currency)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium">
                    {formatCurrency(item.actualPrice * item.quantity, workspace.currency)}
                  </td>
                  <td className="px-4 py-3 text-xs text-warm-grey">
                    <p>{item.store || '—'}</p>
                    {item.returnDeadline && (
                      <p>Return by {formatLocalDate(item.returnDeadline, dateFormat)}</p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={item.status === 'purchased' ? 'sage' : 'champagne'}>
                      {item.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="p-1.5 rounded-lg hover:bg-ivory text-warm-grey hover:text-espresso"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-warm-grey hover:text-red-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Shopping Item' : 'Add Shopping Item'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Item Name *"
              required
              value={form.item}
              onChange={(e) => setForm({ ...form, item: e.target.value })}
            />
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {SHOPPING_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Quantity"
              type="number"
              min="1"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
            />
            <Input
              label="Est. Unit Price"
              type="number"
              min="0"
              step="0.01"
              value={form.estimatedPrice}
              onChange={(e) => setForm({ ...form, estimatedPrice: Number(e.target.value) })}
            />
            <Input
              label="Actual Unit Price"
              type="number"
              min="0"
              step="0.01"
              value={form.actualPrice}
              onChange={(e) => setForm({ ...form, actualPrice: Number(e.target.value) })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Store / Boutique"
              value={form.store}
              onChange={(e) => setForm({ ...form, store: e.target.value })}
            />
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as ShoppingStatus })}
            >
              <option value="needed">Needed</option>
              <option value="ordered">Ordered</option>
              <option value="purchased">Purchased</option>
              <option value="returned">Returned</option>
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Purchase Date"
              type="date"
              value={form.purchaseDate}
              onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })}
            />
            <Input
              label="Return Deadline"
              type="date"
              value={form.returnDeadline}
              onChange={(e) => setForm({ ...form, returnDeadline: e.target.value })}
            />
          </div>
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
            <Button type="submit">Save Item</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() =>
          deleteTarget ? runMutation(() => db.shoppingItems.delete(deleteTarget.id)) : undefined
        }
        title="Delete Shopping Item"
        message={`Remove "${deleteTarget?.item}" from your shopping list?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
