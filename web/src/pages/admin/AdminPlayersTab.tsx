import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { AvatarMedia } from '../../components/AvatarMedia';
import { ConfirmModal } from '../../components/ConfirmModal';
import { PositionTag } from '../../components/PositionTag';
import { useWfcl } from '../../context/WfclContext';
import { useI18n } from '../../i18n';
import { wfclApi } from '../../services/wfclApi';
import type { Player, PlayerPosition } from '../../types/wfcl';

interface PlayerFormState {
  id?: string;
  clubId: string;
  name: string;
  nickname: string;
  position: PlayerPosition;
  shirtNumber: string;
  nationality: string;
  photoUrl: string | null;
  goals: number;
  assists: number;
  gamesPlayed: number;
  cleanSheets: number;
}

export function AdminPlayersTab() {
  const { clubs, players, savePlayer, deletePlayer } = useWfcl();
  const { t } = useI18n();

  const createEmptyForm = (): PlayerFormState => ({
    clubId: clubs[0]?.id ?? '',
    name: '',
    nickname: '',
    position: 'FWD',
    shirtNumber: '',
    nationality: '',
    photoUrl: null,
    goals: 0,
    assists: 0,
    gamesPlayed: 0,
    cleanSheets: 0,
  });

  const [form, setForm] = useState<PlayerFormState>(createEmptyForm);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncingRoblox, setSyncingRoblox] = useState(false);
  const [robloxError, setRobloxError] = useState<string | null>(null);

  useEffect(() => {
    const query = form.name.trim();
    if (query.length < 3) {
      setRobloxError(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSyncingRoblox(true);
      setRobloxError(null);
      try {
        const data = await wfclApi.fetchRobloxUser('', query);
        if (cancelled) return;
        setForm((p) => ({
          ...p,
          nickname: p.nickname || data.displayName,
          photoUrl: data.avatarUrl || p.photoUrl,
        }));
      } catch {
        if (!cancelled) setRobloxError('Usuário Roblox não encontrado.');
      } finally {
        if (!cancelled) setSyncingRoblox(false);
      }
    }, 500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form.name]);
  const [filterClubId, setFilterClubId] = useState('ALL');
  const [deleteTarget, setDeleteTarget] = useState<Player | null>(null);

  const clubMap = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs]);

  const visiblePlayers = useMemo(() => {
    if (filterClubId === 'ALL') return players;
    return players.filter((p) => p.clubId === filterClubId);
  }, [players, filterClubId]);

  const startCreate = () => {
    setForm(createEmptyForm());
    setShowForm(true);
  };

  const startEdit = (player: Player) => {
    setForm({
      id: player.id,
      clubId: player.clubId,
      name: player.name,
      nickname: player.nickname,
      position: player.position,
      shirtNumber: player.shirtNumber !== null ? String(player.shirtNumber) : '',
      nationality: player.nationality,
      photoUrl: player.photoUrl,
      goals: player.goals,
      assists: player.assists,
      gamesPlayed: player.gamesPlayed,
      cleanSheets: player.cleanSheets,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.clubId) return;
    setSaving(true);
    try {
      const parsedShirt = form.shirtNumber.trim() ? Number(form.shirtNumber) : null;
      await savePlayer({
        id: form.id,
        clubId: form.clubId,
        name: form.name,
        nickname: form.nickname,
        position: form.position,
        shirtNumber: parsedShirt !== null && Number.isFinite(parsedShirt) ? parsedShirt : null,
        nationality: form.nationality,
        photoUrl: form.photoUrl,
        goals: form.goals,
        assists: form.assists,
        gamesPlayed: form.gamesPlayed,
        cleanSheets: ['GK', 'DEF', 'ALL'].includes(form.position) ? form.cleanSheets : 0,
      });
      setShowForm(false);
      setForm(createEmptyForm());
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deletePlayer(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
          {t.admin.players.title}
        </h2>
        <button
          type="button"
          disabled={clubs.length === 0}
          onClick={startCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F8FAFC] text-[#060A12] font-bold text-sm hover:bg-[#FEF08A] transition-colors disabled:opacity-40 min-h-[44px]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t.admin.players.newPlayer}</span>
        </button>
      </header>

      {clubs.length === 0 && (
        <div className="wfcl-surface rounded-2xl p-6 text-sm text-[#FACC15] border border-[#FACC15]/30 bg-[#FACC15]/10">
          {t.admin.players.needClubFirst}
        </div>
      )}

      {showForm && clubs.length > 0 && (
        <form onSubmit={handleSubmit} className="wfcl-surface rounded-2xl p-6 space-y-5">
          <h3 className="font-display text-xl font-bold text-[#F8FAFC]">
            {form.id ? t.admin.players.editPlayer : t.admin.players.newPlayer}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="player-club" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.players.fieldClub} *
              </label>
              <select
                id="player-club"
                required
                value={form.clubId}
                onChange={(e) => setForm((p) => ({ ...p, clubId: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
              >
                {clubs.map((club) => (
                  <option key={club.id} value={club.id}>
                    {club.name} ({club.shortCode})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="player-name" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.players.fieldName} *
              </label>
              <input
                id="player-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="player-nickname" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.players.fieldNickname}
              </label>
              <input
                id="player-nickname"
                type="text"
                value={form.nickname}
                onChange={(e) => setForm((p) => ({ ...p, nickname: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="player-position" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.players.fieldPosition}
              </label>
              <select
                id="player-position"
                value={form.position}
                onChange={(e) =>
                  setForm((p) => ({ ...p, position: e.target.value as PlayerPosition }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
              >
                <option value="GK">{t.positions.GK} (GK)</option>
                <option value="DEF">{t.positions.DEF} (DEF)</option>
                <option value="MID">{t.positions.MID} (MID)</option>
                <option value="FWD">{t.positions.FWD} (FWD)</option>
                <option value="ALL">{t.positions.ALL} (ALL)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="player-shirt" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.players.fieldShirtNumber}
              </label>
              <input
                id="player-shirt"
                type="number"
                min={1}
                max={99}
                value={form.shirtNumber}
                onChange={(e) => setForm((p) => ({ ...p, shirtNumber: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm font-mono-tabular text-[#F8FAFC] min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="player-nationality"
                className="block text-xs font-medium text-[#B4C0D4]"
              >
                {t.admin.players.fieldNationality}
              </label>
              <input
                id="player-nationality"
                type="text"
                value={form.nationality}
                onChange={(e) => setForm((p) => ({ ...p, nationality: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="player-goals" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.players.fieldGoals}
              </label>
              <input
                id="player-goals"
                type="number"
                min={0}
                value={form.goals}
                onChange={(e) =>
                  setForm((p) => ({ ...p, goals: Math.max(0, Number(e.target.value) || 0) }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm font-mono-tabular text-[#F8FAFC] min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="player-assists" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.players.fieldAssists}
              </label>
              <input
                id="player-assists"
                type="number"
                min={0}
                value={form.assists}
                onChange={(e) =>
                  setForm((p) => ({ ...p, assists: Math.max(0, Number(e.target.value) || 0) }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm font-mono-tabular text-[#F8FAFC] min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="player-gw" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.players.fieldGw}
              </label>
              <input
                id="player-gw"
                type="number"
                min={0}
                value={form.gamesPlayed}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    gamesPlayed: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm font-mono-tabular text-[#F8FAFC] min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="player-cleansheets"
                className="block text-xs font-medium text-[#B4C0D4]"
              >
                {t.admin.players.fieldCleanSheets}
              </label>
              <input
                id="player-cleansheets"
                type="number"
                min={0}
                disabled={!['GK', 'DEF', 'ALL'].includes(form.position)}
                value={['GK', 'DEF', 'ALL'].includes(form.position) ? form.cleanSheets : 0}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    cleanSheets: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm font-mono-tabular text-[#F8FAFC] disabled:opacity-40 min-h-[44px]"
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#F8FAFC]/10 bg-[#111B2E]/70 p-3 flex items-center gap-3">
            {form.photoUrl ? (
              <img
                src={form.photoUrl}
                alt={form.name || 'Avatar Roblox'}
                className="w-16 h-16 rounded-xl object-contain bg-[#070B14] border border-[#F8FAFC]/10 shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-[#070B14] border border-[#F8FAFC]/10 flex items-center justify-center shrink-0">
                <RefreshCw className={`w-4 h-4 text-[#7A89A3] ${syncingRoblox ? 'animate-spin' : ''}`} />
              </div>
            )}
            <div className="text-xs text-[#B4C0D4]">
              {syncingRoblox ? (
                <span>Sincronizando avatar Roblox...</span>
              ) : robloxError ? (
                <span className="text-[#FF859A]">{robloxError}</span>
              ) : form.photoUrl ? (
                <span>Avatar Roblox sincronizado automaticamente pelo nome.</span>
              ) : (
                <span>Digite o usuário Roblox no campo Nome para puxar o avatar inteiro.</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2 border-t border-[#F8FAFC]/[0.08]">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-full bg-[#F8FAFC] text-[#060A12] font-bold text-sm hover:bg-[#FEF08A] transition-colors min-h-[44px]"
            >
              {saving ? t.common.saving : t.common.save}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2.5 rounded-full bg-[#111B2E] border border-[#F8FAFC]/10 text-sm font-semibold text-[#B4C0D4] hover:text-[#F8FAFC] min-h-[44px]"
            >
              {t.common.cancel}
            </button>
          </div>
        </form>
      )}

      {clubs.length > 0 && players.length > 0 && (
        <div className="flex items-center gap-3">
          <label htmlFor="filter-players-club" className="text-xs font-medium text-[#7A89A3]">
            {t.admin.quickStats.filterClub}
          </label>
          <select
            id="filter-players-club"
            value={filterClubId}
            onChange={(e) => setFilterClubId(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-[#0B1220] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[40px]"
          >
            <option value="ALL">{t.common.all}</option>
            {clubs.map((club) => (
              <option key={club.id} value={club.id}>
                {club.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {visiblePlayers.length === 0 ? (
        <div className="wfcl-surface rounded-2xl p-10 text-center text-sm text-[#B4C0D4]">
          {t.admin.players.empty}
        </div>
      ) : (
        <div className="wfcl-surface rounded-2xl divide-y divide-[#F8FAFC]/[0.08]">
          {visiblePlayers.map((player) => {
            const club = clubMap.get(player.clubId);
            return (
              <div
                key={player.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <AvatarMedia src={player.photoUrl} name={player.name} size="md" />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[#F8FAFC] truncate">
                        {player.name}
                      </span>
                      <PositionTag position={player.position} compact />
                      {player.shirtNumber !== null && (
                        <span className="font-mono-tabular text-xs text-[#7A89A3]">
                          #{player.shirtNumber}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#7A89A3] font-mono-tabular flex flex-wrap items-center gap-2">
                      <span className="font-body text-[#B4C0D4]">
                        {club?.name ?? t.common.noClub}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>G: {player.goals}</span>
                      <span>A: {player.assists}</span>
                      <span>GW: {player.gamesPlayed}</span>
                      {['GK', 'DEF', 'ALL'].includes(player.position) && <span>CS: {player.cleanSheets}</span>}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(player)}
                    aria-label={`${t.common.edit} ${player.name}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#111B2E] border border-[#F8FAFC]/10 text-xs font-semibold text-[#F8FAFC] hover:border-[#FACC15]/50 min-h-[40px]"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.common.edit}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(player)}
                    aria-label={`${t.common.delete} ${player.name}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#111B2E] border border-[#F8FAFC]/10 text-xs font-semibold text-rose-400 hover:border-rose-400/50 min-h-[40px]"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.common.delete}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={t.admin.players.confirmDeleteTitle}
        description={t.admin.players.confirmDeleteDesc}
        confirmLabel={t.common.delete}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
