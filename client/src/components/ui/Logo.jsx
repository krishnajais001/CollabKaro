export function Logo({ size = "md", showText = true, className = "" }) {
  const boxSize =
    size === "sm" ? "h-7 w-7 rounded-lg" : size === "lg" ? "h-9 w-9 rounded-xl" : "h-8 w-8 rounded-lg";
  const textSize =
    size === "sm" ? "text-[15px]" : size === "lg" ? "text-xl" : "text-[17px]";

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        className={`inline-flex shrink-0 items-center justify-center bg-stone-900 text-white shadow-xs ${boxSize}`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]"}
          aria-hidden="true"
        >
          <rect x="3" y="4" width="8" height="7" rx="2" fill="currentColor" />
          <rect x="13" y="4" width="8" height="11" rx="2" fill="#818CF8" />
          <rect x="3" y="13" width="8" height="7" rx="2" fill="#A5B4FC" />
          <circle cx="17" cy="18.5" r="2.2" fill="currentColor" />
        </svg>
      </span>
      {showText && (
        <span
          className={`font-display font-bold tracking-tight text-stone-900 ${textSize}`}
        >
          Collab<span className="text-indigo-600">Karo</span>
        </span>
      )}
    </span>
  );
}
