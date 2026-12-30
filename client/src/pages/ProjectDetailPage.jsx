import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckSquare,
  Columns3,
  List,
  Paperclip,
  Pencil,
  Plus,
  Search,
  StickyNote,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { noteAPI, projectAPI, taskAPI } from "../lib/api";
import {
  AVAILABLE_ROLES,
  AVAILABLE_TASK_STATUSES,
  ROLE_META,
  TASK_STATUS,
  TASK_STATUS_META,
  USER_ROLES,
  canManageMembers,
  canManageNotes,
  canManageProject,
  canManageTasks,
} from "../lib/constants";
import {
  extractApiError,
  formatDate,
  formatDateTime,
  getDisplayName,
} from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { useProjects } from "../context/ProjectsContext";
import { useToast } from "../context/ToastContext";
import { Avatar } from "../components/ui/Avatar";
import { RoleBadge, StatusBadge } from "../components/ui/Badge";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { Modal } from "../components/ui/Modal";
import { PageLoader, Spinner } from "../components/ui/Spinner";
import { ProjectFormModal } from "../components/projects/ProjectFormModal";
import { TaskFormModal } from "../components/tasks/TaskFormModal";
import { TaskDrawer } from "../components/tasks/TaskDrawer";

export function ProjectDetailPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user: currentUser } = useAuth();
  const { fetchProjects, getRoleForProject } = useProjects();

  const [project, setProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("tasks"); // tasks | members | notes

  // Project edit/delete
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [deleteProjectOpen, setDeleteProjectOpen] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);

  // Tasks UI
  const [taskView, setTaskView] = useState("board"); // board | list
  const [taskQuery, setTaskQuery] = useState("");
  const [taskStatusFilter, setTaskStatusFilter] = useState("all");
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskModalDefaultStatus, setTaskModalDefaultStatus] = useState(TASK_STATUS.TODO);
  const [editingTask, setEditingTask] = useState(null);
  const [selectedTaskId, setSelectedTaskId] = useState(null);

  // Members UI
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState(USER_ROLES.MEMBER);
  const [memberError, setMemberError] = useState("");
  const [addingMember, setAddingMember] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState(null);
  const [removingMember, setRemovingMember] = useState(false);

  // Notes UI
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [noteContent, setNoteContent] = useState("");
  const [noteError, setNoteError] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [noteToDelete, setNoteToDelete] = useState(null);
  const [deletingNote, setDeletingNote] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [projRes, memRes, taskRes, noteRes] = await Promise.all([
        projectAPI.getById(projectId),
        projectAPI.getMembers(projectId),
        taskAPI.list(projectId),
        noteAPI.list(projectId),
      ]);
      setProject(projRes.data?.data || null);
      setMembers(Array.isArray(memRes.data?.data) ? memRes.data.data : []);
      setTasks(Array.isArray(taskRes.data?.data) ? taskRes.data.data : []);
      setNotes(Array.isArray(noteRes.data?.data) ? noteRes.data.data : []);
    } catch (err) {
      setError(
        extractApiError(
          err,
          "Project not found or you do not have access to it.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    setActiveTab("tasks");
    setSelectedTaskId(null);
    loadAll();
  }, [loadAll]);

  const role = useMemo(() => {
    const fromMembers = members.find(
      (m) => m?.user?._id && m.user._id === currentUser?._id,
    )?.role;
    return fromMembers || getRoleForProject(projectId) || USER_ROLES.MEMBER;
  }, [members, currentUser, getRoleForProject, projectId]);

  const isAdmin = canManageProject(role);
  const allowMemberAdmin = canManageMembers(role);
  const allowTaskAdmin = canManageTasks(role);
  const allowNoteAdmin = canManageNotes(role);

  const refreshTasks = useCallback(async () => {
    try {
      const res = await taskAPI.list(projectId);
      setTasks(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch {
      // silent
    }
  }, [projectId]);

  const refreshMembers = useCallback(async () => {
    try {
      const res = await projectAPI.getMembers(projectId);
      setMembers(Array.isArray(res.data?.data) ? res.data.data : []);
      await fetchProjects();
    } catch {
      // silent
    }
  }, [projectId, fetchProjects]);

  const refreshNotes = useCallback(async () => {
    try {
      const res = await noteAPI.list(projectId);
      setNotes(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch {
      // silent
    }
  }, [projectId]);

  const filteredTasks = useMemo(() => {
    const q = taskQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (taskStatusFilter !== "all" && t.status !== taskStatusFilter) return false;
      if (!q) return true;
      return (
        t.title?.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        getDisplayName(t.assignedTo).toLowerCase().includes(q)
      );
    });
  }, [tasks, taskQuery, taskStatusFilter]);

  const handleDeleteProject = async () => {
    setDeletingProject(true);
    try {
      await projectAPI.remove(projectId);
      toast.success("Project deleted.");
      await fetchProjects();
      navigate("/app", { replace: true });
    } catch (err) {
      toast.error(extractApiError(err, "Failed to delete project."));
    } finally {
      setDeletingProject(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setMemberError("");
    if (!memberEmail.trim()) {
      setMemberError("Please enter the user's email address.");
      return;
    }
    setAddingMember(true);
    try {
      await projectAPI.addMember(projectId, {
        email: memberEmail.trim(),
        role: memberRole,
      });
      toast.success("Member added to project.");
      setMemberEmail("");
      setMemberRole(USER_ROLES.MEMBER);
      setAddMemberOpen(false);
      await refreshMembers();
    } catch (err) {
      setMemberError(extractApiError(err, "Failed to add member."));
    } finally {
      setAddingMember(false);
    }
  };

  const handleChangeMemberRole = async (userId, newRole) => {
    try {
      await projectAPI.updateMemberRole(projectId, userId, newRole);
      toast.success(`Role updated to ${ROLE_META[newRole]?.label || newRole}.`);
      await refreshMembers();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to update member role."));
    }
  };

  const handleRemoveMember = async () => {
    const targetUser = memberToRemove?.user;
    if (!targetUser?._id) return;
    setRemovingMember(true);
    try {
      await projectAPI.removeMember(projectId, targetUser._id);
      toast.success(`Removed ${getDisplayName(targetUser)} from project.`);
      setMemberToRemove(null);
      await refreshMembers();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to remove member."));
    } finally {
      setRemovingMember(false);
    }
  };

  const openCreateNote = () => {
    setEditingNote(null);
    setNoteContent("");
    setNoteError("");
    setNoteModalOpen(true);
  };

  const openEditNote = (note) => {
    setEditingNote(note);
    setNoteContent(note.content || "");
    setNoteError("");
    setNoteModalOpen(true);
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    setNoteError("");
    if (!noteContent.trim()) {
      setNoteError("Note content cannot be empty.");
      return;
    }
    setSavingNote(true);
    try {
      if (editingNote?._id) {
        await noteAPI.update(projectId, editingNote._id, {
          content: noteContent.trim(),
        });
        toast.success("Note updated.");
      } else {
        await noteAPI.create(projectId, { content: noteContent.trim() });
        toast.success("Note added.");
      }
      setNoteModalOpen(false);
      await refreshNotes();
    } catch (err) {
      setNoteError(extractApiError(err, "Failed to save note."));
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async () => {
    if (!noteToDelete?._id) return;
    setDeletingNote(true);
    try {
      await noteAPI.remove(projectId, noteToDelete._id);
      toast.success("Note deleted.");
      setNoteToDelete(null);
      await refreshNotes();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to delete note."));
    } finally {
      setDeletingNote(false);
    }
  };

  if (loading) {
    return <PageLoader label="Loading project workspace..." />;
  }

  if (error || !project) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-stone-200 bg-white p-8 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <AlertCircle className="h-5 w-5" />
        </div>
        <h1 className="mt-4 font-display text-lg font-bold text-stone-900">
          Unable to open project
        </h1>
        <p className="mt-1.5 text-sm text-stone-500">{error}</p>
        <Link
          to="/app"
          className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to projects
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb + Header */}
      <div>
        <Link
          to="/app"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All projects
        </Link>

        <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
                {project.name}
              </h1>
              <RoleBadge role={role} />
            </div>
            {project.description && (
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-stone-500">
                {project.description}
              </p>
            )}
            <p className="mt-2 text-xs text-stone-400">
              {members.length} member{members.length === 1 ? "" : "s"} &middot;{" "}
              {tasks.length} task{tasks.length === 1 ? "" : "s"} &middot;{" "}
              {notes.length} note{notes.length === 1 ? "" : "s"} &middot; Created{" "}
              {formatDate(project.createdAt)}
            </p>
          </div>

          {isAdmin && (
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setEditProjectOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit project
              </button>
              <button
                type="button"
                onClick={() => setDeleteProjectOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-stone-200">
        <nav className="-mb-px flex gap-6 overflow-x-auto">
          {[
            { id: "tasks", label: "Tasks", icon: CheckSquare, count: tasks.length },
            { id: "members", label: "Members", icon: Users, count: members.length },
            { id: "notes", label: "Notes", icon: StickyNote, count: notes.length },
          ].map(({ id, label, icon: Icon, count }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex shrink-0 items-center gap-2 border-b-2 pb-3 text-sm font-medium transition ${
                activeTab === id
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-stone-500 hover:border-stone-300 hover:text-stone-800"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] ${
                  activeTab === id
                    ? "bg-indigo-50 text-indigo-700"
                    : "bg-stone-100 text-stone-600"
                }`}
              >
                {count}
              </span>
            </button>
          ))}
        </nav>
      </div>

      {/* TASKS TAB */}
      {activeTab === "tasks" && (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-60">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={taskQuery}
                  onChange={(e) => setTaskQuery(e.target.value)}
                  placeholder="Search tasks..."
                  className="w-full rounded-xl border border-stone-200 bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <select
                value={taskStatusFilter}
                onChange={(e) => setTaskStatusFilter(e.target.value)}
                className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm text-stone-700 outline-none focus:border-indigo-500"
                aria-label="Filter tasks by status"
              >
                <option value="all">All statuses</option>
                {AVAILABLE_TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {TASK_STATUS_META[s].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-xl border border-stone-200 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setTaskView("board")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    taskView === "board"
                      ? "bg-stone-900 text-white"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  <Columns3 className="h-3.5 w-3.5" />
                  Board
                </button>
                <button
                  type="button"
                  onClick={() => setTaskView("list")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    taskView === "list"
                      ? "bg-stone-900 text-white"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                  List
                </button>
              </div>

              {allowTaskAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingTask(null);
                    setTaskModalDefaultStatus(TASK_STATUS.TODO);
                    setTaskModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800"
                >
                  <Plus className="h-4 w-4" />
                  New task
                </button>
              )}
            </div>
          </div>

          {!allowTaskAdmin && (
            <p className="text-xs text-stone-500">
              You have <strong>Member</strong> access. Click any task to view
              details, attachments, and mark subtasks complete.
            </p>
          )}

          {taskView === "board" ? (
            <div className="grid gap-4 lg:grid-cols-3">
              {AVAILABLE_TASK_STATUSES.map((statusKey) => {
                const meta = TASK_STATUS_META[statusKey];
                const colTasks = filteredTasks.filter((t) => t.status === statusKey);

                return (
                  <div
                    key={statusKey}
                    className="flex flex-col rounded-2xl border border-stone-200/90 bg-stone-100/60 p-3"
                  >
                    <div className="mb-3 flex items-center justify-between px-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                        <h3 className="text-xs font-semibold tracking-wide text-stone-700 uppercase">
                          {meta.label}
                        </h3>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-stone-500 ring-1 ring-stone-200/80">
                          {colTasks.length}
                        </span>
                      </div>

                      {allowTaskAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTask(null);
                            setTaskModalDefaultStatus(statusKey);
                            setTaskModalOpen(true);
                          }}
                          className="rounded-md p-1 text-stone-400 hover:bg-white hover:text-stone-700"
                          title={`Add ${meta.label} task`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex-1 space-y-2.5">
                      {colTasks.map((task) => (
                        <button
                          key={task._id}
                          type="button"
                          onClick={() => setSelectedTaskId(task._id)}
                          className="block w-full rounded-xl border border-stone-200 bg-white p-3.5 text-left shadow-2xs transition hover:border-indigo-300 hover:shadow-xs"
                        >
                          <p className="text-sm font-semibold text-stone-900">
                            {task.title}
                          </p>
                          {task.description && (
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone-500">
                              {task.description}
                            </p>
                          )}
                          <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-stone-500">
                            <div className="flex items-center gap-2.5">
                              {task.attachments?.length > 0 && (
                                <span className="inline-flex items-center gap-1">
                                  <Paperclip className="h-3 w-3 text-stone-400" />
                                  {task.attachments.length}
                                </span>
                              )}
                              <span>{formatDate(task.createdAt)}</span>
                            </div>

                            {task.assignedTo ? (
                              <div className="flex items-center gap-1.5">
                                <Avatar user={task.assignedTo} size="xs" />
                                <span className="max-w-[90px] truncate text-[11px] text-stone-600">
                                  {getDisplayName(task.assignedTo)}
                                </span>
                              </div>
                            ) : (
                              <span className="text-stone-300">Unassigned</span>
                            )}
                          </div>
                        </button>
                      ))}

                      {colTasks.length === 0 && (
                        <div className="rounded-xl border border-dashed border-stone-200/90 px-3 py-8 text-center text-xs text-stone-400">
                          No tasks in {meta.label}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
              {filteredTasks.length === 0 ? (
                <p className="px-6 py-12 text-center text-sm text-stone-400">
                  No tasks found.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-stone-200 bg-stone-50/70 text-xs font-semibold tracking-wider text-stone-500 uppercase">
                        <th className="px-5 py-3">Task</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Assignee</th>
                        <th className="px-4 py-3">Files</th>
                        <th className="px-4 py-3">Created</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {filteredTasks.map((task) => (
                        <tr
                          key={task._id}
                          onClick={() => setSelectedTaskId(task._id)}
                          className="cursor-pointer transition hover:bg-stone-50"
                        >
                          <td className="px-5 py-3.5">
                            <p className="font-medium text-stone-900">{task.title}</p>
                            {task.description && (
                              <p className="line-clamp-1 text-xs text-stone-500">
                                {task.description}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusBadge status={task.status} />
                          </td>
                          <td className="px-4 py-3.5">
                            {task.assignedTo ? (
                              <div className="flex items-center gap-2">
                                <Avatar user={task.assignedTo} size="xs" />
                                <span className="text-xs text-stone-700">
                                  {getDisplayName(task.assignedTo)}
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs text-stone-400">Unassigned</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-stone-500">
                            {task.attachments?.length || 0}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-stone-500">
                            {formatDate(task.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MEMBERS TAB */}
      {activeTab === "members" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-stone-900">
                Project members
              </h2>
              <p className="text-xs text-stone-500">
                {allowMemberAdmin
                  ? "Invite existing CollabKaro users by email and manage their project roles."
                  : "Only project Admins can add members, change roles, or remove members."}
              </p>
            </div>
            {allowMemberAdmin && (
              <button
                type="button"
                onClick={() => {
                  setMemberError("");
                  setMemberEmail("");
                  setMemberRole(USER_ROLES.MEMBER);
                  setAddMemberOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800"
              >
                <UserPlus className="h-4 w-4" />
                Add member
              </button>
            )}
          </div>

          <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[580px] text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-200 bg-stone-50/70 text-xs font-semibold tracking-wider text-stone-500 uppercase">
                    <th className="px-5 py-3">Member</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Joined</th>
                    {allowMemberAdmin && (
                      <th className="px-5 py-3 text-right">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {members.map((member) => {
                    const memberUser = member.user;
                    const isSelf = memberUser?._id === currentUser?._id;
                    return (
                      <tr key={memberUser?._id || member.createdAt}>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <Avatar user={memberUser} size="sm" />
                            <div>
                              <p className="font-medium text-stone-900">
                                {getDisplayName(memberUser)}
                                {isSelf && (
                                  <span className="ml-1.5 text-[11px] font-normal text-stone-400">
                                    (you)
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-stone-500">
                                @{memberUser?.username || "unknown"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          {allowMemberAdmin && memberUser?._id ? (
                            <select
                              value={member.role}
                              onChange={(e) =>
                                handleChangeMemberRole(
                                  memberUser._id,
                                  e.target.value,
                                )
                              }
                              className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-medium text-stone-700 outline-none focus:border-indigo-500 focus:bg-white"
                              aria-label={`Change role for ${getDisplayName(memberUser)}`}
                            >
                              {AVAILABLE_ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {ROLE_META[r].label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <RoleBadge role={member.role} />
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-stone-500">
                          {formatDate(member.createdAt)}
                        </td>
                        {allowMemberAdmin && (
                          <td className="px-5 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => setMemberToRemove(member)}
                              className="rounded-lg p-1.5 text-stone-400 transition hover:bg-rose-50 hover:text-rose-600"
                              title="Remove member"
                              aria-label={`Remove ${getDisplayName(memberUser)}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* NOTES TAB */}
      {activeTab === "notes" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-stone-900">
                Project notes
              </h2>
              <p className="text-xs text-stone-500">
                {allowNoteAdmin
                  ? "Share important project updates and references with all members."
                  : "All project members can view notes. Only Admins can create, edit, or delete notes."}
              </p>
            </div>
            {allowNoteAdmin && (
              <button
                type="button"
                onClick={openCreateNote}
                className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800"
              >
                <Plus className="h-4 w-4" />
                New note
              </button>
            )}
          </div>

          {notes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center">
              <StickyNote className="mx-auto h-7 w-7 text-stone-300" />
              <p className="mt-3 text-sm font-medium text-stone-700">
                No notes yet
              </p>
              <p className="mt-1 text-xs text-stone-400">
                {allowNoteAdmin
                  ? "Create the first note to keep your team aligned."
                  : "Notes added by project Admins will appear here."}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {notes.map((note) => (
                <article
                  key={note._id}
                  className="flex flex-col rounded-2xl border border-stone-200 bg-white p-5"
                >
                  <p className="flex-1 text-sm leading-relaxed whitespace-pre-wrap text-stone-700">
                    {note.content}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                    <div className="flex items-center gap-2 text-xs text-stone-500">
                      <Avatar user={note.createdBy} size="xs" />
                      <span className="font-medium text-stone-700">
                        {getDisplayName(note.createdBy)}
                      </span>
                      <span className="text-stone-300">&middot;</span>
                      <span>{formatDateTime(note.updatedAt || note.createdAt)}</span>
                    </div>

                    {allowNoteAdmin && (
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => openEditNote(note)}
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-800"
                          aria-label="Edit note"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setNoteToDelete(note)}
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Delete note"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals & Drawers */}
      <ProjectFormModal
        open={editProjectOpen}
        onClose={() => setEditProjectOpen(false)}
        project={project}
        onSaved={async (updated) => {
          setEditProjectOpen(false);
          if (updated) setProject(updated);
          await fetchProjects();
        }}
      />

      <ConfirmDialog
        open={deleteProjectOpen}
        onClose={() => setDeleteProjectOpen(false)}
        onConfirm={handleDeleteProject}
        title="Delete project"
        message={`Delete "${project.name}" and remove all member associations? This action cannot be undone.`}
        loading={deletingProject}
      />

      <TaskFormModal
        open={taskModalOpen}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        projectId={projectId}
        members={members}
        task={editingTask}
        defaultStatus={taskModalDefaultStatus}
        onSaved={async (savedTask) => {
          setTaskModalOpen(false);
          const wasEditing = Boolean(editingTask?._id);
          setEditingTask(null);
          await refreshTasks();
          if (wasEditing && savedTask?._id && selectedTaskId === savedTask._id) {
            // Re-open drawer with refreshed data by resetting id briefly
            setSelectedTaskId(null);
            setTimeout(() => setSelectedTaskId(savedTask._id), 0);
          }
        }}
      />

      <TaskDrawer
        open={Boolean(selectedTaskId)}
        onClose={() => setSelectedTaskId(null)}
        projectId={projectId}
        taskId={selectedTaskId}
        role={role}
        onEditTask={(t) => {
          setEditingTask(t);
          setTaskModalOpen(true);
        }}
        onTaskChanged={refreshTasks}
        onTaskDeleted={() => refreshTasks()}
      />

      <Modal
        open={addMemberOpen}
        onClose={() => setAddMemberOpen(false)}
        title="Add project member"
        description="Enter the email of a registered CollabKaro user and pick their role."
      >
        <form onSubmit={handleAddMember} className="space-y-4">
          {memberError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{memberError}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="member-email"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              User email
            </label>
            <input
              id="member-email"
              type="email"
              value={memberEmail}
              onChange={(e) => setMemberEmail(e.target.value)}
              placeholder="teammate@example.com"
              className="w-full rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
              required
            />
          </div>

          <div>
            <label
              htmlFor="member-role"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Role
            </label>
            <select
              id="member-role"
              value={memberRole}
              onChange={(e) => setMemberRole(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            >
              {AVAILABLE_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_META[r].label} — {ROLE_META[r].description}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setAddMemberOpen(false)}
              className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={addingMember}
              className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-60"
            >
              {addingMember && <Spinner className="h-3.5 w-3.5 text-white" />}
              Add member
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(memberToRemove)}
        onClose={() => setMemberToRemove(null)}
        onConfirm={handleRemoveMember}
        title="Remove member"
        confirmLabel="Remove"
        message={`Remove ${getDisplayName(memberToRemove?.user)} from "${project.name}"?`}
        loading={removingMember}
      />

      <Modal
        open={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        title={editingNote ? "Edit note" : "New project note"}
      >
        <form onSubmit={handleSaveNote} className="space-y-4">
          {noteError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{noteError}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="note-content"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Content
            </label>
            <textarea
              id="note-content"
              rows={5}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Write a note for your project team..."
              className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
              required
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setNoteModalOpen(false)}
              className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingNote}
              className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-60"
            >
              {savingNote && <Spinner className="h-3.5 w-3.5 text-white" />}
              {editingNote ? "Save note" : "Add note"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(noteToDelete)}
        onClose={() => setNoteToDelete(null)}
        onConfirm={handleDeleteNote}
        title="Delete note"
        message="Delete this project note? This action cannot be undone."
        loading={deletingNote}
      />
    </div>
  );
}
