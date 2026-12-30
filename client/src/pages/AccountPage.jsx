import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, KeyRound, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { authAPI } from "../lib/api";
import { extractApiError, formatDate, getDisplayName } from "../lib/format";
import { Avatar } from "../components/ui/Avatar";
import { Spinner } from "../components/ui/Spinner";

export function AccountPage() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");
  const [changingPw, setChangingPw] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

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
      setPwSuccess(res.data?.message || "Password updated successfully.");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password updated.");
    } catch (err) {
      setPwError(extractApiError(err, "Failed to update password."));
    } finally {
      setChangingPw(false);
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
          Account
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Manage your profile details and password.
        </p>
      </div>

      {/* Profile Overview */}
      <section className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-2xs">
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

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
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
      <section className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <KeyRound className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-base font-semibold text-stone-900">
              Change password
            </h2>
            <p className="text-xs text-stone-500">
              Enter your current password to choose a new one.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleChangePassword}
          className="mt-6 max-w-md space-y-4"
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
              className="w-full rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 text-sm transition outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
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
              className="w-full rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 text-sm transition outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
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
              className="w-full rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 text-sm transition outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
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
    </div>
  );
}
