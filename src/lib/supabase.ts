/**
 * Configures and exports the application's Supabase client.
 *
 * Initializes the Supabase connection using environment variables and
 * provides a shared client instance for database, authentication, and
 * storage operations throughout the Memory Gardens application.
 *
 * @packageDocumentation
*/

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * Shared Supabase client used throughout the application.
 *
 * The client is created only when the required environment variables are
 * available. Otherwise, `null` is exported, allowing the application to fall
 * back to its local storage implementation.
 */

export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey) : null;

console.log("Supabase URL:", import.meta.env.VITE_SUPABASE_URL);

