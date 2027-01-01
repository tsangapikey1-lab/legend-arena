import React from 'react';

// Bespoke metallic & jewel fantasy RPG SVG emblems — replaces generic OS Unicode emojis.
export function ElementGem({ element, size = 22, className = '' }) {
  const palettes = {
    fire:   { hi: '#fff1f2', mid: '#ef4444', lo: '#7f1d1d', rim: '#f59e0b' },
    water:  { hi: '#eff6ff', mid: '#3b82f6', lo: '#1e3a8a', rim: '#cbd5e1' },
    wind:   { hi: '#fefce8', mid: '#eab308', lo: '#854d0e', rim: '#fde68a' },
    forest: { hi: '#f0fdf4', mid: '#22c55e', lo: '#14532d', rim: '#d97706' },
  };
  const p = palettes[element] || palettes.fire;
  const uid = `eg-${element}`;
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" className={`shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-g`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor={p.hi} />
          <stop offset="45%" stopColor={p.mid} />
          <stop offset="100%" stopColor={p.lo} />
        </radialGradient>
        <linearGradient id={`${uid}-r`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="55%" stopColor={p.rim} />
          <stop offset="100%" stopColor="#5c3a1e" />
        </linearGradient>
      </defs>
      <circle cx="14" cy="14" r="13" fill={`url(#${uid}-r)`} stroke="#3e2410" strokeWidth="1.4" />
      <circle cx="14" cy="14" r="10.4" fill={`url(#${uid}-g)`} stroke="rgba(255,255,255,0.45)" strokeWidth="0.9" />
      {element === 'fire' && (
        <path d="M14 5.6c1.5 3 4.8 4.4 4.8 8.3 0 3.1-2.2 5.4-4.8 5.4s-4.8-2.3-4.8-5.2c0-2.1 1.2-3.8 2.4-4.8-.2 1.6.7 2.5 1.7 2.5.8 0 1.4-.9.7-6.2z" fill="#fef08a" stroke="#7f1d1d" strokeWidth="0.7" />
      )}
      {element === 'water' && (
        <path d="M14 6.2c2.7 3.8 4.6 6.2 4.6 8.6a4.6 4.6 0 0 1-9.2 0c0-2.4 1.9-4.8 4.6-8.6zm-1.6 9.8a2.1 2.1 0 0 0 2.3 1.7" fill="#e0f2fe" stroke="#1e3a8a" strokeWidth="0.8" strokeLinecap="round" />
      )}
      {element === 'wind' && (
        <path d="M7.2 13.2h8.6a2.3 2.3 0 1 0-2-3.4M6.8 16.2h11.2a2.1 2.1 0 1 1-1.8 3.1M8.8 10.2h4.2" fill="none" stroke="#fffbeb" strokeWidth="2" strokeLinecap="round" />
      )}
      {element === 'forest' && (
        <path d="M18.8 8.2c-6.2.2-9.6 3.5-9.8 9.6 6.1-.2 9.6-3.4 9.8-9.6zm-9.4 9.4l5.8-5.6" fill="#dcfce7" stroke="#14532d" strokeWidth="1" strokeLinecap="round" />
      )}
      <ellipse cx="10.5" cy="9.2" rx="2.8" ry="1.4" transform="rotate(-28 10.5 9.2)" fill="rgba(255,255,255,0.55)" />
    </svg>
  );
}

export function StatIcon({ kind, size = 14, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" className={`inline-block shrink-0 ${className}`} aria-hidden="true">
      {kind === 'hp' && (
        <path d="M10 17.4S2.6 12.7 2.6 7.4A4.1 4.1 0 0 1 10 4.9a4.1 4.1 0 0 1 7.4 2.5c0 5.3-7.4 10-7.4 10z" fill="#e11d48" stroke="#881337" strokeWidth="1.3" />
      )}
      {kind === 'atk' && (
        <g stroke="#78350f" strokeWidth="1.1" strokeLinejoin="round">
          <path d="M15.8 3.2l1 1-8.5 8.5-1.6-.4-.4-1.6 8.5-8.5z" fill="#f8fafc" />
          <path d="M4.2 13.8l2-2 2 2-2 2-2-2zm1.5-3.3l3.8 3.8" fill="#f59e0b" strokeWidth="1.3" />
        </g>
      )}
      {kind === 'def' && (
        <path d="M10 2.4l6.4 2.4v4.7c0 4.3-2.7 7.1-6.4 8.5-3.7-1.4-6.4-4.2-6.4-8.5V4.8L10 2.4z" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="1.3" />
      )}
      {kind === 'spd' && (
        <path d="M16.8 4.4c-4.8.4-8.6 3.1-11.2 7.8l3.6-.6-2.4 4 7.2-4.8-2.8.3c2.4-2.1 4.3-4.3 5.6-6.7z" fill="#eab308" stroke="#713f12" strokeWidth="1.1" strokeLinejoin="round" />
      )}
      {kind === 'bolt' && (
        <path d="M11.5 2.2L4.8 11h4.4l-1 6.8 6.9-9h-4.5l.9-6.6z" fill="#f59e0b" stroke="#78350f" strokeWidth="1.1" strokeLinejoin="round" />
      )}
    </svg>
  );
}

export function HudIcon({ kind, size = 14, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" className={`inline-block shrink-0 ${className}`} aria-hidden="true">
      {kind === 'coin' && (
        <g>
          <circle cx="10" cy="10" r="7.6" fill="#fbbf24" stroke="#78350f" strokeWidth="1.4" />
          <circle cx="10" cy="10" r="5.2" fill="none" stroke="#fef08a" strokeWidth="1" />
          <path d="M10 6.8v6.4M8.2 8.6h3.6M8.2 11.4h3.6" stroke="#78350f" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      )}
      {kind === 'fort' && (
        <path d="M4 17V7h2.4v2h1.8V7h3.6v2h1.8V7H16v10H4zm4.4 0v-3.5a1.6 1.6 0 0 1 3.2 0V17" fill="#fcd34d" stroke="#5c3a1e" strokeWidth="1.3" strokeLinejoin="round" />
      )}
      {kind === 'sword' && (
        <g stroke="#5c3a1e" strokeWidth="1.2" strokeLinecap="round">
          <path d="M4 16L15.5 4.5M16 16L4.5 4.5" stroke="#fde68a" strokeWidth="2.1" />
          <path d="M5.5 11.5l3 3M14.5 11.5l-3 3" stroke="#f59e0b" strokeWidth="1.8" />
        </g>
      )}
      {kind === 'card' && (
        <g>
          <rect x="4.2" y="3.2" width="9.5" height="13" rx="1.8" transform="rotate(-8 9 9.7)" fill="#93c5fd" stroke="#1e3a8a" strokeWidth="1.2" />
          <rect x="6.5" y="3.5" width="9.5" height="13" rx="1.8" transform="rotate(6 11.2 10)" fill="#fde68a" stroke="#78350f" strokeWidth="1.2" />
        </g>
      )}
      {kind === 'flag' && (
        <g>
          <path d="M5 3v14" stroke="#fef3c7" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M5.5 3.8l10 3.2-10 3.4z" fill="#ef4444" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
        </g>
      )}
      {kind === 'crown' && (
        <path d="M3 15.5l1.5-8.5 4 3.5L10 5l1.5 5.5 4-3.5 1.5 8.5H3z" fill="#fbbf24" stroke="#78350f" strokeWidth="1.3" strokeLinejoin="round" />
      )}
      {kind === 'cam' && (
        <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="9.2" cy="9.2" r="5.2" />
          <path d="M13.2 13.2L17 17" />
        </g>
      )}
      {kind === 'map' && (
        <path d="M3 5.2l4.6-1.8 4.8 1.8 4.6-1.8v11.4l-4.6 1.8-4.8-1.8L3 16.6V5.2zm4.6-1.8v11.4m4.8-9.6v11.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      )}
      {kind === 'music' && (
        <path d="M8 15.2V5.4l8-1.8v9.8M8 15.2a2.2 2.2 0 1 1-1.5-2.1M16 13.4a2.2 2.2 0 1 1-1.5-2.1" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {kind === 'sound' && (
        <path d="M3.5 8h3.2l4.3-3.5v11L6.7 12H3.5V8zm10.2-1.8a4.5 4.5 0 0 1 0 7.6m2.2-9.8a7.5 7.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {kind === 'mute' && (
        <path d="M3.5 8h3.2l4.3-3.5v11L6.7 12H3.5V8zm9.5-.5l4.5 5m0-5l-4.5 5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {kind === 'scroll' && (
        <path d="M5.5 4h9a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm2.2 3.5h5.6m-5.6 3h5.6m-5.6 3h3.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      )}
      {kind === 'book' && (
        <path d="M3.2 4.8c2.2-.8 4.6-.6 6.8.6 2.2-1.2 4.6-1.4 6.8-.6v10.8c-2.2-.8-4.6-.6-6.8.6-2.2-1.2-4.6-1.4-6.8-.6V4.8zm6.8.6v10.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      )}
      {kind === 'home' && (
        <path d="M3.2 9.8L10 3.8l6.8 6v6.7H12v-4.5H8v4.5H3.2V9.8z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      )}
      {kind === 'zoom' && (
        <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="9" cy="9" r="5.2" />
          <path d="M13 13l4 4M9 6.8v4.4M6.8 9h4.4" />
        </g>
      )}
    </svg>
  );
}

export function StarRow({ count = 1, size = 11 }) {
  return (
    <span className="inline-flex items-center gap-[1px]" aria-label={`${count} 星`}>
      {Array.from({ length: count }, (_, i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
          <polygon
            points="10,1.6 12.6,7 18.5,7.8 14.2,11.9 15.3,17.8 10,15 4.7,17.8 5.8,11.9 1.5,7.8 7.4,7"
            fill="#fde047"
            stroke="#92400e"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}
