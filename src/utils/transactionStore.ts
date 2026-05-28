import { loadConfig } from './configStore';

export interface TransactionMaster {
  Transaction_ID: string;
  Date: string;
  Global_Description: string;
  Payer: string; // "Self", friend's name, or "External"
  Paid_To: string; // Recipient vendor or friend or "Self"
  Debit: number; // Outflow of cash from User
  Credit: number; // Inflow of cash to User
  Total_Amount: number;
  Mode: string;
}

export interface TransactionSplit {
  Split_ID: string;
  Master_TXN_ID: string;
  Amount: number;
  Parent_Category: string;
  Sub_Tag: string;
  Owed_By: string; // JSON string: { [personName: string]: number }
}

const MASTER_KEY = 'ledgermod_transactions_master';
const SPLITS_KEY = 'ledgermod_transaction_splits';
const FRIENDS_KEY = 'ledgermod_friends';
const VENDORS_KEY = 'ledgermod_vendors';

const DEFAULT_FRIENDS = ['Alice', 'Bob', 'Charlie'];
const DEFAULT_VENDORS = ['Amazon', 'Swiggy', 'Zomato', 'Uber', 'Costco', 'Netflix', 'Electricity bill', 'Water bill', 'Rent'];

// Helpers for UUID generation (simple client-side RFC4122 v4 UUID generator)
function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Get configured friends list
 */
export function getFriends(): string[] {
  const raw = localStorage.getItem(FRIENDS_KEY);
  if (!raw) {
    localStorage.setItem(FRIENDS_KEY, JSON.stringify(DEFAULT_FRIENDS));
    return DEFAULT_FRIENDS;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return DEFAULT_FRIENDS;
  }
}

/**
 * Save friends list
 */
export function saveFriends(friends: string[]): void {
  localStorage.setItem(FRIENDS_KEY, JSON.stringify(friends));
}

/**
 * Get configured vendors list
 */
export function getVendors(): string[] {
  const raw = localStorage.getItem(VENDORS_KEY);
  if (!raw) {
    localStorage.setItem(VENDORS_KEY, JSON.stringify(DEFAULT_VENDORS));
    return DEFAULT_VENDORS;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return DEFAULT_VENDORS;
  }
}

/**
 * Save vendors list
 */
export function saveVendors(vendors: string[]): void {
  localStorage.setItem(VENDORS_KEY, JSON.stringify(vendors));
}

/**
 * Get all Master Transactions
 */
export function getTransactionsMaster(): TransactionMaster[] {
  const raw = localStorage.getItem(MASTER_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as any[];
    return parsed.map((m) => ({
      Transaction_ID: m.Transaction_ID || '',
      Date: m.Date || '',
      Global_Description: m.Global_Description || '',
      Payer: m.Payer || 'Self',
      Paid_To: m.Paid_To || m.Global_Description || '',
      Debit: typeof m.Debit === 'number' ? m.Debit : (m.Total_Amount || 0),
      Credit: typeof m.Credit === 'number' ? m.Credit : 0,
      Total_Amount: m.Total_Amount || 0,
      Mode: m.Mode || '',
    }));
  } catch {
    return [];
  }
}

/**
 * Get all Transaction Splits
 */
export function getTransactionSplits(): TransactionSplit[] {
  const raw = localStorage.getItem(SPLITS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

/**
 * Save a new transaction and its splits, sync to Google Sheet Web App
 */
export function saveTransaction(
  master: Omit<TransactionMaster, 'Transaction_ID'>,
  splits: Omit<TransactionSplit, 'Split_ID' | 'Master_TXN_ID'>[],
  existingTxnId?: string
): { master: TransactionMaster; splits: TransactionSplit[] } {
  const masterId = existingTxnId || ('txn_' + generateUUID().substring(0, 8));
  const newMaster: TransactionMaster = {
    ...master,
    Transaction_ID: masterId,
  };

  const newSplits: TransactionSplit[] = splits.map((s) => ({
    ...s,
    Split_ID: 'split_' + generateUUID().substring(0, 8),
    Master_TXN_ID: masterId,
  }));

  // Save locally first
  const allMasters = getTransactionsMaster();
  const allSplits = getTransactionSplits();
  localStorage.setItem(MASTER_KEY, JSON.stringify([newMaster, ...allMasters]));
  localStorage.setItem(SPLITS_KEY, JSON.stringify([...allSplits, ...newSplits]));

  // Asynchronously POST to Google Web App if configured and in google-sheets mode
  const config = loadConfig();
  if (config && config.storageMode === 'google-sheets' && config.webAppUrl) {
    fetch(config.webAppUrl, {
      method: 'POST',
      mode: 'no-cors', // Bypasses CORS redirect preflight failures
      headers: {
        'Content-Type': 'text/plain', // Safe plain-text post payload
      },
      body: JSON.stringify({
        action: 'saveTransaction',
        master: newMaster,
        splits: newSplits,
      }),
    })
      .then(() => console.log('Successfully synced to Google Sheets!'))
      .catch((err) => console.error('Failed to sync to Google Sheets:', err));
  }

  return {
    master: newMaster,
    splits: newSplits,
  };
}

/**
 * Delete a transaction and all its splits
 */
export function deleteTransaction(transactionId: string): void {
  const allMasters = getTransactionsMaster();
  const allSplits = getTransactionSplits();

  const filteredMasters = allMasters.filter((m) => m.Transaction_ID !== transactionId);
  const filteredSplits = allSplits.filter((s) => s.Master_TXN_ID !== transactionId);

  localStorage.setItem(MASTER_KEY, JSON.stringify(filteredMasters));
  localStorage.setItem(SPLITS_KEY, JSON.stringify(filteredSplits));

  // Asynchronously POST deletion to Google Web App if configured and in google-sheets mode
  const config = loadConfig();
  if (config && config.storageMode === 'google-sheets' && config.webAppUrl) {
    fetch(config.webAppUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain',
      },
      body: JSON.stringify({
        action: 'deleteTransaction',
        transactionId: transactionId,
      }),
    })
      .then(() => console.log('Successfully synced deletion to Google Sheets!'))
      .catch((err) => console.error('Failed to sync deletion to Google Sheets:', err));
  }
}

/**
 * Reset all transaction data
 */
export function clearAllTransactions(): void {
  localStorage.removeItem(MASTER_KEY);
  localStorage.removeItem(SPLITS_KEY);
}
