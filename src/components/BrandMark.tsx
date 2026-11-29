export function BrandOrbitalIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="skillorbit-emerald" x1="3" y1="3" x2="29" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
      </defs>
      <circle
        cx="16"
        cy="16"
        r="11.5"
        stroke="url(#skillorbit-emerald)"
        strokeWidth="1.9"
        strokeDasharray="46 14"
      />
      <ellipse
        cx="16"
        cy="16"
        rx="13.5"
        ry="5.2"
        transform="rotate(-28 16 16)"
        stroke="url(#skillorbit-emerald)"
        strokeWidth="1.5"
        strokeOpacity="0.85"
      />
      <circle cx="16" cy="16" r="3.4" fill="url(#skillorbit-emerald)" />
      <circle cx="25.5" cy="9.5" r="1.6" fill="#22D3EE" />
    </svg>
  );
}
