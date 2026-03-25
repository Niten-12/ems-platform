"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { UserRole } from "../components/shared/types";
import { useAuth } from "../providers/AuthProvider";

export function useRoleGuard(requiredRole: UserRole) {
  const router = useRouter();
  const auth = useAuth();
  const isAuthorized = !!auth.user && auth.user.role === requiredRole;

  useEffect(() => {
    if (!auth.loading && !isAuthorized) {
      router.replace("/");
    }
  }, [auth.loading, isAuthorized, router]);

  return {
    ...auth,
    isAuthorized,
  };
}
