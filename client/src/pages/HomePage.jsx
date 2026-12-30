import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  CheckSquare,
  FolderKanban,
  Minus,
  Paperclip,
  Sparkles,
  StickyNote,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Logo } from "../components/ui/Logo";
import { RoleBadge, StatusBadge } from "../components/ui/Badge";

const FEATURES = [
  {
    icon: FolderKanban,
    title: "Focused Workspaces",
    description:
      "Give every initiative its own home with clear descriptions, member rosters, and effortless navigation across projects.",
  },
  {
    icon: Users,
    title: "Effortless Team Roles",
    description:
      "Invite teammates by email and tailor permissions per project with Admin, Project Admin, and Member roles.",
  },
  {
    icon: CheckSquare,
    title: "Boards & Task Lists",
    description:
      "Switch smoothly between Kanban boards and structured lists as work moves from Todo to In Progress to Done.",
  },
  {
    icon: ListChecksIcon,
    title: "Actionable Subtasks",
    description:
      "Break big milestones into bite-sized checklists so everyone can track progress and check items off together.",
  },
  {
    icon: Paperclip,
    title: "Inline File Sharing",
    description:
      "Keep mockups, briefs, and reference documents attached directly to the tasks where your team needs them.",
  },
  {
    icon: StickyNote,
    title: "Shared Project Notes",
    description:
      "Capture decisions, meeting takeaways, and guidelines right inside the project so nothing gets buried in chat.",
  },
];

function ListChecksIcon(props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="m3 17 2 2 4-4" />
      <path d="m3 7 2 2 4-4" />
      <path d="M13 6h8" />
      <path d="M13 12h8" />
      <path d="M13 18h8" />
    </svg>
  );
}

const PERMISSIONS = [
  { label: "Create a new project", admin: true, project_admin: true, member: true },
  { label: "Edit or delete project settings", admin: true, project_admin: false, member: false },
  { label: "Manage team members and roles", admin: true, project_admin: false, member: false },
  { label: "Create, edit, and delete tasks & files", admin: true, project_admin: true, member: false },
  { label: "View projects, tasks, and teammates", admin: true, project_admin: true, member: true },
  { label: "Add, rename, and remove subtasks", admin: true, project_admin: true, member: false },
  { label: "Check off subtask progress", admin: true, project_admin: true, member: true },
  { label: "Write, edit, and remove project notes", admin: true, project_admin: false, member: false },
  { label: "Read project notes", admin: true, project_admin: true, member: true },
];

function WorkspacePreview() {
  const [activeTab, setActiveTab] = useState("tasks");

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-tr from-indigo-200/40 via-transparent to-stone-200/50 blur-2xl"
      />
      <div className="relative overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-2xl shadow-stone-900/[0.07]">
        {/* Window chrome */}
        <div className="flex items-center justify-between border-b border-stone-100 bg-stone-50/90 px-4 py-3">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-stone-300/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-stone-300/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-stone-300/90" />
          </div>
          <span className="text-[11px] font-medium text-stone-500">
            Brand Launch
          </span>
          <RoleBadge role="admin" short />
        </div>

        {/* Header */}
        <div className="border-b border-stone-100 px-5 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-stone-900">
                Brand Launch
              </h3>
              <p className="text-xs text-stone-500">
                Q2 campaign &middot; 3 teammates
              </p>
            </div>
            <div className="flex items-center -space-x-1.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-semibold text-indigo-800 ring-2 ring-white">
                KJ
              </span>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-amber-100 text-[10px] font-semibold text-amber-800 ring-2 ring-white">
                AR
              </span>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-semibold text-emerald-800 ring-2 ring-white">
                SM
              </span>
            </div>
          </div>

          <div className="mt-4 flex gap-5">
            {[
              { id: "tasks", label: "Tasks", count: 3 },
              { id: "members", label: "Members", count: 3 },
              { id: "notes", label: "Notes", count: 2 },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 border-b-2 pb-2.5 text-xs font-medium transition ${
                  activeTab === tab.id
                    ? "border-indigo-600 text-indigo-700"
                    : "border-transparent text-stone-500 hover:text-stone-800"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    activeTab === tab.id
                      ? "bg-indigo-50 text-indigo-700"
                      : "bg-stone-100 text-stone-600"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Tab Body */}
        <div className="min-h-[272px] bg-[#FAFAF8] p-4">
          {activeTab === "tasks" && (
            <div className="space-y-2.5">
              {[
                {
                  title: "Finalize landing page layout",
                  status: "done",
                  assignee: "AR",
                  subtasks: "2/2",
                  files: "1 file",
                },
                {
                  title: "Design onboarding checklist",
                  status: "in_progress",
                  assignee: "KJ",
                  subtasks: "1/3",
                  files: "2 files",
                },
                {
                  title: "Prepare launch review notes",
                  status: "todo",
                  assignee: "SM",
                  subtasks: "0/2",
                  files: null,
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-stone-200/80 bg-white p-3.5 shadow-2xs transition hover:border-stone-300"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium text-stone-900">
                      {item.title}
                    </p>
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-stone-500">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <CheckSquare className="h-3 w-3 text-stone-400" />
                        {item.subtasks} subtasks
                      </span>
                      {item.files && (
                        <span className="inline-flex items-center gap-1">
                          <Paperclip className="h-3 w-3 text-stone-400" />
                          {item.files}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-stone-100 text-[9px] font-semibold text-stone-700">
                      {item.assignee}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "members" && (
            <div className="space-y-2.5">
              {[
                { name: "Krishna Jaiswal", handle: "@krishna", role: "admin", tone: "bg-indigo-100 text-indigo-800", init: "KJ" },
                { name: "Aarav Rao", handle: "@aarav", role: "project_admin", tone: "bg-amber-100 text-amber-800", init: "AR" },
                { name: "Sneha Mehta", handle: "@sneha", role: "member", tone: "bg-emerald-100 text-emerald-800", init: "SM" },
              ].map((member) => (
                <div
                  key={member.handle}
                  className="flex items-center justify-between rounded-xl border border-stone-200/80 bg-white px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${member.tone}`}
                    >
                      {member.init}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-stone-900">
                        {member.name}
                      </p>
                      <p className="text-[11px] text-stone-500">{member.handle}</p>
                    </div>
                  </div>
                  <RoleBadge role={member.role} />
                </div>
              ))}
            </div>
          )}

          {activeTab === "notes" && (
            <div className="space-y-2.5">
              {[
                {
                  author: "@krishna",
                  time: "Updated today",
                  content:
                    "Kickoff moved to Thursday at 10 AM — please share updated mockups inside the task files before the call.",
                },
                {
                  author: "@krishna",
                  time: "Pinned",
                  content:
                    "Copy review is complete for the landing page. Next milestone is polishing mobile spacing and sharing the draft.",
                },
              ].map((note, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-stone-200/80 bg-white p-3.5"
                >
                  <p className="text-xs leading-relaxed text-stone-700">
                    {note.content}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-stone-400">
                    <span>{note.author}</span>
                    <span>{note.time}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function HomePage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-[#F8F8F6] text-stone-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-stone-200/70 bg-[#F8F8F6]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link to="/">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-stone-600 md:flex">
            <a href="#features" className="transition hover:text-stone-900">
              Features
            </a>
            <a href="#roles" className="transition hover:text-stone-900">
              Roles
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link
                to="/app"
                className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-stone-800"
              >
                Open workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-200/60 hover:text-stone-900"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-stone-800"
                >
                  Get started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 h-[420px] w-[880px] -translate-x-1/2 rounded-full bg-indigo-100/50 blur-3xl"
        />
        <div className="relative mx-auto max-w-6xl px-5 pt-16 pb-24 sm:px-8 sm:pt-24">
          <div className="grid items-center gap-14 lg:grid-cols-[1.06fr_0.94fr]">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-stone-200/90 bg-white/90 px-3.5 py-1.5 text-xs font-medium text-stone-600 shadow-2xs backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                <span>Calm, structured teamwork</span>
              </div>

              <h1 className="mt-6 font-display text-4xl leading-[1.06] font-extrabold tracking-tight text-stone-900 sm:text-5xl lg:text-[54px]">
                Plan projects, ship tasks,{" "}
                <span className="text-indigo-600">stay aligned.</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-600 sm:text-[17px]">
                CollabKaro brings your workspaces, task boards, subtask
                checklists, attachments, and shared notes into one clean space
                where every teammate knows their role.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {isAuthenticated ? (
                  <Link
                    to="/app"
                    className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-stone-800"
                  >
                    Go to your projects
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-stone-800"
                    >
                      Get started free
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-5 py-3 text-sm font-semibold text-stone-800 shadow-2xs transition hover:border-stone-300 hover:bg-stone-50"
                    >
                      Sign in
                    </Link>
                  </>
                )}
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-stone-500">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Boards &amp; list views
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Subtasks &amp; file sharing
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Per-project roles
                </span>
              </div>
            </div>

            <WorkspacePreview />
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="border-t border-stone-200/70 bg-white py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
              Features
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
              Designed for clarity, built for teams
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-stone-600 sm:text-base">
              Everything your team needs to keep work moving smoothly — without
              clutter or noise.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="group rounded-2xl border border-stone-200/80 bg-[#FAFAF8] p-6 transition duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:bg-white hover:shadow-md hover:shadow-stone-900/[0.04]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-2xs ring-1 ring-stone-200/80 transition group-hover:bg-indigo-600 group-hover:text-white group-hover:ring-indigo-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-base font-semibold text-stone-900">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Role-based Access Matrix */}
      <section id="roles" className="border-t border-stone-200/70 bg-[#F8F8F6] py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
              Permissions
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
              The right access on every project
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-stone-600 sm:text-base">
              Assign roles independently for each workspace — lead your own
              projects as an Admin while contributing as a Member elsewhere.
            </p>
          </div>

          <div className="mt-10 overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-200/80 bg-stone-50/80">
                    <th className="px-6 py-4 font-semibold text-stone-700">
                      Capability
                    </th>
                    <th className="px-5 py-4 text-center">
                      <RoleBadge role="admin" />
                    </th>
                    <th className="px-5 py-4 text-center">
                      <RoleBadge role="project_admin" />
                    </th>
                    <th className="px-5 py-4 text-center">
                      <RoleBadge role="member" />
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {PERMISSIONS.map((row) => (
                    <tr key={row.label} className="transition hover:bg-stone-50/60">
                      <td className="px-6 py-3.5 text-stone-700">{row.label}</td>
                      {["admin", "project_admin", "member"].map((roleKey) => (
                        <td key={roleKey} className="px-5 py-3.5 text-center">
                          {row[roleKey] ? (
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          ) : (
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full text-stone-300">
                              <Minus className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="border-t border-stone-200/70 bg-white py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-stone-950 px-6 py-14 text-center sm:px-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 20% 0%, #6366F1 0%, transparent 45%), radial-gradient(circle at 80% 100%, #334155 0%, transparent 45%)",
              }}
            />
            <div className="relative z-10">
              <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
                Bring your next project together
              </h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-stone-300 sm:text-base">
                Create a workspace in seconds, invite your team, and start
                moving tasks forward.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to={isAuthenticated ? "/app" : "/register"}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-stone-950 transition hover:bg-stone-100"
                >
                  {isAuthenticated ? "Open workspace" : "Create free account"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {!isAuthenticated && (
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-stone-700 px-5 py-2.5 text-sm font-semibold text-stone-200 transition hover:bg-stone-900"
                  >
                    Log in
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-stone-200/80 bg-[#F8F8F6] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 text-xs text-stone-500 sm:flex-row sm:px-8">
          <div className="flex items-center gap-3">
            <Logo size="sm" />
            <span>&middot; Collaborative Project Management</span>
          </div>

          <div className="flex items-center gap-5 font-medium">
            <a href="#features" className="transition hover:text-stone-900">
              Features
            </a>
            <a href="#roles" className="transition hover:text-stone-900">
              Roles
            </a>
            <Link
              to={isAuthenticated ? "/app" : "/login"}
              className="transition hover:text-stone-900"
            >
              {isAuthenticated ? "Workspace" : "Sign in"}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
