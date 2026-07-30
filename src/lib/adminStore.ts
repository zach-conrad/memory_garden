/**
 * Provides administrative data access and management functions.
 *
 * Contains helper functions for retrieving user profiles, updating user roles,
 * and managing memories through the Supabase database. These functions support
 * the administrative features of the Memory Gardens application.
 *
 * @packageDocumentation
*/

import { supabase } from "./supabase";
import type { Profile, Role } from "../types/profile";
import type { Memory } from "../types/memory";
import { WORLD_WIDTH, WORLD_HEIGHT } from "../types/memory";

/**
 * Retrieves all registered user profiles for the administrative interface.
 *
 * Profiles are returned in ascending order by email address.
 *
 * @returns A promise that resolves with the available user profiles. Returns
 * an empty array when Supabase is unavailable.
 * @throws An error if the profile query cannot be completed.
*/

export async function listProfiles(): Promise<Profile[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, avatar_url, role")
    .order("email", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    avatarUrl: row.avatar_url,
    role: row.role as Role,
  }));
}

/**
 * Changes the access role assigned to a user.
 *
 * @param userId - The identifier of the user whose role will be updated.
 * @param role - The new role assigned to the user.
 * @returns A promise that resolves after the user's profile has been updated.
 * @throws An error if the role update cannot be completed.
*/

export async function updateUserRole(userId: string, role: Role): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);
  if (error) throw error;
}

/**
 * Retrieves all memories belonging to a selected user.
 *
 * Memories are returned in ascending order by their creation date.
 *
 * @param userId - The identifier of the user whose memories will be retrieved.
 * @returns A promise that resolves with the user's memories. Returns an empty
 * array when Supabase is unavailable.
 * @throws An error if the memory query cannot be completed
*/

export async function listMemoriesForUser(userId: string): Promise<Memory[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("memories")
    .select("id, title, body, author, x, y, is_shared, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    body: row.body,
    author: row.author,
    x: row.x,
    y: row.y,
    isShared: row.is_shared,
    createdAt: row.created_at,
  }));
}

/**
 * Permanently deletes a memory from the database.
 *
 * @param memoryId - The identifier of the memory to delete.
 * @returns A promise that resolves after the memory has been removed.
 * @throws An error if the deletion cannot be completed.
 */

export async function deleteMemory(memoryId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from("memories").delete().eq("id", memoryId);
  if (error) throw error;
}

/**
 * Creates a new memory for a selected user.
 *
 * Administrative memories are not planted through the interactive garden, so
 * they are assigned a location near the center of the world with a small
 * randomized offset.
 *
 * @param userId - The identifier of the user who will own the new memory.
 * @param input - The title, body, and author information for the new memory.
 * @returns A promise that resolves with the newly created memory.
 * @throws An error if Supabase is unavailable or the memory cannot be created.
 */

export async function addMemoryForUser(
  userId: string,
  input: { title: string; body: string; author: string },
): Promise<Memory> {
  if (!supabase) throw new Error("Supabase not configured");
  // Admin-planted memories don't come from a map click, so drop them
  // near the world center with a little random scatter.
  const x = WORLD_WIDTH / 2 + (Math.random() - 0.5) * 400;
  const y = WORLD_HEIGHT / 2 + (Math.random() - 0.5) * 400;

  const { data, error } = await supabase
    .from("memories")
    .insert({
      title: input.title,
      body: input.body,
      author: input.author,
      x,
      y,
      user_id: userId,
    })
    .select("id, title, body, author, x, y, is_shared, created_at")
    .single();
  if (error) throw error;
  return {
    id: data.id,
    title: data.title,
    body: data.body,
    author: data.author,
    x: data.x,
    y: data.y,
    isShared: data.is_shared,
    createdAt: data.created_at,
  };
}
