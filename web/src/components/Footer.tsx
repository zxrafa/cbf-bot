import React from 'react';
import {
  ArrowUpRight,
  Instagram,
  Lock,
  Mail,
  MessageSquare,
  Tv,
  Video,
  Youtube,
} from 'lucide-react';
import { useWfcl } from '../context/WfclContext';
import { LOCALE_OPTIONS, useI18n } from '../i18n';
import type { PublicPage } from '../types/wfcl';
import { WfclLogo } from './WfclLogo';

interface FooterProps {
  onNavigate: (page: PublicPage) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { settings } = useWfcl();
  const { locale, setLocale, t } = useI18n();
  const year = new Date().getFullYear();

  const socialItems = [
    { key: 'instagram', label: 'Instagram', href: settings.links.instagram, icon: Instagram },
    { key: 'twitter', label: 'X / Twitter', href: settings.links.twitter, icon: ArrowUpRight },
    { key: 'youtube', label: 'YouTube', href: settings.links.youtube, icon: Youtube },
    { key: 'tiktok', label: 'TikTok', href: settings.links.tiktok, icon: Video },
    { key: 'twitch', label: 'Twitch', href: settings.links.twitch, icon: Tv },
  ].filter((item) => item.href.trim().length > 0);

  return (
    <footer className="mt-24 border-t border-[#F8FAFC]/[0.08] bg-[#070B14]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Peak-End Closing Block: Brand Identity + Official Discord Community */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-14 border-b border-[#F8FAFC]/[0.08]">
          <div className="lg:col-span-5 space-y-5">
            <div className="flex items-center gap-4">
              <WfclLogo logoUrl={settings.logoUrl} alt={settings.leagueShortName} height={40} />
              <div>
                <div className="font-display text-2xl font-extrabold tracking-wide text-[#F8FAFC] leading-none">
                  {settings.leagueShortName}
                </div>
                <div className="text-xs text-[#7A89A3] mt-1">{settings.leagueName}</div>
              </div>
            </div>
            <p className="text-sm text-[#B4C0D4] leading-relaxed max-w-md">
              {settings.institutionalText}
            </p>
            {settings.links.email && (
              <a
                href={`mailto:${settings.links.email}`}
                className="inline-flex items-center gap-2 text-sm text-[#FACC15] hover:text-[#F8FAFC] transition-colors"
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                <span>{settings.links.email}</span>
              </a>
            )}
          </div>

          <div className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-2xl wfcl-dusk-backdrop border border-[#F8FAFC]/10 p-7 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2 max-w-md relative z-10">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-[#FACC15]">
                  <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{settings.leagueShortName} Discord</span>
                </div>
                <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
                  {t.footer.discordTitle}
                </h2>
                <p className="text-sm text-[#B4C0D4] leading-relaxed">
                  {settings.links.discord ? t.footer.discordDesc : t.footer.discordUnconfigured}
                </p>
              </div>

              {settings.links.discord && (
                <a
                  href={settings.links.discord}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative z-10 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#F8FAFC] text-[#060A12] font-bold text-sm hover:bg-[#FEF08A] transition-colors whitespace-nowrap shrink-0 min-h-[46px]"
                >
                  <span>{t.footer.discordJoin}</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Navigation, Legal, Channels & Language */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 py-10 border-b border-[#F8FAFC]/[0.08]">
          <div>
            <h3 className="text-xs font-semibold tracking-wider text-[#7A89A3] mb-4">
              {t.footer.navigationTitle}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'home' })}
                  className="text-[#B4C0D4] hover:text-[#F8FAFC] transition-colors"
                >
                  {t.nav.home}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'news' })}
                  className="text-[#B4C0D4] hover:text-[#F8FAFC] transition-colors"
                >
                  {t.nav.news}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'stats' })}
                  className="text-[#B4C0D4] hover:text-[#F8FAFC] transition-colors"
                >
                  {t.nav.stats}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'clubs' })}
                  className="text-[#B4C0D4] hover:text-[#F8FAFC] transition-colors"
                >
                  {t.nav.clubs}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-[#7A89A3] mb-4">
              {t.footer.legalTitle}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'privacy' })}
                  className="text-[#B4C0D4] hover:text-[#F8FAFC] transition-colors"
                >
                  {t.footer.privacyPolicy}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'terms' })}
                  className="text-[#B4C0D4] hover:text-[#F8FAFC] transition-colors"
                >
                  {t.footer.termsOfUse}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-[#7A89A3] mb-4">
              {t.footer.socialTitle}
            </h3>
            {socialItems.length > 0 ? (
              <ul className="space-y-2.5 text-sm">
                {socialItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.key}>
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-[#B4C0D4] hover:text-[#F8FAFC] transition-colors"
                      >
                        <Icon className="w-3.5 h-3.5 text-[#FACC15]" aria-hidden="true" />
                        <span>{item.label}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-xs text-[#7A89A3] leading-relaxed">{t.footer.noSocialLinks}</p>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-[#7A89A3] mb-4">
              {t.nav.language}
            </h3>
            <div className="flex flex-col items-start gap-2">
              {LOCALE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLocale(opt.code)}
                  className={`text-sm transition-colors ${
                    locale === opt.code
                      ? 'text-[#F8FAFC] font-semibold'
                      : 'text-[#7A89A3] hover:text-[#F8FAFC]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Discreet Staff Access */}
        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#7A89A3]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p>
              © {year} {settings.leagueName} ({settings.leagueShortName}). {t.footer.rights}
            </p>
            <span aria-hidden="true">·</span>
            <span className="text-[#7A89A3]">feito por nxrafa</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'admin', tab: 'overview' })}
            className="inline-flex items-center gap-1.5 text-[#7A89A3] hover:text-[#F8FAFC] transition-colors"
          >
            <Lock className="w-3 h-3" aria-hidden="true" />
            <span>{t.footer.adminAccess}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
