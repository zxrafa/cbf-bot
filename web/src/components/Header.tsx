import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Globe, Lock, Menu, X } from 'lucide-react';
import { useWfcl } from '../context/WfclContext';
import { LOCALE_OPTIONS, useI18n } from '../i18n';
import type { PublicPage } from '../types/wfcl';
import { WfclLogo } from './WfclLogo';

interface HeaderProps {
  currentPage: PublicPage;
  onNavigate: (page: PublicPage) => void;
}

export function Header({ currentPage, onNavigate }: HeaderProps) {
  const { settings, currentAdmin } = useWfcl();
  const { locale, setLocale, t } = useI18n();
  const [scrolled, setScrolled] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement | null>(null);

  const currentLocaleObj =
    LOCALE_OPTIONS.find((opt) => opt.code === locale) ?? LOCALE_OPTIONS[0];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLangOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  const navItems: Array<{ id: PublicPage['name']; label: string; target: PublicPage }> = [
    { id: 'home', label: t.nav.home, target: { name: 'home' } },
    { id: 'news', label: t.nav.news, target: { name: 'news' } },
    { id: 'stats', label: t.nav.stats, target: { name: 'stats' } },
    { id: 'clubs', label: t.nav.clubs, target: { name: 'clubs' } },
  ];

  const isNavActive = (id: PublicPage['name']): boolean => {
    if (id === 'clubs') {
      return currentPage.name === 'clubs' || currentPage.name === 'club';
    }
    if (id === 'stats') {
      return currentPage.name === 'stats' || currentPage.name === 'player';
    }
    return currentPage.name === id;
  };

  const handleNavClick = (page: PublicPage) => {
    setMobileMenuOpen(false);
    setLangOpen(false);
    onNavigate(page);
  };

  const isHeroTransparent = currentPage.name === 'home' && !scrolled;

  return (
    <>
      <header
        className={`sticky top-0 z-40 h-16 transition-colors duration-300 ${
          isHeroTransparent
            ? 'bg-transparent border-b border-transparent'
            : 'bg-[#060A12]/82 backdrop-blur-xl border-b border-[#F8FAFC]/[0.08]'
        }`}
      >
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Authentic Cropped Logo + Wordmark */}
          <button
            type="button"
            onClick={() => handleNavClick({ name: 'home' })}
            className="flex items-center gap-3 whitespace-nowrap shrink-0 text-left group"
          >
            <WfclLogo
              logoUrl={settings.logoUrl}
              alt={settings.leagueShortName}
              height={28}
              className="transition-transform duration-200 group-hover:scale-105"
            />
            <span className="font-display text-2xl font-extrabold tracking-wide text-[#F8FAFC]">
              {settings.leagueShortName}
            </span>
          </button>

          {/* Zone 2: Clean Minimal Typographic Nav */}
          <nav aria-label="Principal" className="hidden lg:flex items-center gap-8">
            {navItems.map((item) => {
              const active = isNavActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.target)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-2 text-sm font-medium tracking-wide whitespace-nowrap shrink-0 transition-colors duration-200 ${
                    active ? 'text-[#F8FAFC]' : 'text-[#B4C0D4] hover:text-[#F8FAFC]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="wfcl-nav-underline"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-1 h-[2px] rounded-full wfcl-sunset-gradient"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Refined Language Dropdown (+ Discreet Staff Indicator ONLY when already logged in) */}
          <div className="flex items-center gap-2.5 shrink-0">
            {currentAdmin && (
              <button
                type="button"
                onClick={() => handleNavClick({ name: 'admin', tab: 'overview' })}
                aria-label={t.nav.adminActive}
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors min-h-[36px] whitespace-nowrap ${
                  currentPage.name === 'admin'
                    ? 'bg-[#F8FAFC] text-[#060A12] border-transparent'
                    : 'bg-[#F8FAFC]/[0.06] text-[#F8FAFC] border-[#F8FAFC]/15 hover:bg-[#F8FAFC]/12'
                }`}
              >
                <Lock className="w-3 h-3" aria-hidden="true" />
                <span>{t.nav.adminActive}</span>
              </button>
            )}

            <div ref={langMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setLangOpen((prev) => !prev)}
                aria-expanded={langOpen}
                aria-haspopup="menu"
                aria-label={`${t.nav.language}: ${currentLocaleObj.label}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#F8FAFC]/[0.06] hover:bg-[#F8FAFC]/[0.11] border border-[#F8FAFC]/[0.11] text-xs font-semibold text-[#F8FAFC] transition-colors min-h-[38px] whitespace-nowrap"
              >
                <Globe className="w-3.5 h-3.5 text-[#FACC15]" aria-hidden="true" />
                <span>{currentLocaleObj.shortLabel}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#B4C0D4] transition-transform duration-200 ${
                    langOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {langOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute right-0 mt-2 w-48 rounded-xl bg-[#111B2E]/95 backdrop-blur-xl border border-[#F8FAFC]/12 shadow-2xl p-1.5 z-50"
                  >
                    {LOCALE_OPTIONS.map((opt) => {
                      const selected = locale === opt.code;
                      return (
                        <button
                          key={opt.code}
                          type="button"
                          role="menuitemradio"
                          aria-checked={selected}
                          onClick={() => {
                            setLocale(opt.code);
                            setLangOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-left text-xs transition-colors min-h-[40px] ${
                            selected
                              ? 'bg-[#F8FAFC]/10 text-[#F8FAFC] font-semibold'
                              : 'text-[#B4C0D4] hover:bg-[#F8FAFC]/[0.05] hover:text-[#F8FAFC]'
                          }`}
                        >
                          <div>
                            <div className="text-[13px] leading-tight">{opt.label}</div>
                            <div className="text-[11px] text-[#7A89A3]">{opt.region}</div>
                          </div>
                          {selected && (
                            <Check className="w-3.5 h-3.5 text-[#FACC15] shrink-0" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={t.nav.menu}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#F8FAFC]/[0.06] border border-[#F8FAFC]/[0.12] text-[#F8FAFC]"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 lg:hidden bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t.nav.menu}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="ml-auto w-[min(320px,86vw)] h-full bg-[#0B1220] border-l border-[#F8FAFC]/10 p-6 flex flex-col justify-between"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-8">
                <div className="flex items-center justify-between pb-4 border-b border-[#F8FAFC]/[0.08]">
                  <div className="flex items-center gap-2.5">
                    <WfclLogo logoUrl={settings.logoUrl} alt={settings.leagueShortName} height={26} />
                    <span className="font-display text-xl font-extrabold text-[#F8FAFC]">
                      {settings.leagueShortName}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label={t.common.close}
                    className="w-10 h-10 flex items-center justify-center rounded-full text-[#B4C0D4] hover:text-[#F8FAFC] hover:bg-white/5"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>

                <nav className="flex flex-col gap-1.5">
                  {navItems.map((item) => {
                    const active = isNavActive(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavClick(item.target)}
                        aria-current={active ? 'page' : undefined}
                        className={`w-full text-left px-4 py-3.5 rounded-xl text-base font-semibold transition-colors min-h-[48px] ${
                          active
                            ? 'bg-[#F8FAFC]/10 text-[#F8FAFC]'
                            : 'text-[#B4C0D4] hover:bg-[#F8FAFC]/[0.04] hover:text-[#F8FAFC]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="pt-5 border-t border-[#F8FAFC]/[0.08] flex items-center justify-between text-xs text-[#7A89A3]">
                <button
                  type="button"
                  onClick={() => handleNavClick({ name: 'privacy' })}
                  className="hover:text-[#F8FAFC] py-2"
                >
                  {t.footer.privacyPolicy}
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick({ name: 'terms' })}
                  className="hover:text-[#F8FAFC] py-2"
                >
                  {t.footer.termsOfUse}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
