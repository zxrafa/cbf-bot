import React, { useState } from 'react';
import { Check, RotateCcw, Save, Sparkles } from 'lucide-react';
import { ImageUploadField } from '../../components/ImageUploadField';
import { DEFAULT_WFCL_LOGO_URL, WfclLogo } from '../../components/WfclLogo';
import { useWfcl } from '../../context/WfclContext';
import { isValidHexColor } from '../../db/crypto';
import { useI18n } from '../../i18n';

const CURATED_ACCENTS = [
  { name: 'Ouro Canarinho', hex: '#FACC15', warm: '#10B981' },
  { name: 'Verde Seleção', hex: '#10B981', warm: '#FACC15' },
  { name: 'Azul Ordem', hex: '#3B82F6', warm: '#FACC15' },
  { name: 'Âmbar Taça', hex: '#F59E0B', warm: '#10B981' },
] as const;

export function AdminThemeTab() {
  const { settings, updateSettings, resetThemeToDefault } = useWfcl();
  const { t } = useI18n();

  const [accentHex, setAccentHex] = useState<string>(settings.theme.primaryPink);
  const [logoUrl, setLogoUrl] = useState<string | null>(settings.logoUrl);
  const [heroBannerUrl, setHeroBannerUrl] = useState<string | null>(settings.heroBannerUrl);
  const [heroTitle, setHeroTitle] = useState(settings.heroTitle);
  const [heroSubtitle, setHeroSubtitle] = useState(settings.heroSubtitle);
  const [saving, setSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const safeAccent = isValidHexColor(accentHex) ? accentHex : settings.theme.primaryPink;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedFeedback(false);
    try {
      const matched = CURATED_ACCENTS.find(
        (swatch) => swatch.hex.toLowerCase() === safeAccent.toLowerCase()
      );
      await updateSettings({
        theme: {
          ...settings.theme,
          primaryPink: safeAccent,
          accentBlue: matched ? matched.warm : settings.theme.accentBlue,
        },
        logoUrl,
        heroBannerUrl,
        heroTitle: heroTitle.trim() || settings.heroTitle,
        heroSubtitle: heroSubtitle.trim(),
      });
      setAccentHex(safeAccent);
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    const updated = await resetThemeToDefault();
    setAccentHex(updated.theme.primaryPink);
    setLogoUrl(updated.logoUrl);
    setHeroBannerUrl(updated.heroBannerUrl);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
            {t.admin.theme.title}
          </h2>
          <p className="text-sm text-[#B4C0D4]">{t.admin.theme.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#111B2E] border border-[#F8FAFC]/12 text-xs font-semibold text-[#B4C0D4] hover:text-[#F8FAFC] min-h-[40px] self-start transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.common.reset}</span>
        </button>
      </header>

      {/* Instant Visual Preview */}
      <section className="rounded-2xl overflow-hidden border border-[#F8FAFC]/12 relative">
        <div
          className="relative p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
          style={{
            background: heroBannerUrl
              ? `linear-gradient(120deg, rgba(6, 10, 18,0.88), rgba(6, 10, 18,0.52)), url(${heroBannerUrl}) center/cover`
              : `radial-gradient(circle at 80% 35%, ${safeAccent}40 0%, rgba(0, 39, 118,0.75) 45%, #060A12 100%)`,
          }}
        >
          <div className="space-y-2 max-w-md">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#FACC15]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Preview</span>
            </div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[#F8FAFC] leading-none">
              {heroTitle || settings.heroTitle}
            </div>
            <p className="text-xs text-[#CBD5E1] line-clamp-2">
              {heroSubtitle || settings.heroSubtitle}
            </p>
          </div>
          <div className="shrink-0 flex items-center justify-center">
            <WfclLogo
              logoUrl={logoUrl}
              height={54}
              className="drop-shadow-[0_10px_28px_rgba(250, 204, 21,0.28)]"
            />
          </div>
        </div>
        <div
          aria-hidden="true"
          className="h-[3px] w-full"
          style={{
            background: `linear-gradient(90deg, ${safeAccent} 0%, #10B981 100%)`,
          }}
        />
      </section>

      {/* Primary Accent Swatches + Custom Color Picker */}
      <section className="wfcl-surface rounded-2xl p-6 space-y-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7A89A3]">
          {t.admin.theme.colorsTitle}
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {CURATED_ACCENTS.map((swatch) => {
            const active = safeAccent.toLowerCase() === swatch.hex.toLowerCase();
            return (
              <button
                key={swatch.hex}
                type="button"
                onClick={() => setAccentHex(swatch.hex)}
                className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 min-h-[54px] ${
                  active
                    ? 'bg-[#111B2E] border-[#F8FAFC]/50 shadow-[0_0_0_1px_rgba(248, 250, 252,0.25)]'
                    : 'bg-[#111B2E]/60 border-[#F8FAFC]/10 hover:border-[#F8FAFC]/25'
                }`}
              >
                <span
                  className="w-7 h-7 rounded-full shrink-0 border border-white/20"
                  style={{
                    background: `linear-gradient(135deg, ${swatch.hex}, ${swatch.warm})`,
                  }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#F8FAFC] truncate">{swatch.name}</div>
                  <div className="text-[11px] font-mono-tabular text-[#7A89A3]">{swatch.hex}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <label htmlFor="accent-hex-input" className="text-xs font-medium text-[#B4C0D4]">
            {t.admin.theme.primaryPink}:
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              aria-label={t.admin.theme.primaryPink}
              value={safeAccent}
              onChange={(e) => setAccentHex(e.target.value)}
              className="w-10 h-10 rounded-lg bg-[#111B2E] border border-[#F8FAFC]/15 cursor-pointer p-1 shrink-0"
            />
            <input
              id="accent-hex-input"
              type="text"
              value={accentHex}
              onChange={(e) => setAccentHex(e.target.value)}
              className="w-32 px-3 py-2 rounded-lg bg-[#111B2E] border border-[#F8FAFC]/10 text-sm font-mono-tabular text-[#F8FAFC] min-h-[40px]"
            />
          </div>
        </div>
      </section>

      {/* Logo, Hero Background & Copy */}
      <section className="wfcl-surface rounded-2xl p-6 space-y-6">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7A89A3]">
          {t.admin.theme.brandingTitle}
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ImageUploadField
            label={t.admin.theme.logoLabel}
            value={logoUrl}
            onChange={setLogoUrl}
            kind="logo"
            fallbackPreviewUrl={DEFAULT_WFCL_LOGO_URL}
            hint={logoUrl ? t.common.uploadHint : t.admin.theme.logoFallbackHint}
          />

          <ImageUploadField
            label={t.admin.theme.bannerLabel}
            value={heroBannerUrl}
            onChange={setHeroBannerUrl}
            kind="banner"
            previewAspect="wide"
            hint={heroBannerUrl ? t.common.uploadHint : t.admin.theme.bannerFallbackHint}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 pt-4 border-t border-[#F8FAFC]/[0.08]">
          <div className="space-y-1.5">
            <label htmlFor="hero-title" className="block text-xs font-medium text-[#B4C0D4]">
              {t.admin.theme.heroTitleLabel}
            </label>
            <input
              id="hero-title"
              type="text"
              value={heroTitle}
              onChange={(e) => setHeroTitle(e.target.value)}
              required
              className="w-full px-4 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="hero-subtitle" className="block text-xs font-medium text-[#B4C0D4]">
              {t.admin.theme.heroSubtitleLabel}
            </label>
            <textarea
              id="hero-subtitle"
              rows={2}
              value={heroSubtitle}
              onChange={(e) => setHeroSubtitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC]"
            />
          </div>
        </div>
      </section>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F8FAFC] text-[#060A12] font-bold text-sm hover:bg-[#FEF08A] transition-colors disabled:opacity-50 min-h-[44px]"
        >
          <Save className="w-4 h-4" aria-hidden="true" />
          <span>{saving ? t.common.saving : t.admin.theme.saveTheme}</span>
        </button>

        {savedFeedback && (
          <span role="status" className="inline-flex items-center gap-1.5 text-sm text-[#FACC15]">
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>{t.common.saved}</span>
          </span>
        )}
      </div>
    </form>
  );
}
