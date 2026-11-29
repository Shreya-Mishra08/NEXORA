export function BrandOrbitalIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="nexora-orbital-grad" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="55%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#22D3EE" />
        </linearGradient>
        <linearGradient id="nexora-n-grad" x1="11" y1="10" x2="25" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A7F3D0" />
          <stop offset="50%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#22D3EE" />
        </linearGradient>
      </defs>
      {/* Subtle outer orbital arc */}
      <circle
        cx="18"
        cy="18"
        r="14.2"
        stroke="url(#nexora-orbital-grad)"
        strokeWidth="1.35"
        strokeOpacity="0.45"
        strokeDasharray="62 18"
      />
      {/* Tilted elliptical orbit */}
      <ellipse
        cx="18"
        cy="18"
        rx="15.2"
        ry="6.1"
        transform="rotate(-26 18 18)"
        stroke="url(#nexora-orbital-grad)"
        strokeWidth="1.5"
        strokeOpacity="0.88"
      />
      {/* Precision geometric "N" monogram */}
      <path
        d="M12.2 24.5V11.5L23.8 24.5V11.5"
        stroke="url(#nexora-n-grad)"
        strokeWidth="2.55"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Orbital satellite beacon */}
      <circle cx="29.4" cy="12.2" r="2.1" fill="#22D3EE" />
    </svg>
  );
}
