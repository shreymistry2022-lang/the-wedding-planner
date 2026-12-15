import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  MapPin,
  Wallet,
  Users,
  CheckSquare,
  Briefcase,
  CreditCard,
  Plus,
  ArrowRight,
  Clock,
  Camera,
} from 'lucide-react';
import { db } from '@/database/db';
import { updateWeddingWorkspace } from '@/database/repositories/workspaceRepo';
import { processLocalImageFile } from '@/utils/image';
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
} from 'recharts';
import { useAppStore } from '@/store/useAppStore';
import { useWorkspaceBundle } from '@/hooks/useWorkspaceData';
import { Card, PageHeader, StatCard, Button, Badge } from '@/components/common/UI';
import { formatCurrency } from '@/utils/format';
import { daysUntilDate, formatLocalDate, formatLongLocalDate } from '@/utils/date';
import {
  calculateCategoryBreakdown,
  calculateFinancialSummary,
} from '@/services/calculations/finance';
import { calculateGuestSummary } from '@/services/calculations/guests';
import { getThemeById } from '@/styles/themes';

export function DashboardPage() {
  const navigate = useNavigate();
  const activeWorkspaceId = useAppStore((s) => s.preferences.activeWorkspaceId);
  const dateFormat = useAppStore((s) => s.preferences.dateFormat);
  const runMutation = useAppStore((s) => s.runMutation);
  const themeId = useAppStore((s) => s.preferences.themeId);
  const customThemeColors = useAppStore((s) => s.preferences.customThemeColors);
  const darkMode = useAppStore((s) => Boolean(s.preferences.darkMode));
  const activeTheme = getThemeById(themeId, customThemeColors, darkMode);
  const CHART_COLORS = activeTheme.chartColors;
  const bundle = useWorkspaceBundle(activeWorkspaceId);
  const { workspace, budgetCategories, expenses, payments, guests, tasks, vendors, events } = bundle;

  if (!workspace) return null;

  const finance = calculateFinancialSummary(workspace.estimatedBudget, expenses, payments);
  const guestStats = calculateGuestSummary(guests);
  const categoryBreakdown = calculateCategoryBreakdown(budgetCategories, expenses, payments)
    .filter((c) => c.estimated > 0 || c.actual > 0 || c.agreed > 0)
    .slice(0, 7)
    .map((c) => ({
      name: c.category.name.length > 12 ? `${c.category.name.slice(0, 11)}…` : c.category.name,
      Estimated: c.estimated,
      Actual: c.actual > 0 ? c.actual : c.agreed,
    }));

  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const taskPercent = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  const bookedVendors = vendors.filter(
    (v) => v.status === 'booked' || v.status === 'completed'
  ).length;

  const daysLeft = daysUntilDate(workspace.weddingDate);

  const rsvpChartData = [
    { name: 'Attending', value: guestStats.attendingNamed },
    { name: 'Declined', value: guestStats.declinedCount },
    { name: 'Awaiting', value: guestStats.awaitingOrMaybeCount },
    { name: 'Not Invited', value: guestStats.notInvitedCount },
  ].filter((d) => d.value > 0);

  const upcomingTasks = tasks
    .filter((t) => t.status !== 'completed' && t.dueDate)
    .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''))
    .slice(0, 5);

  const upcomingEvents = events.slice(0, 4);

  const actualSpending =
    finance.totalActual > 0
      ? finance.totalActual
      : finance.totalAgreed > 0
      ? finance.totalAgreed
      : finance.totalPaid;

  const handleQuickCouplePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await processLocalImageFile(file, 900, 0.85);
    await runMutation(() =>
      updateWeddingWorkspace(workspace.id, { couplePhotoDataUrl: dataUrl })
    );
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${workspace.coupleFirstName} & ${workspace.partnerFirstName}`}
        subtitle={`${formatLongLocalDate(workspace.weddingDate)}${
          workspace.location ? ` · ${workspace.location}` : ''
        }`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => navigate('/budget')}>
              <Plus className="w-3.5 h-3.5" /> Expense
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/guests')}>
              <Plus className="w-3.5 h-3.5" /> Guest
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/vendors')}>
              <Plus className="w-3.5 h-3.5" /> Vendor
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/tasks')}>
              <Plus className="w-3.5 h-3.5" /> Task
            </Button>
            <Button size="sm" onClick={() => navigate('/payments')}>
              <CreditCard className="w-3.5 h-3.5" /> Record Payment
            </Button>
          </>
        }
      />

      {/* Top Hero Banner */}
      <Card className="bg-gradient-to-br from-cream via-ivory to-dusty-rose/50 border-champagne/70">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4 sm:gap-5">
            {/* Couple Portrait Frame */}
            <label
              title="Upload Couple Photo"
              className="group relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border-2 border-champagne bg-cream overflow-hidden shrink-0 flex items-center justify-center cursor-pointer shadow-editorial"
            >
              {workspace.couplePhotoDataUrl ? (
                <>
                  <img
                    src={workspace.couplePhotoDataUrl}
                    alt={`${workspace.coupleFirstName} & ${workspace.partnerFirstName}`}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute inset-0 bg-espresso/45 text-cream text-[10px] font-medium flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    Change
                  </span>
                </>
              ) : (
                <div className="text-center p-2">
                  <Camera className="w-5 h-5 text-warm-grey mx-auto" />
                  <span className="block text-[10px] text-warm-grey mt-1">Add Photo</span>
                </div>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleQuickCouplePhoto}
                className="hidden"
              />
            </label>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-warm-grey">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-espresso/70" />
                  {formatLongLocalDate(workspace.weddingDate)}
                </span>
                {workspace.venue && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-espresso/70" />
                    {workspace.venue}
                  </span>
                )}
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-espresso tracking-tight">
                {workspace.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="px-5 py-3 rounded-2xl bg-cream/95 border border-champagne text-center min-w-[130px] shadow-sm">
              <p className="font-serif text-3xl font-semibold text-espresso">
                {daysLeft !== null ? (daysLeft >= 0 ? daysLeft : 'Passed') : '—'}
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-warm-grey mt-0.5">
                {daysLeft !== null && daysLeft >= 0 ? 'Days Until Wedding' : 'Countdown'}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Budget"
          value={formatCurrency(workspace.estimatedBudget, workspace.currency)}
          subtext={`Actual/Committed: ${formatCurrency(actualSpending, workspace.currency)}`}
          icon={<Wallet className="w-5 h-5" />}
          accent="champagne"
        />
        <StatCard
          label="Remaining Budget"
          value={formatCurrency(finance.remainingFromBudget, workspace.currency)}
          subtext={`Paid so far: ${formatCurrency(finance.totalPaid, workspace.currency)}`}
          icon={<CreditCard className="w-5 h-5" />}
          accent="sage"
        />
        <StatCard
          label="Guests & RSVP"
          value={`${guestStats.totalAttending} Attending`}
          subtext={`${guestStats.totalNamedGuests} listed · ${guestStats.responseRatePercent}% responded`}
          icon={<Users className="w-5 h-5" />}
          accent="rose"
        />
        <StatCard
          label="Checklist Progress"
          value={`${taskPercent}%`}
          subtext={`${completedTasks} of ${tasks.length} tasks · ${bookedVendors}/${vendors.length} vendors booked`}
          icon={<CheckSquare className="w-5 h-5" />}
          accent="espresso"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-serif text-lg font-semibold text-espresso">
                Budget Breakdown by Category
              </h3>
              <p className="text-xs text-warm-grey">Estimated vs. Actual / Agreed spending</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/budget')}>
              View Budget <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
          {categoryBreakdown.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryBreakdown}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: activeTheme.swatches.warmGrey }} />
                  <YAxis tick={{ fontSize: 11, fill: activeTheme.swatches.warmGrey }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: activeTheme.swatches.cream,
                      borderColor: activeTheme.swatches.champagne,
                      borderRadius: '10px',
                      color: activeTheme.swatches.espresso,
                    }}
                  />
                  <Bar dataKey="Estimated" fill={activeTheme.chartColors[1]} radius={[5, 5, 0, 0]} />
                  <Bar dataKey="Actual" fill={activeTheme.chartColors[0]} radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-52 flex items-center justify-center text-sm text-warm-grey">
              Add expenses in the Budget module to view category analytics.
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-serif text-lg font-semibold text-espresso">RSVP Overview</h3>
              <p className="text-xs text-warm-grey">Named guest responses</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/guests')}>
              Guests <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
          {rsvpChartData.length > 0 ? (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={rsvpChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={3}
                  >
                    {rsvpChartData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-52 flex items-center justify-center text-sm text-warm-grey">
              Add guests to track RSVP statistics.
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-ivory">
              <span className="text-warm-grey">Attending</span>
              <span className="font-semibold">{guestStats.totalAttending}</span>
            </div>
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-ivory">
              <span className="text-warm-grey">Awaiting</span>
              <span className="font-semibold">{guestStats.awaitingOrMaybeCount}</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Deadlines, Payments & Upcoming Events */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-serif text-lg font-semibold text-espresso">Upcoming Deadlines</h3>
            <Button variant="ghost" size="sm" onClick={() => navigate('/tasks')}>
              All Tasks
            </Button>
          </div>
          {upcomingTasks.length > 0 ? (
            <ul className="space-y-2.5">
              {upcomingTasks.map((t) => (
                <li
                  key={t.id}
                  className="flex items-start justify-between gap-2 p-2.5 rounded-xl bg-ivory/80 border border-champagne/30"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-espresso truncate">{t.title}</p>
                    <p className="text-xs text-warm-grey flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" />
                      Due {formatLocalDate(t.dueDate, dateFormat)}
                    </p>
                  </div>
                  <Badge variant={t.priority === 'high' ? 'rose' : 'ivory'}>{t.priority}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-warm-grey py-6 text-center">No upcoming task deadlines.</p>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-serif text-lg font-semibold text-espresso">Upcoming Events</h3>
            <Button variant="ghost" size="sm" onClick={() => navigate('/events')}>
              Timeline
            </Button>
          </div>
          {upcomingEvents.length > 0 ? (
            <ul className="space-y-2.5">
              {upcomingEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="p-2.5 rounded-xl bg-ivory/80 border border-champagne/30"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-espresso truncate">{ev.title}</p>
                    <Badge variant="champagne">{formatLocalDate(ev.date, dateFormat)}</Badge>
                  </div>
                  <p className="text-xs text-warm-grey mt-0.5 truncate">
                    {ev.startTime ? `${ev.startTime}` : ''}
                    {ev.venue ? ` · ${ev.venue}` : ''}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-warm-grey py-6 text-center">No events scheduled yet.</p>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-serif text-lg font-semibold text-espresso">Financial Snapshot</h3>
            <Button variant="ghost" size="sm" onClick={() => navigate('/payments')}>
              Payments
            </Button>
          </div>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-champagne/30">
              <span className="text-warm-grey">Total Agreed</span>
              <span className="font-semibold">
                {formatCurrency(finance.totalAgreed, workspace.currency)}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-champagne/30">
              <span className="text-warm-grey">Total Paid</span>
              <span className="font-semibold text-emerald-800">
                {formatCurrency(finance.totalPaid, workspace.currency)}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-champagne/30">
              <span className="text-warm-grey">Outstanding Balance</span>
              <span className="font-semibold">
                {formatCurrency(finance.totalOutstanding, workspace.currency)}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-warm-grey">Pending / Overdue Payments</span>
              <span className="font-semibold">
                {finance.upcomingPaymentsCount + finance.overduePaymentsCount} scheduled
              </span>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-champagne/30 flex items-center justify-between text-xs text-warm-grey">
            <span className="inline-flex items-center gap-1">
              <Briefcase className="w-3.5 h-3.5" />
              {bookedVendors} of {vendors.length} vendors booked
            </span>
            <button
              type="button"
              onClick={() => navigate('/vendors')}
              className="text-espresso font-medium hover:underline"
            >
              Manage Vendors
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
