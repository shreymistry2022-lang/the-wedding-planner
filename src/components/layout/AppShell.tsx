import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Heart,
  Wallet,
  Users,
  CheckSquare,
  Briefcase,
  CreditCard,
  CalendarDays,
  Armchair,
  ShoppingBag,
  Palette,
  Contact2,
  FileText,
  BarChart3,
  Settings,
  Menu,
  X,
  Plus,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Download,
  ChevronDown,
  ShieldCheck,
  Sun,
  Moon,
  ExternalLink,
} from 'lucide-react';
import { ETSY_LISTING_URL, IS_DEMO_SITE, MAX_DEMO_CHANGES } from '@/config/appMode';
import { COLOR_THEMES, type ThemeId } from '@/styles/themes';
import { useAppStore } from '@/store/useAppStore';
import { useActiveWorkspace, useAllWorkspaces } from '@/hooks/useWorkspaceData';
import { daysUntilDate, formatLongLocalDate } from '@/utils/date';
import { cn } from '@/utils/format';
import { exportBackup, triggerJsonDownload } from '@/services/backup/backupService';
import { Badge } from '@/components/common/UI';
import { ALL_CURRENCIES } from '@/utils/currencies';
import { resetDemoWedding, updateWeddingWorkspace } from '@/database/repositories/workspaceRepo';

export const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/details', label: 'Wedding Details', icon: Heart },
  { to: '/budget', label: 'Budget', icon: Wallet },
  { to: '/guests', label: 'Guest List & RSVP', icon: Users },
  { to: '/tasks', label: 'Checklist & Tasks', icon: CheckSquare },
  { to: '/vendors', label: 'Vendors', icon: Briefcase },
  { to: '/payments', label: 'Payments', icon: CreditCard },
  { to: '/events', label: 'Events & Timeline', icon: CalendarDays },
  { to: '/seating', label: 'Seating Chart', icon: Armchair },
  { to: '/shopping', label: 'Shopping List', icon: ShoppingBag },
  { to: '/inspiration', label: 'Moodboards', icon: Palette },
  { to: '/contacts', label: 'Contacts & Party', icon: Contact2 },
  { to: '/documents', label: 'Documents', icon: FileText },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
] as const;

export function AppShell({
  children,
  onNewWedding,
}: {
  children: React.ReactNode;
  onNewWedding: () => void;
}) {
  const navigate = useNavigate();
  const workspace = useActiveWorkspace();
  const allWorkspaces = useAllWorkspaces();
  const saveStatus = useAppStore((s) => s.saveStatus);
  const storageError = useAppStore((s) => s.storageError);
  const setActiveWorkspace = useAppStore((s) => s.setActiveWorkspace);
  const mobileMenuOpen = useAppStore((s) => s.mobileMenuOpen);
  const setMobileMenuOpen = useAppStore((s) => s.setMobileMenuOpen);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const runMutation = useAppStore((s) => s.runMutation);
  const openDemoUpgradeModal = useAppStore((s) => s.openDemoUpgradeModal);
  const demoChangesUsed = useAppStore((s) => s.demoChangesUsed);
  const currentThemeId = useAppStore((s) => s.preferences.themeId) || 'classic_editorial';
  const darkMode = useAppStore((s) => Boolean(s.preferences.darkMode));
  const [wsDropdownOpen, setWsDropdownOpen] = useState(false);
  const [themeDropdownOpen, setThemeDropdownOpen] = useState(false);
  const wsDropdownRef = useRef<HTMLDivElement>(null);
  const themeDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (wsDropdownOpen && wsDropdownRef.current && target && !wsDropdownRef.current.contains(target)) {
        setWsDropdownOpen(false);
      }
      if (
        themeDropdownOpen &&
        themeDropdownRef.current &&
        target &&
        !themeDropdownRef.current.contains(target)
      ) {
        setThemeDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWsDropdownOpen(false);
        setThemeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [wsDropdownOpen, themeDropdownOpen]);

  const daysLeft = workspace?.weddingDate ? daysUntilDate(workspace.weddingDate) : null;

  const handleQuickBackup = async () => {
    if (IS_DEMO_SITE) {
      openDemoUpgradeModal('Full Wedding Backup');
      return;
    }
    if (!workspace) return;
    const res = await exportBackup(workspace.id);
    triggerJsonDownload(res.filename, res.jsonString);
    await updatePreferences({
      lastBackupAt: res.payload.exportedAt,
      lastBackupFilename: res.filename,
    });
  };

  const renderSaveIndicator = () => {
    if (saveStatus === 'saving') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs text-warm-grey">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          Saving...
        </span>
      );
    }
    if (saveStatus === 'error') {
      return (
        <span
          title={storageError || 'Storage error'}
          className="inline-flex items-center gap-1.5 text-xs text-red-700 font-medium"
        >
          <AlertCircle className="w-3.5 h-3.5" />
          Storage error
        </span>
      );
    }
    if (saveStatus === 'backup_recommended') {
      return (
        <button
          type="button"
          onClick={() => navigate('/settings')}
          className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-champagne/30 text-espresso hover:bg-champagne/50 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          Backup recommended
        </button>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-warm-grey">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
        All changes saved.
      </span>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-cream border-r border-champagne/40">
      {/* Brand */}
      <div className="px-5 pt-5 pb-4 border-b border-champagne/30">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-serif text-base font-semibold tracking-wide text-espresso">
              THE WEDDING PLANNER
            </p>
            <p className="text-[11px] text-warm-grey mt-0.5">
              Everything you need to plan your perfect day.
            </p>
          </div>
          <button
            type="button"
            className="lg:hidden p-1.5 rounded-lg text-warm-grey hover:text-espresso"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Workspace Switcher */}
        <div className="mt-4 relative" ref={wsDropdownRef}>
          <button
            type="button"
            onClick={() => {
              setWsDropdownOpen((o) => !o);
              setThemeDropdownOpen(false);
            }}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-ivory border border-champagne/60 text-left hover:border-espresso/40 transition-colors"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold text-espresso truncate">
                {workspace?.title || 'Select Wedding'}
              </p>
              <p className="text-[11px] text-warm-grey truncate">
                {workspace?.weddingDate ? formatLongLocalDate(workspace.weddingDate) : 'Date not set'}
              </p>
            </div>
            <ChevronDown className="w-4 h-4 text-warm-grey shrink-0" />
          </button>

          {wsDropdownOpen && (
            <div className="absolute left-0 right-0 mt-1.5 z-30 bg-cream border border-champagne/70 rounded-xl shadow-editorial-lg p-1.5 space-y-1">
              {allWorkspaces.map((ws) => (
                <button
                  key={ws.id}
                  type="button"
                  onClick={async () => {
                    await setActiveWorkspace(ws.id);
                    setWsDropdownOpen(false);
                    setMobileMenuOpen(false);
                  }}
                  className={cn(
                    'w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-left transition-colors',
                    ws.id === workspace?.id
                      ? 'bg-dusty-rose/60 font-semibold text-espresso'
                      : 'hover:bg-ivory text-espresso/80'
                  )}
                >
                  <span className="truncate">{ws.title}</span>
                  {ws.isDemo && <Badge variant="champagne">Demo</Badge>}
                </button>
              ))}
              <div className="pt-1 border-t border-champagne/30">
                <button
                  type="button"
                  onClick={() => {
                    setWsDropdownOpen(false);
                    setMobileMenuOpen(false);
                    if (IS_DEMO_SITE) {
                      openDemoUpgradeModal('Create New Private Wedding');
                    } else {
                      onNewWedding();
                    }
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-espresso hover:bg-ivory"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create New Wedding
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors',
                  isActive
                    ? 'bg-espresso text-cream font-medium shadow-sm'
                    : 'text-espresso/80 hover:bg-ivory hover:text-espresso'
                )
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Local Storage Privacy Notice & Offline App Download */}
      <div className="p-3.5 border-t border-champagne/30 bg-ivory/70 space-y-2.5">
        <div className="flex items-start gap-2 text-[11px] text-warm-grey leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-espresso/70 shrink-0 mt-0.5" />
          <p>
            Stored locally on this device. Export regular backups to protect your information.
          </p>
        </div>
        {!IS_DEMO_SITE && (
          <a
            href="./downloads/The-Wedding-Planner-Offline.zip"
            download="The-Wedding-Planner-Offline.zip"
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-champagne bg-cream text-[11px] font-medium text-espresso hover:bg-dusty-rose/30 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Download Offline App (.ZIP)
          </a>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-ivory text-espresso">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-espresso/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {IS_DEMO_SITE && (
          <div className="bg-espresso text-cream px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2 no-print">
            <div className="flex flex-wrap items-center gap-2">
              <span>
                <strong>Customer Preview Demo:</strong>{' '}
                {Math.max(0, MAX_DEMO_CHANGES - demoChangesUsed)} of {MAX_DEMO_CHANGES} trial
                changes remaining.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  const demo = await resetDemoWedding();
                  await setActiveWorkspace(demo.id);
                }}
                className="px-2.5 py-1 rounded-md bg-cream/15 hover:bg-cream/25 text-cream font-medium transition-colors"
              >
                Reset Demo Data
              </button>
              <a
                href={ETSY_LISTING_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-champagne text-espresso font-semibold hover:opacity-90 transition-opacity"
              >
                Unlock Full App on Etsy
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        )}
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-cream/90 backdrop-blur-sm border-b border-champagne/40 px-4 sm:px-6 py-3 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-espresso hover:bg-ivory"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-serif text-sm sm:text-base font-semibold text-espresso truncate">
                  {workspace ? `${workspace.coupleFirstName} & ${workspace.partnerFirstName}` : 'THE WEDDING PLANNER'}
                </span>
                {workspace?.isDemo && <Badge variant="champagne" className="whitespace-nowrap">Demo Mode</Badge>}
                {daysLeft !== null && daysLeft >= 0 && (
                  <Badge variant="sage" className="hidden sm:inline-flex">
                    {daysLeft === 0 ? 'Wedding Day!' : `${daysLeft} days to go`}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {renderSaveIndicator()}
            {workspace && (
              <select
                aria-label="Change Currency"
                title="Change Wedding Currency"
                value={workspace.currency}
                onChange={(e) =>
                  runMutation(() =>
                    updateWeddingWorkspace(workspace.id, { currency: e.target.value })
                  )
                }
                className="px-2 py-1.5 rounded-lg border border-champagne/70 bg-ivory text-xs font-medium text-espresso focus:outline-none focus:border-espresso max-w-[92px]"
              >
                {ALL_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => updatePreferences({ darkMode: !darkMode })}
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-champagne/70 bg-ivory text-xs font-medium text-espresso hover:bg-dusty-rose/30 transition-colors"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">{darkMode ? 'Light' : 'Dark'}</span>
            </button>
            <div className="relative" ref={themeDropdownRef}>
              <button
                type="button"
                onClick={() => {
                  setThemeDropdownOpen((o) => !o);
                  setWsDropdownOpen(false);
                }}
                title="Switch Color Theme"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-champagne/70 bg-ivory text-xs font-medium text-espresso hover:bg-dusty-rose/30 transition-colors"
              >
                <Palette className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Theme</span>
              </button>
              {themeDropdownOpen && (
                <div className="absolute right-0 mt-1.5 w-60 z-40 bg-cream border border-champagne/80 rounded-xl shadow-editorial-lg p-1.5 space-y-1">
                  <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-warm-grey">
                    Color Combinations
                  </p>
                  {COLOR_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={async () => {
                        await updatePreferences({ themeId: t.id as ThemeId });
                        setThemeDropdownOpen(false);
                      }}
                      className={cn(
                        'w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs text-left transition-colors',
                        currentThemeId === t.id
                          ? 'bg-espresso text-cream font-medium'
                          : 'hover:bg-ivory text-espresso'
                      )}
                    >
                      <span className="truncate">{t.name}</span>
                      <span className="flex items-center gap-1 shrink-0">
                        <span
                          className="w-3 h-3 rounded-full border border-white/40"
                          style={{ backgroundColor: t.swatches.espresso }}
                        />
                        <span
                          className="w-3 h-3 rounded-full border border-white/40"
                          style={{ backgroundColor: t.swatches.champagne }}
                        />
                        <span
                          className="w-3 h-3 rounded-full border border-white/40"
                          style={{ backgroundColor: t.swatches.dustyRose }}
                        />
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {workspace && (
              <button
                type="button"
                onClick={handleQuickBackup}
                title="Download Full Wedding Backup"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-champagne bg-ivory text-xs font-medium text-espresso hover:bg-dusty-rose/30 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Backup
              </button>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav
          className="fixed bottom-0 inset-x-0 z-20 lg:hidden bg-cream/95 backdrop-blur-sm border-t border-champagne/50 flex items-center justify-around py-1.5 px-1 no-print"
          aria-label="Mobile quick navigation"
        >
          {[
            { to: '/', label: 'Overview', icon: LayoutDashboard },
            { to: '/budget', label: 'Budget', icon: Wallet },
            { to: '/guests', label: 'Guests', icon: Users },
            { to: '/tasks', label: 'Tasks', icon: CheckSquare },
            { to: '/seating', label: 'Seating', icon: Armchair },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[11px]',
                    isActive ? 'text-espresso font-semibold bg-dusty-rose/40' : 'text-warm-grey'
                  )
                }
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
