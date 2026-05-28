export interface SheetsConfig {
  webAppUrl: string;
  isConnected: boolean;
  storageMode: 'google-sheets' | 'local-only';
}

export interface Category {
  parent: string;
  subTags: string[];
}

const CONFIG_KEY = 'ledgermod_webapp_config';
const CATEGORIES_KEY = 'ledgermod_categories';
const CONNECTION_STATE_KEY = 'ledgermod_connection_state';

const DEFAULT_CATEGORIES: Category[] = [
  { parent: 'Food', subTags: ['Groceries', 'Restaurants', 'Coffee & Snacks', 'Delivery'] },
  { parent: 'Utilities', subTags: ['Electricity', 'Water', 'Internet', 'Mobile bill'] },
  { parent: 'Transport', subTags: ['Fuel', 'Uber/Taxi', 'Public Transit', 'Parking'] },
  { parent: 'Entertainment', subTags: ['Movies & Shows', 'Subscriptions', 'Gaming', 'Concerts'] },
  { parent: 'Personal', subTags: ['Shopping', 'Medical & Care', 'Gifts', 'Education'] },
];

// Helper to save connection state
export function getSavedConnectionState(): boolean {
  return localStorage.getItem(CONNECTION_STATE_KEY) === 'true';
}

export function saveConnectionState(connected: boolean): void {
  localStorage.setItem(CONNECTION_STATE_KEY, connected ? 'true' : 'false');
}

/**
 * Save configuration to LocalStorage
 */
export function saveConfig(config: Omit<SheetsConfig, 'isConnected'>): SheetsConfig {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  return {
    ...config,
    isConnected: getSavedConnectionState(),
  };
}

/**
 * Load configuration from LocalStorage
 */
export function loadConfig(): SheetsConfig | null {
  const raw = localStorage.getItem(CONFIG_KEY);
  if (!raw) return null;

  try {
    const stored = JSON.parse(raw);
    return {
      webAppUrl: stored.webAppUrl || '',
      isConnected: getSavedConnectionState(),
      storageMode: stored.storageMode || (stored.webAppUrl ? 'google-sheets' : 'local-only'),
    };
  } catch (error) {
    return null;
  }
}

/**
 * Check if a config exists in LocalStorage
 */
export function hasSavedConfig(): boolean {
  return localStorage.getItem(CONFIG_KEY) !== null;
}

/**
 * Clear configuration
 */
export function clearConfig(): void {
  localStorage.removeItem(CONFIG_KEY);
  saveConnectionState(false);
}

/**
 * Get category configuration
 */
export function getCategories(): Category[] {
  const raw = localStorage.getItem(CATEGORIES_KEY);
  if (!raw) {
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(DEFAULT_CATEGORIES));
    return DEFAULT_CATEGORIES;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

/**
 * Save category configuration
 */
export function saveCategories(categories: Category[]): void {
  localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
}
