import React, { useState } from 'react';
import { Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { ConfirmModal } from '../../components/ConfirmModal';
import { ImageUploadField } from '../../components/ImageUploadField';
import { useWfcl } from '../../context/WfclContext';
import { useI18n } from '../../i18n';
import type { NewsCategory, NewsItem } from '../../types/wfcl';

interface NewsFormState {
  id?: string;
  title: string;
  summary: string;
  content: string;
  category: NewsCategory;
  featured: boolean;
  coverImageUrl: string | null;
  authorName: string;
}

export function AdminNewsTab() {
  const { news, currentAdmin, saveNews, deleteNews } = useWfcl();
  const { t, formatDate } = useI18n();

  const emptyForm = (): NewsFormState => ({
    title: '',
    summary: '',
    content: '',
    category: 'news',
    featured: false,
    coverImageUrl: null,
    authorName: currentAdmin?.displayName ?? 'CBF',
  });

  const [form, setForm] = useState<NewsFormState>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<NewsItem | null>(null);

  const startCreate = () => {
    setForm(emptyForm());
    setShowForm(true);
  };

  const startEdit = (item: NewsItem) => {
    setForm({
      id: item.id,
      title: item.title,
      summary: item.summary,
      content: item.content,
      category: item.category,
      featured: item.featured,
      coverImageUrl: item.coverImageUrl,
      authorName: item.authorName,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) return;
    setSaving(true);
    try {
      await saveNews(form);
      setShowForm(false);
      setForm(emptyForm());
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteNews(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
          {t.admin.news.title}
        </h2>
        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F8FAFC] text-[#060A12] font-bold text-sm hover:bg-[#FEF08A] transition-colors min-h-[44px]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t.admin.news.newArticle}</span>
        </button>
      </header>

      {showForm && (
        <form onSubmit={handleSubmit} className="wfcl-surface rounded-2xl p-6 space-y-5">
          <h3 className="font-display text-xl font-bold text-[#F8FAFC]">
            {form.id ? t.admin.news.editArticle : t.admin.news.newArticle}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor="news-title" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.news.fieldTitle} *
              </label>
              <input
                id="news-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="news-category" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.news.fieldCategory}
              </label>
              <select
                id="news-category"
                value={form.category}
                onChange={(e) =>
                  setForm((p) => ({ ...p, category: e.target.value as NewsCategory }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
              >
                <option value="news">{t.news.categoryNews}</option>
                <option value="official">{t.news.categoryOfficial}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor="news-summary" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.news.fieldSummary}
              </label>
              <input
                id="news-summary"
                type="text"
                value={form.summary}
                onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="news-author" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.news.fieldAuthor}
              </label>
              <input
                id="news-author"
                type="text"
                value={form.authorName}
                onChange={(e) => setForm((p) => ({ ...p, authorName: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="news-content" className="block text-xs font-medium text-[#B4C0D4]">
              {t.admin.news.fieldContent} *
            </label>
            <textarea
              id="news-content"
              rows={6}
              required
              value={form.content}
              onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC]"
            />
          </div>

          <ImageUploadField
            label={t.admin.news.fieldCover}
            value={form.coverImageUrl}
            onChange={(url) => setForm((p) => ({ ...p, coverImageUrl: url }))}
            kind="banner"
            previewAspect="wide"
          />

          <label className="inline-flex items-center gap-2.5 text-sm text-[#F8FAFC] cursor-pointer">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))}
              className="w-4 h-4 accent-[var(--wfcl-accent)] rounded"
            />
            <span>{t.admin.news.fieldFeatured}</span>
          </label>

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

      {news.length === 0 ? (
        <div className="wfcl-surface rounded-2xl p-10 text-center text-sm text-[#B4C0D4]">
          {t.admin.news.empty}
        </div>
      ) : (
        <div className="wfcl-surface rounded-2xl divide-y divide-[#F8FAFC]/[0.08]">
          {news.map((item) => (
            <div
              key={item.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4 min-w-0">
                {item.coverImageUrl && (
                  <img
                    src={item.coverImageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-20 h-14 rounded-lg object-cover shrink-0 border border-[#F8FAFC]/10"
                  />
                )}
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#7A89A3]">
                    <span
                      className={
                        item.category === 'official'
                          ? 'font-semibold text-[#FACC15]'
                          : 'font-semibold text-[var(--wfcl-accent)]'
                      }
                    >
                      {item.category === 'official'
                        ? t.news.categoryOfficial
                        : t.news.categoryNews}
                    </span>
                    {item.featured && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#FACC15] font-semibold">
                          <Star className="w-3 h-3" aria-hidden="true" />
                          {t.news.featuredTag}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{formatDate(item.publishedAt)}</span>
                  </div>
                  <div className="font-semibold text-sm text-[#F8FAFC] truncate">{item.title}</div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  aria-label={`${t.common.edit} ${item.title}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#111B2E] border border-[#F8FAFC]/10 text-xs font-semibold text-[#F8FAFC] hover:border-[#FACC15]/50 min-h-[40px]"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.common.edit}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  aria-label={`${t.common.delete} ${item.title}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#111B2E] border border-[#F8FAFC]/10 text-xs font-semibold text-rose-400 hover:border-rose-400/50 min-h-[40px]"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.common.delete}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={t.admin.news.confirmDeleteTitle}
        description={t.admin.news.confirmDeleteDesc}
        confirmLabel={t.common.delete}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
