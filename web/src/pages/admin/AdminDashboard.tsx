import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  LayoutDashboard,
  Link2,
  LogOut,
  Newspaper,
  Palette,
  Shield,
  UserCog,
  Users,
} from 'lucide-react';
import { useWfcl } from '../../context/WfclContext';
import { useI18n } from '../../i18n';
import type { AdminPermissions, AdminTab, PublicPage } from '../../types/wfcl';
import { AdminClubsTab } from './AdminClubsTab';
import { AdminLinksTab } from './AdminLinksTab';
import { AdminLoginPage } from './AdminLoginPage';
import { AdminNewsTab } from './AdminNewsTab';
import { AdminOverviewTab } from './AdminOverviewTab';
import { AdminPlayersTab } from './AdminPlayersTab';
import { AdminQuickStatsTab } from './AdminQuickStatsTab';
import { AdminThemeTab } from './AdminThemeTab';
import { AdminUsersTab } from './AdminUsersTab';

interface AdminDashboardProps {
  initialTab?: AdminTab;
  onNavigate: (page: PublicPage) => void;
}

export function AdminDashboard({ initialTab = 'overview', onNavigate }: AdminDashboardProps) {
  const { currentAdmin, logout, hasPermission } = useWfcl();
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  if (!currentAdmin) {
    return <AdminLoginPage onNavigate={onNavigate} />;
  }

  const navTabs: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    requiredPerm?: keyof AdminPermissions;
  }> = [
    { id: 'overview', label: t.admin.tabs.overview, icon: LayoutDashboard },
    { id: 'theme', label: t.admin.tabs.theme, icon: Palette, requiredPerm: 'manageTheme' },
    { id: 'news', label: t.admin.tabs.news, icon: Newspaper, requiredPerm: 'manageNews' },
    { id: 'clubs', label: t.admin.tabs.clubs, icon: Shield, requiredPerm: 'manageClubs' },
    { id: 'players', label: t.admin.tabs.players, icon: Users, requiredPerm: 'managePlayers' },
    { id: 'stats', label: t.admin.tabs.stats, icon: BarChart3, requiredPerm: 'manageStats' },
    { id: 'links', label: t.admin.tabs.links, icon: Link2, requiredPerm: 'manageLinks' },
    { id: 'admins', label: t.admin.tabs.admins, icon: UserCog },
  ];

  const selectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    onNavigate({ name: 'admin', tab });
  };

  const canViewActiveTab = (): boolean => {
    const found = navTabs.find((item) => item.id === activeTab);
    if (!found || !found.requiredPerm) return true;
    return hasPermission(found.requiredPerm);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 wfcl-surface rounded-2xl p-4 space-y-5 lg:sticky lg:top-24">
          <div className="pb-4 border-b border-[#F8FAFC]/[0.08] space-y-1">
            <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#FACC15]">
              {currentAdmin.role === 'super_admin' ? 'Super Admin' : 'Admin'}
            </div>
            <div className="font-display text-xl font-bold text-[#F8FAFC] truncate">
              {currentAdmin.displayName}
            </div>
            <div className="text-xs text-[#7A89A3] font-mono-tabular">@{currentAdmin.username}</div>
          </div>

          <nav aria-label="Admin" className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {navTabs.map((item) => {
              const Icon = item.icon;
              const allowed = !item.requiredPerm || hasPermission(item.requiredPerm);
              if (!allowed) return null;
              const active = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap min-h-[42px] ${
                    active
                      ? 'bg-[#F8FAFC] text-[#060A12] font-bold'
                      : 'text-[#B4C0D4] hover:bg-[#111B2E] hover:text-[#F8FAFC]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-[#F8FAFC]/[0.08] flex flex-row lg:flex-col gap-2">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'home' })}
              className="flex-1 lg:flex-none inline-flex items-center justify-center lg:justify-start gap-2 px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-xs font-semibold text-[#F8FAFC] hover:border-[#F8FAFC]/25 min-h-[42px] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{t.admin.backToPortal}</span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="flex-1 lg:flex-none inline-flex items-center justify-center lg:justify-start gap-2 px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-xs font-semibold text-rose-400 hover:border-rose-400/50 min-h-[42px] transition-colors"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{t.admin.signOut}</span>
            </button>
          </div>
        </aside>

        {/* Main Panel Viewport */}
        <section className="lg:col-span-9 min-w-0">
          {!canViewActiveTab() ? (
            <div className="wfcl-surface rounded-2xl p-10 text-center text-sm text-[#B4C0D4]">
              {t.admin.noPermission}
            </div>
          ) : (
            <>
              {activeTab === 'overview' && <AdminOverviewTab onSelectTab={selectTab} />}
              {activeTab === 'theme' && <AdminThemeTab />}
              {activeTab === 'news' && <AdminNewsTab />}
              {activeTab === 'clubs' && <AdminClubsTab />}
              {activeTab === 'players' && <AdminPlayersTab />}
              {activeTab === 'stats' && <AdminQuickStatsTab />}
              {activeTab === 'links' && <AdminLinksTab />}
              {activeTab === 'admins' && <AdminUsersTab />}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
