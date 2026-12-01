import React, { useMemo, useState } from 'react';
import { Minus, Plus, Search } from 'lucide-react';
import { AvatarMedia } from '../../components/AvatarMedia';
import { PositionTag } from '../../components/PositionTag';
import { useWfcl } from '../../context/WfclContext';
import { useI18n } from '../../i18n';
import type { Player, PlayerPosition } from '../../types/wfcl';

type StatField = 'goals' | 'assists' | 'gamesPlayed' | 'cleanSheets';

export function AdminQuickStatsTab() {
  const { clubs, players, updatePlayerStats } = useWfcl();
  const { t } = useI18n();

  const [clubFilter, setClubFilter] = useState('ALL');
  const [posFilter, setPosFilter] = useState<'ALL' | PlayerPosition>('ALL');
  const [query, setQuery] = useState('');

  const clubMap = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return players.filter((p) => {
      if (clubFilter !== 'ALL' && p.clubId !== clubFilter) return false;
      if (posFilter !== 'ALL' && p.position !== posFilter) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.nickname.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [players, clubFilter, posFilter, query]);

  const mutateStat = async (player: Player, field: StatField, nextValue: number) => {
    const safe = Math.max(0, Math.floor(nextValue));
    await updatePlayerStats(player.id, {
      goals: field === 'goals' ? safe : player.goals,
      assists: field === 'assists' ? safe : player.assists,
      gamesPlayed: field === 'gamesPlayed' ? safe : player.gamesPlayed,
      cleanSheets:
        player.position === 'GK'
          ? field === 'cleanSheets'
            ? safe
            : player.cleanSheets
          : 0,
    });
  };

  const renderStepper = (player: Player, field: StatField, value: number, disabled = false) => {
    const labelMap: Record<StatField, string> = {
      goals: t.stats.colGoals,
      assists: t.stats.colAssists,
      gamesPlayed: t.stats.colGw,
      cleanSheets: t.stats.colCleanSheets,
    };
    const metricLabel = labelMap[field];

    return (
      <div className="inline-flex items-center gap-1">
        <button
          type="button"
          disabled={disabled || value <= 0}
          onClick={() => mutateStat(player, field, value - 1)}
          aria-label={`-1 ${metricLabel} ${player.name}`}
          className="w-8 h-8 rounded-lg bg-[#111B2E] border border-[#F8FAFC]/10 text-[#B4C0D4] hover:text-[#F8FAFC] hover:border-[#F8FAFC]/25 disabled:opacity-30 flex items-center justify-center"
        >
          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <input
          type="number"
          min={0}
          disabled={disabled}
          aria-label={`${metricLabel} ${player.name}`}
          value={disabled ? 0 : value}
          onChange={(e) => mutateStat(player, field, Number(e.target.value) || 0)}
          className="w-12 h-8 text-center rounded-lg bg-[#060A12] border border-[#F8FAFC]/10 font-mono-tabular text-sm font-bold text-[#F8FAFC] disabled:opacity-30"
        />

        <button
          type="button"
          disabled={disabled}
          onClick={() => mutateStat(player, field, value + 1)}
          aria-label={`+1 ${metricLabel} ${player.name}`}
          className="w-8 h-8 rounded-lg bg-[#111B2E] border border-[#F8FAFC]/10 text-[#F8FAFC] hover:border-[#FACC15] disabled:opacity-30 flex items-center justify-center"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
          {t.admin.quickStats.title}
        </h2>
        <p className="text-sm text-[#B4C0D4]">{t.admin.quickStats.subtitle}</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#7A89A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.admin.quickStats.searchPlayer}
            aria-label={t.admin.quickStats.searchPlayer}
            className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#0B1220] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] placeholder:text-[#7A89A3] min-h-[44px]"
          />
        </div>

        <select
          aria-label={t.admin.quickStats.filterClub}
          value={clubFilter}
          onChange={(e) => setClubFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl bg-[#0B1220] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
        >
          <option value="ALL">
            {t.admin.quickStats.filterClub}: {t.common.all}
          </option>
          {clubs.map((club) => (
            <option key={club.id} value={club.id}>
              {club.name}
            </option>
          ))}
        </select>

        <select
          aria-label={t.admin.quickStats.filterPosition}
          value={posFilter}
          onChange={(e) => setPosFilter(e.target.value as 'ALL' | PlayerPosition)}
          className="px-3.5 py-2.5 rounded-xl bg-[#0B1220] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
        >
          <option value="ALL">
            {t.admin.quickStats.filterPosition}: {t.common.all}
          </option>
          <option value="GK">{t.positions.GK}</option>
          <option value="DEF">{t.positions.DEF}</option>
          <option value="MID">{t.positions.MID}</option>
          <option value="FWD">{t.positions.FWD}</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="wfcl-surface rounded-2xl p-10 text-center text-sm text-[#B4C0D4]">
          {t.admin.quickStats.empty}
        </div>
      ) : (
        <div className="wfcl-surface rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="bg-[#111B2E] border-b border-[#F8FAFC]/[0.08] text-xs font-semibold uppercase tracking-wider text-[#7A89A3]">
                  <th className="py-3.5 px-4">{t.stats.colPlayer}</th>
                  <th className="py-3.5 px-4">{t.stats.colClub}</th>
                  <th className="py-3.5 px-4 text-center">{t.stats.colGoals}</th>
                  <th className="py-3.5 px-4 text-center">{t.stats.colAssists}</th>
                  <th className="py-3.5 px-4 text-center">{t.stats.colGw}</th>
                  <th className="py-3.5 px-4 text-center">{t.stats.colCleanSheets}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F8FAFC]/[0.06] text-sm">
                {filtered.map((player) => {
                  const club = clubMap.get(player.clubId);
                  return (
                    <tr key={player.id} className="hover:bg-[#111B2E]/60 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <AvatarMedia src={player.photoUrl} name={player.name} size="sm" />
                          <div className="min-w-0">
                            <div className="font-semibold text-[#F8FAFC] flex items-center gap-2">
                              <span className="truncate max-w-[160px]">{player.name}</span>
                              <PositionTag position={player.position} compact />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#B4C0D4]">
                        {club?.name ?? t.common.noClub}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {renderStepper(player, 'goals', player.goals)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {renderStepper(player, 'assists', player.assists)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {renderStepper(player, 'gamesPlayed', player.gamesPlayed)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {renderStepper(
                          player,
                          'cleanSheets',
                          player.cleanSheets,
                          player.position !== 'GK'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
