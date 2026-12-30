export function getInitials(nameOrUsername) {
  if (!nameOrUsername) return "?";
  const parts = String(nameOrUsername).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getDisplayName(user) {
  if (!user) return "Unknown user";
  return user.fullName?.trim() || user.username || user.email || "User";
}

export function formatDate(dateString) {
  if (!dateString) return "—";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(dateString) {
  if (!dateString) return "—";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1000 * 1000) return `${(bytes / 1000).toFixed(1)} KB`;
  return `${(bytes / (1000 * 1000)).toFixed(2)} MB`;
}

export function extractApiError(error, fallback = "Something went wrong") {
  const data = error?.response?.data;
  if (data?.errors && Array.isArray(data.errors) && data.errors.length > 0) {
    const first = data.errors[0];
    if (typeof first === "string") return first;
    if (first && typeof first === "object") {
      const val = Object.values(first)[0];
      if (val) return String(val);
    }
  }
  return data?.message || error?.message || fallback;
}

export function isUsableAvatarUrl(url) {
  if (!url || typeof url !== "string") return false;
  // Backend default is placehold.co/200x200 — prefer crisp initials instead
  if (url.includes("placehold.co")) return false;
  return true;
}

export function isImageMime(mimetype, url = "") {
  if (mimetype && mimetype.startsWith("image/")) return true;
  return /\.(png|jpe?g|gif|webp|svg)$/i.test(url);
}
