import type {
  BudgetCategory,
  Task,
  TaskTimelineCategory,
  WeddingEvent,
  WeddingWorkspace,
} from '@/types/wedding';
import { generateId } from '@/utils/id';
import { computeTaskDueDate, nowIso } from '@/utils/date';

export const DEFAULT_BUDGET_CATEGORIES: string[] = [
  'Venue',
  'Catering',
  'Photography',
  'Videography',
  'Wedding Attire',
  'Makeup & Beauty',
  'Flowers',
  'Decorations',
  'Entertainment',
  'Music',
  'Transportation',
  'Accommodation',
  'Invitations',
  'Stationery',
  'Wedding Cake',
  'Ceremony',
  'Reception',
  'Gifts',
  'Miscellaneous',
];

export const DEFAULT_VENDOR_CATEGORIES: string[] = [
  'Venue',
  'Photographer',
  'Videographer',
  'Caterer',
  'Florist',
  'Makeup Artist',
  'Hair Stylist',
  'DJ',
  'Band',
  'Decorator',
  'Transportation',
  'Wedding Planner',
  'Cake Designer',
  'Stationery Provider',
];

export const DEFAULT_CHECKLIST_TEMPLATES: {
  title: string;
  description: string;
  timelineCategory: TaskTimelineCategory;
  priority: 'low' | 'medium' | 'high';
}[] = [
  {
    title: 'Establish wedding budget & priorities',
    description: 'Define total budget, key priorities, and allocate targets across categories.',
    timelineCategory: '12_months',
    priority: 'high',
  },
  {
    title: 'Select wedding date & vision',
    description: 'Confirm preferred wedding date, season, and overall wedding style.',
    timelineCategory: '12_months',
    priority: 'high',
  },
  {
    title: 'Research and book ceremony & reception venues',
    description: 'Tour shortlisted venues, compare packages, and sign the venue contract.',
    timelineCategory: '12_months',
    priority: 'high',
  },
  {
    title: 'Draft initial guest list & household count',
    description: 'Compile preliminary guest list to align with venue capacity and catering.',
    timelineCategory: '9_months',
    priority: 'high',
  },
  {
    title: 'Book photographer & videographer',
    description: 'Review portfolios, confirm coverage hours, and secure booking deposit.',
    timelineCategory: '9_months',
    priority: 'high',
  },
  {
    title: 'Hire caterer & schedule menu tasting',
    description: 'Select catering partner and plan dietary accommodations.',
    timelineCategory: '6_months',
    priority: 'high',
  },
  {
    title: 'Select wedding attire & schedule fittings',
    description: 'Order wedding dress, suits, and accessories allowing time for alterations.',
    timelineCategory: '6_months',
    priority: 'medium',
  },
  {
    title: 'Book florist, entertainment, and music',
    description: 'Confirm floral design moodboard, DJ/band, and ceremony music.',
    timelineCategory: '4_months',
    priority: 'medium',
  },
  {
    title: 'Order invitations & wedding stationery',
    description: 'Finalize wording, RSVP deadline, and meal preference options.',
    timelineCategory: '3_months',
    priority: 'medium',
  },
  {
    title: 'Send wedding invitations',
    description: 'Mail or deliver invitations and update guest invitation statuses.',
    timelineCategory: '2_months',
    priority: 'high',
  },
  {
    title: 'Finalize guest list & follow up on RSVPs',
    description: 'Confirm final headcount, plus-ones, and dietary restrictions.',
    timelineCategory: '1_month',
    priority: 'high',
  },
  {
    title: 'Finalize seating chart & floor plan',
    description: 'Assign guests to tables and export printable seating chart for venue.',
    timelineCategory: '2_weeks',
    priority: 'high',
  },
  {
    title: 'Confirm all vendors & wedding-day timeline',
    description: 'Send final arrival times, contact sheet, and balance payments.',
    timelineCategory: '1_week',
    priority: 'high',
  },
  {
    title: 'Prepare wedding day emergency kit',
    description: 'Pack sewing kit, pain relievers, safety pins, tissues, and vendor tips.',
    timelineCategory: '1_week',
    priority: 'medium',
  },
  {
    title: 'Wedding Day: Enjoy every moment',
    description: 'Hand off timeline to coordinator and celebrate your wedding day.',
    timelineCategory: 'wedding_day',
    priority: 'high',
  },
  {
    title: 'Send thank-you notes & settle final vendor balances',
    description: 'Confirm all final invoices are marked paid and send gratitude cards.',
    timelineCategory: 'after_wedding',
    priority: 'medium',
  },
];

export function createDefaultBudgetCategories(
  workspaceId: string,
  estimatedBudget = 0
): BudgetCategory[] {
  const weights: Record<string, number> = {
    Venue: 0.25,
    Catering: 0.25,
    Photography: 0.1,
    Videography: 0.05,
    'Wedding Attire': 0.06,
    Flowers: 0.06,
    Decorations: 0.05,
    Music: 0.04,
    'Wedding Cake': 0.02,
    Invitations: 0.02,
  };
  return DEFAULT_BUDGET_CATEGORIES.map((name, idx) => ({
    id: generateId('cat'),
    workspaceId,
    name,
    allocatedAmount: estimatedBudget > 0 ? Math.round(estimatedBudget * (weights[name] ?? 0.01)) : 0,
    sortOrder: idx,
    isDefault: true,
  }));
}

export function createDefaultTasks(workspaceId: string, weddingDate: string): Task[] {
  const now = nowIso();
  return DEFAULT_CHECKLIST_TEMPLATES.map((tpl) => ({
    id: generateId('task'),
    workspaceId,
    title: tpl.title,
    description: tpl.description,
    timelineCategory: tpl.timelineCategory,
    dueDate: computeTaskDueDate(weddingDate, tpl.timelineCategory),
    priority: tpl.priority,
    assignedTo: '',
    status: 'not_started',
    subtasks: [],
    notes: '',
    createdAt: now,
    updatedAt: now,
  }));
}

export function createDefaultEvents(workspace: WeddingWorkspace): WeddingEvent[] {
  const now = nowIso();
  return [
    {
      id: generateId('evt'),
      workspaceId: workspace.id,
      title: 'Wedding Ceremony',
      eventType: 'Wedding Ceremony',
      date: workspace.weddingDate,
      startTime: '15:30',
      endTime: '16:30',
      venue: workspace.venue || '',
      address: workspace.location || '',
      description: 'Exchange of vows and ceremony.',
      guestCount: workspace.guestTarget || undefined,
      vendorIds: [],
      timelineItems: [],
      notes: '',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateId('evt'),
      workspaceId: workspace.id,
      title: 'Cocktail Hour & Reception',
      eventType: 'Reception',
      date: workspace.weddingDate,
      startTime: '17:00',
      endTime: '23:00',
      venue: workspace.venue || '',
      address: workspace.location || '',
      description: 'Dinner, toasts, and evening celebration.',
      guestCount: workspace.guestTarget || undefined,
      vendorIds: [],
      timelineItems: [],
      notes: '',
      createdAt: now,
      updatedAt: now,
    },
  ];
}
