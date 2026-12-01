import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Search, Shield, Users } from 'lucide-react';
import { AvatarMedia } from '../components/AvatarMedia';
import { useWfcl } from '../context/WfclContext';
import { useI18n } from '../i18n';
import type { PublicPage } from '../types/wfcl';

interface ClubsPageProps {
  onNavigate: (page: PublicPage) => void;
}

export function ClubsPage({ onNavigate }: ClubsPageProps) {
  const { clubs, players, currentAdmin } = useWfcl();
  const { t } = useI18n();
  const [query, setQuery] = useState('');

  const squadCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const player of players) {
      counts.set(player.clubId, (counts.get(player.clubId) ?? 0) + 1);
    }
    return counts;
  }, [players]);

  const filteredClubs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clubs;
    return clubs.filter(
      (club) =>
        club.name.toLowerCase().includes(q) ||
        club.shortCode.toLowerCase().includes(q) ||
        club.country.toLowerCase().includes(q) ||
        club.managerName.toLowerCase().includes(q)
    );
  }, [clubs, query]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#F8FAFC]/[0.08]">
        <div className="space-y-2">
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight wfcl-sunset-text">
            {t.clubs.title}
          </h1>
          <p className="text-sm sm:text-base text-[#B4C0D4] max-w-2xl">{t.clubs.subtitle}</p>
        </div>

        <div className="relative w-full md:w-80">
          <Search
            className="w-4 h-4 text-[#7A89A3] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.clubs.searchPlaceholder}
            aria-label={t.clubs.searchPlaceholder}
            className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#0B1220] border border-[#F8FAFC]/12 text-sm text-[#F8FAFC] placeholder:text-[#7A89A3] focus:border-[#FACC15]/60 min-h-[44px]"
          />
        </div>
      </header>

      {clubs.length === 0 ? (
        <div className="wfcl-surface rounded-2xl p-12 sm:p-16 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#111B2E] border border-[#F8FAFC]/10 mx-auto flex items-center justify-center text-[#7A89A3]">
            <Shield className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">
              {t.clubs.emptyTitle}
            </h2>
            <p className="text-sm text-[#B4C0D4] leading-relaxed">{t.clubs.emptyDesc}</p>
          </div>
          {currentAdmin && (
            <button
              type="button"
              onClick={() => onNavigate({ name: 'admin', tab: 'clubs' })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F8FAFC] text-[#060A12] font-bold text-sm hover:bg-[#FEF08A] transition-colors min-h-[44px]"
            >
              {t.common.openAdmin}
            </button>
          )}
        </div>
      ) : filteredClubs.length === 0 ? (
        <div className="wfcl-surface rounded-2xl p-10 text-center space-y-2">
          <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">
            {t.clubs.noResultsTitle}
          </h2>
          <p className="text-sm text-[#B4C0D4]">{t.clubs.noResultsDesc}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClubs.map((club, idx) => {
            const count = squadCounts.get(club.id) ?? 0;
            return (
              <motion.article
                key={club.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.34, delay: Math.min(idx * 0.04, 0.25), ease: [0.16, 1, 0.3, 1] }}
                className="wfcl-surface wfcl-card-interactive rounded-2xl overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'club', clubId: club.id })}
                  className="w-full h-full text-left p-6 flex flex-col justify-between gap-6 group"
                >
                  <div className="flex items-start gap-4">
                    <AvatarMedia
                      src={club.crestUrl}
                      name={club.shortCode || club.name}
                      size="lg"
                      variant="crest"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-xs text-[#7A89A3] font-mono-tabular">
                        <span className="text-[#FACC15] font-semibold">
                          {club.shortCode || 'CBF'}
                        </span>
                        {club.country && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate font-body">{club.country}</span>
                          </>
                        )}
                      </div>
                      <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#F8FAFC] group-hover:text-[#FACC15] transition-colors truncate">
                        {club.name}
                      </h2>
                    </div>
                  </div>

                  {/* Manager Row */}
                  <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#F8FAFC]/[0.08]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AvatarMedia
                        src={club.managerPhotoUrl}
                        name={club.managerName || club.name}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] text-[#7A89A3]">{t.clubs.managerLabel}</div>
                        <div className="text-sm font-semibold text-[#F8FAFC] truncate">
                          {club.managerName || '—'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-[#B4C0D4] shrink-0">
                      <Users className="w-3.5 h-3.5 text-[#7A89A3]" aria-hidden="true" />
                      <span className="font-mono-tabular font-semibold text-[#F8FAFC]">{count}</span>
                      <ArrowRight
                        className="w-4 h-4 text-[#7A89A3] group-hover:text-[#FACC15] group-hover:translate-x-0.5 transition-all"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </button>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
