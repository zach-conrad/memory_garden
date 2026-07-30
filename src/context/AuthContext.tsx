/** 
 * Provides authentication state and actions throughout the application.
 *
 * This module manages Supabase user sessions and exposes the current
 * authenticated user, authentication loading state, Google sign-in, and
 * sign-out functionality through React context.
 *
 * @packageDocumentation
*/

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

/**
 * Authentication state and actions exposed by {@link AuthProvider}.
 */

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Provides authentication state and actions to descendant components.
 *
 * The provider retrieves the current Supabase session when it mounts and
 * listens for later authentication changes. It exposes the authenticated user,
 * loading state, Google sign-in action, and sign-out action through
 * {@link AuthContextValue}.
 *
 * When Supabase is not configured, authentication remains unavailable and the
 * provider completes initialization without an active user session.
 *
 * @param props - The properties used to configure the provider.
 * @param props.children - Application content wrapped by the authentication
 * context.
 * @returns A context provider containing the current authentication state and
 * actions.
*/

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      // No .env configured — auth simply can't function.
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (error) console.error("Google sign-in error:", error.message);
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider
      value={{ user: session?.user ?? null, loading, signInWithGoogle, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Retrieves the application's current authentication context.
 *
 * This hook must be called from a component rendered within an
 * {@link AuthProvider}.
 *
 * @returns The current user, authentication loading state, and authentication
 * actions.
 * @throws {@link Error} When the hook is used outside an
 * {@link AuthProvider}.
*/

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}