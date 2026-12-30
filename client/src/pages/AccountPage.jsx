import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  LogOut,
  MailCheck,
  MailWarning,
  RefreshCw,
  Server,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { authAPI, healthAPI } from "../lib/api";
import { extractApiError, formatDate, getDisplayName } from "../lib/format";
import { Avatar } from "../components/ui/Avatar";
import { Spinner } from "../components/ui/Spinner";

export function AccountPage() {
  const { user, logout, refreshUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");
  const [changingPw, setChangingPw] = useState(false);

  const [resending, setResending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [health, setHealth] = useState({ state: "checking", message: "" });

  useEffect(() => {
    let active = true;
    healthAPI
      .check()
      .then((res) => {
        if (active) {
          setHealth({
            state: "online",
            message: res.data?.data?.message || "Server is running",
          });
        }
      })
      .catch(() => {
        if (active) {
          setHealth({
            state: "offline",
            message: "Unable to reach the backend API",
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError("");
    setPwSuccess("");

    if (!oldPassword || !newPassword) {
      setPwError("Both current and new passwords are required.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("New passwords do not match.");
      return;
    }

    setChangingPw(true);
    try {
      const res = await authAPI.changePassword({ oldPassword, newPassword });
      setPwSuccess(res.data?.message || "Password changed successfully.");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password updated.");
    } catch (err) {
      setPwError(extractApiError(err, "Failed to change password."));
    } finally {
      setChangingPw(false);
    }
  };

  const handleResendVerification = async () => {
    setResending(true);
    try {
      const res = await authAPI.resendEmailVerification();
      toast.success(res.data?.message || "Verification email sent.");
    } catch (err) {
      toast.error(extractApiError(err, "Could not resend verification email."));
    } finally {
      setResending(false);
    }
  };

  const handleRefreshSession = async () => {
    setRefreshing(true);
    try {
      await authAPI.refreshToken();
      await refreshUser();
      toast.success("Session tokens refreshed.");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to refresh session."));
    } finally {
      setRefreshing(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      toast.info("Signed out.");
      navigate("/login");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-xs font-medium tracking-wider text-stone-400 uppercase">
          Settings
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
          Account &amp; Security
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Review your account status, email verification, password, and session.
        </p>
      </div>

      {/* Profile Overview (read-only — matches available backend endpoints) */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar user={user} size="lg" />
            <div>
              <h2 className="font-display text-lg font-bold text-stone-900">
                {getDisplayName(user)}
              </h2>
              <p className="text-sm text-stone-500">@{user?.username}</p>
            </div>
          </div>

          {user?.isEmailVerified ? (
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
              <MailCheck className="h-3.5 w-3.5" />
              Email verified
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
                <MailWarning className="h-3.5 w-3.5" />
                Unverified
              </span>
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resending}
                className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-60"
              >
                {resending ? "Sending..." : "Resend verification"}
              </button>
            </div>
          )}
        </div>

        <dl className="mt-6 grid gap-4 border-t border-stone-100 pt-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-stone-400">Email</dt>
            <dd className="mt-0.5 font-medium text-stone-800">{user?.email}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-stone-400">Username</dt>
            <dd className="mt-0.5 font-medium text-stone-800">
              {user?.username}
            </dd>
          </div>
          {user?.fullName && (
            <div>
              <dt className="text-xs font-medium text-stone-400">Full name</dt>
              <dd className="mt-0.5 font-medium text-stone-800">
                {user.fullName}
              </dd>
            </div>
          )}
          <div>
            <dt className="text-xs font-medium text-stone-400">Member since</dt>
            <dd className="mt-0.5 font-medium text-stone-800">
              {formatDate(user?.createdAt)}
            </dd>
          </div>
        </dl>
      </section>

      {/* Change Password */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex items-center gap-2.5">
          <KeyRound className="h-4 w-4 text-indigo-600" />
          <h2 className="font-display text-base font-semibold text-stone-900">
            Change password
          </h2>
        </div>
        <p className="mt-1 text-xs text-stone-500">
          Enter your current password to set a new one.
        </p>

        <form
          onSubmit={handleChangePassword}
          className="mt-5 max-w-md space-y-4"
        >
          {pwError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{pwError}</span>
            </div>
          )}
          {pwSuccess && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{pwSuccess}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="old-password"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Current password
            </label>
            <input
              id="old-password"
              type="password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
              required
            />
          </div>

          <div>
            <label
              htmlFor="new-password"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              New password
            </label>
            <input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
              required
            />
          </div>

          <div>
            <label
              htmlFor="confirm-new-password"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Confirm new password
            </label>
            <input
              id="confirm-new-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
              required
            />
          </div>

          <button
            type="submit"
            disabled={changingPw}
            className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-60"
          >
            {changingPw && <Spinner className="h-4 w-4 text-white" />}
            Update password
          </button>
        </form>
      </section>

      {/* Session & API Status */}
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-stone-200 bg-white p-5">
          <h2 className="font-display text-sm font-semibold text-stone-900">
            Session controls
          </h2>
          <p className="mt-1 text-xs text-stone-500">
            Rotate your JWT access/refresh cookies or sign out.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRefreshSession}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh token
            </button>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-stone-500" />
            <h2 className="font-display text-sm font-semibold text-stone-900">
              API health status
            </h2>
          </div>
          <div className="mt-3 flex items-center gap-2 text-sm">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                health.state === "online"
                  ? "bg-emerald-500"
                  : health.state === "offline"
                    ? "bg-rose-500"
                    : "bg-amber-400"
              }`}
            />
            <span className="font-medium text-stone-800">
              {health.state === "online"
                ? "Online"
                : health.state === "offline"
                  ? "Offline"
                  : "Checking..."}
            </span>
          </div>
          {health.message && (
            <p className="mt-1 text-xs text-stone-500">{health.message}</p>
          )}
        </section>
      </div>
    </div>
  );
}
