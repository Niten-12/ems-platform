import {
  ActionMessageResponse,
  UpdateUserPayload,
  User,
  UserFormData,
} from "../components/shared/types";
import { api } from "./api";

export const getAllUsers = () => api<User[]>("/admin/users");

export const createUser = (data: UserFormData) =>
  api<User>("/admin/users", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const updateUser = (id: number, data: UpdateUserPayload) =>
  api<User>(`/admin/users/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

export const activateUser = (id: number) =>
  api<ActionMessageResponse>(`/admin/users/${id}/activate`, {
    method: "POST",
  });

export const deactivateUser = (id: number) =>
  api<ActionMessageResponse>(`/admin/users/${id}/deactivate`, {
    method: "POST",
  });

export const deleteUser = (id: number) =>
  api<ActionMessageResponse>(`/admin/users/${id}`, {
    method: "DELETE",
  });

export const getEmployees = () => api("/manager/employees");

export const getProfile = () => api("/employee/profile");

export const getEmployeeDashboard = () => api("/user/employee/dashboard");

export const getManagerDashboard = () => api("/user/manager/dashboard");
