/**
*
* Provides debounced, backend-scoped search over memories.
*
* Wraps repo.search so components searching the garden get the same
* loading/error handling as useMemories, without re-querying on every
* keystroke.
* @packageDocumentation
*/

import { useEffect, useState } from "react";
import { repo } from "../lib/store";
import type { Memory } from "../types/memory";

const DEBOUNCE_MS = 300;

/**
 * Debounces `term` and searches memories visible to `userId` (their own
 * private memories plus anything shared — the same scope `useMemories`
 * loads, enforced by the repo/backend, not by filtering here).
 *
 * `results` is `null` when there's no active search (a blank or
 * whitespace-only term), which distinguishes "not searching" from
 * "searched and found nothing."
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
