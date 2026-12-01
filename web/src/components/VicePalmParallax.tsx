import React from 'react';
import { motion, useScroll, useTransform } from 'motion/react';

export function VicePalmParallax() {
  const { scrollY } = useScroll();
  const leftX = useTransform(scrollY, [0, 600], [0, -40]);
  const rightX = useTransform(scrollY, [0, 600], [0, 40]);
  const archY = useTransform(scrollY, [0, 600], [0, 48]);
  const archOpacity = useTransform(scrollY, [0, 500], [0.28, 0.06]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Left Brazilian Stadium Floodlight Truss & Pitch Geometry */}
      <motion.svg
        style={{ x: leftX, y: archY, opacity: archOpacity }}
        viewBox="0 0 380 480"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute -left-14 bottom-0 h-[78%] w-auto max-w-[42vw]"
      >
        <path
          d="M-20 480 C40 310, 120 175, 250 75 L268 88 C142 186, 66 318, 12 480 Z"
          fill="#060A12"
        />
        <path
          d="M12 480 C76 330, 152 212, 268 118"
          stroke="rgba(250, 204, 21, 0.26)"
          strokeWidth="1.5"
        />
        <circle cx="240" cy="96" r="64" stroke="rgba(16, 185, 129, 0.16)" strokeWidth="1" />
        <polygon
          points="80,380 155,330 230,380 155,430"
          stroke="rgba(250, 204, 21, 0.14)"
          strokeWidth="1.2"
          fill="rgba(0, 39, 118, 0.18)"
        />
      </motion.svg>

      {/* Right Stadium Arena Canopy & Tactical Arc */}
      <motion.svg
        style={{ x: rightX, y: archY, opacity: archOpacity }}
        viewBox="0 0 420 520"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute -right-16 bottom-0 h-[84%] w-auto max-w-[46vw]"
      >
        <path
          d="M440 520 C376 340, 294 198, 158 84 L138 98 C270 208, 348 348, 408 520 Z"
          fill="#060A12"
        />
        <path
          d="M402 520 C338 360, 258 232, 138 134"
          stroke="rgba(250, 204, 21, 0.24)"
          strokeWidth="1.5"
        />
        <path
          d="M190 520 A 145 145 0 0 1 395 360"
          stroke="rgba(16, 185, 129, 0.18)"
          strokeWidth="1.4"
        />
      </motion.svg>
    </div>
  );
}
