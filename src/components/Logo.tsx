interface LogoProps {
  variant?: 'dark' | 'light';
  className?: string;
}

export function Logo({ variant = 'dark', className = '' }: LogoProps) {
  const isLight = variant === 'light';

  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 sm:gap-2.5 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="h-6 w-6 shrink-0 sm:h-7 sm:w-7"
      >
        <circle
          cx="18"
          cy="18"
          r="16.25"
          stroke={isLight ? '#C8A96B' : '#101D35'}
          strokeWidth="1.25"
          strokeOpacity={isLight ? '0.65' : '0.2'}
        />
        <path
          d="M18 8.5V27.5M12 14.5H24"
          stroke={isLight ? '#C8A96B' : '#101D35'}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="18" cy="14.5" r="1.4" fill="#C8A96B" />
      </svg>
      <span
        className={`font-serif text-[16.5px] font-semibold tracking-[-0.015em] sm:text-[19px] ${
          isLight ? 'text-white' : 'text-[#101D35]'
        }`}
      >
        Lumina Vie <span className={isLight ? 'text-[#C8A96B]' : 'text-[#8E6F35]'}>TV</span>
      </span>
    </span>
  );
}
