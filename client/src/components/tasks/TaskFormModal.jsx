import { useEffect, useState } from "react";
import { AlertCircle, Paperclip, Upload, X } from "lucide-react";
import { taskAPI } from "../../lib/api";
import {
  AVAILABLE_TASK_STATUSES,
  MAX_ATTACHMENTS,
  MAX_ATTACHMENT_SIZE_BYTES,
  TASK_STATUS,
  TASK_STATUS_META,
} from "../../lib/constants";
import { extractApiError, formatFileSize, getDisplayName } from "../../lib/format";
import { useToast } from "../../context/ToastContext";
import { Modal } from "../ui/Modal";
import { Spinner } from "../ui/Spinner";

export function TaskFormModal({
  open,
  onClose,
  projectId,
  members = [],
  task = null,
  defaultStatus = TASK_STATUS.TODO,
  onSaved,
}) {
  const isEditing = Boolean(task?._id);
  const toast = useToast();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState(TASK_STATUS.TODO);
  const [assignedTo, setAssignedTo] = useState("");
  const [files, setFiles] = useState([]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle(task?.title || "");
      setDescription(task?.description || "");
      setStatus(task?.status || defaultStatus || TASK_STATUS.TODO);
      const existingAssignee =
        typeof task?.assignedTo === "object"
          ? task?.assignedTo?._id
          : task?.assignedTo;
      setAssignedTo(existingAssignee || "");
      setFiles([]);
      setError("");
    }
  }, [open, task, defaultStatus]);

  const handleFileChange = (e) => {
    setError("");
    const picked = Array.from(e.target.files || []);
    if (picked.length === 0) return;

    const combined = [...files, ...picked];
    if (combined.length > MAX_ATTACHMENTS) {
      setError(`You can upload up to ${MAX_ATTACHMENTS} files at a time.`);
      e.target.value = "";
      return;
    }

    const oversized = picked.find((f) => f.size > MAX_ATTACHMENT_SIZE_BYTES);
    if (oversized) {
      setError(
        `"${oversized.name}" exceeds the 1 MB attachment limit (${formatFileSize(
          oversized.size,
        )}).`,
      );
      e.target.value = "";
      return;
    }

    setFiles(combined);
    e.target.value = "";
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Task title is required.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        status,
      };
      if (assignedTo) {
        payload.assignedTo = assignedTo;
      } else if (isEditing) {
        payload.assignedTo = "";
      }

      const res = isEditing
        ? await taskAPI.update(projectId, task._id, payload, files)
        : await taskAPI.create(projectId, payload, files);

      toast.success(
        isEditing ? "Task updated successfully." : "Task created successfully.",
      );
      onSaved?.(res.data?.data);
    } catch (err) {
      setError(
        extractApiError(
          err,
          isEditing ? "Failed to update task." : "Failed to create task.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit task" : "Create new task"}
      description={
        isEditing
          ? "Update task details or attach additional files."
          : "Add a task to this project with optional assignee and attachments."
      }
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="task-title"
            className="mb-1.5 block text-sm font-medium text-stone-700"
          >
            Title <span className="text-rose-500">*</span>
          </label>
          <input
            id="task-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Build project overview page"
            className="w-full rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
            required
          />
        </div>

        <div>
          <label
            htmlFor="task-description"
            className="mb-1.5 flex items-center justify-between text-sm font-medium text-stone-700"
          >
            <span>Description</span>
            <span className="text-[11px] font-normal text-stone-400">Optional</span>
          </label>
          <textarea
            id="task-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add context, acceptance criteria, or details..."
            className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="task-status"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Status
            </label>
            <select
              id="task-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 text-sm text-stone-900 transition outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
            >
              {AVAILABLE_TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {TASK_STATUS_META[s].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="task-assignee"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Assign to
            </label>
            <select
              id="task-assignee"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 text-sm text-stone-900 transition outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
            >
              <option value="">Unassigned</option>
              {members.map(({ user }) =>
                user?._id ? (
                  <option key={user._id} value={user._id}>
                    {getDisplayName(user)} (@{user.username})
                  </option>
                ) : null,
              )}
            </select>
          </div>
        </div>

        {/* Attachments */}
        <div>
          <label className="mb-1.5 flex items-center justify-between text-sm font-medium text-stone-700">
            <span>{isEditing ? "Add attachments" : "Attachments"}</span>
            <span className="text-[11px] font-normal text-stone-400">
              Max {MAX_ATTACHMENTS} files &middot; 1 MB each
            </span>
          </label>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50/60 px-4 py-4 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30">
            <Upload className="h-5 w-5 text-stone-400" />
            <span className="mt-1.5 text-xs font-medium text-stone-700">
              Click to select files
            </span>
            <span className="mt-0.5 text-[11px] text-stone-400">
              {isEditing
                ? "New files are appended to existing task attachments."
                : "Images, PDFs, or documents up to 1 MB each."}
            </span>
            <input
              type="file"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {files.length > 0 && (
            <ul className="mt-2.5 space-y-1.5">
              {files.map((file, idx) => (
                <li
                  key={`${file.name}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Paperclip className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                    <span className="truncate font-medium text-stone-700">
                      {file.name}
                    </span>
                    <span className="shrink-0 text-stone-400">
                      {formatFileSize(file.size)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    className="rounded p-0.5 text-stone-400 hover:bg-stone-100 hover:text-rose-600"
                    aria-label={`Remove ${file.name}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-60"
          >
            {submitting && <Spinner className="h-3.5 w-3.5 text-white" />}
            {isEditing ? "Save changes" : "Create task"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
