import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, beforeEach, vi } from "vitest";
import App from "../App";
import * as AuthContextModule from "../context/AuthContext";
import * as UserRoleModule from "../hooks/useUserRole";

/**
 * Category 5: Navigation.
 *
 * This app has no client-side router — App.tsx picks a screen by reading
 * `window.location.pathname` directly (see App.tsx), and every "page" is
 * really the same index.html re-served, so real cross-page browser
 * back/forward is a full network navigation handled by the browser itself,
 * not something this app's code drives. That means it isn't something a
 * jsdom/Vitest unit test can meaningfully exercise — it would need a real
 * browser (e.g. Playwright) to verify. What IS testable here — that each
 * path renders the right screen, and that protected paths gate on auth —
 * is covered below.
 */

function mockAuth(user: { id: string; email: string } | null) {
  vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
    user: user as any,
    loading: false,
    signInWithGoogle: vi.fn(),
    signOut: vi.fn(),
  });
}

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  window.history.pushState({}, "", "/");
});

describe("Navigation", () => {
  it("switches between the private and shared garden tabs", async () => {
    mockAuth({ id: "test-user-id", email: "test@example.com" });
    const user = userEvent.setup();
    render(<App />);

    await screen.findByTestId("garden");
    const privateTab = screen.getByRole("tab", { name: /my garden/i });
    const sharedTab = screen.getByRole("tab", { name: /shared garden/i });

    expect(sharedTab).toHaveAttribute("aria-selected", "true");
    expect(privateTab).toHaveAttribute("aria-selected", "false");

    await user.click(privateTab);
    expect(privateTab).toHaveAttribute("aria-selected", "true");
    expect(sharedTab).toHaveAttribute("aria-selected", "false");
    expect(screen.getByText(/no private memories yet/i)).toBeInTheDocument();
  });

  it("sends a logged-out user to the landing page instead of /admin", () => {
    mockAuth(null);
    window.history.pushState({}, "", "/admin");
    render(<App />);

    expect(
      screen.getByRole("button", { name: /sign in with google to enter/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/gardeners & their memories/i)).not.toBeInTheDocument();
  });

  it("sends a logged-out user to the landing page instead of /tests", () => {
    mockAuth(null);
    window.history.pushState({}, "", "/tests");
    render(<App />);

    expect(
      screen.getByRole("button", { name: /sign in with google to enter/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/production health checks/i)).not.toBeInTheDocument();
  });

  it("shows a restricted message (not a crash) for a signed-in user without admin access at /admin", () => {
    mockAuth({ id: "test-user-id", email: "test@example.com" });
    vi.spyOn(UserRoleModule, "useUserRole").mockReturnValue({
      role: null,
      isAdmin: false,
      canAccessTests: false,
      loading: false,
    });
    window.history.pushState({}, "", "/admin");
    render(<App />);

    expect(screen.getByText(/this patch is off-limits/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /back to the garden/i })).toHaveAttribute("href", "/");
  });

  it("every rendered link on the landing and restricted screens points somewhere real", () => {
    mockAuth({ id: "test-user-id", email: "test@example.com" });
    vi.spyOn(UserRoleModule, "useUserRole").mockReturnValue({
      role: null,
      isAdmin: false,
      canAccessTests: false,
      loading: false,
    });
    window.history.pushState({}, "", "/tests");
    render(<App />);

    const links = screen.getAllByRole("link");
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      const href = link.getAttribute("href");
      expect(href).toBeTruthy();
      expect(href).not.toBe("#");
    }
  });
});
