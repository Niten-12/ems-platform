"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Filter,
  Loader2,
  Lock,
  Mail,
  PencilLine,
  Power,
  RefreshCcw,
  Search,
  Shield,
  Trash2,
  User as UserIcon,
  UserCog,
  Users,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  ActivityType,
  ManagedUserRole,
  UpdateFieldToggles,
  UpdateUserPayload,
  User,
  UserStatus,
} from "./shared/types";
import { ApiError } from "../services/api";
import {
  activateUser,
  deactivateUser,
  deleteUser,
  getAllUsers,
  updateUser,
} from "../services/userService";

interface ManageUsersCardProps {
  isOpen: boolean;
  onClose: () => void;
  adminEmail: string;
  initialUsers: User[];
  onUsersChanged: (users: User[]) => void;
  addActivity: (type: ActivityType, targetUser: string, details?: string) => void;
}

const initialToggles: UpdateFieldToggles = {
  name: false,
  email: false,
  role: false,
  password: false,
};

const initialForm: {
  name: string;
  email: string;
  password: string;
  role: ManagedUserRole;
} = {
  name: "",
  email: "",
  password: "",
  role: "EMPLOYEE",
};

const statusStyles: Record<UserStatus, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  INACTIVE: "bg-amber-50 text-amber-700 border-amber-200",
  DELETED: "bg-rose-50 text-rose-700 border-rose-200",
};

const roleIcons = {
  ADMIN: Shield,
  MANAGER: UserCog,
  EMPLOYEE: UserIcon,
};

const resolveAdminActionMessage = (error: unknown, fallback: string) => {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) {
      return "This browser is no longer using an admin session. Please sign in as admin again in this browser.";
    }

    return error.message;
  }

  return fallback;
};

export default function ManageUsersCard({
  isOpen,
  onClose,
  adminEmail,
  initialUsers,
  onUsersChanged,
  addActivity,
}: ManageUsersCardProps) {
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [formData, setFormData] = useState(initialForm);
  const [fieldToggles, setFieldToggles] =
    useState<UpdateFieldToggles>(initialToggles);
  const [busyActionId, setBusyActionId] = useState<number | null>(null);
  const initialUsersRef = useRef(initialUsers);
  const onUsersChangedRef = useRef(onUsersChanged);

  useEffect(() => {
    initialUsersRef.current = initialUsers;
  }, [initialUsers]);

  useEffect(() => {
    onUsersChangedRef.current = onUsersChanged;
  }, [onUsersChanged]);

  const refreshUsers = async () => {
    try {
      setLoading(true);
      const nextUsers = await getAllUsers();
      setUsers(nextUsers);
      onUsersChangedRef.current(nextUsers);
    } catch (error) {
      const message = resolveAdminActionMessage(error, "Failed to load users.");
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setUsers(initialUsersRef.current);
      void (async () => {
        try {
          setLoading(true);
          const nextUsers = await getAllUsers();
          setUsers(nextUsers);
          onUsersChangedRef.current(nextUsers);
        } catch (error) {
          const message = resolveAdminActionMessage(error, "Failed to load users.");
          toast.error(message);
        } finally {
          setLoading(false);
        }
      })();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setUsers(initialUsers);
    }
  }, [initialUsers, isOpen]);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch =
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesRole = roleFilter === "ALL" || user.role === roleFilter;
      const matchesStatus =
        statusFilter === "ALL" || user.status === statusFilter;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchTerm, roleFilter, statusFilter]);

  const openUpdateModal = (user: User) => {
    const nextRole: ManagedUserRole =
      user.role === "MANAGER" ? "MANAGER" : "EMPLOYEE";

    setSelectedUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      password: "",
      role: nextRole,
    });
    setFieldToggles(initialToggles);
    setFormError("");
    setShowPassword(false);
    setShowUpdateModal(true);
  };

  const closeUpdateModal = () => {
    setShowUpdateModal(false);
    setSelectedUser(null);
    setFormData(initialForm);
    setFieldToggles(initialToggles);
    setFormError("");
    setShowPassword(false);
    setSubmitting(false);
  };

  const applyUsersUpdate = (nextUsers: User[]) => {
    setUsers(nextUsers);
    onUsersChanged(nextUsers);
  };

  const replaceUser = (updatedUser: User) => {
    applyUsersUpdate(
      users.map((user) => (user.id === updatedUser.id ? updatedUser : user)),
    );
  };

  const handleUpdateUser = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedUser) {
      return;
    }

    const payload: UpdateUserPayload = {};

    if (fieldToggles.name && formData.name.trim() !== selectedUser.name) {
      payload.name = formData.name.trim();
    }
    if (fieldToggles.email && formData.email.trim() !== selectedUser.email) {
      payload.email = formData.email.trim().toLowerCase();
    }
    if (
      fieldToggles.role &&
      selectedUser.role !== "ADMIN" &&
      formData.role !== selectedUser.role
    ) {
      payload.role = formData.role;
    }
    if (fieldToggles.password && formData.password.trim()) {
      payload.password = formData.password.trim();
    }

    if (!Object.keys(payload).length) {
      setFormError("Select at least one changed field before saving.");
      return;
    }

    try {
      setSubmitting(true);
      setFormError("");
      const updatedUser = await updateUser(selectedUser.id, payload);
      replaceUser(updatedUser);
      addActivity(
        "UPDATE",
        updatedUser.email,
        `Updated ${Object.keys(payload).join(", ")}`,
      );
      toast.success("User updated successfully");
      closeUpdateModal();
    } catch (error) {
      const message = resolveAdminActionMessage(error, "Failed to update user.");
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusAction = async (
    user: User,
    action: "activate" | "deactivate" | "delete",
  ) => {
    const isSelf = user.email === adminEmail;

    if (isSelf && action !== "activate") {
      toast.error("You cannot perform this action on your own admin account.");
      return;
    }

    const confirmMessages = {
      activate: `Activate ${user.email}?`,
      deactivate: `Deactivate ${user.email}?`,
      delete: `Soft-delete ${user.email}?`,
    };

    if (!window.confirm(confirmMessages[action])) {
      return;
    }

    try {
      setBusyActionId(user.id);

      if (action === "activate") {
        await activateUser(user.id);
        const updatedUser = { ...user, status: "ACTIVE" as const };
        replaceUser(updatedUser);
        addActivity("ACTIVATE", user.email, "Account activated");
        toast.success("User activated");
      } else if (action === "deactivate") {
        await deactivateUser(user.id);
        const updatedUser = { ...user, status: "INACTIVE" as const };
        replaceUser(updatedUser);
        addActivity("DEACTIVATE", user.email, "Account deactivated");
        toast.success("User deactivated");
      } else {
        await deleteUser(user.id);
        const updatedUser = { ...user, status: "DELETED" as const };
        replaceUser(updatedUser);
        addActivity("DELETE", user.email, "User soft-deleted");
        toast.success("User deleted");
      }
    } catch (error) {
      const message = resolveAdminActionMessage(error, "Action failed.");
      toast.error(message);
    } finally {
      setBusyActionId(null);
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            onClose();
          }
        }}
      >
        <div className="flex max-h-[92vh] w-full max-w-7xl flex-col overflow-hidden rounded-4xl border border-white/70 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.25)]">
          <div className="border-b border-slate-200 bg-slate-950 px-6 py-5 text-white sm:px-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium uppercase tracking-[0.24em] text-slate-400">
                  User Control
                </p>
                <h2 className="mt-2 text-2xl font-semibold">Manage Users</h2>
                <p className="mt-2 text-sm text-slate-300">
                  View backend status, update managed fields, and control account
                  lifecycle actions.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-white/10 p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8">
            <div className="mb-5 grid gap-3 xl:grid-cols-[1fr_auto_auto_auto]">
              <label className="relative block">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search by name or email"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-12 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                />
              </label>

              <label className="relative block">
                <Filter className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <select
                  value={roleFilter}
                  onChange={(event) => setRoleFilter(event.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-12 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                >
                  <option value="ALL">All roles</option>
                  <option value="ADMIN">Admin</option>
                  <option value="MANAGER">Manager</option>
                  <option value="EMPLOYEE">Employee</option>
                </select>
              </label>

              <label className="relative block">
                <Power className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-12 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                >
                  <option value="ALL">All statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                  <option value="DELETED">Deleted</option>
                </select>
              </label>

              <button
                type="button"
                onClick={() => void refreshUsers()}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                <RefreshCcw className="h-4 w-4" />
                Refresh
              </button>
            </div>

            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-sm text-slate-500">
                Showing {filteredUsers.length} of {users.length} users
              </p>
              <div className="flex items-center gap-3 text-sm text-slate-500">
                {loading ? (
                  <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-blue-700">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Refreshing...
                  </span>
                ) : null}
                <p>Active rules: single admin, soft delete, status-aware login</p>
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl border border-slate-200">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50">
                    <tr className="text-left text-xs uppercase tracking-[0.2em] text-slate-500">
                      <th className="px-5 py-4 font-medium">User</th>
                      <th className="px-5 py-4 font-medium">Role</th>
                      <th className="px-5 py-4 font-medium">Status</th>
                      <th className="px-5 py-4 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {loading && !filteredUsers.length ? (
                      <tr>
                        <td colSpan={4} className="px-5 py-14 text-center">
                          <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-600" />
                          <p className="mt-3 text-sm text-slate-500">
                            Syncing users from backend...
                          </p>
                        </td>
                      </tr>
                    ) : filteredUsers.length ? (
                      filteredUsers.map((user) => {
                        const RoleIcon = roleIcons[user.role];
                        const isBusy = busyActionId === user.id;
                        const isAdmin = user.role === "ADMIN";
                        const canActivate = user.status === "INACTIVE";
                        const canDeactivate =
                          user.status === "ACTIVE" && !isAdmin;
                        const canDelete = user.status !== "DELETED" && !isAdmin;

                        return (
                          <tr key={user.id} className="align-top">
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-sm font-semibold text-white">
                                  {user.name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <p className="font-medium text-slate-950">
                                    {user.name}
                                  </p>
                                  <p className="text-sm text-slate-500">
                                    {user.email}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-4">
                              <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-sm font-medium text-slate-700">
                                <RoleIcon className="h-4 w-4" />
                                {user.role}
                              </span>
                            </td>
                            <td className="px-5 py-4">
                              <span className={`inline-flex rounded-full border px-3 py-1 text-sm font-medium ${statusStyles[user.status]}`}>
                                {user.status}
                              </span>
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => openUpdateModal(user)}
                                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                                >
                                  <PencilLine className="h-4 w-4" />
                                  Update
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleStatusAction(user, "activate")}
                                  disabled={!canActivate || isBusy}
                                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 px-3 py-2 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {isBusy && canActivate ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                                  Activate
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleStatusAction(user, "deactivate")}
                                  disabled={!canDeactivate || isBusy}
                                  className="inline-flex items-center gap-2 rounded-xl border border-amber-200 px-3 py-2 text-sm font-medium text-amber-700 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {isBusy && canDeactivate ? <Loader2 className="h-4 w-4 animate-spin" /> : <Power className="h-4 w-4" />}
                                  Deactivate
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleStatusAction(user, "delete")}
                                  disabled={!canDelete || isBusy}
                                  className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-3 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {isBusy && canDelete ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={4} className="px-5 py-14 text-center">
                          <Users className="mx-auto h-10 w-10 text-slate-300" />
                          <p className="mt-3 text-sm font-medium text-slate-700">
                            No users match your current filters
                          </p>
                          <p className="mt-1 text-sm text-slate-500">
                            Try changing the search, role, or status filter.
                          </p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showUpdateModal && selectedUser ? (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeUpdateModal();
            }
          }}
        >
          <div className="w-full max-w-4xl rounded-4xl border border-white/70 bg-white p-8 shadow-[0_24px_80px_rgba(15,23,42,0.25)]">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium uppercase tracking-[0.24em] text-blue-600">
                  Update User
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-slate-950">
                  Edit {selectedUser.email}
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Toggle only the fields you want to send to the backend.
                </p>
              </div>
              <button
                type="button"
                onClick={closeUpdateModal}
                className="rounded-full border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form className="space-y-6" onSubmit={handleUpdateUser}>
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                  <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500">
                    Current Data
                  </p>
                  <div className="mt-4 space-y-4 text-sm text-slate-700">
                    <div>
                      <p className="text-slate-500">Name</p>
                      <p className="font-medium text-slate-950">{selectedUser.name}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Email</p>
                      <p className="font-medium text-slate-950">{selectedUser.email}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Role</p>
                      <p className="font-medium text-slate-950">{selectedUser.role}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Status</p>
                      <p className="font-medium text-slate-950">{selectedUser.status}</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 p-5">
                  <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500">
                    New Data
                  </p>
                  <div className="mt-4 space-y-4">
                    <ToggleField label="Name" enabled={fieldToggles.name} onToggle={() => setFieldToggles((current) => ({ ...current, name: !current.name }))}>
                      <input
                        value={formData.name}
                        onChange={(event) => setFormData((current) => ({ ...current, name: event.target.value }))}
                        disabled={!fieldToggles.name}
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                      />
                    </ToggleField>

                    <ToggleField label="Email" enabled={fieldToggles.email} onToggle={() => setFieldToggles((current) => ({ ...current, email: !current.email }))}>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                        <input
                          value={formData.email}
                          onChange={(event) => setFormData((current) => ({ ...current, email: event.target.value }))}
                          disabled={!fieldToggles.email}
                          className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-12 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                        />
                      </div>
                    </ToggleField>

                    <ToggleField label="Role" enabled={fieldToggles.role} onToggle={() => setFieldToggles((current) => ({ ...current, role: !current.role }))}>
                      <select
                        value={formData.role}
                        onChange={(event) => setFormData((current) => ({ ...current, role: event.target.value as typeof current.role }))}
                        disabled={!fieldToggles.role || selectedUser.role === "ADMIN"}
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                      >
                        <option value="EMPLOYEE">Employee</option>
                        <option value="MANAGER">Manager</option>
                      </select>
                    </ToggleField>

                    <ToggleField label="Password" enabled={fieldToggles.password} onToggle={() => setFieldToggles((current) => ({ ...current, password: !current.password }))}>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                        <input
                          type={showPassword ? "text" : "password"}
                          value={formData.password}
                          onChange={(event) => setFormData((current) => ({ ...current, password: event.target.value }))}
                          disabled={!fieldToggles.password}
                          placeholder="Enter new password"
                          className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-12 py-3 pr-12 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((current) => !current)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-700"
                        >
                          {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                      </div>
                    </ToggleField>
                  </div>
                </div>
              </div>

              {selectedUser.role === "ADMIN" ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Admin accounts can update name, email, and password only. Role
                  changes stay blocked by backend rules.
                </div>
              ) : null}

              {formError ? (
                <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{formError}</p>
                </div>
              ) : null}

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={closeUpdateModal}
                  className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <PencilLine className="h-4 w-4" />}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}

function ToggleField({
  label,
  enabled,
  onToggle,
  children,
}: {
  label: string;
  enabled: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-700">{label}</p>
        <button
          type="button"
          onClick={onToggle}
          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
            enabled ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-500"
          }`}
        >
          {enabled ? "Enabled" : "Disabled"}
        </button>
      </div>
      {children}
    </div>
  );
}
