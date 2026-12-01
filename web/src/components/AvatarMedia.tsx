import React, { useState } from 'react';
import { Shield } from 'lucide-react';

interface AvatarMediaProps {
  src: string | null;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'person' | 'crest';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarMediaProps['size']>, string> = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-24 h-24 text-2xl',
};

function getInitials(name: string, variant: 'person' | 'crest'): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'WF';
  if (variant === 'crest' && parts.length === 1) {
    return parts[0].slice(0, 3).toUpperCase();
  }
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AvatarMedia({
  src,
  name,
  size = 'md',
  variant = 'person',
  className = '',
}: AvatarMediaProps) {
  const [failed, setFailed] = useState(false);
  const shapeClass = variant === 'crest' ? 'rounded-xl' : 'rounded-full';
  const sizeClass = SIZE_CLASSES[size];

  if (src && !failed) {
    return (
      <div
        className={`${sizeClass} ${shapeClass} shrink-0 overflow-hidden bg-[#111B2E] border border-[#F8FAFC]/10 flex items-center justify-center ${className}`}
      >
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={
            variant === 'crest'
              ? 'w-full h-full object-contain p-1'
              : 'w-full h-full object-cover'
          }
        />
      </div>
    );
  }

  return (
    <div
      aria-label={name}
      className={`${sizeClass} ${shapeClass} shrink-0 bg-[#111B2E] border border-[#F8FAFC]/10 flex items-center justify-center font-display font-bold tracking-wider text-[#F8FAFC] select-none ${className}`}
    >
      {variant === 'crest' && !name.trim() ? (
        <Shield className="w-1/2 h-1/2 text-[#7A89A3]" aria-hidden="true" />
      ) : (
        getInitials(name, variant)
      )}
    </div>
  );
}
