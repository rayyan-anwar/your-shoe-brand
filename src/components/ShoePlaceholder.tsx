type Props = { className?: string; label?: string };

/** Branded visual fallback for catalogue entries without an uploaded product photograph. */
export default function ShoePlaceholder({ className = "", label = "Footwear image unavailable" }: Props) {
  return (
    <div className={`shoe-image-placeholder ${className}`} role="img" aria-label={label}>
      <svg viewBox="0 0 640 420" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="shoe-metal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f4e5c0" />
            <stop offset=".48" stopColor="#c6a568" />
            <stop offset="1" stopColor="#80653b" />
          </linearGradient>
          <linearGradient id="shoe-upper" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#343b47" />
            <stop offset="1" stopColor="#111720" />
          </linearGradient>
        </defs>
        <ellipse cx="320" cy="340" rx="235" ry="24" fill="#000" opacity=".32" />
        <path d="M100 276c42-8 73-28 100-64l46-70c8-12 25-15 37-5l67 54c34 27 68 40 113 48l73 13c27 5 42 22 42 44 0 22-17 36-46 39-111 12-283 11-416 2-34-2-52-15-52-33 0-14 12-24 36-28Z" fill="url(#shoe-upper)" stroke="url(#shoe-metal)" strokeWidth="7" strokeLinejoin="round"/>
        <path d="M246 145c17 34 42 63 77 86 28 18 65 31 109 39l-24 32c-52-8-99-27-139-55-35-25-60-54-77-88Z" fill="#d1b477" opacity=".18"/>
        <path d="M90 300c93 17 283 23 467 2 13-2 23 4 23 14 0 15-13 26-39 30-129 18-325 14-444 2-27-3-42-14-42-28 0-12 12-21 35-20Z" fill="#0b1017" stroke="url(#shoe-metal)" strokeWidth="7"/>
        <path d="m263 161 65 49m-82-27 68 50m-86-27 69 50m-87-28 69 48" fill="none" stroke="#e8d4a7" strokeWidth="8" strokeLinecap="round"/>
        <path d="M225 153c-16 31-30 58-46 82m-9 15 44 5" fill="none" stroke="#d1b477" strokeWidth="5" strokeLinecap="round" opacity=".8"/>
        <path d="M370 244c30 19 61 28 96 34" fill="none" stroke="#f0dfb8" strokeWidth="5" strokeLinecap="round" opacity=".55"/>
        <path d="M130 284c18 7 37 10 58 10" fill="none" stroke="#f4e5c0" strokeWidth="4" strokeLinecap="round" opacity=".7"/>
      </svg>
      <span>VAYRO</span>
    </div>
  );
}
