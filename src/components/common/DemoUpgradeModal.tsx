import React from 'react';
import { Lock, CheckCircle2, Sparkles } from 'lucide-react';
import { Modal, Button } from '@/components/common/UI';
import { useAppStore } from '@/store/useAppStore';

export function DemoUpgradeModal() {
  const open = useAppStore((s) => s.demoUpgradeModalOpen);
  const feature = useAppStore((s) => s.demoUpgradeFeature);
  const close = useAppStore((s) => s.closeDemoUpgradeModal);

  return (
    <Modal
      open={open}
      onClose={close}
      title="Available in the Full Edition"
      subtitle="You are currently exploring the Interactive Preview Demo."
      size="md"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 p-3.5 rounded-xl bg-ivory border border-champagne/60">
          <div className="p-2 rounded-lg bg-espresso text-cream shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div className="text-sm text-espresso">
            <p className="font-semibold">
              {feature ? `"${feature}" is locked in Preview Mode` : 'Preview Mode Limitation'}
            </p>
            <p className="text-xs text-warm-grey mt-0.5">
              Feel free to explore all 15 planning modules, test themes, drag-and-drop seating
              charts, and view live analytics in this demo.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-warm-grey">
            Included in the Full Offline Edition
          </p>
          <ul className="space-y-1.5 text-xs text-espresso">
            {[
              'Create unlimited private wedding workspaces (no demo watermark)',
              'Full JSON Backup Export & Upload/Restore with conflict resolution',
              'Export all 11 Reports to PDF, CSV & Print-ready layouts',
              'Upload local PDF contracts, receipts & custom couple photo galleries',
              'Downloadable Offline HTML + PWA package (works without internet)',
            ].map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-champagne/30">
          <Button onClick={close}>
            <Sparkles className="w-4 h-4" /> Continue Exploring Demo
          </Button>
        </div>
      </div>
    </Modal>
  );
}
