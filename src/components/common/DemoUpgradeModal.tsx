import React from 'react';
import { Lock, CheckCircle2, ExternalLink, Sparkles } from 'lucide-react';
import { Modal, Button } from '@/components/common/UI';
import { useAppStore } from '@/store/useAppStore';
import { ETSY_LISTING_URL, MAX_DEMO_CHANGES } from '@/config/appMode';

export function DemoUpgradeModal() {
  const open = useAppStore((s) => s.demoUpgradeModalOpen);
  const feature = useAppStore((s) => s.demoUpgradeFeature);
  const demoChangesUsed = useAppStore((s) => s.demoChangesUsed);
  const close = useAppStore((s) => s.closeDemoUpgradeModal);

  const limitReached = demoChangesUsed >= MAX_DEMO_CHANGES;

  return (
    <Modal
      open={open}
      onClose={close}
      title={limitReached ? 'Preview Limit Reached' : 'Unlock Full Web App'}
      subtitle={`Interactive Customer Preview · ${Math.min(demoChangesUsed, MAX_DEMO_CHANGES)} / ${MAX_DEMO_CHANGES} trial changes used`}
      size="md"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 p-3.5 rounded-xl bg-ivory border border-champagne/60">
          <div className="p-2 rounded-lg bg-espresso text-cream shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div className="text-sm text-espresso">
            <p className="font-semibold">
              {limitReached
                ? `You have used all ${MAX_DEMO_CHANGES} preview edits`
                : feature
                ? `"${feature}" is locked in Preview Mode`
                : 'Preview Mode Limitation'}
            </p>
            <p className="text-xs text-warm-grey mt-0.5">
              Purchase the Full Edition on Etsy to unlock unlimited edits, private wedding
              workspaces, full backups, PDF/CSV exports, and offline standalone files.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-warm-grey">
            Included When You Unlock the Full Version
          </p>
          <ul className="space-y-1.5 text-xs text-espresso">
            {[
              'Unlimited edits, guests, expenses, vendors, tasks & seating charts',
              'Create unlimited private wedding workspaces (no demo limits)',
              'Full JSON Backup Export & Upload/Restore with conflict resolution',
              'Export all 11 Reports to PDF, CSV & Print-ready layouts',
              'Downloadable Offline HTML + PWA package (works without internet)',
            ].map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-champagne/30">
          <Button variant="outline" onClick={close}>
            <Sparkles className="w-4 h-4" /> Continue Preview
          </Button>
          <a
            href={ETSY_LISTING_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-espresso text-cream text-sm font-medium hover:bg-espresso/90 shadow-sm transition-colors"
          >
            Unlock Full Web App on Etsy
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </Modal>
  );
}
