import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { AvatarMedia } from '../components/AvatarMedia';
import { Interactive3DCrest } from '../components/Interactive3DCrest';
import { VicePalmParallax } from '../components/VicePalmParallax';
import { ViceShaderBackground } from '../components/ViceShaderBackground';
import { useWfcl } from '../context/WfclContext';
import { useI18n } from '../i18n';
import type { PublicPage } from '../types/wfcl';
import {
  computeLeagueStats,
  getTopAssists,
  getTopGoalkeepers,
  getTopScorers,
} from '../utils/statsEngine';

interface HomePageProps {
  onNavigate: (page: PublicPage) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const { settings, news, clubs, players } = useWfcl();
  const { t, formatDate } = useI18n();

  const leagueStats = useMemo(() => computeLeagueStats(clubs, players), [clubs, players]);
  const topScorer = useMemo(() => getTopScorers(players, clubs)[0] ?? null, [players, clubs]);
  const topAssist = useMemo(() => getTopAssists(players, clubs)[0] ?? null, [players, clubs]);
  const topGk = useMemo(() => getTopGoalkeepers(players, clubs)[0] ?? null, [players, clubs]);

  const featuredNews = useMemo(() => {
    const marked = news.filter((item) => item.featured);
    if (marked.length > 0) return marked.slice(0, 3);
    return news.filter((item) => item.category === 'news').slice(0, 3);
  }, [news]);

  const officialAnnouncements = useMemo(
    () => news.filter((item) => item.category === 'official').slice(0, 5),
    [news]
  );

  const recentNews = useMemo(() => {
    const featuredIds = new Set(featuredNews.map((item) => item.id));
    return news.filter((item) => !featuredIds.has(item.id)).slice(0, 4);
  }, [news, featuredNews]);

  const leadArticle = featuredNews[0] ?? null;
  const secondaryFeatured = featuredNews.slice(1, 3);

  return (
    <div className="space-y-24">
      {/* FULL-BLEED CINEMATIC VICE SUNSET HERO */}
      <section className="relative -mt-16 pt-28 pb-16 sm:pt-36 sm:pb-20 min-h-[82vh] flex flex-col justify-between overflow-hidden border-b border-[#F8FAFC]/[0.07]">
        {/* Background Layer: Custom Hero Wallpaper OR Live WebGL Vice Sunset Shader */}
        <div className="absolute inset-0 z-0">
          {settings.heroBannerUrl ? (
            <>
              <img
                src={settings.heroBannerUrl}
                alt={settings.heroTitle}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#060A12]/92 via-[#060A12]/65 to-[#060A12]/40"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#060A12] via-transparent to-[#060A12]/50"
              />
            </>
          ) : (
            <ViceShaderBackground accentHex={settings.theme.primaryPink} />
          )}

          {/* Subtle analog film grain + scroll-linked Vice City palm silhouettes */}
          <div aria-hidden="true" className="absolute inset-0 wfcl-film-grain opacity-70" />
          <VicePalmParallax />
        </div>

        {/* Hero Foreground Stage */}
        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 my-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Editorial Headline & Single Unmistakable Primary CTA */}
            <motion.div
              initial={{ y: 14 }}
              animate={{ y: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 28 }}
              className="lg:col-span-7 space-y-6"
            >
              <h1 className="font-display text-5xl sm:text-6xl lg:text-[5.25rem] font-extrabold uppercase tracking-[-0.02em] leading-[0.94] wfcl-sunset-text max-w-3xl">
                {settings.heroTitle}
              </h1>

              <p className="text-base sm:text-lg text-[#CBD5E1] leading-relaxed max-w-xl font-normal">
                {settings.heroSubtitle}
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 pt-3">
                <motion.button
                  type="button"
                  whileHover={{ y: -2, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  onClick={() => onNavigate({ name: 'stats' })}
                  className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[#F8FAFC] text-[#060A12] font-bold text-sm tracking-wide hover:bg-[#FEF08A] transition-colors min-h-[48px] whitespace-nowrap shadow-[0_12px_32px_rgba(6, 10, 18,0.45)]"
                >
                  <span>{t.home.exploreStats}</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  onClick={() => onNavigate({ name: 'clubs' })}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#F8FAFC]/[0.07] hover:bg-[#F8FAFC]/[0.13] text-[#F8FAFC] border border-[#F8FAFC]/[0.16] backdrop-blur-md font-semibold text-sm tracking-wide transition-colors min-h-[48px] whitespace-nowrap"
                >
                  <span>{t.home.exploreClubs}</span>
                  <ArrowRight className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
                </motion.button>
              </div>
            </motion.div>

            {/* Floating Mouse-Reactive 3D Real CBF Emblem (Zero Dark Box) */}
            <div className="lg:col-span-5 flex items-center justify-center lg:justify-end">
              <Interactive3DCrest
                logoUrl={settings.logoUrl}
                alt={settings.leagueName}
              />
            </div>
          </div>
        </div>

        {/* Seamless Architectural Telemetry Bar (Zero Boxy Card Clutter) */}
        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-14">
          <div className="grid grid-cols-2 md:grid-cols-4 border-t border-[#F8FAFC]/[0.12] pt-6 gap-y-6">
            {[
              { label: t.home.heroStatsClubs, value: leagueStats.totalClubs, highlight: false },
              { label: t.home.heroStatsPlayers, value: leagueStats.totalPlayers, highlight: false },
              { label: t.home.heroStatsGoals, value: leagueStats.totalGoals, highlight: true },
              { label: t.home.heroStatsGames, value: leagueStats.totalGamesPlayed, highlight: false },
            ].map((item, idx) => (
              <div
                key={item.label}
                className={`${idx > 0 ? 'md:border-l md:border-[#F8FAFC]/[0.09] md:pl-8' : ''}`}
              >
                <div className="text-xs font-medium text-[#B4C0D4]/80">{item.label}</div>
                <div
                  className={`mt-1 font-mono-tabular text-3xl sm:text-4xl font-bold tracking-tight ${
                    item.highlight ? 'text-[#FACC15]' : 'text-[#F8FAFC]'
                  }`}
                >
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* EDITORIAL NEWSROOM + OFFICIAL BOARD RAIL */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#F8FAFC]/[0.08]">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
            {t.home.featuredNews}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'news' })}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#FACC15] hover:text-[#F8FAFC] transition-colors"
          >
            <span>{t.common.viewAll}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Primary Editorial Column (8 cols) */}
          <div className="lg:col-span-8 space-y-8">
            {leadArticle ? (
              <>
                <article className="wfcl-surface wfcl-card-interactive rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => onNavigate({ name: 'news', articleId: leadArticle.id })}
                    className="w-full text-left block group"
                  >
                    {leadArticle.coverImageUrl ? (
                      <div className="relative h-72 sm:h-96 w-full overflow-hidden bg-[#111B2E]">
                        <img
                          src={leadArticle.coverImageUrl}
                          alt={leadArticle.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#0B1220] via-[#0B1220]/25 to-transparent"
                        />
                      </div>
                    ) : (
                      <div className="h-[2px] wfcl-sunset-gradient w-full" aria-hidden="true" />
                    )}

                    <div className="p-7 sm:p-9 space-y-3.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#7A89A3]">
                        <span className="font-semibold text-[#FACC15]">
                          {leadArticle.category === 'official'
                            ? t.news.categoryOfficial
                            : t.news.categoryNews}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDate(leadArticle.publishedAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{leadArticle.authorName}</span>
                      </div>

                      <h3 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F8FAFC] group-hover:text-[#FACC15] transition-colors">
                        {leadArticle.title}
                      </h3>

                      <p className="text-base text-[#B4C0D4] leading-relaxed line-clamp-3 max-w-2xl">
                        {leadArticle.summary}
                      </p>

                      <div className="pt-2 inline-flex items-center gap-2 text-sm font-semibold text-[#F8FAFC] group-hover:text-[#FACC15] transition-colors">
                        <span>{t.home.readArticle}</span>
                        <ArrowRight
                          className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </button>
                </article>

                {secondaryFeatured.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {secondaryFeatured.map((item) => (
                      <article
                        key={item.id}
                        className="wfcl-surface wfcl-card-interactive rounded-2xl overflow-hidden flex flex-col"
                      >
                        <button
                          type="button"
                          onClick={() => onNavigate({ name: 'news', articleId: item.id })}
                          className="w-full h-full text-left flex flex-col group"
                        >
                          {item.coverImageUrl && (
                            <div className="h-48 w-full overflow-hidden bg-[#111B2E]">
                              <img
                                src={item.coverImageUrl}
                                alt={item.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                              />
                            </div>
                          )}
                          <div className="p-6 flex-1 flex flex-col justify-between gap-3">
                            <div className="space-y-2.5">
                              <div className="flex items-center gap-2 text-xs text-[#7A89A3]">
                                <span className="font-semibold text-[#FACC15]">
                                  {item.category === 'official'
                                    ? t.news.categoryOfficial
                                    : t.news.categoryNews}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{formatDate(item.publishedAt)}</span>
                              </div>
                              <h3 className="font-display text-2xl font-bold text-[#F8FAFC] group-hover:text-[#FACC15] transition-colors">
                                {item.title}
                              </h3>
                              <p className="text-sm text-[#B4C0D4] line-clamp-2 leading-relaxed">
                                {item.summary}
                              </p>
                            </div>
                          </div>
                        </button>
                      </article>
                    ))}
                  </div>
                )}

                {recentNews.length > 0 && (
                  <div className="divide-y divide-[#F8FAFC]/[0.08] border-t border-b border-[#F8FAFC]/[0.08]">
                    {recentNews.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onNavigate({ name: 'news', articleId: item.id })}
                        className="w-full text-left py-4 px-2 hover:bg-[#F8FAFC]/[0.03] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 group"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="text-base font-semibold text-[#F8FAFC] group-hover:text-[#FACC15] transition-colors truncate">
                            {item.title}
                          </div>
                          <div className="text-xs text-[#7A89A3] flex items-center gap-2">
                            <span>
                              {item.category === 'official'
                                ? t.news.categoryOfficial
                                : t.news.categoryNews}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDate(item.publishedAt)}</span>
                          </div>
                        </div>
                        <ArrowRight
                          className="w-4 h-4 text-[#7A89A3] group-hover:text-[#FACC15] group-hover:translate-x-1 transition-all shrink-0"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="wfcl-surface rounded-2xl p-10 sm:p-14 space-y-3">
                <h3 className="font-display text-2xl font-bold text-[#F8FAFC]">
                  {t.home.noNewsTitle}
                </h3>
                <p className="text-sm text-[#B4C0D4] leading-relaxed max-w-lg">
                  {t.home.noNewsDesc}
                </p>
              </div>
            )}
          </div>

          {/* Official Announcements Column (4 cols) */}
          <aside className="lg:col-span-4 wfcl-surface rounded-2xl overflow-hidden">
            <div className="h-[2px] wfcl-sunset-gradient w-full" aria-hidden="true" />
            <div className="px-6 py-5 border-b border-[#F8FAFC]/[0.08]">
              <h3 className="font-display text-xl font-extrabold uppercase tracking-wide text-[#F8FAFC]">
                {t.home.officialAnnouncements}
              </h3>
            </div>

            {officialAnnouncements.length > 0 ? (
              <div className="divide-y divide-[#F8FAFC]/[0.07]">
                {officialAnnouncements.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate({ name: 'news', articleId: item.id })}
                    className="w-full text-left p-6 hover:bg-[#F8FAFC]/[0.03] transition-colors space-y-2 group"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#FACC15]">
                        {t.news.categoryOfficial}
                      </span>
                      <span className="font-mono-tabular text-[#7A89A3]">
                        {formatDate(item.publishedAt)}
                      </span>
                    </div>
                    <h4 className="font-semibold text-sm text-[#F8FAFC] group-hover:text-[#FACC15] transition-colors leading-snug">
                      {item.title}
                    </h4>
                    <p className="text-xs text-[#B4C0D4] line-clamp-2 leading-relaxed">
                      {item.summary}
                    </p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-6 space-y-1.5">
                <p className="text-sm font-semibold text-[#F8FAFC]">{t.home.noOfficialTitle}</p>
                <p className="text-xs text-[#7A89A3] leading-relaxed">{t.home.noOfficialDesc}</p>
              </div>
            )}
          </aside>
        </div>
      </motion.section>

      {/* SEASON LEADERS SHOWCASE */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#F8FAFC]/[0.08]">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
            {t.home.leagueLeaders}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'stats' })}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#FACC15] hover:text-[#F8FAFC] transition-colors"
          >
            <span>{t.home.exploreStats}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {players.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                key: 'scorers',
                title: t.home.topScorerLeader,
                entry: topScorer,
                metricLabel: t.stats.colGoals,
                accentClass: 'text-[var(--wfcl-accent)]',
                tab: 'scorers' as const,
              },
              {
                key: 'assists',
                title: t.home.topAssistLeader,
                entry: topAssist,
                metricLabel: t.stats.colAssists,
                accentClass: 'text-[#FACC15]',
                tab: 'assists' as const,
              },
              {
                key: 'goalkeepers',
                title: t.home.topGkLeader,
                entry: topGk,
                metricLabel: t.stats.colCleanSheets,
                accentClass: 'text-[#F8FAFC]',
                tab: 'goalkeepers' as const,
              },
            ].map((block) => (
              <div
                key={block.key}
                className="wfcl-surface wfcl-card-interactive rounded-2xl p-6 flex flex-col justify-between gap-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#7A89A3]">{block.title}</span>
                  <button
                    type="button"
                    onClick={() => onNavigate({ name: 'stats', tab: block.tab })}
                    className="text-xs font-medium text-[#B4C0D4] hover:text-[#F8FAFC] transition-colors"
                  >
                    {t.common.viewAll}
                  </button>
                </div>

                {block.entry ? (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({ name: 'player', playerId: block.entry!.player.id })
                    }
                    className="flex items-center justify-between gap-4 text-left group"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <AvatarMedia
                        src={block.entry.player.photoUrl}
                        name={block.entry.player.name}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <div className="font-display text-2xl font-bold text-[#F8FAFC] group-hover:text-[#FACC15] transition-colors truncate">
                          {block.entry.player.name}
                        </div>
                        <div className="text-xs text-[#7A89A3] truncate">
                          {block.entry.club?.name ?? t.common.noClub} · {block.entry.player.gamesPlayed}{' '}
                          {t.stats.colGw}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className={`font-mono-tabular text-4xl font-extrabold ${block.accentClass}`}>
                        {block.entry.metricValue}
                      </div>
                      <div className="text-[11px] text-[#7A89A3]">{block.metricLabel}</div>
                    </div>
                  </button>
                ) : (
                  <p className="text-sm text-[#7A89A3]">{t.stats.noGoalkeepersTitle}</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="wfcl-surface rounded-2xl p-8">
            <p className="text-sm text-[#B4C0D4] leading-relaxed">{t.home.noLeadersDesc}</p>
          </div>
        )}
      </motion.section>
    </div>
  );
}
