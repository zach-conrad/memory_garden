import { render, screen } from "@testing-library/react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import App from "../App";
import * as AuthContextModule from "../context/AuthContext";
import * as UserRoleModule from "../hooks/useUserRole";

/**
 * Verifies the /tests dashboard's "Automated test suite" section, which
 * fetches and displays the last build's Vitest results (see
 * src/lib/testReport.ts) alongside the existing live health checks.
 */

function mockAccess() {
  vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
    user: { id: "test-user-id", email: "test@example.com" } as any,
    loading: false,
    signInWithGoogle: vi.fn(),
    signOut: vi.fn(),
  });
  vi.spyOn(UserRoleModule, "useUserRole").mockReturnValue({
    role: "admin",
    isAdmin: true,
    canAccessTests: true,
    loading: false,
  });
}

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  window.history.pushState({}, "", "/tests");
});

describe("Tests dashboard — automated suite section", () => {
  it("shows a passing summary and per-file results from the build's test report", async () => {
    mockAccess();
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        numTotalTests: 2,
        numPassedTests: 2,
        numFailedTests: 0,
        success: true,
        startTime: Date.parse("2026-01-01T00:00:00Z"),
        testResults: [
          {
            name: "/repo/src/App.test.tsx",
            status: "passed",
            assertionResults: [
              {
                ancestorTitles: [],
                fullName: "a",
                status: "passed",
                title: "a",
                duration: 1,
                failureMessages: [],
              },
              {
                ancestorTitles: [],
                fullName: "b",
                status: "passed",
                title: "b",
                duration: 1,
                failureMessages: [],
              },
            ],
          },
        ],
      }),
    } as unknown as Response);

    render(<App />);

    expect(await screen.findByText(/all 2 tests passing/i)).toBeInTheDocument();
    expect(screen.getByText("src/App.test.tsx")).toBeInTheDocument();
    expect(screen.getByText(/2 passed/i)).toBeInTheDocument();
  });

  it("surfaces individual failure messages when the build's suite had failures", async () => {
    mockAccess();
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        numTotalTests: 1,
        numPassedTests: 0,
        numFailedTests: 1,
        success: false,
        startTime: Date.parse("2026-01-01T00:00:00Z"),
        testResults: [
          {
            name: "/repo/src/test/formValidation.test.tsx",
            status: "failed",
            assertionResults: [
              {
                ancestorTitles: ["Form validation"],
                fullName: "Form validation rejects a missing title",
                status: "failed",
                title: "rejects a missing title",
                duration: 5,
                failureMessages: ["Expected error text, found none"],
              },
            ],
          },
        ],
      }),
    } as unknown as Response);

    render(<App />);

    expect(await screen.findByText(/1 of 1 tests failing/i)).toBeInTheDocument();
    expect(
      screen.getByText(/rejects a missing title: Expected error text, found none/i),
    ).toBeInTheDocument();
  });

  it("shows a clear message instead of a blank section when no report exists yet", async () => {
    mockAccess();
    vi.spyOn(globalThis, "fetch").mockResolvedValue({ ok: false } as unknown as Response);

    render(<App />);

    expect(await screen.findByText(/no test report available yet/i)).toBeInTheDocument();
  });
});
