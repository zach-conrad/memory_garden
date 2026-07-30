/**
 * Provides the application's data storage layer for managing memories.
 *
 * Defines a consistent repository API for loading, creating, and searching
 * memories through either browser storage or Supabase. The active repository
 * is selected automatically based on whether Supabase is configured.
 *
 * @packageDocumentation
*/

import { supabase } from "./supabase";
import type { Memory, NewMemory } from "../types/memory";

/**
 * Defines the data-access operations used to manage memories.
 *
 * Application components interact with this interface instead of depending
 * directly on local storage or Supabase. This allows the underlying storage
 * implementation to change without requiring updates to the rest of the
 * application.
 */

export interface MemoryRepo {
  /** Scoped to what the signed-in user (`userId`) is allowed to see: their own memories plus anything marked shared. */
  list(userId: string | null): Promise<Memory[]>;
  add(input: NewMemory): Promise<Memory>;

  /**
   * Case-insensitive partial match against title/body/author, scoped to the
   * same visibility rule as `list()` (own memories plus anything shared).
   * Results are ordered by relevance (title match beats body/author match)
   * then alphabetically by title. Returns `[]` for a blank/whitespace term.
   */

  search(term: string, userId: string | null): Promise<Memory[]>;
}

const LOCAL_KEY = "memory-gardens:memories";

function makeMemory(input: NewMemory): Memory {
  return {
    ...input,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
}

/**
 * Converts new memory input into a complete locally stored memory.
 *
 * The function assigns a unique identifier and creation timestamp before the
 * memory is written to browser storage.
 *
 * @param input - Information supplied for the new memory.
 * @returns A complete memory with generated metadata.
 */

function relevanceRank(memory: Pick<Memory, "title" | "body" | "author">, lowerTerm: string): number {
  const title = memory.title.toLowerCase();
  if (title === lowerTerm) return 0;
  if (title.startsWith(lowerTerm)) return 1;
  if (title.includes(lowerTerm)) return 2;
  return 3;
}

/**
 * Creates a comparison function that sorts memories by search relevance.
 *
 * Memories with equal relevance are ordered alphabetically by title.
 *
 * @param lowerTerm - Lowercase search term used to calculate relevance.
 * @returns A comparison function suitable for `Array.sort`.
 */

function byRelevance(lowerTerm: string) {
  return (a: Memory, b: Memory) => {
    const rankDiff = relevanceRank(a, lowerTerm) - relevanceRank(b, lowerTerm);
    return rankDiff !== 0 ? rankDiff : a.title.localeCompare(b.title);
  };
}

/** Milestone 1: text-only, persists in this browser via localStorage. */
const localRepo: MemoryRepo = {
  async list(_userId) {
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      return raw ? (JSON.parse(raw) as Memory[]) : [];
    } catch {
      return [];
    }
  },
  async add(input) {
    const memory = makeMemory(input);
    const all = await this.list(null);
    all.push(memory);
    localStorage.setItem(LOCAL_KEY, JSON.stringify(all));
    return memory;
  },
  async search(term, userId) {
    const q = term.trim().toLowerCase();
    if (!q) return [];
    const all = await this.list(userId);
    return all
      .filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.body.toLowerCase().includes(q) ||
          m.author.toLowerCase().includes(q),
      )
      .sort(byRelevance(q));
  },
};

/**
 * Converts a stored Supabase image path into a browser-accessible public URL.
 *
 * @param imagePath - Path of the image inside the `memory-images` storage
 * bucket, or `null` when the memory has no image.
 * @returns The public image URL, or `null` when the path or Supabase client is
 * unavailable.
*/

function getPublicImageUrl(imagePath: string | null): string | null {

	if (!imagePath || !supabase) {
    		return null;
  	}

  	const { data } = supabase.storage
    	.from("memory-images")
    	.getPublicUrl(imagePath);

  	return data.publicUrl;
}

interface MemoryRow {
  id: string;
  title: string;
  body: string;
  author: string;
  x: number;
  y: number;
  image_path: string | null;
  is_shared: boolean;
  created_at: string;
}

/**
 * Converts a Supabase memory row into the application's memory model.
 *
 * Database column names are converted to their application equivalents, and
 * stored image paths are converted into public URLs.
 *
 * @param row - Memory record returned by Supabase.
 * @returns The corresponding application memory.
*/

function rowToMemory(row: MemoryRow): Memory {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    author: row.author,
    x: row.x,
    y: row.y,
    image: getPublicImageUrl(row.image_path),
    isShared: row.is_shared,
    createdAt: row.created_at,
  };
}

/**
 * Escapes characters that have structural meaning in PostgREST filter strings.
 *
 * This prevents user-provided search terms from changing the structure of an
 * embedded `.or()` filter.
 *
 * @param value - Raw search value to escape.
 * @returns The value with reserved PostgREST characters escaped.
 */

function escapeForPostgrestFilter(value: string): string {
  return value.replace(/[\\,.():]/g, "\\$&");
}

/** Milestone 2: shared garden backed by the `memories` table. */
// milestone 3: implement the support for viewing the images of memories

const supabaseRepo: MemoryRepo = {
  // Always scopes to "mine OR shared" explicitly here, rather than
  // trusting RLS alone — RLS separately grants admins broader read
  // access for the admin panel (see adminStore.ts), and that access
  // must never leak into this, the regular Garden view.
  async list(userId) {
    let query = supabase!
      .from("memories")
      .select("id, title, body, author, x, y, image_path, is_shared, user_id, created_at")
      .order("created_at", { ascending: true });
    query = userId ? query.or(`user_id.eq.${userId},is_shared.eq.true`) : query.eq("is_shared", true);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map(rowToMemory);
  },

  async search(term, userId) {
    const q = term.trim();
    if (!q) return [];

    const pattern = `%${escapeForPostgrestFilter(q)}%`;
    const searchFilter = `title.ilike.${pattern},body.ilike.${pattern},author.ilike.${pattern}`;

    let query = supabase!
      .from("memories")
      .select("id, title, body, author, x, y, image_path, is_shared, user_id, created_at")
      .or(searchFilter);
    // Chaining .or() again ANDs this visibility filter against the search
    // filter above (each .or() call is its own query param, and PostgREST
    // ANDs distinct params) — so results are always (title/body/author
    // match) AND (mine OR shared), never just the former. That AND is what
    // stops a search from ever surfacing another user's private memories.
    query = userId ? query.or(`user_id.eq.${userId},is_shared.eq.true`) : query.eq("is_shared", true);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map(rowToMemory).sort(byRelevance(q.toLowerCase()));
  },

  async add(input) {
    let imagePath: string | null = null;

    if (input.image instanceof File) {
      const extension = input.image.name.split(".").pop() || "jpg";
      imagePath = `${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase!.storage
        .from("memory-images")
        .upload(imagePath, input.image, {
          cacheControl: "3600",
          contentType: input.image.type,
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }
    }

    const { data, error } = await supabase!
      .from("memories")
      .insert({
        title: input.title,
        body: input.body,
        author: input.author,
        x: input.x,
        y: input.y,
        image_path: imagePath,
        is_shared: input.isShared,
      })
      .select("id, title, body, author, x, y, image_path, is_shared, created_at")
      .single();

    if (error) {
      if (imagePath) {
        await supabase!.storage
          .from("memory-images")
          .remove([imagePath]);
      }

      throw error;
    }

    return rowToMemory(data);
  },
};

export const repo: MemoryRepo = supabase ? supabaseRepo : localRepo;

/** True when the app is running against the shared cloud garden. */
export const isShared = supabase !== null;
