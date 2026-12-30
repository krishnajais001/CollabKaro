# CollabKaro

CollabKaro is a full-stack collaborative project management application built with **React 19 + Vite** on the client and **Express 5 + MongoDB/Mongoose 9** on the server. It supports user authentication with JWT cookies and refresh rotation, project-scoped role-based access control (RBAC), task boards/lists with file attachments, subtasks, team member management, and project notes.

> Product requirements are maintained in [`docs/prd.md`](docs/prd.md).

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Architecture & Request Flow](#architecture--request-flow)
- [Project Structure & File Guide](#project-structure--file-guide)
- [Environment Variables](#environment-variables)
- [Getting Started](#getting-started)
- [Scripts](#scripts)
- [API Endpoints](#api-endpoints)
- [Data Models & RBAC Matrix](#data-models--rbac-matrix)
- [File Uploads](#file-uploads)
- [Developer Conventions](#developer-conventions)
- [Known Issues & Security Notes](#known-issues--security-notes)

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Client** | React `19.3.1`, Vite `8.4.5`, React Router `7.18.8`, Axios `1.23.0`, Tailwind CSS `4.3.5`, `lucide-react` |
| **Server** | Node.js (ES Modules), Express `5.3.0`, Mongoose `9.13.6`, `jsonwebtoken`, `bcrypt`, `express-validator`, `multer`, `cors`, `dotenv`, `nodemailer`, `mailgen` |
| **Database** | MongoDB |
| **Tooling** | `nodemon`, `prettier` (server), `oxlint` (client) |

---

## Architecture & Request Flow

```text
Browser (http://localhost:5173)
  │
  ├─ React Router (Public routes + ProtectedRoute/PublicOnlyRoute)
  ├─ Axios instance (client/src/lib/api.js, baseURL: "/api/v1", withCredentials: true)
  │   └─ Response interceptor queues 401s and retries after POST /auth/refresh-token
  │
  ▼  (Vite dev proxy forwards /api and /images → http://localhost:8000)
Express Server (server/src/app.js)
  │
  ├─ express.json / express.urlencoded (16kb limit)
  ├─ express.static("public")
  ├─ Cookie parsing middleware (populates req.cookies)
  ├─ CORS (credentials: true)
  ├─ Route handlers (/api/V1/healthcheck, /api/v1/{auth,projects,tasks,notes})
  │   ├─ verifyJWT (cookie accessToken or Authorization: Bearer <token>)
  │   ├─ validateProjectPermission(roles[]) (checks ProjectMember for :projectId)
  │   ├─ Multer upload middleware (task attachments only, max 5 files × 1 MB)
  │   ├─ express-validator chains + validate middleware (returns 422 on error)
  │   └─ Controller (wrapped in asyncHandler)
  ├─ Centralized errorHandler (formats ApiError as JSON)
  │
  ▼
MongoDB (via Mongoose models in server/src/models/)
```

---

## Project Structure & File Guide

```text
.
├── .gitignore                 # Root ignore rules (node_modules/, .env)
├── README.md                  # Developer documentation (this file)
├── docs/
│   └── prd.md                 # Product Requirements Document
├── client/                    # React + Vite frontend
└── server/                    # Express + Mongoose backend
```

### Server (`server/`)

| Path | Responsibility |
| --- | --- |
| `package.json` | ESM package config (`"type": "module"`), dependencies, and `start`/`dev` scripts. |
| `.prettierrc` | Server Prettier rules (2 spaces, double quotes, semicolons, trailing commas). |
| `.prettierignore` | Files excluded from Prettier formatting. |
| `.env` | Local runtime configuration (git-ignored; see [Environment Variables](#environment-variables)). |
| `public/images/` | Local disk destination for Multer task attachment uploads. |
| `src/index.js` | Loads `.env`, connects to MongoDB via `connectDB()`, and starts the HTTP server on `PORT` (default `8000`). |
| `src/app.js` | Configures Express middleware (JSON/urlencoded body limits, static files, cookie parsing, CORS), mounts routers, and attaches `errorHandler`. |
| `src/config/dbConnect.js` | Connects Mongoose to `process.env.MONGO_URI`; exits process on failure. |

#### Server Routes (`server/src/routes/`)

| File | Mount Path | Responsibility |
| --- | --- | --- |
| `healthcheck.routes.js` | `/api/V1/healthcheck` | Exposes `GET /` server status endpoint. |
| `auth.routes.js` | `/api/v1/auth` | Registration, login, email verification, token refresh, password reset/change, logout, and current-user routes. |
| `project.routes.js` | `/api/v1/projects` | Project CRUD and project member management; applies `verifyJWT` to all routes. |
| `task.routes.js` | `/api/v1/tasks` | Task and subtask CRUD with Multer attachment uploads; applies `verifyJWT` to all routes. |
| `note.routes.js` | `/api/v1/notes` | Project note CRUD; applies `verifyJWT` to all routes. |

#### Server Middleware (`server/src/middleware/`)

| File | Responsibility |
| --- | --- |
| `auth.middleware.js` | `verifyJWT` authenticates requests via `accessToken` cookie or `Authorization: Bearer` header and attaches `req.user` (without sensitive fields). `validateProjectPermission(roles)` verifies valid `:projectId`, looks up `ProjectMember`, attaches `req.user.role`, and enforces allowed roles. |
| `validator.middleware.js` | Reads `express-validator` results and throws `ApiError(422, ...)` with field-level messages. |
| `multer.middleware.js` | Disk storage saving uploads to `./public/images` with `${Date.now()}-${originalname}` and a `1,000,000` byte (1 MB) per-file limit. |
| `error.middleware.js` | Global Express error handler returning `{ statusCode, data: null, message, success: false, errors }`. |

#### Server Controllers (`server/src/controllers/`)

| File | Responsibility |
| --- | --- |
| `healthcheck.controllers.js` | Returns `200` with `{ message: "Server is running" }`. |
| `auth.controllers.js` | Implements auth lifecycle: cookie helpers (`httpOnly`, `secure`/`sameSite` by `NODE_ENV`), access/refresh token generation & SHA-256 refresh rotation, registration, login, logout, current user, email verification/resend, forgot/reset password, and change password. |
| `project.controllers.js` | Aggregates user projects with member counts, manages project CRUD, and handles adding/listing/updating/removing project members. |
| `task.controllers.js` | Manages task CRUD (with attachment metadata mapping), task detail aggregation (populates `assignedTo` and nested `subtasks` with `createdBy`), and subtask CRUD (members may toggle `isCompleted`; only `admin`/`project_admin` can edit `title`). |
| `note.controllers.js` | Manages project note CRUD scoped to `:projectId`, populating `createdBy`. |

#### Server Models (`server/src/models/`)

| File | Collection / Schema Notes |
| --- | --- |
| `user.models.js` | `avatar`, `username` (unique, lowercase), `email` (unique, lowercase), `fullName`, `password` (hashed via `bcrypt` in `pre("save")`), `isEmailVerified`, hashed `refreshToken`, `forgotPasswordToken`/`Expiry`, `emailVerificationToken`/`Expiry`. Instance methods: `isPasswordCorrect`, `generateAccessToken`, `generateRefreshToken`, `hashToken`, `generateTemporaryToken`. |
| `project.models.js` | `name` (required, unique, trimmed), `description`, `createdBy` (`User` ref). |
| `projectmember.models.js` | Join table linking `user` (`User` ref), `project` (`Project` ref), and `role` (`admin` \| `project_admin` \| `member`, default `member`). |
| `task.models.js` | `title`, `description`, `project` (`Project` ref), `assignedTo`/`assignedBy` (`User` refs), `status` (`todo` \| `in_progress` \| `done`), and `attachments[]` (`url`, `mimetype`, `size`). |
| `subtask.models.js` | `title`, `task` (`Task` ref), `isCompleted` (default `false`), `createdBy` (`User` ref). |
| `note.models.js` | `project` (`Project` ref), `createdBy` (`User` ref), `content`. |

#### Server Validators & Utilities (`server/src/validators/`, `server/src/utils/`)

| File | Responsibility |
| --- | --- |
| `validators/index.js` | `express-validator` chains for auth, projects, members, tasks, subtasks, and notes. |
| `utils/constants.js` | `UserRolesEnum`, `AvailableUserRole`, `TaskStatusEnum`, `AvailableTaskStatues`. |
| `utils/api-response.js` | Standard success envelope: `{ statusCode, data, message, success }`. |
| `utils/api-error.js` | Custom `Error` subclass carrying `statusCode`, `errors`, `data: null`, and `success: false`. |
| `utils/async-handler.js` | Wraps async route handlers to forward rejected promises to Express `next(err)`. |
| `utils/mail.js` | Nodemailer + Mailgen email sender for email verification and password reset templates (reads Mailtrap SMTP env vars). |

---

### Client (`client/`)

| Path | Responsibility |
| --- | --- |
| `package.json` | React 19, Vite 8, Tailwind v4, Axios, React Router v7 dependencies and scripts. |
| `vite.config.js` | Vite dev server on port `5173` proxying `/api` and `/images` to `http://localhost:8000`. |
| `index.html` | App shell HTML loading Google Fonts (`Inter`, `JetBrains Mono`, `Plus Jakarta Sans`). |
| `src/main.jsx` | React root mount. |
| `src/index.css` | Tailwind CSS entry and global styling. |
| `src/App.jsx` | Defines route tree: public `/`, guest-only auth routes (`/login`, `/register`, `/forgot-password`), token routes (`/reset-password/:resetToken`, `/verify-email/:verificationToken`), and protected `/app` workspace routes (`/app`, `/app/projects/:projectId`, `/app/account`). |

#### Client State & Libraries (`client/src/context/`, `client/src/lib/`)

| File | Responsibility |
| --- | --- |
| `context/AuthContext.jsx` | Holds authenticated `user`, fetches current session via `POST /auth/current-user` on mount, exposes `login`, `register`, `logout`, `refreshUser`. |
| `context/ProjectsContext.jsx` | Fetches and caches the current user's projects when authenticated; provides `getRoleForProject(projectId)`. |
| `context/ToastContext.jsx` | Global toast notification provider (`success`, `error`, `info`) with auto-dismiss. |
| `lib/api.js` | Axios instance with `withCredentials: true`, automatic 401 refresh-token retry queue, and typed helper objects: `healthAPI`, `authAPI`, `projectAPI`, `taskAPI`, `noteAPI`. |
| `lib/constants.js` | Frontend role/status metadata, badge styles, attachment limits (`MAX_ATTACHMENTS = 5`, `1 MB`), and UI permission helpers (`canManageProject`, `canManageMembers`, `canManageNotes`, `canManageTasks`, `canManageSubtasks`). |
| `lib/format.js` | Formatting helpers: `getInitials`, `getDisplayName`, `formatDate`, `formatDateTime`, `formatFileSize`, `extractApiError`, `isUsableAvatarUrl`, `isImageMime`. |

#### Client Pages & Components (`client/src/pages/`, `client/src/components/`)

| Path | Responsibility |
| --- | --- |
| `pages/HomePage.jsx` | Public marketing/landing page. |
| `pages/LoginPage.jsx` | Email/password login form with post-login redirect back to requested route. |
| `pages/RegisterPage.jsx` | Account creation form (lowercases username client-side). |
| `pages/ForgotPasswordPage.jsx` | Requests a password reset email. |
| `pages/ResetPasswordPage.jsx` | Consumes `:resetToken` param to submit a new password. |
| `pages/VerifyEmailPage.jsx` | Auto-calls verification endpoint using `:verificationToken` on mount. |
| `pages/DashboardPage.jsx` | Workspace overview: project stats, search, role filters, create/edit/delete project actions. |
| `pages/ProjectDetailPage.jsx` | Project workspace with tabbed UI for **Tasks** (board/list views + filters), **Members** (invite, change role, remove), and **Notes** (CRUD). |
| `pages/AccountPage.jsx` | User profile summary, email verification resend, password change, manual token refresh, logout, and API health indicator. |
| `components/routing/RouteGuards.jsx` | `ProtectedRoute` (redirects guests to `/login`) and `PublicOnlyRoute` (redirects signed-in users to `/app`). |
| `components/auth/AuthLayout.jsx` | Shared layout wrapper for auth pages. |
| `components/layout/AppShell.jsx` | Authenticated app shell with collapsible sidebar (state persisted in `localStorage` key `collabkaro.sidebarCollapsed`). |
| `components/projects/ProjectFormModal.jsx` | Modal form for creating and editing projects. |
| `components/tasks/TaskFormModal.jsx` | Modal form for creating/editing tasks, selecting status/assignee, and picking up to 5 attachments (≤ 1 MB each). |
| `components/tasks/TaskDrawer.jsx` | Slide-over task detail view with subtask CRUD/completion toggles, attachment previews/links, and task delete confirmation. |
| `components/ui/*` | Reusable primitives: `Avatar`, `Badge` (`RoleBadge`, `StatusBadge`), `ConfirmDialog`, `Logo`, `Modal`, `Spinner` (`PageLoader`). |

---

## Environment Variables

Create `server/.env` with the following keys (never commit `.env` to git):

```env
PORT=8000
NODE_ENV=development
MONGO_URI=<your-mongodb-connection-string>
CORS_ORIGIN=http://localhost:5173

ACCESS_TOKEN_SECRET=<strong-random-secret>
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_SECRET=<different-strong-random-secret>
REFRESH_TOKEN_EXPIRY=10d

SERVER_URL=http://localhost:8000
FORGOT_PASSWORD_REDIRECT_URL=http://localhost:5173/reset-password

MAILTRAP_SMTP_HOST=sandbox.smtp.mailtrap.io
MAILTRAP_SMTP_PORT=2525
MAILTRAP_SMTP_USER=<mailtrap-user>
MAILTRAP_SMTP_PASS=<mailtrap-pass>
```

> **Note:** Leave `SERVER_URL` empty in local dev if you want attachment URLs stored as relative `/images/...` paths served through the Vite proxy. Always use two distinct, high-entropy values for `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET`.

---

## Getting Started

### Prerequisites

- Node.js 20+ (recommended) and npm
- A running MongoDB instance (local or Atlas)
- Mailtrap (or compatible SMTP) credentials for testing verification/reset emails

### 1. Install Dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 2. Configure Environment

Populate `server/.env` using the variables listed above. Ensure `server/public/images/` exists (tracked via `.gitkeep`).

### 3. Run in Development

Open two terminals:

```bash
# Terminal 1 — Backend API (http://localhost:8000)
cd server
npm run dev
```

```bash
# Terminal 2 — Frontend Client (http://localhost:5173)
cd client
npm run dev
```

Vite automatically proxies `/api` and `/images` requests from port `5173` to `http://localhost:8000`.

---

## Scripts

### Server (`server/package.json`)

| Command | Description |
| --- | --- |
| `npm run dev` | Runs `nodemon src/index.js` with auto-reload |
| `npm start` | Runs `node src/index.js` |

### Client (`client/package.json`)

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Vite dev server on port `5173` |
| `npm run build` | Builds production bundle into `client/dist/` |
| `npm run preview` | Previews the production build locally |
| `npm run lint` | Runs `oxlint` |

---

## API Endpoints

All endpoints return the standard envelope:

```json
{
  "statusCode": 200,
  "data": {},
  "message": "...",
  "success": true
}
```

### Health Check

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/V1/healthcheck/` | Public | Mounted with capital `V1` in `server/src/app.js` |

### Auth (`/api/v1/auth`)

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| `POST` | `/register` | Public | Creates user (`isEmailVerified: false`) and sends verification email |
| `POST` | `/login` | Public | Sets `accessToken` and `refreshToken` `httpOnly` cookies |
| `POST` | `/logout` | `verifyJWT` | Clears cookies and stored `refreshToken` |
| `POST` | `/current-user` | `verifyJWT` | **Note:** Implemented as `POST` (PRD lists `GET`) |
| `POST` | `/change-password` | `verifyJWT` | Requires `oldPassword` and `newPassword` |
| `POST` | `/refresh-token` | Public | Validates cookie or body `refreshToken` and rotates both tokens |
| `GET` | `/verify-email/:verificationToken` | Public | Verifies account email via SHA-256 matched token |
| `POST` | `/forgot-password` | Public | Emails password reset token link |
| `POST` | `/reset-password/:resetToken` | Public | Updates password using valid reset token |
| `POST` | `/resend-email-verification` | `verifyJWT` | Resends verification email for unverified users |

### Projects (`/api/v1/projects`)

| Method | Path | Auth / Role |
| --- | --- | --- |
| `GET` | `/` | `verifyJWT` (projects where current user is a member) |
| `POST` | `/` | `verifyJWT` (creator becomes project `admin`) |
| `GET` | `/:projectId` | `verifyJWT` + any project role |
| `PUT` | `/:projectId` | `verifyJWT` + `admin` |
| `DELETE` | `/:projectId` | `verifyJWT` + `admin` |
| `GET` | `/:projectId/members` | `verifyJWT` + any project role |
| `POST` | `/:projectId/members` | `verifyJWT` + `admin` |
| `PUT` | `/:projectId/members/:userId` | `verifyJWT` + `admin` (body: `{ newRole }`) |
| `DELETE` | `/:projectId/members/:userId` | `verifyJWT` + `admin` |

### Tasks & Subtasks (`/api/v1/tasks`)

| Method | Path | Auth / Role |
| --- | --- | --- |
| `GET` | `/:projectId` | `verifyJWT` + any project role |
| `POST` | `/:projectId` | `verifyJWT` + `admin` or `project_admin` (`multipart/form-data`, field `attachments`) |
| `GET` | `/:projectId/t/:taskId` | `verifyJWT` + any project role |
| `PUT` | `/:projectId/t/:taskId` | `verifyJWT` + `admin` or `project_admin` (`multipart/form-data` when adding files) |
| `DELETE` | `/:projectId/t/:taskId` | `verifyJWT` + `admin` or `project_admin` |
| `POST` | `/:projectId/t/:taskId/subtasks` | `verifyJWT` + `admin` or `project_admin` |
| `PUT` | `/:projectId/st/:subTaskId` | `verifyJWT` + any role (`isCompleted`); `title` edit restricted to `admin`/`project_admin` |
| `DELETE` | `/:projectId/st/:subTaskId` | `verifyJWT` + `admin` or `project_admin` |

### Notes (`/api/v1/notes`)

| Method | Path | Auth / Role |
| --- | --- | --- |
| `GET` | `/:projectId` | `verifyJWT` + any project role |
| `POST` | `/:projectId` | `verifyJWT` + `admin` |
| `GET` | `/:projectId/n/:noteId` | `verifyJWT` + any project role |
| `PUT` | `/:projectId/n/:noteId` | `verifyJWT` + `admin` |
| `DELETE` | `/:projectId/n/:noteId` | `verifyJWT` + `admin` |

---

## Data Models & RBAC Matrix

Roles are **project-scoped** via the `ProjectMember` collection (`admin`, `project_admin`, `member`).

| Action | `admin` | `project_admin` | `member` |
| --- | :---: | :---: | :---: |
| Create a project (becomes `admin`) | Yes (any signed-in user) | Yes (any signed-in user) | Yes (any signed-in user) |
| View project, members, tasks, notes | Yes | Yes | Yes |
| Update / delete project | Yes | No | No |
| Add / update role / remove members | Yes | No | No |
| Create / update / delete tasks | Yes | Yes | No |
| Create / delete subtasks & edit subtask title | Yes | Yes | No |
| Toggle subtask `isCompleted` | Yes | Yes | Yes |
| Create / update / delete notes | Yes | No | No |

---

## File Uploads

- Handled by Multer (`server/src/middleware/multer.middleware.js`) using the form field name `attachments`.
- Limits: **up to 5 files per request**, **1 MB (`1,000,000` bytes) per file** (mirrored in `client/src/lib/constants.js`).
- Stored on disk in `server/public/images/` and referenced in `Task.attachments[].url`.

---

## Developer Conventions

- **ES Modules everywhere:** Both `client` and `server` use `"type": "module"`; include `.js` extensions on all relative server imports.
- **Keep constants in sync:** Role strings (`admin`, `project_admin`, `member`), task statuses (`todo`, `in_progress`, `done`), and attachment limits live in both `server/src/utils/constants.js` and `client/src/lib/constants.js`.
- **Express 5 & Mongoose 9:** Async errors propagate cleanly; still wrap controllers with `asyncHandler` for consistency. Note that `server/src/app.js` uses `req.cookies` via custom middleware instead of `cookie-parser`.
- **PRD vs. Implementation Differences:**
  - `POST /api/v1/auth/current-user` (PRD specifies `GET`).
  - `GET /api/V1/healthcheck/` uses uppercase `V1` (PRD specifies `/api/v1/healthcheck/`).
  - Any authenticated user can create a project and become its `admin` (PRD table marks Create Project as Admin-only).
  - Verification links emailed by `auth.controllers.js` currently point to `/api/v1/users/verify-email/:token` instead of `/api/v1/auth/verify-email/:token` or the client's `/verify-email/:token` route.

---

## Known Issues & Security Notes

Before deploying to production, address these items tracked from the codebase security review:

- **Attachment access & upload safety:** `./public/images` is served publicly without auth (`express.static("public")`), and Multer has no `fileFilter` or filename sanitization (risk of unauthorized access and stored XSS via `.html`/`.svg`).
- **Missing security middleware:** Add `helmet`, `express-rate-limit` (especially on `/auth/*`), `cookie-parser` (current `decodeURIComponent` has no `try/catch`), and CSRF protection when `sameSite: "none"` is used in production.
- **CORS fallback bug:** An empty `CORS_ORIGIN=""` in `.env` produces `[""]`, bypassing the `http://localhost:5173` fallback.
- **Missing env vars in local `.env`:** `FORGOT_PASSWORD_REDIRECT_URL`, `SERVER_URL`, and `NODE_ENV` are not set; remove unused `UserName`/`Password` entries if unneeded.
- **Authorization & lifecycle hardening:** Verify `assignedTo` belongs to `projectId` on task create/update; revoke `refreshToken` on password reset/change; enforce strong password rules and `isEmailVerified`; cascade-delete tasks, subtasks, notes, and files on project/task deletion; guard against removing/demoting the last project `admin`.
- **Client unassign quirk:** `TaskFormModal.jsx` sends `assignedTo: ""` when clearing an assignee, which fails `express-validator`'s `.isMongoId()` check on `PUT /api/v1/tasks/:projectId/t/:taskId`.
- **Error handling:** Sanitize unexpected `500` error messages in `error.middleware.js` and raw JWT messages in `auth.middleware.js`.
