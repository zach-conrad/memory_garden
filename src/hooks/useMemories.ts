/** 
 * Provides access to memory data and memory-planting functionality.
 *
 * This module contains the {@link useMemories} hook, which retrieves memories
 * from the application's data repository, tracks loading and error states,
 * and exposes an action for creating new memories.
 *
 * The hook keeps consuming components independent of the underlying storage
 * implementation, allowing memory data to come from local storage, Supabase,
 * or another repository without changing the component interface.
 *
 * @packageDocumentation
*/

import { useCallback, useEffect, useState } from "react";
import { repo } from "../lib/store";
import type { Memory, NewMemory } from "../types/memory";
import { useAuth } from "../context/AuthContext";

/**
 * Retrieves available memories and provides an action for planting new ones.
 *
 * The hook loads memories associated with the current authenticated user
 * through the application's data repository. It tracks loading and error
 * states while the request is in progress and prevents state updates after
 * the consuming component has unmounted.
 *
 * The returned `plant` action creates a new memory through the repository and
 * appends the resulting record to the local memory collection.
 *
 * @returns The current memories, loading state, error state, and memory
 * creation action.
 */

export function useMemories() {
  const { user } = useAuth();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    repo
      .list(user?.id ?? null)
      .then((list) => {
        if (!cancelled) setMemories(list);
      })
      .catch(() => {
        if (!cancelled) setError("The garden could not be loaded. Refresh to try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const plant = useCallback(async (input: NewMemory) => {
    const memory = await repo.add(input);
    setMemories((prev) => [...prev, memory]);
    return memory;
  }, []);

  return { memories, loading, error, plant };
}