import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  CheckSquare,
  FolderKanban,
  KeyRound,
  Lock,
  MailCheck,
  Minus,
  Paperclip,
  RefreshCw,
  ShieldCheck,
  StickyNote,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { healthAPI } from "../lib/api";
import { Logo } from "../components/ui/Logo";
import { RoleBadge, StatusBadge } from "../components/ui/Badge";

const FEATURES = [
  {
    icon: FolderKanban,
    title: "Project Workspaces",
    description:
      "Create projects with a name and description, see every project you belong to along with total member counts, and manage details as an Admin.",
  },
  {
    icon: Users,
    title: "Team & Role Access",
    description:
      "Invite existing users by email and assign per-project roles — Admin, Project Admin, or Member — enforced directly by the API middleware.",
  },
  {
    icon: CheckSquare,
    title: "Tasks & Status Tracking",
    description:
      "Organize work across three clear states: Todo, In Progress, and Done. Assign tasks to specific project members and track ownership.",
  },
  {
    icon: ListChecksIcon,
    title: "Subtask Checklists",
    description:
      "Break tasks into actionable subtasks. Admins and Project Admins create, rename, and delete subtasks; every Member can mark them complete.",
  },
  {
    icon: Paperclip,
    title: "File Attachments",
    description:
      "Attach up to 5 files per task upload (up to 1 MB each). Attachment metadata including URL, MIME type, and file size is stored with the task.",
  },
  {
    icon: StickyNote,
    title: "Shared Project Notes",
    description:
      "Keep key decisions and updates right inside the project. Admins create, edit, and remove notes while every team member has read access.",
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
  { label: "Create a new project (creator becomes Admin)", admin: true, project_admin: true, member: true },
  { label: "Update or delete project details", admin: true, project_admin: false, member: false },
  { label: "Add, remove, or change member roles", admin: true, project_admin: false, member: false },
  { label: "Create, edit, and delete tasks + attachments", admin: true, project_admin: true, member: false },
  { label: "View project details, members, and tasks", admin: true, project_admin: true, member: true },
  { label: "Create, rename, and delete subtasks", admin: true, project_admin: true, member: false },
  { label: "Mark subtasks complete or incomplete", admin: true, project_admin: true, member: true },
  { label: "Create, edit, and delete project notes", admin: true, project_admin: false, member: false },
  { label: "Read project notes", admin: true, project_admin: true, member: true },
];

const SECURITY_ITEMS = [
  {
    icon: MailCheck,
    title: "Email Verification",
    detail: "Accounts verify via SHA-256 hashed temporary tokens with 20-minute expiry and one-click resend.",
  },
  {
    icon: RefreshCw,
    title: "Access & Refresh Tokens",
    detail: "JWT sessions stored in HttpOnly cookies with automatic token refresh rotation.",
  },
  {
    icon: KeyRound,
    title: "Password Reset & Change",
    detail: "Forgot-password email flows with expiring reset links plus authenticated password updates.",
  },
  {
    icon: Lock,
    title: "Server-Side Validation",
    detail: "Every route is validated with express-validator and protected by per-project RBAC checks.",
  },
];

function WorkspacePreview() {
  const [activeTab, setActiveTab] = useState("tasks");

  return (
    <div className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-xl shadow-stone-900/[0.06]">
      {/* Window chrome */}
      <div className="flex items-center justify-between border-b border-stone-100 bg-stone-50/80 px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
        </div>
        <span className="font-mono text-[11px] text-stone-500">
          CollabKaro / Website Redesign
        </span>
        <RoleBadge role="admin" short />
      </div>

      {/* Header */}
      <div className="border-b border-stone-100 px-5 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-stone-900">
              Website Redesign
            </h3>
            <p className="text-xs text-stone-500">
              Sample workspace preview &middot; 3 members
            </p>
          </div>
          <div className="flex items-center -space-x-1.5">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-semibold text-indigo-800 ring-2 ring-white">
              KJ
            </span>
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-[10px] font-semibold text-amber-800 ring-2 ring-white">
              AR
            </span>
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-semibold text-emerald-800 ring-2 ring-white">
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
              <span className="rounded-full bg-stone-100 px-1.5 py-0.5 text-[10px] text-stone-600">
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Tab Body */}
      <div className="min-h-[268px] bg-[#FAFAF8] p-4">
        {activeTab === "tasks" && (
          <div className="space-y-2.5">
            {[
              {
                title: "Finalize landing page layout",
                status: "done",
                assignee: "AR",
                subtasks: "2/2 subtasks",
                files: "1 file",
              },
              {
                title: "Connect task attachment uploader",
                status: "in_progress",
                assignee: "KJ",
                subtasks: "1/3 subtasks",
                files: "2 files",
              },
              {
                title: "Verify member role permissions",
                status: "todo",
                assignee: "SM",
                subtasks: "0/2 subtasks",
                files: null,
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-stone-200 bg-white p-3.5 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-stone-900">{item.title}</p>
                  <StatusBadge status={item.status} />
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[11px] text-stone-500">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <CheckSquare className="h-3 w-3 text-stone-400" />
                      {item.subtasks}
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
          <div className="space-y-2">
            {[
              { name: "Krishna Jaiswal", handle: "@krishna", role: "admin", tone: "bg-indigo-100 text-indigo-800", init: "KJ" },
              { name: "Aarav Rao", handle: "@aarav", role: "project_admin", tone: "bg-amber-100 text-amber-800", init: "AR" },
              { name: "Sneha Mehta", handle: "@sneha", role: "member", tone: "bg-emerald-100 text-emerald-800", init: "SM" },
            ].map((member) => (
              <div
                key={member.handle}
                className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${member.tone}`}
                  >
                    {member.init}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-stone-900">{member.name}</p>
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
                time: "Admin note",
                content:
                  "Keep all task file uploads under 1 MB per attachment (max 5 files per upload).",
              },
              {
                author: "@krishna",
                time: "Admin note",
                content:
                  "Members can toggle subtask completion directly from the task drawer without edit rights on the parent task.",
              },
            ].map((note, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-stone-200 bg-white p-3.5"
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
  );
}

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const [apiStatus, setApiStatus] = useState("checking"); // checking | online | offline

  useEffect(() => {
    let active = true;
    healthAPI
      .check()
      .then(() => {
        if (active) setApiStatus("online");
      })
      .catch(() => {
        if (active) setApiStatus("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F8F8F6] text-stone-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#F8F8F6]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link to="/">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-stone-600 md:flex">
            <a href="#features" className="transition hover:text-stone-900">
              Features
            </a>
            <a href="#roles" className="transition hover:text-stone-900">
              Roles &amp; Access
            </a>
            <a href="#security" className="transition hover:text-stone-900">
              Security
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link
                to="/app"
                className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-stone-800"
              >
                Open workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-200/60 hover:text-stone-900"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-stone-800"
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
      <section className="mx-auto max-w-6xl px-5 pt-14 pb-20 sm:px-8 sm:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-[1.08fr_0.92fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-medium text-stone-600 shadow-2xs">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
              <span>Role-based collaborative project management</span>
            </div>

            <h1 className="mt-5 font-display text-4xl leading-[1.08] font-extrabold tracking-tight text-stone-900 sm:text-5xl">
              Organize projects, tasks, and team notes{" "}
              <span className="text-indigo-600">with clear roles.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-600 sm:text-[17px]">
              CollabKaro brings your projects, assigned tasks, subtask checklists,
              file attachments, and shared project notes into one focused workspace
              — backed by Admin, Project Admin, and Member permissions.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {isAuthenticated ? (
                <Link
                  to="/app"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                >
                  Go to your projects
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                  >
                    Create account
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-800 transition hover:bg-stone-50"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-stone-500">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Todo / In Progress / Done tasks
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Up to 5 attachments per upload
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                JWT auth &amp; email verification
              </span>
            </div>
          </div>

          <WorkspacePreview />
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="border-t border-stone-200/80 bg-white py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
              Core capabilities
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-stone-900">
              Everything built into CollabKaro
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-stone-600 sm:text-base">
              Focused strictly on what teams need to plan and track collaborative
              projects — with no bloated clutter.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="rounded-2xl border border-stone-200 bg-[#FAFAF8] p-6 transition hover:border-stone-300"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-indigo-600 ring-1 ring-stone-200">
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
      <section id="roles" className="border-t border-stone-200/80 bg-[#F8F8F6] py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
              Role-based access control
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-stone-900">
              Clear permissions per project
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-stone-600 sm:text-base">
              Roles are assigned per project, so you can be an Admin on your own
              workspace and a Member or Project Admin on another team&apos;s project.
            </p>
          </div>

          <div className="mt-10 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-200 bg-stone-50/80">
                    <th className="px-6 py-4 font-semibold text-stone-700">
                      Action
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
                    <tr key={row.label} className="hover:bg-stone-50/50">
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

      {/* Security Highlights */}
      <section id="security" className="border-t border-stone-200/80 bg-white py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
              Authentication &amp; security
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-stone-900">
              Built with secure account workflows
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SECURITY_ITEMS.map(({ icon: Icon, title, detail }) => (
              <div
                key={title}
                className="rounded-2xl border border-stone-200 bg-[#FAFAF8] p-5"
              >
                <Icon className="h-5 w-5 text-indigo-600" />
                <h3 className="mt-3 font-display text-sm font-semibold text-stone-900">
                  {title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                  {detail}
                </p>
              </div>
            ))}
          </div>

          {/* Bottom CTA */}
          <div className="mt-16 rounded-3xl bg-stone-950 px-6 py-12 text-center sm:px-12">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Ready to organize your next project?
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-stone-300">
              Sign up to create your first project workspace, invite teammates by
              email, and start tracking tasks and notes.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={isAuthenticated ? "/app" : "/register"}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-400"
              >
                {isAuthenticated ? "Open workspace" : "Create account"}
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
      </section>

      {/* Footer */}
      <footer className="border-t border-stone-200 bg-[#F8F8F6] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 text-xs text-stone-500 sm:flex-row sm:px-8">
          <div className="flex items-center gap-3">
            <Logo size="sm" />
            <span>&middot; Collaborative Project Management</span>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3 py-1">
            <span
              className={`h-2 w-2 rounded-full ${
                apiStatus === "online"
                  ? "bg-emerald-500"
                  : apiStatus === "offline"
                    ? "bg-rose-500"
                    : "bg-amber-400"
              }`}
            />
            <span>
              API{" "}
              {apiStatus === "online"
                ? "Online"
                : apiStatus === "offline"
                  ? "Unreachable"
                  : "Checking..."}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
