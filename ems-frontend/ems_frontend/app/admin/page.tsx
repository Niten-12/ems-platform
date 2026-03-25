"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowUpDown,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Download,
  LogOut,
  Mail,
  Plus,
  Search,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  UserCog,
  UserCheck,
  UserMinus,
  Users,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import CreateUserCard from "../components/CreateUserCard";
import ManageUsersCard from "../components/ManageUsersCard";
import {
  Activity as ActivityEntry,
  ActivityType,
  ManagedUserRole,
  UpdateUserPayload,
  User,
} from "../components/shared/types";
import { useRoleGuard } from "../hooks/useRoleGuard";
import { ApiError } from "../services/api";
import {
  activateUser,
  deleteUser,
  getAllUsers,
  updateUser,
} from "../services/userService";
import { loadAdminActivities, saveAdminActivities } from "../utils/adminActivity";

const activityStyles: Record<ActivityType, string> = {
  CREATE: "bg-emerald-50 text-emerald-700",
  UPDATE: "bg-blue-50 text-blue-700",
  ACTIVATE: "bg-cyan-50 text-cyan-700",
  DEACTIVATE: "bg-amber-50 text-amber-700",
  DELETE: "bg-rose-50 text-rose-700",
};

const formatTimeAgo = (date: Date) => {
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
};

const resolveAdminActionMessage = (error: unknown, fallback: string) => {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) {
      return "This browser session is not currently admin. Sign back in as admin here, and test user accounts in incognito or another browser.";
    }

    return error.message;
  }

  return fallback;
};

export default function AdminPage() {
  const { user, loading: authLoading, isAuthorized, logout } = useRoleGuard(
    "ADMIN",
  );
  const [showCreateCard, setShowCreateCard] = useState(false);
  const [showManageCard, setShowManageCard] = useState(false);
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [activities, setActivities] = useState<ActivityEntry[]>([]);
  const [requestSearchTerm, setRequestSearchTerm] = useState("");
  const [selectedGoogleRequest, setSelectedGoogleRequest] = useState<User | null>(
    null,
  );
  const [showGoogleRequestDetails, setShowGoogleRequestDetails] =
    useState(false);
  const [requestSubmitting, setRequestSubmitting] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [requestForm, setRequestForm] = useState({
    name: "",
    email: "",
    role: "EMPLOYEE" as ManagedUserRole,
    password: "",
    note: "",
  });

  const adminName = user?.name ?? "Admin";
  const adminEmail = user?.email ?? "admin@company.com";

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!isAuthorized) {
      return;
    }

    setActivities(loadAdminActivities());
  }, [authLoading, isAuthorized]);

  const loadUsers = async () => {
    try {
      setLoadingUsers(true);
      setUsers(await getAllUsers());
    } catch (error) {
      const message = resolveAdminActionMessage(
        error,
        "Failed to load dashboard.",
      );
      toast.error(message);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (!authLoading && isAuthorized) {
      void loadUsers();
    }
  }, [authLoading, isAuthorized]);

  const saveActivities = (entries: ActivityEntry[]) => {
    setActivities(entries);
    saveAdminActivities(entries);
  };

  const addActivity = (
    type: ActivityType,
    targetUser: string,
    details?: string,
  ) => {
    const nextActivity: ActivityEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type,
      userEmail: adminEmail,
      targetUser,
      timestamp: new Date(),
      details,
    };

    saveActivities([nextActivity, ...activities].slice(0, 250));
  };

  const handleLogout = () => {
    void (async () => {
      await logout();
      window.location.href = "/";
    })();
  };

  const exportActivities = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          activities.map((entry) => ({
            ...entry,
            timestamp: entry.timestamp.toISOString(),
          })),
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `admin-activity-${new Date().toISOString()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Activity log exported");
  };

  const stats = useMemo(() => {
    const active = users.filter((entry) => entry.status === "ACTIVE").length;
    const inactive = users.filter((entry) => entry.status === "INACTIVE").length;
    const deleted = users.filter((entry) => entry.status === "DELETED").length;

    return {
      total: users.length,
      active,
      inactive,
      deleted,
    };
  }, [users]);

  const activityPreview = activities.slice(0, 6);
  const allPendingGoogleUsers = useMemo(
    () =>
      users
        .filter(
          (entry) =>
            entry.authProvider === "GOOGLE" && entry.status === "INACTIVE",
        )
        .sort(
          (left, right) =>
            new Date(right.createdAt).getTime() -
            new Date(left.createdAt).getTime(),
        ),
    [users],
  );

  const pendingGoogleUsers = useMemo(() => {
    const query = requestSearchTerm.trim().toLowerCase();
    if (!query) {
      return allPendingGoogleUsers;
    }

    return allPendingGoogleUsers.filter(
      (entry) =>
        entry.name.toLowerCase().includes(query) ||
        entry.email.toLowerCase().includes(query),
    );
  }, [allPendingGoogleUsers, requestSearchTerm]);

  const latestPendingRequest = allPendingGoogleUsers[0] ?? null;

  const replaceUserInState = (updatedUser: User) => {
    setUsers((current) =>
      current.map((entry) => (entry.id === updatedUser.id ? updatedUser : entry)),
    );
  };

  const openGoogleRequestDetails = (requestUser: User) => {
    setSelectedGoogleRequest(requestUser);
    setRequestForm({
      name: requestUser.name,
      email: requestUser.email,
      role: requestUser.role === "MANAGER" ? "MANAGER" : "EMPLOYEE",
      password: "",
      note: "",
    });
    setRequestError("");
    setShowGoogleRequestDetails(true);
  };

  const closeGoogleRequestDetails = () => {
    setShowGoogleRequestDetails(false);
    setSelectedGoogleRequest(null);
    setRequestSubmitting(false);
    setRequestError("");
    setRequestForm({
      name: "",
      email: "",
      role: "EMPLOYEE",
      password: "",
      note: "",
    });
  };

  const buildGoogleRequestUpdatePayload = (): UpdateUserPayload => {
    if (!selectedGoogleRequest) {
      return {};
    }

    const payload: UpdateUserPayload = {};
    const nextName = requestForm.name.trim();
    const nextEmail = requestForm.email.trim().toLowerCase();

    if (nextName && nextName !== selectedGoogleRequest.name) {
      payload.name = nextName;
    }

    if (nextEmail && nextEmail !== selectedGoogleRequest.email) {
      payload.email = nextEmail;
    }

    if (requestForm.role !== selectedGoogleRequest.role) {
      payload.role = requestForm.role;
    }

    if (requestForm.password.trim()) {
      payload.password = requestForm.password.trim();
    }

    return payload;
  };

  const approveGoogleRequest = async (requestUser: User) => {
    try {
      setRequestSubmitting(true);
      setRequestError("");

      const payload = buildGoogleRequestUpdatePayload();
      let workingUser = requestUser;

      if (Object.keys(payload).length) {
        workingUser = await updateUser(requestUser.id, payload);
      }

      await activateUser(requestUser.id);
      const activatedUser = { ...workingUser, status: "ACTIVE" as const };
      replaceUserInState(activatedUser);
      addActivity(
        "ACTIVATE",
        activatedUser.email,
        requestForm.note.trim()
          ? `Approved Google access request. ${requestForm.note.trim()}`
          : `Approved Google access request as ${activatedUser.role}`,
      );
      toast.success("Google access request approved");
      closeGoogleRequestDetails();
    } catch (error) {
      const message = resolveAdminActionMessage(
        error,
        "Failed to approve Google access request.",
      );
      setRequestError(message);
      toast.error(message);
    } finally {
      setRequestSubmitting(false);
    }
  };

  const rejectGoogleRequest = async (requestUser: User) => {
    try {
      setRequestSubmitting(true);
      setRequestError("");
      await deleteUser(requestUser.id);
      const deletedUser = { ...requestUser, status: "DELETED" as const };
      replaceUserInState(deletedUser);
      addActivity(
        "DELETE",
        requestUser.email,
        requestForm.note.trim()
          ? `Rejected Google access request. ${requestForm.note.trim()}`
          : "Rejected Google access request and archived the user record",
      );
      toast.success("Google access request rejected");
      closeGoogleRequestDetails();
    } catch (error) {
      const message = resolveAdminActionMessage(
        error,
        "Failed to reject Google access request.",
      );
      setRequestError(message);
      toast.error(message);
    } finally {
      setRequestSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f8ff]">
        <div className="rounded-3xl border border-slate-200 bg-white px-6 py-5 text-sm font-medium text-slate-700 shadow-sm">
          Restoring admin session...
        </div>
      </main>
    );
  }

  if (!isAuthorized) {
    return null;
  }

  return (
    <main className="min-h-screen bg-[#edf4ff] text-slate-950">
      <div className="px-3 py-3 sm:px-4 lg:px-5">
        <header className="rounded-[2rem] border border-slate-200/70 bg-[linear-gradient(135deg,#020617_0%,#0f172a_58%,#1e293b_100%)] px-5 py-4 text-white shadow-[0_24px_80px_rgba(15,23,42,0.24)] sm:px-6">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-medium uppercase tracking-[0.22em] text-slate-200">
                <ShieldCheck className="h-4 w-4" />
                Admin Control Room
              </div>
              <div className="mt-3">
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  Admin Panel
                </h1>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
                  Manage users, lifecycle actions, and admin activity from one
                  expanded workspace.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="min-w-[280px] rounded-[1.5rem] border border-white/10 bg-white/10 px-4 py-3 backdrop-blur">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/14 text-sm font-semibold text-white shadow-inner">
                    {adminName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-white">
                        {adminName}
                      </p>
                      <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[11px] font-medium text-emerald-200">
                        ADMIN
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-300">
                      <Mail className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{adminEmail}</span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-medium text-white transition hover:bg-white/15"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </div>
        </header>

        <section className="mt-4 grid gap-4 xl:grid-cols-[1.35fr_1fr_1fr_1.15fr]">
          <StatsCard
            loading={loadingUsers}
            stats={stats}
            onRefresh={() => void loadUsers()}
          />

          <ActionCard
            title="Create User"
            description="Create manager and employee accounts with backend validation and email normalization."
            accent="emerald"
            actionLabel="Open Create Flow"
            icon={<Plus className="h-5 w-5" />}
            onClick={() => setShowCreateCard(true)}
          />

          <ActionCard
            title="Manage Users"
            description="Update profiles, activate or deactivate accounts, and soft-delete users with status-aware controls."
            accent="blue"
            actionLabel="Open User Table"
            icon={<Users className="h-5 w-5" />}
            onClick={() => setShowManageCard(true)}
          />

          <ActivityCard
            activities={activityPreview}
            onExport={exportActivities}
            onOpenAll={() => setShowAllActivity(true)}
          />
        </section>

        <section className="mt-4 grid gap-4 xl:grid-cols-[0.9fr_1.4fr]">
          <GoogleRequestSummaryCard
            pendingCount={allPendingGoogleUsers.length}
            latestPendingRequest={latestPendingRequest}
          />

          <GoogleAccessRequestsCard
            loading={loadingUsers}
            requests={pendingGoogleUsers}
            searchTerm={requestSearchTerm}
            onSearchChange={setRequestSearchTerm}
            onApprove={(requestUser) => openGoogleRequestDetails(requestUser)}
            onOpenDetails={(requestUser) => openGoogleRequestDetails(requestUser)}
          />
        </section>
      </div>

      <CreateUserCard
        isOpen={showCreateCard}
        onClose={() => setShowCreateCard(false)}
        onUserCreated={(createdUser) => {
          setUsers((current) => [createdUser, ...current]);
          addActivity("CREATE", createdUser.email, `Created ${createdUser.role} account`);
        }}
      />

      <ManageUsersCard
        isOpen={showManageCard}
        onClose={() => setShowManageCard(false)}
        adminEmail={adminEmail}
        initialUsers={users}
        onUsersChanged={(nextUsers) => setUsers(nextUsers)}
        addActivity={addActivity}
      />

      {showGoogleRequestDetails && selectedGoogleRequest ? (
        <GoogleRequestDetailsModal
          requestUser={selectedGoogleRequest}
          form={requestForm}
          error={requestError}
          submitting={requestSubmitting}
          onClose={closeGoogleRequestDetails}
          onFormChange={setRequestForm}
          onApprove={() => void approveGoogleRequest(selectedGoogleRequest)}
          onReject={() => void rejectGoogleRequest(selectedGoogleRequest)}
        />
      ) : null}

      {showAllActivity ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setShowAllActivity(false);
            }
          }}
        >
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] border border-white/70 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.25)]">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-slate-950 px-6 py-5 text-white">
              <div>
                <p className="text-sm font-medium uppercase tracking-[0.24em] text-slate-400">
                  Activity Feed
                </p>
                <h2 className="mt-2 text-2xl font-semibold">
                  All admin actions
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={exportActivities}
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/15"
                >
                  <Download className="h-4 w-4" />
                  Export
                </button>
                <button
                  type="button"
                  onClick={() => setShowAllActivity(false)}
                  className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/15"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="overflow-y-auto px-6 py-6">
              {activities.length ? (
                <div className="space-y-3">
                  {activities.map((entry) => (
                    <ActivityEntryCard key={entry.id} entry={entry} />
                  ))}
                </div>
              ) : (
                <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center">
                  <Activity className="mx-auto h-10 w-10 text-slate-300" />
                  <p className="mt-4 text-sm font-medium text-slate-700">
                    No actions captured yet
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Create or manage a user to start filling this feed.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}

function GoogleRequestSummaryCard({
  pendingCount,
  latestPendingRequest,
}: {
  pendingCount: number;
  latestPendingRequest: User | null;
}) {
  return (
    <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm">
      <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium uppercase tracking-[0.22em] text-amber-700">
        <ShieldAlert className="h-3.5 w-3.5" />
        Google Access
      </div>

      <h2 className="mt-4 text-xl font-semibold text-slate-950">
        Pending Google requests
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Review sign-ins that came from Google and still need admin approval
        before they can use the workspace.
      </p>

      <div className="mt-6 rounded-[1.5rem] border border-slate-200 bg-slate-50/80 px-5 py-5">
        <p className="text-sm text-slate-500">Pending Requests</p>
        <p className="mt-2 text-4xl font-semibold text-slate-950">
          {pendingCount}
        </p>
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
          Google
          <span className="text-amber-500">•</span>
          Pending
        </div>
      </div>

      <div className="mt-4 rounded-[1.5rem] border border-slate-200 bg-slate-50/80 px-5 py-4">
        <p className="text-sm text-slate-500">Latest Request</p>
        {latestPendingRequest ? (
          <>
            <p className="mt-2 text-base font-semibold text-slate-950">
              {latestPendingRequest.name}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {latestPendingRequest.email}
            </p>
            <p className="mt-3 text-xs text-slate-500">
              Requested {formatDateTime(latestPendingRequest.createdAt)}
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm text-slate-500">
            No Google approval requests are waiting right now.
          </p>
        )}
      </div>
    </div>
  );
}

function GoogleAccessRequestsCard({
  loading,
  requests,
  searchTerm,
  onSearchChange,
  onApprove,
  onOpenDetails,
}: {
  loading: boolean;
  requests: User[];
  searchTerm: string;
  onSearchChange: (value: string) => void;
  onApprove: (requestUser: User) => void;
  onOpenDetails: (requestUser: User) => void;
}) {
  return (
    <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-blue-600">
            Google Access Requests
          </p>
          <h2 className="mt-2 text-xl font-semibold text-slate-950">
            Review pending approvals
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Approve and activate trusted users, or open details to adjust their
            name, email, role, and onboarding note before granting access.
          </p>
        </div>

        <label className="relative block min-w-[260px]">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={searchTerm}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search request by name or email"
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-11 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
          />
        </label>
      </div>

      <div className="mt-5 overflow-hidden rounded-[1.5rem] border border-slate-200 bg-slate-50/70">
        <div className="max-h-[420px] overflow-y-auto p-3">
          {loading ? (
            <div className="flex h-[180px] items-center justify-center rounded-[1.25rem] border border-dashed border-slate-200 bg-white text-sm font-medium text-slate-500">
              Syncing Google requests from backend...
            </div>
          ) : requests.length ? (
            <div className="space-y-3">
              {requests.map((requestUser) => (
                <div
                  key={requestUser.id}
                  className="rounded-[1.5rem] border border-slate-200 bg-white px-4 py-4"
                >
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-base font-semibold text-slate-950">
                          {requestUser.name}
                        </p>
                        <Badge label="Google" tone="blue" />
                        <Badge label="Pending" tone="amber" />
                        <Badge label="New Request" tone="slate" />
                      </div>

                      <p className="mt-2 text-sm text-slate-600">
                        {requestUser.email}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock3 className="h-3.5 w-3.5" />
                          {formatDateTime(requestUser.createdAt)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <UserCog className="h-3.5 w-3.5" />
                          Suggested role: {requestUser.role}
                        </span>
                        <span>Not active yet</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onApprove(requestUser)}
                        className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 px-3 py-2 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Approve & Activate
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenDetails(requestUser)}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                      >
                        Open Details
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-[180px] flex-col items-center justify-center rounded-[1.25rem] border border-dashed border-slate-200 bg-white px-4 text-center">
              <ShieldCheck className="h-9 w-9 text-slate-300" />
              <p className="mt-3 text-sm font-medium text-slate-700">
                No pending Google requests
              </p>
              <p className="mt-1 text-sm text-slate-500">
                New Google sign-ups that need approval will appear here.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatsCard({
  loading,
  stats,
  onRefresh,
}: {
  loading: boolean;
  stats: {
    total: number;
    active: number;
    inactive: number;
    deleted: number;
  };
  onRefresh: () => void;
}) {
  const items = [
    {
      label: "Total Users",
      value: loading ? "..." : stats.total.toString(),
      icon: <Users className="h-5 w-5" />,
      tone: "bg-blue-50 text-blue-700",
    },
    {
      label: "Active Accounts",
      value: loading ? "..." : stats.active.toString(),
      icon: <UserCheck className="h-5 w-5" />,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Inactive Accounts",
      value: loading ? "..." : stats.inactive.toString(),
      icon: <ArrowUpDown className="h-5 w-5" />,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Soft Deleted",
      value: loading ? "..." : stats.deleted.toString(),
      icon: <UserMinus className="h-5 w-5" />,
      tone: "bg-rose-50 text-rose-700",
    },
  ];

  return (
    <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium uppercase tracking-[0.22em] text-slate-600">
            <Sparkles className="h-3.5 w-3.5" />
            Live Summary
          </div>
          <h2 className="mt-3 text-xl font-semibold text-slate-950">
            Workforce snapshot
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Core account numbers in one compact block.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
        >
          Refresh
        </button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        {items.map((item) => (
          <div
            key={item.label}
            className="rounded-[1.5rem] border border-slate-200 bg-slate-50/70 px-4 py-4"
          >
            <div className={`inline-flex rounded-2xl p-3 ${item.tone}`}>
              {item.icon}
            </div>
            <p className="mt-4 text-sm font-medium text-slate-600">{item.label}</p>
            <p className="mt-1 text-3xl font-semibold text-slate-950">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ActionCard({
  title,
  description,
  accent,
  actionLabel,
  icon,
  onClick,
}: {
  title: string;
  description: string;
  accent: "emerald" | "blue";
  actionLabel: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  const styles = {
    emerald: "from-emerald-500 to-teal-600",
    blue: "from-blue-500 to-indigo-600",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative min-h-[250px] overflow-hidden rounded-[2rem] border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className={`absolute inset-x-0 top-0 h-1.5 bg-linear-to-r ${styles[accent]}`} />
      <div className="inline-flex rounded-2xl bg-slate-950 p-3 text-white">
        {icon}
      </div>
      <h3 className="mt-5 text-xl font-semibold text-slate-950">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
      <div className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-slate-950">
        {actionLabel}
        <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
      </div>
    </button>
  );
}

function ActivityCard({
  activities,
  onExport,
  onOpenAll,
}: {
  activities: ActivityEntry[];
  onExport: () => void;
  onOpenAll: () => void;
}) {
  return (
    <div className="flex min-h-[250px] flex-col rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-blue-600">
            Activity Feed
          </p>
          <h2 className="mt-2 text-xl font-semibold text-slate-950">
            Recent admin actions
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Fixed-size preview with full history available on demand.
          </p>
        </div>
        <button
          type="button"
          onClick={onExport}
          disabled={!activities.length}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          Export
        </button>
      </div>

      <div className="mt-5 flex-1 overflow-hidden rounded-[1.5rem] border border-slate-200 bg-slate-50/70">
        <div className="h-[240px] overflow-y-auto p-3">
          {activities.length ? (
            <div className="space-y-3">
              {activities.map((entry) => (
                <ActivityEntryCard key={entry.id} entry={entry} compact />
              ))}
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center rounded-[1.25rem] border border-dashed border-slate-200 bg-white px-4 text-center">
              <Activity className="h-9 w-9 text-slate-300" />
              <p className="mt-3 text-sm font-medium text-slate-700">
                No actions captured yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Create or manage a user to start filling this feed.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4">
        <button
          type="button"
          onClick={onOpenAll}
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-700 transition hover:text-blue-800"
        >
          All Activity
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function ActivityEntryCard({
  entry,
  compact = false,
}: {
  entry: ActivityEntry;
  compact?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border border-slate-100 bg-white ${
        compact ? "px-3 py-3" : "px-4 py-4"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${activityStyles[entry.type]}`}
        >
          {entry.type}
        </span>
        <span className="text-xs text-slate-500">{formatTimeAgo(entry.timestamp)}</span>
      </div>
      <p className="mt-3 text-sm font-medium text-slate-900">{entry.targetUser}</p>
      {entry.details ? (
        <p className="mt-1 text-sm text-slate-600">{entry.details}</p>
      ) : null}
      <p className="mt-2 text-xs text-slate-500">by {entry.userEmail}</p>
    </div>
  );
}

function GoogleRequestDetailsModal({
  requestUser,
  form,
  error,
  submitting,
  onClose,
  onFormChange,
  onApprove,
  onReject,
}: {
  requestUser: User;
  form: {
    name: string;
    email: string;
    role: ManagedUserRole;
    password: string;
    note: string;
  };
  error: string;
  submitting: boolean;
  onClose: () => void;
  onFormChange: (
    updater:
      | {
          name: string;
          email: string;
          role: ManagedUserRole;
          password: string;
          note: string;
        }
      | ((
          current: {
            name: string;
            email: string;
            role: ManagedUserRole;
            password: string;
            note: string;
          },
        ) => {
          name: string;
          email: string;
          role: ManagedUserRole;
          password: string;
          note: string;
        }),
  ) => void;
  onApprove: () => void;
  onReject: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] border border-white/70 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.25)]">
        <div className="border-b border-slate-200 bg-slate-950 px-6 py-5 text-white">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.24em] text-slate-400">
                Google Access Request
              </p>
              <h2 className="mt-2 text-2xl font-semibold">
                Review {requestUser.email}
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Approve and activate this user after adjusting role and profile
                details if needed.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-white/10 p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              <XCircle className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-6 py-6">
          <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
            <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50/80 p-5">
              <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500">
                Request Snapshot
              </p>

              <div className="mt-4 space-y-4 text-sm text-slate-700">
                <div>
                  <p className="text-slate-500">Name</p>
                  <p className="font-medium text-slate-950">{requestUser.name}</p>
                </div>
                <div>
                  <p className="text-slate-500">Email</p>
                  <p className="font-medium text-slate-950">{requestUser.email}</p>
                </div>
                <div>
                  <p className="text-slate-500">Provider</p>
                  <div className="mt-1">
                    <Badge label={requestUser.authProvider} tone="blue" />
                  </div>
                </div>
                <div>
                  <p className="text-slate-500">Current Status</p>
                  <div className="mt-1">
                    <Badge label="Pending Approval" tone="amber" />
                  </div>
                </div>
                <div>
                  <p className="text-slate-500">Requested At</p>
                  <p className="font-medium text-slate-950">
                    {formatDateTime(requestUser.createdAt)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Role Suggestion</p>
                  <p className="font-medium text-slate-950">{requestUser.role}</p>
                </div>
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-slate-200 p-5">
              <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500">
                Approval Details
              </p>

              <div className="mt-4 space-y-4">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">
                    Name
                  </span>
                  <input
                    value={form.name}
                    onChange={(event) =>
                      onFormChange((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">
                    Email
                  </span>
                  <input
                    value={form.email}
                    onChange={(event) =>
                      onFormChange((current) => ({
                        ...current,
                        email: event.target.value,
                      }))
                    }
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">
                    Assign Role
                  </span>
                  <select
                    value={form.role}
                    onChange={(event) =>
                      onFormChange((current) => ({
                        ...current,
                        role: event.target.value as ManagedUserRole,
                      }))
                    }
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  >
                    <option value="EMPLOYEE">Employee</option>
                    <option value="MANAGER">Manager</option>
                  </select>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">
                    Optional password
                  </span>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(event) =>
                      onFormChange((current) => ({
                        ...current,
                        password: event.target.value,
                      }))
                    }
                    placeholder="Set only if local login should also work later"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">
                    Reason / admin note
                  </span>
                  <textarea
                    rows={4}
                    value={form.note}
                    onChange={(event) =>
                      onFormChange((current) => ({
                        ...current,
                        note: event.target.value,
                      }))
                    }
                    placeholder="Add a short approval or rejection note for the activity feed"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  />
                </label>
              </div>
            </div>
          </div>

          {error ? (
            <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-6 py-4">
          <button
            type="button"
            onClick={onReject}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-2xl border border-rose-200 px-4 py-3 text-sm font-medium text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <XCircle className="h-4 w-4" />
            {submitting ? "Working..." : "Reject & Archive"}
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Close
            </button>
            <button
              type="button"
              onClick={onApprove}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? "Saving..." : "Approve & Activate"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Badge({
  label,
  tone,
}: {
  label: string;
  tone: "blue" | "amber" | "slate";
}) {
  const tones = {
    blue: "bg-blue-50 text-blue-700 border-blue-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
    slate: "bg-slate-100 text-slate-700 border-slate-200",
  };

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${tones[tone]}`}
    >
      {label}
    </span>
  );
}

function formatDateTime(input: string) {
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) {
    return input;
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
