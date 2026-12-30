import { ROLE_META, TASK_STATUS_META } from "../../lib/constants";

export function RoleBadge({ role, short = false, className = "" }) {
  const meta = ROLE_META[role] || {
    label: role || "Member",
    shortLabel: role || "Member",
    badgeClass: "bg-stone-100 text-stone-700 ring-1 ring-inset ring-stone-200",
    dotClass: "bg-stone-400",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${meta.badgeClass} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {short ? meta.shortLabel : meta.label}
    </span>
  );
}

export function StatusBadge({ status, className = "" }) {
  const meta = TASK_STATUS_META[status] || {
    label: status || "Todo",
    badgeClass: "bg-stone-100 text-stone-700 ring-1 ring-inset ring-stone-200",
    dotClass: "bg-stone-400",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${meta.badgeClass} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  );
}
