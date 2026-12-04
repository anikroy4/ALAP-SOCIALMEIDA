const ICON_SIZES = {
  sm: 'h-7 w-7',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
};

const TEXT_SIZES = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-xl',
};

export default function AlapLogo({
  size = 'md',
  showWordmark = true,
  hideWordmarkOnMobile = false,
  className = '',
}) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-2.5 select-none ${className}`}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={`${ICON_SIZES[size] || ICON_SIZES.md} shrink-0`}
      >
        <rect width="64" height="64" rx="18" className="fill-ink" />
        <path
          d="M17 31C17 22.7157 23.7157 16 32 16C40.2843 16 47 22.7157 47 31C47 39.2843 40.2843 46 32 46H21.2L15.5 49.5L17.4 42.2C17.14 38.75 17 34.95 17 31Z"
          className="fill-card opacity-12"
        />
        <path
          d="M23.5 42.5L31.1 21.5H33.3L40.9 42.5H36.8L35.2 37.7H29.1L27.5 42.5H23.5ZM30.2 34.4H34.1L32.15 27.9L30.2 34.4Z"
          className="fill-card"
        />
        <circle cx="45.5" cy="18.5" r="5" className="fill-accent" />
      </svg>

      {showWordmark && (
        <span
          className={`font-display font-extrabold tracking-tight text-ink ${
            TEXT_SIZES[size] || TEXT_SIZES.md
          } ${hideWordmarkOnMobile ? 'hidden sm:inline' : ''}`}
        >
          alap
        </span>
      )}
    </span>
  );
}
