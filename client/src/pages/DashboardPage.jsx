import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  FolderKanban,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useProjects } from "../context/ProjectsContext";
import { useToast } from "../context/ToastContext";
import { projectAPI } from "../lib/api";
import { USER_ROLES, canManageProject } from "../lib/constants";
import { extractApiError, formatDate, getDisplayName } from "../lib/format";
import { RoleBadge } from "../components/ui/Badge";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { PageLoader } from "../components/ui/Spinner";
import { ProjectFormModal } from "../components/projects/ProjectFormModal";

const ROLE_FILTERS = [
  { id: "all", label: "All" },
  { id: USER_ROLES.ADMIN, label: "Admin" },
  { id: USER_ROLES.PROJECT_ADMIN, label: "Project Admin" },
  { id: USER_ROLES.MEMBER, label: "Member" },
];

export function DashboardPage() {
  const { user } = useAuth();
  const { projects, loading, error, fetchProjects } = useProjects();
  const toast = useToast();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [deletingProject, setDeletingProject] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const stats = useMemo(() => {
    let adminCount = 0;
    let projectAdminCount = 0;
    let memberCount = 0;
    let totalSeats = 0;

    for (const entry of projects) {
      if (entry.role === USER_ROLES.ADMIN) adminCount++;
      else if (entry.role === USER_ROLES.PROJECT_ADMIN) projectAdminCount++;
      else memberCount++;
      totalSeats += Number(entry.project?.members || 0);
    }

    return {
      total: projects.length,
      adminCount,
      projectAdminCount,
      memberCount,
      totalSeats,
    };
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter(({ project, role }) => {
      if (roleFilter !== "all" && role !== roleFilter) return false;
      if (!q) return true;
      return (
        project.name?.toLowerCase().includes(q) ||
        project.description?.toLowerCase().includes(q)
      );
    });
  }, [projects, query, roleFilter]);

  const handleDeleteProject = async () => {
    if (!deletingProject?._id) return;
    setDeleteBusy(true);
    try {
      await projectAPI.remove(deletingProject._id);
      toast.success(`Deleted "${deletingProject.name}".`);
      setDeletingProject(null);
      await fetchProjects();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to delete project."));
    } finally {
      setDeleteBusy(false);
    }
  };

  if (loading && projects.length === 0) {
    return <PageLoader label="Loading your projects..." />;
  }

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium tracking-wider text-stone-400 uppercase">
            Workspace overview
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
            Welcome, {getDisplayName(user)}
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Select a project to manage tasks, subtasks, members, and notes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800"
        >
          <Plus className="h-4 w-4" />
          New project
        </button>
      </div>

      {/* Real summary cards derived strictly from GET /api/v1/projects */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium text-stone-500">Total projects</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-stone-900">
            {stats.total}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium text-stone-500">Admin of</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-indigo-700">
            {stats.adminCount}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium text-stone-500">Project Admin of</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-amber-700">
            {stats.projectAdminCount}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium text-stone-500">Member of</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-stone-700">
            {stats.memberCount}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Search & role filters */}
      {projects.length > 0 && (
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects..."
              className="w-full rounded-xl border border-stone-200 bg-white py-2 pr-3 pl-9 text-sm text-stone-900 placeholder:text-stone-400 transition outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {ROLE_FILTERS.map((rf) => (
              <button
                key={rf.id}
                type="button"
                onClick={() => setRoleFilter(rf.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  roleFilter === rf.id
                    ? "bg-stone-900 text-white"
                    : "border border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900"
                }`}
              >
                {rf.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Empty state when user has no projects */}
      {projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <FolderKanban className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-stone-900">
            No projects yet
          </h2>
          <p className="mt-1.5 max-w-sm text-sm text-stone-500">
            Create your first project to start adding team members, tasks,
            subtasks, file attachments, and project notes.
          </p>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Create your first project
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white px-6 py-12 text-center text-sm text-stone-500">
          No projects match your current search or filter.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(({ project, role }) => {
            const isAdmin = canManageProject(role);
            return (
              <article
                key={project._id}
                className="group flex flex-col rounded-2xl border border-stone-200 bg-white p-5 transition hover:border-stone-300 hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <RoleBadge role={role} />
                  {isAdmin && (
                    <div className="flex items-center gap-0.5 opacity-80 transition sm:opacity-0 sm:group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => setEditingProject(project)}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-800"
                        title="Edit project"
                        aria-label={`Edit ${project.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingProject(project)}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete project"
                        aria-label={`Delete ${project.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <Link
                  to={`/app/projects/${project._id}`}
                  className="mt-3.5 block flex-1"
                >
                  <h2 className="font-display text-base font-bold text-stone-900 transition group-hover:text-indigo-700">
                    {project.name}
                  </h2>
                  <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-stone-500">
                    {project.description || "No description provided."}
                  </p>
                </Link>

                <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-3.5 text-xs text-stone-500">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-stone-400" />
                      {project.members ?? 1} member
                      {(project.members ?? 1) === 1 ? "" : "s"}
                    </span>
                    <span className="text-stone-300">&middot;</span>
                    <span>{formatDate(project.createdAt)}</span>
                  </div>

                  <Link
                    to={`/app/projects/${project._id}`}
                    className="inline-flex items-center gap-1 font-semibold text-indigo-600 transition hover:text-indigo-700"
                  >
                    Open
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Project Modal */}
      <ProjectFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={async (created) => {
          await fetchProjects();
          setCreateOpen(false);
          if (created?._id) {
            navigate(`/app/projects/${created._id}`);
          }
        }}
      />

      {/* Edit Project Modal */}
      <ProjectFormModal
        open={Boolean(editingProject)}
        onClose={() => setEditingProject(null)}
        project={editingProject}
        onSaved={async () => {
          setEditingProject(null);
          await fetchProjects();
        }}
      />

      {/* Delete Project Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingProject)}
        onClose={() => setDeletingProject(null)}
        onConfirm={handleDeleteProject}
        title="Delete project"
        message={`Delete "${deletingProject?.name || "this project"}" and remove all member associations? This action cannot be undone.`}
        loading={deleteBusy}
      />
    </div>
  );
}
