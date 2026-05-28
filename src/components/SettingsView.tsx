import React, { useState, useEffect } from 'react';
import { 
  Database, 
  CheckCircle2, 
  XCircle, 
  RefreshCw, 
  Trash2, 
  Plus, 
  X,
  AlertTriangle,
  FolderOpen,
  Tag,
  Users,
  ShoppingBag,
  Edit,
  Download
} from 'lucide-react';
import type { Category } from '../utils/configStore';
import { 
  loadConfig, 
  saveConfig, 
  clearConfig, 
  hasSavedConfig,
  saveConnectionState,
  getSavedConnectionState,
  saveCategories,
  getCategories
} from '../utils/configStore';
import { 
  getFriends, 
  saveFriends, 
  getVendors, 
  saveVendors,
  getTransactionsMaster,
  getTransactionSplits,
  deleteTransaction
} from '../utils/transactionStore';
import type { ConnectionStatus } from './Layout';

interface SettingsViewProps {
  connectionStatus: ConnectionStatus;
  setConnectionStatus: (status: ConnectionStatus) => void;
  onCategoriesChange: (categories: Category[]) => void;
  setEditingTxnId: (id: string | null) => void;
  onViewChange: (view: any) => void;
  storageMode: 'google-sheets' | 'local-only';
  setStorageMode: (mode: 'google-sheets' | 'local-only') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ 
  connectionStatus, 
  setConnectionStatus,
  onCategoriesChange,
  setEditingTxnId,
  onViewChange,
  storageMode,
  setStorageMode
}) => {
  // Config form state
  const [webAppUrl, setWebAppUrl] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Categories editor state
  const [categories, setLocalCategories] = useState<Category[]>([]);
  const [newParentName, setNewParentName] = useState('');
  const [newSubTagInputs, setNewSubTagInputs] = useState<{ [key: string]: string }>({});

  // Friends directory state
  const [friends, setFriends] = useState<string[]>([]);
  const [newFriendName, setNewFriendName] = useState('');

  // Vendors autocomplete state
  const [vendors, setLocalVendors] = useState<string[]>([]);
  const [newVendorName, setNewVendorName] = useState('');

  // Loading/validating state
  const [isValidating, setIsValidating] = useState(false);

  // Transactions state
  const [transactions, setTransactions] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Initialize view
  useEffect(() => {
    // Load categories
    const cats = getCategories();
    setLocalCategories(cats);
    
    // Load friends
    const fr = getFriends();
    setFriends(fr);

    // Load vendors
    const vends = getVendors();
    setLocalVendors(vends);

    // Load transactions
    setTransactions(getTransactionsMaster());
    
    // Check if configuration exists
    if (hasSavedConfig()) {
      setIsSaved(true);
      const config = loadConfig();
      if (config) {
        setWebAppUrl(config.webAppUrl);
      }
    }
  }, []);

  const refreshTransactions = () => {
    setTransactions(getTransactionsMaster());
  };

  const handleDeleteTxn = (txnId: string) => {
    if (window.confirm(`Are you sure you want to delete transaction ${txnId} completely? This will also remove it from Google Sheets if connected.`)) {
      deleteTransaction(txnId);
      refreshTransactions();
    }
  };

  const handleEditTxn = (txnId: string) => {
    setEditingTxnId(txnId);
    onViewChange('log-expense');
  };

  const filteredTxns = transactions.filter((txn) => {
    const query = searchQuery.toLowerCase();
    return (
      txn.Global_Description.toLowerCase().includes(query) ||
      txn.Payer.toLowerCase().includes(query) ||
      txn.Paid_To.toLowerCase().includes(query) ||
      txn.Transaction_ID.toLowerCase().includes(query) ||
      (txn.Mode && txn.Mode.toLowerCase().includes(query))
    );
  });

  const handleToggleStorageMode = (mode: 'google-sheets' | 'local-only') => {
    setStorageMode(mode);
    const config = loadConfig() || { webAppUrl: '', storageMode: mode, isConnected: false };
    const newConfig = {
      ...config,
      storageMode: mode
    };
    saveConfig(newConfig);
    
    if (mode === 'local-only') {
      setConnectionStatus('disconnected');
    } else {
      const hasUrl = !!config.webAppUrl;
      setConnectionStatus(hasUrl ? (getSavedConnectionState() ? 'connected' : 'disconnected') : 'disconnected');
    }
  };

  const exportToCSV = (data: any[], headers: string[], filename: string) => {
    if (data.length === 0) {
      alert("No data available to export.");
      return;
    }

    const csvRows = [];
    csvRows.push(headers.join(','));

    for (const row of data) {
      const values = headers.map(header => {
        const val = row[header];
        let stringVal = val === undefined || val === null ? '' : String(val);
        if (stringVal.includes(',') || stringVal.includes('"') || stringVal.includes('\n') || stringVal.includes('\r')) {
          stringVal = `"${stringVal.replace(/"/g, '""')}"`;
        }
        return stringVal;
      });
      csvRows.push(values.join(','));
    }

    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleExportMaster = () => {
    const masterData = getTransactionsMaster();
    const headers = [
      'Transaction_ID',
      'Date',
      'Global_Description',
      'Payer',
      'Paid_To',
      'Debit',
      'Credit',
      'Total_Amount',
      'Mode'
    ];
    exportToCSV(masterData, headers, `ledgermod_transactions_master_${new Date().toISOString().substring(0, 10)}.csv`);
  };

  const handleExportSplits = () => {
    const splitsData = getTransactionSplits();
    const headers = [
      'Split_ID',
      'Master_TXN_ID',
      'Amount',
      'Parent_Category',
      'Sub_Tag',
      'Owed_By'
    ];
    exportToCSV(splitsData, headers, `ledgermod_transaction_splits_${new Date().toISOString().substring(0, 10)}.csv`);
  };

  // Handle configuration save & validation check
  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!webAppUrl.trim()) {
      setErrorMessage('Google Sheets Web App URL is required.');
      return;
    }

    try {
      setIsValidating(true);
      setConnectionStatus('validating');

      // Test connection request (POST to apps script)
      await fetch(webAppUrl.trim(), {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain',
        },
        body: JSON.stringify({ action: 'validateConnection' }),
      });

      // If we reach here, script is reachable
      saveConfig({ webAppUrl: webAppUrl.trim(), storageMode: storageMode });
      saveConnectionState(true);
      setConnectionStatus('connected');
      setIsSaved(true);
      setIsValidating(false);
      setErrorMessage('');
    } catch (err: any) {
      setConnectionStatus('disconnected');
      setIsValidating(false);
      setErrorMessage('Failed to connect to the Apps Script. Make sure the URL is correct, and permission is set to "Anyone".');
    }
  };

  // Test the current connection
  const handleTestConnection = async () => {
    setErrorMessage('');
    try {
      setIsValidating(true);
      setConnectionStatus('validating');
      
      await fetch(webAppUrl.trim(), {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain',
        },
        body: JSON.stringify({ action: 'validateConnection' }),
      });
      
      setConnectionStatus('connected');
      saveConnectionState(true);
      setIsValidating(false);
    } catch (err: any) {
      setConnectionStatus('disconnected');
      saveConnectionState(false);
      setIsValidating(false);
      setErrorMessage('Connection test failed.');
    }
  };

  // Reset connection config
  const handleDisconnect = () => {
    if (window.confirm('Are you sure you want to disconnect Google Sheets and erase saved Web App URL?')) {
      clearConfig();
      setWebAppUrl('');
      setIsSaved(false);
      setConnectionStatus('disconnected');
    }
  };

  // Category edits: Add parent category
  const handleAddParentCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newParentName.trim()) return;
    
    // Check duplicates
    if (categories.some(c => c.parent.toLowerCase() === newParentName.trim().toLowerCase())) {
      setErrorMessage('Category already exists.');
      return;
    }

    const updated = [...categories, { parent: newParentName.trim(), subTags: [] }];
    setLocalCategories(updated);
    saveCategories(updated);
    onCategoriesChange(updated);
    setNewParentName('');
  };

  // Category edits: Delete parent category
  const handleDeleteParentCategory = (parentName: string) => {
    const updated = categories.filter(c => c.parent !== parentName);
    setLocalCategories(updated);
    saveCategories(updated);
    onCategoriesChange(updated);
  };

  // Category edits: Add sub-tag
  const handleAddSubTag = (parentName: string) => {
    const subTagText = newSubTagInputs[parentName]?.trim();
    if (!subTagText) return;

    const categoryIndex = categories.findIndex(c => c.parent === parentName);
    if (categoryIndex === -1) return;

    // Check duplicates
    if (categories[categoryIndex].subTags.some(t => t.toLowerCase() === subTagText.toLowerCase())) {
      return;
    }

    const updated = [...categories];
    updated[categoryIndex].subTags.push(subTagText);

    setLocalCategories(updated);
    saveCategories(updated);
    onCategoriesChange(updated);
    
    setNewSubTagInputs({
      ...newSubTagInputs,
      [parentName]: ''
    });
  };

  // Category edits: Delete sub-tag
  const handleDeleteSubTag = (parentName: string, subTagToDelete: string) => {
    const updated = categories.map(c => {
      if (c.parent === parentName) {
        return {
          ...c,
          subTags: c.subTags.filter(t => t !== subTagToDelete)
        };
      }
      return c;
    });

    setLocalCategories(updated);
    saveCategories(updated);
    onCategoriesChange(updated);
  };

  // Input bindings helper
  const handleSubTagInputChange = (parentName: string, text: string) => {
    setNewSubTagInputs({
      ...newSubTagInputs,
      [parentName]: text
    });
  };

  // Friends list edits: Add friend
  const handleAddFriend = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newFriendName.trim();
    if (!name) return;

    if (friends.some(f => f.toLowerCase() === name.toLowerCase())) {
      setErrorMessage('Friend already exists.');
      return;
    }

    const updated = [...friends, name];
    setFriends(updated);
    saveFriends(updated);
    setNewFriendName('');
  };

  // Friends list edits: Delete friend
  const handleDeleteFriend = (name: string) => {
    const updated = friends.filter(f => f !== name);
    setFriends(updated);
    saveFriends(updated);
  };

  // Vendors list edits: Add Vendor suggestion
  const handleAddVendor = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newVendorName.trim();
    if (!name) return;

    if (vendors.some(v => v.toLowerCase() === name.toLowerCase())) {
      setErrorMessage('Vendor already exists.');
      return;
    }

    const updated = [...vendors, name];
    setLocalVendors(updated);
    saveVendors(updated);
    setNewVendorName('');
  };

  // Vendors list edits: Delete Vendor suggestion
  const handleDeleteVendor = (name: string) => {
    const updated = vendors.filter(v => v !== name);
    setLocalVendors(updated);
    saveVendors(updated);
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Page Title */}
      <div>
        <h3 className="font-headline font-bold text-3xl text-slate-50">Setup Settings</h3>
        <p className="text-slate-400 text-sm mt-1">
          Configure Google Sheets API web app endpoint and manage category/friend/vendor suggestion catalogs.
        </p>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-900/30 text-red-400 text-xs flex items-center gap-3">
          <XCircle className="h-5 w-5 shrink-0" />
          <div>{errorMessage}</div>
        </div>
      )}

      {/* Database Connection Settings card */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card rounded-2xl p-6 md:p-8 relative overflow-hidden border border-white/10">
            <div className="absolute top-0 right-0 w-48 h-48 bg-primary/5 rounded-full blur-3xl pointer-events-none"></div>

            <div className="flex items-center gap-3 mb-6">
              <Database className="h-6 w-6 text-primary" />
              <h4 className="font-headline font-semibold text-xl text-slate-50">Database Setup</h4>
            </div>

            {/* Storage Mode Selection */}
            <div className="mb-6 space-y-2">
              <label className="text-xs font-semibold tracking-wide text-slate-400">Database Storage Mode</label>
              <div className="flex rounded-xl bg-slate-900 border border-white/5 p-1 select-none text-xs font-bold w-full sm:w-fit animate-fade-in">
                <button
                  type="button"
                  onClick={() => handleToggleStorageMode('local-only')}
                  className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg transition-all duration-300 flex items-center justify-center gap-2 ${
                    storageMode === 'local-only'
                      ? 'bg-primary/20 text-primary-light font-extrabold border border-primary/20 shadow-sm animate-pulse-slow'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Database className="h-4 w-4" />
                  <span>Local Storage Only (Offline)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleStorageMode('google-sheets')}
                  className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg transition-all duration-300 flex items-center justify-center gap-2 ${
                    storageMode === 'google-sheets'
                      ? 'bg-primary/20 text-primary-light font-extrabold border border-primary/20 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Google Sheets Sync (Cloud)</span>
                </button>
              </div>
            </div>

            {storageMode === 'google-sheets' ? (
              <form onSubmit={handleSaveConfig} className="space-y-6 animate-fade-in">
                <div className="space-y-1">
                  <label className="text-xs font-semibold tracking-wide text-slate-400">Apps Script Web App URL</label>
                  <input
                    type="url"
                    disabled={isSaved && !isValidating}
                    value={webAppUrl}
                    onChange={(e) => setWebAppUrl(e.target.value)}
                    placeholder="https://script.google.com/macros/s/.../exec"
                    className="w-full px-4 py-2.5 rounded-xl text-sm glass-input text-slate-200 focus:outline-none disabled:opacity-50 font-mono"
                  />
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  {!isSaved ? (
                    <button
                      type="submit"
                      disabled={isValidating}
                      className="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all duration-300 flex items-center gap-2 disabled:opacity-50 shadow-md glow-primary"
                    >
                      {isValidating ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          Validating & Connecting...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          Save URL & Connect
                        </>
                      )}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={handleTestConnection}
                        disabled={isValidating}
                        className="px-6 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-slate-200 text-xs font-bold transition-all duration-300 flex items-center gap-2 disabled:opacity-50"
                      >
                        {isValidating ? (
                          <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                          <RefreshCw className="h-4 w-4" />
                        )}
                        Test Connection
                      </button>
                      <button
                        type="button"
                        onClick={handleDisconnect}
                        className="px-6 py-2.5 rounded-xl bg-red-950/20 border border-red-900/30 hover:bg-red-950/40 text-red-400 text-xs font-bold transition-all duration-300 flex items-center gap-2"
                      >
                        <Trash2 className="h-4 w-4" />
                        Disconnect
                      </button>
                    </>
                  )}
                </div>
              </form>
            ) : (
              <div className="p-4 rounded-xl bg-primary/5 border border-primary/10 text-slate-300 text-xs flex gap-3 items-center animate-fade-in">
                <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                <div>
                  <p className="font-semibold text-slate-200">Local Database Mode Active</p>
                  <p className="mt-0.5 text-slate-400">All data will be saved locally on this device. Switch to "Google Sheets Sync" to bind a cloud spreadsheet.</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Database Status Panel Sidecard */}
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-6 border border-white/5 flex flex-col h-full justify-between">
            <div className="space-y-4">
              <h5 className="font-headline font-semibold text-lg text-slate-50">Database Status</h5>
              
              <div className="flex flex-col gap-3">
                <div className="flex justify-between items-center text-xs py-2 border-b border-white/5">
                  <span className="text-slate-400">Connection Mode</span>
                  <span className="text-slate-200 font-semibold">
                    {storageMode === 'google-sheets' ? (isSaved ? 'Apps Script URL' : 'None') : 'Local Database Only'}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs py-2 border-b border-white/5">
                  <span className="text-slate-400">Server Connection</span>
                  <span className={`font-semibold capitalize ${storageMode === 'local-only' ? 'text-emerald-400 animate-pulse-slow' : connectionStatus === 'connected' ? 'text-emerald-400' : connectionStatus === 'validating' ? 'text-amber-400' : 'text-red-400'}`}>
                    {storageMode === 'local-only' ? 'offline / independent' : connectionStatus}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs py-2 border-b border-white/5">
                  <span className="text-slate-400 font-medium">Database State</span>
                  <span className="text-slate-200 font-semibold">
                    {storageMode === 'local-only' ? 'Local Active' : connectionStatus === 'connected' ? 'Synced / Running' : 'Offline / Local Only'}
                  </span>
                </div>
              </div>
            </div>

            {storageMode === 'google-sheets' && connectionStatus !== 'connected' && (
              <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-900/20 text-amber-400 text-xs flex gap-2.5 mt-6">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <p>
                  To sync data automatically, configure your Apps Script Web App URL and test connection.
                </p>
              </div>
            )}
            
            {storageMode === 'local-only' && (
              <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-900/20 text-emerald-400 text-xs flex gap-2.5 mt-6">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <p>
                  Your data is safely stored locally. You can export regular backups as CSV files below.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <hr className="border-white/5" />

      {/* Backup & Export Data Section */}
      <section className="glass-card rounded-2xl p-6 border border-white/5 space-y-6">
        <div className="flex items-center gap-3">
          <Download className="h-6 w-6 text-primary" />
          <h4 className="font-headline font-semibold text-xl text-slate-50">Backup & Export Data</h4>
        </div>
        <p className="text-slate-400 text-sm max-w-3xl">
          Export your entire double-entry ledger database tables to CSV format. This allows you to import your financial transactions and splits into Excel, Google Sheets, or other spreadsheet applications.
        </p>

        <div className="flex flex-wrap gap-4 pt-2">
          <button
            type="button"
            onClick={handleExportMaster}
            className="px-6 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 text-slate-200 text-xs font-bold transition-all duration-300 flex items-center gap-2"
          >
            <Database className="h-4 w-4 text-primary" />
            Export Master Logs (CSV)
          </button>
          <button
            type="button"
            onClick={handleExportSplits}
            className="px-6 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 text-slate-200 text-xs font-bold transition-all duration-300 flex items-center gap-2"
          >
            <Tag className="h-4 w-4 text-primary" />
            Export Splits Details (CSV)
          </button>
        </div>
      </section>

      <hr className="border-white/5" />

      {/* Directory Managers Row */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Friends Directory Manager Section */}
        <div className="glass-card rounded-2xl p-6 border border-white/5 space-y-6">
          <div className="flex justify-between items-center gap-3">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              <h4 className="font-headline font-semibold text-slate-100">Friends Catalog</h4>
            </div>

            {/* Add Friend Form */}
            <form onSubmit={handleAddFriend} className="flex gap-1.5">
              <input
                type="text"
                value={newFriendName}
                onChange={(e) => setNewFriendName(e.target.value)}
                placeholder="Name..."
                className="px-3 py-1.5 text-xs rounded-lg glass-input text-slate-50 focus:outline-none w-28"
              />
              <button
                type="submit"
                className="px-2.5 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all"
              >
                Add
              </button>
            </form>
          </div>

          {/* Friends List Grid */}
          <div className="grid grid-cols-2 gap-3 max-h-56 overflow-y-auto pr-1">
            {friends.length === 0 ? (
              <div className="col-span-full py-4 text-center text-slate-500 text-xs italic">
                No friends configured.
              </div>
            ) : (
              friends.map((friend) => (
                <div 
                  key={friend}
                  className="bg-white/5 rounded-xl p-2.5 border border-white/5 hover:border-white/10 transition-all flex items-center justify-between group"
                >
                  <span className="text-xs font-medium text-slate-200">{friend}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteFriend(friend)}
                    className="text-slate-500 hover:text-red-400"
                    title="Remove Friend"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Vendors Directory Manager Section */}
        <div className="glass-card rounded-2xl p-6 border border-white/5 space-y-6">
          <div className="flex justify-between items-center gap-3">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-primary" />
              <h4 className="font-headline font-semibold text-slate-100">Vendor Suggestions</h4>
            </div>

            {/* Add Vendor Form */}
            <form onSubmit={handleAddVendor} className="flex gap-1.5">
              <input
                type="text"
                value={newVendorName}
                onChange={(e) => setNewVendorName(e.target.value)}
                placeholder="Store/Vendor..."
                className="px-3 py-1.5 text-xs rounded-lg glass-input text-slate-50 focus:outline-none w-32"
              />
              <button
                type="submit"
                className="px-2.5 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all"
              >
                Add
              </button>
            </form>
          </div>

          {/* Vendors List Grid */}
          <div className="grid grid-cols-2 gap-3 max-h-56 overflow-y-auto pr-1">
            {vendors.length === 0 ? (
              <div className="col-span-full py-4 text-center text-slate-500 text-xs italic">
                No vendors configured.
              </div>
            ) : (
              vendors.map((vendor) => (
                <div 
                  key={vendor}
                  className="bg-white/5 rounded-xl p-2.5 border border-white/5 hover:border-white/10 transition-all flex items-center justify-between group"
                >
                  <span className="text-xs font-medium text-slate-200 truncate pr-2">{vendor}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteVendor(vendor)}
                    className="text-slate-500 hover:text-red-400 shrink-0"
                    title="Remove Vendor"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <hr className="border-white/5" />

      {/* Category Manager Section */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3">
            <FolderOpen className="h-6 w-6 text-primary" />
            <h4 className="font-headline font-semibold text-xl text-slate-50">Main Category Directory</h4>
          </div>
          
          {/* Add Parent Form */}
          <form onSubmit={handleAddParentCategory} className="flex gap-2 w-full md:w-auto">
            <input
              type="text"
              value={newParentName}
              onChange={(e) => setNewParentName(e.target.value)}
              placeholder="New Main Category..."
              className="px-4 py-2 text-xs rounded-xl glass-input text-slate-50 focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Main Category
            </button>
          </form>
        </div>

        {/* Category List Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((category) => (
            <div 
              key={category.parent} 
              className="glass-card rounded-2xl p-5 border border-white/5 hover:border-white/10 transition-all duration-300 flex flex-col h-full justify-between"
            >
              <div>
                <div className="flex justify-between items-start gap-4 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-primary"></span>
                    <h5 className="font-headline font-bold text-slate-100">{category.parent}</h5>
                  </div>
                  
                  {/* Delete Parent Button */}
                  <button
                    type="button"
                    onClick={() => handleDeleteParentCategory(category.parent)}
                    className="p-1 rounded-lg hover:bg-red-950/30 text-slate-500 hover:text-red-400 transition-colors"
                    title="Delete Main Category"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Sub-tags list */}
                <div className="flex flex-wrap gap-2 mb-6">
                  {category.subTags.length === 0 ? (
                    <span className="text-[10px] text-slate-500 italic py-1">No sub-tags added yet.</span>
                  ) : (
                    category.subTags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 border border-white/5 text-[10px] text-slate-300 group"
                      >
                        <Tag className="h-2.5 w-2.5 text-slate-500" />
                        <span>{tag}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteSubTag(category.parent, tag)}
                          className="text-slate-500 hover:text-red-400 ml-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Add subtag input */}
              <div className="flex gap-1.5 pt-3 border-t border-white/5">
                <input
                  type="text"
                  value={newSubTagInputs[category.parent] || ''}
                  onChange={(e) => handleSubTagInputChange(category.parent, e.target.value)}
                  placeholder="New sub-tag..."
                  className="flex-1 px-3 py-1.5 text-[10px] rounded-lg glass-input text-slate-50 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleAddSubTag(category.parent)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-50 text-[10px] font-semibold transition-colors"
                >
                  Add
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <hr className="border-white/5" />

      {/* Transaction Manager Section */}
      <section className="glass-card rounded-2xl p-6 border border-white/5 space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-primary" />
            <h4 className="font-headline font-semibold text-slate-100">Transaction Database Management</h4>
          </div>

          {/* Search Box */}
          <div className="w-full md:w-64">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search description, payer..."
              className="w-full px-3 py-1.5 text-xs rounded-lg glass-input text-slate-50 focus:outline-none"
            />
          </div>
        </div>

        {/* Transactions Table */}
        <div className="overflow-x-auto border border-white/5 rounded-xl bg-slate-900/20 max-h-96 overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-white/5 text-slate-500 uppercase tracking-wider font-semibold bg-white/[0.01]">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Payer</th>
                <th className="py-3 px-4">Recipient</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTxns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 italic">
                    No transactions found.
                  </td>
                </tr>
              ) : (
                filteredTxns.map((txn) => (
                  <tr key={txn.Transaction_ID} className="border-b border-white/5 hover:bg-white/[0.01] transition-colors">
                    <td className="py-3 px-4 text-slate-400 font-mono">{txn.Date}</td>
                    <td className="py-3 px-4 font-medium text-slate-200">
                      {txn.Global_Description}
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">{txn.Transaction_ID}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-300">{txn.Payer}</td>
                    <td className="py-3 px-4 text-slate-300">{txn.Paid_To}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-100 font-mono">
                      ₹{txn.Total_Amount.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleEditTxn(txn.Transaction_ID)}
                          className="p-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary transition-colors"
                          title="Edit Transaction"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTxn(txn.Transaction_ID)}
                          className="p-1.5 rounded-lg bg-red-950/20 hover:bg-red-950/40 text-red-400 transition-colors"
                          title="Delete Transaction"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
