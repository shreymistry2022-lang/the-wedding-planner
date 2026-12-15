# Installation & Launch Guide — THE WEDDING PLANNER

Version: 1.0.0

## Option 1: Standalone Offline Application (No Installation Required)
1. Extract `The-Wedding-Planner-Offline.zip` to a permanent folder on your computer (for example, `Documents/The-Wedding-Planner`).
2. Double-click **`index.html`** to open it in Chrome, Edge, Firefox, or Safari.
3. **Important Browser Storage Note:**
   - All wedding data is stored locally in your browser's IndexedDB for that specific file location.
   - Always keep `index.html` in the **same folder** — moving the file or opening it in Private/Incognito mode can cause the browser to use a different storage origin.
   - Service workers (PWA install) do not run on `file://` URLs. For full PWA offline caching and consistent IndexedDB across browsers, use Option 2 or Option 3.

## Option 2: Bundled Local Server (Recommended for Desktop Offline Use)
If you have Python 3 installed (built into macOS/Linux and many Windows setups):
- **Windows:** Double-click `Start-Local-Server.bat` inside the `pwa/` folder.
- **macOS / Linux:** Run `./Start-Local-Server.sh` inside the `pwa/` folder.
- Open `http://localhost:8080` in your browser.

## Option 3: Hosted Web App / Installable PWA (Vercel)
1. Open the hosted HTTPS URL in Chrome, Edge, or Safari.
2. Click the **Install App** icon in the address bar (or "Add to Home Screen" on mobile).
3. Once loaded, the PWA caches all assets for offline use.

> **Important:** The hosted web app and your local downloaded `index.html` use different browser storage origins and do **not** synchronize automatically. To move your wedding data between them, go to **Settings → Data Management → Backup & Restore**, export a JSON backup from one, and upload it into the other.
