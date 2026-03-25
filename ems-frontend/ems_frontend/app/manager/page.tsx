"use client";

import { useState } from "react";
import {
  BriefcaseBusiness,
  ChevronDown,
  LogOut,
  Sparkles,
  UserRound,
} from "lucide-react";
import { useRoleGuard } from "../hooks/useRoleGuard";

export default function ManagerDashboard() {
  const { user, loading, isAuthorized, logout } = useRoleGuard("MANAGER");
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-linear-to-br from-slate-50 via-gray-50 to-blue-50">
        <div className="rounded-3xl border border-gray-200 bg-white px-6 py-5 text-sm font-medium text-gray-700 shadow-sm">
          Restoring manager session...
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return null;
  }

  const displayName = user?.name?.trim() || "Manager";
  const displayEmail = user?.email?.trim() || "manager@company.com";

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 via-gray-50 to-blue-50">
      <nav className="sticky top-0 z-50 border-b border-gray-200 bg-white/80 shadow-lg backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center space-x-3">
            <div className="rounded-lg bg-linear-to-r from-purple-600 to-pink-600 p-2 shadow-md">
              <BriefcaseBusiness className="h-6 w-6 text-white" />
            </div>
            <span className="bg-linear-to-r from-gray-800 to-gray-600 bg-clip-text text-xl font-bold text-transparent">
              Manager Portal
            </span>
          </div>

          <div className="relative">
            <button
              onClick={() => setShowProfileMenu((current) => !current)}
              className="group flex items-center space-x-3 focus:outline-none"
              type="button"
            >
              <div className="flex items-center space-x-3 rounded-full bg-linear-to-r from-gray-50 to-gray-100 py-1 pl-3 pr-2 shadow-sm transition-all duration-300 group-hover:from-gray-100 group-hover:to-gray-200 group-hover:shadow-md">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-linear-to-r from-purple-600 to-pink-600 font-semibold text-white shadow-sm">
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <div className="hidden text-left md:block">
                  <p className="text-sm font-medium text-gray-700">
                    {displayName}
                  </p>
                  <p className="text-xs text-gray-500">{displayEmail}</p>
                </div>
                <ChevronDown className="h-4 w-4 text-gray-500 transition-colors group-hover:text-gray-700" />
              </div>
            </button>

            {showProfileMenu ? (
              <div className="animate-fadeIn absolute right-0 z-50 mt-2 w-80 rounded-xl border border-gray-100 bg-white shadow-2xl">
                <div className="rounded-t-xl bg-linear-to-r from-purple-50 to-pink-50 p-4">
                  <div className="mb-3 flex items-center space-x-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-linear-to-r from-purple-600 to-pink-600 text-lg font-bold text-white shadow-md">
                      {displayName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-800">
                        {displayName}
                      </h3>
                      <p className="text-sm text-gray-600">
                        Engineering Manager
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm text-gray-700">
                    <p>
                      <span className="font-medium">Name:</span> {displayName}
                    </p>
                    <p>
                      <span className="font-medium">Email:</span> {displayEmail}
                    </p>
                    <p>
                      <span className="font-medium">Role:</span> Manager
                    </p>
                    <p>
                      <span className="font-medium">Status:</span> Active session
                    </p>
                  </div>
                </div>
                <div className="p-2">
                  <button
                    onClick={() => void logout().then(() => (window.location.href = "/"))}
                    className="flex w-full items-center space-x-2 rounded-lg px-3 py-2 text-red-600 transition-all duration-200 hover:bg-red-50"
                    type="button"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 rounded-2xl bg-linear-to-r from-purple-600 via-pink-600 to-red-600 p-6 text-white shadow-xl">
          <h1 className="text-2xl font-bold">Welcome back, {displayName}!</h1>
          <p className="mt-2 text-purple-100">
            Your manager workspace is connected. Team-focused features will land
            here soon.
          </p>
        </div>

        <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="overflow-hidden rounded-3xl border border-white/60 bg-white/85 shadow-[0_24px_80px_rgba(15,23,42,0.12)] backdrop-blur">
            <div className="border-b border-slate-200 bg-linear-to-r from-slate-950 to-slate-800 px-6 py-6 text-white">
              <div className="flex items-center gap-3">
                <Sparkles className="h-5 w-5 text-pink-300" />
                <p className="text-sm font-medium uppercase tracking-[0.24em] text-slate-300">
                  Manager Dashboard
                </p>
              </div>
              <h2 className="mt-3 text-2xl font-semibold">
                New features are coming soon!
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-300">
                We are preparing live team insights, approvals, and activity
                tools for this workspace.
              </p>
            </div>

            <div className="px-6 py-8 sm:px-8">
              <div className="rounded-[2rem] border border-dashed border-purple-200 bg-[radial-gradient(circle_at_top_left,rgba(168,85,247,0.14),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(244,114,182,0.16),transparent_35%),white] p-8">
                <p className="coming-soon-text text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
                  New features are coming soon!
                </p>
                <p className="mt-4 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">
                  This area will soon show your team activity, approvals,
                  productivity highlights, and real-time management actions.
                </p>
              </div>
            </div>
          </div>

          <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-purple-100 p-3 text-purple-700">
                <UserRound className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium uppercase tracking-[0.2em] text-purple-600">
                  Signed In
                </p>
                <h3 className="text-lg font-semibold text-slate-950">
                  {displayName}
                </h3>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <div className="rounded-2xl bg-slate-50 px-4 py-4">
                <p className="text-sm text-slate-500">Email</p>
                <p className="mt-1 font-medium text-slate-900">{displayEmail}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-4">
                <p className="text-sm text-slate-500">Current Role</p>
                <p className="mt-1 font-medium text-slate-900">MANAGER</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-4">
                <p className="text-sm text-slate-500">Workspace Status</p>
                <p className="mt-1 font-medium text-slate-900">
                  Ready for upcoming features
                </p>
              </div>
            </div>
          </aside>
        </section>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes pulseGlow {
          0%,
          100% {
            opacity: 0.88;
            transform: translateY(0);
          }
          50% {
            opacity: 1;
            transform: translateY(-2px);
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }

        .coming-soon-text {
          background: linear-gradient(90deg, #7c3aed, #ec4899, #f97316);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: pulseGlow 2.8s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
