import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { AuthLayout } from "../components/auth/AuthLayout";
import { authAPI } from "../lib/api";
import { extractApiError } from "../lib/format";
import { Spinner } from "../components/ui/Spinner";
import { useAuth } from "../context/AuthContext";

export function VerifyEmailPage() {
  const { verificationToken } = useParams();
  const { isAuthenticated, refreshUser } = useAuth();
  const [status, setStatus] = useState("verifying"); // verifying | success | error
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    authAPI
      .verifyEmail(verificationToken)
      .then((res) => {
        if (!active) return;
        setStatus("success");
        setMessage(res.data?.message || "Your email has been verified successfully.");
        if (isAuthenticated) {
          refreshUser();
        }
      })
      .catch((err) => {
        if (!active) return;
        setStatus("error");
        setMessage(
          extractApiError(err, "This verification link is invalid or has expired."),
        );
      });
    return () => {
      active = false;
    };
  }, [verificationToken, isAuthenticated, refreshUser]);

  return (
    <AuthLayout
      title="Email verification"
      subtitle="Confirming your CollabKaro account email address."
    >
      {status === "verifying" && (
        <div className="flex flex-col items-center gap-3 py-6 text-stone-600">
          <Spinner className="h-6 w-6 text-indigo-600" />
          <p className="text-sm">Verifying your email...</p>
        </div>
      )}

      {status === "success" && (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <p className="leading-relaxed">{message}</p>
          </div>
          <Link
            to={isAuthenticated ? "/app" : "/login"}
            className="flex w-full items-center justify-center rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800"
          >
            {isAuthenticated ? "Go to workspace" : "Sign in"}
          </Link>
        </div>
      )}

      {status === "error" && (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="leading-relaxed">{message}</p>
          </div>
          <Link
            to={isAuthenticated ? "/app/account" : "/login"}
            className="flex w-full items-center justify-center rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800"
          >
            {isAuthenticated ? "Resend from Account settings" : "Back to sign in"}
          </Link>
        </div>
      )}
    </AuthLayout>
  );
}
