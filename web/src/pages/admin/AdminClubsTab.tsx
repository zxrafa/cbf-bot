import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { AvatarMedia } from '../../components/AvatarMedia';
import { ConfirmModal } from '../../components/ConfirmModal';
import { ImageUploadField } from '../../components/ImageUploadField';
import { useWfcl } from '../../context/WfclContext';
import { useI18n } from '../../i18n';
import type { Club } from '../../types/wfcl';

interface ClubFormState {
  id?: string;
  name: string;
  shortCode: string;
  country: string;
  countryCode: string;
  crestUrl: string | null;
  managerName: string;
  managerPhotoUrl: string | null;
  foundedInfo: string;
}

const EMPTY_CLUB_FORM: ClubFormState = {
  name: '',
  shortCode: '',
  country: '',
  countryCode: '',
  crestUrl: null,
  managerName: '',
  managerPhotoUrl: null,
  foundedInfo: '',
};

export function AdminClubsTab() {
  const { clubs, players, saveClub, deleteClub } = useWfcl();
  const { t } = useI18n();

  const [form, setForm] = useState<ClubFormState>(EMPTY_CLUB_FORM);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Club | null>(null);

  const playerCountByClub = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of players) {
      map.set(p.clubId, (map.get(p.clubId) ?? 0) + 1);
    }
    return map;
  }, [players]);

  const startCreate = () => {
    setForm(EMPTY_CLUB_FORM);
    setShowForm(true);
  };

  const startEdit = (club: Club) => {
    setForm({
      id: club.id,
      name: club.name,
      shortCode: club.shortCode,
      country: club.country,
      countryCode: club.countryCode,
      crestUrl: club.crestUrl,
      managerName: club.managerName,
      managerPhotoUrl: club.managerPhotoUrl,
      foundedInfo: club.foundedInfo,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await saveClub(form);
      setShowForm(false);
      setForm(EMPTY_CLUB_FORM);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteClub(deleteTarget.id);
    setDeleteTarget(null);
  };

  const linkedPlayersCount = deleteTarget ? playerCountByClub.get(deleteTarget.id) ?? 0 : 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
          {t.admin.clubs.title}
        </h2>
        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F8FAFC] text-[#060A12] font-bold text-sm hover:bg-[#FEF08A] transition-colors min-h-[44px]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t.admin.clubs.newClub}</span>
        </button>
      </header>

      {showForm && (
        <form onSubmit={handleSubmit} className="wfcl-surface rounded-2xl p-6 space-y-5">
          <h3 className="font-display text-xl font-bold text-[#F8FAFC]">
            {form.id ? t.admin.clubs.editClub : t.admin.clubs.newClub}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor="club-name" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.clubs.fieldName} *
              </label>
              <input
                id="club-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="club-short" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.clubs.fieldShortCode} *
              </label>
              <input
                id="club-short"
                type="text"
                maxLength={4}
                required
                value={form.shortCode}
                onChange={(e) =>
                  setForm((p) => ({ ...p, shortCode: e.target.value.toUpperCase() }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm font-mono-tabular uppercase text-[#F8FAFC] min-h-[44px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="club-country" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.clubs.fieldCountry}
              </label>
              <input
                id="club-country"
                type="text"
                value={form.country}
                onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="club-iso" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.clubs.fieldCountryCode}
              </label>
              <input
                id="club-iso"
                type="text"
                maxLength={2}
                value={form.countryCode}
                onChange={(e) =>
                  setForm((p) => ({ ...p, countryCode: e.target.value.toUpperCase() }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm font-mono-tabular uppercase text-[#F8FAFC] min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="club-founded" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.clubs.fieldFounded}
              </label>
              <input
                id="club-founded"
                type="text"
                value={form.foundedInfo}
                onChange={(e) => setForm((p) => ({ ...p, foundedInfo: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="club-manager-name" className="block text-xs font-medium text-[#B4C0D4]">
              {t.admin.clubs.fieldManagerName}
            </label>
            <input
              id="club-manager-name"
              type="text"
              value={form.managerName}
              onChange={(e) => setForm((p) => ({ ...p, managerName: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ImageUploadField
              label={t.admin.clubs.fieldCrest}
              value={form.crestUrl}
              onChange={(url) => setForm((p) => ({ ...p, crestUrl: url }))}
              kind="crest"
            />
            <ImageUploadField
              label={t.admin.clubs.fieldManagerPhoto}
              value={form.managerPhotoUrl}
              onChange={(url) => setForm((p) => ({ ...p, managerPhotoUrl: url }))}
              kind="photo"
            />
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

      {clubs.length === 0 ? (
        <div className="wfcl-surface rounded-2xl p-10 text-center text-sm text-[#B4C0D4]">
          {t.admin.clubs.empty}
        </div>
      ) : (
        <div className="wfcl-surface rounded-2xl divide-y divide-[#F8FAFC]/[0.08]">
          {clubs.map((club) => {
            const count = playerCountByClub.get(club.id) ?? 0;
            return (
              <div
                key={club.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <AvatarMedia
                    src={club.crestUrl}
                    name={club.shortCode || club.name}
                    size="md"
                    variant="crest"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-semibold text-sm text-[#F8FAFC] truncate">
                      {club.name}{' '}
                      <span className="font-mono-tabular text-xs text-[#FACC15]">
                        ({club.shortCode})
                      </span>
                    </div>
                    <div className="text-xs text-[#7A89A3] flex flex-wrap items-center gap-2">
                      {club.country && <span>{club.country}</span>}
                      {club.managerName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {t.clubs.managerLabel}: {club.managerName}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {count} {count === 1 ? t.clubs.squadCountSingular : t.clubs.squadCount}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(club)}
                    aria-label={`${t.common.edit} ${club.name}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#111B2E] border border-[#F8FAFC]/10 text-xs font-semibold text-[#F8FAFC] hover:border-[#FACC15]/50 min-h-[40px]"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.common.edit}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(club)}
                    aria-label={`${t.common.delete} ${club.name}`}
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
        title={t.admin.clubs.confirmDeleteTitle}
        description={
          linkedPlayersCount > 0
            ? `${t.admin.clubs.confirmDeleteDesc} (${linkedPlayersCount} ${t.admin.clubs.linkedPlayersWarning})`
            : t.admin.clubs.confirmDeleteDesc
        }
        confirmLabel={t.common.delete}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
