import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * Verifies that memory search requests enforce the application's visibility
 * rules.
 *
 * These tests confirm that search queries always combine the user's search
 * criteria with the appropriate visibility restrictions, preventing searches
 * from requesting another user's private memories. While database Row-Level
 * Security (RLS) enforces the same rules, these tests ensure the application
 * itself never constructs an overly permissive query.
 *
 * @packageDocumentation
 */

const { calls, builderState } = vi.hoisted(() => ({
  calls: [] as { method: "or" | "eq"; args: unknown[] }[],
  builderState: { rows: [] as unknown[] },
}));

vi.mock("./supabase", () => {
  const builder: Record<string, unknown> = {
    select: vi.fn(() => builder),
    order: vi.fn(() => builder),
    or: vi.fn((...args: unknown[]) => {
      calls.push({ method: "or", args });
      return builder;
    }),
    eq: vi.fn((...args: unknown[]) => {
      calls.push({ method: "eq", args });
      return builder;
    }),
    then: (resolve: (v: { data: unknown[]; error: null }) => void) =>
      resolve({ data: builderState.rows, error: null }),
  };
  return {
    supabase: {
      from: vi.fn(() => builder),
    },
  };
});

import { repo } from "./store";

describe("supabaseRepo.search authorization scoping", () => {
  beforeEach(() => {
    calls.length = 0;
    builderState.rows = [];
  });

  it("ANDs the title/body/author search filter with the mine-or-shared visibility filter", async () => {
    await repo.search("rose", "user-123");

    const orCalls = calls.filter((c) => c.method === "or");
    expect(orCalls).toHaveLength(2);
    expect(orCalls[0].args[0]).toBe("title.ilike.%rose%,body.ilike.%rose%,author.ilike.%rose%");
    expect(orCalls[1].args[0]).toBe("user_id.eq.user-123,is_shared.eq.true");
  });

  it("scopes an anonymous search to shared-only via eq, never or", async () => {
    await repo.search("rose", null);

    const orCalls = calls.filter((c) => c.method === "or");
    const eqCalls = calls.filter((c) => c.method === "eq");
    expect(orCalls).toHaveLength(1); // only the search filter — no visibility "or" without a user
    expect(eqCalls).toContainEqual({ method: "eq", args: ["is_shared", true] });
  });

  it("escapes PostgREST-reserved characters so a crafted term can't alter the filter's structure", async () => {
    await repo.search("a,is_shared.eq.true),or(x.eq.y", "user-123");

    const orCalls = calls.filter((c) => c.method === "or");
    // The visibility filter must still be exactly what list()/search() always send —
    // untouched by anything embedded in the search term.
    expect(orCalls[1].args[0]).toBe("user_id.eq.user-123,is_shared.eq.true");
    // The crafted term's reserved characters must appear backslash-escaped
    // in the search filter, not as literal structural syntax.
    expect(orCalls[0].args[0]).not.toMatch(/\),or\(/);
  });

  it("returns [] without querying for a blank term", async () => {
    const result = await repo.search("   ", "user-123");
    expect(result).toEqual([]);
    expect(calls).toHaveLength(0);
  });
});
