export function DumbleBeeLogo({
  className = "size-8",
}: {
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      fill="none"
      className={className}
      aria-label="DumbleBee Logo"
    >
      <defs>
        <linearGradient
          id="db-logo-bg"
          x1="0"
          y1="0"
          x2="128"
          y2="128"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0d1b1e" />
          <stop offset="100%" stopColor="#071012" />
        </linearGradient>
        <linearGradient
          id="db-logo-accent"
          x1="18"
          y1="22"
          x2="110"
          y2="106"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="55%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
        <linearGradient
          id="db-logo-wing"
          x1="40"
          y1="24"
          x2="88"
          y2="56"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>

      <rect width="128" height="128" rx="28" fill="url(#db-logo-bg)" />
      <rect
        x="2"
        y="2"
        width="124"
        height="124"
        rx="26"
        stroke="url(#db-logo-accent)"
        strokeOpacity="0.4"
        strokeWidth="3"
      />

      <path
        d="M64 56 C56 38, 38 28, 34 38 C31 46, 44 55, 64 56 Z"
        fill="url(#db-logo-wing)"
        fillOpacity="0.95"
      />
      <path
        d="M64 56 C72 38, 90 28, 94 38 C97 46, 84 55, 64 56 Z"
        fill="url(#db-logo-wing)"
        fillOpacity="0.95"
      />

      <rect
        x="34"
        y="65"
        width="60"
        height="10"
        rx="5"
        fill="url(#db-logo-accent)"
      />
      <rect
        x="20"
        y="51"
        width="10"
        height="38"
        rx="4"
        fill="url(#db-logo-accent)"
      />
      <rect
        x="31"
        y="45"
        width="11"
        height="50"
        rx="4.5"
        fill="url(#db-logo-accent)"
      />
      <rect
        x="86"
        y="45"
        width="11"
        height="50"
        rx="4.5"
        fill="url(#db-logo-accent)"
      />
      <rect
        x="98"
        y="51"
        width="10"
        height="38"
        rx="4"
        fill="url(#db-logo-accent)"
      />
    </svg>
  );
}
