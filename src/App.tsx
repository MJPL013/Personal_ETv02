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

  const [storageMode, setStorageMode] = useState<'google-sheets' | 'local-only'>('local-only');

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
  );
}

export default App;
