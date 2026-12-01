import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Check, Newspaper, Share2 } from 'lucide-react';
import { useWfcl } from '../context/WfclContext';
import { useI18n } from '../i18n';
import type { NewsCategory, PublicPage } from '../types/wfcl';

interface NewsPageProps {
  articleId?: string;
  onNavigate: (page: PublicPage) => void;
}

export function NewsPage({ articleId, onNavigate }: NewsPageProps) {
  const { news, currentAdmin } = useWfcl();
  const { t, formatDate } = useI18n();
  const [filter, setFilter] = useState<'all' | NewsCategory>('all');
  const [copied, setCopied] = useState(false);

  const selectedArticle = useMemo(
    () => (articleId ? news.find((item) => item.id === articleId) ?? null : null),
    [news, articleId]
  );

  const filteredNews = useMemo(() => {
    if (filter === 'all') return news;
    return news.filter((item) => item.category === filter);
  }, [news, filter]);

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted iframe
    }
  };

  if (articleId && selectedArticle) {
    const paragraphs = selectedArticle.content
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    return (
      <motion.article
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'news' })}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#B4C0D4] hover:text-[#F8FAFC] transition-colors min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t.news.backToNews}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyShare}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#111B2E] border border-[#F8FAFC]/12 text-xs font-semibold text-[#F8FAFC] hover:border-[#FACC15]/50 transition-colors min-h-[40px]"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#FACC15]" aria-hidden="true" />
                <span>{t.common.copied}</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-[#B4C0D4]" aria-hidden="true" />
                <span>{t.common.share}</span>
              </>
            )}
          </button>
        </div>

        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#7A89A3]">
            <span
              className={
                selectedArticle.category === 'official'
                  ? 'font-semibold text-[#FACC15]'
                  : 'font-semibold text-[var(--wfcl-accent)]'
              }
            >
              {selectedArticle.category === 'official'
                ? t.news.categoryOfficial
                : t.news.categoryNews}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatDate(selectedArticle.publishedAt)}</span>
            <span aria-hidden="true">·</span>
            <span>
              {t.news.publishedBy} {selectedArticle.authorName}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#F8FAFC] leading-[1.04]">
            {selectedArticle.title}
          </h1>

          <p className="text-lg text-[#B4C0D4] leading-relaxed">{selectedArticle.summary}</p>
        </header>

        {selectedArticle.coverImageUrl && (
          <div className="rounded-2xl overflow-hidden border border-[#F8FAFC]/10 bg-[#0B1220]">
            <img
              src={selectedArticle.coverImageUrl}
              alt={selectedArticle.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[480px] object-cover"
            />
          </div>
        )}

        <div className="wfcl-surface rounded-2xl p-7 sm:p-10">
          <div className="max-w-2xl mx-auto space-y-5 text-base text-[#F8FAFC]/90 leading-[1.82]">
            {paragraphs.length > 0 ? (
              paragraphs.map((para, idx) => (
                <p key={idx} className="whitespace-pre-line">
                  {para}
                </p>
              ))
            ) : (
              <p className="whitespace-pre-line">{selectedArticle.content}</p>
            )}
          </div>
        </div>
      </motion.article>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#F8FAFC]/[0.08]">
        <div className="space-y-2">
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight wfcl-sunset-text">
            {t.news.title}
          </h1>
          <p className="text-sm sm:text-base text-[#B4C0D4] max-w-2xl">{t.news.subtitle}</p>
        </div>

        {/* Interactive Category Segmented Filter */}
        <div
          role="tablist"
          aria-label={t.news.title}
          className="inline-flex items-center p-1 rounded-full bg-[#0B1220] border border-[#F8FAFC]/10 self-start"
        >
          {(
            [
              { id: 'all', label: t.news.filterAll },
              { id: 'news', label: t.news.filterNews },
              { id: 'official', label: t.news.filterOfficial },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`px-4 py-2 text-xs font-semibold rounded-full transition-colors whitespace-nowrap min-h-[38px] ${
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

      {filteredNews.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredNews.map((item, idx) => {
            const isHeroSpan = idx === 0 && filteredNews.length >= 3;
            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, delay: Math.min(idx * 0.05, 0.25), ease: [0.16, 1, 0.3, 1] }}
                className={`wfcl-surface wfcl-card-interactive rounded-2xl overflow-hidden flex flex-col ${
                  isHeroSpan ? 'md:col-span-2' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'news', articleId: item.id })}
                  className="w-full h-full text-left flex flex-col group"
                >
                  {item.coverImageUrl ? (
                    <div
                      className={`${
                        isHeroSpan ? 'h-64' : 'h-48'
                      } w-full overflow-hidden bg-[#111B2E]`}
                    >
                      <img
                        src={item.coverImageUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                      />
                    </div>
                  ) : (
                    <div
                      aria-hidden="true"
                      className="h-[2px] w-full wfcl-sunset-gradient"
                    />
                  )}

                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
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
                            <span className="font-semibold text-[#F8FAFC]">
                              {t.news.featuredTag}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{formatDate(item.publishedAt)}</span>
                      </div>

                      <h2
                        className={`font-display font-extrabold tracking-tight text-[#F8FAFC] group-hover:text-[#FACC15] transition-colors ${
                          isHeroSpan ? 'text-3xl' : 'text-xl'
                        }`}
                      >
                        {item.title}
                      </h2>

                      <p className="text-sm text-[#B4C0D4] leading-relaxed line-clamp-3">
                        {item.summary}
                      </p>
                    </div>

                    <div className="text-xs text-[#7A89A3]">
                      {t.news.publishedBy} {item.authorName}
                    </div>
                  </div>
                </button>
              </motion.article>
            );
          })}
        </div>
      ) : (
        <div className="wfcl-surface rounded-2xl p-12 sm:p-16 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#111B2E] border border-[#F8FAFC]/10 mx-auto flex items-center justify-center text-[#7A89A3]">
            <Newspaper className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">{t.news.emptyTitle}</h2>
            <p className="text-sm text-[#B4C0D4] leading-relaxed">{t.news.emptyDesc}</p>
          </div>
          {currentAdmin && (
            <button
              type="button"
              onClick={() => onNavigate({ name: 'admin', tab: 'news' })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F8FAFC] text-[#060A12] font-bold text-sm hover:bg-[#FEF08A] transition-colors min-h-[44px]"
            >
              {t.common.openAdmin}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
