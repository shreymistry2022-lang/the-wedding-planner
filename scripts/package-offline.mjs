import fs from 'fs';
import path from 'path';
import archiver from 'archiver';
import { jsPDF } from 'jspdf';

const ROOT = process.cwd();
const RELEASE_DIR = path.join(ROOT, 'release');
const DIST_DIR = path.join(ROOT, 'dist');
const STANDALONE_HTML = path.join(ROOT, 'dist-standalone', 'index.html');

fs.mkdirSync(RELEASE_DIR, { recursive: true });

function makePdfBuffer(title, lines) {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text('THE WEDDING PLANNER', 14, 20);
  doc.setFontSize(13);
  doc.text(title, 14, 30);
  doc.setFontSize(10);
  let y = 42;
  for (const line of lines) {
    const wrapped = doc.splitTextToSize(line, 180);
    doc.text(wrapped, 14, y);
    y += wrapped.length * 5.5 + 2;
    if (y > 270) {
      doc.addPage();
      y = 20;
    }
  }
  return Buffer.from(doc.output('arraybuffer'));
}

const quickStartPdf = makePdfBuffer('Quick-Start Guide (v1.0.0)', [
  'Welcome to THE WEDDING PLANNER — Everything you need to plan your perfect day.',
  '1. LAUNCHING OFFLINE: Extract this ZIP to a permanent folder. Double-click index.html to open in Chrome, Edge, Firefox, or Safari. For full PWA offline caching, run pwa/Start-Local-Server.bat (Windows) or pwa/Start-Local-Server.sh (Mac/Linux).',
  '2. ONBOARDING: Enter partner names, wedding date, currency, and estimated budget. Or click "Load Demo Wedding" to explore Emily & Michael (October 17, 2027).',
  '3. MODULES: Navigate through Overview, Wedding Details, Budget, Guest List & RSVP, Checklist & Tasks, Vendors, Payments, Events & Timeline, Interactive Seating Chart, Shopping List, Moodboards, Contacts, Document Vault, Reports, and Settings.',
  '4. PRIVACY: Your wedding data is stored locally in your browser on this device. No account or internet connection is required.',
]);

const backupPdf = makePdfBuffer('Backup & Restore Guide (v1.0.0)', [
  'IMPORTANT: Your wedding information is stored in this browser on this device. Clearing browser data, losing the device, or browser storage restrictions can result in data loss. Export regular backups to protect your information.',
  'EXPORTING A BACKUP: Go to Settings -> Data Management -> Backup & Restore, then click "Download Full Wedding Backup". Save the .json file to a safe folder or cloud drive.',
  'RESTORING A BACKUP: Go to Settings -> Data Management -> Backup & Restore, click "Upload Backup File", review the verified preview, and choose Replace Existing Data or Merge Data.',
  'TRANSFERRING BETWEEN DEVICES OR HOSTED DEMO: Hosted web demos and local downloaded files use separate browser storage origins. Export a JSON backup from one and import it into the other.',
]);

const readmeTxt = `THE WEDDING PLANNER - OFFLINE EDITION (v1.0.0)
Everything you need to plan your perfect day.

QUICK START:
1. Extract this entire ZIP archive to a permanent folder on your computer.
2. Double-click "index.html" to launch the standalone application in your browser.
   (Keep index.html in the same folder so your browser preserves your local IndexedDB storage.)
3. For full PWA/Service Worker support, run "pwa/Start-Local-Server.bat" (Windows) or
   "pwa/Start-Local-Server.sh" (macOS/Linux) if Python 3 is installed, then open http://localhost:8080.

IMPORTANT PRIVACY & BACKUP NOTICE:
- All wedding data is stored locally in your browser (IndexedDB).
- No login, subscription, or internet connection is required.
- Export regular JSON backups from Settings -> Data Management -> Backup & Restore.
`;

const licenseTxt = `THE WEDDING PLANNER - PERSONAL & COMMERCIAL PLANNER LICENSE (v1.0.0)
Copyright (c) 2026-2027 THE WEDDING PLANNER. All rights reserved.

Permitted Use:
- Single purchaser personal wedding planning or professional wedding planner client management.
- Unlimited local backups and PDF/CSV report exports.

Restrictions:
- Redistribution, reselling, or sublicensing of the application package as a competing digital product is prohibited.
`;

const versionTxt = `THE WEDDING PLANNER
Version: 1.0.0
Build Type: Offline Standalone + PWA Static Bundle
`;

const winServerBat = `@echo off
echo Starting local server for THE WEDDING PLANNER at http://localhost:8080 ...
python -m http.server 8080
pause
`;

const macServerSh = `#!/bin/bash
echo "Starting local server for THE WEDDING PLANNER at http://localhost:8080 ..."
python3 -m http.server 8080
`;

async function createZip(zipPath, configure) {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(zipPath);
    const archive = archiver('zip', { zlib: { level: 9 } });
    output.on('close', () => resolve(archive.pointer()));
    archive.on('error', reject);
    archive.pipe(output);
    configure(archive);
    archive.finalize();
  });
}

async function main() {
  if (!fs.existsSync(STANDALONE_HTML)) {
    throw new Error('dist-standalone/index.html not found. Run npm run build:standalone first.');
  }
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('dist/ not found. Run npm run build first.');
  }

  const offlineZip = path.join(RELEASE_DIR, 'The-Wedding-Planner-Offline.zip');
  const size1 = await createZip(offlineZip, (archive) => {
    const prefix = 'The-Wedding-Planner-Offline';
    archive.file(STANDALONE_HTML, { name: `${prefix}/index.html` });
    archive.glob('**/*', { cwd: DIST_DIR, ignore: ['downloads/**'] }, { prefix: `${prefix}/pwa` });
    archive.append(winServerBat, { name: `${prefix}/pwa/Start-Local-Server.bat` });
    archive.append(macServerSh, { name: `${prefix}/pwa/Start-Local-Server.sh`, mode: 0o755 });
    archive.append(readmeTxt, { name: `${prefix}/README.txt` });
    archive.append(licenseTxt, { name: `${prefix}/LICENSE.txt` });
    archive.append(versionTxt, { name: `${prefix}/VERSION.txt` });
    archive.append(quickStartPdf, { name: `${prefix}/QUICK-START-GUIDE.pdf` });
    archive.append(backupPdf, { name: `${prefix}/BACKUP-RESTORE-GUIDE.pdf` });
  });

  const completeZip = path.join(RELEASE_DIR, 'The-Wedding-Planner-Complete.zip');
  const size2 = await createZip(completeZip, (archive) => {
    const prefix = 'The-Wedding-Planner-Complete';
    archive.file(STANDALONE_HTML, { name: `${prefix}/Offline-App/index.html` });
    archive.glob('**/*', { cwd: DIST_DIR, ignore: ['downloads/**'] }, { prefix: `${prefix}/Offline-App/pwa` });
    archive.append(winServerBat, { name: `${prefix}/Offline-App/pwa/Start-Local-Server.bat` });
    archive.append(macServerSh, { name: `${prefix}/Offline-App/pwa/Start-Local-Server.sh`, mode: 0o755 });
    archive.append(readmeTxt, { name: `${prefix}/README.txt` });
    archive.append(licenseTxt, { name: `${prefix}/LICENSE.txt` });
    archive.append(versionTxt, { name: `${prefix}/VERSION.txt` });
    archive.append(quickStartPdf, { name: `${prefix}/Guides/QUICK-START-GUIDE.pdf` });
    archive.append(backupPdf, { name: `${prefix}/Guides/BACKUP-RESTORE-GUIDE.pdf` });
    archive.directory(path.join(ROOT, 'docs'), `${prefix}/Guides/Markdown`);
  });

  // Copy Offline ZIP into root Wedding Planner folder and public/downloads + dist/downloads
  fs.copyFileSync(offlineZip, path.join(ROOT, 'The-Wedding-Planner-Offline.zip'));
  fs.mkdirSync(path.join(ROOT, 'public', 'downloads'), { recursive: true });
  fs.copyFileSync(offlineZip, path.join(ROOT, 'public', 'downloads', 'The-Wedding-Planner-Offline.zip'));
  fs.mkdirSync(path.join(DIST_DIR, 'downloads'), { recursive: true });
  fs.copyFileSync(offlineZip, path.join(DIST_DIR, 'downloads', 'The-Wedding-Planner-Offline.zip'));

  console.log(`Created ${offlineZip} (${(size1 / 1024 / 1024).toFixed(2)} MB)`);
  console.log(`Created ${completeZip} (${(size2 / 1024 / 1024).toFixed(2)} MB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
