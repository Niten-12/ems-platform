import { LoginResponse, User } from "../components/shared/types";
import { api, publicApi } from "./api";

export const loginUser = (email: string, password: string) =>
  publicApi<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

export const logoutUser = () =>
  publicApi<void>("/auth/logout", {
    method: "POST",
  });

export const refreshSession = () =>
  publicApi<LoginResponse>("/auth/refresh", {
    method: "POST",
  });

export const getCurrentUser = () => api<User>("/auth/me");

export const getGoogleSsoStartUrl = () =>
  process.env.NEXT_PUBLIC_GOOGLE_SSO_START_URL ?? "";
