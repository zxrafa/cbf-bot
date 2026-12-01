import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ScrollProgressBar } from './components/ScrollProgressBar';
import { WfclLogo } from './components/WfclLogo';
import { useWfcl, WfclProvider } from './context/WfclContext';
import { I18nProvider, useI18n } from './i18n';
import { ClubDetailPage } from './pages/ClubDetailPage';
import { ClubsPage } from './pages/ClubsPage';
import { HomePage } from './pages/HomePage';
import { LegalPage } from './pages/LegalPage';
import { NewsPage } from './pages/NewsPage';
import { PlayerProfilePage } from './pages/PlayerProfilePage';
import { StatsPage } from './pages/StatsPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import type { PublicPage } from './types/wfcl';
import { buildHashRoute, parseHashRoute } from './utils/router';

function getPageTransitionKey(page: PublicPage): string {
  switch (page.name) {
    case 'news':
      return `news-${page.articleId ?? 'list'}`;
    case 'club':
      return `club-${page.clubId}`;
    case 'player':
      return `player-${page.playerId}`;
    case 'privacy':
      return 'privacy';
    case 'terms':
      return 'terms';
    case 'admin':
      return 'admin';
    default:
      return page.name;
  }
}

function WfclPortalShell() {
  const { isReady, error, settings } = useWfcl();
  const { t } = useI18n();
  const [page, setPage] = useState<PublicPage>(() => parseHashRoute(window.location.hash));

  const navigate = useCallback((nextPage: PublicPage) => {
    const targetHash = buildHashRoute(nextPage);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      setPage(parseHashRoute(window.location.hash));
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  if (!isReady) {
    return (
      <div className="min-h-screen bg-[var(--wfcl-bg)] flex flex-col items-center justify-center gap-5 px-4">
        <WfclLogo logoUrl={settings.logoUrl} height={56} className="animate-pulse" />
        <p className="text-sm text-[#B4C0D4]">{t.common.loading}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[var(--wfcl-bg)] flex flex-col items-center justify-center gap-5 px-4 text-center">
        <WfclLogo logoUrl={settings.logoUrl} height={56} />
        <p className="text-sm text-rose-400 max-w-md">{error}</p>
      </div>
    );
  }

  const transitionKey = getPageTransitionKey(page);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--wfcl-bg)] text-[#F8FAFC]">
      <ScrollProgressBar />
      <Header currentPage={page} onNavigate={navigate} />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={transitionKey}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            {page.name === 'home' && <HomePage onNavigate={navigate} />}
            {page.name === 'news' && <NewsPage articleId={page.articleId} onNavigate={navigate} />}
            {page.name === 'stats' && <StatsPage initialTab={page.tab} onNavigate={navigate} />}
            {page.name === 'clubs' && <ClubsPage onNavigate={navigate} />}
            {page.name === 'club' && (
              <ClubDetailPage clubId={page.clubId} onNavigate={navigate} />
            )}
            {page.name === 'player' && (
              <PlayerProfilePage playerId={page.playerId} onNavigate={navigate} />
            )}
            {page.name === 'privacy' && <LegalPage mode="privacy" onNavigate={navigate} />}
            {page.name === 'terms' && <LegalPage mode="terms" onNavigate={navigate} />}
            {page.name === 'admin' && (
              <AdminDashboard initialTab={page.tab} onNavigate={navigate} />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {page.name !== 'admin' && <Footer onNavigate={navigate} />}
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <I18nProvider>
        <WfclProvider>
          <WfclPortalShell />
        </WfclProvider>
      </I18nProvider>
    </MotionConfig>
  );
}
