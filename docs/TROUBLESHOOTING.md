# Troubleshooting Guide — THE WEDDING PLANNER

### 1. "Local Storage Unavailable" message
- **Cause:** You may be in Private/Incognito browsing mode, or browser settings block IndexedDB for `file://` URLs.
- **Fix:** Open the app in a normal browser window, or use the bundled local server (`Start-Local-Server.bat` / `.sh`) or hosted HTTPS URL.

### 2. My data disappeared after moving `index.html`
- **Cause:** Browsers isolate `file://` IndexedDB storage by file path.
- **Fix:** Move `index.html` back to its original folder, export a JSON backup from Settings, then move the file and import the backup.

### 3. Invalid Backup File error
- **Cause:** The uploaded file is corrupted, not JSON, or from a different application.
- **Fix:** Your existing database is never modified when validation fails. Ensure you select a `.json` file exported from **THE WEDDING PLANNER**.

### 4. Browser storage quota warning when uploading documents
- **Cause:** Large PDFs or high-resolution images consume browser IndexedDB quota.
- **Fix:** Keep documents under 10 MB each and remove unneeded files from the Document Vault.
