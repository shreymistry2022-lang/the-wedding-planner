import React, { useMemo, useState } from 'react';
import { Plus, Search, Briefcase, Edit2, Trash2, Phone, Mail, Globe } from 'lucide-react';
import { db } from '@/database/db';
import { DEFAULT_VENDOR_CATEGORIES } from '@/database/defaults';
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
import { generateId } from '@/utils/id';
import { nowIso } from '@/utils/date';
import { getVendorBalanceDue, getVendorPaidAmount } from '@/services/calculations/finance';
import type { Vendor, VendorQuotation, VendorStatus } from '@/types/wedding';

export function VendorsPage() {
  const activeWorkspaceId = useAppStore((s) => s.preferences.activeWorkspaceId);
  const runMutation = useAppStore((s) => s.runMutation);
  const { workspace, vendors, payments } = useWorkspaceBundle(activeWorkspaceId);

  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [compareMode, setCompareMode] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vendor | null>(null);

  const [form, setForm] = useState({
    businessName: '',
    contactPerson: '',
    phone: '',
    email: '',
    website: '',
    category: 'Venue',
    status: 'researching' as VendorStatus,
    quotedPrice: 0,
    agreedPrice: 0,
    depositAmount: 0,
    amountPaid: 0,
    bookingDate: '',
    contractDate: '',
    notes: '',
    quotations: [] as VendorQuotation[],
  });

  const [quoteTitle, setQuoteTitle] = useState('');
  const [quoteAmount, setQuoteAmount] = useState('');

  const filteredVendors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vendors.filter((v) => {
      if (filterCategory !== 'all' && v.category !== filterCategory) return false;
      if (filterStatus !== 'all' && v.status !== filterStatus) return false;
      if (
        q &&
        !v.businessName.toLowerCase().includes(q) &&
        !(v.contactPerson || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [vendors, search, filterCategory, filterStatus]);

  if (!workspace) return null;

  const bookedCount = vendors.filter(
    (v) => v.status === 'booked' || v.status === 'completed'
  ).length;
  const totalAgreed = vendors.reduce((s, v) => s + (v.agreedPrice || 0), 0);
  const totalPaid = vendors.reduce((s, v) => s + getVendorPaidAmount(v, payments), 0);
  const totalBalance = vendors.reduce((s, v) => s + getVendorBalanceDue(v, payments), 0);

  const openAdd = () => {
    setEditingVendor(null);
    setForm({
      businessName: '',
      contactPerson: '',
      phone: '',
      email: '',
      website: '',
      category: DEFAULT_VENDOR_CATEGORIES[0],
      status: 'researching',
      quotedPrice: 0,
      agreedPrice: 0,
      depositAmount: 0,
      amountPaid: 0,
      bookingDate: '',
      contractDate: '',
      notes: '',
      quotations: [],
    });
    setModalOpen(true);
  };

  const openEdit = (v: Vendor) => {
    setEditingVendor(v);
    setForm({
      businessName: v.businessName,
      contactPerson: v.contactPerson || '',
      phone: v.phone || '',
      email: v.email || '',
      website: v.website || '',
      category: v.category,
      status: v.status,
      quotedPrice: v.quotedPrice,
      agreedPrice: v.agreedPrice,
      depositAmount: v.depositAmount,
      amountPaid: v.amountPaid,
      bookingDate: v.bookingDate || '',
      contractDate: v.contractDate || '',
      notes: v.notes || '',
      quotations: v.quotations || [],
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = nowIso();
    const record: Vendor = {
      id: editingVendor?.id || generateId('vnd'),
      workspaceId: workspace.id,
      businessName: form.businessName.trim(),
      contactPerson: form.contactPerson.trim() || undefined,
      phone: form.phone.trim() || undefined,
      email: form.email.trim() || undefined,
      website: form.website.trim() || undefined,
      category: form.category,
      status: form.status,
      quotedPrice: Number(form.quotedPrice) || 0,
      agreedPrice: Number(form.agreedPrice) || 0,
      depositAmount: Number(form.depositAmount) || 0,
      amountPaid: Number(form.amountPaid) || 0,
      bookingDate: form.bookingDate || undefined,
      contractDate: form.contractDate || undefined,
      quotations: form.quotations,
      notes: form.notes.trim() || undefined,
      documentIds: editingVendor?.documentIds || [],
      createdAt: editingVendor?.createdAt || now,
      updatedAt: now,
    };
    await runMutation(() => db.vendors.put(record));
    setModalOpen(false);
  };

  const addQuotation = () => {
    if (!quoteTitle.trim() || !quoteAmount) return;
    setForm({
      ...form,
      quotations: [
        ...form.quotations,
        {
          id: generateId('q'),
          title: quoteTitle.trim(),
          amount: Number(quoteAmount) || 0,
          date: nowIso().slice(0, 10),
        },
      ],
    });
    setQuoteTitle('');
    setQuoteAmount('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendors"
        subtitle="Compare quotes, track contracts, and monitor vendor payment balances."
        actions={
          <>
            <Button
              variant={compareMode ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setCompareMode((m) => !m)}
            >
              {compareMode ? 'Card View' : 'Compare Vendors'}
            </Button>
            <Button size="sm" onClick={openAdd}>
              <Plus className="w-3.5 h-3.5" /> Add Vendor
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Total Vendors" value={vendors.length} subtext={`${bookedCount} booked`} />
        <StatCard
          label="Total Agreed"
          value={formatCurrency(totalAgreed, workspace.currency)}
          accent="champagne"
        />
        <StatCard
          label="Total Paid"
          value={formatCurrency(totalPaid, workspace.currency)}
          accent="sage"
        />
        <StatCard
          label="Outstanding"
          value={formatCurrency(totalBalance, workspace.currency)}
          accent="rose"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="w-4 h-4 text-warm-grey absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search vendors..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-3 py-1.5 rounded-lg border border-champagne/60 bg-white text-sm"
          />
        </div>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-champagne/60 bg-white text-xs"
        >
          <option value="all">All Categories</option>
          {DEFAULT_VENDOR_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-champagne/60 bg-white text-xs"
        >
          <option value="all">All Statuses</option>
          <option value="researching">Researching</option>
          <option value="contacted">Contacted</option>
          <option value="quote_received">Quote Received</option>
          <option value="negotiating">Negotiating</option>
          <option value="booked">Booked</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {filteredVendors.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="w-6 h-6" />}
          title="No vendors added yet"
          description="Keep all wedding vendor contacts, quotes, contracts, and balances organized in one place."
          action={
            <Button onClick={openAdd}>
              <Plus className="w-4 h-4" /> Add Vendor
            </Button>
          }
        />
      ) : compareMode ? (
        <Card padding={false} className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory/80 border-b border-champagne/40 text-xs uppercase text-warm-grey">
              <tr>
                <th className="px-4 py-3">Business</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Quoted</th>
                <th className="px-4 py-3 text-right">Agreed</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-4 py-3 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-champagne/30">
              {filteredVendors.map((v) => (
                <tr key={v.id} className="hover:bg-ivory/40">
                  <td className="px-4 py-3 font-medium">{v.businessName}</td>
                  <td className="px-4 py-3 text-xs">{v.category}</td>
                  <td className="px-4 py-3">
                    <Badge variant={v.status === 'booked' ? 'sage' : 'champagne'}>
                      {v.status.replace('_', ' ')}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatCurrency(v.quotedPrice, workspace.currency)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium">
                    {formatCurrency(v.agreedPrice, workspace.currency)}
                  </td>
                  <td className="px-4 py-3 text-right text-emerald-800">
                    {formatCurrency(getVendorPaidAmount(v, payments), workspace.currency)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatCurrency(getVendorBalanceDue(v, payments), workspace.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredVendors.map((v) => {
            const paid = getVendorPaidAmount(v, payments);
            const balance = getVendorBalanceDue(v, payments);
            return (
              <Card key={v.id} className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-warm-grey">
                        {v.category}
                      </p>
                      <h3 className="font-serif text-lg font-semibold text-espresso">
                        {v.businessName}
                      </h3>
                      {v.contactPerson && (
                        <p className="text-xs text-warm-grey mt-0.5">Contact: {v.contactPerson}</p>
                      )}
                    </div>
                    <Badge
                      variant={
                        v.status === 'booked' || v.status === 'completed'
                          ? 'sage'
                          : v.status === 'cancelled'
                          ? 'danger'
                          : 'champagne'
                      }
                    >
                      {v.status.replace('_', ' ')}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-3 mt-3 text-xs text-warm-grey">
                    {v.phone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5" /> {v.phone}
                      </span>
                    )}
                    {v.email && (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5" /> {v.email}
                      </span>
                    )}
                    {v.website && (
                      <a
                        href={v.website}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-espresso hover:underline"
                      >
                        <Globe className="w-3.5 h-3.5" /> Website
                      </a>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-champagne/30 space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <span className="text-warm-grey block">Agreed</span>
                      <span className="font-semibold">
                        {formatCurrency(v.agreedPrice || v.quotedPrice, workspace.currency)}
                      </span>
                    </div>
                    <div>
                      <span className="text-warm-grey block">Paid</span>
                      <span className="font-semibold text-emerald-800">
                        {formatCurrency(paid, workspace.currency)}
                      </span>
                    </div>
                    <div>
                      <span className="text-warm-grey block">Balance</span>
                      <span className="font-semibold">
                        {formatCurrency(balance, workspace.currency)}
                      </span>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEdit(v)}>
                      <Edit2 className="w-3.5 h-3.5" /> Edit
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(v)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingVendor ? 'Edit Vendor' : 'Add Vendor'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Business Name *"
              required
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
            />
            <Input
              label="Contact Person"
              value={form.contactPerson}
              onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
            />
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {DEFAULT_VENDOR_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as VendorStatus })}
            >
              <option value="researching">Researching</option>
              <option value="contacted">Contacted</option>
              <option value="quote_received">Quote Received</option>
              <option value="negotiating">Negotiating</option>
              <option value="booked">Booked</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
            <Input
              label="Website"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Input
              label="Quoted Price"
              type="number"
              min="0"
              value={form.quotedPrice}
              onChange={(e) => setForm({ ...form, quotedPrice: Number(e.target.value) })}
            />
            <Input
              label="Agreed Price"
              type="number"
              min="0"
              value={form.agreedPrice}
              onChange={(e) => setForm({ ...form, agreedPrice: Number(e.target.value) })}
            />
            <Input
              label="Deposit"
              type="number"
              min="0"
              value={form.depositAmount}
              onChange={(e) => setForm({ ...form, depositAmount: Number(e.target.value) })}
            />
            <Input
              label="Amount Paid"
              type="number"
              min="0"
              value={form.amountPaid}
              onChange={(e) => setForm({ ...form, amountPaid: Number(e.target.value) })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Booking Date"
              type="date"
              value={form.bookingDate}
              onChange={(e) => setForm({ ...form, bookingDate: e.target.value })}
            />
            <Input
              label="Contract Date"
              type="date"
              value={form.contractDate}
              onChange={(e) => setForm({ ...form, contractDate: e.target.value })}
            />
          </div>

          {/* Quotations */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-espresso">Vendor Quotations</label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Quote description"
                value={quoteTitle}
                onChange={(e) => setQuoteTitle(e.target.value)}
                className="flex-1 rounded-lg border border-champagne/70 px-3 py-1.5 text-sm"
              />
              <input
                type="number"
                placeholder="Amount"
                value={quoteAmount}
                onChange={(e) => setQuoteAmount(e.target.value)}
                className="w-28 rounded-lg border border-champagne/70 px-3 py-1.5 text-sm"
              />
              <Button type="button" variant="outline" size="sm" onClick={addQuotation}>
                Add Quote
              </Button>
            </div>
            {form.quotations.map((q) => (
              <div
                key={q.id}
                className="flex items-center justify-between text-xs bg-ivory px-3 py-1.5 rounded-lg"
              >
                <span>{q.title}</span>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">
                    {formatCurrency(q.amount, workspace.currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        quotations: form.quotations.filter((item) => item.id !== q.id),
                      })
                    }
                    className="text-warm-grey hover:text-red-700"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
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
            <Button type="submit">Save Vendor</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() =>
          deleteTarget ? runMutation(() => db.vendors.delete(deleteTarget.id)) : undefined
        }
        title="Delete Vendor"
        message={`Delete vendor "${deleteTarget?.businessName}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
