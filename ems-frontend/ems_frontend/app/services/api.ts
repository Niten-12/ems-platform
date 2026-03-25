import { ApiErrorPayload, LoginResponse } from "../components/shared/types";
import { clearAccessToken, getAccessToken, setAccessToken } from "../utils/auth";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api/v1";

let refreshPromise: Promise<boolean> | null = null;

export class ApiError extends Error {
  status?: number;
  validationErrors?: Record<string, string>;

  constructor(message: string, payload?: ApiErrorPayload) {
    super(message);
    this.name = "ApiError";
    this.status = payload?.status;
    this.validationErrors = payload?.validationErrors;
  }
}

const buildErrorMessage = (payload?: ApiErrorPayload) => {
  if (!payload) {
    return "Something went wrong. Please try again.";
  }

  if (payload.validationErrors && Object.keys(payload.validationErrors).length) {
    return Object.values(payload.validationErrors)[0] ?? "Validation failed.";
  }

  return payload.message || payload.error || "Something went wrong.";
};

const parseResponseBody = async (response: Response) => {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  const text = await response.text();
  return text ? { message: text } : null;
};

type RequestOptions = RequestInit & {
  skipRefreshRetry?: boolean;
};

const request = async <T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<{ response: Response; body: T | ApiErrorPayload | null }> => {
  const token = getAccessToken();
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  });

  const body = await parseResponseBody(response);
  return { response, body };
};

const notifySessionExpired = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("auth:expired"));
  }
};

const notifyForbidden = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("auth:forbidden"));
  }
};

const refreshAccessToken = async () => {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch(`${BASE_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        clearAccessToken();
        return false;
      }

      const body = (await parseResponseBody(response)) as LoginResponse | null;
      if (!body?.token) {
        clearAccessToken();
        return false;
      }

      setAccessToken(body.token);
      return true;
    } catch {
      clearAccessToken();
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

export const api = async <T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> => {
  const { response, body } = await request<T>(endpoint, options);

  if (
    response.status === 401 &&
    !options.skipRefreshRetry &&
    endpoint !== "/auth/login" &&
    endpoint !== "/auth/refresh" &&
    endpoint !== "/auth/logout"
  ) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      const retry = await request<T>(endpoint, {
        ...options,
        skipRefreshRetry: true,
      });

      if (!retry.response.ok) {
        throw new ApiError(buildErrorMessage(retry.body as ApiErrorPayload), retry.body as ApiErrorPayload);
      }

      return retry.body as T;
    }

    notifySessionExpired();
    throw new ApiError("Session expired. Please login again.", body as ApiErrorPayload);
  }

  if (!response.ok) {
    if (response.status === 403) {
      notifyForbidden();
    }
    throw new ApiError(buildErrorMessage(body as ApiErrorPayload), body as ApiErrorPayload);
  }

  return body as T;
};

export const publicApi = async <T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> => {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  });

  const body = await parseResponseBody(response);

  if (!response.ok) {
    if (response.status === 403) {
      notifyForbidden();
    }
    throw new ApiError(buildErrorMessage(body as ApiErrorPayload), body as ApiErrorPayload);
  }

  return body as T;
};
