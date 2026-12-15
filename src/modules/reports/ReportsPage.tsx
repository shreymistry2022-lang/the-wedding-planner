import React, { useMemo, useState } from 'react';
import { FileDown, Printer, Table as TableIcon } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { useAppStore } from '@/store/useAppStore';
import { useWorkspaceBundle } from '@/hooks/useWorkspaceData';
import { Card, PageHeader, Button } from '@/components/common/UI';
import { formatCurrency } from '@/utils/format';
import { formatLocalDate, formatLongLocalDate } from '@/utils/date';
import { IS_DEMO_SITE } from '@/config/appMode';
import {
  calculateCategoryBreakdown,
  calculateFinancialSummary,
  getExpenseBalanceDue,
  getExpensePaidAmount,
  getVendorBalanceDue,
  getVendorPaidAmount,
} from '@/services/calculations/finance';
import { calculateGuestSummary } from '@/services/calculations/guests';
import { getThemeById } from '@/styles/themes';

type ReportId =
  | 'budget'
  | 'category'
  | 'vendor_payments'
  | 'outstanding_payments'
  | 'guest_rsvp'
  | 'guest_attendance'
  | 'meal_preference'
  | 'seating_chart'
  | 'task_completion'
  | 'event_schedule'
  | 'shopping';

const REPORT_LIST: { id: ReportId; title: string }[] = [
  { id: 'budget', title: '1. Wedding Budget Report' },
  { id: 'category', title: '2. Expense Category Report' },
  { id: 'vendor_payments', title: '3. Vendor Payment Report' },
  { id: 'outstanding_payments', title: '4. Outstanding Payment Report' },
  { id: 'guest_rsvp', title: '5. Guest RSVP Report' },
  { id: 'guest_attendance', title: '6. Guest Attendance Report' },
  { id: 'meal_preference', title: '7. Meal Preference Report' },
  { id: 'seating_chart', title: '8. Seating Chart Report' },
  { id: 'task_completion', title: '9. Task Completion Report' },
  { id: 'event_schedule', title: '10. Event Schedule Report' },
  { id: 'shopping', title: '11. Shopping Report' },
];

interface ReportAnalytics {
  title: string;
  headers: string[];
  rows: (string | number)[][];
  kpis: { label: string; value: string | number }[];
  barChart?: {
    title: string;
    data: Record<string, string | number>[];
    series: { key: string; label: string; color: string }[];
  };
  pieChart?: {
    title: string;
    data: { name: string; value: number }[];
  };
}

export function ReportsPage() {
  const activeWorkspaceId = useAppStore((s) => s.preferences.activeWorkspaceId);
  const dateFormat = useAppStore((s) => s.preferences.dateFormat);
  const themeId = useAppStore((s) => s.preferences.themeId);
  const customThemeColors = useAppStore((s) => s.preferences.customThemeColors);
  const darkMode = useAppStore((s) => Boolean(s.preferences.darkMode));
  const openDemoUpgradeModal = useAppStore((s) => s.openDemoUpgradeModal);
  const activeTheme = getThemeById(themeId, customThemeColors, darkMode);
  const bundle = useWorkspaceBundle(activeWorkspaceId);
  const {
    workspace,
    budgetCategories,
    expenses,
    payments,
    vendors,
    guests,
    seatingTables,
    tasks,
    events,
    shoppingItems,
  } = bundle;

  const [selectedReport, setSelectedReport] = useState<ReportId>('budget');

  const reportData = useMemo((): ReportAnalytics => {
    if (!workspace) return { title: '', headers: [], rows: [], kpis: [] };
    const cur = workspace.currency;
    const colors = activeTheme.chartColors;

    switch (selectedReport) {
      case 'budget': {
        const fin = calculateFinancialSummary(workspace.estimatedBudget, expenses, payments);
        return {
          title: 'Wedding Budget Report',
          headers: ['Expense', 'Category', 'Estimated', 'Agreed', 'Actual', 'Paid', 'Balance'],
          rows: expenses.map((e) => [
            e.title,
            budgetCategories.find((c) => c.id === e.categoryId)?.name || '—',
            formatCurrency(e.estimatedAmount, cur),
            formatCurrency(e.agreedAmount, cur),
            formatCurrency(e.actualAmount, cur),
            formatCurrency(getExpensePaidAmount(e, payments), cur),
            formatCurrency(getExpenseBalanceDue(e, payments), cur),
          ]),
          kpis: [
            { label: 'Total Budget', value: formatCurrency(workspace.estimatedBudget, cur) },
            { label: 'Agreed Cost', value: formatCurrency(fin.totalAgreed, cur) },
            { label: 'Total Paid', value: formatCurrency(fin.totalPaid, cur) },
            { label: 'Balance Due', value: formatCurrency(fin.totalOutstanding, cur) },
          ],
          barChart: {
            title: 'Agreed vs. Paid by Expense',
            data: expenses.slice(0, 8).map((e) => ({
              name: e.title.length > 14 ? `${e.title.slice(0, 13)}…` : e.title,
              Agreed: e.agreedAmount || e.estimatedAmount,
              Paid: getExpensePaidAmount(e, payments),
            })),
            series: [
              { key: 'Agreed', label: 'Agreed', color: colors[1] },
              { key: 'Paid', label: 'Paid', color: colors[0] },
            ],
          },
          pieChart: {
            title: 'Paid vs. Outstanding',
            data: [
              { name: 'Paid', value: fin.totalPaid },
              { name: 'Outstanding', value: fin.totalOutstanding },
            ].filter((d) => d.value > 0),
          },
        };
      }
      case 'category': {
        const breakdown = calculateCategoryBreakdown(budgetCategories, expenses, payments);
        const activeCats = breakdown.filter(
          (r) => r.category.allocatedAmount > 0 || r.estimated > 0 || r.actual > 0 || r.agreed > 0
        );
        return {
          title: 'Expense Category Report',
          headers: ['Category', 'Allocated', 'Estimated', 'Agreed', 'Actual', 'Paid'],
          rows: breakdown.map((r) => [
            r.category.name,
            formatCurrency(r.category.allocatedAmount, cur),
            formatCurrency(r.estimated, cur),
            formatCurrency(r.agreed, cur),
            formatCurrency(r.actual, cur),
            formatCurrency(r.paid, cur),
          ]),
          kpis: [
            { label: 'Categories', value: activeCats.length },
            {
              label: 'Over Budget',
              value: activeCats.filter((c) => c.overBudget).length,
            },
            {
              label: 'Total Allocated',
              value: formatCurrency(
                activeCats.reduce((s, c) => s + c.category.allocatedAmount, 0),
                cur
              ),
            },
          ],
          barChart: {
            title: 'Allocated vs. Actual/Agreed by Category',
            data: activeCats.slice(0, 8).map((r) => ({
              name:
                r.category.name.length > 12 ? `${r.category.name.slice(0, 11)}…` : r.category.name,
              Allocated: r.category.allocatedAmount,
              Committed: r.actual > 0 ? r.actual : r.agreed,
            })),
            series: [
              { key: 'Allocated', label: 'Allocated', color: colors[1] },
              { key: 'Committed', label: 'Actual/Agreed', color: colors[0] },
            ],
          },
        };
      }
      case 'vendor_payments': {
        const booked = vendors.filter((v) => v.status === 'booked' || v.status === 'completed').length;
        const agreed = vendors.reduce((s, v) => s + (v.agreedPrice || v.quotedPrice), 0);
        const paid = vendors.reduce((s, v) => s + getVendorPaidAmount(v, payments), 0);
        const statusCounts: Record<string, number> = {};
        vendors.forEach((v) => {
          const label = v.status.replace('_', ' ');
          statusCounts[label] = (statusCounts[label] || 0) + 1;
        });
        return {
          title: 'Vendor Payment Report',
          headers: ['Vendor', 'Category', 'Status', 'Agreed', 'Paid', 'Balance Due'],
          rows: vendors.map((v) => [
            v.businessName,
            v.category,
            v.status,
            formatCurrency(v.agreedPrice || v.quotedPrice, cur),
            formatCurrency(getVendorPaidAmount(v, payments), cur),
            formatCurrency(getVendorBalanceDue(v, payments), cur),
          ]),
          kpis: [
            { label: 'Total Vendors', value: vendors.length },
            { label: 'Booked', value: booked },
            { label: 'Total Agreed', value: formatCurrency(agreed, cur) },
            { label: 'Total Paid', value: formatCurrency(paid, cur) },
          ],
          barChart: {
            title: 'Paid vs. Balance Due by Vendor',
            data: vendors.slice(0, 7).map((v) => ({
              name:
                v.businessName.length > 13 ? `${v.businessName.slice(0, 12)}…` : v.businessName,
              Paid: getVendorPaidAmount(v, payments),
              Balance: getVendorBalanceDue(v, payments),
            })),
            series: [
              { key: 'Paid', label: 'Paid', color: colors[0] },
              { key: 'Balance', label: 'Balance Due', color: colors[2] },
            ],
          },
          pieChart: {
            title: 'Vendor Booking Status',
            data: Object.entries(statusCounts).map(([name, value]) => ({ name, value })),
          },
        };
      }
      case 'outstanding_payments': {
        const unpaid = payments.filter((p) => p.status !== 'paid' && p.status !== 'cancelled');
        const totalRemaining = unpaid.reduce((s, p) => s + p.amount, 0);
        const overdueCount = unpaid.filter((p) => p.status === 'overdue').length;
        return {
          title: 'Outstanding Payment Report',
          headers: ['Payment Title', 'Vendor', 'Amount', 'Due Date', 'Status'],
          rows: unpaid.map((p) => [
            p.title,
            vendors.find((v) => v.id === p.vendorId)?.businessName || '—',
            formatCurrency(p.amount, cur),
            formatLocalDate(p.dueDate, dateFormat),
            p.status,
          ]),
          kpis: [
            { label: 'Scheduled / Unpaid', value: unpaid.length },
            { label: 'Total Outstanding', value: formatCurrency(totalRemaining, cur) },
            { label: 'Overdue Items', value: overdueCount },
          ],
          barChart: {
            title: 'Upcoming & Overdue Payment Amounts',
            data: unpaid.slice(0, 8).map((p) => ({
              name: p.title.length > 14 ? `${p.title.slice(0, 13)}…` : p.title,
              Amount: p.amount,
            })),
            series: [{ key: 'Amount', label: 'Amount Due', color: colors[0] }],
          },
        };
      }
      case 'guest_rsvp':
      case 'guest_attendance': {
        const s = calculateGuestSummary(guests);
        const sideMap: Record<string, number> = {
          "Bride's Side": guests.filter((g) => g.group === 'bride_side').length,
          "Groom's Side": guests.filter((g) => g.group === 'groom_side').length,
          Mutual: guests.filter((g) => g.group === 'mutual').length,
          Other: guests.filter((g) => g.group === 'other').length,
        };
        const isAttendance = selectedReport === 'guest_attendance';
        return {
          title: isAttendance ? 'Guest Attendance Summary' : 'Guest RSVP Report',
          headers: isAttendance
            ? ['Metric', 'Count']
            : ['Guest Name', 'Side', 'RSVP', 'Plus-One', 'Meal', 'Table'],
          rows: isAttendance
            ? [
                ['Named Guests Listed', s.totalNamedGuests],
                ['Invited Guests', s.totalInvitedCount],
                ['Confirmed Attending (Named)', s.attendingNamed],
                ['Confirmed Plus-Ones', s.attendingPlusOnes],
                ['Total Attending Headcount', s.totalAttending],
                ['Adults Attending', s.adultsAttending],
                ['Children Attending', s.childrenAttending],
                ['Declined', s.declinedCount],
                ['Awaiting / Maybe', s.awaitingOrMaybeCount],
                ['Response Rate', `${s.responseRatePercent}%`],
              ]
            : guests.map((g) => [
                `${g.firstName} ${g.lastName}`,
                g.group.replace('_', ' '),
                g.rsvpStatus.replace('_', ' '),
                g.plusOneAllowed ? g.plusOneName || 'Allowed' : 'No',
                g.mealPreference || '—',
                seatingTables.find((t) => t.id === g.tableId)?.name || 'Unassigned',
              ]),
          kpis: [
            { label: 'Total Listed', value: s.totalNamedGuests },
            { label: 'Total Attending', value: s.totalAttending },
            { label: 'Response Rate', value: `${s.responseRatePercent}%` },
            { label: 'Declined', value: s.declinedCount },
          ],
          barChart: {
            title: 'Guests by Side / Group',
            data: Object.entries(sideMap)
              .filter(([, count]) => count > 0)
              .map(([name, Guests]) => ({ name, Guests })),
            series: [{ key: 'Guests', label: 'Guests', color: colors[0] }],
          },
          pieChart: {
            title: 'RSVP Status Breakdown',
            data: [
              { name: 'Attending', value: s.attendingNamed },
              { name: 'Awaiting', value: s.awaitingOrMaybeCount },
              { name: 'Declined', value: s.declinedCount },
              { name: 'Not Invited', value: s.notInvitedCount },
            ].filter((d) => d.value > 0),
          },
        };
      }
      case 'meal_preference': {
        const s = calculateGuestSummary(guests);
        const mealEntries = Object.entries(s.mealBreakdown);
        return {
          title: 'Meal Preference Report (Attending Guests)',
          headers: ['Meal Choice', 'Count'],
          rows: mealEntries.map(([meal, count]) => [meal, count]),
          kpis: [
            { label: 'Attending Guests', value: s.attendingNamed },
            { label: 'Meal Options', value: mealEntries.length },
          ],
          barChart: {
            title: 'Meal Selections Count',
            data: mealEntries.map(([name, Count]) => ({ name, Count })),
            series: [{ key: 'Count', label: 'Guests', color: colors[0] }],
          },
          pieChart: {
            title: 'Meal Distribution',
            data: mealEntries.map(([name, value]) => ({ name, value })),
          },
        };
      }
      case 'seating_chart': {
        const totalCap = seatingTables.reduce((s, t) => s + t.capacity, 0);
        const totalSeated = guests.filter((g) => Boolean(g.tableId)).length;
        return {
          title: 'Seating Chart Report',
          headers: ['Table', 'Shape', 'Capacity', 'Assigned Guests'],
          rows: seatingTables.map((t) => {
            const list = guests
              .filter((g) => g.tableId === t.id)
              .map((g) => `${g.firstName} ${g.lastName}`)
              .join(', ');
            return [t.name, t.shape, t.capacity, list || 'Empty'];
          }),
          kpis: [
            { label: 'Tables', value: seatingTables.length },
            { label: 'Total Capacity', value: totalCap },
            { label: 'Seated Guests', value: totalSeated },
            { label: 'Open Seats', value: Math.max(0, totalCap - totalSeated) },
          ],
          barChart: {
            title: 'Table Occupancy vs. Capacity',
            data: seatingTables.map((t) => ({
              name: t.name.length > 14 ? `${t.name.slice(0, 13)}…` : t.name,
              Seated: guests.filter((g) => g.tableId === t.id).length,
              Capacity: t.capacity,
            })),
            series: [
              { key: 'Seated', label: 'Seated', color: colors[0] },
              { key: 'Capacity', label: 'Capacity', color: colors[1] },
            ],
          },
        };
      }
      case 'task_completion': {
        const completed = tasks.filter((t) => t.status === 'completed').length;
        const inProg = tasks.filter((t) => t.status === 'in_progress').length;
        const notStarted = tasks.filter((t) => t.status === 'not_started').length;
        const onHold = tasks.filter((t) => t.status === 'on_hold').length;
        const pct = tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0;
        const prioCounts = {
          High: tasks.filter((t) => t.priority === 'high').length,
          Medium: tasks.filter((t) => t.priority === 'medium').length,
          Low: tasks.filter((t) => t.priority === 'low').length,
        };
        return {
          title: 'Task Completion Report',
          headers: ['Task', 'Phase', 'Priority', 'Due Date', 'Assigned', 'Status'],
          rows: tasks.map((t) => [
            t.title,
            t.timelineCategory.replace('_', ' '),
            t.priority,
            formatLocalDate(t.dueDate, dateFormat),
            t.assignedTo || '—',
            t.status.replace('_', ' '),
          ]),
          kpis: [
            { label: 'Total Tasks', value: tasks.length },
            { label: 'Completed', value: completed },
            { label: 'Completion Rate', value: `${pct}%` },
          ],
          barChart: {
            title: 'Tasks by Priority',
            data: Object.entries(prioCounts).map(([name, Tasks]) => ({ name, Tasks })),
            series: [{ key: 'Tasks', label: 'Tasks', color: colors[0] }],
          },
          pieChart: {
            title: 'Task Status Breakdown',
            data: [
              { name: 'Completed', value: completed },
              { name: 'In Progress', value: inProg },
              { name: 'Not Started', value: notStarted },
              { name: 'On Hold', value: onHold },
            ].filter((d) => d.value > 0),
          },
        };
      }
      case 'event_schedule': {
        const totalActivities = events.reduce((s, e) => s + e.timelineItems.length, 0);
        return {
          title: 'Event Schedule Report',
          headers: ['Event', 'Date', 'Time', 'Venue', 'Activities'],
          rows: events.map((ev) => [
            ev.title,
            formatLocalDate(ev.date, dateFormat),
            `${ev.startTime || '—'} ${ev.endTime ? `– ${ev.endTime}` : ''}`,
            ev.venue || '—',
            ev.timelineItems.map((i) => `${i.time} ${i.title}`).join('; ') || '—',
          ]),
          kpis: [
            { label: 'Scheduled Events', value: events.length },
            { label: 'Timeline Activities', value: totalActivities },
          ],
          barChart: {
            title: 'Activities Scheduled per Event',
            data: events.map((ev) => ({
              name: ev.title.length > 15 ? `${ev.title.slice(0, 14)}…` : ev.title,
              Activities: ev.timelineItems.length,
            })),
            series: [{ key: 'Activities', label: 'Activities', color: colors[0] }],
          },
        };
      }
      case 'shopping': {
        const totalEst = shoppingItems.reduce(
          (s, i) => s + (i.estimatedPrice || 0) * (i.quantity || 1),
          0
        );
        const totalAct = shoppingItems.reduce(
          (s, i) => s + (i.actualPrice || 0) * (i.quantity || 1),
          0
        );
        const purchased = shoppingItems.filter((i) => i.status === 'purchased').length;
        const needed = shoppingItems.filter((i) => i.status === 'needed').length;
        const ordered = shoppingItems.filter((i) => i.status === 'ordered').length;
        return {
          title: 'Shopping Report',
          headers: ['Item', 'Category', 'Qty', 'Estimated', 'Actual', 'Status'],
          rows: shoppingItems.map((i) => [
            i.item,
            i.category,
            i.quantity,
            formatCurrency(i.estimatedPrice * i.quantity, cur),
            formatCurrency(i.actualPrice * i.quantity, cur),
            i.status,
          ]),
          kpis: [
            { label: 'Total Items', value: shoppingItems.length },
            { label: 'Purchased', value: purchased },
            { label: 'Estimated Total', value: formatCurrency(totalEst, cur) },
            { label: 'Actual Spend', value: formatCurrency(totalAct, cur) },
          ],
          barChart: {
            title: 'Estimated vs. Actual Spend by Item',
            data: shoppingItems.slice(0, 8).map((i) => ({
              name: i.item.length > 14 ? `${i.item.slice(0, 13)}…` : i.item,
              Estimated: i.estimatedPrice * i.quantity,
              Actual: i.actualPrice * i.quantity,
            })),
            series: [
              { key: 'Estimated', label: 'Estimated', color: colors[1] },
              { key: 'Actual', label: 'Actual', color: colors[0] },
            ],
          },
          pieChart: {
            title: 'Shopping Status',
            data: [
              { name: 'Purchased', value: purchased },
              { name: 'Needed', value: needed },
              { name: 'Ordered', value: ordered },
            ].filter((d) => d.value > 0),
          },
        };
      }
    }
  }, [
    selectedReport,
    workspace,
    expenses,
    budgetCategories,
    payments,
    vendors,
    guests,
    seatingTables,
    tasks,
    events,
    shoppingItems,
    dateFormat,
    activeTheme,
  ]);

  if (!workspace) return null;

  const exportPdf = () => {
    if (IS_DEMO_SITE) {
      openDemoUpgradeModal('PDF Report Export');
      return;
    }
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(reportData.title, 14, 18);
    doc.setFontSize(10);
    doc.text(
      `${workspace.title} · ${formatLongLocalDate(workspace.weddingDate)}`,
      14,
      25
    );
    autoTable(doc, {
      startY: 32,
      head: [reportData.headers],
      body: reportData.rows.map((r) => r.map((cell) => String(cell))),
      styles: { fontSize: 8.5, cellPadding: 3 },
      headStyles: { fillColor: [71, 59, 54], textColor: [255, 253, 249] },
    });
    doc.save(`${reportData.title.replace(/\s+/g, '-')}.pdf`);
  };

  const exportCsv = () => {
    if (IS_DEMO_SITE) {
      openDemoUpgradeModal('CSV Report Export');
      return;
    }
    const aoa = [reportData.headers, ...reportData.rows];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Report');
    XLSX.writeFile(wb, `${reportData.title.replace(/\s+/g, '-')}.csv`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Visual analytics, charts, and printable PDF/CSV reports from your live wedding records."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={exportCsv}>
              <TableIcon className="w-3.5 h-3.5" /> Export CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                IS_DEMO_SITE ? openDemoUpgradeModal('Print Report View') : window.print()
              }
            >
              <Printer className="w-3.5 h-3.5" /> Print View
            </Button>
            <Button size="sm" onClick={exportPdf}>
              <FileDown className="w-3.5 h-3.5" /> Export PDF
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <Card className="lg:col-span-1 space-y-1.5 no-print self-start" padding={false}>
          <div className="p-3 border-b border-champagne/40">
            <p className="text-xs font-semibold uppercase tracking-wider text-warm-grey">
              Select Report
            </p>
          </div>
          <div className="p-2 space-y-1">
            {REPORT_LIST.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedReport(r.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors ${
                  selectedReport === r.id
                    ? 'bg-espresso text-cream font-medium'
                    : 'text-espresso/85 hover:bg-ivory'
                }`}
              >
                {r.title}
              </button>
            ))}
          </div>
        </Card>

        <div className="lg:col-span-3 space-y-5">
          {/* Header + KPI Strip */}
          <Card className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-champagne/40">
              <div>
                <h2 className="font-serif text-xl font-semibold text-espresso">
                  {reportData.title}
                </h2>
                <p className="text-xs text-warm-grey mt-0.5">
                  {workspace.title} · {formatLongLocalDate(workspace.weddingDate)}
                </p>
              </div>
            </div>

            {reportData.kpis.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {reportData.kpis.map((k, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-ivory/80 border border-champagne/50"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-warm-grey">
                      {k.label}
                    </p>
                    <p className="font-serif text-lg font-semibold text-espresso mt-0.5">
                      {k.value}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Charts Row */}
            {(reportData.barChart?.data.length || reportData.pieChart?.data.length) ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                {reportData.barChart && reportData.barChart.data.length > 0 && (
                  <div
                    className={`p-4 rounded-xl bg-ivory/50 border border-champagne/40 ${
                      reportData.pieChart && reportData.pieChart.data.length > 0
                        ? 'md:col-span-2'
                        : 'md:col-span-3'
                    }`}
                  >
                    <p className="text-xs font-semibold text-espresso mb-3">
                      {reportData.barChart.title}
                    </p>
                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={reportData.barChart.data}>
                          <XAxis
                            dataKey="name"
                            tick={{ fontSize: 10, fill: activeTheme.swatches.warmGrey }}
                          />
                          <YAxis tick={{ fontSize: 10, fill: activeTheme.swatches.warmGrey }} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: activeTheme.swatches.cream,
                              borderColor: activeTheme.swatches.champagne,
                              borderRadius: '10px',
                              color: activeTheme.swatches.espresso,
                              fontSize: '12px',
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: '11px' }} />
                          {reportData.barChart.series.map((s) => (
                            <Bar
                              key={s.key}
                              dataKey={s.key}
                              name={s.label}
                              fill={s.color}
                              radius={[4, 4, 0, 0]}
                            />
                          ))}
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {reportData.pieChart && reportData.pieChart.data.length > 0 && (
                  <div className="p-4 rounded-xl bg-ivory/50 border border-champagne/40">
                    <p className="text-xs font-semibold text-espresso mb-3">
                      {reportData.pieChart.title}
                    </p>
                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={reportData.pieChart.data}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="45%"
                            innerRadius={38}
                            outerRadius={64}
                            paddingAngle={3}
                          >
                            {reportData.pieChart.data.map((_, i) => (
                              <Cell
                                key={i}
                                fill={activeTheme.chartColors[i % activeTheme.chartColors.length]}
                              />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: activeTheme.swatches.cream,
                              borderColor: activeTheme.swatches.champagne,
                              borderRadius: '10px',
                              fontSize: '12px',
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: '11px' }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </Card>

          {/* Detailed Data Table */}
          <Card className="overflow-hidden" padding={false}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-ivory/80 border-b border-champagne/40 text-xs uppercase text-warm-grey">
                  <tr>
                    {reportData.headers.map((h, i) => (
                      <th key={i} className="px-4 py-3">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-champagne/30">
                  {reportData.rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={reportData.headers.length}
                        className="px-4 py-8 text-center text-warm-grey"
                      >
                        No records available for this report yet.
                      </td>
                    </tr>
                  ) : (
                    reportData.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-ivory/40">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-4 py-2.5 text-xs sm:text-sm">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
