// app/components/shared/types.ts
export type UserRole = "ADMIN" | "MANAGER" | "EMPLOYEE";
export type ManagedUserRole = "MANAGER" | "EMPLOYEE";
export type UserStatus = "ACTIVE" | "INACTIVE" | "DELETED";
export type AuthProviderType = "LOCAL" | "GOOGLE";
export type ActivityType =
  | "CREATE"
  | "UPDATE"
  | "ACTIVATE"
  | "DEACTIVATE"
  | "DELETE";

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  authProvider: AuthProviderType;
  createdAt: string;
}

export interface UserFormData {
  name: string;
  email: string;
  password: string;
  role: ManagedUserRole;
}

export interface UpdateUserPayload {
  name?: string;
  email?: string;
  password?: string;
  role?: ManagedUserRole;
}

export interface ActionMessageResponse {
  message: string;
}

export interface LoginResponse {
  token: string;
  id: number;
  name: string;
  role: UserRole;
  email: string;
  status: UserStatus;
  authProvider: AuthProviderType;
  createdAt: string;
  expiresInMs: number;
}

export type SsoPreviewState = "IDLE" | "PENDING" | "APPROVED";

export interface ApiErrorPayload {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
  validationErrors?: Record<string, string>;
}

export interface Activity {
  id: string;
  type: ActivityType;
  userEmail: string;
  targetUser: string;
  timestamp: Date;
  details?: string;
}

export interface UpdateFieldToggles {
  name: boolean;
  email: boolean;
  role: boolean;
  password: boolean;
}
