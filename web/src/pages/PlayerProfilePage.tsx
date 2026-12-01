import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, BarChart3 } from 'lucide-react';
import { AvatarMedia } from '../components/AvatarMedia';
import { PositionTag } from '../components/PositionTag';
import { useWfcl } from '../context/WfclContext';
import { useI18n } from '../i18n';
import type { PublicPage } from '../types/wfcl';
import { computePlayerDerivedStats } from '../utils/statsEngine';

interface PlayerProfilePageProps {
  playerId: string;
  onNavigate: (page: PublicPage) => void;
}

export function PlayerProfilePage({ playerId, onNavigate }: PlayerProfilePageProps) {
  const { players, clubs } = useWfcl();
  const { t } = useI18n();

  const player = useMemo(
    () => players.find((p) => p.id === playerId) ?? null,
    [players, playerId]
  );

  const club = useMemo(
    () => (player ? clubs.find((c) => c.id === player.clubId) ?? null : null),
    [clubs, player]
  );

  if (!player) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-4">
        <p className="text-lg text-[#B4C0D4]">{t.player.notFound}</p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'stats' })}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111B2E] border border-[#F8FAFC]/12 text-sm font-semibold text-[#F8FAFC]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.player.backToStats}</span>
        </button>
      </div>
    );
  }

  const derived = computePlayerDerivedStats(player);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        {club ? (
          <button
            type="button"
            onClick={() => onNavigate({ name: 'club', clubId: club.id })}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#B4C0D4] hover:text-[#F8FAFC] transition-colors min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>
              {t.player.backToClub}: {club.name}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate({ name: 'stats' })}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#B4C0D4] hover:text-[#F8FAFC] transition-colors min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t.player.backToStats}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onNavigate({ name: 'stats' })}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#111B2E] border border-[#F8FAFC]/12 text-xs font-semibold text-[#F8FAFC] hover:border-[#FACC15]/50 transition-colors min-h-[40px]"
        >
          <BarChart3 className="w-3.5 h-3.5 text-[#FACC15]" aria-hidden="true" />
          <span>{t.player.backToStats}</span>
        </button>
      </div>

      {/* Player Broadcast Profile Header */}
      <section className="wfcl-dusk-backdrop rounded-2xl border border-[#F8FAFC]/10 overflow-hidden">
        <div className="h-[2px] wfcl-sunset-gradient w-full" aria-hidden="true" />
        <div className="p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <AvatarMedia
              src={player.photoUrl}
              name={player.name}
              size="xl"
              className="w-28 h-28 sm:w-32 sm:h-32 border-2 border-[#F8FAFC]/20"
            />
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <PositionTag position={player.position} />
                {player.shirtNumber !== null && (
                  <span className="font-mono-tabular text-sm font-bold text-[#F8FAFC]">
                    #{player.shirtNumber}
                  </span>
                )}
                {player.nationality && (
                  <>
                    <span className="text-[#7A89A3]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-sm text-[#B4C0D4]">{player.nationality}</span>
                  </>
                )}
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#F8FAFC] leading-none">
                {player.name}
              </h1>

              {player.nickname && (
                <p className="text-base text-[#B4C0D4] font-medium">“{player.nickname}”</p>
              )}
            </div>
          </div>

          {/* Club & Manager Card */}
          {club && (
            <div className="w-full md:w-auto rounded-2xl bg-[#0B1220]/85 border border-[#F8FAFC]/10 p-5 space-y-4 min-w-[260px]">
              <button
                type="button"
                onClick={() => onNavigate({ name: 'club', clubId: club.id })}
                className="flex items-center gap-3.5 text-left group w-full"
              >
                <AvatarMedia
                  src={club.crestUrl}
                  name={club.shortCode || club.name}
                  size="md"
                  variant="crest"
                />
                <div className="min-w-0">
                  <div className="text-xs text-[#7A89A3]">{t.player.clubLabel}</div>
                  <div className="font-display text-xl font-bold text-[#F8FAFC] group-hover:text-[#FACC15] transition-colors truncate">
                    {club.name}
                  </div>
                </div>
              </button>

              {club.managerName && (
                <div className="pt-3 border-t border-[#F8FAFC]/[0.08] flex items-center gap-3">
                  <AvatarMedia
                    src={club.managerPhotoUrl}
                    name={club.managerName}
                    size="xs"
                  />
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#7A89A3]">{t.player.managerLabel}</div>
                    <div className="text-xs font-semibold text-[#F8FAFC] truncate">
                      {club.managerName}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Season Performance Breakdown */}
      <section className="space-y-5">
        <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
          {t.player.statsHeading}
        </h2>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="wfcl-surface rounded-2xl p-6 space-y-2">
            <div className="text-xs font-medium text-[#7A89A3]">{t.player.goals}</div>
            <div className="font-mono-tabular text-4xl font-extrabold text-[var(--wfcl-accent)]">
              {player.goals}
            </div>
          </div>

          <div className="wfcl-surface rounded-2xl p-6 space-y-2">
            <div className="text-xs font-medium text-[#7A89A3]">{t.player.assists}</div>
            <div className="font-mono-tabular text-4xl font-extrabold text-[#FACC15]">
              {player.assists}
            </div>
          </div>

          <div className="wfcl-surface rounded-2xl p-6 space-y-2">
            <div className="text-xs font-medium text-[#7A89A3]">{t.player.gamesPlayed}</div>
            <div className="font-mono-tabular text-4xl font-extrabold text-[#F8FAFC]">
              {player.gamesPlayed}
            </div>
          </div>

          {player.position === 'GK' ? (
            <div className="wfcl-surface rounded-2xl p-6 space-y-2">
              <div className="text-xs font-medium text-[#7A89A3]">{t.player.cleanSheets}</div>
              <div className="font-mono-tabular text-4xl font-extrabold text-[#F8FAFC]">
                {player.cleanSheets}
              </div>
            </div>
          ) : (
            <div className="wfcl-surface rounded-2xl p-6 space-y-2">
              <div className="text-xs font-medium text-[#7A89A3]">{t.player.contributions}</div>
              <div className="font-mono-tabular text-4xl font-extrabold text-[#FACC15]">
                {derived.contributions}
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="wfcl-surface rounded-2xl p-5 flex items-center justify-between gap-4">
            <span className="text-sm text-[#B4C0D4]">{t.player.goalsPerGame}</span>
            <span className="font-mono-tabular text-xl font-bold text-[#F8FAFC]">
              {derived.goalsPerGame.toFixed(2)}
            </span>
          </div>

          <div className="wfcl-surface rounded-2xl p-5 flex items-center justify-between gap-4">
            <span className="text-sm text-[#B4C0D4]">{t.player.assistsPerGame}</span>
            <span className="font-mono-tabular text-xl font-bold text-[#F8FAFC]">
              {derived.assistsPerGame.toFixed(2)}
            </span>
          </div>

          {player.position === 'GK' ? (
            <div className="wfcl-surface rounded-2xl p-5 flex items-center justify-between gap-4">
              <span className="text-sm text-[#B4C0D4]">{t.player.cleanSheetRate}</span>
              <span className="font-mono-tabular text-xl font-bold text-[#FACC15]">
                {derived.cleanSheetRate.toFixed(1)}%
              </span>
            </div>
          ) : (
            <div className="wfcl-surface rounded-2xl p-5 flex items-center justify-between gap-4">
              <span className="text-sm text-[#B4C0D4]">{t.player.contributions}</span>
              <span className="font-mono-tabular text-xl font-bold text-[#FACC15]">
                {derived.contributions}
              </span>
            </div>
          )}
        </div>
      </section>
    </motion.div>
  );
}
