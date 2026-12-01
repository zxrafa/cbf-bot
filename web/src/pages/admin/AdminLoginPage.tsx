import React, { useState } from 'react';
import { ArrowLeft, Lock, LogIn, ShieldCheck } from 'lucide-react';
import { WfclLogo } from '../../components/WfclLogo';
import { useWfcl } from '../../context/WfclContext';
import { useI18n } from '../../i18n';
import { ApiError } from '../../services/wfclApi';
import type { PublicPage } from '../../types/wfcl';

interface AdminLoginPageProps {
  onNavigate: (page: PublicPage) => void;
}

export function AdminLoginPage({ onNavigate }: AdminLoginPageProps) {
  const { settings, needsAdminSetup, login, setupFirstAdmin, refreshAll } = useWfcl();
  const { t } = useI18n();

  const [username, setUsername] = useState(needsAdminSetup ? 'admin' : '');
  const [displayName, setDisplayName] = useState('Diretoria CBF');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password) {
      setError(t.admin.invalidCredentials);
      return;
    }

    setSubmitting(true);
    try {
      const ok = await login(username, password);
      if (!ok) {
        setError(t.admin.invalidCredentials);
      }
    } catch {
      setError(t.admin.invalidCredentials);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanUser = username.trim();
    if (cleanUser.length < 3) {
      setError(t.admin.setupUsernameTooShort);
      return;
    }
    if (password.length < 6) {
      setError(t.admin.setupPasswordTooShort);
      return;
    }
    if (password !== confirmPassword) {
      setError(t.admin.setupPasswordMismatch);
      return;
    }

    setSubmitting(true);
    try {
      await setupFirstAdmin({
        username: cleanUser,
        displayName: displayName.trim() || 'Diretoria CBF',
        password,
      });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'SETUP_LOCKED') {
        setError(t.admin.setupLocked);
        await refreshAll();
      } else if (err instanceof ApiError && err.code === 'USERNAME_TOO_SHORT') {
        setError(t.admin.setupUsernameTooShort);
      } else if (err instanceof ApiError && err.code === 'PASSWORD_TOO_SHORT') {
        setError(t.admin.setupPasswordTooShort);
      } else {
        setError(t.admin.invalidCredentials);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-120px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <button
          type="button"
          onClick={() => onNavigate({ name: 'home' })}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#B4C0D4] hover:text-[#F8FAFC] transition-colors min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.admin.backToPortal}</span>
        </button>

        <div className="wfcl-surface rounded-2xl overflow-hidden shadow-2xl">
          <div className="h-[2px] wfcl-sunset-gradient w-full" aria-hidden="true" />
          <div className="p-7 sm:p-9 space-y-6">
            <div className="flex flex-col items-center text-center space-y-4">
              <WfclLogo logoUrl={settings.logoUrl} alt={settings.leagueShortName} height={54} />
              <div className="space-y-1">
                <h1 className="font-display text-3xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
                  {needsAdminSetup ? t.admin.setupTitle : t.admin.loginTitle}
                </h1>
                <p className="text-sm text-[#B4C0D4]">
                  {needsAdminSetup ? t.admin.setupSubtitle : t.admin.loginSubtitle}
                </p>
              </div>
            </div>

            {needsAdminSetup ? (
              <form onSubmit={handleSetupSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="setup-username"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#B4C0D4]"
                  >
                    {t.admin.username}
                  </label>
                  <input
                    id="setup-username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    minLength={3}
                    className="w-full px-4 py-3 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/12 text-sm text-[#F8FAFC] placeholder:text-[#7A89A3] focus:border-[#FACC15] min-h-[44px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="setup-display-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#B4C0D4]"
                  >
                    {t.admin.setupDisplayName}
                  </label>
                  <input
                    id="setup-display-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                    className="w-full px-4 py-3 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/12 text-sm text-[#F8FAFC] placeholder:text-[#7A89A3] focus:border-[#FACC15] min-h-[44px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="setup-password"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#B4C0D4]"
                  >
                    {t.admin.password}
                  </label>
                  <input
                    id="setup-password"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    className="w-full px-4 py-3 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/12 text-sm text-[#F8FAFC] placeholder:text-[#7A89A3] focus:border-[#FACC15] min-h-[44px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="setup-confirm-password"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#B4C0D4]"
                  >
                    {t.admin.setupConfirmPassword}
                  </label>
                  <input
                    id="setup-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={6}
                    className="w-full px-4 py-3 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/12 text-sm text-[#F8FAFC] placeholder:text-[#7A89A3] focus:border-[#FACC15] min-h-[44px]"
                  />
                </div>

                <p className="text-xs text-[#9C91AB] leading-relaxed">{t.admin.setupHint}</p>

                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/35 text-xs font-medium text-rose-200 flex items-center gap-2"
                  >
                    <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#F8FAFC] text-[#060A12] font-bold text-sm hover:bg-[#FEF08A] transition-colors disabled:opacity-50 min-h-[46px]"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>{t.admin.setupCreateAccount}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-username"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#B4C0D4]"
                  >
                    {t.admin.username}
                  </label>
                  <input
                    id="admin-username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="w-full px-4 py-3 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/12 text-sm text-[#F8FAFC] placeholder:text-[#7A89A3] focus:border-[#FACC15] min-h-[44px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#B4C0D4]"
                  >
                    {t.admin.password}
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full px-4 py-3 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/12 text-sm text-[#F8FAFC] placeholder:text-[#7A89A3] focus:border-[#FACC15] min-h-[44px]"
                  />
                </div>

                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/35 text-xs font-medium text-rose-200 flex items-center gap-2"
                  >
                    <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#F8FAFC] text-[#060A12] font-bold text-sm hover:bg-[#FEF08A] transition-colors disabled:opacity-50 min-h-[46px]"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>{t.admin.signIn}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
