import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { projectAPI } from "../../lib/api";
import { extractApiError } from "../../lib/format";
import { useToast } from "../../context/ToastContext";
import { Modal } from "../ui/Modal";
import { Spinner } from "../ui/Spinner";

export function ProjectFormModal({ open, onClose, project = null, onSaved }) {
  const isEditing = Boolean(project?._id);
  const toast = useToast();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setName(project?.name || "");
      setDescription(project?.description || "");
      setError("");
    }
  }, [open, project]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Project name is required.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
      };
      const res = isEditing
        ? await projectAPI.update(project._id, payload)
        : await projectAPI.create(payload);

      toast.success(
        isEditing
          ? "Project updated successfully."
          : "Project created! You are now its Admin.",
      );
      onSaved?.(res.data?.data);
    } catch (err) {
      setError(
        extractApiError(
          err,
          isEditing ? "Failed to update project." : "Failed to create project.",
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
      title={isEditing ? "Edit project" : "Create new project"}
      description={
        isEditing
          ? "Update this project's name and description."
          : "You'll automatically be assigned the Admin role for this project."
      }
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
            htmlFor="project-name"
            className="mb-1.5 block text-sm font-medium text-stone-700"
          >
            Project name <span className="text-rose-500">*</span>
          </label>
          <input
            id="project-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Mobile App Launch"
            className="w-full rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
            required
          />
        </div>

        <div>
          <label
            htmlFor="project-description"
            className="mb-1.5 flex items-center justify-between text-sm font-medium text-stone-700"
          >
            <span>Description</span>
            <span className="text-[11px] font-normal text-stone-400">Optional</span>
          </label>
          <textarea
            id="project-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Briefly describe the goal or scope of this project..."
            className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
          />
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
            {isEditing ? "Save changes" : "Create project"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
