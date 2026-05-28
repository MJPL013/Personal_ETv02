import React from 'react';
import { 
  FileText, 
  Users, 
  BarChart2, 
  Settings as SettingsIcon,
  Wifi,
  WifiOff,
  Loader2,
  Sun,
  Moon,
  Database
} from 'lucide-react';

export type ViewType = 'log-expense' | 'friend-ledgers' | 'analytics' | 'settings';
export type ConnectionStatus = 'connected' | 'disconnected' | 'validating';

interface NavigationItem {
  id: ViewType;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface LayoutProps {
  currentView: ViewType;
  onViewChange: (view: ViewType) => void;
  connectionStatus: ConnectionStatus;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  children: React.ReactNode;
  storageMode: 'google-sheets' | 'local-only';
}

const NAVIGATION_ITEMS: NavigationItem[] = [
  { id: 'log-expense', name: 'Log Expense', icon: FileText },
  { id: 'friend-ledgers', name: 'Friend Ledgers', icon: Users },
  { id: 'analytics', name: 'Analytics', icon: BarChart2 },
  { id: 'settings', name: 'Settings', icon: SettingsIcon },
];

export const Layout: React.FC<LayoutProps> = ({ currentView, onViewChange, connectionStatus, theme, toggleTheme, children, storageMode }) => {
  return (
    <div className="min-h-screen bg-obsidian-950 text-slate-50 flex flex-col md:flex-row font-body relative overflow-hidden">
      {/* Background ambient light effects */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/10 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-tertiary/5 blur-[120px] pointer-events-none"></div>

      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex flex-col w-64 glass-nav border-r border-white/5 p-6 h-screen sticky top-0 z-20">
        {/* Logo Section */}
        <div className="flex items-center gap-3 mb-10">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-primary to-primary-light flex items-center justify-center shadow-md glow-primary">
            <span className="font-headline font-black text-white text-xl">L</span>
          </div>
          <div>
            <h1 className="font-headline font-bold text-xl tracking-tight text-slate-50">LedgerMod</h1>
            <span className="text-[10px] text-slate-400 tracking-widest uppercase font-semibold">Sheets DB</span>
          </div>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="flex-1 space-y-2">
          {NAVIGATION_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onViewChange(item.id)}
                className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-xl text-left transition-all duration-300 ${
                  isActive
                    ? 'bg-primary/10 border border-primary/20 text-slate-50 font-semibold glow-primary'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
                }`}
              >
                <Icon className={`h-5 w-5 transition-transform duration-300 ${isActive ? 'text-primary' : 'text-slate-400'}`} />
                <span className="text-sm tracking-wide">{item.name}</span>
              </button>
            );
          })}
        </nav>

        {/* Theme Toggle Button (Sidebar Desktop) */}
        <div className="mt-auto mb-4 pt-4 border-t border-white/5">
          <button
            onClick={toggleTheme}
            className="w-full flex items-center gap-4 px-4 py-2.5 rounded-xl text-left text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent transition-all duration-300"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-5 w-5 text-amber-400" />
                <span className="text-sm tracking-wide">Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="h-5 w-5 text-indigo-400" />
                <span className="text-sm tracking-wide">Dark Mode</span>
              </>
            )}
          </button>
        </div>

        {/* Footer / Info section in Sidebar */}
        <div className="pt-4 border-t border-white/5 text-[11px] text-slate-500">
          <p>© 2026 LedgerMod v0.2</p>
          <p className="mt-1">Sage Green Minimalism</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Sticky Top Header Bar */}
        <header className="sticky top-0 z-10 glass-panel border-b border-white/5 px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 md:hidden">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-primary to-primary-light flex items-center justify-center">
              <span className="font-headline font-black text-white text-sm">L</span>
            </div>
            <h1 className="font-headline font-bold text-base min-[360px]:text-lg tracking-tight text-slate-50">LedgerMod</h1>
          </div>

          <div className="hidden md:block">
            {/* Contextual Title */}
            <h2 className="text-xs uppercase tracking-widest text-slate-400 font-semibold">
              {NAVIGATION_ITEMS.find((item) => item.id === currentView)?.name}
            </h2>
          </div>

          {/* Connection Status Badge */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Theme Toggle Button (Header) */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-slate-800/40 border border-white/5 hover:bg-slate-800/80 text-slate-400 hover:text-slate-200 transition-colors"
              aria-label="Toggle Theme"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-500" />
              )}
            </button>

            {storageMode === 'local-only' ? (
              <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-full bg-emerald-950/40 border border-emerald-900/30 text-emerald-400 text-xs font-semibold select-none shadow-sm animate-fade-in">
                <Database className="h-3.5 w-3.5 inline md:hidden lg:inline" />
                <span className="hidden min-[360px]:inline">Local Database</span>
                <span className="min-[360px]:hidden">Local</span>
              </div>
            ) : (
              <>
                {connectionStatus === 'connected' && (
                  <div className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-full bg-emerald-950/40 border border-emerald-900/30 text-emerald-400 text-xs font-semibold select-none shadow-sm animate-fade-in">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    <Wifi className="h-3.5 w-3.5 inline md:hidden lg:inline" />
                    <span className="hidden min-[360px]:inline">Connected</span>
                  </div>
                )}
                
                {connectionStatus === 'validating' && (
                  <div className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-full bg-amber-950/40 border border-amber-900/30 text-amber-400 text-xs font-semibold select-none shadow-sm animate-pulse-slow">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span className="hidden min-[360px]:inline">Validating...</span>
                  </div>
                )}
                
                {connectionStatus === 'disconnected' && (
                  <div className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-full bg-red-950/40 border border-red-900/30 text-red-400 text-xs font-semibold select-none shadow-sm" aria-label="Disconnected">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                    </span>
                    <WifiOff className="h-3.5 w-3.5 inline md:hidden lg:inline" />
                  </div>
                )}
              </>
            )}
          </div>
        </header>

        {/* View Content Port */}
        <main className="flex-1 px-5 py-6 md:p-8 max-w-7xl w-full mx-auto pb-28 md:pb-8">
          <div className="transition-all duration-300">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-20 bg-obsidian-950 border-t border-white/10 py-2 px-3 flex justify-around items-center shadow-[0_-12px_30px_rgba(0,0,0,0.65)]">
        {NAVIGATION_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className="flex flex-col items-center justify-center py-1 px-2 rounded-lg relative text-slate-400 hover:text-slate-200 transition-colors min-w-[58px]"
            >
              <Icon className={`h-5.5 w-5.5 transition-transform duration-300 ${isActive ? 'text-primary scale-110' : 'text-slate-400'}`} />
              <span className={`text-[10px] mt-1 tracking-wide transition-all ${isActive ? 'text-slate-50 font-medium' : 'text-slate-500'}`}>
                {item.name.split(' ')[0]} {/* Shorten name for mobile (e.g., Log, Friend, Analytics, Settings) */}
              </span>
              {isActive && (
                <div className="absolute top-0 w-8 h-0.5 bg-primary rounded-full"></div>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
