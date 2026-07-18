/* Line-icon set (stroke-based, inherits currentColor) — replaces all emojis */
const P = {
  briefcase: <><rect x="3" y="7" width="18" height="13" rx="2.5" /><path d="M8 7V5.5A2.5 2.5 0 0 1 10.5 3h3A2.5 2.5 0 0 1 16 5.5V7" /></>,
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5" /></>,
  user: <><circle cx="12" cy="8" r="3.6" /><path d="M4.5 20.5c1.4-3.8 4.2-5.7 7.5-5.7s6.1 1.9 7.5 5.7" /></>,
  pin: <><path d="M12 21s-7-5.7-7-11a7 7 0 0 1 14 0c0 5.3-7 11-7 11z" /><circle cx="12" cy="10" r="2.4" /></>,
  heart: <path d="M12 20.2S4.7 15.6 2.9 11.3A5.1 5.1 0 0 1 12 6.7a5.1 5.1 0 0 1 9.1 4.6C19.3 15.6 12 20.2 12 20.2z" />,
  leaf: <><path d="M5.5 19C5.5 9.5 13 4.5 20 4.5c0 8-4 14.5-13 14.5" /><path d="M5.5 19c2.8-4.8 6.7-7.8 10.5-9.7" /></>,
  droplet: <path d="M12 3.2s6 6.6 6 10.8a6 6 0 0 1-12 0c0-4.2 6-10.8 6-10.8z" />,
  moon: <path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8" /></>,
  sunrise: <><path d="M12 3v4M5.2 7.7l1.7 1.7M18.8 7.7l-1.7 1.7M4.5 16a7.5 7.5 0 0 1 15 0" /><path d="M2.5 19.5h19" /></>,
  flower: <><circle cx="12" cy="12" r="2.6" /><path d="M12 9.4V4.5M14.3 10.7l3.9-2.6M14.3 13.3l3.9 2.6M12 14.6v4.9M9.7 13.3l-3.9 2.6M9.7 10.7 5.8 8.1" /></>,
  bowl: <><path d="M3.5 12h17a8.5 8.5 0 0 1-17 0z" /><path d="M9 8.5C9 7 10 6.5 10 5M14 8.5c0-1.5 1-2 1-3.5" /></>,
  dumbbell: <path d="M6.8 6.8v10.4M17.2 6.8v10.4M3.5 9.2v5.6M20.5 9.2v5.6M6.8 12h10.4" />,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  book: <><path d="M12 5.5C10 4 7 3.5 4 3.5v14.5c3 0 6 .5 8 2 2-1.5 5-2 8-2V3.5c-3 0-6 .5-8 2z" /><path d="M12 5.5V20" /></>,
  balloon: <><ellipse cx="12" cy="8.5" rx="5" ry="6" /><path d="M12 14.5l-.8 1.6h1.6L12 14.5zM12 16.3c.3 1.8-1.2 2.7-1 4.7" /></>,
  zap: <path d="M13 2.5 4.5 14H10l-1 7.5L17.5 10H12l1-7.5z" />,
  sparkle: <path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4L12 3z" />,
  check: <><circle cx="12" cy="12" r="8.5" /><path d="M8 12.2l2.7 2.7L16 9.3" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="16" rx="2.5" /><path d="M3.5 10h17M8 2.8V6M16 2.8V6" /></>,
};

export function Icon({ name, size = 18, className = '', style }) {
  return (
    <svg
      viewBox="0 0 24 24" width={size} height={size}
      fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round"
      className={`icn ${className}`} style={style} aria-hidden="true"
    >
      {P[name] || P.sparkle}
    </svg>
  );
}

/* Smiley faces for mood + sleep, level 1 (sad) → 5 (great) */
const MOUTHS = {
  1: 'M8.4 16.4c1.3-2 5.9-2 7.2 0',
  2: 'M8.7 15.9c1.5-1.1 5.1-1.1 6.6 0',
  3: 'M8.5 15.4h7',
  4: 'M8.7 14.7c1.5 1.4 5.1 1.4 6.6 0',
  5: 'M8 14c1.5 2.5 6.5 2.5 8 0',
};
export function Face({ level = 3, size = 44, className = '' }) {
  return (
    <svg
      viewBox="0 0 24 24" width={size} height={size}
      fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" className={`icn face ${className}`} aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <circle cx="9" cy="9.8" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="9.8" r="1.1" fill="currentColor" stroke="none" />
      <path d={MOUTHS[level] || MOUTHS[3]} />
    </svg>
  );
}
