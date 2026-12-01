import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Users } from 'lucide-react';
import { AvatarMedia } from '../components/AvatarMedia';
import { PositionTag } from '../components/PositionTag';
import { useWfcl } from '../context/WfclContext';
import { useI18n } from '../i18n';
import type { PlayerPosition, PublicPage } from '../types/wfcl';
import { computeClubStats } from '../utils/statsEngine';

interface ClubDetailPageProps {
  clubId: string;
  onNavigate: (page: PublicPage) => void;
}

const POSITION_ORDER: Record<PlayerPosition, number> = {
  GK: 0,
  DEF: 1,
  MID: 2,
  FWD: 3,
  ALL: 4,
};

export function ClubDetailPage({ clubId, onNavigate }: ClubDetailPageProps) {
  const { clubs, players } = useWfcl();
  const { t } = useI18n();
  const [posFilter, setPosFilter] = useState<'ALL' | PlayerPosition>('ALL');

  const club = useMemo(() => clubs.find((c) => c.id === clubId) ?? null, [clubs, clubId]);
  const clubStats = useMemo(() => computeClubStats(clubId, players), [clubId, players]);

  const squad = useMemo(() => {
    const list = players.filter((p) => p.clubId === clubId);
    const filtered = posFilter === 'ALL' ? list : list.filter((p) => p.position === posFilter);
    return [...filtered].sort((a, b) => {
      if (POSITION_ORDER[a.position] !== POSITION_ORDER[b.position]) {
        return POSITION_ORDER[a.position] - POSITION_ORDER[b.position];
      }
      return a.name.localeCompare(b.name);
    });
  }, [players, clubId, posFilter]);

  if (!club) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-4">
        <p className="text-lg text-[#B4C0D4]">{t.clubs.clubNotFound}</p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'clubs' })}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111B2E] border border-[#F8FAFC]/12 text-sm font-semibold text-[#F8FAFC]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.clubs.backToClubs}</span>
        </button>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10"
    >
      <div>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'clubs' })}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#B4C0D4] hover:text-[#F8FAFC] transition-colors min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.clubs.backToClubs}</span>
        </button>
      </div>

      {/* Club Header Banner */}
      <section className="wfcl-dusk-backdrop rounded-2xl border border-[#F8FAFC]/10 overflow-hidden">
        <div className="h-[2px] wfcl-sunset-gradient w-full" aria-hidden="true" />
        <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <AvatarMedia
              src={club.crestUrl}
              name={club.shortCode || club.name}
              size="xl"
              variant="crest"
              className="border-[#F8FAFC]/15 bg-[#0B1220]"
            />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-[#FACC15]">
                <span className="font-bold">{club.shortCode}</span>
                {club.country && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-body text-[#B4C0D4]">{club.country}</span>
                  </>
                )}
                {club.foundedInfo && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-body text-[#7A89A3]">
                      {t.clubs.foundedLabel}: {club.foundedInfo}
                    </span>
                  </>
                )}
              </div>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#F8FAFC] leading-none">
                {club.name}
              </h1>
            </div>
          </div>

          {/* Manager Card */}
          <div className="rounded-2xl bg-[#0B1220]/85 border border-[#F8FAFC]/10 p-4 flex items-center gap-4 min-w-[240px]">
            <AvatarMedia
              src={club.managerPhotoUrl}
              name={club.managerName || club.name}
              size="lg"
            />
            <div className="min-w-0">
              <div className="text-xs text-[#7A89A3]">{t.clubs.managerLabel}</div>
              <div className="font-display text-xl font-bold text-[#F8FAFC] truncate">
                {club.managerName || '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Club Aggregate KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-[#F8FAFC]/10 bg-[#0B1220]/80 divide-x divide-[#F8FAFC]/[0.08]">
          <div className="px-6 py-4">
            <div className="text-xs text-[#7A89A3]">{t.clubs.clubPlayers}</div>
            <div className="font-mono-tabular text-2xl font-bold text-[#F8FAFC]">
              {clubStats.playerCount}
            </div>
          </div>
          <div className="px-6 py-4">
            <div className="text-xs text-[#7A89A3]">{t.clubs.clubGoals}</div>
            <div className="font-mono-tabular text-2xl font-bold text-[var(--wfcl-accent)]">
              {clubStats.totalGoals}
            </div>
          </div>
          <div className="px-6 py-4">
            <div className="text-xs text-[#7A89A3]">{t.clubs.clubAssists}</div>
            <div className="font-mono-tabular text-2xl font-bold text-[#FACC15]">
              {clubStats.totalAssists}
            </div>
          </div>
          <div className="px-6 py-4">
            <div className="text-xs text-[#7A89A3]">{t.clubs.clubCleanSheets}</div>
            <div className="font-mono-tabular text-2xl font-bold text-[#F8FAFC]">
              {clubStats.totalCleanSheets}
            </div>
          </div>
        </div>
      </section>

      {/* Official Squad Section */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
            {t.clubs.squadTitle}
          </h2>

          <div
            role="tablist"
            aria-label={t.clubs.squadTitle}
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-[#0B1220] border border-[#F8FAFC]/10 self-start"
          >
            {(['ALL', 'GK', 'DEF', 'MID', 'FWD'] as const).map((pos) => {
              const active = posFilter === pos;
              const label = pos === 'ALL' ? t.common.all : t.positions[pos];
              return (
                <button
                  key={pos}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPosFilter(pos)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-colors whitespace-nowrap min-h-[36px] ${
                    active
                      ? 'bg-[#F8FAFC] text-[#060A12] font-bold'
                      : 'text-[#B4C0D4] hover:text-[#F8FAFC]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {squad.length === 0 ? (
          <div className="wfcl-surface rounded-2xl p-10 text-center space-y-3">
            <Users className="w-7 h-7 text-[#7A89A3] mx-auto" aria-hidden="true" />
            <h3 className="font-display text-xl font-bold text-[#F8FAFC]">
              {t.clubs.emptySquadTitle}
            </h3>
            <p className="text-sm text-[#B4C0D4]">{t.clubs.emptySquadDesc}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {squad.map((player) => (
              <article
                key={player.id}
                className="wfcl-surface wfcl-card-interactive rounded-2xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'player', playerId: player.id })}
                  className="w-full text-left p-5 space-y-5 group"
                >
                  <div className="flex items-center gap-4">
                    <AvatarMedia src={player.photoUrl} name={player.name} size="lg" />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <PositionTag position={player.position} compact />
                        {player.shirtNumber !== null && (
                          <span className="font-mono-tabular text-xs font-bold text-[#7A89A3]">
                            #{player.shirtNumber}
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-xl font-extrabold text-[#F8FAFC] group-hover:text-[#FACC15] transition-colors truncate">
                        {player.name}
                      </h3>
                      {player.nickname && (
                        <div className="text-xs text-[#7A89A3] truncate">“{player.nickname}”</div>
                      )}
                    </div>
                  </div>

                  {/* Squad Card Stats: G, A, GW, and CS for GK */}
                  <div
                    className={`grid ${
                      player.position === 'GK' ? 'grid-cols-4' : 'grid-cols-3'
                    } gap-2 pt-3 border-t border-[#F8FAFC]/[0.08]`}
                  >
                    <div>
                      <div className="text-[11px] text-[#7A89A3]">{t.stats.colGoals}</div>
                      <div className="font-mono-tabular text-lg font-bold text-[var(--wfcl-accent)]">
                        {player.goals}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#7A89A3]">{t.stats.colAssists}</div>
                      <div className="font-mono-tabular text-lg font-bold text-[#FACC15]">
                        {player.assists}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#7A89A3]" title={t.stats.gwTooltip}>
                        {t.stats.colGw}
                      </div>
                      <div className="font-mono-tabular text-lg font-bold text-[#F8FAFC]">
                        {player.gamesPlayed}
                      </div>
                    </div>
                    {player.position === 'GK' && (
                      <div>
                        <div className="text-[11px] text-[#7A89A3]">{t.stats.colCleanSheets}</div>
                        <div className="font-mono-tabular text-lg font-bold text-[#F8FAFC]">
                          {player.cleanSheets}
                        </div>
                      </div>
                    )}
                  </div>
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </motion.div>
  );
}
