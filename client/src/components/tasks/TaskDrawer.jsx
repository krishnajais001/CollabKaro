import { useCallback, useEffect, useState } from "react";
import {
  Check,
  ExternalLink,
  FileText,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { taskAPI } from "../../lib/api";
import {
  AVAILABLE_TASK_STATUSES,
  TASK_STATUS_META,
  canManageSubtasks,
  canManageTasks,
} from "../../lib/constants";
import {
  extractApiError,
  formatDateTime,
  formatFileSize,
  getDisplayName,
  isImageMime,
} from "../../lib/format";
import { useToast } from "../../context/ToastContext";
import { Avatar } from "../ui/Avatar";
import { StatusBadge } from "../ui/Badge";
import { Spinner } from "../ui/Spinner";
import { ConfirmDialog } from "../ui/ConfirmDialog";

export function TaskDrawer({
  open,
  onClose,
  projectId,
  taskId,
  role,
  onEditTask,
  onTaskChanged,
  onTaskDeleted,
}) {
  const toast = useToast();
  const canEditTask = canManageTasks(role);
  const canEditSubtasks = canManageSubtasks(role);

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [addingSubtask, setAddingSubtask] = useState(false);
  const [editingSubtaskId, setEditingSubtaskId] = useState(null);
  const [editingSubtaskTitle, setEditingSubtaskTitle] = useState("");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingTask, setDeletingTask] = useState(false);

  const loadTask = useCallback(async () => {
    if (!projectId || !taskId) return;
    setLoading(true);
    setError("");
    try {
      const res = await taskAPI.getById(projectId, taskId);
      setTask(res.data?.data || null);
    } catch (err) {
      setError(extractApiError(err, "Failed to load task details."));
    } finally {
      setLoading(false);
    }
  }, [projectId, taskId]);

  useEffect(() => {
    if (open && taskId) {
      loadTask();
    }
    if (!open) {
      setTask(null);
      setNewSubtaskTitle("");
      setEditingSubtaskId(null);
    }
  }, [open, taskId, loadTask]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !confirmDeleteOpen) onClose?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose, confirmDeleteOpen]);

  const handleStatusChange = async (newStatus) => {
    if (!canEditTask || !task) return;
    try {
      await taskAPI.update(projectId, task._id, { status: newStatus });
      setTask((prev) => ({ ...prev, status: newStatus }));
      onTaskChanged?.();
      toast.success(`Status changed to ${TASK_STATUS_META[newStatus].label}.`);
    } catch (err) {
      toast.error(extractApiError(err, "Could not update task status."));
    }
  };

  const handleAddSubtask = async (e) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;
    setAddingSubtask(true);
    try {
      const res = await taskAPI.createSubtask(projectId, task._id, {
        title: newSubtaskTitle.trim(),
      });
      const created = res.data?.data;
      setTask((prev) => ({
        ...prev,
        subtasks: [...(prev?.subtasks || []), created],
      }));
      setNewSubtaskTitle("");
      toast.success("Subtask added.");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to add subtask."));
    } finally {
      setAddingSubtask(false);
    }
  };

  const handleToggleSubtask = async (subtask) => {
    const nextValue = !subtask.isCompleted;
    // Optimistic update
    setTask((prev) => ({
      ...prev,
      subtasks: (prev?.subtasks || []).map((st) =>
        st._id === subtask._id ? { ...st, isCompleted: nextValue } : st,
      ),
    }));
    try {
      await taskAPI.updateSubtask(projectId, subtask._id, {
        isCompleted: nextValue,
      });
    } catch (err) {
      // Revert on failure
      setTask((prev) => ({
        ...prev,
        subtasks: (prev?.subtasks || []).map((st) =>
          st._id === subtask._id ? { ...st, isCompleted: !nextValue } : st,
        ),
      }));
      toast.error(extractApiError(err, "Could not update subtask."));
    }
  };

  const handleSaveSubtaskTitle = async (subtaskId) => {
    if (!editingSubtaskTitle.trim()) return;
    try {
      await taskAPI.updateSubtask(projectId, subtaskId, {
        title: editingSubtaskTitle.trim(),
      });
      setTask((prev) => ({
        ...prev,
        subtasks: (prev?.subtasks || []).map((st) =>
          st._id === subtaskId
            ? { ...st, title: editingSubtaskTitle.trim() }
            : st,
        ),
      }));
      setEditingSubtaskId(null);
      toast.success("Subtask renamed.");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to rename subtask."));
    }
  };

  const handleDeleteSubtask = async (subtaskId) => {
    try {
      await taskAPI.deleteSubtask(projectId, subtaskId);
      setTask((prev) => ({
        ...prev,
        subtasks: (prev?.subtasks || []).filter((st) => st._id !== subtaskId),
      }));
      toast.success("Subtask deleted.");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to delete subtask."));
    }
  };

  const handleDeleteTask = async () => {
    if (!task) return;
    setDeletingTask(true);
    try {
      await taskAPI.remove(projectId, task._id);
      toast.success("Task deleted.");
      setConfirmDeleteOpen(false);
      onTaskDeleted?.(task._id);
      onClose?.();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to delete task."));
    } finally {
      setDeletingTask(false);
    }
  };

  if (!open) return null;

  const subtasks = task?.subtasks || [];
  const completedCount = subtasks.filter((s) => s.isCompleted).length;
  const progressPct =
    subtasks.length > 0 ? Math.round((completedCount / subtasks.length) * 100) : 0;

  return (
    <>
      <div className="fixed inset-0 z-50 flex justify-end">
        <div
          className="fixed inset-0 bg-stone-900/30 backdrop-blur-[1px]"
          onClick={onClose}
        />
        <div className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-stone-200 bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-stone-100 px-6 py-4">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-stone-400">Task details</span>
              {task && <StatusBadge status={task.status} />}
            </div>
            <div className="flex items-center gap-1">
              {canEditTask && task && (
                <>
                  <button
                    type="button"
                    onClick={() => onEditTask?.(task)}
                    className="rounded-lg p-1.5 text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
                    title="Edit task"
                    aria-label="Edit task"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(true)}
                    className="rounded-lg p-1.5 text-stone-500 transition hover:bg-rose-50 hover:text-rose-600"
                    title="Delete task"
                    aria-label="Delete task"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onClose}
                className="ml-1 rounded-lg p-1.5 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
                aria-label="Close drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-6 py-6">
            {loading && (
              <div className="flex flex-col items-center justify-center gap-2 py-16 text-stone-500">
                <Spinner className="h-6 w-6 text-indigo-600" />
                <span className="text-sm">Loading task...</span>
              </div>
            )}

            {!loading && error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                {error}
              </div>
            )}

            {!loading && task && (
              <div className="space-y-7">
                {/* Title & description */}
                <div>
                  <h2 className="font-display text-xl font-bold text-stone-900">
                    {task.title}
                  </h2>
                  {task.description ? (
                    <p className="mt-2.5 text-sm leading-relaxed whitespace-pre-wrap text-stone-600">
                      {task.description}
                    </p>
                  ) : (
                    <p className="mt-2 text-sm text-stone-400 italic">
                      No description provided.
                    </p>
                  )}
                </div>

                {/* Metadata grid */}
                <div className="grid gap-4 rounded-2xl border border-stone-200 bg-[#FAFAF8] p-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                      Status
                    </p>
                    {canEditTask ? (
                      <select
                        value={task.status}
                        onChange={(e) => handleStatusChange(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm font-medium text-stone-800 outline-none focus:border-indigo-500"
                      >
                        {AVAILABLE_TASK_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {TASK_STATUS_META[s].label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="mt-1.5">
                        <StatusBadge status={task.status} />
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                      Assigned to
                    </p>
                    {task.assignedTo ? (
                      <div className="mt-1.5 flex items-center gap-2">
                        <Avatar user={task.assignedTo} size="xs" />
                        <span className="truncate text-sm font-medium text-stone-800">
                          {getDisplayName(task.assignedTo)}
                        </span>
                      </div>
                    ) : (
                      <p className="mt-1.5 text-sm text-stone-400">Unassigned</p>
                    )}
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                      Created
                    </p>
                    <p className="mt-1 text-xs text-stone-600">
                      {formatDateTime(task.createdAt)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                      Last updated
                    </p>
                    <p className="mt-1 text-xs text-stone-600">
                      {formatDateTime(task.updatedAt)}
                    </p>
                  </div>
                </div>

                {/* Subtasks */}
                <section>
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-semibold text-stone-900">
                      Subtasks
                    </h3>
                    {subtasks.length > 0 && (
                      <span className="text-xs font-medium text-stone-500">
                        {completedCount}/{subtasks.length} completed ({progressPct}%)
                      </span>
                    )}
                  </div>

                  {subtasks.length > 0 && (
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  )}

                  <ul className="mt-3 space-y-2">
                    {subtasks.map((st) => (
                      <li
                        key={st._id}
                        className="group flex items-start gap-3 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 transition hover:border-stone-300"
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleSubtask(st)}
                          className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition ${
                            st.isCompleted
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-stone-300 bg-white hover:border-indigo-500"
                          }`}
                          aria-label={
                            st.isCompleted
                              ? "Mark subtask incomplete"
                              : "Mark subtask complete"
                          }
                        >
                          {st.isCompleted && <Check className="h-3 w-3 stroke-[3]" />}
                        </button>

                        <div className="min-w-0 flex-1">
                          {editingSubtaskId === st._id ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={editingSubtaskTitle}
                                onChange={(e) => setEditingSubtaskTitle(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") handleSaveSubtaskTitle(st._id);
                                  if (e.key === "Escape") setEditingSubtaskId(null);
                                }}
                                autoFocus
                                className="w-full rounded-lg border border-indigo-400 px-2 py-1 text-sm outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveSubtaskTitle(st._id)}
                                className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-700"
                              >
                                Save
                              </button>
                            </div>
                          ) : (
                            <p
                              className={`text-sm leading-snug ${
                                st.isCompleted
                                  ? "text-stone-400 line-through"
                                  : "text-stone-800"
                              }`}
                            >
                              {st.title}
                            </p>
                          )}
                        </div>

                        {canEditSubtasks && editingSubtaskId !== st._id && (
                          <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSubtaskId(st._id);
                                setEditingSubtaskTitle(st.title);
                              }}
                              className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                              aria-label="Edit subtask title"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSubtask(st._id)}
                              className="rounded p-1 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                              aria-label="Delete subtask"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>

                  {subtasks.length === 0 && (
                    <p className="mt-3 rounded-xl border border-dashed border-stone-200 px-4 py-4 text-center text-xs text-stone-400">
                      No subtasks yet.
                    </p>
                  )}

                  {canEditSubtasks ? (
                    <form onSubmit={handleAddSubtask} className="mt-3 flex gap-2">
                      <input
                        type="text"
                        value={newSubtaskTitle}
                        onChange={(e) => setNewSubtaskTitle(e.target.value)}
                        placeholder="Add a subtask..."
                        className="flex-1 rounded-xl border border-stone-200 bg-stone-50/60 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-indigo-500 focus:bg-white"
                      />
                      <button
                        type="submit"
                        disabled={addingSubtask || !newSubtaskTitle.trim()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </form>
                  ) : (
                    <p className="mt-2.5 text-[11px] text-stone-400">
                      Members can mark subtasks complete or incomplete. Admins and
                      Project Admins can add or edit subtasks.
                    </p>
                  )}
                </section>

                {/* Attachments */}
                <section>
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-semibold text-stone-900">
                      Attachments
                    </h3>
                    <span className="text-xs text-stone-400">
                      {(task.attachments || []).length} file
                      {(task.attachments || []).length === 1 ? "" : "s"}
                    </span>
                  </div>

                  {task.attachments && task.attachments.length > 0 ? (
                    <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                      {task.attachments.map((att, idx) => {
                        const fileName =
                          att.url?.split("/").pop() || `Attachment ${idx + 1}`;
                        const isImg = isImageMime(att.mimetype, att.url);
                        return (
                          <a
                            key={att._id || `${att.url}-${idx}`}
                            href={att.url}
                            target="_blank"
                            rel="noreferrer"
                            className="group overflow-hidden rounded-xl border border-stone-200 bg-white transition hover:border-indigo-300"
                          >
                            {isImg ? (
                              <div className="h-28 overflow-hidden bg-stone-100">
                                <img
                                  src={att.url}
                                  alt={fileName}
                                  className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                                />
                              </div>
                            ) : (
                              <div className="flex h-20 items-center justify-center bg-stone-50 text-stone-400">
                                <FileText className="h-7 w-7" />
                              </div>
                            )}
                            <div className="flex items-center justify-between gap-2 px-3 py-2">
                              <div className="min-w-0">
                                <p className="truncate text-xs font-medium text-stone-800">
                                  {fileName}
                                </p>
                                <p className="text-[10px] text-stone-400">
                                  {formatFileSize(att.size)}
                                </p>
                              </div>
                              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-stone-400 group-hover:text-indigo-600" />
                            </div>
                          </a>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="mt-3 rounded-xl border border-dashed border-stone-200 px-4 py-4 text-center text-xs text-stone-400">
                      No files attached to this task.
                    </p>
                  )}
                </section>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDeleteTask}
        title="Delete task"
        message={`Delete "${task?.title || "this task"}" and all of its subtasks? This action cannot be undone.`}
        loading={deletingTask}
      />
    </>
  );
}
