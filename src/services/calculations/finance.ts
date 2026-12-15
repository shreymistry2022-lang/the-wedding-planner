import type { BudgetCategory, Expense, Payment, Vendor } from '@/types/wedding';

export interface FinancialSummary {
  totalEstimated: number;
  totalAgreed: number;
  totalActual: number;
  totalPaid: number;
  totalOutstanding: number;
  remainingFromBudget: number;
  upcomingPaymentsTotal: number;
  overduePaymentsTotal: number;
  upcomingPaymentsCount: number;
  overduePaymentsCount: number;
}

/**
 * Computes expense effective cost (actual if > 0, else agreed if > 0, else estimated).
 */
export function getExpenseEffectiveCost(expense: Expense): number {
  if (expense.actualAmount > 0) return expense.actualAmount;
  if (expense.agreedAmount > 0) return expense.agreedAmount;
  return expense.estimatedAmount;
}

/**
 * Computes amount paid for a specific expense using Payment records if any are linked,
 * otherwise falls back to expense.amountPaid — preventing double-counting.
 */
export function getExpensePaidAmount(expense: Expense, payments: Payment[]): number {
  const linked = payments.filter((p) => p.expenseId === expense.id && p.status !== 'cancelled');
  if (linked.length > 0) {
    return linked
      .filter((p) => p.status === 'paid' || p.status === 'partially_paid')
      .reduce((sum, p) => sum + p.amount, 0);
  }
  return expense.amountPaid;
}

export function getExpenseBalanceDue(expense: Expense, payments: Payment[]): number {
  const cost = expense.agreedAmount > 0 ? expense.agreedAmount : getExpenseEffectiveCost(expense);
  const paid = getExpensePaidAmount(expense, payments);
  return Math.max(0, cost - paid);
}

/**
 * Computes vendor paid amount using Payment records if linked, else vendor.amountPaid.
 */
export function getVendorPaidAmount(vendor: Vendor, payments: Payment[]): number {
  const linked = payments.filter((p) => p.vendorId === vendor.id && p.status !== 'cancelled');
  if (linked.length > 0) {
    return linked
      .filter((p) => p.status === 'paid' || p.status === 'partially_paid')
      .reduce((sum, p) => sum + p.amount, 0);
  }
  return vendor.amountPaid;
}

export function getVendorBalanceDue(vendor: Vendor, payments: Payment[]): number {
  const agreed = vendor.agreedPrice > 0 ? vendor.agreedPrice : vendor.quotedPrice;
  const paid = getVendorPaidAmount(vendor, payments);
  return Math.max(0, agreed - paid);
}

/**
 * Computes workspace-wide financial summary without double-counting payments across
 * expenses and standalone vendor payments.
 */
export function calculateFinancialSummary(
  estimatedBudget: number,
  expenses: Expense[],
  payments: Payment[]
): FinancialSummary {
  const totalEstimated = expenses.reduce((sum, e) => sum + (e.estimatedAmount || 0), 0);
  const totalAgreed = expenses.reduce((sum, e) => sum + (e.agreedAmount || 0), 0);
  const totalActual = expenses.reduce((sum, e) => sum + (e.actualAmount || 0), 0);

  // Paid from expenses (using linked payments where available)
  const paidViaExpenses = expenses.reduce((sum, e) => sum + getExpensePaidAmount(e, payments), 0);

  // Plus any paid payments NOT linked to an expense (so they aren't lost, and linked ones aren't double-counted)
  const standalonePaid = payments
    .filter((p) => !p.expenseId && (p.status === 'paid' || p.status === 'partially_paid'))
    .reduce((sum, p) => sum + p.amount, 0);

  const totalPaid = paidViaExpenses + standalonePaid;

  const totalCommittedOrActual = expenses.reduce(
    (sum, e) => sum + (e.actualAmount > 0 ? e.actualAmount : e.agreedAmount > 0 ? e.agreedAmount : 0),
    0
  );

  const totalOutstanding = Math.max(
    0,
    expenses.reduce((sum, e) => sum + getExpenseBalanceDue(e, payments), 0)
  );

  // Actual spending uses totalActual if recorded, else totalPaid
  const effectiveSpent = totalActual > 0 ? totalActual : totalCommittedOrActual > 0 ? totalCommittedOrActual : totalPaid;
  const remainingFromBudget = estimatedBudget - effectiveSpent;

  const pendingPayments = payments.filter((p) => p.status === 'pending');
  const overduePayments = payments.filter((p) => p.status === 'overdue');

  return {
    totalEstimated,
    totalAgreed,
    totalActual,
    totalPaid,
    totalOutstanding,
    remainingFromBudget,
    upcomingPaymentsTotal: pendingPayments.reduce((s, p) => s + p.amount, 0),
    overduePaymentsTotal: overduePayments.reduce((s, p) => s + p.amount, 0),
    upcomingPaymentsCount: pendingPayments.length,
    overduePaymentsCount: overduePayments.length,
  };
}

export function calculateCategoryBreakdown(
  categories: BudgetCategory[],
  expenses: Expense[],
  payments: Payment[]
) {
  return categories.map((cat) => {
    const catExpenses = expenses.filter((e) => e.categoryId === cat.id);
    const estimated = catExpenses.reduce((s, e) => s + e.estimatedAmount, 0);
    const agreed = catExpenses.reduce((s, e) => s + e.agreedAmount, 0);
    const actual = catExpenses.reduce((s, e) => s + e.actualAmount, 0);
    const paid = catExpenses.reduce((s, e) => s + getExpensePaidAmount(e, payments), 0);
    return {
      category: cat,
      estimated,
      agreed,
      actual,
      paid,
      overBudget: cat.allocatedAmount > 0 && (actual > cat.allocatedAmount || agreed > cat.allocatedAmount),
    };
  });
}
