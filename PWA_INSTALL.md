# Install LedgerMod On Android

LedgerMod now supports Android installation as a Progressive Web App. This is not an APK; it is the same React app running in an installable app window with offline app-shell caching.

## Build And Preview

```powershell
npm run build
npm run preview
```

Open the preview URL in Chrome. For phone testing, the app must be served from a reachable URL, such as a deployed HTTPS site or a local network preview URL from your machine.

## Install On Android Chrome

1. Open the LedgerMod URL in Android Chrome.
2. Tap the Chrome menu.
3. Choose **Add to Home screen** or **Install app**.
4. Launch LedgerMod from the new home-screen icon.
5. Log an expense, close the app, reopen it, and confirm the data persists.

## Data Notes

- Local-only mode stores data on that phone/browser profile.
- Google Sheets mode is the better option when you want the same ledger available across phone and laptop.
- The service worker caches the app shell, not private transaction sync data.
