import { describe, it, expect } from 'vitest';
import {
  calculateFinancialSummary,
  getExpenseBalanceDue,
  getExpensePaidAmount,
} from '@/services/calculations/finance';
import { calculateGuestSummary } from '@/services/calculations/guests';
import { parseLocalDate, formatLongLocalDate } from '@/utils/date';
import type { Expense, Guest, Payment } from '@/types/wedding';

describe('Financial Calculations Integrity', () => {
  it('prevents double-counting payments linked to expenses', () => {
    const expenses: Expense[] = [
      {
        id: 'exp_1',
        workspaceId: 'w1',
        title: 'Venue',
        categoryId: 'cat_1',
        estimatedAmount: 10000,
        agreedAmount: 10000,
        actualAmount: 10000,
        amountPaid: 4000, // should be overridden by linked payments, not added to them
        paymentStatus: 'partial',
        notes: '',
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
    ];

    const payments: Payment[] = [
      {
        id: 'pay_1',
        workspaceId: 'w1',
        title: 'Deposit 1',
        expenseId: 'exp_1',
        amount: 2500,
        method: 'bank_transfer',
        status: 'paid',
        notes: '',
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
      {
        id: 'pay_2',
        workspaceId: 'w1',
        title: 'Deposit 2',
        expenseId: 'exp_1',
        amount: 1500,
        method: 'card',
        status: 'paid',
        notes: '',
        createdAt: '2026-01-02',
        updatedAt: '2026-01-02',
      },
      {
        id: 'pay_3',
        workspaceId: 'w1',
        title: 'Final Balance',
        expenseId: 'exp_1',
        amount: 6000,
        method: 'bank_transfer',
        status: 'pending',
        notes: '',
        createdAt: '2026-01-03',
        updatedAt: '2026-01-03',
      },
    ];

    expect(getExpensePaidAmount(expenses[0], payments)).toBe(4000);
    expect(getExpenseBalanceDue(expenses[0], payments)).toBe(6000);

    const summary = calculateFinancialSummary(30000, expenses, payments);
    expect(summary.totalPaid).toBe(4000);
    expect(summary.totalOutstanding).toBe(6000);
    expect(summary.remainingFromBudget).toBe(20000);
    expect(summary.upcomingPaymentsTotal).toBe(6000);
  });
});

describe('Guest & Household Calculations Integrity', () => {
  it('calculates attendance and plus-ones accurately without household inflation', () => {
    const guests: Guest[] = [
      {
        id: 'g1',
        workspaceId: 'w1',
        householdId: 'hh1',
        firstName: 'Alice',
        lastName: 'Smith',
        group: 'bride_side',
        ageGroup: 'adult',
        invitationStatus: 'sent',
        rsvpStatus: 'attending',
        plusOneAllowed: true,
        plusOneName: 'Bob',
        plusOneRsvpStatus: 'attending',
        mealPreference: 'Salmon',
        vip: true,
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
      {
        id: 'g2',
        workspaceId: 'w1',
        householdId: 'hh1',
        firstName: 'Charlie',
        lastName: 'Smith',
        group: 'bride_side',
        ageGroup: 'child',
        invitationStatus: 'sent',
        rsvpStatus: 'attending',
        plusOneAllowed: false,
        mealPreference: 'Kids Meal',
        vip: false,
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
      {
        id: 'g3',
        workspaceId: 'w1',
        firstName: 'Diana',
        lastName: 'Lee',
        group: 'mutual',
        ageGroup: 'adult',
        invitationStatus: 'sent',
        rsvpStatus: 'declined',
        plusOneAllowed: false,
        vip: false,
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
    ];

    const summary = calculateGuestSummary(guests);
    expect(summary.totalNamedGuests).toBe(3);
    expect(summary.attendingNamed).toBe(2);
    expect(summary.attendingPlusOnes).toBe(1);
    expect(summary.totalAttending).toBe(3);
    expect(summary.adultsAttending).toBe(2);
    expect(summary.childrenAttending).toBe(1);
    expect(summary.declinedCount).toBe(1);
    expect(summary.responseRatePercent).toBe(100);
  });
});

describe('Local Date Handling', () => {
  it('parses YYYY-MM-DD without UTC day shifting', () => {
    const parsed = parseLocalDate('2027-10-17');
    expect(parsed).not.toBeNull();
    expect(parsed?.getFullYear()).toBe(2027);
    expect(parsed?.getMonth()).toBe(9); // October is 9 (0-indexed)
    expect(parsed?.getDate()).toBe(17);
    expect(formatLongLocalDate('2027-10-17')).toBe('October 17, 2027');
  });
});
