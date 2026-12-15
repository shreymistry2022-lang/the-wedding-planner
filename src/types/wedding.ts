export type CurrencyCode = string;

export type DateFormatOption = 'yyyy-MM-dd' | 'MM/dd/yyyy' | 'dd/MM/yyyy';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'backup_recommended' | 'error';

export interface CouplePhoto {
  id: string;
  dataUrl: string;
  caption?: string;
}

export interface WeddingWorkspace {
  id: string;
  title: string;
  coupleFirstName: string;
  partnerFirstName: string;
  weddingDate: string; // YYYY-MM-DD local date string, never UTC-shifted
  weddingTimeZone: string;
  venue: string;
  location: string;
  style: string;
  theme: string;
  weddingType: string;
  currency: CurrencyCode;
  estimatedBudget: number;
  guestTarget: number;
  notes: string;
  preferences: string;
  couplePhotoDataUrl?: string;
  coupleGallery?: CouplePhoto[];
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetCategory {
  id: string;
  workspaceId: string;
  name: string;
  allocatedAmount: number;
  sortOrder: number;
  isDefault: boolean;
}

export type ExpensePaymentStatus = 'unpaid' | 'partial' | 'paid' | 'overdue';

export interface Expense {
  id: string;
  workspaceId: string;
  title: string;
  categoryId: string;
  vendorId?: string;
  eventId?: string;
  estimatedAmount: number;
  agreedAmount: number;
  actualAmount: number;
  amountPaid: number;
  paymentDueDate?: string;
  paymentStatus: ExpensePaymentStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type PaymentStatus = 'pending' | 'paid' | 'partially_paid' | 'overdue' | 'cancelled';
export type PaymentMethod = 'card' | 'bank_transfer' | 'cash' | 'check' | 'other';

export interface Payment {
  id: string;
  workspaceId: string;
  title: string;
  vendorId?: string;
  expenseId?: string;
  amount: number;
  paymentDate?: string;
  dueDate?: string;
  method: PaymentMethod;
  referenceNumber?: string;
  status: PaymentStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Household {
  id: string;
  workspaceId: string;
  name: string;
  address?: string;
  notes?: string;
  createdAt: string;
}

export type GuestGroup = 'bride_side' | 'groom_side' | 'mutual' | 'other';
export type RsvpStatus =
  | 'not_invited'
  | 'invitation_sent'
  | 'awaiting_response'
  | 'attending'
  | 'declined'
  | 'maybe';

export interface Guest {
  id: string;
  workspaceId: string;
  householdId?: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  group: GuestGroup;
  ageGroup: 'adult' | 'child';
  invitationStatus: 'not_sent' | 'sent';
  rsvpStatus: RsvpStatus;
  plusOneAllowed: boolean;
  plusOneName?: string;
  plusOneRsvpStatus?: 'attending' | 'declined' | 'awaiting_response';
  mealPreference?: string;
  dietaryRestrictions?: string;
  accessibilityNotes?: string;
  tableId?: string;
  seatNumber?: number;
  vip: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type TaskTimelineCategory =
  | '12_months'
  | '9_months'
  | '6_months'
  | '4_months'
  | '3_months'
  | '2_months'
  | '1_month'
  | '2_weeks'
  | '1_week'
  | 'wedding_day'
  | 'after_wedding'
  | 'custom';

export type TaskStatus = 'not_started' | 'in_progress' | 'completed' | 'on_hold';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface SubtaskItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  workspaceId: string;
  title: string;
  description?: string;
  timelineCategory: TaskTimelineCategory;
  dueDate?: string;
  priority: TaskPriority;
  assignedTo?: string;
  status: TaskStatus;
  subtasks: SubtaskItem[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type VendorStatus =
  | 'researching'
  | 'contacted'
  | 'quote_received'
  | 'negotiating'
  | 'booked'
  | 'completed'
  | 'cancelled';

export interface VendorQuotation {
  id: string;
  title: string;
  amount: number;
  date: string;
  notes?: string;
}

export interface Vendor {
  id: string;
  workspaceId: string;
  businessName: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  website?: string;
  category: string;
  status: VendorStatus;
  quotedPrice: number;
  agreedPrice: number;
  depositAmount: number;
  amountPaid: number;
  bookingDate?: string;
  contractDate?: string;
  quotations: VendorQuotation[];
  notes?: string;
  documentIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface EventTimelineItem {
  id: string;
  time: string;
  title: string;
  responsible?: string;
  notes?: string;
  sortOrder: number;
}

export interface WeddingEvent {
  id: string;
  workspaceId: string;
  title: string;
  eventType: string;
  date: string;
  startTime?: string;
  endTime?: string;
  venue?: string;
  address?: string;
  description?: string;
  guestCount?: number;
  budget?: number;
  vendorIds: string[];
  timelineItems: EventTimelineItem[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SeatingRoom {
  id: string;
  workspaceId: string;
  name: string;
  width: number;
  height: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type TableShape = 'round' | 'rectangular' | 'head' | 'sweetheart';

export interface SeatingTable {
  id: string;
  workspaceId: string;
  roomId: string;
  name: string;
  shape: TableShape;
  capacity: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  isVip: boolean;
  groupTag?: string;
  notes?: string;
}

export type ShoppingStatus = 'needed' | 'ordered' | 'purchased' | 'returned';

export interface ShoppingItem {
  id: string;
  workspaceId: string;
  item: string;
  category: string;
  quantity: number;
  estimatedPrice: number;
  actualPrice: number;
  store?: string;
  purchaseDate?: string;
  returnDeadline?: string;
  status: ShoppingStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Contact {
  id: string;
  workspaceId: string;
  name: string;
  category: string;
  role: string;
  phone?: string;
  email?: string;
  address?: string;
  responsibilities: string[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Moodboard {
  id: string;
  workspaceId: string;
  title: string;
  category: string;
  description?: string;
  colorPalette: string[];
  createdAt: string;
  updatedAt: string;
}

export interface MoodboardItem {
  id: string;
  workspaceId: string;
  moodboardId: string;
  title?: string;
  notes?: string;
  attachmentId?: string;
  createdAt: string;
}

export interface DocumentRecord {
  id: string;
  workspaceId: string;
  name: string;
  category: string;
  mimeType: string;
  sizeBytes: number;
  attachmentId: string;
  uploadedAt: string;
  notes?: string;
}

export interface LocalAttachment {
  id: string;
  workspaceId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataBase64: string;
  createdAt: string;
}

export interface AppPreferences {
  id: 'global';
  activeWorkspaceId: string | null;
  dateFormat: DateFormatOption;
  firstDayOfWeek: 0 | 1;
  compactMode: boolean;
  darkMode?: boolean;
  themeId?: import('@/styles/themes').ThemeId;
  customThemeColors?: import('@/styles/themes').ThemeSwatches;
  lastBackupAt?: string;
  lastBackupFilename?: string;
}

export interface BackupHistoryEntry {
  id: string;
  workspaceId?: string;
  workspaceName: string;
  filename: string;
  exportedAt: string;
  sizeBytes: number;
  status: 'success' | 'verified' | 'failed';
  recordCount: number;
}
