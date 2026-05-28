# LedgerMod

LedgerMod is a local-first personal expense ledger for logging expenses, splitting bills with friends, tracking net settlements, and reviewing spending analytics. It is built as a React single-page app and can be deployed as a Progressive Web App (PWA) for Android home-screen installation.

## Architecture

LedgerMod uses a modular component-driven frontend architecture:

- **Shell and navigation:** `src/App.tsx` controls the active view and renders the shared layout.
- **Views:** `src/components/LogExpenseView.tsx`, `FriendLedgersView.tsx`, `AnalyticsView.tsx`, and `SettingsView.tsx` own the major product workflows.
- **Storage and domain logic:** `src/utils/transactionStore.ts`, `configStore.ts`, `ledgerEngine.ts`, and `analyticsEngine.ts` keep persistence, configuration, ledger calculations, and analytics separate from rendering.
- **PWA layer:** `public/manifest.webmanifest` and `public/service-worker.js` make the built app installable and cache the app shell.

## Database And Storage Model

LedgerMod is local-first. The browser stores app data in `localStorage` using two relational-style tables:

- `Transactions_Master`: the high-level transaction or ledger movement.
- `Transaction_Splits`: the component splits that describe categories, tags, and who owes what.

The same data can optionally sync to Google Sheets through a deployed Google Apps Script Web App. In Google Sheets mode, LedgerMod still saves locally first, then posts transaction changes to the configured Web App URL.

## Ledger Flow

1. **Log Expense:** enter date, payer, paid-to/vendor, amount, payment mode, and description.
2. **Split Components:** break the transaction into category/tag components and assign who owes each amount.
3. **Persist:** save locally in browser storage and optionally sync to Google Sheets.
4. **Friend Ledgers:** calculate receivables and liabilities from transaction splits.
5. **Analytics:** summarize personal spending by category, time range, and trend.
6. **Settings:** manage storage mode, categories, friends, vendors, theme, CSV export, and Google Sheets connection.

## Tech Stack

- React 19
- TypeScript
- Vite
- Tailwind CSS
- Lucide React icons
- Browser `localStorage`
- Optional Google Sheets backend through Google Apps Script
- PWA manifest and service worker

## Run Locally

Install dependencies:

```powershell
npm install
```

Start the development server:

```powershell
npm run dev
```

Build for production:

```powershell
npm run build
```

Preview the production build:

```powershell
npm run preview
```

To test from a phone on the same Wi-Fi:

```powershell
npm run preview -- --host 0.0.0.0
```

Then open the PC's LAN URL on Android Chrome.

## Google Sheets Setup

The Google Apps Script connector lives at:

```text
./google_apps_script.js
```

To use Google Sheets mode:

1. Create or open a Google Sheet.
2. Go to **Extensions > Apps Script**.
3. Delete the default code.
4. Copy the code from `./google_apps_script.js` into `Code.gs`.
5. Deploy it as a **Web app**.
6. Set **Execute as** to your own Google account.
7. Set access according to your usage needs.
8. Copy the Web App URL.
9. Open LedgerMod Settings.
10. Select Google Sheets mode and paste the Web App URL.
11. Validate the connection, then save transactions normally.

The script creates the required `Transactions_Master` and `Transaction_Splits` tabs if they do not already exist.

## Deploy To Vercel

Import this repository into Vercel and deploy the app branch:

- **Branch:** `ledger-app`
- **Framework preset:** Vite
- **Build command:** `npm run build`
- **Output directory:** `dist`

Vercel provides an HTTPS URL. Open that URL in Android Chrome and choose **Install app** or **Add to Home screen** to use LedgerMod like a phone app.

## Security Notes

- Do not commit `.env` files.
- Do not commit private keys, certificates, or local machine-specific secrets.
- Local-only ledger data stays inside the browser profile where it was created.
- Use Google Sheets mode when you want the same ledger available across multiple devices.
