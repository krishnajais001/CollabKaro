import { useState } from "react";
import { getDisplayName, getInitials, isUsableAvatarUrl } from "../../lib/format";

const TONES = [
  "bg-indigo-100 text-indigo-800",
  "bg-emerald-100 text-emerald-800",
  "bg-amber-100 text-amber-800",
  "bg-sky-100 text-sky-800",
  "bg-rose-100 text-rose-800",
  "bg-violet-100 text-violet-800",
];

function toneFor(str) {
  let hash = 0;
  const value = String(str || "u");
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return TONES[Math.abs(hash) % TONES.length];
}

export function Avatar({ user, name, size = "md", className = "" }) {
  const [imgFailed, setImgFailed] = useState(false);
  const displayName = name || getDisplayName(user);
  const rawUrl = user?.avatar?.url;
  const showImg = !imgFailed && isUsableAvatarUrl(rawUrl);

  const sizeClass =
    size === "xs"
      ? "h-5 w-5 text-[10px]"
      : size === "sm"
        ? "h-7 w-7 text-[11px]"
        : size === "lg"
          ? "h-11 w-11 text-sm"
          : "h-8 w-8 text-xs";

  if (showImg) {
    return (
      <img
        src={rawUrl}
        alt={displayName}
        onError={() => setImgFailed(true)}
        className={`shrink-0 rounded-full object-cover ring-1 ring-stone-200 ${sizeClass} ${className}`}
      />
    );
  }

  return (
    <span
      title={displayName}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${sizeClass} ${toneFor(
        user?.username || displayName,
      )} ${className}`}
    >
      {getInitials(displayName)}
    </span>
  );
}
