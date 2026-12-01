import React from 'react';
import { useI18n } from '../i18n';
import type { PlayerPosition } from '../types/wfcl';

interface PositionTagProps {
  position: PlayerPosition;
  compact?: boolean;
}

const POSITION_STYLES: Record<PlayerPosition, string> = {
  GK: 'text-amber-200 border-amber-300/30 bg-amber-300/10',
  DEF: 'text-stone-200 border-stone-300/25 bg-stone-300/10',
  MID: 'text-[#FACC15] border-[#FACC15]/35 bg-[#FACC15]/10',
  FWD: 'text-[#FF859A] border-[#FACC15]/35 bg-[#FACC15]/12',
  ALL: 'text-emerald-300 border-emerald-400/35 bg-emerald-400/12',
};

export function PositionTag({ position, compact = false }: PositionTagProps) {
  const { t } = useI18n();
  const label = compact ? t.positions.short[position] : t.positions[position];

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono-tabular font-semibold tracking-wide border whitespace-nowrap ${POSITION_STYLES[position]}`}
    >
      {label}
    </span>
  );
}
