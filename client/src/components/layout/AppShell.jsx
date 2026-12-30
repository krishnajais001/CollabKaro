import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  FolderKanban,
  LogOut,
  MailWarning,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useProjects } from "../../context/ProjectsContext";
import { useToast } from "../../context/ToastContext";
import { authAPI } from "../../lib/api";
import { ROLE_META } from "../../lib/constants";
import { extractApiError, getDisplayName } from "../../lib/format";
import { Logo } from "../ui/Logo";
import { Avatar } from "../ui/Avatar";
import { ProjectFormModal } from "../projects/ProjectFormModal";

export function AppShell() {
  const { user, logout } = useAuth();
  const { projects, fetchProjects } = useProjects();
  const toast = useToast();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem("collabkaro.sidebarCollapsed") === "true";
    } catch {
      return false;
    }
  });
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [resending, setResending] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("collabkaro.sidebarCollapsed", String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      toast.info("Signed out successfully.");
      navigate("/login");
    } catch {
      navigate("/login");
    } finally {
      setLoggingOut(false);
    }
  };

  const handleResendVerification = async () => {
    setResending(true);
    try {
      const res = await authAPI.resendEmailVerification();
      toast.success(res.data?.message || "Verification email sent!");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to resend verification email."));
    } finally {
      setResending(false);
    }
  };

  const renderSidebarContent = (collapsed = false) => (
    <div className="flex h-full flex-col bg-white">
      {/* Brand header */}
      <div
        className={`flex h-16 items-center border-b border-stone-100 ${
          collapsed ? "justify-center px-2" : "justify-between px-4"
        }`}
      >
        {!collapsed && (
          <Link
            to="/app"
            onClick={() => setMobileMenuOpen(false)}
            className="focus:outline-none"
          >
            <Logo size="sm" />
          </Link>
        )}
        <button
          type="button"
          onClick={toggleSidebar}
          className="hidden rounded-lg p-1.5 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 lg:inline-flex"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Nav links */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <nav className="space-y-1">
          <NavLink
            to="/app"
            end
            onClick={() => setMobileMenuOpen(false)}
            title={collapsed ? "Projects" : undefined}
            className={({ isActive }) =>
              `flex items-center rounded-xl py-2 text-sm font-medium transition ${
                collapsed ? "justify-center px-2" : "gap-2.5 px-3"
              } ${
                isActive
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
              }`
            }
          >
            <FolderKanban className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Projects</span>}
            {!collapsed && projects.length > 0 && (
              <span className="ml-auto rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                {projects.length}
              </span>
            )}
          </NavLink>

          <NavLink
            to="/app/account"
            onClick={() => setMobileMenuOpen(false)}
            title={collapsed ? "Account & Security" : undefined}
            className={({ isActive }) =>
              `flex items-center rounded-xl py-2 text-sm font-medium transition ${
                collapsed ? "justify-center px-2" : "gap-2.5 px-3"
              } ${
                isActive
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
              }`
            }
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Account &amp; Security</span>}
          </NavLink>
        </nav>

        {/* Quick project switcher */}
        <div className="mt-6">
          <div
            className={`mb-2 flex items-center ${
              collapsed ? "justify-center" : "justify-between px-3"
            }`}
          >
            {!collapsed && (
              <span className="text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                Your projects
              </span>
            )}
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="rounded-md p-1 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
              title="Create new project"
              aria-label="Create new project"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {projects.length === 0 ? (
            !collapsed && (
              <p className="px-3 py-2 text-xs text-stone-400">
                No projects yet. Create one to get started.
              </p>
            )
          ) : (
            <div className="space-y-0.5">
              {projects.map(({ project, role }) => {
                const roleMeta = ROLE_META[role];
                return (
                  <NavLink
                    key={project._id}
                    to={`/app/projects/${project._id}`}
                    onClick={() => setMobileMenuOpen(false)}
                    title={
                      collapsed
                        ? `${project.name} (${roleMeta?.label || role})`
                        : undefined
                    }
                    className={({ isActive }) =>
                      `group flex items-center rounded-lg py-1.5 text-sm transition ${
                        collapsed ? "justify-center px-2 py-2" : "gap-2.5 px-3"
                      } ${
                        isActive
                          ? "bg-stone-100 font-medium text-stone-900"
                          : "text-stone-600 hover:bg-stone-50 hover:text-stone-900"
                      }`
                    }
                  >
                    <span
                      title={collapsed ? undefined : roleMeta?.label || role}
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        roleMeta?.dotClass || "bg-stone-300"
                      }`}
                    />
                    {!collapsed && <span className="truncate">{project.name}</span>}
                  </NavLink>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* User profile footer */}
      <div className="border-t border-stone-100 p-3">
        {collapsed ? (
          <div className="flex flex-col items-center gap-2">
            <Avatar user={user} size="sm" />
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg p-1.5 text-stone-400 transition hover:bg-stone-100 hover:text-rose-600 disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 rounded-xl bg-stone-50 p-2.5">
            <Avatar user={user} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-stone-900">
                {getDisplayName(user)}
              </p>
              <p className="truncate text-[11px] text-stone-500">
                @{user?.username}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg p-1.5 text-stone-400 transition hover:bg-white hover:text-rose-600 disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F8F6] text-stone-900">
      {/* Desktop sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 border-r border-stone-200/90 transition-[width] duration-200 ease-in-out lg:block ${
          sidebarCollapsed ? "w-16" : "w-64"
        }`}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-stone-900/35 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 max-w-[80vw] border-r border-stone-200 shadow-xl">
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-stone-200 bg-white/95 px-4 backdrop-blur-sm lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-1.5 text-stone-600 hover:bg-stone-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/app">
              <Logo size="sm" />
            </Link>
          </div>
          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs font-medium text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            New
          </button>
        </header>

        {/* Unverified email notice */}
        {user && !user.isEmailVerified && (
          <div className="border-b border-amber-200 bg-amber-50/90 px-4 py-2.5 sm:px-8">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
              <div className="flex items-center gap-2">
                <MailWarning className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Your email address (<strong>{user.email}</strong>) is not
                  verified yet.
                </span>
              </div>
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resending}
                className="font-semibold text-amber-900 underline underline-offset-2 transition hover:text-amber-700 disabled:opacity-60"
              >
                {resending ? "Sending..." : "Resend verification email"}
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <Outlet />
        </main>
      </div>

      {/* Global Create Project Modal */}
      <ProjectFormModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSaved={async (created) => {
          await fetchProjects();
          setCreateModalOpen(false);
          if (created?._id) {
            navigate(`/app/projects/${created._id}`);
          }
        }}
      />
    </div>
  );
}
