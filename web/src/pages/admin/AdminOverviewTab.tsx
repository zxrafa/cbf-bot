import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Newspaper,
  Palette,
  Shield,
  Upload,
  Users,
} from 'lucide-react';
import { useWfcl } from '../../context/WfclContext';
import { validateBackupPayload } from '../../db/database';
import { useI18n } from '../../i18n';
import type { AdminTab } from '../../types/wfcl';
import { computeLeagueStats } from '../../utils/statsEngine';

interface AdminOverviewTabProps {
  onSelectTab: (tab: AdminTab) => void;
}

export function AdminOverviewTab({ onSelectTab }: AdminOverviewTabProps) {
  const { clubs, players, news, admins, currentAdmin, hasPermission, exportBackup, importBackup } =
    useWfcl();
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupMessage, setBackupMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const leagueStats = useMemo(() => computeLeagueStats(clubs, players), [clubs, players]);

  const handleExport = async () => {
    setBackupMessage(null);
    try {
      const payload = await exportBackup();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `wfcl-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      setBackupMessage({ type: 'error', text: t.admin.overview.importError });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupMessage(null);

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const validated = validateBackupPayload(parsed);
      await importBackup(validated);
      setBackupMessage({ type: 'success', text: t.admin.overview.importSuccess });
    } catch {
      setBackupMessage({ type: 'error', text: t.admin.overview.importError });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
          {t.admin.overview.title}
        </h2>
        <p className="text-sm text-[#B4C0D4]">{t.admin.overview.subtitle}</p>
      </header>

      {currentAdmin?.mustChangePassword && (
        <div
          role="status"
          className="rounded-2xl bg-amber-500/10 border border-amber-400/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#FACC15] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <div className="text-sm font-bold text-[#F8FAFC]">
                {t.admin.defaultPasswordWarningTitle}
              </div>
              <p className="text-xs text-[#B4C0D4] leading-relaxed">
                {t.admin.defaultPasswordWarningDesc}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab('admins')}
            className="px-4 py-2 rounded-full bg-[#FACC15] text-[#060A12] font-bold text-xs whitespace-nowrap shrink-0 hover:bg-[#FFB98E] transition-colors min-h-[40px]"
          >
            {t.admin.goChangePassword}
          </button>
        </div>
      )}

      {/* Real Database Counts */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: t.stats.totalClubs, value: leagueStats.totalClubs, accent: 'text-[#F8FAFC]' },
          { label: t.stats.totalPlayers, value: leagueStats.totalPlayers, accent: 'text-[#F8FAFC]' },
          { label: t.nav.news, value: news.length, accent: 'text-[#FACC15]' },
          { label: t.stats.totalGoals, value: leagueStats.totalGoals, accent: 'text-[var(--wfcl-accent)]' },
          { label: t.admin.tabs.admins, value: admins.length, accent: 'text-[#F8FAFC]' },
        ].map((metric) => (
          <div key={metric.label} className="wfcl-surface rounded-2xl p-5 space-y-1.5">
            <div className="text-xs text-[#7A89A3]">{metric.label}</div>
            <div className={`font-mono-tabular text-3xl font-extrabold ${metric.accent}`}>
              {metric.value}
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7A89A3]">
          {t.admin.overview.quickActions}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {hasPermission('manageClubs') && (
            <button
              type="button"
              onClick={() => onSelectTab('clubs')}
              className="wfcl-surface wfcl-card-interactive rounded-2xl p-5 text-left space-y-2.5"
            >
              <Shield className="w-5 h-5 text-[#FACC15]" aria-hidden="true" />
              <div className="font-semibold text-sm text-[#F8FAFC]">{t.admin.tabs.clubs}</div>
            </button>
          )}
          {hasPermission('managePlayers') && (
            <button
              type="button"
              onClick={() => onSelectTab('players')}
              className="wfcl-surface wfcl-card-interactive rounded-2xl p-5 text-left space-y-2.5"
            >
              <Users className="w-5 h-5 text-[var(--wfcl-accent)]" aria-hidden="true" />
              <div className="font-semibold text-sm text-[#F8FAFC]">{t.admin.tabs.players}</div>
            </button>
          )}
          {hasPermission('manageNews') && (
            <button
              type="button"
              onClick={() => onSelectTab('news')}
              className="wfcl-surface wfcl-card-interactive rounded-2xl p-5 text-left space-y-2.5"
            >
              <Newspaper className="w-5 h-5 text-[#FACC15]" aria-hidden="true" />
              <div className="font-semibold text-sm text-[#F8FAFC]">{t.admin.tabs.news}</div>
            </button>
          )}
          {hasPermission('manageTheme') && (
            <button
              type="button"
              onClick={() => onSelectTab('theme')}
              className="wfcl-surface wfcl-card-interactive rounded-2xl p-5 text-left space-y-2.5"
            >
              <Palette className="w-5 h-5 text-[var(--wfcl-accent)]" aria-hidden="true" />
              <div className="font-semibold text-sm text-[#F8FAFC]">{t.admin.tabs.theme}</div>
            </button>
          )}
        </div>
      </div>

      {/* Database Backup & Restore */}
      <div className="wfcl-surface rounded-2xl p-6 space-y-4">
        <div className="space-y-1">
          <h3 className="font-display text-xl font-bold text-[#F8FAFC]">
            {t.admin.overview.backupTitle}
          </h3>
          <p className="text-sm text-[#B4C0D4] max-w-2xl">{t.admin.overview.backupDesc}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#111B2E] border border-[#F8FAFC]/15 text-sm font-semibold text-[#F8FAFC] hover:border-[#FACC15]/60 transition-colors min-h-[44px]"
          >
            <Download className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
            <span>{t.admin.overview.exportBackup}</span>
          </button>

          {currentAdmin?.role === 'super_admin' && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="sr-only"
                aria-label={t.admin.overview.importBackup}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#111B2E] border border-[#F8FAFC]/15 text-sm font-semibold text-[#F8FAFC] hover:border-[var(--wfcl-accent)]/60 transition-colors min-h-[44px]"
              >
                <Upload className="w-4 h-4 text-[var(--wfcl-accent)]" aria-hidden="true" />
                <span>{t.admin.overview.importBackup}</span>
              </button>
            </>
          )}
        </div>

        {backupMessage && (
          <p
            role="status"
            className={`text-sm font-medium ${
              backupMessage.type === 'success' ? 'text-[#FACC15]' : 'text-rose-400'
            }`}
          >
            {backupMessage.text}
          </p>
        )}
      </div>
    </div>
  );
}
