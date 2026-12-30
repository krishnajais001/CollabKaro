import { Link } from "react-router-dom";
import { Check, FolderKanban, ListChecks, ShieldCheck, StickyNote, Users } from "lucide-react";
import { Logo } from "../ui/Logo";

const HIGHLIGHTS = [
  { icon: FolderKanban, text: "Project workspaces with member counts" },
  { icon: ListChecks, text: "Tasks, subtasks, and file attachments (up to 5)" },
  { icon: Users, text: "Role-based access: Admin, Project Admin & Member" },
  { icon: StickyNote, text: "Shared project notes with Admin editing" },
  { icon: ShieldCheck, text: "JWT cookie auth, refresh tokens & email verification" },
];

export function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen bg-[#F8F8F6] lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Left brand panel (desktop) */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-stone-200 bg-stone-950 p-10 text-stone-100 lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, #4F46E5 0%, transparent 45%), radial-gradient(circle at 80% 80%, #334155 0%, transparent 40%)",
          }}
        />
        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-stone-950">
              <svg viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]">
                <rect x="3" y="4" width="8" height="7" rx="2" fill="currentColor" />
                <rect x="13" y="4" width="8" height="11" rx="2" fill="#6366F1" />
                <rect x="3" y="13" width="8" height="7" rx="2" fill="#A5B4FC" />
                <circle cx="17" cy="18.5" r="2.2" fill="currentColor" />
              </svg>
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-white">
              Collab<span className="text-indigo-400">Karo</span>
            </span>
          </Link>
        </div>

        <div className="relative z-10 my-auto max-w-md py-12">
          <h2 className="font-display text-3xl leading-tight font-bold tracking-tight text-white">
            Keep projects, tasks, and team roles cleanly in sync.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-stone-300">
            CollabKaro gives your team one structured workspace for organizing
            projects, tracking task status from todo to done, managing subtasks,
            attaching files, and keeping project notes accessible.
          </p>

          <ul className="mt-8 space-y-3.5">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-stone-200">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-indigo-300">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-stone-400">
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          <span>Built on secure REST API with role-based permissions</span>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex min-h-screen flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-[420px]">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/">
              <Logo />
            </Link>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-7 shadow-xs sm:p-8">
            <div className="mb-6">
              <h1 className="font-display text-2xl font-bold tracking-tight text-stone-900">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1.5 text-sm leading-relaxed text-stone-500">
                  {subtitle}
                </p>
              )}
            </div>
            {children}
          </div>

          {footer && <div className="mt-5 text-center text-sm text-stone-600">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
