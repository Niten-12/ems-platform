"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  CircleHelp,
  CloudSun,
  Compass,
  Fingerprint,
  KeyRound,
  Mail,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import { SsoPreviewState } from "./components/shared/types";
import { useAuth } from "./providers/AuthProvider";
import { getGoogleSsoStartUrl } from "./services/authService";
import { ApiError } from "./services/api";

const redirectByRole = (role: string, router: ReturnType<typeof useRouter>) => {
  if (role === "ADMIN") {
    router.push("/admin");
    return;
  }

  if (role === "MANAGER") {
    router.push("/manager");
    return;
  }

  router.push("/employee");
};

export default function Home() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, loading, login, user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [ssoPreviewState, setSsoPreviewState] =
    useState<SsoPreviewState>("IDLE");

  useEffect(() => {
    if (!loading && isAuthenticated && user) {
      redirectByRole(user.role, router);
    }
  }, [isAuthenticated, loading, router, user]);

  useEffect(() => {
    const ssoState = searchParams.get("sso");
    const ssoEmail = searchParams.get("email");
    const message = searchParams.get("message");

    if (!ssoState) {
      return;
    }

    if (ssoState === "success") {
      toast.success("Google sign-in completed. Restoring your workspace...");
      return;
    }

    if (ssoState === "pending") {
      setSsoPreviewState("PENDING");
      toast(
        ssoEmail
          ? `${ssoEmail} is waiting for admin verification.`
          : "Your Google account is waiting for admin verification.",
      );
      return;
    }

    if (ssoState === "blocked") {
      toast.error("This Google account cannot access the workspace right now.");
      return;
    }

    if (ssoState === "local-only") {
      toast(message ?? "This account uses email and password login.");
      return;
    }

    if (ssoState === "error") {
      toast.error(message ?? "Google sign-in failed.");
    }
  }, [router, searchParams]);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      const currentUser = await login(email, password);
      toast.success(`Welcome back, ${currentUser.email}`);
      redirectByRole(currentUser.role, router);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Unable to sign in.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleContinue = async () => {
    const startUrl = getGoogleSsoStartUrl();

    if (startUrl) {
      setGoogleSubmitting(true);
      window.location.href = startUrl;
      return;
    }

    setGoogleSubmitting(true);
    window.setTimeout(() => {
      setSsoPreviewState("PENDING");
      setGoogleSubmitting(false);
      toast.success("Google SSO frontend preview is ready.");
    }, 500);
  };

  const handleForgotPasswordDemo = () => {
    toast("Forgot password is demo-only in this build.");
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#edf5f1] text-slate-950">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(15,118,110,0.24),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(245,158,11,0.18),transparent_28%),linear-gradient(180deg,#f6fbf9_0%,#e6f3ee_100%)]" />
      <div className="absolute left-[-8rem] top-20 h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl" />
      <div className="absolute bottom-[-7rem] right-[-5rem] h-80 w-80 rounded-full bg-amber-300/20 blur-3xl" />
      <div className="relative mx-auto grid min-h-screen max-w-7xl items-center gap-10 px-6 py-10 lg:grid-cols-[1.08fr_0.92fr] lg:px-10">
        <section className="space-y-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-white/70 px-4 py-2 text-sm font-medium text-emerald-800 shadow-sm backdrop-blur">
            <ShieldCheck className="h-4 w-4" />
            Employee Management System
          </div>

          <div className="max-w-2xl space-y-5">
            <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
              One calm workspace for secure people operations.
            </h1>
            <p className="max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
              Run admin workflows, restore verified sessions, and move between
              email login and Google sign-in without making the workspace feel heavy.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:max-w-3xl xl:grid-cols-3">
            <LandingCard
              icon={<Fingerprint className="h-5 w-5" />}
              title="Trusted Access"
              body="JWT access plus refresh-cookie sessions keep sign-in fast and controlled."
            />
            <LandingCard
              icon={<Compass className="h-5 w-5" />}
              title="Role Guided"
              body="Admins, managers, and employees all land in the workspace meant for them."
            />
            <LandingCard
              icon={<CloudSun className="h-5 w-5" />}
              title="Google Ready"
              body="Approved users continue directly, while new Google users can request access."
            />
          </div>

        </section>

        <section className="rounded-[2rem] border border-white/70 bg-white/88 p-6 shadow-[0_28px_90px_rgba(15,23,42,0.13)] backdrop-blur sm:p-8">
          <div className="mb-8 space-y-2">
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-emerald-700">
              Sign In
            </p>
            <h2 className="text-2xl font-semibold text-slate-950">
              Access your EMS workspace
            </h2>
            <p className="text-sm text-slate-600">
              Use your assigned email and password to continue.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleLogin}>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Work Email
              </span>
              <span className="relative block">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-12 py-3 text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                  required
                />
              </span>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Password
              </span>
              <span className="relative block">
                <KeyRound className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-12 py-3 text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                  required
                />
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting || loading}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Signing in..." : loading ? "Checking session..." : "Login to Dashboard"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="my-6 flex items-center gap-4">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs font-medium uppercase tracking-[0.22em] text-slate-400">
              or
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="mb-3 rounded-2xl border border-emerald-100 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-900">
            If you do not have an account yet, sign in with Google to request access. If you already have an approved account or login access, you can also continue directly with your Google account.
          </div>

          <button
            type="button"
            onClick={() => void handleGoogleContinue()}
            disabled={googleSubmitting}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <GoogleIcon />
            {googleSubmitting ? "Preparing Google Sign-In..." : "Continue with Google"}
          </button>

          <button
            type="button"
            onClick={handleForgotPasswordDemo}
            className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-slate-900"
          >
            <CircleHelp className="h-4 w-4" />
            If you forgot password click here
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Demo
            </span>
          </button>

          {ssoPreviewState !== "IDLE" ? (
            <div className="mt-5 rounded-3xl border border-amber-200 bg-amber-50/80 px-5 py-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 text-amber-700" />
                <div>
                  <p className="text-sm font-semibold text-amber-900">
                    Google sign-in preview is active
                  </p>
                  <p className="mt-1 text-sm text-amber-800">
                    Backend wiring abhi next phase me hoga. Frontend phase 1 me
                    pending-verification experience ready kar diya gaya hai so we
                    can connect Google SSO safely without affecting current login.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSsoPreviewState("APPROVED")}
                    className="mt-3 inline-flex items-center gap-2 rounded-2xl border border-amber-300 bg-white px-4 py-2 text-sm font-medium text-amber-900 transition hover:bg-amber-100"
                  >
                    Preview approved-user state
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {ssoPreviewState === "APPROVED" ? (
            <div className="mt-4 rounded-3xl border border-emerald-200 bg-emerald-50/90 px-5 py-4">
              <p className="text-sm font-semibold text-emerald-900">
                Approved-user outcome
              </p>
              <p className="mt-1 text-sm text-emerald-800">
                Once backend Google SSO is connected, admin-approved accounts can
                continue into their EMS workspace without replacing the existing
                email/password option.
              </p>
            </div>
          ) : null}

        </section>
      </div>
    </main>
  );
}

function LandingCard({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-[1.6rem] border border-white/70 bg-white/72 p-5 shadow-sm backdrop-blur">
      <div className="inline-flex rounded-2xl bg-emerald-100 p-3 text-emerald-700">
        {icon}
      </div>
      <p className="mt-4 text-base font-semibold text-slate-950">{title}</p>
      <p className="mt-2 text-sm leading-6 text-slate-600">{body}</p>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
    >
      <path
        d="M21.805 12.23c0-.73-.065-1.431-.186-2.102H12v3.98h5.498a4.7 4.7 0 0 1-2.04 3.084v2.56h3.3c1.93-1.778 3.047-4.399 3.047-7.522Z"
        fill="#4285F4"
      />
      <path
        d="M12 22c2.76 0 5.074-.914 6.766-2.468l-3.3-2.56c-.914.613-2.082.974-3.466.974-2.66 0-4.915-1.797-5.72-4.214H2.87v2.64A10 10 0 0 0 12 22Z"
        fill="#34A853"
      />
      <path
        d="M6.28 13.732A5.994 5.994 0 0 1 5.96 12c0-.601.108-1.184.3-1.732v-2.64H2.87A10 10 0 0 0 2 12c0 1.611.385 3.135 1.07 4.372l3.21-2.64Z"
        fill="#FBBC05"
      />
      <path
        d="M12 6.054c1.5 0 2.848.517 3.907 1.533l2.93-2.93C17.07 2.998 14.756 2 12 2A10 10 0 0 0 2.87 7.628l3.39 2.64c.8-2.42 3.056-4.214 5.72-4.214Z"
        fill="#EA4335"
      />
    </svg>
  );
}
