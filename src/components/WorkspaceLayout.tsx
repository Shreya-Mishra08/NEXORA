import React, { useState } from 'react';
import {
  Award,
  Briefcase,
  Code2,
  Cpu,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandOrbitalIcon } from './BrandMark';

export type WorkspaceTab =
  | 'dashboard'
  | 'internships'
  | 'skills'
  | 'certificates'
  | 'ai-coach'
  | 'profile';

interface WorkspaceLayoutProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'internships', label: 'Internships', icon: Briefcase },
  { id: 'skills', label: 'Skills', icon: Code2 },
  { id: 'certificates', label: 'Certificates & Courses', icon: Award },
  { id: 'ai-coach', label: 'AI Career Coach', icon: Cpu },
  { id: 'profile', label: 'Profile & Settings', icon: Settings },
];

export function WorkspaceLayout({ activeTab, onSelectTab, children }: WorkspaceLayoutProps) {
  const { profile, theme, toggleTheme, logout, addToast } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);

  const currentItem = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];

  const handleSignOut = async () => {
    await logout();
    addToast('info', 'Signed out', 'Your session has been closed.');
  };

  const initials = (profile?.full_name || 'S')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const renderSidebarContent = (isCompact: boolean) => (
    <div className="flex flex-col h-full justify-between p-3.5">
      <div className="space-y-5">
        <div className="flex items-center justify-between px-1.5 pt-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandOrbitalIcon className="w-6 h-6 shrink-0" />
            {!isCompact && (
              <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                NEXORA
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-emerald-500 dark:hover:text-emerald-300 transition-colors cursor-pointer"
            aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
            title={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCompact ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        <nav className="space-y-1" aria-label="Workspace Navigation">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={isCompact ? item.label : undefined}
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileOpen(false);
                }}
                className={`w-full flex items-center ${
                  isCompact ? 'justify-center px-2' : 'gap-3 px-3'
                } py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 border border-emerald-500/25 shadow-[0_0_16px_rgba(16,185,129,0.12)]'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-emerald-500/8 hover:text-slate-900 dark:hover:text-white border border-transparent'
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                {!isCompact && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-slate-200 dark:border-emerald-500/15 space-y-3">
        <div className={`flex items-center ${isCompact ? 'justify-center' : 'gap-3 px-1.5'}`}>
          {profile?.avatar_url && !avatarBroken ? (
            <img
              src={profile.avatar_url}
              alt={profile.full_name}
              referrerPolicy="no-referrer"
              onError={() => setAvatarBroken(true)}
              className="w-9 h-9 rounded-full object-cover border border-emerald-500/30 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 text-slate-950 text-xs font-bold flex items-center justify-center shrink-0">
              {initials}
            </div>
          )}
          {!isCompact && (
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {profile?.full_name}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {profile?.career_goal}
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          title={isCompact ? 'Sign Out' : undefined}
          className={`w-full flex items-center ${
            isCompact ? 'justify-center px-2' : 'gap-2.5 px-3'
          } py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!isCompact && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#05080A] text-slate-900 dark:text-slate-100 flex">
      {/* Collapsible Desktop Glass Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-slate-200 dark:border-emerald-500/15 bg-white/90 dark:bg-[#080E11]/90 backdrop-blur-md sticky top-0 h-screen transition-[width] duration-200 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {renderSidebarContent(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white dark:bg-[#080E11] border-r border-slate-200 dark:border-emerald-500/20 h-full">
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200 dark:border-emerald-500/15 bg-white/85 dark:bg-[#05080A]/85 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-emerald-500/20 text-slate-600 dark:text-slate-300"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 dark:text-slate-400 hidden sm:inline font-medium">
                NEXORA
              </span>
              <span className="text-slate-400 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 dark:text-white truncate">
                {currentItem.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light and dark theme"
              className="p-2 rounded-xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] text-slate-600 dark:text-slate-300 hover:text-emerald-500 dark:hover:text-emerald-300 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('ai-coach')}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_16px_rgba(16,185,129,0.28)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              AI Career Coach
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
