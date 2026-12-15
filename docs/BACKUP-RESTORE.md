# Backup & Restore Guide — THE WEDDING PLANNER

## Why Backups Matter
Your wedding information is stored locally in your browser on this device (IndexedDB). Clearing browser history/site data, switching browsers, or losing your device can result in data loss. **Export regular backups to protect your information.**

## How to Export a Full Backup
1. Open **Settings → Data Management → Backup & Restore**.
2. Click **Download Full Wedding Backup** (or **Export All Workspaces** if managing multiple weddings).
3. Save the generated `The-Wedding-Planner-Backup-YYYY-MM-DD.json` file to a safe location (cloud drive, USB drive, or external folder).
4. Every export is automatically verified for JSON readability and schema validity before download.

## How to Restore a Backup
1. Open **Settings → Data Management → Backup & Restore**.
2. Click **Upload Backup File** and select your `.json` backup.
3. Review the verified backup summary (wedding name, export date, record counts).
4. Choose a restore mode:
   - **Replace Existing Data:** Creates a pre-restore safety snapshot first, then replaces the matching workspace(s).
   - **Merge Data:** Keeps your current workspace and merges records by stable ID, letting you choose **Keep Newer Record**, **Skip Existing**, or **Overwrite With Backup**.
5. Confirm to complete the restore.

## Moving Data Between Devices
1. Export a backup on Device A.
2. Transfer the `.json` file to Device B (email to yourself, USB, or AirDrop).
3. Open **THE WEDDING PLANNER** on Device B and upload the `.json` file in **Settings → Backup & Restore**.
