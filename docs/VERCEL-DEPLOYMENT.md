# Vercel Deployment Guide — THE WEDDING PLANNER

This application is a 100% static, local-first React + Vite PWA. No API server, environment variables, or external database is required.

## Deploying to Vercel
1. Push this repository to GitHub, GitLab, or Bitbucket (or use `npx vercel`).
2. In Vercel:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. `vercel.json` is already configured with:
   - SPA fallback rewrite (`/(.*) -> /index.html`)
   - Cache-Control headers for `sw.js` (`must-revalidate`) and `/assets/*` (`immutable`)
   - `Content-Type: application/manifest+json` for `/manifest.webmanifest`

## Local-First Privacy on Vercel
- Hosting on Vercel serves only static HTML/CSS/JS assets over HTTPS.
- All customer wedding data remains in the customer's own browser IndexedDB.
- Hosted demo storage and offline downloaded `index.html` storage use separate browser origins and do not sync automatically; customers transfer data using JSON Backup & Restore.
