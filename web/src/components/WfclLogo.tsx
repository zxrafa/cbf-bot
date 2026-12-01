import React, { useState } from 'react';

export const DEFAULT_WFCL_LOGO_URL = '/assets/cbf-logo.png';

interface WfclLogoProps {
  logoUrl?: string | null;
  alt?: string;
  height?: number;
  className?: string;
}

export function WfclLogo({
  logoUrl,
  alt = 'CBF',
  height = 32,
  className = '',
}: WfclLogoProps) {
  const [customFailed, setCustomFailed] = useState(false);
  const src = logoUrl && !customFailed ? logoUrl : DEFAULT_WFCL_LOGO_URL;

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => {
        if (logoUrl && !customFailed) {
          setCustomFailed(true);
        }
      }}
      style={{ height }}
      className={`w-auto object-contain select-none shrink-0 ${className}`}
    />
  );
}
