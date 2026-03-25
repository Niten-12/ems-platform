"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { User } from "../components/shared/types";
import { ApiError } from "../services/api";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  refreshSession,
} from "../services/authService";
import { clearAccessToken, setAccessToken } from "../utils/auth";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const mapLoginResponseToUser = (response: {
  id: number;
  name: string;
  email: string;
  role: User["role"];
  status: User["status"];
  authProvider: User["authProvider"];
  createdAt: string;
}): User => ({
  id: response.id,
  name: response.name,
  email: response.email,
  role: response.role,
  status: response.status,
  authProvider: response.authProvider,
  createdAt: response.createdAt,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const refreshUserPromiseRef = useRef<Promise<User | null> | null>(null);

  const refreshUser = useCallback(async () => {
    if (refreshUserPromiseRef.current) {
      return refreshUserPromiseRef.current;
    }

    refreshUserPromiseRef.current = (async () => {
      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
        return currentUser;
      } catch (error) {
        if (error instanceof ApiError) {
          clearAccessToken();

          try {
            const refreshedSession = await refreshSession();
            setAccessToken(refreshedSession.token);
            const restoredUser = mapLoginResponseToUser(refreshedSession);
            setUser(restoredUser);
            return restoredUser;
          } catch {
            clearAccessToken();
          }
        }

        setUser(null);
        return null;
      } finally {
        refreshUserPromiseRef.current = null;
      }
    })();

    return refreshUserPromiseRef.current;
  }, []);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      await refreshUser();
      setLoading(false);
    })();
  }, [refreshUser]);

  useEffect(() => {
    const handleExpired = () => {
      clearAccessToken();
      setUser(null);
      router.replace("/");
    };

    const handleForbidden = () => {
      void (async () => {
        const syncedUser = await refreshUser();
        if (!syncedUser) {
          clearAccessToken();
          setUser(null);
          router.replace("/");
        }
      })();
    };

    window.addEventListener("auth:expired", handleExpired);
    window.addEventListener("auth:forbidden", handleForbidden);
    return () => {
      window.removeEventListener("auth:expired", handleExpired);
      window.removeEventListener("auth:forbidden", handleForbidden);
    };
  }, [refreshUser, router]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAuthenticated: !!user,
      login: async (email: string, password: string) => {
        const response = await loginUser(email, password);
        setAccessToken(response.token);
        const currentUser = mapLoginResponseToUser(response);
        setUser(currentUser);
        return currentUser;
      },
      logout: async () => {
        try {
          await logoutUser();
        } catch {
          // Clear local auth state even if the server-side revoke request fails.
        } finally {
          clearAccessToken();
          setUser(null);
        }
      },
      refreshUser,
    }),
    [loading, refreshUser, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
