import React, { useRef } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'motion/react';
import { DEFAULT_WFCL_LOGO_URL } from './WfclLogo';

interface Interactive3DCrestProps {
  logoUrl?: string | null;
  alt: string;
}

export function Interactive3DCrest({ logoUrl, alt }: Interactive3DCrestProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rawGlowX = useMotionValue(50);
  const rawGlowY = useMotionValue(50);

  const rotateX = useSpring(rawRotateX, { stiffness: 180, damping: 22, mass: 0.6 });
  const rotateY = useSpring(rawRotateY, { stiffness: 180, damping: 22, mass: 0.6 });
  const glowX = useSpring(rawGlowX, { stiffness: 160, damping: 24 });
  const glowY = useSpring(rawGlowY, { stiffness: 160, damping: 24 });

  const ambientHalo = useMotionTemplate`radial-gradient(circle at ${glowX}% ${glowY}%, color-mix(in srgb, var(--wfcl-accent) 40%, transparent) 0%, rgba(16, 185, 129, 0.18) 38%, transparent 72%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;

    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    rawRotateY.set((px - 0.5) * 28);
    rawRotateX.set((0.5 - py) * 24);
    rawGlowX.set(px * 100);
    rawGlowY.set(py * 100);
  };

  const handlePointerLeave = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
    rawGlowX.set(50);
    rawGlowY.set(50);
  };

  const src = logoUrl || DEFAULT_WFCL_LOGO_URL;

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ perspective: 1100 }}
      className="relative flex items-center justify-center w-full max-w-[230px] sm:max-w-[340px] aspect-square mx-auto cursor-grab active:cursor-grabbing select-none"
    >
      <motion.div
        aria-hidden="true"
        style={{ background: ambientHalo }}
        className="absolute inset-0 rounded-full blur-2xl opacity-90 pointer-events-none"
      />

      <motion.div
        aria-hidden="true"
        style={{ rotateX, rotateY }}
        className="absolute inset-8 rounded-full border border-[#F8FAFC]/[0.1] pointer-events-none"
      />

      <motion.div
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        className="relative flex items-center justify-center w-[72%] h-[72%]"
      >
        <img
          src={src}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          style={{
            transform: 'translateZ(-26px) scale(1.03)',
            filter: 'blur(18px) brightness(0.12)',
          }}
          className="absolute inset-0 w-full h-full object-contain opacity-80 pointer-events-none"
        />

        <img
          src={src}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          style={{
            transform: 'translateZ(-10px)',
            filter:
              'drop-shadow(0 0 28px color-mix(in srgb, var(--wfcl-accent) 55%, transparent))',
          }}
          className="absolute inset-0 w-full h-full object-contain opacity-75 pointer-events-none"
        />

        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          style={{
            transform: 'translateZ(26px)',
            filter: 'drop-shadow(0 18px 26px rgba(6, 10, 18, 0.72))',
          }}
          className="relative w-full h-full object-contain"
        />
      </motion.div>
    </div>
  );
}
