import { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import type { ViewType, ConnectionStatus } from './components/Layout';
import { SettingsView } from './components/SettingsView';
import { LogExpenseView } from './components/LogExpenseView';
import { FriendLedgersView } from './components/FriendLedgersView';
import { AnalyticsView } from './components/AnalyticsView';
import type { Category } from './utils/configStore';
import { getSavedConnectionState, getCategories, loadConfig } from './utils/configStore';

function App() {
  const [currentView, setCurrentView] = useState<ViewType>('log-expense');
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [_categories, setCategories] = useState<Category[]>([]);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [showLaunchNote, setShowLaunchNote] = useState(true);

  const [storageMode, setStorageMode] = useState<'google-sheets' | 'local-only'>('local-only');

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setShowLaunchNote(false);
    }, 950);

    return () => window.clearTimeout(timeout);
  }, []);

  // Load initial connection state, categories, theme, and storageMode
  useEffect(() => {
    const connected = getSavedConnectionState();
    setConnectionStatus(connected ? 'connected' : 'disconnected');
    setCategories(getCategories());

    const config = loadConfig();
    if (config) {
      setStorageMode(config.storageMode);
    } else {
      setStorageMode('local-only');
    }

    const savedTheme = localStorage.getItem('ledgermod_theme') as 'dark' | 'light';
    const activeTheme = savedTheme || 'dark';
    setTheme(activeTheme);
    if (activeTheme === 'light') {
      document.body.classList.add('light');
    } else {
      document.body.classList.remove('light');
    }
  }, []);

  const handleToggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('ledgermod_theme', nextTheme);
    if (nextTheme === 'light') {
      document.body.classList.add('light');
    } else {
      document.body.classList.remove('light');
    }
  };

  const [editingTxnId, setEditingTxnId] = useState<string | null>(null);

  // Placeholder render function for the modular views
  const renderViewContent = () => {
    switch (currentView) {
      case 'log-expense':
        return <LogExpenseView editingTxnId={editingTxnId} setEditingTxnId={setEditingTxnId} />;

      case 'friend-ledgers':
        return <FriendLedgersView />;

      case 'analytics':
        return <AnalyticsView />;

      case 'settings':
        return (
          <SettingsView
            connectionStatus={connectionStatus}
            setConnectionStatus={setConnectionStatus}
            onCategoriesChange={setCategories}
            setEditingTxnId={setEditingTxnId}
            onViewChange={setCurrentView}
            storageMode={storageMode}
            setStorageMode={setStorageMode}
          />
        );
      
      default:
        return <div>View Module Placeholder</div>;
    }
  };

  return (
    <>
      <Layout 
        currentView={currentView} 
        onViewChange={setCurrentView}
        connectionStatus={connectionStatus}
        theme={theme}
        toggleTheme={handleToggleTheme}
        storageMode={storageMode}
      >
        <div key={currentView} className="animate-fade-in">
          {renderViewContent()}
        </div>
      </Layout>

      {showLaunchNote && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-obsidian-950 launch-note-overlay">
          <div className="flex flex-col items-center gap-5 launch-note-mark">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-tr from-primary to-primary-light flex items-center justify-center shadow-md glow-primary">
              <span className="font-headline font-black text-white text-3xl">L</span>
            </div>
            <p className="font-headline text-2xl font-bold tracking-wide text-slate-50">your's 13</p>
          </div>
        </div>
      )}
    </>
  );
}

export default App;
