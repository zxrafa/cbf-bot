import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { useI18n } from '../i18n';
import type { PublicPage } from '../types/wfcl';

interface LegalPageProps {
  mode: 'privacy' | 'terms';
  onNavigate: (page: PublicPage) => void;
}

export function LegalPage({ mode, onNavigate }: LegalPageProps) {
  const { t } = useI18n();
  const isPrivacy = mode === 'privacy';
  const title = isPrivacy ? t.legal.privacyTitle : t.legal.termsTitle;
  const subtitle = isPrivacy ? t.legal.privacySubtitle : t.legal.termsSubtitle;
  const sections = isPrivacy ? t.legal.privacySections : t.legal.termsSections;

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10"
    >
      <button
        type="button"
        onClick={() => onNavigate({ name: 'home' })}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#B4C0D4] hover:text-[#F8FAFC] transition-colors min-h-[40px]"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>{t.common.back}</span>
      </button>

      <header className="space-y-4 pb-8 border-b border-[#F8FAFC]/[0.08]">
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
          {title}
        </h1>
        <p className="text-base text-[#B4C0D4] leading-relaxed">{subtitle}</p>
        <p className="text-xs font-mono-tabular text-[#7A89A3]">
          {t.legal.lastUpdated}: 2026
        </p>
      </header>

      <div className="space-y-8">
        {sections.map((sec) => (
          <section key={sec.heading} className="space-y-2.5">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#F8FAFC]">
              {sec.heading}
            </h2>
            <p className="text-[15px] text-[#B4C0D4] leading-[1.8]">{sec.body}</p>
          </section>
        ))}
      </div>
    </motion.article>
  );
}
