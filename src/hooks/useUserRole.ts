/**
 * Provides access to the authenticated user's role and permissions.
 *
 * This module contains the {@link useUserRole} hook, which retrieves the
 * current user's role from the application's profile data and exposes
 * role-based permissions for administrative and testing features.
 *
 * @packageDocumentation
*/

import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import type { Role } from "../types/profile";

/**
 * Retrieves the authenticated user's role and permissions.
 *
 * The hook queries the application's profile data for the currently
 * authenticated user's role and derives commonly used permission flags for
 * administrative and testing features. If no authenticated user exists or
 * Supabase is unavailable, the hook returns a `null` role and no elevated
 * permissions.
 *
 * @returns The authenticated user's role, derived permission flags, and the
 * loading state of the role lookup.
*/

export function useUserRole() {
  const { user } = useAuth();
  const [role, setRole] = useState<Role>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!user || !supabase) {
      setRole(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single()
      .then(({ data, error }) => {
        if (cancelled) return;
        setRole(!error ? ((data?.role as Role) ?? null) : null);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  return {
    role,
    isAdmin: role === "admin",
    canAccessTests: role === "admin" || role === "tester",
    loading,
  };
}
