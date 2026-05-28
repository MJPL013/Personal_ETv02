# LedgerMod Project Board (project_board.md)

This project board tracks the development lifecycle of LedgerMod. Refer to the Golden Rule in [agents.md](agents.md): **No task should begin until the previous task is approved by the user.**

---

## Kanban Board & Milestones

- `[x]` Completed
- `[/]` In Progress
- `[ ]` Backlog / Pending Approval

---

### [x] Phase 0: Project Initialization

- [x] Formulate Core Operational Rules (`agents.md`)
- [x] Design Database Schemas & Logic Architecture (`system_architecture.md`)
- [x] Establish Project Board tracking (`project_board.md`)

---

### [x] Phase 1: Core Layout & Navigation Shell

- [x] Initialize project environment & install core dependencies (React, Tailwind CSS, Lucide icons, etc.)
- [x] Build Responsive Sidebar/Bottom Bar navigation navigation componentry
- [x] Implement Glassmorphic Shell with deep obsidian dark-mode styles
- [x] Configure Global View State Switcher (Log Expense, Friend Ledgers, Analytics, Setup)

---

### [x] Phase 2: Google Sheets API Connection & Setup Panel

- [x] Create connection configuration form (Spreadsheet ID, Client Email, Private Key or API Key options)
- [x] Build Sheet Connection Validator (tests read/write permissions to sheets)
- [x] Implement secure client-side config storage (e.g., LocalStorage with optional encryption or environment variables)
- [x] Add default category configuration UI (Parent Categories and Sub-Tags)

---

### [x] Phase 3: The "Log Expense" UI

- [x] Form for physical receipt metadata (Date, Total Amount, Payment Mode, Description)
- [x] Dynamic Line Item builder (allows breaking down total into custom sub-amounts)
- [x] Validation constraints (sum of line items must strictly equal total master amount)
- [x] Category Picker (support Two-Tier Parent Category -> Sub-Tag selection)
- [x] Splitting Manager interface per line item:
  - [x] Select involved friends
  - [x] Splitting modes: Equal, Exact Amounts, Percentages
  - [x] Serialize split structures into relational `Owed_By` JSON payload
- [x] Form submission module (saves transaction to `Transactions_Master` and splits to `Transaction_Splits`)

---

### [x] Phase 4: Friend Ledger Directory & Net Settlement Execution

- [x] List view of friends and peers configured in the system
- [x] Core calculation engine: parse `Transaction_Splits` to aggregate who owes who, what, and how much
- [x] Net balance overview showing total outstanding "Owed to Me" vs "Owed by Me"
- [x] Settlement UI flow (record a repayment transaction to clear balances)

---

### [x] Phase 5: Modular Analytics Dashboard

- [x] Filter widgets (by date range, custom categories, or peers)
- [x] Expense visualizer: breakdown of _user's share only_ (excluding friend obligations) using charts (pie, bar)
- [x] Time-series trend chart showing monthly or weekly burn rate
- [x] Summary statistics (Top category, largest expense, average daily spend)

---

### [x] Phase 6: Customizations & Live Web App Sync

- [x] Convert currency symbol to Indian Rupees (₹)
- [x] Integrate Google Sheets Web App URL connection logic
- [x] Implement Client-Side Light / Dark Theme toggle switcher
- [x] Add default payment mode to UPI
- [x] Build Vendor / Store name autocomplete list manager in Settings and LogExpenseView

---

### [x] Phase 7: Double-Entry Ledger Redesign

- [x] Redesign database schemas for modular double-entry bookkeeping (Bank Statement style Master and descriptive Component Splits)
- [x] Support multiple transaction types (Expenses, Income, Repayments) with auto-generated splits for 1-to-1 flows
- [x] Implement the Payer-Share Relational Equation to accurately aggregate friend balances (receivables/liabilities)

---

### [x] Phase 8: Storage Mode Selection & CSV Data Export

- [x] Implement storageMode parameter in `configStore.ts`
- [x] Update connection badges in `Layout.tsx` to support Local Database indicator
- [x] Add segmented toggle for storage mode selection in `SettingsView.tsx`
- [x] Add offline CSV exporters for master transactions and split tables
- [x] Support inline friend addition directly inside the split configuration modal

---

### [x] Phase 9: Android PWA Install Support

- [x] Add PWA manifest, install metadata, and Android home-screen icons
- [x] Register service worker for offline app-shell caching
- [x] Document Android Chrome install checklist
- [x] Verified with `npm run build`

---

### [x] Phase 10: Safe GitHub Publish & Vercel Prep

- [x] Remove local hardcoded documentation paths
- [x] Harden ignored files before app branch commit
- [x] Replace template README with LedgerMod architecture/run/deploy guide
- [x] Push README-only `main` branch
- [x] Push full app on `ledger-app` branch after secret checks

---

### [x] Phase 11: Mobile Responsive UI Hardening

- [x] Fix 320px mobile overflow in transaction and repayment controls
- [x] Make mobile bottom navigation opaque
- [x] Align Settings friend/vendor add controls and suggestion chips
- [x] Add analytics day, week, and custom date filters
- [x] Verified with `npm run build`

---

### [x] Phase 12: Simplify Mobile Expense Flow

- [x] Reduce analytics date presets to Today, Week, This Month, and Custom
- [x] Replace vertical transaction type selector with fixed horizontal icon bar
- [x] Hide line item split breakdown behind Advanced split categorization
- [x] Verified with `npm run build`

---

### [x] Phase 13: Launch Note Polish

- [x] Add `your's 13` launch note overlay
- [x] Keep splash non-blocking with app mounted behind it
- [x] Shorten launch note timing to under one second
- [x] Verified with `npm run build`
