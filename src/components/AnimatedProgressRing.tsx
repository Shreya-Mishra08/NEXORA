import { useId } from 'react';

interface AnimatedProgressRingProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
}

export function AnimatedProgressRing({
  value,
  size = 84,
  strokeWidth = 7,
  label,
  sublabel,
}: AnimatedProgressRingProps) {
  const gradId = useId();
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="inline-flex items-center gap-3.5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-200 dark:text-emerald-950/80"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-mono text-sm font-bold text-slate-900 dark:text-emerald-200 tabular-nums">
            {clamped}%
          </span>
        </div>
      </div>

      {(label || sublabel) && (
        <div className="min-w-0">
          {label && (
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{label}</p>
          )}
          {sublabel && (
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{sublabel}</p>
          )}
        </div>
      )}
    </div>
  );
}
