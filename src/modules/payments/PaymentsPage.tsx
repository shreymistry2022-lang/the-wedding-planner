import React, { useMemo, useState } from 'react';
import { Plus, CreditCard, Edit2, Trash2, CheckCircle2 } from 'lucide-react';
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
import { formatLocalDate, nowIso, toLocalDateInputValue } from '@/utils/date';
import { generateId } from '@/utils/id';
import { calculateFinancialSummary } from '@/services/calculations/finance';
import type { Payment, PaymentMethod, PaymentStatus } from '@/types/wedding';

export function PaymentsPage() {
  const activeWorkspaceId = useAppStore((s) => s.preferences.activeWorkspaceId);
  const dateFormat = useAppStore((s) => s.preferences.dateFormat);
  const runMutation = useAppStore((s) => s.runMutation);
  const { workspace, payments, vendors, expenses } = useWorkspaceBundle(activeWorkspaceId);

  const [filterStatus, setFilterStatus] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Payment | null>(null);

  const [form, setForm] = useState({
    title: '',
    vendorId: '',
    expenseId: '',
    amount: 0,
    paymentDate: '',
    dueDate: '',
    method: 'bank_transfer' as PaymentMethod,
    referenceNumber: '',
    status: 'pending' as PaymentStatus,
    notes: '',
  });

  const summary = useMemo(
    () =>
      workspace
        ? calculateFinancialSummary(workspace.estimatedBudget, expenses, payments)
        : null,
    [workspace, expenses, payments]
  );

  const filteredPayments = useMemo(() => {
    return payments
      .filter((p) => (filterStatus === 'all' ? true : p.status === filterStatus))
      .sort((a, b) => (a.dueDate || a.paymentDate || '').localeCompare(b.dueDate || b.paymentDate || ''));
  }, [payments, filterStatus]);

  if (!workspace || !summary) return null;

  const vendorName = (id?: string) => vendors.find((v) => v.id === id)?.businessName || '—';
  const expenseName = (id?: string) => expenses.find((e) => e.id === id)?.title || '—';

  const openAdd = () => {
    setEditingPayment(null);
    setForm({
      title: '',
      vendorId: '',
      expenseId: '',
      amount: 0,
      paymentDate: '',
      dueDate: '',
      method: 'bank_transfer',
      referenceNumber: '',
      status: 'pending',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Payment) => {
    setEditingPayment(p);
    setForm({
      title: p.title,
      vendorId: p.vendorId || '',
      expenseId: p.expenseId || '',
      amount: p.amount,
      paymentDate: p.paymentDate || '',
      dueDate: p.dueDate || '',
      method: p.method,
      referenceNumber: p.referenceNumber || '',
      status: p.status,
      notes: p.notes,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = nowIso();
    const record: Payment = {
      id: editingPayment?.id || generateId('pay'),
      workspaceId: workspace.id,
      title: form.title.trim(),
      vendorId: form.vendorId || undefined,
      expenseId: form.expenseId || undefined,
      amount: Number(form.amount) || 0,
      paymentDate: form.paymentDate || undefined,
      dueDate: form.dueDate || undefined,
      method: form.method,
      referenceNumber: form.referenceNumber.trim() || undefined,
      status: form.status,
      notes: form.notes,
      createdAt: editingPayment?.createdAt || now,
      updatedAt: now,
    };
    await runMutation(() => db.payments.put(record));
    setModalOpen(false);
  };

  const markAsPaid = async (p: Payment) => {
    await runMutation(() =>
      db.payments.update(p.id, {
        status: 'paid',
        paymentDate: p.paymentDate || toLocalDateInputValue(new Date()),
        updatedAt: nowIso(),
      })
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payment Tracker"
        subtitle="Manage deposits, installments, due dates, and payment references."
        actions={
          <Button size="sm" onClick={openAdd}>
            <Plus className="w-3.5 h-3.5" /> Record Payment
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label="Total Agreed"
          value={formatCurrency(summary.totalAgreed, workspace.currency)}
        />
        <StatCard
          label="Total Paid"
          value={formatCurrency(summary.totalPaid, workspace.currency)}
          accent="sage"
        />
        <StatCard
          label="Upcoming Scheduled"
          value={formatCurrency(summary.upcomingPaymentsTotal, workspace.currency)}
          subtext={`${summary.upcomingPaymentsCount} pending`}
          accent="champagne"
        />
        <StatCard
          label="Overdue"
          value={formatCurrency(summary.overduePaymentsTotal, workspace.currency)}
          subtext={`${summary.overduePaymentsCount} overdue`}
          accent="rose"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {(['all', 'pending', 'paid', 'partially_paid', 'overdue', 'cancelled'] as const).map(
          (s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize ${
                filterStatus === s
                  ? 'bg-espresso text-cream'
                  : 'bg-cream border border-champagne/50 text-espresso/80 hover:bg-ivory'
              }`}
            >
              {s.replace('_', ' ')}
            </button>
          )
        )}
      </div>

      {filteredPayments.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="w-6 h-6" />}
          title="No payments found"
          description="Record deposits, vendor installments, or upcoming payment due dates."
          action={
            <Button onClick={openAdd}>
              <Plus className="w-4 h-4" /> Record Payment
            </Button>
          }
        />
      ) : (
        <Card padding={false} className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory/80 border-b border-champagne/40 text-xs uppercase text-warm-grey">
              <tr>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Vendor / Expense</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Paid Date</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-champagne/30">
              {filteredPayments.map((p) => (
                <tr key={p.id} className="hover:bg-ivory/40">
                  <td className="px-4 py-3">
                    <p className="font-medium text-espresso">{p.title}</p>
                    {p.referenceNumber && (
                      <p className="text-xs text-warm-grey">Ref: {p.referenceNumber}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-warm-grey">
                    <p>{vendorName(p.vendorId)}</p>
                    {p.expenseId && <p>{expenseName(p.expenseId)}</p>}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">
                    {formatCurrency(p.amount, workspace.currency)}
                  </td>
                  <td className="px-4 py-3 text-xs text-warm-grey">
                    {formatLocalDate(p.dueDate, dateFormat)}
                  </td>
                  <td className="px-4 py-3 text-xs text-warm-grey">
                    {formatLocalDate(p.paymentDate, dateFormat)}
                  </td>
                  <td className="px-4 py-3 text-xs capitalize">{p.method.replace('_', ' ')}</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        p.status === 'paid'
                          ? 'sage'
                          : p.status === 'overdue'
                          ? 'danger'
                          : 'champagne'
                      }
                    >
                      {p.status.replace('_', ' ')}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      {p.status !== 'paid' && (
                        <button
                          type="button"
                          onClick={() => markAsPaid(p)}
                          title="Mark as Paid"
                          className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-700"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="p-1.5 rounded-lg hover:bg-ivory text-warm-grey hover:text-espresso"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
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
        title={editingPayment ? 'Edit Payment' : 'Record Payment'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Payment Title *"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g., Florist 50% Deposit"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Linked Vendor (optional)"
              value={form.vendorId}
              onChange={(e) => setForm({ ...form, vendorId: e.target.value })}
            >
              <option value="">None</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.businessName}
                </option>
              ))}
            </Select>
            <Select
              label="Linked Expense (optional)"
              value={form.expenseId}
              onChange={(e) => setForm({ ...form, expenseId: e.target.value })}
            >
              <option value="">None</option>
              {expenses.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Amount *"
              type="number"
              min="0"
              step="0.01"
              required
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
            />
            <Input
              label="Due Date"
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
            <Input
              label="Payment Date"
              type="date"
              value={form.paymentDate}
              onChange={(e) => setForm({ ...form, paymentDate: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Method"
              value={form.method}
              onChange={(e) => setForm({ ...form, method: e.target.value as PaymentMethod })}
            >
              <option value="bank_transfer">Bank Transfer</option>
              <option value="card">Card</option>
              <option value="cash">Cash</option>
              <option value="check">Check</option>
              <option value="other">Other</option>
            </Select>
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as PaymentStatus })}
            >
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="partially_paid">Partially Paid</option>
              <option value="overdue">Overdue</option>
              <option value="cancelled">Cancelled</option>
            </Select>
            <Input
              label="Reference #"
              value={form.referenceNumber}
              onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })}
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
            <Button type="submit">Save Payment</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() =>
          deleteTarget ? runMutation(() => db.payments.delete(deleteTarget.id)) : undefined
        }
        title="Delete Payment"
        message={`Delete payment "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
