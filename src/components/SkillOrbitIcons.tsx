export function JavaIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M8.5 17.5C6.5 18.2 9.5 19.8 14.5 19.2C16.2 19 17.4 18.5 17.4 18.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M7 14C7 14 14 14.6 16.5 13.4C18 12.6 18 10.6 16 10.6H7V14Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M11.5 3.5C12.5 5 10.2 6.3 11.4 8.2M14.2 4.2C15 5.4 13.2 6.5 14.2 8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PythonIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M12 3.5C8.8 3.5 9 5.2 9 6.6V8.5H15V9.5H7.2C5.2 9.5 4 10.9 4 13.1C4 15.3 5 16.7 7 16.7H8.5V14.7C8.5 12.7 10 11.5 12 11.5H15.2C16.8 11.5 18 10.3 18 8.7V6.3C18 4.6 15.6 3.5 12 3.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M12 20.5C15.2 20.5 15 18.8 15 17.4V15.5H9V14.5H16.8C18.8 14.5 20 13.1 20 10.9C20 8.7 19 7.3 17 7.3H15.5V9.3C15.5 11.3 14 12.5 12 12.5H8.8C7.2 12.5 6 13.7 6 15.3V17.7C6 19.4 8.4 20.5 12 20.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="10.2" cy="6" r="0.9" fill="currentColor" />
      <circle cx="13.8" cy="18" r="0.9" fill="currentColor" />
    </svg>
  );
}

export function ReactIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="2" fill="currentColor" />
      <ellipse cx="12" cy="12" rx="9" ry="3.6" stroke="currentColor" strokeWidth="1.4" />
      <ellipse
        cx="12"
        cy="12"
        rx="9"
        ry="3.6"
        transform="rotate(60 12 12)"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <ellipse
        cx="12"
        cy="12"
        rx="9"
        ry="3.6"
        transform="rotate(-60 12 12)"
        stroke="currentColor"
        strokeWidth="1.4"
      />
    </svg>
  );
}

export function SqlIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <ellipse cx="12" cy="6.5" rx="7" ry="2.8" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M5 6.5V12C5 13.5 8.1 14.8 12 14.8C15.9 14.8 19 13.5 19 12V6.5"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M5 12V17.5C5 19 8.1 20.3 12 20.3C15.9 20.3 19 19 19 17.5V12"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}
