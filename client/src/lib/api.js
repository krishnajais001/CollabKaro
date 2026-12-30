import axios from "axios";

const api = axios.create({
  baseURL: "/api/v1",
  withCredentials: true,
});

let isRefreshing = false;
let pendingQueue = [];

const processQueue = (error) => {
  pendingQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve();
    }
  });
  pendingQueue = [];
};

const AUTH_NO_REFRESH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh-token",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/verify-email",
];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const url = originalRequest?.url || "";

    const shouldSkipRefresh = AUTH_NO_REFRESH_PATHS.some((p) => url.includes(p));

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !shouldSkipRefresh
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        }).then(() => api(originalRequest));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await api.post("/auth/refresh-token");
        processQueue(null);
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError);
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

// System health check (note: mounted with capital V1 in server/src/app.js)
export const healthAPI = {
  check: () => axios.get("/api/V1/healthcheck", { withCredentials: true }),
};

// Authentication endpoints matching server/src/routes/auth.routes.js
export const authAPI = {
  register: (payload) => api.post("/auth/register", payload),
  login: (payload) => api.post("/auth/login", payload),
  logout: () => api.post("/auth/logout"),
  // NOTE: backend defines POST /api/v1/auth/current-user
  getCurrentUser: () => api.post("/auth/current-user"),
  refreshToken: () => api.post("/auth/refresh-token"),
  changePassword: (payload) => api.post("/auth/change-password", payload),
  forgotPassword: (payload) => api.post("/auth/forgot-password", payload),
  resetPassword: (resetToken, payload) =>
    api.post(`/auth/reset-password/${resetToken}`, payload),
  verifyEmail: (verificationToken) =>
    api.get(`/auth/verify-email/${verificationToken}`),
  resendEmailVerification: () => api.post("/auth/resend-email-verification"),
};

// Project endpoints matching server/src/routes/project.routes.js
export const projectAPI = {
  list: () => api.get("/projects"),
  getById: (projectId) => api.get(`/projects/${projectId}`),
  create: (payload) => api.post("/projects", payload),
  update: (projectId, payload) => api.put(`/projects/${projectId}`, payload),
  remove: (projectId) => api.delete(`/projects/${projectId}`),

  getMembers: (projectId) => api.get(`/projects/${projectId}/members`),
  addMember: (projectId, payload) =>
    api.post(`/projects/${projectId}/members`, payload),
  // NOTE: backend expects { newRole } in body
  updateMemberRole: (projectId, userId, newRole) =>
    api.put(`/projects/${projectId}/members/${userId}`, { newRole }),
  removeMember: (projectId, userId) =>
    api.delete(`/projects/${projectId}/members/${userId}`),
};

// Task & subtask endpoints matching server/src/routes/task.routes.js
export const taskAPI = {
  list: (projectId) => api.get(`/tasks/${projectId}`),
  getById: (projectId, taskId) => api.get(`/tasks/${projectId}/t/${taskId}`),
  create: (projectId, payload, files = []) => {
    const formData = new FormData();
    formData.append("title", payload.title);
    if (payload.description !== undefined && payload.description !== "") {
      formData.append("description", payload.description);
    }
    if (payload.assignedTo) {
      formData.append("assignedTo", payload.assignedTo);
    }
    if (payload.status) {
      formData.append("status", payload.status);
    }
    files.forEach((file) => formData.append("attachments", file));
    return api.post(`/tasks/${projectId}`, formData);
  },
  update: (projectId, taskId, payload, files = []) => {
    if (files.length > 0) {
      const formData = new FormData();
      if (payload.title !== undefined) formData.append("title", payload.title);
      if (payload.description !== undefined) {
        formData.append("description", payload.description);
      }
      if (payload.assignedTo !== undefined) {
        formData.append("assignedTo", payload.assignedTo);
      }
      if (payload.status !== undefined) formData.append("status", payload.status);
      files.forEach((file) => formData.append("attachments", file));
      return api.put(`/tasks/${projectId}/t/${taskId}`, formData);
    }
    return api.put(`/tasks/${projectId}/t/${taskId}`, payload);
  },
  remove: (projectId, taskId) => api.delete(`/tasks/${projectId}/t/${taskId}`),

  createSubtask: (projectId, taskId, payload) =>
    api.post(`/tasks/${projectId}/t/${taskId}/subtasks`, payload),
  updateSubtask: (projectId, subTaskId, payload) =>
    api.put(`/tasks/${projectId}/st/${subTaskId}`, payload),
  deleteSubtask: (projectId, subTaskId) =>
    api.delete(`/tasks/${projectId}/st/${subTaskId}`),
};

// Note endpoints matching server/src/routes/note.routes.js
export const noteAPI = {
  list: (projectId) => api.get(`/notes/${projectId}`),
  getById: (projectId, noteId) => api.get(`/notes/${projectId}/n/${noteId}`),
  create: (projectId, payload) => api.post(`/notes/${projectId}`, payload),
  update: (projectId, noteId, payload) =>
    api.put(`/notes/${projectId}/n/${noteId}`, payload),
  remove: (projectId, noteId) => api.delete(`/notes/${projectId}/n/${noteId}`),
};

export default api;
