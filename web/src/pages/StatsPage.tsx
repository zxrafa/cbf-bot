import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { BarChart3, Info, Shield, Trophy } from 'lucide-react';
import { AvatarMedia } from '../components/AvatarMedia';
import { PositionTag } from '../components/PositionTag';
import { useWfcl } from '../context/WfclContext';
import { useI18n } from '../i18n';
import type { PublicPage } from '../types/wfcl';
import {
  computeLeagueStats,
  getTopAssists,
  getTopContributions,
  getTopGoalkeepers,
  getTopScorers,
  type RankedPlayer,
} from '../utils/statsEngine';

type StatsTab = 'scorers' | 'assists' | 'goalkeepers' | 'overview';

interface StatsPageProps {
  initialTab?: StatsTab;
  onNavigate: (page: PublicPage) => void;
}

export function StatsPage({ initialTab = 'scorers', onNavigate }: StatsPageProps) {
  const { clubs, players, currentAdmin } = useWfcl();
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<StatsTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const scorers = useMemo(() => getTopScorers(players, clubs), [players, clubs]);
  const assists = useMemo(() => getTopAssists(players, clubs), [players, clubs]);
  const goalkeepers = useMemo(() => getTopGoalkeepers(players, clubs), [players, clubs]);
  const contributions = useMemo(() => getTopContributions(players, clubs), [players, clubs]);
  const leagueStats = useMemo(() => computeLeagueStats(clubs, players), [clubs, players]);

  const tabs: Array<{ id: StatsTab; label: string }> = [
    { id: 'scorers', label: t.stats.tabScorers },
    { id: 'assists', label: t.stats.tabAssists },
    { id: 'goalkeepers', label: t.stats.tabGoalkeepers },
    { id: 'overview', label: t.stats.tabOverview },
  ];

  const renderLeaderboard = (
    rows: RankedPlayer[],
    metricMode: 'goals' | 'assists' | 'cleanSheets',
    emptyTitle: string,
    emptyDesc: string
  ) => {
    if (rows.length === 0) {
      return (
        <div className="wfcl-surface rounded-2xl p-12 sm:p-16 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#111B2E] border border-[#F8FAFC]/10 mx-auto flex items-center justify-center text-[#7A89A3]">
            <Trophy className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">{emptyTitle}</h2>
            <p className="text-sm text-[#B4C0D4] leading-relaxed">{emptyDesc}</p>
          </div>
          {currentAdmin && (
            <button
              type="button"
              onClick={() => onNavigate({ name: 'admin', tab: 'players' })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F8FAFC] text-[#060A12] font-bold text-sm hover:bg-[#FEF08A] transition-colors min-h-[44px]"
            >
              {t.common.openAdmin}
            </button>
          )}
        </div>
      );
    }

    const leader = rows[0];
    const metricTitle =
      metricMode === 'goals'
        ? t.stats.colGoals
        : metricMode === 'assists'
          ? t.stats.colAssists
          : t.stats.colCleanSheets;

    const metricAccent =
      metricMode === 'goals'
        ? 'text-[var(--wfcl-accent)]'
        : metricMode === 'assists'
          ? 'text-[#FACC15]'
          : 'text-[#F8FAFC]';

    return (
      <motion.div
        key={metricMode}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="space-y-6"
      >
        {/* Asymmetric Top #1 Leader Podium */}
        <div className="wfcl-dusk-backdrop rounded-2xl border border-[#F8FAFC]/10 overflow-hidden">
          <div className="h-[2px] wfcl-sunset-gradient w-full" aria-hidden="true" />
          <div className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-5 min-w-0">
              <div className="relative shrink-0">
                <AvatarMedia
                  src={leader.player.photoUrl}
                  name={leader.player.name}
                  size="xl"
                  className="border-2 border-[#FACC15]/70"
                />
                <span className="absolute -bottom-2 -right-2 px-2.5 py-0.5 rounded-full font-mono-tabular text-xs font-extrabold wfcl-sunset-gradient text-[#060A12]">
                  #1
                </span>
              </div>

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#FACC15] font-semibold uppercase tracking-wider">
                  <span>{t.stats.leaderBadge}</span>
                  <span aria-hidden="true">·</span>
                  <PositionTag position={leader.player.position} compact />
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'player', playerId: leader.player.id })}
                  className="block text-left font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#F8FAFC] hover:text-[#FACC15] transition-colors truncate"
                >
                  {leader.player.name}
                </button>

                <div className="flex flex-wrap items-center gap-2 text-sm text-[#B4C0D4]">
                  {leader.club ? (
                    <button
                      type="button"
                      onClick={() => onNavigate({ name: 'club', clubId: leader.club!.id })}
                      className="inline-flex items-center gap-2 hover:text-[#F8FAFC] transition-colors"
                    >
                      <AvatarMedia
                        src={leader.club.crestUrl}
                        name={leader.club.shortCode || leader.club.name}
                        size="xs"
                        variant="crest"
                      />
                      <span className="font-medium">{leader.club.name}</span>
                    </button>
                  ) : (
                    <span>{t.common.noClub}</span>
                  )}
                  {leader.player.nickname && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#7A89A3]">“{leader.player.nickname}”</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-5 sm:gap-7 pt-4 md:pt-0 border-t md:border-t-0 border-[#F8FAFC]/10 shrink-0">
              <div>
                <div className="text-xs text-[#7A89A3]">{metricTitle}</div>
                <div className={`font-mono-tabular text-4xl font-extrabold ${metricAccent}`}>
                  {leader.metricValue}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#7A89A3]">{t.stats.colGw}</div>
                <div className="font-mono-tabular text-3xl font-bold text-[#F8FAFC]">
                  {leader.player.gamesPlayed}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#7A89A3]">{t.stats.colContributions}</div>
                <div className="font-mono-tabular text-3xl font-bold text-[#F8FAFC]">
                  {leader.contributions}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* High-Density Broadcast Ranking Table */}
        <div className="wfcl-surface rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="bg-[#111B2E] border-b border-[#F8FAFC]/[0.08] text-xs font-semibold uppercase tracking-wider text-[#7A89A3]">
                  <th className="py-3.5 px-4 w-14 text-center">{t.stats.colPos}</th>
                  <th className="py-3.5 px-4">{t.stats.colPlayer}</th>
                  <th className="py-3.5 px-4">{t.stats.colClub}</th>
                  <th className="py-3.5 px-4 text-right" title={t.stats.gwTooltip}>
                    {t.stats.colGw}
                  </th>
                  {metricMode !== 'cleanSheets' && (
                    <th className="py-3.5 px-4 text-right">
                      {metricMode === 'goals' ? t.stats.colAssists : t.stats.colGoals}
                    </th>
                  )}
                  <th className="py-3.5 px-4 text-right">{metricTitle}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F8FAFC]/[0.06] text-sm">
                {rows.map((row) => (
                  <tr key={row.player.id} className="hover:bg-[#111B2E] transition-colors">
                    <td className="py-3.5 px-4 text-center">
                      {row.rank === 1 ? (
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full font-mono-tabular text-xs font-extrabold wfcl-sunset-gradient text-[#060A12]">
                          1
                        </span>
                      ) : (
                        <span className="font-mono-tabular font-semibold text-[#B4C0D4]">
                          {row.rank}
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => onNavigate({ name: 'player', playerId: row.player.id })}
                        className="flex items-center gap-3 text-left group"
                      >
                        <AvatarMedia
                          src={row.player.photoUrl}
                          name={row.player.name}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-[#F8FAFC] group-hover:text-[#FACC15] transition-colors flex items-center gap-2">
                            <span className="truncate">{row.player.name}</span>
                            <PositionTag position={row.player.position} compact />
                          </div>
                          {row.player.nickname && (
                            <div className="text-xs text-[#7A89A3] truncate">
                              {row.player.nickname}
                            </div>
                          )}
                        </div>
                      </button>
                    </td>

                    <td className="py-3.5 px-4">
                      {row.club ? (
                        <button
                          type="button"
                          onClick={() => onNavigate({ name: 'club', clubId: row.club!.id })}
                          className="inline-flex items-center gap-2.5 text-[#B4C0D4] hover:text-[#F8FAFC] transition-colors"
                        >
                          <AvatarMedia
                            src={row.club.crestUrl}
                            name={row.club.shortCode || row.club.name}
                            size="xs"
                            variant="crest"
                          />
                          <span className="font-medium truncate max-w-[180px]">
                            {row.club.name}
                          </span>
                        </button>
                      ) : (
                        <span className="text-[#7A89A3]">{t.common.noClub}</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono-tabular text-[#B4C0D4]">
                      {row.player.gamesPlayed}
                    </td>

                    {metricMode !== 'cleanSheets' && (
                      <td className="py-3.5 px-4 text-right font-mono-tabular text-[#B4C0D4]">
                        {metricMode === 'goals' ? row.player.assists : row.player.goals}
                      </td>
                    )}

                    <td
                      className={`py-3.5 px-4 text-right font-mono-tabular text-base font-bold ${metricAccent}`}
                    >
                      {row.metricValue}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <header className="space-y-5 pb-6 border-b border-[#F8FAFC]/[0.08]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight wfcl-sunset-text">
              {t.stats.title}
            </h1>
            <p className="text-sm sm:text-base text-[#B4C0D4] max-w-2xl">{t.stats.subtitle}</p>
          </div>

          <div className="inline-flex items-center gap-2 text-xs text-[#7A89A3]">
            <Info className="w-3.5 h-3.5 text-[#FACC15] shrink-0" aria-hidden="true" />
            <span>{t.stats.gwTooltip}</span>
          </div>
        </div>

        {/* Ranking Tabs */}
        <div
          role="tablist"
          aria-label={t.stats.title}
          className="flex flex-wrap items-center gap-1 p-1 rounded-full bg-[#0B1220] border border-[#F8FAFC]/10 w-fit max-w-full"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  onNavigate({ name: 'stats', tab: tab.id });
                }}
                className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-full transition-colors whitespace-nowrap min-h-[40px] ${
                  active
                    ? 'bg-[#F8FAFC] text-[#060A12] font-bold'
                    : 'text-[#B4C0D4] hover:text-[#F8FAFC]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {activeTab === 'scorers' &&
        renderLeaderboard(scorers, 'goals', t.stats.noPlayersTitle, t.stats.noPlayersDesc)}

      {activeTab === 'assists' &&
        renderLeaderboard(assists, 'assists', t.stats.noPlayersTitle, t.stats.noPlayersDesc)}

      {activeTab === 'goalkeepers' &&
        renderLeaderboard(
          goalkeepers,
          'cleanSheets',
          t.stats.noGoalkeepersTitle,
          t.stats.noGoalkeepersDesc
        )}

      {activeTab === 'overview' && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-8"
        >
          {/* Bento Analytics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: t.stats.totalClubs, value: leagueStats.totalClubs, accent: 'text-[#F8FAFC]' },
              { label: t.stats.totalPlayers, value: leagueStats.totalPlayers, accent: 'text-[#F8FAFC]' },
              { label: t.stats.totalGoals, value: leagueStats.totalGoals, accent: 'text-[var(--wfcl-accent)]' },
              { label: t.stats.totalAssists, value: leagueStats.totalAssists, accent: 'text-[#FACC15]' },
              { label: t.stats.totalGw, value: leagueStats.totalGamesPlayed, accent: 'text-[#F8FAFC]' },
              {
                label: t.stats.avgGoalsPerGame,
                value: leagueStats.avgGoalsPerGame.toFixed(2),
                accent: 'text-[#FACC15]',
              },
            ].map((kpi) => (
              <div key={kpi.label} className="wfcl-surface rounded-2xl p-5 space-y-2">
                <div className="text-xs font-medium text-[#7A89A3]">{kpi.label}</div>
                <div className={`font-mono-tabular text-3xl font-extrabold ${kpi.accent}`}>
                  {kpi.value}
                </div>
              </div>
            ))}
          </div>

          {/* Top Goal Contributions (G + A) */}
          <div className="wfcl-surface rounded-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#111B2E] border-b border-[#F8FAFC]/[0.08] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <BarChart3 className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
                <h2 className="font-display text-xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
                  {t.stats.topContributionsTitle}
                </h2>
              </div>
            </div>

            {contributions.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[640px]">
                  <thead>
                    <tr className="border-b border-[#F8FAFC]/[0.08] text-xs font-semibold uppercase tracking-wider text-[#7A89A3]">
                      <th className="py-3 px-4 w-14 text-center">{t.stats.colPos}</th>
                      <th className="py-3 px-4">{t.stats.colPlayer}</th>
                      <th className="py-3 px-4">{t.stats.colClub}</th>
                      <th className="py-3 px-4 text-right">{t.stats.colGoals}</th>
                      <th className="py-3 px-4 text-right">{t.stats.colAssists}</th>
                      <th className="py-3 px-4 text-right">{t.stats.colGw}</th>
                      <th className="py-3 px-4 text-right">{t.stats.colContributions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F8FAFC]/[0.06] text-sm">
                    {contributions.slice(0, 15).map((row) => (
                      <tr key={row.player.id} className="hover:bg-[#111B2E] transition-colors">
                        <td className="py-3 px-4 text-center font-mono-tabular text-[#B4C0D4]">
                          {row.rank}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => onNavigate({ name: 'player', playerId: row.player.id })}
                            className="flex items-center gap-3 text-left group"
                          >
                            <AvatarMedia src={row.player.photoUrl} name={row.player.name} size="sm" />
                            <span className="font-semibold text-[#F8FAFC] group-hover:text-[#FACC15] transition-colors">
                              {row.player.name}
                            </span>
                          </button>
                        </td>
                        <td className="py-3 px-4">
                          {row.club ? (
                            <button
                              type="button"
                              onClick={() => onNavigate({ name: 'club', clubId: row.club!.id })}
                              className="inline-flex items-center gap-2 text-[#B4C0D4] hover:text-[#F8FAFC]"
                            >
                              <AvatarMedia
                                src={row.club.crestUrl}
                                name={row.club.shortCode || row.club.name}
                                size="xs"
                                variant="crest"
                              />
                              <span>{row.club.name}</span>
                            </button>
                          ) : (
                            <span className="text-[#7A89A3]">{t.common.noClub}</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular text-[#B4C0D4]">
                          {row.player.goals}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular text-[#B4C0D4]">
                          {row.player.assists}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular text-[#B4C0D4]">
                          {row.player.gamesPlayed}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular font-bold text-[#FACC15]">
                          {row.contributions}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-10 text-center space-y-3">
                <Shield className="w-7 h-7 text-[#7A89A3] mx-auto" aria-hidden="true" />
                <p className="text-sm text-[#B4C0D4]">{t.stats.noPlayersDesc}</p>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
