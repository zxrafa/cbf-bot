import React, { useState } from 'react';
import { Check, Save } from 'lucide-react';
import { useWfcl } from '../../context/WfclContext';
import { useI18n } from '../../i18n';
import type { SocialLinks } from '../../types/wfcl';

export function AdminLinksTab() {
  const { settings, updateSettings } = useWfcl();
  const { t } = useI18n();

  const [leagueName, setLeagueName] = useState(settings.leagueName);
  const [leagueShortName, setLeagueShortName] = useState(settings.leagueShortName);
  const [institutionalText, setInstitutionalText] = useState(settings.institutionalText);
  const [links, setLinks] = useState<SocialLinks>(settings.links);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const updated = await updateSettings({
        leagueName: leagueName.trim() || settings.leagueName,
        leagueShortName: leagueShortName.trim() || settings.leagueShortName,
        institutionalText: institutionalText.trim(),
        links,
      });
      setLinks(updated.links);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
          {t.admin.links.title}
        </h2>
        <p className="text-sm text-[#B4C0D4]">{t.admin.links.subtitle}</p>
      </header>

      <section className="wfcl-surface rounded-2xl p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 space-y-1.5">
            <label htmlFor="league-name" className="block text-xs font-medium text-[#B4C0D4]">
              {t.admin.links.leagueName}
            </label>
            <input
              id="league-name"
              type="text"
              required
              value={leagueName}
              onChange={(e) => setLeagueName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="league-short" className="block text-xs font-medium text-[#B4C0D4]">
              {t.admin.links.leagueShortName}
            </label>
            <input
              id="league-short"
              type="text"
              required
              value={leagueShortName}
              onChange={(e) => setLeagueShortName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm font-display font-bold text-[#F8FAFC] min-h-[44px]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="institutional-text" className="block text-xs font-medium text-[#B4C0D4]">
            {t.admin.links.institutionalText}
          </label>
          <textarea
            id="institutional-text"
            rows={3}
            value={institutionalText}
            onChange={(e) => setInstitutionalText(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC]"
          />
        </div>
      </section>

      <section className="wfcl-surface rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        {(
          [
            {
              key: 'discord',
              label: t.admin.links.discord,
              type: 'url',
              placeholder: 'https://discord.gg/...',
            },
            {
              key: 'instagram',
              label: t.admin.links.instagram,
              type: 'url',
              placeholder: 'https://instagram.com/...',
            },
            {
              key: 'twitter',
              label: t.admin.links.twitter,
              type: 'url',
              placeholder: 'https://x.com/...',
            },
            {
              key: 'youtube',
              label: t.admin.links.youtube,
              type: 'url',
              placeholder: 'https://youtube.com/...',
            },
            {
              key: 'tiktok',
              label: t.admin.links.tiktok,
              type: 'url',
              placeholder: 'https://tiktok.com/...',
            },
            {
              key: 'twitch',
              label: t.admin.links.twitch,
              type: 'url',
              placeholder: 'https://twitch.tv/...',
            },
            {
              key: 'email',
              label: t.admin.links.email,
              type: 'email',
              placeholder: 'contato@wfcl.org',
            },
          ] as const
        ).map((field) => (
          <div key={field.key} className="space-y-1.5">
            <label htmlFor={`link-${field.key}`} className="block text-xs font-medium text-[#B4C0D4]">
              {field.label}
            </label>
            <input
              id={`link-${field.key}`}
              type={field.type}
              placeholder={field.placeholder}
              value={links[field.key]}
              onChange={(e) => setLinks((p) => ({ ...p, [field.key]: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] placeholder:text-[#7A89A3] min-h-[44px]"
            />
          </div>
        ))}
      </section>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F8FAFC] text-[#060A12] font-bold text-sm hover:bg-[#FEF08A] transition-colors disabled:opacity-50 min-h-[44px]"
        >
          <Save className="w-4 h-4" aria-hidden="true" />
          <span>{saving ? t.common.saving : t.admin.links.saveLinks}</span>
        </button>

        {saved && (
          <span role="status" className="inline-flex items-center gap-1.5 text-sm text-[#FACC15]">
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>{t.common.saved}</span>
          </span>
        )}
      </div>
    </form>
  );
}
