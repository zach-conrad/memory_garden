/**
 * Provides debounced searching over the application's memory collection.
 *
 * This module contains the {@link useMemorySearch} hook, which performs
 * debounced searches through the application's data repository while
 * managing loading and error states. The hook prevents unnecessary search
 * requests by delaying execution until the user has stopped typing.
 *
 * @packageDocumentation
*/

import { useEffect, useState } from "react";
import { repo } from "../lib/store";
import type { Memory } from "../types/memory";

const DEBOUNCE_MS = 300;

/**
 * Performs a debounced search over the application's memories.
 *
 * The hook delays execution of search requests until the user has stopped
 * typing for a short period, reducing unnecessary backend requests. Searches
 * are performed through the application's data repository, which determines
 * which memories are visible to the specified user.
 *
 * When the supplied search term is empty or contains only whitespace, no
 * search is performed and `results` is set to `null`. This distinguishes an
 * inactive search from a completed search that returned no matching memories.
 *
 * @param term - The search text entered by the user.
 * @param userId - Identifier of the authenticated user used to determine
 * which memories are searchable.
 * @returns The current search results, loading state, and error state.
 */

export function useMemorySearch(term: string, userId: string | null) {
  const [results, setResults] = useState<Memory[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = term.trim();
    if (!trimmed) {
      setResults(null);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    const timer = setTimeout(() => {
      repo
        .search(trimmed, userId)
        .then((list) => {
          if (!cancelled) setResults(list);
        })
        .catch(() => {
          if (!cancelled) setError("Search couldn't be completed. Try again.");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [term, userId]);

  return { results, loading, error };
}
