# QA Report — THE WEDDING PLANNER (v1.0.0)

## 1. Completed Modules & Features
- **Onboarding & Multi-Workspace Support:** Partner setup, currency selection (`USD`, `GBP`, `EUR`, `CAD`, `AUD`, `INR`), default budget categories, preloaded milestone checklist, isolated `Emily & Michael (Oct 17, 2027)` Demo Wedding, and workspace switcher.
- **Overview Dashboard:** Live KPIs, countdown, Recharts budget-by-category bar chart, RSVP donut chart, upcoming deadlines, upcoming events, financial snapshot, and quick-action buttons.
- **Wedding Details:** Local YYYY-MM-DD calendar date storage (preventing UTC date shifting), time zone, venue, theme, and targets.
- **Budget Manager:** Estimated, agreed, actual, paid, and balance due calculations without payment double-counting; category allocations & over-budget warnings; Expenses, Category, Event, and Monthly Due views; CSV export and print view.
- **Guest List & RSVP:** Households, sides, plus-ones, children, meal preferences, dietary notes, duplicate detection, CSV/XLSX import & export, and household grouping.
- **Checklist & Tasks:** Timeline phases (12 months before through after-wedding), subtasks, priorities, and status filters.
- **Vendors & Payments:** Vendor directory, comparison table, multiple quotations, installment payment tracking, and overdue/upcoming totals.
- **Events & Timeline:** Event cards, wedding-day schedule builder with activity reordering, and calendar list.
- **Interactive Seating Chart:** `@dnd-kit` drag-and-drop tables and guests, tap-to-assign mobile fallback, round/rectangular/head/sweetheart tables, overcapacity prevention, zoom controls, and printable layout.
- **Shopping List, Moodboards, Contacts & Document Vault:** Local IndexedDB storage for attire/decor shopping, moodboard color palettes & images, wedding party responsibilities, and PDF/image contracts (up to 10 MB per document).
- **Reports:** 11 live reports with PDF (`jsPDF` + `jspdf-autotable`), CSV (`xlsx`), and Print exports.
- **Backup & Restore:** Verified JSON export, Zod schema validation, Replace mode (with pre-restore safety snapshot) and Merge mode (`keep_newer`, `skip_existing`, `overwrite_all`), and local backup history.

## 2. Automated Tests Passed (Vitest)
- `tests/unit/calculations.test.ts` (3/3 passed):
  - Prevents double-counting payments linked to expenses.
  - Calculates attendance, adults/children, and plus-ones accurately without household inflation.
  - Parses `YYYY-MM-DD` local dates without UTC day shifting.
- `tests/integration/backupRestore.test.ts` (4/4 passed):
  - Exports verified JSON backup and restores cleanly to IndexedDB.
  - Rejects invalid JSON without modifying existing database.
  - Rejects incompatible backup identifier.
  - Merge restore with `keep_newer` conflict resolution preserves newer records.

## 3. Live Browser Verification (1280×800 Desktop & 390×844 Mobile)
- Verified Onboarding, Demo Wedding (`Emily & Michael`), Overview Dashboard, Budget, Guest List & RSVP, Interactive Seating Chart, Reports, and Settings → Backup & Restore (`The-Wedding-Planner-Backup-2026-12-15.json` exported and verified with 67 records).
- Verified `390×844` mobile layout: zero horizontal page overflow, responsive stacked cards, functional mobile navigation drawer, and bottom quick-nav bar.

## 4. Known Limitations & Offline Compatibility
- **`file://` Standalone HTML (`dist-standalone/index.html`):** Service workers (PWA install/caching) do not run on `file://` URLs, and browsers isolate `file://` IndexedDB storage by exact file path. Moving `index.html` to a different folder will open a separate storage origin.
- **Bundled Local Server (`pwa/Start-Local-Server.bat` / `.sh`) & Vercel HTTPS:** Provide consistent IndexedDB storage and full PWA service worker caching.
- **No Automatic Cloud Sync:** Hosted demo and local downloaded versions use separate browser storage origins; transfer data manually via JSON Backup & Restore.
- **Document Storage Limits:** Browser IndexedDB quotas vary by device/browser; individual uploads are capped at 10 MB.
