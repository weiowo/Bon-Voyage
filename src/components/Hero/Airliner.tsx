import React from 'react';

/** Top-down airliner, nose pointing right, with shading and engine contrails. */
interface AirlinerProps {
  className?: string;
  contrail?: boolean;
}

export default function Airliner({ className, contrail = true }: AirlinerProps) {
  return (
    <svg viewBox="-260 0 380 100" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="airliner-hull" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#eef1f6" />
          <stop offset="1" stopColor="#b9c2d2" />
        </linearGradient>
        <linearGradient id="airliner-wing" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c9d1df" />
          <stop offset="1" stopColor="#f4f6fa" />
        </linearGradient>
        <linearGradient id="airliner-stripe" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--holo-a)" />
          <stop offset="0.5" stopColor="var(--holo-b)" />
          <stop offset="1" stopColor="var(--holo-c)" />
        </linearGradient>
        <linearGradient id="airliner-trail" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="white" stopOpacity="0.9" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <filter id="airliner-shadow" x="-20%" y="-40%" width="140%" height="180%">
          <feDropShadow dx="6" dy="10" stdDeviation="5" floodColor="#1b1f3b" floodOpacity="0.35" />
        </filter>
      </defs>

      {contrail && (
        <g opacity="0.85">
          <rect x="-255" y="24.5" width="300" height="3" rx="1.5" fill="url(#airliner-trail)" />
          <rect x="-255" y="72.5" width="300" height="3" rx="1.5" fill="url(#airliner-trail)" />
        </g>
      )}

      <g filter="url(#airliner-shadow)">
        {/* Wings */}
        <path d="M66 43 L44 6 Q42 2 47 2 L55 2 L86 43 Z" fill="url(#airliner-wing)" stroke="#aab3c4" strokeWidth="0.6" />
        <path d="M66 57 L44 94 Q42 98 47 98 L55 98 L86 57 Z" fill="url(#airliner-wing)" stroke="#aab3c4" strokeWidth="0.6" />
        {/* Engines */}
        <rect x="52" y="21" width="16" height="7" rx="3.5" fill="#d6dce7" stroke="#9aa4b6" strokeWidth="0.6" />
        <rect x="52" y="72" width="16" height="7" rx="3.5" fill="#d6dce7" stroke="#9aa4b6" strokeWidth="0.6" />
        {/* Tailplane and fin */}
        <path d="M20 45 L6 30 Q5 27 9 27 L14 27 L32 45 Z" fill="url(#airliner-wing)" stroke="#aab3c4" strokeWidth="0.6" />
        <path d="M20 55 L6 70 Q5 73 9 73 L14 73 L32 55 Z" fill="url(#airliner-wing)" stroke="#aab3c4" strokeWidth="0.6" />
        {/* Fuselage */}
        <path
          d="M4 50 C4 46.5 8 44 16 44 L98 44 C108 44 116 46.5 119 50 C116 53.5 108 56 98 56 L16 56 C8 56 4 53.5 4 50 Z"
          fill="url(#airliner-hull)"
          stroke="#9aa4b6"
          strokeWidth="0.6"
        />
        <rect x="14" y="49" width="88" height="2" rx="1" fill="url(#airliner-stripe)" />
        <path d="M6 49 Q2 50 6 51 L14 50.8 L14 49.2 Z" fill="url(#airliner-stripe)" />
        {/* Cockpit */}
        <path d="M108 47.6 Q114 48.6 115.5 50 Q114 51.4 108 52.4 Q109.5 50 108 47.6 Z" fill="#263247" />
      </g>
    </svg>
  );
}
