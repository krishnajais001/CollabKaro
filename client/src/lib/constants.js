export const USER_ROLES = {
  ADMIN: "admin",
  PROJECT_ADMIN: "project_admin",
  MEMBER: "member",
};

export const ROLE_META = {
  [USER_ROLES.ADMIN]: {
    label: "Admin",
    shortLabel: "Admin",
    badgeClass: "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200/80",
    dotClass: "bg-indigo-500",
    description: "Full access to project settings, members, tasks, subtasks, and notes.",
  },
  [USER_ROLES.PROJECT_ADMIN]: {
    label: "Project Admin",
    shortLabel: "Proj. Admin",
    badgeClass: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/80",
    dotClass: "bg-amber-500",
    description: "Can create, edit, and delete tasks and subtasks; view members and notes.",
  },
  [USER_ROLES.MEMBER]: {
    label: "Member",
    shortLabel: "Member",
    badgeClass: "bg-stone-100 text-stone-700 ring-1 ring-inset ring-stone-200/90",
    dotClass: "bg-stone-400",
    description: "Can view projects, tasks, members, and notes, and toggle subtask completion.",
  },
};

export const AVAILABLE_ROLES = [
  USER_ROLES.ADMIN,
  USER_ROLES.PROJECT_ADMIN,
  USER_ROLES.MEMBER,
];

export const TASK_STATUS = {
  TODO: "todo",
  IN_PROGRESS: "in_progress",
  DONE: "done",
};

export const TASK_STATUS_META = {
  [TASK_STATUS.TODO]: {
    label: "Todo",
    badgeClass: "bg-stone-100 text-stone-700 ring-1 ring-inset ring-stone-200",
    dotClass: "bg-stone-400",
    columnHeaderClass: "text-stone-700",
  },
  [TASK_STATUS.IN_PROGRESS]: {
    label: "In Progress",
    badgeClass: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
    dotClass: "bg-amber-500",
    columnHeaderClass: "text-amber-800",
  },
  [TASK_STATUS.DONE]: {
    label: "Done",
    badgeClass: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
    dotClass: "bg-emerald-500",
    columnHeaderClass: "text-emerald-800",
  },
};

export const AVAILABLE_TASK_STATUSES = [
  TASK_STATUS.TODO,
  TASK_STATUS.IN_PROGRESS,
  TASK_STATUS.DONE,
];

export const MAX_ATTACHMENTS = 5;
export const MAX_ATTACHMENT_SIZE_BYTES = 1 * 1000 * 1000; // Matches multer limit (1 MB)

export const canManageProject = (role) => role === USER_ROLES.ADMIN;
export const canManageMembers = (role) => role === USER_ROLES.ADMIN;
export const canManageNotes = (role) => role === USER_ROLES.ADMIN;
export const canManageTasks = (role) =>
  role === USER_ROLES.ADMIN || role === USER_ROLES.PROJECT_ADMIN;
export const canManageSubtasks = (role) =>
  role === USER_ROLES.ADMIN || role === USER_ROLES.PROJECT_ADMIN;
