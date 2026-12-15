import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Download,
  Printer,
  Edit2,
  Trash2,
  Copy,
  AlertTriangle,
  Wallet,
} from 'lucide-react';
import * as XLSX from 'xlsx';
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
import { IS_DEMO_SITE } from '@/config/appMode';
import {
  calculateCategoryBreakdown,
  calculateFinancialSummary,
  getExpenseBalanceDue,
  getExpensePaidAmount,
} from '@/services/calculations/finance';
import type { Expense, ExpensePaymentStatus } from '@/types/wedding';

const EMPTY_EXPENSE = {
  title: '',
  categoryId: '',
  vendorId: '',
  eventId: '',
  estimatedAmount: 0,
  agreedAmount: 0,
  actualAmount: 0,
  amountPaid: 0,
  paymentDueDate: '',
  paymentStatus: 'unpaid' as ExpensePaymentStatus,
  notes: '',
};

export function BudgetPage() {
  const activeWorkspaceId = useAppStore((s) => s.preferences.activeWorkspaceId);
  const dateFormat = useAppStore((s) => s.preferences.dateFormat);
  const runMutation = useAppStore((s) => s.runMutation);
  const openDemoUpgradeModal = useAppStore((s) => s.openDemoUpgradeModal);
  const { workspace, budgetCategories, expenses, payments, vendors, events } =
    useWorkspaceBundle(activeWorkspaceId);

  const [viewMode, setViewMode] = useState<'expenses' | 'categories' | 'events' | 'monthly'>(
    'expenses'
  );
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState<'title' | 'agreed' | 'dueDate'>('title');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [form, setForm] = useState(EMPTY_EXPENSE);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);

  const [allocModalOpen, setAllocModalOpen] = useState(false);
  const [allocEdits, setAllocEdits] = useState<Record<string, number>>({});

  const summary = useMemo(
    () =>
      workspace
        ? calculateFinancialSummary(workspace.estimatedBudget, expenses, payments)
        : null,
    [workspace, expenses, payments]
  );

  const categoryBreakdown = useMemo(
    () => calculateCategoryBreakdown(budgetCategories, expenses, payments),
    [budgetCategories, expenses, payments]
  );

  const overBudgetCategories = categoryBreakdown.filter((c) => c.overBudget);

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses
      .filter((e) => {
        if (filterCategory !== 'all' && e.categoryId !== filterCategory) return false;
        if (filterStatus !== 'all' && e.paymentStatus !== filterStatus) return false;
        if (q && !e.title.toLowerCase().includes(q) && !e.notes.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'agreed') return b.agreedAmount - a.agreedAmount;
        if (sortBy === 'dueDate') return (a.paymentDueDate || '9999').localeCompare(b.paymentDueDate || '9999');
        return a.title.localeCompare(b.title);
      });
  }, [expenses, search, filterCategory, filterStatus, sortBy]);

  if (!workspace || !summary) return null;

  const catName = (id: string) =>
    budgetCategories.find((c) => c.id === id)?.name ?? 'Uncategorized';
  const vendorName = (id?: string) =>
    vendors.find((v) => v.id === id)?.businessName ?? '—';
  const eventName = (id?: string) => events.find((ev) => ev.id === id)?.title ?? '—';

  const openAdd = () => {
    setEditingExpense(null);
    setForm({
      ...EMPTY_EXPENSE,
      categoryId: budgetCategories[0]?.id || '',
    });
    setModalOpen(true);
  };

  const openEdit = (exp: Expense) => {
    setEditingExpense(exp);
    setForm({
      title: exp.title,
      categoryId: exp.categoryId,
      vendorId: exp.vendorId || '',
      eventId: exp.eventId || '',
      estimatedAmount: exp.estimatedAmount,
      agreedAmount: exp.agreedAmount,
      actualAmount: exp.actualAmount,
      amountPaid: exp.amountPaid,
      paymentDueDate: exp.paymentDueDate || '',
      paymentStatus: exp.paymentStatus,
      notes: exp.notes,
    });
    setModalOpen(true);
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = nowIso();
    const record: Expense = {
      id: editingExpense?.id || generateId('exp'),
      workspaceId: workspace.id,
      title: form.title.trim(),
      categoryId: form.categoryId || budgetCategories[0]?.id || '',
      vendorId: form.vendorId || undefined,
      eventId: form.eventId || undefined,
      estimatedAmount: Number(form.estimatedAmount) || 0,
      agreedAmount: Number(form.agreedAmount) || 0,
      actualAmount: Number(form.actualAmount) || 0,
      amountPaid: Number(form.amountPaid) || 0,
      paymentDueDate: form.paymentDueDate || undefined,
      paymentStatus: form.paymentStatus,
      notes: form.notes,
      createdAt: editingExpense?.createdAt || now,
      updatedAt: now,
    };
    await runMutation(() => db.expenses.put(record));
    setModalOpen(false);
  };

  const handleDuplicate = async (exp: Expense) => {
    const now = nowIso();
    await runMutation(() =>
      db.expenses.put({
        ...exp,
        id: generateId('exp'),
        title: `${exp.title} (Copy)`,
        createdAt: now,
        updatedAt: now,
      })
    );
  };

  const handleDelete = async (exp: Expense) => {
    await runMutation(() => db.expenses.delete(exp.id));
  };

  const handleExportCsv = () => {
    if (IS_DEMO_SITE) {
      openDemoUpgradeModal('Budget CSV Export');
      return;
    }
    const rows = expenses.map((e) => ({
      Title: e.title,
      Category: catName(e.categoryId),
      Vendor: vendorName(e.vendorId),
      Event: eventName(e.eventId),
      Estimated: e.estimatedAmount,
      Agreed: e.agreedAmount,
      Actual: e.actualAmount,
      Paid: getExpensePaidAmount(e, payments),
      BalanceDue: getExpenseBalanceDue(e, payments),
      DueDate: e.paymentDueDate || '',
      Status: e.paymentStatus,
      Notes: e.notes,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Budget');
    XLSX.writeFile(wb, `Wedding-Budget-${workspace.coupleFirstName}-${workspace.partnerFirstName}.csv`);
  };

  const openAllocations = () => {
    const map: Record<string, number> = {};
    budgetCategories.forEach((c) => {
      map[c.id] = c.allocatedAmount;
    });
    setAllocEdits(map);
    setAllocModalOpen(true);
  };

  const saveAllocations = async (e: React.FormEvent) => {
    e.preventDefault();
    await runMutation(async () => {
      await db.transaction('rw', db.budgetCategories, async () => {
        for (const cat of budgetCategories) {
          await db.budgetCategories.update(cat.id, {
            allocatedAmount: Number(allocEdits[cat.id]) || 0,
          });
        }
      });
    });
    setAllocModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Budget Manager"
        subtitle="Track estimated, agreed, actual costs, and outstanding balances without double-counting."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={openAllocations}>
              Allocate Categories
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="w-3.5 h-3.5" /> Export CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                IS_DEMO_SITE ? openDemoUpgradeModal('Print Budget Report') : window.print()
              }
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </Button>
            <Button size="sm" onClick={openAdd}>
              <Plus className="w-3.5 h-3.5" /> Add Expense
            </Button>
          </>
        }
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <StatCard
          label="Total Budget"
          value={formatCurrency(workspace.estimatedBudget, workspace.currency)}
        />
        <StatCard
          label="Estimated Costs"
          value={formatCurrency(summary.totalEstimated, workspace.currency)}
        />
        <StatCard
          label="Agreed / Committed"
          value={formatCurrency(summary.totalAgreed, workspace.currency)}
        />
        <StatCard
          label="Total Paid"
          value={formatCurrency(summary.totalPaid, workspace.currency)}
          accent="sage"
        />
        <StatCard
          label="Balance Due"
          value={formatCurrency(summary.totalOutstanding, workspace.currency)}
          accent="rose"
        />
      </div>

      {/* Over-budget warnings */}
      {overBudgetCategories.length > 0 && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-dusty-rose/40 border border-dusty-rose text-sm text-espresso">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Category Budget Warning</p>
            <p className="text-xs text-espresso/80 mt-0.5">
              Exceeding allocated target in:{' '}
              {overBudgetCategories.map((c) => c.category.name).join(', ')}.
            </p>
          </div>
        </div>
      )}

      {/* View Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="inline-flex rounded-xl bg-cream border border-champagne/50 p-1">
          {(
            [
              { id: 'expenses', label: 'All Expenses' },
              { id: 'categories', label: 'By Category' },
              { id: 'events', label: 'By Event' },
              { id: 'monthly', label: 'Monthly Due' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewMode(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                viewMode === tab.id ? 'bg-espresso text-cream' : 'text-espresso/80 hover:bg-ivory'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {viewMode === 'expenses' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-warm-grey absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search expenses..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-3 py-1.5 rounded-lg border border-champagne/60 bg-white text-sm focus:outline-none focus:border-espresso"
              />
            </div>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-champagne/60 bg-white text-xs"
            >
              <option value="all">All Categories</option>
              {budgetCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-champagne/60 bg-white text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="unpaid">Unpaid</option>
              <option value="partial">Partial</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'title' | 'agreed' | 'dueDate')}
              className="px-2.5 py-1.5 rounded-lg border border-champagne/60 bg-white text-xs"
            >
              <option value="title">Sort: Name</option>
              <option value="agreed">Sort: Highest Cost</option>
              <option value="dueDate">Sort: Due Date</option>
            </select>
          </div>
        )}
      </div>

      {/* View Content */}
      {viewMode === 'expenses' && (
        <>
          {filteredExpenses.length === 0 ? (
            <EmptyState
              icon={<Wallet className="w-6 h-6" />}
              title="No expenses recorded yet"
              description="Add your first wedding expense to track estimated, agreed, and paid amounts."
              action={
                <Button onClick={openAdd}>
                  <Plus className="w-4 h-4" /> Add First Expense
                </Button>
              }
            />
          ) : (
            <Card padding={false} className="overflow-hidden">
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-ivory/80 border-b border-champagne/40 text-xs uppercase tracking-wider text-warm-grey">
                    <tr>
                      <th className="px-4 py-3">Expense</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3 text-right">Estimated</th>
                      <th className="px-4 py-3 text-right">Agreed</th>
                      <th className="px-4 py-3 text-right">Paid</th>
                      <th className="px-4 py-3 text-right">Balance</th>
                      <th className="px-4 py-3">Due</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right no-print">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-champagne/30">
                    {filteredExpenses.map((exp) => {
                      const paid = getExpensePaidAmount(exp, payments);
                      const bal = getExpenseBalanceDue(exp, payments);
                      return (
                        <tr key={exp.id} className="hover:bg-ivory/40">
                          <td className="px-4 py-3">
                            <p className="font-medium text-espresso">{exp.title}</p>
                            {exp.vendorId && (
                              <p className="text-xs text-warm-grey">{vendorName(exp.vendorId)}</p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs text-warm-grey">
                            {catName(exp.categoryId)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {formatCurrency(exp.estimatedAmount, workspace.currency)}
                          </td>
                          <td className="px-4 py-3 text-right font-medium">
                            {formatCurrency(exp.agreedAmount, workspace.currency)}
                          </td>
                          <td className="px-4 py-3 text-right text-emerald-800">
                            {formatCurrency(paid, workspace.currency)}
                          </td>
                          <td className="px-4 py-3 text-right font-medium">
                            {formatCurrency(bal, workspace.currency)}
                          </td>
                          <td className="px-4 py-3 text-xs text-warm-grey">
                            {formatLocalDate(exp.paymentDueDate, dateFormat)}
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              variant={
                                exp.paymentStatus === 'paid'
                                  ? 'sage'
                                  : exp.paymentStatus === 'overdue'
                                  ? 'danger'
                                  : exp.paymentStatus === 'partial'
                                  ? 'champagne'
                                  : 'ivory'
                              }
                            >
                              {exp.paymentStatus}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-right no-print">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEdit(exp)}
                                title="Edit"
                                className="p-1.5 rounded-lg hover:bg-ivory text-warm-grey hover:text-espresso"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDuplicate(exp)}
                                title="Duplicate"
                                className="p-1.5 rounded-lg hover:bg-ivory text-warm-grey hover:text-espresso"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(exp)}
                                title="Delete"
                                className="p-1.5 rounded-lg hover:bg-red-50 text-warm-grey hover:text-red-700"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Cards */}
              <div className="md:hidden divide-y divide-champagne/30">
                {filteredExpenses.map((exp) => {
                  const paid = getExpensePaidAmount(exp, payments);
                  const bal = getExpenseBalanceDue(exp, payments);
                  return (
                    <div key={exp.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-medium text-espresso">{exp.title}</p>
                          <p className="text-xs text-warm-grey">{catName(exp.categoryId)}</p>
                        </div>
                        <Badge variant={exp.paymentStatus === 'paid' ? 'sage' : 'champagne'}>
                          {exp.paymentStatus}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                        <div>
                          <span className="text-warm-grey block">Agreed</span>
                          <span className="font-semibold">
                            {formatCurrency(exp.agreedAmount, workspace.currency)}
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
                            {formatCurrency(bal, workspace.currency)}
                          </span>
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(exp)}>
                          Edit
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(exp)}>
                          Delete
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </>
      )}

      {viewMode === 'categories' && (
        <Card padding={false} className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory/80 border-b border-champagne/40 text-xs uppercase text-warm-grey">
              <tr>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Allocated</th>
                <th className="px-4 py-3 text-right">Estimated</th>
                <th className="px-4 py-3 text-right">Agreed</th>
                <th className="px-4 py-3 text-right">Actual</th>
                <th className="px-4 py-3 text-right">Paid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-champagne/30">
              {categoryBreakdown.map((row) => (
                <tr key={row.category.id} className={row.overBudget ? 'bg-dusty-rose/20' : ''}>
                  <td className="px-4 py-3 font-medium">
                    {row.category.name}
                    {row.overBudget && (
                      <Badge variant="danger" className="ml-2">
                        Over
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatCurrency(row.category.allocatedAmount, workspace.currency)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatCurrency(row.estimated, workspace.currency)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatCurrency(row.agreed, workspace.currency)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatCurrency(row.actual, workspace.currency)}
                  </td>
                  <td className="px-4 py-3 text-right text-emerald-800">
                    {formatCurrency(row.paid, workspace.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {viewMode === 'events' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((ev) => {
            const evExpenses = expenses.filter((e) => e.eventId === ev.id);
            const total = evExpenses.reduce(
              (s, e) => s + (e.actualAmount || e.agreedAmount || e.estimatedAmount),
              0
            );
            return (
              <Card key={ev.id}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-serif text-lg font-semibold">{ev.title}</h3>
                  <Badge variant="champagne">{formatCurrency(total, workspace.currency)}</Badge>
                </div>
                {evExpenses.length === 0 ? (
                  <p className="text-xs text-warm-grey">No expenses linked to this event.</p>
                ) : (
                  <ul className="space-y-1.5 text-sm">
                    {evExpenses.map((e) => (
                      <li key={e.id} className="flex justify-between">
                        <span>{e.title}</span>
                        <span className="font-medium">
                          {formatCurrency(e.agreedAmount || e.estimatedAmount, workspace.currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {viewMode === 'monthly' && (
        <Card>
          <h3 className="font-serif text-lg font-semibold mb-3">Upcoming Payment Due Schedule</h3>
          {expenses.filter((e) => e.paymentDueDate).length === 0 ? (
            <p className="text-sm text-warm-grey">No payment due dates assigned to expenses.</p>
          ) : (
            <ul className="divide-y divide-champagne/30 text-sm">
              {expenses
                .filter((e) => e.paymentDueDate)
                .sort((a, b) => (a.paymentDueDate || '').localeCompare(b.paymentDueDate || ''))
                .map((e) => (
                  <li key={e.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <p className="font-medium">{e.title}</p>
                      <p className="text-xs text-warm-grey">
                        Due {formatLocalDate(e.paymentDueDate, dateFormat)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">
                        {formatCurrency(getExpenseBalanceDue(e, payments), workspace.currency)}
                      </p>
                      <span className="text-xs text-warm-grey">remaining</span>
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </Card>
      )}

      {/* Add/Edit Expense Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingExpense ? 'Edit Expense' : 'Add Expense'}
      >
        <form onSubmit={handleSaveExpense} className="space-y-4">
          <Input
            label="Expense Title *"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g., Venue Rental Deposit"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Category"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            >
              {budgetCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select
              label="Vendor (optional)"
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
              label="Event (optional)"
              value={form.eventId}
              onChange={(e) => setForm({ ...form, eventId: e.target.value })}
            >
              <option value="">None</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Input
              label="Estimated"
              type="number"
              min="0"
              step="0.01"
              value={form.estimatedAmount}
              onChange={(e) => setForm({ ...form, estimatedAmount: Number(e.target.value) })}
            />
            <Input
              label="Agreed"
              type="number"
              min="0"
              step="0.01"
              value={form.agreedAmount}
              onChange={(e) => setForm({ ...form, agreedAmount: Number(e.target.value) })}
            />
            <Input
              label="Actual"
              type="number"
              min="0"
              step="0.01"
              value={form.actualAmount}
              onChange={(e) => setForm({ ...form, actualAmount: Number(e.target.value) })}
            />
            <Input
              label="Paid (if no payments)"
              type="number"
              min="0"
              step="0.01"
              value={form.amountPaid}
              onChange={(e) => setForm({ ...form, amountPaid: Number(e.target.value) })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Payment Due Date"
              type="date"
              value={form.paymentDueDate}
              onChange={(e) => setForm({ ...form, paymentDueDate: e.target.value })}
            />
            <Select
              label="Payment Status"
              value={form.paymentStatus}
              onChange={(e) =>
                setForm({ ...form, paymentStatus: e.target.value as ExpensePaymentStatus })
              }
            >
              <option value="unpaid">Unpaid</option>
              <option value="partial">Partial</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
            </Select>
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
            <Button type="submit">Save Expense</Button>
          </div>
        </form>
      </Modal>

      {/* Category Allocations Modal */}
      <Modal
        open={allocModalOpen}
        onClose={() => setAllocModalOpen(false)}
        title="Category Budget Allocations"
      >
        <form onSubmit={saveAllocations} className="space-y-3">
          <div className="max-h-[55vh] overflow-y-auto space-y-2.5 pr-1">
            {budgetCategories.map((cat) => (
              <div key={cat.id} className="flex items-center justify-between gap-4">
                <span className="text-sm font-medium text-espresso">{cat.name}</span>
                <input
                  type="number"
                  min="0"
                  value={allocEdits[cat.id] ?? 0}
                  onChange={(e) =>
                    setAllocEdits({ ...allocEdits, [cat.id]: Number(e.target.value) })
                  }
                  className="w-32 rounded-lg border border-champagne px-2.5 py-1.5 text-sm text-right"
                />
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-champagne/30">
            <Button variant="outline" onClick={() => setAllocModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Allocations</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => (deleteTarget ? handleDelete(deleteTarget) : undefined)}
        title="Delete Expense"
        message={`Remove "${deleteTarget?.title}" from your budget?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
